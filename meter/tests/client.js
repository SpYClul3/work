'use strict';
// โหลดสคริปต์หลักของ meter/index.html ใน vm พร้อม DOM/IndexedDB/fetch ปลอม · fetch → doPost ของ Code.gs (stubs.js)
const vm = require('vm'), fs = require('fs');
const path = require('path');
const { makeEnv, DIR } = require('./stubs');

function fakeEl(id) {
  const cls = new Set();
  const el = { id, value: '', innerHTML: '', textContent: '', checked: false, hidden: false, disabled: false, style: {}, dataset: {}, placeholder: '', max: '',
    classList: { add: (...a) => a.forEach(x => cls.add(x)), remove: (...a) => a.forEach(x => cls.delete(x)), toggle: (x, f) => { const on = f === undefined ? !cls.has(x) : !!f; on ? cls.add(x) : cls.delete(x); return on; }, contains: x => cls.has(x) },
    addEventListener() {}, removeEventListener() {}, focus() {}, blur() {}, click() {}, scrollIntoView() {}, remove() {}, appendChild() {}, setAttribute(k, v) { this['@' + k] = v; }, getAttribute(k) { return this['@' + k] || null; },
    querySelector: () => fakeEl('q'), querySelectorAll: () => [], closest: () => null, matches: () => false, dispatchEvent() {}, select() {}, play: async () => {}, getContext: () => ({ drawImage() {}, fillText() {}, measureText: () => ({ width: 1 }), fillRect() {}, strokeText() {} }),
    options: [] };
  return new Proxy(el, { get(t, k) { if (k in t || typeof k === 'symbol') return t[k]; if (k === 'then') return undefined; return function () { return fakeEl(String(k)); }; } });
}
function fakeIDB() {
  const stores = {};
  const mkReq = () => ({ result: undefined });
  const db = { objectStoreNames: { contains: n => n in stores }, createObjectStore: n => { stores[n] = new Map(); },
    transaction(name) {
      const t = { oncomplete: null, onerror: null };
      const st = stores[name], s = {
        get: k => { const r = mkReq(); r.result = clone(st.get(k)); return r; },
        put: (v, k) => { st.set(k, clone(v)); return mkReq(); }, delete: k => { st.delete(k); return mkReq(); },
        getAll: () => { const r = mkReq(); r.result = [...[...st.keys()].sort()].map(k => clone(st.get(k))); return r; },
        getAllKeys: () => { const r = mkReq(); r.result = [...st.keys()].sort(); return r; }, clear: () => { st.clear(); return mkReq(); } };
      t.objectStore = () => s;
      setImmediate(() => t.oncomplete && t.oncomplete());
      return t;
    } };
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  return { stores, open() { const r = { result: db }; setImmediate(() => { r.onupgradeneeded && r.onupgradeneeded(); r.onsuccess && r.onsuccess(); }); return r; } };
}

