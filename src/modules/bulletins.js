import { branding } from './establishment.js';
import { randomBytes } from 'node:crypto';
import { db, tx } from '../db.js';
import { audit, visibleStudentIds, verifyPassword } from '../auth.js';
import { err, HttpError, sendErr } from '../core.js';
import { bulletin, classResults } from '../grades.js';
import { getSetting, setSetting } from '../settings.js';
import { bulletinPdf, bulletinZip } from './bulletin-pdf.js';
import { frozenBulletin } from './document-pdf.js';

const direction = (user) => ['admin', 'directeur'].includes(user.role);
const staff = (user) => direction(user) || user.role === 'secretaire';
export const bulletinFamily = (user) => ['parent', 'eleve'].includes(user.role);
const semesters = [0, 1, 2];
const cycles = ['prescolaire', 'primaire', 'college', 'lycee'];
const columns = ['coefficient', 'class_average', 'teacher', 'comments', 'rank', 'attendance', 'massar', 'birth'];
const defaultMentions = [
  { min: 16, fr: 'Très bien', ar: 'جيد جداً' }, { min: 14, fr: 'Bien', ar: 'جيد' },
  { min: 12, fr: 'Assez bien', ar: 'حسن' }, { min: 10, fr: 'Passable', ar: 'مقبول' },
  { min: 0, fr: 'Insuffisant', ar: 'غير كافٍ' },
];
const defaults = { language: 'fr', decimals: 2, rounding: 'nearest', threshold: 10, header: '', footer: '', logo: '',
  fields: columns, mentions: defaultMentions };
const key = (cycle) => 'bulletin-template:' + cycle;
const template = (cycle) => ({ ...defaults, ...JSON.parse(getSetting(key(cycle), '{}')) });
const school = () => db.prepare('SELECT name,name_ar,address,city,email,phone FROM school WHERE id=1').get() || {};
const tidy = (v, max = 400) => {
  if (v == null) return '';
  if (typeof v !== 'string' || v.trim().length > max) throw new HttpError(400, 'Texte invalide ou trop long');
  return v.trim();
};

function scope(user, classExpression, studentExpression) {
  if (user.role === 'enseignant') return {
    sql: `EXISTS (SELECT 1 FROM class_subjects cs WHERE cs.class_id=${classExpression} AND cs.teacher_id=?)`, args: [user.ref_id],
  };
  if (user.role === 'parent') return {
    sql: `EXISTS (SELECT 1 FROM student_parents sp WHERE sp.student_id=${studentExpression} AND sp.parent_id=?)`, args: [user.ref_id],
  };
  if (user.role === 'eleve') return { sql: `${studentExpression}=?`, args: [user.ref_id] };
  return { sql: '1=1', args: [] };
}

function filter(user, query) {
  const sem = Number(query.semester ?? 1);
  if (!semesters.includes(sem)) throw new HttpError(400, 'Période invalide');
  const year = Number(query.year_id || db.prepare('SELECT id FROM years ORDER BY current DESC,start_date DESC,id DESC LIMIT 1').get()?.id || 0);
  if (!Number.isSafeInteger(year) || year < 0 || (query.cycle && !cycles.includes(query.cycle))) throw new HttpError(400, 'Filtres invalides');
  const { sql, args } = scope(user, 'c.id', 's.id');
  const scopes = ['c.year_id=?', sql];
  const params = [year, ...args];
  for (const [field, column] of [['class_id', 'c.id'], ['level_id', 'l.id'], ['cycle', 'l.cycle']]) {
    if (!query[field]) continue;
    scopes.push(column + '=?');
    params.push(field === 'cycle' ? query[field] : Number(query[field]));
  }
  const search = tidy(query.q, 100);
  if (search) {
    for (const word of search.split(/\s+/).slice(0, 10)) {
      scopes.push(`(instr(lower(s.first_name),lower(?)) OR instr(lower(s.last_name),lower(?))
        OR instr(lower(s.massar),lower(?)) OR instr(s.first_name_ar,?) OR instr(s.last_name_ar,?))`);
      params.push(word, word, word, word, word);
    }
  }
  return { year, sem, params, where: scopes.join(' AND ') };
}

