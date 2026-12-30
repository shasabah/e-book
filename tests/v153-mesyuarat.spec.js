// E-Book test (1.152) Laporan › Mingguan › Mesyuarat: the weekly meeting, Part A (rooms/field/meet.js; meet_, meetErr_ in the office).
// Brief_Mesyuarat_Mingguan v1.0 (signed 25 Dec 2026) with Brief_Mesyuarat_Mingguan_Tambahan_Prestasi v1.0 (signed 28 Dec 2026).
// The phone talks to the real office script here.
// - The agenda lines are built from what is keyed (tickets, harvest lines, chits, day closes); nobody types them; no data says so.
// - The clerk starts and writes; an action needs a solution, a name and a date, or "no action" with a reason.
// - Own agenda by anyone with a login; the Owner's direction must be answered; held-over items return.
// - The manager confirms or sends back with a note; nothing can be written into minutes that are sent.
// - After the confirmation an action shows for the named person and closes ONLY on proof (photo, record, or the manager saw it).
// - Open actions return next week as promises. Key-in tabs are never written. Switch off: nothing shows.
// Every name and figure here is invented (Rule 8). The clock is fixed at Fri 15 Jan 2027, 2:00 pm.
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
const RD = Date, NOW0 = { t: RD.UTC(2027, 0, 15, 6, 0) };   // Fri 15 Jan 2027, 2:00 pm in Sabah
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t + (FD.n = (FD.n || 0) + 1); } }
ctx.Date = FD;
vm.createContext(ctx); vm.runInContext(code, ctx);
ctx.setupTestCopy();
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['staff', 'Adi Contoh', 'Staff', ['SSGT']], ['clerk', 'Rina Contoh', 'Clerk', ['SSGT']], ['mgr', 'Samsir Contoh', 'Manager', ['SSGT']], ['mck', 'Kerani Meliau', 'Clerk', ['MELU']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1']; Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); Object.keys(cache).forEach(k => delete cache[k]); };
const rowsOf = tab => { const sh = L.getSheetByName(tab); return sh ? sh.rows.length - 1 : 0; };
props.SWITCHES = JSON.stringify({ live: { 'baru:mesyuarat': ['SSGT'] } });
let seq = 0;
const std = (d, o) => Object.assign({ id: 'X' + (++seq), date: d, company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: d + ' 17:00', phone: 'P13', status: 'active', received_at: d + ' 17:01' }, o);
put('LIST_BUDGET', std('2027-01-01', { month: '2027-01', budget_mt: '104', abw_kg: '15', work_days: '26' }));
// tickets: this week 18.5 MT against a week's budget of 24; the three weeks before 20, 22, 25
[['2027-01-12', 'T1', 'D1', '10.2'], ['2027-01-13', 'T2', 'D2', '8.3'], ['2027-01-05', 'T3', 'D3', '25'], ['2026-12-29', 'T4', 'D4', '22'], ['2026-12-22', 'T5', 'D5', '20']].forEach(x => {
  put('FH_DISPATCH', std(x[0], { trip: x[2], dn_no: x[2], lorry: 'LR 9009', bunches: '600', block: '01' })); put('FH_TICKET', std(x[0], { ticket_no: x[1], trip: x[2], nett_mt: x[3], bunches: '600' })); });
// harvest: block 01 on 13 Jan, block 03 last on 28 Dec (18 days before today)
put('FH_WORK', std('2027-01-13', { worker_id: 'WA', task_code: 'HA', block: '01', bunches: '120' })); put('FH_WORK', std('2026-12-28', { worker_id: 'WA', task_code: 'HA', block: '03', bunches: '90' }));
// chits on 11, 12, 13 Jan (rain 12 mm on the 12th); only the 11th is closed
['2027-01-11', '2027-01-12', '2027-01-13'].forEach((d, i) => { put('FH_CHIT', std(d, { chit: 'C' + i, rain_mm: i === 1 ? '12' : '0' }));
  for (let n = 0; n < 10; n++) put('FH_MUSTER', std(d, { chit: 'C' + i, worker_id: 'W' + n, task_code: 'HA', muster: i === 2 && n === 0 ? 'T' : 'H' })); });
// the month's programme: manuring block 02, 20 Ha in January; 4 Ha done by the 13th
put('LIST_PROGRAMME', std('2027-01-01', { year: '2027', task_code: 'MAN', block: '02', month: '2027-01', round: '1', ha: '20' })); put('FH_JOBDAY', std('2027-01-13', { chit: 'C2', task_code: 'MAN', block: '02', qty: '4', unit: 'Ha' }));
put('FH_DAYCLOSE', std('2027-01-11', { chit: 'C0', kind: 'close', closed_by: 'STF-X', closed_at: '2027-01-11 18:00' }));
U.hq = post({ key: OWN, action: 'userAdd', name: 'HQ Contoh', role: 'HQ', estates: ['SDK', 'SSGT'] });
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));
const W1 = '2027-01-11', W2 = '2027-01-18';
const pinOf = who => who === 'owner' ? OWN : U[who].pin, phOf = who => who === 'owner' ? 'P01' : U[who].phone;
const meet = (who, w, e) => post({ key: pinOf(who), action: 'meet', phone: phOf(who), estate: e || 'SSGT', week: w || W1 });
let S = 0;
const nowAt = () => { const s = new RD(NOW0.t + 8 * 3600e3).toISOString(); return s.slice(0, 10) + ' ' + s.slice(11, 16); };
const wr = (who, o) => { NOW0.t += 60000; const id = 'M' + (++S); const r = post({ key: pinOf(who), action: 'saveBatch', phone: phOf(who), items: [{ tab: 'FH_MEET', row: Object.assign({ id, date: nowAt().slice(0, 10), company: 'SPLT', estate: 'SSGT', keyed_by: 'x', keyed_at: nowAt(), phone: phOf(who), status: 'active', replaces: '', week: W1, ref: '', text: '', who: '', due: '', result: '', note: '' }, o) }] }); r.id = id; return r; };
const ok1 = r => !!(r.ok && r.results && r.results[0].ok), er = r => (r.results && r.results[0] && r.results[0].error) || r.error || '';
const codeOf = who => meet(who).me;

