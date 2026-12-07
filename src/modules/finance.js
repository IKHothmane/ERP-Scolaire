/* Module Finances : factures, encaissements, remboursements, avoirs, échéanciers, relances, remises et rapports.
   Soldes et statuts sont calculés côté serveur (vues invoice_balances / valid_payments). Rien n'est supprimé. */
import { db, tx } from '../db.js';
import { can, audit, visibleStudentIds } from '../auth.js';
import { err, today, isDate, inList, round2, T, I, R, D, E, coerce, dbMsg, sendErr, pageParams } from '../core.js';
import { nextSeq } from '../settings.js';
import { postInvoice, postPayment, reverseInvoice, reversePayment, postRefund, postCreditNote } from './accounting.js';
import { sendReminders, sendInvoiceNotice, PROVIDER } from './messaging.js';

const KINDS = ['inscription', 'scolarite', 'transport', 'cantine', 'assurance', 'autre'];
const METHODS = ['especes', 'cheque', 'virement', 'carte', 'autre'];
const STATUSES = ['brouillon', 'a_payer', 'partielle', 'payee', 'impayee', 'annulee'];
const CHANNELS = ['sms', 'whatsapp'];

const number = (prefix, sequence, date) => { const y = String(date || today()).slice(0, 4); return `${prefix}${y}-${String(nextSeq(`${sequence}-${y}`)).padStart(5, '0')}`; };
const key = (v) => (v ? String(v).slice(0, 60) : null);
const reasonOf = (v) => { const s = String(v || '').trim(); if (s.length < 3) throw new Error('Motif obligatoire (3 caractères minimum)'); return s.slice(0, 200); };
const amountOf = (v) => { const n = round2(coerce(R(true), v, 'amount')); if (!(n > 0)) throw new Error('Montant invalide'); return n; };
const yearOfStudent = (id) => db.prepare('SELECT c.year_id y FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=?').get(id)?.y
  ?? db.prepare('SELECT id y FROM years WHERE current=1').get()?.y ?? null;
const allowedStudent = (user, id) => { const ids = visibleStudentIds(user); return ids === null || ids.includes(id); };
const balanceOf = (id) => db.prepare('SELECT * FROM invoice_balances WHERE id=?').get(Number(id));

const statusSql = () => `CASE WHEN b.cancelled=1 THEN 'annulee' WHEN b.draft=1 THEN 'brouillon' WHEN b.balance<=0.005 THEN 'payee'
  WHEN b.eff_due < '${today()}' THEN 'impayee' WHEN b.paid>0.005 THEN 'partielle' ELSE 'a_payer' END`;
/** Part réellement échue (tient compte d'un échéancier). */
const overdueSql = () => `CASE WHEN b.cancelled=1 OR b.draft=1 OR b.balance<=0.005 OR b.eff_due>='${today()}' THEN 0
  WHEN EXISTS (SELECT 1 FROM invoice_installments n WHERE n.invoice_id=b.id)
    THEN MIN(b.balance, MAX(0, COALESCE((SELECT SUM(n.amount) FROM invoice_installments n WHERE n.invoice_id=b.id AND n.due_date<'${today()}'),0) - b.paid))
  ELSE b.balance END`;
const invoiceSelect = () => `SELECT b.*, s.first_name, s.last_name, s.class_id, c.name AS class_name, ${statusSql()} AS status, ${overdueSql()} AS overdue,
  CAST(julianday('${today()}') - julianday(b.eff_due) AS INTEGER) AS days_late
  FROM invoice_balances b JOIN students s ON s.id=b.student_id LEFT JOIN classes c ON c.id=s.class_id`;

export function createInvoice(d) {
  return tx(() => {
    const r = db.prepare(`INSERT INTO invoices(number,student_id,label,kind,issue_date,due_date,amount,discount,draft,year_id,fee_plan_id,period,created_by,request_key,discount_note)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(number('F', 'invoice'), d.student_id, d.label, d.kind, d.issue_date || today(), d.due_date, round2(d.amount), round2(d.discount || 0), d.draft ? 1 : 0,
        d.year_id ?? yearOfStudent(d.student_id), d.fee_plan_id ?? null, d.period ?? null, d.created_by ?? null, d.request_key ?? null, d.discount_note ?? null);
    const id = Number(r.lastInsertRowid);
    if (!d.draft) postInvoice(db.prepare('SELECT * FROM invoices WHERE id=?').get(id));
    return id;
  });
}

/** Paiement d'une ou plusieurs factures : un seul reçu, une seule transaction, rejouable sans double encaissement. */
function collect(user, allocations, b) {
  const method = coerce(E(METHODS, true), b.method || 'especes', 'method');
  const paidOn = coerce(D(), b.paid_on, 'paid_on') || today();
  if (paidOn > today()) throw new Error('La date du paiement ne peut pas être dans le futur');
  const reference = b.reference ? String(b.reference).slice(0, 60) : null;
  const requestKey = key(b.request_key);
  return tx(() => {
    if (requestKey) {
      const done = db.prepare('SELECT id, receipt_no FROM payments WHERE request_key=? ORDER BY id').all(requestKey);
      if (done.length) return { id: done[0].id, receipt_no: done[0].receipt_no, ids: done.map((x) => x.id) };
    }
    const receipt = number('R', 'recu', paidOn);
    const ids = [];
    for (const a of allocations) {
      const inv = balanceOf(a.invoice_id);
      if (!inv || inv.cancelled) throw new Error('Facture introuvable');
      if (inv.draft) throw new Error(`La facture ${inv.number} est un brouillon : émettez-la avant d'encaisser`);
      const amount = amountOf(a.amount);
      if (amount > inv.balance + 0.005) throw new Error(`Le montant dépasse le solde restant (${inv.balance.toFixed(2)} MAD)`);
      if (method === 'cheque' && reference && db.prepare("SELECT 1 FROM payments WHERE invoice_id=? AND method='cheque' AND reference=? AND voided_at IS NULL").get(inv.id, reference)) {
        throw new Error(`Ce chèque (${reference}) est déjà enregistré sur la facture ${inv.number}`);
      }
      const r = db.prepare('INSERT INTO payments(invoice_id,amount,method,paid_on,reference,recorded_by,receipt_no,request_key) VALUES (?,?,?,?,?,?,?,?)')
        .run(inv.id, amount, method, paidOn, reference, user.id, receipt, requestKey);
      const pid = Number(r.lastInsertRowid);
      postPayment(db.prepare('SELECT * FROM payments WHERE id=?').get(pid), inv.number);
      audit(user, 'payment', 'invoices', inv.id, { amount, method, receipt });
      ids.push(pid);
    }
    return { id: ids[0], receipt_no: receipt, ids };
  });
}

