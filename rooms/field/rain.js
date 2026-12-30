// Field & Harvest: Rekod › Hujan · Rain (v1.129). Read only: the month's rainfall record, from the gauge reading
// the staff already keys at the top of the morning chit (v1.90, Brief_Hujan 0.2). Nothing new is keyed.
// Brief_Hujan 0.2 section 7 and 8, agreed by Yu Chen 19 Nov 2026; the month calendar chosen 14 Dec 2026 8:19 pm
// ("B") from the sample "E-Book rainfall report".
// - Three figures: mm hingga kini, hari hujan, tiada bacaan.
// - The month as a calendar: the number is the mm, bluer is more rain, "?" is a day with no reading. Tap a day
//   for when it fell and the running total.
// - A day with no reading of its own, where no muster was due before the next reading (a Sunday or a public
//   holiday), sits inside that next reading: the gauge was not emptied (agreed 19 Nov, "one reading may cover
//   several days"). It is shown as "dalam bacaan <day>", not as a hole.
// - A working morning with no reading is a hole. The running total stops there and does not carry on.
// - BORANG BULAN · CETAK prints the company's rainfall record, same columns, same order.
// - Owner and HQ: SEMUA LADANG, the same three figures for every estate (one office call per estate, on the tap).
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var sel = '', selFor = '', view = 'cal';   // 1.142: view = 'cal' (KALENDAR) or 'form' (BORANG)
  function esc(s) { return EA.ui.esc(s); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addDays(s, n) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); }
  function addMonth(m, n) { var x = new Date(m + '-01T00:00:00'); x = new Date(x.getFullYear(), x.getMonth() + n, 1); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); }
  function daysIn(m) { var x = new Date(m + '-01T00:00:00'); return new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); }
  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, ''); }
  function dm(s) { return Number(s.slice(8, 10)) + '/' + Number(s.slice(5, 7)); }
  function wd(s) { return EA.t(['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])[new Date(s + 'T00:00:00').getDay()]; }
  // No muster is due on a Sunday or a public holiday, so no gauge reading is due that morning either.
  function restMorning(s) { return new Date(s + 'T00:00:00').getDay() === 0 || (EA.lists.holidays || []).indexOf(s) >= 0; }
  function parse(t) { return EA.fh.rainPeriods ? EA.fh.rainPeriods.parse(t) : { day: '', per: [], at: {} }; }

  // Every reading in these days, by the day the rain fell. A corrected chit's later reading stands.
  function readings(days) {
    var out = {};
    days.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (d) {
      (d.chits || []).forEach(function (c) {
        var mm = String(c.rain == null ? '' : c.rain).trim(); if (mm === '') return;
        var t = c.rainTime != null ? c.rainTime : (c.raw && c.raw.rain_time) || '', r = parse(t);
        var day = r.day || addDays(d.date, -1);
        out[day] = { mm: num(mm), per: r.per, at: r.at, chit: d.date, by: c.byName || c.by || '' };
      });
    });
    return out;
  }
  // The month, day by day. state: 'read' (its own reading) · 'in' (inside the next reading) · 'none' (a hole) ·
  // 'future' (not due yet). tot is the running total, and is null from the first hole on.
  // rec (a record estate, core/chitrec.js): its gauge is read every day, Sundays too, so a gap is always a hole; the days after
  // the newest chit are not loaded yet, not missing; why: the reason a reading was left out.
  function model(month, days, today, rec) {
    var R = readings(days), n = daysIn(month), last = addDays(today || EA.today(), -1), out = [], run = 0, stopped = false;
    if (rec && rec.newest && rec.newest < last && addDays(month + '-' + n, 3) >= (today || EA.today())) last = rec.newest;
    var st = { mm: 0, rainDays: 0, none: 0, inside: 0, read: 0, last: '' };
    var keys = Object.keys(R).sort();
    for (var i = 1; i <= n; i++) {
      var d = month + '-' + String(i).padStart(2, '0'), r = R[d], x = { date: d, state: 'future', mm: 0, per: [], at: {}, tot: null, into: '' };
      if (d > last) { out.push(x); continue; }
      if (r) {
        x.state = 'read'; x.mm = r.mm; x.per = r.per; x.at = r.at; x.chit = r.chit;
        st.mm += r.mm; st.read++; if (r.mm > 0) st.rainDays++; st.last = d;
        if (!stopped) { run += r.mm; x.tot = run; }
      } else {
        var nx = keys.filter(function (k) { return k > d; })[0], ok = !!nx && !rec;
        if (ok) { for (var m = addDays(d, 1); m < R[nx].chit; m = addDays(m, 1)) { if (!restMorning(m)) { ok = false; break; } } }
        if (ok) { x.state = 'in'; x.into = nx; st.inside++; }
        else { x.state = 'none'; st.none++; stopped = true; if (rec && rec.why[d]) x.why = rec.why[d]; }
      }
      out.push(x);
    }
    st.mm = Math.round(st.mm * 10) / 10;
    return { days: out, stats: st, due: out.filter(function (x) { return x.state !== 'future'; }).length };
  }
  function perLine(x) {
    if (!(x.mm > 0)) return EA.t('tiada hujan', 'no rain');
    var t = EA.fh.rainPeriods && EA.fh.rainPeriods.perText ? EA.fh.rainPeriods.perText({ per: x.per, at: x.at }, EA.lang() === 'en') : x.per.join(' ');
    return t || EA.t('masa tidak ditanda', 'time not marked');
  }
  function detail(x) {
    var h = '<b>' + esc(wd(x.date) + ' ' + dm(x.date)) + '</b> · ';
    if (x.state === 'none') return h + EA.t('tiada bacaan tolok. Jumlah hingga kini berhenti di sini.', 'no gauge reading. The running total stops here.') + (x.why ? ' ' + EA.t('Sebab: ', 'Why: ') + esc(x.why) : '');
    if (x.state === 'in') return h + EA.t('dalam bacaan ', 'inside the reading of ') + esc(wd(x.into) + ' ' + dm(x.into)) + EA.t(' (tiada muster, tolok tidak dikosongkan)', ' (no muster, the gauge was not emptied)');
    if (x.state === 'future') return h + EA.t('belum sampai', 'not due yet');
    return h + fmt(x.mm) + ' mm · ' + esc(perLine(x)) + (x.tot != null ? ' · ' + EA.t('hingga kini ', 'to date ') + fmt(x.tot) + ' mm' : '');
  }
  function sum(st) {
    return '<div class="rn-sum"><div><b>' + fmt(st.mm) + ' mm</b><small>' + EA.t('hingga kini', 'to date') + '</small></div>' +
      '<div><b>' + st.rainDays + '</b><small>' + EA.t('hari hujan', 'rain days') + '</small></div>' +
      '<div class="' + (st.none ? 'bad' : '') + '"><b>' + st.none + '</b><small>' + EA.t('tiada bacaan', 'no reading') + '</small></div></div>';
  }
  function calendar(M) {
    var max = 25; M.days.forEach(function (x) { if (x.mm > max) max = x.mm; });
    var lead = (new Date(M.days[0].date + 'T00:00:00').getDay() + 6) % 7;
    var h = '<div class="rn-cal">' + EA.t(['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'], ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']).map(function (w) { return '<span class="h">' + w + '</span>'; }).join('');
    for (var i = 0; i < lead; i++) h += '<span></span>';
    M.days.forEach(function (x) {
      var n = Number(x.date.slice(8, 10)), on = sel === x.date ? ' on' : '';
      if (x.state === 'future') { h += '<span class="c fu">' + n + '<b>&nbsp;</b></span>'; return; }
      if (x.state === 'none') { h += '<button type="button" class="c no' + on + '" data-rd="' + x.date + '">' + n + '<b>?</b></button>'; return; }
      if (x.state === 'in') { h += '<button type="button" class="c in' + on + '" data-rd="' + x.date + '">' + n + '<b>›</b></button>'; return; }
      var a = x.mm > 0 ? Math.round(18 + x.mm / max * 72) : 0;
      h += '<button type="button" class="c' + (a > 50 ? ' hi' : '') + on + '" data-rd="' + x.date + '"' + (a ? ' style="--a:' + a + '%"' : '') + '>' + n + '<b>' + (x.mm > 0 ? fmt(x.mm) : '·') + '</b></button>';
    });
    return h + '</div>';
  }
  // The company's rainfall record: TARIKH · HARI · AWAL PAGI · PAGI · PETANG · MALAM · HARI INI · HINGGA KINI.
  function form(M) {
    var P = (EA.fh.rainPeriods && EA.fh.rainPeriods.day4) || [], en = EA.lang() === 'en';
    var h = '<table class="rn-form"><thead><tr><th>' + EA.t('TARIKH', 'DATE') + '</th><th>' + EA.t('HARI', 'DAY') + '</th>' +
      P.map(function (p) { return '<th>' + esc((en ? p[2] : p[1]).toUpperCase()) + '<small>' + esc(en ? p[4] : p[3]) + '</small></th>'; }).join('') +
      '<th>' + EA.t('HARI INI', 'TODAY') + '<small>mm</small></th><th>' + EA.t('HINGGA KINI', 'TO DATE') + '<small>mm</small></th></tr></thead><tbody>';
    M.days.forEach(function (x) {
      if (x.state === 'future') return;
      var a = '<td>' + dm(x.date) + '</td><td>' + esc(wd(x.date)) + '</td>';
      if (x.state === 'none') { h += '<tr class="no">' + a + '<td colspan="' + (P.length + 2) + '">' + EA.t('menunggu bacaan tolok', 'waiting for the gauge reading') + '</td></tr>'; return; }
      if (x.state === 'in') { h += '<tr class="in">' + a + '<td colspan="' + (P.length + 2) + '">' + EA.t('dalam bacaan ', 'inside the reading of ') + dm(x.into) + '</td></tr>'; return; }
      h += '<tr>' + a + P.map(function (p) {
        if (!(x.mm > 0) || x.per.indexOf(p[0]) < 0) return '<td></td>';
        var t = String(x.at[p[0]] || '').split('-'); return '<td>' + (t[0] || t[1] ? esc((t[0] || '?') + '–' + (t[1] || '?')) : '✓') + '</td>';
      }).join('') + '<td>' + fmt(x.mm) + '</td><td>' + (x.tot != null ? fmt(x.tot) : '') + '</td></tr>';
    });
    var st = M.stats;
    return h + '</tbody><tfoot><tr><td colspan="' + (P.length + 2) + '">' + EA.t('JUMLAH', 'TOTAL') + ' · ' + st.read + EA.t(' bacaan', ' readings') +
      (st.inside ? ' · ' + st.inside + EA.t(' hari dalam bacaan berikut', ' days inside the next reading') : '') +
      (st.none ? ' · ' + st.none + EA.t(' hari tiada bacaan', ' days with no reading') : '') + '</td><td>' + fmt(st.mm) + '</td><td></td></tr></tfoot></table>';
  }
  function canPrint(u) { return !!u && /^(Owner|HQ|Clerk|Manager)$/.test(u.role); }
  function isHQ(u) { return !!u && /^(Owner|HQ)$/.test(u.role); }
  function estName(code) { var e = (EA.lists.estates || []).find(function (x) { return x.code === code; }); return e ? EA.t(e.bm, e.en) : code; }

  function SRC(R) { return R ? ['Bacaan dari chit kertas ladang, dimuat setiap pagi.', 'Readings from the estate\'s paper chit, loaded every morning.'] : ['Bacaan diisi di chit pagi.', 'The reading is keyed on the morning chit.']; }
  // days: this month's days and the next month's first days (the reading for the 31st is on the chit of the 1st).
  function html(estate, month, days, user, R) {
    var M = model(month, days, '', R), kertas = EA.baru('kertas');   // 1.142: KALENDAR | BORANG with Ciri baru 'kertas'
    if (selFor !== estate + month) { sel = ''; selFor = estate + month; }
    var pick = sel && M.days.find(function (x) { return x.date === sel; });
    var holes = M.days.filter(function (x) { return x.state === 'none'; });
    return sum(M.stats) +
      (holes.length ? '<div class="rn-miss"><b>' + EA.t('TIADA BACAAN', 'NO READING') + '</b> ' + holes.map(function (x) { return '<i>' + esc(wd(x.date) + ' ' + dm(x.date)) + '</i>'; }).join('') + '</div>' : '') +
      // 1.142 (YC Lee 23 Dec 2026, sample "Salinan kertas hujan", "ok build"): KALENDAR | BORANG. BORANG shows the company form on
      // the screen, so the month is checked with no printing at all.
      (kertas ? '<div class="rn-seg" role="group"><button type="button" data-rnv="cal" aria-pressed="' + (view === 'cal') + '" class="' + (view === 'cal' ? 'on' : '') + '">CALENDAR<small>KALENDAR</small></button>' +
        '<button type="button" data-rnv="form" aria-pressed="' + (view === 'form') + '" class="' + (view === 'form' ? 'on' : '') + '">FORM<small>BORANG</small></button></div>' : '') +
      (!kertas ? calendar(M) +
          '<p class="rn-det" id="rn-det">' + (pick ? detail(pick) : EA.t('Tekan satu hari untuk masa hujan dan jumlah hingga kini.', 'Tap a day for when it rained and the total to date.')) + '</p>' +
          '<p class="hint">' + EA.t('Nombor = mm · lebih biru = lebih hujan · ? = tiada bacaan · › = dalam bacaan hari berikut. ' + SRC(R)[0], 'Number = mm · bluer = more rain · ? = no reading · › = inside the next day\'s reading. ' + SRC(R)[1]) + '</p>' +
          '<details class="rn-more"><summary>' + EA.t('Senarai hari · borang syarikat', 'Day list · the company form') + '</summary><div class="rn-scroll">' + form(M) + '</div></details>'   // as before 1.142
      : view === 'form'
        ? '<div class="rn-scroll rn-formv">' + form(M) + '</div><p class="hint">' + EA.t('Borang syarikat, susunan lajur sama seperti kertas. Leret ke kiri untuk lajur lain.', 'The company form, columns as on the paper. Swipe left for the other columns.') + '</p>'
        : calendar(M) +
          '<p class="rn-det" id="rn-det">' + (pick ? detail(pick) : EA.t('Tekan satu hari untuk masa hujan dan jumlah hingga kini.', 'Tap a day for when it rained and the total to date.')) + '</p>' +
          '<p class="hint">' + EA.t('Nombor = mm · lebih biru = lebih hujan · ? = tiada bacaan · › = dalam bacaan hari berikut. ' + SRC(R)[0], 'Number = mm · bluer = more rain · ? = no reading · › = inside the next day\'s reading. ' + SRC(R)[1]) + '</p>') +
      (canPrint(user) ? '<button type="button" class="rk-print" id="rn-print"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg><span>BORANG BULAN · CETAK<small>Month form · print</small></span></button>' : '') +
      (isHQ(user) ? '<button type="button" class="btn btn-ghost" id="rn-all">ALL ESTATES<small>SEMUA LADANG</small></button>' : '');
  }
  function print(estate, month, M, R) {
    var mon = EA.t(['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'],
      ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'])[Number(month.slice(5, 7)) - 1] + ' ' + month.slice(0, 4);
    EA.ui.printDoc('<section class="pr-pg rn-pr"><div class="pr-hd"><div><h1>' + EA.t('REKOD HUJAN', 'RAINFALL RECORD') + ' · ' + esc(estName(estate).toUpperCase()) + ' (' + esc(estate) + ')</h1>' +
      '<span class="s">' + esc(mon) + ' · ' + EA.t('tolok ladang', 'estate gauge') + '</span></div><div class="r">' + EA.t('Dicetak dari E-Book ', 'Printed from E-Book ') + esc(EA.RELEASE || '') + ' · ' + esc(EA.today()) + '</div></div>' +
      form(M) + '<div class="pr-sig"><div>' + EA.t('Staf bertugas', 'Staff on duty') + '</div><div>' + EA.t('Pengurus', 'Manager') + '</div><div>' + EA.t('Tarikh', 'Date') + '</div></div>' +
      '<p class="note">' + (R ? EA.t('Bacaan dari chit kertas ladang. Hari merah tiada bacaan tolok.', 'Readings from the estate\'s paper chit. A red day has no gauge reading.') : EA.t('Bacaan dari chit pagi E-Book (satu sumber). Hari merah belum ada bacaan tolok.', 'Readings from the E-Book morning chit (one source). A red day has no gauge reading yet.')) + '</p></section>', 'Hujan_' + estate + '_' + month);   // 1.142: the paper copy on screen first, then CETAK
  }
  // Owner and HQ: every estate the login holds that keys Field & Harvest, one office call each, on the tap only.
  async function allEstates(ctx, month) {
    var ests = ((ctx.user && ctx.user.estates) || []).filter(function (e) { return e !== 'SDK' && (EA.roomLive(ctx.room, e) || isRec(e)); });
    function isRec(e) { return !!(EA.chitRec && EA.recordOnly && EA.recordOnly(ctx.user, e)); }
    if (ests.indexOf(ctx.estate) < 0) ests.unshift(ctx.estate);
    function row(e, days) {
      if (!days) return '<tr><td class="l">' + esc(estName(e)) + '</td><td colspan="4" class="l">' + EA.t('tiada jawapan pejabat', 'no answer from the office') + '</td></tr>';
      var M = days.rec ? model(month, days.rec.days, '', days.rec) : model(month, days), st = M.stats;
      return '<tr><td class="l">' + esc(estName(e)) + '</td><td>' + (st.read ? fmt(st.mm) : '—') + '</td><td>' + (st.read ? st.rainDays : '—') + '</td>' +
        '<td class="' + (st.none ? 'bad' : '') + '">' + st.none + '</td><td>' + (st.last ? dm(st.last) : EA.t('tiada', 'none')) + '</td></tr>';
    }
    EA.ui.openSheet('<h2 id="sheet-title">' + EA.t('Hujan · semua ladang · ', 'Rain · all estates · ') + esc(month) + '</h2><div id="rn-allbox"><p class="hint">' + EA.t('Sedang tanya pejabat…', 'Asking the office…') + '</p></div>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="rn-close">‹ BACK<small>‹ BALIK</small></button></div>',
      function (s) { s.querySelector('#rn-close').onclick = EA.ui.closeSheet; });
    var nextM = addMonth(month, 1), got = await Promise.all(ests.map(function (e) {
      if (isRec(e)) return EA.ask('crop', { estate: e, month: month }).then(function (r) { var R = r && r.harvesters ? EA.chitRec.rain(r.chit) : null; return R ? { rec: R } : null; }).catch(function () { return null; });
      return Promise.all([EA.ask('history', { estate: e, month: month }), nextM <= EA.today().slice(0, 7) ? EA.ask('history', { estate: e, month: nextM }) : null])
        .then(function (r) { return r[0] && r[0].days ? r[0].days.concat((r[1] && r[1].days) || []) : null; }).catch(function () { return null; });
    }));
    var box = document.getElementById('rn-allbox'); if (!box) return;
    box.innerHTML = '<div class="rn-scroll"><table class="rn-all"><thead><tr><th class="l">' + EA.t('Ladang', 'Estate') + '</th><th>mm</th><th>' + EA.t('Hari hujan', 'Rain days') + '</th><th>' + EA.t('Tiada bacaan', 'No reading') + '</th><th>' + EA.t('Bacaan akhir', 'Last read') + '</th></tr></thead><tbody>' +
      ests.map(function (e, i) { return row(e, got[i]); }).join('') + '</tbody></table></div>' +
      '<p class="hint">' + EA.t('Dari pejabat, bacaan di chit pagi setiap ladang.', 'From the office, the readings on each estate\'s morning chit.') + '</p>';
  }
  function wire(box, ctx, month, days, redraw, R) {
    if (!box) return;
    box.querySelectorAll('[data-rd]').forEach(function (b) { b.onclick = function () { sel = b.dataset.rd; redraw(); }; });
    box.querySelectorAll('[data-rnv]').forEach(function (b) { b.onclick = function () { view = b.dataset.rnv; redraw(); }; });   // 1.142
    var pb = box.querySelector('#rn-print'); if (pb) pb.onclick = function () { print(ctx.estate, month, model(month, days, '', R), R); };
    var ab = box.querySelector('#rn-all'); if (ab) ab.onclick = function () { allEstates(ctx, month); };
  }
  EA.fh.rain = { html: html, wire: wire, model: model, readings: readings, nextMonth: function (m) { return addMonth(m, 1); } };
})();
