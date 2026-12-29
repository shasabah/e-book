// E-Book test: Tutup bulan, the month end check, and HQ's table on the Bulan page (Brief_Semakan_Harian_Mingguan_Bulanan v1.0,
// M1, M2 and M3; sample "E-Book daily board", YC Lee 29 Dec 2026 10:26 pm).
// - Every working day needs its chit, its work and its day close; a public holiday with no chit owes nothing.
// - Tonnes by block, mill tickets and HQ's file must agree; HQ keys one figure an estate.
// - The office refuses the sign until both are clear, writes what it checked, and keeps every version (Rule 4).
// - One line on Perlu tindakan: HQ from the 1st, the Owner only after the limit. Daily records are never touched.
// - Bulan page: the table and the WhatsApp message come from the page's own figures; the app never sends by itself.
// Made-up names and numbers only (Rule 8). The clock starts at Tue 2 Feb 2027, 9:10 am.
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
const RD = Date, NOW0 = { t: RD.UTC(2027, 1, 2, 1, 10) };   // Tue 2 Feb 2027, 9:10 am in Sabah
let TK = 0;
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t + (TK++ % 50000); } }   // the clock moves a little, as a real one does: with a clock standing still the office's "answers changed" mark (time + a random number) could repeat, and an old answer came back (failed about 1 run in 20)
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
[['stf', 'Staf Contoh', 'Staff', ['SSGT']], ['clk', 'Kerani Contoh', 'Clerk', ['SSGT', 'PTAN']], ['mgr', 'Pengurus Contoh', 'Manager', ['SSGT', 'PTAN']], ['hq', 'Pejabat Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM, o) => put('LIST_SVC', Object.assign({ id: 'LS' + (++seq), date: '2026-12-30', company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: '2026-12-30 09:00', status: 'active', reg_no: reg, kind: kind, model: 'Contoh', unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y', items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis minyak|Penapis udara|Gris', driver: 'Pemandu Contoh' }, o));


const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
const setSw = on => { props.SWITCHES = JSON.stringify({ live: { 'field-harvest': ['SSGT', 'PTAN'], 'baru:tutupbulan': on ? ['SSGT', 'PTAN'] : [], 'baru:papan': ['SSGT', 'PTAN'] } }); clear(); };
setSw(true);
let q = 0; const add = (tab, est, co, d, o) => put(tab, Object.assign({ id: tab + (++q), date: d, company: co, estate: est, keyed_by: 'STF-X', keyed_at: d + ' 17:00', received_at: d + ' 17:00', status: 'active' }, o));
const J = n => '2027-01-' + String(n).padStart(2, '0'), SUN = [3, 10, 17, 24, 31];
const dayOf = (est, n, o) => { o = Object.assign({ chit: 1, work: 1, close: 1 }, o); const d = J(n), c = 'CH-' + est + n;
  if (o.chit) add('FH_CHIT', est, 'SPLT', d, { chit: c, confirmed_at: d + ' 06:20' }); if (o.work) add('FH_WORK', est, 'SPLT', d, { chit: c, worker_id: 'W1', task_code: 'HA', block: '01', lot: '1-1', bunches: 50 });
  if (o.close) add('FH_DAYCLOSE', est, 'SPLT', d, { chit: c, kind: 'close', closed_by: 'STF-X', closed_at: d + ' 17:30' }); };
for (let n = 2; n <= 30; n++) { if (SUN.includes(n) || n === 27) continue;   // 27 Jan: a made-up public holiday, no chit anywhere
  dayOf('SSGT', n, n === 14 ? { close: 0 } : {}); if (n !== 20) dayOf('PTAN', n, n === 23 ? { work: 0, close: 0 } : {}); }
const tick = (est, no, d, mt, blocks, dn) => { add('FH_TICKET', est, 'SPLT', d, { ticket_no: no, do_no: dn || '', nett_mt: mt, nett_kg: mt * 1000, bunches: 100 }); (blocks || []).forEach(b => add('FH_TICKET_BLOCK', est, 'SPLT', d, { ticket_no: no, block: b[0], mt: b[1], bunches: 50 })); };
tick('SSGT', '1001', J(8), 100, [['01', 60], ['02', 40]]); tick('SSGT', '1002', J(22), 71.9, [['01', 71.9]]);
tick('PTAN', '2001', J(9), 236.4, [['01', 236.4]]); tick('PTAN', '2002', J(29), 10.22, [], '9999');
tick('SSGT', '1003', '2027-02-01', 10, [['01', 10]]);
[['SSGT', 'SPLT', 180], ['PTAN', 'SPLT', 275], ['PTAN', 'PJSB', 52]].forEach(x => add('LIST_BUDGET', x[0], x[1], '2027-02-01', { month: '2027-02', budget_mt: x[2], work_days: 24 }));
const recs = (tab, f) => { const sh = L.getSheetByName(tab), h = sh ? sh.rows[0] : []; return (sh ? sh.rows.slice(1) : []).map(r => { const o = {}; h.forEach((c, i) => { o[c] = String(r[i] == null ? '' : r[i]); }); return o; }).filter(f || (() => true)); };
let S = 0; const sav = (who, est, f, extra) => { const x = post(Object.assign({ action: 'saveBatch', items: [{ tab: 'FH_FORMCHECK', row: Object.assign({ id: 'TB' + (++S), date: '2027-02-02', company: 'SPLT', estate: est, keyed_by: 'x', keyed_at: '2027-02-02 09:' + String(10 + S % 50), phone: key(who).phone, status: 'active', replaces: '', month: '2027-01', form: 'TB', result: '', note: '' }, f) }] }, key(who), extra)); return x.ok && x.results && x.results[0].ok ? 'ok' : x.results && x.results[0] ? x.results[0].error : x.error; };
const tb = (who, m, extra) => post(Object.assign({ action: 'tb', estate: 'SSGT', month: m || '2027-01' }, key(who), extra)), E = (a, e) => a.estates.find(x => x.e === e);
const todo = (who, est) => post(Object.assign({ action: 'todo', estate: est }, key(who))).items.filter(x => /^TB:/.test(x.id));
const day = (...d) => { NOW0.t = RD.UTC(...d); clear(); };
const nDaily = () => ['FH_CHIT', 'FH_WORK', 'FH_DAYCLOSE', 'FH_TICKET', 'FH_TICKET_BLOCK'].reduce((n, t) => n + rowsOf(t), 0), n0 = nDaily();

let a = tb('hq'), s = E(a, 'SSGT'), pt = E(a, 'PTAN');
check('the office gives the month for each estate that keys; Sandakan and Kawananan are not in it', a.ok && a.over && a.can && a.estates.map(x => x.e).join() === 'SSGT,PTAN', JSON.stringify(a).slice(0, 200));
check('days: a chit with no close, a working day with no chit, a chit with no work', s.days.find(x => x.d === J(14)).close === false && s.days.find(x => x.d === J(14)).work === true && pt.days.find(x => x.d === J(20)).chit === false && pt.days.find(x => x.d === J(23)).work === false && !s.days.some(x => SUN.includes(Number(x.d.slice(8)))) && s.days.length === 25, s.days.length + '');
check('tonnes: by block against the tickets; a ticket with no block is named', s.mtBlock === 171.9 && s.mtTicket === 171.9 && s.same && pt.mtBlock === 236.4 && pt.mtTicket === 246.62 && !pt.same && pt.noBlock.length === 1 && pt.noBlock[0].no === '2002' && pt.noBlock[0].dn === '9999', JSON.stringify(pt.noBlock));
check('who reads: the Pengurus reads only, the staff and the clerk not at all', tb('mgr').can === false && tb('mgr').estates.length === 2 && tb('stf').error === 'not_allowed' && tb('clk').error === 'not_allowed');
check('only Ibu Pejabat and the Owner key the file\'s figure; it must be a number', sav('clk', 'SSGT', { kind: 'wawa', result: '171.9' }) === 'not_allowed' && sav('mgr', 'SSGT', { kind: 'wawa', result: '171.9' }) === 'not_allowed' && sav('hq', 'SSGT', { kind: 'wawa', result: 'banyak' }) === 'bad_form' && sav('hq', 'SSGT', { kind: 'tick', result: 'same' }) === 'bad_form');
check('the sign is refused while a day is missing', sav('hq', 'SSGT', { kind: 'signed', note: '["2027-01-27"]' }) === 'bad_tb_days');
check('one line for Ibu Pejabat, none for the Owner before the limit, none for the others', todo('hq', 'SSGT').length === 1 && todo('hq', 'SSGT')[0].p === 2 && /01\/2027/.test(todo('hq', 'SSGT')[0].bm) && /hari belum ditutup/.test(todo('hq', 'SSGT')[0].sub) && /tan tidak sama/.test(todo('hq', 'PTAN')[0].sub) && !todo('own', 'SSGT').length && !todo('mgr', 'SSGT').length && !todo('clk', 'SSGT').length, JSON.stringify(todo('hq', 'PTAN')));
day(2027, 1, 2, 4, 30); check('after 12 noon on the 2nd working day the Owner is told, in red', todo('own', 'SSGT').length === 1 && todo('own', 'SSGT')[0].p === 1 && todo('hq', 'SSGT')[0].p === 1); day(2027, 1, 2, 1, 10);
setSw(false); check('switch off: nothing for Ibu Pejabat, no line, no figure taken; the Owner still sees it first', !tb('hq').estates.length && !todo('hq', 'SSGT').length && sav('hq', 'SSGT', { kind: 'wawa', result: '1' }) === 'not_allowed' && tb('own').estates.length === 2); setSw(true);
check('nothing was written so far', !rowsOf('FH_FORMCHECK') && nDaily() === n0);

// ---------- the phone ----------
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(who, w) {
    const c = await b.newContext({ viewport: { width: w || 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { await rt.fulfill({ status: 200, contentType: 'application/json', body: ctx.doPost({ postData: { contents: rt.request().postData() || '{}' } }) }); });
    await p.route('https://wa.me/**', rt => rt.fulfill({ status: 200, body: 'x' }));
    const k = key(who); await p.goto('http://localhost:8765/index.html');
    await p.evaluate(x => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(x)); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, k.phone);
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await settle(p);
    await p.evaluate(() => { if (EA.lists.holidays.indexOf('2027-01-27') < 0) EA.lists.holidays.push('2027-01-27'); EA.ui.closeSheet(); }); return p;
  }
  const settle = async p => { for (let i = 0; i < 3; i++) { await p.clock.runFor(1500); await p.waitForTimeout(180); } };
  const go = async (p, h) => { await p.evaluate(() => { EA.ui.closeSheet(); location.hash = ''; }); await p.waitForTimeout(80); await p.evaluate(x => { location.hash = x; }, h); await settle(p); await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(80); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' '), narrow = (p, w) => p.evaluate(x => document.documentElement.scrollWidth <= x, w || 390), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v163-' + n + '.png', fullPage: true }); };

  setSw(false); let p = await open('hq'); await p.evaluate(() => EA.homePane('laporan')); await p.waitForTimeout(200);
  check('switch off: no button in Laporan, and the page does not open', await p.locator('#lp-tb').count() === 0 && (await go(p, 'field-harvest/monthend'), await p.locator('#tb').count() === 0)); await p.context().close(); setSw(true);

  p = await open('hq'); await p.evaluate(() => EA.homePane('laporan')); await p.waitForTimeout(200); await p.click('#lp-tb'); await settle(p); let t = await txt(p);
  check('Laporan › Bulanan opens it on the month just ended, with its limit', /Januari 2027/.test(t) && /Had: 12:00 tengah hari, Sel 2\/2/.test(t) && !/sudah lepas/.test(t) && await narrow(p), t.slice(0, 300));
  t = await txt(p, '#tb-1');
  check('1: each missing step with its day and who; the public holiday is not asked for', /Sugut · Kha 14\/1 Tutup hari · Staf Contoh/.test(t) && /Paitan · Rab 20\/1 Chit pagi/.test(t) && /Paitan · Sab 23\/1 Kerja/.test(t) && /Paitan · Sab 23\/1 Tutup hari/.test(t) && !/27\/1/.test(t) && /4 belum/.test(await txt(p, '#tb-n1')), t);
  t = await txt(p, '#tb-2');
  check('2: three figures an estate; the gap in MT; the ticket with no block and its DN', /Paitan ✗ beza 10\.22 MT/.test(t) && /Tiket 2002 · 10\.22 MT belum ada blok: DN 9999/.test(t) && /Sugut isi angka fail/.test(t) && /TIDAK SAMA/.test(t), t); await pic(p, 'a');
  check('SAHKAN BULAN is shut, with the reason', await p.isDisabled('#tb-sign') && /Terbuka bila 1 dan 2 hijau/.test(await txt(p, '#tb-why')));
  await p.fill('[data-tbw="SSGT"]', '171.9'); await p.waitForTimeout(80); check('a typed figure stays while the button comes', await p.inputValue('[data-tbw="SSGT"]') === '171.9' && await p.locator('[data-tbs="SSGT"]').count() === 1);
  await p.click('[data-tbs="SSGT"]'); await settle(p); await settle(p);
  let w = recs('FH_FORMCHECK', x => x.kind === 'wawa');
  check('her figure reaches the office under her name; Sugut\'s tonnes now match', w.length === 1 && w[0].estate === 'SSGT' && w[0].result === '171.9' && w[0].keyed_by === U.hq.code && /Sugut ✓ sama/.test(await txt(p, '#tb-2')), JSON.stringify(w));
  await p.context().close();

  // the estates correct their own records (new rows), then HQ comes back
  dayOf('SSGT', 14, { chit: 0, work: 0 }); dayOf('PTAN', 20); dayOf('PTAN', 23, { chit: 0 }); add('FH_TICKET_BLOCK', 'PTAN', 'SPLT', J(29), { ticket_no: '2002', block: '02', mt: 10.22, bunches: 50 });
  check('the office still refuses: Paitan\'s file figure is not keyed; a holiday not named is a missing day', sav('hq', 'PTAN', { kind: 'signed', note: '["2027-01-27"]' }) === 'bad_tb_wawa' && sav('hq', 'PTAN', { kind: 'signed', note: '[]' }) === 'bad_tb_days' && sav('hq', 'PTAN', { kind: 'signed', note: '["2027-02-01"]' }) === 'bad_form');
  p = await open('hq'); await go(p, 'field-harvest/monthend'); await p.fill('[data-tbw="PTAN"]', '246.60'); await p.click('[data-tbs="PTAN"]'); await settle(p); await settle(p);
  check('a file figure that differs keeps the sign shut', /Paitan ✗ beza 0\.02 MT/.test(await txt(p, '#tb-2')) && await p.isDisabled('#tb-sign'), await txt(p, '#tb-2'));
  await p.fill('[data-tbw="PTAN"]', '246.62'); await p.click('[data-tbs="PTAN"]'); await settle(p); await settle(p); t = await txt(p);
  check('all green: both cards tick and the sign opens', /^✓/.test(await txt(p, '#tb-n1')) && /^✓/.test(await txt(p, '#tb-n2')) && /Sugut 24 \/ 24 hari/.test(t) && /Paitan 24 \/ 24 hari/.test(t) && !(await p.isDisabled('#tb-sign')) && /Semua sama/.test(await txt(p, '#tb-why')), t.slice(0, 400)); await pic(p, 'b');
  await p.click('#tb-sign'); await p.waitForTimeout(100); check('it asks once, with each estate\'s tonnes', /Sahkan Januari 2027\?/.test(await txt(p, '#sheet')) && /171\.90 MT/.test(await txt(p, '#sheet')) && /246\.62 MT/.test(await txt(p, '#sheet')));
  await p.click('#tb-yes'); await settle(p); await settle(p); await settle(p);
  let g = recs('FH_FORMCHECK', x => x.kind === 'signed');
  check('signed: one row an estate; the office wrote the tonnes and what it checked, with the holiday named', g.length === 2 && g.find(x => x.estate === 'PTAN').result === '246.62' && JSON.parse(g.find(x => x.estate === 'SSGT').note).rest.indexOf('2027-01-27') >= 0 && JSON.parse(g.find(x => x.estate === 'SSGT').note).days === 24 && g[0].keyed_by === U.hq.code, JSON.stringify(g).slice(0, 400));
  t = await txt(p); check('the page says so: who, when, passed for pay; no limit box and no button', /Bulan disahkan · Pejabat Contoh/.test(t) && /lulus untuk gaji/.test(t) && await p.locator('#tb-sign').count() === 0 && await p.locator('#tb-lim').count() === 0, t.slice(-400)); await pic(p, 'c');
  check('the line on Perlu tindakan is gone for both', !todo('hq', 'SSGT').length && !todo('hq', 'PTAN').length && (day(2027, 1, 2, 4, 30), !todo('own', 'PTAN').length)); day(2027, 1, 2, 1, 10);
  check('signing twice is refused', sav('hq', 'SSGT', { kind: 'signed', note: '["2027-01-27"]' }) === 'bad_tb_done');
  check('a month not over cannot be signed', sav('hq', 'SSGT', { kind: 'signed', month: '2027-02', note: '[]' }) === 'bad_tb_early');
  await p.context().close();

  // a correction after the sign
  tick('SSGT', '1009', J(30), 5, [['01', 5]]); a = tb('hq'); s = E(a, 'SSGT');
  check('a record keyed after the sign shows as a change; the signed figure stays', s.changed === true && s.signed.v === 171.9 && s.mtTicket === 176.9 && todo('hq', 'SSGT').length === 1 && /berubah selepas disahkan/.test(todo('hq', 'SSGT')[0].sub));
  p = await open('hq'); await go(p, 'field-harvest/monthend'); t = await txt(p);
  check('the page says what changed and asks to sign again', /Sugut: rekod berubah selepas disahkan, 171\.90 → 176\.90 MT/.test(t) && await p.locator('#tb-signed').count() === 0, t.slice(-500)); await p.context().close();
  check('signed again with the new figure: version 2, and version 1 is still in the book', sav('hq', 'SSGT', { kind: 'wawa', result: '176.9' }) === 'ok' && sav('hq', 'SSGT', { kind: 'signed', result: '999', note: '["2027-01-27"]' }) === 'ok' && E(tb('hq'), 'SSGT').signed.ver === 2 && E(tb('hq'), 'SSGT').signed.v === 176.9 && recs('FH_FORMCHECK', x => x.kind === 'signed' && x.estate === 'SSGT').length === 2);
  check('the daily records were only added to by the estates, never changed by the check', nDaily() === n0 + 9);
  check('the maintenance forms and the piece rate form do not see these rows', (() => { const f = post(Object.assign({ action: 'forms', estate: 'SSGT', month: '2027-01' }, key('clk'))), k = post(Object.assign({ action: 'kadar', estate: 'SSGT', month: '2027-01' }, key('clk'))); return f.ok && !/"TB"/.test(JSON.stringify(f)) && k.ok && !k.checked && !k.approved; })());

  p = await open('mgr'); await go(p, 'field-harvest/monthend'); t = await txt(p);
  check('the Pengurus reads it and can change nothing', /Januari 2027/.test(t) && await p.locator('[data-tbw]').count() === 0 && await p.locator('#tb-sign').count() === 0 && await p.locator('[data-tbs]').count() === 0 && /176\.90/.test(t)); await p.context().close();
  const LT = { latihan: 1 }; a = tb('hq', '2027-01', LT); const nf = rowsOf('FH_FORMCHECK');
  check('Latihan reads the practice book and writes nothing in the real one', a.ok && (sav('hq', 'SSGT', { kind: 'wawa', result: '5' }, LT), rowsOf('FH_FORMCHECK') === nf));

  // ---------- the Bulan page: HQ's table and message ----------
  p = await open('hq'); await p.click('[data-pt="month"]'); await settle(p); await settle(p);
  check('Bulan has "Untuk kumpulan": the table button and the WhatsApp button', await p.locator('#pm-tb').count() === 1 && await p.locator('#pm-wa').count() === 1 && await p.locator('#pm-tbl').count() === 0 && await narrow(p));
  await p.click('#pm-tb'); await p.waitForTimeout(100); t = await txt(p, '#pm-tbl');
  check('the table: by company, budget, to date, %, balance, days left, needed a day, and the total', /SPLT/.test(t) && /Sugut 180\.0 10\.0 6% 170\.0 22 7\.7/.test(t) && /Jumlah/.test(t) && await narrow(p), t); await pic(p, 'd');
  await p.click('#pm-wa'); await p.waitForTimeout(100); t = await p.innerText('#pm-txt');
  check('the message is shown first, in Bahasa Malaysia, from the same figures', /BAJET LAWAN SEBENAR · Februari 2027/.test(t) && /Sugut 10\.0 \/ 180\.0 · 6% · baki 170\.0 · perlu 7\.7 sehari/.test(t) && /\*JUMLAH\*/.test(t) && /Sumber: tiket kilang dalam E-Book/.test(t), t); await pic(p, 'e');
  await p.click('#pm-no'); t = await txt(p, '#pm-ap');
  check('abandoned palm: only what E-Book holds; no balance is made up', /Baki awal pokok terbiar belum ada dalam E-Book/.test(t) && /Sugut/.test(t), t); await p.context().close();
  p = await open('mgr'); await p.click('[data-pt="month"]'); await settle(p);
  check('the Pengurus has the table but no send button', await p.locator('#pm-tb').count() === 1 && await p.locator('#pm-wa').count() === 0); await p.context().close();
  p = await open('hq', 1280); await p.click('[data-pt="month"]'); await settle(p); await p.click('#pm-tb'); check('laptop: nothing sideways', await narrow(p, 1280)); await go(p, 'field-harvest/monthend'); check('and on the month end page', await narrow(p, 1280)); await p.context().close();
  check('no page errors', !errs.length, errs.join(' | ').slice(0, 300)); await b.close();
})().catch(e => { console.log('FAIL v163 (error) — ' + e.message.slice(0, 700)); process.exitCode = 1; process.exit(1); });
