// ทดสอบเซิร์ฟเวอร์ (apps-script/Code.gs) ด้วย Google Apps Script จำลอง (stubs.js) · ใช้: node meter/tests/test.js
'use strict';
const assert = require('assert');
const { makeEnv } = require('./stubs');
let pass = 0;
function t(name, fn) { try { fn(); pass++; console.log('ok  -', name); } catch (e) { console.log('FAIL-', name, '\n   ', e && e.stack || e); process.exitCode = 1; } }

const KEY = 'test-key-1';   // รหัสทีมปลอมสำหรับทดสอบเท่านั้น
function env() { const E = makeEnv(); E.props.TEAM_KEY = KEY; return E; }
function post(E, body) { return JSON.parse(E.ctx.doPost({ postData: { contents: JSON.stringify(body) } }).s); }
const img = s => 'data:image/jpeg;base64,' + Buffer.from('JPEG-' + s).toString('base64');
function job(over) {
  return Object.assign({ id: 'MTEST0001', isNew: true, type: 'งานเปลี่ยนมิเตอร์', status: 'เสร็จแล้ว', company: 'ณภัทร', trip: '100', order: '', meter: '55012345',
    reading: '100', newMeter: '66012345', newReading: '0', size: '', phase: '', customer: 'ก', house: '1/2', phone: '', worker: 'บาส',
    date: '2026-12-10', appt: '', note: '', keep: [], add: [] }, over || {});
}
function save(E, d, tok) { return post(E, { key: KEY, tok, fn: 'save', args: d, who: 'บาส' }); }
const rowCount = E => E.sheets['งานเปลี่ยนมิเตอร์'].getLastRow() - 1;
const liveFiles = E => Object.values(E.files).filter(f => !f.isFolder && !f.trashed);

// ---------- รหัสทีม / บัตรเครื่อง ----------
t('empty key is not counted', () => {
  const E = env(); const r = E.ctx.checkKey_('', '');
  assert.strictEqual(r.needKey, true); assert.strictEqual(E.cache.BADKEY, undefined);
});
t('correct key without token -> success and a token is issued', () => {
  const E = env(); const r = post(E, { key: KEY, fn: 'status', args: {} });
  assert.strictEqual(r.ok, true); assert.ok(/^[0-9a-f]{32}\.[A-Za-z0-9_-]{43}$/.test(r.tok), r.tok);
  assert.ok(E.ctx.tokId_(r.tok)); assert.ok(E.props.DEVICE_SECRET);
  const r2 = post(E, { key: KEY, tok: r.tok, fn: 'status', args: {} });
  assert.strictEqual(r2.ok, true); assert.strictEqual(r2.tok, undefined, 'no new token when the old one is valid');
});
t('tampered / foreign tokens are rejected', () => {
  const E = env(); const tok = post(E, { key: KEY, fn: 'status' }).tok;
  const bad = tok.slice(0, -1) + (tok.slice(-1) === 'A' ? 'B' : 'A');
  assert.strictEqual(E.ctx.tokId_(bad), ''); assert.strictEqual(E.ctx.tokId_('x.y'), ''); assert.strictEqual(E.ctx.tokId_(undefined), '');
  const E2 = env(); assert.strictEqual(E2.ctx.tokId_(tok), '', 'token from another deployment secret');
});
t('lockout: 20 wrong keys block tokenless requests, even with the correct key', () => {
  const E = env();
  for (let i = 0; i < 20; i++) assert.strictEqual(post(E, { key: 'nope' + i, fn: 'status' }).badKey, true);
  assert.strictEqual(E.cache.BADKEY, '20');
  const r = post(E, { key: KEY, fn: 'status' });
  assert.strictEqual(r.ok, false); assert.strictEqual(r.locked, true);
});
t('lockout: correct key + valid token is never blocked', () => {
  const E = env(); const tok = post(E, { key: KEY, fn: 'status' }).tok;
  for (let i = 0; i < 30; i++) post(E, { key: 'nope' + i, fn: 'status' });
  const r = post(E, { key: KEY, tok, fn: 'status' });
  assert.strictEqual(r.ok, true, JSON.stringify(r));
  // while locked: wrong key with a valid token is still just "wrong", correct key still passes
  assert.strictEqual(post(E, { key: 'x', tok, fn: 'status' }).badKey, true);
  assert.strictEqual(post(E, { key: KEY, tok, fn: 'status' }).ok, true);
});
t('token holder guessing: 20 wrong keys on one token -> that token falls back to the shared lockout', () => {
  const E = env(); const tok = post(E, { key: KEY, fn: 'status' }).tok, id = E.ctx.tokId_(tok);
  for (let i = 0; i < 20; i++) post(E, { key: 'g' + i, tok, fn: 'status' });
  assert.strictEqual(E.cache['BADKEY_T_' + id], '20'); assert.strictEqual(E.cache.BADKEY, undefined, 'token failures do not lock everyone');
  assert.strictEqual(post(E, { key: KEY, tok, fn: 'status' }).ok, true, 'shared counter not locked -> still ok');
  for (let i = 0; i < 20; i++) post(E, { key: 'h' + i, fn: 'status' });
  const r = post(E, { key: KEY, tok, fn: 'status' });
  assert.strictEqual(r.locked, true, 'over-used token + shared lockout -> locked');
  const other = E.ctx.tokMake_();   // another (honest) device keeps working
  assert.strictEqual(post(E, { key: KEY, tok: other, fn: 'status' }).ok, true);
});
t('counter lock busy -> retry (not counted, not locked)', () => {
  const E = env(); E.locks.doc = true;
  const r = E.ctx.checkKey_('wrong', '');
  assert.strictEqual(r.retry, true); assert.strictEqual(E.cache.BADKEY, undefined);
  E.locks.doc = false;
});
t('unknown command -> unknownFn flag (client queues it)', () => {
  const E = env(); const r = post(E, { key: KEY, fn: 'nope' });
  assert.strictEqual(r.ok, false); assert.strictEqual(r.unknownFn, true); assert.ok(r.tok);
});
t('write lock busy -> retry flag', () => {
  const E = env(); E.locks.script = true;
  const r = post(E, { key: KEY, fn: 'remove', args: { id: 'MX123456' } });
  assert.strictEqual(r.ok, false); assert.strictEqual(r.retry, true);
  E.locks.script = false;
});

