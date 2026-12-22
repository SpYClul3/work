// ทดสอบ Code.gs ของแอปตรวจรูปใบปลดสาย ด้วย Google Apps Script จำลอง (ไม่ต่อ Google จริง)
// ใช้: node slip/tests/server_test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('❌ ' + m); } };

function world() {
  const props = {}, cache = {}, sheets = {}, files = {}, folders = {}, fetches = [], triggers = [];
  let nid = 0;
  const mkFolder = (name, parent) => {
    const f = { id: 'D' + (++nid), name, parent, trashed: false };
    f.getId = () => f.id; f.getName = () => f.name; f.isTrashed = () => f.trashed; f.setTrashed = v => { f.trashed = v; }; f.getParents = () => it(f.parent ? [f.parent] : []);
    f.getFoldersByName = n => it(Object.values(folders).filter(x => x.parent === f && x.name === n));
    f.createFolder = n => mkFolder(n, f);
    f.getFilesByName = n => it(Object.values(files).filter(x => x.dir === f && x.name === n));
    f.createFile = blob => mkFile(blob, f);
    folders[f.id] = f; return f;
  };
  const mkFile = (blob, dir) => {
    const f = { id: 'F' + (++nid), name: blob.name, bytes: blob.bytes, dir, trashed: false };
    f.getId = () => f.id; f.getName = () => f.name; f.setName = n => { f.name = n; }; f.isTrashed = () => f.trashed; f.setTrashed = v => { f.trashed = v; };
    f.getParents = () => it(f.dir ? [f.dir] : []); f.moveTo = d => { f.dir = d; };
    f.getBlob = () => ({ getBytes: () => f.bytes, getContentType: () => 'image/jpeg' }); f.getThumbnail = () => f.getBlob();
    files[f.id] = f; return f;
  };
  folders.ROOTP = { getParents: () => it([]) };
  const it = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  const mkSheet = name => {
    const d = []; const sh = { name, d };
    const w = (r, c) => { while (d.length < r) d.push([]); };
    sh.getLastRow = () => { let n = d.length; while (n && !d[n - 1].some(x => x !== '' && x != null)) n--; return n; };
    sh.getLastColumn = () => Math.max(0, ...d.map(r => r.length));
    sh.getRange = (r, c, nr, nc) => {
      nr = nr || 1; nc = nc || 1;
      const g = { };
      g.getValues = g.getDisplayValues = () => { const o = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) { const v = (d[r - 1 + i] || [])[c - 1 + j]; row.push(v == null ? '' : String(v)); } o.push(row); } return o; };
      g.setValues = vs => { w(r + nr - 1); vs.forEach((row, i) => row.forEach((v, j) => { d[r - 1 + i][c - 1 + j] = v; })); return g; };
      g.setValue = v => g.setValues([[v]]);
      g.setFontWeight = () => g; g.setNumberFormat = () => g;
      return g;
    };
    sh.setFrozenRows = () => {}; sh.appendRow = row => { d.splice(sh.getLastRow(), 0, row.slice()); };
    sh.deleteRow = r => { d.splice(r - 1, 1); };
    sheets[name] = sh; return sh;
  };
  const G = {
    console: { error: () => {}, log: () => {} },
    Logger: { log: m => { G._log.push(String(m)); } }, _log: [],
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => sheets[n] || null, insertSheet: n => mkSheet(n) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: {
      formatDate: (d, tz, f) => { const t = new Date(d.getTime() + 7 * 3600e3), p = n => String(n).padStart(2, '0');
        return f === 'yyyy-MM-dd' ? t.getUTCFullYear() + '-' + p(t.getUTCMonth() + 1) + '-' + p(t.getUTCDate()) : t.getUTCDate() + '/' + (t.getUTCMonth() + 1) + '/' + t.getUTCFullYear() + ', ' + t.getUTCHours() + ':' + p(t.getUTCMinutes()) + ':00'; },
      newBlob: (bytes, type, name) => ({ bytes, type, name }), base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: s => Array.from(Buffer.from(s, 'base64')),
      getUuid: () => require('crypto').randomUUID(), sleep: () => {},
      computeHmacSha256Signature: (v, k) => Array.from(require('crypto').createHmac('sha256', k).update(v).digest()),
      base64EncodeWebSafe: b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_')
    },
    DriveApp: { createFolder: n => mkFolder(n, null), getFolderById: id => { if (!folders[id]) throw new Error('no'); return folders[id]; }, getFileById: id => { if (!files[id]) throw new Error('no'); return files[id]; } },
    ContentService: { createTextOutput: t => ({ t, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    ScriptApp: { newTrigger: fn => ({ timeBased: () => ({ after: ms => ({ create: () => { triggers.push({ fn, ms }); } }) }) }), getProjectTriggers: () => triggers.map(t => ({ getHandlerFunction: () => t.fn, t })), deleteTrigger: x => { triggers.splice(triggers.indexOf(x.t), 1); } },
    UrlFetchApp: { fetch: (u, o) => { fetches.push({ u, o }); return G._net(u, o); } },
    _net: () => ({ getResponseCode: () => 404, getContentText: () => '{}' })
  };
  vm.createContext(G);
  vm.runInContext(SRC, G);
  return { G, props, cache, sheets, files, folders, fetches, triggers };
}
const post = (G, body) => JSON.parse(G.doPost({ postData: { contents: JSON.stringify(body) } }).t);

// ---- 1) รูปแบบโค้ด: ส่งอัตโนมัติได้ (ไม่มีรหัสลับ) ----
const nk = SRC.match(/var NEW_KEYS\s*=\s*\{([^}]*)\}/);
ok(nk && !/:\s*'[^']+'/.test(nk[1]), 'NEW_KEYS ต้องว่าง');
ok(/function doPost\(/.test(SRC) && /function setup\(/.test(SRC) && /var VER\s*=\s*\d+/.test(SRC), 'มี doPost / setup / VER');
ok(/แอปตรวจรูปใบปลดสาย/.test(SRC), 'มีคำเช็กโปรเจกต์');

// ---- 2) setup + รหัสทีม ----
let W = world();
ok(post(W.G, { key: '', fn: 'list' }).noKey, 'ยังไม่ setup = noKey');
const key = W.G.setup();
ok(/^\d{6}$/.test(key) && W.props.TEAM_KEY === key, 'setup สร้างรหัสทีม 6 หลัก');
ok(W.sheets['รูปใบปลด'] && W.sheets['พนักงาน'] && W.sheets['ประวัติการแก้ไข'], 'setup สร้างแท็บ');
ok(W.props.SLIP_ROOT && W.folders[W.props.SLIP_ROOT].name === 'รูปใบปลดสาย', 'setup สร้างโฟลเดอร์');
ok(post(W.G, { key: '', fn: 'list' }).needKey, 'รหัสว่าง = needKey (liveCheck)');
ok(post(W.G, { key: '999', fn: 'list' }).badKey, 'รหัสผิด = badKey');
ok(post(W.G, { key, fn: 'nope' }).error.indexOf('ไม่รู้จักคำสั่ง') === 0, 'คำสั่งแปลก');
const inf = post(W.G, { key, fn: 'info' });
ok(inf.ok && inf.data.workers.indexOf('บาส') >= 0 && inf.data.ai === false, 'info: รายชื่อพนักงาน');

// ---- 3) ข้อความทริป ----
const L = W.G.label_;
ok(JSON.stringify(L('ปลด1 ทริป 500')) === JSON.stringify({ t: 'ปลด1', trip: '500', name: '' }), 'label ปลด1');
ok(L('ปลดสาย 1 ทริป๕๐๐ บาส').trip === '500' && L('ปลดสาย 1 ทริป๕๐๐ บาส').name === 'บาส', 'label เลขไทย + ชื่อ');
ok(L('งานเตือน ทริป 300').t === 'งานเตือน' && L('เตือน trip 42').trip === '42', 'label งานเตือน');
ok(L('สวัสดีครับ') === null && L('ปลด1') === null, 'ข้อความอื่นไม่ใช่ทริป');
ok(W.G.who_('บาส ศิวภัทร') === 'บาส' && W.G.who_('สมชาย') === 'สมชาย', 'ชื่อ LINE → พนักงาน');

// ---- 4) LINE: ข้อความทริป → รูป → เก็บ Drive ----
W.props.LINE_TOKEN = 'tok';
ok((() => { const n0 = W.fetches.length; post(W.G, { events: [{ type: 'join', replyToken: 'r', source: { type: 'group', groupId: 'G1' } }] }); return W.fetches.length === n0; })(), 'บอทเก็บรูปปิดอยู่ = ไม่ทำอะไร');
W.props.LINE_PHOTOS = '1';
const replies = [];
W.G._net = (u, o) => {
  if (/message\/reply/.test(u)) { replies.push(JSON.parse(o.payload).messages[0].text); return { getResponseCode: () => 200, getContentText: () => '{}' }; }
  if (/member/.test(u)) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ displayName: 'บาส ศิวภัทร' }) };
  if (/api-data\.line\.me.*content/.test(u)) return { getResponseCode: () => 200, getBlob: () => ({ getBytes: () => [1, 2, 3] }) };
  return { getResponseCode: () => 404, getContentText: () => '{}' };
};
const src = { type: 'group', groupId: 'G1', userId: 'U1' };
const ts = Date.UTC(2026, 11, 11, 3, 0, 0);
const ev = (m, extra) => Object.assign({ type: 'message', replyToken: 'r', source: src, timestamp: ts, message: m }, extra || {});
// รูปก่อนพิมพ์ทริป = ไม่เก็บ
ok(post(W.G, { events: [ev({ type: 'image', id: '100' })] }).ok, 'webhook ตอบ ok');
ok(!W.sheets['รูปใบปลด'].getLastRow() || W.sheets['รูปใบปลด'].getLastRow() === 1, 'รูปก่อนพิมพ์ทริปไม่เก็บ');
post(W.G, { events: [ev({ type: 'text', text: 'ปลด1 ทริป 500' })] });
ok(/บาส · ปลด1 ทริป 500/.test(replies[0]), 'บอทตอบรับทริป');
post(W.G, { events: [ev({ type: 'image', id: '101' }), ev({ type: 'image', id: '102' }), ev({ type: 'image', id: '101' })] });
let rows = W.sheets['รูปใบปลด'].d;
ok(rows.length === 3, 'เก็บ 2 รูป (ส่งซ้ำไม่เก็บซ้ำ)');
ok(rows[1][0] === 'L101' && rows[1][2] === '2026-12-11' && rows[1][3] === 'ปลด1' && rows[1][4] === '500' && rows[1][5] === 'บาส' && rows[1][8] === 'รออ่าน', 'แถวรูปถูกต้อง');
const f1 = W.files[rows[1][9]];
ok(f1 && f1.name === 'รออ่าน 11-12-2569 ปลด1 ทริป 500 บาส.jpg', 'ชื่อไฟล์รออ่าน: ' + (f1 && f1.name));
ok(W.files[rows[2][9]].name === 'รออ่าน 11-12-2569 ปลด1 ทริป 500 บาส (2).jpg', 'ชื่อซ้ำ → (2)');
ok(f1.dir.name === '11-12-2569 ปลด1 ทริป 500 บาส' && f1.dir.parent.name === '12 ธันวาคม' && f1.dir.parent.parent.name === '2569', 'โฟลเดอร์ ปี/เดือน/ทริป');
ok(W.triggers.length === 1 && W.triggers[0].fn === 'slipWork', 'ตั้งเวลาอ่านเลข');
// คนอื่นในกลุ่มที่ไม่ได้พิมพ์ทริป → ไม่เก็บ
post(W.G, { events: [ev({ type: 'image', id: '200' }, { source: { type: 'group', groupId: 'G1', userId: 'U2' } })] });
ok(W.sheets['รูปใบปลด'].d.length === 3, 'รูปคนที่ไม่ได้พิมพ์ทริปไม่เก็บ');

