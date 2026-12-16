// ทดสอบหน้าแอป (index.html) ต่อกับเซิร์ฟเวอร์จำลอง (client.js + stubs.js) · ใช้: node meter/tests/client.test.js
'use strict';
const assert = require('assert');
const { makeEnv } = require('./stubs');
const { makeClient, tick } = require('./client');
const KEY = 'test-key-1';   // รหัสทีมปลอมสำหรับทดสอบเท่านั้น
let pass = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('ok  -', name); } catch (e) { console.log('FAIL-', name, '\n   ', e && e.stack || e); process.exitCode = 1; } }
function setup(clientOpts) {
  const S = makeEnv(); S.props.TEAM_KEY = KEY;
  const C = makeClient(S, Object.assign({ ls: { mt_key: KEY, mt_me: 'บาส' } }, clientOpts));
  return { S, C };
}
function fill(C, f) { for (const k in f) C.els['f_' + k].value = f[k]; }
const base = { type: 'งานเปลี่ยนมิเตอร์', company: 'ณภัทร', trip: '100', meter: '55012345', newMeter: '66012345', reading: '1', newReading: '0', worker: 'บาส', date: '2026-12-10', status: 'เสร็จแล้ว' };
const queue = C => [...C.idb.queue.values()];
async function boot(C) { await C.run('reload()'); await tick(); }

