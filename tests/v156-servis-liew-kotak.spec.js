// E-Book test (1.156) Servis kenderaan: Liew's and the Owner's one page of boxes (rooms/field/servis.js, kotak / machineL).
// YC Lee 30 Dec 2026, 10:31 am "yes" and 12:25 pm "yes". Phone only: the office script is the real one and is not changed.
// - One page, no tabs: four boxes that need action (to confirm, to prepare, breakdown, no driver), two quiet ones, all machines.
// - A box opens its estates, an estate its machines; 3 machines or fewer show at once. Worst first everywhere.
// - A red line only where two problems meet on one machine. All machines: search by plate with two filters together.
// - The machine page: each fact once; a broken machine gets Status, Sejarah, Servis; one with no driver Status, Servis;
//   any other the service at once. Past no-driver periods do not reach the phone, so there is no Pemandu button.
// - Confirm and send back work as before; the keeper's view is unchanged; with the switch off nothing shows.
// Made-up names, machines and numbers only (Rule 8). The clock is fixed at Wed 3 Feb 2027.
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
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t; } }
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
[['kp', 'Penjaga Contoh', 'Worker', ['KWNN']], ['kpm', 'Penjaga Dua', 'Worker', ['MELU']], ['liew', 'Pengesah Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const base = (est, d, at) => ({ id: 'R' + (++seq), date: d, company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: d + ' ' + (at || '08:00'), status: 'active' });
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM) => put('LIST_SVC', Object.assign(base(est, '2026-12-30'), { reg_no: reg, kind: kind, model: 'Contoh ' + reg, unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y',
  items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis udara', driver: 'Pemandu ' + reg }));
const stat = (est, reg, d, st, why) => put('FL_STATUS', Object.assign(base(est, d), { reg_no: reg, state: st, why: why || '', photos: 0, note: '' }));
// Kawananan: 5 machines
mach('KWNN', 'KT101', 'tractor', 'jam', 250, 2, '2026-10-01', 1000);     // due 1 Dec: 64 days late
mach('KWNN', 'KE102', 'excavator', 'jam', 500, 2, '2026-11-23', 3000);   // due 23 Jan: 11 days late, and broken down
mach('KWNN', 'KG103', 'genset', 'jam', 250, 2, '2026-12-20', 9000);      // its service waits for Liew
mach('KWNN', 'KT104', 'tractor', 'jam', 250, 3, '2027-01-20', 500);      // standby
mach('KWNN', 'KE105', 'excavator', 'jam', 500, 3, '2027-01-20', 700);    // standby: the spare at the same estate
// Paitan: 2
mach('PTAN', 'PL201', 'lorry', 'km', 10000, 6, '2026-11-20', 100000);    // 5,071 km over
mach('PTAN', 'PT202', 'tractor', 'jam', 250, 2, '2026-11-30', 2000);     // due 30 Jan: 4 days late, and no driver
// Meliau: 4
mach('MELU', 'MT301', 'tractor', 'jam', 250, 2, '2026-12-11', 4000);     // due 11 Feb: 8 days left
mach('MELU', 'MT302', 'tractor', 'jam', 250, 3, '2027-01-20', 800);      // broken down since yesterday, service fine
mach('MELU', 'MG303', 'genset', 'jam', 250, 2, '2026-12-22', 600);       // its service waits for Liew
mach('MELU', 'ME304', 'excavator', 'jam', 500, 3, '2027-01-20', 900);    // standby: a spare at another estate
// Sugut keys the machine day in the morning chit
mach('SSGT', 'SB401', 'backhoe', 'jam', 500, 3, '2027-01-20', 7800);
put('FL_METER', Object.assign(base('PTAN', '2027-02-01'), { reg_no: 'PL201', meter: 115071 }));
stat('KWNN', 'KE102', '2026-09-01', 'B', 'Enjin'); stat('KWNN', 'KE102', '2026-09-03', 'W');
stat('KWNN', 'KE102', '2026-12-01', 'B', 'Hidraulik'); stat('KWNN', 'KE102', '2026-12-05', 'W');
stat('KWNN', 'KE102', '2027-01-13', 'B', 'Hidraulik');
stat('PTAN', 'PT202', '2027-01-29', 'N');
stat('MELU', 'MT302', '2027-02-02', 'B', 'Tayar');
stat('KWNN', 'KT104', '2027-01-05', 'S'); stat('KWNN', 'KE105', '2027-01-06', 'S'); stat('MELU', 'ME304', '2027-01-07', 'S');
put('LIST_MACHINES', { id: 'LM1', date: '2026-11-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: 'SB401', kind: 'Backhoe', model: 'Contoh', year: '2021', home_estate: 'SSGT', owner_co: 'SPLT', on_chit: 'Y' });
['2027-02-02', '2027-02-03'].forEach((d, i) => put('FH_MACHDAY', { id: 'MD' + i, date: d, company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: d + ' 06:30', status: 'active', chit: 'C' + i, reg_no: 'SB401', kind: 'backhoe', state: 'W', worker_id: 'WA', why: '' }));
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const sv = (who, est, o) => post(Object.assign({ action: 'servis', estate: est || 'KWNN' }, key(who), o));
let S = 0;
const save = (who, tab, f, est) => post(Object.assign({ action: 'saveBatch', items: [{ tab, row: Object.assign({ id: 'FL' + (++S), date: '2027-02-03', company: 'PJSB', estate: est || 'KWNN', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '' }, f) }] }, key(who)));
const ok1 = r => !!(r.ok && r.results && r.results[0].ok);
const un = (r, reg) => (r.units || []).find(u => u.reg === reg);
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
const name = (which, who) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which, code: U[who].code, on: true });
check('setup: two keepers and the confirmer are named; Jentera is on at Sugut', name('svcKeeper', 'kp').ok && name('svcKeeper', 'kpm').ok && name('svcLiew', 'liew').ok && post({ key: OWN, phone: 'P01', action: 'adminSwitch', which: 'jentera', estate: 'SSGT', on: true }).ok);
const SVC = (reg, o) => Object.assign({ reg_no: reg, type: 'minor', meter: 9100, meter_bad: '', items: 'Minyak enjin|Penapis minyak', done_by: 'sendiri', photos: 2, note: '' }, o);
check('setup: two services are keyed and wait for Liew', ok1(save('kp', 'FL_SVC', SVC('KG103', { date: '2027-02-01' }))) && ok1(save('kpm', 'FL_SVC', SVC('MG303', { meter: 700, date: '2027-02-02' }), 'MELU')));
let r = sv('liew', 'KWNN', { all: 1 });
check('office (unchanged): 12 machines of four estates reach Liew, with the breakdown runs of the past',
  r.ok && r.units.length === 12 && un(r, 'KE102').bd.length === 3 && un(r, 'KE102').st.days === 22 && un(r, 'KT101').days === -64 && un(r, 'PL201').left === -5071 && un(r, 'MT301').days === 8 && un(r, 'PT202').st.st === 'N' && un(r, 'SB401').src === 'chit',
  JSON.stringify({ n: (r.units || []).length, ke: un(r, 'KE102') && un(r, 'KE102').st, kt: un(r, 'KT101') && un(r, 'KT101').days, pl: un(r, 'PL201') && un(r, 'PL201').left }));
check('office (unchanged): past no-driver periods are not sent, so the page has no Pemandu button', un(r, 'PT202').nd === undefined && un(r, 'PT202').bd.length === 0);

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], sent = [];
  const ALL = ['KWNN', 'PTAN', 'MELU', 'SSGT'];
  async function open(who, est, live) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const q = JSON.parse(bd); if (q.items) q.items.forEach(i => sent.push(i.tab)); const out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (live && out.sw) out.sw.live = Object.assign({}, out.sw.live, { 'baru:servis': ALL }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); };
  const go = async p => { await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForSelector('#room .sv'); await settle(p); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const tap = async (p, s) => { await p.click(s); await p.waitForTimeout(120); };
  const back = async p => tap(p, '#sv-back');
  const regs = async p => p.locator('#room [data-o]').evaluateAll(l => l.map(x => x.dataset.o.split('|')[1]));
  const n = async (p, k) => p.innerText('[data-k="' + k + '"] b');
  const times = (t, w) => t.split(w).length - 1;
  const small = async p => p.locator('#room button').evaluateAll(l => l.filter(x => x.offsetParent && x.getBoundingClientRect().height < 44).map(x => x.textContent.slice(0, 20)));

  let p = await open('liew', 'KWNN', false);
  check('switch off: Liew has no Fleet tile, and the address opens nothing', await p.locator('[data-room="fleet"]').count() === 0 && await (async () => { await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForTimeout(300); return await p.locator('#room .sv').count() === 0; })());
  await p.context().close();

  p = await open('liew', 'KWNN', true); await go(p);
  let t = await txt(p);
  check('one page, no tabs: the heading, four boxes, two quiet buttons, all machines', /Perlu tindakan/.test(t) && /Berjalan baik/.test(t) && await p.locator('.sv-kot:not(.sv-q) [data-k]:not(.sv-ns)').count() === 4 && await p.locator('.sv-kot.sv-q [data-k]').count() === 2 && await p.locator('#sv-tabs').count() === 0 && /SEMUA 12 JENTERA|Semua 12 jentera/.test(t), t);
  check('the four counts: 2 to confirm, 5 to prepare, 2 broken down, 1 with no driver', await n(p, 'wait') === '2' && await n(p, 'prep') === '5' && await n(p, 'bd') === '2' && await n(p, 'nd') === '1', t);
  check('the two quiet counts: 1 working (keyed in the chit), 3 on standby', await n(p, 'work') === '1' && await n(p, 'stby') === '3');
  check('a machine nobody keyed a status for is "Tiada status", never working: 5 of them; the counts add up to all 12', await n(p, 'none') === '5' && /Tiada status/.test(await p.innerText('.sv-ns')) && ['bd', 'nd', 'work', 'stby', 'none'].length === 5 && (await Promise.all(['bd', 'nd', 'work', 'stby', 'none'].map(k => n(p, k)))).reduce((x, y) => x + Number(y), 0) === 12, await txt(p));
  check('each box names its worst: 64 days late, day 22, day 6', /64 hari lewat/.test(await p.innerText('[data-k="prep"]')) && /hari 22/.test(await p.innerText('[data-k="bd"]')) && /hari 6/.test(await p.innerText('[data-k="nd"]')));
  check('every button is at least 44 px high, and the page is not wider than the phone', (await small(p)).length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= 390), (await small(p)).join());
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v156-kotak.png', fullPage: true });

  // To prepare: 5 machines, so the estates come first
  await tap(p, '[data-k="prep"]');
  let es = await p.locator('#room [data-e]').evaluateAll(l => l.map(x => x.dataset.e + ':' + x.innerText.replace(/\s+/g, ' ')));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v156-estet.png', fullPage: true });
  check('a box of more than 3 shows the estates, the worst estate first, each with its count and its worst mark', es.length === 3 && await p.locator('#room [data-o]').count() === 0 && /^KWNN:Kawananan 2 jentera 64 hari lewat/.test(es[0]) && /^PTAN:Paitan 2 jentera 4 hari lewat/.test(es[1]) && /^MELU:Meliau 1 jentera 8 hari lagi/.test(es[2]), es.join(' | '));
  await tap(p, '[data-e="KWNN"]');
  check('an estate shows its machines, most days late first', (await regs(p)).join() === 'KT101,KE102' && /64 hari lewat/.test(await p.innerText('[data-o="KWNN|KT101"] .sv-p')) && /11 hari lewat/.test(await p.innerText('[data-o="KWNN|KE102"] .sv-p')), (await regs(p)).join());
  t = await p.innerText('[data-o="KWNN|KE102"]');
  check('a To prepare row: plate, estate and kind, kecil or BESAR, and the red line only on the machine that is also broken down', /KE102/.test(t) && /Kawananan · Excavator · servis kecil/.test(t.replace(/\s+/g, ' ')) && /Juga rosak/.test(t) && !/Juga/.test(await p.innerText('[data-o="KWNN|KT101"]')), t);
  await back(p);
  check('the back arrow goes up one layer: the estates again', await p.locator('#room [data-e]').count() === 3);
  await tap(p, '[data-e="PTAN"]');
  check('late by days stands before over the meter; the one with no driver says so', (await regs(p)).join() === 'PT202,PL201' && /Juga tiada pemandu/.test(await p.innerText('[data-o="PTAN|PT202"]')) && /5,071 km lebih/.test(await p.innerText('[data-o="PTAN|PL201"] .sv-p')), await txt(p));
  await back(p); await back(p);
  check('back again: the page of boxes', await p.locator('[data-k]').count() === 8);

  // Breakdown: 2 machines, so they show at once
  await tap(p, '[data-k="bd"]');
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v156-rosak.png', fullPage: true });
  check('a box of 3 or fewer shows the machines at once, each with its estate, longest first', await p.locator('#room [data-e]').count() === 0 && (await regs(p)).join() === 'KE102,MT302' && /Kawananan/.test(await p.innerText('[data-o="KWNN|KE102"]')) && /Meliau/.test(await p.innerText('[data-o="MELU|MT302"]')));
  check('breakdown day: red over 3 days, amber otherwise, with what is broken', /Hari 22/.test(await p.innerText('[data-o="KWNN|KE102"] .sv-p.bad')) && /Hari 2/.test(await p.innerText('[data-o="MELU|MT302"] .sv-p')) && await p.locator('[data-o="MELU|MT302"] .sv-p.bad').count() === 0 && /Hidraulik/.test(await p.innerText('[data-o="KWNN|KE102"]')) && /Tayar/.test(await p.innerText('[data-o="MELU|MT302"]')));
  check('the red line on a Breakdown row only where the service is late too', /Servis juga lewat/.test(await p.innerText('[data-o="KWNN|KE102"]')) && !/juga/i.test(await p.innerText('[data-o="MELU|MT302"]')));

  // the machine page of a broken machine
  await tap(p, '[data-o="KWNN|KE102"]');
  t = await txt(p);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v156-jentera.png', fullPage: true });
  check('broken machine: the top bar has plate, estate and kind; the buttons are Status, Sejarah, Servis (no Pemandu)', /KE102/.test(await p.innerText('#room .room-top')) && /Kawananan · Excavator/.test(await txt(p, '#room .room-top')) && (await p.locator('#sv-mg button').allInnerTexts()).join() === 'Status,Sejarah,Servis', (await p.locator('#sv-mg button').allInnerTexts()).join());
  check('the card: model, driver, the status and the one red line', /Contoh KE102/.test(await p.innerText('.sv-card')) && /Pemandu KE102/.test(await p.innerText('.sv-card')) && /Rosak/.test(await p.innerText('.sv-card .sv-p')) && /Servis juga lewat/.test(await p.innerText('.sv-card')));
  check('Status: what is broken, since when, and the spare of the same kind, same estate first', /Hidraulik/.test(t) && /13\/1\/27/.test(t) && /hari 22/.test(t) && /Jentera ganti/.test(t) && (await p.locator('.sv-sp b').allInnerTexts()).join() === 'KE105,ME304' && !/KT104/.test(t), t);
  const once = tt => ['Contoh KE102', 'Pemandu KE102', 'Hidraulik', '13/1/27', 'Minyak enjin', 'Penapis minyak', 'Servis juga lewat', '11 hari lewat'].filter(w => times(tt, w) > 1);
  check('Status: nothing shown twice', once(t).length === 0, once(t).join());
  check('the machine page: every button at least 44 px', (await small(p)).length === 0, (await small(p)).join());
  await tap(p, '[data-g="hi"]'); t = await txt(p);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v156-sejarah.png', fullPage: true });
  check('Sejarah: 2 breakdowns and 26 days down in 90 days, the repeat fault in red', /2 rosak dalam 90 hari/.test(t) && /26 hari rosak dalam 90 hari/.test(t) && /Rosak berulang · Hidraulik/.test(await p.innerText('p.sv-red')), t);
  check('Sejarah: the past breakdowns newest first, with their days; today\'s is not listed again', /1\/12\/26 · Hidraulik[\s\S]*4 hari[\s\S]*1\/9\/26 · Enjin[\s\S]*2 hari/.test(t) && !/13\/1\/27/.test(t), t);
  await tap(p, '[data-g="sv"]'); t = await txt(p);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v156-servis.png', fullPage: true });
  check('Servis: the next service, its due mark and its materials', /Servis seterusnya · Kecil/.test(t) && /11 hari lewat/.test(t) && /Minyak enjin/.test(t) && /Gris/.test(t), t);
  check('Servis: nothing shown twice', once(t).length === 0, once(t).join());
  await tap(p, '[data-jd]');
  check('the schedule and service history is still reachable, and back returns to the machine', await p.locator('.sv-cal').count() === 1 && (await back(p), await p.locator('#sv-mg').count()) === 1);
  await back(p);
  check('back from the machine: the Breakdown list again', (await regs(p)).join() === 'KE102,MT302');
  await tap(p, '[data-o="MELU|MT302"]');
  check('a spare from another estate when the estate has none; "Tiada" in Sejarah when it never broke down before', (await p.locator('.sv-sp b').allInnerTexts()).join() === 'KT104' && (await tap(p, '[data-g="hi"]'), /1 rosak dalam 90 hari/.test(await txt(p))) && /Tiada/.test(await txt(p)), await txt(p));
  await back(p); await back(p);

  // No driver
  await tap(p, '[data-k="nd"]');
  check('No driver: "Hari 6", and the red line because its service is late', (await regs(p)).join() === 'PT202' && /Hari 6/.test(await p.innerText('[data-o="PTAN|PT202"] .sv-p')) && /Servis juga lewat/.test(await p.innerText('[data-o="PTAN|PT202"]')));
  await tap(p, '[data-o="PTAN|PT202"]'); t = await txt(p);
  check('no-driver machine: Status and Servis only (Pemandu is left out: its past periods are not on the phone); since when', (await p.locator('#sv-mg button').allInnerTexts()).join() === 'Status,Servis' && /29\/1\/27/.test(t) && /hari 6/.test(t) && !/Jentera ganti/.test(t), t);
  await tap(p, '[data-g="sv"]');
  check('its Servis button: 4 days late', /4 hari lewat/.test(await txt(p)));
  await back(p); await back(p);

  // Working and Standby
  await tap(p, '[data-k="work"]');
  check('Working: only the one the chit says is working', (await regs(p)).join() === 'SB401' && /Kerja/.test(await (async () => { await tap(p, '[data-o="SSGT|SB401"]'); const x = await p.innerText('.sv-card .sv-p'); await back(p); return x; })()), await txt(p));
  await back(p);
  await tap(p, '[data-k="none"]');
  check('Tiada status: 5 machines, so estates first; the estate with the service due soonest leads', await p.locator('#room [data-e]').count() === 3 && (await p.locator('#room [data-e]').first().getAttribute('data-e')) === 'KWNN', await txt(p));
  await tap(p, '[data-e="KWNN"]'); await tap(p, '[data-o="KWNN|KT101"]'); t = await txt(p);
  check('a machine with no status: no buttons, the service at once, and its mark says so', await p.locator('#sv-mg').count() === 0 && /Servis seterusnya/.test(t) && /64 hari lewat/.test(t) && /Tiada status/.test(await p.innerText('.sv-card .sv-p')) && !/juga/i.test(t), t);
  await back(p); await back(p); await back(p);
  await tap(p, '[data-k="stby"]');
  check('Standby: 3 machines at once', (await regs(p)).length === 3 && await p.locator('#room [data-e]').count() === 0);
  await back(p);

  // All machines
  await tap(p, '[data-k="all"]');
  check('All machines: 12 rows, "12 daripada 12 jentera", the chips of the estates and kinds that have machines', (await regs(p)).length === 12 && /12 daripada 12 jentera/.test(await p.innerText('#sv-cnt')) && await p.locator('[data-fe]').count() === 5 && await p.locator('[data-fk]').count() === 6, await txt(p));
  t = await p.innerText('[data-o="KWNN|KE102"]');
  check('an All machines row: plate, estate, kind, model and the status', /KE102/.test(t) && /Kawananan · Excavator · Contoh KE102/.test(t.replace(/\s+/g, ' ')) && /Rosak/.test(t), t);
  await p.locator('#sv-q').pressSequentially('t3'); await p.waitForTimeout(100);
  check('the search filters by plate as he types, and the box keeps what he typed', (await regs(p)).join() === 'MT301,MT302' && /2 daripada 12 jentera/.test(await p.innerText('#sv-cnt')) && await p.inputValue('#sv-q') === 't3' && await p.evaluate(() => document.activeElement.id === 'sv-q'), (await regs(p)).join());
  await p.fill('#sv-q', '30'); await p.waitForTimeout(100);
  check('search "30": the four machines of Meliau', (await regs(p)).join() === 'ME304,MG303,MT301,MT302');
  await tap(p, '[data-fk="tractor"]');
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v156-semua.png', fullPage: true });
  check('search and the kind filter together', (await regs(p)).join() === 'MT301,MT302' && await p.inputValue('#sv-q') === '30' && /2 daripada 12/.test(await p.innerText('#sv-cnt')));
  await tap(p, '[data-fe="PTAN"]');
  check('search and both filters together: none left says "Tiada"', (await regs(p)).length === 0 && /0 daripada 12 jentera/.test(await p.innerText('#sv-cnt')) && /Tiada/.test(await p.innerText('#sv-all')));
  await p.fill('#sv-q', ''); await p.waitForTimeout(100);
  check('search cleared: Paitan\'s tractor', (await regs(p)).join() === 'PT202');
  await tap(p, '[data-fk=""]'); await tap(p, '[data-fe=""]');
  check('both filters back to Semua: 12 again', (await regs(p)).length === 12);
  check('All machines: every button at least 44 px, not wider than the phone', (await small(p)).length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= 390), (await small(p)).join());
  await back(p);

  // confirm and send back, as before
  await tap(p, '[data-k="wait"]');
  check('To confirm: the oldest first', (await regs(p)).join() === 'KG103,MG303');
  await tap(p, '[data-o="KWNN|KG103"]'); t = await txt(p);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v156-sahkan.png', fullPage: true });
  check('Liew opens the service: meter, who keyed, what was not changed; DISAHKAN and PULANGKAN', /9,100 jam/.test(t) && /Penjaga Contoh/.test(t) && /tidak ditukar/.test(t) && await p.locator('[data-c]').count() === 1 && await p.locator('[data-r]').count() === 1 && await p.locator('#sv-mg').count() === 0, t);
  await p.click('[data-c]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('DISAHKAN reaches the office with his name', (() => { const u = un(sv('kp'), 'KG103'); return u.svc[0].chk && u.svc[0].chk.r === 'ok' && u.svc[0].chk.by === 'Pengesah Contoh' && u.stage === 'none'; })());
  check('he is back on the list, told it is confirmed, and one is left', /Disahkan · KG103/.test(await txt(p)) && (await regs(p)).join() === 'MG303', await txt(p));
  await tap(p, '[data-o="MELU|MG303"]'); await tap(p, '[data-r]'); await p.click('[data-r2]');
  check('PULANGKAN asks for the reason', /sebab/.test(await p.innerText('#sv-err')));
  await p.fill('#sv-bn', 'Gambar tidak jelas'); await p.click('[data-r2]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('PULANGKAN reaches the office with the note', (() => { const u = un(sv('kpm', 'MELU'), 'MG303'); return u.back && u.back.note === 'Gambar tidak jelas' && u.back.by === 'Pengesah Contoh'; })());
  check('an empty box says "Tiada"', (await regs(p)).length === 0 && /Tiada/.test(await txt(p)), await txt(p));
  await back(p);
  check('the count of To confirm is 0, and the machine sent back is now To prepare', await n(p, 'wait') === '0' && /Tiada/.test(await p.innerText('[data-k="wait"]')) && await n(p, 'prep') === '5');
  await p.context().close();

  // the keeper's view is unchanged
  p = await open('kp', 'KWNN', true); await go(p); t = await txt(p);
  check('the keeper\'s view is unchanged: three tabs, his own estate, no boxes', await p.locator('#sv-tabs button').count() === 3 && await p.locator('[data-k]').count() === 0 && /Hari ini · untuk anda/.test(t) && /Perlu dibuat/.test(t) && !/PT202/.test(t), t.slice(0, 300));
  await tap(p, '[data-o="KWNN|KT101"]');
  check('the keeper\'s machine page is unchanged: Kunci servis and Jadual & sejarah', (await p.locator('#sv-sub button').count()) === 2 && await p.locator('#sv-m').count() === 1 && await p.locator('#sv-mg, .sv-card').count() === 0);
  await tap(p, '#sv-sub [data-sub="1"]'); t = await txt(p);
  check('the keeper\'s Jadual & sejarah still has the materials and the history', /Bahan untuk servis seterusnya/.test(t) && /Servis dan rosak/.test(t));
  await p.context().close();

  // the Owner
  p = await open('own', 'KWNN', true); await go(p);
  check('the Owner starts on the keeper\'s page and has the switch to Liew\'s', await p.locator('#sv-who button').count() === 4 && await p.locator('#sv-tabs').count() === 1 && await p.locator('[data-k]').count() === 0);
  await p.click('#sv-who [data-w="1"]'); await settle(p);
  check('the Owner on Liew\'s side: the same page of boxes for all his estates', await p.locator('[data-k]').count() === 8 && await n(p, 'bd') === '2' && await n(p, 'wait') === '0' && await p.locator('#sv-tabs').count() === 0, await txt(p));
  await p.evaluate(() => { EA.setLang('en'); }); await p.reload(); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(1500); await p.waitForTimeout(400); await go(p); await p.click('#sv-who [data-w="1"]'); await settle(p);
  t = await txt(p);
  check('English: Needs action, To confirm, To prepare, Breakdown, No driver, Running fine, All 12 machines', /Needs action/.test(t) && /To confirm/.test(t) && /To prepare/.test(t) && /Breakdown/.test(t) && /No driver/.test(t) && /Running fine/.test(t) && /All 12 machines/i.test(t) && /64 days late/.test(t), t);
  await p.context().close();

  check('only the Fleet tabs were ever sent from these screens', sent.length > 0 && sent.every(x => /^FL_/.test(x) || x === 'APP_ERROR'), [...new Set(sent)].join());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
