// E-Book test (1.129) Rekod › Hujan: the month's rainfall record (rooms/field/rain.js). Read only.
// - The numbers (EA.fh.rain.model): mm to date, rain days, a day inside the next reading (no muster was due: Sunday),
//   a working morning with no reading is a hole and the running total stops there; the reading for the last day of
//   a month is on the chit of the 1st; a reading from before 1.88 (no day named) is the day before its chit.
// - The office: the history answer carries each chit's rainTime.
// - The screen: the Hujan tile (Ciri baru: Owner and Latihan, or the estate switched Live), three figures, the
//   calendar, a tap on a day, the company form, BORANG BULAN · CETAK by role, SEMUA LADANG for the Owner.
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
vm.createContext(ctx); vm.runInContext(code, ctx);
ctx.setupTestCopy();
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 41 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const f = post({ key: OWN, action: 'userAdd', name: 'Staf Contoh', role: 'Staff', estates: ['SSGT'] });
ctx.setupLiveSheet();
const L = books['LIVE1'];
Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab); const h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); };
const base = (d, by) => ({ date: d, company: 'SPLT', estate: 'SSGT', keyed_by: by || 'IMPORT', keyed_at: d + ' 07:00', phone: 'X', status: 'active' });

put('FH_CHIT', Object.assign({ id: 'C1', chit: 'MC-SSGT-1', rain_mm: '12', rain_time: 'hari=2026-10-06 12-18@14:00-15:00', working: '1', not_working: '0', grand_total: '1' }, base('2026-10-07', 'STF-SSGT-01')));
post({ key: f.pin, action: 'login', phone: f.phone });
const h = post({ key: f.pin, action: 'history', phone: f.phone, estate: 'SSGT', month: '2026-10' });
const hc = h.days && h.days.find(d => d.date === '2026-10-07');
check('office: history carries the chit\'s rainTime beside its mm', !!hc && String(hc.chits[0].rain) === '12' && hc.chits[0].rainTime === 'hari=2026-10-06 12-18@14:00-15:00', JSON.stringify(hc && hc.chits[0]));

