// E-Book test (1.144) Servis kenderaan, Part A core (rooms/field/servis.js; servis_, svcErr_ in the office).
// Brief_Servis_Kenderaan v1.0, signed by YC Lee 25 Dec 2026 11:27 am. The phone talks to the real office script here.
// - Due by the meter or by the months, whichever comes first; Hampir before it; a broken meter goes by months only.
// - Only a login the Owner names Penjaga kenderaan keys; only the one he names confirms; nobody confirms his own key-in.
// - A service sent back is keyed again as a new record; nothing is deleted. Breakdown days are counted.
// - An estate that keys the machine day and meter in the chit and Kerja (Jentera) is read from there, never asked again.
// - Latihan: made-up machines, both hands with one login, the real book untouched. Switch off: nothing shows.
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
[['kp', 'Penjaga Contoh', 'Worker', ['KWNN']], ['kp2', 'Penjaga Dua', 'Staff', ['KWNN']], ['liew', 'Pengesah Contoh', 'HQ', ['SDK', 'MELU', 'SSGT', 'PTAN', 'KWNN']], ['stf', 'Staf Sugut', 'Staff', ['SSGT']], ['clk', 'Kerani Contoh', 'Clerk', ['KWNN']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const clear = () => Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); clear(); };
const rowsOf = (tab, B) => { const sh = (B || L).getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
let seq = 0;
const mach = (est, reg, kind, unit, iv, mo, lastD, lastM, o) => put('LIST_SVC', Object.assign({ id: 'LS' + (++seq), date: '2026-12-30', company: 'PJSB', estate: est, keyed_by: 'OWN-ALL-01', keyed_at: '2026-12-30 09:00', status: 'active', reg_no: reg, kind: kind, model: 'Contoh', unit: unit, iv_meter: iv, iv_months: mo, major_every: 2, since_major: 0, last_date: lastD, last_meter: lastM, meter_ok: 'Y', items_minor: 'Minyak enjin|Penapis minyak|Gris', items_major: 'Minyak enjin|Minyak gandar|Penapis minyak|Penapis udara|Gris', driver: 'Pemandu Contoh' }, o));
mach('KWNN', 'TR1', 'tractor', 'jam', 250, 2, '2026-12-01', 1000);            // 2 months are up on 1 Feb: due by months
mach('KWNN', 'LR1', 'lorry', 'km', 10000, 6, '2026-11-01', 100000);            // will pass 10,000 km: due by the meter
mach('KWNN', 'TR2', 'tractor', 'jam', 250, 2, '2027-01-10', 500);              // 70 hours left: Hampir
mach('KWNN', 'EX1', 'excavator', 'jam', 500, 2, '2026-12-15', 3000);           // 12 days left: Hampir
mach('KWNN', 'GS1', 'genset', 'jam', 250, 2, '2027-01-20', 9000);              // not yet
mach('KWNN', 'TR3', 'tractor', 'jam', 250, 2, '2027-01-01', 700, { meter_ok: 'N' });   // broken meter: months only
mach('SSGT', 'BH1', 'backhoe', 'jam', 500, 3, '2026-12-20', 7800);             // Sugut keys the machine day in the chit
put('LIST_MACHINES', { id: 'LM1', date: '2026-11-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'X', keyed_at: '2026-11-01 08:00', status: 'active', reg_no: 'BH1', kind: 'Backhoe', model: 'Contoh', year: '2021', home_estate: 'SSGT', owner_co: 'SPLT', on_chit: 'Y' });
['2027-02-01', '2027-02-02', '2027-02-03'].forEach((d, i) => put('FH_MACHDAY', { id: 'MD' + i, date: d, company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: d + ' 06:30', status: 'active', chit: 'C' + i, reg_no: 'BH1', kind: 'backhoe', state: i ? 'B' : 'W', worker_id: 'WA', why: i ? 'Hidraulik' : '' }));
put('FH_WORK', { id: 'WK1', date: '2027-02-01', company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: '2027-02-01 17:00', status: 'active', worker_id: 'WA', task_code: 'OPR', machine: 'BH1', meter_end: '8010' });
const key = who => who === 'own' ? { key: OWN, phone: 'P01' } : { key: U[who].pin, phone: U[who].phone };
const sv = (who, est, o) => post(Object.assign({ action: 'servis', estate: est || 'KWNN' }, key(who), o));
let S = 0;
const save = (who, tab, f, est, extra) => post(Object.assign({ action: 'saveBatch', items: [{ tab, row: Object.assign({ id: 'FL' + (++S), date: '2027-02-03', company: 'PJSB', estate: est || 'KWNN', keyed_by: 'x', keyed_at: '2027-02-03 09:' + String(S).padStart(2, '0'), phone: key(who).phone, status: 'active', replaces: '' }, f) }] }, key(who), extra));
const ok1 = r => !!(r.ok && r.results && r.results[0].ok), er = r => r.results && r.results[0] ? r.results[0].error : r.error;
const un = (r, reg) => (r.units || []).find(u => u.reg === reg);
const SVC = (reg, o) => Object.assign({ reg_no: reg, type: 'minor', meter: 1260, meter_bad: '', items: 'Minyak enjin|Penapis minyak', done_by: 'sendiri', photos: 2, note: '' }, o);
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
props.SWITCHES = props.SWITCHES || '';

let r = sv('kp');
check('office: the estate\'s machines with their plan', r.ok && r.units.length === 6 && un(r, 'TR1').items.minor.length === 3 && un(r, 'TR1').next === 'minor', JSON.stringify(r).slice(0, 300));
check('due by the months: 2 months are up, though only the hours since service are few', un(r, 'TR1').stage === 'due' && un(r, 'TR1').days === -2 && un(r, 'TR1').left === 250, JSON.stringify(un(r, 'TR1')));
check('Hampir by the days (12 left) and nothing due yet for the genset', un(r, 'EX1').stage === 'soon' && un(r, 'EX1').days === 12 && un(r, 'GS1').stage === 'none');
check('a broken meter goes by the months only', un(r, 'TR3').bad === true && un(r, 'TR3').left === null && un(r, 'TR3').stage === 'none' && un(r, 'TR3').days === 26, JSON.stringify(un(r, 'TR3')));
check('nobody keys before the Owner names him: the keeper, the clerk and Liew are refused', er(save('kp', 'FL_METER', { reg_no: 'LR1', meter: 110500 })) === 'not_allowed' && er(save('clk', 'FL_STATUS', { reg_no: 'TR1', state: 'S' })) === 'not_allowed' && er(save('liew', 'FL_SVCCHK', { svc_id: 'x', reg_no: 'TR1', result: 'ok' })) === 'not_allowed');
const name = (which, who, on) => post({ key: OWN, phone: 'P01', action: 'adminSwitch', which, code: U[who].code, on: on !== false });
check('the Owner names two keepers and the confirmer; a clerk may not name anyone', name('svcKeeper', 'kp').ok && name('svcKeeper', 'kp2').ok && name('svcLiew', 'liew').ok && name('svcLiew', 'kp2').ok && !post({ key: U.clk.pin, phone: U.clk.phone, action: 'adminSwitch', which: 'svcKeeper', code: U.clk.code, on: true }).ok, JSON.stringify(name('svcKeeper', 'kp')));
check('the switches carry both lists to the phone', (() => { const s = post({ key: U.kp.pin, phone: U.kp.phone, action: 'switches' }).sw; return s.svcKeeper.length === 2 && s.svcLiew.length === 2; })());
check('weekly meter: saved, and the lorry is now due by the meter with months still left', ok1(save('kp', 'FL_METER', { reg_no: 'LR1', meter: 110500 })) && un(sv('kp'), 'LR1').stage === 'due' && un(sv('kp'), 'LR1').left === -500 && un(sv('kp'), 'LR1').days > 80 && un(sv('kp'), 'LR1').week === true, JSON.stringify(un(sv('kp'), 'LR1')));
check('weekly meter: Hampir by the hours (70 left); a lower reading is refused', ok1(save('kp', 'FL_METER', { reg_no: 'TR2', meter: 680 })) && un(sv('kp'), 'TR2').stage === 'soon' && un(sv('kp'), 'TR2').left === 70 && er(save('kp', 'FL_METER', { reg_no: 'TR2', meter: 600 })) === 'bad_meter');
check('a service is refused: meter not above the last service, no material, too few photos, a date after today, an unknown machine',
  er(save('kp', 'FL_SVC', SVC('TR1', { meter: 1000 }))) === 'bad_meter' && er(save('kp', 'FL_SVC', SVC('TR1', { items: '' }))) === 'bad_items' && er(save('kp', 'FL_SVC', SVC('TR1', { photos: 1 }))) === 'bad_photos' &&
  er(save('kp', 'FL_SVC', SVC('TR1', { done_by: 'bengkel', photos: 2 }))) === 'bad_photos' && er(save('kp', 'FL_SVC', SVC('TR1', { date: '2027-02-04' }))) === 'bad_date' && er(save('kp', 'FL_SVC', SVC('XX9'))) === 'bad_machine');
const s1 = save('kp', 'FL_SVC', SVC('TR1', { date: '2027-02-02' }));
r = sv('kp');
check('the keeper keys the service: it waits for Liew, with his name', ok1(s1) && un(r, 'TR1').stage === 'wait' && un(r, 'TR1').svc[0].by === 'Penjaga Contoh' && un(r, 'TR1').open === 'FL' + S, JSON.stringify(un(r, 'TR1')).slice(0, 300));
const id1 = un(r, 'TR1').open;
check('a second service on the same machine waits until Liew answers', er(save('kp2', 'FL_SVC', SVC('TR1', { meter: 1300 }))) === 'svc_waiting');
check('the keeper cannot confirm; sending back needs a note', er(save('kp', 'FL_SVCCHK', { svc_id: id1, reg_no: 'TR1', result: 'ok' })) === 'not_allowed' && er(save('liew', 'FL_SVCCHK', { svc_id: id1, reg_no: 'TR1', result: 'back', note: ' ' })) === 'need_note');
check('Liew sends it back with a note: the machine is due again and shows why', ok1(save('liew', 'FL_SVCCHK', { svc_id: id1, reg_no: 'TR1', result: 'back', note: 'Gambar tidak jelas' })) && un(sv('kp'), 'TR1').stage === 'due' && un(sv('kp'), 'TR1').back.note === 'Gambar tidak jelas' && un(sv('kp'), 'TR1').last.meter === 1000, JSON.stringify(un(sv('kp'), 'TR1')).slice(0, 400));
const before = rowsOf('FL_SVC');
const s2 = save('kp2', 'FL_SVC', SVC('TR1', { date: '2027-02-03', meter: 1262 }));
r = sv('liew', 'KWNN', { all: 1 });
check('keyed again as a new record; the old one stays (nothing deleted)', ok1(s2) && rowsOf('FL_SVC') === before + 1 && un(r, 'TR1').svc.length === 2 && un(r, 'TR1').svc[1].chk.r === 'back' && un(r, 'TR1').stage === 'wait');
const id2 = un(r, 'TR1').open;
check('Liew sees every estate he has, Sugut\'s backhoe too', r.all === true && r.units.some(u => u.est === 'SSGT' && u.reg === 'BH1') && r.liew === true && r.keeper === false);
check('the one who keyed it cannot confirm it, though he is also a confirmer', er(save('kp2', 'FL_SVCCHK', { svc_id: id2, reg_no: 'TR1', result: 'ok' })) === 'svc_same');
check('Liew confirms: the next service is counted from this one, and it is the major one', ok1(save('liew', 'FL_SVCCHK', { svc_id: id2, reg_no: 'TR1', result: 'ok', note: '' })) && (() => { const u = un(sv('kp'), 'TR1'); return u.stage === 'none' && u.last.date === '2027-02-03' && u.last.meter === 1262 && u.left === 250 && u.dueOn === '2027-04-03' && u.next === 'major' && u.svc[0].chk.by === 'Pengesah Contoh'; })(), JSON.stringify(un(sv('kp'), 'TR1')).slice(0, 300));
check('a confirmed service cannot be answered twice', er(save('liew', 'FL_SVCCHK', { svc_id: id2, reg_no: 'TR1', result: 'back', note: 'x' })) === 'bad_svc');
check('a service with the meter broken: the machine goes by months from then', ok1(save('kp', 'FL_SVC', SVC('GS1', { meter: '', meter_bad: 'Y' }))) && un(sv('kp'), 'GS1').bad === true && un(sv('kp'), 'GS1').left === null);
// status
check('breakdown needs what is wrong and a photo; an unknown status is refused', er(save('kp', 'FL_STATUS', { reg_no: 'EX1', state: 'B', why: '', photos: 1 })) === 'need_why' && er(save('kp', 'FL_STATUS', { reg_no: 'EX1', state: 'B', why: 'Enjin', photos: 0 })) === 'need_why' && er(save('kp', 'FL_STATUS', { reg_no: 'EX1', state: 'Z' })) === 'bad_state');
save('kp', 'FL_STATUS', { reg_no: 'EX1', state: 'B', why: 'Enjin', photos: 1, date: '2027-01-30', keyed_at: '2027-01-30 08:00' });
r = sv('liew', 'KWNN', { all: 1 });
check('breakdown: Liew sees it at once, day 5, with the reason', un(r, 'EX1').st.st === 'B' && un(r, 'EX1').st.days === 5 && un(r, 'EX1').st.why === 'Enjin' && un(r, 'EX1').bd[0].to === '', JSON.stringify(un(r, 'EX1').st));
save('kp', 'FL_STATUS', { reg_no: 'EX1', state: 'W', why: '', photos: 0 });
r = sv('kp');
check('SUDAH BAIK: working again, and the breakdown is 4 days in its history', un(r, 'EX1').st.st === 'W' && un(r, 'EX1').bd.length === 1 && un(r, 'EX1').bd[0].days === 4 && un(r, 'EX1').bd[0].to === '2027-02-03', JSON.stringify(un(r, 'EX1').bd));
// Jentera on at Sugut
name('svcKeeper', 'stf');
check('the Owner switches Jentera on at Sugut', post({ key: OWN, phone: 'P01', action: 'adminSwitch', which: 'jentera', estate: 'SSGT', on: true }).ok);
r = sv('stf', 'SSGT');
check('Sugut: status and meter come from the chit and Kerja (broken day 2, meter 8,010)', un(r, 'BH1').src === 'chit' && un(r, 'BH1').st.st === 'B' && un(r, 'BH1').st.days === 2 && un(r, 'BH1').st.why === 'Hidraulik' && un(r, 'BH1').cur === 8010 && un(r, 'BH1').left === 290, JSON.stringify(un(r, 'BH1')).slice(0, 400));
check('Sugut: the meter and the status are never keyed again here', er(save('stf', 'FL_METER', { reg_no: 'BH1', meter: 8020 }, 'SSGT')) === 'from_kerja' && er(save('stf', 'FL_STATUS', { reg_no: 'BH1', state: 'W' }, 'SSGT')) === 'from_kerja');
check('Sugut: a service is still keyed there', ok1(save('stf', 'FL_SVC', SVC('BH1', { meter: 8011, company: 'SPLT' }), 'SSGT')));
// Latihan
const LAT = { latihan: 1, latihanRole: 'Staff' }, T0 = books[TEST_ID], liveSvc = rowsOf('FL_SVC'), liveChk = rowsOf('FL_SVCCHK');
r = sv('clk', 'KWNN', LAT);
check('Latihan: made-up machines with no loading, one already due; anyone practises both hands', r.ok && r.units.length === 6 && r.units.every(u => /^(TR|BH|LR|EX|GS)\d{4}$/.test(u.reg)) && r.units.some(u => u.stage === 'due') && r.keeper && r.liew, JSON.stringify(r.units.map(u => u.reg + u.stage)));
const d0 = r.units.find(u => u.reg === 'TR8010');
check('Latihan: the same login keys a service and confirms it, in the practice book only', ok1(save('clk', 'FL_SVC', SVC('TR8010', { meter: d0.last.meter + 200 }), 'KWNN', LAT)) && (() => { const u = sv('clk', 'KWNN', LAT).units.find(x => x.reg === 'TR8010'); return u.stage === 'wait' && ok1(save('clk', 'FL_SVCCHK', { svc_id: u.open, reg_no: 'TR8010', result: 'ok', note: '' }, 'KWNN', LAT)); })() &&
  sv('clk', 'KWNN', LAT).units.find(x => x.reg === 'TR8010').stage === 'none' && rowsOf('FL_SVC') === liveSvc && rowsOf('FL_SVCCHK') === liveChk && rowsOf('FL_SVC', T0) === 1);
// 1.146 Gambar servis: the pictures are kept, in the practice folder here
const JPG = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(400, 7)]).toString('base64'), PNGB = Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47]), Buffer.alloc(400, 7)]).toString('base64');
const foto = (who, o, extra) => post(Object.assign({ action: 'foto', estate: 'KWNN' }, key(who), o, extra));
const fget = (who, ref, extra, est) => post(Object.assign({ action: 'fotoGet', estate: est || 'KWNN', ref }, key(who), extra));
const sid = T0.getSheetByName('FL_SVC').rows[1][0], nFiles = () => Object.values(drive.files).filter(f => !f.trashed).length;
check('1.146: a picture whose record has not arrived waits; nothing is kept', foto('clk', { ref: 'NOPE', n: 1, kind: 'meter', data: JPG }, LAT).error === 'foto_wait' && nFiles() === 0);
r = foto('clk', { ref: sid, n: 1, kind: 'meter', data: JPG, at: '2027-02-03 10:00' }, LAT);
check('1.146: the picture is kept: one file in the practice folder, one FL_FOTO row with its file', r.ok && nFiles() === 1 && rowsOf('FL_FOTO', T0) === 1 && /LATIHAN/.test(Object.values(drive.folders)[0].name) && Object.values(drive.files)[0].name.indexOf(sid) > 0, JSON.stringify(r));
r = foto('clk', { ref: sid, n: 1, kind: 'meter', data: JPG, at: '2027-02-03 10:00' }, LAT);
check('1.146: the same picture sent twice is kept once', r.ok && r.dup && nFiles() === 1 && rowsOf('FL_FOTO', T0) === 1);
check('1.146: only a JPEG of a sane size is taken', foto('clk', { ref: sid, n: 2, kind: 'penapis', data: PNGB }, LAT).error === 'bad_foto' && foto('clk', { ref: sid, n: 2, kind: 'x', data: 'A'.repeat(500000) }, LAT).error === 'bad_foto' && foto('clk', { ref: sid, n: 4, kind: 'x', data: JPG }, LAT).error === 'bad_foto' && nFiles() === 1);
check('1.146: a picture goes only with a record he keyed himself', foto('kp2', { ref: sid, n: 2, kind: 'penapis', data: JPG }, LAT).error === 'not_allowed' && nFiles() === 1);
r = save('clk', 'FL_FOTO', { ref_id: sid, reg_no: 'TR8010', n: 2, kind: 'x', file_id: 'FAKE', bytes: 1 }, 'KWNN', LAT);
check('1.146: a phone cannot write a picture row by itself', !ok1(r) && er(r) === 'not_allowed' && rowsOf('FL_FOTO', T0) === 1, JSON.stringify(r).slice(0, 200));
r = fget('clk', sid, LAT);
check('1.146: the picture reads back the same, with who and when', r.ok && r.fotos.length === 1 && r.fotos[0].data === JPG && r.fotos[0].n === 1 && r.fotos[0].at === '2027-02-03 10:00' && !!r.fotos[0].by, JSON.stringify(r).slice(0, 200));
check('1.146: another estate, or a login that neither keys nor confirms, sees no picture', fget('stf', sid, null).error === 'not_your_estate' && fget('clk', sid, null).error === 'not_allowed');
check('1.146: the real book and the real folder got nothing from practice', rowsOf('FL_FOTO') === 0 && Object.keys(drive.folders).length === 1);
check('no service record ever writes a work line or a chit', rowsOf('FH_WORK') === 1 && rowsOf('FH_MACHDAY') === 3);

