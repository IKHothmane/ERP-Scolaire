import { db } from '../db.js';
import { can, audit } from '../auth.js';
import { err, today } from '../core.js';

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

async function queue({ channel, parent, student, body, user }) {
  const phone = normalizePhone(parent.phone);
  if (!phone) {
    db.prepare("INSERT INTO messages(channel,parent_id,student_id,phone,body,status,provider,error,created_by) VALUES (?,?,?,?,?, 'failed', ?, ?, ?)")
      .run(channel, parent.id, student?.id ?? null, String(parent.phone || '—'), body, PROVIDER, 'Numéro invalide', user.id);
    return 'failed';
  }
  const ins = db.prepare("INSERT INTO messages(channel,parent_id,student_id,phone,body,status,provider,created_by) VALUES (?,?,?,?,?, 'queued', ?, ?)")
    .run(channel, parent.id, student?.id ?? null, phone, body, PROVIDER, user.id);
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

export function registerMessaging(api) {
  const school = () => db.prepare('SELECT name FROM school WHERE id=1').get()?.name || 'École';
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
    db.prepare("UPDATE messages SET status='sent' WHERE id=? AND status='queued'").run(Number(req.params.id));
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
      SUM(i.amount - i.discount - COALESCE((SELECT SUM(x.amount) FROM valid_payments x WHERE x.invoice_id=i.id),0)) AS due
      FROM invoices i JOIN students s ON s.id=i.student_id JOIN student_parents sp ON sp.student_id=s.id JOIN parents p ON p.id=sp.parent_id
      WHERE i.cancelled=0 AND i.due_date < ? GROUP BY p.id, s.id HAVING due > 0.005 LIMIT 300`).all(today());
    const out = { queued: 0, sent: 0, failed: 0 };
    for (const r of rows) out[(await queue({ channel, parent: r, student: { id: r.sid }, user: req.user, body: fill(TEMPLATES.impaye, { parent: `${r.first_name} ${r.last_name}`, eleve: `${r.sfn} ${r.sln}`, montant: r.due.toFixed(2), ecole: school() }) }))]++;
    res.json({ ...out, total: rows.length });
  });
}
