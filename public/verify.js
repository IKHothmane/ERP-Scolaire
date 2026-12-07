const ids=(key)=>document.getElementById(key);
const params=new URLSearchParams(location.search);
let lang=params.get('lang')==='ar'?'ar':'fr';
let camera=null,token=0;
const messages={
 fr:{title:'V?rifier un document',hint:'Saisissez le num?ro imprim? ou scannez le QR du document.',code:'Num?ro ou lien de v?rification',
 file:'PDF ? comparer ? l?empreinte enregistr?e (facultatif)',go:'V?rifier',scan:'Scanner le QR',stop:'Fermer la cam?ra',
 authentic:'Authentique',revoked:'R?voqu?',missing:'Introuvable',date:'Date d??mission',signed:'Signature graphique appos?e',
 same:'L?empreinte SHA-256 du fichier correspond au PDF ?mis.',different:'L?empreinte SHA-256 du fichier diff?re de celle du PDF ?mis.',
 unavailable:'L?empreinte du PDF ?mis est indisponible.',invalid:'Num?ro de v?rification invalide',error:'Service indisponible.',
 secure:'Le calcul de l?empreinte n?cessite une connexion s?curis?e.',large:'PDF de 25 Mo maximum.',cameraError:'Cam?ra indisponible. Saisissez le num?ro ou collez le lien.'},
 ar:{title:'?????? ?? ?????',hint:'???? ????? ??????? ?? ???? ??? ????????? ???????.',code:'??? ?? ???? ??????',
 file:'??? PDF ???????? ??????? ??????? (???????)',go:'????',scan:'??? ?????',stop:'????? ????????',
 authentic:'?????',revoked:'?????',missing:'??? ??????',date:'????? ???????',signed:'????? ????? ?????',
 same:'???? SHA-256 ????? ????? ??????.',different:'???? SHA-256 ????? ?? ???? ????? ??????.',
 unavailable:'?????? ??????? ??? ?????.',invalid:'??? ?????? ??? ????',error:'?????? ??? ?????.',
 secure:'????? ???? ?????? ??????? ?????.',large:'???? ?????? 25 ????????.',cameraError:'???????? ??? ?????. ???? ????? ?? ???? ??????.'},
};
const t=(key)=>messages[lang][key];
let last=null;
function translate(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 document.title=t('title')+' ? ERP Scolaire';
 for(const [id,word] of [['title','title'],['hint','hint'],['code-label','code'],['file-label','file'],['go','go']])ids(id).textContent=t(word);
 ids('scan').textContent=t(camera?'stop':'scan');ids('language').textContent=lang==='ar'?'Fran?ais':'???????';
 if(last)render(last);
}
function code(value){
 const raw=value.trim();
 let cleaned=raw;
 if(/^https?:\/\//i.test(raw)){
  try{cleaned=new URL(raw).searchParams.get('code')||'';}catch{return null;}
 }
 return /^(?:[a-f0-9]{32}|[a-f0-9]{4}(?:-[a-f0-9]{4}){2})$/i.test(cleaned)?cleaned.toUpperCase():null;
}
function render(data){
 const div=document.createElement('div');div.className='verify-result'; div.dataset.status=data.status;
 const title=document.createElement('strong');title.textContent=data.message?t(data.message):t(data.status);div.append(title);
 const entries=[];
 if(data.status==='authentic'||data.status==='revoked')entries.push(data.school,data.issued_on?t('date')+' ? '+data.issued_on:null);
 if(data.status==='authentic'&&data.signed_with_director_signature)entries.push(t('signed'));
 if(data.compared&&data.status!=='missing')entries.push(t(data.integrity===true?'same':data.integrity===false?'different':'unavailable'));
 for(const text of entries.filter(Boolean)){const p=document.createElement('p');p.textContent=text;div.append(p);}
 ids('out').replaceChildren(div);
}
function set(data){last=data;render(data);}
async function check(){
 const key=code(ids('code').value);
 if(!key){set({status:'missing',message:'invalid'});return;}
 stop();
 const task=++token,file=ids('file').files[0];
 ids('go').disabled=true;
 try{
  let hash='';
  if(file){
   if(!crypto.subtle){set({status:'missing',message:'secure'});return;}
   if(file.size>25*1024*1024){set({status:'missing',message:'large'});return;}
   const value=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
   hash=[...new Uint8Array(value)].map((b)=>b.toString(16).padStart(2,'0')).join('');
  }
  const response=await fetch('/api/verify/'+encodeURIComponent(key)+(hash?'?sha256='+hash:''),{cache:'no-store'});
  if(task!==token)return;
  if(!response.ok){set({status:'missing',message:'error'});return;}
  const data=await response.json();set({...data,compared:!!hash});
 }catch{if(task===token)set({status:'missing',message:'error'});}
 finally{if(task===token)ids('go').disabled=false;}
}
function stop(){
 camera?.getTracks().forEach((x)=>x.stop());camera=null;
 ids('video').srcObject=null;ids('camera').hidden=true;ids('scan').textContent=t('scan');
}
async function scan(){
 if(camera){stop();return;}
 let stream;
 try{
  const detector=new BarcodeDetector({formats:['qr_code']});
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  camera=stream;ids('camera').hidden=false;ids('scan').textContent=t('stop');
  const video=ids('video');video.srcObject=stream;await video.play();
  while(camera===stream){
   const hits=await detector.detect(video);
   if(camera!==stream)break;
   const result=hits.map((found)=>code(found.rawValue)).find(Boolean);
   if(result){ids('code').value=result;await check();break;}
   await new Promise((r)=>setTimeout(r,240));
  }
 }catch{stop();set({status:'missing',message:'cameraError'});}
}
ids('form').addEventListener('submit',(ev)=>{ev.preventDefault();check();});
ids('language').addEventListener('click',()=>{lang=lang==='ar'?'fr':'ar';translate();});
if('BarcodeDetector' in window&&navigator.mediaDevices?.getUserMedia){ids('scan').hidden=false;ids('scan').onclick=scan;}
addEventListener('pagehide',stop);
translate();
const initial=code(params.get('code')||'');
if(initial){ids('code').value=initial;check();}
