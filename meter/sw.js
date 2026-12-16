// เปิดแอปได้แม้เน็ตไม่ดี: ขอไฟล์ล่าสุดจากเน็ตก่อน · เน็ตไม่ตอบใน 3 วินาที (สัญญาณอ่อน) หรือไม่มีเน็ต → ใช้ไฟล์ที่เก็บไว้ทันที
// แล้วโหลดไฟล์ใหม่เก็บไว้เบื้องหลังต่อ (เปิดครั้งหน้าได้รุ่นใหม่) · ไม่ยุ่งกับการส่งข้อมูลไป Google
const C='meter-v21';   // เปลี่ยนเลขเมื่อเปลี่ยนรูป/ไอคอน/ไฟล์ในรายการด้านล่าง
const PRE=['./','./manifest.json','./icon-192.png','./hdr.jpg','./fonts/kanit-400-thai.woff2','./fonts/kanit-400-latin.woff2','./fonts/kanit-500-thai.woff2','./fonts/kanit-500-latin.woff2','./fonts/kanit-600-thai.woff2','./fonts/kanit-600-latin.woff2'];
// ตัวสแกนบาร์โค้ดของ iPhone (ไฟล์ใหญ่ ~1 MB · แยกชุด ถ้าโหลดไม่สำเร็จ ชุดหลักยังเก็บได้) → สแกนตอนไม่มีเน็ตได้ แม้ยังไม่เคยสแกนตอนมีเน็ต
const LIB=['./lib/barcode-detector.js','./lib/zxing_reader.wasm'];
const WAIT=3000;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all([c.addAll(PRE).catch(()=>{}),c.addAll(LIB).catch(()=>{})])).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('meter-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin)return;
 const net=fetch(r);
 // เก็บไฟล์ใหม่ลงแคชเสมอ (รวมกรณีที่ส่งไฟล์ในแคชให้หน้าเว็บไปก่อนแล้ว)
 e.waitUntil(net.then(res=>{if(res.ok){const cp=res.clone();return caches.open(C).then(c=>c.put(r,cp))}}).catch(()=>{}));
 e.respondWith(caches.match(r,{ignoreSearch:r.mode==='navigate'}).then(m=>{
  if(!m)return net.catch(()=>caches.match('./').then(x=>x||Response.error()));   // ยังไม่มีในแคช → รอเน็ต
  return Promise.race([net.then(x=>x.ok?x:m,()=>m),new Promise(ok=>setTimeout(()=>ok(m),WAIT))]);
 }));
});
