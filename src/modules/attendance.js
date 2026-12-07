/* Absences et retards : appel (journée, demi-journée, cours), historique, statistiques, justificatifs et alertes.
   Règles : sans appel enregistré (attendance_rolls) un élève est « non renseigné », jamais présent par défaut.
   La table attendance ne contient que les absences et retards. */
import express from 'express';
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds, visibleClassIds } from '../auth.js';
import { err, today, isDate, inList, HttpError, sendErr, pageParams } from '../core.js';
import { getSetting, setSetting } from '../settings.js';
import { notifyAbsences, PROVIDER } from './messaging.js';

const MATIN = 21, APRES = 22, COURSE = 1000; // cours : 1000 + minute de début (stable même si l'emploi du temps est régénéré)
const JUSTIF = ['attente', 'justifiee', 'non_justifiee'];
const JUST = "COALESCE(a.justification, CASE WHEN a.justified=1 THEN 'justifiee' ELSE 'attente' END)";
const MIMES = { 'application/pdf': [0x25, 0x50, 0x44, 0x46], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/jpeg': [0xff, 0xd8, 0xff] };

const family = (p) => (p === 0 ? 'jour' : p === MATIN || p === APRES ? 'demi' : p >= COURSE ? 'cours' : 'seance');
const validPeriod = (p) => Number.isInteger(p) && ((p >= 0 && p <= APRES) || (p >= COURSE && p < COURSE + 1440));
const toMin = (t) => Number(String(t).slice(0, 2)) * 60 + Number(String(t).slice(3, 5));
const weekday = (date) => ((new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7) + 1;
const addDays = (date, n) => new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const privileged = (u) => ['admin', 'directeur', 'secretaire'].includes(u.role);
const justOf = (row) => row.justification || (row.justified ? 'justifiee' : 'attente');
const snapshot = (row) => (row ? { kind: row.kind, minutes: row.minutes, justification: justOf(row), reason: row.reason } : null);

function config() {
  let c = {};
  try { c = JSON.parse(getSetting('attendance_config', 'null')) || {}; } catch { /* configuration illisible : valeurs par défaut */ }
  return { channels: c.channels || [], threshold: c.threshold || 3, window_days: c.window_days || 30, holidays: c.holidays || [] };
}
function workDays() {
  try { const d = JSON.parse(getSetting('timetable_config', 'null'))?.days; if (d?.length) return d; } catch { /* idem */ }
  return db.prepare('SELECT 1 FROM timetable WHERE day=6 LIMIT 1').get() ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
}
const holidayOf = (date, cfg) => cfg.holidays.find((x) => date >= x.start && date <= x.end);
function workingTest(cfg = config()) {
  const days = workDays();
  return (date) => days.includes(weekday(date)) && !holidayOf(date, cfg);
}

const ownsClass = (user, classId) => user.role !== 'enseignant'
  || db.prepare('SELECT 1 FROM class_subjects WHERE class_id=? AND teacher_id=? LIMIT 1').get(classId, user.ref_id) != null;

function coursesFor(classId, date) {
  return db.prepare(`SELECT t.id AS timetable_id, t.subject_id, t.start_time, t.end_time, t.teacher_id, s.name AS subject,
      e.status AS exception, e.substitute_teacher_id
    FROM timetable t JOIN subjects s ON s.id=t.subject_id LEFT JOIN timetable_exceptions e ON e.timetable_id=t.id AND e.date=?
    WHERE t.class_id=? AND t.day=? ORDER BY t.start_time`).all(date, classId, weekday(date))
    .map((c) => ({ ...c, period: COURSE + toMin(c.start_time), cancelled: c.exception === 'annule', teacher_id: c.exception === 'remplace' ? c.substitute_teacher_id : c.teacher_id }));
}
function teacherCourses(user, classId, date) {
  const list = coursesFor(classId, date);
  if (user.role !== 'enseignant') return list;
  const published = db.prepare("SELECT 1 FROM timetable_state WHERE class_id=? AND status='publie'").get(classId);
  return published ? list.filter((c) => c.teacher_id === user.ref_id) : [];
}
const rollOf = (classId, date, period) => db.prepare('SELECT * FROM attendance_rolls WHERE class_id=? AND date=? AND period=?').get(classId, date, period);

/** Motif du refus de saisie / modification, ou null. */
function denied(user, classId, date, period, roll) {
  if (!can(user, 'attendance', 'write')) return 'Accès refusé';
  if (user.role !== 'enseignant') return null;
  if (!ownsClass(user, classId)) return 'Cette classe ne vous est pas affectée';
  if (period >= COURSE) {
    const course = coursesFor(classId, date).find((c) => c.period === period);
    if ((course ? course.teacher_id : roll?.teacher_id) !== user.ref_id) return 'Ce cours ne vous est pas affecté';
  }
  if (roll?.recorded_by && roll.recorded_by !== user.id) return 'Cet appel a été enregistré par un autre utilisateur';
  return null;
}

const sessionRows = (classId, date, period) => db.prepare(`SELECT a.* FROM attendance a JOIN students s ON s.id=a.student_id
  WHERE a.date=? AND a.period=? AND COALESCE(a.class_id, s.class_id)=? ORDER BY a.id`).all(date, period, classId);

function history(user, action, id, studentId, date, period, before, after) {
  audit(user, action, 'attendance', id, { k: `${studentId}:${date}:${period}`, before, after });
}

/** Jours d'absence non justifiée par élève sur la fenêtre d'alerte (jours travaillés uniquement). */
function alertCounts(cfg, classIds) {
  const working = workingTest(cfg);
  const rows = db.prepare(`SELECT DISTINCT a.student_id, a.date FROM attendance a JOIN students s ON s.id=a.student_id
    WHERE a.kind='absence' AND ${JUST}<>'justifiee' AND a.date>? AND a.date<=? AND s.status='inscrit'
    ${classIds ? `AND s.class_id IN (${inList(classIds)})` : ''}`).all(addDays(today(), -cfg.window_days), today(), ...(classIds || []));
  const out = new Map();
  for (const r of rows) if (working(r.date)) out.set(r.student_id, (out.get(r.student_id) || 0) + 1);
  return out;
}

export function registerAttendance(api) {
  const guard = (req, res) => { if (!can(req.user, 'attendance', 'write')) { err(res, 403, 'Accès refusé'); return false; } return true; };
  const guardDocs = (req, res) => { if (!privileged(req.user)) { err(res, 403, 'Accès réservé à la direction et au secrétariat'); return false; } return true; };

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
    res.json(db.prepare(`SELECT a.*, ${JUST} AS justification, s.first_name, s.last_name, s.class_id FROM attendance a JOIN students s ON s.id=a.student_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY a.date DESC, s.last_name LIMIT 2000`).all(...params));
  });

  /* ---------- configuration ---------- */
  const publicConfig = () => ({ ...config(), provider: PROVIDER, live: PROVIDER !== 'outbox' });
  api.get('/attendance/config', (req, res) => { if (guard(req, res)) res.json(publicConfig()); });
  api.put('/attendance/config', (req, res) => {
    if (!['admin', 'directeur'].includes(req.user.role)) return err(res, 403, 'Accès refusé');
    try {
      const b = req.body || {};
      const threshold = Number(b.threshold), windowDays = Number(b.window_days);
      if (!Number.isInteger(threshold) || threshold < 1 || threshold > 100) throw new HttpError(400, 'Seuil d’alerte invalide (1 à 100)');
      if (!Number.isInteger(windowDays) || windowDays < 1 || windowDays > 366) throw new HttpError(400, 'Période d’alerte invalide (1 à 366 jours)');
      const holidays = (Array.isArray(b.holidays) ? b.holidays : []).slice(0, 60).map((x) => {
        if (!isDate(x.start) || !isDate(x.end) || x.start > x.end) throw new HttpError(400, 'Période de vacances invalide');
        return { start: x.start, end: x.end, label: String(x.label || '').slice(0, 60) };
      });
      const channels = ['sms', 'whatsapp'].filter((c) => (b.channels || []).includes(c));
      setSetting('attendance_config', JSON.stringify({ channels, threshold, window_days: windowDays, holidays }));
      audit(req.user, 'update', 'attendance_config', 0, { channels, threshold, window_days: windowDays });
      res.json(publicConfig());
    } catch (e) { sendErr(res, e); }
  });

  /* ---------- feuille d'appel ---------- */
  api.get('/attendance/session', (req, res) => {
    if (!guard(req, res)) return;
    const classId = Number(req.query.class_id), date = String(req.query.date || ''), period = Number(req.query.period || 0);
    if (!isDate(date) || !validPeriod(period)) return err(res, 400, 'Date ou séance invalide');
    if (!ownsClass(req.user, classId)) return err(res, 403, 'Cette classe ne vous est pas affectée');
    const cfg = config();
    const rolls = db.prepare(`SELECT r.period, r.recorded_at, r.recorded_by, u.name AS recorded_by_name FROM attendance_rolls r
      LEFT JOIN users u ON u.id=r.recorded_by WHERE r.class_id=? AND r.date=? ORDER BY r.period`).all(classId, date);
    const roll = rollOf(classId, date, period);
    const rows = new Map(sessionRows(classId, date, period).map((r) => [r.student_id, r]));
    const ids = [...rows.keys()];
    const students = db.prepare(`SELECT s.id, s.first_name, s.last_name, e.date_in FROM students s
      LEFT JOIN enrollments e ON e.student_id=s.id AND e.class_id=?
      WHERE (s.class_id=? AND s.status='inscrit') OR s.id IN (${inList(ids)}) ORDER BY s.last_name, s.first_name`).all(classId, classId, ...ids)
      .filter((s) => rows.has(s.id) || !roll || !s.date_in || s.date_in <= date);
    const alerts = alertCounts(cfg, [classId]);
    const docs = privileged(req.user) ? new Map(db.prepare('SELECT student_id, COUNT(*) n FROM attendance_documents WHERE date=? AND period=? GROUP BY student_id').all(date, period).map((r) => [r.student_id, r.n])) : new Map();
    const conflict = rolls.find((r) => family(r.period) !== family(period));
    res.json({
      working: workDays().includes(weekday(date)), holiday: holidayOf(date, cfg)?.label ?? (holidayOf(date, cfg) ? '' : null),
      courses: teacherCourses(req.user, classId, date).map(({ period: p, subject, start_time, end_time, cancelled }) => ({ period: p, subject, start_time, end_time, cancelled })),
      rolls, roll: rolls.find((r) => r.period === period) || null,
      conflict: !roll && conflict ? family(conflict.period) : null,
      denied: denied(req.user, classId, date, period, roll),
      threshold: cfg.threshold,
      students: students.map((s) => {
        const a = rows.get(s.id);
        return { id: s.id, first_name: s.first_name, last_name: s.last_name, status: a ? a.kind : roll ? 'present' : '',
          minutes: a?.minutes ?? null, reason: a?.reason ?? '', justification: a ? justOf(a) : 'attente', documents: docs.get(s.id) || 0, alert: alerts.get(s.id) || 0 };
      }),
    });
  });

  api.post('/attendance/bulk', (req, res) => {
    if (!guard(req, res)) return;
    const { date, records } = req.body || {};
    const classId = Number(req.body?.class_id);
    const period = req.body?.period == null ? 0 : Number(req.body.period);
    if (!validPeriod(period)) return err(res, 400, 'Séance invalide');
    if (!isDate(date)) return err(res, 400, 'Date invalide');
    if (!Array.isArray(records)) return err(res, 400, 'Liste requise');
    if (!ownsClass(req.user, classId)) return err(res, 403, 'Cette classe ne vous est pas affectée');
    try {
      const ids = {}, newAbsent = [];
      tx(() => {
        const roll = rollOf(classId, date, period);
        const refusal = denied(req.user, classId, date, period, roll);
        if (refusal) throw new HttpError(403, refusal);
        const others = db.prepare('SELECT period FROM attendance_rolls WHERE class_id=? AND date=?').all(classId, date);
        if (others.some((r) => family(r.period) !== family(period))) throw new HttpError(409, 'Un appel d’un autre type (journée, demi-journée ou cours) existe déjà à cette date : modifiez-le pour éviter un double comptage.');
        const course = period >= COURSE ? coursesFor(classId, date).find((c) => c.period === period) : null;
        if (period >= COURSE && !roll) {
          if (!course) throw new HttpError(400, 'Aucun cours à cet horaire dans l’emploi du temps');
          if (course.cancelled) throw new HttpError(409, 'Ce cours est annulé');
        }
        // seule la séance concernée est mise à jour ; les lignes inchangées conservent justification, auteur et historique
        const before = new Map(), extra = [];
        for (const r of sessionRows(classId, date, period)) { if (before.has(r.student_id)) extra.push(r); else before.set(r.student_id, r); }
        const seen = new Set();
        for (const r of records) {
          if (!['absence', 'retard'].includes(r.kind)) continue;
          const sid = Number(r.student_id), old = before.get(sid);
          if (seen.has(sid)) throw new HttpError(400, 'Élève en double dans l’appel');
          seen.add(sid);
          if (!old && !db.prepare('SELECT 1 FROM students WHERE id=? AND class_id=?').get(sid, classId)) throw new Error('Élève hors de la classe');
          const minutes = r.kind === 'retard' ? Math.min(Math.max(Math.floor(Number(r.minutes)) || 0, 0), 600) : null;
          let justification = JUSTIF.includes(r.justification) ? r.justification : old ? justOf(old) : 'attente';
          if (!JUSTIF.includes(r.justification) && r.justified) justification = 'justifiee';
          const reason = r.reason === undefined ? old?.reason ?? null : String(r.reason || '').trim().slice(0, 200) || null;
          const after = { kind: r.kind, minutes, justification, reason };
          const justified = justification === 'justifiee' ? 1 : 0;
          if (old) {
            ids[sid] = old.id;
            if (JSON.stringify(snapshot(old)) === JSON.stringify(after)) continue;
            db.prepare('UPDATE attendance SET kind=?, minutes=?, justified=?, justification=?, reason=?, class_id=? WHERE id=?').run(r.kind, minutes, justified, justification, reason, classId, old.id);
            history(req.user, 'update', old.id, sid, date, period, snapshot(old), after);
          } else {
            ids[sid] = Number(db.prepare('INSERT INTO attendance(student_id,date,kind,minutes,justified,justification,reason,recorded_by,period,teacher_id,class_id,subject_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
              .run(sid, date, r.kind, minutes, justified, justification, reason, req.user.id, period, req.user.role === 'enseignant' ? req.user.ref_id : null, classId, course?.subject_id ?? null).lastInsertRowid);
            history(req.user, 'create', ids[sid], sid, date, period, null, after);
          }
          if (r.kind === 'absence' && old?.kind !== 'absence' && justification !== 'justifiee') newAbsent.push(sid);
        }
        for (const old of [...[...before.values()].filter((r) => !seen.has(r.student_id)), ...extra]) {
          db.prepare('DELETE FROM attendance WHERE id=?').run(old.id);
          history(req.user, 'delete', old.id, old.student_id, date, period, snapshot(old), null);
        }
        db.prepare(`INSERT INTO attendance_rolls (class_id, date, period, expected, absent)
          SELECT ?, ?, ?, COUNT(*), COUNT(*) FILTER (WHERE EXISTS (
            SELECT 1 FROM attendance a WHERE a.student_id=e.student_id AND a.date=? AND a.period=? AND a.kind='absence'
          )) FROM enrollments e WHERE e.class_id=? AND e.status='inscrit' HAVING COUNT(*) > 0
          ON CONFLICT (class_id,date,period) DO UPDATE SET expected=excluded.expected, absent=excluded.absent`)
          .run(classId, date, period, date, period, classId);
        db.prepare(`UPDATE attendance_rolls SET recorded_by=COALESCE(recorded_by,?), recorded_at=datetime('now'), subject_id=COALESCE(?,subject_id),
          teacher_id=COALESCE(?,teacher_id), start_time=COALESCE(?,start_time), end_time=COALESCE(?,end_time) WHERE class_id=? AND date=? AND period=?`)
          .run(req.user.id, course?.subject_id ?? null, course?.teacher_id ?? null, course?.start_time ?? null, course?.end_time ?? null, classId, date, period);
      });
      audit(req.user, 'attendance', 'classes', classId, { date, period, n: records.length });
      let notified = 0;
      // un appel ancien corrigé après coup ne déclenche pas de message aux parents
      if (newAbsent.length && date <= today() && date >= addDays(today(), -2)) {
        try {
          const { channels } = config();
          if (channels.length) notified = notifyAbsences(newAbsent, date, channels, req.user);
        } catch (e) { console.error('Notification d’absence :', e.message); }
      }
      res.json({ ok: true, ids, notified });
    } catch (e) { sendErr(res, e); }
  });

  /* ---------- historique ---------- */
  const SORT = { date: 'a.date', student: 's.last_name || s.first_name', class: 'c.name', status: 'a.kind', justification: JUST, recorder: 'u.name' };
  api.get('/attendance/history', (req, res) => {
    if (!guard(req, res)) return;
    const { class_id, from, to, kind, justification, q, sort, dir } = req.query;
    const where = [], params = [];
    const add = (sql, ...p) => { where.push(sql); params.push(...p); };
    const ids = visibleClassIds(req.user);
    if (ids) add(`c.id IN (${inList(ids)})`, ...ids);
    if (req.user.role === 'enseignant') add(`(a.period<${COURSE} OR r.teacher_id=? OR a.recorded_by=?)`, req.user.ref_id, req.user.id);
    if (class_id) add('c.id=?', Number(class_id));
    if (isDate(from)) add('a.date>=?', from);
    if (isDate(to)) add('a.date<=?', to);
    if (['absence', 'retard'].includes(kind)) add('a.kind=?', kind);
    if (JUSTIF.includes(justification)) add(`${JUST}=?`, justification);
    if (q) { const like = `%${String(q).slice(0, 60)}%`; add("(s.last_name || ' ' || s.first_name LIKE ? OR s.first_name || ' ' || s.last_name LIKE ?)", like, like); }
    const sql = `FROM attendance a JOIN students s ON s.id=a.student_id
      LEFT JOIN classes c ON c.id=COALESCE(a.class_id,s.class_id)
      LEFT JOIN attendance_rolls r ON r.class_id=c.id AND r.date=a.date AND r.period=a.period
      LEFT JOIN subjects sb ON sb.id=COALESCE(r.subject_id,a.subject_id)
      LEFT JOIN users u ON u.id=a.recorded_by
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`;
    const { limit, offset } = pageParams(req, 5000, 50);
    const order = `${SORT[sort] || 'a.date'} ${dir === 'asc' ? 'ASC' : 'DESC'}, s.last_name, a.id DESC`;
    const rows = db.prepare(`SELECT a.id, a.student_id, a.date, a.period, a.kind, a.minutes, a.reason, ${JUST} AS justification,
        s.first_name, s.last_name, c.id AS class_id, c.name AS class_name, sb.name AS subject, r.start_time, r.end_time, r.recorded_by AS roll_by, u.name AS recorded_by_name,
        (SELECT COUNT(*) FROM attendance_documents d WHERE d.student_id=a.student_id AND d.date=a.date AND d.period=a.period) AS documents
      ${sql} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`).all(...params);
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) n ${sql}`).get(...params).n));
    res.json(rows.map(({ roll_by, ...r }) => ({ ...r, documents: privileged(req.user) ? r.documents : 0,
      editable: req.user.role !== 'enseignant' || !roll_by || roll_by === req.user.id })));
  });

  /* ---------- statistiques ---------- */
  api.get('/attendance/stats', (req, res) => {
    if (!guard(req, res)) return;
    const cfg = config(), working = workingTest(cfg);
    const year = db.prepare('SELECT * FROM years WHERE current=1').get();
    const from = isDate(req.query.from) ? req.query.from : year?.start_date || addDays(today(), -90);
    const to = isDate(req.query.to) ? req.query.to : today();
    const group = ['day', 'week', 'month'].includes(req.query.group) ? req.query.group : 'month';
    const visible = visibleClassIds(req.user);
    const classId = Number(req.query.class_id) || null;
    if (classId && visible && !visible.includes(classId)) return err(res, 403, 'Cette classe ne vous est pas affectée');
    const scope = classId ? [classId] : visible;
    const keyOf = (d) => (group === 'day' ? d : group === 'month' ? d.slice(0, 7) : addDays(d, 1 - weekday(d)));

    const rolls = db.prepare(`SELECT * FROM attendance_rolls WHERE date BETWEEN ? AND ? ${scope ? `AND class_id IN (${inList(scope)})` : ''}`)
      .all(from, to, ...(scope || [])).filter((r) => working(r.date));
    const records = db.prepare(`SELECT a.student_id, a.date, a.period, a.kind, ${JUST} AS justification, COALESCE(a.class_id,s.class_id) AS class_id,
        s.first_name, s.last_name FROM attendance a JOIN students s ON s.id=a.student_id
      WHERE a.date BETWEEN ? AND ? ${scope ? `AND COALESCE(a.class_id,s.class_id) IN (${inList(scope)})` : ''}`)
      .all(from, to, ...(scope || [])).filter((r) => working(r.date));

    // une absence = un élève et un jour, quel que soit le nombre de cours manqués
    const days = new Map(), delays = new Map();
    for (const r of records) {
      const k = `${r.student_id}|${r.date}`;
      if (r.kind === 'retard') { delays.set(`${k}|${r.period}`, r); continue; }
      const d = days.get(k);
      if (!d) days.set(k, { ...r });
      else if (d.justification !== r.justification) d.justification = [d.justification, r.justification].includes('non_justifiee') ? 'non_justifiee' : 'attente';
    }
    const total = { expected: 0, absent: 0, rolls: rolls.length };
    const series = new Map(), classes = new Map(), students = new Map();
    const bucket = (map, key, init) => { if (!map.has(key)) map.set(key, { ...init, expected: 0, absent: 0, absences: 0, delays: 0 }); return map.get(key); };
    const names = new Map(db.prepare('SELECT id, name FROM classes').all().map((c) => [c.id, c.name]));
    for (const r of rolls) {
      for (const b of [total, bucket(series, keyOf(r.date), { key: keyOf(r.date) }), bucket(classes, r.class_id, { id: r.class_id, name: names.get(r.class_id) })]) { b.expected += r.expected; b.absent += r.absent; }
    }
    const count = (r, field) => {
      for (const b of [bucket(series, keyOf(r.date), { key: keyOf(r.date) }), bucket(classes, r.class_id, { id: r.class_id, name: names.get(r.class_id) }),
        bucket(students, r.student_id, { id: r.student_id, name: `${r.last_name} ${r.first_name}`, class_name: names.get(r.class_id) })]) b[field]++;
    };
    const justif = { justifiee: 0, non_justifiee: 0, attente: 0 };
    for (const r of days.values()) { justif[r.justification]++; count(r, 'absences'); }
    for (const r of delays.values()) count(r, 'delays');
    const rate = (b) => (b.expected ? (b.expected - b.absent) / b.expected : null);
    const top = (map) => [...map.values()].filter((x) => x.absences || x.delays).sort((a, b) => b.absences - a.absences || b.delays - a.delays).slice(0, 10).map((x) => ({ ...x, rate: rate(x) }));

    const alerts = alertCounts(cfg, scope);
    const studentName = db.prepare("SELECT s.id, s.last_name || ' ' || s.first_name AS name, c.name AS class_name FROM students s LEFT JOIN classes c ON c.id=s.class_id WHERE s.id=?");
    const alertList = [...alerts].filter(([, n]) => n >= cfg.threshold).sort((a, b) => b[1] - a[1]).slice(0, 100).map(([id, n]) => ({ ...studentName.get(id), days: n }));

    // appels non effectués pour une journée donnée
    let day = isDate(req.query.day) ? req.query.day : to < today() ? to : today();
    if (!isDate(req.query.day)) for (let i = 0; i < 90 && !working(day); i++) day = addDays(day, -1);
    const missing = [];
    if (working(day)) {
      const active = db.prepare(`SELECT c.id, c.name FROM classes c JOIN years y ON y.id=c.year_id WHERE c.archived=0 AND y.current=1
        AND EXISTS (SELECT 1 FROM students s WHERE s.class_id=c.id AND s.status='inscrit') ${scope ? `AND c.id IN (${inList(scope)})` : ''} ORDER BY c.name`).all(...(scope || []));
      for (const c of active) {
        const courses = coursesFor(c.id, day).filter((x) => !x.cancelled);
        const done = db.prepare('SELECT period FROM attendance_rolls WHERE class_id=? AND date=?').all(c.id, day).map((r) => r.period);
        if (!done.length) {
          if (!courses.length && db.prepare('SELECT 1 FROM timetable WHERE class_id=? LIMIT 1').get(c.id)) continue;
          missing.push({ class_id: c.id, name: c.name, done: 0, total: courses.length || 1 });
        } else if (family(done[0]) === 'cours' && done.length < courses.length) missing.push({ class_id: c.id, name: c.name, done: done.length, total: courses.length });
        else if (family(done[0]) === 'demi') {
          const halves = courses.length ? Number(courses.some((x) => toMin(x.start_time) < 720)) + Number(courses.some((x) => toMin(x.start_time) >= 720)) : 2;
          if (done.length < halves) missing.push({ class_id: c.id, name: c.name, done: done.length, total: halves });
        }
      }
    }
    res.json({ from, to, group, rate: rate(total), rolls: total.rolls, ...justif, absences: days.size, delays: delays.size,
      series: [...series.values()].sort((a, b) => a.key.localeCompare(b.key)).map((x) => ({ ...x, rate: rate(x) })),
      classes: top(classes), students: top(students), alerts: alertList, threshold: cfg.threshold, window_days: cfg.window_days,
      day, day_working: working(day), missing });
  });

  /* ---------- justificatifs (accès restreint) ---------- */
  api.get('/attendance/documents/:docId', (req, res) => {
    if (!guardDocs(req, res)) return;
    const d = db.prepare('SELECT * FROM attendance_documents WHERE id=?').get(Number(req.params.docId));
    if (!d) return err(res, 404, 'Introuvable');
    audit(req.user, 'download', 'attendance_documents', d.id);
    res.setHeader('Content-Type', d.mime);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(d.name)}`);
    res.end(Buffer.from(d.data));
  });
  api.delete('/attendance/documents/:docId', (req, res) => {
    if (!guardDocs(req, res)) return;
    const d = db.prepare('SELECT id, student_id, date, period, name FROM attendance_documents WHERE id=?').get(Number(req.params.docId));
    if (!d) return err(res, 404, 'Introuvable');
    db.prepare('DELETE FROM attendance_documents WHERE id=?').run(d.id);
    audit(req.user, 'delete', 'attendance_documents', d.id, { name: d.name, student_id: d.student_id, date: d.date });
    res.json({ ok: true });
  });
  const raw = express.raw({ type: Object.keys(MIMES), limit: '4mb' });
  const upload = (req, res, next) => raw(req, res, (e) => (e ? err(res, 413, 'Fichier trop volumineux (4 Mo maximum)') : next()));
  api.post('/attendance/:id/documents', upload, (req, res) => {
    if (!guardDocs(req, res)) return;
    const a = db.prepare('SELECT * FROM attendance WHERE id=?').get(Number(req.params.id));
    if (!a) return err(res, 404, 'Introuvable');
    const mime = String(req.headers['content-type'] || '').split(';')[0];
    if (!MIMES[mime] || !Buffer.isBuffer(req.body) || !MIMES[mime].every((b, i) => req.body[i] === b)) return err(res, 400, 'Fichier PDF, PNG ou JPEG requis');
    if (db.prepare('SELECT COUNT(*) n FROM attendance_documents WHERE student_id=? AND date=? AND period=?').get(a.student_id, a.date, a.period).n >= 5) return err(res, 409, 'Cinq documents maximum par absence');
    const name = String(req.query.name || 'justificatif').replace(/[\\/\r\n"]/g, '_').slice(0, 120);
    const id = Number(db.prepare('INSERT INTO attendance_documents(student_id,date,period,name,mime,size,medical,data,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(a.student_id, a.date, a.period, name, mime, req.body.length, req.query.medical === '1' ? 1 : 0, req.body, req.user.id).lastInsertRowid);
    audit(req.user, 'create', 'attendance_documents', id, { attendance_id: a.id, name });
    res.status(201).json({ id });
  });

  /* ---------- une ligne : consultation et modification ---------- */
  const find = (id) => db.prepare(`SELECT a.*, s.first_name, s.last_name, COALESCE(a.class_id,s.class_id) AS class_id FROM attendance a JOIN students s ON s.id=a.student_id WHERE a.id=?`).get(Number(id));

  api.get('/attendance/:id', (req, res) => {
    if (!guard(req, res)) return;
    const row = find(req.params.id);
    if (!row) return err(res, 404, 'Introuvable');
    if (!ownsClass(req.user, row.class_id)) return err(res, 403, 'Cette classe ne vous est pas affectée');
    const log = db.prepare(`SELECT l.at, l.action, l.detail, u.name AS user FROM audit_log l LEFT JOIN users u ON u.id=l.user_id
      WHERE l.entity='attendance' AND CASE WHEN json_valid(l.detail) THEN json_extract(l.detail,'$.k') END=? ORDER BY l.id DESC LIMIT 50`).all(`${row.student_id}:${row.date}:${row.period}`)
      .map(({ detail, ...x }) => ({ ...x, ...JSON.parse(detail) }));
    const documents = privileged(req.user)
      ? db.prepare('SELECT d.id, d.name, d.size, d.medical, d.uploaded_at, u.name AS uploaded_by FROM attendance_documents d LEFT JOIN users u ON u.id=d.uploaded_by WHERE d.student_id=? AND d.date=? AND d.period=? ORDER BY d.id').all(row.student_id, row.date, row.period)
      : [];
    res.json({ history: log, documents });
  });

  api.put('/attendance/:id', (req, res) => {
    if (!guard(req, res)) return;
    const row = find(req.params.id);
    if (!row) return err(res, 404, 'Introuvable');
    const refusal = denied(req.user, row.class_id, row.date, row.period, rollOf(row.class_id, row.date, row.period));
    if (refusal) return err(res, 403, refusal);
    const b = req.body || {};
    if (b.justification !== undefined && !JUSTIF.includes(b.justification)) return err(res, 400, 'Justification invalide');
    if (b.kind !== undefined && !['absence', 'retard'].includes(b.kind)) return err(res, 400, 'Statut invalide');
    const kind = b.kind ?? row.kind;
    const justification = b.justification ?? (b.justified === undefined ? justOf(row) : b.justified ? 'justifiee' : 'non_justifiee');
    const minutes = kind === 'retard' ? Math.min(Math.max(Math.floor(Number(b.minutes ?? row.minutes)) || 0, 0), 600) : null;
    const reason = b.reason === undefined ? row.reason : String(b.reason || '').trim().slice(0, 200) || null;
    tx(() => {
      db.prepare('UPDATE attendance SET kind=?, minutes=?, justified=?, justification=?, reason=? WHERE id=?').run(kind, minutes, justification === 'justifiee' ? 1 : 0, justification, reason, row.id);
      if (kind !== row.kind) {
        db.prepare(`UPDATE attendance_rolls SET absent=MAX(0, MIN(expected, absent + ?)) WHERE class_id=? AND date=? AND period=?`).run(kind === 'absence' ? 1 : -1, row.class_id, row.date, row.period);
      }
      history(req.user, 'update', row.id, row.student_id, row.date, row.period, snapshot(row), { kind, minutes, justification, reason });
    });
    res.json({ ok: true });
  });
}
