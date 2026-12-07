import PDFDocument from 'pdfkit';
import { randomBytes, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { QrCode, Ecc } from '../../public/vendor/qrcodegen.js';
import { db, tx } from '../db.js';
import { audit } from '../auth.js';

export const digest = (value) => createHash('sha256').update(value).digest('hex');
export const verificationCode = () => randomBytes(16).toString('hex').toUpperCase();
export const documentOrigin = (req) => req.protocol + '://' + req.get('host');

export function pdfBytes(build) {
  return new Promise((resolve,reject)=>{
    const pdf=new PDFDocument({size:'A4',margin:46,info:{Producer:'ERP Scolaire'}});
    const chunks=[];
    pdf.on('data',(c)=>chunks.push(c));
    pdf.on('end',()=>resolve(Buffer.concat(chunks)));
    pdf.on('error',reject);
    build(pdf);
    pdf.end();
  });
}

export function drawVerification(pdf, code, origin) {
  const qr=QrCode.encodeText(origin+'/verify.html?code='+code,Ecc.MEDIUM);
  const x=46,y=pdf.y,side=64,unit=side/(qr.size+8);
  pdf.rect(x,y,side,side).fill('#FFFFFF');
  for(let row=0;row<qr.size;row++)for(let col=0;col<qr.size;col++){
    if(qr.getModule(col,row))pdf.rect(x+(col+4)*unit,y+(row+4)*unit,unit,unit);
  }
  pdf.fill('#17212E').font('Helvetica').fontSize(8).text(code,x+side+10,y+27,{width:390});
  pdf.y=y+side+8;
}

export function archiveExternal({ key,type,student,source,build,origin,user }) {
  return (async()=>{
    let stored=db.prepare('SELECT id,pdf,workflow,code FROM documents WHERE source_key=?').get(key);
    if(stored?.pdf)return stored;
    const code=stored?.code||verificationCode();
    const pdf=await pdfBytes((doc)=>build(doc,code,origin));
    return tx(()=>{
      stored=db.prepare('SELECT id,pdf,workflow,code FROM documents WHERE source_key=?').get(key);
      if(stored?.pdf)return stored;
      const studentRecord=db.prepare('SELECT class_id FROM students WHERE id=?').get(student);
      const classId=studentRecord?.class_id??null;
      const year=classId?db.prepare('SELECT year_id FROM classes WHERE id=?').get(classId)?.year_id:null;
      let id=stored?.id;
      if(id) db.prepare('UPDATE documents SET pdf=?,pdf_hash=? WHERE id=? AND pdf IS NULL').run(pdf,digest(pdf),id);
      else {
        id=Number(db.prepare(`INSERT INTO documents(code,type,student_id,issued_on,issued_by,hash,label,signed,source_key,class_id,year_id,pdf,pdf_hash,created_at)
          VALUES (?,?,?,date('now'),?,?,?,0,?,?,?,?,?,datetime('now'))`)
          .run(code,type,student,user.id,digest(JSON.stringify(source)),source.label,key,classId,year??null,pdf,digest(pdf)).lastInsertRowid);
        audit(user,'issue','documents',id,{source:key});
      }
      return db.prepare('SELECT id,pdf,workflow,code FROM documents WHERE id=?').get(id);
    });
  })();
}

export async function frozenBulletin(report,origin,render) {
  if(!report.code)return render();
  const read=()=>db.prepare('SELECT pdf FROM bulletin_publications WHERE code=? AND revoked_at IS NULL').get(report.code)?.pdf;
  const existing=read();
  if(existing)return Buffer.from(existing);
  const pdf=await render();
  db.prepare('UPDATE bulletin_publications SET pdf=?,pdf_hash=? WHERE code=? AND pdf IS NULL AND revoked_at IS NULL')
    .run(pdf,digest(pdf),report.code);
  return Buffer.from(read()||pdf);
}

const image=(pdf,src,x,y,fit)=>{
  if(!src)return;
  pdf.image(Buffer.from(src.split(',')[1],'base64'),x,y,{fit});
};
export function renderManaged(snapshot,{code=null,signature=null,stamp=null,signer=null,issuedAt=null,origin}={}) {
  return pdfBytes((pdf)=>{
    const {school,model,language,texts,beneficiary,year,class_name,rows}=snapshot;
    const rtl=language==='ar', bilingual=language==='bi';
    const arabicFont=fileURLToPath(new URL('../../public/vendor/ibm-plex-sans-arabic-arabic-400-normal.woff2',import.meta.url));
    pdf.registerFont('Arabic',arabicFont);
    const write=(value,size=11,color='#17212E',align=rtl?'right':'left')=>{
      if(!value)return;
      pdf.font(/[\u0600-\u06ff]/.test(value)?'Arabic':'Helvetica').fontSize(size).fillColor(color).text(value,{align}).moveDown(0.45);
    };
    image(pdf,model.logo,46,46,[55,49]);
    write((rtl&&school.name_ar)||school.name,17,'#183E65','center');
    if(bilingual&&school.name_ar)write(school.name_ar,13,'#183E65','center');
    write([school.address,school.city,school.phone,school.email].filter(Boolean).join(' · '),8,'#667085','center');
    pdf.y=Math.max(pdf.y,103);
    write(model.header,10,'#667085','center');
    const y=pdf.y;
    pdf.moveTo(46,y).lineTo(549,y).strokeColor('#E0E4E9').stroke();
    pdf.moveDown();
    if(!code)write(rtl?'معاينة':'APERÇU · BROUILLON',9,'#667085','center');
    const version=language==='ar'?['ar']:bilingual?['fr','ar']:['fr'];
    for(const lang of version){
      write(texts[lang].title,19,'#183E65',lang==='ar'?'right':'left');
      write((lang==='ar'&&beneficiary.name_ar)||beneficiary.name,12,'#17212E',lang==='ar'?'right':'left');
      write([year,class_name,issuedAt||snapshot.date].filter(Boolean).join(' · '),9,'#667085',lang==='ar'?'right':'left');
      write(texts[lang].body,11,'#17212E',lang==='ar'?'right':'left');
    }
    for(const values of rows)write(values.join(' · '));
    write(model.mentions,9,'#667085');
    if(signature||stamp||code||model.footer){
      if(pdf.y>673)pdf.addPage();
      write(model.footer,9,'#667085');
      if(signature){
        write((rtl?'توقيع رسومي · ':'Signature graphique · ')+signer,8,'#667085');
        image(pdf,signature,46,pdf.y,[146,36]);
        image(pdf,stamp,211,pdf.y,[54,38]);
        pdf.y+=42;
      }
      if(code)drawVerification(pdf,code,origin);
    }
  });
}
