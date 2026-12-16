/**
 * บันทึกงานเปลี่ยนมิเตอร์ / งานติดตั้งไฟใหม่ — เซิร์ฟเวอร์ (Google Apps Script) · เวอร์ชัน 2
 *
 * วิธีติดตั้ง / อัปเดต (มีรูปประกอบและปุ่มคัดลอกโค้ด): https://spyclul3.github.io/work/meter/setup.html
 *  1) Google Sheet → ส่วนขยาย → Apps Script → ลบโค้ดเดิม → วางโค้ดนี้ทั้งหมด → บันทึก
 *  2) เลือกฟังก์ชัน setup → เรียกใช้ → อนุญาตสิทธิ์ → ดู "รหัสทีม" ในบันทึกการดำเนินการด้านล่าง
 *  3) ทำให้ใช้งานได้ → การทำให้ใช้งานได้รายการใหม่ → เว็บแอป
 *     ดำเนินการในฐานะ: ฉัน · ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน → คัดลอกลิงก์ที่ลงท้าย /exec
 *     (อัปเดตโค้ดภายหลัง: กด setup อีกครั้ง แล้ว ทำให้ใช้งานได้ → จัดการการทำให้ใช้งานได้ → ✏️ → เวอร์ชันใหม่)
 *
 * รหัสลับทุกตัวเก็บใน Script Properties (⚙️ การตั้งค่าโปรเจกต์ → พร็อพเพอร์ตี้ของสคริปต์) — วางโค้ดใหม่ทับได้ ไม่ต้องใส่รหัสซ้ำ
 *   TEAM_KEY            รหัสทีม (บังคับ · กด setup แล้วระบบสร้างให้ 6 หลัก · เปลี่ยนได้ด้วย NEW_KEYS + saveKeys ด้านล่าง)
 *   GEMINI_KEY          (ไม่บังคับ) รหัส AI ของปุ่ม 📷 สแกนใบสั่งงาน/หน้ามิเตอร์ — ใช้รหัสเดียวกับแอปศิวภัทรได้
 *   LINE_TOKEN, LINE_TO (ไม่บังคับ) ส่งสรุปงานเข้ากลุ่ม LINE ทุกวัน — คัดลอกค่าจากโปรเจกต์แอปศิวภัทรได้ แล้วกด setupDaily
 *   DEVICE_SECRET       ระบบสร้างเอง (ห้ามแก้/ห้ามส่งให้ใคร) ใช้เซ็น "บัตรเครื่อง" ของเครื่องที่ใส่รหัสทีมถูกแล้ว — ลบทิ้ง = ทุกเครื่องได้บัตรใหม่เองตอนเปิดแอป
 *   (ชื่อแบบแอปศิวภัทร KEY_GEMINI_KEY / KEY_LINE_TOKEN ก็อ่านได้ · รหัสทีมใช้ชื่อ TEAM_KEY — ถ้ามี KEY_TEAM_KEY ด้วย ระบบใช้ TEAM_KEY)
 */

// ===== ตั้ง/เปลี่ยนรหัส (แบบเดียวกับแอปศิวภัทร) =====
// 1) พิมพ์รหัสใหม่ระหว่าง '' เช่น TEAM_KEY: '2468' → 💾 บันทึก
// 2) เลือกฟังก์ชัน saveKeys (แถบด้านบน) → ▷ เรียกใช้ → ดูผลใน "บันทึกการดำเนินการ"
// 3) ลบรหัสออกให้เหลือ '' → 💾 บันทึก (ระบบจำไว้แล้ว · ไม่ต้องทำให้ใช้งานได้ใหม่)
// เปลี่ยน TEAM_KEY แล้ว ทุกเครื่องจะถูกถามรหัสใหม่ตอนเปิดแอป
// ⚠️ ไฟล์ต้นฉบับอยู่บน GitHub แบบสาธารณะ: ใส่รหัสเฉพาะในหน้า Apps Script ของคุณเอง และอย่าส่งโค้ดที่มีรหัสให้ใคร
var NEW_KEYS = { TEAM_KEY: '', GEMINI_KEY: '', LINE_TOKEN: '', LINE_TO: '' };

function saveKeys() {
  var res = saveKeys_(), out = res.slice();
  if (!out.length) out.push("(ยังไม่มีค่าใหม่ใน NEW_KEYS — พิมพ์รหัสระหว่าง '' แล้วกด 💾 บันทึก ก่อนเรียกใช้ saveKeys)");
  var tk = prop_('TEAM_KEY');
  out.push('🔒 รหัสทีมตอนนี้: ' + (tk || '(ยังไม่มี — กดเรียกใช้ setup)'));
  ['GEMINI_KEY', 'LINE_TOKEN', 'LINE_TO'].forEach(function (k) { out.push('· ' + k + ' ตอนนี้: ' + mask_(prop_(k))); });
  var done = res.some(function (s) { return s.indexOf('✅') === 0; });
  Logger.log(out.concat(keyWarn_(), done ? ["เสร็จแล้ว — ลบรหัสออกจาก NEW_KEYS ให้เหลือ '' แล้วกด 💾 บันทึก (ไม่ต้องทำให้ใช้งานได้ใหม่)"] : []).join('\n'));
}

// เก็บค่าที่พิมพ์ไว้ใน NEW_KEYS ลง Script Properties · คืนข้อความผลลัพธ์ (ว่าง = ไม่มีค่าใหม่)
function saveKeys_() {
  var p = PropertiesService.getScriptProperties(), out = [];
  Object.keys(NEW_KEYS).forEach(function (k) {
    var v = String(NEW_KEYS[k] || '').trim();
    if (!v) return;
    if (k === 'TEAM_KEY' && v.length < 4) { out.push('❌ รหัสทีมต้องยาวอย่างน้อย 4 ตัว (แนะนำ 6 ตัวขึ้นไป) — ยังไม่ได้เปลี่ยน'); return; }
    p.setProperty(k, v);
    p.deleteProperty('KEY_' + k);   // เหลือชื่อเดียว ไม่ให้ชื่อแบบแอปศิวภัทรค้างอยู่แล้วสับสน
    if (k === 'TEAM_KEY') {
      CacheService.getScriptCache().remove('BADKEY');   // ล้างตัวนับใส่ผิด → รหัสใหม่ใช้ได้ทันที ไม่โดนพัก
      out.push('✅ เปลี่ยนรหัสทีมเป็น: ' + v + '   ← ส่งให้ทีม (ทุกเครื่องจะถูกถามรหัสใหม่ตอนเปิดแอป)');
    } else out.push('✅ บันทึก ' + k + ' = ' + mask_(v));
  });
  return out;
}

// มี KEY_TEAM_KEY (เพิ่มเองในหน้าการตั้งค่า) ที่ค่าไม่ตรงกับ TEAM_KEY → บอกว่าระบบใช้ตัวไหน
function keyWarn_() {
  var p = PropertiesService.getScriptProperties();
  var a = String(p.getProperty('TEAM_KEY') || '').trim(), b = String(p.getProperty('KEY_TEAM_KEY') || '').trim();
  return a && b && a !== b ? ['⚠️ มี KEY_TEAM_KEY ที่ค่าไม่ตรงกับ TEAM_KEY — แอปนี้ใช้ TEAM_KEY (ลบแถว KEY_TEAM_KEY ทิ้งได้ · ถ้าจะใช้รหัสนั้น ใส่ใน NEW_KEYS แล้วกด saveKeys)'] : [];
}

function mask_(v) {
  v = String(v || '');
  if (!v) return '(ว่าง)';
  return (v.length > 10 ? v.slice(0, 4) + '…' + v.slice(-3) : v.slice(0, 2) + '…') + ' (' + v.length + ' ตัว)';
}

var VER = 6;
var TZ = 'Asia/Bangkok';
var SHEET = 'งานเปลี่ยนมิเตอร์', LOG_SHEET = 'ประวัติการแก้ไข', TEAM_SHEET = 'ผู้ปฏิบัติงาน';
var TYPES = ['งานเปลี่ยนมิเตอร์', 'งานติดตั้งไฟใหม่'];
var STATUSES = ['เสร็จแล้ว', 'ยังไม่เสร็จ', 'นัดใหม่', 'ติดปัญหา'];
var COMPANIES = ['ณภัทร', 'สุเทพ', 'อวจร'];
var TRIPS = ['100', '200', '300', '400', '500', '600', '700', '800', '900', '42', '37'];
var SIZES = ['5(15)A', '15(45)A', '30(100)A', '50(150)A'];   // ขนาดเครื่องวัดของการไฟฟ้านครหลวง
var PHASES = ['1 เฟส', '3 เฟส'];
var DEFAULT_WORKERS = ['แจ็ค', 'บาส', 'เดียร์', 'ไมค์', 'เชษ', 'ก๊อต', 'เนส', 'เปรี้ยว'];
var MAX_PHOTOS = 10;
var BACKUP_HOUR = 2, BACKUP_DAYS = 30;   // สำรองข้อมูลทุกคืนตี 2 · เก็บไฟล์สำรองไว้ 30 วัน
var SUMMARY_HOUR = 18;   // ส่งสรุปเข้า LINE ทุกวันเวลานี้ (เปลี่ยนแล้วกด setupDaily ใหม่)

