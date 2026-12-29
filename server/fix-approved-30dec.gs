// ---------------- office one-off: two DN dates, 30 Dec 2026 ----------------
// YC Lee, 30 Dec 2026: "You check and coordinate to solve it" (open item OI-201, parts 1 and 3). Clear record mistakes (rule of 21 Dec):
// the phone dated both DNs on the day they were keyed, 29 Dec. Both lorries went on 28 Dec.
//  SSGT DN 8560: mill ticket 472275 (DO 8560, 28/12/2026 5:16 pm) and the paper DN 8560 (28.12). 1 DN line, 7 lots, 743 bunches.
//  PTAN 43 Acres, keyed as 40791.034276: tickets 00040791 and 034276 are both 28.12 in the 43AC tonnage book; all lots harvested 28 Dec.
//    1 DN line, 7 lots, 863 bunches. The date only: the DN number is wrong too, and waits for the paper DNs.
// No bunches, man-days or pay change. New rows only (Rule 4), written only when the counts match, under the lock.
// fixDn30Dec() only counts. fixDn30DecWrite() writes. Running it again changes nothing.
function fixDn30Dec(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, wrote: 0, fixes: {} }, lock = null;
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null;
    if (write) { lock = LockService.getScriptLock(); if (!lock.tryLock(25000)) { lock = null; out.error = 'busy'; return out; } }
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), by = {}, D = 'FH_DISPATCH', L = 'FH_DISPATCH_LOT', OLD = '2026-12-29', NEW = '2026-12-28';
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    if (out.book !== 'E-Book LIVE sheet') { out.error = 'not the LIVE sheet'; return out; }
    function sum(l) { return l.reduce(function (t, r) { return t + (Number(r.bunches) || 0); }, 0); }
    function day(v) { return String(v).slice(0, 10); }
    // [name, estate, company, trip, first id, id tail, first number, bunches, the note]
    [['SSGT DN 8560', 'SSGT', 'SPLT', 'LR-SSGT-P13-20261229-064929880', 'FH-SSGT-P13-', '-e5sdt', 4832, 743, 'ikut tiket kilang 472275 dan DN kertas'],
      ['43AC DN 28 Dec', 'PTAN', '43AC', 'LR-PTAN-P19-20261229-080139758', 'FH-PTAN-P19-', '-yzlwv', 1027, 863, 'ikut tiket kilang 00040791 dan 034276; no. DN belum disahkan']].forEach(function (m) {
      var ids = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return m[4] + ('000000' + (m[6] + i)).slice(-6) + m[5]; });
      var pick = function (t) { return standingRows_(t, m[1]).filter(function (r) { return String(r.trip) === m[3]; }); };
      var dd = pick(D), ll = pick(L), all = dd.concat(ll), f = out.fixes[m[0]] = {};
      var have = readRows_(D, null).all.concat(readRows_(L, null).all).filter(function (r) { return ids.indexOf(String(r.id).replace(/-D$/, '')) >= 0 && /-D$/.test(r.id); }).length;
      f.n = [dd.length, sum(dd), ll.length, sum(ll), all.filter(function (r) { return ids.indexOf(r.id) >= 0; }).length, all.filter(function (r) { return day(r.date) === OLD && r.company === m[2]; }).length,
        ll.filter(function (r) { return day(r.date_cut) <= NEW; }).length];
      var want = [1, m[7], 7, m[7], 8, 8, 7];
      if (have === 8) { f.state = 'already done'; return; }
      if (have || JSON.stringify(f.n) !== JSON.stringify(want)) { f.state = 'STOP: counts differ'; f.want = want; f.have = have; return; }
      f.state = write ? 'written' : 'ready'; f.rows = 8;
      var again = function (r, more) { return Object.assign({}, r, { id: r.id + '-D', replaces: r.id, status: 'active', date: NEW, keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE' }, more); };
      by[D] = (by[D] || []).concat(dd.map(function (r) { return again(r, { note: (String(r.note || '') ? String(r.note) + ' · ' : '') + 'Tarikh dibetulkan: 29/12 → 28/12, ' + m[8] + ' (rekod jelas, peraturan 21/12).' }); }));
      by[L] = (by[L] || []).concat(ll.map(function (r) { return again(r, {}); }));
    });
    if (write) {
      Object.keys(by).forEach(function (t) { var sh = ss.getSheetByName(t), need = sh.getLastRow() + by[t].length - sh.getMaxRows(); if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need); });
      Object.keys(by).forEach(function (t) {
        var sh = ss.getSheetByName(t), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
        sh.getRange(sh.getLastRow() + 1, 1, by[t].length, head.length).setValues(by[t].map(function (row) { return head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }); }));
        out.wrote += by[t].length;
      });
      SpreadsheetApp.flush();
    }
  } finally { if (lock) lock.releaseLock(); PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('fixDn30Dec: ' + JSON.stringify(out)); }
  return out;
}
function fixDn30DecWrite() { return fixDn30Dec(true); }
