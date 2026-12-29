// E-Book test: Papan pemuka Part B, the office part (Brief_Papan_Pemuka v1.0, signed by YC Lee 24 Dec 2026 7:01 pm).
// INGATKAN: the Owner, HQ or the Pengurus reminds the person of a late line; one new row, once a day for each line; the
// person is told in one line until the work is done. The follow-up list goes to the Pengurus, and to the staff in charge at
// Pengurus level (Meliau), for their own estates only. Nothing else in the sheet changes. Made-up people only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), vm = require('vm');
const code = fs.readFileSync(require('path').resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
const pad = n => String(n).padStart(2, '0');
let NOW = null;   // a fixed clock, so the 6:30, 10:00 and 5:00 limits can be tested at any hour
function fmt(d, z, f) { const t = new Date(d.getTime() + 8 * 3600e3); return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => ({ yyyy: t.getUTCFullYear(), MM: pad(t.getUTCMonth() + 1), dd: pad(t.getUTCDate()), HH: pad(t.getUTCHours()), mm: pad(t.getUTCMinutes()), ss: pad(t.getUTCSeconds()) })[k]); }
const std = ['id','date','company','estate','keyed_by','keyed_at','phone','status','replaces'];
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; return { getDisplayValues: () => [], getValues: () => s.rows.slice(r - 1, r - 1 + nr).map(x => { const y = x.slice(c - 1, c - 1 + nc); while (y.length < nc) y.push(''); return y; }) }; };
Sheet.prototype.appendRow = function (v) { this.rows.push(v.map(x => typeof x === 'string' && x[0] === "'" ? x.slice(1) : x)); };
const R = (id, d, extra) => [id, d, 'SPLT', 'SSGT', 'STF-1', d + ' 07:00', 'P13', 'active', ''].concat(extra);

// The clock: Thursday 12 Nov 2026. Days are named from it.
const DAY = n => { const t = new Date(Date.UTC(2026, 10, 12 - n)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); };
const at = (day, hhmm) => new Date(day + 'T' + hhmm + ':00+08:00');
function build() {
  const tabs = {
    // lot 1-2 harvested 3 days ago, still in the field (80 bunches); lot 1-1 collected
    FH_WORK: new Sheet([std.concat(['chit','worker_id','task_code','block','lot','qty','unit','bunches']),
      R('w1', DAY(6), ['c', 'H1', 'HA', '01', '1-1', '', 'bunch', '100']), R('w2', DAY(3), ['c', 'H2', 'HA', '01', '1-2', '', 'bunch', '80'])]),
    FH_COLLECT: new Sheet([std.concat(['block','lot','bunches','cleared','tractor','loader','note']), R('c1', DAY(5), ['01', '1-1', '100', 'Y', '', '', ''])]),
    // T1 has its ticket; T2 went 3 days ago and has none
    FH_DISPATCH: new Sheet([std.concat(['bunches','lorry','mill','ramp_cleared','note','block','trip','dn_no','driver']),
      R('d1', DAY(5), ['100', 'L', 'BOU', 'Y', '', '01', 'T1', '8001', 'D']), R('d2', DAY(3), ['10', 'L', 'BOU', 'Y', '', '01', 'T2', '8002', 'D'])]),
    FH_TICKET: new Sheet([std.concat(['ticket_no','trip','mill','do_no','nett_mt','bunches','abw_kg']), R('t1', DAY(5), ['900', 'T1', 'BOU', '8001', '2.00', '100', '20'])]),
    FH_ALERT: new Sheet([std.concat(['chit','kind','block','lot','detail','staff_note','direction','direction_by','received_at','ref'])]),
    // a chit yesterday (not closed) and none today
    FH_CHIT: new Sheet([std.concat(['chit','rev','confirmed_at','note']), R('ch1', DAY(1), ['MC-1', '1', '06:10', ''])]),
    FH_DAYCLOSE: new Sheet([std.concat(['chit','kind','closed_by','closed_at','checks','rain_when','rain_reason','rain_lost','rain_jobs'])]),
    USERS: new Sheet([['user_code','name','role','estates','key_hash','status','added_at','phones','position'],
      ['STF-SSGT-01', 'Staf Contoh', 'Staff', 'SSGT', 'x', 'active', '', 'P13', ''], ['CLK-SSGT-01', 'Kerani Contoh', 'Clerk', 'SSGT,PTAN', 'x', 'active', '', 'P14', ''],
      ['MGR-SSGT-01', 'Pengurus Contoh', 'Manager', 'SSGT,PTAN', 'x', 'active', '', 'P15', ''], ['L-STF-01', 'Latihan Staf', 'Staff', 'SSGT', 'x', 'active', '', '', ''],
      ['OWN-01', 'Nama Panjang Pemilik', 'Owner', 'SSGT,PTAN', 'x', 'active', '', '', ''], ['HQ-01', 'Ibu Pejabat Contoh', 'HQ', 'SSGT,PTAN', 'x', 'active', '', '', ''], ['STF-OLD-01', 'Staf Lama', 'Staff', 'SSGT', 'x', 'off', '', '', '']])
  };
  const book = { getSheetByName: n => tabs[n] || null, getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur' };
  const mem = {}, props = { SWITCHES: JSON.stringify({ testModeOff: true, live: { 'field-harvest': ['SSGT', 'MELU'] } }), DAYCLOSE_FROM: '2026-11-01' };
  const RealDate = Date;
  function FakeDate(...a) { return a.length ? new RealDate(...a) : new RealDate(NOW.getTime()); }
  FakeDate.now = () => NOW.getTime(); FakeDate.UTC = RealDate.UTC; FakeDate.parse = RealDate.parse; FakeDate.prototype = RealDate.prototype;
  const ctx = { console, Date: FakeDate, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: () => book }, Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
    CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, getProperties: () => props }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) }, ContentService: {}, Logger: { log() {} } };
  vm.createContext(ctx); vm.runInContext(code, ctx); ctx.book_ = () => book; ctx.usersBook_ = () => book; ctx.roomTab_ = (ss, n) => tabs[n];
  return { ctx, tabs };
}
function late(env, role, estates) { env.ctx.ROWS_MEMO_ = {}; try { return env.ctx.late_({ user_code: role + '-1', role, estates: estates || ['SSGT', 'PTAN'] }, {}); } finally { env.ctx.ROWS_MEMO_ = null; } }
const kinds_ = e => e.items.map(i => i.kind).sort().join(' ');
const one = (e, k) => e.items.filter(i => i.kind === k)[0];


