// ---------------- office: Kawananan daily load from Drive (Brief_Muat_Harian_Kawananan v1.0, signed 29 Dec 2026) ----------------
// YC Lee, 29 Dec 2026, 6:46 am: "Load kawannana bunches and delivery record from drive daily from drive"; 6:48 am "Sign".
// Kawananan does not key E-Book; MGM is its daily record. HQ keeps TONNAGE KWNN in Drive (one tab a month, one line a
// lorry). This reads that book and loads the lorries not yet in the E-Book LIVE sheet, up to yesterday. A record only:
// keyed_by IMPORT, the same shape as the Jan-Nov 2026 load of 24 Dec (no DN record, no block split; phase and block
// in the note). The book is read where it lies, so no name and no figure is written in this file (public repository).
// The six rules of the brief:
//   1 every morning, up to yesterday            2 a record only (IMPORT)
//   3 count first: each line's tonnes must add up to the book's own to-date column, or that day is held
//   4 no guessing: a ticket number used twice, weights that do not add up, no block, or a ticket number already in
//     another estate is held and listed, never loaded
//   5 nothing deleted: a line the book has changed since it was loaded gets a new record that replaces the old one
//   6 the Drive book is the first key-in; E-Book only reads it
// kwnnHarian() only counts. kwnnHarianWrite() writes. A second run adds nothing.
// PART 1 = lorries and mill tickets. The harvesters' bunches (PJSB.KWNN FFB BUNCHES) are Part 2: they need
// Kawananan's workers on the people list first.
var KWNN_TON_BOOK_ = '1ZvjBJ3zQkJsijJkXeOPJxLxOH8QJ7BGR5plY7xqo9Og';   // TONNAGE KWNN (owner: HQ operation clerk)
var KWNN_TON_TABS_ = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var KWNN_MILLS_ = { BOUSTEAD: 'Boustead (BOU)', SKCC: 'Sri Kamusan CC (SKCC)' };   // as the Jan-Nov load wrote them
var KWNN_BULAN_ = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];

