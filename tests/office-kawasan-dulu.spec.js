// E-Book test: Kawasan dulu di Ramp, the office part (Brief_Kawasan_Dulu_Di_Ramp v1.0, signed by YC Lee 25 Dec 2026).
// One lorry, one area, one DN, one ticket at the Paitan group; a mixed DN is refused whole; a ticket before its DN counts under
// the area the clerk picked; a DN of another area joins nothing and is said until one is corrected by a new row; each area's
// ramp is its own. Switch off = as before. Made-up names and numbers only (Rule 8).
const ROOT = require('path').resolve(__dirname, '..');
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'); const vm = require('vm');
const code = fs.readFileSync(require('path').resolve(ROOT, 'server', 'core.gs'), 'utf8');
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; return { getValues: () => s.rows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc)), getDisplayValues: () => s.rows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc).map(String)), getDisplayValue: () => String(s.rows[r - 1][c - 1]), setValue: v => { s.rows[r - 1][c - 1] = v; }, setValues: vals => { vals.forEach((v, i) => { s.rows[r - 1 + i] = v.map(unq); }); }, createTextFinder: txt => ({ matchEntireCell: () => ({ findNext: () => { const i = s.rows.findIndex((x, k) => k >= r - 1 && String(x[c - 1]) === String(txt)); return i < 0 ? null : { getRow: () => i + 1 }; } }) }) }; };
const unq = v => typeof v === 'string' && v.charAt(0) === "'" ? v.slice(1) : v;   // a sheet swallows the text marker
Sheet.prototype.appendRow = function (v) { this.rows.push(v.map(unq)); };
const std = ['id','date','company','estate','keyed_by','keyed_at','phone','status','replaces'];
const T = new Date(); const D = n => { const d = new Date(T); d.setDate(d.getDate() - n); return d.toISOString().slice(0,10); };
const tkCols = ['ticket_no','trip','mill','do_no','lorry','driver','time','first_kg','second_kg','deduct_kg','nett_kg','nett_mt','bunches','lorry_bunches','mill_bunches','abw_kg','rej_ur','rej_emp','rej_rott','rej_mt','note','received_at'];
const tabs = {
  FH_TICKET: new Sheet([std.concat(tkCols)]),
  FH_TICKET_BLOCK: new Sheet([std.concat(['ticket_no','block','bunches','mt','received_at'])]),
  FH_TICKET_HARV: new Sheet([std.concat(['ticket_no','work_id','date_cut','block','lot','worker_id','bunches','abw_kg','mt','received_at','source'])]),
  FH_DISPATCH: new Sheet([std.concat(['bunches','lorry','mill','ramp_cleared','note','received_at','block','trip','dn_no','driver'])]),
  FH_DISPATCH_LOT: new Sheet([std.concat(['trip','dn_no','block','lot','work_id','date_cut','worker_id','bunches','received_at'])]),
  FH_GRADING: new Sheet([std.concat(['ticket_no','received_at'])]),
  FH_CHIT: new Sheet([std.concat(['chit','rain_mm','rain_time','working','not_working','grand_total','confirmed_by','confirmed_at','note','received_at'])]),
  FH_DAYCLOSE: new Sheet([std.concat(['chit','kind','closed_by','closed_at','checks','rain_when','rain_reason','rain_lost','rain_jobs','workers','present','bunches','jobs_done','jobs_planned','lorries','note','received_at'])]),
  FH_ALERT: new Sheet([std.concat(['chit','kind','block','lot','detail','staff_note','direction','direction_by','ref','received_at'])]),
  FH_WORK: new Sheet([std.concat(['chit','worker_id','task_code','block','lot','qty','unit','bunches','confirmed_by','confirmed_at','note','received_at'])]),
  FH_MUSTER: new Sheet([std.concat(['chit','block','lots','mandor','worker_id','task_code','muster','confirmed_by','confirmed_at','note','received_at'])]),
  FH_JOBDAY: new Sheet([std.concat(['chit','task_code','block','lots','workers','qty','unit','bunches','plan_ha','job_status','reason','flags','confirmed_by','confirmed_at','progress','bags','target','received_at'])]),
  FH_COLLECT: new Sheet([std.concat(['block','lot','bunches','cleared','tractor','loader','note','received_at'])]),
  FH_PLAN: new Sheet([std.concat(['chit','block','lots','mandor','worker_id','task_code','muster','confirmed_by','confirmed_at','note','received_at'])]),
  LIST_PEOPLE: new Sheet([std.concat(['worker_id','name','job','gang','sex','mandor','active','received_at'])]),
  WORKER_LOG: new Sheet([std.concat(['worker_id','name','kind','day','note','answered_by','answered_at','old_name','old_sex','new_sex','ref','received_at'])]),
  MILL_LOG: new Sheet([std.concat(['ref','name','mill_kind','location','kind','note','received_at'])]),
  LIST_MILLS: new Sheet([std.concat(['name','kind','location','note','active','received_at'])]),
  LIST_BUDGET: new Sheet([std.concat(['month','budget_mt','abw_kg','work_days','note','received_at'])]),
  USERS: new Sheet([['user_code','name','role','estates','key_hash','status','added_at','phones','position'],
    ['STF','Staf Contoh','Staff','PTAN','x','active','','P13','Field Staff'], ['CLK','Kerani Contoh','Clerk','PTAN','x','active','','P14','Clerk'], ['MGR','Pengurus Contoh','Manager','PTAN','x','active','','P15','Manager']]) };