// ---- 5) AI อ่านเลข ----
W.props.GEMINI_KEY = 'gk';
let aiN = 0;
W.G._net = (u, o) => {
  if (/generativelanguage/.test(u)) { aiN++; const meter = aiN === 1 ? '55190084' : 'xx';
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ meter, mru: '77A20022', note: meter === 'xx' ? 'รูปเบลอ' : '' }) }] } }] }) }; }
  if (/message\/reply/.test(u)) { replies.push(JSON.parse(o.payload).messages[0].text); return { getResponseCode: () => 200 }; }
  return { getResponseCode: () => 404, getContentText: () => '{}' };
};
const rr = W.G.run_(60000);
ok(rr.done === 2 && rr.left === 0, 'อ่าน 2 รูป: ' + JSON.stringify(rr));
rows = W.sheets['รูปใบปลด'].d;
ok(rows[1][6] === '55190084' && rows[1][7] === '77A20022' && rows[1][8] === 'อ่านแล้ว', 'รูป 1 อ่านได้');
ok(W.files[rows[1][9]].name === '55190084 11-12-2569 ปลด1 ทริป 500 บาส.jpg', 'เปลี่ยนชื่อไฟล์เป็นเลขเครื่องวัด');
ok(rows[2][8] === 'อ่านไม่ได้' && /เบลอ/.test(rows[2][11]) && /^อ่านไม่ออก/.test(W.files[rows[2][9]].name), 'รูป 2 อ่านไม่ได้');
ok(W.triggers.length === 0, 'ไม่มีค้าง = ลบตั้งเวลา');
// จบทริป (ข้อความทริปพิมพ์วันเดียวกับรูป)
{ const k = 'SLIPL_G1_U1', o = JSON.parse(W.props[k]); o.at = ts - 60000; W.props[k] = JSON.stringify(o); }
post(W.G, { events: [ev({ type: 'text', text: 'จบทริป' })] });
ok(/ได้ 2 รูป · อ่านเลขแล้ว 1/.test(replies[replies.length - 1]) && /อ่านไม่ได้ 1/.test(replies[replies.length - 1]), 'จบทริป สรุปรูป');
post(W.G, { events: [ev({ type: 'image', id: '103' })] });
ok(W.sheets['รูปใบปลด'].d.length === 3, 'หลังจบทริปไม่เก็บรูป');

// ---- 6) แก้เลข / ตรวจใบปลด 2 ----
const s1 = post(W.G, { key, fn: 'set', args: { id: 'L102', ch: { meter: '55190085' } } });
ok(s1.ok && s1.data[6] === '55190085' && s1.data[8] === 'แก้เอง', 'แก้เลขเอง');
ok(post(W.G, { key, fn: 'set', args: { id: 'L102', ch: { meter: '12ab' } } }).error, 'เลขสั้นเกิน = error');
// อัปโหลดจากคอม (งานเตือน)
const b64 = Buffer.from([9, 9, 9]).toString('base64');
const a1 = post(W.G, { key, who: 'หัวหน้า', fn: 'add', args: { meta: { key: 'pabc', type: 'งานเตือน', trip: '300', who: 'เดียร์', day: '2026-12-10', from: 'ใบปลด/เดียร์/เตือน 300/a.jpg' }, b64 } });
ok(a1.ok && a1.data.id === 'Upabc', 'อัปโหลดจากคอม');
ok(post(W.G, { key, fn: 'add', args: { meta: { key: 'pabc', type: 'งานเตือน', trip: '300', who: 'เดียร์' }, b64 } }).data.dup, 'อัปโหลดซ้ำ = ไม่เพิ่ม');
ok(post(W.G, { key, fn: 'add', args: { meta: { type: 'อื่น', trip: '1' }, b64 } }).error, 'ประเภทผิด = error');
W.G._net = (u) => /generativelanguage/.test(u) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"meter":"42060452"}' }] } }] }) } : { getResponseCode: () => 404 };
W.G.run_(60000);
const ck = post(W.G, { key, fn: 'check', args: { list: ['55190084', '055190085', '42060452', '55190048', '55190094', '55190084'] } }).data;
ok(ck.list.length === 5, 'ตัดเลขซ้ำ');
ok(ck.list[0].hit.length === 1 && ck.list[1].hit.length === 1, 'มีรูปใบปลด 1');
ok(ck.list[2].hit.length === 0, 'งานเตือนไม่นับเป็นรูปใบปลด 1');
ok(ck.list[3].near.length === 1 && ck.list[3].near[0][6] === '55190084', 'เลขสลับ 2 ตัวติดกัน = ใกล้เคียง');
ok(ck.list[4].near.length === 1, 'เลขต่าง 1 ตัว = ใกล้เคียง');
ok(W.G.near_('12345678', '12345687') && !W.G.near_('12345678', '12345678') && !W.G.near_('12345678', '21345687'), 'near_');
// ลิสต์ + ลบ
const ls = post(W.G, { key, fn: 'list', args: { from: '2026-12-01', to: '2026-12-31' } }).data;
ok(ls.rows.length === 3 && ls.wait === 0, 'list');
ok(post(W.G, { key, fn: 'photo', args: { id: ls.rows[0][9] } }).data.src.indexOf('data:image/jpeg;base64,') === 0, 'ดูรูป');
ok(post(W.G, { key, fn: 'photo', args: { id: 'F_nope' } }).error, 'รูปนอกโฟลเดอร์/ไม่มี = error');
post(W.G, { key, fn: 'del', args: { id: 'Upabc' } });
ok(W.sheets['รูปใบปลด'].d.length === 3, 'ลบรูป');
ok(W.sheets['ประวัติการแก้ไข'].d.some(r => r[2] === 'ลบรูปใบปลด'), 'บันทึกประวัติ');

