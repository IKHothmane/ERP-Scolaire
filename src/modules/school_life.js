import crypto from 'node:crypto';
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds, visibleClassIds } from '../auth.js';
import { err, today, coerce, T, I, R, D, B, E, dbMsg, inList } from '../core.js';

const MANAGE = ['admin', 'directeur', 'secretaire'];
const TEACHING = ['admin', 'directeur', 'enseignant'];

export const INCIDENT_KINDS = ['retard_repete', 'comportement', 'violence', 'triche', 'degradation', 'absence_injustifiee', 'telephone', 'autre'];

export function registerSchoolLife(api) {
  /* ---------------- Discipline ---------------- */
  api.get('/incidents', (req, res) => {
    if (!can(req.user, 'incidents', 'read')) return err(res, 403, 'Accès refusé');
    const ids = visibleStudentIds(req.user);
    const where = [], params = [];
    if (ids) { where.push(`i.student_id IN (${inList(ids)})`); params.push(...ids); }
    if (req.query.student_id) { where.push('i.student_id=?'); params.push(Number(req.query.student_id)); }
    if (req.query.status) { where.push('i.status=?'); params.push(String(req.query.status)); }
    res.json(db.prepare(`SELECT i.*, s.first_name, s.last_name, c.name AS class_name FROM incidents i JOIN students s ON s.id=i.student_id LEFT JOIN classes c ON c.id=s.class_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY i.date DESC, i.id DESC LIMIT 500`).all(...params));
  });
  api.post('/incidents', (req, res) => {
    if (!can(req.user, 'incidents', 'write')) return err(res, 403, 'Accès refusé');
    try {
      const b = req.body || {};
      const sid = coerce(I(true), b.student_id, 'student_id');
      const ids = visibleStudentIds(req.user);
      if (ids && !ids.includes(sid)) return err(res, 403, 'Élève hors de vos classes');
      const r = db.prepare('INSERT INTO incidents(student_id,date,kind,severity,description,sanction,reported_by) VALUES (?,?,?,?,?,?,?)')
        .run(sid, coerce(D(), b.date, 'date') || today(), coerce(E(INCIDENT_KINDS, true), b.kind, 'kind'), Number(b.severity) || 1,
          b.description ? String(b.description).slice(0, 1000) : null, b.sanction ? String(b.sanction).slice(0, 300) : null, req.user.id);
      audit(req.user, 'create', 'incidents', Number(r.lastInsertRowid));
      res.status(201).json({ id: Number(r.lastInsertRowid) });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.put('/incidents/:id', (req, res) => {
    if (!can(req.user, 'incidents', 'write') || req.user.role === 'enseignant') return err(res, 403, 'Accès refusé');
    const b = req.body || {};
    db.prepare('UPDATE incidents SET sanction=COALESCE(?,sanction), status=COALESCE(?,status), parent_notified=COALESCE(?,parent_notified) WHERE id=?')
      .run(b.sanction ?? null, ['ouvert', 'traite'].includes(b.status) ? b.status : null, b.parent_notified == null ? null : (b.parent_notified ? 1 : 0), Number(req.params.id));
    res.json({ ok: true });
  });
  api.delete('/incidents/:id', (req, res) => {
    if (!['admin', 'directeur'].includes(req.user.role)) return err(res, 403, 'Accès refusé');
    db.prepare('DELETE FROM incidents WHERE id=?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  /* ---------------- E-learning ---------------- */
  const classScope = (user) => visibleClassIds(user);
  const courseAllowed = (user, course) => { const c = classScope(user); return c === null || c.includes(course.class_id); };
  const canTeach = (user, course) => ['admin', 'directeur'].includes(user.role) || (user.role === 'enseignant' && course.teacher_id === user.ref_id);

  api.get('/courses', (req, res) => {
    const c = classScope(req.user);
    const where = ['1=1'], params = [];
    if (c) { where.push(`co.class_id IN (${inList(c)})`); params.push(...c); }
    if (['parent', 'eleve'].includes(req.user.role)) where.push('co.published=1');
    if (req.query.class_id) { where.push('co.class_id=?'); params.push(Number(req.query.class_id)); }
    res.json(db.prepare(`SELECT co.*, cl.name AS class_name, s.name AS subject, t.first_name || ' ' || t.last_name AS teacher,
      (SELECT COUNT(*) FROM lessons WHERE course_id=co.id) AS lessons, (SELECT COUNT(*) FROM quizzes WHERE course_id=co.id) AS quizzes,
      (SELECT COUNT(*) FROM homework WHERE course_id=co.id) AS homework
      FROM courses co JOIN classes cl ON cl.id=co.class_id JOIN subjects s ON s.id=co.subject_id LEFT JOIN teachers t ON t.id=co.teacher_id
      WHERE ${where.join(' AND ')} ORDER BY cl.name, s.name`).all(...params));
  });
  api.post('/courses', (req, res) => {
    if (!can(req.user, 'courses', 'write')) return err(res, 403, 'Accès refusé');
    try {
      const b = req.body || {};
      const class_id = coerce(I(true), b.class_id, 'class_id'), subject_id = coerce(I(true), b.subject_id, 'subject_id');
      let teacher_id = b.teacher_id ? Number(b.teacher_id) : null;
      if (req.user.role === 'enseignant') {
        teacher_id = req.user.ref_id;
        if (!db.prepare('SELECT 1 FROM class_subjects WHERE class_id=? AND subject_id=? AND teacher_id=?').get(class_id, subject_id, teacher_id)) return err(res, 403, 'Matière non affectée à cet enseignant');
      }
      const r = db.prepare('INSERT INTO courses(class_id,subject_id,teacher_id,title,description,published) VALUES (?,?,?,?,?,?)')
        .run(class_id, subject_id, teacher_id, coerce(T(true), b.title, 'title'), b.description ? String(b.description).slice(0, 2000) : null, b.published === false ? 0 : 1);
      res.status(201).json({ id: Number(r.lastInsertRowid) });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/courses/:id', (req, res) => {
    const c = db.prepare('SELECT * FROM courses WHERE id=?').get(Number(req.params.id));
    if (!c || !can(req.user, 'courses', 'write') || !canTeach(req.user, c)) return err(res, 403, 'Accès refusé');
    db.prepare('DELETE FROM courses WHERE id=?').run(c.id);
    res.json({ ok: true });
  });

  api.get('/courses/:id', (req, res) => {
    const c = db.prepare(`SELECT co.*, cl.name AS class_name, s.name AS subject FROM courses co JOIN classes cl ON cl.id=co.class_id JOIN subjects s ON s.id=co.subject_id WHERE co.id=?`).get(Number(req.params.id));
    if (!c || !courseAllowed(req.user, c) || (!c.published && !canTeach(req.user, c) && req.user.role !== 'secretaire')) return err(res, 404, 'Introuvable');
    const sids = ['parent', 'eleve'].includes(req.user.role) ? visibleStudentIds(req.user) : null;
    c.lessons = db.prepare('SELECT * FROM lessons WHERE course_id=? ORDER BY position, id').all(c.id);
    c.quizzes = db.prepare('SELECT q.*, (SELECT COUNT(*) FROM quiz_questions WHERE quiz_id=q.id) AS questions FROM quizzes q WHERE course_id=? ' + (sids ? 'AND published=1 ' : '') + 'ORDER BY id').all(c.id);
    for (const q of c.quizzes) {
      const a = db.prepare(`SELECT MAX(score*100.0/max_score) AS best, COUNT(*) AS n FROM quiz_attempts WHERE quiz_id=? ${sids ? `AND student_id IN (${inList(sids)})` : ''}`).get(q.id, ...(sids || []));
      q.best_percent = a.best == null ? null : Math.round(a.best * 10) / 10; q.attempts = a.n;
    }
    c.homework = db.prepare('SELECT * FROM homework WHERE course_id=? ORDER BY due_date DESC').all(c.id);
    for (const h of c.homework) {
      if (sids) h.mine = db.prepare(`SELECT * FROM homework_submissions WHERE homework_id=? AND student_id IN (${inList(sids)})`).all(h.id, ...sids);
      else h.submissions = db.prepare('SELECT COUNT(*) c FROM homework_submissions WHERE homework_id=?').get(h.id).c;
    }
    c.can_edit = canTeach(req.user, c);
    res.json(c);
  });

  const ownCourse = (req, res, courseId) => {
    const c = db.prepare('SELECT * FROM courses WHERE id=?').get(Number(courseId));
    if (!c || !can(req.user, 'courses', 'write') || !canTeach(req.user, c)) { err(res, 403, 'Accès refusé'); return null; }
    return c;
  };
  const urlOk = (u) => !u || /^https:\/\/[^\s]+$/i.test(u);

  api.post('/courses/:id/lessons', (req, res) => {
    const c = ownCourse(req, res, req.params.id); if (!c) return;
    try {
      const b = req.body || {};
      if (!urlOk(b.video_url)) throw new Error('Lien vidéo : https:// uniquement');
      const pos = db.prepare('SELECT COALESCE(MAX(position),0)+1 p FROM lessons WHERE course_id=?').get(c.id).p;
      const r = db.prepare('INSERT INTO lessons(course_id,position,title,content,video_url) VALUES (?,?,?,?,?)')
        .run(c.id, pos, coerce(T(true), b.title, 'title'), b.content ? String(b.content).slice(0, 20000) : null, b.video_url || null);
      res.status(201).json({ id: Number(r.lastInsertRowid) });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/lessons/:id', (req, res) => {
    const l = db.prepare('SELECT course_id FROM lessons WHERE id=?').get(Number(req.params.id));
    if (!l || !ownCourse(req, res, l.course_id)) return;
    db.prepare('DELETE FROM lessons WHERE id=?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  api.post('/courses/:id/quizzes', (req, res) => {
    const c = ownCourse(req, res, req.params.id); if (!c) return;
    try {
      const b = req.body || {};
      const qs = Array.isArray(b.questions) ? b.questions : [];
      if (!qs.length) throw new Error('Au moins une question');
      const id = tx(() => {
        const r = db.prepare('INSERT INTO quizzes(course_id,title,pass_percent,published) VALUES (?,?,?,1)').run(c.id, coerce(T(true), b.title, 'title'), Number(b.pass_percent) || 50);
        const qid = Number(r.lastInsertRowid);
        qs.forEach((q, i) => {
          const opts = Array.isArray(q.options) ? q.options.map((o) => String(o).slice(0, 200)).filter(Boolean) : [];
          const correct = Number(q.correct);
          if (!q.text || opts.length < 2 || !Number.isInteger(correct) || correct < 0 || correct >= opts.length) throw new Error(`Question ${i + 1} invalide (2 réponses minimum, bonne réponse valide)`);
          db.prepare('INSERT INTO quiz_questions(quiz_id,position,text,options,correct,points) VALUES (?,?,?,?,?,?)').run(qid, i + 1, String(q.text).slice(0, 500), JSON.stringify(opts), correct, Number(q.points) > 0 ? Number(q.points) : 1);
        });
        return qid;
      });
      res.status(201).json({ id });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/quizzes/:id', (req, res) => {
    const q = db.prepare('SELECT course_id FROM quizzes WHERE id=?').get(Number(req.params.id));
    if (!q || !ownCourse(req, res, q.course_id)) return;
    db.prepare('DELETE FROM quizzes WHERE id=?').run(Number(req.params.id));
    res.json({ ok: true });
  });
  /** Questions SANS la bonne réponse pour les élèves. */
  api.get('/quizzes/:id', (req, res) => {
    const q = db.prepare('SELECT q.*, c.class_id, c.teacher_id, c.published AS cpub FROM quizzes q JOIN courses c ON c.id=q.course_id WHERE q.id=?').get(Number(req.params.id));
    if (!q || !courseAllowed(req.user, q)) return err(res, 404, 'Introuvable');
    const teacher = canTeach(req.user, q);
    if (!teacher && (!q.published || !q.cpub)) return err(res, 404, 'Introuvable');
    q.questions = db.prepare('SELECT id, position, text, options, points' + (teacher ? ', correct' : '') + ' FROM quiz_questions WHERE quiz_id=? ORDER BY position').all(q.id).map((x) => ({ ...x, options: JSON.parse(x.options) }));
    res.json(q);
  });
  api.post('/quizzes/:id/attempt', (req, res) => {
    if (req.user.role !== 'eleve') return err(res, 403, 'Réservé aux élèves');
    const q = db.prepare('SELECT q.*, c.class_id FROM quizzes q JOIN courses c ON c.id=q.course_id WHERE q.id=? AND q.published=1 AND c.published=1').get(Number(req.params.id));
    if (!q || !courseAllowed(req.user, q)) return err(res, 404, 'Introuvable');
    const answers = req.body?.answers || {};
    const qs = db.prepare('SELECT * FROM quiz_questions WHERE quiz_id=?').all(q.id);
    let score = 0, max = 0; const detail = [];
    for (const x of qs) { max += x.points; const ok = Number(answers[x.id]) === x.correct; if (ok) score += x.points; detail.push({ question_id: x.id, correct: ok, right: x.correct }); }
    db.prepare('INSERT INTO quiz_attempts(quiz_id,student_id,score,max_score) VALUES (?,?,?,?)').run(q.id, req.user.ref_id, score, max);
    const percent = max ? Math.round((score / max) * 1000) / 10 : 0;
    res.json({ score, max, percent, passed: percent >= q.pass_percent, detail });
  });
  api.get('/quizzes/:id/results', (req, res) => {
    const q = db.prepare('SELECT q.*, c.teacher_id, c.class_id FROM quizzes q JOIN courses c ON c.id=q.course_id WHERE q.id=?').get(Number(req.params.id));
    if (!q || !canTeach(req.user, q)) return err(res, 403, 'Accès refusé');
    res.json(db.prepare(`SELECT s.first_name, s.last_name, MAX(a.score*100.0/a.max_score) AS best, COUNT(*) AS attempts FROM quiz_attempts a JOIN students s ON s.id=a.student_id WHERE a.quiz_id=? GROUP BY s.id ORDER BY s.last_name`).all(q.id));
  });

  api.post('/courses/:id/homework', (req, res) => {
    const c = ownCourse(req, res, req.params.id); if (!c) return;
    try {
      const b = req.body || {};
      const r = db.prepare('INSERT INTO homework(course_id,title,instructions,due_date) VALUES (?,?,?,?)').run(c.id, coerce(T(true), b.title, 'title'), b.instructions ? String(b.instructions).slice(0, 5000) : null, coerce(D(), b.due_date, 'due_date'));
      res.status(201).json({ id: Number(r.lastInsertRowid) });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.post('/homework/:id/submit', (req, res) => {
    if (req.user.role !== 'eleve') return err(res, 403, 'Réservé aux élèves');
    const h = db.prepare('SELECT h.*, c.class_id FROM homework h JOIN courses c ON c.id=h.course_id WHERE h.id=?').get(Number(req.params.id));
    if (!h || !courseAllowed(req.user, h)) return err(res, 404, 'Introuvable');
    const content = String(req.body?.content || '').trim();
    if (!content || content.length > 20000) return err(res, 400, 'Réponse vide ou trop longue');
    if (h.due_date && h.due_date < today()) return err(res, 400, 'Date limite dépassée');
    db.prepare(`INSERT INTO homework_submissions(homework_id,student_id,content,submitted_on) VALUES (?,?,?,?)
      ON CONFLICT(homework_id,student_id) DO UPDATE SET content=excluded.content, submitted_on=excluded.submitted_on, grade=NULL, feedback=NULL`).run(h.id, req.user.ref_id, content, today());
    res.json({ ok: true });
  });
  api.get('/homework/:id/submissions', (req, res) => {
    const h = db.prepare('SELECT h.*, c.teacher_id, c.class_id FROM homework h JOIN courses c ON c.id=h.course_id WHERE h.id=?').get(Number(req.params.id));
    if (!h || !canTeach(req.user, h)) return err(res, 403, 'Accès refusé');
    res.json(db.prepare(`SELECT s.id AS student_id, s.first_name, s.last_name, hs.id, hs.content, hs.submitted_on, hs.grade, hs.feedback FROM students s
      LEFT JOIN homework_submissions hs ON hs.student_id=s.id AND hs.homework_id=? WHERE s.class_id=? AND s.status='inscrit' ORDER BY s.last_name`).all(h.id, h.class_id));
  });
  api.put('/submissions/:id/grade', (req, res) => {
    const s = db.prepare('SELECT hs.id, c.teacher_id FROM homework_submissions hs JOIN homework h ON h.id=hs.homework_id JOIN courses c ON c.id=h.course_id WHERE hs.id=?').get(Number(req.params.id));
    if (!s || !canTeach(req.user, s)) return err(res, 403, 'Accès refusé');
    const g = req.body?.grade === '' || req.body?.grade == null ? null : Number(req.body.grade);
    if (g != null && (!Number.isFinite(g) || g < 0 || g > 20)) return err(res, 400, 'Note entre 0 et 20');
    db.prepare('UPDATE homework_submissions SET grade=?, feedback=? WHERE id=?').run(g, req.body?.feedback ? String(req.body.feedback).slice(0, 500) : null, s.id);
    res.json({ ok: true });
  });

  /* ---------------- Visioconférence ---------------- */
  const PROVIDERS = ['jitsi', 'zoom', 'meet', 'teams', 'autre'];
  const MEET_HOSTS = { zoom: /(^|\.)zoom\.us$/i, meet: /^meet\.google\.com$/i, teams: /(^|\.)(teams\.microsoft\.com|teams\.live\.com)$/i };
  api.get('/meetings', (req, res) => {
    const c = classScope(req.user);
    const where = ['1=1'], params = [];
    if (c) { where.push(`(m.class_id IS NULL OR m.class_id IN (${inList(c)}))`); params.push(...c); }
    if (req.query.upcoming) { where.push('datetime(m.starts_at, \'+\' || m.duration_min || \' minutes\') >= datetime(\'now\', \'localtime\')'); }
    res.json(db.prepare(`SELECT m.*, c.name AS class_name FROM meetings m LEFT JOIN classes c ON c.id=m.class_id WHERE ${where.join(' AND ')} ORDER BY m.starts_at LIMIT 200`).all(...params));
  });
  api.post('/meetings', (req, res) => {
    if (!can(req.user, 'meetings', 'write')) return err(res, 403, 'Accès refusé');
    try {
      const b = req.body || {};
      const provider = coerce(E(PROVIDERS, true), b.provider || 'jitsi', 'provider');
      let url = String(b.url || '').trim();
      if (provider === 'jitsi' && !url) url = `https://meet.jit.si/ErpScolaire-${crypto.randomBytes(9).toString('base64url')}`;
      let host;
      try { const u = new URL(url); if (u.protocol !== 'https:') throw new Error(); host = u.hostname; } catch { throw new Error('Lien invalide : une URL https:// est requise'); }
      if (MEET_HOSTS[provider] && !MEET_HOSTS[provider].test(host)) throw new Error(`Le lien ne correspond pas au service ${provider}`);
      if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}$/.test(String(b.starts_at || ''))) throw new Error('Date et heure invalides');
      const r = db.prepare('INSERT INTO meetings(title,kind,provider,url,starts_at,duration_min,class_id,host_name,notes,created_by) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .run(coerce(T(true), b.title, 'title'), coerce(E(['cours', 'reunion_parents', 'conseil', 'autre'], true), b.kind || 'cours', 'kind'), provider, url, String(b.starts_at).replace(' ', 'T'),
          Number(b.duration_min) || 45, b.class_id ? Number(b.class_id) : null, req.user.name, b.notes ? String(b.notes).slice(0, 500) : null, req.user.id);
      res.status(201).json({ id: Number(r.lastInsertRowid), url });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/meetings/:id', (req, res) => {
    if (!can(req.user, 'meetings', 'write')) return err(res, 403, 'Accès refusé');
    const m = db.prepare('SELECT created_by FROM meetings WHERE id=?').get(Number(req.params.id));
    if (!m) return err(res, 404, 'Introuvable');
    if (req.user.role === 'enseignant' && m.created_by !== req.user.id) return err(res, 403, 'Accès refusé');
    db.prepare('DELETE FROM meetings WHERE id=?').run(Number(req.params.id));
    res.json({ ok: true });
  });
  void R; void B; void MANAGE; void TEACHING;
}
