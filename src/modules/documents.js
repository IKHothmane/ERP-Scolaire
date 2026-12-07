import { branding } from './establishment.js';
import { db } from '../db.js';
import { can, audit, verifyPassword, visibleStudentIds } from '../auth.js';
import { err, today } from '../core.js';
import { bulletinFamily, publishedBulletin, savedBulletin, previewBulletin, verificationOrigin } from './bulletins.js';
import { bulletinPdf } from './bulletin-pdf.js';

import { makeLimiter } from '../ratelimit.js';
import { registerDocumentCenter, signerAllowed, mayRecord } from './document-center.js';
import { archiveExternal, digest, documentOrigin, drawVerification, frozenBulletin, pdfBytes } from './document-pdf.js';
const fdate = (d) => (d ? d.split('-').reverse().join('/') : '');
const money = (n) => `${(Number(n) || 0).toFixed(2).replace('.', ',')} MAD`;
const MAX_SIG = 300_000;
const METHOD = { especes: 'Espèces', cheque: 'Chèque', virement: 'Virement', carte: 'Carte bancaire', autre: 'Autre' };

function school() { return db.prepare('SELECT * FROM school WHERE id=1').get() || { name: 'École' }; }
function header(doc, sc, title) {
  const brand = branding();
  if (brand.logo) { try { doc.image(Buffer.from(brand.logo.split(',')[1], 'base64'), 50, 40, { fit: [55, 49] }); doc.y = 50; doc.x = 50; } catch { /* logo illisible */ } }
  doc.fontSize(17).fillColor('#183E65').text(sc.name, { align: 'center' });
  doc.fontSize(9).fillColor('#555').text([sc.address, sc.city, sc.phone, sc.email].filter(Boolean).join(' · '), { align: 'center' });
  if (sc.ice) doc.text(`ICE : ${sc.ice}`, { align: 'center' });
  doc.moveDown(0.8).moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#183E65').lineWidth(1.5).stroke().moveDown(0.8);
  if (brand.header) doc.fontSize(9).fillColor('#555').text(brand.header, { align: 'center' }).moveDown(0.5);
  doc.fontSize(15).fillColor('#000').text(title, { align: 'center' }).moveDown(0.8);
}
function footer(doc,code,origin,signedBy) {
  if(doc.y>685)doc.addPage();
  doc.moveDown(1.2).fontSize(10).fillColor('#17212E').text(signedBy || 'La Direction').moveDown(0.5);
  if(branding().footer) doc.fontSize(8).fillColor('#667085').text(branding().footer).moveDown(0.5);
  if(code) drawVerification(doc,code,origin);
  else doc.fontSize(8).fillColor('#667085').text('Aper?u de travail');
}
async function stored(req,res,options,build) {
  const origin=documentOrigin(req);
  if(options.preview) return res.set('Cache-Control','private, no-store').type('pdf').send(await pdfBytes((doc)=>build(doc,null,origin)));
  const doc=await archiveExternal({...options,user:req.user,origin,build});
  if(doc.workflow==='revoked')return err(res,410,'Document r?voqu?');
  res.set('Cache-Control','private, no-store').type('pdf').send(Buffer.from(doc.pdf));
}
const studentAllowed = (user, id) => { const ids = visibleStudentIds(user); return ids === null || ids.includes(id); };

