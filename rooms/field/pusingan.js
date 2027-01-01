// Field & Harvest: Pusingan tuai · Harvesting round. Read only. Brief_Pusingan_Tuai v1.0, signed by YC Lee 17 Dec 2026
// ("sign b"); samples "E-Book harvesting round" and "Harvesting round on dashboards". Behind Ciri baru "Pusingan tuai".
// The one rule (brief §2), worked out here once and used by all six places (Rule 5):
// - Round day = days since the round started in the block. The day it starts is day 1; Sundays and holidays count too.
// - A new round starts on the first harvest in a block after 5 or more days with no harvest there (harvestGap).
// - Late = round day over 15 (lotRound). Lots waiting = lots with no harvest since the round started.
// Where it comes from: the office's month crop by block and day (crop.blocks, from the harvesters' lines in Kerja), the last
// harvest of each lot (rounds.lots) and this phone's own Kerja. Nothing new is keyed, saved or sent, and no office change.
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var BACK = 3, FIRST = '2026-01', AT = 'fh.pus.at', KC = 'fh.crop.', open = {}, busy = false, queue = [], failed = {};
  function esc(s) { return EA.ui.esc(s); }
  function on(est) { return !!(EA.baru && EA.baru('pusingan', est)) && !(EA.isRecord && EA.isRecord(est)); }   // a record estate (Kawananan) keys no Kerja: nothing to count
  function LATE() { return EA.lists.lotRound.HA.late; }
  function GAP() { return EA.lists.harvestGap; }
  function dn(s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5; }
  function iso(m, d) { return m + '-' + String(d).padStart(2, '0'); }
  function daysIn(m) { return new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(); }
  function addM(m, n) { var x = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)); return x.toISOString().slice(0, 7); }
  function dm(s) { return Number(s.slice(8, 10)) + ' ' + EA.t(EA.ui.monBm, EA.ui.monEn)[Number(s.slice(5, 7)) - 1]; }
  function rest(s) { return new Date(s + 'T00:00:00Z').getUTCDay() === 0 || (EA.lists.holidays || []).indexOf(s) >= 0; }
  function bk(b) { b = String(b || '').trim(); return /^\d$/.test(b) ? '0' + b : b; }
  function months(m) { var out = []; for (var i = BACK; i >= 0; i--) { var x = addM(m, -i); if (x >= FIRST) out.push(x); } return out; }

  // ---------- the harvest days of each block, over the month asked for and the three before it ----------
  function gather(est, m) {
    var by = {}, none = {}, from = '', ms = months(m), today = EA.today();
    function put(b, d, n) { if (d > today || !(n > 0)) return; b = bk(b); var o = b && b !== '?' ? (by[b] || (by[b] = {})) : none; o[d] = Math.max(o[d] || 0, n); }
    // Only months the office has sent, one after another back from the month asked for: a hole must not look like a rest.
    for (var i = ms.length - 1; i >= 0; i--) {
      var c = EA.local.get(KC + est + '.' + ms[i], null);
      if (!c || !c.blocks) break;
      from = ms[i] + '-01';
      c.blocks.forEach(function (x) { Object.keys(x.days || {}).forEach(function (d) { put(x.block, iso(ms[i], d), Number(x.days[d]) || 0); }); });
    }
    if (!from) return null;
    var last = {}, r = EA.local.get('fh.rounds.' + est, null), src = (r && r.lots && r.lots[EA.lists.HARVEST]) || null;
    if (src) Object.keys(src).forEach(function (l) { last[l] = String(src[l]).slice(0, 10); });
    // This phone's own Kerja, sent or not: the staff in the field sees today's harvest at once.
    (EA.local.get('fh.work', []) || []).forEach(function (s) {
      if (s.estate !== est || !s.rec || String(s.date) < from || String(s.date).slice(0, 7) > m) return;
      (s.rec.lines || []).forEach(function (l) {
        if (l.task_code !== EA.lists.HARVEST || !(Number(l.bunches) > 0)) return;
        put(l.block, String(s.date), Number(l.bunches));
        String(l.lot || '').split(/[\s,]+/).forEach(function (x) { if (x && (!last[x] || s.date > last[x])) last[x] = String(s.date); });
      });
    });
    return { by: by, none: none, from: from, last: src ? last : null };
  }
  // The rounds of one block: where each started. sure = the start was seen (5 clear days before it are in the records held).
  function rounds(days, from) {
    var ds = Object.keys(days || {}).sort(), out = [], prev = '';
    ds.forEach(function (d) {
      if (!prev) out.push({ start: d, sure: dn(d) - dn(from) >= GAP() });
      else if (dn(d) - dn(prev) > GAP()) out.push({ start: d, sure: true });
      prev = d;
    });
    return out;
  }
  function dayOf(rs, d) { var r = null; rs.forEach(function (x) { if (x.start <= d) r = x; }); return r ? { n: dn(d) - dn(r.start) + 1, sure: r.sure } : null; }
  // Today, for every block of the estate.
  function state(est) {
    var today = EA.today(), G = gather(est, today.slice(0, 7));
    if (!G) return { ok: 'wait', est: est, blocks: [] };
    var list = EA.lists.blocksFor(est), any = list.some(function (b) { return G.by[b.block]; }), since = EA.dayAgo(30);
    var S = { est: est, from: G.from, G: G, ok: any ? 'ok' : Object.keys(G.none).length || Object.keys(G.by).length ? 'noblock' : 'none',
      none: Object.keys(G.none).filter(function (d) { return d >= since; }).length };
    S.blocks = !any ? [] : list.map(function (b) {
      var days = G.by[b.block], rs = rounds(days, G.from), r = rs[rs.length - 1], o = { b: b.block, ha: Number(b.ha) || 0, rs: rs, days: days || {}, start: '', day: 0, sure: true, late: false, lens: [], lots: [], done: 0, wait: null };
      if (!r) return o;
      o.start = r.start; o.sure = r.sure; o.day = dn(today) - dn(r.start) + 1; o.late = o.day > LATE();
      for (var i = rs.length - 1; i > 0 && o.lens.length < 3; i--) if (rs[i - 1].sure) o.lens.push(dn(rs[i].start) - dn(rs[i - 1].start));
      if (!G.last) return o;
      o.wait = 0;
      o.lots = EA.lists.lotsFor(est, b.block).map(function (l) {
        // The office's last date of a lot may come from the morning chit; it counts only on a day the block was harvested.
        var d = G.last[l.lot], ok = !!d && d >= r.start && !!o.days[d];
        if (ok) o.done++; else o.wait++;
        return { lot: l.lot, n: ok ? dn(today) - dn(d) : -1 };
      });
      return o;
    });
    return S;
  }
  function lateOnes(S) { return S.blocks.filter(function (x) { return x.late; }).sort(function (a, b) { return b.day - a.day; }); }
  function dayTxt(x) { return x.start ? (x.sure ? '' : '≥') + x.day : '—'; }
  function avg(S) { var n = 0, t = 0; S.blocks.forEach(function (x) { x.lens.forEach(function (l) { n++; t += l; }); }); return n ? Math.round(t / n) : 0; }

  // ---------- the words ----------
  function blk(b) { return EA.t('Blok ', 'Block ') + b; }
  function waitTxt(x) { return x.wait == null ? EA.t('petak belum dimuat', 'lots not loaded yet') : x.wait + EA.t(' petak menunggu', x.wait === 1 ? ' lot waiting' : ' lots waiting'); }
  function sub(x, full, prev) {
    if (!x.start) return EA.t('Tiada tuaian direkod di blok ini', 'No harvest recorded in this block');
    return (full ? EA.t('Pusingan mula ', 'Round started ') : EA.t('mula ', 'started ')) + (x.sure ? '' : EA.t('sebelum ', 'before ')) + dm(x.start) + ' · ' +
      (full && x.wait != null ? x.done + EA.t(' petak siap, ', ' lots done, ') + x.wait + EA.t(' menunggu', ' waiting') : waitTxt(x)) +
      (prev && x.lens.length ? ' · ' + EA.t('pusingan lalu ', 'last rounds ') + x.lens.join(', ') + EA.t(' hari', ' days') : '');
  }
  function lots(x) {
    if (!x.start) return '';
    if (x.wait == null) return '<div class="ps-det">' + EA.t('Petak belum dimuat dari pejabat.', 'The lots are not loaded from the office yet.') + '</div>';
    if (!x.lots.length) return '<div class="ps-det">' + EA.t('Blok ini belum ada senarai petak.', 'This block has no lot list yet.') + '</div>';
    var L = EA.lists.lotRound.HA;
    return '<div class="ps-det"><b>' + blk(x.b) + ' · ' + EA.t('hari ke-', 'round day ') + dayTxt(x) + '</b><p class="ps-lots">' + x.lots.filter(function (l) { return l.n < 0; }).concat(x.lots.filter(function (l) { return l.n >= 0; })).map(function (l) {
      return '<span class="' + (l.n < 0 ? 'w' : l.n < L.ready ? 'd' : l.n <= L.late ? 'g' : 'r') + '">' + esc(l.lot) + ' · ' + (l.n < 0 ? EA.t('belum', 'not yet') : l.n + EA.t(' hr', ' d')) + '</span>'; }).join('') + '</p>' +
      '<small>' + EA.t('belum = belum dituai pusingan ini · nombor = hari sejak dituai', 'not yet = not harvested this round · number = days since harvested') + '</small></div>';
  }
  function cannot(S) {
    return S.ok === 'wait' ? EA.t('Belum dimuat. Perlu isyarat sekali.', 'Not loaded yet. It needs signal once.') :
      S.ok === 'noblock' ? EA.t('Belum dapat dikira: tuaian belum ada blok. Ia keluar sendiri bila blok dan petak dikunci dalam Kerja setiap hari.', 'Not counted yet: the harvest has no block. It shows by itself once Kerja carries the block and lot each day.') :
      S.ok === 'none' ? EA.t('Tiada tuaian direkod sejak ', 'No harvest recorded since ') + dm(S.from) + '.' : '';
  }
  function noBlockNote(S) { return S.ok === 'ok' && S.none ? '<p class="ps-foot">' + S.none + EA.t(' hari tuai dalam 30 hari lepas tiada blok, jadi tidak dikira di sini.', ' harvest day(s) in the last 30 days have no block, so they are not counted here.') + '</p>' : ''; }
  function row(est, x, bar, prev) {
    var k = est + x.b, top = 40;
    return '<button type="button" class="ps-r" data-psb="' + esc(k) + '" aria-expanded="' + !!open[k] + '"><b>' + esc(blk(x.b)) + '</b><span class="m">' +
      (bar ? '<span class="ps-bar" aria-hidden="true"><i class="' + (x.late ? 'r' : '') + '" style="width:' + Math.min(100, x.day / top * 100) + '%"></i><u style="left:' + (LATE() / top * 100) + '%"></u></span>' : '') +
      '<small>' + esc(sub(x, false, prev)) + '</small></span><span class="n' + (x.late ? ' bad' : '') + '">' + dayTxt(x) + (x.start ? '<small>' + (x.late ? EA.t('lewat', 'late') : 'ok') + '</small>' : '') + '</span></button>' + (open[k] ? lots(x) : '');
  }
  function title(small) { return '<h2><span class="bm">Pusingan tuai</span><span class="en">Harvesting round</span><small>' + small + '</small></h2>'; }

  // ---------- the boxes: chit (2), the staff's Hari ini (4), the manager's (5) ----------
  function inner(kind, ests) {
    var sm = EA.t('hari ke- setiap blok · had ' + LATE() + ' hari', 'round day of each block · limit ' + LATE() + ' days');
    if (kind === 'mgr') {
      return title(sm) + ests.map(function (e) {
        var S = state(e), n = lateOnes(S).length, a = avg(S);
        return '<p class="ps-est">' + esc(EA.lists.estateName(e)) + (S.ok === 'ok' ? ' · ' + S.blocks.length + EA.t(' blok', ' blocks') + (n ? ' · <b>' + n + EA.t(' lewat', ' late') + '</b>' : '') : '') + '</p>' +
          (S.ok === 'ok' ? S.blocks.map(function (x) { return row(e, x, true, true); }).join('') + noBlockNote(S) +
            (a ? '<p class="ps-foot">' + EA.t('Pusingan lalu: purata ', 'Last rounds: average ') + a + EA.t(' hari · sasaran ', ' days · target ') + EA.lists.lotRound.HA.ready + '–' + LATE() + '</p>' : '') : '<p class="hint">' + cannot(S) + '</p>');
      }).join('');
    }
    var S1 = state(ests[0]), w = lateOnes(S1)[0];
    if (S1.ok !== 'ok') return title(sm) + '<p class="hint">' + cannot(S1) + '</p>';
    return title(sm) + S1.blocks.map(function (x) { return row(ests[0], x, kind === 'staff', false); }).join('') + noBlockNote(S1) +
      (kind === 'staff' ? '<p class="ps-foot">' + EA.t('Garis = ' + LATE() + ' hari. Merah = lewat.', 'Line = ' + LATE() + ' days. Red = late.') + (w ? ' ' + EA.t('Paling lewat: ', 'Latest: ') + '<b class="bad">' + esc(blk(w.b)) + EA.t(', hari ke-', ', day ') + dayTxt(w) + '</b>.' : '') + '</p>' +
        '<button type="button" class="btn btn-ghost" data-psgo>OPEN THE ROUND SHEET<small>LIHAT PUSINGAN PENUH</small></button>' : '');
  }
  function box(kind, ests) { return '<section class="card ps-box" data-ps="' + kind + '" data-ests="' + esc(ests.join(',')) + '">' + inner(kind, ests) + '</section>'; }
  function wireBox(el) {
    var kind = el.dataset.ps, ests = el.dataset.ests.split(',');
    el.querySelectorAll('[data-psb]').forEach(function (b) { b.onclick = function () { open[b.dataset.psb] = !open[b.dataset.psb]; el.innerHTML = inner(kind, ests); wireBox(el);
      var f = el.querySelector('[data-psb="' + b.dataset.psb + '"]'); if (f) f.focus({ preventScroll: true }); }; });
    var g = el.querySelector('[data-psgo]'); if (g) g.onclick = goSheet;
  }
  function wire(root) { if (root) root.querySelectorAll('[data-ps]').forEach(function (el) { wireBox(el); el.dataset.ests.split(',').forEach(function (e) { load(e, EA.today().slice(0, 7)); }); }); }
  function redraw() {
    if (!location.hash) { if (EA.renderHome) EA.renderHome(); return; }
    document.querySelectorAll('#room [data-ps]').forEach(function (el) { el.innerHTML = inner(el.dataset.ps, el.dataset.ests.split(',')); wireBox(el); });   // the box only: what is being keyed is never touched
    if (sheet && document.body.contains(sheet.el)) sheet.redraw();
  }
  function goSheet(est) { if (typeof est === 'string' && est) EA.local.set('ea.estate', est); EA.fh.recView('pusingan'); if (EA.fh.history && EA.fh.history.reset) EA.fh.history.reset(); location.hash = 'field-harvest/history'; }

  // The chit's box: the staff's own chit screen only.
  function chitBox(est, user) { return on(est) && user && user.role === 'Staff' ? box('chit', [est]) : ''; }
  function roomOpen(e) { var r = (EA.rooms || []).find(function (x) { return x.id === 'field-harvest'; }); return !!r && (EA.roomLive(r, e) || EA.testMode() || !!(EA.practice && EA.practice())); }
  // Hari ini / Utama. The Owner has the manager's card for the estate he is on, so he can try it on his own login first.
  function home(el, u, est) {
    if (!el) return;
    var ests = !u ? [] : u.role === 'Staff' || u.role === 'Owner' ? [est] : u.role === 'Manager' ? (u.estates || []).slice() : [];
    ests = ests.filter(function (e) { return on(e) && roomOpen(e) && EA.lists.blocksFor(e).length; });
    if (ests.indexOf(est) > 0) { ests.splice(ests.indexOf(est), 1); ests.unshift(est); }
    el.hidden = !ests.length;
    if (!ests.length) { el.innerHTML = ''; return; }
    el.innerHTML = box(u.role === 'Staff' ? 'staff' : 'mgr', ests);
    wire(el);
  }
  // Perlu tindakan (6): one line per late block for the manager, in place of the office's lot-by-lot line (RL:). null = the
  // round cannot be counted here (switch off, not loaded, no blocks): the list stays exactly as the office sent it.
  function todo(u, est) {
    if (!u || !on(est)) return null;
    var S = state(est);
    if (S.ok !== 'ok') return null;
    if (u.role !== 'Manager') return [];
    return lateOnes(S).map(function (x) {
      var w = x.wait == null ? '' : ' · ' + x.wait, e = EA.lists.estate(est) || {};
      return { id: 'PT:' + est + ':' + x.b, p: 2, ic: 'TU', bm: 'Pusingan tuai lewat · ' + (e.bm || est) + ' Blok ' + x.b + ' · hari ke-' + dayTxt(x) + (w ? w + ' petak belum' : ''),
        en: 'Harvesting round late · ' + (e.en || est) + ' Block ' + x.b + ' · day ' + dayTxt(x) + (w ? w + (x.wait === 1 ? ' lot' : ' lots') + ' not yet' : ''), sub: EA.t('mula ', 'started ') + dm(x.start) + EA.t(' · sasaran ', ' · target ') + EA.lists.lotRound.HA.ready + '–' + LATE() + EA.t(' hari', ' days'), go: 'pusingan' };
    });
  }

  // ---------- Rekod › Pusingan tuai (1) and the printed sheet (3) ----------
  var sheet = null, sel = '';
  function grid(est, m, closed, paper) {
    var G = gather(est, m), today = EA.today(), n = !paper && m === today.slice(0, 7) ? Number(today.slice(8, 10)) : daysIn(m), i, d;
    if (!G) return '';
    var h = '<thead><tr><th class="bk">' + (paper ? 'BLOCK' : EA.t('Blok', 'Block')) + '</th>';
    for (i = 1; i <= n; i++) h += '<th' + (rest(iso(m, i)) ? ' class="su"' : '') + '>' + i + '</th>';
    h += '</tr></thead><tbody>';
    EA.lists.blocksFor(est).forEach(function (b) {
      var days = G.by[b.block] || {}, rs = rounds(days, G.from);
      h += '<tr><th class="bk">' + (paper ? '(' + esc(b.block) + ') ' + Number(b.ha).toFixed(2) : 'Blk ' + esc(b.block) + ' <small>' + Number(b.ha).toFixed(2) + ' ha</small>') + '</th>';
      for (i = 1; i <= n; i++) {
        d = iso(m, i); var r = d > today ? null : dayOf(rs, d);
        if (!r || !r.sure) { h += '<td class="' + (r && days[d] ? 'y' : '') + '">' + (r && days[d] ? '•' : '') + '</td>'; continue; }   // the round began before the records held: harvested, but no number is guessed
        h += '<td class="' + (days[d] ? 'y' : '') + (r.n > LATE() ? ' late' : '') + (d === today && !paper ? ' today' : '') + '">' + r.n + '</td>';
      }
      h += '</tr>';
    });
    h += '<tr class="tc"><th class="bk">' + (paper ? 'TUTUP HARI' : EA.t('Tutup hari', 'Day closed')) + '</th>';
    for (i = 1; i <= n; i++) h += '<td>' + (closed[iso(m, i)] ? '✓' : '') + '</td>';
    return h + '</tr></tbody>';
  }
  function canPrint(u) { return !!u && /^(Owner|HQ|Clerk|Manager)$/.test(u.role); }
  function html(est, m, closed, user) {
    var S = state(est), g = grid(est, m, closed), G = gather(est, m);
    if (!g) return '<p class="hint" id="ps-wait">' + cannot({ ok: 'wait' }) + '</p>';
    if (!Object.keys(G.by).length) return '<p class="hint" id="ps-none">' + cannot({ ok: Object.keys(G.none).length ? 'noblock' : 'none', from: G.from }) + '</p>';
    return '<p class="hint">' + EA.t('Hari ke- pusingan setiap blok · sasaran 10–15 hari. Dikira dari Kerja, tiada isian baru.', 'Round day of each block · target 10–15 days. Counted from Kerja, nothing new to key.') + '</p>' +
      '<div class="ps-gw"><table class="ps-g">' + g + '</table></div>' +
      '<p class="ps-key"><span><i class="y"></i>' + EA.t('dituai', 'harvested') + '</span><span><i class="su"></i>' + EA.t('Ahad / cuti umum', 'Sunday / holiday') + '</span><span><b class="bad">16</b> ' + EA.t('merah = lebih ' + LATE() + ' hari', 'red = over ' + LATE() + ' days') + '</span></p>' +
      (S.ok === 'ok' ? '<h2 class="sec-h">' + EA.t('Hari ini', 'Today') + '</h2>' + S.blocks.map(function (x) {
        return '<button type="button" class="card ps-c" data-psc="' + esc(x.b) + '" aria-expanded="' + (sel === est + x.b) + '"><span><b>' + esc(blk(x.b)) + ' · ' + x.ha.toFixed(2) + ' ha</b><small>' + esc(sub(x, true, true)) + '</small></span><span class="n' + (x.late ? ' bad' : '') + '">' + dayTxt(x) + (x.start ? '<small>' + (x.late ? EA.t('lewat', 'late') : 'ok') + '</small>' : '') + '</span></button>' + (sel === est + x.b ? lots(x) : '');
      }).join('') + '<p class="hint">' + EA.t('Tekan satu blok untuk lihat petak.', 'Tap a block to see its lots.') + '</p>' + noBlockNote(S) : '') +
      (canPrint(user) ? '<button type="button" class="rk-print" id="ps-print"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg><span>PRINT THE ROUND SHEET<small>Cetak helaian pusingan</small></span></button>' : '');
  }
  function print(est, m, closed) {
    var e = EA.lists.estate(est) || {}, co = { SPLT: 'S.H.A. HUP AIK PLANTATION SDN BHD', PJSB: 'PELITA JUJUR SDN BHD' }[e.company] || e.company || '';
    var mon = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'][Number(m.slice(5, 7)) - 1], t = EA.today();
    EA.ui.printDoc('<section class="pr-pg ps-pr"><p class="dv"><b>DIVISION : ' + esc(co) + '</b><br>' + esc(String(e.en || est).toUpperCase()) + ' ESTATE (' + esc(est) + ')</p>' +
      '<h1>HARVESTING ROUND FOR THE MONTH OF ' + mon + ' ' + m.slice(0, 4) + '</h1><table class="ps-pf">' + grid(est, m, closed, true) + '</table>' +
      '<p class="note">' + EA.t('Kuning = dituai · Merah jambu = Ahad / cuti umum · ✓ = hari ditutup dalam E-Book · Nombor = hari ke- pusingan blok itu', 'Yellow = harvested · Pink = Sunday / public holiday · ✓ = day closed in E-Book · Number = day of that block\'s round') + '</p>' +
      '<div class="pr-sig"><div>Staf bertugas</div><div>Pengurus</div><div>Tarikh</div></div><p class="note">' + EA.t('Dicetak dari E-Book ', 'Printed from E-Book ') + esc(EA.RELEASE || '') + ' · ' + t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4) + '</p></section>', 'Pusingan_' + est + '_' + m);
  }
  var slid = '';
  function wireSheet(el, ctx, m, closed, again) {
    if (!el) return;
    sheet = { el: el, redraw: again };
    el.querySelectorAll('[data-psc]').forEach(function (b) { b.onclick = function () { var k = ctx.estate + b.dataset.psc; sel = sel === k ? '' : k; again(); }; });
    var g = el.querySelector('.ps-gw'), k = ctx.estate + m;
    if (g) { if (slid !== k) { g.scrollLeft = 9999; slid = k; keepX = g.scrollLeft; } else g.scrollLeft = keepX; g.onscroll = function () { keepX = g.scrollLeft; }; }   // opens on the latest days
    var p = el.querySelector('#ps-print'); if (p) p.onclick = function () { print(ctx.estate, m, closed); };
    load(ctx.estate, m); if (m !== EA.today().slice(0, 7)) load(ctx.estate, EA.today().slice(0, 7));
  }
  var keepX = 0;

  // ---------- asking the office: one question at a time, only what is missing or old ----------
  // The month going on: at most every 30 minutes. Months gone by: once a day (the office may load old records).
  function stale(key, m) {
    if (failed[key] && Date.now() - failed[key] < 120000) return false;
    var est = key.split('|')[0], at = Math.max((EA.local.get(AT, {}) || {})[key] || 0, (EA.local.get('ea.papanAt', {}) || {})[KC + est + '.' + m] || 0);   // the dashboard may have asked for the month already
    if (m !== 'lots' && !EA.local.get(KC + est + '.' + m, null)) return true;
    return Date.now() - at > (m === 'lots' || m === EA.today().slice(0, 7) ? 30 * 60000 : 24 * 3600000);
  }
  function load(est, m) {
    if (!EA.sendLink() || !navigator.onLine) return;
    var u = EA.currentUser(), top = EA.local.get('ea.estate', '') || est;
    if (!location.hash && u && EA.papan && EA.papan.on(u, top) && EA.papan.next(u, top)) return;   // the first page asks its own questions first; each answer draws this card again
    months(m).reverse().concat('lots').forEach(function (x) { var k = est + '|' + x; if (stale(k, x) && queue.indexOf(k) < 0) queue.push(k); });
    run();
  }
  async function run() {
    if (busy) return; busy = true;
    var got = false;
    try {
      while (queue.length) {
        var k = queue[0], est = k.split('|')[0], m = k.split('|')[1], u = EA.currentUser();
        if (!u || (u.estates || []).indexOf(est) < 0) { queue.shift(); continue; }
        var pr = !!(EA.practice && EA.practice()), j = await EA.ask(m === 'lots' ? 'rounds' : 'crop', m === 'lots' ? { estate: est } : { estate: est, month: m });
        queue.shift();
        if (pr !== !!(EA.practice && EA.practice())) continue;   // Latihan was entered or left meanwhile: never mix the two books
        if (j && (m === 'lots' ? j.rounds : j.blocks)) {
          if (m === 'lots') EA.local.set('fh.rounds.' + est, { at: Date.now(), rounds: j.rounds, lots: j.lots || {} }); else EA.local.set(KC + est + '.' + m, j);
          var a = EA.local.get(AT, {}) || {}; a[k] = Date.now(); EA.local.set(AT, a); delete failed[k]; got = true;
        } else failed[k] = Date.now();
        if (got && (!queue.length || queue[0].split('|')[0] !== est)) { got = false; redraw(); }
      }
    } finally { busy = false; }
    if (got) redraw();
  }
  EA.fh.pusingan = { state: state, gather: gather, rounds: rounds, home: home, todo: todo, chitBox: chitBox, wire: wire, html: html, wireSheet: wireSheet, goSheet: goSheet, on: on };
})();
