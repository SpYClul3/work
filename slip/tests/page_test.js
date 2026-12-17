// ทดสอบหน้าเว็บแอปตรวจรูปใบปลดสาย ในเบราว์เซอร์ (เซิร์ฟเวอร์จำลอง ไม่ต่อ Google จริง)
// ใช้: node slip/tests/page_test.js
const path = require('path');
const { chromium } = require('playwright');
const URL0 = 'file://' + path.join(__dirname, '..', 'index.html');
const API = 'https://script.google.com/macros/s/TEST/exec';
let pass = 0, fail = 0;
const jpgW = b64 => { const u = Buffer.from(String(b64).split(',')[1] || '', 'base64'); for (let i = 0; i < u.length - 9; i++) if (u[i] === 0xFF && (u[i + 1] === 0xC0 || u[i + 1] === 0xC2)) return u.readUInt16BE(i + 7); return 0; };
const DLG = [], MIN = { n: 0 }, VER = [], POOL = [];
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
    const b = JSON.parse(rt.request().postData()); calls.push(b);
    let res;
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
    await rt.fulfill({ contentType: 'application/json', body: JSON.stringify(res) });
  });
  await pg.goto(URL0);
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
      guess(['11-12-69 ปลด1 ทริป ๓๗ สมชาย'], ws), guess(['รูป', 'ต้น', 'ทริป500'], ws)];
  });
  ok(g[0].type === 'ปลด1' && g[0].trip === '500' && g[0].who === 'บาส', 'โฟลเดอร์ ใบปลด/บาส/ปลด1 ทริป 500: ' + JSON.stringify(g[0]));
  ok(g[1].trip === '42' && g[1].who === 'แจ็ค', 'ปลด1 ทริป 42 แจ็ค');
  ok(g[2].type === 'งานเตือน' && g[2].trip === '300' && g[2].who === 'เดียร์', 'งานเตือน/300/เดียร์: ' + JSON.stringify(g[2]));
  ok(g[3].day === '2026-12-11' && g[3].trip === '37' && g[3].who === 'สมชาย', 'วันที่ในชื่อโฟลเดอร์ + ชื่อที่ไม่อยู่ในรายชื่อ: ' + JSON.stringify(g[3]));
  ok(g[4].trip === '500' && g[4].who === 'ต้น', 'รูป/ต้น/ทริป500: ' + JSON.stringify(g[4]));

  ok(JSON.stringify(await pg.evaluate(() => [albumOf('LINE_ALBUM_ปลด1 ทริป 42 แจ็ค_261211_3.jpg'), albumOf('IMG_1.jpg')])) === JSON.stringify([{ album: 'ปลด1 ทริป 42 แจ็ค', day: '2026-12-11' }, null]), 'อ่านชื่ออัลบั้ม LINE');
  ok(JSON.stringify(await pg.evaluate(() => doneOf('55190084 12-12-2569 ปลด1 ทริป 500 บาส (2).jpg'))) === JSON.stringify({ meter: '55190084', st: 'ok', unsure: 0, guess: '', day: '2026-12-12', type: 'ปลด1', trip: '500', who: 'บาส' }), 'อ่านชื่อที่ตั้งแล้ว');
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
    const root = mkDir('ใบปลด'), d1 = root.sub('12-12-2569').sub('บาส ปลด1 ทริป 500'), d2 = root.sub('งานเตือน ทริป 300 เดียร์');
    mkFile(d1, 'a.jpg', await jpg(20), T); mkFile(d1, 'b.jpg', await jpg(21), T); mkFile(d1, 'c.JPG', await jpg(22), T);
    mkFile(d2, 'w.jpg', await jpg(23), T);
    mkFile(root, 'LINE_ALBUM_ปลด1 ทริป 42 แจ็ค_261211_1.jpg', await jpg(24), T);
    mkFile(root, '55190048 11-12-2569 ปลด1 ทริป 37 บาส.jpg', await jpg(26), T);
    mkFile(root, 'notes.txt', new Blob(['x']), T);
    window.__root = root; window.__d1 = d1; window.__mk = mkFile; window.__jpg = jpg;
    window.showDirectoryPicker = async () => root;
  });
  await pg.click('text=📁 จัดรูปในคอม');
  await pg.click('text=📁 เลือกโฟลเดอร์ใบปลด');
  await pg.waitForSelector('#goB');
  ok((await pg.$$eval('.sl2 b', e => e.map(x => x.textContent))).join(',') === '5,1,0,0', 'นับรูป: ยังไม่อ่าน 5 · ตั้งชื่อแล้ว 1 · ไม่มั่นใจ 0 · อ่านไม่ออก 0');
  const G = await pg.evaluate(() => PC.groups.map(g => [g.key, g.type, g.trip, g.who, g.day, g.files.length].join('|')));
  ok(G.indexOf('12-12-2569/บาส ปลด1 ทริป 500|ปลด1|500|บาส|2026-12-12|3') >= 0, 'กลุ่มโฟลเดอร์ วันที่+ทริป+คน: ' + G.join(' ; '));
  ok(G.indexOf('งานเตือน ทริป 300 เดียร์|งานเตือน|300|เดียร์|2026-12-10|1') >= 0, 'กลุ่มงานเตือน (วันที่จากไฟล์)');
  ok(G.indexOf(' · อัลบั้ม ปลด1 ทริป 42 แจ็ค|ปลด1|42|แจ็ค|2026-12-11|1') >= 0, 'แยกตามอัลบั้ม LINE');
  ok(/อ่านเลขและเปลี่ยนชื่อ 5 รูป/.test(await pg.textContent('#goB')), 'ปุ่มอ่าน 5 รูป');
  await pg.click('#goB');
  await pg.waitForFunction(() => /ตั้งชื่อแล้ว/.test((document.querySelector('#body') || {}).textContent || '') && !S.busy, null, { timeout: 20000 });
  const names = await pg.evaluate(() => { const o = []; const w = (d, p) => d.kids.forEach((h, n) => h.kind === 'file' ? o.push(p + n) : w(h, p + n + '/')); w(window.__root, ''); return o.sort(); });
  const want = ['12-12-2569/บาส ปลด1 ทริป 500/55190084 12-12-2569 ปลด1 ทริป 500 บาส (2).jpg', '12-12-2569/บาส ปลด1 ทริป 500/55190084 12-12-2569 ปลด1 ทริป 500 บาส.jpg',
    '12-12-2569/บาส ปลด1 ทริป 500/อ่านไม่ออก 12-12-2569 ปลด1 ทริป 500 บาส.jpg', '55190048 11-12-2569 ปลด1 ทริป 37 บาส.jpg', '97143939 11-12-2569 ปลด1 ทริป 42 แจ็ค.jpg',
    '_ข้อมูลรูป (แอปตรวจใบปลด).json', '_ชื่อเดิม (แอปตรวจใบปลด).txt', 'notes.txt', 'งานเตือน ทริป 300 เดียร์/42060452 10-12-2569 งานเตือน ทริป 300 เดียร์.jpg'].sort();
  ok(JSON.stringify(names) === JSON.stringify(want), 'เปลี่ยนชื่อไฟล์ในโฟลเดอร์: ' + names.join(' ; '));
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
  ok(await pg.isVisible('#rv.show') && await pg.evaluate(() => window.__d1.kids.has('อ่านไม่ออก 12-12-2569 ปลด1 ทริป 500 บาส.jpg')), 'เลขไม่ครบ = ไม่บันทึก');
  await pg.keyboard.press('r');
  ok(/rotate\(90deg\)/.test(await pg.getAttribute('#rvImg', 'style')) && (await pg.inputValue('#rvIn')) === '1234', 'กด R = หมุนรูป (ไม่พิมพ์ลงช่อง)');
  await pg.fill('#rvIn', '');
  await pg.click('#rvCh button');
  ok((await pg.inputValue('#rvIn')) === '55190099', 'กดเลขแนะนำ = เติมเลข');
  await pg.fill('#rvIn', '');
  await pg.keyboard.press('Tab');
  ok((await pg.inputValue('#rvIn')) === '55190099' && await pg.evaluate(() => document.activeElement.id === 'rvIn'), 'Tab = ใช้เลขแนะนำ');
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => window.__d1.kids.has('55190099 12-12-2569 ปลด1 ทริป 500 บาส.jpg') && !document.querySelector('#rv.show'));
  ok(!(await pg.evaluate(() => window.__d1.kids.has('อ่านไม่ออก 12-12-2569 ปลด1 ทริป 500 บาส.jpg'))), 'Enter = เปลี่ยนชื่อไฟล์ แล้วปิดเมื่อครบ');
  // ตรวจทีละรูปทั้งโฟลเดอร์: Enter ผ่านรูปที่ถูก · แก้รูปที่ผิด
  await pg.click('.grp:has-text("บาส ปลด1 ทริป 500") >> text=👁️ ตรวจทีละรูป');
  await pg.waitForSelector('#rv.show');
  ok(/1 \/ 3/.test(await pg.textContent('#rvT')), 'ตรวจทั้งโฟลเดอร์ 3 รูป');
  const nm0 = await pg.evaluate(() => [...window.__d1.kids.keys()].sort().join('|'));
  await pg.keyboard.press('Enter');
  ok(/2 \/ 3/.test(await pg.textContent('#rvT')) && nm0 === await pg.evaluate(() => [...window.__d1.kids.keys()].sort().join('|')), 'Enter รูปที่ถูกแล้ว = ไปต่อ ไม่เปลี่ยนชื่อ');
  await pg.fill('#rvIn', '55190071');
  ok(/มีรูปเลขนี้แล้ว/.test(await pg.textContent('#rvC')) === false, 'เลขใหม่ไม่เตือนซ้ำ');
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => /3 \/ 3/.test(document.getElementById('rvT').textContent));
  ok(await pg.evaluate(() => [...window.__d1.kids.keys()].some(k => /^55190071 /.test(k))), 'แก้เลขรูปที่ AI อ่านผิด');
  await pg.keyboard.press('PageUp');
  ok(/2 \/ 3/.test(await pg.textContent('#rvT')), 'PageUp = ย้อนรูป');
  await pg.keyboard.press('Escape');
  ok(!(await pg.isVisible('#rv.show')), 'Esc = ปิด');
  // AI ติดจำกัดต่อนาที → รอแล้วอ่านต่อเอง
  await pg.evaluate(async () => { S.waitScale = 0.01; window.__mk(window.__d1, 'm.jpg', await window.__jpg(27), Date.now()); });
  await pg.click('text=🔄 อ่านโฟลเดอร์ใหม่');
  await pg.waitForSelector('#goB');
  await pg.click('#goB');
  await pg.waitForFunction(() => window.__d1.kids.has('31415926 12-12-2569 ปลด1 ทริป 500 บาส.jpg') && !S.busy, null, { timeout: 15000 });
  ok(MIN.n === 2 && /มั่นใจ\) 1 รูป/.test(await pg.textContent('#body')), 'จำกัดต่อนาที = รอแล้วอ่านต่อเอง');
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
  // รอบ/ทริป: ข้อมูลทดสอบกระโดดวันละทริป (300→37→500) แอปจะแยกเป็นคนละรอบ → เทียบ "ทุกรอบ"
  const cy = await pg.evaluate(() => { const keep = PC.files; const mk = (day, trip, meter) => ({ st: 'ok', type: 'ปลด1', day, trip, meter, dirs: [], name: meter + '.jpg' });
    PC.files = [mk('2026-11-02', '400', '11111111'), mk('2026-11-05', '500', '22222222'), mk('2026-11-12', '900', '1'), mk('2026-11-14', '42', '1'), mk('2026-11-20', '300', '1'),
      mk('2026-12-01', '300', '33333333'), mk('2026-12-01', '400', '44444444'), mk('2026-12-03', '500', '55555555')];
    const C = cycles(), r = { n: C.list.length, starts: C.list.map(c => c.start), late: C.of(PC.files[5]), new4: C.of(PC.files[6]), dec500: C.of(PC.files[7]), nov500: C.of(PC.files[1]) };
    S.inTxt = '55555555\n22222222\n44444444\n33333333\n66666666'; S.cyc = 'last'; S.trip = 'auto'; chkDraw(); check('');
    r.txt = document.getElementById('res').textContent.replace(/\s+/g, ' '); r.scope = S.res.scope; PC.files = keep; S.res = null; S.inTxt = ''; S.cyc = 'all'; chkDraw(); return r; });
  ok(cy.n === 2 && cy.starts.join() === '2026-11-02,2026-12-01' && cy.late === 0 && cy.new4 === 1 && cy.dec500 === 1 && cy.nov500 === 0, 'แบ่งรอบ 400→300 แล้วเริ่มใหม่ (ทริป 300 ส่งช้าวันเดียวกันยังนับรอบเดิม): ' + JSON.stringify(cy).slice(0, 200));
  ok(/ทุกรูปในโฟลเดอร์/.test(cy.scope) && !/รอบ/.test(cy.scope), 'ไม่แบ่งรอบ — บอกว่าเทียบทุกรูปในโฟลเดอร์: ' + cy.scope);
  ok(/เหลือ 1 ราย/.test(cy.txt) && !/รอบก่อน/.test(cy.txt), 'รูปเดือนก่อนในโฟลเดอร์เดียวกันก็นับ (ไม่แบ่งรอบ): ' + cy.txt.slice(0, 120));
  await pg.fill('#inT', '55190084\n55190048\n42060452\n55190091\n12345678');
  await pg.evaluate(async () => { await oneFile(new File(['ลำดับ,เครื่องวัดเลขที่,ชื่อผู้ใช้ไฟ,ที่อยู่,จำนวนเงิน\n1,12345678,นายสมชาย ใจดี,12/3 ซ.สุขุมวิท 5,350'], 'x.csv', { type: 'text/csv' })); });
  await pg.click('text=🔎 ตรวจ >> nth=1');
  await pg.waitForSelector('.sl2');
  ok(/เหลือ 3 ราย ที่ไม่มีรูปใบปลด 1/.test(await pg.textContent('#sumB')), 'สรุปตัวใหญ่: เหลือกี่รายที่ไม่มีรูป');
  ok(/12345678🏠 นายสมชาย ใจดี · 12\/3 ซ.สุขุมวิท 5/.test((await pg.textContent('#res')).replace(/\s+/g, ' ').replace(/ 🏠/g, '🏠')) && !/350/.test(await pg.textContent('#res')), 'บอกชื่อ/ที่อยู่จากไฟล์ใบปลด 2 (ไม่เอาจำนวนเงิน)');
  ok(/มีแค่รูปงานเตือน/.test(await pg.textContent('#res')), 'มีแค่รูปงานเตือน = บอกให้รู้');
  ok(await pg.evaluate(() => /^ใบปลดสาย 2 ที่ไม่มีรูปใบปลด 1: 3 ราย \(จาก 5\)\n👤 เดียร์ — 1 ราย\n1\. 42060452 \(มีแค่รูปงานเตือน\)\n👤 บาส ทริป 500 — 1 ราย\n1\. 55190091\n❓ ยังไม่รู้ผู้ปฏิบัติงาน — 1 ราย\n1\. 12345678 นายสมชาย/.test(S.noTxt)), 'ข้อความคัดลอก/ส่ง LINE แยกตามคน + ชื่อ: ' + await pg.evaluate(() => S.noTxt));
  ok(/👥 สรุปแยกตามผู้ปฏิบัติงาน\/ทริป/.test(await pg.textContent('#res')) && (await pg.$$('.gt tr')).length === 5, 'ตารางสรุปตามคน (เดียร์ · บาส 500 · บาส 37 · ยังไม่รู้)');
  await pg.selectOption('.grp:has-text("ยังไม่รู้ผู้ปฏิบัติงาน") select.own', 'แจ็ค');
  ok(/👤 แจ็ค/.test(await pg.textContent('#res')) && await pg.evaluate(() => S.own['12345678'] === 'แจ็ค' && PD.items['12345678'].who === 'แจ็ค'), 'เลือกคนให้รายที่ยังไม่รู้ = ย้ายไปกลุ่มคนนั้น + จำไว้ในค้างตรวจ');
  ok((await pg.$$eval('.sl2 b', e => e.map(x => x.textContent))).join(',') === '5,2,3', 'ตรวจ: 5 / มีรูป 2 / ไม่มีรูป 3 (งานเตือนไม่นับ)');
  ok(/อาจเป็นรูป 55190099/.test(await pg.textContent('#res')) && /ยังไม่ได้อ่านเลข 1 รูป/.test(await pg.textContent('#res')), 'เลขใกล้เคียง + เตือนรูปที่ยังไม่อ่าน');
  await pg.click('text=✔ ใช่ ใช้เลข 55190091');
  await pg.waitForFunction(() => window.__d1.kids.has('55190091 12-12-2569 ปลด1 ทริป 500 บาส.jpg'));
  await pg.waitForFunction(() => document.querySelector('.sl2 b:nth-child(1)') && [...document.querySelectorAll('.sl2 b')].map(x => x.textContent).join(',') === '5,3,2');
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
  await pg.evaluate(() => { PC.groups.forEach(g => g.on = /บาส ปลด1 ทริป 500/.test(g.key)); });
  await pg.click('#goB');
  await pg.waitForFunction(() => !S.busy && PC.files.some(f => f.x && f.x.part === '1234?6?8'), null, { timeout: 15000 });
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
  await pg.waitForFunction(() => window.__d1.kids.has('12345678 12-12-2569 ปลด1 ทริป 500 บาส.jpg'));
  await pg.waitForFunction(() => !/🔗 รูปใบปลด 1 ที่อ่านไม่ออก/.test(document.getElementById('res').textContent));
  ok(await pg.evaluate(async () => /12345678 12-12-2569/.test(await window.__root.kids.get('_ข้อมูลรูป (แอปตรวจใบปลด).json').blob.text())), 'ยืนยัน = เปลี่ยนชื่อ + ย้ายข้อมูลรูปตามชื่อใหม่');
  const dl = pg.waitForEvent('download');
  await pg.click('text=📊 Excel');
  const d = await dl; const csvT = require('fs').readFileSync(await d.path(), 'utf8');
  ok(/ไม่มีรูปใบปลด 1/.test(csvT) && !/12345678/.test(csvT) && /42060452/.test(csvT), 'ส่งออก Excel');
  // ---- ใบปลด 2 ค้างตรวจ ----
  const pk = await pg.evaluate(() => Object.keys(PD.items));
  ok(pk.length >= 1 && pk.indexOf('42060452') >= 0 && await pg.evaluate(async () => !!window.__root.kids.get('_ใบปลด2 ค้างรูป (แอปตรวจใบปลด).json')), 'รายที่ไม่มีรูป เก็บเข้าค้างตรวจ (ไฟล์ในโฟลเดอร์): ' + pk.join(','));
  await pg.click('button:text-is("ล้าง")');
  ok((await pg.inputValue('#inT')) === '' && /ค้างตรวจ \d+ ราย/.test(await pg.textContent('#pdW')), 'ล้างช่องแล้ว รายการค้างยังอยู่');
  const pm = pk.filter(m => m !== '42060452')[0] || pk[0];
  await pg.evaluate(async (m) => window.__mk(window.__d1, m + ' 12-12-2569 ปลด1 ทริป 500 บาส.jpg', await window.__jpg(30), Date.now()), pm);
  await pg.evaluate(() => pcScan());
  await pg.waitForFunction(() => PC.ready && !PC.scanning);
  await pg.click('#pdB');
  await pg.waitForSelector('#sumB');
  ok((await pg.inputValue('#inT')).split('\n').length === pk.length && /รายการค้างตรวจ/.test(await pg.textContent('#res')), 'กดตรวจรายการค้าง = ใส่เลขให้เอง ไม่ต้องใส่ใหม่');
  ok(/ค้างตรวจที่มีรูปแล้ว 1 ราย/.test(await pg.textContent('#res')) && await pg.evaluate(m => !PD.items[m], pm), 'ได้รูปแล้ว = เอาออกจากค้างตรวจเอง');
  await pg.reload(); await pg.waitForTimeout(400);
  const left = await pg.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('sp_pend') || '{}').items) || {}));
  ok(JSON.stringify(left) === JSON.stringify(pk.filter(m => m !== pm)), 'เปิดแอปใหม่ รายการค้างยังอยู่: ' + left.join(','));
  await pg.click('text=❔ วิธีใช้');
  ok(/บันทึกรูปจาก LINE ลงคอม/.test(await pg.textContent('#body')), 'หน้าวิธีใช้');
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
  // ลำดับการเดาเจ้าของ: MRU ใหม่ชนะการเดาครั้งก่อน · ที่เลือกเองชนะทุกอย่าง · นับรูปอ่านไม่ออกแยกคน · ทริป/คนเดียวกันช่วยจับคู่
  const ow = await pg.evaluate(() => { const keep = { f: PC.files, pd: PD.items, mru: S.mru, own: S.own, to: S.tripOf };
    const mk = (who, trip, meter, st, mru) => ({ st, type: 'ปลด1', day: '2026-12-10', trip, who, meter, dirs: [], name: (meter || 'x') + '.jpg', x: mru ? { mru } : { part: '7777????' } });
    PC.files = [mk('บาส', '500', '70000001', 'ok', 'MRU1'), mk('เดียร์', '500', '', 'bad'), mk('เดียร์', '500', '', 'bad')];
    PD.items = { '70000002': { who: 'แจ็ค', trip: '500', added: '2026-12-01', since: '2026-12-01' }, '70000003': { who: 'แจ็ค', whoSet: 1, trip: '500', added: '2026-12-01', since: '2026-12-01' } };
    S.mru = { '70000002': 'MRU1', '70000003': 'MRU1' }; S.own = {}; S.tripOf = {};
    const r = { list: [{ m: '70000001', hit: [PC.files[0]] }, { m: '70000002', hit: [] }, { m: '70000003', hit: [] }, { m: '77770000', hit: [] }], trip: '500', inC: () => true };
    const G = ownMap(r, {}).groups, w = m => r.list.find(x => x.m === m).own.who, bad = G.filter(g => g.who === 'เดียร์').concat(G.filter(g => !g.who)).map(g => g.bad);
    const ml = S.res; S.res = { list: [{ m: '77770000', hit: [] }, { m: '77779999', hit: [] }] }; const c1 = cands(PC.files[1]).length; S.own['77770000'] = 'เดียร์'; S.tripOf['77770000'] = '500';
    const c2 = (cands(PC.files[1])[0] || {}).why || ''; S.res = ml;
    PC.files = keep.f; PD.items = keep.pd; S.mru = keep.mru; S.own = keep.own; S.tripOf = keep.to;
    return { a: w('70000002'), b: w('70000003'), bad, txt: gTxt(G.find(g => !g.who) || G[0]), c1, c2 }; });
  ok(ow.a === 'บาส', 'MRU ใหม่ชนะการเดาครั้งก่อน: ' + ow.a);
  ok(ow.b === 'แจ็ค', 'ที่เลือกเองชนะ MRU: ' + ow.b);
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
  // รอบอัตโนมัติ: เลือกรอบที่มีรูปตรงกับใบปลด 2 มากที่สุด (ไม่ใช่รอบล่าสุดเสมอ) · ช่องทริปบอกจำนวนรูป
  const ac = await pg.evaluate(() => { const keep = PC.files; const mk = (day, trip, meter) => ({ st: 'ok', type: 'ปลด1', day, trip, meter, who: 'ก็อต', dirs: [], name: meter + '.jpg' });
    PC.files = [mk('2026-12-01', '700', '1'), mk('2026-12-05', '42', '42002732'), mk('2026-12-05', '42', '42021501'), mk('2026-12-12', '400', '2')];
    const CY = cycles(), n = autoCyc(['42002732', '42021501', '9'], CY); S.inTxt = '42002732\n42021501'; S.cyc = null; S.trip = 'auto'; const sel = cySel();
    PC.files = keep; S.inTxt = ''; return { rounds: CY.list.length, n, sel }; });
  ok(/ทริป 42 · 2 รูป/.test(ac.sel) && !/>รอบ</.test(ac.sel), 'ช่องทริปบอกจำนวนรูป ไม่มีช่องรอบ: ' + JSON.stringify([ac.rounds, ac.n]));
  // โฟลเดอร์เดือน → ทริป → คน · รูปที่ตั้งชื่อแล้วถูกย้ายไปทริป/คนอื่น = ยึดโฟลเดอร์ + ปุ่มปรับชื่อ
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
    PC.root = root; PC.groups = []; try { await pcScan(); tab('pc'); } catch (e) { return { err: String(e.stack) }; }
    const f1 = PC.files.find(f => f.meter === '55190084'), f2 = PC.files.find(f => f.meter === '42060452'), r = { t: f1.trip, w: f1.who, fix: f1.fix, fix2: f2.fix, bar: !!document.getElementById('fixB') };
    await pcFixNames(); r.names = Array.from(dd.kids.keys()).join(); r.after = PC.files.filter(f => f.fix).length;
    PC.root = keep.root; PC.files = keep.files; PC.groups = keep.groups; PC.ready = keep.ready; tab(keep.saved); return r; });
  ok(mv.t === '700' && mv.w === 'เดียร์' && mv.fix === 1 && mv.fix2 === 0 && mv.bar, 'รูปถูกย้ายโฟลเดอร์ = ยึดทริป/คนตามโฟลเดอร์: ' + JSON.stringify(mv));
  ok(/^55190084 12-12-2569 ปลด1 ทริป 700 เดียร์\.jpg/.test(mv.names) && mv.after === 0, 'ปุ่มปรับชื่อไฟล์ให้ตรงโฟลเดอร์: ' + mv.names);
  // รายการค้างเป็นของโฟลเดอร์นั้น: เปิดโฟลเดอร์เดือนอื่น (ไม่มีไฟล์ค้าง) = ไม่ยกรายการเดิมมา · เปิดโฟลเดอร์เดิม = กลับมา
  const pmo = await pg.evaluate(async () => { const keep = { r: PC.root, it: PD.items };
    const mk = name => ({ name, getFileHandle: async () => { throw new DOMException('no', 'NotFoundError'); } });
    PC.root = mk('ใบปลด พฤศจิกายน 69'); PD.items = { '77778888': { who: 'บาส', trip: '300', added: '2026-11-28' } }; await pdSave();
    PC.root = mk('ใบปลด ธันวาคม 69'); await pdLoad(); const dec = Object.keys(PD.items).length;
    PC.root = mk('ใบปลด พฤศจิกายน 69'); await pdLoad(); const nov = Object.keys(PD.items).join();
    PC.root = keep.r; PD.items = keep.it; await pdSave(); return { dec, nov }; });
  ok(pmo.dec === 0 && pmo.nov === "77778888", "รายการค้างไม่ข้ามเดือน: " + JSON.stringify(pmo));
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
  ok(un.names.some(n => /^ไม่มั่นใจ 55190084 .*ทริป 500 บาส\.jpg$/.test(n)) && un.names.some(n => /^ไม่มั่นใจ 55190030 /.test(n)) && un.names.some(n => /^42060452 /.test(n)), 'อ่านไม่ตรงกัน/ไม่มั่นใจ = ชื่อ "ไม่มั่นใจ <เลข>": ' + un.names.join(' | '));
  ok(/มั่นใจ\) 1 รูป/.test(un.msg) && /ไม่มั่นใจ 2/.test(un.msg) && un.box === '0,1,2,0', 'สรุปการอ่าน: ' + un.msg + ' / ' + un.box);
  ok(un.hit === '42060452' && /ไม่มีรูป/.test(un.res), 'รูปไม่มั่นใจไม่นับว่ามีรูป: ' + un.hit);
  ok(un.cand.m === '55190084' && /ยังไม่มั่นใจ/.test(un.cand.why), 'จับคู่รูปไม่มั่นใจกับใบปลด 2: ' + JSON.stringify(un.cand));
  ok(un.pre === '55190084' && /ไม่มั่นใจ/.test(un.nt) && /55190064/.test(un.nt) && un.after === 1, 'หน้าตรวจ: ใส่เลขที่ AI อ่านให้ + บอกว่า AI ตัวที่สองอ่านได้อะไร · Enter = ยืนยัน: ' + un.nt.slice(0, 120));
  ok(un.vfBtn && un.d2.some(n => /^42060452 /.test(n)) && un.d2.some(n => /^ไม่มั่นใจ 55190030 /.test(n)), 'ยืนยันรูปเก่าด้วย AI อีกตัว: ' + un.d2.join(' | '));
  // เลือกไฟล์ผ่านปุ่มจริง (เคยพัง: ชื่อคำสั่ง files ชนกับของเบราว์เซอร์) · .xls แบบเก่า · .xls ที่เป็นตารางเว็บ · หัวคอลัมน์ "หมายเลขมิเตอร์"
  const FD = path.join(__dirname, 'files');
  for (const [fn, want, m0, who] of [['old-biff.xls', 200, '55000001', 'เดียร์'], ['web-table.xls', 2, '55190084', ''], ['meter-header.xlsx', 200, '55000001', 'เดียร์']]) {
    await pg.evaluate(() => { S.res = null; S.inTxt = ''; S.own = {}; S.info = {}; tab('chk'); document.getElementById('inT').value = ''; cnt(); });
    await pg.setInputFiles('#fl', path.join(FD, fn));
    await pg.waitForFunction(() => /ได้เลข|ไม่ได้เลข|⚠️/.test(document.getElementById('msg').textContent) || (S.res && S.res.list.length), null, { timeout: 15000 });
    const r = await pg.evaluate(m => ({ n: nums(document.getElementById('inT').value).length, has: nums(document.getElementById('inT').value).indexOf(m) >= 0, who: S.own[m] || '', info: S.info[m] || '' }), m0);
    ok(r.n === want && r.has && r.who === who, 'เลือกไฟล์ ' + fn + ': ' + JSON.stringify(r));
  }
  // รายการค้าง: เลือกดูตามคน/ทริป · ค้นหา · แก้คน/ทริปเอง (แอปไม่เดาทับ)
  const pf = await pg.evaluate(() => { const keep = PD.items; PD.items = { '11112222': { who: 'บาส', trip: '500', added: '2026-12-01' }, '33334444': { who: '', trip: '600', added: '2026-12-01', info: 'นางสมศรี' } };
    PF.who = 'บาส'; const a = pdKeys().join(); PF.who = '*'; PF.trip = '600'; const b = pdKeys().join(); PF.trip = '*'; PF.q = 'สมศรี'; const c = pdKeys().join(); PF.q = '';
    pdSet('33334444', 'who', 'แจ็ค'); pdSet('33334444', 'trip', '700'); const d = PD.items['33334444'], txt = pdTxt();
    PD.items = keep; pdSave(); return { a, b, c, who: d.who, trip: d.trip, set: !!(d.whoSet && d.tripSet), txt }; });
  ok(pf.a === '11112222' && pf.b === '33334444' && pf.c === '33334444', 'กรองรายการค้าง คน/ทริป/ค้นหา: ' + JSON.stringify(pf));
  ok(pf.who === 'แจ็ค' && pf.trip === '700' && pf.set && /แจ็ค ทริป 700/.test(pf.txt), 'แก้คน/ทริปในรายการค้าง');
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
      await Promise.all([rename(fa, '55190084 12-12-2569 ปลด1.jpg'), rename(fb, '55190084 12-12-2569 ปลด1.jpg')]);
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
  // 👥 สรุปแยกตามพนักงานในแท็บจัดรูป
  {
    const w = await pg.evaluate(() => { const mk = (name, st, who, trip, un) => ({ name, st, who, trip, unsure: un ? 1 : 0, dirs: ['900', 'ก๊อต'], x: null });
      const g1 = { key: '900 / ก๊อต', who: 'ก๊อต', trip: '900', type: 'ปลด1', on: true, files: [mk('a.jpg', 'ok', 'ก๊อต', '900'), mk('b.jpg', 'new', '', ''), mk('c.jpg', 'bad', '', '', 1)] };
      const g2 = { key: '700 / บาส', who: 'บาส', trip: '700', type: 'ปลด1', on: true, files: [mk('d.jpg', 'bad', '', '')] };
      const old = { g: PC.groups, f: PC.files }; PC.groups = [g1, g2]; PC.files = g1.files.concat(g2.files); S.pcWho = '';
      document.getElementById('body').innerHTML = '<div id="pcW"></div><div id="grps"></div>'; pcWho(); grpDraw();
      const t = document.getElementById('pcW').innerText, n1 = document.querySelectorAll('#grps .grp').length;
      S.pcWho = 'ก๊อต'; pcWho(); grpDraw(); const n2 = document.querySelectorAll('#grps .grp').length, badge = document.getElementById('grps').innerText;
      PC.groups.forEach(g => g.on = true); g2.files.push(mk('e.jpg', 'new', '', ''));
      const r0 = PC.root, rd0 = PC.ready; PC.root = { name: 'ทดสอบ' }; PC.ready = true; whoOnly('บาส'); const only = [g1.on, g2.on], sel = document.getElementById('whoPick') && document.getElementById('whoPick').value;
      whoSel('ก๊อต', true); const both = [g1.on, g2.on]; whoSel('บาส', false); const off = [g1.on, g2.on]; PC.root = r0; PC.ready = rd0;
      S.pcWho = ''; PC.groups = old.g; PC.files = old.f; return { t, n1, n2, badge, only, sel, both, off }; });
    ok(JSON.stringify([w.only, w.sel, w.both, w.off]) === '[[false,true],"บาส",[true,true],[true,false]]', 'เลือกอ่านเฉพาะพนักงาน (ดรอปดาวน์ + ติ๊กหลายคน): ' + JSON.stringify(w));
    ok(/ก๊อต\s+900\s+3\s+1\s+1\s+-\s+1/.test(w.t) && /บาส\s+700\s+1/.test(w.t), 'ตารางสรุปแยกพนักงาน (ทริป · รูป · ตั้งชื่อแล้ว · ไม่มั่นใจ · ยังไม่อ่าน): ' + JSON.stringify(w.t));
    ok(w.n1 === 2 && w.n2 === 1 && /👤 ก๊อต · ทริป 900/.test(w.badge), 'กดชื่อ = ดูเฉพาะคนนั้น + ป้ายชื่อในโฟลเดอร์: ' + JSON.stringify(w));
  }
  // 🔎 ค้นหารูปจากเลข/ชื่อ + ย้ายโฟลเดอร์แล้วข้อมูลรูปตามมา
  {
    const r = await pg.evaluate(() => { const mk = (name, st, meter, x, extra) => Object.assign({ name, st, meter, who: '', trip: '', unsure: 0, guess: '', dirs: ['900', 'ก๊อต'], x }, extra || {});
      const g = { key: '900 / ก๊อต', who: 'ก๊อต', trip: '900', type: 'ปลด1', day: '2026-12-12', on: true, files: [
        mk('55190084 12-12-2569 ปลด1 ทริป 900 ก๊อต.jpg', 'ok', '55190084', null, { day: '2026-12-12' }),
        mk('ไม่มั่นใจ 55190099.jpg', 'bad', '', null, { unsure: 1, guess: '55190099' }),
        mk('อ่านไม่ออก.jpg', 'bad', '', { part: '7731??42', name: 'สมชาย ใจดี', addr: '12/3 ซ.5' })] };
      const old = { g: PC.groups, f: PC.files, q: S.pcQ }; PC.groups = [g]; PC.files = g.files.slice();
      document.getElementById('body').innerHTML = '<div id="pcQR"></div>';
      const run = q => { S.pcQ = q; pcFind(); return document.getElementById('pcQR').innerText; };
      const o = { a: run('55190084'), b: run('0099'), c: run('77315542'), d: run('สมชาย'), e: run('12345678') };
      PC.groups = old.g; PC.files = old.f; S.pcQ = old.q; return o; });
    ok(/พบ 1 รูป/.test(r.a) && /ก๊อต/.test(r.a) && /ทริป 900/.test(r.a) && /12\/12\/2569/.test(r.a) && /เลขตรง/.test(r.a), 'ค้นเลขเต็ม → เจอรูป + คน ทริป วันที่: ' + JSON.stringify(r.a));
    ok(/AI เดาว่า 55190099/.test(r.b), 'ค้นเลขบางส่วน → เจอรูปไม่มั่นใจ: ' + JSON.stringify(r.b));
    ok(/เลขบางส่วนที่ AI เห็น/.test(r.c) && /สมชาย/.test(r.d) && /ไม่พบ/.test(r.e), 'ค้นจากเลขที่ AI เห็นบางตัว / ชื่อในรูป / ไม่พบ: ' + JSON.stringify([r.c, r.d, r.e]));
  }
  // 🔀 หลายเครื่องใช้โฟลเดอร์เดียวกัน: รวมข้อมูลก่อนบันทึก · บอกว่าใครกำลังอ่าน · เลขซ้ำ · รหัส AI ของแต่ละคน
  {
    const m = await pg.evaluate(async () => {
      const keep = { r: PC.root, meta: PC.meta, mb: PC.metaBase, it: PD.items, b: PD.base }; const files = new Map();
      PC.root = { name: 'งานปลด ธ.ค.69', removeEntry: async n => { files.delete(n); }, getFileHandle: async (n, o) => { let f = files.get(n); if (!f) { if (!(o && o.create)) throw new DOMException('no', 'NotFoundError'); f = { t: '' }; files.set(n, f); }
        return { getFile: async () => new File([f.t], n), createWritable: async () => { let buf = ''; return { write: async x => { buf += x; }, close: async () => { f.t = buf; } }; } }; } };
      // เครื่อง A โหลดตอนมี a,b · เครื่อง B เพิ่ม c และลบ b ลงไฟล์ · เครื่อง A แก้ a และเพิ่ม d → ต้องได้ a(ของA) c d ไม่มี b
      files.set(METAN, { t: JSON.stringify({ a: { part: '1' }, b: { part: '2' } }) });
      PC.meta = await readJson(METAN); PC.metaBase = clone(PC.meta);
      files.get(METAN).t = JSON.stringify({ a: { part: '1' }, c: { part: '3' } });
      PC.meta.a = { part: '1A' }; PC.meta.d = { part: '4' }; PC.metaDirty = 1; await metaSave();
      const meta = JSON.parse(files.get(METAN).t);
      // รายการค้าง: เครื่องอื่นเพิ่มเลข 2 · เครื่องนี้เพิ่มเลข 3 และลบเลข 1
      files.set(PDN, { t: JSON.stringify({ root: 'งานปลด ธ.ค.69', items: { '11111111': { since: '' } } }) });
      PD.items = { '11111111': { since: '' } }; PD.base = clone(PD.items);
      files.get(PDN).t = JSON.stringify({ root: 'งานปลด ธ.ค.69', items: { '11111111': { since: '' }, '22222222': { since: '' } } });
      delete PD.items['11111111']; PD.items['33333333'] = { since: '' }; await pdSave();
      const pd = Object.keys(JSON.parse(files.get(PDN).t).items).sort().join();
      // ใครกำลังอ่าน: ไฟล์ของเครื่องอื่น (สด) = แจ้ง · เก่าเกิน 3 นาที = ไม่แจ้ง · ของเครื่องนี้ = ไม่แจ้ง · เลิกอ่าน = ลบเฉพาะของตัวเอง
      files.set(LOCKN, { t: JSON.stringify({ dev: 'other', who: 'บาส', at: Date.now(), whos: ['บาส'] }) });
      const l1 = !!(await lockRead()) && /บาส กำลังสั่ง AI อ่าน/.test(lockTxt(PC.lock));
      files.get(LOCKN).t = JSON.stringify({ dev: 'other', who: 'บาส', at: Date.now() - 400000 }); const l2 = !(await lockRead());
      await lockWrite(true, ['ก๊อต']); const l3 = !(await lockRead()); await lockWrite(false); const l4 = !files.has(LOCKN);
      files.set(LOCKN, { t: JSON.stringify({ dev: 'other', who: 'บาส', at: Date.now() }) }); await lockWrite(false); const l5 = files.has(LOCKN);
      PC.root = keep.r; PC.meta = keep.meta; PC.metaBase = keep.mb; PD.items = keep.it; PD.base = keep.b; PC.lock = null;
      // เลขซ้ำ: เลขเดียวกันประเภทเดียวกัน 2 รูป = ซ้ำ · ปลด1 + งานเตือน = ไม่ซ้ำ
      const oldF = PC.files; PC.files = [{ st: 'ok', meter: '55190084', type: 'ปลด1' }, { st: 'ok', meter: '55190084', type: 'ปลด1' }, { st: 'ok', meter: '42060452', type: 'ปลด1' }, { st: 'ok', meter: '42060452', type: 'งานเตือน' }];
      const dup = dupMeters().join(); PC.files = oldF;
      return { meta: Object.keys(meta).sort().join() + '|' + meta.a.part, pd, l1, l2, l3, l4, l5, dup };
    });
    ok(m.meta === 'a,c,d|1A', 'บันทึกข้อมูลรูป = รวมกับของเครื่องอื่น ไม่เขียนทับ: ' + m.meta);
    ok(m.pd === '22222222,33333333', 'บันทึกรายการค้าง = รวมกับของเครื่องอื่น: ' + m.pd);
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
    // ปรับชื่อให้ตรงโฟลเดอร์: รูปไม่มั่นใจยังเป็น "ไม่มั่นใจ <เลข>"
    const fu = PC.files.find(f => f.unsure); o.fixPre = !!fu && fu.fix === 1;
    await pcFixNames(); o.fixName = Array.from(dA.kids.keys()).some(n => /^ไม่มั่นใจ 55190084 12-01-2570 ปลด1 ทริป 500 บาส\.jpg$/.test(n)) || Array.from(dA.kids.keys()).join(' | ');
    // คนดูแล้วยืนยัน/พิมพ์เลขเอง = ยืนยันแล้ว (ปุ่มให้ AI อ่านซ้ำจะไม่เปลี่ยนกลับเป็นไม่มั่นใจ) · พิมพ์เลขขึ้นต้นด้วย 0 ได้
    const fz = PC.files.find(f => f.meter === '01234567'); rvOpen([fz]); o.rvPre = $('rvIn').value; await rvSave();
    o.vok = !!(fz.x && fz.x.vok) && !!(PC.meta[mkey(fz)] || {}).vok;
    rvOpen([fu]); $('rvIn').value = '09876543'; await rvSave(); await new Promise(z => setTimeout(z, 200));
    o.typed0 = Array.from(dA.kids.keys()).some(n => /^09876543 12-01-2570 ปลด1 ทริป 500 บาส\.jpg$/.test(n)) && fu.x && fu.x.vok === 1;
    const fb = PC.files.find(f => /^อ่านไม่ออก/.test(f.name)); tab('chk'); S.inTxt = '01112222'; await fixTo(PC.files.indexOf(fb), '01112222');
    o.fixTo = /^01112222 12-01-2570 ปลด1 ทริป 500 บาส\.jpg$/.test(fb.name) && !!fb.x && fb.x.vok === 1;
    o.noReverify = PC.files.filter(f => f.st === 'ok' && !(f.x && (f.x.ok2 || f.x.vok))).length === 0;
    await logFlush(); const mt = JSON.parse(await (await (await root.getFileHandle(METAN)).getFile()).text()); o.metaVok = Object.values(mt).filter(x => x.vok).length === 3;
    PC.root = keep.root; PC.files = keep.files; PC.groups = keep.groups; PC.ready = keep.ready; PC.skip = []; S.res = keep.res; S.inTxt = keep.inTxt; tab(keep.tab);
    return o;
  });
  ok(q.keep && q.clear && q.rename, 'รหัส AI ที่จำไว้ไม่หายเมื่อกดบันทึกตอนใช้รหัสกลาง · รหัสเดิมชื่อใหม่ = ไม่ซ้ำ 2 แถว: ' + JSON.stringify(q));
  ok(q.busySave && q.busyUse && q.busyDel && q.unload && q.unload2, 'กำลังอ่าน: เปลี่ยน/ลบรหัส AI ไม่ได้ · ปิดหน้าต้องถามก่อน: ' + JSON.stringify(q));
  ok(q.btnOff && q.noScan && q.keepOld && q.notReady && q.skip, 'กำลังอ่านห้ามอ่านโฟลเดอร์ใหม่ · ไดรฟ์หลุดไม่ล้างของเดิม · โฟลเดอร์ย่อยเปิดไม่ได้ = บอก: ' + JSON.stringify(q));
  ok(q.zero && q.nums === '01234567,55190084,09876543' && q.ft === '01234567,55190084,42060452|1234567' && q.typed0, 'เลขเครื่องวัดขึ้นต้นด้วย 0 ได้ · เลขเติม 0 จนยาว = 8 ตัวท้าย: ' + JSON.stringify([q.nums, q.ft, q.typed0]));
  ok(q.deepCap, 'AI ไม่ว่างตลอด = ดูใหม่หยุดเอง (ไม่วนไม่รู้จบ): ' + JSON.stringify(q));
  ok(q.fixPre && q.fixName === true, 'ปรับชื่อให้ตรงโฟลเดอร์ ไม่ทิ้ง "ไม่มั่นใจ <เลข>": ' + q.fixName);
  ok(q.rvPre === '01234567' && q.vok && q.fixTo && q.noReverify && q.metaVok, 'คนยืนยัน/พิมพ์เลขเอง = ยืนยันแล้ว (AI อ่านซ้ำไม่เปลี่ยนกลับ): ' + JSON.stringify(q));
  // ---- รอบ 16 ธ.ค.: งานต่อกลับ · รูปหน้าตาเหมือนกัน · วันที่บนรูป · รหัส AI ของทีม ----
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
    await pg.evaluate(() => { tab('pc'); PC.groups.forEach(g => g.on = true); return pcGo(); });
    await pg.waitForFunction(() => !S.busy && PC.files.every(f => f.st !== 'new'), null, { timeout: 20000 });
    const nm3 = await pg.evaluate(() => { const o = []; const w = (d, p) => d.kids.forEach((h, n) => h.kind === 'file' ? (/^_/.test(n) || o.push(p + n)) : w(h, p + n + '/')); w(window.__root3, ''); return o.sort(); });
    ok(nm3.join(';') === '12-12-2569/บาส ต่อกลับ ทริป 500/55190032 12-12-2569 ต่อกลับ ทริป 500 บาส.jpg;12-12-2569/เดียร์ ปลด1 ทริป 600/55190032 12-12-2569 ปลด1 ทริป 600 เดียร์.jpg', 'ตั้งชื่อไฟล์งานต่อกลับ: ' + nm3.join(' ; '));
    const body3 = await pg.textContent('#body');
    ok(/🔌 ต่อกลับ/.test(body3), 'สรุปแยกพนักงานมีช่องต่อกลับ');
    ok(/รูปหน้าตาเหมือนกัน\s*1\s*ชุด/.test(body3), 'เจอรูปเดียวกันที่ใช้กับ 2 งาน: ' + (body3.match(/รูปหน้าตา[^(]*/) || [''])[0]);
    ok(/วันที่บนรูปไม่ตรงวันที่ของโฟลเดอร์\s*2\s*รูป/.test(body3) && /01\/12\/2569/.test(body3), 'เตือนวันที่บนรูปไม่ตรงวันที่ของโฟลเดอร์');
    ok(/ใช้โควตาของ เดียร์/.test(body3), 'บอกว่าใช้โควตาของใคร');
    const meta3 = await pg.evaluate(async () => { const h = await window.__root3.getFileHandle(METAN); return JSON.parse(await (await h.getFile()).text()); });
    const mv = Object.values(meta3);
    ok(mv.length === 2 && mv.every(x => /^[0-9a-f]{64}$/.test(x.ph) && x.stamp === '2026-12-01'), 'บันทึกลายนิ้วมือรูป + วันที่บนรูปลงไฟล์ข้อมูลรูป: ' + JSON.stringify(mv).slice(0, 200));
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
  ok(!errs.length, 'ไม่มี error ในหน้า: ' + errs.join(' | '));
  await br.close();
  console.log((fail ? '❌' : '✅') + ' page: ผ่าน ' + pass + ' · ไม่ผ่าน ' + fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
