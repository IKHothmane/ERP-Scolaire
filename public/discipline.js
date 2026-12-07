import { exportWorkbook } from './workbook.js';

const types={ comportement:'Comportement',violence:'Violence',harcelement:'Harcèlement',degradation:'Dégradation',telephone:'Téléphone',
  absence_injustifiee:'Absences injustifiées',retard_repete:'Retards répétés',triche:'Triche',autre:'Autre' };
const states={ open:'Ouvert',review:'En traitement',waiting:'En attente',resolved:'Résolu',archived:'Archivé' };
const levels={ 1:'Mineure',2:'Modérée',3:'Grave',4:'Critique' };
const measures={ rappel:'Rappel au règlement',oral:'Avertissement oral',ecrit:'Avertissement écrit',retenue:'Retenue',convocation:'Convocation des parents',
  mediation:'Médiation',accompagnement:'Accompagnement éducatif',exclusion:'Exclusion temporaire',conseil:'Conseil de discipline' };
const measureStates={ proposed:'Proposée',approved:'Validée',applied:'Appliquée',completed:'Terminée',rejected:'Rejetée' };
const noteTypes={ witness:'Témoignage',student:'Observation de l’élève',parent:'Observation du parent',exchange:'Échange' };
const events={ declare:'Déclaration',edit:'Modification',status:'Changement de statut',assign:'Affectation',note:'Observation',
  file:'Justificatif','measure-proposed':'Mesure proposée','measure-status':'Décision',share:'Publication',notification:'Notification' };
const cycle={ prescolaire:'Préscolaire',primaire:'Primaire',college:'Collège',lycee:'Lycée' };
const AR={
  'Incidents':'الحوادث','Déclarer un incident':'الإبلاغ عن حادث','Mesures disciplinaires et suivi':'التدابير التأديبية والمتابعة','Statistiques':'الإحصائيات',
  'Nouvel incident':'حادث جديد','Ouverts':'مفتوحة','En traitement':'قيد المعالجة','Résolus':'تمت تسويتها','Graves':'خطيرة',
  'Ouvert':'مفتوح','En attente':'قيد الانتظار','Résolu':'تمت تسويته','Archivé':'مؤرشف',
  'Comportement':'السلوك','Violence':'العنف','Harcèlement':'التنمر','Dégradation':'الإتلاف','Téléphone':'الهاتف','Absences injustifiées':'غيابات غير مبررة',
  'Retards répétés':'تأخر متكرر','Triche':'الغش','Autre':'أخرى','Mineure':'طفيفة','Modérée':'متوسطة','Grave':'خطيرة','Critique':'حرجة',
  'Responsable du suivi':'مسؤول المتابعة','Responsable':'المسؤول','Déclarant':'المبلّغ','Heure':'الوقت','Lieu':'المكان',
  'Description factuelle':'وصف الوقائع','Mesure proposée':'التدبير المقترح','Témoignage initial':'الشهادة الأولية','Pièce justificative':'وثيقة إثبات',
  'Élèves concernés':'التلاميذ المعنيون','Rechercher un élève':'البحث عن تلميذ','Ajouter à la déclaration':'إضافة إلى التصريح','Dossier incident':'ملف الحادث',
  'Informations':'المعلومات','Témoignages':'الشهادات','Mesures':'التدابير','Documents':'الوثائق','Historique':'السجل',
  'Du':'من','Au':'إلى','Tous':'الكل','Gravité':'الخطورة','Mesure prise':'التدبير المتخذ','Aucun résultat':'لا توجد نتائج','Exporter':'تصدير',
  'Imprimer / PDF':'طباعة / PDF','Consulter':'عرض','Affecter un responsable':'تعيين مسؤول','Ajouter une mesure':'إضافة تدبير',
  'Convoquer les parents':'استدعاء أولياء الأمور','Générer un document':'إنشاء وثيقة','Clôturer':'إغلاق','Rouvrir':'إعادة الفتح','Archiver':'أرشفة',
  'Mettre en traitement':'بدء المعالجة','Mettre en attente':'وضع قيد الانتظار','Motif':'السبب','Enregistré':'تم الحفظ','Déclaration':'تصريح',
  'Conserver au moins jusqu’au':'الاحتفاظ إلى غاية','Détails':'التفاصيل',
  'Rappel au règlement':'تذكير بالنظام الداخلي','Avertissement oral':'إنذار شفهي','Avertissement écrit':'إنذار كتابي','Retenue':'احتجاز مدرسي',
  'Convocation des parents':'استدعاء أولياء الأمور','Médiation':'الوساطة','Accompagnement éducatif':'المواكبة التربوية','Exclusion temporaire':'إقصاء مؤقت',
  'Conseil de discipline':'المجلس التأديبي','Proposée':'مقترحة','Validée':'مصادق عليها','Appliquée':'مطبقة','Terminée':'منتهية','Rejetée':'مرفوضة',
  'Date d’application ou de rendez-vous':'تاريخ التطبيق أو الموعد','Durée (jours)':'المدة بالأيام','Référence du règlement intérieur':'مرجع النظام الداخلي',
  'Notes internes':'ملاحظات داخلية','Information destinée à la famille':'معلومات موجهة للأسرة','Suivi de la mesure':'متابعة التدبير',
  'Valider':'اعتماد','Rejeter':'رفض','Appliquer':'تطبيق','Terminer':'إنهاء','Notifier les parents':'إشعار أولياء الأمور','Portail parent':'بوابة أولياء الأمور',
  'Notification publiée dans le portail':'تم نشر الإشعار في البوابة','Canal de notification':'قناة الإشعار','Témoignage':'شهادة',
  'Observation de l’élève':'ملاحظة التلميذ','Observation du parent':'ملاحظة ولي الأمر','Échange':'تواصل','Ajouter une observation':'إضافة ملاحظة',
  'Confidentiel':'سري','Contenu':'المحتوى','Ajouter un justificatif':'إضافة وثيقة إثبات','Télécharger':'تنزيل','Évolution mensuelle':'التطور الشهري',
  'Par type':'حسب النوع','Par gravité':'حسب الخطورة','Par cycle':'حسب السلك','Par classe':'حسب القسم','Incidents récurrents':'الحوادث المتكررة',
  'Délai moyen de résolution':'متوسط مدة التسوية','Mesures appliquées':'التدابير المطبقة','jours':'أيام','Dossiers mesurables':'حالات قابلة للقياس',
  'Associer un relevé d’assiduité':'ربط سجل المواظبة','Relevé lié':'سجل مرتبط','Sélectionnez un élève':'اختر تلميذاً',
  'Déclarations, décisions et suivi éducatif.':'التصريحات والقرارات والمتابعة التربوية.','Aucune mesure validée ne permet de générer un document.':'لا يوجد تدبير معتمد صالح لإنشاء وثيقة.',
  'Préscolaire':'التعليم الأولي','Primaire':'الابتدائي','Collège':'الإعدادي','Lycée':'الثانوي التأهيلي',
  'Modification':'تعديل','Changement de statut':'تغيير الحالة','Affectation':'تعيين','Observation':'ملاحظة','Justificatif':'وثيقة إثبات',
  'Décision':'قرار','Publication':'نشر','Notification':'إشعار',
};
const colours={ open:'mut',waiting:'warn',review:'warn',resolved:'ok',archived:'mut',proposed:'mut',approved:'ok',applied:'ok',completed:'ok',rejected:'mut' };

