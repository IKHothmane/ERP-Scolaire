import { db } from './db.js';

const round2 = (x) => (x == null ? null : Math.round(x * 100) / 100);

export function mention(avg) {
  if (avg == null) return '';
  if (avg >= 16) return 'Très bien';
  if (avg >= 14) return 'Bien';
  if (avg >= 12) return 'Assez bien';
  if (avg >= 10) return 'Passable';
  return 'Insuffisant';
}

/** Subjects of a class with their coefficient (class_subjects, coef from level_subjects). */
export function classSubjects(classId) {
  return db.prepare(`
    SELECT cs.subject_id, s.name, s.name_ar, cs.teacher_id,
           COALESCE((SELECT ls.coef FROM level_subjects ls WHERE ls.level_id=c.level_id AND ls.subject_id=cs.subject_id
                     AND ls.track IN ('', c.track) AND ls.year_id=(SELECT MAX(x.year_id) FROM level_subjects x WHERE x.level_id=c.level_id AND x.year_id<=c.year_id)
                     ORDER BY ls.track DESC LIMIT 1), 1) AS coef,
           t.first_name || ' ' || t.last_name AS teacher
    FROM class_subjects cs JOIN classes c ON c.id=cs.class_id JOIN subjects s ON s.id=cs.subject_id
    LEFT JOIN teachers t ON t.id=cs.teacher_id
    WHERE cs.class_id=? ORDER BY s.name`).all(classId);
}

const addDays = (iso, n) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);

/** Bornes [début, fin] (incluses) d'une période : semestre 1, 2 ou année (0). Début du S2 = year.sem2_start, sinon milieu de l'année. */
export function periodRange(year, semester) {
  if (!year?.start_date || !year?.end_date) return null;
  const mid = year.sem2_start || addDays(year.start_date, Math.round((Date.parse(year.end_date) - Date.parse(year.start_date)) / 86400000 / 2));
  if (semester === 1) return [year.start_date, addDays(mid, -1)];
  if (semester === 2) return [mid, year.end_date];
  return [year.start_date, year.end_date];
}

function semesterAverages(classId, semester, preview) {
  const states = preview ? "'validee','publiee','archivee'" : "'publiee','archivee'";
  // per student & subject weighted average, normalised to /20; absent grades ignored
  const rows = db.prepare(`
    SELECT g.student_id, a.subject_id, SUM(g.value / a.max_score * 20 * a.weight) AS total, SUM(a.weight) AS w
    FROM grades g JOIN assessments a ON a.id=g.assessment_id
    WHERE a.class_id=? AND a.semester=? AND a.status IN (${states}) AND g.absent=0 AND g.value IS NOT NULL
    GROUP BY g.student_id, a.subject_id`).all(classId, semester);
  const map = new Map(); // student -> subject -> avg
  for (const r of rows) {
    if (!map.has(r.student_id)) map.set(r.student_id, new Map());
    map.get(r.student_id).set(r.subject_id, r.total / r.w);
  }
  return map;
}

