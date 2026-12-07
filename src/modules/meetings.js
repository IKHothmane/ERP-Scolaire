/* Visioconférence : planification de liens externes. Aucun état de connexion ni présence n'est simulé :
   le statut est déduit de l'horaire programmé. Les réunions sont annulées, jamais supprimées. */
import crypto from 'node:crypto';
import express from 'express';
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds, visibleClassIds } from '../auth.js';
import { err, coerce, T, E, dbMsg, inList, HttpError, sendErr } from '../core.js';
import { sendMeetingNotice } from './messaging.js';

const PROVIDERS = ['jitsi', 'zoom', 'meet', 'teams', 'autre'];
const MEET_HOSTS = { zoom: /(^|\.)zoom\.us$/i, meet: /^meet\.google\.com$/i, teams: /(^|\.)(teams\.microsoft\.com|teams\.live\.com)$/i };
const KINDS = ['cours', 'soutien', 'reunion_parents', 'conseil', 'administrative', 'autre'];
const PART = { class: 'classes', student: 'students', parent: 'parents', teacher: 'teachers', staff: 'staff' };
const MIMES = { 'application/pdf': [0x25, 0x50, 0x44, 0x46], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/jpeg': [0xff, 0xd8, 0xff] };

const one = (sql, ...p) => db.prepare(sql).get(...p);
const all = (sql, ...p) => db.prepare(sql).all(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);
const pad = (n) => String(n).padStart(2, '0');
const localNow = (plusMin = 0) => { const d = new Date(Date.now() + plusMin * 60000); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const minutes = (hm) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
const endOf = (m) => new Date(new Date(m.starts_at).getTime() + m.duration_min * 60000);
const statusOf = (m) => (m.state === 'annulee' ? 'annulee' : Date.now() < new Date(m.starts_at).getTime() ? 'programmee' : Date.now() < endOf(m).getTime() ? 'en_cours' : 'terminee');
const direction = (u) => ['admin', 'directeur'].includes(u.role);

/** Gestion : direction et secrétariat ; sinon uniquement ses propres réunions. */
const canManage = (u, m) => can(u, 'meetings', 'write') && (direction(u) || u.role === 'secretaire' || m.created_by === u.id || m.organizer_id === u.id);

function viewer(u) {
  const family = ['parent', 'eleve'].includes(u.role);
  const students = family ? visibleStudentIds(u) : [];
  const parents = u.role === 'parent' ? [u.ref_id] : [];
  return { classes: visibleClassIds(u), students, parents };
}
function canSee(u, m, v) {
  if (canManage(u, m) || direction(u) || u.role === 'secretaire' || m.created_by === u.id || m.organizer_id === u.id) return true;
  if (m.open) return m.class_id == null || v.classes === null || v.classes.includes(m.class_id);
  const family = ['parent', 'eleve'].includes(u.role);
  return all('SELECT kind, ref_id FROM meeting_participants WHERE meeting_id=?', m.id).some((p) => (
    p.kind === 'class' ? (family || u.role === 'enseignant') && (v.classes || []).includes(p.ref_id)
      : p.kind === 'student' ? v.students.includes(p.ref_id)
        : p.kind === 'parent' ? v.parents.includes(p.ref_id)
          : p.kind === 'teacher' ? u.role === 'enseignant' && u.ref_id === p.ref_id
            : ['comptable', 'secretaire'].includes(u.role) && u.ref_id === p.ref_id));
}

const participantsOf = (id) => all('SELECT kind, ref_id FROM meeting_participants WHERE meeting_id=?', id).map((p) => {
  const x = one(`SELECT * FROM ${PART[p.kind]} WHERE id=?`, p.ref_id);
  return { ...p, name: x ? x.name || `${x.last_name} ${x.first_name}` : '—' };
});

/** Destinataires réels des messages : les élèves et les classes sont joints par leurs parents. */
function recipientsOf(m) {
  const out = new Map();
  const parentsOfStudents = (where, id) => all(`SELECT p.id, p.phone FROM student_parents sp JOIN parents p ON p.id=sp.parent_id JOIN students s ON s.id=sp.student_id WHERE ${where}`, id)
    .forEach((p) => out.set(`p${p.id}`, p));
  for (const p of all('SELECT kind, ref_id FROM meeting_participants WHERE meeting_id=?', m.id)) {
    if (p.kind === 'class') parentsOfStudents("s.class_id=? AND s.status='inscrit'", p.ref_id);
    else if (p.kind === 'student') parentsOfStudents('s.id=?', p.ref_id);
    else if (p.kind === 'parent') { const x = one('SELECT id, phone FROM parents WHERE id=?', p.ref_id); if (x) out.set(`p${x.id}`, x); }
    else { const x = one(`SELECT phone FROM ${PART[p.kind]} WHERE id=?`, p.ref_id); if (x) out.set(`${p.kind}${p.ref_id}`, { id: null, phone: x.phone }); }
  }
  return [...out.values()];
}

async function notify(m, type, channel, user) {
  const list = recipientsOf(m);
  if (!list.length) throw new HttpError(400, 'Aucun destinataire : ajoutez des participants');
  const [date, time] = m.starts_at.split('T');
  const intro = type === 'rappel' ? 'Rappel de la réunion' : 'Invitation à la réunion';
  const out = await sendMeetingNotice(list, `${intro} « ${m.title} » le ${date.split('-').reverse().join('/')} à ${time} (${m.duration_min} min). Lien : ${m.url}`, channel, user);
  run('INSERT INTO meeting_notifications(meeting_id,type,channel,queued,sent,failed,created_by) VALUES (?,?,?,?,?,?,?)',
    m.id, type, channel, out.queued, out.sent, out.failed, user.id);
  return out;
}

/** Chevauchement avec une autre réunion de l'organisateur ou un cours de son emploi du temps. */
function conflict(organizer, start, duration, id, classIds) {
  if (!organizer) return null;
  const from = new Date(start).getTime(), to = from + duration * 60000;
  const other = all("SELECT title, starts_at, duration_min FROM meetings WHERE organizer_id=? AND state<>'annulee' AND id<>? AND substr(starts_at,1,10)=?", organizer.id, id || 0, start.slice(0, 10))
    .find((m) => new Date(m.starts_at).getTime() < to && endOf(m).getTime() > from);
  if (other) return `Conflit horaire avec la réunion « ${other.title} »`;
  if (organizer.role !== 'enseignant') return null;
  const day = new Date(start).getDay(), a = minutes(start.slice(11));
  const slot = all(`SELECT t.*, c.name AS class_name FROM timetable t JOIN classes c ON c.id=t.class_id JOIN timetable_state s ON s.class_id=t.class_id AND s.status='publie'
    WHERE t.teacher_id=? AND t.day=? AND NOT EXISTS (SELECT 1 FROM timetable_exceptions x WHERE x.timetable_id=t.id AND x.date=?)`, organizer.ref_id, day, start.slice(0, 10))
    .find((s) => minutes(s.start_time) < a + duration && minutes(s.end_time) > a && !classIds.includes(s.class_id));
  return slot ? `Conflit avec l’emploi du temps : ${slot.class_name}, ${slot.start_time}–${slot.end_time}` : null;
}

function fields(user, b, old) {
  const provider = coerce(E(PROVIDERS, true), b.provider || 'jitsi', 'provider');
  let url = String(b.url || '').trim();
  // Salle imprévisible ; enregistrement et diffusion désactivés dans la configuration transmise à Jitsi.
  if (provider === 'jitsi' && !url) url = `https://meet.jit.si/ErpScolaire-${crypto.randomBytes(18).toString('base64url')}#config.prejoinPageEnabled=true&config.fileRecordingsEnabled=false&config.liveStreamingEnabled=false`;
  let host;
  try { const u = new URL(url); if (u.protocol !== 'https:') throw new Error(); host = u.hostname; } catch { throw new Error('Lien invalide : une URL https:// est requise'); }
  if (MEET_HOSTS[provider] && !MEET_HOSTS[provider].test(host)) throw new Error(`Le lien ne correspond pas au service ${provider}`);
  const starts_at = String(b.starts_at || '').replace(' ', 'T');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(starts_at) || Number.isNaN(new Date(starts_at).getTime())) throw new Error('Date et heure invalides');
  const duration_min = Math.round(Number(b.duration_min) || 45);
  if (duration_min < 5 || duration_min > 600) throw new Error('Durée entre 5 et 600 minutes');

  let participants = null;
  if (Array.isArray(b.participants)) {
    participants = b.participants.slice(0, 1000).map((p) => ({ kind: String(p.kind), ref_id: Number(p.ref_id) }));
    const mine = user.role === 'enseignant' ? visibleClassIds(user) : null;
    for (const p of participants) {
      if (!Object.hasOwn(PART, p.kind) || !one(`SELECT 1 FROM ${PART[p.kind]} WHERE id=?`, p.ref_id)) throw new Error('Participant introuvable');
      const classId = p.kind === 'class' ? p.ref_id : p.kind === 'student' ? one('SELECT class_id FROM students WHERE id=?', p.ref_id).class_id : null;
      if (mine && classId != null && !mine.includes(classId)) throw new HttpError(403, 'Classe non affectée à cet enseignant');
    }
  }
  const class_id = participants ? participants.find((p) => p.kind === 'class')?.ref_id ?? null : b.class_id ? Number(b.class_id) : old?.class_id ?? null;

  let organizerId = old?.organizer_id ?? user.id;
  if ((direction(user) || user.role === 'secretaire') && b.organizer_id) organizerId = Number(b.organizer_id);
  const organizer = one("SELECT id, name, role, ref_id FROM users WHERE id=? AND active=1 AND role NOT IN ('parent','eleve')", organizerId);
  if (!organizer) throw new Error('Organisateur introuvable');

  const course_id = b.course_id ? Number(b.course_id) : null;
  if (course_id) {
    const c = one('SELECT * FROM courses WHERE id=?', course_id);
    const ids = visibleClassIds(user);
    if (!c || (ids && !ids.includes(c.class_id))) throw new HttpError(403, 'Cours non autorisé');
  }
  return {
    organizer, participants,
    values: {
      title: coerce(T(true), b.title, 'title'), kind: coerce(E(KINDS, true), b.kind || 'cours', 'kind'), provider, url, starts_at, duration_min, class_id,
      host_name: organizer.name, organizer_id: organizer.id, notes: b.notes ? String(b.notes).slice(0, 2000) : null, course_id,
      reminder_min: Number(b.reminder_min) > 0 ? Math.min(10080, Math.round(Number(b.reminder_min))) : null,
      reminder_channel: b.reminder_channel === 'sms' ? 'sms' : 'whatsapp',
    },
  };
}

const saveParticipants = (id, list) => {
  run('DELETE FROM meeting_participants WHERE meeting_id=?', id);
  for (const p of list) run('INSERT OR IGNORE INTO meeting_participants(meeting_id,kind,ref_id) VALUES (?,?,?)', id, p.kind, p.ref_id);
};

/** Rappels automatiques : une seule tentative par réunion, avec les droits de messagerie du créateur. */
function sendDueReminders() {
  for (const m of all("SELECT * FROM meetings WHERE state<>'annulee' AND reminder_min IS NOT NULL AND reminded_at IS NULL AND starts_at>?", localNow())) {
    if (m.starts_at > localNow(m.reminder_min)) continue;
    run("UPDATE meetings SET reminded_at=datetime('now') WHERE id=?", m.id);
    const user = one('SELECT * FROM users WHERE id=? AND active=1', m.created_by);
    if (user && can(user, 'messages', 'write')) notify(m, 'rappel', m.reminder_channel, user).catch((e) => console.error('Rappel visio :', e.message));
  }
}

export function registerMeetings(api) {
  setInterval(() => { try { sendDueReminders(); } catch (e) { console.error('Rappels visio :', e.message); } }, 60000).unref();

  const load = (req, manage) => {
    const m = one('SELECT * FROM meetings WHERE id=?', Number(req.params.id));
    if (!m || !canSee(req.user, m, viewer(req.user))) throw new HttpError(404, 'Introuvable');
    if (manage && !canManage(req.user, m)) throw new HttpError(403, 'Accès refusé');
    return m;
  };
  const wrap = (fn) => async (req, res) => {
    try { await fn(req, res); } catch (e) { if (e instanceof HttpError) sendErr(res, e); else err(res, 400, dbMsg(e)); }
  };
  const view = (req, m) => ({
    ...m, status: statusOf(m), can_manage: canManage(req.user, m), can_notify: canManage(req.user, m) && can(req.user, 'messages', 'write'),
    class_name: m.class_id ? one('SELECT name FROM classes WHERE id=?', m.class_id)?.name : null,
    participants: participantsOf(m.id),
  });

  api.get('/meetings', (req, res) => {
    const v = viewer(req.user);
    const rows = all('SELECT * FROM meetings ORDER BY starts_at DESC LIMIT 1000').reverse()
      .filter((m) => canSee(req.user, m, v) && (!req.query.upcoming || (m.state !== 'annulee' && endOf(m).getTime() >= Date.now())));
    res.json(rows.map((m) => view(req, m)));
  });

  api.get('/meetings/options', (req, res) => {
    if (!can(req.user, 'meetings', 'write')) return err(res, 403, 'Accès refusé');
    const ids = req.user.role === 'enseignant' ? visibleClassIds(req.user) : null;
    const scope = (col) => (ids ? `AND ${col} IN (${inList(ids)})` : '');
    const p = ids || [];
    const named = "last_name || ' ' || first_name AS name";
    res.json({
      organizers: direction(req.user) || req.user.role === 'secretaire' ? all("SELECT id, name FROM users WHERE active=1 AND role NOT IN ('parent','eleve') ORDER BY name") : [],
      class: all(`SELECT id, name FROM classes WHERE 1=1 ${scope('id')} ORDER BY name`, ...p),
      student: all(`SELECT id, ${named} FROM students WHERE status='inscrit' ${scope('class_id')} ORDER BY last_name`, ...p),
      parent: all(`SELECT DISTINCT pa.id, pa.last_name || ' ' || pa.first_name AS name FROM parents pa JOIN student_parents sp ON sp.parent_id=pa.id JOIN students s ON s.id=sp.student_id WHERE 1=1 ${scope('s.class_id')} ORDER BY pa.last_name`, ...p),
      teacher: all(`SELECT id, ${named} FROM teachers ORDER BY last_name`),
      staff: all(`SELECT id, ${named} FROM staff WHERE active=1 ORDER BY last_name`),
      courses: all(`SELECT id, title AS name, class_id FROM courses WHERE status<>'archive' ${scope('class_id')} ORDER BY title`, ...p),
      slots: all(`SELECT t.id, t.class_id, t.day, t.start_time, t.end_time, c.name || ' · ' || s.name AS name FROM timetable t JOIN classes c ON c.id=t.class_id JOIN subjects s ON s.id=t.subject_id
        JOIN timetable_state st ON st.class_id=t.class_id AND st.status='publie' WHERE 1=1 ${req.user.role === 'enseignant' ? 'AND t.teacher_id=?' : ''} ORDER BY t.day, t.start_time`, ...(req.user.role === 'enseignant' ? [req.user.ref_id] : [])),
    });
  });

  api.get('/meetings/:id', wrap((req, res) => {
    const m = load(req);
    res.json({
      ...view(req, m),
      course_title: m.course_id ? one('SELECT title FROM courses WHERE id=?', m.course_id)?.title : null,
      files: all('SELECT id, name, size FROM meeting_files WHERE meeting_id=? ORDER BY id', m.id),
      notifications: canManage(req.user, m) ? all('SELECT n.*, u.name AS author FROM meeting_notifications n LEFT JOIN users u ON u.id=n.created_by WHERE meeting_id=? ORDER BY n.id DESC', m.id) : [],
    });
  }));

  api.post('/meetings', wrap((req, res) => {
    if (!can(req.user, 'meetings', 'write')) throw new HttpError(403, 'Accès refusé');
    const f = fields(req.user, req.body || {});
    const clash = conflict(f.organizer, f.values.starts_at, f.values.duration_min, 0, (f.participants || []).filter((p) => p.kind === 'class').map((p) => p.ref_id));
    // Sans choix explicite des participants (anciens clients), pas de contrôle de conflit ni de restriction supplémentaire.
    if (clash && f.participants) throw new HttpError(409, clash);
    const id = tx(() => {
      const keys = Object.keys(f.values);
      const nid = Number(run(`INSERT INTO meetings(${keys.join(',')},created_by,open) VALUES (${keys.map(() => '?').join(',')},?,?)`,
        ...Object.values(f.values), req.user.id, f.participants ? 0 : 1).lastInsertRowid);
      if (f.participants) saveParticipants(nid, f.participants);
      return nid;
    });
    audit(req.user, 'create', 'meetings', id, { title: f.values.title });
    res.status(201).json({ id, url: f.values.url });
  }));

  api.put('/meetings/:id', wrap((req, res) => {
    const m = load(req, true);
    if (statusOf(m) === 'annulee' || statusOf(m) === 'terminee') throw new HttpError(409, 'Réunion close : dupliquez-la pour en planifier une nouvelle');
    const b = { ...m, ...req.body };
    if (req.body?.provider && req.body.provider !== m.provider && !req.body.url) b.url = '';
    const f = fields(req.user, b, m);
    const classes = (f.participants || participantsOf(m.id)).filter((p) => p.kind === 'class').map((p) => p.ref_id);
    const clash = conflict(f.organizer, f.values.starts_at, f.values.duration_min, m.id, classes);
    if (clash) throw new HttpError(409, clash);
    tx(() => {
      const keys = Object.keys(f.values);
      run(`UPDATE meetings SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`, ...Object.values(f.values), m.id);
      if (f.participants) { saveParticipants(m.id, f.participants); run('UPDATE meetings SET open=0 WHERE id=?', m.id); }
      if (f.values.starts_at !== m.starts_at) run('UPDATE meetings SET reminded_at=NULL WHERE id=?', m.id);
    });
    audit(req.user, f.values.starts_at !== m.starts_at ? 'reschedule' : 'update', 'meetings', m.id, { from: m.starts_at, to: f.values.starts_at });
    res.json({ ok: true });
  }));

  /** Annulation : la réunion reste dans l'historique. */
  api.delete('/meetings/:id', wrap((req, res) => {
    const m = load(req, true);
    if (statusOf(m) === 'terminee') throw new HttpError(409, 'Réunion terminée : elle reste dans l’historique');
    run("UPDATE meetings SET state='annulee' WHERE id=?", m.id);
    audit(req.user, 'cancel', 'meetings', m.id, { title: m.title });
    res.json({ ok: true });
  }));

  api.post('/meetings/:id/notify', wrap(async (req, res) => {
    const m = load(req, true);
    if (!can(req.user, 'messages', 'write')) throw new HttpError(403, 'Accès refusé');
    if (['annulee', 'terminee'].includes(statusOf(m))) throw new HttpError(409, 'Réunion close');
    const type = req.body?.type === 'rappel' ? 'rappel' : 'invitation';
    res.json(await notify(m, type, req.body?.channel === 'sms' ? 'sms' : 'whatsapp', req.user));
  }));

  const raw = express.raw({ type: Object.keys(MIMES), limit: '4mb' });
  const upload = (req, res, next) => raw(req, res, (e) => (e ? err(res, 413, 'Fichier trop volumineux (4 Mo maximum)') : next()));
  api.post('/meetings/:id/files', upload, wrap((req, res) => {
    const m = load(req, true);
    const mime = String(req.headers['content-type'] || '').split(';')[0];
    if (!MIMES[mime] || !Buffer.isBuffer(req.body) || !MIMES[mime].every((b, i) => req.body[i] === b)) throw new Error('Fichier PDF, PNG ou JPEG requis');
    const name = String(req.query.name || 'document').replace(/[\\/\r\n"]/g, '_').slice(0, 120);
    const id = Number(run('INSERT INTO meeting_files(meeting_id,name,mime,size,data,uploaded_by) VALUES (?,?,?,?,?,?)', m.id, name, mime, req.body.length, req.body, req.user.id).lastInsertRowid);
    audit(req.user, 'attach', 'meetings', m.id, { name });
    res.status(201).json({ id });
  }));
  api.get('/meeting-files/:id', (req, res) => {
    const f = one('SELECT * FROM meeting_files WHERE id=?', Number(req.params.id));
    const m = f && one('SELECT * FROM meetings WHERE id=?', f.meeting_id);
    if (!m || !canSee(req.user, m, viewer(req.user))) return err(res, 404, 'Introuvable');
    res.setHeader('Content-Type', f.mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`);
    res.end(Buffer.from(f.data));
  });
}