const props = {};
const ctx = { SpreadsheetApp: { openById: () => ({ getSpreadsheetTimeZone: () => 'Etc/GMT', getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = new Sheet([])) }) },
  Utilities: { formatDate: (d, z, f) => f === 'yyyy' ? d.toISOString().slice(0, 4) : f === 'HH:mm' ? d.toISOString().slice(11, 16) : f.indexOf('HH') >= 0 ? d.toISOString().slice(0, 10) + ' ' + d.toISOString().slice(11, 16) : d.toISOString().slice(0, 10) },
  Session: { getScriptTimeZone: () => 'Etc/GMT' }, LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock: () => true, releaseLock: () => {} }) }, ContentService: {},
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) }, console: console };
vm.createContext(ctx); vm.runInContext(code, ctx);
props.DAYCLOSE_FROM = D(30);
const staff = { user_code: 'STF', role: 'Staff', estates: ['PTAN'] }, clerk = { user_code: 'CLK', role: 'Clerk', estates: ['PTAN'] }, mgr = { user_code: 'MGR', role: 'Manager', estates: ['PTAN'] }, owner = { user_code: 'OWN', role: 'Owner', estates: ['PTAN'] };
function row(id, date, extra, by) { return Object.assign({ id: id, date: date, company: 'SPLT', estate: 'PTAN', keyed_by: by || 'STF', keyed_at: date + ' 18:00', phone: 'P13', status: 'active', replaces: '' }, extra); }
const tk = (id, date, no, dn, mt, extra) => row(id, date, Object.assign({ ticket_no: no, trip: '', mill: 'BOU', do_no: dn, lorry: 'SAA1234', driver: 'Pemandu', time: '12.18', first_kg: '', second_kg: '', deduct_kg: '0', nett_kg: String(Math.round(mt * 1000)), nett_mt: String(mt), bunches: '0', lorry_bunches: '', mill_bunches: '', abw_kg: '0', rej_ur: '', rej_emp: '', rej_rott: '', rej_mt: '', note: '' }, extra || {}), 'CLK');
const dn = (id, date, trip, no, block, b) => row(id, date, { bunches: String(b), lorry: 'SAA1234', mill: 'BOU', ramp_cleared: 'Y', note: '', block: block, trip: trip, dn_no: no, driver: 'Pemandu' });
const dl = (id, date, trip, no, block, lot, w, b) => row(id, date, { trip: trip, dn_no: no, block: block, lot: lot, work_id: 'WK-' + id, date_cut: D(5), worker_id: w, bunches: String(b) });
const rows = n => { const s = tabs[n].rows, h = s[0]; return s.slice(1).map(v => { const o = {}; h.forEach((c, i) => o[c] = String(v[i] == null ? '' : v[i])); return o; }); };
const standing = n => { const all = rows(n), rep = {}; all.forEach(r => { if (r.replaces) rep[r.replaces] = 1; }); return all.filter(r => r.status === 'active' && !rep[r.id]); };
const todo = u => ctx.todo_(u, { estate: 'PTAN' }).items;