// คอลัมน์ในชีต: อ่าน/เขียนตาม "ชื่อหัวคอลัมน์" — ชีตเวอร์ชันเก่าจะถูกเพิ่มคอลัมน์ใหม่ต่อท้ายให้เอง ข้อมูลเดิมไม่หาย
// (ย้ายคอลัมน์ หรือเพิ่มคอลัมน์ของตัวเองในชีตได้ แต่ห้ามเปลี่ยนชื่อหัวคอลัมน์)
var COLS = [
  ['id', 'ID'], ['type', 'ประเภทงาน'], ['status', 'สถานะ'], ['company', 'บริษัท'], ['trip', 'ทริปงาน'],
  ['order', 'เลขที่ใบสั่งงาน'], ['meter', 'เครื่องวัดเลขที่'], ['reading', 'หน่วยที่อ่านได้'],
  ['newMeter', 'เครื่องวัดใหม่'], ['newReading', 'หน่วยเครื่องใหม่'], ['size', 'ขนาดมิเตอร์'], ['phase', 'เฟส'],
  ['customer', 'ชื่อผู้ใช้ไฟ'], ['house', 'บ้านเลขที่'], ['phone', 'เบอร์โทร'], ['worker', 'ผู้ปฏิบัติงาน'],
  ['date', 'วันที่ปฏิบัติงาน'], ['appt', 'วันที่นัด'], ['note', 'หมายเหตุ'], ['photos', 'รูป'],
  ['by', 'ผู้บันทึก'], ['at', 'เวลาบันทึก'], ['edited', 'แก้ไขล่าสุด']
];
var KEYS = COLS.map(function (c) { return c[0]; });
var NOTES = {   // คำอธิบายที่หัวคอลัมน์ (เอาเมาส์ชี้ในชีตจะเห็น)
  status: 'เสร็จแล้ว / ยังไม่เสร็จ / นัดใหม่ / ติดปัญหา\nว่าง = เสร็จแล้ว (ข้อมูลก่อนมีช่องสถานะ)',
  order: 'เลขที่ใบสั่งงานของการไฟฟ้านครหลวง (ถ้ามี)',
  meter: 'งานเปลี่ยนมิเตอร์ = เลขเครื่องเดิม (ตามใบสั่งงาน)\nงานติดตั้งไฟใหม่ = เลขเครื่องที่ติดตั้ง',
  reading: 'งานเปลี่ยนมิเตอร์ = หน่วยสุดท้ายของเครื่องเดิม\nงานติดตั้งไฟใหม่ = หน่วยเริ่มต้นของเครื่องที่ติดตั้ง',
  newMeter: 'เฉพาะงานเปลี่ยนมิเตอร์: เลขเครื่องที่ติดตั้งแทน',
  newReading: 'เฉพาะงานเปลี่ยนมิเตอร์: หน่วยเริ่มต้นของเครื่องใหม่',
  appt: 'วันที่นัดเข้าไปใหม่ (เฉพาะสถานะ นัดใหม่)',
  photos: 'รหัสไฟล์รูปใน Google Drive (โฟลเดอร์ รูปงานเปลี่ยนมิเตอร์ / ปี พ.ศ. / เดือน) คั่นด้วย ,'
};

// ===== กด "เรียกใช้" ฟังก์ชันนี้ในหน้า Apps Script: สร้าง/อัปเดตตาราง + สร้างรหัสทีม + ขอสิทธิ์ =====
function setup() {
  HM_ = null;
  cols_(sheet_());
  logSheet_();
  teamSheet_();
  folder_();
  tokSecret_();   // ความลับสำหรับเซ็นบัตรเครื่อง (สร้างครั้งเดียว)
  var bk = ensureBackup_(true);
  var saved = saveKeys_();   // พิมพ์รหัสไว้ใน NEW_KEYS แล้วกด setup ก็ได้ผลเหมือน saveKeys
  var key = prop_('TEAM_KEY'), made = false;
  if (!key) {
    key = String(100000 + Math.floor(Math.random() * 900000));
    PropertiesService.getScriptProperties().setProperty('TEAM_KEY', key);
    made = true;
  }
  Logger.log(saved.concat([
    '✅ ตั้งค่าเสร็จแล้ว (เซิร์ฟเวอร์เวอร์ชัน ' + VER + ')',
    '🔒 รหัสทีม: ' + key + (made ? '   ← สร้างให้ใหม่' : '') + '   (ทุกเครื่องใส่ครั้งแรกครั้งเดียว)',
    "    เปลี่ยนรหัส: พิมพ์รหัสใหม่ใน NEW_KEYS (บรรทัดบน ๆ ของโค้ดนี้) → 💾 บันทึก → เลือกฟังก์ชัน saveKeys → ▷ เรียกใช้"
  ], keyWarn_(), [
    prop_('GEMINI_KEY') ? '🤖 AI สแกนใบสั่งงาน: มีรหัสแล้ว (กด testAI เพื่อลอง)' : '🤖 AI สแกนใบสั่งงาน: ยังไม่ได้ตั้ง GEMINI_KEY (ไม่บังคับ)',
    prop_('LINE_TOKEN') && prop_('LINE_TO') ? '💬 LINE: มีรหัสแล้ว — กด setupDaily เพื่อส่งสรุปทุกวัน ' + SUMMARY_HOUR + ':00 น.' : '💬 LINE: ยังไม่ได้ตั้ง LINE_TOKEN / LINE_TO (ไม่บังคับ)',
    bk.on ? '💾 สำรองข้อมูล: อัตโนมัติทุกคืนประมาณ ' + BACKUP_HOUR + ':00 น. (เก็บ ' + BACKUP_DAYS + ' วัน · โฟลเดอร์ ' + BACKUP_FOLDER + ')' : '💾 สำรองข้อมูล: ตั้งเวลาไม่ได้ — ' + bk.err,
    'ขั้นต่อไป: ครั้งแรก → ทำให้ใช้งานได้ → เว็บแอป · ถ้าเคยทำแล้ว ไม่ต้องทำอะไรต่อ (ระบบอัปเดตเวอร์ชันให้เอง)'
  ]).join('\n'));
  return key;
}

// อ่านรหัสลับจาก Script Properties (รองรับชื่อแบบแอปศิวภัทร KEY_xxx)
function prop_(name) {
  var p = PropertiesService.getScriptProperties();
  return String(p.getProperty(name) || p.getProperty('KEY_' + name) || '').trim();
}

function doGet() {
  return out_({ ok: true, data: { app: 'meter', ver: VER } });
}

// คำสั่งที่หน้าเว็บเรียกได้ (ต้องผ่านรหัสทีมก่อนทุกครั้ง)
var API_ = { backup: backupFromApp_, list: list_, save: save_, remove: remove_, addWorker: addWorker_, removeWorker: removeWorker_, renameWorker: renameWorker_, scan: scan_, lineTest: lineTest_, status: status_ };
var WRITE_ = { backup: 1, save: 1, remove: 1, addWorker: 1, removeWorker: 1, renameWorker: 1 };

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'ข้อมูลไม่ถูกต้อง' }); }
  HM_ = null;
  var bad = checkKey_(req.key, req.tok);
  if (bad) return out_(bad);
  var tok = '';
  try { if (!tokId_(req.tok)) tok = tokMake_(); } catch (x) {}   // รหัสถูกแต่ยังไม่มีบัตรเครื่อง (หรือบัตรใช้ไม่ได้) → ออกบัตรใหม่ให้
  var res = run_(req);
  if (tok) res.tok = tok;
  return out_(res);
}
function run_(req) {
  var fn = API_[req.fn];
  if (!fn) return { ok: false, unknownFn: true, error: 'ไม่รู้จักคำสั่ง "' + clean_(req.fn, 30) + '" (โค้ดในแอปกับใน Apps Script อาจคนละเวอร์ชัน)' };
  var lock = null;
  try {
    if (WRITE_[req.fn] && !SELF_LOCK_[req.fn]) { lock = LockService.getScriptLock(); if (!lock.tryLock(LOCK_MS)) throw busy_(); }
    return { ok: true, data: fn(req.args || {}, clean_(req.who, 60) || 'ไม่ระบุ') };
  } catch (x) {
    var msg = String(x && x.message || x);
    return { ok: false, error: msg, conflict: !!(x && x.conflict), retry: !!(x && x.retry) || transient_(msg) };
  } finally {
    if (lock) { try { lock.releaseLock(); } catch (x) {} }
  }
}
var LOCK_MS = 20000;
var SELF_LOCK_ = { save: 1 };   // save ล็อกเอง (อัปโหลดรูปนอกล็อก ไม่ให้เครื่องอื่นต้องรอนาน)
function busy_() {
  var e = new Error('มีคนกำลังบันทึกงานอยู่หลายเครื่องพร้อมกัน — ระบบจะส่งให้ใหม่เอง');
  e.retry = true;
  return e;
}
// ข้อผิดพลาดชั่วคราวของ Google (ลองใหม่ภายหลังได้ ไม่ใช่ข้อมูลผิด)
function transient_(msg) {
  return /Lock timeout|timed out|timeout|server error|Service error|Internal error|too many times|temporarily|unavailable|try again|Rate Limit|Address unavailable/i.test(String(msg || ''));
}

