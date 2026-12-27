// E-Book test · Rekod › Penghantaran bulan (rooms/field/hantar.js), the phone's page and the paper. Brief_Tiket_Dulu_DN_Kemudian
// v1.0, Part D, signed by YC Lee 23 Dec 2026. The phone talks to the real office script here.
// - HQ's TONNAGE layout with BLOCK (MT); Paitan by area, each with its own blocks; one printed page however many lorries.
// - For the clerk, the manager, HQ and the Owner at Sugut and Paitan. Nothing to key, nothing sent.
// - Switch off: Rekod is as before. Switch on: a mill ticket is keyed and sent exactly the same.
// Every name, plate and ticket number is made up. The clock is fixed at Wed 23 Dec 2026, 3:00 pm.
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
const RD = Date, NOW0 = { t: RD.UTC(2026, 11, 23, 7, 0) };   // Wed 23 Dec 2026, 3:00 pm in Sabah
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t; } }
ctx.Date = FD;
vm.createContext(ctx); vm.runInContext(code, ctx);
ctx.setupTestCopy();
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['staff', 'Staf Contoh', 'Staff', ['SSGT', 'PTAN']], ['clerk', 'Kerani Contoh', 'Clerk', ['SSGT', 'PTAN']], ['mgr', 'Pengurus Contoh', 'Manager', ['SSGT', 'PTAN']], ['hq', 'HQ Contoh', 'HQ', ['SDK', 'SSGT', 'PTAN', 'MELU']], ['mck', 'Kerani Meliau', 'Clerk', ['MELU']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1'], wipe = () => Object.keys(cache).filter(k => /^rd\||^gen/.test(k)).forEach(k => delete cache[k]); Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); wipe(); };
const book = () => JSON.stringify(L.getSheets().filter(s => /^(FH_|LIST_)/.test(s.name)).map(s => [s.name, s.rows]));
let seq = 0;
const row = (tab, d, o) => { const r = Object.assign({ id: 'T' + (++seq), date: d, company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: d + ' 17:00', phone: 'P13', status: 'active', received_at: d + ' 17:01' }, o); put(tab, r); return r; };
const day = n => '2026-12-' + String(n).padStart(2, '0');
// one lorry: its DN (bunches by block) and its mill ticket, as the phones save them; the office's or the phone's split when asked
function lorry(n, no, dn, time, mt, blocks, o) {
  o = o || {}; const e = { estate: o.est || 'SSGT', company: o.co || 'SPLT' }, d = day(n), tot = Object.values(blocks || {}).reduce((a, b) => a + b, 0), trip = blocks ? 'LR-' + no : '';
  if (blocks) Object.keys(blocks).forEach(b => row('FH_DISPATCH', o.dnDay ? day(o.dnDay) : d, Object.assign({ trip, dn_no: dn, block: b, bunches: blocks[b], lorry: 'SAA1234', mill: 'Boustead (BOU)', driver: 'PEMANDU A', keyed_at: day(o.dnKeyed || n) + ' 17:30', keyed_by: o.dnBy || 'STF-X' }, e)));
  row('FH_TICKET', d, Object.assign({ ticket_no: no, trip, do_no: dn, mill: o.mill || 'Boustead (BOU)', lorry: 'SAA1234', driver: 'PEMANDU A', time, first_kg: o.w1 || Math.round(16000 + mt * 1000), second_kg: o.w1 ? Math.round(o.w1 - mt * 1000) : 16000, nett_kg: Math.round(mt * 1000), nett_mt: mt, bunches: tot || '', keyed_by: o.by || 'CLK-X', rej_ur: o.old ? o.old[0] : '', rej_emp: o.old ? o.old[1] : '', rej_rott: o.old ? o.old[2] : '' }, e));
  if (o.split) Object.keys(o.split).forEach(b => row('FH_TICKET_BLOCK', d, Object.assign({ ticket_no: no, block: b, bunches: blocks[b], mt: o.split[b] }, e)));
  if (o.g) row('FH_GRADING', d, Object.assign({ ticket_no: no, rej_ur: o.g[0], rej_eb: o.g[1], rej_rt: o.g[2] }, e));
}
// Sugut, December: the brief's own weights and blocks (section 5), with made-up ticket numbers, lorry and driver. Keyed out of order.
lorry(4, '900002', '7549', '5.44', 11.41, { '01': 800 }, { split: { '01': 11.41 }, g: [16, 2, 0] });
lorry(3, '900001', '7548', '5.24', 15.09, { '01': 900, '02': 120 }, { w1: 31500, split: { '01': 13.32, '02': 1.77 }, g: [20, 4, 0], dnBy: 'OWNER-FIX', dnKeyed: 17 });
lorry(5, '900003', '7550', '18.36', 8.49, { '01': 600 }, { mill: 'Sri Kamusan CC (SKCC)', split: { '01': 8.49 }, old: [28, 52, 2] });
lorry(8, '900004', '7551', '2.03', 14.91, { '01': 1000 }, { split: { '01': 14.91 }, g: [10, 10, 0] });
lorry(10, '900005', '7552', '3.03', 11.44, { '01': 800 }, { split: { '01': 11.44 }, g: [32, 12, 0] });
lorry(11, '900006', '7553', '6.25', 18.17, { '04': 1200 }, { g: [9, 10, 0] });                                   // no split saved: worked out from the DN
lorry(15, '900007', '7554', '6.50', 11.53, { '01': 435, '02': 718 }, { g: [3, 15, 0] });                       // two blocks: 435 and 718 of 1,153 bunches
lorry(17, '900008', '7555', '5.15', 11.93, { '02': 700 }, { split: { '02': 11.93 }, g: [17, 49, 2], dnKeyed: 19 });   // the office moved the DN to its day: late
lorry(19, '900009', '7556', '12.18', 10.03, { '02': 618 }, { split: { '02': 10.03 }, g: [9, 10, 0], dnKeyed: 21, dnDay: 21 });   // DN still on the day it was keyed: late
lorry(21, '900010', '7557', '18.05', 10.58, { '02': 700 }, { split: { '02': 10.58 }, g: [39, 90, 11] });
lorry(30, '890001', '7500', '9.00', 9, { '03': 500 }, {}); L.getSheetByName('FH_TICKET').rows.slice(-1)[0][1] = '2026-11-30';   // November: not in this sheet
row('FH_TICKET', day(12), { ticket_no: '900099', nett_mt: 5, status: 'removed' });
row('LIST_BUDGET', '2026-01-01', { month: '2026-12', budget_mt: 180, work_days: 26 });
// Paitan group: three areas, one ticket still waiting for its DN, one old ticket with weights only
const P = { est: 'PTAN' };
lorry(2, '910001', '6601', '10.00', 12, { '01': 300, '9A': 100 }, P); lorry(4, '910002', '6602', '11.00', 10, { 'T1': 200, 'T3': 200 }, { est: 'PTAN', co: 'PJSB', g: [5, 0, 0] });
lorry(9, '910003', '6603', '12.00', 8.2, { 'A1': 640 }, { est: 'PTAN', co: '43AC' }); lorry(18, '910004', '6604', '13.10', 14.96, null, P); lorry(19, '910005', '', '14.00', 3, null, { est: 'PTAN', co: 'PJSB', by: 'IMPORT' });
[['SPLT', 275], ['PJSB', 52], ['43AC', 44]].forEach(x => row('LIST_BUDGET', '2026-01-01', { estate: 'PTAN', company: x[0], month: '2026-12', budget_mt: x[1] }));
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], out = process.argv[2], book0 = book();
  async function open(who, o) {
    o = Object.assign({ est: 'SSGT', on: ['SSGT', 'PTAN'] }, o || {});
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.s || 1, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(who + ': ' + e.message));
    const log = { asks: [], sent: [], off: false, old: false }; p.log = log;
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => {
      const bd = rt.request().postData() || '{}', q = JSON.parse(bd); log.asks.push(q.action);
      if (log.off) return rt.abort();
      let r;
      if (q.items) { q.items.forEach(i => log.sent.push(i)); r = { ok: true, results: q.items.map(i => ({ ok: true, id: i.row.id })) }; }
      else if (log.old && q.action === 'hantar') r = { ok: false, error: 'unknown_action' };
      else { wipe(); r = JSON.parse(ctx.doPost({ postData: { contents: bd } })); }
      if (r.sw || q.action === 'login' || q.action === 'switches') r.sw = Object.assign({ cleanFrom: '' }, r.sw, { testModeOff: true, live: Object.assign({ 'field-harvest': ['SSGT', 'PTAN', 'MELU'], 'baru:tiketdulu': ['SSGT', 'PTAN'], 'baru:kertas': ['SSGT', 'PTAN'] }, o.on.length ? { 'baru:hantar': o.on } : {}) });
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    const pin = who === 'owner' ? OWN : U[who].pin, ph = who === 'owner' ? 'P01' : U[who].phone;
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); if (a.en) localStorage.setItem('ea.lang', JSON.stringify('en')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph, est: o.est, en: o.en });
    await p.reload(); await p.fill('#key', pin); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(1000);
    await p.evaluate(() => { EA.ui.closeSheet && EA.ui.closeSheet(); EA.homePane('rekod'); }); await p.waitForTimeout(250);
    return p;
  }
  const tile = p => p.locator('#pane-rekod [data-rec="hantar"]').count();
  const go = async (p, sel) => { await p.click('#pane-rekod [data-rec="hantar"]'); await p.waitForSelector(sel || '.hb-t'); await p.waitForTimeout(400); };
  const fits = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const cells = (p, sel) => p.evaluate(s => Array.from(document.querySelectorAll(s)).map(tr => Array.from(tr.children).map(x => x.textContent.trim())), sel);

  // ---- 1 · Sugut, the clerk
  let p = await open('clerk'); await go(p);
  let t = await p.innerText('#hb-box'), rows = await cells(p, '.hb-grid tbody tr'), foot = await cells(p, '.hb-grid tfoot tr');
  check('the clerk: ten lines and the month\'s sum, against the target', rows.length === 10 && /123\.58/.test(t) && /180/.test(t) && /69%/.test(t), t.slice(0, 160));
  check('line 1 is HQ\'s line: ticket, day, time, centre, DO, lorry, driver, weights, net, to date, reject', rows[0].slice(0, 11).join('|') === '900001|03/12|5.24|BOU|7548|SAA1234|PEMANDU A|31.50|16.41|15.09|15.09' && rows[0].slice(12, 17).join('|') === '20|4|-|24|24' && rows[0].slice(17).join('|') === '13.32|1.77||', rows[0].join('|'));
  check('to date runs on to the last line: 123.58 MT and 452 rejects', rows[9][10] === '123.58' && rows[9][16] === '452', rows[9].join('|'));
  check('totals and share by block as in the brief: 63.92 · 41.49 · 0.00 · 18.17; 52% · 34% · 0% · 15%', foot[0].slice(-4).join() === '63.92,41.49,0.00,18.17' && foot[1].slice(-4).join() === '52%,34%,0%,15%', foot[0].slice(-4) + ' ' + foot[1].slice(-4));
  check('two DNs are marked "lewat"; nothing waits; there is no "no block" column when every ticket has its block', await p.locator('.hb-grid .hb-l').count() === 2 && await p.locator('.hb-w').count() === 0 && await p.locator('.hb-t .nb').count() === 0);
  const rm = Number(rows[2][11]);
  check('estimated reject MT = rejects × the month\'s bunch weight', Math.abs(rm - 82 * 123.58 / 8591) < 0.006, rows[2][11]);
  check('nothing on the page can be typed into; the page is not wider than the phone, the table scrolls', await p.locator('#hb-box input, #hb-box textarea, #hb-box select').count() === 0 && await fits(p) && await p.evaluate(() => { const g = document.querySelector('.hb-grid'); return g.scrollWidth > g.clientWidth; }));
  if (out) await p.screenshot({ path: out + '/hb-phone.png', fullPage: true });
  await p.click('#hb-print'); await p.waitForTimeout(300);
  const paper = () => p.evaluate(() => { const a = document.querySelector('#print-area'); return { n: a.querySelectorAll('.pr-pg').length, t: a.textContent, h: Array.from(document.querySelectorAll('#pvw-paper .pr-pg')).map(x => x.offsetHeight), over: Array.from(document.querySelectorAll('#pvw-paper .hb-t')).map(x => x.offsetWidth - x.parentNode.clientWidth + 68) }; });
  let pr = await paper();
  check('the paper: HQ\'s title, target and bunch weight, three signatures, one A4 page', pr.n === 1 && /FFB DELIVERY FOR THE MONTH OF DECEMBER 2026/.test(pr.t) && /SPLT\.SSGT/.test(pr.t) && /Target 180/.test(pr.t) && /Ibu Pejabat/.test(pr.t) && /03\.12\.2026/.test(pr.t) && pr.h[0] <= 794 && pr.over[0] <= 0, JSON.stringify([pr.n, pr.h, pr.over]));
  if (out) { await p.click('#pvw-in'); await p.click('#pvw-in'); }
  await p.evaluate(() => EA.ui.closePrint());
  // no signal: the last copy stays, and says so
  p.log.off = true; await p.clock.runFor(60000); await p.evaluate(() => { EA.homePane('rekod'); }); await p.waitForTimeout(200); await go(p);
  check('no signal: the last copy stays on the phone and says so', await p.locator('.hb-grid tbody tr').count() === 10 && /salinan terakhir|last copy/.test(await p.innerText('#hb-box')));
  check('the clerk\'s phone sent no record from this page', p.log.sent.filter(i => i.tab !== 'APP_ERROR').length === 0);
  // a full month: 45 lorries still print on one page
  for (const n of [28, 45]) {
    const pages = async () => ((await p.pdf({ preferCSSPageSize: true })).toString('latin1').match(/\/Type \/Page\b(?!s)/g) || []).length;
    const big = await p.evaluate(n => { const k = 'fh.hantar.SSGT.2026-12', a = EA.local.get(k), l = a.tickets.slice(); a.tickets = []; for (let i = 0; i < n; i++) a.tickets.push(Object.assign({}, l[i % 10], { no: '92' + String(1000 + i) })); EA.local.set(k, a); return a.tickets.length; }, n);
    await p.evaluate(() => { EA.fh.recShow('hantar'); }); await p.waitForTimeout(200); await p.click('#hb-print'); await p.waitForTimeout(250); pr = await paper();
    check(big + ' lorries: still one A4 page, nothing cut', pr.n === 1 && await pages() === 1 && pr.h[0] <= 794 && pr.over[0] <= 0, JSON.stringify([pr.h, pr.over]));
    await p.evaluate(() => EA.ui.closePrint());
  }
  await p.context().close();

  // ---- 2 · Paitan, the manager, on a laptop
  p = await open('mgr', { est: 'PTAN', w: 1280, h: 900 }); await go(p);
  const heads = await cells(p, '.hb-grid thead tr'); rows = await cells(p, '.hb-grid tbody tr'); foot = await cells(p, '.hb-grid tfoot tr');
  check('Paitan: one group for each area, each with its own blocks', heads[0].slice(-4).map(x => x.replace(/ \(MT\)/, '')).join('|') === 'Paitan|TKRS|43 Acres|Tiada blok' && heads[1].slice(5).join() === '01,02,03,04,9A,T1,T2,T3,T4,A1', heads.map(x => x.join('|')).join(' // '));
  check('a ticket waiting for its DN is red and stands under "Tiada blok", so the sheet still adds up', /menunggu DN/.test(rows[3][4]) && rows[3].slice(-1)[0] === '14.96' && rows[4].slice(-1)[0] === '3.00' && foot[0].slice(-1)[0] === '17.96' && /48\.16/.test(await p.innerText('#hb-box')), rows[3].join('|'));
  check('the total of each area', foot[2].slice(-4, -1).join() === '12.00 · 25%,10.00 · 21%,8.20 · 17%', foot[2].join('|'));
  check('the page tells how many tickets wait', /1\s*menunggu DN/.test((await p.innerText('.fm-sum')).replace(/\n/g, ' ')));
  if (out) await p.screenshot({ path: out + '/hb-paitan.png', fullPage: true });
  await p.click('#hb-print'); await p.waitForTimeout(300); pr = await paper();
  check('Paitan\'s paper: the three areas with their targets, one page, and it warns that a DN is missing', pr.n === 1 && /TKRS Target 52/.test(pr.t) && /43 Acres Target 44/.test(pr.t) && /1 tiket menunggu DN/.test(pr.t) && pr.h[0] <= 794 && pr.over[0] <= 0, JSON.stringify([pr.h, pr.over]));
  if (out) await p.locator('#pvw-paper .pr-pg').screenshot({ path: out + '/hb-paitan-paper.png' });
  await p.context().close();

  // ---- 3 · who sees it
  p = await open('staff'); check('the field staff has no tile', await tile(p) === 0); await p.context().close();
  p = await open('hq', { est: 'MELU', on: ['SSGT', 'PTAN', 'MELU'] }); check('Meliau is left for later: no tile', await tile(p) === 0); await p.context().close();
  p = await open('hq', { en: true }); await go(p); check('HQ sees it, in English when the phone is in English', /Month delivery/.test(await p.innerText('.room-top')) && /Ticket No/.test(await p.innerText('.hb-grid thead'))); await p.context().close();
  p = await open('owner', { on: [] }); await go(p); check('no estate switched on: the Owner sees it on his own login', await p.locator('.hb-grid tbody tr').count() === 10); await p.context().close();
  p = await open('clerk'); p.log.old = true; await go(p, '#hb-wait'); await p.waitForTimeout(500); check('an office without this answer says so in plain words', /skrip pejabat/.test(await p.innerText('#hb-box'))); await p.context().close();

  // ---- 4 · switch off = as before; the ticket is keyed and sent the same with the switch on and off
  async function key(on) {
    const q = await open('clerk', { on }), r = {};
    r.tiles = await q.$$eval('#rec-tiles .tile', x => x.map(y => y.outerHTML)); r.asked = q.log.asks.indexOf('hantar') >= 0;
    await q.click('#pane-rekod [data-rec=""]'); await q.waitForTimeout(500); r.daily = await q.evaluate(() => document.querySelector('#room').innerHTML.replace(/\d\d:\d\d/g, 'HH:MM'));
    await q.evaluate(() => { location.hash = 'field-harvest/ticket'; }); await q.waitForSelector('#tk-save'); await q.waitForTimeout(400);
    r.screen = await q.evaluate(() => document.querySelector('#room').innerHTML);
    await q.fill('#tk-do', '7599'); await q.waitForTimeout(200); await q.fill('#tk-no', '900077'); await q.fill('#tk-w1', '26200'); await q.fill('#tk-w2', '16170'); await q.click('#tk-time'); await q.click('#tk-save'); await q.waitForTimeout(400);
    if (await q.$('#gs-cancel')) { await q.click('#gs-cancel'); await q.waitForTimeout(200); }
    await q.evaluate(() => { EA.send && EA.send(); }); await q.clock.runFor(3000); await q.waitForTimeout(500);
    r.sent = q.log.sent.map(i => { const o = Object.assign({}, i.row); ['id', 'keyed_at'].forEach(k => delete o[k]); return i.tab + ' ' + JSON.stringify(o); });
    await q.context().close(); return r;
  }
  const A = await key(['SSGT']), B0 = await key([]);
  check('switch off: no tile, the office is never asked; the other tiles are the same', A.tiles.length === B0.tiles.length + 1 && B0.tiles.every(x => A.tiles.indexOf(x) >= 0) && !B0.asked && !/hantar/.test(B0.tiles.join('')), A.tiles.length + ' ' + B0.tiles.length);
  check('the daily record page is the same with the switch on and off', A.daily.length > 500 && A.daily === B0.daily);
  check('the ticket screen is the same with the switch on and off', A.screen.length > 500 && A.screen === B0.screen);
  check('the ticket sent to the office is the same with the switch on and off', A.sent.length > 0 && /FH_TICKET /.test(A.sent.join('\n')) && A.sent.join('\n') === B0.sent.join('\n'), A.sent.join(' ').slice(0, 200));
  check('the office\'s book was never written to', book() === book0);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL crashed — ' + e.stack.slice(0, 600)); process.exit(1); });
