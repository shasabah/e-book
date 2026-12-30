// E-Book test: Rantaian hari, the day chain, Part A (Brief_Rantaian_Hari v1.0, signed by YC Lee 24 Dec 2026 11:40 am; sample
// "E-Book day chain" agreed 30 Dec 2026 10:18 am: "chain ok , red open the work").
// - Each day not finished shows its five steps and who holds the red one; a finished day is not there.
// - The red box and the button open the work on the right day, only for the person who holds it.
// - That day's separate late lines are not shown a second time; lines with their own answer stay.
// - A blocked screen names the step, the day and the person. Nothing is written. Switch off = as before.
// Made-up names and numbers only (Rule 8).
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
const RD = Date, NOW0 = { t: RD.UTC(2027, 1, 4, 1, 30) };   // Thu 4 Feb 2027, 9:30 am in Sabah
let TK = 0;
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t + (TK++ % 50000); } }   // the clock moves a little, as a real one does: with a clock standing still the office's "answers changed" mark (time + a random number) could repeat, and an old answer came back (failed about 1 run in 20)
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
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } })), OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['adi', 'Adi Contoh', 'Staff', ['MELU']], ['rina', 'Rina Contoh', 'Clerk', ['MELU']], ['gani', 'Gani Contoh', 'Manager', ['MELU']], ['yus', 'Yus Contoh', 'Staff', ['SSGT']], ['kiki', 'Kiki Contoh', 'Clerk', ['SSGT', 'PTAN']], ['wati', 'Wati Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1'], clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
let q = 0;
const add = (tab, est, d, o) => { const r = Object.assign({ id: tab + (++q), date: d, company: 'SPLT', estate: est, keyed_by: 'STF-X', keyed_at: d + ' 17:00', received_at: d + ' 17:00', status: 'active' }, o), sh = ctx.roomTab_(L, tab); sh.rows.push(sh.rows[0].map(c => r[c] == null ? '' : String(r[c]))); clear(); };
const setSw = (on, papan) => { props.SWITCHES = JSON.stringify({ testModeOff: true, keraniKerja: ['MELU'], keraniDn: ['MELU'], live: { 'field-harvest': ['MELU', 'SSGT', 'PTAN', 'KWNN'], 'baru:rantaian': on ? ['MELU', 'SSGT', 'PTAN', 'KWNN'] : [], 'baru:papan': papan === false ? [] : ['MELU', 'SSGT', 'PTAN', 'KWNN'] } }); clear(); };
const day = (est, d, o) => { o = Object.assign({ chit: 1, work: 1, dn: 1, tk: 1, close: 1 }, o); const c = 'CH-' + est + d.replace(/-/g, '');
  if (o.chit) { add('FH_CHIT', est, d, { chit: c, confirmed_at: d + ' 06:20', rain_mm: '0' }); add('FH_MUSTER', est, d, { chit: c, worker_id: 'W1', muster: 'H', task_code: 'HA', block: '02', lots: '2-4', confirmed_at: d + ' 06:20' }); }
  if (o.work) { add('FH_WORK', est, d, { chit: c, worker_id: 'W1', task_code: 'HA', block: '02', lot: '2-4', bunches: 184 }); add('FH_JOBDAY', est, d, { chit: c, task_code: 'HA', block: '02', lots: '2-4', workers: 1, job_status: 'done' }); }
  if (o.dn) add('FH_DISPATCH', est, d, { trip: 'T' + est + d, dn_no: String(o.dn), lorry: 'SX 1', block: '02', bunches: 184, ramp_cleared: 'Y' });
  if (o.tk) add('FH_TICKET', est, d, { ticket_no: 'K' + q, trip: 'T' + est + d, do_no: String(o.dn), nett_mt: 3, nett_kg: 3000, bunches: 184 });
  if (o.close) add('FH_DAYCLOSE', est, d, { chit: c, kind: 'close', closed_by: 'STF-X', closed_at: d + ' 17:30' }); };
