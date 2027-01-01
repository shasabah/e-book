// ---------------- office one-off: the office fixes for the night of 1 Jan 2027 ----------------
//  Three clear record mistakes (rule of 21 Dec, confirmed 24 Dec 11:06 am). No bunches, man-days, attendance or pay change.
//  A SSGT ticket 472362 (open item OI-135): the phone dated it on the day it was keyed, 31 Dec. The mill ticket and TONNAGE SSGT
//    (DEC26, row 21) say 30 Dec. Date only: the ticket and its grading, 14.90 MT and 66 rejects as before. 2 rows.
//  B PTAN, 43 Acres, 28 Dec (open item OI-135): the grading of the old one-entry ticket still stands, though that ticket was replaced
//    by one record for each ticket. Its 69 rejects are on 00040791 (26) and 00040795 (43), as in TONNAGE 43AC. It goes off. 1 row.
//    (FH_GRADING has no note column, so the reason for the grading rows stands here and in the Decisions Log.)
//  C PTAN, 43 Acres, 28 Dec (open item OI-204): ticket typed 094276 is 034276 in TONNAGE 43AC (row 17) and in the clerk's own first note;
//    the weights 7.22 / 4.96 / 2.26 are the same. Ticket number only: the ticket and its grading. 2 rows.
// New rows only (Rule 4). Each fix is written only when its counts match, under the lock.
// fixNight1Jan() only counts. fixNight1JanWrite() writes. Running it again changes nothing.
function fixNight1Jan(write) {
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
    function inn(l, ids) { return l.filter(function (r) { return ids.indexOf(r.id) >= 0; }).length; }
    function again(r, tail, more) { return Object.assign({}, r, { id: r.id + tail, replaces: r.id, status: 'active', keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE' }, more); }
    function note(r, t) { return (String(r.note || '') ? String(r.note) + ' · ' : '') + t; }
    // rows: [[tab, row]]; have: how many of them are in the sheet already
    function step(name, n, want, rows) {
      var f = out.fixes[name] = { n: n }, have = rows.filter(function (x) { return tab(x[0]).ids[x[1].id]; }).length;
      if (have || JSON.stringify(n) !== JSON.stringify(want)) { f.state = 'STOP: counts differ'; f.want = want; f.have = have; return; }
      f.state = write ? 'written' : 'ready'; f.rows = rows.length; rows.forEach(function (x) { queue.push(x); });
    }
    function done(name, list) {   // list: [[tab, id]]: every new row is in
      if (list.every(function (x) { return tab(x[0]).ids[x[1]]; })) { out.fixes[name] = { state: 'already done' }; return true; }
      return false;
    }

    var T = 'FH_TICKET', G = 'FH_GRADING', RJ = 'rekod jelas, peraturan 21/12';
    function rej(l) { return l.reduce(function (t, r) { return t + (Number(r.rej_ur) || 0) + (Number(r.rej_eb) || 0) + (Number(r.rej_rt) || 0); }, 0); }
    function mt(l) { return Math.round(l.reduce(function (t, r) { return t + (Number(r.nett_mt) || 0); }, 0) * 1000) / 1000; }
    function no(n) { return function (r) { return String(r.ticket_no) === n; }; }
    function on(d) { return function (r) { return day(r.date) === d; }; }

    // A. SSGT ticket 472362 to the day of the mill ticket
    var ta = 'FH-SSGT-P10-000466-tmnqo', ga = 'FH-SSGT-P10-000467-tmnqo';
    if (!done('A SSGT ticket 472362', [[T, ta + '-D'], [G, ga + '-D']])) {
      var t1 = stand(T, 'SSGT').filter(no('472362')), g1 = stand(G, 'SSGT').filter(no('472362'));
      step('A SSGT ticket 472362', [inn(t1, [ta]), t1.length, mt(t1), t1.filter(on('2026-12-31')).length, t1.filter(function (r) { return String(r.do_no) === '8561'; }).length, inn(g1, [ga]), g1.length, rej(g1), g1.filter(on('2026-12-31')).length],
        [1, 1, 14.9, 1, 1, 1, 1, 66, 1],
        t1.map(function (r) { return [T, again(r, '-D', { date: '2026-12-30', note: note(r, 'Tarikh dibetulkan: 31/12 → 30/12, ikut tiket kilang (' + RJ + ').') })]; })
          .concat(g1.map(function (r) { return [G, again(r, '-D', { date: '2026-12-30' })]; })));
    }

    // B. PTAN, 43 Acres: the grading of the replaced one-entry ticket goes off
    var gb = 'FH-PTAN-P10-000065-tmnqo';
    if (!done('B PTAN 43 Acres grading', [[G, gb + '-X']])) {
      var g2 = stand(G, 'PTAN').filter(on('2026-12-28')), old = g2.filter(function (r) { return r.id === gb; }), two = g2.filter(function (r) { return String(r.ticket_no) === '00040791' || String(r.ticket_no) === '00040795'; });
      step('B PTAN 43 Acres grading', [old.length, rej(old), two.length, rej(two), rej(g2), tab(T).rep['FH-PTAN-P10-000056-tmnqo'] ? 1 : 0, stand(T, 'PTAN').filter(function (r) { return old.length && String(r.ticket_no) === String(old[0].ticket_no); }).length],
        [1, 69, 2, 69, 138, 1, 0],
        old.map(function (r) { return [G, again(r, '-X', { status: 'removed' })]; }));
    }

    // C. PTAN, 43 Acres: ticket 094276 is 034276
    var tc = 'FH-PTAN-P10-000088-tmnqo', gc = 'FH-PTAN-P10-000089-tmnqo';
    if (!done('C PTAN ticket 034276', [[T, tc + '-N'], [G, gc + '-N']])) {
      var t3 = stand(T, 'PTAN').filter(no('094276')), g3 = stand(G, 'PTAN').filter(no('094276'));
      step('C PTAN ticket 034276', [inn(t3, [tc]), t3.length, mt(t3), t3.filter(on('2026-12-28')).length, inn(g3, [gc]), g3.length, rej(g3), stand(T, 'PTAN').filter(no('034276')).length, stand(G, 'PTAN').filter(no('034276')).length],
        [1, 1, 2.26, 1, 1, 1, 0, 0, 0],
        t3.map(function (r) { return [T, again(r, '-N', { ticket_no: '034276', note: note(r, 'No. tiket dibetulkan: 094276 → 034276, ikut TONNAGE 43AC (' + RJ + ').') })]; })
          .concat(g3.map(function (r) { return [G, again(r, '-N', { ticket_no: '034276' })]; })));
    }

    if (write && queue.length) {   // one write per tab, below the last row
      var by = {}; queue.forEach(function (x) { (by[x[0]] = by[x[0]] || []).push(x[1]); });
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
  } finally { if (lock) lock.releaseLock(); PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('fixNight1Jan: ' + JSON.stringify(out)); }
  return out;
}
function fixNight1JanWrite() { return fixNight1Jan(true); }
