// Foundation: Papan pemuka · Dashboard by position (Brief_Papan_Pemuka v1.0, signed by YC Lee 24 Dec 2026 7:01 pm).
// Part A: the first page for the Owner, HQ and the Pengurus. Part B: the staff in charge, the clerk, and a plain page. Behind Ciri baru "papan"; off = Hari ini exactly as before.
// Only the first page and the look change. Nothing new is keyed or saved: every line is a Perlu tindakan line
// (EA.todoItems) and every button does what the same line did there (EA.todoGo). No kind of line is ever dropped:
// one is "Buat ini dahulu", all the others are under "Selepas itu".
window.EA = window.EA || {};
(function () {
  var P = EA.papan = {}, ROLES = /^(Owner|HQ|Manager|Staff|Clerk|Mandor|Store|Worker)$/, PLAIN = /^(Mandor|Store|Worker)$/;
  function t(bm, en) { return EA.t(bm, en); }
  function esc(s) { return EA.ui.esc(s); }
  P.on = function (u, est) { return !!(u && ROLES.test(u.role) && EA.baru && EA.baru('papan', est)); };

  // The estates whose lines this person sees: the chosen one, and every other of his that keys Field & Harvest
  // (a record estate keys nothing, also when it stands in the Live list: YC Lee's own login, 29 Dec 2026).
  function estates(u, est) {
    var live = ((EA.switches() || {}).live || {})['field-harvest'] || [];
    return [est].concat(u.estates.filter(function (e) { return e !== est && e !== 'SDK' && live.indexOf(e) >= 0 && !EA.isRecord(e); }));
  }
  // 1.155 (YC Lee 29 Dec 2026, "Add dashboard"): an estate that does not key E-Book but is loaded every day as a record from
  // its Drive books (Kawananan). It never has a day chain asked of it by this box. Since Brief_Tan_Ikut_Ladang v1.0 (signed
  // 29 Dec 2026, 2:21 pm) it always counts in the Owner's tonnes, whichever estate is chosen at the top.
  // Which estates these are: EA.isRecord (core/sync.js), never the Live list.
  function isRecord(e) { return EA.isRecord(e); }
  function records(u) {
    if (!u || u.role !== 'Owner') return [];
    return EA.RECORD_ESTATES.filter(function (e) { return u.estates.indexOf(e) >= 0 && isRecord(e); });
  }
  // Every line of every estate, the most urgent first (EA.todoItems' own order: p). The phone's own lines about the
  // person (records not sent, holidays not loaded) are the same at each estate, so they are shown once.
  P.items = function (u, est) {
    var out = [], once = {};
    estates(u, est).forEach(function (e) {
      var r = EA.todoItems(u, e);
      (r ? r.items : []).forEach(function (x) {
        var own = x.id === 'Q' || /^HOL:/.test(x.id);
        if (own) { if (once[x.id]) return; once[x.id] = 1; }
        out.push({ est: own ? '' : e, x: x, n: out.length });
      });
    });
    return out.sort(function (a, b) { return a.x.p - b.x.p || a.n - b.n; });
  };
  // Some estate's list has never reached this phone: the page must not say "nothing waits for you".
  P.unread = function (u, est) { return PLAIN.test(u.role) ? [] : estates(u, est).filter(function (e) { var r = EA.todoItems(u, e); return !r || !r.at; }); };
  P.count = function (u, est) { return P.who(u, est) ? sort_(u, est).mine.length : P.items(u, est).length; };
  // Late key-ins: urgent lines that open a screen this position keys (the same list as + Kunci).
  P.keyCount = function (u, est, screens) {
    if (P.who(u, est)) return 0;   // the late key-ins are the clerk's: they stand under her name
    var ks = screens.map(function (s) { return '#field-harvest' + (s[0] ? '/' + s[0] : ''); });
    return P.items(u, est).filter(function (it) { return it.x.p <= 1 && ks.indexOf(it.x.go) >= 0; }).length;
  };
  // Ask the office for each estate's lines, one at a time (EA.todoPeek lets one question out; its answer redraws the page).
  P.peek = function (u, est) { if (!PLAIN.test(u.role)) estates(u, est).forEach(function (e) { EA.todoPeek(u, e); }); };

  // ---------- Muka depan Pemilik (Brief_Muka_Depan_Pemilik v1.0, signed by YC Lee 28 Dec 2026 10:40 pm; Ciri baru "muka") ----------
  // The Owner's page only: the number counts what he alone decides; every other line stands under the person who must do it.
  // Nothing is dropped: a kind of line this page does not know is shown as his. Names come from the office, never from here.
  P.who = function (u, est) { return !!(u && u.role === 'Owner' && P.on(u, est) && EA.baru('muka', est)); };
  var STAFF = /^(TH|RP|FO|CH|FA|LF|SF|SP|WD|MO)$/, OFFICE = /^(HQ|PH|PE|TL|HL)$/, SAME = { TO: 'TH', RO: 'RP', FW: 'FO' };
  // Lines of the same kind are joined in one: [one kind] = the words for n of them.
  var JOIN = { TH: function (n) { return t('Tutup ' + n + ' hari', 'Close ' + n + ' days'); }, SF: function (n) { return t('Betulkan ' + n + ' chit', 'Fix ' + n + ' chits'); },
    DN: function (n) { return t('Kunci ' + n + ' tiket', 'Key ' + n + ' tickets'); }, ST: function (n) { return t(n + ' perubahan pekerja tunggu lulus', n + ' worker changes to approve'); } };
  function people(u, est) {
    var d = EA.lateData ? EA.lateData(u) : null, o = {};
    (d ? d.estates : []).forEach(function (e) { o[e.estate] = e; });
    return o;
  }
  function plain(x) { var a = {}; Object.keys(x).forEach(function (k) { a[k] = x[k]; }); function f(v, re) { v = String(v || '').replace(re, ''); return v.charAt(0).toUpperCase() + v.slice(1); }
    a.bm = f(x.bm, /^Tersangkut: /); a.en = f(x.en || x.bm, /^Stuck: /);
    if (/^ST:/.test(x.id)) a.en = a.bm.replace(/ menunggu Pengurus$/, '') + ': waiting for approval';   // the office's English has no name
    return a; }
  function dates(id) { var m = /(\d{4})-(\d\d)-(\d\d)$/.exec(id); return m ? Number(m[3]) + '/' + Number(m[2]) : ''; }
  function workDays(n) { var c = 0, d = EA.today(); for (var i = 0; i < n; i++) { if (!rest_(d)) c++; d = addDays(d, -1); } return c; }   // working days since then, today counted
  function sort_(u, est) {
    var L = people(u, est), mine = [], office = [], by = {}, order = [], seen = {}, stuck = {};
    function card(name, e) { var c = by[name]; if (!c) { c = by[name] = { name: name, es: [], rows: [] }; order.push(c); } if (e && c.es.indexOf(e) < 0) c.es.push(e); return c; }
    estates(u, est).forEach(function (e) { var l = L[e]; if (!l) return; [l.staff, l.clerk, l.manager].forEach(function (n) { if (n && !/^(Staf bertugas|Kerani|Pengurus)$/.test(n)) card(n, e); }); });
    P.items(u, est).forEach(function (it) {
      var e = it.est, l = L[e] || {}, parts = String(it.x.id).split(':'), k = parts[0], x = plain(it.x), key;
      var staff = l.staff || t('Staf bertugas', 'Staff in charge'), clerk = l.clerk || t('Kerani', 'Clerk'), named = !!l.manager && l.manager !== 'Pengurus';
      if (k === 'OW') { k = parts[1]; key = it.x.id.slice(3); } else key = (SAME[k] || k) + ':' + parts.slice(1).join(':');
      k = SAME[k] || k;
      if (k === 'PH' || k === 'PE') { if (seen[k]) return; seen[k] = 1; }                      // the phones are the same at each estate: once
      else { if (seen[e + '|' + key]) return; seen[e + '|' + key] = 1; }                      // told twice (the day and its follow-up): once
      if (k === 'TH' && it.x.id.indexOf('OW:') !== 0 && parts.length > 2) k = 'HL';   // a lot not harvested out, not a day to close
      var row = { est: e, k: k, x: x, n: 1 };
      if (k === 'LR') {   // a job paid by the day needs no piece rate
        var need = String(parts[2] || '').split(',').filter(function (c) { var j = EA.lists.task(c); return !j || j.pay !== 'day'; });
        if (!need.length) { x.bm = 'Kerja gaji hari · tidak perlu kadar'; x.en = 'Jobs paid by the day · no rate needed'; office.push(row); return; }
        x.bm = need.length + ' kerja perlu kadar'; x.en = need.length + (need.length > 1 ? ' jobs need' : ' job needs') + ' a pay rate';
        x.sub = need.map(function (c) { var j = EA.lists.task(c); return j ? t(j.bm, j.en) : c; }).join(', ');
        mine.push(row); return;
      }
      if (OFFICE.test(k)) { office.push(row); return; }
      if (k === 'DN') card(clerk, e).rows.push(row);
      else if (STAFF.test(k)) card(staff, e).rows.push(row);
      else if (k === 'MT' && parts[1] === 'C' && named) card(l.manager, e).rows.push(row);   // the meeting's minutes: the manager confirms them
      else if (k === 'ST' && l.estate && !named) mine.push(row);   // an estate with no manager: only the Owner can approve it
      else if (k === 'SJ' || k === 'SD' || k === 'ST') {
        var mgr = named ? l.manager : l.estate ? staff : t('Pengurus', 'Manager');
        card(mgr, e).rows.push(row);
        // his answer to question 1: a line the manager left for 3 working days comes up to the Owner, one line for each manager
        var m = k === 'ST' && /\((\d+) hari\)/.exec(it.x.sub || '');
        if (m && workDays(Number(m[1])) >= 3) (stuck[mgr] = stuck[mgr] || []).push(row);
      }
      else mine.push(row);
    });
    Object.keys(stuck).forEach(function (w) {
      var r = stuck[w], n = r.length;
      mine.push({ est: r[0].est, k: 'UP', x: { id: 'UP:' + w, p: 1, go: r[0].x.go, bm: short(w) + ' belum jawab selepas 3 hari kerja: ' + n + ' perkara', en: short(w) + ' has not acted for 3 working days: ' + n + (n > 1 ? ' things' : ' thing'),
        sub: r.map(function (q) { return q.x.bm.replace(/ menunggu Pengurus$/, ''); }).join(', ') } });
    });
    order.forEach(function (c) { c.n = c.rows.length; c.rows = join(c.rows); });
    order.sort(function (a, b) { return b.n - a.n; });
    return { mine: join(mine), people: order, office: office };
  }
  function join(rows) {
    var out = [], at = {};
    rows.forEach(function (r) {
      var id = r.est + '|' + r.k;
      if (!JOIN[r.k]) { out.push(r); return; }
      if (at[id]) { at[id].all.push(r); return; }
      at[id] = { est: r.est, k: r.k, all: [r] }; out.push(at[id]);
    });
    return out.map(function (g) {
      if (!g.all) return g;
      if (g.all.length === 1) return g.all[0];
      var f = g.all[0].x, sub = g.all.map(function (r) {
        if (r.k === 'TH') return dates(r.x.id) || txt_(r.x);
        if (r.k === 'DN') { var m = /DN (\S+)/.exec(r.x.bm); return m ? 'DN ' + m[1] : txt_(r.x); }
        if (r.k === 'ST') return r.x.bm.replace(/ menunggu Pengurus$/, '');
        return r.x.sub || txt_(r.x);
      });
      if (g.k === 'TH') sub.sort(function (a, b) { return Number(a.split('/')[1]) * 100 + Number(a.split('/')[0]) - Number(b.split('/')[1]) * 100 - Number(b.split('/')[0]); });
      return { est: g.est, k: g.k, n: g.all.length, x: { id: f.id, p: f.p, go: f.go, ref: f.ref, bm: JOIN[g.k](g.all.length), en: JOIN[g.k](g.all.length), sub: sub.join(g.k === 'SF' ? ' | ' : ', ') } };
    });
  }
  function txt_(x) { return t(x.bm, x.en || x.bm); }
  var openWho = {};
  // "Contoh Satu Bin Dua" is "Contoh Satu" on the page: the name people call him by, as far as the office's list has it
  function short(n) { return String(n).split(', ').map(function (x) { return x.replace(/\s+(bin|binti|bt|b|a\/l|a\/p|al|ap)\.?\s.*$/i, ''); }).join(', '); }
  function whoHtml(S, unread, list) {   // list: every row that can be tapped, in the order drawn
    function rowsHtml(rows, one) { return rows.map(function (r) { list.push(r); return line({ est: one ? '' : r.est, x: r.x }, list.length - 1); }).join(''); }
    function cardHtml(id, name, es, n, cls, body) {
      return '<details class="pp-card pp-who" data-w="' + esc(id) + '"' + (openWho[id] ? ' open' : '') + '><summary><span><b>' + esc(name) + '</b><small>' + es + '</small></span><b class="pp-wn ' + cls + '">' + n + '</b><span class="pp-ar" aria-hidden="true">›</span></summary>' + body + '</details>';
    }
    var h = S.mine.length ? '<div class="pp-card pp-list" id="pp-mine">' + rowsHtml(S.mine) + '</div>' : !unread.length ? '<div class="pp-ok" id="pp-mine">✓ ' + t('Tiada yang perlu keputusan anda', 'Nothing needs your decision') + '</div>' : '';
    if (S.people.length) h += '<h2 class="pp-h2">' + t('Kerja lewat, ikut orang', 'Late work, by person') + '</h2><div id="pp-people">' + S.people.map(function (c) {
      return cardHtml(c.name, short(c.name), names(c.es), c.n, c.n ? 'r' : 'g', c.n ? rowsHtml(c.rows, c.es.length < 2) : '<p class="hint">' + t('Tiada yang lewat', 'Nothing late') + '</p>');
    }).join('') + '</div>';
    if (S.office.length) h += '<h2 class="pp-h2">' + t('Tidak perlu diikut', 'No need to follow') + '</h2>' + cardHtml('#office', t('Pejabat dan app', 'Office and app'), t('Untuk makluman', 'For information'), S.office.length, 'q', rowsHtml(S.office));
    return h;
  }

  function go(u, est, it) {
    var e = it.est || est;
    if (e !== est && /^(#|fix$)/.test(it.x.go)) EA.local.set('ea.estate', e);   // the screen opens on the line's own estate
    EA.todoGo(u, e, it.x);
  }
  function label(x) {
    var L = { jobok: ['APPROVE OR REJECT', 'LULUS ATAU TOLAK'], direct: ['GIVE DIRECTION', 'BERI ARAHAN'], mgr: ['ANSWER', 'JAWAB'], help: ['ARRANGE', 'URUSKAN'], send: ['SEND', 'HANTAR'], fix: ['CORRECT', 'BETULKAN'] }[x.go] || ['OPEN', 'BUKA'];
    return L[0] + '<small>' + L[1] + '</small>';
  }
  function txt(x) { return esc(t(x.bm, x.en || x.bm)); }
  function sub(it) { return [it.est ? EA.lists.estateName(it.est) : '', it.x.sub || ''].filter(Boolean).map(esc).join(' · ') + (EA.todoState ? EA.todoState(it.x) : ''); }

  var cameFrom = '', tab = 'today', calDay = '', calMonth = '';
  P.render = function (box, u, est) {
    if (!box) return;
    var on = P.on(u, est);
    box.hidden = !on;
    var tk = on && EA.tan && tanKey(u, est);
    document.body.classList.toggle('tan-on', !!tk);   // the estate page stands alone: the other cards of the first page are hidden
    if (!on) { box.innerHTML = ''; return; }
    if (tk) { cameFrom = tk.e; EA.tan.render(box, tk.e, tk.co); return; }
    if (cameFrom) { cameFrom = ''; setTimeout(function () { var x = document.getElementById('pp-mt'); if (x && !location.hash) x.scrollIntoView({ block: 'start' }); }, 0); }
    var field = u.role === 'Staff' || u.role === 'Clerk', list = P.items(u, est), unread = P.unread(u, est), next = u.role === 'Staff' ? nextStep(u, est) : null;
    // The staff: what is late comes first, then the day's next step. The others: the most urgent line that has a button.
    var first = list.filter(function (it) { return !!it.x.go && (!next || it.x.p <= 1); })[0] || null, rest = list.filter(function (it) { return it !== first; });
    var h = '<h1 class="pp-h1">' + (list.length ? list.length + t(' perkara tunggu anda', list.length > 1 ? ' things wait for you' : ' thing waits for you') : unread.length || field ? t('Hari ini', 'Today') : t('Semua siap hari ini', 'All done today')) + '</h1>' +
      '<p class="pp-sub">' + esc(P.dateText()) + '</p>' +
      '<div class="pp-seg" role="group">' + [['today', 'Hari ini', 'Today'], ['cal', 'Kalendar', 'Calendar']].map(function (x) { return '<button type="button" data-pt="' + x[0] + '" aria-pressed="' + (tab === x[0]) + '">' + t(x[1], x[2]) + '</button>'; }).join('') + '</div>';
    var S = P.who(u, est) ? sort_(u, est) : null;
    if (S) h = h.replace(/<h1[\s\S]*?<\/h1>/, '<h1 class="pp-h1">' + (S.mine.length || !unread.length ? S.mine.length + t(' perlu keputusan anda', S.mine.length === 1 ? ' needs your decision' : ' need your decision') : t('Hari ini', 'Today')) + '</h1>');
    // The Owner's calendar carries no waiting work: every line stands in Hari ini already (YC Lee 29 Dec 2026 6:55 am, "Yes , drop first").
    // Planned work of each estate comes here later, with its own brief. The other positions' calendar is as before.
    if (tab === 'cal') { box.innerHTML = h + (S ? '<p class="hint" id="pp-calnote">' + t('Kerja yang menunggu ada di Hari ini. Kalendar tunjuk cuti umum.', 'Work that is waiting is in Today. The calendar shows public holidays.') + '</p>' : '') + calHtml(S ? [] : list); wire(box, u, est, null, rows); return; }
    if (S) {
      var all = [], W = whoHtml(S, unread, all), U = unread.length ? '<p class="hint pp-un">' + t('Belum dapat senarai: ', 'List not received yet: ') + names(unread) + '. ' + t('Perlu isyarat.', 'Needs signal.') + '</p>' : '';
      box.innerHTML = h + '<div class="pp-cols"><div>' + U + W + '</div><div>' + tonnesHtml(u, est) + estatesHtml(u, est) + followHtml(u, true) + '</div></div>';
      wire(box, u, est, null, all);
      box.querySelectorAll('.pp-who').forEach(function (d) { d.addEventListener('toggle', function () { openWho[d.dataset.w] = d.open; }); });
      return;
    }
    var L = '', R = '';
    if (first) L += '<section class="pp-card pp-hero p' + first.x.p + '" aria-labelledby="pp-first"><h2 class="pp-eye" id="pp-first">' + t('Buat ini dahulu', 'Do this first') + '</h2>' +
      '<b class="pp-t">' + txt(first.x) + '</b><small>' + sub(first) + '</small><button type="button" class="btn btn-main" id="pp-go">' + label(first.x) + '</button></section>';
    else if (next) L += '<section class="pp-card pp-hero p4" aria-labelledby="pp-first"><h2 class="pp-eye" id="pp-first">' + t('Langkah seterusnya', 'Next step') + '</h2>' +
      '<b class="pp-t">' + esc(t(next.bm, next.en)) + '</b><small>' + esc(next.sub) + '</small><button type="button" class="btn btn-main" data-key="' + est + '|' + next.k + '">OPEN<small>BUKA</small></button></section>';
    else if (!list.length && !unread.length) L += '<div class="pp-ok">✓ ' + t('Tiada yang tunggu anda', 'Nothing waits for you') + '</div>';
    // The app's two questions on a late line (what happened, by when): the same button as before, for each estate.
    if (field) estates(u, est).forEach(function (e) { var n = EA.todoAskCount(u, e); if (n) L += '<button type="button" class="btn btn-ghost pp-ans" data-ask="' + e + '">ANSWER · ' + n + ' · ' + esc(EA.lists.estateName(e)) + '<small>JAWAB · ' + n + ' · ' + esc(EA.lists.estateName(e)) + '</small></button>'; });
    if (unread.length) L += '<p class="hint pp-un">' + t('Belum dapat senarai: ', 'List not received yet: ') + names(unread) + '. ' + t('Perlu isyarat.', 'Needs signal.') + '</p>';
    var more = rest.length ? '<h2 class="pp-h2">' + (first || next ? t('Selepas itu', 'After that') : t('Untuk makluman', 'For your information')) + '</h2><div class="pp-card pp-list">' + rest.map(line).join('') + '</div>' : '';
    if (field && EA.fhOpen(est)) L += '<h2 class="pp-h2">' + t('Kunci masuk hari ini', 'Key in today') + '</h2>' + P.keysHtml(u, est) + more + weekHtml(u, est);   // what else is late stays above the numbers
    else if (field) L += more;
    if (u.role === 'Staff') L += dayTonnesHtml(u, est) + (managerView(est) ? tonnesHtml(u, est) : '');
    else if (u.role === 'HQ' || u.role === 'Clerk') L += daysHtml(u, est);
    else if (!PLAIN.test(u.role)) L += tonnesHtml(u, est);
    if (!PLAIN.test(u.role)) R += estatesHtml(u, est) + comingHtml(u, est) + followHtml(u);
    if (!field) L += more;
    box.innerHTML = h + '<div class="pp-cols"><div>' + L + '</div><div>' + R + '</div></div>';
    wire(box, u, est, first, rest);
    wireKeys(box, u, est);
    box.querySelectorAll('[data-ask]').forEach(function (b) { b.onclick = function () { EA.askLate(u, b.dataset.ask); }; });
  };
  function names(a) { return a.map(function (e) { return esc(EA.lists.estateName(e)); }).join(', '); }
  function line(it, i) {
    var tap = !!it.x.go;
    return '<' + (tap ? 'button type="button"' : 'div') + ' class="pp-it" data-i="' + i + '"><i class="pp-dot p' + it.x.p + '" aria-hidden="true"></i><span><b>' + txt(it.x) + '</b><small>' + sub(it) + '</small></span>' + (tap ? '<span class="pp-ar" aria-hidden="true">›</span>' : '') + '</' + (tap ? 'button' : 'div') + '>';
  }
  function wire(box, u, est, first, list) {
    var redraw = function () { P.render(box, u, est); };
    if (first) box.querySelector('#pp-go').onclick = function () { go(u, est, first); };
    box.querySelectorAll('button.pp-it').forEach(function (b) { b.onclick = function () { go(u, est, list[Number(b.dataset.i)]); }; });
    box.querySelectorAll('[data-pt]').forEach(function (b) { b.onclick = function () { tab = b.dataset.pt; calDay = ''; calMonth = ''; redraw(); }; });
    box.querySelectorAll('[data-cd]').forEach(function (b) { b.onclick = function () { calDay = b.dataset.cd; redraw(); }; });
    box.querySelectorAll('[data-cm]').forEach(function (b) { b.onclick = function () { calMonth = b.dataset.cm; calDay = calMonth === EA.today().slice(0, 7) ? '' : calMonth + '-01'; redraw(); }; });
    box.querySelectorAll('[data-es]').forEach(function (b) { b.onclick = function () {   // the estate's day by day record, as Rekod › Harian opens it
      EA.local.set('ea.estate', b.dataset.es);
      if (EA.fh.recView) EA.fh.recView(''); if (EA.fh.history && EA.fh.history.reset) EA.fh.history.reset();
      location.hash = 'field-harvest/history'; }; });
    box.querySelectorAll('[data-ton]').forEach(function (b) { b.onclick = function () { location.hash = 'tan/' + b.dataset.ton; }; });
    var o = box.querySelector('#pp-late'), w = box.querySelector('#pp-board');
    if (o) o.onclick = function () { EA.lateOpen(u); };
    if (w) w.onclick = function () { EA.lateShare(u); };
  }

  // ---------- the numbers: read from the office's own answers, kept under the same names the records use (Rules 3 and 5) ----------
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function addDays(s, n) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); }
  function rest_(s) { return new Date(s + 'T00:00:00').getDay() === 0 || (EA.lists.holidays || []).indexOf(s) >= 0; }
  function lastWork(s) { var d = addDays(s, -1), i = 0; while (rest_(d) && i++ < 9) d = addDays(d, -1); return d; }
  function dm(s) { return EA.ui.dayBm ? t(EA.ui.dayBm[new Date(s + 'T00:00:00').getDay()], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(s + 'T00:00:00').getDay()]) + ' ' + Number(s.slice(8)) + '/' + Number(s.slice(5, 7)) : s; }
  function n0(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
  function f1(n) { return (Math.round(n * 10) / 10).toLocaleString('en-US', { minimumFractionDigits: 1 }); }
  function hist(e, d) { var c = EA.local.get('fh.hist.' + e + '.' + d.slice(0, 7), null); return c && c.days ? (c.days.filter(function (x) { return x.date === d; })[0] || {}) : null; }   // null = never loaded; {} = loaded, nothing that day
  function crop(e) { return EA.local.get('fh.crop.' + e + '.' + EA.today().slice(0, 7), null); }

  // A record estate's answer, for its newest lorry, newest harvester day and held lines only (never for the tonnes): what this
  // month does not have yet is last month's, so that nothing goes away, or turns red, only because a new month has begun.
  function oldMonth() { return addDays(EA.today().slice(0, 7) + '-01', -1).slice(0, 7); }
  function hasDay(c) { var d = EA.today(); return !!(c.rec && (c.rec.days || []).some(function (x) { return x.date < d; })); }
  function needOld(e) { var c = crop(e); return !!c && (!(c.tickets || []).length || !hasDay(c)); }
  function recCrop(e) {
    var c = crop(e); if (!c || !needOld(e)) return c;
    var o = EA.local.get('fh.crop.' + e + '.' + oldMonth(), null), r = {}; Object.keys(c).forEach(function (k) { r[k] = c[k]; });
    if (!(c.tickets || []).length) { if (o) r.tickets = o.tickets; else r.wait = true; }
    if (o && o.rec && !hasDay(c)) r.rec = { days: o.rec.days, held: c.rec && c.rec.held && c.rec.held.lines ? c.rec.held : o.rec.held };
    return r;
  }

  // One question at a time, each at most every 30 minutes; a refusal waits a minute. Never sends anything.
  var busy = false, failAt = 0;
  P.load = function (u, est) {
    if (PLAIN.test(u.role) || busy || !EA.sendLink() || !navigator.onLine || Date.now() - failAt < 60000) return;
    var now = EA.today(), m = now.slice(0, 7), pm = lastWork(now).slice(0, 7), at = EA.local.get('ea.papanAt', {}) || {}, jobs = [];
    estates(u, est).forEach(function (e) {
      jobs.push(['crop', e, m, 'fh.crop.' + e + '.' + m], ['history', e, m, 'fh.hist.' + e + '.' + m]);
      if (pm !== m) jobs.push(['history', e, pm, 'fh.hist.' + e + '.' + pm], ['crop', e, pm, 'fh.crop.' + e + '.' + pm]);
      jobs.push(['backlog', e, '', 'fh.backlog.' + e]);
    });
    // A record estate at the start of a month: its newest lorry, harvester day or held lines may still be last month's.
    records(u).concat(isRecord(est) ? [est] : []).forEach(function (e) { if (needOld(e)) jobs.push(['crop', e, oldMonth(), 'fh.crop.' + e + '.' + oldMonth()]); });
    records(u).forEach(function (e) { if (e !== est) jobs.push(['crop', e, m, 'fh.crop.' + e + '.' + m]); });   // 1.155: tonnes only
    var j = jobs.filter(function (x) { return !at[x[3]] || Date.now() - at[x[3]] > 30 * 60000 || !EA.local.get(x[3], null); })[0];
    if (!j) return;
    busy = true;
    EA.ask(j[0], j[2] ? { estate: j[1], month: j[2] } : { estate: j[1] }).then(function (r) {
      busy = false;
      var ok = r && (j[0] === 'crop' ? r.harvesters : j[0] === 'history' ? r.days : Array.isArray(r.field));
      if (!ok) { failAt = Date.now(); return; }
      EA.local.set(j[3], j[0] === 'history' ? { at: r.at, days: r.days } : r);
      at = EA.local.get('ea.papanAt', {}) || {}; Object.keys(at).forEach(function (k) { if (Date.now() - at[k] > 3 * 864e5) delete at[k]; });
      at[j[3]] = Date.now(); EA.local.set('ea.papanAt', at);
      if ((!location.hash || /^#tan\//.test(location.hash)) && EA.renderHome) EA.renderHome(); else P.load(u, est);
    }, function () { busy = false; failAt = Date.now(); });
  };

  // The five steps of one day (shared: Rantaian hari Part A uses this too). d = that day as the office's 'history' gives it.
  // ok = done · no = missing · wait = not due yet, or waiting for the step before · none = nothing to do that day.
  EA.dayChain = function (d, date, o) {
    o = o || {}; d = d || {};
    var chit = (d.chits || []).length > 0, work = (d.work || []).length > 0 || Number(d.harvest) > 0, lor = d.lorries || [], open = lor.filter(function (l) { return !l.ticket; }).length;
    var now = new Date(), next = addDays(date, 1), today = iso(now), hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    function due(day, h) { return today > day || (today === day && hm >= h); }
    var wd = o.nextMorning ? due(next, '09:00') : due(next, '00:00'), S = {};
    S.chit = chit ? 'ok' : due(date, '06:30') ? 'no' : 'wait';
    S.work = work ? 'ok' : chit && wd ? 'no' : 'wait';
    S.dn = lor.length ? 'ok' : !work ? 'wait' : Number(d.harvest) > 0 ? 'wait' : 'none';        // fruit may leave the next day: never a cross by itself
    S.ticket = lor.length ? (open ? (due(next, '10:00') ? 'no' : 'wait') : 'ok') : (d.tickets || []).length ? 'ok' : S.dn;
    S.close = d.close === 'closed' ? 'ok' : !work ? 'wait' : due(next, '00:00') ? 'no' : 'wait';
    return [['chit', 'Chit', 'Chit'], ['work', 'Kerja', 'Work'], ['dn', 'DN', 'DN'], ['ticket', 'Tiket', 'Ticket'], ['close', 'Tutup', 'Close']].map(function (x) { return { k: x[0], bm: x[1], en: x[2], st: S[x[0]] }; });
  };
  var MARK = { ok: '✓', no: '✗', wait: '○', none: '–' }, SAY = { ok: ['siap', 'done'], no: ['belum', 'missing'], wait: ['menunggu', 'waiting'], none: ['tiada', 'none'] };
  function chainHtml(c) { return '<span class="pp-ch">' + c.map(function (s) { return '<span class="' + s.st + '"><i aria-hidden="true">' + MARK[s.st] + '</i>' + t(s.bm, s.en) + '<span class="pp-sr"> ' + t(SAY[s.st][0], SAY[s.st][1]) + '</span></span>'; }).join('') + '</span>'; }
  function nextMorning(e) { return !!(EA.keraniKerja && EA.keraniKerja(e)); }

  // Tonnes this month against budget. An estate with several areas (the Paitan group) has a budget for each area and none
  // for the group, so each area is its own line; a line with no budget is named and left out of the percentage.
  function tonneRows(e) {
    var c = crop(e); if (!c) return null;
    function mt(x) { var m = (x.months || []).filter(function (y) { return y.month === c.month; })[0]; return m ? Number(m.mt) || 0 : 0; }
    var A = c.areas ? Object.keys(c.areas) : [], nm = EA.lists.areasOf ? EA.lists.areasOf(e) : [];
    if (A.length < 2) return [{ e: e, name: EA.lists.estateName(e), mt: mt(c), b: (c.budget && c.budget.mt) || 0 }];
    return A.map(function (co) { var a = nm.filter(function (x) { return x.company === co; })[0], q = c.areas[co]; return { e: e, co: co, name: a ? a.name : co, mt: mt(q), b: (q.budget && q.budget.mt) || 0 }; });
  }
  // The box's lines: each estate (or area) this person sees, then the record estates. The same lines whichever estate is chosen.
  function tonEstates(u, est) { var rec = records(u); return estates(u, est).filter(function (e) { return rec.indexOf(e) < 0; }).sort(function (a, b) { return u.estates.indexOf(a) - u.estates.indexOf(b); }).concat(rec); }
  function colour(pct) { return pct >= 100 ? 'g' : pct >= 85 ? 'a' : 'r'; }
  function tonnesHtml(u, est) {
    var es = tonEstates(u, est), rec = records(u), miss = es.filter(function (e) { return !crop(e); }), R = [].concat.apply([], es.map(function (e) { return tonneRows(e) || []; }));
    var h = '<h2 class="pp-h2">' + t('Tan bulan ini', 'Tonnes this month') + '</h2><section class="pp-card pp-num" id="pp-mt">';
    if (!R.length) return h + '<p class="hint">' + t('Belum dimuat. Perlu isyarat.', 'Not loaded yet. Needs signal.') + '</p></section>';
    var share = EA.fh.workShare(EA.today().slice(0, 7)), all = 0, mt = 0, b = 0;
    R.forEach(function (r) { all += r.mt; if (r.b) { mt += r.mt; b += r.b; } });
    var due = b * share.frac, pct = due ? Math.round(mt / due * 100) : 0, cl = colour(pct), no = R.filter(function (r) { return !r.b; });
    h += '<b class="pp-big">' + f1(all) + ' <small>' + t('tan', 'tonnes') + '</small></b>';
    if (due) h += '<p class="pp-pct ' + cl + '">' + pct + '% ' + t('daripada yang patut hingga hari ini', 'of what is due by today') + '</p><p class="hint">' + t('Patut ', 'Due ') + f1(due) + ' · ' + t('bajet bulan ', 'month budget ') + f1(b) + '</p><div class="pp-bar"><i class="' + cl + '" style="width:' + Math.min(100, mt / b * 100) + '%"></i><em style="left:' + Math.min(100, share.frac * 100) + '%"></em></div>';
    h += R.map(function (r) {
      var d = r.b * share.frac, isR = rec.indexOf(r.e) >= 0;
      return '<button type="button" class="pp-kv pp-tr' + (isR ? ' pp-rec' : '') + '" data-ton="' + esc(r.e + (r.co ? '/' + r.co : '')) + '"' + (isR ? ' data-rec="' + r.e + '"' : '') + '><span>' + esc(r.name) + (isR ? ' <small class="pp-rc">' + t('rekod dari Drive', 'record from Drive') + '</small>' : '') + '</span>' +
        (d ? '<i class="pp-td ' + colour(Math.round(r.mt / d * 100)) + '" aria-hidden="true"></i>' : '') + '<b>' + f1(r.mt) + (r.b ? ' / ' + f1(r.b) : '') + '</b><span class="pp-ar" aria-hidden="true">›</span></button>' + (isR ? recExtra(r.e) : '');
    }).join('');
    if (no.length) h += '<p class="hint">' + t('Bajet belum dimuat: ', 'Budget not loaded: ') + no.map(function (r) { return esc(r.name); }).join(', ') + (due ? t(' (tidak dikira dalam %)', ' (not counted in the %)') : '') + '</p>';
    if (miss.length) h += '<p class="hint">' + t('Belum dimuat: ', 'Not loaded yet: ') + names(miss) + '</p>';
    return h + '</section>';
  }
  // 1.155: under a record estate's line, whether the record is up to date.
  // Up to date (YC Lee, 29 Dec 2026, 7:31 am: "I need the alert to show is the record uptode each day"): the daily load
  // runs at about 10:30 am and brings the lorries up to yesterday. So after 11:00 am the newest lorry should be of the
  // last working day; before that, of the working day before it. One working day behind is amber (a day with no lorry
  // happens); two or more is red.
  function fresh(last) {
    var today = EA.today(), now = new Date(), late = now.getHours() >= 11, want = lastWork(today), n = 0, d;
    if (!late) want = lastWork(want);
    if (last === '?') return { cl: 'w', n: 0, want: want };   // last month's lorries are not on this phone yet: not known, so not red
    if (!last) return { cl: 'r', n: 99, want: want };
    for (d = want; d > last && n < 60; d = lastWork(d)) n++;
    return { cl: n === 0 ? 'g' : n === 1 ? 'a' : 'r', n: n, want: want };
  }
  function lastLorry(c) { return c && c.wait ? '?' : ((c && c.tickets) || []).reduce(function (a, x) { return x.date > a ? x.date : a; }, ''); }
  function freshHtml(last, f, tag) {
    tag = tag || 'span';
    if (f.cl === 'w') return '<' + tag + ' class="pp-fr" data-fresh="w">' + t('Lori bulan lepas belum dimuat', 'Last month\'s lorries not loaded yet') + '</' + tag + '>';
    return '<' + tag + ' class="pp-fr ' + f.cl + '" data-fresh="' + f.cl + '"><i aria-hidden="true">' + (f.cl === 'g' ? '✓' : '!') + '</i> ' +
        (f.cl === 'g' ? t('Rekod terkini', 'Record up to date') : !last ? t('Tiada lori bulan ini dalam rekod', 'No lorry this month in the record') :
          f.n === 1 ? t('Tiada lori baharu untuk ', 'No new lorry for ') + dm(f.want) : t('Rekod lewat ', 'Record is ') + f.n + t(' hari kerja', ' working days late')) +
        (last ? ' · ' + t('lori terakhir ', 'last lorry ') + dm(last) : '') + '</' + tag + '>';
  }
  // 1.157 (Brief_Kawananan_Hari_Penuai v1.0, signed 29 Dec 2026): how many of the book's harvesters harvested on its newest
  // day, and the lines still waiting for a fix. Counts only, no names. Red under 75% (30 of 40) on a working day.
  var REC_NEED = 0.75;
  var HELD = { NAMA: ['nama tiada dalam senarai pekerja', 'name is not on the worker list'], KOD2: ['kod dikongsi dua orang', 'code shared by two people'], KOD: ['kod pekerja tidak betul', 'worker code is not right'],
    BLOK: ['tiada blok atau dua blok', 'no block, or two blocks'], NOMBOR: ['tandan bukan nombor bulat', 'bunches not a whole number'] };
  function recDayHtml(rec) {
    if (!rec) return '';
    var today = EA.today(), L = (rec.days || []).filter(function (x) { return x.date < today; }), x = L[L.length - 1], h = '';
    if (x) {
      var work = new Date(x.date + 'T00:00:00').getDay() !== 0 && (EA.lists.holidays || []).indexOf(x.date) < 0, low = work && x.ha < x.total * REC_NEED;
      var y = new Date(today + 'T00:00:00'); y.setDate(y.getDate() - 1);
      var yest = y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2), other = x.pr + x.ld + x.ot;
      h += '<p class="pp-rh' + (low ? ' r' : '') + '" data-ha="' + (low ? 'r' : '') + '"><b>' + (x.date === yest ? t('Menuai semalam ', 'Harvested yesterday ') : t('Menuai ', 'Harvested ') + dm(x.date) + ' ') + x.ha + ' / ' + x.total + '</b>' +
        [[x.a, 'tidak hadir', 'absent'], [x.rd, 'rehat', 'rest'], [x.l + x.s, 'cuti / sakit', 'leave / sick'], [other, 'kerja lain', 'other work'], [x.nm, 'tidak ditanda', 'not marked']]
          .filter(function (q) { return q[0]; }).map(function (q) { return ' · ' + t(q[1], q[2]) + ' ' + q[0]; }).join('') + '</p>';
    }
    if (rec.held && rec.held.lines) h += '<details class="pp-held"><summary>' + n0(rec.held.lines) + t(' baris menunggu Wawa · ', ' lines wait for Wawa · ') + n0(rec.held.bunches) + t(' tandan belum dimuat', ' bunches not loaded') + '</summary>' +
      Object.keys(rec.held.why).map(function (k) { var q = rec.held.why[k], w = HELD[k] || [k, k]; return '<p class="hint">' + esc(t(w[0], w[1])) + ': ' + n0(q[0]) + t(' baris · ', ' lines · ') + n0(q[1]) + t(' tandan', ' bunches') + '</p>'; }).join('') + '</details>';
    return h;
  }
  function recExtra(e) {
    var c = recCrop(e); if (!c) return '';
    var last = lastLorry(c);
    return freshHtml(last, fresh(last), 'p') + recDayHtml(c.rec);
  }
  P.crop = crop; P.f1 = f1; P.colour = colour;
  // The page behind one line of the box (Brief_Tan_Ikut_Ladang v1.0; core/tan.js): #tan/ESTATE or #tan/ESTATE/AREA.
  function tanKey(u, est) {
    var m = /^#tan\/([A-Z0-9]+)(?:\/([A-Z0-9]+))?$/.exec(location.hash);
    return m && u.role !== 'HQ' && tonEstates(u, est).indexOf(m[1]) >= 0 ? { e: m[1], co: m[2] || '' } : null;
  }
  // HQ's number: days fully keyed this month (every step done, or nothing to do), out of the working days before today.
  function daysHtml(u, est) {
    var today = EA.today(), m = today.slice(0, 7), days = [], d = m + '-01', done = 0, all = 0, rows = '', miss = [];
    for (; d < today; d = addDays(d, 1)) if (!rest_(d)) days.push(d);
    estates(u, est).forEach(function (e) {
      if (isRecord(e)) return;   // it keys nothing: it has no days to complete
      if (!EA.local.get('fh.hist.' + e + '.' + m, null)) { miss.push(e); return; }
      var n = days.filter(function (x) { return EA.dayChain(hist(e, x), x, { nextMorning: nextMorning(e) }).every(function (s) { return s.st === 'ok' || s.st === 'none'; }); }).length;
      done += n; all += days.length; rows += '<div class="pp-kv"><span>' + esc(EA.lists.estateName(e)) + '</span><b>' + n + ' / ' + days.length + '</b></div>';
    });
    return '<h2 class="pp-h2">' + t('Hari lengkap bulan ini', 'Complete days this month') + '</h2><section class="pp-card pp-num" id="pp-days">' +
      (rows ? '<b class="pp-big">' + done + ' <small>/ ' + all + '</small></b><p class="hint">' + t('Chit, kerja, DN, tiket dan tutup hari semua siap', 'Chit, work, DN, ticket and day close all done') + '</p>' + rows : '') +
      (miss.length ? '<p class="hint">' + t('Belum dimuat: ', 'Not loaded yet: ') + names(miss) + '</p>' : '') + '</section>';
  }

  // A record estate, when it is the one chosen (YC Lee 29 Dec 2026): it keys no chit, work, DN or close, so it has no marks
  // here, only its newest lorry and whether the record is up to date. A red cross would be false.
  function recordRow(e) {
    var c = recCrop(e), last = lastLorry(c), n = 0, mt = 0;
    ((c && c.tickets) || []).forEach(function (x) { if (x.date === last) { n++; mt += Number(x.nett) || 0; } });
    return '<button type="button" class="pp-it pp-es" data-es="' + e + '" data-recrow="' + e + '"><span class="pp-rr"><b>' + esc(EA.lists.estateName(e)) + '</b><small>' + t('Rekod dari Drive · tidak kunci di E-Book', 'Record from Drive · does not key in E-Book') + '</small>' +
      (!c ? '<small>' + t('Belum dimuat', 'Not loaded yet') + '</small>' : (last && !c.wait ? '<small>' + esc(dm(last)) + ' · ' + n + t(' tiket · ', n === 1 ? ' ticket · ' : ' tickets · ') + f1(mt) + t(' tan', ' tonnes') + '</small>' : '') + freshHtml(last, fresh(last))) +
      '</span><span class="pp-ar" aria-hidden="true">›</span></button>';
  }
  function estatesHtml(u, est) {
    var today = EA.today(), y = lastWork(today);
    return '<h2 class="pp-h2">' + t('Ladang hari ini', 'Estates today') + '</h2><div class="pp-card pp-list" id="pp-est">' + estates(u, est).map(function (e) {
      if (isRecord(e)) return recordRow(e);
      var a = hist(e, today), b = hist(e, y), k = EA.local.get('fh.backlog.' + e, null), s = [], L = '';
      if (a && !rest_(today)) {
        var rows = (a.chits || []).reduce(function (r, c) { return r.concat(c.rows || []); }, []), on = rows.filter(function (r) { return r.muster === 'H'; });
        var id = function (l) { var o = {}; l.forEach(function (r) { o[r.worker_id] = 1; }); return Object.keys(o).length; };   // a man on two jobs is one man
        s.push((a.chits || []).length ? t('Chit hari ini ', 'Chit today ') + esc(a.chits[a.chits.length - 1].at || '✓') + ' · ' + id(on) + '/' + id(rows) + t(' hadir', ' present') + ' · ' + id(on.filter(function (r) { return r.task_code === (EA.lists.HARVEST || 'HA'); })) + t(' penuai', ' harvesters') : t('Chit hari ini belum ada', 'No chit yet today'));
      } else if (rest_(today)) s.push(t('Hari rehat', 'Rest day'));
      if (k && (k.fieldTotal || (k.ramp && k.ramp.bunches))) s.push(t('Di ladang ', 'In the field ') + (k.fieldTotal || 0) + ' · ramp ' + ((k.ramp && k.ramp.bunches) || 0) + t(' tandan', ' bunches'));
      var c = EA.local.get('fh.hist.' + e + '.' + today.slice(0, 7), null);
      L = '<button type="button" class="pp-it pp-es" data-es="' + e + '"><span><b>' + esc(EA.lists.estateName(e)) + '</b>' + (b ? '<small>' + esc(dm(y)) + '</small>' + chainHtml(EA.dayChain(b, y, { nextMorning: nextMorning(e) })) : '<small>' + t('Belum dimuat', 'Not loaded yet') + '</small>') +
        s.map(function (x) { return '<small>' + x + '</small>'; }).join('') + (c && c.at ? '<small class="pp-at">' + t('setakat ', 'as at ') + esc(String(c.at).slice(0, 10) === today ? String(c.at).slice(11, 16) : dm(String(c.at).slice(0, 10)) + ' ' + String(c.at).slice(11, 16)) + '</small>' : '') + '</span><span class="pp-ar" aria-hidden="true">›</span></button>';
      return L;
    }).join('') + '</div><p class="hint">✓ ' + t('siap', 'done') + ' · ✗ ' + t('belum', 'missing') + ' · ○ ' + t('menunggu', 'waiting') + ' · – ' + t('tiada', 'none') + '</p>';
  }

  // Susulan harian and the team, for the Owner and HQ (the office gives this list to them only).
  function followHtml(u, noTeam) {   // noTeam: the Owner's page has a card for each person already
    var d = EA.lateData ? EA.lateData(u) : null; if (!d) return '';
    var by = {}, order = [], n = 0;
    d.estates.forEach(function (e) {
      [[e.staff, 'Staf bertugas', 'Staff in charge'], [e.clerk, 'Kerani', 'Clerk']].forEach(function (p) { if (p[0] && !by[p[0]]) { by[p[0]] = { n: 0, es: [], r: p }; order.push(p[0]); } if (p[0] && by[p[0]].es.indexOf(e.estate) < 0) by[p[0]].es.push(e.estate); });
      e.items.forEach(function (i) { n++; if (!by[i.who]) { by[i.who] = { n: 0, es: [e.estate], r: ['', '', ''] }; order.push(i.who); } by[i.who].n++; });
    });
    order.sort(function (a, b) { return by[b].n - by[a].n; });
    function row(w) { var x = by[w]; return '<div class="pp-it"><i class="pp-dot ' + (x.n ? 'p1' : 'p4') + '" aria-hidden="true"></i><span><b>' + esc(w) + '</b><small>' + (x.r[1] && w !== x.r[1] ? t(x.r[1], x.r[2]) + ' · ' : '') + names(x.es) + '</small></span><b class="' + (x.n ? 'pp-r' : 'pp-g') + '">' + (x.n ? x.n + t(' lewat', ' late') : '✓') + '</b></div>'; }
    var late = order.filter(function (w) { return by[w].n; }), ok = order.filter(function (w) { return !by[w].n; });
    return '<h2 class="pp-h2">' + t('Susulan harian', 'Daily follow-up') + '</h2><div class="pp-two"><button type="button" class="btn btn-ghost" id="pp-late">LIST · WHATSAPP TO ESTATES<small>SENARAI · WHATSAPP KE LADANG' + (n ? ' · ' + n : '') + '</small></button>' +
      '<button type="button" class="btn btn-ghost" id="pp-board">BOARD TO THE GROUP<small>PAPAN KE KUMPULAN</small></button></div>' + (noTeam ? '' :
      '<h2 class="pp-h2">' + t('Pasukan', 'The team') + '</h2><div class="pp-card pp-list" id="pp-team">' + late.map(row).join('') +
      (ok.length ? '<details' + (late.length ? '' : ' open') + '><summary>' + ok.length + t(' orang ikut masa', ' on time') + '</summary>' + ok.map(row).join('') + '</details>' : '') + '</div>');
  }

  // ---------- Kalendar saya: the same lines on their own day, and the public holidays. Company dates come with Christy's list. ----------
  var rows = [];
  function dayOf(x, today) {
    if (x.st === 'doing' && x.ans && x.ans.due) return String(x.ans.due).slice(0, 10);
    var m = /(\d{4}-\d\d-\d\d)/.exec(x.id + ' ' + (x.ref || '')); return m && m[1] < today && x.p <= 1 ? m[1] : today;   // a line with no late day of its own waits today
  }
  function calHtml(list) {
    var today = EA.today(), by = {}, m = calMonth || today.slice(0, 7), hol = EA.lists.holidays || [];
    list.forEach(function (it) { var d = dayOf(it.x, today); (by[d] = by[d] || []).push(it); });
    var y = Number(m.slice(0, 4)), mo = Number(m.slice(5)), n = new Date(y, mo, 0).getDate(), lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7, c = '';
    var MN = t('Jan,Feb,Mac,Apr,Mei,Jun,Jul,Ogos,Sep,Okt,Nov,Dis', 'Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec').split(',');
    for (var i = 0; i < lead; i++) c += '<span></span>';
    for (i = 1; i <= n; i++) { var d = m + '-' + ('0' + i).slice(-2), q = (by[d] || []).length; c += '<button type="button" data-cd="' + d + '" class="' + (d === today ? 'now ' : '') + (hol.indexOf(d) >= 0 ? 'hol ' : '') + '" aria-pressed="' + (d === calDay) + '">' + i + (q ? '<i class="' + (d < today ? 'late' : '') + '">' + q + '</i>' : '') + '</button>'; }
    var prev = iso(new Date(y, mo - 2, 1)).slice(0, 7), next = iso(new Date(y, mo, 1)).slice(0, 7);
    var h = '<section class="pp-card pp-cal"><div class="pp-cm"><button type="button" data-cm="' + prev + '" aria-label="' + t('Bulan lepas', 'Previous month') + '">‹</button><b>' + MN[mo - 1] + ' ' + y + '</b><button type="button" data-cm="' + next + '" aria-label="' + t('Bulan depan', 'Next month') + '">›</button></div>' +
      '<div class="pp-g7">' + t('I,S,R,K,J,S,A', 'M,T,W,T,F,S,S').split(',').map(function (x) { return '<small>' + x + '</small>'; }).join('') + c + '</div></section>';
    rows = [];
    function put(title, days) {
      var a = [].concat.apply([], days.map(function (d) { return by[d] || []; })), hs = days.filter(function (d) { return hol.indexOf(d) >= 0; });
      if (!a.length && !hs.length) return '';
      return '<h2 class="pp-h2">' + title + '</h2><div class="pp-card pp-list">' + hs.map(function (d) { return '<div class="pp-it"><i class="pp-dot p2" aria-hidden="true"></i><span><b>' + t('Cuti umum', 'Public holiday') + '</b><small>' + esc(dm(d)) + '</small></span></div>'; }).join('') +
        a.map(function (it) { rows.push(it); return line(it, rows.length - 1); }).join('') + '</div>';
    }
    if (calDay) { var one = put(esc(dm(calDay)), [calDay]); return h + (one || '<p class="hint">' + esc(dm(calDay)) + ' · ' + t('tiada apa-apa', 'nothing') + '</p>'); }
    var keys = Object.keys(by).sort(), up = keys.filter(function (d) { return d > today; }).concat(hol.filter(function (d) { return d > today && d <= addDays(today, 45) && !by[d]; })).sort();
    return h + put(t('Lewat', 'Late'), keys.filter(function (d) { return d < today; })) + put(t('Hari ini', 'Today'), [today]) + put(t('Akan datang', 'Coming'), up);
  }

  P.dateText = function () {
    var d = new Date(), m = t('Januari,Februari,Mac,April,Mei,Jun,Julai,Ogos,September,Oktober,November,Disember', 'January,February,March,April,May,June,July,August,September,October,November,December').split(',');
    return t('Ahad,Isnin,Selasa,Rabu,Khamis,Jumaat,Sabtu', 'Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday').split(',')[d.getDay()] + ', ' + d.getDate() + ' ' + m[d.getMonth()] + ' ' + d.getFullYear();
  };

  // ---------- Kunci masuk · Key in ----------
  // Who keys what at an estate is the office's own two switches (Kerani isi Kerja, Kerani isi DN): no second table.
  // Where the clerk keys the work or the DN, the staff in charge keeps the screen as her backup, under "Lagi".
  function backup(k, e) { return (k === 'work' && !!(EA.keraniKerja && EA.keraniKerja(e))) || (k === 'ramp' && !!(EA.keraniDn && EA.keraniDn(e))); }
  function managerView(e) { return ((EA.lists && EA.lists.managerView) || []).indexOf(e) >= 0; }   // his login stays Staff (YC Lee, 24 Dec 2026)
  function steps(u, e) { return EA.todaySteps ? EA.todaySteps(u, e) : []; }
  function nextStep(u, e) {
    if (!EA.fhOpen(e)) return null;
    if (rest_(EA.today()) && !steps(u, e).some(function (s) { return s.k === 'chit' && s.done; })) return null;   // a rest day asks for nothing unless a chit was made
    return steps(u, e).filter(function (s) { return !s.done && !backup(s.k, e) && !(s.k === 'close' && backup('work', e)); })[0] || null;   // there, the day is closed the next morning, after the clerk
  }
  function noTicket(e) {   // lorries out with no ticket, this month and last, and whether one is late (10:00 the next day)
    var today = EA.today(), n = 0, late = false, any = false;
    [today.slice(0, 7), addDays(today.slice(0, 7) + '-01', -1).slice(0, 7)].forEach(function (m) {
      var c = EA.local.get('fh.hist.' + e + '.' + m, null); if (!c || !c.days) return; any = true;
      c.days.forEach(function (d) { var k = (d.lorries || []).filter(function (l) { return !l.ticket; }).length; n += k; if (k && EA.dayChain(d, d.date).some(function (s) { return s.k === 'ticket' && s.st === 'no'; })) late = true; });
    });
    return any ? { n: n, late: late } : null;
  }
  // One tile: [key, BM, EN, state, status text]. state: ok · no · wait
  function tilesFor(u, e) {
    if (u.role === 'Staff') return steps(u, e).filter(function (s) { return !backup(s.k, e); }).map(function (s) { return [s.k, s.bm, s.en, s.done ? 'ok' : 'wait', s.sub]; });
    var y = lastWork(EA.today()), d = hist(e, y), ch = {}, when = dm(y);
    if (d) EA.dayChain(d, y, { nextMorning: nextMorning(e) }).forEach(function (s) { ch[s.k] = s.st; });
    function st(k) { var v = ch[k]; return !v ? ['wait', ''] : v === 'ok' ? ['ok', when + t(' siap', ' done')] : v === 'no' ? ['no', when + t(' belum', ' missing')] : ['wait', when + (v === 'none' ? t(' tiada', ' none') : t(' menunggu', ' waiting'))]; }
    var out = EA.homeScreens(u, e).map(function (x) {
      if (x[0] === 'work') return ['work', 'Kerja', 'Work'].concat(st('work'));
      if (x[0] === 'collect') return ['ramp', 'Ramp & lori · DN', 'Ramp & lorry · DN'].concat(st('dn'));
      var n = noTicket(e); return ['ticket', 'Tiket kilang', 'Mill ticket', !n ? 'wait' : n.late ? 'no' : n.n ? 'wait' : 'ok', !n ? '' : n.n ? n.n + t(' lori belum ada tiket', n.n > 1 ? ' lorries without a ticket' : ' lorry without a ticket') : t('semua lori ada tiket', 'every lorry has its ticket')];
    });
    if (u.role === 'Clerk') out.push(['workers', 'Pekerja masuk & keluar', 'Workers in & out', 'wait', t('baru, berhenti, lari', 'new, resigned, absconded')]);
    return out;
  }
  P.keysHtml = function (u, est) {
    var es = estates(u, est).filter(function (e) { return EA.fhOpen(e); });
    return es.map(function (e) {
      var T = tilesFor(u, e); if (!T.length) return '';
      return (es.length > 1 ? '<h3 class="pp-h3">' + esc(EA.lists.estateName(e)) + '</h3>' : '') + '<div class="pp-tiles">' + T.map(function (x) {
        return '<button type="button" class="pp-key ' + x[3] + '" data-key="' + e + '|' + x[0] + '"><b>' + esc(t(x[1], x[2])) + '</b><small>' + (x[3] === 'ok' ? '✓ ' : x[3] === 'no' ? '✗ ' : '') + esc(x[4]) + '</small></button>'; }).join('') + '</div>';
    }).join('');
  };
  var GO = { rain: '', chit: '', work: '/work', ramp: '/collect', close: '/close', ticket: '/ticket', sun: '', leave: '' };
  function openKey(u, e, k) {   // the screen that exists today, on the right estate
    EA.ui.closeSheet(); EA.local.set('ea.estate', e);
    if (k === 'workers' || k === 'mills' || k === 'durian') { location.hash = k; return; }
    if (k === 'plan') { var s = steps(u, e).filter(function (x) { return x.k === 'plan'; })[0]; if (s) EA.local.set('fh.planGo', { estate: e, date: s.plan }); }
    location.hash = 'field-harvest' + (GO[k] || '');
    if (k === 'leave') setTimeout(function () { var c = document.getElementById('fh-plan'); if (c) c.scrollIntoView({ block: 'center' }); }, 300);
  }
  function wireKeys(box, u, est) { box.querySelectorAll('[data-key]').forEach(function (b) { b.onclick = function () { var k = b.dataset.key.split('|'); openKey(u, k[0], k[1]); }; }); }

  // + Kunci: what this position can key today, estate by estate, then "Lagi". Permissions are the app's own, unchanged.
  P.keySheet = function (u, est, fh) {
    var es = estates(u, est), keys = fh ? P.keysHtml(u, est) : '', M = [];
    function m(k, bm, en) { M.push('<button type="button" class="btn btn-ghost" data-key="' + est + '|' + k + '">' + en.toUpperCase() + '<small>' + bm.toUpperCase() + '</small></button>'); }
    if (u.role === 'Staff' && fh) {
      if (backup('work', est)) m('work', 'Kerja · sandaran Kerani', 'Work · backup for the clerk');
      if (backup('ramp', est)) m('ramp', 'Ramp & lori · sandaran Kerani', 'Ramp & lorry · backup for the clerk');
      m('leave', 'Rancang cuti · hari lain', 'Plan leave · another day');
      if (rest_(EA.today())) m('sun', 'Ada kerja hari rehat ini? · buat chit', 'Work on this rest day? · make the chit');   // the chit itself asks for the approval
    }
    if (u.role === 'Clerk') m('mills', 'Minta kilang baru', 'Ask for a new mill');
    if (EA.roomsFor(u, est).some(function (r) { return r.id === 'durian'; })) m('durian', 'Durian · buka DMS', 'Durian · opens the DMS');
    EA.ui.openSheet('<h2 id="sheet-title">' + t('Kunci masuk', 'Key in') + (es.length > 1 && keys ? '' : ' · ' + esc(EA.lists.estateName(est))) + '</h2>' +
      (keys || '<p class="hint">' + t('Jawatan anda tiada kerja mengunci. Yang perlu anda jawab ada di Hari ini.', 'Your position has nothing to key. What you need to answer is on Today.') + '</p>') +
      '<h3 class="ref-h">' + t('Lagi', 'More') + '</h3><div class="pp-two">' + M.join('') + '<button type="button" class="btn btn-ghost" id="pp-rep">REPORT A PROBLEM<small>LAPORKAN MASALAH</small></button></div>',
      function (s) { wireKeys(s, u, est); s.querySelector('#pp-rep').onclick = function () { EA.ui.closeSheet(); EA.reportProblem(u, est); }; });
  };

  // ---------- the staff's and the clerk's own numbers ----------
  // This week, Monday to Sunday: every step done, something missing, or not yet. For a clerk of two estates, both.
  function weekHtml(u, est) {
    var today = EA.today(), wd = (new Date(today + 'T00:00:00').getDay() + 6) % 7, h = '', es = estates(u, est), D = t('I,S,R,K,J,S,A', 'M,T,W,T,F,S,S').split(',');
    for (var i = 0; i < 7; i++) {
      var d = addDays(today, i - wd), st = 'none';
      if (d >= today) st = 'wait'; if (rest_(d)) st = 'none';
      else if (d < today) st = es.reduce(function (a, e) {
        var x = hist(e, d); if (!x) return a === 'no' ? a : 'wait';
        var c = EA.dayChain(x, d, { nextMorning: nextMorning(e) });
        return c.some(function (s) { return s.st === 'no'; }) || a === 'no' ? 'no' : c.some(function (s) { return s.st === 'wait'; }) || a === 'wait' ? 'wait' : 'ok'; }, 'ok');
      h += '<span class="' + st + (d === today ? ' now' : '') + '"><small>' + D[i] + '</small>' + Number(d.slice(8)) + '<i aria-hidden="true">' + MARK[st] + '</i><span class="pp-sr"> ' + t(SAY[st][0], SAY[st][1]) + '</span></span>';
    }
    return '<h2 class="pp-h2">' + t('Minggu ini', 'This week') + '</h2><div class="pp-card pp-wk">' + h + '</div>';
  }
  // Tonnes of the last working day against what a day needs (the month's budget over its working days).
  function dayTonnesHtml(u, est) {
    var y = lastWork(EA.today()), c = EA.local.get('fh.crop.' + est + '.' + y.slice(0, 7), null), d = hist(est, y), h = '<h2 class="pp-h2">' + t('Tan ', 'Tonnes ') + esc(dm(y)) + '</h2><section class="pp-card pp-num" id="pp-day">';
    if (!c || !d) return h + '<p class="hint">' + t('Belum dimuat. Perlu isyarat.', 'Not loaded yet. Needs signal.') + '</p></section>';
    var mt = 0, A = c.areas ? Object.keys(c.areas) : [], units = A.length > 1 ? A.map(function (k) { return c.areas[k]; }) : [c], total = EA.fh.workShare(y.slice(0, 7)).total, need = 0;
    (c.tickets || []).forEach(function (x) { if (x.date === y) mt += Number(x.nett) || 0; });
    units.forEach(function (x) { if (x.budget && x.budget.mt) need += x.budget.mt / (x.budget.days || total); });
    var open = (d.lorries || []).filter(function (l) { return !l.ticket; }).length;
    if (!mt) return h + '<p>' + (open ? open + t(' lori belum ada tiket', ' lorries without a ticket') : t('Tiada tiket untuk hari itu', 'No ticket for that day')) + '</p>' + (need ? '<p class="hint">' + t('Sehari perlu ', 'A day needs ') + f1(need) + ' ' + t('tan', 'tonnes') + '</p>' : '') + '</section>';
    var pct = need ? Math.round(mt / need * 100) : 0, cl = pct >= 100 ? 'g' : pct >= 85 ? 'a' : open ? 'a' : 'r';
    return h + '<b class="pp-big">' + f1(mt) + ' <small>' + t('tan', 'tonnes') + '</small></b>' + (need ? '<p class="pp-pct ' + cl + '">' + pct + '% ' + t('daripada keperluan sehari (', 'of what a day needs (') + f1(need) + ')</p>' : '<p class="hint">' + t('Bajet bulan ini belum dimuat', 'This month\'s budget is not loaded') + '</p>') +
      (open ? '<p class="hint">' + open + t(' lori belum ada tiket, jadi angka ini belum penuh', ' lorries without a ticket, so this is not the full number') + '</p>' : '') + '</section>';
  }
  // The next 7 days: public holidays, and the days already planned on this phone.
  function comingHtml(u, est) {
    if (u.role !== 'Staff' && u.role !== 'Clerk') return '';
    var today = EA.today(), out = '', pl = u.role === 'Staff' && EA.fh && EA.fh.plans ? EA.fh.plans() || [] : [];
    for (var i = 1; i <= 7; i++) {
      var d = addDays(today, i), hol = (EA.lists.holidays || []).indexOf(d) >= 0, p = pl.some(function (x) { return x.estate === est && x.date === d && !x.cancelled; });
      if (hol || p) out += '<div class="pp-it"><i class="pp-dot ' + (hol ? 'p2' : 'p4') + '" aria-hidden="true"></i><span><b>' + (hol ? t('Cuti umum', 'Public holiday') : t('Chit sudah dirancang', 'Chit already planned')) + '</b><small>' + esc(dm(d)) + '</small></span></div>';
    }
    return out ? '<h2 class="pp-h2">' + t('7 hari akan datang', 'Next 7 days') + '</h2><div class="pp-card pp-list">' + out + '</div>' : '';
  }
})();
