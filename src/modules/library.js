import { db, tx } from '../db.js';
import { can, audit } from '../auth.js';
import { err, HttpError, isDate, pageParams, sendErr, round2 } from '../core.js';
import { getSetting, setSetting } from '../settings.js';
import { sendLibraryNotice } from './messaging.js';

const read = (u) => can(u, 'loans', 'read');
const write = (u) => can(u, 'loans', 'write');
const direct = (u) => ['admin', 'directeur'].includes(u.role);
const borrowers = { student: 'students', teacher: 'teachers', staff: 'staff' };
const kinds = Object.keys(borrowers);
const conditions = ['available', 'damaged', 'lost'];
const prefix = { student: 'EL', teacher: 'ENS', staff: 'PER' };
const roleRule = { student: { days: 14, max: 3 }, teacher: { days: 30, max: 6 }, staff: { days: 30, max: 5 } };
const defaults = { rules: roleRule, holdDays: 3, reminderEvery: 3, channels: [], latePerDay: 0, lostFee: 0 };
const settings = () => ({ ...defaults, ...JSON.parse(getSetting('library-settings', '{}')) });
const one = (sql, ...args) => db.prepare(sql).get(...args);
const all = (sql, ...args) => db.prepare(sql).all(...args);
const fail = (status, text) => { throw new HttpError(status, text); };
const schoolDay = () => new Intl.DateTimeFormat('fr-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Africa/Casablanca' })
  .formatToParts().filter((p) => p.type !== 'literal').reduce((p, { type, value }) => ({ ...p, [type]: value }), {});
const today = () => { const d = schoolDay(); return [d.year, d.month, d.day].join('-'); };
const addDays = (date, count) => new Date(Date.parse(date) + count * 86400000).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const digits = (copyId) => String(copyId).padStart(10, '0');
const idOf = (value) => {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) fail(400, 'Identifiant invalide');
  return id;
};
const whole = (value, low, high, label) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < low || n > high) fail(400, label + ' : valeur invalide');
  return n;
};
const date = (value, label) => {
  if (!isDate(value) || addDays(value, 0) !== value) fail(400, label + ' : date invalide');
  return value;
};
const text = (value, max, required = false) => {
  if (value != null && typeof value !== 'string') fail(400, 'Texte invalide');
  const clean = value?.trim() || '';
  if (clean.length > max || (required && !clean)) fail(400, 'Champ requis ou texte trop long');
  return clean || null;
};
const bookById = (value) => one('SELECT * FROM books WHERE id=?', idOf(value)) || fail(404, 'Livre introuvable');
const copyById = (value) => one('SELECT * FROM library_copies WHERE id=?', idOf(value)) || fail(404, 'Exemplaire introuvable');
const openCopy = (copy) => one('SELECT id FROM loans WHERE copy_id=? AND returned_on IS NULL', copy);
const readyCopy = (copy) => one("SELECT * FROM library_reservations WHERE copy_id=? AND status='ready'", copy);
const log = (u, action, book, details) => audit(u, action, 'library', book, details);

function person(type, id, active = false) {
  if (!kinds.includes(type)) fail(400, 'Type d’emprunteur invalide');
  const table = borrowers[type];
  const row = one(`SELECT id,first_name,last_name FROM ${table} WHERE id=?
    ${active ? (type === 'student' ? "AND status='inscrit'" : 'AND active=1') : ''}`, idOf(id));
  if (!row) fail(404, 'Emprunteur introuvable ou inactif');
  return row;
}

function categories(value) {
  if (!value) return null;
  return one('SELECT name FROM library_categories WHERE name=? COLLATE NOCASE', value)?.name || fail(400, 'Catégorie introuvable');
}

function addCopies(book, count) {
  const insert = db.prepare('INSERT INTO library_copies(book_id) VALUES (?)');
  for (let i = 0; i < count; i++) insert.run(book);
  syncStock(book);
}

function syncStock(book) {
  db.prepare('UPDATE books SET copies=(SELECT count(*) FROM library_copies WHERE book_id=? AND archived_at IS NULL) WHERE id=?').run(book, book);
}

