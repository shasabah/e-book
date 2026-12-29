// E-Book test: Laporan kemajuan bulanan, new style (rooms/field/progress.js; lkb_, lkbApprove_, lkbAll_ in the office).
// Brief_Laporan_Kemajuan_Bulanan v1.0, signed by YC Lee 25 Dec 2026 1:53 pm.
// - Every figure is added up from the records; what E-Book does not hold is null, never a guess.
// - The weak point is picked by rule from crop, work, workers and vehicles; cost is never picked.
// - A focus with no figure is refused; the app never invents an action; LULUS waits for the checks, the focus lines, last
//   month's promises and the comment; the one who checked never approves; an approved month does not change by itself.
// - Daily key-in, the forms, the piece rate form and pay are untouched. No worker name goes out with the report.
// Made-up names, machines and numbers only (Rule 8). The clock starts at Wed 3 Feb 2027.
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
[['stf', 'Staf Contoh', 'Staff', ['SSGT']], ['clk', 'Kerani Contoh', 'Clerk', ['SSGT']], ['mgr', 'Pengurus Contoh', 'Manager', ['SSGT', 'PTAN']], ['hq', 'Pejabat Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['wrk', 'Pekerja Contoh', 'Worker', ['SSGT']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM, o) => put('LIST_SVC', Object.assign({ id: 'LS' + (++seq), date: '2026-12-30', company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: '2026-12-30 09:00', status: 'active', reg_no: reg, kind: kind, model: 'Contoh', unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y', items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis minyak|Penapis udara|Gris', driver: 'Pemandu Contoh' }, o));

const std = (est, id, d, o) => Object.assign({ id, date: d, company: 'SPLT', estate: est, keyed_by: 'X', keyed_at: d + ' 17:00', status: 'active' }, o);
let q = 0; const add = (tab, est, d, o) => put(tab, std(est, tab + (++q), d, o));
[['2026-12', 90], ['2027-01', 100], ['2027-02', 80]].forEach(x => add('LIST_BUDGET', 'SSGT', x[0] + '-01', { month: x[0], budget_mt: x[1], work_days: 26 }));
[['T0', '2026-01-10', 55], ['T9', '2026-12-12', 81], ['T1', '2027-01-08', 30], ['T2', '2027-01-15', 20], ['T3', '2027-01-20', 10], ['T4', '2027-01-25', 2]].forEach((x, i) => add('FH_TICKET', 'SSGT', x[1], Object.assign({ ticket_no: x[0], nett_mt: x[2], bunches: x[2] * 50 }, x[0] === 'T1' ? { rej_ur: 30, rej_emp: 10, rej_rott: 20 } : {})));
[['T1', '01', 30], ['T2', '02', 20], ['T3', '03', 10]].forEach(x => add('FH_TICKET_BLOCK', 'SSGT', '2027-01-08', { ticket_no: x[0], block: x[1], mt: x[2] }));
[['W1', '2026-12-30', '1-1'], ['W1', '2027-01-08', '1-1'], ['W2', '2027-01-08', '1-1'], ['W1', '2027-01-09', '1-1'], ['W1', '2027-01-20', '1-1'], ['W1', '2027-01-02', '3-1'], ['W1', '2027-01-18', '3-1']].forEach(x => add('FH_WORK', 'SSGT', x[1], { worker_id: x[0], task_code: 'HA', block: '0' + x[2][0], lot: x[2], bunches: 50 }));
add('FH_WORK', 'SSGT', '2027-01-11', { worker_id: 'W3', task_code: 'CPS', block: '01', qty: 1.5, unit: 'Ha' }); add('FH_WORK', 'SSGT', '2027-01-12', { worker_id: 'W3', task_code: 'CPS', block: '01', qty: 2.5, unit: 'Ha' }); add('FH_WORK', 'SSGT', '2027-01-12', { worker_id: 'W3', task_code: 'LF', block: '01', qty: 620, unit: 'kg' });
[['CPS', '01', 33], ['MAN', '02', 30]].forEach(x => add('LIST_PROGRAMME', 'SSGT', '2026-12-01', { year: 2027, task_code: x[0], block: x[1], month: '2027-01', ha: x[2] }));
add('FH_JOBDAY', 'SSGT', '2027-01-12', { task_code: 'CPS', block: '01', qty: 33, unit: 'Ha' }); add('FH_JOBDAY', 'SSGT', '2027-01-13', { task_code: 'MAN', block: '02', qty: 12, unit: 'Ha', bags: 60 });
['H', 'H', 'H', 'A'].forEach((m, i) => add('FH_MUSTER', 'SSGT', '2027-01-1' + i, { worker_id: 'W' + (i + 1), muster: m, task_code: 'HA' }));
['W', 'W', 'B', 'B', 'W', 'W', 'B', 'B', 'W', 'W'].forEach((st, i) => add('FH_MACHDAY', 'SSGT', '2027-01-' + (11 + i), { reg_no: 'BH1', kind: 'backhoe', state: st }));
add('FH_WORK', 'SSGT', '2027-01-11', { worker_id: 'W4', task_code: 'OPR', machine: 'BH1', hours: 24 });
[['W1', 'Penuai Rahsia', 'Harvester'], ['W2', 'Dua Rahsia', 'Harvester'], ['W3', 'Tiga Rahsia', 'Maintenance']].forEach(x => add('LIST_PEOPLE', 'SSGT', '2026-10-01', { worker_id: x[0], name: x[1], job: x[2], active: 'Y' }));
add('WORKER_LOG', 'SSGT', '2027-01-05', { worker_id: 'W3', kind: 'new', day: '2027-01-05' });
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone })); props.SWITCHES = props.SWITCHES || '';
add('FH_MEET', 'SSGT', '2027-01-08', { week: '2027-01-04', kind: 'act', ref: 'L:upkeep', text: 'Tambah dua orang tabur baja', who: U.stf.code, due: '2027-01-20' });
let S = 0;
const sav = (who, f, est, extra, d) => { const x = post(Object.assign({ action: 'saveBatch', items: [{ tab: 'FH_FORMCHECK', row: Object.assign({ id: 'LK' + (++S), date: d || '2027-02-03', company: 'SPLT', estate: est || 'SSGT', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S % 60).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '', month: '2027-01', note: '' }, f) }] }, key(who), extra)); return x.ok && x.results && x.results[0].ok ? 'ok' : x.results && x.results[0] ? x.results[0].error : x.error; };
const rep = (who, m, est, extra) => post(Object.assign({ action: 'lkb', estate: est || 'SSGT', month: m || '2027-01' }, key(who), extra)), lulus = (who, extra) => post(Object.assign({ action: 'lkbApprove', estate: 'SSGT', month: '2027-01' }, key(who), extra));
const day = (...d) => { NOW0.t = RD.UTC(...d); clear(); };