// ---- 6b) เปลี่ยนรหัสทีมจากแอป ----
ok(post(W.G, { key, fn: 'setKey', args: { key: '12' } }).error, 'รหัสสั้นเกิน = error');
ok(post(W.G, { key, fn: 'setKey', args: { key } }).error, 'รหัสเดิม = error');
ok(post(W.G, { key: 'xxxx', fn: 'setKey', args: { key: '777777' } }).badKey, 'รหัสเดิมผิด = เปลี่ยนไม่ได้');
ok(post(W.G, { key, fn: 'setKey', args: { key: 'ab2468' } }).ok && W.props.TEAM_KEY === 'ab2468', 'เปลี่ยนรหัสทีม');
ok(post(W.G, { key, fn: 'list', args: {} }).badKey && post(W.G, { key: 'ab2468', fn: 'list', args: {} }).ok, 'รหัสเดิมใช้ไม่ได้แล้ว รหัสใหม่ใช้ได้');
ok(W.sheets['ประวัติการแก้ไข'].d.some(r => r[2] === 'เปลี่ยนรหัสทีม') && !W.sheets['ประวัติการแก้ไข'].d.some(r => String(r.join(' ')).indexOf('ab2468') >= 0), 'ลงประวัติ (ไม่เก็บรหัส)');
const key2 = 'ab2468';
// ---- 7) AI ไม่ว่าง → รอบหลัง ----
post(W.G, { key: key2, fn: 'add', args: { meta: { key: 'q1', type: 'ปลด1', trip: '42', who: 'แจ็ค' }, b64 } });
W.triggers.length = 0; delete W.props.SLIP_KICK;
W.G._net = (u) => /generativelanguage/.test(u) ? { getResponseCode: () => 429, getContentText: () => '{"error":{"message":"quota"}}' } : { getResponseCode: () => 404 };
const r7 = W.G.run_(60000);
ok(r7.done === 0 && r7.left === 1 && r7.busy && W.triggers.length === 1 && W.triggers[0].ms === 300000, 'AI ไม่ว่าง = ตั้งเวลา 5 นาที');

// ---- 8) สถานะการตั้งค่า (GET ไม่ต้องใช้รหัสทีม · ไม่บอกค่ารหัส) ----
W = world(); W.G.setup();
W.G.ScriptApp.getService = () => ({ getUrl: () => 'https://script.google.com/macros/s/DEPX/exec' });
let g0 = JSON.parse(W.G.doGet().t).data;
ok(g0.setup.team === true && g0.setup.ai === 'none' && g0.setup.line === 'none', 'สถานะ: ยังไม่ใส่ AI/LINE');
W.props.GEMINI_KEY = 'AQ.secretgem'; W.props.LINE_TOKEN = 'secrettok';
W.G._net = (u, o) => {
  if (/generativelanguage.*models\?/.test(u)) return { getResponseCode: () => o.headers['x-goog-api-key'] === 'AQ.secretgem' ? 200 : 400, getContentText: () => '{}' };
  if (/bot\/info/.test(u)) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ displayName: 'ตรวจรูปใบปลด' }) };
  if (/webhook\/endpoint/.test(u)) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ endpoint: 'https://script.google.com/macros/s/OLD/exec', active: true }) };
  return { getResponseCode: () => 404, getContentText: () => '{}' };
};
let g1 = JSON.parse(W.G.doGet().t);
ok(g1.data.setup.ai === 'ok' && g1.data.setup.line === 'ok' && g1.data.setup.webhook === 'other' && g1.data.setup.bot === 'ตรวจรูปใบปลด', 'สถานะ: AI/LINE ใช้ได้ · Webhook ยังชี้ที่อื่น');
ok(JSON.stringify(g1).indexOf('secret') < 0 && JSON.stringify(g1).indexOf('OLD') < 0, 'สถานะไม่บอกรหัส/ลิงก์');
const nf = W.fetches.length; W.G.doGet();
ok(W.fetches.length === nf, 'สถานะจำไว้ ไม่เรียกซ้ำทุกครั้ง');
W.props.GEMINI_KEY = 'bad';
W.G._net = ((n) => (u, o) => /webhook\/endpoint/.test(u) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ endpoint: 'https://script.google.com/macros/s/DEPX/exec', active: true }) } : n(u, o))(W.G._net);
let g2 = JSON.parse(W.G.doGet().t).data.setup;
ok(g2.ai === 'bad' && g2.webhook === 'here', 'สถานะ: รหัส AI ผิด · Webhook ชี้มาที่แอปนี้');

// ---- 10) อ่านเลขจากรูปในคอม (ไม่เก็บรูป) ----
W = world(); const k10 = W.G.setup(); W.props.GEMINI_KEY = 'g';
W.G._net = (u) => /generativelanguage/.test(u) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"meter":"55190084","mru":"77420016"}' }] } }] }) } : { getResponseCode: () => 404, getContentText: () => '{}' };
const rp = post(W.G, { key: k10, fn: 'readPhoto', args: { b64: 'data:image/jpeg;base64,AAAA' } });
ok(rp.ok && rp.data.meter === '55190084' && rp.data.mru === '77420016', 'readPhoto อ่านเลข');
ok(!W.sheets['รูปใบปลด'].d.slice(1).length && !Object.keys(W.files).length, 'readPhoto ไม่เก็บรูป ไม่ลงชีต');
W.G._net = (u) => /generativelanguage/.test(u) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"meter":"4400123","note":"เบลอ"}' }] } }] }) } : { getResponseCode: () => 404, getContentText: () => '{}' };
const rp2 = post(W.G, { key: k10, fn: 'readPhoto', args: { b64: 'AAAA' } });
ok(rp2.ok && rp2.data.meter === '' && rp2.data.note, 'readPhoto อ่านไม่ได้ = เลขว่าง + เหตุผล');
W.G._net = (u) => /generativelanguage/.test(u) ? { getResponseCode: () => 429, getContentText: () => '{"error":{"message":"quota PerDay"}}' } : { getResponseCode: () => 404, getContentText: () => '{}' };
const rp3 = post(W.G, { key: k10, fn: 'readPhoto', args: { b64: 'AAAA' } });
ok(!rp3.ok && /โควตา/.test(rp3.error), 'readPhoto AI เต็ม = error');
ok(!post(W.G, { key: k10, fn: 'readPhoto', args: {} }).ok && !post(W.G, { key: '', fn: 'readPhoto', args: { b64: 'AAAA' } }).ok, 'readPhoto ต้องมีรูป + รหัสทีม');

// ---- 11) ประหยัดโควตาฟรี · แยก "จำกัดต่อนาที" กับ "หมดวันนี้" ----
W = world(); const k11 = W.G.setup(); W.props.GEMINI_KEY = 'g';
const gm = u => (/models\/([^:]+):/.exec(u) || [])[1] || '';
W.G._net = (u) => /generativelanguage/.test(u) ? (/lite/.test(gm(u)) ? { getResponseCode: () => 429, getContentText: () => '{"error":{"message":"rate GenerateRequestsPerMinutePerProjectPerModel-FreeTier"}}' } : { getResponseCode: () => 429, getContentText: () => '{"error":{"message":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}}' }) : { getResponseCode: () => 404, getContentText: () => '{}' };
const r11 = post(W.G, { key: k11, fn: 'readPhoto', args: { b64: 'AAAA' } });
ok(!r11.ok && /ต่อนาที/.test(r11.error), 'Lite ติดจำกัดต่อนาที = บอกให้รอ 1 นาที: ' + r11.error);
W = world(); const k12 = W.G.setup(); W.props.GEMINI_KEY = 'g';
W.G._net = (u) => /generativelanguage/.test(u) ? { getResponseCode: () => 429, getContentText: () => '{"error":{"message":"PerDay"}}' } : { getResponseCode: () => 404, getContentText: () => '{}' };
const r12 = post(W.G, { key: k12, fn: 'readPhoto', args: { b64: 'AAAA' } });
ok(!r12.ok && /วันนี้/.test(r12.error), 'หมดโควตาวันนี้ = บอกเวลาเริ่มใหม่: ' + r12.error);
const n12 = W.fetches.length; post(W.G, { key: k12, fn: 'readPhoto', args: { b64: 'AAAA' } });
ok(W.fetches.length === n12, 'หมดวันนี้แล้ว = ไม่ยิงซ้ำ (จำไว้)');
// Lite อ่านไม่ออก + รุ่นแม่นหมด → ได้ผลอ่านไม่ออก (ไม่ error · ไม่ยิง Lite ซ้ำ)
W = world(); const k13 = W.G.setup(); W.props.GEMINI_KEY = 'g';
W.G._net = (u) => /generativelanguage/.test(u) ? (/lite/.test(gm(u)) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"meter":"","note":"รูปเบลอ"}' }] } }] }) } : { getResponseCode: () => 429, getContentText: () => 'PerDay' }) : { getResponseCode: () => 404, getContentText: () => '{}' };
const r13 = post(W.G, { key: k13, fn: 'readPhoto', args: { b64: 'AAAA' } });
const liteN = W.fetches.filter(f => /lite/.test(gm(f.u))).length;
ok(r13.ok && r13.data.meter === '' && r13.data.note === 'รูปเบลอ' && liteN === 1, 'อ่านไม่ออก + รุ่นแม่นหมด = ส่งผลอ่านไม่ออก ใช้ Lite แค่ครั้งเดียว (' + liteN + ')');
const ur = W.G.untilReset_();
ok(ur >= 60 && ur <= 21600, 'เวลาเริ่มโควตาใหม่ ' + ur + ' วินาที');

