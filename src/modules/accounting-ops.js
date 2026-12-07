/* Comptabilité : fournisseurs, banque et caisse, rapprochement, immobilisations et pièces justificatives.
   Le moteur d'écritures est fourni par accounting.js (aucun import en retour). */
import crypto from 'node:crypto';
import express from 'express';
import { db, tx } from '../db.js';
import { can, audit } from '../auth.js';
import { err, today, isDate, round2, T, I, R, D, E, coerce, sendErr, pageParams, HttpError } from '../core.js';

const SUM = (expr) => `COALESCE(SUM(CAST(ROUND((${expr})*100) AS INTEGER)),0)/100.0`;
const cents = (x) => Math.round(round2(x) * 100);
const METHODS = ['especes', 'cheque', 'virement', 'carte', 'autre'];
/** Catégorie -> [compte de charge proposé (modifiable), compte de dette]. */
const CATEGORIES = {
  salaires: ['6171', '4432'], cnss: ['6174', '4441'], loyer: ['6131', '4411'], eau: ['6125', '4411'], electricite: ['6125', '4411'],
  entretien: ['6133', '4411'], fournitures: ['6121', '4411'], assurance: ['6134', '4411'], transport: ['6142', '4411'], autres: [null, '4411'],
};
const ASSET_KINDS = ['equipement', 'vehicule', 'mobilier', 'informatique'];
const MIMES = { 'application/pdf': [0x25, 0x50, 0x44, 0x46], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/jpeg': [0xff, 0xd8, 0xff] };
const DOC_TABLES = { entry: 'entries', bill: 'supplier_bills', asset: 'assets' };

const amountOf = (v, name = 'amount') => { const n = round2(coerce(R(true), v, name)); if (!(n > 0)) throw new Error('Montant invalide'); return n; };
const text = (v, max = 120) => (v ? String(v).trim().slice(0, max) || null : null);
const keyOf = (v) => (v ? String(v).slice(0, 60) : null);
const reasonOf = (v) => { const s = String(v || '').trim(); if (s.length < 3) throw new Error('Motif obligatoire (3 caractères minimum)'); return s.slice(0, 200); };
const accountId = (code) => db.prepare('SELECT id FROM accounts WHERE code=?').get(String(code))?.id;
const activeAccount = (id, label = 'Compte') => {
  const a = db.prepare('SELECT * FROM accounts WHERE id=? AND COALESCE(active,1)=1').get(Number(id));
  if (!a) throw new Error(`${label} introuvable ou désactivé`);
  return a;
};
const treasuryOf = (id) => {
  const t = db.prepare('SELECT * FROM treasury_accounts WHERE id=? AND active=1').get(Number(id));
  if (!t) throw new Error('Compte de trésorerie introuvable ou désactivé');
  return t;
};
const bookBalance = (account) => db.prepare(`SELECT ${SUM('l.debit - l.credit')} s FROM entry_lines l JOIN entries e ON e.id=l.entry_id WHERE l.account_id=? AND e.status<>'brouillon'`).get(account).s;
const assertCash = (treasury, amount) => {
  if (treasury.kind === 'caisse' && cents(amount) > cents(bookBalance(treasury.account_id))) throw new Error('Solde de caisse insuffisant');
};
const journalOf = (treasury) => (treasury.kind === 'caisse' ? 'CA' : 'BQ');

const BILL_PAID = "(SELECT COALESCE(SUM(CAST(ROUND(p.amount*100) AS INTEGER)),0)/100.0 FROM bill_payments p WHERE p.bill_id=b.id AND p.voided_at IS NULL)";
const billSql = () => `SELECT x.*, ROUND(x.amount - x.paid, 2) AS balance,
  CASE WHEN x.voided_at IS NOT NULL THEN 'annulee' WHEN x.amount - x.paid <= 0.005 THEN 'payee' WHEN x.due_date < '${today()}' THEN 'en_retard' WHEN x.paid > 0 THEN 'partielle' ELSE 'a_payer' END AS status
  FROM (SELECT b.*, s.name AS supplier, ${BILL_PAID} AS paid, (SELECT d.id FROM accounting_documents d WHERE d.entity='bill' AND d.entity_id=b.id ORDER BY d.id DESC LIMIT 1) AS document_id
    FROM supplier_bills b LEFT JOIN suppliers s ON s.id=b.supplier_id) x`;

/* ---------- amortissements ---------- */
const exerciseStartMonth = () => Number(db.prepare('SELECT start_date FROM fiscal_years ORDER BY start_date LIMIT 1').get()?.start_date.slice(5, 7)) || 1;
const monthIndex = (date) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
const isoMonth = (index, last = false) => {
  const y = Math.floor(index / 12), m = index % 12;
  return last ? new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10) : `${y}-${String(m + 1).padStart(2, '0')}-01`;
};
/** Tableau par exercice, en centimes exacts ; prorata mensuel à partir du mois d'acquisition. */
export function depreciationSchedule(asset, startMonth = exerciseStartMonth()) {
  const base = cents(asset.value) - cents(asset.residual || 0);
  const total = asset.years * 12;
  const first = monthIndex(asset.acquired_on);
  let periodStart = Number(asset.acquired_on.slice(0, 4)) * 12 + startMonth - 1;
  if (periodStart > first) periodStart -= 12;
  const rows = [];
  let used = 0, done = 0;
  for (let guard = 0; guard < 60 && done < base; guard++, periodStart += 12) {
    const months = Math.min(periodStart + 12, first + total) - Math.max(periodStart, first);
    if (months <= 0) break;
    let charge;
    if (asset.method === 'degressif') {
      const left = base - done, remaining = total - used;
      charge = Math.max(Math.round(left * (asset.coefficient / asset.years) * (months / 12)), Math.round((left * months) / remaining));
      charge = Math.min(charge, left);
    } else charge = Math.round((base * (used + months)) / total) - done;
    used += months;
    if (used >= total) charge = base - done;
    done += charge;
    rows.push({ year: Math.floor(periodStart / 12), from: isoMonth(periodStart), to: isoMonth(periodStart + 11, true), months, amount: charge / 100, cumulated: done / 100, nbv: (cents(asset.value) - done) / 100 });
  }
  return rows;
}

