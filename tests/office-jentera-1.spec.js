// E-Book test (1.113) Jentera peringkat 1, the office side. Handoff_Jentera_Peringkat_1, YC Lee 30 Nov 2026 3:57 pm.
// The Owner's switch "Jentera" per estate; the machine list the phone picks from ("Melayani" decides who sees a machine);
// each machine's last day (ROSAK hari N), last hour meter, dead meter run, lorry trips from the delivery notes; the
// Perlu tindakan lines: ROSAK to Liew (HQ) and the Pengurus the same morning, past 2 days a direction, at 4 days the
// Owner; TIADA PEMANDU on day 3 to the Pengurus; Meter rosak on day 7 to Liew; stand by no line. Made-up people (Rule 8).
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
const R = (id, est, d, extra, at) => [id, d, 'SPLT', est, 'STF-1', at || d + ' 07:00', 'P13', 'active', ''].concat(extra);
const tabs = {};
const MCOLS = ['chit','reg_no','kind','state','worker_id','work','task_code','block','loader','why','driver_do','note'];
const WCOLS = ['chit','worker_id','task_code','block','lot','qty','unit','bunches','confirmed_by','confirmed_at','note','bags','machine','meter_start','meter_end','hours','work','trips','meter_dead','meter_old_end','meter_new_start','broke'];
const md = (id, d, reg, kind, state, extra) => R(id, 'SSGT', d, MCOLS.map(c => c === 'chit' ? 'C' + d : c === 'reg_no' ? reg : c === 'kind' ? kind : c === 'state' ? state : (extra || {})[c] || ''));
const wk = (id, d, reg, extra) => R(id, 'SSGT', d, WCOLS.map(c => c === 'machine' ? reg : (extra || {})[c] || ''));
function seed() {
  tabs.LIST_MACHINES = new Sheet([std.concat(['reg_no','kind','model','year','home_estate','owner_co','on_chit','note','serves']),
    R('M1', 'SSGT', '2026-05-28', ['SMQ6237', 'traktor', 'Kinta SB100', '', 'SSGT', 'SPLT', 'Y', '', '']),
    R('M2', 'SSGT', '2026-05-28', ['SD3894R', 'backhoe', 'JCB Backhoe 3DX', '', 'SSGT', 'SPLT', 'Y', '', '']),
    R('M3', 'SSGT', '2026-05-28', ['SAA9052R', 'excavator', 'Hitachi EX120', '', 'SSGT', 'SPLT', 'Y', '', '']),
    R('M4', 'SSGT', '2026-05-28', ['SS6293V', 'pacuan', 'Hilux', '', 'SSGT', 'SPLT', 'N', '', '']),
    R('M5', 'PTAN', '2026-05-28', ['SJQ6259', 'lori', 'Howo Sinotruck TX371', '', 'PTAN', 'SPLT', 'Y', '', 'PTAN SSGT']),
    R('M6', 'PTAN', '2026-05-28', ['SAB2582K', 'excavator', 'Hitachi UH045-7', '', 'PTAN', 'SPLT', 'Y', '', '']),
    R('M7', 'TKRS', '2026-05-28', ['SAB946D', 'traktor', 'New Holland TS6000', '', 'TKRS', 'PJSB', 'Y', '', '']),
    R('M8', 'MELU', '2026-05-28', ['SS6586X', 'lori', 'Hino 500 8 TON', '', 'MELU', 'SPLT', 'Y', '', 'MELU'])]);
  tabs.FH_MACHDAY = new Sheet([std.concat(MCOLS),
    // excavator: broken three chits in a row (worked before that)
    md('a1', ago(4), 'SAA9052R', 'excavator', 'W', { worker_id: 'W-2', work: 'road' }),
    md('a2', ago(3), 'SAA9052R', 'excavator', 'B', { why: 'Hidraulik' }), md('a3', ago(2), 'SAA9052R', 'excavator', 'B', { why: 'Hidraulik' }), md('a4', ago(0), 'SAA9052R', 'excavator', 'B', { why: 'Hidraulik' }),
    // backhoe: no driver three chits; tractor: stand by
    md('b1', ago(2), 'SD3894R', 'backhoe', 'N', { work: 'road', block: '02' }), md('b2', ago(1), 'SD3894R', 'backhoe', 'N', { work: 'road', block: '02' }), md('b3', ago(0), 'SD3894R', 'backhoe', 'N', { work: 'road', block: '02' }),
    md('c1', ago(0), 'SMQ6237', 'tractor', 'S', {}),
    // the lorry: W yesterday, then a corrected chit of the same day (the newest keyed wins)
    md('d1', ago(1), 'SJQ6259', 'lorry', 'W', { worker_id: 'W-7', work: 'mill' })]);
  tabs.FH_MACHDAY.rows.push(R('d2', 'SSGT', ago(1), MCOLS.map(c => ({ chit: 'C', reg_no: 'SJQ6259', kind: 'lorry', state: 'W', worker_id: 'W-8', work: 'mill' })[c] || ''), ago(1) + ' 09:00'));
  tabs.FH_WORK = new Sheet([std.concat(WCOLS),
    wk('w1', ago(9), 'SD3894R', { meter_start: '7800', meter_end: '7830', hours: '6' }),
    wk('w2', ago(8), 'SD3894R', { meter_dead: 'Y', hours: '5' }), wk('w3', ago(7), 'SD3894R', { meter_dead: 'Y' }), wk('w4', ago(6), 'SD3894R', { meter_dead: 'Y' }),
    wk('w5', ago(5), 'SD3894R', { meter_dead: 'Y' }), wk('w6', ago(4), 'SD3894R', { meter_dead: 'Y' }), wk('w7', ago(3), 'SD3894R', { meter_dead: 'Y' }), wk('w8', ago(2), 'SD3894R', { meter_dead: 'Y' }),
    wk('w9', ago(0), 'SMQ6237', { broke: 'Tayar', work: 'fert', hours: '2' })]);
  tabs.FH_DISPATCH = new Sheet([std.concat(['bunches','lorry','mill','ramp_cleared','note','block','trip','dn_no','driver']),
    R('x1', 'SSGT', ago(0), ['200', 'SJQ6259', 'M', '', '', '01', 'LR-1', '1', '']), R('x2', 'SSGT', ago(0), ['100', 'SJQ6259', 'M', '', '', '02', 'LR-1', '1', '']),
    R('x3', 'SSGT', ago(0), ['300', 'sjq 6259', 'M', '', '', '01', 'LR-2', '2', '']), R('x4', 'SSGT', ago(1), ['300', 'SJQ6259', 'M', '', '', '01', 'LR-0', '0', ''])]);
}
const book = { getSheetByName: n => tabs[n] || null, getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur' };
const mem = {}, props = {};
const ctx = { console, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: () => book }, Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
  CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, getProperties: () => props }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) }, ContentService: {}, Logger: { log() {} } };