// ---- 12) ใบปลด 2 เป็นรูป/PDF → เลข + ชื่อ/ที่อยู่ ----
W = world(); const k14 = W.G.setup(); W.props.GEMINI_KEY = 'g';
const reply = t => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }) });
W.G._net = (u) => /generativelanguage/.test(u) ? reply('{"rows":[["5519 0084","นายสมชาย ใจดี","12/3 ซ.สุขุมวิท 5"],["440012345678","",""],["๔๒๐๖๐๔๕๒","",""],["55190084","x","y"]]}') : { getResponseCode: () => 404, getContentText: () => '{}' };
const rl = post(W.G, { key: k14, fn: 'readList', args: { b64: 'AAAA', mime: 'image/jpeg' } });
ok(rl.ok && rl.data.meters.join(',') === '55190084,42060452' && rl.data.info['55190084'] === 'นายสมชาย ใจดี · 12/3 ซ.สุขุมวิท 5' && !rl.data.info['42060452'], 'readList: เลข + ชื่อ/ที่อยู่ ' + JSON.stringify(rl.data));
let nRL = 0;
W.G._net = (u) => /generativelanguage/.test(u) ? (nRL++ < 3 ? reply('{"rows":[["5519') : reply('{"meters":["55190084"]}')) : { getResponseCode: () => 404, getContentText: () => '{}' };
const rl2 = post(W.G, { key: k14, fn: 'readList', args: { b64: 'AAAA', mime: 'application/pdf' } });
ok(rl2.ok && rl2.data.meters.join(',') === '55190084', 'readList: ตอบยาวเกินไม่ครบ → อ่านแค่เลข');

// ---- 13) รูปอ่านไม่ออก: เลขบางส่วน/ชื่อ/ที่อยู่ · ให้ AI เทียบกับใบปลด 2 · อ่านใหม่แบบละเอียด ----
W = world(); const k15 = W.G.setup(); W.props.GEMINI_KEY = 'g';
let lastBody = '';
W.G._net = (u, o) => { if (!/generativelanguage/.test(u)) return { getResponseCode: () => 404, getContentText: () => '{}' }; lastBody = o.payload;
  return reply(JSON.stringify({ meter: '', part: '5519??99', name: 'นางสาวมาลี ศรีสุข', addr: '45/1 ถ.พระราม 4', pick: /55190099/.test(o.payload) ? '55190099' : '11112222', why: 'เลขตรง 6 ใน 8 + ชื่อตรง', note: 'นิ้วบัง' })); };
const r15 = post(W.G, { key: k15, fn: 'readPhoto', args: { b64: 'AAAA' } });
ok(r15.ok && r15.data.meter === '' && r15.data.part === '5519??99' && r15.data.name === 'นางสาวมาลี ศรีสุข' && r15.data.addr === '45/1 ถ.พระราม 4' && r15.data.pick === '', 'อ่านไม่ออก = ได้เลขบางส่วน + ชื่อ + ที่อยู่ (ไม่มีรายการ = ไม่ pick)');
const r16 = post(W.G, { key: k15, fn: 'readPhoto', args: { b64: 'AAAA', deep: true, cands: ['55190099 นางสาวมาลี ศรีสุข', '12345678 นายสมชาย'] } });
ok(r16.ok && r16.data.pick === '55190099' && /ชื่อตรง/.test(r16.data.why) && /12345678 นายสมชาย/.test(lastBody), 'ให้ AI เทียบกับใบปลด 2 = ได้เลขที่น่าจะตรง + เหตุผล');
ok(/gemini-3\.6-flash/.test(W.fetches[W.fetches.length - 1].u), 'อ่านแบบละเอียด = ใช้รุ่นอ่านรูปแม่น');
W.G._net = (u, o) => /generativelanguage/.test(u) ? reply('{"meter":"","pick":"99998888"}') : { getResponseCode: () => 404, getContentText: () => '{}' };
ok(post(W.G, { key: k15, fn: 'readPhoto', args: { b64: 'AAAA', cands: ['55190099'] } }).data.pick === '', 'AI ตอบเลขที่ไม่อยู่ในรายการ = ไม่รับ');

// ---- บัตรเครื่อง: คนนอกใส่รหัสผิดจนพัก เครื่องทีมที่มีบัตรยังใช้ได้ ----
{
  const T = world(), K = T.G.setup();
  ok(T.props.DEVICE_SECRET && T.props.DEVICE_SECRET.length > 40, 'setup สร้างความลับบัตรเครื่อง');
  const r1 = post(T.G, { key: K, fn: 'info' });
  ok(r1.ok && /^[0-9a-f]{32}\.[A-Za-z0-9_-]{40,50}$/.test(r1.tok || ''), 'รหัสถูก = ได้บัตรเครื่อง');
  const tok = r1.tok;
  ok(!post(T.G, { key: K, tok, fn: 'info' }).tok, 'มีบัตรอยู่แล้ว = ไม่ออกใหม่');
  for (let i = 0; i < 25; i++) post(T.G, { key: 'x' + i, fn: 'info' });
  ok(post(T.G, { key: K, fn: 'info' }).locked, 'ไม่มีบัตร: ใส่ผิดเกิน 20 ครั้ง = พัก แม้รหัสถูก');
  ok(post(T.G, { key: K, tok, fn: 'info' }).ok, 'มีบัตร: ไม่โดนพักเพราะคนอื่นใส่ผิด');
  ok(post(T.G, { key: 'ผิด', tok, fn: 'info' }).badKey, 'มีบัตรแต่รหัสผิด = ไม่ผ่าน');
  const fake = tok.slice(0, 33) + (tok.charAt(33) === 'A' ? 'B' : 'A') + tok.slice(34);
  ok(post(T.G, { key: K, tok: fake, fn: 'info' }).locked, 'บัตรปลอม = ใช้กฎแบบไม่มีบัตร');
  const T2 = world(), K2 = T2.G.setup(), t2 = post(T2.G, { key: K2, fn: 'info' }).tok;
  for (let i = 0; i < 21; i++) post(T2.G, { key: 'y' + i, tok: t2, fn: 'info' });
  ok(post(T2.G, { key: K2, tok: t2, fn: 'info' }).ok === true, 'บัตรนี้ใส่ผิดเยอะ แต่ไม่มีบัตรอื่นใส่ผิด = รหัสถูกยังใช้ได้');
  for (let i = 0; i < 21; i++) post(T2.G, { key: 'z' + i, fn: 'info' });
  ok(post(T2.G, { key: K2, tok: t2, fn: 'info' }).locked, 'บัตรที่ใส่ผิดเกิน 20 ครั้ง = ไม่ได้รับยกเว้นตอนพัก');
}
// ---- 16) อ่านสองชั้น: sure + อ่านซ้ำด้วย AI คนละรุ่น ----
W = world(); const k16 = W.G.setup(); W.props.GEMINI_KEY = 'g';
const rep = t => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }) });
let seen = [];
W.G._net = (u, o) => { if (!/generativelanguage/.test(u)) return { getResponseCode: () => 404, getContentText: () => '{}' }; seen.push({ m: u.split('/models/')[1].split(':')[0], body: JSON.parse(o.payload) });
  return /digits/.test(o.payload) ? rep('{"digits":["5","5","1","9","0","0","8","4"],"meter":"55190084","sure":true}') : rep('{"meter":"55190084","sure":true,"part":"55190084"}'); };
