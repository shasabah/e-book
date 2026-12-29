// E-Book test (Brief_Muat_Harian_Kawananan v1.0, 29 Dec 2026): Kawananan's lorries are read from HQ's tonnage book in
// Drive and loaded as a record, up to yesterday. Made-up tickets, lorries and names (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), vm = require('vm'), path = require('path');
const code = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
const extra = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'kwnn-harian.gs'), 'utf8');
const pad = n => String(n).padStart(2, '0');
function fmt(d, z, f) { const t = new Date(d.getTime() + 8 * 3600e3); return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => ({ yyyy: t.getUTCFullYear(), MM: pad(t.getUTCMonth() + 1), dd: pad(t.getUTCDate()), HH: pad(t.getUTCHours()), mm: pad(t.getUTCMinutes()), ss: pad(t.getUTCSeconds()) })[k]); }
const std = ['id', 'date', 'company', 'estate', 'keyed_by', 'keyed_at', 'phone', 'status', 'replaces'];
const cell = v => typeof v === 'string' && v[0] === "'" ? v.slice(1) : v;
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.getRange = function (r, c, nr, nc) {
  const s = this;
  return {
    getValues: () => s.rows.slice(r - 1, r - 1 + (nr || 1)).map(x => { const y = x.slice(c - 1, c - 1 + (nc || 1)); while (y.length < (nc || 1)) y.push(''); return y; }),
    setValues: vals => { vals.forEach((row, i) => { s.rows[r - 1 + i] = row.map(cell); }); },
    setValue: v => { s.rows.forEach((x, i) => { if (i === r - 1) x[c - 1] = cell(v); else while (x.length < c) x.push(''); }); }
  };
};
const TK = ['ticket_no', 'trip', 'mill', 'do_no', 'lorry', 'driver', 'time', 'first_kg', 'second_kg', 'deduct_kg', 'nett_kg', 'nett_mt', 'bunches', 'mill_bunches', 'abw_kg', 'rej_ur', 'rej_emp', 'rej_rott', 'rej_mt', 'note', 'received_at', 'lorry_bunches'];
// The tonnage book, as HQ keeps it: a title, a header row, one line a lorry, then empty numbered lines and a summary.
const HEAD = ['No', 'Ticket No.', 'Date', 'Time', 'Collecting Centre', 'DO NO.', 'PH', ' Block ', 'Lorry No.', 'Driver', '1st Weight (MT)', '2nd Weight (MT)', 'Nett Weight (MT)', 'Todate Tonnage', 'Est. Reject', 'UR', 'EMP', 'ROTT', 'Total Rejected'];
function tonTab(lines) {
  const v = [['SYARIKAT CONTOH'], ['FFB DELIVERY FOR THE MONTH OF DECEMBER 2026'], [], ['', 'ESTATE', '', '', '', 'TARGET', '1,000', '', '', 'ABW', '15.38'], HEAD.slice()];
  let to = 0;
  lines.forEach((l, i) => { to = l.todate === undefined ? Math.round((to + l.nett) * 100) / 100 : l.todate; v.push([String(i + 1), l.tk, l.date, l.time || '10.05', l.mill || 'BOUSTEAD', l.do || String(7000 + i), l.ph === undefined ? '1' : l.ph, l.block === undefined ? '4A' : l.block, l.lorry || 'SAB 1234 X', l.driver || 'PEMANDU SATU', String(l.first === undefined ? Math.round(l.nett * 1000) + 12000 : l.first), '12000', l.nett.toFixed(2), to.toFixed(2), ' 0.10 ', l.ur || '0', l.emp || '0', '0', '0']); });
  v.push([String(lines.length + 1), '', '', '', '', '', '', '', '', '', '', '', '0.00', to.toFixed(2)]);
  v.push(['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', 'Grand Total', '99.99']);
  return v;
}
function build(lines, today) {
  const tabs = { FH_TICKET: new Sheet([std.concat(TK)]), LIST_BUDGET: new Sheet([std.concat(['month', 'budget_mt', 'abw_kg', 'work_days', 'note', 'received_at'])]) };
  const put = vals => { const h = tabs.FH_TICKET.rows[0]; tabs.FH_TICKET.rows.push(h.map(c => vals[c] === undefined ? '' : vals[c])); };
  put({ id: 'TK-SSGT-1', date: '2026-12-02', company: 'SPLT', estate: 'SSGT', keyed_by: 'SSGT-C01', status: 'active', ticket_no: '900001', nett_mt: 12.5, mill: 'Fortuna' });
  put({ id: 'IMP-KWNN-TK-800001', date: '2026-11-30', company: 'PJSB', estate: 'KWNN', keyed_by: 'IMPORT', status: 'active', ticket_no: '800001', nett_mt: 10, mill: 'Boustead (BOU)' });
  const book = { getName: () => 'E-Book LIVE', getSheetByName: n => tabs[n] || null, getSpreadsheetTimeZone: () => 'Asia/Kuala_Lumpur' };
  const src = { v: tonTab(lines) };
  const ton = { getSheetByName: n => n === 'Dec' ? { getDataRange: () => ({ getDisplayValues: () => src.v }) } : null };
  const mem = {}, props = {};
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(today + 'T02:30:00Z'); } static now() { return new Date(today + 'T02:30:00Z').getTime(); } }
  const ctx = { console, Date: FakeDate, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: id => id === '1ZvjBJ3zQkJsijJkXeOPJxLxOH8QJ7BGR5plY7xqo9Og' ? ton : book },
    Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' }, CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, getProperties: () => props }) }, LockService: {}, ContentService: {}, Logger: { log() {} } };
  vm.createContext(ctx); vm.runInContext(code, ctx); ctx.book_ = () => book; vm.runInContext(extra, ctx);
  const rows = () => { const h = tabs.FH_TICKET.rows[0]; return tabs.FH_TICKET.rows.slice(1).map(r => Object.fromEntries(h.map((c, i) => [c, r[i]]))); };
  return { ctx, tabs, src, rows, run: (w, up) => JSON.parse(JSON.stringify(vm.runInContext('kwnnHarian(' + (w ? 'true' : 'false') + (up ? ",'" + up + "'" : '') + ')', ctx))) };
}
const L = [
  { tk: '500001', date: '02.12.2026', nett: 9.7, time: '16.37', ph: '1', block: '9', ur: '16', emp: '7' },
  { tk: '500002', date: '03.12.2026', nett: 13.02, time: '17.4', ph: '6', block: '24', mill: 'SKCC' },
  { tk: '500003', date: '03.12.2026', nett: 14.66, ph: '2', block: '8' },
  { tk: '500004', date: '04.12.2026', nett: 11.72, ph: '4', block: '14' },
  { tk: '500005', date: '05.12.2026', nett: 10.23, ph: '5', block: '19' }
];
// 1. count only writes nothing; the write loads up to yesterday; a second run adds nothing
let t = build(L, '2026-12-05');
let o = t.run(false);
check('count only: 4 lorries up to yesterday (4 Dec), 49.10 MT, nothing written', o.tickets === 4 && o.mt === 49.1 && o.later === 1 && o.upTo === '2026-12-04' && t.rows().length === 2, JSON.stringify(o));
o = t.run(true);
let k = t.rows().filter(r => r.estate === 'KWNN' && r.date >= '2026-12-01');
check('write: 4 rows, IMPORT, PJSB, active', o.tickets === 4 && k.length === 4 && k.every(r => r.keyed_by === 'IMPORT' && r.company === 'PJSB' && r.status === 'active' && r.phone === ''));
const a = k.find(r => String(r.ticket_no) === '500001'), b = k.find(r => String(r.ticket_no) === '500002');
check('a line as the book has it: date, kilos, tonnes, rejects, time', a.id === 'IMP-KWNN-TK-500001' && a.date === '2026-12-02' && a.first_kg === 21700 && a.second_kg === 12000 && a.nett_kg === 9700 && a.nett_mt === 9.7 && a.rej_ur === 16 && a.rej_emp === 7 && a.time === '16:37', JSON.stringify(a));
check('"17.4" in the book is 17:40; the mill takes the name of the earlier load', b.time === '17:40' && b.mill === 'Sri Kamusan CC (SKCC)' && a.mill === 'Boustead (BOU)');
check('phase and block are in the note; no DN, no trip', /Fasa 6, blok 24\./.test(b.note) && /Data harian Drive/.test(b.note) && b.trip === '');
check('lorry number without spaces', a.lorry === 'SAB1234X');
o = t.run(true);
check('a second run adds nothing', o.tickets === 0 && o.same === 4 && o.changed === 0 && t.rows().length === 6, JSON.stringify(o));
check('the other estate and the November row are untouched', t.rows()[0].id === 'TK-SSGT-1' && t.rows()[0].nett_mt === 12.5 && t.rows()[1].id === 'IMP-KWNN-TK-800001');
// 2. the next morning: only the new day
t = build(L, '2026-12-05'); t.run(true);
let t2 = build(L, '2026-12-06'); t2.tabs.FH_TICKET.rows = t.tabs.FH_TICKET.rows; o = t2.run(true);
check('next morning: 1 new lorry, the 4 already in are skipped', o.tickets === 1 && o.same === 4 && o.last === '2026-12-05' && t2.rows().length === 7, JSON.stringify(o));
// 3. the book changes a loaded line: a new record that replaces the old one (Rule 4 of the Rule Book)
const L2 = L.map(x => Object.assign({}, x)); L2[3].nett = 11.27;
let t3 = build(L2, '2026-12-06'); t3.tabs.FH_TICKET.rows = t2.tabs.FH_TICKET.rows; o = t3.run(true);
const rep = t3.rows().filter(r => String(r.ticket_no) === '500004');
check('a changed line: one replacing record, the old row kept', o.changed === 1 && o.tickets === 0 && rep.length === 2 && rep[1].replaces === 'IMP-KWNN-TK-500004' && rep[1].nett_mt === 11.27 && rep[0].nett_mt === 11.72 && /Pembetulan/.test(rep[1].note), JSON.stringify(o));
const st = JSON.parse(JSON.stringify(vm.runInContext("(function(){ROWS_MEMO_=null;return standingRows_('FH_TICKET','KWNN').filter(function(r){return String(r.ticket_no)==='500004';});})()", t3.ctx)));
check('only the new record stands', st.length === 1 && Number(st[0].nett_mt) === 11.27, JSON.stringify(st.map(r => [r.id, r.nett_mt, r.status])));
o = t3.run(true);
check('and it is not replaced again', o.changed === 0 && o.same === 5, JSON.stringify(o));
// 4. no guessing
const bad = [
  { tk: '600001', date: '02.12.2026', nett: 9.7 },
  { tk: '600002', date: '03.12.2026', nett: 10.0 }, { tk: '600002', date: '03.12.2026', nett: 11.0 },   // one number twice
  { tk: '600003', date: '04.12.2026', nett: 12.0, first: 30000 },                                        // weights do not add up
  { tk: '600004', date: '04.12.2026', nett: 8.0, block: '' },                                            // no block
  { tk: '900001', date: '04.12.2026', nett: 7.0 },                                                       // a Sugut ticket number
  { tk: '600005', date: '04.12.2026', nett: 6.0 }
];
t = build(bad, '2026-12-05'); o = t.run(true);
const why = Object.fromEntries(o.held.map(h => [h.ticket + '@' + h.row, h.why]));
check('held: twice, weights, no block, another estate; the good lines load', o.tickets === 2 && o.held.length === 5 && o.mt === 15.7 && t.rows().length === 4, JSON.stringify(o));
check('each held line says why', o.held.filter(h => /dua kali/.test(h.why)).length === 2 && o.held.some(h => /berat/.test(h.why)) && o.held.some(h => /fasa atau blok/.test(h.why)) && o.held.some(h => /SSGT/.test(h.why)));
check('a held line carries no name', !/PEMANDU/.test(JSON.stringify(o)));
// 5. count first: the book's own to-date does not add up on one day, so that day waits
const off = L.map(x => Object.assign({}, x)); off[2].todate = 40.0;   // 3 Dec: should read 37.38
t = build(off, '2026-12-06'); o = t.run(true);
check('a day whose to-date does not add up is held whole; the other days load', o.dayHeld.join() === '2026-12-03' && o.tickets === 3 && t.rows().filter(r => r.date === '2026-12-03').length === 0, JSON.stringify(o));
// 6. the tab still holds another year, or is missing
t = build(L.map(x => Object.assign({}, x, { date: x.date.replace('2026', '2025') })), '2026-12-05'); o = t.run(true);
check('a tab holding another year is not loaded', o.error === 'tab_is_another_month' && t.rows().length === 2, JSON.stringify(o));
t = build(L, '2026-11-05'); o = t.run(true);
check('no tab for the month: nothing, said plainly', o.error === 'no_tab' && t.rows().length === 2);
t = build(L, '2026-12-05'); t.src.v[4][1] = 'Tiket'; o = t.run(true);
check('a book whose header changed is not guessed', o.error === 'no_header' && t.rows().length === 2);
// 8. the month's target, from the book's own TARGET figure
t = build(L, '2026-12-05');
const bud = () => { const h = t.tabs.LIST_BUDGET.rows[0]; return t.tabs.LIST_BUDGET.rows.slice(1).map(r => Object.fromEntries(h.map((c, i) => [c, r[i]]))); };
o = t.run(false);
check('target, count only: read from the book (1,000), nothing written', o.target === 1000 && o.budget === 'new' && bud().length === 0, JSON.stringify(o));
o = t.run(true);
check('target written once on the budget list: KWNN, PJSB, the month, ABW from the book', o.budget === 'new' && bud().length === 1 && bud()[0].estate === 'KWNN' && bud()[0].company === 'PJSB' && bud()[0].month === '2026-12' && bud()[0].budget_mt === 1000 && bud()[0].abw_kg === 15.38 && bud()[0].keyed_by === 'IMPORT', JSON.stringify(bud()));
check('the office gives it as the month\'s budget', JSON.parse(JSON.stringify(vm.runInContext("(function(){ROWS_MEMO_=null;return budgetFor_('KWNN','2026-12',null);})()", t.ctx))).mt === 1000);
o = t.run(true);
check('a second run does not add it again', o.budget === 'same' && bud().length === 1);
t.src.v[3][6] = '1,244'; o = t.run(true);
check('the book changes the target: a new line replaces the old one', o.budget === 'changed' && bud().length === 2 && bud()[1].replaces === bud()[0].id && bud()[1].budget_mt === 1244 && JSON.parse(JSON.stringify(vm.runInContext("(function(){ROWS_MEMO_=null;return budgetFor_('KWNN','2026-12',null);})()", t.ctx))).mt === 1244, JSON.stringify(o));
t = build(L, '2026-12-05'); t.src.v[3][6] = ''; o = t.run(true);
check('no target in the book: none is made up', o.target === null && o.budget === '' && t.tabs.LIST_BUDGET.rows.length === 1 && o.tickets === 4);

