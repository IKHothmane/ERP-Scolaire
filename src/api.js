import express from 'express';
import { db, tx } from './db.js';
import {
  COOKIE, hashPassword, verifyPassword, createSession, destroySession, destroyOtherSessions, userFromToken, parseCookies,
  setSessionCookie, clearSessionCookie, can, audit, readAuditDetail, visibleStudentIds, visibleClassIds,
} from './auth.js';
import { checkPassword } from './password.js';
import { makeLimiter } from './ratelimit.js';
import { nextSeq, getSetting, setSetting } from './settings.js';
import { backupStatus } from './backup.js';
import { licenseGate, licenseSummary, installLicense, studentLimitReached } from './license.js';
import { classResults, bulletin, classSubjects } from './grades.js';
import { dashboardOverview } from './dashboard.js';
import './modules/schema.js';
import { registerAccounting } from './modules/accounting.js';
import { registerFinance } from './modules/finance.js';
import { registerTransport, registerTransportPublic } from './modules/transport.js';
import { registerSchoolLife } from './modules/school_life.js';
import { registerDemo } from './modules/demo.js';
import { DEMO } from './mode.js';
import { registerAdmissions, registerAdmissionsPublic } from './modules/admissions.js';
import { registerUsers, accessGate, PROFILES } from './modules/users.js';
import { registerEstablishment, moduleGate, checkYear } from './modules/establishment.js';
import { registerMessaging } from './modules/messaging.js';
import { registerDocuments, registerDocumentsPublic } from './modules/documents.js';
import { registerBulletins, bulletinFamily, savedBulletin } from './modules/bulletins.js';
import { registerLibrary, legacyBookRules } from './modules/library.js';
import { registerImportBackup } from './modules/import_backup.js';
import { registerAttendance } from './modules/attendance.js';
import { registerEvaluations } from './modules/evaluations.js';
export { createInvoice } from './modules/finance.js';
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
// Connexion automatique : UNIQUEMENT en développement (ERP_DEV=1) ou en démonstration (données fictives), serveur lié à la boucle locale et requête venant de la boucle locale.
const LOCAL_BIND = ['127.0.0.1', 'localhost', '::1'].includes(process.env.HOST || '127.0.0.1');
const DEV_EMAIL = process.env.ERP_DEV === '1' ? (process.env.DEV_AUTOLOGIN || 'admin@ecole.local') : '';
const isLoopback = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) && !req.headers['x-forwarded-for'];