// รหัสทีมบังคับ · กันคนนอกสุ่มเดารหัส:
//  - เครื่องที่ใส่รหัสถูกแล้ว ได้ "บัตรเครื่อง" (tok) ที่เซิร์ฟเวอร์เซ็นไว้ → ส่งมาพร้อมรหัสทุกครั้ง ไม่โดนพักแม้มีคนอื่นใส่ผิด
//  - คำขอที่ไม่มีบัตรเครื่อง: ใส่ผิดรวมกันเกิน 20 ครั้งใน 10 นาที → พักไว้ 10 นาที (นับแบบล็อก ไม่นับพลาด)
//  - บัตรเครื่องใบไหนใส่รหัสผิดเกิน 20 ครั้งใน 10 นาที → ใบนั้นใช้ไม่ได้ชั่วคราว (ไปใช้กฎแบบไม่มีบัตร)
var BAD_MAX = 20, BAD_SECS = 600;
function checkKey_(k, tok) {
  var key = prop_('TEAM_KEY');
  if (!key) return { ok: false, noKey: true, error: 'ยังไม่ได้ตั้งรหัสทีม — เจ้าของ Google Sheet ต้องเปิดหน้า Apps Script แล้วกดเรียกใช้ setup 1 ครั้ง' };
  var given = String(k == null ? '' : k).trim();
  if (!given) return { ok: false, badKey: true, needKey: true, error: 'กรุณาใส่รหัสทีม' };  // ยังไม่ได้ใส่ (เปิดแอปครั้งแรก) ไม่นับว่าใส่ผิด
  var c = CacheService.getScriptCache(), tid = tokId_(tok), slot = tid ? 'BADKEY_T_' + tid : 'BADKEY';
  if (tid && Number(c.get(slot) || 0) >= BAD_MAX) { tid = ''; slot = 'BADKEY'; }   // บัตรนี้ใส่ผิดบ่อยเกิน → ใช้กฎแบบไม่มีบัตร
  if (tid && given === key) return null;   // เครื่องที่มีบัตร + รหัสถูก → ผ่านเสมอ ไม่ต้องรอล็อก
  var lock = cntLock_();
  if (!lock.tryLock(5000)) return { ok: false, retry: true, error: 'ระบบกำลังยุ่ง — ลองใหม่อีกครั้ง' };
  var bad;
  try {
    var n = Number(c.get(slot) || 0);
    if (!tid && n >= BAD_MAX) return { ok: false, locked: true, error: 'มีการใส่รหัสทีมผิดหลายครั้ง ระบบพักไว้ 10 นาที — รอสักครู่แล้วลองใหม่' };
    bad = given !== key;
    if (bad) c.put(slot, String(n + 1), BAD_SECS);
  } finally { lock.releaseLock(); }
  if (!bad) return null;
  Utilities.sleep(700);
  return { ok: false, badKey: true, error: 'รหัสทีมไม่ถูกต้อง' };
}
// ล็อกสั้น ๆ สำหรับตัวนับใส่รหัสผิด — ใช้ล็อกของไฟล์ Sheet (คนละตัวกับล็อกตอนบันทึกงาน จะได้ไม่ต้องรอกัน)
function cntLock_() {
  var l = null;
  try { l = LockService.getDocumentLock(); } catch (e) {}
  return l || LockService.getScriptLock();
}

// ===== บัตรเครื่อง (device token) = รหัสสุ่ม + "." + ลายเซ็น HMAC-SHA256 (ความลับสร้างเองครั้งเดียว เก็บใน Script Properties) =====
function b64u_(bytes) { return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, ''); }
function tokSecret_() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty('DEVICE_SECRET');
  if (s) return s;
  var lock = cntLock_();   // กันสองคำขอแรกสร้างความลับคนละค่าพร้อมกัน (ปกติ setup สร้างไว้แล้ว)
  if (!lock.tryLock(5000)) return '';
  try {
    s = p.getProperty('DEVICE_SECRET');
    if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('DEVICE_SECRET', s); }
  } finally { lock.releaseLock(); }
  return s;
}
function tokSig_(id, sec) { return b64u_(Utilities.computeHmacSha256Signature(id, sec)); }
// ออกบัตรใหม่ ('' = ยังออกไม่ได้ตอนนี้ ไว้รอบหน้า)
function tokMake_() {
  var sec = tokSecret_(), id = Utilities.getUuid().replace(/-/g, '');
  return sec ? id + '.' + tokSig_(id, sec) : '';
}
// คืนรหัสบัตร (ส่วนหน้า) ถ้าลายเซ็นถูก · ไม่ถูก/ไม่มี = ''
function tokId_(t) {
  var m = /^([0-9a-f]{32})\.([A-Za-z0-9_-]{40,50})$/.exec(String(t || ''));
  var sec = m && PropertiesService.getScriptProperties().getProperty('DEVICE_SECRET');
  if (!sec) return '';
  var want = tokSig_(m[1], sec), got = m[2], diff = want.length ^ got.length;
  for (var i = 0; i < want.length && i < got.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff ? '' : m[1];
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ===== ชีตข้อมูล =====
function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); HM_ = null; }
  return sh;
}

// ตำแหน่งคอลัมน์ของแต่ละช่อง (อ่านจากหัวตาราง) + เพิ่มคอลัมน์ที่ยังไม่มีต่อท้าย
var HM_ = null;
function cols_(sh) {
  if (HM_) return HM_;
  var w = sh.getLastColumn();
  var head = w ? sh.getRange(1, 1, 1, w).getValues()[0].map(function (h) { return String(h).trim(); }) : [];
  while (head.length && !head[head.length - 1]) head.pop();
  var add = COLS.filter(function (c) { return head.indexOf(c[1]) < 0; });
  if (add.length) {
    var at = head.length + 1, n = add.length, need = at + n - 1;
    if (sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns());
    sh.getRange(1, at, sh.getMaxRows(), n).setNumberFormat('@');   // เก็บเป็นข้อความ (กันเลข 0 นำหน้าหาย)
    var hr = sh.getRange(1, at, 1, n);
    hr.setValues([add.map(function (c) { return c[1]; })]);
    hr.setFontWeight('bold').setBackground('#dbe6ff');
    hr.setNotes([add.map(function (c) { return NOTES[c[0]] || ''; })]);
    head = head.concat(add.map(function (c) { return c[1]; }));
    sh.setFrozenRows(1);
  }
  var hm = { n: head.length, runs: [] };
  COLS.forEach(function (c) { hm[c[0]] = head.indexOf(c[1]); });
  // กลุ่มคอลัมน์ที่อยู่ติดกัน → เขียนทีละกลุ่ม (ไม่ทับคอลัมน์ที่เพิ่มเองในชีต)
  COLS.map(function (c) { return [hm[c[0]], c[0]]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) {
    var last = hm.runs[hm.runs.length - 1];
    if (last && last[0] + last[1].length === p[0]) last[1].push(p[1]); else hm.runs.push([p[0], [p[1]]]);
  });
  HM_ = hm;
  return hm;
}

function val_(v, k) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, (k === 'at' || k === 'edited') ? 'yyyy-MM-dd HH:mm:ss' : 'yyyy-MM-dd');
  return String(v == null ? '' : v).replace(/^'(?=[=+@])/, '');
}
function obj_(hm, r) {
  var o = {};
  KEYS.forEach(function (k) { o[k] = hm[k] >= 0 ? val_(r[hm[k]], k) : ''; });
  return o;
}
function writeRow_(sh, hm, at, o) {
  if (at > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), Math.max(100, at - sh.getMaxRows()));
  hm.runs.forEach(function (run) {
    var rg = sh.getRange(at, run[0] + 1, 1, run[1].length);
    rg.setNumberFormat('@');
    rg.setValues([run[1].map(function (k) {
      var s = String(o[k] == null ? '' : o[k]);
      return /^(=|@|\+(?!\d))/.test(s) ? "'" + s : s;   // ข้อความที่ขึ้นต้นด้วย = ไม่ให้กลายเป็นสูตร
    })]);
  });
}
function rows_() {
  var sh = sheet_(), hm = cols_(sh), n = sh.getLastRow(), out = [];
  if (n > 1) sh.getRange(2, 1, n - 1, hm.n).getValues().forEach(function (r) {
    if (String(r[hm.id]).trim()) out.push(obj_(hm, r));
  });
  return out;
}
function findRow_(sh, hm, id) {
  var n = sh.getLastRow();
  if (n < 2 || !id) return 0;
  var ids = sh.getRange(2, hm.id + 1, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === id) return i + 2;
  return 0;
}