// The lines of one month tab, as the book shows them. No write, no live sheet.
function kwnnTonRead_(tabName) {
  var sh = SpreadsheetApp.openById(KWNN_TON_BOOK_).getSheetByName(tabName);
  if (!sh) return { error: 'no_tab' };
  var v = sh.getDataRange().getDisplayValues(), hr = -1, col = {};
  for (var i = 0; i < Math.min(v.length, 30) && hr < 0; i++) {
    for (var j = 0; j < v[i].length; j++) if (String(v[i][j]).replace(/\s+/g, ' ').trim().toLowerCase() === 'ticket no.') { hr = i; break; }
  }
  if (hr < 0) return { error: 'no_header' };
  v[hr].forEach(function (h, j) {
    h = String(h).replace(/\s+/g, ' ').trim().toLowerCase();
    var k = h === 'ticket no.' ? 'ticket' : h === 'date' ? 'date' : h === 'time' ? 'time' : h.indexOf('collecting') === 0 ? 'mill' : h === 'do no.' ? 'do' :
      h === 'ph' ? 'ph' : h === 'block' ? 'block' : h === 'lorry no.' ? 'lorry' : h === 'driver' ? 'driver' : h.indexOf('1st weight') === 0 ? 'first' :
      h.indexOf('2nd weight') === 0 ? 'second' : h.indexOf('nett weight') === 0 ? 'nett' : h.indexOf('todate tonnage') === 0 ? 'todate' :
      h === 'ur' ? 'ur' : h === 'emp' ? 'emp' : h === 'rott' ? 'rott' : '';
    if (k && col[k] === undefined) col[k] = j;
  });
  // the month's target and ABW stand in the title rows above the header: a cell "TARGET" (or "ABW") with its figure beside it
  var target = null, abw = null;
  function beside_(word) {
    for (var i = 0; i < hr; i++) for (var j = 0; j < v[i].length; j++) if (String(v[i][j]).replace(/\s+/g, ' ').trim().toUpperCase() === word) {
      for (var k = j + 1; k < Math.min(v[i].length, j + 4); k++) { var n = Number(String(v[i][k]).replace(/[, ]/g, '')); if (String(v[i][k]).trim() !== '' && !isNaN(n) && n > 0) return n; }
    }
    return null;
  }
  target = beside_('TARGET'); abw = beside_('ABW');
  var need = ['ticket', 'date', 'mill', 'do', 'ph', 'block', 'lorry', 'driver', 'first', 'second', 'nett', 'todate'];
  for (var n = 0; n < need.length; n++) if (col[need[n]] === undefined) return { error: 'no_column_' + need[n] };
  function num_(s) { s = String(s == null ? '' : s).replace(/[, ]/g, ''); return s === '' || isNaN(Number(s)) ? null : Number(s); }
  var lines = [];
  for (var r = hr + 1; r < v.length; r++) {
    var x = v[r], tk = String(x[col.ticket] || '').trim(), m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(x[col.date] || '').trim());
    if (!tk || !m) continue;
    var t = String(col.time === undefined ? '' : x[col.time] || '').trim(), tm = /^(\d{1,2})[.:](\d{1,2})$/.exec(t), time = '';
    if (tm) time = ('0' + tm[1]).slice(-2) + ':' + (tm[2].length === 1 ? tm[2] + '0' : tm[2]);   // the book shows 17.40 as "17.4"
    lines.push({ row: r + 1, ticket: tk, date: m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2), time: time,
      mill: String(x[col.mill] || '').replace(/\s+/g, ' ').trim(), do_no: String(x[col.do] || '').trim(), ph: String(x[col.ph] || '').trim(),
      block: String(x[col.block] || '').trim(), lorry: String(x[col.lorry] || '').replace(/\s+/g, '').toUpperCase(), driver: String(x[col.driver] || '').replace(/\s+/g, ' ').trim(),
      first: num_(x[col.first]), second: num_(x[col.second]), nett: num_(x[col.nett]), todate: num_(x[col.todate]),
      ur: col.ur === undefined ? null : num_(x[col.ur]), emp: col.emp === undefined ? null : num_(x[col.emp]), rott: col.rott === undefined ? null : num_(x[col.rott]) });
  }
  return { lines: lines, target: target, abw: abw };
}