function roster(user, query) {
  const f = filter(user, query);
  const family = bulletinFamily(user);
  const source = family
    ? 'bulletin_records r JOIN bulletin_publications p ON p.record_id=r.id AND p.revoked_at IS NULL JOIN students s ON s.id=r.student_id JOIN classes c ON c.id=r.class_id JOIN levels l ON l.id=c.level_id'
    : `(
        SELECT e.student_id,e.class_id,e.year_id FROM enrollments e
          WHERE e.status='inscrit' AND NOT EXISTS (
            SELECT 1 FROM bulletin_records x WHERE x.student_id=e.student_id AND x.year_id=e.year_id AND x.semester=?)
        UNION ALL
        SELECT r.student_id,CASE WHEN r.status IN ('brouillon','incomplet') THEN COALESCE(e.class_id,r.class_id) ELSE r.class_id END,r.year_id
          FROM bulletin_records r LEFT JOIN enrollments e ON e.student_id=r.student_id AND e.year_id=r.year_id AND e.status='inscrit'
          WHERE r.semester=?
      ) e JOIN students s ON s.id=e.student_id JOIN classes c ON c.id=e.class_id JOIN levels l ON l.id=c.level_id
      LEFT JOIN bulletin_records r ON r.student_id=e.student_id AND r.year_id=e.year_id AND r.semester=?
      LEFT JOIN bulletin_publications p ON p.record_id=r.id AND p.revoked_at IS NULL`;
  return db.prepare(`SELECT s.id student_id,s.first_name,s.last_name,s.massar,c.id class_id,c.name class_name,
    r.id,r.status,COALESCE(p.payload,r.payload) payload,p.id publication_id,
    ${user.role === 'parent' ? 'EXISTS (SELECT 1 FROM bulletin_notices n WHERE n.publication_id=p.id AND n.parent_id=? AND n.read_at IS NULL)' : '0'} unread
    FROM ${source} WHERE ${f.where} ${family ? 'AND r.semester=?' : ''}`)
    .all(...(user.role === 'parent' ? [user.ref_id] : []), ...(family ? [] : [f.sem, f.sem, f.sem]),
      ...f.params, ...(family ? [f.sem] : []));
}

function lookup(user, id, publication = null) {
  const { sql, args } = scope(user, 'r.class_id', 'r.student_id');
  const family = bulletinFamily(user);
  const rows = db.prepare(`SELECT r.*,p.code,p.id publication_id,p.revoked_at,p.published_at,p.payload published_payload
    FROM bulletin_records r LEFT JOIN bulletin_publications p ON p.record_id=r.id
       AND ${publication ? 'p.id=?' : 'p.revoked_at IS NULL'}
    WHERE r.id=? AND ${sql} ${family ? 'AND p.id IS NOT NULL AND p.revoked_at IS NULL' : ''}
      ${publication ? 'AND p.id IS NOT NULL' : ''}`);
  const item = rows.get(...(publication ? [publication] : []), id, ...args);
  if (!item) throw new HttpError(404, 'Bulletin indisponible');
  return item;
}

function describe(item, user) {
  const family = bulletinFamily(user);
  const history = !family
    ? db.prepare('SELECT id,published_at,revoked_at,reason FROM bulletin_publications WHERE record_id=? ORDER BY id DESC').all(item.id) : [];
  const assigned = user.role === 'enseignant' ? db.prepare('SELECT subject_id FROM class_subjects WHERE class_id=? AND teacher_id=?').all(item.class_id, user.ref_id).map((x) => x.subject_id) : null;
  return { id: item.id, status: item.status, code: item.revoked_at ? null : item.code, publication_id: item.publication_id,
    published_at: item.published_at, revoked_at: item.revoked_at, history, assigned,
    ...JSON.parse(item.published_payload || item.payload) };
}

