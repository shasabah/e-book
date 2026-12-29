// E-Book test: Servis kenderaan Part A, second half (audit, the Owner's lines, Monday's reminder, the five ticks) and
// Senarai jentera (core/machines.js; machRows_, machRead_, machAction_ in the office).
// Brief_Servis_Kenderaan v1.0 and Brief_Senarai_Jentera v1.0, both signed by YC Lee 25 Dec 2026.
// - Nothing changes before the Owner's LULUS; the one who asks never approves; a duplicate number is refused.
// - A machine with a waiting service is blocked, at the asking and again at the approval.
// - A period move goes back by itself; the service history goes with the machine and old records keep their estate.
// - The auditor only looks and marks her own check. An estate's service switch needs five of five ticks.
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
let TICK = 0;   // the clock moves a little at each look, as a real one does: the office's cache mark never repeats
const RD = Date, NOW0 = { t: RD.UTC(2027, 1, 3, 2, 0) };   // Wed 3 Feb 2027, 10:00 am in Sabah
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t + (TICK++ % 50000); } }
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
[['kp', 'Penjaga Contoh', 'Worker', ['KWNN']], ['kp2', 'Penjaga Dua', 'Staff', ['KWNN']], ['liew', 'Pengesah Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['stf', 'Staf Sugut', 'Staff', ['SSGT']], ['clk', 'Kerani Contoh', 'Clerk', ['KWNN']], ['aud', 'Audit Contoh', 'Manager', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['hq', 'Pejabat Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['mgr', 'Pengurus Contoh', 'Manager', ['KWNN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM, o) => put('LIST_SVC', Object.assign({ id: 'LS' + (++seq), date: '2026-12-30', company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: '2026-12-30 09:00', status: 'active', reg_no: reg, kind: kind, model: 'Contoh', unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y', items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis minyak|Penapis udara|Gris', driver: 'Pemandu Contoh' }, o));

mach('KWNN', 'TR1', 'tractor', 'jam', 250, 2, '2026-12-01', 1000);     // due by months
mach('KWNN', 'TR2', 'tractor', 'jam', 250, 2, '2027-01-10', 500);
mach('KWNN', 'LR1', 'lorry', 'km', 10000, 6, '2026-11-01', 100000);
mach('SSGT', 'BH1', 'backhoe', 'jam', 500, 3, '2026-12-20', 7800);
let lm = 0;
const lmac = (est, reg, kind, own, o) => put('LIST_MACHINES', Object.assign({ id: 'LM' + (++lm), date: '2026-11-01', company: 'SPLT', estate: est, keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: reg, kind, model: 'Contoh', year: '2021', home_estate: est, owner_co: own, on_chit: 'Y' }, o));
lmac('KWNN', 'TR1', 'traktor', 'PJSB'); lmac('KWNN', 'TR2', 'traktor', 'PJSB'); lmac('KWNN', 'LR1', 'lori', 'PJSB'); lmac('SSGT', 'BH1', 'backhoe', 'SPLT'); lmac('PTAN', 'EX9', 'excavator', 'SPLT', { serves: 'SSGT' }); lmac('KWNN', 'PC1', 'pacuan', 'PJSB', { on_chit: 'N' });
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const sv = (who, est, o) => post(Object.assign({ action: 'servis', estate: est || 'KWNN' }, key(who), o));
let S = 0;
const save = (who, tab, f, est, extra) => post(Object.assign({ action: 'saveBatch', items: [{ tab, row: Object.assign({ id: 'FL' + (++S), date: '2027-02-03', company: 'PJSB', estate: est || 'KWNN', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '' }, f) }] }, key(who), extra));
const ok1 = r => !!(r.ok && r.results && r.results[0].ok), er = r => r.results && r.results[0] ? r.results[0].error : r.error;
const un = (r, reg) => (r.units || []).find(u => u.reg === reg);
const SVC = (reg, o) => Object.assign({ reg_no: reg, type: 'minor', meter: 1260, meter_bad: '', items: 'Minyak enjin|Penapis minyak', done_by: 'sendiri', photos: 2, note: '' }, o);
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
props.SWITCHES = props.SWITCHES || '';


const name = (which, who, on) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which, code: U[who].code, on: on !== false });
const mc = (who, action, o) => post(Object.assign({ action, estate: 'KWNN' }, key(who), o));
const read = who => mc(who || 'hq', 'mach'), M = (reg, who) => (read(who).machines || []).find(m => m.reg === reg);
const day = d => { NOW0.t = RD.UTC(...d); clear(); };
const items = (who, est) => (post(Object.assign({ action: 'todo', estate: est || 'KWNN' }, key(who))).items || []);
const live = (est, on) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which: 'live', room: 'baru:servis', estate: est, on });
const SVC2 = (reg, m, o) => Object.assign({ reg_no: reg, type: 'minor', meter: m, meter_bad: '', items: 'Minyak enjin', done_by: 'sendiri', photos: 2, note: '' }, o);
let r;

