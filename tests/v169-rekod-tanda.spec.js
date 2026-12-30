// E-Book test: Rekod susun baru, Part C (Brief_Rekod_Susun_Baru v1.0 §5, signed by YC Lee 30 Dec 2026 2:39 pm; "Ok build c", 7:31 pm).
// - Four more records against paper: harvester bunch record, DN book, attendance book, rain form. One tick a day, by the clerk.
// - A tick stands only while the day's figures are the ones she ticked. A changed tick is a new row (Rule 4).
// - SEMAK PETAK moves from Rekod to Kerja; it saves exactly what it saved before.
// - Switch off: as Part B. Old office: said plainly. Made-up names and numbers only (Rule 8).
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
const RD = Date, NOW0 = { t: RD.UTC(2027, 1, 4, 1, 30) };   // Thu 4 Feb 2027, 9:30 am in Sabah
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
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } })), OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['adi', 'Adi Contoh', 'Staff', ['MELU']], ['rina', 'Rina Contoh', 'Clerk', ['MELU']], ['kiki', 'Kiki Contoh', 'Clerk', ['SSGT']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1'], clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
let q = 0;
const add = (tab, est, d, o) => { const r = Object.assign({ id: tab + (++q), date: d, company: 'SPLT', estate: est, keyed_by: 'STF-X', keyed_at: d + ' 17:00', received_at: d + ' 17:00', status: 'active' }, o), sh = ctx.roomTab_(L, tab); sh.rows.push(sh.rows[0].map(c => r[c] == null ? '' : String(r[c]))); clear(); };
const E2 = ['MELU', 'SSGT'];
props.SWITCHES = JSON.stringify({ testModeOff: true, live: { 'field-harvest': E2, 'baru:rekodbaru': E2, 'baru:hujan': E2, 'baru:borang': E2, 'baru:kadar': ['MELU'], 'baru:rekodtanda': ['MELU'] } }); clear();
const day = (est, d, n) => { const c = 'CH-' + est + d.replace(/-/g, '');
  add('FH_CHIT', est, d, { chit: c, confirmed_at: d + ' 06:20', rain_mm: d === '2027-02-03' ? '9' : '4' }); add('FH_MUSTER', est, d, { chit: c, worker_id: 'W1', muster: 'H', task_code: 'HA', block: '02', lots: '2-4', confirmed_at: d + ' 06:20' });
  add('FH_WORK', est, d, { chit: c, worker_id: 'W1', task_code: 'HA', block: '02', lot: '2-4', bunches: 184 }); add('FH_WORK', est, d, { chit: c, worker_id: 'W2', task_code: 'MAN', block: '02', lot: '2-4', ha: 1.5, qty: 6, unit: 'bag' });
  add('FH_DISPATCH', est, d, { trip: 'T' + est + d, dn_no: String(n), lorry: 'SX 1', block: '02', bunches: 184, ramp_cleared: 'Y' }); add('FH_TICKET', est, d, { ticket_no: 'K' + n, trip: 'T' + est + d, do_no: String(n), nett_mt: 3, nett_kg: 3000, bunches: 184 });
  add('FH_DAYCLOSE', est, d, { chit: c, kind: 'close', closed_by: 'STF-X', closed_at: d + ' 17:30' }); };
['2027-01-28', '2027-02-01', '2027-02-02', '2027-02-03'].forEach((d, i) => E2.forEach((e, k) => day(e, d, 7700 + i * 10 + k)));
add('FH_FORMCHECK', 'MELU', '2027-02-01', { month: '2027-02', form: 'MAN', kind: 'tick', result: 'same', keyed_by: 'CLK-X' });
add('FH_FORMCHECK', 'MELU', '2027-02-02', { month: '2027-02', form: 'MAN', kind: 'tick', result: 'diff', keyed_by: 'CLK-X' });
add('FH_DISPATCH', 'MELU', '2027-02-02', { trip: 'TX', dn_no: '7799', lorry: 'SX 9', block: '02', bunches: 60, ramp_cleared: 'Y', keyed_by: U.adi.code || U.adi.user_code });
add('FH_DISPATCH', 'MELU', '2027-02-04', { trip: 'TY', dn_no: '7801', lorry: 'SX 9', block: '02', bunches: 20, ramp_cleared: 'Y' });
const total = () => L.tabs.reduce((n, t) => n + (/^FH_/.test(t.name) ? t.rows.length : 0), 0), n0 = total();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const settle = async p => { for (let i = 0; i < 4; i++) { await p.clock.runFor(1500); await p.waitForTimeout(160); } };
  const asked = []; async function open(who, est, o = {}) {
    const c = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(who + ': ' + e.message)); await p.clock.install({ time: new RD(NOW0.t) });
    await p.addInitScript(off => { window.EA_TEST_NOBARU_muka = 1; window.EA_TEST_NOBARU_papan = 1; window.EA_TEST_NOBARU_kertas = 1; if (off) window.EA_TEST_NOBARU_rekodtanda = 1; }, !!o.off);
    await p.route('https://script.google.com/**', async rt => { const d = rt.request().postData() || '{}'; asked.push(JSON.parse(d)); await rt.fulfill({ status: 200, contentType: 'application/json', body: ctx.doPost({ postData: { contents: d } }) }); });
    const k = key(who); await p.goto('http://localhost:8765/index.html');
    await p.evaluate(([ph, e]) => { localStorage.clear(); const S = (a, v) => localStorage.setItem(a, JSON.stringify(v)); S('ea.phone', ph); S('ea.estate', e); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); }, [k.phone, est]);
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await settle(p);
    await p.evaluate(() => { EA.ui.closeSheet(); }); return p;
  }
  const txt = async (p, s) => (await p.innerText(s)).replace(/\s+/g, ' '), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v169-' + n + '.png' }); };
  const narrow = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hash = p => p.evaluate(() => location.hash);
  const tab = async (p, n) => { await p.evaluate(x => { EA.ui.closeSheet(); EA.homePane(x); }, n); await settle(p); await p.evaluate(() => EA.ui.closeSheet()); };
  const tiles = p => p.$$eval('#pane-rekod .rk2-t', x => x.map(y => y.dataset.rg).join()), lines = p => p.$$eval('#pane-rekod .rk2-lines button', x => x.map(y => y.dataset.rl).join());
  const tile = async (p, k) => { await p.click('#pane-rekod [data-rg="' + k + '"]'); await settle(p); }, line = async (p, k) => { await p.click('#pane-rekod [data-rl="' + k + '"]'); await settle(p); };
  const back = async p => { await p.click('#hs-back, #hs-up'); await settle(p); };

  const code = {}; ctx.readUsers_().list.forEach(u => { code[String(u.name).replace(/^'/, '').split(' ')[0].toLowerCase()] = u.user_code; });
  const ask = (who, o) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200, estate: 'MELU', month: '2027-02' }, o, key(who))) } }));
  add('FH_MUSTER', 'MELU', '2027-02-02', { chit: 'CH-MELU20270202', worker_id: 'W1', muster: 'H', task_code: 'MAN', block: '02' }); add('FH_MUSTER', 'MELU', '2027-02-02', { chit: 'CH-MELU20270202', worker_id: 'W2', muster: 'A' });
  add('FH_CHIT', 'MELU', '2027-02-04', { chit: 'CH-MELU20270204', confirmed_at: '2027-02-04 06:20', rain_mm: '' }); add('FH_WORK', 'MELU', '2027-02-01', { id: 'IMP-1', chit: '', worker_id: 'W9', task_code: 'HA', block: '02', bunches: 999, keyed_by: 'IMPORT' });
  let k = ask('rina', { action: 'kertas' }), D = (r, d) => k.recs[r].days.find(x => x.d === '2027-02-0' + d);
  check('office: bunches by harvester, old data left out; a day with a chit and no harvest is there too', D('T', 1).v === 184 && D('T', 1).n === 1 && D('T', 4).v === 0 && k.recs.T.days.length === 4, JSON.stringify(k.recs.T.days));
  check('office: the DN book lists the DN numbers', D('D', 2).n === 2 && D('D', 2).t === '7720 · 7799' && D('D', 2).v === 244, JSON.stringify(D('D', 2)));
  check('office: attendance counts a man with two jobs once', D('A', 2).v === 1 && D('A', 2).n === 1, JSON.stringify(D('A', 2)));
  check('office: the rain stands on the day it fell; a morning without a reading shows as none', D('H', 2).v === '9' && D('H', 1).v === '4' && D('H', 3).v === '' && k.recs.H.days.every(x => x.d < '2027-02-04'), JSON.stringify(k.recs.H.days));
  const put = (who, o) => { const r = Object.assign({ id: 'Z' + (++q), date: '2027-02-02', company: 'SPLT', estate: 'MELU', keyed_at: '2027-02-04 09:00', status: 'active', month: '2027-02', form: 'REC-T', kind: 'tick', result: 'same', note: 'x' }, o); return JSON.stringify(ask(who, { action: 'saveBatch', items: [{ tab: 'FH_FORMCHECK', row: r }] })); };
  const rowsOf = () => { const sh = ctx.roomTab_(L, 'FH_FORMCHECK'), c = sh.rows[0].indexOf('form'); return sh.rows.filter(r => /^REC-/.test(r[c])).length; };

  const cl = async (p, s) => { await p.locator(s).first().click(); await settle(p); }, h1 = p => txt(p, '#room h1'), tk = d => '[data-kt="2027-02-0' + d + '"]', cls = (p, d) => p.getAttribute(tk(d), 'class');
  let p = await open('rina', 'MELU'); await tab(p, 'rekod'); await tile(p, 'borang'); check('Borang: the old forms, then the four records, in order', (await lines(p)) === 'borang,kadar,ktT,ktD,ktA,ktH', await lines(p));
  await line(p, 'ktT'); let t = await txt(p, '#room'); check('bunch record: every day with its figure and harvesters', /Rekod tandan penuai/.test(await h1(p)) && /184 tandan ?1 penuai/.test(t) && /Tiada tuai/.test(t), t.slice(0, 500)); check('she may tick here, so it does not say view only', !/LIHAT SAHAJA/.test(t)); await pic(p, 'tandan');
  await cl(p, tk(1)); check('one tap: same', / t$/.test(await cls(p, 1))); await cl(p, tk(2)); await cl(p, tk(2)); check('two taps: different, and who corrects it is said', / x$/.test(await cls(p, 2)) && /1 hari beza dengan kertas/.test(await txt(p, '.fm-bad')) && /Staf betulkan di Kerja/.test(await txt(p, '.fm-bad')));
  await p.evaluate(() => EA.send && EA.send()); await settle(p); k = ask('rina', { action: 'kertas' }); check('the office holds the ticks, with her name', D('T', 1).r === 'same' && D('T', 1).by === 'Rina Contoh' && D('T', 2).r === 'diff', JSON.stringify([D('T', 1), D('T', 2)]));
  check('a changed tick is a new row, nothing deleted', rowsOf() === 3, String(rowsOf()));
  await pic(p, 'beza'); await cl(p, '[data-rkday="2027-02-02"]'); check('a day opens its full record', /2 Feb/.test(await h1(p)), await h1(p)); await back(p); check('BALIK: the check again', /Rekod tandan penuai/.test(await h1(p)));
  add('FH_WORK', 'MELU', '2027-02-01', { chit: 'CH-MELU20270201', worker_id: 'W3', task_code: 'HA', block: '02', lot: '2-4', bunches: 10 }); k = ask('rina', { action: 'kertas' });
  check('figures changed after the tick: the tick no longer stands, on this record only', D('T', 1).r === '' && D('T', 1).was === 'same' && D('D', 1).sig && D('T', 2).r === 'diff');
  await p.evaluate(() => { EA.fh.kertas.reset(); }); await back(p); await line(p, 'ktT'); check('the screen asks to check that day again', /↻/.test(await p.innerText(tk(1))) && /berubah selepas ditanda/.test(await txt(p, '#kt-box')), await txt(p, '#kt-box'));
  await p.context().setOffline(true); await cl(p, tk(1)); check('no signal: the tick shows at once and waits', / t$/.test(await cls(p, 1))); await p.context().setOffline(false); await p.evaluate(() => EA.send && EA.send()); await settle(p); k = ask('rina', { action: 'kertas' }); check('and reaches the office later', D('T', 1).r === 'same');
  await back(p); check('BALIK: the Borang lines, with how far each agrees', /2 \/ 4 hari sama|1 \/ 4 hari sama · 1 beza/.test(await txt(p, '[data-rl="ktT"]')), await txt(p, '[data-rl="ktT"]')); await pic(p, 'borang');
  await line(p, 'ktD'); check('DN book: numbers to lay beside the book', /2 lori · 244 tandan ?DN 7720 · 7799/.test(await txt(p, '#kt-box')), await txt(p, '#kt-box')); await pic(p, 'dn'); await back(p); await line(p, 'ktA'); check('attendance', /1 hadir ?1 tidak/.test(await txt(p, '#kt-box'))); await back(p); await line(p, 'ktH'); check('rain', /9 mm/.test(await txt(p, '#kt-box')) && /Tiada bacaan/.test(await txt(p, '#kt-box'))); await pic(p, 'hujan');
  check('the clerk has no CHECK LOTS', await p.evaluate(() => !EA.fh.petak.on('MELU'))); await p.context().close();

  // the clean weeks: count only full weeks, every day the same
  check('clean weeks: a week with a day not ticked is not clean', k.recs.T.weeks.length === 5 && !k.recs.T.weeks.some(w => w.over && w.work && w.same === w.work)); const j = ask('rina', { action: 'kertas', month: '2027-01' }).recs.T.days.find(x => x.d === '2027-01-28'); put('rina', { date: '2027-01-28', month: '2027-01', note: j.sig }); k = ask('rina', { action: 'kertas' }); check('its days all the same: clean', k.recs.T.weeks.filter(w => w.over && w.work && w.same === w.work).length === 1, JSON.stringify(k.recs.T.weeks));
  const n1 = rowsOf(); put('adi', { note: 'm1' }); check('the staff may not tick', rowsOf() === n1); put('rina', { kind: 'checked', result: 'yes' }); put('rina', { form: 'REC-Z' }); put('rina', { date: '2027-02-05' }); put('rina', { note: '' }); check('refused: a sign, an unknown record, a coming day, a tick without its mark', rowsOf() === n1, rowsOf() + ' ' + n1);
  const f = ask('rina', { action: 'forms' }); check('the maintenance forms and their ticks do not change', f.ok && f.forms.length === 1 && f.forms[0].days['1'].r === 'same' && f.forms[0].days['2'].r === 'diff', JSON.stringify(f.forms[0] && f.forms[0].days));

  // CHECK LOTS in Kerja
  p = await open('adi', 'MELU', { w: 360 }); await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await settle(p); check('Kerja: the staff finds SEMAK PETAK', await p.locator('#wk-petak').count() === 1); await pic(p, 'kerja');
  await cl(p, '#wk-petak'); check('its own page, manuring and spraying only', /Semak petak/.test(await h1(p)) && await p.locator('[data-pg^="HA."]').count() === 0 && await p.locator('[data-pg^="CPS."]').count() > 0, await txt(p, '#room'));
  await cl(p, '[data-pg="CPS.02"]'); await cl(p, '[data-pgtick="CPS.02"]'); await pic(p, 'petak'); const lot = await p.evaluate(() => document.querySelector('[data-pglot]').dataset.pglot.split('|')[1]); await p.locator('[data-pglot]').first().dispatchEvent('click'); await settle(p); await cl(p, '[data-pgsave]'); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  const ls = ctx.roomTab_(L, 'LIST_LOTSTART'), ix = c => ls.rows[0].indexOf(c), row = ls.rows[ls.rows.length - 1]; check('SIMPAN writes one lot row, as before', ls.rows.length === 2 && row[ix('lot')] === lot && row[ix('task_code')] === 'CPS' && !!row[ix('done_on')], JSON.stringify(row));
  check('no sideways scrolling', await narrow(p)); await cl(p, '#pk-back'); check('back to Kerja', await hash(p) === '#field-harvest/work');
  await tab(p, 'rekod'); await tile(p, 'kerja'); await line(p, 'rawat'); await cl(p, '[data-pg="CPS.02"]'); check('Rekod only shows: no tick there, a link to Kerja', await p.locator('[data-pgtick]').count() === 0 && await p.locator('#pg-box a[href="#field-harvest/petak"]').count() === 1);
  await back(p); await p.evaluate(() => { location.hash = ''; }); await settle(p); await tab(p, 'rekod'); await tile(p, 'borang'); await line(p, 'ktT'); check('the staff sees the ticks and cannot tap them', await p.locator('[data-kt]').count() === 0 && await p.locator('.kt-k').count() === 4); await p.context().close();

  // switch off; another estate; an old office
  p = await open('rina', 'MELU', { off: 1 }); await tab(p, 'rekod'); await tile(p, 'borang'); check('switch off: only the forms of before', (await lines(p)) === 'borang,kadar', await lines(p)); await p.context().close();
  p = await open('adi', 'MELU', { off: 1 }); await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await settle(p); check('switch off: no SEMAK PETAK in Kerja', await p.locator('#wk-petak').count() === 0); await tab(p, 'rekod'); await tile(p, 'kerja'); await line(p, 'rawat'); await cl(p, '[data-pg="CPS.02"]'); check('switch off: it is still on Rawatan ikut blok', await p.locator('[data-pgtick="CPS.02"]').count() === 1); await p.context().close();
  p = await open('kiki', 'SSGT'); await tab(p, 'rekod'); check('Sugut, not switched on: Borang opens as before', await p.evaluate(() => !EA.fh.kertas.on('SSGT'))); await p.context().close();
  const real = ctx.kertas_; ctx.kertas_ = () => ({ ok: false, error: 'unknown_action' }); clear(); p = await open('rina', 'MELU'); await tab(p, 'rekod'); await tile(p, 'borang'); await line(p, 'ktA'); check('an old office script is said plainly', /Pejabat belum ada semakan ini/.test(await txt(p, '#kt-box')), await txt(p, '#kt-box')); ctx.kertas_ = real; await p.context().close();
  check('no page errors', !errs.length, errs.join(' | ')); await b.close();
})();
