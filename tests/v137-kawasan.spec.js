// E-Book test (1.137) Hasil ikut kawasan: the Paitan group's crop by area (Brief_Hasil_Ikut_Kawasan, signed by YC Lee
// 17 Dec 2026 2:48 pm). The office gives each area's crop beside the group's; Sugut's answer and screens do not change.
// Made-up names and numbers only.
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

// ---------- office: Paitan group crop by area (Brief_Hasil_Ikut_Kawasan, signed 17 Dec 2026) ----------
ctx.setupLiveSheet();
const L = books['LIVE1'];
Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab); const h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); };
const base = (d, est, co, by) => ({ date: d, company: co, estate: est, keyed_by: by || 'STF-X', keyed_at: d + ' 07:00', phone: 'X', status: 'active' });
put('LIST_PEOPLE', Object.assign({ id: 'P1', worker_id: 'PW1', name: 'Penuai Satu', active: 'Y' }, base('2026-01-01', 'PTAN', 'SPLT')));
put('LIST_PEOPLE', Object.assign({ id: 'P2', worker_id: 'PW2', name: 'Penuai Dua', active: 'Y' }, base('2026-01-01', 'PTAN', 'SPLT')));
put('LIST_PEOPLE', Object.assign({ id: 'P3', worker_id: 'SW1', name: 'Penuai Sugut', active: 'Y' }, base('2026-01-01', 'SSGT', 'SPLT')));
// Paitan own (SPLT) 2 Nov, TKRS (PJSB, block T3) 12 Nov, 43 Acres (43AC, A1) 14 Nov, a split day 15 Nov
put('FH_WORK', Object.assign({ id: 'W1', task_code: 'HA', worker_id: 'PW1', bunches: '100', block: '01' }, base('2026-11-02', 'PTAN', 'SPLT')));
put('FH_WORK', Object.assign({ id: 'W2', task_code: 'HA', worker_id: 'PW2', bunches: '90', block: '02' }, base('2026-11-02', 'PTAN', 'SPLT')));
put('FH_WORK', Object.assign({ id: 'W3', task_code: 'HA', worker_id: 'PW1', bunches: '160', block: 'T3' }, base('2026-11-12', 'PTAN', 'PJSB')));
put('FH_WORK', Object.assign({ id: 'W4', task_code: 'HA', worker_id: 'PW2', bunches: '140', block: '' }, base('2026-11-12', 'PTAN', 'PJSB', 'IMPORT')));
put('FH_WORK', Object.assign({ id: 'W5', task_code: 'HA', worker_id: 'PW1', bunches: '200', block: 'A1' }, base('2026-11-14', 'PTAN', '43AC')));
put('FH_WORK', Object.assign({ id: 'W6', task_code: 'HA', worker_id: 'PW1', bunches: '50', block: '03' }, base('2026-11-15', 'PTAN', 'SPLT')));
put('FH_WORK', Object.assign({ id: 'W7', task_code: 'HA', worker_id: 'PW2', bunches: '40', block: 'A1' }, base('2026-11-15', 'PTAN', '43AC')));
put('FH_WORK', Object.assign({ id: 'W8', task_code: 'HA', worker_id: 'PW1', bunches: '70', block: '' }, base('2026-10-20', 'PTAN', 'PJSB', 'IMPORT')));
// tickets: Paitan via DN (DN rows SPLT), TKRS keyed on the phone with company SPLT but its DN is PJSB, 43AC an old ticket with its own company
put('FH_DISPATCH', Object.assign({ id: 'D1', trip: 'LR-1', dn_no: '9001', bunches: '190', block: '01' }, base('2026-11-03', 'PTAN', 'SPLT')));
put('FH_TICKET', Object.assign({ id: 'T1', ticket_no: '1001', trip: 'LR-1', mill: 'BOU', nett_mt: '3.04' }, base('2026-11-03', 'PTAN', 'SPLT')));
put('FH_DISPATCH', Object.assign({ id: 'D2', trip: 'LR-2', dn_no: '9002', bunches: '300', block: 'T3' }, base('2026-11-13', 'PTAN', 'PJSB')));
put('FH_TICKET', Object.assign({ id: 'T2', ticket_no: '1002', trip: 'LR-2', mill: 'BOU', nett_mt: '4.80' }, base('2026-11-13', 'PTAN', 'SPLT')));
put('FH_TICKET', Object.assign({ id: 'T3', ticket_no: '1003', mill: 'LKS', nett_mt: '2.40' }, base('2026-11-14', 'PTAN', '43AC', 'IMPORT')));
put('FH_TICKET', Object.assign({ id: 'T4', ticket_no: '1004', mill: 'LKS', nett_mt: '1.00' }, base('2026-10-21', 'PTAN', 'PJSB', 'IMPORT')));
put('LIST_BUDGET', Object.assign({ id: 'B1', month: '2026-11', budget_mt: '297', abw_kg: '16.55', work_days: '19' }, base('2026-11-01', 'PTAN', 'SPLT')));
put('LIST_BUDGET', Object.assign({ id: 'B2', month: '2026-11', budget_mt: '58', abw_kg: '14.78', work_days: '7' }, base('2026-11-01', 'PTAN', 'PJSB')));
put('LIST_BUDGET', Object.assign({ id: 'B3', month: '2026-11', budget_mt: '48', abw_kg: '12.6', work_days: '4' }, base('2026-11-01', 'PTAN', '43AC')));
// Sugut: one area
put('FH_WORK', Object.assign({ id: 'S1', task_code: 'HA', worker_id: 'SW1', bunches: '120', block: '01' }, base('2026-11-02', 'SSGT', 'SPLT')));
put('FH_TICKET', Object.assign({ id: 'S2', ticket_no: '2001', mill: 'BOU', nett_mt: '1.70' }, base('2026-11-03', 'SSGT', 'SPLT')));
put('LIST_BUDGET', Object.assign({ id: 'S3', month: '2026-11', budget_mt: '230', abw_kg: '14.36', work_days: '26' }, base('2026-11-01', 'SSGT', 'SPLT')));
const own = post({ key: OWN, action: 'login', phone: 'P01' });
const c = post({ key: OWN, action: 'crop', phone: 'P01', estate: 'PTAN', month: '2026-11' });
check('office: the group answer is as before (all 780 bunches, 10.24 MT, Paitan\'s own budget 297)', c.ok && c.harvesters.reduce((a, h) => a + Object.values(h.days).reduce((x, y) => x + y, 0), 0) === 780 && Math.round(c.tickets.reduce((a, t) => a + t.nett, 0) * 100) === 1024 && c.budget.mt === 297, JSON.stringify(c.budget));
check('office: three areas, Paitan first (SPLT, PJSB, 43AC)', c.areas && Object.keys(c.areas)[0] === 'SPLT' && Object.keys(c.areas).length === 3, c.areas && Object.keys(c.areas).join(','));
const A = c.areas || {}; const sumB = x => x.harvesters.reduce((a, h) => a + Object.values(h.days).reduce((p, q) => p + q, 0), 0);
check('office: Paitan 240 bunches (2 Nov 190 + 15 Nov 50), TKRS 300 (12 Nov, one line with no block), 43 Acres 240', A.SPLT && sumB(A.SPLT) === 240 && sumB(A.PJSB) === 300 && sumB(A['43AC']) === 240);
check('office: the TKRS ticket keyed as SPLT goes to TKRS by its lorry (DN on T3); the old 43AC ticket by its own company', A.PJSB.tickets.length === 1 && A.PJSB.tickets[0].no === '1002' && A['43AC'].tickets[0].no === '1003' && A.SPLT.tickets[0].no === '1001');
check('office: each area its own budget (58 / 48) and ABW by month (TKRS Oct 1.00 MT ÷ 70)', A.PJSB.budget.mt === 58 && A['43AC'].budget.mt === 48 && A.PJSB.months.find(m => m.month === '2026-10').abw === 14.29, JSON.stringify(A.PJSB.months));
const s = post({ key: OWN, action: 'crop', phone: 'P01', estate: 'SSGT', month: '2026-11' });
check('office: Sugut has one area: no areas in its answer, the fields as before and the year\'s targets (Brief_Tan_Ikut_Ladang, 29 Dec 2026)', s.ok && !('areas' in s) && Object.keys(s).sort().join(',') === 'at,blocks,budget,estate,harvesters,imp,month,months,ok,targets,tickets' && s.budget.mt === 230, Object.keys(s).join(','));
const pg = post({ key: OWN, action: 'program', phone: 'P01', estate: 'PTAN', month: '2026-11' });
const nov = pg.ok && (pg.crop || []).find(x => x.month === '2026-11');
check('office: Program keeps Paitan\'s own budget (297), not another area\'s', !nov || nov.budget === 297, JSON.stringify(nov));

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let est = 'PTAN', live = ['PTAN'];
  await p.route('https://script.google.com/**', async rt => {
    const bd = JSON.parse(rt.request().postData() || '{}'); const sw = { testModeOff: true, live: { 'field-harvest': ['SSGT', 'PTAN'], 'baru:kawasan': live }, cleanFrom: '' };
    let o = { ok: true, sw };
    if (bd.action === 'login') o = { ok: true, user: { code: 'CLK-X-01', name: 'Kerani Contoh', role: 'Clerk', estates: [est] }, sw };
    else if (bd.action === 'history') o = { ok: true, days: [] };
    else if (bd.action === 'crop') o = bd.month === '2026-11' ? (bd.estate === 'PTAN' ? c : s) : { ok: true, harvesters: [], blocks: [], tickets: [], months: [], budget: null };
    else if (bd.action === 'ungraded') o = { ok: true, trips: [] };
    else o = { ok: false, error: 'busy' };
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  const out = process.argv[2] || '/tmp';
  async function open() {
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P10')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); });
    await p.reload(); await p.evaluate(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    await p.fill('#key', '222222'); await p.waitForSelector('#home:not([hidden])');
    await p.evaluate(() => { location.hash = 'field-harvest/history'; }); await p.waitForTimeout(600);
    for (let i = 0; i < 14 && !/November 2026/.test(await p.innerText('#hs-pick')); i++) { await p.click('#hs-prev'); await p.waitForTimeout(350); }
    await p.waitForTimeout(500);
  }
  await open();
  const chips = await p.locator('.rk-chips button').allInnerTexts();
  check('phone (Paitan, switch on): buttons Semua · Paitan · TKRS · 43 Acres', chips.join('|').replace(/\s+/g, ' ') === 'Semua|Paitan|TKRS|43 Acres', chips.join('|'));
  check('phone: a card per area and the group total', await p.locator('.rk-acard').count() === 3 && /Jumlah kumpulan/.test(await p.innerText('.rk-atot')) && /10\.24/.test(await p.innerText('.rk-atot')));
  check('phone: where the gang harvested: 12 Nov blue (TKRS), 15 Nov two colours', await p.locator('.rk-acal span.y').count() === 4 && /linear-gradient/.test(await p.locator('.rk-acal span').nth(14).getAttribute('style')));
  await p.screenshot({ path: out + '/v137-semua.png', fullPage: true });
  await p.click('.rk-chips [data-area="PJSB"]'); await p.waitForTimeout(300);
  const sum = (await p.innerText('.rk-sum')).replace(/\s+/g, ' ');
  check('phone: tap TKRS: the four boxes are TKRS only (300 bunches, 4.80 MT, 16.00 kg, 1 harvest day)', /300/.test(sum) && /4\.80/.test(sum) && /16\.00/.test(sum) && / 1 /.test(' ' + sum + ' '), sum);
  await p.screenshot({ path: out + '/v137-tkrs.png', fullPage: true });
  await p.click('.rk-sum [data-detail="tandan"]'); await p.waitForTimeout(300);
  const g = await p.innerText('#room');
  check('phone: TKRS bunches page: its own budget (58 MT) and only its harvest', /58 MT/.test(g) && /TKRS/.test(g) && /\b300\b/.test(g), g.slice(0, 300));
  await p.click('#hs-up'); await p.waitForTimeout(200);
  await p.click('.rk-chips [data-area=""]'); await p.waitForTimeout(200);
  await p.click('#rk-print'); await p.waitForSelector('#pr-go'); await p.click('#pr-go'); await p.waitForTimeout(800);
  const pr = await p.evaluate(() => ({ n: window.__printed || 0, pages: document.querySelectorAll('#print-area .pr-pg').length, t: (document.getElementById('print-area') || {}).innerText || '', grids: document.querySelectorAll('#print-area .rk-x').length }));
  const pg = await p.evaluate(() => [...document.querySelectorAll('#print-area .pr-pg')].map(x => x.innerText.replace(/\s+/g, ' ')));
  check('print: 5 pages: the group, every lorry, then Paitan, TKRS and 43 Acres, each numbered', pr.n === 1 && pg.length === 5 && /Kumpulan/.test(pg[0]) && /Penghantaran Bulanan/.test(pg[1]) && /Paitan/.test(pg[2]) && /· TKRS/.test(pg[3]) && /· 43 Acres/.test(pg[4]) && pg.every((x, i) => x.includes('Muka ' + (i + 1) + ' / 5')), JSON.stringify({ n: pr.n, pages: pg.length }));
  check('print (1.150): page 2 lists every lorry of the group with its area, and adds up each area and each mill', /1001/.test(pg[1]) && /1002/.test(pg[1]) && /1003/.test(pg[1]) && /3 lori/.test(pg[1]) && /TKRS/.test(pg[1]) && /43 Acres/.test(pg[1]) && /Ikut kilang/.test(pg[1]) && /Diluluskan oleh/.test(pg[1]), pg[1].slice(0, 400));
  check('print: page 1 has the group total, each area against its budget, where the gang harvested and each harvester by area', /780/.test(pg[0]) && /10\.24/.test(pg[0]) && /403/.test(pg[0]) && /Kumpulan tuai di mana/.test(pg[0]) && /ikut kawasan/.test(pg[0]), pg[0].slice(0, 400));
  check('print: an area page is only that area, under its own company, with its own ticket', /Pelita Jujur Sdn Bhd/.test(pg[3]) && /1002/.test(pg[3]) && !/1001|1003/.test(pg[3]) && /1003/.test(pg[4]) && !/Pelita/.test(pg[4]), pg[3].slice(0, 300));
  check('print: every page has the three signatures', pg.every(x => /Disediakan oleh/.test(x) && /Disemak oleh/.test(x) && /Diluluskan oleh/.test(x)));
  await p.emulateMedia({ media: 'print' });
  await p.setViewportSize({ width: 1055, height: 720 });
  const lay = await p.evaluate(() => { const a = document.getElementById('print-area').getBoundingClientRect(); const y = document.querySelector('#print-area .pr-cal td.y'); return { left: a.left, w: a.width, vw: document.documentElement.clientWidth, ink: getComputedStyle(y).color, bg: getComputedStyle(y).backgroundColor }; });
  check('print: the paper starts at the left edge and is full width (no space for the laptop side menu)', lay.left === 0 && lay.w >= lay.vw - 1, JSON.stringify(lay));
  const fit = await p.evaluate(() => { const W = document.getElementById('print-area').getBoundingClientRect().width; const saved = []; const g = [...document.querySelectorAll('#print-area table.rk-bg')]; g.forEach(t => t.querySelectorAll('td').forEach(td => { if (/^-?[\d,]+$/.test(td.textContent.trim())) { saved.push([td, td.textContent]); td.textContent = '-21,706'; } })); const r = g.map(t => { let cut = 0; t.querySelectorAll('td,th').forEach(c => { if (c.scrollWidth > c.clientWidth + 0.5) cut++; }); return { w: Math.round(t.scrollWidth), cut }; }); saved.forEach(([td, v]) => { td.textContent = v; }); return { W, n: g.length, r }; });
  check('print (1.150): with 6-digit figures on every day, the bunch grid still fits the paper and no figure is cut', fit.n >= 3 && fit.r.every(x => x.w <= fit.W && x.cut === 0), JSON.stringify(fit));
  check('print: bunches on a green square are white', lay.ink === 'rgb(255, 255, 255)', lay.ink);
  const tg = await p.evaluate(() => [...document.querySelectorAll('#print-area .rk-x')].filter(t => /Sasaran/.test(t.textContent)).map(t => { const r = [...t.rows].find(x => /Sasaran/.test(x.cells[0].textContent)), z = [...t.rows].find(x => /Beza hingga/.test(x.cells[0].textContent)); const v = [...r.cells].slice(1, 31).map(c => Number(c.textContent.replace(/,/g, ''))); return { sum: v.reduce((a, b) => a + b, 0), sun: v[0], end: Number(z.cells[30].textContent.replace(/,/g, '')) }; }));
  check('print: each area\'s daily targets add up to its month target (TKRS 3,924), none on a Sunday, and the last balance is the true one (300 - 3,924)', tg[1].sum === 3924 && tg.every(x => x.sun === 0) && tg[1].end === 300 - 3924, JSON.stringify(tg));
  await p.pdf({ path: out + '/v137-report.pdf', format: 'A4', landscape: true, printBackground: true });
  await p.emulateMedia({ media: 'screen' }); await p.setViewportSize({ width: 390, height: 844 });
  await p.click('.pvw .back-btn', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(200);
  await p.click('.rk-chips [data-area="PJSB"]'); await p.waitForTimeout(300);
  await p.click('#rk-print'); await p.waitForSelector('#pr-go'); await p.click('#pr-go'); await p.waitForTimeout(700);
  const one = await p.evaluate(() => [...document.querySelectorAll('#print-area .pr-pg')].map(x => x.innerText.replace(/\s+/g, ' ')));
  check('print: with TKRS picked, only the TKRS page prints', one.length === 1 && /· TKRS/.test(one[0]) && /Muka 1 \/ 1/.test(one[0]), one.length);
  await p.click('.pvw .back-btn', { timeout: 3000 }).catch(() => {});
  // switch off for Paitan: the screen is as before
  live = [];
  await open();
  check('phone (Paitan, switch off, clerk): no area buttons, the group as before', await p.locator('.rk-chips').count() === 0 && /780/.test(await p.innerText('.rk-sum')));
  // Sugut, switch on everywhere: one area, nothing changes
  est = 'SSGT'; live = ['SSGT', 'PTAN'];
  await open();
  check('phone (Sugut): one area, no area buttons or cards', await p.locator('.rk-chips').count() === 0 && await p.locator('.rk-acard').count() === 0 && /120/.test(await p.innerText('.rk-sum')));
  await p.click('#rk-print'); await p.waitForSelector('#pr-go'); await p.evaluate(() => { window.__printed = 0; }); await p.click('#pr-go'); await p.waitForTimeout(800);
  const ps = await p.evaluate(() => (document.getElementById('print-area') || {}).innerText || '');
  check('print (Sugut): the report as before (one grid, section 1 Bunches by harvester)', /1 · Tandan ikut penuai|1 · Bunches by harvester/.test(ps) && !/Kumpulan tuai di mana/.test(ps));
  const sg = await p.evaluate(() => { const W = document.getElementById('print-area').getBoundingClientRect().width; const g = [...document.querySelectorAll('#print-area table.rk-bg')]; g.forEach(t => t.querySelectorAll('td').forEach(td => { if (/^-?[\d,]+$/.test(td.textContent.trim())) td.textContent = '-21,706'; })); return { pages: document.querySelectorAll('#print-area .pr-pg').length, del: /Penghantaran ikut tiket|Deliveries by ticket/.test(document.getElementById('print-area').innerText) && /Ikut kilang|By mill/.test(document.getElementById('print-area').innerText), fit: g.length > 0 && g.every(t => { let cut = 0; t.querySelectorAll('td,th').forEach(c => { if (c.scrollWidth > c.clientWidth + 0.5) cut++; }); return cut === 0 && t.scrollWidth <= W + 1; }) }; });
  check('print (Sugut, 1.150): 2 pages, the deliveries and By mill still on page 2, and the bunch grid fits the paper with 6-digit figures', sg.pages === 2 && sg.del && sg.fit, JSON.stringify(sg));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