export function registerAccountingOps(api, { addEntry, reverse, assertOpen, taxConfig, entryOf }) {
  const guard = (req, res) => { if (!can(req.user, 'accounts', 'read')) { err(res, 403, 'Accès refusé'); return false; } return true; };
  const action = (resource, fn) => (req, res) => {
    if (!can(req.user, resource, 'write')) return err(res, 403, 'Accès refusé');
    try { fn(req, res); } catch (e) { sendErr(res, e); }
  };
  const view = (fn) => (req, res) => { if (!guard(req, res)) return; try { fn(req, res); } catch (e) { sendErr(res, e); } };
  const paged = (req, res, sql, params, order) => {
    const { limit, offset } = pageParams(req, 10000, 25);
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) c FROM (${sql})`).get(...params).c));
    res.json(db.prepare(`${sql} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`).all(...params));
  };

  /* ---------- pièces justificatives ---------- */
  const parent = (entity, id) => {
    if (!DOC_TABLES[entity]) throw new HttpError(404, 'Introuvable');
    const row = db.prepare(`SELECT * FROM ${DOC_TABLES[entity]} WHERE id=?`).get(Number(id));
    if (!row) throw new HttpError(404, 'Introuvable');
    return row;
  };
  api.get('/accounting/documents/:entity/:id', view((req, res) => {
    parent(req.params.entity, req.params.id);
    res.json(db.prepare('SELECT id, name, size, uploaded_at FROM accounting_documents WHERE entity=? AND entity_id=? ORDER BY id').all(req.params.entity, Number(req.params.id)));
  }));
  const raw = express.raw({ type: Object.keys(MIMES), limit: '4mb' });
  const upload = (req, res, next) => raw(req, res, (e) => (e ? err(res, 413, 'Fichier trop volumineux (4 Mo maximum)') : next()));
  api.post('/accounting/documents/:entity/:id', upload, action('entries', (req, res) => {
    parent(req.params.entity, req.params.id);
    const mime = String(req.headers['content-type'] || '').split(';')[0];
    if (!MIMES[mime] || !Buffer.isBuffer(req.body) || !MIMES[mime].every((b, i) => req.body[i] === b)) throw new Error('Fichier PDF, PNG ou JPEG requis');
    if (db.prepare('SELECT COUNT(*) n FROM accounting_documents WHERE entity=? AND entity_id=?').get(req.params.entity, Number(req.params.id)).n >= 5) throw new HttpError(409, 'Cinq pièces maximum');
    const name = String(req.query.name || 'justificatif').replace(/[\\/\r\n"]/g, '_').slice(0, 120);
    const id = Number(db.prepare('INSERT INTO accounting_documents(entity,entity_id,name,mime,size,data,uploaded_by) VALUES (?,?,?,?,?,?,?)')
      .run(req.params.entity, Number(req.params.id), name, mime, req.body.length, req.body, req.user.id).lastInsertRowid);
    audit(req.user, 'attach', DOC_TABLES[req.params.entity], Number(req.params.id), { document: id, name });
    res.status(201).json({ id });
  }));
  api.get('/accounting/files/:docId', view((req, res) => {
    const d = db.prepare('SELECT * FROM accounting_documents WHERE id=?').get(Number(req.params.docId));
    if (!d) throw new HttpError(404, 'Introuvable');
    audit(req.user, 'download', 'accounting_documents', d.id);
    res.setHeader('Content-Type', d.mime);
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(d.name)}`);
    res.end(Buffer.from(d.data));
  }));

  /* ---------- fournisseurs et factures ---------- */
  api.get('/accounting/suppliers', view((req, res) => {
    res.json(db.prepare(`SELECT s.*, (SELECT ${SUM('x.balance')} FROM (${billSql()}) x WHERE x.supplier_id=s.id AND x.voided_at IS NULL) AS due FROM suppliers s ORDER BY s.active DESC, s.name`).all());
  }));
  const supplierData = (b) => ({ name: coerce(T(true, 120), b.name, 'name'), ice: text(b.ice, 30), if_number: text(b.if_number, 30), phone: text(b.phone, 30), email: text(b.email), address: text(b.address, 200), active: b.active === undefined || b.active ? 1 : 0 });
  api.post('/accounting/suppliers', action('expenses', (req, res) => {
    const d = supplierData(req.body || {});
    const id = Number(db.prepare('INSERT INTO suppliers(name,ice,if_number,phone,email,address,active) VALUES (?,?,?,?,?,?,?)').run(...Object.values(d)).lastInsertRowid);
    audit(req.user, 'create', 'suppliers', id, d);
    res.status(201).json({ id });
  }));
  api.put('/accounting/suppliers/:id', action('expenses', (req, res) => {
    const before = db.prepare('SELECT * FROM suppliers WHERE id=?').get(Number(req.params.id));
    if (!before) throw new HttpError(404, 'Fournisseur introuvable');
    const d = supplierData({ ...before, ...req.body });
    db.prepare('UPDATE suppliers SET name=?,ice=?,if_number=?,phone=?,email=?,address=?,active=? WHERE id=?').run(...Object.values(d), before.id);
    audit(req.user, 'update', 'suppliers', before.id, d);
    res.json({ ok: true });
  }));

  api.get('/accounting/bills', view((req, res) => {
    const q = req.query, where = ['1=1'], params = [];
    if (q.supplier_id) { where.push('supplier_id=?'); params.push(Number(q.supplier_id)); }
    if (CATEGORIES[q.category]) { where.push('category=?'); params.push(q.category); }
    if (isDate(q.from)) { where.push('date>=?'); params.push(q.from); }
    if (isDate(q.to)) { where.push('date<=?'); params.push(q.to); }
    if (['a_payer', 'partielle', 'payee', 'en_retard', 'annulee'].includes(q.status)) where.push(`status='${q.status}'`);
    if (q.open === '1') where.push("status IN ('a_payer','partielle','en_retard')");
    const search = String(q.q || '').trim().slice(0, 80);
    if (search) { const like = `%${search}%`; where.push('(label LIKE ? OR number LIKE ? OR supplier LIKE ?)'); params.push(like, like, like); }
    paged(req, res, `SELECT * FROM (${billSql()}) WHERE ${where.join(' AND ')}`, params, 'date DESC, id DESC');
  }));
  api.get('/accounting/bills/:id', view((req, res) => {
    const bill = db.prepare(`SELECT * FROM (${billSql()}) WHERE id=?`).get(Number(req.params.id));
    if (!bill) throw new HttpError(404, 'Facture fournisseur introuvable');
    res.json({ bill, payments: db.prepare('SELECT p.*, t.name AS treasury FROM bill_payments p JOIN treasury_accounts t ON t.id=p.treasury_id WHERE p.bill_id=? ORDER BY p.id').all(bill.id),
      documents: db.prepare("SELECT id, name, size FROM accounting_documents WHERE entity='bill' AND entity_id=? ORDER BY id").all(bill.id) });
  }));
  api.post('/accounting/bills', action('expenses', (req, res) => {
    const b = req.body || {}, requestKey = keyOf(b.request_key);
    const id = tx(() => {
      const done = requestKey && db.prepare('SELECT id FROM supplier_bills WHERE request_key=?').get(requestKey);
      if (done) return done.id;
      const category = coerce(E(Object.keys(CATEGORIES), true), b.category, 'category');
      const [charge, counterpart] = CATEGORIES[category];
      const account = activeAccount(b.account_id || accountId(charge), 'Compte de charges');
      if (account.class !== 6) throw new Error('Choisir un compte de charges (classe 6)');
      const supplier = b.supplier_id ? db.prepare('SELECT * FROM suppliers WHERE id=? AND active=1').get(Number(b.supplier_id)) : null;
      if (!supplier && !['salaires', 'cnss'].includes(category)) throw new Error('Choisir un fournisseur');
      const amount = amountOf(b.amount);
      const vat = round2(Number(b.vat_amount) || 0);
      if (vat < 0 || vat >= amount) throw new Error('Montant de TVA invalide');
      if (vat && taxConfig().regime !== 'assujetti') throw new Error('TVA récupérable : configurez d’abord le régime « assujetti »');
      const date = coerce(D(true), b.date, 'date'), due = coerce(D(true), b.due_date || b.date, 'due_date');
      const label = coerce(T(true), b.label, 'label'), number = text(b.number, 40);
      if (number && db.prepare('SELECT 1 FROM supplier_bills WHERE supplier_id IS ? AND number=? AND voided_at IS NULL').get(supplier?.id ?? null, number)) throw new Error('Cette facture fournisseur est déjà enregistrée');
      const billId = Number(db.prepare(`INSERT INTO supplier_bills(supplier_id,number,date,due_date,label,category,account_id,counterpart_id,amount,vat_amount,created_by,request_key)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(supplier?.id ?? null, number, date, due, label, category, account.id, accountId(counterpart), amount, vat, req.user.id, requestKey).lastInsertRowid);
      const lines = [{ account_id: account.id, debit: round2(amount - vat) }, { account_id: accountId(counterpart), credit: amount, supplier_id: supplier?.id }];
      if (vat) lines.push({ account_id: accountId('3455'), debit: vat });
      addEntry({ journal: 'AC', date, label: `Facture fournisseur - ${label}`, ref: number, source_type: 'bill', source_id: billId, lines, user: req.user.id });
      audit(req.user, 'create', 'supplier_bills', billId, { amount, category });
      return billId;
    });
    res.status(201).json({ id });
  }));
  api.post('/accounting/bills/:id/payments', action('expenses', (req, res) => {
    const b = req.body || {}, requestKey = keyOf(b.request_key);
    const id = tx(() => {
      const done = requestKey && db.prepare('SELECT id FROM bill_payments WHERE request_key=?').get(requestKey);
      if (done) return done.id;
      const bill = db.prepare(`SELECT * FROM (${billSql()}) WHERE id=?`).get(Number(req.params.id));
      if (!bill || bill.voided_at) throw new Error('Facture fournisseur introuvable ou annulée');
      const amount = amountOf(b.amount);
      if (cents(amount) > cents(bill.balance)) throw new Error(`Le montant dépasse le solde restant (${bill.balance.toFixed(2)} MAD)`);
      const treasury = treasuryOf(b.treasury_id);
      assertCash(treasury, amount);
      const method = coerce(E(METHODS, true), b.method || (treasury.kind === 'caisse' ? 'especes' : 'virement'), 'method');
      const date = coerce(D(true), b.paid_on || today(), 'paid_on');
      if (date > today()) throw new Error('La date du paiement ne peut pas être dans le futur');
      const pid = Number(db.prepare('INSERT INTO bill_payments(bill_id,amount,paid_on,treasury_id,method,reference,created_by,request_key) VALUES (?,?,?,?,?,?,?,?)')
        .run(bill.id, amount, date, treasury.id, method, text(b.reference, 60), req.user.id, requestKey).lastInsertRowid);
      addEntry({ journal: journalOf(treasury), date, label: `Paiement fournisseur - ${bill.label}`, ref: text(b.reference, 40) || bill.number, source_type: 'bill_payment', source_id: pid,
        lines: [{ account_id: bill.counterpart_id, debit: amount, supplier_id: bill.supplier_id }, { account_id: treasury.account_id, credit: amount }], user: req.user.id });
      audit(req.user, 'payment', 'supplier_bills', bill.id, { amount, payment: pid });
      return pid;
    });
    res.status(201).json({ id });
  }));
  api.post('/accounting/bills/:id/cancel', action('expenses', (req, res) => {
    const reason = reasonOf(req.body?.reason);
    tx(() => {
      const bill = db.prepare(`SELECT * FROM (${billSql()}) WHERE id=?`).get(Number(req.params.id));
      if (!bill || bill.voided_at) throw new Error('Facture fournisseur introuvable ou déjà annulée');
      if (bill.paid > 0) throw new Error('Annulez d’abord les paiements de cette facture');
      const original = entryOf('bill', bill.id);
      if (original) reverse(original, { label: `Annulation facture fournisseur - ${bill.label}`, source_type: 'bill_void', source_id: bill.id, user: req.user.id });
      db.prepare("UPDATE supplier_bills SET voided_at=datetime('now'), void_reason=? WHERE id=?").run(reason, bill.id);
      audit(req.user, 'cancel', 'supplier_bills', bill.id, { reason });
    });
    res.json({ ok: true });
  }));
  api.post('/accounting/bill-payments/:id/cancel', action('expenses', (req, res) => {
    const reason = reasonOf(req.body?.reason);
    tx(() => {
      const p = db.prepare('SELECT * FROM bill_payments WHERE id=?').get(Number(req.params.id));
      if (!p || p.voided_at) throw new Error('Paiement introuvable ou déjà annulé');
      const original = entryOf('bill_payment', p.id);
      if (original) reverse(original, { label: `Annulation paiement fournisseur`, source_type: 'bill_payment_void', source_id: p.id, user: req.user.id });
      db.prepare("UPDATE bill_payments SET voided_at=datetime('now'), void_reason=? WHERE id=?").run(reason, p.id);
      audit(req.user, 'payment-void', 'supplier_bills', p.bill_id, { reason, amount: p.amount });
    });
    res.json({ ok: true });
  }));

  /* ---------- banque et caisse ---------- */
  api.get('/accounting/treasury', view((req, res) => {
    const rows = db.prepare('SELECT t.*, a.code FROM treasury_accounts t JOIN accounts a ON a.id=t.account_id ORDER BY t.active DESC, t.kind, a.code').all();
    const session = db.prepare('SELECT * FROM cash_sessions WHERE treasury_id=? AND closed_at IS NULL');
    res.json(rows.map((t) => ({ ...t, balance: bookBalance(t.account_id), session: session.get(t.id) || null })));
  }));
  api.post('/accounting/treasury', action('accounts', (req, res) => {
    const b = req.body || {};
    const kind = coerce(E(['banque', 'caisse'], true), b.kind, 'kind'), name = coerce(T(true, 80), b.name, 'name');
    const id = tx(() => {
      // chaque banque ou caisse a son propre sous-compte (5141x / 5161x)
      const prefix = kind === 'banque' ? '5141' : '5161';
      let n = 1;
      while (accountId(prefix + n)) n++;
      const account = Number(db.prepare('INSERT INTO accounts(code,name,class,active) VALUES (?,?,5,1)').run(prefix + n, name).lastInsertRowid);
      return Number(db.prepare('INSERT INTO treasury_accounts(name,kind,account_id,bank_name,rib) VALUES (?,?,?,?,?)').run(name, kind, account, text(b.bank_name), text(b.rib, 40)).lastInsertRowid);
    });
    audit(req.user, 'create', 'treasury_accounts', id, { name, kind });
    res.status(201).json({ id });
  }));
  api.put('/accounting/treasury/:id', action('accounts', (req, res) => {
    const t = db.prepare('SELECT t.*, a.code FROM treasury_accounts t JOIN accounts a ON a.id=t.account_id WHERE t.id=?').get(Number(req.params.id));
    if (!t) throw new HttpError(404, 'Compte de trésorerie introuvable');
    const b = req.body || {};
    const active = b.active === undefined ? t.active : b.active ? 1 : 0;
    if (!active && ['5141', '5161'].includes(t.code)) throw new HttpError(409, 'Compte utilisé par les encaissements de Finances');
    if (!active && cents(bookBalance(t.account_id)) !== 0) throw new HttpError(409, 'Le solde doit être nul avant la désactivation');
    db.prepare('UPDATE treasury_accounts SET name=?, bank_name=?, rib=?, active=? WHERE id=?')
      .run(b.name === undefined ? t.name : coerce(T(true, 80), b.name, 'name'), b.bank_name === undefined ? t.bank_name : text(b.bank_name), b.rib === undefined ? t.rib : text(b.rib, 40), active, t.id);
    audit(req.user, 'update', 'treasury_accounts', t.id, b);
    res.json({ ok: true });
  }));
  api.get('/accounting/treasury/:id/movements', view((req, res) => {
    const t = db.prepare('SELECT * FROM treasury_accounts WHERE id=?').get(Number(req.params.id));
    if (!t) throw new HttpError(404, 'Introuvable');
    const where = ['l.account_id=?', "e.status<>'brouillon'"], params = [t.account_id];
    if (isDate(req.query.from)) { where.push('e.date>=?'); params.push(req.query.from); }
    if (isDate(req.query.to)) { where.push('e.date<=?'); params.push(req.query.to); }
    paged(req, res, `SELECT l.id, e.id AS entry_id, e.date, e.label, e.ref, l.debit, l.credit FROM entry_lines l JOIN entries e ON e.id=l.entry_id WHERE ${where.join(' AND ')}`, params, 'date DESC, entry_id DESC');
  }));
  const operation = (req, res, build) => {
    const b = req.body || {}, requestKey = keyOf(b.request_key);
    const id = tx(() => {
      const done = requestKey && db.prepare('SELECT id FROM entries WHERE request_key=?').get(requestKey);
      if (done) return done.id;
      const amount = amountOf(b.amount), date = coerce(D(true), b.date || today(), 'date');
      if (date > today()) throw new Error('La date ne peut pas être dans le futur');
      const entry = addEntry({ ...build(b, amount), date, ref: text(b.ref, 40), user: req.user.id, request_key: requestKey });
      audit(req.user, 'create', 'entries', entry, { treasury: true, amount });
      return entry;
    });
    res.status(201).json({ id });
  };
  api.post('/accounting/treasury/:id/movements', action('entries', (req, res) => operation(req, res, (b, amount) => {
    const t = treasuryOf(req.params.id);
    const kind = coerce(E(['entree', 'sortie'], true), b.type, 'type');
    const other = activeAccount(b.account_id, 'Compte de contrepartie');
    if (other.id === t.account_id) throw new Error('La contrepartie doit être un autre compte');
    if (kind === 'sortie') assertCash(t, amount);
    const own = { account_id: t.account_id, [kind === 'entree' ? 'debit' : 'credit']: amount };
    const counter = { account_id: other.id, [kind === 'entree' ? 'credit' : 'debit']: amount };
    return { journal: journalOf(t), label: coerce(T(true), b.label, 'label'), lines: [own, counter] };
  })));
  api.post('/accounting/transfers', action('entries', (req, res) => operation(req, res, (b, amount) => {
    const from = treasuryOf(b.from_id), to = treasuryOf(b.to_id);
    if (from.id === to.id) throw new Error('Choisissez deux comptes différents');
    assertCash(from, amount);
    return { journal: 'OD', label: text(b.label) || `Virement interne ${from.name} → ${to.name}`, lines: [{ account_id: to.account_id, debit: amount }, { account_id: from.account_id, credit: amount }] };
  })));

  api.get('/accounting/treasury/:id/sessions', view((req, res) => {
    paged(req, res, `SELECT c.*, o.name AS opener, z.name AS closer FROM cash_sessions c LEFT JOIN users o ON o.id=c.opened_by LEFT JOIN users z ON z.id=c.closed_by WHERE c.treasury_id=?`, [Number(req.params.id)], 'id DESC');
  }));
  const counted = (v) => { const n = round2(coerce(R(true), v, 'counted')); if (n < 0) throw new Error('Montant invalide'); return n; };
  api.post('/accounting/treasury/:id/sessions/open', action('entries', (req, res) => {
    const t = treasuryOf(req.params.id);
    if (t.kind !== 'caisse') throw new Error('Ouverture réservée aux caisses');
    if (db.prepare('SELECT 1 FROM cash_sessions WHERE treasury_id=? AND closed_at IS NULL').get(t.id)) throw new Error('Cette caisse est déjà ouverte');
    const id = Number(db.prepare("INSERT INTO cash_sessions(treasury_id,opened_at,opened_by,opening_counted,opening_book,note) VALUES (?,datetime('now'),?,?,?,?)")
      .run(t.id, req.user.id, counted(req.body?.counted), bookBalance(t.account_id), text(req.body?.note, 200)).lastInsertRowid);
    audit(req.user, 'cash-open', 'treasury_accounts', t.id, { session: id });
    res.status(201).json({ id });
  }));
  api.post('/accounting/treasury/:id/sessions/close', action('entries', (req, res) => {
    const s = db.prepare('SELECT * FROM cash_sessions WHERE treasury_id=? AND closed_at IS NULL').get(Number(req.params.id));
    if (!s) throw new Error('Aucune caisse ouverte');
    const amount = counted(req.body?.counted), book = bookBalance(treasuryOf(req.params.id).account_id), difference = round2(amount - book);
    // l'écart est tracé ; sa comptabilisation reste une décision du comptable (aucun compte imposé)
    db.prepare("UPDATE cash_sessions SET closed_at=datetime('now'), closed_by=?, closing_counted=?, closing_book=?, difference=?, note=COALESCE(?,note) WHERE id=?")
      .run(req.user.id, amount, book, difference, text(req.body?.note, 200), s.id);
    audit(req.user, 'cash-close', 'treasury_accounts', s.treasury_id, { session: s.id, difference });
    res.json({ difference });
  }));

  /* ---------- rapprochement bancaire ---------- */
  const bankOf = (id) => { const t = treasuryOf(id); if (t.kind !== 'banque') throw new Error('Rapprochement réservé aux comptes bancaires'); return t; };
  const freeLines = (t) => db.prepare(`SELECT l.id, e.date, e.label, e.ref, ROUND(l.debit - l.credit, 2) AS amount FROM entry_lines l JOIN entries e ON e.id=l.entry_id
    WHERE l.account_id=? AND e.status<>'brouillon' AND NOT EXISTS (SELECT 1 FROM bank_lines b WHERE b.entry_line_id=l.id) ORDER BY e.date DESC, l.id DESC`).all(t.account_id);
  api.post('/accounting/treasury/:id/statement', action('entries', (req, res) => {
    const t = bankOf(req.params.id);
    const rows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 2000) : [];
    if (!rows.length) throw new Error('Relevé vide');
    let inserted = 0;
    tx(() => {
      const seen = new Map();
      const ins = db.prepare('INSERT OR IGNORE INTO bank_lines(treasury_id,date,label,reference,amount,hash,imported_by) VALUES (?,?,?,?,?,?,?)');
      for (const [index, row] of rows.entries()) {
        const amount = round2(Number(row.amount));
        if (!isDate(row.date) || !Number.isFinite(amount) || !amount) throw new Error(`Ligne ${index + 1} du relevé invalide (date AAAA-MM-JJ et montant requis)`);
        const label = text(row.label, 200) || '—', reference = text(row.reference, 60);
        const base = [row.date, cents(amount), label, reference || ''].join('|');
        const n = (seen.get(base) || 0) + 1;
        seen.set(base, n);
        inserted += Number(ins.run(t.id, row.date, label, reference, amount, crypto.createHash('sha256').update(`${base}|${n}`).digest('hex'), req.user.id).changes);
      }
    });
    audit(req.user, 'import-statement', 'treasury_accounts', t.id, { rows: rows.length, inserted });
    res.status(201).json({ inserted, duplicates: rows.length - inserted });
  }));
  api.get('/accounting/treasury/:id/reconciliation', view((req, res) => {
    const t = bankOf(req.params.id);
    const lines = db.prepare(`SELECT b.*, e.label AS entry_label, e.date AS entry_date FROM bank_lines b LEFT JOIN entry_lines l ON l.id=b.entry_line_id LEFT JOIN entries e ON e.id=l.entry_id
      WHERE b.treasury_id=? ORDER BY (b.entry_line_id IS NOT NULL), b.date DESC, b.id DESC`).all(t.id);
    const free = freeLines(t);
    const total = (list) => round2(list.reduce((s, x) => s + x.amount, 0));
    res.json({ lines, unmatched_entries: free, book_balance: bookBalance(t.account_id), unmatched_statement: total(lines.filter((x) => !x.entry_line_id)), unmatched_book: total(free) });
  }));
  api.post('/accounting/treasury/:id/reconcile-auto', action('entries', (req, res) => {
    const t = bankOf(req.params.id);
    let matched = 0;
    tx(() => {
      const free = freeLines(t);
      const used = new Set();
      for (const b of db.prepare('SELECT * FROM bank_lines WHERE treasury_id=? AND entry_line_id IS NULL ORDER BY date, id').all(t.id)) {
        // uniquement les correspondances sans ambiguïté : même montant à 5 jours près
        const found = free.filter((x) => !used.has(x.id) && cents(x.amount) === cents(b.amount) && Math.abs(Date.parse(x.date) - Date.parse(b.date)) <= 5 * 864e5);
        if (found.length !== 1) continue;
        db.prepare("UPDATE bank_lines SET entry_line_id=?, matched_at=datetime('now'), matched_by=? WHERE id=?").run(found[0].id, req.user.id, b.id);
        used.add(found[0].id);
        matched++;
      }
    });
    audit(req.user, 'reconcile', 'treasury_accounts', t.id, { matched });
    res.json({ matched });
  }));
  const bankLine = (id) => { const b = db.prepare('SELECT * FROM bank_lines WHERE id=?').get(Number(id)); if (!b) throw new HttpError(404, 'Ligne introuvable'); return b; };
  api.post('/accounting/bank-lines/:id/match', action('entries', (req, res) => {
    const b = bankLine(req.params.id);
    if (b.entry_line_id) throw new Error('Ligne déjà rapprochée');
    const found = freeLines(bankOf(b.treasury_id)).find((x) => x.id === Number(req.body?.entry_line_id));
    if (!found || cents(found.amount) !== cents(b.amount)) throw new Error('Le montant de l’écriture ne correspond pas');
    db.prepare("UPDATE bank_lines SET entry_line_id=?, matched_at=datetime('now'), matched_by=? WHERE id=?").run(found.id, req.user.id, b.id);
    audit(req.user, 'reconcile', 'bank_lines', b.id, { entry_line: found.id });
    res.json({ ok: true });
  }));
  api.post('/accounting/bank-lines/:id/unmatch', action('entries', (req, res) => {
    const b = bankLine(req.params.id);
    db.prepare('UPDATE bank_lines SET entry_line_id=NULL, matched_at=NULL, matched_by=NULL WHERE id=?').run(b.id);
    audit(req.user, 'unreconcile', 'bank_lines', b.id, { entry_line: b.entry_line_id });
    res.json({ ok: true });
  }));
  api.delete('/accounting/bank-lines/:id', action('entries', (req, res) => {
    const b = bankLine(req.params.id);
    if (b.entry_line_id) throw new Error('Annulez d’abord le rapprochement');
    db.prepare('DELETE FROM bank_lines WHERE id=?').run(b.id);
    audit(req.user, 'delete', 'bank_lines', b.id, { line: b });
    res.json({ ok: true });
  }));

  /* ---------- immobilisations ---------- */
  const postedSql = '(SELECT COALESCE(SUM(CAST(ROUND(p.amount*100) AS INTEGER)),0)/100.0 FROM asset_postings p WHERE p.asset_id=a.id)';
  const assetOf = (id) => { const a = db.prepare(`SELECT a.*, ${postedSql} AS cumulated FROM assets a WHERE a.id=?`).get(Number(id)); if (!a) throw new HttpError(404, 'Immobilisation introuvable'); return a; };
  const postingsOf = (id) => db.prepare('SELECT * FROM asset_postings WHERE asset_id=? ORDER BY year').all(id);
  api.get('/accounting/assets', view((req, res) => {
    paged(req, res, `SELECT a.*, ${postedSql} AS cumulated, ROUND(a.value - ${postedSql}, 2) AS nbv FROM assets a`, [], 'acquired_on DESC, id DESC');
  }));
  api.get('/accounting/assets/:id', view((req, res) => {
    const a = assetOf(req.params.id);
    const posted = new Map(postingsOf(a.id).map((p) => [p.year, p]));
    res.json({ asset: a, schedule: depreciationSchedule(a).map((r) => ({ ...r, posted: posted.get(r.year)?.amount ?? null })) });
  }));
  const assetData = (b) => {
    const category = coerce(E(ASSET_KINDS, true), b.category, 'category');
    const method = coerce(E(['lineaire', 'degressif'], true), b.method || 'lineaire', 'method');
    const value = amountOf(b.value, 'value'), residual = round2(Number(b.residual) || 0), years = coerce(I(true), b.years, 'years');
    if (residual < 0 || residual >= value) throw new Error('Valeur résiduelle invalide');
    if (years < 1 || years > 50) throw new Error('Durée invalide (1 à 50 ans)');
    const coefficient = method === 'degressif' ? Number(b.coefficient) : null;
    if (method === 'degressif' && !(coefficient > 1 && coefficient <= 5)) throw new Error('Saisissez le coefficient dégressif applicable');
    const account = activeAccount(b.asset_account_id, 'Compte d’immobilisation');
    if (account.class !== 2) throw new Error('Choisir un compte d’immobilisation (classe 2)');
    return { label: coerce(T(true), b.label, 'label'), category, reference: text(b.reference, 60), acquired_on: coerce(D(true), b.acquired_on, 'acquired_on'), value, residual, years, method, coefficient, asset_account_id: account.id };
  };
  api.post('/accounting/assets', action('entries', (req, res) => {
    const b = req.body || {};
    const id = tx(() => {
      const d = assetData(b);
      const assetId = Number(db.prepare(`INSERT INTO assets(label,category,reference,acquired_on,value,residual,years,method,coefficient,asset_account_id,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
        .run(...Object.values(d), req.user.id).lastInsertRowid);
      if (b.counterpart_id) { // facultatif : sinon l'acquisition est supposée déjà comptabilisée
        const other = activeAccount(b.counterpart_id, 'Compte de contrepartie');
        const entry = addEntry({ journal: 'AC', date: d.acquired_on, label: `Acquisition - ${d.label}`, ref: d.reference, source_type: 'asset', source_id: assetId, user: req.user.id,
          lines: [{ account_id: d.asset_account_id, debit: d.value }, { account_id: other.id, credit: d.value }] });
        db.prepare('UPDATE assets SET acquisition_entry_id=? WHERE id=?').run(entry, assetId);
      }
      audit(req.user, 'create', 'assets', assetId, d);
      return assetId;
    });
    res.status(201).json({ id });
  }));
  const postDotation = (user, asset, row, amount, date, expense, amort) => {
    if (cents(amount) <= 0) return;
    const posting = Number(db.prepare('INSERT INTO asset_postings(asset_id,year,amount,posted_on,created_by) VALUES (?,?,?,?,?)').run(asset.id, row.year, amount, date, user.id).lastInsertRowid);
    const entry = addEntry({ journal: 'OD', date, label: `Dotation aux amortissements - ${asset.label}`, source_type: 'depreciation', source_id: posting, user: user.id,
      lines: [{ account_id: expense.id, debit: amount }, { account_id: amort.id, credit: amount }] });
    db.prepare('UPDATE asset_postings SET entry_id=? WHERE id=?').run(entry, posting);
  };
  const dotationAccounts = (b) => {
    const expense = activeAccount(b.expense_account_id, 'Compte de dotation'), amort = activeAccount(b.amort_account_id, 'Compte d’amortissement');
    if (expense.class !== 6 || amort.class !== 2) throw new Error('Dotation en classe 6, amortissement en classe 2');
    return { expense, amort };
  };
  api.post('/accounting/assets/:id/post', action('entries', (req, res) => {
    const b = req.body || {};
    tx(() => {
      const a = assetOf(req.params.id);
      if (a.disposed_on) throw new Error('Immobilisation sortie');
      const done = new Set(postingsOf(a.id).map((p) => p.year));
      const row = depreciationSchedule(a).find((r) => !done.has(r.year));
      if (!row || row.year !== Number(b.year)) throw new Error('Comptabilisez les dotations dans l’ordre des exercices');
      if (row.to > today()) throw new Error('L’exercice de cette dotation n’est pas terminé');
      const { expense, amort } = dotationAccounts(b);
      postDotation(req.user, a, row, row.amount, row.to, expense, amort);
      db.prepare('UPDATE assets SET amort_account_id=?, expense_account_id=? WHERE id=?').run(amort.id, expense.id, a.id);
      audit(req.user, 'depreciation', 'assets', a.id, { year: row.year, amount: row.amount });
    });
    res.status(201).json({ ok: true });
  }));
  api.post('/accounting/assets/:id/dispose', action('entries', (req, res) => {
    const b = req.body || {};
    tx(() => {
      const a = assetOf(req.params.id);
      if (a.disposed_on) throw new Error('Immobilisation déjà sortie');
      const date = coerce(D(true), b.date, 'date');
      if (date < a.acquired_on || date > today()) throw new Error('Date de sortie invalide');
      const kind = coerce(E(['cession', 'sortie'], true), b.kind, 'kind');
      const price = kind === 'cession' ? amountOf(b.price, 'price') : 0;
      assertOpen(date);
      const schedule = depreciationSchedule(a);
      const done = new Set(postingsOf(a.id).map((p) => p.year));
      if (schedule.some((r) => r.to < date && !done.has(r.year))) throw new Error('Comptabilisez d’abord les dotations des exercices terminés');
      let cumulated = a.cumulated;
      const current = schedule.find((r) => r.from <= date && r.to >= date && !done.has(r.year));
      if (current) { // dotation complémentaire jusqu'au mois précédant la sortie
        const used = Math.max(0, Math.min(current.months, monthIndex(date) - Math.max(monthIndex(current.from), monthIndex(a.acquired_on))));
        const extra = Math.round((cents(current.amount) * used) / current.months) / 100;
        if (extra > 0) {
          const { expense, amort } = dotationAccounts(b);
          postDotation(req.user, a, current, extra, date, expense, amort);
          cumulated = round2(cumulated + extra);
        }
      }
      const nbv = round2(a.value - cumulated);
      const lines = [{ account_id: a.asset_account_id, credit: a.value }];
      if (cumulated > 0) lines.push({ account_id: activeAccount(b.amort_account_id || a.amort_account_id, 'Compte d’amortissement').id, debit: cumulated });
      if (nbv > 0) lines.push({ account_id: activeAccount(b.loss_account_id, 'Compte de valeur nette sortie').id, debit: nbv });
      if (price > 0) lines.push({ account_id: treasuryOf(b.treasury_id).account_id, debit: price }, { account_id: activeAccount(b.gain_account_id, 'Compte de produit de cession').id, credit: price });
      addEntry({ journal: 'OD', date, label: `${kind === 'cession' ? 'Cession' : 'Sortie'} - ${a.label}`, source_type: 'disposal', source_id: a.id, lines, user: req.user.id });
      db.prepare('UPDATE assets SET disposed_on=?, disposal_price=?, disposal_note=? WHERE id=?').run(date, price, text(b.note, 200), a.id);
      audit(req.user, 'disposal', 'assets', a.id, { kind, date, price, nbv });
    });
    res.json({ ok: true });
  }));
}
