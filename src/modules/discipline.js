import { archiveExternal, documentOrigin, drawVerification } from './document-pdf.js';
import { fileURLToPath } from 'node:url';
import { db, tx } from '../db.js';
import { visibleClassIds, visibleStudentIds, audit } from '../auth.js';
import { HttpError, sendErr, err, today, isDate, pageParams } from '../core.js';
import { sendDisciplineNotice } from './messaging.js';

const kinds = ['comportement','violence','harcelement','degradation','telephone','absence_injustifiee','retard_repete','triche','autre'];
const measures = ['rappel','oral','ecrit','retenue','convocation','mediation','accompagnement','exclusion','conseil'];
const severe = ['exclusion','conseil'];
const workflows = ['open','review','waiting','resolved','archived'];
const status = "COALESCE(i.workflow,CASE i.status WHEN 'traite' THEN 'resolved' ELSE 'open' END)";
const direction = (u) => ['admin','directeur'].includes(u.role);
const manager = (u) => direction(u) || u.role === 'secretaire';
const teacher = (u) => u.role === 'enseignant';
const family = (u) => ['parent','eleve'].includes(u.role);
const internal = (u) => manager(u) || teacher(u);
const allowed = (u) => internal(u) || family(u);
const all = (sql, ...args) => db.prepare(sql).all(...args);
const one = (sql, ...args) => db.prepare(sql).get(...args);
const run = (sql, ...args) => db.prepare(sql).run(...args);
const fail = (code, text) => { throw new HttpError(code,text); };
const idOf = (value) => {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) fail(400,'Identifiant invalide');
  return n;
};
const string = (value,max,required = false) => {
  if (value != null && typeof value !== 'string') fail(400,'Champ invalide');
  const text = value?.trim() || '';
  if (text.length > max || (required && !text)) fail(400,'Champ obligatoire ou trop long');
  return text || null;
};
const day = (s) => {
  if (!isDate(s) || new Date(s + 'T00:00:00Z').toISOString().slice(0,10) !== s) fail(400,'Date invalide');
  return s;
};
const enumOf = (v, choices) => choices.includes(v) ? v : fail(400,'Valeur invalide');
const staffAccount = (id) => id && one(`SELECT id,name,role,ref_id FROM users WHERE id=? AND active=1
  AND role IN ('admin','directeur','secretaire','enseignant')`,idOf(id));
const incident = (id) => one(`SELECT i.*,${status} state,u.name responsible,r.name reporter FROM incidents i
  LEFT JOIN users u ON u.id=i.responsible_id LEFT JOIN users r ON r.id=i.reported_by WHERE i.id=?`,idOf(id));
const live = (i) => { if (i.state === 'archived') fail(409,'Ce dossier est archivé'); };
const record = (u,id,action,detail) => {
  run('INSERT INTO discipline_events(incident_id,actor_id,action,detail) VALUES (?,?,?,?)',id,u.id,action,detail ? JSON.stringify(detail) : null);
  audit(u, action, 'incidents', id);
};
const familyIds = (u) => JSON.stringify(visibleStudentIds(u) || []);
const teaching = (u) => JSON.stringify(visibleClassIds(u) || []);
const hasExposure = (u,id,student = null) => one(`SELECT m.id FROM discipline_measures m WHERE m.incident_id=? AND m.shared_at IS NOT NULL
  AND m.student_id IN (SELECT value FROM json_each(?)) ${student ? 'AND m.student_id=?' : ''} LIMIT 1`,id,familyIds(u),...(student ? [student] : []));
const pupils = (id) => all(`SELECT p.student_id,s.first_name,s.last_name,s.massar,c.name class_name,p.class_id,l.cycle
  FROM discipline_students p JOIN students s ON s.id=p.student_id LEFT JOIN classes c ON c.id=p.class_id
  LEFT JOIN levels l ON l.id=c.level_id WHERE p.incident_id=? ORDER BY s.last_name,s.first_name`,id);
function checkOwner(account, students) {
  if (!account || !teacher(account)) return;
  const allowed = new Set(visibleClassIds(account));
  if (students.some((s)=>!allowed.has(s.class_id))) fail(400,'Le responsable enseignant doit intervenir dans toutes les classes du dossier');
}