// ---------- บันทึก / กันแก้ทับ ----------
t('new job saves with photos; identical resend is a no-op (no duplicate row/photo)', () => {
  const E = env(); const d = job({ add: [{ data: img('a') }, { data: img('b') }] });
  const r1 = save(E, d); assert.strictEqual(r1.ok, true, JSON.stringify(r1));
  assert.strictEqual(rowCount(E), 1); assert.strictEqual(liveFiles(E).length, 2);
  const r2 = save(E, d); assert.strictEqual(r2.ok, true, JSON.stringify(r2));
  assert.strictEqual(rowCount(E), 1); assert.strictEqual(liveFiles(E).length, 2, 'no re-upload');
  assert.strictEqual(r2.data.v, r1.data.v);
});
t('re-sent "new" job with changed fields is applied as an update (item 8)', () => {
  const E = env(); save(E, job({ add: [{ data: img('a') }] }));
  const r = save(E, job({ note: 'แก้แล้ว', add: [{ data: img('a') }, { data: img('c') }] }));
  assert.strictEqual(r.ok, true, JSON.stringify(r)); assert.strictEqual(r.data.note, 'แก้แล้ว');
  assert.strictEqual(rowCount(E), 1); assert.strictEqual(r.data.photos.split(',').length, 2); assert.strictEqual(liveFiles(E).length, 2);
});
t('re-sent "new" job after someone else edited it -> conflict, nothing overwritten', () => {
  const E = env(); const v1 = save(E, job()).data;
  const v2 = save(E, job({ isNew: false, base: v1.v, note: 'คนอื่นแก้' })).data;
  const r = save(E, job({ note: 'ของเครื่องนี้' }));
  assert.strictEqual(r.ok, false); assert.strictEqual(r.conflict, true); assert.ok(/มีคนแก้ไข/.test(r.error));
  assert.strictEqual(E.ctx.rows_()[0].note, 'คนอื่นแก้'); assert.ok(v2.edited);
});
t('edit with current base works; stale base -> conflict (item 2)', () => {
  const E = env(); const v1 = save(E, job()).data;
  const ok = save(E, job({ isNew: false, base: v1.v, note: 'A' }));
  assert.strictEqual(ok.ok, true);
  const stale = save(E, job({ isNew: false, base: v1.v, note: 'B' }));
  assert.strictEqual(stale.ok, false); assert.strictEqual(stale.conflict, true);
  assert.strictEqual(E.ctx.rows_()[0].note, 'A');
});
t('stale base retry of my own already-saved edit is accepted (lost reply)', () => {
  const E = env(); const v1 = save(E, job()).data;
  const d = job({ isNew: false, base: v1.v, note: 'A', add: [{ data: img('p') }] });
  assert.strictEqual(save(E, d).ok, true); const n = liveFiles(E).length;
  const again = save(E, d); assert.strictEqual(again.ok, true, JSON.stringify(again));
  assert.strictEqual(liveFiles(E).length, n, 'photo not uploaded twice');
});
t('stale base never trashes photos added by someone else; conflict uploads nothing', () => {
  const E = env(); const v1 = save(E, job({ add: [{ data: img('mine') }] })).data;
  const mine = v1.photos;
  const other = save(E, job({ isNew: false, base: v1.v, keep: [mine], add: [{ data: img('theirs') }] })).data;
  const before = liveFiles(E).length;
  const r = save(E, job({ isNew: false, base: v1.v, keep: [mine], add: [{ data: img('new') }], note: 'x' }));
  assert.strictEqual(r.conflict, true); assert.strictEqual(liveFiles(E).length, before, 'no upload, no trash');
  assert.strictEqual(E.ctx.rows_()[0].photos, other.photos);
});
t('legacy queued edit without base keeps photos it does not know about', () => {
  const E = env(); const v1 = save(E, job({ add: [{ data: img('a') }] })).data;
  const v2 = save(E, job({ isNew: false, base: v1.v, keep: [v1.photos], add: [{ data: img('b') }] })).data;
  const r = save(E, job({ isNew: false, base: '', keep: [v1.photos], note: 'old client' })).data;
  assert.strictEqual(r.photos, v2.photos); assert.strictEqual(liveFiles(E).length, 2);
});
t('removing a photo with a current base trashes it', () => {
  const E = env(); const v1 = save(E, job({ add: [{ data: img('a') }, { data: img('b') }] })).data;
  const [a, b] = v1.photos.split(',');
  const r = save(E, job({ isNew: false, base: v1.v, keep: [a] })).data;
  assert.strictEqual(r.photos, a); assert.strictEqual(E.files[b].trashed, true);
});
t('fields an older app does not send keep their old value (item 10)', () => {
  const E = env(); const v1 = save(E, job({ customer: 'สมชาย', phone: '0812345678' })).data;
  const d = job({ isNew: false, base: v1.v, note: 'n' }); delete d.customer; delete d.phone;
  const r = save(E, d).data; assert.strictEqual(r.customer, 'สมชาย'); assert.strictEqual(r.phone, '0812345678');
});
t('row is found again under the lock after uploads (item 4)', () => {
  const E = env();
  save(E, job({ id: 'MAAAAAA1' })); const b = save(E, job({ id: 'MBBBBBB2', meter: '77' })).data;
  const sh = E.sheets['งานเปลี่ยนมิเตอร์'], real = E.ctx.photoDir_;
  E.ctx.photoDir_ = function (dt) { const f = real(dt); return { createFile(bl) { if (sh.getLastRow() === 3) sh.deleteRow(2); return f.createFile(bl); }, getFilesByName: n => f.getFilesByName(n), getId: () => f.getId() }; };
  const r = save(E, job({ id: 'MBBBBBB2', meter: '77', isNew: false, base: b.v, note: 'หลังลบแถว', add: [{ data: img('z') }] }));
  E.ctx.photoDir_ = real;
  assert.strictEqual(r.ok, true, JSON.stringify(r));
  const rows = E.ctx.rows_(); assert.strictEqual(rows.length, 1); assert.strictEqual(rows[0].id, 'MBBBBBB2'); assert.strictEqual(rows[0].note, 'หลังลบแถว');
});
t('photo upload happens outside the script lock; busy lock afterwards -> retry + uploads cleaned up', () => {
  const E = env(); let heldDuringUpload = null; const real = E.ctx.photoDir_;
  E.ctx.photoDir_ = function (dt) { const f = real(dt); return { createFile(bl) { heldDuringUpload = E.locks.script; E.locks.script = true; return f.createFile(bl); }, getFilesByName: n => f.getFilesByName(n), getId: () => f.getId() }; };
  const r = save(E, job({ add: [{ data: img('q') }] }));
  E.ctx.photoDir_ = real; E.locks.script = false;
  assert.strictEqual(heldDuringUpload, false, 'lock not held while uploading');
  assert.strictEqual(r.ok, false); assert.strictEqual(r.retry, true);
  assert.strictEqual(liveFiles(E).length, 0, 'uploaded file trashed'); assert.strictEqual(rowCount(E), 0);
});
t('edit of a job that no longer exists -> not found (not retry)', () => {
  const E = env(); const r = save(E, job({ isNew: false, base: 'x' }));
  assert.strictEqual(r.ok, false); assert.ok(!r.retry && !r.conflict); assert.ok(/ไม่พบ/.test(r.error));
});
t('VER bumped', () => { const E = env(); assert.ok(E.ctx.VER >= 5); });

