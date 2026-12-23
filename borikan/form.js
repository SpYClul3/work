// ใบบันทึกการให้บริการ A4 แนวนอน: ใช้ทั้งใบบนหน้าเว็บและไฟล์ Word
// ระยะทั้งหมดวัดจากใบกระดาษจริง หน่วยมิลลิเมตร (ระยะแนวนอนนับจากขอบซ้ายตาราง)
const WordForm=(()=>{
const FONT='TH SarabunPSK',PT=.35278,LM=11.55,W=273.9,TOP=50.7,HH=6.55,RH=8.18,LH=14*1.327*PT,FULL=17,SIGN=13;
const COLS=[['ลำดับ',11.5,'no',1],['วันที่',21.9,'date',1],['เวลาที่เริ่มให้บริการ',26.2,'start',1],['เวลาสิ้นสุด',26.2,'end',1],
 ['สถานที่/เส้นทางที่ให้บริการ',68.9,'place'],['รายละเอียดการให้บริการ',69.4,'detail'],['หมายเหตุ',49.8,'note']];
const T2='แบบบันทึกการให้บริการประจำเดือน',LX=224.85;
const LOGO={x:253.2,y:10.1,w:30.5,h:14.41};
// ช่องลงชื่อ: c กลางหัวข้อ, s ลงชื่อ [เริ่ม,จบเส้น], n วงเล็บ [เริ่ม,จบเส้น], d วันที่ [เริ่ม,จบเส้น 3 ช่อง]
const SIG=[{t:'ผู้ให้บริการ',k:'name',c:48.4,s:[10.7,83.9],n:[14.7,79.6],d:[14.9,37.2,56.6,79.3]},
 {t:'ผู้ตรวจรับการให้บริการ',k:'checker',c:190,s:[155.9,220.9],n:[158.6,220.9],d:[159.8,181.6,199.7,220.1]}];
const em=(n,pt)=>n*pt*PT,
 LINE={month:LX+em(3.191,15),office:LX+em(1.503,15)}; // เส้นเริ่มต่อจากคำทันทีเหมือนใบจริง

// ---- แบ่งหน้า: หน้าสุดท้าย 13 แถวมีช่องลงชื่อ ถ้างานเกินจะมีใบต่อ 17 แถวนำหน้า
const wt=q=>Math.max(1,(q.lines||1)*LH/RH),sum=a=>a.reduce((s,q)=>s+wt(q),0),E9=1e-6;
function paginate(rows,lines=()=>1){
 const L=rows.map((q,i)=>({...q,no:i+1,lines:lines(q)})),out=[];let i=0;
 while(sum(L.slice(i))>SIGN+E9){
  let u=0,j=i;
  while(j<L.length-1&&u+wt(L[j])<=FULL+E9)u+=wt(L[j++]);
  if(j===i)j++;
  out.push({rows:L.slice(i,j),blank:Math.max(0,Math.floor(FULL-u+E9)),sign:false});i=j;
 }
 const last=L.slice(i);
 out.push({rows:last,blank:Math.max(0,Math.floor(SIGN-sum(last)+E9)),sign:true});
 return out;
}
// ย่อตัวหนังสือที่ยาวเกินเส้น; measure(ข้อความ) = ความกว้างเป็นเท่าของขนาดตัวอักษร
const measure=t=>typeof document==='undefined'?[...t.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g,'')].length*.42:width(t,1)/PT;
const fit=(t,pt,mm)=>{const w=measure(t)*pt*PT;return w<=mm?pt:Math.max(8,Math.floor(pt*mm/w*2)/2)};

// ---- ตำแหน่งข้อความและเส้น สำหรับวาดใบบนหน้าเว็บ: ['t',x,y ฐานอักษร,ขนาด pt,ข้อความ,กลาง] / ['l',x1,x2,y]
function head(o){
 const m=(LINE.month+W)/2,f=(LINE.office+W)/2;
 return[['t',W/2,23.1,fit(o.company||'',18,195),o.company||'',1],['t',W/2,31.7,15,T2,1],
 ['t',LX,39.8,15,'ประจำเดือน'],['l',LINE.month,W,40.7],['t',m,39.8,fit(o.month||'',15,W-LINE.month-1),o.month||'',1],
 ['t',LX,47.8,15,'สำนัก'],['l',LINE.office,W,48.7],['t',f,47.8,fit(o.office||'',15,W-LINE.office-1),o.office||'',1]];
}
function sign(o){ // y นับจากขอบล่างตาราง
 return SIG.flatMap(g=>{const a=g.n[0]+em(.19,14),v=o[g.k]||'',d=g.d,s=em(1.401,14),k=em(.702,14);return[
 ['t',g.c,8.6,14,g.t,1],['t',g.s[0],16.6,14,'ลงชื่อ'],['l',g.s[0]+em(1.658,14),g.s[1],17.5],
 ['t',g.n[0],24,14,'('],['l',a,g.n[1],24.9],['t',(a+g.n[1])/2,24,fit(v,14,g.n[1]-a-1),v,1],['t',g.n[1],24,14,')'],
 ['t',d[0],31.4,14,'วันที่'],['l',d[0]+s,d[1],32.3],['t',d[1]+k/2,31.4,14,'/',1],['l',d[1]+k,d[2],32.3],['t',d[2]+k/2,31.4,14,'/',1],['l',d[2]+k,d[3],32.3]]});
}

// ---- วาดใบลงแคนวาส: ใช้ทั้งภาพตัวอย่างบนหน้าเว็บและไฟล์ PDF จึงตรงกันเสมอ
const CF='THS,Sarabun,sans-serif',PAD=1.2;let pen=null;
const width=(t,pt)=>{pen??=document.createElement('canvas').getContext('2d');pen.font=`100px ${CF}`;return pen.measureText(t).width/100*pt*PT};
const seg=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('th',{granularity:'word'}):null;
const words=t=>seg?[...seg.segment(t)].map(s=>s.segment):t.match(/[\u0e40-\u0e44]?.[\u0e30-\u0e3a\u0e45\u0e47-\u0e4e]*/gu)||[];
function wrap(t,mm){ // ตัดบรรทัดตามคำไทย คำที่ยาวเกินช่องตัดเป็นตัวอักษร
 const out=[];
 for(const l of String(t||'').split('\n')){let cur='';
  for(const w of words(l)){
   if(width((cur+w).trimEnd(),14)<=mm){cur+=w;continue}
   if(cur.trim())out.push(cur.trimEnd());cur=w.trimStart();
   while(width(cur,14)>mm){let n=[...cur].length;const c=[...cur];while(n>1&&width(c.slice(0,n).join(''),14)>mm)n--;while(n<c.length&&n>1&&/[\u0e31\u0e33-\u0e3a\u0e47-\u0e4e]/.test(c[n]))n--;out.push(c.slice(0,n).join(''));cur=c.slice(n).join('')}
  }
  out.push(cur.trimEnd());}
 return out;
}
const cells=(q,less=0)=>COLS.map(c=>c[3]?[String(q[c[2]]??'')]:wrap(q[c[2]],c[1]-2*PAD-less));
// จำนวนบรรทัดที่ใช้แบ่งหน้า เผื่อไว้เล็กน้อยเพราะ Word อาจตัดคำไทยคนละจุด
const lineCount=q=>{const a=cells(q,1.2),b=cells(q,4);return Math.max(1,...a.map((l,i)=>l.length>1?b[i].length:1))};
/** k = พิกเซลต่อมิลลิเมตร; คืนตำแหน่งแถว (มม.) ไว้รับการแตะ */
function paint(c,k,g,o,img){
 const sn=o.snap||1,px=v=>Math.round(v*k/sn)*sn,lw=Math.max(sn,Math.round(.18*k)),hit=[]; // snap: ให้เส้นคมบนจอความละเอียดปกติ
 const tx=(X,y,pt,t,mid)=>{if(!t)return;c.font=`${pt*PT*k}px ${CF}`;c.textAlign=mid?'center':'left';c.fillText(t,(LM+X)*k,y*k)};
 const hl=(a,b,y)=>c.fillRect(px(LM+a),px(y)-(lw>>1),px(LM+b)-px(LM+a)+(lw>>1),lw),vl=(X,a,b)=>c.fillRect(px(LM+X)-(lw>>1),px(a),lw,px(b)-px(a));
 const put=(L,dy)=>L.forEach(e=>e[0]==='l'?hl(e[1],e[2],e[3]+dy):tx(e[1],e[2]+dy,e[3],e[4],e[5]));
 c.fillStyle='#fff';c.fillRect(0,0,px(297),px(210));c.textBaseline='alphabetic';c.imageSmoothingQuality='high';
 if(img)c.drawImage(img,LOGO.x*k,LOGO.y*k,LOGO.w*k,LOGO.h*k);
 c.fillStyle='#bfbfbf';c.fillRect(px(LM),px(TOP),px(LM+W)-px(LM),px(TOP+HH)-px(TOP));c.fillStyle='#000';put(head(o),0);
 let y=TOP,X=0;const ys=[y];
 for(const q of COLS){tx(X+q[1]/2,TOP+HH/2+.2015*12.5*PT,12.5,q[0],1);X+=q[1]}
 y+=HH;ys.push(y);
 for(const q of[...g.rows,...Array(g.blank).fill(null)]){
  const L=q&&cells(q),h=q?Math.max(RH,Math.max(...L.map(a=>a.length))*LH):RH;
  if(q){
   if(o.mark&&o.mark===q.id){c.fillStyle='#e6e6e6';c.fillRect(px(LM),px(y),px(LM+W)-px(LM),px(y+h)-px(y));c.fillStyle='#000'}
   X=0;COLS.forEach((d,i)=>{const n=L[i].length,b=y+h/2-n*LH/2+.865*14*PT;L[i].forEach((t,j)=>tx(d[3]?X+d[1]/2:X+PAD,b+j*LH,14,t,d[3]));X+=d[1]});
   hit.push({id:q.id,y0:y,y1:y+h});
  }
  y+=h;ys.push(y);
 }
 ys.forEach(v=>hl(0,W,v));X=0;vl(0,TOP,y);for(const d of COLS){X+=d[1];vl(X,TOP,y)}
 if(g.sign)put(sign(o),y);
 return hit;
}
/** PDF ภาพคม 300 จุดต่อนิ้ว ไม่ต้องพึ่งฟอนต์ในเครื่อง */
async function pdf(o,img){
 const k=300/25.4,w=Math.round(297*k),h=Math.round(210*k),cv=Object.assign(document.createElement('canvas'),{width:w,height:h}),c=cv.getContext('2d',{willReadFrequently:true});
 const enc=new TextEncoder(),parts=[],at=[];let len=0;const add=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);len+=b.length};
 const obj=(n,d,s)=>{at[n]=len;add(`${n} 0 obj\n${d}\n`);if(s){add('stream\n');add(s);add('\nendstream\n')}add('endobj\n')};
 add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
 const N=o.pages.length,hex='FEFF'+[...`${T2} ${o.month||''}`.trim()].map(s=>s.codePointAt(0).toString(16).padStart(4,'0')).join('').toUpperCase();
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${N}/Kids[${o.pages.map((_,i)=>`${4+i*3} 0 R`).join(' ')}]>>`);obj(3,`<</Title<${hex}>>>`);
 for(let i=0;i<N;i++){
  const n=4+i*3;paint(c,k,o.pages[i],{...o,mark:null,snap:1},img);let data,f;
  if(typeof CompressionStream!=='undefined'){
   const a=c.getImageData(0,0,w,h).data,gray=new Uint8Array(w*h);for(let q=0,j=0;q<gray.length;q++,j+=4)gray[q]=a[j];
   data=new Uint8Array(await new Response(new Blob([gray]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());f='/ColorSpace/DeviceGray/Filter/FlateDecode';
  }else{data=new Uint8Array(await(await new Promise(r=>cv.toBlob(r,'image/jpeg',.92))).arrayBuffer());f='/ColorSpace/DeviceRGB/Filter/DCTDecode'}
  obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 841.89 595.28]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
  const s=enc.encode('q 841.89 0 0 595.28 0 0 cm /I Do Q');obj(n+1,`<</Length ${s.length}>>`,s);
  obj(n+2,`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/BitsPerComponent 8${f}/Length ${data.length}>>`,data);
 }
 const x0=len,M=3+N*3;add(`xref\n0 ${M+1}\n0000000000 65535 f \n`+at.slice(1).map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${M+1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x0}\n%%EOF\n`);
 cv.width=cv.height=1;return new Blob(parts,{type:'application/pdf'});
}