let r = meet('clerk');
check('office: the agenda is built from the records, red lines first', r.ok && r.lines.map(l => l.k + ':' + l.lv).join() === 'crop:r,round:r,upkeep:r,close:r,quality:i,left:i,need:i,attend:i,rain:i', r.lines && r.lines.map(l => l.k + ':' + l.lv).join());
const ln = k => r.lines.find(l => l.k === k);
check('harvest against the week\'s budget, with the three weeks before', ln('crop').v === 18.5 && ln('crop').bud === 24 && ln('crop').tr.join() === '20,22,25,18.5', JSON.stringify(ln('crop')));
check('harvesting round: the block harvested longest ago, counted to today', ln('round').block === '03' && ln('round').v === 18, JSON.stringify(ln('round')));
check('days not closed: a day with a chit and no close, before today', ln('close').v === 2 && ln('close').days.join() === '2027-01-12,2027-01-13', JSON.stringify(ln('close')));
check('fruit quality with no grading on the week\'s tickets says no data, never a guess', ln('quality').nodata === 1 && ln('quality').lv === 'i');
check('attendance and rain from the chits', ln('attend').v === 97 && ln('rain').v === 12 && ln('rain').days === 1, JSON.stringify([ln('attend'), ln('rain')]));
check('upkeep against the month\'s programme: 4 of 20 Ha by mid-month is behind; and what is left is listed for step 4', ln('upkeep').v === 20 && ln('upkeep').task === 'MAN' && ln('upkeep').exp === 48 && r.plan.length === 1 && r.plan[0].ha === 16, JSON.stringify([ln('upkeep'), r.plan]));
check('harvesters a day against the need of the budget (104 MT ÷ 26 days ÷ 1.5 = 3)', ln('need').need === 3 && ln('need').v === 9.7 && ln('need').lv === 'i', JSON.stringify(ln('need')));
check('the meeting day and the minutes limit; not started', r.status === 'none' && r.day === '2027-01-15' && r.due === '2027-01-16');
check('who may be named: logins at the estate, and HQ', r.names.map(n => n.name).join() === 'Adi Contoh,HQ Contoh,Rina Contoh,Samsir Contoh', r.names.map(n => n.name).join());
check('another estate\'s login is refused; a week that is not a Monday is refused', meet('mck').ok === false && meet('clerk', '2027-01-12').error === 'bad_week');
// own agenda and the Owner's direction
check('anyone with a login adds an own agenda item', ok1(wr('staff', { kind: 'agenda', text: 'Rumah pekerja No. 4 bocor' })) && ok1(wr('mgr', { kind: 'agenda', text: 'Lawatan HQ: siapa sambut' })) && ok1(wr('hq', { kind: 'agenda', text: 'Stok baja' })) && meet('clerk').agenda.length === 3);
check('an empty item is refused', er(wr('staff', { kind: 'agenda', text: ' ' })) === 'meet_need');
check('only the Owner gives a direction', er(wr('mgr', { kind: 'arahan', text: 'x' })) === 'not_allowed' && ok1(wr('owner', { kind: 'arahan', text: 'Kenapa Blok 03 lewat?' })) && meet('clerk').arahan.length === 1);
// the meeting
check('nothing can be written before MULA MESYUARAT', er(wr('clerk', { kind: 'safe', result: '0' })) === 'meet_not_started');
check('the manager does not start or write the meeting; the clerk does', er(wr('mgr', { kind: 'start', result: 'tempat' })) === 'not_allowed' && ok1(wr('clerk', { kind: 'start', result: 'panggilan', text: 'Adi, Rina, Samsir' })));
r = meet('clerk');
check('started: who wrote, how she joined, who was there', r.status === 'started' && r.start.by === 'Rina Contoh' && r.start.mode === 'panggilan' && r.start.attend === 'Adi, Rina, Samsir');
const adi = codeOf("staff"), rina = codeOf("clerk");
check('an action needs a solution, a name and a date', er(wr('clerk', { kind: 'act', ref: 'L:crop', text: 'Tambah penuai', who: adi })) === 'meet_need' && er(wr('clerk', { kind: 'act', ref: 'L:crop', text: 'Tambah penuai', due: '2027-01-18' })) === 'meet_need' && er(wr('clerk', { kind: 'act', ref: 'L:crop', who: adi, due: '2027-01-18' })) === 'meet_need');
check('"no action" needs its reason', er(wr('clerk', { kind: 'act', ref: 'L:close', result: 'none' })) === 'meet_need' && ok1(wr('clerk', { kind: 'act', ref: 'L:close', result: 'none', note: 'Sudah selesai sebelum mesyuarat' })));
const a1 = wr('clerk', { kind: 'act', ref: 'L:crop', text: 'Tambah penuai minggu depan', who: adi, due: '2027-01-18' });
const a2 = wr('clerk', { kind: 'act', ref: 'L:round', text: 'Masuk Blok 03 dahulu', who: adi, due: '2027-01-19' });
const gapE = er(wr('clerk', { kind: 'end', result: 'sent' }));
const a2b = wr('clerk', { kind: 'act', ref: 'L:round', text: 'Masuk Blok 03 dahulu Isnin', who: rina, due: '2027-01-18' });
check('actions saved; an action changed is a new row and the newest stands', ok1(a1) && ok1(a2) && ok1(a2b) && meet('clerk').acts.filter(x => x.ref === 'L:round').length === 1 && meet('clerk').acts.find(x => x.ref === 'L:round').whoName === 'Rina Contoh');
r = meet('clerk'); const ag = r.agenda, ar = r.arahan;
wr('clerk', { kind: 'act', ref: 'G:' + ag[0].id, result: 'none', note: 'Tangguh ke minggu depan' }); wr('clerk', { kind: 'act', ref: 'G:' + ag[1].id, result: 'none', note: 'Dibincang sahaja' });
wr('clerk', { kind: 'act', ref: 'G:' + ag[2].id, text: 'Pesan 40 beg', who: 'Pembekal Contoh', due: '2027-01-20' });
wr('clerk', { kind: 'act', ref: 'O:' + ar[0].id, text: 'Gang A masuk Blok 03 Isnin', who: adi, due: '2027-01-18' });
wr('clerk', { kind: 'act', ref: 'I:s:1', text: 'Beli 2 sabit', who: rina, due: '2027-01-20', note: 'Sabit tumpul' }); wr('clerk', { kind: 'none', ref: 'k', result: 'yes' }); wr('clerk', { kind: 'none', ref: 'm', result: 'yes' });
wr('clerk', { kind: 'safe', result: '0' }); wr('clerk', { kind: 'stock', text: 'Baja,Diesel' }); wr('clerk', { kind: 'target', result: '26' });
r = meet('clerk');
check('the minutes hold every answer: safety, stock, target, no-issue ticks, an issue with its action, a person named in words', r.safe === '0' && r.stock === 'Baja,Diesel' && r.target === 26 && r.none.k && r.none.m && !r.none.s && r.acts.find(x => x.ref === 'I:s:1').issue === 'Sabit tumpul' && r.acts.find(x => x.who === 'Pembekal Contoh').whoName === 'Pembekal Contoh', JSON.stringify(r.none));
wr('clerk', { kind: 'act', ref: 'L:upkeep', result: 'none', note: 'Hujan lebat' });
check('the office refuses minutes with a hole in them, step by step', gapE === 'meet_gap2', gapE);
check('the manager cannot confirm minutes that are not sent', er(wr('mgr', { kind: 'confirm', result: 'yes' })) === 'meet_not_sent');
check('TAMAT DAN SIMPAN MINIT sends them', ok1(wr('clerk', { kind: 'end', result: 'sent' })) && meet('mgr').status === 'sent');
check('nothing more is written into sent minutes', er(wr('clerk', { kind: 'safe', result: '1' })) === 'meet_sent' && er(wr('clerk', { kind: 'start', result: 'tempat' })) === 'meet_sent');
check('before the confirmation nobody has an action yet', meet('staff').mine.length === 0);
check('sending back needs a note; the staff and the clerk cannot confirm or send back', er(wr('mgr', { kind: 'back' })) === 'meet_need' && er(wr('clerk', { kind: 'confirm', result: 'yes' })) === 'not_allowed' && er(wr('staff', { kind: 'back', note: 'x' })) === 'not_allowed');
check('PULANGKAN with a note opens the minutes again', ok1(wr('mgr', { kind: 'back', note: 'Tarikh Blok 03 salah' })) && meet('clerk').status === 'back' && meet('clerk').back.note === 'Tarikh Blok 03 salah' && ok1(wr('clerk', { kind: 'act', ref: 'L:round', text: 'Masuk Blok 03 dahulu Isnin', who: adi, due: '2027-01-18' })));
wr('clerk', { kind: 'end', result: 'sent' });
check('DISAHKAN by the manager', ok1(wr('mgr', { kind: 'confirm', result: 'yes' })) && meet('clerk').status === 'confirmed' && meet('clerk').confirm.by === 'Samsir Contoh');
// actions and proof
r = meet('staff'); const mine = r.mine;
check('after DISAHKAN each action is on the named person\'s list only', mine.length === 3 && mine.every(x => x.who === adi) && meet('clerk').mine.length === 1 && meet('mgr').mine.length === 0, mine.map(x => x.text).join(' | '));
check('the manager and the Owner see the team\'s open actions; the staff does not', meet('mgr').team.length === 5 && meet('staff').team.length === 0, String(meet('mgr').team.length));
const cropAct = mine.find(x => x.ref === 'L:crop'), roundAct = mine.find(x => x.ref === 'L:round'), ownAct = mine.find(x => x.ref.indexOf('O:') === 0);
check('NO PROOF, NO CLOSE: a close with no proof is refused', er(wr('staff', { kind: 'done', ref: cropAct.id })) === 'meet_proof' && er(wr('staff', { kind: 'done', ref: cropAct.id, result: 'yes' })) === 'meet_proof');
check('an E-Book record as proof must say which record', er(wr('staff', { kind: 'done', ref: cropAct.id, result: 'rekod' })) === 'meet_need');
check('"saya sudah lihat" is the manager\'s only, and needs one line', er(wr('staff', { kind: 'done', ref: cropAct.id, result: 'lihat', note: 'ok' })) === 'meet_proof' && er(wr('mgr', { kind: 'done', ref: cropAct.id, result: 'lihat' })) === 'meet_need');
check('only the named person closes with a photo or a record', er(wr('clerk', { kind: 'done', ref: cropAct.id, result: 'foto', note: '1 foto' })) === 'meet_not_yours');
check('the named person closes with a photo', ok1(wr('staff', { kind: 'done', ref: cropAct.id, result: 'foto', note: '1 foto' })) && meet('staff').mine.find(x => x.id === cropAct.id).done.kind === 'foto');
check('the manager closes another with "saya sudah lihat" and his words', ok1(wr('mgr', { kind: 'done', ref: ownAct.id, result: 'lihat', note: 'Gang A di Blok 03 pagi ini' })) && meet('staff').mine.find(x => x.id === ownAct.id).done.note === 'Gang A di Blok 03 pagi ini');
check('an action that is not in any minutes cannot be closed', er(wr('staff', { kind: 'done', ref: 'NOPE', result: 'foto', note: '1' })) === 'meet_no_act');
check('nothing was deleted: every accepted answer is its own row', rowsOf('FH_MEET') > 25, String(rowsOf('FH_MEET')));
// the week after
NOW0.t += 7 * 864e5; Object.keys(cache).forEach(k => delete cache[k]);
r = meet('clerk', W2);
check('next week: actions still open come back as promises; closed ones do not', r.status === 'none' && r.promises.map(p => p.ref).sort().join() === 'G:' + ag[2].id + ',I:s:1,L:round', r.promises.map(p => p.ref).join());
check('next week: the item held over returns, marked; the one only discussed does not; the answered direction is gone', r.agenda.length === 1 && r.agenda[0].text === 'Rumah pekerja No. 4 bocor' && r.agenda[0].held === 1 && r.arahan.length === 0, JSON.stringify(r.agenda));
check('next week: the agenda lines move on (this week has no chit yet: it says so)', r.lines.find(l => l.k === 'attend').nodata === 1 && r.lines.find(l => l.k === 'crop').tr[2] === 18.5);
wr('clerk', { kind: 'start', result: 'tempat', week: W2 }); wr('clerk', { kind: 'promise', week: W2, ref: roundAct.id, result: 'late' });
check('TAMAT is refused while a promise is not answered', er(wr('clerk', { kind: 'end', result: 'sent', week: W2 })) === 'meet_gap1');
check('the clerk cannot write SELESAI for a promise that has no proof', er(wr('clerk', { kind: 'promise', week: W2, ref: roundAct.id, result: 'done' })) === 'meet_proof');
check('a promise answered BELUM is counted late', meet('clerk', W2).promises.find(p => p.id === roundAct.id).ans === 'late' && meet('staff', W2).mine.find(x => x.id === roundAct.id).late === 1);
check('in person is remembered from the last meeting held in person', meet('clerk', W2).lastInPerson === '' && true);
const before = ['FH_WORK', 'FH_TICKET', 'FH_CHIT', 'FH_MUSTER', 'FH_DISPATCH', 'FH_DAYCLOSE'].map(rowsOf).join();
check('key-in tabs were never written', before === '2,5,3,30,5,1', before);
NOW0.t -= 7 * 864e5 + 0; Object.keys(cache).forEach(k => delete cache[k]);

