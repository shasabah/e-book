// ---------------- office: Kawananan harvester days, as a record (Brief_Kawananan_Hari_Penuai v1.0, signed 29 Dec 2026) ----------------
// Every name in the estate's bunches book has one state a day: harvested, or the book's mark, or not marked. The data is in
// kwnn-data.gs (office only, never on GitHub), made by tools/kwnn_bunches.py:
//   KWNN_DAY_ = [{ month: 'yyyy-MM', days: { dd: [total, ha, A, RD, PR, LD, L, S, OT, not marked] }, held: { dd: [lines, bunches, 'WHY:lines:bunches …'] },
//                  nocode: { dd: marks of men with no usable code }, rows: ['code|phase|dd:A,dd:RD', …] }]
// Written to REC_HARVDAY: one row a man and marked day (kind M), one row a day with the counts (kind D). A record only.
// Count first: a day whose counts do not add up, or whose marks are not all accounted for, is not loaded at all.
// A mark the book changes gets a new row that replaces the old one; a mark the book takes away is replaced by a
// "removed" row (Rule 4). kwnnHari() only counts. kwnnHariWrite() writes. A second run adds nothing.
function kwnnHari(write) {
  var was = PRACTICE_, T = 'REC_HARVDAY', MK = ['A', 'RD', 'PR', 'LD', 'L', 'S', 'OT'];
  var out = { book: '', write: !!write, months: [], marks: 0, days: 0, same: 0, changed: 0, removed: 0, notOnList: [], badLine: 0, dayOff: [], held: 0, heldBunches: 0 };
  try {
    if (typeof KWNN_DAY_ === 'undefined') { out.error = 'no_data_file'; return out; }
    if (!ROOM_TABS[T]) ROOM_TABS[T] = ['kind', 'worker_id', 'mark', 'phase', 'total', 'ha', 'a', 'rd', 'pr', 'ld', 'l', 's', 'ot', 'nm', 'held', 'held_bunches', 'held_why', 'note'];
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), est = 'KWNN', co = ESTATE_COMPANY[est] || 'PJSB', now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), stamp = now.replace(/[^0-9]/g, ''), rows = [];
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var listed = {}; standingRows_('LIST_PEOPLE', est).forEach(function (r) { listed[String(r.worker_id)] = true; });
    var have = {}; standingRows_(T, est).forEach(function (r) { have[r.kind + '|' + (r.kind === 'M' ? r.worker_id : '') + '|' + String(r.date).slice(0, 10)] = r; });
    function row(id, date, x) {
      var o = { id: id, date: date, company: co, estate: est, keyed_by: IMPORT_BY, keyed_at: now, phone: '', status: 'active', replaces: '', received_at: now, note: 'Buku tandan KWNN. Brief_Kawananan_Hari_Penuai.' };
      Object.keys(x).forEach(function (k) { o[k] = x[k]; }); return o;
    }
    function put(key, r, sameAs) {
      var old = have[key];
      if (old) {
        if (sameAs(old)) { out.same++; return; }
        out.changed++; r.id += '-P' + stamp; r.replaces = old.id;
      } else if (r.kind === 'M') out.marks++; else out.days++;
      rows.push(r);
    }
    KWNN_DAY_.forEach(function (mo) {
      out.months.push(mo.month);
      var byDay = {}, want = {}, bad = {};
      mo.rows.forEach(function (s) {
        var p = String(s).split('|');
        if (!listed[p[0]]) { if (out.notOnList.indexOf(p[0]) < 0) out.notOnList.push(p[0]); return; }
        String(p[2] || '').split(',').forEach(function (x) {
          var y = x.split(':'), dd = ('0' + y[0]).slice(-2), k = y[1];
          if (!/^\d{2}$/.test(dd) || MK.indexOf(k) < 0 || want[p[0] + '|' + dd]) { out.badLine++; return; }
          want[p[0] + '|' + dd] = { w: p[0], ph: p[1], dd: dd, k: k };
          var b = byDay[dd] || (byDay[dd] = { n: 0 }); b.n++; b[k] = (b[k] || 0) + 1;
        });
      });
      Object.keys(byDay).forEach(function (dd) { if (!mo.days[dd]) bad[dd] = 1; });
      Object.keys(mo.days).forEach(function (dd) {
        var c = mo.days[dd], b = byDay[dd] || { n: 0 }, sum = 0, marks = 0;
        for (var i = 1; i < 10; i++) sum += Number(c[i]) || 0;
        MK.forEach(function (k, i) { marks += Number(c[2 + i]) || 0; if ((b[k] || 0) > (Number(c[2 + i]) || 0)) bad[dd] = 1; });
        if (c.length !== 10 || sum !== Number(c[0]) || b.n + (Number((mo.nocode || {})[dd]) || 0) !== marks) bad[dd] = 1;
      });
      Object.keys(bad).sort().forEach(function (dd) { out.dayOff.push(mo.month + '-' + dd); });
      Object.keys(want).forEach(function (q) {
        var m = want[q]; if (bad[m.dd]) return;
        var date = mo.month + '-' + m.dd;
        put('M|' + m.w + '|' + date, row('IMP-KWNN-HM-' + m.w + '-' + date.slice(2).replace(/-/g, ''), date, { kind: 'M', worker_id: m.w, mark: m.k, phase: m.ph }), function (o) { return String(o.mark) === m.k; });
      });
      Object.keys(mo.days).sort().forEach(function (dd) {
        if (bad[dd]) return;
        var c = mo.days[dd], h = (mo.held || {})[dd] || [0, 0, ''], date = mo.month + '-' + dd;
        out.held += h[0]; out.heldBunches += h[1];
        var F = ['total', 'ha', 'a', 'rd', 'pr', 'ld', 'l', 's', 'ot', 'nm'], x = { kind: 'D', worker_id: '', held: h[0], held_bunches: h[1], held_why: h[2] };
        F.forEach(function (k, i) { x[k] = c[i]; });
        put('D||' + date, row('IMP-KWNN-HD-' + date.slice(2).replace(/-/g, ''), date, x), function (o) {
          return F.concat(['held', 'held_bunches']).every(function (k) { return Number(o[k]) === Number(x[k]); }) && String(o.held_why) === String(x.held_why);
        });
        // a mark that was loaded and is not in the book any more (he harvested after all, or the cell was cleared)
        Object.keys(have).forEach(function (key) {
          var r = have[key];
          if (r.kind !== 'M' || String(r.date).slice(0, 10) !== date || want[r.worker_id + '|' + dd]) return;
          out.removed++; rows.push(row(r.id + '-X' + stamp, date, { kind: 'M', worker_id: r.worker_id, mark: r.mark, phase: r.phase, status: 'removed', replaces: r.id }));
        });
      });
    });
    if (out.notOnList.length || out.badLine) { out.error = 'not_written'; return out; }   // all or nothing
    if (write && rows.length) {
      var sh = roomTab_(ss, T), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var v = rows.map(function (r) { return head.map(function (c) { return plain(r[c] === undefined ? '' : r[c]); }); });
      sh.getRange(sh.getLastRow() + 1, 1, v.length, head.length).setValues(v);
    }
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; if (write) newGen_(); }
  Logger.log('kwnnHari: ' + JSON.stringify(out) + ' (live sheet only)');
  return out;
}
function kwnnHariWrite() { return kwnnHari(true); }
