/* Établissement : identité visuelle, paramètres généraux, périodes, vacances et cycle de vie des années scolaires. */
import { db, tx } from '../db.js';
import { can, audit } from '../auth.js';
import { err, isDate, HttpError, sendErr } from '../core.js';
import { getSetting, setSetting } from '../settings.js';

const json = (key, def) => { try { return JSON.parse(getSetting(key, 'null')) ?? def; } catch { return def; } };
const BRAND = { logo: '', color: '', header: '', footer: '', language: 'fr' };
const GENERAL = { date_format: 'dmy', disabled: [], rooms: {}, holidays: [] };
export const branding = () => ({ ...BRAND, ...json('branding', {}) });
const general = () => ({ ...GENERAL, ...json('general_config', {}) });

/** Modules facultatifs : préfixes d'API fermés lorsqu'ils sont désactivés. */
const OPTIONAL = {
  admissions: /^\/admissions\b/,
  library: /^\/(library|books|loans)\b/, transport: /^\/(transport|vehicles|drivers|routes)\b/, discipline: /^\/(discipline|incidents)\b/,
  elearning: /^\/(courses|quizzes|homework|lessons|course-files|submissions|attempts)\b/, meetings: /^\/(meetings|meeting-files)\b/,
  messaging: /^\/(messaging|messages)\b/, accounting: /^\/accounting\b/,
};
export function moduleGate(req, res, next) {
  const off = general().disabled.find((m) => OPTIONAL[m]?.test(req.path));
  return off ? err(res, 403, 'Module désactivé pour cet établissement') : next();
}

export function checkImage(value) {
  const v = String(value || '');
  if (!v) return '';
  const m = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);
  const bytes = m && Buffer.from(m[2], 'base64');
  if (!m || v.length > 130000 || bytes.subarray(0, 3).toString('hex') !== (m[1] === 'png' ? '89504e' : 'ffd8ff')) throw new HttpError(400, 'Image PNG ou JPEG de 95 Ko maximum');
  return v;
}

const range = (start, end, label) => { if (!isDate(start) || !isDate(end) || start >= end) throw new HttpError(400, `${label} : dates invalides`); };

/** Appelé avant la création ou la modification d'une année : dates cohérentes, sans chevauchement, année close protégée. */
export function checkYear(data, existing) {
  if (existing?.closed_at) throw new HttpError(409, 'Année clôturée : rouvrez-la avant toute modification');
  const y = { ...existing, ...data };
  if (!y.start_date || !y.end_date) return;
  range(y.start_date, y.end_date, 'Année scolaire');
  const changed = !existing || y.start_date !== existing.start_date || y.end_date !== existing.end_date;
  const other = changed && db.prepare('SELECT label FROM years WHERE id<>? AND start_date<=? AND end_date>=?').get(existing?.id ?? -1, y.end_date, y.start_date);
  if (other) throw new HttpError(409, `Les dates chevauchent l’année ${other.label}`);
}

