// E-Book test (1.140). Tiket dulu, DN kemudian — office side (Brief_Tiket_Dulu_DN_Kemudian v1.0, YC Lee 23 Dec 2026).
// - The clerk's ticket with a DO no. and no DN is kept ("menunggu DN") and is red at once for the staff and the Pengurus.
// - The DN keyed later is matched by DO no. at the same estate: the ticket again with its trip (replacing the waiting row),
//   the tonnes by block and by harvester, and the DN moved to the ticket's day. The red line goes.
// - A wrong DO no. or two lorries with one DO no. are never matched. Old (IMPORT / OWNER) tickets are never "waiting".
// - The clerk's own later correction stands and the office's link rows step aside (no double tonnes).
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
    ['STF','Staf Contoh','Staff','SSGT','x','active','','P13','Field Staff'], ['CLK','Kerani Contoh','Clerk','SSGT','x','active','','P14','Clerk'], ['MGR','Pengurus Contoh','Manager','SSGT','x','active','','P15','Manager']]) };
const props = {};
const ctx = { SpreadsheetApp: { openById: () => ({ getSpreadsheetTimeZone: () => 'Etc/GMT', getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = new Sheet([])) }) },
  Utilities: { formatDate: (d, z, f) => f === 'yyyy' ? d.toISOString().slice(0, 4) : f === 'HH:mm' ? d.toISOString().slice(11, 16) : f.indexOf('HH') >= 0 ? d.toISOString().slice(0, 10) + ' ' + d.toISOString().slice(11, 16) : d.toISOString().slice(0, 10) },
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

// 1 · the clerk saves ticket 471901 (lorry 4 days ago) before the staff keys DN 8556
let r = ctx.saveBatch(clerk, [{ tab: 'FH_TICKET', row: tk('TK1', D(4), '471901', '8556', 10.03) }]);
check('a ticket with a DO no. and no DN is saved', r.ok && r.results[0].ok, JSON.stringify(r));
check('it waits ("menunggu DN"): no trip, no block rows', standing('FH_TICKET').length === 1 && !standing('FH_TICKET')[0].trip && standing('FH_TICKET_BLOCK').length === 0);
let st = todo(staff).filter(x => x.id === 'WD:471901');
check('red at once on the staff\'s list: "DN 8556 belum diisi"', st.length === 1 && st[0].p === 1 && /DN 8556 belum diisi/.test(st[0].bm) && /10\.03 MT/.test(st[0].sub), JSON.stringify(st));
let mg = todo(mgr).filter(x => x.id === 'WD:471901');
check('the Pengurus sees it with the staff\'s name', mg.length === 1 && /Staf/.test(mg[0].bm), JSON.stringify(mg));
check('the clerk sees "menunggu DN" (not red)', todo(clerk).some(x => x.id === 'WD:471901' && x.p === 3));
check('the Owner sees it once a day has passed', todo(owner).some(x => x.id === 'WD:471901' && /Tersangkut/.test(x.bm)));

// 2 · two days later the staff keys DN 8556 (dated the day he keys it): one block, two lots
r = ctx.saveBatch(staff, [{ tab: 'FH_DISPATCH', row: dn('DN1', D(2), 'LR-9', '8556', '02', 618) },
  { tab: 'FH_DISPATCH_LOT', row: dl('DL1', D(2), 'LR-9', '8556', '02', '2-10', 'H1', 300) }, { tab: 'FH_DISPATCH_LOT', row: dl('DL2', D(2), 'LR-9', '8556', '02', '2-11', 'H2', 318) }]);
check('the DN saves', r.ok && r.results.every(x => x.ok), JSON.stringify(r));
const t1 = standing('FH_TICKET').filter(x => x.ticket_no === '471901');
check('the ticket stands once, now with its trip, bunches and bunch weight', t1.length === 1 && t1[0].trip === 'LR-9' && t1[0].bunches === '618' && t1[0].abw_kg === '16.23' && t1[0].replaces === 'TK1' && t1[0].keyed_by === 'OFFICE-LINK', JSON.stringify(t1));
const b1 = standing('FH_TICKET_BLOCK').filter(x => x.ticket_no === '471901');
check('tonnes by block: Blk 02 618 bunches 10.03 MT', b1.length === 1 && b1[0].block === '02' && b1[0].bunches === '618' && b1[0].mt === '10.03', JSON.stringify(b1));
const h1 = standing('FH_TICKET_HARV').filter(x => x.ticket_no === '471901');
check('tonnes by harvester add up to the ticket', h1.length === 2 && Math.abs(h1.reduce((a, x) => a + Number(x.mt), 0) - 10.03) < 0.0005 && h1.some(x => x.worker_id === 'H1' && x.mt === '4.869'), JSON.stringify(h1.map(x => x.worker_id + ':' + x.mt)));
const d1 = standing('FH_DISPATCH').filter(x => x.dn_no === '8556'), l1 = standing('FH_DISPATCH_LOT').filter(x => x.dn_no === '8556');
check('the DN moves to the ticket\'s day (old rows kept, replaced)', d1.length === 1 && d1[0].date === D(4) && d1[0].replaces === 'DN1' && l1.length === 2 && l1.every(x => x.date === D(4)) && rows('FH_DISPATCH').some(x => x.id === 'DN1'), JSON.stringify(d1));
check('the red line has gone', !todo(staff).some(x => x.id === 'WD:471901') && !todo(mgr).some(x => x.id === 'WD:471901'));
check('the lorry is now ticketed (its DN can no longer be changed)', ctx.ticketed_('SSGT')['LR-9'] === true || (ctx.TICKETED_ = {}, !!ctx.ticketed_('SSGT')['LR-9']));