api.use((req, res, next) => {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  req.user = userFromToken(token);
  req.sessionToken = token;
  if (!req.user && (DEV_EMAIL || DEMO) && LOCAL_BIND && isLoopback(req) && req.path !== '/auth/login' && req.path !== '/auth/logout' && req.query.manual !== '1') {
    const u = DEMO ? db.prepare("SELECT id FROM users WHERE role='admin' AND active=1 ORDER BY id LIMIT 1").get()
      : db.prepare('SELECT id FROM users WHERE email=? AND active=1').get(DEV_EMAIL);
    if (u) { const t = createSession(u.id, req.headers['user-agent']); setSessionCookie(res, t); req.user = userFromToken(t); }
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
      setSetting('establishment_code', process.env.ERP_ESTABLISHMENT_CODE || `ETB-${Date.now().toString(36).toUpperCase()}`);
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
  if (u.invited_at && Date.now() - Date.parse(u.invited_at) > 7 * 86400000) return err(res, 401, 'Invitation expirée : demandez-en une nouvelle');
  db.prepare("UPDATE users SET last_login_at=datetime('now') WHERE id=?").run(u.id);
  setSessionCookie(res, createSession(u.id, req.headers['user-agent']));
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
  const { id, email, name, role, ref_id, locale, profile, must_change } = req.user;
  res.json({ id, email, name, role, ref_id, locale, profile, must_change, modules: PROFILES[profile] ? Object.keys(PROFILES[profile].modules) : null });
});

registerTransportPublic(api);
registerDocumentsPublic(api);
registerDemo(api);
registerAdmissionsPublic(api);

// everything below needs a session
api.use((req, res, next) => (req.user ? next() : err(res, 401, 'Non connecté')));

/* ---------- licence : lecture seule si évaluation terminée sans licence ---------- */
api.use(licenseGate);
api.use(accessGate);
api.use(moduleGate);
registerAdmissions(api);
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
  levels: { table: 'levels', order: 'position', f: { cycle: E(['prescolaire', 'primaire', 'college', 'lycee'], true), code: T(true, 20), name: T(true), name_ar: T(), position: I(true) } },
  subjects: { table: 'subjects', order: 'name', f: { name: T(true), name_ar: T(), code: T(false, 20), archived: B() } },
  level_subjects: { table: 'level_subjects', order: 'level_id, subject_id', pk: ['level_id', 'subject_id', 'track'],
    f: { level_id: I(true), subject_id: I(true), track: T(false, 40), year_id: I(true), coef: R(true), hours_week: R(), mandatory: B() } },
  teachers: { table: 'teachers', order: 'last_name, first_name', search: ['first_name', 'last_name', 'cin'],
    f: { first_name: T(true), last_name: T(true), cin: T(false, 20), phone: T(false, 30), email: T(), subject_id: I(), hire_date: D(), active: B() } },
  staff: { table: 'staff', order: 'last_name, first_name', search: ['first_name', 'last_name', 'position'],
    f: { first_name: T(true), last_name: T(true), cin: T(false, 20), position: T(), phone: T(false, 30), email: T(), hire_date: D(), active: B() } },
  classes: { table: 'classes', order: 'level_id, name', f: { year_id: I(true), level_id: I(true), name: T(true, 40), track: T(false, 40), section: T(false, 20), main_teacher_id: I(), room: T(false, 40), capacity: I(), archived: B() } },
  parents: { table: 'parents', order: 'last_name, first_name', search: ['first_name', 'last_name', 'cin', 'phone'],
    f: { first_name: T(true), last_name: T(true), cin: T(false, 20), phone: T(false, 30), email: T(), job: T(), address: T(false, 300) } },
  students: { table: 'students', order: 'last_name, first_name', search: ['first_name', 'last_name', 'massar'],
    f: { massar: T(false, 20), first_name: T(true), last_name: T(true), first_name_ar: T(), last_name_ar: T(), gender: E(['M', 'F']),
      birth_date: D(), birth_place: T(), address: T(false, 300), class_id: I(), status: E(['preinscrit', 'inscrit', 'radie', 'diplome']), enrolled_on: D(), notes: T(false, 1000) } },
  timetable: { table: 'timetable', order: 'class_id, day, start_time',
    f: { class_id: I(true), subject_id: I(true), teacher_id: I(), day: I(true), start_time: T(true, 5), end_time: T(true, 5), room: T(false, 40) } },
  fee_plans: { table: 'fee_plans', order: 'level_id, kind', f: { level_id: I(true), label: T(true), kind: E(['inscription', 'scolarite', 'transport', 'cantine', 'assurance', 'autre'], true), amount: R(true), months: I(), category: T(false, 60), frequency: E(['mensuel', 'trimestriel', 'annuel']), bill_months: T(false, 40), due_day: I() } },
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

const toMin = (t) => Number(String(t).slice(0, 2)) * 60 + Number(String(t).slice(3, 5));
function timetableConfig() { try { return JSON.parse(getSetting('timetable_config', 'null')) || {}; } catch { return {}; } }
function checkTimetable(d, excludeId = -1) {
  if (!/^\d{2}:\d{2}$/.test(d.start_time) || !/^\d{2}:\d{2}$/.test(d.end_time) || d.start_time >= d.end_time) throw new Error('Horaires invalides');
  const cfg = timetableConfig();
  if (Array.isArray(cfg.days) && cfg.days.length && !cfg.days.includes(Number(d.day))) throw new Error('Jour non travaillé (voir la configuration des jours)');
  const clash = db.prepare(`SELECT 1 FROM timetable WHERE id<>? AND day=? AND start_time<? AND end_time>? AND (class_id=? OR (teacher_id IS NOT NULL AND teacher_id=?))`)
    .get(excludeId, d.day, d.end_time, d.start_time, d.class_id, d.teacher_id ?? -1);
  if (clash) throw new Error('Conflit d\'horaire (classe ou enseignant déjà occupé)');
  if (d.room) {
    const room = db.prepare(`SELECT 1 FROM timetable WHERE id<>? AND day=? AND start_time<? AND end_time>? AND room=? AND class_id<>?`)
      .get(excludeId, d.day, d.end_time, d.start_time, d.room, d.class_id);
    if (room) throw new Error('Conflit d\'horaire (salle déjà occupée)');
  }
  if (d.teacher_id && db.prepare('SELECT 1 FROM teacher_unavailability WHERE teacher_id=? AND day=? AND start_time<? AND end_time>?').get(d.teacher_id, d.day, d.end_time, d.start_time)) throw new Error('Enseignant indisponible sur ce créneau');
  // volume horaire hebdomadaire défini dans « Matières et coefficients » (année de la classe)
  const need = db.prepare(`SELECT ls.hours_week h, s.name FROM level_subjects ls JOIN classes c ON c.level_id=ls.level_id JOIN subjects s ON s.id=ls.subject_id
    WHERE c.id=? AND ls.subject_id=? AND ls.track IN ('', c.track) AND ls.year_id=(SELECT MAX(x.year_id) FROM level_subjects x WHERE x.level_id=c.level_id AND x.year_id<=c.year_id) ORDER BY ls.track DESC LIMIT 1`).get(d.class_id, d.subject_id);
  if (need && need.h > 0) {
    const used = db.prepare(`SELECT COALESCE(SUM((CAST(substr(end_time,1,2) AS INTEGER)*60+CAST(substr(end_time,4,2) AS INTEGER))-(CAST(substr(start_time,1,2) AS INTEGER)*60+CAST(substr(start_time,4,2) AS INTEGER))),0) m FROM timetable WHERE class_id=? AND subject_id=? AND id<>?`).get(d.class_id, d.subject_id, excludeId).m;
    const total = used + toMin(d.end_time) - toMin(d.start_time);
    if (total > need.h * 60 + 0.5) throw new Error(`Volume horaire dépassé pour « ${need.name} » : ${(total / 60).toFixed(2).replace(/\.?0+$/, '')} h planifiées pour ${need.h} h par semaine`);
  }
}

/* ----- élèves : capacité, doublons, suppression protégée ----- */
function checkCapacity(classId, studentId, req) {
  if (!classId) return;
  const c = db.prepare('SELECT capacity, name, archived FROM classes WHERE id=?').get(classId);
  if (c?.archived) throw new HttpError(409, `Classe ${c.name} archivée : aucune inscription possible.`);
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
  ['absences', 'SELECT COUNT(*) c FROM attendance WHERE student_id=?'], ['incidents', 'SELECT COUNT(*) c FROM discipline_students WHERE student_id=?'],
  ['documents', 'SELECT COUNT(*) c FROM documents WHERE student_id=?'], ['prêts', 'SELECT COUNT(*) c FROM loans WHERE student_id=?'],
  ['transport', 'SELECT (SELECT COUNT(*) FROM transport_subs WHERE student_id=s.id) + (SELECT COUNT(*) FROM transport_trip_riders WHERE student_id=s.id) c FROM students s WHERE s.id=?'],
  ['bulletins', 'SELECT COUNT(*) c FROM bulletin_records WHERE student_id=?'],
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
const enrolledIn = (classId) => db.prepare("SELECT COUNT(*) c FROM students WHERE class_id=? AND status='inscrit'").get(classId).c;
function checkClass(m, selfId) {
  const dup = db.prepare('SELECT 1 FROM classes WHERE year_id=? AND lower(trim(name))=lower(trim(?)) AND id<>?').get(m.year_id, m.name, selfId ?? -1);
  if (dup) throw new HttpError(409, `Une classe nommée « ${m.name} » existe déjà pour cette année scolaire.`);
  if (m.capacity != null && (!Number.isInteger(m.capacity) || m.capacity < 1 || m.capacity > 500)) throw new HttpError(400, 'Capacité invalide (1 à 500)');
}
RES.classes.beforeInsert = (d) => checkClass(d, null);
RES.classes.beforeUpdate = (data, existing) => {
  const m = { ...existing, ...data };
  if ('name' in data || 'year_id' in data) checkClass(m, existing.id);
  const n = enrolledIn(existing.id);
  if ('capacity' in data && data.capacity !== existing.capacity) {
    checkClass(m, existing.id);
    if (data.capacity != null && data.capacity < n) throw new HttpError(409, `La capacité (${data.capacity}) est inférieure à l'effectif inscrit (${n}).`);
  }
  if (data.archived === 1 && !existing.archived && n > 0) throw new HttpError(409, `Archivage impossible : ${n} élève(s) actuellement inscrit(s) dans cette classe.`);
  if ('year_id' in data && data.year_id !== existing.year_id && db.prepare('SELECT COUNT(*) c FROM students WHERE class_id=?').get(existing.id).c)
    throw new HttpError(409, 'L\'année scolaire d\'une classe ayant des élèves ne peut pas être modifiée (dupliquez la classe pour une autre année).');
};
const subjectUse = (id) => ({
  grades: db.prepare('SELECT COUNT(*) c FROM assessments WHERE subject_id=?').get(id).c,
  timetable: db.prepare('SELECT COUNT(*) c FROM timetable WHERE subject_id=?').get(id).c,
  classes: db.prepare('SELECT COUNT(*) c FROM class_subjects WHERE subject_id=?').get(id).c,
  levels: db.prepare('SELECT COUNT(*) c FROM level_subjects WHERE subject_id=?').get(id).c,
});
function checkSubject(m, selfId) {
  if (m.code) m.code = String(m.code).trim().toUpperCase() || null;
  if (db.prepare('SELECT 1 FROM subjects WHERE lower(trim(name))=lower(trim(?)) AND id<>?').get(m.name, selfId ?? -1)) throw new HttpError(409, `La matière « ${m.name} » existe déjà.`);
  if (m.code && db.prepare('SELECT 1 FROM subjects WHERE code=? AND id<>?').get(m.code, selfId ?? -1)) throw new HttpError(409, `Le code « ${m.code} » est déjà utilisé.`);
}
RES.subjects.beforeInsert = (d) => checkSubject(d, null);
RES.subjects.beforeUpdate = (data, existing) => { const m = { ...existing, ...data }; checkSubject(m, existing.id); if ('code' in data) data.code = m.code; };
RES.subjects.beforeDelete = (row) => {
  const u = subjectUse(row.id);
  if (u.grades || u.timetable || u.classes || u.levels) {
    const parts = [u.grades && `${u.grades} évaluation(s) / notes / bulletins`, u.timetable && `${u.timetable} cours`, u.classes && `${u.classes} classe(s)`, u.levels && `${u.levels} configuration(s) de coefficient`].filter(Boolean);
    throw new HttpError(409, `Suppression impossible : matière liée à ${parts.join(', ')}. Archivez-la à la place.`);
  }
};
api.get('/subjects/:id/usage', (req, res) => {
  const id = Number(req.params.id);
  res.json({
    levels: db.prepare(`SELECT ls.year_id, y.label AS year, ls.level_id, l.name AS level, l.cycle, ls.track, ls.coef, ls.hours_week, ls.mandatory FROM level_subjects ls
      JOIN levels l ON l.id=ls.level_id JOIN years y ON y.id=ls.year_id WHERE ls.subject_id=? ORDER BY y.label DESC, l.position, ls.track`).all(id),
    classes: db.prepare(`SELECT c.id, c.name, y.label AS year, te.first_name || ' ' || te.last_name AS teacher FROM class_subjects cs JOIN classes c ON c.id=cs.class_id JOIN years y ON y.id=c.year_id
      LEFT JOIN teachers te ON te.id=cs.teacher_id WHERE cs.subject_id=? ORDER BY y.label DESC, c.name`).all(id),
    ...subjectUse(id),
  });
});
RES.classes.beforeDelete = (row) => {
  const n = (sql) => db.prepare(sql).get(row.id).c;
  if (['attendance', 'attendance_rolls', 'courses', 'timetable_history'].some((t) => n(`SELECT COUNT(*) c FROM ${t} WHERE class_id=?`)))
    throw new HttpError(409, 'Cette classe a un historique (appels, cours, emplois du temps) : archivez-la.');
  if (n('SELECT COUNT(*) c FROM students WHERE class_id=?') || n('SELECT COUNT(*) c FROM enrollments WHERE class_id=?') || n('SELECT COUNT(*) c FROM assessments WHERE class_id=?'))
    throw new HttpError(409, 'Cette classe a des élèves, des inscriptions ou des évaluations : elle ne peut pas être supprimée.');
};
RES.levels.beforeDelete = (row) => {
  if (db.prepare('SELECT COUNT(*) c FROM classes WHERE level_id=?').get(row.id).c) throw new HttpError(409, 'Ce niveau est utilisé par des classes.');
};
RES.years.beforeInsert = (d) => { checkYear(d); if (d.current) db.prepare('UPDATE years SET current=0 WHERE current=1').run(); };
RES.years.beforeUpdate = (data, existing) => {
  checkYear(data, existing);
  if (data.current === 1) db.prepare('UPDATE years SET current=0 WHERE current=1 AND id<>?').run(existing.id);
  else if (data.current === 0 && existing.current === 1) throw new HttpError(409, 'Une année doit rester courante : activez d\'abord une autre année.');
};
RES.years.beforeDelete = (row) => {
  if (row.closed_at) throw new HttpError(409, 'Une année clôturée ne peut pas être supprimée.');
  if (db.prepare('SELECT 1 FROM enrollments WHERE year_id=?').get(row.id)) throw new HttpError(409, 'Cette année contient des inscriptions.');
  if (row.current) throw new HttpError(409, 'L\'année courante ne peut pas être supprimée.');
  if (db.prepare('SELECT COUNT(*) c FROM classes WHERE year_id=?').get(row.id).c) throw new HttpError(409, 'Cette année a des classes.');
};
/* Suppression refusée dès qu'un enregistrement porte un historique : les liens (parfois en cascade ou sans clé étrangère) sont préservés. */
const protect = (resource, advice, checks) => {
  RES[resource].beforeDelete = (row) => {
    const found = checks.filter(([, table, column]) => db.prepare(`SELECT 1 FROM ${table} WHERE ${column}=?`).get(row.id)).map(([label]) => label);
    if (found.length) throw new HttpError(409, `Suppression impossible, historique existant (${[...new Set(found)].join(', ')}) : ${advice}.`);
  };
};
protect('teachers', 'désactivez la fiche', [['classes', 'classes', 'main_teacher_id'], ['affectations', 'class_subjects', 'teacher_id'], ['emploi du temps', 'timetable', 'teacher_id'],
  ['évaluations', 'assessments', 'teacher_id'], ['appels', 'attendance', 'teacher_id'], ['appels', 'attendance_rolls', 'teacher_id'], ['cours', 'courses', 'teacher_id'], ['prêts', 'loans', 'teacher_id']]);
protect('staff', 'désactivez la fiche', [['documents', 'documents', 'staff_id'], ['transport', 'drivers', 'staff_id'], ['prêts', 'loans', 'staff_id']]);
protect('parents', 'conservez la fiche', [['élèves rattachés', 'student_parents', 'parent_id'], ['messages', 'messages', 'parent_id']]);
protect('fee_plans', 'conservez le tarif', [['factures', 'invoices', 'fee_plan_id'], ['tarifs individuels', 'student_fees', 'fee_plan_id']]);
Object.assign(RES.books, legacyBookRules);
for (const [name, def] of Object.entries(RES)) { def.scope = (u) => scope(name, u); mountCrud(api, name, def); }

/* level_subjects : configuration par année scolaire, niveau et filière ('' = toutes les filières) */
const applicableClasses = (levelId, yearId, track) => db.prepare(`SELECT id, track FROM classes WHERE level_id=? AND year_id=? AND (?='' OR track=?)`).all(levelId, yearId, track, track);
function saveLevelConfig(body, user) {
  const yearId = Number(body.year_id), levelId = Number(body.level_id), track = String(body.track ?? '').trim().slice(0, 40);
  if (!db.prepare('SELECT 1 FROM years WHERE id=?').get(yearId) || !db.prepare('SELECT 1 FROM levels WHERE id=?').get(levelId)) throw new HttpError(400, 'Année ou niveau invalide');
  const rows = Array.isArray(body.rows) ? body.rows : [], remove = (Array.isArray(body.remove) ? body.remove : []).map(Number);
  const seen = new Set();
  for (const r of rows) { const sid = Number(r.subject_id); if (seen.has(sid)) throw new HttpError(400, 'Matière en double dans la configuration'); seen.add(sid); }
  let added = 0, removed = 0;
  for (const sid of remove) {
    if (seen.has(sid)) throw new HttpError(400, 'Une matière ne peut pas être modifiée et retirée en même temps');
    const row = db.prepare('SELECT 1 FROM level_subjects WHERE level_id=? AND subject_id=? AND track=? AND year_id=?').get(levelId, sid, track, yearId);
    if (!row) continue;
    const name = db.prepare('SELECT name FROM subjects WHERE id=?').get(sid)?.name ?? sid;
    const ids = applicableClasses(levelId, yearId, track).map((c) => c.id);
    if (ids.length) {
      const ph = inList(ids);
      const ev = db.prepare(`SELECT COUNT(*) c FROM assessments WHERE subject_id=? AND class_id IN (${ph})`).get(sid, ...ids).c;
      const tt = db.prepare(`SELECT COUNT(*) c FROM timetable WHERE subject_id=? AND class_id IN (${ph})`).get(sid, ...ids).c;
      if (ev) throw new HttpError(409, `Impossible de retirer « ${name} » : ${ev} évaluation(s) (notes et bulletins) existent pour ce niveau.`);
      if (tt) throw new HttpError(409, `Impossible de retirer « ${name} » : ${tt} cours figurent dans les emplois du temps. Retirez-les d'abord.`);
    }
    db.prepare('DELETE FROM level_subjects WHERE level_id=? AND subject_id=? AND track=? AND year_id=?').run(levelId, sid, track, yearId);
    db.prepare(`DELETE FROM class_subjects WHERE subject_id=? AND class_id IN (SELECT c.id FROM classes c WHERE c.level_id=? AND c.year_id=?
      AND NOT EXISTS (SELECT 1 FROM level_subjects x WHERE x.level_id=c.level_id AND x.year_id=c.year_id AND x.subject_id=? AND x.track IN ('', c.track)))`).run(sid, levelId, yearId, sid);
    removed++;
  }
  for (const r of rows) {
    const sid = Number(r.subject_id), coef = Number(r.coef), hours = r.hours_week === '' || r.hours_week == null ? 0 : Number(r.hours_week);
    const subject = db.prepare('SELECT name, archived FROM subjects WHERE id=?').get(sid);
    if (!subject) throw new HttpError(400, 'Matière introuvable');
    if (!Number.isFinite(coef) || coef <= 0 || coef > 100) throw new HttpError(400, `Coefficient invalide pour « ${subject.name} » (supérieur à 0, 100 au plus)`);
    if (!Number.isFinite(hours) || hours < 0 || hours > 60) throw new HttpError(400, `Volume horaire invalide pour « ${subject.name} » (0 à 60 h)`);
    const exists = db.prepare('SELECT 1 FROM level_subjects WHERE level_id=? AND subject_id=? AND track=? AND year_id=?').get(levelId, sid, track, yearId);
    if (!exists && subject.archived) throw new HttpError(409, `La matière « ${subject.name} » est archivée : restaurez-la avant de l'affecter.`);
    db.prepare(`INSERT INTO level_subjects(level_id,subject_id,track,year_id,coef,hours_week,mandatory) VALUES (?,?,?,?,?,?,?)
      ON CONFLICT(level_id,subject_id,track,year_id) DO UPDATE SET coef=excluded.coef, hours_week=excluded.hours_week, mandatory=excluded.mandatory`)
      .run(levelId, sid, track, yearId, coef, hours, r.mandatory === 0 || r.mandatory === false || r.mandatory === '0' ? 0 : 1);
    if (!exists) {
      added++;
      for (const c of applicableClasses(levelId, yearId, track)) db.prepare('INSERT OR IGNORE INTO class_subjects(class_id,subject_id,teacher_id) VALUES (?,?,NULL)').run(c.id, sid);
    }
  }
  audit(user, 'update', 'level_subjects', levelId, { year_id: yearId, track, added, removed, updated: rows.length - added });
  return { ok: true, added, removed };
}
api.post('/level_subjects/bulk', (req, res) => {
  if (!can(req.user, 'level_subjects', 'write')) return err(res, 403, 'Accès refusé');
  try { res.json(tx(() => saveLevelConfig(req.body || {}, req.user))); } catch (e) { sendErr(res, e); }
});

/* routes historiques (sans année : année courante) */
const currentYearId = () => db.prepare('SELECT id FROM years WHERE current=1').get()?.id ?? db.prepare('SELECT id FROM years ORDER BY label DESC').get()?.id;
api.delete('/level_subjects', (req, res) => {
  if (!can(req.user, 'level_subjects', 'write')) return err(res, 403, 'Accès refusé');
  const { level_id, subject_id, track = '', year_id } = req.query;
  try { res.json(tx(() => saveLevelConfig({ year_id: year_id ?? currentYearId(), level_id, track, rows: [], remove: [subject_id] }, req.user))); } catch (e) { sendErr(res, e); }
});
api.post('/level_subjects', (req, res) => {
  if (!can(req.user, 'level_subjects', 'write')) return err(res, 403, 'Accès refusé');
  const b = req.body || {};
  try {
    tx(() => saveLevelConfig({ year_id: b.year_id ?? currentYearId(), level_id: b.level_id, track: b.track, rows: [{ subject_id: b.subject_id, coef: b.coef, hours_week: b.hours_week ?? 2, mandatory: b.mandatory ?? 1 }], remove: [] }, req.user));
    res.status(201).json({ ok: true });
  } catch (e) { sendErr(res, e); }
});

/* ---------- school ---------- */
registerEstablishment(api);
api.get('/school', (req, res) => res.json(db.prepare('SELECT * FROM school WHERE id=1').get() || {}));
api.put('/school', (req, res) => {
  if (!can(req.user, 'school', 'write')) return err(res, 403, 'Accès refusé');
  const f = ['name', 'name_ar', 'city', 'address', 'phone', 'email', 'ice', 'academie', 'direction_provinciale', 'type', 'director', 'whatsapp', 'website', 'tax_id', 'rc', 'auth_number', 'massar_code'];
  const b = { ...db.prepare('SELECT * FROM school WHERE id=1').get(), ...req.body };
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
  if (!['admin', 'directeur', 'secretaire', 'comptable'].includes(req.user.role)) where.push("t.class_id IN (SELECT class_id FROM timetable_state WHERE status='publie')");
  res.json(db.prepare(`SELECT t.*, s.name AS subject, c.name AS class_name, te.first_name || ' ' || te.last_name AS teacher
    FROM timetable t JOIN subjects s ON s.id=t.subject_id JOIN classes c ON c.id=t.class_id LEFT JOIN teachers te ON te.id=t.teacher_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY t.day, t.start_time`).all(...params));
});

/* ---------- emploi du temps : configuration, exceptions, indisponibilités, publication, génération ---------- */
const TT_WRITE = (req, res) => { if (!can(req.user, 'timetable', 'write')) { err(res, 403, 'Accès refusé'); return false; } return true; };
const validTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t));
function cleanSlots(list, label) {
  const out = (Array.isArray(list) ? list : []).map((x) => ({ start: String(x.start), end: String(x.end), type: x.type, label: String(x.label || '').slice(0, 40) }));
  for (const x of out) {
    if (!validTime(x.start) || !validTime(x.end) || x.start >= x.end) throw new HttpError(400, `${label} : horaires invalides`);
    if (!['cours', 'pause', 'recreation'].includes(x.type)) throw new HttpError(400, `${label} : type de créneau invalide`);
  }
  out.sort((p, q) => p.start.localeCompare(q.start));
  for (let i = 1; i < out.length; i++) if (out[i].start < out[i - 1].end) throw new HttpError(400, `${label} : des créneaux se chevauchent`);
  return out;
}
api.get('/timetable/config', (req, res) => res.json(timetableConfig()));
api.put('/timetable/config', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  try {
    const b = req.body || {};
    const days = [...new Set((Array.isArray(b.days) ? b.days : []).map(Number))].filter((x) => x >= 1 && x <= 6).sort();
    if (!days.length) throw new HttpError(400, 'Au moins un jour travaillé est requis');
    const cfg = { days, slots: cleanSlots(b.slots, 'Créneaux'), rooms: [...new Set((Array.isArray(b.rooms) ? b.rooms : []).map((x) => String(x).trim()).filter(Boolean))].slice(0, 200) };
    if (b.ramadan && b.ramadan.enabled) {
      if (!isDate(b.ramadan.start_date) || !isDate(b.ramadan.end_date) || b.ramadan.start_date > b.ramadan.end_date) throw new HttpError(400, 'Période du Ramadan invalide');
      cfg.ramadan = { enabled: true, start_date: b.ramadan.start_date, end_date: b.ramadan.end_date, slots: cleanSlots(b.ramadan.slots, 'Horaires du Ramadan') };
      if (cfg.ramadan.slots.filter((x) => x.type === 'cours').length !== cfg.slots.filter((x) => x.type === 'cours').length) throw new HttpError(400, 'Le Ramadan doit comporter autant de créneaux de cours que l\'horaire normal');
    }
    setSetting('timetable_config', JSON.stringify(cfg));
    audit(req.user, 'update', 'timetable_config', 0);
    res.json(cfg);
  } catch (e) { sendErr(res, e); }
});
api.get('/timetable/exceptions', (req, res) => {
  const { from, to } = req.query; const ids = visibleClassIds(req.user);
  const where = [], params = [];
  if (isDate(from)) { where.push('e.date>=?'); params.push(from); }
  if (isDate(to)) { where.push('e.date<=?'); params.push(to); }
  if (ids) { where.push(`t.class_id IN (${inList(ids)})`); params.push(...ids); }
  res.json(db.prepare(`SELECT e.*, t.class_id, st.first_name || ' ' || st.last_name AS substitute FROM timetable_exceptions e JOIN timetable t ON t.id=e.timetable_id
    LEFT JOIN teachers st ON st.id=e.substitute_teacher_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY e.date`).all(...params));
});
api.post('/timetable/:id/exception', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  try {
    const t = db.prepare('SELECT * FROM timetable WHERE id=?').get(Number(req.params.id));
    if (!t) throw new HttpError(404, 'Cours introuvable');
    const { date, status, substitute_teacher_id, note } = req.body || {};
    if (!isDate(date)) throw new HttpError(400, 'Date invalide');
    if ((new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7 + 1 !== t.day) throw new HttpError(400, 'Cette date ne correspond pas au jour du cours');
    if (!['annule', 'remplace'].includes(status)) throw new HttpError(400, 'Statut invalide');
    let sub = null;
    if (status === 'remplace') {
      sub = Number(substitute_teacher_id);
      if (!sub || !db.prepare('SELECT 1 FROM teachers WHERE id=? AND active=1').get(sub)) throw new HttpError(400, 'Enseignant remplaçant invalide');
      if (sub === t.teacher_id) throw new HttpError(400, 'Le remplaçant est déjà l\'enseignant du cours');
      const busy = db.prepare(`SELECT 1 FROM timetable x WHERE x.id<>? AND x.teacher_id=? AND x.day=? AND x.start_time<? AND x.end_time>?
        AND NOT EXISTS (SELECT 1 FROM timetable_exceptions e WHERE e.timetable_id=x.id AND e.date=? AND e.status='annule')`).get(t.id, sub, t.day, t.end_time, t.start_time, date);
      if (busy) throw new HttpError(409, 'Le remplaçant a déjà un cours sur ce créneau');
      if (db.prepare('SELECT 1 FROM teacher_unavailability WHERE teacher_id=? AND day=? AND start_time<? AND end_time>?').get(sub, t.day, t.end_time, t.start_time)) throw new HttpError(409, 'Le remplaçant est indisponible sur ce créneau');
    }
    db.prepare(`INSERT INTO timetable_exceptions(timetable_id,date,status,substitute_teacher_id,note,created_by) VALUES (?,?,?,?,?,?)
      ON CONFLICT(timetable_id,date) DO UPDATE SET status=excluded.status, substitute_teacher_id=excluded.substitute_teacher_id, note=excluded.note, created_by=excluded.created_by`)
      .run(t.id, date, status, sub, note ? String(note).slice(0, 200) : null, req.user.id);
    audit(req.user, 'update', 'timetable', t.id, { date, status });
    res.status(201).json({ ok: true });
  } catch (e) { sendErr(res, e); }
});
api.delete('/timetable/exceptions/:id', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  db.prepare('DELETE FROM timetable_exceptions WHERE id=?').run(Number(req.params.id));
  res.json({ ok: true });
});
api.get('/timetable/unavailability', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  const where = req.query.teacher_id ? 'WHERE u.teacher_id=?' : '';
  res.json(db.prepare(`SELECT u.*, t.first_name || ' ' || t.last_name AS teacher FROM teacher_unavailability u JOIN teachers t ON t.id=u.teacher_id ${where} ORDER BY u.teacher_id, u.day, u.start_time`).all(...(req.query.teacher_id ? [Number(req.query.teacher_id)] : [])));
});
api.post('/timetable/unavailability', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  try {
    const { teacher_id, day, start_time, end_time, reason } = req.body || {};
    if (!db.prepare('SELECT 1 FROM teachers WHERE id=?').get(Number(teacher_id))) throw new HttpError(400, 'Enseignant introuvable');
    if (!(Number(day) >= 1 && Number(day) <= 6) || !validTime(start_time) || !validTime(end_time) || start_time >= end_time) throw new HttpError(400, 'Jour ou horaires invalides');
    const clash = db.prepare('SELECT 1 FROM timetable WHERE teacher_id=? AND day=? AND start_time<? AND end_time>?').get(Number(teacher_id), Number(day), end_time, start_time);
    if (clash) throw new HttpError(409, 'L\'enseignant a déjà un cours planifié sur ce créneau : déplacez-le d\'abord.');
    const id = Number(db.prepare('INSERT INTO teacher_unavailability(teacher_id,day,start_time,end_time,reason) VALUES (?,?,?,?,?)').run(Number(teacher_id), Number(day), start_time, end_time, reason ? String(reason).slice(0, 100) : null).lastInsertRowid);
    audit(req.user, 'create', 'teacher_unavailability', id);
    res.status(201).json({ id });
  } catch (e) { sendErr(res, e); }
});
api.delete('/timetable/unavailability/:id', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  db.prepare('DELETE FROM teacher_unavailability WHERE id=?').run(Number(req.params.id));
  res.json({ ok: true });
});
api.get('/timetable/state', (req, res) => res.json(db.prepare('SELECT * FROM timetable_state').all()));
api.post('/timetable/state', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  try {
    const classId = Number(req.body?.class_id), status = req.body?.status;
    if (!db.prepare('SELECT 1 FROM classes WHERE id=?').get(classId)) throw new HttpError(404, 'Classe introuvable');
    if (!['brouillon', 'publie', 'archive'].includes(status)) throw new HttpError(400, 'Statut invalide');
    tx(() => {
      if (status === 'publie') {
        const rows = db.prepare(`SELECT t.id, t.day, t.start_time, t.end_time, t.room, s.name AS subject, te.first_name || ' ' || te.last_name AS teacher FROM timetable t JOIN subjects s ON s.id=t.subject_id
          LEFT JOIN teachers te ON te.id=t.teacher_id WHERE t.class_id=? ORDER BY t.day, t.start_time`).all(classId);
        if (!rows.length) throw new HttpError(409, 'Aucun cours à publier');
        db.prepare('INSERT INTO timetable_history(class_id,published_by,snapshot) VALUES (?,?,?)').run(classId, req.user.id, JSON.stringify(rows));
      }
      db.prepare(`INSERT INTO timetable_state(class_id,status,published_at,published_by) VALUES (?,?,CASE WHEN ?='publie' THEN datetime('now') END,?)
        ON CONFLICT(class_id) DO UPDATE SET status=excluded.status, published_at=COALESCE(excluded.published_at, timetable_state.published_at), published_by=COALESCE(excluded.published_by, timetable_state.published_by)`)
        .run(classId, status, status, req.user.id);
    });
    audit(req.user, 'update', 'timetable_state', classId, { status });
    res.json({ ok: true });
  } catch (e) { sendErr(res, e); }
});
api.get('/timetable/history', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  res.json(db.prepare(`SELECT h.id, h.class_id, h.published_at, u.name AS by, h.snapshot FROM timetable_history h LEFT JOIN users u ON u.id=h.published_by WHERE h.class_id=? ORDER BY h.id DESC`).all(Number(req.query.class_id)).map((r) => ({ ...r, snapshot: JSON.parse(r.snapshot) })));
});
function generateTimetable(classId) {
  const cfg = timetableConfig();
  const slots = (cfg.slots || []).filter((x) => x.type === 'cours');
  if (!slots.length) throw new HttpError(409, 'Définissez d\'abord les créneaux horaires (configuration de l\'emploi du temps).');
  const days = cfg.days?.length ? cfg.days : [1, 2, 3, 4, 5];
  const cls = db.prepare('SELECT * FROM classes WHERE id=?').get(classId);
  if (!cls) throw new HttpError(404, 'Classe introuvable');
  const subs = classSubjects(classId).map((s) => ({ ...s, hours: db.prepare(`SELECT ls.hours_week h FROM level_subjects ls WHERE ls.level_id=? AND ls.subject_id=? AND ls.track IN ('', ?) AND ls.year_id=(SELECT MAX(x.year_id) FROM level_subjects x WHERE x.level_id=ls.level_id AND x.year_id<=?) ORDER BY ls.track DESC LIMIT 1`).get(cls.level_id, s.subject_id, cls.track || '', cls.year_id)?.h }));
  subs.sort((a, b) => (b.hours || 0) - (a.hours || 0));
  const unplaced = []; let created = 0;
  for (const s of subs) {
    if (!(s.hours > 0)) { unplaced.push({ subject: s.name, missing: null, reason: 'Volume horaire non défini dans Matières et coefficients' }); continue; }
    if (!s.teacher_id) { unplaced.push({ subject: s.name, missing: s.hours * 60, reason: 'Aucun enseignant affecté à la classe pour cette matière' }); continue; }
    const planned = () => db.prepare('SELECT COALESCE(SUM((CAST(substr(end_time,1,2) AS INTEGER)*60+CAST(substr(end_time,4,2) AS INTEGER))-(CAST(substr(start_time,1,2) AS INTEGER)*60+CAST(substr(start_time,4,2) AS INTEGER))),0) m FROM timetable WHERE class_id=? AND subject_id=?').get(classId, s.subject_id).m;
    let guard = 0, reason = '';
    while (s.hours * 60 - planned() > 0 && guard++ < 60) {
      const missing = s.hours * 60 - planned();
      const perDay = (d) => db.prepare('SELECT COUNT(*) c FROM timetable WHERE class_id=? AND subject_id=? AND day=?').get(classId, s.subject_id, d).c;
      const order = [...days].sort((p, q) => perDay(p) - perDay(q) || p - q);
      let placed = false;
      outer: for (const day of order) for (const sl of slots) {
        if (toMin(sl.end) - toMin(sl.start) > missing) continue;
        const row = { class_id: classId, subject_id: s.subject_id, teacher_id: s.teacher_id, day, start_time: sl.start, end_time: sl.end, room: cls.room || null };
        try { checkTimetable(row); } catch (e) { reason = e.message; continue; }
        db.prepare('INSERT INTO timetable(class_id,subject_id,teacher_id,day,start_time,end_time,room) VALUES (?,?,?,?,?,?,?)').run(row.class_id, row.subject_id, row.teacher_id, row.day, row.start_time, row.end_time, row.room);
        created++; placed = true; break outer;
      }
      if (!placed) break;
    }
    const left = s.hours * 60 - planned();
    if (left > 0) unplaced.push({ subject: s.name, missing: left, reason: reason || 'Aucun créneau libre compatible' });
  }
  return { created, unplaced };
}
api.post('/timetable/generate', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  try { const r = tx(() => generateTimetable(Number(req.body?.class_id))); audit(req.user, 'create', 'timetable', Number(req.body?.class_id), { generated: r.created }); res.json(r); } catch (e) { sendErr(res, e); }
});
api.post('/timetable/duplicate', (req, res) => {
  if (!TT_WRITE(req, res)) return;
  try {
    const from = Number(req.body?.from_class_id), to = Number(req.body?.to_class_id);
    if (from === to) throw new HttpError(400, 'Choisissez une autre classe');
    const target = db.prepare('SELECT * FROM classes WHERE id=?').get(to);
    if (!target || !db.prepare('SELECT 1 FROM classes WHERE id=?').get(from)) throw new HttpError(404, 'Classe introuvable');
    const result = tx(() => {
      let copied = 0; const skipped = [];
      for (const r of db.prepare('SELECT t.*, s.name AS subject FROM timetable t JOIN subjects s ON s.id=t.subject_id WHERE t.class_id=? ORDER BY t.day, t.start_time').all(from)) {
        const row = { class_id: to, subject_id: r.subject_id, teacher_id: r.teacher_id, day: r.day, start_time: r.start_time, end_time: r.end_time, room: target.room || null };
        try { checkTimetable(row); } catch (e) { skipped.push({ subject: r.subject, day: r.day, start: r.start_time, reason: e.message }); continue; }
        db.prepare('INSERT INTO timetable(class_id,subject_id,teacher_id,day,start_time,end_time,room) VALUES (?,?,?,?,?,?,?)').run(row.class_id, row.subject_id, row.teacher_id, row.day, row.start_time, row.end_time, row.room);
        copied++;
      }
      return { copied, skipped };
    });
    audit(req.user, 'create', 'timetable', to, { duplicated_from: from, copied: result.copied });
    res.json(result);
  } catch (e) { sendErr(res, e); }
});

