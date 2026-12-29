// E-Book test (1.130). Run with tests/run.sh (office script, no server needed).
// Handoff_Sugut_Nov_Ramp_dan_U50 Fix 1 ("Close November", YC Lee 15 Dec 2026): an estate's closed-to date. A harvest,
// collect or lorry line dated on or before it is not open: not in openHarvest (the DN's and the ticket's lot lists,
// Ramp & lori) and not in the field or ramp backlog. Nothing else changes; an estate with no date is unchanged.
// Fix 2: the one-off u50ToSugut15Dec writes a new LIST_MACHINES line (serves SSGT) that replaces the old one.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'); const vm = require('vm');
const code = fs.readFileSync(require('path').resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; return { getValues: () => s.rows.slice(r - 1, r - 1 + (nr || 1)).map(x => { const y = x.slice(c - 1, c - 1 + (nc || 1)); while (y.length < (nc || 1)) y.push(''); return y; }), setValue: v => { s.rows[r - 1][c - 1] = v; } }; };   // as Google does: an empty cell reads as '', and a new column can be added
Sheet.prototype.appendRow = function (v) { this.rows.push(v); };
const std = ['id','date','company','estate','keyed_by','keyed_at','phone','status','replaces'];
const T = new Date(); const D = n => { const d = new Date(T); d.setDate(d.getDate() - n); return d.toISOString().slice(0,10); };
const CLOSE = D(10), NOV = D(12), DEC = D(2);   // a "November" line before the closed-to date, a "December" line after
const work = new Sheet([std.concat(['chit','worker_id','task_code','block','lot','qty','unit','bunches']),
  ['w1', NOV,'SPLT','SSGT','OWNER-FIX','','','active','', 'c','W1','HA','01','1-5','','bunch','795'],
  ['w2', DEC,'SPLT','SSGT','T','','P07','active','', 'c','W2','HA','01','1-37','','bunch','120'],
  ['w3', NOV,'SPLT','PTAN','T','','P09','active','', 'c','W3','HA','02','2-4','','bunch','300']]);
const col = new Sheet([std.concat(['block','lot','bunches','cleared','tractor','loader','note'])]);
const dis = new Sheet([std.concat(['bunches','lorry','mill','ramp_cleared','note','block','trip','dn_no','driver'])]);
const lot = new Sheet([std.concat(['trip','dn_no','block','lot','work_id','date_cut','worker_id','bunches'])]);
const tk = new Sheet([std.concat(['ticket_no','trip'])]);
const th = new Sheet([std.concat(['ticket_no','work_id','date_cut','block','lot','worker_id','bunches','abw_kg','mt','source'])]);
const mach = new Sheet([std.concat(['received_at','reg_no','kind','model','year','home_estate','owner_co','on_chit','note','serves']),
  ['FLT-PTAN-SJQ6947','2026-05-28','SPLT','PTAN','SEED','','','active','','','SJQ6947','excavator','Kubota U50-5S mini','2026','PTAN','SPLT','Y','','']]);
const tabs = { FH_WORK: work, FH_COLLECT: col, FH_DISPATCH: dis, FH_DISPATCH_LOT: lot, FH_TICKET: tk, FH_TICKET_HARV: th, LIST_MACHINES: mach };
let props = {};
const ctx = { SpreadsheetApp: { openById: () => ({ getSpreadsheetTimeZone: () => 'Etc/GMT', getSheetByName: n => tabs[n] || null }) },
  Utilities: { formatDate: (d, z, f) => /HH/.test(f) ? d.toISOString().slice(0, 16).replace('T', ' ') : d.toISOString().slice(0, 10) },
  Session: { getScriptTimeZone: () => 'Etc/GMT' }, LockService: {}, ContentService: {}, Logger: { log: () => {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) } };
vm.createContext(ctx); vm.runInContext(code, ctx);
const lots = e => ctx.openHarvest(e).lines.map(l => l.lot).sort().join(',');

check('no date set: Sugut\'s older line is still open (as before)', lots('SSGT') === '1-37,1-5', lots('SSGT'));
const fieldBefore = ctx.backlog('SSGT').fieldTotal;
check('no date set: the field backlog counts both lines', fieldBefore === 915, String(fieldBefore));

const set = ctx.closeMonth('SSGT', CLOSE);
check('closeMonth keeps the date beside the switches', JSON.parse(props.SWITCHES).closedTo.SSGT === CLOSE && set.SSGT === CLOSE, props.SWITCHES);
check('closed: Sugut\'s lot list has only the line after the date (a new DN cannot tick the old one)', lots('SSGT') === '1-37', lots('SSGT'));
const b = ctx.backlog('SSGT');
check('closed: the field backlog leaves the old line out', b.fieldTotal === 120, JSON.stringify(b.field));
check('Paitan has no date: unchanged', lots('PTAN') === '2-4', lots('PTAN'));
check('the phones get the date with the switches', ctx.switches_().closedTo.SSGT === CLOSE, JSON.stringify(ctx.switches_().closedTo));
check('no record was changed or added', work.rows.length === 4 && work.rows[1][7] === 'active');
try { ctx.closeMonth('SSGT', '30/11/2026'); check('a date not yyyy-MM-dd is refused', false); } catch (e) { check('a date not yyyy-MM-dd is refused', true); }
ctx.closeMonth('SSGT', '');
check('closeMonth with no date clears it', lots('SSGT') === '1-37,1-5', lots('SSGT'));

// Fix 2 · the U50
const u = ctx.u50ToSugut15Dec();
const last = mach.rows[mach.rows.length - 1], H = mach.rows[0];
const col_ = c => last[H.indexOf(c)];
check('U50: a new line serving SSGT replaces the old one (live and practice)', mach.rows.length === 3 && col_('serves') === 'SSGT' && col_('replaces') === 'FLT-PTAN-SJQ6947' && col_('home_estate') === 'PTAN', JSON.stringify(u));
check('U50: Sugut now sees it, Paitan does not', ctx.fleetUnits_('SSGT').some(x => x.reg === 'SJQ6947') && !ctx.fleetUnits_('PTAN').some(x => x.reg === 'SJQ6947'));
const n = mach.rows.length; ctx.u50ToSugut15Dec();
check('U50: running it twice adds nothing', mach.rows.length === n, String(mach.rows.length));
