// E-Book test (1.130) Pekerja estet lain, the office side. Brief_Pekerja_Estet_Lain 1.0, signed by YC Lee 15 Dec 2026
// 11:34 am: one man, one chit a day (the first saved wins); who is present where (chitMen); home_estate on the rows.
// Run with tests/run.sh (office script, no server needed). Made-up workers only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'); const vm = require('vm');
const code = fs.readFileSync(require('path').resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; return { getValues: () => s.rows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc)) }; };
const std = ['id', 'date', 'company', 'estate', 'keyed_by', 'keyed_at', 'phone', 'status', 'replaces'];
const head = std.concat(['chit', 'block', 'lots', 'mandor', 'worker_id', 'task_code', 'muster', 'confirmed_by', 'confirmed_at', 'note', 'machine', 'home_estate', 'received_at']);
function row(id, est, w, muster, home, repl) { return [id, '2026-12-11', 'SPLT', est, 'T-STF', '2026-12-11 06:10', 'P1', 'active', repl || '', 'MC-' + est, '01', '1-1', '', w, 'HA', muster, '', '', '', '', home || '', '']; }
const mus = new Sheet([head,
  row('m1', 'PTAN', 'W-PTAN-001', 'H'),               // on his home chit at Paitan
  row('m2', 'SSGT', 'W-PTAN-002', 'H', 'PTAN'),       // a Paitan man helping at Sugut
  row('m3', 'PTAN', 'W-PTAN-003', 'C'),               // on leave at home
  row('m4', 'PTAN', 'W-PTAN-004', 'H'),
  row('m5', 'PTAN', 'W-PTAN-004', 'C', '', 'm4')]);  // his present row was corrected to leave
const ctx = { SpreadsheetApp: { openById: () => ({ getSheetByName: n => ({ FH_MUSTER: mus })[n] || null }) },
  Utilities: { formatDate: d => d.toISOString().slice(0, 10) }, Session: { getScriptTimeZone: () => 'Etc/GMT' },
  LockService: {}, ContentService: {}, PropertiesService: {}, CacheService: {} };
vm.createContext(ctx); vm.runInContext(code, ctx);

check('home_estate is a column of FH_MUSTER, FH_PLAN and FH_WORK', ['FH_MUSTER', 'FH_PLAN', 'FH_WORK'].every(t => ctx.ROOM_TABS[t].indexOf('home_estate') >= 0));
check('chitMen is an office read', !!ctx.READS_.chitMen);

const cm = ctx.chitMen_('2026-12-11');
const by = {}; (cm.men || []).forEach(m => { by[m.w] = m; });
check('chitMen: present men only, with the chit\'s estate and the helper\'s home estate',
  cm.ok && by['W-PTAN-001'] && by['W-PTAN-001'].e === 'PTAN' && by['W-PTAN-002'] && by['W-PTAN-002'].e === 'SSGT' && by['W-PTAN-002'].h === 'PTAN' && !by['W-PTAN-003'] && !by['W-PTAN-004'], JSON.stringify(cm.men));
check('chitMen: a bad date is refused', ctx.chitMen_('11/12').error === 'bad_date');

function clash(r, added) { ctx.CLASH_ = null; vm.runInContext('CLASH_ = null', ctx); return ctx.chitClash_(r, added); }
const base = { date: '2026-12-11', muster: 'H' };
check('a helper already present on his home chit is refused at the host: on_chit:PTAN',
  clash(Object.assign({}, base, { estate: 'SSGT', worker_id: 'W-PTAN-001', home_estate: 'PTAN' })) === 'on_chit:PTAN');
check('the home chit cannot take a man already helping at Sugut: on_chit:SSGT',
  clash(Object.assign({}, base, { estate: 'PTAN', worker_id: 'W-PTAN-002' })) === 'on_chit:SSGT');
check('a man on leave at home may help elsewhere', clash(Object.assign({}, base, { estate: 'SSGT', worker_id: 'W-PTAN-003', home_estate: 'PTAN' })) === '');
check('a corrected (replaced) present row does not count', clash(Object.assign({}, base, { estate: 'SSGT', worker_id: 'W-PTAN-004', home_estate: 'PTAN' })) === '');
check('his own estate\'s rows are never a clash (a correction, a second job)', clash(Object.assign({}, base, { estate: 'SSGT', worker_id: 'W-PTAN-002', home_estate: 'PTAN' })) === '');
check('a row that is not present (leave, sick) is never refused', clash(Object.assign({}, base, { estate: 'SSGT', worker_id: 'W-PTAN-001', home_estate: 'PTAN', muster: 'C' })) === '');
check('another day is no clash', clash(Object.assign({}, base, { date: '2026-12-12', estate: 'SSGT', worker_id: 'W-PTAN-001', home_estate: 'PTAN' })) === '');
check('rows of the same batch count too', clash(Object.assign({}, base, { estate: 'SSGT', worker_id: 'W-MELU-009', home_estate: 'MELU' }),
  [{ date: '2026-12-11', estate: 'MELU', worker_id: 'W-MELU-009', muster: 'H' }]) === 'on_chit:MELU');