(async () => {
await t('first contact stores a device token; later requests send it', async () => {
  const { S, C } = setup(); await boot(C);
  const tok = C.ls.get('mt_tok'); assert.ok(tok && S.ctx.tokId_(tok), 'token saved');
  for (let i = 0; i < 25; i++) S.ctx.doPost({ postData: { contents: JSON.stringify({ key: 'bad' + i, fn: 'status' }) } });
  await C.run('reload(true)'); await tick();
  assert.ok(!C.toasts.some(x => /ใส่รหัสทีมผิดหลายครั้ง|โหลดข้อมูลไม่ได้/.test(x)), C.toasts.join(' | '));
});
await t('save while locked out (no token) is queued, not thrown away; sent later', async () => {
  const { S, C } = setup(); 
  for (let i = 0; i < 25; i++) S.ctx.doPost({ postData: { contents: JSON.stringify({ key: 'bad' + i, fn: 'status' }) } });
  await boot(C); fill(C, base); await C.run('save()'); await tick();
  assert.strictEqual(queue(C).length, 1, 'queued'); assert.strictEqual(queue(C)[0].err, undefined);
  delete S.cache.BADKEY; await C.run('flush(true)'); await tick(60);
  assert.strictEqual(queue(C).length, 0); assert.strictEqual(S.ctx.rows_().length, 1);
});
await t('offline edit keeps base; conflict on flush -> failed item with Thai message, server row untouched', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base); await C.run('save()'); await tick();
  const id = S.ctx.rows_()[0].id; await C.run('reload()'); await tick();
  C.run(`editRec('${id}')`); C.els.f_note.value = 'ของเครื่องนี้';
  C.net.online = false; await C.run('save()'); await tick(); C.net.online = true;
  const q = queue(C)[0]; assert.ok(q.args.base, 'base kept'); assert.ok(q.orig && q.orig.type, 'orig kept');
  // someone else edits meanwhile
  const cur = S.ctx.rows_()[0]; const d = Object.assign({}, cur, { isNew: false, base: S.ctx.ver_(cur), customer: 'คนอื่นแก้', keep: [], add: [] });
  assert.strictEqual(JSON.parse(S.ctx.doPost({ postData: { contents: JSON.stringify({ key: KEY, fn: 'save', args: d }) } }).s).ok, true);
  await C.run('flush(true)'); await tick(60);
  const f = queue(C)[0]; assert.ok(f && f.err, 'kept as failed'); assert.ok(/มีคนแก้งานนี้ไปก่อนแล้ว/.test(f.err), f.err);
  assert.strictEqual(S.ctx.rows_()[0].customer, 'คนอื่นแก้'); assert.strictEqual(S.ctx.rows_()[0].note, '');
  // open it: queue entry stays until re-save; merged with latest (other person's field kept)
  await C.run('reload()'); await tick(); await C.run('failOpen(0)'); await tick();
  assert.strictEqual(queue(C).length, 1, 'still queued while editing'); assert.strictEqual(C.els.f_customer.value, 'คนอื่นแก้'); assert.strictEqual(C.els.f_note.value, 'ของเครื่องนี้');
  await C.run('save()'); await tick(60);
  assert.strictEqual(queue(C).length, 0, 'removed after successful re-save');
  const r = S.ctx.rows_()[0]; assert.strictEqual(r.customer, 'คนอื่นแก้'); assert.strictEqual(r.note, 'ของเครื่องนี้');
});
await t('failOpen asks before discarding an unsaved form; "no" keeps form and queue', async () => {
  const { S, C } = setup(); await boot(C);
  await C.run(`iPut('queue','1_MZZZZZZ9',{fn:'save',args:{id:'MZZZZZZ9',isNew:true,meter:'999',type:'งานเปลี่ยนมิเตอร์'},err:'x',ek:'1_MZZZZZZ9'})`); await C.run('mergeQueue()'); await tick();
  fill(C, { meter: 'กำลังกรอก', customer: 'ลูกค้า' }); C.ctx.__ans = false;
  await C.run('failOpen(0)'); await tick();
  assert.ok(C.asks.some(x => /ล้างฟอร์ม/.test(x))); assert.strictEqual(C.els.f_meter.value, 'กำลังกรอก'); assert.strictEqual(queue(C).length, 1);
  C.ctx.__ans = true; await C.run('failOpen(0)'); await tick();
  assert.strictEqual(C.els.f_meter.value, '999'); assert.strictEqual(queue(C).length, 1, 'not deleted on open'); assert.strictEqual(C.run('FIXQ'), '1_MZZZZZZ9');
});
await t('lost reply on a new job: resend with edits after failure updates the same row (no duplicate)', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.net.dropReply = true; await C.run('save()'); await tick();
  assert.strictEqual(S.ctx.rows_().length, 1); assert.strictEqual(queue(C).length, 1);
  await C.run('flush(true)'); await tick(60);
  assert.strictEqual(queue(C).length, 0); assert.strictEqual(S.ctx.rows_().length, 1);
});
await t('lock timeout / busy server -> queued, flush keeps it for later', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  S.locks.script = true; await C.run('save()'); await tick();
  assert.strictEqual(queue(C).length, 1); assert.ok(!queue(C)[0].err);
  await C.run('flush(true)'); await tick(60);
  assert.strictEqual(queue(C).length, 1, 'still waiting'); assert.ok(!queue(C)[0].err, 'not marked failed');
  S.locks.script = false; await C.run('flush(true)'); await tick(60);
  assert.strictEqual(queue(C).length, 0); assert.strictEqual(S.ctx.rows_().length, 1);
});
await t('old server answering "ไม่รู้จักคำสั่ง" -> queued, not failed', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  const real = S.ctx.API_.save; delete S.ctx.API_.save;
  await C.run('save()'); await tick();
  assert.strictEqual(queue(C).length, 1); assert.ok(!queue(C)[0].err);
  S.ctx.API_.save = real; await C.run('flush(true)'); await tick(60);
  assert.strictEqual(queue(C).length, 0);
});
await t('queued remove that fails is kept (not silently dropped)', async () => {
  const { S, C } = setup(); await boot(C);
  await C.run(`iPut('queue','1_del_MAAAAAA1',{fn:'remove',args:{id:'MAAAAAA1',meter:'1'}})`);
  S.ctx.API_.remove = function () { throw new Error('ลบไม่ได้'); };
  await C.run('flush(true)'); await tick(60);
  const q = queue(C); assert.strictEqual(q.length, 1); assert.ok(q[0].err);
  assert.ok(/ลบงาน/.test(C.els.failBan.innerHTML));
});
await t('deleting a job still waiting to send also removes it on the server', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.net.dropReply = true; await C.run('save()'); await tick();   // reached server, reply lost -> queued
  const id = queue(C)[0].args.id; assert.strictEqual(S.ctx.rows_().length, 1);
  await C.run(`delRec('${id}')`); await tick(60);
  assert.strictEqual(S.ctx.rows_().length, 0, 'removed on server'); assert.strictEqual(queue(C).length, 0);
  // offline: remove is queued instead
  fill(C, base); C.net.dropReply = true; await C.run('save()'); await tick();
  const id2 = queue(C)[0].args.id; C.net.online = false; await C.run(`delRec('${id2}')`); await tick(60);
  assert.deepStrictEqual(queue(C).map(x => x.fn), ['remove']); C.net.online = true;
  await C.run('flush(true)'); await tick(60); assert.strictEqual(S.ctx.rows_().length, 0); assert.strictEqual(queue(C).length, 0);
});
await t('re-saving an opened failed item while offline replaces it in the queue (no duplicate, no loss)', async () => {
  const { S, C } = setup(); await boot(C);
  await C.run(`iPut('queue','1_MZZZZZZ9',{fn:'save',args:Object.assign(${JSON.stringify(base)},{id:'MZZZZZZ9',isNew:true,keep:[],add:[]}),err:'x',ek:'1_MZZZZZZ9'})`); await C.run('mergeQueue()'); await tick();
  await C.run('failOpen(0)'); await tick(); C.els.f_note.value = 'แก้แล้ว';
  C.net.online = false; await C.run('save()'); await tick(); C.net.online = true;
  const q = queue(C); assert.strictEqual(q.length, 1); assert.ok(!q[0].err); assert.strictEqual(q[0].args.id, 'MZZZZZZ9'); assert.strictEqual(q[0].args.note, 'แก้แล้ว');
  await C.run('flush(true)'); await tick(60); assert.strictEqual(S.ctx.rows_()[0].note, 'แก้แล้ว');
});
await t('CSV neutralises formula-looking values', async () => {
  const { C } = setup();
  assert.strictEqual(C.run(`csvQ('=HYPERLINK("x")')`), `"'=HYPERLINK(""x"")"`);
  for (const v of ['+1', '-2+3', '@SUM(A1)', '\t=1']) assert.ok(C.run(`csvQ(${JSON.stringify(v)})`).startsWith(`"'`), v);
  assert.strictEqual(C.run(`csvQ('บ้าน 12')`), '"บ้าน 12"');
});
await t('unknown fields from a newer server are kept in records', async () => {
  const { C } = setup(); const r = C.run(`norm({id:'M1',x9:'hello',v:'abc'},1)`);
  assert.strictEqual(r.x9, 'hello'); assert.strictEqual(r.v, 'abc');
});

