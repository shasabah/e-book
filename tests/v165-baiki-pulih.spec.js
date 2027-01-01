// E-Book test: Peringkat baik pulih (rooms/field/baiki.js, servis.js; FL_REPAIR in the office). Brief_Peringkat_Baik_Pulih v1.0,
// signed by YC Lee 31 Dec 2026 11:21 am ("sign"). The phone talks to the real office script here.
// - The estate keys Rosak (what, photo) and Kerja semula only; Liew keys every step between, one question on a screen.
// - A step that cannot follow the one before is refused; a wrong tap is taken back with a new row; nothing is deleted.
// - "Ready when?" may be skipped; past its date the machine is first on Liew's page. The longest stage is marked.
// - Liew's Hari ini is his own page; nobody else sees it. Switch off: every screen as before.
// - The chit's photo of a broken machine reaches the office after the chit, and Liew sees it.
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
[['kp', 'Penjaga Contoh', 'Worker', ['KWNN']], ['stf', 'Staf Contoh', 'Staff', ['SSGT']], ['stf2', 'Staf Dua', 'Staff', ['SSGT']], ['hq', 'Pejabat Contoh', 'HQ', ['SDK', 'KWNN', 'SSGT', 'PTAN', 'MELU']], ['liew', 'Pengesah Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']]]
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

