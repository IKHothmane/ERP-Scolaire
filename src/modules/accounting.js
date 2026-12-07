/* Comptabilité générale : moteur d'écritures (partie double), synchronisation avec Finances, états et exercices.
   Une écriture validée n'est jamais modifiée ni supprimée : elle se corrige par contre-passation. */
import { db, tx } from '../db.js';
import { can, audit } from '../auth.js';
import { err, today, isDate, coerce, T, R, D, E, I, dbMsg, mountCrud, HttpError, sendErr, pageParams, round2 } from '../core.js';
import { getSetting, setSetting } from '../settings.js';
import { registerAccountingOps } from './accounting-ops.js';

/* Plan comptable SIMPLIFIÉ inspiré du CGNC marocain.
   À faire valider par un expert-comptable avant tout usage réel (les sous-comptes 7124x sont internes). */
const CHART = [
  [1111, 'Capital social ou personnel'], [1181, 'Report à nouveau'], [1191, 'Résultat net de l\'exercice'], [1481, 'Emprunts auprès des établissements de crédit'],
  [2321, 'Bâtiments'], [2332, 'Matériel et mobilier de bureau'], [2335, 'Matériel informatique'], [2340, 'Matériel de transport'],
  [3421, 'Clients (élèves / parents)'], [3455, 'État - TVA récupérable'], [3427, 'Clients - factures à établir'],
  [4411, 'Fournisseurs'], [4432, 'Rémunérations dues au personnel'], [4441, 'CNSS'], [4452, 'État - impôts et taxes à payer'],
  [5141, 'Banques'], [5161, 'Caisses'],
  [6121, 'Achats de matières et fournitures consommables'], [6125, 'Achats non stockés (eau, électricité, fournitures)'], [6131, 'Locations et charges locatives'],
  [6133, 'Entretien et réparations'], [6134, 'Primes d\'assurances'], [6141, 'Études, recherches et documentation'], [6142, 'Transports'],
  [6145, 'Publicité et communication'], [6167, 'Impôts, taxes et droits assimilés'], [6171, 'Rémunérations du personnel'], [6174, 'Charges sociales'],
  [6193, 'Dotations d\'exploitation aux amortissements'],
  [71241, 'Scolarité (mensualités)'], [71242, 'Frais d\'inscription'], [71243, 'Transport scolaire'], [71244, 'Cantine'], [71249, 'Autres prestations'],
  [7381, 'Intérêts et produits assimilés'],
];
const JOURNALS = [['VT', 'Journal des ventes (facturation)'], ['CA', 'Journal de caisse'], ['BQ', 'Journal de banque'], ['AC', 'Journal des achats et charges'], ['OD', 'Opérations diverses']];
const REVENUE = { scolarite: 71241, inscription: 71242, transport: 71243, cantine: 71244 };
/** Comptes utilisés par les écritures automatiques : ni désactivables ni supprimables. */
const SYSTEM = ['1191', '3421', '3455', '4411', '4432', '4441', '5141', '5161', '71241', '71242', '71243', '71244', '71249'];

function ensureChart() {
  const ins = db.prepare('INSERT OR IGNORE INTO accounts(code,name,class) VALUES (?,?,?)');
  for (const [code, name] of CHART) ins.run(String(code), name, Number(String(code)[0]));
  for (const [code, name] of JOURNALS) db.prepare('INSERT OR IGNORE INTO journals(code,name) VALUES (?,?)').run(code, name);
  if (!db.prepare('SELECT 1 FROM treasury_accounts LIMIT 1').get()) {
    for (const [code, kind] of [['5141', 'banque'], ['5161', 'caisse']]) {
      db.prepare('INSERT INTO treasury_accounts(name,kind,account_id) SELECT name, ?, id FROM accounts WHERE code=?').run(kind, code);
    }
  }
}
ensureChart();

const acc = (code) => db.prepare('SELECT id FROM accounts WHERE code=?').get(String(code)).id;
const jr = (code) => db.prepare('SELECT id FROM journals WHERE code=?').get(code)?.id;
const cents = (x) => Math.round(round2(x) * 100);
/** Somme exacte en centimes. */
const SUM = (expr) => `COALESCE(SUM(CAST(ROUND((${expr})*100) AS INTEGER)),0)/100.0`;
const POSTED = "e.status<>'brouillon'";
const NOT_CLOSING = "COALESCE(e.source_type,'')<>'closing'";
const STATE = "CASE WHEN e.status='brouillon' THEN 'brouillon' WHEN e.reversed_by IS NOT NULL THEN 'contrepassee' ELSE 'validee' END";

/** Date jusqu'à laquelle la comptabilité est verrouillée (clôture de période), ou null. */
export const accountingLock = () => getSetting('accounting_lock', null);

/** Refuse toute écriture dans une période verrouillée ou un exercice verrouillé / clôturé. */
export function assertOpen(date) {
  const lock = accountingLock();
  if (lock && date <= lock) throw new HttpError(400, `Période comptable verrouillée jusqu'au ${lock} : aucune écriture n'est possible à cette date`);
  const fy = db.prepare("SELECT label, status FROM fiscal_years WHERE ? BETWEEN start_date AND end_date AND status<>'ouvert'").get(date);
  if (fy) throw new HttpError(400, `Exercice ${fy.label} ${fy.status === 'cloture' ? 'clôturé' : 'verrouillé'} : aucune écriture n'est possible à cette date`);
}

function insertLines(entryId, lines) {
  const ins = db.prepare('INSERT INTO entry_lines(entry_id,account_id,debit,credit,label,student_id,supplier_id) VALUES (?,?,?,?,?,?,?)');
  for (const l of lines) ins.run(entryId, l.account_id ?? acc(l.code), l.debit || 0, l.credit || 0, l.label ?? null, l.student_id ?? null, l.supplier_id ?? null);
}
function balanced(lines) {
  const out = lines.map((l) => ({ ...l, debit: l.debit ? round2(l.debit) : 0, credit: l.credit ? round2(l.credit) : 0 }));
  if (!out.length) throw new Error('Écriture vide');
  if (out.reduce((s, l) => s + cents(l.debit), 0) !== out.reduce((s, l) => s + cents(l.credit), 0)) throw new Error('Écriture déséquilibrée');
  return out;
}

