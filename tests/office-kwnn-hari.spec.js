// E-Book test (Brief_Kawananan_Hari_Penuai v1.0, signed 29 Dec 2026): the harvester day marks of Kawananan's bunches book,
// loaded as a record, and what the office answers with them. Made-up names (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), vm = require('vm'), path = require('path');
const code = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
const extra = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'kwnn-ha.gs'), 'utf8') + '\n' + fs.readFileSync(path.resolve(__dirname, '..', 'server', 'kwnn-hari.gs'), 'utf8');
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
  const book = { getName: () => 'E-Book LIVE', getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = Object.assign(new Sheet([]), { appendRow(r) { this.rows.push(r.slice()); } })), getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur' };
  const mem = {};
  const ctx = { console, Date, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: () => book }, Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
    CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, getProperties: () => ({}) }) },
    LockService: {}, ContentService: {}, Logger: { log() {} } };
  vm.createContext(ctx); vm.runInContext(code, ctx); ctx.book_ = () => book; vm.runInContext(extra, ctx);
  const rows = tab => { const h = tabs[tab].rows[0]; return tabs[tab].rows.slice(1).map(r => Object.fromEntries(h.map((c, i) => [c, r[i]]))); };
  const run = s => JSON.parse(JSON.stringify(vm.runInContext(s, ctx)));
  return { ctx, tabs, rows, run };
}