function config(cycle, data) {
  if (!cycles.includes(cycle) || !['fr', 'ar', 'bi'].includes(data.language) ||
      ![0, 1, 2].includes(data.decimals) || !['nearest', 'floor', 'ceil'].includes(data.rounding) ||
      typeof data.threshold !== 'number' || !(data.threshold >= 0 && data.threshold <= 20) ||
      !Array.isArray(data.fields) || data.fields.some((x) => !columns.includes(x)) ||
      !Array.isArray(data.mentions) || data.mentions.length < 1 || data.mentions.length > 12) {
    throw new HttpError(400, 'Paramètres du modèle invalides');
  }
  const logo = tidy(data.logo, 130000);
  if (logo && !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(logo)) throw new HttpError(400, 'Logo JPG ou PNG requis');
  if (logo) {
    const bytes = Buffer.from(logo.split(',')[1], 'base64');
    if (logo.startsWith('data:image/png') ? bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' : bytes.subarray(0, 3).toString('hex') !== 'ffd8ff') {
      throw new HttpError(400, 'Format du logo invalide');
    }
  }
  const mentions = data.mentions.map(({ min, fr, ar }) => ({ min, fr: tidy(fr, 60), ar: tidy(ar, 60) }));
  if (mentions.some((m) => typeof m.min !== 'number' || !(m.min >= 0 && m.min <= 20) || !m.fr || !m.ar) ||
      new Set(mentions.map((m) => m.min)).size !== mentions.length || !mentions.some((m) => m.min === 0)) {
    throw new HttpError(400, 'Mentions distinctes en français et arabe, avec un seuil à zéro');
  }
  return { ...defaults, language: data.language, decimals: data.decimals, rounding: data.rounding, threshold: data.threshold,
    fields: data.fields, header: tidy(data.header), footer: tidy(data.footer), logo, mentions: mentions.sort((a, b) => b.min - a.min) };
}

function prepareClass(classId, sem) {
  const cycle = db.prepare('SELECT l.cycle FROM classes c JOIN levels l ON l.id=c.level_id WHERE c.id=?').get(classId).cycle;
  const model = template(cycle);
  const scale = 10 ** model.decimals;
  const fn = { nearest: Math.round, floor: Math.floor, ceil: Math.ceil }[model.rounding];
  const round = (value) => fn(value * scale + (model.rounding === 'ceil' ? -1 : 1) * 1e-9) / scale;
  const results = classResults(classId, sem, { preview: true, round });
  const assessments = db.prepare(`SELECT a.id,a.subject_id,a.semester,a.status,g.student_id,g.value,g.absent,g.status grade_status
    FROM assessments a LEFT JOIN grades g ON g.assessment_id=a.id
    WHERE a.class_id=? AND (?=0 OR a.semester=?)`).all(classId, sem, sem);
  const buckets = new Map();
  for (const a of assessments) {
    const key = a.subject_id + ':' + a.semester;
    const slot = buckets.get(key) || new Map();
    const evaluation = slot.get(a.id) || { official: a.status !== 'brouillon', entries: new Map() };
    if (a.student_id) evaluation.entries.set(a.student_id, !!(a.value != null || a.absent || ['absent', 'dispense'].includes(a.grade_status)));
    slot.set(a.id, evaluation);
    buckets.set(key, slot);
  }
  return { model, results, buckets };
}

function draft(row, year, sem, cached, old) {
  const { model, results, buckets } = cached;
  const b = bulletin(row.student_id, sem, year, results);
  if (!b) throw new HttpError(409, 'Inscription introuvable pour cette période');
  const previous = old ? JSON.parse(old.payload) : null;
  const comments = new Map(previous?.lines.map((line) => [line.subject_id, line.comment]) || []);
  const periods = sem ? [sem] : [1, 2];
  const missing = [];
  for (const line of b.lines) {
    line.comment = comments.get(line.subject_id) || '';
    let count = 0;
    for (const period of periods) {
      const exams = buckets.get(line.subject_id + ':' + period);
      count += exams?.size ? [...exams.values()].filter((exam) => !exam.official || !exam.entries.get(row.student_id)).length : 1;
    }
    if (count) missing.push({ subject: line.subject, subject_ar: line.subject_ar, count });
  }
  const mention = b.general == null ? null : model.mentions.find((m) => b.general >= m.min);
  const student = db.prepare('SELECT first_name_ar,last_name_ar FROM students WHERE id=?').get(row.student_id);
  return { ...b, student: { ...b.student, ...student }, school: school(), model: { ...model, logo: model.logo || branding().logo, header: model.header || branding().header, footer: model.footer || branding().footer }, missing,
    mention: mention?.fr || '', mention_ar: mention?.ar || '',
    passing: b.general == null ? null : b.general >= model.threshold,
    appreciation: previous?.appreciation || '', decision: previous?.decision || '' };
}