// upTo: the last day to load, 'yyyy-MM-dd' (default: yesterday). The month read is upTo's month.
function kwnnHarian(write, upTo) {
  var was = PRACTICE_, out = { book: '', write: !!write, tab: '', upTo: '', inBook: 0, tickets: 0, mt: 0, same: 0, changed: 0, removed: 0, later: 0, first: '', last: '', held: [], dayHeld: [], target: null, budget: '' };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var tz = 'Asia/Kuala_Lumpur', now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(upTo || ''))) upTo = Utilities.formatDate(new Date(new Date().getTime() - 24 * 3600 * 1000), tz, 'yyyy-MM-dd');
    out.upTo = upTo;
    var mi = Number(upTo.slice(5, 7)) - 1, year = upTo.slice(0, 4), tabName = KWNN_TON_TABS_[mi];
    out.tab = tabName;
    var src = kwnnTonRead_(tabName);
    if (src.error) { out.error = src.error; return out; }
    // the tab must be this month's: a tab still holding last year's lines is not read as this year's
    var lines = src.lines.filter(function (l) { return l.date.slice(0, 7) === year + '-' + upTo.slice(5, 7); });
    out.inBook = lines.length;
    if (src.lines.length && !lines.length) { out.error = 'tab_is_another_month'; return out; }

    var ss = book_(), est = 'KWNN', co = ESTATE_COMPANY[est] || 'PJSB';
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var sh = roomTab_(ss, 'FH_TICKET'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], rows = [];
    var mine = {}, other = {};
    standingRows_('FH_TICKET', null).forEach(function (r) { var k = String(r.ticket_no).replace(/^'/, ''); if (r.estate === est) mine[k] = r; else other[k] = r.estate; });

    // rule 3 and rule 4: what may not be loaded
    var seen = {}, twice = {}, badDay = {}, prev = 0;
    lines.forEach(function (l) { if (seen[l.ticket]) twice[l.ticket] = true; seen[l.ticket] = true; });
    lines.forEach(function (l) {
      var why = '';
      if (twice[l.ticket]) why = 'nombor tiket dua kali dalam buku';
      else if (l.nett === null || l.first === null || l.second === null) why = 'berat tidak lengkap';
      else if (Math.abs((l.first - l.second) - l.nett * 1000) > 11) why = 'berat pertama tolak kedua tidak sama dengan bersih';
      else if (!l.block || !l.ph) why = 'tiada fasa atau blok';
      else if (other[l.ticket]) why = 'nombor tiket sudah ada di ' + other[l.ticket];
      l.why = why;
      // the book's own running total: this line's to-date must be the line before plus this line
      if (l.nett !== null && l.todate !== null) { if (Math.abs(Math.round((prev + l.nett) * 100) / 100 - l.todate) > 0.011) badDay[l.date] = true; prev = l.todate; }
      else badDay[l.date] = true;
    });
    // One lorry whose ticket number the book corrected after it was loaded (28 Dec 2026, DO 6398: 471230 became 472230 and
    // the lorry stood twice): same day, DO number, lorry and both weights, and its old number is no longer in the book.
    function lorry_(date, dn, lorry, w1, w2) { return [String(date).slice(0, 10), String(dn).replace(/^'/, ''), String(lorry), Math.round(Number(w1)), Math.round(Number(w2))].join('|'); }
    var inBook = {}, gone = {}; src.lines.forEach(function (l) { inBook[l.ticket] = true; });
    Object.keys(mine).forEach(function (k) { var r = mine[k]; if (!inBook[k] && r.keyed_by === IMPORT_BY && String(r.date).slice(0, 7) === upTo.slice(0, 7) && String(r.do_no).replace(/^'/, '')) gone[lorry_(r.date, r.do_no, r.lorry, r.first_kg, r.second_kg)] = r; });
    function txt_(s) { return /^0\d/.test(String(s)) ? "'" + s : String(s); }
    lines.forEach(function (l) {
      if (l.date > upTo) { out.later++; return; }
      if (l.why) { out.held.push({ row: l.row, ticket: l.ticket, date: l.date, why: l.why }); return; }
      if (badDay[l.date]) { if (out.dayHeld.indexOf(l.date) < 0) out.dayHeld.push(l.date); return; }
      var note = 'Data harian Drive: buku TONNAGE KWNN ' + KWNN_BULAN_[mi] + ' ' + year + '. Fasa ' + l.ph + ', blok ' + l.block + '. Tiada DN. Brief_Muat_Harian_Kawananan.';
      var row = { date: l.date, company: co, estate: est, keyed_by: IMPORT_BY, keyed_at: now, phone: '', status: 'active', replaces: '', received_at: now,
        ticket_no: txt_(l.ticket), trip: '', mill: KWNN_MILLS_[l.mill.toUpperCase()] || l.mill, do_no: txt_(l.do_no), lorry: l.lorry, driver: l.driver, time: l.time,
        first_kg: Math.round(l.first), second_kg: Math.round(l.second), deduct_kg: '', nett_kg: Math.round(l.nett * 1000), nett_mt: l.nett,
        bunches: '', abw_kg: '', lorry_bunches: '', mill_bunches: '', rej_ur: l.ur || '', rej_emp: l.emp || '', rej_rott: l.rott || '', rej_mt: '', note: note };
      var old = mine[l.ticket], lk = lorry_(row.date, l.do_no, row.lorry, row.first_kg, row.second_kg), twin = l.do_no ? gone[lk] : null;
      if (twin) {
        delete gone[lk];
        if (old) {   // both numbers are in already: the wrong one is taken out by a "removed" row, never deleted (Rule 4)
          out.removed++; var rm = {}; head.forEach(function (c) { rm[c] = twin[c]; });
          rm.id = twin.id + '-X' + now.replace(/[^0-9]/g, ''); rm.replaces = twin.id; rm.status = 'removed'; rm.keyed_at = now; rm.received_at = now;
          rm.note = 'Dikeluarkan: nombor tiket dibetulkan dalam buku kepada ' + l.ticket + '; lori yang sama.';
          rows.push(head.map(function (c) { return plain(rm[c] === undefined ? '' : rm[c]); }));
        } else old = twin;
      }
      if (old) {
        // rule 5: the same in every figure the book holds, or a new record that replaces the old one
        var same = String(old.date).slice(0, 10) === row.date && Number(old.nett_mt) === Number(row.nett_mt) && Number(old.first_kg) === Number(row.first_kg) &&
          Number(old.second_kg) === Number(row.second_kg) && String(old.mill) === String(row.mill) && String(old.do_no).replace(/^'/, '') === String(l.do_no) &&
          String(old.lorry) === String(row.lorry) && String(old.driver) === String(row.driver) &&   // the time is left out: the sheet may keep it as a clock value
          Number(old.rej_ur || 0) === Number(row.rej_ur || 0) && Number(old.rej_emp || 0) === Number(row.rej_emp || 0) && Number(old.rej_rott || 0) === Number(row.rej_rott || 0) &&
          (String(old.note).indexOf('Fasa ' + l.ph + ', blok ' + l.block + '.') >= 0);
        if (same && old !== twin) { out.same++; return; }
        out.changed++;
        row.id = 'IMP-' + est + '-TK-' + l.ticket + '-P' + now.replace(/[^0-9]/g, ''); row.replaces = old.id;
        row.note = note + ' Pembetulan: buku diubah selepas dimuat.';
      } else {
        out.tickets++; row.id = 'IMP-' + est + '-TK-' + l.ticket;
      }
      mine[l.ticket] = row;
      out.mt = Math.round((out.mt + l.nett) * 100) / 100;
      if (!out.first || l.date < out.first) out.first = l.date;
      if (!out.last || l.date > out.last) out.last = l.date;
      rows.push(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    });
    out.dayHeld.sort();
    if (write && rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setValues(rows);
    // The month's target (YC Lee, 29 Dec 2026, 7:31 am: "Record and with the target of this month"): the book's own TARGET
    // figure goes on the budget list, once; if the book changes it, a new line replaces the old one (Rule 4).
    out.target = src.target;
    if (src.target) {
      var mon = year + '-' + upTo.slice(5, 7), oldB = null;
      standingRows_('LIST_BUDGET', est).forEach(function (r) { if (String(r.month).slice(0, 7) === mon && (String(r.company || '') === co || !r.company)) oldB = r; });
      if (oldB && Number(oldB.budget_mt) === Number(src.target)) out.budget = 'same';
      else {
        out.budget = oldB ? 'changed' : 'new';
        var bs = roomTab_(ss, 'LIST_BUDGET'), bh = bs.getRange(1, 1, 1, bs.getLastColumn()).getValues()[0];
        var br = { id: 'BG-' + est + '-' + mon + (oldB ? '-P' + now.replace(/[^0-9]/g, '') : ''), date: now.slice(0, 10), company: co, estate: est, keyed_by: IMPORT_BY, keyed_at: now, phone: '', status: 'active',
          replaces: oldB ? oldB.id : '', received_at: now, month: mon, budget_mt: src.target, abw_kg: src.abw || '', work_days: '', note: 'Data harian Drive: TARGET dalam buku TONNAGE KWNN ' + KWNN_BULAN_[mi] + ' ' + year + '.' };
        if (write) bs.getRange(bs.getLastRow() + 1, 1, 1, bh.length).setValues([bh.map(function (c) { return plain(br[c] === undefined ? '' : br[c]); })]);
      }
    }
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; if (write) newGen_(); }
  Logger.log('kwnnHarian: ' + JSON.stringify(out) + ' (live sheet only)');
  return out;
}
function kwnnHarianWrite() { return kwnnHarian(true); }

// The daily run is a Claude scheduled task (YC Lee, 29 Dec 2026, 7:15 am "Task"): it runs kwnnHarian, then kwnnHarianWrite,
// then kwnnHarian again by hand in the editor. No clock is set in this project, so no new Google permission is asked.
