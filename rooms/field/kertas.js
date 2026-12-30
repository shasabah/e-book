// Field & Harvest: Rekod › Borang · four more records checked against paper (Rekod susun baru, Part C).
// Brief_Rekod_Susun_Baru v1.0 §5 Part C, signed by YC Lee 30 Dec 2026 2:39 pm; "Ok build c", 30 Dec 2026 7:31 pm.
//   T = harvester bunch record · D = DN book · A = attendance book · H = rain form
// - The clerk lays the paper beside it and taps each day: once same, twice different. One tap a day for each record.
// - Nothing else is keyed here. A wrong figure is corrected where it was keyed (Kerja, DN, the chit), then ticked again.
// - A tick keeps the mark of the day's figures. When the figures change, the office no longer counts the tick (kertas_).
// - 4 clean weeks for a record, and YC Lee's word, before its paper stops. Behind Ciri baru "rekodtanda", with "rekodbaru".
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var TAB = 'FH_FORMCHECK', busy = '', askedAt = {}, bad = {}, jump = '', NEED = 4;
  var REC = {
    T: ['Rekod tandan penuai', 'Harvester bunch record', 'Tandan setiap penuai, hari itu', 'Each harvester\'s bunches that day', 'Staf betulkan di Kerja', 'The staff corrects it in Work'],
    D: ['Buku DN', 'DN book', 'Nombor DN dan tandan setiap lori', 'DN number and bunches of each lorry', 'Betulkan di Ramp & lori', 'Correct it in Ramp & lorry'],
    A: ['Buku kehadiran', 'Attendance book', 'Siapa hadir, siapa tidak', 'Who came, who did not', 'Minta staf betulkan chit', 'Ask the staff to fix the chit'],
    H: ['Borang hujan', 'Rain form', 'Bacaan tolok, hari hujan itu turun', 'Gauge reading, the day the rain fell', 'Minta staf betulkan chit', 'Ask the staff to fix the chit'] };
  var ORDER = ['T', 'D', 'A', 'H'];
  function esc(s) { return EA.ui.esc(s); }
  function key(e, m) { return 'fh.kertas.' + e + '.' + m; }
  function on(e) { return !!(EA.baru && EA.baru('rekodtanda', e) && EA.baru('rekodbaru', e)); }
  function canTick(u) { return !!u && (u.role === 'Clerk' || u.role === 'Owner'); }
  function n0(n) { return Number(n || 0).toLocaleString('en-US'); }
  function wd(d) { return EA.t(['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])[new Date(d + 'T00:00:00').getDay()] + ' ' + Number(d.slice(8)) + '/' + Number(d.slice(5, 7)); }
  // The office's answer, with this phone's ticks that still wait to be sent laid on top.
  function data(e, m) {
    var a = EA.local.get(key(e, m), null); if (!a || !a.recs) return null;
    a = JSON.parse(JSON.stringify(a));
    (EA.local.get('ea.queue', []) || []).forEach(function (it) {
      var r = it && it.row; if (!r || !!it.pr !== !!EA.practice() || it.tab !== TAB || r.estate !== e || r.month !== m) return;
      lay(a, r, (EA.currentUser() || {}).name);
    });
    return a;
  }
  function lay(a, r, name) {
    var x = a.recs[String(r.form).replace('REC-', '')], d = x && x.days.filter(function (y) { return y.d === r.date; })[0];
    if (!d) return; d.was = '';
    if (r.result === 'none') { d.r = ''; d.by = ''; } else if (d.sig === r.note) { d.r = r.result; d.by = name; } else { d.r = ''; d.was = r.result; }
  }
  function count(x) { var c = { all: x.days.length, same: 0, diff: 0 }; x.days.forEach(function (d) { if (d.r) c[d.r]++; }); return c; }
  function clean(x) { return (x.weeks || []).filter(function (w) { return w.over && w.work && w.same === w.work; }).length; }
  function fact(k, d) {
    if (k === 'T') return d.v ? [n0(d.v) + EA.t(' tandan', ' bunches'), d.n + EA.t(' penuai', ' harvesters')] : [EA.t('Tiada tuai', 'No harvest'), ''];
    if (k === 'D') return d.n ? [d.n + EA.t(' lori · ', d.n === 1 ? ' lorry · ' : ' lorries · ') + n0(d.v) + EA.t(' tandan', ' bunches'), 'DN ' + d.t] : [EA.t('Tiada lori', 'No lorry'), ''];
    if (k === 'A') return [d.v + EA.t(' hadir', ' came'), d.n + EA.t(' tidak', ' did not')];
    return d.v === '' ? [EA.t('Tiada bacaan', 'No reading'), ''] : [d.v + ' mm', Number(d.v) > 0 ? '' : EA.t('tiada hujan', 'no rain')];
  }
  function weeks(a, x, month) {
    if (month < String(a.cleanFrom).slice(0, 7)) return '<div class="fm-note"><b>' + EA.t('Bulan latihan.', 'Practice month.') + '</b> ' + EA.t('Tidak dikira untuk 4 minggu bersih.', 'Not counted for the 4 clean weeks.') + '</div>';
    var n = clean(x);
    return '<div class="fm-wk"><b>' + Math.min(n, NEED) + ' / ' + NEED + EA.t(' minggu bersih', ' clean weeks') + '</b><small>' + EA.t('Setiap hari minggu itu sama dengan kertas', 'Every day of that week is the same as paper') + '</small><div class="fm-w4">' +
      (x.weeks || []).slice(-4).map(function (w) {
        var k = w.diff ? 'x' : w.over && w.work && w.same === w.work ? 't' : '';
        return '<span class="' + k + '">' + Number(w.a.slice(8)) + '/' + Number(w.a.slice(5, 7)) + '<i>' + (w.diff ? w.diff + ' ✗' : !w.work ? '—' : k ? '✓' : w.same + '/' + w.work) + '</i></span>';
      }).join('') + '</div>' + (n >= NEED ? '<p class="fm-ok">' + EA.t('Cukup 4 minggu. Kertas berhenti bila YC Lee beritahu.', '4 weeks reached. The paper stops when YC Lee says so.') + '</p>' : '') + '</div>';
  }
  function html(estate, month, user, k) {
    var a = data(estate, month), id = key(estate, month), R = REC[k];
    if (!a) return '<p class="hint" id="kt-wait">' + (bad[id] === 'old' ? EA.t('Pejabat belum ada semakan ini. Pemilik perlu kemas kini skrip pejabat.', 'The office does not have this check yet. The Owner must update the office script.') :
      bad[id] ? EA.t('Tiada jawapan pejabat. Cuba bila ada isyarat.', 'No answer from the office. Try when there is signal.') : EA.t('Sedang tanya pejabat…', 'Asking the office…')) + '</p>';
    var x = a.recs[k], tick = canTick(user), c = count(x);
    if (!c.all) return weeks(a, x, month) + '<p class="hint">' + EA.t('Tiada rekod bulan ini.', 'No records this month.') + '</p>';
    var again = x.days.filter(function (d) { return !d.r && d.was; }).length;
    return weeks(a, x, month) +
      '<p class="hint">' + (tick ? EA.t('Letak kertas di sebelah. Tekan kotak: sekali ✓ sama, dua kali ✗ beza.', 'Lay the paper beside it. Tap the box: once ✓ same, twice ✗ different.') : EA.t('Kerani tanda setiap hari.', 'The clerk ticks each day.')) + '</p>' +
      (c.diff ? '<div class="fm-bad"><b>' + c.diff + EA.t(' hari beza dengan kertas.', c.diff === 1 ? ' day different from paper.' : ' days different from paper.') + '</b> ' + EA.t(R[4], R[5]) + EA.t(', kemudian tanda semula.', ', then tick again.') + '</div>' : '') +
      (again ? '<div class="fm-note"><b>↻ ' + again + EA.t(' hari', again === 1 ? ' day' : ' days') + '</b> ' + EA.t('berubah selepas ditanda. Semak semula.', 'changed after the tick. Check again.') + '</div>' : '') +
      '<section class="card rk-card kt-card"><h2>' + EA.t(R[2], R[3]) + '<small>' + c.same + ' / ' + c.all + EA.t(' hari sama', ' days same') + '</small></h2>' +
      x.days.map(function (d) {
        var f = fact(k, d), s = d.r === 'same' ? 't' : d.r === 'diff' ? 'x' : d.was ? 'w' : '', m = s === 't' ? '✓' : s === 'x' ? '✗' : s === 'w' ? '↻' : '';
        var say = s === 't' ? EA.t('sama', 'same') : s === 'x' ? EA.t('beza', 'different') : EA.t('belum ditanda', 'not ticked');
        return '<div class="kt-r' + (s === 'x' ? ' bad' : '') + '"><button type="button" class="kt-d" data-rkday="' + d.d + '"><b>' + esc(wd(d.d)) + '</b><span>' + esc(f[0]) + (f[1] ? '<em>' + esc(f[1]) + '</em>' : '') + '</span></button>' +
          (tick ? '<button type="button" class="kt-k ' + s + '" data-kt="' + d.d + '" aria-label="' + esc(wd(d.d) + ' · ' + say) + '">' + m + '</button>' : '<span class="kt-k ' + s + '" aria-label="' + say + '">' + m + '</span>') + '</div>';
      }).join('') + '</section><p class="hint">' + EA.t('Tekan hari untuk buka rekod penuh hari itu.', 'Tap a day to open its full record.') + '</p>';
  }
  function save(estate, month, k, day, result, sig) {
    var row = EA.save(TAB, 'FH', estate, { month: month, date: day, form: 'REC-' + k, kind: 'tick', result: result, note: sig });
    var a = EA.local.get(key(estate, month), null);
    if (a && a.recs) { lay(a, row, (EA.currentUser() || {}).name); EA.local.set(key(estate, month), a); }
    askedAt[key(estate, month)] = Date.now();
  }
  async function ask(estate, month, redraw) {
    var id = key(estate, month); if (busy === id) return; busy = id; askedAt[id] = Date.now();
    var j = null; try { j = EA.askFull ? await EA.askFull('kertas', { estate: estate, month: month }) : await EA.ask('kertas', { estate: estate, month: month }); } catch (e) {}
    busy = '';
    if (j && j.ok && j.recs) { bad[id] = ''; EA.local.set(id, { at: j.at, recs: j.recs, cleanFrom: j.cleanFrom }); }
    else bad[id] = j && /unknown_action|bad_action/.test(String(j.error)) ? 'old' : 'no';
    redraw();
  }
  function wire(box, ctx, month, k, redraw) {
    if (!box) return;
    var e = ctx.estate, id = key(e, month);
    if (jump !== k + id) { jump = k + id; var x1 = box.querySelector('.kt-r.bad'); if (x1 && x1.scrollIntoView) x1.scrollIntoView({ block: 'center' }); }   // opens at the first day that differs
    box.querySelectorAll('[data-kt]').forEach(function (b) { b.onclick = function () {
      var a = data(e, month), d = a && a.recs[k].days.filter(function (y) { return y.d === b.dataset.kt; })[0]; if (!d) return;
      save(e, month, k, d.d, d.r === 'same' ? 'diff' : d.r === 'diff' ? 'none' : 'same', d.sig); redraw();
    }; });
    if (!askedAt[id] || Date.now() - askedAt[id] > 45000) ask(e, month, redraw);
  }
  // The lines of the Borang tile: each with how far it agrees with the paper, from what the phone already holds.
  function lines(estate, month) {
    var a = data(estate, month);
    return ORDER.map(function (k) { var c = a ? count(a.recs[k]) : null; return { k: 'kt' + k, n: EA.t(REC[k][0], REC[k][1]), s: c && c.all ? c.same + ' / ' + c.all + EA.t(' hari sama', ' days same') + (c.diff ? ' · ' + c.diff + EA.t(' beza', ' different') : '') : EA.t(REC[k][2], REC[k][3]), o: { view: 'kertas' + k } }; });
  }
  EA.fh.kertas = { on: on, html: html, wire: wire, lines: lines, data: data, name: function (k) { return EA.t(REC[k][0], REC[k][1]); }, reset: function () { askedAt = {}; jump = ''; } };
})();
