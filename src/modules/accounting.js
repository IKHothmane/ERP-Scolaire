import { db, tx } from '../db.js';
import { can, audit } from '../auth.js';
import { err, today, isDate, coerce, T, R, D, E, I, dbMsg, mountCrud } from '../core.js';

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

function ensureChart() {
  const ins = db.prepare('INSERT OR IGNORE INTO accounts(code,name,class) VALUES (?,?,?)');
  for (const [code, name] of CHART) ins.run(String(code), name, Number(String(code)[0]));
  for (const [code, name] of JOURNALS) db.prepare('INSERT OR IGNORE INTO journals(code,name) VALUES (?,?)').run(code, name);
}
ensureChart();

const acc = (code) => db.prepare('SELECT id FROM accounts WHERE code=?').get(String(code)).id;
const jr = (code) => db.prepare('SELECT id FROM journals WHERE code=?').get(code).id;

function addEntry({ journal, date, label, ref, source_type, source_id, lines, user }) {
  const dr = lines.reduce((s, l) => s + (l.debit || 0), 0), cr = lines.reduce((s, l) => s + (l.credit || 0), 0);
  if (Math.abs(dr - cr) > 0.005) throw new Error('Écriture déséquilibrée');
  if (!lines.length) throw new Error('Écriture vide');
  const r = db.prepare('INSERT INTO entries(journal_id,date,label,ref,source_type,source_id,created_by) VALUES (?,?,?,?,?,?,?)')
    .run(jr(journal), date, label, ref ?? null, source_type ?? null, source_id ?? null, user ?? null);
  const id = Number(r.lastInsertRowid);
  for (const l of lines) db.prepare('INSERT INTO entry_lines(entry_id,account_id,debit,credit,label) VALUES (?,?,?,?,?)').run(id, l.account_id ?? acc(l.code), l.debit || 0, l.credit || 0, l.label ?? null);
  return id;
}

/** Facture -> débit Clients, crédit Produits. */
export function postInvoice(inv) {
  const net = Math.round((inv.amount - (inv.discount || 0)) * 100) / 100;
  if (net <= 0) return;
  addEntry({ journal: 'VT', date: inv.issue_date, label: `Facture ${inv.number} - ${inv.label}`, ref: inv.number, source_type: 'invoice', source_id: inv.id,
    lines: [{ code: 3421, debit: net }, { code: REVENUE[inv.kind] || 71249, credit: net }] });
}
/** Paiement -> débit Caisse/Banque, crédit Clients. */
export function postPayment(p, invNumber) {
  addEntry({ journal: p.method === 'especes' ? 'CA' : 'BQ', date: p.paid_on, label: `Règlement ${invNumber || ''}`.trim(), ref: p.reference || invNumber, source_type: 'payment', source_id: p.id,
    lines: [{ code: p.method === 'especes' ? 5161 : 5141, debit: p.amount }, { code: 3421, credit: p.amount }] });
}
export function unpostInvoice(id) { db.prepare("DELETE FROM entries WHERE source_type='invoice' AND source_id=?").run(id); }

/** Rattrape les factures / paiements sans écriture (idempotent). */
export function backfillAccounting() {
  tx(() => {
    const invs = db.prepare(`SELECT i.* FROM invoices i WHERE i.cancelled=0 AND NOT EXISTS (SELECT 1 FROM entries e WHERE e.source_type='invoice' AND e.source_id=i.id)`).all();
    for (const i of invs) postInvoice(i);
    const pays = db.prepare(`SELECT p.*, i.number FROM payments p JOIN invoices i ON i.id=p.invoice_id WHERE NOT EXISTS (SELECT 1 FROM entries e WHERE e.source_type='payment' AND e.source_id=p.id)`).all();
    for (const p of pays) postPayment(p, p.number);
  });
}

export function createExpense(x, userId) {
  return tx(() => {
    const r = db.prepare('INSERT INTO expenses(date,label,account_id,amount,payee,method,ref) VALUES (?,?,?,?,?,?,?)').run(x.date, x.label, x.account.id, x.amount, x.payee ?? null, x.method, x.ref ?? null);
    const xid = Number(r.lastInsertRowid);
    const eid = addEntry({ journal: 'AC', date: x.date, label: x.label, ref: x.ref, source_type: 'expense', source_id: xid, user: userId,
      lines: [{ account_id: x.account.id, debit: x.amount }, { code: x.method === 'especes' ? 5161 : 5141, credit: x.amount }] });
    db.prepare('UPDATE expenses SET entry_id=? WHERE id=?').run(eid, xid);
    return xid;
  });
}
export const accountByCode = (code) => db.prepare('SELECT * FROM accounts WHERE code=?').get(String(code));

