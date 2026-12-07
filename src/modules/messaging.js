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

const CHANNELS = ['sms', 'whatsapp', 'email', 'interne'];
const validEmail = (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()) ? String(v).trim() : null);
const optedOut = (parentId, channel) => !!(parentId && db.prepare('SELECT 1 FROM message_optouts WHERE parent_id=? AND channel=?').get(parentId, channel));
const contactOf = (channel, r) => (channel === 'email' ? validEmail(r.email) : channel === 'interne' ? r.user_id || null : normalizePhone(r.phone));
const json = (key) => { try { return JSON.parse(getSetting(key, '{}')) || {}; } catch { return {}; } };
const preferences = () => ({ sender: '', from: '08:00', to: '19:00', ...json('messaging_settings') });
const inHours = (time) => { const p = preferences(); return time >= p.from && time <= p.to; };
const localNow = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

function record(m) {
  const keys = Object.keys(m);
  return Number(db.prepare(`INSERT INTO messages(${keys}) VALUES (${keys.map(() => '?')})`).run(...keys.map((k) => m[k] ?? null)).lastInsertRowid);
}

async function queue({ channel, parent, student, body, user, category = null, invoiceId = null, recipient = null, subject = null, fileId = null }) {
  const base = { channel, parent_id: parent.id, student_id: student?.id ?? null, body, created_by: user.id, category, invoice_id: invoiceId, recipient, subject, file_id: fileId };
  if (channel === 'email' || channel === 'interne') {
    const userId = channel === 'interne' ? parent.user_id ?? db.prepare("SELECT id FROM users WHERE role='parent' AND ref_id=? AND active=1").get(parent.id ?? -1)?.id : null;
    const contact = channel === 'email' ? validEmail(parent.email ?? db.prepare('SELECT email FROM parents WHERE id=?').get(parent.id ?? -1)?.email) : userId && 'compte';
    if (!contact) { record({ ...base, phone: '—', status: 'failed', provider: 'manuel', error: channel === 'email' ? 'Adresse e-mail absente' : 'Aucun compte utilisateur' }); return 'failed'; }
    if (channel === 'email') { record({ ...base, phone: contact, status: 'queued', provider: 'manuel' }); return 'queued'; }
    record({ ...base, phone: contact, user_id: userId, status: 'sent', state: 'delivered', provider: 'interne' });
    return 'sent';
  }
  const phone = normalizePhone(parent.phone);
  if (!phone) {
    record({ ...base, phone: String(parent.phone || '—'), status: 'failed', provider: PROVIDER, error: 'Numéro invalide' });
    return 'failed';
  }
  const id = record({ ...base, phone, status: 'queued', provider: PROVIDER });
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

const school = () => preferences().sender || db.prepare('SELECT name FROM school WHERE id=1').get()?.name || 'École';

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
const AUTOMATIONS = { absence: 1, retard: 1, impaye: 7, echeance: 3, bulletin: 7, rendezvous: 1, reinscription: 1, anniversaire: 1 };
const automations = () => {
  const saved = json('messaging_automations');
  return Object.fromEntries(Object.entries(AUTOMATIONS).map(([k, every]) => [k, { on: false, time: '09:00', days: '1,2,3,4,5', channel: 'whatsapp', every, class_id: null, date: '', ...saved[k] }]));
};
const PARENT_JOIN = 'JOIN students s ON s.id=x.student_id JOIN student_parents sp ON sp.student_id=s.id JOIN parents p ON p.id=sp.parent_id';
const PARENT_COLS = 'p.id, p.first_name, p.last_name, p.phone, s.id AS sid, s.first_name AS sfn, s.last_name AS sln';
function events(kind, every, config) {
  const date = today();
  const everyone = (where, ...p) => db.prepare(`SELECT ${PARENT_COLS}, s.id AS ref FROM students s JOIN student_parents sp ON sp.student_id=s.id JOIN parents p ON p.id=sp.parent_id WHERE s.status='inscrit' AND ${where}`).all(...p);
  if (kind === 'anniversaire') return everyone("substr(s.birth_date,6)=?", date.slice(5)).map((r) => ({ ...r, ref: `${r.sid}:${date.slice(0, 4)}` }));
  if (kind === 'reinscription') return config.date === date ? everyone('1=1').map((r) => ({ ...r, ref: `${r.sid}:${date.slice(0, 4)}` })) : [];
  if (kind === 'rendezvous') return db.prepare(`SELECT ${PARENT_COLS}, m.id AS ref, substr(m.starts_at,1,10) AS day FROM meetings m JOIN students s ON s.class_id=m.class_id AND s.status='inscrit'
    JOIN student_parents sp ON sp.student_id=s.id JOIN parents p ON p.id=sp.parent_id
    WHERE m.kind IN ('parents','reunion_parents') AND m.state<>'annulee' AND substr(m.starts_at,1,10)=date('now','localtime',?)`).all(`+${Math.max(1, every)} day`);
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
    if (!a.on || a.lastRun === date || time < a.time || !inHours(time) || !a.days.split(',').includes(weekday)) continue;
    a.lastRun = date;
    setSetting('messaging_automations', JSON.stringify(config));
    const template = db.prepare("SELECT body FROM message_templates WHERE key=? AND lang='fr' AND archived_at IS NULL").get(kind);
    if (!template) continue;
    for (const r of events(kind, a.every, a)) {
      if (optedOut(r.id, a.channel)) continue;
      if (a.class_id && !db.prepare('SELECT 1 FROM students WHERE id=? AND class_id=?').get(r.sid, a.class_id)) continue;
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

const again = (m, user) => ({ channel: m.channel, parent: { id: m.parent_id, phone: m.phone, email: m.phone, user_id: m.user_id }, student: m.student_id ? { id: m.student_id } : null,
  user, body: m.body, category: m.category, invoiceId: m.invoice_id, recipient: m.recipient, subject: m.subject, fileId: m.file_id });

/** Messages programmés arrivés à échéance, dans les horaires autorisés. */
async function runScheduled() {
  const now = localNow();
  if (!inHours(now.slice(11))) return;
  for (const m of db.prepare("SELECT * FROM messages WHERE state='scheduled' AND scheduled_at<=? ORDER BY id LIMIT 200").all(now)) {
    // marqué avant l'envoi : jamais deux envois du même message
    if (!db.prepare("UPDATE messages SET state='cancelled' WHERE id=? AND state='scheduled'").run(m.id).changes) continue;
    await queue(again(m, { id: m.created_by }));
    db.prepare('DELETE FROM messages WHERE id=?').run(m.id);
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

  /* Chaque destinataire : { id, first_name, last_name, phone, email, user_id, sid, sfn, sln, classe }. */
  const PARENTS = `SELECT p.id, p.first_name, p.last_name, p.phone, p.email, (SELECT id FROM users u WHERE u.role='parent' AND u.ref_id=p.id AND u.active=1) AS user_id,
    s.id AS sid, s.first_name AS sfn, s.last_name AS sln, c.name AS classe, GROUP_CONCAT(DISTINCT s.first_name) AS children
    FROM parents p JOIN student_parents sp ON sp.parent_id=p.id JOIN students s ON s.id=sp.student_id AND s.status='inscrit'
    LEFT JOIN classes c ON c.id=s.class_id LEFT JOIN levels l ON l.id=c.level_id`;
  const parentsWhere = (where = '1=1', ...p) => db.prepare(`${PARENTS} WHERE ${where} GROUP BY p.id ORDER BY p.last_name LIMIT 1000`).all(...p);
  const GROUPS = {
    all: ['Tous les parents', '1=1'],
    transport: ['Parents d’élèves transportés', "s.id IN (SELECT student_id FROM transport_subs WHERE status='actif')"],
    unpaid: ['Parents avec impayés échus', "s.id IN (SELECT student_id FROM invoice_balances WHERE cancelled=0 AND draft=0 AND balance>0.005 AND eff_due<date('now','localtime'))"],
  };
  const person = (table, role, where = '') => db.prepare(`SELECT NULL AS id, t.id AS ref, t.first_name, t.last_name, t.phone, t.email,
    (SELECT id FROM users u WHERE u.role='${role}' AND u.ref_id=t.id AND u.active=1) AS user_id FROM ${table} t ${where} ORDER BY t.last_name`).all();
  const students = () => db.prepare(`SELECT NULL AS id, s.id AS ref, s.id AS sid, s.first_name, s.last_name, s.first_name AS sfn, s.last_name AS sln, c.name AS classe, NULL AS phone, NULL AS email,
    (SELECT id FROM users u WHERE u.role='eleve' AND u.ref_id=s.id AND u.active=1) AS user_id FROM students s LEFT JOIN classes c ON c.id=s.class_id WHERE s.status='inscrit' ORDER BY s.last_name LIMIT 1000`).all();
  const directory = (req, type) => {
    if (type === 'parents') return parentsWhere().map((r) => ({ ...r, ref: r.id, detail: r.children }));
    if (type === 'students') return students().map((r) => ({ ...r, detail: r.classe }));
    if (type === 'teachers') return person('teachers', 'enseignant', 'WHERE COALESCE(t.active,1)=1');
    if (type === 'staff') {
      if (!manage(req)) throw new HttpError(403, 'Envoi au personnel réservé à la direction');
      return person('staff', 'personnel', 'WHERE COALESCE(t.active,1)=1');
    }
    if (type === 'classes') return db.prepare('SELECT c.id AS ref, c.name, l.name AS detail FROM classes c JOIN levels l ON l.id=c.level_id JOIN years y ON y.id=c.year_id AND y.current=1 ORDER BY c.name').all();
    if (type === 'levels') return db.prepare('SELECT id AS ref, name, cycle AS detail FROM levels ORDER BY position').all();
    if (type === 'groups') return Object.entries(GROUPS).map(([ref, [name]]) => ({ ref, name }));
    throw new Error('Destinataires invalides');
  };

  api.get('/messaging/recipients', (req, res) => {
    if (!reader(req, res)) return;
    try {
      res.json(directory(req, req.query.type).map((r) => ({
        id: r.ref, name: r.name || `${r.last_name} ${r.first_name}`, detail: r.detail || '',
        ...('first_name' in r && { phone: !!normalizePhone(r.phone), email: !!validEmail(r.email), account: !!r.user_id }),
      })));
    } catch (e) { sendErr(res, e); }
  });

  function audience(req, b) {
    const type = String(b.audience || '');
    const raw = Array.isArray(b.ids) ? b.ids.slice(0, 1000) : [];
    if (!raw.length) throw new Error('Sélectionnez au moins un destinataire');
    const ids = raw.map(Number).filter(Number.isInteger);
    if (type === 'classes') return parentsWhere(`s.class_id IN (${inList(ids)})`, ...ids);
    if (type === 'levels') return parentsWhere(`l.id IN (${inList(ids)})`, ...ids);
    if (type === 'groups') {
      const seen = new Map();
      for (const key of raw) if (Object.hasOwn(GROUPS, key)) for (const r of parentsWhere(GROUPS[key][1])) seen.set(r.id, r);
      return [...seen.values()];
    }
    return directory(req, type).filter((r) => ids.includes(r.ref));
  }
  /** Écarte les coordonnées absentes, les doublons et les refus exprimés par les parents. */
  function sift(channel, rows) {
    const seen = new Set(), out = { list: [], duplicates: 0, invalid: 0, refused: 0 };
    for (const r of rows) {
      const contact = contactOf(channel, r);
      if (contact && seen.has(contact)) { out.duplicates++; continue; }
      if (contact) seen.add(contact); else out.invalid++;
      if (optedOut(r.id, channel)) { out.refused++; continue; }
      out.list.push({ ...r, contact });
    }
    return out;
  }
  const personalize = (tpl, r) => fill(tpl, {
    parent: `${r.first_name} ${r.last_name}`, eleve: r.sfn ? `${r.sfn} ${r.sln}` : '', classe: r.classe || '', date: today().split('-').reverse().join('/'), ecole: school(),
    montant: r.sid ? (db.prepare('SELECT COALESCE(SUM(balance),0) AS n FROM invoice_balances WHERE student_id=? AND cancelled=0 AND draft=0 AND eff_due<?').get(r.sid, today()).n).toFixed(2) : '',
  });

  function saveFile(file, userId) {
    const name = String(file?.name || '').replace(/[\r\n"\\/]/g, '').slice(0, 120);
    const data = Buffer.from(String(file?.data || ''), 'base64');
    const head = data.subarray(0, 4).toString('hex');
    const mime = head === '25504446' ? 'application/pdf' : head === '89504e47' ? 'image/png' : head.startsWith('ffd8ff') ? 'image/jpeg' : null;
    if (!name || !mime || data.length > 600000) throw new Error('Pièce jointe : PDF, PNG ou JPEG de 600 Ko maximum');
    return Number(db.prepare('INSERT INTO message_files(name,mime,data,created_by) VALUES (?,?,?,?)').run(name, mime, data, userId).lastInsertRowid);
  }

  api.post('/messaging/compose', wrap(async (req, res) => {
    const b = req.body || {};
    if (!CHANNELS.includes(b.channel)) throw new Error('Canal invalide');
    const tpl = String(b.body || '').trim().slice(0, 600);
    if (!tpl) throw new Error('Message vide');
    const subject = String(b.subject || '').trim().slice(0, 120) || null;
    const found = sift(b.channel, audience(req, b));
    if (b.preview) {
      return res.json({ count: found.list.length, invalid: found.invalid, duplicates: found.duplicates, refused: found.refused,
        samples: found.list.slice(0, 30).map((r) => ({ name: `${r.last_name} ${r.first_name}`, ok: !!r.contact, text: personalize(tpl, r) })) });
    }
    if (!found.list.length) throw new Error('Aucun destinataire');
    if (b.file && b.channel !== 'interne') throw new Error('Les pièces jointes ne sont possibles que pour la notification interne');
    let when = null;
    if (b.scheduled_at && !b.draft) {
      when = String(b.scheduled_at);
      if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(when) || when <= localNow()) throw new Error('Date de programmation invalide');
      if (!inHours(when.slice(11))) throw new Error(`Programmation hors des horaires autorisés (${preferences().from}–${preferences().to})`);
    }
    const fileId = b.file ? saveFile(b.file, req.user.id) : null;
    const out = { draft: 0, scheduled: 0, queued: 0, sent: 0, failed: 0 };
    for (const r of found.list) {
      const recipient = `${r.last_name} ${r.first_name}`, body = personalize(tpl, r);
      if (b.draft || when) {
        const state = b.draft ? 'draft' : 'scheduled';
        record({ channel: b.channel, parent_id: r.id, student_id: r.sid ?? null, phone: b.channel === 'interne' ? (r.contact ? 'compte' : '—') : r.contact || '—',
          body, subject, status: 'queued', state, scheduled_at: when, provider: PROVIDER, created_by: req.user.id, recipient, user_id: r.user_id ?? null, file_id: fileId });
        out[state]++;
      } else out[await queue({ channel: b.channel, parent: r, student: r.sid ? { id: r.sid } : null, user: req.user, body, recipient, subject, fileId })]++;
    }
    audit(req.user, 'messages', 'messages', null, { channel: b.channel, audience: b.audience, n: found.list.length, draft: !!b.draft, scheduled: when });
    res.json(out);
  }));

  api.get('/messaging/stats', (req, res) => {
    if (!reader(req, res)) return;
    const out = { sent: 0, delivered: 0, pending: 0, failed: 0, simulated: 0 };
    const GROUP = { sent: 'sent', delivered: 'delivered', read: 'delivered', queued: 'pending', draft: 'pending', scheduled: 'pending', failed: 'failed' };
    for (const r of db.prepare("SELECT CASE WHEN status='failed' THEN 'failed' ELSE COALESCE(state,status) END AS s, COUNT(*) AS n, SUM(simulated) AS sim FROM messages GROUP BY 1").all()) {
      if (GROUP[r.s]) out[GROUP[r.s]] += r.n;
      out.simulated += r.sim || 0;
    }
    res.json(out);
  });

  const linkOf = (m) => {
    if (m.state_now !== 'queued' || m.simulated) return null;
    if (m.channel === 'whatsapp' && m.phone.startsWith('+')) return `https://wa.me/${m.phone.slice(1)}?text=${encodeURIComponent(m.body)}`;
    if (m.channel === 'email' && validEmail(m.phone)) return `mailto:${m.phone}?subject=${encodeURIComponent(m.subject || school())}&body=${encodeURIComponent(m.body)}`;
    return null;
  };
  api.get('/messaging/history', (req, res) => {
    if (!reader(req, res)) return;
    const q = req.query, where = ['1=1'], params = [];
    if (CHANNELS.includes(q.channel)) { where.push('channel=?'); params.push(q.channel); }
    if (q.status) { where.push('state_now=?'); params.push(String(q.status)); }
    for (const [key, op] of [['from', '>='], ['to', '<=']]) if (/^\d{4}-\d{2}-\d{2}$/.test(q[key])) { where.push(`date(created_at,'localtime')${op}?`); params.push(q[key]); }
    const search = String(q.q || '').trim().slice(0, 80);
    if (search) { where.push('(name LIKE ? OR phone LIKE ? OR body LIKE ?)'); params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
    const sql = `SELECT * FROM (SELECT m.*, CASE WHEN m.status='failed' THEN 'failed' ELSE COALESCE(m.state, m.status) END AS state_now, COALESCE(m.recipient, p.last_name || ' ' || p.first_name, '') AS name,
      (SELECT name FROM message_files f WHERE f.id=m.file_id) AS file FROM messages m LEFT JOIN parents p ON p.id=m.parent_id) WHERE ${where.join(' AND ')}`;
    const { limit, offset } = pageParams(req, 500, 25);
    res.set('X-Total-Count', String(db.prepare(`SELECT COUNT(*) c FROM (${sql})`).get(...params).c));
    res.json(db.prepare(`${sql} ORDER BY id DESC LIMIT ${limit} OFFSET ${offset}`).all(...params).map((m) => ({ ...m, link: linkOf(m) })));
  });

  /* ---------- notifications internes reçues : chacun ne voit que les siennes ---------- */
  api.get('/messaging/inbox', (req, res) => {
    res.json(db.prepare(`SELECT m.id, m.subject, m.body, m.created_at, m.state, m.file_id, f.name AS file FROM messages m LEFT JOIN message_files f ON f.id=m.file_id
      WHERE m.channel='interne' AND m.user_id=? AND m.state IN ('delivered','read') ORDER BY m.id DESC LIMIT 100`).all(req.user.id));
  });
  api.post('/messaging/inbox/:id/read', (req, res) => {
    db.prepare("UPDATE messages SET state='read' WHERE id=? AND user_id=? AND state='delivered'").run(Number(req.params.id), req.user.id);
    res.json({ ok: true });
  });
  api.get('/messaging/files/:id', (req, res) => {
    const f = db.prepare('SELECT * FROM message_files WHERE id=?').get(Number(req.params.id));
    if (!f || !(can(req.user, 'messages', 'read') || db.prepare("SELECT 1 FROM messages WHERE file_id=? AND user_id=? AND state IN ('delivered','read')").get(f.id, req.user.id))) return err(res, 404, 'Introuvable');
    res.set({ 'Content-Type': f.mime, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, 'X-Content-Type-Options': 'nosniff' });
    res.send(Buffer.from(f.data));
  });

  /* ---------- expéditeur, horaires et préférences ---------- */
  api.get('/messaging/settings', (req, res) => {
    if (!reader(req, res)) return;
    res.json({ ...preferences(), optouts: db.prepare("SELECT o.parent_id, o.channel, p.last_name || ' ' || p.first_name AS name FROM message_optouts o JOIN parents p ON p.id=o.parent_id ORDER BY name").all(),
      smtp: ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD'].map((name) => ({ name, set: !!env[name] })) });
  });
  api.put('/messaging/settings', wrap((req, res) => {
    if (!manage(req)) throw new HttpError(403, 'Réservé à la direction');
    const b = req.body || {}, hour = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!hour.test(b.from) || !hour.test(b.to) || b.from >= b.to) throw new Error('Horaires invalides');
    setSetting('messaging_settings', JSON.stringify({ sender: String(b.sender || '').trim().slice(0, 60), from: b.from, to: b.to }));
    audit(req.user, 'settings', 'messages', null);
    res.json({ ok: true });
  }));
  api.put('/messaging/optouts', wrap((req, res) => {
    const id = Number(req.body?.parent_id), channel = String(req.body?.channel);
    if (!CHANNELS.includes(channel) || !db.prepare('SELECT 1 FROM parents WHERE id=?').get(id)) throw new Error('Préférence invalide');
    if (req.body.refused) db.prepare('INSERT OR IGNORE INTO message_optouts(parent_id,channel) VALUES (?,?)').run(id, channel);
    else db.prepare('DELETE FROM message_optouts WHERE parent_id=? AND channel=?').run(id, channel);
    audit(req.user, 'optout', 'messages', id, { channel, refused: !!req.body.refused });
    res.json({ ok: true });
  }));
  const messageOf = (id) => { const m = db.prepare('SELECT * FROM messages WHERE id=?').get(Number(id)); if (!m) throw new HttpError(404, 'Introuvable'); return m; };
  api.post('/messages/:id/cancel', wrap((req, res) => {
    const m = messageOf(req.params.id);
    if (!(['draft', 'scheduled'].includes(m.state) || (!m.state && m.status === 'queued'))) throw new HttpError(409, 'Seul un message en attente peut être annulé');
    db.prepare("UPDATE messages SET state='cancelled' WHERE id=?").run(m.id);
    audit(req.user, 'cancel', 'messages', m.id);
    res.json({ ok: true });
  }));
  api.post('/messages/:id/resend', wrap(async (req, res) => {
    const m = messageOf(req.params.id);
    if (m.simulated) throw new HttpError(409, 'Exemple simulé : aucun envoi possible');
    const status = await queue(again(m, req.user));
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
  const category = (v) => (['absence', 'retard', 'paiement', 'inscription', 'bulletin', 'evenement', 'urgence'].includes(v) ? v : null);
  api.post('/messaging/templates', wrap((req, res) => {
    const d = templateData(req.body || {});
    res.status(201).json({ id: Number(db.prepare('INSERT INTO message_templates(name,lang,body,category) VALUES (?,?,?,?)').run(d.name, d.lang, d.body, category(req.body?.category)).lastInsertRowid) });
  }));
  api.put('/messaging/templates/:id', wrap((req, res) => {
    const t = db.prepare('SELECT * FROM message_templates WHERE id=?').get(Number(req.params.id));
    if (!t) throw new HttpError(404, 'Introuvable');
    if (req.body?.archived !== undefined) db.prepare(`UPDATE message_templates SET archived_at=${req.body.archived ? "datetime('now')" : 'NULL'} WHERE id=?`).run(t.id);
    else { const d = templateData(req.body || {}); db.prepare('UPDATE message_templates SET name=?, lang=?, body=?, category=? WHERE id=?').run(d.name, d.lang, d.body, category(req.body.category), t.id); }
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
      next[key] = { on: !!a.on, time: a.time, days: String(a.days || '').split(',').filter((d) => /^[1-7]$/.test(d)).join(','), channel: CHANNELS.includes(a.channel) ? a.channel : 'whatsapp',
        class_id: Number(a.class_id) || null, date: /^\d{4}-\d{2}-\d{2}$/.test(a.date) ? a.date : '',
        every: Math.min(Math.max(Math.floor(Number(a.every)) || next[key].every, 1), 60), lastRun: next[key].lastRun };
    }
    setSetting('messaging_automations', JSON.stringify(next));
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

  setInterval(() => runScheduled().then(runAutomations).catch((e) => console.error('Automatisations :', e.message)), 60000).unref();
}
