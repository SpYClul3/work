// เปิดแอปได้แม้ไม่มีเน็ต: ใช้ไฟล์ล่าสุดจากเน็ตก่อน ไม่มีเน็ตใช้ไฟล์ที่เก็บไว้ (ข้อมูลงานอยู่ใน localStorage ไม่ผ่านไฟล์นี้)
const C='borikan-v2';   // เปลี่ยนเลขเมื่อเปลี่ยนรายชื่อไฟล์ในชุดด้านล่าง
const CORE=['./','./form.js','./voice.js','./platform.js','./font.js','./brand.js','./lib/jszip.min.js','./manifest.json','./icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
// ลบเฉพาะแคชเก่าของแอปนี้ แอปอื่นบนโดเมนเดียวกันใช้แคชร่วมที่นี่
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('borikan-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const keep=res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,cp)).catch(()=>{}))}return res};
 if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(keep)));return}
 if(u.origin!==location.origin)return;
 e.respondWith(fetch(r.mode==='navigate'?r.url:r,{cache:'no-cache'}).then(keep).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./'):Response.error()))))});
