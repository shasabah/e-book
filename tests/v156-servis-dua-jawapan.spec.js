// E-Book test: Servis kenderaan, two people answer the same service (rooms/field/servis.js clashes, core/sync.js setAside).
// Found by the try-out of 1.156: the second person saw a green "Dipulangkan" though the office kept the first answer, and
// his record waited on the phone for ever. Made-up names, machines and numbers only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'); const vm = require('vm'); const crypto = require('crypto');
const code = fs.readFileSync(require('path').resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');

const unq = v => typeof v === 'string' && v[0] === "'" ? v.slice(1) : v;
function Sheet(name, rows) { this.name = name; this.rows = rows; }
Sheet.prototype.getName = function () { return this.name; };
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows.length ? this.rows[0].length : 0; };
Sheet.prototype.appendRow = function (r) { this.rows.push(r.map(unq)); };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; const get = () => s.rows.slice(r - 1, r - 1 + (nr || 1)).map(x => { const y = x.slice(c - 1, c - 1 + (nc || 1)); while (y.length < (nc || 1)) y.push(''); return y; });
  return { getValues: get, getDisplayValues: () => get().map(x => x.map(v => v === '' || v == null ? '' : String(v))), getDisplayValue: () => String(get()[0][0]),
    setValue: v => { while (s.rows.length < r) s.rows.push([]); s.rows[r - 1][c - 1] = unq(v); },
    setValues: v => { v.forEach((row, i) => row.forEach((x, j) => { while (s.rows.length < r + i) s.rows.push([]); s.rows[r - 1 + i][c - 1 + j] = unq(x); })); },
    createTextFinder: txt => ({ matchEntireCell: () => ({ findNext: () => { const i = get().findIndex(x => String(x[0]) === String(txt)); return i < 0 ? null : { getRow: () => r + i }; } }) }),   // 1.146: saveRow looks for the same id
    setNumberFormat: () => {} }; };