// ---------------- the phone ----------------
NOW0.t += 14 * 864e5; Object.keys(cache).forEach(k => delete cache[k]);   // Fri 29 Jan 2027: a new week, nothing started
const W3 = '2027-01-25';
const realRows = rowsOf('FH_MEET');
const lat = post({ key: U.staff.pin, action: 'meet', phone: U.staff.phone, estate: 'SSGT', week: W3, latihan: 1 });
check('Latihan: an empty practice book gets made-up red lines to practise on, marked as examples', lat.ok && lat.practice === true && lat.demo === true && lat.lines.filter(l => l.lv === 'r').length >= 5, JSON.stringify(lat.lines).slice(0, 300));
const latW = post({ key: U.staff.pin, action: 'saveBatch', phone: U.staff.phone, latihan: 1, items: [{ tab: 'FH_MEET', row: { id: 'LAT1', date: '2027-01-29', company: 'SPLT', estate: 'SSGT', keyed_by: 'x', keyed_at: '2027-01-29 14:00', phone: U.staff.phone, status: 'active', replaces: '', week: W3, kind: 'arahan', ref: '', text: 'Cuba arahan', who: '', due: '', result: '', note: '' } }] });
check('Latihan: any position may try every hand, and the real book is not touched', ok1(latW) && rowsOf('FH_MEET') === realRows && post({ key: U.staff.pin, action: 'meet', phone: U.staff.phone, estate: 'SSGT', week: W3, latihan: 1 }).arahan.length === 1 && meet('staff', W3).arahan.length === 0);
check('W2 was started and never ended: by the Monday after it shows as not held', meet('clerk', W2).missed === true && meet('clerk', W1).missed === false);
check('TUNDA MESYUARAT needs a reason and a date, the Monday after at the latest', er(wr('clerk', { kind: 'tunda', week: W3, due: '2027-01-30' })) === 'meet_need' && er(wr('clerk', { kind: 'tunda', week: W3, note: 'Banjir jalan', due: '2027-02-02' })) === 'meet_tunda' && er(wr('mgr', { kind: 'tunda', week: W3, note: 'x', due: '2027-01-30' })) === 'not_allowed');
check('postponed with its reason; the manager sees it', ok1(wr('clerk', { kind: 'tunda', week: W3, note: 'Banjir jalan', due: '2027-01-30' })) && meet('mgr', W3).status === 'postponed' && meet('mgr', W3).tunda.reason === 'Banjir jalan' && meet('mgr', W3).tunda.date === '2027-01-30');
check('the round promise was late once: level 1 (back on the agenda)', meet('clerk', W3).promises.find(p => p.id === roundAct.id).level === 1);
const all0 = post({ key: OWN, action: 'meetAll', phone: 'P01', week: W3 });
check('the Owner reads every estate of the week; a staff login cannot', all0.ok && all0.estates.length >= 3 && all0.estates.find(e => e.estate === 'SSGT').status === 'postponed' && post({ key: U.staff.pin, action: 'meetAll', phone: U.staff.phone, week: W3 }).error === 'not_allowed', JSON.stringify(all0).slice(0, 200));
check('Sugut: more than 2 weeks with no meeting in person is marked (the last one, W1, was by call)', all0.estates.find(e => e.estate === 'SSGT').inPersonLate === true && all0.estates.find(e => e.estate === 'MELU').inPersonLate === false);
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), errs = [], sent = [];
  let old = false;
  async function open(who, o) {
    o = o || {};
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuala_Lumpur' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new RD(NOW0.t) });
    await p.route('https://script.google.com/**', async rt => { const bd = rt.request().postData() || '{}'; const q = JSON.parse(bd); if (q.items) q.items.forEach(i => sent.push(i.tab)); let out; if (old && q.action === 'meet') out = { ok: false, error: 'unknown_action' }; else out = JSON.parse(ctx.doPost({ postData: { contents: bd } })); if (o.off && out.sw && out.sw.live) delete out.sw.live['baru:mesyuarat']; rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) }); });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(a.ph)); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); }, { ph: phOf(who) });
    await p.reload(); await p.fill('#key', pinOf(who)); await p.waitForSelector('#home:not([hidden])');
    await p.clock.runFor(1500); await p.waitForTimeout(400);
    await p.evaluate(() => EA.homePane('laporan')); await p.waitForTimeout(300);
    return p;
  }
  const settle = async p => { await p.clock.runFor(4000); await p.waitForTimeout(350); };
  const go = async p => { await p.evaluate(() => { const s = document.getElementById('sheet-back'); if (s) s.hidden = true; document.getElementById('lp-meet').click(); }); await p.waitForSelector('.mt'); await p.waitForTimeout(600); await settle(p); };
  const txt = async p => (await p.innerText('.mt')).replace(/\n+/g, ' · ');
  const shot = async (p, n) => { if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/mt-' + n + '.png', fullPage: true }); };
  const tap = async (p, sel) => { await p.evaluate(s => document.querySelector(s).click(), sel); await p.waitForTimeout(60); };
  const sized = async p => p.evaluate(() => ({ wide: document.documentElement.scrollWidth > innerWidth + 1, small: [...document.querySelectorAll('.mt button, .mt label.btn')].filter(x => x.offsetHeight && x.offsetHeight < 40).map(x => (x.id || x.className) + ':' + x.offsetHeight) }));

  let p = await open('clerk', { off: true });
  check('switch off: the clerk of a live estate has no weekly meeting button', await p.locator('#lp-meet').count() === 0);
  await p.context().close();

  p = await open('clerk'); await go(p);
  let t = await txt(p);
  check('the clerk opens Laporan › Mingguan and sees the week, postponed with its reason, and can still start it', /25\/1–31\/1/.test(t) && /Ditunda ke|Postponed to/.test(t) && /Banjir jalan/.test(t) && await p.locator('#mt-start').count() === 1, t.slice(0, 200));
  await tap(p, '[data-mode="tempat"]'); await tap(p, '[data-att]'); await tap(p, '#mt-start'); await settle(p);
  t = await txt(p);
  check('MULA MESYUARAT: step 1 lists last weeks\' open promises', /1 · /.test(t) && await p.locator('[data-pr][data-v="late"]').count() === 3 && await p.locator('[data-pr][data-v="done"]').count() === 0, t.slice(0, 300));
  await tap(p, '#mt-nx');
  check('step 1 does not pass until every promise is answered', /Jawab setiap janji|Answer every promise/.test(await txt(p)));
  const prs = await p.$$eval('[data-pr][data-v="late"]', x => x.map(e => e.dataset.pr));
  for (const id of prs) await tap(p, `[data-pr="${id}"][data-v="late"]`);
  check('a promise answered BELUM a second time says where it climbs to', /Kali ke-2 lewat|Late a second time/.test(await txt(p)));
  await tap(p, '#mt-nx');
  t = await txt(p);
  check('step 2: the red lines built by E-Book, each waiting for an action', /2 · /.test(t) && await p.locator('[data-ed="L:crop"]').count() === 1 && await p.locator('[data-ed="L:round"]').count() === 1 && /32 (hari|days)/.test(t), t.slice(0, 300));
  let z = await sized(p);
  check('step 2 fits the phone: no sideways scroll, every button at least 40 px high', !z.wide && z.small.length === 0, JSON.stringify(z));
  await tap(p, '[data-ed="L:crop"]'); await tap(p, '[data-qp]'); await shot(p, 'step2'); await tap(p, '[data-fs="L:crop"]');
  check('an action with no name or date is not saved', /Isi penyelesaian|Fill the solution/.test(await txt(p)));
  await tap(p, `[data-fw="${adi}"]`); await tap(p, '[data-fb]'); await tap(p, '[data-fs="L:crop"]');
  await tap(p, '[data-ed="L:round"]'); await tap(p, '[data-nr]');
  check('step 2 also shows upkeep behind the programme, built by E-Book', await p.locator('[data-ed="L:upkeep"]').count() === 1 && /20% (daripada program|of the month)/.test(await txt(p)));
  await tap(p, '[data-ed="L:upkeep"]'); await tap(p, '[data-nr]');
  await tap(p, '#mt-nx');
  check('step 2 does not pass until Safety is answered', /Keselamatan|Safety/.test(await txt(p)) && /2 · /.test(await txt(p)) && /perlu tindakan atau sebab|needs an action or a reason/.test(await txt(p)));
  await tap(p, '[data-safe="0"]'); await tap(p, '[data-stock="Diesel"]'); await tap(p, '#mt-nx');
  t = await txt(p);
  await shot(p, 'step3');
  check('step 3: the item held over last time is back, with who brought it', /3 · /.test(t) && /Rumah pekerja No. 4 bocor/.test(t) && /Adi/.test(t));
  await tap(p, '#mt-nx');
  check('step 3 does not pass until the item has an outcome and each of the three has spoken', /Setiap agenda|Every agenda item/.test(await txt(p)));
  await tap(p, '[data-ed^="G:"]'); await tap(p, '[data-nr]');
  await tap(p, '[data-ed="I:s:new"]'); await p.fill('#mt-iss', 'Sabit tumpul'); await p.fill('#mt-txt', 'Beli 2 sabit'); await p.fill('#mt-who', 'Pembekal Contoh'); await tap(p, '[data-fb]'); await tap(p, '[data-fs="I:s:new"]');
  await tap(p, '[data-none="k"]'); await tap(p, '[data-none="m"]'); await tap(p, '#mt-nx');
  t = await txt(p);
  check('step 4: next week\'s harvest target against the budget, and what is left of the month\'s programme', /4 · /.test(t) && /24 MT/.test(t) && /16 Ha/.test(t));
  await tap(p, '[data-tg="2"]'); await tap(p, '#mt-end'); await settle(p); await settle(p);
  t = await txt(p);
  let off = meet('clerk', W3);
  check('TAMAT DAN SIMPAN MINIT: the minutes are sent, and the office has every answer', /Dihantar|Sent/.test(t) && off.status === 'sent' && off.target === 26 && off.safe === '0' && off.acts.length === 5 && off.acts.find(x => x.ref === 'L:crop').who === adi && off.start.mode === 'tempat', JSON.stringify({ s: off.status, t: off.target, n: off.acts.length }));
  check('the clerk has no DISAHKAN button', await p.locator('#mt-conf').count() === 0);
  await p.context().close();

  p = await open('mgr'); await go(p);
  await shot(p, 'mgr');
  check('the manager reads the minutes and has DISAHKAN and PULANGKAN', /Tambah penuai minggu depan/.test(await txt(p)) && await p.locator('#mt-conf').count() === 1 && await p.locator('#mt-ret').count() === 1 && await p.locator('#mt-start, #mt-end').count() === 0);
  await tap(p, '#mt-conf'); await settle(p);
  check('DISAHKAN', /Disahkan|Confirmed/.test(await txt(p)) && meet('mgr', W3).status === 'confirmed');
  await p.click('#mt-print'); await p.waitForTimeout(500);
  const prt = await p.evaluate(() => { const d = document.querySelector('#print-area'); return d ? d.textContent : ''; });
  check('CETAK MINIT: one A4 with the lines, the actions, who and when, and the three signatures', /MINIT MESYUARAT MINGGUAN/.test(prt) && /Tambah penuai minggu depan/.test(prt) && /Adi Contoh/.test(prt) && /Disahkan oleh/.test(prt) && /Samsir Contoh/.test(prt), prt.slice(0, 300));
  const allS = post({ key: OWN, action: 'meetAll', phone: 'P01', week: W3 }).estates.find(e => e.estate === 'SSGT');
  check('the Owner\'s page: held, who wrote, how she joined, the actions; in person now, so no mark', allS.status === 'confirmed' && allS.mode === 'tempat' && allS.by === 'Rina Contoh' && allS.acts === 2 && allS.inPersonLate === false, JSON.stringify(allS).slice(0, 300));
  check('late promises climb: answered BELUM a second time, it sits under the manager\'s name', allS.late.length >= 1 && allS.late[0].n === 2 && allS.late[0].level === 2, JSON.stringify(allS.late));
  var td; td = who => (post({ key: pinOf(who), action: 'todo', phone: phOf(who), estate: 'SSGT' }).items || []).filter(x => /^MT:/.test(x.id)).map(x => x.id.slice(0, 4)).sort().join();
  check('Perlu tindakan: the manager gets the promise late twice', /MT:L/.test(td('mgr')), td('mgr'));
  await p.context().close();

  check('Perlu tindakan: the named person gets his action past its date', /MT:A/.test(td('clerk')) || /MT:A/.test(td('staff')), td('staff') + ' / ' + td('clerk'));
  p = await open('owner'); await go(p); await tap(p, '[data-tab="a"]'); await settle(p);
  t = await txt(p);
  check('the Owner\'s tab shows every estate and the late promises with their level', /Semua estet|Every estate/.test(t) && /Sugut/.test(t) && /Meliau/.test(t) && /di bawah nama Pengurus|under the manager/.test(t), t.slice(0, 400));
  await shot(p, 'all'); await p.context().close();
  p = await open('staff'); await go(p); await tap(p, '[data-tab="t"]');
  t = await txt(p);
  check('the named person finds his action under Tindakan saya', /Tambah penuai minggu depan/.test(t) && await p.locator('[data-pf]').count() >= 1, t.slice(0, 300));
  const mineId = meet('staff', W3).mine.find(x => x.week === W3).id;
  await tap(p, `[data-pf="${mineId}"]`);
  check('SELESAI stays shut until a proof is chosen', await p.locator(`[data-pd="${mineId}"]`).isDisabled() && await p.locator('[data-pk="lihat"]').count() === 0);
  await tap(p, '[data-pk="rekod"]'); await p.fill('#mt-pn', 'Chit 1/2 · 2 penuai baharu'); await shot(p, 'proof'); await tap(p, `[data-pd="${mineId}"]`); await settle(p); await settle(p);
  const dn = meet('staff', W3).mine.find(x => x.id === mineId).done;
  check('closed with its proof, and the office keeps what the proof is', /Selesai dengan bukti|Closed with proof/.test(await txt(p)) && dn && dn.kind === 'rekod' && dn.note === 'Chit 1/2 · 2 penuai baharu', JSON.stringify(dn));
  await tap(p, '[data-tab="g"]'); await p.fill('#mt-ag', 'Minta 20 pasang but getah'); await tap(p, '#mt-agok'); await settle(p);
  check('own agenda: added from his own login, for the next meeting', meet('staff', W3).agenda.some(g => g.text === 'Minta 20 pasang but getah'));
  z = await sized(p);
  check('the pages fit the phone', !z.wide && z.small.length === 0, JSON.stringify(z));
  await p.context().close();

  old = true; p = await open('clerk'); await p.evaluate(() => { localStorage.removeItem('ea.fh.meet.SSGT.2027-01-25'); Object.keys(localStorage).filter(k => /fh\.meet/.test(k)).forEach(k => localStorage.removeItem(k)); document.getElementById('lp-meet').click(); }); await p.waitForSelector('.mt'); await settle(p);
  check('an office without this answer says so in plain words', /Pejabat belum dikemas kini|office is not updated/.test(await txt(p)), (await txt(p)).slice(0, 200));
  old = false; await p.context().close();
  check('only FH_MEET was ever sent from these screens', sent.length > 0 && sent.every(x => x === 'FH_MEET' || x === 'APP_ERROR'), [...new Set(sent)].join());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
