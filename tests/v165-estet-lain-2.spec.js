// E-Book test: Pekerja estet lain, Part 2, the home side (rooms/field/people.js, muster.js; lent_, lentTodo_, chitMen_ in the office).
// Brief_Pekerja_Estet_Lain 1.0 §3 B and D, signed by YC Lee 15 Dec 2026 11:34 am.
// - A man on another estate's chit is "Bantu SSGT" at home: never absent, never counted twice; his mark at home is not deleted.
// - The home clerk and manager see how many of theirs are elsewhere today. The host is asked before he takes a man marked absent at home.
// - Rekod › Orang › ESTET LAIN: per worker, days and output at each host estate, both ways; one print; no ringgit.
// - Behind its own switch estetlain2: off, everything is as in Part 1. Made-up names only (Rule 8). Clock: Wed 3 Feb 2027.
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
const RD = Date, NOW0 = { t: RD.UTC(2027, 1, 3, 2, 0) };   // Wed 3 Feb 2027, 10:00 am in Sabah
let TK = 0;
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t + (TK++ % 50000); } }   // the clock moves a little, as a real one does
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
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['clkP', 'Kerani Paitan', 'Clerk', ['PTAN']], ['mgrP', 'Pengurus Contoh', 'Manager', ['PTAN']], ['stfP', 'Staf Paitan', 'Staff', ['PTAN']], ['stfS', 'Staf Sugut', 'Staff', ['SSGT']], ['clkM', 'Kerani Meliau', 'Clerk', ['MELU']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const base = (o) => Object.assign({ company: 'SPLT', keyed_by: 'STF-X', status: 'active' }, o);
const man = (est, n, name) => put('LIST_PEOPLE', base({ id: 'P' + est + n, date: '2026-11-01', keyed_at: '2026-11-01 08:00', estate: est, worker_id: 'W-' + est + '-00' + n, name, job: 'Penuai', gang: 'Tuai · Harvest', sex: 'M', mandor: 'N', active: 'Y' }));
man('PTAN', 1, 'Contoh Satu'); man('PTAN', 2, 'Contoh Dua'); man('PTAN', 3, 'Contoh Tiga'); man('PTAN', 4, 'Contoh Empat'); man('SSGT', 1, 'Sugut Satu'); man('SSGT', 2, 'Sugut Dua');
let mq = 0;
const mus = (d, est, w, m, o) => put('FH_MUSTER', base(Object.assign({ id: 'M' + (++mq), date: d, keyed_at: d + ' 06:10', estate: est, chit: 'MC-' + est + d, block: '01', lots: '1-1', worker_id: w, task_code: m === 'H' ? 'HA' : '', muster: m }, o)));
const wrk = (d, est, w, o) => put('FH_WORK', base(Object.assign({ id: 'K' + (++mq), date: d, keyed_at: d + ' 17:00', estate: est, chit: 'MC-' + est + d, worker_id: w, task_code: 'HA', block: '01', lot: '1-1' }, o)));
const P1 = 'W-PTAN-001', P2 = 'W-PTAN-002', P3 = 'W-PTAN-003', P4 = 'W-PTAN-004', S1 = 'W-SSGT-001';
['2027-02-01', '2027-02-02', '2027-02-03'].forEach(d => { mus(d, 'SSGT', P1, 'H', { home_estate: 'PTAN' }); mus(d, 'SSGT', S1, 'H'); mus(d, 'PTAN', P4, 'H'); });
wrk('2027-02-01', 'SSGT', P1, { bunches: '80', qty: '80', unit: 'bunch', home_estate: 'PTAN' }); wrk('2027-02-01', 'SSGT', P1, { bunches: '40', qty: '40', unit: 'bunch', lot: '1-2', home_estate: 'PTAN' });
wrk('2027-02-02', 'SSGT', P1, { bunches: '100', qty: '100', unit: 'bunch' });   // no home_estate on the line: known from his chit
wrk('2027-02-02', 'SSGT', S1, { bunches: '95', qty: '95', unit: 'bunch' });     // Sugut's own man is not on the list
mus('2027-02-02', 'SSGT', P2, 'H', { home_estate: 'PTAN', task_code: 'SL' }); wrk('2027-02-02', 'SSGT', P2, { task_code: 'SL', qty: '1.10', unit: 'Ha', home_estate: 'PTAN' });
mus('2027-02-02', 'PTAN', P2, 'T'); mus('2027-02-03', 'PTAN', P2, 'H');          // marked absent at home while he helped Sugut
mus('2027-02-01', 'PTAN', P2, 'H'); mus('2027-02-01', 'PTAN', P3, 'H'); mus('2027-02-02', 'PTAN', P3, 'H'); mus('2027-02-03', 'PTAN', P3, 'S');   // P3 is sick at home today
mus('2027-01-30', 'SSGT', P1, 'H', { home_estate: 'PTAN' });                    // last month
['2027-02-01', '2027-02-02', '2027-02-03'].forEach(d => ['PTAN', 'SSGT'].forEach(e => { put('FH_CHIT', base({ id: 'H' + e + d, date: d, keyed_at: d + ' 06:10', estate: e, chit: 'MC-' + e + d, rain_mm: '0', confirmed_by: 'STF-X', confirmed_at: d + ' 06:10' })); }));
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const rd = (who, o) => post(Object.assign(o, key(who)));
const rowsAll = () => ['FH_MUSTER', 'FH_WORK', 'FH_CHIT'].map(x => rowsOf(x)).join();
const n0 = rowsAll();
let r = rd('clkP', { action: 'lent', estate: 'PTAN', month: '2027-02' });
const L1 = (r.out || []).find(x => x.w === P1), L2 = (r.out || []).find(x => x.w === P2);
check('office: Paitan\'s man at Sugut, 3 days, 220 bunches, from Sugut\'s own lines', r.ok && L1 && L1.host === 'SSGT' && L1.days === 3 && L1.dates.join() === '1,2,3' && L1.bunches === 220, JSON.stringify(r).slice(0, 500));
check('office: another job has its own line and unit', L2 && L2.task === 'SL' && L2.days === 1 && L2.qty.Ha === 1.1 && r.out.length === 2 && r['in'].length === 0);
check('office: the days he helped, for the home attendance', r.days[P1]['2027-02-03'] === 'SSGT' && r.days[P2]['2027-02-02'] === 'SSGT' && !r.days[P3]);
r = rd('stfS', { action: 'lent', estate: 'SSGT', month: '2027-02' });
check('office: the same lines read from Sugut\'s side as helpers in', r.ok && r['in'].length === 2 && r.out.length === 0 && r['in'].every(x => x.home === 'PTAN'), JSON.stringify(r).slice(0, 300));
check('office: January has only January\'s day; a bad month and another estate are refused', rd('clkP', { action: 'lent', estate: 'PTAN', month: '2027-01' }).out[0].days === 1 && rd('clkP', { action: 'lent', estate: 'PTAN', month: '1/27' }).error === 'bad_month' && rd('clkM', { action: 'lent', estate: 'PTAN', month: '2027-02' }).error === 'not_your_estate', JSON.stringify([rd('clkP', { action: 'lent', estate: 'PTAN', month: '2027-01' }), rd('clkP', { action: 'lent', estate: 'PTAN', month: '1/27' }), rd('clkM', { action: 'lent', estate: 'PTAN', month: '2027-02' }).error]).slice(0, 400));
check('office: no ringgit and no rate in the answer', !/rate|amount|rm"/i.test(JSON.stringify(rd('clkP', { action: 'lent', estate: 'PTAN', month: '2027-02' }))));
r = rd('stfS', { action: 'chitMen', date: '2027-02-03' });
check('office: chitMen also says who is marked not present, apart from the present men', r.men.every(m => m.w !== P3) && r.away.some(m => m.w === P3 && m.e === 'PTAN' && m.m === 'S'), JSON.stringify(r));
const todo = who => (rd(who, { action: 'todo', estate: 'PTAN' }).items || []).filter(i => /^BE:/.test(i.id));
check('switch off: no line in Hari ini', todo('clkP').length === 0);
const setLive = (k, es) => { const s = JSON.parse(props.SWITCHES || '{}'); s.rupaEstates = ['PTAN', 'SSGT']; s.live = Object.assign({}, s.live, { ['baru:' + k]: es }); props.SWITCHES = JSON.stringify(s); clear(); };
setLive('estetlain', ['PTAN', 'SSGT']); setLive('estetlain2', ['PTAN', 'SSGT']);
check('switch on: the home clerk and manager see one line; the staff does not', todo('clkP').length === 1 && /^1 pekerja anda di SSGT hari ini$/.test(todo('clkP')[0].bm) && todo('mgrP').length === 1 && todo('stfP').length === 0, JSON.stringify(todo('clkP')));

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], sent = [];
  async function open(who, est, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.addInitScript(x => { window.EA_TEST_NOJT = 1; localStorage.setItem('ea.rupaBaru', '1'); if (x) window.EA_TEST_BARU_estetlain2 = 0; }, 0);
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}', q = JSON.parse(bd); if (q.items) q.items.forEach(i => sent.push(i.tab)); const out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (o.off && out.sw && out.sw.live) delete out.sw.live['baru:estetlain2']; await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.rupaBaru', '1'); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400); await p.evaluate(() => EA.lists.refreshPeople(true)); await p.clock.runFor(500); await p.waitForTimeout(200);
    return p;
  }
  const settle = async p => { await p.clock.runFor(3000); await p.waitForTimeout(350); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const org = async p => { await p.evaluate(() => { EA.fh.recView('org'); location.hash = 'field-harvest/history'; }); await settle(p); await settle(p); };
  const line = (p, id) => p.evaluate(i => { const x = document.querySelector('[data-or="' + i + '"]'); return x ? [...x.closest('tr').cells].map(c => c.textContent.trim()) : []; }, id);

  let p = await open('clkP', 'PTAN', { off: true }); await org(p);
  let l = await line(p, P2);
  check('switch off: the page is as before: absent on the 2nd, no new tab', l[2] === 'T' && await p.locator('[data-orsub]').count() === 0, JSON.stringify(l));
  await p.context().close();

  p = await open('clkP', 'PTAN'); await org(p);
  l = await line(p, P2);
  check('home attendance: the 2nd reads B (bantu), not absent; his two days at home still count', l[1] === 'H' && l[2] === 'B' && l[3] === 'H' && l[l.length - 2] === '2', JSON.stringify(l));
  l = await line(p, P1);
  check('a man away all three days: B B B, no day counted at home', l.slice(1, 4).join('') === 'BBB' && l[l.length - 2] === '0', JSON.stringify(l));
  check('he is not flagged as absconded', !/Contoh Satu — /.test(await txt(p)));
  await p.click('[data-or="' + P2 + '"]'); await p.waitForTimeout(120);
  check('his own page: helping Sugut, and the mark at home is still told', /Bantu SSGT/.test(await txt(p)) && /chit sini tanda T/.test(await txt(p)) && /Bantu estet lain 1 hari/.test(await txt(p)), (await txt(p)).slice(0, 700));
  await p.click('#or-back'); await p.click('[data-orsub="lent"]'); await settle(p);
  let t = await txt(p);
  check('ESTET LAIN: Sugut, 2 people, 4 man-days; each job with its output', /Sugut · 2 orang · 4 hari orang/.test(t) && /Contoh Satu/.test(t) && /220 tandan/.test(t) && /1.1 Ha/.test(t) && /hari 1–3/.test(t), t.slice(0, 900));
  check('nothing comes in at Paitan; no ringgit on the page', /Tiada bulan ini/.test(await txt(p, '#or-in')) && !/RM ?\d/.test(t));
  check('the page fits the phone', await p.evaluate(() => document.documentElement.scrollWidth <= 390));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v165-lain.png', fullPage: true });
  await p.click('#or-lprint'); await p.waitForTimeout(150);
  const pr = await p.evaluate(() => { const a = document.getElementById('print-area'); return { n: a.querySelectorAll('.pr-pg').length, t: a.textContent.replace(/\s+/g, ' ') }; });
  check('print: one page with names, codes, dates and output', pr.n === 1 && /W-PTAN-001/.test(pr.t) && /220 tandan/.test(pr.t) && /Kerani estet asal/.test(pr.t), pr.t.slice(0, 400));
  await p.evaluate(() => { const x = document.getElementById('pvw-x'); if (x) x.click(); });
  await p.evaluate(() => { location.hash = ''; }); await settle(p); await p.evaluate(() => { location.hash = 'field-harvest/lent'; }); await settle(p);
  check('the line in Hari ini opens this list', await p.locator('#or-out').count() === 1, (await txt(p)).slice(0, 200));
  await p.context().close();

  p = await open('stfP', 'PTAN'); await p.evaluate(() => { location.hash = 'field-harvest'; }); await settle(p); await settle(p);
  t = await txt(p, '#fh-rows').catch(() => '');
  check('the home chit: "Bantu SSGT · 1 orang" with his name; he is not asked for', /Bantu SSGT · 1 orang/.test(t) && /Contoh Satu/.test(t) && await p.locator('#fh-rows [data-w="' + P1 + '"]').count() === 0, t.slice(0, 500));
  await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(100);
  if (await p.locator('#fh-rball').count()) { await p.click('#fh-rball'); await p.waitForTimeout(120); }
  check('the full list: greyed, "Bantu SSGT", nothing to tap', await p.locator('[data-help2="' + P1 + '"]').count() === 1 && await p.locator('#fh-rows [data-w="' + P1 + '"][data-k="H"]').isDisabled());
  await p.context().close();

  // the host takes a man his home chit marks as sick today: asked first, by name
  p = await open('stfS', 'SSGT');
  await p.evaluate(x => {
    localStorage.setItem('fh.chits2', '[]');
    localStorage.setItem('fh.draft2', JSON.stringify({ SSGT: { date: EA.today(), estate: 'SSGT', jobs: [{ key: 'j1', task: 'HA', block: '01', lots: ['1-1'], mandor: '' }], marks: { [x.a]: 'H', [x.b]: 'C', [x.h]: 'H' }, jobOf: { [x.a]: 'j1', [x.h]: 'j1' }, helpers: { [x.h]: 'PTAN' }, job2: {}, rain_mm: '0', rain_time: '', checker: '', replacing: '', nextJob: 2, alertNotes: {} } }));
  }, { a: S1, b: 'W-SSGT-002', h: P3 });
  await p.evaluate(() => EA.lists.refreshChitMen(EA.today())); await p.evaluate(() => { location.hash = 'field-harvest'; }); await settle(p);
  await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(100);
  for (const x of await p.$$('#fh-alerts [data-alert]')) { if (await x.evaluate(e => /INPUT|TEXTAREA/.test(e.tagName))) { await x.fill('sudah dimaklumkan'); await x.dispatchEvent('change'); } }
  await p.click('#fh-check'); await p.waitForTimeout(300);
  t = await txt(p, '#sheet');
  check('the host is asked: Contoh Tiga is marked sick on Paitan\'s chit', /Contoh Tiga · ditanda [^·]* di chit PTAN/.test(t) && /Betul dia bekerja di sini hari ini/.test(t) && await p.locator('#ck-go').count() === 1, t.slice(0, 500));
  await p.context().close();
  check('nothing was written by any of these pages', rowsAll() === n0 && !sent.some(x => /^FH_/.test(x)), rowsAll() + ' ' + sent.join());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
