/**
 * บันทึกงานเปลี่ยนมิเตอร์ / งานติดตั้งไฟใหม่ — เซิร์ฟเวอร์ (Google Apps Script)
 *
 * วิธีติดตั้ง (ทำครั้งเดียว) ดู meter/README.md
 *  1) สร้าง Google Sheet ใหม่ → ส่วนขยาย → Apps Script → วางโค้ดนี้ทั้งหมด → บันทึก
 *  2) เลือกฟังก์ชัน setup → เรียกใช้ → อนุญาตสิทธิ์
 *  3) ทำให้ใช้งานได้ → การทำให้ใช้งานได้รายการใหม่ → เว็บแอป
 *     ดำเนินการในฐานะ: ฉัน · ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน → คัดลอกลิงก์ที่ลงท้าย /exec
 *  4) (ถ้าต้องการรหัสทีม) Script Properties → เพิ่ม TEAM_KEY = รหัสที่ต้องการ
 *
 * ห้ามใส่รหัสลับในไฟล์นี้ (ไฟล์นี้อยู่บน GitHub แบบสาธารณะ)
 */
var SHEET = 'งานเปลี่ยนมิเตอร์';
var LOG_SHEET = 'ประวัติการแก้ไข';
var HEAD = ['ID', 'ประเภทงาน', 'บริษัท', 'ทริปงาน', 'เครื่องวัดเลขที่', 'บ้านเลขที่',
  'ผู้ปฏิบัติงาน', 'วันที่ปฏิบัติงาน', 'เบอร์โทร', 'หมายเหตุ', 'รูป', 'ผู้บันทึก', 'เวลาบันทึก', 'แก้ไขล่าสุด'];
var TYPES = ['งานเปลี่ยนมิเตอร์', 'งานติดตั้งไฟใหม่'];
var COMPANIES = ['ณภัทร', 'สุเทพ', 'อวจร'];
var TRIPS = ['100', '200', '300', '400', '500', '600', '700', '800', '900', '42', '37'];
var MAX_PHOTOS = 10;

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold').setBackground('#dbe6ff');
  }
  // เก็บทุกช่องเป็นข้อความ (กันเลข 0 นำหน้าหาย เช่น เบอร์โทร / เลขเครื่องวัด)
  sh.getRange('A:N').setNumberFormat('@');
  var lg = ss.getSheetByName(LOG_SHEET) || ss.insertSheet(LOG_SHEET);
  if (lg.getLastRow() === 0) lg.appendRow(['เวลา', 'ผู้ใช้', 'การกระทำ', 'ID', 'รายละเอียด']);
  folder_();
  Logger.log('ตั้งค่าเสร็จแล้ว — ต่อไป: ทำให้ใช้งานได้เป็นเว็บแอป');
}

function folder_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('PHOTO_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('รูปงานเปลี่ยนมิเตอร์');
  p.setProperty('PHOTO_FOLDER', f.getId());
  return f;
}