let t = build(), o; const T = 'REC_HARVDAY';
check('no data file: nothing, said plainly', t.run('kwnnHari(true)').error === 'no_data_file');
t.ctx.KWNN_PEOPLE_ = ['KWNNSC260101|Awang Contoh|Harvester|M', 'KWNNSC260102|Budi Contoh|Harvester|M', 'KWNNSC260103|Citra Contoh|Harvester|M']; t.run('kwnnPeopleWrite()');
t.ctx.KWNN_HA_ = [{ month: '2026-12', days: { '01': 150 }, rows: ['KWNNSC260101|1|1:150:9'] }]; t.run('kwnnHaWrite()');
const before = JSON.stringify(t.run("crop_('KWNN', '2026-12')").rec || null), sugut0 = JSON.stringify(Object.assign(t.run("crop_('SSGT', '2026-12')"), { at: '' }));
// 5 names in the book, one of them with no usable code. Day 1: 1 harvested, A, RD, A (no code), 1 not marked. Day 2: PR, LD, OT, 2 not marked.
const D1 = [5, 1, 2, 1, 0, 0, 0, 0, 0, 1], D2 = [5, 0, 0, 0, 1, 1, 0, 0, 1, 2];
const data = (o = {}) => [Object.assign({ month: '2026-12', days: { '01': D1, '02': D2 }, held: { '01': [2, 180, 'BLOK:1:80 KOD2:1:100'], '02': [0, 0, ''] }, nocode: { '01': 1 }, rows: ['KWNNSC260102|1|1:A,2:PR', 'KWNNSC260103|2|1:RD,2:LD', 'KWNNSC260101|1|2:OT'] }, o)];
t.ctx.KWNN_DAY_ = data();
o = t.run('kwnnHari()');
check('count only: 5 marks, 2 days, nothing written, no tab made', o.marks === 5 && o.days === 2 && o.held === 2 && o.heldBunches === 180 && !o.error && !o.dayOff.length && !t.tabs[T], JSON.stringify(o));
o = t.run('kwnnHariWrite()');
let r = t.rows(T);
check('written: 5 mark rows and 2 day rows, KWNN, PJSB, IMPORT', r.length === 7 && r.filter(x => x.kind === 'M').length === 5 && r.every(x => x.estate === 'KWNN' && x.company === 'PJSB' && x.keyed_by === 'IMPORT' && x.status === 'active'));
check('the phase is kept, no name is written', r[0].phase === '1' && !/Contoh/.test(JSON.stringify(r)));
o = t.run('kwnnHariWrite()');
check('a second run adds nothing', o.marks === 0 && o.days === 0 && o.changed === 0 && o.removed === 0 && o.same === 7 && t.rows(T).length === 7, JSON.stringify(o));
let c = t.run("crop_('KWNN', '2026-12')");
check('the answer: the two days with their counts', c.rec && c.rec.days.length === 2 && c.rec.days[0].total === 5 && c.rec.days[0].ha === 1 && c.rec.days[0].a === 2 && c.rec.days[0].nm === 1, JSON.stringify(c.rec));
check('the answer: held lines with the reasons', c.rec.held.lines === 2 && c.rec.held.bunches === 180 && c.rec.held.why.KOD2[1] === 100 && c.rec.held.why.BLOK[0] === 1);
check('the answer: marks by man', c.rec.men.length === 3 && c.rec.men.find(m => m.id === 'KWNNSC260102').days[2] === 'PR');
check('before the load there was no such part, and bunches are as before', before === 'null' && c.harvesters.length === 1 && c.harvesters[0].days[1] === 150);
check('Sugut\'s answer is exactly as before', JSON.stringify(Object.assign(t.run("crop_('SSGT', '2026-12')"), { at: '' })) === sugut0 && !/rec/.test(Object.keys(JSON.parse(sugut0)).join()));
check('another month: no such part', !t.run("crop_('KWNN', '2026-11')").rec);
// changes in the book
t.ctx.KWNN_DAY_ = data({ days: { '01': D1, '02': [5, 1, 0, 1, 0, 1, 0, 0, 0, 2] }, rows: ['KWNNSC260102|1|1:A,2:RD', 'KWNNSC260103|2|1:RD,2:LD'], held: { '01': [0, 0, ''], '02': [0, 0, ''] } });
o = t.run('kwnnHariWrite()'); r = t.rows(T); c = t.run("crop_('KWNN', '2026-12')");
check('a changed mark, a changed day and held lines fixed: replacing rows, the old ones kept', o.changed === 3 && o.removed === 1 && r.length === 11 && r.filter(x => x.replaces).length === 4, JSON.stringify(o));
check('the held line is gone by itself; the new mark shows; the mark taken away does not', c.rec.held.lines === 0 && c.rec.men.find(m => m.id === 'KWNNSC260102').days[2] === 'RD' && !c.rec.men.some(m => m.id === 'KWNNSC260101'), JSON.stringify(c.rec));
o = t.run('kwnnHariWrite()');
check('and again: nothing more', o.changed + o.removed + o.marks + o.days === 0, JSON.stringify(o));
// count first
let u = build(); u.ctx.KWNN_PEOPLE_ = t.ctx.KWNN_PEOPLE_; u.run('kwnnPeopleWrite()');
u.ctx.KWNN_DAY_ = data({ days: { '01': [5, 1, 2, 1, 0, 0, 0, 0, 0, 0], '02': D2 } });
o = u.run('kwnnHariWrite()');
check('a day that does not add up to the number of harvesters: that day is not loaded, the other is', o.dayOff.join() === '2026-12-01' && u.rows(T).length === 4 && u.rows(T).every(x => x.date === '2026-12-02'), JSON.stringify(o));
u = build(); u.ctx.KWNN_PEOPLE_ = t.ctx.KWNN_PEOPLE_; u.run('kwnnPeopleWrite()'); u.ctx.KWNN_DAY_ = data({ nocode: {} });
check('a mark not accounted for: that day is not loaded', u.run('kwnnHari()').dayOff.join() === '2026-12-01');
u.ctx.KWNN_DAY_ = data({ rows: ['KWNNSC269999|1|1:A'] }); o = u.run('kwnnHariWrite()');
check('a code not on the list: nothing is written', o.error === 'not_written' && !u.tabs[T]);
u.ctx.KWNN_DAY_ = data({ rows: ['KWNNSC260102|1|1:X'] }); o = u.run('kwnnHariWrite()');
check('a mark the file may not hold: nothing is written', o.error === 'not_written' && o.badLine === 1 && !u.tabs[T]);
check('no phone may write this tab, not even the Owner\'s', ['Owner', 'HQ', 'Staff', 'Clerk', 'Manager'].every(role => t.run("canWrite_({ role: '" + role + "', user_code: 'X', estates: ['KWNN'] }, 'REC_HARVDAY', { estate: 'KWNN' })") === false));

// ---- every month's target with the crop answer (Brief_Tan_Ikut_Ladang v1.0) ----
{ const v = build(), put = (tab, x) => { const sh = v.tabs[tab], h = sh.rows[0]; sh.rows.push(h.map(c => x[c] === undefined ? '' : x[c])); };
  v.tabs.LIST_BUDGET = new Sheet([std.concat(['month', 'budget_mt', 'abw_kg', 'work_days', 'note', 'received_at'])]);
  const bg = (id, est, co, m, mt, rp) => put('LIST_BUDGET', { id, date: '2026-12-01', company: co, estate: est, status: 'active', replaces: rp || '', month: m, budget_mt: mt });
  bg('A1', 'SSGT', 'SPLT', '2026-01', 180); bg('A2', 'SSGT', 'SPLT', '2026-01', 166, 'A1'); bg('A3', 'SSGT', 'SPLT', '2026-12', 180); bg('A4', 'SSGT', 'SPLT', '2027-01', 999);
  bg('P1', 'PTAN', 'SPLT', '2026-12', 275); bg('P2', 'PTAN', 'PJSB', '2026-12', 52); bg('P3', 'PTAN', '43AC', '2026-12', 44);
  const c1 = v.run("crop_('SSGT', '2026-12')"), c2 = v.run("crop_('PTAN', '2026-12')");
  check('targets of the year: a replaced target counts once, another year and a month with none are left out', JSON.stringify(c1.targets) === '{"2026-01":166,"2026-12":180}', JSON.stringify(c1.targets));
  check('and the month\'s own budget is as before', c1.budget.mt === 180);
  check('the Paitan group: each area its own targets', c2.targets['2026-12'] === 275 && c2.areas.PJSB.targets['2026-12'] === 52 && c2.areas['43AC'].targets['2026-12'] === 44, JSON.stringify(Object.keys(c2.areas || {}))); }
