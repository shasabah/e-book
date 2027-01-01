// E-Book test: Kad skor · Prestasi saya, the office side (read 'score'). Brief_Semakan_Harian_Mingguan_Bulanan v1.0, M4;
// sample agreed by YC Lee 25 Dec 2026, 7:25 am. Who gets whose score, what counts, what is not counted and why, the sums;
// and that it writes nothing and changes no other answer. Made-up people and numbers only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), vm = require('vm'), path = require('path');
const code = fs.readFileSync(path.resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');
const pad = n => String(n).padStart(2, '0');
let NOW = null;
function fmt(d, z, f) { const t = new Date(d.getTime() + 8 * 3600e3); return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => ({ yyyy: t.getUTCFullYear(), MM: pad(t.getUTCMonth() + 1), dd: pad(t.getUTCDate()), HH: pad(t.getUTCHours()), mm: pad(t.getUTCMinutes()), ss: pad(t.getUTCSeconds()) })[k]); }
// A sheet that can only be read: any write (appendRow, setValues, setValue) stops the test.
let writes = 0;
function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows[0].length; };
Sheet.prototype.appendRow = function () { writes++; };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; return { setValue: () => { writes++; }, setValues: () => { writes++; }, getValues: () => s.rows.slice(r - 1, r - 1 + nr).map(x => { const y = x.slice(c - 1, c - 1 + nc); while (y.length < nc) y.push(''); return y; }) }; };
const STD = ['id', 'date', 'company', 'estate', 'keyed_by', 'keyed_at', 'phone', 'status', 'replaces', 'received_at'];
const COLS = { FH_CHIT: ['chit', 'confirmed_at', 'note'], FH_MUSTER: ['chit', 'worker_id', 'task_code', 'muster', 'block', 'lots'], FH_PLAN: ['chit', 'worker_id', 'task_code', 'muster', 'block', 'note'],
  FH_WORK: ['chit', 'worker_id', 'task_code', 'block', 'lot', 'bunches'], FH_JOBDAY: ['chit', 'task_code', 'block', 'progress'], FH_COLLECT: ['block', 'lot', 'bunches', 'cleared'],
  FH_DISPATCH: ['bunches', 'lorry', 'mill', 'block', 'trip', 'dn_no', 'ramp_cleared'], FH_TICKET: ['ticket_no', 'trip', 'nett_mt', 'bunches', 'abw_kg'], FH_DAYCLOSE: ['chit', 'kind', 'closed_by', 'closed_at', 'note', 'rain_reason'],
  FH_ALERT: ['chit', 'kind', 'block', 'lot', 'detail', 'staff_note', 'direction', 'direction_by', 'ref', 'due'], WORKER_LOG: ['worker_id', 'name', 'kind', 'day', 'note'] };
