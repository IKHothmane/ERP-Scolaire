/* Admissions : préinscription en ligne, candidatures, entretien/test, pièces, liste d'attente et inscription. */
import { db, tx } from '../db.js';
import { can, audit } from '../auth.js';
import { err, coerce, sendErr, HttpError, today, T, I, D, E, R } from '../core.js';
import { getSetting, setSetting } from '../settings.js';
import { DEMO } from '../mode.js';

export const DOCS = ['acte_naissance', 'photos', 'bulletins', 'certificat_depart', 'cin_tuteur', 'carnet_sante'];
const NEXT = {
  nouvelle: ['entretien', 'attente', 'acceptee', 'refusee'], entretien: ['attente', 'acceptee', 'refusee'],
  attente: ['entretien', 'acceptee', 'refusee'], acceptee: ['attente', 'refusee'], refusee: ['nouvelle'], inscrite: [],
};
const APPLICANT = {
  first_name: T(true, 80), last_name: T(true, 80), gender: E(['M', 'F']), birth_date: D(true), level_id: I(true),
  previous_school: T(false, 150), parent_name: T(true, 120), parent_phone: T(true, 30), parent_email: T(false, 120), message: T(false, 1000),
};
const FOLLOW = { interview_at: T(false, 16), test_score: R(), notes: T(false, 2000) };

const onlineOpen = () => getSetting('admissions_online', DEMO ? '1' : '0') === '1';
const currentYear = () => db.prepare('SELECT id, label FROM years WHERE current=1').get();
const read = (fields, body) => {
  const data = Object.fromEntries(Object.entries(fields).map(([k, d]) => [k, coerce(d, body?.[k], k)]));
  if (data.birth_date && data.birth_date >= today()) throw new Error('Date de naissance invalide');
  if (data.level_id && !db.prepare('SELECT 1 FROM levels WHERE id=?').get(data.level_id)) throw new Error('Niveau introuvable');
  if (data.test_score != null && (data.test_score < 0 || data.test_score > 20)) throw new Error('Note du test entre 0 et 20');
  return data;
};
function create(data, source, userId = null) {
  const year = currentYear();
  if (!year) throw new Error('Aucune année scolaire en cours');
  const row = { ...data, year_id: year.id, source, created_by: userId };
  const keys = Object.keys(row);
  return Number(db.prepare(`INSERT INTO admissions(${keys}) VALUES (${keys.map(() => '?')})`).run(...keys.map((k) => row[k])).lastInsertRowid);
}
const guard = (fn) => (req, res) => { try { fn(req, res); } catch (e) { sendErr(res, e); } };

const hits = new Map();
/** Formulaire public : à enregistrer avant l'exigence de session. */
export function registerAdmissionsPublic(api) {
  api.get('/public/admissions', (req, res) => {
    if (!onlineOpen()) return res.json({ open: false });
    res.json({ open: true, demo: DEMO, school: db.prepare('SELECT name, name_ar FROM school WHERE id=1').get(), levels: db.prepare('SELECT id, name, name_ar FROM levels ORDER BY position').all() });
  });
  api.post('/public/admissions', guard((req, res) => {
    if (!onlineOpen()) return err(res, 403, 'Les préinscriptions en ligne sont fermées');
    const ip = req.socket.remoteAddress, now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < 3600000);
    if (recent.length >= 5 || db.prepare("SELECT COUNT(*) c FROM admissions WHERE source='en_ligne' AND status='nouvelle'").get().c >= 500) return err(res, 429, 'Trop de demandes, réessayez plus tard');
    create(read(APPLICANT, req.body), 'en_ligne');
    hits.set(ip, [...recent, now]);
    res.status(201).json({ ok: true });
  }));
}