function access(u,id) {
  const i = incident(id);
  if (!i || !allowed(u)) fail(404,'Dossier introuvable');
  if (family(u) && !hasExposure(u,i.id)) fail(404,'Dossier introuvable');
  if (teacher(u) && !one(`SELECT 1 FROM discipline_students p WHERE p.incident_id=? GROUP BY p.incident_id
    HAVING sum(CASE WHEN p.class_id IN (SELECT value FROM json_each(?)) THEN 0 ELSE 1 END)=0`,i.id,teaching(u))) fail(404,'Dossier introuvable');
  return i;
}
const editAllowed = (u,i) => manager(u) || (teacher(u) && i.reported_by === u.id && ['open','review','waiting'].includes(i.state));
const followAllowed = (u,i) => manager(u) || (teacher(u) && i.responsible_id === u.id);
function participants(u, ids, when) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 30) fail(400,'Sélectionnez de 1 à 30 élèves');
  const scope = teacher(u) ? new Set(visibleClassIds(u)) : null;
  return [...new Set(ids.map(idOf))].map((id) => {
    const s = one(`SELECT s.id,COALESCE(
      (SELECT e.class_id FROM enrollments e JOIN years y ON y.id=e.year_id WHERE e.student_id=s.id
        AND ? BETWEEN y.start_date AND y.end_date ORDER BY y.start_date DESC LIMIT 1),s.class_id) class_id
      FROM students s WHERE s.id=?`,when,id);
    if (!s || (scope && !scope.has(s.class_id))) fail(403,'Élève hors du périmètre autorisé');
    return s;
  });
}

function fileData(body) {
  const title = string(body?.title,120,true);
  const mime = enumOf(body?.mime,['application/pdf','image/png','image/jpeg']);
  const encoded = string(body?.data,610000,true);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) fail(400,'Justificatif invalide');
  const bytes = Buffer.from(encoded,'base64');
  const head = bytes.subarray(0,8).toString('hex');
  if (bytes.length > 450000 || !head.startsWith({ 'application/pdf':'255044462d','image/png':'89504e470d0a1a0a','image/jpeg':'ffd8ff' }[mime])) fail(400,'Justificatif PDF, JPG ou PNG invalide (450 Ko maximum)');
  return { title,mime,bytes };
}
function storeFile(i,u,f) {
  const id = Number(run('INSERT INTO discipline_files(incident_id,title,mime,content,user_id) VALUES (?,?,?,?,?)',i,f.title,f.mime,f.bytes,u.id).lastInsertRowid);
  record(u,i,'file',{ id });
}

function save(u,body,existing,legacy = false) {
  const when = day(body.date || today());
  const kind = enumOf(body.kind,kinds);
  const severity = enumOf(Number(body.severity ?? 1),[1,2,3,4]);
  const hour = string(body.occurred_at,5);
  if (hour && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hour)) fail(400,'Heure invalide');
  const location = string(body.location,150);
  const factual = string(body.description,4000,!legacy);
  const proposal = string(body.proposal ?? body.sanction,500);
  const witness = string(body.witness,4000);
  const attachment = body.file ? fileData(body.file) : null;
  const students = participants(u,body.student_ids || [body.student_id],when);
  const responsible = body.responsible_id ? staffAccount(body.responsible_id) : null;
  const reporter = manager(u) && body.reported_by ? staffAccount(body.reported_by) : { id:existing?.reported_by || u.id };
  if (!reporter || (body.responsible_id && (!responsible || !manager(u)))) fail(403,'Compte ou affectation non autorisée');
  checkOwner(responsible || (!manager(u) && existing?.responsible_id ? staffAccount(existing.responsible_id) : null),students);
  const attendance = body.attendance_id ? one('SELECT id,student_id,date,kind,justification FROM attendance WHERE id=?',idOf(body.attendance_id)) : null;
  if (body.attendance_id && (!attendance || attendance.date !== when || !students.some((s)=>s.id===attendance.student_id)
    || !(kind==='retard_repete' && attendance.kind==='retard' ||
      kind==='absence_injustifiee' && attendance.kind==='absence' && attendance.justification==='non_justifiee'))) fail(400,'Relevé d’assiduité incompatible');
  return tx(() => {
    const ids = students.map((s)=>s.id);
    const previous = existing ? {
      date:existing.date,kind:existing.kind,severity:existing.severity_level || existing.severity,
      occurred_at:existing.occurred_at,location:existing.location,description:existing.description,
      proposal:existing.proposal,student_ids:pupils(existing.id).map((s)=>s.student_id).sort((a,b)=>a-b),
      reported_by:existing.reported_by,responsible_id:existing.responsible_id,attendance_id:existing.attendance_id,
    } : null;
    const duplicate = one(`SELECT i.id FROM incidents i WHERE i.date=? AND i.kind=? AND i.id<>? AND ${status}<>'archived'
      AND ((? IS NOT NULL AND i.occurred_at=? AND COALESCE(i.location,'')=COALESCE(?,'')) OR
        lower(COALESCE(i.description,''))=lower(COALESCE(?,''))) AND
      EXISTS (SELECT 1 FROM discipline_students p WHERE p.incident_id=i.id AND p.student_id IN (SELECT value FROM json_each(?))) LIMIT 1`,
    when,kind,existing?.id || 0,hour,hour,location,factual,JSON.stringify(ids));
    if (duplicate) fail(409,'Déclaration similaire déjà enregistrée pour cet élève et cette date');
    let id;
    if (existing) {
      id = existing.id;
      const used = all('SELECT DISTINCT student_id FROM discipline_measures WHERE incident_id=?',id);
      if (used.some((m)=>!ids.includes(m.student_id))) fail(409,'Un élève avec une mesure enregistrée doit rester associé au dossier');
      run(`UPDATE incidents SET student_id=?,date=?,kind=?,severity=?,description=?,occurred_at=?,location=?,proposal=?,reported_by=?,responsible_id=?,attendance_id=? WHERE id=?`,
        ids[0],when,kind,Math.min(3,severity),factual,hour,location,proposal,reporter.id,manager(u) ? responsible?.id || null : existing.responsible_id,
        attendance?.id || null,id);
      run('DELETE FROM discipline_students WHERE incident_id=?',id);
    } else {
      id = Number(run(`INSERT INTO incidents(student_id,date,kind,severity,description,workflow,occurred_at,location,proposal,reported_by,responsible_id,attendance_id,created_at)
        VALUES (?,?,?,?,?,'open',?,?,?,?,?,?,datetime('now'))`,ids[0],when,kind,Math.min(severity,3),factual,hour,location,proposal,reporter.id,responsible?.id || null,attendance?.id || null).lastInsertRowid);
    }
    run('UPDATE incidents SET severity_level=? WHERE id=?',severity,id);
    for (const s of students) run(`INSERT INTO discipline_students(incident_id,student_id,class_id) VALUES (?,?,?)
      ON CONFLICT(incident_id,student_id) DO UPDATE SET class_id=excluded.class_id`,id,s.id,s.class_id);
    if (witness) run("INSERT INTO discipline_notes(incident_id,kind,body,user_id) VALUES (?,'witness',?,?)",id,witness,u.id);
    if (attachment) storeFile(id,u,attachment);
    const current = { date:when,kind,severity,occurred_at:hour,location,description:factual,proposal,
      student_ids:[...ids].sort((a,b)=>a-b),reported_by:reporter.id,responsible_id:manager(u)?responsible?.id||null:existing?.responsible_id||null,
      attendance_id:attendance?.id||null };
    const changes = previous ? Object.fromEntries(Object.entries(current).filter(([key,value])=>
      JSON.stringify(value)!==JSON.stringify(previous[key])).map(([key,value])=>[key,[previous[key],value]])) : null;
    record(u,id,existing ? 'edit' : 'declare',changes ? { changes } : null);
    return id;
  });
}