// ตัดอักขระควบคุมออก (keepNl = เก็บการขึ้นบรรทัดใหม่ไว้ ใช้กับหมายเหตุ)
function clean_(s, max, keepNl) {
  s = String(s == null ? '' : s).replace(/\r\n?/g, '\n');
  s = keepNl ? s.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ') : s.replace(/[\u0000-\u001f]/g, ' ');
  return s.trim().slice(0, max || 300);
}
function isDate_(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  var d = new Date(s + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
function unit_(v, label) {
  var s = String(v == null ? '' : v).replace(/[,\s]/g, '');
  if (!s) return '';
  if (!/^\d{1,9}(\.\d{1,3})?$/.test(s)) throw new Error(label + 'ต้องเป็นตัวเลข เช่น 12345 หรือ 1234.5');
  return s;
}
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }

// ===== คำสั่งจากหน้าเว็บ =====
// รหัสเนื้อหาของรายการ (เปลี่ยนทุกครั้งที่ข้อมูลเปลี่ยน) ใช้กันแก้ทับกัน
function ver_(o) {
  var s = KEYS.map(function (k) { return o[k]; }).join('\u0001'), h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function withVer_(o) { o.v = ver_(o); return o; }

function list_() {
  return {
    ver: VER, cols: KEYS.concat('v'),
    rows: rows_().map(function (o) { return KEYS.map(function (k) { return o[k]; }).concat(ver_(o)); }),
    workers: workers_(),
    ai: !!prop_('GEMINI_KEY'),
    line: !!(prop_('LINE_TOKEN') && prop_('LINE_TO')),
    daily: !!PropertiesService.getScriptProperties().getProperty('DAILY_ON'), hour: SUMMARY_HOUR,
    backup: backupInfo_(ensureBackup_())
  };
}

// d = {id, isNew, base? (= v ของรายการตอนที่เครื่องนี้เริ่มแก้), type, status, company, trip, order, meter, reading, newMeter, newReading, size, phase,
//      customer, house, phone, worker, date, appt, note, keep:[fileId], add:[{data: base64 jpeg}]}
// ขั้นตอน: ตรวจข้อมูล → อ่านแถวล่าสุด (ชนกัน = แจ้งเลย) → อัปโหลดรูปนอกล็อก → ล็อก → หาแถวด้วย ID อีกครั้ง → ตรวจชนกันอีกครั้ง → เขียน
function save_(d, who) {
  var f = saveFields_(d), id = f.id, sh = sheet_(), hm = cols_(sh);
  // รูปใหม่ + ลายนิ้วมือ (md5) — ส่งซ้ำตอนเน็ตหลุด จะใช้ไฟล์เดิม ไม่อัปโหลดซ้ำ
  var adds = (d.add || []).map(function (p) {
    var b64 = String(p && p.data || '').replace(/^data:image\/\w+;base64,/, '');
    if (!b64) return null;
    var bytes = Utilities.base64Decode(b64);
    return { bytes: bytes, md5: md5_(bytes) };
  }).filter(Boolean);

  var cur = rowOf_(sh, hm, id), have = photoMd5_(cur.old, adds.length);
  var p = plan_(d, f, cur.old, adds, have, who);   // ชนกัน/ไม่พบ → แจ้งเลย ไม่อัปโหลดรูป
  if (p.same) return withVer_(cur.old);            // ส่งซ้ำ ข้อมูลเหมือนเดิม → ถือว่าบันทึกแล้ว

  // อัปโหลดรูป (ช้า) นอกล็อก — เครื่องอื่นบันทึกต่อได้ไม่ต้องรอ
  // (แบบแอปศิวภัทร) โฟลเดอร์ รูปงานเปลี่ยนมิเตอร์ / ปี พ.ศ. / "12 ธันวาคม" · ชื่อ "55012345 10-12-2569 เปลี่ยนมิเตอร์ บาส 1.jpg"
  var up = {}, upIds = [];
  try {
    if (p.need.length) {
      var fol = photoDir_(f.date), pr = { meter: f.meter, date: f.date, type: f.type, worker: f.worker }, ids = p.o.photos.split(',');
      p.need.forEach(function (a) {
        var file = fol.createFile(Utilities.newBlob(a.bytes, 'image/jpeg', photoFree_(fol, pr, ids.indexOf('?' + a.md5) + 1)));
        upIds.push(file.getId());
        up[a.md5] = file.getId();
        try { file.setDescription('md5:' + a.md5); } catch (e) {}
        try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}   // ให้แอปแสดงรูปได้
      });
    }
  } catch (e) { upIds.forEach(photoTrash_); throw e; }

  var lock = LockService.getScriptLock(), ok = false, cur2;
  if (!lock.tryLock(LOCK_MS)) { upIds.forEach(photoTrash_); throw busy_(); }
  try {
    cur2 = rowOf_(sh, hm, id);   // หาแถวใหม่ตอนถือล็อก (ระหว่างอัปโหลด อาจมีคนลบ/เพิ่มแถวทำให้แถวเลื่อน)
    var have2 = cur2.old && cur.old && cur2.old.photos === cur.old.photos ? have : photoMd5_(cur2.old, adds.length), h = {};
    Object.keys(have2).forEach(function (m) { h[m] = have2[m]; });
    // รูปที่มีในแถวแล้วใช้ไฟล์เดิมก่อน (คำขอเดิมที่หมดเวลาฝั่งเครื่องแต่ทำสำเร็จที่นี่ แล้วเครื่องส่งซ้ำพร้อมกัน → ไม่ทับรูป ไม่ฟ้องว่ามีคนแก้)
    Object.keys(up).forEach(function (m) { if (!h[m]) h[m] = up[m]; });
    p = plan_(d, f, cur2.old, adds, h, who);
    if (!p.same) {
      writeRow_(sh, hm, cur2.row || sh.getLastRow() + 1, p.o);
      log_(who, cur2.old ? 'แก้ไข' : 'เพิ่ม', id, cur2.old ? diff_(cur2.old, p.o) : desc_(p.o));
    }
    ok = true;
  } finally {
    lock.releaseLock();
    if (!ok) upIds.forEach(photoTrash_);   // ชนกัน/ผิดพลาด → ไม่ทิ้งรูปค้างใน Drive
  }
  var o = p.same ? cur2.old : p.o, fin = String(o.photos || '').split(',').filter(String);
  upIds.forEach(function (x) { if (fin.indexOf(x) < 0) photoTrash_(x); });
  if (!p.same) {
    p.drop.forEach(photoTrash_);   // รูปที่เครื่องนี้เอาออก (เฉพาะเมื่อรู้แน่ว่าเห็นรายการรุ่นล่าสุด)
    if (fin.some(function (x) { return upIds.indexOf(x) < 0; })) { try { photoSync_(o); } catch (e) {} }   // แก้เลขเครื่อง/วันที่/ประเภท/คน หรือเอารูปออก → ชื่อ/โฟลเดอร์รูปเดิมตาม
  }
  return withVer_(o);
}

// ตรวจข้อมูลจากหน้าเว็บ (ยังไม่แตะชีต) · ผิด = throw ข้อความภาษาไทย
function saveFields_(d) {
  var type = String(d.type || ''), status = String(d.status || '') || STATUSES[0];
  if (TYPES.indexOf(type) < 0) throw new Error('กรุณาเลือกประเภทงาน');
  if (STATUSES.indexOf(status) < 0) throw new Error('สถานะงานไม่ถูกต้อง');
  if (COMPANIES.indexOf(String(d.company || '')) < 0) throw new Error('กรุณาเลือกบริษัท');
  if (TRIPS.indexOf(String(d.trip || '')) < 0) throw new Error('กรุณาเลือกทริปงาน');
  var chg = type === TYPES[0];
  var meter = clean_(d.meter, 40);
  if (!meter) throw new Error(chg ? 'กรุณากรอกเลขเครื่องวัดเดิม' : 'กรุณากรอกเลขเครื่องวัดที่ติดตั้ง');
  var date = String(d.date || '');
  if (!isDate_(date)) throw new Error('วันที่ปฏิบัติงานไม่ถูกต้อง');
  var appt = status === 'นัดใหม่' ? String(d.appt || '') : '';
  if (status === 'นัดใหม่' && !isDate_(appt)) throw new Error('กรุณาใส่วันที่นัด');
  var note = clean_(d.note, 1000, true);
  if (status === 'ติดปัญหา' && !note) throw new Error('กรุณาใส่หมายเหตุว่าติดปัญหาอะไร');
  var size = String(d.size || ''), phase = String(d.phase || '');
  if (size && SIZES.indexOf(size) < 0) throw new Error('ขนาดมิเตอร์ไม่ถูกต้อง');
  if (phase && PHASES.indexOf(phase) < 0) throw new Error('เฟสไม่ถูกต้อง');
  var reading = unit_(d.reading, chg ? 'เลขอ่านเครื่องเดิม' : 'เลขอ่าน');
  var newMeter = chg ? clean_(d.newMeter, 40) : '';
  var newReading = chg ? unit_(d.newReading, 'เลขอ่านเครื่องใหม่') : '';
  var id = clean_(d.id, 40);
  if (!/^M[0-9A-Za-z]{6,38}$/.test(id)) throw new Error('รหัสรายการไม่ถูกต้อง');
  return {
    id: id, type: type, status: status, company: String(d.company), trip: String(d.trip), order: clean_(d.order, 40),
    meter: meter, reading: reading, newMeter: newMeter, newReading: newReading, size: size, phase: phase,
    customer: clean_(d.customer, 120), house: clean_(d.house, 80), phone: clean_(d.phone, 80), worker: clean_(d.worker, 60),
    date: date, appt: appt, note: note
  };
}

// ช่องที่ไม่บังคับ: แอปรุ่นเก่าที่ไม่รู้จักช่องไหน (ไม่ได้ส่งมา) → เก็บค่าเดิมไว้ ไม่ลบทิ้ง
var OPT_KEYS = ['order', 'reading', 'newMeter', 'newReading', 'size', 'phase', 'customer', 'house', 'phone', 'note'];

// วางแผนการบันทึกกับแถวปัจจุบัน (old = null คือยังไม่มีแถว) · have = {md5: fileId} รูปที่มีอยู่แล้ว
// คืน {o: ข้อมูลที่จะเขียน, need: รูปที่ยังต้องอัปโหลด, same: ไม่มีอะไรเปลี่ยน, drop: รูปเดิมที่จะทิ้ง}
function plan_(d, f, old, adds, have, who) {
  var isNew = !!d.isNew, base = String(d.base || '');
  if (!old && !isNew) throw new Error('ไม่พบรายการนี้ (อาจถูกลบไปแล้ว)');
  var oldIds = old && old.photos ? old.photos.split(',').filter(String) : [];
  // งานใหม่ที่ส่งซ้ำ: รูปในแถวมาจากการส่งครั้งก่อนของเครื่องนี้เอง → ใช้ตามที่ส่งมาล่าสุด
  var keep = isNew ? [] : (d.keep || []).map(String).filter(function (x) { return oldIds.indexOf(x) >= 0; });
  // แอป/คิวรุ่นเก่าไม่ส่ง base มา → ไม่รู้ว่ารูปที่ไม่อยู่ใน keep เครื่องนี้เอาออกเอง หรือคนอื่นเพิ่งเพิ่ม → เก็บไว้ทั้งหมด
  var ids = keep.concat(old && !isNew && !base ? oldIds.filter(function (x) { return keep.indexOf(x) < 0; }) : []), need = [];
  adds.forEach(function (a) {
    if (ids.length >= MAX_PHOTOS) return;
    var fid = have[a.md5];
    if (fid) { if (ids.indexOf(fid) < 0) ids.push(fid); return; }
    if (ids.indexOf('?' + a.md5) >= 0) return;   // รูปเดียวกันสองครั้ง
    need.push(a);
    ids.push('?' + a.md5);   // ที่ว่างรอรหัสไฟล์หลังอัปโหลด
  });
  var now = now_(), o = {};
  Object.keys(f).forEach(function (k) { o[k] = f[k]; });
  if (old) OPT_KEYS.forEach(function (k) { if (!(k in d)) o[k] = old[k]; });
  if (o.type !== TYPES[0]) { o.newMeter = ''; o.newReading = ''; }
  o.photos = ids.join(',');
  o.by = old ? (old.by || who) : who;
  o.at = old ? (old.at || now) : now;
  o.edited = old ? (isNew ? old.edited : now) : '';
  var same = !!old && !need.length && KEYS.every(function (k) {
    return k === 'by' || k === 'at' || k === 'edited' || String(old[k] == null ? '' : old[k]) === String(o[k] == null ? '' : o[k]);
  });
  // กันแก้ทับกัน: มีคนแก้ไปหลังจากที่เครื่องนี้เริ่มแก้ (base ไม่ตรง) · งานใหม่ที่ส่งซ้ำแต่มีคนแก้ไปแล้ว (edited ไม่ว่าง)
  if (old && !same && (isNew ? !!old.edited : (base && base !== ver_(old)))) {
    var e = new Error('มีคนแก้ไขรายการนี้ไปก่อนแล้ว (' + (old.edited || old.at) + ') — กด 🔄 โหลดข้อมูลใหม่ แล้วแก้อีกครั้ง');
    e.conflict = true;
    throw e;
  }
  var drop = old && !same && (isNew || base) ? oldIds.filter(function (x) { return ids.indexOf(x) < 0; }) : [];
  return { o: o, need: need, same: same, drop: drop };
}

function rowOf_(sh, hm, id) {
  var row = findRow_(sh, hm, id);
  return { row: row, old: row ? obj_(hm, sh.getRange(row, 1, 1, hm.n).getValues()[0]) : null };
}
function md5_(bytes) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes).map(function (b) { return ((b + 256) % 256 + 256).toString(16).slice(1); }).join('');
}
// ลายนิ้วมือของรูปที่อยู่ในแถวแล้ว {md5: fileId} (อ่านจากคำอธิบายไฟล์ — รูปเก่าก่อนเวอร์ชัน 5 ไม่มี)
function photoMd5_(old, n) {
  var m = {};
  if (!old || !n) return m;
  String(old.photos || '').split(',').filter(String).forEach(function (fid) {
    try { var x = /md5:([0-9a-f]{32})/.exec(DriveApp.getFileById(fid).getDescription() || ''); if (x) m[x[1]] = fid; } catch (e) {}
  });
  return m;
}

