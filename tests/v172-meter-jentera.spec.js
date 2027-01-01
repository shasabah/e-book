// E-Book test: at an estate with Jentera on, each machine says where its status and its meter are keyed (found 1 Jan 2027).
// The chit holds only the machines that are on it, and Kerja asks the meter of a backhoe and an excavator only. Before, a
// tractor, a lorry, a genset and a pickup there had no place at all for the meter, and a genset none for its status.
// Brief_Servis_Kenderaan v1.0, section 2 line 6. Made-up names and numbers (Rule 8).
// E-Book test: Servis kenderaan, the one who looks on (Pemerhati kenderaan). YC Lee 30 Dec 2026, 7:43, 7:49 and 8:40 pm:
// "Asistant need to knw his staff doing the job"; "Liew will still the final confirm"; "Assistant view ok".
// - The Owner names the login. He sees his own estate only: what each keeper did this week, what is not done, due, down.
// - He keys, confirms and marks nothing: the page has no button for it and the office refuses it.
// - The keeper, Liew and the auditor see what they saw before. Made-up names, machines and numbers only (Rule 8).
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
let TICK = 0;   // the clock moves a little at each look, as a real one does: the office's cache mark never repeats
const RD = Date, NOW0 = { t: RD.UTC(2027, 1, 3, 2, 0) };   // Wed 3 Feb 2027, 10:00 am in Sabah
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t + (TICK++ % 50000); } }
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
[['kp', 'Penjaga Contoh', 'Worker', ['KWNN']], ['kp2', 'Penjaga Dua', 'Staff', ['KWNN']], ['liew', 'Pengesah Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['stf', 'Staf Sugut', 'Staff', ['SSGT']], ['clk', 'Kerani Contoh', 'Clerk', ['KWNN']], ['ast', 'Penolong Contoh', 'Manager', ['KWNN']], ['aud', 'Audit Contoh', 'Manager', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['hq', 'Pejabat Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['mgr', 'Pengurus Contoh', 'Manager', ['KWNN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM, o) => put('LIST_SVC', Object.assign({ id: 'LS' + (++seq), date: '2026-12-30', company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: '2026-12-30 09:00', status: 'active', reg_no: reg, kind: kind, model: 'Contoh', unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y', items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis minyak|Penapis udara|Gris', driver: 'Pemandu Contoh' }, o));

mach('KWNN', 'TR1', 'tractor', 'jam', 250, 2, '2026-12-01', 1000);     // due by months
mach('KWNN', 'TR2', 'tractor', 'jam', 250, 2, '2027-01-10', 500);
mach('KWNN', 'LR1', 'lorry', 'km', 10000, 6, '2026-11-01', 100000);
mach('SSGT', 'BH1', 'backhoe', 'jam', 500, 3, '2026-12-20', 7800);
let lm = 0;
const lmac = (est, reg, kind, own, o) => put('LIST_MACHINES', Object.assign({ id: 'LM' + (++lm), date: '2026-11-01', company: 'SPLT', estate: est, keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: reg, kind, model: 'Contoh', year: '2021', home_estate: est, owner_co: own, on_chit: 'Y' }, o));
lmac('KWNN', 'TR1', 'traktor', 'PJSB'); lmac('KWNN', 'TR2', 'traktor', 'PJSB'); lmac('KWNN', 'LR1', 'lori', 'PJSB'); lmac('SSGT', 'BH1', 'backhoe', 'SPLT'); lmac('PTAN', 'EX9', 'excavator', 'SPLT', { serves: 'SSGT' }); lmac('KWNN', 'PC1', 'pacuan', 'PJSB', { on_chit: 'N' });
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const sv = (who, est, o) => post(Object.assign({ action: 'servis', estate: est || 'KWNN' }, key(who), o));
let S = 0;
const save = (who, tab, f, est, extra) => post(Object.assign({ action: 'saveBatch', items: [{ tab, row: Object.assign({ id: 'FL' + (++S), date: '2027-02-03', company: 'PJSB', estate: est || 'KWNN', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '' }, f) }] }, key(who), extra));
const ok1 = r => !!(r.ok && r.results && r.results[0].ok), er = r => r.results && r.results[0] ? r.results[0].error : r.error;
const un = (r, reg) => (r.units || []).find(u => u.reg === reg);
const SVC = (reg, o) => Object.assign({ reg_no: reg, type: 'minor', meter: 1260, meter_bad: '', items: 'Minyak enjin|Penapis minyak', done_by: 'sendiri', photos: 2, note: '' }, o);
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
props.SWITCHES = props.SWITCHES || '';


const name = (which, who, on) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which, code: U[who].code, on: on !== false });
const mc = (who, action, o) => post(Object.assign({ action, estate: 'KWNN' }, key(who), o));
const read = who => mc(who || 'hq', 'mach'), M = (reg, who) => (read(who).machines || []).find(m => m.reg === reg);
const day = d => { NOW0.t = RD.UTC(...d); clear(); };
const items = (who, est) => (post(Object.assign({ action: 'todo', estate: est || 'KWNN' }, key(who))).items || []);
const live = (est, on) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which: 'live', room: 'baru:servis', estate: est, on });
const SVC2 = (reg, m, o) => Object.assign({ reg_no: reg, type: 'minor', meter: m, meter_bad: '', items: 'Minyak enjin', done_by: 'sendiri', photos: 2, note: '' }, o);
let r;


