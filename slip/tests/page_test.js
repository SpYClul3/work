// ทดสอบหน้าเว็บแอปตรวจรูปใบปลดสาย ในเบราว์เซอร์ (เซิร์ฟเวอร์จำลอง ไม่ต่อ Google จริง)
// ใช้: node slip/tests/page_test.js
const path = require('path');
const { chromium } = require('playwright');
const URL0 = 'file://' + path.join(__dirname, '..', 'index.html');
const API = 'https://script.google.com/macros/s/TEST/exec';
let pass = 0, fail = 0;
const jpgW = b64 => { const u = Buffer.from(String(b64).split(',')[1] || '', 'base64'); for (let i = 0; i < u.length - 9; i++) if (u[i] === 0xFF && (u[i + 1] === 0xC0 || u[i + 1] === 0xC2)) return u.readUInt16BE(i + 7); return 0; };
const DLG = [], MIN = { n: 0 }, VER = [], POOL = [], BAT = [];
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('❌ ' + m); } };

(async () => {
  const br = await chromium.launch();
  const pg = await br.newPage();
  const errs = [], calls = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('dialog', d => d.type() === 'prompt' ? d.accept(DLG.shift() || '') : d.accept());
  const rows = [['L1', '11/12/2026, 10:00:00', '2026-12-11', 'ปลด1', '500', 'บาส', '55190084', '', 'อ่านแล้ว', 'F1', 'LINE', ''],
    ['L2', '11/12/2026, 10:01:00', '2026-12-11', 'ปลด1', '500', 'บาส', '', '', 'อ่านไม่ได้', 'F2', 'LINE', 'รูปเบลอ']];
  await pg.route(API, async rt => {
    const b0 = JSON.parse(rt.request().postData()); calls.push(b0);
    const hd = b => { let res;
    if (b.key !== '123456' && !(b.key === '24682468' && b.fn !== 'setKey')) res = { ok: false, badKey: true, needKey: !b.key, error: 'กรุณาใส่รหัสทีม' };
    else if (b.fn === 'info') res = { ok: true, data: { ver: 1, workers: ['บาส', 'เดียร์', 'แจ็ค'], trips: ['500'], ai: true, line: true } };
    else if (b.fn === 'check') res = { ok: true, data: { wait: 0, bad: 1, list: b.args.list.map(m => m === '55190084' ? { m, hit: [rows[0]] } : m === '55190048' ? { m, hit: [], near: [rows[0]] } : { m, hit: [], near: [] }) } };
    else if (b.fn === 'list') res = { ok: true, data: { rows, wait: 0, bad: 1 } };
    else if (b.fn === 'add') res = { ok: true, data: b.args.meta.key === 'dupkey' ? { dup: true } : { id: 'U' + b.args.meta.key } };
    else if (b.fn === 'readPhoto' && b.args.verify) { const w = jpgW(b.args.b64); VER.push(b.args.avoid); res = { ok: true, data: w === 29 ? { meter: '55190064', sure: true, model: 'gemini-2.5-flash-lite' } : w === 30 ? { meter: '55190030', sure: false } : { meter: ({ 20: '55190084', 22: '55190084', 23: '42060452', 24: '97143939', 27: '31415926', 29: '', 30: '55190030', 32: '55190032' })[w] || '', sure: true, model: 'gemini-2.5-flash-lite' } }; }
    else if (b.fn === 'readPhoto') { const w = jpgW(b.args.b64); if (w === 29 || w === 30) res = { ok: true, data: { meter: w === 29 ? '55190084' : '55190030', sure: true, model: 'gemini-3.5-flash-lite' } }; else res = w === 25 ? { ok: false, error: 'AI ใช้ครบโควตาฟรีวันนี้แล้ว (เริ่มนับใหม่ประมาณ 14:00-15:00 น.) ระบบจะลองใหม่เอง' } : w === 28 ? { ok: true, data: b.args.deep ? { meter: '', pick: /12345678/.test((b.args.cands || []).join()) ? '12345678' : '', why: 'ชื่อตรง', part: '1234??78' } : { meter: '', note: 'นิ้วบัง', part: '1234?6?8', name: 'นายสมชาย ใจดี', addr: '12/3 ซ.สุขุมวิท 5' } } : (w === 27 && !MIN.n++) ? { ok: false, error: 'AI ไม่ว่าง (โควตาฟรีจำกัดต่อนาที) รอ 1 นาทีแล้วอ่านต่อ' } : { ok: true, data: { sure: true, model: 'gemini-3.5-flash-lite', meter: ({ 20: '55190084', 22: '55190084', 23: '42060452', 24: '97143939', 27: '31415926', 32: '55190032' })[w] || '', note: w === 21 ? 'รูปเบลอ' : '', more: w === 21 ? ['55190099'] : [], stamp: w === 32 ? '2026-12-01' : '', kn: w === 32 ? 'เดียร์' : undefined } }; }
    else if (b.fn === 'setKey') res = b.args.key === '24682468' ? { ok: true, data: { ok: true } } : { ok: false, error: 'x' };
    else if (b.fn === 'set') res = { ok: true, data: rows[0] };
    else if (/^pool/.test(b.fn)) { const L = () => ({ list: POOL.map(e => ({ n: e.n, tail: e.k.slice(-4), out: '' })), central: true });
      if (b.fn === 'poolAdd' && b.args.consent !== true) res = { ok: false, error: 'ต้องติ๊กยืนยัน' };
      else { if (b.fn === 'poolAdd') { const i = POOL.findIndex(e => e.n === b.args.n); if (i >= 0) POOL.splice(i, 1); POOL.push({ n: b.args.n, k: b.args.gkey }); }
        if (b.fn === 'poolDel') { const i = POOL.findIndex(e => e.n === b.args.n); if (i >= 0) POOL.splice(i, 1); }
        res = { ok: true, data: L() }; } }
    else res = { ok: false, error: 'ไม่รู้จักคำสั่ง' };
    return res; };
    let res;
    if (b0.fn === 'readPhoto' && Array.isArray(b0.args.b64s)) { BAT.push(b0);
      if (BAT.off) res = { ok: false, error: 'BATCHOFF: AI หลักไม่ว่าง' };
      else { const rs = b0.args.b64s.map(x => hd(Object.assign({}, b0, { args: Object.assign({}, b0.args, { b64: x, b64s: undefined }) }))), bad = rs.find(r => !r.ok);
        res = bad || { ok: true, data: { items: BAT.junk ? [] : rs.map(r => Object.assign({}, r.data, { kn: undefined })), model: b0.args.verify ? 'gemini-3.1-flash-lite' : 'gemini-3.5-flash-lite' } }; } }
    else res = hd(b0);
    await rt.fulfill({ contentType: 'application/json', body: JSON.stringify(res) });
  });
  await pg.goto(URL0);
  await pg.evaluate(() => localStorage.setItem('sp_nobatch', '1'));   // ทดสอบแบบทีละรูปก่อน · แบบหลายรูปทดสอบท้ายไฟล์
  await pg.waitForTimeout(500);
  ok(await pg.isVisible('#setM.show'), 'ครั้งแรกเปิดหน้าตั้งค่า');
  await pg.fill('#meIn', 'หัวหน้า'); await pg.fill('#keyIn', '123456'); await pg.fill('#apiIn', 'https://example.com/x');
  await pg.click('#saveB');
  ok(/ลิงก์ต้องขึ้นต้น/.test(await pg.textContent('#setMsg')), 'ลิงก์ผิดไม่รับ');
  await pg.fill('#apiIn', API); await pg.click('#saveB');
  await pg.waitForTimeout(300);
  ok(!(await pg.isVisible('#setM.show')) && (await pg.textContent('#meChip')) === 'หัวหน้า', 'บันทึกตั้งค่า');
  ok(calls.some(c => c.fn === 'info' && c.who === 'หัวหน้า'), 'โหลด info');

  await pg.click('text=🔎 ตรวจใบปลด 2');
  await pg.fill('#inT', '55190084\n๕๕๑๙๐๐๔๘ 440012345678\n55190099\n55190084');
  ok(/พบเลขเครื่องวัด 3 เลข/.test(await pg.textContent('#cntT')), 'นับเลข (เลขไทย · ตัด 4400 · ตัดซ้ำ)');
  ok(/ยังไม่ได้เปิดโฟลเดอร์/.test(await pg.textContent('#body')), 'ยังไม่เปิดโฟลเดอร์ = เตือน');
  ok(/รูปปลด 1 กับรูปเตือนนับเหมือนกัน/.test(await pg.textContent('#body')), 'หน้าตรวจบอกว่ารูปเตือนนับเหมือนรูปปลด 1');
  // Excel (.xlsx) จริง สร้างด้วยโค้ด
  const n = await pg.evaluate(async () => {
    const enc = new TextEncoder();
    const ssx = '<sst><si><t>ลำดับ</t></si><si><t>เครื่องวัดเลขที่</t></si><si><t>เครื่องวัดใกล้เคียง</t></si></sst>';
    const sh = '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>'
      + '<row r="2"><c r="A2"><v>1</v></c><c r="B2"><v>55190084</v></c><c r="C2"><v>99999999</v></c></row><row r="3"><c r="A3"><v>2</v></c><c r="B3" t="inlineStr"><is><t>42060452</t></is></c></row></sheetData></worksheet>';
    const fs = [['xl/sharedStrings.xml', enc.encode(ssx)], ['xl/worksheets/sheet1.xml', enc.encode(sh)]];
    const parts = [], cen = []; let off = 0;
    const u16 = n => [n & 255, n >> 8 & 255], u32 = n => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24 & 255];
    for (const [nm, d] of fs) { const nb = enc.encode(nm);
      const lh = [...u32(0x04034b50), ...u16(20), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(d.length), ...u32(d.length), ...u16(nb.length), 0, 0];
      parts.push(new Uint8Array(lh), nb, d);
      cen.push([...u32(0x02014b50), ...u16(20), ...u16(20), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(d.length), ...u32(d.length), ...u16(nb.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...u32(off), ...nb]);
      off += lh.length + nb.length + d.length; }
    const cd = cen.flat(), end = [...u32(0x06054b50), 0, 0, 0, 0, ...u16(fs.length), ...u16(fs.length), ...u32(cd.length), ...u32(off), 0, 0];
    const blob = new Blob([...parts, new Uint8Array(cd), new Uint8Array(end)]);
    return (await oneFile(new File([blob], 'ปลด2.xlsx'))).join(',');
  });
  ok(n === '55190084,42060452', 'อ่าน .xlsx คอลัมน์เครื่องวัดเลขที่: ' + n);
  const csv = await pg.evaluate(async () => (await oneFile(new File(['a,b\n1,55190084\n2,47001234'], 'x.csv', { type: 'text/csv' }))).join(','));
  ok(csv === '55190084,47001234', 'อ่าน CSV: ' + csv);

  // ---- เดาชื่อโฟลเดอร์ ----
  const g = await pg.evaluate(() => {
    const ws = ['บาส', 'เดียร์', 'แจ็ค'];
    return [guess(['ใบปลด', 'บาส', 'ปลด1 ทริป 500'], ws), guess(['ปลด1 ทริป 42 แจ็ค'], ws), guess(['งานเตือน', '300', 'เดียร์'], ws),
      guess(['11-12-69 ปลด1 ทริป ๓๗ สมชาย'], ws), guess(['รูป', 'ต้น', 'ทริป500'], ws),
      guess(['งานปลด ธ.ค.69', '900', 'ก๊อต'], ws), guess(['900 ก๊อต ธ.ค.69'], ws), guess(['บาส ต่อกลับ ทริป 500'], ws), guess(['งานปลด มกราคม 2570', 'ก๊อต'], ws), guess(['เตือน 300 เดียร์'], ws)];
  });
  ok(g[0].type === 'ปลด1' && g[0].trip === '500' && g[0].who === 'บาส', 'โฟลเดอร์ ใบปลด/บาส/ปลด1 ทริป 500: ' + JSON.stringify(g[0]));
  ok(g[1].trip === '42' && g[1].who === 'แจ็ค', 'ปลด1 ทริป 42 แจ็ค');
  ok(g[2].type === 'ปลด1' && g[2].trip === '300' && g[2].who === 'เดียร์' && g[9].type === 'ปลด1' && g[9].trip === '300' && g[9].who === 'เดียร์', 'โฟลเดอร์เตือน = ปลด1 (นับเหมือนกัน): ' + JSON.stringify([g[2], g[9]]));
  ok(!('day' in g[3]) && g[3].trip === '37' && g[3].who === 'สมชาย', 'ไม่ใช้วันที่ในชื่อโฟลเดอร์ + ชื่อที่ไม่อยู่ในรายชื่อ: ' + JSON.stringify(g[3]));
  ok(g[4].trip === '500' && g[4].who === 'ต้น', 'รูป/ต้น/ทริป500: ' + JSON.stringify(g[4]));
  ok(g[5].trip === '900' && g[5].who === 'ก๊อต' && g[5].type === 'ปลด1' && g[6].trip === '900' && g[6].who === 'ก๊อต', 'ชื่อเดือน "ธ.ค.69" ในชื่อโฟลเดอร์ไม่ปนกับทริป/ชื่อ: ' + JSON.stringify([g[5], g[6]]));
  ok(g[7].type === 'ต่อกลับ' && g[7].trip === '500' && g[7].who === 'บาส' && g[8].trip === '' && g[8].who === 'ก๊อต', 'โฟลเดอร์ต่อกลับ · "มกราคม 2570" ไม่ใช่เลขทริป: ' + JSON.stringify([g[7], g[8]]));

  ok(JSON.stringify(await pg.evaluate(() => [albumOf('LINE_ALBUM_ปลด1 ทริป 42 แจ็ค_261211_3.jpg'), albumOf('IMG_1.jpg')])) === JSON.stringify([{ album: 'ปลด1 ทริป 42 แจ็ค' }, null]), 'อ่านชื่ออัลบั้ม LINE');
  const at = await pg.evaluate(() => ['ต1 ปจ 171269', 'เตือน 17-12-2569 บาส', '7 12 69 ก๊อต', 'งาน 17122569', '171226 เดียร์', '691217', 'ทริป 500 55190084', 'ปลด1 ทริป 42 แจ็ค', '321269', 'ปลด1 2 12'].map(albTxt).join(' | '));
  ok(at === 'ต1 ปจ 17 ธ.ค. 69 | เตือน 17 ธ.ค. 69 บาส | 7 ธ.ค. 69 ก๊อต | งาน 17 ธ.ค. 69 | 17 ธ.ค. 69 เดียร์ | 17 ธ.ค. 69 | ทริป 500 55190084 | ปลด1 ทริป 42 แจ็ค | 321269 | ปลด1 2 12', 'วันที่ในชื่ออัลบั้มแสดงเป็นวันที่ (เลขเครื่องวัด/ทริป/เลขที่ไม่ใช่วันที่ไม่แปลง): ' + at);
  ok(await pg.evaluate(() => [locTxt([], 'ต1 ปจ 171269'), locTxt(['500', 'บาส'], 'ต1 ปจ 171269', ' / '), locTxt([], ''), locTxt(['900', 'ก๊อต'], '')].join(' | ')) === 'อัลบั้ม ต1 ปจ 17 ธ.ค. 69 | 500 / บาส · อัลบั้ม ต1 ปจ 17 ธ.ค. 69 | (โฟลเดอร์หลัก) | 900/ก๊อต', 'ชื่อโฟลเดอร์/อัลบั้มที่แสดง (อัลบั้มในโฟลเดอร์หลักไม่มี · นำหน้า)');
  ok(JSON.stringify(await pg.evaluate(() => doneOf('55190084 12-12-2569 ปลด1 ทริป 500 บาส (2).jpg'))) === JSON.stringify({ meter: '55190084', st: 'ok', unsure: 0, guess: '', type: 'ปลด1', trip: '500', who: 'บาส', old: 1 }), 'ชื่อไฟล์แบบเก่า (มีวันที่/ทริป/ชื่อ) ยังอ่านได้');
  const dn = await pg.evaluate(() => ['55190084.jpg', '01234567 (2).JPG', 'ไม่มั่นใจ 55190084 (2).jpg', 'ไม่มั่นใจ.jpg', 'อ่านไม่ออก (3).jpg', '5519008.jpg', 'IMG_1234.jpg', '42060452 12-12-2569 งานเตือน ทริป 300 เดียร์.jpg']
    .map(n => { const d = doneOf(n); return d ? [d.meter, d.st, d.unsure, d.guess, d.type, d.old].join('|') : '-'; }).join(' ; ') + ' / ' + [nameFor('55190084', '.jpg'), nameFor('', '.jpg'), nameFor('', '.jpg', '55190084'), nameFor('', '.png', '')].join(' ; '));
  ok(dn === '55190084|ok|0||ปลด1|0 ; 01234567|ok|0||ปลด1|0 ; |bad|1|55190084|ปลด1|0 ; |bad|1||ปลด1|0 ; |bad|0||ปลด1|0 ; - ; - ; 42060452|ok|0||ปลด1|1 / 55190084.jpg ; อ่านไม่ออก.jpg ; ไม่มั่นใจ 55190084.jpg ; ไม่มั่นใจ.png', 'ชื่อไฟล์แบบใหม่ = เลขเครื่องวัดอย่างเดียว · ชื่อเก่างานเตือน = ปลด1: ' + dn);
  const d9 = await pg.evaluate(() => doneOf('551900841 12-12-2569 ปลด1 ทริป 500 บาส.jpg'));
  ok(d9 && d9.st === 'bad' && d9.unsure === 1 && d9.guess === '551900841' && !d9.meter, 'ชื่อไฟล์เก่าที่เลขไม่ใช่ 8 หลัก = ไม่มั่นใจ ให้ตรวจ');
  ok(JSON.stringify(await pg.evaluate(() => nums('5519008 551900841 55190084 4400123456'))) === '["55190084"]', 'รับเฉพาะเลข 8 หลัก');
  const lb = await pg.evaluate(() => { LENBAD = []; const r = fromTable([['เครื่องวัดเลขที่', 'ชื่อ'], ['55190084', 'ก'], ['5519008', 'ข'], ['551900841', 'ค']]); return { r, b: LENBAD.slice() }; });
  ok(JSON.stringify(lb.r) === '["55190084"]' && lb.b.length === 2, 'ไฟล์: เลขที่ไม่ใช่ 8 หลัก ไม่นำมาใช้ แต่แจ้งเตือน ' + JSON.stringify(lb));
  const du = await pg.evaluate(() => doneOf('ไม่มั่นใจ 55190084 12-12-2569 ปลด1 ทริป 500 บาส.jpg'));
  ok(du.st === 'bad' && du.unsure === 1 && du.guess === '55190084' && du.meter === '' && du.trip === '500', 'อ่านชื่อไฟล์ "ไม่มั่นใจ" (ไม่นับว่ามีรูป): ' + JSON.stringify(du));

  // ---- จัดรูปในโฟลเดอร์คอม (โฟลเดอร์จำลอง) ----
  await pg.evaluate(async () => {
    const jpg = async w => { const c = document.createElement('canvas'); c.width = w; c.height = 30; c.getContext('2d').fillRect(0, 0, 9, 9); return await new Promise(r => c.toBlob(r, 'image/jpeg')); };
    const mkDir = (name) => { const d = { kind: 'directory', name, kids: new Map() };
      d.entries = async function* () { for (const [n, h] of Array.from(d.kids)) yield [n, h]; };
      d.getFileHandle = async (n, o) => { const h = d.kids.get(n); if (h && h.kind === 'file') return h; if (o && o.create) return mkFile(d, n, new Blob([]), Date.now()); throw new DOMException('no', 'NotFoundError'); };
      d.removeEntry = async n => { if (!d.kids.delete(n)) throw new DOMException('no', 'NotFoundError'); };
      d.queryPermission = async () => 'granted'; d.requestPermission = async () => 'granted';
      d.sub = n => { const x = mkDir(n); d.kids.set(n, x); return x; }; return d; };
    const mkFile = (dir, name, blob, lm) => { const f = { kind: 'file', name, blob, lm };
      f.getFile = async () => new File([f.blob], f.name, { lastModified: f.lm, type: 'image/jpeg' });
      f.move = async nn => { if (dir.kids.has(nn)) throw new Error('มีชื่อนี้แล้ว'); dir.kids.delete(f.name); f.name = nn; dir.kids.set(nn, f); };
      f.createWritable = async o => { let parts = o && o.keepExistingData ? [await f.blob.text()] : [], pos = 0; return { seek: async p => { pos = p; }, write: async t => { parts.push(typeof t === 'string' ? t : await t.text()); }, close: async () => { f.blob = new Blob(parts); } }; };
      dir.kids.set(name, f); return f; };
    window.__mk = { mkDir, mkFile, jpg }; window.__mkSrc = 1;
    const T = Date.UTC(2026, 11, 10, 5);
    const root = mkDir('ใบปลด'), d1 = root.sub('12-12-2569').sub('บาส ปลด1 ทริป 500'), d2 = root.sub('งานเตือน ทริป 300 เดียร์'), d3 = root.sub('ต่อกลับ ทริป 300 เดียร์');
    mkFile(d1, 'a.jpg', await jpg(20), T); mkFile(d1, 'b.jpg', await jpg(21), T); mkFile(d1, 'c.JPG', await jpg(22), T);
    mkFile(d2, 'w.jpg', await jpg(23), T); mkFile(d3, '42060460.jpg', await jpg(23), T);
    mkFile(root, 'LINE_ALBUM_ปลด1 ทริป 42 แจ็ค_261211_1.jpg', await jpg(24), T);
    mkFile(root, '55190048 11-12-2569 ปลด1 ทริป 37 บาส.jpg', await jpg(26), T);
    mkFile(root, 'notes.txt', new Blob(['x']), T);
    window.__root = root; window.__d1 = d1; window.__mk = mkFile; window.__jpg = jpg;
    window.showDirectoryPicker = async () => root;
  });
  await pg.click('text=📁 จัดรูปในคอม');
  await pg.click('text=📁 เลือกโฟลเดอร์ใบปลด');
  await pg.waitForSelector('#goB');
  ok((await pg.$$eval('.sl2 b', e => e.map(x => x.textContent))).join(',') === '5,2,0,0', 'นับรูป: ยังไม่อ่าน 5 · ได้เลขแล้ว 2 (ชื่อเก่า 1 + ต่อกลับ 1) · ไม่มั่นใจ 0 · อ่านไม่ออก 0');
  const G = await pg.evaluate(() => PC.groups.map(g => [g.key, g.type, g.trip, g.who, g.files.length].join('|')));
  ok(G.indexOf('12-12-2569/บาส ปลด1 ทริป 500|ปลด1|500|บาส|3') >= 0, 'กลุ่มโฟลเดอร์ ทริป+คน (ไม่สนใจวันที่): ' + G.join(' ; '));
  ok(G.indexOf('งานเตือน ทริป 300 เดียร์|ปลด1|300|เดียร์|1') >= 0 && G.indexOf('ต่อกลับ ทริป 300 เดียร์|ต่อกลับ|300|เดียร์|1') >= 0, 'โฟลเดอร์เตือน = ปลด1 · โฟลเดอร์ต่อกลับแยกไว้: ' + G.join(' ; '));
  ok(G.indexOf(' · อัลบั้ม ปลด1 ทริป 42 แจ็ค|ปลด1|42|แจ็ค|1') >= 0 && G.indexOf('|ปลด1|37|บาส|1') >= 0, 'แยกตามอัลบั้ม LINE · ชื่อไฟล์แบบเก่าในโฟลเดอร์หลัก = ทริป/คนจากชื่อไฟล์');
  ok(await pg.evaluate(() => { const t = document.getElementById('grps').textContent; return /📁 อัลบั้ม ปลด1 ทริป 42 แจ็ค/.test(t) && !/📁\s*·/.test(t); }), 'ตารางโฟลเดอร์: อัลบั้มในโฟลเดอร์หลักขึ้น "📁 อัลบั้ม …" (ไม่มี · นำหน้า)');
  const ad = await pg.evaluate(() => { const keep = PC.groups, ks = S.open; const f = { st: 'ok', meter: '11223344', type: 'ปลด1', trip: '', who: '', dirs: [], name: '11223344.jpg', album: 'ต1 ปจ 171269' };
    PC.groups = [{ key: ' · อัลบั้ม ต1 ปจ 171269', dirs: [], album: 'ต1 ปจ 171269', type: 'ปลด1', trip: '', who: '', files: [f] }]; grpDraw(); const t = document.getElementById('grps').textContent;
    PC.groups = keep; S.open = ks; grpDraw(); return t; });
  ok(/📁 อัลบั้ม ต1 ปจ 17 ธ\.ค\. 69/.test(ad) && !/171269/.test(ad), 'อัลบั้ม "ต1 ปจ 171269" ขึ้นเป็น "ต1 ปจ 17 ธ.ค. 69": ' + ad.slice(0, 160));
  ok(/อ่านเลข 5 รูป/.test(await pg.textContent('#goB')) && (await pg.$$('.stp')).length === 3 && await pg.evaluate(() => PC.groups.every(g => !('day' in g)) && PC.files.every(f => !('day' in f))), 'หน้าจอ 3 ขั้นตอน + ปุ่มอ่าน 5 รูป (ไม่มีวันที่)');
  await pg.click('#goB');
  await pg.waitForFunction(() => !S.busy && /อ่านสองชั้นตรงกัน/.test(S.goMsg || ''), null, { timeout: 20000 });
  const names = await pg.evaluate(() => { const o = []; const w = (d, p) => d.kids.forEach((h, n) => h.kind === 'file' ? o.push(p + n) : w(h, p + n + '/')); w(window.__root, ''); return o.sort(); });
  const want = ['12-12-2569/บาส ปลด1 ทริป 500/55190084 (2).jpg', '12-12-2569/บาส ปลด1 ทริป 500/55190084.jpg',
    '12-12-2569/บาส ปลด1 ทริป 500/อ่านไม่ออก.jpg', '55190048 11-12-2569 ปลด1 ทริป 37 บาส.jpg', '97143939.jpg',
    '_ข้อมูลรูป (แอปตรวจใบปลด).json', '_ชื่อเดิม (แอปตรวจใบปลด).txt', 'notes.txt', 'งานเตือน ทริป 300 เดียร์/42060452.jpg', 'ต่อกลับ ทริป 300 เดียร์/42060460.jpg'].sort();
  ok(JSON.stringify(names) === JSON.stringify(want), 'เปลี่ยนชื่อไฟล์เป็นเลขเครื่องวัดอย่างเดียว (ชื่อเก่าไม่แตะ): ' + names.join(' ; '));
  ok(await pg.evaluate(async () => (JSON.parse(await window.__root.kids.get('_ข้อมูลรูป (แอปตรวจใบปลด).json').blob.text())['97143939.jpg'] || {}).al === 'ปลด1 ทริป 42 แจ็ค'), 'รูปจากอัลบั้ม LINE: จดชื่ออัลบั้มไว้ (ชื่อไฟล์ใหม่มีแค่เลข)');
  ok(calls.filter(c => c.fn === 'readPhoto' && !c.args.verify).length === 5, 'อ่าน AI เฉพาะรูปที่ยังไม่ตั้งชื่อ (5)');
  ok(calls.filter(c => c.fn === 'readPhoto' && c.args.verify).length >= 3 && VER.every(a => a === 'gemini-3.5-flash-lite'), 'อ่านได้เลข = อ่านซ้ำชั้นที่ 2 ด้วย AI อีกรุ่น (บอกรุ่นแรกให้เลี่ยง)');
  const logT = await pg.evaluate(async () => await window.__root.kids.get('_ชื่อเดิม (แอปตรวจใบปลด).txt').blob.text());
  ok(/^เวลา\tโฟลเดอร์\tชื่อเดิม\tชื่อใหม่\n/.test(logT) && logT.trim().split('\n').length === 6 && /\tc\.JPG\t/.test(logT), 'จดชื่อเดิมไว้');
  ok(/⚠️ อ่านไม่ออก 1 รูป/.test(await pg.textContent('#body')) && (await pg.$$('.slr.bad')).length === 1, 'สรุป + เปิดรายการรูปที่อ่านไม่ออกให้เอง');
  // ---- หน้าพิมพ์เลขจากรูป ----
  await pg.click('#rvB');
  await pg.waitForSelector('#rv.show');
  ok(/1 \/ 1/.test(await pg.textContent('#rvT')) && /รูปเบลอ/.test(await pg.textContent('#rvNt')), 'เปิดหน้าพิมพ์เลข: รูปที่อ่านไม่ออก + เหตุผล');
  await pg.waitForFunction(() => document.getElementById('rvImg').complete && document.getElementById('rvImg').naturalWidth > 0);
  ok(await pg.evaluate(() => document.activeElement.id === 'rvIn'), 'เคอร์เซอร์อยู่ในช่องพิมพ์เลขเลย');
  ok(/55190099/.test(await pg.textContent('#rvCh')), 'แนะนำเลขอื่นที่ AI เห็นในรูป');
  await pg.keyboard.type('1234');
  ok(/4 หลัก — ต้อง 8 หลัก/.test(await pg.textContent('#rvC')), 'บอกจำนวนหลัก');
  await pg.keyboard.press('Enter');
  ok(await pg.isVisible('#rv.show') && await pg.evaluate(() => window.__d1.kids.has('อ่านไม่ออก.jpg')), 'เลขไม่ครบ = ไม่บันทึก');
  await pg.keyboard.press('r');
  ok(/rotate\(90deg\)/.test(await pg.getAttribute('#rvImg', 'style')) && (await pg.inputValue('#rvIn')) === '1234', 'กด R = หมุนรูป (ไม่พิมพ์ลงช่อง)');
  await pg.fill('#rvIn', '');
  await pg.click('#rvCh button');
  ok((await pg.inputValue('#rvIn')) === '55190099', 'กดเลขแนะนำ = เติมเลข');
  await pg.fill('#rvIn', '');
  await pg.keyboard.press('Tab');
  ok((await pg.inputValue('#rvIn')) === '55190099' && await pg.evaluate(() => document.activeElement.id === 'rvIn'), 'Tab = ใช้เลขแนะนำ');
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => window.__d1.kids.has('55190099.jpg') && !document.querySelector('#rv.show'));
  ok(!(await pg.evaluate(() => window.__d1.kids.has('อ่านไม่ออก.jpg'))), 'Enter = เปลี่ยนชื่อไฟล์ แล้วปิดเมื่อครบ');
  // ตรวจทีละรูปทั้งโฟลเดอร์: Enter ผ่านรูปที่ถูก · แก้รูปที่ผิด
  await pg.click('tr:has-text("บาส ปลด1 ทริป 500") >> text=👁️ ตรวจทีละรูป');
  await pg.waitForSelector('#rv.show');
  ok(/1 \/ 3/.test(await pg.textContent('#rvT')), 'ตรวจทั้งโฟลเดอร์ 3 รูป');
  const nm0 = await pg.evaluate(() => [...window.__d1.kids.keys()].sort().join('|'));
  await pg.keyboard.press('Enter');
  ok(/2 \/ 3/.test(await pg.textContent('#rvT')) && nm0 === await pg.evaluate(() => [...window.__d1.kids.keys()].sort().join('|')), 'Enter รูปที่ถูกแล้ว = ไปต่อ ไม่เปลี่ยนชื่อ');
  await pg.fill('#rvIn', '55190071');
  ok(/มีรูปเลขนี้แล้ว/.test(await pg.textContent('#rvC')) === false, 'เลขใหม่ไม่เตือนซ้ำ');
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => /3 \/ 3/.test(document.getElementById('rvT').textContent));
  ok(await pg.evaluate(() => [...window.__d1.kids.keys()].some(k => /^55190071\.jpg$/.test(k))), 'แก้เลขรูปที่ AI อ่านผิด');
  await pg.keyboard.press('PageUp');
  ok(/2 \/ 3/.test(await pg.textContent('#rvT')), 'PageUp = ย้อนรูป');
  await pg.keyboard.press('Escape');
  ok(!(await pg.isVisible('#rv.show')), 'Esc = ปิด');
  // AI ติดจำกัดต่อนาที → รอแล้วอ่านต่อเอง
  await pg.evaluate(async () => { S.waitScale = 0.01; window.__mk(window.__d1, 'm.jpg', await window.__jpg(27), Date.now()); });
  await pg.click('text=🔄 อ่านโฟลเดอร์ใหม่');
  await pg.waitForSelector('#goB');
  ok(await pg.evaluate(() => PC.groups.some(g => g.key === ' · อัลบั้ม ปลด1 ทริป 42 แจ็ค' && g.who === 'แจ็ค' && g.files.some(f => f.meter === '97143939'))), 'อ่านโฟลเดอร์ใหม่: รูปอัลบั้ม LINE ที่เปลี่ยนชื่อแล้วยังอยู่กลุ่มเดิม');
  await pg.click('#goB');
  await pg.waitForFunction(() => window.__d1.kids.has('31415926.jpg') && !S.busy, null, { timeout: 15000 });
  ok(MIN.n === 2 && /มั่นใจ\) 1 รูป/.test(await pg.textContent('#body')), 'จำกัดต่อนาที = รอแล้วอ่านต่อเอง');
  // ⏹ หยุด: AI ตอบช้า (ค้างนาน) → กดหยุดแล้วต้องหยุดทันที ไม่รอ · รูปไม่ถูกเปลี่ยนชื่อ · กดอ่านใหม่ได้
  await pg.evaluate(async () => { window.__c0 = call; call = (fn, a) => fn === 'readPhoto' ? new Promise(() => {}) : window.__c0(fn, a); window.__mk(window.__d1, 'slow.jpg', await window.__jpg(20), Date.now()); });
  await pg.click('text=🔄 อ่านโฟลเดอร์ใหม่');
  await pg.waitForSelector('#goB:not([disabled])');
  await pg.click('#goB');
  await pg.waitForSelector('text=⏹ หยุด');
  await pg.waitForTimeout(300);
  const t0 = Date.now(); await pg.click('text=⏹ หยุด');
  const stp1 = await pg.evaluate(() => ({ busy: S.busy, lbl: [...document.querySelectorAll('button')].some(b => b.disabled && /กำลังหยุด/.test(b.textContent)) }));
  await pg.waitForFunction(() => !S.busy, null, { timeout: 3000 });
  const stp = await pg.evaluate(() => { call = window.__c0; return { kid: window.__d1.kids.has('slow.jpg'), st: PC.files.find(f => f.name === 'slow.jpg').st, go: !$('goB').disabled && /อ่านเลข 1 รูป/.test($('goB').textContent), msg: /หยุดแล้ว เหลือ 1 รูป/.test(S.goMsg) }; });
  ok((stp1.lbl || !stp1.busy) && Date.now() - t0 < 2000 && stp.kid && stp.st === 'new' && stp.go && stp.msg, 'กด ⏹ หยุด ตอน AI ค้าง = หยุดทันที รูปไม่เปลี่ยนชื่อ ปุ่มอ่านกดต่อได้: ' + JSON.stringify(stp1) + JSON.stringify(stp) + ' ' + (Date.now() - t0) + 'ms');
  await pg.evaluate(async () => { await window.__d1.removeEntry('slow.jpg'); });
  await pg.click('text=🔄 อ่านโฟลเดอร์ใหม่');
  await pg.waitForSelector('#goB, .dpl');
  ok(await pg.evaluate(() => typeof untilStop === 'function' && !PC.files.some(f => f.name === 'slow.jpg')), 'ลบรูปทดสอบหยุดออกแล้ว');
  // AI เต็ม → หยุด ไฟล์ไม่เปลี่ยน
  await pg.evaluate(async () => window.__mk(window.__d1, 'z.jpg', await window.__jpg(25), Date.now()));
  await pg.click('text=🔄 อ่านโฟลเดอร์ใหม่');
  await pg.waitForSelector('#goB');
  await pg.click('#goB');
  await pg.waitForFunction(() => /หยุดไว้/.test(document.getElementById('body').textContent) && !S.busy, null, { timeout: 15000 });
  ok(await pg.evaluate(() => window.__d1.kids.has('z.jpg')) && /เหลือ 1 รูป/.test(await pg.textContent('#body')), 'AI เต็ม = หยุด ไฟล์เดิมไม่เปลี่ยน');
  ok(/ลองอ่านต่อเองเวลา/.test(await pg.textContent('#body')) && await pg.evaluate(() => S.againAt > Date.now()), 'โควตาวันนี้หมด = นัดลองต่อเองทุก 30 นาที');
  await pg.click('text=✖ ไม่ต้องลองต่อเอง');
  ok(await pg.evaluate(() => !S.againAt), 'ยกเลิกการลองต่อเองได้');

  // ---- ตรวจใบปลด 2 เทียบกับโฟลเดอร์ ----
  await pg.click('text=🔎 ตรวจใบปลด 2');
  // ไม่แบ่งรอบ ไม่ดูวันที่: เทียบกับรูปทุกทริปในโฟลเดอร์ที่เปิด
  const cy = await pg.evaluate(() => { const keep = PC.files; const mk = (trip, meter) => ({ st: 'ok', type: 'ปลด1', trip, meter, who: 'บาส', dirs: [], name: meter + '.jpg' });
    PC.files = [mk('400', '11111111'), mk('500', '22222222'), mk('900', '1'), mk('42', '1'), mk('300', '1'), mk('300', '33333333'), mk('400', '44444444'), mk('500', '55555555')];
    const r = {}; S.inTxt = '55555555\n22222222\n44444444\n33333333\n66666666'; S.trip = 'auto'; chkDraw(); check('');
    r.txt = document.getElementById('res').textContent.replace(/\s+/g, ' '); r.scope = S.res.scope; PC.files = keep; S.res = null; S.inTxt = ''; chkDraw(); return r; });
  ok(/ทุกรูปในโฟลเดอร์/.test(cy.scope) && !/รอบ/.test(cy.scope), 'ไม่แบ่งรอบ — บอกว่าเทียบทุกรูปในโฟลเดอร์: ' + cy.scope);
  ok(/เหลือ 1 ราย/.test(cy.txt) && !/รอบก่อน/.test(cy.txt), 'รูปทุกทริปในโฟลเดอร์นับหมด (ไม่ดูวันที่): ' + cy.txt.slice(0, 120));
  await pg.fill('#inT', '55190084\n55190048\n42060452\n55190091\n12345678\n42060460\n70001234');
  await pg.evaluate(async () => { await oneFile(new File(['ลำดับ,เครื่องวัดเลขที่,ชื่อผู้ใช้ไฟ,ที่อยู่,จำนวนเงิน\n1,12345678,นายสมชาย ใจดี,12/3 ซ.สุขุมวิท 5,350'], 'x.csv', { type: 'text/csv' })); });
  await pg.click('text=🔎 ตรวจ >> nth=1');
  await pg.waitForSelector('.sl2');
  ok(/เหลือ 4 ราย ที่ไม่มีรูปใบปลด 1/.test(await pg.textContent('#sumB')), 'สรุปตัวใหญ่: เหลือกี่รายที่ไม่มีรูป');
  ok(/12345678🏠 นายสมชาย ใจดี · 12\/3 ซ.สุขุมวิท 5/.test((await pg.textContent('#res')).replace(/\s+/g, ' ').replace(/ 🏠/g, '🏠')) && !/350/.test(await pg.textContent('#res')), 'บอกชื่อ/ที่อยู่จากไฟล์ใบปลด 2 (ไม่เอาจำนวนเงิน)');
  ok(/มีแค่รูปต่อกลับ/.test(await pg.textContent('#res')) && await pg.evaluate(() => S.res.list.find(x => x.m === '42060452').hit.length === 1 && !S.res.list.find(x => x.m === '42060460').hit.length), 'รูปในโฟลเดอร์เตือน = มีรูปใบปลด 1 · มีแค่รูปต่อกลับ = ยังไม่นับ + บอกให้รู้');
  ok(await pg.evaluate(() => /^ใบปลดสาย 2 ที่ไม่มีรูปใบปลด 1: 4 ราย \(จาก 7\)\n👤 เดียร์ ทริป 300 — 1 ราย\n1\. 42060460 \(มีแค่รูปต่อกลับ\)\n👤 บาส ทริป 500 — 1 ราย\n1\. 55190091\n❓ ยังไม่รู้ผู้ปฏิบัติงาน — 2 ราย\n1\. 12345678 นายสมชาย[^\n]*\n2\. 70001234/.test(S.noTxt)), 'ข้อความคัดลอก/ส่ง LINE แยกตามคน + ชื่อ: ' + await pg.evaluate(() => S.noTxt));
  ok(/👥 สรุปแยกตามผู้ปฏิบัติงาน\/ทริป/.test(await pg.textContent('#res')) && (await pg.$$('.gt tr')).length === 5, 'ตารางสรุปตามคน (เดียร์ 300 · บาส 500 · บาส 37 · ยังไม่รู้)');
  ok(!(await pg.$('select.own')) && !(await pg.$('#pdW')) && !/ค้างตรวจ|📌/.test(await pg.textContent('#body')) && /ไม่เก็บรายการไว้/.test(await pg.textContent('#body')), 'ตรวจใบปลด 2 = ดูผลอย่างเดียว (ไม่มีช่องเลือกคน · ไม่มีรายการค้างตรวจ)');
  ok((await pg.$$eval('.sl2 b', e => e.map(x => x.textContent))).join(',') === '7,3,4', 'ตรวจ: 7 / มีรูป 3 (รูปเตือนนับ) / ไม่มีรูป 4 (ต่อกลับไม่นับ)');
  ok(/อาจเป็นรูป 55190099/.test(await pg.textContent('#res')) && /ยังไม่ได้อ่านเลข 1 รูป/.test(await pg.textContent('#res')), 'เลขใกล้เคียง + เตือนรูปที่ยังไม่อ่าน');
  await pg.click('text=✔ ใช่ ใช้เลข 55190091');
  await pg.waitForFunction(() => window.__d1.kids.has('55190091.jpg'));
  await pg.waitForFunction(() => document.querySelector('.sl2 b:nth-child(1)') && [...document.querySelectorAll('.sl2 b')].map(x => x.textContent).join(',') === '7,4,3');
  ok(true, 'ยืนยันเลขใกล้เคียง = เปลี่ยนชื่อรูป แล้วตรวจใหม่');
  await pg.evaluate(() => rvOpen([PC.files.find(f => f.st === 'ok')]));
  await pg.fill('#rvIn', '2345');
  ok(/12345678 🎯/.test(await pg.textContent('#rvCh')), 'พิมพ์บางส่วน = แนะนำเลขใบปลด 2 ที่ยังไม่มีรูป');
  await pg.keyboard.press('Escape');
  // ---- รูปอ่านไม่ออก → จับคู่กับใบปลด 2 ----
  await pg.evaluate(async () => { window.__mk(window.__d1, 'q.jpg', await window.__jpg(28), Date.now()); });
  await pg.click('text=📁 จัดรูปในคอม');
  await pg.click('text=🔄 อ่านโฟลเดอร์ใหม่');
  await pg.waitForSelector('#goB');
  await pg.evaluate(() => { S.rdWho = 'บาส'; S.rdTrip = '500'; pcDraw(); });
  await pg.click('#goB');
  await pg.waitForFunction(() => !S.busy && PC.files.some(f => f.x && f.x.part === '1234?6?8'), null, { timeout: 15000 });
  await pg.evaluate(() => { S.rdWho = ''; S.rdTrip = ''; });
  ok(await pg.evaluate(async () => /1234\?6\?8/.test(await window.__root.kids.get('_ข้อมูลรูป (แอปตรวจใบปลด).json').blob.text())), 'เก็บสิ่งที่ AI เห็นไว้ในไฟล์ข้อมูลรูป');
  await pg.click('text=🔎 ตรวจใบปลด 2');
  await pg.click('text=🔎 ตรวจ >> nth=1');
  await pg.waitForSelector('text=🔗 รูปใบปลด 1 ที่อ่านไม่ออก');
  const r1 = (await pg.textContent('#res')).replace(/\s+/g, ' ');
  ok(/AI เห็น: เลขที่เห็น 1234\?6\?8 · ชื่อ นายสมชาย ใจดี/.test(r1) && /น่าจะเป็น 12345678 .*เลขตรง 6 ใน 8 ตัว \+ ชื่อ-นามสกุลตรง \+ บ้านเลขที่ตรง 12\/3/.test(r1), 'จับคู่จากเลขบางส่วน + ชื่อ + บ้านเลขที่: ' + r1.slice(r1.indexOf('🔗'), r1.indexOf('🔗') + 400));
  await pg.click('text=🤖 ให้ AI ดูใหม่แบบละเอียด');
  await pg.waitForFunction(() => /เทียบกับใบปลด 2 เจอ 1 รูป/.test(document.getElementById('res').textContent), null, { timeout: 15000 });
  ok(/AI เทียบแล้วตรง \(ชื่อตรง\)/.test(await pg.textContent('#res')) && calls.some(c => c.fn === 'readPhoto' && c.args.deep && c.args.cands.some(x => /^12345678 นายสมชาย/.test(x))), 'AI ดูใหม่ + ส่งรายการใบปลด 2 (มีชื่อ) ให้เทียบ');
  await pg.click('text=✔ ใช่ ใช้เลข 12345678');
  await pg.waitForFunction(() => window.__d1.kids.has('12345678.jpg'));
  await pg.waitForFunction(() => !/🔗 รูปใบปลด 1 ที่อ่านไม่ออก/.test(document.getElementById('res').textContent));
  ok(await pg.evaluate(async () => /12345678\.jpg/.test(await window.__root.kids.get('_ข้อมูลรูป (แอปตรวจใบปลด).json').blob.text())), 'ยืนยัน = เปลี่ยนชื่อ + ย้ายข้อมูลรูปตามชื่อใหม่');
  const dl = pg.waitForEvent('download');
  await pg.click('text=📊 Excel');
  const d = await dl; const csvT = require('fs').readFileSync(await d.path(), 'utf8');
  ok(/มีแค่รูปต่อกลับ ไม่มีรูปใบปลด 1/.test(csvT) && /70001234/.test(csvT) && !/12345678/.test(csvT) && !/42060452/.test(csvT), 'ส่งออก Excel: ' + csvT.slice(0, 300));
  // เปิดโฟลเดอร์ "ทริป 100 บาส" ตรงๆ (อัลบั้ม LINE อยู่ข้างใน) = ทริป 100 · บาส · เปิดโฟลเดอร์เดือน = ไม่เดาจากชื่อเดือน
  const rt = await pg.evaluate(async () => { const keep = { r: PC.root, f: PC.files, g: PC.groups, ready: PC.ready, meta: PC.meta };
    const mkd = name => { const d = { kind: 'directory', name, kids: new Map() }; d.entries = async function* () { for (const x of Array.from(d.kids)) yield x; };
      d.getFileHandle = async (n, o) => { const h = d.kids.get(n); if (h) return h; if (o && o.create) { const f = { kind: 'file', name: n, getFile: async () => new File([''], n), createWritable: async () => ({ write: async () => {}, close: async () => {} }) }; d.kids.set(n, f); return f; } throw new DOMException('no', 'NotFoundError'); };
      d.queryPermission = async () => 'granted'; return d; };
    const put = (d, n) => d.kids.set(n, { kind: 'file', name: n, getFile: async () => new File(['x'], n, { type: 'image/jpeg' }) });
    const out = {};
    for (const nm of ['ทริป 100 บาส', 'งานปลด ธ.ค.69']) { const d = mkd(nm); put(d, 'LINE_ALBUM_ต1 ปจ 171269_261217_1.jpg'); PC.root = d; PC.meta = {}; await pcScan(); const g = PC.groups[0]; out[nm] = [g.trip, g.who].join('/'); }
    PC.root = keep.r; PC.files = keep.f; PC.groups = keep.g; PC.ready = keep.ready; PC.meta = keep.meta; return out; });
  ok(rt['ทริป 100 บาส'] === '100/บาส' && rt['งานปลด ธ.ค.69'] === '/ต ปจ', 'ชื่อโฟลเดอร์ที่เปิดบอกทริป/คนได้: ' + JSON.stringify(rt));
  // ผลตรวจกระชับ: คนที่มีแต่รูปอ่านไม่ออก (ไม่มีเลขใบปลด 2) = ไม่ขึ้นการ์ด แต่ยังนับในตาราง · รูปอ่านไม่ออกที่จับคู่ไม่ได้ = พับไว้
  const tidy = await pg.evaluate(() => { const keep = { f: PC.files, res: S.res, inTxt: S.inTxt, trip: S.trip };
    const mk = (who, trip, meter, st) => ({ st, type: 'ปลด1', trip, who, meter, dirs: [], name: (meter || 'อ่านไม่ออก') + '.jpg', x: st === 'bad' ? { part: '9999????' } : null });
    PC.files = [mk('บาส', '500', '11112222', 'ok'), mk('เดียร์', '300', '', 'bad')];
    S.inTxt = '11112222\n33334444'; S.trip = 'all'; tab('chk'); check('');
    const res = document.getElementById('res'), cards = [...res.querySelectorAll('.grp')].map(e => e.querySelector('b').textContent.trim()), fold = res.querySelector('.nomt');
    const out = { cards: cards.join(' | '), rows: res.querySelectorAll('.gt tr').length, fold: fold ? fold.querySelector('summary').textContent : '', open: fold ? fold.open : null };
    res.querySelector('.gt tr:last-child').click();
    PC.files = keep.f; S.res = keep.res; S.inTxt = keep.inTxt; S.trip = keep.trip; return out; });
  ok(tidy.cards === '👤 บาส · ทริป 500 | ❓ ยังไม่รู้ผู้ปฏิบัติงาน' && tidy.rows === 4 && /ยังจับคู่ไม่ได้ 1 รูป/.test(tidy.fold) && tidy.open === false, 'ผลตรวจกระชับ (ไม่ขึ้นการ์ดคนที่ไม่มีเลขใบปลด 2 · รูปที่จับคู่ไม่ได้พับไว้): ' + JSON.stringify(tidy));
  ok(/🎯 น่าจะเป็น|ยังจับคู่ไม่ได้/.test(r1) && !/<details class="nomt"[^>]*>[^]*🎯/.test(await pg.evaluate(() => document.getElementById('res').innerHTML)), 'รูปที่จับคู่ได้ไม่อยู่ในส่วนที่พับ');
  // ---- ตรวจใบปลด 2 ไม่เก็บรายการ: ไม่มีไฟล์ค้างตรวจ · ไม่จำในเครื่อง · ได้รูปเพิ่ม = ใส่เลขแล้วตรวจใหม่ ----
  ok(await pg.evaluate(() => !window.__root.kids.has('_ใบปลด2 ค้างรูป (แอปตรวจใบปลด).json') && !localStorage.getItem('sp_pend') && typeof PD === 'undefined'), 'ตรวจแล้วไม่เก็บรายการที่ไม่มีรูป (ไม่มีไฟล์ในโฟลเดอร์ · ไม่จำในเครื่อง)');
  await pg.click('button:text-is("ล้าง")');
  ok((await pg.inputValue('#inT')) === '' && (await pg.textContent('#res')) === '', 'ล้าง = ช่องว่าง ผลหาย');
  await pg.evaluate(async () => window.__mk(window.__d1, '70001234.jpg', await window.__jpg(30), Date.now()));
  await pg.evaluate(() => pcScan());
  await pg.waitForFunction(() => PC.ready && !PC.scanning);
  await pg.fill('#inT', '70001234\n42060460');
  await pg.click('text=🔎 ตรวจ >> nth=1');
  await pg.waitForSelector('#sumB');
  const again = (await pg.$$eval('.sl2 b', e => e.map(x => x.textContent))).join(',');
  ok(again === '2,1,1' && await pg.evaluate(() => S.res.list.find(x => x.m === '70001234').hit.length === 1), 'ได้รูปเพิ่มทีหลัง → ใส่เลขแล้วตรวจใหม่ = มีรูปแล้ว: ' + again);
  await pg.evaluate(() => localStorage.setItem('sp_pend', JSON.stringify({ root: 'x', items: { '11111111': {} } })));
  await pg.reload(); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => !localStorage.getItem('sp_pend')), 'เปิดแอปใหม่ = ล้างรายการค้างเก่าในเครื่องทิ้ง');
  await pg.click('text=❔ วิธีใช้');
  ok(/บันทึกรูปจาก LINE ลงคอม/.test(await pg.textContent('#body')) && /แอปไม่เก็บรายการที่ไม่มีรูปไว้/.test(await pg.textContent('#body')) && !/ค้างตรวจ/.test(await pg.textContent('#body')), 'หน้าวิธีใช้ (บอกว่าไม่เก็บรายการ)');
  // ---- เปลี่ยนรหัสทีม ----
  await pg.click('#meChip');
  await pg.click('#nkBox summary');
  await pg.fill('#nk1', '24682468'); await pg.fill('#nk2', '2468');
  await pg.click('#nkB');
  ok(/ไม่ตรงกัน/.test(await pg.textContent('#setMsg')), 'รหัสใหม่ 2 ช่องไม่ตรง');
  await pg.fill('#nk2', '24682468');
  await pg.click('#nkB');
  await pg.waitForFunction(() => /เปลี่ยนรหัสทีมแล้ว/.test(document.getElementById('setMsg').textContent));
  ok(await pg.evaluate(() => localStorage.getItem('sp_key')) === '24682468', 'เครื่องนี้ใช้รหัสใหม่ต่อเลย');
  // ลำดับการเดาเจ้าของ: คอลัมน์ผู้ปฏิบัติงานในไฟล์ใบปลด 2 ชนะ · MRU เดียวกันกับรูปของคนนั้น · นับรูปอ่านไม่ออกแยกคน · ทริป/คนเดียวกันช่วยจับคู่
  const ow = await pg.evaluate(() => { const keep = { f: PC.files, mru: S.mru, own: S.own, to: S.tripOf };
    const mk = (who, trip, meter, st, mru) => ({ st, type: 'ปลด1', trip, who, meter, dirs: [], name: (meter || 'x') + '.jpg', x: mru ? { mru } : { part: '7777????' } });
    PC.files = [mk('บาส', '500', '70000001', 'ok', 'MRU1'), mk('เดียร์', '500', '', 'bad'), mk('เดียร์', '500', '', 'bad')];
    S.mru = { '70000002': 'MRU1', '70000003': 'MRU1' }; S.own = { '70000003': 'แจ็ค' }; S.tripOf = {};
    const r = { list: [{ m: '70000001', hit: [PC.files[0]] }, { m: '70000002', hit: [] }, { m: '70000003', hit: [] }, { m: '77770000', hit: [] }], trip: '500', inC: () => true };
    const G = ownMap(r, {}).groups, w = m => r.list.find(x => x.m === m).own.who, bad = G.filter(g => g.who === 'เดียร์').concat(G.filter(g => !g.who)).map(g => g.bad);
    const ml = S.res; S.res = { list: [{ m: '77770000', hit: [] }, { m: '77779999', hit: [] }] }; const c1 = cands(PC.files[1]).length; S.own['77770000'] = 'เดียร์'; S.tripOf['77770000'] = '500';
    const c2 = (cands(PC.files[1])[0] || {}).why || ''; S.res = ml;
    PC.files = keep.f; S.mru = keep.mru; S.own = keep.own; S.tripOf = keep.to;
    return { a: w('70000002'), b: w('70000003'), how: r.list.find(x => x.m === '70000003').own.how, bad, txt: gTxt(G.find(g => !g.who) || G[0]), c1, c2 }; });
  ok(ow.a === 'บาส', 'เดาจาก MRU เดียวกับรูปของคนนั้น: ' + ow.a);
  ok(ow.b === 'แจ็ค' && ow.how === 'ตามไฟล์ใบปลด 2', 'ผู้ปฏิบัติงานในไฟล์ใบปลด 2 ชนะ MRU: ' + ow.b + ' / ' + ow.how);
  ok(ow.bad.indexOf(2) >= 0, 'นับรูปอ่านไม่ออก 2 รูปในกลุ่ม: ' + JSON.stringify(ow.bad));
  ok(/ทริปเดียวกัน/.test(ow.c2) && /งานของคนเดียวกัน/.test(ow.c2), 'ทริป/คนเดียวกันช่วยจับคู่: ' + ow.c2);
  // ดูรูปเต็มจอ: ซูมด้วยลูกกลิ้ง · ลากเลื่อน · ดับเบิลคลิก · ปุ่ม · Esc ปิด
  await pg.evaluate(async () => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 600); x.fillStyle = '#000'; x.font = '60px sans-serif'; x.fillText('55190084', 200, 300);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg')); PC.files.push({ st: 'ok', meter: '55190084', name: 'z.jpg', who: 'บาส', trip: '500', dirs: [], h: { getFile: async () => b } }); await fView(PC.files.length - 1); });
  await pg.waitForSelector('#zv.show'); await pg.waitForTimeout(200);
  await pg.mouse.move(400, 300); await pg.mouse.wheel(0, -300); await pg.waitForTimeout(100);
  const z1 = await pg.evaluate(() => ZV.z);
  await pg.mouse.down(); await pg.mouse.move(450, 340, { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(300);
  const z2 = await pg.evaluate(() => ({ x: ZV.x, open: document.getElementById('zv').classList.contains('show') }));
  await pg.click('.zvt button:has-text("พอดีจอ")'); const z3 = await pg.evaluate(() => ZV.z);
  await pg.click('.zvt button:has-text("ซูมเข้า")'); await pg.keyboard.press('r'); const z4 = await pg.evaluate(() => [ZV.z > 1, ZV.rot, document.getElementById('zvP').textContent]);
  await pg.keyboard.press('Escape'); const z5 = await pg.isVisible('#zv.show');
  await pg.evaluate(() => PC.files.pop());
  ok(z1 > 1 && z2.x !== 0 && z2.open && z3 === 1 && z4[0] && z4[1] === 90 && /%/.test(z4[2]) && !z5, 'ดูรูป ซูม/ลาก/หมุน/ปิด: ' + JSON.stringify([z1, z2, z3, z4, z5]));
  // ช่องทริปบอกจำนวนรูปใบปลด 1 ของแต่ละทริป (ไม่นับรูปต่อกลับ) · ไม่มีช่องรอบ
  const ac = await pg.evaluate(() => { const keep = PC.files; const mk = (trip, meter, type) => ({ st: 'ok', type: type || 'ปลด1', trip, meter, who: 'ก็อต', dirs: [], name: meter + '.jpg' });
    PC.files = [mk('700', '1'), mk('42', '42002732'), mk('42', '42021501'), mk('400', '2'), mk('42', '42000001', 'ต่อกลับ')];
    S.inTxt = '42002732\n42021501'; S.trip = 'auto'; const sel = cySel();
    PC.files = keep; S.inTxt = ''; return { sel }; });
  ok(/ทริป 42 · 2 รูป/.test(ac.sel) && !/>รอบ</.test(ac.sel), 'ช่องทริปบอกจำนวนรูป (ไม่นับต่อกลับ) ไม่มีช่องรอบ: ' + ac.sel.slice(0, 160));
  // โฟลเดอร์เดือน → ทริป → คน · รูปชื่อแบบเก่าถูกย้ายไปทริป/คนอื่น = ยึดโฟลเดอร์ · ✂️ ย่อชื่อแบบเก่า (จดทริป/คนไว้) · ย้ายไปโฟลเดอร์ที่ไม่บอกทริป/คน = ใช้ที่จดไว้
  const mv = await pg.evaluate(async () => {
    const jpg = async w => { const c = document.createElement('canvas'); c.width = w; c.height = 30; c.getContext('2d').fillRect(0, 0, 9, 9); return await new Promise(r => c.toBlob(r, 'image/jpeg')); };
    const mkDir = (name) => { const d = { kind: 'directory', name, kids: new Map() };
      d.entries = async function* () { for (const [n, h] of Array.from(d.kids)) yield [n, h]; };
      d.getFileHandle = async (n, o) => { const h = d.kids.get(n); if (h && h.kind === 'file') return h; if (o && o.create) return mkFile(d, n, new Blob([]), Date.now()); throw new DOMException('no', 'NotFoundError'); };
      d.removeEntry = async n => { if (!d.kids.delete(n)) throw new DOMException('no', 'NotFoundError'); };
      d.queryPermission = async () => 'granted'; d.requestPermission = async () => 'granted';
      d.sub = n => { const x = mkDir(n); d.kids.set(n, x); return x; }; return d; };
    const mkFile = (dir, name, blob, lm) => { const f = { kind: 'file', name, blob, lm };
      f.getFile = async () => new File([f.blob], f.name, { lastModified: f.lm, type: 'image/jpeg' });
      f.move = async nn => { if (dir.kids.has(nn)) throw new Error('มีชื่อนี้แล้ว'); dir.kids.delete(f.name); f.name = nn; dir.kids.set(nn, f); };
      f.createWritable = async o => { let parts = o && o.keepExistingData ? [await f.blob.text()] : [], pos = 0; return { seek: async p => { pos = p; }, write: async t => { parts.push(typeof t === 'string' ? t : await t.text()); }, close: async () => { f.blob = new Blob(parts); } }; };
      dir.kids.set(name, f); return f; };
    const keep = { root: PC.root, files: PC.files, groups: PC.groups, saved: S.tab, ready: PC.ready };
    const root = mkDir('ใบปลด ธันวาคม 69'), d7 = root.sub('ทริป 700'), dd = d7.sub('เดียร์'), db = d7.sub('บาส');
    mkFile(dd, '55190084 12-12-2569 ปลด1 ทริป 500 บาส.jpg', await jpg(20), Date.now()); mkFile(db, '42060452 12-12-2569 ปลด1 ทริป 700 บาส.jpg', await jpg(20), Date.now());
    mkFile(root, '42060460 12-12-2569 ต่อกลับ ทริป 300 เดียร์.jpg', await jpg(20), Date.now());
    PC.root = root; PC.groups = []; try { await pcScan(); tab('pc'); } catch (e) { return { err: String(e.stack) }; }
    const f1 = PC.files.find(f => f.meter === '55190084'), f3 = PC.files.find(f => f.meter === '42060460'), r = { t: f1.trip, w: f1.who, old: f1.old, t3: f3.type, sh: !!document.getElementById('shB') };
    await pcShort(); const ks = d => Array.from(d.kids).filter(([n, h]) => h.kind === 'file' && !/^_/.test(n)).map(([n]) => n).sort().join();
    r.names = [ks(dd), ks(db), ks(root)].join(' | '); r.after = PC.files.filter(f => f.old).length;
    await logFlush(); const mt = JSON.parse(await (await (await root.getFileHandle(METAN)).getFile()).text()); r.meta = JSON.stringify(mt['ทริป 700/เดียร์/55190084.jpg'] || null);
    const h = dd.kids.get('55190084.jpg'); dd.kids.delete('55190084.jpg'); root.kids.set('55190084.jpg', h);
    await pcScan(); const g1 = PC.files.find(f => f.meter === '55190084'); r.mv1 = [g1.trip, g1.who].join('/');
    root.kids.delete('55190084.jpg'); db.kids.set('55190084.jpg', h);
    await pcScan(); const g2 = PC.files.find(f => f.meter === '55190084'); r.mv2 = [g2.trip, g2.who].join('/');
    PC.root = keep.root; PC.files = keep.files; PC.groups = keep.groups; PC.ready = keep.ready; tab(keep.saved); return r; });
  ok(mv.t === '700' && mv.w === 'เดียร์' && mv.old === 1 && mv.t3 === 'ต่อกลับ' && mv.sh, 'รูปชื่อแบบเก่าถูกย้ายโฟลเดอร์ = ยึดทริป/คนตามโฟลเดอร์ · มีปุ่มย่อชื่อ: ' + JSON.stringify(mv));
  ok(mv.names === '55190084.jpg | 42060452.jpg | 42060460 12-12-2569 ต่อกลับ ทริป 300 เดียร์.jpg' && mv.after === 1, 'ย่อชื่อไฟล์แบบเก่าเหลือแค่เลข (ข้ามรูปต่อกลับที่อยู่นอกโฟลเดอร์ต่อกลับ): ' + mv.names);
  ok(mv.meta === JSON.stringify({ t: '700', w: 'เดียร์' }) && mv.mv1 === '700/เดียร์' && mv.mv2 === '700/บาส', 'ย่อชื่อ = จดทริป/คนไว้ · ย้ายไปโฟลเดอร์ที่ไม่บอก = ใช้ที่จดไว้ · โฟลเดอร์บอก = ตามโฟลเดอร์: ' + JSON.stringify([mv.meta, mv.mv1, mv.mv2]));
  // อ่านสองชั้น: AI สองรุ่นอ่านไม่ตรงกัน / ไม่มั่นใจ = ตั้งชื่อ "ไม่มั่นใจ <เลข>" · ไม่นับว่ามีรูป · ตรวจแล้วกด Enter = ยืนยัน · ยืนยันรูปเก่า
  const un = await pg.evaluate(async () => {
    const jpg = async w => { const c = document.createElement('canvas'); c.width = w; c.height = 30; c.getContext('2d').fillRect(0, 0, 9, 9); return await new Promise(r => c.toBlob(r, 'image/jpeg')); };
    const mkDir = (name) => { const d = { kind: 'directory', name, kids: new Map() };
      d.entries = async function* () { for (const [n, h] of Array.from(d.kids)) yield [n, h]; };
      d.getFileHandle = async (n, o) => { const h = d.kids.get(n); if (h && h.kind === 'file') return h; if (o && o.create) return mkFile(d, n, new Blob([]), Date.now()); throw new DOMException('no', 'NotFoundError'); };
      d.removeEntry = async n => { if (!d.kids.delete(n)) throw new DOMException('no', 'NotFoundError'); };
      d.queryPermission = async () => 'granted'; d.requestPermission = async () => 'granted';
      d.sub = n => { const x = mkDir(n); d.kids.set(n, x); return x; }; return d; };
    const mkFile = (dir, name, blob, lm) => { const f = { kind: 'file', name, blob, lm };
      f.getFile = async () => new File([f.blob], f.name, { lastModified: f.lm, type: 'image/jpeg' });
      f.move = async nn => { if (dir.kids.has(nn)) throw new Error('มีชื่อนี้แล้ว'); dir.kids.delete(f.name); f.name = nn; dir.kids.set(nn, f); };
      f.createWritable = async o => { let parts = o && o.keepExistingData ? [await f.blob.text()] : [], pos = 0; return { seek: async p => { pos = p; }, write: async t => { parts.push(typeof t === 'string' ? t : await t.text()); }, close: async () => { f.blob = new Blob(parts); } }; };
      dir.kids.set(name, f); return f; };
    const keep = { root: PC.root, files: PC.files, groups: PC.groups, tab: S.tab, ready: PC.ready, res: S.res, inTxt: S.inTxt };
    const root = mkDir('ใบปลด ธันวาคม 69'), d = root.sub('ทริป 500').sub('บาส');
    mkFile(d, 'a.jpg', await jpg(29), Date.UTC(2026, 11, 12)); mkFile(d, 'b.jpg', await jpg(30), Date.UTC(2026, 11, 12)); mkFile(d, 'c.jpg', await jpg(23), Date.UTC(2026, 11, 12));
    PC.root = root; PC.groups = []; S.res = null; await pcScan(); tab('pc'); await pcGo();
    const names = Array.from(d.kids.keys()).filter(n => !/^_/.test(n)).sort(), r = { names, msg: S.goMsg, box: Array.from(document.querySelectorAll('.sl2 b')).map(x => x.textContent).join() };
    S.inTxt = '55190084\n55190030\n42060452'; tab('chk'); check(''); const L = S.res.list; r.hit = L.filter(x => x.hit.length).map(x => x.m).join(); r.res = document.getElementById('res').textContent.replace(/\s+/g, ' ');
    const fu = PC.files.find(f => f.guess === '55190084'); if (!fu) return Object.assign(r, { dbg: PC.files.map(f => [f.name, f.st, f.guess]) }); r.cand = (cands(fu)[0] || {}); tab('pc'); rvOpen([fu]); r.pre = document.getElementById('rvIn').value; r.nt = document.getElementById('rvNt').textContent;
    await rvSave(); await new Promise(z => setTimeout(z, 300)); r.after = Array.from(d.kids.keys()).filter(n => /^55190084/.test(n)).length; rvClose();
    // ยืนยันรูปเก่าที่ตั้งชื่อไว้ก่อน (ไม่มีข้อมูลอ่านสองชั้น)
    const d2 = root.sub('ทริป 700').sub('เดียร์'); mkFile(d2, '42060452 12-12-2569 ปลด1 ทริป 700 เดียร์.jpg', await jpg(23), 1); mkFile(d2, '55190030 12-12-2569 ปลด1 ทริป 700 เดียร์.jpg', await jpg(30), 1);
    await pcScan(); tab('pc'); r.vfBtn = !!document.getElementById('vfB'); await pcVerify(); r.d2 = Array.from(d2.kids.keys()).sort();
    PC.root = keep.root; PC.files = keep.files; PC.groups = keep.groups; PC.ready = keep.ready; S.res = keep.res; S.inTxt = keep.inTxt; tab(keep.tab); return r; });
  ok(un.names.join() === '42060452.jpg,ไม่มั่นใจ 55190030.jpg,ไม่มั่นใจ 55190084.jpg', 'อ่านไม่ตรงกัน/ไม่มั่นใจ = ชื่อ "ไม่มั่นใจ <เลข>": ' + un.names.join(' | '));
  ok(/มั่นใจ\) 1 รูป/.test(un.msg) && /ไม่มั่นใจ 2/.test(un.msg) && un.box === '0,1,2,0', 'สรุปการอ่าน: ' + un.msg + ' / ' + un.box);
  ok(un.hit === '42060452' && /ไม่มีรูป/.test(un.res), 'รูปไม่มั่นใจไม่นับว่ามีรูป: ' + un.hit);
  ok(un.cand.m === '55190084' && /ยังไม่มั่นใจ/.test(un.cand.why), 'จับคู่รูปไม่มั่นใจกับใบปลด 2: ' + JSON.stringify(un.cand));
  ok(un.pre === '55190084' && /ไม่มั่นใจ/.test(un.nt) && /55190064/.test(un.nt) && un.after === 1, 'หน้าตรวจ: ใส่เลขที่ AI อ่านให้ + บอกว่า AI ตัวที่สองอ่านได้อะไร · Enter = ยืนยัน: ' + un.nt.slice(0, 120));
  ok(un.vfBtn && un.d2.some(n => /^42060452 12-12-2569 /.test(n)) && un.d2.some(n => /^ไม่มั่นใจ 55190030\.jpg$/.test(n)), 'ยืนยันรูปเก่าด้วย AI อีกตัว (ตรง = ไม่เปลี่ยนชื่อ · ไม่ตรง = ไม่มั่นใจ): ' + un.d2.join(' | '));
  // เลือกไฟล์ผ่านปุ่มจริง (เคยพัง: ชื่อคำสั่ง files ชนกับของเบราว์เซอร์) · .xls แบบเก่า · .xls ที่เป็นตารางเว็บ · หัวคอลัมน์ "หมายเลขมิเตอร์"
  const FD = path.join(__dirname, 'files');
  for (const [fn, want, m0, who] of [['old-biff.xls', 200, '55000001', 'เดียร์'], ['web-table.xls', 2, '55190084', ''], ['meter-header.xlsx', 200, '55000001', 'เดียร์']]) {
    await pg.evaluate(() => { S.res = null; S.inTxt = ''; S.own = {}; S.info = {}; tab('chk'); document.getElementById('inT').value = ''; cnt(); });
    await pg.setInputFiles('#fl', path.join(FD, fn));
    await pg.waitForFunction(() => /ได้เลข|ไม่ได้เลข|⚠️/.test(document.getElementById('msg').textContent) || (S.res && S.res.list.length), null, { timeout: 15000 });
    const r = await pg.evaluate(m => ({ n: nums(document.getElementById('inT').value).length, has: nums(document.getElementById('inT').value).indexOf(m) >= 0, who: S.own[m] || '', info: S.info[m] || '' }), m0);
    ok(r.n === want && r.has && r.who === who, 'เลือกไฟล์ ' + fn + ': ' + JSON.stringify(r));
  }
  // รูปเลขเดียวกัน 2 รูปเปลี่ยนชื่อพร้อมกัน (ไม่มี move = ทางสำรอง copy+ลบ · ทุกคำสั่งช้า) → ต้องได้ 2 ไฟล์ ไม่ทับกัน
  const rq = await pg.evaluate(async () => {
    const slow = () => new Promise(r => setTimeout(r, Math.random() * 15));
    const kids = new Map(), dir = { kind: 'directory', name: 'x', kids };
    const mkF = (n, t) => { const f = { kind: 'file', name: n, data: t };
      f.getFile = async () => { await slow(); return new File([f.data], f.name); };
      f.createWritable = async () => { const parts = []; return { write: async b => { await slow(); parts.push(typeof b === 'string' ? b : await b.text()); }, close: async () => { await slow(); f.data = parts.join(''); } }; };
      kids.set(n, f); return f; };
    dir.getFileHandle = async (n, o) => { await slow(); const h = kids.get(n); if (h) return h; if (o && o.create) return mkF(n, ''); throw new DOMException('no', 'NotFoundError'); };
    dir.removeEntry = async n => { await slow(); kids.delete(n); };
    let lost = 0;
    for (let t = 0; t < 15; t++) {
      kids.clear(); const a = mkF('a.jpg', 'A'), b = mkF('b.jpg', 'B');
      const fa = { h: a, dir, dirs: ['x'], name: 'a.jpg' }, fb = { h: b, dir, dirs: ['x'], name: 'b.jpg' };
      await Promise.all([rename(fa, '55190084.jpg'), rename(fb, '55190084.jpg')]);
      const data = Array.from(kids.values()).map(f => f.data).sort().join();
      if (kids.size !== 2 || data !== 'A,B') lost++;
    }
    PC.log = []; return { lost, names: Array.from(kids.keys()).sort().join(' ; ') };
  });
  ok(rq.lost === 0 && /\(2\)/.test(rq.names), 'รูปเลขเดียวกันเปลี่ยนชื่อพร้อมกัน ไม่ทับกัน: ' + JSON.stringify(rq));
  // จดชื่อเดิมระหว่างอ่าน (ไม่รอจบชุด): ครบ 10 รูป → เขียนไฟล์บันทึกทันที
  const lg = await pg.evaluate(async () => {
    await LGQ; const keep = PC.root; const files = new Map();
    PC.root = { getFileHandle: async (n, o) => { let f = files.get(n); if (!f) { if (!(o && o.create)) throw new DOMException('no', 'NotFoundError'); f = { t: '' }; files.set(n, f); }
      return { getFile: async () => new File([f.t], n), createWritable: async o2 => { let buf = o2 && o2.keepExistingData ? f.t : ''; return { seek: async p => { buf = buf.slice(0, p); }, write: async x => { buf += x; }, close: async () => { f.t = buf; } }; } }; } };
    PC.log = []; LGT = Date.now();
    for (let i = 0; i < 10; i++) { PC.log.push(['t', '.', 'p' + i + '.jpg', 'n' + i + '.jpg'].join('\t')); logSoon(); }
    await LGQ; await new Promise(r => setTimeout(r, 50));
    const t = (files.get(LOGN) || {}).t || ''; PC.root = keep; return { lines: t.trim().split('\n').length, left: PC.log.length };
  });
  ok(lg.lines === 11 && lg.left === 0, 'ครบ 10 รูปจดชื่อเดิมลงไฟล์ทันที: ' + JSON.stringify(lg));
  // บัตรเครื่อง: เซิร์ฟเวอร์ให้ tok → เก็บไว้ส่งทุกครั้ง
  ok(await pg.evaluate(() => /tok:LS\('tok'\)/.test(call.toString()) && /LSset\('tok',j\.tok\)/.test(call.toString())), 'หน้าเว็บเก็บและส่งบัตรเครื่อง');
  // เบราว์เซอร์ที่จัดไฟล์ในเครื่องไม่ได้ (มือถือ/Safari)
  const p2 = await br.newPage(); await p2.addInitScript(() => { delete window.showDirectoryPicker; });
  await p2.goto(URL0); await p2.waitForTimeout(300);
  ok(/ต้องเปิดแอปนี้ใน Chrome หรือ Edge/.test((await p2.textContent('#body')).replace(/\s+/g, ' ')), 'เครื่องที่ไม่รองรับ = บอกให้ใช้ Chrome/Edge บนคอม');
  await p2.close();
  // 👀 ดูเฉพาะ ผู้ปฏิบัติงาน/ทริป · 📁 ตารางโฟลเดอร์เรียงตามทริป
  {
    const w = await pg.evaluate(() => { const mk = (name, st, who, trip, un, type) => ({ name, st, who, trip, unsure: un ? 1 : 0, guess: '', meter: st === 'ok' ? '5519008' + name.length % 10 : '', type: type || 'ปลด1', dirs: [trip, who], x: null });
      const g1 = { key: '900/ก๊อต', who: 'ก๊อต', trip: '900', type: 'ปลด1', files: [mk('a.jpg', 'ok', 'ก๊อต', '900'), mk('b.jpg', 'new', 'ก๊อต', '900'), mk('ไม่มั่นใจ.jpg', 'bad', 'ก๊อต', '900', 1)] };
      const g2 = { key: '700/บาส', who: 'บาส', trip: '700', type: 'ปลด1', files: [mk('อ่านไม่ออก.jpg', 'bad', 'บาส', '700'), mk('e.jpg', 'new', 'บาส', '700')] };
      const g3 = { key: 'ต่อกลับ 700/บาส', who: 'บาส', trip: '700', type: 'ต่อกลับ', files: [mk('42060452.jpg', 'ok', 'บาส', '700', 0, 'ต่อกลับ')] };
      const old = { g: PC.groups, f: PC.files, r: PC.root, rd: PC.ready, op: S.open, tab: S.tab }; PC.groups = [g1, g2, g3]; PC.files = g1.files.concat(g2.files, g3.files); PC.root = { name: 'ทดสอบ' }; PC.ready = true; S.open = {}; S.rdWho = ''; S.rdTrip = '';
      const box = () => Array.from(document.querySelectorAll('.sl2 b')).map(x => x.textContent).join(), tx = id => (document.getElementById(id) || {}).textContent || '', rows = () => Array.from(document.querySelectorAll('#grps .ft tr:not(.fl)')).slice(1);
      tab('pc'); const o = {};
      o.opts = Array.from(document.querySelectorAll('#vWho option')).map(x => x.textContent).join('|');
      o.trips = Array.from(document.querySelectorAll('#vTrip option')).map(x => x.textContent).join('|');
      o.rows = rows().map(tr => tr.cells[1].textContent + '/' + tr.cells[2].textContent).join(',');
      o.badge = /🔌 ต่อกลับ \(ไม่นับ\)/.test(tx('grps')); o.go0 = tx('goB'); o.box0 = box();
      S.rdWho = 'บาส'; pcDraw(); o.boxB = box(); o.goB = tx('goB'); o.rvB = tx('rvB'); o.rowsB = rows().length;
      S.rdWho = ''; S.rdTrip = '900'; pcDraw(); o.boxT = box(); o.goT = tx('goB');
      S.busy = true; pcDraw(); o.dis = document.getElementById('vWho').disabled && document.getElementById('vTrip').disabled; S.busy = false;
      S.rdWho = 'ไม่มีคนนี้'; pcDraw(); o.fix = S.rdWho === '' && S.rdTrip === '900';
      S.rdTrip = ''; PC.groups = old.g; PC.files = old.f; PC.root = old.r; PC.ready = old.rd; S.open = old.op; tab(old.tab); return o; });
    ok(w.opts === '👥 ผู้ปฏิบัติงานทุกคน|👤 ก๊อต — 3 รูป · ยังไม่อ่าน 1|👤 บาส — 3 รูป · ยังไม่อ่าน 1' && w.trips === 'ทุกทริป|ทริป 700 — 3 รูป · ยังไม่อ่าน 1|ทริป 900 — 3 รูป · ยังไม่อ่าน 1', '👀 ดูเฉพาะ: เลือกผู้ปฏิบัติงาน/ทริป พร้อมจำนวนรูป: ' + JSON.stringify([w.opts, w.trips]));
    ok(w.rows === '700/บาส,700/บาส,900/ก๊อต' && w.badge, '📁 ตารางโฟลเดอร์เรียงตามทริป + ป้ายต่อกลับ: ' + w.rows);
    ok(/อ่านเลข 2 รูป/.test(w.go0) && w.box0 === '2,2,1,1' && w.boxB === '1,1,0,1' && /อ่านเลข 1 รูป/.test(w.goB) && /ตรวจ 1 รูป/.test(w.rvB) && w.rowsB === 2 && w.boxT === '1,1,1,0' && /อ่านเลข 1 รูป/.test(w.goT), 'เลือกดูเฉพาะ = ตัวเลข/ปุ่มอ่าน/ปุ่มตรวจ/ตาราง เฉพาะที่เลือก: ' + JSON.stringify(w));
    ok(w.dis && w.fix, 'กำลังอ่านเปลี่ยนที่เลือกดูไม่ได้ · คนที่ไม่มีรูปแล้ว = กลับไปดูทั้งหมด: ' + JSON.stringify([w.dis, w.fix]));
  }
  // 🔎 ค้นหารูปจากเลข/ชื่อ + ย้ายโฟลเดอร์แล้วข้อมูลรูปตามมา
  {
    const r = await pg.evaluate(() => { const mk = (name, st, meter, x, extra) => Object.assign({ name, st, meter, who: 'ก๊อต', trip: '900', unsure: 0, guess: '', dirs: ['900', 'ก๊อต'], x }, extra || {});
      const g = { key: '900/ก๊อต', who: 'ก๊อต', trip: '900', type: 'ปลด1', files: [
        mk('55190084.jpg', 'ok', '55190084', null),
        mk('ไม่มั่นใจ 55190099.jpg', 'bad', '', null, { unsure: 1, guess: '55190099' }),
        mk('อ่านไม่ออก.jpg', 'bad', '', { part: '7731??42', name: 'สมชาย ใจดี', addr: '12/3 ซ.5' })] };
      const old = { g: PC.groups, f: PC.files, q: S.pcQ }; PC.groups = [g]; PC.files = g.files.slice();
      document.getElementById('body').innerHTML = '<div id="pcQR"></div>';
      const run = q => { S.pcQ = q; pcFind(); return document.getElementById('pcQR').innerText; };
      const o = { a: run('55190084'), b: run('0099'), c: run('77315542'), d: run('สมชาย'), e: run('12345678') };
      PC.groups = old.g; PC.files = old.f; S.pcQ = old.q; return o; });
    ok(/พบ 1 รูป/.test(r.a) && /👤 ก๊อต/.test(r.a) && /ทริป 900/.test(r.a) && !/2569/.test(r.a) && /เลขตรง/.test(r.a), 'ค้นเลขเต็ม → เจอรูป + ผู้ปฏิบัติงาน ทริป (ไม่มีวันที่): ' + JSON.stringify(r.a));
    ok(/AI เดาว่า 55190099/.test(r.b), 'ค้นเลขบางส่วน → เจอรูปไม่มั่นใจ: ' + JSON.stringify(r.b));
    ok(/เลขบางส่วนที่ AI เห็น/.test(r.c) && /สมชาย/.test(r.d) && /ไม่พบ/.test(r.e), 'ค้นจากเลขที่ AI เห็นบางตัว / ชื่อในรูป / ไม่พบ: ' + JSON.stringify([r.c, r.d, r.e]));
  }
  // 🔀 หลายเครื่องใช้โฟลเดอร์เดียวกัน: รวมข้อมูลก่อนบันทึก · บอกว่าใครกำลังอ่าน · เลขซ้ำ · รหัส AI ของแต่ละคน
  {
    const m = await pg.evaluate(async () => {
      const keep = { r: PC.root, meta: PC.meta, mb: PC.metaBase }; const files = new Map();
      PC.root = { name: 'งานปลด ธ.ค.69', removeEntry: async n => { files.delete(n); }, getFileHandle: async (n, o) => { let f = files.get(n); if (!f) { if (!(o && o.create)) throw new DOMException('no', 'NotFoundError'); f = { t: '' }; files.set(n, f); }
        return { getFile: async () => new File([f.t], n), createWritable: async () => { let buf = ''; return { write: async x => { buf += x; }, close: async () => { f.t = buf; } }; } }; } };
      // เครื่อง A โหลดตอนมี a,b · เครื่อง B เพิ่ม c และลบ b ลงไฟล์ · เครื่อง A แก้ a และเพิ่ม d → ต้องได้ a(ของA) c d ไม่มี b
      files.set(METAN, { t: JSON.stringify({ a: { part: '1' }, b: { part: '2' } }) });
      PC.meta = await readJson(METAN); PC.metaBase = clone(PC.meta);
      files.get(METAN).t = JSON.stringify({ a: { part: '1' }, c: { part: '3' } });
      PC.meta.a = { part: '1A' }; PC.meta.d = { part: '4' }; PC.metaDirty = 1; await metaSave();
      const meta = JSON.parse(files.get(METAN).t);
      // ใครกำลังอ่าน: ไฟล์ของเครื่องอื่น (สด) = แจ้ง · เก่าเกิน 3 นาที = ไม่แจ้ง · ของเครื่องนี้ = ไม่แจ้ง · เลิกอ่าน = ลบเฉพาะของตัวเอง
      files.set(LOCKN, { t: JSON.stringify({ dev: 'other', who: 'บาส', at: Date.now(), whos: ['บาส'] }) });
      const l1 = !!(await lockRead()) && /บาส กำลังสั่ง AI อ่าน/.test(lockTxt(PC.lock));
      files.get(LOCKN).t = JSON.stringify({ dev: 'other', who: 'บาส', at: Date.now() - 400000 }); const l2 = !(await lockRead());
      await lockWrite(true, ['ก๊อต']); const l3 = !(await lockRead()); await lockWrite(false); const l4 = !files.has(LOCKN);
      files.set(LOCKN, { t: JSON.stringify({ dev: 'other', who: 'บาส', at: Date.now() }) }); await lockWrite(false); const l5 = files.has(LOCKN);
      PC.root = keep.r; PC.meta = keep.meta; PC.metaBase = keep.mb; PC.lock = null;
      // เลขซ้ำ: เลขเดียวกันประเภทเดียวกัน 2 รูป = ซ้ำ · ปลด1 + ต่อกลับ = ไม่ซ้ำ
      const oldF = PC.files; PC.files = [{ st: 'ok', meter: '55190084', type: 'ปลด1' }, { st: 'ok', meter: '55190084', type: 'ปลด1' }, { st: 'ok', meter: '42060452', type: 'ปลด1' }, { st: 'ok', meter: '42060452', type: 'ต่อกลับ' }];
      const dup = dupMeters().join(); PC.files = oldF;
      return { meta: Object.keys(meta).sort().join() + '|' + meta.a.part, l1, l2, l3, l4, l5, dup };
    });
    ok(m.meta === 'a,c,d|1A', 'บันทึกข้อมูลรูป = รวมกับของเครื่องอื่น ไม่เขียนทับ: ' + m.meta);
    ok(m.l1 && m.l2 && m.l3 && m.l4 && m.l5, 'บอกว่าใครกำลังอ่านในโฟลเดอร์: ' + JSON.stringify(m));
    ok(m.dup === '55190084', 'เลขซ้ำ (ประเภทเดียวกัน): ' + m.dup);
    // รหัส AI ของคนนั้น: ส่งไปเฉพาะตอนอ่านรูป · ไม่ส่งไปกับคำสั่งอื่น
    const n0 = calls.length;
    await pg.evaluate(async () => { localStorage.setItem('sp_gkey', 'AIzaTEST_aaaaaaaaaaaaaaaaaaaaaaaa'); try { await call('readPhoto', { b64: 'x' }); } catch (e) {} try { await call('info'); } catch (e) {} });
    const cs = calls.slice(n0), rp = cs.find(c => c.fn === 'readPhoto'), inf = cs.find(c => c.fn === 'info');
    const lsk = await pg.evaluate(() => Object.keys(localStorage).filter(k => /gkey/.test(k)).join());
    ok(rp && rp.args.gkey === 'AIzaTEST_aaaaaaaaaaaaaaaaaaaaaaaa' && inf && !('gkey' in inf.args), 'รหัส AI ของฉันส่งไปเฉพาะตอนอ่านรูป: ' + lsk);
    ok(await pg.evaluate(() => /ใช้รหัส AI ของ/.test(gkTxt())), 'บอกว่าใช้รหัส AI ของใคร');
    await pg.evaluate(() => { for (const k of Object.keys(localStorage)) if (/gkey/.test(k)) localStorage.removeItem(k); });
    ok(await pg.evaluate(() => /กลาง/.test(gkTxt())), 'ไม่ใส่รหัส = ใช้รหัสกลาง');
    // เครื่องเดียวจำได้หลายคน: บาสใส่ → เดียร์ใส่ → พรุ่งนี้บาสกลับมาเลือกชื่อ ไม่ต้องใส่ใหม่
    const mk = await pg.evaluate(() => { const K1 = 'AIzaBAS_aaaaaaaaaaaaaaaaaaaaaaaaaaaa', K2 = 'AIzaDEAR_bbbbbbbbbbbbbbbbbbbbbbbbbbb', o = {};
      const save = (n, k) => { openSet(); $('meIn').value = n; $('gkIn').value = k; saveSet(); };
      const me0 = LS('me'), api0 = LS('api');
      save('บาส', K1); gkMarkOut(); save('เดียร์', K2);
      o.two = gkL().map(e => e.n).join(); o.cur = LS('gkey') === K2 && LS('me') === 'เดียร์';
      o.basOut = /โควตาหมด/.test(gkOut(gkL().find(e => e.n === 'บาส'))) && !gkOut(gkL().find(e => e.n === 'เดียร์'));
      openSet(); const mi = $('meIn'); mi.value = 'แจ็ค'; mi.dispatchEvent(new Event('input')); o.blank = $('gkIn').value === ''; mi.value = 'บาส'; mi.dispatchEvent(new Event('input')); o.fill = $('gkIn').value === K1; closeSet();
      gkUse('บาส'); o.back = LS('gkey') === K1 && LS('me') === 'บาส';
      o.pick = /เดียร์/.test(gkPick()) && /แจ็ค \(รหัสกลาง\)/.test(gkPick());
      openSet(); o.list = /2 คน/.test($('gkList').textContent) && !$('gkList').innerHTML.includes(K1); closeSet();
      gkUse('*'); o.central = !LS('gkey') && gkL().length === 2;
      window.confirm = () => true; gkDel('บาส'); closeSet(); o.del = gkL().map(e => e.n).join();
      gkSave([]); LSset('gkey', ''); LSset('me', me0); return o; });
    ok(mk.two === 'บาส,เดียร์' && mk.cur && mk.basOut && mk.back && mk.pick && mk.list && mk.central && mk.del === 'เดียร์' && mk.blank && mk.fill, 'จำรหัส AI ได้หลายคน + สลับคน + บอกโควตาหมด: ' + JSON.stringify(mk));
  }
  // ---- รอบตรวจ 16c ----
  const q = await pg.evaluate(async () => {
    const o = {}, K1 = 'AIzaBAS_aaaaaaaaaaaaaaaaaaaaaaaaaaaa', K2 = 'AIzaDEAR_bbbbbbbbbbbbbbbbbbbbbbbbbbb', me0 = LS('me');
    const save = (n, k) => { openSet(); $('meIn').value = n; $('gkIn').value = k; saveSet(); };
    // เลือกใช้รหัสกลาง แล้วเปิดตั้งค่ากดบันทึก → รหัสของบาสที่จำไว้ต้องไม่หาย
    save('บาส', K1); gkUse('*'); openSet(); saveSet(); o.keep = gkL().length === 1 && gkL()[0].n === 'บาส' && !LS('gkey');
    gkUse('บาส'); openSet(); $('gkIn').value = ''; saveSet(); o.clear = gkL().length === 1 && !LS('gkey');
    // รหัสเดิม ใส่ชื่อใหม่ = เปลี่ยนชื่อ ไม่ขึ้นซ้ำ 2 แถว (โควตาหมดติดไปด้วย)
    gkUse('บาส'); gkMarkOut(); save('บาส ช่างไฟ', K1); o.rename = gkL().map(e => e.n).join() === 'บาส ช่างไฟ' && !!gkOut(gkL()[0]) && LS('gkey') === K1;
    // กำลังอ่านรูป: เปลี่ยน/ลบรหัส AI ไม่ได้ · ปิดหน้า = เบราว์เซอร์ถามก่อน
    S.busy = true; openSet(); $('meIn').value = 'เดียร์'; $('gkIn').value = K2; saveSet();
    o.busySave = /กำลังอ่านรูปอยู่/.test($('setMsg').textContent) && LS('gkey') === K1 && gkL().length === 1; closeSet();
    gkUse('*'); o.busyUse = LS('gkey') === K1; window.confirm = () => true; gkDel('บาส ช่างไฟ'); o.busyDel = gkL().length === 1;
    const ev = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(ev); o.unload = ev.defaultPrevented;
    S.busy = false; const ev2 = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(ev2); o.unload2 = !ev2.defaultPrevented;
    gkSave([]); LSset('gkey', ''); LSset('me', me0);
    const keep = { root: PC.root, files: PC.files, groups: PC.groups, tab: S.tab, ready: PC.ready, res: S.res, inTxt: S.inTxt };
    // โฟลเดอร์ย่อยเปิดไม่ได้ = ข้ามแล้วบอก · เลขขึ้นต้นด้วย 0 · ปรับชื่อไม่ทิ้งเลขที่ AI เห็น · คนยืนยัน = ยืนยันแล้ว
    const jpg = async w => { const c = document.createElement('canvas'); c.width = w; c.height = 30; c.getContext('2d').fillRect(0, 0, 9, 9); return await new Promise(r => c.toBlob(r, 'image/jpeg')); };
    const mkDir = (name) => { const d = { kind: 'directory', name, kids: new Map() };
      d.entries = async function* () { for (const [n, h] of Array.from(d.kids)) yield [n, h]; };
      d.getFileHandle = async (n, op) => { const h = d.kids.get(n); if (h && h.kind === 'file') return h; if (op && op.create) return mkFile(d, n, new Blob([]), Date.now()); throw new DOMException('no', 'NotFoundError'); };
      d.removeEntry = async n => { if (!d.kids.delete(n)) throw new DOMException('no', 'NotFoundError'); };
      d.queryPermission = async () => 'granted'; d.requestPermission = async () => 'granted';
      d.sub = n => { const x = mkDir(n); d.kids.set(n, x); return x; }; return d; };
    const mkFile = (dir, name, blob, lm) => { const f = { kind: 'file', name, blob, lm };
      f.getFile = async () => new File([f.blob], f.name, { lastModified: f.lm, type: 'image/jpeg' });
      f.move = async nn => { if (dir.kids.has(nn)) throw new Error('มีชื่อนี้แล้ว'); dir.kids.delete(f.name); f.name = nn; dir.kids.set(nn, f); };
      f.createWritable = async op => { let parts = op && op.keepExistingData ? [await f.blob.text()] : []; return { seek: async () => {}, write: async t => { parts.push(typeof t === 'string' ? t : await t.text()); }, close: async () => { f.blob = new Blob(parts); } }; };
      dir.kids.set(name, f); return f; };
    const root = mkDir('ใบปลด มกราคม 70'), dA = root.sub('ทริป 500').sub('บาส'), dB = root.sub('ทริป 600');
    dB.entries = async function* () { throw new DOMException('denied', 'NotAllowedError'); };
    mkFile(dA, '01234567 12-01-2570 ปลด1 ทริป 500 บาส.jpg', await jpg(20), 1);
    mkFile(dA, 'ไม่มั่นใจ 55190084 12-01-2570 ปลด1 ทริป 400 บาส.jpg', await jpg(21), 1);   // ย้ายมาจากทริป 400
    mkFile(dA, 'อ่านไม่ออก 12-01-2570 ปลด1 ทริป 500 บาส.jpg', await jpg(22), 1);
    PC.root = root; PC.groups = []; await pcScan(); tab('pc');
    o.skip = (PC.skip || []).join() === 'ทริป 600' && /เปิดโฟลเดอร์ย่อยไม่ได้ 1 โฟลเดอร์/.test($('body').textContent);
    // กำลังอ่านรูป: อ่านโฟลเดอร์ใหม่/เปลี่ยนโฟลเดอร์ไม่ได้
    S.busy = true; pcDraw(); const bs = Array.from(document.querySelectorAll('#body button')).filter(b => /อ่านโฟลเดอร์ใหม่|เปลี่ยนโฟลเดอร์/.test(b.textContent)); o.btnOff = bs.length === 2 && bs.every(b => b.disabled);
    const F1 = PC.files, G1 = PC.groups; let picked = 0; const sdp = window.showDirectoryPicker; window.showDirectoryPicker = async () => { picked++; return PC.root; };
    await pcScan(); await pcPick(); o.noScan = PC.files === F1 && !PC.scanning && picked === 0; window.showDirectoryPicker = sdp; S.busy = false;
    // โฟลเดอร์หลักเปิดไม่ได้ (ไดรฟ์แชร์หลุด) = ของเดิมยังอยู่ครบ · เปิดไม่ได้ตั้งแต่แรก = บอก + ปุ่มลองใหม่
    PC.root = { name: 'หลุด', entries: async function* () { throw new DOMException('gone', 'NotFoundError'); }, getFileHandle: async () => { throw new DOMException('no', 'NotFoundError'); } };
    await pcScan(); o.keepOld = PC.files === F1 && PC.groups === G1 && !PC.scanning && PC.ready;
    PC.ready = false; pcDraw(); o.notReady = /เปิดโฟลเดอร์ "หลุด" ไม่ได้/.test($('body').textContent) && /ลองอีกครั้ง/.test($('body').textContent);
    PC.root = root; PC.ready = true; pcDraw();
    o.zero = PC.files.some(f => f.meter === '01234567' && f.st === 'ok');
    o.nums = nums('01234567 000000000055190084 1234567 0812345678 440012345678 ๐๙๘๗๖๕๔๓').join();
    LENBAD = []; o.ft = fromTable([['ลำดับ', 'เครื่องวัดเลขที่'], ['1', '1234567'], ['2', '01234567'], ['3', '5519 0084'], ['4', '000000000042060452']]).join() + '|' + LENBAD.join(); LENBAD = [];
    // AI ไม่ว่างตลอด → "ให้ AI ดูใหม่" หยุดเองหลังรอ 8 ครั้ง (ไม่วนไม่รู้จบ)
    const d0 = deepOne, ws0 = S.waitScale; let tries = 0; deepOne = async () => { tries++; throw new Error('AI ไม่ว่าง (ต่อนาที)'); }; S.waitScale = 0;
    await deepAll(); o.deepCap = tries === 9 && !S.busy && /หยุด/.test(S.dpMsg); deepOne = d0; S.waitScale = ws0;
    // ✂️ ย่อชื่อแบบเก่า: รูปไม่มั่นใจยังเป็น "ไม่มั่นใจ <เลข>" · ทริปตามโฟลเดอร์ (รูปย้ายมาจากทริป 400)
    const fu = PC.files.find(f => f.unsure); o.fixPre = !!fu && fu.old === 1 && fu.trip === '500' && fu.who === 'บาส';
    await pcShort(); o.fixName = Array.from(dA.kids.keys()).some(n => /^ไม่มั่นใจ 55190084\.jpg$/.test(n)) || Array.from(dA.kids.keys()).join(' | ');
    // คนดูแล้วยืนยัน/พิมพ์เลขเอง = ยืนยันแล้ว (ปุ่มให้ AI อ่านซ้ำจะไม่เปลี่ยนกลับเป็นไม่มั่นใจ) · พิมพ์เลขขึ้นต้นด้วย 0 ได้
    const fz = PC.files.find(f => f.meter === '01234567'); rvOpen([fz]); o.rvPre = $('rvIn').value; await rvSave();
    o.vok = !!(fz.x && fz.x.vok) && !!(PC.meta[mkey(fz)] || {}).vok;
    rvOpen([fu]); $('rvIn').value = '09876543'; await rvSave(); await new Promise(z => setTimeout(z, 200));
    o.typed0 = Array.from(dA.kids.keys()).some(n => /^09876543\.jpg$/.test(n)) && fu.x && fu.x.vok === 1;
    const fb = PC.files.find(f => /^อ่านไม่ออก/.test(f.name)); tab('chk'); S.inTxt = '01112222'; await fixTo(PC.files.indexOf(fb), '01112222');
    o.fixTo = /^01112222\.jpg$/.test(fb.name) && !!fb.x && fb.x.vok === 1;
    o.noReverify = PC.files.filter(f => f.st === 'ok' && !(f.x && (f.x.ok2 || f.x.vok))).length === 0;
    await logFlush(); const mt = JSON.parse(await (await (await root.getFileHandle(METAN)).getFile()).text()); o.metaVok = Object.values(mt).filter(x => x.vok).length === 3; o.metaTW = Object.keys(mt).length === 3 && Object.values(mt).every(x => x.t === '500' && x.w === 'บาส');
    PC.root = keep.root; PC.files = keep.files; PC.groups = keep.groups; PC.ready = keep.ready; PC.skip = []; S.res = keep.res; S.inTxt = keep.inTxt; tab(keep.tab);
    return o;
  });
  ok(q.keep && q.clear && q.rename, 'รหัส AI ที่จำไว้ไม่หายเมื่อกดบันทึกตอนใช้รหัสกลาง · รหัสเดิมชื่อใหม่ = ไม่ซ้ำ 2 แถว: ' + JSON.stringify(q));
  ok(q.busySave && q.busyUse && q.busyDel && q.unload && q.unload2, 'กำลังอ่าน: เปลี่ยน/ลบรหัส AI ไม่ได้ · ปิดหน้าต้องถามก่อน: ' + JSON.stringify(q));
  ok(q.btnOff && q.noScan && q.keepOld && q.notReady && q.skip, 'กำลังอ่านห้ามอ่านโฟลเดอร์ใหม่ · ไดรฟ์หลุดไม่ล้างของเดิม · โฟลเดอร์ย่อยเปิดไม่ได้ = บอก: ' + JSON.stringify(q));
  ok(q.zero && q.nums === '01234567,55190084,09876543' && q.ft === '01234567,55190084,42060452|1234567' && q.typed0, 'เลขเครื่องวัดขึ้นต้นด้วย 0 ได้ · เลขเติม 0 จนยาว = 8 ตัวท้าย: ' + JSON.stringify([q.nums, q.ft, q.typed0]));
  ok(q.deepCap, 'AI ไม่ว่างตลอด = ดูใหม่หยุดเอง (ไม่วนไม่รู้จบ): ' + JSON.stringify(q));
  ok(q.fixPre && q.fixName === true && q.metaTW, 'ย่อชื่อแบบเก่า ไม่ทิ้ง "ไม่มั่นใจ <เลข>" + จดทริป/คนตามโฟลเดอร์: ' + JSON.stringify([q.fixName, q.metaTW]));
  ok(q.rvPre === '01234567' && q.vok && q.fixTo && q.noReverify && q.metaVok, 'คนยืนยัน/พิมพ์เลขเอง = ยืนยันแล้ว (AI อ่านซ้ำไม่เปลี่ยนกลับ): ' + JSON.stringify(q));
  // ---- รอบ 16 ธ.ค.: งานต่อกลับ · รูปหน้าตาเหมือนกัน · อ่านเฉพาะที่เลือกดู · รหัส AI ของทีม ----
  {
    await pg.evaluate(async () => {
      S.waitScale = 0.01;
      const jpg = async w => { const c = document.createElement('canvas'); c.width = w; c.height = 30; c.getContext('2d').fillRect(0, 0, 9, 9); return await new Promise(r => c.toBlob(r, 'image/jpeg')); }, T = Date.UTC(2026, 11, 12, 5);
      const mkDir = (name) => { const d = { kind: 'directory', name, kids: new Map() };
        d.entries = async function* () { for (const [n, h] of Array.from(d.kids)) yield [n, h]; };
        d.getFileHandle = async (n, o) => { const h = d.kids.get(n); if (h && h.kind === 'file') return h; if (o && o.create) return mkF(d, n, new Blob([]), Date.now()); throw new DOMException('no', 'NotFoundError'); };
        d.removeEntry = async n => { if (!d.kids.delete(n)) throw new DOMException('no', 'NotFoundError'); };
        d.queryPermission = async () => 'granted'; d.requestPermission = async () => 'granted';
        d.sub = n => { const x = mkDir(n); d.kids.set(n, x); return x; }; return d; };
      const mkF = (dir, name, blob, lm) => { const f = { kind: 'file', name, blob, lm };
        f.getFile = async () => new File([f.blob], f.name, { lastModified: f.lm, type: 'image/jpeg' });
        f.move = async nn => { if (dir.kids.has(nn)) throw new Error('มีชื่อนี้แล้ว'); dir.kids.delete(f.name); f.name = nn; dir.kids.set(nn, f); };
        f.createWritable = async o => { let parts = o && o.keepExistingData ? [await f.blob.text()] : [], pos = 0; return { seek: async p => { pos = p; }, write: async t => { parts.push(typeof t === 'string' ? t : await t.text()); }, close: async () => { f.blob = new Blob(parts); } }; };
        dir.kids.set(name, f); return f; };
      const root = mkDir('ใบปลด รอบ 3'), d = root.sub('12-12-2569'), rc = d.sub('บาส ต่อกลับ ทริป 500'), p1 = d.sub('เดียร์ ปลด1 ทริป 600');
      const im = await jpg(32); mkF(rc, 'r1.jpg', im, T); mkF(p1, 'p1.jpg', im, T);
      window.__root3 = root; window.showDirectoryPicker = async () => root;
    });
    await pg.evaluate(() => pcPick());
    await pg.waitForFunction(() => PC.root && PC.root.name === 'ใบปลด รอบ 3' && !PC.scanning && PC.files.length === 2, null, { timeout: 10000 });
    const G3 = await pg.evaluate(() => PC.groups.map(g => [g.key, g.type, g.trip, g.who].join('|')).sort());
    ok(G3.join(';') === '12-12-2569/บาส ต่อกลับ ทริป 500|ต่อกลับ|500|บาส;12-12-2569/เดียร์ ปลด1 ทริป 600|ปลด1|600|เดียร์', 'โฟลเดอร์งานต่อกลับ: ' + G3.join(' ; '));
    await pg.evaluate(() => { tab('pc'); S.rdWho = 'เดียร์'; return pcGo(); });
    const only = await pg.evaluate(() => { const r = PC.files.map(f => fWho(f) + ':' + f.st).sort().join(); S.rdWho = ''; return r; });
    ok(only === 'บาส:new,เดียร์:ok', '👀 ดูเฉพาะ เดียร์ = อ่านเฉพาะรูปของเดียร์: ' + only);
    await pg.evaluate(() => pcGo());
    await pg.waitForFunction(() => !S.busy && PC.files.every(f => f.st !== 'new'), null, { timeout: 20000 });
    const nm3 = await pg.evaluate(() => { const o = []; const w = (d, p) => d.kids.forEach((h, n) => h.kind === 'file' ? (/^_/.test(n) || o.push(p + n)) : w(h, p + n + '/')); w(window.__root3, ''); return o.sort(); });
    ok(nm3.join(';') === '12-12-2569/บาส ต่อกลับ ทริป 500/55190032.jpg;12-12-2569/เดียร์ ปลด1 ทริป 600/55190032.jpg', 'ตั้งชื่อไฟล์งานต่อกลับ (เลขอย่างเดียว · ประเภทดูจากโฟลเดอร์): ' + nm3.join(' ; '));
    const body3 = await pg.textContent('#body');
    ok(/🔌 ต่อกลับ \(ไม่นับ\)/.test(body3), 'ตารางโฟลเดอร์บอกว่าโฟลเดอร์ต่อกลับไม่นับ');
    ok(/รูปหน้าตาเหมือนกัน\s*1\s*ชุด/.test(body3), 'เจอรูปเดียวกันที่ใช้กับ 2 งาน: ' + (body3.match(/รูปหน้าตา[^(]*/) || [''])[0]);
    ok(/ใช้โควตาของ เดียร์/.test(body3), 'บอกว่าใช้โควตาของใคร');
    const meta3 = await pg.evaluate(async () => { const h = await window.__root3.getFileHandle(METAN); return JSON.parse(await (await h.getFile()).text()); });
    const mv = Object.values(meta3);
    ok(mv.length === 2 && mv.every(x => /^[0-9a-f]{64}$/.test(x.ph) && !('stamp' in x)) && !/วันที่บนรูป/.test(body3), 'บันทึกลายนิ้วมือรูปลงไฟล์ข้อมูลรูป (ไม่เก็บ/ไม่เตือนวันที่): ' + JSON.stringify(mv).slice(0, 200));
    // ใบปลด 2: รูปงานต่อกลับไม่นับเป็นรูปใบปลด 1
    const w3 = await pg.evaluate(() => { const f = PC.files.find(x => x.type === 'ต่อกลับ'); return !!f && f.type === 'ต่อกลับ'; });
    ok(w3, 'รูปในโฟลเดอร์ต่อกลับเป็นงานต่อกลับ');
    // หารูปซ้ำในรูปที่อ่านไว้ก่อน (ยังไม่มีลายนิ้วมือ)
    const ph = await pg.evaluate(async () => { PC.files.forEach(f => { if (f.x) { delete f.x.ph; PC.meta[mkey(f)] = f.x; } }); DPM = { k: null, v: [] }; pcDraw();
      const before = /ยังไม่ได้เทียบหารูปซ้ำ/.test($('body').textContent); await phAll(); return { before, after: PC.files.every(f => /^[0-9a-f]{64}$/.test(f.x.ph)), dup: dupPhotos().length }; });
    ok(ph.before && ph.after && ph.dup === 1, 'ปุ่มหารูปซ้ำในรูปเก่า: ' + JSON.stringify(ph));
    // รหัส AI ของทีม: ต้องติ๊กยินยอม · เพิ่ม · ย้ายรหัสในเครื่องขึ้นเซิร์ฟเวอร์ · ลบ · หน้าเว็บไม่เก็บรหัสต่อ
    const pl = await pg.evaluate(async () => { const o = {}; window.confirm = () => true;
      openSet(); $('plBox').open = true; await plLoad(); o.empty = /ยังไม่มีรหัสของทีม/.test($('plList').textContent);
      $('plN').value = 'ก๊อต'; $('plK').value = 'AIzaGOT_gggggggggggggggggggggggggggg'; $('plC').checked = false; await plAdd(); o.needC = /ติ๊กยืนยัน/.test($('setMsg').textContent);
      $('plC').checked = true; await plAdd(); o.added = /ก๊อต/.test($('plList').textContent) && /…gggg/.test($('plList').textContent) && $('plK').value === '';
      gkSave([{ n: 'บาส', k: 'AIzaBAS_aaaaaaaaaaaaaaaaaaaaaaaaaaaa', out: 0 }, { n: 'เดียร์', k: 'AIzaDEAR_bbbbbbbbbbbbbbbbbbbbbbbbbbb', out: 0 }]); LSset('gkey', 'AIzaBAS_aaaaaaaaaaaaaaaaaaaaaaaaaaaa');
      plShow(null); o.mvBtn = $('plMv').style.display !== 'none' && /2 คน/.test($('plMv').textContent);
      await plMove(); o.moved = /ย้ายแล้ว 2 คน/.test($('setMsg').textContent) && !LS('gkeys') && !LS('gkey') && /บาส/.test($('plList').textContent) && /เดียร์/.test($('plList').textContent);
      await plDel('ก๊อต'); o.del = !/ก๊อต/.test($('plList').textContent);
      o.noKeyInPage = !$('plList').innerHTML.includes('AIzaBAS') && !document.body.innerHTML.includes('AIzaDEAR');
      closeSet(); INFO = Object.assign({}, INFO || {}, { pool: 2 }); o.txt = /รหัส AI ของทีม \(2 คน/.test(gkTxt()) && /ของทีม/.test(gkPick());
      return o; });
    ok(Object.values(pl).every(Boolean) && POOL.map(e => e.n).join() === 'บาส,เดียร์', 'รหัส AI ของทีม (เพิ่ม/ย้าย/ลบ): ' + JSON.stringify(pl) + ' ' + POOL.map(e => e.n));
    ok(calls.filter(c => c.fn === 'poolAdd').every(c => c.args.consent === true), 'ส่งการยินยอมไปทุกครั้ง');
  }
  const kc = await pg.evaluate(() => [gkClean(' "AIzaSyA1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q"\n'), gkClean('API key: AIza\u200bSyA1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q'), gkBad('AIzaSyA1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q'), gkBad('AIzaSy'), gkBad('AIzaSyA1b2C3d4E5f6G7h8I9j0K1l2M3n4O5ก')]);
  ok(kc[0] === 'AIzaSyA1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q' && kc[1] === kc[0] && kc[2] === '' && /สั้นเกินไป/.test(kc[3]) && /ไทยปน/.test(kc[4]), 'วางรหัส AI ที่มีช่องว่าง/คำพูด/ตัวมองไม่เห็นปน = ตัดให้เอง · ผิดบอกสาเหตุ: ' + JSON.stringify(kc));
  const lk = await pg.evaluate(() => { const o0 = S.info; S.info = Object.assign({}, S.info, { '77001122': 'นายสมชาย ใจดี · 12/3 ซ.สุขุมวิท 5' });
    const r = [listOk({ meter: '77001122', name: 'สมชาย ใจดี' }), listOk({ meter: '77001122', name: 'สมศรี มีสุข', addr: '12/3 ถ.อื่น' }), listOk({ meter: '77001122', name: 'สมศรี มีสุข', addr: '99' }), listOk({ meter: '77001123', name: 'สมชาย ใจดี' })];
    S.info = o0; return r; });
  ok(/ชื่อตรง/.test(lk[0]) && /บ้านเลขที่ตรง/.test(lk[1]) && lk[2] === '' && lk[3] === '', 'ทางลัด: เลขตรงใบปลด 2 + ชื่อ/บ้านเลขที่ตรง = ไม่ต้องอ่านซ้ำ · ไม่ตรง = อ่านซ้ำตามเดิม: ' + JSON.stringify(lk));
  // ⚡ ส่งให้ AI ทีละ 4 รูป: อ่านสองชั้นเหมือนเดิม · ชั้นที่ 2 สลับลำดับ · ผลชุดผิดรูปแบบ/AI หลักไม่ว่าง = อ่านทีละรูปแทน
  const runB = async (mode) => { BAT.length = 0; BAT.junk = mode === 'junk'; BAT.off = mode === 'off'; const n0 = calls.length;
    const r = await pg.evaluate(async () => {
    const jpg = async w => { const c = document.createElement('canvas'); c.width = w; c.height = 30; c.getContext('2d').fillRect(0, 0, 9, 9); return await new Promise(r => c.toBlob(r, 'image/jpeg')); };
    const mkDir = (name) => { const d = { kind: 'directory', name, kids: new Map() };
      d.entries = async function* () { for (const [n, h] of Array.from(d.kids)) yield [n, h]; };
      d.getFileHandle = async (n, o) => { const h = d.kids.get(n); if (h && h.kind === 'file') return h; if (o && o.create) return mkFile(d, n, new Blob([]), Date.now()); throw new DOMException('no', 'NotFoundError'); };
      d.removeEntry = async n => { if (!d.kids.delete(n)) throw new DOMException('no', 'NotFoundError'); };
      d.queryPermission = async () => 'granted'; d.requestPermission = async () => 'granted';
      d.sub = n => { const x = mkDir(n); d.kids.set(n, x); return x; }; return d; };
    const mkFile = (dir, name, blob, lm) => { const f = { kind: 'file', name, blob, lm };
      f.getFile = async () => new File([f.blob], f.name, { lastModified: f.lm, type: 'image/jpeg' });
      f.move = async nn => { if (dir.kids.has(nn)) throw new Error('มีชื่อนี้แล้ว'); dir.kids.delete(f.name); f.name = nn; dir.kids.set(nn, f); };
      f.createWritable = async o => { let parts = o && o.keepExistingData ? [await f.blob.text()] : [], pos = 0; return { seek: async p => { pos = p; }, write: async t => { parts.push(typeof t === 'string' ? t : await t.text()); }, close: async () => { f.blob = new Blob(parts); } }; };
      dir.kids.set(name, f); return f; };
      localStorage.removeItem('sp_nobatch'); const root = mkDir('งานปลด ธ.ค.69'), d = root.sub('ทริป 400').sub('ต้น');
      for (const [n, w] of [['a.jpg', 20], ['b.jpg', 23], ['c.jpg', 24], ['d.jpg', 21], ['e.jpg', 30]]) mkFile(d, n, await jpg(w), Date.now());
      PC.root = root; PC.groups = []; S.res = null; await pcScan(); tab('pc'); const tg = !!$('batC') && $('batC').checked; await pcGo();
      return { tg, names: Array.from(d.kids.keys()).filter(n => !/^_/.test(n)).sort().join(','), busy: S.busy, msg: S.goMsg }; });
    const cs = calls.slice(n0).filter(c => c.fn === 'readPhoto'); return Object.assign(r, { bat: BAT.slice(), single: cs.filter(c => !c.args.b64s) }); };
  const W5 = '42060452.jpg,55190084.jpg,97143939.jpg,อ่านไม่ออก.jpg,ไม่มั่นใจ 55190030.jpg';
  const b1 = await runB('');
  const w1 = b1.bat.map(c => c.args.b64s.map(jpgW).join('-') + (c.args.verify ? 'v' : ''));
  ok(b1.tg && b1.names === W5 && !b1.busy, '⚡ ทีละ 4 รูป: ตั้งชื่อถูกทุกรูป (มั่นใจ/ไม่มั่นใจ/อ่านไม่ออก): ' + b1.names);
  ok(w1.join() === '20-23-24-21,24-23-20v' && b1.bat[1].args.avoid === 'gemini-3.5-flash-lite', 'ส่งชุดละ 4 รูป · ชั้นที่ 2 สลับลำดับ + AI คนละรุ่น: ' + w1.join(' | '));
  ok(b1.single.length === 3 && b1.single.some(c => c.args.deep && jpgW(c.args.b64) === 21) && b1.single.filter(c => jpgW(c.args.b64) === 30).length === 2, 'รูปเศษ (ชุดละ 1) อ่านทีละรูป · อ่านไม่ออก = รุ่นแม่นดูอีกที: ' + b1.single.map(c => jpgW(c.args.b64) + (c.args.verify ? 'v' : c.args.deep ? 'd' : '')).join());
  ok(b1.bat.length + b1.single.length === 5, 'เรียก AI 5 ครั้ง สำหรับ 5 รูป (เดิม 9 ครั้ง)');
  const b2 = await runB('junk');
  ok(b2.names === W5 && b2.single.length >= 9, 'AI ตอบชุดผิดรูปแบบ = อ่านทีละรูปแทน ผลเหมือนเดิม: ' + b2.names + ' · ' + b2.single.length);
  const b3 = await runB('off');
  ok(b3.names === W5 && b3.bat.length === 1, 'AI หลักไม่ว่าง (BATCHOFF) = อ่านทีละรูปจนจบรอบ ไม่ส่งชุดซ้ำ: ' + b3.bat.length + ' ' + b3.names + ' ' + JSON.stringify(b3.single.map(c => jpgW(c.args.b64))) + ' ' + b3.msg);
  const b4 = await pg.evaluate(() => { const w = document.createElement('div'); w.innerHTML = batTg(); document.body.appendChild(w); $('batC').click(); const off = localStorage.getItem('sp_nobatch') === '1'; $('batC').click(); w.remove(); return off && !localStorage.getItem('sp_nobatch'); });
  ok(b4, 'ติ๊กปิด/เปิด ⚡ จำไว้ในเครื่อง');
  // 🗑️ ลบรูปตอนดูรูป = ย้ายไปโฟลเดอร์ _รูปที่ลบ (ไม่ลบจริง) · ไม่นับแล้ว · ลบในหน้าพิมพ์เลข = ไปรูปถัดไป · กำลังอ่าน = ห้ามลบ
  const dlt = await pg.evaluate(async () => {
    const jpg = async w => { const c = document.createElement('canvas'); c.width = w; c.height = 30; c.getContext('2d').fillRect(0, 0, 9, 9); return await new Promise(r => c.toBlob(r, 'image/jpeg')); };
    const mkDir = (name, noMove) => { const d = { kind: 'directory', name, kids: new Map() };
      d.entries = async function* () { for (const [n, h] of Array.from(d.kids)) yield [n, h]; };
      d.getFileHandle = async (n, o) => { const h = d.kids.get(n); if (h && h.kind === 'file') return h; if (o && o.create) return mkFile(d, n, new Blob([]), Date.now(), noMove); throw new DOMException('no', 'NotFoundError'); };
      d.getDirectoryHandle = async (n, o) => { const h = d.kids.get(n); if (h && h.kind === 'directory') return h; if (o && o.create) return d.sub(n); throw new DOMException('no', 'NotFoundError'); };
      d.removeEntry = async n => { if (!d.kids.delete(n)) throw new DOMException('no', 'NotFoundError'); };
      d.queryPermission = async () => 'granted'; d.requestPermission = async () => 'granted';
      d.sub = n => { const x = mkDir(n, noMove); d.kids.set(n, x); return x; }; return d; };
    const mkFile = (dir, name, blob, lm, noMove) => { const f = { kind: 'file', name, blob, lm };
      f.getFile = async () => new File([f.blob], f.name, { lastModified: f.lm, type: 'image/jpeg' });
      if (!noMove) f.move = async (a, b) => { const to = typeof a === 'string' ? dir : a, nn = typeof a === 'string' ? a : b; if (to.kids.has(nn)) throw new Error('มีชื่อนี้แล้ว'); dir.kids.delete(f.name); f.name = nn; to.kids.set(nn, f); dir = to; };
      f.createWritable = async o => { let parts = o && o.keepExistingData ? [await f.blob.text()] : []; return { seek: async () => {}, write: async t => { parts.push(typeof t === 'string' ? t : t instanceof Blob ? t : await t.text()); }, close: async () => { f.blob = new Blob(parts); } }; };
      dir.kids.set(name, f); return f; };
    const o = {}; window.confirm = () => true; S.busy = false;
    for (const noMove of [false, true]) {
      const root = mkDir('งานปลด ธ.ค.69', noMove), d = root.sub('ทริป 400').sub('ต้น');
      for (const n of ['55190084.jpg', '42060452.jpg', 'อ่านไม่ออก.jpg', 'ไม่มั่นใจ 97143939.jpg']) mkFile(d, n, await jpg(20), Date.now(), noMove);
      PC.root = root; PC.groups = []; S.res = null; await pcScan(); tab('pc');
      const T = () => root.kids.get(TRASHN), tn = () => T() ? Array.from(T().kids.keys()).join(',') : '';
      await fView(PC.files.findIndex(f => f.name === '55190084.jpg')); o['btn' + noMove] = !!$('zvD') && $('zv').classList.contains('show');
      await zvDel(); o['zv' + noMove] = !$('zv').classList.contains('show') && !d.kids.has('55190084.jpg') && tn() === 'ทริป 400 - ต้น - 55190084.jpg' && !PC.files.some(f => f.name === '55190084.jpg') && (await T().kids.get('ทริป 400 - ต้น - 55190084.jpg').getFile()).size > 0;
      const L = PC.files.filter(f => f.st === 'bad'); rvOpen(L, L[0]); await new Promise(r => setTimeout(r, 50)); const n1 = L[1].name;
      await rvDel(); o['rv' + noMove] = RV.list.length === 1 && RV.list[0].name === n1 && $('rv').classList.contains('show') && T().kids.size === 2;
      await rvDel(); o['rvEnd' + noMove] = !$('rv').classList.contains('show') && T().kids.size === 3;
      mkFile(d, '55190084.jpg', await jpg(20), Date.now(), noMove); await pcScan(); const f2 = PC.files.find(f => f.name === '55190084.jpg');
      S.busy = true; o['busy' + noMove] = !(await delPhoto(f2)) && d.kids.has('55190084.jpg'); S.busy = false;
      window.confirm = () => false; o['cancel' + noMove] = !(await delPhoto(f2)) && d.kids.has('55190084.jpg'); window.confirm = () => true;
      await delPhoto(f2); o['dup' + noMove] = T().kids.has('ทริป 400 - ต้น - 55190084 (2).jpg');
      await pcScan(); o['scan' + noMove] = PC.files.length === 1 && PC.files[0].name === '42060452.jpg';
      await logFlush(); const lg = await (await (await root.getFileHandle(LOGN)).getFile()).text(); o['log' + noMove] = /55190084\.jpg\t🗑️ _รูปที่ลบ/.test(lg);
    }
    return o; });
  ok(Object.values(dlt).every(Boolean) && Object.keys(dlt).length === 18, '🗑️ ลบรูปตอนดูรูป (ย้ายไป _รูปที่ลบ · ไม่นับ · ถาม · ชื่อซ้ำ · กำลังอ่านห้ามลบ · จดบันทึก): ' + JSON.stringify(dlt));
  // เลขเครื่องวัด 8 หลักขึ้นต้น 4400 ได้ (เลขใบสั่งงาน 4400… ยาว 12 หลัก ไม่นับ)
  const g4 = await pg.evaluate(() => [nums('44006467 440012345678').join(), fromTable([['เครื่องวัดเลขที่'], ['44006467'], ['55190084']]).join(), nums('44006467\n4400 6468').join()]);
  ok(g4[0] === '44006467' && g4[1] === '44006467,55190084' && g4[2] === '44006467', 'เลขขึ้นต้น 4400 (8 หลัก) ตรวจได้ · ใบสั่งงาน 12 หลักไม่นับ: ' + JSON.stringify(g4));
  ok(!errs.length, 'ไม่มี error ในหน้า: ' + errs.join(' | '));
  await br.close();
  console.log((fail ? '❌' : '✅') + ' page: ผ่าน ' + pass + ' · ไม่ผ่าน ' + fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