export const legacyBookRules = {
  beforeInsert(data) {
    data.copies = whole(data.copies ?? 1, 0, 1000, 'Exemplaires');
    if (data.category) db.prepare('INSERT OR IGNORE INTO library_categories(name) VALUES (?)').run(data.category);
  },
  afterInsert(id, data) { addCopies(id, data.copies); },
  beforeUpdate(data, existing) {
    if (existing.archived_at) fail(409, 'Restaurez le livre pour le modifier');
    if (data.copies != null && whole(data.copies, 0, 1000, 'Exemplaires') !== existing.copies) {
      fail(409, 'Modifiez le stock depuis le dossier des exemplaires');
    }
    if ('copies' in data) data.copies = existing.copies;
    if (data.category) db.prepare('INSERT OR IGNORE INTO library_categories(name) VALUES (?)').run(data.category);
  },
  beforeDelete() { fail(409, 'Archivez le livre pour conserver son historique'); },
};

function bookData(body) {
  const isbn = text(body.isbn, 24)?.replace(/[ -]/g, '').toUpperCase() || null;
  if (isbn && !/^(?:[0-9]{9}[0-9X]|[0-9]{13})$/.test(isbn)) fail(400, 'ISBN à 10 ou 13 caractères requis');
  const cover = text(body.cover, 240000);
  if (cover) {
    const format = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(cover);
    if (!format) fail(400, 'Couverture PNG ou JPG invalide');
    const data = Buffer.from(format[2], 'base64');
    if (format[1] === 'png' ? data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' : data.subarray(0, 3).toString('hex') !== 'ffd8ff') {
      fail(400, 'Couverture PNG ou JPG invalide');
    }
  }
  return {
    title: text(body.title, 200, true), author: text(body.author, 200), isbn, publisher: text(body.publisher, 120),
    published_year: body.published_year ? whole(body.published_year, 1, Number(today().slice(0, 4)) + 1, 'Année') : null,
    category: categories(text(body.category, 60)), language: text(body.language, 40), cover, location: text(body.location, 100),
  };
}

function insertBook(body, user) {
  const data = bookData(body);
  if (data.isbn && one("SELECT id FROM books WHERE upper(replace(replace(isbn,'-',''),' ',''))=?", data.isbn)) fail(409, 'ISBN déjà présent');
  const keys = Object.keys(data);
  const id = Number(db.prepare(`INSERT INTO books(${keys.join(',')},copies) VALUES (${keys.map(() => '?').join(',')},0)`)
    .run(...Object.values(data)).lastInsertRowid);
  addCopies(id, whole(body.copies ?? 1, 0, 1000, 'Exemplaires'));
  log(user, 'create-book', id);
  return id;
}

const available = (c) => `${c}.condition='available' AND ${c}.archived_at IS NULL
  AND NOT EXISTS (SELECT 1 FROM loans l WHERE l.copy_id=${c}.id AND l.returned_on IS NULL)
  AND NOT EXISTS (SELECT 1 FROM library_reservations r WHERE r.copy_id=${c}.id AND r.status='ready')`;
const firstAvailable = (book) => one(`SELECT c.id FROM library_copies c WHERE c.book_id=? AND ${available('c')} ORDER BY c.id LIMIT 1`, book);
function allocate(book, now = today()) {
  if (one('SELECT archived_at FROM books WHERE id=?', book)?.archived_at) return;
  db.prepare(`UPDATE library_reservations SET status='expired',closed_at=datetime('now')
    WHERE book_id=? AND status='ready' AND ready_until<?`).run(book, now);
  const queue = all("SELECT * FROM library_reservations WHERE book_id=? AND status='waiting' ORDER BY id", book);
  for (const request of queue) {
    const copy = firstAvailable(book);
    if (!copy) break;
    db.prepare("UPDATE library_reservations SET status='ready',copy_id=?,ready_until=? WHERE id=?")
      .run(copy.id, addDays(now, settings().holdDays - 1), request.id);
  }
}

function maintain() {
  tx(() => {
    for (const r of all("SELECT DISTINCT book_id FROM library_reservations WHERE status IN ('waiting','ready')")) allocate(r.book_id);
  });
}

const copyRows = (book) => all(`SELECT c.id,c.book_id,c.condition,c.archived_at,b.title,
  CASE WHEN c.archived_at IS NOT NULL OR b.archived_at IS NOT NULL THEN 'archived'
    WHEN EXISTS (SELECT 1 FROM loans l WHERE l.copy_id=c.id AND l.returned_on IS NULL) THEN 'loaned'
    WHEN EXISTS (SELECT 1 FROM library_reservations r WHERE r.copy_id=c.id AND r.status='ready') THEN 'reserved'
    ELSE c.condition END status
  FROM library_copies c JOIN books b ON b.id=c.book_id ${book ? 'WHERE c.book_id=?' : ''} ORDER BY b.title,c.id`, ...(book ? [book] : []))
  .map((c) => ({ ...c, barcode: digits(c.id) }));