const ACC = ['admin', 'directeur', 'comptable'];
export function registerAccounting(api) {
  const guard = (req, res) => { if (!can(req.user, 'accounts', 'read')) { err(res, 403, 'Accès refusé'); return false; } return true; };

  mountCrud(api, 'accounts', { table: 'accounts', order: 'code', search: ['code', 'name'], f: { code: T(true, 12), name: T(true), class: I(true), active: { t: 'b' } } });

  api.get('/accounting/journals', (req, res) => { if (guard(req, res)) res.json(db.prepare('SELECT * FROM journals ORDER BY code').all()); });

  api.get('/accounting/entries', (req, res) => {
    if (!guard(req, res)) return;
    const where = [], params = [];
    if (req.query.journal) { where.push('j.code=?'); params.push(String(req.query.journal)); }
    if (isDate(req.query.from)) { where.push('e.date>=?'); params.push(req.query.from); }
    if (isDate(req.query.to)) { where.push('e.date<=?'); params.push(req.query.to); }
    const rows = db.prepare(`SELECT e.*, j.code AS journal, (SELECT SUM(debit) FROM entry_lines WHERE entry_id=e.id) AS total
      FROM entries e JOIN journals j ON j.id=e.journal_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY e.date DESC, e.id DESC LIMIT 500`).all(...params);
    res.json(rows);
  });
  api.get('/accounting/entries/:id', (req, res) => {
    if (!guard(req, res)) return;
    const e = db.prepare('SELECT e.*, j.code AS journal FROM entries e JOIN journals j ON j.id=e.journal_id WHERE e.id=?').get(Number(req.params.id));
    if (!e) return err(res, 404, 'Introuvable');
    e.lines = db.prepare('SELECT l.*, a.code, a.name FROM entry_lines l JOIN accounts a ON a.id=l.account_id WHERE entry_id=?').all(e.id);
    res.json(e);
  });
  api.post('/accounting/entries', (req, res) => {
    if (!can(req.user, 'entries', 'write')) return err(res, 403, 'Accès refusé');
    try {
      const b = req.body || {};
      const lines = (Array.isArray(b.lines) ? b.lines : []).map((l) => ({ account_id: Number(l.account_id), debit: Number(l.debit) || 0, credit: Number(l.credit) || 0, label: l.label ? String(l.label).slice(0, 120) : null }));
      if (lines.length < 2 || lines.some((l) => !l.account_id || (l.debit > 0) === (l.credit > 0))) throw new Error('Chaque ligne doit avoir un compte et un montant au débit OU au crédit');
      const id = tx(() => addEntry({ journal: coerce(E(JOURNALS.map((j) => j[0]), true), b.journal || 'OD', 'journal'), date: coerce(D(true), b.date || today(), 'date'),
        label: coerce(T(true), b.label, 'label'), ref: b.ref ? String(b.ref).slice(0, 40) : null, lines, user: req.user.id }));
      audit(req.user, 'create', 'entries', id);
      res.status(201).json({ id });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/accounting/entries/:id', (req, res) => {
    if (!can(req.user, 'entries', 'write')) return err(res, 403, 'Accès refusé');
    const e = db.prepare('SELECT source_type FROM entries WHERE id=?').get(Number(req.params.id));
    if (!e) return err(res, 404, 'Introuvable');
    if (e.source_type) return err(res, 400, 'Écriture automatique : annulez la facture ou le paiement d\'origine');
    db.prepare('DELETE FROM entries WHERE id=?').run(Number(req.params.id));
    audit(req.user, 'delete', 'entries', Number(req.params.id));
    res.json({ ok: true });
  });

  api.get('/accounting/trial-balance', (req, res) => {
    if (!guard(req, res)) return;
    const from = isDate(req.query.from) ? req.query.from : '0000-01-01', to = isDate(req.query.to) ? req.query.to : '9999-12-31';
    const rows = db.prepare(`SELECT a.id, a.code, a.name, a.class, COALESCE(SUM(l.debit),0) AS debit, COALESCE(SUM(l.credit),0) AS credit
      FROM accounts a JOIN entry_lines l ON l.account_id=a.id JOIN entries e ON e.id=l.entry_id WHERE e.date BETWEEN ? AND ? GROUP BY a.id ORDER BY a.code`).all(from, to)
      .map((r) => ({ ...r, balance_debit: Math.max(0, r.debit - r.credit), balance_credit: Math.max(0, r.credit - r.debit) }));
    const sum = (k) => Math.round(rows.reduce((s, r) => s + r[k], 0) * 100) / 100;
    res.json({ rows, totals: { debit: sum('debit'), credit: sum('credit'), balance_debit: sum('balance_debit'), balance_credit: sum('balance_credit') } });
  });
  api.get('/accounting/ledger/:accountId', (req, res) => {
    if (!guard(req, res)) return;
    const a = db.prepare('SELECT * FROM accounts WHERE id=?').get(Number(req.params.accountId));
    if (!a) return err(res, 404, 'Compte introuvable');
    let bal = 0;
    const rows = db.prepare(`SELECT e.date, e.label, e.ref, j.code AS journal, l.debit, l.credit FROM entry_lines l JOIN entries e ON e.id=l.entry_id JOIN journals j ON j.id=e.journal_id
      WHERE l.account_id=? ORDER BY e.date, e.id`).all(a.id).map((r) => { bal += r.debit - r.credit; return { ...r, balance: Math.round(bal * 100) / 100 }; });
    res.json({ account: a, rows: rows.slice(-500), balance: Math.round(bal * 100) / 100 });
  });
  api.get('/accounting/income-statement', (req, res) => {
    if (!guard(req, res)) return;
    const from = isDate(req.query.from) ? req.query.from : '0000-01-01', to = isDate(req.query.to) ? req.query.to : '9999-12-31';
    const rows = db.prepare(`SELECT a.code, a.name, a.class, COALESCE(SUM(l.credit - l.debit),0) AS net FROM accounts a JOIN entry_lines l ON l.account_id=a.id JOIN entries e ON e.id=l.entry_id
      WHERE a.class IN (6,7) AND e.date BETWEEN ? AND ? GROUP BY a.id ORDER BY a.code`).all(from, to);
    const produits = rows.filter((r) => r.class === 7).map((r) => ({ code: r.code, name: r.name, amount: r.net }));
    const charges = rows.filter((r) => r.class === 6).map((r) => ({ code: r.code, name: r.name, amount: -r.net }));
    const tp = produits.reduce((s, r) => s + r.amount, 0), tc = charges.reduce((s, r) => s + r.amount, 0);
    res.json({ produits, charges, total_produits: tp, total_charges: tc, resultat: Math.round((tp - tc) * 100) / 100 });
  });

  /* dépenses : crée l'écriture (charge au débit, caisse/banque au crédit) */
  api.get('/expenses', (req, res) => {
    if (!guard(req, res)) return;
    res.json(db.prepare('SELECT x.*, a.code, a.name AS account FROM expenses x JOIN accounts a ON a.id=x.account_id ORDER BY x.date DESC, x.id DESC LIMIT 500').all());
  });
  api.post('/expenses', (req, res) => {
    if (!can(req.user, 'expenses', 'write')) return err(res, 403, 'Accès refusé');
    try {
      const b = req.body || {};
      const amount = coerce(R(true), b.amount, 'amount');
      if (amount <= 0) throw new Error('Montant invalide');
      const account = db.prepare('SELECT * FROM accounts WHERE id=?').get(coerce(I(true), b.account_id, 'account_id'));
      if (!account || account.class !== 6) throw new Error('Choisir un compte de charges (classe 6)');
      const method = coerce(E(['especes', 'cheque', 'virement', 'carte', 'autre'], true), b.method || 'especes', 'method');
      const date = coerce(D(true), b.date || today(), 'date'), label = coerce(T(true), b.label, 'label');
      const id = createExpense({ date, label, account, amount, payee: b.payee ? String(b.payee).slice(0, 100) : null, method, ref: b.ref ? String(b.ref).slice(0, 40) : null }, req.user.id);
      audit(req.user, 'create', 'expenses', id);
      res.status(201).json({ id });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/expenses/:id', (req, res) => {
    if (!can(req.user, 'expenses', 'write')) return err(res, 403, 'Accès refusé');
    tx(() => { db.prepare("DELETE FROM entries WHERE source_type='expense' AND source_id=?").run(Number(req.params.id)); db.prepare('DELETE FROM expenses WHERE id=?').run(Number(req.params.id)); });
    res.json({ ok: true });
  });
}
export { ACC };
