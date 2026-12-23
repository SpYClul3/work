// ทดสอบแอปในเบราว์เซอร์ (เสียงจำลอง) · ใช้: node borikan/tests/page_test.js
const http=require('http'),fs=require('fs'),path=require('path');const{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('❌ '+m))},eq=(a,b,m)=>{a=JSON.stringify(a);b=JSON.stringify(b);ok(a===b,`${m} ได้ ${a.slice(0,300)} ควรเป็น ${b.slice(0,300)}`)};
(async()=>{
 const srv=http.createServer((q,r)=>{let f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/^\/borikan/,''));if(f.endsWith(path.sep))f+='index.html';
  fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0);
 const url=`http://localhost:${srv.address().port}/borikan/`,br=await chromium.launch({env:{...process.env,LANG:'C.UTF-8',LC_ALL:'C.UTF-8'}}),errs=[];
 const open=async(opt={})=>{const cx=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,acceptDownloads:true,...opt}),p=await cx.newPage();
  p.on('pageerror',e=>errs.push(String(e)));p.setDefaultTimeout(8000);await cx.route('**/fonts.g*',r=>r.abort());
  await p.clock.install({time:new Date('2026-12-23T22:45:00+07:00')});
  await p.addInitScript(()=>{window.said=['สี่ทุ่มครึ่งถึงตีห้า บางนาไปรังสิต ส่งเอกสาร'];
   window.SpeechRecognition=window.webkitSpeechRecognition=class{start(){window.lang=this.lang;const t=window.said.shift();setTimeout(()=>{if(t==='deny'){this.onerror({error:'not-allowed'});this.onend();return}
    this.onstart();if(!t){this.onerror({error:'no-speech'});this.onend();return}this.onresult({results:[[{transcript:t.slice(0,8)}]]});this.onresult({results:[[{transcript:t}]]});this.onend()},20)}stop(){}}});
  await p.goto(url);await p.waitForTimeout(500);return p};
 const store=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('borikan:data')||'null'));
 // เปิดครั้งแรก
 let p=await open();ok(await p.isVisible('#first'),'เห็นกล่องเปิดครั้งแรก');ok(!await p.isVisible('#f'),'วันที่ยังไม่เปิดต้องกรอกไม่ได้');
 await p.click('#skip');ok(!await p.isVisible('#first'),'กดเริ่มใหม่แล้วกล่องหาย');
 // พูดเพื่อกรอก แล้วบันทึก
 await p.click('#open');await p.click('#talkB');await p.waitForTimeout(150);eq(await p.evaluate(()=>window.lang),'th-TH','ฟังภาษาไทย');
 eq([await p.inputValue('#start'),await p.inputValue('#end'),await p.inputValue('#place'),await p.inputValue('#detail')],['22:30','05:00','บางนาไปรังสิต','ส่งเอกสาร'],'เสียงลงช่อง');
 await p.click('#save2');await p.waitForTimeout(100);let d=await store(p);eq(Object.values(d.entries).map(e=>[e.date,e.start,e.end,e.place,e.detail]),[['2026-12-23','22:30','05:00','บางนาไปรังสิต','ส่งเอกสาร']],'บันทึกลงเครื่อง');
 // ไม่ได้ยิน / ไม่อนุญาตไมค์
 await p.evaluate(()=>said.push('','deny'));await p.click('#talkB');await p.waitForTimeout(100);ok(/ไม่ได้ยินเสียง/.test(await p.textContent('#hint')),'บอกว่าไม่ได้ยิน');
 await p.click('#talkB');await p.waitForTimeout(100);ok(/ยังไม่ได้อนุญาต/.test(await p.textContent('#hint')),'บอกว่ายังไม่อนุญาตไมค์');await p.click('#talkX');
 // ข้อความหัวใบ โลโก้ และไฟล์
 await p.fill('#company','บริษัททดสอบ จำกัด');await p.fill('#name','นายทดสอบ ระบบ');await p.locator('#name').blur();
 await p.setInputFiles('#logoFile',path.join(ROOT,'icon-192.png'));await p.waitForTimeout(400);d=await store(p);eq([d.settings.form.company,d.settings.form.name],['บริษัททดสอบ จำกัด','นายทดสอบ ระบบ'],'จำข้อความหัวใบ');ok(d.settings.logo.png.startsWith('iVBOR'),'เก็บโลโก้');
 const get=async(sel)=>{const[w]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);return{name:w.suggestedFilename(),body:fs.readFileSync(await w.path())}};
 let f=await get('#w1');eq(f.name,'บันทึกการให้บริการ ธันวาคม 2569.docx','ชื่อไฟล์ Word');const z=await require('../lib/jszip.min.js').loadAsync(f.body),x=await z.file('word/document.xml').async('string');
 ok(x.includes('บริษัททดสอบ จำกัด')&&x.includes('บางนาไปรังสิต')&&x.includes('นายทดสอบ ระบบ'),'ข้อความใน Word');ok(z.file('word/media/logo.png')&&z.file('word/fonts/font1.odttf'),'โลโก้และฟอนต์ใน Word');
 f=await get('#w2');ok(f.body.subarray(0,5).toString()==='%PDF-'&&f.body.length>3e4,'ไฟล์ PDF');
 // สำรอง แล้วนำเข้าในอีกเครื่อง
 f=await get('#bk');ok(/สำรองล่าสุด 23\/12\/69/.test(await p.textContent('#bmsg')),'บอกวันสำรอง');
 const q=await open();await q.setInputFiles('#inFile',{name:'a.json',mimeType:'application/json',buffer:f.body});await q.waitForTimeout(400);const same=async x=>{const s=await store(x);s.settings.form=Object.fromEntries(Object.entries(s.settings.form).filter(([,v])=>v));return s};eq(await same(q),await same(p),'ย้ายเครื่องแล้วข้อมูลเท่ากัน');
 ok(/นำเข้าแล้ว 1 งาน 1 วันทำงาน/.test(await q.textContent('#state')),'บอกผลนำเข้า');ok(!await q.isVisible('#first'),'นำเข้าแล้วกล่องแรกหาย');eq(await q.inputValue('#company'),'บริษัททดสอบ จำกัด','ชื่อบริษัทตามมา');
 // ไฟล์ผิดและข้อมูลแปลกปลอม
 const put=async(t)=>{await q.setInputFiles('#inFile',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(typeof t==='string'?t:JSON.stringify(t))});await q.waitForTimeout(200);return q.textContent('#bmsg')};
 ok(/นำเข้าไม่สำเร็จ/.test(await put('ไม่ใช่ json')),'ไฟล์เสีย');ok(/ไม่ใช่ไฟล์ของแอปนี้/.test(await put({app:'อื่น',entries:{}})),'ไฟล์แอปอื่น');
 ok(/ข้ามรายการที่ไม่ถูกรูปแบบ 4 รายการ/.test(await put({app:'borikan',entries:{a1:{date:'2026-12-40',start:'08:00',end:'09:00',place:'ก',detail:'ข'},a2:{date:'2026-12-24',start:'25:00',end:'09:00',place:'ก',detail:'ข'},'__proto__x':{date:'2026-12-24',start:'08:00',end:'09:00',place:'ก',detail:'ข'},a4:{date:'2026-12-24',start:'08:00',end:'09:00',place:'<img src=x onerror=alert(1)>',detail:'ข'}},workdays:{'2026-13-01':{}},settings:{logo:{png:'<svg>'}}})),'ข้ามข้อมูลผิดรูปแบบ');
 d=await store(q);eq(Object.keys(d.entries).length,2,'ของเดิมยังอยู่ รวมของใหม่ที่ถูก');ok(d.settings.logo.png.startsWith('iVBOR'),'โลโก้เดิมไม่ถูกทับด้วยของผิด');
 // แก้ ลบ เอากลับ
 await p.locator('#jobs button',{hasText:'แก้ไข'}).first().click();await p.fill('#note','ทางด่วน');await p.click('#save');await p.waitForTimeout(100);eq(Object.values((await store(p)).entries)[0].note,'ทางด่วน','แก้งาน');
 await p.locator('#jobs button',{hasText:'ลบ'}).first().click();await p.waitForTimeout(100);eq(Object.keys((await store(p)).entries).length,0,'ลบงาน');await p.click('#undo');await p.waitForTimeout(100);eq(Object.keys((await store(p)).entries).length,1,'เอางานกลับ');
 // กรอกค้างไว้ โหลดใหม่ยังอยู่ และเปิดได้ตอนไม่มีเน็ต
 await p.fill('#place','ค้างไว้');await p.waitForTimeout(300);await p.reload();await p.waitForTimeout(700);eq(await p.inputValue('#place'),'ค้างไว้','ที่กรอกค้างยังอยู่');
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));await p.reload();await p.waitForTimeout(500);await p.context().setOffline(true);await p.reload();await p.waitForTimeout(700);
 ok(/1 งาน/.test(await p.textContent('#sum')),'เปิดได้ตอนไม่มีเน็ต');ok(await p.locator('#paper canvas').count()===1,'ใบแสดงตอนไม่มีเน็ต');
 // ข้อมูลในเครื่องเสีย: ไม่ทิ้งของเดิม
 const r=await open();await r.evaluate(()=>localStorage.setItem('borikan:data','{เสีย'));await r.reload();await r.waitForTimeout(500);ok(/เปิดไม่ได้/.test(await r.textContent('#state')),'บอกว่าข้อมูลเดิมเปิดไม่ได้');ok(await r.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('borikan:bad:')&&localStorage[k]==='{เสีย')),'เก็บสำเนาของเสียไว้');
 eq(await p.evaluate(()=>document.documentElement.scrollWidth),390,'ไม่ล้นจอมือถือ');eq(errs,[],'ไม่มีข้อผิดพลาดในหน้า');
 await br.close();srv.close();console.log(`ผ่าน ${pass} ไม่ผ่าน ${fail}`);process.exit(fail?1:0);
})();