/** semester: 1, 2 or 0 (annual = mean of the two semesters). */
export function classResults(classId, semester, { preview = false, subjectIds = null, round = round2 } = {}) {
  const subjects = classSubjects(classId).filter((s) => !subjectIds || subjectIds.includes(s.subject_id));
  // effectif = élèves inscrits dans cette classe CETTE année-là (historique conservé après un passage de classe)
  const students = db.prepare(`SELECT s.id, s.first_name, s.last_name, s.massar FROM students s JOIN enrollments e ON e.student_id=s.id
    WHERE e.class_id=? AND e.status='inscrit' ORDER BY s.last_name, s.first_name`).all(classId);
  const sems = semester === 0 ? [1, 2] : [semester];
  const per = sems.map((s) => semesterAverages(classId, s, preview));

  const subjAvg = (sid, subId) => {
    const vals = per.map((m) => m.get(sid)?.get(subId)).filter((v) => v != null);
    if (semester === 0 && vals.length < 2) return vals.length ? vals[0] : null;
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };

  const out = students.map((st) => {
    const avgs = {};
    let num = 0, den = 0;
    for (const sub of subjects) {
      const v = subjAvg(st.id, sub.subject_id);
      avgs[sub.subject_id] = v == null ? null : round(v);
      if (v != null) { num += v * sub.coef; den += sub.coef; }
    }
    const general = den ? round(num / den) : null;
    return { ...st, avgs, general, mention: mention(general) };
  });

  const ranked = out.filter((s) => s.general != null).sort((a, b) => b.general - a.general);
  let lastScore = null, lastRank = 0;
  ranked.forEach((s, i) => {
    if (s.general !== lastScore) { lastRank = i + 1; lastScore = s.general; }
    s.rank = lastRank;
  });

  const classAvg = {};
  for (const sub of subjects) {
    const vals = out.map((s) => s.avgs[sub.subject_id]).filter((v) => v != null);
    classAvg[sub.subject_id] = vals.length ? round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  }
  const gens = ranked.map((s) => s.general);
  return {
    classId, semester, subjects, students: out, classAvg,
    stats: {
      count: out.length, graded: gens.length,
      average: gens.length ? round(gens.reduce((a, b) => a + b, 0) / gens.length) : null,
      max: gens.length ? Math.max(...gens) : null,
      min: gens.length ? Math.min(...gens) : null,
      passing: gens.filter((g) => g >= 10).length,
    },
  };
}

/** yearId facultatif : bulletin d'une année passée (classe de cette année-là) ; sans lui, la classe courante de l'élève. */
export function bulletin(studentId, semester, yearId = null, results = null) {
  const st = db.prepare(`SELECT s.id, s.massar, s.first_name, s.last_name, s.birth_date, s.gender, COALESCE(e.class_id, s.class_id) AS class_id, c.name AS class_name, c.track, c.level_id, l.name AS level_name, l.cycle,
      y.label AS year, y.start_date AS y_start, y.end_date AS y_end, y.sem2_start AS y_sem2
    FROM students s LEFT JOIN enrollments e ON e.student_id=s.id AND e.year_id=?
    LEFT JOIN classes c ON c.id=COALESCE(e.class_id, s.class_id) LEFT JOIN levels l ON l.id=c.level_id
    LEFT JOIN years y ON y.id=c.year_id WHERE s.id=? AND (? IS NULL OR e.student_id IS NOT NULL)`).get(yearId ?? -1, studentId, yearId);
  if (!st || !st.class_id) return null;
  const res = results || classResults(st.class_id, semester);
  const me = res.students.find((x) => x.id === studentId);
  if (!me) return null;
  // seules les absences de la période du bulletin (et de l'année scolaire de la classe) sont comptées
  const range = periodRange({ start_date: st.y_start, end_date: st.y_end, sem2_start: st.y_sem2 }, semester);
  const abs = db.prepare(`SELECT
      SUM(CASE WHEN kind='absence' THEN 1 ELSE 0 END) AS absences,
      SUM(CASE WHEN kind='absence' AND justified=1 THEN 1 ELSE 0 END) AS justified,
      SUM(CASE WHEN kind='retard' THEN 1 ELSE 0 END) AS retards
    FROM attendance WHERE student_id=? ${range ? 'AND date>=? AND date<=?' : ''}`).get(studentId, ...(range || []));
  const lines = res.subjects.map((s) => ({
    subject_id: s.subject_id, subject: s.name, subject_ar: s.name_ar, coef: s.coef, teacher: s.teacher,
    average: me.avgs[s.subject_id], class_average: res.classAvg[s.subject_id],
  }));
  const decision = semester === 0 && me.general != null
    ? (me.general >= 10 ? 'Admis(e) en classe supérieure (proposition)' : 'Passage non acquis, à examiner en conseil de classe') : null;
  return {
    student: { id: st.id, massar: st.massar, first_name: st.first_name, last_name: st.last_name,
      birth_date: st.birth_date, gender: st.gender },
    class: st.class_name, level: st.level_name, cycle: st.cycle, year: st.year, semester,
    lines, general: me.general, rank: me.rank ?? null, class_size: res.stats.graded,
    class_average: res.stats.average, class_max: res.stats.max, class_min: res.stats.min,
    mention: me.mention, attendance: { absences: abs.absences || 0, justified: abs.justified || 0, retards: abs.retards || 0 },
    decision,
  };
}