/* ---------- remises, tarifs individuels, génération ---------- */
function siblingRank(studentId) {
  const rows = db.prepare(`SELECT DISTINCT s.id, s.birth_date FROM students s JOIN student_parents a ON a.student_id=s.id
    JOIN student_parents b ON b.parent_id=a.parent_id WHERE b.student_id=? AND s.status='inscrit' ORDER BY COALESCE(s.birth_date,'9999'), s.id`).all(studentId);
  const at = rows.findIndex((r) => r.id === studentId);
  return at < 0 ? 1 : at + 1;
}
function discountFor(rules, studentId, kind, yearId, amount) {
  let total = 0, rank = null;
  const names = [];
  for (const d of rules) {
    if ((d.kind && d.kind !== kind) || (d.year_id && d.year_id !== yearId)) continue;
    if (d.type === 'fratrie') { rank ??= siblingRank(studentId); if (rank < (d.min_rank || 2)) continue; } else if (d.student_id !== studentId) continue;
    total += d.mode === 'pct' ? (amount * d.value) / 100 : d.value;
    names.push(d.name);
  }
  return { discount: round2(Math.min(total, amount)), note: names.join(', ') || null };
}

function schedule(plan, year, firstDue) {
  const months = String(plan.bill_months || '').split(',').map((x) => Number(x.trim())).filter((m) => m >= 1 && m <= 12);
  if (months.length && year?.start_date) {
    const startYear = Number(year.start_date.slice(0, 4)), startMonth = Number(year.start_date.slice(5, 7));
    return months.map((m) => {
      const y = m >= startMonth ? startYear : startYear + 1;
      const day = Math.min(Math.max(plan.due_day || 5, 1), new Date(Date.UTC(y, m, 0)).getUTCDate());
      return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }).sort();
  }
  if (!isDate(firstDue)) throw new Error('Première échéance invalide');
  const step = plan.frequency === 'trimestriel' ? 3 : plan.frequency === 'annuel' ? 12 : 1;
  return Array.from({ length: Math.max(plan.months || 1, 1) }, (_, i) => {
    const [y, m, day] = firstDue.split('-').map(Number);
    const last = new Date(Date.UTC(y, m - 1 + i * step + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m - 1 + i * step, Math.min(day, last))).toISOString().slice(0, 10);
  });
}

/** Calcule les factures à créer ; sert à la fois à l'aperçu et à la génération (mêmes règles). */
function buildGeneration(b) {
  let plans;
  if (b.fee_plan_id) plans = db.prepare('SELECT * FROM fee_plans WHERE id=?').all(Number(b.fee_plan_id));
  else if (KINDS.includes(b.kind)) {
    plans = db.prepare('SELECT * FROM fee_plans WHERE kind=?').all(b.kind).filter((p) => !b.category || (p.category || '') === b.category);
  } else throw new Error('Tarif introuvable');
  if (!plans.length) throw new Error('Tarif introuvable');
  const where = ["s.status='inscrit'"], params = [];
  if (b.student_id) { where.push('s.id=?'); params.push(Number(b.student_id)); }
  if (b.class_id) { where.push('c.id=?'); params.push(Number(b.class_id)); }
  if (b.level_id) { where.push('c.level_id=?'); params.push(Number(b.level_id)); }
  if (b.cycle) { where.push('l.cycle=?'); params.push(String(b.cycle)); }
  const students = db.prepare(`SELECT s.id, s.first_name, s.last_name, c.name AS class_name, c.level_id, c.year_id FROM students s
    JOIN classes c ON c.id=s.class_id JOIN levels l ON l.id=c.level_id WHERE ${where.join(' AND ')} ORDER BY c.name, s.last_name`).all(...params);
  const rules = db.prepare('SELECT * FROM fee_discounts WHERE active=1').all();
  const years = new Map(db.prepare('SELECT * FROM years').all().map((y) => [y.id, y]));
  const special = db.prepare('SELECT amount FROM student_fees WHERE student_id=? AND fee_plan_id=?');
  const dupPlan = db.prepare('SELECT 1 FROM invoices WHERE student_id=? AND fee_plan_id=? AND period=? AND cancelled=0');
  const dupLabel = db.prepare('SELECT 1 FROM invoices WHERE student_id=? AND label=? AND year_id IS ? AND cancelled=0');
  // anciennes factures sans tarif lié : même service, même mois, même libellé de base (quel que soit le « (i/n) »)
  const dupLegacy = db.prepare(`SELECT 1 FROM invoices WHERE student_id=?1 AND fee_plan_id IS NULL AND year_id IS ?2 AND kind=?3 AND substr(due_date,1,7)=?4
    AND (label=?5 OR substr(label,1,length(?5)+2)=?5 || ' (') AND cancelled=0`);
  // transport déjà facturé hors tarif (module Transport ou facture libre) sur la période couverte par l'échéance
  const dupTransport = db.prepare(`SELECT 1 FROM invoices WHERE student_id=?1 AND kind='transport' AND fee_plan_id IS NULL AND cancelled=0
    AND ((?2='annuel' AND year_id IS ?3) OR COALESCE(period, substr(due_date,1,7)) BETWEEN ?4 AND substr(date(?4 || '-01', ?5),1,7))`);
  const items = [];
  let skipped = 0;
  for (const s of students) {
    for (const plan of plans.filter((p) => p.level_id === s.level_id)) {
      const dates = schedule(plan, years.get(s.year_id), b.first_due);
      const amount = round2(special.get(s.id, plan.id)?.amount ?? plan.amount);
      if (!(amount > 0)) { skipped += dates.length; continue; }
      dates.forEach((due, i) => {
        const label = dates.length > 1 ? `${plan.label} (${i + 1}/${dates.length})` : plan.label;
        const period = due.slice(0, 7);
        if (dupPlan.get(s.id, plan.id, period) || dupLabel.get(s.id, label, s.year_id) || dupLegacy.get(s.id, s.year_id, plan.kind, period, plan.label)
          || (plan.kind === 'transport' && dupTransport.get(s.id, plan.frequency, s.year_id, period, plan.frequency === 'trimestriel' ? '+2 months' : '+0 months'))) { skipped++; return; }
        const { discount, note } = discountFor(rules, s.id, plan.kind, s.year_id, amount);
        items.push({ student_id: s.id, student: `${s.last_name} ${s.first_name}`, class_name: s.class_name, year_id: s.year_id, fee_plan_id: plan.id, period, label, kind: plan.kind, due_date: due, amount, discount, discount_note: note });
      });
    }
  }
  return { items, skipped };
}

