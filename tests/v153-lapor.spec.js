// E-Book test · Lapor masalah dengan gambar, Part 1 (core/lapor.js; laporGet_, noSnap_, fotoSave_ in the office).
// Brief_Lapor_Masalah_Dengan_Gambar v1.0, signed by YC Lee 23 Dec 2026. The phone talks to the real office script here.
// - LAPOR on a red message, sent in two presses with the app's own picture and facts; with and without a photo and signal.
// - A gallery photo over 2 MB goes under 250 KB and is gone from the phone after sending; two at most.
// - The number, the promised time, the four steps, the red dot and the line when an answer has come.
// - The red "menunggu" mark opens its list: each line has its reason and one button; practice records are named, not late.
// - Only the Owner and Ibu Pejabat open a report's pictures. No PIN and no sending link in a picture.
// - Switch off: every screen as before. Switch on: a ticket and a chit are keyed and sent exactly the same.
// Made-up names and numbers only (Rule 8). The clock is fixed at Tue 5 Jan 2027, 7:41 am.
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
const RD = Date, NOW0 = { t: RD.UTC(2027, 0, 4, 23, 41) };   // Tue 5 Jan 2027, 7:41 am in Sabah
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
[['staff', 'Staf Contoh', 'Staff', ['SSGT']], ['staff2', 'Staf Dua', 'Staff', ['SSGT']], ['clerk', 'Kerani Contoh', 'Clerk', ['SSGT']], ['mgr', 'Pengurus Contoh', 'Manager', ['SSGT']], ['hq', 'HQ Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN']], ['ptan', 'Staf Paitan', 'Staff', ['PTAN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1'], wipe = () => Object.keys(cache).filter(k => /^rd\||^gen/.test(k)).forEach(k => delete cache[k]); Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); wipe(); };
const as = (who, body) => { const o = who === 'owner' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone }; return post(Object.assign(o, body)); };
const book = () => JSON.stringify(L.getSheets().filter(s => /^(FH_|LIST_)/.test(s.name)).map(s => [s.name, s.rows]));
const tabRows = n => { const s = L.getSheetByName(n); if (!s) return []; const h = s.rows[0]; return s.rows.slice(1).map(r => { const o = {}; h.forEach((c, i) => { o[c] = r[i]; }); return o; }); };
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(400, 7)]).toString('base64');
const rep = (id, est, o) => ({ tab: 'APP_ERROR', row: Object.assign({ id, date: '2027-01-05', company: 'SPLT', estate: est, keyed_at: '2027-01-05 07:42', phone: 'P13', status: 'active', where: 'lapor: Kerja Ladang › Tutup hari', message: 'Contoh', version: '200' }, o) });