export function addEntry({ journal, journalId, date, label, ref, source_type, source_id, lines, user, ignoreLock = false, status = 'validee', request_key = null }) {
  if (!ignoreLock) assertOpen(date);
  const checked = balanced(lines);
  const draft = status === 'brouillon';
  const r = db.prepare(`INSERT INTO entries(journal_id,date,label,ref,source_type,source_id,created_by,status,created_at,validated_at,validated_by,request_key)
    VALUES (?,?,?,?,?,?,?,?,datetime('now'),${draft ? 'NULL' : "datetime('now')"},?,?)`)
    .run(journalId ?? jr(journal), date, label, ref ?? null, source_type ?? null, source_id ?? null, user ?? null, status, draft ? null : user ?? null, request_key);
  const id = Number(r.lastInsertRowid);
  insertLines(id, checked);
  return id;
}

const entryOf = (type, id) => db.prepare('SELECT * FROM entries WHERE source_type=? AND source_id=?').get(type, id);
const markReversed = (originalId, reversalId) => db.prepare('UPDATE entries SET reversed_by=? WHERE id=?').run(reversalId, originalId);

/** Contre-passation : mêmes lignes inversées ; l'écriture d'origine reste dans les livres. */
export function reverse(original, { date = today(), label, ref, source_type = 'reversal', source_id = original.id, user = null, ignoreLock = false }) {
  const lines = db.prepare('SELECT * FROM entry_lines WHERE entry_id=?').all(original.id).map((l) => ({ ...l, debit: l.credit, credit: l.debit }));
  const id = addEntry({ journalId: original.journal_id, date, label: label || `Contre-passation : ${original.label}`, ref: ref ?? original.ref, source_type, source_id, lines, user, ignoreLock });
  markReversed(original.id, id);
  return id;
}

/** Facture -> débit Clients, crédit Produits. */
export function postInvoice(inv, opts = {}) {
  const net = round2(inv.amount - (inv.discount || 0));
  if (net <= 0 || entryOf('invoice', inv.id)) return;
  addEntry({ journal: 'VT', date: inv.issue_date, label: `Facture ${inv.number} - ${inv.label}`, ref: inv.number, source_type: 'invoice', source_id: inv.id,
    lines: [{ code: 3421, debit: net, student_id: inv.student_id }, { code: REVENUE[inv.kind] || 71249, credit: net }], ...opts });
}
const cash = (method) => method === 'especes';
const studentOfInvoice = (id) => db.prepare('SELECT student_id FROM invoices WHERE id=?').get(id)?.student_id ?? null;
/** Paiement -> débit Caisse/Banque, crédit Clients. */
export function postPayment(p, invNumber, opts = {}) {
  if (entryOf('payment', p.id)) return;
  addEntry({ journal: cash(p.method) ? 'CA' : 'BQ', date: p.paid_on, label: `Règlement ${invNumber || ''}`.trim(), ref: p.reference || invNumber, source_type: 'payment', source_id: p.id,
    lines: [{ code: cash(p.method) ? 5161 : 5141, debit: p.amount }, { code: 3421, credit: p.amount, student_id: studentOfInvoice(p.invoice_id) }], ...opts });
}

/** Contre-passation d'une facture annulée (net restant après avoirs). */
export function reverseInvoice(inv, opts = {}) {
  const net = round2(inv.amount - (inv.discount || 0) - (inv.credited || 0));
  const original = entryOf('invoice', inv.id);
  if (net <= 0 || !original || entryOf('invoice_cancel', inv.id)) return;
  const id = addEntry({ journal: 'VT', date: today(), label: `Annulation facture ${inv.number}`, ref: inv.number, source_type: 'invoice_cancel', source_id: inv.id,
    lines: [{ code: REVENUE[inv.kind] || 71249, debit: net }, { code: 3421, credit: net, student_id: inv.student_id }], ...opts });
  markReversed(original.id, id);
}
/** Contre-passation d'un paiement annulé. */
export function reversePayment(p, opts = {}) {
  const original = entryOf('payment', p.id);
  if (!original || entryOf('payment_void', p.id)) return;
  const number = db.prepare('SELECT number FROM invoices WHERE id=?').get(p.invoice_id)?.number;
  reverse(original, { label: `Annulation règlement ${number || ''}`.trim(), source_type: 'payment_void', source_id: p.id, ...opts });
}

/** Avoir -> débit Produits, crédit Clients. */
export function postCreditNote(note, inv, opts = {}) {
  if (entryOf('credit_note', note.id)) return;
  addEntry({ journal: 'VT', date: note.issued_on || today(), label: `Avoir ${note.number} - facture ${inv.number}`, ref: note.number, source_type: 'credit_note', source_id: note.id,
    lines: [{ code: REVENUE[inv.kind] || 71249, debit: note.amount }, { code: 3421, credit: note.amount, student_id: inv.student_id }], ...opts });
}
/** Remboursement -> débit Clients, crédit Caisse/Banque. */
export function postRefund(refund, invNumber, opts = {}) {
  if (entryOf('refund', refund.id)) return;
  const student = db.prepare('SELECT student_id FROM invoices WHERE number=?').get(invNumber)?.student_id ?? null;
  addEntry({ journal: cash(refund.method) ? 'CA' : 'BQ', date: refund.refunded_on || today(), label: `Remboursement ${refund.number} - ${invNumber}`, ref: refund.number, source_type: 'refund', source_id: refund.id,
    lines: [{ code: 3421, debit: refund.amount, student_id: student }, { code: cash(refund.method) ? 5161 : 5141, credit: refund.amount }], ...opts });
}