/* ---------- absences et retards ---------- */
registerAttendance(api);

/* ---------- notes et évaluations ---------- */
registerEvaluations(api);

api.get('/results/:classId', (req, res) => {
  const ids = visibleClassIds(req.user);
  if (ids && !ids.includes(Number(req.params.classId))) return err(res, 403, 'Accès refusé');
  // aperçu (évaluations validées non publiées) réservé au personnel ; un enseignant ne voit que ses matières
  const preview = req.query.preview === '1' && !['parent', 'eleve'].includes(req.user.role);
  const subjectIds = req.user.role === 'enseignant'
    ? db.prepare('SELECT subject_id FROM class_subjects WHERE class_id=? AND teacher_id=?').all(Number(req.params.classId), req.user.ref_id).map((x) => x.subject_id) : null;
  const r = classResults(Number(req.params.classId), Number(req.query.semester ?? 1), { preview, subjectIds });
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
  const year = req.query.year_id ? Number(req.query.year_id) : null;
  if (year != null && (!Number.isSafeInteger(year) || year < 1)) return err(res, 400, 'Année scolaire invalide');
  const stored = savedBulletin(req.user, id, sem, year);
  const b = stored || (!bulletinFamily(req.user) && bulletin(id, sem, year));
  b ? res.json(b) : err(res, 404, 'Bulletin indisponible');
});

