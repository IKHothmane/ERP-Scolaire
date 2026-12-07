/* Notes et évaluations. Statuts d'une évaluation : brouillon -> validée -> publiée -> archivée.
   Seules les notes publiées (ou archivées) comptent dans les bulletins ; au-delà du brouillon, toute correction est
   réservée à la direction, motivée et journalisée. Une note manquante, une absence ou une dispense ne valent jamais zéro. */
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds, visibleClassIds } from '../auth.js';
import { err, today, inList, T, I, R, D, coerce, HttpError, sendErr } from '../core.js';
import { getSetting, setSetting } from '../settings.js';

const BUILTIN_KINDS = ['controle', 'examen', 'devoir', 'oral', 'tp'];
const STATE = "COALESCE(g.status, CASE WHEN g.absent=1 THEN 'absent' WHEN g.value IS NOT NULL THEN 'notee' END)";
const FIELDS = ['class_id', 'subject_id', 'teacher_id', 'semester', 'kind', 'title', 'date', 'max_score', 'weight'];
const TRANSITIONS = {
  validee: { from: 'brouillon' },
  publiee: { from: 'validee', direction: true },
  archivee: { from: 'publiee', direction: true },
};

const direction = (u) => ['admin', 'directeur'].includes(u.role);
const isFamily = (u) => ['parent', 'eleve'].includes(u.role);
const official = (a) => a.status === 'publiee' || a.status === 'archivee';
const teaches = (user, classId, subjectId) => user.role !== 'enseignant'
  || db.prepare('SELECT 1 FROM class_subjects WHERE class_id=? AND subject_id=? AND teacher_id=?').get(classId, subjectId, user.ref_id) != null;
const stateOf = (g) => g.status || (g.absent ? 'absent' : g.value != null ? 'notee' : null);

function gradeConfig() {
  let c = {};
  try { c = JSON.parse(getSetting('grade_config', 'null')) || {}; } catch { /* configuration illisible : valeurs par défaut */ }
  return { max_score: c.max_score || 20, types: c.types || [] };
}

const missingCount = (a) => db.prepare(`SELECT COUNT(*) n FROM enrollments e LEFT JOIN grades g ON g.student_id=e.student_id AND g.assessment_id=?
  WHERE e.class_id=? AND e.status='inscrit' AND ${STATE} IS NULL`).get(a.id, a.class_id).n;
const hasGrades = (id) => db.prepare(`SELECT 1 FROM grades g WHERE g.assessment_id=? AND ${STATE} IS NOT NULL LIMIT 1`).get(id) != null;

const find = (id) => db.prepare(`SELECT a.*, s.name AS subject, c.name AS class_name FROM assessments a
  JOIN subjects s ON s.id=a.subject_id JOIN classes c ON c.id=a.class_id WHERE a.id=?`).get(Number(id));

/** Valide les champs d'une évaluation (création ou modification partielle à partir de `base`). */
function readFields(body, user, base = {}) {
  const v = { ...base, ...body };
  if (![1, 2].includes(Number(v.semester))) throw new Error('Semestre invalide');
  const d = {
    class_id: coerce(I(true), v.class_id, 'class_id'), subject_id: coerce(I(true), v.subject_id, 'subject_id'), semester: Number(v.semester),
    kind: coerce(T(false, 40), v.kind, 'kind') || 'controle', title: coerce(T(true), v.title, 'title'), date: coerce(D(), v.date, 'date') || today(),
    max_score: coerce(R(), v.max_score, 'max_score') ?? gradeConfig().max_score, weight: coerce(R(), v.weight, 'weight') ?? 1,
  };
  if (d.max_score <= 0 || d.weight <= 0) throw new Error('Barème et coefficient doivent être positifs');
  if (!teaches(user, d.class_id, d.subject_id)) throw new HttpError(403, 'Matière non affectée à cet enseignant');
  const assigned = db.prepare('SELECT teacher_id FROM class_subjects WHERE class_id=? AND subject_id=?').get(d.class_id, d.subject_id)?.teacher_id ?? null;
  d.teacher_id = user.role === 'enseignant' ? user.ref_id : v.teacher_id ? coerce(I(), v.teacher_id, 'teacher_id') : assigned;
  if (d.teacher_id && !db.prepare('SELECT 1 FROM teachers WHERE id=?').get(d.teacher_id)) throw new Error('Enseignant introuvable');
  return d;
}

