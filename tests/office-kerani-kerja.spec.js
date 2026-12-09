// E-Book test (1.123) Brief_Kerani_Isi_Kerja_Meliau v1.0 (Yu Chen, 8 Dec 2026), Part A. At an estate with "Kerani isi Kerja"
// on, the Kerani may write the day's work (FH_WORK, FH_JOBDAY, FH_ALERT); elsewhere she may not. Her phone reads the estate's
// chits from the office (chits), with a planned day not confirmed yet held. Office script, made-up data (Rule 8).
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

// E-Book test (1.123) Brief_Kerani_Isi_Kerja_Meliau v1.0, signed by Yu Chen 8 Dec 2026, Part A: "Kerani isi Kerja".
props.SWITCHES = JSON.stringify({ keraniDn: ['MELU'] });
check('switch off: the Kerani may not write the day\'s work (FH_WORK) at Meliau', ctx.canWrite_(clerk('MELU'), 'FH_WORK', row('MELU')) === false);
check('… nor the job lines (FH_JOBDAY)', ctx.canWrite_(clerk('MELU'), 'FH_JOBDAY', row('MELU')) === false);
props.SWITCHES = JSON.stringify({ keraniDn: ['MELU'], keraniKerja: ['MELU'] });
check('the switches carry keraniKerja for the phones', JSON.stringify(ctx.switches_().keraniKerja) === '["MELU"]');
['FH_WORK', 'FH_JOBDAY', 'FH_ALERT'].forEach(t => check('switch on at MELU: the Kerani may write ' + t, ctx.canWrite_(clerk('MELU'), t, row('MELU')) === true));
check('… but not the chit (FH_MUSTER, FH_CHIT)', ctx.canWrite_(clerk('MELU'), 'FH_MUSTER', row('MELU')) === false && ctx.canWrite_(clerk('MELU'), 'FH_CHIT', row('MELU')) === false);
check('… nor close the day (FH_DAYCLOSE)', ctx.canWrite_(clerk('MELU'), 'FH_DAYCLOSE', row('MELU')) === false);
check('a Kerani at Sugut (not switched) still may not write FH_WORK', ctx.canWrite_(clerk('SSGT'), 'FH_WORK', row('SSGT')) === false);

ctx.ROWS_MEMO_ = {};
const j = ctx.chitsRead_('MELU');
ctx.ROWS_MEMO_ = null;
const c = (j.chits || []).find(x => x.chit === 'MC-MELU-X-1');
check('chits: Meliau\'s chit of yesterday comes from the office with its rows', !!c && c.rows.length === 3, JSON.stringify(j).slice(0, 200));
check('… the row keeps its own lots (6-4 6-5) and job', !!c && c.rows.some(r => r.worker_id === 'W-T2' && r.lots === '6-4 6-5' && r.task_code === 'HA'));
check('… who keyed it, by name', !!c && c.keyedName === 'Staf Contoh', c && c.keyedName);
check('… the job lines come as jobdays (not "jobs", which a phone\'s own chit uses for its plan)', !!c && Array.isArray(c.jobdays) && !('jobs' in c));
check('only Meliau\'s chits: Sugut\'s is not in the answer', !(j.chits || []).some(x => x.estate !== 'MELU' || /SSGT/.test(x.chit)));
const h = (j.chits || []).find(x => x.held);
check('A9: a planned day not confirmed yet comes as a held chit', !!h && h.chit === 'PL-MELU-X-1' && h.date === ago(2) && h.fromPlan === 'PL-MELU-X-1', JSON.stringify(h || {}).slice(0, 160));
check('… with its planned rows (H and T)', !!h && h.rows.length === 2 && h.rows.some(r => r.muster === 'T'));
// the staff confirms the planned day: a chit for that day stands now, so the plan is no longer held
tabs.FH_CHIT.rows.push(R('ch3', 'MELU', ago(2), ['MC-MELU-X-2', '', '', '1', '1', '2', 'STF-MELU-01', ago(1) + ' 15:10', 'Dari rancangan PL-MELU-X-1']));
tabs.FH_MUSTER.rows.push(R('m4', 'MELU', ago(2), ['MC-MELU-X-2', '06', '6-6', '', 'W-T1', 'HA', 'H', '', '', '', '']));
ctx.ROWS_MEMO_ = {};
const j2 = ctx.chitsRead_('MELU');
ctx.ROWS_MEMO_ = null;
check('after SAHKAN the held plan is gone and the confirmed chit comes instead', !(j2.chits || []).some(x => x.held) && (j2.chits || []).some(x => x.chit === 'MC-MELU-X-2' && x.fromPlan));
props.SWITCHES = JSON.stringify({ keraniDn: ['MELU'] });
check('Latihan (practice book): the Kerani may write FH_WORK at Meliau before the switch', (() => { ctx.PRACTICE_ = true; try { return ctx.canWrite_(clerk('MELU'), 'FH_WORK', row('MELU')) === true && ctx.canWrite_(clerk('MELU'), 'FH_MUSTER', row('MELU')) === false; } finally { ctx.PRACTICE_ = false; } })());
check('… but not at Sugut or Paitan: they keep the old way, in Latihan too (YC Lee 9 Dec)', (() => { ctx.PRACTICE_ = true; try { return ctx.canWrite_(clerk('SSGT'), 'FH_WORK', row('SSGT')) === false && ctx.canWrite_(clerk('PTAN'), 'FH_WORK', row('PTAN')) === false; } finally { ctx.PRACTICE_ = false; } })());
