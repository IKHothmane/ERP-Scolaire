/* Comptes, profils restreints et sessions. Un profil ou une restriction ne fait que RETIRER des droits
   au rôle de base : rien ici ne peut accorder plus que ce rôle. */
import crypto from 'node:crypto';
import { db, tx } from '../db.js';
import { can, audit, hashPassword, destroyOtherSessions, PERMS } from '../auth.js';
import { err, HttpError, sendErr } from '../core.js';
import { checkPassword } from '../password.js';

const ROLES = ['admin', 'directeur', 'secretaire', 'comptable', 'enseignant', 'parent', 'eleve'];
const ACTIONS = ['read', 'create', 'update', 'archive', 'validate'];
const ALL = ACTIONS;
export const PROFILES = {
  caissier: { base: 'comptable', modules: { finance: ['read', 'create'], students: ['read'] } },
  surveillant: { base: 'secretaire', modules: { attendance: ALL, discipline: ['read', 'create', 'update'], students: ['read'], timetable: ['read'] } },
  bibliothecaire: { base: 'secretaire', modules: { library: ALL, students: ['read'] } },
  resp_transport: { base: 'secretaire', modules: { transport: ALL, students: ['read'] } },
};
/** Module -> chemins d'API et ressources de PERMS. */
const MODULES = {
  students: [/^\/(students|parents|enrollments)\b/, ['students', 'parents']], teachers: [/^\/(teachers|staff)\b/, ['teachers']],
  classes: [/^\/(classes|subjects|level_subjects)\b/, ['classes', 'subjects']], timetable: [/^\/timetable/, ['timetable']],
  attendance: [/^\/attendance/, ['attendance']], grades: [/^\/(assessments|grades|grade-config|bulletin)/, ['grades']],
  discipline: [/^\/(discipline|incidents)/, ['incidents']], admissions: [/^\/admissions/, ['admissions']], finance: [/^\/(finance|invoices|payments|fee)/, ['invoices', 'payments']],
  accounting: [/^\/(accounting|accounts|entries|expenses)\b/, ['accounts', 'entries']], library: [/^\/(library|books|loans)\b/, ['books', 'loans']],
  transport: [/^\/(transport|vehicles|drivers|routes|route_stops)/, ['vehicles', 'routes']], elearning: [/^\/(courses|quizzes|homework|lessons|course-files|submissions|attempts)\b/, ['courses']],
  meetings: [/^\/(meetings|meeting-files)\b/, ['meetings']], messaging: [/^\/(messaging|messages)\b/, ['messages']],
  documents: [/^\/document/, []], school: [/^\/(school|years|levels|establishment)\b/, ['school']],
};
const VALIDATION = ['grades', 'discipline', 'accounting', 'documents'];
const COMMON = /^\/(me|branding|school|years|levels|classes|subjects|license|announcements)\b/;

const moduleOf = (path) => Object.keys(MODULES).find((m) => MODULES[m][0].test(path));
const actionOf = (method, path) => (method === 'GET' || method === 'HEAD' ? 'read'
  : method === 'DELETE' || /\/(archive|cancel|void|revoke)\b/.test(path) ? 'archive'
    : /\/(validate|approve|publish|state|status|close)\b/.test(path) ? 'validate'
      : method === 'POST' ? 'create' : 'update');
const parse = (text) => { try { return JSON.parse(text) || {}; } catch { return {}; } };

/** Changement de mot de passe obligatoire, profils restreints et retraits individuels. */
export function accessGate(req, res, next) {
  const u = req.user;
  if (u.must_change && !/^\/(me|me\/password|branding|license)$/.test(req.path)) return err(res, 403, 'Changez d’abord votre mot de passe');
  const mod = moduleOf(req.path), action = actionOf(req.method, req.path);
  if (u.profile) {
    const profile = PROFILES[u.profile];
    const own = /^\/me\b/.test(req.path) || (action === 'read' && COMMON.test(req.path));
    if (!own && !profile?.modules[mod]?.includes(action)) return err(res, 403, 'Accès refusé pour ce profil');
  }
  if (mod && parse(u.restrictions)[mod]?.includes(action)) return err(res, 403, 'Accès retiré par l’administrateur');
  return next();
}

/** Droits de base d'un rôle ou profil, tels qu'appliqués par le serveur. */
function matrix(key) {
  const profile = PROFILES[key], role = profile?.base ?? key;
  return Object.fromEntries(Object.entries(MODULES).map(([mod, [, resources]]) => {
    const has = (kind) => resources.some((r) => PERMS[r]?.[kind]?.some((x) => x === '*' || x === role))
      || (!resources.length && ['admin', 'directeur', 'secretaire'].includes(role));
    return [mod, ACTIONS.filter((a) => (profile ? profile.modules[mod]?.includes(a) : true)
      && (a === 'read' ? has('read') : a === 'validate' ? VALIDATION.includes(mod) && ['admin', 'directeur'].includes(role) : has('write')))];
  }));
}

