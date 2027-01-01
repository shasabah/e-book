// E-Book test: a repair step the office refuses (rooms/field/servis.js, core/sync.js). Found on a copy, 2 Jan 2027.
// - Somebody else keyed a stage first (rp_moved), or the estate keyed the machine back to work (rp_fixed): the step leaves the
//   waiting list, is kept whole with the refused records, and the machine's page says why. No green line, no wrong stage.
// The phone talks to the real office script. Made-up names, machines and numbers only (Rule 8). Clock: Wed 3 Feb 2027.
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
[['kp', 'Penjaga Contoh', 'Worker', ['KWNN']], ['stf', 'Staf Contoh', 'Staff', ['SSGT']], ['stf2', 'Staf Dua', 'Staff', ['SSGT']], ['hq', 'Pejabat Contoh', 'HQ', ['SDK', 'KWNN', 'SSGT', 'PTAN', 'MELU']], ['liew', 'Pengesah Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']]]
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

mach('KWNN', 'KT101', 'tractor', 'jam', 250, 2, '2027-01-20', 1000);
mach('KWNN', 'KE102', 'excavator', 'jam', 500, 3, '2027-01-20', 3000);
mach('KWNN', 'KL103', 'lorry', 'km', 10000, 6, '2027-01-20', 9000);
mach('PTAN', 'PT202', 'tractor', 'jam', 250, 2, '2027-01-20', 2000);
mach('SSGT', 'SB401', 'backhoe', 'jam', 500, 3, '2027-01-20', 7800);
mach('SSGT', 'SB402', 'backhoe', 'jam', 500, 3, '2027-01-20', 7800);
stat('KWNN', 'KE102', '2027-01-13', 'B', 'Hidraulik'); stat('KWNN', 'KL103', '2027-02-03', 'W'); stat('PTAN', 'PT202', '2027-01-29', 'B', 'Enjin');
const KE = L.getSheetByName('FL_STATUS').rows[1][0];
['SB401', 'SB402'].forEach(g => put('LIST_MACHINES', { id: 'LM' + g, date: '2026-11-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: g, kind: 'Backhoe', model: 'Contoh', year: '2021', home_estate: 'SSGT', owner_co: 'SPLT', on_chit: 'Y' }));
const md = (id, d, by, o) => put('FH_MACHDAY', Object.assign({ id, date: d, company: 'SPLT', estate: 'SSGT', keyed_by: by, keyed_at: d + ' 06:30', status: 'active', chit: 'C' + d, reg_no: 'SB401', kind: 'backhoe', state: 'B', worker_id: '', why: 'Tayar' }, o));
md('MD1', '2027-02-01', U.stf.code); md('MD2', '2027-02-02', U.stf.code); md('MD3', '2027-02-02', U.stf.code, { reg_no: 'SB402', state: 'W', worker_id: 'WA', why: '' });
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const sv = (who, est, o) => post(Object.assign({ action: 'servis', estate: est || 'KWNN' }, key(who), o));
let S = 0;
const row = (who, f, est) => Object.assign({ id: 'FL' + (++S), date: '2027-02-03', company: 'PJSB', estate: est || 'KWNN', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '' }, f);
const batch = (who, items, o) => post(Object.assign({ action: 'saveBatch', items }, key(who), o));
const rp = (who, f, est, o) => { const r = batch(who, [{ tab: 'FL_REPAIR', row: row(who, Object.assign({ bd: KE, reg_no: 'KE102', step: '', note: '', ready: '', undo_of: '' }, f), est) }], o); return r.results ? (r.results[0].ok ? 'ok' : r.results[0].error) : r.error; };
const un = (r, reg) => (r.units || []).find(u => u.reg === reg);
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
const name = (which, who) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which, code: U[who].code, on: true });
name('svcKeeper', 'kp'); name('svcLiew', 'liew'); post({ key: OWN, phone: 'P01', action: 'adminSwitch', which: 'jentera', estate: 'SSGT', on: true });

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const ALL = ['KWNN', 'PTAN', 'MELU', 'SSGT'];
  async function open(who, est, keys) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (out.sw) { out.sw.live = Object.assign({}, out.sw.live, { 'field-harvest': ALL }); keys.forEach(k => { out.sw.live['baru:' + k] = ALL; }); } await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    return p;
  }
  const settle = async p => { for (let i = 0; i < 4; i++) { await p.clock.runFor(1500); await p.waitForTimeout(150); } };
  const go = async p => { await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForSelector('#room .sv'); await settle(p); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const tap = async (p, s) => { await p.click(s); await p.waitForTimeout(120); };
  const ls = (p, k) => p.evaluate(x => JSON.parse(localStorage.getItem(x) || '[]'), k);
  const rpq = async p => (await ls(p, 'ea.queue')).filter(x => x.tab === 'FL_REPAIR').length;
  const mac = async (p, w) => { await go(p); if (w) await tap(p, '#room [data-w="1"]'); await tap(p, '#room [data-k="veh"]'); await tap(p, '#room [data-o="KWNN|KE102"]'); await settle(p); };
  const ON = ['servis', 'baiki'], steps = () => un(sv('liew'), 'KE102').bd[0].rp.map(x => x.k).join();

  // A: Liew and the Owner have the same machine open; the Owner's answer comes second
  const a = await open('liew', 'KWNN', ON), o = await open('own', 'KWNN', ON);
  await mac(a); await mac(o, 1);
  await tap(a, '[data-rk="fnd"]'); await a.fill('#rp-n', 'Pam bocor'); await tap(a, '[data-rn]'); await settle(a);
  check('A: the first answer is in the office', steps() === 'fnd', steps());
  const was = steps();
  await tap(o, '.sv-ans[data-rk="tcn"]'); await settle(o); if (await o.locator('[data-rd=""]').count()) { await tap(o, '[data-rd=""]'); await settle(o); }
  let t = await txt(o);
  check('A: the office keeps the first answer only', steps() === was, steps());
  check('A: nothing stays waiting', await rpq(o) === 0);
  check('A: the step is kept whole with the refused records', (await ls(o, 'ea.refused')).some(x => x.tab === 'FL_REPAIR' && x.error === 'rp_moved' && x.row && x.row.reg_no === 'KE102'));
  check('A: the machine page says it was not saved and why', await o.locator('#rp-no').count() === 1 && /Tidak disimpan/.test(t) && /Orang lain sudah kunci peringkat/.test(t), t);
  check('A: no green line, and the office\'s stage is drawn', await o.locator('.sv-toast').count() === 0 && /Pam bocor/.test(t), t);
  check('A: the ? help does not call it "not sure"', await o.evaluate(() => EA.bantuan.globalStops(EA.currentUser(), 'KWNN').filter(x => x.key === 'unsure').length) === 0);
  await tap(o, '[data-rno]'); check('A: OK clears the words', await o.locator('#rp-no').count() === 0);
  await o.reload(); await o.waitForSelector('#home:not([hidden])', { timeout: 5000 }).catch(() => {});
  check('A: still nothing waiting after the page starts again', await rpq(o) === 0);
  await o.context().close();

  // B: Liew keys a step with no signal; meanwhile the estate keys back to work
  await settle(a); await a.context().setOffline(true);
  await tap(a, '.sv-ans[data-rk="buy"]'); await tap(a, '[data-rd=""]'); await settle(a);
  check('B: with no signal the step waits in the phone, and says so', await rpq(a) === 1 && await a.locator('.sv-toast').count() === 1);
  const back = batch('kp', [{ tab: 'FL_STATUS', row: row('kp', { reg_no: 'KE102', state: 'W', why: '', photos: 0, note: '' }) }]);
  check('B: the estate keys back to work', back.results && back.results[0].ok, JSON.stringify(back));
  await a.context().setOffline(false); await a.evaluate(() => EA.send()); await settle(a);
  t = await txt(a);
  check('B: nothing stays waiting, and the page says the estate has keyed it back to work', await rpq(a) === 0 && /kerja semula/.test(await a.innerText('#rp-no')), t);
  check('B: the machine shows as working, with no green line', await a.locator('.sv-ans').count() === 0 && await a.locator('.sv-toast').count() === 0 && un(sv('liew'), 'KE102').st.st === 'W', t);

  // a step that can follow still goes in as before
  await a.evaluate(() => { location.hash = ''; }); await settle(a);
  check('another machine: a good step still goes in', rp('liew', { step: 'trb', reg_no: 'PT202', bd: un(sv('liew', 'KWNN', { all: 1 }), 'PT202').bd[0].key }, 'PTAN') === 'ok');
  check('no page errors', errs.length === 0, errs.join(' | '));
  await a.context().close(); await b.close();
})();
