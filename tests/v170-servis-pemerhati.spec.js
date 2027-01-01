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

name('svcKeeper', 'kp'); name('svcKeeper', 'clk'); name('svcLiew', 'liew');
check('before he is named, the switches do not hold him', !(post(Object.assign({ action: 'switches' }, key('ast'))).sw.svcView || []).length);
check('the Owner names him; nobody else may', name('svcView', 'ast').ok === true && post(Object.assign({ action: 'adminSwitch', which: 'svcView', code: U.clk.code, on: true }, key('liew'))).ok !== true && post(Object.assign({ action: 'switches' }, key('ast'))).sw.svcView.length === 1);
save('kp', 'FL_SVC', SVC2('TR1', 1240)); save('kp', 'FL_METER', { reg_no: 'TR2', meter: 620 }); save('clk', 'FL_STATUS', { reg_no: 'LR1', state: 'B', why: 'Enjin', photos: 1 });
const s1 = un(sv('kp'), 'TR1').open;
r = sv('ast', 'KWNN', { all: 1 });
check('office: he gets his own estate only, and is neither keeper nor confirmer', r.ok && r.units.length === 3 && r.units.every(u => u.est === 'KWNN') && !r.keeper && !r.liew && !r.audit && r.ready === null, JSON.stringify([r.keeper, r.liew, r.audit]));
check('office: another estate is refused', sv('ast', 'SSGT').ok !== true);
check('office: who read the meter and who changed the status, by name', un(r, 'TR2').wby === 'Penjaga Contoh' && un(r, 'LR1').st.by === 'Kerani Contoh' && un(r, 'TR1').wby === '', JSON.stringify([un(r, 'TR2').wby, un(r, 'LR1').st]));
const cnt = () => ['FL_SVC', 'FL_SVCCHK', 'FL_METER', 'FL_STATUS', 'FL_AUDIT'].map(t => rowsOf(t)).join(), n0 = cnt();
check('office: he keys, confirms and marks nothing', [['FL_SVC', SVC2('TR2', 700)], ['FL_SVCCHK', { svc_id: s1, reg_no: 'TR1', result: 'ok' }], ['FL_METER', { reg_no: 'TR2', meter: 700 }], ['FL_STATUS', { reg_no: 'TR2', state: 'S' }], ['FL_AUDIT', { svc_id: s1, reg_no: 'TR1', result: 'ok' }]].every(x => er(save('ast', x[0], x[1])) === 'not_allowed') && cnt() === n0, cnt());

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(who, est, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (out.sw) out.sw.live = Object.assign({}, out.sw.live, o.off ? {} : { 'baru:servis': ['KWNN', 'SSGT'], 'baru:jenteralist': ['KWNN', 'SSGT'], 'baru:senarai': ['KWNN', 'SSGT'] }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(1500); await p.waitForTimeout(400);
    return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); }, txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(150); await settle(p); };
  const narrow = p => p.evaluate(() => document.documentElement.scrollWidth <= 390), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v170-' + n + '.png', fullPage: true }); };
  let t;
  let p = await open('ast', 'KWNN'); check('he has the vehicle tile', await p.locator('[data-room="fleet"]').count() >= 1); await go(p, 'fleet'); t = await txt(p); await pic(p, 'servis');
  check('what each keeper did this week, by name', /Kerja penjaga minggu ini/.test(t) && /Penjaga Contoh 1 servis · 1 meter · 0 tukar status/.test(t) && /Kerani Contoh 0 servis · 0 meter · 1 tukar status/.test(t), t);
  check('what is not done yet, and what waits for Liew', /Belum dibuat [^.]*meter minggu ini/.test(t) && /Tunggu Liew/.test(t) && !/untuk anda/.test(t));
  check('no role buttons, no reminder to key', await p.locator('#sv-who, #sv-mon').count() === 0 && await narrow(p));
  await p.click('[data-o="KWNN|TR1"]'); await settle(p); t = await txt(p); check('a machine: the service, who keyed it, no confirm button', /Penjaga Contoh/.test(t) && await p.locator('#room [data-chk], #room .btn-main, #room textarea').count() === 0, t.slice(0, 400)); await pic(p, 'mesin');
  await p.click('#sv-back'); await settle(p); await p.click('[data-o="KWNN|TR2"]'); await settle(p); check('a machine not serviced: no key-in form and no save button', await p.locator('#room input, #room .btn-main').count() === 0 && /Belum dikunci/.test(await txt(p))); await p.click('#sv-back'); await settle(p);
  await p.click('#sv-tabs [data-t="1"]'); await settle(p); t = await txt(p); check('Meter: who has read it, who has not; nothing to type', /TR2 .*Penjaga Contoh ✓ minggu ini/.test(t) && /TR1 .*Belum/.test(t) && await p.locator('[data-mt], [data-msave]').count() === 0, t); await pic(p, 'meter');
  await p.click('#sv-tabs [data-t="2"]'); await settle(p); t = await txt(p); check('Status: down since when, keyed by whom; nothing to tap', /LR1 .*Enjin · Kerani Contoh/.test(t) && await p.locator('[data-p]').count() === 0 && !/Tekan hanya/.test(t), t); check('nothing was written', cnt() === n0); await p.context().close();

  p = await open('clk', 'KWNN'); await go(p, 'fleet'); t = await txt(p); check('the clerk, a backup keeper, keys as a keeper does', /untuk anda/.test(t) && !/Kerja penjaga minggu ini/.test(t)); await p.click('#sv-tabs [data-t="1"]'); await settle(p); check('she can read the meter in', await p.locator('[data-msave]').count() === 1); await p.context().close();
  p = await open('liew', 'KWNN'); await go(p, 'fleet'); t = await txt(p); check('Liew: his one page of boxes, and he confirms, as before', await p.locator('[data-k="all"]').count() === 1 && !/Kerja penjaga minggu ini/.test(t)); await p.click('[data-k="wait"]'); await settle(p); if (!await p.locator('[data-o="KWNN|TR1"]').count()) { await p.click('[data-e="KWNN"]'); await settle(p); } await p.click('[data-o="KWNN|TR1"]'); await settle(p); check('Liew still has DISAHKAN', /DISAHKAN/.test(await txt(p))); await p.context().close();
  // YC Lee 31 Dec 2026 ("Yes"): Hari ini tells Liew how many services wait for him, before he has opened the vehicle page
  check('no line for him while the estate is off', !items('liew').some(x => /^SC:/.test(x.id)));
  const sw1 = on => { const w = JSON.parse(props.SWITCHES || '{}'); w.live = { 'baru:servis': on ? ['KWNN'] : [] }; props.SWITCHES = JSON.stringify(w); clear(); }; sw1(true);   // the five ticks are another test's (v158)
  const sc = items('liew').find(x => /^SC:/.test(x.id));
  check('office: one line with the count, over his estates; nobody else gets it', !!sc && sc.bm === '1 servis untuk disahkan' && sc.en === '1 service to confirm' && /TR1/.test(sc.sub) && ['own', 'kp', 'clk', 'ast', 'hq'].filter(w => U[w]).every(w => !items(w).some(x => /^SC:/.test(x.id))), JSON.stringify(sc));
  p = await open('liew', 'KWNN'); await settle(p); await settle(p); check('the line stands on his Hari ini', /1 servis untuk disahkan/.test(await txt(p, '#todo')), await txt(p, '#todo')); await pic(p, 'liew-hariini');
  await p.locator('#todo .td-it', { hasText: 'servis untuk disahkan' }).click(); await settle(p); t = await txt(p);
  check('a tap opens the box "Untuk disahkan"', /Untuk disahkan/.test(t) && await p.locator('#room [data-o="KWNN|TR1"]').count() === 1 && await p.evaluate(() => location.hash) === '#fleet', t); await p.context().close();
  p = await open('kp', 'KWNN'); await go(p, 'fleet'); await p.click('#sv-tabs [data-t="2"]'); await settle(p); t = await txt(p); check('standby is called Simpanan on the vehicle page, not Sedia', /Simpanan \/ tiada pemandu/.test(t) && !/Sedia/.test(t), t.slice(0, 300)); await p.context().close();
  save('liew', 'FL_SVCCHK', { svc_id: s1, reg_no: 'TR1', result: 'ok' }); check('after he confirms, the line is gone', !items('liew').some(x => /^SC:/.test(x.id))); sw1(false);

  p = await open('mgr', 'KWNN'); check('a manager who was not named has no vehicle page', await p.locator('[data-room="fleet"]').count() === 0); await p.context().close();
  p = await open('ast', 'KWNN', { off: true }); check('switch off: no vehicle page for him', await p.locator('[data-room="fleet"]').count() === 0); await p.context().close();
  name('svcView', 'ast', false); check('taken off again by the Owner', !post(Object.assign({ action: 'switches' }, key('ast'))).sw.svcView.length);
  check('no page errors', !errs.length, errs.join(' | ')); await b.close();
})();
