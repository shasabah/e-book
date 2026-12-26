// E-Book test · Pusingan tuai, part 2: the chit's box, and key-in the same with the switch on and off (part 1: v151-pusingan). Brief_Pusingan_Tuai v1.0, signed by YC Lee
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
      else if (q.action === 'backlog') r = { ok: true, estate: 'SSGT', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [] };   // no old fruit to explain: the made-up book has no ramp records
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

  // ---- 2 · the chit, and key-in the same on and off
  async function day(on) {
    const q = await open('staff', { on }), r = {};
    await q.evaluate(() => { location.hash = 'field-harvest'; }); await q.waitForSelector('#fh-check'); await q.waitForTimeout(700);
    r.box = await q.locator('#room .ps-box').count(); r.text = r.box ? await q.innerText('#room .ps-box') : '';
    if (r.box) { await q.click('#room [data-psb="SSGT03"]'); r.lots = await q.locator('#room .ps-det').count(); r.fits = await fits(q); if (out) await q.screenshot({ path: out + '/ps-chit.png' }); }
    await q.evaluate(() => { const k = 'fh.draft2', all = JSON.parse(localStorage.getItem(k) || '{}'), d = all.SSGT || (all.SSGT = { date: EA.today(), estate: 'SSGT', jobs: [], marks: {}, jobOf: {}, rain_mm: '', rain_time: '', checker: '', replacing: '', nextJob: 1, alertNotes: {} });
      d.jobs = [{ key: 'j1', task: 'HA', block: '02', lots: ['2-10'], mandor: '' }, { key: 'j2', task: 'LF', block: '01', lots: ['1-15'], mandor: '' }]; d.nextJob = 3; d.marks = { WA: 'H', WB: 'H', WC: 'H' }; d.jobOf = { WA: 'j1', WB: 'j1', WC: 'j2' }; localStorage.setItem(k, JSON.stringify(all)); location.hash = ''; });
    await q.waitForTimeout(200); await q.evaluate(() => { location.hash = 'field-harvest'; }); await q.waitForSelector('#fh-check'); await q.waitForTimeout(300);
    if (await q.$('#fh-rain-no') && await q.getAttribute('#fh-rain-no', 'aria-pressed') !== 'true') { await q.click('#fh-rain-no'); await q.waitForTimeout(150); }
    await q.click('#fh-check'); await q.waitForTimeout(300);
    if (await q.$('#ck-go')) { await q.click('#ck-go'); await q.waitForTimeout(300); }
    await q.click('#cf-ok'); await q.waitForTimeout(500);
    await q.evaluate(() => { EA.ui.closeSheet(); if (EA.send) EA.send(); }); await q.clock.runFor(3000); await q.waitForTimeout(600);
    r.after = await q.evaluate(() => { location.hash = ''; return 1; }) && 0; await q.waitForTimeout(200); await q.evaluate(() => { location.hash = 'field-harvest'; }); await q.waitForTimeout(500); r.after = await q.locator('#room .ps-box').count();
    r.sent = q.log.sent.map(i => { const o = Object.assign({}, i.row); ['id', 'chit', 'keyed_at', 'confirmed_at', 'replaces'].forEach(k => { delete o[k]; }); return i.tab + ' ' + JSON.stringify(o); });
    r.p = q; return r;
  }
  const A = await day(['SSGT']), B0 = await day([]);
  check('the morning chit has the box: every block\'s round day, red if late, lots waiting; a tap shows the lots', A.box === 1 && /Blok 01/.test(A.text) && /21/.test(A.text) && /lewat/.test(A.text) && /31 petak menunggu/.test(A.text) && A.lots === 1 && A.fits, A.text.slice(0, 250));
  check('the box is still there after the chit is saved; with the switch off there is none', A.after === 1 && B0.box === 0 && B0.after === 0);
  check('the chit sent to the office is the same with the switch on and off', A.sent.length >= 4 && A.sent.join('\n') === B0.sent.join('\n'), A.sent.length + ' rows');
  // Kerja, on and off
  async function kerja(q) {
    q.log.sent.length = 0;
    await q.evaluate(() => { location.hash = ''; }); await q.waitForTimeout(150); await q.evaluate(() => { location.hash = 'field-harvest/work'; }); await q.waitForTimeout(700);
    const dom = await q.evaluate(() => document.querySelector('#room').innerHTML.replace(/MC-SSGT-[A-Z0-9-]+/g, 'CHIT').replace(/\d\d:\d\d/g, 'HH:MM'));
    return dom;
  }
  const ka = await kerja(A.p), kb = await kerja(B0.p);
  check('the Kerja screen is the same with the switch on and off', ka.length > 500 && ka === kb, ka.length + ' ' + kb.length);
  await A.p.evaluate(() => { location.hash = 'field-harvest/close'; }); await B0.p.evaluate(() => { location.hash = 'field-harvest/close'; }); await A.p.waitForTimeout(600); await B0.p.waitForTimeout(100);
  const shut = q => q.evaluate(() => document.querySelector('#room').innerHTML.replace(/MC-SSGT-[A-Z0-9-]+/g, 'CHIT').replace(/\d\d:\d\d/g, 'HH:MM'));
  check('the Tutup hari screen is the same with the switch on and off', (await shut(A.p)) === (await shut(B0.p)) && (await shut(A.p)).length > 300);
  await A.p.context().close(); await B0.p.context().close();
  check('the office\'s books were never written to', rowsAll() === start, rowsAll());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL crashed — ' + e.stack.slice(0, 600)); process.exit(1); });