const { chromium } = require('playwright');
const D = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chit = (date, mm, time) => ({ date, chits: [{ id: 'MC-' + date, at: '06:30', by: 'STF-SSGT-01', rain: mm, rainTime: time, rows: [], versions: [] }], work: [], harvest: 0, lorries: [], tickets: [] });
// Sugut, December 2026, as keyed (made-up for the test: the mm and the times only)
const DEC = [chit('2026-12-01', '0', 'hari=2026-11-30'), chit('2026-12-02', '4', 'hari=2026-12-01 06-12@09:00-11:30'), chit('2026-12-03', '22', 'hari=2026-12-02 00-06@01:28-05:29'),
  chit('2026-12-04', '15', 'hari=2026-12-03 00-06@04:05-05:30'), chit('2026-12-05', '0', 'hari=2026-12-04'), chit('2026-12-07', '7', 'hari=2026-12-06 18-24@20:15-22:05'),
  chit('2026-12-08', '0', 'hari=2026-12-07'), chit('2026-12-09', '0', 'hari=2026-12-08'), chit('2026-12-10', '0', 'hari=2026-12-09'), chit('2026-12-11', '0', 'hari=2026-12-10'),
  chit('2026-12-12', '0', 'hari=2026-12-11'), chit('2026-12-14', '0', 'hari=2026-12-13')];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  async function open(user, live) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.EA_TEST_NOBARU_rekodbaru = 1; });   /* this test keeps Rekod as before (v167-rekod-susun has the new layout) */
    const asks = { history: [] };
    await p.route('https://script.google.com/**', async rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'); const sw = { testModeOff: true, live: Object.assign({ 'field-harvest': ['SSGT', 'MELU'] }, live || {}), cleanFrom: '' };
      let o = { ok: true, sw };
      if (bd.action === 'login') o = { ok: true, user, sw };
      else if (bd.action === 'history') { asks.history.push(bd.estate + ' ' + bd.month); o = { ok: true, at: D(0) + ' 07:00', days: bd.estate === 'SSGT' && bd.month === D(0).slice(0, 7) ? NOW : [], sw }; }
      else if (bd.action === 'todo') o = { ok: true, estate: 'SSGT', items: [] };
      else if (bd.action === 'dayclose') o = { ok: true, estate: 'SSGT', from: '2020-01-01', days: [] };
      else o = { ok: false, error: 'busy' };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec'));
      localStorage.setItem('fh.dayclose.office.SSGT', JSON.stringify({ at: Date.now(), from: '2020-01-01', days: [] })); });
    await p.reload(); await p.evaluate(() => { window.EA_TEST_NOBARU_kertas = 1; });   // 1.142: this test keeps the screen as before (v142-salinan-kertas has the new one)
    await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])');
    return { p, asks };
  }
  // this month, for the screen: 12 mm yesterday afternoon, none the day before
  const NOW = [chit(D(0), '12', 'hari=' + D(1) + ' 12-18@14:00-15:00'), chit(D(1), '0', 'hari=' + D(2))];
  const OWNER = { code: 'OWN-ALL-01', name: 'Pemilik', role: 'Owner', estates: ['SDK', 'MELU', 'SSGT', 'PTAN'] };
  const STAFF = { code: 'STF-SSGT-01', name: 'Staf', role: 'Staff', estates: ['SSGT'] };

  // 1 · the numbers
  const o = await open(OWNER); const p = o.p;
  const m = await p.evaluate(days => { const M = EA.fh.rain.model('2026-12', days, '2026-12-14'); const g = n => M.days[n - 1];
    return { st: M.stats, d1: g(1), d2: g(2), d5: g(5), d6: g(6), d12: g(12), d13: g(13), d14: g(14), n: M.days.length }; }, DEC);
  check('December: 31 days, 48 mm, 4 rain days, no holes', m.n === 31 && m.st.mm === 48 && m.st.rainDays === 4 && m.st.none === 0, JSON.stringify(m.st));
  check('a reading is on the day the rain fell (chit of the 2nd → the 1st), with its period and times', m.d1.state === 'read' && m.d1.mm === 4 && m.d1.per[0] === '06-12' && m.d1.at['06-12'] === '09:00-11:30' && m.d1.tot === 4, JSON.stringify(m.d1));
  check('Saturday 5 and 12 Dec: no muster on Sunday, so they are inside Monday\'s reading, not holes', m.d5.state === 'in' && m.d5.into === '2026-12-06' && m.d12.state === 'in' && m.d12.into === '2026-12-13' && m.st.inside === 2, JSON.stringify([m.d5, m.d12]));
  check('the running total carries on past a day inside a reading (41 → 48 on the 6th, 48 on the 13th)', m.d6.tot === 48 && m.d13.tot === 48, m.d6.tot + ' ' + m.d13.tot);
  check('today and after are not due yet', m.d14.state === 'future', m.d14.state);
  const hole = await p.evaluate(days => { const M = EA.fh.rain.model('2026-12', days.filter(d => d.date !== '2026-12-09' && d.date !== '2026-12-14'), '2026-12-14'); const g = n => M.days[n - 1];
    return { st: M.stats, d8: g(8), d9: g(9), d12: g(12), d13: g(13) }; }, DEC);
  check('a working morning with no chit (Wed 9 Dec) leaves Tue 8 Dec a hole; the total stops there', hole.d8.state === 'none' && hole.d8.tot === null && hole.d9.state === 'read' && hole.d9.tot === null, JSON.stringify([hole.d8, hole.d9]));
  check('days with no later reading are holes (12 and 13 Dec), and are counted', hole.d12.state === 'none' && hole.d13.state === 'none' && hole.st.none === 3 && hole.st.mm === 48, JSON.stringify(hole.st));
  const nov = await p.evaluate(days => { const M = EA.fh.rain.model('2026-11', days.concat([{ date: '2026-11-21', chits: [{ id: 'old', rain: '9', rainTime: '18-24', rows: [] }] }]), '2026-12-14');
    return { d30: M.days[29], d20: M.days[19] }; }, DEC);
  check('30 Nov is read from the chit of 1 Dec', nov.d30.state === 'read' && nov.d30.mm === 0, JSON.stringify(nov.d30));
  check('a reading from before 1.88 (no day named) is the day before its chit', nov.d20.state === 'read' && nov.d20.mm === 9, JSON.stringify(nov.d20));

  // 2 · the Owner's screen
  await p.evaluate(() => { EA.homePane('rekod'); }); await p.waitForTimeout(300);
  check('Owner: the Rekod tab has a Hujan tile (Ciri baru: the Owner first)', await p.locator('#pane-rekod [data-rec="hujan"]').count() === 1);
  await p.evaluate(() => document.querySelector('#pane-rekod [data-rec="hujan"]').click()); await p.waitForSelector('#rn-box'); await p.waitForTimeout(900);
  const dim = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate(), same = D(1).slice(0, 7) === D(0).slice(0, 7);
  const s = await p.evaluate(() => ({ h1: document.querySelector('.room-top h1').textContent, sum: document.querySelector('.rn-sum').textContent, cells: document.querySelectorAll('.rn-cal .c').length,
    print: !!document.querySelector('#rn-print'), all: !!document.querySelector('#rn-all'), form: document.querySelectorAll('.rn-form tbody tr').length, wide: document.documentElement.scrollWidth <= window.innerWidth + 1 }));
  check('the screen is Rekod · Hujan, with a cell for every day of the month', /Hujan|Rain/.test(s.h1) && s.cells === dim, s.h1 + ' ' + s.cells);
  check('the three figures: mm to date, rain days, no reading', same ? /12 mm/.test(s.sum) && /hari hujan|rain days/.test(s.sum) && /tiada bacaan|no reading/.test(s.sum) : /mm/.test(s.sum), s.sum);
  check('the Owner has BORANG BULAN · CETAK and SEMUA LADANG; the company form lists the days due', s.print && s.all && s.form === Number(D(1).slice(8, 10)) * (same ? 1 : 0), JSON.stringify(s));
  check('the page does not scroll sideways on a phone', s.wide);
  check('the office is asked once for the month (no loop)', o.asks.history.filter(x => x === 'SSGT ' + D(0).slice(0, 7)).length === 1, o.asks.history.join(','));
  if (same) {
    await p.click('.rn-cal [data-rd="' + D(1) + '"]'); await p.waitForTimeout(200);
    const det = await p.textContent('#rn-det');
    check('a tap on yesterday: 12 mm, the afternoon, 14:00–15:00', /12 mm/.test(det) && /14:00–15:00/.test(det) && /petang|afternoon/i.test(det), det);
    check('the tap does not ask the office again', o.asks.history.filter(x => x === 'SSGT ' + D(0).slice(0, 7)).length === 1, o.asks.history.join(','));
  }
  await p.click('.rn-more summary'); await p.waitForTimeout(200);
  check('with the day list open the page still does not scroll sideways (the table scrolls in its own box)', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  const n0 = o.asks.history.length;
  await p.click('#rn-all'); await p.waitForSelector('.rn-all'); 
  const all = await p.evaluate(() => Array.from(document.querySelectorAll('.rn-all tbody tr')).map(r => r.textContent));
  check('SEMUA LADANG: one row per estate that keys Field & Harvest (Sugut, Meliau), asked on the tap', all.length === 2 && /Sugut/.test(all.join('|')) && /Meliau/.test(all.join('|')) && o.asks.history.length > n0, all.join(' | '));
  await p.click('#rn-close');
  await p.evaluate(() => { window.print = () => { window.__printed = document.getElementById('print-area').innerHTML; }; });
  await p.click('#rn-print'); await p.waitForTimeout(300);
  const pr = await p.evaluate(() => window.__printed || '');
  check('the printed form: REKOD HUJAN, the estate, the company columns, signature lines', /REKOD HUJAN|RAINFALL RECORD/.test(pr) && /SSGT/.test(pr) && /HINGGA KINI|TO DATE/.test(pr) && /Pengurus|Manager/.test(pr), pr.slice(0, 160));
  await p.close();

  // 3 · who sees the tile
  const st = await open(STAFF);
  await st.p.evaluate(() => { EA.homePane('rekod'); }); await st.p.waitForTimeout(300);
  check('a staff login at an estate not switched Live has no Hujan tile', await st.p.locator('#pane-rekod [data-rec="hujan"]').count() === 0);
  await st.p.close();
  const st2 = await open(STAFF, { 'baru:hujan': ['SSGT'] });
  await st2.p.evaluate(() => { EA.homePane('rekod'); }); await st2.p.waitForTimeout(300);
  check('switched Live for Sugut: the staff has the tile', await st2.p.locator('#pane-rekod [data-rec="hujan"]').count() === 1);
  await st2.p.evaluate(() => document.querySelector('#pane-rekod [data-rec="hujan"]').click()); await st2.p.waitForSelector('#rn-box'); await st2.p.waitForTimeout(600);
  const s2 = await st2.p.evaluate(() => ({ print: !!document.querySelector('#rn-print'), all: !!document.querySelector('#rn-all'), cal: !!document.querySelector('.rn-cal') }));
  check('the staff sees the calendar; no print button and no SEMUA LADANG', s2.cal && !s2.print && !s2.all, JSON.stringify(s2));
  await st2.p.close();
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL crashed — ' + e.message); process.exitCode = 1; });