vm.createContext(ctx); vm.runInContext(code, ctx); ctx.book_ = () => book;
ctx.getJson_ = (k, d) => (props[k] ? JSON.parse(props[k]) : d); ctx.setJson_ = (k, v) => { props[k] = JSON.stringify(v); };
ctx.readUsers_ = () => ({ list: [] }); ctx.logUser_ = () => {};
const run = f => { ctx.ROWS_MEMO_ = {}; try { return f(); } finally { ctx.ROWS_MEMO_ = null; } };

// the switch
props.SWITCHES = JSON.stringify({});
let sw = ctx.adminSwitch_({ user_code: 'OWN-ALL-01', role: 'Owner', estates: ['MELU', 'SSGT'] }, { which: 'jentera', on: true, estate: 'MELU' });
check('Owner turns Jentera on for MELU in Suis; the switches carry it to the phones', sw && JSON.stringify(sw.jentera) === '["MELU"]' && JSON.stringify(ctx.switches_().jentera) === '["MELU"]', JSON.stringify(sw).slice(0, 160));
sw = ctx.adminSwitch_({ user_code: 'OWN-ALL-01', role: 'Owner', estates: ['MELU'] }, { which: 'jentera', on: false, estate: 'MELU' });
check('… and off again', sw && JSON.stringify(sw.jentera) === '[]');
check('a bad estate is refused', ctx.adminSwitch_({ user_code: 'OWN-ALL-01', role: 'Owner', estates: ['MELU'] }, { which: 'jentera', on: true, estate: 'XX' }).error === 'bad_estates');