const sr1 = post(W.G, { key: k16, fn: 'readPhoto', args: { b64: 'AAAA' } }).data;
ok(sr1.sure === true && sr1.model === 'gemini-3.5-flash-lite', 'อ่านครั้งแรก บอก sure + รุ่นที่ใช้: ' + JSON.stringify(sr1));
seen = [];
const v1 = post(W.G, { key: k16, fn: 'readPhoto', args: { b64: 'AAAA', verify: 1, avoid: 'gemini-3.5-flash-lite' } }).data;
ok(v1.meter === '55190084' && v1.sure === true && seen[0].m === 'gemini-3.1-flash-lite' && seen[0].m !== sr1.model, 'อ่านยืนยันใช้ AI คนละรุ่น: ' + JSON.stringify(v1) + ' ' + seen.map(x => x.m));
ok(seen[0].body.generationConfig.thinkingConfig.thinkingLevel === 'low', 'อ่านยืนยันให้ AI คิดก่อนตอบ');
W.G._net = (u, o) => /generativelanguage/.test(u) ? rep('{"digits":["5","5","1","9","0","0","3","4"],"meter":"55190084","sure":true}') : { getResponseCode: () => 404, getContentText: () => '{}' };
ok(post(W.G, { key: k16, fn: 'readPhoto', args: { b64: 'AAAA', verify: 1 } }).data.sure === false, 'ตัวเลขทีละตัวไม่ตรงกับเลขรวม = ไม่มั่นใจ');
W.G._net = (u, o) => /generativelanguage/.test(u) ? rep('{"meter":"55190084","sure":true,"part":"551900?4"}') : { getResponseCode: () => 404, getContentText: () => '{}' };
ok(post(W.G, { key: k16, fn: 'readPhoto', args: { b64: 'AAAA' } }).data.sure === false, 'มี ? ในเลขบางส่วน = ไม่มั่นใจ');
W.G._net = (u, o) => /generativelanguage/.test(u) ? rep('{"meter":"55190084"}') : { getResponseCode: () => 404, getContentText: () => '{}' };
ok(post(W.G, { key: k16, fn: 'readPhoto', args: { b64: 'AAAA' } }).data.sure === false, 'AI ไม่ได้บอกว่ามั่นใจ = ไม่มั่นใจ');

// ---- 17) เลขเครื่องวัดมี 8 หลักเสมอ ----
W.G._net = (u, o) => /generativelanguage/.test(u) ? rep('{"meter":"551900841","sure":true}') : { getResponseCode: () => 404, getContentText: () => '{}' };
ok(post(W.G, { key: k16, fn: 'readPhoto', args: { b64: 'AAAA' } }).data.meter === '', 'AI อ่านได้ 9 หลัก = ไม่รับ');
W.G._net = (u, o) => /generativelanguage/.test(u) ? rep('{"meter":"5519008","sure":true}') : { getResponseCode: () => 404, getContentText: () => '{}' };
ok(post(W.G, { key: k16, fn: 'readPhoto', args: { b64: 'AAAA' } }).data.meter === '', 'AI อ่านได้ 7 หลัก = ไม่รับ');
W.G._net = (u, o) => /generativelanguage/.test(u) ? rep('{"digits":["5","5","1","9","0","0","8","4","1"],"meter":"551900841","sure":true}') : { getResponseCode: () => 404, getContentText: () => '{}' };
const v9 = post(W.G, { key: k16, fn: 'readPhoto', args: { b64: 'AAAA', verify: 1 } }).data;
ok(v9.meter === '' && v9.sure === false, 'อ่านซ้ำได้ 9 หลัก = ไม่มั่นใจ');

// ---- 18) โควตา Gemini หมด → ใช้ Gemma สำรอง (หาชื่อรุ่นเอง · ไม่ส่งโหมด JSON/คิด) ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; const calls = [];
  const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t });
  T.G._net = (u, o) => {
    if (!/generativelanguage/.test(u)) return R(404, '{}');
    if (/\/models\?/.test(u)) return R(200, JSON.stringify({ models: [
      { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-4-flash-lite-preview', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-3.5-pro', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-3.6-flash-image', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-3.6-flash-tts', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemma-4-31b-it', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemma-4-26b-it', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemma-3-1b-it', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemma-3n-e4b-it', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemma-4-embed', supportedGenerationMethods: ['embedContent'] }] }));
    const m = u.split('/models/')[1].split(':')[0], b = JSON.parse(o.payload); calls.push({ m, g: b.generationConfig });
    if (!/^gemma/.test(m)) return R(429, '{"error":{"message":"quota GenerateRequestsPerDay"}}');
    const t = /digits/.test(o.payload) ? 'ผลอ่าน:\n```json\n{"digits":["5","5","1","9","0","0","8","4"],"meter":"55190084","sure":true}\n```' : 'นี่คือคำตอบ {"meter":"55190084","sure":true,"part":"55190084"}';
    return R(200, JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }));
  };
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } }).data;
  ok(a && a.meter === '55190084' && a.sure === true && a.model === 'gemma-4-31b-it', 'Gemini หมด → Gemma รุ่นใหญ่สุดอ่านแทน: ' + JSON.stringify(a));
  const gc = calls.filter(c => /^gemma/.test(c.m));
  ok(gc.length && gc.every(c => !c.g.responseMimeType && !c.g.thinkingConfig), 'Gemma: ไม่ส่งโหมด JSON / คิดก่อนตอบ');
  ok(!calls.some(c => /-1b|e4b|embed|image|tts/.test(c.m)), 'ไม่ใช้รุ่นเล็ก/รุ่นเฉพาะทาง (สร้างรูป เสียง)');
  ok(calls.some(c => c.m === 'gemini-4-flash-lite-preview') && calls.some(c => c.m === 'gemini-3.5-pro'), 'ลองรุ่น Gemini อื่นที่หาเจอ (Flash-Lite ใหม่ · Pro) ก่อน Gemma: ' + calls.map(c => c.m));
  calls.length = 0;
  const v = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', verify: 1, avoid: a.model } }).data;
  ok(v.meter === '55190084' && v.sure === true && v.model === 'gemma-4-26b-it', 'อ่านซ้ำใช้ Gemma คนละรุ่น: ' + JSON.stringify(v));
  ok(!calls.some(c => c.m === 'gemma-4-31b-it'), 'อ่านซ้ำไม่ใช้รุ่นเดียวกับครั้งแรก');
  const g = T.G.doGet ? JSON.parse(T.G.doGet().getContent ? T.G.doGet().getContent() : '{}') : {};
  ok(!g.data || (g.data.ai && JSON.stringify(g.data.ai.spare) === '["gemini-4-flash-lite-preview","gemini-3.5-pro","gemma-4-31b-it","gemma-4-26b-it"]' && g.data.ai.last && Object.keys(g.data.ai.out).length >= 1), 'หน้า GET บอกรุ่นที่โควตาหมด + รุ่นสำรอง: ' + JSON.stringify(g.data && g.data.ai));
}

// ---- 19) Google หมดทุกรุ่น → เจ้าอื่น (OpenRouter / Groq) ถ้าใส่รหัสไว้ ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t }), hit = [];
  T.G._net = (u, o) => {
    if (/generativelanguage/.test(u)) return /\/models\?/.test(u) ? R(200, '{"models":[]}') : R(429, '{"error":{"message":"PerDay"}}');
    if (/openrouter\.ai\/api\/v1\/models/.test(u)) return R(200, JSON.stringify({ data: [
      { id: 'google/gemma-4-31b-it:free', architecture: { input_modalities: ['text', 'image'] } },
      { id: 'meta/text-only-70b:free', architecture: { input_modalities: ['text'] } },
      { id: 'openai/paid-vision', architecture: { input_modalities: ['text', 'image'] } },
      { id: 'nvidia/nemotron-vl-12b:free', architecture: { input_modalities: ['image', 'text'] } }] }));
    if (/groq\.com\/openai\/v1\/models/.test(u)) return R(200, JSON.stringify({ data: [{ id: 'llama-4-scout-17b' }, { id: 'whisper-large' }, { id: 'gpt-oss-120b' }] }));
    if (/chat\/completions/.test(u)) { const b = JSON.parse(o.payload); hit.push((/groq/.test(u) ? 'groq:' : 'or:') + b.model);
      if (!o.headers.Authorization || !b.messages[0].content.some(c => c.type === 'image_url' && /^data:image\/jpeg;base64,AAAA$/.test(c.image_url.url))) return R(400, '{}');
      if (/groq/.test(u)) return R(400, '{"error":{"message":"model does not support images"}}');
      return R(200, JSON.stringify({ choices: [{ message: { content: 'ok ```json\n{"meter":"55190084","sure":true,"part":"55190084"}\n```' } }] })); }
    return R(404, '{}');
  };
  const n0 = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(!n0.ok && /โควตา/.test(n0.error) && !hit.length, 'ไม่ได้ใส่รหัสเจ้าอื่น = ไม่เรียก · บอกโควตาหมดเหมือนเดิม');
  T.props.OPENROUTER_KEY = 'k1'; T.props.GROQ_KEY = 'k2';
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } }).data;
  ok(a && a.meter === '55190084' && a.sure === true && /^or:/.test(a.model), 'Google หมด → OpenRouter อ่านแทน: ' + JSON.stringify(a) + ' ' + hit);
  ok(!hit.some(h => /text-only|paid-vision|whisper|gpt-oss/.test(h)), 'ใช้เฉพาะรุ่นฟรีที่รับรูป: ' + hit);
  hit.length = 0;
  const v = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', verify: 1, avoid: a.model } }).data;
  ok(v.meter === '55190084' && v.model && v.model !== a.model, 'อ่านซ้ำใช้คนละรุ่น: ' + JSON.stringify(v) + ' ' + hit);
}