let a = rep('mgr'), o = a.fig;
check('crop: tickets, the budget, the same month last year, the year', a.ok && o.mt === 62 && o.bud === 100 && o.ly === 55 && o.ytd === 62 && o.open === false, JSON.stringify(o).slice(0, 300));
check('by block; tonnes on a ticket with no block are said, not spread', o.blocks.find(b => b.b === '01').mt === 30 && o.noblock === 2);
check('round: gaps of each lot; days next to each other are one pass', o.blocks.find(b => b.b === '01').avg === 10 && o.blocks.find(b => b.b === '03').avg === 16 && o.blocks.find(b => b.b === '03').max === 16, JSON.stringify(o.blocks));
check('quality: rejected over the bunches of graded tickets only', o.rej === 4 && o.rejs.rott === 20 && o.lf === 620, o.rej + '');
check('workers: need from the budget, harvesters a day, output, attendance, joiners', o.need === 3 && o.attend === 75 && o.md === 6 && o.log['new'] === 1 && o.out.find(x => x.task === 'CPS').per === 2, JSON.stringify([o.need, o.gang, o.md, o.attend, o.log, o.out]));
check('upkeep against the programme; a job done in full does not hide one that is late', o.jobsPlan.find(j => j.task === 'CPS').pct === 100 && o.jobsPlan.find(j => j.task === 'MAN').pct === 40 && o.upkeep === 71 && o.man.find(x => x.b === '02').bags === 60, JSON.stringify(o.jobsPlan) + o.upkeep);
const bh = o.mach[0];
check('vehicles: days down, available, used, a repeat breakdown', bh.b === 4 && bh.avail === 60 && bh.runs === 2 && bh.again === true && bh.use === 50, JSON.stringify(bh));
check('the two months before are sent for the trend', a.prev.length === 2 && a.prev[1].mt === 81 && a.prev[1].bud === 90);
check('the weak points: three, from the four areas, the furthest behind first', a.top.length === 3 && a.top.join() === '4,5,6' && a.weak[5].task === 'MAN' && a.weak[2].short === 38 && a.weak[3].b === '03' && a.weak[6].reg === 'BH1', JSON.stringify([a.top, a.weak]));
check('a target not set is not invented: no rejection limit, so no red for it', a.weak[3].k === 'round' && !a.targets.REJ);
check('no worker name goes out with the report', !/Rahsia/.test(JSON.stringify(a)));
check('the weekly meeting\'s action is offered; a page with none stays empty', a.meet[5].text === 'Tambah dua orang tabur baja' && a.meet[5].whoN === 'Staf Contoh' && !a.meet[6]);
check('a worker\'s login gets nothing; another estate is refused', rep('wrk').ok === false && rep('stf', '2027-01', 'PTAN').error === 'not_your_estate');

