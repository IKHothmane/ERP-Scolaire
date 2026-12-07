import { exportWorkbook } from './workbook.js';

const BASE='/document-center';
const TYPES={attestation:'Attestation de scolarité',inscription:'Certificat d’inscription',radiation:'Certificat de radiation',bulletin:'Bulletin scolaire',
  releve:'Relevé de notes',paiement:'Attestation de paiement',facture:'Facture',recu:'Reçu',carte:'Carte scolaire',travail:'Attestation de travail',
  convocation:'Convocation des parents',avertissement:'Avertissement disciplinaire',personnalise:'Document personnalisé',avoir:'Avoir'};
const STATUS={draft:'Brouillon',pending:'En attente de validation',issued:'Émis',revoked:'Révoqué',archived:'Archivé'};
const AR={
  'Documents et signatures':'الوثائق والتوقيعات','Documents émis':'الوثائق الصادرة','Générer un document':'إنشاء وثيقة','Modèles de documents':'نماذج الوثائق',
  'Signatures et cachets':'التوقيعات والأختام','Vérification des documents':'التحقق من الوثائق','Documents générés':'الوثائق المنشأة','Signés':'موقعة',
  'En attente':'قيد الانتظار','Révoqués':'ملغاة','Numéro':'الرقم','Type':'النوع','Bénéficiaire':'المستفيد','Émetteur':'المُصدر','Signature':'التوقيع',
  'Non signé':'غير موقع','Signé':'موقع','Statut':'الحالة','Tous':'الكل','Du':'من','Au':'إلى','Nouveau document':'وثيقة جديدة','Télécharger':'تنزيل',
  'Exporter':'تصدير','Consulter':'عرض','Imprimer':'طباعة','Signer':'توقيع','Valider et émettre':'اعتماد وإصدار','Soumettre à validation':'إرسال للاعتماد',
  'Envoyer au bénéficiaire':'إرسال إلى المستفيد','Copier le lien de vérification':'نسخ رابط التحقق','Générer une nouvelle version':'إنشاء نسخة جديدة',
  'Révoquer':'إلغاء','Consulter l’historique':'عرض السجل','Archiver':'أرشفة','Restaurer':'استعادة','Brouillon':'مسودة','En attente de validation':'قيد الاعتماد',
  'Émis':'صادر','Révoqué':'ملغى','Archivé':'مؤرشف','Modèle':'النموذج','Modèle standard':'النموذج القياسي','Année scolaire':'السنة الدراسية',
  'Langue':'اللغة','Français':'الفرنسية','Arabe':'العربية','Bilingue':'ثنائي اللغة','Créer':'إنشاء','Dupliquer':'نسخ','Prévisualiser':'معاينة',
  'Aperçu avant génération':'معاينة قبل الإنشاء','Enregistrer en brouillon':'حفظ كمسودة','Aucun résultat':'لا توجد نتائج','Ajouter':'إضافة',
  'Effectif de la classe':'تلاميذ القسم','Élève':'تلميذ','Personnel':'الموظفون','Choisissez des bénéficiaires':'حدد المستفيدين',
  'Attestation de scolarité':'شهادة مدرسية','Certificat d’inscription':'شهادة التسجيل','Certificat de radiation':'شهادة المغادرة','Bulletin scolaire':'بيان النقط',
  'Relevé de notes':'كشف النقط','Attestation de paiement':'شهادة الأداء','Facture':'فاتورة','Reçu':'وصل الأداء','Carte scolaire':'بطاقة مدرسية',
  'Attestation de travail':'شهادة العمل','Convocation des parents':'استدعاء أولياء الأمور','Avertissement disciplinaire':'إنذار تأديبي','Document personnalisé':'وثيقة مخصصة','Avoir':'إشعار دائن',
  'Titre français':'العنوان بالفرنسية','Titre arabe':'العنوان بالعربية','Texte français':'النص بالفرنسية','Texte arabe':'النص بالعربية',
  'En-tête':'الترويسة','Pied de page':'التذييل','Logo':'الشعار','Mentions':'البيانات','Cachet':'الخاتم','Apposer le cachet si signé':'وضع الخاتم عند التوقيع',
  'Signer et émettre':'توقيع وإصدار','Signataires autorisés':'الموقعون المخولون','Ma signature':'توقيعي','Importer une signature':'استيراد توقيع',
  'Retirer la signature':'إزالة التوقيع','Effacer':'مسح','Enregistrer la signature':'حفظ التوقيع','Cachet de l’établissement':'خاتم المؤسسة',
  'Enregistrer le cachet':'حفظ الخاتم','Retirer le cachet':'إزالة الخاتم','Autorisé':'مخول','Non autorisé':'غير مخول','Motif':'السبب',
  'Historique':'السجل','Versions':'النسخ','Lien copié':'تم نسخ الرابط','Enregistré':'تم الحفظ','Document disponible dans le portail':'الوثيقة متاحة في البوابة',
  'Vérifier un document':'التحقق من وثيقة','Aucun fichier conservé pour cette version.':'لا يوجد ملف محفوظ لهذه النسخة.',
  'Signature graphique manuscrite. Elle n’a pas la valeur d’une signature électronique qualifiée.':'توقيع خطي رسومي، ولا يعادل توقيعاً إلكترونياً مؤهلاً.',
  'Le PDF contient un numéro et un QR de vérification. Pour contrôler aussi son intégrité, sélectionnez le PDF sur la page publique.':'يتضمن ملف PDF رقماً ورمز تحقق. للتحقق من سلامته أيضاً، حدد الملف في صفحة التحقق العامة.',
};

