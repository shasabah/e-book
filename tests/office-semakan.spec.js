// E-Book test (1.140) Brief_Semakan_Harian_Mingguan_Bulanan 1.0 Part 1, signed by YC Lee 22 Dec 2026 12:36 pm:
// D7 Telefon senyap (24 hours) and D8 Berat setandan luar julat (75–125% of the month's average; Kerani first, then
// Staf). Office script, made-up names and numbers only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), vm = require('vm');
const code = fs.readFileSync(require('path').resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
const pad = n => String(n).padStart(2, '0');
function fmt(d, z, f) { const t = new Date(d.getTime() + 8 * 3600e3); return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => ({ yyyy: t.getUTCFullYear(), MM: pad(t.getUTCMonth() + 1), dd: pad(t.getUTCDate()), HH: pad(t.getUTCHours()), mm: pad(t.getUTCMinutes()), ss: pad(t.getUTCSeconds()) })[k]); }
const ago = n => fmt(new Date(Date.now() - n * 864e5), '', 'yyyy-MM-dd');
const hoursAgo = h => fmt(new Date(Date.now() - h * 3600e3), '', 'yyyy-MM-dd HH:mm');
const std = ['id', 'date', 'company', 'estate', 'keyed_by', 'keyed_at', 'phone', 'status', 'replaces'];
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; nr = nr || 1; nc = nc || 1; return { getValues: () => s.rows.slice(r - 1, r - 1 + nr).map(x => { const y = x.slice(c - 1, c - 1 + nc); while (y.length < nc) y.push(''); return y; }), setValue: v => { s.rows[r - 1][c - 1] = v; } }; };
Sheet.prototype.appendRow = function (r) { this.rows.push(r); };
const H = cols => std.concat(cols);
const tabs = {};
const book = { getSheetByName: n => tabs[n] || null, getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur', insertSheet: n => (tabs[n] = new Sheet([[]])) };
const mem = {}, props = {};
const ctx = { console, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: () => book }, Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
  CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, getProperties: () => props }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, ContentService: {}, Logger: { log() {} } };
vm.createContext(ctx); vm.runInContext(code, ctx); ctx.book_ = () => book;
ctx.getJson_ = (k, d) => (props[k] ? JSON.parse(props[k]) : d);

const D = ago(1);
// made-up people: a Staf, a Kerani and a Pengurus at Meliau, each with one phone
tabs.USERS = new Sheet([['user_code', 'name', 'role', 'estates', 'pin_hash', 'status', 'phones', 'phone_names'],
  ['STF-MELU-01', 'Staf Contoh', 'Staff', 'MELU', '', 'active', 'P91', ''],
  ['CLK-MELU-01', 'Kerani Contoh', 'Clerk', 'MELU', '', 'active', 'P92', ''],
  ['MGR-MELU-01', 'Pengurus Contoh', 'Manager', 'MELU', '', 'active', 'P93', ''],
  ['OWN-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU', '', 'active', 'P94', '']]);
