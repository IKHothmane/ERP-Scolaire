import { branding } from './establishment.js';
import { db,tx } from '../db.js';
import { can,audit,visibleStudentIds,verifyPassword } from '../auth.js';
import { err,HttpError,sendErr,today,pageParams } from '../core.js';
import { makeLimiter } from '../ratelimit.js';
import { getSetting,setSetting } from '../settings.js';
import { renderManaged,digest,verificationCode,documentOrigin,frozenBulletin } from './document-pdf.js';
import { bulletinPdf } from './bulletin-pdf.js';
import { bulletin } from '../grades.js';

export const labels={
  attestation:'Attestation de scolarité',inscription:'Certificat d’inscription',radiation:'Certificat de radiation',
  bulletin:'Bulletin scolaire',releve:'Relevé de notes',paiement:'Attestation de paiement',facture:'Facture',recu:'Reçu',
  carte:'Carte scolaire',travail:'Attestation de travail',convocation:'Convocation des parents',avertissement:'Avertissement disciplinaire',
  personnalise:'Document personnalisé',avoir:'Avoir',
};
const ar={
  attestation:'شهادة مدرسية',inscription:'شهادة التسجيل',radiation:'شهادة المغادرة',bulletin:'بيان النقط',releve:'كشف النقط',
  paiement:'شهادة الأداء',facture:'فاتورة',recu:'وصل الأداء',carte:'بطاقة مدرسية',travail:'شهادة العمل',
  convocation:'استدعاء أولياء الأمور',avertissement:'إنذار تأديبي',personnalise:'وثيقة مخصصة',avoir:'إشعار دائن',
};
const nativeKinds=['bulletin','facture','recu','convocation','avertissement'];
const kinds=Object.keys(labels).filter((k)=>k!=='avoir');
const direction=(u)=>['admin','directeur'].includes(u.role);
const manager=(u)=>direction(u)||['secretaire','comptable'].includes(u.role);
const family=(u)=>['parent','eleve'].includes(u.role);
const reader=(u)=>manager(u)||family(u);
const finance=['paiement','facture','recu','avoir'];
const mayType=(u,k)=>u.role==='comptable'&&!finance.includes(k)?false:!finance.includes(k)||can(u,k==='recu'?'payments':'invoices','read');
const all=(sql,...args)=>db.prepare(sql).all(...args);
const one=(sql,...args)=>db.prepare(sql).get(...args);
const run=(sql,...args)=>db.prepare(sql).run(...args);
const fail=(code,msg)=>{throw new HttpError(code,msg);};
const val=(v,max,required=false)=>{
  if(v!=null&&typeof v!=='string')fail(400,'Champ invalide');
  const s=v?.trim()||'';
  if(s.length>max||(required&&!s))fail(400,'Champ obligatoire ou trop long');
  return s;
};
const id=(v)=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<1)fail(400,'Identifiant invalide');return n;};
const roleMaySign=(u)=>manager(u)&&!!one('SELECT 1 FROM document_signers WHERE user_id=?',u.id);
export const signerAllowed=roleMaySign;
const language=(v)=>['fr','ar','bi'].includes(v)?v:fail(400,'Langue invalide');
const school=()=>one('SELECT name,name_ar,address,city,phone,email FROM school WHERE id=1')||{};
const picture=(v,{pngOnly=false}={})=>{
  const text=val(v,220000);
  if(!text)return '';
  const m=/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(text);
  if(!m||(pngOnly&&m[1]!=='png'))fail(400,'Image PNG ou JPG invalide');
  const data=Buffer.from(m[2],'base64');
  if(m[1]==='png'?data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a':data.subarray(0,3).toString('hex')!=='ffd8ff')fail(400,'Image invalide');
  return text;
};
const identity=(x)=>({name:[x.first_name,x.last_name].filter(Boolean).join(' '),name_ar:[x.first_name_ar,x.last_name_ar].filter(Boolean).join(' ')});
const tokens=['eleve','parent','classe','etablissement','date','annee','beneficiaire','fonction'];
const boilerplate={
  attestation:['{{etablissement}} atteste que {{eleve}} est scolarisé(e) en {{classe}} pour l’année {{annee}}.','تشهد {{etablissement}} بأن {{eleve}} يدرس في {{classe}} خلال السنة {{annee}}.'],
  inscription:['{{etablissement}} certifie l’inscription de {{eleve}} en {{classe}} pour l’année {{annee}}.','تشهد {{etablissement}} بتسجيل {{eleve}} في {{classe}} للسنة {{annee}}.'],
  radiation:['{{etablissement}} certifie que {{eleve}} a été radié(e) du registre des élèves.','تشهد {{etablissement}} بأن {{eleve}} شُطب من سجل التلاميذ.'],
  releve:['Relevé de {{eleve}} pour {{annee}}, classe {{classe}}. Les moyennes absentes sont indiquées par un tiret.','كشف نقط {{eleve}} للسنة {{annee}}، قسم {{classe}}. تشير الشرطة إلى معدل غير متوفر.'],
  paiement:['Paiements enregistrés pour {{eleve}}, selon les encaissements valides à la date du document.','الأداءات المسجلة لفائدة {{eleve}} حسب الدفعات المعتمدة في تاريخ الوثيقة.'],
  carte:['{{eleve}} · {{classe}} · {{annee}}','{{eleve}} · {{classe}} · {{annee}}'],
  travail:['{{etablissement}} atteste que {{beneficiaire}} exerce la fonction de {{fonction}}.','تشهد {{etablissement}} بأن {{beneficiaire}} يعمل في وظيفة {{fonction}}.'],
};
const modelDefaults={title_fr:'',title_ar:'',body_fr:'',body_ar:'',language:'fr',logo:'',header:'',footer:'',mentions:'',stamp:true};
const replace=(s,v)=>s.replace(/\{\{\s*([a-z_]+)\s*\}\}/g,(_,name)=>v[name]||'—');
const allowedVariables=(s)=>{for(const match of s.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g))if(!tokens.includes(match[1]))fail(400,'Variable inconnue : '+match[1]);return s;};
function snapshot(u,b,personId){
  const kind=b.kind;
  if(!kinds.includes(kind)||nativeKinds.includes(kind)||!mayType(u,kind))fail(403,'Type indisponible dans ce générateur');
  const year=one('SELECT id,label,start_date,end_date FROM years WHERE id=?',id(b.year_id));
  if(!year)fail(404,'Année scolaire introuvable');
  const template=b.template_id?one('SELECT id,body,kind FROM document_templates WHERE id=? AND archived_at IS NULL',id(b.template_id)):null;
  if((b.template_id&&!template)||(template&&template.kind!==kind)||(kind==='personnalise'&&!template))fail(400,'Sélectionnez un modèle actif pour ce type');
  const model={...modelDefaults,...(template?JSON.parse(template.body):{})};
  const lang=language(b.language||model.language);
  if(kind==='personnalise'&&((lang!=='ar'&&!model.body_fr)||(lang!=='fr'&&!model.body_ar)))fail(400,'Le modèle doit contenir le texte de la langue choisie');
  const staff=kind==='travail'||(kind==='personnalise'&&b.beneficiary_type==='staff');
  if(staff&&!direction(u))fail(403,'Documents du personnel réservés à la direction');
  const person=one(staff?'SELECT * FROM staff WHERE id=?':'SELECT * FROM students WHERE id=?',personId);
  if(!person)fail(404,'Bénéficiaire introuvable');
  if(kind==='travail'&&!person.active)fail(409,'Cette attestation exige un membre du personnel actif');
  const enrollment=staff?null:one(`SELECT e.status,e.date_out,e.class_id,c.name FROM enrollments e JOIN classes c ON c.id=e.class_id
    WHERE e.student_id=? AND e.year_id=?`,personId,year.id);
  if(['attestation','inscription','carte','releve','radiation'].includes(kind)&&!enrollment)fail(409,'Aucune inscription pour cette année');
  if(['attestation','inscription','carte'].includes(kind)&&enrollment.status!=='inscrit')fail(409,'Inscription active requise');
  if(kind==='radiation'&&enrollment.status!=='radie')fail(409,'L’inscription choisie n’est pas radiée');
  const contacts=staff?[]:all(`SELECT p.first_name,p.last_name FROM student_parents r JOIN parents p ON p.id=r.parent_id
    WHERE r.student_id=? ORDER BY p.id`,personId);
  const sc=school(),beneficiary=identity(person),date=today();
  const values={eleve:staff?'':beneficiary.name,parent:contacts.map((p)=>identity(p).name).join(' · '),classe:enrollment?.name,
    etablissement:sc.name,date,annee:year.label,beneficiaire:beneficiary.name,fonction:person.position};
  const arabic={...values,eleve:staff?'':beneficiary.name_ar||beneficiary.name,beneficiaire:beneficiary.name_ar||beneficiary.name,etablissement:sc.name_ar||sc.name};
  const texts={
    fr:{title:replace(model.title_fr||labels[kind],values),body:replace(model.body_fr||boilerplate[kind]?.[0]||'',values)},
    ar:{title:replace(model.title_ar||ar[kind],arabic),body:replace(model.body_ar||boilerplate[kind]?.[1]||'',arabic)},
  };
  let rows=[];
  if(kind==='releve'){
    const sem=Number(b.semester??0);
    if(![0,1,2].includes(sem))fail(400,'Période invalide');
    const report=bulletin(personId,sem,year.id);
    if(!report)fail(404,'Notes indisponibles pour cette période');
    rows=report.lines.map((l)=>[(lang==='ar'&&l.subject_ar)||l.subject,l.average==null?'—':l.average.toFixed(2)+'/20']);
  }
  if(kind==='paiement'){
    if(!year.start_date||!year.end_date)fail(409,'Configurez les dates de l’année scolaire');
    const total=one(`SELECT count(*) n,coalesce(sum(p.amount),0) total FROM valid_payments p JOIN invoices i ON i.id=p.invoice_id
      WHERE i.student_id=? AND i.cancelled=0 AND p.paid_on BETWEEN ? AND ?`,personId,year.start_date,year.end_date);
    if(!total.n)fail(409,'Aucun paiement valide pour cette année');
    rows=[[lang==='ar'?'إجمالي الأداءات':'Total encaissé',total.total.toFixed(2)+' MAD']];
  }
  if(kind==='radiation'&&enrollment.date_out)rows.push([lang==='ar'?'تاريخ المغادرة':'Date de départ',enrollment.date_out]);
  return {kind,language:lang,semester:b.semester??0,student_id:staff?null:personId,staff_id:staff?personId:null,year_id:year.id,
    class_id:enrollment?.class_id??null,class_name:enrollment?.name||null,year:year.label,school:sc,beneficiary,date,
    model:{...model,logo:model.logo||branding().logo,header:replace(model.header||branding().header,values),footer:replace(model.footer||branding().footer,values),mentions:replace(model.mentions,values)},
    template_id:template?.id??null,texts,rows};
}