/* ---------- familles (enfants reliés par un parent commun) ---------- */
function groupFamilies(invoices) {
  const ids = [...new Set(invoices.map((i) => i.student_id))];
  const links = ids.length ? db.prepare(`SELECT sp.student_id, p.id, p.first_name, p.last_name, p.phone FROM student_parents sp JOIN parents p ON p.id=sp.parent_id WHERE sp.student_id IN (${inList(ids)})`).all(...ids) : [];
  const root = new Map();
  const find = (x) => { if (!root.has(x)) root.set(x, x); while (root.get(x) !== x) { root.set(x, root.get(root.get(x))); x = root.get(x); } return x; };
  for (const l of links) root.set(find(`s${l.student_id}`), find(`p${l.id}`));
  const out = new Map();
  for (const i of invoices) {
    const k = find(`s${i.student_id}`);
    if (!out.has(k)) out.set(k, { key: k, parents: new Map(), students: new Map(), invoices: [], balance: 0, overdue: 0, days: 0 });
    const f = out.get(k);
    f.students.set(i.student_id, { id: i.student_id, name: `${i.last_name} ${i.first_name}`, class_name: i.class_name });
    for (const l of links) if (l.student_id === i.student_id) f.parents.set(l.id, { id: l.id, name: `${l.first_name} ${l.last_name}`, phone: l.phone });
    f.invoices.push(i);
    f.balance = round2(f.balance + i.balance);
    f.overdue = round2(f.overdue + i.overdue);
    if (i.overdue > 0) f.days = Math.max(f.days, i.days_late);
  }
  return [...out.values()].map((f) => ({ ...f, parents: [...f.parents.values()], students: [...f.students.values()] }));
}

/** Numérote les reçus des paiements qui n'en ont pas encore (anciens enregistrements). */
function backfillReceipts() {
  const rows = db.prepare('SELECT id, paid_on FROM payments WHERE receipt_no IS NULL ORDER BY paid_on, id').all();
  if (!rows.length) return;
  tx(() => { for (const p of rows) db.prepare('UPDATE payments SET receipt_no=? WHERE id=?').run(number('R', 'recu', p.paid_on), p.id); });
}

