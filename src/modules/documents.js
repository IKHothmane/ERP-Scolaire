import crypto from 'node:crypto';
import PDFDocument from 'pdfkit';
import { db } from '../db.js';
import { can, audit, verifyPassword, visibleStudentIds } from '../auth.js';
import { err, today } from '../core.js';
import { bulletin } from '../grades.js';

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const fdate = (d) => (d ? d.split('-').reverse().join('/') : '');
const money = (n) => `${(Number(n) || 0).toFixed(2).replace('.', ',')} MAD`;
const MAX_SIG = 300_000;

function school() { return db.prepare('SELECT * FROM school WHERE id=1').get() || { name: 'École' }; }
function directorSignature() {
  const r = db.prepare(`SELECT s.image, u.name FROM signatures s JOIN users u ON u.id=s.user_id WHERE u.active=1 ORDER BY (u.role='directeur') DESC, (u.role='admin') DESC LIMIT 1`).get();
  if (!r) return null;
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(r.image);
  return m ? { buf: Buffer.from(m[1], 'base64'), name: r.name } : null;
}

function registerDocument(type, studentId, payload, label, userId) {
  const hash = sha(JSON.stringify(payload));
  const found = db.prepare('SELECT * FROM documents WHERE type=? AND student_id IS ? AND hash=?').get(type, studentId, hash);
  if (found) return found;
  const code = crypto.randomBytes(6).toString('hex').toUpperCase().replace(/(.{4})(.{4})(.{4})/, '$1-$2-$3');
  const sig = directorSignature();
  const r = db.prepare('INSERT INTO documents(code,type,student_id,issued_on,issued_by,hash,label,signed) VALUES (?,?,?,?,?,?,?,?)').run(code, type, studentId, today(), userId, hash, label, sig ? 1 : 0);
  return db.prepare('SELECT * FROM documents WHERE id=?').get(Number(r.lastInsertRowid));
}

function header(doc, sc, title) {
  doc.fontSize(17).fillColor('#1d3fa8').text(sc.name, { align: 'center' });
  doc.fontSize(9).fillColor('#555').text([sc.address, sc.city, sc.phone, sc.email].filter(Boolean).join(' · '), { align: 'center' });
  if (sc.ice) doc.text(`ICE : ${sc.ice}`, { align: 'center' });
  doc.moveDown(0.8).moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#2f5bea').lineWidth(1.5).stroke().moveDown(0.8);
  doc.fontSize(15).fillColor('#000').text(title, { align: 'center' }).moveDown(0.8);
}
function footer(doc, d, signedBy) {
  const sig = directorSignature();
  doc.moveDown(1.5);
  const y = doc.y;
  doc.fontSize(10).fillColor('#000').text(`Fait à ${school().city || '—'}, le ${fdate(today())}`, 50, y);
  doc.text(signedBy || 'La Direction', 380, y);
  if (sig) { try { doc.image(sig.buf, 380, y + 14, { fit: [150, 60] }); } catch { /* signature illisible */ } }
  doc.fontSize(8).fillColor('#666').text(`Document n° ${d.code} — vérifiable sur la page /verify.html avec ce code. Cachet numérique simple (empreinte ${d.hash.slice(0, 12)}…), `
    + 'sans valeur de signature électronique qualifiée.', 50, 760, { width: 495, align: 'center' });
}
function stream(res, name, build) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${name}"`);
  const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: name, Producer: 'ERP Scolaire' } });
  doc.pipe(res); build(doc); doc.end();
}
const studentAllowed = (user, id) => { const ids = visibleStudentIds(user); return ids === null || ids.includes(id); };

export function registerDocumentsPublic(api) {
  const hits = new Map();
  api.get('/verify/:code', (req, res) => {
    const k = req.ip; const h = hits.get(k) || { n: 0, t: Date.now() };
    if (Date.now() - h.t > 60000) { h.n = 0; h.t = Date.now(); }
    if (++h.n > 30) return err(res, 429, 'Trop de requêtes');
    hits.set(k, h);
    const d = db.prepare(`SELECT d.type, d.issued_on, d.signed, d.label, s.first_name, s.last_name, s.birth_date FROM documents d LEFT JOIN students s ON s.id=d.student_id WHERE d.code=?`).get(String(req.params.code).toUpperCase().slice(0, 20));
    if (!d) return res.json({ valid: false });
    res.json({ valid: true, type: d.type, label: d.label, issued_on: d.issued_on, school: school().name, signed_with_director_signature: !!d.signed,
      student: d.last_name ? `${d.last_name[0]}. ${d.first_name[0]}. (né(e) en ${String(d.birth_date || '').slice(0, 4) || '—'})` : null });
  });
}