function create(u,s,workflow,parent=null){
  const code=verificationCode(),data=JSON.stringify(s);
  const n=run(`INSERT INTO documents(code,type,student_id,staff_id,year_id,class_id,issued_on,issued_by,hash,label,signed,workflow,version_of,snapshot,created_at)
    VALUES (?,?,?,?,?,?,?, ?,?,?,0,?,?,?,datetime('now'))`,code,s.kind,s.student_id,s.staff_id,s.year_id,s.class_id,today(),u.id,digest(data),
    s.texts[s.language==='ar'?'ar':'fr'].title,workflow,parent,data);
  const record=Number(n.lastInsertRowid);
  audit(u,parent?'new-version':'create','documents',record,parent?{from:parent}:null);
  return record;
}

export function mayRecord(u,d){
  if(!d||!reader(u)||!mayType(u,d.type))return false;
  if(manager(u))return !d.staff_id||direction(u);
  const scope=visibleStudentIds(u)||[];
  return !!d.shared_at&&d.workflow==='issued'&&scope.includes(d.student_id);
}
const resolve=(u,key)=>{
  const d=one('SELECT * FROM documents WHERE id=?',id(key));
  if(!mayRecord(u,d))fail(404,'Document introuvable');
  return d;
};
function bulletRow(u,key){
  const n=id(String(key).slice(1));
  const d=one(`SELECT p.*,r.student_id,r.year_id,r.class_id,r.semester FROM bulletin_publications p
    JOIN bulletin_records r ON r.id=p.record_id WHERE p.id=?`,n);
  if(!d||!reader(u)||!mayType(u,'bulletin')||(family(u)&&(d.revoked_at||!visibleStudentIds(u).includes(d.student_id))))fail(404,'Bulletin introuvable');
  return d;
}