export function registerFinance(api) {
  backfillReceipts();
  const allow = (req, res, resource, action) => { if (can(req.user, resource, action)) return true; err(res, 403, 'Accès refusé'); return false; };
  const staff = (req, res) => allow(req, res, 'fee_plans', 'read'); // vues d'ensemble : personnel administratif uniquement
  const paged = (req, res, list) => { const { limit, offset } = pageParams(req, 10000, 25); res.set('X-Total-Count', String(list.length)); res.json(list.slice(offset, offset + limit)); };

  /* ---------- factures ---------- */
  api.get('/invoices', (req, res) => {
    if (!allow(req, res, 'invoices', 'read')) return;
    const q = req.query, where = [], params = [];
    const ids = visibleStudentIds(req.user);
    if (ids) { where.push(`b.student_id IN (${inList(ids)})`, 'b.draft=0'); params.push(...ids); }
    const status = STATUSES.includes(q.status) ? q.status : '';
    if (q.all !== '1' && !['brouillon', 'annulee'].includes(status)) where.push('b.cancelled=0', 'b.draft=0');
    for (const [name, sql] of [['student_id', 'b.student_id=?'], ['class_id', 's.class_id=?'], ['year_id', 'b.year_id=?']]) if (q[name]) { where.push(sql); params.push(Number(q[name])); }
    if (KINDS.includes(q.kind)) { where.push('b.kind=?'); params.push(q.kind); }
    if (isDate(q.from)) { where.push('b.due_date>=?'); params.push(q.from); }
    if (isDate(q.to)) { where.push('b.due_date<=?'); params.push(q.to); }
    const search = String(q.q || '').trim().slice(0, 80);
    if (search && !ids) {
      const like = `%${search}%`;
      where.push(`(b.number LIKE ? OR (s.last_name || ' ' || s.first_name) LIKE ? OR (s.first_name || ' ' || s.last_name) LIKE ?
        OR EXISTS (SELECT 1 FROM student_parents sp JOIN parents p ON p.id=sp.parent_id WHERE sp.student_id=s.id AND ((p.last_name || ' ' || p.first_name) LIKE ? OR (p.first_name || ' ' || p.last_name) LIKE ?)))`);
      params.push(like, like, like, like, like);
    }
    const sql = `SELECT * FROM (${invoiceSelect()} ${where.length ? 'WHERE ' + where.join(' AND ') : ''})${status ? ` WHERE status='${status}'` : ''}`;
    const total = db.prepare(`SELECT COUNT(*) c FROM (${sql})`).get(...params).c;
    const { limit, offset } = pageParams(req, 10000, 1000);
    res.set('X-Total-Count', String(total));
    res.json(db.prepare(`${sql} ORDER BY due_date DESC, id DESC LIMIT ${limit} OFFSET ${offset}`).all(...params));
  });

  api.post('/invoices', (req, res) => {
    if (!allow(req, res, 'invoices', 'write')) return;
    try {
      const b = req.body || {};
      const amount = amountOf(b.amount);
      const sid = coerce(I(true), b.student_id, 'student_id');
      const discount = round2(coerce(R(), b.discount, 'discount') ?? 0);
      if (discount < 0 || discount > amount) throw new Error('Remise invalide');
      const label = coerce(T(true), b.label, 'label'), due = coerce(D(true), b.due_date, 'due_date'), requestKey = key(b.request_key);
      if (requestKey) { const done = db.prepare('SELECT id FROM invoices WHERE request_key=?').get(requestKey); if (done) return res.status(201).json(done); }
      if (b.check_duplicate && db.prepare('SELECT 1 FROM invoices WHERE student_id=? AND label=? AND due_date=? AND cancelled=0').get(sid, label, due)) {
        throw new Error('Une facture identique (élève, libellé, échéance) existe déjà');
      }
      const id = createInvoice({ student_id: sid, label, kind: KINDS.includes(b.kind) ? b.kind : 'autre', due_date: due, amount, discount, draft: !!b.draft, created_by: req.user.id, request_key: requestKey, discount_note: b.discount_note ? String(b.discount_note).slice(0, 120) : null });
      audit(req.user, 'create', 'invoices', id, discount ? { discount, motif: b.discount_note || null } : undefined);
      res.status(201).json({ id });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });

  /** Génération (individuelle, classe, niveau, cycle ou établissement) ; preview=true n'écrit rien. */
  api.post('/invoices/generate', (req, res) => {
    if (!allow(req, res, 'invoices', 'write')) return;
    try {
      const b = req.body || {};
      if (b.preview) {
        const { items, skipped } = buildGeneration(b);
        return res.json({ count: items.length, skipped, total: round2(items.reduce((n, x) => n + x.amount - x.discount, 0)), discount: round2(items.reduce((n, x) => n + x.discount, 0)),
          students: new Set(items.map((x) => x.student_id)).size, lines: items.slice(0, 200) });
      }
      let created = 0;
      tx(() => { for (const x of buildGeneration(b).items) { createInvoice({ ...x, draft: !!b.draft, created_by: req.user.id }); created++; } });
      audit(req.user, 'generate', 'invoices', null, { plan: b.fee_plan_id || b.kind, n: created, draft: !!b.draft });
      res.json({ created });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });

  api.post('/invoices/:id/issue', (req, res) => {
    if (!allow(req, res, 'invoices', 'write')) return;
    try {
      tx(() => {
        const r = db.prepare('UPDATE invoices SET draft=0, issue_date=? WHERE id=? AND draft=1 AND cancelled=0').run(today(), Number(req.params.id));
        if (!r.changes) throw new Error('Cette facture n’est pas un brouillon');
        postInvoice(db.prepare('SELECT * FROM invoices WHERE id=?').get(Number(req.params.id)));
      });
      audit(req.user, 'issue', 'invoices', Number(req.params.id));
      res.json({ ok: true });
    } catch (e) { sendErr(res, e); }
  });

  api.post('/invoices/:id/cancel', (req, res) => {
    if (!allow(req, res, 'invoices', 'write')) return;
    try {
      const reason = String(req.body?.reason || '').trim().slice(0, 200) || null;
      const id = Number(req.params.id);
      const inv = db.prepare('SELECT * FROM invoices WHERE id=?').get(id);
      if (!inv) return err(res, 404, 'Facture introuvable');
      if (inv.cancelled) return err(res, 400, 'Facture déjà annulée');
      tx(() => {
        if (balanceOf(id).paid > 0) throw new Error('Facture déjà payée en partie : annulation impossible');
        db.prepare("UPDATE invoices SET cancelled=1, cancelled_at=datetime('now'), cancelled_by=?, cancel_reason=? WHERE id=?").run(req.user.id, reason, id);
        reverseInvoice(inv); // écriture inverse : l'écriture d'origine reste dans les livres
      });
      audit(req.user, 'cancel', 'invoices', id, reason ? { reason } : undefined);
      res.json({ ok: true });
    } catch (e) { sendErr(res, e); }
  });

  /** Détail : facture, paiements, remboursements, avoirs, échéancier. */
  api.get('/invoices/:id/detail', (req, res) => {
    if (!allow(req, res, 'invoices', 'read')) return;
    const inv = db.prepare(`${invoiceSelect()} WHERE b.id=?`).get(Number(req.params.id));
    if (!inv || !allowedStudent(req.user, inv.student_id) || (inv.draft && visibleStudentIds(req.user))) return err(res, 404, 'Facture introuvable');
    res.json({
      invoice: inv,
      payments: db.prepare(`SELECT p.*, u.name AS cashier, COALESCE((SELECT SUM(r.amount) FROM refunds r WHERE r.payment_id=p.id),0) AS refunded
        FROM payments p LEFT JOIN users u ON u.id=p.recorded_by WHERE p.invoice_id=? ORDER BY p.paid_on, p.id`).all(inv.id),
      refunds: db.prepare('SELECT r.*, u.name AS author FROM refunds r JOIN payments p ON p.id=r.payment_id LEFT JOIN users u ON u.id=r.created_by WHERE p.invoice_id=? ORDER BY r.id').all(inv.id),
      credit_notes: db.prepare('SELECT a.*, u.name AS author FROM credit_notes a LEFT JOIN users u ON u.id=a.created_by WHERE a.invoice_id=? ORDER BY a.id').all(inv.id),
      installments: db.prepare("SELECT due_date, amount FROM invoice_installments WHERE invoice_id=? AND due_date>'1900-01-01' ORDER BY due_date").all(inv.id),
    });
  });

  api.post('/invoices/:id/credit-notes', (req, res) => {
    if (!allow(req, res, 'invoices', 'write')) return;
    try {
      const b = req.body || {}, reason = reasonOf(b.reason), amount = amountOf(b.amount), requestKey = key(b.request_key);
      const out = tx(() => {
        const done = requestKey && db.prepare('SELECT id, number FROM credit_notes WHERE request_key=?').get(requestKey);
        if (done) return done;
        const inv = balanceOf(req.params.id);
        if (!inv || inv.cancelled || inv.draft) throw new Error('Avoir possible uniquement sur une facture émise');
        if (amount > inv.balance + 0.005) throw new Error(`L'avoir dépasse le solde restant (${inv.balance.toFixed(2)} MAD) : remboursez d'abord le trop-perçu`);
        const no = number('AV', 'avoir');
        const id = Number(db.prepare('INSERT INTO credit_notes(number,invoice_id,amount,reason,issued_on,created_by,request_key) VALUES (?,?,?,?,?,?,?)').run(no, inv.id, amount, reason, today(), req.user.id, requestKey).lastInsertRowid);
        db.prepare('UPDATE invoices SET credited=ROUND(credited+?,2) WHERE id=?').run(amount, inv.id);
        postCreditNote({ id, number: no, amount }, inv);
        audit(req.user, 'credit-note', 'invoices', inv.id, { amount, reason, number: no });
        return { id, number: no };
      });
      res.status(201).json(out);
    } catch (e) { sendErr(res, e); }
  });

  api.put('/invoices/:id/schedule', (req, res) => {
    if (!allow(req, res, 'invoices', 'write')) return;
    try {
      const list = (Array.isArray(req.body?.installments) ? req.body.installments : []).slice(0, 36)
        .map((x) => ({ due_date: coerce(D(true), x.due_date, 'due_date'), amount: amountOf(x.amount) })).sort((a, b) => a.due_date.localeCompare(b.due_date));
      tx(() => {
        const inv = balanceOf(req.params.id);
        if (!inv || inv.cancelled || inv.draft) throw new Error('Échéancier possible uniquement sur une facture émise');
        if (list.length) {
          if (new Set(list.map((x) => x.due_date)).size !== list.length) throw new Error('Deux échéances ont la même date');
          const sum = round2(list.reduce((n, x) => n + x.amount, 0));
          if (Math.abs(sum - inv.balance) > 0.005) throw new Error(`La somme des échéances (${sum.toFixed(2)}) doit égaler le solde (${inv.balance.toFixed(2)} MAD)`);
        }
        db.prepare('DELETE FROM invoice_installments WHERE invoice_id=?').run(inv.id);
        const ins = db.prepare('INSERT INTO invoice_installments(invoice_id,due_date,amount) VALUES (?,?,?)');
        if (list.length && inv.paid > 0) ins.run(inv.id, '1900-01-01', inv.paid); // part déjà réglée
        for (const x of list) ins.run(inv.id, x.due_date, x.amount);
        audit(req.user, 'schedule', 'invoices', inv.id, { installments: list });
      });
      res.json({ ok: true });
    } catch (e) { sendErr(res, e); }
  });

  api.post('/invoices/:id/notify', async (req, res) => {
    if (!allow(req, res, 'messages', 'write')) return;
    const inv = balanceOf(req.params.id);
    if (!inv || inv.cancelled || inv.draft) return err(res, 400, 'Facture non émise');
    const channel = CHANNELS.includes(req.body?.channel) ? req.body.channel : 'whatsapp';
    try {
      const out = await sendInvoiceNotice(inv, channel, req.user);
      audit(req.user, 'notify', 'invoices', inv.id, { channel });
      res.json(out);
    } catch (e) { sendErr(res, e); }
  });

  /* ---------- paiements ---------- */
  api.post('/invoices/:id/payments', (req, res) => {
    if (!allow(req, res, 'payments', 'write')) return;
    try {
      const b = req.body || {};
      res.status(201).json(collect(req.user, [{ invoice_id: Number(req.params.id), amount: b.amount }], b));
    } catch (e) { sendErr(res, e); }
  });
  api.post('/finance/payments', (req, res) => {
    if (!allow(req, res, 'payments', 'write')) return;
    try {
      const b = req.body || {};
      const list = Array.isArray(b.allocations) ? b.allocations.slice(0, 100) : [];
      if (!list.length || new Set(list.map((a) => Number(a.invoice_id))).size !== list.length) throw new Error('Sélection de factures invalide');
      res.status(201).json(collect(req.user, list, b));
    } catch (e) { sendErr(res, e); }
  });

  /** Annulation d'un paiement (chèque rejeté, erreur de saisie) : le paiement reste visible, marqué annulé, avec une écriture inverse. */
  api.post('/payments/:id/cancel', (req, res) => {
    if (!allow(req, res, 'payments', 'write')) return;
    try {
      const reason = reasonOf(req.body?.reason);
      const p = db.prepare('SELECT * FROM payments WHERE id=?').get(Number(req.params.id));
      if (!p) return err(res, 404, 'Paiement introuvable');
      if (p.voided_at) throw new Error('Ce paiement est déjà annulé');
      if (db.prepare('SELECT 1 FROM refunds WHERE payment_id=?').get(p.id)) throw new Error('Ce paiement a déjà été remboursé en partie : annulation impossible');
      const kind = req.body?.kind === 'rejet' && p.method === 'cheque' ? 'rejet' : 'annulation';
      tx(() => {
        db.prepare("UPDATE payments SET voided_at=datetime('now'), voided_by=?, void_reason=?, void_kind=? WHERE id=?").run(req.user.id, reason, kind, p.id);
        reversePayment(p);
      });
      audit(req.user, 'payment-void', 'payments', p.id, { reason, amount: p.amount, kind });
      res.json({ ok: true });
    } catch (e) { sendErr(res, e); }
  });

  api.post('/payments/:id/refunds', (req, res) => {
    if (!allow(req, res, 'payments', 'write')) return;
    try {
      const b = req.body || {}, reason = reasonOf(b.reason), amount = amountOf(b.amount), requestKey = key(b.request_key);
      const method = coerce(E(METHODS, true), b.method || 'especes', 'method');
      const out = tx(() => {
        const done = requestKey && db.prepare('SELECT id, number FROM refunds WHERE request_key=?').get(requestKey);
        if (done) return done;
        const p = db.prepare('SELECT p.*, i.number AS invoice_number FROM payments p JOIN invoices i ON i.id=p.invoice_id WHERE p.id=?').get(Number(req.params.id));
        if (!p || p.voided_at) throw new Error('Paiement introuvable ou annulé');
        const left = round2(p.amount - db.prepare('SELECT COALESCE(SUM(amount),0) s FROM refunds WHERE payment_id=?').get(p.id).s);
        if (amount > left + 0.005) throw new Error(`Le remboursement dépasse le montant encaissé disponible (${left.toFixed(2)} MAD)`);
        const no = number('RB', 'remboursement');
        const id = Number(db.prepare('INSERT INTO refunds(number,payment_id,amount,method,reason,refunded_on,created_by,request_key) VALUES (?,?,?,?,?,?,?,?)')
          .run(no, p.id, amount, method, reason, today(), req.user.id, requestKey).lastInsertRowid);
        postRefund({ id, number: no, amount, method }, p.invoice_number);
        audit(req.user, 'refund', 'payments', p.id, { amount, reason, number: no });
        return { id, number: no };
      });
      res.status(201).json(out);
    } catch (e) { sendErr(res, e); }
  });

  api.get('/invoices/:id/payments', (req, res) => {
    if (!allow(req, res, 'payments', 'read')) return;
    const inv = db.prepare('SELECT student_id FROM invoices WHERE id=?').get(Number(req.params.id));
    if (!inv || !allowedStudent(req.user, inv.student_id)) return err(res, 404, 'Introuvable');
    res.json(db.prepare('SELECT * FROM payments WHERE invoice_id=? ORDER BY paid_on').all(Number(req.params.id)));
  });

  /** Historique des paiements avec caissier. */
  api.get('/finance/payments', (req, res) => {
    if (!staff(req, res)) return;
    const q = req.query, where = ['1=1'], params = [];
    if (q.year_id) { where.push('i.year_id=?'); params.push(Number(q.year_id)); }
    if (METHODS.includes(q.method)) { where.push('p.method=?'); params.push(q.method); }
    if (isDate(q.from)) { where.push('p.paid_on>=?'); params.push(q.from); }
    if (isDate(q.to)) { where.push('p.paid_on<=?'); params.push(q.to); }
    const search = String(q.q || '').trim().slice(0, 80);
    if (search) { const like = `%${search}%`; where.push("(p.receipt_no LIKE ? OR p.reference LIKE ? OR i.number LIKE ? OR (s.last_name || ' ' || s.first_name) LIKE ?)"); params.push(like, like, like, like); }
    const from = `FROM payments p JOIN invoices i ON i.id=p.invoice_id JOIN students s ON s.id=i.student_id LEFT JOIN users u ON u.id=p.recorded_by WHERE ${where.join(' AND ')}`;
    const { limit, offset } = pageParams(req, 10000, 25);
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) c ${from}`).get(...params).c));
    res.json(db.prepare(`SELECT p.*, i.number, i.student_id, s.last_name || ' ' || s.first_name AS student, u.name AS cashier,
      COALESCE((SELECT SUM(r.amount) FROM refunds r WHERE r.payment_id=p.id),0) AS refunded ${from} ORDER BY p.paid_on DESC, p.id DESC LIMIT ${limit} OFFSET ${offset}`).all(...params));
  });

  /* ---------- familles : encaissement et impayés ---------- */
  api.get('/finance/families', (req, res) => {
    if (!staff(req, res)) return;
    const search = String(req.query.q || '').trim().slice(0, 80);
    if (search.length < 2) return res.json([]);
    const like = `%${search}%`;
    const found = db.prepare(`SELECT s.id FROM students s WHERE (s.last_name || ' ' || s.first_name) LIKE ? OR (s.first_name || ' ' || s.last_name) LIKE ? OR s.massar LIKE ?
      OR EXISTS (SELECT 1 FROM student_parents sp JOIN parents p ON p.id=sp.parent_id WHERE sp.student_id=s.id AND ((p.last_name || ' ' || p.first_name) LIKE ? OR (p.first_name || ' ' || p.last_name) LIKE ? OR p.phone LIKE ?)) LIMIT 30`)
      .all(like, like, like, like, like, like).map((x) => x.id);
    if (!found.length) return res.json([]);
    const all = db.prepare(`SELECT DISTINCT b.student_id id FROM student_parents a JOIN student_parents b ON b.parent_id=a.parent_id WHERE a.student_id IN (${inList(found)})`).all(...found).map((x) => x.id);
    const ids = [...new Set([...found, ...all])];
    const rows = db.prepare(`${invoiceSelect()} WHERE b.cancelled=0 AND b.draft=0 AND b.balance>0.005 AND b.student_id IN (${inList(ids)}) ORDER BY b.eff_due, b.id`).all(...ids);
    res.json(groupFamilies(rows).slice(0, 20));
  });
  api.get('/finance/overdue', (req, res) => {
    if (!staff(req, res)) return;
    const where = ['b.cancelled=0', 'b.draft=0', 'b.balance>0.005', `b.eff_due<'${today()}'`], params = [];
    if (req.query.class_id) { where.push('s.class_id=?'); params.push(Number(req.query.class_id)); }
    if (req.query.year_id) { where.push('b.year_id=?'); params.push(Number(req.query.year_id)); }
    const rows = db.prepare(`${invoiceSelect()} WHERE ${where.join(' AND ')} ORDER BY b.eff_due, b.id`).all(...params);
    paged(req, res, groupFamilies(rows).sort((a, b) => b.overdue - a.overdue));
  });

  /* ---------- relances ---------- */
  api.get('/finance/reminders', (req, res) => {
    if (!allow(req, res, 'messages', 'read')) return;
    const from = `FROM messages m LEFT JOIN parents p ON p.id=m.parent_id LEFT JOIN students s ON s.id=m.student_id LEFT JOIN users u ON u.id=m.created_by WHERE m.category IN ('impaye','facture')`;
    const { limit, offset } = pageParams(req, 500, 25);
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) c ${from}`).get().c));
    res.json(db.prepare(`SELECT m.id, m.created_at, m.channel, m.status, m.category, m.phone, m.body, m.error, p.first_name || ' ' || p.last_name AS parent, s.first_name || ' ' || s.last_name AS student, u.name AS author ${from} ORDER BY m.id DESC LIMIT ${limit} OFFSET ${offset}`).all()
      .map((m) => ({ ...m, link: m.channel === 'whatsapp' && m.status === 'queued' ? `https://wa.me/${m.phone.slice(1)}?text=${encodeURIComponent(m.body)}` : null })));
  });
  api.post('/finance/reminders', async (req, res) => {
    if (!allow(req, res, 'messages', 'write')) return;
    const channel = CHANNELS.includes(req.body?.channel) ? req.body.channel : 'whatsapp';
    const ids = (Array.isArray(req.body?.student_ids) ? req.body.student_ids : []).map(Number).filter(Boolean).slice(0, 300);
    if (!ids.length) return err(res, 400, 'Aucun élève sélectionné');
    try {
      const due = db.prepare(`SELECT student_id, ROUND(SUM(overdue),2) AS amount FROM (${invoiceSelect()} WHERE b.student_id IN (${inList(ids)})) GROUP BY student_id HAVING amount>0.005`).all(...ids);
      const out = await sendReminders(due, channel, req.user);
      audit(req.user, 'reminders', 'messages', null, { channel, students: due.length });
      res.json(out);
    } catch (e) { sendErr(res, e); }
  });

  /* ---------- tarifs : remises, bourses, exonérations, tarifs individuels ---------- */
  api.get('/finance/discounts', (req, res) => {
    if (!allow(req, res, 'fee_plans', 'read')) return;
    res.json(db.prepare(`SELECT d.*, s.last_name || ' ' || s.first_name AS student FROM fee_discounts d LEFT JOIN students s ON s.id=d.student_id ORDER BY d.active DESC, d.id DESC`).all());
  });
  api.post('/finance/discounts', (req, res) => {
    if (!allow(req, res, 'fee_plans', 'write')) return;
    try {
      const b = req.body || {};
      const type = coerce(E(['remise', 'fratrie', 'bourse', 'exoneration'], true), b.type, 'type');
      const mode = type === 'exoneration' ? 'pct' : coerce(E(['pct', 'fixed'], true), b.mode, 'mode');
      const value = type === 'exoneration' ? 100 : amountOf(b.value);
      if (mode === 'pct' && value > 100) throw new Error('Pourcentage invalide');
      const student = type === 'fratrie' ? null : coerce(I(true), b.student_id, 'student_id');
      const id = Number(db.prepare('INSERT INTO fee_discounts(name,type,mode,value,student_id,kind,min_rank,year_id,created_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(coerce(T(true, 80), b.name, 'name'), type, mode, value, student, KINDS.includes(b.kind) ? b.kind : null, type === 'fratrie' ? Math.max(2, Number(b.min_rank) || 2) : null, b.year_id ? Number(b.year_id) : null, req.user.id).lastInsertRowid);
      audit(req.user, 'discount-create', 'fee_discounts', id, { type, mode, value, student });
      res.status(201).json({ id });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.post('/finance/discounts/:id/toggle', (req, res) => {
    if (!allow(req, res, 'fee_plans', 'write')) return;
    const r = db.prepare('UPDATE fee_discounts SET active=1-active WHERE id=?').run(Number(req.params.id));
    if (!r.changes) return err(res, 404, 'Remise introuvable');
    audit(req.user, 'discount-toggle', 'fee_discounts', Number(req.params.id));
    res.json({ ok: true });
  });
  api.get('/finance/student-fees', (req, res) => {
    if (!allow(req, res, 'fee_plans', 'read')) return;
    res.json(db.prepare(`SELECT f.*, s.last_name || ' ' || s.first_name AS student, p.label, p.amount AS base FROM student_fees f JOIN students s ON s.id=f.student_id JOIN fee_plans p ON p.id=f.fee_plan_id ORDER BY s.last_name`).all());
  });
  api.post('/finance/student-fees', (req, res) => {
    if (!allow(req, res, 'fee_plans', 'write')) return;
    try {
      const b = req.body || {};
      const amount = round2(coerce(R(true), b.amount, 'amount'));
      if (amount < 0) throw new Error('Montant invalide');
      const sid = coerce(I(true), b.student_id, 'student_id'), plan = coerce(I(true), b.fee_plan_id, 'fee_plan_id');
      if (!db.prepare('SELECT 1 FROM students s JOIN classes c ON c.id=s.class_id JOIN fee_plans p ON p.level_id=c.level_id WHERE s.id=? AND p.id=?').get(sid, plan)) throw new Error('Ce tarif ne correspond pas au niveau de l’élève');
      db.prepare('INSERT INTO student_fees(student_id,fee_plan_id,amount) VALUES (?,?,?) ON CONFLICT(student_id,fee_plan_id) DO UPDATE SET amount=excluded.amount').run(sid, plan, amount);
      audit(req.user, 'student-fee', 'fee_plans', plan, { student: sid, amount });
      res.status(201).json({ ok: true });
    } catch (e) { err(res, 400, dbMsg(e)); }
  });
  api.delete('/finance/student-fees/:student/:plan', (req, res) => {
    if (!allow(req, res, 'fee_plans', 'write')) return;
    db.prepare('DELETE FROM student_fees WHERE student_id=? AND fee_plan_id=?').run(Number(req.params.student), Number(req.params.plan));
    audit(req.user, 'student-fee-remove', 'fee_plans', Number(req.params.plan), { student: Number(req.params.student) });
    res.json({ ok: true });
  });

  /* ---------- vue d'ensemble et rapports ---------- */
  api.get('/finance/summary', (req, res) => {
    if (!staff(req, res)) return;
    const year = Number(req.query.year_id) || null;
    const base = `(${invoiceSelect()} WHERE b.cancelled=0 AND b.draft=0 ${year ? `AND b.year_id=${year}` : ''})`;
    const t = db.prepare(`SELECT COALESCE(SUM(due_total),0) billed, COALESCE(SUM(paid),0) collected, COALESCE(SUM(balance),0) outstanding,
      COALESCE(SUM(overdue),0) overdue_amount, COALESCE(SUM(overdue>0.005),0) overdue_count FROM ${base}`).get();
    const list = (extra) => db.prepare(`SELECT id, number, first_name, last_name, label, eff_due, balance, overdue, days_late FROM ${base} WHERE ${extra} LIMIT 8`).all();
    res.json({
      billed: round2(t.billed), collected: round2(t.collected), outstanding: round2(t.outstanding), overdue_amount: round2(t.overdue_amount), overdue_count: t.overdue_count,
      recovery_rate: t.billed ? round2((t.collected / t.billed) * 100) : null,
      by_month: db.prepare(`SELECT substr(p.paid_on,1,7) AS month, ROUND(SUM(p.amount),2) AS total FROM valid_payments p JOIN invoices i ON i.id=p.invoice_id ${year ? `WHERE i.year_id=${year}` : ''} GROUP BY 1 ORDER BY 1 DESC LIMIT 12`).all().reverse(),
      by_kind: db.prepare(`SELECT COALESCE(kind,'autre') kind, ROUND(SUM(due_total),2) billed, ROUND(SUM(paid),2) collected FROM ${base} GROUP BY 1 ORDER BY billed DESC`).all(),
      upcoming: list(`balance>0.005 AND eff_due>='${today()}' ORDER BY eff_due, id`),
      late: list('overdue>0.005 ORDER BY eff_due, id'),
    });
  });

  api.get('/finance/reports', (req, res) => {
    if (!staff(req, res)) return;
    const q = req.query, year = Number(q.year_id) || null;
    const from = isDate(q.from) ? q.from : '0000-01-01', to = isDate(q.to) ? q.to : '9999-12-31';
    const inv = `(${invoiceSelect()} WHERE b.cancelled=0 AND b.draft=0 ${year ? `AND b.year_id=${year}` : ''})`;
    const yearI = year ? `AND i.year_id=${year}` : '';
    const col = (label, type = 'text') => ({ label, type });
    const money = (label) => col(label, 'money');
    const send = (columns, rows) => res.json({ columns, rows: rows.map((r) => Object.values(r)) });
    const amounts = `COUNT(*) n, ROUND(SUM(due_total),2) billed, ROUND(SUM(paid),2) collected, ROUND(SUM(balance),2) balance`;
    const amountCols = [col('Factures', 'num'), money('Facturé'), money('Encaissé'), money('Reste')];
    switch (q.type) {
      case 'service': return send([col('Service', 'kind'), ...amountCols], db.prepare(`SELECT COALESCE(kind,'autre') k, ${amounts} FROM ${inv} WHERE due_date BETWEEN ? AND ? GROUP BY 1 ORDER BY billed DESC`).all(from, to));
      case 'classe': return send([col('Classe'), ...amountCols], db.prepare(`SELECT COALESCE(class_name,'—') k, ${amounts} FROM ${inv} WHERE due_date BETWEEN ? AND ? GROUP BY 1 ORDER BY 1`).all(from, to));
      case 'cycle': return send([col('Cycle', 'cycle'), ...amountCols], db.prepare(`SELECT COALESCE(l.cycle,'—') k, ${amounts} FROM ${inv} x LEFT JOIN classes c ON c.id=x.class_id LEFT JOIN levels l ON l.id=c.level_id WHERE x.due_date BETWEEN ? AND ? GROUP BY 1 ORDER BY 1`).all(from, to));
      case 'previsions': return send([col('Mois'), col('Factures', 'num'), money('À encaisser')],
        db.prepare(`SELECT substr(eff_due,1,7) m, COUNT(*) n, ROUND(SUM(balance - overdue),2) a FROM ${inv} WHERE balance-overdue>0.005 AND eff_due BETWEEN ? AND ? GROUP BY 1 ORDER BY 1`).all(from < today() ? today() : from, to));
      case 'impayes': return send([col('Facture'), col('Élève'), col('Classe'), col('Échéance', 'date'), col('Jours de retard', 'num'), money('Montant dû')],
        db.prepare(`SELECT number, last_name || ' ' || first_name student, COALESCE(class_name,'—') c, eff_due, days_late, ROUND(overdue,2) o FROM ${inv} WHERE overdue>0.005 AND eff_due BETWEEN ? AND ? ORDER BY eff_due`).all(from, to));
      case 'modes': return send([col('Mode', 'method'), col('Caissier'), col('Paiements', 'num'), money('Encaissé')],
        db.prepare(`SELECT p.method, COALESCE(u.name,'—') cashier, COUNT(*) n, ROUND(SUM(p.amount),2) a FROM valid_payments p JOIN invoices i ON i.id=p.invoice_id LEFT JOIN users u ON u.id=p.recorded_by WHERE p.paid_on BETWEEN ? AND ? ${yearI} GROUP BY 1,2 ORDER BY 1,2`).all(from, to));
      default: {
        const size = { day: 10, month: 7, year: 4 }[q.group] || 7;
        return send([col('Période'), money('Encaissé brut'), money('Remboursements'), money('Net')],
          db.prepare(`SELECT period, ROUND(SUM(gross),2) g, ROUND(SUM(back),2) r, ROUND(SUM(gross)-SUM(back),2) net FROM (
            SELECT substr(p.paid_on,1,${size}) period, p.amount gross, 0 back FROM payments p JOIN invoices i ON i.id=p.invoice_id WHERE p.voided_at IS NULL AND p.paid_on BETWEEN ?1 AND ?2 ${yearI}
            UNION ALL SELECT substr(r.refunded_on,1,${size}), 0, r.amount FROM refunds r JOIN payments p ON p.id=r.payment_id JOIN invoices i ON i.id=p.invoice_id WHERE r.refunded_on BETWEEN ?1 AND ?2 ${yearI}
          ) GROUP BY 1 ORDER BY 1 DESC`).all(from, to));
      }
    }
  });

  api.get('/finance/config', (req, res) => {
    if (!allow(req, res, 'invoices', 'read')) return;
    res.json({ messaging: PROVIDER, channels: PROVIDER === 'meta' ? ['whatsapp'] : CHANNELS });
  });
}
