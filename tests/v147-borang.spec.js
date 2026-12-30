// E-Book test (1.147) Rekod › Borang: the group's maintenance forms, filled from Kerja (rooms/field/forms.js, forms_ in the office).
// Brief_Borang_Penyelenggaraan v1.0, signed by YC Lee 25 Dec 2026. The phone talks to the real office script here (no made-up answers).
// - Numbers from FH_WORK only: bags, Ha, days, kg at Meliau; a job with no maintenance form never shows.
// - The clerk ticks, DISEMAK only when every day is the same; a day changed in Kerja after its tick must be ticked again.
// - The manager approves after the clerk; nobody approves his own check; the staff only where the clerk keys the work.
// - 4 clean weeks from Mon 4 Jan 2027; before that is practice. Key-in tabs are never written. Switch off: nothing shows.
// Made-up names and numbers only (Rule 8). The clock is fixed at Wed 3 Feb 2027, so the date of the run never matters.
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
// January 2027 at Sugut: manuring 5 and 12, decreeping keyed by the day 13, spraying 19, loose fruit 26; a guard (no form)
work('2027-01-05', 'WA', 'MAN', { block: '01', lot: '1-14, 1-15', qty: '0.8', unit: 'Ha', bags: '5' }); work('2027-01-05', 'WB', 'MAN', { block: '01', lot: '1-16', qty: '0.7', unit: 'Ha', bags: '4' });
work('2027-01-12', 'WA', 'MAN', { block: '02', lot: '2-3', qty: '1', unit: 'Ha', bags: '6' });
work('2027-01-13', 'WC', 'DEC', { block: '02', lot: '2-4', qty: '1', unit: 'day' });
work('2027-01-19', 'WA', 'CPS', { block: '03', lot: '3-1', qty: '1.2', unit: 'Ha' });
work('2027-01-26', 'WB', 'LF', { block: '01', lot: '', qty: '7', unit: 'bag' });
work('2027-01-26', 'WC', 'WM', { qty: '1', unit: 'day' });
work('2026-12-08', 'WA', 'MAN', { block: '01', lot: '1-2', qty: '0.5', unit: 'Ha', bags: '3' });
work('2027-01-06', 'WM', 'LF', { block: '04', qty: '120', unit: 'kg' }, 'MELU');
const forms = (who, m, e) => post({ key: U[who].pin, action: 'forms', phone: U[who].phone, estate: e || 'SSGT', month: m || '2027-01' });
let S = 0;
const chk = (who, o, e) => post({ key: U[who].pin, action: 'saveBatch', phone: U[who].phone, items: [{ tab: 'FH_FORMCHECK', row: Object.assign({ id: 'FC' + (++S), company: 'SPLT', estate: e || 'SSGT', keyed_by: 'x', keyed_at: '2027-02-03 09:00', phone: U[who].phone, status: 'active', replaces: '', month: '2027-01', note: '' }, o) }] });
const ok1 = r => !!(r.ok && r.results && r.results[0].ok), F = (r, t) => (r.forms || []).find(f => f.task === t);

Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
let r = forms('clerk');
check('office: the month\'s forms, from Kerja only', r.ok && r.forms.map(f => f.task + f.form).join() === 'CPSF4,DECF3,LFF2,MANF4', JSON.stringify(r).slice(0, 300));
check('manuring: Ha, bags, block and lots per man per day', F(r, 'MAN').w.length === 2 && F(r, 'MAN').w[0].name === 'Pekerja A' && F(r, 'MAN').w[0].days[5].u.Ha === 0.8 && F(r, 'MAN').w[0].days[5].bags === 5 && F(r, 'MAN').w[0].days[5].lot.join() === '1-14,1-15', JSON.stringify(F(r, 'MAN')));
check('decreeping keyed by the day is on Form003 as 1 day; the guard has no form', F(r, 'DEC').w[0].days[13].u.day === 1 && !F(r, 'WM'));
check('Meliau: loose fruit in kg', F(forms('mck', '2027-01', 'MELU'), 'LF').w[0].days[6].u.kg === 120);
check('4 weeks from Mon 4 Jan, none clean yet', r.weeks[0].a === '2027-01-04' && r.weeks.length === 5 && r.weeks[0].work === 1 && r.weeks[0].same === 0 && r.weeks[1].work === 2, JSON.stringify(r.weeks));
check('the staff may not tick', !ok1(chk('staff', { date: '2027-01-05', form: 'MAN', kind: 'tick', result: 'same' })));
check('the clerk ticks a day', ok1(chk('clerk', { date: '2027-01-05', form: 'MAN', kind: 'tick', result: 'same' })) && F(forms('clerk'), 'MAN').days[5].r === 'same');
check('a form, a month or an answer that does not exist is refused', !ok1(chk('clerk', { date: '2027-01-05', form: 'WM', kind: 'tick', result: 'same' })) && !ok1(chk('clerk', { date: '2026-12-05', form: 'MAN', kind: 'tick', result: 'same' })) && !ok1(chk('clerk', { date: '2027-01-05', form: 'MAN', kind: 'tick', result: 'maybe' })));
check('the manager cannot approve before the clerk has checked', !ok1(chk('mgr', { date: '2027-01-31', form: 'MAN', kind: 'approved', result: 'yes' })));
chk('clerk', { date: '2027-01-31', form: 'MAN', kind: 'checked', result: 'yes' });
check('DISEMAK does not stand while a day is not ticked', !F(forms('clerk'), 'MAN').checked);
chk('clerk', { date: '2027-01-12', form: 'MAN', kind: 'tick', result: 'same', keyed_at: '2027-02-03 09:01' });
chk('clerk', { date: '2027-01-31', form: 'MAN', kind: 'checked', result: 'yes', keyed_at: '2027-02-03 09:02' });
check('every day the same, then DISEMAK stands, with her name', F(forms('mgr'), 'MAN').checked && F(forms('mgr'), 'MAN').checked.by === 'Kerani Contoh', JSON.stringify(F(forms('mgr'), 'MAN')));
check('the clerk cannot approve; the staff cannot approve at Sugut', !ok1(chk('clerk', { date: '2027-01-31', form: 'MAN', kind: 'approved', result: 'yes' })) && !ok1(chk('staff', { date: '2027-01-31', form: 'MAN', kind: 'approved', result: 'yes' })));
check('the manager approves', ok1(chk('mgr', { date: '2027-01-31', form: 'MAN', kind: 'approved', result: 'yes', keyed_at: '2027-02-03 09:03' })) && F(forms('mgr'), 'MAN').approved.by === 'Pengurus Contoh');
// a correction in Kerja after all that: the day must be checked again, and the signatures fall
const before = rowsOf('FH_WORK');
put('FH_WORK', { id: 'W99', date: '2027-01-12', company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: '2027-02-03 09:30', status: 'active', replaces: 'W3', received_at: '2027-02-03 09:30', worker_id: 'WA', task_code: 'MAN', block: '02', lot: '2-3', qty: '1', unit: 'Ha', bags: '7' });
r = forms('clerk');
check('Kerja corrected after the tick: that day waits again, DISEMAK and LULUS fall, the other day stands', F(r, 'MAN').days[12].r === '' && F(r, 'MAN').days[12].was === 'same' && F(r, 'MAN').days[5].r === 'same' && !F(r, 'MAN').checked && !F(r, 'MAN').approved && F(r, 'MAN').w[0].days[12].bags === 7, JSON.stringify(F(r, 'MAN').days));
check('no check ever writes a work line', rowsOf('FH_WORK') === before + 1 && rowsOf('FH_FORMCHECK') > 4);