function dataSet(u,q,limit,offset){
  const scoped=family(u)?JSON.stringify(visibleStudentIds(u)||[]):null;
  const params=[];
  const w=(s,...args)=>{params.push(...args);return s;};
  let source=`WITH registry AS (
    SELECT cast(d.id AS TEXT) key,d.id,d.type,d.label,d.code,d.signed,d.workflow,d.issued_on,d.student_id,d.staff_id,d.class_id,
      d.year_id,d.created_at,d.shared_at,d.issued_by,d.signed_at,d.revoked_at,
      d.pdf_hash,d.source_key,d.snapshot IS NOT NULL managed,d.version_of,d.pdf IS NOT NULL has_file
    FROM documents d WHERE ${scoped?w("d.workflow='issued' AND d.shared_at IS NOT NULL AND d.student_id IN (SELECT value FROM json_each(?))",scoped):
    (!direction(u)?'d.staff_id IS NULL':'1=1')}
    UNION ALL SELECT 'B'||p.id,p.id,'bulletin',NULL,p.code,0,CASE WHEN p.revoked_at IS NULL THEN 'issued' ELSE 'revoked' END,
      date(p.published_at),r.student_id,NULL,r.class_id,r.year_id,p.published_at,p.published_at,NULL,NULL,p.revoked_at,p.pdf_hash,NULL,0,NULL,1
    FROM bulletin_publications p JOIN bulletin_records r ON r.id=p.record_id
    WHERE ${scoped?w('p.revoked_at IS NULL AND r.student_id IN (SELECT value FROM json_each(?))',scoped):'1=1'}
  ), list AS (
    SELECT d.*,u.name issuer,c.name class_name,
      COALESCE(s.last_name||' '||s.first_name,p.last_name||' '||p.first_name) beneficiary
    FROM registry d LEFT JOIN students s ON s.id=d.student_id LEFT JOIN staff p ON p.id=d.staff_id
      LEFT JOIN classes c ON c.id=d.class_id LEFT JOIN users u ON u.id=d.issued_by
    WHERE ${u.role==='comptable'?"d.type IN ('facture','recu','avoir','paiement')":mayType(u,'facture')?'1=1':"d.type NOT IN ('facture','recu','avoir','paiement')"}
  ) `;
  const where=[];
  const add=(sql,...args)=>where.push(w(sql,...args));
  if(q.type)add('type=?',val(q.type,40));
  if(q.class_id)add('class_id=?',id(q.class_id));
  if(q.from)add('issued_on>=?',val(q.from,10));
  if(q.to)add('issued_on<=?',val(q.to,10));
  if(q.status)add('workflow=?',val(q.status,20));
  if(q.q){const s=val(q.q,100);add('(instr(lower(beneficiary),lower(?)) OR instr(lower(code),lower(?)) OR instr(lower(label),lower(?)))',s,s,s);}
  source+=' SELECT * FROM list '+(where.length?' WHERE '+where.join(' AND '):'');
  const counts=one(`SELECT count(*) total,count(*) FILTER(WHERE workflow IN ('issued','archived')) issued,
    count(*) FILTER(WHERE signed=1) signed,count(*) FILTER(WHERE workflow='pending') pending,
    count(*) FILTER(WHERE workflow='revoked') revoked FROM (${source})`,...params);
  const sort=['issued_on','type','beneficiary','issuer','signed','workflow','code'].includes(q.sort)?q.sort:'issued_on';
  const rows=all(source+` ORDER BY ${sort} ${q.dir==='asc'?'ASC':'DESC'},id DESC ${limit?'LIMIT ? OFFSET ?':''}`,...params,...(limit?[limit,offset]:[]));
  return {rows,counts,total:counts.total,size:limit,offset};
}