export function registerDocumentsPublic(api) {
  const limit = makeLimiter({max:30,windowMs:60000});
  api.get('/verify/:code',(req,res)=>{
    res.set('Cache-Control','no-store');
    if(limit.blocked(req.ip))return err(res,429,'Trop de requ?tes');
    limit.hit(req.ip);
    const code=String(req.params.code).trim().toUpperCase();
    const hash=String(req.query.sha256||'').toLowerCase();
    if(hash&&!/^[a-f0-9]{64}$/.test(hash))return err(res,400,'Empreinte invalide');
    if(!/^(?:[A-F0-9]{32}|[A-F0-9]{4}(?:-[A-F0-9]{4}){2})$/.test(code))return res.json({valid:false,status:'missing'});
    const d=db.prepare("SELECT type,issued_on,signed,pdf_hash,workflow FROM documents WHERE code=? AND (workflow IN ('issued','revoked') OR (workflow='archived' AND (pdf IS NOT NULL OR snapshot IS NULL)))").get(code);
    const b=!d&&db.prepare('SELECT date(published_at) issued_on,revoked_at,pdf_hash FROM bulletin_publications WHERE code=?').get(code);
    if(!d&&!b)return res.json({valid:false,status:'missing'});
    const item=d||b,revoked=d?.workflow==='revoked'||!!b?.revoked_at;
    const fingerprint=item.pdf_hash||(hash&&d?db.prepare('SELECT pdf FROM documents WHERE code=?').get(code)?.pdf:null);
    const expected=typeof fingerprint==='string'?fingerprint:fingerprint?digest(fingerprint):null;
    return res.json({valid:!revoked,status:revoked?'revoked':'authentic',type:d?.type||'bulletin',
      issued_on:item.issued_on,school:school().name,signed_with_director_signature:!!d?.signed,
      integrity:hash&&expected?hash===expected:null});
  });
}
export function registerDocuments(api) {
  registerDocumentCenter(api);
  /* ---- signature manuscrite numérisée de la direction ---- */
  api.get('/signature', (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    if (!signerAllowed(req.user)) return err(res, 403, 'Acc?s refus?');
    const s = db.prepare('SELECT image, updated_at FROM signatures WHERE user_id=?').get(req.user.id);
    res.json(s ? { exists: true, ...s } : { exists: false });
  });
  api.put('/signature', (req, res) => {
    if (!['admin', 'directeur'].includes(req.user.role)) return err(res, 403, 'Accès refusé');
    const img = String(req.body?.image || '');
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > MAX_SIG || Buffer.from(img.split(',')[1] || '', 'base64').subarray(0,8).toString('hex') !== '89504e470d0a1a0a') return err(res, 400, 'Image PNG invalide ou trop lourde');
    db.prepare(`INSERT INTO signatures(user_id,image,updated_at) VALUES (?,?,datetime('now')) ON CONFLICT(user_id) DO UPDATE SET image=excluded.image, updated_at=excluded.updated_at`).run(req.user.id, img);
    audit(req.user, 'signature', 'users', req.user.id);
    res.json({ ok: true });
  });
  api.delete('/signature', (req, res) => { if (!signerAllowed(req.user)) return err(res, 403, 'Acc?s refus?'); audit(req.user, 'remove-signature', 'documents', null); db.prepare('DELETE FROM signatures WHERE user_id=?').run(req.user.id); res.json({ ok: true }); });

  /* ---- accusé de réception du bulletin par le parent (mot de passe re-saisi) ---- */
  api.get('/bulletin-acks', (req, res) => {
    const sid = Number(req.query.student_id);
    if (!studentAllowed(req.user, sid)) return err(res, 403, 'Accès refusé');
    res.json(db.prepare('SELECT a.semester, a.signed_at, u.name FROM bulletin_acks a JOIN users u ON u.id=a.user_id WHERE a.student_id=?').all(sid));
  });
  api.post('/bulletin-acks', (req, res) => {
    if (req.user.role !== 'parent') return err(res, 403, 'Réservé aux parents');
    const { student_id, semester, password } = req.body || {};
    const sid = Number(student_id), sem = Number(semester);
    if (![0, 1, 2].includes(sem) || !studentAllowed(req.user, sid)) return err(res, 403, 'Accès refusé');
    const u = db.prepare('SELECT password_hash FROM users WHERE id=?').get(req.user.id);
    if (!verifyPassword(String(password || ''), u.password_hash)) return err(res, 400, 'Mot de passe incorrect');
    if (!publishedBulletin(req.user, sid, sem, null)) return err(res, 404, 'Bulletin indisponible');
    db.prepare('INSERT OR REPLACE INTO bulletin_acks(student_id,semester,user_id,ip) VALUES (?,?,?,?)').run(sid, sem, req.user.id, req.ip);
    audit(req.user, 'ack-bulletin', 'students', sid, { semester: sem });
    res.json({ ok: true });
  });

  /* ---- PDF : bulletin ---- */
  api.get('/pdf/bulletin/:studentId', async (req, res) => {
    const sid = Number(req.params.studentId), sem = Number(req.query.semester ?? 1);
    if (!studentAllowed(req.user, sid)) return err(res, 403, 'Acc?s refus?');
    if (![0, 1, 2].includes(sem)) return err(res, 400, 'Semestre invalide');
    const year = req.query.year_id ? Number(req.query.year_id) : null;
    if (year != null && (!Number.isSafeInteger(year) || year < 1)) return err(res, 400, 'Ann?e scolaire invalide');
    const report = savedBulletin(req.user, sid, sem, year) ||
      (!bulletinFamily(req.user) && previewBulletin(sid, sem, year));
    if (!report) return err(res, 404, 'Bulletin indisponible');
    const pdf = await frozenBulletin(report, verificationOrigin(req), () => bulletinPdf([report], verificationOrigin(req)));
    res.set('Cache-Control', 'private, no-store').type('pdf').send(pdf);
  });

  /* ---- PDF : attestation de scolarité ---- */
  api.get('/pdf/attestation/:studentId', async (req, res) => {
    const sid = Number(req.params.studentId);
    if (!studentAllowed(req.user, sid)) return err(res, 403, 'Accès refusé');
    const s = db.prepare(`SELECT s.*, c.name AS class_name, l.name AS level_name, y.label AS year FROM students s LEFT JOIN classes c ON c.id=s.class_id LEFT JOIN levels l ON l.id=c.level_id LEFT JOIN years y ON y.id=c.year_id WHERE s.id=?`).get(sid);
    if (!s) return err(res, 404, 'Élève introuvable');
    if (s.status !== 'inscrit') return err(res, 400, 'Attestation réservée aux élèves inscrits');
    const dir = db.prepare("SELECT first_name || ' ' || last_name AS n FROM staff WHERE position='Directeur' AND active=1 LIMIT 1").get()?.n || 'Le Directeur';
    const sc = school();
    return stored(req,res,{key:'attestation:'+sid+':'+(s.year||'')+':'+today(),type:'attestation',student:sid,source:{label:'Attestation de scolarité'}},(doc,code,origin)=>{
      header(doc, sc, 'ATTESTATION DE SCOLARITÉ');
      doc.fontSize(12).fillColor('#000').text(`Je soussigné(e), ${dir}, Directeur de l'établissement « ${sc.name} », atteste que l'élève :`, { align: 'justify' }).moveDown();
      doc.font('Helvetica-Bold').text(`${s.last_name.toUpperCase()} ${s.first_name}`, { align: 'center' }).font('Helvetica').moveDown();
      doc.text(`Né(e) le ${fdate(s.birth_date)} à ${s.birth_place || '—'}${s.massar ? `, code Massar ${s.massar}` : ''},`, { align: 'justify' });
      doc.text(`est régulièrement inscrit(e) dans notre établissement en classe de ${s.level_name} (${s.class_name}) pour l'année scolaire ${s.year}.`, { align: 'justify' }).moveDown();
      doc.text('La présente attestation est délivrée à l\'intéressé(e) pour servir et valoir ce que de droit.', { align: 'justify' });
      footer(doc,code,origin, dir);
    });
  });

  /* ---- PDF : reçu de paiement ---- */
  api.get('/pdf/recu/:paymentId', async (req, res) => {
    if (!can(req.user, 'payments', 'read')) return err(res, 403, 'Accès refusé');
    const p = db.prepare(`SELECT p.*, i.number, i.label, i.student_id, i.due_total AS due, i.paid AS paid_total, s.first_name, s.last_name, c.name AS class_name, u.name AS cashier
      FROM payments p JOIN invoice_balances i ON i.id=p.invoice_id JOIN students s ON s.id=i.student_id LEFT JOIN classes c ON c.id=s.class_id LEFT JOIN users u ON u.id=p.recorded_by WHERE p.id=?`).get(Number(req.params.paymentId));
    if (!p || !studentAllowed(req.user, p.student_id)) return err(res, 404, 'Paiement introuvable');
    if (p.voided_at) return err(res, 400, 'Paiement annulé : aucun reçu ne peut être émis');
    // un même reçu couvre toutes les factures réglées en une fois (même famille)
    const lines = (p.receipt_no ? db.prepare(`SELECT x.id, x.amount, i.number, i.label, i.student_id, i.balance, s.first_name || ' ' || s.last_name AS student
      FROM payments x JOIN invoice_balances i ON i.id=x.invoice_id JOIN students s ON s.id=i.student_id WHERE x.receipt_no=? AND x.voided_at IS NULL ORDER BY x.id`).all(p.receipt_no) : []);
    if (lines.some((l)=>!studentAllowed(req.user,l.student_id))) return err(res,403,'Accès au reçu groupé réservé aux bénéficiaires autorisés');
    const total = lines.length ? lines.reduce((n, l) => n + l.amount, 0) : p.amount;
    const no = p.receipt_no || String(p.id);
    return stored(req,res,{key:'recu:'+no,type:'recu',student:lines[0]?.student_id??p.student_id,source:{label:'Reçu '+no}},(doc,code,origin)=>{
      header(doc, school(), `REÇU DE PAIEMENT N° ${no}`);
      doc.fontSize(11).fillColor('#000');
      const rows = lines.length > 1
        ? [['Date du paiement', fdate(p.paid_on)], ['Mode', METHOD[p.method] || p.method], ['Référence', p.reference || '—'], ['Caissier', p.cashier || '—'],
          ...lines.map((l) => [`${l.number} — ${l.label} (${l.student})`, `${money(l.amount)} (reste ${money(l.balance)})`]), ['Montant total reçu', money(total)]]
        : [['Élève', `${p.last_name} ${p.first_name} (${p.class_name || '—'})`], ['Facture', `${p.number} — ${p.label}`], ['Date du paiement', fdate(p.paid_on)],
          ['Mode', METHOD[p.method] || p.method], ['Référence', p.reference || '—'], ['Caissier', p.cashier || '—'], ['Montant reçu', money(p.amount)], ['Total payé sur la facture', money(p.paid_total)], ['Reste à payer', money(Math.max(0, p.due - p.paid_total))]];
      for (const [k, v] of rows) doc.font('Helvetica-Bold').text(`${k} : `, { continued: true }).font('Helvetica').text(String(v)).moveDown(0.3);
      footer(doc,code,origin, 'Le Comptable');
    });
  });

  /* ---- PDF : facture et avoir ---- */
  const invoiceRow = (id) => db.prepare(`SELECT i.*, s.first_name, s.last_name, c.name AS class_name FROM invoice_balances i JOIN students s ON s.id=i.student_id LEFT JOIN classes c ON c.id=s.class_id WHERE i.id=?`).get(id);
  const write = (doc, rows) => { for (const [k, v] of rows) doc.font('Helvetica-Bold').text(`${k} : `, { continued: true }).font('Helvetica').text(String(v)).moveDown(0.3); };

  api.get('/pdf/facture/:invoiceId', async (req, res) => {
    if (!can(req.user, 'invoices', 'read')) return err(res, 403, 'Accès refusé');
    const i = invoiceRow(Number(req.params.invoiceId));
    if (!i || !studentAllowed(req.user, i.student_id) || (i.draft && visibleStudentIds(req.user))) return err(res, 404, 'Facture introuvable');
    return stored(req,res,{key:'facture:'+i.id,type:'facture',student:i.student_id,source:{label:'Facture '+i.number},preview:!!(i.draft||i.cancelled)},(doc,code,origin)=>{
      header(doc, school(), `FACTURE N° ${i.number}${i.cancelled ? ' — ANNULÉE' : i.draft ? ' — BROUILLON' : ''}`);
      doc.fontSize(11).fillColor('#000');
      write(doc, [['Élève', `${i.last_name} ${i.first_name} (${i.class_name || '—'})`], ['Libellé', i.label], ['Date d’émission', fdate(i.issue_date)], ['Échéance', fdate(i.due_date)],
        ['Montant', money(i.amount)], ...(i.discount ? [['Remise', `- ${money(i.discount)}${i.discount_note ? ` (${i.discount_note})` : ''}`]] : []),
        ...(i.credited ? [['Avoirs', `- ${money(i.credited)}`]] : []), ['Net à payer', money(i.due_total)], ['Montant payé', money(i.paid)], ['Solde', money(i.balance)]]);
      footer(doc,code,origin, 'Le Comptable');
    });
  });

  api.get('/pdf/avoir/:noteId', async (req, res) => {
    if (!can(req.user, 'invoices', 'read')) return err(res, 403, 'Accès refusé');
    const a = db.prepare('SELECT * FROM credit_notes WHERE id=?').get(Number(req.params.noteId));
    const i = a && invoiceRow(a.invoice_id);
    if (!i || !studentAllowed(req.user, i.student_id)) return err(res, 404, 'Avoir introuvable');
    return stored(req,res,{key:'avoir:'+a.id,type:'avoir',student:i.student_id,source:{label:'Avoir '+a.number}},(doc,code,origin)=>{
      header(doc, school(), `AVOIR N° ${a.number}`);
      doc.fontSize(11).fillColor('#000');
      write(doc, [['Élève', `${i.last_name} ${i.first_name} (${i.class_name || '—'})`], ['Facture d’origine', `${i.number} — ${i.label}`], ['Date', fdate(a.issued_on)], ['Montant de l’avoir', money(a.amount)], ['Motif', a.reason]]);
      footer(doc,code,origin, 'Le Comptable');
    });
  });

  api.get('/documents', (req, res) => {
    if (!can(req.user, 'students', 'write')) return err(res, 403, 'Accès refusé');
    res.json(db.prepare(`SELECT d.id,d.code,d.type,d.student_id,d.staff_id,d.workflow,d.issued_on,d.label,d.signed,d.revoked_at,d.revoke_reason,d.pdf IS NOT NULL AS has_file,s.first_name,s.last_name
      FROM documents d LEFT JOIN students s ON s.id=d.student_id WHERE d.workflow IN ('issued','revoked','archived') ORDER BY d.id DESC LIMIT 5000`).all()
      .filter((d)=>mayRecord(req.user,d)));
  });
  api.get('/documents/:id/file', (req, res) => {
    if (!can(req.user, 'students', 'write')) return err(res, 403, 'Accès refusé');
    const d = db.prepare('SELECT * FROM documents WHERE id=?').get(Number(req.params.id));
    if (!mayRecord(req.user,d) || !d.pdf) return err(res, 404, 'Fichier non conservé pour ce document');
    res.set('Content-Type', 'application/pdf').set('Cache-Control', 'private, no-store')
      .set('Content-Disposition', `${req.query.download ? 'attachment' : 'inline'}; filename="document-${d.code}.pdf"`).end(Buffer.from(d.pdf));
  });
  api.post('/documents/:id/revoke', (req, res) => {
    if (!['admin', 'directeur'].includes(req.user.role)) return err(res, 403, 'Accès refusé');
    const reason = String(req.body?.reason || '').trim().slice(0, 200);
    if (!reason) return err(res, 400, 'Motif requis');
    const r = db.prepare("UPDATE documents SET workflow='revoked', revoked_at=datetime('now'), revoked_by=?, revoke_reason=? WHERE id=? AND workflow IN ('issued','archived') AND revoked_at IS NULL").run(req.user.id, reason, Number(req.params.id));
    if (!r.changes) return err(res, 409, 'Document introuvable ou déjà révoqué');
    audit(req.user, 'revoke', 'documents', Number(req.params.id), { reason });
    res.json({ ok: true });
  });
}