// ---- 20) คำตอบมีคำอื่น/ความคิดปน → ดึง JSON ก้อนที่มี meter ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t });
  T.G._net = (u, o) => /generativelanguage/.test(u) ? R(200, JSON.stringify({ candidates: [{ content: { parts: [
    { thought: true, text: 'คิด: ตัวอย่าง {"meter":"11111111"} ไม่ใช่' }, { text: 'ดูรูปแล้ว {ไม่ชัด} ตอบ: {"meter":"55190084","sure":true,"part":"55190084","note":"มี } ในข้อความ"} จบ' }] } }] })) : R(404, '{}');
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } }).data;
  ok(a && a.meter === '55190084' && a.sure === true, 'ไม่เอาส่วนความคิด · ดึง JSON ที่ถูกจากคำตอบปน: ' + JSON.stringify(a));
}

// ---- 21) Gemma ขัดข้อง (503) → ยังไปเจ้าอื่นต่อ ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; T.props.OPENROUTER_KEY = 'k1'; const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t });
  T.G._net = (u, o) => {
    if (/generativelanguage/.test(u)) { if (/\/models\?/.test(u)) return R(200, JSON.stringify({ models: [{ name: 'models/gemma-4-31b-it', supportedGenerationMethods: ['generateContent'] }] }));
      return /gemma/.test(u) ? R(503, '{}') : R(429, '{"error":{"message":"PerDay"}}'); }
    if (/openrouter\.ai\/api\/v1\/models/.test(u)) return R(200, JSON.stringify({ data: [{ id: 'nvidia/x-vl:free', architecture: { input_modalities: ['image'] } }] }));
    if (/chat\/completions/.test(u)) return R(200, JSON.stringify({ choices: [{ message: { content: '{"meter":"55190084","sure":true,"part":"55190084"}' } }] }));
    return R(404, '{}');
  };
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(a.ok && a.data.meter === '55190084' && /^or:/.test(a.data.model), 'Gemma 503 → OpenRouter อ่านแทน: ' + JSON.stringify(a));
}

// ---- 22) Google ไม่ว่าง (503) ทุกรุ่นหลัก → ลองซ้ำ 1 ครั้ง แล้วไปตัวสำรอง ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t }), seen = [];
  T.G._net = (u, o) => {
    if (/\/models\?/.test(u)) return R(200, JSON.stringify({ models: [{ name: 'models/gemini-3.7-flash', supportedGenerationMethods: ['generateContent'] }] }));
    if (/generativelanguage/.test(u)) { const m = u.split('/models/')[1].split(':')[0]; seen.push(m);
      if (m === 'gemini-3.7-flash') return R(200, JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"meter":"55190084","sure":true,"part":"55190084"}' }] } }] }));
      return /lite/.test(m) ? R(503, '{"error":{"message":"overloaded"}}') : R(429, '{"error":{"message":"PerDay"}}'); }
    return R(404, '{}');
  };
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(a.ok && a.data.meter === '55190084' && a.data.model === 'gemini-3.7-flash', 'Lite ไม่ว่าง (503) → ไปรุ่นสำรอง: ' + JSON.stringify(a) + ' ' + seen);
  ok(seen.filter(m => m === 'gemini-3.5-flash-lite').length >= 2, '503 = ลองซ้ำอีกครั้งก่อน: ' + seen);
  T.G._net = (u, o) => /\/models\?/.test(u) ? R(200, '{"models":[]}') : /generativelanguage/.test(u) ? R(503, '{}') : R(404, '{}');
  const b = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', deep: 1 } });
  ok(!b.ok && /ไม่ว่าง/.test(b.error), 'ไม่ว่างทุกตัว = บอกให้รอ (หน้าเว็บรอแล้วอ่านต่อเอง): ' + b.error);
}

// ---- 23) อ่านยืนยันห้ามใช้รุ่นเดียวกับครั้งแรก แม้รุ่นอื่นหมด ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t }), seen = [];
  T.G._net = (u, o) => { if (/\/models\?/.test(u)) return R(200, '{"models":[]}');
    if (/generativelanguage/.test(u)) { const m = u.split('/models/')[1].split(':')[0]; seen.push(m);
      return m === 'gemini-3.5-flash-lite' ? R(200, JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"digits":["5","5","1","9","0","0","8","4"],"meter":"55190084","sure":true}' }] } }] })) : R(429, '{"error":{"message":"PerDay"}}'); }
    return R(404, '{}'); };
  const v = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', verify: 1, avoid: 'gemini-3.5-flash-lite' } });
  ok(!v.ok && !seen.includes('gemini-3.5-flash-lite'), 'ยืนยันไม่ใช้รุ่นเดิม (รุ่นอื่นหมด = รอ ไม่ยืนยันกับตัวเอง): ' + JSON.stringify(v) + ' ' + seen);
}

// ---- 24) รหัส AI ของแต่ละคน: ใช้รหัสคนนั้น · หมด = ไม่ใช้รหัสกลาง · ไปตัวสำรองกลางได้ · ทดสอบรหัส ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'CENTRALKEY_aaaaaaaaaaaaaaaa'; const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t }), used = [];
  const MINE = 'AIzaMINE_bbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
  T.G._net = (u, o) => { const k = (o && o.headers || {})['x-goog-api-key'];
    if (/\/models\?/.test(u)) return k === MINE ? R(200, '{"models":[]}') : R(400, '{}');
    if (/generativelanguage/.test(u)) { used.push(k); return k === MINE ? R(200, JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"meter":"55190084","sure":true,"part":"55190084"}' }] } }] })) : R(200, JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"meter":"11111111","sure":true}' }] } }] })); }
    return R(404, '{}'); };
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', gkey: MINE } });
  ok(a.ok && a.data.meter === '55190084' && used.length && used.every(k => k === MINE), 'ใส่รหัสของตัวเอง = ใช้รหัสนั้นเท่านั้น: ' + JSON.stringify(a));
  used.length = 0; const b = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(b.ok && used.every(k => k === T.props.GEMINI_KEY), 'ไม่ใส่ = ใช้รหัสกลาง');
  ok(!JSON.stringify(T.cache).includes(MINE) && !JSON.stringify(T.props).includes(MINE), 'ไม่เก็บรหัสของคนในระบบ');
  // รหัสของคนนั้นหมดโควตาทุกรุ่น → ไม่แตะรหัสกลาง
  used.length = 0;
  T.G._net = (u, o) => { const k = (o && o.headers || {})['x-goog-api-key']; if (/\/models\?/.test(u)) return R(200, '{"models":[]}');
    if (/generativelanguage/.test(u)) { used.push(k); return R(429, '{"error":{"message":"PerDay"}}'); } return R(404, '{}'); };
  const c = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', gkey: MINE } });
  ok(!c.ok && /ของรหัสคุณ/.test(c.error) && used.length && used.every(k => k === MINE), 'โควตาของคนนั้นหมด = บอกว่าหมดของคุณ ไม่ไปใช้รหัสกลาง: ' + c.error);
  // หมด → ไปตัวสำรองกลาง (OpenRouter)
  T.props.OPENROUTER_KEY = 'or';
  T.G._net = (u, o) => { if (/openrouter.*models/.test(u)) return R(200, JSON.stringify({ data: [{ id: 'x/vis:free', architecture: { input_modalities: ['image'] } }] }));
    if (/openrouter/.test(u)) return R(200, JSON.stringify({ choices: [{ message: { content: '{"meter":"55190084","sure":true,"part":"55190084"}' } }] }));
    if (/\/models\?/.test(u)) return R(200, '{"models":[]}'); return R(429, '{"error":{"message":"PerDay"}}'); };
  const d = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', gkey: MINE } });
  ok(d.ok && /^or:/.test(d.data.model), 'โควตาของคนนั้นหมด → ตัวสำรองฟรีกลาง: ' + JSON.stringify(d));
  const e = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', gkey: 'ผิด รูปแบบ' } });
  ok(!e.ok && /ไม่ถูกรูปแบบ/.test(e.error), 'รหัสผิดรูปแบบ = แจ้ง');
  T.G._net = (u, o) => { const k = (o && o.headers || {})['x-goog-api-key']; return R(k === MINE ? 200 : 400, '{"models":[]}'); };
  const f = post(T.G, { key: K, fn: 'testKey', args: { gkey: MINE } }), g = post(T.G, { key: K, fn: 'testKey', args: { gkey: 'AIzaWRONG_cccccccccccccccccccccccc' } });
  ok(f.ok && f.data.ok && g.ok && !g.data.ok && /ใช้ไม่ได้/.test(g.data.why), 'ทดสอบรหัส: ' + JSON.stringify([f, g]));
}