export function registerDocuments(api) {
  /* ---- signature manuscrite numérisée de la direction ---- */
  api.get('/signature', (req, res) => {
    const s = db.prepare('SELECT image, updated_at FROM signatures WHERE user_id=?').get(req.user.id);
    res.json(s ? { exists: true, ...s } : { exists: false });
  });
  api.put('/signature', (req, res) => {
    if (!['admin', 'directeur'].includes(req.user.role)) return err(res, 403, 'Accès refusé');
    const img = String(req.body?.image || '');
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(img) || img.length > MAX_SIG) return err(res, 400, 'Image PNG invalide ou trop lourde');
    db.prepare(`INSERT INTO signatures(user_id,image,updated_at) VALUES (?,?,datetime('now')) ON CONFLICT(user_id) DO UPDATE SET image=excluded.image, updated_at=excluded.updated_at`).run(req.user.id, img);
    audit(req.user, 'signature', 'users', req.user.id);
    res.json({ ok: true });
  });
  api.delete('/signature', (req, res) => { db.prepare('DELETE FROM signatures WHERE user_id=?').run(req.user.id); res.json({ ok: true }); });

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
    db.prepare('INSERT OR REPLACE INTO bulletin_acks(student_id,semester,user_id,ip) VALUES (?,?,?,?)').run(sid, sem, req.user.id, req.ip);
    audit(req.user, 'ack-bulletin', 'students', sid, { semester: sem });
    res.json({ ok: true });
  });

  /* ---- PDF : bulletin ---- */
  api.get('/pdf/bulletin/:studentId', (req, res) => {
    const sid = Number(req.params.studentId), sem = Number(req.query.semester ?? 1);
    if (!studentAllowed(req.user, sid)) return err(res, 403, 'Accès refusé');
    if (![0, 1, 2].includes(sem)) return err(res, 400, 'Semestre invalide');
    const b = bulletin(sid, sem);
    if (!b) return err(res, 404, 'Bulletin indisponible');
    const d = registerDocument('bulletin', sid, b, `Bulletin ${sem === 0 ? 'annuel' : 'semestre ' + sem}`, req.user.id);
    const sc = school();
    stream(res, `bulletin-${b.student.last_name}-${sem}.pdf`, (doc) => {
      header(doc, sc, sem === 0 ? `Bulletin annuel — ${b.year}` : `Bulletin du semestre ${sem} — ${b.year}`);
      doc.fontSize(11).text(`${b.student.last_name} ${b.student.first_name}`, { continued: true }).fontSize(10).fillColor('#444').text(`   Classe ${b.class} · ${b.level} · Massar ${b.student.massar || '—'}`);
      doc.moveDown(0.6);
      const x = [50, 250, 300, 390, 470]; let y = doc.y;
      doc.fontSize(9).fillColor('#000');
      ['Matière', 'Coef.', 'Moyenne /20', 'Moy. classe', 'Enseignant'].forEach((t, i) => doc.text(t, x[i], y, { width: i === 0 ? 190 : 90, lineBreak: false }));
      y += 16; doc.moveTo(50, y - 3).lineTo(545, y - 3).strokeColor('#999').lineWidth(0.5).stroke();
      for (const l of b.lines) {
        doc.text(l.subject, x[0], y, { width: 190, lineBreak: false }); doc.text(String(l.coef), x[1], y, { lineBreak: false });
        doc.text(l.average == null ? '—' : l.average.toFixed(2), x[2], y, { lineBreak: false }); doc.text(l.class_average == null ? '—' : l.class_average.toFixed(2), x[3], y, { lineBreak: false });
        doc.text((l.teacher || '').slice(0, 22), x[4], y, { lineBreak: false }); y += 16;
      }
      doc.moveTo(50, y).lineTo(545, y).stroke(); y += 8;
      doc.fontSize(11).text(`Moyenne générale : ${b.general == null ? '—' : b.general.toFixed(2)} / 20      Rang : ${b.rank ? `${b.rank}/${b.class_size}` : '—'}      Mention : ${b.mention || '—'}`, 50, y);
      y += 20; doc.fontSize(9).fillColor('#444').text(`Classe : moyenne ${b.class_average ?? '—'} · max ${b.class_max ?? '—'} · min ${b.class_min ?? '—'}`, 50, y);
      y += 14; doc.text(`Assiduité : ${b.attendance.absences} absence(s) dont ${b.attendance.justified} justifiée(s) · ${b.attendance.retards} retard(s)`, 50, y);
      if (b.decision) { y += 14; doc.fillColor('#000').text(`Décision : ${b.decision}`, 50, y); }
      doc.y = y + 20; footer(doc, d, 'Le Directeur');
    });
  });

  /* ---- PDF : attestation de scolarité ---- */
  api.get('/pdf/attestation/:studentId', (req, res) => {
    const sid = Number(req.params.studentId);
    if (!studentAllowed(req.user, sid)) return err(res, 403, 'Accès refusé');
    const s = db.prepare(`SELECT s.*, c.name AS class_name, l.name AS level_name, y.label AS year FROM students s LEFT JOIN classes c ON c.id=s.class_id LEFT JOIN levels l ON l.id=c.level_id LEFT JOIN years y ON y.id=c.year_id WHERE s.id=?`).get(sid);
    if (!s) return err(res, 404, 'Élève introuvable');
    if (s.status !== 'inscrit') return err(res, 400, 'Attestation réservée aux élèves inscrits');
    const dir = db.prepare("SELECT first_name || ' ' || last_name AS n FROM staff WHERE position='Directeur' AND active=1 LIMIT 1").get()?.n || 'Le Directeur';
    const d = registerDocument('attestation', sid, { sid, class: s.class_name, year: s.year, status: s.status, day: today() }, 'Attestation de scolarité', req.user.id);
    const sc = school();
    stream(res, `attestation-${s.last_name}.pdf`, (doc) => {
      header(doc, sc, 'ATTESTATION DE SCOLARITÉ');
      doc.fontSize(12).fillColor('#000').text(`Je soussigné(e), ${dir}, Directeur de l'établissement « ${sc.name} », atteste que l'élève :`, { align: 'justify' }).moveDown();
      doc.font('Helvetica-Bold').text(`${s.last_name.toUpperCase()} ${s.first_name}`, { align: 'center' }).font('Helvetica').moveDown();
      doc.text(`Né(e) le ${fdate(s.birth_date)} à ${s.birth_place || '—'}${s.massar ? `, code Massar ${s.massar}` : ''},`, { align: 'justify' });
      doc.text(`est régulièrement inscrit(e) dans notre établissement en classe de ${s.level_name} (${s.class_name}) pour l'année scolaire ${s.year}.`, { align: 'justify' }).moveDown();
      doc.text('La présente attestation est délivrée à l\'intéressé(e) pour servir et valoir ce que de droit.', { align: 'justify' });
      footer(doc, d, dir);
    });
  });

  /* ---- PDF : reçu de paiement ---- */
  api.get('/pdf/recu/:paymentId', (req, res) => {
    if (!can(req.user, 'payments', 'read')) return err(res, 403, 'Accès refusé');
    const p = db.prepare(`SELECT p.*, i.number, i.label, i.student_id, i.amount - i.discount AS due, s.first_name, s.last_name, c.name AS class_name,
      (SELECT COALESCE(SUM(x.amount),0) FROM valid_payments x WHERE x.invoice_id=i.id) AS paid_total FROM payments p JOIN invoices i ON i.id=p.invoice_id JOIN students s ON s.id=i.student_id LEFT JOIN classes c ON c.id=s.class_id WHERE p.id=?`).get(Number(req.params.paymentId));
    if (!p || !studentAllowed(req.user, p.student_id)) return err(res, 404, 'Paiement introuvable');
    if (p.voided_at) return err(res, 400, 'Paiement annulé : aucun reçu ne peut être émis');
    const d = registerDocument('recu', p.student_id, { id: p.id, amount: p.amount, on: p.paid_on, inv: p.number }, `Reçu ${p.number}`, req.user.id);
    stream(res, `recu-${p.number}-${p.id}.pdf`, (doc) => {
      header(doc, school(), `REÇU DE PAIEMENT N° ${p.id}`);
      doc.fontSize(11).fillColor('#000');
      for (const [k, v] of [['Élève', `${p.last_name} ${p.first_name} (${p.class_name || '—'})`], ['Facture', `${p.number} — ${p.label}`], ['Date du paiement', fdate(p.paid_on)],
        ['Mode', p.method], ['Référence', p.reference || '—'], ['Montant reçu', money(p.amount)], ['Total payé sur la facture', money(p.paid_total)], ['Reste à payer', money(Math.max(0, p.due - p.paid_total))]]) {
        doc.font('Helvetica-Bold').text(`${k} : `, { continued: true }).font('Helvetica').text(String(v)).moveDown(0.3);
      }
      footer(doc, d, 'Le Comptable');
    });
  });

  api.get('/documents', (req, res) => {
    if (!can(req.user, 'students', 'write')) return err(res, 403, 'Accès refusé');
    res.json(db.prepare(`SELECT d.*, s.first_name, s.last_name FROM documents d LEFT JOIN students s ON s.id=d.student_id ORDER BY d.id DESC LIMIT 200`).all());
  });
}
