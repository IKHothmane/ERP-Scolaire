/* E-learning : cours, leçons, devoirs, quiz. Les droits sont toujours vérifiés ici ; l'historique des élèves n'est jamais effacé. */
import express from 'express';
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds, visibleClassIds } from '../auth.js';
import { err, today, coerce, T, I, D, dbMsg, inList, sendErr, HttpError } from '../core.js';

const STATUSES = ['brouillon', 'publie', 'archive'];
const TYPES = ['qcm', 'vf', 'ouverte'];
const ZIP = [0x50, 0x4b];
const MIMES = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/jpeg': [0xff, 0xd8, 0xff],
  'application/zip': ZIP, 'application/x-zip-compressed': ZIP,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ZIP,
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ZIP,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ZIP,
};

const isFamily = (u) => ['parent', 'eleve'].includes(u.role);
const direction = (u) => ['admin', 'directeur'].includes(u.role);
const text = (v, max) => (v ? String(v).slice(0, max) : null);
const one = (sql, ...p) => db.prepare(sql).get(...p);
const all = (sql, ...p) => db.prepare(sql).all(...p);
const run = (sql, ...p) => db.prepare(sql).run(...p);
const newId = (sql, ...p) => Number(run(sql, ...p).lastInsertRowid);
const round1 = (n) => Math.round(n * 10) / 10;
const urlOk = (u) => !u || /^https:\/\/[^\s]+$/i.test(u);

const assigned = (classId, subjectId, teacherId) => !!one('SELECT 1 FROM class_subjects WHERE class_id=? AND subject_id=? AND teacher_id=?', classId, subjectId, teacherId);
/** Direction, ou enseignant titulaire du cours toujours affecté à cette classe et cette matière. */
const canTeach = (user, c) => direction(user)
  || (user.role === 'enseignant' && c.teacher_id === user.ref_id && assigned(c.class_id, c.subject_id, c.teacher_id));
const inScope = (user, c) => { const ids = visibleClassIds(user); return ids === null || ids.includes(c.class_id); };
/** Lecture : les brouillons et archives restent réservés à l'équipe qui gère le cours. */
const canRead = (user, c) => inScope(user, c) && (c.published === 1 || canTeach(user, c) || user.role === 'secretaire');
const course = (id) => one('SELECT * FROM courses WHERE id=?', Number(id));
const roster = (classId) => all("SELECT id, first_name, last_name FROM students WHERE class_id=? AND status='inscrit' ORDER BY last_name, first_name", classId);
const filesOf = (courseId, kind, refId, studentId) => all(`SELECT id, name, mime, size, student_id FROM course_files WHERE course_id=? AND kind=? AND ref_id=?${studentId ? ' AND student_id=?' : ''} ORDER BY id`,
  ...[courseId, kind, refId, ...(studentId ? [studentId] : [])]);

function progress(courseId, studentId) {
  const r = one(`SELECT
    (SELECT COUNT(*) FROM lessons WHERE course_id=:c) + (SELECT COUNT(*) FROM quizzes WHERE course_id=:c AND published=1)
      + (SELECT COUNT(*) FROM homework WHERE course_id=:c AND published=1) AS total,
    (SELECT COUNT(*) FROM lesson_views v JOIN lessons l ON l.id=v.lesson_id WHERE l.course_id=:c AND v.student_id=:s)
      + (SELECT COUNT(DISTINCT q.id) FROM quiz_attempts a JOIN quizzes q ON q.id=a.quiz_id WHERE q.course_id=:c AND q.published=1 AND a.student_id=:s)
      + (SELECT COUNT(*) FROM homework_submissions x JOIN homework h ON h.id=x.homework_id WHERE h.course_id=:c AND h.published=1 AND x.student_id=:s) AS done`,
  { c: courseId, s: studentId });
  return r.total ? Math.min(100, Math.round((r.done * 100) / r.total)) : 0;
}

/** Notes du cours ramenées sur 20 ; une note absente ou en attente de correction ne vaut jamais zéro. */
function results(c, onlyIds) {
  const homework = all('SELECT id, title FROM homework WHERE course_id=? AND published=1 ORDER BY id', c.id);
  const quizzes = all('SELECT id, title FROM quizzes WHERE course_id=? AND published=1 ORDER BY id', c.id);
  const rows = roster(c.class_id).filter((s) => !onlyIds || onlyIds.includes(s.id)).map((s) => {
    const hw = homework.map((h) => one('SELECT grade FROM homework_submissions WHERE homework_id=? AND student_id=?', h.id, s.id)?.grade ?? null);
    const qz = quizzes.map((q) => {
      const b = one('SELECT MAX(score*20.0/max_score) AS best FROM quiz_attempts WHERE quiz_id=? AND student_id=? AND pending=0 AND max_score>0', q.id, s.id).best;
      return b == null ? null : round1(b);
    });
    const notes = [...hw, ...qz].filter((n) => n != null);
    return { ...s, homework: hw, quizzes: qz, average: notes.length ? round1(notes.reduce((a, b) => a + b, 0) / notes.length) : null, progress: progress(c.id, s.id) };
  });
  return { homework, quizzes, students: rows };
}

