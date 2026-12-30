// Field & Harvest: Rekod › Borang · Maintenance forms (1.147). Brief_Borang_Penyelenggaraan v1.0, signed by YC Lee 25 Dec 2026
// ("Both yes and sign"); sample "E-Book maintenance forms". The group's own paper forms (Form002 loose fruit, Form003
// Maintenance 1, Form004 Maintenance 2), one per job per month, filled from Kerja. Nothing is keyed again.
// - The clerk lays the paper beside it and taps each day: same as paper, or different. A wrong number is corrected in Kerja,
//   and a day changed after its tick must be ticked again (the office decides that, forms_ in server/core.gs).
// - DISEMAK (clerk) when every day is the same; LULUS (manager; the staff where the clerk keys the work) after her.
// - The paper stops after 4 clean weeks, counted by the office from Mon 4 Jan 2027. Before that is practice.
// - Behind Ciri baru "Borang penyelenggaraan" (borang).
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var TAB = 'FH_FORMCHECK', sel = '', busyKey = '', askedAt = {}, bad = {}, jump = false;
  var FORMS = { F2: ['Form002', 'Buah gugur', 'Loose Fruit Collection'], F3: ['Form003', 'Penyelenggaraan 1', 'Maintenance 1'], F4: ['Form004', 'Penyelenggaraan 2', 'Maintenance 2'] };
  var SPRAY = ['CPS', 'SS', 'BS', 'LS', 'OS', 'VOPS', 'RS'];   // litres are not keyed in E-Book yet: the row stays empty and pink
  var UNIT = { Ha: ['Ha', 'Ha'], day: ['Hari', 'Day'], palm: ['Pokok', 'Palm'], bag: ['Beg', 'Bags'], kg: ['KG', 'KG'], MT: ['MT', 'MT'] };
  var NEED = 4;
  function esc(s) { return EA.ui.esc(s); }
  function p2(n) { return String(n).padStart(2, '0'); }
  function key(e, m) { return 'fh.forms.' + e + '.' + m; }
  function daysIn(m) { var x = new Date(m + '-01T00:00:00'); return new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function show(n, u) { n = r2(n); return !n ? '' : u === 'Ha' ? n.toFixed(2) : String(n); }
  function big(n, u) { return u === 'Ha' ? r2(n).toFixed(2) : r2(n).toLocaleString('en'); }
  function ulab(u) { var x = UNIT[u] || [u, u]; return EA.t(x[0], x[1]); }
  function rest(d) { return new Date(d + 'T00:00:00').getDay() === 0 || (EA.lists.holidays || []).indexOf(d) >= 0; }
  function jobName(k) { var t = EA.lists.task(k); return t ? EA.t(t.bm, t.en) : k; }
  function estName(code) { var e = (EA.lists.estates || []).find(function (x) { return x.code === code; }); return e ? EA.t(e.bm, e.en) : code; }
  function monthName(m, en) { return ((en ? 'January February March April May June July August September October November December' : 'Januari Februari Mac April Mei Jun Julai Ogos September Oktober November Disember').split(' '))[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(0, 4); }
  function dmy(at) { at = String(at); return Number(at.slice(8, 10)) + '/' + Number(at.slice(5, 7)) + '/' + at.slice(0, 4) + ' ' + at.slice(11, 16); }
  function canTick(u) { return !!u && (u.role === 'Clerk' || u.role === 'Owner'); }
  function canPass(u, e) { return !!u && (u.role === 'Manager' || u.role === 'Owner' || (u.role === 'Staff' && !!EA.keraniKerja && EA.keraniKerja(e))); }
  function canPrint(u) { return !!u && /^(Owner|HQ|Clerk|Manager)$/.test(u.role); }

  // The office's answer, with this phone's own checks that are still waiting to be sent laid on top.
  function data(e, m) {
    var a = EA.local.get(key(e, m), null); if (!a || !a.forms) return null;
    a = JSON.parse(JSON.stringify(a));
    (EA.local.get('ea.queue', []) || []).forEach(function (it) {
      var r = it && it.row; if (!r || !!it.pr !== !!EA.practice() || it.tab !== TAB || r.estate !== e || r.month !== m) return;
      lay(a, r, r.keyed_at, (EA.currentUser() || {}).name, r.keyed_by);
    });
    return a;
  }
  function lay(a, r, at, name, code) {
    var f = a.forms.find(function (x) { return x.task === r.form; }); if (!f) return;
    if (r.kind === 'tick') { f.days[Number(String(r.date).slice(8, 10))] = r.result === 'none' ? { r: '' } : { r: r.result, by: name, at: at }; f.checked = null; f.approved = null; }
    else f[r.kind] = { by: name, at: at, code: code };
  }
  function units(f) {
    var u = {}; f.w.forEach(function (w) { Object.keys(w.days).forEach(function (d) { Object.keys(w.days[d].u).forEach(function (k) { if (Number(w.days[d].u[k])) u[k] = 1; }); }); });
    var order = f.form === 'F2' ? ['kg', 'bag'] : ['Ha', 'palm', 'bag', 'kg', 'MT', 'day'];
    return Object.keys(u).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
  }
  function hasBags(f) { return f.w.some(function (w) { return Object.keys(w.days).some(function (d) { return Number(w.days[d].bags); }); }); }
  // The paper's rows for one man: quantities first, then block and lot.
  function rowsOf(f) {
    var out = [];
    if (SPRAY.indexOf(f.task) >= 0) out.push({ k: 'litre', lab: EA.t('Liter', 'Litre'), gap: true });
    if (hasBags(f)) out.push({ k: 'bags', lab: EA.t('Beg', 'Bags'), sum: true });
    units(f).forEach(function (u) { out.push({ k: 'u', u: u, lab: ulab(u), sum: true }); });
    out.push({ k: 'blk', lab: 'Blk' }); out.push({ k: 'lot', lab: 'Lot' });
    return out;
  }
  function num(c, r) { return !c ? 0 : r.k === 'bags' ? Number(c.bags) || 0 : r.k === 'u' ? Number(c.u[r.u]) || 0 : 0; }
  // One block that day: the lot numbers alone ("1-14 1-15" under Blk 01 is 14 15). Several blocks: as keyed.
  function lots(c) { return c.blk.length === 1 ? c.lot.map(function (l) { var p = l.split('-'); return p.length === 2 && Number(p[0]) === Number(c.blk[0]) ? p[1] : l; }) : c.lot; }
  function cell(c, r) { return !c ? '' : r.k === 'blk' ? c.blk.join(' ') : r.k === 'lot' ? lots(c).join(' ') : r.gap ? '' : show(num(c, r), r.u); }
  function sumDay(f, r, d) { return f.w.reduce(function (s, w) { return s + num(w.days[d], r); }, 0); }
  function workDays(f) { return Object.keys(f.days).map(Number).sort(function (a, b) { return a - b; }); }
  function count(f) { var d = workDays(f), s = 0, x = 0; d.forEach(function (k) { if (f.days[k].r === 'same') s++; else if (f.days[k].r === 'diff') x++; }); return { all: d.length, same: s, diff: x }; }
  function clean(weeks) { return (weeks || []).filter(function (w) { return w.over && w.work && w.same === w.work; }).length; }

  function weeksHtml(a, month) {
    if (month < String(a.cleanFrom).slice(0, 7)) return '<div class="fm-note"><b>' + EA.t('Bulan latihan.', 'Practice month.') + '</b> ' + EA.t('Tidak dikira untuk 4 minggu bersih.', 'Not counted for the 4 clean weeks.') + '</div>';
    var n = clean(a.weeks), last = (a.weeks || []).slice(-4);
    return '<div class="fm-wk"><b>' + Math.min(n, NEED) + ' / ' + NEED + EA.t(' minggu bersih', ' clean weeks') + '</b><small>' + EA.t('Semua borang yang ada kerja minggu itu sama dengan kertas', 'Every form with work that week is the same as paper') + '</small><div class="fm-w4">' +
      last.map(function (w) {
        var k = w.diff ? 'x' : w.over && w.work && w.same === w.work ? 't' : '';
        return '<span class="' + k + '">' + Number(w.a.slice(8)) + '/' + Number(w.a.slice(5, 7)) + '<i>' + (w.diff ? w.diff + ' ✗' : !w.work ? EA.t('tiada kerja', 'no work') : k ? '✓' : w.same + '/' + w.work) + '</i></span>';
      }).join('') + '</div>' + (n >= NEED ? '<p class="fm-ok">' + EA.t('Kertas boleh berhenti, selepas Wawa semak.', 'The paper can stop, after Wawa checks.') + '</p>' : '') + '</div>';
  }
  function grid(f, month, print, ws, last) {
    var n = daysIn(month), R = rowsOf(f), h = '<thead><tr><th class="l">' + EA.t('Nama', 'Name') + '</th><th></th>', d;
    var S = []; for (d = 1; d <= n; d++) S[d] = rest(month + '-' + p2(d)) ? ' class="s"' : '';
    for (d = 1; d <= n; d++) h += '<th' + S[d] + '>' + d + '</th>';
    h += '<th>' + EA.t('Jumlah', 'Total') + '</th></tr></thead><tbody>';
    (ws || f.w).forEach(function (w) {
      R.forEach(function (r, i) {
        var t = 0; h += '<tr class="' + (i ? '' : 'b') + (r.k === 'lot' ? ' lt' : '') + '">' + (i ? '' : '<td class="nm" rowspan="' + R.length + '">' + esc(w.name) + '</td>') + '<td class="l">' + esc(r.lab) + '</td>';
        for (d = 1; d <= n; d++) { var c = w.days[d]; t += num(c, r); h += '<td' + (r.gap && c ? ' class="gp"' : S[d]) + '>' + esc(cell(c, r)) + '</td>'; }
        h += '<td><b>' + (r.sum ? esc(show(t, r.u)) : '') + '</b></td></tr>';
      });
    });
    if (last !== false) {
      R.filter(function (r) { return r.sum; }).forEach(function (r) {
        var run = 0, a = '', b = '';
        for (d = 1; d <= n; d++) { var s = sumDay(f, r, d), on = !!f.days[d]; run += s; a += '<td' + S[d] + '>' + (on ? esc(show(s, r.u)) : '') + '</td>'; b += '<td' + S[d] + '>' + (on ? esc(show(run, r.u)) : '') + '</td>'; }
        h += '<tr class="b tot"><td class="nm" rowspan="2">' + EA.t('JUMLAH ', 'TOTAL ') + esc(r.lab) + '</td><td class="l">' + EA.t('Hari ini', 'Today') + '</td>' + a + '<td></td></tr><tr class="tot"><td class="l">' + EA.t('Kumpul', 'To date') + '</td>' + b + '<td>' + esc(show(run, r.u)) + '</td></tr>';
      });
      h += '<tr class="k"><td class="nm" colspan="2">' + EA.t('Sama kertas?', 'Same as paper?') + '</td>';
      for (d = 1; d <= n; d++) h += '<td>' + (f.days[d] ? (f.days[d].r === 'same' ? '✓' : f.days[d].r === 'diff' ? '✗' : '') : '') + '</td>';
      h += '<td></td></tr>';
    }
    return '<table class="fm-t' + (print ? ' pr' : '') + '">' + h + '</tbody></table>';
  }
  function oneHtml(f, a, month, user, estate) {
    var c = count(f), R = rowsOf(f).filter(function (r) { return r.sum; }), n = daysIn(month), tick = canTick(user) && !f.checked;
    var lead = new Date(month + '-01T00:00:00').getDay(), h = '<div class="fm-sum">';
    R.slice(0, 2).forEach(function (r) { var t = 0; for (var d = 1; d <= n; d++) t += sumDay(f, r, d); h += '<div><b>' + big(t, r.u) + '</b><small>' + esc(r.lab) + '</small></div>'; });
    h += '<div><b>' + c.all + '</b><small>' + EA.t('hari kerja', 'work days') + '</small></div><div><b>' + f.w.length + '</b><small>' + EA.t('pekerja', 'workers') + '</small></div></div>' +
      '<h2 class="fm-h">' + EA.t('Sama dengan kertas?', 'Same as paper?') + '</h2><p class="hint">' + (tick ? EA.t('Letak kertas di sebelah. Tekan hari: sekali ✓ sama, dua kali ✗ beza.', 'Lay the paper beside it. Tap a day: once ✓ same, twice ✗ different.') :
        f.checked ? EA.t('Sudah disemak.', 'Already checked.') : EA.t('Kerani tanda setiap hari, setiap Sabtu.', 'The clerk ticks each day, every Saturday.')) + '</p>' +
      '<div class="fm-cal">' + EA.t(['A', 'I', 'S', 'R', 'K', 'J', 'S'], ['S', 'M', 'T', 'W', 'T', 'F', 'S']).map(function (x) { return '<span class="h">' + x + '</span>'; }).join('') + '<span></span>'.repeat(lead);
    for (var d = 1; d <= n; d++) {
      var x = f.days[d], k = x ? (x.r === 'same' ? 't' : x.r === 'diff' ? 'x' : 'o') : '', mark = !x ? '&nbsp;' : k === 't' ? '✓' : k === 'x' ? '✗' : x.was ? '↻' : '·';
      var lab = d + ' ' + (k === 't' ? EA.t('sama', 'same') : k === 'x' ? EA.t('beza', 'different') : k ? EA.t('belum disemak', 'not checked') : EA.t('tiada kerja', 'no work'));
      h += x && tick ? '<button type="button" class="c ' + k + '" data-fd="' + d + '" aria-label="' + lab + '">' + d + '<b>' + mark + '</b></button>' : '<span class="c ' + k + '" aria-label="' + lab + '">' + d + '<b>' + mark + '</b></span>';
    }
    h += '</div>';
    var diff = workDays(f).filter(function (d) { return f.days[d].r === 'diff'; }), again = workDays(f).filter(function (d) { return !f.days[d].r && f.days[d].was; });
    if (diff.length) h += '<div class="fm-bad"><b>' + diff.map(function (d) { return d + '/' + Number(month.slice(5)); }).join(', ') + EA.t(' beza dengan kertas.', ' different from paper.') + '</b> ' + EA.t('Staf betulkan di Kerja, kemudian tanda semula.', 'The staff corrects it in Kerja, then tick again.') + '</div>';
    if (again.length) h += '<div class="fm-note"><b>↻ ' + again.map(function (d) { return d + '/' + Number(month.slice(5)); }).join(', ') + '</b> ' + EA.t('Kerja berubah selepas ditanda. Semak semula hari itu.', 'Kerja changed after the tick. Check that day again.') + '</div>';
    var full = c.all > 0 && c.same === c.all;
    function step(on, nr, inner) { return '<div class="fm-st' + (on ? ' on' : '') + '"><i>' + (on ? '✓' : nr) + '</i><div>' + inner + '</div></div>'; }
    h += step(true, 1, '<b>' + EA.t('Disediakan · Staf bertugas', 'Prepared · Staff in charge') + '</b><small>' + EA.t('Nama dan masa ada pada setiap baris Kerja', 'Name and time are on every Kerja line') + '</small>') +
      step(f.checked, 2, f.checked ? '<b>' + EA.t('Disemak · ', 'Checked · ') + esc(f.checked.by) + '</b><small>' + esc(dmy(f.checked.at)) + '</small>' :
        canTick(user) ? '<button type="button" class="btn btn-main" data-fs="checked"' + (full ? '' : ' disabled') + '>CHECKED<small>DISEMAK' + (full ? '' : EA.t(' · tanda semua hari dahulu', ' · tick every day first')) + '</small></button>' : '<b>' + EA.t('Disemak · Kerani', 'Checked · Clerk') + '</b><small>' + EA.t('belum', 'not yet') + '</small>') +
      step(f.approved, 3, f.approved ? '<b>' + EA.t('Diluluskan · ', 'Approved · ') + esc(f.approved.by) + '</b><small>' + esc(dmy(f.approved.at)) + '</small>' :
        canPass(user, estate) ? '<button type="button" class="btn btn-main" data-fs="approved"' + (f.checked ? '' : ' disabled') + '>APPROVE THIS MONTH<small>LULUS BULAN INI' + (f.checked ? '' : EA.t(' · selepas kerani', ' · after the clerk')) + '</small></button>' : '<b>' + EA.t('Diluluskan · Pengurus', 'Approved · Manager') + '</b><small>' + EA.t('belum', 'not yet') + '</small>');
    if (canPrint(user)) h += '<button type="button" class="rk-print" id="fm-print"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg><span>PRINT THE FORM<small>CETAK BORANG</small></span></button>';
    return h + '<h2 class="fm-h">' + esc(FORMS[f.form][0] + ' · ' + EA.t(FORMS[f.form][1], FORMS[f.form][2])) + '</h2><div class="fm-scroll">' + grid(f, month) + '</div>' +
      (SPRAY.indexOf(f.task) >= 0 ? '<p class="hint">' + EA.t('Merah jambu: liter racun belum dikunci dalam E-Book.', 'Pink: spray litres are not keyed in E-Book yet.') + '</p>' : '');
  }
  function html(estate, month, user) {
    var a = data(estate, month), k = key(estate, month);
    if (!a) return '<p class="hint" id="fm-wait">' + (bad[k] === 'old' ? EA.t('Pejabat belum ada borang ini. Pemilik perlu kemas kini skrip pejabat.', 'The office has no forms yet. The Owner must update the office script.') :
      bad[k] ? EA.t('Tiada jawapan pejabat. Cuba bila ada isyarat.', 'No answer from the office. Try when there is signal.') : EA.t('Sedang tanya pejabat…', 'Asking the office…')) + '</p>';
    if (!a.forms.length) return weeksHtml(a, month) + '<p class="hint">' + EA.t('Tiada kerja penyelenggaraan bulan ini.', 'No maintenance work this month.') + '</p>';
    var f = a.forms.find(function (x) { return x.task === sel; }) || null;
    if (!f) sel = '';
    return weeksHtml(a, month) + '<div class="fm-list">' + a.forms.slice().sort(function (x, y) { return x.form < y.form ? 1 : x.form > y.form ? -1 : jobName(x.task) < jobName(y.task) ? -1 : 1; }).map(function (x) {
      var c = count(x), on = x === f, pill = x.approved ? ['ok', EA.t('lulus', 'approved')] : x.checked ? ['ok', EA.t('disemak', 'checked')] : c.diff ? ['no', c.diff + EA.t(' beza', ' different')] : [c.same === c.all ? 'ok' : '', c.same + ' / ' + c.all + EA.t(' hari', ' days')];
      return '<button type="button" class="fm-f' + (on ? ' on' : '') + '" data-ff="' + esc(x.task) + '" aria-expanded="' + on + '"><span><b>' + esc(jobName(x.task)) + '</b><small>' + esc(x.task + ' · ' + FORMS[x.form][0]) + '</small></span><span class="fm-p ' + pill[0] + '">' + esc(pill[1]) + '</span></button>' +
        (on ? '<div class="fm-one">' + oneHtml(x, a, month, user, estate) + '</div>' : '');
    }).join('') + '</div><p class="hint">' + EA.t('Semua nombor dari Kerja. Salah? Betulkan di Kerja, bukan di sini.', 'Every number comes from Kerja. Wrong? Correct it in Kerja, not here.') + '</p>';
  }
  // The paper: as many A4 pages as the gang needs. The totals and the signatures are on the last page.
  function print(f, month, estate) {
    var R = rowsOf(f), n = daysIn(month), e = (EA.lists.estate && EA.lists.estate(estate)) || {}, foot = 60 + R.filter(function (r) { return r.sum; }).length * 32;
    function high(w) { var most = 0; for (var d = 1; d <= n; d++) if (w.days[d]) most = Math.max(most, Math.ceil(lots(w.days[d]).join(' ').length / 5)); return (R.length - 1) * 15 + Math.max(15, most * 9 + 5); }
    var pages = [[]], room = 575, left = room; f.w.forEach(function (w) { var h = high(w); if (h > left && pages[pages.length - 1].length) { pages.push([]); left = room; } pages[pages.length - 1].push(w); left -= h; });
    if (left < foot) pages.push([]);
    var co = { SPLT: 'S.H.A. HUP AIK PLANTATION SDN BHD', PJSB: 'PELITA JUJUR SDN BHD' }[e.company] || e.company || '';
    var F = FORMS[f.form], t = EA.lists.task(f.task) || {};
    EA.ui.printDoc(pages.map(function (ws, i) {
      var end = i === pages.length - 1;
      return '<section class="pr-pg fm-pr"><div class="pr-hd"><div><h1>' + esc(co) + '</h1><span class="s"><b>DAILY WORKSHEET RECORD · ' + esc(monthName(month, true).toUpperCase()) + '</b> · Estate: <b>' + esc((e.company || '') + ' ' + estate + ' · ' + estName(estate)) + '</b></span></div>' +
        '<div class="r"><b>' + esc(F[0] + ' · ' + F[2]) + '</b><br>Type of work: <b>' + esc((t.en || f.task) + ' (' + f.task + ')') + '</b><br>' + EA.t('Muka ', 'Page ') + (i + 1) + ' / ' + pages.length + '</div></div>' + grid(f, month, true, ws, end) +
        (end ? '<div class="pr-sig"><div>Prepared by <b>' + EA.t('Staf bertugas', 'Staff in charge') + '</b><br>' + EA.t('dari Kerja, setiap hari', 'from Kerja, every day') + '</div><div>Verified by <b>' + EA.t('Kerani', 'Clerk') + '</b><br>' + (f.checked ? esc(f.checked.by) + ' · E-Book ' + esc(dmy(f.checked.at)) : '') + '</div>' +
          '<div>Approved by <b>' + EA.t('Pengurus', 'Manager') + '</b><br>' + (f.approved ? esc(f.approved.by) + ' · E-Book ' + esc(dmy(f.approved.at)) : '') + '</div></div>' : '') +
        '<p class="note">' + EA.t('Dari Kerja dalam E-Book (satu sumber). Dicetak ', 'From Kerja in E-Book (one source). Printed ') + esc(EA.today()) + ' · E-Book ' + esc(EA.RELEASE || '') +
        (SPRAY.indexOf(f.task) >= 0 ? EA.t(' · Merah jambu: liter racun belum dikunci dalam E-Book.', ' · Pink: spray litres are not keyed in E-Book yet.') : '') + '</p></section>';
    }).join(''), 'Borang_' + f.task.replace(/\W/g, '') + '_' + estate + '_' + month);
  }
  function save(estate, month, fields) {
    var row = EA.save(TAB, 'FH', estate, Object.assign({ month: month, note: '' }, fields));
    var a = EA.local.get(key(estate, month), null), u = EA.currentUser() || {};
    if (a && a.forms) { lay(a, row, row.keyed_at, u.name, u.code); EA.local.set(key(estate, month), a); }   // the screen answers at once; the office's answer follows
    askedAt[key(estate, month)] = Date.now();
  }
  async function ask(estate, month, redraw) {
    var k = key(estate, month); if (busyKey === k) return; busyKey = k; askedAt[k] = Date.now();
    var j = null; try { j = EA.askFull ? await EA.askFull('forms', { estate: estate, month: month }) : await EA.ask('forms', { estate: estate, month: month }); } catch (e) {}
    busyKey = '';
    if (j && j.ok && j.forms) { bad[k] = ''; EA.local.set(k, { at: j.at, forms: j.forms, weeks: j.weeks || [], cleanFrom: j.cleanFrom || '2027-01-04' }); }
    else bad[k] = j && /unknown_action|bad_action/.test(String(j.error)) ? 'old' : 'no';
    redraw();
  }
  function wire(box, ctx, month, redraw) {
    if (!box) return;
    var e = ctx.estate, k = key(e, month);
    box.querySelectorAll('[data-ff]').forEach(function (b) { b.onclick = function () { sel = sel === b.dataset.ff ? '' : b.dataset.ff; jump = !!sel; redraw(); }; });
    // Rekod susun baru: a form just opened shows the first day that differs from paper, ringed
    if (jump) { jump = false; var x1 = EA.baru && EA.baru('rekodbaru', e) ? box.querySelector('.fm-one .fm-cal .c.x') : null; if (x1) { x1.classList.add('first'); if (x1.scrollIntoView) x1.scrollIntoView({ block: 'center' }); } }
    function cur() { var a = data(e, month); return a && a.forms.find(function (x) { return x.task === sel; }); }
    box.querySelectorAll('[data-fd]').forEach(function (b) { b.onclick = function () {
      var f = cur(), d = Number(b.dataset.fd), was = f && f.days[d] ? f.days[d].r : ''; if (!f) return;
      save(e, month, { date: month + '-' + p2(d), form: sel, kind: 'tick', result: was === 'same' ? 'diff' : was === 'diff' ? 'none' : 'same' }); redraw();
    }; });
    box.querySelectorAll('[data-fs]').forEach(function (b) { b.onclick = function () {
      var f = cur(), kind = b.dataset.fs; if (!f) return;
      if (kind === 'approved' && f.checked && ctx.user && ctx.user.role !== 'Owner' && f.checked.code === ctx.user.code) { EA.ui.toast(refusal.bad_form_same[EA.lang() === 'en' ? 1 : 0], 'bad'); return; }
      save(e, month, { date: month + '-' + p2(daysIn(month)), form: sel, kind: kind, result: 'yes' }); redraw();
    }; });
    var pb = box.querySelector('#fm-print'); if (pb) pb.onclick = function () { var f = cur(); if (f) print(f, month, e); };
    if (!askedAt[k] || Date.now() - askedAt[k] > 45000) ask(e, month, redraw);
  }
  var refusal = { bad_form_same: ['Orang yang semak tidak boleh lulus borang yang sama.', 'The person who checked a form may not approve it too.'] };
  EA.fh.forms = { html: html, wire: wire, data: data, rowsOf: rowsOf, lots: lots, reset: function () { sel = ''; askedAt = {}; } };
})();
