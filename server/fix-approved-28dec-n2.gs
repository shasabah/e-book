// ---------------- office one-off: the second office fix for the night of 28 Dec 2026 ----------------
// Clear record mistake (rule of 21 Dec, confirmed 24 Dec 11:06 am; open item OI-195 part 1):
//  17 MELU mill tickets of 16-22 Dec, loaded from the tonnage book, are not joined to their delivery notes,
//  so E-Book says "ticket not keyed" for lorries whose ticket is there. Proof: the ticket's DO no. is the DN no., on the same day.
// Each ticket gets one new row with the DN's trip, its bunches and the bunch weight (nett / bunches).
// The id still starts with IMP-, so the row stays old data (live_ in core.gs).
// Not touched: date, tonnes, DO no., mill, rejects, FH_TICKET_BLOCK, FH_TICKET_HARV, the DNs. No harvested bunches, man-days or pay change.
// New rows only (Rule 4). Written only when every count matches, all rows together, under the lock.
// fixNight28DecB() only counts. fixNight28DecBWrite() writes. Running it again changes nothing.
function fixNight28DecB(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, wrote: 0, fixes: {} }, lock = null;
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null;
    if (write) { lock = LockService.getScriptLock(); if (!lock.tryLock(25000)) { lock = null; out.error = 'busy'; return out; } }
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), TAB = 'FH_TICKET';
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    if (out.book !== 'E-Book LIVE sheet') { out.error = 'not the LIVE sheet'; return out; }
    // [DN no., ticket, day, bunches on the DN]
    var LIST = [[7750, 'A062159', '2026-12-16', 281], [7751, 'A062185', '2026-12-16', 496], [7752, 'A062197', '2026-12-16', 277],
      [7753, 'A062226', '2026-12-17', 419], [7754, 'A028517', '2026-12-17', 253], [7755, 'A028520', '2026-12-17', 261],
      [7756, 'A062258', '2026-12-18', 316], [7757, 'A028526', '2026-12-18', 90], [7758, 'A062296', '2026-12-18', 357],
      [7759, '014592', '2026-12-19', 340], [7760, 'A028551', '2026-12-19', 252], [7761, 'A062336', '2026-12-19', 266],
      [7762, '014608', '2026-12-20', 225], [7763, 'A062381', '2026-12-21', 302], [7764, 'A062397', '2026-12-21', 254],
      [7765, 'A062413', '2026-12-21', 286], [7767, 'A062448', '2026-12-22', 171]];
    var sh = ss.getSheetByName(TAB), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], cId = head.indexOf('id'), cTime = head.indexOf('time');
    // the weighing time as the sheet shows it (a time cell read as a date would come back with a year)
    var shown = {}; sh.getRange(1, 1, sh.getLastRow(), Math.max(cId, cTime) + 1).getDisplayValues().forEach(function (v) { shown[v[cId]] = v[cTime]; });
    var all = readRows_(TAB, null).all, ids = {}; all.forEach(function (r) { ids[r.id] = r; });
    var T = standingRows_(TAB, 'MELU'), D = standingRows_('FH_DISPATCH', 'MELU');
    function day(v) { return String(v).slice(0, 10); }
    function dec() { var l = T.filter(function (r) { return day(r.date).slice(0, 7) === '2026-12'; }); return [l.length, Math.round(l.reduce(function (t, r) { return t + (Number(r.nett_mt) || 0); }, 0) * 100) / 100]; }
    var rows = [], ok = 0, total = 0, bad = [];
    LIST.forEach(function (x) {
      var id = 'IMP-MELU-TK-' + x[1], t = T.filter(function (r) { return Number(r.do_no) === x[0]; }), d = D.filter(function (r) { return Number(r.dn_no) === x[0]; });
      var b = d.reduce(function (s, r) { return s + (Number(r.bunches) || 0); }, 0), trip = d.length ? String(d[0].trip) : '', mt = t.length ? Number(t[0].nett_mt) : 0;
      var good = t.length === 1 && t[0].id === id && day(t[0].date) === x[2] && !t[0].trip && !Number(t[0].bunches) && mt > 0 && trip && b === x[3] &&
        d.every(function (r) { return String(r.trip) === trip && day(r.date) === x[2]; }) &&
        D.filter(function (r) { return String(r.trip) === trip; }).length === d.length && !T.some(function (r) { return String(r.trip) === trip; });
      total += b;
      if (!good) { bad.push(x[0]); return; }
      ok++;
      rows.push(Object.assign({}, t[0], { id: id + '-N', replaces: id, status: 'active', keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE', time: shown[id],
        trip: trip, bunches: b, abw_kg: Math.round(mt * 1000 / b * 100) / 100,
        note: (String(t[0].note || '') ? String(t[0].note) + ' · ' : '') + 'Dipadankan dengan DN ' + x[0] + ', nombor DO dan hari sama (rekod jelas, peraturan 21/12).' }));
    });
    var n = [ok, total].concat(dec()), want = [17, 4846, 46, 301.83];
    var f = out.fixes['MELU 17 tickets to their DN'] = { n: n }, have = LIST.filter(function (x) { return ids['IMP-MELU-TK-' + x[1] + '-N']; }).length;
    if (have === LIST.length) f.state = 'already done';
    else if (have || rows.length !== LIST.length || JSON.stringify(n) !== JSON.stringify(want)) { f.state = 'STOP: counts differ'; f.want = want; f.have = have; f.bad = bad; }
    else {
      f.state = write ? 'written' : 'ready'; f.rows = rows.length;
      if (write) {
        var need = sh.getLastRow() + rows.length - sh.getMaxRows();
        if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
        sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setValues(rows.map(function (row) { return head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }); }));
        out.wrote = rows.length;
        SpreadsheetApp.flush();
      }
    }
  } finally { if (lock) lock.releaseLock(); PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('fixNight28DecB: ' + JSON.stringify(out)); }
  return out;
}
function fixNight28DecBWrite() { return fixNight28DecB(true); }
