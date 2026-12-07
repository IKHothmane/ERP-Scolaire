import PDFDocument from 'pdfkit';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { QrCode, Ecc } from '../../public/vendor/qrcodegen.js';
import { frozenBulletin } from './document-pdf.js';

const zipModule = { exports: {} };
runInNewContext(readFileSync(new URL('../../public/vendor/fflate.js', import.meta.url), 'utf8'), {
  module: zipModule, exports: zipModule.exports, Uint8Array, TextEncoder, TextDecoder,
});

const font = (file) => fileURLToPath(new URL('../../public/vendor/' + file, import.meta.url));
const blue = '#183E65';
const border = '#E0E4E9';
const ink = '#17212E';

export function bulletinPdf(records, origin) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 36, autoFirstPage: false, info: { Title: 'Bulletins scolaires' } });
    const chunks = [];
    doc.on('data', (part) => chunks.push(part));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.registerFont('Arabic', font('ibm-plex-sans-arabic-arabic-400-normal.woff2'));
    for (const report of records) draw(doc, report, origin);
    doc.end();
  });
}

export async function bulletinZip(records, origin) {
  const files = {};
  for (const report of records) files[`bulletin-${report.id}.pdf`] = await frozenBulletin(report, origin, () => bulletinPdf([report], origin));
  return Buffer.from(zipModule.exports.zipSync(files, { level: 0 }));
}