// ---- Word
const T=mm=>Math.round(mm*56.6929),E=mm=>Math.round(mm*36000);
const x=s=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// up = ยกตัวหนังสือขึ้น 2pt ให้เส้นใต้อยู่ต่ำกว่าตัวหนังสือเท่าใบจริง
const r=(t,pt,{u,up}={})=>`<w:r><w:rPr>${up?'<w:position w:val="4"/>':''}<w:sz w:val="${pt*2}"/><w:szCs w:val="${pt*2}"/>${u?'<w:u w:val="single"/>':''}</w:rPr>${t==='\t'?'<w:tab/>':`<w:t xml:space="preserve">${x(t)}</w:t>`}</w:r>`;
const p=(c,{h,tabs,j,br,kn}={})=>`<w:p><w:pPr>${kn?'<w:keepNext/>':''}${br?'<w:pageBreakBefore/>':''}${tabs?`<w:tabs>${[...tabs].sort((a,b)=>a[0]-b[0]).map(([mm,k])=>`<w:tab w:val="${k||'left'}" w:pos="${T(mm)}"/>`).join('')}</w:tabs>`:''}<w:spacing w:before="0" w:after="0" w:line="${h?T(h):240}" w:lineRule="${h?'exact':'auto'}"/>${j?`<w:jc w:val="${j}"/>`:''}</w:pPr>${c}</w:p>`;
const TB='\t',U={u:1},UP={up:1},UU={u:1,up:1};
const logo=n=>`<w:r><w:rPr><w:noProof/></w:rPr><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${1024*n}" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${E(LOGO.x)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${E(LOGO.y)}</wp:posOffset></wp:positionV><wp:extent cx="${E(LOGO.w)}" cy="${E(LOGO.h)}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${n}" name="โลโก้ ${n}" descr="โลโก้บริษัทจากหัวใบ"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E(LOGO.w)}" cy="${E(LOGO.h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
const cell=(c,t,hd)=>`<w:tc><w:tcPr><w:tcW w:w="${T(c[1])}" w:type="dxa"/>${hd?'<w:shd w:val="clear" w:color="auto" w:fill="BFBFBF"/>':''}<w:vAlign w:val="center"/></w:tcPr>${String(t??'').split('\n').map(l=>p(l?r(l,hd?12.5:14):'',{j:hd||c[3]?'center':''})).join('')}</w:tc>`;
const row=(q,hd)=>`<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${T(hd?HH:RH)}" w:hRule="atLeast"/>${hd?'<w:tblHeader/>':''}</w:trPr>${COLS.map(c=>cell(c,hd?c[0]:q[c[2]],hd)).join('')}</w:tr>`;
const value=(v,pt,mm)=>r(TB,pt,U)+(v?r(v,fit(v,pt,mm),UU):'')+r(TB,pt,U);
function doc(o){
 const has=!!o.logo,B=['top','left','bottom','right','insideH','insideV'].map(b=>`<w:${b} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('');
 const body=o.pages.map((g,i)=>
  p((has?logo(i+1):'')+(o.company?r(o.company,fit(o.company,18,195)):''),{h:11.94,j:'center',br:i>0})
  +p(r(T2,15),{h:8.13,j:'center'})
  +p(r(TB,15)+r('ประจำเดือน',15,UP)+value(o.month,15,W-LINE.month-1),{h:8.8,tabs:[[LX],[(LINE.month+W)/2,'center'],[W,'right']]})
  +p(r(TB,15)+r('สำนัก',15,UP)+value(o.office,15,W-LINE.office-1),{h:8,tabs:[[LX],[(LINE.office+W)/2,'center'],[W,'right']]})
  +`<w:tbl><w:tblPr><w:tblW w:w="${COLS.reduce((a,c)=>a+T(c[1]),0)}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${B}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="68" w:type="dxa"/><w:right w:w="68" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${COLS.map(c=>`<w:gridCol w:w="${T(c[1])}"/>`).join('')}</w:tblGrid>${row({},1)}${g.rows.map(q=>row(q)).join('')}${row({}).repeat(g.blank)}</w:tbl>`
  +(g.sign?
   p(SIG.map(s=>r(TB,14)+r(s.t,14)).join(''),{h:10.81,kn:1,tabs:SIG.map(s=>[s.c,'center'])})
   +p(SIG.map(s=>r(TB,14)+r('ลงชื่อ ',14,UP)+r(TB,14,U)).join(''),{h:8.7,kn:1,tabs:SIG.flatMap(s=>s.s.map(v=>[v]))})
   +p(SIG.map(s=>r(TB,14)+r('(',14,UP)+value(o[s.k],14,s.n[1]-s.n[0]-2)+r(')',14,UP)).join(''),{h:7.4,kn:1,tabs:SIG.flatMap(s=>[[s.n[0]],[(s.n[0]+em(.19,14)+s.n[1])/2,'center'],[s.n[1]]])})
   +p(SIG.map(s=>r(TB,14)+r('วันที่ ',14,UP)+r(TB,14,U)+r(' / ',14,UP)+r(TB,14,U)+r(' / ',14,UP)+r(TB,14,U)).join(''),{h:7.4,tabs:SIG.flatMap(s=>s.d.map(v=>[v]))})
  :'')).join('')+(o.pages.at(-1).sign?'':'<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>');
 return`<w:document ${NS}><w:body>${body}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="${T(14)}" w:right="${T(LM)}" w:bottom="340" w:left="${T(LM)}" w:header="284" w:footer="200" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
const O='http://schemas.openxmlformats.org/',NS=`xmlns:w="${O}wordprocessingml/2006/main" xmlns:r="${O}officeDocument/2006/relationships" xmlns:wp="${O}drawingml/2006/wordprocessingDrawing" xmlns:a="${O}drawingml/2006/main" xmlns:pic="${O}drawingml/2006/picture"`;
const KEY='6F2C1B7A-3D54-4E8B-9A61-C0D7E5F8A213';
// ฝังฟอนต์ตามมาตรฐาน OOXML: สลับ 32 ไบต์แรกด้วยรหัส GUID กลับหลัง
function obfuscate(b64){
 const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),k=KEY.replace(/-/g,'').match(/../g).map(h=>parseInt(h,16)).reverse();
 for(let i=0;i<32;i++)b[i]^=k[i%16];return b;
}
/** o = {pages, month, company, office, name, checker, logo:base64 png, font:base64 ttf} */
function build(Zip,o,type){
 const z=new Zip(),f=(n,c)=>z.file(n,'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+c,{createFolders:false}),
  rel=a=>`<Relationships xmlns="${O}package/2006/relationships">${a.map(([id,t,g])=>`<Relationship Id="${id}" Type="${O}${t}" Target="${g}"/>`).join('')}</Relationships>`,
  R='officeDocument/2006/relationships/',CT='application/vnd.openxmlformats-officedocument.';
 f('[Content_Types].xml',`<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="odttf" ContentType="${CT}obfuscatedFont"/><Override PartName="/word/document.xml" ContentType="${CT}wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="${CT}wordprocessingml.settings+xml"/><Override PartName="/word/fontTable.xml" ContentType="${CT}wordprocessingml.fontTable+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
 f('_rels/.rels',rel([['rId1',R+'officeDocument','word/document.xml'],['rId2','package/2006/relationships/metadata/core-properties','docProps/core.xml']]));
 f('docProps/core.xml',`<cp:coreProperties xmlns:cp="${O}package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${T2}${o.month?' '+x(o.month):''}</dc:title></cp:coreProperties>`);
 f('word/_rels/document.xml.rels',rel([['rId1',R+'styles','styles.xml'],['rId2',R+'settings','settings.xml'],['rId3',R+'fontTable','fontTable.xml'],...(o.logo?[['rIdLogo',R+'image','media/logo.png']]:[])]));
 f('word/styles.xml',`<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${FONT}" w:eastAsia="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="th-TH"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`);
 f('word/settings.xml',`<w:settings ${NS}><w:zoom w:percent="100"/>${o.font?'<w:embedTrueTypeFonts/>':''}<w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:themeFontLang w:val="en-US" w:bidi="th-TH"/></w:settings>`);
 f('word/fontTable.xml',`<w:fonts ${NS}><w:font w:name="${FONT}"><w:altName w:val="TH Sarabun New"/><w:panose1 w:val="020B0500040200020003"/><w:charset w:val="DE"/><w:family w:val="swiss"/><w:pitch w:val="variable"/><w:sig w:usb0="A100006F" w:usb1="5000205A" w:usb2="00000000" w:usb3="00000000" w:csb0="60010183" w:csb1="80000000"/>${o.font?`<w:embedRegular r:id="rId1" w:fontKey="{${KEY}}"/>`:''}</w:font></w:fonts>`);
 if(o.font){f('word/_rels/fontTable.xml.rels',rel([['rId1',R+'font','fonts/font1.odttf']]));z.file('word/fonts/font1.odttf',obfuscate(o.font),{createFolders:false})}
 if(o.logo)z.file('word/media/logo.png',o.logo,{base64:true,createFolders:false});
 f('word/document.xml',doc(o));
 return z.generateAsync({type,compression:'DEFLATE',mimeType:CT+'wordprocessingml.document'});
}
return{build,paginate,paint,pdf,lineCount};
})();
if(typeof module!=='undefined')module.exports=WordForm;
