import crypto from 'node:crypto';
import { db } from './db.js';

const SESSION_TTL_MS = 12 * 3600 * 1000;
export const COOKIE = 'erp_session';

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export function verifyPassword(pw, stored) {
  const [alg, saltHex, keyHex] = String(stored).split('$');
  if (alg !== 'scrypt' || !saltHex || !keyHex) return false;
  const key = crypto.scryptSync(pw, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(keyHex, 'hex');
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function createSession(userId, userAgent = null) {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,user_agent,created_at,last_seen) VALUES (?,?,?,?,?,?)')
    .run(sha(token), userId, now + SESSION_TTL_MS, userAgent ? String(userAgent).slice(0, 300) : null, now, now);
  return token;
}

export function destroySession(token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha(token));
}

export function userFromToken(token) {
  if (!token) return null;
  const row = db.prepare(`SELECT u.id,u.email,u.name,u.role,u.ref_id,u.locale,u.profile,u.restrictions,u.must_change,s.expires_at,s.last_seen
    FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND u.active=1`).get(sha(token));
  if (!row) return null;
  if (row.expires_at < Date.now()) { destroySession(token); return null; }
  if (!(Date.now() - row.last_seen < 60000)) db.prepare('UPDATE sessions SET last_seen=? WHERE token_hash=?').run(Date.now(), sha(token));
  return row;
}

export function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

const cookieFlags = () => `HttpOnly; SameSite=Strict; Path=/${process.env.ERP_HTTPS === '1' ? '; Secure' : ''}`;
export function setSessionCookie(res, token) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; ${cookieFlags()}; Max-Age=${SESSION_TTL_MS / 1000}`);
}
export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; ${cookieFlags()}; Max-Age=0`);
}

/** Ferme toutes les sessions d'un utilisateur sauf (éventuellement) celle dont on donne le jeton. */
export function destroyOtherSessions(userId, keepToken) {
  if (keepToken) db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').run(userId, sha(keepToken));
  else db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);
}
export function purgeExpiredSessions() { db.prepare('DELETE FROM sessions WHERE expires_at<?').run(Date.now()); }

/* ---------- Permissions ----------
   resource -> { read: roles, write: roles }.  'self' scoping for parent/eleve/enseignant is applied in routes. */
const STAFF = ['admin', 'directeur', 'secretaire', 'comptable'];
export const PERMS = {
  school: { read: ['*'], write: ['admin', 'directeur'] },
  years: { read: ['*'], write: ['admin', 'directeur'] },
  levels: { read: ['*'], write: ['admin', 'directeur'] },
  subjects: { read: ['*'], write: ['admin', 'directeur'] },
  level_subjects: { read: ['*'], write: ['admin', 'directeur'] },
  classes: { read: ['*'], write: ['admin', 'directeur', 'secretaire'] },
  students: { read: ['*'], write: ['admin', 'directeur', 'secretaire'] },
  admissions: { read: ['admin', 'directeur', 'secretaire'], write: ['admin', 'directeur', 'secretaire'] },
  parents: { read: [...STAFF], write: ['admin', 'directeur', 'secretaire'] },
  teachers: { read: ['*'], write: ['admin', 'directeur'] },
  staff: { read: ['admin', 'directeur'], write: ['admin', 'directeur'] },
  timetable: { read: ['*'], write: ['admin', 'directeur', 'secretaire'] },
  attendance: { read: ['*'], write: ['admin', 'directeur', 'secretaire', 'enseignant'] },
  assessments: { read: ['*'], write: ['admin', 'directeur', 'enseignant'] },
  grades: { read: ['*'], write: ['admin', 'directeur', 'enseignant'] },
  fee_plans: { read: [...STAFF], write: ['admin', 'directeur', 'comptable'] },
  invoices: { read: [...STAFF, 'parent', 'eleve'], write: ['admin', 'directeur', 'comptable'] },
  payments: { read: [...STAFF, 'parent', 'eleve'], write: ['admin', 'directeur', 'comptable'] },
  books: { read: ['*'], write: ['admin', 'directeur', 'secretaire'] },
  loans: { read: ['admin', 'directeur', 'secretaire', 'enseignant'], write: ['admin', 'directeur', 'secretaire'] },
  announcements: { read: ['*'], write: ['admin', 'directeur', 'secretaire'] },
  users: { read: ['admin'], write: ['admin'] },
  vehicles: { read: ['admin', 'directeur', 'secretaire', 'comptable'], write: ['admin', 'directeur', 'secretaire'] },
  drivers: { read: ['admin', 'directeur', 'secretaire', 'comptable'], write: ['admin', 'directeur', 'secretaire'] },
  routes: { read: ['*'], write: ['admin', 'directeur', 'secretaire'] },
  route_stops: { read: ['*'], write: ['admin', 'directeur', 'secretaire'] },
  transport_subs: { read: ['*'], write: ['admin', 'directeur', 'secretaire'] },
  incidents: { read: ['*'], write: ['admin', 'directeur', 'secretaire', 'enseignant'] },
  courses: { read: ['*'], write: ['admin', 'directeur', 'enseignant'] },
  meetings: { read: ['*'], write: ['admin', 'directeur', 'secretaire', 'enseignant'] },
  messages: { read: ['admin', 'directeur', 'secretaire', 'comptable'], write: ['admin', 'directeur', 'secretaire', 'comptable'] },
  accounts: { read: ['admin', 'directeur', 'comptable'], write: ['admin', 'directeur', 'comptable'] },
  entries: { read: ['admin', 'directeur', 'comptable'], write: ['admin', 'directeur', 'comptable'] },
  expenses: { read: ['admin', 'directeur', 'comptable'], write: ['admin', 'directeur', 'comptable'] },
  audit_log: { read: ['admin', 'directeur'], write: [] },
};