function draw(doc, b, origin) {
  const { model, school, student } = b;
  const rtl = model.language === 'ar';
  const lang = (fr, ar) => rtl ? ar : model.language === 'bi' ? fr + '\n' + ar : fr;
  const name = [student.last_name, student.first_name].join(' ');
  const arName = [student.last_name_ar, student.first_name_ar].filter(Boolean).join(' ');
  const label = b.semester ? lang('Bulletin du semestre ' + b.semester, 'بيان النقط للأسدوس ' + b.semester) : lang('Bulletin annuel', 'بيان النقط السنوي');
  const on = (field) => model.fields.includes(field);
  const grade = (n) => n == null ? '—' : n.toFixed(model.decimals);
  const width = 523, left = 36;
  let y;
  const style = (value, size, bold) => doc.font(/[\u0600-\u06ff]/.test(value) ? 'Arabic' : bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size);
  const height = (value, w, size, bold = false) => String(value || '—').split('\n').reduce((n, line) =>
    n + style(line, size, bold).heightOfString(line, { width: w }), 0);
  const text = (value, x, pos, w, { size = 9, bold = false, color = ink, align = rtl ? 'right' : 'left' } = {}) => {
    for (const line of String(value || '—').split('\n')) {
      style(line, size, bold).fillColor(color).text(line, x, pos, { width: w, align });
      pos += height(line, w, size, bold);
    }
    return pos;
  };
  const line = (pos) => doc.moveTo(left, pos).lineTo(left + width, pos).strokeColor(border).lineWidth(0.7).stroke();
  const section = (title, value) => {
    space(height(value, width, 9) + height(title, width, 9, true) + 16);
    y = text(title, left, y, width, { bold: true, color: blue });
    y = text(value, left, y + 2, width) + 8;
  };
  const space = (size) => { if (y + size > 782) page(true); };
  function page(continued) {
    doc.addPage();
    y = 36;
    if (model.logo) {
      try { doc.image(Buffer.from(model.logo.split(',')[1], 'base64'), left, y, { fit: [51, 43] }); } catch { /* logo illisible dans le PDF */ }
    }
    y = text(lang(school.name || 'Établissement', school.name_ar || school.name || 'المؤسسة'), left + 62, y, width - 124,
      { size: 14, bold: true, color: blue, align: 'center' });
    const contacts = [school.address, school.city, school.phone, school.email].filter(Boolean).join(' · ');
    if (contacts) y = text(contacts, left + 56, y + 3, width - 112, { size: 8, align: 'center' });
    y = Math.max(y + 8, 88);
    if (model.header && !continued) y = text(model.header, left, y, width, { size: 9, align: 'center' }) + 6;
    line(y);
    y = text(label, left, y + 9, width, { size: 15, bold: true, color: blue, align: 'center' }) + 4;
    const pupil = rtl ? arName || name : model.language === 'bi' && arName ? name + '\n' + arName : name;
    y = text(pupil, left, y, width, { size: 12, bold: true, align: 'center' });
    y = text([b.year, b.class, b.level, on('massar') && student.massar, on('birth') && student.birth_date].filter(Boolean).join(' · '),
      left, y + 3, width, { align: 'center' }) + 10;
    if (continued && tableInProgress) row(headings, true);
  }
  let cols = [
    [lang('Matière', 'المادة'), 3, (l) => lang(l.subject, l.subject_ar || l.subject)],
    [lang('Coef.', 'المعامل'), 1, (l) => String(l.coef), on('coefficient')],
    [lang('Note /20', 'النقطة /20'), 1.2, (l) => grade(l.average)],
    [lang('Classe /20', 'معدل القسم'), 1.2, (l) => grade(l.class_average), on('class_average')],
    [lang('Enseignant', 'الأستاذ'), 2, (l) => l.teacher, on('teacher')],
    [lang('Appréciation', 'الملاحظة'), 3, (l) => l.comment?.replace(/\s+/g, ' '), on('comments')],
  ].filter((x) => x[3] !== false);
  if (rtl) cols = cols.reverse();
  const headings = cols.map((c) => c[0]);
  const weights = cols.reduce((n, c) => n + c[1], 0);
  const widths = cols.map((c) => width * c[1] / weights);
  let tableInProgress = true;
  function row(values, header = false) {
    const size = header ? 8 : 9;
    const h = Math.max(...values.map((v, i) => height(v, widths[i] - 10, size, header))) + 8;
    if (!header) space(h);
    if (header) doc.rect(left, y, width, h).fill('#F8F9FB');
    values.reduce((x, value, i) => {
      text(value, x + 5, y + 4, widths[i] - 10, { size, bold: header, color: header ? blue : ink });
      return x + widths[i];
    }, left);
    y += h;
    line(y);
  }
  page(false);
  row(headings, true);
  for (const l of b.lines) row(cols.map((c) => c[2](l)));
  tableInProgress = false;
  y += 12;
  section(lang('Moyenne générale', 'المعدل العام'), [grade(b.general) + ' / 20',
    on('rank') && b.rank ? lang('Rang ' + b.rank + '/' + b.class_size, 'الرتبة ' + b.rank + '/' + b.class_size) : '',
    lang(b.mention || '—', b.mention_ar || '—'),
    b.passing == null ? '' : b.passing ? lang('Seuil atteint', 'عتبة النجاح محققة') : lang('Seuil non atteint', 'عتبة النجاح غير محققة')].filter(Boolean).join(' · '));
  if (on('attendance')) section(lang('Assiduité', 'المواظبة'), lang(
    `Absences justifiées : ${b.attendance.justified} · Non justifiées : ${b.attendance.absences - b.attendance.justified} · Retards : ${b.attendance.retards}`,
    `غيابات مبررة: ${b.attendance.justified} · غير مبررة: ${b.attendance.absences - b.attendance.justified} · التأخرات: ${b.attendance.retards}`));
  section(lang('Appréciation générale', 'الملاحظة العامة'), b.appreciation);
  section(lang('Décision du conseil de classe', 'قرار مجلس القسم'), b.decision);
  space(117);
  line(y);
  text(lang('Signature du professeur principal', 'توقيع الأستاذ الرئيسي'), left + 83, y + 8, 200, { size: 8 });
  text(lang('Signature et cachet de la direction', 'توقيع وخاتم الإدارة'), left + 305, y + 8, 213, { size: 8 });
  if (b.code) {
    const qr = QrCode.encodeText(origin + '/verify.html?code=' + b.code, Ecc.MEDIUM);
    const module = 62 / (qr.size + 8);
    doc.rect(left, y + 6, 62, 62).fill('#FFFFFF');
    for (let row = 0; row < qr.size; row++) for (let col = 0; col < qr.size; col++) {
      if (qr.getModule(col, row)) doc.rect(left + (col + 4) * module, y + 6 + (row + 4) * module, module, module);
    }
    doc.fill(ink);
    text(b.code, left, y + 72, width, { size: 7, align: 'left' });
  } else {
    text(b.revoked_at ? lang('Publication révoquée', 'تم إلغاء النشر') : lang('Aperçu de travail', 'معاينة'), left, y + 65, width,
      { size: 8, color: blue, align: 'center' });
  }
  if (model.footer) {
    y += 85;
    space(height(model.footer, width, 8));
    text(model.footer, left, y, width, { size: 8, align: 'center' });
  }
}