function filtered(u,q) {
  const args = [], w = [];
  const scopedPupils = family(u) ? `p.student_id IN (SELECT value FROM json_each(?))
    AND EXISTS (SELECT 1 FROM discipline_measures m WHERE m.incident_id=p.incident_id AND m.student_id=p.student_id AND m.shared_at IS NOT NULL)` : '1=1';
  if (family(u)) args.push(familyIds(u));
  const cte = `WITH p AS (
    SELECT p.*,s.first_name,s.last_name,s.massar,c.name class_name,l.cycle FROM discipline_students p
      JOIN students s ON s.id=p.student_id LEFT JOIN classes c ON c.id=p.class_id LEFT JOIN levels l ON l.id=c.level_id WHERE ${scopedPupils}
    ), matched AS (
    SELECT i.id FROM incidents i WHERE EXISTS (SELECT 1 FROM p WHERE p.incident_id=i.id)`;
  if (teacher(u)) { w.push("NOT EXISTS (SELECT 1 FROM p WHERE p.incident_id=i.id AND (p.class_id IS NULL OR p.class_id NOT IN (SELECT value FROM json_each(?))))"); args.push(teaching(u)); }
  const add = (sql,v) => { w.push(sql); args.push(v); };
  if (q.student_id) add('EXISTS (SELECT 1 FROM p WHERE incident_id=i.id AND student_id=?)',idOf(q.student_id));
  if (q.class_id) add('EXISTS (SELECT 1 FROM p WHERE incident_id=i.id AND class_id=?)',idOf(q.class_id));
  if (q.from) add('i.date>=?',day(q.from));
  if (q.to) add('i.date<=?',day(q.to));
  if (q.kind && !family(u)) add('i.kind=?',enumOf(q.kind,kinds));
  if (q.severity && !family(u)) add('COALESCE(i.severity_level,i.severity)=?',enumOf(Number(q.severity),[1,2,3,4]));
  if (q.status) add(status + '=?',enumOf(q.status==='ouvert'?'open':q.status==='traite'?'resolved':q.status,workflows));
  if (q.q) {
    const s = string(q.q,120);
    add(`EXISTS (SELECT 1 FROM p WHERE p.incident_id=i.id AND (instr(lower(first_name||' '||last_name),lower(?))
      OR instr(lower(last_name||' '||first_name),lower(?)) OR instr(lower(massar),lower(?))))`,s);
    args.push(s,s);
  }
  return { with:cte + (w.length ? ' AND ' + w.join(' AND ') : '') + ') ', args };
}

