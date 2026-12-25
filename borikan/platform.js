// ส่วนที่ให้แอปทำงานได้เองบนเว็บ: เก็บข้อมูลในเครื่อง ดาวน์โหลดไฟล์ และฟังเสียงด้วยเบราว์เซอร์
// โดเมน spyclul3.github.io ใช้ที่เก็บร่วมกันหลายแอป คีย์ของแอปนี้ต้องขึ้นต้นด้วย borikan: เท่านั้น
(()=>{
const KEY='borikan:data',BK='borikan:backup',COL=['entries','workdays','settings'];
const empty=()=>({entries:{},workdays:{},settings:{}}),isObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o),copy=o=>JSON.parse(JSON.stringify(o));
let bad=false;const subs=new Set();
function read(){
 let raw=null;try{raw=localStorage.getItem(KEY)}catch{}
 if(!raw)return empty();
 try{const d=JSON.parse(raw);if(isObj(d)){const o=empty();for(const c of COL)if(isObj(d[c]))o[c]=d[c];return o}}catch{}
 if(!bad){bad=true;try{localStorage.setItem('borikan:bad:'+Date.now(),raw)}catch{}} // เก็บของเดิมไว้ ไม่ทิ้ง
 return empty();
}
let D=read();
const fire=()=>subs.forEach(f=>f());
function commit(fn){const n=read();fn(n);localStorage.setItem(KEY,JSON.stringify(n));D=n;fire()}
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){D=read();fire()}}); // เปิดหลายแท็บ
const snap=(id,v)=>({id,exists:v!==undefined,data:()=>v===undefined?undefined:copy(v)});
const db={
 doc(path){const[c,id]=path.split('/');return{
  get:async()=>snap(id,D[c]?.[id]),set:async v=>commit(n=>{n[c][id]=copy(v)}),delete:async()=>commit(n=>{delete n[c][id]})}},
 collection:c=>({where:(f,_,v)=>({onSnapshot(cb){
  const g=()=>cb({docs:Object.entries(D[c]).filter(([,d])=>d?.[f]===v).map(([id,d])=>snap(id,d)),metadata:{fromCache:false}});
  subs.add(g);setTimeout(g);return()=>subs.delete(g)}})})
};
const downloads={async save({filename,data}){
 const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=filename;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return{status:'saved'}}};

// ---- ฟังเสียง: ฟังทีละประโยค เงียบแล้วหยุดเอง
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const MAP={'not-allowed':'not_granted','service-not-allowed':'not_granted','language-not-supported':'unavailable','audio-capture':'no_mic',network:'upstream_error','no-speech':'no_speech',aborted:'stopped'};
const dictation=SR?(()=>{
 let rec=null,state='idle';const H={state:[],part:[],fin:[]},emit=(k,v)=>H[k].forEach(f=>f(v)),set=(s,reason)=>{state=s;emit('state',{state:s,reason})};
 return{
  active:()=>state!=='idle',onState:f=>{H.state.push(f)},onPartial:f=>{H.part.push(f)},onFinal:f=>{H.fin.push(f)},
  start({language='th'}={}){return new Promise((ok,no)=>{
   if(rec)return ok();
   let text='',why='';const r=rec=new SR();r.lang=language==='th'?'th-TH':language;r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
   r.onstart=()=>{set('listening');ok()};
   r.onresult=e=>{text=Array.from(e.results,x=>x[0].transcript).join('').trim();emit('part',{text})};
   r.onerror=e=>{why=MAP[e.error]||'upstream_error'};
   r.onend=()=>{if(rec!==r)return;rec=null;if(text){emit('fin',{text:' '+text});emit('part',{text:''})}
    set('idle',text?'stopped':why||'no_speech');no({code:why||'stopped'})};
   set('starting');try{r.start()}catch{rec=null;set('idle','upstream_error');no({code:'upstream_error'})}
  })},
  async stop(){if(!rec)return;if(state!=='finishing')set('finishing');rec.stop()}
 }})():null;

// ---- สำรอง / ย้ายข้อมูล: รับเฉพาะข้อมูลที่ถูกรูปแบบ
const isDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&!isNaN(new Date(s+'T00:00:00'))&&new Date(s+'T00:00:00').getDate()===+s.slice(8),isTime=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const str=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'',isPng=s=>typeof s==='string'&&s.length<2e6&&/^iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(s);
function clean(j){
 if(!isObj(j)||j.app!=='borikan')throw new Error('ไม่ใช่ไฟล์ของแอปนี้');
 const o=empty();let skip=0;
 for(const[id,e]of Object.entries(isObj(j.entries)?j.entries:{})){
  if(/^[a-z0-9-]{1,40}$/i.test(id)&&isObj(e)&&isDate(e.date)&&isTime(e.start)&&isTime(e.end)&&str(e.place,200)&&str(e.detail,500))
   o.entries[id]={date:e.date,ym:e.date.slice(0,7),start:e.start,end:e.end,place:str(e.place,200),detail:str(e.detail,500),note:str(e.note,200)};
  else skip++}
 for(const id of Object.keys(isObj(j.workdays)?j.workdays:{}))isDate(id)?o.workdays[id]={ym:id.slice(0,7)}:skip++;
 const f=isObj(j.settings)&&j.settings.form,l=isObj(j.settings)&&j.settings.logo;
 if(isObj(f)){const v={};for(const k of['company','office','name','checker'])if(str(f[k],80))v[k]=str(f[k],80);if(Object.keys(v).length)o.settings.form=v}
 if(isObj(l)&&(l.png===''||isPng(l.png)))o.settings.logo={png:l.png};
 return{data:o,skip};
}
window.Store={
 bad:()=>bad,
 count:()=>({entries:Object.keys(D.entries).length,workdays:Object.keys(D.workdays).length}),
 export:()=>JSON.stringify({app:'borikan',v:1,saved:new Date().toISOString(),...D}),
 /** รวมกับของเดิม: รหัสเดียวกันใช้ของในไฟล์ ไม่ลบงานที่มีอยู่ */
 import(text){let j;try{j=JSON.parse(text)}catch{throw new Error('เปิดไฟล์ไม่ได้ ไม่ใช่ไฟล์ของแอปนี้')}
  const{data,skip}=clean(j);commit(n=>{Object.assign(n.entries,data.entries);Object.assign(n.workdays,data.workdays);if(data.settings.form)n.settings.form={...n.settings.form,...data.settings.form};if(data.settings.logo)n.settings.logo=data.settings.logo});
  return{entries:Object.keys(data.entries).length,workdays:Object.keys(data.workdays).length,skip,last:Object.values(data.entries).map(e=>e.date).sort().pop()||null}},
 lastBackup:()=>{try{return+localStorage.getItem(BK)||0}catch{return 0}},
 markBackup:()=>{try{localStorage.setItem(BK,String(Date.now()))}catch{}}
};
navigator.storage?.persist?.().catch(()=>{}); // ขอให้เบราว์เซอร์ไม่ล้างข้อมูลเอง
window.Platform={use:async n=>({db,downloads,dictation})[n]??null};
})();
