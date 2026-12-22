/**
 * ตรวจรูปใบปลดสาย — เซิร์ฟเวอร์ (Google Apps Script) · แอปแยกจากระบบบันทึกงานศิวภัทร
 *
 * ทำอะไร
 *  - รูปใบปลดสาย 1 / งานเตือน ที่พนักงานส่งในกลุ่ม LINE (หรืออัปโหลดจากโฟลเดอร์ในคอม) → เก็บใน Google Drive
 *    รูปใบปลดสาย / 2569 / 12 ธันวาคม / 11-12-2569 ปลด1 ทริป 500 บาส / 55190084 11-12-2569 ปลด1 ทริป 500 บาส.jpg
 *  - AI (Gemini) อ่าน "เครื่องวัดเลขที่" แล้วเปลี่ยนชื่อไฟล์ให้ · รายการอยู่ในแท็บ Sheet "รูปใบปลด"
 *  - ได้ใบปลดสาย 2 → ตรวจว่าเลขไหนมีรูปใบปลด 1 · เหลือกี่รายที่ไม่มีรูป
 *
 * วิธีติดตั้ง: https://spyclul3.github.io/work/slip/setup.html
 * รหัสลับทุกตัวเก็บใน Script Properties (⚙️ การตั้งค่าโปรเจกต์ → พร็อพเพอร์ตี้ของสคริปต์) — ห้ามใส่ในไฟล์นี้บน GitHub
 *   TEAM_KEY     รหัสทีม (กด setup แล้วระบบสร้างให้)
 *   GEMINI_KEY   รหัส AI อ่านเลขเครื่องวัด (ใช้รหัสเดียวกับแอปศิวภัทรได้)
 *   LINE_TOKEN   Channel access token ของบอท LINE (ตัวเดียวกับแอปศิวภัทรได้)
 *   (ชื่อแบบแอปศิวภัทร KEY_TEAM_KEY / KEY_GEMINI_KEY / KEY_LINE_TOKEN ก็อ่านได้)
 */

// ===== ตั้ง/เปลี่ยนรหัส: พิมพ์ระหว่าง '' → 💾 บันทึก → เรียกใช้ saveKeys → ลบออกให้เหลือ '' → 💾 บันทึก =====
// ⚠️ ไฟล์ต้นฉบับอยู่บน GitHub แบบสาธารณะ: ใส่รหัสเฉพาะในหน้า Apps Script ของคุณเอง
var NEW_KEYS = { TEAM_KEY: '', GEMINI_KEY: '', LINE_TOKEN: '' };

var VER = 30;
var APP_MARK = 'แอปตรวจรูปใบปลดสาย';   // ระบบส่งโค้ดอัตโนมัติใช้คำนี้เช็กว่าเป็นโปรเจกต์ที่ถูกต้อง (ห้ามลบ)
var TZ = 'Asia/Bangkok';
var SLIP_TAB = 'รูปใบปลด', TEAM_TAB = 'พนักงาน', LOG_TAB = 'ประวัติการแก้ไข', SLIP_FOLDER = 'รูปใบปลดสาย', SLIP_LABEL_H = 16;
var SLIP_HEAD = ['ID', 'เวลาส่ง', 'วันที่', 'ประเภท', 'ทริปงาน', 'ผู้ส่ง', 'เครื่องวัดเลขที่', 'MRU', 'สถานะ', 'รูป', 'ที่มา', 'หมายเหตุ'];
var SLIP_TYPES = ['ปลด1', 'งานเตือน'];
var ST = { wait: 'รออ่าน', ok: 'อ่านแล้ว', bad: 'อ่านไม่ได้', hand: 'แก้เอง' };
var DEFAULT_WORKERS = ['แจ็ค', 'บาส', 'เดียร์', 'ไมค์', 'เชษ', 'ก๊อต', 'เนส', 'เปรี้ยว'];
var TH_MON = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

function saveKeys() {
  var out = saveKeys_();
  if (!out.length) out.push("(ยังไม่มีค่าใหม่ใน NEW_KEYS — พิมพ์รหัสระหว่าง '' แล้วกด 💾 บันทึก ก่อน)");
  out.push('🔒 รหัสทีมตอนนี้: ' + (prop_('TEAM_KEY') || '(ยังไม่มี — กดเรียกใช้ setup)'));
  ['GEMINI_KEY', 'LINE_TOKEN'].forEach(function (k) { out.push('· ' + k + ' ตอนนี้: ' + mask_(prop_(k))); });
  Logger.log(out.join('\n'));
}
function saveKeys_() {
  var p = PropertiesService.getScriptProperties(), out = [];
  Object.keys(NEW_KEYS).forEach(function (k) {
    var v = String(NEW_KEYS[k] || '').trim();
    if (!v) return;
    if (k === 'TEAM_KEY' && v.length < 4) { out.push('❌ รหัสทีมต้องยาวอย่างน้อย 4 ตัว — ยังไม่ได้เปลี่ยน'); return; }
    p.setProperty(k, v);
    p.deleteProperty('KEY_' + k);
    if (k === 'TEAM_KEY') { CacheService.getScriptCache().remove('BADKEY'); out.push('✅ เปลี่ยนรหัสทีมเป็น: ' + v); }
    else out.push('✅ บันทึก ' + k + ' = ' + mask_(v));
  });
  return out;
}
function mask_(v) { v = String(v || ''); return v ? v.slice(0, 4) + '…' + v.slice(-3) + ' (' + v.length + ' ตัว)' : '(ยังไม่มี)'; }
function prop_(name) {
  var p = PropertiesService.getScriptProperties();
  return String(p.getProperty(name) || p.getProperty('KEY_' + name) || '').trim();
}

// ===== กด "เรียกใช้" ฟังก์ชันนี้ 1 ครั้งในหน้า Apps Script: สร้างตาราง + โฟลเดอร์ + รหัสทีม + ขอสิทธิ์ =====
function setup() {
  slipSheet_(); teamSheet_(); logSheet_(); slipRoot_(); tokSecret_();
  var saved = saveKeys_(), key = prop_('TEAM_KEY'), made = false;
  if (!key) { key = String(100000 + Math.floor(Math.random() * 900000)); PropertiesService.getScriptProperties().setProperty('TEAM_KEY', key); made = true; }
  try { ScriptApp.getProjectTriggers(); } catch (e) { /* ขอสิทธิ์ตั้งเวลา */ }
  Logger.log(saved.concat([
    '✅ ตั้งค่าเสร็จแล้ว (' + APP_MARK + ' เวอร์ชัน ' + VER + ')',
    '🔒 รหัสทีม: ' + key + (made ? '   ← สร้างให้ใหม่' : '') + '   (ใส่ในแอปครั้งแรกครั้งเดียว)',
    prop_('GEMINI_KEY') ? '🤖 AI อ่านเลข: มีรหัสแล้ว (กด testAI เพื่อลอง)' : '🤖 AI อ่านเลข: ยังไม่ได้ตั้ง GEMINI_KEY ← ต้องตั้ง',
    prop_('LINE_TOKEN') ? '💬 บอท LINE: มีรหัสแล้ว' : '💬 บอท LINE: ยังไม่ได้ตั้ง LINE_TOKEN (ไม่ตั้งก็อัปโหลดจากคอมได้)',
    '📁 โฟลเดอร์รูปใน Google Drive: ' + SLIP_FOLDER
  ]).join('\n'));
  return key;
}

