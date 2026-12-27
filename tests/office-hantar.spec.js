// E-Book test · Penghantaran bulan, the office's answer (hantar_ in server/core.gs). Brief_Tiket_Dulu_DN_Kemudian v1.0, Part D,
// signed by YC Lee 23 Dec 2026. Read only: one line per mill ticket, the net tonnes by block, rejects, "waiting" and "late".
// The December totals are the ones in the brief (123.58 MT; blocks 63.92, 41.49, 18.17). Every name, plate and ticket number
// is made up. The clock is fixed at Wed 23 Dec 2026, 3:00 pm.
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
const RD = Date, NOW0 = { t: RD.UTC(2026, 11, 23, 7, 0) };   // Wed 23 Dec 2026, 3:00 pm in Sabah
class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW0.t); } static now() { return NOW0.t; } }
ctx.Date = FD;
vm.createContext(ctx); vm.runInContext(code, ctx);
ctx.setupTestCopy();
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 200 }, body)) } }));
const OWN = '583920';
post({ key: OWN, action: 'login', phone: 'P01' });
const U = {};
[['staff', 'Staf Contoh', 'Staff', ['SSGT', 'PTAN']], ['clerk', 'Kerani Contoh', 'Clerk', ['SSGT', 'PTAN']], ['mgr', 'Pengurus Contoh', 'Manager', ['SSGT', 'PTAN']], ['hq', 'HQ Contoh', 'HQ', ['SDK', 'SSGT', 'PTAN', 'MELU']], ['mck', 'Kerani Meliau', 'Clerk', ['MELU']]]
  .forEach(x => { U[x[0]] = post({ key: OWN, action: 'userAdd', name: x[1], role: x[2], estates: x[3] }); });