const call = (env, f, u, req) => { env.ctx.ROWS_MEMO_ = null; return env.ctx[f](u, req); };
const U = (code, role, estates) => ({ user_code: code, role, estates: estates || ['SSGT'] });
const OWN = U('OWN-01', 'Owner', ['SSGT', 'PTAN']), HQ = U('HQ-01', 'HQ', ['SSGT', 'PTAN']), MGR = U('MGR-SSGT-01', 'Manager', ['SSGT', 'PTAN']), STF = U('STF-SSGT-01', 'Staff'), CLK = U('CLK-SSGT-01', 'Clerk');
const alerts = env => { const s = env.tabs.FH_ALERT.rows, h = s[0]; return s.slice(1).map(v => { const o = {}; h.forEach((c, i) => o[c] = String(v[i] == null ? '' : v[i])); return o; }); };
const others = env => JSON.stringify(Object.keys(env.tabs).filter(n => n !== 'FH_ALERT').map(n => env.tabs[n].rows));

NOW = at(DAY(0), '10:32'); let env = build(); const before = others(env), todo0 = JSON.stringify(call(env, 'todo_', STF, { estate: 'SSGT' }).items);
let e = late(env, 'Owner').estates[0]; const fo = one(e, 'FO').id, dn = one(e, 'DN').id, ch = one(e, 'CH').id;
check('no reminder yet: nothing is told to the staff or the clerk', !call(env, 'todo_', STF, { estate: 'SSGT' }).rem && !call(env, 'todo_', CLK, { estate: 'SSGT' }).rem);

