// E-Book test. Tarikh DN and DN buah relai — office side (Brief_Tarikh_DN v1.0, Yu Chen 27 Nov 2026; Brief_DN_Buah_Relai v1.0, YC Lee 28 Dec 2026).
// - With Ciri baru "Tarikh DN" on, a lorry (and only a lorry) may go into a closed day, up to 5 days counting today. Off: refused as before.
// - A loose fruit DN: kg by block, bunches 0. It is an open lorry for the ticket; a ticket keyed first is shared by the kg.
// - Loose fruit counts in the tonnes, never in the bunch weight (ABW) and never at the ramp.
// Made-up names and numbers only (Rule 8).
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
  FH_DISPATCH: new Sheet([std.concat(['bunches','lorry','mill','ramp_cleared','note','received_at','block','trip','dn_no','driver','loose_kg'])]),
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
    ['STF','Staf Contoh','Staff','SSGT','x','active','','P13','Field Staff'], ['CLK','Kerani Contoh','Clerk','SSGT','x','active','','P14','Clerk'], ['MGR','Pengurus Contoh','Manager','SSGT','x','active','','P15','Manager']]) };
const props = {};
const ctx = { SpreadsheetApp: { openById: () => ({ getSpreadsheetTimeZone: () => 'Etc/GMT', getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = new Sheet([])) }) },
  Utilities: { formatDate: (d, z, f) => f === 'yyyy' ? d.toISOString().slice(0, 4) : f === 'yyyy-MM' ? d.toISOString().slice(0, 7) : f === 'HH:mm' ? d.toISOString().slice(11, 16) : f.indexOf('HH') >= 0 ? d.toISOString().slice(0, 10) + ' ' + d.toISOString().slice(11, 16) : d.toISOString().slice(0, 10) },
  Session: { getScriptTimeZone: () => 'Etc/GMT' }, LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock: () => true, releaseLock: () => {} }) }, ContentService: {},
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) }, console: console };
vm.createContext(ctx); vm.runInContext(code, ctx);
props.DAYCLOSE_FROM = D(30);
const staff = { user_code: 'STF', role: 'Staff', estates: ['SSGT'] }, clerk = { user_code: 'CLK', role: 'Clerk', estates: ['SSGT'] }, mgr = { user_code: 'MGR', role: 'Manager', estates: ['SSGT'] }, owner = { user_code: 'OWN', role: 'Owner', estates: ['SSGT'] };
function row(id, date, extra, by) { return Object.assign({ id: id, date: date, company: 'SPLT', estate: 'SSGT', keyed_by: by || 'STF', keyed_at: date + ' 18:00', phone: 'P13', status: 'active', replaces: '' }, extra); }
const tk = (id, date, no, dn, mt, extra) => row(id, date, Object.assign({ ticket_no: no, trip: '', mill: 'BOU', do_no: dn, lorry: 'SAA1234', driver: 'Pemandu', time: '12.18', first_kg: '', second_kg: '', deduct_kg: '0', nett_kg: String(Math.round(mt * 1000)), nett_mt: String(mt), bunches: '0', lorry_bunches: '', mill_bunches: '', abw_kg: '0', rej_ur: '', rej_emp: '', rej_rott: '', rej_mt: '', note: '' }, extra || {}), 'CLK');
const dn = (id, date, trip, no, block, b) => row(id, date, { bunches: String(b), lorry: 'SAA1234', mill: 'BOU', ramp_cleared: 'Y', note: '', block: block, trip: trip, dn_no: no, driver: 'Pemandu' });
const dl = (id, date, trip, no, block, lot, w, b) => row(id, date, { trip: trip, dn_no: no, block: block, lot: lot, work_id: 'WK-' + id, date_cut: D(5), worker_id: w, bunches: String(b) });
const rows = n => { const s = tabs[n].rows, h = s[0]; return s.slice(1).map(v => { const o = {}; h.forEach((c, i) => o[c] = String(v[i] == null ? '' : v[i])); return o; }); };
const standing = n => { const all = rows(n), rep = {}; all.forEach(r => { if (r.replaces) rep[r.replaces] = 1; }); return all.filter(r => r.status === 'active' && !rep[r.id]); };
const todo = u => ctx.todo_(u, { estate: 'SSGT' }).items;


