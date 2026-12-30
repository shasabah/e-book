// E-Book test: Rekod susun baru, Part A (Brief_Rekod_Susun_Baru v1.0, signed by YC Lee 30 Dec 2026 2:39 pm:
// "123 and sign . Other set up a schedule to study again"; sample "E-Book Records structure").
// - Rekod: one tile for one question, one month picker, layer 2 lines, every line opens the page that exists.
// - Rekod harian has no boxes and no print; Hasil has the three crop pages; Kerja ladang has upkeep without harvest.
// - A form opens at the first day that differs. The month report prints from Laporan.
// - Switch off: Rekod and Laporan exactly as before. Nothing is written. Made-up names and numbers only (Rule 8).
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
props.SWITCHES = JSON.stringify({ testModeOff: true, live: { 'field-harvest': E2, 'baru:rekodbaru': E2, 'baru:hujan': E2, 'baru:borang': E2, 'baru:kadar': ['MELU'] } }); clear();
const day = (est, d, n) => { const c = 'CH-' + est + d.replace(/-/g, '');
  add('FH_CHIT', est, d, { chit: c, confirmed_at: d + ' 06:20', rain_mm: '4' }); add('FH_MUSTER', est, d, { chit: c, worker_id: 'W1', muster: 'H', task_code: 'HA', block: '02', lots: '2-4', confirmed_at: d + ' 06:20' });
  add('FH_WORK', est, d, { chit: c, worker_id: 'W1', task_code: 'HA', block: '02', lot: '2-4', bunches: 184 }); add('FH_WORK', est, d, { chit: c, worker_id: 'W2', task_code: 'MAN', block: '02', lot: '2-4', ha: 1.5, qty: 6, unit: 'bag' });
  add('FH_DISPATCH', est, d, { trip: 'T' + est + d, dn_no: String(n), lorry: 'SX 1', block: '02', bunches: 184, ramp_cleared: 'Y' }); add('FH_TICKET', est, d, { ticket_no: 'K' + n, trip: 'T' + est + d, do_no: String(n), nett_mt: 3, nett_kg: 3000, bunches: 184 });
  add('FH_DAYCLOSE', est, d, { chit: c, kind: 'close', closed_by: 'STF-X', closed_at: d + ' 17:30' }); };