export function registerAdmissions(api) {
  const staff = (action, fn) => guard((req, res) => (can(req.user, 'admissions', action) ? fn(req, res) : err(res, 403, 'Accès refusé')));
  const one = (id) => {
    const row = db.prepare('SELECT * FROM admissions WHERE id=?').get(Number(id));
    if (!row) throw new HttpError(404, 'Candidature introuvable');
    return row;
  };

  api.get('/admissions', staff('read', (req, res) => {
    const year = currentYear();
    res.json({
      online: onlineOpen(), year, docs: DOCS, next: NEXT,
      items: db.prepare('SELECT a.*, l.name AS level FROM admissions a JOIN levels l ON l.id=a.level_id WHERE a.year_id=? ORDER BY a.id DESC').all(year?.id ?? 0)
        .map((a) => ({ ...a, documents: JSON.parse(a.documents || '[]') })),
      levels: db.prepare('SELECT id, name FROM levels ORDER BY position').all(),
      classes: db.prepare(`SELECT c.id, c.name, c.level_id, COALESCE(c.capacity,30) AS capacity,
        (SELECT COUNT(*) FROM students s WHERE s.class_id=c.id AND s.status='inscrit') AS enrolled FROM classes c WHERE c.year_id=? ORDER BY c.name`).all(year?.id ?? 0),
    });
  }));

  api.put('/admissions/online', staff('write', (req, res) => {
    setSetting('admissions_online', req.body?.online ? '1' : '0');
    audit(req.user, 'update', 'admissions', null, { online: !!req.body?.online });
    res.json({ ok: true });
  }));

  api.post('/admissions', staff('write', (req, res) => {
    const id = create(read(APPLICANT, req.body), 'sur_place', req.user.id);
    audit(req.user, 'create', 'admissions', id);
    res.status(201).json({ id });
  }));

  api.put('/admissions/:id', staff('write', (req, res) => {
    const row = one(req.params.id);
    if (row.status === 'inscrite') throw new HttpError(409, 'Candidature déjà inscrite');
    const sent = Array.isArray(req.body?.documents) ? req.body.documents : [];
    const data = { ...read(APPLICANT, req.body), ...read(FOLLOW, req.body), documents: JSON.stringify(DOCS.filter((d) => sent.includes(d))) };
    const keys = Object.keys(data);
    db.prepare(`UPDATE admissions SET ${keys.map((k) => `${k}=?`)} WHERE id=?`).run(...keys.map((k) => data[k]), row.id);
    audit(req.user, 'update', 'admissions', row.id);
    res.json({ ok: true });
  }));

  api.post('/admissions/:id/status', staff('write', (req, res) => {
    const row = one(req.params.id);
    const status = String(req.body?.status || '');
    if (!NEXT[row.status].includes(status)) throw new HttpError(409, 'Changement de statut impossible');
    db.prepare('UPDATE admissions SET status=?, decided_at=? WHERE id=?').run(status, ['acceptee', 'refusee'].includes(status) ? today() : null, row.id);
    audit(req.user, 'status', 'admissions', row.id, { from: row.status, to: status });
    res.json({ ok: true });
  }));

  api.post('/admissions/:id/enroll', staff('write', (req, res) => {
    const row = one(req.params.id);
    if (row.status !== 'acceptee') throw new HttpError(409, 'La candidature doit être acceptée');
    if (!can(req.user, 'students', 'write')) throw new HttpError(403, 'Accès refusé');
    const studentId = tx(() => {
      const cls = db.prepare('SELECT * FROM classes WHERE id=? AND level_id=? AND year_id=?').get(Number(req.body?.class_id), row.level_id, row.year_id);
      if (!cls) throw new Error('Choisissez une classe du niveau demandé');
      if (db.prepare("SELECT COUNT(*) c FROM students WHERE class_id=? AND status='inscrit'").get(cls.id).c >= (cls.capacity ?? 30)) throw new HttpError(409, 'Classe complète');
      if (db.prepare('SELECT 1 FROM students WHERE lower(first_name)=lower(?) AND lower(last_name)=lower(?) AND birth_date=?').get(row.first_name, row.last_name, row.birth_date)) throw new HttpError(409, 'Un élève identique existe déjà');
      const sid = Number(db.prepare("INSERT INTO students(first_name,last_name,gender,birth_date,class_id,status,enrolled_on) VALUES (?,?,?,?,?,'inscrit',?)")
        .run(row.first_name, row.last_name, row.gender, row.birth_date, cls.id, today()).lastInsertRowid);
      // Tuteur réutilisé si même téléphone et même nom (fratrie).
      const [first, ...rest] = row.parent_name.split(/\s+/);
      const last = rest.join(' ') || row.last_name;
      const found = db.prepare('SELECT id FROM parents WHERE phone=? AND lower(first_name)=lower(?) AND lower(last_name)=lower(?)').get(row.parent_phone, first, last);
      const pid = found?.id ?? Number(db.prepare('INSERT INTO parents(first_name,last_name,phone,email) VALUES (?,?,?,?)').run(first, last, row.parent_phone, row.parent_email).lastInsertRowid);
      db.prepare('INSERT INTO student_parents(student_id,parent_id) VALUES (?,?)').run(sid, pid);
      db.prepare("UPDATE admissions SET status='inscrite', student_id=? WHERE id=?").run(sid, row.id);
      audit(req.user, 'enroll', 'admissions', row.id, { student_id: sid, class_id: cls.id });
      return sid;
    });
    res.status(201).json({ student_id: studentId });
  }));
}
