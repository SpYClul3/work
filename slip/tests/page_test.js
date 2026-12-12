// ทดสอบหน้าเว็บแอปตรวจรูปใบปลดสาย ในเบราว์เซอร์ (เซิร์ฟเวอร์จำลอง ไม่ต่อ Google จริง)
// ใช้: node slip/tests/page_test.js
const path = require('path');
const { chromium } = require('playwright');
const URL0 = 'file://' + path.join(__dirname, '..', 'index.html');
const API = 'https://script.google.com/macros/s/TEST/exec';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('❌ ' + m); } };

(async () => {
  const br = await chromium.launch();
  const pg = await br.newPage();
  const errs = [], calls = [];
  pg.on('pageerror', e => errs.push(String(e)));
  const rows = [['L1', '11/12/2026, 10:00:00', '2026-12-11', 'ปลด1', '500', 'บาส', '55190084', '', 'อ่านแล้ว', 'F1', 'LINE', ''],
    ['L2', '11/12/2026, 10:01:00', '2026-12-11', 'ปลด1', '500', 'บาส', '', '', 'อ่านไม่ได้', 'F2', 'LINE', 'รูปเบลอ']];
  await pg.route(API, async rt => {
    const b = JSON.parse(rt.request().postData()); calls.push(b);
    let res;
    if (b.key !== '123456') res = { ok: false, badKey: true, needKey: !b.key, error: 'กรุณาใส่รหัสทีม' };
    else if (b.fn === 'info') res = { ok: true, data: { ver: 1, workers: ['บาส', 'เดียร์', 'แจ็ค'], trips: ['500'], ai: true, line: true } };
    else if (b.fn === 'check') res = { ok: true, data: { wait: 0, bad: 1, list: b.args.list.map(m => m === '55190084' ? { m, hit: [rows[0]] } : m === '55190048' ? { m, hit: [], near: [rows[0]] } : { m, hit: [], near: [] }) } };
    else if (b.fn === 'list') res = { ok: true, data: { rows, wait: 0, bad: 1 } };
    else if (b.fn === 'add') res = { ok: true, data: b.args.meta.key === 'dupkey' ? { dup: true } : { id: 'U' + b.args.meta.key } };
    else if (b.fn === 'setKey') res = b.args.key === '24682468' ? { ok: true, data: { ok: true } } : { ok: false, error: 'x' };
    else if (b.fn === 'set') res = { ok: true, data: rows[0] };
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

  // ---- ตรวจใบปลด 2 ----
  await pg.fill('#inT', '55190084\n๕๕๑๙๐๐๔๘ 440012345678\n55190099\n55190084');
  ok(/พบเลขเครื่องวัด 3 เลข/.test(await pg.textContent('#cntT')), 'นับเลข (เลขไทย · ตัด 4400 · ตัดซ้ำ)');
  await pg.click('text=🔎 ตรวจ >> nth=1');
  await pg.waitForSelector('.sl2');
  const nums = await pg.$$eval('.sl2 b', e => e.map(x => x.textContent));
  ok(nums.join(',') === '3,1,2', 'สรุป 3 / มีรูป 1 / ไม่มีรูป 2: ' + nums);
  ok(/อาจเป็นรูป/.test(await pg.textContent('#res')) && /อ่านเลขไม่ได้ 1 รูป/.test(await pg.textContent('#res')), 'เลขใกล้เคียง + เตือนรูปอ่านไม่ได้');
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

  // ---- อัปโหลดโฟลเดอร์ ----
  await pg.click('text=💻 อัปโหลดจากคอม');
  await pg.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 30, 20);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg'));
    const mk = (p, nm) => { const f = new File([b], nm, { type: 'image/jpeg', lastModified: Date.UTC(2026, 11, 10, 5) }); Object.defineProperty(f, 'webkitRelativePath', { value: p + '/' + nm }); return f; };
    const files = [mk('ใบปลด/บาส/ปลด1 ทริป 500', '1.jpg'), mk('ใบปลด/บาส/ปลด1 ทริป 500', '2.jpg'), mk('ใบปลด/เดียร์/เตือน 300', '3.jpg'),
      new File(['x'], 'desktop.ini'), mk('ใบปลด/ไม่รู้', '4.jpg')];
    upPick({ files, value: '' });
  });
  ok(/พบ 4 รูป ใน 3 โฟลเดอร์/.test(await pg.textContent('#upSum')), 'จัดกลุ่มตามโฟลเดอร์: ' + await pg.textContent('#upSum'));
  const gs = await pg.evaluate(() => S.groups.map(g => [g.path, g.type, g.trip, g.who, g.day, g.files.length].join('|')));
  ok(gs[0] === 'ใบปลด/บาส/ปลด1 ทริป 500|ปลด1|500|บาส|2026-12-10|2', 'กลุ่ม 1: ' + gs[0]);
  ok(gs[1] === 'ใบปลด/เดียร์/เตือน 300|งานเตือน|300|เดียร์|2026-12-10|1', 'กลุ่ม 2: ' + gs[1]);
  ok(gs[2].split('|')[2] === '', 'กลุ่มที่ไม่มีทริป: ' + gs[2]);
  await pg.click('#upB');
  await pg.waitForTimeout(300);
  ok(calls.filter(c => c.fn === 'add').length === 0, 'ยังไม่มีทริป = ไม่อัปโหลด');
  await pg.locator('.grp').nth(2).locator('input[type=checkbox]').uncheck();
  ok(/อัปโหลด 3 รูป/.test(await pg.textContent('#upB')), 'ปิดกลุ่มแล้วนับใหม่');
  await pg.click('#upB');
  await pg.waitForFunction(() => /อัปโหลดแล้ว/.test(document.getElementById('upP').textContent), null, { timeout: 15000 });
  const adds = calls.filter(c => c.fn === 'add');
  ok(adds.length === 3, 'ส่ง 3 รูป');
  ok(adds.every(c => /^data:image\/jpeg;base64,/.test(c.args.b64) && /^p[0-9a-f]{40}$/.test(c.args.meta.key)), 'รูป jpeg + รหัสกันซ้ำ');
  const m0 = adds.find(c => /1\.jpg$/.test(c.args.meta.from)).args.meta;
  ok(m0.type === 'ปลด1' && m0.trip === '500' && m0.who === 'บาส' && m0.day === '2026-12-10', 'ข้อมูลรูป: ' + JSON.stringify(m0));
  ok(/อัปโหลดแล้ว 3 รูป/.test(await pg.textContent('#upP')), 'สรุปอัปโหลด');
  // อัปโหลดซ้ำ ได้ key เดิม
  const k2 = await pg.evaluate(async () => { const f = S.groups[0].files[0]; return [await fkey(f, S.groups[0].path), await fkey(f, S.groups[0].path)]; });
  ok(k2[0] === k2[1], 'รหัสกันซ้ำคงที่');

  // ---- รายการรูป ----
  await pg.click('text=📸 รูปใบปลด 1');
  await pg.waitForSelector('.slg');
  ok(/ปลด1 ทริป 500 · บาส — 2 รูป · ⚠️ อ่านไม่ได้ 1/.test(await pg.textContent('#lst')), 'กลุ่มรายการรูป');
  ok((await pg.$$('.slr')).length === 2, 'กลุ่มที่มีรูปอ่านไม่ได้เปิดเอง');
  await pg.click('text=❔ วิธีใช้');
  ok(/บันทึกรูปจาก LINE ลงคอม/.test(await pg.textContent('#body')), 'หน้าวิธีใช้');
  // ---- เปลี่ยนรหัสทีม ----
  pg.on('dialog', d => d.accept());
  await pg.click('#meChip');
  await pg.click('#nkBox summary');
  await pg.fill('#nk1', '24682468'); await pg.fill('#nk2', '2468');
  await pg.click('#nkB');
  ok(/ไม่ตรงกัน/.test(await pg.textContent('#setMsg')), 'รหัสใหม่ 2 ช่องไม่ตรง');
  await pg.fill('#nk2', '24682468');
  await pg.click('#nkB');
  await pg.waitForFunction(() => /เปลี่ยนรหัสทีมแล้ว/.test(document.getElementById('setMsg').textContent));
  ok(await pg.evaluate(() => localStorage.getItem('sp_key')) === '24682468', 'เครื่องนี้ใช้รหัสใหม่ต่อเลย');
  ok(!errs.length, 'ไม่มี error ในหน้า: ' + errs.join(' | '));
  await br.close();
  console.log((fail ? '❌' : '✅') + ' page: ผ่าน ' + pass + ' · ไม่ผ่าน ' + fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