// ---------- one tap, one row ----------
let j = call(env, 'remind_', OWN, { estate: 'SSGT', ref: fo, phone: 'P01' }), a = alerts(env);
check('the Owner reminds the staff of a late line: one new row', j.ok && a.length === 1 && j.rm.at === '10:32', JSON.stringify(j));
check('  the row says who, whom, which line and when', a[0].kind === 'remind' && a[0].keyed_by === 'OWN-01' && a[0].staff_note === 'Staf Contoh' && a[0].ref === fo && a[0].keyed_at === DAY(0) + ' 10:32' && a[0].estate === 'SSGT' && a[0].status === 'active' && /tandan/.test(a[0].detail), JSON.stringify(a[0]));
check('the same line again the same day, by anyone: refused, no second row', [OWN, HQ, MGR].every(u => call(env, 'remind_', u, { estate: 'SSGT', ref: fo }).error === 'already') && alerts(env).length === 1);
check('no other tab is touched', others(env) === before);
let r = call(env, 'todo_', STF, { estate: 'SSGT' });
check('the staff is told once, by YC Lee, with the line', r.rem && r.rem.n === 1 && r.rem.by === 'YC Lee' && r.rem.at === '10:32' && /tandan/.test(r.rem.lines[0]), JSON.stringify(r.rem));
check('his Perlu tindakan lines are the same as before', JSON.stringify(r.items) === todo0);
check('the clerk is not told of the staff\'s line', !call(env, 'todo_', CLK, { estate: 'SSGT' }).rem);
check('the list shows the reminder on that line only', (() => { const x = late(env, 'HQ').estates[0].items; return x.filter(i => i.rm).map(i => i.id).join() === fo && x.filter(i => i.rm)[0].rm.by === 'YC Lee'; })());
NOW = at(DAY(0), '11:05'); j = call(env, 'remind_', MGR, { estate: 'SSGT', ref: dn });
check('the Pengurus reminds the clerk; the clerk is told, by name', j.ok && (x => x && x.n === 1 && x.by === 'Pengurus Contoh')(call(env, 'todo_', CLK, { estate: 'SSGT' }).rem), JSON.stringify(j));
j = call(env, 'remind_', HQ, { estate: 'SSGT', ref: ch }); r = call(env, 'todo_', STF, { estate: 'SSGT' }).rem;
check('HQ reminds of the chit: the staff has two, the newest name first, still one line', j.ok && r.n === 2 && r.by === 'Ibu Pejabat Contoh', JSON.stringify(r));

// ---------- the work is done, the next day ----------
env.tabs.FH_CHIT.rows.push(R('ch2', DAY(0), ['MC-2', '1', '11:10', '']));
check('the chit is made: that reminder goes by itself', call(env, 'todo_', STF, { estate: 'SSGT' }).rem.n === 1);
env.tabs.FH_COLLECT.rows.push(R('c2', DAY(0), ['01', '1-2', '80', 'Y', '', '', '']));
check('the fruit is out: nothing is told any more, the rows stay in the record', !call(env, 'todo_', STF, { estate: 'SSGT' }).rem && alerts(env).filter(x => x.kind === 'remind').length === 3);
check('a finished line cannot be reminded', call(env, 'remind_', OWN, { estate: 'SSGT', ref: fo }).error === 'nothing_waiting');
NOW = at(DAY(-1), '09:00');
check('the next day the old reminder is not shown, and the line may be reminded once more', !call(env, 'todo_', CLK, { estate: 'SSGT' }).rem && call(env, 'remind_', HQ, { estate: 'SSGT', ref: dn }).ok && call(env, 'remind_', HQ, { estate: 'SSGT', ref: dn }).error === 'already');

// ---------- who may ----------
NOW = at(DAY(0), '10:32'); env = build();
check('the staff and the clerk may not remind', [STF, CLK].every(u => call(env, 'remind_', u, { estate: 'SSGT', ref: dn }).error === 'not_allowed'));
check('nobody reminds at an estate that is not his', call(env, 'remind_', U('X', 'Manager', ['PTAN']), { estate: 'SSGT', ref: dn }).error === 'not_your_estate' && !alerts(env).length);
check('a line that does not exist is refused', call(env, 'remind_', OWN, { estate: 'SSGT', ref: 'FO:tiada' }).error === 'nothing_waiting' && !alerts(env).length);
check('the staff at Pengurus level (Meliau) gets the list for Meliau only, never another estate', (() => { const x = late(env, 'Staff', ['MELU', 'SSGT']); return x.ok && x.estates.map(y => y.estate).join() === 'MELU'; })());
check('  he may remind there, but not of his own lines', (() => { const u = U('STF-M', 'Staff', ['MELU']), x = late(env, 'Staff', ['MELU']).estates[0].items.filter(i => i.role === 'Staff')[0]; return x && call(env, 'remind_', u, { estate: 'MELU', ref: x.id }).error === 'own_line' && !alerts(env).length; })());
check('the staff of another estate still gets nothing', late(env, 'Staff', ['SSGT']).error === 'not_allowed');
check('reminders are not counted as alerts on the Owner\'s page', /r\.kind !== 'mhelpdone' && r\.kind !== 'remind'/.test(code));
check('INGATKAN is a write, never answered from memory', !env.ctx.READS_.remind);