export function registerEstablishment(api) {
  const admin = (fn) => (req, res) => {
    if (!can(req.user, 'school', 'write')) return err(res, 403, 'Accès refusé');
    try { fn(req, res); } catch (e) { sendErr(res, e); }
  };
  const year = (id) => {
    const y = db.prepare('SELECT * FROM years WHERE id=?').get(Number(id));
    if (!y) throw new HttpError(404, 'Introuvable');
    return y;
  };

  api.get('/branding', (req, res) => {
    const g = general();
    res.json({ ...branding(), date_format: g.date_format, disabled: g.disabled });
  });

  api.get('/establishment', admin((req, res) => {
    res.json({
      school: db.prepare('SELECT * FROM school WHERE id=1').get() || {}, branding: branding(), general: general(),
      code: getSetting('establishment_code', process.env.ERP_ESTABLISHMENT_CODE || ''), stamp: getSetting('document-stamp', ''), modules: Object.keys(OPTIONAL),
      years: db.prepare(`SELECT y.*, (SELECT COUNT(DISTINCT student_id) FROM enrollments e WHERE e.year_id=y.id) AS students,
        (SELECT COUNT(*) FROM classes c WHERE c.year_id=y.id) AS classes FROM years y ORDER BY y.label DESC`).all()
        .map((y) => ({ ...y, periods: db.prepare('SELECT name, start_date, end_date FROM year_periods WHERE year_id=? ORDER BY start_date').all(y.id) })),
    });
  }));

  api.put('/establishment/branding', admin((req, res) => {
    const b = { ...branding(), ...req.body };
    const color = String(b.color || '');
    if (color && !/^#[0-9a-f]{6}$/i.test(color)) throw new HttpError(400, 'Couleur invalide');
    // Le texte blanc doit rester lisible sur la couleur principale.
    if (color && [1, 3, 5].reduce((s, i, n) => s + parseInt(color.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][n], 0) > 150) throw new HttpError(400, 'Choisissez une couleur plus foncée');
    const value = { logo: checkImage(b.logo), color, header: String(b.header || '').slice(0, 300), footer: String(b.footer || '').slice(0, 300), language: b.language === 'ar' ? 'ar' : 'fr' };
    const stamp = req.body?.stamp === undefined ? null : checkImage(req.body.stamp);
    tx(() => {
      setSetting('branding', JSON.stringify(value));
      if (stamp !== null) setSetting('document-stamp', stamp);
      audit(req.user, 'update', 'branding', 1);
    });
    res.json({ ok: true });
  }));

  api.put('/establishment/general', admin((req, res) => {
    const b = req.body || {}, g = general();
    if (b.date_format !== undefined) g.date_format = b.date_format === 'iso' ? 'iso' : 'dmy';
    if (Array.isArray(b.disabled)) g.disabled = b.disabled.filter((m) => Object.hasOwn(OPTIONAL, m));
    if (b.rooms && typeof b.rooms === 'object') g.rooms = Object.fromEntries(Object.entries(b.rooms).slice(0, 200).map(([k, v]) => [k.slice(0, 40), Math.max(0, Math.round(Number(v) || 0))]));
    if (b.locations !== undefined) {
      if (!Array.isArray(b.locations) || b.locations.length > 200) throw new HttpError(400, 'Liste des salles invalide');
      const entries = b.locations.map(({room,campus,building,floor}) => {
        if (!Object.hasOwn(g.rooms,room) || ![campus,building,floor].every(v => typeof v === 'string' && v.length <= 80)) throw new HttpError(400,'Localisation invalide');
        return [room,{campus,building,floor}];
      });
      g.locations = Object.fromEntries(entries);
    }
    if (Array.isArray(b.holidays)) {
      g.holidays = b.holidays.slice(0, 100).map((h) => {
        const label = String(h.label || '').trim().slice(0, 80);
        if (!label || !isDate(h.start) || !isDate(h.end) || h.start > h.end) throw new HttpError(400, 'Vacances ou jour férié invalide');
        return { label, start: h.start, end: h.end };
      }).sort((x, y) => x.start.localeCompare(y.start));
    }
    setSetting('general_config', JSON.stringify(g));
    audit(req.user, 'update', 'general_config', 1);
    res.json(g);
  }));

  api.put('/years/:id/periods', admin((req, res) => {
    const y = year(req.params.id);
    if (y.closed_at) throw new HttpError(409, 'Année clôturée');
    const list = (Array.isArray(req.body?.periods) ? req.body.periods : []).map((p) => ({ name: String(p.name || '').trim().slice(0, 40), start_date: p.start_date, end_date: p.end_date }))
      .sort((a, b) => String(a.start_date).localeCompare(String(b.start_date)));
    if (![2, 3].includes(list.length)) throw new HttpError(400, 'Définissez 2 semestres ou 3 trimestres');
    list.forEach((p, i) => {
      if (!p.name) throw new HttpError(400, 'Nom de période requis');
      range(p.start_date, p.end_date, p.name);
      if (p.start_date < y.start_date || p.end_date > y.end_date) throw new HttpError(400, `${p.name} : hors de l’année scolaire`);
      if (i && p.start_date <= list[i - 1].end_date) throw new HttpError(400, 'Les périodes se chevauchent');
    });
    tx(() => {
      db.prepare('DELETE FROM year_periods WHERE year_id=?').run(y.id);
      for (const p of list) db.prepare('INSERT INTO year_periods(year_id,name,start_date,end_date) VALUES (?,?,?,?)').run(y.id, p.name, p.start_date, p.end_date);
      if (list.length === 2) db.prepare('UPDATE years SET sem2_start=? WHERE id=?').run(list[1].start_date, y.id);
      audit(req.user, 'update', 'year_periods', y.id);
    });
    res.json({ ok: true });
  }));

  api.post('/years/:id/state', admin((req, res) => {
    const y = year(req.params.id), action = String(req.body?.action);
    if (action === 'activate') {
      if (y.closed_at) throw new HttpError(409, 'Année clôturée : rouvrez-la d’abord');
      tx(() => { db.prepare('UPDATE years SET current=0 WHERE current=1').run(); db.prepare('UPDATE years SET current=1 WHERE id=?').run(y.id); });
    } else if (action === 'close') {
      if (y.current) throw new HttpError(409, 'Activez une autre année avant de clôturer celle-ci');
      db.prepare("UPDATE years SET closed_at=datetime('now') WHERE id=? AND closed_at IS NULL").run(y.id);
    } else if (action === 'archive') {
      if (!y.closed_at) throw new HttpError(409, 'Clôturez l’année avant de l’archiver');
      db.prepare("UPDATE years SET archived_at=datetime('now') WHERE id=?").run(y.id);
    } else if (action === 'reopen') {
      if (req.user.role !== 'admin') throw new HttpError(403, 'Réservé à l’administrateur');
      db.prepare('UPDATE years SET closed_at=NULL, archived_at=NULL WHERE id=?').run(y.id);
    } else throw new HttpError(400, 'Action invalide');
    audit(req.user, action, 'years', y.id, { label: y.label });
    res.json({ ok: true });
  }));

  /** Année suivante inactive : mêmes classes (sans élèves) et mêmes périodes décalées d'un an. */
  api.post('/years/:id/prepare', admin((req, res) => {
    const y = year(req.params.id);
    if (!y.start_date || !y.end_date) throw new HttpError(409, 'Renseignez d’abord les dates de l’année source');
    const shift = (d) => (d ? `${Number(d.slice(0, 4)) + 1}${d.slice(4)}`.replace(/-02-29$/, '-02-28') : null);
    const label = /^\d{4}-\d{4}$/.test(y.label) ? y.label.split('-').map((n) => Number(n) + 1).join('-') : `${y.label} +1`;
    const next = { label, start_date: shift(y.start_date), end_date: shift(y.end_date) };
    if (db.prepare('SELECT 1 FROM years WHERE label=?').get(label)) throw new HttpError(409, `L’année ${label} existe déjà`);
    checkYear(next);
    const id = tx(() => {
      const nid = Number(db.prepare('INSERT INTO years(label,start_date,end_date,sem2_start,current) VALUES (?,?,?,?,0)').run(label, next.start_date, next.end_date, shift(y.sem2_start)).lastInsertRowid);
      db.prepare(`INSERT INTO classes(year_id,level_id,name,track,section,main_teacher_id,room,capacity)
        SELECT ?,level_id,name,track,section,main_teacher_id,room,capacity FROM classes WHERE year_id=? AND archived=0`).run(nid, y.id);
      for (const p of db.prepare('SELECT * FROM year_periods WHERE year_id=?').all(y.id)) {
        db.prepare('INSERT INTO year_periods(year_id,name,start_date,end_date) VALUES (?,?,?,?)').run(nid, p.name, shift(p.start_date), shift(p.end_date));
      }
      audit(req.user, 'prepare', 'years', nid, { from: y.label });
      return nid;
    });
    res.status(201).json({ id, label });
  }));
}