// ---------- who is what ----------
name('svcKeeper', 'kp'); name('svcLiew', 'liew');
check('the Owner names the auditor; she may not also be a keeper or the confirmer, nor the other way round', name('svcAudit', 'aud').ok && name('svcAudit', 'kp').error === 'audit_both' && name('svcKeeper', 'aud').error === 'audit_both' && post(Object.assign({ action: 'switches' }, key('kp'))).sw.svcAudit.length === 1, JSON.stringify(name('svcLiew', 'aud')));
// ---------- audit ----------
save('kp', 'FL_SVC', SVC2('TR1', 1240)); const s1 = un(sv('kp'), 'TR1').open;
check('audit: only the auditor marks; the keeper, Liew and the clerk are refused', ['kp', 'liew', 'clk'].every(w => er(save(w, 'FL_AUDIT', { svc_id: s1, reg_no: 'TR1', result: 'ok' })) === 'not_allowed'));
check('audit: she keys nothing else', er(save('aud', 'FL_SVC', SVC2('TR2', 700))) === 'not_allowed' && er(save('aud', 'FL_SVCCHK', { svc_id: s1, reg_no: 'TR1', result: 'ok' })) === 'not_allowed' && er(save('aud', 'FL_METER', { reg_no: 'TR2', meter: 700 })) === 'not_allowed');
const bf = JSON.stringify(L.getSheetByName('FL_SVC').rows);
check('audit: a mark is her own record and the service is untouched', ok1(save('aud', 'FL_AUDIT', { svc_id: s1, reg_no: 'TR1', result: 'issue', note: 'Meter dalam gambar lain' })) && JSON.stringify(L.getSheetByName('FL_SVC').rows) === bf && un(sv('aud', 'KWNN', { all: 1 }), 'TR1').svc[0].aud.r === 'issue' && un(sv('kp'), 'TR1').stage === 'wait');
check('audit: marked again, the newest stands and both rows stay', ok1(save('aud', 'FL_AUDIT', { svc_id: s1, reg_no: 'TR1', result: 'ok' })) && rowsOf('FL_AUDIT') === 2 && un(sv('kp'), 'TR1').svc[0].aud.r === 'ok');
check('audit: an unknown service or mark is refused', er(save('aud', 'FL_AUDIT', { svc_id: 'XX', reg_no: 'TR1', result: 'ok' })) === 'bad_svc' && er(save('aud', 'FL_AUDIT', { svc_id: s1, reg_no: 'TR1', result: 'maybe' })) === 'bad_svc');
// ---------- five ticks ----------
r = sv('own');
const tk = (x, k) => x.ready.ticks.find(t => t.k === k);
check('ready: three ticks are counted from the records, two wait for the Owner', r.ready.est === 'KWNN' && tk(r, 'list').ok && tk(r, 'last').ok && tk(r, 'meter').ok && tk(r, 'keeper').ok && !tk(r, 'latihan').ok && r.ready.n === 4, JSON.stringify(r.ready));
check('ready: nobody else is sent the ticks', sv('kp').ready === null && sv('liew').ready === null);
const lv = live('KWNN', true);
check('ready: the switch does not go on at 4 of 5', lv.ok === false && (lv.error === 'svc_not_ready' || lv.error === 'order'), JSON.stringify(lv).slice(0, 150));
props.SWITCHES = JSON.stringify(Object.assign(JSON.parse(props.SWITCHES), { testModeOff: true })); clear();
check('ready: refused by name once the trial order is done', live('KWNN', true).error === 'svc_not_ready' && live('SSGT', true).error === 'svc_not_ready');
check('ready: only the Owner gives a tick', post(Object.assign({ action: 'adminSwitch', which: 'svcReady', estate: 'KWNN', item: 'latihan', on: true }, key('liew'))).ok !== true);
check('late lines do not show before the switch is on', !items('own').some(x => /^(SV|SM):/.test(x.id)));
post(Object.assign({ action: 'adminSwitch', which: 'svcReady', estate: 'KWNN', item: 'latihan', on: true }, key('own')));
check('ready: at 5 of 5 the switch goes on', sv('own').ready.n === 5 && live('KWNN', true).ok === true, JSON.stringify(sv('own').ready));
mach('KWNN', 'TR3', 'tractor', 'jam', 250, 2, '2026-11-01', 700, { meter_ok: 'N' });
check('ready: a broken meter takes the tick away until the Owner accepts it as months only', !tk(sv('own'), 'meter').ok && post(Object.assign({ action: 'adminSwitch', which: 'svcReady', estate: 'KWNN', item: 'meter', on: true }, key('own'))).ok && tk(sv('own'), 'meter').ok);
// ---------- Perlu tindakan ----------
check('the Owner and the manager hear of the late service; the clerk does not', items('own').some(x => x.id === 'SV:KWNN' && /TR3/.test(x.sub)) && items('mgr').some(x => x.id === 'SV:KWNN') && !items('clk').some(x => /^SV:/.test(x.id)), JSON.stringify(items('own')).slice(0, 300));
const sB = o => save('kp', 'FL_STATUS', Object.assign({ reg_no: 'LR1', state: 'B', why: 'Enjin', photos: 1 }, o));
sB({ date: '2027-02-01', keyed_at: '2027-02-01 08:00' });
check('a breakdown of 3 days is not yet the Owner\'s', !items('own').some(x => /^MO:LR1/.test(x.id)));
day([2027, 1, 4, 2, 0]);
check('on day 4 it is', items('own').some(x => /^MO:LR1/.test(x.id) && /4 hari/.test(x.bm)), JSON.stringify(items('own').map(x => x.id)));
day([2027, 1, 3, 2, 0]);
U.kpc = U.clk; name('svcKeeper', 'clk');
r = items('clk').find(x => /^SM:/.test(x.id));
check('the keeper has one line until every meter of the week is in', r && r.id === 'SM:2027-02-01' && /3 belum dikunci/.test(r.bm), JSON.stringify(r));
['TR1:1240', 'TR2:520', 'LR1:100100'].forEach(x => save('kp', 'FL_METER', { reg_no: x.split(':')[0], meter: Number(x.split(':')[1]) }));
check('and it goes when they are', !items('clk').some(x => /^SM:/.test(x.id)), JSON.stringify(items('clk').map(x => x.bm)));
name('svcKeeper', 'clk', false);

