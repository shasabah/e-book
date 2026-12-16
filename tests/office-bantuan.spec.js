// E-Book test (1.134) Brief_Kenapa_Tak_Boleh_Kunci v1.1 §3 C and §3A step 3: a typed question (APP_ERROR, where "tanya: …")
// comes back to its sender with its answer (PROBLEM_LOG state "answered", column answer). Office script, made-up data (Rule 8).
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

const D2 = ago(1), A = ['where', 'message', 'stack', 'version', 'agent'];
tabs.APP_ERROR = new Sheet([H(A), R('EA-1', 'MELU', D2, ['tanya: Senarai', 'Kenapa lori semalam tiada?', '', '182', '']), R('EA-2', 'MELU', D2, ['lapor: Kerja', 'Butang hilang', '', '182', '']),
  R('EA-3', 'MELU', D2, ['tanya: Kerja', 'Soalan orang lain', '', '182', ''])]);
tabs.APP_ERROR.rows[3][4] = 'CLK-OTHER';
tabs.APP_ERROR.rows.forEach((r, i) => { if (i && i < 3) r[4] = 'CLK-MELU-01'; });
tabs.PROBLEM_LOG = new Sheet([H(['ref', 'state', 'version', 'answer']), R('PB-1', 'SDK', D2, ['EA-1', 'answered', '', '1. Buka RAMP & LORI. 2. Pilih semalam.']), R('PB-2', 'SDK', D2, ['EA-1', 'seen', '', '']),
  R('PB-3', 'SDK', D2, ['EA-2', 'fixed', '1.134', ''])]);
ctx.ROWS_MEMO_ = {};
const me = { user_code: 'CLK-MELU-01', role: 'Clerk', estates: ['MELU'] };
const r = ctx.myReports_(me, {});
const q = (r.reports || []).find(x => x.id === 'EA-1'), l = (r.reports || []).find(x => x.id === 'EA-2');
check('myReports: the typed question comes back as kind "tanya", where without the "tanya:"', !!q && q.kind === 'tanya' && q.where === 'Senarai', JSON.stringify(q));
check('… with its answer, kept when a later step (seen) was written', !!q && q.answer === '1. Buka RAMP & LORI. 2. Pilih semalam.', JSON.stringify(q));
check('… a report stays a report (kind "lapor", Dibaiki 1.134), as in 1.128', !!l && l.kind === 'lapor' && l.state === 'fixed' && l.fixedIn === '1.134', JSON.stringify(l));
check('… never someone else\'s question', !(r.reports || []).some(x => x.id === 'EA-3'));
const own = { user_code: 'OWN', role: 'Owner', estates: ['MELU'] };
check('answer: a state other than seen, fixed, answered is refused', ctx.adminProblemState_(own, { state: 'deleted', ids: ['EA-1'] }).error === 'bad_state');
check('answer: "answered" with no answer text is refused (need_answer)', ctx.adminProblemState_(own, { state: 'answered', answer: ' ', ids: ['EA-1'] }).error === 'need_answer');
ctx.ROWS_MEMO_ = null;
