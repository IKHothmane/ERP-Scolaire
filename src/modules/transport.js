import crypto from 'node:crypto';
import express from 'express';
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds } from '../auth.js';
import { err, today, isDate, coerce, round2, T, I, R, D, B, E, mountCrud, inList, HttpError, sendErr, pageParams } from '../core.js';
import { createInvoice } from './finance.js';
import { sendTransportNotice } from './messaging.js';

const FORMULAS = ['aller', 'retour', 'aller_retour'];
const SUB_STATUS = ['actif', 'suspendu', 'resilie'];
const VEHICLE_STATUS = ['disponible', 'maintenance', 'hors_service'];
const FAMILY = ['parent', 'eleve'];
const covers = (formula, direction) => formula === 'aller_retour' || formula === direction;
const person = (alias) => `${alias}.last_name || ' ' || ${alias}.first_name`;
const plusDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const isoDay = (date) => new Date(`${date}T12:00:00`).getDay() || 7;
const minutes = (v) => (v ? Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5)) : null);

/* ---------- GPS : enregistré uniquement pendant un trajet en cours ---------- */
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const lastPing = new Map(); // véhicule -> horodatage du dernier envoi accepté
const MIN_PING_MS = Number(process.env.GPS_MIN_INTERVAL_MS) || 1000;

function coordinates(body) {
  const lat = Number(body?.lat), lng = Number(body?.lng), speed = body?.speed == null ? null : Number(body.speed);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new HttpError(400, 'Coordonnées invalides');
  return { lat, lng, speed: Number.isFinite(speed) ? speed : null };
}
function throttle(vehicleId) {
  const now = Date.now();
  if (now - (lastPing.get(vehicleId) || 0) < MIN_PING_MS) throw new HttpError(429, 'Envois trop rapprochés');
  lastPing.set(vehicleId, now);
}
function storePosition(vehicleId, tripId, p) {
  db.prepare('INSERT INTO gps_positions(vehicle_id,trip_id,lat,lng,speed) VALUES (?,?,?,?,?)').run(vehicleId, tripId, p.lat, p.lng, p.speed);
  db.prepare('DELETE FROM gps_positions WHERE vehicle_id=? AND id < (SELECT MAX(id)-500 FROM gps_positions WHERE vehicle_id=?)').run(vehicleId, vehicleId);
}

/** Appareil GPS (boîtier ou téléphone) : authentifié par jeton propre au véhicule, sans session. */
export function registerTransportPublic(api) {
  api.post('/gps/ping', express.json({ limit: '10kb' }), (req, res) => {
    const token = String(req.headers['x-gps-token'] || '');
    const v = token ? db.prepare('SELECT id FROM vehicles WHERE gps_token=? AND COALESCE(active,1)=1').get(sha(token)) : null;
    if (!v) return err(res, 401, 'Jeton GPS invalide');
    try {
      const position = coordinates(req.body);
      throttle(v.id);
      const trip = db.prepare("SELECT id FROM transport_trips WHERE vehicle_id=? AND status='en_cours'").get(v.id);
      if (trip) storePosition(v.id, trip.id, position);
      res.json({ ok: true, recorded: !!trip });
    } catch (e) { sendErr(res, e); }
  });
}

/* ---------- règles métier ---------- */
const routeOf = (id) => db.prepare('SELECT * FROM routes WHERE id=?').get(Number(id));
const vehicleOf = (id) => db.prepare('SELECT * FROM vehicles WHERE id=?').get(Number(id));
const driverOf = (id) => db.prepare('SELECT * FROM drivers WHERE id=?').get(Number(id));

/** Abonnements occupant une place, par sens. */
function load(routeId, exceptStudent = 0) {
  const rows = db.prepare(`SELECT formula FROM transport_subs WHERE route_id=? AND status='actif' AND (end_date IS NULL OR end_date>=?) AND student_id<>?`).all(routeId, today(), exceptStudent);
  return { aller: rows.filter((r) => covers(r.formula, 'aller')).length, retour: rows.filter((r) => covers(r.formula, 'retour')).length };
}
function assertSeats(routeId, vehicleId) {
  const v = vehicleId ? vehicleOf(vehicleId) : null;
  if (!v) return;
  const n = load(routeId);
  if (Math.max(n.aller, n.retour) > v.seats) throw new HttpError(409, `Capacité insuffisante : ${Math.max(n.aller, n.retour)} élèves pour ${v.seats} places`);
}

/** Plages occupées par une ligne (arrivée non saisie : 60 minutes ; aucun horaire : toute la journée). */
function windows(r) {
  const out = [];
  const add = (a, b) => { const start = minutes(a); if (start != null) out.push([start, minutes(b) ?? start + 60]); };
  if (r.direction !== 'retour') add(r.start_time, r.aller_end);
  if (r.direction !== 'aller') add(r.retour_start, r.retour_end);
  return out.length ? out : [[0, 1440]];
}
function assertNoConflict(route, id = 0) {
  const days = String(route.days || '').split(',');
  const people = [route.driver_id, route.attendant_id].filter(Boolean).map(Number);
  for (const other of db.prepare('SELECT * FROM routes WHERE id<>? AND archived_at IS NULL').all(id)) {
    if (!String(other.days || '').split(',').some((d) => days.includes(d))) continue;
    if (!windows(route).some(([a, b]) => windows(other).some(([c, d]) => a < d && c < b))) continue;
    if (route.vehicle_id && Number(route.vehicle_id) === other.vehicle_id) throw new HttpError(409, `Véhicule déjà affecté à « ${other.name} » sur le même créneau`);
    if (people.some((p) => p === other.driver_id || p === other.attendant_id)) throw new HttpError(409, `Chauffeur ou accompagnateur déjà affecté à « ${other.name} » sur le même créneau`);
  }
}
function checkTimes(data, keys) {
  for (const k of keys) if (data[k] && !/^([01]\d|2[0-3]):[0-5]\d$/.test(data[k])) throw new Error(`Heure invalide (HH:MM) : ${k}`);
}
function checkRoute(merged, data) {
  checkTimes(data, ['start_time', 'aller_end', 'retour_start', 'retour_end']);
  if (data.days && !/^[1-7](,[1-7])*$/.test(data.days)) throw new Error('Jours de circulation invalides');
  if (data.monthly_fee != null && data.monthly_fee < 0) throw new Error('Tarif invalide');
  if (data.vehicle_id) { const v = vehicleOf(data.vehicle_id); if (!v || v.active === 0 || v.status === 'hors_service') throw new Error('Véhicule indisponible'); }
  for (const [key, kind] of [['driver_id', 'chauffeur'], ['attendant_id', 'accompagnateur']]) {
    if (!data[key]) continue;
    const p = driverOf(data[key]);
    if (!p || p.active === 0 || p.kind !== kind) throw new Error(kind === 'chauffeur' ? 'Chauffeur invalide' : 'Accompagnateur invalide');
  }
  if (merged.driver_id && Number(merged.driver_id) === Number(merged.attendant_id)) throw new Error('Chauffeur et accompagnateur doivent être différents');
}

/** Remplaçant effectif d'une personne à une date (null = indisponible sans remplaçant). */
function effective(personId, date) {
  if (!personId) return null;
  const u = db.prepare('SELECT replacement_id FROM driver_unavailability WHERE driver_id=? AND date_from<=? AND date_to>=? ORDER BY id DESC').get(personId, date, date);
  return u ? u.replacement_id : personId;
}