// ---------- the machine list ----------
r = read('hq');
check('list: every machine, where it stands and whose it is', r.ok && r.machines.length === 6 && M('TR1').loc === 'KWNN' && M('EX9').loc === 'SSGT' && M('EX9').home === 'PTAN' && M('EX9').lent && M('BH1').co === 'SPLT', JSON.stringify(r.machines).slice(0, 400));
check('list: the clerk, the staff and the manager do not get it; the auditor looks and cannot ask', read('clk').error === 'not_allowed' && read('stf').error === 'not_allowed' && read('mgr').error === 'not_allowed' && read('aud').ok && !read('aud').can.ask && !read('aud').can.answer && mc('aud', 'machAsk', { change: 'T', reg: 'TR2', to: 'SSGT', d1: '2027-02-03' }).error === 'not_allowed');
check('no phone can write the machine list, the service list or a request row by itself', ['LIST_MACHINES', 'LIST_SVC', 'FL_MACH'].every(t => er(save('hq', t, { reg_no: 'ZZ1' })) === 'not_allowed' && er(save('own', t, { reg_no: 'ZZ1' })) === 'not_allowed'));
check('the Owner approves and does not ask', mc('own', 'machAsk', { change: 'T', reg: 'TR2', to: 'SSGT', d1: '2027-02-03' }).error === 'not_allowed' && read('own').can.answer && !read('own').can.ask);
check('a machine with a service waiting for Liew is blocked', mc('liew', 'machAsk', { change: 'T', reg: 'TR1', to: 'SSGT', d1: '2027-02-03' }).error === 'svc_waiting' && mc('liew', 'machAsk', { change: 'off', reg: 'TR1', reason: 'Dijual', d1: '2027-02-03' }).error === 'svc_waiting');
const snap = () => JSON.stringify([L.getSheetByName('LIST_MACHINES').rows.map(x => x.slice(0, 18)), L.getSheetByName('LIST_SVC').rows, sv('kp').units.map(u => u.reg)]);
const b4 = snap();
r = mc('liew', 'machAsk', { change: 'B', reg: 'TR2', to: 'SSGT', d1: '2027-02-03', d2: '2027-02-10', note: 'Jalan' });
check('Liew asks for a period move: nothing changes before LULUS', r.ok && r.asks.length === 1 && snap() === b4 && M('TR2').ask && M('TR2').loc === 'KWNN');
const ref = () => read('own').asks[0].ref;
check('a second request for the same machine waits', mc('hq', 'machAsk', { change: 'off', reg: 'TR2', reason: 'Dijual', d1: '2027-02-03' }).error === 'already');
check('the Owner has one line for it; nobody else approves', items('own').some(x => x.id === 'MV:' + ref() && x.go === '#machines') && ['liew', 'hq', 'aud'].every(w => mc(w, 'machAnswer', { ref: ref(), ok: true }).error === 'not_allowed'));
r = mc('own', 'machAnswer', { ref: ref(), ok: false, note: 'Belum perlu' });
check('TOLAK: the list is as before, and the refusal is kept with who and why', r.ok && snap() === b4 && r.log[0].ans.step === 'no' && r.log[0].ans.note === 'Belum perlu' && r.log[0].by === 'Pengesah Contoh' && r.log[0].ans.by === 'Pemilik Contoh');
save('kp', 'FL_SVC', SVC2('TR2', 760, { date: '2027-02-02' })); save('liew', 'FL_SVCCHK', { svc_id: un(sv('kp'), 'TR2').open, reg_no: 'TR2', result: 'ok' });
mc('liew', 'machAsk', { change: 'B', reg: 'TR2', to: 'SSGT', d1: '2027-02-03', d2: '2027-02-10' });
save('kp', 'FL_SVC', SVC2('TR2', 800));
check('a service keyed after the asking blocks the approval too', mc('own', 'machAnswer', { ref: ref(), ok: true }).error === 'svc_waiting' && M('TR2').loc === 'KWNN');
save('liew', 'FL_SVCCHK', { svc_id: un(sv('kp'), 'TR2').open, reg_no: 'TR2', result: 'ok' });
name('svcKeeper', 'stf');
const nL = rowsOf('LIST_MACHINES'), oldRow = JSON.stringify(L.getSheetByName('LIST_MACHINES').rows[2].slice(0, 18));
r = mc('own', 'machAnswer', { ref: ref(), ok: true });
check('LULUS: a new line replaces the old one, which stays untouched', r.ok && rowsOf('LIST_MACHINES') === nL + 1 && JSON.stringify(L.getSheetByName('LIST_MACHINES').rows[2].slice(0, 18)) === oldRow && M('TR2').loc === 'SSGT' && M('TR2').home === 'KWNN' && M('TR2').to === '2027-02-10', JSON.stringify(M('TR2')));
check('the owner company never changes on a move', M('TR2').co === 'PJSB');
let u2 = un(sv('stf', 'SSGT'), 'TR2');
check('it leaves Kawananan\'s service list and stands on Sugut\'s, with its history and the next service from the last one', !un(sv('kp'), 'TR2') && u2 && u2.svc.length === 2 && u2.last.meter === 800 && u2.last.date === '2027-02-03' && u2.svc[0].est === 'KWNN', JSON.stringify(u2));
check('Sugut\'s chit list has it; Kawananan\'s does not', ctx.fleetUnits_('SSGT').some(x => x.reg === 'TR2') && !ctx.fleetUnits_('KWNN').some(x => x.reg === 'TR2'));
check('the keeper of today keys its meter at Sugut; the old keeper cannot', ok1(save('stf', 'FL_METER', { reg_no: 'TR2', meter: 820 }, 'SSGT')) && er(save('kp', 'FL_METER', { reg_no: 'TR2', meter: 830 })) === 'bad_machine');
check('both estates are told: the manager of Kawananan and the keeper at Sugut', items('mgr').some(x => /^MA:/.test(x.id) && /TR2/.test(x.bm)) && items('stf', 'SSGT').some(x => /^MA:/.test(x.id)));
check('old records keep the estate they were keyed at', L.getSheetByName('FL_SVC').rows.filter(x => x.includes('TR2')).every(x => x[3] === 'KWNN'));
day([2027, 1, 10, 2, 0]); const last10 = M('TR2').loc; day([2027, 1, 11, 2, 0]);
check('on its last day it is still at Sugut; the day after it is back by itself, nothing keyed', last10 === 'SSGT' && M('TR2').loc === 'KWNN' && !!un(sv('kp'), 'TR2') && !un(sv('stf', 'SSGT'), 'TR2') && un(sv('kp'), 'TR2').cur === 820, JSON.stringify(M('TR2')));
// lent, back home, moved for good (later date), written off
const ask = (o) => mc('hq', 'machAsk', o), yes = () => mc('own', 'machAnswer', { ref: ref(), ok: true });
check('lent with no end date, then PULANG brings it home', ask({ change: 'S', reg: 'TR2', to: 'PTAN', d1: '2027-02-11' }).ok && yes().ok && M('TR2').loc === 'PTAN' && ask({ change: 'T', reg: 'TR2', to: 'KWNN', d1: '2027-02-11' }).error === 'mach_back' && ask({ change: 'S', reg: 'TR2', to: 'PTAN', d1: '2027-02-11' }).error === 'mach_here' && ask({ change: 'R', reg: 'TR2', d1: '2027-02-11' }).ok && yes().ok && M('TR2').loc === 'KWNN' && !M('TR2').lent, JSON.stringify(M('TR2')));
check('a machine lent the old way (serves Sugut, home Paitan) comes home the same way', ask({ change: 'R', reg: 'EX9', d1: '2027-02-11' }).ok && yes().ok && M('EX9').loc === 'PTAN' && ctx.fleetUnits_('PTAN').some(x => x.reg === 'EX9') && !ctx.fleetUnits_('SSGT').some(x => x.reg === 'EX9'));
check('for good from a later date: until then it stays, and no other change is taken', ask({ change: 'T', reg: 'TR2', to: 'MELU', d1: '2027-02-15' }).ok && yes().ok && M('TR2').loc === 'KWNN' && M('TR2').home === 'KWNN' && M('TR2').next.to === 'MELU' && ask({ change: 'S', reg: 'TR2', to: 'PTAN', d1: '2027-02-12' }).error === 'mach_later');
day([2027, 1, 15, 2, 0]);
check('from that date its home is Meliau', M('TR2').loc === 'MELU' && M('TR2').home === 'MELU' && !M('TR2').lent);
check('written off: it leaves the service list and the chit, its records stay', ask({ change: 'off', reg: 'LR1', reason: 'Dijual', d1: '2027-02-15' }).ok && yes().ok && M('LR1').gone && !un(sv('kp'), 'LR1') && !ctx.fleetUnits_('KWNN').some(x => x.reg === 'LR1') && L.getSheetByName('FL_STATUS').rows.some(x => x.includes('LR1')) && ask({ change: 'T', reg: 'LR1', to: 'SSGT', d1: '2027-02-15' }).error === 'bad_machine');
// new vehicle, rule, plate
check('new: a number already on the list is refused, a written-off one too', ask({ change: 'new', reg: 'tr 1', kind: 'traktor', to: 'KWNN', co: 'PJSB', meter: 5 }).error === 'dup_reg' && ask({ change: 'new', reg: 'LR1', kind: 'lori', to: 'KWNN', co: 'PJSB', meter: 5 }).error === 'dup_reg');
check('new: all five things are asked for', ask({ change: 'new', reg: 'BARU-01', kind: '', to: 'KWNN', co: 'PJSB', meter: 5 }).error === 'bad_kind' && ask({ change: 'new', reg: 'BARU-01', kind: 'traktor', to: 'XX', co: 'PJSB', meter: 5 }).error === 'bad_estates' && ask({ change: 'new', reg: 'BARU-01', kind: 'traktor', to: 'KWNN', co: '', meter: 5 }).error === 'bad_co' && ask({ change: 'new', reg: 'BARU-01', kind: 'traktor', to: 'KWNN', co: 'PJSB', meter: '' }).error === 'bad_meter');
ask({ change: 'new', reg: 'BARU-01', kind: 'traktor', model: 'Contoh baharu', to: 'KWNN', co: 'PJSB', meter: 12 });
check('new: on no list before LULUS', !M('BARU-01') && !un(sv('kp'), 'BARU-01'));
yes(); let nb = un(sv('kp'), 'BARU-01');
check('new: after LULUS it is on the list, the chit and the keeper\'s list, with the rule of the same kind and its own meter', M('BARU-01').co === 'PJSB' && ctx.fleetUnits_('KWNN').some(x => x.reg === 'BARU-01') && nb.ivm === 250 && nb.ivmo === 2 && nb.last.meter === 12 && nb.items.minor.length > 0, JSON.stringify(nb));
save('kp', 'FL_METER', { reg_no: 'BARU-01', meter: 40, date: '2027-02-15' });
check('only Liew corrects a rule', mc('hq', 'machRule', { reg: 'BARU-01', ivm: 300, ivmo: 3, every: 2, minor: ['Minyak enjin'], major: [] }).error === 'not_allowed' && mc('liew', 'machRule', { reg: 'BARU-01', ivm: 300, ivmo: 0, every: 2, minor: ['x'] }).error === 'bad_rule' && mc('liew', 'machRule', { reg: 'BARU-01', ivm: 300, ivmo: 3, every: 3, minor: ['Minyak enjin', 'Gris'], major: ['Penapis udara'] }).ok);
nb = un(sv('kp'), 'BARU-01');
check('the corrected rule counts at once; the last service is unchanged', nb.ivm === 300 && nb.ivmo === 3 && nb.every === 3 && nb.items.minor.join() === 'Minyak enjin,Gris' && nb.last.meter === 12);
check('the real plate once: refused if taken, and only for a temporary number', mc('liew', 'machPlate', { reg: 'BARU-01', plate: 'TR1' }).error === 'dup_reg' && mc('liew', 'machPlate', { reg: 'TR1', plate: 'QQ1' }).error === 'plate_done' && mc('liew', 'machPlate', { reg: 'BARU-01', plate: 'qq 77 a' }).ok);
nb = un(sv('kp'), 'QQ77A');
check('the old records stay joined to the real number, and a phone still on the old number is understood', nb && nb.cur === 40 && nb.ivm === 300 && !M('BARU-01') && M('QQ77A').was === 'BARU-01' && ok1(save('kp', 'FL_METER', { reg_no: 'BARU-01', meter: 55, date: '2027-02-15' })) && un(sv('kp'), 'QQ77A').cur === 55 && mc('liew', 'machPlate', { reg: 'QQ77A', plate: 'QQ78A' }).error === 'plate_done');
r = read('aud');
check('the auditor reads every change with who asked, who answered and when', r.log.length >= 9 && r.log.filter(q => q.ans).every(q => q.by && q.ans.by && q.ans.at) && r.log.some(q => q.step === 'rule') && r.log.some(q => q.step === 'plate'), String(r.log.length));
check('dates: too old, too far, an end before the start', ask({ change: 'T', reg: 'TR3', to: 'SSGT', d1: '2026-01-01' }).error === 'bad_date' && ask({ change: 'T', reg: 'BH1', to: 'KWNN', d1: '2026-12-01' }).error === 'bad_date' && ask({ change: 'T', reg: 'BH1', to: 'KWNN', d1: '2028-01-01' }).error === 'bad_date' && ask({ change: 'B', reg: 'BH1', to: 'KWNN', d1: '2027-02-15', d2: '2027-02-14' }).error === 'bad_until');
// Latihan
const LT = { latihan: 1 }, liveRows = rowsOf('FL_MACH') + rowsOf('LIST_MACHINES') + rowsOf('LIST_SVC');
r = mc('clk', 'machAsk', Object.assign({ change: 'new', reg: 'BARU-01', kind: 'backhoe', to: 'KWNN', co: 'SPLT', meter: 3 }, LT));
check('Latihan: one login asks and approves', r.ok && r.can.ask && r.can.answer && mc('clk', 'machAnswer', Object.assign({ ref: r.asks[0].ref, ok: true }, LT)).ok);
r = sv('clk', 'KWNN', LT);
check('Latihan: the new machine joins the made-up ones on the service list; the real book has nothing', r.units.length === 7 && un(r, 'BARU-01').ivm === 500 && rowsOf('FL_MACH') + rowsOf('LIST_MACHINES') + rowsOf('LIST_SVC') === liveRows);
check('no work line, chit or crop record was ever written', rowsOf('FH_WORK') <= 0 && rowsOf('FH_MACHDAY') <= 0 && rowsOf('FH_MUSTER') <= 0);