export function can(user, resource, action) {
  const p = PERMS[resource];
  if (!p || !user) return false;
  const roles = p[action] || [];
  return roles.includes('*') || roles.includes(user.role);
}

// Omit credential fields at every nesting level, including historical detail on read.
const credentialKey = /passw|passwd|pwd|mot.?de.?passe|token|secret|credential|authorization|cookie|api.?key|private.?key|session.?id|hash|signature.?data|otp|recovery.?code/i;
function auditValue(key, value) {
  if (credentialKey.test(key)) return undefined;
  if (typeof value === 'string' && /-----BEGIN .*PRIVATE KEY|Bearer\s+\S+|(?:password|token|secret|api[_-]?key)\s*[:=]|eyJ[\w-]+\.eyJ/i.test(value)) return undefined;
  return value;
}
export function readAuditDetail(raw) {
  if (!raw) return null;
  try { return JSON.parse(JSON.stringify(JSON.parse(raw), auditValue)); } catch { return null; }
}

export function audit(user, action, entity, entityId, detail) {
  db.prepare('INSERT INTO audit_log(user_id,action,entity,entity_id,detail) VALUES (?,?,?,?,?)')
    .run(user?.id ?? null, action, entity ?? null, entityId ?? null, detail ? JSON.stringify(detail, auditValue) ?? null : null);
}

/** Student ids a user may see (null = all). */
export function visibleStudentIds(user) {
  if (['admin', 'directeur', 'secretaire', 'comptable'].includes(user.role)) return null;
  if (user.role === 'eleve') return user.ref_id ? [user.ref_id] : [];
  if (user.role === 'parent') {
    return db.prepare('SELECT student_id FROM student_parents WHERE parent_id=?').all(user.ref_id).map((r) => r.student_id);
  }
  if (user.role === 'enseignant') {
    return db.prepare(`SELECT DISTINCT s.id FROM students s JOIN class_subjects cs ON cs.class_id=s.class_id
      WHERE cs.teacher_id=?`).all(user.ref_id).map((r) => r.id);
  }
  return [];
}

/** Class ids a teacher teaches in (null = all for staff). */
export function visibleClassIds(user) {
  if (['admin', 'directeur', 'secretaire', 'comptable'].includes(user.role)) return null;
  if (user.role === 'enseignant') {
    return db.prepare('SELECT DISTINCT class_id FROM class_subjects WHERE teacher_id=?').all(user.ref_id).map((r) => r.class_id);
  }
  const ids = visibleStudentIds(user);
  if (!ids.length) return [];
  return db.prepare(`SELECT DISTINCT class_id FROM students WHERE id IN (${ids.map(() => '?').join(',')}) AND class_id IS NOT NULL`)
    .all(...ids).map((r) => r.class_id);
}
