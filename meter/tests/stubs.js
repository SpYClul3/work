// Google Apps Script จำลอง (ชีต/Drive/ล็อก/แคช) สำหรับรัน Code.gs ใน Node · ไม่ต่อ Google จริง
'use strict';
const crypto = require('crypto');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const DIR = process.env.METER_DIR || path.join(__dirname, '..');   // โฟลเดอร์ meter/
const toSigned = buf => Array.from(buf).map(b => b > 127 ? b - 256 : b);
const toBuf = bytes => Buffer.from(bytes.map(b => (b + 256) % 256));

function makeEnv() {
  const props = {}, cache = {}, locks = { script: false, doc: false }, log = [];
  let fileSeq = 0; const files = {};
  function mkFolder(name, parent) {
    const f = { _id: 'D' + (++fileSeq), name, kids: [], getId() { return this._id; },
      getFoldersByName(n) { const l = this.kids.filter(k => k.isFolder && k.name === n); return iter(l); },
      createFolder(n) { const k = mkFolder(n, this); k.isFolder = true; this.kids.push(k); return k; },
      createFile(blob) { const fl = mkFile(blob, this); this.kids.push(fl); return fl; },
      getFilesByName(n) { return iter(Object.values(files).filter(x => x.parent === this && x.name === n)); },
      getFiles() { return iter(Object.values(files).filter(x => x.parent === this)); } };
    files[f._id] = f; f.isFolder = true; return f;
  }
  function mkFile(blob, parent) {
    const id = 'F' + (++fileSeq);
    const fl = { _id: id, name: blob.name, desc: '', trashed: false, parent, bytes: blob.bytes, shared: false,
      getId() { return id; }, getDescription() { return this.desc; }, setDescription(d) { this.desc = d; return this; },
      setTrashed(t) { this.trashed = t; }, isTrashed() { return this.trashed; }, getName() { return this.name; }, setName(n) { this.name = n; },
      getParents() { return iter([this.parent]); }, moveTo(d) { this.parent = d; }, setSharing() { this.shared = true; } };
    files[id] = fl; return fl;
  }
  function iter(l) { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; }
  function mkSheet(name) {
    const sh = { name, data: [], maxRows: 1000, maxCols: 26, notes: null,
      getLastColumn() { return this.data.reduce((m, r) => Math.max(m, r.reduce((mm, v, i) => v !== '' && v != null ? i + 1 : mm, 0)), 0); },
      getLastRow() { let n = 0; this.data.forEach((r, i) => { if (r && r.some(v => v !== '' && v != null)) n = i + 1; }); return n; },
      getMaxRows() { return this.maxRows; }, getMaxColumns() { return this.maxCols; },
      insertColumnsAfter(a, n) { this.maxCols += n; }, insertRowsAfter(a, n) { this.maxRows += n; },
      setFrozenRows() {}, deleteRow(r) { this.data.splice(r - 1, 1); },
      getRange(r, c, nr, nc) { const sh = this; nr = nr || 1; nc = nc || 1;
        const rg = { getValues() { const out = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) { const rr = sh.data[r - 1 + i]; row.push(rr && rr[c - 1 + j] != null ? rr[c - 1 + j] : ''); } out.push(row); } return out; },
          setValues(v) { for (let i = 0; i < nr; i++) { while (sh.data.length < r + i) sh.data.push([]); const rr = sh.data[r - 1 + i]; for (let j = 0; j < nc; j++) rr[c - 1 + j] = v[i][j]; } return rg; },
          setNumberFormat() { return rg; }, setFontWeight() { return rg; }, setBackground() { return rg; }, setNotes() { return rg; } };
        return rg; } };
    return sh;
  }
  const sheets = {};
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = mkSheet(n)) };
  function mkLock(kind) {
    return { held: false, tryLock() { if (locks[kind]) return false; locks[kind] = true; this.held = true; return true; },
      waitLock(ms) { if (!this.tryLock(ms)) throw new Error('Lock timeout: another process was holding the lock for too long.'); },
      releaseLock() { if (this.held) { locks[kind] = false; this.held = false; } } };
  }
  const ctx = {
    console, log,
    Logger: { log: s => log.push(s) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => mkLock('script'), getDocumentLock: () => mkLock('doc') },
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    DriveApp: { Access: { ANYONE_WITH_LINK: 'A' }, Permission: { VIEW: 'V' },
      getFileById: id => { if (!files[id]) throw new Error('not found'); return files[id]; },
      getFolderById: id => { if (!files[id]) throw new Error('not found'); return files[id]; },
      createFolder: n => mkFolder(n, null) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    ScriptApp: { getProjectTriggers: () => [], newTrigger() { throw new Error('no'); } },
    Utilities: {
      DigestAlgorithm: { MD5: 'md5' },
      formatDate: (d, tz, f) => { const p = n => String(n).padStart(2, '0'); const s = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); return /HH/.test(f) ? s + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) : s; },
      sleep() {}, getUuid: () => crypto.randomUUID(),
      base64Decode: s => toSigned(Buffer.from(s, 'base64')),
      base64EncodeWebSafe: b => toBuf(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
      computeDigest: (alg, bytes) => toSigned(crypto.createHash(alg).update(toBuf(bytes)).digest()),
      computeHmacSha256Signature: (v, k) => toSigned(crypto.createHmac('sha256', Buffer.from(k, 'utf8')).update(Buffer.from(v, 'utf8')).digest())
    }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(process.env.CODE_GS || path.join(DIR, 'apps-script', 'Code.gs'), 'utf8'), ctx, { filename: 'Code.gs' });
  return { ctx, props, cache, locks, files, sheets };
}
module.exports = { makeEnv, DIR };