// writing the machine day
const staff = { user_code: 'STF-1', role: 'Staff', estates: ['SSGT'] };
check('the staff may write the machine day (FH_MACHDAY); a Kerani and a Manager may not', ctx.canWrite_(staff, 'FH_MACHDAY', { estate: 'SSGT' }) && !ctx.canWrite_({ role: 'Clerk' }, 'FH_MACHDAY', { estate: 'SSGT' }) && !ctx.canWrite_({ role: 'Manager' }, 'FH_MACHDAY', { estate: 'SSGT' }));
check('a closed day locks it like the chit (DAY_LOCK_TABS)', ctx.DAY_LOCK_TABS.indexOf('FH_MACHDAY') >= 0);
check('the new columns: FH_MUSTER machine, FH_WORK work / trips / meter_dead / meter_old_end / meter_new_start / broke, FH_JOBDAY machine',
  ctx.ROOM_TABS.FH_MUSTER.indexOf('machine') >= 0 && ['work', 'trips', 'meter_dead', 'meter_old_end', 'meter_new_start', 'broke'].every(c => ctx.ROOM_TABS.FH_WORK.indexOf(c) >= 0) && ctx.ROOM_TABS.FH_JOBDAY.indexOf('machine') >= 0);

// the list the phone picks from
seed();
let f = run(() => ctx.fleet_('SSGT', new Date()));
const regs = x => (x || []).map(u => u.reg).join(' ');
check('Sugut sees its own machines and Paitan\'s lorry (serves PTAN SSGT); not the pickup (on_chit N), not Paitan\'s excavator', regs(f) === 'SJQ6259 SMQ6237 SD3894R SAA9052R', regs(f));
check('… kinds for the phone: lorry, tractor, backhoe, excavator', f.map(u => u.kind).join(' ') === 'lorry tractor backhoe excavator');
const P = run(() => ctx.fleet_('PTAN', new Date()));
check('Paitan sees its lorry, its excavator and the Tangkarason tractor', regs(P) === 'SJQ6259 SAB946D SAB2582K', regs(P));
check('Meliau sees its own lorry only', regs(run(() => ctx.fleet_('MELU', new Date()))) === 'SS6586X');
const u = r => f.find(x => x.reg === r);
check('excavator: ROSAK, 3 chits in a row (hari 3), since 3 days ago, Hidraulik', u('SAA9052R').last.st === 'B' && u('SAA9052R').last.days === 3 && u('SAA9052R').last.since === ago(3) && u('SAA9052R').last.why === 'Hidraulik', JSON.stringify(u('SAA9052R').last));
check('lorry: a corrected chit of the same day — the newest keyed wins (driver W-8)', u('SJQ6259').last.drv === 'W-8', JSON.stringify(u('SJQ6259').last));
check('backhoe: last real meter 7830; dead meter for 7 days since ' + ago(8), u('SD3894R').meter === 7830 && u('SD3894R').dead && u('SD3894R').dead.days === 7 && u('SD3894R').dead.since === ago(8), JSON.stringify([u('SD3894R').meter, u('SD3894R').dead]));
check('tractor: broke today in Kerja (Tayar)', u('SMQ6237').broke && u('SMQ6237').broke.why === 'Tayar' && u('SMQ6237').broke.date === ago(0));
check('lorry trips counted from the delivery notes: today 2 (two trip codes, a typed "sjq 6259" too), yesterday 1', u('SJQ6259').trips[ago(0)] === 2 && u('SJQ6259').trips[ago(1)] === 1, JSON.stringify(u('SJQ6259').trips));
ctx.dmsRain_ = () => null; ctx.gradingAlerts_ = () => []; ctx.tonnageMtd_ = () => null; ctx.machines_ = () => null;
tabs.FH_COLLECT = new Sheet([std.concat(['block','lot','bunches','cleared','tractor','loader','note'])]);
const bl = run(() => ctx.backlog('SSGT'));
check('the ramp check carries the machine list to the phone (fleet)', bl && regs(bl.fleet) === 'SJQ6259 SMQ6237 SD3894R SAA9052R');