// what people say
const tick = (who, p, r, n) => sav(who, { form: 'LK|P' + p, kind: 'tick', result: r, note: n || '' }), foc = (who, p, o) => sav(who, Object.assign({ form: 'LK|K' + p, kind: 'focus', note: 'Siapkan', result: '30 Ha', who: U.stf.code, due: '2027-02-20' }, o));
check('LULUS waits for the clerk\'s check', a.gap === 'lk_ticks' && lulus('mgr').error === 'lk_ticks');
check('only the clerk checks a page; "different" needs a word on what', tick('stf', 1, 'same') === 'not_allowed' && tick('mgr', 1, 'same') === 'not_allowed' && tick('clk', 1, 'diff') === 'lk_note' && tick('clk', 7, 'same') === 'bad_form' && tick('clk', 1, 'diff', 'Hektar lain') === 'ok');
[2, 3, 4, 5, 6].forEach(p => tick('clk', p, 'same'));
check('then for a focus on each weak point', rep('mgr').gap === 'lk_need_focus');
check('a focus with no figure is refused, and one with no name or date', foc('mgr', 5, { result: 'tingkatkan' }) === 'lk_target' && foc('mgr', 5, { who: '' }) === 'lk_focus' && foc('mgr', 5, { due: '' }) === 'lk_focus' && foc('clk', 5) === 'not_allowed' && foc('stf', 5) === 'not_allowed');
a.top.forEach(p => foc('mgr', p));
check('then for the manager\'s comment', rep('mgr').gap === 'lk_comment' && sav('mgr', { form: 'LK', kind: 'comment', note: '' }) === 'lk_comment' && sav('mgr', { form: 'LK', kind: 'comment', result: 'yes', note: 'Hujan 14 hari' }) === 'ok' && rep('mgr').gap === '', rep('mgr').gap);
check('no phone writes an approval by itself, and the clerk cannot approve', sav('mgr', { form: 'LK', kind: 'approved', result: 1, snap: '{}' }) === 'not_allowed' && sav('own', { form: 'LK', kind: 'approved', result: 1 }) === 'not_allowed' && lulus('clk').error === 'not_allowed' && lulus('hq').error === 'not_allowed');
check('targets: the manager sets the output, HQ the limits and the wage line', sav('mgr', { form: 'LK|T|HA', kind: 'target', result: 12 }) === 'ok' && sav('mgr', { form: 'LK|T|WAGE', kind: 'target', result: 1 }) === 'not_allowed' && sav('hq', { form: 'LK|T|WAGE', kind: 'target', result: 1234 }) === 'ok' && sav('hq', { form: 'LK|T|REJ', kind: 'target', result: 2 }) === 'ok' && sav('clk', { form: 'LK|T|REJ', kind: 'target', result: 2 }) === 'not_allowed');
a = rep('mgr'); check('a target carries who set it and when, and now counts for the weak point', a.targets.REJ.v === 2 && a.targets.REJ.by === 'Pejabat Contoh' && !!a.targets.REJ.at && a.weak[3].k === 'rej', JSON.stringify(a.weak[3]));
check('the wage line is money: the staff is not sent it', !rep('stf').targets.WAGE && rep('hq').targets.WAGE.v === 1234 && !rep('hq', '2026-12').targets.WAGE);
a.top.forEach(p => { if (!a.focus['K' + p]) foc('mgr', p); });
const nF = rowsOf('FH_WORK') + rowsOf('FH_TICKET') + rowsOf('FH_MUSTER') + rowsOf('FH_JOBDAY');
let v = lulus('mgr');
check('LULUS: version 1, by the manager, with the month\'s figures kept', v.ok && v.ver === 1 && v.approved.by === 'Pengurus Contoh' && v.snap.fig.mt === 62 && !v.changed.length && !v.snap.targets.WAGE, JSON.stringify(v).slice(0, 200));
check('a second LULUS with nothing changed is refused', lulus('mgr').error === 'lk_done');
add('FH_TICKET', 'SSGT', '2027-01-29', { ticket_no: 'T5', nett_mt: 5, bunches: 250 });
v = rep('hq'); check('a later record does not change the approved month: it shows as a change', v.snap.fig.mt === 62 && v.fig.mt === 67 && v.changed.some(c => c[0] === 'mt' && c[1] === 62 && c[2] === 67), JSON.stringify(v.changed));
v = lulus('mgr'); check('approved again: version 2, and version 1 stays in the book', v.ok && v.ver === 2 && v.snap.fig.mt === 67 && L.getSheetByName('FH_FORMCHECK').rows.filter(x => x.includes('approved')).length === 2);
check('nothing of the daily records was touched', rowsOf('FH_WORK') + rowsOf('FH_TICKET') + rowsOf('FH_MUSTER') + rowsOf('FH_JOBDAY') === nF + 1);
check('the forms and the piece rate form do not see these rows', (() => { const f = post(Object.assign({ action: 'forms', estate: 'SSGT', month: '2027-01' }, key('clk'))), k = post(Object.assign({ action: 'kadar', estate: 'SSGT', month: '2027-01' }, key('clk'))); return f.ok && !JSON.stringify(f).includes('LK') && k.ok && !k.checked && !k.approved; })());
// forecast
const fc = (who, b, n, how, m) => sav(who, { form: 'LK|F|' + b, kind: 'forecast', result: n, note: how, month: m || '2027-02' });
check('forecast: the staff in charge, an MT and how he got it, inside its days', fc('stf', '01', 28, 'tandan') === 'ok' && fc('stf', '01', 28, '') === 'lk_forecast' && fc('stf', '01', 0, 'tandan') === 'lk_forecast' && fc('stf', '01', 28, 'tandan', '2027-03') === 'lk_when' && fc('clk', '01', 28, 'tandan') === 'not_allowed' && rep('mgr').fcNext['01'].v === 28);
// next month: promises
day(2027, 2, 2, 2, 0);
add('FH_TICKET', 'SSGT', '2027-02-10', { ticket_no: 'T6', nett_mt: 40, bunches: 2000 });
v = rep('mgr', '2027-02'); check('next month opens with last month\'s promises and its own forecast', Object.keys(v.promises).length >= 3 && v.promises.K5.r === '30 Ha' && v.fc['01'].v === 28 && v.targets.REJ.v === 2);
check('a promise is answered by the manager only', sav('clk', { form: 'LK|J5', kind: 'promise', result: 'met', month: '2027-02' }) === 'not_allowed' && sav('mgr', { form: 'LK|J5', kind: 'promise', result: 'not', month: '2027-02' }) === 'ok' && rep('mgr', '2027-02').promise.J5.r === 'not');
const td = (who) => post(Object.assign({ action: 'todo', estate: 'SSGT' }, key(who))).items.filter(x => /^K[A-Z]:/.test(x.id));
check('no line on Perlu tindakan before the switch is on', !td('clk').length && !td('mgr').length);
props.SWITCHES = JSON.stringify(Object.assign(JSON.parse(props.SWITCHES || '{}'), { live: { 'baru:kemajuan': ['SSGT'] } })); clear();
check('switch on: the clerk has the check, the manager the approval; the Owner nothing yet', td('clk')[0].id === 'KC:2027-02' && td('mgr')[0].id === 'KM:2027-02' && !td('own').length, JSON.stringify(td('clk')));
day(2027, 2, 9, 2, 0); check('after the 8th the Owner hears it is late', td('own')[0].id === 'KO:2027-02');
day(2027, 2, 26, 2, 0); check('in the last week the staff is asked for the forecast', td('stf').some(x => x.id === 'KF:2027-04'));
day(2027, 1, 3, 2, 0);
// group page
v = post(Object.assign({ action: 'lkbAll', estate: 'SSGT', month: '2027-01' }, key('mgr')));
check('all estates: figures side by side; an estate with no records is shown and not ranked', v.ok && v.list.length === 4 && v.list.find(x => x.e === 'SSGT').pct === 67 && !v.list.find(x => x.e === 'PTAN').rank && post(Object.assign({ action: 'lkbAll', estate: 'SSGT', month: '2027-01' }, key('clk'))).error === 'not_allowed', JSON.stringify(v).slice(0, 300));
// Latihan
const LT = { latihan: 1 }; v = rep('clk', '2027-01', 'SSGT', LT);
check('Latihan: a made-up month, every hand with one login, the real book untouched', v.ok && v.demo === true && v.fig.mt === 199.4 && v.can.mgr && v.can.tick && (() => { const n = rowsOf('FH_FORMCHECK'); return sav('clk', { form: 'LK|P1', kind: 'tick', result: 'same' }, 'SSGT', LT) === 'ok' && rowsOf('FH_FORMCHECK') === n; })(), JSON.stringify(v).slice(0, 200));