// ---------- the phone ----------
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [];
  async function open(who, est, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (out.sw) out.sw.live = Object.assign({}, out.sw.live, o.off ? {} : { 'baru:servis': ['KWNN', 'SSGT'], 'baru:jenteralist': ['KWNN', 'SSGT'], 'baru:senarai': ['KWNN', 'SSGT'] }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(1500); await p.waitForTimeout(400);
    return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); }, txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(150); await settle(p); };
  const narrow = p => p.evaluate(() => document.documentElement.scrollWidth <= 390), pic = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v158-' + n + '.png', fullPage: true }); };
  let t;
  let p = await open('hq', 'KWNN', { off: true }); await go(p, 'machines');
  check('switch off: HQ has no machine list page', await p.locator('#room .mc').count() === 0); await p.context().close();
  p = await open('clk', 'KWNN'); await go(p, 'machines');
  check('switch on: the clerk still has none', await p.locator('#room .mc').count() === 0); await p.context().close();

  p = await open('liew', 'KWNN'); await p.evaluate(() => EA.homePane('lists')); await p.waitForTimeout(200);
  check('Liew: Senarai jentera is under Senarai', await p.locator('#senarai [data-sn="machlist"]').count() === 1);
  await p.click('#senarai [data-sn="machlist"]'); await settle(p); t = await txt(p);
  check('Liew: every estate by name, his asking button, no approving', /Kawananan/.test(t) && /Sugut/.test(t) && await p.locator('[data-go="new"]').count() === 1 && await p.locator('[data-ok]').count() === 0 && await narrow(p), t.slice(0, 300)); await pic(p, 'list');
  await p.click('[data-go="new"]'); await p.click('[data-send="new"]');
  check('new: he is told what is missing', /nombor pendaftaran/.test(await p.innerText('#mc-err')));
  await p.click('[data-temp]'); check('new: a temporary number is offered, the next free one', await p.inputValue('#mc-reg') === 'BARU-02', await p.inputValue('#mc-reg'));
  await p.click('[data-f="kind"][data-v="lori"]'); await p.click('[data-f="to"][data-v="SSGT"]'); await p.click('[data-f="co"][data-v="SPLT"]'); await p.fill('#mc-meter', '25'); check('new: what he typed stays', await p.inputValue('#mc-reg') === 'BARU-02' && await narrow(p)); await pic(p, 'new');
  await p.click('[data-send="new"]'); await settle(p); t = await txt(p);
  check('new: sent, and the list says it has not changed yet', /Dihantar kepada Pemilik/.test(t) && /Menunggu Pemilik · 1/.test(t) && read('own').asks.length === 1 && !M('BARU-02'));
  await p.click('details[data-e="SSGT"] summary'); await p.click('[data-m="BH1"]'); await p.waitForTimeout(100); await p.click('[data-go="move"]'); await p.click('[data-f="kd"][data-v="B"]'); await p.click('[data-f="to"][data-v="KWNN"]'); await p.click('[data-send="move"]');
  check('move for a period: the until date is asked for', /tarikh hingga/.test(await p.innerText('#mc-err'))); await p.fill('#mc-d2', '2027-02-28'); await pic(p, 'move'); check('move: the page is not wider than the phone', await narrow(p));
  await p.click('[data-send="move"]'); await settle(p);
  check('move: it waits with the first one', read('own').asks.length === 2 && read('own').asks.some(q => q.reg === 'BH1' && q.d2 === '2027-02-28'));
  await p.click('details[data-e="KWNN"] summary'); await p.click('details[data-e="KWNN"] summary'); await p.click('[data-m="TR1"]'); await p.waitForTimeout(100);
  check('a machine with a waiting service shows why it cannot move', /menunggu pengesahan Liew/.test(await txt(p)) && await p.locator('[data-go="move"]').count() === 0); await p.context().close();

  p = await open('own', 'KWNN'); await go(p, 'machines'); t = await txt(p);
  check('the Owner: two to answer, no asking button', /Tunggu keputusan anda · 2/.test(t) && await p.locator('[data-ok]').count() === 2 && await p.locator('[data-go="new"]').count() === 0, t.slice(0, 300)); await pic(p, 'owner');
  await p.locator('.sv-box:has-text("BH1") [data-ok]').click(); await settle(p);
  check('LULUS from the phone: the machine is at Kawananan', /Diluluskan/.test(await txt(p)) && M('BH1').loc === 'KWNN');
  await p.click('[data-no]'); await p.fill('#mc-no', 'Tunggu bajet'); await p.click('[data-no2]'); await settle(p);
  check('TOLAK from the phone, with the reason', read('own').asks.length === 0 && read('own').log[0].ans.note === 'Tunggu bajet' && !M('BARU-02'));
  await p.click('[data-go="log"]'); check('the change log reads who asked and who answered', /Diminta Pengesah Contoh/.test(await txt(p)) && /ditolak Pemilik Contoh/.test(await txt(p)) && await narrow(p)); await pic(p, 'log');
  await go(p, 'fleet'); await p.click('#sv-who [data-w="3"]'); await settle(p); t = await txt(p);
  check('the Owner\'s vehicle page: late services and the five ticks', /servis lewat/.test(t) && /Sedia untuk mula\? Kawananan/.test(t) && await p.locator('[data-tick="latihan"]').count() === 1 && await narrow(p), t.slice(0, 400)); await pic(p, 'ready');
  const rn = sv('own').ready.n; await p.click('[data-tick="latihan"]'); await settle(p);
  check('a tick is taken back from the phone', sv('own').ready.n === rn - 1 && /○ Latihan satu pusingan/.test(await txt(p)), JSON.stringify(sv('own').ready)); await p.context().close();

  p = await open('aud', 'KWNN'); await go(p, 'fleet'); t = await txt(p);
  check('the auditor: her own page, no role buttons, nothing to key', /Semakan rawak/.test(t) && await p.locator('#sv-who').count() === 0 && await p.locator('#sv-tabs button').count() === 3, t.slice(0, 300));
  const free = sv('aud', 'KWNN', { all: 1 }).units.reduce((n, u) => n + u.svc.filter(s => !s.aud && !(s.chk && s.chk.r === 'back')).length, 0);
  await p.click('[data-rnd]'); await p.waitForTimeout(100); const got = await p.locator('#sv-rnd [data-au]').count();
  check('PILIH 5: up to five not yet checked, each once', got === Math.min(5, free) && got > 0, got + ' of ' + free); await pic(p, 'audit');
  await p.locator('#sv-rnd [data-au]').first().click(); await p.waitForTimeout(150); t = await txt(p);
  check('she opens the service: materials and photos, two buttons, no confirm', /Semakan anda/.test(t) && await p.locator('[data-aok]').count() === 1 && await p.locator('[data-c]').count() === 0 && await p.locator('[data-save]').count() === 0 && await narrow(p));
  await p.click('[data-abad]'); check('an issue needs a word on what it is', /Tulis apa isunya/.test(await p.innerText('#sv-err')));
  await p.fill('#sv-an', 'Gambar kabur'); await p.click('[data-abad]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p); t = await txt(p);
  check('her mark reaches the office and shows on her page', /1 \/ /.test(t) && /Ada isu/.test(t) && rowsOf('FL_AUDIT') === 3, t.slice(0, 400));
  await p.click('#sv-tabs [data-t="1"]'); await p.waitForTimeout(100); await p.locator('[data-o]').first().click(); await p.waitForTimeout(150);
  check('from the Servis tab she still only looks', await p.locator('[data-save]').count() === 0 && await p.locator('[data-c]').count() === 0);
  await go(p, 'machines'); check('the auditor reads the machine list, asks nothing', await p.locator('#room .mc').count() === 1 && await p.locator('[data-go="new"], [data-ok]').count() === 0); await p.context().close();

  p = await open('kp', 'KWNN'); await go(p, 'fleet');
  check('Monday\'s reminder stands on the keeper\'s page and opens Meter', /Peringatan Isnin/.test(await txt(p, '#sv-mon')) && await (async () => { await p.click('#sv-mon'); await p.waitForTimeout(150); return await p.locator('[data-mt]').count() > 0; })()); await p.context().close();
  check('no page error', !errs.length, errs.join(' | ').slice(0, 300));
  await b.close();
})();
