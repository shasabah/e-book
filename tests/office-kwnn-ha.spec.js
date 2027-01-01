// E-Book test (Brief_Muat_Harian_Kawananan v1.0, 29 Dec 2026: "Add workers"): Kawananan's harvesters go on the people
// list as a record (not active), and their days from the bunches book become harvest lines. Made-up names (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), vm = require('vm'), path = require('path');
const code = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
const extra = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'kwnn-ha.gs'), 'utf8');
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
const TABS = { LIST_PEOPLE: ['worker_id', 'name', 'job', 'gang', 'sex', 'mandor', 'active', 'received_at'],
  FH_WORK: ['chit', 'worker_id', 'task_code', 'block', 'lot', 'qty', 'unit', 'bunches', 'confirmed_by', 'confirmed_at', 'note', 'bags', 'machine', 'meter_start', 'meter_end', 'hours', 'received_at'] };
function build() {
  const tabs = {}; Object.keys(TABS).forEach(k => { tabs[k] = new Sheet([std.concat(TABS[k])]); });
  const put = (tab, vals) => { const h = tabs[tab].rows[0]; tabs[tab].rows.push(h.map(c => vals[c] === undefined ? '' : vals[c])); };
  put('LIST_PEOPLE', { id: 'PPL-1', date: '2026-10-20', company: 'SPLT', estate: 'SSGT', keyed_by: 'T-OWN', status: 'active', worker_id: 'SSGTSC260505', name: 'Hamid bin Osman', job: 'Harvester', gang: 'Tuai · Harvest', sex: 'M', mandor: 'N', active: 'Y' });
  put('FH_WORK', { id: 'W-1', date: '2026-12-02', company: 'SPLT', estate: 'SSGT', keyed_by: 'STF-SSGT-01', status: 'active', worker_id: 'SSGTSC260505', task_code: 'HA', block: '01', bunches: 90 });
  const book = { getName: () => 'E-Book LIVE', getSheetByName: n => tabs[n] || null, getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur' };
  const mem = {};
  const ctx = { console, Date, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: () => book }, Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
    CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, getProperties: () => ({}) }) },
    LockService: {}, ContentService: {}, Logger: { log() {} } };
  vm.createContext(ctx); vm.runInContext(code, ctx); ctx.book_ = () => book; vm.runInContext(extra, ctx);
  const rows = tab => { const h = tabs[tab].rows[0]; return tabs[tab].rows.slice(1).map(r => Object.fromEntries(h.map((c, i) => [c, r[i]]))); };
  const run = s => JSON.parse(JSON.stringify(vm.runInContext(s, ctx)));
  return { ctx, tabs, rows, run };
}
let t = build(), o;
check('no data file: nothing, said plainly', t.run('kwnnPeople(true)').error === 'no_data_file' && t.run('kwnnHa(true)').error === 'no_data_file');
t.ctx.KWNN_PEOPLE_ = ['KWNNSC260101|Awang  bin Contoh|Harvester|M', 'KWNNSC260102|Budi Contoh|Harvester|m', 'KWNNSC260103|Citra Contoh|Maintenance|F', 'KWNNSC260104|Dani Contoh|Driver Hitachi|M'];
o = t.run('kwnnPeople()');
check('people, count only: 4 to add, nothing written', o.added === 4 && t.rows('LIST_PEOPLE').length === 1, JSON.stringify(o));
o = t.run('kwnnPeopleWrite()');
let p = t.rows('LIST_PEOPLE').filter(r => r.estate === 'KWNN');
check('people written: PJSB, IMPORT, not active, not a mandor', o.added === 4 && p.length === 4 && p.every(r => r.company === 'PJSB' && r.keyed_by === 'IMPORT' && r.active === 'N' && r.mandor === 'N' && r.status === 'active'));
check('name tidied, sex in capitals, gang from the job', p[0].name === 'Awang bin Contoh' && p[1].sex === 'M' && p[0].gang === 'Tuai · Harvest' && p[2].gang === 'Rawatan · Maintenance' && p[3].gang === 'Pemandu · Driver' && p[0].id === 'PPL-KWNN-IMP-KWNNSC260101');
check('not active, so no chit or muster is asked of them', t.run("peopleOf_(['KWNN'])").people.length === 0);
o = t.run('kwnnPeopleWrite()');
check('a second run adds nothing', o.added === 0 && o.same === 4 && t.rows('LIST_PEOPLE').length === 5);
check('the Sugut worker is untouched', t.rows('LIST_PEOPLE')[0].worker_id === 'SSGTSC260505' && t.rows('LIST_PEOPLE')[0].active === 'Y');
let t2 = build(); t2.ctx.KWNN_PEOPLE_ = ['KWNNSC260101|Awang Contoh|Harvester|M', 'KWNNSC260101|Budi Contoh|Harvester|M', 'SSGTSC260505|Salah Contoh|Harvester|M', 'KWNNSC260105||Harvester|M'];
o = t2.run('kwnnPeopleWrite()');
check('a code twice, another estate\'s code or no name: nothing is written at all', o.error === 'refused' && o.refused.length === 3 && t2.rows('LIST_PEOPLE').length === 1 && !/Contoh/.test(JSON.stringify(o)), JSON.stringify(o));
// harvester days
const HA = [{ month: '2026-12', book: 'PJSB.KWNN FFB BUNCHES Dis 2026', days: { '01': 250, '02': 240, '03': 60 }, rows: ['KWNNSC260101|1|1:150:9,2:92:4B,3:60:1', 'KWNNSC260102|6|1:100:24,2:103:24', 'KWNNSC260102|5|2:45:19'] }];
t.ctx.KWNN_HA_ = HA;
o = t.run('kwnnHa()');
check('days, count only: 6 lines, 550 bunches, nothing written', o.days === 6 && o.bunches === 550 && !o.error && t.rows('FH_WORK').length === 1, JSON.stringify(o));
o = t.run('kwnnHaWrite()');
let w = t.rows('FH_WORK').filter(r => r.estate === 'KWNN');
check('days written as harvest lines, IMPORT, no chit', w.length === 6 && w.every(r => r.task_code === 'HA' && r.keyed_by === 'IMPORT' && r.chit === '' && r.company === 'PJSB'));
check('block as the app writes it (9 → 09, 4B → 04B); phase in the note', w[0].block === '09' && w[1].block === '04B' && w[0].date === '2026-12-01' && w[0].bunches === 150 && /Fasa 1\./.test(w[0].note) && w[0].id === 'IMP-KWNN-HA-KWNNSC260101-261201-09');
check('one man, two phases on one day: two lines', w.filter(r => r.worker_id === 'KWNNSC260102' && r.date === '2026-12-02').length === 2);
o = t.run('kwnnHaWrite()');
check('a second run adds nothing', o.days === 0 && o.same === 6 && o.changed === 0 && t.rows('FH_WORK').length === 7);
check('the Sugut line is untouched', t.rows('FH_WORK')[0].id === 'W-1' && t.rows('FH_WORK')[0].bunches === 90);
t.ctx.KWNN_HA_ = [{ month: '2026-12', days: { '01': 250, '02': 240, '03': 60, '04': 80 }, rows: ['KWNNSC260101|1|1:150:9,2:92:4B,3:60:1,4:80:1', 'KWNNSC260102|6|1:100:24,2:103:24', 'KWNNSC260102|5|2:45:19'] }];
o = t.run('kwnnHaWrite()');
check('the next morning: only the new day', o.days === 1 && o.same === 6 && t.rows('FH_WORK').length === 8, JSON.stringify(o));
t.ctx.KWNN_HA_ = [{ month: '2026-12', days: { '01': 250, '02': 240, '03': 60, '04': 85 }, rows: ['KWNNSC260101|1|1:150:9,2:92:4B,3:60:1,4:85:1', 'KWNNSC260102|6|1:100:24,2:103:24', 'KWNNSC260102|5|2:45:19'] }];
o = t.run('kwnnHaWrite()');
w = t.rows('FH_WORK').filter(r => r.worker_id === 'KWNNSC260101' && r.date === '2026-12-04');
check('the book changes a loaded line: one replacing record, the old row kept', o.changed === 1 && o.days === 0 && w.length === 2 && w[1].replaces === w[0].id && w[1].bunches === 85 && w[0].bunches === 80, JSON.stringify(o));
// count first, and no guessing
let t3 = build(); t3.ctx.KWNN_PEOPLE_ = t.ctx.KWNN_PEOPLE_; t3.run('kwnnPeopleWrite()');
t3.ctx.KWNN_HA_ = [{ month: '2026-12', days: { '01': 260, '02': 240, '03': 60 }, rows: HA[0].rows }];
o = t3.run('kwnnHaWrite()');
check('a day that does not add up: the month is not written', o.error === 'not_written' && o.dayOff.join() === '2026-12-01' && t3.rows('FH_WORK').length === 1, JSON.stringify(o));
t3.ctx.KWNN_HA_ = [{ month: '2026-12', days: { '01': 250 }, rows: ['KWNNSC260101|1|1:150:9', 'KWNNSC269999|6|1:100:24'] }];
o = t3.run('kwnnHaWrite()');
check('a code that is not on the Kawananan list: nothing is written', o.error === 'not_written' && o.notOnList.join() === 'KWNNSC269999' && t3.rows('FH_WORK').length === 1);
t3.ctx.KWNN_HA_ = [{ month: '2026-12', days: { '01': 150 }, rows: ['KWNNSC260101|1|1:150:1,9'] }];
o = t3.run('kwnnHaWrite()');
check('a line with two blocks or none is not loaded as it stands', o.error === 'not_written' && o.badLine >= 1 && t3.rows('FH_WORK').length === 1, JSON.stringify(o));