// 9. the book corrects a ticket number after the lorry was loaded (28 Dec 2026): one lorry stays one lorry
const total = x => Math.round(JSON.parse(JSON.stringify(vm.runInContext("(function(){ROWS_MEMO_=null;return standingRows_('FH_TICKET','KWNN');})()", x.ctx))).reduce((a, r) => a + Number(r.nett_mt), 0) * 100) / 100;
const renum = L.map(x => Object.assign({}, x)); renum[2].tk = '699999';
t = build(L, '2026-12-05'); t.run(true); const mt0 = total(t), n0 = t.rows().length;
let t9 = build(renum, '2026-12-05'); t9.tabs.FH_TICKET.rows = t.tabs.FH_TICKET.rows.map(r => r.slice()); o = t9.run(true);
check('a corrected ticket number replaces the first record; the tonnes stay the same', o.tickets === 0 && o.changed === 1 && o.removed === 0 && t9.rows().length === n0 + 1 && total(t9) === mt0, JSON.stringify(o));
o = t9.run(true);
check('and a second run changes nothing', o.changed + o.tickets + o.removed === 0 && total(t9) === mt0, JSON.stringify(o));
// both numbers already in, as in the real book: the wrong one goes out by a "removed" row
t9 = build(renum, '2026-12-05'); t9.tabs.FH_TICKET.rows = t.tabs.FH_TICKET.rows.map(r => r.slice());
{ const h = t9.tabs.FH_TICKET.rows[0], src = t9.tabs.FH_TICKET.rows.find(r => String(r[h.indexOf('ticket_no')]).replace(/^'/, '') === String(L[2].tk)), c = src.slice(); c[h.indexOf('ticket_no')] = '699999'; c[h.indexOf('id')] = 'IMP-KWNN-TK-699999'; t9.tabs.FH_TICKET.rows.push(c); }
check('(the lorry stands twice before)', total(t9) > mt0);
o = t9.run(false);
check('both in: count only says one to take out, nothing written', o.removed === 1 && o.tickets === 0 && total(t9) > mt0, JSON.stringify(o));
o = t9.run(true);
check('both in: the wrong one is out, no row is deleted, the tonnes are right', o.removed === 1 && total(t9) === mt0 && t9.rows().some(r => r.status === 'removed'), JSON.stringify(o));
o = t9.run(true);
check('and not taken out again', o.removed === 0 && total(t9) === mt0, JSON.stringify(o));