function doGet(e) { var d = { app: 'slip', ver: VER, setup: setupState_(), ai: aiNow_() }; if (e && e.parameter && e.parameter.check) d.check = checkOthers_(); return out_({ ok: true, data: d }); }
// ตรวจรหัสเจ้าอื่น (ไม่ต้องใช้รหัสทีม · ไม่บอกค่ารหัส): รหัสใช้ได้ไหม + ลองส่งรูปเล็ก 1 จุดให้แต่ละรุ่น (จำผล 6 ชม. กันเปลืองโควตา)
var DOT_PNG = 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAJ0lEQVR4nO3NMQ0AAAwDoPpXVllVsWMJGCA9FoFAIBAIBAKBQPAlGGDXYIj+Um+RAAAAAElFTkSuQmCC';
function checkOthers_() {
  var c = CacheService.getScriptCache(), res = {};
  for (var id in OTHERS) {
    var P = OTHERS[id], key = prop_(P.prop);
    if (!key) { res[P.name] = 'ยังไม่ใส่รหัส'; continue; }
    var ck = 'CHK1' + id + key.slice(-6), hit = c.get(ck);
    if (hit) { try { res[P.name] = JSON.parse(hit); continue; } catch (e) { /* ตรวจใหม่ */ } }
    var o = {};
    if (id === 'or') {
      try { var r = UrlFetchApp.fetch('https://openrouter.ai/api/v1/key', { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key } });
        o.key = r.getResponseCode() === 200 ? 'ใช้ได้' : 'ใช้ไม่ได้ (' + r.getResponseCode() + ')';
        if (r.getResponseCode() === 200) { var kd = JSON.parse(r.getContentText()).data || {}; o.free = kd.is_free_tier; } } catch (e) { o.key = 'ต่อไม่ได้'; }
    }
    o.models = {};
    otherModels_(id, key).forEach(function (m) {
      try {
        var r2 = UrlFetchApp.fetch(P.url, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
          payload: JSON.stringify({ model: m, max_tokens: 20, temperature: 0, messages: [{ role: 'user', content: [{ type: 'text', text: 'Reply with JSON only: {"ok":true}' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,' + DOT_PNG } }] }] }) });
        var code = r2.getResponseCode(), msg = '';
        try { msg = String(((JSON.parse(r2.getContentText()) || {}).error || {}).message || ''); } catch (e) { /* ไม่มีข้อความ */ }
        o.models[m] = code === 200 ? 'ใช้ได้ ✓' : code + ' ' + msg.replace(/sk-[A-Za-z0-9_-]+/g, '***').slice(0, 140);
      } catch (e) { o.models[m] = 'ต่อไม่ได้'; }
    });
    c.put(ck, JSON.stringify(o), 21600);
    res[P.name] = o;
  }
  return res;
}
// ดูได้โดยไม่ต้องใช้รหัสทีม: รุ่น AI ที่โควตาหมดอยู่ตอนนี้ + รุ่นสำรอง (Gemma) ที่หาเจอ · ไม่บอกค่ารหัส
function aiNow_() {
  var key = prop_('GEMINI_KEY'); if (!key) return {};
  var st = gemState_(key), now = Date.now(), out = {};
  Object.keys(st).forEach(function (m) { if (st[m].until > now) out[m] = st[m].why + ' ถึง ' + new Date(st[m].until).toISOString().slice(11, 16) + ' UTC'; });
  var sp = []; try { sp = spare_(key); } catch (e) { /* ไม่เป็นไร */ }
  var oth = {};
  for (var id in OTHERS) { var k = prop_(OTHERS[id].prop); if (!k) { oth[OTHERS[id].name] = 'ยังไม่ใส่รหัส'; continue; }
    var so = gemState_(k), L = []; try { L = otherModels_(id, k); } catch (e) { /* ไม่เป็นไร */ }
    oth[OTHERS[id].name] = L.map(function (m) { var x = so[id + ':' + m]; return m + (x && x.until > now ? ' (' + x.why + ')' : ''); }); }
  return { out: out, spare: sp, others: oth, last: CacheService.getScriptCache().get('GEMLAST' + kid_(key)) || '' };
}


// สถานะการตั้งค่า (ไม่ต้องใช้รหัสทีม): บอกแค่ ใช้ได้/ไม่ได้ ไม่บอกค่ารหัส · จำผล 30 นาที กันเรียกถี่
function setupState_() {
  // เปลี่ยนรหัส = เช็กใหม่ทันที (กุญแจแคชผูกกับรหัสแบบแฮช ไม่เก็บตัวรหัส)
  var raw = prop_('TEAM_KEY') + '|' + prop_('GEMINI_KEY') + '|' + prop_('LINE_TOKEN'), h = 5381;
  for (var i = 0; i < raw.length; i++) h = ((h * 33) ^ raw.charCodeAt(i)) >>> 0;
  var ck = 'SETUPST' + VER + h.toString(36);
  var c = CacheService.getScriptCache(), hit = c.get(ck);
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* อ่านใหม่ */ } }
  var st = { team: !!prop_('TEAM_KEY'), ai: 'none', line: 'none', webhook: 'none' };
  var g = prop_('GEMINI_KEY');
  if (g) {
    try {
      var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { muteHttpExceptions: true, headers: { 'x-goog-api-key': g } });
      st.ai = r.getResponseCode() === 200 ? 'ok' : 'bad';
    } catch (e) { st.ai = 'err'; }
  }
  var t = prop_('LINE_TOKEN');
  if (t) {
    try {
      var h = { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + t } };
      var b = UrlFetchApp.fetch('https://api.line.me/v2/bot/info', h);
      st.line = b.getResponseCode() === 200 ? 'ok' : 'bad';
      if (st.line === 'ok') { try { st.bot = String(JSON.parse(b.getContentText() || '{}').displayName || ''); } catch (e) { /* ไม่มีชื่อ */ } }   // ชื่อบอท (เปิดเผยอยู่แล้ว) ไว้ดูว่าเป็นบอทตัวไหน
      if (st.line === 'ok') {
        var w = UrlFetchApp.fetch('https://api.line.me/v2/bot/channel/webhook/endpoint', h);
        if (w.getResponseCode() === 200) {
          var j = JSON.parse(w.getContentText() || '{}'), ep = String(j.endpoint || ''), me = '';
          try { me = String(ScriptApp.getService().getUrl() || ''); } catch (e) { /* ไม่มี */ }
          var id = (me.match(/\/macros\/s\/([^/]+)/) || [])[1] || '';
          st.webhook = !ep ? 'none' : (id && ep.indexOf(id) >= 0 ? 'here' : 'other') + (j.active ? '' : '-off');
        }
      }
    } catch (e) { st.line = st.line === 'none' ? 'err' : st.line; }
  }
  c.put(ck, JSON.stringify(st), 1800);
  return st;
}

// คำสั่งที่หน้าเว็บเรียกได้ (ต้องผ่านรหัสทีมทุกครั้ง)
var API_ = { info: info_, list: list_, check: check_, set: set_, del: del_, add: add_, photo: photo_, readList: readList_, readPhoto: readPhoto_, testKey: testKey_, poolList: poolList_, poolAdd: poolAdd_, poolDel: poolDel_, run: runApi_, addWorker: addWorker_, setKey: setKey_ };
var CUR_USER = '';

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'ข้อมูลไม่ถูกต้อง' }); }
  if (req && Array.isArray(req.events)) {   // จาก LINE (webhook) — ไม่มีรหัสทีม · รูปต้องดึงจาก LINE ด้วย LINE_TOKEN ของเราเท่านั้น
    try { lineWebhook_(req.events); } catch (x) { console.error(x); }
    return out_({ ok: true });
  }
  var bad = checkKey_(req.key, req.tok);
  if (bad) return out_(bad);
  var tok = '';
  try { if (!tokId_(req.tok)) tok = tokMake_(); } catch (x) { /* ออกบัตรรอบหน้า */ }   // รหัสถูกแต่ยังไม่มีบัตรเครื่อง
  var fn = API_[req.fn];
  if (!fn) return out_({ ok: false, error: 'ไม่รู้จักคำสั่ง "' + clean_(req.fn).slice(0, 30) + '" (แอปกับ Apps Script อาจคนละเวอร์ชัน)' });
  CUR_USER = clean_(req.who).slice(0, 40) || 'ไม่ระบุ';
  var res;
  try { res = { ok: true, data: fn(req.args || {}) }; }
  catch (x) { res = { ok: false, error: String((x && x.message) || x) }; }
  if (tok) res.tok = tok;
  return out_(res);
}
// รหัสทีมบังคับ · กันคนนอกสุ่มเดารหัส:
//  - เครื่องที่ใส่รหัสถูกแล้ว ได้ "บัตรเครื่อง" (tok) ที่เซิร์ฟเวอร์เซ็นไว้ → ส่งมาพร้อมรหัสทุกครั้ง ไม่โดนพักแม้มีคนอื่นใส่ผิด
//  - คำขอที่ไม่มีบัตรเครื่อง: ใส่ผิดรวมกันเกิน 20 ครั้งใน 10 นาที → พักไว้ 10 นาที
//  - บัตรเครื่องใบไหนใส่รหัสผิดเกิน 20 ครั้งใน 10 นาที → ใบนั้นใช้กฎแบบไม่มีบัตรชั่วคราว
var BAD_MAX = 20, BAD_SECS = 600;
function checkKey_(k, tok) {
  var key = prop_('TEAM_KEY');
  if (!key) return { ok: false, noKey: true, error: 'ยังไม่ได้ตั้งรหัสทีม — เจ้าของต้องเปิดหน้า Apps Script แล้วกดเรียกใช้ setup 1 ครั้ง' };
  var given = String(k == null ? '' : k).trim();
  if (!given) return { ok: false, badKey: true, needKey: true, error: 'กรุณาใส่รหัสทีม' };
  var c = CacheService.getScriptCache(), tid = tokId_(tok), slot = tid ? 'BADKEY_T_' + tid : 'BADKEY';
  if (tid && Number(c.get(slot) || 0) >= BAD_MAX) { tid = ''; slot = 'BADKEY'; }   // บัตรนี้ใส่ผิดบ่อยเกิน → ใช้กฎแบบไม่มีบัตร
  if (tid && given === key) return null;   // เครื่องที่มีบัตร + รหัสถูก → ผ่านเสมอ
  var n = Number(c.get(slot) || 0);
  if (!tid && n >= BAD_MAX) return { ok: false, locked: true, error: 'มีการใส่รหัสทีมผิดหลายครั้ง ระบบพักไว้ 10 นาที — รอสักครู่แล้วลองใหม่' };
  if (given === key) return null;
  c.put(slot, String(n + 1), BAD_SECS);
  Utilities.sleep(700);
  return { ok: false, badKey: true, error: 'รหัสทีมไม่ถูกต้อง' };
}
// ===== บัตรเครื่อง = รหัสสุ่ม + "." + ลายเซ็น HMAC-SHA256 (ความลับสร้างเองครั้งเดียว เก็บใน Script Properties) =====
function b64u_(bytes) { return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, ''); }
function tokSecret_() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty('DEVICE_SECRET');
  if (s) return s;
  return withLock_(function () {   // กันสองคำขอแรกสร้างความลับคนละค่าพร้อมกัน
    var s2 = p.getProperty('DEVICE_SECRET');
    if (!s2) { s2 = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('DEVICE_SECRET', s2); }
    return s2;
  });
}
function tokSig_(id, sec) { return b64u_(Utilities.computeHmacSha256Signature(id, sec)); }
function tokMake_() { var sec = tokSecret_(), id = Utilities.getUuid().replace(/-/g, '').toLowerCase(); return sec && /^[0-9a-f]{32}$/.test(id) ? id + '.' + tokSig_(id, sec) : ''; }
function tokId_(t) {   // ลายเซ็นถูก = รหัสบัตร · ไม่ถูก/ไม่มี = ''
  var m = /^([0-9a-f]{32})\.([A-Za-z0-9_-]{40,50})$/.exec(String(t || ''));
  var sec = m && PropertiesService.getScriptProperties().getProperty('DEVICE_SECRET');
  if (!sec) return '';
  var want = tokSig_(m[1], sec), got = m[2], diff = want.length ^ got.length;
  for (var i = 0; i < want.length && i < got.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff ? '' : m[1];
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ===== เครื่องมือเล็ก ๆ =====
function clean_(s) { return String(s == null ? '' : s).replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function thDigits_(s) { return String(s == null ? '' : s).replace(/[๐-๙]/g, function (c) { return String('๐๑๒๓๔๕๖๗๘๙'.indexOf(c)); }); }
function num_(s) { return thDigits_(s).replace(/\D/g, '').replace(/^0+(?=\d)/, ''); }
// เลขเครื่องวัด 8 หลัก: เก็บเลข 0 ข้างหน้าไว้ (อาจขึ้นต้นด้วย 0) · เลขที่ระบบเติม 0 ข้างหน้าจนยาว → ใช้ 8 ตัวท้าย
function meter_(s) { var d = thDigits_(s).replace(/\D/g, ''); return d.length > 8 && /^0+$/.test(d.slice(0, -8)) ? d.slice(-8) : d; }
function pad2_(n) { return (n < 10 ? '0' : '') + n; }
function dayTh_(d) { return d.slice(8, 10) + '-' + d.slice(5, 7) + '-' + (+d.slice(0, 4) + 543); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function stamp_(d) { return Utilities.formatDate(d || new Date(), TZ, 'd/M/yyyy, H:mm:ss'); }
function withLock_(f) {
  var l = LockService.getScriptLock();
  l.waitLock(25000);
  try { return f(); } finally { try { l.releaseLock(); } catch (e) { /* ข้าม */ } }
}
function tab_(name, head) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function logSheet_() { return tab_(LOG_TAB, ['เวลา', 'ผู้แก้', 'ทำอะไร', 'ID', 'เครื่องวัดเลขที่', 'รายละเอียด']); }
function log_(act, id, meter, txt) {
  try { logSheet_().appendRow([stamp_(), CUR_USER || 'ระบบ', act, id, meter, String(txt || '').slice(0, 300)]); } catch (e) { /* ข้าม */ }
}

// ===== พนักงาน (แท็บ "พนักงาน" คอลัมน์ A · เพิ่ม/ลบชื่อในชีตได้เลย) =====
function teamSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(TEAM_TAB);
  if (!sh) { sh = ss.insertSheet(TEAM_TAB); sh.getRange(1, 1, DEFAULT_WORKERS.length + 1, 1).setValues([['ชื่อ']].concat(DEFAULT_WORKERS.map(function (w) { return [w]; }))); sh.getRange(1, 1).setFontWeight('bold'); }
  return sh;
}
function workers_() {
  var sh = teamSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  var seen = {};
  return sh.getRange(2, 1, last - 1, 1).getDisplayValues().map(function (r) { return clean_(r[0]); }).filter(function (x) { return x && !seen[x] && (seen[x] = 1); });
}
function addWorker_(a) {
  var n = clean_(a.name).slice(0, 30);
  if (!n) throw new Error('ใส่ชื่อก่อน');
  withLock_(function () { if (workers_().indexOf(n) < 0) teamSheet_().appendRow([n]); });
  return workers_();
}
// ชื่อใน LINE / ชื่อโฟลเดอร์ → ชื่อพนักงาน (ตรงกัน หรือมีชื่อพนักงานอยู่ในนั้น เช่น "บาส ศิวภัทร" → บาส)
function who_(name) {
  name = clean_(name).slice(0, 30);
  if (!name) return '';
  var ws = workers_();
  if (ws.indexOf(name) >= 0) return name;
  return ws.filter(function (x) { return x.length >= 2 && name.indexOf(x) >= 0; }).sort(function (a, b) { return b.length - a.length; })[0] || name;
}

// ===== แท็บ "รูปใบปลด" =====
function slipSheet_() { return tab_(SLIP_TAB, SLIP_HEAD); }
function slipHead_(sh) {
  var h = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(function (x) { return String(x).trim(); }), n = h.length;
  while (n && !h[n - 1]) n--;
  h = h.slice(0, n);
  var miss = SLIP_HEAD.filter(function (k) { return h.indexOf(k) < 0; });
  if (miss.length) { sh.getRange(1, h.length + 1, 1, miss.length).setValues([miss]).setFontWeight('bold'); h = h.concat(miss); }
  return h;
}
function rows_() {   // { sh, h, rows:[{_r: แถวในชีต, ...}] }
  var sh = slipSheet_(), h = slipHead_(sh), last = sh.getLastRow(), rows = [];
  if (last >= 2) sh.getRange(2, 1, last - 1, h.length).getDisplayValues().forEach(function (r, i) {
    if (!r.some(function (x) { return x !== ''; })) return;
    var o = { _r: i + 2 };
    h.forEach(function (k, j) { o[k] = r[j]; });
    rows.push(o);
  });
  return { sh: sh, h: h, rows: rows };
}
function put_(sh, h, rowNo, o) {
  Object.keys(o).forEach(function (k) { var c = h.indexOf(k); if (c >= 0) sh.getRange(rowNo, c + 1).setNumberFormat('@').setValue(String(o[k] == null ? '' : o[k])); });
}
function arr_(r) { return [r.ID, r['เวลาส่ง'], r['วันที่'], r['ประเภท'], r['ทริปงาน'], r['ผู้ส่ง'], r['เครื่องวัดเลขที่'], r.MRU, r['สถานะ'], r['รูป'], r['ที่มา'], r['หมายเหตุ']]; }

// ข้อความทริป: "ปลด1 ทริป 500" / "ปลดสาย 1 ทริป500 บาส" / "งานเตือน ทริป 300" / "เตือน ทริป 300"
function label_(t) {
  var x = thDigits_(t).replace(/\s+/g, ' ').trim();
  var m = x.match(/^(ปลด\s*(?:สาย)?\s*(?:1|หนึ่ง)|(?:งาน\s*)?เตือน)\s*(?:ทริป|ทริบ|ทิป|trip)\s*(\d{2,4})(?:\s+(.{1,30}))?$/i);
  if (!m) return null;
  return { t: /เตือน/.test(m[1]) ? 'งานเตือน' : 'ปลด1', trip: m[2], name: clean_(m[3] || '').replace(/\d+/g, '').trim() };
}

// ===== Google Drive: รูปใบปลดสาย / 2569 / 12 ธันวาคม / 11-12-2569 ปลด1 ทริป 500 บาส =====
var ROOT_ = null, DIRS_ = {};
function slipRoot_() {
  if (ROOT_) return ROOT_;
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('SLIP_ROOT');
  if (id) { try { ROOT_ = DriveApp.getFolderById(id); if (!ROOT_.isTrashed()) return ROOT_; } catch (e) { ROOT_ = null; } }
  ROOT_ = DriveApp.createFolder(SLIP_FOLDER);
  p.setProperty('SLIP_ROOT', ROOT_.getId());
  return ROOT_;
}
function sub_(p, name) { var it = p.getFoldersByName(name); return it.hasNext() ? it.next() : p.createFolder(name); }
function dir_(o) {
  var d = o['วันที่'], m = +d.slice(5, 7), nm = clean_(dayTh_(d) + ' ' + o['ประเภท'] + (o['ทริปงาน'] ? ' ทริป ' + o['ทริปงาน'] : '') + ' ' + (o['ผู้ส่ง'] || ''));
  if (DIRS_[nm]) return DIRS_[nm];
  var yf = sub_(slipRoot_(), String(+d.slice(0, 4) + 543)), mf = sub_(yf, pad2_(m) + ' ' + TH_MON[m - 1]);
  return (DIRS_[nm] = sub_(mf, nm));
}
function name_(o, st) {
  var head = num_(o['เครื่องวัดเลขที่']) || (st === ST.wait ? 'รออ่าน' : 'อ่านไม่ออก');
  return clean_([head, dayTh_(o['วันที่']), o['ประเภท'], o['ทริปงาน'] ? 'ทริป ' + o['ทริปงาน'] : '', o['ผู้ส่ง']].filter(Boolean).join(' ')).slice(0, 110);
}
function free_(dir, base, self) {   // ชื่อซ้ำ (ถ่ายใบเดียวกัน 2 รูป) → "… (2).jpg"
  for (var k = 1; k < 40; k++) {
    var nm = base + (k > 1 ? ' (' + k + ')' : '') + '.jpg', it = dir.getFilesByName(nm), clash = false;
    while (it.hasNext()) { var f = it.next(); if (f.getId() !== self && !f.isTrashed()) { clash = true; break; } }
    if (!clash) return nm;
  }
  return base + ' ' + Date.now() + '.jpg';
}
// เปิดได้เฉพาะไฟล์ใต้โฟลเดอร์รูปใบปลดสาย (ไฟล์ → ทริป → เดือน → ปี → โฟลเดอร์หลัก)
function file_(fid) {
  var f;
  try { f = DriveApp.getFileById(String(fid)); } catch (e) { return null; }
  var root = slipRoot_().getId(), lv = [f];
  for (var d = 0; d < 4 && lv.length; d++) {
    var nx = [];
    lv.forEach(function (x) { var ps = x.getParents(); while (ps.hasNext()) { var p = ps.next(); if (p.getId() === root) nx.ok = true; nx.push(p); } });
    if (nx.ok) return f;
    lv = nx;
  }
  return null;
}
function sync_(o, st) {   // ย้าย/ตั้งชื่อไฟล์ตามข้อมูลล่าสุด
  try {
    var f = file_(o['รูป']);
    if (!f) return;
    var dir = dir_(o), ps = f.getParents();
    if (!(ps.hasNext() && ps.next().getId() === dir.getId())) f.moveTo(dir);
    var nm = free_(dir, name_(o, st), f.getId());
    if (f.getName() !== nm) f.setName(nm);
  } catch (e) { /* ไฟล์หาย → ข้าม */ }
}
// เก็บรูปใหม่ → แถว "รออ่าน" · ID ซ้ำ (LINE ส่งซ้ำ / อัปโหลดโฟลเดอร์เดิมซ้ำ) = ไม่เก็บซ้ำ
function save_(m, bytes) {
  return withLock_(function () {
    var S = rows_(), hit = S.rows.filter(function (r) { return r.ID === m.ID; })[0];
    if (hit) return { dup: true, id: m.ID, row: arr_(hit) };
    var o = {}, k;
    for (k in m) o[k] = m[k];
    o['เครื่องวัดเลขที่'] = ''; o.MRU = ''; o['สถานะ'] = ST.wait; o['หมายเหตุ'] = '';
    var dir = dir_(o), f = dir.createFile(Utilities.newBlob(bytes, 'image/jpeg', free_(dir, name_(o, ST.wait), '')));
    o['รูป'] = f.getId();
    var rowNo = Math.max(2, S.sh.getLastRow() + 1);
    S.sh.getRange(rowNo, 1, 1, S.h.length).setNumberFormat('@').setValues([S.h.map(function (x) { return String(o[x] == null ? '' : o[x]); })]);
    return { id: m.ID, fileId: f.getId() };
  });
}

// ===== LINE =====
// บอทเก็บรูปปิดอยู่ (12/12 เจ้าของงานเลือกบันทึกรูปลงคอมเอง) · เปิดอีกครั้ง = Script Property LINE_PHOTOS = 1
function lineWebhook_(events) {
  if (prop_('LINE_PHOTOS') !== '1') return;
  events.forEach(function (ev) {
    try {
      if (ev.type === 'join') { reply_(ev.replyToken, helpTxt_()); return; }
      if (ev.type !== 'message' || !ev.message) return;
      if (ev.message.type === 'image') image_(ev);
      else if (ev.message.type === 'text') text_(ev, thDigits_(ev.message.text).trim());
    } catch (e) { console.error(e); }
  });
}
function reply_(tok, text) {
  var t = prop_('LINE_TOKEN');
  if (!t || !tok) return;
  UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + t }, payload: JSON.stringify({ replyToken: tok, messages: [{ type: 'text', text: String(text).slice(0, 4900) }] }) });
}
function lineName_(src) {
  var c = CacheService.getScriptCache(), k = 'LNM' + String(src.userId || ''), hit = c.get(k);
  if (hit) return hit;
  var n = '';
  try {
    var path = src.groupId ? 'group/' + src.groupId + '/member/' + src.userId : src.roomId ? 'room/' + src.roomId + '/member/' + src.userId : 'profile/' + src.userId;
    var r = UrlFetchApp.fetch('https://api.line.me/v2/bot/' + path, { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + prop_('LINE_TOKEN') } });
    if (r.getResponseCode() === 200) n = String(JSON.parse(r.getContentText()).displayName || '');
  } catch (e) { n = ''; }
  if (n) c.put(k, n, 21600);
  return n || 'ไม่ทราบชื่อ';
}
function lkey_(src) { return 'SLIPL_' + String(src.groupId || src.roomId || src.userId || '') + '_' + String(src.userId || ''); }
function image_(ev) {
  var src = ev.source || {}, p = PropertiesService.getScriptProperties(), key = lkey_(src), raw = p.getProperty(key), tok = prop_('LINE_TOKEN');
  if (!raw || !tok) return false;
  var L = null;
  try { L = JSON.parse(raw); } catch (e) { L = null; }
  if (!L || Date.now() - L.at > SLIP_LABEL_H * 3600000) { p.deleteProperty(key); return false; }
  var cp = ev.message.contentProvider;
  if (cp && cp.type && cp.type !== 'line') return false;
  var r = UrlFetchApp.fetch('https://api-data.line.me/v2/bot/message/' + encodeURIComponent(ev.message.id) + '/content', { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok } });
  if (r.getResponseCode() !== 200) return false;
  var ts = ev.timestamp ? new Date(+ev.timestamp) : new Date();
  var res = save_({ ID: 'L' + ev.message.id, 'เวลาส่ง': stamp_(ts), 'วันที่': Utilities.formatDate(ts, TZ, 'yyyy-MM-dd'), 'ประเภท': L.t, 'ทริปงาน': L.trip, 'ผู้ส่ง': L.who, 'ที่มา': 'LINE' }, r.getBlob().getBytes());
  if (res && !res.dup) kick_();
  return true;
}
function text_(ev, t) {
  var src = ev.source || {}, p = PropertiesService.getScriptProperties(), key = lkey_(src), L = label_(t);
  if (L) {
    var who = L.name ? who_(L.name) : who_(lineName_(src));
    p.setProperty(key, JSON.stringify({ t: L.t, trip: L.trip, who: who, at: Date.now() }));
    reply_(ev.replyToken, '✅ ' + who + ' · ' + L.t + ' ทริป ' + L.trip + '\nส่งรูปใบเข้ามาในแชทนี้ได้เลย (ไม่ต้องทำอัลบั้ม · เลือกหลายรูปส่งทีเดียวได้)\nส่งครบแล้วพิมพ์ "จบทริป"');
    return true;
  }
  if (/^(จบ|ปิด)\s*ทริป$|^ส่งครบ(แล้ว)?$/.test(t)) {
    var raw = p.getProperty(key);
    if (!raw) { reply_(ev.replyToken, 'ยังไม่ได้เริ่มทริป — พิมพ์ เช่น "ปลด1 ทริป 500" ก่อนส่งรูป'); return true; }
    var o = JSON.parse(raw), day = Utilities.formatDate(new Date(o.at), TZ, 'yyyy-MM-dd');
    p.deleteProperty(key);
    reply_(ev.replyToken, '📸 ' + o.who + ' · ' + o.t + ' ทริป ' + o.trip + '\n' + countTxt_(rows_().rows.filter(function (r) { return r['วันที่'] >= day && r['ประเภท'] === o.t && r['ทริปงาน'] === o.trip && r['ผู้ส่ง'] === o.who; })) + '\n(รูปที่ส่งหลังจากนี้จะไม่ถูกเก็บ จนกว่าจะพิมพ์ทริปใหม่)');
    return true;
  }
  if (/^สรุป\s*(ปลด\s*1|ใบปลด|รูปใบปลด|รูป)$/.test(t)) { reply_(ev.replyToken, summary_(today_())); return true; }
  if (/^(วิธีใช้|วิธีส่งรูป)$/.test(t)) { reply_(ev.replyToken, helpTxt_()); return true; }
  return false;
}
function helpTxt_() {
  return '📸 วิธีส่งรูปใบปลด\n1) พิมพ์ทริปก่อน เช่น "ปลด1 ทริป 500" หรือ "งานเตือน ทริป 300"\n2) ส่งรูปเข้าแชทตรง ๆ (ไม่ต้องทำอัลบั้ม)\n3) ส่งครบพิมพ์ "จบทริป"\nพิมพ์ "สรุปรูป" = ดูสรุปวันนี้';
}
function countTxt_(rows) {
  var c = function (s) { return rows.filter(function (r) { return r['สถานะ'] === s; }).length; };
  var ok = c(ST.ok) + c(ST.hand), bad = c(ST.bad), w = c(ST.wait);
  return 'ได้ ' + rows.length + ' รูป · อ่านเลขแล้ว ' + ok + (w ? ' · ⏳ รออ่าน ' + w : '') + (bad ? ' · ⚠️ อ่านไม่ได้ ' + bad + ' (แก้ในแอป)' : '') + (w ? '\n(AI กำลังอ่านเลข ใช้เวลา 1-3 นาที — พิมพ์ "สรุปรูป" เพื่อดูผลอีกครั้ง)' : '');
}
function summary_(day) {
  var rows = rows_().rows.filter(function (r) { return r['วันที่'] === day; }), g = {};
  rows.forEach(function (r) { var k = r['ประเภท'] + ' ทริป ' + (r['ทริปงาน'] || '-') + ' · ' + (r['ผู้ส่ง'] || '-'); (g[k] = g[k] || []).push(r); });
  var ks = Object.keys(g).sort();
  return '📸 รูปใบปลด วันที่ ' + dayTh_(day).replace(/-/g, '/') + (ks.length ? '\n' + ks.map(function (k) { return '• ' + k + ': ' + countTxt_(g[k]); }).join('\n') : '\nยังไม่มีรูป');
}

