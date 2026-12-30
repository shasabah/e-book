// E-Book test (Brief_Kawananan_Chit_Harian v1.0, signed 29 Dec 2026): what the office answers from Kawananan's paper chits
// (REC_CHITDAY). The rows are shaped as the daily load writes them: blanks, "held" reasons, a corrected chit, dates of two days.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), vm = require('vm'), path = require('path');
const code = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
const pad = n => String(n).padStart(2, '0');
function fmt(d, z, f) { const t = new Date(d.getTime() + 8 * 3600e3); return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => ({ yyyy: t.getUTCFullYear(), MM: pad(t.getUTCMonth() + 1), dd: pad(t.getUTCDate()), HH: pad(t.getUTCHours()), mm: pad(t.getUTCMinutes()), ss: pad(t.getUTCSeconds()) })[k]); }
const std = ['id', 'date', 'company', 'estate', 'keyed_by', 'keyed_at', 'phone', 'status', 'replaces'];
const cell = v => typeof v === 'string' && v[0] === "'" ? v.slice(1) : v;
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.getRange = function (r, c, nr, nc) {
  const s = this;
  return { getValues: () => s.rows.slice(r - 1, r - 1 + (nr || 1)).map(x => { const y = x.slice(c - 1, c - 1 + (nc || 1)); while (y.length < (nc || 1)) y.push(''); return y; }),
    setValues: vals => { vals.forEach((row, i) => { s.rows[r - 1 + i] = row.map(cell); }); }, setValue: v => { s.rows.forEach((x, i) => { if (i === r - 1) x[c - 1] = cell(v); else while (x.length < c) x.push(''); }); } };
};
const COLS = ['rain_date', 'rain_mm', 'rain_time', 'rain_todate', 'harvesters', 'mandors', 'loaders', 'loose_fruit', 'maintenance', 'general', 'drivers', 'working', 'absent', 'sick', 'leave', 'total', 'field_mt', 'ramp_mt', 'repair_n', 'repair', 'held', 'note', 'received_at'];
const MC = ['reg_no', 'kind', 'model', 'year', 'home_estate', 'owner_co', 'on_chit', 'note', 'received_at', 'serves'];
function build(chits, extra) {
  const tabs = { LIST_MACHINES: new Sheet([std.concat(MC)]) };
  const add = (tab, x) => tabs[tab].rows.push(tabs[tab].rows[0].map(c => x[c] === undefined ? '' : x[c]));
  [['SAB1G', 'traktor', 'Contoh TS No.3'], ['SS2T', 'traktor', 'Contoh TS No.4']].forEach(m => add('LIST_MACHINES', { id: 'M-' + m[0], date: '2026-05-28', estate: 'KWNN', status: 'active', reg_no: m[0], kind: m[1], model: m[2] }));
  if (chits) { tabs.REC_CHITDAY = new Sheet([std.concat(COLS)]); chits.forEach(c => add('REC_CHITDAY', Object.assign({ company: 'PJSB', estate: 'KWNN', keyed_by: 'IMPORT', keyed_at: '2026-12-29 12:40', status: 'active', received_at: '2026-12-29 12:40' }, c))); }
  Object.keys(extra || {}).forEach(k => { tabs[k] = extra[k]; });
  const book = { getName: () => 'E-Book LIVE', getSheetByName: n => tabs[n] || null, getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur' }, mem = {};
  const ctx = { console, Date, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: () => book }, Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
    CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, getProperties: () => ({}) }) }, LockService: {}, ContentService: {}, Logger: { log() {} } };
  vm.createContext(ctx); vm.runInContext(code, ctx); ctx.book_ = () => book;
  return s => JSON.parse(JSON.stringify(vm.runInContext(s, ctx)));
}
const chit = (dd, o) => { const y = new Date('2026-12-' + dd + 'T00:00:00Z'); y.setUTCDate(y.getUTCDate() - 1); const rd = y.toISOString().slice(0, 10); return Object.assign({ id: 'IMP-KWNN-CD-2612' + dd, date: '2026-12-' + dd, rain_date: rd, rain_mm: '0', rain_time: 'hari=' + rd, harvesters: '34', mandors: '6', loaders: '6', loose_fruit: '0', maintenance: '27', general: '8', drivers: '12', working: '93', absent: '10', sick: '0', leave: '0', total: '103', field_mt: '10', ramp_mt: '16', repair_n: '0', repair: '' }, o); };
const R = [chit('01', { rain_mm: '7', rain_time: 'hari=2026-11-30 12-18' }), chit('02', { rain_mm: '30.5' }), chit('03', { rain_mm: '', rain_time: '', held: 'hujan 02/12: chit tulis 32.5 mm, jumlah bulan naik 2.0 mm' }),
  chit('25', { repair_n: '1', repair: 'SS2T' }), chit('26', { repair_n: '', repair: '', working: '', absent: '', held: 'pekerja: tidak diisi | jentera: tidak diisi' }), chit('27', { repair_n: '2', repair: 'SAB1G SS2T' }), chit('28', { repair_n: '3', repair: 'SAB1G SS2T XX9' }),
  Object.assign(chit('02', {}), { id: 'IMP-KWNN-CD-261202-2', replaces: 'IMP-KWNN-CD-261202' }), chit('29', { rain_mm: '10.5', rain_time: 'hari=2026-12-28 12-18@15:30-17:30', repair_n: '3', repair: 'SAB1G SS2T XX9' })];
