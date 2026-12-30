// Foundation: the paper chit of an estate that is a record (Brief_Kawananan_Chit_Harian v1.0, signed by YC Lee 29 Dec 2026
// 12:33 pm; sample "E-Book chit Kawananan" agreed 30 Dec 2026 9:35 pm, "chit ok"). Four things read from Kawananan's muster
// chit each morning: rain, machines under repair, fruit not yet sent, workers for each job. One line under Kawananan in
// "Tan bulan ini", its details with a tap, the month's rain in Rekod, and every chit of the month. It only shows: nothing is
// keyed, and no chit, muster or day close is asked. It reads the crop answer the first page already keeps on the phone.
// Two dates on one chit: rain is of the day before; workers, machines and fruit are of the date written on it.
// A blank is "not read", never 0.
window.EA = window.EA || {};
(function () {
  var C = EA.chitRec = {}, open = false;
  function t(bm, en) { return EA.t(bm, en); }
  function esc(s) { return EA.ui.esc(s); }
  function f(n) { return String(Math.round(Number(n) * 10) / 10); }
  function dm(s) { return Number(s.slice(8, 10)) + '/' + Number(s.slice(5, 7)); }
  function sum(x) { return x.f === null || x.r === null ? null : x.f + x.r; }
  // The reason an item was left out: held is "item: reason | item: reason", in the loader's words.
  function why(x, re) { return String(x.why || '').split('|').map(function (q) { return q.trim(); }).filter(function (q) { return re.test(q); }).map(function (q) { return q.replace(/^[^:]*:\s*/, ''); }).join(' · '); }
  var RAIN = /^hujan/i, MACH = /^jentera/i, FRUIT = /^buah belum/i, WORK = /^pekerja/i;
  function ago(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }
  function lastWork() { var d = new Date(EA.today() + 'T00:00:00'), s; do { d.setDate(d.getDate() - 1); s = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); } while (d.getDay() === 0 || (EA.lists.holidays || []).indexOf(s) >= 0); return s; }
  function perText(rt) { var R = EA.fh && EA.fh.rainPeriods; if (!R || !R.perText) return ''; return R.perText(R.parse(rt), EA.lang() === 'en'); }

  // The month's readings for Rekod › Hujan (rooms/field/rain.js), in the shape it reads from the morning chits.
  C.rain = function (ch) {
    var L = (ch && ch.days) || [], o = { days: [], why: {}, newest: '', read: 0 };
    L.forEach(function (x) {
      if (x.rd > o.newest) o.newest = x.rd;
      if (x.mm === null) { if (x.rd) { var w = why(x, RAIN); if (w) o.why[x.rd] = w; } return; }
      o.read++; o.days.push({ date: x.date, chits: [{ rain: x.mm, rainTime: x.rt }] });
    });
    return o;
  };

  C.line = function (e, ch) {
    var x = ch && ch.last; if (!x) return '';
    var s = sum(x), old = x.date < lastWork();
    function q(bm, en) { return '<span class="q">' + t(bm, en) + '</span>'; }
    var h = '<details class="pp-cr" data-chitrec="' + e + '"' + (open ? ' open' : '') + '><summary><span><b>' + [
      x.mm === null ? q('Hujan belum dibaca', 'Rain not read') : x.mm > 0 ? t('Hujan ', 'Rain ') + f(x.mm) + ' mm' : t('Tiada hujan', 'No rain'),
      x.n === null ? q('jentera belum pasti', 'machines not sure') : x.n ? '<span class="r">' + x.n + t(' jentera dibaiki', x.n > 1 ? ' machines under repair' : ' machine under repair') + '</span>' : t('tiada jentera dibaiki', 'no machine under repair'),
      s === null ? q('buah belum pasti', 'fruit not sure') : f(s) + t(' tan belum dihantar', ' MT not yet sent')].join(' · ') + '</b>' +
      '<small' + (old ? ' class="q"' : '') + '>' + t('Chit ', 'Chit of ') + esc(dm(x.date)) + (old ? t(' · chit baharu belum dimuat', ' · no newer chit loaded') : '') + '</small></span><span class="pp-ar" aria-hidden="true">›</span></summary>';
    function row(bm, en, date, val, cls, sub) { return '<div class="cr"><div><span>' + t(bm, en) + (date ? ', ' + esc(dm(date)) : '') + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + val + '</b></div>' + sub + '</div>'; }
    function p(txt, c) { return txt ? '<p' + (c ? ' class="' + c + '"' : '') + '>' + txt + '</p>' : ''; }
    function no(re) { return p(t('Tidak dimuat: ', 'Not loaded: ') + (esc(why(x, re)) || t('tidak diisi', 'not filled in')), 'q'); }
    var M = x.rd && EA.fh.rain ? EA.fh.rain.model(x.rd.slice(0, 7), C.rain(ch).days, '', C.rain(ch)).stats : null, same = M && M.read && x.rd.slice(0, 7) === x.date.slice(0, 7);   // on the 1st the month's readings are the old month's
    h += row('Hujan', 'Rain', x.rd, x.mm === null ? '?' : f(x.mm) + ' mm', x.mm === null ? 'q' : '', (x.mm === null ? no(RAIN) : '') + p([x.mm > 0 ? esc(perText(x.rt)) : '', same ? t('bulan ini ', 'this month ') + f(M.mm) + ' mm' : ''].filter(Boolean).join(' · ')));
    h += row('Jentera dibaiki', 'Machines under repair', x.date, x.n === null ? '?' : x.n, x.n === null ? 'q' : x.n ? 'r' : '', x.n === null ? no(MACH) : (x.rep || []).map(function (m) {
      return p(esc((m.name ? m.name + ' (' + m.reg + ')' : m.reg)) + ' · ' + t('hari ', 'day ') + (ago(m.since, x.date) + 1)); }).join(''));
    h += row('Buah belum dihantar', 'Fruit not yet sent', x.date, s === null ? '?' : f(s) + t(' tan', ' MT'), s === null ? 'q' : '', s === null ? no(FRUIT) : p(t('Ladang ', 'Field ') + f(x.f) + ' · ramp ' + f(x.r)));
    var J = [[x.h, 'penuai pada chit', 'harvesters on the chit'], [x.m, 'mandor', 'mandors'], [x.ld, 'pemuat', 'loaders'], [x.lf, 'buah relai', 'loose fruit'], [x.mn, 'penyelenggaraan', 'maintenance'], [x.dr, 'pemandu', 'drivers'], [x.g, 'am', 'general']];
    var A = [[x.a, 'Tidak hadir', 'Absent'], [x.s, 'sakit', 'sick'], [x.l, 'cuti', 'leave']];
    function list(a) { return a.filter(function (j) { return j[0]; }).map(function (j) { return t(j[1], j[2]) + ' ' + j[0]; }).join(' · '); }
    h += row('Bekerja', 'Working', x.date, x.w === null ? '?' : x.w, x.w === null ? 'q' : '', x.w === null ? no(WORK) : p(list(J)) + p(list(A), 'r'));
    return h + '<button type="button" class="btn btn-ghost" data-crain="' + e + '">RAIN RECORD<small>REKOD HUJAN</small></button><button type="button" class="btn btn-ghost" data-cdays="' + e + '">ALL CHITS THIS MONTH<small>SEMUA CHIT BULAN INI</small></button></details>';
  };

  // Every chit of the month, newest first.
  C.sheet = function (e) {
    var c = EA.papan.crop(e), m = c && c.month, L = ((c && c.chit && c.chit.days) || []).filter(function (x) { return x.date.slice(0, 7) === m; }).reverse();
    function td(v) { return v === null ? '<td class="q">?</td>' : '<td>' + f(v) + '</td>'; }
    EA.ui.openSheet('<h2 id="sheet-title">' + t('Semua chit · ', 'All chits · ') + esc(EA.lists.estateName(e)) + '</h2><p class="hint">' + t('Tarikh pada chit. Hujan ialah hujan hari sebelumnya.', 'Date on the chit. Rain is of the day before.') + '</p>' +
      (L.length ? '<table class="cr-t" id="cr-t"><thead><tr>' + [['Chit', 'Chit'], ['Hujan mm', 'Rain mm'], ['Jentera baiki', 'Under repair'], ['Belum hantar', 'Not sent MT'], ['Bekerja', 'Working'], ['Tidak hadir', 'Absent']].map(function (h) { return '<th>' + t(h[0], h[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      L.map(function (x) { return '<tr><td>' + dm(x.date) + '</td>' + td(x.mm) + td(x.n) + td(sum(x)) + td(x.w) + td(x.a) + '</tr>'; }).join('') + '</tbody></table>' : '<p class="hint">' + t('Tiada chit bulan ini lagi.', 'No chit this month yet.') + '</p>') +
      '<p class="hint">' + t('? = tidak diisi, atau jumlah pada chit tidak sama. Tidak dimuat.', '? = not filled in, or the chit does not add up. Not loaded.') + '</p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="cr-close">‹ BACK<small>‹ BALIK</small></button></div>', function (s) { s.querySelector('#cr-close').onclick = EA.ui.closeSheet; });
  };
  C.wire = function (box) {
    box.querySelectorAll('.pp-cr').forEach(function (d) { d.addEventListener('toggle', function () { open = d.open; }); });
    box.querySelectorAll('[data-cdays]').forEach(function (b) { b.onclick = function () { C.sheet(b.dataset.cdays); }; });
    box.querySelectorAll('[data-crain]').forEach(function (b) { b.onclick = function () {
      EA.local.set('ea.estate', b.dataset.crain); if (EA.fh.history && EA.fh.history.reset) EA.fh.history.reset(); EA.fh.recView('hujan'); location.hash = 'field-harvest/history'; }; });
  };
})();