// ---- 25) รหัส AI ของทีม (เก็บที่เซิร์ฟเวอร์ครั้งเดียว) · สลับคนเมื่อโควตาวันนี้หมด · ไม่ส่งค่ารหัสกลับ ----
{
  const T = world(), K = T.G.setup(); const R = (c, t) => ({ getResponseCode: () => c, getContentText: () => t });
  const A = 'AIzaAAAA_aaaaaaaaaaaaaaaaaaaaaaaaaaaa', B = 'AIzaBBBB_bbbbbbbbbbbbbbbbbbbbbbbbbbbb', C = 'AIzaCCCC_cccccccccccccccccccccccccccc';
  T.props.GEMINI_KEY = C;
  const out = {}, used = [];
  const okRead = '{"meter":"55190084","sure":true,"part":"55190084","stamp":"16/12/2569"}';
  T.G._net = (u, o) => { const k = (o && o.headers || {})['x-goog-api-key'];
    if (/\/models\?/.test(u)) return k === 'AIzaBAD_xxxxxxxxxxxxxxxxxxxxxxxxxxxxx' ? R(400, '{}') : R(200, '{"models":[]}');
    if (/openrouter|groq/.test(u)) { used.push('OTHER'); return R(429, '{"error":{"message":"PerDay"}}'); }
    if (/generativelanguage/.test(u)) { used.push(k); return out[k] ? R(429, '{"error":{"message":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}}') : R(200, JSON.stringify({ candidates: [{ content: { parts: [{ text: okRead }] } }] })); }
    return R(404, '{}'); };
  // เพิ่ม: ต้องติ๊กยินยอม · รหัสต้องใช้ได้ · ไม่ส่งค่ารหัสกลับ
  ok(!post(T.G, { key: K, fn: 'poolAdd', args: { n: 'บาส', gkey: A } }).ok, 'เพิ่มรหัสทีม ไม่ติ๊กยินยอม = ไม่รับ');
  const bad = post(T.G, { key: K, fn: 'poolAdd', args: { n: 'ผิด', gkey: 'AIzaBAD_xxxxxxxxxxxxxxxxxxxxxxxxxxxxx', consent: true } });
  ok(!bad.ok && /ใช้ไม่ได้/.test(bad.error), 'รหัสที่ใช้ไม่ได้ = ไม่รับ: ' + JSON.stringify(bad));
  ok(!post(T.G, { key: '', fn: 'poolAdd', args: { n: 'บาส', gkey: A, consent: true } }).ok, 'เพิ่มรหัสทีม ต้องมีรหัสทีม');
  const a1 = post(T.G, { key: K, fn: 'poolAdd', args: { n: 'บาส', gkey: A, consent: true } });
  const a2 = post(T.G, { key: K, fn: 'poolAdd', args: { n: '<เดียร์>', gkey: B, consent: true } });
  ok(a1.ok && a2.ok && a2.data.list.length === 2 && a2.data.list[1].n === 'เดียร์' && a2.data.list[1].tail === 'bbbb', 'เพิ่มรหัสทีม 2 คน: ' + JSON.stringify(a2));
  ok(!JSON.stringify(a2).includes(A) && !JSON.stringify(post(T.G, { key: K, fn: 'poolList' })).includes(B), 'รายการรหัสทีมไม่ส่งค่ารหัสกลับ');
  ok(post(T.G, { key: K, fn: 'info' }).data.pool === 2 && post(T.G, { key: K, fn: 'info' }).data.ai === true, 'info บอกจำนวนคนในทีมที่มีรหัส');
  const a3 = post(T.G, { key: K, fn: 'poolAdd', args: { n: 'บาส', gkey: A, consent: true } });
  ok(a3.ok && a3.data.list.length === 2, 'เพิ่มคนเดิมซ้ำ = แทนของเดิม ไม่ซ้ำ');
  // อ่าน: ใช้คนแรกที่โควตายังเหลือ
  used.length = 0; let r = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(r.ok && r.data.meter === '55190084' && used.every(k => k === B) && r.data.kn === 'เดียร์', 'ใช้รหัสทีมคนแรก: ' + JSON.stringify(r) + ' ' + used);
  ok(!('stamp' in r.data) && !('doc' in r.data), 'ไม่ใช้วันที่บนรูป/หัวเอกสาร (AI ตอบมาก็ไม่ส่งต่อ): ' + JSON.stringify(r.data));
  // คนแรกโควตาวันนี้หมด → คนถัดไปเอง (ไม่ไปเจ้าอื่นก่อน)
  T.props.OPENROUTER_KEY = 'or';
  out[B] = 1; used.length = 0; r = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(r.ok && r.data.kn === 'บาส' && used.includes(B) && used.includes(A) && !used.includes('OTHER') && !used.includes(C), 'คนแรกหมด → คนถัดไปเอง ไม่ไปเจ้าอื่น: ' + JSON.stringify(r.data) + ' ' + used);
  used.length = 0; r = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(r.ok && !used.includes(B), 'จำว่าคนที่หมดแล้ว ไม่ลองซ้ำจนถึงรอบใหม่: ' + used);
  ok(post(T.G, { key: K, fn: 'poolList' }).data.list.find(e => e.n === 'เดียร์').out === 'โควตาวันนี้หมด', 'รายการบอกคนที่โควตาหมด');
  // ทุกคนหมด → รหัสกลาง → เจ้าอื่น → บอกว่าหมดวันนี้
  out[A] = 1; out[C] = 1; used.length = 0; r = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(!r.ok && /ครบโควตาฟรีวันนี้/.test(r.error) && used.includes(C) && used.includes('OTHER') && used.indexOf('OTHER') > used.lastIndexOf(A), 'ทุกคนหมด → รหัสกลาง → เจ้าอื่น → แจ้งหมดวันนี้: ' + r.error + ' ' + used);
  // ติดเพดานต่อนาที = ไม่สลับคน
  for (const k in T.cache) if (/^POOLOUT|^GEM_ST/.test(k)) delete T.cache[k];
  for (const k in out) delete out[k];
  T.G._net = (u, o) => { const k = (o && o.headers || {})['x-goog-api-key']; if (/\/models\?/.test(u)) return R(200, '{"models":[]}');
    if (/generativelanguage/.test(u)) { used.push(k); return R(429, '{"error":{"message":"GenerateRequestsPerMinutePerProjectPerModel-FreeTier"}}'); } return R(404, '{}'); };
  used.length = 0; r = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(!r.ok && /ต่อนาที/.test(r.error) && used.every(k => k === B), 'ติดเพดานต่อนาที = รอ ไม่สลับคน: ' + r.error + ' ' + used);
  // เครื่องที่ใส่รหัสของตัวเอง = ใช้รหัสนั้นเท่านั้น (แบบเดิม)
  const MINE = 'AIzaMINE_mmmmmmmmmmmmmmmmmmmmmmmmmmmm';
  T.G._net = (u, o) => { const k = (o && o.headers || {})['x-goog-api-key']; if (/generativelanguage/.test(u)) { used.push(k); return R(200, JSON.stringify({ candidates: [{ content: { parts: [{ text: okRead }] } }] })); } return R(404, '{}'); };
  used.length = 0; r = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', gkey: MINE } });
  ok(r.ok && used.every(k => k === MINE) && !r.data.kn, 'ใส่รหัสของตัวเอง = ไม่ใช้รหัสทีม');
  // ลบ
  const d1 = post(T.G, { key: K, fn: 'poolDel', args: { n: 'บาส' } });
  ok(d1.ok && d1.data.list.length === 1 && !T.props.GEMINI_KEYS.includes(A), 'ลบรหัสทีม: ' + JSON.stringify(d1));
  ok(!post(T.G, { key: K, fn: 'poolDel', args: { n: 'ไม่มีคนนี้' } }).ok, 'ลบชื่อที่ไม่มี = แจ้ง');
  ok(!JSON.stringify(T.sheets).includes(B), 'ไม่จดรหัสลงชีต');
}
// ---- 26) ไม่ใช้วันที่: AI อ่านเฉพาะเลขเครื่องวัด (+ ข้อมูลช่วยจับคู่) ไม่ถามวันที่/หัวเอกสาร ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; const bodies = [];
  T.G._net = (u, o) => { if (!/generativelanguage/.test(u)) return { getResponseCode: () => 404, getContentText: () => '{}' }; bodies.push(String(o.payload || ''));
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"meter":"55190084","sure":true,"part":"55190084","stamp":"2026-12-16","doc":"ใบแจ้ง"}' }] } }] }) }; };
  const r = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } });
  ok(r.ok && r.data.meter === '55190084' && !('stamp' in r.data), 'อ่านได้เลขตามเดิม: ' + JSON.stringify(r));
  ok(bodies.length && bodies.every(b => !/stamp|ลายน้ำ|doc =|หัวเอกสาร/.test(b)) && /เครื่องวัดเลขที่/.test(bodies[0]), 'คำสั่ง AI ไม่ถามวันที่/หัวเอกสาร (ตอบสั้นลง เร็วขึ้น)');
  ok(typeof T.G.stampDay_ === 'undefined' && T.G.VER >= 28, 'ลบตัวแปลงวันที่บนรูปแล้ว · VER 28+');
}
// ---- 27) เลขเครื่องวัดขึ้นต้นด้วย 0 ได้ (ไม่ตัด 0 ทิ้ง) · เลขที่ระบบเติม 0 จนยาว → 8 ตัวท้าย ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g';
  const R = t => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }) }), N = { getResponseCode: () => 404, getContentText: () => '{}' };
  T.G._net = (u, o) => !/generativelanguage/.test(u) ? N : R(/digits/.test(o.payload) ? '{"digits":["0","1","2","3","4","5","6","7"],"meter":"01234567","sure":true}'
    : '{"meter":"01234567","sure":true,"part":"01234567","more":["000000000055190084","1234567"],"pick":"09876543","why":"ชื่อตรง"}');
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', cands: ['09876543 นายเอ'] } }).data;
  ok(a.meter === '01234567' && a.sure === true, 'เลขขึ้นต้นด้วย 0 ไม่ถูกตัดทิ้ง: ' + JSON.stringify(a));
  ok(a.more.join(',') === '55190084', 'เลขที่เติม 0 ข้างหน้าจนยาว → 8 ตัวท้าย · 7 หลักไม่รับ: ' + JSON.stringify(a.more));
  ok(a.pick === '09876543', 'จับคู่กับใบปลด 2 เลขขึ้นต้นด้วย 0 ได้: ' + a.pick);
  const v = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', verify: 1 } }).data;
  ok(v.meter === '01234567' && v.sure === true, 'อ่านยืนยันเลขขึ้นต้นด้วย 0: ' + JSON.stringify(v));
  T.G._net = (u, o) => !/generativelanguage/.test(u) ? N : R('{"rows":[["01234567","นายเอ","1/2 ซ.หนึ่ง",""],["0055190084","นายบี","",""]],"note":""}');
  const l = post(T.G, { key: K, fn: 'readList', args: { b64: 'AAAA', mime: 'image/jpeg' } });
  ok(l.ok && l.data.meters.join(',') === '01234567,55190084' && l.data.info['01234567'] === 'นายเอ · 1/2 ซ.หนึ่ง', 'ใบปลด 2 เป็นรูป: เลขขึ้นต้นด้วย 0 ได้: ' + JSON.stringify(l.data));
}

