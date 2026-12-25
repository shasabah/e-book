// Field & Harvest: Rekod › Kadar upah · the piece rate form, Part A (1.148). Brief_Borang_Kadar_Upah v1.0, signed by YC Lee
// 25 Dec 2026 ("Sign 5"); sample "E-Book piece rate form". The month page of the paper "Field Maintenance Contractor Payment
// Summary": one box per work and block, one line per worker: quantity, man-days, rate, amount.
// - Quantity and man-days come from Kerja. The rate comes from the approved rate list in the office and cannot be typed here.
// - No rate, no amount: "tiada kadar" in red, never a guess.
// - Ringgit shows for the clerk, the manager, HQ and the Owner only (the office sends none to anyone else).
// - The clerk marks each box same as paper or different, then DISEMAK; the manager approves the month (kadar_ in server/core.gs).
// - Latihan shows made-up rates, never the real list. Behind Ciri baru "Borang kadar upah" (kadar).
// Part B (not here): harvest and its incentive, the mandore incentive, asking for a new rate.
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var TAB = 'FH_FORMCHECK', sel = '', busyKey = '', askedAt = {}, bad = {};
  var UNIT = { Ha: ['Ha', 'Ha'], day: ['Hari', 'Day'], palm: ['Pokok', 'Palm'], bag: ['Beg', 'Bag'], kg: ['KG', 'KG'], MT: ['MT', 'MT'] };
  function esc(s) { return EA.ui.esc(s); }
  function key(e, m) { return 'fh.kadar.' + e + '.' + m; }
  function daysIn(m) { var x = new Date(m + '-01T00:00:00'); return new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); }
  function rm(n) { return Number(n || 0).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function q(n, u) { n = Math.round(Number(n) * 100) / 100; return u === 'Ha' ? n.toFixed(2) : n.toLocaleString('en'); }
  function ulab(u) { var x = UNIT[u] || [u, u]; return EA.t(x[0], x[1]); }
  function jobName(k) { var t = EA.lists.task(k); return t ? EA.t(t.bm, t.en) : k; }
  function estName(code) { var e = (EA.lists.estates || []).find(function (x) { return x.code === code; }); return e ? EA.t(e.bm, e.en) : code; }
  function monthName(m, en) { return ((en ? 'January February March April May June July August September October November December' : 'Januari Februari Mac April Mei Jun Julai Ogos September Oktober November Disember').split(' '))[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(0, 4); }
  function dmy(at) { at = String(at); return Number(at.slice(8, 10)) + '/' + Number(at.slice(5, 7)) + '/' + at.slice(0, 4) + ' ' + at.slice(11, 16); }
  function dm(d) { d = String(d); return d < '2000' ? '' : Number(d.slice(8, 10)) + '/' + Number(d.slice(5, 7)) + '/' + d.slice(0, 4); }
  function canTick(u) { return !!u && (u.role === 'Clerk' || u.role === 'Owner'); }
  function canPass(u) { return !!u && (u.role === 'Manager' || u.role === 'Owner'); }
  function boxName(b) { return jobName(b.task) + (b.block ? ' · ' + EA.t('Blok ', 'Block ') + b.block : ''); }

  // The office's answer, with this phone's own checks that are still waiting to be sent laid on top.
  function data(e, m) {
    var a = EA.local.get(key(e, m), null); if (!a || !a.boxes) return null;
    a = JSON.parse(JSON.stringify(a));
    (EA.local.get('ea.queue', []) || []).forEach(function (it) {
      var r = it && it.row; if (!r || !!it.pr !== !!EA.practice() || it.tab !== TAB || r.estate !== e || r.month !== m || String(r.form).slice(0, 2) !== 'KU') return;
      lay(a, r, r.keyed_at, (EA.currentUser() || {}).name, r.keyed_by);
    });
    return a;
  }
  function lay(a, r, at, name, code) {
    if (r.kind === 'tick') {
      var b = a.boxes.find(function (x) { return 'KU|' + x.k === r.form; }); if (!b) return;
      b.tick = r.result === 'none' ? { r: '' } : { r: r.result, by: name, at: at }; a.checked = null; a.approved = null;
    } else a[r.kind] = { by: name, at: at, code: code };
  }
  function count(a) { var s = 0, x = 0; a.boxes.forEach(function (b) { if (b.tick.r === 'same') s++; else if (b.tick.r === 'diff') x++; }); return { all: a.boxes.length, same: s, diff: x }; }
  function rateLine(b) {
    if (!b.rates) return '';
    var miss = b.lines.filter(function (l) { return l.miss; })[0];
    return (b.rates.length ? b.rates.map(function (r) {
      return '<p class="ku-rate">🔒 <b>RM ' + rm(r.rate) + '</b> / ' + esc(ulab(r.unit)) + (dm(r.from) ? '<small>' + EA.t('berkuat kuasa ', 'in force from ') + esc(dm(r.from)) + '</small>' : '') + '</p>';
    }).join('') : '') + (miss ? '<p class="ku-rate no"><b>' + EA.t('Tiada kadar', 'No rate') + '</b><small>' + (miss.miss === 'unit' ? EA.t('Kadar ada tetapi tiada unit. Ibu Pejabat lengkapkan senarai kadar.', 'There is a rate but it has no unit. HQ completes the rate list.') :
      miss.miss === 'other' ? EA.t('Kadar kerja ini dalam unit lain daripada yang dikunci di Kerja (cth. kadar ikut Ha, kerja dikunci ikut hari). Jumlah tidak dikira.', 'The rate for this work is in another unit than the one keyed in Kerja (for example a rate per Ha, work keyed by the day). No amount is worked out.') :
      miss.miss === 'many' ? EA.t('Lebih daripada satu kadar untuk kerja dan unit ini (cth. ikut berat baja atau fasa). E-Book tidak memilih. Jumlah tidak dikira.', 'More than one rate for this work and unit (for example by fertilizer weight or phase). E-Book does not choose. No amount is worked out.') :
      EA.t('Tiada kadar yang diluluskan untuk kerja ini. Jumlah tidak dikira.', 'No approved rate for this work. No amount is worked out.')) + '</small></p>' : '');
  }
  function table(b, see, print) {
    var h = '<table class="ku-t' + (print ? ' pr' : '') + '"><thead><tr><th class="l">' + EA.t('Nama', 'Name') + '</th><th>Unit</th><th>' + EA.t('Hari', 'M/Day') + '</th>' + (see ? '<th>' + EA.t('Kadar', 'Rate') + '</th><th>' + EA.t('Jumlah RM', 'Amount RM') + '</th>' : '') + '</tr></thead><tbody>', md = 0;
    b.lines.forEach(function (l) {
      md += l.md;
      h += '<tr><td class="l">' + esc(l.name) + '</td><td>' + esc(q(l.qty, l.unit) + ' ' + ulab(l.unit)) + '</td><td>' + l.md + '</td>' +
        (see ? (l.miss ? '<td class="no" colspan="2">' + EA.t('tiada kadar', 'no rate') + '</td>' : '<td>' + (l.rate == null ? '*' : rm(l.rate)) + '</td><td>' + rm(l.amt) + '</td>') : '') + '</tr>';
    });
    return h + '<tr class="tot"><td class="l">' + EA.t('Jumlah', 'Total') + '</td><td></td><td>' + md + '</td>' + (see ? '<td></td><td>' + rm(b.total) + '</td>' : '') + '</tr></tbody></table>';
  }
  function oneHtml(b, a, user) {
    var tick = canTick(user) && !a.checked, t = b.tick;
    var h = rateLine(b) + '<div class="fm-scroll">' + table(b, a.see) + '</div>' +
      (b.lines.some(function (l) { return a.see && !l.miss && l.rate == null; }) ? '<p class="hint">* ' + EA.t('Kadar berubah dalam bulan ini. Jumlah ikut kadar pada hari kerja.', 'The rate changed during the month. The amount follows the rate on the day of the work.') + '</p>' : '');
    if (t.was) h += '<div class="fm-note"><b>↻</b> ' + EA.t('Kerja berubah selepas ditanda. Semak semula kotak ini.', 'Kerja changed after the tick. Check this box again.') + '</div>';
    if (tick) h += '<div class="ku-two"><button type="button" class="btn' + (t.r === 'same' ? ' btn-main' : '') + '" data-kt="same" aria-pressed="' + (t.r === 'same') + '">✓ ' + EA.t('SAMA DENGAN KERTAS', 'SAME AS PAPER') + '</button>' +
      '<button type="button" class="btn ku-x' + (t.r === 'diff' ? ' on' : '') + '" data-kt="diff" aria-pressed="' + (t.r === 'diff') + '">✗ ' + EA.t('BEZA', 'DIFFERENT') + '</button></div>';
    else if (t.r) h += '<p class="hint">' + (t.r === 'same' ? '✓ ' + EA.t('Sama dengan kertas', 'Same as paper') : '✗ ' + EA.t('Beza dengan kertas', 'Different from paper')) + ' · ' + esc(t.by || '') + '</p>';
    if (t.r === 'diff') h += '<div class="fm-bad"><b>' + EA.t('Beza dengan kertas.', 'Different from paper.') + '</b> ' + EA.t('Kuantiti salah: staf betulkan di Kerja. Kadar salah: beritahu Ibu Pejabat.', 'Wrong quantity: the staff corrects it in Kerja. Wrong rate: tell HQ.') + '</div>';
    return h;
  }
  function html(estate, month, user) {
    var a = data(estate, month), k = key(estate, month);
    if (!a) return '<p class="hint" id="ku-wait">' + (bad[k] === 'old' ? EA.t('Pejabat belum ada borang ini. Pemilik perlu kemas kini skrip pejabat.', 'The office has no piece rate form yet. The Owner must update the office script.') :
      bad[k] ? EA.t('Tiada jawapan pejabat. Cuba bila ada isyarat.', 'No answer from the office. Try when there is signal.') : EA.t('Sedang tanya pejabat…', 'Asking the office…')) + '</p>';
    var top = a.demo ? '<div class="fm-note"><b>' + EA.t('Latihan: kadar contoh.', 'Practice: made-up rates.') + '</b> ' + EA.t('Bukan kadar sebenar.', 'Not the real rates.') + '</div>' : '';
    if (!a.boxes.length) return top + '<p class="hint">' + EA.t('Tiada kerja berkadar bulan ini.', 'No piece rate work this month.') + '</p>';
    var c = count(a), full = c.same === c.all, b0 = a.boxes.find(function (x) { return x.k === sel; }) || null;
    if (!b0) sel = '';
    var h = top + '<div class="fm-sum">' + (a.see ? '<div><b>' + rm(a.total) + '</b><small>RM ' + EA.t('bulan ini', 'this month') + '</small></div>' : '') + '<div><b>' + c.all + '</b><small>' + EA.t('kotak', 'boxes') + '</small></div><div><b>' + c.same + ' / ' + c.all + '</b><small>' + EA.t('sama kertas', 'same as paper') + '</small></div>' +
      (a.see && a.missing ? '<div class="no"><b>' + a.missing + '</b><small>' + EA.t('tiada kadar', 'no rate') + '</small></div>' : '') + '</div>' +
      (!a.see ? '<p class="hint">' + EA.t('Kuantiti dan hari kerja sahaja. Kadar dan jumlah untuk Kerani, Pengurus dan Ibu Pejabat.', 'Quantity and man-days only. Rate and amount are for the clerk, the manager and HQ.') + '</p>' : '') + '<div class="fm-list">';
    h += a.boxes.map(function (b) {
      var on = b === b0, t = b.tick, pill = t.r === 'same' ? ['ok', '✓'] : t.r === 'diff' ? ['no', '✗ ' + EA.t('beza', 'different')] : a.see && b.miss ? ['no', EA.t('tiada kadar', 'no rate')] : ['', t.was ? '↻' : EA.t('belum', 'not yet')];
      return '<button type="button" class="fm-f' + (on ? ' on' : '') + '" data-kb="' + esc(b.k) + '" aria-expanded="' + on + '"><span><b>' + esc(boxName(b)) + '</b><small>' + esc(b.task) + ' · ' + b.lines.length + EA.t(' baris', ' lines') + (a.see ? (b.miss && !b.total ? ' · ' + EA.t('tiada kadar', 'no rate') : ' · RM ' + rm(b.total)) : '') + '</small></span><span class="fm-p ' + pill[0] + '">' + esc(pill[1]) + '</span></button>' +
        (on ? '<div class="fm-one">' + oneHtml(b, a, user) + '</div>' : '');
    }).join('') + '</div>';
    function step(on, nr, inner) { return '<div class="fm-st' + (on ? ' on' : '') + '"><i>' + (on ? '✓' : nr) + '</i><div>' + inner + '</div></div>'; }
    h += step(true, 1, '<b>' + EA.t('Disediakan · Staf bertugas', 'Prepared · Staff in charge') + '</b><small>' + EA.t('Kuantiti dari Kerja, setiap hari', 'Quantities from Kerja, every day') + '</small>') +
      step(a.checked, 2, a.checked ? '<b>' + EA.t('Disemak · ', 'Checked · ') + esc(a.checked.by) + '</b><small>' + esc(dmy(a.checked.at)) + '</small>' :
        canTick(user) ? '<button type="button" class="btn btn-main" data-ks="checked"' + (full ? '' : ' disabled') + '>CHECKED<small>DISEMAK' + (full ? '' : EA.t(' · tanda semua kotak dahulu', ' · mark every box first')) + '</small></button>' : '<b>' + EA.t('Disemak · Kerani', 'Checked · Clerk') + '</b><small>' + EA.t('belum', 'not yet') + '</small>') +
      step(a.approved, 3, a.approved ? '<b>' + EA.t('Diluluskan · ', 'Approved · ') + esc(a.approved.by) + '</b><small>' + esc(dmy(a.approved.at)) + '</small>' :
        canPass(user) ? '<button type="button" class="btn btn-main" data-ks="approved"' + (a.checked ? '' : ' disabled') + '>APPROVE THIS MONTH<small>LULUS BULAN INI' + (a.checked ? '' : EA.t(' · selepas kerani', ' · after the clerk')) + '</small></button>' : '<b>' + EA.t('Diluluskan · Pengurus', 'Approved · Manager') + '</b><small>' + EA.t('belum', 'not yet') + '</small>');
    if (a.see) h += '<button type="button" class="rk-print" id="ku-print"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg><span>PRINT<small>CETAK</small></span></button>';
    return h + '<p class="hint">' + EA.t('Kuantiti dari Kerja. Kadar dari senarai kadar yang diluluskan. Ini rekod untuk dibanding dengan borang kertas; gaji masih di Ekklesia.', 'Quantities from Kerja. Rates from the approved rate list. This is a record to compare with the paper form; pay is still in Ekklesia.') + '</p>';
  }
  // The paper: A4 landscape, three boxes across, the grand total and the signatures on the last page.
  function print(a, month, estate) {
    var e = (EA.lists.estate && EA.lists.estate(estate)) || {}, co = { SPLT: 'S.H.A. HUP AIK PLANTATION SDN BHD', PJSB: 'PELITA JUJUR SDN BHD' }[e.company] || e.company || '';
    // rows of three boxes; a page takes rows until about 44 table lines are used
    var pages = [[]], used = 0;
    for (var n = 0; n < a.boxes.length; n += 3) {
      var trio = a.boxes.slice(n, n + 3), high = Math.max.apply(null, trio.map(function (x) { return x.lines.length + 4; }));
      if (used && used + high > 44) { pages.push([]); used = 0; }
      pages[pages.length - 1] = pages[pages.length - 1].concat(trio); used += high;
    }
    EA.ui.printDoc(pages.map(function (bs, i) {
      var end = i === pages.length - 1;
      return '<section class="pr-pg ku-pr"><div class="pr-hd"><div><h1>' + esc(co) + '</h1><span class="s"><b>FIELD MAINTENANCE CONTRACTOR PAYMENT SUMMARY · ' + esc(monthName(month, true).toUpperCase()) + '</b> · Estate: <b>' + esc((e.company || '') + ' ' + estate + ' · ' + estName(estate)) + '</b></span></div>' +
        '<div class="r">' + (a.demo ? '<b>LATIHAN · kadar contoh</b><br>' : '') + EA.t('Muka ', 'Page ') + (i + 1) + ' / ' + pages.length + '</div></div><div class="ku-3">' +
        bs.map(function (b) { var t = EA.lists.task(b.task) || {}; return '<div class="ku-b"><h2>' + esc((t.en || b.task) + ' (' + b.task + ')') + (b.block ? ' · Block ' + esc(b.block) : '') + '</h2>' + table(b, true, true) + '</div>'; }).join('') + '</div>' +
        (end ? '<p class="ku-g">GRAND TOTAL · RM <b>' + rm(a.total) + '</b>' + (a.missing ? ' · ' + a.missing + EA.t(' kotak tiada kadar, tidak dikira', ' boxes with no rate, not counted') : '') + '</p>' +
          '<div class="pr-sig"><div>Prepared by <b>' + EA.t('Staf bertugas', 'Staff in charge') + '</b><br>' + EA.t('dari Kerja, setiap hari', 'from Kerja, every day') + '</div><div>Checked by <b>' + EA.t('Kerani', 'Clerk') + '</b><br>' + (a.checked ? esc(a.checked.by) + ' · E-Book ' + esc(dmy(a.checked.at)) : '') + '</div>' +
          '<div>Approved by <b>' + EA.t('Pengurus', 'Manager') + '</b><br>' + (a.approved ? esc(a.approved.by) + ' · E-Book ' + esc(dmy(a.approved.at)) : '') + '</div></div>' : '') +
        '<p class="note">' + EA.t('Kuantiti dari Kerja dalam E-Book; kadar dari senarai kadar yang diluluskan. Dicetak ', 'Quantities from Kerja in E-Book; rates from the approved rate list. Printed ') + esc(EA.today()) + ' · E-Book ' + esc(EA.RELEASE || '') + '</p></section>';
    }).join(''), 'Kadar_Upah_' + estate + '_' + month);
  }
  function save(estate, month, fields) {
    var row = EA.save(TAB, 'FH', estate, Object.assign({ month: month, note: '', date: month + '-' + String(daysIn(month)).padStart(2, '0') }, fields));
    var a = EA.local.get(key(estate, month), null), u = EA.currentUser() || {};
    if (a && a.boxes) { lay(a, row, row.keyed_at, u.name, u.code); EA.local.set(key(estate, month), a); }
    askedAt[key(estate, month)] = Date.now();
  }
  async function ask(estate, month, redraw) {
    var k = key(estate, month); if (busyKey === k) return; busyKey = k; askedAt[k] = Date.now();
    var j = null; try { j = EA.askFull ? await EA.askFull('kadar', { estate: estate, month: month }) : await EA.ask('kadar', { estate: estate, month: month }); } catch (e) {}
    busyKey = '';
    if (j && j.ok && j.boxes) { bad[k] = ''; EA.local.set(k, { at: j.at, see: !!j.see, demo: !!j.demo, boxes: j.boxes, checked: j.checked || null, approved: j.approved || null, total: j.total, missing: j.missing }); }
    else bad[k] = j && /unknown_action|bad_action/.test(String(j.error)) ? 'old' : 'no';
    redraw();
  }
  function wire(box, ctx, month, redraw) {
    if (!box) return;
    var e = ctx.estate, k = key(e, month);
    box.querySelectorAll('[data-kb]').forEach(function (b) { b.onclick = function () { sel = sel === b.dataset.kb ? '' : b.dataset.kb; redraw(); }; });
    box.querySelectorAll('[data-kt]').forEach(function (b) { b.onclick = function () {
      var a = data(e, month), x = a && a.boxes.find(function (y) { return y.k === sel; }); if (!x) return;
      save(e, month, { form: 'KU|' + sel, kind: 'tick', result: x.tick.r === b.dataset.kt ? 'none' : b.dataset.kt }); redraw();
    }; });
    box.querySelectorAll('[data-ks]').forEach(function (b) { b.onclick = function () {
      var a = data(e, month), kind = b.dataset.ks; if (!a) return;
      if (kind === 'approved' && a.checked && ctx.user && ctx.user.role !== 'Owner' && a.checked.code === ctx.user.code) { EA.ui.toast(EA.t('Orang yang semak tidak boleh lulus borang yang sama.', 'The person who checked a form may not approve it too.'), 'bad'); return; }
      save(e, month, { form: 'KU', kind: kind, result: 'yes' }); redraw();
    }; });
    var pb = box.querySelector('#ku-print'); if (pb) pb.onclick = function () { var a = data(e, month); if (a) print(a, month, e); };
    if (!askedAt[k] || Date.now() - askedAt[k] > 45000) ask(e, month, redraw);
  }
  EA.fh.kadar = { html: html, wire: wire, data: data, reset: function () { sel = ''; askedAt = {}; } };
})();
