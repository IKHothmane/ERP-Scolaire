import express from 'express';
import { db, tx } from './db.js';
import {
  COOKIE, hashPassword, verifyPassword, createSession, destroySession, destroyOtherSessions, userFromToken, parseCookies,
  setSessionCookie, clearSessionCookie, can, audit, visibleStudentIds, visibleClassIds,
} from './auth.js';
import { checkPassword } from './password.js';
import { makeLimiter } from './ratelimit.js';
import { nextSeq, getSetting, setSetting } from './settings.js';
import { backupStatus } from './backup.js';
import { licenseGate, licenseSummary, installLicense, studentLimitReached } from './license.js';
import { classResults, bulletin, classSubjects } from './grades.js';
import { dashboardOverview } from './dashboard.js';
import './modules/schema.js';
import { postInvoice, postPayment, reverseInvoice, reversePayment, registerAccounting } from './modules/accounting.js';
import { registerTransport, registerTransportPublic } from './modules/transport.js';
import { registerSchoolLife } from './modules/school_life.js';
import { registerMessaging } from './modules/messaging.js';
import { registerDocuments, registerDocumentsPublic } from './modules/documents.js';
import { registerImportBackup } from './modules/import_backup.js';
import { err, today, isDate, inList, T, I, R, D, B, E, coerce, pick, dbMsg, mountCrud, HttpError, sendErr, pageParams, round2 } from './core.js';

export const api = express.Router();
api.use(express.json({ limit: '1mb' }));
api.use((req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });

/* ---------- protection contre les requêtes inter-sites (CSRF) ----------
   Toute écriture venant d'un navigateur doit provenir de la même origine que la page (en-tête Origin / Sec-Fetch-Site).
   Les clients sans navigateur (boîtiers GPS, scripts) n'envoient pas ces en-têtes et ne sont pas concernés. */
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
const extraOrigins = () => String(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
api.use((req, res, next) => {
  if (SAFE.has(req.method)) return next();
  const site = req.headers['sec-fetch-site'];
  if (site === 'cross-site') return err(res, 403, 'Requête inter-sites refusée');
  const origin = req.headers.origin;
  if (origin && origin !== 'null') {
    let host = '';
    try { host = new URL(origin).host.toLowerCase(); } catch { /* origine illisible : refusée plus bas */ }
    if (host !== String(req.headers.host || '').toLowerCase() && !extraOrigins().includes(origin.toLowerCase())) return err(res, 403, 'Origine non autorisée');
  } else if (origin === 'null') return err(res, 403, 'Origine non autorisée');
  next();
});

/* ---------- limitation des essais de connexion ---------- */
const WINDOW = 10 * 60 * 1000;
const byPair = makeLimiter({ max: 8, windowMs: WINDOW });      // même IP + même compte
const byAccount = makeLimiter({ max: 25, windowMs: WINDOW });  // même compte, toutes IP (attaque distribuée)
const byIp = makeLimiter({ max: 30, windowMs: WINDOW });       // même IP, comptes variés

/* ---------- auth ---------- */
// Connexion automatique : UNIQUEMENT pour le développement (ERP_DEV=1), serveur lié à la boucle locale et requête venant de la boucle locale.
const LOCAL_BIND = ['127.0.0.1', 'localhost', '::1'].includes(process.env.HOST || '127.0.0.1');
const DEV_EMAIL = process.env.ERP_DEV === '1' ? (process.env.DEV_AUTOLOGIN || 'admin@ecole.local') : '';
const isLoopback = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) && !req.headers['x-forwarded-for'];

api.use((req, res, next) => {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  req.user = userFromToken(token);
  req.sessionToken = token;
  if (!req.user && DEV_EMAIL && LOCAL_BIND && isLoopback(req) && req.path !== '/auth/login' && req.path !== '/auth/logout' && req.query.manual !== '1') {
    const u = db.prepare('SELECT id FROM users WHERE email=? AND active=1').get(DEV_EMAIL);
    if (u) { const t = createSession(u.id); setSessionCookie(res, t); req.user = userFromToken(t); }
  }
  next();
});

/* ---------- installation initiale (base sans utilisateur) ---------- */
const setupNeeded = () => !db.prepare('SELECT 1 FROM users LIMIT 1').get();
api.get('/setup/status', (req, res) => res.json({ needed: setupNeeded() }));
api.post('/setup', (req, res) => {
  if (!setupNeeded()) return err(res, 409, 'L\'installation est déjà faite');
  const token = process.env.ERP_SETUP_TOKEN;
  if (token ? (req.body?.setup_token !== token) : !isLoopback(req)) return err(res, 403, token ? 'Jeton d\'installation incorrect' : 'L\'installation se fait depuis l\'ordinateur qui héberge le logiciel (ou avec ERP_SETUP_TOKEN)');
  try {
    const b = req.body || {};
    const name = coerce(T(true, 120), b.school_name, 'school_name');
    const label = coerce(T(true, 20), b.year_label, 'year_label');
    const start = coerce(D(true), b.year_start, 'year_start'), end = coerce(D(true), b.year_end, 'year_end');
    if (end <= start) throw new Error('La fin de l\'année doit suivre son début');
    const email = coerce(T(true, 120), b.admin_email, 'admin_email').toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Adresse e-mail invalide');
    const adminName = coerce(T(true, 120), b.admin_name, 'admin_name');
    const bad = checkPassword(b.admin_password, { email, name: adminName });
    if (bad) throw new Error(bad);
    let uid;
    tx(() => {
      if (setupNeeded() === false) throw new HttpError(409, 'L\'installation est déjà faite');
      db.prepare('DELETE FROM school').run();
      db.prepare('INSERT INTO school(id,name,city,currency) VALUES (1,?,?,?)').run(name, b.city ? String(b.city).slice(0, 80) : null, 'MAD');
      db.prepare('INSERT INTO years(label,start_date,end_date,current) VALUES (?,?,?,1)').run(label, start, end);
      uid = Number(db.prepare('INSERT INTO users(email,name,role,password_hash) VALUES (?,?,?,?)').run(email, adminName, 'admin', hashPassword(String(b.admin_password))).lastInsertRowid);
      setSetting('installed_on', today());
    });
    audit({ id: uid }, 'setup', 'school', 1);
    setSessionCookie(res, createSession(uid));
    res.status(201).json({ ok: true });
  } catch (e) { sendErr(res, e); }
});

api.post('/auth/login', (req, res) => {
  const { email = '', password = '' } = req.body || {};
  const acct = String(email).toLowerCase().trim();
  const pair = `${req.ip}|${acct}`;
  if (byIp.blocked(req.ip) || byPair.blocked(pair) || byAccount.blocked(acct)) return err(res, 429, 'Trop de tentatives, réessayez dans quelques minutes');
  const u = db.prepare('SELECT * FROM users WHERE email=? AND active=1').get(acct);
  if (!u || !verifyPassword(String(password), u.password_hash)) {
    byPair.hit(pair); byAccount.hit(acct); byIp.hit(req.ip);
    return err(res, 401, 'Identifiants incorrects');
  }
  byPair.clear(pair);
  setSessionCookie(res, createSession(u.id));
  audit(u, 'login');
  res.json({ ok: true });
});

