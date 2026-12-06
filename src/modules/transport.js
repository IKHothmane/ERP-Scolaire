import crypto from 'node:crypto';
import express from 'express';
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds } from '../auth.js';
import { err, today, isDate, coerce, T, I, R, D, B, E, dbMsg, mountCrud, inList } from '../core.js';

const STAFF_T = ['admin', 'directeur', 'secretaire'];

/** Appareil GPS (boîtier ou téléphone du chauffeur) : authentifié par jeton propre au véhicule, sans session. */
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const lastPing = new Map(); // véhicule -> horodatage du dernier envoi accepté
const MIN_PING_MS = Number(process.env.GPS_MIN_INTERVAL_MS) || 1000;

export function registerTransportPublic(api) {
  api.post('/gps/ping', express.json({ limit: '10kb' }), (req, res) => {
    const token = String(req.headers['x-gps-token'] || '');
    const v = token ? db.prepare('SELECT id FROM vehicles WHERE gps_token=? AND active=1').get(sha(token)) : null;
    if (!v) return err(res, 401, 'Jeton GPS invalide');
    const lat = Number(req.body?.lat), lng = Number(req.body?.lng), speed = req.body?.speed == null ? null : Number(req.body.speed);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return err(res, 400, 'Coordonnées invalides');
    const now = Date.now();
    if (now - (lastPing.get(v.id) || 0) < MIN_PING_MS) return err(res, 429, 'Envois trop rapprochés');
    lastPing.set(v.id, now);
    db.prepare('INSERT INTO gps_positions(vehicle_id,lat,lng,speed) VALUES (?,?,?,?)').run(v.id, lat, lng, Number.isFinite(speed) ? speed : null);
    db.prepare('DELETE FROM gps_positions WHERE vehicle_id=? AND id < (SELECT MAX(id)-500 FROM gps_positions WHERE vehicle_id=?)').run(v.id, v.id);
    res.json({ ok: true });
  });
}