export async function renderDocumentCenter(root,{h,ui,api,t,lang,user,toast,fdate,pill}){
  const tr=(s)=>lang()==='ar'?AR[s]||t(s):s;
  const family=['parent','eleve'].includes(user.role);
  const direction=['admin','directeur'].includes(user.role);
  const fetch=(p,q)=>api(BASE+p+(q?'?'+new URLSearchParams(q):''));
  const send=(p,body,method='POST')=>api(BASE+p,{method,body});
  let options=await fetch('/options');
  if(!root.isConnected)return;
  root.classList.add('documents-module');
  let active='issued';
  const stage=h('div',{class:'document-stage'}), nav=h('div');
  const tabs=[['issued','Documents émis'],...(!family?[['generate','Générer un document'],['templates','Modèles de documents'],['signatures','Signatures et cachets']]:[]),['verify','Vérification des documents']];
  root.append(ui.head(tr('Documents et signatures')),nav,stage);
  const filter={q:'',type:'',class_id:'',from:'',to:'',status:'',sort:'issued_on',dir:'desc',offset:0};
  const picked=new Map();
  const button=(i,label,fn,cls)=>ui.button(i,tr(label),()=>Promise.resolve().then(fn).catch((e)=>toast(e.message,true)),cls);
  const select=(label,items,value='')=>{
    const node=h('select',{'aria-label':tr(label)},...items.map(([id,label])=>h('option',{value:String(id)},tr(label))));
    node.value=String(value??'');return node;
  };
  const input=(label,attrs={})=>h('input',{'aria-label':tr(label),...attrs});
  const area=(label,value,rows=3)=>{const n=h('textarea',{rows,'aria-label':tr(label)});n.value=value||'';return n;};
  const field=(label,n)=>h('label',{},tr(label),n);
  const grid=(...n)=>h('div',{class:'document-grid'},...n);
  const form=(label,n,fn,drawer=true)=>ui.form({title:tr(label),nodes:n,onSave:fn,drawer});
  const row=(...v)=>h('tr',{},...v.map((s)=>h('td',{},s??'—')));
  const table=(hd,rows)=>rows.length?ui.table(hd.map((x)=>typeof x==='string'?tr(x):x),rows):ui.empty(tr('Aucun résultat'),'','FileText');
  const status=(value)=>pill(tr(STATUS[value]),({issued:'ok',pending:'warn',revoked:'bad'})[value]||'mut');
  const date=(v)=>v?fdate(String(v).slice(0,10)):'—';
  const pdf=(key,download=false)=>'/api'+BASE+'/records/'+key+'/pdf'+(download?'?download=1':'');
  const currentYear=()=>options.years.find((y)=>y.current)?.id||options.years[0]?.id;
  const moneyTypes=()=>options.types.map((k)=>[k,TYPES[k]]);
  const todaySaved=()=>toast(tr('Enregistré'));
  const navDraw=()=>nav.replaceChildren(ui.tabs(tabs.map(([k,l])=>[k,tr(l)]),active,(key)=>{active=key;draw();}));
  const draw=()=>{
    const slot=h('div',{class:'document-stack'});stage.replaceChildren(slot);
    Promise.resolve(({issued,generate,templates,signatures,verify})[active](slot))
      .catch((e)=>{if(slot.isConnected)slot.replaceChildren(ui.failure(e.message,draw));});
  };
  function renderTab(key){ active=key;navDraw();draw(); }
  const viewPdf=(url)=>window.open(url,'_blank','noopener');
  async function blob(url,init){
    const r=await window.fetch(url,init);
    if(!r.ok)throw new Error((await r.json().catch(()=>null))?.error||'Erreur '+r.status);
    return r.blob();
  }
  async function preview(body){
    const tab=window.open('about:blank','_blank');
    try{
      const file=await blob('/api'+BASE+'/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const href=URL.createObjectURL(file);
      if(tab){tab.opener=null;tab.location.href=href;}
      else h('a',{href,download:'apercu.pdf'}).click();
      setTimeout(()=>URL.revokeObjectURL(href),120000);
    }catch(e){tab?.close();throw e;}
  }
  const download=async()=>{
    const eligible=[...picked.values()].filter((r)=>r.pdf_hash||r.type==='bulletin'||r.has_file);
    if(!eligible.length)throw new Error(tr('Aucun fichier conservé pour cette version.'));
    if(eligible.length===1){h('a',{href:pdf(eligible[0].key,true)}).click();return;}
    const archive={};
    for(const r of eligible)archive['document-'+r.key+'.pdf']=new Uint8Array(await (await blob(pdf(r.key))).arrayBuffer());
    ui.download('documents.zip',window.fflate.zipSync(archive,{level:0}),'application/zip');
  };

  async function issued(slot){
    const output=h('div',{},ui.loading()),actions=h('div',{class:'st-actions'}),metrics=h('div');
    const search=input('Rechercher',{type:'search',placeholder:tr('Rechercher'),value:filter.q});
    const controls=[
      ['type','Type',select('Type',[['','Tous'],...moneyTypes(),['avoir','Avoir']],filter.type)],
      ...(!family?[['class_id','Classe',select('Classe',[['','Tous'],...options.classes.map((c)=>[c.id,c.name])],filter.class_id)]]:[]),
      ['status','Statut',select('Statut',[['','Tous'],...Object.entries(STATUS)],filter.status)],
      ['from','Du',input('Du',{type:'date',value:filter.from})],['to','Au',input('Au',{type:'date',value:filter.to})],
    ];
    const keys=[['code','Numéro'],['type','Type'],['beneficiary','Bénéficiaire'],['issued_on','Date'],['issuer','Émetteur'],['signed','Signature'],['workflow','Statut']];
    const exportButton=button('Download','Exporter',async()=>{
      const list=await fetch('/export',filter);
      exportWorkbook([keys.map(([,l])=>tr(l)),...list.map((r)=>[
        ['issued','revoked','archived'].includes(r.workflow)?r.code:'',tr(TYPES[r.type]||r.type),r.beneficiary,date(r.issued_on),r.issuer,
        tr(r.signed?'Signé':'Non signé'),tr(STATUS[r.workflow]),
      ])],tr('Documents émis'),lang()==='ar','documents.xlsx');
    });
    const emitPicked=async()=>{
      const pending=[...picked.values()].filter((r)=>r.workflow==='pending'&&r.managed);
      if(!pending.length||!await ui.ask(tr('Valider et émettre'),{title:tr('Valider et émettre')}))return;
      let done=0,firstError;
      for(const r of pending){
        try{await send('/records/'+r.key+'/issue',{});picked.delete(r.key);done++;}
        catch(e){firstError??=e.message;}
      }
      toast(done+' / '+pending.length+(firstError?' · '+firstError:''),!!firstError);
      await load();
    };
    const refreshButtons=()=>{
      actions.replaceChildren(...[!family&&button('Plus','Nouveau document',()=>wizard(),'primary'),
        [...picked.values()].some((r)=>r.has_file||r.type==='bulletin')&&button('Download','Télécharger',download),
        direction&&[...picked.values()].some((r)=>r.workflow==='pending'&&r.managed)&&button('Check','Valider et émettre',emitPicked),
        !family&&exportButton].filter(Boolean));
    };
    refreshButtons();
    slot.append(metrics,ui.panel(ui.bar(tr('Documents émis'),actions),
      h('div',{class:'st-filters document-filters'},ui.search(search),...controls.map(([,l,e])=>field(l,e))),output));
    let serial=0,timer;
    controls.forEach(([k,,node])=>{node.onchange=()=>{filter[k]=node.value;picked.clear();load(0);};});
    search.oninput=()=>{clearTimeout(timer);++serial;filter.q=search.value;picked.clear();timer=setTimeout(()=>load(0),160);};
    async function load(offset=filter.offset){
      const stamp=++serial;filter.offset=offset;output.replaceChildren(ui.loading());
      try{
        const data=await fetch('/records',filter);
        if(stamp!==serial||!slot.isConnected)return;
        metrics.replaceChildren(ui.metrics(...[['total','FileText','Documents générés'],['signed','Check','Signés'],['pending','Clock3','En attente'],['revoked','X','Révoqués']]
          .map(([key,icon,l])=>ui.metric(icon,tr(l),data.counts[key]))));
        const eligible=(r)=>!!(r.has_file||r.pdf_hash||r.type==='bulletin');
        const selectable=data.rows.filter((r)=>eligible(r)||(direction&&r.managed&&r.workflow==='pending'));
        const checkAll=input('Sélectionner la page',{type:'checkbox',disabled:!selectable.length,checked:selectable.length>0&&selectable.every((r)=>picked.has(r.key))});
        const drawCheck=()=>{checkAll.checked=selectable.length>0&&selectable.every((r)=>picked.has(r.key));checkAll.indeterminate=!checkAll.checked&&selectable.some((r)=>picked.has(r.key));};
        checkAll.onchange=()=>{for(const r of selectable)checkAll.checked?picked.set(r.key,r):picked.delete(r.key);load(offset);};
        drawCheck();
        const heads=keys.map(([k,l])=>h('button',{class:'document-link',type:'button','aria-pressed':String(filter.sort===k),onclick:()=>{
          filter.dir=filter.sort===k&&filter.dir==='asc'?'desc':'asc';filter.sort=k;load(0);
        }},tr(l),filter.sort===k?(filter.dir==='asc'?' ↑':' ↓'):''));
        output.replaceChildren(table([checkAll,...heads,''],data.rows.map((r)=>{
          const choice=input('Sélectionner',{type:'checkbox',disabled:!selectable.includes(r),checked:picked.has(r.key)});
          choice.onchange=()=>{choice.checked?picked.set(r.key,r):picked.delete(r.key);drawCheck();refreshButtons();};
          return row(choice,h('button',{type:'button',class:'document-link document-number',onclick:()=>detail(r.key)},
            ['issued','revoked','archived'].includes(r.workflow)?r.code:'#'+r.key),tr(TYPES[r.type]||r.type),r.beneficiary,
            date(r.issued_on),r.issuer,pill(tr(r.signed?'Signé':'Non signé'),r.signed?'ok':'mut'),status(r.workflow),
            ui.more(tr('Plus d’actions'),[
              {icon:'Eye',label:tr('Consulter'),run:()=>detail(r.key)},
              eligible(r)&&{icon:'Download',label:tr('Télécharger'),run:()=>h('a',{href:pdf(r.key,true)}).click()},
              eligible(r)&&{icon:'Printer',label:tr('Imprimer'),run:()=>viewPdf(pdf(r.key))},
              !family&&r.workflow==='pending'&&options.sign&&{icon:'Pencil',label:tr('Signer'),run:()=>detail(r.key,false,'sign')},
              !family&&r.workflow==='issued'&&r.managed&&r.student_id&&!r.shared_at&&{icon:'Mail',label:tr('Envoyer au bénéficiaire'),run:()=>detail(r.key,false,'share')},
              ['issued','revoked','archived'].includes(r.workflow)&&eligible(r)&&{icon:'Copy',label:tr('Copier le lien de vérification'),run:()=>detail(r.key,false,'copy')},
              !family&&r.managed&&['issued','revoked','archived'].includes(r.workflow)&&{icon:'Plus',label:tr('Générer une nouvelle version'),run:()=>detail(r.key,false,'version')},
              direction&&r.type!=='bulletin'&&['issued','archived'].includes(r.workflow)&&{icon:'X',label:tr('Révoquer'),run:()=>detail(r.key,false,'revoke')},
              {icon:'Clock3',label:tr('Consulter l’historique'),run:()=>detail(r.key,true)},
            ]));
        })),ui.pagination({total:data.total,offset:data.offset,size:data.size,go:load}));
        refreshButtons();
      }catch(e){if(stamp===serial)output.replaceChildren(ui.failure(e.message,()=>load(offset)));}
    }
    await load();
  }

  async function detail(key,historyOnly=false,initialAction=null){
    const holder=h('div',{class:'document-stack'},ui.loading());
    const close=form(historyOnly?'Historique':'Consulter',holder,null);
    let d;
    async function load(){
      d=await fetch('/records/'+key);
      const change=async(fn)=>{await fn();todaySaved();await load();draw();};
      const copy=async()=>{
        const url=location.origin+'/verify.html?code='+d.code;
        if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);toast(tr('Lien copié'));}
        else form('Copier le lien de vérification',input('Numéro',{value:url,readonly:true}),null,false);
      };
      const confirmStatus=(s,label)=>{
        const why=area('Motif');
        form(label,field('Motif',why),()=>change(()=>send('/records/'+key+'/status',{status:s,reason:why.value})),false);
      };
      const issue=(sign)=>{
        if(!sign)return ui.ask(tr('Valider et émettre'),{title:tr('Valider et émettre')}).then((v)=>v&&change(()=>send('/records/'+key+'/issue',{})));
        const pass=input('Mot de passe',{type:'password',autocomplete:'current-password'});
        form('Signer et émettre',[h('p',{class:'muted'},tr('Signature graphique manuscrite. Elle n’a pas la valeur d’une signature électronique qualifiée.')),
          field('Mot de passe',pass)],()=>change(()=>send('/records/'+key+'/issue',{sign:true,password:pass.value})),false);
      };
      const share=async()=>{
        if(!await ui.ask(tr('Envoyer au bénéficiaire'),{title:tr('Portail parent')}))return;
        await change(()=>send('/records/'+key+'/share',{}));toast(tr('Document disponible dans le portail'));
      };
      const version=()=>{
        const l=select('Langue',[['fr','Français'],['ar','Arabe'],['bi','Bilingue']],d.language||lang());
        form('Générer une nouvelle version',field('Langue',l),async()=>{const next=await send('/records/'+key+'/version',{language:l.value});close();await detail(next.id);draw();},false);
      };
      const actions=[
        (d.has_pdf||d.managed&&['draft','pending'].includes(d.workflow))&&button('Eye','Prévisualiser',()=>viewPdf(pdf(key))),
        d.has_pdf&&button('Download','Télécharger',()=>h('a',{href:pdf(key,true)}).click()),
        d.has_pdf&&button('Printer','Imprimer',()=>viewPdf(pdf(key))),
        d.code&&button('Copy','Copier le lien de vérification',copy),
        !family&&!d.protected&&d.workflow==='draft'&&button('Check','Soumettre à validation',()=>change(()=>send('/records/'+key+'/submit',{}))),
        !family&&d.workflow==='pending'&&direction&&button('Check','Valider et émettre',()=>issue(false)),
        !family&&d.workflow==='pending'&&options.sign&&button('Pencil','Signer',()=>issue(true),'primary'),
        !family&&d.workflow==='issued'&&d.canShare&&d.has_pdf&&button('Mail','Envoyer au bénéficiaire',share),
        !family&&d.managed&&['issued','revoked','archived'].includes(d.workflow)&&button('Plus','Générer une nouvelle version',version),
        direction&&!d.protected&&['issued','archived'].includes(d.workflow)&&button('X','Révoquer',()=>confirmStatus('revoked','Révoquer')),
        direction&&!d.protected&&['issued','draft'].includes(d.workflow)&&button('Archive','Archiver',()=>confirmStatus('archived','Archiver')),
      ];
      const pairs=(values)=>h('dl',{class:'document-pairs'},...values.map(([k,v])=>h('div',{},h('dt',{},tr(k)),h('dd',{},v||'—'))));
      holder.replaceChildren(...(historyOnly?[]:[
        h('div',{class:'document-detail'},h('h2',{},d.label||tr(TYPES[d.type])),
          pairs([['Bénéficiaire',d.beneficiary],['Année scolaire',d.year],['Date',date(d.issued_on)],['Numéro',d.code],['Statut',status(d.workflow)],
            ['Signature',d.signed?[d.signer,date(d.signed_at)].filter(Boolean).join(' · ')||tr('Signé'):tr('Non signé')]]),
          h('div',{class:'st-actions'},...actions.filter(Boolean))),
        !d.has_pdf&&!d.managed&&h('p',{class:'muted'},tr('Aucun fichier conservé pour cette version.')),
      ]),...(!family?[
        h('h3',{},tr('Historique')),table(['Date','Actions','Utilisateur','Motif'],d.history.map((e)=>{
          let reason;try{reason=JSON.parse(e.detail||'{}').reason;}catch{}
          return row(date(e.at),tr(e.action),e.who,reason);
        })),
        (d.versions?.length||0)>1&&h('div',{},h('h3',{},tr('Versions')),table(['Numéro','Date','Statut',''],d.versions.map((v)=>row('#'+v.id,date(v.issued_on),
          status(v.workflow),button('Eye','Consulter',()=>{close();detail(v.id);},'sm'))))),
      ]:[]));
      if(initialAction){
        const next=initialAction;initialAction=null;
        await ({sign:()=>issue(true),share,version,copy,revoke:()=>confirmStatus('revoked','Révoquer')})[next]();
      }
    }
    try{await load();}catch(e){holder.replaceChildren(ui.failure(e.message,load));}
  }

  async function generate(slot){
    slot.append(ui.panel(ui.bar(tr('Générer un document'),button('Plus','Nouveau document',wizard,'primary'))));
  }
  function finder(type,onPick){
    const search=input('Rechercher',{type:'search',placeholder:tr('Rechercher')});
    const list=select('Bénéficiaire',[['','—']]),feedback=h('div');
    let people=new Map(),token=0,timer;
    const load=async()=>{
      const n=++token;
      try{
        const rows=await fetch('/people',{type:type(),q:search.value});
        if(n!==token)return;
        people=new Map(rows.map((p)=>[String(p.id),p]));
        list.replaceChildren(h('option',{value:''},'—'),...rows.map((p)=>h('option',{value:String(p.id)},[p.last_name+' '+p.first_name,p.massar].filter(Boolean).join(' · '))));
        feedback.replaceChildren();
      }catch(e){if(n===token)feedback.replaceChildren(ui.failure(e.message,load));}
    };
    search.oninput=()=>{clearTimeout(timer);++token;list.value='';timer=setTimeout(load,160);};
    return {node:h('div',{class:'document-stack'},grid(field('Rechercher',search),field('Bénéficiaire',list)),feedback,
      button('Plus','Ajouter',()=>{const p=people.get(list.value);if(!p)throw new Error(tr('Choisissez des bénéficiaires'));onPick(p);})),load};
  }
  async function wizard(){
    const models=await fetch('/templates');
    const people=new Map();
    const result=h('div'),chosen=h('div',{class:'document-selected'});
    const kind=select('Type',moneyTypes(),'attestation');
    const year=select('Année scolaire',options.years.map((y)=>[y.id,y.label]),currentYear());
    const langSel=select('Langue',[['fr','Français'],['ar','Arabe'],['bi','Bilingue']],lang());
    const type=select('Bénéficiaire',[['student','Élève'],...(options.canStaff?[['staff','Personnel']]:[])]);
    type.value='student';
    const model=select('Modèle',[['','Modèle standard']]);
    const semester=select('Période',[[1,'Semestre 1'],[2,'Semestre 2'],[0,'Annuel']],0);
    const semesterField=field('Période',semester);
    const classSelect=select('Classe',[['','—']]);
    const classToggle=input('Effectif de la classe',{type:'checkbox'});
    const classBox=grid(field('Classe',classSelect),h('label',{class:'document-check'},classToggle,tr('Effectif de la classe')));
    const personField=field('Bénéficiaire',type);
    const search=finder(()=>type.value,(p)=>{people.set(p.id,p.last_name+' '+p.first_name);result.replaceChildren();repaint();});
    const repaint=()=>chosen.replaceChildren(...[...people].map(([id,name])=>h('span',{class:'pill mut'},name,
      ui.iconButton('X',tr('Retirer'),()=>{people.delete(id);result.replaceChildren();repaint();}))));
    const update=()=>{
      const native=options.native.includes(kind.value);
      if(kind.value!=='personnalise')type.value=kind.value==='travail'?'staff':'student';
      personField.hidden=kind.value!=='personnalise'||!options.canStaff;
      classBox.hidden=type.value==='staff';
      classSelect.replaceChildren(h('option',{value:''},'—'),...options.classes.filter((c)=>String(c.year_id)===year.value)
        .map((c)=>h('option',{value:String(c.id)},c.name)));
      classToggle.checked=false;classToggle.disabled=true;
      people.clear();repaint();
      semesterField.hidden=kind.value!=='releve';
      model.disabled=native;
      model.replaceChildren(h('option',{value:''},tr('Modèle standard')),...models.filter((m)=>!m.archived_at&&m.kind===kind.value).map((m)=>h('option',{value:String(m.id)},m.name)));
      search.load();result.replaceChildren();
    };
    kind.onchange=update;year.onchange=update;type.onchange=update;
    classSelect.onchange=()=>{classToggle.disabled=!classSelect.value;classToggle.checked=false;result.replaceChildren();};
    model.onchange=()=>{const m=models.find((v)=>String(v.id)===model.value);if(m)langSel.value=m.body.language;};
    const draft=input('Enregistrer en brouillon',{type:'checkbox'});
    function body(){
      if(!people.size&&!(classToggle.checked&&classSelect.value))throw new Error(tr('Choisissez des bénéficiaires'));
      return {kind:kind.value,year_id:year.value,language:langSel.value,template_id:model.value||null,semester:Number(semester.value),
        beneficiary_type:type.value,ids:[...people.keys()],class_id:classToggle.checked?classSelect.value:null,status:draft.checked?'draft':'pending'};
    }
    const resolve=async()=>{
      const source=await send('/sources',body());
      result.replaceChildren(table(['Bénéficiaire','Type',''],source.map((r)=>row(r.name,r.label,
        button('Eye','Consulter',()=>viewPdf(r.url),'sm')))));
    };
    let close;
    const main=button('Plus','Créer',async()=>{
      const b=body();
      if(options.native.includes(b.kind)){await resolve();return;}
      const out=await send('/generate',b);
      close();todaySaved();renderTab('issued');
      if(out.ids.length===1)await detail(out.ids[0]);
    },'primary');
    close=form('Générer un document',[
      grid(field('Type',kind),field('Année scolaire',year),field('Langue',langSel),field('Modèle',model),personField,semesterField),
      classBox,search.node,chosen,
      h('label',{class:'document-check'},draft,tr('Enregistrer en brouillon')),
      h('div',{class:'st-actions'},button('Eye','Aperçu avant génération',()=>options.native.includes(kind.value)?resolve():preview(body())),main),result,
    ],null);
    update();
  }

  async function fileImage(file,png=false){
    if(!file)return '';
    if(!['image/png','image/jpeg'].includes(file.type)||file.size>500000)throw new Error('PNG / JPG · 500 Ko maximum');
    const bmp=await createImageBitmap(file);
    const scale=Math.min(1,520/Math.max(bmp.width,bmp.height));
    const c=h('canvas',{width:Math.max(1,Math.round(bmp.width*scale)),height:Math.max(1,Math.round(bmp.height*scale))});
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close();
    return c.toDataURL(png?'image/png':'image/jpeg',0.85);
  }
  async function templates(slot){
    const collection=await fetch('/templates');
    if(!slot.isConnected)return;
    function edit(m,duplicate=false){
      const data=m?.body||{},name=input('Nom',{value:m?.name||'',maxlength:100});
      const type=select('Type',moneyTypes().filter(([key])=>!options.native.includes(key)),m?.kind||'attestation');
      const language=select('Langue',[['fr','Français'],['ar','Arabe'],['bi','Bilingue']],data.language||'fr');
      const defs=[['title_fr','Titre français'],['title_ar','Titre arabe'],['body_fr','Texte français'],['body_ar','Texte arabe'],['header','En-tête'],['footer','Pied de page'],['mentions','Mentions']];
      const boxes=defs.map(([k,l])=>[k,l,k.startsWith('body')?area(l,data[k],5):input(l,{value:data[k]||'',maxlength:500})]);
      const logo=input('Logo',{type:'file',accept:'image/png,image/jpeg'});
      const remove=input('Retirer',{type:'checkbox'});
      const stamp=input('Cachet',{type:'checkbox',checked:data.stamp!==false});
      form(duplicate?'Dupliquer':m?'Modifier':'Créer',[
        grid(field('Nom',name),field('Type',type),field('Langue',language)),...boxes.map(([,l,e])=>field(l,e)),
        h('p',{class:'muted',dir:'ltr'},'{{eleve}} · {{parent}} · {{classe}} · {{etablissement}} · {{date}} · {{annee}} · {{beneficiaire}} · {{fonction}}'),
        field('Logo',logo),data.logo&&h('label',{class:'document-check'},remove,tr('Retirer')),
        h('label',{class:'document-check'},stamp,tr('Apposer le cachet si signé')),
      ],async()=>{
        await send('/templates'+(m&&!duplicate?'/'+m.id:''),{name:name.value,kind:type.value,language:language.value,stamp:stamp.checked,
          logo:logo.files[0]?await fileImage(logo.files[0]):remove.checked?'':data.logo||'',
          ...Object.fromEntries(boxes.map(([k,,e])=>[k,e.value]))},m&&!duplicate?'PUT':'POST');
        todaySaved();draw();
      });
    }
    const show=(m)=>{
      const data=m.body;
      form('Prévisualiser',h('article',{class:'document-model-preview',dir:data.language==='ar'?'rtl':'ltr'},
        data.logo&&h('img',{src:data.logo,alt:tr('Logo')}),h('p',{},data.header),
        data.language!=='ar'&&h('div',{},h('h2',{},data.title_fr||TYPES[m.kind]),h('p',{},data.body_fr)),
        data.language!=='fr'&&h('div',{dir:'rtl',lang:'ar'},h('h2',{},data.title_ar||AR[TYPES[m.kind]]),h('p',{},data.body_ar)),
        h('p',{},data.mentions),h('footer',{},data.footer)),null);
    };
    slot.append(ui.panel(ui.bar(tr('Modèles de documents'),direction&&button('Plus','Créer',()=>edit(),'primary')),
      table(['Nom','Type','Langue','Statut',''],collection.map((m)=>row(m.name,tr(TYPES[m.kind]),m.body.language.toUpperCase(),
        m.archived_at?status('archived'):tr('Actif'),ui.more(tr('Plus d’actions'),[
          {icon:'Eye',label:tr('Prévisualiser'),run:()=>show(m)},
          direction&&!m.archived_at&&{icon:'Pencil',label:tr('Modifier'),run:()=>edit(m)},
          direction&&{icon:'Copy',label:tr('Dupliquer'),run:()=>edit(m,true)},
          direction&&{icon:'Archive',label:tr(m.archived_at?'Restaurer':'Archiver'),run:async()=>{
            await send('/templates/'+m.id+'/archive',{restore:!!m.archived_at});todaySaved();draw();
          }},
        ]))))));
  }

  async function signatures(slot){
    const cfg=await fetch('/signers');
    if(!slot.isConnected)return;
    options.sign=cfg.canSign;
    slot.append(ui.panel(ui.bar(tr('Signatures et cachets')),h('p',{class:'st-pad muted'},
      tr('Signature graphique manuscrite. Elle n’a pas la valeur d’une signature électronique qualifiée.'))));
    if(cfg.canSign){
      const current=await api('/signature');
      if(!slot.isConnected)return;
      const canvas=h('canvas',{width:420,height:144,class:'document-canvas','aria-label':tr('Ma signature')});
      const pen=canvas.getContext('2d');
      pen.lineWidth=2.1;pen.lineCap='round';pen.strokeStyle='#17212E';
      let drawing=false,ink=false;
      const xy=(ev)=>{const r=canvas.getBoundingClientRect();return[(ev.clientX-r.left)*canvas.width/r.width,(ev.clientY-r.top)*canvas.height/r.height];};
      canvas.onpointerdown=(ev)=>{drawing=true;canvas.setPointerCapture(ev.pointerId);pen.beginPath();pen.moveTo(...xy(ev));};
      canvas.onpointermove=(ev)=>{if(drawing){pen.lineTo(...xy(ev));pen.stroke();ink=true;}};
      canvas.onpointerup=canvas.onpointercancel=()=>{drawing=false;};
      const upload=input('Importer une signature',{type:'file',accept:'image/png,image/jpeg'});
      slot.append(ui.panel(ui.bar(tr('Ma signature')),h('div',{class:'st-pad document-stack'},
        current.image&&h('img',{class:'document-image',src:current.image,alt:tr('Ma signature')}),canvas,field('Importer une signature',upload),
        h('div',{class:'st-actions'},button('X','Effacer',()=>{pen.clearRect(0,0,canvas.width,canvas.height);ink=false;upload.value='';}),
          button('Check','Enregistrer la signature',async()=>{
            const image=upload.files[0]?await fileImage(upload.files[0],true):ink?canvas.toDataURL('image/png'):'';
            if(!image)throw new Error(tr('Ma signature'));
            await api('/signature',{method:'PUT',body:{image}});todaySaved();draw();
          },'primary'),current.exists&&button('X','Retirer la signature',async()=>{
            if(await ui.ask(tr('Retirer la signature'))){await api('/signature',{method:'DELETE'});todaySaved();draw();}
          })))));
    }
    if(direction){
      const upload=input('Cachet de l’établissement',{type:'file',accept:'image/png,image/jpeg'});
      slot.append(ui.panel(ui.bar(tr('Cachet de l’établissement')),h('div',{class:'st-pad document-stack'},
        cfg.stamp&&h('img',{class:'document-image',src:cfg.stamp,alt:tr('Cachet')}),field('Cachet',upload),
        h('div',{class:'st-actions'},button('Check','Enregistrer le cachet',async()=>{
          if(!upload.files[0])throw new Error(tr('Cachet'));await send('/stamp',{image:await fileImage(upload.files[0],true)},'PUT');todaySaved();draw();
        }),cfg.stamp&&button('X','Retirer le cachet',async()=>{
          if(await ui.ask(tr('Retirer le cachet'))){await send('/stamp',{image:''},'PUT');todaySaved();draw();}
        })))),
        ui.panel(ui.bar(tr('Signataires autorisés')),table(['Nom','Rôle','Signature','Autorisé'],cfg.candidates.map((p)=>row(p.name,p.role,
          tr(p.configured?'Signé':'Non signé'),button(p.allowed?'X':'Check',p.allowed?'Autorisé':'Non autorisé',async()=>{
            await send('/signers/'+p.id,{allowed:!p.allowed},'PUT');todaySaved();draw();
          },'sm'))))));
    }
  }
  function verify(slot){
    slot.append(ui.panel(ui.bar(tr('Vérification des documents')),h('div',{class:'st-pad document-stack'},
      h('p',{class:'muted'},tr('Le PDF contient un numéro et un QR de vérification. Pour contrôler aussi son intégrité, sélectionnez le PDF sur la page publique.')),
      h('div',{},h('a',{class:'ui-button',href:'/verify.html?lang='+encodeURIComponent(lang()),target:'_blank',rel:'noopener'},ui.icon('ShieldCheck'),tr('Vérifier un document'))))));
  }
  navDraw();draw();
}
