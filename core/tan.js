// Foundation: Tan ikut ladang · Tonnes by estate (Brief_Tan_Ikut_Ladang v1.0, signed by YC Lee 29 Dec 2026, 2:21 pm).
// The page behind one estate's line in "Tan bulan ini": this month day by day against the target, and this year month by
// month. It only shows: it reads the same crop answer the first page already keeps on the phone, so it works with no signal.
window.EA = window.EA || {};
(function () {
  var T = EA.tan = {}, view = 'm', pick = 0, msel = 0, key = '';
  function t(bm, en) { return EA.t(bm, en); }
  function esc(s) { return EA.ui.esc(s); }
  function f1(n) { return EA.papan.f1(Number(n) || 0); }
  function p2(n) { return ('0' + n).slice(-2); }
  function gap(n) { var r = Math.round(n * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '') + f1(Math.abs(r)); }
  var MB = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'], ME = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var LB = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'], LE = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function mn(i) { return t(MB[i], ME[i]); }

  // Everything the two views show, worked out once. All by the first page's own rules (working days Monday to Saturday).
  T.facts = function (c, today) {
    var m = today.slice(0, 7), y = m.slice(0, 4), mi = Number(m.slice(5, 7)) - 1, day = Number(today.slice(8, 10)), N = new Date(Number(y), mi + 1, 0).getDate();
    var W = [0], i, share = EA.fh.workShare(m); for (i = 1; i <= N; i++) W.push(W[i - 1] + (new Date(Number(y), mi, i).getDay() === 0 ? 0 : 1));
    var mt = function (k) { var x = (c.months || []).filter(function (q) { return q.month === k; })[0]; return x ? Number(x.mt) || 0 : 0; };
    var F = { m: m, y: y, mi: mi, day: day, N: N, mt: mt(m), b: (c.budget && c.budget.mt) || 0, frac: share.frac, done: share.done, total: share.total, daily: [], cum: [0], dueAt: [0], last: 0, months: [] };
    for (i = 1; i <= N; i++) F.daily[i] = 0;
    (c.tickets || []).forEach(function (x) { if (String(x.date).slice(0, 7) !== m) return; var d = Number(x.date.slice(8, 10)); F.daily[d] += Number(x.nett) || 0; if (d > F.last) F.last = d; });
    for (i = 1; i <= N; i++) { F.cum[i] = F.cum[i - 1] + F.daily[i]; F.dueAt[i] = F.b * (W[N] ? W[i] / W[N] : 0); }
    F.upTo = Math.max(F.last, day - 1);
    F.due = F.b * F.frac; F.end = F.done ? F.mt / F.done * F.total : 0;
    F.noTargets = !c.targets;   // the office of before this change sends this month's target only
    var ya = 0, yb = 0, yd = 0, yat = 0, run = 0; F.hit = 0; F.full = 0; F.blank = [];
    for (i = 0; i < 12; i++) {
      var k = y + '-' + p2(i + 1), a = mt(k), b = i === mi ? F.b || (c.targets || {})[k] || 0 : (c.targets || {})[k] || 0, d = i < mi ? b : i === mi ? b * F.frac : 0;
      yb += b; ya += a; if (b) { yat += a; yd += d; if (i <= mi) run += a - d; } else if (i <= mi) F.blank.push(i);
      if (i < mi && b) { F.full++; if (a >= b) F.hit++; }
      F.months.push({ i: i, mt: a, b: b, due: d, run: run, now: i === mi, later: i > mi });
    }
    F.ya = ya; F.yb = yb; F.yd = yd; F.ypct = yd ? Math.round(yat / yd * 100) : 0; F.ygap = yat - yd;
    F.weeks = []; for (i = 1; i <= Math.min(N, day); ) { var q = i; while (q < N && new Date(Number(y), mi, q).getDay() !== 0) q++;
      F.weeks.push({ a: i, z: q, mt: F.cum[q] - F.cum[i - 1], due: F.dueAt[Math.min(q, day)] - F.dueAt[i - 1] }); i = q + 1; }
    return F;
  };

  function step(mx, n) { var p = Math.pow(10, Math.floor(Math.log(mx / n) / Math.LN10)); return [1, 2, 2.5, 5, 10].map(function (x) { return x * p; }).filter(function (x) { return mx / x <= n; })[0] || 10 * p; }
  function grid(mx, y, W, L, R) { var s = step(mx, 4), h = ''; for (var v = 0; v <= mx; v += s) h += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (Math.round(v * 10) / 10).toLocaleString('en-US') + '</text>'; return h; }
  function dayChart(F) {
    var W = 360, H = 200, L = 42, R = 8, Tp = 10, B = 24, mx = Math.max(F.b, F.cum[F.N], 1) * 1.04, x = function (d) { return L + (W - L - R) * d / F.N; }, y = function (v) { return Tp + (H - Tp - B) * (1 - v / mx); };
    var a = 'M' + x(0) + ' ' + y(0), g = a, d; for (d = 1; d <= F.N; d++) { g += 'L' + x(d).toFixed(1) + ' ' + y(F.dueAt[d]).toFixed(1); if (d <= F.upTo) a += 'L' + x(d).toFixed(1) + ' ' + y(F.cum[d]).toFixed(1); }
    d = pick || Math.max(1, F.upTo); var has = d <= F.upTo;
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" data-ch="d" role="img" aria-label="' + t('Tan terkumpul lawan sasaran', 'Running tonnes against target') + '">' + grid(mx, y, W, L, R) + [1, 7, 14, 21, 28].map(function (q) { return '<text x="' + x(q) + '" y="' + (H - 6) + '" text-anchor="middle">' + q + '</text>'; }).join('') +
      (F.b ? '<path d="' + g + '" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4"/>' : '') + '<path d="' + a + '" fill="none" stroke="var(--ok)" stroke-width="3" stroke-linejoin="round"/><line x1="' + x(d) + '" x2="' + x(d) + '" y1="' + Tp + '" y2="' + (H - B) + '" stroke="var(--ink)" opacity=".35"/>' +
      (has ? '<circle cx="' + x(d) + '" cy="' + y(F.cum[d]) + '" r="5" fill="var(--ok)"/>' : '') + '</svg><p class="tn-say" data-say><b>' + d + ' ' + mn(F.mi) + '</b> · ' + (has ? t('hari itu ', 'that day ') + f1(F.daily[d]) + ' · ' + t('hingga kini ', 'to date ') + '<b>' + f1(F.cum[d]) + '</b>' : t('belum ada', 'not yet')) + (F.b ? ' · ' + t('patut ', 'due ') + f1(F.dueAt[d]) : '') + '</p>';
  }
  function yearChart(F) {
    var W = 360, H = 190, L = 42, Tp = 8, B = 24, mx = Math.max.apply(null, F.months.map(function (m) { return Math.max(m.mt, m.b); }).concat([1])) * 1.05, y = function (v) { return Tp + (H - Tp - B) * (1 - v / mx); }, cw = (W - L - 4) / 12, s = F.months[msel - 1] || F.months[F.mi];
    var q = s.b && !s.later ? Math.round(s.mt / s.b * 100) : 0;
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" data-ch="y" role="img" aria-label="' + t('Tan ikut bulan lawan sasaran', 'Tonnes by month against target') + '">' + grid(mx, y, W, L, 4) + F.months.map(function (m) { var x = L + m.i * cw + 4, w = cw - 8; return '<rect x="' + x.toFixed(1) + '" y="' + y(m.mt).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(0, y(0) - y(m.mt)).toFixed(1) + '" rx="3" fill="var(--ok)" opacity="' + (m === s ? 1 : .55) + '"/>' + (m.b ? '<line x1="' + (x - 2).toFixed(1) + '" x2="' + (x + w + 2).toFixed(1) + '" y1="' + y(m.b).toFixed(1) + '" y2="' + y(m.b).toFixed(1) + '" stroke="var(--ink)" stroke-width="2.5"/>' : '') + '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" style="font-size:10px">' + mn(m.i) + '</text>'; }).join('') +
      '</svg><p class="tn-say" data-say><b>' + mn(s.i) + '</b> · ' + (s.later ? t('belum mula', 'not started') : f1(s.mt)) + (s.b ? ' / ' + f1(s.b) : ' · ' + t('tiada sasaran', 'no target')) + (q ? ' · <b class="' + EA.papan.colour(q) + '">' + q + '%</b>' : '') + (s.now ? t(' · belum habis', ' · not finished') : '') + '</p>';
  }
  function big(mt, b, pct, frac, due) {
    var cl = EA.papan.colour(pct);
    return '<section class="pp-card pp-num"><b class="pp-big">' + f1(mt) + ' <small>' + (b ? '/ ' + f1(b) + ' ' : '') + t('tan', 'tonnes') + '</small></b>' + (due ? '<p class="pp-pct ' + cl + '">' + pct + '% ' + t('daripada yang patut hingga hari ini', 'of what is due by today') + '</p><div class="pp-bar"><i class="' + cl + '" style="width:' + Math.min(100, mt / b * 100) + '%"></i><em style="left:' + Math.min(100, frac * 100) + '%"></em></div>' : '<p class="hint">' + t('Tiada sasaran.', 'No target.') + '</p>') + '</section>';
  }
  function three(a) { return '<div class="tn-k">' + a.map(function (x) { return '<div class="' + (x[2] || '') + '"><b>' + x[0] + '</b>' + x[1] + '</div>'; }).join('') + '</div>'; }
  function behind(g) { return [gap(g), g < 0 ? t('ketinggalan', 'behind') : t('mendahului', 'ahead'), g < 0 ? 'r' : 'g']; }
  function lg(a, d) { return '<div class="tn-lg"><span><i class="' + a + '"></i>' + t('Sebenar', 'Actual') + '</span><span><i class="' + d + '"></i>' + t('Sasaran', 'Target') + '</span></div>'; }
  function monthHtml(F) {
    var pct = F.due ? Math.round(F.mt / F.due * 100) : 0;
    return big(F.mt, F.b, pct, F.frac, F.due) + three([[F.b ? f1(F.due) : '–', t('patut hingga hari ini', 'due by today')], F.due ? behind(F.mt - F.due) : ['–', t('beza', 'gap')], [f1(F.end), t('jangkaan hujung bulan', 'likely month end') + (F.b ? ' · ' + Math.round(F.end / F.b * 100) + '%' : '')]]) +
      '<h2 class="pp-h2">' + t('Hari demi hari', 'Day by day') + '</h2><section class="pp-card pp-num">' + lg('', 'd') + dayChart(F) + '</section>' +
      '<h2 class="pp-h2">' + t('Ikut minggu', 'By week') + '</h2><section class="pp-card pp-num"><table id="tn-w"><tr><th>' + t('Minggu', 'Week') + '</th><th>' + t('Sebenar', 'Actual') + '</th><th>' + t('Sasaran', 'Target') + '</th><th>' + t('Beza', 'Gap') + '</th></tr>' +
      F.weeks.map(function (w) { return '<tr><td>' + (w.a === w.z ? w.a : w.a + '–' + w.z) + ' ' + mn(F.mi) + '</td><td><b>' + f1(w.mt) + '</b></td><td>' + (F.b ? f1(w.due) : '–') + '</td><td class="' + (w.mt - w.due < 0 ? 'r' : 'g') + '">' + (F.b ? gap(w.mt - w.due) : '–') + '</td></tr>'; }).join('') + '</table><p class="hint">' + t('Sasaran minggu ini hingga hari ini.', 'This week\'s target is up to today.') + '</p></section>';
  }
  function yearHtml(F) {
    if (F.noTargets) return '<section class="pp-card pp-num"><p class="hint">' + t('Sasaran tahun belum diterima dari pejabat. Tekan MUAT bila ada isyarat.', 'The year\'s targets have not come from the office yet. Press MUAT when there is signal.') + '</p></section>';
    return big(F.ya, F.yb, F.ypct, F.yb ? F.yd / F.yb : 0, F.yd) + three([[F.yd ? f1(F.yd) : '–', t('patut hingga hari ini', 'due by today')], F.yd ? behind(F.ygap) : ['–', t('beza', 'gap')], [F.full ? F.hit + ' / ' + F.full : '–', t('bulan capai sasaran', 'months on target')]]) +
      '<h2 class="pp-h2">' + t('Bulan demi bulan', 'Month by month') + '</h2><section class="pp-card pp-num">' + lg('w', 'k') + yearChart(F) + '</section><section class="pp-card pp-num" style="margin-top:10px"><table id="tn-y"><tr><th>' + t('Bulan', 'Month') + '</th><th>' + t('Sebenar', 'Actual') + '</th><th>' + t('Sasaran', 'Target') + '</th><th>%</th><th>' + t('Beza terkumpul', 'Gap to date') + '</th></tr>' +
      F.months.filter(function (m) { return !m.later; }).map(function (m) { var q = m.due ? Math.round(m.mt / m.due * 100) : 0; return '<tr data-tm="' + (m.i + 1) + '"' + ((msel || F.mi + 1) === m.i + 1 ? ' class="sel"' : '') + '><td>' + mn(m.i) + (m.now ? '*' : '') + '</td><td><b>' + f1(m.mt) + '</b></td><td>' + (m.b ? f1(m.due) : '–') + '</td><td class="' + (m.due ? EA.papan.colour(q) : '') + '"><b>' + (m.due ? q : '–') + '</b></td><td class="' + (m.run < 0 ? 'r' : 'g') + '">' + (m.b ? gap(m.run) : '–') + '</td></tr>'; }).join('') +
      '</table><p class="hint">* ' + t('Sasaran hingga hari ini.', 'Target up to today.') + (F.blank.length ? ' ' + t('Tiada sasaran, tidak dikira dalam %: ', 'No target, not counted in the %: ') + F.blank.map(mn).join(', ') + '.' : '') + '</p></section>';
  }

  T.render = function (box, e, co) {
    if (key !== e + '/' + co) { key = e + '/' + co; view = 'm'; pick = 0; msel = 0; }
    var c0 = EA.papan.crop(e), c = c0 && co ? (c0.areas || {})[co] : c0, a = co && EA.lists.areasOf ? EA.lists.areasOf(e).filter(function (x) { return x.company === co; })[0] : null, today = EA.today(), mi = Number(today.slice(5, 7)) - 1;
    var h = '<div class="tn"><div class="tn-hd"><button type="button" class="tn-bk" id="tn-back" aria-label="' + t('Balik', 'Back') + '">‹</button><div><h1>' + esc(a ? a.name : EA.lists.estateName(e)) + '</h1><p class="hint">' + (view === 'm' ? t(LB[mi], LE[mi]) + ' ' + today.slice(0, 4) : t('Januari hingga ', 'January to ') + Number(today.slice(8, 10)) + ' ' + mn(mi) + ' ' + today.slice(0, 4)) + (c0 && c0.at ? ' · ' + t('dimuat ', 'loaded ') + esc(String(c0.at).slice(11)) : '') + (EA.RECORD_ESTATES.indexOf(e) >= 0 ? ' · ' + t('rekod dari Drive', 'record from Drive') : '') + '</p></div></div>';
    if (!c) { box.innerHTML = h + '<section class="pp-card pp-num"><p class="hint">' + t('Belum dimuat. Perlu isyarat.', 'Not loaded yet. Needs signal.') + '</p></section></div>'; }
    else {
      var F = T.facts(c, today);
      box.innerHTML = h + '<div class="pp-seg" role="group">' + [['m', 'Bulan ini', 'This month'], ['y', 'Tahun ini', 'This year']].map(function (x) { return '<button type="button" data-tv="' + x[0] + '" aria-pressed="' + (view === x[0]) + '">' + t(x[1], x[2]) + '</button>'; }).join('') + '</div>' + (view === 'm' ? monthHtml(F) : yearHtml(F)) +
        '<button type="button" class="tn-go" id="tn-tix">' + t('LIHAT TIKET DI REKOD ›', 'SEE THE TICKETS IN RECORDS ›') + '</button></div>';
    }
    var again = function () { T.render(box, e, co); };
    box.querySelector('#tn-back').onclick = function () { location.hash = ''; };
    box.querySelectorAll('[data-tv]').forEach(function (b) { b.onclick = function () { view = b.dataset.tv; again(); }; });
    box.querySelectorAll('[data-tm]').forEach(function (r) { r.onclick = function () { msel = Number(r.dataset.tm); again(); }; });
    box.querySelectorAll('[data-ch]').forEach(function (s) { s.onclick = function (ev) {
      var r = s.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 360 - 42;
      if (s.dataset.ch === 'd') pick = Math.max(1, Math.min(F.N, Math.round(x / 310 * F.N))); else msel = Math.max(1, Math.min(12, Math.floor(x / (314 / 12)) + 1));
      again(); }; });
    var g = box.querySelector('#tn-tix');
    if (g) g.onclick = function () {
      EA.local.set('ea.estate', e);
      if (EA.fh.recView) EA.fh.recView(''); if (EA.fh.history && EA.fh.history.reset) EA.fh.history.reset(); if (EA.fh.recDetail) EA.fh.recDetail('mt', co);
      location.hash = 'field-harvest/history';
    };
  };
})();
