// E-Book test (1.125) Brief_Jadual_Kerja_Meliau_Tambahan_2 v1.0, signed by Yu Chen 12 Dec 2026 12:02 pm. Office side: where the
// clerk keys the work, a NEW loose-fruit line for a closed day is taken from the Kerani up to 3 days after the day, and after that
// only from the staff or manager (his keying is the approval); a replacement is never taken; Sugut and Paitan unchanged. Loose
// fruit still not keyed after 3 days is a red line for the staff and on the Owner's list. Office script, made-up data (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), vm = require('vm');
const code = fs.readFileSync(require('path').resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
const pad = n => String(n).padStart(2, '0');
function fmt(d, z, f) { const t = new Date(d.getTime() + 8 * 3600e3); return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => ({ yyyy: t.getUTCFullYear(), MM: pad(t.getUTCMonth() + 1), dd: pad(t.getUTCDate()), HH: pad(t.getUTCHours()), mm: pad(t.getUTCMinutes()), ss: pad(t.getUTCSeconds()) })[k]); }
const ago = n => fmt(new Date(Date.now() - n * 864e5), '', 'yyyy-MM-dd');
const std = ['id','date','company','estate','keyed_by','keyed_at','phone','status','replaces'];
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; return { getValues: () => s.rows.slice(r - 1, r - 1 + nr).map(x => { const y = x.slice(c - 1, c - 1 + nc); while (y.length < nc) y.push(''); return y; }) }; };
const R = (id, est, d, extra) => [id, d, 'SPLT', est, 'STF-1', d + ' 07:00', 'P13', 'active', ''].concat(extra);
const tabs = {};
const H = cols => std.concat(cols);
const MCOL = ['chit','block','lots','mandor','worker_id','task_code','muster','confirmed_by','confirmed_at','note','machine'];
function seed() {
  const D = ago(1), P = ago(2);
  tabs.USERS = new Sheet([['user_code','name','role','estates','pin_hash','active'], ['STF-MELU-01', 'Staf Contoh', 'Staff', 'MELU', '', 'Y'], ['CLK-MELU-01', 'Kerani Contoh', 'Clerk', 'MELU', '', 'Y']]);
  tabs.FH_CHIT = new Sheet([H(['chit','rain_mm','rain_time','working','not_working','grand_total','confirmed_by','confirmed_at','note']),
    R('ch1', 'MELU', D, ['MC-MELU-X-1', '', '', '3', '0', '3', 'STF-MELU-01', D + ' 06:52', '']),
    R('ch2', 'SSGT', D, ['MC-SSGT-X-1', '', '', '1', '0', '1', 'STF-1', D + ' 06:40', ''])]);
  tabs.FH_CHIT.rows[1][4] = 'STF-MELU-01';
  tabs.FH_MUSTER = new Sheet([H(MCOL),
    R('m1', 'MELU', D, ['MC-MELU-X-1', '06', '6-4', '', 'W-T1', 'HA', 'H', '', '', '', '']),
    R('m2', 'MELU', D, ['MC-MELU-X-1', '06', '6-4 6-5', '', 'W-T2', 'HA', 'H', '', '', '', '']),
    R('m3', 'MELU', D, ['MC-MELU-X-1', '01', '1-3 1-4', '', 'W-T3', 'CPS', 'H', '', '', '', '']),
    R('m9', 'SSGT', D, ['MC-SSGT-X-1', '01', '1-1', '', 'W-S9', 'HA', 'H', '', '', '', ''])]);
  tabs.FH_WORK = new Sheet([H(['chit','worker_id','task_code','block','lot','qty','unit','bunches','confirmed_by','confirmed_at','note','bags'])]);
  tabs.FH_JOBDAY = new Sheet([H(['chit','task_code','block','lots','workers','qty','unit','bunches','plan_ha','job_status','reason','flags','confirmed_by','confirmed_at','progress'])]);
  // a planned leave day two days back, not confirmed yet
  tabs.FH_PLAN = new Sheet([H(MCOL),
    R('p1', 'MELU', P, ['PL-MELU-X-1', '06', '6-6', '', 'W-T1', 'HA', 'H', '', '', '', '']),
    R('p2', 'MELU', P, ['PL-MELU-X-1', '06', '6-6', '', 'W-T2', 'HA', 'T', '', '', '', ''])]);
}
const book = { getSheetByName: n => tabs[n] || null, getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur' };
const mem = {}, props = {};
const ctx = { console, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: () => book }, Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
  CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, getProperties: () => props }) },
  LockService: {}, ContentService: {}, Logger: { log() {} } };
vm.createContext(ctx); vm.runInContext(code, ctx); ctx.book_ = () => book;
ctx.getJson_ = (k, d) => (props[k] ? JSON.parse(props[k]) : d);
const clerk = est => ({ user_code: 'CLK-1', role: 'Clerk', estates: [est] });
const row = est => ({ id: 'x', estate: est });
seed();