// ---------- รอบ 2 (16 ธ.ค.) ----------
const remove = (E, args) => post(E, { key: KEY, fn: 'remove', args, who: 'บาส' });
t('remove with the current version deletes the row and its photos', () => {
  const E = env(); const v1 = save(E, job({ add: [{ data: img('a') }] })).data;
  const r = remove(E, { id: v1.id, base: v1.v });
  assert.strictEqual(r.ok, true, JSON.stringify(r)); assert.strictEqual(rowCount(E), 0); assert.strictEqual(liveFiles(E).length, 0);
});
t('remove from a stale list (someone edited after) -> conflict, row and photos kept', () => {
  const E = env(); const v1 = save(E, job({ add: [{ data: img('a') }] })).data;
  const v2 = save(E, job({ isNew: false, base: v1.v, keep: [v1.photos], note: 'คนอื่นเพิ่งแก้' })).data;
  const r = remove(E, { id: v1.id, base: v1.v });
  assert.strictEqual(r.ok, false); assert.strictEqual(r.conflict, true); assert.ok(/มีคนแก้ไข/.test(r.error) && /ยังไม่ได้ลบ/.test(r.error), r.error);
  assert.strictEqual(rowCount(E), 1); assert.strictEqual(E.ctx.rows_()[0].note, 'คนอื่นเพิ่งแก้'); assert.strictEqual(liveFiles(E).length, 1);
  assert.strictEqual(remove(E, { id: v1.id, base: v2.v }).ok, true, 'fresh version deletes'); assert.strictEqual(rowCount(E), 0);
});
t('remove without base (older app / queued before update) still deletes; missing row -> gone', () => {
  const E = env(); const v1 = save(E, job()).data;
  save(E, job({ isNew: false, base: v1.v, note: 'x' }));
  assert.strictEqual(remove(E, { id: v1.id }).ok, true); assert.strictEqual(rowCount(E), 0);
  const g = remove(E, { id: v1.id, base: 'abc' }); assert.strictEqual(g.ok, true); assert.strictEqual(g.data.gone, true);
});
t('timed-out new job resent while the first request is still running -> one row, no extra photos, no conflict', () => {
  const E = env(); const d = job({ add: [{ data: img('a') }, { data: img('b') }] });
  const real = E.ctx.photoDir_; let first = null;
  // คำขอแรก (ที่เครื่องหมดเวลาไปแล้ว) ทำเสร็จระหว่างที่คำขอส่งซ้ำกำลังอัปโหลดรูป
  E.ctx.photoDir_ = function (dt) { const f = real(dt); return { createFile(bl) { if (!first) { E.ctx.photoDir_ = real; first = save(E, d); } return f.createFile(bl); }, getFilesByName: n => f.getFilesByName(n), getId: () => f.getId() }; };
  const again = save(E, d); E.ctx.photoDir_ = real;
  assert.strictEqual(first && first.ok, true, JSON.stringify(first)); assert.strictEqual(again.ok, true, JSON.stringify(again));
  assert.strictEqual(rowCount(E), 1); assert.strictEqual(liveFiles(E).length, 2, 'resend uploads trashed');
  assert.strictEqual(E.ctx.rows_()[0].photos, first.data.photos, 'first request photos kept'); assert.strictEqual(again.data.v, first.data.v);
});
t('timed-out edit resent while the first is still running -> accepted, not a false conflict', () => {
  const E = env(); const v1 = save(E, job()).data;
  const d = job({ isNew: false, base: v1.v, note: 'แก้ตอนเน็ตช้า', add: [{ data: img('p') }] });
  const real = E.ctx.photoDir_; let first = null;
  E.ctx.photoDir_ = function (dt) { const f = real(dt); return { createFile(bl) { if (!first) { E.ctx.photoDir_ = real; first = save(E, d); } return f.createFile(bl); }, getFilesByName: n => f.getFilesByName(n), getId: () => f.getId() }; };
  const again = save(E, d); E.ctx.photoDir_ = real;
  assert.strictEqual(first.ok, true); assert.strictEqual(again.ok, true, JSON.stringify(again));
  assert.strictEqual(rowCount(E), 1); assert.strictEqual(liveFiles(E).length, 1); assert.strictEqual(E.ctx.rows_()[0].note, 'แก้ตอนเน็ตช้า');
});
t('identical resend after a timeout that had succeeded is a no-op (same id)', () => {
  const E = env(); const d = job({ add: [{ data: img('z') }] }); const a = save(E, d).data;
  for (let i = 0; i < 3; i++) { const r = save(E, d); assert.strictEqual(r.ok, true); assert.strictEqual(r.data.v, a.v); }
  assert.strictEqual(rowCount(E), 1); assert.strictEqual(liveFiles(E).length, 1);
});
t('server VER matches the app APP_VER', () => {
  const E = env(); const html = require('fs').readFileSync(require('path').join(require('./stubs').DIR, 'index.html'), 'utf8');
  const m = /const APP_VER=(\d+);/.exec(html); assert.ok(m); assert.strictEqual(+m[1], E.ctx.VER); assert.ok(E.ctx.VER >= 6);
});
console.log(pass + ' passed');
