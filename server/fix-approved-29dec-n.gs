// ---------------- office one-off: the office fixes for the night of 29 Dec 2026 ----------------
//  A MELU: the three worker changes YC Lee approved on 28 Dec 2026, 9:49 pm (Decisions Log part dari_24Dec_PindahSemakan;
//    open item OI-178): one approval row each in WORKER_LOG, the same as LULUS in the app. One already approved there is skipped.
//    On hold and not here: MELUSC261102 and MELUSC261204. LIST_PEOPLE, chits, work and pay are not touched.
//  B PTAN DN 8675: clear record mistake (rule of 21 Dec, confirmed 24 Dec 11:06 am; open item OI-201, part 2).
//    The phone dated it on the day it was keyed, 29 Dec. The lorry went on 26 Dec: ticket 472175, DO 8675, block 4 in the
//    Paitan tonnage book, and all 7 lots were harvested on 26 Dec. Date only: 1 DN line and 7 lot lines, 558 bunches as before.
// New rows only (Rule 4). Each fix is written only when its counts match, under the lock. Worker codes only, no names here.
// fixNight29Dec() only counts. fixNight29DecWrite() writes. Running it again changes nothing.
function fixNight29Dec(write) {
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
    function stand(name, est) { var c = tab(name); return c.rows.filter(function (r) { return r.estate === est && r.status === 'active' && !c.rep[r.id]; }); }
    function day(v) { return String(v).slice(0, 10); }
    function sum(l) { return l.reduce(function (t, r) { return t + (Number(r.bunches) || 0); }, 0); }
    // A. the worker changes: [code, kind, day, the waiting request]
    var st = workerStates_('MELU'), W = 'WORKER_LOG';
    [['MELUSC260903', 'absconded', '2026-12-11', 'WK-MELU-202612221559-8jto0'], ['MELUSC261005', 'absconded', '2026-12-11', 'WK-MELU-202612221600-k1130'],
      ['MELUSC261205', 'new', '2026-12-19', 'WK-MELU-202612221648-g8001']].forEach(function (m) {
      var o = st[m[0]] || {}, l = o.line || {}, id = 'OFC-MELU-WK-' + m[0] + '-1229';
      var later = stand(W, 'MELU').filter(function (r) { return r.worker_id === m[0] && String(r.keyed_at) > String((tab(W).ids[m[3]] || {}).keyed_at || '9'); }).length;
      var on = stand('LIST_PEOPLE', 'MELU').filter(function (r) { return r.worker_id === m[0] && String(r.active).toUpperCase() !== 'N'; }).length;
      var n = [String(l.id || ''), String(o.kind || ''), day(o.day || ''), !!o.pending, later, on], want = [m[3], m[1], m[2], true, 0, 1], f = out.fixes['MELU ' + m[0]] = { n: n };
      if (tab(W).ids[id] || (l.id === m[3] && !o.pending && o.approved)) { f.state = 'already done'; return; }
      if (JSON.stringify(n) !== JSON.stringify(want)) { f.state = 'STOP: counts differ'; f.want = want; return; }
      f.state = write ? 'written' : 'ready'; f.rows = 1;
      queue.push([W, { id: id, date: now.slice(0, 10), company: 'SPLT', estate: 'MELU', keyed_by: 'OWNER-FIX', keyed_at: now, phone: 'OFFICE', status: 'active', worker_id: m[0], name: l.name,
        kind: 'approved', day: m[2], note: 'Sah YC Lee 28/12', answered_by: 'OWNER-FIX', answered_at: now, received_at: now }]);
    });
    // B. DN 8675 to the day of its lorry
    var D = 'FH_DISPATCH', L = 'FH_DISPATCH_LOT', OLD = '2026-12-29', NEW = '2026-12-26';
    function id(n) { return 'FH-PTAN-P19-' + ('000000' + n).slice(-6) + '-yzlwv'; }
    function on75(r) { return Number(r.dn_no) === 8675; }
    var di = [id(1003)], li = [1004, 1005, 1006, 1007, 1008, 1009, 1010].map(id), dd = stand(D, 'PTAN').filter(on75), ll = stand(L, 'PTAN').filter(on75), all = dd.concat(ll);
    var nb = [dd.length, sum(dd), ll.length, sum(ll), all.filter(function (r) { return di.concat(li).indexOf(r.id) >= 0; }).length, all.filter(function (r) { return day(r.date) === OLD; }).length,
      ll.filter(function (r) { return day(r.date_cut) === NEW && Number(r.block) === 4; }).length], wb = [1, 558, 7, 558, 8, 8, 7];
    var fb = out.fixes['PTAN DN 8675'] = { n: nb }, have = di.map(function (i) { return tab(D).ids[i + '-D']; }).concat(li.map(function (i) { return tab(L).ids[i + '-D']; })).filter(Boolean).length;
    if (have === 8) fb.state = 'already done';
    else if (have || JSON.stringify(nb) !== JSON.stringify(wb)) { fb.state = 'STOP: counts differ'; fb.want = wb; fb.have = have; }
    else {
      fb.state = write ? 'written' : 'ready'; fb.rows = 8;
      var again = function (r, more) { return Object.assign({}, r, { id: r.id + '-D', replaces: r.id, status: 'active', date: NEW, keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE' }, more); };
      dd.forEach(function (r) { queue.push([D, again(r, { note: (String(r.note || '') ? String(r.note) + ' · ' : '') + 'Tarikh dibetulkan: 29/12 → 26/12, ikut tiket kilang 472175 (rekod jelas, peraturan 21/12).' })]); });
      ll.forEach(function (r) { queue.push([L, again(r, {})]); });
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
  } finally { if (lock) lock.releaseLock(); PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('fixNight29Dec: ' + JSON.stringify(out)); }
  return out;
}
function fixNight29DecWrite() { return fixNight29Dec(true); }