export async function renderDiscipline(root,arg,{ h,api,ui,t,lang,user,toast,fdate,pill }) {
  const tr=(s)=>lang()==='ar'?AR[s]||t(s):s;
  const family=['parent','eleve'].includes(user.role);
  const dir=['admin','directeur'].includes(user.role);
  const management=dir||user.role==='secretaire';
  const base='/discipline';
  const fetch=(path,q)=>api(base+path+(q?'?'+new URLSearchParams(q):''));
  const send=(path,body,method='POST')=>api(base+path,{method,body});
  const opts=await fetch('/options');
  if (!root.isConnected) return;
  root.classList.add('discipline-module');
  const filters={ q:'',student_id:'',class_id:'',from:'',to:'',kind:'',severity:'',status:'',sort:'date',dir:'desc',offset:0 };
  const match=/^(student|attendance)-(\d+)(?:-(\d+))?$/.exec(arg||'');
  if(match) filters.student_id=match[2];
  const nav=h('div'),stage=h('div',{class:'discipline-stage'});
  let active=match?.[1]==='attendance'?'declare':'incidents';
  root.append(ui.head(tr('Discipline'),tr('Déclarations, décisions et suivi éducatif.')),nav,stage);
  const definitions=[['incidents','Incidents'],...(!family?[['declare','Déclarer un incident'],['measures','Mesures disciplinaires et suivi'],['stats','Statistiques']]:[])];
  const button=(icon,label,fn,cls)=>ui.button(icon,tr(label),()=>Promise.resolve().then(fn).catch((e)=>toast(e.message,true)),cls);
  const choose=(label,choices,value='')=>{
    const el=h('select',{'aria-label':tr(label)},...choices.map(([k,v])=>h('option',{value:String(k)},tr(v))));
    el.value=String(value??'');return el;
  };
  const field=(label,el)=>h('label',{},tr(label),el);
  const input=(label,attrs={})=>h('input',{'aria-label':tr(label),...attrs});
  const area=(label,value='',rows=3)=>{
    const el=h('textarea',{'aria-label':tr(label),rows,maxlength:4000});el.value=value||'';return el;
  };
  const form=(title,nodes,save,drawer=true)=>ui.form({title:tr(title),nodes,onSave:save,drawer});
  const grid=(...nodes)=>h('div',{class:'discipline-grid'},...nodes);
  const row=(...values)=>h('tr',{},...values.map((value)=>h('td',{},value??'—')));
  const table=(heads,rows)=>rows.length?ui.table(heads.map((c)=>typeof c==='string'?tr(c):c),rows):ui.empty(tr('Aucun résultat'),'','FileText');
  const badge=(value,dict)=>pill(tr(dict[value]||value),colours[value]||'mut');
  const gravity=(v)=>v?pill(tr(levels[v]),v>=3?'bad':v===2?'warn':'mut'):'—';
  const pairs=(arr)=>h('dl',{class:'discipline-pairs'},...arr.map(([key,val])=>h('div',{},h('dt',{},tr(key)),h('dd',{},val||'—'))));
  const name=(s)=>s.last_name+' '+s.first_name;
  const studentName=(d,id)=>{const s=d.students.find((p)=>p.student_id===id);return s?name(s):'—';};
  const fmt=(s)=>s?fdate(String(s).slice(0,10)):'—';
  const timestamp=(s)=>s?fmt(s)+' · '+s.slice(11,16):'—';
  const saved=()=>toast(tr('Enregistré'));
  const link=(label,url)=>h('a',{class:'ui-button',href:url},ui.icon('Download'),tr(label));
  const path=(id)=>'/incidents/'+id;
  const pdf=(id,m)=>'/api'+base+path(id)+'/measures/'+m+'/pdf?lang='+encodeURIComponent(lang());
  function showNav() {
    nav.replaceChildren(ui.tabs(definitions.map(([k,label])=>[k,tr(label)]),active,(k)=>{active=k;draw();}));
  }
  function draw(){
    const slot=h('div',{class:'discipline-stack'});
    stage.replaceChildren(slot);
    Promise.resolve(({ incidents,declare,measuresPage,statsPage }[active==='measures'?'measuresPage':active==='stats'?'statsPage':active])(slot))
      .catch((e)=>{ if(slot.isConnected) slot.replaceChildren(ui.failure(e.message,draw)); });
  }
  async function redraw(reload){
    saved();
    if(reload) await reload();
    draw();
  }
  function schoolFilters(q,go,reduced=false){
    const defs=[
      ['class_id','Classe',[['','Tous'],...opts.classes.map((c)=>[c.id,c.name])]],
      ['kind','Type',[['','Tous'],...Object.entries(types)]],
      ['severity','Gravité',[['','Tous'],...Object.entries(levels)]],
      ['status','Statut',[['','Tous'],...Object.entries(states)]],
    ];
    const fields=(family?defs.slice(-1):reduced?defs.slice(0,1):defs).map(([key,label,choices])=>{
      const el=choose(label,choices,q[key]);
      el.onchange=()=>{q[key]=el.value;go(0);};
      return field(label,el);
    });
    const dates=['from','to'].map((key)=>{
      const label=key==='from'?'Du':'Au',el=input(label,{type:'date',value:q[key]});
      el.onchange=()=>{q[key]=el.value;go(0);};
      return field(label,el);
    });
    return h('div',{class:'st-filters discipline-filters'},...fields,...dates);
  }
  function exporter(title,filename,data){
    const anchor=button('Download','Exporter',()=>ui.menu(anchor,[
      {icon:'FileDown',label:'Excel (.xlsx)',run:async()=>exportWorkbook(await data(),title,lang()==='ar',filename+'.xlsx')},
      {icon:'Printer',label:tr('Imprimer / PDF'),run:async()=>{
        const [head,...rows]=await data();
        ui.printSheet(h('section',{},h('h1',{},title),table(head,rows.map((r)=>row(...r)))));
      }},
    ]));
    anchor.setAttribute('aria-haspopup','menu');return anchor;
  }

  async function incidents(slot) {
    const out=h('div',{},ui.loading());
    const metrics=h('div');
    const search=input('Rechercher',{type:'search',placeholder:tr('Rechercher'),value:filters.q});
    const columns=['Date','Élève','Classe',...(!family?['Type','Gravité','Responsable']:[]),'Mesure prise','Statut'];
    const textValues=(s)=>[fmt(s.date),s.student,s.class_name,...(!family?[tr(types[s.kind]||s.kind),tr(levels[s.severity]),s.responsible]:[]),
      s.measures?.split(',').map((m)=>tr(measures[m]||m)).join(' · ')||s.legacy_measure||'—',tr(states[s.status])];
    const exportData=async()=>[columns.map(tr),...(await fetch('/export',filters)).map(textValues)];
    const clear=filters.student_id?button('X','Tous',()=>{filters.student_id='';go(0);}):null;
    slot.append(metrics,ui.panel(ui.bar(tr('Incidents'),!family&&button('Plus','Nouvel incident',()=>declaration(),'primary'),
      !family&&exporter(tr('Incidents'),'discipline-incidents',exportData)),schoolFilters(filters,go),
      h('div',{class:'st-filters discipline-filters'},ui.search(search),!family&&button('Users','Rechercher un élève',()=>{
        const p=studentPicker();
        form('Rechercher un élève',p.node,async()=>{
          const id=p.value();if(!id)throw new Error(tr('Sélectionnez un élève'));filters.student_id=id;filters.offset=0;
          draw();
        },false);
      }),clear),out));
    let timer,token=0;
    search.oninput=()=>{clearTimeout(timer);++token;filters.q=search.value;timer=setTimeout(()=>go(0),180);};
    async function go(offset=filters.offset){
      const ask=++token;filters.offset=offset;
      out.replaceChildren(ui.loading());
      try{
        const data=await fetch('/incidents',filters);
        if(ask!==token||!slot.isConnected)return;
        if(!family)metrics.replaceChildren(ui.metrics(...[['open','FileText','Ouverts'],['review','Clock3','En traitement'],
          ['resolved','Check','Résolus'],['severe','CircleAlert','Graves']].map(([key,icon,label])=>ui.metric(icon,tr(label),data.counts[key]))));
        const keys=['date','student','class_name',...(!family?['kind','severity','responsible']:[]),null,'status'];
        const heads=columns.map((title,i)=>!keys[i]?title:h('button',{type:'button',class:'discipline-link',
          'aria-pressed':String(filters.sort===keys[i]),onclick:()=>{
            filters.dir=filters.sort===keys[i]&&filters.dir==='asc'?'desc':'asc';filters.sort=keys[i];go(0);
          }},tr(title),filters.sort===keys[i]?(filters.dir==='asc'?' ↑':' ↓'):''));
        out.replaceChildren(table([...heads,''],data.rows.map((s)=>{
          const value=textValues(s);
          value[1]=h('button',{type:'button',class:'discipline-link discipline-name',onclick:()=>dossier(s.id)},s.student);
          if(!family)value[4]=gravity(s.severity);
          value[value.length-1]=badge(s.status,states);
          return row(...value,ui.more(tr('Plus d’actions'),()=>incidentMenu(s)));
        })),ui.pagination({total:data.total,offset:data.offset,size:data.size,go}));
      }catch(e){if(ask===token)out.replaceChildren(ui.failure(e.message,()=>go(offset)));}
    }
    await go();
  }

  function studentPicker(){
    const search=input('Rechercher un élève',{type:'search',placeholder:tr('Rechercher un élève')});
    const selected=choose('Élève',[['','—']]),error=h('small',{class:'muted'});
    const found=new Map();
    let key=0,timer;
    async function load(){
      const token=++key;
      try{
        const rows=await fetch('/students',{q:search.value});
        if(token!==key)return;
        found.clear();
        selected.replaceChildren(h('option',{value:''},'—'),...rows.map((s)=>{
          found.set(String(s.id),s);return h('option',{value:String(s.id)},[name(s),s.massar].filter(Boolean).join(' · '));
        }));
        error.textContent=rows.length?'':tr('Aucun résultat');
      }catch(e){if(token===key)error.textContent=e.message;}
    }
    search.oninput=()=>{clearTimeout(timer);++key;selected.value='';timer=setTimeout(load,160);};
    load();
    return { value:()=>Number(selected.value)||null,get:()=>found.get(selected.value),node:h('div',{class:'discipline-stack'},field('Rechercher un élève',search),field('Élève',selected),error) };
  }

  function declare(slot){
    slot.append(ui.panel(ui.bar(tr('Déclarer un incident'),button('Plus','Nouvel incident',()=>declaration(),'primary'))));
  }
  async function filePayload(file){
    if(!file) return null;
    if(file.size>450000||!['image/png','image/jpeg','application/pdf'].includes(file.type))throw new Error('PDF, JPG, PNG · 450 Ko maximum');
    const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);});
    return {title:file.name,mime:file.type,data:data.split(',')[1]};
  }
  async function declaration(d=null,reload,initial=null){
    const picker=studentPicker();
    const people=new Map((d?.students||[]).map((s)=>[s.student_id,s]));
    if(initial)people.set(initial.id,initial);
    const chosen=h('div',{class:'discipline-selected'});
    const date=input('Date',{type:'date',value:d?.date||initial?.date||opts.today});
    const time=input('Heure',{type:'time',value:d?.occurred_at||''});
    const kind=choose('Type',Object.entries(types),d?.kind||(initial?.kind==='retard'?'retard_repete':initial?.kind?'absence_injustifiee':'comportement'));
    const severity=choose('Gravité',Object.entries(levels),d?.severity||1);
    const place=input('Lieu',{value:d?.location||'',maxlength:150});
    const responsible=choose('Responsable du suivi',[['','—'],...opts.staff.map((s)=>[s.id,s.name])],d?.responsible_id);
    const reporter=choose('Déclarant',opts.staff.map((s)=>[s.id,s.name]),d?.reported_by||user.id);
    const description=area('Description factuelle',d?.description,4);
    const proposal=area('Mesure proposée',d?.proposal,2);
    const witness=area('Témoignage initial','',2);
    const file=input('Pièce justificative',{type:'file',accept:'.pdf,.png,.jpg,.jpeg'});
    const attendance=choose('Associer un relevé d’assiduité',[['','—']]);
    let linked=d?.attendance_id||initial?.attendance_id||null,attendanceTicket=0;
    const linkedField=field('Associer un relevé d’assiduité',attendance);
    attendance.onchange=()=>{linked=Number(attendance.value)||null;};
    async function attendanceChoices(){
      const ticket=++attendanceTicket;
      linkedField.hidden=!['retard_repete','absence_injustifiee'].includes(kind.value)||!people.size;
      if(linkedField.hidden){linked=null;return;}
      const records=await Promise.all([...people.keys()].map(async (id)=>[id,await fetch('/attendance/'+id)]));
      if(ticket!==attendanceTicket)return;
      const expected=kind.value==='retard_repete'?'retard':'absence';
      const matches=records.flatMap(([id,rows])=>rows.filter((r)=>r.kind===expected&&r.date===date.value).map((r)=>[r.id,name(people.get(id))+' · '+fmt(r.date)]));
      attendance.replaceChildren(h('option',{value:''},'—'),...matches.map(([id,label])=>h('option',{value:String(id)},label)));
      attendance.value=String(linked||'');
      linked=Number(attendance.value)||null;
    }
    const refreshAttendance=()=>attendanceChoices().catch((e)=>toast(e.message,true));
    kind.onchange=refreshAttendance;
    date.onchange=refreshAttendance;
    function showPeople(){
      chosen.replaceChildren(...[...people].map(([id,s])=>h('span',{class:'pill mut'},name(s),
        ui.iconButton('X',tr('Retirer'),()=>{people.delete(id);showPeople();}))));
      refreshAttendance();
    }
    showPeople();
    form(d?'Modifier':'Déclarer un incident',[
      h('fieldset',{class:'discipline-fieldset'},h('legend',{},tr('Élèves concernés')),picker.node,
        button('Plus','Ajouter à la déclaration',()=>{
          const s=picker.get();if(!s)throw new Error(tr('Sélectionnez un élève'));
          people.set(s.id,s);showPeople();
        }),chosen),
      grid(field('Date',date),field('Heure',time),field('Lieu',place),field('Type',kind),field('Gravité',severity),
        management?field('Déclarant',reporter):field('Déclarant',input('Déclarant',{value:d?.reporter||user.name,readonly:true})),
        management&&field('Responsable du suivi',responsible)),linkedField,field('Description factuelle',description),field('Mesure proposée',proposal),
      field('Témoignage initial',witness),field('Pièce justificative',file),
    ],async()=>{
      if(!people.size)throw new Error(tr('Sélectionnez un élève'));
      await send(d?path(d.id):'/incidents',{student_ids:[...people.keys()],date:date.value,occurred_at:time.value,location:place.value,
        kind:kind.value,severity:Number(severity.value),reported_by:reporter.value||null,responsible_id:management?responsible.value||null:null,
        description:description.value,proposal:proposal.value,witness:witness.value,attendance_id:linked,file:await filePayload(file.files[0])},d?'PUT':'POST');
      await redraw(reload);
    });
  }

  const withD=(id,fn)=>async()=>fn(await fetch(path(id)));
  function incidentMenu(s,reload){
    const state=s.state||s.status;
    const hasDocument=s.has_document??s.measures?.some((m)=>['oral','ecrit','convocation'].includes(m.kind)&&['approved','applied','completed'].includes(m.status));
    return [
      {icon:'Eye',label:tr('Consulter'),run:()=>dossier(s.id)},
      s.permissions?.edit&&state!=='archived'&&state!=='resolved'&&{icon:'Pencil',label:tr('Modifier'),run:withD(s.id,(d)=>{
        if(!d.permissions.edit)throw new Error(tr('Accès refusé'));return declaration(d,reload);
      })},
      management&&state!=='archived'&&{icon:'Users',label:tr('Affecter un responsable'),run:withD(s.id,(d)=>assign(d,reload))},
      s.permissions?.follow&&['open','review','waiting'].includes(state)&&{icon:'Plus',label:tr('Ajouter une mesure'),run:withD(s.id,(d)=>propose(d,reload))},
      s.permissions?.follow&&['open','review','waiting'].includes(state)&&{icon:'CalendarDays',label:tr('Convoquer les parents'),run:withD(s.id,(d)=>propose(d,reload,'convocation'))},
      hasDocument&&{icon:'FileDown',label:tr('Générer un document'),run:withD(s.id,documents)},
      management&&['open','waiting'].includes(state)&&{icon:'Clock3',label:tr('Mettre en traitement'),run:()=>move(s.id,'review','Mettre en traitement',reload)},
      management&&['open','review'].includes(state)&&{icon:'Clock3',label:tr('Mettre en attente'),run:()=>move(s.id,'waiting','Mettre en attente',reload)},
      management&&['open','review','waiting'].includes(state)&&{icon:'Check',label:tr('Clôturer'),run:()=>move(s.id,'resolved','Clôturer',reload)},
      (management&&state==='resolved'||dir&&state==='archived')&&{icon:'Undo2',label:tr('Rouvrir'),run:()=>move(s.id,'open','Rouvrir',reload)},
      dir&&state==='resolved'&&{icon:'Archive',label:tr('Archiver'),run:()=>move(s.id,'archived','Archiver',reload)},
    ];
  }
  function move(id,state,label,reload){
    const reason=area('Motif');
    const retain=input('Conserver au moins jusqu’au',{type:'date',min:opts.today});
    form(label,[field('Motif',reason),state==='archived'&&field('Conserver au moins jusqu’au',retain)],async()=>{
      await send(path(id)+'/status',{status:state,reason:reason.value,retain_until:retain.value||null});await redraw(reload);
    },false);
  }
  function assign(d,reload){
    const select=choose('Responsable du suivi',[['','—'],...opts.staff.map((s)=>[s.id,s.name])],d.responsible_id);
    form('Affecter un responsable',field('Responsable du suivi',select),async()=>{
      await send(path(d.id)+'/assign',{responsible_id:select.value||null});await redraw(reload);
    },false);
  }
  function propose(d,reload,kindValue='rappel'){
    if(!d.permissions.follow)throw new Error(tr('Accès refusé'));
    const student=choose('Élève',d.students.map((s)=>[s.student_id,name(s)]),d.students[0]?.student_id);
    const kind=choose('Type',Object.entries(measures),kindValue);
    const date=input('Date d’application ou de rendez-vous',{type:'date'});
    const duration=input('Durée (jours)',{type:'number',min:1,max:365});
    const reference=input('Référence du règlement intérieur',{maxlength:250});
    const notes=area('Notes internes','',2),published=area('Information destinée à la famille','',3);
    form(kindValue==='convocation'?'Convoquer les parents':'Ajouter une mesure',[
      grid(field('Élève',student),field('Type',kind),field('Date d’application ou de rendez-vous',date),field('Durée (jours)',duration)),
      field('Référence du règlement intérieur',reference),field('Notes internes',notes),field('Information destinée à la famille',published),
    ],async()=>{
      await send(path(d.id)+'/measures',{student_id:student.value,kind:kind.value,starts_on:date.value||null,duration:duration.value,
        rule_reference:reference.value,notes:notes.value,public_note:published.value});await redraw(reload);
    });
  }
  function documents(d){
    const available=d.measures.filter((m)=>['oral','ecrit','convocation'].includes(m.kind)&&['approved','applied','completed'].includes(m.status));
    if(!available.length)throw new Error(tr('Aucune mesure validée ne permet de générer un document.'));
    form('Documents',h('div',{class:'discipline-stack'},...available.map((m)=>link(tr(measures[m.kind])+' · '+studentName(d,m.student_id),pdf(d.id,m.id)))),null,false);
  }
  function notesForm(d,reload){
    const kind=choose('Type',Object.entries(noteTypes),'witness');
    const student=choose('Élève',[...(!family?[['','—']]:[]),...d.students.map((s)=>[s.student_id,name(s)])],family?d.students[0]?.student_id:'');
    const body=area('Contenu');
    const conf=input('Confidentiel',{type:'checkbox',checked:!family});
    form('Ajouter une observation',[!family&&field('Type',kind),field('Élève',student),field('Contenu',body),
      !family&&h('label',{class:'discipline-check'},conf,tr('Confidentiel'))],async()=>{
      await send(path(d.id)+'/notes',{student_id:student.value||null,kind:kind.value,body:body.value,confidential:conf.checked});await redraw(reload);
    });
  }
  function fileForm(d,reload){
    const chooseFile=input('Pièce justificative',{type:'file',accept:'.pdf,.png,.jpg,.jpeg'});
    form('Ajouter un justificatif',field('Pièce justificative',chooseFile),async()=>{
      const file=await filePayload(chooseFile.files[0]);if(!file)throw new Error(tr('Pièce justificative'));
      await send(path(d.id)+'/files',file);await redraw(reload);
    },false);
  }
  function measureActions(d,m,reload){
    const edit=(label,status)=>()=>{
      const note=area('Suivi de la mesure',m.followup);
      form(label,field('Suivi de la mesure',note),async()=>{
        await send(path(d.id)+'/measures/'+m.id,{status,followup:note.value});await redraw(reload);
      },false);
    };
    return [
      ['oral','ecrit','convocation'].includes(m.kind)&&['approved','applied','completed'].includes(m.status)&&{icon:'FileDown',label:tr('Télécharger'),run:()=>h('a',{href:pdf(d.id,m.id)}).click()},
      d.permissions.approve&&m.status==='proposed'&&{icon:'Check',label:tr('Valider'),run:edit('Valider','approved')},
      d.permissions.approve&&['proposed','approved'].includes(m.status)&&!m.shared_at&&{icon:'X',label:tr('Rejeter'),run:edit('Rejeter','rejected')},
      d.permissions.follow&&m.status==='approved'&&{icon:'Check',label:tr('Appliquer'),run:edit('Appliquer','applied')},
      d.permissions.follow&&m.status==='applied'&&{icon:'Check',label:tr('Terminer'),run:edit('Terminer','completed')},
      d.permissions.follow&&['approved','applied'].includes(m.status)&&{icon:'NotebookPen',label:tr('Suivi de la mesure'),run:edit('Suivi de la mesure',m.status)},
      d.permissions.approve&&!m.shared_at&&['approved','applied','completed'].includes(m.status)&&{icon:'Bell',label:tr('Notifier les parents'),run:()=>{
        const channel=choose('Canal de notification',[['portal','Portail parent'],['sms','SMS'],['whatsapp','WhatsApp']],'portal');
        form('Notifier les parents',field('Canal de notification',channel),async()=>{
          const result=await send(path(d.id)+'/measures/'+m.id+'/share',{channel:channel.value});
          await redraw(reload);
          toast(tr('Notification publiée dans le portail')+(result.channel==='portal'?'': ' · '+(result.sent||0)+' / '+(result.queued||0)+' / '+(result.failed||0)));
        },false);
      }},
    ].filter(Boolean);
  }

  async function dossier(id,initialTab='info'){
    let d,activeTab=initialTab;
    const heading=h('div'),tabs=h('div'),body=h('div',{},ui.loading());
    const close=form('Dossier incident',h('div',{class:'discipline-stack'},heading,tabs,body),null,true);
    const sections=[['info','Informations'],['students','Élèves concernés'],['notes','Témoignages'],['measures','Mesures'],['files','Documents'],...(!family?[['history','Historique']]:[])];
    async function load(){
      try{
        d=await fetch(path(id));
        heading.replaceChildren(ui.bar('#'+d.id,badge(d.state,states),ui.more(tr('Plus d’actions'),()=>incidentMenu(d,load).slice(1))));
        render();
      }catch(e){body.replaceChildren(ui.failure(e.message,load));}
    }
    tabs.append(ui.tabs(sections.map(([k,label])=>[k,tr(label)]),activeTab,(key)=>{activeTab=key;render();}));
    function render(){
      if(!d)return;
      if(activeTab==='info')body.replaceChildren(pairs([['Date',fmt(d.date)],['Statut',badge(d.state,states)],...(!family?[
        ['Type',tr(types[d.kind])],['Gravité',gravity(d.severity)],['Heure',d.occurred_at],['Lieu',d.location],['Déclarant',d.reporter],
        ['Responsable du suivi',d.responsible],['Description factuelle',d.description],['Mesure proposée',d.proposal],
        ['Mesure prise',d.sanction],['Relevé lié',d.attendance_id?h('a',{class:'ui-link',href:'#attendance',onclick:close},'#'+d.attendance_id):null],
        ...(d.retain_until?[['Conserver au moins jusqu’au',fmt(d.retain_until)]]:[]),
      ]:[])]));
      if(activeTab==='students')body.replaceChildren(table(['Élève','Classe','Code Massar'],d.students.map((s)=>{
        const label=name(s);return row(management?h('a',{class:'ui-link',href:'#students/'+encodeURIComponent(s.massar||s.last_name),onclick:close},label):label,s.class_name,s.massar);
      })));
      if(activeTab==='notes')body.replaceChildren(d.permissions.observe&&button('Plus','Ajouter une observation',()=>notesForm(d,load)),
        table(['Date','Type','Élève','Contenu'],d.notes.map((n)=>row(timestamp(n.created_at),tr(noteTypes[n.kind]),studentName(d,n.student_id),h('div',{class:'discipline-text'},n.body)))));
      if(activeTab==='measures')body.replaceChildren(d.permissions.follow&&d.state!=='resolved'&&button('Plus','Ajouter une mesure',()=>propose(d,load)),
        h('div',{class:'discipline-stack'},...(d.measures.length?d.measures.map((m)=>ui.panel(ui.bar(tr(measures[m.kind]),badge(m.status,measureStates),
          measureActions(d,m,load).length?ui.more(tr('Plus d’actions'),()=>measureActions(d,m,load)):null),
          h('div',{class:'st-pad'},pairs([['Élève',studentName(d,m.student_id)],['Date d’application ou de rendez-vous',fmt(m.starts_on)],['Durée (jours)',m.duration],
            ['Information destinée à la famille',m.public_note],...(!family?[['Référence du règlement intérieur',m.rule_reference],['Notes internes',m.notes],['Suivi de la mesure',m.followup]]:[])]))))
          :[ui.empty(tr('Aucun résultat'),'','FileText')])));
      if(activeTab==='files'){
        const letters=d.measures.filter((m)=>['oral','ecrit','convocation'].includes(m.kind)&&['approved','applied','completed'].includes(m.status));
        body.replaceChildren(!family&&d.state!=='archived'&&button('Upload','Ajouter un justificatif',()=>fileForm(d,load)),
          table(['Documents','Date',''],[
            ...letters.map((m)=>row(tr(measures[m.kind])+' · '+studentName(d,m.student_id),fmt(m.approved_at),link('Télécharger',pdf(d.id,m.id)))),
            ...(d.files||[]).map((f)=>row(f.title,fmt(f.created_at),link('Télécharger','/api'+base+path(d.id)+'/files/'+f.id))),
          ]));
      }
      if(activeTab==='history')body.replaceChildren(table(['Date','Actions','Utilisateur',...(dir?['Détails']:[])],d.history.map((event)=>{
        const data=event.detail?JSON.parse(event.detail):{};
        const statusText=(v)=>tr(states[v]||measureStates[v]||(typeof v==='string'?v:''));
        const change=[statusText(data.before),statusText(data.after)].filter(Boolean).join(' → ');
        const fields={ date:'Date',kind:'Type',severity:'Gravité',occurred_at:'Heure',location:'Lieu',description:'Description factuelle',
          proposal:'Mesure proposée',student_ids:'Élèves concernés',reported_by:'Déclarant',responsible_id:'Responsable',attendance_id:'Relevé lié' };
        const value=(key,v)=>key==='kind'?tr(types[v]||'—'):key==='severity'?tr(levels[v]||'—'):Array.isArray(v)?v.join(', '):v??'—';
        return row(timestamp(event.created_at),tr(events[event.action]||event.action),event.actor,...(dir?[
          data.changes&&Object.keys(data.changes).length?h('details',{},h('summary',{},tr('Détails')),
            pairs(Object.entries(data.changes).map(([key,[before,after]])=>[fields[key]||key,value(key,before)+' → '+value(key,after)]))):
            [change,data.reason,data.followup,data.measure_id?'#'+data.measure_id:null].filter(Boolean).join(' · ')||'—',
        ]:[]));
      })));
    }
    await load();
  }

  async function measuresPage(slot){
    const out=h('div',{},ui.loading()),state={offset:0,measure_status:''};
    const select=choose('Statut',[['','Tous'],...Object.entries(measureStates)]);
    select.onchange=()=>{state.measure_status=select.value;load(0);};
    slot.append(ui.panel(ui.bar(tr('Mesures disciplinaires et suivi')),h('div',{class:'st-filters discipline-filters'},field('Statut',select)),out));
    let id=0;
    async function load(offset=0){
      const key=++id;state.offset=offset;
      try{
        const r=await fetch('/measures',state);
        if(key!==id||!out.isConnected)return;
        out.replaceChildren(table(['Élève','Type','Date d’application ou de rendez-vous','Durée (jours)','Statut',''],
          r.rows.map((m)=>row(m.student,tr(measures[m.kind]),fmt(m.starts_on),m.duration,badge(m.status,measureStates),
            button('Eye','Consulter',()=>dossier(m.incident_id,'measures'),'sm')))),ui.pagination({total:r.total,offset:r.offset,size:r.size,go:load}));
      }catch(e){if(key===id)out.replaceChildren(ui.failure(e.message,()=>load(offset)));}
    }
    await load();
  }
  async function statsPage(slot){
    const query={from:'',to:'',class_id:''},result=h('div',{class:'discipline-stack'});
    const groups=[['months','Évolution mensuelle',null],['types','Par type',types],['severity','Par gravité',levels],
      ['cycles','Par cycle',cycle],['classes','Par classe',null],['recurrence','Incidents récurrents',null],['applied','Mesures appliquées',measures]];
    let state,token=0;
    const safeLabels=(label,dict)=>tr(dict?.[label]||label||'—');
    slot.append(ui.panel(ui.bar(tr('Statistiques'),exporter(tr('Statistiques'),'discipline-statistiques',async()=>{
      const data=state||await fetch('/stats',query);
      return [[tr('Statistiques'),tr('Type'),tr('Incidents')],
        ...groups.flatMap(([key,title,dict])=>data[key].map((s)=>[tr(title),safeLabels(s.label,dict),s.n])),
        [tr('Délai moyen de résolution'),tr('jours'),data.delay.days??''],[tr('Dossiers mesurables'),'',data.delay.sample]];
    })),schoolFilters(query,load,true)),result);
    async function load(){
      const key=++token;state=null;
      result.replaceChildren(ui.loading());
      try{
        const data=await fetch('/stats',query);
        if(key!==token||!result.isConnected)return;
        state=data;
        const breakdown=groups.map(([name,title,dict])=>{
          const top=Math.max(1,...data[name].map((r)=>r.n));
          return ui.panel(ui.bar(tr(title)),table(['Type','Incidents'],data[name].map((r)=>row(safeLabels(r.label,dict),
            h('div',{class:'discipline-meter'},h('meter',{min:0,max:top,value:r.n,'aria-label':safeLabels(r.label,dict)}),h('b',{},r.n))))));
        });
        result.replaceChildren(ui.metrics(ui.metric('Clock3',tr('Délai moyen de résolution'),data.delay.days==null?'—':data.delay.days.toFixed(1)+' '+tr('jours'),
          tr('Dossiers mesurables')+' · '+data.delay.sample)),h('div',{class:'discipline-report-grid'},...breakdown));
      }catch(e){if(key===token)result.replaceChildren(ui.failure(e.message,load));}
    }
    await load();
  }

  showNav();
  draw();
  if(match?.[1]==='attendance'&&!family){
    try {
      const pupil=await api('/students/'+match[2]);
      const records=await fetch('/attendance/'+match[2]);
      const attendance=records.find((r)=>String(r.id)===match[3]);
      if(attendance&&root.isConnected) await declaration(null,null,{...pupil,...attendance,id:pupil.id,attendance_id:attendance.id});
    }catch(e){toast(e.message,true);}
  }
}