api.post('/auth/logout', (req, res) => {
  destroySession(parseCookies(req.headers.cookie)[COOKIE]);
  clearSessionCookie(res);
  res.json({ ok: true });
});

api.get('/me', (req, res) => {
  if (!req.user) return err(res, 401, 'Non connecté');
  const { id, email, name, role, ref_id, locale } = req.user;
  res.json({ id, email, name, role, ref_id, locale });
});

registerTransportPublic(api);
registerDocumentsPublic(api);

// everything below needs a session
api.use((req, res, next) => (req.user ? next() : err(res, 401, 'Non connecté')));

/* ---------- licence : lecture seule si évaluation terminée sans licence ---------- */
api.use(licenseGate);
api.get('/license', (req, res) => res.json(licenseSummary(req.user.role === 'admin')));
api.put('/license', (req, res) => {
  if (req.user.role !== 'admin') return err(res, 403, 'Accès refusé');
  const r = installLicense(req.body?.license);
  if (!r.ok) return err(res, 400, r.error);
  audit(req.user, 'license-install', null, null, { license_id: r.payload.license_id, customer: r.payload.customer });
  res.json(licenseSummary(true));
});

/* ---------- generic CRUD ---------- */
// field types: t=text, i=int, r=real, d=date, e=enum(list), b=bool

const RES = {
  years: { table: 'years', order: 'label DESC', f: { label: T(true, 20), start_date: D(), end_date: D(), sem2_start: D(), current: B() } },
  levels: { table: 'levels', order: 'position', f: { cycle: E(['primaire', 'college', 'lycee'], true), code: T(true, 20), name: T(true), name_ar: T(), position: I(true) } },
  subjects: { table: 'subjects', order: 'name', f: { name: T(true), name_ar: T() } },
  level_subjects: { table: 'level_subjects', order: 'level_id, subject_id', pk: ['level_id', 'subject_id', 'track'],
    f: { level_id: I(true), subject_id: I(true), track: T(false, 40), coef: R(true), hours_week: R() } },
  teachers: { table: 'teachers', order: 'last_name, first_name', search: ['first_name', 'last_name', 'cin'],
    f: { first_name: T(true), last_name: T(true), cin: T(false, 20), phone: T(false, 30), email: T(), subject_id: I(), hire_date: D(), active: B() } },
  staff: { table: 'staff', order: 'last_name, first_name', search: ['first_name', 'last_name', 'position'],
    f: { first_name: T(true), last_name: T(true), cin: T(false, 20), position: T(), phone: T(false, 30), email: T(), hire_date: D(), active: B() } },
  classes: { table: 'classes', order: 'level_id, name', f: { year_id: I(true), level_id: I(true), name: T(true, 40), track: T(false, 40), main_teacher_id: I(), room: T(false, 40), capacity: I() } },
  parents: { table: 'parents', order: 'last_name, first_name', search: ['first_name', 'last_name', 'cin', 'phone'],
    f: { first_name: T(true), last_name: T(true), cin: T(false, 20), phone: T(false, 30), email: T(), job: T(), address: T(false, 300) } },
  students: { table: 'students', order: 'last_name, first_name', search: ['first_name', 'last_name', 'massar'],
    f: { massar: T(false, 20), first_name: T(true), last_name: T(true), first_name_ar: T(), last_name_ar: T(), gender: E(['M', 'F']),
      birth_date: D(), birth_place: T(), address: T(false, 300), class_id: I(), status: E(['preinscrit', 'inscrit', 'radie', 'diplome']), enrolled_on: D(), notes: T(false, 1000) } },
  timetable: { table: 'timetable', order: 'class_id, day, start_time',
    f: { class_id: I(true), subject_id: I(true), teacher_id: I(), day: I(true), start_time: T(true, 5), end_time: T(true, 5), room: T(false, 40) } },
  fee_plans: { table: 'fee_plans', order: 'level_id, kind', f: { level_id: I(true), label: T(true), kind: E(['inscription', 'scolarite', 'transport', 'cantine', 'assurance', 'autre'], true), amount: R(true), months: I() } },
  books: { table: 'books', order: 'title', search: ['title', 'author', 'isbn'], f: { title: T(true), author: T(), isbn: T(false, 20), category: T(false, 60), copies: I() } },
  announcements: { table: 'announcements', order: 'created_on DESC, id DESC', f: { title: T(true), body: T(false, 4000), audience: E(['tous', 'parents', 'eleves', 'enseignants', 'personnel']), created_on: D() } },
};

/** Restrict rows for scoped roles. Returns {where, params} or null for no restriction. */
function scope(name, user) {
  if (['admin', 'directeur', 'secretaire', 'comptable'].includes(user.role)) return null;
  if (name === 'students') {
    const ids = visibleStudentIds(user); return { where: `id IN (${inList(ids)})`, params: ids };
  }
  if (name === 'classes' || name === 'timetable') {
    const ids = visibleClassIds(user);
    return { where: `${name === 'classes' ? 'id' : 'class_id'} IN (${inList(ids)})`, params: ids };
  }
  if (name === 'announcements') {
    const aud = { parent: 'parents', eleve: 'eleves', enseignant: 'enseignants' }[user.role];
    return { where: `audience IN ('tous', ?)`, params: [aud] };
  }
  return null;
}

function checkTimetable(d, excludeId = -1) {
  if (!/^\d{2}:\d{2}$/.test(d.start_time) || !/^\d{2}:\d{2}$/.test(d.end_time) || d.start_time >= d.end_time) throw new Error('Horaires invalides');
  const clash = db.prepare(`SELECT 1 FROM timetable WHERE id<>? AND day=? AND start_time<? AND end_time>? AND (class_id=? OR (teacher_id IS NOT NULL AND teacher_id=?))`)
    .get(excludeId, d.day, d.end_time, d.start_time, d.class_id, d.teacher_id ?? -1);
  if (clash) throw new Error('Conflit d\'horaire (classe ou enseignant déjà occupé)');
  if (d.room) {
    const room = db.prepare(`SELECT 1 FROM timetable WHERE id<>? AND day=? AND start_time<? AND end_time>? AND room=? AND class_id<>?`)
      .get(excludeId, d.day, d.end_time, d.start_time, d.room, d.class_id);
    if (room) throw new Error('Conflit d\'horaire (salle déjà occupée)');
  }
}

