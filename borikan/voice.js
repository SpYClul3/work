// แยกประโยคพูดภาษาไทยเป็นช่องของใบงาน ใช้กฎในเครื่องล้วน ไม่ส่งข้อความออกไปไหน
const Voice=(()=>{
const U={ศูนย์:0,หนึ่ง:1,นึง:1,เอ็ด:1,สอง:2,สาม:3,สี่:4,ห้า:5,หก:6,เจ็ด:7,แปด:8,เก้า:9},u='หนึ่ง|นึง|เอ็ด|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า';
const NUM=`(?:\\d{1,2}|(?:ยี่|สอง|สาม|สี่|ห้า)?สิบ(?:${u})?|${u})`,H6='(?:[1-6](?!\\d)|หนึ่ง|สอง|สาม|สี่|ห้า|หก)',H11='(?:1[01]|[1-9]|สิบเอ็ด|สิบ|หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า)';
const val=s=>{if(!s)return 0;if(/^\d/.test(s))return+s;const m=s.match(/^(ยี่|สอง|สาม|สี่|ห้า)?สิบ(.*)$/);return m?(m[1]?(m[1]==='ยี่'?2:U[m[1]]):1)*10+(m[2]?U[m[2]]:0):U[s]};
const UNIT='คน|คัน|เที่ยว|รอบ|ชั่วโมง|ชม|ทุ่ม|โมง|นาฬิกา|น\\.|กล่อง|ชุด|ลัง|ตัว|บาท|กิโล|กม|จุด|ใบ|แผ่น|เครื่อง|วัน',S='\\s*';
const MIN=`(?:${S}(ครึ่ง|ตรง|${NUM})(?:${S}นาที)?(?!${S}(?:${UNIT})))?`;
const two=n=>String(n).padStart(2,'0'),mm=s=>s==='ครึ่ง'?30:s&&s!=='ตรง'?val(s):0;
// แต่ละแบบคืน [ชั่วโมง, นาที, กำกวมเช้า/เย็น]
const PAT=[
 [`(?<!\\d)([01]?\\d|2[0-4])${S}[:.]${S}([0-5]\\d)(?!\\d)(?:${S}(?:นาฬิกา|น\\.?(?![ก-๙])))?`,m=>[+m[1]%24,+m[2]]],
 [`เที่ยงคืน${MIN}`,m=>[0,mm(m[1])]],
 [`เที่ยง(?:วัน)?${MIN}`,m=>[12,mm(m[1])]],
 [`ตี${S}(${H6})${MIN}`,m=>[val(m[1]),mm(m[2])]],
 [`บ่าย${S}(${H6})${S}(?:โมง)?${MIN}`,m=>[12+val(m[1]),mm(m[2])]],
 [`บ่ายโมง${MIN}`,m=>[13,mm(m[1])]],
 [`(${H6})?${S}ทุ่ม(?:นึง|หนึ่ง)?${MIN}`,m=>[(18+(m[1]?val(m[1]):1))%24,mm(m[2])]],
 [`(${H11})${S}โมง${S}(เช้า|เย็น)?${MIN}${S}(เช้า|เย็น)?`,m=>{const n=val(m[1]),x=m[2]||m[4];return x==='เช้า'?[n<6?n+6:n,mm(m[3])]:x==='เย็น'?[n<8?n+12:n,mm(m[3])]:[n<6?n+12:n,mm(m[3]),n===6]}],
 [`(?<!\\d)((?:[01]?\\d|2[0-4])|ยี่สิบ(?:เอ็ด|สอง|สาม|สี่)?|สิบ(?:${u})?|${u})${S}(?:นาฬิกา|น\\.)${MIN}`,m=>[val(m[1])%24,mm(m[2])]]
].map(([r,f])=>[new RegExp(r,'u'),f]);
function times(t){ // หาเวลาตามลำดับที่พูด
 const out=[];let s=t;
 for(let g=0;g<4;g++){let b=null;
  for(const[r,f]of PAT){const m=r.exec(s);if(!m)continue;const v=f(m);if(v[0]>23||v[1]>59)continue;
   if(!b||m.index<b.i||(m.index===b.i&&m[0].length>b.n))b={i:m.index,n:m[0].length,v}}
  if(!b)break;
  const pre=s.slice(0,b.i);out.push({h:b.v[0],m:b.v[1],amb:!!b.v[2],end:/(?:ถึง|เลิก|เสร็จ|สิ้นสุด|กลับ|จบ)[^\u0001]{0,12}$/u.test(pre)});
  s=pre+'\u0001'+s.slice(b.i+b.n);
 }
 return{list:out,rest:s};
}
const hm=(a,h=a.h)=>`${two(h)}:${two(a.m)}`,gap=(a,b)=>((b-a)%1440+1440)%1440||1440;
const MON=['มกรา','กุมภา','มีนา','เมษา','พฤษภา','มิถุนา','กรกฎา','สิงหา','กันยา','ตุลา','พฤศจิกา','ธันวา'],DOW=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัส(?:บดี)?','ศุกร์','เสาร์'];
const iso=d=>`${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}`,at=s=>new Date(+s.slice(0,4),s.slice(5,7)-1,+s.slice(8,10)||1),plus=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return iso(d)};
function date(t,today,ym){
 let m,d=null;const cut=r=>{t=t.replace(r,' ')};
 const DAY=`(?:3[01]|[12]\\d|0?[1-9]|สามสิบ(?:เอ็ด)?|(?:ยี่)?สิบ(?:${u})?|${u})`;
 if(m=new RegExp(`วันที่${S}(${DAY})(?!\\d)(?:${S}(?:เดือน)?${S}(${MON.map(x=>x+'(?:คม|ยน|พันธ์)?').join('|')}))?(?:${S}(?:ปี)?${S}(?:25\\d\\d|20\\d\\d))?`,'u').exec(t)){
  const n=val(m[1].replace(/^0/,''));let y=+ym.slice(0,4),mo=+ym.slice(5,7);
  if(m[2]){mo=MON.findIndex(x=>m[2].startsWith(x))+1;y=+today.slice(0,4);if(new Date(y,mo-1,n)-at(today)>31*864e5)y--;else if(at(today)-new Date(y,mo-1,n)>334*864e5)y++}
  const q=new Date(y,mo-1,n);if(q.getMonth()===mo-1){d=iso(q);cut(m[0])}
 }else if(m=/(?:เมื่อ)?วานซืน(?:นี้)?/u.exec(t)){d=plus(today,-2);cut(m[0])}
 else if(m=/เมื่อวาน(?:นี้)?|เมื่อคืน(?:นี้|วาน)?/u.exec(t)){d=plus(today,-1);cut(m[0])}
 else if(m=/พรุ่งนี้/u.exec(t)){d=plus(today,1);cut(m[0])}
 else if(m=/วันนี้|เช้านี้|คืนนี้|เย็นนี้|เมื่อเช้า(?:นี้)?/u.exec(t)){d=today;cut(m[0])}
 else if(m=new RegExp(`(?:เมื่อ)?วัน(${DOW.join('|')})(?:ที่(?:แล้ว|ผ่านมา))?`,'u').exec(t)){const k=DOW.findIndex(x=>new RegExp(`^${x}$`,'u').test(m[1]));let b=(at(today).getDay()-k+7)%7;if(!b&&/ที่/.test(m[0]))b=7;d=plus(today,-b);cut(m[0])}
 return{d,t};
}
const tidy=s=>s.replace(/\u0001/g,' ').replace(/(?:นะ)?(?:ครับ|คับ|ค่ะ|คะ|จ้า)(?=\s|$)/gu,' ').replace(/\s+/g,' ').replace(/^[\s,.\-–:]+|[\s,\-–:]+$/g,'').replace(/^(?:แล้ว(?:ก็)?|และ|ก็|คือ|ว่า|ที่)\s*/u,'').trim();
const VERB='(?:(?<!กอง|จุด|ฝ่าย|แผนก)(?:รับ-?ส่ง|ส่ง|รับ|ขน|พา|เอา|รอ|ถ่าย|ประชุม|ซ่อม|ติดตั้ง|เก็บ|นำ|เปลี่ยน|ซื้อ|เบิก|ตรวจ|ยก|สแตนด์บาย|ลง(?:ของ|อุปกรณ์)|จัด|ขับรถให้|ดูแล|ทำ(?:งาน|ความสะอาด)))';
const LAB=/(สถานที่|เส้นทาง|รายละเอียด(?:งาน|การให้บริการ)?|งานที่ทำ)(?:คือ|ว่า|เป็น|ที่ให้บริการ)?\s*/u;
const site=s=>s.replace(/^(?:ขับ(?:รถ)?)?\s*(?:จาก|ไปที่|ไป(?=\S)|ที่)\s*/u,'').replace(/\s*แล้ว(?:ก็)?ไป(?:ส่ง)?(?:ที่)?\s*/u,' ไป');
function guess(s){ // ไม่มีคำบอกช่อง: เดาจากคำกริยา
 let m;s=tidy(s);const R=r=>new RegExp(r,'u').exec(s),G='(?:ไป|ออกไป|เข้าไป)?';
 if(m=R(`^${G}(${VERB}.*?)\\s*จาก\\s*(.+?)\\s*ไป(?:ที่|ยัง)?\\s*(.+)$`))return[m[2]+'ไป'+m[3],m[1]];
 if(m=R(`^${G}(${VERB}.*?)\\s*(?:ที่|แถว|ย่าน)\\s*(.+)$`)||R(`^${G}(${VERB}.*?)\\s*ไป(?:ที่|ยัง)?\\s*(.+)$`))return[m[2],m[1]];
 if((m=R(`(?:ไป|เพื่อ|แล้ว|มา|งาน)?${VERB}`))&&m.index>0)return[s.slice(0,m.index),s.slice(m.index).replace(/^(?:เพื่อ|แล้ว|งาน|ไป(?=ส่ง|รับ))/u,'')];
 if(!m)return[s,''];
 if(m=R(`^(${VERB}\\S*(?:\\s+\\d+(?:\\s*(?:${UNIT}))?)?)\\s+(?=[ก-๙])(.+)$`))return[m[2],m[1]];
 return['',s];
}
function parts(s){ // สถานที่ รายละเอียด หมายเหตุ
 let place='',detail='',note='',m;
 if(m=/หมายเหตุ(?:ว่า|คือ|เป็น)?\s*(.*)$/u.exec(s)){note=m[1];s=s.slice(0,m.index)}
 s=s.replace(/(?:แก้(?:ไข)?|เปลี่ยน|ปรับ)\s*(?:เวลา)?\s*(?:เริ่ม|เลิก|สิ้นสุด|จบ)?\s*(?:เป็น)?\s*(?=\u0001|$)/gu,' ').replace(/(?:แก้(?:ไข)?|เปลี่ยน|ปรับ)\s*(?=สถานที่|เส้นทาง|รายละเอียด)/gu,' ');
 if(LAB.test(s)){const k=s.split(new RegExp(LAB.source,'u'));
  for(let i=1;i<k.length;i+=2)/^(?:ราย|งาน)/.test(k[i])?detail+=' '+k[i+1]:place+=' '+k[i+1];
  if(tidy(k[0])){if(!place.trim())place=k[0];else if(!detail.trim())detail=k[0]}
  if(!detail.trim())[place,detail]=guess(place)}
 else[place,detail]=guess(s);
 return{place:tidy(site(tidy(place))),detail:tidy(detail),note:tidy(note)};
}
/** คืน {date|null, start, end, place, detail, note} ช่องที่ไม่ได้พูดเป็น '' */
function parse(text,{today,month}){
 let t=String(text).replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).replace(/[\u200b\u00a0]/g,' ').replace(/\s+/g,' ').trim();
 const q=date(t,today,month);t=q.t;
 // "2 ถึง 4 ทุ่ม", "แปดถึงห้าโมงเย็น": ตัวแรกไม่มีหน่วย
 t=t.replace(new RegExp(`(?<![\\d\\u0e00-\\u0e7f:.])(${H11})(${S}(?:ถึง|-|–)${S}${H6}${S}ทุ่ม)`,'u'),(a,b,c)=>val(b)<=6?`${b} ทุ่ม${c}`:a).replace(new RegExp(`(?<![\\d\\u0e00-\\u0e7f:.])(${H11})(${S}(?:ถึง|-|–)${S}${H11}${S}โมง)`,'u'),(a,b,c)=>`${b} โมง${c}`);
 const{list:L,rest}=times(t);let a=L[0],b=L[1],start='',end='';
 if(a&&!b&&a.end){b=a;a=null}
 if(a&&b){const am=x=>x.h*60+x.m;
  if(a.amb&&b.amb){a.h=6;b.h=18}
  else if(a.amb)a.h=gap(6*60+a.m,am(b))<=gap(18*60+a.m,am(b))?6:18;
  else if(b.amb)b.h=gap(am(a),18*60+b.m)<=gap(am(a),6*60+b.m)?18:6}
 else if(b&&b.amb)b.h=18;
 if(a)start=hm(a);if(b)end=hm(b);
 const s=rest.replace(/(?:ตั้งแต่|เริ่ม(?:งาน|ต้น|ให้บริการ)?|ออก(?:รถ|งาน|จากบ้าน|เดินทาง)?|เวลา|ช่วง|ตอน|ประมาณ|เข้างาน|จาก|\s)*\u0001\s*(?:น\.)?/u,'\u0001').replace(/(?:จน|ไป|กลับ|เลิก|เสร็จ|สิ้นสุด|จบ|งาน|ถึง|เวลา|ตอน|ประมาณ|[-–]|\s)*\u0001\s*(?:น\.)?/gu,' \u0001 ');
 return{date:q.d,start,end,...parts(s)};
}
return{parse};
})();
if(typeof module!=='undefined')module.exports=Voice;
