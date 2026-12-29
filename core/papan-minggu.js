// Foundation: Papan pemuka Part C · Minggu and Bulan (Brief_Papan_Pemuka v1.0 rows 10 and 11, signed by YC Lee 24 Dec 2026).
// Behind Ciri baru "papan" with the rest of the dashboard. It only shows: every number is added up on the phone from answers
// the office already gives (crop, history, program, rounds, the weekly meeting), kept under the names the records use, so
// it opens with no signal. Nothing is keyed, saved or sent. What E-Book does not hold is said ("belum"), never guessed.
window.EA = window.EA || {};
(function () {
  var P = EA.papan, H = P.h, back = 0;   // back: 0 = this week, 1 = last week
  function t(bm, en) { return EA.t(bm, en); }
  function esc(s) { return EA.ui.esc(s); }
  function f1(n) { return P.f1(Number(n) || 0); }
  function ha(n) { return (Math.round(n * 100) / 100).toLocaleString('en-US'); }
  function n0(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
  function name(e) { return esc(EA.lists.estateName(e)); }
  function blk(e, b) { var x = (EA.lists.blocksFor(e) || []).filter(function (q) { return q.block === b; })[0]; return esc(t('Blok ', 'Block ') + (x ? x.block : b)); }
  function monday(d) { return H.addDays(d, -((new Date(d + 'T00:00:00').getDay() + 6) % 7)); }
  function sunday(d) { return new Date(d + 'T00:00:00').getDay() === 0; }
  function week() { var a = H.addDays(monday(EA.today()), -7 * back); return { a: a, z: H.addDays(a, 6), end: H.addDays(a, 6) < EA.today() ? H.addDays(a, 6) : EA.today() }; }
  function months(w) { var m = [w.a.slice(0, 7)]; if (w.z.slice(0, 7) !== m[0]) m.push(w.z.slice(0, 7)); return m; }
  function crop(e, m) { return EA.local.get('fh.crop.' + e + '.' + m, null); }
  function keyed(u, est) { var rec = EA.RECORD_ESTATES || []; return H.estates(u, est).filter(function (e) { return rec.indexOf(e) < 0; }); }   // an estate loaded as a record has tonnes only
  function h2(bm, en) { return '<h2 class="pp-h2">' + t(bm, en) + '</h2>'; }
  function wait() { return '<p class="hint">' + t('Belum dimuat. Perlu isyarat.', 'Not loaded yet. Needs signal.') + '</p>'; }
  function tag(cl, s) { return '<b class="pm-t ' + cl + '">' + s + '</b>'; }
  function bar(p, cl, at) { return '<div class="pp-bar"><i class="' + cl + '" style="width:' + Math.max(0, Math.min(100, p)) + '%"></i>' + (at == null ? '' : '<em style="left:' + Math.min(100, at) + '%"></em>') + '</div>'; }
  function row(a, b, small, extra) { return '<div class="pm-r"><div class="pm-l"><span>' + a + '</span>' + (b || '') + '</div>' + (extra || '') + (small ? '<small>' + small + '</small>' : '') + '</div>'; }
  function card(id, body) { return '<section class="pp-card pp-num pm" id="' + id + '">' + (body || wait()) + '</section>'; }
  function each(es, f) { return es.map(function (e) { var x = f(e); return x == null ? '<div class="pm-r"><div class="pm-l"><b>' + name(e) + '</b></div><small>' + t('Belum dimuat', 'Not loaded yet') + '</small></div>' : x; }).join(''); }

  // What an open page asks for, besides what the first page keeps fresh by itself.
  P.weekJobs = function (u, est, tab) {
    var j = [], today = EA.today(), m = today.slice(0, 7), w = week(), last = months(w);
    H.tonEstates(u, est).forEach(function (e) { (tab === 'month' ? [m] : last).forEach(function (x) { if (x <= m) j.push(['crop', e, x, 'fh.crop.' + e + '.' + x]); }); });
    keyed(u, est).forEach(function (e) {
      if (tab === 'month') { j.push(['history', e, m, 'fh.hist.' + e + '.' + m], ['program', e, m, 'fh.prog.' + e + '.' + m]); return; }
      last.forEach(function (x) { if (x <= m) j.push(['history', e, x, 'fh.hist.' + e + '.' + x]); });
      j.push(['program', e, w.end.slice(0, 7), 'fh.prog.' + e + '.' + w.end.slice(0, 7)], ['meet', e, w.a, 'fh.meet.' + e + '.' + w.a], ['rounds', e, '', 'fh.rounds.' + e]);
    });
    return j;
  };

  // ---------- tonnes ----------
  // The estate's lines (the Paitan group by area), each { name, key, get(m) = that month's crop of the line }.
  function lines(e, m) {
    var c = crop(e, m); if (!c) return null;
    var nm = EA.lists.areasOf ? EA.lists.areasOf(e) : [], A = c.areas ? Object.keys(c.areas) : [];
    if (A.length < 2) return [{ name: EA.lists.estateName(e), key: e, co: '' }];
    return A.map(function (co) { var a = nm.filter(function (x) { return x.company === co; })[0]; return { name: a ? a.name : co, key: e + '/' + co, co: co }; });
  }
  function part(e, m, co) { var c = crop(e, m); return c && co ? (c.areas || {})[co] || null : c; }
  function budget(e, m, co, near) { var c = part(e, m, co), n = part(e, near, co); return (c && c.budget && c.budget.mt) || ((c && c.targets) || (n && n.targets) || {})[m] || 0; }
  function tonnesWeek(e, w) {
    var m = months(w), L = lines(e, w.end.slice(0, 7)) || lines(e, m[0]); if (!L) return null;
    return L.map(function (l) {
      var mt = 0, all = 0, due = 0, gap = false, near = w.end.slice(0, 7);
      m.forEach(function (x) { if (x > near) return; var c = part(e, x, l.co); if (!c) { if (!crop(e, x)) gap = true; return; } (c.tickets || []).forEach(function (k) { if (k.date >= w.a && k.date <= w.z) mt += Number(k.nett) || 0; }); });
      for (var i = 0, d = w.a; i < 7; i++, d = H.addDays(d, 1)) { if (sunday(d)) continue; var b = budget(e, d.slice(0, 7), l.co, near) / (EA.fh.workShare(d.slice(0, 7)).total || 1); all += b; if (d <= w.end) due += b; }
      return { name: l.name, mt: mt, all: all, due: due, gap: gap };
    });
  }
  function tonnesHtml(u, est, w) {
    var es = H.tonEstates(u, est), sum = 0, due = 0, bmt = 0, x = each(es, function (e) {
      var T = tonnesWeek(e, w); if (!T) return null;
      return T.map(function (r) {
        sum += r.mt; if (r.due) { due += r.due; bmt += r.mt; }
        var p = r.due ? Math.round(r.mt / r.due * 100) : 0, cl = P.colour(p);
        return row('<b>' + esc(r.name) + '</b>', r.due ? tag(cl, p + '%') : '', f1(r.mt) + (r.all ? ' / ' + f1(r.all) + ' MT · ' + t('patut hingga ', 'due by ') + H.dm(w.end) + ' ' + f1(r.due) : ' MT · ' + t('bajet belum dimuat', 'budget not loaded')) + (r.gap ? ' · ' + t('sebahagian belum dimuat', 'part not loaded yet') : ''), r.all ? bar(r.mt / r.all * 100, cl, r.due / r.all * 100) : '');
      }).join('');
    }), pc = due ? Math.round(bmt / due * 100) : 0;
    return h2('Tan minggu ini', 'Tonnes this week').replace(/minggu ini|this week/, back ? t('minggu lepas', 'last week') : '$&') + card('pm-mt', '<b class="pp-big">' + f1(sum) + ' <small>' + t('tan', 'tonnes') + '</small></b>' + (due ? '<p class="pp-pct ' + P.colour(pc) + '">' + pc + '% ' + t('daripada yang patut', 'of what is due') + '</p>' : '') + x);
  }

  // ---------- the round ----------
  function meet(e, w) { return EA.local.get('fh.meet.' + e + '.' + w.a, null); }
  function mline(e, w, k) { var a = meet(e, w); return a && a.lines && !a.demo ? a.lines.filter(function (x) { return x.k === k; })[0] || {} : null; }
  function roundHtml(es, w) {
    var R = EA.fh.pusingan, any = false;
    var x = each(es, function (e) {
      if (R && R.on(e) && !back) {   // Pusingan tuai is the one place the round is worked out (Rule 5)
        var S = R.state(e); if (S.ok === 'wait') return null; any = true;
        var B = S.blocks.filter(function (b) { return b.day; }).sort(function (a, b) { return b.day - a.day; });
        if (!B.length) return row('<b>' + name(e) + '</b>', '', t('Tiada hari tuai ikut blok', 'No harvest days by block'));
        return row('<b>' + name(e) + '</b>', '', t('Tuai dahulu: ', 'Harvest first: ') + blk(e, B[0].b), '<div class="pm-c">' + B.map(function (b) { return tag(b.late ? 'r' : b.day >= 14 ? 'a' : 'g', blk(e, b.b) + ' · ' + b.day); }).join('') + '</div>');
      }
      var L = mline(e, w, 'round'); if (!L) return null;
      return row('<b>' + name(e) + '</b>', L.nodata || L.v == null ? '' : tag(L.v > 15 ? 'r' : L.v >= 14 ? 'a' : 'g', L.v + t(' hari', ' days')), L.nodata || L.v == null ? t('Tiada rekod tuai ikut blok', 'No harvest record by block') : t('Paling lama tidak dituai: ', 'Longest not harvested: ') + blk(e, L.block));
    });
    return h2('Pusingan tuai', 'Harvesting round') + card('pm-rd', x + '<p class="hint">' + (any ? t('Hari dalam pusingan. Merah: lebih 15 hari.', 'Day of the round. Red: over 15 days.') : t('Merah: lebih 15 hari. Semua blok ditunjuk bila Pusingan tuai dibuka.', 'Red: over 15 days. Every block shows when Harvesting round is opened.')) + '</p>');
  }

  // ---------- the programme ----------
  function job(c) { var j = EA.lists.task(c); return esc(j ? t(j.bm, j.en) : c); }
  function days(e, w) { var out = [], d = w.a, miss = false; for (; d <= w.end; d = H.addDays(d, 1)) { var x = H.hist(e, d); if (x === null) miss = true; else if (x.date) out.push(x); } return miss && !out.length ? null : { list: out, miss: miss }; }
  function prog(e, w) { return EA.local.get('fh.prog.' + e + '.' + w.end.slice(0, 7), null); }
  function jobs(e, w) {
    var p = prog(e, w), m = w.end.slice(0, 7); if (!p || !p.programme) return null;
    var o = {}; p.programme.forEach(function (r) { if (r.month === m && r.ha > 0) { var j = o[r.task] || (o[r.task] = { task: r.task, plan: 0, did: 0, wk: 0, blocks: {} }); j.plan += r.ha; j.blocks[r.block] = 1; } });
    Object.keys(p.done || {}).forEach(function (k) { var q = k.split('|'); if (q[2] === m && o[q[0]] && o[q[0]].blocks[q[1]]) o[q[0]].did += Number(p.done[k]) || 0; });
    var D = days(e, w); (D ? D.list : []).forEach(function (d) { (d.work || []).forEach(function (x) { if (o[x.task] && d.date.slice(0, 7) === m) o[x.task].wk += /^ha$/i.test(String(x.unit)) ? Number(x.qty) || 0 : Number(x.plan_ha) || 0; }); });
    return Object.keys(o).map(function (k) { return o[k]; });
  }
  function share(w) {   // working days of the month gone by the end of the week shown
    var m = w.end.slice(0, 7), n = 0, d = m + '-01'; for (; d <= w.end; d = H.addDays(d, 1)) if (!sunday(d)) n++;
    return n / (EA.fh.workShare(m).total || 1);
  }
  function progHtml(es, w) {
    var fr = share(w), x = each(es, function (e) {
      var J = jobs(e, w); if (!J) return null;
      if (!J.length) return row('<b>' + name(e) + '</b>', '', t('Tiada program bulan ini', 'No programme this month'));
      return J.map(function (j) {
        var p = j.did / j.plan * 100, cl = P.colour(Math.round(j.did / (j.plan * fr) * 100));
        return row('<b>' + name(e) + '</b> · ' + job(j.task), tag(cl, ha(j.did) + ' / ' + ha(j.plan) + ' Ha'), (j.wk ? t('Minggu ini ', 'This week ').replace(/Minggu ini|This week/, back ? t('Minggu itu', 'That week') : '$&') + ha(j.wk) + ' Ha · ' : '') + (j.did ? t('patut hingga ', 'due by ') + H.dm(w.end) + ' ' + ha(j.plan * fr) + ' Ha' : t('Belum mula', 'Not started')), bar(p, cl, fr * 100));
      }).join('');
    });
    return h2('Program bulan ini · Ha', 'This month\'s programme · Ha') + card('pm-pg', x);
  }

  // ---------- manpower ----------
  function men(D) {   // the week's (or month's) working days with a chit: heads present, on the list, harvesting; a man on two jobs is one man
    var n = 0, on = 0, all = 0, hv = 0;
    D.list.forEach(function (d) {
      if (H.rest(d.date) || !(d.chits || []).length) return;
      var o = {}, a = {}, h = {}; d.chits.forEach(function (c) { (c.rows || []).forEach(function (r) { a[r.worker_id] = 1; if (r.muster === 'H') { o[r.worker_id] = 1; if (r.task_code === (EA.lists.HARVEST || 'HA')) h[r.worker_id] = 1; } }); });
      n++; on += Object.keys(o).length; all += Object.keys(a).length; hv += Object.keys(h).length;
    });
    return { n: n, pct: all ? Math.round(on * 100 / all) : 0, on: n ? on / n : 0, all: n ? all / n : 0, hv: n ? hv / n : 0 };
  }
  function need(e, m) { var c = crop(e, m), b = c && c.budget; return b && b.mt ? Math.ceil(b.mt / (b.days || EA.fh.workShare(m).total) / (EA.lists.harvestMtDay || 1.5)) : 0; }
  function menHtml(es, w) {
    var x = each(es, function (e) {
      var D = days(e, w); if (!D) return null;
      var M = men(D), q = need(e, w.end.slice(0, 7)); if (!M.n) return row('<b>' + name(e) + '</b>', '', t('Belum ada chit minggu ini', 'No chit yet this week'));
      return row('<b>' + name(e) + '</b>', tag(M.pct >= 90 ? 'g' : M.pct >= 85 ? 'a' : 'r', M.pct + '% ' + t('hadir', 'present')), t('Purata sehari: ', 'A day, on average: ') + f1(M.on) + ' / ' + f1(M.all) + t(' orang', ' men') + ' · <span class="' + (q && M.hv < q ? 'pm-x' : '') + '">' + t('penuai ', 'harvesters ') + f1(M.hv) + (q ? t(', perlu ', ', need ') + q : '') + '</span>');
    });
    return h2('Tenaga kerja', 'Manpower') + card('pm-mn', x);
  }

  // ---------- machines, things to arrive, the meeting, lots ----------
  function machHtml(es, w) {
    var x = each(es, function (e) {
      var a = mline(e, w, 'mach'), s = mline(e, w, 'svc'); if (!a) return null;
      var r = (a.down || []).map(function (d) { return row('<b>' + esc(d.reg) + '</b> · ' + name(e), tag('r', t('rosak ', 'down ') + d.days + t(' hari', ' days')), esc(d.why)); })
        .concat((a.dead || []).map(function (d) { return row('<b>' + esc(d.reg) + '</b> · ' + name(e), tag('a', t('meter rosak', 'meter broken')), d.days + t(' hari', ' days')); }))
        .concat((s.regs || []).map(function (g) { return row('<b>' + esc(g) + '</b> · ' + name(e), tag('a', t('servis lewat', 'service late')), ''); }));
      return r.length ? r.join('') : row('<b>' + name(e) + '</b>', '', '✓ ' + t('Tiada rosak atau servis lewat dalam rekod', 'None down or late for service in the records'));
    });
    return h2('Jentera', 'Machines') + card('pm-mc', x);
  }
  function comeHtml(es, w) {   // the manuring still to do, this month and any new month next week begins, with its dose
    var nx = H.addDays(w.z, 7).slice(0, 7), x = each(es, function (e) {
      var p = prog(e, w), m = w.end.slice(0, 7); if (!p || !p.programme) return null;
      var L = p.programme.filter(function (r) { return r.dose > 0 && r.ha > 0 && (r.month === m || r.month === nx); }).map(function (r) { return { r: r, left: r.ha - ((p.done || {})[r.task + '|' + r.block + '|' + r.month] || 0) }; }).filter(function (q) { return q.left > 0.005; });
      if (!L.length) return row('<b>' + name(e) + '</b>', '', t('Tiada baja dalam program', 'No fertiliser in the programme'));
      return L.slice(0, 6).map(function (q) { return row('<b>' + name(e) + '</b> · ' + job(q.r.task) + ' ' + blk(e, q.r.block), tag('q', ha(q.left) + ' Ha'), ha(q.r.dose) + t(' kg sepokok', ' kg a palm') + (q.r.month !== m ? t(' · bulan depan', ' · next month') : '')); }).join('') + (L.length > 6 ? '<p class="hint">+ ' + (L.length - 6) + t(' lagi di Rekod › Program', ' more in Records › Program') + '</p>' : '');
    });
    return h2('Baja yang perlu ada', 'Fertiliser that must be there') + card('pm-cm', x + '<p class="hint">' + t('Dari program. Stok: belum, menunggu bilik Stor.', 'From the programme. Stock: not yet, waits for the Store room.') + '</p>');
  }
  function meetHtml(es, w) {
    var today = EA.today(), x = each(es, function (e) {
      var a = meet(e, w); if (!a || !a.promises) return null;
      var L = a.promises.filter(function (q) { return !q.closed; }).concat(a.status === 'confirmed' ? (a.acts || []).filter(function (q) { return !q.none; }) : []);
      if (!L.length) return row('<b>' + name(e) + '</b>', '', t('Tiada tindakan terbuka', 'No open action'));
      return L.slice(0, 6).map(function (q) { var l = q.due && q.due < today; return row(esc(q.text), tag(l ? 'r' : 'q', (l ? t('lewat · ', 'late · ') : '') + H.dm(q.due)), esc(q.whoName) + ' · ' + name(e)); }).join('') + (L.length > 6 ? '<p class="hint">+ ' + (L.length - 6) + t(' lagi dalam minit', ' more in the minutes') + '</p>' : '');
    });
    return h2('Tindakan mesyuarat', 'Meeting actions') + card('pm-mt2', x);
  }
  function lotsHtml(es) {
    var LATE = EA.lists.lotRound.HA.late, today = EA.today(), dn = function (d) { return Math.round((new Date(today + 'T00:00:00') - new Date(d + 'T00:00:00')) / 864e5); };
    var x = each(es, function (e) {
      var r = EA.local.get('fh.rounds.' + e, null); if (!r || !r.lots) return null;
      var o = r.lots[EA.lists.HARVEST || 'HA'] || {}, L = Object.keys(o).map(function (l) { return { l: l, n: dn(o[l]) }; }).filter(function (q) { return q.n > LATE; }).sort(function (a, b) { return b.n - a.n; });
      if (!Object.keys(o).length) return row('<b>' + name(e) + '</b>', '', t('Tiada rekod tuai ikut petak', 'No harvest record by lot'));
      return row('<b>' + name(e) + '</b>', L.length ? tag('r', L.length + t(' petak', ' lots')) : '', L.length ? L.slice(0, 8).map(function (q) { return esc(q.l) + ' (' + q.n + ')'; }).join(', ') + (L.length > 8 ? '…' : '') : '✓ ' + t('Semua dituai dalam 15 hari', 'All harvested within 15 days'));
    });
    return h2('Petak untuk disemak', 'Lots to check') + card('pm-lt', x + '<p class="hint">' + t('Petak tidak dituai lebih 15 hari. Nombor: hari.', 'Lots not harvested for over 15 days. The number: days.') + '</p>');
  }

  P.weekPage = function (u, est) {
    var w = week(), es = keyed(u, est);
    return '<div class="pm-nav"><button type="button" data-wk="1" aria-label="' + t('Minggu lepas', 'Last week') + '"' + (back ? ' disabled' : '') + '>‹</button><b>' + H.dm(w.a) + ' – ' + H.dm(w.z) + '</b><button type="button" data-wk="0" aria-label="' + t('Minggu ini', 'This week') + '"' + (back ? '' : ' disabled') + '>›</button></div>' +
      '<div class="pp-cols"><div>' + tonnesHtml(u, est, w) + roundHtml(es, w) + progHtml(es, w) + menHtml(es, w) + '</div><div>' + machHtml(es, w) + comeHtml(es, w) + meetHtml(es, w) + (back ? '' : lotsHtml(es)) + '</div></div>';
  };
  P.wireWeek = function (box, redraw) { box.querySelectorAll('[data-wk]').forEach(function (b) { b.onclick = function () { back = Number(b.dataset.wk); redraw(); }; }); };

  // ---------- Bulan: for the group (Brief_Semakan_Harian_Mingguan_Bulanan v1.0, M3; YC Lee 29 Dec 2026 10:26 pm) ----------
  // HQ's own "Budget vs Actual" table and its WhatsApp message, made from the figures of this page: no second budget page (Rule 3).
  // HQ reads the message and sends it herself; the app never sends. Abandoned palm: only what E-Book holds is shown.
  var G = [], canSend = false, tbl = false;
  var GN = { SPLT: 'SPLT', PJSB: 'PJSB', '43AC': '43 Acres' };
  function groups() { var o = []; ['SPLT', 'PJSB', '43AC'].concat(G.map(function (r) { return r.grp; })).forEach(function (g) { if (o.indexOf(g) < 0 && G.some(function (r) { return r.grp === g; })) o.push(g); }); return o; }
  function left(S) { return S.total - S.done; }
  function perDay(r, S) { return r.b && left(S) > 0 ? Math.max(0, r.b - r.mt) / left(S) : 0; }
  function tableHtml(S) {
    var tb = 0, tm = 0, x = groups().map(function (g) {
      return '<tr class="g"><td colspan="7">' + esc(GN[g] || g) + '</td></tr>' + G.filter(function (r) { return r.grp === g; }).map(function (r) {
        if (r.b) { tb += r.b; tm += r.mt; }
        return '<tr><td>' + esc(r.name) + '</td><td>' + (r.b ? f1(r.b) : '—') + '</td><td>' + f1(r.mt) + '</td><td>' + (r.b ? Math.round(r.mt / r.b * 100) + '%' : '—') + '</td><td>' + (r.b ? f1(r.b - r.mt) : '—') + '</td><td>' + left(S) + '</td><td>' + (r.b ? f1(perDay(r, S)) : '—') + '</td></tr>';
      }).join('');
    }).join('');
    return '<div class="pm-tw"><table id="pm-tbl"><tr><th>' + t('Ladang', 'Estate') + '</th><th>' + t('Bajet', 'Budget') + '</th><th>' + t('Bulan ini', 'To date') + '</th><th>%</th><th>' + t('Baki', 'Balance') + '</th><th>' + t('Hari kerja lagi', 'Working days left') + '</th><th>' + t('Perlu sehari', 'Needed a day') + '</th></tr>' + x +
      '<tr class="s"><td>' + t('Jumlah', 'Total') + '</td><td>' + f1(tb) + '</td><td>' + f1(tm) + '</td><td>' + (tb ? Math.round(tm / tb * 100) + '%' : '—') + '</td><td>' + f1(tb - tm) + '</td><td>' + left(S) + '</td><td>' + (left(S) > 0 ? f1(Math.max(0, tb - tm) / left(S)) : '—') + '</td></tr></table></div>';
  }
  function groupText(m, S) {   // Bahasa Malaysia only: it goes to the group
    var mn = 'Januari Februari Mac April Mei Jun Julai Ogos September Oktober November Disember'.split(' ')[Number(m.slice(5, 7)) - 1], td = EA.today(), tb = 0, tm = 0;
    var L = ['*FFB · BAJET LAWAN SEBENAR · ' + mn + ' ' + m.slice(0, 4) + '*', 'Hingga ' + Number(td.slice(8, 10)) + '/' + Number(td.slice(5, 7)) + ' · ' + left(S) + ' hari kerja lagi', ''];
    groups().forEach(function (g) {
      L.push('*' + (GN[g] || g) + '*');
      G.filter(function (r) { return r.grp === g; }).forEach(function (r) {
        if (r.b) { tb += r.b; tm += r.mt; }
        L.push(r.b ? (r.mt < r.b * S.frac * 0.95 ? '🔴 ' : '🟢 ') + r.name + ' ' + f1(r.mt) + ' / ' + f1(r.b) + ' · ' + Math.round(r.mt / r.b * 100) + '% · baki ' + f1(r.b - r.mt) + ' · perlu ' + f1(perDay(r, S)) + ' sehari' : '⚪ ' + r.name + ' ' + f1(r.mt) + ' · bajet belum dimuat');
      });
    });
    L.push('', '*JUMLAH* ' + f1(tm) + ' / ' + f1(tb) + (tb ? ' · ' + Math.round(tm / tb * 100) + '%' : ''), '', 'Sumber: tiket kilang dalam E-Book' + (G.some(function (r) { return r.rec; }) ? ' · Kawananan: buku Kawananan' : ''));
    return L.join('\n');
  }
  function palmHtml(es, m) {
    var any = false, x = es.map(function (e) {
      var p = EA.local.get('fh.prog.' + e + '.' + m, null); if (!p || !p.programme) return '<tr><td>' + name(e) + '</td><td colspan="2">' + t('Belum dimuat', 'Not loaded yet') + '</td></tr>';
      var plan = 0, did = 0; p.programme.forEach(function (r) { if (r.task === 'AP' && r.month === m) plan += Number(r.ha) || 0; });
      Object.keys(p.done || {}).forEach(function (k) { var q = k.split('|'); if (q[0] === 'AP' && q[2] === m) did += Number(p.done[k]) || 0; });
      if (plan || did) any = true;
      return '<tr><td>' + name(e) + '</td><td>' + (plan ? n0(plan) : t('belum', 'not yet')) + '</td><td>' + n0(did) + '</td></tr>';
    }).join('');
    return h2('Cantas pokok terbiar', 'Abandoned palm pruning') + card('pm-ap', '<div class="pm-tw"><table><tr><th>' + t('Ladang', 'Estate') + '</th><th>' + t('Program bulan ini', 'This month\'s programme') + '</th><th>' + t('Siap bulan ini', 'Done this month') + '</th></tr>' + x + '</table></div>' +
      '<p class="hint">' + t('Baki awal pokok terbiar belum ada dalam E-Book, jadi baki tidak dikira. Ibu Pejabat beri senarai baki awal; selepas itu baki dikira sendiri.', 'The opening balance of abandoned palms is not in E-Book yet, so no balance is worked out. HQ gives the opening list; after that the balance works itself out.') + '</p>');
  }
  function groupHtml(es, m, S) {
    if (!G.length) return '';
    return h2('Untuk kumpulan', 'For the group') + card('pm-grp', (tbl ? tableHtml(S) : '') +
      '<button type="button" class="btn btn-ghost" id="pm-tb">' + (tbl ? 'HIDE THE TABLE<small>SOROK JADUAL</small>' : 'TABLE LIKE HQ\'S<small>JADUAL SEPERTI IBU PEJABAT</small>') + '</button>' +
      (canSend ? '<button type="button" class="btn" id="pm-wa">SEND TO WHATSAPP<small>HANTAR KE WHATSAPP</small></button><p class="hint">' + t('Baca dahulu, kemudian hantar sendiri. App tidak menghantar tanpa anda.', 'Read it first, then send it yourself. The app never sends without you.') + '</p>' : '')) + palmHtml(es, m);
  }
  P.wireMonth = function (box, redraw) {
    var a = box.querySelector('#pm-tb'); if (a) a.onclick = function () { tbl = !tbl; redraw(); };
    var w = box.querySelector('#pm-wa'); if (w) w.onclick = function () {
      var m = EA.today().slice(0, 7), text = groupText(m, EA.fh.workShare(m));
      EA.ui.openSheet('<h2 id="sheet-title">' + t('Mesej untuk kumpulan', 'Message for the group') + '</h2><pre class="pm-pre" id="pm-txt"></pre><div class="actions"><button type="button" class="btn btn-ghost btn-back" id="pm-no">‹ BACK<small>‹ BALIK</small></button><button type="button" class="btn btn-ok" id="pm-go">WHATSAPP<small>BUKA WHATSAPP</small></button></div>', function (sh) {
        sh.querySelector('#pm-txt').textContent = text; sh.querySelector('#pm-no').onclick = EA.ui.closeSheet;
        sh.querySelector('#pm-go').onclick = function () { if (navigator.share) navigator.share({ text: text }).catch(function () {}); else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); };
      });
    };
  };
  P.groupText = groupText;

  // ---------- Bulan ----------
  P.monthPage = function (u, est) {
    var m = EA.today().slice(0, 7), S = EA.fh.workShare(m), es = keyed(u, est), sum = 0, bmt = 0, B = 0, tap = u.role !== 'HQ'; G = []; canSend = u.role === 'HQ' || u.role === 'Owner';
    var x = each(H.tonEstates(u, est), function (e) {
      var L = lines(e, m); if (!L) return null;
      return L.map(function (l) {
        var c = part(e, m, l.co), mt = ((c.months || []).filter(function (q) { return q.month === m; })[0] || {}).mt || 0, b = budget(e, m, l.co, m), due = b * S.frac, p = due ? Math.round(mt / due * 100) : 0, cl = P.colour(p);
        sum += mt; if (b) { B += b; bmt += mt; }
        G.push({ name: l.name, grp: l.co || ((EA.lists.estates || []).filter(function (q) { return q.code === e; })[0] || {}).company || '', b: b, mt: mt, rec: (EA.RECORD_ESTATES || []).indexOf(e) >= 0 });
        var r = row('<b>' + esc(l.name) + '</b>', due ? tag(cl, p + '%') : '', f1(mt) + (b ? ' / ' + f1(b) + ' MT · ' + t('patut ', 'due ') + f1(due) : ' MT · ' + t('bajet belum dimuat', 'budget not loaded')) + (S.done ? ' · ' + t('ikut rentak ini ', 'at this pace ') + n0(mt / S.done * S.total) + ' MT' : ''), b ? bar(mt / b * 100, cl, S.frac * 100) : '');
        return tap ? '<button type="button" class="pm-b" data-ton="' + esc(l.key) + '">' + r + '</button>' : r;
      }).join('');
    }), due = B * S.frac, pc = due ? Math.round(bmt / due * 100) : 0;
    var h = h2('Bulan ini lawan bajet', 'This month against budget') + card('pp-mt', '<b class="pp-big">' + f1(sum) + ' <small>' + t('tan', 'tonnes') + '</small></b>' + (due ? '<p class="pp-pct ' + P.colour(pc) + '">' + pc + '% ' + t('daripada yang patut hingga hari ini', 'of what is due by today') + '</p><p class="hint">' + t('Patut ', 'Due ') + f1(due) + ' · ' + t('bajet bulan ', 'month budget ') + f1(B) + '</p>' : '') + x);
    var o = each(es, function (e) {
      var c = crop(e, m), D = days(e, { a: m + '-01', end: EA.today() }), R = EA.fh.pusingan; if (!c) return null;
      var hd = 0; (c.harvesters || []).forEach(function (q) { hd += Object.keys(q.days || {}).length; });
      var mt = ((c.months || []).filter(function (q) { return q.month === m; })[0] || {}).mt || 0, M = D ? men(D) : null, rej = (c.tickets || []).reduce(function (a, q) { return a + (Number(q.rej) || 0); }, 0), k = [];
      if (R && R.on(e)) { var W = R.state(e).blocks.filter(function (b) { return b.day; }).sort(function (a, b) { return b.day - a.day; })[0]; k.push([W ? W.day + t(' hari', ' days') : '—', t('pusingan paling lama', 'longest round'), W && W.late ? 'r' : '']); }
      else k.push(['belum', t('pusingan: menunggu Pusingan tuai', 'round: waits for Harvesting round'), 'q']);
      var per = hd ? mt / hd : 0, tg = EA.lists.harvestMtDay || 1.5;
      k.push([per ? per.toFixed(2) + ' MT' : '—', t('seorang penuai sehari · sasaran ', 'a harvester a day · target ') + tg, per && per < tg ? 'r' : per ? 'g' : '']);
      k.push([M && M.n ? M.pct + '%' : '—', t('hadir', 'present'), M && M.n ? (M.pct >= 90 ? 'g' : M.pct >= 85 ? 'a' : 'r') : '']);
      k.push([n0(rej), t('tandan ditolak kilang', 'bunches rejected by the mill'), '']);
      return '<div class="pm-r"><div class="pm-l"><b>' + name(e) + '</b></div><div class="pm-4">' + k.map(function (q) { return '<div class="' + q[2] + '"><b>' + (q[0] === 'belum' ? t('belum', 'not yet') : q[0]) + '</b>' + q[1] + '</div>'; }).join('') + '</div></div>';
    });
    return '<div class="pp-cols"><div>' + h + groupHtml(es, m, S) + '</div><div>' + h2('Empat nombor lain', 'Four other numbers') + card('pm-4n', o) + '</div></div>';
  };
})();
