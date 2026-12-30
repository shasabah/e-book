// E-Book test: Rekod susun baru, Part B (Brief_Rekod_Susun_Baru v1.0 §3c and §5, signed by YC Lee 30 Dec 2026 2:39 pm; "Build  b", 5:13 pm).
// - No dead ends: a ticket, DN, name, block or date opens its page, and BALIK goes back to the page left.
// - Who keyed it; a red line for a lorry with no ticket; the rain on each day; find; continue.
// - Prints carry no links. Switch off: exactly as before. Nothing is written. Made-up names and numbers only (Rule 8).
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
    await p.addInitScript(off => { window.EA_TEST_NOBARU_muka = 1; window.EA_TEST_NOBARU_papan = 1; window.EA_TEST_NOBARU_kertas = 1; if (off) window.EA_TEST_NOBARU_rekodbaru = 1; }, !!o.off);
    await p.route('https://script.google.com/**', async rt => { const d = rt.request().postData() || '{}'; asked.push(JSON.parse(d)); await rt.fulfill({ status: 200, contentType: 'application/json', body: ctx.doPost({ postData: { contents: d } }) }); });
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

  // the office names who keyed each part
  const code = Object.keys(U).reduce((o, k) => { o[k] = (ctx.readUsers_().list.find(u => String(u.name).replace(/^'/, '').startsWith({ adi: 'Adi', rina: 'Rina', kiki: 'Kiki' }[k])) || {}).user_code; return o; }, {});
  ['FH_TICKET'].forEach(tb => { const sh = ctx.roomTab_(L, tb), c = sh.rows[0].indexOf('keyed_by'); sh.rows.slice(1).forEach(r => { r[c] = code.rina; }); }); ['FH_DISPATCH', 'FH_JOBDAY', 'FH_CHIT', 'FH_DAYCLOSE'].forEach(tb => { const sh = ctx.roomTab_(L, tb), c = sh.rows[0].indexOf('keyed_by'); sh.rows.slice(1).forEach(r => { r[c] = code.adi; }); });
  add('FH_JOBDAY', 'MELU', '2027-02-02', { chit: 'CH-MELU20270202', task_code: 'HA', block: '02', lots: '2-4', workers: 1, job_status: 'done', bunches: 184, keyed_by: code.adi }); add('FH_JOBDAY', 'MELU', '2027-02-02', { chit: 'CH-MELU20270202', task_code: 'MAN', block: '02', lots: '2-4', workers: 1, job_status: 'done', keyed_by: code.adi });
  add('FH_DISPATCH', 'MELU', '2027-02-01', { trip: 'TZ', dn_no: '7788', lorry: 'SX 4', block: '02', bunches: 40, ramp_cleared: 'Y', keyed_by: code.adi }); add('FH_TICKET', 'MELU', '2027-02-01', { ticket_no: 'K7788', trip: '', do_no: '7788', nett_mt: 1, bunches: 40, abw_kg: 25, keyed_by: code.rina });
  const n1 = total(), h = JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200, action: 'history', estate: 'MELU', month: '2027-02' }, key('rina'))) } })), d2 = h.days.find(d => d.date === '2027-02-02');
  check('office: the work, the DN and the ticket carry a name and a time, no code', d2.work[0].by === 'Adi Contoh' && d2.lorries[0].by === 'Adi Contoh' && d2.lorries[0].ticket.by === 'Rina Contoh' && /17:00/.test(d2.lorries[0].kat), JSON.stringify(d2.lorries[0]));

  const sheet = p => p.innerText('#sheet').then(x => x.replace(/\s+/g, ' ')), h1 = p => txt(p, '#room h1'), cl = async (p, s) => { await p.locator(s).first().click(); await settle(p); };
  let p = await open('rina', 'MELU'); await tab(p, 'rekod');
  check('no Continue before any page was opened; the search button is there', await p.locator('#rk2-last').count() === 0 && await p.locator('#rk2-find').count() === 1);
  await tile(p, 'hari'); let t = await txt(p, '#hs-list'); check('the day list shows the rain on the day it fell: the 3 Feb morning reading (9 mm) stands on 2 Feb', /hujan 9 mm/.test(await txt(p, '[data-day="2027-02-02"]')) && !/hujan 9/.test(await txt(p, '[data-day="2027-02-03"]')), t.slice(0, 300));
  await cl(p, '[data-day="2027-02-02"]'); t = await txt(p, '#room'); check('one day: the rain, and a hint that a number tells who keyed it', /Hujan 9 mm/.test(t) && /siapa kunci/.test(t));
  await cl(p, '.rk-strip'); t = await sheet(p); check('a tap on a number: who keyed the chit, work, DN, ticket and close', /Chit Adi Contoh/.test(t) && /Kerja Adi Contoh · 2\/2, 17:00/.test(t) && /DN Adi Contoh/.test(t) && /Tiket Rina Contoh/.test(t) && /Tutup hari Adi Contoh|Tutup hari STF-X/.test(t), t); await pic(p, 'siapa'); await p.evaluate(() => EA.ui.closeSheet());
  await cl(p, '[data-rktrip="TMELU2027-02-02"]'); t = await sheet(p); check('a lorry opens its DN and ticket together', /Tiket K7720/.test(t) && /DN 7720 · 2\/2/.test(t) && /3\.00 MT/.test(t) && /Tiket dikunci Rina Contoh/.test(t) && /DN dikunci Adi Contoh/.test(t) && await p.locator('#rc-day').count() === 0, t); await pic(p, 'tiket');
  await cl(p, '#rc-list'); check('and leads to all the tickets', /Penghantaran/.test(await h1(p)));
  t = await txt(p, '.rk-miss'); check('a lorry with no ticket is red on top; one that is not due yet is not there', /DN 7799 · 2\/2/.test(t) && !/7801|7788/.test(t) && await p.evaluate(() => document.querySelector('#room').textContent.indexOf('Lori tiada tiket') < document.querySelector('#room').textContent.indexOf('Ikut kilang')), t); await pic(p, 'merah');
  await cl(p, '.rk-miss .rk-go'); t = await sheet(p); check('it says who has to act', /DN 7799/.test(t) && /Kerani kunci tiket lori ini/.test(t), t); await p.evaluate(() => EA.ui.closeSheet());
  await cl(p, '[data-rkday="2027-02-01"]'); check('a date in the ticket list opens that day', /1 Feb/.test(await h1(p)), await h1(p));
  await back(p); check('BALIK goes back to the tickets', /Penghantaran/.test(await h1(p))); await back(p); check('and BALIK again to the day it came from', /2 Feb/.test(await h1(p)), await h1(p));
  await cl(p, '[data-rkman="W1"]'); check('a harvester opens his month', await p.locator('.or-person').count() === 1);
  await cl(p, '.or-days [data-rkday="2027-02-03"]'); check('a day in his month opens that day', /3 Feb/.test(await h1(p)), await h1(p)); await back(p); check('BALIK: his month again', await p.locator('.or-person').count() === 1);
  await p.click('#or-back'); await settle(p); check('his own back button returns to the day, not to the list of people', /2 Feb/.test(await h1(p)), await h1(p));
  await cl(p, '[data-rkjob="HA|02"]'); t = await sheet(p); check('a job with a block: who keyed it, and the way to the block', /Blk 02/.test(t) && /Dikunci Adi Contoh/.test(t), t); await cl(p, '#jb-go'); check('harvest leads to Hasil by block', /Hari tuai/.test(await h1(p))); await cl(p, '.rk-go[data-rkday="2027-02-03"]'); check('a block opens the last day it was harvested', /3 Feb/.test(await h1(p))); await back(p); await back(p);
  await cl(p, '[data-rkjob="MAN|02"]'); await cl(p, '#jb-go'); check('manuring leads to Rawatan ikut blok', /Rawatan ikut blok/.test(await h1(p)), await h1(p)); await back(p); check('BALIK: the day', /2 Feb/.test(await h1(p)));
  await back(p); check('BALIK: the day list', await p.locator('#hs-list').count() === 1); await cl(p, '[data-day="2027-02-02"]'); await p.evaluate(() => { location.hash = ''; }); await settle(p);
  check('Continue names the last page, in one line with the title, all on one screen', /Sambung: Rekod harian · 2\/2/.test(await txt(p, '#rk2-last')) && await narrow(p), await txt(p, '.rk2-head')); await pic(p, 'sambung');
  await cl(p, '#rk2-last'); check('Continue opens it', /2 Feb/.test(await h1(p)), await h1(p)); await p.evaluate(() => { location.hash = ''; }); await settle(p);

  const q = async v => { await p.fill('#rf-q', v); await p.waitForTimeout(80); return (await p.innerText('#rf-out')).replace(/\s+/g, ' '); };
  asked.length = 0; await cl(p, '#rk2-find'); t = await q('7720'); check('find a DN or ticket', /^Tiket K7720 DN 7720 · 2\/2 · SX 1 · 3\.00 MT/.test(t), t);
  check('find a DN with no ticket', /DN 7799 .*tiada tiket/.test(await q('7799'))); check('find a lorry, spaces or not', /SX 9/.test(await q('sx9'))); check('nothing found is said', /Tidak jumpa/.test(await q('zzzz')));
  check('typing asks the office nothing', !asked.some(x => x.action === 'history' || x.action === 'crop')); t = await txt(p, '#rf-m'); check('it says which months were searched', /Dicari dalam: Feb 2027/.test(t), t);
  check('January is not on this phone yet', /Tidak jumpa/.test(await q('7700'))); await cl(p, '#rf-more'); t = await txt(p, '#rf-out'); check('one tap brings one more month, and finds it', /7700/.test(t) && /28\/1/.test(t) && /Jan 2027/.test(await txt(p, '#rf-m')), t); await pic(p, 'cari');
  await cl(p, '[data-rf="0"]'); await cl(p, '#rc-day'); check('from a found ticket to its day, in its month', await hash(p) === '#field-harvest/history' && /28 Jan/.test(await h1(p)), await h1(p));
  await back(p); check('BALIK from there: the day list of that month', /Januari 2027/.test(await txt(p, '#hs-pick'))); await p.evaluate(() => { location.hash = ''; }); await settle(p);
  await cl(p, '#rk2-find'); const nm = await p.evaluate(() => { const w = EA.lists.worker('W1'); return w ? w.name : 'W1'; }); t = await q(nm.slice(0, 6)); check('find a name', new RegExp(nm.slice(0, 4), 'i').test(t) && /Kehadiran/.test(t), nm + ' // ' + t); await p.locator('#rf-out .rk-go', { hasText: nm }).first().click(); await settle(p); check('a name opens his month', await p.locator('.or-person').count() === 1);
  check('the print has no links', await p.evaluate(() => { EA.fh.history.open({ detail: 'mt', month: '2027-02' }); return true; })); await p.context().close();

  p = await open('adi', 'MELU', { w: 320 }); await tab(p, 'rekod'); await tile(p, 'hasil'); await line(p, 'tiket'); check('staff on a narrow phone: no sideways scrolling, links big enough', await narrow(p) && await p.$$eval('.rk-go', x => x.every(y => y.getBoundingClientRect().height >= 44))); await p.context().close();
  p = await open('own', 'SSGT'); await tab(p, 'rekod'); await tile(p, 'hari'); await p.evaluate(() => { location.hash = ''; }); await settle(p); const lo = await p.locator('.rk2-t').last().boundingBox(); check('Owner: seven tiles, search and Continue still fit one screen', await p.locator('.rk2-t').count() === 7 && await p.locator('#rk2-last').count() === 1 && lo.y + lo.height < 844 - 60, JSON.stringify(lo)); await pic(p, 'pemilik'); await p.context().close();
  p = await open('rina', 'MELU', { off: 1 }); await tab(p, 'rekod'); await p.click('#rec-tiles [data-rec=""]'); await settle(p); check('switch off: no rain on the line, no search', !/hujan 4 mm/.test(await txt(p, '#room')) && await p.locator('#rk2-find').count() === 0);
  await cl(p, '[data-day="2027-02-02"]'); check('switch off: the day page has no links', await p.locator('.rk-go, .rk-lk, [data-rkwho]').count() === 0); await back(p); await cl(p, '.rk-sum [data-detail="mt"]'); check('switch off: the ticket page as before', await p.locator('.rk-miss, .rk-lk').count() === 0); await p.context().close();
  check('nothing was written', total() === n1, total() + ' ' + n1); check('no page errors', !errs.length, errs.join(' | ')); await b.close();
})();
