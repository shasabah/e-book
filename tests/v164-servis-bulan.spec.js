// E-Book test: Servis kenderaan, Part B (rooms/field/servis.js: Kalendar, Laporan). Brief_Servis_Kenderaan v1.0 §4.
// - Read only, behind its own switch servisbulan: with it off the vehicle page is exactly as before.
// - Kalendar: every machine's service in one month; keeper (his estate), Liew and audit (every estate).
// - Laporan: due, done, late, down days, broken meters by estate; days fit to use by machine; one A4. A service sent back is not done.
// - A machine with no status keyed shows no figure, never 100%. A past month's late counts by the months only.
// Made-up names, machines and numbers only (Rule 8). The clock is fixed at Wed 3 Feb 2027.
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
let TK = 0;
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t + (TK++ % 50000); } }   // the clock moves a little, as a real one does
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
[['kp', 'Penjaga Contoh', 'Worker', ['KWNN']], ['kp2', 'Penjaga Dua', 'Staff', ['KWNN']], ['liew', 'Pengesah Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['stf', 'Staf Sugut', 'Staff', ['SSGT']], ['clk', 'Kerani Contoh', 'Clerk', ['KWNN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM, o) => put('LIST_SVC', Object.assign({ id: 'LS' + (++seq), date: '2026-12-30', company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: '2026-12-30 09:00', status: 'active', reg_no: reg, kind: kind, model: 'Contoh', unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y', items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis minyak|Penapis udara|Gris', driver: 'Pemandu Contoh' }, o));
mach('KWNN', 'TR1', 'tractor', 'jam', 250, 2, '2026-12-01', 1000);            // up on 1 Feb: late now
mach('KWNN', 'LR1', 'lorry', 'km', 10000, 6, '2026-08-12', 100000);            // up on 12 Feb: nearly due
mach('KWNN', 'TR2', 'tractor', 'jam', 250, 2, '2026-11-10', 500);              // up on 10 Jan, done 20 Jan
mach('KWNN', 'EX1', 'excavator', 'jam', 500, 2, '2026-11-15', 3000);           // up on 15 Jan, done only on 2 Feb: January late
mach('KWNN', 'GS1', 'genset', 'jam', 250, 2, '2027-01-20', 9000);              // keyed on 1 Feb and sent back
mach('KWNN', 'TR3', 'tractor', 'jam', 250, 2, '2027-01-01', 700, { meter_ok: 'N' });
mach('SSGT', 'BH1', 'backhoe', 'jam', 500, 3, '2026-12-20', 7800);
put('LIST_MACHINES', { id: 'LM1', date: '2026-11-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: 'BH1', kind: 'Backhoe', model: 'Contoh', year: '2021', home_estate: 'SSGT', owner_co: 'SPLT', on_chit: 'Y' });
['2027-02-01', '2027-02-02', '2027-02-03'].forEach((d, i) => put('FH_MACHDAY', { id: 'MD' + i, date: d, company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: d + ' 06:30', status: 'active', chit: 'C' + i, reg_no: 'BH1', kind: 'backhoe', state: i ? 'B' : 'W', worker_id: 'WA', why: i ? 'Hidraulik' : '' }));
put('FH_WORK', { id: 'WK1', date: '2027-02-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: '2027-02-01 17:00', status: 'active', worker_id: 'WA', task_code: 'OPR', machine: 'BH1', meter_end: '8010' });
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const sv = (who, est, o) => post(Object.assign({ action: 'servis', estate: est || 'KWNN' }, key(who), o));
let S = 0;
const save = (who, tab, f, est, extra) => post(Object.assign({ action: 'saveBatch', items: [{ tab, row: Object.assign({ id: 'FL' + (++S), date: '2027-02-03', company: 'PJSB', estate: est || 'KWNN', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '' }, f) }] }, key(who), extra));
const ok1 = r => !!(r.ok && r.results && r.results[0].ok), er = r => r.results && r.results[0] ? r.results[0].error : r.error;
const un = (r, reg) => (r.units || []).find(u => u.reg === reg);
const SVC = (reg, o) => Object.assign({ reg_no: reg, type: 'minor', meter: 1260, meter_bad: '', items: 'Minyak enjin|Penapis minyak', done_by: 'sendiri', photos: 2, note: '' }, o);

const fl = (tab, o) => put(tab, Object.assign({ company: 'PJSB', estate: 'KWNN', keyed_by: U.kp.code, status: 'active' }, o));
fl('FL_SVC', { id: 'S1', date: '2027-01-20', keyed_at: '2027-01-20 10:00', reg_no: 'TR2', type: 'minor', meter: 700, items: 'Gris', done_by: 'sendiri', photos: 2 });
fl('FL_SVCCHK', { id: 'C1', date: '2027-01-21', keyed_at: '2027-01-21 10:00', svc_id: 'S1', reg_no: 'TR2', result: 'ok' });
fl('FL_SVC', { id: 'S2', date: '2027-02-02', keyed_at: '2027-02-02 10:00', reg_no: 'EX1', type: 'minor', meter: 3300, items: 'Gris', done_by: 'sendiri', photos: 2 });
fl('FL_SVC', { id: 'S3', date: '2027-02-01', keyed_at: '2027-02-01 10:00', reg_no: 'GS1', type: 'minor', meter: 9100, items: 'Gris', done_by: 'sendiri', photos: 2 });
fl('FL_SVCCHK', { id: 'C3', date: '2027-02-01', keyed_at: '2027-02-01 15:00', svc_id: 'S3', reg_no: 'GS1', result: 'back', note: 'Gambar' });
fl('FL_STATUS', { id: 'T1', date: '2027-01-05', keyed_at: '2027-01-05 08:00', reg_no: 'TR1', state: 'W' });
fl('FL_STATUS', { id: 'T2', date: '2027-01-05', keyed_at: '2027-01-05 08:01', reg_no: 'EX1', state: 'W' });
fl('FL_STATUS', { id: 'T3', date: '2027-01-30', keyed_at: '2027-01-30 08:00', reg_no: 'EX1', state: 'B', why: 'Enjin', photos: 1 });
fl('FL_STATUS', { id: 'T4', date: '2027-02-03', keyed_at: '2027-02-03 08:00', reg_no: 'EX1', state: 'W' });
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
props.SWITCHES = props.SWITCHES || '';
const name = (which, who) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which, code: U[who].code, on: true });
name('svcKeeper', 'kp'); name('svcLiew', 'liew'); post({ key: OWN, phone: 'P01', action: 'adminSwitch', which: 'jentera', estate: 'SSGT', on: true }); clear();
const o1 = un(sv('kp'), 'TR2'), o2 = un(sv('kp'), 'EX1'), o3 = un(sv('kp'), 'GS1');
check('office: the loaded date stays beside the last service, and the first status is given', o1.start === '2026-11-10' && o1.last.date === '2027-01-20' && o2.sf === '2027-01-05' && o3.sf === '', JSON.stringify([o1.start, o2.sf, o3.sf]));
const nRows = () => ['FL_SVC', 'FL_SVCCHK', 'FL_STATUS', 'FL_METER', 'FL_AUDIT'].map(x => rowsOf(x)).join(), n0 = nRows();

const { chromium } = require('playwright');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch(), errs = [], sent = [];
  let old = false;
  async function open(who, est, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const q = JSON.parse(bd); if (q.items) q.items.forEach(i => sent.push(i.tab)); let out; if (old && q.action === 'servis') out = { ok: false, error: 'unknown_action' }; else out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (o.live && out.sw) out.sw.live = Object.assign({}, out.sw.live, { 'baru:servis': ['KWNN', 'SSGT'] }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); if (o.baru) await p.evaluate(() => { window.EA_TEST_BARU_servis = 1; }); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); };
  const go = async p => { await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForSelector('#room .sv'); await settle(p); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const shot = async (p, sel) => { await p.setInputFiles(sel, { name: 'g.png', mimeType: 'image/png', buffer: PNG }); for (let i = 0; i < 60; i++) { await p.waitForTimeout(50); if (await p.evaluate(s => { const x = document.querySelector(s); return !!x && /✅/.test(x.parentElement.textContent); }, sel)) break; } };   // 1.146: the picture is made small first
  const LIVE = { live: true };

  const B = 'EA_TEST_BARU_servisbulan', sw = async p => { await p.evaluate(k => { window[k] = 1; window.EA_TEST_BARU_servis = 1; }, B); };
  const cells = async (p, s) => p.$$eval(s + ' tr', T => T.map(r => [...r.children].map(c => c.textContent.trim()).join('|')));
  const tabs = async p => (await p.$$eval('#sv-tabs button', b => b.map(x => x.textContent.trim()))).join();
  const tab = async (p, re) => { await p.locator('#sv-tabs button', { hasText: re }).click(); await p.waitForTimeout(120); };
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth <= 390 && [...document.querySelectorAll('#sv-tabs button')].every(b => b.scrollWidth <= b.clientWidth + 1));
  let p = await open('kp', 'KWNN', { live: true }); await go(p);
  check('switch off: the keeper\'s page is as before, three tabs', /^Servis\d*,Meter\d*,Status\d*$/.test(await tabs(p)), await tabs(p));
  await sw(p); await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(150); await go(p);
  check('switch on: the keeper gets Kalendar, and no Laporan', /Status\d*,Kalendar$/.test(await tabs(p)), await tabs(p));
  await tab(p, 'Kalendar'); let t = await txt(p);
  check('keeper, February: due today, done on the 2nd and waiting, coming on the 12th', /Februari 2027/.test(t) && /3\/2 · TR1[^/]*Sampai masa/.test(t) && /2\/2 · EX1[^/]*Tunggu Liew/.test(t) && /12\/2 · LR1[^/]*Dirancang/.test(t), t.slice(0, 700));
  check('a service sent back is not on the calendar; Sugut\'s machine is not his', !/GS1/.test(t) && !/BH1/.test(t) && await p.locator('.sv-calg .cd.vn').count() === 1 && await p.locator('.sv-calg .cd.vp').count() === 1 && await p.locator('.sv-calg .cd.vc').count() === 1);
  check('the page fits the phone', await wide(p));
  await p.click('[data-km="1"]'); await p.waitForTimeout(80); t = await txt(p);
  check('March: two on the 20th show as 2×, listed by date', /Mac 2027/.test(t) && /20 ?2×/.test(t) && /1\/3 · TR3[\s\S]*20\/3 · GS1[\s\S]*20\/3 · TR2/.test(t), t.slice(0, 600));
  await p.click('[data-km="-1"]'); await p.click('[data-km="-1"]'); await p.waitForTimeout(80); t = await txt(p);
  check('January: the service done on the 20th, confirmed', /20\/1 · TR2[^/]*Sudah/.test(t) && !/EX1/.test(t), t.slice(0, 500));
  await p.locator('[data-o="KWNN|TR2"]').click(); await p.waitForTimeout(120);
  check('a line opens the machine on its schedule and history', /Servis seterusnya/.test(await txt(p)) && /Sejarah/.test(await txt(p)));
  await p.click('#sv-back'); await p.waitForTimeout(100);
  check('BACK goes to the same month of the calendar', /Januari 2027/.test(await txt(p)));
  await p.context().close();

  p = await open('liew', 'KWNN', { live: true }); await sw(p); await go(p);
  check('Liew: four tabs', /^Servis\d*,Status\d*,Kalendar,Laporan$/.test(await tabs(p)), await tabs(p));
  await tab(p, 'Kalendar'); await p.click('[data-km="1"]'); await p.waitForTimeout(80); t = await txt(p);
  check('Liew: every estate, so three on 20 March, with the estate\'s name', /20 ?3×/.test(t) && /20\/3 · BH1 Backhoe · Sugut/.test(t), t.slice(0, 600));
  await tab(p, 'Laporan'); t = await txt(p); let c = await cells(p, '#sv-tb');
  check('report, February: due, done, late, down days, broken meters by estate, and the total', c.length === 4 && c.includes('Kawananan|3|1|1|2|1') && c.includes('Sugut|0|0|0|2|0') && c[3] === 'Semua|3|1|1|4|1', JSON.stringify(c));
  check('it says one of the done still waits for Liew, and up to which day', /1 daripada yang sudah masih tunggu Liew/.test(t) && /1 hingga 3\/2\/27/.test(t));
  check('fit to use: broken 2 of 3 days is 33%, never broken is 100%', /EX1 · 33%/.test(t) && /BH1 · 33%/.test(t) && /TR1 · 100%/.test(t) && await p.locator('.sv-bar i.r').count() === 2, t.slice(-700));
  check('no status keyed: no figure, never 100%', (t.match(/tiada rekod/g) || []).length === 4 && /GS1 · tiada rekod/.test(t));
  check('the worst machine comes first, no record last', await p.$$eval('#room [data-s1]', b => { const x = b.map(y => y.dataset.o); return /EX1|BH1/.test(x[0]) && /EX1|BH1/.test(x[1]) && /TR1/.test(x[2]); }));
  check('no month after this one', await p.locator('[data-lm="1"]').isDisabled());
  check('the page fits the phone', await wide(p));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v164-laporan.png', fullPage: true });
  await p.click('[data-lp]'); await p.waitForTimeout(150);
  const pr = await p.evaluate(() => { const a = document.getElementById('print-area'); return { n: a.querySelectorAll('.pr-pg').length, t: a.textContent.replace(/\s+/g, ' ') }; });
  check('print: one page, all seven machines, the late one named', pr.n === 1 && /LAPORAN SERVIS KENDERAAN/.test(pr.t) && ['TR1', 'TR2', 'TR3', 'EX1', 'GS1', 'LR1', 'BH1'].every(x => pr.t.includes(x)) && /Lewat: TR1/.test(pr.t), pr.t.slice(0, 500));
  await p.evaluate(() => { const x = document.getElementById('pvw-x'); if (x) x.click(); });
  await p.click('[data-lm="-1"]'); await p.waitForTimeout(80); t = await txt(p); c = await cells(p, '#sv-tb');
  check('January: one done, one late by the months though it was done in February, two days down', c.includes('Kawananan|2|1|1|2|1') && /EX1 · 94%/.test(t), JSON.stringify(c));
  check('January: Sugut\'s machine has no record before its first status; the note says how late is counted', /BH1 · tiada rekod/.test(t) && /ikut bulan sahaja/.test(t));
  await p.context().close();

  p = await open('own', 'KWNN', { live: true }); await sw(p); await go(p);
  await p.locator('#sv-who button').last().click(); await settle(p);
  check('the Owner: his page first, then the report', /^Untuk anda,Laporan$/.test(await tabs(p)) && /Perlu anda tahu/.test(await txt(p)), await tabs(p));
  await tab(p, 'Laporan'); c = await cells(p, '#sv-tb');
  check('the Owner reads the same report', c.some(x => /^(Semua|All)\|3\|1\|1\|4\|1$/.test(x)), JSON.stringify(c));
  await p.evaluate(() => { EA.setLang('en'); }); await p.reload(); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(1500); await p.waitForTimeout(400); await sw(p); await go(p);
  await p.locator('#sv-who button').nth(2).click(); await settle(p);
  check('audit in English: five tabs that fit, Calendar and Report', /Calendar,Report$/.test(await tabs(p)) && await p.locator('#sv-tabs button').count() === 5 && await wide(p), await tabs(p));
  await tab(p, 'Report'); t = await txt(p);
  check('one language on the screen', /By estate/.test(t) && /Down days/.test(t) && !/Ikut estet|Hari rosak|Sedia guna/.test(t));
  if (process.argv[2]) { await tab(p, 'Calendar'); await p.screenshot({ path: process.argv[2] + '/v164-kalendar.png', fullPage: true }); }
  await p.context().close();
  check('nothing was keyed by these pages', nRows() === n0 && sent.every(x => !/^FL_/.test(x)), nRows() + ' ' + sent.join());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
