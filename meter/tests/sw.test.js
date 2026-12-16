'use strict';
// ทดสอบ sw.js (ตัวช่วยเปิดแอปตอนเน็ตไม่ดี) ด้วย caches/fetch ปลอม · ใช้: node meter/tests/sw.test.js
const assert = require('assert');
const vm = require('vm'), fs = require('fs'), path = require('path');
const { DIR } = require('./stubs');
const SRC = fs.readFileSync(path.join(DIR, 'sw.js'), 'utf8');
let pass = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('ok  -', name); } catch (e) { console.log('FAIL-', name, '\n   ', e && e.stack || e); process.exitCode = 1; } }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ORIGIN = 'https://spyclul3.github.io', SCOPE = ORIGIN + '/work/meter/';

function mkResp(body, ok) { const r = { ok: ok !== false, status: ok === false ? 500 : 200, body, clone() { return mkResp(body, ok); } }; return r; }
function makeSW(opts) {
  opts = opts || {};
  const store = {};   // ชื่อแคช → Map(url → resp)
  const key = r => (typeof r === 'string' ? new URL(r, SCOPE).href : r.url);
  const cacheObj = name => { const m = store[name] || (store[name] = new Map()); return {
    put: async (r, res) => { m.set(key(r), res); }, addAll: async list => { for (const u of list) { const res = await net(key(u)); if (!res.ok) throw new Error('bad'); m.set(key(u), res); } } }; };
  const lis = {};
  const net = async url => { const h = opts.net && opts.net(url); if (h === 'fail') throw new TypeError('Failed to fetch'); if (h && h.then) return h; return mkResp('NET:' + url); };
  const ctx = {
    console, URL, Promise, setTimeout, Response: { error: () => ({ ok: false, error: true }) },
    location: new URL(SCOPE + 'sw.js'),
    caches: { open: async n => cacheObj(n), keys: async () => Object.keys(store), delete: async n => delete store[n],
      match: async (r, o) => { let u = key(r); if (o && o.ignoreSearch) u = u.split('?')[0]; for (const n in store) { if (store[n].has(u)) return store[n].get(u); } return undefined; } },
    fetch: r => net(key(r)),
    self: { addEventListener: (t, f) => { lis[t] = f; }, skipWaiting() {}, clients: { claim: async () => {} } }
  };
  vm.createContext(ctx);
  vm.runInContext(SRC.replace(/const WAIT=\d+;/, 'const WAIT=' + (opts.wait || 60) + ';'), ctx, { filename: 'sw.js' });
  const fetchEv = (url, mode) => { const waits = []; let resp; const r = { method: 'GET', url: new URL(url, SCOPE).href, mode: mode || 'cors' };
    lis.fetch({ request: r, respondWith: p => { resp = Promise.resolve(p); }, waitUntil: p => waits.push(p) });
    return { resp, done: () => Promise.all(waits) }; };
  const install = async () => { const w = []; lis.install({ waitUntil: p => w.push(p) }); await Promise.all(w); };
  return { store, fetchEv, install, ctx };
}

(async () => {
await t('cache number is above main\'s meter-v19 and the wait is about 3 seconds', async () => {
  const n = +/const C='meter-v(\d+)'/.exec(SRC)[1]; assert.ok(n >= 20, n);
  assert.ok(/const WAIT=3000;/.test(SRC));
});
await t('install precaches the iPhone barcode scanner files that exist in meter/lib', async () => {
  const S = makeSW(); await S.install();
  const urls = [...Object.values(S.store)[0].keys()];
  for (const f of ['lib/barcode-detector.js', 'lib/zxing_reader.wasm']) {
    assert.ok(fs.existsSync(path.join(DIR, f)), f + ' exists'); assert.ok(urls.includes(SCOPE + f), f + ' precached');
  }
  // index.html โหลดไฟล์ wasm จากที่อยู่เดียวกัน
  const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
  assert.ok(html.includes("s.src='lib/barcode-detector.js'") && html.includes("new URL('lib/zxing_reader.wasm',location.href)"));
});
await t('scanner files failing to download do not stop the main files from being cached', async () => {
  const S = makeSW({ net: u => /lib\//.test(u) ? 'fail' : null }); await S.install();
  const urls = [...Object.values(S.store)[0].keys()]; assert.ok(urls.includes(SCOPE), 'app page cached'); assert.ok(!urls.some(u => /lib\//.test(u)));
});
await t('slow network: cached page is served after the wait, the new file still lands in the cache', async () => {
  let release; const slow = new Promise(r => { release = () => r(mkResp('NEW')); });
  let on = false; const S = makeSW({ net: u => on && u === SCOPE ? slow : null }); await S.install(); on = true;
  Object.values(S.store)[0].set(SCOPE, mkResp('OLD'));
  const t0 = Date.now(); const ev = S.fetchEv(SCOPE, 'navigate'); const res = await ev.resp;
  assert.strictEqual(res.body, 'OLD'); assert.ok(Date.now() - t0 < 1000, 'did not wait for the network');
  release(); await ev.done(); assert.strictEqual(Object.values(S.store)[0].get(SCOPE).body, 'NEW', 'updated in background');
});
await t('fast network wins over the cache; offline falls back to the cache; nothing cached -> waits for network', async () => {
  const S = makeSW(); await S.install(); Object.values(S.store)[0].set(SCOPE + 'hdr.jpg', mkResp('OLD'));
  assert.strictEqual((await S.fetchEv('hdr.jpg').resp).body, 'NET:' + SCOPE + 'hdr.jpg');
  const S2 = makeSW({ net: u => u.endsWith('hdr.jpg') ? 'fail' : null }); await S2.install(); Object.values(S2.store)[0].set(SCOPE + 'hdr.jpg', mkResp('OLD'));
  assert.strictEqual((await S2.fetchEv('hdr.jpg').resp).body, 'OLD');
  let rel; const slow = new Promise(r => { rel = () => r(mkResp('LATE')); });
  const S3 = makeSW({ net: u => u.endsWith('new.png') ? slow : null }); await S3.install();
  const ev = S3.fetchEv('new.png'); setTimeout(() => rel(), 150); assert.strictEqual((await ev.resp).body, 'LATE');
});
await t('navigation with a query string still uses the cached page; server error uses the cache', async () => {
  let on = false; const S = makeSW({ net: u => !on ? null : u.includes('?') ? new Promise(() => {}) : u.endsWith('x.js') ? Promise.resolve(mkResp('ERR', false)) : null }); await S.install(); on = true;
  Object.values(S.store)[0].set(SCOPE, mkResp('OLD')); Object.values(S.store)[0].set(SCOPE + 'x.js', mkResp('OLDX'));
  assert.strictEqual((await S.fetchEv(SCOPE + '?src=pwa', 'navigate').resp).body, 'OLD');
  assert.strictEqual((await S.fetchEv('x.js').resp).body, 'OLDX');
});
console.log(pass + ' passed');
})();
