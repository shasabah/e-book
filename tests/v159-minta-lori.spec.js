// E-Book test: Rekod lori, Part B (Masa lori keluar, Masa masuk, Masa keluar) and Part D (MINTA LORI).
// Brief_Rekod_Lori v1.2, signed by YC Lee 29 Dec 2026 11:27 am; sample agreed 11:42 am. rooms/field/lorry.js; lrState_, lrErr_ in the office.
// - A DN and a ticket save with and without the new times; an empty time never stops a save; an old "5.15" is never guessed.
// - One open request; the first DN keyed after it closes it; a DN needs no request; a request with no signal keeps its time.
// - The request shows to the Pengurus at any of his estates and to no Paitan staff; his answer shows at Sugut.
// - An estate with its own lorry never sees the button. Switch off: both screens as before.
// Made-up names, lorries and numbers only (Rule 8). The clock starts at Wed 3 Feb 2027, 10:00 am.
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
[['stf', 'Staf Sugut', 'Staff', ['SSGT']], ['mgr', 'Pengurus Contoh', 'Manager', ['PTAN', 'SSGT']], ['clk', 'Kerani Contoh', 'Clerk', ['SSGT']], ['pst', 'Staf Paitan', 'Staff', ['PTAN']], ['mel', 'Staf Meliau', 'Staff', ['MELU']], ['mgk', 'Pengurus Meliau', 'Manager', ['MELU']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };

const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
props.SWITCHES = JSON.stringify(Object.assign(JSON.parse(props.SWITCHES || '{}'), { testModeOff: true, live: { 'field-harvest': ['SSGT', 'PTAN', 'MELU'] } })); clear();
put('LIST_MACHINES', { id: 'LM1', date: '2026-11-01', company: 'SPLT', estate: 'MELU', keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: 'SAA1111', kind: 'lori', model: 'Contoh 8 TON', home_estate: 'MELU', owner_co: 'SPLT', on_chit: 'Y', serves: 'MELU' });
let S = 0;
const save = (who, tab, f, est, o) => post(Object.assign({ action: 'saveBatch', items: [{ tab, row: Object.assign({ id: 'FH-' + (est || 'SSGT') + '-' + key(who).phone + '-' + String(++S).padStart(6, '0') + '-t', date: '2027-02-03', company: 'SPLT', estate: est || 'SSGT', keyed_by: 'x', keyed_at: '2027-02-03 10:00', phone: key(who).phone, status: 'active', replaces: '' }, f) }] }, key(who), o));
const ok1 = r => !!(r.ok && r.results && r.results[0].ok), er = r => r.results && r.results[0] ? r.results[0].error : r.error;
const todo = (who, est, o) => post(Object.assign({ action: 'todo', estate: est || 'SSGT' }, key(who), o));
const st = o => { const j = todo('stf', 'SSGT', o); return j.lorry && j.lorry.req; };
const ask = (o, who, est, x) => save(who || 'stf', 'FH_LORRYREQ', Object.assign({ kind: 'ask', ref: '', bunches: 520, mt: 9.1, day: '2027-02-03' }, o), est, x);
const ans = (o, who) => save(who || 'mgr', 'FH_LORRYREQ', Object.assign({ kind: 'yes', ref: st().ref, day: '2027-02-03', arrive: '15:30' }, o));
const DN = (no, at, o) => save('stf', 'FH_DISPATCH', Object.assign({ block: '01', trip: 'T' + no, dn_no: no, driver: 'Pemandu', bunches: 500, lorry: 'SAB2222', mill: 'BOU', keyed_at: '2027-02-03 ' + at }, o));
const lq = (who, est) => (todo(who, est).items || []).filter(x => /^LQ:/.test(x.id));

// ---------- the office: times ----------
check('a DN saves with the time the lorry leaves, kept as text', ok1(DN('7001', '09:00', { time_out: '17:10' })) && (() => { const s = L.getSheetByName('FH_DISPATCH'), h = s.rows[0]; return s.rows[1][h.indexOf('time_out')] === '17:10' && ctx.plain('17:10') === "'17:10"; })());
check('a DN saves without it', ok1(DN('7002', '09:10')));
const TKT = (no, o) => save('clk', 'FH_TICKET', Object.assign({ ticket_no: no, trip: '', mill: 'BOU', do_no: '7001', lorry: 'SAB2222', nett_mt: '9.5', nett_kg: '9500', bunches: '500', abw_kg: '19' }, o));
check('a ticket saves with time in and time out, and without', ok1(TKT('91', { time_in: '18:35', time: '18:55' })) && ok1(TKT('92', { do_no: '7002' })));
check('a ticket matched to its DN by the office keeps both times', (() => { const s = L.getSheetByName('FH_TICKET'), h = s.rows[0], x = s.rows.slice(1).map(r => Object.fromEntries(h.map((c, i) => [c, r[i]]))).filter(r => r.ticket_no === '91' && r.keyed_by === 'OFFICE-LINK')[0]; return !!x && x.time_in === '18:35' && x.time === '18:55'; })());
// ---------- the office: the request ----------
check('no request yet: Sugut is offered one, Meliau (own lorry) and Paitan are not', todo('stf').lorry && todo('stf').lorry.req === null && !todo('mel', 'MELU').lorry && !todo('pst', 'PTAN').lorry);
check('only the staff asks; only the Pengurus answers', er(ask({}, 'clk')) === 'not_allowed' && er(ask({}, 'mgr')) === 'not_allowed' && er(ask({}, 'own')) === 'not_allowed');
check('Meliau and Paitan cannot ask', er(ask({}, 'mel', 'MELU')) === 'lr_estate' && er(ask({}, 'pst', 'PTAN')) === 'lr_estate');
check('today or tomorrow only', er(ask({ day: '2027-02-06' })) === 'lr_day' && er(ask({ day: '2027-02-02' })) === 'lr_day');
check('MINTA LORI: the time and the tonnes are kept', ok1(ask({ keyed_at: '2027-02-03 13:10' })) && st().st === 'ask' && st().at === '2027-02-03 13:10' && st().mt === 9.1 && st().by === 'Staf Sugut', JSON.stringify(st()));
check('a DN keyed before the request does not close it', st().st === 'ask');
check('no second request while one is open', er(ask({ keyed_at: '2027-02-03 13:30' })) === 'lr_open');
let q = lq('mgr', 'SSGT')[0];
check('the Pengurus has the line, at Sugut and while he looks at Paitan', q && /Sugut minta lori · ~9.1 tan/.test(q.bm) && q.p === 1 && q.go === 'lorry' && lq('mgr', 'PTAN').length === 1, JSON.stringify(q));
check('no Paitan staff, no clerk, no other manager and not the Owner sees it', !lq('pst', 'PTAN').length && !lq('clk', 'SSGT').length && !lq('mgk', 'MELU').length && !lq('own', 'SSGT').length);
check('an answer needs a time, or a reason from the list', er(ans({ arrive: '' })) === 'lr_time' && er(ans({ kind: 'no', arrive: '', reason: 'entah' })) === 'lr_why' && er(ans({}, 'stf')) === 'not_allowed');
check('LORI DATANG shows at Sugut with the time and his name', ok1(ans({ keyed_at: '2027-02-03 13:25' })) && st().st === 'yes' && st().arrive === '15:30' && st().ansBy === 'Pengurus Contoh' && st().ansAt === '2027-02-03 13:25', JSON.stringify(st()));
check('answered: the line turns quiet, and he may change the answer', lq('mgr', 'SSGT')[0].p === 4 && ok1(ans({ keyed_at: '2027-02-03 14:00', arrive: '16:45' })) && st().arrive === '16:45');
check('still open until the lorry leaves', er(ask({ keyed_at: '2027-02-03 15:00' })) === 'lr_open');
const dn3 = DN('7003', '17:20', { time_out: '17:10' });
check('the next DN closes it by itself, with the time the lorry left', ok1(dn3) && st().st === 'done' && st().dn === '7003' && st().out === '17:10' && !lq('mgr', 'SSGT').length, JSON.stringify(st()));
check('a corrected DN does not close a later request', ok1(ask({ keyed_at: '2027-02-03 17:40', day: '2027-02-04' })) && ok1(DN('7003', '17:50', { replaces: dn3.results[0].id, id: 'FIX1', trip: 'T7003' })) && st().st === 'ask', JSON.stringify(st()));
check('TIDAK BOLEH with why; then he may ask again', ok1(ans({ kind: 'no', arrive: '', reason: 'Lori rosak', keyed_at: '2027-02-03 18:00' })) && st().st === 'no' && st().reason === 'Lori rosak' && !lq('mgr', 'SSGT').length && ok1(ask({ keyed_at: '2027-02-03 18:05', day: '2027-02-04' })) && st().st === 'ask');
check('an answer to the old request is refused', er(save('mgr', 'FH_LORRYREQ', { kind: 'yes', ref: 'XX', arrive: '10:00' })) === 'lr_gone');
NOW0.t = RD.UTC(2027, 1, 7, 2, 0); clear();
check('a request nobody used ends two days after its day, and a new one may be made', st().st === 'old' && !lq('mgr', 'SSGT').length && ok1(ask({ date: '2027-02-07', day: '2027-02-07', keyed_at: '2027-02-07 09:00' })));
check('a DN with no request saves as before', ok1(DN('7009', '10:00', { date: '2027-02-07', keyed_at: '2027-02-07 10:00' })) && ok1(DN('7010', '11:00', { ramp_cleared: 'Y', date: '2027-02-07', keyed_at: '2027-02-07 11:00' })));
check('Latihan: one login asks and answers, the real book untouched', (() => { const n = rowsOf('FH_LORRYREQ'), LT = { latihan: 1 }; const a = ask({ date: '2027-02-07', day: '2027-02-07', keyed_at: '2027-02-07 10:00' }, 'clk', 'SSGT', LT); const ref = 'FH-SSGT-' + key('clk').phone + '-' + String(S).padStart(6, '0') + '-t'; const b = save('clk', 'FH_LORRYREQ', { kind: 'yes', ref, arrive: '12:00', date: '2027-02-07', keyed_at: '2027-02-07 10:05' }, 'SSGT', LT); return ok1(a) && ok1(b) && rowsOf('FH_LORRYREQ') === n; })());
check('a request writes no crop, work or ticket row', L.getSheetByName('FH_LORRYREQ').rows.length > 3 && rowsOf('FH_COLLECT') <= 0 && rowsOf('FH_WORK') <= 0);

// ---------- the phone ----------
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  NOW0.t = RD.UTC(2027, 1, 8, 2, 0); clear();   // Mon 8 Feb, 10:00 am
  put('FH_COLLECT', { id: 'C1', date: '2027-02-07', company: 'SPLT', estate: 'SSGT', keyed_by: U.stf.code, keyed_at: '2027-02-07 16:00', phone: 'P20', status: 'active', block: '02', lot: '2-1', bunches: '520', cleared: 'Y' });
  put('FH_WORK', { id: 'W1', date: '2027-02-07', company: 'SPLT', estate: 'SSGT', keyed_by: U.stf.code, keyed_at: '2027-02-07 15:00', phone: 'P20', status: 'active', chit: 'C1', worker_id: 'H1', task_code: 'HA', block: '02', lot: '2-1', bunches: '520', unit: 'bunch' });
  async function open(who, est, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.clock.install({ time: new RD(NOW0.t) }); p.net = true;
    await p.route('https://script.google.com/**', async rt => { if (!p.net) return rt.abort(); const bd = rt.request().postData() || '{}'; const out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (out.sw) out.sw.live = Object.assign({}, out.sw.live, o.off ? {} : { 'baru:lorimasa': ['SSGT'], 'baru:mintalori': ['SSGT', 'PTAN', 'MELU'] }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(2500); await p.waitForTimeout(500);
    return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(400); }, txt = async (p, s) => (await p.innerText(s)).replace(/\s+/g, ' ');
  const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(200); await settle(p); };
  const shut = p => p.evaluate(() => { if (EA.ui.closeSheet) EA.ui.closeSheet(); }), narrow = p => p.evaluate(() => document.documentElement.scrollWidth <= 390), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v159-' + n + '.png', fullPage: true }); };
  let t, p = await open('stf', 'SSGT', { off: true });
  check('switch off: no request box; the DN and its boxes as before', await p.locator('[data-lr]').count() === 0 && await (async () => { await shut(p); await go(p, 'field-harvest/collect'); await p.click('#cl-lorry-yes'); await p.waitForTimeout(100); return await p.locator('#cl-to').count() === 0 && await p.locator('[data-lr]').count() === 0 && await p.locator('#cl-dn').count() === 1; })()); await p.context().close();
  p = await open('clk', 'SSGT', { off: true }); await shut(p); await go(p, 'field-harvest/ticket');
  check('switch off: the ticket keeps its one typed Masa box', await p.locator('#tk-tin').count() === 0 && await p.getAttribute('#tk-time', 'type') !== 'time'); await p.context().close();

  p = await open('stf', 'SSGT'); await shut(p); await settle(p); t = await txt(p, '#todo');
  check('Hari ini: MINTA LORI stands right under the "panggil lori" line', /panggil lori/.test(t) && /Lori perlu bila\?/.test(t) && await p.evaluate(() => /panggil lori/.test(document.querySelector('#td-lorry').previousElementSibling.textContent)) && await narrow(p), t.slice(0, 400)); await pic(p, 'staff-ask');
  p.net = false; await p.context().setOffline(true);
  await p.click('#td-lorry [data-lrd="m"]'); await p.click('#td-lorry [data-lrask]'); await p.waitForTimeout(200); t = await txt(p, '#td-lorry');
  check('no signal: saved in the phone with the time he tapped, for tomorrow, and no second button', /Lori diminta 10\.00 AM · untuk esok/.test(t) && /disimpan dalam telefon/.test(t) && await p.locator('[data-lrask]').count() === 0 && rowsOf('FH_LORRYREQ') > 0 && !lq('mgr', 'SSGT').length, t);
  NOW0.t += 45 * 60000; await p.clock.runFor(45 * 60000); p.net = true; await p.context().setOffline(false); await p.evaluate(() => EA.send()); await settle(p); clear();
  check('the line comes back 45 minutes later: the office has the time he tapped', st() && st().st === 'ask' && st().at === '2027-02-08 10:00' && st().day === '2027-02-09' && st().n === 520 && st().mt === 9.9, JSON.stringify(st()));

  const m = await open('mgr', 'PTAN'); await shut(m); await settle(m); t = await txt(m, '#home');
  check('the Pengurus, looking at Paitan: one line for Sugut\'s request', (t.match(/Sugut minta lori/g) || []).length === 1 && /~9.9 tan/.test(t), t.slice(0, 500));
  await m.locator('button:has-text("Sugut minta lori")').first().click(); await m.waitForTimeout(150); await m.click('#lr-yes');
  check('LORI DATANG asks for the time', /pukul berapa/.test(await m.innerText('#lr-err'))); await m.click('#lr-no'); check('TIDAK BOLEH asks why', /sebab/i.test(await m.innerText('#lr-err')) && await narrow(m)); await pic(m, 'answer');
  await m.fill('#lr-t', '15:30'); await m.click('#lr-yes'); await settle(m); clear();
  check('his answer reaches the office and the line turns quiet', st().st === 'yes' && st().arrive === '15:30' && /lori datang 15:30/.test(await txt(m, '#home')), JSON.stringify(st())); await m.context().close();

  await go(p, 'field-harvest/collect'); await settle(p); t = await txt(p, '#cl-lorry');
  check('Ke ramp & lori shows the same box: asked, and coming at 3.30 PM', /Lori datang 3\.30 PM/.test(t) && /Pengurus Contoh/.test(t), t); await pic(p, 'collect');
  await p.click('#cl-lorry-yes'); await p.waitForTimeout(150);
  await p.fill('#cl-dn', '7100'); await p.fill('#cl-lr', 'SAB2222'); await p.fill('#cl-dr', 'Pemandu Contoh');
  check('the DN has the clock box Masa lori keluar, copied from the DN', await p.getAttribute('#cl-to', 'type') === 'time' && /Masa lori keluar/.test(await txt(p, '#room'))); await p.fill('#cl-to', '17:10');
  if (await p.locator('[data-ln]').count() === 0) { await p.evaluate(() => { const d = document.querySelector('#cl-extra'); if (d) d.open = true; }); }
  t = await txt(p, '#cl-rows'); check('the ramp lot is there to tick', /2-1/.test(t), t.slice(0, 200));
  await p.click('#cl-save'); await settle(p); await p.evaluate(() => EA.send()); await settle(p); clear();
  const D7 = (() => { const s = L.getSheetByName('FH_DISPATCH'), h = s.rows[0]; return s.rows.slice(1).map(r => Object.fromEntries(h.map((c, i) => [c, r[i]]))).filter(r => r.dn_no === '7100'); })();
  check('the DN reaches the office with 17:10 and closes the request', D7.length === 1 && D7[0].time_out === '17:10' && st().st === 'done' && st().dn === '7100', JSON.stringify(D7).slice(0, 300) + JSON.stringify(st()));
  t = await txt(p, '#cl-lorry'); check('Sugut sees it closed by itself, and may ask for the next lorry', /DN 7100 · lori keluar 5\.10 PM/.test(t) && /ditutup sendiri/.test(t) && await p.locator('#cl-lorry [data-lrask]').count() === 1, t); await pic(p, 'closed');
  await p.click('[data-dfix]'); await p.waitForTimeout(150); check('correcting the DN keeps its time', await p.inputValue('#cl-to') === '17:10' && await p.locator('#cl-lorry').count() === 0); await p.fill('#cl-to', '17:25'); await p.click('#cl-save'); await settle(p); await p.evaluate(() => EA.send()); await settle(p); clear();
  const D8 = (() => { const s = L.getSheetByName('FH_DISPATCH'), h = s.rows[0]; return s.rows.slice(1).map(r => Object.fromEntries(h.map((c, i) => [c, r[i]]))).filter(r => r.dn_no === '7100'); })();
  check('a wrong time is corrected with a new row; the old row stays', D8.length === 2 && D8[0].time_out === '17:10' && D8[1].time_out === '17:25' && D8[1].replaces === D8[0].id, JSON.stringify(D8).slice(0, 300)); await p.context().close();

  p = await open('clk', 'SSGT'); await shut(p); check('the clerk has no request box', await p.locator('[data-lr]').count() === 0); await go(p, 'field-harvest/ticket');
  check('the ticket: Masa masuk and Masa keluar with the clock', await p.getAttribute('#tk-tin', 'type') === 'time' && await p.getAttribute('#tk-time', 'type') === 'time' && /Masa masuk/.test(await txt(p, '#room')) && /Masa keluar/.test(await txt(p, '#room')) && await narrow(p));
  await p.fill('#tk-tin', '18:35'); await p.fill('#tk-time', '18:20'); check('out before in: she is told, nothing is stopped', /lebih awal/.test(await p.innerText('#tk-tw'))); await p.fill('#tk-time', '18:55'); check('and the word goes when it is right', (await p.innerText('#tk-tw')) === ''); await pic(p, 'ticket');
  await p.fill('#tk-no', '555001'); await p.fill('#tk-do', '7100'); await p.waitForTimeout(300); await p.fill('#tk-nett', '9500'); check('the times stay when the lorry is found by its DO number', await p.inputValue('#tk-tin') === '18:35' && await p.inputValue('#tk-time') === '18:55');
  await p.click('#tk-save'); await settle(p); if (await p.locator('#tp-ok').count()) console.log('INFO', await txt(p, '#sheet')); 
  const more = p.locator('.sheet button.btn-main, #sheet button.btn-main'); if (await more.count()) { try { await more.first().click({ timeout: 1500 }); } catch (e) {} } await settle(p); await p.evaluate(() => EA.send()); await settle(p); clear();
  const T5 = (() => { const s = L.getSheetByName('FH_TICKET'), h = s.rows[0]; return s.rows.slice(1).map(r => Object.fromEntries(h.map((c, i) => [c, r[i]]))).filter(r => r.ticket_no === '555001'); })();
  check('the ticket reaches the office with both times', T5.length >= 1 && T5[0].time_in === '18:35' && T5[0].time === '18:55', JSON.stringify(T5).slice(0, 300));
  check('an old time is read only when it is sure', await p.evaluate(() => ['15.34', '15.3', '5.15', '12.18', '17:10', ''].map(EA.lorry.clock).join('|')) === '15:34|15:30|||17:10|'); await p.context().close();
  check('no page error', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close();
})();