const L = ctx.Logger || {}; void L;
const live = on => { props.SWITCHES = JSON.stringify({ live: on ? { 'baru:kawasandulu': ['PTAN'] } : {} }); };
const batch = (u, items) => ctx.saveBatch(u, items).results, wipe = () => Object.keys(tabs).forEach(n => { if (/^FH_/.test(n)) tabs[n].rows.length = 1; });
let n = 0; const DN = (trip, no, block, b, co, o, by) => ({ tab: 'FH_DISPATCH', row: Object.assign(dn('D' + (++n), (o || {}).date || D(1), trip, no, block, b), { company: co }, o || {}) });
const TK = (no, dno, mt, o) => ({ tab: 'FH_TICKET', row: Object.assign(tk('T' + (++n), (o || {}).date || D(1), no, dno, mt), o || {}) });
const ids = (u, k) => todo(u).filter(x => x.id.indexOf(k) === 0);
props.DAYCLOSE_FROM = D(0);
['SPLT', 'PJSB', '43AC'].forEach(co => tabs.LIST_BUDGET.appendRow(tabs.LIST_BUDGET.rows[0].map(c => ({ id: 'B' + co, date: D(1), company: co, estate: 'PTAN', status: 'active', month: D(1).slice(0, 7), budget_mt: '100', work_days: '26' })[c] || '')));

// switch off: as before
live(false);
let r = batch(staff, [DN('A', '100', '01', 50, 'SPLT'), DN('A', '100', 'T1', 40, 'PJSB')]);
check('switch off: a DN with two areas is saved as before, and carries no area', r.every(x => x.ok) && rows('FH_DISPATCH').every(x => !x.area), JSON.stringify(r)); wipe();
// switch on
live(true);
r = batch(staff, [DN('B', '101', '01', 50, 'SPLT', { area: 'PTAN' }), DN('B', '101', 'T1', 40, 'PJSB', { area: 'PTAN' }), { tab: 'FH_DISPATCH_LOT', row: Object.assign(dl('L1', D(1), 'B', '101', '01', '1-1', 'W1', 50), { company: 'SPLT' }) }]);
check('two areas on one DN: the whole DN is refused, nothing of it is kept', r.every(x => x.error === 'area_mixed') && !rows('FH_DISPATCH').length && !rows('FH_DISPATCH_LOT').length, JSON.stringify(r));
r = batch(staff, [DN('B2', '102', 'T1', 40, 'PJSB', { area: 'PTAN' })]); check('blocks of another area under the area picked: refused', r[0].error === 'area_mixed');
r = batch(staff, [DN('C', '103', 'T1', 40, 'PJSB', { area: 'TKRS' }), DN('C', '103', 'T2', 60, 'PJSB', { area: 'TKRS' })]); check('one area: saved, under the area and its company', r.every(x => x.ok) && rows('FH_DISPATCH').every(x => x.area === 'TKRS' && x.company === 'PJSB'), JSON.stringify(r));
r = batch(staff, [DN('C', '103', '01', 9, 'SPLT', { area: 'PTAN' })]); check('a second batch cannot add another area to the same lorry', r[0].error === 'area_mixed', JSON.stringify(r));
r = batch(staff, [DN('E', '104', 'A1', 30, '43AC')]); check('an older phone sends no area: one area only, so the office fills it', r[0].ok && rows('FH_DISPATCH').pop().area === '43AC');
r = batch(staff, [DN('F', '105', '01', 9, 'SPLT'), DN('F', '105', 'A1', 9, '43AC')]); check('an older phone with a mixed load: refused', r.every(x => x.error === 'area_mixed'));
check('one entry alone goes through the same check', ctx.saveRow(staff, 'FH_DISPATCH', DN('G', '106', 'T1', 5, 'PJSB', { area: 'PTAN' }).row).error === 'area_mixed');
const e0 = rows('FH_DISPATCH').filter(x => x.trip === 'E')[0];
r = batch(staff, [DN('E', '104', 'T3', 30, 'PJSB', { area: 'TKRS', replaces: e0.id })]); check('a correction may move a DN to another area: a new row, the old one stays', r[0].ok && rows('FH_DISPATCH').some(x => x.id === e0.id) && standing('FH_DISPATCH').filter(x => x.trip === 'E').length === 1, JSON.stringify(r)); wipe();