function selected(req, query) {
  const ids = req.body?.ids;
  if (ids != null) {
    if (!Array.isArray(ids) || ids.length === 0 || ids.some((id) => !Number.isSafeInteger(id) || id < 1)) throw new HttpError(400, 'Sélection invalide');
    const idSet = new Set(ids);
    return roster(req.user, query).filter((row) => idSet.has(row.student_id));
  }
  if (!query.class_id && req.path !== '/bulletin-records/export') throw new HttpError(400, 'Sélectionnez des élèves ou une classe');
  return roster(req.user, query);
}

function changeStatus(item, action, user, reason) {
  const b = JSON.parse(item.payload);
  const transitions = { validate: ['brouillon', 'valide'], publish: ['valide', 'publie'], revoke: ['publie', 'brouillon'] };
  let next;
  if (action === 'archive' && ['brouillon', 'incomplet', 'valide', 'publie'].includes(item.status)) next = 'archive';
  else if (action === 'revoke' && item.status === 'archive' && item.publication_id) next = 'archive';
  else if (transitions[action]?.[0] === item.status) next = transitions[action][1];
  if (!next) throw new HttpError(409, 'Ce changement de statut est impossible pour la sélection');
  if (action === 'validate' && (b.missing.length || b.general == null)) throw new HttpError(409, 'Le bulletin contient des résultats incomplets');
  if (action === 'publish') {
    const code = randomBytes(16).toString('hex').toUpperCase();
    const id = Number(db.prepare('INSERT INTO bulletin_publications(record_id,code,payload) VALUES (?,?,?)').run(item.id, code, item.payload).lastInsertRowid);
    db.prepare('INSERT INTO bulletin_notices(publication_id,parent_id) SELECT ?,parent_id FROM student_parents WHERE student_id=?').run(id, item.student_id);
  }
  if (action === 'revoke') {
    if (!reason) throw new HttpError(400, 'Motif de révocation obligatoire');
    db.prepare("UPDATE bulletin_publications SET revoked_at=datetime('now'),reason=? WHERE record_id=? AND revoked_at IS NULL").run(reason, item.id);
  }
  db.prepare("UPDATE bulletin_records SET status=?,updated_at=datetime('now') WHERE id=?").run(next, item.id);
  audit(user, action, 'bulletin_records', item.id, { before: item.status, after: next, ...(reason ? { reason } : {}) });
}

export function publishedBulletin(user, student, semester, year) {
  const ids = visibleStudentIds(user);
  if (ids && !ids.includes(student)) return null;
  const item = db.prepare(`SELECT p.payload,p.code,p.published_at FROM bulletin_records r
    JOIN bulletin_publications p ON p.record_id=r.id AND p.revoked_at IS NULL
    WHERE r.student_id=? AND r.semester=? ${year ? 'AND r.year_id=?' : ''}
    ORDER BY (SELECT start_date FROM years WHERE id=r.year_id) DESC,r.year_id DESC LIMIT 1`).get(student, semester, ...(year ? [year] : []));
  return item ? { ...JSON.parse(item.payload), code: item.code, published_at: item.published_at } : null;
}

export function savedBulletin(user, student, semester, year) {
  if (bulletinFamily(user)) return publishedBulletin(user, student, semester, year);
  const schoolYear = year ?? db.prepare('SELECT c.year_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=?').get(student)?.year_id;
  const item = db.prepare('SELECT id FROM bulletin_records WHERE student_id=? AND semester=? AND year_id=?').get(student, semester, schoolYear ?? null);
  return item ? describe(lookup(user, item.id), user) : null;
}