mach('KWNN', 'KT101', 'tractor', 'jam', 250, 2, '2027-01-20', 1000);
mach('KWNN', 'KE102', 'excavator', 'jam', 500, 3, '2027-01-20', 3000);
mach('KWNN', 'KL103', 'lorry', 'km', 10000, 6, '2027-01-20', 9000);
mach('PTAN', 'PT202', 'tractor', 'jam', 250, 2, '2027-01-20', 2000);
mach('SSGT', 'SB401', 'backhoe', 'jam', 500, 3, '2027-01-20', 7800);
mach('SSGT', 'SB402', 'backhoe', 'jam', 500, 3, '2027-01-20', 7800);
stat('KWNN', 'KE102', '2027-01-13', 'B', 'Hidraulik'); stat('KWNN', 'KL103', '2027-02-03', 'W'); stat('PTAN', 'PT202', '2027-01-29', 'B', 'Enjin');
const KE = L.getSheetByName('FL_STATUS').rows[1][0];
['SB401', 'SB402'].forEach(g => put('LIST_MACHINES', { id: 'LM' + g, date: '2026-11-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: g, kind: 'Backhoe', model: 'Contoh', year: '2021', home_estate: 'SSGT', owner_co: 'SPLT', on_chit: 'Y' }));
const md = (id, d, by, o) => put('FH_MACHDAY', Object.assign({ id, date: d, company: 'SPLT', estate: 'SSGT', keyed_by: by, keyed_at: d + ' 06:30', status: 'active', chit: 'C' + d, reg_no: 'SB401', kind: 'backhoe', state: 'B', worker_id: '', why: 'Tayar' }, o));
md('MD1', '2027-02-01', U.stf.code); md('MD2', '2027-02-02', U.stf.code); md('MD3', '2027-02-02', U.stf.code, { reg_no: 'SB402', state: 'W', worker_id: 'WA', why: '' });
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const sv = (who, est, o) => post(Object.assign({ action: 'servis', estate: est || 'KWNN' }, key(who), o));
let S = 0;
const row = (who, f, est) => Object.assign({ id: 'FL' + (++S), date: '2027-02-03', company: 'PJSB', estate: est || 'KWNN', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '' }, f);
const batch = (who, items, o) => post(Object.assign({ action: 'saveBatch', items }, key(who), o));
const rp = (who, f, est, o) => { const r = batch(who, [{ tab: 'FL_REPAIR', row: row(who, Object.assign({ bd: KE, reg_no: 'KE102', step: '', note: '', ready: '', undo_of: '' }, f), est) }], o); return r.results ? (r.results[0].ok ? 'ok' : r.results[0].error) : r.error; };
const un = (r, reg) => (r.units || []).find(u => u.reg === reg);
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
const name = (which, who) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which, code: U[who].code, on: true });
name('svcKeeper', 'kp'); name('svcLiew', 'liew'); post({ key: OWN, phone: 'P01', action: 'adminSwitch', which: 'jentera', estate: 'SSGT', on: true });

// ---------- the office ----------
let r = sv('liew', 'KWNN', { all: 1 });
check('office: a broken machine starts with no step; the answer says steps are known', r.rp === 1 && un(r, 'KE102').bd[0].rp.length === 0 && un(r, 'KE102').bd[0].key === KE, JSON.stringify(un(r, 'KE102').bd));
check('office: the estate, its keeper and another HQ login may not key a step', rp('kp', { step: 'trb' }) === 'not_allowed' && rp('hq', { step: 'trb' }) === 'not_allowed' && rp('stf', { step: 'trb', reg_no: 'SB401', bd: '2027-02-01' }, 'SSGT') === 'not_allowed' && rowsOf('FL_REPAIR') === 0);
check('office: Liew may not key Rosak or Kerja semula', (() => { const x = batch('liew', [{ tab: 'FL_STATUS', row: row('liew', { reg_no: 'KE102', state: 'W', why: '', photos: 0, note: '' }) }]); return !x.results[0].ok; })());
check('office: a step that cannot follow is refused (buying before the problem is found)', rp('liew', { step: 'buy' }) === 'rp_moved');
check('office: problem found needs words', rp('liew', { step: 'fnd' }) === 'need_fault');
check('office: a machine that works, or a breakdown that is not this one, is refused', rp('liew', { step: 'trb', reg_no: 'KL103', bd: 'x' }) === 'rp_fixed' && rp('liew', { step: 'trb', bd: 'x' }) === 'rp_moved');
r = batch('liew', [{ tab: 'FL_REPAIR', row: row('liew', { bd: KE, reg_no: 'KE102', step: 'trb', note: '', ready: '', undo_of: '' }) }, { tab: 'FL_REPAIR', row: row('liew', { bd: KE, reg_no: 'KE102', step: 'fnd', note: 'Pam contoh', ready: '', undo_of: '' }) }]);
check('office: two steps keyed with no signal arrive together and both stand', r.results.every(x => x.ok), JSON.stringify(r.results));
check('office: a ready date in the past, or on a step that has none, is refused', rp('liew', { step: 'buy', ready: '2027-02-02' }) === 'bad_ready' && rp('liew', { step: 'sam', ready: '2027-02-09' }) === 'bad_ready');
check('office: only the last step can be taken back; taken back it no longer stands, and its row stays', rp('liew', { step: 'trb', undo_of: 'FL-none' }) === 'rp_moved' && (() => { const l = un(sv('liew'), 'KE102').bd[0].rp; return rp('liew', { step: 'fnd', undo_of: l[1].id }) === 'ok'; })() && un(sv('liew'), 'KE102').bd[0].rp.map(x => x.k).join() === 'trb' && rowsOf('FL_REPAIR') === 3);
// the chit's own breakdown
check('office: a machine the chit calls broken takes steps too, though its status is keyed only in the chit', rp('liew', { step: 'fnd', note: 'Tayar pecah', reg_no: 'SB401', bd: '2027-02-01' }, 'SSGT') === 'ok' && rp('liew', { step: 'con', reg_no: 'SB401', bd: '2027-02-01' }, 'SSGT') === 'ok' && un(sv('liew', 'SSGT'), 'SB401').bd[0].rp.length === 2);
const JPG = Buffer.concat([Buffer.from([255, 216, 255, 224]), Buffer.alloc(400, 7)]).toString('base64');
const foto = (who, ref, o) => post(Object.assign({ action: 'foto', estate: 'SSGT', ref, n: 1, kind: 'rosak', data: JPG }, key(who), o));
check('office: the one who keyed the chit sends its photo; another login may not; a working machine takes none', foto('stf2', 'MD1').error === 'not_allowed' && foto('stf', 'MD3').error === 'foto_wait' && foto('stf', 'MD1').ok === true, JSON.stringify(foto('stf', 'MD1')));
r = sv('liew', 'SSGT');
check('office: Liew sees the chit\'s photo on that breakdown', un(r, 'SB401').bd[0].id === 'MD1' && post(Object.assign({ action: 'fotoGet', estate: 'SSGT', ref: 'MD1' }, key('liew'))).fotos.length === 1);
// Latihan
const LAT = { latihan: 1 }, live0 = rowsOf('FL_REPAIR');
r = sv('liew', 'KWNN', LAT);
check('Latihan: three made-up machines stand broken at three stages, one past its date', ['LR9009', 'BH8020', 'GS8050'].map(g => un(r, g).st.st + un(r, g).bd[0].rp.length).join() === 'B3,B3,B0' && un(r, 'LR9009').bd[0].rp[2].r === '2027-02-02', JSON.stringify(r.units.map(u => u.reg + u.st.st)));
check('Latihan: the same on an estate whose chit has Jentera on, and a step keyed there never touches the real book', un(sv('liew', 'SSGT', LAT), 'GS8050').src === '' && rp('liew', { step: 'trb', reg_no: 'GS8050', bd: 'DEMO-B-GS8050' }, 'SSGT', LAT) === 'ok' && rowsOf('FL_REPAIR') === live0);

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  const ALL = ['KWNN', 'PTAN', 'MELU', 'SSGT'];
  async function open(who, est, keys) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (out.sw) { out.sw.live = Object.assign({}, out.sw.live, { 'field-harvest': ALL }); keys.forEach(k => { out.sw.live['baru:' + k] = ALL; }); } await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    return p;
  }
  const settle = async p => { for (let i = 0; i < 4; i++) { await p.clock.runFor(1500); await p.waitForTimeout(150); } };
  const go = async p => { await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForSelector('#room .sv'); await settle(p); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const tap = async (p, s) => { await p.click(s); await p.waitForTimeout(120); };
  const n = async (p, k, w) => p.innerText((w || '#room') + ' [data-k="' + k + '"] b');
  const small = async (p, w) => p.locator((w || '#room') + ' button').evaluateAll(l => l.filter(x => x.offsetParent && x.getBoundingClientRect().height < 44).map(x => x.textContent.slice(0, 20)));
  const shot = async (p, f) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/baiki-' + f + '.png', fullPage: true }); };

  // switch off: as 1.156
  let p = await open('liew', 'KWNN', ['servis']); await settle(p);
  check('switch off: Liew\'s Hari ini and his boxes are as before', await p.isHidden('#liew-home') && !(await p.evaluate(() => document.body.classList.contains('liew-on'))) && await (async () => { await go(p); return await p.locator('#room [data-k="bd"]').count() === 1 && await p.locator('#room [data-k="late"]').count() === 0; })());
  await tap(p, '[data-k="bd"]'); await tap(p, '[data-o="KWNN|KE102"]');
  check('switch off: the machine page asks nothing', await p.locator('.sv-ans').count() === 0 && /Status/.test(await txt(p, '#sv-mg')));
  await p.context().close();

  // Liew's Hari ini
  p = await open('liew', 'KWNN', ['servis', 'baiki']); await settle(p);
  let t = await txt(p, '#liew-home');
  await shot(p, 'hari-ini');
  check('Liew\'s Hari ini: five boxes of his own work, nothing else', await p.isVisible('#liew-home') && await p.locator('#liew-home .sv-my [data-k]:not(.sv-ns)').count() === 5 && !(await p.isVisible('#work-screens')) && !(await p.isVisible('#todo')) && !(await p.isVisible('#papan')) && !(await p.isVisible('#tiles')) && !/TIKET|TICKET/.test(await txt(p, '#home-main')), t);
  check('the counts: nothing late, no part, 3 vehicles', await n(p, 'late', '#liew-home') === '0' && await n(p, 'part', '#liew-home') === '0' && await n(p, 'veh', '#liew-home') === '3', t);
  check('Hari ini: buttons at least 44 px, no wider than the phone', (await small(p, '#liew-home')).length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= 390));
  await tap(p, '#liew-home [data-k="veh"]'); await p.waitForSelector('#room .sv');
  check('a box opens its list at once, longest broken first, with the stage of each', (await p.locator('#room [data-o]').evaluateAll(l => l.map(x => x.dataset.o.split('|')[1]))).join() === 'KE102,PT202,SB401' && /5\. Sedang dibaiki · Kontraktor baiki/.test(await txt(p, '[data-o="SSGT|SB401"]')) && /2\. Sedang diperiksa/.test(await txt(p, '[data-o="KWNN|KE102"]')), await txt(p));
  await tap(p, '#sv-back'); await p.waitForTimeout(200);
  check('BACK from the list comes home to Hari ini', await p.isVisible('#liew-home') && await p.isHidden('#room'));

  // the questions, one on a screen
  await tap(p, '#liew-home [data-k="veh"]'); await tap(p, '[data-o="KWNN|KE102"]');
  await shot(p, 'soalan');
  const q = async () => (await p.innerText('.sv-q1')).split('\n')[0].trim();
  check('one question on the screen with big answers', await q() === 'Punca dijumpai?' && await p.locator('.sv-ans').count() === 3 && await p.locator('.sv-q1').count() === 1 && (await small(p)).length === 0, await txt(p));
  await tap(p, '[data-rk="fnd"]');
  check('Problem found asks for the words; empty is stopped', /Apa yang rosak/.test(await txt(p, '.sv-q1')) && await (async () => { await tap(p, '[data-rn]'); return /Tulis apa yang rosak/.test(await p.innerText('#sv-err')); })());
  await p.fill('#rp-n', 'Pam hidraulik bocor'); await settle(p);
  check('the words stay when the office answers in the middle', await p.inputValue('#rp-n') === 'Pam hidraulik bocor');
  await tap(p, '[data-rn]'); await settle(p);
  check('saved, and the next question is there: is a part needed?', await q() === 'Perlu alat ganti?' && /Pam hidraulik bocor/.test(await txt(p)), await txt(p));
  await tap(p, '[data-rk="buy"]');
  check('SDK buying asks "Ready when?", and can be skipped', await q() === 'Bila siap?' && await p.locator('.sv-ans').count() === 6 && /Tiada tarikh/.test(await txt(p)), await txt(p));
  await shot(p, 'bila');
  await tap(p, '[data-rb]'); check('back to the last question changes nothing', await q() === 'Perlu alat ganti?');
  await tap(p, '[data-rk="buy"]'); await tap(p, '[data-rd="2027-02-04"]'); await settle(p);
  check('the step reached the office with its date', (() => { const x = un(sv('liew'), 'KE102').bd[0].rp; return x.map(y => y.k).join() === 'trb,fnd,buy' && x[2].r === '2027-02-04'; })(), JSON.stringify(un(sv('liew'), 'KE102').bd[0].rp));
  await tap(p, '[data-rk="way"]'); await settle(p);
  check('part on the way: its promised date still stands', await q() === 'Alat sudah sampai di estet. Siapa baiki?' && un(sv('liew'), 'KE102').bd[0].rp.length === 4);
  await tap(p, '[data-ru]'); await settle(p);
  check('a wrong tap is taken back with a new row', await q() === 'SDK sudah dapat alat ganti?' && un(sv('liew'), 'KE102').bd[0].rp.length === 3);
  // two days later the date is past
  NOW0.t += 3 * 864e5; await p.clock.runFor(3 * 864e5); await p.evaluate(() => { location.hash = ''; }); await settle(p); await p.evaluate(() => { location.hash = 'fleet'; }); await settle(p); await p.evaluate(() => { location.hash = ''; }); await settle(p);
  t = await txt(p, '#liew-home');
  check('past the promised date: first on his page, and counted on the tab', await n(p, 'late', '#liew-home') === '1' && /KE102 · 2 hari lewat/.test(t) && await n(p, 'part', '#liew-home') === '1' && await p.innerText('#home-bar .tab-n') === '1', t);
  await tap(p, '#liew-home [data-k="late"]'); await tap(p, '[data-o="KWNN|KE102"]');
  check('the machine says so, and the longest stage is marked', /2 hari lewat/.test(await p.innerText('#rp-ready')) && await p.locator('.sv-log .sv-p.bad').count() === 1 && /Dilaporkan rosak/.test(await p.locator('.sv-log .sv-row', { has: p.locator('.sv-p.bad') }).innerText()), await txt(p));
  await shot(p, 'lewat');
  await tap(p, '.btn[data-rk="buy"]'); await tap(p, '[data-rod]'); await p.fill('#rp-d', '2027-02-10'); await tap(p, '[data-rdate]'); await settle(p);
  check('a new promised date: no longer late, the stage\'s days are not started again', /10\/2\/27/.test(await p.innerText('#rp-ready')) && await p.locator('.sv-log .sv-row').count() === 4 && /3 hari/.test(await p.innerText('.sv-nowp')), await txt(p));
  await tap(p, '.sv-ans[data-rk="sdk"]'); await tap(p, '[data-rd=""]'); await settle(p);
  check('under repair with no date', /Tiada tarikh siap/.test(await p.innerText('#rp-ready')) && await q() === 'Sudah boleh kerja?');
  await tap(p, '[data-rk="#done"]');
  check('working again: Liew is told that the estate keys it; nothing is saved', /Beritahu estet/.test(await txt(p)) && un(sv('liew'), 'KE102').bd[0].rp.length === 5 && await p.locator('.sv-ans').count() === 0, JSON.stringify(un(sv('liew'), 'KE102').bd[0].rp));
  await tap(p, '[data-rb]'); await tap(p, '[data-rk="#part"]');
  check('another part: how does SDK buy it', await q() === 'Macam mana SDK beli?');
  await p.context().close();

  // the keeper: three taps, and back to work
  p = await open('kp', 'KWNN', ['servis', 'baiki']); await settle(p);
  check('the keeper\'s Hari ini is not Liew\'s page', await p.isHidden('#liew-home'));
  await go(p); await tap(p, '[data-t="2"]'); await tap(p, '[data-p="KWNN|KT101"]');
  check('tap 1: the status, one question', await q() === 'Status hari ini?' && await p.locator('.sv-ans').count() === 4, await txt(p));
  await tap(p, '[data-ns1="B"]'); check('tap 2: what is broken', /Tekan 2 daripada 3/.test(await txt(p)) && await q() === 'Apa yang rosak?');
  await tap(p, '[data-why="Enjin"]'); check('tap 3: the photo', /Tekan 3 daripada 3/.test(await txt(p)) && await q() === 'Ambil gambar kerosakan');
  await shot(p, 'estet3');
  const png = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; c.getContext('2d').fillRect(0, 0, 300, 200); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  await p.setInputFiles('#room [data-f="1"]', { name: 'x.png', mimeType: 'image/png', buffer: png }); await p.waitForTimeout(500); await settle(p); await settle(p);
  check('the photo saves it: broken in the office, with its picture', un(sv('liew'), 'KT101').st.st === 'B' && un(sv('liew'), 'KT101').bd[0].rp.length === 0 && Object.values(drive.files).some(f => /KT101/.test(f.name)), JSON.stringify(un(sv('liew'), 'KT101').st));
  await tap(p, '[data-p="KWNN|KE102"]');
  check('the keeper sees Liew\'s stages, may not answer them, and has one button', await p.locator('.sv-log').count() === 1 && await p.locator('.sv-ans').count() === 0 && /BACK TO WORK|KERJA SEMULA/.test(await txt(p)));
  await tap(p, '[data-fix]'); await settle(p);
  check('back to work: the machine leaves the list and its steps stay in the history', un(sv('liew'), 'KE102').st.st === 'W' && un(sv('liew'), 'KE102').bd[0].rp.length === 5 && rp('liew', { step: 'trb' }) === 'rp_fixed');
  await p.context().close();

  // the Owner sees the same page and the stages of the past breakdown
  p = await open('own', 'KWNN', ['servis', 'baiki']); await settle(p);
  check('the Owner keeps his own Hari ini', await p.isHidden('#liew-home')); await go(p); await tap(p, '[data-w="1"]');
  check('the Owner\'s Kenderaan & Jentera is the same page', await p.locator('#room .sv-my').count() === 1 && await n(p, 'veh') === '3', await txt(p));
  await p.context().close();

  // Latihan: Liew tries it at once
  p = await open('liew', 'KWNN', []); await settle(p);
  check('Live is off: his Hari ini is as before', await p.isHidden('#liew-home'));
  await p.evaluate(() => EA.setPractice(true)); await p.reload(); await p.waitForSelector('#home:not([hidden])'); await p.evaluate(() => { window.EA_TEST_BARU_servis = 1; window.EA_TEST_BARU_baiki = 1; location.hash = 'help'; location.hash = ''; }); await settle(p);
  t = await txt(p, '#liew-home');
  check('Latihan: his page with three made-up machines, one late', await p.isVisible('#liew-home') && await n(p, 'late', '#liew-home') === '1' && await n(p, 'part', '#liew-home') === '1' && await n(p, 'veh', '#liew-home') === '2', t);
  await shot(p, 'latihan');
  await tap(p, '#liew-home [data-k="late"]'); await tap(p, '[data-o="KWNN|LR9009"]'); await tap(p, '[data-rk="way"]'); await settle(p);
  check('Latihan: a step is kept in the practice book only', un(sv('liew', 'KWNN', LAT), 'LR9009').bd[0].rp.slice(-1)[0].k === 'way' && !L.getSheetByName('FL_REPAIR').rows.some(x => x.indexOf('LR9009') >= 0));
  await p.evaluate(() => { location.hash = ''; }); await settle(p);
  await p.context().close();

  // the chit's photo: held until the chit is saved, then given to its record
  p = await open('stf', 'SSGT', ['baiki']);
  const h = await p.evaluate(async d => {
    const o = []; await EA.foto.hold('SSGT|2027-02-06|SB401', { kind: 'rosak', est: 'SSGT', reg: 'SB401', data: d }); o.push((await EA.foto.recount()).r, await EA.foto.sendAll());
    o.push(await EA.foto.release('SSGT|2027-02-06|SB401', 'MD2', '2027-02-02 06:31'), await EA.foto.sendAll(), await EA.foto.release('SSGT|2027-02-06|SB401', 'MD2')); return o;
  }, JPG);
  check('a photo taken before the chit is saved waits, is never sent alone, then goes with its record once', h.join() === '0,0,true,1,false', h.join());
  await p.context().close();
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
