// E-Book test: Kawasan dulu di Ramp, the screens (Brief_Kawasan_Dulu_Di_Ramp v1.0, signed by YC Lee 25 Dec 2026).
// The ramp asks the area first and shows only its lots; the DN is saved under it; a ticket before its DN asks the clerk; the
// DN's area shows on the ticket; the bunch weight is judged by the area; Sugut's screens and "switch off" are as before.
// Made-up names and numbers only (Rule 8). The clock starts at Wed 20 Jan 2027.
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
const RD = Date, NOW0 = { t: RD.UTC(2027, 0, 20, 2, 0) };   // Wed 20 Jan 2027, 10:00 am in Sabah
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
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['yas', 'Staf Contoh', 'Staff', ['PTAN']], ['ria', 'Kerani Contoh', 'Clerk', ['PTAN', 'SSGT']], ['mgr', 'Pengurus Contoh', 'Manager', ['PTAN']], ['sug', 'Staf Sugut Contoh', 'Staff', ['SSGT']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM, o) => put('LIST_SVC', Object.assign({ id: 'LS' + (++seq), date: '2026-12-30', company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: '2026-12-30 09:00', status: 'active', reg_no: reg, kind: kind, model: 'Contoh', unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y', items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis minyak|Penapis udara|Gris', driver: 'Pemandu Contoh' }, o));