export function previewBulletin(student, semester, year) {
  const row = db.prepare(`SELECT e.student_id,e.class_id,e.year_id FROM enrollments e JOIN students s ON s.id=e.student_id
    WHERE e.student_id=? AND e.status='inscrit' AND (CASE WHEN ? IS NULL THEN e.class_id=s.class_id ELSE e.year_id=? END)`)
    .get(student, year, year);
  return row ? draft(row, row.year_id, semester, prepareClass(row.class_id, semester), null) : null;
}

export function seedPublishedExamples() {
  const director = db.prepare("SELECT id,role FROM users WHERE role='directeur' ORDER BY id LIMIT 1").get();
  const rows = db.prepare(`SELECT e.* FROM enrollments e JOIN years y ON y.id=e.year_id AND y.current=1
    JOIN users u ON u.role='parent' JOIN student_parents sp ON sp.parent_id=u.ref_id AND sp.student_id=e.student_id
    WHERE e.status='inscrit' AND u.id=(SELECT MIN(id) FROM users WHERE role='parent')`).all();
  for (const row of rows) {
    const payload = previewBulletin(row.student_id, 1, row.year_id);
    if (!director || !payload || payload.missing.length || payload.general == null) continue;
    const result = db.prepare("INSERT OR IGNORE INTO bulletin_records(student_id,year_id,semester,class_id,status,payload) VALUES (?,?,1,?,'brouillon',?)")
      .run(row.student_id,row.year_id,row.class_id,JSON.stringify(payload));
    if (result.changes) for (const step of ['validate','publish']) changeStatus(lookup(director,Number(result.lastInsertRowid)),step,director);
  }
}

export function verifyBulletin(code) {
  const item = db.prepare('SELECT payload,published_at FROM bulletin_publications WHERE code=? AND revoked_at IS NULL').get(code);
  if (!item) return { valid: false };
  const b = JSON.parse(item.payload);
  return { valid: true, type: 'bulletin', label: b.semester ? 'Bulletin — semestre ' + b.semester : 'Bulletin annuel',
    issued_on: item.published_at.slice(0, 10), school: b.school.name };
}