// ===== คิวอ่านเลข: ตั้งเวลาเอง 1 นาทีหลังมีรูปใหม่ (ยังค้าง = ตั้งต่อ) =====
function kick_(later) {
  var p = PropertiesService.getScriptProperties(), at = +(p.getProperty('SLIP_KICK') || 0);
  if (at && Date.now() - at < 15 * 60000) return;
  try { ScriptApp.newTrigger('slipWork').timeBased().after(later ? 5 * 60000 : 60000).create(); p.setProperty('SLIP_KICK', String(Date.now())); } catch (e) { /* ไม่มีสิทธิ์ → แอปสั่งอ่านเอง */ }
}
function unkick_() {
  try { ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'slipWork') ScriptApp.deleteTrigger(t); }); } catch (e) { /* ข้าม */ }
  PropertiesService.getScriptProperties().deleteProperty('SLIP_KICK');
}
function slipWork() { return run_(300000); }   // ระบบตั้งเวลาเรียก (ห้ามเปลี่ยนชื่อ)
function readNow() { Logger.log(JSON.stringify(run_(300000))); }   // เจ้าของกดในหน้า Apps Script: อ่านรูปที่ค้างทันที

// หน้าเว็บส่งรูปจากโฟลเดอร์ในคอมมาให้อ่านเลข (ไม่เก็บรูป ไม่ลงชีต) · AI ไม่ว่าง = error ให้หน้าเว็บลองใหม่
// a.deep = อ่านใหม่แบบละเอียด (รุ่นอ่านรูปแม่นก่อน) · a.cands = เลขใบปลด 2 ที่ยังไม่มีรูป (+ชื่อ) ให้ AI เทียบ → pick (ต้องให้คนกดยืนยันในหน้าเว็บ)
// รหัส AI ของแต่ละคน (ใส่ในหน้าตั้งค่าของเครื่องตัวเอง) · ใช้เฉพาะคำขอนี้ ไม่เก็บ ไม่จดลงชีต · ไม่ใส่ = ใช้รหัสกลาง GEMINI_KEY
// โควตาของคนนั้นหมด → ไม่ไปใช้รหัสกลาง/รหัสคนอื่น (ไปตัวสำรองฟรีกลาง OpenRouter/Groq แทน)
var USERKEY_ = '';
function userKey_(a) {
  var k = String(a && a.gkey || '').replace(/[\s\u200b-\u200d\u2060\ufeff"'`]/g, '');
  if (!k) return '';
  if (!/^[A-Za-z0-9._\-~+\/=]{20,200}$/.test(k)) throw new Error('รหัส AI ของคุณไม่ถูกรูปแบบ (ไปแก้ที่ ⚙️ ตั้งค่า)');
  return k;
}
function kid_(k) { var h = 5381; for (var i = 0; i < k.length; i++) h = ((h * 33) ^ k.charCodeAt(i)) >>> 0; return h.toString(36) + k.length; }   // ชื่อแทนรหัส (ไม่เก็บตัวรหัส)
// ทดสอบรหัส AI ของคนนั้น: ใช้ได้ไหม + รุ่นไหนโควตาหมดอยู่ (ไม่ใช้โควตาอ่านรูป)
function testKey_(a) {
  var k = userKey_(a); if (!k) throw new Error('ยังไม่ได้ใส่รหัส AI ของคุณ');
  var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { muteHttpExceptions: true, headers: { 'x-goog-api-key': k } });
  var c = r.getResponseCode();
  if (c !== 200) return { ok: false, why: c === 400 || c === 401 || c === 403 ? 'รหัสใช้ไม่ได้ (พิมพ์ผิด หรือถูกลบ)' : 'Google ตอบ ' + c + ' ลองใหม่ภายหลัง' };
  var st = gemState_(k), now = Date.now(), out = [];
  Object.keys(st).forEach(function (m) { if (st[m].until > now && st[m].why !== 'ไม่มีรุ่น') out.push(m + ' (' + st[m].why + ')'); });
  return { ok: true, out: out };
}
// ===== รหัส AI ของทีม: ใส่ครั้งเดียวที่เซิร์ฟเวอร์ ใช้ได้ทุกเครื่อง =====
// เก็บใน Script Properties ชื่อ GEMINI_KEYS (JSON [{n:ชื่อ,k:รหัส,at:วันที่}]) · ใส่/ลบจากหน้า ⚙️ ตั้งค่า (ต้องมีรหัสทีม) · ไม่ส่งค่ารหัสกลับไปหน้าเว็บ
// ใส่ได้เฉพาะรหัสที่เจ้าของสร้างจากบัญชี Google ของตัวเองและยินยอมให้ทีมใช้ (หน้าเว็บต้องติ๊กยืนยัน)
// โควตาฟรีวันนี้ของคนหนึ่งหมด → ใช้รหัสคนถัดไป · ติดเพดานต่อนาที = รอตามปกติ (ไม่สลับคน)
var POOLKEY_ = '', NOOTHERS_ = false, POOL_MAX = 20;
function poolRaw_() {
  try { var L = JSON.parse(PropertiesService.getScriptProperties().getProperty('GEMINI_KEYS') || '[]'); return Array.isArray(L) ? L.filter(function (e) { return e && e.n && e.k; }) : []; } catch (e) { return []; }
}
// ชื่อเจ้าของรหัสกลาง GEMINI_KEY (เปลี่ยนได้ที่ Script Property CENTRAL_NAME)
function centralName_() { return String(prop_('CENTRAL_NAME') || 'แจ็ค').replace(/[\r\n\t<>"'`\\]+/g, ' ').trim().slice(0, 30) || 'แจ็ค'; }
function poolKeys_() {   // คนในทีมก่อน · รหัสกลาง GEMINI_KEY ไว้ท้ายสุด
  var L = poolRaw_().map(function (e) { return { n: String(e.n), k: String(e.k) }; }), g = prop_('GEMINI_KEY');
  if (g && !L.some(function (e) { return e.k === g; })) L.push({ n: centralName_(), k: g });
  return L;
}
function poolOut_(k) { return CacheService.getScriptCache().get('POOLOUT' + kid_(k)) || ''; }
function poolMark_(k, secs, why) { try { CacheService.getScriptCache().put('POOLOUT' + kid_(k), why || 'วัน', Math.max(60, Math.min(21600, secs))); } catch (e) { /* ไม่เป็นไร */ } }
function poolName_(n) {
  n = String(n || '').replace(/[\r\n\t<>"'`\\]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!n) throw new Error('ใส่ชื่อเจ้าของรหัสก่อน');
  return n;
}
function poolList_() {
  var g = prop_('GEMINI_KEY');
  return { list: poolRaw_().map(function (e) { var o = poolOut_(e.k); return { n: e.n, tail: String(e.k).slice(-4), at: e.at || '', out: o ? (o === 'รหัส' ? 'รหัสใช้ไม่ได้' : 'โควตาวันนี้หมด') : '' }; }),
    central: !!g, cname: centralName_(), max: POOL_MAX };
}
function poolAdd_(a) {
  if (!a || a.consent !== true) throw new Error('ต้องติ๊กยืนยันก่อนว่าเจ้าของรหัสสร้างจากบัญชีของตัวเองและยินยอมให้ทีมใช้');
  var n = poolName_(a.n), k = userKey_({ gkey: a.gkey });
  if (!k) throw new Error('ยังไม่ได้ใส่รหัส AI');
  var t = testKey_({ gkey: k });
  if (!t.ok) throw new Error('รหัสของ ' + n + ': ' + t.why);
  return withLock_(function () {
    var L = poolRaw_().filter(function (e) { return e.n !== n && e.k !== k; });
    if (L.length >= POOL_MAX) throw new Error('เก็บได้สูงสุด ' + POOL_MAX + ' คน');
    L.push({ n: n, k: k, at: today_() });
    PropertiesService.getScriptProperties().setProperty('GEMINI_KEYS', JSON.stringify(L));
    log_('เพิ่มรหัส AI ของทีม', '', '', n);
    return poolList_();
  });
}
function poolDel_(a) {
  var n = String(a && a.n || '');
  return withLock_(function () {
    var L = poolRaw_(), M = L.filter(function (e) { return e.n !== n; });
    if (M.length === L.length) throw new Error('ไม่พบรหัสของ ' + n);
    PropertiesService.getScriptProperties().setProperty('GEMINI_KEYS', JSON.stringify(M));
    log_('ลบรหัส AI ของทีม', '', '', n);
    return poolList_();
  });
}
function readPhoto_(a) {
  USERKEY_ = userKey_(a); POOLKEY_ = ''; NOOTHERS_ = false;
  if (USERKEY_) return readPhoto0_(a);   // เครื่องที่ใส่รหัสของตัวเองไว้ = แบบเดิม
  var L = poolKeys_();
  if (L.length < 2) return readPhoto0_(a);   // มีรหัสเดียว = แบบเดิม
  var live = L.filter(function (e) { return !poolOut_(e.k); });
  if (!live.length) live = [L[L.length - 1]];   // หมดทุกคน → ลองคนสุดท้าย (ไปตัวสำรองฟรีได้)
  var last = null;
  try {
    for (var i = 0; i < live.length; i++) {
      POOLKEY_ = live[i].k; NOOTHERS_ = i < live.length - 1;   // ยังมีคนถัดไป = ยังไม่ไปเจ้าอื่น
      try { var r = readPhoto0_(a); r.kn = live[i].n; return r; }
      catch (e) {
        var m = String((e && e.message) || e);
        if (/ครบโควตาฟรีวันนี้/.test(m)) { poolMark_(live[i].k, untilReset_(), 'วัน'); last = e; continue; }
        if (/ไม่ถูกต้อง|รหัส.*ใช้ไม่ได้/.test(m)) { poolMark_(live[i].k, 3600, 'รหัส'); last = e; continue; }
        throw e;
      }
    }
  } finally { POOLKEY_ = ''; NOOTHERS_ = false; }
  throw last || new Error('AI อ่านไม่ได้ตอนนี้');
}
function readPhoto0_(a) {
  if (Array.isArray(a.b64s)) return readBatch_(a);
  var b = String(a.b64 || '').replace(/^data:[^,]*,/, '');
  if (!b) throw new Error('ไม่มีรูป');
  if (b.length > 4800000) throw new Error('รูปใหญ่เกิน');
  if (a.verify) return verify_(b, String(a.avoid || ''));
  var cands = (Array.isArray(a.cands) ? a.cands : []).slice(0, 300).map(function (x) { return String(x || '').replace(/[\r\n\t<>]+/g, ' ').slice(0, 120).trim(); }).filter(Boolean);
  var r = ai_(b, { deep: !!a.deep, cands: cands });
  var ok = goodMeter_(r.meter), ids = {};
  cands.forEach(function (c) { var m = meter_(c.split(' ')[0]); if (goodMeter_(m)) ids[m] = 1; });
  var pick = ids[r.pick] ? r.pick : '';
  return { meter: ok ? r.meter : '', mru: r.mru || '', more: r.more || [], note: ok ? '' : (r.note || 'อ่านเลขไม่ได้'),
    name: r.name || '', addr: r.addr || '', part: r.part || '', pick: pick, why: pick ? r.why || '' : '',
    sure: ok && r.sure === true && r.part.indexOf('?') < 0, model: r.model || '' };
}
// อ่านซ้ำเพื่อยืนยัน (ชั้นที่ 2): ใช้ AI คนละรุ่นกับครั้งแรก · อ่านเฉพาะเลขเครื่องวัดทีละตัว · คิดก่อนตอบ
var VERIFY_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];
function verify_(b64, avoid) {
  var order = VERIFY_MODELS.concat(IMG_MODELS).filter(function (m) { return m !== avoid; });   // ห้ามใช้รุ่นเดียวกับครั้งแรก (ไม่งั้นไม่ใช่การยืนยันจริง)
  var prompt = 'รูปถ่ายเอกสารการไฟฟ้า (ใบปลดสาย/ใบแจ้ง) · รูปอาจเอียงหรือหมุน ให้หมุนอ่าน · ตอบ JSON เท่านั้น\n' + VERIFY_RULES_
    + '{"digits":[],"meter":"","sure":false,"note":""}';
  var r = gem_([{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: prompt }], { only: order, think: true, max: 1500, avoid: avoid });
  return verOut_(r.out, r.model);
}
function verOut_(o, model) {
  o = o || {};
  var meter = meter_(o.meter), dg = (Array.isArray(o.digits) ? o.digits : []).map(function (d) { return thDigits_(String(d)).replace(/\D/g, ''); }).join('');
  var ok = goodMeter_(meter);
  return { meter: ok ? meter : '', sure: ok && o.sure === true && (!dg || dg === meter), model: model, note: clean_(o.note).slice(0, 120) };
}
var VERIFY_RULES_ = 'อ่านเฉพาะตัวเลข "เครื่องวัดเลขที่" (มี 8 หลักเสมอ ไม่มากไม่น้อยกว่านี้) ทีละตัวอย่างระวัง ใส่ใน digits เป็นรายการตัวเลขทีละตัว แล้วรวมเป็น meter\n'
    + 'ห้ามใช้เลขใบสั่งงาน (ขึ้นต้น 4400 ยาว 12 หลัก · เลขเครื่องวัด 8 หลักขึ้นต้น 4400 ได้) เลขบัญชี CA เลข MRU เลขใต้บาร์โค้ด หรือจำนวนเงิน\n'
    + 'นับให้ครบ 8 ตัว · ถ้าได้ไม่ครบ 8 หรือเกิน 8 แปลว่าอ่านผิด ให้ sure = false\n'
    + 'sure = true เฉพาะเมื่อเห็นทุกตัวชัดเจน ไม่มีตัวไหนที่อาจเป็นเลขอื่นได้ (เช่น 3/8 1/7 5/6 0/8 0/6 2/7 4/9) · ถ้าไม่ชัดแม้ตัวเดียว sure = false · ห้ามเดา\n';
// ===== อ่านทีละหลายรูป: ส่ง AI ครั้งเดียว 2-4 รูป (เร็วขึ้น ไม่ติดเพดานต่อนาที) =====
// ตอบไม่ครบ / เลขรูปไม่ตรง / ซ้ำ = ไม่ใช้ผลทั้งชุด (items ว่าง) → หน้าแอปอ่านทีละรูปแทน · ยังต้องผ่านอ่านซ้ำชั้นที่ 2 ทุกรูป
var BATCH_MAX = 4;
var BATCH_HEAD_ = 'แต่ละรูปเป็นรูปถ่ายเอกสารของการไฟฟ้านครหลวงคนละใบ (ใบปลดสาย/ใบแจ้งเตือน) · อ่านแยกทีละรูป ห้ามเอาเลข ชื่อ หรือที่อยู่ของรูปหนึ่งไปใส่ในอีกรูปเด็ดขาด · รูปอาจเอียง/หมุนข้าง/มีมือบัง ให้หมุนอ่านให้ถูก · ตอบ JSON เท่านั้น\n';
function batchParts_(bs, prompt) {
  var parts = [];
  bs.forEach(function (b, i) { parts.push({ text: 'รูปที่ ' + (i + 1) + ':' }); parts.push({ inline_data: { mime_type: 'image/jpeg', data: b } }); });
  parts.push({ text: prompt });
  return parts;
}
function batchOut_(o, n) {
  var L = o && Array.isArray(o.photos) ? o.photos : null;
  if (!L || L.length !== n) return null;
  var out = [], seen = {};
  for (var i = 0; i < n; i++) {
    var x = L[i] || {}, k = Number(x.no);
    if (!(k >= 1 && k <= n) || Math.floor(k) !== k || seen[k]) return null;
    seen[k] = 1; out[k - 1] = x;
  }
  return out;
}
function readBatch_(a) {
  if (!a.b64s.length || a.b64s.length > BATCH_MAX) throw new Error('ส่งได้ครั้งละ 1-' + BATCH_MAX + ' รูป');
  var bs = a.b64s.map(function (x) { return String(x || '').replace(/^data:[^,]*,/, ''); }), n = bs.length, r, L;
  bs.forEach(function (b) { if (!b) throw new Error('ไม่มีรูป'); if (b.length > 4800000) throw new Error('รูปใหญ่เกิน'); });
  var tail = ' (ครบ ' + n + ' รายการ เรียงตามเลขรูป no = เลขรูป)';
  if (a.verify) {
    var avoid = String(a.avoid || '');
    r = gem_(batchParts_(bs, 'มี ' + n + ' รูป (รูปที่ 1 ถึง ' + n + ') ' + BATCH_HEAD_ + VERIFY_RULES_ + '{"photos":[{"no":1,"digits":[],"meter":"","sure":false,"note":""}]}' + tail),
      { only: VERIFY_MODELS.concat(IMG_MODELS).filter(function (m) { return m !== avoid; }), think: true, max: 1200 * n + 800, avoid: avoid, batch: true });
    L = batchOut_(r.out, n);
    return { model: r.model, items: L ? L.map(function (o) { return verOut_(o, r.model); }) : [] };
  }
  r = gem_(batchParts_(bs, 'มี ' + n + ' รูป (รูปที่ 1 ถึง ' + n + ') ' + BATCH_HEAD_ + READ_RULES_ + READ_SURE_
    + '{"photos":[{"no":1,"meter":"","sure":false,"part":"","name":"","addr":"","mru":"","more":[],"note":"ถ้าอ่านไม่ได้ บอกเหตุผลสั้น ๆ"}]}' + tail), { lite: true, max: 500 * n + 400, batch: true });
  L = batchOut_(r.out, n);
  return { model: r.model, items: L ? L.map(function (o) { var x = pickRead_(o), ok = goodMeter_(x.meter);
    return { meter: ok ? x.meter : '', mru: x.mru || '', more: x.more || [], note: ok ? '' : (x.note || 'อ่านเลขไม่ได้'), name: x.name || '', addr: x.addr || '', part: x.part || '', pick: '', why: '',
      sure: ok && x.sure === true && x.part.indexOf('?') < 0, model: r.model }; }) : [] };
}
function goodMeter_(x) { return /^\d{8}$/.test(x); }   // เลขเครื่องวัดมี 8 หลักเสมอ (ขึ้นต้น 4400 ได้ · เลขใบสั่งงาน 4400… ยาว 12 หลัก ไม่ผ่านอยู่แล้ว)
// อ่านเลขจากรูป: รุ่น Lite ก่อน (โควตาเยอะ) · ไม่ได้เลข → รุ่นอ่านรูปแม่น
var READ_RULES_ = ''
  + 'meter = "เครื่องวัดเลขที่" (มี 8 หลักเสมอ ตัวใหญ่ อยู่ติดคำว่า เครื่องวัดเลขที่) · ห้ามใช้เลขใต้บาร์โค้ด เลขใบสั่งงาน (ขึ้นต้น 4400 ยาว 12 หลัก) เลขบัญชีแสดงสัญญา CA เลข MRU หรือจำนวนเงิน · ได้ไม่ครบ 8 ตัวหรือเกิน 8 ตัว = อ่านผิด · ไม่ชัดทุกตัวให้ meter ว่าง ห้ามเดา\n'
  + 'part = เลขเครื่องวัดเท่าที่เห็น ตัวที่ไม่ชัดใส่ ? (เช่น 5519??99) · name = ชื่อผู้ใช้ไฟ · addr = ที่อยู่สั้น ๆ (บ้านเลขที่ ซอย ถนน)\n'
  + 'mru = ค่าในช่อง MRU (8 ตัว เช่น 77420016) · ถ้ามีหลายใบในรูปเดียว ใส่เลขอื่นใน more\n';
var READ_SURE_ = ''
  + 'sure = true เฉพาะเมื่อเห็นเลขเครื่องวัดชัดทุกตัว ไม่มีตัวไหนที่อาจเป็นเลขอื่นได้ (เช่น 3/8 1/7 5/6 0/8) · ไม่แน่ใจแม้ตัวเดียว sure = false\n';
function pickRead_(o) {
  var tx = function (v) { return String(v == null ? '' : v).replace(/[\r\n\t<>]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  return { meter: meter_(o.meter), mru: String(o.mru || '').replace(/[\s-]/g, '').toUpperCase().slice(0, 12),
    more: (Array.isArray(o.more) ? o.more : []).map(function (x) { return meter_(x); }).filter(goodMeter_).slice(0, 5), note: clean_(o.note).slice(0, 120),
    part: thDigits_(o.part).replace(/[^0-9?]/g, '').slice(0, 10), name: tx(o.name).slice(0, 60), addr: tx(o.addr).slice(0, 80), pick: meter_(o.pick), why: tx(o.why).slice(0, 100), sure: o.sure === true };
}
function ai_(b64, opt) {
  opt = opt || {};
  var prompt = 'รูปนี้เป็นรูปถ่ายเอกสารของการไฟฟ้านครหลวง (ใบแจ้ง/คำสั่งปลดสาย ใบแจ้งเตือน) ที่พนักงานนำไปส่งตามบ้าน · รูปอาจเอียง/หมุนข้าง/มีมือถือบัง ให้หมุนอ่านให้ถูก · ตอบ JSON เท่านั้น\n'
    + READ_RULES_ + (opt.cands && opt.cands.length ? 'รายการใบปลด 2 ที่ยังหารูปไม่เจอ (เลขเครื่องวัด ชื่อ ที่อยู่):\n' + opt.cands.join('\n')
      + '\nถ้าเลข/ชื่อ/ที่อยู่ในรูปตรงกับรายการใดชัดเจน ใส่เลขนั้นใน pick และเหตุผลสั้น ๆ ใน why (เช่น "เลขตรง 6 ใน 8 ตัว + ชื่อตรง") · ไม่ตรงชัดเจนให้ pick ว่าง ห้ามเดา\n' : '')
    + READ_SURE_
    + '{"meter":"","sure":false,"part":"","name":"","addr":"","mru":"","more":[],"pick":"","why":"","note":"ถ้าอ่านไม่ได้ บอกเหตุผลสั้น ๆ"}';
  var parts = [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: prompt }];
  var pm = function (r) { var x = pickRead_(r.out || {}); x.model = r.model; return x; };
  // ประหยัดโควตาฟรี: รุ่น Lite อ่านก่อน · ได้เลขแล้วจบ · ไม่ได้เลข → ลองรุ่นอ่านรูปแม่น (20 รูป/วัน) ครั้งเดียว ไม่วนกลับไปใช้ Lite ซ้ำ
  if (opt.deep) return pm(gem_(parts));   // อ่านใหม่แบบละเอียด: รุ่นอ่านรูปแม่นก่อน (หมด → รุ่น Lite)
  var a = null, ea = null;
  try { a = pm(gem_(parts, { lite: true })); } catch (e) { ea = e; }
  if (a && goodMeter_(a.meter)) return a;
  var b = null;
  try { b = pm(gem_(parts, { only: IMG_MODELS })); } catch (e) { if (a) return a; throw ea || e; }   // รุ่นแม่นเต็ม = ใช้ผลรุ่น Lite (อ่านไม่ออก)
  if (!goodMeter_(b.meter) && a && a.note && !b.note) b.note = a.note;
  return b;
}
function run_(budget) {
  var t0 = Date.now(), tried = {}, cache = CacheService.getScriptCache(), done = 0, busy = '';
  unkick_();
  while (Date.now() - t0 < budget) {
    var job = withLock_(function () {   // จองทีละรูป (ไม่ล็อกตอนรอ AI)
      var j = rows_().rows.filter(function (r) { return r['สถานะ'] === ST.wait && !tried[r.ID] && !cache.get('SLIPC' + r.ID); })[0] || null;
      if (j) cache.put('SLIPC' + j.ID, '1', 300);
      return j;
    });
    if (!job) break;
    tried[job.ID] = 1;
    var res = null, st = ST.ok;
    try {
      var f = file_(job['รูป']);
      if (!f) { res = { meter: '', mru: '', note: 'ไม่พบไฟล์รูป' }; st = ST.bad; }
      else {
        var bytes = f.getBlob().getBytes();
        if (bytes.length > 3500000) { res = { meter: '', mru: '', note: 'รูปใหญ่เกิน' }; st = ST.bad; }
        else { res = ai_(Utilities.base64Encode(bytes)); if (!goodMeter_(res.meter)) st = ST.bad; }
      }
    } catch (e) { cache.remove('SLIPC' + job.ID); busy = String((e && e.message) || e); break; }   // AI ไม่ว่าง → รอบหลัง
    withLock_(function () {
      var S = rows_(), o = S.rows.filter(function (r) { return r.ID === job.ID; })[0];
      if (!o || o['สถานะ'] !== ST.wait) return;   // ถูกลบ/แก้เองระหว่างอ่าน
      var ch = { 'เครื่องวัดเลขที่': st === ST.ok ? res.meter : '', MRU: res.mru || '', 'สถานะ': st,
        'หมายเหตุ': [st === ST.bad ? (res.note || 'อ่านเลขไม่ได้') : '', res.more && res.more.length ? 'ในรูปมีเลขอื่นด้วย: ' + res.more.join(', ') : ''].filter(Boolean).join(' · ') };
      put_(S.sh, S.h, o._r, ch);
      for (var k in ch) o[k] = ch[k];
      sync_(o, st);
    });
    done++;
  }
  var left = rows_().rows.filter(function (r) { return r['สถานะ'] === ST.wait; }).length;
  if (left) kick_(!!busy);
  return { done: done, left: left, busy: busy };
}

// ===== Gemini: ลองทีละรุ่นจนได้คำตอบ · จำรุ่นที่โควตาหมดไว้ข้ามชั่วคราว =====
var GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];   // 2.5 Flash-Lite ถูกเลิกแล้ว (14 ธ.ค. 2569 ตอบ 404)
var IMG_MODELS = ['gemini-3.6-flash', 'gemini-3.8-flash'];   // รุ่นที่อ่านรูปเก่งกว่า
// รุ่นสำรองเมื่อโควตา Gemini หมด: Gemma (อ่านรูปได้ โควตาฟรีต่อวันเยอะกว่ามาก) · หาชื่อรุ่นจากรายการของ Google เอง จำไว้ 6 ชม.
// เลือกรุ่นใหญ่ก่อน (แม่นกว่า) · ไม่เอารุ่นเล็กกว่า 4b (อ่านรูปไม่ได้/ไม่แม่น)
function spare_(key) {
  var c = CacheService.getScriptCache(), ck = 'SPARE2' + kid_(key), hit = c.get(ck);
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* หาใหม่ */ } }
  var L = [], tok = '', okList = false;
  for (var p = 0; p < 5; p++) {
    var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''), { muteHttpExceptions: true, headers: { 'x-goog-api-key': key } });
    if (r.getResponseCode() !== 200) break;
    okList = true;
    var j = JSON.parse(r.getContentText() || '{}');
    (j.models || []).forEach(function (m) { var n = String(m.name || '').replace(/^models\//, ''); if ((m.supportedGenerationMethods || []).indexOf('generateContent') >= 0) L.push(n); });
    tok = j.nextPageToken || ''; if (!tok) break;
  }
  // ไม่เอารุ่นเฉพาะทาง (เสียง สร้างรูป ฝังเวกเตอร์ ควบคุมคอม ฯลฯ)
  var bad = /tts|audio|image|imagen|veo|live|embed|aqa|computer|robotic|learnlm|nano|banana|lyria|native/i, known = GEMINI_MODELS.concat(IMG_MODELS);
  var ver = function (n) { var m = /^(?:gemini|gemma)-(\d+(?:\.\d+)?)/.exec(n); return m ? +m[1] : 0; };
  var size = function (n) { var m = /-(\d+(?:\.\d+)?)b\b/.exec(n) || /-e?(\d+)b\b/.exec(n); return m ? +m[1] : 0; };
  var grp = function (re) { return L.filter(function (n) { return re.test(n) && !bad.test(n) && known.indexOf(n) < 0 && ver(n) >= 2.5; }).sort(function (a, b) { return ver(b) - ver(a) || a.length - b.length; }); };
  var gemma = L.filter(function (n) { return /^gemma-/.test(n) && ver(n) >= 3 && size(n) >= 4 && !/-e\d+b/.test(n) && !bad.test(n); })
    .sort(function (a, b) { return ver(b) - ver(a) || size(b) - size(a); }).slice(0, 4);
  // ลำดับสำรอง: Flash-Lite อื่น → Flash อื่น → Pro → Gemma (โควตาฟรีเยอะสุด)
  var out = grp(/^gemini-[\d.]+-flash-lite/).concat(grp(/^gemini-[\d.]+-flash(?!-lite)/), grp(/^gemini-[\d.]+-pro/)).slice(0, 8).concat(gemma);
  c.put(ck, JSON.stringify(out), okList ? 21600 : 600);   // ดึงรายการไม่ได้ = ลองใหม่ใน 10 นาที
  return out;
}
// ดึง JSON จากคำตอบที่มีคำอื่นปน (บางรุ่นเขียนอธิบายก่อน/หลัง) · เอาก้อนสุดท้ายที่มี meter/digits
function grabJson_(t) {
  t = String(t || '').replace(/```(?:json)?/g, ' ');
  var best = null;
  for (var i = 0; i < t.length; i++) {
    if (t.charAt(i) !== '{') continue;
    var d = 0, q = false, esc = false;
    for (var j = i; j < t.length; j++) {
      var ch = t.charAt(j);
      if (q) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') q = false; continue; }
      if (ch === '"') q = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) break; }
    }
    if (d !== 0) continue;
    try { var o = JSON.parse(t.slice(i, j + 1)); if (o && typeof o === 'object' && !Array.isArray(o)) { if ('meter' in o || 'digits' in o || !best) best = o; i = j; } } catch (e) { /* ไม่ใช่ JSON */ }
  }
  return best;
}
var isGemma_ = function (m) { return /^gemma-/.test(m); };
function gem_(parts, opt) {
  opt = opt || {};
  var own = !!USERKEY_, key = USERKEY_ || POOLKEY_ || prop_('GEMINI_KEY');
  if (!key) throw new Error('ยังไม่ได้ตั้ง GEMINI_KEY ในหน้า Apps Script (⚙️ การตั้งค่าโปรเจกต์ → พร็อพเพอร์ตี้ของสคริปต์)');
  var img = parts.some(function (p) { return p && p.inline_data; });
  var models = opt.only ? opt.only.slice() : opt.lite ? GEMINI_MODELS.slice() : img ? IMG_MODELS.concat(GEMINI_MODELS) : GEMINI_MODELS.slice();
  var st = gemState_(key), now = Date.now(), fails = [], authN = 0, quotaN = 0, busyN = 0;
  var list = models.filter(function (m) { var s = st[m]; return !(s && s.until > now); });
  for (var i = 0; i < list.length; i++) {
    var m = list[i], r5 = 0;
    for (var t = 0; t < 2; t++) {
      var gm = isGemma_(m), gen = gm ? { temperature: 0.1, maxOutputTokens: Math.max(opt.max || 800, 2500) } : { responseMimeType: 'application/json', temperature: 0.1, maxOutputTokens: opt.max || 800 };   // Gemma ไม่รองรับโหมด JSON/คิดก่อนตอบ
      if (t === 0 && !gm) gen.thinkingConfig = opt.think ? (/2\.5/.test(m) ? { thinkingBudget: 1024 } : { thinkingLevel: 'low' }) : (/2\.5/.test(m) ? { thinkingBudget: 0 } : { thinkingLevel: 'minimal' });
      var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': key },
        payload: JSON.stringify({ contents: [{ role: 'user', parts: parts }], generationConfig: gen })
      });
      var code = res.getResponseCode(), body = res.getContentText();
      if (code === 200) {
        var j = JSON.parse(body), c = (j.candidates || [])[0] || {}, ps = (c.content || {}).parts || [];
        var txt = ps.filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('').replace(/^\s*```(?:json)?/, '').replace(/```\s*$/, '').trim();
        try { if (txt) return { model: m, out: JSON.parse(txt) }; } catch (e) { /* ตอบไม่ครบ / มีคำอื่นปน */ }
        var jo = grabJson_(txt); if (jo) return { model: m, out: jo };
        fails.push(m + ': ตอบไม่ครบ');
        break;
      }
      if (code === 400 && gen.thinkingConfig) continue;
      if (code === 401 || code === 403) { authN++; fails.push(m + ': รหัสใช้ไม่ได้'); gemMark_(key, m, 21600, 'รหัส'); break; }
      if (code === 429) { quotaN++; var perDay = /PerDay|per day|daily/i.test(body); gemMark_(key, m, perDay ? untilReset_() : 60, perDay ? 'วัน' : 'นาที'); fails.push(m + ': โควตาหมด'); break; }
      if (code === 404) { gemMark_(key, m, 21600, 'ไม่มีรุ่น'); fails.push(m + ': ไม่มีรุ่นนี้'); break; }
      if (code >= 500 && !r5) { r5 = 1; Utilities.sleep(1500); t--; continue; }   // Google ไม่ว่างชั่วคราว (503) → รอ 1.5 วิ ลองอีกครั้ง
      if (code >= 500) busyN++;
      fails.push(m + ': ' + code);
      break;
    }
  }
  try { if (fails.length) CacheService.getScriptCache().put('GEMLAST' + kid_(key), new Date().toISOString().slice(11, 16) + ' UTC · ' + fails.join(' · ').slice(0, 300), 21600); } catch (e) { /* ไม่เป็นไร */ }
  if (authN && authN === list.length) throw new Error(own ? 'รหัส AI ของคุณใช้ไม่ได้ (ไปแก้ที่ ⚙️ ตั้งค่า หรือลบออกเพื่อใช้รหัสกลาง)' : 'GEMINI_KEY ไม่ถูกต้อง หรือยังไม่เปิดใช้');
  if (opt.batch && (!list.length || quotaN + busyN === list.length || fails.length)) throw new Error('BATCHOFF: AI หลักไม่ว่าง/ตอบไม่ครบ ให้อ่านทีละรูป (' + fails.join(' · ').slice(0, 120) + ')');
  if (!list.length || quotaN + busyN === list.length) {   // หมดโควตา หรือ Google ไม่ว่างทุกรุ่น → ไปตัวสำรอง
    if (img && opt.spare !== false) {   // Gemini โควตาหมดทุกรุ่น → Gemma สำรอง (รุ่นใหญ่ก่อน)
      var sp = []; try { sp = spare_(key).filter(function (m) { return m !== opt.avoid; }); } catch (e) { /* หาไม่ได้ = ไม่มีสำรอง */ }
      if (sp.length) { try { return gem_(parts, { only: sp, spare: false, max: opt.max, avoid: opt.avoid }); } catch (e) { fails.push(String(e && e.message || e).slice(0, 120)); } }   // Gemma ไม่ว่าง/ขัดข้อง → ไปเจ้าอื่นต่อ
      var ot = NOOTHERS_ ? { fails: [] } : others_(parts, opt);   // Google หมด → เจ้าอื่น (ถ้าใส่รหัสไว้) · ยังมีรหัสคนถัดไปในทีม = ใช้คนถัดไปก่อน
      if (ot.model) return ot;
      if (ot.fails.length) fails = fails.concat(ot.fails);
      try { CacheService.getScriptCache().put('GEMLAST' + kid_(key), new Date().toISOString().slice(11, 16) + ' UTC · ' + fails.join(' · ').slice(0, 400), 21600); } catch (e) { /* ไม่เป็นไร */ }
      if (ot.minute) throw new Error('AI ไม่ว่าง (โควตาฟรีจำกัดต่อนาที) รอ 1 นาทีแล้วอ่านต่อ');
      if (busyN) throw new Error('AI ไม่ว่าง (Google มีคนใช้เยอะ) รอ 1 นาทีแล้วอ่านต่อ');
    }
    var st2 = gemState_(key), now2 = Date.now(), minute = models.some(function (m) { var x = st2[m]; return x && x.until > now2 && x.why === 'นาที'; });
    if (minute) throw new Error('AI ไม่ว่าง (โควตาฟรีจำกัดต่อนาที) รอ 1 นาทีแล้วอ่านต่อ');
    throw new Error((own ? 'AI ใช้ครบโควตาฟรีวันนี้ของรหัสคุณแล้ว' : 'AI ใช้ครบโควตาฟรีวันนี้แล้ว') + ' (Google เริ่มนับใหม่ประมาณ 15:00 น. · ตัวสำรอง 07:00 น.) ระบบจะลองใหม่เอง');
  }
  throw new Error('AI อ่านไม่ได้ตอนนี้ (' + fails.join(' · ').slice(0, 160) + ')');
}
// ===== ผู้ให้บริการ AI ฟรีเจ้าอื่น (ใช้เมื่อ Google หมดทุกรุ่น) · ใส่รหัสใน Script Properties: OPENROUTER_KEY · GROQ_KEY =====
// ส่งแบบมาตรฐานเดียวกัน (OpenAI-compatible) · หารุ่นฟรีที่รับรูปจากรายการของแต่ละเจ้าเอง · จำ 6 ชม.
var OTHERS = {
  or: { prop: 'OPENROUTER_KEY', url: 'https://openrouter.ai/api/v1/chat/completions', list: 'https://openrouter.ai/api/v1/models', name: 'OpenRouter' },
  groq: { prop: 'GROQ_KEY', url: 'https://api.groq.com/openai/v1/chat/completions', list: 'https://api.groq.com/openai/v1/models', name: 'Groq' }
};
function otherModels_(id, key) {
  var P = OTHERS[id], c = CacheService.getScriptCache(), ck = 'OTH2' + id + kid_(key), hit = c.get(ck);
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* หาใหม่ */ } }
  var out = [], ok = false;
  try {
    var r = UrlFetchApp.fetch(P.list, { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key } });
    if (r.getResponseCode() === 200) {
      ok = true;
      var d = (JSON.parse(r.getContentText() || '{}').data || []);
      if (id === 'or') {   // เฉพาะรุ่นฟรี (:free) ที่รับรูป · รุ่นใหญ่ก่อน
        var sz = function (m) { var x = /(\d+(?:\.\d+)?)b\b/i.exec(m.id); return x ? +x[1] : 50; };
        out = d.filter(function (m) { var a = m.architecture || {}, im = (a.input_modalities || []).indexOf('image') >= 0 || /image/.test(a.modality || ''); return /:free$/.test(m.id) && im; })
          .sort(function (a, b) { return sz(b) - sz(a); }).map(function (m) { return m.id; }).slice(0, 6);
      } else {   // Groq ไม่บอกว่ารุ่นไหนรับรูป → เดาจากชื่อ · ลองแล้วไม่รับรูป = ข้าม 6 ชม.
        out = d.map(function (m) { return m.id; }).filter(function (n) { return /vision|vl\b|-vl|scout|maverick|llama-4|qwen.*(?:vl|omni|3\.\d)|gemma|pixtral|kimi/i.test(n) && !/whisper|tts|guard|embed/i.test(n); }).slice(0, 6);
      }
    }
  } catch (e) { /* ไม่เป็นไร */ }
  c.put(ck, JSON.stringify(out), ok ? 21600 : 600);
  return out;
}
function others_(parts, opt) {
  var txt = parts.filter(function (p) { return p.text; }).map(function (p) { return p.text; }).join('\n'), img = parts.filter(function (p) { return p.inline_data; })[0];
  var minute = 0, tried = 0, fails = [];
  for (var id in OTHERS) {
    var P = OTHERS[id], key = prop_(P.prop); if (!key) continue;
    var st = gemState_(key), now = Date.now();
    var L = otherModels_(id, key).filter(function (m) { var x = st[id + ':' + m]; return !(x && x.until > now) && id + ':' + m !== opt.avoid; });
    for (var i = 0; i < L.length; i++) {
      var m = L[i], nm = id + ':' + m; tried++;
      var content = [{ type: 'text', text: txt }];
      if (img) content.push({ type: 'image_url', image_url: { url: 'data:' + (img.inline_data.mime_type || 'image/jpeg') + ';base64,' + img.inline_data.data } });
      var res;
      try {
        res = UrlFetchApp.fetch(P.url, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + key },
          payload: JSON.stringify({ model: m, temperature: 0.1, max_tokens: Math.max(opt.max || 800, 2500), messages: [{ role: 'user', content: content }] }) });
      } catch (e) { fails.push(nm + ': ต่อไม่ได้'); continue; }
      var code = res.getResponseCode(), body = res.getContentText();
      if (code === 200) {
        var t = '';
        try { var ch = (JSON.parse(body).choices || [])[0] || {}; t = String((ch.message || {}).content || ''); } catch (e) { /* ตอบแปลก */ }
        var jo = grabJson_(t); if (jo) return { model: nm, out: jo };
        gemMark_(key, nm, 1800, 'ตอบไม่ได้'); fails.push(nm + ': ตอบไม่ครบ'); continue;   // ตอบไม่เป็นรูปแบบ → พักรุ่นนี้ 30 นาที ไม่เปลืองเวลา
      }
      if (code === 429) { var day = /per.?day|daily|free-models-per-day|RPD/i.test(body); if (!day) minute++; gemMark_(key, nm, day ? untilUtc0_() : 60, day ? 'วัน' : 'นาที'); fails.push(nm + ': โควตาหมด'); continue; }
      if (code === 401 || code === 403) { gemMark_(key, nm, 21600, 'รหัส'); fails.push(nm + ': รหัสใช้ไม่ได้'); continue; }
      if (code === 400 || code === 404) { gemMark_(key, nm, 21600, 'ไม่รับรูป'); fails.push(nm + ': ' + code); continue; }
      fails.push(nm + ': ' + code);
    }
  }
  return { tried: tried, minute: minute, fails: fails };
}
// โควตาฟรีรายวันของ Gemini เริ่มใหม่ตอนเที่ยงคืนเวลาแคลิฟอร์เนีย (≈ 07:00-08:00 UTC = 14:00-15:00 น. ไทย) · จำได้นานสุด 6 ชม.
// เจ้าอื่น (OpenRouter/Groq) เริ่มนับวันใหม่ตอนเที่ยงคืน UTC (= 07:00 น. ไทย)
function untilUtc0_() { var n = new Date(), r = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1, 0, 5); return Math.max(60, Math.min(21600, Math.round((r - n.getTime()) / 1000))); }
function untilReset_() {
  var n = new Date(), r = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 8, 5));
  if (r.getTime() <= n.getTime()) r = new Date(r.getTime() + 86400000);
  return Math.max(60, Math.min(21600, Math.round((r.getTime() - n.getTime()) / 1000)));
}
function gemState_(key) { try { return JSON.parse(CacheService.getScriptCache().get('GEM_ST' + kid_(key)) || '{}') || {}; } catch (e) { return {}; } }
function gemMark_(key, m, secs, why) {
  var st = gemState_(key), now = Date.now();
  Object.keys(st).forEach(function (k) { if (!(st[k].until > now)) delete st[k]; });
  st[m] = { until: now + secs * 1000, why: why };
  CacheService.getScriptCache().put('GEM_ST' + kid_(key), JSON.stringify(st), 21600);
}
function testAI() {
  try { Logger.log('✅ AI ใช้ได้ · รุ่น ' + gem_([{ text: 'ตอบเป็น JSON เท่านั้น: {"ok":true}' }]).model); }
  catch (e) { Logger.log('⚠️ ' + ((e && e.message) || e)); }
}

// ===== คำสั่งจากหน้าเว็บ =====
function info_() {
  var trips = {};
  rows_().rows.forEach(function (r) { if (r['ทริปงาน']) trips[r['ทริปงาน']] = 1; });
  return { ver: VER, workers: workers_(), trips: Object.keys(trips).sort(), ai: !!(prop_('GEMINI_KEY') || poolRaw_().length), pool: poolRaw_().length, central: centralName_(), line: !!prop_('LINE_TOKEN') };
}
function list_(a) {
  var from = String(a.from || ''), to = String(a.to || '9999'), rows = rows_().rows;
  return { rows: rows.filter(function (r) { return r['วันที่'] >= from && r['วันที่'] <= to; }).map(arr_),
    wait: rows.filter(function (r) { return r['สถานะ'] === ST.wait; }).length, bad: rows.filter(function (r) { return r['สถานะ'] === ST.bad; }).length };
}
// เลขใกล้เคียง: ต่าง 1 ตัว หรือสลับ 2 ตัวติดกัน (AI หรือคนพิมพ์ผิด)
function near_(a, b) {
  if (a.length !== b.length || a === b) return false;
  var d = [];
  for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) { d.push(i); if (d.length > 2) return false; }
  return d.length === 1 || (d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]);
}
// ใบปลดสาย 2 → เลขไหนมีรูปใบปลด 1 (งานเตือนไม่นับ) · ไม่มี = หาเลขใกล้เคียง
function check_(a) {
  var all = rows_().rows, by = {}, seen = {};
  all.forEach(function (r) { var k = num_(r['เครื่องวัดเลขที่']); if (r['ประเภท'] === 'ปลด1' && k) (by[k] = by[k] || []).push(arr_(r)); });
  var keys = Object.keys(by);
  var list = (Array.isArray(a.list) ? a.list : []).map(num_).filter(function (m) { return m && !seen[m] && (seen[m] = 1); }).slice(0, 5000).map(function (m) {
    if (by[m]) return { m: m, hit: by[m] };
    return { m: m, hit: [], near: keys.filter(function (k) { return near_(m, k); }).slice(0, 3).map(function (k) { return by[k][0]; }) };
  });
  return { list: list, wait: all.filter(function (r) { return r['สถานะ'] === ST.wait; }).length,
    bad: all.filter(function (r) { return r['สถานะ'] === ST.bad && r['ประเภท'] === 'ปลด1'; }).length };
}
function set_(a) {
  var ch = a.ch || {};
  var out = withLock_(function () {
    var S = rows_(), o = S.rows.filter(function (r) { return r.ID === String(a.id); })[0];
    if (!o) throw new Error('ไม่พบรูปนี้ (อาจถูกลบไปแล้ว)');
    var nw = {};
    if (ch.meter != null) { var m = num_(ch.meter); if (m && !goodMeter_(m)) throw new Error('เลขเครื่องวัดต้องเป็นตัวเลข 8 หลัก'); nw['เครื่องวัดเลขที่'] = m; nw['สถานะ'] = m ? ST.hand : ST.bad; nw['หมายเหตุ'] = ''; }
    if (ch.type != null) { if (SLIP_TYPES.indexOf(ch.type) < 0) throw new Error('ประเภทไม่ถูกต้อง'); nw['ประเภท'] = ch.type; }
    if (ch.trip != null) nw['ทริปงาน'] = num_(ch.trip).slice(0, 6);
    if (ch.who != null) nw['ผู้ส่ง'] = clean_(ch.who).slice(0, 30);
    if (ch.day != null) { if (!/^\d{4}-\d\d-\d\d$/.test(ch.day)) throw new Error('วันที่ไม่ถูกต้อง'); nw['วันที่'] = ch.day; }
    if (ch.reread) { nw['สถานะ'] = ST.wait; nw['เครื่องวัดเลขที่'] = ''; nw['หมายเหตุ'] = ''; }
    put_(S.sh, S.h, o._r, nw);
    for (var k in nw) o[k] = nw[k];
    sync_(o, o['สถานะ']);
    log_('แก้รูปใบปลด', o.ID, o['เครื่องวัดเลขที่'], JSON.stringify(nw));
    return arr_(o);
  });
  if (ch.reread) kick_();
  return out;
}
function del_(a) {
  withLock_(function () {
    var S = rows_(), o = S.rows.filter(function (r) { return r.ID === String(a.id); })[0];
    if (!o) return;
    try { var f = file_(o['รูป']); if (f) f.setTrashed(true); } catch (e) { /* ไม่มีไฟล์แล้ว */ }
    S.sh.deleteRow(o._r);
    log_('ลบรูปใบปลด', o.ID, o['เครื่องวัดเลขที่'], o['ประเภท'] + ' ทริป ' + o['ทริปงาน'] + ' ' + o['ผู้ส่ง']);
  });
  return { ok: true };
}
// อัปโหลดจากเครื่อง (หน้าเว็บย่อรูปแล้วส่งทีละรูป) · key = รหัสกันส่งซ้ำ (อัปโหลดโฟลเดอร์เดิมซ้ำ = ไม่เพิ่มซ้ำ)
function add_(a) {
  var meta = a.meta || {}, b64 = String(a.b64 || '').replace(/^data:image\/\w+;base64,/, '');
  if (!b64 || b64.length > 3000000) throw new Error('รูปว่างหรือใหญ่เกินไป');
  if (SLIP_TYPES.indexOf(meta.type) < 0) throw new Error('ประเภทไม่ถูกต้อง');
  var day = /^\d{4}-\d\d-\d\d$/.test(meta.day) ? meta.day : today_();
  var key = String(meta.key || Utilities.getUuid()).replace(/[^\w-]/g, '').slice(0, 48);
  var r = save_({ ID: 'U' + key, 'เวลาส่ง': stamp_(), 'วันที่': day, 'ประเภท': meta.type, 'ทริปงาน': num_(meta.trip).slice(0, 6),
    'ผู้ส่ง': clean_(meta.who || CUR_USER).slice(0, 30), 'ที่มา': clean_('อัปโหลด ' + CUR_USER + (meta.from ? ' · ' + meta.from : '')).slice(0, 120) }, Utilities.base64Decode(b64));
  if (r && !r.dup) kick_();
  return r;
}
function photo_(a) {
  var f = file_(a.id);
  if (!f) throw new Error('ไม่พบรูป');
  var b = null;
  if (!a.full) { try { b = f.getThumbnail(); } catch (e) { b = null; } }
  if (!b) b = f.getBlob();
  return { id: a.id, src: 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) };
}
// ใบปลดสาย 2 เป็นรูปถ่าย/PDF → เลขเครื่องวัดทั้งหมดในเอกสาร
function readList_(a) {
  var mime = /^(image\/(jpeg|png)|application\/pdf)$/.test(String(a.mime)) ? String(a.mime) : 'image/jpeg';
  var b64 = String(a.b64 || '').replace(/^data:[\w\/.+-]+;base64,/, '');
  if (!b64 || b64.length > 14000000) throw new Error('ไฟล์ว่างหรือใหญ่เกินไป (ไม่เกิน 10 MB)');
  var head = 'เอกสารนี้เป็นใบ/รายการคำสั่งปลดสาย ของการไฟฟ้านครหลวง (อาจมีหลายใบ หรือเป็นตารางหลายแถว) · อ่าน "เครื่องวัดเลขที่" (มี 8 หลักเสมอ) ของทุกใบ/ทุกแถว ตามลำดับ ไม่ข้าม · '
    + 'ห้ามใช้เลขใบสั่งงาน (4400… 12 หลัก) เลขบัญชี CA เลข MRU หรือจำนวนเงิน · ตอบ JSON เท่านั้น ';
  var part = { inline_data: { mime_type: mime, data: b64 } }, seen = {}, out = [], info = {}, mru = {}, r;
  try {   // เลข + ชื่อ/ที่อยู่ (ไว้บอกว่ารายที่ไม่มีรูปคือบ้านไหน) · ยาวเกินตอบไม่ครบ → อ่านแค่เลข
    r = gem_([part, { text: head + 'แต่ละแถว = [เครื่องวัดเลขที่, ชื่อผู้ใช้ไฟ, ที่อยู่สั้น ๆ, MRU] (ไม่มีใส่ "") {"rows":[["55190084","นายสมชาย ใจดี","12/3 ซ.สุขุมวิท 5","77420016"]],"note":""}' }], { max: 16000 });
    (Array.isArray((r.out || {}).rows) ? r.out.rows : []).forEach(function (x) {
      x = Array.isArray(x) ? x : [x && x.meter, x && x.name, x && x.addr, x && x.mru];
      var m = meter_(x[0]); if (!goodMeter_(m) || seen[m]) return; seen[m] = 1; out.push(m);
      var tx = function (v) { return String(v == null ? '' : v).replace(/[\r\n\t<>]+/g, ' ').replace(/\s+/g, ' ').trim(); };
      var t = [tx(x[1]).slice(0, 60), tx(x[2]).slice(0, 80)].filter(String).join(' · '); if (t) info[m] = t;
      var mr = String(x[3] == null ? '' : x[3]).replace(/[\s-]/g, '').toUpperCase(); if (/^[0-9A-Z]{6,12}$/.test(mr)) mru[m] = mr;
    });
  } catch (e) { if (!/ตอบไม่ครบ/.test(String(e && e.message))) throw e; r = null; }
  if (!out.length) {
    r = gem_([part, { text: head + '{"meters":["55190084"],"note":""}' }], { max: 8000 });
    (Array.isArray((r.out || {}).meters) ? r.out.meters : []).map(function (x) { return meter_(x); }).forEach(function (m) { if (goodMeter_(m) && !seen[m]) { seen[m] = 1; out.push(m); } });
  }
  return { meters: out, info: info, mru: mru, note: clean_((r && r.out || {}).note).slice(0, 200), model: r && r.model };
}
function runApi_() { return run_(20000); }
// เปลี่ยนรหัสทีมจากในแอป (ต้องใส่รหัสเดิมถูกก่อนถึงเรียกได้) · ทุกเครื่องจะถูกถามรหัสใหม่
function setKey_(a) {
  var k = String(a.key == null ? '' : a.key).trim();
  if (!/^[0-9A-Za-z]{4,20}$/.test(k)) throw new Error('รหัสทีมใหม่ต้องเป็นตัวเลข/ตัวอักษรอังกฤษ 4-20 ตัว');
  var p = PropertiesService.getScriptProperties();
  if (k === prop_('TEAM_KEY')) throw new Error('รหัสใหม่เหมือนรหัสเดิม');
  p.setProperty('TEAM_KEY', k);
  p.deleteProperty('KEY_TEAM_KEY');
  CacheService.getScriptCache().remove('BADKEY');
  log_('เปลี่ยนรหัสทีม', '', '', 'ทุกเครื่องต้องใส่รหัสใหม่');
  return { ok: true };
}
