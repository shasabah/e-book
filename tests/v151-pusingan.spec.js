// E-Book test · Pusingan tuai, the harvesting round (rooms/field/pusingan.js). Brief_Pusingan_Tuai v1.0, signed by YC Lee
// 17 Dec 2026. The phone talks to the real office script here, which this work does not change.
// - The one rule: day 1 = first harvest after 5 or more days with none in the block; Sundays and holidays count; late over 15.
// - Fixed copy of the days Sugut harvested to 17 Dec 2026, 5:30 pm: Blk 01 · 02 · 03 · 04 = 21 · 6 · 32 · 10 (brief §5).
// - Six places: Rekod sheet, chit box, print, the staff's card, the manager's card, one Perlu tindakan line per late block.
// - Read only: no row is ever sent, and the chit and Kerja go to the office the same with the switch on and off.
// Only the days are real; every name and every bunch count here is made up. The clock is fixed at Thu 17 Dec 2026, 5:30 pm.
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
const RD = Date, NOW0 = { t: RD.UTC(2026, 11, 17, 9, 30) };   // Thu 17 Dec 2026, 5:30 pm in Sabah
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t; } }
ctx.Date = FD;
vm.createContext(ctx); vm.runInContext(code, ctx);
ctx.setupTestCopy();
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['staff', 'Staf Contoh', 'Staff', ['SSGT']], ['clerk', 'Kerani Contoh', 'Clerk', ['SSGT']], ['mgr', 'Pengurus Contoh', 'Manager', ['SSGT', 'PTAN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; const wipe = () => Object.keys(cache).filter(k => /^rd\||^gen/.test(k)).forEach(k => delete cache[k]); Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); wipe(); };
const rowsAll = () => L.getSheets().filter(s => /^FH_/.test(s.name)).map(s => s.name + ':' + s.rows.length).sort().join(' ');
let seq = 0;
const row = (tab, d, o, est) => put(tab, Object.assign({ id: 'T' + (++seq), date: d, company: 'SPLT', estate: est || 'SSGT', keyed_by: 'STF-X', keyed_at: d + ' 17:00', phone: 'P13', status: 'active', received_at: d + ' 17:01' }, o));
const ha = (d, b, lots, o, est) => String(lots || '').split(' ').forEach(l => row('FH_WORK', d, Object.assign({ worker_id: 'WA', task_code: 'HA', block: b, lot: l, bunches: '50' }, o), est));
['A', 'B', 'C'].forEach((n, i) => put('LIST_PEOPLE', { id: 'LP' + i, date: '2026-10-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'X', keyed_at: '2026-10-01 08:00', status: 'active', worker_id: 'W' + n, name: 'Pekerja ' + n, active: 'Y', gang: 'Tuai · Harvest' }));
const LF = { keyed_by: 'IMPORT' };   // Data lama: loaded from the estate's old files, no lots
const D = (m, ds) => ds.map(x => '2026-' + m + '-' + String(x).padStart(2, '0'));
// Block 01: Oct 21–31, then a new round on 27 Nov. Block 02: 12 Dec. Block 03: 16 Nov. Block 04: helpers from Paitan 8–9 Dec.
D('10', [21, 22, 23, 24, 26, 27, 28, 29, 30, 31]).forEach((d, i) => ha(d, '01', '1-' + (i + 1)));
D('11', [27, 28, 29, 30]).concat(D('12', [2, 3, 4, 5, 7, 8, 9, 10, 11])).forEach((d, i) => ha(d, '01', i < 12 ? '1-' + (i * 2 + 1) + ' 1-' + (i * 2 + 2) : '1-25'));
D('10', [2, 3, 4]).forEach(d => ha(d, '02', '', LF)); D('11', [2, 3, 4, 5, 6, 7, 8]).forEach((d, i) => ha(d, '02', '2-' + (i + 1))); D('12', [12, 14, 16]).forEach((d, i) => ha(d, '02', '2-' + (i * 3 + 1) + ' 2-' + (i * 3 + 2) + ' 2-' + (i * 3 + 3)));
D('10', [12, 13, 14, 15, 16, 17, 18, 19]).forEach(d => ha(d, '03', '', LF));
D('11', [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26]).forEach((d, i) => ha(d, '03', [0, 1, 2, 3].map(k => i * 4 + k + 1).filter(n => n <= 36).map(n => '3-' + n).join(' ') || '3-1'));
D('10', [5, 6, 7, 8, 9, 10, 11]).forEach(d => ha(d, '04', '', LF)); D('11', [9, 11, 12, 13, 14, 15, 16]).forEach((d, i) => ha(d, '04', '4-' + (20 + i)));
ha('2026-12-08', '04', '4-1 4-2 4-3 4-4 4-5 4-6 4-7 4-8', { worker_id: 'PTANSC1', home_estate: 'PTAN' }); ha('2026-12-09', '04', '4-9 4-10 4-11 4-12 4-13 4-14 4-15 4-16', { worker_id: 'PTANSC1', home_estate: 'PTAN' });
// a removed line and a line of another job never start a round; a chit that names a lot is not a harvest
row('FH_WORK', '2026-12-15', { worker_id: 'WB', task_code: 'HA', block: '03', lot: '3-40', bunches: '40', status: 'removed' }); row('FH_WORK', '2026-12-16', { worker_id: 'WB', task_code: 'LF', block: '04', lot: '4-30', qty: '3', unit: 'bag' });
row('FH_MUSTER', '2026-12-17', { chit: 'MC-SSGT-P13-20261217-1', worker_id: 'WB', muster: 'H', task_code: 'HA', block: '03', lots: '3-41' });
// Paitan: harvest with no block (as loaded today)
D('12', [14, 15, 16]).forEach(d => ha(d, '', '', { worker_id: 'PTANSC1' }, 'PTAN'));
row('FH_CHIT', '2026-12-16', { chit: 'MC-SSGT-P13-20261216-1', rain_mm: '0', confirmed_at: '2026-12-16 06:20' }); row('FH_DAYCLOSE', '2026-12-16', { kind: 'close', chit: 'MC-SSGT-P13-20261216-1' });
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], out = process.argv[2];
  const start = rowsAll();
  async function open(who, o) {
    o = Object.assign({ est: 'SSGT', on: ['SSGT', 'PTAN'] }, o || {});
    const c = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(who + ': ' + e.message));
    const log = { asks: [], sent: [], off: false }; p.log = log;
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => {
      const bd = rt.request().postData() || '{}', q = JSON.parse(bd); log.asks.push(q.action + (q.month ? ' ' + q.estate + ' ' + q.month : ''));
      if (log.off) return rt.abort();
      let r;
      if (q.items) { q.items.forEach(i => log.sent.push(i)); r = { ok: true, results: q.items.map(i => ({ ok: true, id: i.row.id })) }; }   // kept here, not written: every phone starts from the same book
      else { wipe(); r = JSON.parse(ctx.doPost({ postData: { contents: bd } })); }
      if (r.sw || q.action === 'login' || q.action === 'switches') r.sw = Object.assign({ cleanFrom: '' }, r.sw, { testModeOff: true, live: Object.assign({ 'field-harvest': ['SSGT', 'PTAN'] }, o.on.length ? { 'baru:pusingan': o.on } : {}) });
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    const pin = who === 'owner' ? OWN : U[who].pin, ph = who === 'owner' ? 'P01' : U[who].phone;
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); if (a.en) localStorage.setItem('ea.lang', JSON.stringify('en')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph, est: o.est, en: o.en });
    await p.reload(); await p.fill('#key', pin); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(1200);
    await p.evaluate(() => EA.ui.closeSheet && EA.ui.closeSheet());
    return p;
  }
  const rekod = async p => { await p.evaluate(() => { EA.homePane('rekod'); }); await p.waitForTimeout(200); await p.click('#pane-rekod [data-rec="pusingan"]'); await p.waitForSelector('.ps-g'); await p.waitForTimeout(700); };
  const fits = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

  // ---- 1 · the rule, on the fixed copy
  let p = await open('staff');
  let S = await p.evaluate(() => { const s = EA.fh.pusingan.state('SSGT'); return { ok: s.ok, b: s.blocks.map(x => ({ b: x.b, day: x.day, start: x.start, sure: x.sure, late: x.late, lens: x.lens, done: x.done, wait: x.wait })) }; });
  const g = n => S.b.find(x => x.b === n) || {};
  check('17 Dec, 5:30 pm: Blk 01 · 02 · 03 · 04 = 21 · 6 · 32 · 10', S.b.map(x => x.day).join(' · ') === '21 · 6 · 32 · 10', JSON.stringify(S.b));
  check('the starts: 27 Nov, 12 Dec, 16 Nov, and 8 Dec from the Paitan helpers\' harvest', S.b.map(x => x.start).join() === '2026-11-27,2026-12-12,2026-11-16,2026-12-08' && S.b.every(x => x.sure));
  check('late is over 15 days: Blk 01 and 03 only', S.b.filter(x => x.late).map(x => x.b).join() === '01,03');
  check('the last rounds, start to start: Blk 01 37 days; Blk 02 40 then 31; Blk 03 35; Blk 04 29 then 35', g('01').lens.join() === '37' && g('02').lens.join() === '40,31' && g('03').lens.join() === '35' && g('04').lens.join() === '29,35', JSON.stringify(S.b.map(x => x.lens)));
  check('lots waiting = lots with no harvest since the round started; a lot only named on today\'s chit still waits', g('03').done === 36 && g('03').wait === 7 && g('02').wait === 31 && g('04').wait === 26 && g('01').wait === 14, JSON.stringify(S.b.map(x => [x.b, x.done, x.wait])));
  const rule = await p.evaluate(() => { const R = (ds, f) => EA.fh.pusingan.rounds(Object.fromEntries(ds.map(d => [d, 1])), f || '2026-09-01').map(x => x.start + (x.sure ? '' : '?')).join();
    return { four: R(['2026-11-02', '2026-11-07']), five: R(['2026-11-02', '2026-11-08']), year: R(['2026-12-30', '2027-01-02', '2027-01-08']), cut: R(['2026-09-03', '2026-09-20']) }; });
  check('4 days with no harvest stay inside the round; 5 days start a new one', rule.four === '2026-11-02' && rule.five === '2026-11-02,2026-11-08', JSON.stringify(rule));
  check('the count runs over New Year', rule.year === '2026-12-30,2027-01-08');
  check('a round already going when the records held begin is marked unsure, never given a false start', rule.cut === '2026-09-03?,2026-09-20');

  // ---- 4 · the staff's Hari ini
  let t = await p.innerText('#pusingan');
  check('staff, Hari ini: one line per block, lots waiting, the latest block named', await p.locator('#pusingan .ps-r').count() === 4 && /Blok 03/.test(t) && /7 petak menunggu/.test(t) && /Paling lewat: Blok 03, hari ke-32/.test(t), t.slice(0, 400));
  check('the card sits under the day\'s steps', await p.evaluate(() => document.getElementById('today').nextElementSibling.id === 'pusingan' && !document.getElementById('today').hidden));
  await p.click('#pusingan [data-psb="SSGT03"]'); t = await p.innerText('#pusingan .ps-det');
  check('a tap shows the lots: 3-37 not yet, 3-1 days since', /3-37 · belum/.test(t) && /3-1 · 21 hr/.test(t), t.slice(0, 300));
  check('no sideways scroll on a phone', await fits(p));
  if (out) await p.screenshot({ path: out + '/ps-staff.png', fullPage: true });
  await p.evaluate(() => EA.homePane('rekod')); await p.waitForTimeout(150);
  check('the card stays on Hari ini only', !(await p.isVisible('#pusingan')));
  await p.evaluate(() => EA.homePane('today')); await p.waitForTimeout(150);
  await p.click('#pusingan [data-psgo]'); await p.waitForSelector('.ps-g'); await p.waitForTimeout(500);

  // ---- 1 · Rekod › Pusingan tuai
  const cell = (blk, d) => p.evaluate(a => { const r = Array.from(document.querySelectorAll('.ps-g tbody tr')).find(x => x.children[0].textContent.indexOf('Blk ' + a[0]) === 0), c = r.children[a[1]]; return c.textContent + '|' + c.className; }, [blk, d]);
  check('the button opens Rekod › Pusingan tuai', /Pusingan tuai/.test(await p.textContent('#room h1')) && await p.locator('.ps-g tbody tr').count() === 5);
  check('the grid counts up every day, Sunday too, and goes back to 1 on a new round', /^20\|/.test(await cell('03', 5)) && /^21\|/.test(await cell('03', 6)) && /^1\|y/.test(await cell('02', 12)) && /^2\|/.test(await cell('02', 13)));
  check('yellow = harvested, red = over 15, today marked', /y/.test(await cell('01', 10)) && /^14\|y$/.test(await cell('01', 10)) && /^32\|.*late.*today/.test(await cell('03', 17)) && /late/.test(await cell('02', 11)));
  check('Sunday 6 Dec is pink; the grid ends today', await p.evaluate(() => { const h = document.querySelectorAll('.ps-g thead th'); return h[6].className === 'su' && h[7].className === '' && h.length === 18; }));
  check('hectares on each row; ✓ under the day closed in E-Book', /33\.20 ha/.test(await p.innerText('.ps-g')) && await p.evaluate(() => document.querySelector('.ps-g .tc').children[16].textContent === '✓' && document.querySelector('.ps-g .tc').children[15].textContent === ''));
  t = await p.innerText('[data-psc="03"]');
  check('the block card: round day, start, lots done and waiting, last round', /32/.test(t) && /16 Nov/.test(t) && /36 petak siap, 7 menunggu/.test(t) && /pusingan lalu 35 hari/.test(t), t);
  await p.click('[data-psc="03"]'); check('a tap opens its lots', /3-43 · belum/.test(await p.innerText('.ps-det')));
  check('the staff has no print button', await p.locator('#ps-print').count() === 0);
  check('the sheet scrolls in its own box, not the page', await fits(p));
  if (out) await p.screenshot({ path: out + '/ps-rekod.png', fullPage: true });
  await p.click('#hs-prev'); await p.waitForTimeout(900);
  check('November: Blk 03 day 1 on the 16th; Blk 01 is 1 again on the 27th; 30 days', /^1\|y/.test(await cell('03', 16)) && /^1\|y/.test(await cell('01', 27)) && /^37\|/.test(await cell('01', 26)) && await p.locator('.ps-g thead th').count() === 31, await cell('01', 26));
  const n0 = p.log.asks.length; await p.click('[data-psc="02"]'); await p.waitForTimeout(500);
  check('a tap asks the office nothing', p.log.asks.length === n0);
  const crops = p.log.asks.filter(x => /^crop/.test(x)), times = {}; crops.forEach(x => { times[x] = (times[x] || 0) + 1; });
  check('each month is asked for once (no loop)', Object.keys(times).every(k => times[k] === 1) && crops.includes('crop SSGT 2026-09') && p.log.asks.filter(x => x === 'rounds').length <= 2, JSON.stringify(times));

  // ---- no signal, and this phone's own Kerja
  p.log.off = true; await p.context().setOffline(true);
  await p.evaluate(() => { const w = JSON.parse(localStorage.getItem('fh.work') || '[]'); w.push({ chit: 'X1', date: '2026-12-17', estate: 'SSGT', rec: { lines: [{ worker_id: 'WA', task_code: 'HA', block: '03', lot: '3-37', bunches: '60' }], jobs: [] } }); localStorage.setItem('fh.work', JSON.stringify(w)); location.hash = ''; });
  await p.waitForTimeout(400);
  S = await p.evaluate(() => EA.fh.pusingan.state('SSGT').blocks.map(x => x.day + '/' + x.wait).join(' '));
  check('no signal: the round still shows, and today\'s own harvest in Blk 03 starts a new round at once', S === '21/14 6/31 1/41 10/26', S);   // 41: 3-37 keyed here, and 3-41 on today's chit counts now that the block was harvested today
  check('nothing was sent by looking', p.log.sent.length === 0);
  await p.context().close();

  // ---- 5 and 6 · the manager
  p = await open('mgr'); t = await p.innerText('#pusingan');
  check('manager: each estate he looks after; last rounds and the average', /Sugut · 4 blok · 2 lewat/.test(t) && /pusingan lalu 40, 31 hari/.test(t) && /purata 35 hari/.test(t), t.slice(0, 500));
  check('Paitan: harvest with no block says so, no number', /Paitan/.test(t) && /Belum dapat dikira: tuaian belum ada blok/.test(t));
  let td = await p.evaluate(() => Array.from(document.querySelectorAll('#todo .td-it')).map(x => x.textContent));
  check('Perlu tindakan: one line per late block, the latest first', td.filter(x => /Pusingan tuai lewat/.test(x)).length === 2 && /Sugut Blok 03 · hari ke-32 · 7 petak belum/.test(td.filter(x => /Pusingan/.test(x))[0]) && /Blok 01 · hari ke-21/.test(td.filter(x => /Pusingan/.test(x))[1]), td.join(' | '));
  const others = td.filter(x => !/Pusingan tuai/.test(x)).join(' | ');
  check('the office\'s lot-by-lot line is gone (it did send one)', !td.some(x => /petak \d-\d+ \(\d+ hari\)/.test(x)) && await p.evaluate(() => (EA.local.get('ea.todo.SSGT').items || []).some(x => /^RL:/.test(x.id))));
  if (out) await p.screenshot({ path: out + '/ps-mgr.png', fullPage: true });
  await p.evaluate(() => Array.from(document.querySelectorAll('#todo button.td-it')).find(x => /Pusingan/.test(x.textContent)).click()); await p.waitForSelector('.ps-g'); await p.waitForTimeout(500);
  check('a tap on the line opens the round sheet', /Pusingan tuai/.test(await p.textContent('#room h1')));
  // ---- 3 · the print
  await p.evaluate(() => { window.EA_TEST_NOBARU_kertas = 1; window.print = () => {}; }); await p.click('#ps-print'); await p.waitForTimeout(300);
  const pr = await p.evaluate(() => { const a = document.getElementById('print-area'); return { t: a.innerText || a.textContent, n: a.querySelectorAll('.pr-pg').length, cols: a.querySelectorAll('thead th').length, rows: a.querySelectorAll('tbody tr').length, today: a.querySelectorAll('.today').length, last: a.querySelector('tbody tr').children[31].textContent }; });
  check('the print: the paper\'s title, the estate, hectares, 31 days, days closed, signatures; days to come are blank', pr.n === 1 && pr.cols === 32 && pr.rows === 5 && pr.last === '' && /HARVESTING ROUND FOR THE MONTH OF DECEMBER 2026/.test(pr.t) && /DIVISION : S\.H\.A\. HUP AIK PLANTATION/.test(pr.t) && /SUGUT ESTATE \(SSGT\)/.test(pr.t) && /\(01\) 33\.20/.test(pr.t) && /TUTUP HARI/.test(pr.t) && /Staf bertugas/.test(pr.t) && /Pengurus/.test(pr.t), JSON.stringify(pr).slice(0, 400));
  await p.emulateMedia({ media: 'print' });
  const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true, path: out ? out + '/ps-print.pdf' : undefined });
  check('it prints on one page', (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length === 1);
  await p.context().close();
  p = await open('mgr', { en: true });
  t = await p.innerText('#pusingan') + await p.innerText('#todo');
  check('the English phone reads English', /Harvesting round/.test(t) && /Not counted yet: the harvest has no block/.test(t) && /Harvesting round late · Sugut Block 03 · day 32 · 7 lots not yet/.test(t) && !/petak menunggu/.test(t), t.slice(0, 300));
  await p.context().close();

  // ---- the others
  p = await open('clerk');
  check('the clerk: the Rekod sheet and its print, no home card', !(await p.isVisible('#pusingan')));
  await rekod(p); check('the clerk prints', await p.locator('#ps-print').count() === 1);
  await p.context().close();
  p = await open('owner', { on: [] }); t = await p.innerText('#pusingan');
  check('no estate switched on: the Owner has it on his own login', /Blok 03/.test(t) && /32/.test(t));
  await rekod(p); check('and the Rekod sheet', await p.locator('.ps-g tbody tr').count() === 5);
  await p.context().close();

  // ---- switch off: exactly as before
  p = await open('mgr', { on: [] });
  td = await p.evaluate(() => Array.from(document.querySelectorAll('#todo .td-it')).map(x => x.textContent));
  check('switch off, manager: no card, no tile, the office\'s own lines stand', !(await p.isVisible('#pusingan')) && td.some(x => /Pusingan tuai lewat · Blok 03/.test(x) && /petak 3-\d+ \(\d+ hari\)/.test(x)) && !p.log.asks.some(x => /^crop/.test(x)), td.join(' | '));
  check('every other line of the manager\'s list, approvals too, is the same on and off', others.length > 0 && others === td.filter(x => !/Pusingan tuai/.test(x)).join(' | '));
  await p.evaluate(() => EA.homePane('rekod')); check('switch off: no tile in Rekod', await p.locator('#pane-rekod [data-rec="pusingan"]').count() === 0);
  await p.context().close();

  check('the office\'s books were never written to', rowsAll() === start, rowsAll());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL crashed — ' + e.stack.slice(0, 600)); process.exit(1); });