/** Ce qui empêche le départ d'une ligne aujourd'hui (documents expirés, indisponibilités, conflits). */
function departure(route, direction, date) {
  const blockers = [];
  if (route.archived_at) blockers.push('Ligne archivée');
  if (route.direction !== 'both' && route.direction !== direction) blockers.push('Sens non desservi');
  if (!String(route.days).split(',').includes(String(isoDay(date)))) blockers.push('Pas de circulation ce jour');
  const v = route.vehicle_id ? vehicleOf(route.vehicle_id) : null;
  if (!v) blockers.push('Aucun véhicule affecté');
  else {
    if (v.active === 0 || v.status !== 'disponible') blockers.push('Véhicule indisponible');
    if (v.insurance_until && v.insurance_until < date) blockers.push('Assurance expirée');
    if (v.inspection_until && v.inspection_until < date) blockers.push('Visite technique expirée');
  }
  const driverId = effective(route.driver_id, date);
  const driver = driverId ? driverOf(driverId) : null;
  if (!driver) blockers.push(route.driver_id ? 'Chauffeur indisponible sans remplaçant' : 'Aucun chauffeur affecté');
  else {
    if (driver.active === 0) blockers.push('Chauffeur inactif');
    if (driver.license_until && driver.license_until < date) blockers.push('Permis expiré');
  }
  const attendantId = effective(route.attendant_id, date);
  const busy = (sql, ...p) => db.prepare(`SELECT 1 FROM transport_trips WHERE status='en_cours' AND ${sql}`).get(...p);
  if (v && busy('vehicle_id=?', v.id)) blockers.push('Véhicule déjà en trajet');
  if (driver && busy('(driver_id=?1 OR attendant_id=?1)', driver.id)) blockers.push('Chauffeur déjà en trajet');
  if (attendantId && busy('(driver_id=?1 OR attendant_id=?1)', attendantId)) blockers.push('Accompagnateur déjà en trajet');
  return { blockers, vehicle: v, driver, attendantId };
}

