// ---------------- office one-off: the office fix for the night of 28 Dec 2026 ----------------
// Approved by YC Lee, 28 Dec 2026, 9:30 pm (Decisions Log part dari_24Dec_PindahSemakan; open item OI-193):
//  PTAN DN 8674 is the lorry of 24 Dec (ticket 472128) and carries the 24 Dec harvest only.
//  1 DN line: 28 Dec to 24 Dec, 1,226 to 668 bunches. 6 lot lines of 24 Dec (668): 28 Dec to 24 Dec.
//  7 lot lines of 26 Dec (558): out with status removed; they go on DN 8675 when it is keyed.
// Not touched: FH_WORK, the tickets, DN 8675. No harvested bunches, man-days or pay change.
// New rows only (Rule 4). Written only when every count matches, all rows together, under the lock.
// fixNight28Dec() only counts. fixNight28DecWrite() writes. Running it again changes nothing.
function fixNight28Dec(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, wrote: 0, fixes: {} }, lock = null;
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null;
    if (write) { lock = LockService.getScriptLock(); if (!lock.tryLock(25000)) { lock = null; out.error = 'busy'; return out; } }
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), queue = [], cache = {};
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    if (out.book !== 'E-Book LIVE sheet') { out.error = 'not the LIVE sheet'; return out; }
    function tab(name) {
      if (cache[name]) return cache[name];
      var c = cache[name] = { rows: readRows_(name, null).all.slice(), ids: {}, rep: {} };
      c.rows.forEach(function (r) { c.ids[r.id] = r; if (r.replaces) c.rep[r.replaces] = true; });
      return c;
    }
    function stand(name) { var c = tab(name); return c.rows.filter(function (r) { return r.estate === 'PTAN' && r.status === 'active' && !c.rep[r.id]; }); }
    function day(v) { return String(v).slice(0, 10); }
    function sum(l) { return l.reduce(function (t, r) { return t + (Number(r.bunches) || 0); }, 0); }
    function again(r, tail, more) {   // the same row, new id, replacing the old one
      return Object.assign({}, r, { id: String(r.id) + tail, replaces: r.id, status: 'active', keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE' }, more);
    }
    function find(name, ids) { return stand(name).filter(function (r) { return ids.indexOf(r.id) >= 0; }); }
    function id(n) { return 'FH-PTAN-P19-' + ('000000' + n).slice(-6) + '-yzlwv'; }
    var D = 'FH_DISPATCH', L = 'FH_DISPATCH_LOT', OLD = '2026-12-28', NEW = '2026-12-24';
    var di = [842].map(id), ki = [843, 845, 846, 847, 852, 854].map(id), xi = [844, 848, 849, 850, 851, 853, 855].map(id);
    var ids = di.map(function (i) { return [D, i + '-N']; }).concat(ki.map(function (i) { return [L, i + '-N']; }), xi.map(function (i) { return [L, i + '-X']; }));
    var dd = find(D, di), kk = find(L, ki), xx = find(L, xi), all = dd.concat(kk, xx);
    // DN 8674 and 28 Dec on all 14; every line of this DN is in the list; the lots' harvest days
    function on(r) { return Number(r.dn_no) === 8674; }
    var right = all.filter(function (r) { return on(r) && day(r.date) === OLD; }).length;
    var n = [dd.length, sum(dd), kk.length, sum(kk), xx.length, sum(xx), right, stand(D).filter(on).length, stand(L).filter(on).length,
      kk.filter(function (r) { return day(r.date_cut) === '2026-12-24'; }).length, xx.filter(function (r) { return day(r.date_cut) === '2026-12-26'; }).length];
    var want = [1, 1226, 6, 668, 7, 558, 14, 1, 13, 6, 7];
    var f = out.fixes['PTAN DN 8674'] = { n: n }, have = ids.filter(function (x) { return tab(x[0]).ids[x[1]]; }).length;
    if (have === ids.length) f.state = 'already done';
    else if (have || all.length !== ids.length || JSON.stringify(n) !== JSON.stringify(want)) { f.state = 'STOP: counts differ'; f.want = want; f.have = have; }
    else {
      f.state = write ? 'written' : 'ready'; f.rows = ids.length;
      var t = 'Tarikh 28/12 → 24/12 ikut tiket kilang 472128; 1,226 → 668 tandan, tuaian 24/12 sahaja (558 tandan 26/12 untuk DN 8675) (sah YC Lee 28/12, 9:30 malam).';
      dd.forEach(function (r) { queue.push([D, again(r, '-N', { date: NEW, bunches: 668, note: (String(r.note || '') ? String(r.note) + ' · ' : '') + t })]); });
      kk.forEach(function (r) { queue.push([L, again(r, '-N', { date: NEW })]); });
      xx.forEach(function (r) { queue.push([L, again(r, '-X', { status: 'removed' })]); });
    }
    if (write && queue.length) {   // one write per tab, below the last row
      var by = {}; queue.forEach(function (q) { (by[q[0]] = by[q[0]] || []).push(q[1]); });
      Object.keys(by).forEach(function (name) {   // room for the new rows in every tab first, so nothing stops half way
        var sh = ss.getSheetByName(name), need = sh.getLastRow() + by[name].length - sh.getMaxRows();
        if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
      });
      Object.keys(by).forEach(function (name) {
        var sh = ss.getSheetByName(name), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
        sh.getRange(sh.getLastRow() + 1, 1, by[name].length, head.length).setValues(by[name].map(function (row) { return head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }); }));
        out.wrote += by[name].length;
      });
      SpreadsheetApp.flush();
    }
  } finally { if (lock) lock.releaseLock(); PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('fixNight28Dec: ' + JSON.stringify(out)); }
  return out;
}
function fixNight28DecWrite() { return fixNight28Dec(true); }