/* ---------- finance ---------- */
registerFinance(api);

registerLibrary(api);

/* ---------- users (admin) ---------- */
registerUsers(api, { isLocked: (email) => !!byAccount.blocked(String(email).toLowerCase()) });
api.post('/me/password', (req, res) => {
  const { current = '', next = '' } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  if (!verifyPassword(String(current), u.password_hash)) return err(res, 400, 'Mot de passe actuel incorrect');
  const bad = checkPassword(String(next), { email: u.email });
  if (bad) return err(res, 400, bad);
  if (String(next) === String(current)) return err(res, 400, 'Choisissez un mot de passe différent');
  db.prepare('UPDATE users SET password_hash=?, must_change=0, invited_at=NULL WHERE id=?').run(hashPassword(String(next)), u.id);
  destroyOtherSessions(u.id, req.sessionToken);   // les autres appareils/sessions doivent se reconnecter
  audit(req.user, 'password', 'users', u.id);
  res.json({ ok: true });
});

api.get('/audit', (req, res) => {
  if (!can(req.user, 'audit_log', 'read')) return err(res, 403, 'Accès refusé');
  const source = ' FROM audit_log a LEFT JOIN users u ON u.id=a.user_id';
  const select = 'SELECT a.*, u.name AS user, u.role AS role';
  const clean = row => ({ ...row, detail: row.detail ? JSON.stringify(readAuditDetail(row.detail)) : null });
  const q = req.query;
  if (q.view !== 'journal') return res.json(db.prepare(select + source + ' ORDER BY a.at DESC,a.id DESC LIMIT 300').all().map(clean));
  const terms = [], args = [];
  for (const [key, column] of [['user','a.user_id'],['module',"COALESCE(a.entity,'')"],['action','a.action'],['from','substr(a.at,1,10)'],['to','substr(a.at,1,10)']]) {
    if (typeof q[key] !== 'string' || !q[key]) continue;
    terms.push(column + (key === 'from' ? ' >= ?' : key === 'to' ? ' <= ?' : ' = ?'));
    args.push(q[key]);
  }
  const where = terms.length ? ' WHERE ' + terms.join(' AND ') : '';
  const ordered = select + source + where + ' ORDER BY a.at DESC,a.id DESC';
  const offset = Math.max(0,parseInt(q.offset,10) || 0);
  const rows = (q.export === '1' ? db.prepare(ordered).all(...args) : db.prepare(ordered+' LIMIT 25 OFFSET ?').all(...args,offset)).map(clean);
  if (q.export === '1') return res.json({ rows });
  const stats = db.prepare(`SELECT COUNT(*) total, COUNT(CASE WHEN action='login' THEN 1 END) connections,
    COUNT(CASE WHEN action IN ('trip-incident','revoke','session-revoke','session-revoke-all','payment-void','backup-restore-requested') THEN 1 END) alerts` + source + where).get(...args);
  const facets = q.facets === '1' ? {
    users: db.prepare('SELECT DISTINCT a.user_id id,u.name'+source+' WHERE a.user_id IS NOT NULL ORDER BY u.name').all(),
    modules: db.prepare('SELECT DISTINCT entity FROM audit_log WHERE entity IS NOT NULL ORDER BY entity').all(),
    actions: db.prepare('SELECT DISTINCT action FROM audit_log ORDER BY action').all()
  } : undefined;
  res.json({ rows,stats,facets });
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
      const t = one(`SELECT COALESCE(SUM(due_total),0) billed, COALESCE(SUM(paid),0) collected FROM invoice_balances WHERE cancelled=0 AND draft=0`);
      const od = one(`SELECT COUNT(*) n FROM invoice_balances WHERE cancelled=0 AND draft=0 AND eff_due<? AND balance>0.005`, today());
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
registerBulletins(api);
registerImportBackup(api);

api.use((req, res) => err(res, 404, 'Route inconnue'));
api.use((e, req, res, next) => { // eslint-disable-line no-unused-vars
  if (e.type === 'entity.parse.failed') return err(res, 400, 'JSON invalide');
  console.error(e);
  err(res, 500, 'Erreur interne');
});