/** Comptabilise les opérations de Finances restées sans écriture (idempotent, une écriture par opération). */
function syncFinance({ ignoreLock = false } = {}) {
  const missing = (type, id) => `NOT EXISTS (SELECT 1 FROM entries e WHERE e.source_type='${type}' AND e.source_id=${id})`;
  const has = (type, id) => `EXISTS (SELECT 1 FROM entries e WHERE e.source_type='${type}' AND e.source_id=${id})`;
  const out = { posted: 0, skipped: 0, errors: [] };
  const each = (sql, post) => {
    for (const row of db.prepare(sql).all()) {
      try {
        const before = db.prepare('SELECT COUNT(*) n FROM entries').get().n;
        tx(() => post(row));
        out.posted += db.prepare('SELECT COUNT(*) n FROM entries').get().n - before;
      } catch (e) {
        out.skipped++;
        if (out.errors.length < 5) out.errors.push(e.message);
      }
    }
  };
  const o = { ignoreLock };
  each(`SELECT i.* FROM invoices i WHERE i.cancelled=0 AND i.draft=0 AND ${missing('invoice', 'i.id')}`, (i) => postInvoice(i, o));
  each(`SELECT p.*, i.number FROM payments p JOIN invoices i ON i.id=p.invoice_id WHERE p.voided_at IS NULL AND ${missing('payment', 'p.id')}`, (p) => postPayment(p, p.number, o));
  each(`SELECT n.* FROM credit_notes n WHERE ${missing('credit_note', 'n.id')}`, (n) => postCreditNote(n, db.prepare('SELECT * FROM invoices WHERE id=?').get(n.invoice_id), o));
  each(`SELECT r.*, i.number AS invoice_number FROM refunds r JOIN payments p ON p.id=r.payment_id JOIN invoices i ON i.id=p.invoice_id WHERE ${missing('refund', 'r.id')}`, (r) => postRefund(r, r.invoice_number, o));
  each(`SELECT i.* FROM invoices i WHERE i.cancelled=1 AND ${has('invoice', 'i.id')} AND ${missing('invoice_cancel', 'i.id')}`, (i) => reverseInvoice(i, o));
  each(`SELECT p.* FROM payments p WHERE p.voided_at IS NOT NULL AND ${has('payment', 'p.id')} AND ${missing('payment_void', 'p.id')}`, (p) => reversePayment(p, o));
  return out;
}
export function backfillAccounting() { tx(() => { syncFinance({ ignoreLock: true }); }); }

export function createExpense(x, userId) {
  return tx(() => {
    const r = db.prepare('INSERT INTO expenses(date,label,account_id,amount,payee,method,ref) VALUES (?,?,?,?,?,?,?)').run(x.date, x.label, x.account.id, x.amount, x.payee ?? null, x.method, x.ref ?? null);
    const xid = Number(r.lastInsertRowid);
    const eid = addEntry({ journal: 'AC', date: x.date, label: x.label, ref: x.ref, source_type: 'expense', source_id: xid, user: userId,
      lines: [{ account_id: x.account.id, debit: x.amount }, { account_id: x.treasury_account_id ?? acc(cash(x.method) ? 5161 : 5141), credit: x.amount }] });
    db.prepare('UPDATE expenses SET entry_id=? WHERE id=?').run(eid, xid);
    return xid;
  });
}
export const accountByCode = (code) => db.prepare('SELECT * FROM accounts WHERE code=?').get(String(code));

/* ---------- calculs ---------- */
const range = (q) => ({ from: isDate(q.from) ? q.from : '0000-01-01', to: isDate(q.to) ? q.to : '9999-12-31' });

/** Soldes par compte : ouverture (avant `from`), mouvements de la période, clôture. */
function balances(from, to) {
  return db.prepare(`SELECT a.id, a.code, a.name, a.class,
      ${SUM('CASE WHEN e.date<?1 THEN l.debit - l.credit ELSE 0 END')} AS opening,
      ${SUM('CASE WHEN e.date>=?1 THEN l.debit ELSE 0 END')} AS debit,
      ${SUM('CASE WHEN e.date>=?1 THEN l.credit ELSE 0 END')} AS credit
    FROM accounts a JOIN entry_lines l ON l.account_id=a.id JOIN entries e ON e.id=l.entry_id
    WHERE ${POSTED} AND e.date<=?2 GROUP BY a.id ORDER BY a.code`).all(from, to)
    .map((r) => {
      const closing = round2(r.opening + r.debit - r.credit);
      return { ...r, closing, balance_debit: Math.max(0, closing), balance_credit: Math.max(0, -closing) };
    });
}

function incomeStatement(from, to) {
  const rows = db.prepare(`SELECT a.code, a.name, a.class, ${SUM('l.credit - l.debit')} AS net FROM accounts a JOIN entry_lines l ON l.account_id=a.id JOIN entries e ON e.id=l.entry_id
    WHERE a.class IN (6,7) AND ${POSTED} AND ${NOT_CLOSING} AND e.date BETWEEN ? AND ? GROUP BY a.id ORDER BY a.code`).all(from, to);
  const produits = rows.filter((r) => r.class === 7).map((r) => ({ code: r.code, name: r.name, amount: r.net }));
  const charges = rows.filter((r) => r.class === 6).map((r) => ({ code: r.code, name: r.name, amount: round2(-r.net) }));
  const total = (list, prefix = '') => round2(list.filter((r) => r.code.startsWith(prefix)).reduce((s, r) => s + r.amount, 0));
  // rubriques du CGNC : 71/61 exploitation, 73/63 financier, 75/65 non courant, 67 impôts sur les résultats
  const exploitation = round2(total(produits, '71') - total(charges, '61'));
  const financier = round2(total(produits, '73') - total(charges, '63'));
  const nonCourant = round2(total(produits, '75') - total(charges, '65'));
  const tp = total(produits), tc = total(charges);
  return { produits, charges, total_produits: tp, total_charges: tc, resultat: round2(tp - tc),
    levels: { exploitation, financier, courant: round2(exploitation + financier), non_courant: nonCourant, impots: total(charges, '67'), net: round2(tp - tc) } };
}