function catalogue(query, paginate = true) {
  const where = [], args = [];
  for (const col of ['category', 'language']) if (query[col]) { where.push('b.' + col + '=? COLLATE NOCASE'); args.push(text(query[col], 100)); }
  if (query.status !== 'all') where.push(query.status === 'archived' ? 'b.archived_at IS NOT NULL' : 'b.archived_at IS NULL');
  if (query.q) {
    where.push("(instr(lower(b.title),lower(?)) OR instr(lower(b.author),lower(?)) OR instr(b.isbn,?))");
    args.push(...Array(3).fill(text(query.q, 120)));
  }
  const filter = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const cols = ['title','author','isbn','category','language','copies','available'];
  const sort = cols.includes(query.sort) ? query.sort : 'title';
  const order = query.dir === 'desc' ? 'DESC' : 'ASC';
  const { limit, offset } = pageParams({ query }, 100, 25);
  const rows = all(`SELECT b.id,b.title,b.author,b.isbn,b.category,b.language,b.publisher,b.published_year,b.location,b.copies,b.archived_at,
    CASE WHEN b.archived_at IS NOT NULL THEN 0 ELSE (
      SELECT count(*) FROM library_copies c WHERE c.book_id=b.id AND ${available('c')}) END available
    FROM books b ${filter} ORDER BY ${sort} COLLATE NOCASE ${order}, b.id ${paginate ? 'LIMIT ? OFFSET ?' : ''}`, ...args, ...(paginate ? [limit, offset] : []));
  return { rows, total: paginate ? one('SELECT count(*) n FROM books b ' + filter, ...args).n : rows.length, offset, size: limit };
}

const loanSelect = `SELECT l.*,b.title,
  CASE WHEN l.student_id IS NOT NULL THEN 'student' WHEN l.teacher_id IS NOT NULL THEN 'teacher' ELSE 'staff' END borrower_type,
  COALESCE(l.student_id,l.teacher_id,l.staff_id) borrower_id,
  COALESCE(s.first_name||' '||s.last_name,t.first_name||' '||t.last_name,p.first_name||' '||p.last_name) borrower,
  s.first_name||' '||s.last_name student,t.first_name||' '||t.last_name teacher,
  CASE WHEN l.lost_on IS NOT NULL THEN 'lost' WHEN l.returned_on IS NOT NULL THEN 'returned' WHEN l.due_on<? THEN 'overdue' ELSE 'open' END status
  FROM loans l JOIN books b ON b.id=l.book_id
  LEFT JOIN students s ON s.id=l.student_id LEFT JOIN teachers t ON t.id=l.teacher_id LEFT JOIN staff p ON p.id=l.staff_id`;

function loanRows(user, query = {}, id = null, paginate = true) {
  const where = [], args = [];
  const col = (field, column) => { if (query[field]) { where.push(column + '=?'); args.push(idOf(query[field])); } };
  col('book_id', 'l.book_id');
  if (query.status === 'active') where.push('l.returned_on IS NULL');
  if (id) { where.push('l.id=?'); args.push(id); }
  if (user.role === 'enseignant') { where.push('l.teacher_id=?'); args.push(user.ref_id); }
  if (query.borrower_id && kinds.includes(query.borrower_type)) col('borrower_id', 'l.' + query.borrower_type + '_id');
  if (query.barcode) col('barcode', 'l.copy_id');
  if (query.q) {
    const q = text(query.q, 120);
    where.push("(instr(lower(b.title),lower(?)) OR instr(lower(coalesce(s.first_name||' '||s.last_name,t.first_name||' '||t.last_name,p.first_name||' '||p.last_name,'')),lower(?)))");
    args.push(q,q);
  }
  const { limit, offset } = pageParams({ query }, 500, 25);
  const sql = `SELECT * FROM (${loanSelect} ${where.length ? 'WHERE ' + where.join(' AND ') : ''}) t
    ${['open','overdue','returned','lost'].includes(query.status) ? 'WHERE t.status=?' : ''}`;
  const values = [today(), ...args, ...(['open','overdue','returned','lost'].includes(query.status) ? [query.status] : [])];
  const rows = all(sql + ` ORDER BY (returned_on IS NULL) DESC,due_on,id DESC ${paginate ? 'LIMIT ? OFFSET ?' : ''}`,
    ...values, ...(paginate ? [limit, offset] : [])).map((r) => ({ ...r, barcode: r.copy_id ? digits(r.copy_id) : null }));
  return { rows, total: paginate ? one('SELECT count(*) n FROM (' + sql + ')', ...values).n : rows.length, offset, size: limit };
}