const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
const setSw = on => { props.SWITCHES = JSON.stringify({ live: { 'baru:kawasandulu': on ? ['PTAN'] : [], 'baru:tiketdulu': ['PTAN', 'SSGT'], 'field-harvest': ['PTAN', 'SSGT'] } }); clear(); };
let q = 0; const add = (tab, est, co, d, o) => put(tab, Object.assign({ id: tab + (++q), date: d, company: co, estate: est, keyed_by: 'X', keyed_at: d + ' 17:00', status: 'active' }, o));
[['W1', 'Penuai Satu'], ['W2', 'Penuai Dua']].forEach(x => add('LIST_PEOPLE', 'PTAN', 'SPLT', '2026-10-01', { worker_id: x[0], name: x[1], job: 'Harvester', active: 'Y' }));
const cut = (b, lot, co, n, est) => add('FH_WORK', est || 'PTAN', co, '2027-01-19', { worker_id: 'W1', task_code: 'HA', block: b, lot, bunches: n }), ramp = (b, lot, co, n, est) => add('FH_COLLECT', est || 'PTAN', co, '2027-01-19', { block: b, lot, bunches: n, cleared: 'Y' });
[['01', '1-1', 'SPLT', 100], ['T1', 'T1-1', 'PJSB', 70], ['A1', 'A1-1', '43AC', 40]].forEach(x => { cut(...x); ramp(...x); });
['SPLT', 'PJSB', '43AC'].forEach(c => ['2026-12', '2027-01'].forEach(m => add('LIST_BUDGET', 'PTAN', c, m + '-01', { month: m, budget_mt: 100, work_days: 26 })));   // as in the real book: each area has its budget
cut('01', '1-1', 'SPLT', 90, 'SSGT'); ramp('01', '1-1', 'SPLT', 90, 'SSGT');
// three December tickets of TKRS at 14 kg a bunch: its usual weight
[1, 2, 3].forEach(n => { const d = '2026-12-0' + n; add('FH_DISPATCH', 'PTAN', 'PJSB', d, { trip: 'OT' + n, dn_no: '50' + n, block: 'T1', bunches: 1000, lorry: 'SAA1' }); add('FH_TICKET', 'PTAN', 'PJSB', d, { ticket_no: '88' + n, trip: 'OT' + n, do_no: '50' + n, nett_mt: 14, nett_kg: 14000, bunches: 1000, abw_kg: 14, lorry: 'SAA1' }); });
const recs = (tab, f) => { const sh = L.getSheetByName(tab), h = sh ? sh.rows[0] : []; return (sh ? sh.rows.slice(1) : []).map(r => { const o = {}; h.forEach((c, i) => { o[c] = String(r[i] == null ? '' : r[i]); }); return o; }).filter(f || (() => true)); };

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(who, est) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { await rt.fulfill({ status: 200, contentType: 'application/json', body: ctx.doPost({ postData: { contents: rt.request().postData() || '{}' } }) }); });
    const k = key(who); await p.goto('http://localhost:8765/index.html');
    await p.evaluate(x => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(x[0])); localStorage.setItem('ea.estate', JSON.stringify(x[1])); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, [k.phone, est || 'PTAN']);
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await settle(p); return p;
  }
  const settle = async p => { for (let i = 0; i < 3; i++) { await p.clock.runFor(1500); await p.waitForTimeout(180); } };
  const go = async (p, h) => { await p.evaluate(x => { EA.ui.closeSheet(); location.hash = x; }, h); await settle(p); await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(80); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' '), send = async p => { await p.evaluate(() => EA.send()); await settle(p); };
  const narrow = p => p.evaluate(() => document.documentElement.scrollWidth <= 390), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v162-' + n + '.png' }); };
  const lots = p => p.locator('#cl-rows [data-row]').evaluateAll(l => l.map(x => x.dataset.row));

  setSw(false); let p = await open('yas'); await go(p, 'field-harvest/collect');
  check('switch off: the ramp opens as before, with every lot and no question', await p.locator('#cl-ask').count() === 0 && await p.locator('#cl-area').count() === 0 && (await lots(p)).length === 3 && /SIMPAN|Simpan/.test(await txt(p, '#cl-save')), JSON.stringify(await lots(p))); await p.context().close();

  setSw(true); p = await open('yas'); await go(p, 'field-harvest/collect'); let t = await txt(p);
  check('the ramp asks the area first: three buttons with company and bunches waiting; no lot yet', /Lori ini dari kawasan mana/.test(t) && await p.locator('[data-kd]').count() === 3 && /SPLT · ramp 100/.test(t) && /PJSB · ramp 70/.test(t) && /43AC · ramp 40/.test(t) && await p.locator('#cl-rows').count() === 0 && await p.locator('#cl-save').count() === 0 && await narrow(p), t.slice(0, 500)); await pic(p, 'tanya');
  check('there is no "mixed" button', !/campur(?!kan)/i.test((await p.locator('[data-kd]').allInnerTexts()).join(' ')));
  await p.click('[data-kd="TKRS"]'); await p.waitForTimeout(80);
  check('after the tap: only that area\'s lots, its band, and SAVE names it', (await lots(p)).join() === 'T1-1' && /TKRS · PJSB/.test(await txt(p, '.kd-band')) && /TKRS/.test(await txt(p, '#cl-save')));
  if (await p.locator('#cl-lorry-yes').getAttribute('aria-pressed') !== 'true') await p.click('#cl-lorry-yes');
  check('bunches by hand: only that area\'s blocks', (await p.locator('[data-dblock]').evaluateAll(l => l.map(x => x.dataset.dblock))).join() === 'T1,T2,T3,T4' && await narrow(p));
  await p.check('[data-lon="T1-1"]'); await p.fill('#cl-dn', '601'); await p.fill('#cl-lr', 'SAA1234'); await pic(p, 'tkrs');
  await p.click('#cl-area'); await p.click('[data-kd="PTAN"]'); await p.waitForTimeout(80);
  check('TUKAR to another area: only that area\'s fruit is counted for the lorry; the lorry\'s number stays', (await lots(p)).join() === '1-1' && /100/.test(await txt(p, '#cl-dtot')) && !/170/.test(await txt(p, '#cl-dtot')) && await p.inputValue('#cl-lr') === 'SAA1234');
  await p.click('#cl-area'); await p.click('[data-kd="TKRS"]'); await p.waitForTimeout(80); await p.check('[data-lon="T1-1"]'); await p.click('#cl-save'); await p.waitForTimeout(100); await send(p); t = await txt(p);
  const d = recs('FH_DISPATCH', x => x.dn_no === '601');
  check('the DN reaches the office under its area and company', d.length === 1 && d[0].area === 'TKRS' && d[0].company === 'PJSB' && d[0].bunches === '70', JSON.stringify(d));
  check('after saving: the other areas\' fruit is named, each needs its own lorry; the question is back', /Masih ada buah di ramp: Paitan 100 tandan, 43 Acres 40 tandan/.test(t) && await p.locator('[data-kd]').count() === 3, t.slice(0, 400)); await pic(p, 'baki');
  // correct the DN: opens in its own area
  const fix = p.locator('[data-dfix]'); if (await fix.count()) { await fix.first().click(); await p.waitForTimeout(100); check('CORRECT opens the DN in its own area', /TKRS · PJSB/.test(await txt(p, '.kd-band')) && await p.inputValue('#cl-dn') === '601'); await p.click('#cl-fixstop'); } else check('CORRECT opens the DN in its own area', false, 'no button');
  await p.context().close();

  // an older phone: a mixed DN already waiting to be sent
  p = await open('yas'); await p.evaluate(() => { [['02', 5], ['T2', 6]].forEach(x => EA.save('FH_DISPATCH', 'FH', 'PTAN', { date: EA.today(), block: x[0], trip: 'OLDMIX', dn_no: '699', bunches: String(x[1]), lorry: 'SAA2', mill: '', driver: '', ramp_cleared: '', note: '' })); }); await send(p);
  check('a mixed DN from an older phone: refused, the reason shown, and nothing stays stuck in the waiting list', !recs('FH_DISPATCH', x => x.trip === 'OLDMIX').length && await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').length) === 0 && /satu lori, satu kawasan/.test(await txt(p, 'body'))); await p.context().close();

  // the ticket
  const fill = async (p, no, dn, w1, w2) => { await p.fill('#tk-no', no); await p.fill('#tk-do', dn); await p.waitForTimeout(80); await p.fill('#tk-w1', w1); await p.fill('#tk-w2', w2); await p.click('#tk-time'); await settle(p); };
  p = await open('ria'); await go(p, 'field-harvest/ticket'); await fill(p, '9101', '601', '10000', '9020');
  check('the DN is keyed: the ticket takes its area, the clerk is not asked', /TKRS · PJSB dari DN/.test(await txt(p, '#tk-lots')) && await p.locator('#tk-lots [data-kd]').count() === 0, (await txt(p, '#tk-lots')).slice(0, 200));
  check('a usual bunch weight for that area: nothing red', await p.locator('#tk-abwarea').count() === 0, await txt(p, '#tk-sum'));
  await p.fill('#tk-nett', ''); await p.fill('#tk-w2', '9500'); await p.click('#tk-time'); await settle(p); t = await txt(p, '#tk-sum');
  check('7 kg a bunch against TKRS\'s own 14: red at once, and it can still be saved', /TKRS biasanya 14\.0 kg/.test(t) && await p.isEnabled('#tk-save'), t); await p.locator('#tk-sum').scrollIntoViewIfNeeded(); await pic(p, 'berat');
  await p.click('#tk-save'); await p.waitForTimeout(150); if (await p.$('#gs-cancel')) await p.click('#gs-cancel'); await send(p); let k = recs('FH_TICKET', x => x.ticket_no === '9101');
  check('the ticket is saved under TKRS and PJSB', k.length === 1 && k[0].area === 'TKRS' && k[0].company === 'PJSB', JSON.stringify(k));
  await go(p, ''); await go(p, 'field-harvest/ticket'); await fill(p, '9102', '777', '10000', '9440');
  check('no DN yet: the same three buttons', await p.locator('#tk-lots [data-kd]').count() === 3 && await narrow(p)); await p.locator('#tk-askarea').scrollIntoViewIfNeeded(); await pic(p, 'tiket');
  await p.click('#tk-save'); await p.waitForTimeout(100); check('it is not saved before the area is picked', /Pilih kawasan lori ini/.test(await txt(p, '#sheet')) && !recs('FH_TICKET', x => x.ticket_no === '9102').length); await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(80);
  await p.click('#tk-lots [data-kd="43AC"]'); await p.click('#tk-save'); await p.waitForTimeout(150); if (await p.$('#gs-cancel')) await p.click('#gs-cancel'); await send(p); k = recs('FH_TICKET', x => x.ticket_no === '9102');
  check('picked: saved under 43 Acres, waiting for its DN', k.length === 1 && k[0].area === '43AC' && k[0].company === '43AC' && !k[0].trip, JSON.stringify(k)); await p.context().close();

  // a DN of another area arrives
  p = await open('yas'); await go(p, 'field-harvest/collect'); await p.click('[data-kd="PTAN"]'); await p.waitForTimeout(80); if (await p.locator('#cl-lorry-yes').getAttribute('aria-pressed') !== 'true') await p.click('#cl-lorry-yes');
  await p.check('[data-lon="1-1"]'); await p.fill('#cl-dn', '777'); await p.fill('#cl-lr', 'SAA9'); await p.click('#cl-save'); await p.waitForTimeout(100); await send(p); await p.context().close(); p = await open('yas'); t = await txt(p, '#home');
  check('Hari ini says "Kawasan tidak sama · DN 777" to the staff', /Kawasan tidak sama · DN 777/.test(t), t.slice(0, 500)); await p.context().close();

  p = await open('sug', 'SSGT'); await go(p, 'field-harvest/collect'); check('Sugut: no question, the ramp as before', await p.locator('#cl-ask').count() === 0 && await p.locator('.kd-band').count() === 0 && (await lots(p)).join() === '1-1'); await p.context().close();
  check('no page errors', !errs.length, errs.join(' | ').slice(0, 300)); await b.close();
})().catch(e => { console.log('FAIL v162 (error) — ' + e.message.slice(0, 600)); process.exitCode = 1; process.exit(1); });