['2027-01-28', '2027-02-01', '2027-02-02', '2027-02-03'].forEach((d, i) => E2.forEach((e, k) => day(e, d, 7700 + i * 10 + k)));
add('FH_FORMCHECK', 'MELU', '2027-02-01', { month: '2027-02', form: 'MAN', kind: 'tick', result: 'same', keyed_by: 'CLK-X' });
add('FH_FORMCHECK', 'MELU', '2027-02-02', { month: '2027-02', form: 'MAN', kind: 'tick', result: 'diff', keyed_by: 'CLK-X' });
const total = () => L.tabs.reduce((n, t) => n + (/^FH_/.test(t.name) ? t.rows.length : 0), 0), n0 = total();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const settle = async p => { for (let i = 0; i < 4; i++) { await p.clock.runFor(1500); await p.waitForTimeout(160); } };
  async function open(who, est, o = {}) {
    const c = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(who + ': ' + e.message)); await p.clock.install({ time: new RD(NOW0.t) });
    await p.addInitScript(off => { window.EA_TEST_NOBARU_muka = 1; window.EA_TEST_NOBARU_papan = 1; window.EA_TEST_NOBARU_kertas = 1; if (off) window.EA_TEST_NOBARU_rekodbaru = 1; }, !!o.off);
    await p.route('https://script.google.com/**', async rt => { const d = rt.request().postData() || '{}'; await rt.fulfill({ status: 200, contentType: 'application/json', body: ctx.doPost({ postData: { contents: d } }) }); });
    const k = key(who); await p.goto('http://localhost:8765/index.html');
    await p.evaluate(([ph, e]) => { localStorage.clear(); const S = (a, v) => localStorage.setItem(a, JSON.stringify(v)); S('ea.phone', ph); S('ea.estate', e); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); }, [k.phone, est]);
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await settle(p);
    await p.evaluate(() => { EA.ui.closeSheet(); }); return p;
  }
  const txt = async (p, s) => (await p.innerText(s)).replace(/\s+/g, ' '), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v167-' + n + '.png' }); };
  const narrow = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hash = p => p.evaluate(() => location.hash);
  const tab = async (p, n) => { await p.evaluate(x => { EA.ui.closeSheet(); EA.homePane(x); }, n); await settle(p); await p.evaluate(() => EA.ui.closeSheet()); };
  const tiles = p => p.$$eval('#pane-rekod .rk2-t', x => x.map(y => y.dataset.rg).join()), lines = p => p.$$eval('#pane-rekod .rk2-lines button', x => x.map(y => y.dataset.rl).join());
  const tile = async (p, k) => { await p.click('#pane-rekod [data-rg="' + k + '"]'); await settle(p); }, line = async (p, k) => { await p.click('#pane-rekod [data-rl="' + k + '"]'); await settle(p); };
  const back = async p => { await p.click('#hs-back, #hs-up'); await settle(p); };

  let p = await open('rina', 'MELU'); await tab(p, 'rekod');
  check('clerk at Meliau: five tiles, one question each, in order', await tiles(p) === 'hari,hasil,kerja,orang,borang' && await p.locator('#rec-tiles').count() === 0 && /Apa jadi hari itu\?/.test(await txt(p, '#pane-rekod')), await tiles(p));
  check('one month picker at the top', await p.locator('#pane-rekod .mstep').count() === 1 && /Februari 2027/.test(await txt(p, '#rk2-pick')));
  const last = await p.locator('.rk2-t').last().boundingBox(), small = await p.$$eval('.rk2-t, #pane-rekod .mstep button', x => Math.min.apply(null, x.map(y => y.getBoundingClientRect().height)));
  check('all tiles fit one screen, none under 44 px, no sideways scrolling', last.y + last.height < 844 - 70 && small >= 44 && await narrow(p), JSON.stringify(last) + small); await pic(p, 'jubin');
  await tile(p, 'hari'); let t = await txt(p, '#room');
  check('Rekod harian: the days, with no boxes and no month report print', await hash(p) === '#field-harvest/history' && /Rekod harian/.test(t) && await p.locator('.rk-sum').count() === 0 && await p.locator('#rk-print').count() === 0 && await p.locator('#hs-list [data-day]').count() >= 3, t.slice(0, 200)); await pic(p, 'harian');
  await p.locator('#hs-list [data-day]').first().click(); await settle(p); check('a day still opens whole', /Chit|chit/.test(await txt(p, '#room'))); await p.evaluate(() => { location.hash = ''; }); await settle(p);
  check('back from a page: the Rekod tiles again', await tiles(p) === 'hari,hasil,kerja,orang,borang');
  check('a tile says what the phone already holds for the month, and asks the office nothing for it', /3 hari ada rekod/.test(await txt(p, '[data-rg="hari"]')), await txt(p, '.rk2-grid'));
  await tile(p, 'hasil'); check('Hasil: three lines', await lines(p) === 'tiket,penuai,blok' && /Berapa hasil keluar\?/.test(await txt(p, '.rk2-top'))); await pic(p, 'hasil');
  await line(p, 'tiket'); t = await txt(p, '#room'); check('Ikut tiket opens the deliveries page', /Penghantaran/.test(t) && /K7710|7710/.test(t), t.slice(0, 300));
  await back(p); check('its back button returns to the Hasil lines, not to the day list', await hash(p) === '' && await lines(p) === 'tiket,penuai,blok', await hash(p));
  await line(p, 'penuai'); check('Ikut penuai opens bunches by harvester', /Tandan/.test(await txt(p, '#room h1'))); await back(p);
  await line(p, 'blok'); check('Ikut blok opens harvest days, with harvest by lot under it', /Hari tuai/.test(await txt(p, '#room h1')) && await p.locator('#pg-box').count() === 1); await back(p);
  await p.click('#rk2-back'); await settle(p); check('the layer 2 back button returns to the tiles', await tiles(p) === 'hari,hasil,kerja,orang,borang');
  await p.click('#rk2-prev'); await settle(p); check('the month steps back', /Januari 2027/.test(await txt(p, '#rk2-pick')));
  await tile(p, 'hari'); check('and the page opens on that month', /Januari 2027/.test(await txt(p, '#hs-pick')) && await p.locator('#hs-list [data-day]').count() >= 1); await back(p);
  await p.click('#rk2-next'); await settle(p); check('next month is not offered past today', await p.locator('#rk2-next').isDisabled() && /Februari 2027/.test(await txt(p, '#rk2-pick')));
  await tile(p, 'kerja'); check('Kerja ladang: upkeep and rain', await lines(p) === 'rawat,hujan');
  await line(p, 'rawat'); t = await txt(p, '#room'); check('Rawatan ikut blok: no harvest card; the estate-today part stays where there is no Papan pemuka', /Rawatan ikut blok/.test(t) && !/Tuai · pusingan/i.test(t) && (/Aras 1/i.test(t) || /Memuat|Perlu isyarat|Pejabat belum/.test(t)), t.slice(0, 300)); await back(p);
  await line(p, 'hujan'); check('Hujan opens the rain record', await p.locator('#rn-box').count() === 1); await back(p);
  await p.click('#rk2-back'); await settle(p); await tile(p, 'orang'); check('Orang has one page, so it opens at once', await hash(p) === '#field-harvest/history' && await p.locator('#or-box').count() === 1); await back(p);
  await tile(p, 'borang'); check('Borang: the only door to the forms, two lines at Meliau', await lines(p) === 'borang,kadar');
  await line(p, 'kadar'); check('Borang upah opens', await p.locator('#ku-box').count() === 1); await back(p);
  await line(p, 'borang'); await settle(p); t = await txt(p, '#fm-box');
  check('the forms list shows the count against paper', /1 beza/.test(t), t.slice(0, 300));
  await p.click('#fm-box [data-ff="MAN"]'); await settle(p);
  check('a form opens at the first day that differs, ringed', await p.locator('.fm-cal .c.x.first').count() === 1 && (await txt(p, '.fm-cal .c.x.first')).startsWith('2'), await p.locator('.fm-cal .c.x').count() + ''); await pic(p, 'borang');
  await tab(p, 'laporan'); t = await txt(p, '#pane-laporan');
  check('Laporan: the month report, no button that opens Rekod, nothing "coming" for the estate', await p.locator('#lp-month').count() === 1 && await p.locator('#pane-laporan [data-rec]').count() === 0 && !/Akan datang/.test(t), t.slice(0, 200));
  await p.click('#lp-month'); await settle(p); check('the month report prints from there', /Laporan bulan/.test(await txt(p, '#room h1')) && await p.locator('#rk-print').count() === 1); await pic(p, 'laporan'); await p.context().close();

  p = await open('kiki', 'SSGT'); await tab(p, 'rekod'); await tile(p, 'borang');
  check('an estate with one form page: Borang opens it at once', await hash(p) === '#field-harvest/history' && await p.locator('#fm-box').count() === 1); await p.context().close();
  p = await open('adi', 'MELU', { w: 320 }); await tab(p, 'rekod');
  check('staff on a narrow phone: the same tiles, no Machines tile, no sideways scrolling', await tiles(p) === 'hari,hasil,kerja,orang,borang' && await narrow(p)); await tile(p, 'hari');
  check('staff: no print button in the Daily record', await p.locator('#rk-print').count() === 0); await p.context().close();
  p = await open('own', 'SSGT'); await tab(p, 'rekod'); t = await tiles(p);
  check('Owner at Sugut: Machines and Durian are tiles of their own', /jentera/.test(t) && /durian$/.test(t) && !/Bilik lain/.test(await txt(p, '#pane-rekod')), t); await pic(p, 'pemilik');
  const lo = await p.locator('.rk2-t').last().boundingBox(); check('Owner: seven tiles fit one screen', t.split(',').length === 7 && lo.y + lo.height < 844 - 70, t + JSON.stringify(lo));
  await tile(p, 'jentera'); check('Machines opens the vehicle page', await hash(p) === '#fleet', await hash(p));
  await p.evaluate(() => { localStorage.setItem('ea.estate', '"MELU"'); location.hash = ''; }); await p.reload(); await p.fill('#key', OWN).catch(() => {}); await settle(p); await tab(p, 'rekod');
  check('Owner at Meliau: no Durian tile', !/durian/.test(await tiles(p)), await tiles(p)); await tab(p, 'laporan'); check('Owner still sees what is coming', /Akan datang/.test(await txt(p, '#pane-laporan'))); await p.context().close();

  p = await open('rina', 'MELU', { off: 1 }); await tab(p, 'rekod');
  check('switch off: Rekod as before', await p.locator('#rec-tiles .tile').count() >= 3 && await p.locator('.rk2-t').count() === 0);
  await p.click('#rec-tiles [data-rec=""]'); await settle(p); check('switch off: Harian with its boxes and print', await p.locator('.rk-sum').count() === 1 && await p.locator('#rk-print').count() === 1);
  await p.click('.rk-sum [data-detail="mt"]'); await settle(p); await p.click('#hs-up'); await settle(p); check('switch off: back from a box returns to the day list', await hash(p) === '#field-harvest/history' && await p.locator('#hs-list').count() === 1);
  await tab(p, 'laporan'); check('switch off: Laporan as before', await p.locator('#pane-laporan [data-rec]').count() === 2 && /Akan datang/.test(await txt(p, '#pane-laporan'))); await p.context().close();
  check('nothing was written', total() === n0, total() + ' ' + n0);
  check('no page errors', !errs.length, errs.join(' | ')); await b.close();
})();