export function registerTransport(api) {
  const staffRead = ['admin', 'directeur', 'secretaire', 'comptable'];
  mountCrud(api, 'vehicles', { table: 'vehicles', order: 'plate', search: ['plate', 'brand'],
    f: { plate: T(true, 20), kind: E(['bus', 'minibus', 'van']), brand: T(), seats: I(true), insurance_until: D(), inspection_until: D(), active: B() },
    afterList: (rows) => rows.map(({ gps_token, ...r }) => r) });
  mountCrud(api, 'drivers', { table: 'drivers', order: 'last_name', search: ['first_name', 'last_name'],
    f: { first_name: T(true), last_name: T(true), phone: T(false, 30), license_no: T(false, 30), license_until: D(), vehicle_id: I(), active: B() } });
  mountCrud(api, 'routes', { table: 'routes', order: 'name',
    f: { name: T(true), direction: E(['aller', 'retour', 'both']), vehicle_id: I(), driver_id: I(), start_time: T(false, 5), monthly_fee: R(true) } });
  mountCrud(api, 'route_stops', { table: 'route_stops', order: 'route_id, position',
    f: { route_id: I(true), name: T(true), position: I(true), pickup_time: T(false, 5), lat: R(), lng: R() } });

  api.get('/transport/overview', (req, res) => {
    if (!can(req.user, 'routes', 'read')) return err(res, 403, 'Accès refusé');
    const routes = db.prepare(`SELECT r.*, v.plate, v.seats, d.first_name || ' ' || d.last_name AS driver,
      (SELECT COUNT(*) FROM transport_subs s WHERE s.route_id=r.id AND s.active=1) AS riders FROM routes r
      LEFT JOIN vehicles v ON v.id=r.vehicle_id LEFT JOIN drivers d ON d.id=r.driver_id ORDER BY r.name`).all();
    for (const r of routes) r.stops = db.prepare('SELECT * FROM route_stops WHERE route_id=? ORDER BY position').all(r.id);
    res.json(routes);
  });

  api.get('/transport/subs', (req, res) => {
    if (!can(req.user, 'transport_subs', 'read')) return err(res, 403, 'Accès refusé');
    const ids = visibleStudentIds(req.user);
    const where = [], params = [];
    if (ids) { where.push(`s.student_id IN (${inList(ids)})`); params.push(...ids); }
    if (req.query.route_id) { where.push('s.route_id=?'); params.push(Number(req.query.route_id)); }
    res.json(db.prepare(`SELECT s.*, st.first_name, st.last_name, r.name AS route, p.name AS stop, p.pickup_time FROM transport_subs s JOIN students st ON st.id=s.student_id
      JOIN routes r ON r.id=s.route_id LEFT JOIN route_stops p ON p.id=s.stop_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.name, st.last_name`).all(...params));
  });
  api.post('/transport/subs', (req, res) => {
    if (!can(req.user, 'transport_subs', 'write')) return err(res, 403, 'Accès refusé');
    try {
      const b = req.body || {};
      const route = db.prepare('SELECT r.id, v.seats FROM routes r LEFT JOIN vehicles v ON v.id=r.vehicle_id WHERE r.id=?').get(coerce(I(true), b.route_id, 'route_id'));
      if (!route) throw new Error('Ligne introuvable');
      const sid = coerce(I(true), b.student_id, 'student_id');
      const riders = db.prepare('SELECT COUNT(*) c FROM transport_subs WHERE route_id=? AND active=1 AND student_id<>?').get(route.id, sid).c;
      if (route.seats && riders >= route.seats) throw new Error('Véhicule complet (places insuffisantes)');
      const stop = b.stop_id ? db.prepare('SELECT 1 FROM route_stops WHERE id=? AND route_id=?').get(Number(b.stop_id), route.id) : true;
      if (!stop) throw new Error('Arrêt hors de cette ligne');
      db.prepare(`INSERT INTO transport_subs(student_id,route_id,stop_id,active) VALUES (?,?,?,1)
        ON CONFLICT(student_id) DO UPDATE SET route_id=excluded.route_id, stop_id=excluded.stop_id, active=1`).run(sid, route.id, b.stop_id ? Number(b.stop_id) : null);
      audit(req.user, 'subscribe', 'transport_subs', sid);
      res.status(201).json({ ok: true });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/transport/subs/:id', (req, res) => {
    if (!can(req.user, 'transport_subs', 'write')) return err(res, 403, 'Accès refusé');
    db.prepare('DELETE FROM transport_subs WHERE id=?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  /** Dernières positions des véhicules (personnel + parents dont l'enfant est abonné à la ligne). */
  api.get('/transport/positions', (req, res) => {
    let vehicleFilter = '', params = [];
    if (!STAFF_T.includes(req.user.role) && req.user.role !== 'comptable') {
      const ids = visibleStudentIds(req.user) || [];
      if (!ids.length || !['parent', 'eleve'].includes(req.user.role)) return res.json([]);
      vehicleFilter = `AND v.id IN (SELECT r.vehicle_id FROM transport_subs s JOIN routes r ON r.id=s.route_id WHERE s.student_id IN (${inList(ids)}))`;
      params = ids;
    }
    res.json(db.prepare(`SELECT v.id, v.plate, p.lat, p.lng, p.speed, p.at FROM vehicles v JOIN gps_positions p ON p.id=(SELECT MAX(id) FROM gps_positions WHERE vehicle_id=v.id)
      WHERE v.active=1 ${vehicleFilter} ORDER BY v.plate`).all(...params));
  });

  api.post('/vehicles/:id/gps-token', (req, res) => {
    if (!can(req.user, 'vehicles', 'write')) return err(res, 403, 'Accès refusé');
    const token = crypto.randomBytes(24).toString('base64url');
    const r = db.prepare('UPDATE vehicles SET gps_token=? WHERE id=?').run(sha(token), Number(req.params.id)); // seul le haché est conservé : le jeton n'est montré qu'une fois
    if (!r.changes) return err(res, 404, 'Introuvable');
    audit(req.user, 'gps-token', 'vehicles', Number(req.params.id));
    res.json({ token, endpoint: '/api/gps/ping', header: 'x-gps-token', body: '{"lat":33.57,"lng":-7.58,"speed":32}' });
  });

  /** Alertes d'échéances (assurance, visite technique, permis). */
  api.get('/transport/alerts', (req, res) => {
    if (!can(req.user, 'vehicles', 'read')) return err(res, 403, 'Accès refusé');
    const limit = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
    const out = [];
    for (const v of db.prepare('SELECT plate, insurance_until, inspection_until FROM vehicles WHERE active=1').all()) {
      if (v.insurance_until && v.insurance_until <= limit) out.push({ what: `Assurance ${v.plate}`, date: v.insurance_until });
      if (v.inspection_until && v.inspection_until <= limit) out.push({ what: `Visite technique ${v.plate}`, date: v.inspection_until });
    }
    for (const d of db.prepare('SELECT first_name, last_name, license_until FROM drivers WHERE active=1').all()) if (d.license_until && d.license_until <= limit) out.push({ what: `Permis de ${d.first_name} ${d.last_name}`, date: d.license_until });
    res.json(out.sort((a, b) => a.date.localeCompare(b.date)).map((a) => ({ ...a, expired: a.date < today() })));
  });
  void tx; void isDate;
}