const { chromium } = require('playwright');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch(), errs = [], sent = [];
  let old = false;
  async function open(who, est, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const q = JSON.parse(bd); if (q.items) q.items.forEach(i => sent.push(i.tab)); let out; if (old && q.action === 'servis') out = { ok: false, error: 'unknown_action' }; else out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (o.live && out.sw) out.sw.live = Object.assign({}, out.sw.live, { 'baru:servis': ['KWNN', 'SSGT'] }); await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    const k = key(who);
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify(a.est)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: k.phone, est });
    await p.reload(); if (o.baru) await p.evaluate(() => { window.EA_TEST_BARU_servis = 1; }); await p.fill('#key', k.key); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); };
  const go = async p => { await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForSelector('#room .sv'); await settle(p); };
  const txt = async (p, s) => (await p.innerText(s || '#room')).replace(/\s+/g, ' ');
  const shot = async (p, sel) => { await p.setInputFiles(sel, { name: 'g.png', mimeType: 'image/png', buffer: PNG }); for (let i = 0; i < 60; i++) { await p.waitForTimeout(50); if (await p.evaluate(s => { const x = document.querySelector(s); return !!x && /✅/.test(x.parentElement.textContent); }, sel)) break; } };   // 1.146: the picture is made small first
  const LIVE = { live: true };

  let p = await open('kp', 'KWNN');
  check('switch off: the keeper has no Fleet tile, and the address opens nothing', await p.locator('[data-room="fleet"]').count() === 0 && await (async () => { await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForTimeout(300); return await p.locator('#room .sv').count() === 0; })());
  await p.context().close();
  p = await open('clk', 'KWNN', LIVE);
  check('switch on: a login the Owner has not named still has no tile', await p.locator('[data-room="fleet"]').count() === 0);
  await p.context().close();

  p = await open('kp', 'KWNN', LIVE);
  check('switch on: the keeper has the Fleet tile on Hari ini', await p.locator('#tiles [data-room="fleet"]').count() === 1);
  await p.click('#tiles [data-room="fleet"]'); await p.waitForSelector('#room .sv'); await settle(p);
  let t = await txt(p);
  check('the keeper: three tabs, no role switch, what waits today, due machines first', await p.locator('#sv-tabs button').count() === 3 && await p.locator('#sv-who').count() === 0 && /Hari ini · untuk anda/.test(t) && /Semua sudah dihantar/.test(t) && (await p.locator('.sv-row[data-o]').first().innerText()).includes('LR1'), t.slice(0, 400));
  check('each machine carries its picture and its number', await p.locator('.sv-row .sv-ico svg').count() >= 6);
  await p.click('[data-o="KWNN|LR1"]'); await p.waitForTimeout(150);
  await p.click('[data-save]');
  check('nothing keyed: he is told to key the meter', /^1 ·/.test(await p.innerText('#sv-err')));
  await p.fill('#sv-m', '110600'); await p.waitForTimeout(80);
  check('the meter answers as he types', /\+10,600 km/.test(await p.innerText('#sv-dif')), await p.innerText('#sv-dif'));
  check('no material is ticked at the start', await p.locator('[data-i]:checked').count() === 0);
  await p.click('[data-save]');
  check('then the materials, and what he typed is kept', /^2 ·/.test(await p.innerText('#sv-err')) && await p.inputValue('#sv-m') === '110600');
  // 31 Dec 2026: a tick must not move the page: the boxes are the same ones before and after, and the page stays where it was
  await p.evaluate(() => { document.querySelector('[data-i="1"]').scrollIntoView({ block: 'center' }); document.querySelectorAll('[data-i]').forEach(x => { x.same = 1; }); window.y0 = window.scrollY; });
  const step2 = () => p.evaluate(() => { const n = document.querySelectorAll('.sv-st .sv-sn')[1]; return n.textContent + (n.classList.contains('d') ? 'd' : '') + document.querySelector('[data-save]').textContent.match(/\d \/ 3/)[0]; });
  const s0 = await step2(); await p.click('[data-i="1"]'); const s1 = await step2(), stay = await p.evaluate(() => document.querySelector('[data-i="1"]').checked && [...document.querySelectorAll('[data-i]')].every(x => x.same) && Math.abs(window.scrollY - window.y0) < 2);
  await p.click('[data-i="1"]'); const s2 = await step2();
  check('a tick leaves the page where it is, and step 2 and the count follow it both ways', stay && s0 === '21 / 3' && s1 === '✓d2 / 3' && s2 === s0, [stay, s0, s1, s2].join(' | '));
  await p.click('[data-all]'); await p.click('[data-i="2"]'); await p.waitForTimeout(80);
  await p.click('[data-by="bengkel"]'); await shot(p, '[data-f="1"]'); await shot(p, '[data-f="2"]');
  await p.click('[data-save]');
  check('an outside workshop needs the bill photo too', /^3 ·/.test(await p.innerText('#sv-err')) && /bil/i.test(await p.innerText('#sv-err')));
  await shot(p, '[data-f="3"]'); await p.click('[data-day="other"]'); await p.waitForTimeout(80);
  check('Tarikh lain opens a date box that stops at today', await p.getAttribute('#sv-dt', 'max') === '2027-02-03');
  await p.fill('#sv-dt', '2027-02-01'); await p.click('[data-save]'); await p.waitForTimeout(150);
  t = await txt(p);
  check('check before sending: the date, the difference, what was not changed, 3 photos', /Semak sebelum hantar/.test(t) && /1\/2\/27/.test(t) && /10,600/.test(t) && /2 \/ 3/.test(t) && /Tidak ditukar: Gris/.test(t) && /Bengkel luar/.test(t), t.slice(0, 500));
  check('the page never grows wider than the phone', await p.evaluate(() => document.documentElement.scrollWidth <= 390));
  await p.click('[data-send]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  r = sv('liew', 'KWNN', { all: 1 });
  check('HANTAR reaches the office, dated 1 Feb, with the keeper\'s name', un(r, 'LR1').stage === 'wait' && un(r, 'LR1').svc[0].date === '2027-02-01' && un(r, 'LR1').svc[0].by === 'Penjaga Contoh' && un(r, 'LR1').svc[0].items.join() === 'Minyak enjin,Penapis minyak' && un(r, 'LR1').svc[0].photos === 3, JSON.stringify(un(r, 'LR1').svc[0]));
  t = await txt(p);
  check('back on the list: sent to Liew, and the lorry waits for him', /Dihantar kepada Liew · LR1/.test(t) && /Tunggu Liew/.test(await p.innerText('[data-o="KWNN|LR1"]')), t.slice(0, 300));
  // meter
  await p.click('#sv-tabs [data-t="1"]'); await p.waitForTimeout(150);
  check('Meter: one box a machine; a broken meter has none', await p.locator('[data-mt]').count() === 4 && /Meter rosak/.test(await p.innerText('.sv-mrow:has-text("TR3")')), await txt(p));
  await p.click('[data-msave]');
  check('Meter: nothing keyed is not saved', /sekurang-kurangnya/.test(await p.innerText('#sv-err')));
  await p.fill('[data-mt="EX1"]', '3460'); await p.waitForTimeout(80);
  check('Meter: this week\'s hours show as he types', /\+460/.test(await p.innerText('[data-md="EX1"]')));
  await p.fill('[data-mt="EX1"]', '3200'); await p.click('[data-msave]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('Meter: the reading reaches the office and is ticked for this week', un(sv('kp'), 'EX1').cur === 3200 && /minggu ini/.test(await p.innerText('.sv-mrow:has-text("EX1")')));
  // status
  await p.click('#sv-tabs [data-t="2"]'); await p.waitForTimeout(150);
  await p.click('[data-p="KWNN|TR2"]'); await p.waitForTimeout(100); await p.click('[data-ns="B"]'); await p.click('[data-ssave]');
  check('Status: a breakdown asks what is wrong', /Pilih apa yang rosak/.test(await p.innerText('#sv-err')));
  await p.click('[data-why="Tayar"]'); await shot(p, '[data-f="1"]'); await p.click('[data-ssave]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('Status: the breakdown reaches the office, and he is told Liew knows', un(sv('kp'), 'TR2').st.st === 'B' && un(sv('kp'), 'TR2').st.why === 'Tayar' && /Liew dimaklumkan/.test(await txt(p)));
  await p.click('[data-p="KWNN|TR2"]'); await p.waitForTimeout(100); await p.click('[data-fix]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('SUDAH BAIK: working again at the office', un(sv('kp'), 'TR2').st.st === 'W' && un(sv('kp'), 'TR2').bd.length === 1);
  // schedule and history
  await p.click('#sv-tabs [data-t="0"]'); await p.waitForTimeout(100); await p.click('[data-o="KWNN|TR1"]'); await p.waitForTimeout(100); await p.click('#sv-sub [data-sub="1"]'); await p.waitForTimeout(150);
  t = await txt(p);
  check('Jadual & sejarah: the next service (major, 3 Apr or at 1,512 hours), the calendar on April, and both old records', /3\/4\/27 · BESAR/.test(t) && /1,512/.test(t) && /April 2027/.test(t) && /Dipulangkan/.test(t) && /Disahkan/.test(t) && await p.locator('.cd.vc').count() >= 1, t.slice(0, 500));
  await p.click('[data-cm="-1"]'); await p.click('[data-cm="-1"]'); await p.waitForTimeout(100);
  check('the calendar steps back to February, where the service done shows', /Februari 2027/.test(await p.innerText('.sv-calh')) && await p.locator('.sv-calg .cd.vp').count() === 1 && await p.locator('.sv-calg .cd.td').count() === 1);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v144-keeper.png', fullPage: true });
  await p.context().close();

  p = await open('liew', 'KWNN', LIVE); await go(p);
  t = await txt(p);
  // 1.156: Liew has one page of boxes, no tabs (tests/v156-servis-liew-kotak.spec.js has the rest)
  check('Liew: every estate on one page of boxes, the breakdown and what waits for him counted; nothing to key', /semua estet/.test(t) && /Perlu tindakan/.test(t) && (await p.innerText('[data-k="bd"] .sv-n')) === '1' && (await p.innerText('[data-k="wait"] .sv-n')) === '3' && await p.locator('#sv-tabs').count() === 0 && await p.locator('#sv-who').count() === 0, t.slice(0, 400));
  await p.click('[data-k="wait"]'); await p.waitForTimeout(150);
  await p.click('[data-o="KWNN|LR1"]'); await p.waitForTimeout(150);
  t = await txt(p);
  check('Liew opens the service: meter, who keyed, what was not changed, the photos counted', /110,600 km/.test(t) && /Penjaga Contoh/.test(t) && /tidak ditukar/.test(t) && /3 gambar/.test(t) && await p.locator('[data-c]').count() === 1 && await p.locator('[data-save]').count() === 0, t.slice(0, 400));
  await p.click('[data-r]'); await p.waitForTimeout(80); await p.click('[data-r2]');
  check('PULANGKAN asks for the reason', /sebab/.test(await p.innerText('#sv-err')));
  await p.click('#sv-back'); await p.waitForTimeout(150); await p.click('[data-o="KWNN|LR1"]'); await p.waitForTimeout(150);
  await p.click('[data-c]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  check('DISAHKAN reaches the office with his name', un(sv('kp'), 'LR1').svc[0].chk && un(sv('kp'), 'LR1').svc[0].chk.r === 'ok' && un(sv('kp'), 'LR1').svc[0].chk.by === 'Pengesah Contoh' && un(sv('kp'), 'LR1').stage === 'none');
  await p.click('#sv-back'); await p.waitForTimeout(100); await p.click('[data-k="all"]'); await p.waitForTimeout(100);
  check('Liew\'s list of all machines: every estate, no status to key', /Semua jentera/.test(await txt(p)) && await p.locator('button[data-p]').count() === 0 && /Sugut/.test(await p.innerText('.sv-row:has-text("BH1")')));
  await p.context().close();

  p = await open('stf', 'SSGT', LIVE); await go(p);
  await p.click('#sv-tabs [data-t="1"]'); await p.waitForTimeout(100);
  check('Sugut (Jentera on): the meter comes from Kerja, no box and no save button', await p.locator('[data-mt]').count() === 0 && await p.locator('[data-msave]').count() === 0 && /dari Kerja/.test(await txt(p)));
  await p.click('#sv-tabs [data-t="2"]'); await p.waitForTimeout(100);
  check('Sugut: the status comes from the morning chit and cannot be tapped', await p.locator('button[data-p]').count() === 0 && /dari chit pagi/.test(await txt(p)));
  await p.context().close();

  // Latihan: one login, both hands
  p = await open('own', 'KWNN', { baru: true });
  await p.evaluate(() => { EA.setPractice(true); }); await p.reload(); await p.evaluate(() => { window.EA_TEST_BARU_servis = 1; }); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(1500); await p.waitForTimeout(400);
  await p.evaluate(() => EA.homePane('today')); await p.waitForTimeout(200);
  check('Latihan: the Owner has the Fleet tile on Hari ini, marked as practice', await p.locator('#tiles [data-room="fleet"]').count() === 1 && /LATIHAN/.test(await p.innerText('#tiles [data-room="fleet"]')), await txt(p, '#tiles'));
  await go(p);
  t = await txt(p);
  check('Latihan: the Owner switches between Penjaga, Liew, Audit and Pemilik, on made-up machines', await p.locator('#sv-who button').count() === 4 && /TR8010/.test(t) && /Sampai masa/.test(t), t.slice(0, 300));
  // 1.145: five small fixes from the Owner's first try
  const relang = async l => { await p.evaluate(x => { EA.setLang(x); location.hash = ''; }, l); await p.waitForTimeout(100); await p.reload(); await p.evaluate(() => { window.EA_TEST_BARU_servis = 1; }); await p.waitForSelector('#home:not([hidden])'); await p.clock.runFor(1500); await p.waitForTimeout(400); await go(p); };
  check('1.145: the estate shows by its name, not its code', /Kawananan/.test(await p.innerText('#room .room-top')) && !/KWNN/.test(await p.innerText('#room .room-top')), await txt(p, '#room .room-top'));
  const big = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 3000; c.height = 4000; const g = c.getContext('2d'); for (let i = 0; i < 4000; i++) { g.fillStyle = 'hsl(' + (i * 37 % 360) + ',80%,' + (30 + i % 40) + '%)'; g.fillRect((i * 97) % 3000, (i * 53) % 4000, 180, 140); } const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.95)); const o = await EA.foto.take(new File([b], 'x.jpg', { type: 'image/jpeg' }), '03/02/27 10:00 · Penjaga Contoh · TR1'); return { in: b.size, out: o.bytes, head: atob(o.data.slice(0, 4)).charCodeAt(0) }; });
  check('1.146: a 12-megapixel photo is made small on the phone (under 280 KB) and stays a JPEG', big.in > 500000 && big.out <= 280000 && big.out > 20000 && big.head === 255, JSON.stringify(big));
  check('1.145: To do holds only what needs the keeper; the rest sit under "Belum sampai masa"', /Perlu dibuat[\s\S]*TR8008[\s\S]*Belum sampai masa[\s\S]*EX8040/.test(await p.innerText('#room')) && !/Perlu dibuat[\s\S]*EX8040[\s\S]*Belum sampai masa/.test(await p.innerText('#room')), t.slice(0, 400));
  await p.locator('#sv-tabs button').nth(1).click(); await p.waitForTimeout(100); await p.fill('[data-mt="TR8008"]', '1'); await p.click('[data-msave]'); await p.waitForTimeout(100);
  const e145 = await p.innerText('#sv-err'); await p.locator('[data-mt="TR8008"]').pressSequentially('2'); await p.waitForTimeout(80);
  check('1.145: the red line under the meter goes once he types again', e145.length > 0 && (await p.innerText('#sv-err')) === '', e145);
  const c145 = sv('clk', 'KWNN', LAT).units.find(x => x.reg === 'TR8008');
  await p.fill('[data-mt="TR8008"]', String(c145.cur + c145.left)); await p.click('[data-msave]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  await relang('en');
  check('1.145: English says "1 service due", never "1 services"', /1 service due/.test(await txt(p)) && !/1 services/.test(await txt(p)), (await txt(p)).slice(0, 300));
  await relang('bm');
  await p.click('[data-o="KWNN|EX8040"]'); await p.waitForTimeout(100); await p.fill('#sv-m', '3300'); await p.click('[data-all]'); await shot(p, '[data-f="1"]'); await shot(p, '[data-f="2"]'); await p.click('[data-save]'); await p.waitForTimeout(100);
  check('Latihan: a service before it is due is allowed, with a note', /Servis awal/.test(await txt(p)));
  await p.click('[data-send]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  const f146 = rowsOf('FL_FOTO', T0); await p.evaluate(() => EA.foto.sendAll()); await p.waitForTimeout(300); await settle(p);
  check('1.146: the two pictures of that service reached the practice book, and none still waits in the phone', (() => { const sh = T0.getSheetByName('FL_FOTO'), c = sh.rows[0].indexOf('reg_no'); return sh.rows.filter(x => x[c] === 'EX8040').length; })() === 2 && await p.evaluate(() => EA.foto.recount().then(c => c.p + c.r)) === 0, 'rows ' + f146 + '→' + rowsOf('FL_FOTO', T0));
  await p.click('#sv-who [data-w="1"]'); await settle(p);
  const w156 = await p.innerText('[data-k="wait"] .sv-n'); await p.click('[data-k="all"]'); await p.waitForTimeout(100);
  check('Latihan: as Liew he sees it waiting, and the made-up machines stand at this estate only', w156 === '1' && await p.locator('[data-o="KWNN|EX8040"]').count() === 1 && await p.locator('[data-o]').count() === 6, (await txt(p)).slice(0, 300));
  await p.click('[data-o="KWNN|EX8040"]'); await p.waitForTimeout(100); for (let i = 0; i < 40 && await p.locator('.sv-pic img').count() < 2; i++) await p.waitForTimeout(100);
  check('1.146: Liew opens the service and sees its two pictures; a tap makes one large', await p.locator('.sv-pic img').count() === 2 && await p.locator('.sv-pic img').first().evaluate(i => i.naturalWidth > 0) && (await p.locator('.sv-pic').first().click(), await p.locator('.sv-pic.big').count()) === 1);
  await p.click('[data-c]'); await settle(p); await p.evaluate(() => EA.send && EA.send()); await settle(p);
  await p.click('#sv-back'); await p.waitForTimeout(100); await p.click('#sv-who [data-w="1"]'); await settle(p);
  const h145 = await p.innerText('#room .room-top'); await p.click('[data-k="all"]'); await p.waitForTimeout(100);
  check('1.145: Liew\'s title is not repeated under itself; the cards name the estate', !/semua estet\s+Semua estet/i.test(h145) && /6 jentera/.test(h145) && /Kawananan/.test(await p.innerText('[data-o="KWNN|TR8008"]')), h145);
  await p.click('#sv-back'); await p.waitForTimeout(100); await p.click('#sv-who [data-w="0"]'); await settle(p);
  check('1.145: a confirmed machine is under "Belum sampai masa", not under "Perlu dibuat"', /Belum sampai masa[\s\S]*EX8040/.test(await p.innerText('#room')) && !/Perlu dibuat[\s\S]*EX8040[\s\S]*Belum sampai masa/.test(await p.innerText('#room')));
  check('Latihan: confirmed in the practice book; the real book has nothing new', sv('clk', 'KWNN', LAT).units.find(x => x.reg === 'EX8040').svc[0].chk.r === 'ok' && rowsOf('FL_SVCCHK') === liveChk + 1);
  await p.context().close();

  old = true; p = await open('kp', 'KWNN', LIVE); await p.evaluate(() => { location.hash = 'fleet'; }); await p.waitForSelector('#room .sv'); await settle(p);
  check('an office script that has not been updated says so in plain words, no error', /skrip pejabat|office script/.test(await txt(p)), await txt(p));
  old = false; await p.context().close();
  check('only the Fleet tabs were ever sent from these screens', sent.length > 0 && sent.every(x => /^FL_/.test(x) || x === 'APP_ERROR'), [...new Set(sent)].join());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