export function registerEvaluations(api) {
  api.get('/grade-config', (req, res) => (isFamily(req.user) ? err(res, 403, 'Accès refusé') : res.json(gradeConfig())));
  api.put('/grade-config', (req, res) => {
    if (!direction(req.user)) return err(res, 403, 'Accès refusé');
    const max = Number(req.body?.max_score);
    if (!Number.isFinite(max) || max <= 0 || max > 1000) return err(res, 400, 'Barème invalide');
    const types = [...new Set((Array.isArray(req.body?.types) ? req.body.types : []).map((x) => String(x).trim().slice(0, 40))
      .filter((x) => x && !BUILTIN_KINDS.includes(x)))].slice(0, 20);
    setSetting('grade_config', JSON.stringify({ max_score: max, types }));
    audit(req.user, 'update', 'grade_config', 0, { max_score: max, types: types.length });
    res.json(gradeConfig());
  });

  api.get('/assessments', (req, res) => {
    const { class_id, semester, subject_id, year_id, cycle, teacher_id } = req.query;
    const where = [], params = [];
    const add = (sql, ...p) => { where.push(sql); params.push(...p); };
    if (class_id) add('a.class_id=?', Number(class_id));
    if (semester) add('a.semester=?', Number(semester));
    if (subject_id) add('a.subject_id=?', Number(subject_id));
    if (year_id) add('c.year_id=?', Number(year_id));
    if (cycle) add('l.cycle=?', String(cycle));
    if (teacher_id) add('COALESCE(a.teacher_id, cs.teacher_id)=?', Number(teacher_id));
    const ids = visibleClassIds(req.user);
    if (ids) add(`a.class_id IN (${inList(ids)})`, ...ids);
    if (req.user.role === 'enseignant') add('cs.teacher_id=?', req.user.ref_id);
    if (isFamily(req.user)) add("a.status IN ('publiee','archivee')");
    const rows = db.prepare(`SELECT a.*, COALESCE(a.teacher_id, cs.teacher_id) AS teacher_id, t.first_name || ' ' || t.last_name AS teacher,
        s.name AS subject, c.name AS class_name, c.year_id,
        (SELECT COUNT(*) FROM enrollments e WHERE e.class_id=a.class_id AND e.status='inscrit') AS total,
        (SELECT COUNT(*) FROM enrollments e JOIN grades g ON g.student_id=e.student_id AND g.assessment_id=a.id
          WHERE e.class_id=a.class_id AND e.status='inscrit' AND ${STATE} IS NOT NULL) AS entered,
        (SELECT AVG(g.value * 20.0 / a.max_score) FROM grades g WHERE g.assessment_id=a.id AND g.value IS NOT NULL) AS average
      FROM assessments a JOIN subjects s ON s.id=a.subject_id JOIN classes c ON c.id=a.class_id JOIN levels l ON l.id=c.level_id
      LEFT JOIN class_subjects cs ON cs.class_id=a.class_id AND cs.subject_id=a.subject_id
      LEFT JOIN teachers t ON t.id=COALESCE(a.teacher_id, cs.teacher_id)
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY a.date DESC, a.id DESC LIMIT 1000`).all(...params);
    res.json(isFamily(req.user) ? rows.map(({ total, entered, average, ...r }) => r) : rows);
  });

  api.post('/assessments', (req, res) => {
    if (!can(req.user, 'assessments', 'write')) return err(res, 403, 'Accès refusé');
    try {
      const d = readFields(req.body || {}, req.user);
      const id = Number(db.prepare(`INSERT INTO assessments(${FIELDS.join(',')},status) VALUES (${FIELDS.map(() => '?').join(',')},'brouillon')`)
        .run(...FIELDS.map((k) => d[k])).lastInsertRowid);
      audit(req.user, 'create', 'assessments', id, { title: d.title });
      res.status(201).json({ id });
    } catch (e) { sendErr(res, e); }
  });

  api.put('/assessments/:id', (req, res) => {
    if (!can(req.user, 'assessments', 'write')) return err(res, 403, 'Accès refusé');
    const a = find(req.params.id);
    if (!a) return err(res, 404, 'Introuvable');
    if (!teaches(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Accès refusé');
    if (a.status === 'archivee') return err(res, 409, 'Évaluation archivée : restaurez-la avant de la modifier');
    const reason = String(req.body?.reason || '').trim().slice(0, 150);
    if (a.status !== 'brouillon' && !direction(req.user)) return err(res, 409, 'Évaluation verrouillée : seule la direction peut la corriger');
    if (a.status !== 'brouillon' && !reason) return err(res, 409, 'Motif de la correction obligatoire');
    try {
      const d = readFields(req.body || {}, req.user, a);
      if ((d.class_id !== a.class_id || d.subject_id !== a.subject_id) && hasGrades(a.id)) throw new HttpError(409, 'Des notes sont saisies : classe et matière ne peuvent plus changer');
      const top = db.prepare('SELECT MAX(value) m FROM grades WHERE assessment_id=?').get(a.id).m;
      if (top != null && top > d.max_score) throw new HttpError(409, `Barème inférieur à une note déjà saisie (${top})`);
      db.prepare(`UPDATE assessments SET ${FIELDS.map((k) => `${k}=?`).join(',')} WHERE id=?`).run(...FIELDS.map((k) => d[k]), a.id);
      const changed = FIELDS.filter((k) => d[k] !== a[k]);
      if (changed.length) audit(req.user, 'update', 'assessments', a.id, { before: Object.fromEntries(changed.map((k) => [k, a[k]])), after: Object.fromEntries(changed.map((k) => [k, d[k]])), reason });
      res.json({ ok: true });
    } catch (e) { sendErr(res, e); }
  });

  api.post('/assessments/:id/status', (req, res) => {
    if (!can(req.user, 'assessments', 'write')) return err(res, 403, 'Accès refusé');
    const a = find(req.params.id);
    if (!a) return err(res, 404, 'Introuvable');
    if (!teaches(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Accès refusé');
    let next = req.body?.status;
    let rule = TRANSITIONS[next];
    if (next === 'restaurer') { next = 'publiee'; rule = { from: 'archivee', direction: true }; }
    if (!rule) return err(res, 400, 'Statut invalide');
    if (rule.direction && !direction(req.user)) return err(res, 403, 'Action réservée à la direction');
    if (a.status !== rule.from) return err(res, 409, 'Ce changement de statut n’est pas possible depuis l’état actuel');
    if (next === 'validee') {
      const missing = missingCount(a);
      if (missing) return err(res, 409, `${missing} note(s) non renseignée(s) : saisissez-les ou indiquez absent / dispensé`);
      if (!hasGrades(a.id)) return err(res, 409, 'Aucune note à valider');
    }
    db.prepare('UPDATE assessments SET status=? WHERE id=?').run(next, a.id);
    audit(req.user, 'status', 'assessments', a.id, { before: { status: a.status }, after: { status: next } });
    res.json({ ok: true });
  });

  api.delete('/assessments/:id', (req, res) => {
    if (!can(req.user, 'assessments', 'write')) return err(res, 403, 'Accès refusé');
    const a = find(req.params.id);
    if (!a) return err(res, 404, 'Introuvable');
    if (!teaches(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Accès refusé');
    if (a.status !== 'brouillon') return err(res, 409, 'Seul un brouillon peut être supprimé');
    if (hasGrades(a.id)) return err(res, 409, 'Des notes sont saisies : videz-les avant de supprimer ce brouillon');
    db.prepare('DELETE FROM assessments WHERE id=?').run(a.id);
    audit(req.user, 'delete', 'assessments', a.id, { title: a.title, class_id: a.class_id, subject_id: a.subject_id });
    res.json({ ok: true });
  });

  api.get('/assessments/:id/grades', (req, res) => {
    const a = find(req.params.id);
    if (!a) return err(res, 404, 'Introuvable');
    if (req.user.role === 'enseignant' && !teaches(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Accès refusé');
    const own = isFamily(req.user) ? visibleStudentIds(req.user) : null;
    if (own && !official(a)) return err(res, 404, 'Introuvable');
    const rows = db.prepare(`SELECT s.id AS student_id, s.first_name, s.last_name, s.massar, g.value, COALESCE(g.absent,0) AS absent, ${STATE} AS status, g.comment
      FROM students s LEFT JOIN grades g ON g.student_id=s.id AND g.assessment_id=?
      WHERE (EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id=s.id AND e.class_id=? AND e.status='inscrit') OR g.student_id IS NOT NULL)
      ${own ? `AND s.id IN (${inList(own)})` : ''} ORDER BY s.last_name, s.first_name`).all(a.id, a.class_id, ...(own || []));
    if (own && !rows.length) return err(res, 404, 'Introuvable');
    res.json({ assessment: a, grades: rows });
  });

  api.put('/assessments/:id/grades', (req, res) => {
    if (!can(req.user, 'grades', 'write')) return err(res, 403, 'Accès refusé');
    const a = find(req.params.id);
    if (!a) return err(res, 404, 'Introuvable');
    if (!teaches(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Matière non affectée à cet enseignant');
    const body = Array.isArray(req.body) ? { grades: req.body } : req.body || {};
    const list = Array.isArray(body.grades) ? body.grades : [];
    const locked = a.status !== 'brouillon';
    const reason = String(body.reason || '').trim().slice(0, 150);
    if (a.status === 'archivee') return err(res, 409, 'Évaluation archivée : restaurez-la avant de la corriger');
    if (locked && !direction(req.user)) return err(res, 409, 'Notes verrouillées : seule la direction peut les corriger');
    if (locked && !reason) return err(res, 409, 'Motif de la correction obligatoire');
    try {
      let changed = 0;
      tx(() => {
        for (const g of list) {
          const sid = Number(g.student_id);
          const old = db.prepare('SELECT * FROM grades WHERE assessment_id=? AND student_id=?').get(a.id, sid);
          if (!old && !db.prepare("SELECT 1 FROM enrollments WHERE student_id=? AND class_id=? AND status='inscrit'").get(sid, a.class_id)) throw new Error('Élève hors de la classe');
          let value = g.value === '' || g.value == null ? null : Number(String(g.value).replace(',', '.'));
          if (value != null && (!Number.isFinite(value) || value < 0 || value > a.max_score)) throw new Error(`Note invalide (0 à ${a.max_score})`);
          const wanted = g.status === undefined ? (g.absent ? 'absent' : null) : g.status || null;
          const status = wanted === 'absent' || wanted === 'dispense' ? wanted : value != null ? 'notee' : null;
          if (wanted === 'notee' && value == null) throw new Error('Saisissez la note ou changez le statut');
          if (status !== 'notee') value = null;
          const comment = g.comment === undefined ? old?.comment ?? null : String(g.comment || '').trim().slice(0, 200) || null;
          const before = old ? { value: old.value, status: stateOf(old), comment: old.comment } : { value: null, status: null, comment: null };
          const after = { value, status, comment };
          if (JSON.stringify(before) === JSON.stringify(after)) continue;
          if (locked && !status) throw new Error('Une note verrouillée ne peut pas redevenir « non renseignée »');
          db.prepare(`INSERT INTO grades(assessment_id,student_id,value,absent,status,comment) VALUES (?,?,?,?,?,?)
            ON CONFLICT(assessment_id,student_id) DO UPDATE SET value=excluded.value, absent=excluded.absent, status=excluded.status, comment=excluded.comment`)
            .run(a.id, sid, value, status === 'absent' ? 1 : 0, status, comment);
          audit(req.user, 'update', 'grade', a.id, { s: sid, before, after, reason: reason || undefined });
          changed++;
        }
        if (body.validate && a.status === 'brouillon') {
          const missing = missingCount(a);
          if (missing) throw new HttpError(409, `${missing} note(s) non renseignée(s) : saisissez-les ou indiquez absent / dispensé`);
          db.prepare("UPDATE assessments SET status='validee' WHERE id=?").run(a.id);
          audit(req.user, 'status', 'assessments', a.id, { before: { status: 'brouillon' }, after: { status: 'validee' } });
        }
      });
      audit(req.user, 'grades', 'assessments', a.id, { n: changed });
      res.json({ ok: true, changed });
    } catch (e) { sendErr(res, e); }
  });

  api.get('/assessments/:id/history', (req, res) => {
    if (!can(req.user, 'grades', 'write') && !direction(req.user)) return err(res, 403, 'Accès refusé');
    const a = find(req.params.id);
    if (!a) return err(res, 404, 'Introuvable');
    if (!teaches(req.user, a.class_id, a.subject_id)) return err(res, 403, 'Accès refusé');
    const student = db.prepare("SELECT last_name || ' ' || first_name AS name FROM students WHERE id=?");
    res.json(db.prepare(`SELECT l.at, l.action, l.entity, l.detail, u.name AS user FROM audit_log l LEFT JOIN users u ON u.id=l.user_id
      WHERE l.entity IN ('grade','assessments') AND l.entity_id=? AND l.action<>'grades' ORDER BY l.id DESC LIMIT 200`).all(a.id).map(({ detail, ...x }) => {
      let d = {};
      try { d = JSON.parse(detail) || {}; } catch { /* détail tronqué */ }
      return { ...x, ...d, student: d.s ? student.get(d.s)?.name : null };
    }));
  });
}