function balanceSheet(date) {
  const rows = balances('0000-01-01', date);
  const line = (r, amount) => ({ code: r.code, name: r.name, amount: round2(amount) });
  const actif = [], passif = [];
  for (const r of rows) {
    if (!r.closing || r.class > 5) continue;
    if (r.class === 2 || r.class === 3 || (r.class === 5 && r.closing > 0)) actif.push(line(r, r.closing));
    else passif.push(line(r, -r.closing));
  }
  const result = round2(rows.filter((r) => r.class === 6 || r.class === 7).reduce((s, r) => s - r.closing, 0));
  if (result) passif.push({ code: '', name: 'Résultat non clôturé', amount: result });
  const total = (list) => round2(list.reduce((s, r) => s + r.amount, 0));
  return { date, actif, passif, total_actif: total(actif), total_passif: total(passif) };
}

function periods(from, to, group) {
  const size = group === 'year' ? 4 : 7;
  return db.prepare(`SELECT substr(e.date,1,${size}) AS period,
      ${SUM('CASE WHEN a.class=7 THEN l.credit - l.debit ELSE 0 END')} AS produits,
      ${SUM('CASE WHEN a.class=6 THEN l.debit - l.credit ELSE 0 END')} AS charges
    FROM entry_lines l JOIN entries e ON e.id=l.entry_id JOIN accounts a ON a.id=l.account_id
    WHERE a.class IN (6,7) AND ${POSTED} AND ${NOT_CLOSING} AND e.date BETWEEN ? AND ? GROUP BY 1 ORDER BY 1`).all(from, to)
    .map((r) => ({ ...r, resultat: round2(r.produits - r.charges) }));
}

const dayAfter = (d) => new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);