const T = (id, tk, trip, kg, keyedAt) => [id, D, 'SPLT', 'MELU', 'CLK-MELU-01', keyedAt || D + ' 08:00', 'P92', 'active', '', tk, trip, 'Mill Contoh', '', '', '', '', '', '', '', kg, kg / 1000, '', '', '', '', '', '', '', '', ''];
const DNr = (id, trip, dn, b) => [id, D, 'SPLT', 'MELU', 'STF-MELU-01', D + ' 07:00', 'P91', 'active', '', b, 'L1', 'Mill Contoh', '', '', '01', trip, dn, ''];
const TCOL = ['ticket_no', 'trip', 'mill', 'do_no', 'lorry', 'driver', 'time', 'first_kg', 'second_kg', 'deduct_kg', 'nett_kg', 'nett_mt', 'bunches', 'abw_kg', 'note', 'lorry_bunches', 'mill_bunches', 'rej_ur', 'rej_emp', 'rej_rott', 'rej_mt'];
function seed() {
  // three big normal lorries make the month's average 15.0 kg; the small test lorries hardly move it
  const big = 1000000, rows = [H(TCOL)], dns = [H(['bunches', 'lorry', 'mill', 'ramp_cleared', 'note', 'block', 'trip', 'dn_no', 'driver'])];
  [1, 2, 3].forEach(i => { rows.push(T('t' + i, 'N' + i, 'TR' + i, big * 15)); dns.push(DNr('d' + i, 'TR' + i, '90' + i, big)); });
  // test lorries, 100 bunches each: bunch weight 15, 11.3, 18.7 (pass) · 11.2, 18.8, 7, 25 (out)
  [['K150', 15], ['K113', 11.3], ['K187', 18.7], ['K112', 11.2], ['K188', 18.8], ['K070', 7], ['K250', 25]].forEach(([tk, w], i) => {
    rows.push(T('tt' + i, tk, 'TT' + i, Math.round(w * 100), tk === 'K070' ? ago(3) + ' 08:00' : undefined)); dns.push(DNr('dd' + i, 'TT' + i, '80' + i, 100)); });
  tabs.FH_TICKET = new Sheet(rows); tabs.FH_DISPATCH = new Sheet(dns);
  tabs.FH_ALERT = new Sheet([H(['chit', 'kind', 'block', 'lot', 'detail', 'staff_note', 'direction', 'direction_by', 'ref', 'due'])]);
}
seed();
const U = (code, role) => ({ user_code: code, role, estates: ['MELU', 'SDK'].slice(0, role === 'Owner' ? 2 : 1), name: code });
const staff = U('STF-MELU-01', 'Staff'), clerk = U('CLK-MELU-01', 'Clerk'), mgr = U('MGR-MELU-01', 'Manager'), owner = U('OWN-01', 'Owner');
const todo = u => { ctx.ROWS_MEMO_ = {}; const o = ctx.todo_(u, { estate: 'MELU' }); ctx.ROWS_MEMO_ = null; return o; };
const ids = (o, pre) => (o.items || []).filter(i => i.id.indexOf(pre) === 0).map(i => i.id.slice(pre.length)).sort();
const live = on => { props.SWITCHES = JSON.stringify({ live: on ? { 'baru:semakan': ['MELU'] } : {} }); };

// ---- switch off: a Staf, Kerani and Pengurus at a live estate without "Semakan harian" see nothing new ----
live(false);
check('switch off: the Kerani sees no D8 line', ids(todo(clerk), 'BS:').length === 0);
check('switch off: no limits sent to the phone', todo(clerk).limits === undefined);
check('switch off: the Owner (who sees new things first) does see D8', ids(todo(owner), 'BS:').length > 0);

live(true);
// ---- D8 · 75–125% of the month's average (15.0 kg → 11.25 to 18.75) ----
const c1 = todo(clerk), out = ids(c1, 'BS:');
check('D8: 11.2, 18.8, 7 and 25 kg are out of range; 15, 11.3 and 18.7 pass', JSON.stringify(out) === JSON.stringify(['K070', 'K112', 'K188', 'K250']), JSON.stringify(out));
const l7 = c1.items.find(i => i.id === 'BS:K070');
check('D8: the Kerani\'s line comes first, red, with the facts and what to check', l7 && l7.p === 1 && l7.step === 'clerk' && l7.go === 'abw' && /7\.0 kg/.test(l7.bm) && /purata bulan 15\.0 kg \(julat 11\.3–18\.8\)/.test(l7.sub) && /semak berat tiket dan nombor DN/.test(l7.sub), JSON.stringify(l7));
check('D8: the Staf does not see it yet (Kerani first)', ids(todo(staff), 'BS:').length === 0);
const m1 = todo(mgr).items.find(i => i.id === 'BS:K070');
check('D8: the Pengurus is told (a line to read, "di tangan Kerani")', m1 && m1.p === 3 && /di tangan Kerani/.test(m1.sub), JSON.stringify(m1));
check('D8: the Owner sees it once it is 2 days old (K070, keyed 3 days ago), not the others', JSON.stringify(ids(todo(owner), 'BS:')) === JSON.stringify(['K070']), JSON.stringify(ids(todo(owner), 'BS:')));
check('the phone gets the D7 limit with the list', todo(clerk).limits && todo(clerk).limits.d7_hours === 24);