function alerts() {
  const limit = plusDays(30), out = [];
  const add = (type, what, label, date) => { if (date && date <= limit) out.push({ type, what: `${what} ${label}`, label, date, expired: date < today() }); };
  for (const v of db.prepare('SELECT plate, insurance_until, inspection_until FROM vehicles WHERE COALESCE(active,1)=1').all()) {
    add('assurance', 'Assurance', v.plate, v.insurance_until);
    add('visite', 'Visite technique', v.plate, v.inspection_until);
  }
  for (const d of db.prepare("SELECT first_name, last_name, license_until FROM drivers WHERE COALESCE(active,1)=1 AND kind='chauffeur'").all()) add('permis', 'Permis de', `${d.first_name} ${d.last_name}`, d.license_until);
  for (const d of db.prepare(`SELECT x.label, x.expires_on, COALESCE(v.plate, ${person('p')}) AS owner FROM transport_documents x
    LEFT JOIN vehicles v ON x.entity='vehicle' AND v.id=x.entity_id LEFT JOIN drivers p ON x.entity='driver' AND p.id=x.entity_id WHERE x.expires_on IS NOT NULL`).all()) add('document', 'Document', `${d.label} — ${d.owner}`, d.expires_on);
  for (const m of db.prepare('SELECT m.label, m.planned_on, v.plate FROM vehicle_maintenance m JOIN vehicles v ON v.id=m.vehicle_id WHERE m.done_on IS NULL').all()) add('entretien', 'Entretien', `${m.label} — ${m.plate}`, m.planned_on);
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

function routeList(user, withArchived) {
  const where = [], params = [];
  if (FAMILY.includes(user.role)) {
    const ids = visibleStudentIds(user) || [];
    where.push(`r.id IN (SELECT route_id FROM transport_subs WHERE status<>'resilie' AND student_id IN (${inList(ids)}))`);
    params.push(...ids);
  }
  if (!withArchived || FAMILY.includes(user.role)) where.push('r.archived_at IS NULL');
  const rows = db.prepare(`SELECT r.*, v.plate, v.seats, ${person('d')} AS driver, ${person('a')} AS attendant,
    (SELECT id FROM transport_trips t WHERE t.route_id=r.id AND t.status='en_cours') AS live_trip FROM routes r
    LEFT JOIN vehicles v ON v.id=r.vehicle_id LEFT JOIN drivers d ON d.id=r.driver_id LEFT JOIN drivers a ON a.id=r.attendant_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.name`).all(...params);
  const stops = db.prepare('SELECT * FROM route_stops WHERE route_id=? ORDER BY position, id');
  for (const r of rows) {
    const n = load(r.id);
    Object.assign(r, { riders_aller: n.aller, riders_retour: n.retour, riders: Math.max(n.aller, n.retour), stops: stops.all(r.id) });
  }
  return rows;
}

/* Transport déjà facturé pour ce mois, quelle que soit l'origine de la facture (y compris annuelle ou trimestrielle). */
const alreadyBilled = (studentId, month) => db.prepare(`SELECT 1 FROM invoices i LEFT JOIN fee_plans p ON p.id=i.fee_plan_id
  WHERE i.student_id=?1 AND i.kind='transport' AND i.cancelled=0 AND (
    COALESCE(i.period, substr(i.due_date,1,7))=?2
    OR (p.frequency='annuel' AND EXISTS (SELECT 1 FROM years y WHERE y.id=i.year_id AND ?2 BETWEEN substr(y.start_date,1,7) AND substr(y.end_date,1,7)))
    OR (p.frequency='trimestriel' AND ?2 BETWEEN COALESCE(i.period, substr(i.due_date,1,7)) AND substr(date(COALESCE(i.period, substr(i.due_date,1,7)) || '-01', '+2 months'),1,7))
  )`).get(studentId, month);

function billing(month) {
  const rows = db.prepare(`SELECT s.*, r.name AS route, r.monthly_fee, ${person('st')} AS student FROM transport_subs s JOIN routes r ON r.id=s.route_id
    JOIN students st ON st.id=s.student_id WHERE s.status='actif' AND st.status='inscrit'
    AND (s.start_date IS NULL OR substr(s.start_date,1,7)<=?1) AND (s.end_date IS NULL OR substr(s.end_date,1,7)>=?1) ORDER BY st.last_name`).all(month);
  const items = [];
  let skipped = 0;
  for (const s of rows) {
    const amount = round2(s.fee ?? s.monthly_fee), discount = round2(Math.min(s.discount || 0, amount));
    if (amount - discount <= 0 || alreadyBilled(s.student_id, month)) { skipped++; continue; }
    items.push({ student_id: s.student_id, student: s.student, route: s.route, amount, discount, discount_note: s.discount_note });
  }
  return { items, skipped };
}

export function registerTransport(api) {
  const staffRead = (req, res) => { if (can(req.user, 'vehicles', 'read')) return true; err(res, 403, 'Accès refusé'); return false; };
  const view = (fn) => (req, res) => { if (!staffRead(req, res)) return; try { fn(req, res); } catch (e) { sendErr(res, e); } };
  const action = (resource, fn) => (req, res) => {
    if (!can(req.user, resource, 'write')) return err(res, 403, 'Accès refusé');
    try { fn(req, res); } catch (e) { sendErr(res, e); }
  };
  const paged = (req, res, sql, params, order) => {
    const { limit, offset } = pageParams(req, 10000, 25);
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) c FROM (${sql})`).get(...params).c));
    res.json(db.prepare(`${sql} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`).all(...params));
  };
  const has = (table, where, id) => db.prepare(`SELECT 1 FROM ${table} WHERE ${where} LIMIT 1`).get(id);
  const liveTrip = (column, id) => has('transport_trips', `status='en_cours' AND ${column}=?`, id);
  const familyScope = (column) => (user) => {
    if (!FAMILY.includes(user.role)) return null;
    const ids = visibleStudentIds(user) || [];
    return { where: `${column} IN (SELECT route_id FROM transport_subs WHERE status<>'resilie' AND student_id IN (${inList(ids)}))`, params: ids };
  };
  const linkStaff = (data, req, driverId = 0) => {
    if (!data.staff_id) return;
    if (!can(req.user, 'staff', 'read')) throw new HttpError(403, 'Liaison au dossier Personnel réservée à la direction');
    const s = db.prepare('SELECT * FROM staff WHERE id=?').get(data.staff_id);
    if (!s) throw new Error('Dossier du personnel introuvable');
    if (db.prepare('SELECT 1 FROM drivers WHERE staff_id=? AND id<>?').get(s.id, driverId)) throw new HttpError(409, 'Ce dossier du personnel est déjà lié');
    Object.assign(data, { first_name: s.first_name, last_name: s.last_name, ...(s.phone ? { phone: s.phone } : {}) });
  };
  const dropNulls = (data, keys) => { for (const k of keys) if (data[k] === null) delete data[k]; };

  /* ---------- CRUD ---------- */
  mountCrud(api, 'vehicles', { table: 'vehicles', order: 'plate', search: ['plate', 'brand', 'model'],
    f: { plate: T(true, 20), kind: E(['bus', 'minibus', 'van']), brand: T(), model: T(false, 60), seats: I(true), mileage: I(), status: E(VEHICLE_STATUS), insurance_until: D(), inspection_until: D(), active: B() },
    afterList: (rows) => rows.map(({ gps_token, ...r }) => ({ ...r, live: !!liveTrip('vehicle_id', r.id) })),
    beforeInsert: (data) => { data.status ||= 'disponible'; data.active ??= 1; if (data.seats < 1) throw new Error('Capacité invalide'); },
    beforeUpdate: (data, existing) => {
      dropNulls(data, ['status', 'active']);
      if (data.seats !== undefined) {
        if (data.seats < 1) throw new Error('Capacité invalide');
        for (const r of db.prepare('SELECT id, name FROM routes WHERE vehicle_id=? AND archived_at IS NULL').all(existing.id)) {
          const n = load(r.id);
          if (Math.max(n.aller, n.retour) > data.seats) throw new HttpError(409, `Capacité inférieure à l'effectif de « ${r.name} »`);
        }
      }
      if (((data.status && data.status !== 'disponible') || data.active === 0) && liveTrip('vehicle_id', existing.id)) throw new HttpError(409, 'Véhicule en trajet');
    },
    beforeDelete: (row) => {
      if (has('transport_trips', 'vehicle_id=?', row.id) || has('vehicle_maintenance', 'vehicle_id=?', row.id) || has('transport_documents', "entity='vehicle' AND entity_id=?", row.id)) throw new HttpError(409, 'Véhicule avec historique : désactivez-le au lieu de le supprimer');
    } });

  mountCrud(api, 'drivers', { table: 'drivers', order: 'last_name', search: ['first_name', 'last_name'],
    f: { first_name: T(true), last_name: T(true), phone: T(false, 30), license_no: T(false, 30), license_category: T(false, 20), license_until: D(), kind: E(['chauffeur', 'accompagnateur']), staff_id: I(), vehicle_id: I(), active: B() },
    // identité et téléphone suivent le dossier Personnel lorsqu'il est lié
    afterList: (rows) => rows.map((r) => {
      const s = r.staff_id ? db.prepare('SELECT first_name, last_name, phone FROM staff WHERE id=?').get(r.staff_id) : null;
      return s ? { ...r, first_name: s.first_name, last_name: s.last_name, phone: s.phone || r.phone } : r;
    }),
    beforeInsert: (data, req) => { data.kind ||= 'chauffeur'; data.active ??= 1; linkStaff(data, req); },
    beforeUpdate: (data, existing, req) => {
      dropNulls(data, ['kind', 'active']);
      if (data.staff_id && data.staff_id !== existing.staff_id) linkStaff(data, req, existing.id);
      else if (data.staff_id === null && existing.staff_id && !can(req.user, 'staff', 'read')) delete data.staff_id;
      if (data.kind && data.kind !== existing.kind && has('routes', 'archived_at IS NULL AND (driver_id=?1 OR attendant_id=?1)', existing.id)) throw new HttpError(409, 'Retirez d’abord cette personne des lignes');
    },
    beforeDelete: (row) => {
      if (has('transport_trips', 'driver_id=?1 OR attendant_id=?1', row.id) || has('transport_documents', "entity='driver' AND entity_id=?", row.id)) throw new HttpError(409, 'Dossier avec historique : désactivez-le au lieu de le supprimer');
    } });

  mountCrud(api, 'routes', { table: 'routes', order: 'name', scope: familyScope('id'),
    f: { name: T(true), direction: E(['aller', 'retour', 'both']), vehicle_id: I(), driver_id: I(), attendant_id: I(), days: T(false, 20), start_time: T(false, 5), aller_end: T(false, 5), retour_start: T(false, 5), retour_end: T(false, 5), monthly_fee: R(true) },
    beforeInsert: (data) => {
      data.direction ||= 'both';
      data.days ||= '1,2,3,4,5';
      checkRoute(data, data);
      assertNoConflict(data);
    },
    beforeUpdate: (data, existing) => {
      dropNulls(data, ['direction', 'days']);
      const changed = Object.fromEntries(Object.entries(data).filter(([k, v]) => v !== existing[k]));
      const merged = { ...existing, ...data };
      checkRoute(merged, changed);
      if (['vehicle_id', 'driver_id', 'attendant_id', 'days', 'direction', 'start_time', 'aller_end', 'retour_start', 'retour_end'].some((k) => k in changed)) assertNoConflict(merged, existing.id);
      if (changed.vehicle_id) assertSeats(existing.id, changed.vehicle_id);
    },
    beforeDelete: (row) => {
      if (has('transport_subs', 'route_id=?', row.id) || has('transport_trips', 'route_id=?', row.id)) throw new HttpError(409, 'Ligne avec historique : archivez-la au lieu de la supprimer');
    } });

  const checkStop = (data) => {
    checkTimes(data, ['pickup_time', 'dropoff_time']);
    if ((data.lat != null && Math.abs(data.lat) > 90) || (data.lng != null && Math.abs(data.lng) > 180)) throw new Error('Coordonnées invalides');
  };
  mountCrud(api, 'route_stops', { table: 'route_stops', order: 'route_id, position', scope: familyScope('route_id'),
    f: { route_id: I(true), name: T(true), position: I(true), pickup_time: T(false, 5), dropoff_time: T(false, 5), lat: R(), lng: R() },
    beforeInsert: (data) => { if (!routeOf(data.route_id)) throw new Error('Ligne introuvable'); checkStop(data); },
    beforeUpdate: (data, existing) => {
      if (data.route_id !== undefined && data.route_id !== existing.route_id) throw new Error('Un arrêt ne change pas de ligne');
      checkStop(data);
    },
    beforeDelete: (row) => { if (has('transport_subs', "status<>'resilie' AND stop_id=?", row.id)) throw new HttpError(409, 'Des élèves sont affectés à cet arrêt'); } });

  /* ---------- vue d'ensemble et lignes ---------- */
  api.get('/transport/overview', (req, res) => {
    if (!can(req.user, 'routes', 'read')) return err(res, 403, 'Accès refusé');
    res.json(routeList(req.user, req.query.all === '1'));
  });

  api.get('/transport/summary', view((req, res) => {
    const routes = routeList(req.user, false);
    const withVehicle = routes.filter((r) => r.seats);
    const seats = withVehicle.reduce((s, r) => s + r.seats, 0), used = withVehicle.reduce((s, r) => s + r.riders, 0);
    const count = (sql, ...p) => db.prepare(sql).get(...p).c;
    res.json({
      vehicles: count('SELECT COUNT(*) c FROM vehicles WHERE COALESCE(active,1)=1'),
      drivers: count("SELECT COUNT(*) c FROM drivers WHERE COALESCE(active,1)=1 AND kind='chauffeur'"),
      routes: routes.length,
      students: count("SELECT COUNT(*) c FROM transport_subs WHERE status='actif' AND (start_date IS NULL OR start_date<=?1) AND (end_date IS NULL OR end_date>=?1)", today()),
      seats, free: Math.max(0, seats - used), occupancy: seats ? Math.round((used / seats) * 100) : null,
      live: count("SELECT COUNT(*) c FROM transport_trips WHERE status='en_cours'"),
      done: count("SELECT COUNT(*) c FROM transport_trips WHERE status='termine' AND date=?", today()),
      unavailable: db.prepare("SELECT plate, status FROM vehicles WHERE COALESCE(active,1)=1 AND status<>'disponible' ORDER BY plate").all(),
      alerts: alerts(),
    });
  }));

  api.post('/transport/routes/:id/duplicate', action('routes', (req, res) => {
    const r = routeOf(req.params.id);
    if (!r) throw new HttpError(404, 'Introuvable');
    const id = tx(() => {
      const created = Number(db.prepare(`INSERT INTO routes(name,direction,start_time,monthly_fee,days,aller_end,retour_start,retour_end) VALUES (?,?,?,?,?,?,?,?)`)
        .run(`${r.name} (copie)`, r.direction, r.start_time, r.monthly_fee, r.days, r.aller_end, r.retour_start, r.retour_end).lastInsertRowid);
      db.prepare('INSERT INTO route_stops(route_id,name,position,pickup_time,dropoff_time,lat,lng) SELECT ?,name,position,pickup_time,dropoff_time,lat,lng FROM route_stops WHERE route_id=?').run(created, r.id);
      return created;
    });
    audit(req.user, 'duplicate', 'routes', id, { from: r.id });
    res.status(201).json({ id });
  }));

  api.post('/transport/routes/:id/archive', action('routes', (req, res) => {
    const r = routeOf(req.params.id);
    if (!r) throw new HttpError(404, 'Introuvable');
    const archived = !!req.body?.archived;
    if (archived) {
      if (liveTrip('route_id', r.id)) throw new HttpError(409, 'Un trajet est en cours sur cette ligne');
      const n = load(r.id);
      if (n.aller || n.retour) throw new HttpError(409, 'Des élèves sont inscrits : changez leur ligne ou résiliez-les d’abord');
    } else {
      assertNoConflict(r, r.id);
      assertSeats(r.id, r.vehicle_id);
    }
    db.prepare(`UPDATE routes SET archived_at=${archived ? "datetime('now')" : 'NULL'} WHERE id=?`).run(r.id);
    audit(req.user, archived ? 'archive' : 'restore', 'routes', r.id);
    res.json({ ok: true });
  }));

  api.post('/transport/routes/:id/stops/order', action('route_stops', (req, res) => {
    const own = db.prepare('SELECT id FROM route_stops WHERE route_id=?').all(Number(req.params.id)).map((s) => s.id);
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number) : [];
    if (ids.length !== own.length || new Set(ids).size !== ids.length || !ids.every((x) => own.includes(x))) throw new Error('Liste des arrêts incomplète');
    tx(() => ids.forEach((id, i) => db.prepare('UPDATE route_stops SET position=? WHERE id=?').run(i + 1, id)));
    audit(req.user, 'reorder-stops', 'routes', Number(req.params.id), { ids });
    res.json({ ok: true });
  }));

  api.get('/transport/staff-options', (req, res) => {
    if (!can(req.user, 'drivers', 'write') || !can(req.user, 'staff', 'read')) return err(res, 403, 'Accès refusé');
    res.json(db.prepare('SELECT id, first_name, last_name, phone, position FROM staff WHERE COALESCE(active,1)=1 ORDER BY last_name, first_name').all());
  });

  /* ---------- inscriptions ---------- */
  api.get('/transport/subs', (req, res) => {
    if (!can(req.user, 'transport_subs', 'read')) return err(res, 403, 'Accès refusé');
    const ids = visibleStudentIds(req.user);
    const where = [], params = [];
    if (ids) { where.push(`s.student_id IN (${inList(ids)})`); params.push(...ids); }
    if (req.query.route_id) { where.push('s.route_id=?'); params.push(Number(req.query.route_id)); }
    if (SUB_STATUS.includes(req.query.status)) { where.push('s.status=?'); params.push(req.query.status); }
    const rows = db.prepare(`SELECT s.*, st.first_name, st.last_name, c.name AS class_name, r.name AS route, r.monthly_fee, p.name AS stop, p.pickup_time, p.dropoff_time FROM transport_subs s
      JOIN students st ON st.id=s.student_id LEFT JOIN classes c ON c.id=st.class_id JOIN routes r ON r.id=s.route_id LEFT JOIN route_stops p ON p.id=s.stop_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY r.name, st.last_name`).all(...params);
    res.json(req.user.role === 'enseignant' ? rows.map(({ fee, discount, discount_note, monthly_fee, ...r }) => r) : rows);
  });

  api.get('/transport/subs/history/:studentId', view((req, res) => {
    res.json(db.prepare("SELECT a.at, a.action, a.detail, u.name AS user_name FROM audit_log a LEFT JOIN users u ON u.id=a.user_id WHERE a.entity='transport_subs' AND a.entity_id=? ORDER BY a.id DESC").all(Number(req.params.studentId)));
  }));

  api.post('/transport/subs', action('transport_subs', (req, res) => {
    const b = req.body || {};
    const route = routeOf(coerce(I(true), b.route_id, 'route_id'));
    if (!route || route.archived_at) throw new Error('Ligne introuvable');
    const sid = coerce(I(true), b.student_id, 'student_id');
    if (!db.prepare('SELECT 1 FROM students WHERE id=?').get(sid)) throw new Error('Élève introuvable');
    const old = db.prepare('SELECT * FROM transport_subs WHERE student_id=?').get(sid);
    const given = (key, fallback) => (key in b ? b[key] : fallback);
    const next = {
      route_id: route.id,
      stop_id: coerce(I(), given('stop_id', old?.route_id === route.id ? old.stop_id : null), 'stop_id'),
      formula: coerce(E(FORMULAS, true), b.formula || old?.formula || (route.direction === 'both' ? 'aller_retour' : route.direction), 'formula'),
      status: coerce(E(SUB_STATUS, true), b.status || 'actif', 'status'),
      start_date: coerce(D(), given('start_date', old ? old.start_date : today()), 'start_date'),
      end_date: coerce(D(), given('end_date', old && old.status !== 'resilie' ? old.end_date : null), 'end_date'),
      fee: coerce(R(), given('fee', old?.fee), 'fee'),
      discount: coerce(R(), given('discount', old?.discount), 'discount') ?? 0,
      discount_note: coerce(T(false, 120), given('discount_note', old?.discount_note), 'discount_note'),
    };
    if (route.direction !== 'both' && next.formula !== route.direction) throw new Error('Formule incompatible avec le sens de la ligne');
    if (next.stop_id && !db.prepare('SELECT 1 FROM route_stops WHERE id=? AND route_id=?').get(next.stop_id, route.id)) throw new Error('Arrêt hors de cette ligne');
    if (next.end_date && next.start_date && next.end_date < next.start_date) throw new Error('La date de fin précède la date de début');
    if ((next.fee != null && next.fee < 0) || next.discount < 0) throw new Error('Montant invalide');
    if ((next.fee !== (old?.fee ?? null) || next.discount !== (old?.discount ?? 0)) && !can(req.user, 'invoices', 'write')) throw new HttpError(403, 'Tarif personnalisé et remise réservés aux droits de facturation');
    if (next.status === 'actif' && route.vehicle_id) {
      const seats = vehicleOf(route.vehicle_id).seats, n = load(route.id, sid);
      if (['aller', 'retour'].some((d) => covers(next.formula, d) && n[d] >= seats)) throw new HttpError(409, 'Véhicule complet (places insuffisantes)');
    }
    const cols = Object.keys(next);
    tx(() => {
      db.prepare(`INSERT INTO transport_subs(student_id,active,${cols.join(',')}) VALUES (?,?,${cols.map(() => '?').join(',')})
        ON CONFLICT(student_id) DO UPDATE SET active=excluded.active, ${cols.map((c) => `${c}=excluded.${c}`).join(', ')}`)
        .run(sid, next.status === 'actif' ? 1 : 0, ...cols.map((c) => next[c]));
      const brief = (x) => x && { ligne: x.route_id, arret: x.stop_id, formule: x.formula, statut: x.status, tarif: x.fee, remise: x.discount, debut: x.start_date, fin: x.end_date };
      audit(req.user, 'subscribe', 'transport_subs', sid, { avant: brief(old) || null, apres: brief(next) });
    });
    res.status(201).json({ ok: true });
  }));

  /** Résiliation : l'inscription reste dans l'historique. */
  api.delete('/transport/subs/:id', action('transport_subs', (req, res) => {
    const s = db.prepare('SELECT * FROM transport_subs WHERE id=?').get(Number(req.params.id));
    if (s && s.status !== 'resilie') {
      const end = s.end_date && s.end_date < today() ? s.end_date : today();
      db.prepare("UPDATE transport_subs SET status='resilie', active=0, end_date=? WHERE id=?").run(end, s.id);
      audit(req.user, 'resiliation', 'transport_subs', s.student_id, { ligne: s.route_id, fin: end });
    }
    res.json({ ok: true });
  }));

  /** Facturation du mois dans Finances (preview = aucun écrit). */
  api.post('/transport/billing', action('invoices', (req, res) => {
    const b = req.body || {};
    const month = String(b.month || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Mois invalide');
    const plan = billing(month);
    const total = round2(plan.items.reduce((s, x) => s + x.amount - x.discount, 0));
    if (b.preview) return res.json({ count: plan.items.length, skipped: plan.skipped, total, lines: plan.items.slice(0, 200) });
    const due = coerce(D(true), b.due_date, 'due_date');
    let created = 0;
    const errors = [];
    for (const x of plan.items) {
      try {
        createInvoice({ student_id: x.student_id, label: `Transport scolaire — ${x.route} (${month.slice(5)}/${month.slice(0, 4)})`, kind: 'transport', due_date: due, period: month, amount: x.amount, discount: x.discount, discount_note: x.discount_note, created_by: req.user.id });
        created++;
      } catch (e) { errors.push(`${x.student} : ${e.message}`); }
    }
    audit(req.user, 'transport-billing', 'invoices', null, { month, created, errors: errors.length });
    res.json({ created, skipped: plan.skipped, errors });
  }));

  /* ---------- trajets ---------- */
  const tripSql = `SELECT t.*, r.name AS route, v.plate, v.seats, ${person('d')} AS driver, ${person('a')} AS attendant,
    (SELECT COUNT(*) FROM transport_trip_riders x WHERE x.trip_id=t.id) AS riders,
    (SELECT COUNT(*) FROM transport_trip_riders x WHERE x.trip_id=t.id AND x.status='a_bord') AS on_board,
    (SELECT COUNT(*) FROM transport_trip_riders x WHERE x.trip_id=t.id AND x.status='depose') AS dropped,
    (SELECT COUNT(*) FROM transport_incidents x WHERE x.trip_id=t.id) AS incidents
    FROM transport_trips t JOIN routes r ON r.id=t.route_id JOIN vehicles v ON v.id=t.vehicle_id JOIN drivers d ON d.id=t.driver_id LEFT JOIN drivers a ON a.id=t.attendant_id`;
  const tripOf = (id) => {
    const t = db.prepare(`${tripSql} WHERE t.id=?`).get(Number(id));
    if (!t) throw new HttpError(404, 'Trajet introuvable');
    return t;
  };
  const liveOnly = (t) => { if (t.status !== 'en_cours') throw new HttpError(409, 'Trajet terminé'); };

  api.get('/transport/today', view((req, res) => {
    const date = today(), out = [];
    for (const r of db.prepare('SELECT * FROM routes WHERE archived_at IS NULL ORDER BY name').all()) {
      for (const direction of ['aller', 'retour']) {
        if (r.direction !== 'both' && r.direction !== direction) continue;
        const trip = db.prepare(`${tripSql} WHERE t.route_id=? AND t.direction=? AND t.date=?`).get(r.id, direction, date);
        if (!trip && !String(r.days).split(',').includes(String(isoDay(date)))) continue;
        const check = trip ? null : departure(r, direction, date);
        out.push({ route_id: r.id, route: r.name, direction, time: direction === 'aller' ? r.start_time : r.retour_start, trip: trip || null,
          plate: trip?.plate || check.vehicle?.plate || null, driver: trip?.driver || (check.driver ? `${check.driver.last_name} ${check.driver.first_name}` : null), blockers: check?.blockers || [] });
      }
    }
    res.json(out);
  }));

  api.get('/transport/trips', view((req, res) => {
    const q = req.query, where = ['1=1'], params = [];
    if (isDate(q.from)) { where.push('t.date>=?'); params.push(q.from); }
    if (isDate(q.to)) { where.push('t.date<=?'); params.push(q.to); }
    if (q.route_id) { where.push('t.route_id=?'); params.push(Number(q.route_id)); }
    if (q.driver_id) { where.push('(t.driver_id=? OR t.attendant_id=?)'); params.push(Number(q.driver_id), Number(q.driver_id)); }
    if (q.vehicle_id) { where.push('t.vehicle_id=?'); params.push(Number(q.vehicle_id)); }
    paged(req, res, `${tripSql} WHERE ${where.join(' AND ')}`, params, 'date DESC, started_at DESC');
  }));

  api.post('/transport/trips', action('routes', (req, res) => {
    const route = routeOf(coerce(I(true), req.body?.route_id, 'route_id'));
    if (!route) throw new HttpError(404, 'Ligne introuvable');
    const direction = coerce(E(['aller', 'retour'], true), req.body?.direction, 'direction');
    const date = today();
    if (db.prepare('SELECT 1 FROM transport_trips WHERE route_id=? AND direction=? AND date=?').get(route.id, direction, date)) throw new HttpError(409, 'Ce trajet a déjà été effectué aujourd’hui');
    const check = departure(route, direction, date);
    if (check.blockers.length) throw new HttpError(409, `Départ bloqué : ${check.blockers.join(', ')}`);
    const riders = db.prepare(`SELECT s.student_id, s.stop_id, s.formula, p.name AS stop_name, p.position FROM transport_subs s JOIN students st ON st.id=s.student_id
      LEFT JOIN route_stops p ON p.id=s.stop_id WHERE s.route_id=?1 AND s.status='actif' AND st.status='inscrit' AND (s.start_date IS NULL OR s.start_date<=?2) AND (s.end_date IS NULL OR s.end_date>=?2)`)
      .all(route.id, date).filter((x) => covers(x.formula, direction));
    if (riders.length > check.vehicle.seats) throw new HttpError(409, 'Effectif supérieur à la capacité du véhicule');
    const id = tx(() => {
      const created = Number(db.prepare('INSERT INTO transport_trips(route_id,direction,date,vehicle_id,driver_id,attendant_id,started_by) VALUES (?,?,?,?,?,?,?)')
        .run(route.id, direction, date, check.vehicle.id, check.driver.id, check.attendantId, req.user.id).lastInsertRowid);
      const add = db.prepare('INSERT INTO transport_trip_riders(trip_id,student_id,stop_id,stop_name,position) VALUES (?,?,?,?,?)');
      for (const x of riders) add.run(created, x.student_id, x.stop_id, x.stop_name, x.position);
      return created;
    });
    audit(req.user, 'trip-start', 'transport_trips', id, { route: route.id, direction });
    res.status(201).json({ id });
  }));

  api.get('/transport/trips/:id', view((req, res) => {
    const trip = tripOf(req.params.id);
    res.json({
      trip,
      riders: db.prepare(`SELECT x.student_id, x.stop_id, x.stop_name, x.position, x.status, x.boarded_at, x.dropped_at, ${person('s')} AS student FROM transport_trip_riders x
        JOIN students s ON s.id=x.student_id WHERE x.trip_id=? ORDER BY x.position ${trip.direction === 'retour' ? 'DESC' : 'ASC'}, s.last_name`).all(trip.id),
      incidents: db.prepare('SELECT * FROM transport_incidents WHERE trip_id=? ORDER BY id DESC').all(trip.id),
      position: db.prepare('SELECT lat, lng, speed, at FROM gps_positions WHERE trip_id=? ORDER BY id DESC LIMIT 1').get(trip.id) || null,
    });
  }));

  const NEXT = { attendu: ['a_bord', 'absent'], a_bord: ['depose', 'attendu'], absent: ['attendu', 'a_bord'], depose: ['a_bord'] };
  api.post('/transport/trips/:id/riders/:studentId', action('routes', (req, res) => {
    const trip = tripOf(req.params.id);
    liveOnly(trip);
    const rider = db.prepare(`SELECT x.*, s.first_name FROM transport_trip_riders x JOIN students s ON s.id=x.student_id WHERE x.trip_id=? AND x.student_id=?`).get(trip.id, Number(req.params.studentId));
    if (!rider) throw new HttpError(404, 'Élève absent de ce trajet');
    const status = coerce(E(Object.keys(NEXT), true), req.body?.status, 'status');
    if (!NEXT[rider.status].includes(status)) throw new HttpError(409, 'Changement de statut impossible');
    if (status === 'a_bord' && trip.on_board >= trip.seats) throw new HttpError(409, 'Capacité du véhicule atteinte');
    db.prepare(`UPDATE transport_trip_riders SET status=?1, boarded_at=CASE WHEN ?1='a_bord' THEN COALESCE(boarded_at, datetime('now')) WHEN ?1='depose' THEN boarded_at ELSE NULL END,
      dropped_at=CASE WHEN ?1='depose' THEN COALESCE(dropped_at, datetime('now')) ELSE NULL END WHERE id=?2`).run(status, rider.id);
    audit(req.user, 'trip-rider', 'transport_trips', trip.id, { student: rider.student_id, status });
    const time = new Date().toTimeString().slice(0, 5);
    // une seule notification par montée et par descente
    if (status === 'a_bord' && !rider.boarded_at) sendTransportNotice(rider.student_id, `${rider.first_name} est monté(e) à bord du transport scolaire à ${time} (${trip.route}).`, req.user.id);
    if (status === 'depose' && !rider.dropped_at) sendTransportNotice(rider.student_id, `${rider.first_name} a été déposé(e) à ${time} (${trip.route}).`, req.user.id);
    res.json({ ok: true });
  }));

  api.post('/transport/trips/:id/finish', action('routes', (req, res) => {
    const trip = tripOf(req.params.id);
    liveOnly(trip);
    if (trip.on_board) throw new HttpError(409, `${trip.on_board} élève(s) encore à bord : enregistrez leur descente avant de terminer`);
    tx(() => {
      db.prepare("UPDATE transport_trip_riders SET status='absent' WHERE trip_id=? AND status='attendu'").run(trip.id);
      db.prepare("UPDATE transport_trips SET status='termine', ended_at=datetime('now'), ended_by=? WHERE id=?").run(req.user.id, trip.id);
    });
    audit(req.user, 'trip-end', 'transport_trips', trip.id);
    res.json({ ok: true });
  }));

  api.post('/transport/trips/:id/position', action('routes', (req, res) => {
    const trip = tripOf(req.params.id);
    liveOnly(trip);
    const position = coordinates(req.body);
    throttle(trip.vehicle_id);
    storePosition(trip.vehicle_id, trip.id, position);
    res.json({ ok: true });
  }));

  api.post('/transport/trips/:id/incidents', action('routes', (req, res) => {
    const trip = tripOf(req.params.id);
    const kind = coerce(E(['incident', 'panne', 'retard'], true), req.body?.kind, 'kind');
    const description = coerce(T(true, 500), req.body?.description, 'description');
    const delay = coerce(I(), req.body?.delay_min, 'delay_min');
    if (kind === 'retard') { liveOnly(trip); if (!(delay > 0)) throw new Error('Durée du retard requise'); }
    const id = Number(db.prepare('INSERT INTO transport_incidents(trip_id,route_id,vehicle_id,kind,description,delay_min,created_by) VALUES (?,?,?,?,?,?,?)')
      .run(trip.id, trip.route_id, trip.vehicle_id, kind, description, kind === 'retard' ? delay : null, req.user.id).lastInsertRowid);
    audit(req.user, 'trip-incident', 'transport_trips', trip.id, { kind });
    if (kind === 'retard') {
      for (const x of db.prepare("SELECT student_id FROM transport_trip_riders WHERE trip_id=? AND status IN ('attendu','a_bord')").all(trip.id)) {
        sendTransportNotice(x.student_id, `Retard d’environ ${delay} min sur le transport scolaire (${trip.route}).`, req.user.id);
      }
    }
    res.status(201).json({ id });
  }));

  api.get('/transport/incidents', view((req, res) => {
    paged(req, res, `SELECT i.*, r.name AS route, v.plate, t.date, t.direction FROM transport_incidents i LEFT JOIN routes r ON r.id=i.route_id
      LEFT JOIN vehicles v ON v.id=i.vehicle_id LEFT JOIN transport_trips t ON t.id=i.trip_id`, [], 'id DESC');
  }));

  /** Positions des trajets en cours : personnel autorisé, et familles dont l'enfant est sur le trajet. */
  api.get('/transport/positions', (req, res) => {
    if (can(req.user, 'vehicles', 'read') && !FAMILY.includes(req.user.role)) {
      return res.json(db.prepare(`SELECT v.id,v.plate,p.lat,p.lng,p.speed,p.at,t.id trip_id,t.direction,r.name route
        FROM vehicles v JOIN gps_positions p ON p.id=(SELECT MAX(id) FROM gps_positions WHERE vehicle_id=v.id)
        LEFT JOIN transport_trips t ON t.id=p.trip_id LEFT JOIN routes r ON r.id=t.route_id ORDER BY v.plate`).all());
    }
    let filter = '', params = [];
    if (!can(req.user, 'vehicles', 'read')) {
      const ids = FAMILY.includes(req.user.role) ? visibleStudentIds(req.user) || [] : [];
      if (!ids.length) return res.json([]);
      filter = `AND EXISTS (SELECT 1 FROM transport_trip_riders x WHERE x.trip_id=t.id AND x.student_id IN (${inList(ids)}))`;
      params = ids;
    }
    res.json(db.prepare(`SELECT v.id, v.plate, p.lat, p.lng, p.speed, p.at, t.id AS trip_id, t.direction, r.name AS route FROM transport_trips t
      JOIN vehicles v ON v.id=t.vehicle_id JOIN routes r ON r.id=t.route_id JOIN gps_positions p ON p.id=(SELECT MAX(id) FROM gps_positions WHERE trip_id=t.id)
      WHERE t.status='en_cours' ${filter} ORDER BY v.plate`).all(...params));
  });

  /** Vue famille : uniquement les enfants du compte connecté. */
  api.get('/transport/family', (req, res) => {
    if (!FAMILY.includes(req.user.role)) return err(res, 403, 'Accès refusé');
    const ids = visibleStudentIds(req.user) || [];
    const marks = inList(ids);
    res.json({
      subs: db.prepare(`SELECT s.student_id, s.formula, s.status, s.start_date, s.end_date, st.first_name, st.last_name, r.name AS route, r.start_time, r.retour_start,
        p.name AS stop, p.pickup_time, p.dropoff_time FROM transport_subs s JOIN students st ON st.id=s.student_id JOIN routes r ON r.id=s.route_id
        LEFT JOIN route_stops p ON p.id=s.stop_id WHERE s.student_id IN (${marks})`).all(...ids),
      trips: db.prepare(`SELECT x.student_id, x.status, x.boarded_at, x.dropped_at, x.stop_name, t.id AS trip_id, t.date, t.direction, t.status AS trip_status, r.name AS route
        FROM transport_trip_riders x JOIN transport_trips t ON t.id=x.trip_id JOIN routes r ON r.id=t.route_id WHERE x.student_id IN (${marks}) ORDER BY t.date DESC, t.id DESC LIMIT 40`).all(...ids),
    });
  });

  /* ---------- chauffeurs : indisponibilités et remplacements ---------- */
  api.get('/transport/unavailability', view((req, res) => {
    res.json(db.prepare(`SELECT u.*, ${person('d')} AS driver, ${person('x')} AS replacement FROM driver_unavailability u JOIN drivers d ON d.id=u.driver_id
      LEFT JOIN drivers x ON x.id=u.replacement_id WHERE u.date_to>=? ORDER BY u.date_from`).all(plusDays(-30)));
  }));
  api.post('/transport/unavailability', action('drivers', (req, res) => {
    const b = req.body || {};
    const d = driverOf(coerce(I(true), b.driver_id, 'driver_id'));
    if (!d) throw new HttpError(404, 'Introuvable');
    const from = coerce(D(true), b.date_from, 'date_from'), to = coerce(D(true), b.date_to, 'date_to');
    if (to < from) throw new Error('La date de fin précède la date de début');
    const replacement = coerce(I(), b.replacement_id, 'replacement_id');
    if (replacement) {
      const x = driverOf(replacement);
      if (!x || x.id === d.id || x.kind !== d.kind || x.active === 0) throw new Error('Remplaçant invalide');
      if (db.prepare('SELECT 1 FROM driver_unavailability WHERE driver_id=? AND date_from<=? AND date_to>=?').get(x.id, to, from)) throw new HttpError(409, 'Le remplaçant est lui-même indisponible');
    }
    const id = Number(db.prepare('INSERT INTO driver_unavailability(driver_id,date_from,date_to,reason,replacement_id,created_by) VALUES (?,?,?,?,?,?)')
      .run(d.id, from, to, coerce(T(false, 200), b.reason, 'reason'), replacement, req.user.id).lastInsertRowid);
    audit(req.user, 'unavailability', 'drivers', d.id, { from, to, replacement });
    res.status(201).json({ id });
  }));
  api.delete('/transport/unavailability/:id', action('drivers', (req, res) => {
    const u = db.prepare('SELECT * FROM driver_unavailability WHERE id=?').get(Number(req.params.id));
    if (u && u.date_from <= today()) throw new HttpError(409, 'Période commencée : elle reste dans l’historique');
    if (u) { db.prepare('DELETE FROM driver_unavailability WHERE id=?').run(u.id); audit(req.user, 'unavailability-remove', 'drivers', u.driver_id); }
    res.json({ ok: true });
  }));

  /* ---------- entretiens, réparations, dépenses ---------- */
  api.get('/transport/maintenance', view((req, res) => {
    const where = ['1=1'], params = [];
    if (req.query.vehicle_id) { where.push('m.vehicle_id=?'); params.push(Number(req.query.vehicle_id)); }
    if (req.query.planned === '1') where.push('m.done_on IS NULL');
    paged(req, res, `SELECT m.*, v.plate FROM vehicle_maintenance m JOIN vehicles v ON v.id=m.vehicle_id WHERE ${where.join(' AND ')}`, params, 'COALESCE(done_on, planned_on) DESC, id DESC');
  }));
  const maintenance = (b) => {
    const data = {
      kind: coerce(E(['entretien', 'reparation', 'carburant', 'assurance', 'autre'], true), b.kind, 'kind'), label: coerce(T(true, 200), b.label, 'label'),
      planned_on: coerce(D(), b.planned_on, 'planned_on'), done_on: coerce(D(), b.done_on, 'done_on'), cost: round2(coerce(R(), b.cost, 'cost') ?? 0), mileage: coerce(I(), b.mileage, 'mileage'),
    };
    if (!data.planned_on && !data.done_on) throw new Error('Date prévue ou date de réalisation requise');
    if (data.cost < 0 || (data.mileage != null && data.mileage < 0)) throw new Error('Valeur invalide');
    return data;
  };
  const bumpMileage = (vehicleId, data) => { if (data.done_on && data.mileage != null) db.prepare('UPDATE vehicles SET mileage=? WHERE id=? AND COALESCE(mileage,0)<?').run(data.mileage, vehicleId, data.mileage); };
  api.post('/transport/maintenance', action('vehicles', (req, res) => {
    const v = vehicleOf(coerce(I(true), req.body?.vehicle_id, 'vehicle_id'));
    if (!v) throw new HttpError(404, 'Véhicule introuvable');
    const data = maintenance(req.body || {});
    const cols = Object.keys(data);
    const id = Number(db.prepare(`INSERT INTO vehicle_maintenance(vehicle_id,created_by,${cols.join(',')}) VALUES (?,?,${cols.map(() => '?').join(',')})`).run(v.id, req.user.id, ...cols.map((c) => data[c])).lastInsertRowid);
    bumpMileage(v.id, data);
    audit(req.user, 'maintenance', 'vehicles', v.id, { id, cost: data.cost });
    res.status(201).json({ id });
  }));
  api.put('/transport/maintenance/:id', action('vehicles', (req, res) => {
    const m = db.prepare('SELECT * FROM vehicle_maintenance WHERE id=?').get(Number(req.params.id));
    if (!m) throw new HttpError(404, 'Introuvable');
    const data = maintenance({ ...m, ...req.body });
    const cols = Object.keys(data);
    db.prepare(`UPDATE vehicle_maintenance SET ${cols.map((c) => `${c}=?`).join(',')} WHERE id=?`).run(...cols.map((c) => data[c]), m.id);
    bumpMileage(m.vehicle_id, data);
    audit(req.user, 'maintenance-update', 'vehicles', m.vehicle_id, { before: m, after: data });
    res.json({ ok: true });
  }));

  /* ---------- documents véhicules et chauffeurs ---------- */
  const OWNERS = { vehicle: 'vehicles', driver: 'drivers' };
  const MIMES = { 'application/pdf': [0x25, 0x50, 0x44, 0x46], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/jpeg': [0xff, 0xd8, 0xff] };
  const owner = (entity, id) => {
    if (!OWNERS[entity] || !db.prepare(`SELECT 1 FROM ${OWNERS[entity]} WHERE id=?`).get(Number(id))) throw new HttpError(404, 'Introuvable');
    return OWNERS[entity];
  };
  api.get('/transport/documents/:entity/:id', view((req, res) => {
    owner(req.params.entity, req.params.id);
    res.json(db.prepare('SELECT id, label, expires_on, name, size, uploaded_at FROM transport_documents WHERE entity=? AND entity_id=? ORDER BY id DESC').all(req.params.entity, Number(req.params.id)));
  }));
  const raw = express.raw({ type: Object.keys(MIMES), limit: '4mb' });
  const upload = (req, res, next) => raw(req, res, (e) => (e ? err(res, 413, 'Fichier trop volumineux (4 Mo maximum)') : next()));
  api.post('/transport/documents/:entity/:id', upload, (req, res) => {
    try {
      const table = owner(req.params.entity, req.params.id);
      if (!can(req.user, table, 'write')) return err(res, 403, 'Accès refusé');
      const mime = String(req.headers['content-type'] || '').split(';')[0];
      if (!MIMES[mime] || !Buffer.isBuffer(req.body) || !MIMES[mime].every((b, i) => req.body[i] === b)) throw new Error('Fichier PDF, PNG ou JPEG requis');
      const label = coerce(T(true, 80), req.query.label, 'label'), expires = coerce(D(), req.query.expires_on, 'expires_on');
      const name = String(req.query.name || 'document').replace(/[\\/\r\n"]/g, '_').slice(0, 120);
      const id = Number(db.prepare('INSERT INTO transport_documents(entity,entity_id,label,expires_on,name,mime,size,data,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(req.params.entity, Number(req.params.id), label, expires, name, mime, req.body.length, req.body, req.user.id).lastInsertRowid);
      audit(req.user, 'attach', table, Number(req.params.id), { document: id, name });
      res.status(201).json({ id });
    } catch (e) { sendErr(res, e); }
  });
  api.get('/transport/files/:docId', view((req, res) => {
    const d = db.prepare('SELECT * FROM transport_documents WHERE id=?').get(Number(req.params.docId));
    if (!d) throw new HttpError(404, 'Introuvable');
    audit(req.user, 'download', 'transport_documents', d.id);
    res.setHeader('Content-Type', d.mime);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(d.name)}`);
    res.end(Buffer.from(d.data));
  }));

  /* ---------- rapports ---------- */
  api.get('/transport/reports', view((req, res) => {
    const from = isDate(req.query.from) ? req.query.from : '0000-01-01', to = isDate(req.query.to) ? req.query.to : '9999-12-31';
    const money = can(req.user, 'invoices', 'read')
      ? db.prepare(`SELECT COALESCE(SUM(due_total),0) AS billed, COALESCE(SUM(paid),0) AS paid FROM invoice_balances WHERE kind='transport' AND cancelled=0 AND draft=0 AND due_date BETWEEN ? AND ?`).get(from, to) : null;
    const costs = db.prepare('SELECT kind, ROUND(SUM(cost),2) AS cost FROM vehicle_maintenance WHERE done_on BETWEEN ? AND ? GROUP BY kind ORDER BY kind').all(from, to);
    res.json({
      billed: money ? round2(money.billed) : null, paid: money ? round2(money.paid) : null,
      costs, expenses: round2(costs.reduce((s, x) => s + x.cost, 0)),
      occupancy: routeList(req.user, false).map((r) => ({ route: r.name, aller: r.riders_aller, retour: r.riders_retour, seats: r.seats || null, rate: r.seats ? Math.round((r.riders / r.seats) * 100) : null })),
    });
  }));
  api.get('/transport/presence', view((req, res) => {
    const q = req.query, where = ['1=1'], params = [];
    if (isDate(q.from)) { where.push('t.date>=?'); params.push(q.from); }
    if (isDate(q.to)) { where.push('t.date<=?'); params.push(q.to); }
    if (q.route_id) { where.push('t.route_id=?'); params.push(Number(q.route_id)); }
    paged(req, res, `SELECT x.id, t.date, t.direction, r.name AS route, ${person('s')} AS student, x.stop_name, x.status, x.boarded_at, x.dropped_at FROM transport_trip_riders x
      JOIN transport_trips t ON t.id=x.trip_id JOIN routes r ON r.id=t.route_id JOIN students s ON s.id=x.student_id WHERE ${where.join(' AND ')}`, params, 't.date DESC, x.id DESC');
  }));

  api.post('/vehicles/:id/gps-token', (req, res) => {
    if (!can(req.user, 'vehicles', 'write')) return err(res, 403, 'Accès refusé');
    const token = crypto.randomBytes(24).toString('base64url');
    const r = db.prepare('UPDATE vehicles SET gps_token=? WHERE id=?').run(sha(token), Number(req.params.id)); // seul le haché est conservé : le jeton n'est montré qu'une fois
    if (!r.changes) return err(res, 404, 'Introuvable');
    audit(req.user, 'gps-token', 'vehicles', Number(req.params.id));
    res.json({ token, endpoint: '/api/gps/ping', header: 'x-gps-token', body: '{"lat":<latitude>,"lng":<longitude>,"speed":<km/h>}' });
  });

  /** Alertes d'échéances (assurance, visite technique, permis, documents, entretiens). */
  api.get('/transport/alerts', view((req, res) => res.json(alerts())));
}