/* ----- élèves : capacité, doublons, suppression protégée ----- */
function checkCapacity(classId, studentId, req) {
  if (!classId) return;
  const c = db.prepare('SELECT capacity, name FROM classes WHERE id=?').get(classId);
  if (!c?.capacity) return;
  const n = db.prepare("SELECT COUNT(*) c FROM students WHERE class_id=? AND status='inscrit' AND id<>?").get(classId, studentId ?? -1).c;
  if (n >= c.capacity) {
    if (req.body?.force && ['admin', 'directeur'].includes(req.user.role)) return;
    throw new HttpError(409, `Classe ${c.name} complète (${n}/${c.capacity}). La direction peut forcer l'inscription.`);
  }
}
function checkDuplicate(d, selfId, req) {
  if (req.body?.force || !d.birth_date || !d.first_name || !d.last_name) return;
  const x = db.prepare('SELECT id FROM students WHERE lower(first_name)=lower(?) AND lower(last_name)=lower(?) AND birth_date=? AND id<>?').get(d.first_name, d.last_name, d.birth_date, selfId ?? -1);
  if (x) throw new HttpError(409, `Un élève avec ces nom, prénom et date de naissance existe déjà (doublon, fiche n° ${x.id}). Vérifiez ou forcez la création.`);
}
const HISTORY = [['factures', 'SELECT COUNT(*) c FROM invoices WHERE student_id=?'], ['notes', 'SELECT COUNT(*) c FROM grades WHERE student_id=?'],
  ['absences', 'SELECT COUNT(*) c FROM attendance WHERE student_id=?'], ['incidents', 'SELECT COUNT(*) c FROM incidents WHERE student_id=?'],
  ['documents', 'SELECT COUNT(*) c FROM documents WHERE student_id=?'], ['prêts', 'SELECT COUNT(*) c FROM loans WHERE student_id=?'],
  ['quiz et devoirs', 'SELECT (SELECT COUNT(*) FROM quiz_attempts WHERE student_id=s.id) + (SELECT COUNT(*) FROM homework_submissions WHERE student_id=s.id) c FROM students s WHERE s.id=?'],
  ['inscriptions antérieures', 'SELECT COUNT(*) c FROM enrollments e JOIN students s ON s.id=e.student_id WHERE e.student_id=? AND e.year_id NOT IN (SELECT year_id FROM classes WHERE id=s.class_id)']];

RES.teachers.afterList = (rows, user) => (['admin', 'directeur', 'secretaire', 'comptable'].includes(user.role)
  ? rows : rows.map(({ id, first_name, last_name, subject_id }) => ({ id, first_name, last_name, subject_id })));
RES.announcements.beforeInsert = (d) => { if (!d.created_on) d.created_on = today(); };
RES.students.beforeInsert = (d, req) => {
  if (studentLimitReached()) throw new HttpError(402, 'Limite d\'élèves de la licence atteinte : contactez l\'éditeur pour l\'étendre');
  if (!d.status) d.status = 'inscrit';
  checkDuplicate(d, null, req);
  if (d.status === 'inscrit') checkCapacity(d.class_id, null, req);
};
RES.students.beforeUpdate = (data, existing, req) => {
  const m = { ...existing, ...data };
  if (['first_name', 'last_name', 'birth_date'].some((k) => k in data)) checkDuplicate(m, existing.id, req);
  if (m.status === 'inscrit' && (data.class_id !== undefined && data.class_id !== existing.class_id || (data.status === 'inscrit' && existing.status !== 'inscrit'))) checkCapacity(m.class_id, existing.id, req);
};
RES.students.beforeDelete = (row) => {
  const found = HISTORY.filter(([, sql]) => db.prepare(sql).get(row.id).c > 0).map(([label]) => label);
  if (found.length) throw new HttpError(409, `Cet élève a un historique (${found.join(', ')}) : passez son statut à « radié » au lieu de le supprimer.`);
};
RES.students.filters = ['status'];
RES.timetable.beforeInsert = (d) => checkTimetable(d);
RES.timetable.beforeUpdate = (data, existing) => checkTimetable({ ...existing, ...data }, existing.id);
RES.classes.beforeDelete = (row) => {
  const n = (sql) => db.prepare(sql).get(row.id).c;
  if (n('SELECT COUNT(*) c FROM students WHERE class_id=?') || n('SELECT COUNT(*) c FROM enrollments WHERE class_id=?') || n('SELECT COUNT(*) c FROM assessments WHERE class_id=?'))
    throw new HttpError(409, 'Cette classe a des élèves, des inscriptions ou des évaluations : elle ne peut pas être supprimée.');
};
RES.levels.beforeDelete = (row) => {
  if (db.prepare('SELECT COUNT(*) c FROM classes WHERE level_id=?').get(row.id).c) throw new HttpError(409, 'Ce niveau est utilisé par des classes.');
};
RES.years.beforeInsert = (d) => { if (d.current) db.prepare('UPDATE years SET current=0 WHERE current=1').run(); };
RES.years.beforeUpdate = (data, existing) => {
  if (data.current === 1) db.prepare('UPDATE years SET current=0 WHERE current=1 AND id<>?').run(existing.id);
  else if (data.current === 0 && existing.current === 1) throw new HttpError(409, 'Une année doit rester courante : activez d\'abord une autre année.');
};
RES.years.beforeDelete = (row) => {
  if (row.current) throw new HttpError(409, 'L\'année courante ne peut pas être supprimée.');
  if (db.prepare('SELECT COUNT(*) c FROM classes WHERE year_id=?').get(row.id).c) throw new HttpError(409, 'Cette année a des classes.');
};
for (const [name, def] of Object.entries(RES)) { def.scope = (u) => scope(name, u); mountCrud(api, name, def); }