let run = build(R), c = run("crop_('KWNN', '2026-12')").chit, by = d => c.days.find(x => x.date === d);
check('one row a chit, a corrected chit once (the later one)', c.days.length === 8 && c.days.filter(x => x.date === '2026-12-02').length === 1 && by('2026-12-02').mm === 0, JSON.stringify(c.days.map(x => x.date)));
check('two dates on one chit: the rain of the day before, the rest of the day written', by('2026-12-29').rd === '2026-12-28' && by('2026-12-29').mm === 10.5 && by('2026-12-29').f === 10);
check('a blank is not read (null), never 0; a 0 stays 0; the reason goes with it', by('2026-12-03').mm === null && /32\.5 mm/.test(by('2026-12-03').why) && by('2026-12-26').w === null && by('2026-12-26').n === null && by('2026-12-28').mm === 0);
const rep = Object.fromEntries(c.last.rep.map(x => [x.reg, x]));
check('the newest chit, its machines by name from the list', c.last.date === '2026-12-29' && rep.SAB1G.name === 'Traktor Contoh TS No.3' && rep.XX9.name === '', JSON.stringify(c.last.rep));
check('days under repair run back from the newest chit; a chit with no machine entry does not break the run', rep.SS2T.since === '2026-12-25' && rep.SAB1G.since === '2026-12-27' && rep.XX9.since === '2026-12-28');
check('no names, no phone, no keyer in the answer', !/IMPORT|note|keyed/.test(JSON.stringify(c)));
let n = run("crop_('KWNN', '2026-11')").chit;
check('November: the rain of 30 Nov is on the chit of 1 Dec; no newest chit yet', n.days.length === 1 && n.days[0].rd === '2026-11-30' && n.last === null, JSON.stringify(n));
n = run("crop_('KWNN', '2027-01')").chit;
check('1 January, before the first load: no chit of the month, the newest is still 29 Dec', n.days.length === 0 && n.last.date === '2026-12-29');
check('another estate: its answer has no such part', !('chit' in run("crop_('SSGT', '2026-12')")));
check('an office without the tab: as before', !('chit' in build(null)("crop_('KWNN', '2026-12')")));
check('it makes no chit, muster or day to close', run("history_('KWNN', '2026-12')").days.length === 0);
check('no phone may write the tab, not even the Owner\'s', ['Owner', 'HQ', 'Staff', 'Clerk', 'Manager'].every(r => run("canWrite_({ role: '" + r + "', user_code: 'X', estates: ['KWNN'] }, 'REC_CHITDAY', { estate: 'KWNN' }, [], [])") === false));