// d = {id, base? (= v ของรายการที่เครื่องนี้เห็นตอนกดลบ)} · มีคนแก้หลังจากนั้น (base ไม่ตรง) → ไม่ลบ แจ้งว่าชนกัน
// แอปรุ่นเก่าไม่ส่ง base → ลบได้เหมือนเดิม
function remove_(d, who) {
  var sh = sheet_(), hm = cols_(sh), row = findRow_(sh, hm, clean_(d.id, 40)), base = String(d.base || '');
  if (!row) return { gone: true };
  var old = obj_(hm, sh.getRange(row, 1, 1, hm.n).getValues()[0]);
  if (base && base !== ver_(old)) {
    var e = new Error('มีคนแก้ไขรายการนี้หลังจากที่เครื่องนี้โหลดข้อมูล (' + (old.edited || old.at) + ') — ยังไม่ได้ลบ · โหลดข้อมูลล่าสุดแล้วตรวจก่อนลบอีกครั้ง');
    e.conflict = true;
    throw e;
  }
  sh.deleteRow(row);
  (old.photos || '').split(',').filter(String).forEach(photoTrash_);
  log_(who, 'ลบ', old.id, desc_(old));
  return { gone: true };
}

function desc_(o) {
  return COLS.filter(function (c) { return ['id', 'photos', 'by', 'at', 'edited'].indexOf(c[0]) < 0 && o[c[0]]; })
    .map(function (c) { return c[1] + ': ' + o[c[0]]; }).join(' | ') + (o.photos ? ' | รูป ' + o.photos.split(',').length + ' รูป' : '');
}
function diff_(old, o) {
  var ch = [];
  COLS.forEach(function (c) {
    var k = c[0];
    if (['id', 'by', 'at', 'edited'].indexOf(k) >= 0) return;
    if (String(old[k] || '') !== String(o[k] || '')) ch.push(c[1] + ': ' + (k === 'photos' ? 'เปลี่ยนรูป' : (old[k] || '-') + ' → ' + (o[k] || '-')));
  });
  return ch.join(' | ') || 'ไม่เปลี่ยน';
}

function logSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), lg = ss.getSheetByName(LOG_SHEET);
  if (!lg) {
    lg = ss.insertSheet(LOG_SHEET);
    lg.getRange(1, 1, 1, 5).setValues([['เวลา', 'ผู้ใช้', 'การกระทำ', 'ID', 'รายละเอียด']]).setFontWeight('bold');
    lg.setFrozenRows(1);
  }
  return lg;
}
function log_(who, act, id, txt) {
  try {
    var lg = logSheet_(), at = lg.getLastRow() + 1;
    if (at > lg.getMaxRows()) lg.insertRowsAfter(lg.getMaxRows(), 200);
    var rg = lg.getRange(at, 1, 1, 5);
    rg.setNumberFormat('@');
    rg.setValues([[now_(), String(who), String(act), String(id || ''), String(txt).replace(/^(=|@|\+(?!\d))/, "'$1").slice(0, 2000)]]);
  } catch (e) {}
}

function folder_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('PHOTO_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('รูปงานเปลี่ยนมิเตอร์');
  p.setProperty('PHOTO_FOLDER', f.getId());
  return f;
}