// step 1: the Kerani marks K070 right
let r = ctx.semakAbw_(clerk, { estate: 'MELU', ref: 'K070', step: 'clerk', phone: 'P92' });
check('Kerani "tiket betul": one new FH_ALERT row (abwok), the list comes back', r.ok && r.done === 'abwok' && tabs.FH_ALERT.rows.length === 2, JSON.stringify(r).slice(0, 200));
check('… the Kerani no longer has K070', ids(todo(clerk), 'BS:').indexOf('K070') < 0);
const s1 = todo(staff).items.find(i => i.id === 'BS:K070');
check('… the Staf now has it: recount the bunches of DN 805', s1 && s1.step === 'staff' && /Kira semula tandan DN 805/.test(s1.bm) && /Kerani sahkan tiket betul \(Kerani Contoh \d\d\/\d\d \d\d:\d\d\)/.test(s1.sub), JSON.stringify(s1));
check('… the Pengurus\'s line says "di tangan Staf bertugas"', /di tangan Staf bertugas/.test(todo(mgr).items.find(i => i.id === 'BS:K070').sub));
check('a Staf cannot do the Kerani\'s step', ctx.semakAbw_(staff, { estate: 'MELU', ref: 'K112', step: 'clerk' }).error === 'not_allowed');
check('a Staf cannot answer a line that is not his yet', ctx.semakAbw_(staff, { estate: 'MELU', ref: 'K112', step: 'staff', same: true }).error === 'nothing_waiting');
// step 2: the Staf's recount finds the DN right
r = ctx.semakAbw_(staff, { estate: 'MELU', ref: 'K070', step: 'staff', same: true, note: 'kira semula dengan mandor' });
check('Staf "tandan betul": one row (abwcount) and the line is closed for everyone', r.ok && ids(todo(staff), 'BS:').indexOf('K070') < 0 && ids(todo(mgr), 'BS:').indexOf('K070') < 0 && ids(todo(owner), 'BS:').indexOf('K070') < 0);
// another one: the recount differs → the Pengurus, until the DN in E-Book carries it
ctx.semakAbw_(clerk, { estate: 'MELU', ref: 'K250', step: 'clerk' });
check('Staf recount with no number is refused', ctx.semakAbw_(staff, { estate: 'MELU', ref: 'K250', step: 'staff' }).error === 'need_count');
r = ctx.semakAbw_(staff, { estate: 'MELU', ref: 'K250', step: 'staff', count: 167, note: 'mandor tulis salah' });
const mg = todo(mgr).items.find(i => i.id === 'BS:K250');
check('Staf counted 167 (DN says 100): the Pengurus gets a red line to fix the DN', r.ok && mg && mg.p === 1 && /Betulkan DN 806: Staf kira 167 tandan \(DN 100\)/.test(mg.bm) && /Staf Contoh \d\d\/\d\d \d\d:\d\d · "mandor tulis salah"/.test(mg.sub), JSON.stringify(mg));
check('… the Staf\'s own line is gone', ids(todo(staff), 'BS:').indexOf('K250') < 0);
// the DN is corrected (a correction row replaces it): 167 bunches → 15.0 kg, inside the range, so the line goes by itself
tabs.FH_DISPATCH.rows.push(['dd6b', D, 'SPLT', 'MELU', 'CLK-MELU-01', D + ' 11:00', 'P92', 'active', 'dd6', 167, 'L1', 'Mill Contoh', '', '', '01', 'TT6', '806', '']);
check('a DN correction row with the counted bunches closes it (Rule 4: nothing deleted)', ids(todo(mgr), 'BS:').indexOf('K250') < 0 && tabs.FH_DISPATCH.rows.some(x => x[0] === 'dd6'));

// a limit changed in the office list works without a new version
tabs.LIST_LIMITS = new Sheet([H(['key', 'value', 'note']), ['LM1', D, '', 'MELU', 'OWN-01', D + ' 09:00', '', 'active', '', 'd8_low_pct', '70', 'cuba']]);
check('LIST_LIMITS d8_low_pct 70 for MELU: 11.2 kg now passes (10.5 is the floor)', ids(todo(clerk), 'BS:').indexOf('K112') < 0 && ids(todo(clerk), 'BS:').indexOf('K188') >= 0, JSON.stringify(ids(todo(clerk), 'BS:')));
tabs.LIST_LIMITS.rows.push(['LM2', D, '', '', 'OWN-01', D + ' 10:00', '', 'active', '', 'd8_low_pct', '60', 'semua estet']);
check('… an estate\'s own line wins over an "all estates" line', ids(todo(clerk), 'BS:').indexOf('K112') < 0 && ctx.limits_('MELU').d8_low_pct === 70 && ctx.limits_('SSGT').d8_low_pct === 60);
delete tabs.LIST_LIMITS;

