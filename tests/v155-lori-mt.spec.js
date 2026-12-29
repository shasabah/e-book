// E-Book test (Brief_Rekod_Lori v1.0, Part A): the lorry on Rekod › MT, whose it is, by lorry, and CETAK MUKA INI on the four
// pages. Made-up lorries and names. Built on the v36 setup.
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
put('LIST_PEOPLE', Object.assign({ id: 'P1', worker_id: 'OLD1', name: 'Penuai Lama', active: 'N' }, base('2026-01-01')));
put('LIST_PEOPLE', Object.assign({ id: 'P2', worker_id: 'W9', name: 'Penuai Baru', active: 'Y' }, base('2026-01-01')));

put('FH_WORK', Object.assign({ id: 'A1', task_code: 'HA', worker_id: 'W9', bunches: '900', block: '01' }, base('2026-10-02', 'STF-SSGT-01')));
const mac = (reg, home, serves) => put('LIST_MACHINES', Object.assign({ id: 'FLT-' + reg, reg_no: reg, kind: 'lori', model: 'Contoh 8 TON', home_estate: home, serves: serves || '' }, base('2026-01-01'), { estate: home }));
mac('SAA1111', 'SSGT'); mac('SAB3333', 'PTAN'); mac('SAC4444', 'MELU', 'MELU, SSGT');
const TK = [['SAA1111', '7.42'], ['saa 1111', '5.31'], ['SAB3333', '9.84'], ['SXX9999', '8.05'], ['SAC4444', '6.00'], ['', '1.25']];
TK.forEach((x, i) => put('FH_TICKET', Object.assign({ id: 'T' + i, ticket_no: String(9001 + i), mill: 'Kilang Contoh (KCT)', do_no: String(7001 + i), time: '10:00', lorry: x[0], first_kg: '14000', second_kg: '6000', nett_mt: x[1], bunches: '500' }, base('2026-10-0' + (i + 2)))));
post({ key: f.pin, action: 'login', phone: f.phone });
const crop = () => { Object.keys(cache).forEach(k => delete cache[k]); return post({ key: f.pin, action: 'crop', phone: f.phone, estate: 'SSGT', month: '2026-10' }); };
const c = crop();
check('office: own, own with a space, from Paitan, contractor, serves this estate, no number', JSON.stringify(c.tickets.map(t => t.whose)) === '["s","s","PTAN","k","s",""]', JSON.stringify(c.tickets.map(t => [t.lorry, t.whose])));
{ const sh = ctx.roomTab_(L, 'LIST_MACHINES'), keep = sh.rows; sh.rows = [keep[0]]; const e = crop(); sh.rows = keep;
  check('office: with no machine list nobody is called a contractor', e.tickets.every(t => t.whose === ''), JSON.stringify(e.tickets.map(t => t.whose))); }