const D = n => '2027-02-0' + n, SAT = '2027-01-30', OK = '7700';
['MELU', 'SSGT', 'PTAN'].forEach(e => day(e, SAT, { dn: OK }));
day('MELU', D(1), { work: 0, dn: 0, tk: 0, close: 0 }); add('FH_TICKET', 'MELU', D(1), { ticket_no: '5501', trip: '', do_no: '7768', nett_mt: 3, nett_kg: 3000, bunches: 0, keyed_by: 'CLK-X' });
day('MELU', D(2), { dn: 7780 }); day('MELU', D(3), { dn: 7790, close: 0 }); day('MELU', D(4), { work: 0, dn: 0, tk: 0, close: 0 });
day('SSGT', D(1), { dn: 8801, tk: 0 }); day('SSGT', D(3), { dn: 8803 });   // 2 Feb: no chit at all
[1, 2, 3].forEach(n => day('PTAN', D(n), { dn: 9900 + n }));
add('FH_CHIT', 'PTAN', '2027-01-25', { chit: 'IMP', keyed_by: 'IMPORT', confirmed_at: '2027-01-25 06:00' });
const chain = (who, est) => post(Object.assign({ action: 'chain', estate: est }, key(who)));
const total = () => L.tabs.reduce((n, t) => n + (/^FH_/.test(t.name) ? t.rows.length : 0), 0);
setSw(true); const n0 = total();