function list(u,q,limit,offset) {
  const f = filtered(u,q);
  const familyView = family(u);
  const page = all(f.with + `SELECT i.id,i.date,${status} status,
      (SELECT group_concat(p.last_name||' '||p.first_name,' · ') FROM p WHERE p.incident_id=i.id) student,
      (SELECT group_concat(DISTINCT p.class_name) FROM p WHERE p.incident_id=i.id) class_name,
      ${familyView ? 'NULL' : 'i.kind'} kind,${familyView ? 'NULL' : 'COALESCE(i.severity_level,i.severity)'} severity,
      ${familyView ? 'NULL' : 'u.name'} responsible,
      (SELECT group_concat(DISTINCT m.kind) FROM discipline_measures m WHERE m.incident_id=i.id AND m.status IN ('applied','completed')
        ${familyView ? 'AND m.shared_at IS NOT NULL AND m.student_id IN (SELECT student_id FROM p WHERE p.incident_id=i.id)' : ''}) measures,
      ${familyView ? 'NULL' : 'i.sanction'} legacy_measure,
      ${familyView ? 'NULL' : 'i.reported_by'} reported_by,${familyView ? 'NULL' : 'i.responsible_id'} responsible_id,
      EXISTS(SELECT 1 FROM discipline_measures m WHERE m.incident_id=i.id AND m.kind IN ('oral','ecrit','convocation')
        AND m.status IN ('approved','applied','completed') ${familyView ?
        'AND m.shared_at IS NOT NULL AND m.student_id IN (SELECT student_id FROM p WHERE p.incident_id=i.id)' : ''}) has_document
      FROM matched x JOIN incidents i ON i.id=x.id LEFT JOIN users u ON u.id=i.responsible_id
      ORDER BY ${['date','student','class_name','kind','severity','responsible','status'].includes(q.sort) ? q.sort : 'date'} ${q.dir==='asc'?'ASC':'DESC'},i.id DESC
      ${limit ? 'LIMIT ? OFFSET ?' : ''}`,...f.args,...(limit ? [limit,offset] : []));
  const counts = one(f.with + `SELECT count(*) total,
    count(*) FILTER(WHERE ${status}='open') open,
    count(*) FILTER(WHERE ${status} IN ('review','waiting')) review,
    count(*) FILTER(WHERE ${status}='resolved') resolved,
    count(*) FILTER(WHERE COALESCE(i.severity_level,i.severity)>=3) severe
    FROM matched x JOIN incidents i ON i.id=x.id`,...f.args);
  if (familyView) delete counts.severe;
  return { rows:page.map((r)=>({ ...r, permissions:{ edit:editAllowed(u,{...r,state:r.status}),follow:followAllowed(u,r) } })),
    counts, total:counts.total, size:limit, offset };
}

function detail(u,i) {
  const mine = family(u) ? new Set(visibleStudentIds(u)) : null;
  const students = pupils(i.id).filter((s)=>!mine || mine.has(s.student_id) && hasExposure(u,i.id,s.student_id));
  const records = all(`SELECT m.*,u.name approved_name FROM discipline_measures m LEFT JOIN users u ON u.id=m.approved_by
    WHERE m.incident_id=? ORDER BY m.id DESC`,i.id);
  if (mine) {
    return { id:i.id,date:i.date,state:i.state,students,measures:records.filter((m)=>mine.has(m.student_id) && m.shared_at)
      .map(({ id,student_id,kind,status,starts_on,duration,public_note,approved_at,shared_at })=>({ id,student_id,kind,status,starts_on,duration,public_note,approved_at,shared_at })),
      notes:all('SELECT id,student_id,kind,body,created_at FROM discipline_notes WHERE incident_id=? AND user_id=? ORDER BY id DESC',i.id,u.id),
      permissions:{ observe:i.state!=='archived' } };
  }
  const notes = all(`SELECT n.id,n.student_id,n.kind,n.body,n.created_at,u.name actor FROM discipline_notes n LEFT JOIN users u ON u.id=n.user_id
    WHERE n.incident_id=? AND (? OR n.user_id=? OR (n.confidential=0 AND ?)) ORDER BY n.id DESC`,i.id,Number(direction(u)),u.id,Number(followAllowed(u,i)));
  const files = all(`SELECT id,title,mime,created_at FROM discipline_files WHERE incident_id=? AND (? OR user_id=?) ORDER BY id DESC`,
    i.id,Number(direction(u)),u.id);
  const history = all(`SELECT e.action,e.created_at,u.name actor,${direction(u) ? 'e.detail' : 'NULL detail'} FROM discipline_events e LEFT JOIN users u ON u.id=e.actor_id
    WHERE e.incident_id=? ORDER BY e.id DESC LIMIT 300`,i.id);
  return { ...i,severity:i.severity_level || i.severity,students,measures:records,notes,files,history,
    permissions:{ edit:editAllowed(u,i)&&i.state!=='archived',follow:followAllowed(u,i)&&i.state!=='archived',
      manage:manager(u),approve:direction(u)&&i.state!=='archived',observe:i.state!=='archived' } };
}