// the ticket first
r = batch(clerk, [TK('9001', '201', 5, { area: 'TKRS' })]);
const crop = () => ctx.crop_('PTAN', D(1).slice(0, 7));
check('a ticket before its DN counts at once under the area picked, and its company', r[0].ok && rows('FH_TICKET')[0].company === 'PJSB' && crop().areas.PJSB.tickets.length === 1 && !(crop().areas.SPLT || { tickets: [] }).tickets.length, JSON.stringify(rows('FH_TICKET')[0]));
check('an area that is not on the list is refused', batch(clerk, [TK('9002', '202', 5, { area: 'X' })])[0].error === 'bad_area');
check('it waits for its DN: the staff is told, and no "areas do not match" yet', ids(staff, 'WD:').length === 1 && !ids(staff, 'KT:').length);
r = batch(staff, [DN('H', '201', '01', 300, 'SPLT', { area: 'PTAN' })]);
check('a later DN of another area: saved, and joined to nothing', r[0].ok && !standing('FH_TICKET')[0].trip && standing('FH_TICKET').length === 1 && !rows('FH_TICKET_BLOCK').length);
check('"kawasan tidak sama" to the staff, the clerk and the Pengurus, in place of "DN belum diisi"', [staff, clerk, mgr].every(u => ids(u, 'KT:').length === 1 && !ids(u, 'WD:').length) && /TKRS/.test(ids(mgr, 'KT:')[0].sub) && /Paitan/.test(ids(mgr, 'KT:')[0].sub), JSON.stringify(todo(mgr)));
check('the tonnes stay under the area the clerk picked until one is corrected', crop().areas.PJSB.tickets.length === 1);
const h0 = standing('FH_DISPATCH')[0];
batch(staff, [DN('H', '201', 'T1', 300, 'PJSB', { area: 'TKRS', replaces: h0.id })]);
let t = standing('FH_TICKET')[0];
check('the DN corrected: joined, the line goes, the tonnes by block under TKRS', t.trip === 'H' && t.area === 'TKRS' && t.company === 'PJSB' && !ids(clerk, 'KT:').length && standing('FH_TICKET_BLOCK')[0].block === 'T1' && standing('FH_TICKET_BLOCK')[0].company === 'PJSB', JSON.stringify(t)); wipe();
batch(clerk, [TK('9003', '203', 5, { area: 'PTAN' })]); batch(staff, [DN('I', '203', 'A1', 300, '43AC', { area: '43AC' })]); const w = standing('FH_TICKET')[0];
batch(clerk, [TK('9003', '203', 5, { area: '43AC', replaces: w.id })]); t = standing('FH_TICKET');
check('or the ticket corrected: joined the same way, once', t.length === 1 && t[0].trip === 'I' && t[0].area === '43AC' && !ids(staff, 'KT:').length, JSON.stringify(t)); wipe();
batch(clerk, [TK('9004', '204', 5)]); batch(staff, [DN('J', '204', 'T1', 300, 'PJSB', { area: 'TKRS' })]); t = standing('FH_TICKET')[0]; check('a ticket with no area takes it from the DN', t.trip === 'J' && t.area === 'TKRS' && t.company === 'PJSB'); wipe();