// ---------------- the office ----------------
let r = as('staff', { action: 'saveBatch', items: [rep('EA-SSGT-P13-000412-aa', 'SSGT', { jenis: 'simpan', facts: 'Skrin: Tutup hari | Ralat: x', pics: 1, promised: '2027-01-05 09:00', snap: '390x844|<div>GAMBAR-SKRIN</div>', stack: 'Tidak dapat simpan' })] });
check('office: a report with its new fields goes in like any other record', r.ok && r.results[0].ok, JSON.stringify(r.results));
r = as('staff', { action: 'saveBatch', items: [rep('EA-SSGT-P13-000411-aa', 'SSGT', { message: 'Laporan lama tanpa gambar' })] });
check('office: a report from the version before still goes in (no new fields)', r.ok && r.results[0].ok);
r = as('staff', { action: 'myReports' });
let m0 = r.reports.find(x => x.id === 'EA-SSGT-P13-000412-aa'), m1 = r.reports.find(x => x.id === 'EA-SSGT-P13-000411-aa');
check('office: the sender gets the kind, the photos and the promised time; an old report looks as before', m0.jenis === 'simpan' && m0.pics === 1 && m0.promised === '2027-01-05 09:00' && m1.jenis === '' && !('promised' in m1), JSON.stringify([m0, m1]));
check('office: the picture never travels with the lists', !/GAMBAR-SKRIN/.test(JSON.stringify(r)) && !/GAMBAR-SKRIN/.test(JSON.stringify(as('owner', { action: 'adminProblems' }))));
r = as('owner', { action: 'laporGet', ref: 'EA-SSGT-P13-000412-aa' });
check('office: the Owner opens the report with its picture and facts', r.ok && r.snap === '390x844|<div>GAMBAR-SKRIN</div>' && r.red === 'Tidak dapat simpan' && r.report.jenis === 'simpan' && /Tutup hari/.test(r.report.facts), JSON.stringify(r).slice(0, 300));
check('office: Ibu Pejabat may open it; staff, clerk, manager and the sender himself may not', as('hq', { action: 'laporGet', ref: 'EA-SSGT-P13-000412-aa' }).ok && ['staff', 'staff2', 'clerk', 'mgr', 'ptan'].every(w => as(w, { action: 'laporGet', ref: 'EA-SSGT-P13-000412-aa' }).error === 'not_allowed'));
const foto = (w, o) => as(w, Object.assign({ action: 'foto', estate: 'SSGT', ref: 'EA-SSGT-P13-000412-aa', n: 1, kind: 'lapor', data: JPG }, o));
check('office: a photo goes only with a report he sent himself, two at most, a JPEG only', foto('staff2').error === 'not_allowed' && foto('ptan').error === 'not_your_estate' && foto('staff', { n: 3 }).error === 'bad_foto' && foto('staff', { ref: 'EA-SSGT-P13-000999-aa' }).error === 'foto_wait' && foto('staff', { data: Buffer.alloc(400, 9).toString('base64') }).error === 'bad_foto');
check('office: he sends it, once is enough', foto('staff').ok && foto('staff').dup === true && tabRows('FL_FOTO').length === 1 && Object.keys(drive.files).length === 1);
check('office: it lies in a folder of its own, not with the service pictures', Object.values(drive.folders).map(f => f.name).join() === 'E-Book gambar laporan', Object.values(drive.folders).map(f => f.name).join());
r = as('owner', { action: 'laporGet', ref: 'EA-SSGT-P13-000412-aa' });
check('office: the photo reads back the same, for the Owner', r.fotos.length === 1 && r.fotos[0].data === JPG);
check('office: not through the service pictures\' door, for anyone', as('owner', { action: 'fotoGet', estate: 'SSGT', ref: 'EA-SSGT-P13-000412-aa' }).fotos.length === 0 && as('staff2', { action: 'fotoGet', estate: 'SSGT', ref: 'EA-SSGT-P13-000412-aa' }).error === 'not_allowed');
check('office: a phone cannot write a picture row by itself', as('staff', { action: 'saveBatch', items: [{ tab: 'FL_FOTO', row: Object.assign({}, rep('x', 'SSGT').row, { id: 'FO-X', where: undefined, message: undefined, version: undefined, ref_id: 'EA-SSGT-P13-000412-aa', n: 2, kind: 'lapor', file_id: 'F' }) }] }).results[0].error === 'not_allowed');
const by = s => ctx.laporBy_(s);
check('office: the promised time is the next 9, 1 or 6 o\'clock at least an hour away, never a Sunday', by('2027-01-05 07:42') === '2027-01-05 09:00' && by('2027-01-05 08:30') === '2027-01-05 13:00' && by('2027-01-05 16:59') === '2027-01-05 18:00' && by('2027-01-05 17:30') === '2027-01-06 09:00' && by('2027-01-09 20:00') === '2027-01-11 09:00' && by('2027-01-10 08:00') === '2027-01-11 09:00' && by('2027-01-30 19:00') === '2027-02-01 09:00', [by('2027-01-05 07:42'), by('2027-01-09 20:00'), by('2027-01-30 19:00')].join());
check('office: a report kept on the phone with no signal is promised from the time it arrived', ctx.laporExtra_({ jenis: 'simpan', promised: '', received_at: '2027-01-05 10:00' }, {}).promised === '2027-01-05 13:00');
L.getSheetByName('APP_ERROR').rows.length = 1; L.getSheetByName('FL_FOTO').rows.length = 1; wipe();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], out = process.argv[2], book0 = book(), PORT = process.env.EB_PORT || '8765';
  async function open(who, o) {
    o = Object.assign({ est: 'SSGT', on: ['SSGT'] }, o || {});
    const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, deviceScaleFactor: o.s || 1, timezoneId: 'Asia/Kuala_Lumpur', colorScheme: o.dark ? 'dark' : 'light' }), p = await c.newPage(); p.on('pageerror', e => { if (!/contoh-ralat/.test(e.message)) errs.push(who + ': ' + e.message); });
    const log = { asks: [], sent: [], off: false, fail: '', fotos: [] }; p.log = log;
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => {
      const bd = rt.request().postData() || '{}', q = JSON.parse(bd); log.asks.push(q.action);
      if (log.off) return rt.abort();
      let r;
      if (q.action === 'foto') log.fotos.push(q);
      if (q.items && o.fake) { q.items.forEach(i => log.sent.push(i)); r = { ok: true, results: q.items.map(i => ({ ok: true, id: i.row.id })) }; }
      else if (q.items && log.fail) { r = { ok: true, results: q.items.map(i => i.tab === 'APP_ERROR' ? (log.sent.push(i), { ok: true, id: i.row.id }) : { ok: false, id: i.row.id, error: log.fail }) }; }
      else { if (q.items) q.items.forEach(i => log.sent.push(i)); wipe(); r = JSON.parse(ctx.doPost({ postData: { contents: bd } })); }
      if (r.sw || q.action === 'login' || q.action === 'switches') r.sw = Object.assign({ cleanFrom: '' }, r.sw, { testModeOff: true, live: Object.assign({ 'field-harvest': ['SSGT', 'PTAN', 'MELU'], 'baru:tiketdulu': ['SSGT'] }, o.help === false ? {} : { 'baru:bantuan': ['SSGT'] }, o.on.length ? { 'baru:lapor': o.on } : {}) });
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    const pin = who === 'owner' ? OWN : U[who].pin, ph = who === 'owner' ? 'P01' : U[who].phone;
    await p.goto('http://localhost:' + PORT + '/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); if (a.en) localStorage.setItem('ea.lang', JSON.stringify('en')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph, est: o.est, en: o.en });
    await p.reload(); await p.fill('#key', pin); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(800);
    await p.evaluate(() => EA.ui.closeSheet());
    return p;
  }
  const settle = async (p, ms) => { await p.clock.runFor(ms || 1500); await p.waitForTimeout(450); };
  const txt = async (p, s) => (await p.innerText(s)).replace(/\s+/g, ' ');
  const pic = async (p, n) => { if (out) await p.screenshot({ path: out + '/lp-' + n + '.png' }); };
  const fits = p => p.evaluate(() => { const s = document.querySelector('#lp'); return document.documentElement.scrollWidth <= innerWidth + 1 && s.scrollWidth <= s.clientWidth + 1; });
  const off = async (p, x) => { p.log.off = x; await p.context().setOffline(x); await p.waitForTimeout(100); };

  // ---- 1 · from the red message to sent, in two presses
  let p = await open('staff');
  await p.evaluate(() => { location.hash = 'field-harvest/close'; }); await settle(p);
  await p.evaluate(() => EA.ui.toast('Tidak dapat simpan: contoh', 'bad')); await p.waitForTimeout(150);
  check('LAPOR is on the red message, big enough for a thumb', await p.evaluate(() => { const x = document.querySelector('#toast .lp-btn'); const q = x.getBoundingClientRect(); return /LAPOR/i.test(x.innerText) && q.height >= 44 && q.right <= innerWidth && q.bottom <= innerHeight; }), await txt(p, '#toast'));
  await pic(p, '1-merah');
  await p.evaluate(() => EA.ui.toast('Disimpan')); await p.waitForTimeout(100);
  check('an ordinary message has no LAPOR', await p.locator('#toast .lp-btn').count() === 0);
  await p.evaluate(() => EA.ui.toast('Tidak dapat simpan: contoh', 'bad')); await p.clock.runFor(5000);
  check('the red message stays long enough to press (over 5 seconds), then goes', await p.isVisible('#toast .lp-btn')); await p.clock.runFor(4000);
  check('… and it goes by itself', !(await p.isVisible('#toast')));
  await p.evaluate(() => EA.ui.toast('Tidak dapat simpan: contoh', 'bad')); await p.waitForTimeout(100);
  await p.click('#toast .lp-btn'); await p.waitForSelector('#lp-send'); await p.waitForTimeout(400);
  let t = await txt(p, '#lp');
  check('the app adds the facts: screen, phone and version, waiting, the day, the error, signal', /Skrin Kerja Ladang › Tutup hari/.test(t) && new RegExp(U.staff.phone + ' · v').test(t) && /Menunggu 0/.test(t) && /Hari ini tiada chit di telefon, hari belum ditutup/.test(t) && /Ralat Tidak dapat simpan: contoh 07:41/.test(t) && /Isyarat ada/.test(t) && /skrin ini · \d+ KB/.test(t), t.slice(0, 420));
  check('four big buttons, the likely one already on; typing is optional', await p.locator('#lp .lp-pick button').count() === 4 && await txt(p, '#lp .lp-pick [aria-pressed=true]') === 'Tak boleh simpan' && /pilihan/.test(t));
  check('the picture is drawn small beside the facts, and nothing is wider than the phone', await p.locator('#lp-shot iframe').count() === 1 && await fits(p));
  await pic(p, '2-lapor');
  await p.click('#lp-send'); await settle(p); t = await txt(p, '#lp');
  let row = p.log.sent.filter(i => i.row.jenis).pop().row;
  check('sent: the report number and the promised time', /Laporan dihantar · L-\d+-\d{3}/.test(t) && /Jawapan sebelum 9:00 pagi, di sini dalam app/.test(t), t.slice(0, 200));
  await pic(p, '3-dihantar');
  check('it reached the office as one record: the screen, the kind, the facts, the promised time, the red message', row.where === 'lapor: Kerja Ladang › Tutup hari' && row.jenis === 'simpan' && /Skrin: /.test(row.facts) && row.promised === '2027-01-05 09:00' && row.stack === 'Tidak dapat simpan: contoh' && row.pics === 0 && row.estate === 'SSGT' && tabRows('APP_ERROR').some(x => x.id === row.id));
  check('the picture is words, about 10 KB: no script, no picture file, no link', /^390x844\|</.test(row.snap) && row.snap.length < 12000 && row.snap.length > 500 && !/<script|<img|<svg|https?:|on\w+=/i.test(row.snap) && /Tutup hari/i.test(row.snap), row.snap.length + ' ' + row.snap.slice(0, 160));
  check('the steps: Dihantar is done, the others are not', await p.locator('#lp .lp-steps .d').count() === 1);
  await p.click('#lp-home'); await p.waitForTimeout(100);
  check('back to the screen he was on', await p.locator('#lp-back').count() === 0 && await p.evaluate(() => location.hash) === '#field-harvest/close');

  // ---- 2 · what he was keying under it is still there
  await p.evaluate(() => EA.ui.openSheet('<h2>Borang contoh</h2><input id="zz" class="text-input"><p class="msg" id="zz-err" hidden></p>')); await p.fill('#zz', '123');
  await p.evaluate(() => { const m = document.querySelector('#zz-err'); m.textContent = 'Nombor tandan tidak betul'; m.hidden = false; }); await p.waitForTimeout(150);
  check('a red box inside a form has LAPOR too', await p.locator('#zz-err .lp-btn').count() === 1);
  await p.click('#zz-err .lp-btn'); await p.waitForSelector('#lp-send');
  check('the button does not get into the words of the report; "number" picks Nombor salah', await txt(p, '#lp .lp-red') === 'Nombor tandan tidak betul' && await txt(p, '#lp .lp-pick [aria-pressed=true]') === 'Nombor salah');
  await p.click('#lp-x'); await p.waitForTimeout(100);
  check('back: the form is still open with what he typed', await p.inputValue('#zz') === '123');
  await p.evaluate(() => { const m = document.querySelector('#zz-err'); m.textContent = 'Lain'; }); await p.waitForTimeout(150);
  check('a new message in the same box gets the button again, once', await p.locator('#zz-err .lp-btn').count() === 1);
  await p.evaluate(() => { document.querySelector('#zz-err').className = 'msg ok-msg'; document.querySelector('#zz-err').textContent = 'Baik'; }); await p.waitForTimeout(150);
  check('a green message has none', await p.locator('#zz-err .lp-btn').count() === 0);
  await p.evaluate(() => EA.ui.closeSheet());

  // ---- 3 · photos from the gallery
  const big = Buffer.from((await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 3000; c.height = 2200; const g = c.getContext('2d'), d = g.createImageData(3000, 2200); let s = 1; for (let i = 0; i < d.data.length; i++) { s = (s * 16807) % 2147483647; d.data[i] = i % 4 === 3 ? 255 : (s & 127) + ((i >> 12) & 127); } g.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', 0.92).split(',')[1]; })), 'base64');
  await p.evaluate(() => EA.lapor.open({ red: 'Tidak dapat hantar' })); await p.waitForSelector('#lp-file', { state: 'attached' });
  await p.setInputFiles('#lp-file', [{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: big }, { name: 'b.jpg', mimeType: 'image/jpeg', buffer: big }, { name: 'c.jpg', mimeType: 'image/jpeg', buffer: big }]);
  for (let i = 0; i < 100 && await p.locator('.lp-pic').count() < 2; i++) await p.waitForTimeout(100);
  t = await txt(p, '#lp');
  check('a photo over 2 MB is made small; the third is refused in plain words; the add button goes', big.length > 2 * 1048576 && await p.locator('.lp-pic').count() === 2 && /Paling banyak 2 gambar/.test(t) && !(await p.isVisible('#lp-add')) && /MB → \d+ KB/.test(t), (big.length / 1048576).toFixed(1) + ' MB ' + t.slice(-200));
  await p.click('.lp-pic [data-lx="1"]'); check('a photo can be taken off again', await p.locator('.lp-pic').count() === 1 && await p.isVisible('#lp-add'));
  await pic(p, '4-gambar');
  await p.fill('#lp-text', 'Contoh: butang tidak jalan'); await p.click('#lp-send'); await settle(p, 3000);
  for (let i = 0; i < 40 && p.log.fotos.length < 1; i++) await p.waitForTimeout(100); await p.waitForTimeout(500);
  row = p.log.sent.filter(i => i.row.jenis).pop().row;
  check('the report goes first, then its photo, under 250 KB', row.pics === 1 && row.jenis === 'hantar' && row.message === 'Contoh: butang tidak jalan' && p.log.fotos.length === 1 && p.log.fotos[0].ref === row.id && p.log.fotos[0].data.length * 0.75 < 250 * 1024 && p.log.asks.lastIndexOf('saveBatch') < p.log.asks.indexOf('foto'), p.log.fotos.map(f => Math.round(f.data.length * 0.75 / 1024) + ' KB').join());
  check('the photo is at the office and gone from the phone', tabRows('FL_FOTO').some(x => x.ref_id === row.id) && await p.evaluate(id => EA.foto.local(id).then(x => x.length), row.id) === 0 && await p.evaluate(() => EA.foto.waiting()) === 0);
  await p.click('#lp-home');

  // ---- 4 · no signal
  await off(p, true); p.log.fotos = [];
  await p.evaluate(() => EA.lapor.open({ red: 'Tidak dapat simpan' })); await p.setInputFiles('#lp-file', [{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: big }]);
  for (let i = 0; i < 100 && await p.locator('.lp-pic').count() < 1; i++) await p.waitForTimeout(100);
  await p.click('#lp-send'); await settle(p); t = await txt(p, '#lp');
  check('no signal: kept on the phone, says so, promises no time yet', /Laporan disimpan di telefon/.test(t) && /MENUNGGU ISYARAT/.test(t) && !/Jawapan sebelum/.test(t) && await p.locator('#lp .lp-steps .d').count() === 0 && await p.evaluate(() => EA.waitingMine()) === 1, t.slice(0, 240));
  await pic(p, '5-tiada-isyarat'); await p.click('#lp-home');
  const before = p.log.sent.length; await off(p, false); await p.clock.runFor(6000); for (let i = 0; i < 30 && (p.log.sent.length === before || !p.log.fotos.length); i++) { await p.clock.runFor(3000); await p.waitForTimeout(150); } await p.waitForTimeout(400);
  check('signal back: the report and its photo go by themselves', p.log.sent.length === before + 1 && p.log.fotos.length === 1 && await p.evaluate(() => EA.waitingMine() + EA.foto.waiting()) === 0, p.log.sent.length + ' ' + before + ' ' + p.log.fotos.length);

  // ---- 5 · the answer comes: a red dot, one line, the steps
  check('no dot while nothing is answered', await p.locator('#help-btn.dot').count() === 0 && await p.locator('#lp-new').count() === 0);
  const id1 = p.log.sent.filter(i => i.row.jenis)[0].row.id, id2 = p.log.sent.filter(i => i.row.jenis)[1].row.id;
  as('owner', { action: 'adminProblemState', state: 'answered', answer: 'Tekan MUAT, kemudian cuba lagi.', ids: [id1] }); as('owner', { action: 'adminProblemState', state: 'fixed', fixedIn: '1.999', ids: [id2] });
  p.log.asks = []; for (let i = 0; i < 68; i++) { await p.clock.runFor(15000); await p.waitForTimeout(p.log.asks.indexOf('myReports') >= 0 ? 60 : 15); } await p.waitForTimeout(300);
  check('the phone looks for an answer by itself, not more than once in a quarter of an hour', p.log.asks.filter(a => a === 'myReports').length >= 1 && p.log.asks.filter(a => a === 'myReports').length <= 2, p.log.asks.join());
  check('a red dot on ? and one line at the top of the screen', await p.locator('#help-btn.dot').count() === 1 && /Jawapan untuk laporan anda sudah ada · LIHAT/.test(await txt(p, '#lp-new')));
  await p.evaluate(() => window.scrollTo(0, 0)); await pic(p, '6-titik-merah');
  await p.click('#help-btn'); await p.waitForSelector('#bt-my');
  check('? has the question, the report, and Soalan & laporan saya', /TANYA SOALAN LAIN|Tanya soalan lain/i.test(await txt(p, '.bt-top')) && /Laporkan masalah/i.test(await txt(p, '.bt-top')) && /Soalan & laporan saya/i.test(await txt(p, '#bt-my')));
  await pic(p, '7-bantuan');
  await p.click('#bt-my'); await p.waitForSelector('#lp .lp-card'); await settle(p); t = await txt(p, '#lp');
  check('each report with its step: answered, fixed in which version, sent', await p.locator('#lp .lp-card').count() === 3 && /DIJAWAB/.test(t) && /Tekan MUAT, kemudian cuba lagi\./.test(t) && /DIBAIKI 1\.999/.test(t) && await p.locator('[data-lr="' + id2 + '"] .lp-steps .d').count() === 3 && await p.locator('[data-lr="' + id1 + '"] .lp-steps .d').count() === 2, t.slice(0, 500));
  check('Disahkan waits for Part 3: it is never shown as done', await p.locator('#lp .lp-steps span:last-child.d').count() === 0);
  await pic(p, '8-laporan-saya'); await p.click('#lp-x'); await p.evaluate(() => { EA.ui.closeSheet(); document.dispatchEvent(new CustomEvent('ea:sync')); }); await p.waitForTimeout(150);
  check('once read, the dot and the line are gone', await p.locator('#help-btn.dot').count() === 0 && await p.locator('#lp-new').count() === 0);

  // ---- 6 · the red "menunggu" mark opens its list
  await off(p, true);
  await p.evaluate(() => { const D = 864e5, now = Date.now(), q = []; const add = (n, tab, date, o, x) => { for (let i = 0; i < n; i++) q.push(Object.assign({ tab, savedAt: now - 2 * D, row: Object.assign({ id: 'Q' + q.length, date, estate: 'SSGT', keyed_by: EA.currentUser().code, keyed_at: date + ' 16:0' + (i % 10) }, o) }, x || {})); };
    add(3, 'FH_WORK', '2027-01-03'); add(2, 'FH_JOBDAY', '2027-01-03'); add(1, 'FH_DISPATCH', '2027-01-04'); add(113, 'FH_WORK', '2027-01-02', {}, { pr: 1 }); add(2, 'FH_WORK', '2027-01-04', { keyed_by: 'STF-LAIN' });
    localStorage.setItem('ea.queue', JSON.stringify(q)); localStorage.setItem('ea.refused', JSON.stringify([{ id: 'R1', tab: 'FH_WORK', date: '2027-01-01', error: 'day_closed', at: now, estate: 'SSGT', row: { keyed_at: '2027-01-01 17:00' } }])); document.dispatchEvent(new CustomEvent('ea:sync')); }); await p.waitForTimeout(200);
  t = await txt(p, '#wait-pill');
  check('the red mark counts what can go from here; the 113 practice records are named beside it', /^8 menunggu lebih 24 jam · 113 rekod Latihan/.test(t) && await p.evaluate(() => document.querySelector('#wait-pill').getAttribute('role')) === 'button', t);
  await p.click('#wait-pill'); await p.waitForSelector('#lp [data-lw]'); t = await txt(p, '#lp');
  check('by day, newest first, each with its reason', (await p.$$eval('#lp .lp-day', x => x.map(y => y.textContent))).join() === '4 Jan,3 Jan,2 Jan,1 Jan' && /1 rekod · DN lori 1 Tiada isyarat/.test(t) && /5 rekod · Kerja 3, Kerja hari itu 2/.test(t) && /Milik STF-LAIN\. Dihantar bila dia masuk/.test(t) && /Hari itu sudah ditutup/.test(t), t.slice(0, 700));
  check('the practice records say what they are and how to send them', /113 rekod · Kerja 113 Rekod Latihan \(bukan kerja sebenar\).*MASUK LATIHAN, HANTAR, kemudian KELUAR LATIHAN/.test(t));
  check('each has one button: HANTAR for his own, LAPOR for what sending cannot solve', (await p.$$eval('#lp [data-lb]', x => x.map(y => y.innerText.trim().toUpperCase()))).join() === 'HANTAR,LAPOR,HANTAR,LAPOR,LAPOR' && await fits(p), (await p.$$eval('#lp [data-lb]', x => x.map(y => y.innerText))).join());
  await pic(p, '9-menunggu');
  await p.click('#lp [data-lb="4"]'); await p.waitForSelector('#lp-send');
  check('LAPOR from the list carries the reason', /1 Jan · 1 rekod: Ditolak pejabat/.test(await txt(p, '#lp .lp-red')));
  await p.click('#lp-x'); await off(p, false);
  await p.evaluate(() => { localStorage.setItem('ea.queue', JSON.stringify(JSON.parse(localStorage.getItem('ea.queue')).filter(x => x.pr))); localStorage.removeItem('ea.refused'); document.dispatchEvent(new CustomEvent('ea:sync')); }); await p.waitForTimeout(150);
  t = await txt(p, '#wait-pill'); check('only practice records left: no red mark, and still one tap away', /^Semua dihantar · 113 rekod Latihan/.test(t) && await p.evaluate(() => /\bok\b/.test(document.querySelector('#wait-pill').className)), t);
  // records the office does not take cannot hold back the report about them
  await p.evaluate(() => { const q = []; for (let i = 0; i < 60; i++) q.push({ tab: 'FH_WORK', savedAt: Date.now() - 1000, row: { id: 'Z' + i, date: '2027-01-05', estate: 'SSGT', keyed_by: EA.currentUser().code, keyed_at: '2027-01-05 07:00' } }); localStorage.setItem('ea.queue', JSON.stringify(q)); });
  p.log.fail = 'not_allowed'; p.log.sent = []; await p.evaluate(() => EA.lapor.open({ red: 'Pejabat menolak' })); await p.click('#lp-send'); await settle(p, 2500);
  check('60 stuck records do not hold back the report about them; they stay on the phone', p.log.sent.filter(i => i.row.jenis).length === 1 && await p.evaluate(() => EA.waitingMine()) === 60, p.log.sent.length + ' ' + await p.evaluate(() => EA.waitingMine()));
  await p.click('#lp-home'); await p.click('#wait-pill'); await p.waitForSelector('#lp [data-lw]');
  check('the list then gives the office\'s own reason, and LAPOR', /Tugas anda tidak dibenarkan/.test(await txt(p, '#lp')) && /LAPOR/i.test(await txt(p, '#lp [data-lb="0"]')));
  p.log.fail = ''; await p.context().close();

  // ---- 7 · a screen with a PIN or the sending link is never kept; the ? book is about the screen under it
  p = await open('staff');
  await p.evaluate(() => EA.ui.openSheet('<h2>Tukar PIN</h2><input type="password" id="pw">')); await p.fill('#pw', '777123');
  check('a page with a PIN: no picture', await p.evaluate(() => EA.lapor.shot()) === ''); await p.evaluate(() => EA.ui.closeSheet());
  await p.evaluate(() => EA.ui.openSheet('<h2>Contoh</h2><p>Buka https://script.google.com/macros/s/RAHSIA/exec sekarang</p>'));
  const s1 = await p.evaluate(() => EA.lapor.shot()); check('a link is never in the picture', s1.length > 50 && !/RAHSIA|script\.google/.test(s1)); await p.evaluate(() => EA.ui.closeSheet());
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await settle(p); await p.click('#help-btn'); await p.waitForSelector('#bt-rep'); await p.click('#bt-rep'); await p.waitForSelector('#lp-send');
  t = await txt(p, '#lp'); check('from ?: about the screen under the book, no button chosen yet', /Skrin Kerja Ladang › Kerja/.test(t) && await p.locator('#lp .lp-pick [aria-pressed=true]').count() === 0);
  await p.click('#lp-send'); check('nothing chosen, nothing written: it asks for one of the four', /Tekan satu daripada empat butang/.test(await txt(p, '#lp-err')));
  await p.click('[data-lk="lain"]'); await p.click('#lp-send'); await settle(p); row = p.log.sent.filter(i => i.row.jenis).pop().row;
  check('one button and HANTAR is enough', row.jenis === 'lain' && row.message === 'Lain-lain' && !/bt-find/.test(row.snap)); await p.click('#lp-home');
  // a page that stops shows LAPOR on its red card
  await p.evaluate(() => { EA.ui.closeSheet(); EA.roomViews['field-harvest'].render = () => { throw new Error('contoh-ralat'); }; location.hash = 'field-harvest'; }); await p.waitForSelector('#err-back'); await p.waitForTimeout(150);
  check('a screen that cannot open has LAPOR on its red card', await p.locator('#room .msg .lp-btn').count() === 1); await p.context().close();

  // ---- 8 · Masalah, the Owner
  p = await open('owner', { on: [] }); await p.evaluate(() => { location.hash = 'admin/problems'; }); await p.waitForSelector('[data-pbv]'); await settle(p); await p.evaluate(() => { const b = document.querySelector('[data-all="1"]'); b.click(); }); await p.waitForTimeout(200);
  t = await txt(p, '#room'); check('no estate switched on: the Owner has it on his own login; Masalah shows the number, the kind and an answer button', /L-\d+-\d{3} Tak boleh simpan/.test(t) && await p.locator('.adm-pb.rep [data-pba]').count() > 0, t.slice(0, 300));
  await p.locator('[data-pbv="' + id2 + '"]').click(); await p.waitForSelector('#lp-big iframe'); await p.waitForTimeout(500); t = await txt(p, '#lp');
  check('he opens the report: the app\'s picture, the facts and the photo', /Tak boleh hantar/.test(t) && /Contoh: butang tidak jalan/.test(t) && await p.locator('#lp .lp-photo').count() === 1 && await p.locator('#lp .lp-facts dt').count() >= 5, t.slice(0, 300));
  if (out) await p.locator('#lp').screenshot({ path: out + '/lp-10-pemilik.png' });
  check('the picture is a closed frame: nothing in it can run', await p.getAttribute('#lp-big iframe', 'sandbox') === '');
  await p.evaluate(() => { const d = document.createElement('div'); document.body.appendChild(d); window.__x = 0; EA.lapor.draw(d, '390x844|<div onclick="top.__x=1"><img src=x onerror="top.__x=1"><script>top.__x=1<\/script><a href="javascript:1">Teks</a><meta http-equiv="refresh" content="0;url=https://x.y"></div>', 200); window.__f = d.querySelector('iframe').srcdoc.split('<body>')[1]; }); await p.waitForTimeout(300);
  check('a picture made to do harm is read down to plain words', await p.evaluate(() => window.__x === 0 && !/onclick|onerror|<img|<script|href|refresh/.test(window.__f) && /Teks/.test(window.__f)), await p.evaluate(() => window.__f)); await p.context().close();
  p = await open('staff2'); await p.evaluate(() => EA.lapor.mine()); await settle(p); check('another person sees none of these reports', await p.locator('#lp .lp-card').count() === 0 && /Belum ada laporan/.test(await txt(p, '#lp'))); await p.context().close();
  p = await open('staff', { help: false }); check('the ? opens with it, even where Bantuan is not on yet', await p.locator('#help-btn').count() === 1); await p.context().close();
  p = await open('staff', { en: true, dark: true, w: 360, h: 640 }); await p.evaluate(() => EA.lapor.open({ red: 'Could not save' })); await p.waitForTimeout(400); t = await txt(p, '#lp'); check('in English, dark, on a small phone', /Report a problem/.test(t) && /Cannot save/.test(t) && !/Tak boleh/.test(t) && await fits(p), t.slice(0, 200)); await pic(p, '11-en-dark'); await p.context().close();

  // ---- 9 · switch off = as before; a ticket is keyed and sent the same with the switch on and off
  async function key(on) {
    const q = await open('clerk', { on, fake: true }), r = {};
    r.home = await q.evaluate(() => document.querySelector('#home').innerHTML.replace(/\d\d:\d\d/g, 'HH:MM')); r.pill = await q.evaluate(() => document.querySelector('#wait-pill').outerHTML);
    await q.evaluate(() => { location.hash = 'field-harvest/ticket'; }); await q.waitForSelector('#tk-save'); await q.waitForTimeout(400);
    r.screen = await q.evaluate(() => document.querySelector('#room').innerHTML);
    await q.evaluate(() => EA.ui.toast('Contoh merah', 'bad')); r.toast = await q.evaluate(() => document.querySelector('#toast').outerHTML); await q.clock.runFor(3300); r.gone = await q.evaluate(() => document.querySelector('#toast').hidden); await q.clock.runFor(6000);
    await q.fill('#tk-do', '7599'); await q.waitForTimeout(200); await q.fill('#tk-no', '900077'); await q.fill('#tk-w1', '26200'); await q.fill('#tk-w2', '16170'); await q.click('#tk-time'); await q.click('#tk-save'); await q.waitForTimeout(400);
    if (await q.$('#gs-cancel')) { await q.click('#gs-cancel'); await q.waitForTimeout(200); }
    r.saved = await q.evaluate(() => { try { EA.save('FH_MUSTER', 'FH', 'SSGT', { chit: 'C1', worker_id: 'W1', task_code: 'HA', block: '01', lots: '1-1', muster: 'H' }); return JSON.stringify(Object.keys(JSON.parse(localStorage.getItem('ea.queue')).pop())); } catch (e) { return e.message; } });
    await q.evaluate(() => { EA.send && EA.send(); }); await q.clock.runFor(3000); await q.waitForTimeout(500);
    r.sent = q.log.sent.map(i => { const o = Object.assign({}, i.row); ['id', 'keyed_at'].forEach(k => delete o[k]); return i.tab + ' ' + JSON.stringify(o); });
    await q.evaluate(() => { EA.reportProblem(EA.currentUser(), 'SSGT'); }); await q.waitForTimeout(200); r.old = await q.locator('#pb-text').count(); r.lap = await q.locator('#lp-back').count(); r.btns = await q.locator('.lp-btn').count(); r.keys = await q.evaluate(() => Object.keys(localStorage).filter(k => /lapor/.test(k)).join());
    await q.context().close(); return r;
  }
  const A = await key(['SSGT']), Z = await key([]);
  check('switch off: no LAPOR on a red message, gone after 3 seconds as before; the old report page; nothing kept', !/lp-btn|has-lp/.test(Z.toast) && Z.gone && Z.old === 1 && Z.lap === 0 && Z.btns === 0 && Z.keys === '' && !/lp-|role=/.test(Z.pill), JSON.stringify([Z.toast, Z.gone, Z.old, Z.lap, Z.btns, Z.keys, Z.pill]));
  check('switch on: the button on the red message, the new page', /lp-btn/.test(A.toast) && !A.gone && A.old === 0 && A.lap === 1);
  check('the front page is the same with nothing waiting', A.home.length > 500 && A.home === Z.home);
  check('the ticket screen is the same with the switch on and off', A.screen.length > 500 && A.screen === Z.screen);
  check('the ticket and a chit line are saved and sent the same with the switch on and off', A.sent.length > 1 && /FH_TICKET /.test(A.sent.join('\n')) && /FH_MUSTER /.test(A.sent.join('\n')) && A.sent.join('\n') === Z.sent.join('\n') && A.saved === Z.saved, A.sent.join(' ').slice(0, 200));
  check('reports never touch the estate\'s book', book() === book0);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL crashed — ' + e.stack.slice(0, 700)); process.exit(1); });
