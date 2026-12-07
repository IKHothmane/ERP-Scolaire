import { db } from '../db.js';
import { can, audit } from '../auth.js';
import { err, today, HttpError, sendErr, pageParams, inList } from '../core.js';
import { getSetting, setSetting } from '../settings.js';

/* Fournisseurs : 'outbox' (par défaut, rien n'est envoyé : file d'attente + liens WhatsApp wa.me à cliquer),
   'twilio' (SMS + WhatsApp) ou 'meta' (WhatsApp Cloud API). Les fournisseurs réels nécessitent un compte et des identifiants. */
const env = process.env;
export const PROVIDER = (env.MSG_PROVIDER || 'outbox').toLowerCase();

export function normalizePhone(raw) {
  let d = String(raw || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1); else if (d.startsWith('00')) d = d.slice(2);
  if (/^0[5-7]\d{8}$/.test(d)) d = '212' + d.slice(1);
  return /^212[5-7]\d{8}$/.test(d) ? '+' + d : (/^\d{9,15}$/.test(d) && !d.startsWith('0') ? '+' + d : null);
}

async function deliver(channel, phone, body) {
  const timeout = AbortSignal.timeout(10000);
  if (PROVIDER === 'twilio') {
    const sid = env.TWILIO_ACCOUNT_SID, tok = env.TWILIO_AUTH_TOKEN;
    const from = channel === 'whatsapp' ? env.TWILIO_WHATSAPP_FROM : env.TWILIO_SMS_FROM;
    if (!sid || !tok || !from) throw new Error('Configuration Twilio incomplète');
    const form = new URLSearchParams({ To: channel === 'whatsapp' ? `whatsapp:${phone}` : phone, From: channel === 'whatsapp' ? `whatsapp:${from}` : from, Body: body });
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, { method: 'POST', signal: timeout,
      headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${tok}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || `Twilio HTTP ${r.status}`);
    return j.sid;
  }
  if (PROVIDER === 'meta') {
    if (channel !== 'whatsapp') throw new Error('Le fournisseur « meta » ne gère que WhatsApp');
    if (!env.META_WA_TOKEN || !env.META_WA_PHONE_ID) throw new Error('Configuration WhatsApp Cloud API incomplète');
    const r = await fetch(`https://graph.facebook.com/v20.0/${env.META_WA_PHONE_ID}/messages`, { method: 'POST', signal: timeout,
      headers: { Authorization: `Bearer ${env.META_WA_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to: phone.slice(1), type: 'text', text: { body } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || `Meta HTTP ${r.status}`);
    return j.messages?.[0]?.id;
  }
  return null; // outbox
}

const fill = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
const TEMPLATES = {
  absence: 'Bonjour {parent}, {eleve} était absent(e) le {date}. Merci de justifier cette absence auprès de l\'école. — {ecole}',
  impaye: 'Bonjour {parent}, un solde de {montant} MAD reste à régler pour {eleve}. Merci de passer à l\'administration. — {ecole}',
  reunion: 'Bonjour {parent}, vous êtes invité(e) à la réunion parents-enseignants. Détails sur le portail. — {ecole}',
};

async function queue({ channel, parent, student, body, user, category = null, invoiceId = null, recipient = null }) {
  const phone = normalizePhone(parent.phone);
  if (!phone) {
    db.prepare("INSERT INTO messages(channel,parent_id,student_id,phone,body,status,provider,error,created_by,category,invoice_id,recipient) VALUES (?,?,?,?,?, 'failed', ?, ?, ?, ?, ?, ?)")
      .run(channel, parent.id, student?.id ?? null, String(parent.phone || '—'), body, PROVIDER, 'Numéro invalide', user.id, category, invoiceId, recipient);
    return 'failed';
  }
  const ins = db.prepare("INSERT INTO messages(channel,parent_id,student_id,phone,body,status,provider,created_by,category,invoice_id,recipient) VALUES (?,?,?,?,?, 'queued', ?, ?, ?, ?, ?)")
    .run(channel, parent.id, student?.id ?? null, phone, body, PROVIDER, user.id, category, invoiceId, recipient);
  const id = Number(ins.lastInsertRowid);
  if (PROVIDER === 'outbox') return 'queued';
  try {
    const ref = await deliver(channel, phone, body);
    db.prepare("UPDATE messages SET status='sent', provider_ref=? WHERE id=?").run(ref, id);
    return 'sent';
  } catch (e) {
    db.prepare("UPDATE messages SET status='failed', error=? WHERE id=?").run(String(e.message).slice(0, 300), id);
    return 'failed';
  }
}

const school = () => db.prepare('SELECT name FROM school WHERE id=1').get()?.name || 'École';

/** Prévient les parents d'élèves absents (une seule fois par élève et par jour). Retourne le nombre de messages préparés. */
export function notifyAbsences(studentIds, date, channels, user) {
  const jobs = [];
  for (const sid of studentIds) {
    if (db.prepare('SELECT 1 FROM attendance WHERE student_id=? AND date=? AND notified_at IS NOT NULL').get(sid, date)) continue;
    const parents = db.prepare(`SELECT p.*, s.first_name AS sfn, s.last_name AS sln FROM student_parents sp
      JOIN parents p ON p.id=sp.parent_id JOIN students s ON s.id=sp.student_id WHERE sp.student_id=?`).all(sid);
    if (!parents.length) continue;
    db.prepare("UPDATE attendance SET notified_at=datetime('now') WHERE student_id=? AND date=?").run(sid, date);
    for (const r of parents) for (const channel of channels) jobs.push({ channel, parent: r, student: { id: sid }, user,
      body: fill(TEMPLATES.absence, { parent: `${r.first_name} ${r.last_name}`, eleve: `${r.sfn} ${r.sln}`, date: date.split('-').reverse().join('/'), ecole: school() }) });
  }
  (async () => { for (const job of jobs) await queue(job); })().catch((e) => console.error('Notification d’absence :', e.message));
  return jobs.length;
}

const parentsOf = (studentId) => db.prepare(`SELECT p.*, s.first_name AS sfn, s.last_name AS sln FROM student_parents sp
  JOIN parents p ON p.id=sp.parent_id JOIN students s ON s.id=sp.student_id WHERE sp.student_id=?`).all(studentId);

/** Transport (montée, descente, retard) : préparé sans bloquer la saisie du chauffeur. */
export function sendTransportNotice(studentId, body, userId) {
  const parents = parentsOf(studentId);
  (async () => {
    for (const parent of parents) {
      await queue({ channel: 'whatsapp', parent, student: { id: studentId }, user: { id: userId }, category: 'transport', body: `Bonjour ${parent.first_name} ${parent.last_name}, ${body} — ${school()}` });
    }
  })().catch((e) => console.error('Notification transport :', e.message));
}

export async function sendDisciplineNotice(id, channel, user) {
  const out = { queued: 0, sent: 0, failed: 0 };
  for (const parent of parentsOf(id)) {
    out[await queue({ channel, parent, student: { id }, user, category: 'discipline',
      body: 'Un document est disponible dans le portail scolaire. Merci de consulter votre espace personnel. — ' + school() })]++;
  }
  return out;
}

/** Invitations et rappels de visioconférence ; recipients = [{ id: parentId|null, phone }]. */
export async function sendMeetingNotice(recipients, body, channel, user) {
  const out = { queued: 0, sent: 0, failed: 0 };
  for (const parent of recipients) out[await queue({ channel, parent, student: null, user, category: 'visio', body: body + ' — ' + school() })]++;
  return out;
}

export async function sendLibraryNotice(type, id, channel, body) {
  const recipients = type === 'student' ? parentsOf(id) : db.prepare(
    type === 'teacher' ? 'SELECT NULL id,phone FROM teachers WHERE id=?' : 'SELECT NULL id,phone FROM staff WHERE id=?',
  ).all(id);
  for (const parent of recipients) {
    await queue({ channel, parent, student: type === 'student' ? { id } : null,
      body: body + ' — ' + school(), user: { id: null }, category: 'bibliotheque' });
  }
}

/** Relances d'impayés : une seule par parent, élève et jour. due = [{ student_id, amount }] */
export async function sendReminders(due, channel, user) {
  const out = { queued: 0, sent: 0, failed: 0, skipped: 0 };
  for (const d of due) {
    const parents = parentsOf(d.student_id);
    if (!parents.length) { out.skipped++; continue; }
    for (const r of parents) {
      if (db.prepare("SELECT 1 FROM messages WHERE category='impaye' AND parent_id=? AND student_id=? AND status<>'failed' AND date(created_at,'localtime')=date('now','localtime')").get(r.id, d.student_id)) { out.skipped++; continue; }
      out[await queue({ channel, parent: r, student: { id: d.student_id }, user, category: 'impaye',
        body: fill(TEMPLATES.impaye, { parent: `${r.first_name} ${r.last_name}`, eleve: `${r.sfn} ${r.sln}`, montant: d.amount.toFixed(2), ecole: school() }) })]++;
    }
  }
  return out;
}

/** Envoie le résumé d'une facture aux parents. */
export async function sendInvoiceNotice(inv, channel, user) {
  const out = { queued: 0, sent: 0, failed: 0, skipped: 0 };
  const parents = parentsOf(inv.student_id);
  if (!parents.length) throw new HttpError(400, 'Aucun parent rattaché à cet élève');
  for (const r of parents) {
    out[await queue({ channel, parent: r, student: { id: inv.student_id }, user, category: 'facture', invoiceId: inv.id,
      body: `Bonjour ${r.first_name} ${r.last_name}, facture ${inv.number} (${inv.label}) pour ${r.sfn} ${r.sln} : ${inv.due_total.toFixed(2)} MAD, reste ${inv.balance.toFixed(2)} MAD, échéance ${inv.eff_due.split('-').reverse().join('/')}. — ${school()}` })]++;
  }
  return out;
}

const twilioAuth = () => 'Basic ' + Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');

/* Automatisations : désactivées par défaut ; chaque événement n'est notifié qu'une fois (message_dedup). */
const AUTOMATIONS = { absence: 1, retard: 1, impaye: 7, echeance: 3, bulletin: 7 };
const automations = () => {
  const saved = getSetting('messaging_automations', {});
  return Object.fromEntries(Object.entries(AUTOMATIONS).map(([k, every]) => [k, { on: false, time: '09:00', days: '1,2,3,4,5', channel: 'whatsapp', every, ...saved[k] }]));
};
const PARENT_JOIN = 'JOIN students s ON s.id=x.student_id JOIN student_parents sp ON sp.student_id=s.id JOIN parents p ON p.id=sp.parent_id';
const PARENT_COLS = 'p.id, p.first_name, p.last_name, p.phone, s.id AS sid, s.first_name AS sfn, s.last_name AS sln';
function events(kind, every) {
  const date = today();
  const plus = new Date(Date.now() + every * 864e5).toISOString().slice(0, 10);
  if (kind === 'absence' || kind === 'retard') return db.prepare(`SELECT ${PARENT_COLS}, x.id AS ref, x.date AS day FROM attendance x ${PARENT_JOIN}
    WHERE x.date=? AND x.kind=?${kind === 'absence' ? ' AND x.notified_at IS NULL' : ''}`).all(date, kind);
  if (kind === 'impaye') return db.prepare(`SELECT ${PARENT_COLS}, s.id AS ref, SUM(x.balance) AS amount FROM invoice_balances x ${PARENT_JOIN}
    WHERE x.cancelled=0 AND x.draft=0 AND x.eff_due<? GROUP BY p.id, s.id HAVING amount>0.005`).all(date);
  if (kind === 'echeance') return db.prepare(`SELECT ${PARENT_COLS}, x.id AS ref, x.eff_due AS day, x.balance AS amount FROM invoice_balances x ${PARENT_JOIN}
    WHERE x.cancelled=0 AND x.draft=0 AND x.balance>0.005 AND x.eff_due>=? AND x.eff_due<=?`).all(date, plus);
  return db.prepare(`SELECT ${PARENT_COLS}, b.id AS ref FROM bulletin_publications b JOIN bulletin_records x ON x.id=b.record_id ${PARENT_JOIN}
    WHERE b.revoked_at IS NULL AND date(b.published_at)>=date('now','-2 days')`).all();
}
async function runAutomations() {
  const config = automations(), now = new Date(), date = today();
  const time = now.toTimeString().slice(0, 5), weekday = String(now.getDay() || 7);
  for (const [kind, a] of Object.entries(config)) {
    if (!a.on || a.lastRun === date || time < a.time || !a.days.split(',').includes(weekday)) continue;
    a.lastRun = date;
    setSetting('messaging_automations', config);
    const template = db.prepare("SELECT body FROM message_templates WHERE key=? AND lang='fr' AND archived_at IS NULL").get(kind);
    if (!template) continue;
    for (const r of events(kind, a.every)) {
      // les impayés sont relancés au plus une fois par période de « every » jours
      const key = `${kind}:${r.ref}:${r.id}`;
      const seen = db.prepare('SELECT created_at FROM message_dedup WHERE key=?').get(key);
      if (seen && (kind !== 'impaye' || Date.now() - Date.parse(`${seen.created_at.replace(' ', 'T')}Z`) < a.every * 864e5 - 36e5)) continue;
      db.prepare("INSERT INTO message_dedup(key) VALUES (?) ON CONFLICT(key) DO UPDATE SET created_at=datetime('now')").run(key);
      if (kind === 'absence') db.prepare("UPDATE attendance SET notified_at=datetime('now') WHERE id=?").run(r.ref);
      await queue({ channel: a.channel, parent: r, student: { id: r.sid }, user: { id: null }, category: kind,
        body: fill(template.body, { parent: `${r.first_name} ${r.last_name}`, eleve: `${r.sfn} ${r.sln}`, date: (r.day || date).split('-').reverse().join('/'), montant: r.amount?.toFixed(2) || '', ecole: school() }) });
    }
  }
}

export function registerMessaging(api) {
  const guard = (req, res) => { if (!can(req.user, 'messages', 'write')) { err(res, 403, 'Accès refusé'); return false; } return true; };

  api.get('/messaging/config', (req, res) => {
    if (!can(req.user, 'messages', 'read')) return err(res, 403, 'Accès refusé');
    res.json({ provider: PROVIDER, live: PROVIDER !== 'outbox', templates: Object.keys(TEMPLATES),
      note: PROVIDER === 'outbox' ? 'Mode file d\'attente : aucun message n\'est envoyé automatiquement. Les liens WhatsApp ouvrent la conversation prête à envoyer.' : `Envoi réel via ${PROVIDER}` });
  });

  api.get('/messages', (req, res) => {
    if (!can(req.user, 'messages', 'read')) return err(res, 403, 'Accès refusé');
    const rows = db.prepare(`SELECT m.*, p.first_name || ' ' || p.last_name AS parent, s.first_name || ' ' || s.last_name AS student FROM messages m
      LEFT JOIN parents p ON p.id=m.parent_id LEFT JOIN students s ON s.id=m.student_id ORDER BY m.id DESC LIMIT 300`).all();
    res.json(rows.map((m) => ({ ...m, link: m.channel === 'whatsapp' && m.status !== 'failed' ? `https://wa.me/${m.phone.slice(1)}?text=${encodeURIComponent(m.body)}` : null })));
  });
  api.post('/messages/:id/mark-sent', (req, res) => {
    if (!guard(req, res)) return;
    db.prepare("UPDATE messages SET status='sent' WHERE id=? AND status='queued' AND state IS NULL").run(Number(req.params.id));
    res.json({ ok: true });
  });

  /** Envoi groupé : { channel, template|body, class_id? } (tous les parents de la classe ou de l'école). */
  api.post('/messages/send', async (req, res) => {
    if (!guard(req, res)) return;
    const b = req.body || {};
    const channel = ['sms', 'whatsapp'].includes(b.channel) ? b.channel : null;
    if (!channel) return err(res, 400, 'Canal invalide');
    const tpl = TEMPLATES[b.template] || String(b.body || '').trim().slice(0, 600);
    if (!tpl) return err(res, 400, 'Message vide');
    const rows = db.prepare(`SELECT p.*, s.id AS sid, s.first_name AS sfn, s.last_name AS sln FROM parents p JOIN student_parents sp ON sp.parent_id=p.id JOIN students s ON s.id=sp.student_id
      WHERE s.status='inscrit' ${b.class_id ? 'AND s.class_id=?' : ''} GROUP BY p.id LIMIT 400`).all(...(b.class_id ? [Number(b.class_id)] : []));
    const out = { queued: 0, sent: 0, failed: 0 };
    for (const r of rows) {
      const st = await queue({ channel, parent: r, student: { id: r.sid }, user: req.user,
        body: fill(tpl, { parent: `${r.first_name} ${r.last_name}`, eleve: `${r.sfn} ${r.sln}`, date: today(), ecole: school(), montant: '' }) });
      out[st]++;
    }
    audit(req.user, 'messages', 'messages', null, { channel, n: rows.length });
    res.json(out);
  });

  /** Notifie les parents des élèves absents aujourd'hui (non justifiés). */
  api.post('/messages/absences-today', async (req, res) => {
    if (!guard(req, res)) return;
    const channel = req.body?.channel === 'sms' ? 'sms' : 'whatsapp';
    const rows = db.prepare(`SELECT p.*, s.id AS sid, s.first_name AS sfn, s.last_name AS sln FROM attendance a JOIN students s ON s.id=a.student_id
      JOIN student_parents sp ON sp.student_id=s.id JOIN parents p ON p.id=sp.parent_id WHERE a.date=? AND a.kind='absence' AND a.justified=0
      AND NOT EXISTS (SELECT 1 FROM messages m WHERE m.student_id=s.id AND m.parent_id=p.id AND date(m.created_at)=date('now','localtime') AND m.body LIKE '%absent%')`).all(today());
    const out = { queued: 0, sent: 0, failed: 0 };
    for (const r of rows) out[(await queue({ channel, parent: r, student: { id: r.sid }, user: req.user, body: fill(TEMPLATES.absence, { parent: `${r.first_name} ${r.last_name}`, eleve: `${r.sfn} ${r.sln}`, date: today(), ecole: school() }) }))]++;
    res.json({ ...out, total: rows.length });
  });

  /** Relance des impayés échus : un message par parent avec le total dû. */
  api.post('/messages/overdue', async (req, res) => {
    if (!guard(req, res)) return;
    const channel = req.body?.channel === 'sms' ? 'sms' : 'whatsapp';
    const rows = db.prepare(`SELECT p.*, s.id AS sid, s.first_name AS sfn, s.last_name AS sln,
      SUM(i.balance) AS due
      FROM invoice_balances i JOIN students s ON s.id=i.student_id JOIN student_parents sp ON sp.student_id=s.id JOIN parents p ON p.id=sp.parent_id
      WHERE i.cancelled=0 AND i.draft=0 AND i.eff_due < ? GROUP BY p.id, s.id HAVING due > 0.005 LIMIT 300`).all(today());
    const out = { queued: 0, sent: 0, failed: 0 };
    for (const r of rows) out[(await queue({ channel, parent: r, student: { id: r.sid }, user: req.user, category: 'impaye', body: fill(TEMPLATES.impaye, { parent: `${r.first_name} ${r.last_name}`, eleve: `${r.sfn} ${r.sln}`, montant: r.due.toFixed(2), ecole: school() }) }))]++;
    res.json({ ...out, total: rows.length });
  });

  /* ---------- destinataires, modèles, composition ---------- */
  const manage = (req) => ['admin', 'directeur'].includes(req.user.role);
  const reader = (req, res) => { if (!can(req.user, 'messages', 'read')) { err(res, 403, 'Accès refusé'); return false; } return true; };
  const wrap = (fn) => async (req, res) => { if (!guard(req, res)) return; try { await fn(req, res); } catch (e) { sendErr(res, e); } };

  api.get('/messaging/recipients', (req, res) => {
    if (!reader(req, res)) return;
    const type = req.query.type;
    if (type === 'parents') return res.json(db.prepare(`SELECT p.id, p.last_name || ' ' || p.first_name AS name, GROUP_CONCAT(s.first_name, ', ') AS detail FROM parents p
      JOIN student_parents sp ON sp.parent_id=p.id JOIN students s ON s.id=sp.student_id AND s.status='inscrit' GROUP BY p.id ORDER BY p.last_name`).all());
    if (type === 'teachers') return res.json(db.prepare("SELECT id, last_name || ' ' || first_name AS name, '' AS detail FROM teachers ORDER BY last_name").all());
    if (type === 'staff' && manage(req)) return res.json(db.prepare("SELECT id, last_name || ' ' || first_name AS name, position AS detail FROM staff WHERE COALESCE(active,1)=1 ORDER BY last_name").all());
    err(res, 403, 'Accès refusé');
  });

  function audience(req, b) {
    const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Number.isInteger).slice(0, 1000);
    if (b.audience === 'teachers' || b.audience === 'staff') {
      if (b.audience === 'staff' && !manage(req)) throw new HttpError(403, 'Envoi au personnel réservé à la direction');
      if (!ids.length) return db.prepare(`SELECT NULL AS id, first_name, last_name, phone FROM ${b.audience === 'staff' ? 'staff' : 'teachers'}${b.audience === 'staff' ? ' WHERE COALESCE(active,1)=1' : ''}`).all();
      return db.prepare(`SELECT NULL AS id, first_name, last_name, phone FROM ${b.audience === 'staff' ? 'staff' : 'teachers'} WHERE id IN (${inList(ids)})`).all(...ids);
    }
    const where = ["s.status='inscrit'"], params = [];
    if (b.audience === 'parents') { if (!ids.length) throw new Error('Sélectionnez au moins un parent'); where.push(`p.id IN (${inList(ids)})`); params.push(...ids); }
    else if (b.audience === 'class') { where.push('s.class_id=?'); params.push(Number(b.class_id)); }
    else if (b.audience === 'cycle') { where.push('l.cycle=?'); params.push(String(b.cycle)); }
    else if (b.audience !== 'all') throw new Error('Destinataires invalides');
    return db.prepare(`SELECT p.id, p.first_name, p.last_name, p.phone, s.id AS sid, s.first_name AS sfn, s.last_name AS sln, c.name AS classe FROM parents p
      JOIN student_parents sp ON sp.parent_id=p.id JOIN students s ON s.id=sp.student_id LEFT JOIN classes c ON c.id=s.class_id LEFT JOIN levels l ON l.id=c.level_id
      WHERE ${where.join(' AND ')} GROUP BY p.id ORDER BY p.last_name LIMIT 1000`).all(...params);
  }
  const personalize = (tpl, r) => fill(tpl, {
    parent: `${r.first_name} ${r.last_name}`, eleve: r.sfn ? `${r.sfn} ${r.sln}` : '', classe: r.classe || '', date: today().split('-').reverse().join('/'), ecole: school(),
    montant: r.sid ? (db.prepare('SELECT COALESCE(SUM(balance),0) AS n FROM invoice_balances WHERE student_id=? AND cancelled=0 AND draft=0 AND eff_due<?').get(r.sid, today()).n).toFixed(2) : '',
  });

  api.post('/messaging/compose', wrap(async (req, res) => {
    const b = req.body || {};
    if (!['sms', 'whatsapp'].includes(b.channel)) throw new Error('Canal invalide');
    const tpl = String(b.body || '').trim().slice(0, 600);
    if (!tpl) throw new Error('Message vide');
    const rows = audience(req, b);
    if (b.preview) return res.json({ count: rows.length, invalid: rows.filter((r) => !normalizePhone(r.phone)).length, sample: rows[0] ? personalize(tpl, rows[0]) : '' });
    if (!rows.length) throw new Error('Aucun destinataire');
    const out = { draft: 0, queued: 0, sent: 0, failed: 0 };
    for (const r of rows) {
      const recipient = `${r.last_name} ${r.first_name}`;
      if (b.draft) {
        db.prepare("INSERT INTO messages(channel,parent_id,student_id,phone,body,status,state,provider,created_by,recipient) VALUES (?,?,?,?,?,'queued','draft',?,?,?)")
          .run(b.channel, r.id, r.sid ?? null, normalizePhone(r.phone) || String(r.phone || '—'), personalize(tpl, r), PROVIDER, req.user.id, recipient);
        out.draft++;
      } else out[await queue({ channel: b.channel, parent: r, student: r.sid ? { id: r.sid } : null, user: req.user, body: personalize(tpl, r), recipient })]++;
    }
    audit(req.user, 'messages', 'messages', null, { channel: b.channel, audience: b.audience, n: rows.length, draft: !!b.draft });
    res.json(out);
  }));

  api.get('/messaging/history', (req, res) => {
    if (!reader(req, res)) return;
    const q = req.query, where = ['1=1'], params = [];
    if (['sms', 'whatsapp'].includes(q.channel)) { where.push('channel=?'); params.push(q.channel); }
    if (q.status) { where.push('state_now=?'); params.push(String(q.status)); }
    const search = String(q.q || '').trim().slice(0, 80);
    if (search) { where.push('(name LIKE ? OR phone LIKE ? OR body LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    const sql = `SELECT * FROM (SELECT m.*, COALESCE(m.state, m.status) AS state_now, COALESCE(m.recipient, p.last_name || ' ' || p.first_name, '') AS name FROM messages m LEFT JOIN parents p ON p.id=m.parent_id) WHERE ${where.join(' AND ')}`;
    const { limit, offset } = pageParams(req, 500, 25);
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) c FROM (${sql})`).get(...params).c));
    res.json(db.prepare(`${sql} ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`).all(...params)
      .map((m) => ({ ...m, link: m.channel === 'whatsapp' && m.state_now === 'queued' && m.phone.startsWith('+') ? `https://wa.me/${m.phone.slice(1)}?text=${encodeURIComponent(m.body)}` : null })));
  });
  const messageOf = (id) => { const m = db.prepare('SELECT * FROM messages WHERE id=?').get(Number(id)); if (!m) throw new HttpError(404, 'Introuvable'); return m; };
  api.post('/messages/:id/cancel', wrap((req, res) => {
    const m = messageOf(req.params.id);
    if (!(m.state === 'draft' || (!m.state && m.status === 'queued'))) throw new HttpError(409, 'Seul un message en attente peut être annulé');
    db.prepare("UPDATE messages SET state='cancelled' WHERE id=?").run(m.id);
    audit(req.user, 'cancel', 'messages', m.id);
    res.json({ ok: true });
  }));
  api.post('/messages/:id/resend', wrap(async (req, res) => {
    const m = messageOf(req.params.id);
    const status = await queue({ channel: m.channel, parent: { id: m.parent_id, phone: m.phone }, student: m.student_id ? { id: m.student_id } : null, user: req.user, body: m.body, category: m.category, invoiceId: m.invoice_id, recipient: m.recipient });
    if (m.state === 'draft') db.prepare('DELETE FROM messages WHERE id=?').run(m.id);
    audit(req.user, 'resend', 'messages', m.id);
    res.json({ status });
  }));
  /** Statut réellement renvoyé par le fournisseur (Twilio uniquement : pas de webhook pour Meta). */
  api.post('/messages/:id/refresh', wrap(async (req, res) => {
    const m = messageOf(req.params.id);
    if (PROVIDER !== 'twilio' || m.provider !== 'twilio' || !m.provider_ref) throw new HttpError(409, 'Aucun statut disponible auprès du fournisseur');
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages/${encodeURIComponent(m.provider_ref)}.json`, { signal: AbortSignal.timeout(10000), headers: { Authorization: twilioAuth() } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || `Twilio HTTP ${r.status}`);
    if (['delivered', 'read'].includes(j.status)) db.prepare('UPDATE messages SET state=? WHERE id=?').run(j.status, m.id);
    else if (['failed', 'undelivered'].includes(j.status)) db.prepare("UPDATE messages SET status='failed', error=? WHERE id=?").run(String(j.error_message || j.status), m.id);
    res.json({ status: j.status });
  }));

  api.get('/messaging/templates', (req, res) => { if (reader(req, res)) res.json(db.prepare('SELECT * FROM message_templates ORDER BY archived_at IS NOT NULL, name, lang').all()); });
  const templateData = (b) => {
    const data = { name: String(b.name || '').trim().slice(0, 80), lang: b.lang === 'ar' ? 'ar' : 'fr', body: String(b.body || '').trim().slice(0, 600) };
    if (!data.name || !data.body) throw new Error('Nom et message requis');
    return data;
  };
  api.post('/messaging/templates', wrap((req, res) => {
    const d = templateData(req.body || {});
    res.status(201).json({ id: Number(db.prepare('INSERT INTO message_templates(name,lang,body) VALUES (?,?,?)').run(d.name, d.lang, d.body).lastInsertRowid) });
  }));
  api.put('/messaging/templates/:id', wrap((req, res) => {
    const t = db.prepare('SELECT * FROM message_templates WHERE id=?').get(Number(req.params.id));
    if (!t) throw new HttpError(404, 'Introuvable');
    if (req.body?.archived !== undefined) db.prepare(`UPDATE message_templates SET archived_at=${req.body.archived ? "datetime('now')" : 'NULL'} WHERE id=?`).run(t.id);
    else { const d = templateData(req.body || {}); db.prepare('UPDATE message_templates SET name=?, lang=?, body=? WHERE id=?').run(d.name, d.lang, d.body, t.id); }
    res.json({ ok: true });
  }));

  /* ---------- automatisations et fournisseur ---------- */
  api.get('/messaging/automations', (req, res) => { if (reader(req, res)) res.json(automations()); });
  api.put('/messaging/automations', wrap((req, res) => {
    if (!manage(req)) throw new HttpError(403, 'Réservé à la direction');
    const next = automations();
    for (const key of Object.keys(AUTOMATIONS)) {
      const a = req.body?.[key];
      if (!a) continue;
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)) throw new Error('Heure invalide');
      next[key] = { on: !!a.on, time: a.time, days: String(a.days || '').split(',').filter((d) => /^[1-7]$/.test(d)).join(','), channel: a.channel === 'sms' ? 'sms' : 'whatsapp',
        every: Math.min(Math.max(Math.floor(Number(a.every)) || next[key].every, 1), 60), lastRun: next[key].lastRun };
    }
    setSetting('messaging_automations', next);
    audit(req.user, 'automations', 'messages', null, next);
    res.json(next);
  }));
  api.get('/messaging/provider', (req, res) => {
    if (!reader(req, res)) return;
    // uniquement la présence des variables : les valeurs ne quittent jamais le serveur
    const keys = { twilio: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_SMS_FROM', 'TWILIO_WHATSAPP_FROM'], meta: ['META_WA_TOKEN', 'META_WA_PHONE_ID'] }[PROVIDER] || [];
    res.json({ provider: PROVIDER, live: PROVIDER !== 'outbox', variables: keys.map((name) => ({ name, set: !!env[name] })) });
  });
  api.post('/messaging/test-connection', wrap(async (req, res) => {
    if (!manage(req)) throw new HttpError(403, 'Réservé à la direction');
    let r;
    if (PROVIDER === 'twilio') r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}.json`, { signal: AbortSignal.timeout(10000), headers: { Authorization: twilioAuth() } });
    else if (PROVIDER === 'meta') r = await fetch(`https://graph.facebook.com/v20.0/${env.META_WA_PHONE_ID}`, { signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${env.META_WA_TOKEN}` } });
    else throw new HttpError(409, 'Aucun fournisseur configuré (mode manuel)');
    res.json({ connected: r.ok, status: r.status });
  }));

  setInterval(() => runAutomations().catch((e) => console.error('Automatisations :', e.message)), 60000).unref();
}