let a = chain('rina', 'MELU'), at = (j, d) => j.days.find(x => x.date === d);
check('office: who holds each step, by first name; the clerk where she keys the work and the DN', a.ok && ['chit', 'work', 'dn', 'ticket', 'close'].map(k => a.who[k].n).join() === 'Adi,Rina,Rina,Rina,Adi' && Object.values(chain('yus', 'SSGT').who).map(x => x.n).join() === 'Yus,Yus,Yus,Kiki,Yus', JSON.stringify(a.who));
check('office: the records of each day', !at(a, D(1)).work.length && at(a, D(1)).wd[0].dn === '7768' && at(a, D(2)).close === 'closed' && at(a, D(3)).harvest === 184 && at(a, D(3)).lorries[0].ticket === 1 && a.first === SAT, JSON.stringify(at(a, D(3))));
check('office: old data is left out', !at(chain('kiki', 'PTAN'), '2027-01-25') && chain('kiki', 'PTAN').first === SAT);
check('office: another estate\'s login is refused, also right after a good answer', chain('rina', 'MELU').ok && chain('yus', 'MELU').error === 'not_your_estate');

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], asked = [];
  const settle = async p => { for (let i = 0; i < 4; i++) { await p.clock.runFor(1500); await p.waitForTimeout(160); } };
  async function open(who, est, o = {}) {
    const c = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(who + ': ' + e.message)); await p.clock.install({ time: new RD(NOW0.t) });
    await p.addInitScript(() => { window.EA_TEST_NOBARU_muka = !window.MUKA; });
    if (o.muka) await p.addInitScript(() => { window.EA_TEST_NOBARU_muka = 0; }); if (o.off) await p.addInitScript(() => { window.EA_TEST_NOBARU_rantaian = 1; }); if (o.old) await p.addInitScript(() => { window.EA_TEST_NOBARU_papan = 1; });
    await p.route('https://script.google.com/**', async rt => { const d = rt.request().postData() || '{}', j = JSON.parse(d); asked.push(who + ' ' + j.action); await rt.fulfill({ status: 200, contentType: 'application/json', body: o.noChain && j.action === 'chain' ? '{"ok":false,"error":"unknown_action"}' : ctx.doPost({ postData: { contents: d } }) }); });
    const k = key(who); await p.goto('http://localhost:8765/index.html');
    await p.evaluate(([ph, e, chits]) => { localStorage.clear(); const S = (a, v) => localStorage.setItem(a, JSON.stringify(v)); S('ea.phone', ph); S('ea.estate', e); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); S('fh.chits2', chits); }, [k.phone, est, (o.chits || []).map(d => ({ chit: 'CH-' + est + d.replace(/-/g, ''), estate: est, date: d, confirmedAt: '06:20', rev: 1, rain_mm: '0', jobs: [{ key: 'j1', task: 'HA', block: '02', lots: ['2-4'] }], rows: [{ worker_id: 'W1', muster: 'H', task_code: 'HA', block: '02', lots: '2-4', status: 'active' }] }))]);
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await settle(p); await settle(p);
    await p.evaluate(() => { EA.ui.closeSheet(); EA.renderHome(); }); return p;
  }
  const txt = async (p, s) => (await p.innerText(s)).replace(/\s+/g, ' '), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v166-' + n + '.png', fullPage: true }); };
  const narrow = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), hash = p => p.evaluate(() => location.hash);
  const home = async p => { await p.evaluate(() => { EA.ui.closeSheet(); location.hash = ''; }); await settle(p); await p.evaluate(() => EA.ui.closeSheet()); };
  const lines = p => p.$$eval('#home-main .pp-it, #home-main .td-it, #home-main .pp-hero', x => x.map(y => y.textContent).join(' | '));

  // the clerk: her Work of 1 Feb is red
  let p = await open('rina', 'MELU'), t = await txt(p, '.rt'), c1 = '[data-rd="MELU|' + D(1) + '"]', c3 = '[data-rd="MELU|' + D(3) + '"]';
  check('clerk: two days not finished, her own first; finished days and today are not there', /Hari belum siap · 2/.test(t) && await p.locator('.rt-day').count() === 2 && await p.locator('.rt-day').first().getAttribute('data-rd') === 'MELU|' + D(1), t);
  t = await txt(p, c1);
  check('clerk: the five steps, the name on the red one, and what waits on it', /✓ ?Chit/.test(t) && /✗ ?Kerja belum Rina/.test(t) && /○ ?DN/.test(t) && /3 hari lalu/.test(t) && /Giliran anda: Kunci Kerja/.test(t) && /DN 7768 tidak boleh disimpan sehingga Kerja dikunci/.test(t), t);
  t = await txt(p, c3);
  check('clerk: the day held by the staff says who and what, with nothing to press', /Menunggu Adi: tutup hari/.test(t) && await p.locator(c3 + ' button').count() === 0, t);
  check('clerk: the ticket waiting for DN 7768 is not told a second time', !/7768/.test(await lines(p)), await lines(p));
  check('clerk: no sideways scrolling; the box is big enough for a thumb', await narrow(p) && (await p.locator(c1 + ' .rt-ch button').boundingBox()).height >= 44); await pic(p, 'kerani');
  await p.click(c1 + ' .rt-ch button.no'); await settle(p);
  check('clerk: the red box opens the Work of that day', await hash(p) === '#field-harvest/work' && await p.evaluate(() => JSON.parse(localStorage.getItem('fh.workchit'))) === 'CH-MELU20270201' && /1 Feb/.test(await txt(p, '#room')), await hash(p) + ' ' + (await txt(p, '#room')).slice(0, 200));
  await home(p); await p.click(c1 + ' .btn-main'); await settle(p); check('clerk: the button opens the same', await hash(p) === '#field-harvest/work');
  await home(p); await p.evaluate(() => { location.hash = 'field-harvest/collect'; }); await settle(p); t = await txt(p, '.rt-block');
  check('Ramp & lori: it names the step, the day and the person, with her button', /Kerja 1\/2 belum dikunci · Rina/.test(t) && /DN hari itu belum boleh dibuat/.test(t) && await p.locator('.rt-block [data-rb]').count() === 1, t); await pic(p, 'ramp');
  await p.click('.rt-block [data-rb]'); await settle(p); check('Ramp & lori: the button opens that Work', await hash(p) === '#field-harvest/work');
  // she keys it: green at once, before the office answers again
  await home(p); await p.evaluate(() => { localStorage.setItem('fh.work', JSON.stringify([{ chit: 'CH-MELU20270201', estate: 'MELU', date: '2027-02-01', rec: { lines: [], jobs: [] } }])); EA.renderHome(); }); t = await txt(p, c1);
  check('once the Work is keyed here, the DN step is the red one, and hers', /✓ ?Kerja/.test(t) && /✗ ?DN belum Rina/.test(t) && /Giliran anda: Kunci DN/.test(t) && /DN 7768 · tiket sudah ada/.test(t), t);
  await p.locator(c1 + ' [data-rt$="|dn"]').first().click(); await settle(p); check('the red DN box opens Ramp & lori', await hash(p) === '#field-harvest/collect'); await p.context().close();

  // the staff
  p = await open('adi', 'MELU', { chits: [D(1), D(2), D(3), D(4)] }); t = await txt(p, '.rt');
  check('staff: his close first, the clerk\'s day after it', await p.locator('.rt-day').first().getAttribute('data-rd') === 'MELU|' + D(3) && /Giliran anda: Tutup hari/.test(t) && /Menunggu Rina: kunci Kerja/.test(t) && await p.locator(c1 + ' button').count() === 0, t);
  const raw = await p.evaluate(() => EA.todoItems(EA.currentUser(), 'MELU').items.map(x => x.id)), shown = await lines(p);
  check('staff: the "not closed" lines of both days stand only in the chain', raw.filter(x => /^TH:2027/.test(x)).length === 2 && !/belum ditutup/.test(shown), raw.join() + ' // ' + shown);
  check('staff: the two questions on a late line can still be answered', await p.evaluate(() => EA.todoAskCount(EA.currentUser(), 'MELU')) === 0 || await p.locator('[data-ask="MELU"]').count() === 1); await pic(p, 'staf');
  await p.click(c3 + ' .rt-ch button.no'); await settle(p);
  check('staff: the red box opens Tutup hari on that day', await hash(p) === '#field-harvest/close' && /3 Feb/.test(await txt(p, '#room')), (await txt(p, '#room')).slice(0, 200));
  await home(p); await p.evaluate(() => { location.hash = 'field-harvest/collect'; }); await settle(p); t = await p.locator('.rt-block').count() ? await txt(p, '.rt-block') : '';
  check('staff: Ramp & lori tells him whose turn it is, no button', /Kerja 1\/2 belum dikunci · Rina/.test(t) && /Giliran Rina\. Anda tidak perlu buat apa-apa/.test(t) && await p.locator('.rt-block button').count() === 0, t); await p.context().close();
  p = await open('adi', 'MELU', { chits: [] }); t = await txt(p, c3);
  check('staff on a phone without that chit: it says so and never opens another day', /tiada di telefon ini/.test(t) && await p.locator(c3 + ' button').count() === 0, t); await p.context().close();

  // the manager, on a narrow phone, in English
  p = await open('gani', 'MELU', { w: 320 }); await p.evaluate(() => { EA.setLang ? EA.setLang('en') : localStorage.setItem('ea.lang', '"en"'); EA.renderHome(); }); t = await txt(p, '.rt');
  check('manager: sees who holds each day, nothing to press, no "not closed" line twice', (/Waiting for Rina/.test(t) || /Menunggu Rina/.test(t)) && await p.locator('.rt button').count() === 0 && !/belum ditutup oleh Staf|not closed by the staff/.test((await lines(p)).replace(/Kini tanggungjawab anda[^|]*|Now yours[^|]*/g, '')) && await narrow(p), t + ' // ' + await lines(p)); await pic(p, 'pengurus'); await p.context().close();

  // the clerk of two estates
  p = await open('kiki', 'SSGT'); t = await txt(p, '.rt');
  check('clerk of two estates: only the days not finished, with the estate named; Paitan is finished', await p.locator('.rt-day').count() === 2 && /Sugut · Isn 1\/2/.test(t) && !/Paitan/.test(t), t);
  check('a working day with no chit is the office\'s to draft, not a button that opens nothing', /Menunggu Pejabat: kunci chit pagi/.test(t) && /Pejabat buat draf chit/.test(t) && await p.locator('[data-rd="SSGT|' + D(2) + '"] button').count() === 0, t);
  check('the late ticket line stands only in the chain', !/8801/.test(await lines(p)) && /DN 8801/.test(t), await lines(p));
  await p.locator('[data-rd="SSGT|' + D(1) + '"] .rt-ch button.no').click(); await settle(p);
  check('the red Tiket box opens the ticket with that lorry chosen', await hash(p) === '#field-harvest/ticket' && await p.evaluate(() => (JSON.parse(localStorage.getItem('fh.ticketdraft') || '{}').SSGT || {}).trip) === 'TSSGT' + D(1), await hash(p) + await p.evaluate(() => localStorage.getItem('fh.ticketdraft'))); await p.context().close();

  // HQ and the Owner
  p = await open('wati', 'MELU'); t = await txt(p, '.rt');
  check('HQ: one row an estate with the oldest day, the person and the step; Paitan all finished; Kawananan not there', await p.locator('.rt details.rt-day').count() === 2 && /Meliau 3 hari lalu Isn 1\/2 · Rina: kunci Kerja · \+1 hari/.test(t) && /Paitan ✓ semua siap/.test(t) && !/Kawananan/.test(t), t);
  await p.locator('.rt details summary').first().click(); await p.waitForTimeout(100); check('HQ: a tap opens the chains, nothing to press', await p.locator('.rt details[open] .rt-ch').count() === 2 && await p.locator('.rt-ch button').count() === 0); await pic(p, 'hq');
  check('HQ: the marks are not drawn a second time under the estates', await p.locator('#pp-est [data-es="MELU"] .pp-ch').count() === 0); await p.context().close();
  p = await open('own', 'MELU', { muka: 1 }); t = await txt(p, '#papan');
  check('Owner: the same rows; each person\'s card says how many steps he holds; no day told twice', await p.locator('.rt details.rt-day').count() === 2 && !/Tersangkut: hari|belum ditutup \(/.test(t), t.slice(0, 900));
  await p.evaluate(() => document.querySelectorAll('.pp-who').forEach(d => { d.open = true; })); t = await p.locator('#pp-people').count() ? await txt(p, '#pp-people') : '';
  check('Owner: Rina\'s card names Kunci Kerja 1/2, Adi\'s names Tutup hari 3/2', /Kunci Kerja 1\/2/.test(t) && /Tutup hari 3\/2/.test(t), t); await pic(p, 'pemilik'); await p.context().close();

  // the old first page, and off
  p = await open('rina', 'MELU', { old: 1 }); check('old Hari ini: the same card above Perlu tindakan', await p.isVisible('#rantai .rt') && await p.locator('#rantai .rt-day').count() === 2 && !/7768/.test(await p.locator('#todo').textContent()), await p.locator('#todo').textContent());
  await p.click('#rantai .rt-ch button.no'); await settle(p); check('old Hari ini: the red box opens the work', await hash(p) === '#field-harvest/work'); await p.context().close();
  p = await open('rina', 'MELU', { noChain: 1 }); check('an office without it yet: nothing shown, no line lost', await p.locator('.rt').count() === 0 && /7768/.test(await lines(p)), await lines(p)); await p.context().close();
  setSw(false); asked.length = 0; p = await open('rina', 'MELU'); await p.evaluate(() => { location.hash = 'field-harvest/collect'; }); await settle(p);
  check('switch off: no card, no message, the office is not asked', await p.locator('.rt, .rt-block').count() === 0 && !asked.some(x => / chain$/.test(x))); await home(p); check('switch off: the line stands as before', /7768/.test(await lines(p)), await lines(p)); await p.context().close();
  check('nothing was written', total() === n0, total() + ' ' + n0);
  check('no page errors', !errs.length, errs.join(' | ')); await b.close();
})();