function reservationRows(user, query = {}) {
  const clauses = [], args = [];
  if (user.role === 'enseignant') { clauses.push("r.borrower_type='teacher' AND r.borrower_id=?"); args.push(user.ref_id); }
  if (query.book_id) { clauses.push('r.book_id=?'); args.push(idOf(query.book_id)); }
  if (['waiting','ready','fulfilled','expired','cancelled'].includes(query.status)) { clauses.push('r.status=?'); args.push(query.status); }
  const { limit, offset } = pageParams({ query }, 100, 25);
  const where = clauses.length ? 'WHERE ' + clauses.join(' AND ') : '';
  const rows = all(`SELECT r.*,b.title,coalesce(s.first_name||' '||s.last_name,t.first_name||' '||t.last_name,p.first_name||' '||p.last_name) borrower,
    CASE WHEN r.status='waiting' THEN (
      SELECT count(*) FROM library_reservations q WHERE q.book_id=r.book_id AND q.status='waiting' AND q.id<=r.id
    ) END position
    FROM library_reservations r JOIN books b ON b.id=r.book_id
    LEFT JOIN students s ON r.borrower_type='student' AND r.borrower_id=s.id
    LEFT JOIN teachers t ON r.borrower_type='teacher' AND r.borrower_id=t.id
    LEFT JOIN staff p ON r.borrower_type='staff' AND r.borrower_id=p.id
    ${where} ORDER BY CASE r.status WHEN 'ready' THEN 0 WHEN 'waiting' THEN 1 ELSE 2 END,r.id LIMIT ? OFFSET ?`, ...args, limit, offset);
  return { rows, total: one('SELECT count(*) n FROM library_reservations r ' + where, ...args).n, offset, size: limit };
}

function checkout(body, user) {
  if (!body.borrower_type && ['student_id','teacher_id','staff_id'].filter((key) => body[key]).length !== 1) {
    fail(400, 'Choisissez un seul emprunteur');
  }
  const type = body.borrower_type || (body.student_id ? 'student' : body.teacher_id ? 'teacher' : 'staff');
  const borrower = person(type, body.borrower_id || body[type + '_id'], true).id;
  const loaned = date(body.loaned_on || today(), 'Prêt');
  const due = date(body.due_on, 'Échéance');
  const rule = settings().rules[type];
  if (loaned > today() || due < loaned || daysBetween(loaned, due) > rule.days) fail(400, 'Échéance hors de la durée autorisée');
  return tx(() => {
    const specified = body.barcode || body.copy_id;
    const copy = specified ? copyById(specified) : null;
    const book = bookById(copy?.book_id ?? body.book_id);
    if (body.book_id && Number(body.book_id) !== book.id) fail(400, 'Cette étiquette correspond à un autre livre');
    if (book.archived_at) fail(409, 'Livre archivé');
    const open = one(`SELECT count(*) n FROM loans WHERE ${type}_id=? AND returned_on IS NULL`, borrower).n;
    if (open >= rule.max) fail(409, 'Nombre maximal de prêts atteint');
    allocate(book.id);
    const held = one("SELECT * FROM library_reservations WHERE book_id=? AND borrower_type=? AND borrower_id=? AND status='ready'", book.id, type, borrower);
    const chosen = copy || (held ? copyById(held.copy_id) : firstAvailable(book.id));
    if (!chosen || chosen.archived_at || chosen.condition && chosen.condition !== 'available' || openCopy(chosen.id)) fail(409, 'Exemplaire indisponible');
    const hold = readyCopy(chosen.id);
    if (hold && hold.id !== held?.id) fail(409, 'Cet exemplaire est réservé à un autre emprunteur');
    if (held && held.copy_id !== chosen.id) fail(409, 'Utilisez l’exemplaire attribué à cette réservation');
    const id = Number(db.prepare(`INSERT INTO loans(book_id,copy_id,${type}_id,loaned_on,due_on) VALUES (?,?,?,?,?)`)
      .run(book.id, chosen.id, borrower, loaned, due).lastInsertRowid);
    if (hold) db.prepare("UPDATE library_reservations SET status='fulfilled',closed_at=datetime('now') WHERE id=?").run(hold.id);
    log(user, 'checkout', book.id, { loan_id: id, copy_id: chosen.id });
    return id;
  });
}