// the ramp of each area
const W = (b, co, q, d) => ({ tab: 'FH_WORK', row: Object.assign(row('W' + (++n), d, { task_code: 'HA', block: b, lot: b + '-1', worker_id: 'W1', bunches: String(q) }), { company: co }) }), C = (b, co, q, d) => ({ tab: 'FH_COLLECT', row: Object.assign(row('C' + (++n), d, { block: b, lot: b + '-1', bunches: String(q), cleared: 'Y' }), { company: co }) });
batch(staff, [W('01', 'SPLT', 100, D(2)), W('T1', 'PJSB', 70, D(2)), C('01', 'SPLT', 100, D(2)), C('T1', 'PJSB', 70, D(2))]);
batch(staff, [DN('K', '205', '01', 100, 'SPLT', { area: 'PTAN', ramp_cleared: 'Y', date: D(1) })]);
let bl = ctx.backlog('PTAN'); check('a lorry that empties Paitan\'s ramp leaves TKRS\'s fruit where it is', bl.ramp.bunches === 70 && bl.ramp.areas.find(a => a.area === 'TKRS').bunches === 70 && bl.ramp.areas.find(a => a.area === 'PTAN').bunches === 0, JSON.stringify(bl.ramp));
check('fruit left at an area\'s ramp is on the staff\'s and the Pengurus\'s list', ids(staff, 'KR:TKRS').length === 1 && ids(mgr, 'KR:TKRS').length === 1 && !ids(staff, 'KR:PTAN').length && /70/.test(ids(staff, 'KR:')[0].bm));
live(false); check('switch off: the ramp is worked out as before, with no area lines', ctx.backlog('PTAN').ramp.areas === undefined && !ids(staff, 'KR:').length); live(true); wipe();

// bunch weight by area
[['t1', 14], ['t2', 14.5], ['t3', 13.5]].forEach((x, i) => { batch(clerk, [TK('80' + i, '30' + i, x[1], { area: 'PTAN' })]); batch(staff, [DN('P' + i, '30' + i, '01', 1000, 'SPLT', { area: 'PTAN' })]); });
batch(clerk, [TK('810', '310', 6, { area: 'TKRS' })]); batch(staff, [DN('Q', '310', 'T1', 1000, 'PJSB', { area: 'TKRS' })]);
check('bunch weight: TKRS is judged by TKRS only; with too few tickets nothing is said', !ids(clerk, 'BA:').length, JSON.stringify(ids(clerk, 'BA:')));
batch(clerk, [TK('811', '311', 9, { area: 'PTAN' })]); batch(staff, [DN('R', '311', '01', 1000, 'SPLT', { area: 'PTAN' })]);
check('outside 75% to 125% of its own area: the clerk and the staff see it, not the Pengurus', ids(clerk, 'BA:811').length === 1 && ids(staff, 'BA:811').length === 1 && !ids(mgr, 'BA:').length && /14\.0/.test(ids(clerk, 'BA:811')[0].sub), JSON.stringify(ids(clerk, 'BA:')));

// Meliau, rule 10 and 11
wipe(); const mc = { user_code: 'CLK', role: 'Clerk', estates: ['MELU'] };
tabs.FH_CHIT.appendRow(tabs.FH_CHIT.rows[0].map(c => ({ id: 'CH1', date: D(1), company: 'SPLT', estate: 'MELU', keyed_by: 'STF', keyed_at: D(1) + ' 06:00', status: 'active', chit: 'CH1' })[c] || ''));
r = batch(mc, [{ tab: 'FH_TICKET', row: Object.assign(tk('MT1', D(1), '7001', '401', 8), { estate: 'MELU' }) }]);
check('Meliau: the mill ticket is saved with the work, the DN and the day close of that day still open', r[0].ok && ctx.crop_('MELU', D(1).slice(0, 7)).tickets.length === 1 && !rows('FH_TICKET')[0].area, JSON.stringify(r));
check('one-area estates have no area step at the office', !ctx.areaOn_('MELU') && !ctx.areaOn_('SSGT'));