// ===== รูป: จัดเก็บแบบเดียวกับแอปศิวภัทร =====
// รูปงานเปลี่ยนมิเตอร์ / 2569 / 12 ธันวาคม / "55012345 10-12-2569 เปลี่ยนมิเตอร์ บาส 1.jpg" (เลขเครื่อง วันที่ปฏิบัติงาน ประเภท คน ลำดับ)
// รหัสไฟล์ไม่เปลี่ยน (ช่อง "รูป" ในชีตเก็บรหัส แอปเปิดรูปด้วยรหัส) · รูปเก่าที่อยู่ชั้นนอก → ย้ายเข้าโฟลเดอร์ตอนสำรองข้อมูลกลางคืน (photoTidy_)
var TH_MON = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
var PDIR_ = {};
function subFolder_(p, name) { var it = p.getFoldersByName(name); return it.hasNext() ? it.next() : p.createFolder(name); }
function photoDay_(date) { return isDate_(String(date || '')) ? String(date) : Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function photoDir_(date) {
  var d = photoDay_(date), m = +d.slice(5, 7), key = d.slice(0, 7);
  if (PDIR_[key]) return PDIR_[key];
  var root = folder_(), yf = subFolder_(root, String(+d.slice(0, 4) + 543)), mf = subFolder_(yf, (m < 10 ? '0' : '') + m + ' ' + TH_MON[m - 1]);
  photoDirsAdd_([yf.getId(), mf.getId()]);
  return (PDIR_[key] = mf);
}
function photoName_(r, n) {
  var d = photoDay_(r.date), c = function (s) { return String(s == null ? '' : s).replace(/[\\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  var w = c(r.worker), t = c(r.type).replace(/^งาน/, '');
  return [c(r.meter), d.slice(8, 10) + '-' + d.slice(5, 7) + '-' + (+d.slice(0, 4) + 543), t, w === '-' ? '' : w].filter(String).join(' ').slice(0, 110) + ' ' + n + '.jpg';
}
// ชื่อที่ยังไม่ซ้ำไฟล์อื่นในโฟลเดอร์ (เครื่องเดียวกันลงหลายงานวันเดียวกัน) → ใช้ลำดับถัดไป
function photoFree_(dir, r, n, self) {
  for (var k = n; k < n + 30; k++) {
    var nm = photoName_(r, k), it = dir.getFilesByName(nm), clash = false;
    while (it.hasNext()) { var f = it.next(); if (f.getId() !== self && !f.isTrashed()) { clash = true; break; } }
    if (!clash) return nm;
  }
  return photoName_(r, n + '-' + Date.now());
}
function photoDirs_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PHOTO_DIRS') || '[]'); } catch (e) { return []; } }
function photoDirsAdd_(ids) {
  var a = photoDirs_(), n = a.length;
  ids.forEach(function (x) { if (a.indexOf(x) < 0) a.push(x); });
  if (a.length !== n) PropertiesService.getScriptProperties().setProperty('PHOTO_DIRS', JSON.stringify(a));
}
// แตะได้เฉพาะไฟล์ที่อยู่ในโฟลเดอร์รูปของระบบ (ชั้นนอก หรือโฟลเดอร์ปี/เดือนที่ระบบสร้าง) — กันไปย้าย/เปลี่ยนชื่อไฟล์อื่นใน Drive
function photoFile_(fid) {
  var f = DriveApp.getFileById(String(fid)), ok = [folder_().getId()].concat(photoDirs_()), ps = f.getParents();
  while (ps.hasNext()) { if (ok.indexOf(ps.next().getId()) >= 0) return f; }
  return null;
}
// ชื่อ/โฟลเดอร์ตามข้อมูลล่าสุดของงาน · คืนจำนวนไฟล์ที่เปลี่ยน
function photoSync_(r) {
  var ids = String(r.photos || '').split(',').filter(String);
  if (!ids.length) return 0;
  var dir = photoDir_(r.date), dirId = dir.getId(), n = 0;
  ids.forEach(function (fid, i) {
    try {
      var f = photoFile_(fid);
      if (!f || f.isTrashed()) return;
      var ps = f.getParents(), inDir = ps.hasNext() && ps.next().getId() === dirId, nm = photoFree_(dir, r, i + 1, f.getId());
      if (inDir && f.getName() === nm) return;
      if (!inDir) f.moveTo(dir);
      f.setName(nm);
      n++;
    } catch (e) { /* ไฟล์หาย/ไม่มีสิทธิ์ → ข้าม */ }
  });
  return n;
}
// รูปที่ยังอยู่ชั้นนอก (ก่อนแยกปี/เดือน) → เข้าโฟลเดอร์ของงาน + ชื่อใหม่ · ไม่พบงานที่ใช้รูปนี้ = ไม่แตะ · ทำซ้ำได้
function photoTidy_() {
  var it = folder_().getFiles(), loose = {}, cnt = 0;
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) { loose[f.getId()] = 1; cnt++; } }
  if (!cnt) return { moved: 0 };
  var moved = 0;
  rows_().forEach(function (r) {
    if (String(r.photos || '').split(',').some(function (x) { return loose[x]; })) moved += photoSync_(r);
  });
  return { moved: moved };
}
// ทิ้งรูป (ไปถังขยะ Drive กู้คืนได้ 30 วัน) เฉพาะไฟล์ในโฟลเดอร์รูปของระบบ
function photoTrash_(fid) { try { var f = photoFile_(fid); if (f) f.setTrashed(true); } catch (e) {} }
// กดเรียกใช้ในหน้า Apps Script ได้: จัดรูปเดิมทั้งหมดเข้าโฟลเดอร์ปี/เดือน (ปกติระบบทำเองทุกคืน)
function tidyPhotos() { var r = photoTidy_(); Logger.log('✅ จัดรูปเข้าโฟลเดอร์ปี/เดือนแล้ว ' + r.moved + ' รูป'); return r; }

// ===== รายชื่อผู้ปฏิบัติงาน (แท็บ ผู้ปฏิบัติงาน — แก้ในชีตเองก็ได้) =====
function teamSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(TEAM_SHEET);
  if (!sh) {
    sh = ss.insertSheet(TEAM_SHEET);
    sh.getRange(1, 1, 1, 3).setValues([['ชื่อ', 'เพิ่มโดย', 'เวลา']]).setFontWeight('bold').setBackground('#dbe6ff');
    sh.setFrozenRows(1);
    var now = now_(), rg = sh.getRange(2, 1, DEFAULT_WORKERS.length, 3);
    rg.setNumberFormat('@');
    rg.setValues(DEFAULT_WORKERS.map(function (w) { return [w, 'ค่าเริ่มต้น', now]; }));
  }
  return sh;
}
function workers_() {
  var sh = teamSheet_(), n = sh.getLastRow(), out = [];
  if (n > 1) sh.getRange(2, 1, n - 1, 1).getValues().forEach(function (r) {
    var w = clean_(r[0], 60).replace(/\s+/g, ' ');
    if (w && out.indexOf(w) < 0) out.push(w);
  });
  return out;
}
function addWorker_(d, who) {
  var w = clean_(d.name, 40).replace(/\s+/g, ' ');
  if (!w) throw new Error('กรุณาพิมพ์ชื่อ');
  var list = workers_();
  if (list.indexOf(w) >= 0) return list;
  var sh = teamSheet_(), at = sh.getLastRow() + 1;
  if (at > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  var rg = sh.getRange(at, 1, 1, 3);
  rg.setNumberFormat('@');
  rg.setValues([[w, who, now_()]]);
  log_(who, 'เพิ่มผู้ปฏิบัติงาน', '', w);
  return list.concat(w);
}
function removeWorker_(d, who) {
  var w = clean_(d.name, 60).replace(/\s+/g, ' '), sh = teamSheet_(), n = sh.getLastRow(), gone = 0;
  if (n > 1) {
    var v = sh.getRange(2, 1, n - 1, 1).getValues();
    for (var i = v.length - 1; i >= 0; i--) if (clean_(v[i][0], 60).replace(/\s+/g, ' ') === w) { sh.deleteRow(i + 2); gone++; }
  }
  if (gone) log_(who, 'ลบผู้ปฏิบัติงาน', '', w + ' (งานเดิมของคนนี้ยังอยู่ครบ)');
  return workers_();
}

// แก้ชื่อ (เช่น พิมพ์ผิด): เปลี่ยนในรายชื่อที่ตำแหน่งเดิม · jobs = เปลี่ยนชื่อในงานที่บันทึกไว้แล้วด้วย
// ชื่อใหม่มีอยู่แล้ว = รวมเป็นชื่อเดียว (ลบชื่อเดิมออกจากรายชื่อ)
function renameWorker_(d, who) {
  var nm = function (v, n) { return clean_(v, n).replace(/\s+/g, ' '); };
  var from = nm(d.from, 60), to = nm(d.to, 40);
  if (!from || !to) throw new Error('กรุณาพิมพ์ชื่อ');
  var sh = teamSheet_(), n = sh.getLastRow(), hit = 0, has = workers_().indexOf(to) >= 0 && to !== from;
  if (n > 1) {
    var v = sh.getRange(2, 1, n - 1, 1).getValues();
    for (var i = v.length - 1; i >= 0; i--) {
      if (nm(v[i][0], 60) !== from) continue;
      hit++;
      if (has || hit > 1) sh.deleteRow(i + 2);
      else { var c = sh.getRange(i + 2, 1); c.setNumberFormat('@'); c.setValues([[to]]); }
    }
  }
  if (!hit && !has) addWorker_({ name: to }, who);
  var jobs = 0;
  if (d.jobs && from !== to) {
    var js = sheet_(), hm = cols_(js), m = js.getLastRow();
    if (m > 1 && hm.worker >= 0) {
      var rg = js.getRange(2, hm.worker + 1, m - 1, 1), wv = rg.getValues(), ch = false;
      for (var j = 0; j < wv.length; j++) if (nm(wv[j][0], 60) === from) { wv[j][0] = to; jobs++; ch = true; }
      if (ch) { rg.setNumberFormat('@'); rg.setValues(wv); }
    }
  }
  if (from !== to) log_(who, 'แก้ชื่อผู้ปฏิบัติงาน', '', from + ' → ' + to + (has ? ' (รวมกับชื่อที่มีอยู่แล้ว)' : '') + (d.jobs ? ' · เปลี่ยนในงานเดิม ' + jobs + ' งาน' : ' · งานเดิมยังเป็นชื่อเดิม'));
  return { workers: workers_(), jobs: jobs };
}

// ===== 📷 สแกนใบสั่งงาน / หน้าเครื่องวัด ด้วย AI (Gemini) — ต้องตั้ง GEMINI_KEY =====
var GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'];
var IMG_MODELS = ['gemini-3.6-flash', 'gemini-3.8-flash'];   // รุ่นที่อ่านรูปเก่งกว่า ลองก่อน
var VERTEX_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-001'];   // สำหรับรหัสที่ขึ้นต้น AQ.
var SCAN_PROMPT = [
  'รูปนี้เป็น "ใบสั่งงาน" ของการไฟฟ้านครหลวง (งานเปลี่ยนเครื่องวัด/มิเตอร์ หรืองานติดตั้งไฟใหม่) หรือรูปถ่ายหน้าเครื่องวัดไฟฟ้า (มิเตอร์) ในประเทศไทย',
  'รูปอาจถ่ายเอียงหรือหมุนข้าง ให้หมุนอ่านให้ถูก · ใส่เฉพาะค่าที่อ่านเห็นชัด ห้ามเดา ช่องที่ไม่มีให้เว้นว่าง · ตอบเป็น JSON เท่านั้น',
  '1) kind = "order" ถ้าเป็นใบสั่งงาน/เอกสาร · "meter" ถ้าเป็นรูปหน้าเครื่องวัด',
  '2) meter = เลขเครื่องวัด: บนใบสั่งงานคือเลขตัวใหญ่ตัวหนา (ปกติ 8 หลัก) ที่อยู่ติดคำว่า "เครื่องวัดเลขที่" · ห้ามใช้เลขใต้บาร์โค้ดของใบสั่งงาน เลขใบสั่งงาน (ขึ้นต้น 4400 ยาว 12 หลัก) เลข MRU หรือ MEA NO. · '
    + 'บนหน้าเครื่องวัดคือเลขประจำเครื่อง (Serial No. / No. / เลขใต้บาร์โค้ดบนตัวเครื่อง ปกติ 7-12 หลัก) ห้ามตอบหน่วย kWh ปีที่ผลิต แรงดัน กระแส หรือค่าคงที่ (imp/kWh, rev/kWh)',
  '3) reading = หน่วยไฟฟ้าสะสม (kWh) ที่ตัวนับหรือหน้าจอของเครื่องวัด เป็นตัวเลขล้วน · หลักทศนิยม (ช่องสีแดงหรือหลังจุด) ใส่หลังจุด เช่น 01234.5 · ใบสั่งงานไม่ต้องใส่',
  '4) size = ขนาดเครื่องวัด เช่น 5(15)A 15(45)A 30(100)A 50(150)A · phase = "1" หรือ "3" (3 เฟส มักเขียน 3x220/380V หรือ 3 phase 4 wire)',
  '5) ใบสั่งงาน: order = เลขที่ใบสั่งงาน (ขึ้นต้น 4400 ยาว 12 หลัก ถ้ามี) · customer = ชื่อผู้ใช้ไฟฟ้า · address = ข้อความในช่อง "สถานที่ใช้ไฟฟ้า" ทั้งหมด · '
    + 'house = บ้านเลขที่จากที่อยู่ (เช่น 123/45) · phone = เบอร์โทรผู้ใช้ไฟ (ถ้ามี) · company = ชื่อบริษัทผู้รับจ้าง (ถ้ามี) · doc_type = ชื่อหัวใบ',
  '{"kind":"","meter":"","others":["เลขอื่นที่อาจเป็นเลขเครื่องวัด"],"reading":"","size":"","phase":"","order":"","customer":"","address":"","house":"","phone":"","company":"","doc_type":"","note":"ถ้าอ่านไม่ได้ บอกเหตุผลสั้น ๆ เช่น รูปเบลอ แสงสะท้อน"}'
].join('\n');

function scan_(d) {
  var key = prop_('GEMINI_KEY');
  if (!key) throw new Error('ยังไม่ได้ตั้งรหัส AI (GEMINI_KEY) ใน Apps Script — ดูวิธีในหน้า วิธีตั้งค่า หัวข้อ AI สแกนใบสั่งงาน');
  var b64 = String(d.data || '').replace(/^data:image\/\w+;base64,/, '');
  if (!b64) throw new Error('ไม่มีรูป');
  if (b64.length > 3000000) throw new Error('รูปใหญ่เกินไป');
  var r = gem_(key, [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: SCAN_PROMPT }]);
  var o = r.out || {};
  var dg = function (x) { return String(x == null ? '' : x).replace(/\D/g, ''); };
  var tx = function (x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 200); };
  var meter = dg(o.meter);
  if (meter.length < 5 || meter.length > 14) meter = '';
  var unit = String(o.reading == null ? '' : o.reading).replace(/[,\s]/g, '').match(/^\d{1,9}(\.\d{1,3})?$/);
  var sz = String(o.size || '').replace(/\s/g, '').toUpperCase().match(/^(\d+)\((\d+)\)A?$/);
  var size = sz ? sz[1] + '(' + sz[2] + ')A' : '';
  var comp = tx(o.company).replace(/[\s.]/g, '');
  var order = dg(o.order), phone = dg(o.phone).replace(/^66(?=[689]\d{8}$)/, '0');
  return {
    kind: o.kind === 'meter' ? 'meter' : 'order',
    meter: meter,
    others: (Array.isArray(o.others) ? o.others : []).map(dg).filter(function (x) { return x.length >= 5 && x.length <= 14 && x !== meter; }).slice(0, 3),
    reading: unit ? unit[0] : '',
    size: SIZES.indexOf(size) >= 0 ? size : '',
    phase: /3/.test(String(o.phase || '')) ? '3 เฟส' : /1/.test(String(o.phase || '')) ? '1 เฟส' : '',
    order: order.length >= 6 && order.length <= 15 ? order : '',
    customer: tx(o.customer, 120), house: tx(o.house, 40), address: tx(o.address, 200),
    phone: /^0\d{8,9}$/.test(phone) ? phone : '',
    company: COMPANIES.filter(function (c) { return comp && comp.indexOf(c) >= 0; })[0] || '',
    docType: tx(o.doc_type, 60), note: tx(o.note, 200), model: r.model
  };
}