const D = ago(1), lf = (d, est, extra) => Object.assign({ id: 'n', estate: est || 'MELU', date: d, task_code: 'LF', worker_id: 'W-T4', replaces: '' }, extra || {});
const staff = { user_code: 'STF-1', role: 'Staff', estates: ['MELU', 'SSGT'] }, clk = { user_code: 'CLK-1', role: 'Clerk', estates: ['MELU', 'SSGT'] };
props.SWITCHES = JSON.stringify({ keraniKerja: ['MELU'] });
check('the Kerani: a new loose-fruit line up to 3 days back is taken', ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(3))) === true && ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(1))) === true);
check('… 4 days back: not by her', ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(4))) === false);
check('… the staff, any time (his keying is the approval)', ctx.lfLateOk_(staff, 'FH_WORK', lf(ago(9))) === true);
check('… never a replacement (a correction goes through BETULKAN CHIT)', ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(1), 'MELU', { replaces: 'old-1' })) === false);
check('… only loose fruit: a harvest line is not', ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(1), 'MELU', { task_code: 'HA' })) === false);
check('… only the day\'s work (FH_WORK)', ctx.lfLateOk_(clk, 'FH_JOBDAY', lf(ago(1))) === false);
check('Sugut (not switched): not taken', ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(1), 'SSGT')) === false && ctx.lfLateOk_(staff, 'FH_WORK', lf(ago(1), 'SSGT')) === false);
// a closed day: the lock refuses other lines, takes the late loose fruit
ctx.dayCloseFrom_ = () => '2020-01-01';
const lock = (u, r) => { ctx.CLOSED_MEMO_ = { MELU: { [r.date]: { closed: true } }, SSGT: { [r.date]: { closed: true } } }; return ctx.dayLocked_(u, 'FH_WORK', r); };
check('closed day: a harvest line from the Kerani is refused (day_closed), as before', lock(clk, lf(D, 'MELU', { task_code: 'HA' })) === true);
check('… her loose fruit within 3 days is taken; the day stays closed', lock(clk, lf(D)) === false);
check('… her loose fruit after 3 days is refused; the staff\'s is taken', lock(clk, lf(ago(5))) === true && lock(staff, lf(ago(5))) === false);
check('… Sugut: loose fruit for a closed day is refused, as before', lock(clk, lf(D, 'SSGT')) === true);
props.SWITCHES = JSON.stringify({});
check('Latihan (practice book): the same rule at Meliau before the switch', (() => { ctx.PRACTICE_ = true; try { return ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(2))) === true && ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(2), 'SSGT')) === false; } finally { ctx.PRACTICE_ = false; } })());
check('… and out of Latihan, switch off: nowhere', ctx.lfLateOk_(clk, 'FH_WORK', lf(ago(2))) === false);

// overdue: a day 5 back, two on the chit for loose fruit, one keyed
props.SWITCHES = JSON.stringify({ keraniKerja: ['MELU'] });
const O = ago(5);
tabs.FH_CHIT.rows.push(R('ch5', 'MELU', O, ['MC-MELU-X-5', '', '', '3', '0', '3', 'STF-MELU-01', O + ' 06:50', '']));
tabs.FH_MUSTER.rows.push(R('m51', 'MELU', O, ['MC-MELU-X-5', '01', '1-1', '', 'W-T4', 'LF', 'H', '', '', '', '']), R('m52', 'MELU', O, ['MC-MELU-X-5', '01', '1-1', '', 'W-T5', 'LF', 'H', '', '', '', '']),
  R('m53', 'MELU', O, ['MC-MELU-X-5', '06', '6-4', '', 'W-T1', 'HA', 'H', '', '', '', '']));
tabs.FH_WORK.rows.push(R('w51', 'MELU', O, ['MC-MELU-X-5', 'W-T1', 'HA', '06', '6-4', '', 'bunch', '120', 'CLK-MELU-01', '', '', '']), R('w52', 'MELU', O, ['MC-MELU-X-5', 'W-T4', 'LF', '01', '1-1', '305', 'kg', '', 'CLK-MELU-01', '', '', '12']));
ctx.ROWS_MEMO_ = {};
const ov = ctx.lfOverdue_('MELU');
check('overdue: the day 5 back with one loose-fruit worker not keyed', ov.length === 1 && ov[0].date === O && ov[0].n === 1, JSON.stringify(ov));
check('… yesterday\'s day (within 3 days) is not overdue', !ov.some(x => x.date === D));
ctx.ROWS_MEMO_ = null;
check('LATE_FIX tells the staff where to key it', /ISI BUAH GUGUR/.test(ctx.LATE_FIX.LF));