export function registerBulletins(api) {
  const route = (handler) => async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    try { await handler(req, res); } catch (error) { sendErr(res, error); }
  };
  const deny = () => { throw new HttpError(403, 'Accès refusé'); };
  api.get('/bulletin-records/options', route((req, res) => {
    const { sql, args } = scope(req.user, 'c.id', 'e.student_id');
    const scoped = req.user.role === 'enseignant' ? 'WHERE ' + sql : bulletinFamily(req.user)
      ? `WHERE EXISTS (SELECT 1 FROM bulletin_records e JOIN bulletin_publications p ON p.record_id=e.id AND p.revoked_at IS NULL WHERE e.class_id=c.id AND ${sql})` : '';
    const classes = db.prepare(`SELECT c.id,c.name,c.year_id,l.id level_id,l.name level,l.name_ar,l.cycle
      FROM classes c JOIN levels l ON l.id=c.level_id ${scoped} ORDER BY l.position,c.name`).all(...args);
    const years = db.prepare('SELECT id,label,current FROM years ORDER BY start_date DESC,id DESC').all();
    const notices = req.user.role === 'parent' ? db.prepare(`SELECT r.id,r.year_id,r.semester,p.published_at,p.id publication_id,n.read_at,y.label year
      FROM bulletin_notices n JOIN bulletin_publications p ON p.id=n.publication_id
      JOIN bulletin_records r ON r.id=p.record_id JOIN student_parents sp ON sp.student_id=r.student_id AND sp.parent_id=n.parent_id
      JOIN years y ON y.id=r.year_id WHERE n.parent_id=? AND p.revoked_at IS NULL AND n.read_at IS NULL
      ORDER BY p.id DESC`).all(req.user.ref_id) : [];
    res.json({ classes, years, notices });
  }));
  api.get('/bulletin-records/templates', route((req, res) => {
    if (!direction(req.user)) return deny();
    res.json(Object.fromEntries(cycles.map((cycle) => [cycle, template(cycle)])));
  }));
  api.put('/bulletin-records/templates/:cycle', route((req, res) => {
    if (!direction(req.user)) return deny();
    const cycle = req.params.cycle;
    const value = config(cycle, req.body || {});
    tx(() => {
      setSetting(key(cycle), JSON.stringify(value));
      audit(req.user, 'template', 'bulletin_records', null, { cycle });
    });
    res.json(value);
  }));
  api.get('/bulletin-records', route((req, res) => {
    const rows = roster(req.user, req.query).map(({ payload, ...row }) => {
      const b = payload ? JSON.parse(payload) : null;
      return { ...row, general: b?.general ?? null, rank: b?.rank ?? null, mention: b?.mention || '', mention_ar: b?.mention_ar || '',
        missing: b?.missing?.reduce((n, m) => n + m.count, 0) || 0 };
    });
    const counts = { pending: 0, incomplet: 0, valide: 0, publie: 0 };
    for (const row of rows) {
      if (!row.status) counts.pending++;
      else if (row.status in counts) counts[row.status]++;
    }
    const sort = ['last_name', 'massar', 'class_name', 'general', 'rank', 'mention', 'status'].includes(req.query.sort) ? req.query.sort : 'last_name';
    const order = req.query.dir === 'desc' ? -1 : 1;
    rows.sort((a, b) => {
      const x = a[sort], y = b[sort];
      const n = x == null ? Number(y != null) : y == null ? -1 : order * (typeof x === 'number' ? x - y : x.localeCompare(y, 'fr'));
      return n || a.last_name.localeCompare(b.last_name, 'fr') || a.first_name.localeCompare(b.first_name, 'fr') || a.student_id - b.student_id;
    });
    if (req.query.picker === '1') return res.json({ rows: rows.filter((row) => row.id) });
    const offset = Math.max(0, Math.trunc(Number(req.query.offset)) || 0);
    res.json({ rows: rows.slice(offset, offset + 25), total: rows.length, counts, pageSize: 25 });
  }));
  api.post('/bulletin-records/actions', route((req, res) => {
    const { action, filters = {}, reason } = req.body || {};
    if (action === 'generate' ? !staff(req.user) : !direction(req.user)) return deny();
    if (!['generate', 'validate', 'publish', 'revoke', 'archive'].includes(action)) throw new HttpError(400, 'Action invalide');
    const { year, sem } = filter(req.user, filters);
    const rows = selected(req, filters);
    if (!rows.length) throw new HttpError(400, 'Aucun bulletin dans la sélection');
    const changed = tx(() => {
      let count = 0;
      const cache = new Map();
      for (const row of rows) {
        const item = row.id ? lookup(req.user, row.id) : null;
        if (action !== 'generate') {
          if (!item) throw new HttpError(409, 'Générez les bulletins avant de changer leur statut');
          if (action === 'validate' && item.status === 'brouillon') {
            if (!cache.has(row.class_id)) cache.set(row.class_id, prepareClass(row.class_id, sem));
            const current = draft(row, year, sem, cache.get(row.class_id), item);
            item.payload = JSON.stringify(current);
            db.prepare('UPDATE bulletin_records SET payload=?,class_id=? WHERE id=?').run(item.payload, row.class_id, item.id);
          }
          changeStatus(item, action, req.user, tidy(reason));
        } else {
          if (item && !['brouillon', 'incomplet'].includes(item.status)) continue;
          if (!cache.has(row.class_id)) cache.set(row.class_id, prepareClass(row.class_id, sem));
          const b = draft(row, year, sem, cache.get(row.class_id), item);
          const status = b.missing.length || b.general == null ? 'incomplet' : 'brouillon';
          const record = db.prepare(`INSERT INTO bulletin_records(student_id,year_id,semester,class_id,status,payload) VALUES (?,?,?,?,?,?)
            ON CONFLICT(student_id,year_id,semester) DO UPDATE SET class_id=excluded.class_id,status=excluded.status,payload=excluded.payload,updated_at=datetime('now')
            RETURNING id`).get(row.student_id, year, sem, row.class_id, status, JSON.stringify(b));
          audit(req.user, 'generate', 'bulletin_records', record.id, { status });
        }
        count++;
      }
      return count;
    });
    res.json({ changed });
  }));
  api.post('/bulletin-records/export', route(async (req, res) => {
    const rows = selected(req, req.body?.filters || {}).filter((row) => row.id);
    if (!rows.length) throw new HttpError(400, 'Aucun bulletin généré dans la sélection');
    const docs = rows.map((row) => describe(lookup(req.user, row.id), req.user));
    const origin = verificationOrigin(req);
    if (req.body?.format === 'preview') res.json(docs);
    else if (req.body?.format === 'pdf') res.type('pdf').attachment('bulletins-classe.pdf').send(await bulletinPdf(docs, origin));
    else res.type('application/zip').attachment('bulletins.zip').send(await bulletinZip(docs, origin));
  }));
  api.get('/bulletin-records/:id/pdf', route(async (req, res) => {
    const item = lookup(req.user, Number(req.params.id), Number(req.query.publication) || null);
    const report = describe(item, req.user);
    const origin = verificationOrigin(req);
    const data = await frozenBulletin(report, origin, () => bulletinPdf([report], origin));
    res.type('pdf').set('Content-Disposition', `${req.query.download ? 'attachment' : 'inline'}; filename="bulletin-${item.id}.pdf"`).send(data);
  }));
  api.get('/bulletin-records/:id', route((req, res) => {
    res.json(describe(lookup(req.user, Number(req.params.id), Number(req.query.publication) || null), req.user));
  }));
  api.put('/bulletin-records/:id/comments', route((req, res) => {
    if (!staff(req.user) && req.user.role !== 'enseignant') return deny();
    tx(() => {
      const item = lookup(req.user, Number(req.params.id));
      if (!['brouillon', 'incomplet'].includes(item.status)) throw new HttpError(409, 'Le bulletin est verrouillé');
      const b = describe(item, req.user);
      const previous = db.prepare('SELECT 1 FROM bulletin_publications WHERE record_id=?').get(item.id);
      const reason = tidy(req.body?.reason);
      if (previous && !reason) throw new HttpError(400, 'Motif de correction obligatoire');
      const input = req.body?.comments || {};
      const subjects = new Map(b.lines.map((line) => [String(line.subject_id), line]));
      for (const [id, comment] of Object.entries(input)) {
        if (!subjects.has(id)) throw new HttpError(400, 'Matière inconnue');
        if (b.assigned && !b.assigned.includes(Number(id))) return deny();
        subjects.get(id).comment = tidy(comment);
      }
      const data = JSON.parse(item.payload);
      data.lines = b.lines;
      if (staff(req.user)) {
        data.appreciation = tidy(req.body?.appreciation);
        data.decision = tidy(req.body?.decision);
      }
      db.prepare("UPDATE bulletin_records SET payload=?,updated_at=datetime('now') WHERE id=?").run(JSON.stringify(data), item.id);
      audit(req.user, 'comments', 'bulletin_records', item.id, { fields: Object.keys(input), reason });
    });
    res.json({ ok: true });
  }));
  api.post('/bulletin-records/:id/read', route((req, res) => {
    if (req.user.role !== 'parent') return deny();
    const item = lookup(req.user, Number(req.params.id));
    db.prepare("UPDATE bulletin_notices SET read_at=COALESCE(read_at,datetime('now')) WHERE publication_id=? AND parent_id=?")
      .run(item.publication_id, req.user.ref_id);
    res.json({ ok: true });
  }));
  api.post('/bulletin-records/:id/ack', route((req, res) => {
    if (req.user.role !== 'parent') return deny();
    const item = lookup(req.user, Number(req.params.id));
    const u = db.prepare('SELECT password_hash FROM users WHERE id=?').get(req.user.id);
    if (!verifyPassword(String(req.body?.password || ''), u.password_hash)) throw new HttpError(400, 'Mot de passe incorrect');
    db.prepare("UPDATE bulletin_notices SET read_at=COALESCE(read_at,datetime('now')),ack_at=COALESCE(ack_at,datetime('now')) WHERE publication_id=? AND parent_id=?")
      .run(item.publication_id, req.user.ref_id);
    audit(req.user, 'ack-bulletin', 'bulletin_records', item.id, { publication_id: item.publication_id });
    res.json({ ok: true });
  }));
}

export function verificationOrigin(req) {
  return req.protocol + '://' + req.get('host');
}