// ---- 28) อ่านทีละหลายรูป (ส่ง AI ครั้งเดียว) · ผิดรูปแบบ = ไม่ใช้ผลทั้งชุด · AI หลักไม่ว่าง = BATCHOFF ให้อ่านทีละรูป ----
{
  const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; const seen = [];
  const R = t => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }) }), N = { getResponseCode: () => 404, getContentText: () => '{}' };
  let out = '';
  T.G._net = (u, o) => { if (!/generativelanguage/.test(u)) return N; const b = JSON.parse(o.payload); seen.push({ m: u.split('/models/')[1].split(':')[0], b }); return R(out); };
  out = JSON.stringify({ photos: [{ no: 2, meter: '22222222', sure: true, part: '22222222', name: 'บี' }, { no: 1, meter: '11111111', sure: true, part: '1111?111' }, { no: 3, meter: '4400123', note: 'เบลอ' }] });
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64s: ['data:image/jpeg;base64,AAAA', 'BBBB', 'CCCC'] } });
  const p0 = seen[0].b.contents[0].parts;
  ok(a.ok && a.data.items.length === 3 && a.data.items[0].meter === '11111111' && a.data.items[0].sure === false && a.data.items[1].meter === '22222222' && a.data.items[1].sure === true && a.data.items[1].name === 'บี'
    && a.data.items[2].meter === '' && a.data.items[2].note === 'เบลอ' && a.data.model === 'gemini-3.5-flash-lite', 'หลายรูป: เรียงผลตามเลขรูป · ? = ไม่มั่นใจ · ไม่ใช่ 8 หลัก = ว่าง: ' + JSON.stringify(a.data));
  ok(seen.length === 1 && p0.filter(x => x.inline_data).length === 3 && p0[0].text === 'รูปที่ 1:' && p0[1].inline_data.data === 'AAAA' && /ห้ามเอาเลข/.test(p0[p0.length - 1].text) && /ครบ 3 รายการ/.test(p0[p0.length - 1].text), 'ส่ง 3 รูปในครั้งเดียว มีป้ายเลขรูป + สั่งห้ามสลับ');
  seen.length = 0; out = JSON.stringify({ photos: [{ no: 1, digits: [1, 1, 1, 1, 1, 1, 1, 1], meter: '11111111', sure: true }, { no: 2, meter: '22222222', sure: false }] });
  const v = post(T.G, { key: K, fn: 'readPhoto', args: { b64s: ['AAAA', 'BBBB'], verify: 1, avoid: 'gemini-3.5-flash-lite' } }).data;
  ok(v.items.length === 2 && v.items[0].sure === true && v.items[1].sure === false && seen[0].m === 'gemini-3.1-flash-lite' && seen[0].b.generationConfig.thinkingConfig.thinkingLevel === 'low', 'อ่านซ้ำหลายรูป: AI คนละรุ่น + คิดก่อนตอบ: ' + JSON.stringify(v));
  for (const bad of [{ photos: [{ no: 1, meter: '11111111' }] }, { photos: [{ no: 1 }, { no: 1 }] }, { photos: [{ no: 1 }, { no: 3 }] }, { meter: '11111111' }]) {
    out = JSON.stringify(bad); const r = post(T.G, { key: K, fn: 'readPhoto', args: { b64s: ['AAAA', 'BBBB'] } });
    ok(r.ok && r.data.items.length === 0, 'ตอบไม่ครบ/เลขรูปซ้ำ/ผิด = ไม่ใช้ผลทั้งชุด: ' + JSON.stringify(bad));
  }
  ok(!post(T.G, { key: K, fn: 'readPhoto', args: { b64s: ['A', 'B', 'C', 'D', 'E'] } }).ok && !post(T.G, { key: K, fn: 'readPhoto', args: { b64s: ['A', ''] } }).ok, 'เกิน 4 รูป / รูปว่าง = ไม่รับ');
  T.G._net = (u) => /generativelanguage/.test(u) ? { getResponseCode: () => 429, getContentText: () => '{"error":{"message":"PerDay"}}' } : N;
  const q = post(T.G, { key: K, fn: 'readPhoto', args: { b64s: ['AAAA', 'BBBB'] } });
  ok(!q.ok && /^BATCHOFF/.test(q.error), 'AI หลักหมด = BATCHOFF ให้หน้าแอปอ่านทีละรูป (ตัวสำรองรับทีละรูป): ' + q.error);
  ok(T.G.VER >= 29, 'VER 29+');
}
{ const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g';
  T.G._net = (u, o) => /generativelanguage/.test(u) ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: /digits/.test(o.payload) ? '{"digits":["4","4","0","0","6","4","6","7"],"meter":"44006467","sure":true}' : '{"meter":"44006467","sure":true,"part":"44006467","more":["440012345678"]}' }] } }] }) } : { getResponseCode: () => 404, getContentText: () => '{}' };
  const a = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA' } }).data, v = post(T.G, { key: K, fn: 'readPhoto', args: { b64: 'AAAA', verify: 1 } }).data;
  ok(a.meter === '44006467' && a.sure && !a.more.length && v.meter === '44006467' && v.sure && T.G.VER === 30, 'เลขเครื่องวัดขึ้นต้น 4400 (8 หลัก) อ่านได้ · ใบสั่งงาน 12 หลักไม่รับ · VER 30: ' + JSON.stringify([a, v]));
}

{ const T = world(), K = T.G.setup(); T.props.GEMINI_KEY = 'g'; const i1 = post(T.G, { key: K, fn: 'info' }).data; T.props.CENTRAL_NAME = 'บอส'; const i2 = post(T.G, { key: K, fn: 'info' }).data;
  ok(i1.central === 'แจ็ค' && i2.central === 'บอส', 'ชื่อเจ้าของรหัสกลาง: ' + [i1.central, i2.central]); }
console.log((fail ? '❌' : '✅') + ' server: ผ่าน ' + pass + ' · ไม่ผ่าน ' + fail);
process.exit(fail ? 1 : 0);