// เรียก Gemini ทีละรุ่นจนกว่าจะได้คำตอบ · จำรุ่นที่โควตาหมดไว้ข้ามชั่วคราว
function gem_(key, parts) {
  var img = parts.some(function (p) { return p && p.inline_data; });
  var models = (img ? IMG_MODELS.concat(GEMINI_MODELS) : GEMINI_MODELS.slice())
    .concat(/^AQ\./.test(key) ? VERTEX_MODELS.map(function (m) { return 'vx:' + m; }) : []);
  var st = gemState_(key), now = Date.now(), fails = [], skip = [], authN = 0, quotaN = 0;
  var list = models.filter(function (m) { var s = st[m]; if (s && s.until > now) { skip.push(m + ' (' + s.why + ')'); return false; } return true; });
  for (var i = 0; i < list.length; i++) {
    var m = list[i], vx = m.indexOf('vx:') === 0, name = vx ? m.slice(3) : m;
    for (var t = 0; t < 2; t++) {
      var gen = { responseMimeType: 'application/json', temperature: 0.1, maxOutputTokens: 800 };
      if (t === 0 && !/2\.0/.test(name)) gen.thinkingConfig = /2\.5/.test(name) ? { thinkingBudget: 0 } : { thinkingLevel: 'minimal' };
      var url = vx ? 'https://aiplatform.googleapis.com/v1/publishers/google/models/' + name + ':generateContent?key=' + encodeURIComponent(key)
        : 'https://generativelanguage.googleapis.com/v1beta/models/' + name + ':generateContent';
      var res = UrlFetchApp.fetch(url, {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: vx ? {} : { 'x-goog-api-key': key },
        payload: JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: gen })
      });
      var code = res.getResponseCode(), body = res.getContentText();
      if (code === 200) {
        var j = JSON.parse(body), c = (j.candidates || [])[0] || {}, ps = (c.content || {}).parts || [];
        var txt = ps.map(function (p) { return p.text || ''; }).join('').replace(/^\s*```(?:json)?/, '').replace(/```\s*$/, '').trim();
        try { if (txt) return { model: m, out: JSON.parse(txt) }; } catch (e) {}
        fails.push(m + ': ตอบไม่ครบ');
        break;
      }
      if ((code === 401 || code === 403) && !vx && !/^AQ\./.test(key)) throw new Error('GEMINI_KEY ไม่ถูกต้อง หรือยังไม่เปิดใช้ (' + code + ') — สร้างรหัสใหม่ที่ aistudio.google.com/apikey');
      if (code === 401 || code === 403) { gemMark_(key, m, 21600, 'รหัสใช้กับรุ่นนี้ไม่ได้'); fails.push(m + ': รหัสใช้ไม่ได้'); authN++; break; }
      if (code === 400 && gen.thinkingConfig) continue;   // รุ่นนี้ไม่รับค่าตั้งการคิด → ลองแบบไม่ตั้ง
      if (code === 429) { var q = quotaWhy_(body); gemMark_(key, m, q.secs, q.text); fails.push(m + ': ' + q.text); quotaN++; break; }
      if (code === 404) { gemMark_(key, m, 21600, 'ไม่มีรุ่นนี้แล้ว'); fails.push(m + ': ไม่มีรุ่นนี้'); break; }
      fails.push(m + ': ' + code);
      break;
    }
  }
  if (authN && authN === list.length) throw new Error('GEMINI_KEY ไม่ถูกต้อง หรือยังไม่เปิดใช้ (สร้างรหัสใหม่ที่ aistudio.google.com/apikey)');
  if (!list.length || quotaN === list.length) throw new Error('AI ใช้ครบโควตาฟรีแล้ว ลองใหม่ภายหลัง หรือกรอกเองไปก่อน');
  throw new Error('AI อ่านรูปไม่ได้ตอนนี้ ลองใหม่อีกครั้ง หรือกรอกเอง (' + fails.concat(skip).join(' · ').slice(0, 200) + ')');
}
function gemState_(key) {
  try { return JSON.parse(CacheService.getScriptCache().get('GEM_ST' + key.slice(-6)) || '{}') || {}; } catch (e) { return {}; }
}
function gemMark_(key, m, secs, why) {
  var st = gemState_(key), now = Date.now();
  Object.keys(st).forEach(function (k) { if (!(st[k].until > now)) delete st[k]; });
  st[m] = { until: now + Math.max(5, secs) * 1000, why: why };
  CacheService.getScriptCache().put('GEM_ST' + key.slice(-6), JSON.stringify(st), 21600);
}
// อ่านเหตุผลจากข้อความ error ของ Google: ต่อนาที / รายวัน (รีเซ็ตเที่ยงคืนเวลาแปซิฟิก ≈ 14:00–15:00 น. ไทย) / ไม่มีโควตาฟรี
function quotaWhy_(body) {
  var j = {}; try { j = JSON.parse(body); } catch (e) {}
  var er = j.error || {}, txt = String(er.message || body), retry = 0, ids = [];
  (er.details || []).forEach(function (d) {
    if (/RetryInfo/.test(d['@type'] || '') && d.retryDelay) retry = parseFloat(d.retryDelay) || 0;
    (d.violations || []).forEach(function (v) { ids.push(String(v.quotaId || v.quotaMetric || '')); });
  });
  if (/limit:\s*0\b/.test(txt)) return { secs: 21600, text: 'รุ่นนี้ไม่มีโควตาฟรี' };
  if (/PerDay|per day|daily/i.test(ids.join(' ') + ' ' + txt)) {
    var t = Utilities.formatDate(new Date(), 'America/Los_Angeles', 'HH:mm:ss').split(':').map(Number);
    return { secs: Math.min(21600, 86400 - (t[0] * 3600 + t[1] * 60 + t[2]) + 60), text: 'โควตารายวันหมด' };
  }
  return { secs: Math.ceil(retry || 60), text: 'โควตาต่อนาทีหมด' };
}
// กดเรียกใช้ในหน้า Apps Script เพื่อลองว่า GEMINI_KEY ใช้ได้ (และอนุญาตให้สคริปต์เชื่อมต่อภายนอก)
function testAI() {
  var key = prop_('GEMINI_KEY');
  if (!key) { Logger.log('ยังไม่ได้ตั้ง GEMINI_KEY — ⚙️ การตั้งค่าโปรเจกต์ → พร็อพเพอร์ตี้ของสคริปต์ → เพิ่ม GEMINI_KEY'); return; }
  try { var r = gem_(key, [{ text: 'ตอบเป็น JSON เท่านั้น: {"ok":true}' }]); Logger.log('✅ AI ใช้ได้ · รุ่น ' + r.model); }
  catch (e) { Logger.log('⚠️ ' + (e && e.message || e)); }
}
// ล้างความจำว่ารุ่นไหนโควตาหมด (ใช้เมื่อเปลี่ยน GEMINI_KEY ใหม่)
function resetAI() {
  var key = prop_('GEMINI_KEY');
  if (key) CacheService.getScriptCache().remove('GEM_ST' + key.slice(-6));
  Logger.log('ล้างแล้ว');
}

