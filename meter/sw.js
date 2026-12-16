// เปิดแอปได้แม้เน็ตไม่ดี: ใช้ไฟล์ล่าสุดจากเน็ตก่อน ไม่มีเน็ตใช้ไฟล์ที่เก็บไว้ (ไม่ยุ่งกับการส่งข้อมูลไป Google)
const P='meter-v';   // ชื่อแคชของแอปนี้ขึ้นต้นด้วย P เท่านั้น (เว็บเดียวกันมีหลายแอป ห้ามลบแคชของแอปอื่น)
const C=P+'18';   // เปลี่ยนเลขเมื่อแก้ไฟล์ใดก็ตามในโฟลเดอร์นี้
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./manifest.json','./icon-192.png','./hdr.jpg','./fonts/kanit-400-thai.woff2','./fonts/kanit-400-latin.woff2','./fonts/kanit-500-thai.woff2','./fonts/kanit-500-latin.woff2','./fonts/kanit-600-thai.woff2','./fonts/kanit-600-latin.woff2'])).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(P)&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{})}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./'))))});
