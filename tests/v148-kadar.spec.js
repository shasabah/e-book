// E-Book test (1.148) Rekod › Kadar upah: the piece rate form, Part A (rooms/field/kadar.js, kadar_ in the office).
// Brief_Borang_Kadar_Upah v1.0, signed by YC Lee 25 Dec 2026. The phone talks to the real office script here.
// - One box per work and block, one line per worker; quantity and man-days from FH_WORK only.
// - The rate is the approved line in force on the day of the work; no rate or no unit gives no amount.
// - Ringgit reaches the clerk, the manager, HQ and the Owner only; never the staff, not even from the shared 60 s memory.
// - The clerk marks each box, DISEMAK when all are the same; the manager approves; Kerja changed after a tick: tick again.
// - Latihan uses made-up rates, never LIST_RATES. Key-in tabs are never written. Switch off: nothing shows.
// Every name and every rate here is invented (Rule 8; the 17 Nov rule). The clock is fixed at Wed 3 Feb 2027.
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
const RD = Date, NOW0 = { t: RD.UTC(2027, 1, 3, 2, 0) };   // Wed 3 Feb 2027, 10:00 am in Sabah
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t + (FD.n = (FD.n || 0) + 1); } }
ctx.Date = FD;
vm.createContext(ctx); vm.runInContext(code, ctx);
ctx.setupTestCopy();
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['staff', 'Staf Contoh', 'Staff', ['SSGT']], ['clerk', 'Kerani Contoh', 'Clerk', ['SSGT']], ['mgr', 'Pengurus Contoh', 'Manager', ['SSGT']], ['mst', 'Staf Meliau', 'Staff', ['MELU']], ['mck', 'Kerani Meliau', 'Clerk', ['MELU']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); Object.keys(cache).forEach(k => delete cache[k]); };
const rowsOf = tab => { const sh = L.getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
props.SWITCHES = props.SWITCHES || '';
let seq = 0;
const work = (d, w, task, o, est) => put('FH_WORK', Object.assign({ id: 'W' + (++seq), date: d, company: 'SPLT', estate: est || 'SSGT', keyed_by: 'STF-X', keyed_at: d + ' 17:00', phone: 'P13', status: 'active', received_at: d + ' 17:01', worker_id: w, task_code: task }, o));
['A', 'B', 'C'].forEach((n, i) => { put('LIST_PEOPLE', { id: 'LP' + i, date: '2026-10-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'X', keyed_at: '2026-10-01 08:00', status: 'active', worker_id: 'W' + n, name: 'Pekerja ' + n, active: 'Y' }); });
put('LIST_PEOPLE', { id: 'LPM', date: '2026-10-01', company: 'SPLT', estate: 'MELU', keyed_by: 'X', keyed_at: '2026-10-01 08:00', status: 'active', worker_id: 'WM', name: 'Pekerja M', active: 'Y' });
const rate = (task, unit, rm, from, o) => put('LIST_RATES', Object.assign({ id: 'R' + (++seq), date: from || '2026-01-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'HQ-X', keyed_at: '2026-01-01 08:00', status: 'active', task_code: task, pay_unit: unit, band: '', rate_rm: rm, from_date: from || '2026-01-01', approved_by: 'OWN-ALL-01' }, o));
// invented rates: manuring 20 a Ha until 14 Jan, 22 from 15 Jan; a 99 line not approved; an incentive band line; loose fruit 2 a bag;
// decreeping has a rate with no unit; spraying has none at all
// 1.149: as on the real list, EVERY line carries a description in "band"; incentive and allowance lines are known by their words
rate('MAN', 'Ha', '20', '2026-01-01', { band: 'Manuring' }); rate('MAN', 'Ha', '22', '2027-01-15', { band: 'Manuring' }); rate('MAN', 'Ha', '99', '2027-01-01', { approved_by: '', band: 'Manuring' }); rate('MAN', 'Ha', '5', '2026-01-01', { band: 'Harvesting Incentive · 30mt & above' });
rate('LF', 'bag', '2', '', { band: 'Loose Fruit', from_date: '' }); rate('DEC', '', '40', '2026-01-01', { band: 'Decreeping' }); rate('WM', 'day', '45', '2026-01-01', { band: 'Watchman' }); rate('WM', 'day', '7', '2026-01-01', { band: 'Attendance Alloawance · Senior' });
rate('PF', 'bag', '1', '2026-01-01', { band: 'Packing ≥5.0kg' }); rate('PF', 'bag', '3', '2026-01-01', { band: 'Packing <2.5kg' }); rate('SL', 'Ha', '30', '2026-01-01', { band: 'Slashing' });
rate('RP', 'Ha', '9', '2026-01-01', { band: 'Pruning (Phase 1)' }); rate('RP', 'Ha', '9', '2026-06-01', { band: 'Pruning (Phase 2)' });
work('2027-01-05', 'WA', 'MAN', { block: '01', lot: '1-14', qty: '0.8', unit: 'Ha', bags: '5' }); work('2027-01-05', 'WB', 'MAN', { block: '01', lot: '1-16', qty: '0.7', unit: 'Ha', bags: '4' });
work('2027-01-12', 'WA', 'MAN', { block: '01', lot: '1-3', qty: '1', unit: 'Ha', bags: '6' });
work('2027-01-20', 'WA', 'MAN', { block: '02', lot: '2-3', qty: '1', unit: 'Ha', bags: '6' });
work('2027-01-13', 'WC', 'DEC', { block: '02', lot: '2-4', qty: '1', unit: 'day' });
work('2027-01-19', 'WA', 'CPS', { block: '03', lot: '3-1', qty: '1.2', unit: 'Ha' });
work('2027-01-26', 'WB', 'LF', { block: '01', lot: '', qty: '7', unit: 'bag' });
work('2027-01-26', 'WC', 'WM', { qty: '1', unit: 'day' }); work('2027-01-27', 'WC', 'WM', { qty: '1', unit: 'day' });
work('2027-01-07', 'WA', 'HA', { block: '01', bunches: '120' });
work('2027-01-08', 'WB', 'PF', { block: '04', qty: '10', unit: 'bag' }); work('2027-01-08', 'WB', 'SL', { block: '04', qty: '1', unit: 'day' }); work('2027-01-08', 'WC', 'RP', { block: '04', qty: '2', unit: 'Ha' });
const kadar = (who, m, e) => post({ key: U[who].pin, action: 'kadar', phone: U[who].phone, estate: e || 'SSGT', month: m || '2027-01' });
let S = 0;
const chk = (who, o) => post({ key: U[who].pin, action: 'saveBatch', phone: U[who].phone, items: [{ tab: 'FH_FORMCHECK', row: Object.assign({ id: 'KC' + (++S), date: '2027-01-31', company: 'SPLT', estate: 'SSGT', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(10 + S).padStart(2, '0'), phone: U[who].phone, status: 'active', replaces: '', month: '2027-01', note: '' }, o) }] });
const ok1 = r => !!(r.ok && r.results && r.results[0].ok), B = (r, k) => (r.boxes || []).find(b => b.k === k);
U.hq = post({ key: OWN, action: 'userAdd', name: 'HQ Contoh', role: 'HQ', estates: ['SDK', 'SSGT'] });
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));

// the staff asks FIRST, so a shared memory would hand his answer to the clerk, or hers to him
let st = kadar('staff'), r = kadar('clerk'), st2 = kadar('staff');
check('office: one box per work and block, from Kerja; a harvest line (bunches, no quantity) is not here', r.ok && r.boxes.map(b => b.k).join() === 'CPS|03,DEC|02,LF|01,MAN|01,MAN|02,PF|04,RP|04,SL|04,WM|', r.boxes.map(b => b.k).join());
const m1 = B(r, 'MAN|01');
check('manuring block 01: two men, quantity and man-days added up', m1.lines.length === 2 && m1.lines[0].name === 'Pekerja A' && m1.lines[0].qty === 1.8 && m1.lines[0].md === 2 && m1.lines[1].qty === 0.7 && m1.lines[1].md === 1, JSON.stringify(m1.lines));
check('the rate in force on the day: 20 a Ha; amount = quantity × rate; the unapproved 99 and the band line are never used', m1.lines[0].rate === 20 && m1.lines[0].amt === 36 && m1.lines[1].amt === 14 && m1.total === 50 && m1.rates.length === 1 && m1.rates[0].rate === 20, JSON.stringify(m1));
check('a new rate counts from its start date only: block 02 on 20 Jan is 22', B(r, 'MAN|02').lines[0].rate === 22 && B(r, 'MAN|02').total === 22 && B(r, 'MAN|02').rates[0].from === '2027-01-15');
check('no rate: no amount, marked, never guessed', B(r, 'CPS|03').miss === true && B(r, 'CPS|03').lines[0].miss === 'none' && B(r, 'CPS|03').lines[0].amt === undefined && B(r, 'CPS|03').total === 0);
check('a rate with no unit: no amount, and it says so', B(r, 'DEC|02').lines[0].miss === 'unit' && B(r, 'DEC|02').total === 0);
check('1.149: a line with a description in "band" is used; a blank start date is always in force (loose fruit 7 bags × 2)', B(r, 'LF|01').total === 14 && B(r, 'LF|01').lines[0].rate === 2);
check('1.149: an allowance line is never used as the rate (the guard is 45 a day, not 7, and not "many")', B(r, 'WM|').lines[0].rate === 45);
check('1.149: two descriptions with different rates for the same work and unit: nothing is chosen', B(r, 'PF|04').lines[0].miss === 'many' && B(r, 'PF|04').total === 0);
check('1.149: two descriptions with the same rate: that rate is used', B(r, 'RP|04').total === 18);
check('1.149: the rate is per Ha but the work was keyed by the day: no amount, and it says the unit differs', B(r, 'SL|04').lines[0].miss === 'other' && B(r, 'SL|04').total === 0);
check('day-rated work: days × rate', B(r, 'WM|').lines[0].qty === 2 && B(r, 'WM|').lines[0].md === 2 && B(r, 'WM|').total === 90);
check('the month total leaves out the boxes with no rate, and counts them', r.total === 50 + 22 + 14 + 90 + 18 && r.missing === 4 && r.see === true, r.total + ' ' + r.missing);
const noRM = x => x.see === false && x.total === undefined && x.boxes.every(b => b.total === undefined && b.rates === undefined && b.lines.every(l => l.rate === undefined && l.amt === undefined && l.miss === undefined)) && !/"(rate|amt|total|rates)"/.test(JSON.stringify(x));
check('the staff gets quantity and man-days, and no ringgit at all, before and after the clerk asked', noRM(st) && noRM(st2) && B(st2, 'MAN|01').lines[0].qty === 1.8, JSON.stringify(st2).slice(0, 200));
check('the manager, HQ and the Owner see the ringgit', kadar('mgr').total === 194 && kadar('hq').total === 194 && post({ key: OWN, action: 'kadar', phone: 'P01', estate: 'SSGT', month: '2027-01' }).total === 194);
check('another estate\'s login is refused', kadar('mck').ok === false);
// the checks
check('the staff and the manager may not mark a box; the clerk may', !ok1(chk('staff', { form: 'KU|MAN|01', kind: 'tick', result: 'same' })) && !ok1(chk('mgr', { form: 'KU|MAN|01', kind: 'tick', result: 'same' })) && ok1(chk('clerk', { form: 'KU|MAN|01', kind: 'tick', result: 'same' })) && B(kadar('clerk'), 'MAN|01').tick.r === 'same');
check('a box that does not exist, a wrong month or a wrong answer is refused', !ok1(chk('clerk', { form: 'KU|MAN|09', kind: 'tick', result: 'same' })) && !ok1(chk('clerk', { form: 'KU|MAN|01', kind: 'tick', result: 'same', date: '2026-12-31' })) && !ok1(chk('clerk', { form: 'KU|MAN|01', kind: 'tick', result: 'ok' })) && !ok1(chk('clerk', { form: 'KUX', kind: 'checked', result: 'yes' })));
check('the manager cannot approve before the clerk has checked', !ok1(chk('mgr', { form: 'KU', kind: 'approved', result: 'yes' })));
chk('clerk', { form: 'KU', kind: 'checked', result: 'yes' });
check('DISEMAK does not stand while a box is not marked', !kadar('clerk').checked);
['CPS|03', 'DEC|02', 'LF|01', 'MAN|02', 'WM|', 'PF|04', 'RP|04', 'SL|04'].forEach(k => chk('clerk', { form: 'KU|' + k, kind: 'tick', result: 'same' }));
chk('clerk', { form: 'KU', kind: 'checked', result: 'yes' });
check('every box the same, then DISEMAK stands, with her name', (kadar('mgr').checked || {}).by === 'Kerani Contoh');
check('the clerk and the staff cannot approve; the manager does', !ok1(chk('clerk', { form: 'KU', kind: 'approved', result: 'yes' })) && !ok1(chk('staff', { form: 'KU', kind: 'approved', result: 'yes' })) && ok1(chk('mgr', { form: 'KU', kind: 'approved', result: 'yes' })) && kadar('mgr').approved.by === 'Pengurus Contoh');
const mf = post({ key: U.clerk.pin, action: 'forms', phone: U.clerk.phone, estate: 'SSGT', month: '2027-01' });
check('the maintenance forms are untouched by these checks', mf.ok && mf.forms.every(f => !f.checked && Object.keys(f.days).every(d => f.days[d].r === '')), JSON.stringify(mf.forms.map(f => f.days)));
const before = rowsOf('FH_WORK');
put('FH_WORK', { id: 'W99', date: '2027-01-12', company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: '2027-02-03 09:40', status: 'active', replaces: 'W16', received_at: '2027-02-03 09:40', worker_id: 'WA', task_code: 'MAN', block: '01', lot: '1-3', qty: '1.5', unit: 'Ha', bags: '7' });
r = kadar('clerk');
check('Kerja corrected after the tick: that box waits again with the new amount, DISEMAK and LULUS fall, the other boxes stand', B(r, 'MAN|01').tick.r === '' && B(r, 'MAN|01').tick.was === 'same' && B(r, 'MAN|01').lines[0].qty === 2.3 && B(r, 'MAN|01').total === 60 && B(r, 'LF|01').tick.r === 'same' && !r.checked && !r.approved, JSON.stringify(B(r, 'MAN|01')));
check('no check ever writes a work line or a rate line', rowsOf('FH_WORK') === before + 1 && rowsOf('LIST_RATES') === 13);
// Latihan: made-up rates, never the real list
const lat = post({ key: U.clerk.pin, action: 'kadar', phone: U.clerk.phone, estate: 'SSGT', month: '2027-01', latihan: 1 });
check('Latihan never reads the rate list: its answer says "demo" and holds no real rate', lat.ok && lat.demo === true && !/"rate":(20|22|2|45|30|9)[,}]/.test(JSON.stringify(lat)), JSON.stringify(lat).slice(0, 200));
check('the real answer is not marked demo', kadar('clerk').demo === false);

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], sent = [];
  let old = false;
  async function open(who, est, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const q = JSON.parse(bd); if (q.items) q.items.forEach(i => sent.push(i.tab)); let out; if (old && q.action === 'kadar') out = { ok: false, error: 'unknown_action' }; else out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (o.live && out.sw) out.sw.live = Object.assign({}, out.sw.live, { 'baru:kadar': ['SSGT'] }); rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const pin = who === 'owner' ? OWN : U[who].pin, ph = who === 'owner' ? 'P01' : U[who].phone;
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph, est });
    await p.reload(); if (o.baru) await p.evaluate(() => { window.EA_TEST_BARU_kadar = 1; }); await p.fill('#key', pin); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    await p.evaluate(() => EA.homePane('rekod')); await p.waitForTimeout(300);
    return p;
  }
  const go = async p => { await p.evaluate(() => { const s = document.getElementById('sheet-back'); if (s) s.hidden = true; document.querySelector('#pane-rekod [data-rec="kadar"]').click(); }); await p.waitForSelector('#ku-box'); await p.waitForTimeout(500); await p.click('#hs-prev'); await p.waitForTimeout(600); };
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); };
  const out = process.argv[2];
  let p = await open('clerk', 'SSGT');
  check('switch off: the clerk of a live estate has no Kadar upah tile', await p.locator('#pane-rekod [data-rec="kadar"]').count() === 0);
  await p.context().close();
  const LIVE = { live: true };
  p = await open('clerk', 'SSGT', LIVE); await go(p);
  let t = await p.innerText('#ku-box');
  check('the clerk: nine boxes, the month in ringgit, four with no rate', await p.locator('[data-kb]').count() === 9 && /204\.00/.test(t) && /tiada kadar|no rate/i.test(t), t.slice(0, 200));
  await p.click('[data-kb="MAN|01"]'); await p.waitForTimeout(150);
  t = await p.innerText('.fm-one');
  check('the box: the locked rate with its start date, each man\'s quantity, days and amount; the changed box asks for a new check', /RM 20\.00/.test(t) && /1\/1\/2026/.test(t) && /2\.30 Ha/.test(t) && /46\.00/.test(t) && /60\.00/.test(t) && /↻/.test(t), t.slice(0, 300));
  check('nothing on the page can be typed into: no input for a rate or an amount', await p.locator('#ku-box input, #ku-box textarea, #ku-box select').count() === 0);
  check('the page never grows wider than the phone', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  check('DISEMAK is shut until every box is the same', await p.isDisabled('[data-ks="checked"]') && await p.locator('[data-ks="approved"]').count() === 0);
  if (out) await p.screenshot({ path: out + '/k-box.png' });
  await p.click('[data-kt="diff"]'); await p.waitForTimeout(100);
  check('BEZA: red, and it says who corrects what', /Kerja/.test(await p.innerText('.fm-bad')) && await p.isDisabled('[data-ks="checked"]'));
  await p.click('[data-kt="same"]'); await p.waitForTimeout(100);
  check('SAMA: DISEMAK opens at once, before anything is sent', await p.isEnabled('[data-ks="checked"]'));
  NOW0.t += 5 * 60000; await p.clock.runFor(5 * 60000);
  await p.click('[data-ks="checked"]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('DISEMAK reaches the office with the clerk\'s name', (kadar('mgr').checked || {}).by === 'Kerani Contoh', JSON.stringify(kadar('mgr').checked));
  await p.click('[data-kb="MAN|01"]'); await p.waitForTimeout(150);
  check('a checked month is locked for marks', await p.locator('[data-kt]').count() === 0);
  if (out) await p.screenshot({ path: out + '/k-list.png' });
  await p.context().close();

  p = await open('mgr', 'SSGT', LIVE); await go(p);
  check('the manager has no mark, only LULUS', await p.locator('[data-kt]').count() === 0 && await p.isEnabled('[data-ks="approved"]'));
  NOW0.t += 60000; await p.clock.runFor(60000);
  await p.click('[data-ks="approved"]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('LULUS reaches the office', !!kadar('mgr').approved);
  await p.click('#ku-print'); await p.waitForTimeout(500);
  const pr = await p.evaluate(() => { const a = document.querySelector('#print-area'); return { n: a.querySelectorAll('.pr-pg').length, b: a.querySelectorAll('.ku-b').length, t: a.textContent }; });
  check('the print: the paper\'s title, nine boxes three across, the grand total, both signatures from E-Book', pr.n === 1 && pr.b === 9 && /S\.H\.A\. HUP AIK PLANTATION/.test(pr.t) && /FIELD MAINTENANCE CONTRACTOR PAYMENT SUMMARY · JANUARY 2027/.test(pr.t) && /GRAND TOTAL · RM 204\.00/.test(pr.t) && /Kerani Contoh · E-Book/.test(pr.t) && /Pengurus Contoh · E-Book/.test(pr.t), pr.t.slice(0, 300));
  await p.context().close();

  p = await open('staff', 'SSGT', LIVE); await go(p); await p.click('[data-kb="MAN|01"]'); await p.waitForTimeout(150);
  t = await p.innerText('#ku-box');
  check('the staff sees quantity and man-days; no RM, no rate, no amount, no print, no button', /2\.30 Ha/.test(t) && !/RM|\d\.\d\d\b(?! Ha)/.test(t.replace(/\d\.\d\d Ha/g, '')) && await p.locator('[data-kt], [data-ks], #ku-print, .ku-rate').count() === 0, t.slice(0, 300));
  check('what the staff\'s phone keeps holds no ringgit either', await p.evaluate(() => !/"(rate|amt|total|rates)"/.test(JSON.stringify(Object.keys(localStorage).filter(k => /kadar/.test(k)).map(k => localStorage.getItem(k))))));
  await p.context().close();

  p = await open('owner', 'SSGT', { baru: true }); await go(p);
  check('the Owner, with no estate switched on, sees it', await p.locator('[data-kb]').count() === 9 && /204\.00/.test(await p.innerText('#ku-box')));
  await p.evaluate(() => { EA.setPractice(true); }); await p.waitForTimeout(300);
  await p.context().close();

  old = true; p = await open('clerk', 'SSGT', LIVE); await p.click('#pane-rekod [data-rec="kadar"]'); await p.waitForSelector('#ku-box'); await p.waitForTimeout(800);
  check('an office without this answer says so in plain words, no error', /skrip pejabat|office script/.test(await p.innerText('#ku-box')), await p.innerText('#ku-box'));
  old = false; await p.context().close();
  check('only FH_FORMCHECK was ever sent from these screens', sent.length > 0 && sent.every(x => x === 'FH_FORMCHECK' || x === 'APP_ERROR'), [...new Set(sent)].join());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