// 3 · a DN keyed the same day as its ticket is not moved; a ticket a day after its DN keeps the DN's day
ctx.saveBatch(clerk, [{ tab: 'FH_TICKET', row: tk('TK2', D(1), '1367829', '8557', 10.58) }]);
ctx.saveBatch(staff, [{ tab: 'FH_DISPATCH', row: dn('DN2', D(2), 'LR-10', '8557', '02', 627) }]);
const d2 = standing('FH_DISPATCH').filter(x => x.dn_no === '8557');
check('a DN dated before its ticket keeps its own day', d2.length === 1 && d2[0].id === 'DN2' && d2[0].date === D(2));
check('…and is matched: block row written', standing('FH_TICKET_BLOCK').some(x => x.ticket_no === '1367829' && x.mt === '10.58'));

// 4 · a wrong DO no. is never matched; two lorries with one DO no. are left for a person
ctx.saveBatch(clerk, [{ tab: 'FH_TICKET', row: tk('TK3', D(1), '471999', '9999', 9.0) }]);
ctx.saveBatch(staff, [{ tab: 'FH_DISPATCH', row: dn('DN3', D(1), 'LR-11', '8558', '01', 500) }]);
check('a ticket with a DO no. no lorry has stays waiting', standing('FH_TICKET').some(x => x.ticket_no === '471999' && !x.trip));
ctx.saveBatch(clerk, [{ tab: 'FH_TICKET', row: tk('TK4', D(1), '472000', '8560', 9.5) }]);
ctx.saveBatch(staff, [{ tab: 'FH_DISPATCH', row: dn('DN4', D(1), 'LR-12', '8560', '01', 400) }, { tab: 'FH_DISPATCH', row: dn('DN5', D(1), 'LR-13', '8560', '03', 300) }]);
check('two lorries with the same DO no.: not matched', standing('FH_TICKET').some(x => x.ticket_no === '472000' && !x.trip) && !standing('FH_TICKET_BLOCK').some(x => x.ticket_no === '472000'));
const owner2 = { user_code: 'OWN', role: 'Owner', estates: ['SSGT', 'MELU'] };
ctx.saveBatch(owner2, [{ tab: 'FH_DISPATCH', row: Object.assign(dn('DN6', D(1), 'LR-14', '9999', '01', 450), { estate: 'MELU' }) }]);
check('another estate\'s DN with the same number is never used', standing('FH_TICKET').some(x => x.ticket_no === '471999' && !x.trip));

// 5 · old tickets (IMPORT, OWNER-FIX) are never "waiting"
tabs.FH_TICKET.rows.push(tabs.FH_TICKET.rows[0].map(c => ({ id: 'IMP-1', date: D(10), company: 'SPLT', estate: 'SSGT', keyed_by: 'IMPORT', status: 'active', ticket_no: '460000', do_no: '8400', nett_mt: '12' })[c] || ''));
check('an IMPORT ticket with a DO no. raises no red line', !todo(staff).some(x => x.id === 'WD:460000'));

// 6 · the clerk corrects 471901 on her phone later (replacing her first row): hers stands, the office's link steps aside
ctx.saveBatch(clerk, [{ tab: 'FH_TICKET', row: tk('TK1b', D(4), '471901', '8556', 10.05, { trip: 'LR-9', replaces: 'TK1', bunches: '618', abw_kg: '16.26' }) },
  { tab: 'FH_TICKET_BLOCK', row: row('TB1b', D(4), { ticket_no: '471901', block: '02', bunches: '618', mt: '10.05' }, 'CLK') }]);
const t6 = standing('FH_TICKET').filter(x => x.ticket_no === '471901'), b6 = standing('FH_TICKET_BLOCK').filter(x => x.ticket_no === '471901');
check('one ticket 471901 stands (the clerk\'s)', t6.length === 1 && t6[0].id === 'TK1b', JSON.stringify(t6.map(x => x.id)));
check('one block line for 471901 (no double tonnes)', b6.length === 1 && b6[0].mt === '10.05', JSON.stringify(b6.map(x => x.id + ':' + x.mt)));
check('nothing deleted: every row is still in the sheet', rows('FH_TICKET').some(x => x.id === 'TK1') && rows('FH_TICKET').some(x => x.id === 'TK1-L'));