function selection(b){
  if(b.ids!=null&&!Array.isArray(b.ids))fail(400,'Sélection invalide');
  const group=b.class_id?all(`SELECT student_id id FROM enrollments
    WHERE class_id=? AND year_id=? ORDER BY student_id LIMIT 121`,id(b.class_id),id(b.year_id)).map((r)=>r.id):[];
  if(group.length&&b.beneficiary_type==='staff')fail(400,'Sélectionnez des membres du personnel');
  const ids=[...new Set([...(b.ids||[]).map(id),...group])];
  if(!ids.length||ids.length>120)fail(400,'Sélectionnez de 1 à 120 bénéficiaires');
  return ids;
}
function readSources(u,b){
  const ids=selection(b);
  if(!ids.length||ids.length>120)fail(400,'Sélectionnez des bénéficiaires');
  const sid=JSON.stringify(ids),year=one('SELECT id,start_date,end_date FROM years WHERE id=?',id(b.year_id));
  if(!year)fail(404,'Année introuvable');
  const k=b.kind;
  if(!nativeKinds.includes(k)||!mayType(u,k))fail(403,'Accès refusé');
  if(k==='bulletin')return all(`SELECT p.id,s.last_name||' '||s.first_name name,r.semester
    FROM bulletin_publications p JOIN bulletin_records r ON r.id=p.record_id JOIN students s ON s.id=r.student_id
    WHERE p.revoked_at IS NULL AND r.year_id=? AND r.student_id IN (SELECT value FROM json_each(?)) ORDER BY s.last_name,r.semester`,year.id,sid)
    .map((r)=>({...r,url:'/api/document-center/records/B'+r.id+'/pdf',label:'Bulletin · '+(r.semester||'Annuel')}));
  if(k==='facture'||k==='recu'){
    const name="s.last_name||' '||s.first_name";
    const sql=k==='facture'?`SELECT i.id,i.number label,${name} name FROM invoices i JOIN students s ON s.id=i.student_id
      WHERE i.draft=0 AND i.cancelled=0 AND i.issue_date BETWEEN ? AND ? AND i.student_id IN (SELECT value FROM json_each(?)) ORDER BY i.issue_date DESC`:
      `SELECT min(p.id) id,coalesce(p.receipt_no,cast(p.id AS TEXT)) label,${name} name FROM valid_payments p JOIN invoices i ON i.id=p.invoice_id
      JOIN students s ON s.id=i.student_id WHERE p.paid_on BETWEEN ? AND ? AND i.cancelled=0 AND i.student_id IN (SELECT value FROM json_each(?))
      GROUP BY coalesce(p.receipt_no,cast(p.id AS TEXT)) ORDER BY max(p.paid_on) DESC`;
    return all(sql,year.start_date,year.end_date,sid).map((r)=>({...r,url:'/api/pdf/'+k+'/'+r.id}));
  }
  return all(`SELECT m.id,m.incident_id,m.kind,s.last_name||' '||s.first_name name,i.date label FROM discipline_measures m
    JOIN incidents i ON i.id=m.incident_id JOIN students s ON s.id=m.student_id WHERE m.kind IN (${k==='convocation'?"'convocation'":"'oral','ecrit'"})
    AND m.status IN ('approved','applied','completed') AND i.date BETWEEN ? AND ?
    AND m.student_id IN (SELECT value FROM json_each(?)) ORDER BY i.date DESC`,year.start_date,year.end_date,sid)
    .map((r)=>({...r,url:'/api/discipline/incidents/'+r.incident_id+'/measures/'+r.id+'/pdf?lang='+(b.language==='ar'?'ar':'fr')}));
}