ctx.setupLiveSheet();
const L = books['LIVE1'], wipe = () => Object.keys(cache).filter(k => /^rd\||^gen/.test(k)).forEach(k => delete cache[k]); Object.keys(cache).forEach(k => delete cache[k]);
const put = (tab, o) => { const sh = ctx.roomTab_(L, tab), h = sh.rows[0]; sh.rows.push(h.map(c => o[c] == null ? '' : String(o[c]))); wipe(); };
const book = () => JSON.stringify(L.getSheets().filter(s => /^(FH_|LIST_)/.test(s.name)).map(s => [s.name, s.rows]));
let seq = 0;
const row = (tab, d, o) => { const r = Object.assign({ id: 'T' + (++seq), date: d, company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-X', keyed_at: d + ' 17:00', phone: 'P13', status: 'active', received_at: d + ' 17:01' }, o); put(tab, r); return r; };
const day = n => '2026-12-' + String(n).padStart(2, '0');
// one lorry: its DN (bunches by block) and its mill ticket, as the phones save them; the office's or the phone's split when asked
function lorry(n, no, dn, time, mt, blocks, o) {
  o = o || {}; const e = { estate: o.est || 'SSGT', company: o.co || 'SPLT' }, d = day(n), tot = Object.values(blocks || {}).reduce((a, b) => a + b, 0), trip = blocks ? 'LR-' + no : '';
  if (blocks) Object.keys(blocks).forEach(b => row('FH_DISPATCH', o.dnDay ? day(o.dnDay) : d, Object.assign({ trip, dn_no: dn, block: b, bunches: blocks[b], lorry: 'SAA1234', mill: 'Boustead (BOU)', driver: 'PEMANDU A', keyed_at: day(o.dnKeyed || n) + ' 17:30', keyed_by: o.dnBy || 'STF-X' }, e)));
  row('FH_TICKET', d, Object.assign({ ticket_no: no, trip, do_no: dn, mill: o.mill || 'Boustead (BOU)', lorry: 'SAA1234', driver: 'PEMANDU A', time, first_kg: o.w1 || Math.round(16000 + mt * 1000), second_kg: o.w1 ? Math.round(o.w1 - mt * 1000) : 16000, nett_kg: Math.round(mt * 1000), nett_mt: mt, bunches: tot || '', keyed_by: o.by || 'CLK-X', rej_ur: o.old ? o.old[0] : '', rej_emp: o.old ? o.old[1] : '', rej_rott: o.old ? o.old[2] : '' }, e));
  if (o.split) Object.keys(o.split).forEach(b => row('FH_TICKET_BLOCK', d, Object.assign({ ticket_no: no, block: b, bunches: blocks[b], mt: o.split[b] }, e)));
  if (o.g) row('FH_GRADING', d, Object.assign({ ticket_no: no, rej_ur: o.g[0], rej_eb: o.g[1], rej_rt: o.g[2] }, e));
}
// Sugut, December: the brief's own weights and blocks (section 5), with made-up ticket numbers, lorry and driver. Keyed out of order.
lorry(4, '900002', '7549', '5.44', 11.41, { '01': 800 }, { split: { '01': 11.41 }, g: [16, 2, 0] });
lorry(3, '900001', '7548', '5.24', 15.09, { '01': 900, '02': 120 }, { w1: 31500, split: { '01': 13.32, '02': 1.77 }, g: [20, 4, 0], dnBy: 'OWNER-FIX', dnKeyed: 17 });
lorry(5, '900003', '7550', '18.36', 8.49, { '01': 600 }, { mill: 'Sri Kamusan CC (SKCC)', split: { '01': 8.49 }, old: [28, 52, 2] });
lorry(8, '900004', '7551', '2.03', 14.91, { '01': 1000 }, { split: { '01': 14.91 }, g: [10, 10, 0] });
lorry(10, '900005', '7552', '3.03', 11.44, { '01': 800 }, { split: { '01': 11.44 }, g: [32, 12, 0] });
lorry(11, '900006', '7553', '6.25', 18.17, { '04': 1200 }, { g: [9, 10, 0] });                                   // no split saved: worked out from the DN
lorry(15, '900007', '7554', '6.50', 11.53, { '01': 435, '02': 718 }, { g: [3, 15, 0] });                       // two blocks: 435 and 718 of 1,153 bunches
lorry(17, '900008', '7555', '5.15', 11.93, { '02': 700 }, { split: { '02': 11.93 }, g: [17, 49, 2], dnKeyed: 19 });   // the office moved the DN to its day: late
lorry(19, '900009', '7556', '12.18', 10.03, { '02': 618 }, { split: { '02': 10.03 }, g: [9, 10, 0], dnKeyed: 21, dnDay: 21 });   // DN still on the day it was keyed: late
lorry(21, '900010', '7557', '18.05', 10.58, { '02': 700 }, { split: { '02': 10.58 }, g: [39, 90, 11] });
lorry(30, '890001', '7500', '9.00', 9, { '03': 500 }, {}); L.getSheetByName('FH_TICKET').rows.slice(-1)[0][1] = '2026-11-30';   // November: not in this sheet
row('FH_TICKET', day(12), { ticket_no: '900099', nett_mt: 5, status: 'removed' });
row('LIST_BUDGET', '2026-01-01', { month: '2026-12', budget_mt: 180, work_days: 26 });
// Paitan group: three areas, one ticket still waiting for its DN, one old ticket with weights only
const P = { est: 'PTAN' };
lorry(2, '910001', '6601', '10.00', 12, { '01': 300, '9A': 100 }, P); lorry(4, '910002', '6602', '11.00', 10, { 'T1': 200, 'T3': 200 }, { est: 'PTAN', co: 'PJSB', g: [5, 0, 0] });
lorry(9, '910003', '6603', '12.00', 8.2, { 'A1': 640 }, { est: 'PTAN', co: '43AC' }); lorry(18, '910004', '6604', '13.10', 14.96, null, P); lorry(19, '910005', '', '14.00', 3, null, { est: 'PTAN', co: 'PJSB', by: 'IMPORT' });
[['SPLT', 275], ['PJSB', 52], ['43AC', 44]].forEach(x => row('LIST_BUDGET', '2026-01-01', { estate: 'PTAN', company: x[0], month: '2026-12', budget_mt: x[1] }));
Object.keys(U).forEach(k => post({ key: U[k].pin, action: 'login', phone: U[k].phone }));

const ask = (who, m, e) => post({ key: who === 'owner' ? OWN : U[who].pin, action: 'hantar', phone: who === 'owner' ? 'P01' : U[who].phone, estate: e || 'SSGT', month: m || '2026-12' });
const crop0 = JSON.stringify(post({ key: OWN, action: 'crop', phone: 'P01', estate: 'SSGT', month: '2026-12' })), book0 = book();
const r = ask('clerk'), T = no => r.tickets.find(t => t.no === no), sum = f => Math.round(r.tickets.reduce((a, t) => a + (f(t) || 0), 0) * 100) / 100;
check('ten tickets of December, in lorry order (by day, then by time), no removed ticket, none of November', r.ok && r.tickets.map(t => t.no).join() === '900001,900002,900003,900004,900005,900006,900007,900008,900009,900010', JSON.stringify(r).slice(0, 300));
check('the month adds up as in the brief: 123.58 MT', sum(t => t.nett) === 123.58, String(sum(t => t.nett)));
check('by block as in the brief: 63.92 · 41.49 · none · 18.17', sum(t => t.blocks['01']) === 63.92 && sum(t => t.blocks['02']) === 41.49 && sum(t => t.blocks['03']) === 0 && sum(t => t.blocks['04']) === 18.17, [1, 2, 3, 4].map(b => sum(t => t.blocks['0' + b])).join(' '));
check('a ticket with no saved split takes it from its DN, shared by bunches, and the parts equal the net weight', T('900006').blocks['04'] === 18.17 && T('900007').blocks['01'] === 4.35 && T('900007').blocks['02'] === 7.18, JSON.stringify(T('900007').blocks));
check('the line holds the time, centre, DO, lorry, driver and both weights', T('900001').time === '5.24' && /BOU/.test(T('900001').mill) && T('900001').dn === '7548' && T('900001').lorry === 'SAA1234' && T('900001').driver === 'PEMANDU A' && T('900001').w1 === 31500 && T('900001').w2 === 16410);
check('rejects come from the clerk\'s grading, or from an old ticket\'s own columns: 452 in all', T('900001').ur === 20 && T('900001').emp === 4 && T('900003').emp === 52 && sum(t => t.ur + t.emp + t.rott) === 452, String(sum(t => t.ur + t.emp + t.rott)));
check('"late" only when the staff keyed the DN after the lorry day; an office fix is never late', r.tickets.filter(t => t.late).map(t => t.no).join() === '900008,900009', r.tickets.filter(t => t.late).map(t => t.no).join());
check('the month\'s target', r.target.SPLT === 180);
// a DN corrected later (Rule 4): the first keying decides "late"; the new row's blocks count once
const d2 = L.getSheetByName('FH_DISPATCH').rows, h2 = d2[0], old = d2.find(x => x[h2.indexOf('trip')] === 'LR-900006');
row('FH_DISPATCH', day(11), { trip: 'LR-900006', dn_no: '7553', block: '03', bunches: 1200, keyed_at: day(14) + ' 08:00', replaces: old[h2.indexOf('id')] });
const r2 = ask('clerk').tickets.find(t => t.no === '900006');
check('a corrected DN: its new block counts once, and it is not called late', r2.blocks['03'] === 18.17 && !r2.blocks['04'] && r2.late === false, JSON.stringify(r2.blocks));
d2.pop(); wipe();
// Paitan
const p = ask('mgr', '2026-12', 'PTAN'), Q = no => p.tickets.find(t => t.no === no);
check('Paitan: each ticket has its area, and the split by that area\'s blocks', Q('910001').co === 'SPLT' && Q('910001').blocks['01'] === 9 && Q('910001').blocks['9A'] === 3 && Q('910002').co === 'PJSB' && Q('910002').blocks.T1 === 5 && Q('910003').co === '43AC' && Q('910003').blocks.A1 === 8.2);
check('a ticket saved before its DN is "waiting", with no block; an old imported ticket is not', Q('910004').wait === true && !Object.keys(Q('910004').blocks).length && Q('910005').wait === false && !Object.keys(Q('910005').blocks).length);
check('each area\'s own target', p.target.SPLT === 275 && p.target.PJSB === 52 && p.target['43AC'] === 44, JSON.stringify(p.target));
// who may ask
check('the manager, HQ and the Owner get it', ask('mgr').ok && ask('hq').ok && ask('owner').ok);
check('the staff is refused, also right after the clerk asked (the shared 60 s memory)', ask('clerk').ok && ask('staff').ok === false && ask('staff').error === 'not_allowed');
check('another estate\'s clerk is refused, also right after', ask('clerk').ok && ask('mck').ok === false);
check('a month that is not a month is refused; an empty month is empty', ask('clerk', '2026').ok === false && ask('clerk', '2026-08').tickets.length === 0);
// read only
check('nothing was written: every tab is exactly as before', book() === book0);
check('the month report\'s answer (crop) is exactly as before', JSON.stringify(post({ key: OWN, action: 'crop', phone: 'P01', estate: 'SSGT', month: '2026-12' })) === crop0);
check('Latihan reads the practice book, never the real tickets', (x => x.ok && x.tickets.length === 0)(post({ key: U.clerk.pin, action: 'hantar', phone: U.clerk.phone, estate: 'SSGT', month: '2026-12', latihan: 1 })));