function closeLoan(id, body, user) {
  const condition = body.condition || 'available';
  if (!conditions.includes(condition)) fail(400, 'État de retour invalide');
  const returned = date(body.returned_on || today(), 'Retour');
  const note = text(body.note, 700);
  return tx(() => {
    const loan = one('SELECT * FROM loans WHERE id=? AND returned_on IS NULL', idOf(id));
    if (!loan) fail(404, 'Prêt introuvable ou déjà clôturé');
    if (returned < loan.loaned_on || returned > today()) fail(400, 'Date de retour hors de la période du prêt');
    const rules = settings();
    const penalty = round2(Math.max(0, daysBetween(loan.due_on, returned)) * rules.latePerDay + (condition === 'lost' ? rules.lostFee : 0));
    db.prepare('UPDATE loans SET returned_on=?,lost_on=?,return_condition=?,return_note=?,penalty=? WHERE id=?')
      .run(returned, condition === 'lost' ? returned : null, condition, note, penalty, loan.id);
    if (loan.copy_id) db.prepare('UPDATE library_copies SET condition=? WHERE id=?').run(condition, loan.copy_id);
    log(user, condition === 'lost' ? 'lost-loan' : 'return', loan.book_id, { loan_id: loan.id, condition, penalty });
    allocate(loan.book_id);
    return { ok: true, penalty };
  });
}

function stats(user) {
  const day = today();
  const own = user.role === 'enseignant' ? ' AND teacher_id=?' : '';
  const args = own ? [user.ref_id] : [];
  const totals = one(`SELECT (SELECT count(*) FROM books WHERE archived_at IS NULL) books,
    (SELECT count(*) FROM library_copies c JOIN books b ON b.id=c.book_id WHERE c.archived_at IS NULL AND b.archived_at IS NULL) copies,
    (SELECT count(*) FROM library_copies c JOIN books b ON b.id=c.book_id WHERE b.archived_at IS NULL AND ${available('c')}) available,
    (SELECT count(*) FROM loans WHERE returned_on IS NULL ${own}) open,
    (SELECT count(*) FROM loans WHERE returned_on IS NULL AND due_on<? ${own}) overdue,
    (SELECT count(*) FROM library_reservations WHERE status IN ('waiting','ready') ${own ? "AND borrower_type='teacher' AND borrower_id=?" : ''}) reservations`,
    ...args, day, ...args, ...args);
  const top = all(`SELECT b.title,count(l.id) count FROM books b JOIN loans l ON l.book_id=b.id
    ${own ? 'WHERE l.teacher_id=?' : ''} GROUP BY b.id ORDER BY count DESC,b.title LIMIT 8`, ...args);
  const monthly = all(`SELECT substr(loaned_on,1,7) month,count(*) count FROM loans
    WHERE loaned_on>=date(?,'start of month','-11 months') ${own} GROUP BY 1 ORDER BY 1`, day, ...args);
  return { totals, top, monthly, day };
}

function updateSettings(body) {
  const rules = {};
  for (const type of kinds) rules[type] = { days: whole(body.rules?.[type]?.days, 1, 365, 'Durée'),
    max: whole(body.rules?.[type]?.max, 1, 100, 'Limite') };
  const channels = body.channels;
  if (!Array.isArray(channels) || channels.some((c) => !['sms', 'whatsapp'].includes(c))) fail(400, 'Canaux invalides');
  const money = (n) => {
    if (!Number.isFinite(n) || n < 0 || n > 10000) fail(400, 'Pénalité invalide');
    return round2(n);
  };
  return { rules, channels: [...new Set(channels)], holdDays: whole(body.holdDays, 1, 30, 'Réservation'),
    reminderEvery: whole(body.reminderEvery, 1, 30, 'Relance'), latePerDay: money(body.latePerDay), lostFee: money(body.lostFee) };
}

export function seedLibraryInventory() {
  db.exec("INSERT OR IGNORE INTO library_categories SELECT DISTINCT trim(category) FROM books WHERE trim(category)<>''");
  for (const b of all('SELECT id,copies FROM books')) addCopies(b.id, b.copies);
  for (const l of all('SELECT id,book_id FROM loans WHERE returned_on IS NULL AND copy_id IS NULL ORDER BY id')) {
    let copy = firstAvailable(l.book_id);
    if (!copy) { addCopies(l.book_id, 1); copy = firstAvailable(l.book_id); }
    db.prepare('UPDATE loans SET copy_id=? WHERE id=?').run(copy.id, l.id);
  }
}