// ---- the tool that reads the book (made-up book) ----
const cp = require('child_process'), os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kwnn-'));
const py = `
import openpyxl, sys
b = openpyxl.Workbook(); w = b.active; w.title = 'Phase 01'; w2 = b.create_sheet('Phase 02')
def tab(ws, men):
    ws.cell(1, 1).value = 'BUNCHES RECORD ( DECEMBER 2026 )'; ws.cell(3, 1).value = 'NO'; ws.cell(3, 2).value = 'NAME'
    for d in range(1, 5): ws.cell(3, 2 + d).value = d
    r = 4
    for i, (n, cells) in enumerate(men):
        ws.cell(r, 1).value = i + 1; ws.cell(r, 2).value = n; ws.cell(r + 1, 2).value = 'BLOCK'; ws.cell(r + 2, 2).value = 'TASK'
        for d, v in enumerate(cells):
            if v is not None: ws.cell(r, 3 + d).value = v
            if isinstance(v, int): ws.cell(r + 1, 3 + d).value = 9
        r += 3
tab(w, [('AWANG CONTOH', [150, 'A', None, None]), ('BUDI CONTOH', ['a ', 'LOADING', 'Hantar surat', None]), ('TIADA NAMA', [80, 'S', None, None])])
tab(w2, [('AWANG CONTOH', [None, 60, 'RD', None])])
b.save(sys.argv[1] + '/b.xlsx')
k = openpyxl.Workbook(); s = k.active; s.title = 'DEC26'; s.append(['NO', 'NAME', 'JOB', 'CODE', 'SEX', 'PHASE'])
s.append([1, 'Awang Contoh', 'Harvester', 'KWNNSC260101', 'M', 1]); s.append([2, 'Budi Contoh', 'Harvester', 'KWNNSC260102', 'M', 1])
k.save(sys.argv[1] + '/w.xlsx')
`;
fs.writeFileSync(path.join(dir, 'mk.py'), py); let ok = true, res = {};
try {
  cp.execFileSync('python3', [path.join(dir, 'mk.py'), dir]);
  const raw = cp.execFileSync('python3', ['-I', path.resolve(__dirname, '..', 'tools', 'kwnn_bunches.py'), dir + '/b.xlsx', dir + '/w.xlsx', '2026-12', '4', dir + '/out']).toString();
  res = JSON.parse(raw.split('\n').find(l => l[0] === '{'));
  const cx = {}; vm.createContext(cx); vm.runInContext(fs.readFileSync(dir + '/out/kwnn-data.gs', 'utf8'), cx); res.day = JSON.parse(JSON.stringify(cx.KWNN_DAY_[0]));
} catch (e) { ok = false; console.log(String(e).slice(0, 400)); }
check('the tool: 3 names; day 1 = 2 harvested, 1 absent', ok && res.men === 3 && res.day.days['01'].join() === '3,2,1,0,0,0,0,0,0,0', JSON.stringify(res.day));
check('a man in two phases is one man: bunches in one phase win over A in the other', ok && res.day.days['02'].join() === '3,1,0,0,0,1,0,1,0,0' && !/2:A/.test(res.day.rows.join()));
check('an empty cell is "not marked", never absent; unknown text is "other"', ok && res.day.days['03'].join() === '3,0,0,1,0,0,0,0,1,1');
check('a day nobody has filled in yet is not a day', ok && !res.day.days['04']);
check('a man not on the list: his mark is counted without a code, his bunches are held', ok && res.day.nocode['02'] === 1 && res.day.held['01'].join() === '1,80,NAMA:1:80');
t = build(); t.ctx.KWNN_PEOPLE_ = ['KWNNSC260101|Awang Contoh|Harvester|M', 'KWNNSC260102|Budi Contoh|Harvester|M']; t.run('kwnnPeopleWrite()'); t.ctx.KWNN_DAY_ = [res.day];
o = t.run('kwnnHariWrite()');
check('what the tool writes, the office loads as it stands', ok && !o.error && !o.dayOff.length && o.days === 3, JSON.stringify(o));
