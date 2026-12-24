// เปิดแอปได้แม้เน็ตไม่ดี: ใช้ไฟล์ล่าสุดจากเน็ตก่อน ถ้าไม่มีเน็ต (หรือเน็ตไม่ตอบใน 3 วิ) ใช้ไฟล์ที่เก็บไว้ (ไม่ยุ่งกับการส่งข้อมูลไป Google)
const C='rb-'+"1798114304814";
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./manifest.json','./icon-192.png'])).catch(()=>{}));self.skipWaiting()});
const F='rb-fonts-1',NT=3000;   // ฟอนต์ Kanit เก็บไว้ในเครื่อง → ตัวอักษรเหมือนเดิมทุกครั้ง แม้เน็ตไม่ดี
// (v67) ลบเฉพาะแคชเก่าของแอปนี้ (ขึ้นต้น rb-) ไม่ลบของแอปอื่นที่อยู่เว็บเดียวกัน (เช่น แอปเปลี่ยนมิเตอร์)
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>/^rb-/.test(k)&&k!==C&&k!==F).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.open(F).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone()).catch(()=>{});return res}))).catch(()=>fetch(r)));return}
 if(u.origin!==location.origin)return;
 if(/version\.json$/.test(u.pathname))return;   // ไฟล์เช็กรุ่นใหม่ (ถามเน็ตตรงทุกครั้ง ไม่เก็บสะสม)
 // (v69) สัญญาณอ่อน: เน็ตยังไม่ตอบใน 3 วิ → เปิดด้วยไฟล์ที่เก็บไว้ก่อน (ไม่ต้องรอไฟล์ ~600 KB) · ไฟล์จากเน็ตที่มาทีหลังเก็บไว้ใช้รอบหน้า
 //   รุ่นใหม่ยังมาตามเดิม: หน้าเว็บเช็ก version.json (ไม่ผ่านแคช) แล้วบอกให้โหลดใหม่ · ไม่มีไฟล์ในเครื่อง = รอเน็ตเหมือนเดิม
 let saved=null;const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();saved=caches.open(C).then(c=>c.put(r,cp)).catch(()=>{})}return res});
 e.waitUntil(net.then(()=>saved,()=>{}));
 e.respondWith(new Promise(ok=>{let done=false;const go=x=>{if(!done){done=true;ok(x)}};
  const t=setTimeout(()=>{caches.match(r).then(m=>{if(m)go(m)}).catch(()=>{})},NT);
  net.then(res=>{clearTimeout(t);go(res)},()=>{clearTimeout(t);caches.match(r).then(m=>m||caches.match('./')).then(m=>go(m||Response.error()),()=>go(Response.error()))})}))});