export function registerAccounting(api) {
  const guard = (req, res) => { if (!can(req.user, 'accounts', 'read')) { err(res, 403, 'Accès refusé'); return false; } return true; };
  const write = (req, res) => { if (!can(req.user, 'entries', 'write')) { err(res, 403, 'Accès refusé'); return false; } return true; };
  const direction = (user) => ['admin', 'directeur'].includes(user.role);
  const action = (fn) => (req, res) => { if (!write(req, res)) return; try { fn(req, res); } catch (e) { sendErr(res, e); } };

  const used = (id) => db.prepare('SELECT 1 FROM entry_lines WHERE account_id=? LIMIT 1').get(id);
  mountCrud(api, 'accounts', { table: 'accounts', order: 'code', search: ['code', 'name'], f: { code: T(true, 12), name: T(true), class: I(true), active: { t: 'b' } },
    beforeInsert: (data) => { data.active = data.active ?? 1; },
    beforeUpdate: (data, existing) => {
      if (used(existing.id) && ((data.code !== undefined && data.code !== existing.code) || (data.class !== undefined && data.class !== existing.class))) throw new HttpError(409, 'Compte mouvementé : le code et la classe ne sont plus modifiables');
      if (SYSTEM.includes(existing.code) && (data.active === 0 || (data.code !== undefined && data.code !== existing.code))) throw new HttpError(409, 'Compte utilisé par les écritures automatiques');
    },
    beforeDelete: (row) => { if (SYSTEM.includes(row.code) || used(row.id)) throw new HttpError(409, 'Compte utilisé : désactivez-le au lieu de le supprimer'); } });

  /* ---------- verrou et journaux ---------- */
  api.get('/accounting/lock', (req, res) => { if (guard(req, res)) res.json({ date: accountingLock() }); });
  api.put('/accounting/lock', (req, res) => {
    if (!write(req, res)) return;
    const d = req.body?.date;
    if (d != null && !isDate(d)) return err(res, 400, 'Date invalide');
    const prev = accountingLock();
    if (d && prev && d < prev && !direction(req.user)) return err(res, 403, 'Seule la direction peut rouvrir une période');
    setSetting('accounting_lock', d || null);
    audit(req.user, 'accounting-lock', 'entries', null, { from: prev, to: d || null });
    res.json({ ok: true, date: d || null });
  });
  api.get('/accounting/journals', (req, res) => { if (guard(req, res)) res.json(db.prepare('SELECT * FROM journals ORDER BY code').all()); });
  api.post('/accounting/journals', action((req, res) => {
    const code = coerce(T(true, 6), req.body?.code, 'code').toUpperCase(), name = coerce(T(true, 80), req.body?.name, 'name');
    const id = Number(db.prepare('INSERT INTO journals(code,name) VALUES (?,?)').run(code, name).lastInsertRowid);
    audit(req.user, 'create', 'journals', id, { code, name });
    res.status(201).json({ id });
  }));
  api.put('/accounting/journals/:id', action((req, res) => {
    const j = db.prepare('SELECT * FROM journals WHERE id=?').get(Number(req.params.id));
    if (!j) throw new HttpError(404, 'Journal introuvable');
    const name = req.body?.name === undefined ? j.name : coerce(T(true, 80), req.body.name, 'name');
    const active = req.body?.active === undefined ? j.active : req.body.active ? 1 : 0;
    if (!active && JOURNALS.some(([code]) => code === j.code)) throw new HttpError(409, 'Journal utilisé par les écritures automatiques');
    db.prepare('UPDATE journals SET name=?, active=? WHERE id=?').run(name, active, j.id);
    audit(req.user, 'update', 'journals', j.id, { name, active });
    res.json({ ok: true });
  }));

  /* ---------- écritures ---------- */
  const manualEntry = (b) => {
    const journal = db.prepare('SELECT * FROM journals WHERE code=? AND active=1').get(String(b.journal || 'OD'));
    if (!journal) throw new Error('Journal invalide');
    const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 200).map((l) => ({ account_id: Number(l.account_id), debit: round2(Number(l.debit) || 0), credit: round2(Number(l.credit) || 0),
      label: l.label ? String(l.label).slice(0, 120) : null, student_id: Number(l.student_id) || null, supplier_id: Number(l.supplier_id) || null }));
    if (lines.length < 2 || lines.some((l) => !l.account_id || l.debit < 0 || l.credit < 0 || (l.debit > 0) === (l.credit > 0))) throw new Error('Chaque ligne doit avoir un compte et un montant au débit OU au crédit');
    for (const l of lines) if (!db.prepare('SELECT 1 FROM accounts WHERE id=? AND COALESCE(active,1)=1').get(l.account_id)) throw new Error('Compte introuvable ou désactivé');
    return { journalId: journal.id, date: coerce(D(true), b.date || today(), 'date'), label: coerce(T(true), b.label, 'label'), ref: b.ref ? String(b.ref).slice(0, 40) : null, lines };
  };
  const getEntry = (id) => db.prepare(`SELECT e.*, j.code AS journal, ${STATE} AS state FROM entries e JOIN journals j ON j.id=e.journal_id WHERE e.id=?`).get(Number(id));
  const draftOnly = (id) => {
    const e = getEntry(id);
    if (!e) throw new HttpError(404, 'Écriture introuvable');
    if (e.status !== 'brouillon') throw new HttpError(400, 'Écriture validée : corrigez-la par contre-passation');
    return e;
  };
  const entryFilters = (q) => {
    const where = [], params = [];
    if (q.journal) { where.push('j.code=?'); params.push(String(q.journal)); }
    if (isDate(q.from)) { where.push('e.date>=?'); params.push(q.from); }
    if (isDate(q.to)) { where.push('e.date<=?'); params.push(q.to); }
    if (['brouillon', 'validee', 'contrepassee'].includes(q.status)) where.push(`${STATE}='${q.status}'`);
    return { where, params };
  };

  api.get('/accounting/entries', (req, res) => {
    if (!guard(req, res)) return;
    const { where, params } = entryFilters(req.query);
    const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const { limit, offset } = pageParams(req, 5000, 500);
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) c FROM entries e JOIN journals j ON j.id=e.journal_id ${w}`).get(...params).c));
    res.json(db.prepare(`SELECT e.*, j.code AS journal, ${STATE} AS state, (SELECT ${SUM('debit')} FROM entry_lines WHERE entry_id=e.id) AS total
      FROM entries e JOIN journals j ON j.id=e.journal_id ${w} ORDER BY e.date DESC, e.id DESC LIMIT ${limit} OFFSET ${offset}`).all(...params));
  });
  /** Journal détaillé, ligne par ligne. */
  api.get('/accounting/lines', (req, res) => {
    if (!guard(req, res)) return;
    const { where, params } = entryFilters(req.query);
    if (req.query.account_id) { where.push('l.account_id=?'); params.push(Number(req.query.account_id)); }
    const search = String(req.query.q || '').trim().slice(0, 80);
    if (search) { const like = `%${search}%`; where.push('(e.label LIKE ? OR e.ref LIKE ? OR l.label LIKE ? OR a.code LIKE ? OR a.name LIKE ?)'); params.push(like, like, like, like, like); }
    const from = `FROM entry_lines l JOIN entries e ON e.id=l.entry_id JOIN journals j ON j.id=e.journal_id JOIN accounts a ON a.id=l.account_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`;
    const { limit, offset } = pageParams(req, 10000, 50);
    const totals = db.prepare(`SELECT COUNT(*) n, ${SUM('l.debit')} debit, ${SUM('l.credit')} credit ${from}`).get(...params);
    res.set('X-Total-Count', String(totals.n));
    res.json({ total: totals.n, debit: totals.debit, credit: totals.credit,
      rows: db.prepare(`SELECT l.id, e.id AS entry_id, e.date, e.ref, e.source_type, e.status, j.code AS journal, a.code, a.name, COALESCE(l.label, e.label) AS label, l.debit, l.credit, ${STATE} AS state,
        (SELECT d.id FROM accounting_documents d WHERE d.entity='entry' AND d.entity_id=e.id ORDER BY d.id DESC LIMIT 1) AS document_id ${from} ORDER BY e.date DESC, e.id DESC, l.id LIMIT ${limit} OFFSET ${offset}`).all(...params) });
  });
  api.get('/accounting/entries/:id', (req, res) => {
    if (!guard(req, res)) return;
    const e = getEntry(req.params.id);
    if (!e) return err(res, 404, 'Introuvable');
    e.lines = db.prepare('SELECT l.*, a.code, a.name FROM entry_lines l JOIN accounts a ON a.id=l.account_id WHERE entry_id=?').all(e.id);
    e.documents = db.prepare("SELECT id, name, size FROM accounting_documents WHERE entity='entry' AND entity_id=? ORDER BY id").all(e.id);
    res.json(e);
  });
  api.get('/accounting/entries/:id/history', (req, res) => {
    if (!guard(req, res)) return;
    res.json(db.prepare("SELECT h.*, u.name AS user_name FROM audit_log h LEFT JOIN users u ON u.id=h.user_id WHERE h.entity='entries' AND h.entity_id=? ORDER BY h.id").all(Number(req.params.id)));
  });
  api.post('/accounting/entries', (req, res) => {
    if (!write(req, res)) return;
    try {
      const b = req.body || {};
      const requestKey = b.request_key ? String(b.request_key).slice(0, 60) : null;
      if (requestKey) { const done = db.prepare('SELECT id FROM entries WHERE request_key=?').get(requestKey); if (done) return res.status(201).json(done); }
      const status = b.status === 'brouillon' ? 'brouillon' : 'validee';
      const id = tx(() => addEntry({ ...manualEntry(b), user: req.user.id, status, request_key: requestKey }));
      audit(req.user, 'create', 'entries', id, { status });
      res.status(201).json({ id });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.put('/accounting/entries/:id', action((req, res) => {
    const e = draftOnly(req.params.id);
    const data = manualEntry(req.body || {});
    tx(() => {
      assertOpen(e.date); assertOpen(data.date);
      const lines = balanced(data.lines);
      db.prepare('UPDATE entries SET journal_id=?, date=?, label=?, ref=? WHERE id=?').run(data.journalId, data.date, data.label, data.ref, e.id);
      db.prepare('DELETE FROM entry_lines WHERE entry_id=?').run(e.id);
      insertLines(e.id, lines);
    });
    audit(req.user, 'update', 'entries', e.id);
    res.json({ ok: true });
  }));
  api.post('/accounting/entries/:id/validate', action((req, res) => {
    const e = draftOnly(req.params.id);
    assertOpen(e.date);
    balanced(db.prepare('SELECT * FROM entry_lines WHERE entry_id=?').all(e.id));
    db.prepare("UPDATE entries SET status='validee', validated_at=datetime('now'), validated_by=? WHERE id=?").run(req.user.id, e.id);
    audit(req.user, 'validate', 'entries', e.id);
    res.json({ ok: true });
  }));
  api.post('/accounting/entries/:id/reverse', action((req, res) => {
    const e = getEntry(req.params.id);
    if (!e) throw new HttpError(404, 'Écriture introuvable');
    if (e.state !== 'validee') throw new Error('Seule une écriture validée peut être contre-passée, une seule fois');
    if (e.source_type) throw new Error('Écriture automatique : annulez l’opération d’origine (Finances, dépense, facture fournisseur)');
    const reason = String(req.body?.reason || '').trim().slice(0, 200);
    if (reason.length < 3) throw new Error('Motif obligatoire (3 caractères minimum)');
    const date = coerce(D(), req.body?.date, 'date') || today();
    if (date < e.date) throw new Error('La contre-passation ne peut pas précéder l’écriture d’origine');
    const id = tx(() => reverse(e, { date, user: req.user.id }));
    audit(req.user, 'reverse', 'entries', e.id, { reason, reversal: id });
    audit(req.user, 'create', 'entries', id, { reversal_of: e.id });
    res.status(201).json({ id });
  }));
  api.delete('/accounting/entries/:id', action((req, res) => {
    const e = draftOnly(req.params.id);
    assertOpen(e.date);
    const lines = db.prepare('SELECT account_id, debit, credit, label FROM entry_lines WHERE entry_id=?').all(e.id);
    tx(() => {
      db.prepare("DELETE FROM accounting_documents WHERE entity='entry' AND entity_id=?").run(e.id);
      db.prepare('DELETE FROM entries WHERE id=?').run(e.id);
    });
    audit(req.user, 'delete', 'entries', e.id, { draft: e.label, lines });
    res.json({ ok: true });
  }));
  api.post('/accounting/sync', action((req, res) => {
    const out = syncFinance();
    audit(req.user, 'accounting-sync', 'entries', null, { posted: out.posted, skipped: out.skipped });
    res.json(out);
  }));

  /* ---------- grand livre, balances, états ---------- */
  api.get('/accounting/trial-balance', (req, res) => {
    if (!guard(req, res)) return;
    const { from, to } = range(req.query);
    const rows = balances(from, to);
    const sum = (k) => round2(rows.reduce((s, r) => s + r[k], 0));
    res.json({ rows, totals: { opening: sum('opening'), debit: sum('debit'), credit: sum('credit'), closing: sum('closing'), balance_debit: sum('balance_debit'), balance_credit: sum('balance_credit') } });
  });
  api.get('/accounting/auxiliary', (req, res) => {
    if (!guard(req, res)) return;
    const { from, to } = range(req.query);
    const suppliers = req.query.type === 'fournisseurs';
    const column = suppliers ? 'l.supplier_id' : 'l.student_id';
    const name = suppliers ? '(SELECT name FROM suppliers WHERE id=l.supplier_id)' : "(SELECT last_name || ' ' || first_name FROM students WHERE id=l.student_id)";
    const codes = suppliers ? "('4411','4432','4441')" : "('3421')";
    const rows = db.prepare(`SELECT ${column} AS id, COALESCE(${name}, 'Non affecté') AS name,
        ${SUM('CASE WHEN e.date<?1 THEN l.debit - l.credit ELSE 0 END')} AS opening,
        ${SUM('CASE WHEN e.date>=?1 THEN l.debit ELSE 0 END')} AS debit,
        ${SUM('CASE WHEN e.date>=?1 THEN l.credit ELSE 0 END')} AS credit
      FROM entry_lines l JOIN entries e ON e.id=l.entry_id JOIN accounts a ON a.id=l.account_id
      WHERE a.code IN ${codes} AND ${POSTED} AND e.date<=?2 GROUP BY ${column} ORDER BY 2`).all(from, to)
      .map((r) => ({ ...r, closing: round2(r.opening + r.debit - r.credit) }));
    res.json({ rows });
  });
  api.get('/accounting/ledger/:accountId', (req, res) => {
    if (!guard(req, res)) return;
    const a = db.prepare('SELECT * FROM accounts WHERE id=?').get(Number(req.params.accountId));
    if (!a) return err(res, 404, 'Compte introuvable');
    const { from, to } = range(req.query);
    const opening = db.prepare(`SELECT ${SUM('l.debit - l.credit')} s FROM entry_lines l JOIN entries e ON e.id=l.entry_id WHERE l.account_id=? AND ${POSTED} AND e.date<?`).get(a.id, from).s;
    let bal = opening;
    const rows = db.prepare(`SELECT e.id AS entry_id, e.date, e.label, e.ref, j.code AS journal, l.debit, l.credit FROM entry_lines l JOIN entries e ON e.id=l.entry_id JOIN journals j ON j.id=e.journal_id
      WHERE l.account_id=? AND ${POSTED} AND e.date BETWEEN ? AND ? ORDER BY e.date, e.id`).all(a.id, from, to).map((r) => { bal = round2(bal + r.debit - r.credit); return { ...r, balance: bal }; });
    const total = (k) => round2(rows.reduce((s, r) => s + r[k], 0));
    const paged = req.query.limit !== undefined;
    const { limit, offset } = pageParams(req, 10000, 500);
    res.set('X-Total-Count', String(rows.length));
    res.json({ account: a, opening, total: rows.length, total_debit: total('debit'), total_credit: total('credit'), balance: bal, rows: paged ? rows.slice(offset, offset + limit) : rows.slice(-500) });
  });
  api.get('/accounting/income-statement', (req, res) => {
    if (!guard(req, res)) return;
    const { from, to } = range(req.query);
    res.json(incomeStatement(from, to));
  });
  api.get('/accounting/balance-sheet', (req, res) => {
    if (guard(req, res)) res.json(balanceSheet(isDate(req.query.date) ? req.query.date : today()));
  });
  api.get('/accounting/periods', (req, res) => {
    if (!guard(req, res)) return;
    const { from, to } = range(req.query);
    res.json(periods(from, to, req.query.group));
  });
  api.get('/accounting/overview', (req, res) => {
    if (!guard(req, res)) return;
    const { from, to } = range(req.query);
    const rows = balances('0000-01-01', to);
    const closing = (test) => round2(rows.filter(test).reduce((s, r) => s + r.closing, 0));
    const treasury = (kind) => { const ids = new Set(db.prepare('SELECT account_id FROM treasury_accounts WHERE kind=?').all(kind).map((x) => x.account_id)); return closing((r) => ids.has(r.id)); };
    const cpc = incomeStatement(from, to);
    res.json({ produits: cpc.total_produits, charges: cpc.total_charges, resultat: cpc.resultat, banque: treasury('banque'), caisse: treasury('caisse'),
      clients: closing((r) => r.code === '3421'), fournisseurs: round2(-closing((r) => r.code === '4411')), personnel: round2(-closing((r) => r.code === '4432' || r.code === '4441')),
      drafts: db.prepare("SELECT COUNT(*) n FROM entries WHERE status='brouillon'").get().n, months: periods(from, to, 'month').slice(-24) });
  });

  /* ---------- exercices comptables ---------- */
  const yearData = (b) => {
    const data = { label: coerce(T(true, 40), b.label, 'label'), start_date: coerce(D(true), b.start_date, 'start_date'), end_date: coerce(D(true), b.end_date, 'end_date') };
    if (data.end_date <= data.start_date) throw new Error('La fin de l’exercice doit suivre son début');
    return data;
  };
  const overlap = (d, id = 0) => { if (db.prepare('SELECT 1 FROM fiscal_years WHERE id<>? AND start_date<=? AND end_date>=?').get(id, d.end_date, d.start_date)) throw new Error('Cet exercice chevauche un exercice existant'); };
  const fiscalYear = (id) => { const y = db.prepare('SELECT * FROM fiscal_years WHERE id=?').get(Number(id)); if (!y) throw new HttpError(404, 'Exercice introuvable'); return y; };
  api.get('/accounting/fiscal-years', (req, res) => { if (guard(req, res)) res.json(db.prepare('SELECT * FROM fiscal_years ORDER BY start_date DESC').all()); });
  api.post('/accounting/fiscal-years', action((req, res) => {
    const d = yearData(req.body || {});
    overlap(d);
    const id = Number(db.prepare('INSERT INTO fiscal_years(label,start_date,end_date) VALUES (?,?,?)').run(d.label, d.start_date, d.end_date).lastInsertRowid);
    audit(req.user, 'create', 'fiscal_years', id, d);
    res.status(201).json({ id });
  }));
  api.put('/accounting/fiscal-years/:id', action((req, res) => {
    const y = fiscalYear(req.params.id);
    if (y.status !== 'ouvert') throw new Error('Seul un exercice ouvert est modifiable');
    const d = yearData(req.body || {});
    overlap(d, y.id);
    db.prepare('UPDATE fiscal_years SET label=?, start_date=?, end_date=? WHERE id=?').run(d.label, d.start_date, d.end_date, y.id);
    audit(req.user, 'update', 'fiscal_years', y.id, { before: y, after: d });
    res.json({ ok: true });
  }));
  api.post('/accounting/fiscal-years/:id/status', action((req, res) => {
    const y = fiscalYear(req.params.id);
    const status = coerce(E(['ouvert', 'verrouille'], true), req.body?.status, 'status');
    if (y.status === 'cloture') throw new Error('Un exercice clôturé est définitif');
    if (status === 'ouvert' && !direction(req.user)) throw new HttpError(403, 'Seule la direction peut rouvrir un exercice');
    db.prepare('UPDATE fiscal_years SET status=? WHERE id=?').run(status, y.id);
    audit(req.user, 'fiscal-year-status', 'fiscal_years', y.id, { from: y.status, to: status });
    res.json({ ok: true });
  }));
  /** Clôture : solde les comptes 6 et 7 vers le résultat (1191). Les comptes de bilan sont reportés par le cumul des écritures. */
  api.post('/accounting/fiscal-years/:id/close', action((req, res) => {
    if (!direction(req.user)) throw new HttpError(403, 'Clôture réservée à la direction');
    const result = tx(() => {
      const y = fiscalYear(req.params.id);
      if (y.status === 'cloture') throw new Error('Exercice déjà clôturé');
      if (y.end_date >= today()) throw new Error('L’exercice n’est pas terminé');
      if (db.prepare("SELECT 1 FROM entries WHERE status='brouillon' AND date BETWEEN ? AND ?").get(y.start_date, y.end_date)) throw new Error('Validez ou supprimez les brouillons de l’exercice avant la clôture');
      if (db.prepare("SELECT 1 FROM fiscal_years WHERE end_date<? AND status<>'cloture'").get(y.start_date)) throw new Error('Clôturez d’abord les exercices antérieurs');
      if (!db.prepare('SELECT 1 FROM fiscal_years WHERE start_date=?').get(dayAfter(y.end_date))) throw new Error('Créez d’abord l’exercice suivant');
      const open = balances(y.start_date, y.end_date).filter((r) => (r.class === 6 || r.class === 7) && cents(r.debit - r.credit) !== 0);
      const lines = open.map((r) => { const net = round2(r.debit - r.credit); return { account_id: r.id, debit: net < 0 ? -net : 0, credit: net > 0 ? net : 0 }; });
      const net = round2(open.reduce((s, r) => s + r.credit - r.debit, 0)); // bénéfice positif
      if (cents(net) !== 0) lines.push({ code: 1191, debit: net < 0 ? -net : 0, credit: net > 0 ? net : 0 });
      const entry = lines.length ? addEntry({ journal: 'OD', date: y.end_date, label: `Clôture de l'exercice ${y.label}`, source_type: 'closing', source_id: y.id, lines, user: req.user.id, ignoreLock: true }) : null;
      db.prepare("UPDATE fiscal_years SET status='cloture', closed_at=datetime('now'), closed_by=?, closing_entry_id=? WHERE id=?").run(req.user.id, entry, y.id);
      audit(req.user, 'fiscal-year-close', 'fiscal_years', y.id, { result: net });
      return { result: net, entry_id: entry };
    });
    res.json(result);
  }));

  /* ---------- paramètres fiscaux : saisis par l'établissement, aucun taux par défaut ---------- */
  const taxConfig = () => { try { return JSON.parse(getSetting('tax_config', null) || '{}'); } catch { return {}; } };
  api.get('/accounting/tax-config', (req, res) => { if (guard(req, res)) res.json(taxConfig()); });
  api.put('/accounting/tax-config', action((req, res) => {
    const b = req.body || {};
    const text = (v) => String(v || '').trim().slice(0, 40);
    const data = { regime: ['', 'non_assujetti', 'assujetti'].includes(b.regime) ? b.regime : '', if_number: text(b.if_number), ice: text(b.ice), tp: text(b.tp),
      periodicity: ['', 'mensuelle', 'trimestrielle'].includes(b.periodicity) ? b.periodicity : '',
      rates: [...new Set((Array.isArray(b.rates) ? b.rates : []).map(Number).filter((n) => n >= 0 && n <= 100))].slice(0, 10) };
    const before = taxConfig();
    setSetting('tax_config', JSON.stringify(data));
    audit(req.user, 'tax-config', 'entries', null, { before, after: data });
    res.json(data);
  }));

  /* ---------- dépenses payées immédiatement : écriture charge au débit, trésorerie au crédit ---------- */
  api.get('/expenses', (req, res) => {
    if (!guard(req, res)) return;
    const { limit, offset } = pageParams(req, 5000, 500);
    const w = req.query.voided === '1' ? '' : 'WHERE x.voided_at IS NULL';
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) c FROM expenses x ${w}`).get().c));
    res.json(db.prepare(`SELECT x.*, a.code, a.name AS account FROM expenses x JOIN accounts a ON a.id=x.account_id ${w} ORDER BY x.date DESC, x.id DESC LIMIT ${limit} OFFSET ${offset}`).all());
  });
  api.post('/expenses', (req, res) => {
    if (!can(req.user, 'expenses', 'write')) return err(res, 403, 'Accès refusé');
    try {
      const b = req.body || {};
      const amount = round2(coerce(R(true), b.amount, 'amount'));
      if (amount <= 0) throw new Error('Montant invalide');
      const account = db.prepare('SELECT * FROM accounts WHERE id=?').get(coerce(I(true), b.account_id, 'account_id'));
      if (!account || account.class !== 6) throw new Error('Choisir un compte de charges (classe 6)');
      const method = coerce(E(['especes', 'cheque', 'virement', 'carte', 'autre'], true), b.method || 'especes', 'method');
      const date = coerce(D(true), b.date || today(), 'date'), label = coerce(T(true), b.label, 'label');
      const treasury = b.treasury_id ? db.prepare('SELECT * FROM treasury_accounts WHERE id=? AND active=1').get(Number(b.treasury_id)) : null;
      if (b.treasury_id && !treasury) throw new Error('Compte de trésorerie introuvable');
      const id = createExpense({ date, label, account, amount, payee: b.payee ? String(b.payee).slice(0, 100) : null, method, ref: b.ref ? String(b.ref).slice(0, 40) : null, treasury_account_id: treasury?.account_id }, req.user.id);
      audit(req.user, 'create', 'expenses', id);
      res.status(201).json({ id });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/expenses/:id', (req, res) => {
    if (!can(req.user, 'expenses', 'write')) return err(res, 403, 'Accès refusé');
    // annulation par écriture inverse : la dépense et son écriture d'origine restent consultables
    try {
      const x = db.prepare('SELECT * FROM expenses WHERE id=?').get(Number(req.params.id));
      if (!x) return err(res, 404, 'Introuvable');
      if (x.voided_at) return err(res, 400, 'Dépense déjà annulée');
      tx(() => {
        const original = entryOf('expense', x.id);
        if (original) reverse(original, { label: `Annulation : ${x.label}`, source_type: 'expense_void', source_id: x.id, user: req.user.id });
        db.prepare("UPDATE expenses SET voided_at=datetime('now') WHERE id=?").run(x.id);
      });
      audit(req.user, 'delete', 'expenses', x.id, { voided: x });
      res.json({ ok: true });
    } catch (e) { sendErr(res, e); }
  });

  registerAccountingOps(api, { addEntry, reverse, assertOpen, taxConfig, entryOf });
}
