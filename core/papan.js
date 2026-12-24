// Foundation: Papan pemuka · Dashboard by position (Brief_Papan_Pemuka v1.0, signed by YC Lee 24 Dec 2026 7:01 pm).
// Part A: the first page for the Owner, HQ and the Pengurus. Behind Ciri baru "papan"; off = Hari ini exactly as before.
// Only the first page and the look change. Nothing new is keyed or saved: every line is a Perlu tindakan line
// (EA.todoItems) and every button does what the same line did there (EA.todoGo). No kind of line is ever dropped:
// one is "Buat ini dahulu", all the others are under "Selepas itu".
window.EA = window.EA || {};
(function () {
  var P = EA.papan = {}, ROLES = /^(Owner|HQ|Manager)$/;
  function t(bm, en) { return EA.t(bm, en); }
  function esc(s) { return EA.ui.esc(s); }
  P.on = function (u, est) { return !!(u && ROLES.test(u.role) && EA.baru && EA.baru('papan', est)); };

  // The estates whose lines this person sees: the chosen one, and every other of his that keys Field & Harvest.
  function estates(u, est) {
    var live = ((EA.switches() || {}).live || {})['field-harvest'] || [];
    return [est].concat(u.estates.filter(function (e) { return e !== est && e !== 'SDK' && live.indexOf(e) >= 0; }));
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
  P.unread = function (u, est) { return estates(u, est).filter(function (e) { var r = EA.todoItems(u, e); return !r || !r.at; }); };
  P.count = function (u, est) { return P.items(u, est).length; };
  // Ask the office for each estate's lines, one at a time (EA.todoPeek lets one question out; its answer redraws the page).
  P.peek = function (u, est) { estates(u, est).forEach(function (e) { EA.todoPeek(u, e); }); };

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
  function sub(it) { return [it.est ? EA.lists.estateName(it.est) : '', it.x.sub || ''].filter(Boolean).map(esc).join(' · '); }

  P.render = function (box, u, est) {
    if (!box) return;
    var on = P.on(u, est);
    box.hidden = !on;
    if (!on) { box.innerHTML = ''; return; }
    var list = P.items(u, est), unread = P.unread(u, est);
    var first = list.filter(function (it) { return !!it.x.go; })[0] || null, rest = list.filter(function (it) { return it !== first; });
    var h = '<h1 class="pp-h1">' + (list.length ? list.length + t(' perkara tunggu anda', list.length > 1 ? ' things wait for you' : ' thing waits for you') : unread.length ? t('Hari ini', 'Today') : t('Semua siap hari ini', 'All done today')) + '</h1>' +
      '<p class="pp-sub">' + esc(P.dateText()) + '</p>';
    if (first) h += '<section class="pp-card pp-hero p' + first.x.p + '" aria-labelledby="pp-first"><h2 class="pp-eye" id="pp-first">' + t('Buat ini dahulu', 'Do this first') + '</h2>' +
      '<b class="pp-t">' + txt(first.x) + '</b><small>' + sub(first) + '</small><button type="button" class="btn btn-main" id="pp-go">' + label(first.x) + '</button></section>';
    else if (!list.length && !unread.length) h += '<div class="pp-ok">✓ ' + t('Tiada yang tunggu anda', 'Nothing waits for you') + '</div>';
    if (unread.length) h += '<p class="hint pp-un">' + t('Belum dapat senarai: ', 'List not received yet: ') + unread.map(function (e) { return esc(EA.lists.estateName(e)); }).join(', ') + '. ' + t('Perlu isyarat.', 'Needs signal.') + '</p>';
    if (rest.length) h += '<h2 class="pp-h2">' + (first ? t('Selepas itu', 'After that') : t('Untuk makluman', 'For your information')) + '</h2><div class="pp-card pp-list">' + rest.map(function (it, i) {
      var tap = !!it.x.go;
      return '<' + (tap ? 'button type="button"' : 'div') + ' class="pp-it" data-i="' + i + '"><i class="pp-dot p' + it.x.p + '" aria-hidden="true"></i><span><b>' + txt(it.x) + '</b><small>' + sub(it) + '</small></span>' + (tap ? '<span class="pp-ar" aria-hidden="true">›</span>' : '') + '</' + (tap ? 'button' : 'div') + '>';
    }).join('') + '</div>';
    box.innerHTML = h;
    if (first) box.querySelector('#pp-go').onclick = function () { go(u, est, first); };
    box.querySelectorAll('button.pp-it').forEach(function (b) { b.onclick = function () { go(u, est, rest[Number(b.dataset.i)]); }; });
  };
  P.dateText = function () {
    var d = new Date(), m = t('Januari,Februari,Mac,April,Mei,Jun,Julai,Ogos,September,Oktober,November,Disember', 'January,February,March,April,May,June,July,August,September,October,November,December').split(',');
    return t('Ahad,Isnin,Selasa,Rabu,Khamis,Jumaat,Sabtu', 'Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday').split(',')[d.getDay()] + ', ' + d.getDate() + ' ' + m[d.getMonth()] + ' ' + d.getFullYear();
  };

  // + Kunci: only the screens this position can key today (list comes from the home page, so the two never differ).
  P.keySheet = function (u, est, screens) {
    EA.ui.openSheet('<h2 id="sheet-title">' + t('Kunci masuk', 'Key in') + ' · ' + esc(EA.lists.estateName(est)) + '</h2>' +
      (screens.length ? '<div class="pp-keys">' + screens.map(function (s) { return '<button type="button" class="btn btn-ghost" data-k="' + s[0] + '">' + s[1] + '<small>' + s[2] + '</small></button>'; }).join('') + '</div>'
        : '<p class="hint">' + t('Jawatan anda tiada kerja mengunci. Yang perlu anda jawab ada di Hari ini.', 'Your position has nothing to key. What you need to answer is on Today.') + '</p>') +
      '<h3 class="ref-h">' + t('Lagi', 'More') + '</h3><button type="button" class="btn btn-ghost" id="pp-rep">REPORT A PROBLEM<small>LAPORKAN MASALAH</small></button>',
      function (s) {
        s.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { EA.ui.closeSheet(); location.hash = 'field-harvest' + (b.dataset.k ? '/' + b.dataset.k : ''); }; });
        s.querySelector('#pp-rep').onclick = function () { EA.ui.closeSheet(); EA.reportProblem(u, est); };
      });
  };
})();