// ---------- รอบ 2 (16 ธ.ค.) ----------
const DAY = 864e5;
const todayOf = C => C.run('today()');
const other = (S, over) => { const d = Object.assign({ id: 'MOTHER0001', isNew: true, type: 'งานเปลี่ยนมิเตอร์', status: 'เสร็จแล้ว', company: 'สุเทพ', trip: '300', meter: '77012345', newMeter: '88012345', reading: '5', newReading: '0', worker: 'แจ็ค', date: '2026-12-01', keep: [], add: [] }, over || {});
  const r = JSON.parse(S.ctx.doPost({ postData: { contents: JSON.stringify({ key: KEY, fn: 'save', args: d, who: 'แจ็ค' }) } }).s); assert.ok(r.ok, JSON.stringify(r)); return r.data; };
const jpg = 'data:image/jpeg;base64,' + Buffer.from('JPEG-client').toString('base64');

// 1) เปิดแอปค้างข้ามวัน
await t('app left open overnight: empty new form moves to today (clock tick and page becoming visible)', async () => {
  const { S, C } = setup(); await boot(C);
  const d0 = todayOf(C); fill(C, Object.assign({}, base, { date: d0 })); await C.run('save()'); await tick();
  assert.strictEqual(C.els.f_date.value, d0, 'next form starts today');
  C.shift(DAY); const d1 = todayOf(C); assert.notStrictEqual(d1, d0);
  C.run('clock()'); assert.strictEqual(C.els.f_date.value, d1, 'interval clock moves it');
  C.shift(DAY); const d2 = todayOf(C); C.emit('doc:visibilitychange'); await tick();
  assert.strictEqual(C.els.f_date.value, d2, 'becoming visible moves it');
  C.shift(DAY); C.emit('win:pageshow'); assert.strictEqual(C.els.f_date.value, todayOf(C), 'pageshow (back from browser cache) moves it');
});
await t('a past date picked by hand is kept across the day change; the next new job after saving is today again', async () => {
  const { S, C } = setup(); await boot(C);
  fill(C, Object.assign({}, base, { date: '' })); C.run('setDay(-1)'); const y = C.els.f_date.value;
  C.shift(DAY); C.run('clock()'); assert.strictEqual(C.els.f_date.value, y, 'manual date untouched');
  await C.run('save()'); await tick();
  assert.strictEqual(S.ctx.rows_()[0].date, y, 'saved with the picked date'); assert.strictEqual(C.els.f_date.value, todayOf(C), 'kept date = today');
});
await t('half-filled form with the automatic date crosses midnight -> today, with a notice; restored draft too', async () => {
  const { S, C } = setup(); await boot(C);
  C.els.f_meter.value = '55099999'; C.shift(DAY); C.run('clock()');
  assert.strictEqual(C.els.f_date.value, todayOf(C)); assert.ok(C.toasts.some(x => /ขึ้นวันใหม่/.test(x)), C.toasts.join('|'));
  assert.strictEqual(C.els.f_meter.value, '55099999', 'typed data kept');
  // ฟอร์มที่จำไว้ (วันที่ระบบใส่) จากเมื่อวาน → เปิดแอปใหม่วันนี้
  C.run('draftSave(true)'); const dr = JSON.parse(C.ls.get('mt_draft')); dr.f.date = C.run('addDays(today(),-1)'); C.ls.set('mt_draft', JSON.stringify(dr));
  const C2 = makeClient(S, { ls: Object.fromEntries(C.ls) }); await tick(60);
  assert.strictEqual(C2.els.f_meter.value, '55099999'); assert.strictEqual(C2.els.f_date.value, C2.run('today()'));
});
await t('an edit in progress keeps the job date across the day change', async () => {
  const { S, C } = setup(); other(S); await boot(C);
  C.run("editRec('MOTHER0001')"); C.shift(DAY); C.run('clock()');
  assert.strictEqual(C.els.f_date.value, '2026-12-01');
});
// 2) หลังแก้งานเก่า/ของคนอื่น
await t('after editing someone else\'s old job, the next new form uses my own last new job (not the edited one)', async () => {
  const { S, C } = setup(); other(S); await boot(C);
  fill(C, Object.assign({}, base, { company: 'อวจร', trip: '42', date: todayOf(C) })); await C.run('save()'); await tick();
  C.run("editRec('MOTHER0001')"); C.els.f_note.value = 'แก้ของแจ็ค'; await C.run('save()'); await tick();
  assert.strictEqual(S.ctx.rows_().find(r => r.id === 'MOTHER0001').note, 'แก้ของแจ็ค');
  assert.strictEqual(C.els.f_company.value, 'อวจร'); assert.strictEqual(C.els.f_trip.value, '42');
  assert.strictEqual(C.els.f_worker.value, 'บาส'); assert.strictEqual(C.els.f_date.value, todayOf(C));
  assert.strictEqual(JSON.parse(C.ls.get('mt_last')).company, 'อวจร', 'edit does not overwrite my last new job');
});
await t('first edit on a fresh device (no last job) -> next form uses defaults, my name and today', async () => {
  const { S, C } = setup(); other(S); await boot(C);
  C.run("editRec('MOTHER0001')"); C.els.f_note.value = 'x'; await C.run('save()'); await tick();
  assert.strictEqual(C.els.f_company.value, ''); assert.strictEqual(C.els.f_trip.value, ''); assert.strictEqual(C.els.f_worker.value, 'บาส');
  assert.strictEqual(C.els.f_date.value, todayOf(C)); assert.strictEqual(C.ls.get('mt_last'), undefined);
});
// 3) ลบจากรายการเก่า
await t('delete from a stale list: not deleted, clear Thai message, list refreshed', async () => {
  const { S, C } = setup(); const v1 = other(S); await boot(C);
  other(S, { isNew: false, base: v1.v, note: 'เพิ่งแก้' });
  await C.run("delRec('MOTHER0001')"); await tick(60);
  assert.strictEqual(S.ctx.rows_().length, 1, 'still on server'); assert.ok(C.asks.some(x => /ยังไม่ได้ลบ/.test(x)), C.asks.join('|'));
  assert.strictEqual(C.run("DATA.find(x=>x.id==='MOTHER0001').note"), 'เพิ่งแก้', 'reloaded'); assert.strictEqual(queue(C).length, 0);
  await C.run("delRec('MOTHER0001')"); await tick(60); assert.strictEqual(S.ctx.rows_().length, 0, 'fresh list deletes');
});
await t('queued delete (offline) of a job someone edits meanwhile -> kept as failed with Thai message, job not deleted', async () => {
  const { S, C } = setup(); const v1 = other(S); await boot(C);
  C.net.online = false; await C.run("delRec('MOTHER0001')"); await tick(60); C.net.online = true;
  assert.strictEqual(queue(C)[0].args.base, v1.v, 'base sent with the queued delete');
  other(S, { isNew: false, base: v1.v, note: 'แก้ระหว่างนั้น' });
  await C.run('flush(true)'); await tick(60);
  assert.strictEqual(S.ctx.rows_().length, 1); const f = queue(C)[0]; assert.ok(f.err && /ยังไม่ได้ลบ/.test(f.err), f && f.err); assert.strictEqual(f.cf, 1);
  assert.ok(/เปิดดูงาน/.test(C.els.failBan.innerHTML)); assert.ok(!/failRetry/.test(C.els.failBan.innerHTML), 'no blind retry');
  // ลบใหม่จากข้อมูลล่าสุด → สำเร็จ และรายการค้างหายไปด้วย
  await C.run('reload()'); await tick(60); await C.run("delRec('MOTHER0001')"); await tick(60);
  assert.strictEqual(S.ctx.rows_().length, 0); assert.strictEqual(queue(C).length, 0);
});
// 4) เน็ตอ่อน
await t('weak signal: save times out -> queued, button freed; later sent once', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.net.hang = true; const p = C.run('save()'); await tick();
  assert.strictEqual(C.run('BUSY'), true);
  const ms = C.timers.filter(x => !x.done && x.ms >= 25000).map(x => x.ms); assert.strictEqual(ms.length, 1, 'one call timer'); assert.ok(ms[0] >= 25000 && ms[0] < 30000, ms);
  C.fire(25000); await p; await tick(60);
  assert.strictEqual(C.run('BUSY'), false); assert.strictEqual(C.els.saveBtn.disabled, false);
  assert.strictEqual(queue(C).length, 1); assert.ok(C.toasts.some(x => /เน็ตช้า/.test(x)), C.toasts.join('|'));
  C.net.hang = false; await C.run('flush(true)'); await tick(60);
  assert.strictEqual(queue(C).length, 0); assert.strictEqual(S.ctx.rows_().length, 1);
});
await t('weak signal with photos: longer wait; request that actually succeeded is not duplicated on resend', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.run(`PH=[{kind:'new',data:${JSON.stringify(jpg)},label:'',t:Date.now()}]`);
  C.net.hangAfter = 1; const p = C.run('save()'); await tick();
  assert.strictEqual(S.ctx.rows_().length, 1, 'reached the server');
  C.fire(25000); await p; await tick(60); assert.strictEqual(queue(C).length, 1);
  await C.run('flush(true)'); await tick(60);
  assert.strictEqual(queue(C).length, 0); assert.strictEqual(S.ctx.rows_().length, 1);
  assert.strictEqual(Object.values(S.files).filter(f => !f.isFolder && !f.trashed).length, 1, 'one photo');
  assert.strictEqual(C.run("callMs(0,'save')"), 25000); assert.ok(C.run("callMs(2e6,'save')") > 100000, 'photos get more time'); assert.strictEqual(C.run("callMs(1e9,'save')"), 300000); assert.strictEqual(C.run("callMs(100,'list')"), 90000, 'list (big answer) waits longer');
});
await t('a send that times out during flush does not leave the queue stuck', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.net.online = false; await C.run('save()'); await tick(); C.net.online = true;
  C.net.hang = true; const p = C.run('flush(true)'); await tick();
  assert.strictEqual(C.run('FLUSHING'), true); C.fire(25000); await p; await tick(60);
  assert.strictEqual(C.run('FLUSHING'), false); assert.strictEqual(queue(C).length, 1); assert.ok(!queue(C)[0].err, 'kept for later, not failed');
  C.net.hang = false; await C.run('flush(true)'); await tick(60); assert.strictEqual(queue(C).length, 0); assert.strictEqual(S.ctx.rows_().length, 1);
});
// 5) แก้งานที่ยังรอส่ง
await t('queued new job can be opened and edited; it is held while open and replaced (no duplicate, no loss)', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.run(`PH=[{kind:'new',data:${JSON.stringify(jpg)},label:'',t:Date.now()}]`);
  C.net.online = false; await C.run('save()'); await tick(); C.net.online = true;
  const id = queue(C)[0].args.id; assert.strictEqual(C.run(`DATA.find(x=>x.id==='${id}')._q`), 1);
  C.run(`editRec('${id}')`); await tick(60);
  assert.ok(!C.toasts.some(x => /แก้ได้หลังส่งเสร็จ/.test(x))); assert.ok(C.run('FIXQ')); assert.strictEqual(C.els.f_meter.value, base.meter); assert.strictEqual(C.run('PH.length'), 1);
  await C.run('flush(true)'); await tick(60); assert.strictEqual(S.ctx.rows_().length, 0, 'held while open'); assert.strictEqual(queue(C).length, 1);
  C.els.f_note.value = 'แก้ก่อนส่ง'; C.net.online = false; await C.run('save()'); await tick(); C.net.online = true;
  const q = queue(C); assert.strictEqual(q.length, 1); assert.strictEqual(q[0].args.id, id); assert.strictEqual(q[0].args.note, 'แก้ก่อนส่ง'); assert.strictEqual(q[0].args.add.length, 1);
  await C.run('flush(true)'); await tick(60);
  assert.strictEqual(queue(C).length, 0); assert.strictEqual(S.ctx.rows_().length, 1); assert.strictEqual(S.ctx.rows_()[0].note, 'แก้ก่อนส่ง');
  assert.strictEqual(Object.values(S.files).filter(f => !f.isFolder && !f.trashed).length, 1);
});
await t('queued edit of an existing job reopened and saved online keeps its base (no false conflict)', async () => {
  const { S, C } = setup(); other(S); await boot(C);
  C.run("editRec('MOTHER0001')"); C.els.f_note.value = 'ครั้งที่ 1'; C.net.online = false; await C.run('save()'); await tick(); C.net.online = true;
  const b0 = queue(C)[0].args.base; assert.ok(b0);
  C.run("editRec('MOTHER0001')"); await tick(60); assert.strictEqual(C.els.f_note.value, 'ครั้งที่ 1'); assert.strictEqual(C.run('EDIT.v'), b0);
  C.els.f_note.value = 'ครั้งที่ 2'; await C.run('save()'); await tick(60);
  assert.strictEqual(queue(C).length, 0); assert.strictEqual(S.ctx.rows_()[0].note, 'ครั้งที่ 2'); assert.strictEqual(S.ctx.rows_()[0].worker, 'แจ็ค');
});
await t('opening a queued job then cancelling lets the original go out unchanged', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.net.online = false; await C.run('save()'); await tick(); C.net.online = true;
  const id = queue(C)[0].args.id; C.run(`editRec('${id}')`); await tick(60); C.els.f_note.value = 'ไม่เอา';
  C.run('resetForm(true)'); assert.strictEqual(C.run('FIXQ'), '');
  await C.run('flush(true)'); await tick(60); assert.strictEqual(S.ctx.rows_().length, 1); assert.strictEqual(S.ctx.rows_()[0].note, '');
});
await t('deleting a queued job that is open in the form closes the form (it cannot come back on save)', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.net.online = false; await C.run('save()'); await tick();
  const id = queue(C)[0].args.id; C.run(`editRec('${id}')`); await tick(60);
  await C.run(`delRec('${id}')`); await tick(60); C.net.online = true;
  assert.strictEqual(C.run('FIXQ'), ''); assert.strictEqual(C.els.f_meter.value, '');
  await C.run('flush(true)'); await tick(60); assert.strictEqual(S.ctx.rows_().length, 0); assert.strictEqual(queue(C).length, 0);
});
await t('a queued job open in a remembered form (page was closed while editing) is still held from sending', async () => {
  const { S, C } = setup(); await boot(C); fill(C, base);
  C.net.online = false; await C.run('save()'); await tick(); C.net.online = true;
  const id = queue(C)[0].args.id; C.run(`editRec('${id}')`); await tick(60); C.els.f_note.value = 'กำลังแก้'; C.run('draftSave(true)');
  const k = C.run('FIXQ'); assert.strictEqual(JSON.parse(C.ls.get('mt_draft')).fq, k);
  C.run("FIXQ=''"); await C.run('flush(true)'); await tick(60);
  assert.strictEqual(S.ctx.rows_().length, 0, 'not sent while the remembered form holds it');
});
// 8) CSV
await t('CSV: date columns are ISO (YYYY-MM-DD); formula guard still on', async () => {
  const { C } = setup(); const out = []; C.ctx.__dl = out; C.run('download=function(t,n){__dl.push(t)}');
  C.run(`exportCsv([norm({id:'M1',type:'งานเปลี่ยนมิเตอร์',status:'นัดใหม่',date:'2026-12-16',appt:'2026-12-20',note:'=1+1',meter:'5501'})],'x')`);
  const row = out[0].split('\r\n')[1]; assert.ok(row.includes('"2026-12-16","2026-12-20"'), row); assert.ok(row.includes(`"'=1+1"`), row); assert.ok(!/ธ\.ค\./.test(row));
  C.run(`DATA=[norm({id:'M1',type:'งานเปลี่ยนมิเตอร์',status:'เสร็จแล้ว',date:today(),company:'ณภัทร',trip:'100',meter:'1'})];RSEL='all'`);
  C.run('exportReport()'); assert.ok(out[1].includes('"' + C.run('today()') + '"'), 'daily section ISO');
});
console.log(pass + ' passed');
})();