function Book(id, name) { this.id = id; this.name = name; this.tabs = []; }
Book.prototype.getSheetByName = function (n) { return this.tabs.find(t => t.name === n) || null; };
Book.prototype.insertSheet = function (n) { const t = new Sheet(n, []); this.tabs.push(t); return t; };
Book.prototype.getSheets = function () { return this.tabs.slice(); };
Book.prototype.deleteSheet = function (t) { this.tabs = this.tabs.filter(x => x !== t); };
Book.prototype.getId = function () { return this.id; };
Book.prototype.getUrl = function () { return 'https://docs.google.com/spreadsheets/d/' + this.id; };
const KL = d => new Date(d.getTime() + 8 * 3600e3).toISOString();
const fmt = (d, tz, f) => { const s = KL(d); return f.replace('yyyy', s.slice(0, 4)).replace('MM', s.slice(5, 7)).replace('dd', s.slice(8, 10)).replace('HH', s.slice(11, 13)).replace('mm', s.slice(14, 16)); };
const books = {}, props = {}, cache = {};
const TEST_ID = '1N79YKsFE3CLvR6Z_lcy7clagEydOXhKKeTHI4sA3VWs';
books[TEST_ID] = new Book(TEST_ID, 'E-Book TEST sheet');
books[TEST_ID].insertSheet('Sheet1');
const ctx = {
  SpreadsheetApp: { openById: id => books[id], create: n => (books['LIVE1'] = (() => { const b = new Book('LIVE1', n); b.insertSheet('Sheet1'); return b; })()) },
  Utilities: { formatDate: fmt, getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 's' },
    computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s).digest()).map(x => x > 127 ? x - 256 : x) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, getProperties: () => Object.assign({}, props) }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
  LockService: { getScriptLock: () => ({ waitLock: () => {}, tryLock: () => true, releaseLock: () => {} }) },
  ContentService: { createTextOutput: s => ({ setMimeType: () => s }), MimeType: { JSON: 'json' } },
  Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
  Logger: { log: () => {} }
};
const RD = Date, NOW0 = { t: RD.UTC(2027, 1, 3, 2, 0) };   // Wed 3 Feb 2027, 10:00 am in Sabah
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t; } }
ctx.Date = FD;
ctx.console = { error: (...a) => console.log('OFFICE', String(a[0]).slice(0, 600)) };
// 1.146: a made-up Drive, so the pictures have somewhere to go
const drive = { files: {}, folders: {} };
ctx.DriveApp = {
  createFolder: n => { const id = 'F' + (Object.keys(drive.folders).length + 1); const f = { getId: () => id, name: n, createFile: b => { const fid = 'D' + (Object.keys(drive.files).length + 1); drive.files[fid] = { bytes: b.bytes, name: b.name, folder: id, trashed: false }; return { getId: () => fid, setTrashed: v => { drive.files[fid].trashed = v; } }; } }; drive.folders[id] = f; return f; },
  getFolderById: id => { if (!drive.folders[id]) throw new Error('nf'); return drive.folders[id]; },
  getFileById: id => { const f = drive.files[id]; if (!f || f.trashed) throw new Error('nf'); return { getBlob: () => ({ getBytes: () => f.bytes }) }; }
};
Object.assign(ctx.Utilities, { base64Decode: s => Array.from(Buffer.from(s, 'base64')).map(x => x > 127 ? x - 256 : x), base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64'), newBlob: (bytes, type, name) => ({ bytes, type, name }) });
vm.createContext(ctx); vm.runInContext(code, ctx);
ctx.setupTestCopy();
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['kp', 'Penjaga Contoh', 'Worker', ['KWNN']], ['kpm', 'Penjaga Dua', 'Worker', ['MELU']], ['liew', 'Pengesah Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const base = (est, d, at) => ({ id: 'R' + (++seq), date: d, company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: d + ' ' + (at || '08:00'), status: 'active' });
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM) => put('LIST_SVC', Object.assign(base(est, '2026-12-30'), { reg_no: reg, kind: kind, model: 'Contoh ' + reg, unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y',
  items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis udara', driver: 'Pemandu ' + reg }));
const stat = (est, reg, d, st, why) => put('FL_STATUS', Object.assign(base(est, d), { reg_no: reg, state: st, why: why || '', photos: 0, note: '' }));
mach('KWNN', 'KG103', 'genset', 'jam', 250, 2, '2026-12-20', 9000);
mach('MELU', 'MG303', 'genset', 'jam', 250, 2, '2026-12-22', 600);
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const sv = (who, est, o) => post(Object.assign({ action: 'servis', estate: est || 'KWNN' }, key(who), o));
let S = 0;
const save = (who, tab, f, est) => post(Object.assign({ action: 'saveBatch', items: [{ tab, row: Object.assign({ id: 'FL' + (++S), date: '2027-02-03', company: 'PJSB', estate: est || 'KWNN', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '' }, f) }] }, key(who)));
const ok1 = r => !!(r.ok && r.results && r.results[0].ok);
const un = (r, reg) => (r.units || []).find(u => u.reg === reg);
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
const name = (which, who) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which, code: U[who].code, on: true });
check('setup: the hands are named', name('svcKeeper', 'kp').ok && name('svcKeeper', 'kpm').ok && name('svcLiew', 'liew').ok);
const SVC = (reg, o) => Object.assign({ reg_no: reg, type: 'minor', meter: 9100, meter_bad: '', items: 'Minyak enjin|Penapis minyak', done_by: 'sendiri', photos: 2, note: '' }, o);
check('setup: two services are keyed and wait for Liew', ok1(save('kp', 'FL_SVC', SVC('KG103', { date: '2027-02-01' }))) && ok1(save('kpm', 'FL_SVC', SVC('MG303', { meter: 700, date: '2027-02-02' }), 'MELU')));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], sent = [];
  const ALL = ['KWNN', 'PTAN', 'MELU', 'SSGT'];
  async function open(who, est, live) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const q = JSON.parse(bd); if (q.items) q.items.forEach(i => sent.push(i.tab)); const out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (live && out.sw) out.sw.live = Object.assign({}, out.sw.live, { 'baru:servis': ALL }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); };
  const go = async p => { await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForSelector('#room .sv'); await settle(p); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const tap = async (p, s) => { await p.click(s); await p.waitForTimeout(120); };

  const q = p => p.evaluate(() => (JSON.parse(localStorage.getItem('ea.queue') || '[]')).length);
  const kept = p => p.evaluate(() => (JSON.parse(localStorage.getItem('ea.refused') || '[]')).filter(x => x.tab === 'FL_SVCCHK'));

  // Both have the same service open. The first answer goes in while the second page still shows it as waiting.
  let p = await open('own', 'KWNN', true); await go(p);
  await p.click('#sv-who [data-w="1"]'); await settle(p);
  await tap(p, '[data-k="wait"]'); await tap(p, '[data-o="KWNN|KG103"]');
  const svcId = un(sv('liew'), 'KG103').open;
  check('the first answer goes in: Confirmed', ok1(save('liew', 'FL_SVCCHK', { svc_id: svcId, reg_no: 'KG103', result: 'ok', note: '' })));
  await tap(p, '[data-r]'); await p.fill('#sv-bn', 'Gambar tidak jelas'); await p.click('[data-r2]'); await settle(p); await settle(p);
  let t = await txt(p);
  check('the second is not told "Dipulangkan" with a green tick', await p.locator('.sv-toast').count() === 0, t);
  check('he is told who answered first and what', /KG103 · sudah dijawab oleh Pengesah Contoh: Disahkan/.test(t) && /Jawapan pertama yang dikira/.test(t), t);
  check('nothing is left waiting on his phone', await q(p) === 0, String(await q(p)));
  const k1 = await kept(p);
  check('his answer is kept whole with the refused records, never lost', k1.length === 1 && k1[0].row.note === 'Gambar tidak jelas' && k1[0].error === 'svc_answered', JSON.stringify(k1));
  check('the office keeps the first answer only', (() => { const u = un(sv('kp'), 'KG103'); return u.svc[0].chk.r === 'ok' && u.svc[0].chk.by === 'Pengesah Contoh' && rowsOf('FL_SVCCHK') === 1; })());
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/servis-dua-jawapan.png', fullPage: true });
  await tap(p, '[data-cl]');
  check('OK takes the message away', await p.locator('#sv-clash').count() === 0);

  // One answer alone: exactly as before
  await tap(p, '#sv-back'); await tap(p, '[data-k="wait"]'); await tap(p, '[data-o="MELU|MG303"]'); await p.click('[data-c]'); await settle(p); await settle(p); t = await txt(p);
  check('one answer alone: the green line, no red box, nothing waiting', /✓ Disahkan · MG303/.test(t) && await p.locator('#sv-clash').count() === 0 && await q(p) === 0, t);
  check('one answer alone reaches the office, and nothing more is set aside', un(sv('kpm', 'MELU'), 'MG303').svc[0].chk.by === 'Pemilik Contoh' && (await kept(p)).length === 1);
  await p.context().close();
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