let processing = false;
export async function processLibraryNotices() {
  if (processing) return;
  processing = true;
  try {
    maintain();
    const config = settings();
    if (!config.channels.length) return;
    const day = today();
    const loans = all(`SELECT id,due_on,student_id,teacher_id,staff_id FROM loans
      WHERE returned_on IS NULL AND due_on<? AND (CAST(julianday(?) - julianday(due_on) AS INTEGER)-1) % ?=0`, day, day, config.reminderEvery);
    const holds = all("SELECT id,borrower_type,borrower_id,ready_until FROM library_reservations WHERE status='ready'");
    const notices = [
      ...loans.map((l) => ({ key: 'overdue:' + l.id + ':' + day, type: l.student_id ? 'student' : l.teacher_id ? 'teacher' : 'staff',
        id: l.student_id ?? l.teacher_id ?? l.staff_id, message: 'Un prêt de bibliothèque a dépassé son échéance (' + l.due_on + '). Merci de contacter la bibliothèque.' })),
      ...holds.map((h) => ({ key: 'ready:' + h.id, type: h.borrower_type, id: h.borrower_id,
        message: 'Votre réservation à la bibliothèque est disponible jusqu’au ' + h.ready_until + '.' })),
    ];
    for (const n of notices) for (const channel of config.channels) {
      if (!n.id) continue;
      const key = n.key + ':' + channel;
      const result = db.prepare('INSERT OR IGNORE INTO library_notices(key) VALUES (?)').run(key);
      if (result.changes) await sendLibraryNotice(n.type, n.id, channel, n.message);
    }
  } finally { processing = false; }
}

