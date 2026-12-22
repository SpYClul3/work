// ทดสอบแอปคัดงานปลด-ใส่สาย ในเบราว์เซอร์ (เซิร์ฟเวอร์จำลอง ไม่ต่อ Google จริง) · ใช้: node sort/tests/page_test.js
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('❌ ' + m); } };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' ได้ ' + JSON.stringify(a) + ' ควรเป็น ' + JSON.stringify(b));
(async () => {
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1280, height: 900 } }), errs = [], calls = [];
  pg.on('pageerror', e => errs.push(String(e))); pg.on('dialog', d => d.accept());
  await pg.route('https://script.google.com/**', rt => { const b = JSON.parse(rt.request().postData()); calls.push(b);
    rt.fulfill({ contentType: 'application/json', body: JSON.stringify(b.key === '123456' ? { ok: true, tok: 'T', data: { meters: ['55190084', '42060452'], info: { 55190084: 'นายก · 12/3 ซ.สุขุมวิท 5' }, mru: { 55190084: '77420016' } } } : { ok: false, badKey: true, error: 'รหัสทีมไม่ถูกต้อง' }) }); });
  pg.setDefaultTimeout(8000); await pg.goto('file://' + path.join(__dirname, '..', 'index.html'));
  const P = (t, box) => pg.evaluate(([t, b]) => parseText(t, false, b).map(r => r.bad ? 'BAD' : [r.m, r.h, r.trip, r.mru].join('|')), [t, box]);
  const S = (a, b, c, d) => pg.evaluate(x => { const r = sortJobs(parseText(x[0]), parseText(x[1]), parseText(x[2]), x[3]); return Object.assign({ r: Object.fromEntries(r.rows.map(y => [y.m, y.st])), n: Object.fromEntries(r.rows.map(y => [y.m, y.note])) }, r.N); }, [a, b, c || '', d]);

  // อ่านข้อความ
  eq(await P('๕๕๑๙๐๐๘๔ ๑๒/๓'), ['55190084|12/3||'], 'เลขไทย');
  eq(await P('1. 55190084 นายก 12/3 ซอย 5'), ['55190084|12/3||'], 'มีลำดับและชื่อ');
  eq(await P('55190084 45'), ['55190084|45||'], 'บ้านเลขที่ไม่มีทับ');
  eq(await P('55190084 22/12/2569'), ['55190084|||'], 'วันที่ไม่ใช่บ้านเลขที่');
  eq(await P('55190084 22/12/69 99/1'), ['55190084|99/1||'], 'วันที่ปนบ้านเลขที่');
  eq(await P('440012345678 55190084'), ['55190084|||'], 'เลขใบสั่งงาน 12 หลักไม่ใช่เครื่องวัด');
  eq(await P('000000000055190084'), ['55190084|||'], 'เลขเติม 0');
  eq(await P('เครื่องวัดเลขที่ 55190084\nบ้านเลขที่ 12/3'), ['55190084|12/3||'], 'บ้านอยู่คนละบรรทัด');
  eq(await P('55190084 MRU 77420016 ทริป 500 12/3'), ['55190084|12/3|500|77420016'], 'MRU 8 หลักไม่ใช่เครื่องวัด');
  eq(await P('55190084 42060452'), ['55190084|||', '42060452|||'], 'หลายเลขบรรทัดเดียว');
  eq(await P('5519008'), ['BAD'], '7 หลักต้องเตือน');
  eq(await P('ลำดับ\tเครื่องวัดเลขที่\tชื่อ\tบ้านเลขที่\tทริปงาน\tMRU\n1\t55190084\tนายก\t12/3\t500\t77420016\n2\t5519008\tนายข\t1\t500\t'), ['55190084|12/3|500|77420016', 'BAD'], 'ตารางมีหัว');
  const mix = 'เครื่องวัดเลขที่\tบ้านเลขที่\tประเภทงาน\n55190084\t1\tปลด\n55190085\t2\tใส่สาย';
  eq(await P(mix, 'B'), ['55190085|2||'], 'ช่อง 2 เอาเฉพาะใส่สาย'); eq(await P(mix, 'A'), ['55190084|1||'], 'ช่อง 1 เอาเฉพาะปลด');
  eq(await P('55190084 | 12/3 | นายก | ทริป 500 | MRU 77420016'), ['55190084|12/3|500|77420016'], 'แถวมาตรฐาน');

  // กฎคัด
  let r = await S('55190084 12/3\n42060452 7', '55190084 12/3\n55190099 9');
  eq(r.r, { 55190084: 'out', 55190099: 'go', 42060452: 'wait' }, 'กฎหลัก');
  eq((await S('55190084 12/3', '55190084 12/4')).r[55190084], 'chk', 'บ้านไม่ตรง');
  eq((await S('55190084 12/3', '55190084 บ้านเลขที่ 12 / 3')).r[55190084], 'out', 'บ้านเว้นวรรค');
  r = await S('55190084', '55190084 12/3'); ok(r.out === 1 && /อย่างเดียว/.test(r.n[55190084]), 'ไม่มีบ้านเทียบ');
  eq((await S('55190084 12/3', '55190048 12/3')).r[55190048], 'chk', 'สลับหลัก บ้านตรง');
  eq((await S('55190084 12/3', '55190085 12/4')).r, { 55190085: 'go', 55190084: 'wait' }, 'เลขเรียงติดกันคนละบ้าน');
  eq((await S('55190084 12/3', '55190084 12/3', '55190084')).r[55190084], 'go', 'ปลดจริงแล้วห้ามคัดออก');
  eq((await S('55190084 12/3\n55190084 9/9', '55190084 12/3')).r[55190084], 'chk', 'เลขซ้ำบ้านขัดกัน');
  r = await S('55190084 12/3', '55190048 12/3'); const w = r.n[55190048];
  eq((await S('55190084 12/3', '55190048 12/3', '', { 55190048: { s: 'out', w } })).r, { 55190048: 'out' }, 'เลือกเองคัดออก');
  eq((await S('55190084 12/9', '55190084 12/3', '', { 55190084: { s: 'out', w: 'เก่า' } })).r[55190084], 'chk', 'ข้อมูลเปลี่ยน ต้องเลือกใหม่');

  // หน้าจอ: วาง + เลือก + จำไว้
  const paste = (k, t) => pg.evaluate(([k, t]) => { const d = new DataTransfer(); d.setData('text', t); $('t' + k).dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, [k, t]);
  await paste('A', 'เครื่องวัดเลขที่\tบ้านเลขที่\n55190084\t12/3\n55190090\t5\n');
  await paste('B', 'เครื่องวัดเลขที่\tบ้านเลขที่\tชื่อ\n55190084\t12/3\tก\n55190090\t6\tข\n04400099\t9\t<b>ค</b>\n1234567\t1\tง\n');
  eq(await pg.$$eval('.k b', e => e.map(x => x.textContent)), ['1', '1', '1', '0'], 'ตัวเลขสรุป');
  ok(/1<\/b> แถวที่เลขเครื่องวัดไม่ครบ/.test(await pg.innerHTML('#res')), 'เตือนแถวเสีย');
  await paste('B', '55190084 88\n55190090 6'); ok(/^.*55190084 \| 88$/m.test(await pg.inputValue('#tB')), 'เลขซ้ำบ้านใหม่ต้องไม่หายเงียบ');
  await pg.fill('#tB', (await pg.inputValue('#tB')).replace(/55190084 \| 88\n/, '')); await pg.waitForTimeout(400);
  await pg.click('.k.chk'); await pg.click('text=🆓 ใบเดียวกัน เป็นงานฟรี');
  await pg.reload(); eq(await pg.$$eval('.k b', e => e.map(x => x.textContent)), ['1', '0', '2', '0'], 'จำผลหลังโหลดใหม่');
  ok(!(await pg.$('#res td b')), 'ไม่รัน HTML จากข้อมูล');
  const dl = pg.waitForEvent('download'); await pg.click('text=📊 ไฟล์ Excel'); const csv = fs.readFileSync(await (await dl).path(), 'utf8'); ok(/ต้องไปใส่สาย","=""04400099""/.test(csv), 'CSV เก็บ 0 หน้า');
  await pg.evaluate(() => { window.print = () => { }; prn(); }); ok(/04400099/.test(await pg.textContent('#pr')) && !/55190084/.test(await pg.textContent('#pr')), 'พิมพ์เฉพาะที่ต้องไป');

  ok(/ใบปลดที่ไม่มีใบใส่สายออก/.test(await pg.textContent('.k.wait')), 'ชื่อกลุ่มใบปลดไม่มีคู่');
  ok(/งานฟรี/.test(await pg.textContent('.k.out')) && !/คัดออก/.test(await pg.textContent('body > .wrap')), 'ใช้คำว่า งานฟรี');
  // คัดกระดาษ
  await pg.click('text=📄 คัดใบกระดาษ');
  const q = async t => { await pg.fill('#q', t); await pg.press('#q', 'Enter'); return pg.getAttribute('#v', 'class'); };
  eq([await q('0099'), await q('55190084'), await q('99999999'), await q('99')], ['go', 'out', 'chk', ''], 'ผลทีละใบ');
  ok(/ครบทุกใบ/.test(await pg.textContent('#left')), 'นับใบครบ');

  // ไฟล์
  await pg.click('text=🧮 คัดงาน'); await pg.click('text=🗑️ ล้างทั้งหมด');
  const F = path.join(__dirname, '../../slip/tests/files/');
  for (const f of ['meter-header.xlsx', 'old-biff.xls', 'web-table.xls']) { await pg.evaluate(() => clearAll()); await pg.setInputFiles('#fA', F + f); await pg.waitForFunction(() => /✅|⚠️/.test($('mA').textContent)); const t = await pg.textContent('#mA'); console.log(f, t, JSON.stringify((await pg.inputValue('#tA')).slice(0, 160))); ok(/อ่านได้ [1-9]/.test(t), f); }
  await pg.evaluate(() => clearAll());
  const png = { name: 'a.png', mimeType: 'image/png', buffer: fs.readFileSync(path.join(__dirname, '../../icon-32.png')) };
  await pg.setInputFiles('#fB', png); await pg.waitForSelector('#kM.show'); ok(!calls.length, 'ไม่มีรหัส ไม่ส่งรูป');
  await pg.fill('#kIn', '123456'); await pg.click('#kM button.f'); await pg.setInputFiles('#fB', png); await pg.waitForFunction(() => /AI อ่าน/.test($('mB').textContent));
  eq(await pg.inputValue('#tB'), '55190084 | 12/3 | นายก 12/3 ซ.สุขุมวิท 5 |  | MRU 77420016\n42060452\n', 'AI อ่านรูป');
  // วันต่อวัน
  await pg.evaluate(() => { D.day = '2026-1-1'; save(); }); await pg.reload();
  ok(await pg.inputValue('#tB') === '' && /ดูของวันที่ 1\/1\/2569/.test(await pg.textContent('#dayBar')), 'วันใหม่เริ่มว่าง มีปุ่มดูวันก่อน');
  await pg.click('#dayBar button'); ok(/55190084/.test(await pg.inputValue('#tB')) && /กำลังเปิดรายการของวันที่ 1\/1\/2569/.test(await pg.textContent('#dayBar')), 'เปิดของวันก่อน');
  eq(await pg.evaluate(() => { newDay(); return [D.day, /1\/1\/2569/.test(text())]; }), ['2026-1-1', true], 'เปิดของเก่าอยู่ ไม่โดนล้างเอง และพิมพ์ลงวันที่เดิม');
  await pg.click('#dayBar button'); ok(await pg.inputValue('#tB') === '' && await pg.evaluate(() => D.day === day() && prev().day === '2026-1-1'), 'กลับไปวันนี้');
  await pg.fill('#tA', '55190084 1'); await pg.waitForTimeout(400); ok(!(await pg.$('#dayBar button')), 'ใส่งานวันนี้แล้ว ไม่มีปุ่มทับ');
  eq(await pg.evaluate(() => { const o = Date.now, t = h => new Date(2026, 11, 23, h).getTime(); D.day = '2026-12-22'; Date.now = () => t(1); newDay(); const a = !!D.A; Date.now = () => t(5); newDay(); const b = D.day; Date.now = o; return [a, b, D.A]; }), [true, '2026-12-23', ''], 'ตี 1 ยังเป็นวันเดิม · ตี 5 ขึ้นวันใหม่แม้เปิดหน้าค้าง');

  // รายการใหญ่
  const ms = await pg.evaluate(() => { const a = [], b = []; for (let i = 0; i < 2000; i++) { a.push({ m: String(55000000 + i * 7), h: String(i), t: '', trip: '', mru: '' }); b.push({ m: String(55000000 + i * 11), h: String(i), t: '', trip: '', mru: '' }) } const t = performance.now(); sortJobs(a, b, []); return performance.now() - t; }); console.log('2000x2000', Math.round(ms) + ' ms'); ok(ms < 3000, 'เร็วพอ');
  eq(errs, [], 'ไม่มี error');
  // รูปตัวอย่าง
  if (process.env.SHOT) { await pg.evaluate(() => { clearAll(); D.A = '55190084 | 12/3 | นายสมชาย ซ.5 | ทริป 500\n55190090 | 5 | นางสาวแดง | ทริป 500\n47120033 | 88/1 | นายดำ | ทริป 600\n42060452 | 7 | นายเขียว | ทริป 600'; D.B = '55190084 | 12/3 | นายสมชาย ซ.5 | ทริป 500\n55190090 | 6 | นางสาวแดง | ทริป 500\n47120033 | 88/1 | นายดำ | ทริป 600\n96001234 | 101/22 | นายขาว ซ.9 | ทริป 500\n37005511 | 45 | นางฟ้า ซ.2 | ทริป 600'; tab('sort') }); await pg.screenshot({ path: process.env.SHOT + '/pc.png', fullPage: true });
    await pg.click('text=📄 คัดใบกระดาษ'); await q('1234'); await pg.screenshot({ path: process.env.SHOT + '/paper.png' });
    await pg.evaluate(() => prn()); await pg.pdf({ path: process.env.SHOT + '/print.pdf', preferCSSPageSize: true });
    await pg.setViewportSize({ width: 390, height: 800 }); await pg.click('text=🧮 คัดงาน'); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 391), 'จอแคบไม่ล้น'); }
  await br.close(); console.log(`ผ่าน ${pass} · ไม่ผ่าน ${fail}`); process.exit(fail ? 1 : 0);
})();