// ---------- the phone ----------
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(who, o) {
    o = o || {}; const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}', out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (out.sw) out.sw.live = Object.assign({}, out.sw.live, { 'baru:kemajuan': o.off ? [] : ['SSGT'], 'field-harvest': ['SSGT'], 'baru:kertas': ['SSGT'] }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who); await p.goto('http://localhost:8765/index.html');
    await p.evaluate(x => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(x)); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, k.phone);
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(1500); await p.waitForTimeout(400); return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); }, txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' '), go = async p => { await p.evaluate(() => { location.hash = 'field-harvest/progress'; }); await p.waitForTimeout(150); await settle(p); };
  const narrow = p => p.evaluate(() => document.documentElement.scrollWidth <= 390), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v160-' + n + '.png', fullPage: true }); };
  let t, p = await open('mgr', { off: true }); await go(p);
  check('switch off: the page does not open', await p.locator('#room .lk').count() === 0); await p.context().close();

  p = await open('mgr'); await p.evaluate(() => EA.homePane('laporan')); await p.waitForTimeout(200); await p.click('#lp-prog'); await settle(p); t = await txt(p);
  check('Laporan opens it on last month, approved, with what changed since', /Januari 2027/.test(t) && /Diluluskan · versi 2/.test(t) && await narrow(p), t.slice(0, 300)); await pic(p, 'p1');
  check('page 1: ten figures, three weak points, the directions, the comment; cost is only a status', await p.locator('.lk-kp > div').count() === 10 && await p.locator('.lk-go').count() === 3 && /Hujan 14 hari/.test(t) && /belum/.test(t));
  for (const n of [2, 3, 4, 5, 6, 7, 8]) { await p.click('.lk-pgs [data-pg="' + n + '"]'); await p.waitForTimeout(60); if (!(await narrow(p))) check('page ' + n + ' fits the phone', false); if (n < 7) await pic(p, 'p' + n); }
  check('every page opens and none is wider than the phone', true);
  await p.click('.lk-pgs [data-pg="4"]'); t = await txt(p); check('workers\' page: no name, no ringgit', !/Rahsia/.test(t) && !/1,?234/.test(t) && /Tunggu upah tuai/.test(t));
  await p.click('.lk-pgs [data-pg="9"]'); await settle(p); check('the group page: estates by name', /Sugut/.test(await txt(p, '.lk-pg')) && /Paitan/.test(await txt(p, '.lk-pg')) && /Kedudukan/.test(await txt(p, '.lk-pg'))); await pic(p, 'pk');
  await p.click('#lk-print'); await p.waitForTimeout(200); check('the paper: six pages, the three signing lines, the version', await p.locator('#pvw-paper .lk-prn').count() === 6 && /Diluluskan: Pengurus/.test(await txt(p, '#pvw-paper')) && /versi 2/.test(await txt(p, '#pvw-paper')) && await p.locator('#pvw-paper button').count() === 0);
  if (process.argv[2]) { await p.setViewportSize({ width: 1250, height: 900 }); await p.waitForTimeout(100); await p.screenshot({ path: process.argv[2] + '/v160-paper.png' }); } await p.context().close();

  // a fresh month on the phone, from the check to LULUS: February, seen on 2 March
  day(2027, 2, 2, 2, 0);
  p = await open('clk'); await go(p); check('the clerk: the check, no focus and no LULUS', await p.locator('[data-same]').count() === 1 && await p.locator('[data-lulus]').count() === 0 && await p.locator('[data-ed^="K"]').count() === 0);
  await p.click('[data-ed="X"]'); await p.click('[data-xs]'); check('BEZA asks what is different', /Tulis apa yang beza/.test(await p.innerText('#lk-err')));
  await p.fill('#lk-x', 'Hujan 2 mm'); await p.click('[data-xs]'); for (const n of [2, 3, 4, 5, 6]) { await p.click('.lk-pgs [data-pg="' + n + '"]'); await p.click('[data-same]'); await p.waitForTimeout(40); }
  await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('her marks reach the office', Object.keys(rep('mgr', '2027-02').tick).length === 6 && rep('mgr', '2027-02').tick.P1.note === 'Hujan 2 mm', JSON.stringify(rep('mgr', '2027-02').tick)); await p.context().close();
  p = await open('mgr'); await go(p); const ft = rep('mgr', '2027-02');
  check('the manager sees what still stops LULUS', await p.locator('[data-lulus]').isDisabled());
  for (const n of ft.top) { await p.click('.lk-pgs [data-pg="' + n + '"]'); await p.waitForTimeout(60); await p.click('[data-ed="K' + n + '"]'); await p.fill('#lk-t', 'Siapkan kerja'); await p.fill('#lk-r', 'cepat'); await p.selectOption('#lk-w', U.stf.code); await p.fill('#lk-d', '2027-03-20'); await p.click('[data-fs]'); if (n === ft.top[0]) { check('a target with no figure is stopped on the phone, and what he typed stays', /mesti ada angka/.test(await p.innerText('#lk-err')) && await p.inputValue('#lk-t') === 'Siapkan kerja'); await pic(p, 'focus'); } await p.fill('#lk-r', '45 MT'); await p.click('[data-fs]'); await p.waitForTimeout(60); }
  await p.click('.lk-pgs [data-pg="1"]'); while (await p.locator('.lk-pr .lk-two:not(:has([aria-pressed="true"])) [data-jm]').count()) { await p.locator('.lk-pr .lk-two:not(:has([aria-pressed="true"])) [data-jm]').first().click(); await p.waitForTimeout(60); }
  await p.click('[data-ed="C"]'); await p.fill('#lk-c', 'Bulan pendek.'); await p.click('[data-cs]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('all said: LULUS opens', !(await p.locator('[data-lulus]').isDisabled()), await txt(p)); await p.click('[data-lulus]'); await settle(p); await settle(p);
  check('LULUS from the phone', rep('hq', '2027-02').ver === 1 && /Diluluskan · versi 1/.test(await txt(p)), (await txt(p)).slice(0, 300)); await p.context().close();

  day(2027, 1, 3, 2, 0); p = await open('stf'); await go(p); await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(100); t = await txt(p);   // the app's own morning question about late work is put away first
  check('the staff in charge sees the forecast only', await p.locator('#lk-fc').count() === 1 && await p.locator('.lk-pgs').count() === 0); await p.locator('[data-fc]').nth(1).fill('33'); await p.click('[data-how="tandan"]'); check('what he typed stays when he taps how', await p.locator('[data-fc]').nth(1).inputValue() === '33'); await p.click('[data-fcs]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('his forecast reaches the office', Object.keys(rep('mgr').fcNext).length >= 1 && Object.values(rep('mgr').fcNext).some(x => x.v === 33), JSON.stringify(rep('mgr').fcNext)); await pic(p, 'fc'); await p.context().close();
  check('no page error', !errs.length, errs.join(' | ').slice(0, 300)); await b.close();
})();