const next = d => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
let nid = 0;
function env(o) {
  const rows = {}; Object.keys(COLS).forEach(k => { rows[k] = []; });
  // add(tab, estate, date, by, keyed_at, extra): one row, as the phone sends it
  const add = (tab, e, d, by, at, x) => { x = x || {}; const r = Object.assign({ id: 'r' + (++nid), date: d, company: 'SPLT', estate: e, keyed_by: by, keyed_at: at, phone: 'P13', status: 'active', replaces: '', received_at: at }, x); rows[tab].push(r); return r.id; };
  // one good day at an estate with one staff: chit, work, fruit to the ramp the same day, a lorry with its DN, close
  const day = (e, d, s, q) => { q = q || {}; const lot = '1-' + Number(d.slice(8)), m = 'MC-' + e + '-' + d;
    if (q.chit !== null) { add('FH_CHIT', e, d, s, q.chit || d + ' 06:10', { chit: m, confirmed_at: d + ' 06:10' }); add('FH_MUSTER', e, d, s, d + ' 06:10', { chit: m, worker_id: 'H1', task_code: 'HA', muster: 'H' }); }
    if (q.kerja !== null) add('FH_WORK', e, d, q.kby || s, q.kerja || d + ' 15:00', { chit: m, worker_id: 'H1', task_code: 'HA', block: '01', lot, bunches: 100 });
    if (q.ramp !== null) add('FH_COLLECT', e, q.ramp || d, s, (q.ramp || d) + ' 16:00', { block: '01', lot, bunches: q.rampN || 100, cleared: q.rampN ? '' : 'Y' });
    if (q.tutup !== null) add('FH_DAYCLOSE', e, d, s, q.tutup || d + ' 17:00', { chit: m, kind: 'close', closed_by: s, closed_at: q.tutup || d + ' 17:00' });
    if (q.dn) { add('FH_DISPATCH', e, d, q.dnby || s, q.dn, { bunches: 100, block: '01', trip: 'T-' + e + d, dn_no: '9', received_at: q.dngot || q.dn }); if (q.tiket) add('FH_TICKET', e, d, q.tby || 'CLK-1', q.tiket, { ticket_no: 'K' + e + d, trip: 'T-' + e + d, nett_mt: 2, bunches: 100, abw_kg: 20 }); } };
  o.build(add, day, rows);
  const tabs = {};
  Object.keys(COLS).forEach(k => { const h = STD.concat(COLS[k]); tabs[k] = new Sheet([h].concat(rows[k].map(r => h.map(c => r[c] === undefined ? '' : r[c])))); });
  tabs.USERS = new Sheet([['user_code', 'name', 'role', 'estates', 'key_hash', 'status', 'added_at', 'phones', 'position'],
    ['STF-1', 'Adi Contoh', 'Staff', 'SSGT', 'x', 'active'], ['STF-2', 'Budi Contoh', 'Staff', 'PTAN', 'x', 'active'], ['STF-3', 'Dani Contoh', 'Staff', 'MELU', 'x', 'active'],
    ['CLK-1', 'Eka Contoh', 'Clerk', 'SSGT,PTAN', 'x', 'active'], ['CLK-2', 'Fira Contoh', 'Clerk', 'MELU', 'x', 'active'], ['MGR-1', 'Encik Gani', 'Manager', 'SSGT,PTAN', 'x', 'active'],
    ['HQ-1', 'Hana Contoh', 'HQ', 'SSGT,PTAN,MELU', 'x', 'active'], ['OWN-1', 'Pemilik', 'Owner', 'SSGT,PTAN,MELU', 'x', 'active'], ['L-STF-1', 'Latihan Staf', 'Staff', 'SSGT', 'x', 'active'], ['STF-0', 'Staf Lama', 'Staff', 'SSGT', 'x', 'off']]);
  const book = { getSheetByName: n => tabs[n] || null }, mem = {}, ALL = ['SSGT', 'PTAN', 'MELU'];
  const props = Object.assign({ DAYCLOSE_FROM: '2026-11-01', SWITCHES: JSON.stringify(Object.assign({ testModeOff: true, live: { 'field-harvest': ALL, 'baru:skor': o.on || ALL } }, o.sw || {})) }, o.props || {});
  const RD = Date; function FD(...a) { return a.length ? new RD(...a) : new RD(NOW.getTime()); }
  FD.now = () => NOW.getTime(); FD.UTC = RD.UTC; FD.parse = RD.parse; FD.prototype = RD.prototype;
  const ctx = { console, Date: FD, Utilities: { formatDate: fmt }, SpreadsheetApp: { openById: () => book }, Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' },
    CacheService: { getScriptCache: () => ({ get: k => mem[k] || null, put: (k, v) => { mem[k] = v; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, getProperties: () => props, setProperty: () => { writes++; } }) }, LockService: {}, ContentService: { createTextOutput: s => ({ setMimeType: () => s }), MimeType: { JSON: 'json' } }, Logger: { log() {} } };
  vm.createContext(ctx); vm.runInContext(code, ctx);
  const as = (c, n, r, es) => ({ user_code: c, name: n, role: r, estates: es });
  const W = { stf: as('STF-1', 'Adi Contoh', 'Staff', ['SSGT']), stf2: as('STF-2', 'Budi Contoh', 'Staff', ['PTAN']), stf3: as('STF-3', 'Dani Contoh', 'Staff', ['MELU']), clk: as('CLK-1', 'Eka Contoh', 'Clerk', ['SSGT', 'PTAN']), clk2: as('CLK-2', 'Fira Contoh', 'Clerk', ['MELU']),
    mgr: as('MGR-1', 'Encik Gani', 'Manager', ['SSGT', 'PTAN']), hq: as('HQ-1', 'Hana Contoh', 'HQ', ALL), own: as('OWN-1', 'Pemilik', 'Owner', ALL), wrk: as('WRK-1', 'Pekerja', 'Worker', ['SSGT']), l: as('L-STF-1', 'Latihan Staf', 'Staff', ['SSGT']) };
  const ask = (w, q) => JSON.parse(ctx.readCached_(W[w], Object.assign({ action: 'score', rest: o.rest || '' }, q || {})));
  return { ctx, ask, W, rows };
}
const at = (d, hm) => new Date(d + 'T' + hm + ':00+08:00');
const it = (s, k) => (s.items.find(i => i.k === k)) || { ok: 0, n: 0, bad: [] };
const sh = s => s.items.map(i => i.k + ' ' + i.ok + '/' + i.n).join(' · ') + ' | nc ' + s.nc.map(x => x.k + ':' + x.d.slice(8) + ':' + x.why).join(' ');
const J = n => '2027-01-' + pad(n);

// ---------- Thu 14 Jan 2027, 9:30 am: the Sugut staff's month so far ----------
NOW = at(J(14), '09:30');
let e = env({ build: (add, day) => {
  add('FH_CHIT', 'SSGT', '2026-12-31', 'STF-1', '2026-12-31 11:00', { chit: 'x' });                                      // December: never counted
  [4, 6, 8, 9, 11, 13].forEach(n => day('SSGT', J(n), 'STF-1'));
  day('SSGT', J(5), 'STF-1', { kerja: J(6) + ' 08:00', tutup: J(6) + ' 09:00' });                                        // Tue: work next day; closed after the next chit (6:10)
  day('SSGT', J(7), 'STF-1', { tutup: J(8) + ' 05:55' });                                                                  // closed at dawn, before the next chit: on time
  day('SSGT', J(12), 'STF-1', { chit: J(12) + ' 07:20', ramp: J(14) });                                                    // Tue: chit late; fruit still out at the end of Wed
  add('FH_CHIT', 'SSGT', J(14), 'STF-1', J(14) + ' 06:20', { chit: 'c14' }); add('FH_MUSTER', 'SSGT', J(14), 'STF-1', J(14) + ' 06:20', { chit: 'c14', worker_id: 'H1', muster: 'H' });
} });
let r = e.ask('stf'), m = r.me;
check('the staff gets his own score and nobody else\'s', r.ok && m && m.name === 'Adi Contoh' && r.team.length === 0 && r.avg === null, JSON.stringify(r).slice(0, 200));
check('chit: on time by 6:30; 10 due, 1 late, the late day and hour named', it(m, 'chit').n === 10 && it(m, 'chit').ok === 9 && it(m, 'chit').bad[0].d === J(12) && it(m, 'chit').bad[0].at === J(12) + ' 07:20', sh(m));
check('work: keyed the same day; today\'s is not due yet, so it is not counted', it(m, 'kerja').n === 9 && it(m, 'kerja').ok === 8 && it(m, 'kerja').bad[0].d === J(5) && it(m, 'kerja').bad[0].s === 'late', sh(m));
check('day close: before the next chit, whenever that chit was; dawn is on time', it(m, 'tutup').n === 9 && it(m, 'tutup').ok === 8 && it(m, 'tutup').bad[0].d === J(5), sh(m));
check('fruit: at the ramp by the end of the next day; 100 bunches left of Tue', it(m, 'ramp').n === 9 && it(m, 'ramp').ok === 8 && it(m, 'ramp').bad[0].d === J(12) && it(m, 'ramp').bad[0].x === '100' && it(m, 'ramp').bad[0].s === 'late', JSON.stringify(it(m, 'ramp')));
check('mark = on time 1, late half, not done 0, over all that was due; never rounded up', m.ok === 33 && m.n === 37 && m.pct === Math.floor((33 + 4 / 2) * 100 / 37) && m.late === 4 && m.miss === 0, m.ok + '/' + m.n + ' ' + m.pct);
check('one thing to fix, and the score if it were on time', !!m.fix && m.ifPct === Math.floor(35.5 * 100 / 37), m.fix + ' ' + m.ifPct);
check('last week and this week, and one bar a week', m.last === 95 && m.now !== null && m.weeks.length === 2 && m.weeks[0].a === J(4) && m.weeks[0].b === J(10) && m.weeks[1].b === J(14), JSON.stringify([m.last, m.now, m.weeks]));
check('days in a row on time: back from today to Tue 12', m.streak === 2, m.streak);
check('December is not counted, even when asked for', e.ask('stf', { month: '2026-12' }).me === null || e.ask('stf', { month: '2026-12' }).me.n === 0);
check('nothing was written', writes === 0, writes);

// ---------- not counted, each with its reason ----------
NOW = at(J(14), '09:30');
e = env({ rest: '2027-01-08', build: (add, day, rows) => {
  [4, 5].forEach(n => day('SSGT', J(n), 'STF-1'));
  // Wed 6 – Thu 7: planned ahead on Tue 5, nothing keyed on the days; confirmed and keyed on his return, Sat 9
  [6, 7].forEach(n => { add('FH_PLAN', 'SSGT', J(n), 'STF-1', J(5) + ' 16:00', { chit: 'PL' + n, worker_id: 'H1', muster: 'H' }); day('SSGT', J(n), 'STF-1', { chit: J(9) + ' 05:50', kerja: J(9) + ' 07:00', tutup: J(9) + ' 07:30', ramp: J(9) }); });
  day('SSGT', J(9), 'STF-1');                                                                                              // Fri 8 is a public holiday, no chit
  day('SSGT', J(11), 'STF-1', { ramp: J(13) }); add('FH_ALERT', 'SSGT', J(12), 'STF-1', J(12) + ' 06:20', { kind: 'field', lot: '1-11', staff_note: 'Hujan, jalan tak boleh masuk' });
  day('SSGT', J(12), 'OWNER-FIX', { ramp: J(12) });                                                                        // the office loaded Tuesday
  add('FH_PLAN', 'SSGT', J(13), 'STF-1', J(12) + ' 16:00', { chit: 'PL13', worker_id: 'H1', muster: 'H', note: 'Tiada kerja: banjir', status: 'removed' });
  add('FH_CHIT', 'SSGT', J(14), 'STF-1', J(14) + ' 06:00', { chit: 'c14' });
} });
m = e.ask('stf').me;
const why = (k, n) => (m.nc.find(x => x.k === k && x.d === J(n)) || {}).why;
check('a planned leave day is not counted: chit, work, close and fruit of 6 and 7 Jan', ['chit', 'kerja', 'tutup', 'ramp'].every(k => why(k, 6) === 'leave' && why(k, 7) === 'leave'), sh(m));
check('a public holiday and a Sunday are not due at all', !m.items.concat([]).some(i => i.bad.some(b => b.d === J(8) || b.d === J(10))) && !m.nc.some(x => x.d === J(8) || x.d === J(10)), sh(m));
check('fruit held by rain, with the reason given, is not counted', why('ramp', 11) === 'rain', sh(m));
check('a day the office loaded is not counted', why('chit', 12) === 'office' && why('kerja', 12) === 'office' && why('tutup', 12) === 'office', sh(m));
check('a day nobody worked, said by the staff, is not a missing chit', why('chit', 13) === 'idle', sh(m));
check('what is left is all on time', m.pct === 100 && m.fix === '' && m.ifPct === null, sh(m));
const s0 = e.ask('stf', { rest: '' }).me;
check('without that holiday, Fri 8 is a missing chit', it(s0, 'chit').bad.some(b => b.d === J(8) && b.s === 'miss'), sh(s0));

m = env({ build: (add, day) => { day('SSGT', J(4), 'STF-1'); add('FH_PLAN', 'SSGT', J(5), 'STF-1', J(4) + ' 16:00', { chit: 'PL5', worker_id: 'H1', muster: 'H', note: 'Batal: cuti dibatalkan', status: 'removed' }); } }).ask('stf').me;
check('a leave plan that was cancelled is no leave: the chit of that day is missing', it(m, 'chit').bad.some(b => b.d === J(5) && b.s === 'miss') && !m.nc.length, sh(m));

// ---------- the clerk of two estates: tickets ----------
NOW = at(J(14), '10:05');
e = env({ build: (add, day) => {
  day('SSGT', J(5), 'STF-1', { dn: J(5) + ' 14:00', tiket: J(6) + ' 09:40' });
  day('SSGT', J(6), 'STF-1', { dn: J(6) + ' 14:00', tiket: J(7) + ' 11:40' });                                            // late
  day('SSGT', J(9), 'STF-1', { dn: J(9) + ' 14:00', tiket: J(11) + ' 09:59' });                                           // Saturday's lorry: Monday 10:00
  day('PTAN', J(7), 'STF-2', { dn: J(7) + ' 14:00', tiket: J(8) + ' 15:00' }); add('FH_ALERT', 'PTAN', J(8), 'CLK-1', J(8) + ' 10:10', { kind: 'answer', ref: 'DN:T-PTAN' + J(7), staff_note: 'Pemandu belum hantar gambar', due: J(8) + ' 17:00' });
  day('PTAN', J(8), 'STF-2', { dn: J(8) + ' 14:00', dngot: J(11) + ' 12:00', tiket: J(11) + ' 13:00' });                 // the DN reached the office after 10:00 am
  day('PTAN', J(11), 'STF-2', { dn: J(12) + ' 07:00', tiket: J(12) + ' 09:00', tby: 'HQ-1' });                           // HQ keyed it; the staff's DN was a day late
  day('PTAN', J(13), 'STF-2', { dn: J(13) + ' 14:00' });                                                                   // not keyed, past 10:00
} });
m = e.ask('clk').me;
check('ticket by 10:00 am the next working day; Saturday\'s by Monday', it(m, 'tiket').n === 4 && it(m, 'tiket').ok === 2 && it(m, 'tiket').bad.map(b => b.e + b.d.slice(8) + b.s).join() === 'SSGT06late,PTAN13miss', sh(m));
check('waiting for the driver\'s photo, or for the staff\'s DN: not counted', m.nc.map(x => x.d.slice(8) + x.why).join() === '07photo,08dn', sh(m));
check('the clerk is not scored for the staff\'s chit, work or close; a ticket HQ keyed is neither hers nor late', m.items.length === 1);
m = e.ask('stf2').me;
check('the staff\'s DN: keyed the day the lorry went', it(m, 'dn').n === 4 && it(m, 'dn').ok === 3 && it(m, 'dn').bad[0].d === J(11), sh(m));
NOW = at(J(14), '09:50');
check('ten minutes before 10:00 the ticket is not due yet', it(env({ build: (a, d) => d('PTAN', J(13), 'STF-2', { dn: J(13) + ' 14:00' }) }).ask('clk').me, 'tiket').n === 0);

// ---------- Meliau: the clerk keys the work and the DN ----------
NOW = at(J(9), '18:30');
const MEL = { sw: { keraniKerja: ['MELU'], keraniDn: ['MELU'] } };
e = env(Object.assign({ build: (add, day) => {
  day('MELU', J(5), 'STF-3', { chit: J(5) + ' 06:50', kby: 'CLK-2', kerja: J(6) + ' 08:50', dnby: 'CLK-2', dn: J(6) + ' 09:30', tiket: J(6) + ' 09:45', tby: 'CLK-2', tutup: J(6) + ' 16:00' });
  day('MELU', J(6), 'STF-3', { chit: J(6) + ' 06:50', kby: 'CLK-2', kerja: J(8) + ' 08:00', tutup: J(8) + ' 16:00' });    // her work came after his close was due
  day('MELU', J(7), 'STF-3', { chit: J(7) + ' 07:10', kby: 'CLK-2', kerja: J(8) + ' 08:30', tutup: J(8) + ' 19:00', dnby: 'CLK-2', dn: J(8) + ' 10:20', tiket: J(8) + ' 10:20', tby: 'CLK-2' });
} }, MEL));
m = e.ask('clk2').me;
check('Meliau\'s clerk: work by 9:00 and DN by 10:00 the next working day', it(m, 'kerja').n === 3 && it(m, 'kerja').ok === 2 && it(m, 'dn').n === 2 && it(m, 'dn').ok === 1 && it(m, 'dn').bad[0].d === J(7), sh(m));
m = e.ask('stf3').me;
check('Meliau\'s staff: chit by 7:00, the close by 6:00 pm next day, no work or fruit line; his close is not counted while her work is not in', it(m, 'chit').bad.map(b => b.d.slice(8) + b.s).join() === '04miss,07late,08miss,09miss' && it(m, 'tutup').n === 2 && it(m, 'tutup').ok === 1 && m.nc.map(x => x.k + x.d.slice(8) + x.why).join() === 'tutup06kerja' && it(m, 'kerja').n === 0 && it(m, 'ramp').n === 0, sh(m));

// ---------- the Pengurus ----------
NOW = at(J(9), '09:30');
const MG = (add, day) => {
  day('SSGT', J(4), 'STF-1'); day('SSGT', J(5), 'STF-1', { tutup: J(7) + ' 08:00' });                                    // TH:5 is his from Wed 6, 5 pm
  day('SSGT', J(6), 'STF-1', { tutup: J(8) + ' 08:00' });                                                                  // TH:6 is his from Thu 7, 5 pm: no answer
  day('SSGT', J(7), 'STF-1'); day('SSGT', J(8), 'STF-1'); day('PTAN', J(4), 'STF-2'); day('PTAN', J(5), 'STF-2'); day('PTAN', J(6), 'STF-2'); day('PTAN', J(7), 'STF-2'); day('PTAN', J(8), 'STF-2');
  add('FH_CHIT', 'SSGT', J(9), 'STF-1', J(9) + ' 06:00', { chit: 'n' });
  add('FH_ALERT', 'SSGT', J(6), 'MGR-1', J(6) + ' 18:00', { kind: 'manswer', ref: 'TH:' + J(5), staff_note: 'Esok pagi', due: J(7) + ' 17:00' });
  const a1 = add('FH_ALERT', 'SSGT', J(4), 'STF-1', J(4) + ' 06:10', { kind: 'jobask', detail: 'Kerja lain', staff_note: 'Sebab' });
  add('FH_ALERT', 'SSGT', J(4), 'MGR-1', J(5) + ' 20:00', { kind: 'jobask', detail: 'Kerja lain', staff_note: 'Sebab', direction: 'LULUS', replaces: a1 });
  add('FH_ALERT', 'PTAN', J(5), 'STF-2', J(5) + ' 06:10', { kind: 'sunask', detail: 'Kerja Ahad', staff_note: 'Sebab' });
  add('WORKER_LOG', 'PTAN', J(8), 'CLK-1', J(8) + ' 09:00', { worker_id: 'W9', name: 'Pekerja Contoh', kind: 'new' });
};
e = env({ build: MG }); r = e.ask('mgr'); m = r.me;
check('a late line that became his at 5:00 pm: answered the same day is on time, not answered is not', it(m, 'lewat').n === 2 && it(m, 'lewat').ok === 1 && it(m, 'lewat').bad[0].d === J(7) && it(m, 'lewat').bad[0].x === 'TH|' + J(6), JSON.stringify(m.items));
check('approvals: answered before 2 days; one still waiting is missing; yesterday\'s is not due yet', it(m, 'lulus').n === 2 && it(m, 'lulus').ok === 1 && it(m, 'lulus').bad[0].d === J(5) && it(m, 'lulus').bad[0].s === 'miss', sh(m));
check('he sees his own people at his estates, the lowest first, with the average', r.team.map(x => x.name + ' ' + x.pct).join() === 'Adi Contoh 90,Budi Contoh 95,Eka Contoh null' || (r.team.length === 3 && r.team[0].pct <= r.team[1].pct && r.team[2].pct === null && !/Dani|Fira|Gani|Hana/.test(r.team.map(x => x.name).join())), r.team.map(x => x.name + ' ' + x.pct).join());
check('the average is of those with a score', r.avg === Math.round((r.team[0].pct + r.team[1].pct) / 2), r.avg);

// ---------- who gets what ----------
r = e.ask('own');
check('the Owner: everyone at the estates, managers too, no card of his own; no practice, test or switched-off login', r.me === null && r.team.length === 6 && /Encik Gani/.test(JSON.stringify(r.team)) && !/Latihan|Lama|Hana|Pemilik/.test(JSON.stringify(r.team)), r.team.map(x => x.name).join());
r = e.ask('hq');
check('HQ: the same people, no score of its own (the 10:30 follow-up is not recorded)', r.me === null && r.team.length === 6);
check('no code, PIN or phone goes out with a score', !/STF-|CLK-|MGR-|key_hash|"x":"x"|P13/.test(JSON.stringify(e.ask('own'))));
check('a worker login is refused', e.ask('wrk').error === 'not_allowed');
const off = env({ build: MG, on: [] });
check('switched off for every estate: only the Owner gets a score', off.ask('stf').me === null && off.ask('clk').me === null && off.ask('mgr').team.length === 0 && off.ask('hq').team.length === 0 && off.ask('own').team.length === 6);
const one = env({ build: MG, on: ['SSGT'] });
check('switched on at Sugut only: the manager sees Sugut\'s people, counted at Sugut only', one.ask('mgr').team.map(x => x.name + x.ests.join()).sort().join('|') === 'Adi ContohSSGT|Eka ContohSSGT' && one.ask('stf2').me === null);
check('before Mon 4 Jan 2027 nothing is counted for the staff, the Pengurus and HQ', (() => { NOW = at('2026-12-28', '09:30'); const y = env({ build: MG }); return ['stf', 'mgr', 'hq'].every(w => { const x = y.ask(w); return x.ok && x.from === J(4) && x.team.length === 0 && !x.me; }); })());
check('done late is half a mark, not done is none (YC Lee, 2 Jan 2027, 7:52 am)', (() => { NOW = at(J(14), '09:30'); const o = { kerja: null, ramp: null, tutup: null }, c = it(env({ build: (add, day) => { day('SSGT', J(4), 'STF-1', o); day('SSGT', J(5), 'STF-1', Object.assign({}, o, { chit: J(5) + ' 11:00' })); } }).ask('stf').me, 'chit'); return c.ok === 1 && c.late === 1 && c.n > 2 && c.pts === 1.5 && c.pct === Math.floor(150 / c.n); })());
check('the Owner can look at December (YC Lee, 2 Jan 2027, 7:35 am)', (() => { NOW = at('2027-01-02', '09:30'); const y = env({ build: (add, day) => { day('SSGT', '2026-12-28', 'STF-1'); day('SSGT', '2026-12-29', 'STF-1', { chit: '2026-12-29 11:00' }); } }), x = y.ask('own', { month: '2026-12' }), a = x.team.find(t => t.name === 'Adi Contoh'); return x.from === '2026-12-01' && x.month === '2026-12' && it(a, 'chit').ok >= 1 && it(a, 'chit').bad.some(b => b.d === '2026-12-29') && !y.ask('stf').me; })());
check('Meliau: the clerk\'s late DN is not counted on a day with no chit, and is on a day with one (YC Lee, 2 Jan 2027, 7:18 am)', (() => { NOW = at(J(14), '09:30'); const y = env(Object.assign({ build: (add, day) => { const o = { kerja: null, ramp: null, tutup: null, dnby: 'CLK-2' }; day('MELU', J(5), 'STF-3', Object.assign({ chit: null, dn: J(8) + ' 11:00' }, o)); day('MELU', J(6), 'STF-3', Object.assign({ dn: J(8) + ' 11:00' }, o)); } }, MEL)), k = y.ask('clk2').me; return it(k, 'dn').n === 1 && it(k, 'dn').bad[0].d === J(6) && k.nc.some(x => x.k === 'dn' && x.d === J(5) && x.why === 'chit'); })());

// ---------- the month that has ended ----------
NOW = at('2027-02-03', '09:30');
e = env({ build: (add, day) => { for (let d = J(4); d <= '2027-02-02'; d = next(d)) if (new Date(d + 'T00:00:00Z').getUTCDay()) day('SSGT', d, 'STF-1', d === J(20) ? { chit: d + ' 07:00' } : {}); } });
r = e.ask('stf', { month: '2027-01' }); m = r.me;
check('January can still be read in February: 24 chits, one late, five weeks, no "this week"', r.month === '2027-01' && it(m, 'chit').n === 24 && it(m, 'chit').ok === 23 && m.weeks.length === 4 && m.weeks[3].b === J(31) && m.last === null && m.now === null, JSON.stringify([it(m, 'chit').n, m.weeks]));
m = e.ask('stf').me;
check('February starts fresh (today\'s chit not made yet), with last week still from January', it(m, 'chit').n === 3 && it(m, 'chit').ok === 2 && m.last === 100 && m.weeks.length === 1, JSON.stringify([it(m, 'chit'), m.last, m.weeks]));
check('a month to come is answered with this month', e.ask('stf', { month: '2027-05' }).month === '2027-02');

// ---------- nothing else changes ----------
NOW = at(J(9), '09:30'); writes = 0;
const a0 = env({ build: MG }), get = (x, role) => { x.ctx.ROWS_MEMO_ = {}; try { return JSON.stringify([x.ctx.todo_(x.W[role], { estate: 'SSGT' }), role === 'own' || role === 'hq' ? x.ctx.late_(x.W[role], {}) : 0]); } finally { x.ctx.ROWS_MEMO_ = null; } };
const before = ['stf', 'clk', 'mgr', 'hq', 'own'].map(w => get(a0, w)); ['stf', 'mgr', 'own'].forEach(w => a0.ask(w));
check('Perlu tindakan and Susulan harian are the same before and after a score is read', JSON.stringify(before) === JSON.stringify(['stf', 'clk', 'mgr', 'hq', 'own'].map(w => get(a0, w))));
check('it is a read (never sent down the saving path), kept apart for each person, and writes nothing', a0.ctx.READS_.score === 1 && writes === 0 && a0.ask('stf').me.name !== (a0.ask('stf2').me || {}).name);
check('no rule of saving mentions the score', !/score/i.test(['canWrite_', 'saveRow', 'saveBatch', 'dayLocked_', 'dayCloseCheck_', 'todo_', 'mgrAnswer_', 'todoDirect_'].map(f => String(a0.ctx[f])).join('')));