function makeClient(server, opts) {
  opts = opts || {};
  const html = fs.readFileSync(process.env.IDX || path.join(DIR, 'index.html'), 'utf8');
  const main = html.match(/<script>([\s\S]*?)<\/script>/g).map(b => b.replace(/^<script>|<\/script>$/g, '')).reduce((a, b) => b.length > a.length ? b : a, '');   // สคริปต์หลัก = ก้อนที่ยาวที่สุด
  const els = {};
  const ls = new Map(Object.entries(opts.ls || {})), ss = new Map();
  const net = { online: true, calls: [] };   // hang = ไม่ตอบเลย (ไม่ถึงเซิร์ฟเวอร์) · hangAfter = ถึงเซิร์ฟเวอร์แล้วแต่คำตอบไม่กลับมา (เน็ตช้า)
  // เวลา: ตั้งเวลาไว้แต่ไม่รันเอง (fire = รันตัวที่ ms >= min) · นาฬิกาเลื่อนได้ (shift) เพื่อจำลองข้ามวัน
  const timers = []; let OFF = 0; const RD = Date;
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + OFF); } static now() { return RD.now() + OFF; } }
  const lis = {};   // ตัวรับเหตุการณ์ของ document/window ที่หน้าเว็บผูกไว้
  const on = (k, f) => { (lis[k] = lis[k] || []).push(f); };
  const toasts = [], asks = [];
  const doc = { getElementById: id => els[id] || (els[id] = fakeEl(id)), querySelectorAll: () => [], querySelector: () => null, addEventListener: (t, f) => on('doc:' + t, f), removeEventListener() {},
    documentElement: fakeEl('html'), body: fakeEl('body'), head: fakeEl('head'), hidden: false, createElement: t => fakeEl(t), fonts: { ready: Promise.resolve(), load: async () => {} }, activeElement: null };
  doc.getElementById('frm').reset = () => Object.keys(els).filter(k => k.startsWith('f_')).forEach(k => { els[k].value = ''; });
  const ctx = {
    console, setImmediate, Promise, JSON, Date: FD, Math, AbortController, URL: { createObjectURL: () => 'blob:', revokeObjectURL() {} }, Blob: function () {}, Image: function () { const im = this; Object.defineProperty(im, 'src', { set() { setImmediate(() => im.onerror && im.onerror()); } }); },   // รูปเปิดไม่ได้ → ประทับวันเวลาข้ามไป (ใช้รูปเดิม) Event: function (t) { this.type = t; },
    HTMLInputElement: { prototype: Object.defineProperty({}, 'value', { get() { return ''; }, set() {}, configurable: true }) },
    document: doc, indexedDB: fakeIDB(), localStorage: { getItem: k => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) },
    sessionStorage: { getItem: k => ss.get(k) || null, setItem: (k, v) => ss.set(k, v) },
    navigator: { onLine: true }, history: { pushState() {}, go() {}, back() {} }, location: { href: 'x' },
    matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener: (t, f) => on('win:' + t, f), scrollTo() {},
    setTimeout: (f, ms) => { timers.push({ f, ms: ms || 0, done: false }); return timers.length; }, clearTimeout(id) { if (timers[id - 1]) timers[id - 1].done = true; }, setInterval: () => 0, clearInterval() {},
    fetch: async (url, o) => {
      const body = JSON.parse(o.body); net.calls.push(body.fn);
      if (!net.online) throw new TypeError('Failed to fetch');
      const stuck = () => new Promise((ok, no) => { if (o.signal) o.signal.addEventListener('abort', () => { const e = new Error('The operation was aborted.'); e.name = 'AbortError'; no(e); }); });
      if (net.hang) return stuck();
      const out = server.ctx.doPost({ postData: { contents: o.body } });
      if (net.hangAfter) { net.hangAfter--; return stuck(); }
      if (net.afterCall) net.afterCall(body);
      if (net.dropReply) { net.dropReply = false; throw new TypeError('Failed to fetch'); }   // ถึงเซิร์ฟเวอร์แล้ว แต่คำตอบหาย
      return { ok: true, status: 200, json: async () => JSON.parse(out.s) };
    }
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext("window.API_URL='https://script.google.com/macros/s/TEST/exec';", ctx);
  vm.runInContext(main, ctx, { filename: 'index.html' });
  // กล่องถามตอบ: ตอบตามที่ตั้งไว้ (ค่าเริ่ม = ตกลง)
  ctx.__ans = true;
  vm.runInContext("ask=function(t,h){__asks.push(t);return Promise.resolve(__ans)};toast=function(t,k){__toasts.push(t)};go=function(){};pickMe=function(){};drawAll=function(){};draw=function(){};drawReport=function(){};", Object.assign(ctx, { __asks: asks, __toasts: toasts }));
  const run = code => vm.runInContext(code, ctx);
  const el = id => doc.getElementById(id);
  const fire = min => { let n = 0; timers.forEach(t => { if (!t.done && t.ms >= (min || 0)) { t.done = true; n++; t.f(); } }); return n; };
  const shift = ms => { OFF += ms; };
  const emit = (k, ev) => (lis[k] || []).forEach(f => f(ev || {}));
  return { ctx, els: new Proxy({}, { get: (t, k) => el(k) }), ls, net, toasts, asks, run, idb: ctx.indexedDB.stores, timers, fire, shift, emit, doc };
}
const tick = (n) => new Promise(r => { let i = 0; const f = () => (++i >= (n || 30) ? r() : setImmediate(f)); f(); });
module.exports = { makeClient, tick };