const on = k => { const w = JSON.parse(props.SWITCHES || '{}'); w.live = w.live || {}; w.live['baru:' + k] = ['SSGT']; props.SWITCHES = JSON.stringify(w); };
const close = (id, d) => tabs.FH_DAYCLOSE.appendRow(tabs.FH_DAYCLOSE.rows[0].map(c => ({ id: id, date: d, company: 'SPLT', estate: 'SSGT', keyed_by: 'STF', keyed_at: d + ' 18:00', phone: 'P13', status: 'active', replaces: '', chit: 'C' + id, kind: 'close', closed_by: 'STF', closed_at: d + ' 18:00' })[c] || ''));
const lo = (id, date, trip, no, block, kg, extra) => Object.assign(dn(id, date, trip, no, block, 0), { ramp_cleared: '', loose_kg: String(kg), keyed_at: D(0) + ' 09:00' }, extra || {});
const save = (u, list) => { ctx.CLOSED_MEMO_ = null; return ctx.saveBatch(u, list); };
const ok1 = r => !!(r.ok && r.results.every(x => x.ok));
[0, 1, 2, 3, 4, 5, 6].forEach(n => close('DC' + n, D(n)));
let r = save(staff, [{ tab: 'FH_DISPATCH', row: dn('A0', D(2), 'T-A', '9100', '03', 40) }]);
check('switch off: a lorry into a closed day is refused, as before', !ok1(r), JSON.stringify(r.results));
on('tarikhdn');
r = save(staff, [{ tab: 'FH_DISPATCH', row: Object.assign(dn('A1', D(2), 'T-A', '9100', '03', 40), { keyed_at: D(0) + ' 09:00' }) }, { tab: 'FH_DISPATCH_LOT', row: dl('A1L', D(2), 'T-A', '9100', '03', '3-30', 'W-SSGT-001', 40) }]);
check('switch on: the late lorry and its lots go into the closed day', ok1(r), JSON.stringify(r.results));
check('it carries the DN date, not today', standing('FH_DISPATCH')[0].date === D(2));
check('4 days before today is still inside the 5 days', ok1(save(staff, [{ tab: 'FH_DISPATCH', row: dn('A2', D(4), 'T-B', '9101', '03', 10) }])));
check('5 days before (the 6th day) is refused', !ok1(save(staff, [{ tab: 'FH_DISPATCH', row: dn('A3', D(5), 'T-C', '9102', '03', 10) }])));
check('a work row into the closed day is still refused', !ok1(save(staff, [{ tab: 'FH_WORK', row: row('W1', D(2), { chit: 'C', worker_id: 'W-SSGT-001', task_code: 'HA', block: '03', lot: '3-30', qty: '', unit: '', bunches: '9', confirmed_by: '', confirmed_at: '', note: '' }) }])));
check('fruit brought to the ramp into the closed day is still refused', !ok1(save(staff, [{ tab: 'FH_COLLECT', row: row('K1', D(2), { block: '03', lot: '3-30', bunches: '9', cleared: '', tractor: '', loader: '', note: '' }) }])));

// ----- loose fruit DN -----
const rampWas = JSON.stringify(ctx.backlog('SSGT').ramp);
r = save(staff, [{ tab: 'FH_DISPATCH', row: lo('B1', D(1), 'T-L', '7766', '01', 2200) }, { tab: 'FH_DISPATCH', row: lo('B2', D(1), 'T-L', '7766', '02', 1100) }]);
check('a loose fruit DN with two blocks is saved', ok1(r), JSON.stringify(r.results));
check('its kg is kept by block, bunches 0, no lots', standing('FH_DISPATCH').filter(x => x.trip === 'T-L').map(x => x.block + ':' + x.loose_kg + ':' + x.bunches).join() === '01:2200:0,02:1100:0' && !standing('FH_DISPATCH_LOT').some(x => x.trip === 'T-L'));
let op = ctx.openTrips('SSGT').trips.filter(x => x.trip === 'T-L')[0];
check('the ticket screen gets the lorry with its kg', !!op && op.bunches === 0 && op.loose_kg === 3300 && op.loose['01'] === 2200, JSON.stringify(op));
const bk = ctx.backlog('SSGT'); check('nothing changes at the ramp', JSON.stringify(bk.ramp) === rampWas, JSON.stringify(bk.ramp).slice(0, 120));

// ----- ticket first, loose DN after -----
on('tiketdulu');
r = save(clerk, [{ tab: 'FH_TICKET', row: tk('TK9', D(1), '014999', '7799', 3) }]);
check('ticket keyed before its DN', ok1(r) && standing('FH_TICKET').some(x => x.ticket_no === '014999' && !x.trip), JSON.stringify(r.results));
r = save(staff, [{ tab: 'FH_DISPATCH', row: lo('C1', D(1), 'T-M', '7799', '01', 2000) }, { tab: 'FH_DISPATCH', row: lo('C2', D(1), 'T-M', '7799', '02', 1000) }]);
const tkt = standing('FH_TICKET').filter(x => x.ticket_no === '014999'), tb = standing('FH_TICKET_BLOCK').filter(x => x.ticket_no === '014999');
check('the DN is joined to the waiting ticket', tkt.length === 1 && tkt[0].trip === 'T-M', JSON.stringify(tkt));
check('3.00 MT shared 2:1 by the kg, bunches 0', tb.map(x => x.block + ':' + Number(x.mt) + ':' + x.bunches).sort().join() === '01:2:0,02:1:0', JSON.stringify(tb));
check('no harvester lines, ABW 0', !standing('FH_TICKET_HARV').some(x => x.ticket_no === '014999') && Number(tkt[0].abw_kg) === 0);
check('it no longer waits for a DN', !todo(staff).some(x => x.id === 'WD:014999'));
const tn = ctx.tonnageMtd_('SSGT', new Date());
check('loose tonnes stay out of the ABW', tn.abw === 0 && tn.abwTickets === 0 && (D(1).slice(0, 7) !== D(0).slice(0, 7) || tn.mt === 3), JSON.stringify(tn));