// ---- D7 · Telefon senyap ----
props['seen:P91'] = JSON.stringify({ u: 'STF-MELU-01', at: hoursAgo(23), v: '188', w: '0', ws: '' });
check('D7: a phone last seen 23 hours ago raises nothing', ids(todo(mgr), 'TS:').length === 0);
props['seen:P91'] = JSON.stringify({ u: 'STF-MELU-01', at: hoursAgo(24.2), v: '188', w: '3', ws: hoursAgo(25) });
const t1 = todo(mgr).items.find(i => i.id === 'TS:P91');
check('D7: at 24 hours the Pengurus sees it, with "3 rekod menunggu" and the last time', t1 && t1.p === 2 && /Telefon senyap: Staf Contoh \(P91\)/.test(t1.bm) && /3 rekod menunggu · terakhir \d\d\/\d\d \d\d:\d\d/.test(t1.sub), JSON.stringify(t1));
const t2 = todo(staff).items.find(i => i.id === 'TS:P91');
check('D7: the phone\'s user sees his own line, red, with HANTAR', t2 && t2.p === 1 && t2.go === 'send' && /3 rekod menunggu/.test(t2.bm));
check('D7: the Kerani does not see the Staf\'s phone', ids(todo(clerk), 'TS:').length === 0);
check('D7: the Owner sees it (to read)', (todo(owner).items.find(i => i.id === 'TS:P91') || {}).p === 3);
props['seen:P92'] = JSON.stringify({ u: 'CLK-MELU-01', at: hoursAgo(0.2), v: '188', w: '2', ws: hoursAgo(26) });
const t3 = todo(mgr).items.find(i => i.id === 'TS:P92');
check('D7: a phone that calls in but has had entries waiting 26 hours: "Rekod tersangkut di telefon"', t3 && /Rekod tersangkut di telefon: Kerani Contoh/.test(t3.bm) && /2 rekod menunggu/.test(t3.sub), JSON.stringify(t3));
props['seen:P93'] = JSON.stringify({ u: 'MGR-MELU-01', at: hoursAgo(30), v: '188', w: '0', ws: '' });
check('D7: the Pengurus\'s own phone is not on his list; the Owner sees it', ids(todo(mgr), 'TS:').indexOf('P93') < 0 && ids(todo(owner), 'TS:').indexOf('P93') >= 0);
tabs.LIST_LIMITS = new Sheet([H(['key', 'value', 'note']), ['LM3', D, '', '', 'OWN-01', D + ' 09:00', '', 'active', '', 'd7_hours', '48', '']]);
check('D7: d7_hours 48 in the office list: the 24-hour phone raises nothing', todo(mgr).items.find(i => i.id === 'TS:P91') === undefined && todo(clerk).limits.d7_hours === 48);
delete tabs.LIST_LIMITS;

// noteSeen_ keeps since when entries have been waiting
delete props['seen:P95']; Object.keys(mem).forEach(k => delete mem[k]);
tabs.USERS.rows.push(['STF-MELU-02', 'Staf Dua', 'Staff', 'MELU', '', 'active', 'P95', '']);
ctx.noteSeen_({ user_code: 'STF-MELU-02', role: 'Staff' }, { phone: 'P95', version: '188', waiting: 2 });
const ws1 = JSON.parse(props['seen:P95']).ws;
props['seen:P95'] = JSON.stringify(Object.assign(JSON.parse(props['seen:P95']), { ws: hoursAgo(5) }));
Object.keys(mem).forEach(k => delete mem[k]);
ctx.noteSeen_({ user_code: 'STF-MELU-02', role: 'Staff' }, { phone: 'P95', version: '188', waiting: 4 });
check('noteSeen_: still waiting (2 → 4) keeps the first "waiting since"', !!ws1 && JSON.parse(props['seen:P95']).ws === hoursAgo(5), props['seen:P95']);
Object.keys(mem).forEach(k => delete mem[k]);
ctx.noteSeen_({ user_code: 'STF-MELU-02', role: 'Staff' }, { phone: 'P95', version: '188', waiting: 0 });
check('noteSeen_: nothing waiting clears it', JSON.parse(props['seen:P95']).ws === '');