function doGet() {
  return out_({ ok: true, data: { app: 'meter', ready: true } });
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'ข้อมูลไม่ถูกต้อง' }); }
  var key = PropertiesService.getScriptProperties().getProperty('TEAM_KEY');
  if (key && req.key !== key) return out_({ ok: false, error: 'รหัสทีมไม่ถูกต้อง', badKey: true });
  var fns = { list: list_, save: save_, remove: remove_ };
  var fn = fns[req.fn];
  if (!fn) return out_({ ok: false, error: 'ไม่รู้จักคำสั่ง' });
  var lock = LockService.getScriptLock();
  try {
    if (req.fn !== 'list') lock.waitLock(20000);
    return out_({ ok: true, data: fn(req.args || {}, String(req.who || '').slice(0, 60)) });
  } catch (x) {
    return out_({ ok: false, error: String(x && x.message || x) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  if (!sh) { setup(); sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET); }
  return sh;
}

function rowObj_(r) {
  var o = {};
  for (var i = 0; i < HEAD.length; i++) {
    var v = r[i];
    if (v instanceof Date) v = Utilities.formatDate(v, 'Asia/Bangkok', i === 7 ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm:ss');
    o[HEAD[i]] = String(v == null ? '' : v);
  }
  return o;
}

function list_() {
  var sh = sheet_();
  var n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, HEAD.length).getValues()
    .filter(function (r) { return r[0]; })
    .map(rowObj_);
}

function findRow_(sh, id) {
  var n = sh.getLastRow();
  if (n < 2) return 0;
  var ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return 0;
}

// ตัดอักขระควบคุมออก (keepNl = เก็บการขึ้นบรรทัดใหม่ไว้ ใช้กับหมายเหตุ)
function clean_(s, max, keepNl) {
  s = String(s == null ? '' : s).replace(/\r\n?/g, '\n');
  s = keepNl ? s.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ') : s.replace(/[\u0000-\u001f]/g, ' ');
  return s.trim().slice(0, max || 300);
}

// d = {id?, type, company, trip, meter, house, worker, date, phone, note, keep:[fileId], add:[{name, data(base64 jpeg)}]}
function save_(d, who) {
  if (TYPES.indexOf(d.type) < 0) throw new Error('กรุณาเลือกประเภทงาน');
  if (COMPANIES.indexOf(d.company) < 0) throw new Error('กรุณาเลือกบริษัท');
  if (TRIPS.indexOf(String(d.trip)) < 0) throw new Error('กรุณาเลือกทริปงาน');
  if (!clean_(d.meter)) throw new Error('กรุณากรอกเครื่องวัดเลขที่');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ''))) throw new Error('วันที่ปฏิบัติงานไม่ถูกต้อง');
  var sh = sheet_();
  var now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
  var id = clean_(d.id, 40);
  if (!/^M[0-9A-Za-z]{6,38}$/.test(id)) throw new Error('รหัสรายการไม่ถูกต้อง');
  var row = findRow_(sh, id);
  // รายการใหม่ที่ส่งซ้ำ (เน็ตหลุดแล้วส่งใหม่) → ถือว่าบันทึกแล้ว ไม่เพิ่มแถวซ้ำ
  if (d.isNew && row) return rowObj_(sh.getRange(row, 1, 1, HEAD.length).getValues()[0]);
  if (!d.isNew && !row) throw new Error('ไม่พบรายการนี้ (อาจถูกลบไปแล้ว)');
  var old = row ? rowObj_(sh.getRange(row, 1, 1, HEAD.length).getValues()[0]) : null;

  // รูป: เก็บรูปเดิมที่ยังเลือกไว้ + อัปโหลดรูปใหม่ไป Google Drive
  var oldIds = old && old['รูป'] ? old['รูป'].split(',').filter(String) : [];
  var keep = (d.keep || []).map(String).filter(function (x) { return oldIds.indexOf(x) >= 0; });
  var add = (d.add || []).slice(0, Math.max(0, MAX_PHOTOS - keep.length));
  var fol = add.length ? folder_() : null;
  var newIds = add.map(function (p, i) {
    var bytes = Utilities.base64Decode(String(p.data).replace(/^data:image\/\w+;base64,/, ''));
    var name = clean_(d.meter, 30) + '_' + id + '_' + (keep.length + i + 1) + '.jpg';
    var f = fol.createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
    try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {} // ให้แอปแสดงรูปได้
    return f.getId();
  });
  oldIds.forEach(function (x) {
    if (keep.indexOf(x) < 0) { try { DriveApp.getFileById(x).setTrashed(true); } catch (e) {} }
  });

  var r = [id, d.type, d.company, String(d.trip), clean_(d.meter, 40), clean_(d.house, 80),
    clean_(d.worker, 80), d.date, clean_(d.phone, 80), clean_(d.note, 1000, true),
    keep.concat(newIds).join(','), old ? old['ผู้บันทึก'] : who, old ? old['เวลาบันทึก'] : now, old ? now : ''];
  if (row) sh.getRange(row, 1, 1, HEAD.length).setValues([r]);
  else sh.appendRow(r);
  log_(who, old ? 'แก้ไข' : 'เพิ่ม', id, old ? diff_(old, r) : r[1] + ' ' + r[4]);
  return rowObj_(r);
}

function remove_(d, who) {
  var sh = sheet_();
  var row = findRow_(sh, String(d.id || ''));
  if (!row) return { gone: true };
  var old = rowObj_(sh.getRange(row, 1, 1, HEAD.length).getValues()[0]);
  (old['รูป'] || '').split(',').filter(String).forEach(function (x) {
    try { DriveApp.getFileById(x).setTrashed(true); } catch (e) {}
  });
  sh.deleteRow(row);
  log_(who, 'ลบ', old.ID, JSON.stringify(old));
  return { gone: true };
}

function diff_(old, r) {
  var ch = [];
  for (var i = 1; i <= 10; i++) if (String(old[HEAD[i]]) !== String(r[i])) ch.push(HEAD[i] + ': ' + (i === 10 ? 'เปลี่ยนรูป' : old[HEAD[i]] + ' → ' + r[i]));
  return ch.join(' | ') || 'ไม่เปลี่ยน';
}

function log_(who, act, id, txt) {
  var lg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOG_SHEET);
  if (lg) lg.appendRow([Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss'), who, act, id, String(txt).slice(0, 2000)]);
}