check('where the clerk keys the work (Meliau), the staff approves; elsewhere he may not', ctx.formMay_({ role: 'Staff', user_code: 'S' }, { kind: 'approved', estate: 'MELU' }, ['MELU']) === true && ctx.formMay_({ role: 'Staff', user_code: 'S' }, { kind: 'approved', estate: 'SSGT' }, ['MELU']) === false && ctx.formMay_({ role: 'Staff', user_code: 'S' }, { kind: 'tick', estate: 'MELU' }, ['MELU']) === false);
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], sent = [];
  let old = false;
  async function open(who, est, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const q = JSON.parse(bd); if (q.items) q.items.forEach(i => sent.push(i.tab)); let out; if (old && q.action === 'forms') out = { ok: false, error: 'unknown_action' }; else out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (o.live && out.sw) out.sw.live = Object.assign({}, out.sw.live, { 'baru:borang': ['SSGT', 'MELU'] }); rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const pin = who === 'owner' ? OWN : U[who].pin, ph = who === 'owner' ? 'P01' : U[who].phone;
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph, est });
    await p.reload(); if (o.baru) await p.evaluate(() => { window.EA_TEST_BARU_borang = 1; }); await p.fill('#key', pin); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    await p.evaluate(() => EA.homePane('rekod')); await p.waitForTimeout(300);
    return p;
  }
  const go = async p => { await p.click('#pane-rekod [data-rec="borang"]'); await p.waitForSelector('#fm-box'); await p.waitForTimeout(500); };
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); };
  // the switch
  let p = await open('clerk', 'SSGT');
  check('switch off: the clerk of a live estate has no Borang tile', await p.locator('#pane-rekod [data-rec="borang"]').count() === 0);
  await p.context().close();
  const LIVE = { live: true };
  p = await open('clerk', 'SSGT', LIVE); await go(p);
  check('the month opens on February; nothing yet', /Tiada kerja|No maintenance/.test(await p.innerText('#fm-box')), (await p.innerText('#fm-box')).slice(0, 120));
  await p.click('#hs-prev'); await p.waitForTimeout(600);
  check('January: four forms, with days checked, and the clean weeks', await p.locator('.fm-f').count() === 4 && /1 \/ 4/.test(await p.innerText('.fm-wk')) && /1 \/ 2/.test(await p.innerText('[data-ff="MAN"]')), await p.innerText('#fm-box'));
  await p.click('[data-ff="MAN"]'); await p.waitForTimeout(150);
  const t = await p.innerText('.fm-one');
  check('manuring: 16 bags and 2.50 Ha; the changed day asks for a new check', /16/.test(t) && /2\.50/.test(t) && /↻ 12\/1/.test(t), t.slice(0, 400));
  check('the form shows lot numbers without the block, and the page never grows wider than the phone', await p.evaluate(() => [...document.querySelectorAll('.fm-scroll td')].some(x => x.textContent === '14 15') && document.documentElement.scrollWidth <= 390));
  check('DISEMAK is shut until every day is the same', await p.isDisabled('[data-fs="checked"]') && await p.locator('[data-fs="approved"]').count() === 0);
  await p.click('[data-fd="12"]'); await p.click('[data-fd="12"]'); await p.waitForTimeout(100);
  check('two taps: different, and the staff is told to correct it in Kerja', /12\/1/.test(await p.innerText('.fm-bad')) && await p.isDisabled('[data-fs="checked"]'));
  await p.click('[data-fd="12"]'); await p.click('[data-fd="12"]'); await p.waitForTimeout(100);
  check('tapped back to the same: DISEMAK opens at once, before anything is sent', await p.isEnabled('[data-fs="checked"]'));
  NOW0.t += 5 * 60000; await p.clock.runFor(5 * 60000);
  await p.click('[data-fs="checked"]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('DISEMAK reaches the office with the clerk\'s name', !!F(forms('mgr'), 'MAN').checked, JSON.stringify(F(forms('mgr'), 'MAN')));
  check('a checked form is locked for ticks', await p.locator('[data-fd]').count() === 0 && /Kerani Contoh/.test(await p.innerText('.fm-one')));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v145-clerk.png', fullPage: true });
  await p.context().close();

  p = await open('mgr', 'SSGT', LIVE); await go(p); await p.click('#hs-prev'); await p.waitForTimeout(600); await p.click('[data-ff="MAN"]');
  check('the manager has no tick, only LULUS', await p.locator('[data-fd]').count() === 0 && await p.isEnabled('[data-fs="approved"]'));
  await p.click('[data-fs="approved"]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('LULUS reaches the office', !!F(forms('mgr'), 'MAN').approved);
  await p.click('#fm-print'); await p.waitForTimeout(500);
  const pr = await p.evaluate(() => { const a = document.querySelector('#print-area'); return { n: a.querySelectorAll('.pr-pg').length, t: a.textContent }; });
  check('the print: one A4 page in the group\'s layout, both signatures from E-Book', pr.n === 1 && /S\.H\.A\. HUP AIK PLANTATION/.test(pr.t) && /DAILY WORKSHEET RECORD · JANUARY 2027/.test(pr.t) && /Form004 · Maintenance 2/.test(pr.t) && /Manuring \(MAN\)/.test(pr.t) && /Kerani Contoh/.test(pr.t) && /Pengurus Contoh/.test(pr.t), pr.t.slice(0, 260));
  await p.context().close();

  p = await open('staff', 'SSGT', LIVE); await go(p); await p.click('#hs-prev'); await p.waitForTimeout(600); await p.click('[data-ff="CPS"]');
  check('the staff sees it, with no button to tick, sign or print', await p.locator('[data-fd], [data-fs], #fm-print').count() === 0);
  check('spraying: the litre row is empty and pink', await p.locator('.fm-scroll td.gp').count() === 1 && /Merah jambu|Pink/.test(await p.innerText('.fm-one')));
  await p.context().close();

  // clean weeks: the clerk ticks everything left
  [['DEC', '13'], ['CPS', '19'], ['LF', '26']].forEach(x => chk('clerk', { date: '2027-01-' + x[1], form: x[0], kind: 'tick', result: 'same' }));
  r = forms('clerk');
  check('four weeks clean, all forms together; the week with no work is not counted', r.weeks.filter(w => w.over && w.work && w.same === w.work).length === 4 && r.weeks[4].work === 0, JSON.stringify(r.weeks));
  p = await open('owner', 'SSGT', { baru: true }); await go(p); await p.click('#hs-prev'); await p.waitForTimeout(600);
  check('the Owner, with no estate switched on: he sees it, and that the paper can stop after Wawa checks', /4 \/ 4/.test(await p.innerText('.fm-wk')) && /Wawa/.test(await p.innerText('.fm-wk')));
  await p.click('#hs-prev'); await p.waitForTimeout(600);
  check('December is practice, not counted', /latihan|Practice/i.test(await p.innerText('.fm-note')) && await p.locator('.fm-f').count() === 1);
  await p.context().close();

  // an office script that has not been updated yet
  old = true; p = await open('mck', 'MELU', LIVE); await go(p); await p.waitForTimeout(300);
  check('an office without this answer says so in plain words, no error', /skrip pejabat|office script/.test(await p.innerText('#fm-box')), await p.innerText('#fm-box'));
  old = false; await p.context().close();
  check('only FH_FORMCHECK was ever sent from these screens', sent.length > 0 && sent.every(t => t === 'FH_FORMCHECK' || t === 'APP_ERROR'), [...new Set(sent)].join());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