function transition(u,i,next,reason,retainUntil) {
  if (!manager(u)) fail(403,'Accès refusé');
  const after = enumOf(next,workflows);
  const options = { open:['review','waiting','resolved'],review:['waiting','resolved'],waiting:['review','resolved'],
    resolved:['open','archived'],archived:['open'] };
  if (!options[i.state].includes(after)) fail(409,'Transition indisponible pour ce dossier');
  if ((after==='archived' || i.state==='archived') && !direction(u)) fail(403,'Réservé à la direction');
  if (after==='resolved' && one("SELECT 1 FROM discipline_measures WHERE incident_id=? AND status IN ('proposed','approved','applied')",i.id)) fail(409,'Terminez ou rejetez les mesures encore actives');
  const retain = after==='archived' && retainUntil ? day(retainUntil) : i.retain_until;
  if (after==='archived' && retainUntil && retain<today()) fail(400,'La date de conservation doit être à venir');
  tx(() => {
    run(`UPDATE incidents SET workflow=?,status=?,resolved_at=CASE WHEN ?='resolved' THEN datetime('now') WHEN ? IN ('open','review','waiting') THEN NULL ELSE resolved_at END,
      archived_at=CASE WHEN ?='archived' THEN datetime('now') ELSE NULL END,retain_until=? WHERE id=?`,
    after,['resolved','archived'].includes(after)?'traite':'ouvert',after,after,after,retain,i.id);
    record(u,i.id,'status',{ before:i.state,after,reason:string(reason,600,after==='open'||after==='archived'),retain_until:retain });
  });
}

function addMeasure(u,i,b) {
  live(i);
  if (!followAllowed(u,i)) fail(403,'Accès refusé');
  if (i.state==='resolved') fail(409,'Rouvrez le dossier pour ajouter une mesure');
  const student = idOf(b.student_id);
  if (!pupils(i.id).some((s)=>s.student_id===student)) fail(400,'Élève hors du dossier');
  const kind = enumOf(b.kind,measures);
  const duration = b.duration == null || b.duration === '' ? null : enumOf(Number(b.duration),Array.from({length:365},(_,n)=>n+1));
  const starts = b.starts_on ? day(b.starts_on) : null;
  const rule = string(b.rule_reference,250,severe.includes(kind));
  if (kind==='exclusion' && (!starts || !duration)) fail(400,'Date et durée de l’exclusion requises');
  if (kind==='convocation' && !starts) fail(400,'Date de convocation requise');
  return tx(() => {
    const id = Number(run(`INSERT INTO discipline_measures(incident_id,student_id,kind,starts_on,duration,rule_reference,notes,public_note,created_by)
      VALUES (?,?,?,?,?,?,?,?,?)`,i.id,student,kind,starts,duration,rule,string(b.notes,3000),string(b.public_note,1200),u.id).lastInsertRowid);
    record(u,i.id,'measure-proposed',{ measure_id:id,kind });
    return id;
  });
}

const titles = { oral:'Avertissement oral',ecrit:'Avertissement écrit',convocation:'Convocation des responsables légaux' };
async function letter(req,res,i,m,rtl) {
  if (!titles[m.kind] || !['approved','applied','completed'].includes(m.status)) fail(409,'Document disponible après validation');
  const student = one('SELECT first_name,last_name,first_name_ar,last_name_ar FROM students WHERE id=?',m.student_id);
  const sc = one('SELECT name,name_ar,address,city,phone,email FROM school WHERE id=1') || {};
  const type=m.kind==='convocation'?'convocation':'avertissement';
  const stored=await archiveExternal({key:'discipline:'+m.id+':'+(rtl?'ar':'fr'),type,student:m.student_id,
    source:{label:titles[m.kind]},origin:documentOrigin(req),user:req.user,build:(pdf,code,origin)=>{
  pdf.registerFont('Arabic',fileURLToPath(new URL('../../public/vendor/ibm-plex-sans-arabic-arabic-400-normal.woff2',import.meta.url)));
  const write=(value,size=11,color='#17212E')=>{
    pdf.font(/[\u0600-\u06ff]/.test(value)?'Arabic':'Helvetica').fontSize(size).fillColor(color)
      .text(value,{align:rtl?'right':'left'}).moveDown(0.5);
  };
  const label=(fr,ar)=>rtl?ar:fr;
  const arTitle={ oral:'إنذار شفهي',ecrit:'إنذار كتابي',convocation:'استدعاء أولياء الأمور' };
  write((rtl&&sc.name_ar)||sc.name||label('Établissement','المؤسسة'),17,'#183E65');
  write([sc.address,sc.city,sc.phone,sc.email].filter(Boolean).join(' · '),9,'#667085');
  pdf.moveDown();
  write(label(titles[m.kind],arTitle[m.kind]),20);
  write(label('Référence','المرجع')+' · D-'+i.id+' / M-'+m.id);
  write(label('Élève','التلميذ')+' · '+((rtl&&[student.first_name_ar,student.last_name_ar].filter(Boolean).join(' '))||student.first_name+' '+student.last_name));
  if(m.starts_on)write(label('Date d’application ou de rendez-vous','تاريخ التطبيق أو الموعد')+' · '+m.starts_on);
  if(m.duration)write(label('Durée (jours)','المدة بالأيام')+' · '+m.duration);
  if(m.public_note)write(m.public_note);
  pdf.moveDown(2);
  write(label('Signature et cachet de la direction','توقيع وخاتم الإدارة'));
    if(pdf.y>686)pdf.addPage();
    drawVerification(pdf,code,origin);
  }});
  if(stored.workflow==='revoked')return err(res,410,'Document révoqué');
  res.type('application/pdf').attachment('discipline-' + m.id + '.pdf').send(Buffer.from(stored.pdf));
}