/* level_subjects (composite key) */
api.delete('/level_subjects', (req, res) => {
  if (!can(req.user, 'level_subjects', 'write')) return err(res, 403, 'Accès refusé');
  const { level_id, subject_id, track = '' } = req.query;
  db.prepare('DELETE FROM level_subjects WHERE level_id=? AND subject_id=? AND track=?').run(Number(level_id), Number(subject_id), String(track));
  res.json({ ok: true });
});
api.post('/level_subjects', (req, res) => {
  if (!can(req.user, 'level_subjects', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const d = pick(RES.level_subjects, req.body || {}, false);
    db.prepare(`INSERT INTO level_subjects(level_id,subject_id,track,coef,hours_week) VALUES (?,?,?,?,?)
      ON CONFLICT(level_id,subject_id,track) DO UPDATE SET coef=excluded.coef, hours_week=excluded.hours_week`)
      .run(d.level_id, d.subject_id, d.track || '', d.coef, d.hours_week ?? 2);
    res.status(201).json({ ok: true });
  } catch (e) { err(res, 400, dbMsg(e)); }
});

/* ---------- school ---------- */
api.get('/school', (req, res) => res.json(db.prepare('SELECT * FROM school WHERE id=1').get() || {}));
api.put('/school', (req, res) => {
  if (!can(req.user, 'school', 'write')) return err(res, 403, 'Accès refusé');
  const f = ['name', 'name_ar', 'city', 'address', 'phone', 'email', 'ice', 'academie', 'direction_provinciale'];
  const b = req.body || {};
  const vals = f.map((k) => (b[k] == null ? null : String(b[k]).slice(0, 200)));
  if (!vals[0]) return err(res, 400, 'Nom requis');
  db.prepare(`UPDATE school SET ${f.map((k) => `${k}=?`).join(',')} WHERE id=1`).run(...vals);
  res.json({ ok: true });
});

/* ---------- student detail / parents ---------- */
function studentAllowed(user, id) {
  const ids = visibleStudentIds(user);
  return ids === null || ids.includes(id);
}

api.get('/students/:id/full', (req, res) => {
  const id = Number(req.params.id);
  if (!studentAllowed(req.user, id)) return err(res, 403, 'Accès refusé');
  const s = db.prepare(`SELECT s.*, c.name AS class_name, l.name AS level_name, l.cycle FROM students s
    LEFT JOIN classes c ON c.id=s.class_id LEFT JOIN levels l ON l.id=c.level_id WHERE s.id=?`).get(id);
  if (!s) return err(res, 404, 'Introuvable');
  const parents = can(req.user, 'parents', 'read')
    ? db.prepare(`SELECT p.*, sp.relation FROM parents p JOIN student_parents sp ON sp.parent_id=p.id WHERE sp.student_id=?`).all(id)
    : [];
  res.json({ ...s, parents });
});

api.post('/students/:id/parents', (req, res) => {
  if (!can(req.user, 'students', 'write')) return err(res, 403, 'Accès refusé');
  const { parent_id, relation = 'parent' } = req.body || {};
  try {
    db.prepare('INSERT OR REPLACE INTO student_parents(student_id,parent_id,relation) VALUES (?,?,?)').run(Number(req.params.id), Number(parent_id), String(relation).slice(0, 30));
    res.json({ ok: true });
  } catch (e) { err(res, 400, dbMsg(e)); }
});
api.delete('/students/:id/parents/:pid', (req, res) => {
  if (!can(req.user, 'students', 'write')) return err(res, 403, 'Accès refusé');
  db.prepare('DELETE FROM student_parents WHERE student_id=? AND parent_id=?').run(Number(req.params.id), Number(req.params.pid));
  res.json({ ok: true });
});

/* ---------- class subjects ---------- */
api.get('/classes/:id/subjects', (req, res) => {
  const ids = visibleClassIds(req.user);
  if (ids && !ids.includes(Number(req.params.id))) return err(res, 403, 'Accès refusé');
  res.json(classSubjects(Number(req.params.id)));
});
api.put('/classes/:id/subjects', (req, res) => {
  if (!can(req.user, 'classes', 'write')) return err(res, 403, 'Accès refusé');
  const list = Array.isArray(req.body) ? req.body : [];
  try {
    tx(() => {
      db.prepare('DELETE FROM class_subjects WHERE class_id=?').run(Number(req.params.id));
      for (const x of list) db.prepare('INSERT INTO class_subjects(class_id,subject_id,teacher_id) VALUES (?,?,?)')
        .run(Number(req.params.id), Number(x.subject_id), x.teacher_id ? Number(x.teacher_id) : null);
    });
    res.json({ ok: true });
  } catch (e) { err(res, 400, dbMsg(e)); }
});
api.get('/classes/:id/students', (req, res) => {
  const ids = visibleClassIds(req.user);
  if (ids && !ids.includes(Number(req.params.id))) return err(res, 403, 'Accès refusé');
  const sc = req.user.role === 'parent' || req.user.role === 'eleve' ? visibleStudentIds(req.user) : null;
  const rows = db.prepare(`SELECT id,massar,first_name,last_name,gender,status FROM students WHERE class_id=? ${sc ? `AND id IN (${inList(sc)})` : ''}
    ORDER BY last_name, first_name`).all(Number(req.params.id), ...(sc || []));
  res.json(rows);
});

/* ---------- timetable view ---------- */
api.get('/timetable-view', (req, res) => {
  const { class_id, teacher_id } = req.query;
  const ids = visibleClassIds(req.user);
  const where = [], params = [];
  if (class_id) { where.push('t.class_id=?'); params.push(Number(class_id)); }
  if (teacher_id) { where.push('t.teacher_id=?'); params.push(Number(teacher_id)); }
  if (ids) { where.push(`t.class_id IN (${inList(ids)})`); params.push(...ids); }
  res.json(db.prepare(`SELECT t.*, s.name AS subject, c.name AS class_name, te.first_name || ' ' || te.last_name AS teacher
    FROM timetable t JOIN subjects s ON s.id=t.subject_id JOIN classes c ON c.id=t.class_id LEFT JOIN teachers te ON te.id=t.teacher_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY t.day, t.start_time`).all(...params));
});

/* ---------- attendance ---------- */
api.get('/attendance', (req, res) => {
  const { class_id, date, student_id, from, to } = req.query;
  const where = [], params = [];
  const ids = visibleStudentIds(req.user);
  if (ids) { where.push(`a.student_id IN (${inList(ids)})`); params.push(...ids); }
  if (class_id) { where.push('s.class_id=?'); params.push(Number(class_id)); }
  if (student_id) { where.push('a.student_id=?'); params.push(Number(student_id)); }
  if (date) { where.push('a.date=?'); params.push(String(date)); }
  if (from && isDate(from)) { where.push('a.date>=?'); params.push(from); }
  if (to && isDate(to)) { where.push('a.date<=?'); params.push(to); }
  res.json(db.prepare(`SELECT a.*, s.first_name, s.last_name, s.class_id FROM attendance a JOIN students s ON s.id=a.student_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY a.date DESC, s.last_name LIMIT 2000`).all(...params));
});

function teacherOwnsClass(user, classId) {
  if (user.role !== 'enseignant') return true;
  return db.prepare('SELECT 1 FROM class_subjects WHERE class_id=? AND teacher_id=? LIMIT 1').get(classId, user.ref_id) != null;
}

api.post('/attendance/bulk', (req, res) => {
  if (!can(req.user, 'attendance', 'write')) return err(res, 403, 'Accès refusé');
  const { class_id, date, records } = req.body || {};
  const period = req.body?.period == null ? 0 : Number(req.body.period);
  if (!Number.isInteger(period) || period < 0 || period > 20) return err(res, 400, 'Séance invalide (0 = journée, 1 à 20)');
  if (!isDate(date)) return err(res, 400, 'Date invalide');
  if (!Array.isArray(records)) return err(res, 400, 'Liste requise');
  if (!teacherOwnsClass(req.user, Number(class_id))) return err(res, 403, 'Cette classe ne vous est pas affectée');
  try {
    tx(() => {
      // seule la séance concernée est remplacée : l'appel d'un autre enseignant (autre séance) n'est jamais effacé
      db.prepare(`DELETE FROM attendance WHERE date=? AND period=? AND student_id IN (SELECT id FROM students WHERE class_id=?)`).run(date, period, Number(class_id));
      for (const r of records) {
        if (!['absence', 'retard'].includes(r.kind)) continue;
        const ok = db.prepare('SELECT 1 FROM students WHERE id=? AND class_id=?').get(Number(r.student_id), Number(class_id));
        if (!ok) throw new Error('Élève hors de la classe');
        db.prepare('INSERT INTO attendance(student_id,date,kind,minutes,justified,reason,recorded_by,period,teacher_id) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(Number(r.student_id), date, r.kind, r.kind === 'retard' ? Number(r.minutes) || 0 : null, r.justified ? 1 : 0, r.reason ? String(r.reason).slice(0, 200) : null, req.user.id, period, req.user.role === 'enseignant' ? req.user.ref_id : null);
      }
      db.prepare(`INSERT INTO attendance_rolls (class_id, date, period, expected, absent)
        SELECT ?, ?, ?, COUNT(*), COUNT(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM attendance a WHERE a.student_id=e.student_id AND a.date=? AND a.period=? AND a.kind='absence'
        )) FROM enrollments e WHERE e.class_id=? AND e.status='inscrit' HAVING COUNT(*) > 0
        ON CONFLICT (class_id,date,period) DO UPDATE SET expected=excluded.expected, absent=excluded.absent`)
        .run(Number(class_id), date, period, date, period, Number(class_id));
    });
    audit(req.user, 'attendance', 'classes', Number(class_id), { date, period, n: records.length });
    res.json({ ok: true });
  } catch (e) { err(res, 400, dbMsg(e)); }
});
api.put('/attendance/:id', (req, res) => {
  if (!can(req.user, 'attendance', 'write')) return err(res, 403, 'Accès refusé');
  const { justified, reason } = req.body || {};
  const row = db.prepare('SELECT a.id, s.class_id FROM attendance a JOIN students s ON s.id=a.student_id WHERE a.id=?').get(Number(req.params.id));
  if (!row) return err(res, 404, 'Introuvable');
  if (!teacherOwnsClass(req.user, row.class_id)) return err(res, 403, 'Cette classe ne vous est pas affectée');
  db.prepare('UPDATE attendance SET justified=?, reason=? WHERE id=?').run(justified ? 1 : 0, reason ? String(reason).slice(0, 200) : null, row.id);
  audit(req.user, 'update', 'attendance', row.id, { justified: !!justified });
  res.json({ ok: true });
});

/* ---------- assessments & grades ---------- */
api.get('/assessments', (req, res) => {
  const { class_id, semester, subject_id } = req.query;
  const ids = visibleClassIds(req.user);
  const where = [], params = [];
  if (class_id) { where.push('a.class_id=?'); params.push(Number(class_id)); }
  if (semester) { where.push('a.semester=?'); params.push(Number(semester)); }
  if (subject_id) { where.push('a.subject_id=?'); params.push(Number(subject_id)); }
  if (ids) { where.push(`a.class_id IN (${inList(ids)})`); params.push(...ids); }
  res.json(db.prepare(`SELECT a.*, s.name AS subject, c.name AS class_name FROM assessments a JOIN subjects s ON s.id=a.subject_id JOIN classes c ON c.id=a.class_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY a.date DESC, a.id DESC LIMIT 1000`).all(...params));
});

function teacherCanGrade(user, classId, subjectId) {
  if (user.role !== 'enseignant') return true;
  return db.prepare('SELECT 1 FROM class_subjects WHERE class_id=? AND subject_id=? AND teacher_id=?').get(classId, subjectId, user.ref_id) != null;
}

api.post('/assessments', (req, res) => {
  if (!can(req.user, 'assessments', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const b = req.body || {};
    const d = {
      class_id: coerce(I(true), b.class_id, 'class_id'), subject_id: coerce(I(true), b.subject_id, 'subject_id'),
      semester: [1, 2].includes(Number(b.semester)) ? Number(b.semester) : (() => { throw new Error('Semestre invalide'); })(),
      kind: coerce(T(false, 20), b.kind, 'kind') || 'controle', title: coerce(T(true), b.title, 'title'),
      date: coerce(D(), b.date, 'date') || today(), max_score: coerce(R(), b.max_score, 'max_score') ?? 20, weight: coerce(R(), b.weight, 'weight') ?? 1,
    };
    if (d.max_score <= 0 || d.weight <= 0) throw new Error('Barème et coefficient doivent être positifs');
    if (!teacherCanGrade(req.user, d.class_id, d.subject_id)) return err(res, 403, 'Matière non affectée à cet enseignant');
    const r = db.prepare('INSERT INTO assessments(class_id,subject_id,semester,kind,title,date,max_score,weight) VALUES (?,?,?,?,?,?,?,?)')
      .run(d.class_id, d.subject_id, d.semester, d.kind, d.title, d.date, d.max_score, d.weight);
    res.status(201).json({ id: Number(r.lastInsertRowid) });
  } catch (e) { err(res, 400, dbMsg(e)); }
});
api.delete('/assessments/:id', (req, res) => {
  if (!can(req.user, 'assessments', 'write')) return err(res, 403, 'Accès refusé');
  const a = db.prepare('SELECT * FROM assessments WHERE id=?').get(Number(req.params.id));
  if (!a) return err(res, 404, 'Introuvable');
  if (!teacherCanGrade(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Accès refusé');
  db.prepare('DELETE FROM assessments WHERE id=?').run(a.id);
  res.json({ ok: true });
});

api.get('/assessments/:id/grades', (req, res) => {
  const a = db.prepare('SELECT * FROM assessments WHERE id=?').get(Number(req.params.id));
  if (!a) return err(res, 404, 'Introuvable');
  const sc = visibleStudentIds(req.user);
  if (req.user.role === 'enseignant' && !teacherCanGrade(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Accès refusé');
  const rows = db.prepare(`SELECT s.id AS student_id, s.first_name, s.last_name, g.value, COALESCE(g.absent,0) AS absent
    FROM students s LEFT JOIN grades g ON g.student_id=s.id AND g.assessment_id=? WHERE s.class_id=? AND s.status='inscrit'
    ${sc && req.user.role !== 'enseignant' ? `AND s.id IN (${inList(sc)})` : ''} ORDER BY s.last_name, s.first_name`)
    .all(a.id, a.class_id, ...(sc && req.user.role !== 'enseignant' ? sc : []));
  res.json({ assessment: a, grades: rows });
});

api.put('/assessments/:id/grades', (req, res) => {
  if (!can(req.user, 'grades', 'write')) return err(res, 403, 'Accès refusé');
  const a = db.prepare('SELECT * FROM assessments WHERE id=?').get(Number(req.params.id));
  if (!a) return err(res, 404, 'Introuvable');
  if (!teacherCanGrade(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Matière non affectée à cet enseignant');
  const list = Array.isArray(req.body) ? req.body : [];
  try {
    tx(() => {
      for (const g of list) {
        const ok = db.prepare('SELECT 1 FROM students WHERE id=? AND class_id=?').get(Number(g.student_id), a.class_id);
        if (!ok) throw new Error('Élève hors de la classe');
        const absent = g.absent ? 1 : 0;
        let v = g.value === '' || g.value == null ? null : Number(g.value);
        if (v != null && (!Number.isFinite(v) || v < 0 || v > a.max_score)) throw new Error(`Note invalide (0 à ${a.max_score})`);
        if (absent) v = null;
        db.prepare(`INSERT INTO grades(assessment_id,student_id,value,absent) VALUES (?,?,?,?)
          ON CONFLICT(assessment_id,student_id) DO UPDATE SET value=excluded.value, absent=excluded.absent`).run(a.id, Number(g.student_id), v, absent);
      }
    });
    audit(req.user, 'grades', 'assessments', a.id, { n: list.length });
    res.json({ ok: true });
  } catch (e) { err(res, 400, dbMsg(e)); }
});

api.get('/results/:classId', (req, res) => {
  const ids = visibleClassIds(req.user);
  if (ids && !ids.includes(Number(req.params.classId))) return err(res, 403, 'Accès refusé');
  const r = classResults(Number(req.params.classId), Number(req.query.semester ?? 1));
  if (['parent', 'eleve'].includes(req.user.role)) { // no other pupils' marks
    const mine = visibleStudentIds(req.user);
    r.students = r.students.filter((s) => mine.includes(s.id));
  }
  res.json(r);
});
api.get('/bulletin/:studentId', (req, res) => {
  const id = Number(req.params.studentId);
  if (!studentAllowed(req.user, id)) return err(res, 403, 'Accès refusé');
  const sem = Number(req.query.semester ?? 1);
  if (![0, 1, 2].includes(sem)) return err(res, 400, 'Semestre invalide');
  const b = bulletin(id, sem);
  b ? res.json(b) : err(res, 404, 'Bulletin indisponible');
});

/* ---------- finance ---------- */
const invoiceSql = `SELECT i.*, s.first_name, s.last_name, s.class_id,
    COALESCE((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id),0) AS paid,
    (i.amount - i.discount) AS due_total
  FROM invoices i JOIN students s ON s.id=i.student_id`;
const STATUS_SQL = `CASE WHEN paid >= due_total - 0.005 THEN 'payee' WHEN due_date < ? THEN 'impayee' WHEN paid > 0 THEN 'partielle' ELSE 'a_payer' END`;

api.get('/invoices', (req, res) => {
  if (!can(req.user, 'invoices', 'read')) return err(res, 403, 'Accès refusé');
  const where = ['i.cancelled=0'], params = [];
  const ids = visibleStudentIds(req.user);
  if (ids) { where.push(`i.student_id IN (${inList(ids)})`); params.push(...ids); }
  if (req.query.student_id) { where.push('i.student_id=?'); params.push(Number(req.query.student_id)); }
  if (req.query.class_id) { where.push('s.class_id=?'); params.push(Number(req.query.class_id)); }
  const sql = `SELECT *, ${STATUS_SQL} AS status FROM (${invoiceSql} WHERE ${where.join(' AND ')}) x`;
  const filter = ['payee', 'impayee', 'partielle', 'a_payer'].includes(req.query.status) ? ' WHERE status=?' : '';
  const base = [today(), ...params];
  const total = db.prepare(`SELECT COUNT(*) c FROM (${sql})${filter}`).get(...base, ...(filter ? [req.query.status] : [])).c;
  const { limit, offset } = pageParams(req, 10000, 1000);
  const rows = db.prepare(`SELECT * FROM (${sql})${filter} ORDER BY due_date DESC, id DESC LIMIT ${limit} OFFSET ${offset}`).all(...base, ...(filter ? [req.query.status] : []))
    .map((r) => ({ ...r, balance: round2(r.due_total - r.paid) }));
  res.set('X-Total-Count', String(total));
  res.json(rows);
});

api.post('/invoices', (req, res) => {
  if (!can(req.user, 'invoices', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const b = req.body || {};
    const amount = round2(coerce(R(true), b.amount, 'amount'));
    if (amount <= 0) throw new Error('Montant invalide');
    const sid = coerce(I(true), b.student_id, 'student_id');
    const discount = round2(coerce(R(), b.discount, 'discount') ?? 0);
    if (discount < 0 || discount > amount) throw new Error('Remise invalide');
    const id = createInvoice({ student_id: sid, label: coerce(T(true), b.label, 'label'), kind: b.kind || 'autre', due_date: coerce(D(true), b.due_date, 'due_date'), amount, discount });
    audit(req.user, 'create', 'invoices', id);
    res.status(201).json({ id });
  } catch (e) { err(res, 400, dbMsg(e)); }
});

/** Numéro de facture : séquence annuelle persistante, jamais réutilisée (même après annulation). */
function nextNumber() {
  const y = new Date().getFullYear();
  return `F${y}-${String(nextSeq(`invoice-${y}`)).padStart(5, '0')}`;
}
export function createInvoice(d) {
  return tx(() => {
    const r = db.prepare('INSERT INTO invoices(number,student_id,label,kind,issue_date,due_date,amount,discount) VALUES (?,?,?,?,?,?,?,?)')
      .run(nextNumber(), d.student_id, d.label, d.kind, d.issue_date || today(), d.due_date, round2(d.amount), round2(d.discount || 0));
    const id = Number(r.lastInsertRowid);
    postInvoice(db.prepare('SELECT * FROM invoices WHERE id=?').get(id));
    return id;
  });
}

/** Generate invoices of a fee plan for a class/level, one per month for tuition. */
api.post('/invoices/generate', (req, res) => {
  if (!can(req.user, 'invoices', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const { fee_plan_id, class_id, first_due } = req.body || {};
    if (!isDate(first_due)) throw new Error('Première échéance invalide');
    const plan = db.prepare('SELECT * FROM fee_plans WHERE id=?').get(Number(fee_plan_id));
    if (!plan) throw new Error('Tarif introuvable');
    const students = db.prepare(`SELECT s.id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.status='inscrit' AND c.level_id=? ${class_id ? 'AND c.id=?' : ''}`)
      .all(plan.level_id, ...(class_id ? [Number(class_id)] : []));
    let n = 0;
    tx(() => {
      for (const s of students) {
        for (let m = 0; m < plan.months; m++) {
          const d = new Date(first_due + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m);
          const label = plan.months > 1 ? `${plan.label} (${m + 1}/${plan.months})` : plan.label;
          const dup = db.prepare('SELECT 1 FROM invoices WHERE student_id=? AND label=? AND cancelled=0').get(s.id, label);
          if (dup) continue;
          createInvoice({ student_id: s.id, label, kind: plan.kind, due_date: d.toISOString().slice(0, 10), amount: plan.amount });
          n++;
        }
      }
    });
    audit(req.user, 'generate', 'invoices', null, { plan: plan.id, n });
    res.json({ created: n });
  } catch (e) { err(res, 400, dbMsg(e)); }
});

api.post('/invoices/:id/payments', (req, res) => {
  if (!can(req.user, 'payments', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const inv = db.prepare(`${invoiceSql} WHERE i.id=? AND i.cancelled=0`).get(Number(req.params.id));
    if (!inv) return err(res, 404, 'Facture introuvable');
    const b = req.body || {};
    const amount = round2(coerce(R(true), b.amount, 'amount'));
    const balance = round2(inv.due_total - inv.paid);
    if (amount <= 0) throw new Error('Montant invalide');
    if (amount > balance + 0.005) throw new Error(`Le montant dépasse le solde restant (${balance.toFixed(2)} MAD)`);
    const method = coerce(E(['especes', 'cheque', 'virement', 'carte', 'autre'], true), b.method || 'especes', 'method');
    const r = db.prepare('INSERT INTO payments(invoice_id,amount,method,paid_on,reference,recorded_by) VALUES (?,?,?,?,?,?)')
      .run(inv.id, amount, method, coerce(D(), b.paid_on, 'paid_on') || today(), b.reference ? String(b.reference).slice(0, 60) : null, req.user.id);
    postPayment(db.prepare('SELECT * FROM payments WHERE id=?').get(Number(r.lastInsertRowid)), inv.number);
    audit(req.user, 'payment', 'invoices', inv.id, { amount, method });
    res.status(201).json({ id: Number(r.lastInsertRowid) });
  } catch (e) { sendErr(res, e); }
});

/** Annulation d'un paiement (chèque rejeté, erreur de saisie) : le paiement reste visible, marqué annulé, avec une écriture comptable inverse. */
api.post('/payments/:id/cancel', (req, res) => {
  if (!can(req.user, 'payments', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 3) throw new Error('Motif obligatoire (3 caractères minimum)');
    const p = db.prepare('SELECT * FROM payments WHERE id=?').get(Number(req.params.id));
    if (!p) return err(res, 404, 'Paiement introuvable');
    if (p.voided_at) throw new Error('Ce paiement est déjà annulé');
    tx(() => {
      db.prepare("UPDATE payments SET voided_at=datetime('now'), voided_by=?, void_reason=? WHERE id=?").run(req.user.id, reason.slice(0, 200), p.id);
      reversePayment(p);
    });
    audit(req.user, 'payment-void', 'payments', p.id, { reason, amount: p.amount });
    res.json({ ok: true });
  } catch (e) { sendErr(res, e); }
});
api.get('/invoices/:id/payments', (req, res) => {
  if (!can(req.user, 'payments', 'read')) return err(res, 403, 'Accès refusé');
  const inv = db.prepare('SELECT student_id FROM invoices WHERE id=?').get(Number(req.params.id));
  if (!inv || !studentAllowed(req.user, inv.student_id)) return err(res, 404, 'Introuvable');
  res.json(db.prepare('SELECT * FROM payments WHERE invoice_id=? ORDER BY paid_on').all(Number(req.params.id)));
});
api.post('/invoices/:id/cancel', (req, res) => {
  if (!can(req.user, 'invoices', 'write')) return err(res, 403, 'Accès refusé');
  const paid = db.prepare('SELECT COALESCE(SUM(amount),0) s FROM valid_payments WHERE invoice_id=?').get(Number(req.params.id)).s;
  if (paid > 0) return err(res, 400, 'Facture déjà payée en partie : annulation impossible');
  const inv = db.prepare('SELECT * FROM invoices WHERE id=?').get(Number(req.params.id));
  if (!inv) return err(res, 404, 'Facture introuvable');
  if (inv.cancelled) return err(res, 400, 'Facture déjà annulée');
  try {
    tx(() => {
      db.prepare('UPDATE invoices SET cancelled=1 WHERE id=?').run(inv.id);
      reverseInvoice(inv); // écriture inverse : l'écriture d'origine reste dans les livres
    });
  } catch (e) { return sendErr(res, e); }
  audit(req.user, 'cancel', 'invoices', inv.id);
  res.json({ ok: true });
});

api.get('/finance/summary', (req, res) => {
  if (!can(req.user, 'fee_plans', 'read')) return err(res, 403, 'Accès refusé');
  const t = db.prepare(`SELECT COALESCE(SUM(i.amount-i.discount),0) AS billed,
      COALESCE(SUM((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id)),0) AS collected
    FROM invoices i WHERE i.cancelled=0`).get();
  const overdue = db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(i.amount-i.discount-COALESCE((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id),0)),0) AS amount
    FROM invoices i WHERE i.cancelled=0 AND i.due_date<? AND (i.amount-i.discount) > COALESCE((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id),0)+0.005`).get(today());
  const byMonth = db.prepare(`SELECT substr(paid_on,1,7) AS month, SUM(amount) AS total FROM valid_payments GROUP BY 1 ORDER BY 1 DESC LIMIT 12`).all().reverse();
  res.json({ billed: t.billed, collected: t.collected, outstanding: t.billed - t.collected, overdue_count: overdue.n, overdue_amount: overdue.amount, by_month: byMonth });
});

/* ---------- library loans ---------- */
api.get('/loans', (req, res) => {
  if (!can(req.user, 'loans', 'read')) return err(res, 403, 'Accès refusé');
  res.json(db.prepare(`SELECT l.*, b.title, s.first_name || ' ' || s.last_name AS student, t.first_name || ' ' || t.last_name AS teacher
    FROM loans l JOIN books b ON b.id=l.book_id LEFT JOIN students s ON s.id=l.student_id LEFT JOIN teachers t ON t.id=l.teacher_id
    ORDER BY (l.returned_on IS NULL) DESC, l.due_on LIMIT 500`).all());
});
api.post('/loans', (req, res) => {
  if (!can(req.user, 'loans', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const { book_id, student_id, teacher_id, due_on } = req.body || {};
    if (!student_id === !teacher_id) throw new Error('Choisir un élève ou un enseignant');
    if (!isDate(due_on)) throw new Error('Date de retour invalide');
    const b = db.prepare('SELECT copies FROM books WHERE id=?').get(Number(book_id));
    if (!b) throw new Error('Livre introuvable');
    const out = db.prepare('SELECT COUNT(*) c FROM loans WHERE book_id=? AND returned_on IS NULL').get(Number(book_id)).c;
    if (out >= b.copies) throw new Error('Aucun exemplaire disponible');
    const r = db.prepare('INSERT INTO loans(book_id,student_id,teacher_id,loaned_on,due_on) VALUES (?,?,?,?,?)')
      .run(Number(book_id), student_id ? Number(student_id) : null, teacher_id ? Number(teacher_id) : null, today(), due_on);
    res.status(201).json({ id: Number(r.lastInsertRowid) });
  } catch (e) { err(res, 400, dbMsg(e)); }
});
api.post('/loans/:id/return', (req, res) => {
  if (!can(req.user, 'loans', 'write')) return err(res, 403, 'Accès refusé');
  const r = db.prepare('UPDATE loans SET returned_on=? WHERE id=? AND returned_on IS NULL').run(today(), Number(req.params.id));
  r.changes ? res.json({ ok: true }) : err(res, 404, 'Prêt introuvable ou déjà rendu');
});

/* ---------- users (admin) ---------- */
api.get('/users', (req, res) => {
  if (!can(req.user, 'users', 'read')) return err(res, 403, 'Accès refusé');
  res.json(db.prepare('SELECT id,email,name,role,ref_id,locale,active FROM users ORDER BY role, name').all());
});
api.post('/users', (req, res) => {
  if (!can(req.user, 'users', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const b = req.body || {};
    const role = coerce(E(['admin', 'directeur', 'secretaire', 'comptable', 'enseignant', 'parent', 'eleve'], true), b.role, 'role');
    const pw = String(b.password || '');
    const email = coerce(T(true), b.email, 'email').toLowerCase();
    const bad = checkPassword(pw, { email });
    if (bad) throw new Error(bad);
    const r = db.prepare('INSERT INTO users(email,name,role,password_hash,ref_id) VALUES (?,?,?,?,?)')
      .run(email, coerce(T(true), b.name, 'name'), role, hashPassword(pw), b.ref_id ? Number(b.ref_id) : null);
    audit(req.user, 'create', 'users', Number(r.lastInsertRowid));
    res.status(201).json({ id: Number(r.lastInsertRowid) });
  } catch (e) { err(res, 400, dbMsg(e)); }
});
api.put('/users/:id', (req, res) => {
  if (!can(req.user, 'users', 'write')) return err(res, 403, 'Accès refusé');
  try {
    const b = req.body || {};
    if (b.password) {
      const target = db.prepare('SELECT email FROM users WHERE id=?').get(Number(req.params.id));
      if (!target) return err(res, 404, 'Utilisateur introuvable');
      const bad = checkPassword(String(b.password), { email: target.email });
      if (bad) throw new Error(bad);
      db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(String(b.password)), Number(req.params.id));
      destroyOtherSessions(Number(req.params.id), Number(req.params.id) === req.user.id ? req.sessionToken : null);
    }
    if (b.active !== undefined) {
      if (Number(req.params.id) === req.user.id && !b.active) throw new Error('Impossible de désactiver votre propre compte');
      db.prepare('UPDATE users SET active=? WHERE id=?').run(b.active ? 1 : 0, Number(req.params.id));
    }
    audit(req.user, 'update', 'users', Number(req.params.id));
    res.json({ ok: true });
  } catch (e) { err(res, 400, dbMsg(e)); }
});
api.post('/me/password', (req, res) => {
  const { current = '', next = '' } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  if (!verifyPassword(String(current), u.password_hash)) return err(res, 400, 'Mot de passe actuel incorrect');
  const bad = checkPassword(String(next), { email: u.email });
  if (bad) return err(res, 400, bad);
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(String(next)), u.id);
  destroyOtherSessions(u.id, req.sessionToken);   // les autres appareils/sessions doivent se reconnecter
  audit(req.user, 'password', 'users', u.id);
  res.json({ ok: true });
});

api.get('/audit', (req, res) => {
  if (!can(req.user, 'audit_log', 'read')) return err(res, 403, 'Accès refusé');
  res.json(db.prepare('SELECT a.*, u.name AS user FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 300').all());
});

/* ---------- dashboard ---------- */
api.get('/dashboard', (req, res) => {
  const u = req.user;
  const one = (sql, ...p) => db.prepare(sql).get(...p);
  if (req.query.view === 'overview') {
    const overview = dashboardOverview(u, req.query);
    if (!overview) return err(res, 400, 'Filtres du tableau de bord invalides');
    if (u.role === 'admin') overview.backup_warnings = backupStatus().warnings;
    overview.license = licenseSummary();
    overview.announcements = dashboardAnnouncements(u);
    return res.json(overview);
  }
  const out = { role: u.role };
  if (['admin', 'directeur', 'secretaire', 'comptable'].includes(u.role)) {
    out.counts = {
      students: one("SELECT COUNT(*) c FROM students WHERE status='inscrit'").c,
      parents: one('SELECT COUNT(*) c FROM parents').c,
      teachers: one('SELECT COUNT(*) c FROM teachers WHERE active=1').c,
      staff: one('SELECT COUNT(*) c FROM staff WHERE active=1').c,
      classes: one('SELECT COUNT(*) c FROM classes').c,
    };
    out.by_cycle = db.prepare(`SELECT l.cycle, COUNT(s.id) n FROM levels l LEFT JOIN classes c ON c.level_id=l.id
      LEFT JOIN students s ON s.class_id=c.id AND s.status='inscrit' GROUP BY l.cycle ORDER BY MIN(l.position)`).all();
    out.by_level = db.prepare(`SELECT l.name, COUNT(s.id) n FROM levels l LEFT JOIN classes c ON c.level_id=l.id
      LEFT JOIN students s ON s.class_id=c.id AND s.status='inscrit' GROUP BY l.id ORDER BY l.position`).all();
    out.absences_today = one("SELECT COUNT(*) c FROM attendance WHERE date=? AND kind='absence'", today()).c;
    out.absences_week = one("SELECT COUNT(*) c FROM attendance WHERE date>=date(?, '-7 day') AND kind='absence'", today()).c;
    out.loans_open = one('SELECT COUNT(*) c FROM loans WHERE returned_on IS NULL').c;
    if (can(u, 'fee_plans', 'read')) {
      const t = one(`SELECT COALESCE(SUM(i.amount-i.discount),0) billed, COALESCE(SUM((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id)),0) collected FROM invoices i WHERE i.cancelled=0`);
      const od = one(`SELECT COUNT(*) n FROM invoices i WHERE i.cancelled=0 AND i.due_date<? AND (i.amount-i.discount) > COALESCE((SELECT SUM(p.amount) FROM valid_payments p WHERE p.invoice_id=i.id),0)+0.005`, today());
      out.finance = { billed: t.billed, collected: t.collected, outstanding: t.billed - t.collected, overdue: od.n };
    }
  }
  if (['parent', 'eleve'].includes(u.role)) {
    const ids = visibleStudentIds(u);
    out.children = ids.length ? db.prepare(`SELECT s.id, s.first_name, s.last_name, c.name AS class_name FROM students s LEFT JOIN classes c ON c.id=s.class_id WHERE s.id IN (${inList(ids)})`).all(...ids) : [];
  }
  if (u.role === 'enseignant') {
    out.classes = db.prepare(`SELECT DISTINCT c.id, c.name FROM class_subjects cs JOIN classes c ON c.id=cs.class_id WHERE cs.teacher_id=? ORDER BY c.name`).all(u.ref_id);
  }
  if (u.role === 'admin') out.backup_warnings = backupStatus().warnings;
  out.license = licenseSummary();
  out.announcements = dashboardAnnouncements(u);
  res.json(out);
});

function dashboardAnnouncements(user) {
  const audience = { parent: 'parents', eleve: 'eleves', enseignant: 'enseignants' }[user.role] || 'personnel';
  return db.prepare(`SELECT id,title,body,created_on FROM announcements WHERE audience IN ('tous',?)
    ORDER BY created_on DESC, id DESC LIMIT 5`).all(audience);
}

registerTransport(api);
registerSchoolLife(api);
registerMessaging(api);
registerAccounting(api);
registerDocuments(api);
registerImportBackup(api);

api.use((req, res) => err(res, 404, 'Route inconnue'));
api.use((e, req, res, next) => { // eslint-disable-line no-unused-vars
  if (e.type === 'entity.parse.failed') return err(res, 400, 'JSON invalide');
  console.error(e);
  err(res, 500, 'Erreur interne');
});