const temporary = () => `Tmp-${crypto.randomBytes(9).toString('base64url')}7a`;
const REF = { eleve: 'students', parent: 'parents', enseignant: 'teachers' };

export function registerUsers(api, { isLocked }) {
  const admin = (fn) => (req, res) => {
    if (!can(req.user, 'users', 'write')) return err(res, 403, 'Accès refusé');
    try { fn(req, res); } catch (e) { sendErr(res, e); }
  };
  const target = (id) => {
    const u = db.prepare('SELECT * FROM users WHERE id=?').get(Number(id));
    if (!u) throw new HttpError(404, 'Utilisateur introuvable');
    return u;
  };
  const roleOf = (value) => {
    if (Object.hasOwn(PROFILES, value)) return { role: PROFILES[value].base, profile: value };
    if (ROLES.includes(value)) return { role: value, profile: null };
    throw new HttpError(400, 'Rôle invalide');
  };
  const refOf = (role, value, selfId) => {
    if (!value) return null;
    const ref = Number(value), table = REF[role] || 'staff';
    if (!db.prepare(`SELECT 1 FROM ${table} WHERE id=?`).get(ref)) throw new HttpError(400, 'Dossier associé introuvable');
    const same = REF[role] ? 'role=?' : "role NOT IN ('eleve','parent','enseignant') AND ?<>''";
    if (db.prepare(`SELECT 1 FROM users WHERE ${same} AND ref_id=? AND id<>?`).get(role, ref, selfId ?? -1)) throw new HttpError(409, 'Ce dossier possède déjà un compte');
    return ref;
  };
  const keepAnAdmin = (u) => {
    if (u.role === 'admin' && u.active && db.prepare("SELECT COUNT(*) n FROM users WHERE role='admin' AND active=1").get().n <= 1) throw new HttpError(409, 'Le dernier administrateur actif ne peut pas être modifié ainsi');
  };
  const emailOf = (value, selfId) => {
    const email = String(value || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) throw new HttpError(400, 'Adresse e-mail invalide');
    if (db.prepare('SELECT 1 FROM users WHERE lower(email)=? AND id<>?').get(email, selfId ?? -1)) throw new HttpError(409, 'Un compte utilise déjà cet e-mail');
    return email;
  };
  const text = (value, label) => { const v = String(value || '').trim(); if (!v || v.length > 120) throw new HttpError(400, `${label} requis`); return v; };

  api.get('/users', (req, res) => {
    if (!can(req.user, 'users', 'read')) return err(res, 403, 'Accès refusé');
    res.json(db.prepare('SELECT id,email,name,role,profile,ref_id,locale,active,phone,restrictions,must_change,invited_at,last_login_at FROM users ORDER BY role, name').all()
      .map((u) => ({ ...u, restrictions: parse(u.restrictions),
        status: !u.active ? 'disabled' : isLocked(u.email) ? 'locked' : u.invited_at ? 'invited' : 'active' })));
  });

  api.get('/users/options', admin((req, res) => {
    const named = (table) => db.prepare(`SELECT id, last_name || ' ' || first_name AS name FROM ${table} ORDER BY last_name, first_name`).all();
    res.json({ students: named('students'), parents: named('parents'), teachers: named('teachers'), staff: named('staff') });
  }));

  api.get('/users/permissions', admin((req, res) => {
    res.json({ actions: ACTIONS, modules: Object.keys(MODULES), roles: Object.fromEntries([...ROLES, ...Object.keys(PROFILES)].map((r) => [r, matrix(r)])) });
  }));

  api.post('/users', admin((req, res) => {
    const b = req.body || {};
    const { role, profile } = roleOf(b.role);
    const email = emailOf(b.email), name = text(b.name, 'Nom');
    const generated = b.invite || b.generate ? temporary() : null;
    const password = generated ?? String(b.password || '');
    const bad = checkPassword(password, { email });
    if (bad) throw new HttpError(400, bad);
    const id = Number(db.prepare(`INSERT INTO users(email,name,role,profile,password_hash,ref_id,phone,must_change,invited_at,created_at) VALUES (?,?,?,?,?,?,?,?,?,datetime('now'))`)
      .run(email, name, role, profile, hashPassword(password), refOf(role, b.ref_id), String(b.phone || '').slice(0, 30) || null,
        b.invite || b.must_change ? 1 : 0, b.invite ? new Date().toISOString() : null).lastInsertRowid);
    audit(req.user, 'create', 'users', id, { role: profile || role });
    res.status(201).json({ id, temporary_password: generated });
  }));

  api.put('/users/:id', admin((req, res) => {
    const u = target(req.params.id), b = req.body || {}, self = u.id === req.user.id;
    const change = {};
    let revoke = false;
    tx(() => {
      if (b.name !== undefined) change.name = text(b.name, 'Nom');
      if (b.email !== undefined) change.email = emailOf(b.email, u.id);
      if (b.phone !== undefined) change.phone = String(b.phone || '').slice(0, 30) || null;
      if (b.role !== undefined) {
        const next = roleOf(b.role);
        if (next.role !== u.role || next.profile !== u.profile) {
          if (self) throw new HttpError(403, 'Impossible de modifier votre propre rôle');
          if (next.role !== 'admin') keepAnAdmin(u);
          Object.assign(change, next, { restrictions: null });
          if (next.role !== u.role && b.ref_id === undefined) change.ref_id = null;
          revoke = true;
        }
      }
      if (b.ref_id !== undefined) { change.ref_id = refOf(change.role ?? u.role, b.ref_id, u.id); revoke ||= change.ref_id !== u.ref_id; }
      if (b.restrictions !== undefined) {
        if (self || u.role === 'admin') throw new HttpError(403, 'Les droits d’un administrateur ne se restreignent pas : changez son rôle');
        const clean = Object.fromEntries(Object.entries(b.restrictions || {}).filter(([m]) => Object.hasOwn(MODULES, m))
          .map(([m, list]) => [m, ACTIONS.filter((a) => Array.isArray(list) && list.includes(a))]).filter(([, list]) => list.length));
        change.restrictions = Object.keys(clean).length ? JSON.stringify(clean) : null;
        revoke = true;
      }
      if (b.password) {
        const bad = checkPassword(String(b.password), { email: u.email });
        if (bad) throw new HttpError(400, bad);
        change.password_hash = hashPassword(String(b.password));
        revoke = true;
      }
      if (b.active !== undefined) {
        if (!b.active) {
          if (self) throw new HttpError(400, 'Impossible de désactiver votre propre compte');
          keepAnAdmin(u);
          revoke = true;
        }
        change.active = b.active ? 1 : 0;
      }
      const keys = Object.keys(change);
      if (keys.length) db.prepare(`UPDATE users SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`).run(...keys.map((k) => change[k]), u.id);
      if (revoke) destroyOtherSessions(u.id, self ? req.sessionToken : null);
      const { password_hash, ...logged } = change;
      audit(req.user, 'update', 'users', u.id, { ...logged, password: password_hash ? true : undefined, previous_role: change.role ? u.profile || u.role : undefined });
    });
    res.json({ ok: true });
  }));

  /** Mot de passe temporaire affiché une seule fois ; invite=true relance l'invitation (valable 7 jours). */
  api.post('/users/:id/reset', admin((req, res) => {
    const u = target(req.params.id);
    if (u.id === req.user.id) throw new HttpError(400, 'Utilisez « Changer mon mot de passe » pour votre compte');
    const password = temporary();
    db.prepare('UPDATE users SET password_hash=?, must_change=1, invited_at=? WHERE id=?')
      .run(hashPassword(password), req.body?.invite ? new Date().toISOString() : null, u.id);
    destroyOtherSessions(u.id, null);
    audit(req.user, req.body?.invite ? 'invite' : 'password-reset', 'users', u.id);
    res.json({ temporary_password: password });
  }));

  api.get('/users/:id/activity', admin((req, res) => {
    const u = target(req.params.id);
    res.json(db.prepare("SELECT a.at, a.action, a.entity, a.entity_id, x.name AS author FROM audit_log a LEFT JOIN users x ON x.id=a.user_id WHERE a.user_id=? OR (a.entity='users' AND a.entity_id=?) ORDER BY a.id DESC LIMIT 100").all(u.id, u.id));
  }));

  api.get('/sessions', admin((req, res) => {
    const current = crypto.createHash('sha256').update(req.sessionToken || '').digest('hex');
    res.json(db.prepare('SELECT s.rowid AS id, s.token_hash, s.user_id, u.name, u.email, s.user_agent, s.created_at, s.last_seen FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.expires_at>? ORDER BY s.last_seen DESC')
      .all(Date.now()).map(({ token_hash, ...s }) => ({ ...s, current: token_hash === current })));
  }));
  api.delete('/sessions/:id', admin((req, res) => {
    const s = db.prepare('SELECT user_id FROM sessions WHERE rowid=?').get(Number(req.params.id));
    if (!s) throw new HttpError(404, 'Session introuvable');
    db.prepare('DELETE FROM sessions WHERE rowid=?').run(Number(req.params.id));
    audit(req.user, 'session-revoke', 'users', s.user_id);
    res.json({ ok: true });
  }));
  api.delete('/users/:id/sessions', admin((req, res) => {
    const u = target(req.params.id);
    destroyOtherSessions(u.id, u.id === req.user.id ? req.sessionToken : null);
    audit(req.user, 'session-revoke-all', 'users', u.id);
    res.json({ ok: true });
  }));
}