// ===== 💬 สรุปงานประจำวันเข้ากลุ่ม LINE (ใช้บอท LINE ตัวเดียวกับแอปศิวภัทรได้) =====
var THM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
function thDate_(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  return m ? +m[3] + ' ' + THM[+m[2] - 1] + ' ' + (+m[1] + 543) : String(s || '');
}
function summaryText_(when) {
  var rows = rows_(), day = Utilities.formatDate(when, TZ, 'yyyy-MM-dd');
  var tmr = Utilities.formatDate(new Date(when.getTime() + 864e5), TZ, 'yyyy-MM-dd');
  var st = function (o) { return o.status || STATUSES[0]; };
  var count = function (list, f) { var m = {}; list.forEach(function (o) { var k = f(o); m[k] = (m[k] || 0) + 1; }); return m; };
  var join = function (m, order) {
    var ks = order || Object.keys(m).sort(function (a, b) { return m[b] - m[a]; });
    return ks.filter(function (k) { return m[k]; }).map(function (k) { return k + ' ' + m[k]; }).join(' · ');
  };
  var today = rows.filter(function (o) { return o.date === day; });
  var done = today.filter(function (o) { return st(o) === STATUSES[0]; });
  var lines = ['📋 สรุปงานเปลี่ยนมิเตอร์ · ติดตั้งไฟใหม่', '🗓️ วันที่ ' + thDate_(day)];
  if (!today.length) lines.push('วันนี้ยังไม่มีงานที่บันทึก');
  else {
    var ty = count(done, function (o) { return o.type; });
    lines.push('✅ เสร็จ ' + done.length + ' งาน (🔁 เปลี่ยนมิเตอร์ ' + (ty[TYPES[0]] || 0) + ' · 🔌 ติดตั้งไฟใหม่ ' + (ty[TYPES[1]] || 0) + ')');
    if (done.length) {
      lines.push('🏢 ' + join(count(done, function (o) { return o.company; }), COMPANIES));
      lines.push('👷 ' + join(count(done, function (o) { return o.worker || 'ไม่ระบุ'; })));
    }
    var left = today.filter(function (o) { return st(o) !== STATUSES[0]; });
    if (left.length) lines.push('⏳ ลงวันนี้แต่ยังไม่เสร็จ ' + left.length + ' งาน (' + join(count(left, st), STATUSES) + ')');
  }
  var pend = rows.filter(function (o) { return st(o) !== STATUSES[0]; });
  lines.push('📌 งานค้างทั้งหมด ' + pend.length + ' งาน' + (pend.length ? ' (' + join(count(pend, st), STATUSES) + ')' : ''));
  var appt = pend.filter(function (o) { return st(o) === 'นัดใหม่' && o.appt === tmr; });
  if (appt.length) lines.push('📅 นัดพรุ่งนี้ ' + appt.length + ' งาน: ' + appt.slice(0, 8).map(function (o) { return o.house || o.meter; }).join(', ') + (appt.length > 8 ? ' …' : ''));
  return lines.join('\n');
}
function linePush_(text) {
  var tok = prop_('LINE_TOKEN'), to = prop_('LINE_TO');
  if (!tok) throw new Error('ยังไม่ได้ตั้ง LINE_TOKEN ใน Apps Script');
  if (!to) throw new Error('ยังไม่ได้ตั้ง LINE_TO (รหัสกลุ่ม LINE) ใน Apps Script');
  var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok },
    payload: JSON.stringify({ to: to, messages: [{ type: 'text', text: String(text).slice(0, 4900) }] })
  });
  if (r.getResponseCode() !== 200) throw new Error('LINE ตอบกลับ ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
}
// ตั้งเวลาให้เรียกเองทุกวัน (ผ่าน setupDaily)
function dailySummary() {
  if (!prop_('LINE_TOKEN') || !prop_('LINE_TO')) return;
  linePush_(summaryText_(new Date()));
}
// กดเรียกใช้ 1 ครั้ง: ส่งสรุปเข้า LINE ทุกวันเวลา SUMMARY_HOUR:00 น.
function setupDaily() {
  stopDaily(true);
  ScriptApp.newTrigger('dailySummary').timeBased().everyDays(1).atHour(SUMMARY_HOUR).nearMinute(0).inTimezone(TZ).create();
  PropertiesService.getScriptProperties().setProperty('DAILY_ON', String(SUMMARY_HOUR));   // ให้แอปรู้ว่าเปิดส่งทุกวันอยู่
  Logger.log('✅ ตั้งเวลาแล้ว: ส่งสรุปเข้า LINE ทุกวันประมาณ ' + SUMMARY_HOUR + ':00 น.' + (prop_('LINE_TOKEN') && prop_('LINE_TO') ? '' : '\n⚠️ แต่ยังไม่ได้ตั้ง LINE_TOKEN / LINE_TO — ยังไม่ส่งจนกว่าจะตั้ง'));
}
function stopDaily(quiet) {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'dailySummary') ScriptApp.deleteTrigger(t); });
  PropertiesService.getScriptProperties().deleteProperty('DAILY_ON');
  if (quiet !== true) Logger.log('หยุดส่งสรุปเข้า LINE แล้ว');
}
// กดเรียกใช้เพื่อดูข้อความสรุปของวันนี้ และส่งเข้า LINE ทันที (ถ้าตั้งไว้)
function testLine() {
  var t = summaryText_(new Date());
  Logger.log(t);
  try { linePush_(t); Logger.log('✅ ส่งเข้า LINE แล้ว'); } catch (e) { Logger.log('⚠️ ' + (e && e.message || e)); }
}
function lineTest_() {
  linePush_(summaryText_(new Date()));
  return { sent: true };
}
function status_() {
  var trig = [];
  try { trig = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }); } catch (e) {}
  return { ver: VER, ai: !!prop_('GEMINI_KEY'), line: !!(prop_('LINE_TOKEN') && prop_('LINE_TO')), daily: trig.indexOf('dailySummary') >= 0, hour: SUMMARY_HOUR, backup: backupInfo_({ on: trig.indexOf('backupNow') >= 0, err: '' }) };
}

// ===== สำรองข้อมูลทุกคืน (เหมือนแอปศิวภัทร): คัดลอกทั้งไฟล์ Google Sheet ไปโฟลเดอร์ BACKUP_FOLDER · ลบไฟล์สำรองที่เก่ากว่า BACKUP_DAYS วัน =====
// ตั้งเวลาให้เอง (ไม่ต้องกดอะไร): ตอนแอปโหลดข้อมูล ระบบเช็กวันละครั้งว่ามีตั้งเวลาไว้ไหม ไม่มีก็สร้าง · กด setup ก็สร้างเหมือนกัน
// รูปอยู่ใน Drive (โฟลเดอร์ รูปงานเปลี่ยนมิเตอร์) อยู่แล้ว ไม่ต้องสำรองซ้ำ — ลบงานในแอป รูปจะไปอยู่ในถังขยะ Drive 30 วัน
var BACKUP_FOLDER = 'สำรองข้อมูล งานเปลี่ยนมิเตอร์';
function backupFolder_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('BACKUP_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(BACKUP_FOLDER);
  p.setProperty('BACKUP_FOLDER', f.getId());
  return f;
}
// ตั้งเวลาเรียก (มี e) หรือกดเรียกใช้ในหน้า Apps Script ก็ได้
function backupNow(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), folder = backupFolder_();
  var name = 'สำรอง ' + ss.getName() + ' ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm');
  DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  var cut = Date.now() - BACKUP_DAYS * 864e5, it = folder.getFiles(), removed = 0;
  while (it.hasNext()) { var f = it.next(); if (/^สำรอง /.test(f.getName()) && f.getDateCreated().getTime() < cut) { f.setTrashed(true); removed++; } }
  var p = PropertiesService.getScriptProperties();
  p.setProperty('LAST_BACKUP', now_()); p.deleteProperty('BACKUP_ERR');
  if (e) { try { photoTidy_(); } catch (x) {} }   // ตั้งเวลาเรียกตอนกลางคืน → จัดรูปเก่าเข้าโฟลเดอร์ปี/เดือนด้วย
  if (!e) Logger.log('✅ สำรองแล้ว: ' + name + (removed ? ' · ลบไฟล์สำรองเก่า ' + removed + ' ไฟล์' : ''));
  return { name: name, removed: removed, at: p.getProperty('LAST_BACKUP') };
}
// กด "สำรองตอนนี้" ในแอป (กันกดรัว: ห่างกันอย่างน้อย 10 นาที)
function backupFromApp_(d, who) {
  var p = PropertiesService.getScriptProperties(), lastT = +(p.getProperty('LAST_BACKUP_T') || 0);
  if (Date.now() - lastT < 10 * 60000) return { skipped: true, backup: backupInfo_(bkState_()) };
  var r = backupNow();
  p.setProperty('LAST_BACKUP_T', String(Date.now()));   // นับหลังสำรองสำเร็จ (ล้ม = กดใหม่ได้ทันที)
  log_(who, 'สำรองข้อมูล', '', r.name);
  return { name: r.name, backup: backupInfo_(bkState_()) };
}
// มีตั้งเวลาสำรองไว้ไหม ไม่มี = สร้าง (เช็กจริงวันละครั้ง · force = เช็กเดี๋ยวนี้)
function ensureBackup_(force) {
  var p = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  if (!force && p.getProperty('BACKUP_CHK') === day) return bkState_();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return bkState_();   // อีกเครื่องกำลังเช็ก/บันทึกอยู่ → ไว้เช็กรอบหน้า
  try {
    var mine = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'backupNow'; });
    mine.slice(1).forEach(function (t) { ScriptApp.deleteTrigger(t); });   // มีซ้ำ = เหลืออันเดียว
    if (!mine.length) ScriptApp.newTrigger('backupNow').timeBased().everyDays(1).atHour(BACKUP_HOUR).nearMinute(0).inTimezone(TZ).create();
    p.setProperty('BACKUP_ON', '1'); p.deleteProperty('BACKUP_ERR');
  } catch (e) {
    p.setProperty('BACKUP_ON', '0');
    p.setProperty('BACKUP_ERR', 'ต้องให้เจ้าของ Sheet กด setup ในหน้า Apps Script 1 ครั้ง (' + String(e && e.message || e).slice(0, 120) + ')');
  }
  p.setProperty('BACKUP_CHK', day);
  lock.releaseLock();
  return { on: p.getProperty('BACKUP_ON') === '1', err: p.getProperty('BACKUP_ERR') || '' };
}
function bkState_() {
  var p = PropertiesService.getScriptProperties();
  return { on: p.getProperty('BACKUP_ON') === '1', err: p.getProperty('BACKUP_ERR') || '' };
}
function backupInfo_(st) {
  var p = PropertiesService.getScriptProperties();
  return { on: st.on, err: st.err, last: p.getProperty('LAST_BACKUP') || '', hour: BACKUP_HOUR, days: BACKUP_DAYS };
}
