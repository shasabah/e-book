// ---------------- office one-off: the office fixes for the night of 31 Dec 2026 ----------------
//  A PTAN ticket 472128: approved by YC Lee, 30 Dec 2026, 10:36 am (Decisions Log part dari_24Dec_PindahSemakan; open item OI-194).
//    1,226 to 668 bunches, the same as its DN 8674; 13.26 MT stays. The 7 lots of 26 Dec (558) go off the ticket. 15 rows.
//  B MELU 24 Dec: approved by YC Lee, 30 Dec 2026, 12:20 pm (Decisions Log part dari_30Dec_SemakData; open item OI-170).
//    Harvest from the Meliau bunches book, 10 harvesters, 853 bunches. The book gives blocks 5 and 6 for the day, not for each man,
//    so the block stays blank with a note, as for every two-block day loaded before. 10 rows. The day is NOT closed here.
//  C MELU DN 7777, 7778, 7779: clear record mistake (rule of 21 Dec, confirmed 24 Dec 11:06 am; open item OI-223).
//    The phone dated them on the day they were keyed, 30 Dec. Their mill tickets A062595, A062617 and A028680 are of 26 Dec, and
//    the estate's own paper figure for 26 Dec is the same 19.73 MT. Date only: 6 DN lines and 16 lot lines, 1,011 bunches as before.
//  Not here: closing MELU 22 and 23 Dec (his closing rule of 30 Dec 9:13 pm: everyone present must have work keyed).
// New rows only (Rule 4). Each fix is written only when its counts match, under the lock. Worker codes only, no names here.
// fixNight31Dec() only counts. fixNight31DecWrite() writes. Running it again changes nothing.
function fixNight31Dec(write) {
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

    // A. PTAN ticket 472128 to the bunches of its DN 8674
    var T = 'FH_TICKET', B = 'FH_TICKET_BLOCK', H = 'FH_TICKET_HARV', OKA = 'sah YC Lee 30/12';
    function p(n) { return 'FH-PTAN-P10-' + ('000000' + n).slice(-6) + '-tmnqo'; }
    var stay = { 32: 2.184, 34: 3.097, 35: 2.898, 36: 1.985, 41: 1.409, 43: 1.687 }, off = [33, 37, 38, 39, 40, 42, 44], si = Object.keys(stay).map(function (k) { return p(k); }), oi = off.map(p);
    if (!done('A PTAN ticket 472128', [[T, p(30) + '-N'], [B, p(31) + '-N']].concat(si.map(function (i) { return [H, i + '-N']; }), oi.map(function (i) { return [H, i + '-X']; })))) {
      var on = function (r) { return String(r.ticket_no) === '472128'; }, t1 = stand(T, 'PTAN').filter(on), b1 = stand(B, 'PTAN').filter(on), h1 = stand(H, 'PTAN').filter(on);
      var hs = h1.filter(function (r) { return si.indexOf(r.id) >= 0; }), ho = h1.filter(function (r) { return oi.indexOf(r.id) >= 0; });
      var dn = stand('FH_DISPATCH', 'PTAN').filter(function (r) { return String(r.dn_no) === '8674'; }), dl = stand('FH_DISPATCH_LOT', 'PTAN').filter(function (r) { return String(r.dn_no) === '8674'; });
      var pair = function (l) { return l.map(function (r) { return r.work_id + '|' + Number(r.bunches); }).sort().join(','); };
      step('A PTAN ticket 472128', [inn(t1, [p(30)]), t1.length, sum(t1), t1.length ? Number(t1[0].nett_mt) : 0, inn(b1, [p(31)]), b1.length, sum(b1), h1.length, sum(h1), hs.length, sum(hs), ho.length, sum(ho),
          hs.filter(function (r) { return day(r.date_cut) === '2026-12-24'; }).length, ho.filter(function (r) { return day(r.date_cut) === '2026-12-26'; }).length, dn.length, sum(dn), pair(hs) === pair(dl)],
        [1, 1, 1226, 13.26, 1, 1, 1226, 13, 1226, 6, 668, 7, 558, 6, 7, 1, 668, true],
        t1.map(function (r) { return [T, again(r, '-N', { bunches: 668, lorry_bunches: 668, abw_kg: 19.85, note: note(r, '1,226 → 668 tandan, sama dengan DN 8674; berat tidak berubah (' + OKA + ').') })]; })
          .concat(b1.map(function (r) { return [B, again(r, '-N', { bunches: 668, note: note(r, '1,226 → 668 tandan, sama dengan DN 8674 (' + OKA + ').') })]; }))
          .concat(hs.map(function (r) { return [H, again(r, '-N', { abw_kg: 19.85, mt: stay[Number(r.id.slice(12, 18))] })]; }))
          .concat(ho.map(function (r) { return [H, again(r, '-X', { status: 'removed', note: note(r, 'Tuaian 26/12, bukan pada tiket ini (' + OKA + ').') })]; })));
    }

    // B. MELU 24 Dec, harvest from the bunches book
    var D4 = '2026-12-24', men = [['MELUSC260904', 103], ['MELUSC260307', 86], ['MELUSC260501', 187], ['MELUSC260502', 105], ['MELUSC261006', 52], ['MELUSC261008', 144], ['MELUSC260805', 81], ['MELUSC261011', 28], ['MELUSC261004', 28], ['MELUSC261203', 39]];
    var wid = function (m) { return 'IMP-MELU-HA-' + m[0] + '-1224'; };
    if (!done('B MELU 24 Dec harvest', men.map(function (m) { return ['FH_WORK', wid(m)]; }))) {
      var ppl = {}, mus = {}; stand('LIST_PEOPLE', 'MELU').forEach(function (r) { if (String(r.active).toUpperCase() !== 'N') ppl[r.worker_id] = true; });
      stand('FH_MUSTER', 'MELU').forEach(function (r) { if (day(r.date) === D4 && r.muster === 'H') mus[r.worker_id] = true; });
      step('B MELU 24 Dec harvest', [stand('FH_WORK', 'MELU').filter(function (r) { return day(r.date) === D4; }).length, men.filter(function (m) { return ppl[m[0]]; }).length, men.filter(function (m) { return mus[m[0]]; }).length,
          men.reduce(function (t, m) { return t + m[1]; }, 0)], [0, 10, 10, 853],
        men.map(function (m) { return ['FH_WORK', { id: wid(m), date: D4, company: 'SPLT', estate: 'MELU', keyed_by: 'IMPORT', keyed_at: now, status: 'active', worker_id: m[0], task_code: 'HA', unit: 'bunch', bunches: m[1],
          note: 'Data lama: buku BTS Meliau. Sah YC Lee 30/12. Hari itu blok 5,6; blok dan petak tiap penuai tidak direkod.', received_at: now }]; }));
    }

    // C. MELU DN 7777, 7778, 7779 to the day of their mill tickets
    var D = 'FH_DISPATCH', L = 'FH_DISPATCH_LOT', OLD = '2026-12-30', NEW = '2026-12-26';
    function q(n) { return 'FH-MELU-P22-' + ('000000' + n).slice(-6) + '-awq1j'; }
    [['7777', 'A062595', 378, [640, 641, 642], [643, 644, 645, 646, 647, 648, 649]], ['7778', 'A062617', 346, [650], [651, 652, 653]], ['7779', 'A028680', 287, [654, 655], [656, 657, 658, 659, 660, 661]]].forEach(function (m) {
      var name = 'C MELU DN ' + m[0], di = m[3].map(q), li = m[4].map(q);
      if (done(name, di.map(function (i) { return [D, i + '-D']; }).concat(li.map(function (i) { return [L, i + '-D']; })))) return;
      var is = function (r) { return String(r.dn_no) === m[0]; }, d = stand(D, 'MELU').filter(is), l = stand(L, 'MELU').filter(is), all = d.concat(l);
      var tk = stand(T, 'MELU').filter(function (r) { return String(r.do_no) === m[0] && String(r.ticket_no) === m[1] && day(r.date) === NEW; });
      step(name, [inn(d, di), d.length, sum(d), inn(l, li), l.length, sum(l), all.filter(function (r) { return day(r.date) === OLD; }).length, l.filter(function (r) { return day(r.date_cut) <= NEW; }).length, tk.length, sum(tk)],
        [di.length, di.length, m[2], li.length, li.length, m[2], di.length + li.length, li.length, 1, m[2]],
        d.map(function (r) { return [D, again(r, '-D', { date: NEW, note: note(r, 'Tarikh dibetulkan: 30/12 → 26/12, ikut tiket kilang ' + m[1] + ' (rekod jelas, peraturan 21/12).') })]; })
          .concat(l.map(function (r) { return [L, again(r, '-D', { date: NEW })]; })));
    });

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
  } finally { if (lock) lock.releaseLock(); PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('fixNight31Dec: ' + JSON.stringify(out)); }
  return out;
}
function fixNight31DecWrite() { return fixNight31Dec(true); }