export function registerElearning(api) {
  const own = (req, courseId) => {
    const c = course(courseId);
    if (!c || !can(req.user, 'courses', 'write') || !canTeach(req.user, c)) throw new HttpError(403, 'Accès refusé');
    return c;
  };
  const editable = (req, courseId) => {
    const c = own(req, courseId);
    if (c.status === 'archive') throw new HttpError(409, 'Cours archivé : restaurez-le avant de le modifier');
    return c;
  };
  const wrap = (fn) => (req, res) => {
    try { fn(req, res); } catch (e) { if (e instanceof HttpError) sendErr(res, e); else err(res, 400, dbMsg(e)); }
  };

  /* ---------- cours ---------- */
  const courseFields = (user, b) => {
    const class_id = coerce(I(true), b.class_id, 'class_id'), subject_id = coerce(I(true), b.subject_id, 'subject_id');
    let teacher_id = b.teacher_id ? Number(b.teacher_id) : null;
    if (user.role === 'enseignant') {
      teacher_id = user.ref_id;
      if (!assigned(class_id, subject_id, teacher_id)) throw new HttpError(403, 'Matière non affectée à cet enseignant');
    }
    const year_id = b.year_id ? Number(b.year_id) : one('SELECT year_id FROM classes WHERE id=?', class_id)?.year_id ?? null;
    return { class_id, subject_id, teacher_id, year_id, title: coerce(T(true), b.title, 'title'), description: text(b.description, 2000) };
  };

  api.get('/courses', (req, res) => {
    const ids = visibleClassIds(req.user);
    const where = ['1=1'], params = [];
    if (ids) { where.push(`co.class_id IN (${inList(ids)})`); params.push(...ids); }
    if (isFamily(req.user)) where.push('co.published=1');
    if (req.query.class_id) { where.push('co.class_id=?'); params.push(Number(req.query.class_id)); }
    const rows = all(`SELECT co.*, cl.name AS class_name, s.name AS subject, t.first_name || ' ' || t.last_name AS teacher, y.label AS year,
      (SELECT COUNT(*) FROM lessons WHERE course_id=co.id) AS lessons, (SELECT COUNT(*) FROM quizzes WHERE course_id=co.id) AS quizzes,
      (SELECT COUNT(*) FROM homework WHERE course_id=co.id) AS homework,
      (SELECT COUNT(*) FROM homework_submissions x JOIN homework h ON h.id=x.homework_id WHERE h.course_id=co.id AND x.grade IS NULL) AS to_grade,
      (SELECT id FROM course_files WHERE course_id=co.id AND kind='cover' ORDER BY id DESC LIMIT 1) AS cover_id
      FROM courses co JOIN classes cl ON cl.id=co.class_id JOIN subjects s ON s.id=co.subject_id
      LEFT JOIN teachers t ON t.id=co.teacher_id LEFT JOIN years y ON y.id=co.year_id
      WHERE ${where.join(' AND ')} ORDER BY cl.name, s.name`, ...params).filter((c) => canRead(req.user, c));
    for (const c of rows) {
      c.can_edit = canTeach(req.user, c);
      if (!c.can_edit) c.to_grade = 0;
      if (req.user.role === 'eleve') c.progress = progress(c.id, req.user.ref_id);
    }
    res.json(rows);
  });

  api.post('/courses', wrap((req, res) => {
    if (!can(req.user, 'courses', 'write')) throw new HttpError(403, 'Accès refusé');
    const b = req.body || {};
    const d = courseFields(req.user, b);
    const status = STATUSES.includes(b.status) ? b.status : b.published === false ? 'brouillon' : 'publie';
    const id = newId('INSERT INTO courses(class_id,subject_id,teacher_id,year_id,title,description,status,published) VALUES (?,?,?,?,?,?,?,?)',
      d.class_id, d.subject_id, d.teacher_id, d.year_id, d.title, d.description, status, status === 'publie' ? 1 : 0);
    audit(req.user, 'create', 'courses', id, { title: d.title });
    res.status(201).json({ id });
  }));

  api.put('/courses/:id', wrap((req, res) => {
    const c = editable(req, req.params.id);
    const d = courseFields(req.user, { ...c, ...req.body });
    const moved = d.class_id !== c.class_id || d.subject_id !== c.subject_id;
    if (moved && one(`SELECT 1 FROM homework h JOIN homework_submissions x ON x.homework_id=h.id WHERE h.course_id=?
      UNION SELECT 1 FROM quizzes q JOIN quiz_attempts a ON a.quiz_id=q.id WHERE q.course_id=?`, c.id, c.id)) throw new HttpError(409, 'Classe et matière verrouillées : des élèves ont déjà travaillé sur ce cours');
    run('UPDATE courses SET class_id=?,subject_id=?,teacher_id=?,year_id=?,title=?,description=? WHERE id=?',
      d.class_id, d.subject_id, d.teacher_id, d.year_id, d.title, d.description, c.id);
    audit(req.user, 'update', 'courses', c.id, { title: d.title });
    res.json({ ok: true });
  }));

  api.post('/courses/:id/status', wrap((req, res) => {
    const c = own(req, req.params.id);
    const status = String(req.body?.status);
    if (!STATUSES.includes(status)) throw new Error('Statut invalide');
    run('UPDATE courses SET status=?, published=? WHERE id=?', status, status === 'publie' ? 1 : 0, c.id);
    audit(req.user, status, 'courses', c.id, { from: c.status });
    res.json({ ok: true });
  }));

  api.post('/courses/:id/duplicate', wrap((req, res) => {
    const c = own(req, req.params.id);
    const id = tx(() => {
      const nid = newId(`INSERT INTO courses(class_id,subject_id,teacher_id,year_id,title,description,status,published)
        SELECT class_id,subject_id,teacher_id,year_id,substr(title || ' (copie)',1,200),description,'brouillon',0 FROM courses WHERE id=?`, c.id);
      const copyFiles = (kind, from, to) => run(`INSERT INTO course_files(course_id,kind,ref_id,name,mime,size,data,uploaded_by)
        SELECT ?,kind,?,name,mime,size,data,uploaded_by FROM course_files WHERE course_id=? AND kind=? AND ref_id=?`, nid, to, c.id, kind, from);
      copyFiles('cover', c.id, nid);
      for (const l of all('SELECT id FROM lessons WHERE course_id=?', c.id)) {
        copyFiles('lesson', l.id, newId('INSERT INTO lessons(course_id,position,chapter,title,content,video_url) SELECT ?,position,chapter,title,content,video_url FROM lessons WHERE id=?', nid, l.id));
      }
      for (const q of all('SELECT id FROM quizzes WHERE course_id=?', c.id)) {
        const qid = newId('INSERT INTO quizzes(course_id,title,pass_percent,duration_min,published) SELECT ?,title,pass_percent,duration_min,published FROM quizzes WHERE id=?', nid, q.id);
        run('INSERT INTO quiz_questions(quiz_id,position,type,text,options,correct,points) SELECT ?,position,type,text,options,correct,points FROM quiz_questions WHERE quiz_id=?', qid, q.id);
      }
      for (const h of all('SELECT id FROM homework WHERE course_id=?', c.id)) {
        copyFiles('homework', h.id, newId('INSERT INTO homework(course_id,title,instructions,allow_late,published) SELECT ?,title,instructions,allow_late,0 FROM homework WHERE id=?', nid, h.id));
      }
      return nid;
    });
    audit(req.user, 'duplicate', 'courses', id, { from: c.id });
    res.status(201).json({ id });
  }));

  api.delete('/courses/:id', wrap((req, res) => {
    const c = own(req, req.params.id);
    const worked = one(`SELECT 1 FROM homework h JOIN homework_submissions x ON x.homework_id=h.id WHERE h.course_id=?
      UNION SELECT 1 FROM quizzes q JOIN quiz_attempts a ON a.quiz_id=q.id WHERE q.course_id=?`, c.id, c.id);
    if (worked) run("UPDATE courses SET status='archive', published=0 WHERE id=?", c.id);
    else run('DELETE FROM courses WHERE id=?', c.id);
    audit(req.user, worked ? 'archive' : 'delete', 'courses', c.id, { title: c.title });
    res.json({ ok: true, archived: !!worked });
  }));

  api.get('/courses/:id', (req, res) => {
    const c = one(`SELECT co.*, cl.name AS class_name, s.name AS subject, t.first_name || ' ' || t.last_name AS teacher, y.label AS year
      FROM courses co JOIN classes cl ON cl.id=co.class_id JOIN subjects s ON s.id=co.subject_id
      LEFT JOIN teachers t ON t.id=co.teacher_id LEFT JOIN years y ON y.id=co.year_id WHERE co.id=?`, Number(req.params.id));
    if (!c || !canRead(req.user, c)) return err(res, 404, 'Introuvable');
    const sids = isFamily(req.user) ? visibleStudentIds(req.user) : null;
    const edit = canTeach(req.user, c);
    c.cover_id = filesOf(c.id, 'cover', c.id).at(-1)?.id ?? null;
    c.lessons = all('SELECT * FROM lessons WHERE course_id=? ORDER BY position, id', c.id);
    for (const l of c.lessons) {
      l.files = filesOf(c.id, 'lesson', l.id);
      if (req.user.role === 'eleve') l.viewed = !!one('SELECT 1 FROM lesson_views WHERE lesson_id=? AND student_id=?', l.id, req.user.ref_id);
    }
    c.quizzes = all(`SELECT q.*, (SELECT COUNT(*) FROM quiz_questions WHERE quiz_id=q.id) AS questions, (SELECT COALESCE(SUM(points),0) FROM quiz_questions WHERE quiz_id=q.id) AS points
      FROM quizzes q WHERE course_id=? ${edit ? '' : 'AND published=1'} ORDER BY id`, c.id);
    for (const q of c.quizzes) {
      const a = one(`SELECT MAX(CASE WHEN pending=0 THEN score*100.0/max_score END) AS best, COUNT(*) AS n, COALESCE(SUM(pending),0) AS pending FROM quiz_attempts WHERE quiz_id=? ${sids ? `AND student_id IN (${inList(sids)})` : ''}`, q.id, ...(sids || []));
      q.best_percent = a.best == null ? null : round1(a.best); q.attempts = a.n; q.pending = a.pending;
    }
    c.homework = all(`SELECT * FROM homework WHERE course_id=? ${edit ? '' : 'AND published=1'} ORDER BY due_date DESC, id DESC`, c.id);
    for (const h of c.homework) {
      h.files = filesOf(c.id, 'homework', h.id);
      if (sids) {
        h.mine = all(`SELECT * FROM homework_submissions WHERE homework_id=? AND student_id IN (${inList(sids)})`, h.id, ...sids);
        for (const m of h.mine) m.files = filesOf(c.id, 'submission', h.id, m.student_id);
      } else {
        const n = one('SELECT COUNT(*) c, COALESCE(SUM(grade IS NULL),0) g FROM homework_submissions WHERE homework_id=?', h.id);
        h.submissions = n.c; h.to_grade = n.g;
      }
    }
    c.students = roster(c.class_id).length;
    if (req.user.role === 'eleve') c.progress = progress(c.id, req.user.ref_id);
    c.can_edit = edit;
    res.json(c);
  });

  api.get('/courses/:id/results', (req, res) => {
    const c = course(req.params.id);
    if (!c || !canRead(req.user, c)) return err(res, 404, 'Introuvable');
    if (isFamily(req.user)) return res.json(results(c, visibleStudentIds(req.user)));
    if (!canTeach(req.user, c) && req.user.role !== 'secretaire') return err(res, 403, 'Accès refusé');
    res.json(results(c));
  });

  /* ---------- fichiers ---------- */
  const raw = express.raw({ type: Object.keys(MIMES), limit: '4mb' });
  const upload = (req, res, next) => raw(req, res, (e) => (e ? err(res, 413, 'Fichier trop volumineux (4 Mo maximum)') : next()));
  api.post('/courses/:id/files/:kind/:ref', upload, wrap((req, res) => {
    const { kind } = req.params, ref = Number(req.params.ref);
    let c, studentId = null;
    if (kind === 'submission') {
      if (req.user.role !== 'eleve') throw new HttpError(403, 'Réservé aux élèves');
      c = course(req.params.id);
      studentId = req.user.ref_id;
      const h = c && one('SELECT * FROM homework WHERE id=? AND course_id=? AND published=1', ref, c.id);
      if (!h || c.published !== 1 || !inScope(req.user, c)) throw new HttpError(404, 'Introuvable');
      const s = one('SELECT grade FROM homework_submissions WHERE homework_id=? AND student_id=?', ref, studentId);
      if (!s || s.grade != null) throw new HttpError(409, 'Dépôt impossible : devoir non remis ou déjà corrigé');
    } else {
      c = editable(req, req.params.id);
      const found = kind === 'cover' ? ref === c.id
        : kind === 'lesson' ? one('SELECT 1 FROM lessons WHERE id=? AND course_id=?', ref, c.id)
          : kind === 'homework' ? one('SELECT 1 FROM homework WHERE id=? AND course_id=?', ref, c.id) : false;
      if (!found) throw new HttpError(404, 'Introuvable');
    }
    const mime = String(req.headers['content-type'] || '').split(';')[0];
    if (!MIMES[mime] || (kind === 'cover' && !mime.startsWith('image/')) || !Buffer.isBuffer(req.body) || !MIMES[mime].every((b, i) => req.body[i] === b)) {
      throw new Error(kind === 'cover' ? 'Image PNG ou JPEG requise' : 'Fichier PDF, image, Office ou ZIP requis');
    }
    if (filesOf(c.id, kind, ref, studentId).length >= 10) throw new Error('10 fichiers maximum');
    const name = String(req.query.name || 'fichier').replace(/[\\/\r\n"]/g, '_').slice(0, 120);
    const id = newId('INSERT INTO course_files(course_id,kind,ref_id,student_id,name,mime,size,data,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)',
      c.id, kind, ref, studentId, name, mime, req.body.length, req.body, req.user.id);
    res.status(201).json({ id });
  }));

  api.get('/course-files/:id', (req, res) => {
    const f = one('SELECT * FROM course_files WHERE id=?', Number(req.params.id));
    const c = f && course(f.course_id);
    let ok = !!c && canRead(req.user, c);
    if (ok && !canTeach(req.user, c)) {
      if (f.kind === 'submission') ok = isFamily(req.user) && visibleStudentIds(req.user).includes(f.student_id);
      else if (f.kind === 'homework' && isFamily(req.user)) ok = !!one('SELECT 1 FROM homework WHERE id=? AND published=1', f.ref_id);
    }
    if (!ok) return err(res, 404, 'Introuvable');
    res.setHeader('Content-Type', f.mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `${f.kind === 'cover' ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`);
    res.end(Buffer.from(f.data));
  });

  /* ---------- leçons ---------- */
  const lessonFields = (b) => {
    if (!urlOk(b.video_url)) throw new Error('Lien vidéo : https:// uniquement');
    return [text(b.chapter, 120), coerce(T(true), b.title, 'title'), text(b.content, 20000), b.video_url || null];
  };
  api.post('/courses/:id/lessons', wrap((req, res) => {
    const c = editable(req, req.params.id);
    const f = lessonFields(req.body || {});
    const pos = one('SELECT COALESCE(MAX(position),0)+1 p FROM lessons WHERE course_id=?', c.id).p;
    res.status(201).json({ id: newId('INSERT INTO lessons(course_id,position,chapter,title,content,video_url) VALUES (?,?,?,?,?,?)', c.id, pos, ...f) });
  }));
  api.put('/lessons/:id', wrap((req, res) => {
    const l = one('SELECT * FROM lessons WHERE id=?', Number(req.params.id));
    if (!l) throw new HttpError(404, 'Introuvable');
    editable(req, l.course_id);
    run('UPDATE lessons SET chapter=?,title=?,content=?,video_url=? WHERE id=?', ...lessonFields({ ...l, ...req.body }), l.id);
    res.json({ ok: true });
  }));
  api.delete('/lessons/:id', wrap((req, res) => {
    const l = one('SELECT * FROM lessons WHERE id=?', Number(req.params.id));
    if (!l) throw new HttpError(404, 'Introuvable');
    editable(req, l.course_id);
    tx(() => { run("DELETE FROM course_files WHERE kind='lesson' AND ref_id=?", l.id); run('DELETE FROM lessons WHERE id=?', l.id); });
    audit(req.user, 'delete', 'lessons', l.id, { title: l.title });
    res.json({ ok: true });
  }));
  api.post('/lessons/:id/view', (req, res) => {
    const l = one('SELECT course_id FROM lessons WHERE id=?', Number(req.params.id));
    const c = l && course(l.course_id);
    if (req.user.role !== 'eleve' || !c || c.published !== 1 || !inScope(req.user, c)) return err(res, 404, 'Introuvable');
    run('INSERT OR IGNORE INTO lesson_views(lesson_id,student_id) VALUES (?,?)', Number(req.params.id), req.user.ref_id);
    res.json({ ok: true });
  });

  /* ---------- quiz ---------- */
  api.post('/courses/:id/quizzes', wrap((req, res) => {
    const c = editable(req, req.params.id);
    const b = req.body || {};
    const qs = Array.isArray(b.questions) ? b.questions : [];
    if (!qs.length) throw new Error('Au moins une question');
    const duration = Number(b.duration_min) > 0 ? Math.min(600, Math.round(Number(b.duration_min))) : null;
    const id = tx(() => {
      const qid = newId('INSERT INTO quizzes(course_id,title,pass_percent,duration_min,published) VALUES (?,?,?,?,?)',
        c.id, coerce(T(true), b.title, 'title'), Number(b.pass_percent) || 50, duration, b.published === false ? 0 : 1);
      qs.forEach((q, i) => {
        const type = TYPES.includes(q.type) ? q.type : 'qcm';
        const opts = type === 'ouverte' ? [] : Array.isArray(q.options) ? q.options.map((o) => String(o).slice(0, 200)).filter(Boolean) : [];
        const correct = type === 'ouverte' ? -1 : Number(q.correct);
        if (!q.text || (type !== 'ouverte' && (opts.length < 2 || !Number.isInteger(correct) || correct < 0 || correct >= opts.length))) throw new Error(`Question ${i + 1} invalide (2 réponses minimum, bonne réponse valide)`);
        run('INSERT INTO quiz_questions(quiz_id,position,type,text,options,correct,points) VALUES (?,?,?,?,?,?,?)',
          qid, i + 1, type, String(q.text).slice(0, 500), JSON.stringify(opts), correct, Number(q.points) > 0 ? Number(q.points) : 1);
      });
      return qid;
    });
    res.status(201).json({ id });
  }));
  const quizOf = (id) => one('SELECT q.*, c.class_id, c.subject_id, c.teacher_id, c.published AS cpub, c.status AS cstatus FROM quizzes q JOIN courses c ON c.id=q.course_id WHERE q.id=?', Number(id));

  api.post('/quizzes/:id/publish', wrap((req, res) => {
    const q = quizOf(req.params.id);
    if (!q) throw new HttpError(404, 'Introuvable');
    editable(req, q.course_id);
    run('UPDATE quizzes SET published=? WHERE id=?', req.body?.published ? 1 : 0, q.id);
    res.json({ ok: true });
  }));
  api.delete('/quizzes/:id', wrap((req, res) => {
    const q = quizOf(req.params.id);
    if (!q) throw new HttpError(404, 'Introuvable');
    editable(req, q.course_id);
    if (one('SELECT 1 FROM quiz_attempts WHERE quiz_id=?', q.id)) throw new HttpError(409, 'Quiz déjà passé : dépubliez-le pour conserver l’historique');
    run('DELETE FROM quizzes WHERE id=?', q.id);
    audit(req.user, 'delete', 'quizzes', q.id, { title: q.title });
    res.json({ ok: true });
  }));
  /** Questions SANS la bonne réponse pour les élèves ; l'ouverture démarre le chronomètre côté serveur. */
  api.get('/quizzes/:id', (req, res) => {
    const q = quizOf(req.params.id);
    if (!q || !inScope(req.user, q)) return err(res, 404, 'Introuvable');
    const teacher = canTeach(req.user, q);
    if (!teacher && (!q.published || !q.cpub)) return err(res, 404, 'Introuvable');
    q.questions = all(`SELECT id, position, type, text, options, points${teacher ? ', correct' : ''} FROM quiz_questions WHERE quiz_id=? ORDER BY position`, q.id).map((x) => ({ ...x, options: JSON.parse(x.options) }));
    if (req.user.role === 'eleve' && q.duration_min) {
      run('INSERT OR IGNORE INTO quiz_starts(quiz_id,student_id,started_at) VALUES (?,?,?)', q.id, req.user.ref_id, Date.now());
      const started = one('SELECT started_at FROM quiz_starts WHERE quiz_id=? AND student_id=?', q.id, req.user.ref_id).started_at;
      q.remaining = Math.max(0, Math.round(q.duration_min * 60 - (Date.now() - started) / 1000));
    }
    res.json(q);
  });
  api.post('/quizzes/:id/attempt', (req, res) => {
    if (req.user.role !== 'eleve') return err(res, 403, 'Réservé aux élèves');
    const q = quizOf(req.params.id);
    if (!q || !q.published || !q.cpub || !inScope(req.user, q)) return err(res, 404, 'Introuvable');
    if (q.duration_min) {
      const start = one('SELECT started_at FROM quiz_starts WHERE quiz_id=? AND student_id=?', q.id, req.user.ref_id);
      if (!start) return err(res, 400, 'Ouvrez d’abord le quiz');
      if (Date.now() - start.started_at > (q.duration_min * 60 + 30) * 1000) {
        run('DELETE FROM quiz_starts WHERE quiz_id=? AND student_id=?', q.id, req.user.ref_id);
        return err(res, 400, 'Temps écoulé');
      }
    }
    const answers = req.body?.answers || {};
    let score = 0, max = 0, pending = 0;
    const detail = [], saved = {};
    for (const x of all('SELECT * FROM quiz_questions WHERE quiz_id=?', q.id)) {
      max += x.points;
      saved[x.id] = x.type === 'ouverte' ? String(answers[x.id] ?? '').slice(0, 5000) : answers[x.id] ?? null;
      if (x.type === 'ouverte') { pending = 1; continue; }
      const ok = answers[x.id] != null && Number(answers[x.id]) === x.correct;
      if (ok) score += x.points;
      detail.push({ question_id: x.id, correct: ok, right: x.correct });
    }
    run('INSERT INTO quiz_attempts(quiz_id,student_id,score,max_score,answers,pending) VALUES (?,?,?,?,?,?)', q.id, req.user.ref_id, score, max, JSON.stringify(saved), pending);
    run('DELETE FROM quiz_starts WHERE quiz_id=? AND student_id=?', q.id, req.user.ref_id);
    const percent = max ? round1((score / max) * 100) : 0;
    res.json({ score, max, percent, pending: !!pending, passed: !pending && percent >= q.pass_percent, detail });
  });
  api.get('/quizzes/:id/results', (req, res) => {
    const q = quizOf(req.params.id);
    if (!q || !canTeach(req.user, q)) return err(res, 403, 'Accès refusé');
    res.json(all('SELECT s.first_name, s.last_name, MAX(a.score*100.0/a.max_score) AS best, COUNT(*) AS attempts FROM quiz_attempts a JOIN students s ON s.id=a.student_id WHERE a.quiz_id=? GROUP BY s.id ORDER BY s.last_name', q.id));
  });
  /** Copies contenant des questions ouvertes à corriger. */
  api.get('/quizzes/:id/pending', (req, res) => {
    const q = quizOf(req.params.id);
    if (!q || !canTeach(req.user, q)) return err(res, 403, 'Accès refusé');
    const open = all("SELECT id, text, points FROM quiz_questions WHERE quiz_id=? AND type='ouverte' ORDER BY position", q.id);
    res.json(all('SELECT a.id, a.answers, s.first_name, s.last_name FROM quiz_attempts a JOIN students s ON s.id=a.student_id WHERE a.quiz_id=? AND a.pending=1 ORDER BY a.id', q.id)
      .map((a) => { const given = JSON.parse(a.answers || '{}'); return { ...a, answers: open.map((o) => ({ ...o, answer: given[o.id] || '' })) }; }));
  });
  api.put('/attempts/:id/grade', wrap((req, res) => {
    const a = one('SELECT * FROM quiz_attempts WHERE id=?', Number(req.params.id));
    const q = a && quizOf(a.quiz_id);
    if (!q || !canTeach(req.user, q)) throw new HttpError(403, 'Accès refusé');
    if (!a.pending) throw new HttpError(409, 'Copie déjà corrigée');
    let add = 0;
    for (const o of all("SELECT id, points FROM quiz_questions WHERE quiz_id=? AND type='ouverte'", q.id)) {
      const v = req.body?.points?.[o.id];
      const n = Number(v);
      if (v === '' || v == null || !Number.isFinite(n) || n < 0 || n > o.points) throw new Error(`Points entre 0 et ${o.points}`);
      add += n;
    }
    run('UPDATE quiz_attempts SET score=score+?, pending=0 WHERE id=?', add, a.id);
    audit(req.user, 'grade', 'quiz_attempts', a.id, { points: add });
    res.json({ ok: true });
  }));

  /* ---------- devoirs ---------- */
  const homeworkOf = (id) => one('SELECT h.*, c.class_id, c.subject_id, c.teacher_id, c.published AS cpub FROM homework h JOIN courses c ON c.id=h.course_id WHERE h.id=?', Number(id));
  const homeworkFields = (b) => [coerce(T(true), b.title, 'title'), text(b.instructions, 5000), coerce(D(), b.due_date, 'due_date'),
    b.allow_late ? 1 : 0, b.published === false || b.published === 0 ? 0 : 1];
  api.post('/courses/:id/homework', wrap((req, res) => {
    const c = editable(req, req.params.id);
    res.status(201).json({ id: newId('INSERT INTO homework(course_id,title,instructions,due_date,allow_late,published) VALUES (?,?,?,?,?,?)', c.id, ...homeworkFields(req.body || {})) });
  }));
  api.put('/homework/:id', wrap((req, res) => {
    const h = homeworkOf(req.params.id);
    if (!h) throw new HttpError(404, 'Introuvable');
    editable(req, h.course_id);
    const f = homeworkFields({ ...h, ...req.body });
    if (!f[4] && one('SELECT 1 FROM homework_submissions WHERE homework_id=?', h.id)) throw new HttpError(409, 'Des travaux sont déjà remis : dépublication impossible');
    run('UPDATE homework SET title=?,instructions=?,due_date=?,allow_late=?,published=? WHERE id=?', ...f, h.id);
    res.json({ ok: true });
  }));
  api.post('/homework/:id/submit', (req, res) => {
    if (req.user.role !== 'eleve') return err(res, 403, 'Réservé aux élèves');
    const h = homeworkOf(req.params.id);
    if (!h || !h.published || !h.cpub || !inScope(req.user, h)) return err(res, 404, 'Introuvable');
    const content = String(req.body?.content || '').trim();
    if ((!content && !req.body?.with_file) || content.length > 20000) return err(res, 400, 'Réponse vide ou trop longue');
    if (h.due_date && h.due_date < today() && !h.allow_late) return err(res, 400, 'Date limite dépassée');
    if (one('SELECT 1 FROM homework_submissions WHERE homework_id=? AND student_id=? AND grade IS NOT NULL', h.id, req.user.ref_id)) return err(res, 409, 'Devoir déjà corrigé');
    run(`INSERT INTO homework_submissions(homework_id,student_id,content,submitted_on) VALUES (?,?,?,?)
      ON CONFLICT(homework_id,student_id) DO UPDATE SET content=excluded.content, submitted_on=excluded.submitted_on`, h.id, req.user.ref_id, content, today());
    res.json({ ok: true });
  });
  api.get('/homework/:id/submissions', (req, res) => {
    const h = homeworkOf(req.params.id);
    if (!h || !canTeach(req.user, h)) return err(res, 403, 'Accès refusé');
    res.json(all(`SELECT s.id AS student_id, s.first_name, s.last_name, hs.id, hs.content, hs.submitted_on, hs.grade, hs.feedback FROM students s
      LEFT JOIN homework_submissions hs ON hs.student_id=s.id AND hs.homework_id=? WHERE s.class_id=? AND s.status='inscrit' ORDER BY s.last_name`, h.id, h.class_id)
      .map((s) => ({ ...s, files: s.id ? filesOf(h.course_id, 'submission', h.id, s.student_id) : [] })));
  });
  api.put('/submissions/:id/grade', (req, res) => {
    const s = one('SELECT hs.id, c.class_id, c.subject_id, c.teacher_id FROM homework_submissions hs JOIN homework h ON h.id=hs.homework_id JOIN courses c ON c.id=h.course_id WHERE hs.id=?', Number(req.params.id));
    if (!s || !canTeach(req.user, s)) return err(res, 403, 'Accès refusé');
    const g = req.body?.grade === '' || req.body?.grade == null ? null : Number(req.body.grade);
    if (g != null && (!Number.isFinite(g) || g < 0 || g > 20)) return err(res, 400, 'Note entre 0 et 20');
    run('UPDATE homework_submissions SET grade=?, feedback=? WHERE id=?', g, text(req.body?.feedback, 500), s.id);
    audit(req.user, 'grade', 'homework_submissions', s.id, { grade: g });
    res.json({ ok: true });
  });

  /* ---------- synchronisation avec le module Notes ---------- */
  /** Une seule évaluation par devoir/quiz ; mise à jour tant qu'elle est en brouillon dans Notes. */
  const sync = (table, load, notes) => wrap((req, res) => {
    const item = load(req.params.id);
    if (!item || !canTeach(req.user, item) || !can(req.user, 'assessments', 'write')) throw new HttpError(403, 'Accès refusé');
    const semester = Number(req.body?.semester);
    const list = notes(item);
    if (!list.length) throw new Error('Aucune note validée à envoyer');
    const result = tx(() => {
      let a = item.assessment_id ? one('SELECT * FROM assessments WHERE id=?', item.assessment_id) : null;
      if (a && a.status !== 'brouillon') throw new HttpError(409, 'Évaluation déjà validée dans Notes : corrigez-la depuis ce module');
      if (!a) {
        if (![1, 2].includes(semester)) throw new Error('Semestre invalide');
        const id = newId(`INSERT INTO assessments(class_id,subject_id,teacher_id,semester,kind,title,date,max_score,weight,status) VALUES (?,?,?,?,'devoir',?,?,20,1,'brouillon')`,
          item.class_id, item.subject_id, item.teacher_id, semester, item.title, today());
        run(`UPDATE ${table} SET assessment_id=? WHERE id=?`, id, item.id);
        a = { id };
      }
      const enrolled = new Set(roster(item.class_id).map((s) => s.id));
      let n = 0;
      for (const x of list) {
        if (!enrolled.has(x.student_id)) continue;
        run(`INSERT INTO grades(assessment_id,student_id,value,absent,status) VALUES (?,?,?,0,'notee')
          ON CONFLICT(assessment_id,student_id) DO UPDATE SET value=excluded.value, absent=0, status='notee'`, a.id, x.student_id, Math.round(x.value * 100) / 100);
        n++;
      }
      return { assessment_id: a.id, count: n };
    });
    audit(req.user, 'sync', 'assessments', result.assessment_id, { from: table, id: item.id, count: result.count });
    res.json(result);
  });
  api.post('/homework/:id/sync', sync('homework', homeworkOf,
    (h) => all('SELECT student_id, grade AS value FROM homework_submissions WHERE homework_id=? AND grade IS NOT NULL', h.id)));
  api.post('/quizzes/:id/sync', sync('quizzes', quizOf,
    (q) => all('SELECT student_id, MAX(score*20.0/max_score) AS value FROM quiz_attempts WHERE quiz_id=? AND pending=0 AND max_score>0 GROUP BY student_id', q.id)));
}