export function registerDiscipline(api) {
  function endpoint(method,path,permit,fn) {
    api[method](path,async (req,res) => {
      res.set('Cache-Control','private, no-store');
      if (!permit(req.user)) return err(res,403,'Accès refusé');
      try { await fn(req,res,req.user); } catch (e) { if (!res.headersSent) sendErr(res,e); else res.end(); }
    });
  }
  const get = (p,fn,guard=allowed)=>endpoint('get',p,guard,fn);
  const post = (p,fn,guard=internal)=>endpoint('post',p,guard,fn);
  const put = (p,fn,guard=internal)=>endpoint('put',p,guard,fn);
  get('/discipline/options',(req,res,u)=>{
    const cids=teacher(u)?visibleClassIds(u):null;
    const classes=family(u)?[]:all(`SELECT id,name FROM classes ${cids ? 'WHERE id IN (SELECT value FROM json_each(?))' : ''} ORDER BY year_id DESC,name`,
      ...(cids?[JSON.stringify(cids)]:[]));
    res.json({ classes,staff:manager(u)?all("SELECT id,name FROM users WHERE active=1 AND role IN ('admin','directeur','secretaire','enseignant') ORDER BY name"):[],
      today:today() });
  });
  get('/discipline/students',(req,res,u)=>{
    const ids = visibleStudentIds(u);
    const q = string(req.query.q,100) || '';
    res.json(all(`SELECT id,first_name,last_name,massar,class_id FROM students WHERE
      ${ids?'id IN (SELECT value FROM json_each(?)) AND ':''}
      (instr(lower(first_name||' '||last_name),lower(?)) OR instr(lower(last_name||' '||first_name),lower(?)) OR instr(lower(massar),lower(?)))
      ORDER BY last_name,first_name LIMIT 50`,...(ids?[JSON.stringify(ids)]:[]),q,q,q));
  });
  get('/discipline/attendance/:student',(req,res,u)=>{
    const id=idOf(req.params.student);
    if (teacher(u) && !visibleStudentIds(u).includes(id)) fail(403,'Accès refusé');
    res.json(all(`SELECT id,date,kind FROM attendance WHERE student_id=? AND (kind='retard' OR
      (kind='absence' AND COALESCE(justification,'attente')='non_justifiee')) ORDER BY date DESC LIMIT 40`,id));
  },internal);
  get('/discipline/incidents',(req,res,u)=>{
    const { limit,offset }=pageParams(req,100,25); res.json(list(u,req.query,limit,offset));
  });
  get('/discipline/export',(req,res,u)=>res.json(list(u,req.query).rows),internal);
  get('/discipline/stats',(req,res,u)=>{
    const f=filtered(u,req.query);
    const query=(sql)=>all(f.with+sql,...f.args);
    const counts=(expr,join='')=>query(`SELECT ${expr} label,count(DISTINCT i.id) n FROM matched x JOIN incidents i ON i.id=x.id ${join} GROUP BY ${expr} ORDER BY n DESC,label`);
    const months=query("SELECT substr(i.date,1,7) label,count(*) n FROM matched x JOIN incidents i ON i.id=x.id GROUP BY 1 ORDER BY 1");
    const recurrence=query(`SELECT p.last_name||' '||p.first_name label,count(*) n FROM matched x JOIN p ON p.incident_id=x.id
      GROUP BY p.student_id HAVING count(*)>1 ORDER BY n DESC,label LIMIT 30`);
    const applied=query("SELECT m.kind label,count(*) n FROM matched x JOIN discipline_measures m ON m.incident_id=x.id WHERE m.status IN ('applied','completed') GROUP BY 1 ORDER BY 2 DESC");
    const delay=query("SELECT avg(julianday(i.resolved_at)-julianday(i.created_at)) days,count(*) sample FROM matched x JOIN incidents i ON i.id=x.id WHERE i.resolved_at IS NOT NULL AND i.created_at IS NOT NULL")[0];
    res.json({ months,types:counts('i.kind'),severity:counts('COALESCE(i.severity_level,i.severity)'),cycles:counts('p.cycle','JOIN p ON p.incident_id=i.id'),
      classes:counts('p.class_name','JOIN p ON p.incident_id=i.id'),recurrence,applied,delay });
  },internal);
  get('/discipline/measures',(req,res,u)=>{
    const f=filtered(u,req.query);
    const {limit,offset}=pageParams(req,100,25);
    const where=req.query.measure_status?'WHERE m.status=?':'';
    const args=req.query.measure_status?[enumOf(req.query.measure_status,['proposed','approved','applied','completed','rejected'])]:[];
    res.json({ rows:all(f.with+`SELECT m.id,m.incident_id,m.kind,m.status,m.starts_on,m.duration,m.shared_at,s.first_name||' '||s.last_name student
      FROM matched x JOIN discipline_measures m ON m.incident_id=x.id JOIN students s ON s.id=m.student_id ${where} ORDER BY m.id DESC LIMIT ? OFFSET ?`,
      ...f.args,...args,limit,offset),total:one(f.with+`SELECT count(*) n FROM matched x JOIN discipline_measures m ON m.incident_id=x.id ${where}`,...f.args,...args).n,size:limit,offset });
  },internal);
  post('/discipline/incidents',(req,res,u)=>res.status(201).json({id:save(u,req.body||{})}));
  get('/discipline/incidents/:id',(req,res,u)=>res.json(detail(u,access(u,req.params.id))));
  put('/discipline/incidents/:id',(req,res,u)=>{
    const i=access(u,req.params.id); live(i);
    if (!editAllowed(u,i) || i.state==='resolved') fail(403,'Dossier non modifiable');
    res.json({id:save(u,req.body||{},i)});
  });
  post('/discipline/incidents/:id/status',(req,res,u)=>{ transition(u,access(u,req.params.id),req.body?.status,req.body?.reason,req.body?.retain_until);res.json({ok:true}); },manager);
  post('/discipline/incidents/:id/assign',(req,res,u)=>{
    const i=access(u,req.params.id); live(i);
    const next=req.body?.responsible_id?staffAccount(req.body.responsible_id):null;
    if (req.body?.responsible_id&&!next) fail(400,'Responsable introuvable');
    checkOwner(next,pupils(i.id));
    tx(()=>{
      run('UPDATE incidents SET responsible_id=? WHERE id=?',next?.id||null,i.id);
      record(u,i.id,'assign',{ before:i.responsible_id,after:next?.id||null });
    });res.json({ok:true});
  },manager);
  post('/discipline/incidents/:id/notes',(req,res,u)=>{
    const i=access(u,req.params.id); live(i);
    const b=req.body||{};
    const kind=family(u)?(u.role==='parent'?'parent':'student'):enumOf(b.kind,['witness','exchange','student','parent']);
    const student=b.student_id?idOf(b.student_id):null;
    if ((family(u)&&(!student||!hasExposure(u,i.id,student))) || (student&&!pupils(i.id).some((s)=>s.student_id===student))) fail(403,'Élève hors du dossier');
    const body=string(b.body,4000,true);
    tx(()=>{
      run('INSERT INTO discipline_notes(incident_id,student_id,kind,body,confidential,user_id) VALUES (?,?,?,?,?,?)',
        i.id,student,kind,body,kind==='witness'||b.confidential?1:0,u.id);
      record(u,i.id,'note',{ kind,student });
    });res.status(201).json({ok:true});
  },allowed);
  post('/discipline/incidents/:id/files',(req,res,u)=>{
    const i=access(u,req.params.id);live(i);
    tx(()=>storeFile(i.id,u,fileData(req.body)));res.status(201).json({ok:true});
  });
  get('/discipline/incidents/:id/files/:file',(req,res,u)=>{
    const i=access(u,req.params.id);
    const f=one('SELECT mime,content FROM discipline_files WHERE incident_id=? AND id=? AND (? OR user_id=?)',
      i.id,idOf(req.params.file),Number(direction(u)),u.id);
    if (!f) fail(404,'Document introuvable');
    res.set('Content-Security-Policy',"sandbox; default-src 'none'").type(f.mime)
      .attachment('justificatif-' + req.params.file + '.' + ({'application/pdf':'pdf','image/png':'png','image/jpeg':'jpg'}[f.mime])).send(Buffer.from(f.content));
  },internal);
  post('/discipline/incidents/:id/measures',(req,res,u)=>res.status(201).json({id:addMeasure(u,access(u,req.params.id),req.body||{})}));
  post('/discipline/incidents/:id/measures/:measure',(req,res,u)=>{
    const i=access(u,req.params.id);live(i);
    if (!followAllowed(u,i)||i.state==='resolved') fail(403,'Accès refusé');
    const m=one('SELECT * FROM discipline_measures WHERE id=? AND incident_id=?',idOf(req.params.measure),i.id);
    if (!m) fail(404,'Mesure introuvable');
    const b=req.body||{};
    const next=b.status || m.status;
    const valid={proposed:['approved','rejected'],approved:['applied','rejected'],applied:['completed'],completed:[],rejected:[]};
    if (next!==m.status&&!valid[m.status].includes(next)) fail(409,'Transition de mesure impossible');
    if (['approved','rejected'].includes(next)&&next!==m.status&&!direction(u)) fail(403,'Validation réservée à la direction');
    if (next==='rejected' && m.shared_at) fail(409,'Une mesure déjà communiquée doit être conservée et suivie dans le dossier');
    if (next==='applied'&&next!==m.status&&m.starts_on&&m.starts_on>today()) fail(409,'La date d’application n’est pas atteinte');
    const follow=string(b.followup,2000,next==='completed'&&m.status!=='completed');
    tx(()=>{
      run(`UPDATE discipline_measures SET status=?,followup=COALESCE(?,followup),
        approved_by=CASE WHEN ? THEN ? ELSE approved_by END,approved_at=CASE WHEN ? THEN datetime('now') ELSE approved_at END,
        applied_at=CASE WHEN ? THEN datetime('now') ELSE applied_at END,completed_at=CASE WHEN ? THEN datetime('now') ELSE completed_at END WHERE id=?`,
      next,follow,Number(next==='approved'&&next!==m.status),u.id,Number(next==='approved'&&next!==m.status),
      Number(next==='applied'&&next!==m.status),Number(next==='completed'&&next!==m.status),m.id);
      record(u,i.id,'measure-status',{ measure_id:m.id,before:m.status,after:next,followup:follow });
    });res.json({ok:true});
  });
  post('/discipline/incidents/:id/measures/:measure/share',async (req,res,u)=>{
    const i=access(u,req.params.id);
    live(i);
    const m=one('SELECT * FROM discipline_measures WHERE id=? AND incident_id=?',idOf(req.params.measure),i.id);
    if (!m||!['approved','applied','completed'].includes(m.status)) fail(409,'Mesure à valider avant notification');
    if (m.shared_at) fail(409,'Cette mesure a déjà été publiée au portail');
    const channel=req.body?.channel||'portal';
    enumOf(channel,['portal','sms','whatsapp']);
    tx(()=>{
      run("UPDATE discipline_measures SET shared_at=datetime('now') WHERE id=?",m.id);
      run('UPDATE incidents SET parent_notified=1 WHERE id=?',i.id);
      record(u,i.id,'share',{ measure_id:m.id,channel });
    });
    if (channel==='portal') return res.json({ok:true,channel});
    const result=await sendDisciplineNotice(m.student_id,channel,u);
    tx(()=>record(u,i.id,'notification',{ measure_id:m.id,channel,...result }));
    res.json({ok:true,channel,...result});
  },direction);
  get('/discipline/incidents/:id/measures/:measure/pdf',async(req,res,u)=>{
    const i=access(u,req.params.id);
    const m=one('SELECT * FROM discipline_measures WHERE incident_id=? AND id=?',i.id,idOf(req.params.measure));
    if (!m||(family(u)&&(!m.shared_at||!visibleStudentIds(u).includes(m.student_id)))) fail(404,'Document introuvable');
    await letter(req,res,i,m,req.query.lang==='ar');
  });
  get('/incidents',(req,res,u)=>{
    const data=list(u,req.query,500,0);
    res.json(data.rows.map((r)=>({ ...r, ...(family(u)?{}:{ description:incident(r.id).description,sanction:r.legacy_measure }),
      status:['resolved','archived'].includes(r.status)?'traite':'ouvert' })));
  });
  post('/incidents',(req,res,u)=>res.status(201).json({id:save(u,req.body||{},null,true)}));
  put('/incidents/:id',(req,res,u)=>{
    const i=access(u,req.params.id),next=req.body?.status;
    if (next==='traite'&&i.state!=='resolved') transition(u,i,'resolved');
    else if (next==='ouvert'&&i.state==='resolved') transition(u,i,'open','Réouverture');
    else fail(409,'Utilisez le dossier pour enregistrer une mesure ou une notification');
    res.json({ok:true});
  },manager);
  endpoint('delete','/incidents/:id',direction,(req,res,u)=>{
    const i=access(u,req.params.id);
    transition(u,i,'archived',req.body?.reason || 'Archivage');
    res.json({ok:true});
  });
}