const long = JSON.parse(JSON.stringify(c)); long.tickets = []; for (let i = 0; i < 62; i++) long.tickets.push(Object.assign({}, c.tickets[i % 5], { no: String(8000 + i), date: '2026-10-' + String(1 + (i >> 1)).padStart(2, '0') }));
const old = JSON.parse(JSON.stringify(c)); old.tickets.forEach(t => delete t.whose);

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = process.argv[2] || '/tmp';
  async function open(w, role, on, ans) {
    const cx = await b.newContext({ viewport: { width: w, height: 844 }, timezoneId: 'Asia/Kuching' }), p = await cx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'), live = { 'field-harvest': ['SSGT'] }; if (on) live['baru:lorimt'] = ['SSGT'];
      const sw = { testModeOff: true, live, cleanFrom: '' }; let o = { ok: true, sw };
      if (bd.action === 'login') o = { ok: true, user: { code: 'X-SSGT-01', name: 'Kerani Contoh', role, estates: ['SSGT'] }, sw };
      else if (bd.action === 'history') o = { ok: true, days: [] };
      else if (bd.action === 'crop') o = bd.month === '2026-10' ? ans : { ok: true, harvesters: [], blocks: [], tickets: [], months: [], budget: null };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P10')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); });
    await p.reload(); await p.fill('#key', '222222'); await p.waitForSelector('#home:not([hidden])');
    await p.evaluate(() => { location.hash = 'field-harvest/history'; }); await p.waitForSelector('#hs-pick');
    for (let i = 0; i < 24 && !/Oktober 2026/.test(await p.innerText('#hs-pick')); i++) { await p.click('#hs-prev'); await p.waitForTimeout(150); }
    await p.waitForFunction(() => /34|\d\d\.\d\d/.test((document.querySelector('.rk-sum') || {}).innerText || '') && !/0\.00/.test(document.querySelector('.rk-sum').innerText), null, { timeout: 8000 });
    return p;
  }
  const go = async (p, d) => { await p.evaluate(x => document.querySelector('.rk-sum [data-detail="' + x + '"]').click(), d); await p.waitForTimeout(150); };
  const printed = p => p.evaluate(() => ({ n: window.__printed || 0, pages: document.querySelectorAll('#print-area .pr-pg').length, t: (document.getElementById('print-area') || {}).innerText || '' }));

  let p = await open(1366, 'Clerk', true, c);
  await go(p, 'mt');
  const tab = await p.innerText('.rk-grid'), box = (await p.innerText('#mt-lori')).replace(/\s+/g, ' ');
  check('MT page: the Lorry column with whose it is', /Lori/.test(tab) && /SAA1111\s*Sendiri/.test(tab) && /SAB3333\s*Dari Paitan/.test(tab) && /SXX9999\s*Kontraktor/.test(tab), tab.slice(0, 260));
  check('By lorry: "saa 1111" and "SAA1111" are one lorry, 2 loads, 12.73 MT', /SAA1111 Sendiri 12\.73 MT ?2 muatan/.test(box), box);
  check('By lorry: own first, then another estate, contractor after it', box.indexOf('SAA1111') < box.indexOf('SAC4444') && box.indexOf('SAC4444') < box.indexOf('SAB3333') && box.indexOf('SAB3333') < box.indexOf('SXX9999'), box);
  const sum = await p.evaluate(() => [...document.querySelectorAll('#mt-lori .rk-mills b')].reduce((a, x) => a + parseFloat(x.textContent), 0));
  check('By lorry adds up to the month (37.87 MT)', Math.abs(sum - 37.87) < 0.001 && /37\.87/.test(await p.innerText('.rk-sum')), String(sum));
  await p.screenshot({ path: out + '/v155-mt.png', fullPage: true });
  const want = { tandan: /Tandan ikut penuai/, mt: /Ikut lori[\s\S]*Semua tiket/, abw: /Ikut tiket[\s\S]*Ikut bulan/, hari: /Hari tuai ikut blok/ };
  let n = 0;
  for (const d of Object.keys(want)) {
    await go(p, d); check(d + ': one print button', await p.locator('#dt-print').count() === 1);
    await p.click('#dt-print'); await p.waitForTimeout(200); n++;
    const r = await printed(p); check(d + ': prints its own page, with estate and who printed', r.n === n && r.pages === 1 && want[d].test(r.t) && /SSGT/.test(r.t) && /Kerani Contoh/.test(r.t), JSON.stringify([r.n, r.pages]) + r.t.slice(0, 120));
    await p.emulateMedia({ media: 'print' });
    const wide = await p.evaluate(() => { const a = document.getElementById('print-area'); return a.scrollWidth - a.clientWidth; });
    const pdf = (await p.pdf({ path: out + '/v155-' + d + '.pdf', preferCSSPageSize: true })).toString('latin1');
    check(d + ': one A4 landscape sheet, nothing past the edge', (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length === 1 && wide <= 1, 'pages ' + (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length + ', over ' + wide);
    await p.emulateMedia({ media: 'screen' });
  }
  check('no page errors', !p.errs.length, p.errs.join(' | ')); await p.context().close();

  p = await open(390, 'Clerk', false, c); await go(p, 'mt');
  check('switch off: the MT page is as before', await p.locator('#dt-print').count() === 0 && await p.locator('#mt-lori').count() === 0 && !/Lori/.test(await p.innerText('.rk-grid th:nth-child(4)')) && /9001/.test(await p.innerText('.rk-grid')));
  await p.context().close();
  p = await open(390, 'Staff', true, c); await go(p, 'mt');
  check('field staff see the lorry but have no print button', await p.locator('#mt-lori').count() === 1 && await p.locator('#dt-print').count() === 0); await p.context().close();
  p = await open(390, 'Clerk', true, old); await go(p, 'mt');
  check('an office that does not send whose it is: the number shows, no mark, no wrong "contractor"', /SXX9999/.test(await p.innerText('.rk-grid')) && await p.locator('.lm').count() === 0 && !p.errs.length, p.errs.join()); await p.context().close();
  p = await open(1366, 'Clerk', true, long); await go(p, 'mt'); await p.click('#dt-print'); await p.waitForTimeout(200); await p.emulateMedia({ media: 'print' });
  const pdf = (await p.pdf({ path: out + '/v155-long.pdf', preferCSSPageSize: true })).toString('latin1'), np = (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length;
  check('62 loads in a month print on two sheets at most', np <= 2, 'sheets ' + np); await p.context().close();
  p = await open(1366, 'Clerk', true, c); await p.click('#rk-print'); await p.waitForSelector('#pr-go'); await p.click('#pr-go'); await p.waitForTimeout(700); const r = await printed(p);
  check('month report: the lorry number is in the ticket table', r.pages === 2 && /SAB3333/.test(r.t), String(r.pages)); await p.emulateMedia({ media: 'print' }); await p.pdf({ path: out + '/v155-report.pdf', preferCSSPageSize: true });
  await b.close();
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