name('svcKeeper', 'kp'); name('svcLiew', 'liew');
const lmx = (reg, kind, on) => put('LIST_MACHINES', { id: 'LMX' + reg, date: '2026-11-01', company: 'PJSB', estate: 'KWNN', keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: reg, kind, model: 'Contoh', year: '2021', home_estate: 'KWNN', owner_co: 'PJSB', on_chit: on });
const smx = (reg, kind, unit, m) => put('LIST_SVC', { id: 'LSX' + reg, date: '2026-12-30', company: 'PJSB', estate: 'KWNN', keyed_by: 'X', keyed_at: '2026-12-30 08:00', status: 'active', reg_no: reg, kind, model: 'Contoh', unit, iv_meter: 250, iv_months: 6, major_every: 2, since_major: 0, last_date: '2027-01-20', last_meter: m, meter_ok: 'Y', items_minor: 'Minyak enjin', items_major: 'Minyak enjin', driver: '' });
lmx('XT1', 'traktor', 'Y'); lmx('XB1', 'backhoe', 'Y'); lmx('XP1', 'pacuan', 'N');
smx('XT1', 'tractor', 'jam', 1000); smx('XB1', 'backhoe', 'jam', 2000); smx('XP1', 'pickup', 'km', 3000); smx('XG1', 'genset', 'jam', 400);
save('kp', 'FL_STATUS', { reg_no: 'XG1', state: 'B', why: 'Enjin', photos: 1 });
check('switch off: all four are keyed on the vehicle page', ['XT1', 'XB1', 'XP1', 'XG1'].every(g => { const u = un(sv('kp'), g); return u.src === '' && u.msrc === ''; }));
post({ key: OWN, phone: 'P01', action: 'adminSwitch', which: 'jentera', estate: 'KWNN', on: true }); clear();
r = sv('kp');
check('on: the tractor\'s status is from the chit, its meter is keyed here', un(r, 'XT1').src === 'chit' && un(r, 'XT1').msrc === '');
check('… the backhoe: both from the chit and Kerja', un(r, 'XB1').src === 'chit' && un(r, 'XB1').msrc === 'kerja');
check('… the pickup and the genset are on no chit: both keyed here, and the genset\'s breakdown still stands', ['XP1', 'XG1'].every(g => un(r, g).src === '' && un(r, g).msrc === '') && un(r, 'XG1').st.st === 'B' && un(r, 'XG1').bd[0].key === un(r, 'XG1').bd[0].id, JSON.stringify(un(r, 'XG1').bd));
check('the tractor\'s weekly meter is taken and moves its next service', er(save('kp', 'FL_METER', { reg_no: 'XT1', meter: 1100 })) === undefined && un(sv('kp'), 'XT1').left === 150 && un(sv('kp'), 'XT1').week === true, JSON.stringify(un(sv('kp'), 'XT1')).slice(0, 200));
check('the backhoe\'s meter and the tractor\'s status are refused here: never keyed twice', er(save('kp', 'FL_METER', { reg_no: 'XB1', meter: 2100 })) === 'from_kerja' && er(save('kp', 'FL_STATUS', { reg_no: 'XT1', state: 'S' })) === 'from_kerja');
check('the pickup\'s status is taken', er(save('kp', 'FL_STATUS', { reg_no: 'XP1', state: 'S' })) === undefined && un(sv('kp'), 'XP1').st.st === 'S');
const rp = f => er(save('liew', 'FL_REPAIR', Object.assign({ bd: un(sv('liew'), 'XG1').bd[0].key, reg_no: 'XG1', step: 'trb', note: '', ready: '', undo_of: '' }, f)));
check('Liew keys a repair step for the genset', rp({}) === undefined && un(sv('liew'), 'XG1').bd[0].rp.length === 1);
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.clock.install({ time: new RD(NOW0.t) });
  await p.route('https://script.google.com/**', async rt => { const out = JSON.parse(ctx.doPost({ postData: { contents: rt.request().postData() || '{}' } })); if (out.sw) out.sw.live = Object.assign({}, out.sw.live, { 'baru:servis': ['KWNN'] }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
  const k = key('kp'); await p.goto('http://localhost:8765/index.html');
  await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a)); localStorage.setItem('ea.estate', JSON.stringify('KWNN')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, k.phone);
  await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(1500); await p.waitForTimeout(400);
  await p.evaluate(() => { location.hash = 'fleet'; }); await p.clock.runFor(4000); await p.waitForTimeout(500);
  await p.click('#sv-tabs [data-t="1"]'); await p.waitForTimeout(300);
  check('phone, Meter: a box for the tractor, the pickup and the genset; none for the backhoe', await p.locator('[data-mt="XT1"]').count() === 1 && await p.locator('[data-mt="XP1"]').count() === 1 && await p.locator('[data-mt="XG1"]').count() === 1 && await p.locator('[data-mt="XB1"]').count() === 0);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v172-meter.png', fullPage: true });
  await p.click('#sv-tabs [data-t="2"]'); await p.waitForTimeout(300);
  check('phone, Status: the genset and the pickup can be tapped; the tractor and the backhoe are from the chit', await p.locator('[data-p="KWNN|XG1"]').count() === 1 && await p.locator('[data-p="KWNN|XP1"]').count() === 1 && await p.locator('[data-p="KWNN|XT1"]').count() === 0 && await p.locator('[data-p="KWNN|XB1"]').count() === 0);
  check('no page errors', !errs.length, errs.join(' | ')); await b.close();
})();