export function registerDocumentCenter(api){
  const signLimit=makeLimiter({max:5,windowMs:600000});
  const route=(method,path,permit,fn)=>api[method]('/document-center'+path,async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    if(!permit(req.user))return err(res,403,'Accès refusé');
    try{await fn(req,res,req.user);}catch(e){if(!res.headersSent)sendErr(res,e);else res.end();}
  });
  const get=(p,f,permit=reader)=>route('get',p,permit,f);
  const post=(p,f,permit=manager)=>route('post',p,permit,f);
  const put=(p,f,permit=manager)=>route('put',p,permit,f);
  get('/options',(req,res,u)=>res.json({ types:kinds.filter((k)=>mayType(u,k)&&(k!=='travail'||direction(u))),native:nativeKinds,
    years:all('SELECT id,label,current FROM years ORDER BY start_date DESC,id DESC'),
    classes:manager(u)?all('SELECT id,name,year_id FROM classes ORDER BY year_id DESC,name'):[],
    sign:roleMaySign(u),manageTemplates:direction(u),canStaff:direction(u) }));
  get('/people',(req,res,u)=>{
    const staff=req.query.type==='staff',q=val(req.query.q,80);
    if(staff&&!direction(u))fail(403,'Accès refusé');
    res.json(all(`SELECT id,first_name,last_name ${staff?'':',massar,class_id'} FROM ${staff?'staff':'students'}
      WHERE instr(lower(first_name||' '||last_name),lower(?)) OR instr(lower(last_name||' '||first_name),lower(?))
      ${staff?'':'OR instr(lower(massar),lower(?))'} ORDER BY last_name,first_name LIMIT 60`,q,q,...(staff?[]:[q])));
  },manager);
  get('/records',(req,res,u)=>{const{limit,offset}=pageParams(req,100,25);res.json(dataSet(u,req.query,limit,offset));});
  get('/export',(req,res,u)=>res.json(dataSet(u,req.query).rows),manager);
  get('/templates',(req,res,u)=>{
    const rows=all(`SELECT id,name,kind,body,archived_at FROM document_templates ${direction(u)?'':'WHERE archived_at IS NULL'} ORDER BY archived_at IS NOT NULL,name`)
      .filter((x)=>mayType(u,x.kind)).map((r)=>({...r,body:JSON.parse(r.body)}));
    res.json(rows);
  },manager);
  const saveTemplate=(req,res,u,n)=>{
    const b=req.body||{};
    const kind=b.kind;
    if(!kinds.includes(kind)||nativeKinds.includes(kind))fail(400,'Type de modèle invalide');
    const data={...modelDefaults,language:language(b.language),stamp:b.stamp!==false,logo:picture(b.logo)};
    for(const field of ['title_fr','title_ar','body_fr','body_ar','header','footer','mentions'])
      data[field]=allowedVariables(val(b[field],field.startsWith('body')?4000:500));
    const name=val(b.name,100,true);
    if(n){
      const r=run('UPDATE document_templates SET name=?,kind=?,body=? WHERE id=? AND archived_at IS NULL',name,kind,JSON.stringify(data),n);
      if(!r.changes)fail(404,'Modèle actif introuvable');
    }else n=Number(run('INSERT INTO document_templates(name,kind,body,created_by) VALUES (?,?,?,?)',name,kind,JSON.stringify(data),u.id).lastInsertRowid);
    audit(u,'template','documents',null,{template:n});res.json({id:n});
  };
  post('/templates',(req,res,u)=>saveTemplate(req,res,u,null),direction);
  put('/templates/:id',(req,res,u)=>saveTemplate(req,res,u,id(req.params.id)),direction);
  post('/templates/:id/archive',(req,res,u)=>{
    const n=id(req.params.id);
    const r=run("UPDATE document_templates SET archived_at=CASE WHEN ? THEN NULL ELSE datetime('now') END WHERE id=?",Number(req.body?.restore===true),n);
    if(!r.changes)fail(404,'Modèle introuvable');
    audit(u,'template-status','documents',null,{template:n});res.json({ok:true});
  },direction);
  post('/sources',(req,res,u)=>res.json(readSources(u,req.body||{})));
  post('/preview',async(req,res,u)=>{
    const b=req.body||{};
    const snap=snapshot(u,b,selection(b)[0]);
    res.type('pdf').send(await renderManaged(snap,{origin:documentOrigin(req)}));
  });
  post('/generate',(req,res,u)=>{
    const b=req.body||{};
    const snaps=selection(b).map((x)=>snapshot(u,b,x));
    const keys=tx(()=>snaps.map((s)=>create(u,s,b.status==='draft'?'draft':'pending')));
    res.status(201).json({ids:keys});
  });
  get('/records/:id',(req,res,u)=>{
    if(/^B\d+$/.test(req.params.id)){
      const b=bulletRow(u,req.params.id),data=JSON.parse(b.payload);
      return res.json({key:req.params.id,type:'bulletin',workflow:b.revoked_at?'revoked':'issued',code:b.code,issued_on:b.published_at,
        beneficiary:data.student.last_name+' '+data.student.first_name,year:data.year,history:[],protected:true,has_pdf:true,pdf_hash:b.pdf_hash});
    }
    const d=resolve(u,req.params.id);
    const snapshot=d.snapshot?JSON.parse(d.snapshot):null;
    const p=d.student_id?one('SELECT first_name,last_name FROM students WHERE id=?',d.student_id):d.staff_id?one('SELECT first_name,last_name FROM staff WHERE id=?',d.staff_id):null;
    const history=manager(u)?all(`SELECT a.action,a.at,a.detail,u.name who FROM audit_log a LEFT JOIN users u ON u.id=a.user_id
      WHERE a.entity='documents' AND a.entity_id=? ORDER BY a.id DESC`,d.id):[];
    const versions=manager(u)?all(`WITH RECURSIVE lineage(id,version_of) AS (
      SELECT id,version_of FROM documents WHERE id=? UNION SELECT d.id,d.version_of FROM documents d JOIN lineage l ON d.id=l.version_of
    ), descendants(id) AS (SELECT id FROM lineage WHERE version_of IS NULL UNION SELECT d.id FROM documents d JOIN descendants x ON d.version_of=x.id)
      SELECT d.id,d.workflow,d.issued_on FROM documents d JOIN descendants x ON x.id=d.id ORDER BY d.id DESC`,d.id):[];
    res.json({key:String(d.id),type:d.type,workflow:d.workflow,label:d.label,code:['issued','revoked','archived'].includes(d.workflow)&&(!d.snapshot||d.pdf)?d.code:null,
      issued_on:d.issued_on,signed:d.signed,signed_at:d.signed_at,signer:d.signed_by?one('SELECT name FROM users WHERE id=?',d.signed_by)?.name:null,
      shared_at:d.shared_at,beneficiary:snapshot?.beneficiary.name||(p?identity(p).name:null),year:snapshot?.year,language:snapshot?.language,history,versions,
      managed:!!snapshot,has_pdf:!!d.pdf,canShare:!!(d.snapshot&&d.student_id&&!d.shared_at),pdf_hash:d.pdf_hash});
  });
  get('/records/:id/pdf',async(req,res,u)=>{
    const key=req.params.id;
    let pdf;
    if(/^B\d+$/.test(key)){
      const b=bulletRow(u,key);
      const report={...JSON.parse(b.payload),code:b.revoked_at?null:b.code,revoked_at:b.revoked_at};
      pdf=b.pdf?Buffer.from(b.pdf):await frozenBulletin(report,documentOrigin(req),()=>bulletinPdf([report],documentOrigin(req)));
    }else{
      const d=resolve(u,key);
      if(d.pdf)pdf=Buffer.from(d.pdf);
      else if(manager(u)&&['draft','pending'].includes(d.workflow)&&d.snapshot)pdf=await renderManaged(JSON.parse(d.snapshot),{origin:documentOrigin(req)});
      else fail(404,'Fichier historique indisponible');
    }
    if(req.query.download)res.attachment('document-'+key+'.pdf');
    res.type('pdf').send(pdf);
  });
  post('/records/:id/submit',(req,res,u)=>{
    const d=resolve(u,req.params.id);
    if(d.workflow!=='draft')fail(409,'Le document n’est pas un brouillon');
    tx(()=>{run("UPDATE documents SET workflow='pending' WHERE id=?",d.id);audit(u,'submit','documents',d.id);});res.json({ok:true});
  });
  post('/records/:id/issue',async(req,res,u)=>{
    const d=resolve(u,req.params.id);
    if(d.workflow!=='pending'||!d.snapshot)fail(409,'Soumettez le document à validation');
    const sign=req.body?.sign===true;
    if(!direction(u)&&(!sign||!roleMaySign(u)))fail(403,'Validation réservée à la direction ou à un signataire autorisé');
    let signature=null,stamp=null;
    if(sign){
      if(!roleMaySign(u))fail(403,'Signature non autorisée');
      if(signLimit.blocked(String(u.id)))fail(429,'Trop de tentatives');
      const password=val(req.body?.password,512,true);
      if(!verifyPassword(password,one('SELECT password_hash FROM users WHERE id=?',u.id).password_hash)){
        signLimit.hit(String(u.id));fail(400,'Mot de passe incorrect');
      }
      signLimit.clear(String(u.id));
      signature=one('SELECT image FROM signatures WHERE user_id=?',u.id)?.image;
      if(!signature)fail(409,'Enregistrez votre signature avant de signer');
    }
    const snap=JSON.parse(d.snapshot),date=today();
    if(sign&&snap.model.stamp)stamp=getSetting('document-stamp','');
    const pdf=await renderManaged(snap,{code:d.code,signature,stamp,signer:u.name,issuedAt:date,origin:documentOrigin(req)});
    tx(()=>{
      if(sign&&!roleMaySign(u))fail(403,'Signature non autorisée');
      const r=run(`UPDATE documents SET workflow='issued',issued_on=?,issued_by=?,pdf=?,pdf_hash=?,signed=?,signed_by=?,
        signed_at=CASE WHEN ? THEN datetime('now') END WHERE id=? AND workflow='pending' AND pdf IS NULL`,
        date,u.id,pdf,digest(pdf),Number(sign),sign?u.id:null,Number(sign),d.id);
      if(!r.changes)fail(409,'Le document a déjà été traité');
      audit(u,sign?'sign-and-issue':'issue','documents',d.id);
    });res.json({ok:true});
  });
  post('/records/:id/version',(req,res,u)=>{
    const d=resolve(u,req.params.id);
    if(!d.snapshot||!['issued','revoked','archived'].includes(d.workflow))fail(409,'Document source protégé ou version indisponible');
    const old=JSON.parse(d.snapshot);
    const fresh=snapshot(u,{...old,kind:old.kind,beneficiary_type:old.staff_id?'staff':'student',
      ...(req.body||{}),year_id:old.year_id},old.student_id||old.staff_id);
    res.status(201).json({id:tx(()=>create(u,fresh,'draft',d.id))});
  });
  post('/records/:id/status',(req,res,u)=>{
    const d=resolve(u,req.params.id),next=req.body?.status;
    if(next!=='revoked'&&next!=='archived')fail(400,'Statut invalide');
    if(next==='revoked'&&!['issued','archived'].includes(d.workflow)||next==='archived'&&!['issued','draft'].includes(d.workflow))fail(409,'Transition indisponible');
    const reason=val(req.body?.reason,400,true);
    tx(()=>{
      run("UPDATE documents SET workflow=?,revoked_at=CASE WHEN ?='revoked' THEN datetime('now') ELSE revoked_at END,revoked_by=CASE WHEN ?='revoked' THEN ? ELSE revoked_by END,revoke_reason=CASE WHEN ?='revoked' THEN ? ELSE revoke_reason END WHERE id=? AND workflow=?",
        next,next,next,u.id,next,reason,d.id,d.workflow);
      audit(u,next,'documents',d.id,{reason});
    });res.json({ok:true});
  },direction);
  post('/records/:id/share',(req,res,u)=>{
    const d=resolve(u,req.params.id);
    if(d.workflow!=='issued'||!d.pdf||!d.student_id||!d.snapshot)fail(409,'Le document doit être émis depuis le centre pour un élève');
    if(d.shared_at)fail(409,'Document déjà communiqué');
    tx(()=>{
      run("UPDATE documents SET shared_at=datetime('now') WHERE id=? AND shared_at IS NULL",d.id);
      audit(u,'share-portal','documents',d.id);
    });res.json({ok:true});
  });
  get('/signers',(req,res,u)=>res.json({ canSign:roleMaySign(u),stamp:direction(u)?getSetting('document-stamp',''):null,
    candidates:direction(u)?all(`SELECT u.id,u.name,u.role,g.user_id IS NOT NULL allowed,s.user_id IS NOT NULL configured
      FROM users u LEFT JOIN document_signers g ON g.user_id=u.id LEFT JOIN signatures s ON s.user_id=u.id
      WHERE u.active=1 AND u.role IN ('admin','directeur','comptable','secretaire') ORDER BY u.name`):[] }),manager);
  put('/signers/:id',(req,res,u)=>{
    const n=id(req.params.id),account=one('SELECT role FROM users WHERE id=? AND active=1',n);
    if(!account||!manager(account))fail(404,'Utilisateur indisponible');
    if(n===u.id&&req.body?.allowed!==true)fail(409,'Votre propre autorisation doit être retirée par une autre personne');
    tx(()=>{
      if(req.body?.allowed===true)run('INSERT OR IGNORE INTO document_signers(user_id) VALUES (?)',n);
      else run('DELETE FROM document_signers WHERE user_id=?',n);
      audit(u,'signer-permission','documents',null,{user_id:n,allowed:req.body?.allowed===true});
    });res.json({ok:true});
  },direction);
  put('/stamp',(req,res,u)=>{
    tx(()=>{setSetting('document-stamp',picture(req.body?.image));audit(u,'stamp','documents',null);});res.json({ok:true});
  },direction);
}