// Perlu tindakan
const items = (role) => { const out = []; run(() => ctx.machTodo_('SSGT', role, o => out.push(o), ago(0))); return out; };
const txt = xs => xs.map(i => i.bm + ' | ' + i.sub).join(' || ');
const mg = items('Manager'), hq = items('HQ'), ow = items('Owner'), st = items('Staff');
check('Pengurus: the excavator past 2 days — "Beri arahan: Excavator SAA9052R ROSAK · hari 3", top priority', mg.some(i => /^Beri arahan: Excavator SAA9052R ROSAK · hari 3/.test(i.bm) && i.p === 1), txt(mg));
check('Pengurus: the backhoe with no driver on day 3 — "Backhoe SD3894R tiada pemandu · hari 3"', mg.some(i => /Backhoe SD3894R tiada pemandu · hari 3/.test(i.bm)), txt(mg));
check('Pengurus and Liew: the tractor that broke today in Kerja', mg.some(i => /Traktor SMQ6237 ROSAK hari ini/.test(i.bm) && /Tayar/.test(i.sub)) && hq.some(i => /Traktor SMQ6237 ROSAK hari ini · SSGT/.test(i.bm) && /untuk Liew/.test(i.sub)), txt(hq));
check('Liew (HQ): the excavator, for him', hq.some(i => /Excavator SAA9052R ROSAK · SSGT · hari 3/.test(i.bm) && /untuk Liew/.test(i.sub)), txt(hq));
check('Liew (HQ): the backhoe\'s meter dead 7 days', hq.some(i => /^Meter rosak 7 hari · Backhoe SD3894R/.test(i.bm)), txt(hq));
check('Owner: nothing yet at hari 3 (he gets it at 4)', !ow.length, txt(ow));
check('stand by is no problem: no line for SMQ6237 as stand by; nothing for the Staff', !mg.concat(hq).some(i => /SIMPANAN|stand by/i.test(i.bm)) && !st.length);
tabs.FH_MACHDAY.rows.splice(1, 1, md('a1', ago(5), 'SAA9052R', 'excavator', 'B', { why: 'Hidraulik' }));
f = run(() => ctx.fleet_('SSGT', new Date()));
const ow2 = items('Owner');
check('a fourth chit broken: the Owner gets "Tersangkut: Excavator SAA9052R rosak 4 hari"', ow2.some(i => /^Tersangkut: Excavator SAA9052R rosak 4 hari/.test(i.bm) && i.p === 1), txt(ow2));
// a machine last keyed long ago gives no line
tabs.FH_MACHDAY.rows = [tabs.FH_MACHDAY.rows[0]].concat([md('z1', ago(9), 'SAA9052R', 'excavator', 'B', { why: 'Enjin' }), md('z2', ago(8), 'SAA9052R', 'excavator', 'B', { why: 'Enjin' })]);
check('an estate that stopped keying: an old ROSAK gives no line', !items('Manager').some(i => /SAA9052R/.test(i.bm)));