export function registerLibrary(api) {
  const route = (permission, handler) => async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    if (!permission(req.user)) return err(res, 403, 'Accès refusé');
    try { await handler(req, res); } catch (error) { sendErr(res, error); }
  };
  const put = (path, handler, perm = write) => api.put(path, route(perm, handler));
  const post = (path, handler, perm = write) => api.post(path, route(perm, handler));
  const get = (path, handler, perm = read) => api.get(path, route(perm, handler));
  get('/library/options', (req, res) => {
    maintain();
    const cfg = settings();
    res.json({ categories: all('SELECT name FROM library_categories ORDER BY name').map((c) => c.name),
      languages: all("SELECT DISTINCT language FROM books WHERE trim(language)<>'' ORDER BY language").map((l) => l.language),
      ...stats(req.user), rules: cfg.rules, settings: direct(req.user) ? cfg : null,
      school: one('SELECT name,phone FROM school WHERE id=1') || {} });
  });
  get('/library/catalog', (req, res) => { maintain(); res.json(catalogue(req.query)); });
  get('/library/catalog/export', (req, res) => { maintain(); res.json(catalogue(req.query, false).rows); });
  get('/library/inventory', (req, res) => { maintain(); res.json(copyRows()); });
  get('/library/borrowers', (req, res) => {
    const type = req.query.type;
    if (!kinds.includes(type)) fail(400, 'Type d’emprunteur invalide');
    const q = text(req.query.q, 80) || '';
    const id = Number(q.toUpperCase().replace(new RegExp('^' + prefix[type] + '-'), '')) || 0;
    const massar = type === 'student' ? "OR instr(lower(coalesce(massar,'')),lower(?))" : '';
    const rows = all(`SELECT id,first_name,last_name ${type === 'student' ? ',massar' : ''} FROM ${borrowers[type]}
      WHERE (${type === 'student' ? "status='inscrit'" : 'active=1'})
        AND (id=? OR instr(lower(first_name||' '||last_name),lower(?)) OR instr(lower(last_name||' '||first_name),lower(?)) ${massar})
      ORDER BY last_name,first_name LIMIT 40`, id, q, q, ...(massar ? [q] : []));
    res.json(rows.map((row) => ({ ...row, matricule: prefix[type] + '-' + String(row.id).padStart(6, '0') })));
  }, write);
  get('/library/books/:id', (req, res) => {
    maintain();
    const book = bookById(req.params.id);
    const history = write(req.user) ? all(`SELECT a.action,a.at,a.detail,u.name actor FROM audit_log a
      LEFT JOIN users u ON u.id=a.user_id WHERE a.entity='library' AND a.entity_id=? ORDER BY a.id DESC LIMIT 200`, book.id) : [];
    res.json({ book, copies: copyRows(book.id), history });
  });
  post('/library/books', (req, res) => res.status(201).json({ id: tx(() => insertBook(req.body || {}, req.user)) }));
  put('/library/books/:id', (req, res) => {
    tx(() => {
      const b = bookById(req.params.id);
      if (b.archived_at) fail(409, 'Restaurez le livre pour le modifier');
      const data = bookData(req.body || {});
      if (data.isbn && one("SELECT id FROM books WHERE id<>? AND upper(replace(replace(isbn,'-',''),' ',''))=?", b.id, data.isbn)) fail(409, 'ISBN déjà présent');
      db.prepare('UPDATE books SET ' + Object.keys(data).map((k) => k + '=?').join(',') + ' WHERE id=?').run(...Object.values(data), b.id);
      log(req.user, 'update-book', b.id, { fields: Object.keys(data).filter((k) => b[k] !== data[k]) });
    });
    res.json({ ok: true });
  });
  post('/library/books/:id/archive', (req, res) => {
    tx(() => {
      const b = bookById(req.params.id);
      allocate(b.id);
      const archive = req.body?.archive !== false;
      if (archive && (one('SELECT id FROM loans WHERE book_id=? AND returned_on IS NULL', b.id) ||
        one("SELECT id FROM library_reservations WHERE book_id=? AND status IN ('waiting','ready')", b.id))) fail(409, 'Des prêts ou réservations sont encore actifs');
      db.prepare("UPDATE books SET archived_at=CASE WHEN ? THEN COALESCE(archived_at,datetime('now')) ELSE NULL END WHERE id=?").run(Number(archive), b.id);
      log(req.user, archive ? 'archive-book' : 'restore-book', b.id);
    });
    res.json({ ok: true });
  });
  post('/library/books/:id/copies', (req, res) => {
    tx(() => {
      const b = bookById(req.params.id);
      if (b.archived_at) fail(409, 'Livre archivé');
      const count = whole(req.body?.count, 1, 100, 'Exemplaires');
      addCopies(b.id, count);
      allocate(b.id);
      log(req.user, 'add-copies', b.id, { count });
    });
    res.status(201).json({ ok: true });
  });
  put('/library/copies/:id', (req, res) => {
    tx(() => {
      const c = copyById(req.params.id);
      if (bookById(c.book_id).archived_at) fail(409, 'Livre archivé');
      if (openCopy(c.id)) fail(409, 'Cet exemplaire est actuellement emprunté');
      if (readyCopy(c.id)) fail(409, 'Annulez la réservation avant de modifier l’exemplaire');
      const condition = req.body?.condition || c.condition;
      if (!conditions.includes(condition)) fail(400, 'État invalide');
      const archived = typeof req.body?.archived === 'boolean' ? req.body.archived : !!c.archived_at;
      db.prepare("UPDATE library_copies SET condition=?,archived_at=CASE WHEN ? THEN COALESCE(archived_at,datetime('now')) ELSE NULL END WHERE id=?")
        .run(condition, Number(archived), c.id);
      syncStock(c.book_id);
      allocate(c.book_id);
      log(req.user, 'copy-state', c.book_id, { copy_id: c.id, before: c.condition, condition, archived });
    });
    res.json({ ok: true });
  });
  get('/library/loans', (req, res) => res.json(loanRows(req.user, req.query)));
  get('/library/loans/:id', (req, res) => res.json(loanRows(req.user, {}, idOf(req.params.id)).rows[0] || fail(404, 'Prêt introuvable')));
  post('/library/loans', (req, res) => res.status(201).json({ id: checkout(req.body || {}, req.user) }));
  post('/library/loans/:id/return', (req, res) => res.json(closeLoan(req.params.id, req.body || {}, req.user)));
  post('/library/loans/:id/extend', (req, res) => {
    tx(() => {
      const item = loanRows(req.user, {}, idOf(req.params.id)).rows[0];
      if (!item || item.returned_on) fail(404, 'Prêt en cours introuvable');
      if (item.status === 'overdue') fail(409, 'Un prêt en retard ne peut pas être prolongé');
      allocate(item.book_id);
      if (one("SELECT id FROM library_reservations WHERE book_id=? AND status IN ('waiting','ready')", item.book_id)) fail(409, 'Ce titre fait l’objet de réservations');
      const due = date(req.body?.due_on, 'Échéance');
      if (due <= item.due_on || due > addDays(today(), settings().rules[item.borrower_type].days)) fail(400, 'Échéance de prolongation invalide');
      db.prepare('UPDATE loans SET due_on=? WHERE id=?').run(due, item.id);
      log(req.user, 'extend', item.book_id, { loan_id: item.id, before: item.due_on, after: due });
    });
    res.json({ ok: true });
  });
  get('/library/reservations', (req, res) => { maintain(); res.json(reservationRows(req.user, req.query)); });
  post('/library/reservations', (req, res) => {
    const id = tx(() => {
      const body = req.body || {};
      const b = bookById(body.book_id);
      if (b.archived_at) fail(409, 'Livre archivé');
      const p = person(body.borrower_type, body.borrower_id, true);
      allocate(b.id);
      if (firstAvailable(b.id)) fail(409, 'Un exemplaire est disponible : enregistrez directement un prêt');
      const r = db.prepare('INSERT INTO library_reservations(book_id,borrower_type,borrower_id) VALUES (?,?,?)').run(b.id, body.borrower_type, p.id);
      log(req.user, 'reserve', b.id, { reservation_id: Number(r.lastInsertRowid) });
      return Number(r.lastInsertRowid);
    });
    res.status(201).json({ id });
  });
  post('/library/reservations/:id/cancel', (req, res) => {
    tx(() => {
      const r = one("SELECT * FROM library_reservations WHERE id=? AND status IN ('waiting','ready')", idOf(req.params.id));
      if (!r) fail(404, 'Réservation active introuvable');
      db.prepare("UPDATE library_reservations SET status='cancelled',closed_at=datetime('now') WHERE id=?").run(r.id);
      allocate(r.book_id);
      log(req.user, 'cancel-reservation', r.book_id, { reservation_id: r.id });
    });
    res.json({ ok: true });
  });
  put('/library/settings', (req, res) => {
    const cfg = updateSettings(req.body || {});
    tx(() => { setSetting('library-settings', JSON.stringify(cfg)); log(req.user, 'settings', null); });
    res.json(cfg);
  }, direct);
  post('/library/categories', (req, res) => {
    const name = text(req.body?.name, 60, true);
    db.prepare('INSERT INTO library_categories(name) VALUES (?)').run(name);
    res.status(201).json({ name });
  });
  put('/library/categories', (req, res) => {
    tx(() => {
      const previous = categories(text(req.body?.previous, 60, true));
      const name = text(req.body?.name, 60, true);
      db.prepare('UPDATE library_categories SET name=? WHERE name=? COLLATE NOCASE').run(name, previous);
      db.prepare('UPDATE books SET category=? WHERE category=? COLLATE NOCASE').run(name, previous);
    });
    res.json({ ok: true });
  });
  post('/library/import', (req, res) => {
    const { rows, commit } = req.body || {};
    if (!Array.isArray(rows) || !rows.length || rows.length > 1000) fail(400, 'Import de 1 à 1000 lignes requis');
    const seen = new Set();
    const preview = rows.map((row, i) => {
      const line = i + 2;
      try {
        const data = bookData(row || {});
        whole(row?.copies || 1, 0, 1000, 'Exemplaires');
        if (data.isbn && (seen.has(data.isbn) || one("SELECT id FROM books WHERE upper(replace(replace(isbn,'-',''),' ',''))=?", data.isbn))) fail(409, 'ISBN déjà présent');
        if (data.isbn) seen.add(data.isbn);
        return { line, title: data.title };
      } catch (e) { return { line, title: typeof row?.title === 'string' ? row.title.slice(0, 200) : '', error: e.message }; }
    });
    const errors = preview.filter((r) => r.error).length;
    if (commit && errors) fail(400, 'Corrigez les lignes en erreur avant l’import');
    if (commit) tx(() => { for (const row of rows) insertBook({ ...row, copies: row.copies || 1 }, req.user); });
    res.json({ rows: preview, errors, imported: commit ? rows.length : 0 });
  });
  get('/loans', (req, res) => res.json(loanRows(req.user, { limit: 500 }).rows));
  post('/loans', (req, res) => res.status(201).json({ id: checkout(req.body || {}, req.user) }));
  post('/loans/:id/return', (req, res) => res.json(closeLoan(req.params.id, req.body || {}, req.user)));
}
