// E-Book · Bantuan (help): "Kenapa tak boleh kunci?" · 1.135
// Brief_Kenapa_Tak_Boleh_Kunci v1.1, signed by YC Lee 17 Dec 2026 7:22 am ("Sign b plus c"), points of §6 decided 7:24 am.
//   B · the reason card shows by itself: each time the app stops a person, the screen says the reason, who acts and one
//       button, with nothing to tap first. It stays until the stop is cleared. Under it "Bukan ini masalah saya" opens the
//       answer book.
//   C · a round ? at the top, beside the name, on every screen: the answer book (questions for his position, a search),
//       TANYA SOALAN LAIN (a typed question) and "Soalan saya" (each typed question with its answer).
// Fixed rules, no AI (decision of 13 Dec 2026). Card and answer book work with no signal. Built once for every screen and
// estate (Rule 5); behind Ciri baru "bantuan" (Latihan and the Owner first; Live on YC Lee's OK).
// A typed question is a record like any other (tab APP_ERROR, where "tanya: …"), sent with the one sending queue; the
// answer comes back from the office's Masalah list (PROBLEM_LOG state "answered").
(function () {
  window.EA = window.EA || {};
  function ui() { return EA.ui; }
  function esc(s) { return EA.ui.esc(s); }
  function t(bm, en) { return EA.t(bm, en); }
  var B = EA.bantuan = {};
  B.on = function (est) { return !!(EA.baru && EA.baru('bantuan', est)); };

  // ---------- the position names, as people call them ----------
  var POS = { Staff: ['Staf bertugas', 'Staff in charge'], Clerk: ['Kerani', 'Clerk'], Manager: ['Pengurus', 'Manager'], HQ: ['Pejabat', 'Office'], Owner: ['Pemilik', 'Owner'], self: ['Anda sendiri', 'You'] };
  B.pos = function (k) { var p = POS[k]; return p ? t(p[0], p[1]) : String(k || ''); };

  // ---------- B · the reason card ----------
  // stop = { key, why: [bm, en], more?: [bm, en], who: position key or [bm, en], btn: [EN, BM], book?: answer id, alt?: [EN, BM] }
  // (as every button in E-Book: the English word big, the Bahasa one small; in BM the shell shows the Bahasa)
  B.card = function (stop) {
    var who = Array.isArray(stop.who) ? t(stop.who[0], stop.who[1]) : B.pos(stop.who);
    return '<div class="bt-card" data-bt="' + esc(stop.key) + '" role="alert">' +
      '<p class="bt-why"><b>' + esc(t(stop.why[0], stop.why[1])) + '</b>' + (stop.more ? '<span>' + esc(t(stop.more[0], stop.more[1])) + '</span>' : '') + '</p>' +
      '<p class="bt-who">' + t('Siapa bertindak: ', 'Who acts: ') + '<b>' + esc(who) + '</b></p>' +
      '<div class="bt-acts"><button type="button" class="btn btn-main bt-go" data-btgo="' + esc(stop.key) + '">' + esc(stop.btn[0]) + (stop.btn[1] ? '<small>' + esc(stop.btn[1]) + '</small>' : '') + '</button>' +
      (stop.alt ? '<button type="button" class="btn btn-ghost bt-alt" data-btalt="' + esc(stop.key) + '">' + esc(stop.alt[0]) + (stop.alt[1] ? '<small>' + esc(stop.alt[1]) + '</small>' : '') + '</button>' : '') + '</div>' +
      '<button type="button" class="bt-not" data-btnot="' + esc(stop.key) + '">' + t('Bukan ini masalah saya', 'This is not my problem') + ' ›</button></div>';
  };
  // wire every card inside scope: acts[key] = function for the main button, alts[key] for the second one
  B.wire = function (scope, acts, alts, u, est) {
    scope.querySelectorAll('[data-btgo]').forEach(function (b) { b.onclick = function () { var f = acts && acts[b.dataset.btgo]; if (f) f(b); }; });
    scope.querySelectorAll('[data-btalt]').forEach(function (b) { b.onclick = function () { var f = alts && alts[b.dataset.btalt]; if (f) f(b); }; });
    scope.querySelectorAll('[data-btnot]').forEach(function (b) { b.onclick = function () { B.book(u || EA.currentUser(), est || EA.currentEstate && EA.currentEstate()); }; });
  };

  // ---------- the stops the shell knows, on every screen ----------
  // Records the office refused (kept whole on the phone, core/sync.js), records waiting too long, an old app version.
  var WAIT_MIN = 30;     // minutes a record may wait before the card speaks
  function dd(v) { v = String(v || ''); return v ? v.slice(8, 10) + '/' + v.slice(5, 7) : ''; }
  function days(xs) { var d = []; xs.forEach(function (x) { if (x.date && d.indexOf(x.date) < 0) d.push(x.date); }); return d.sort(); }
  function closedNow(x) { try { return !!(EA.fh && EA.fh.dayclose && EA.fh.dayclose.isClosed(x.estate, x.date)); } catch (e) { return true; } }
  function tooOld(x) { try { return !!(EA.fh && EA.fh.fixFrom && x.date < EA.fh.fixFrom()); } catch (e) { return false; } }
  B.refusedOpen = function () { return EA.local.get('ea.refused', []).filter(function (x) { return !x.again && !x.done && x.at && x.at > (Date.now() - 14 * 864e5); }); };
  // A DN refused on a closed day gives its lots back to the ramp, so the staff often keys it a second time and that is refused
  // too. KUNCI SEMULA then sent both, one lorry counted twice. Of DNs from this phone with the same DN no., or the very same lots
  // and bunches, only the last one keyed goes again. The earlier one stays on the phone, marked done (nothing is deleted).
  function dnTwice(xs) {
    var trips = {}, est = {};
    function add(e, trip, dn, lots) { var x = trips[trip] || (trips[trip] = { trip: trip, est: e, dn: '', lots: {} }); if (dn) x.dn = String(dn).trim(); lots.forEach(function (l) { x.lots[l[0]] = String(Number(l[1]) || 0); }); }
    xs.forEach(function (x) { if (x.row && x.row.trip && /^FH_DISPATCH(_LOT)?$/.test(x.tab)) { est[x.estate] = 1; add(x.estate, x.row.trip, x.row.dn_no, x.row.work_id ? [[x.row.work_id, x.row.bunches]] : []); } });
    EA.local.get('fh.collect', []).forEach(function (s) { var d = s.dispatch; if (d && d.trip && !d.replacedBy && est[s.estate] && !trips[d.trip]) add(s.estate, d.trip, d.dn, (d.parts || []).map(function (h) { return [h.id, h.bunches]; })); });
    function sig(x) { return Object.keys(x.lots).sort().map(function (k) { return k + ':' + x.lots[k]; }).join('|'); }
    var all = Object.keys(trips).map(function (k) { return trips[k]; });
    // the trip code ends with the day and time it was keyed
    function at(x) { return x.trip.split('-').slice(-2).join(''); }
    return xs.filter(function (x) {
      var me = x.row && /^FH_DISPATCH(_LOT)?$/.test(x.tab) && trips[x.row.trip];
      return !!me && all.some(function (o) { return o.est === me.est && at(o) > at(me) && ((o.dn && o.dn === me.dn) || (sig(o) && sig(o) === sig(me))); });
    });
  }
  B.done = function (ids) { var r = EA.local.get('ea.refused', []); r.forEach(function (x) { if (ids.indexOf(x.id) >= 0) x.done = Date.now(); }); EA.local.set('ea.refused', r); };
  B.globalStops = function (u, est) {
    var out = [], open = B.refusedOpen(), by = {};
    open.forEach(function (x) { var k = String(x.error || '').split(':')[0] || 'x'; (by[k] = by[k] || []).push(x); });
    var closed = (by.day_closed || []).concat(by.already_closed || []);
    var again = closed.filter(function (x) { return x.row && !tooOld(x) && !closedNow(x); }), old = closed.filter(tooOld), shut = closed.filter(function (x) { return again.indexOf(x) < 0 && old.indexOf(x) < 0; });
    var twice = dnTwice(again); if (twice.length) { B.done(twice.map(function (x) { return x.id; })); again = again.filter(function (x) { return twice.indexOf(x) < 0; }); }
    if (again.length) out.push({ key: 'again', ids: again.map(function (x) { return x.id; }),
      why: ['Hari dibuka semula: ' + again.length + ' rekod boleh dikunci semula (' + days(again).map(dd).join(', ') + ')', 'Day opened again: ' + again.length + ' records can be keyed again'],
      more: ['Rekod disimpan di telefon. Tidak perlu isi semula.', 'The records are kept on the phone. Nothing to key again.'], who: 'self', btn: ['KEY AGAIN', 'Kunci semula'] });
    if (shut.length) out.push({ key: 'closed', ids: shut.map(function (x) { return x.id; }), book: 'ditutup',
      why: ['Hari sudah ditutup: ' + shut.length + ' rekod tidak masuk (' + days(shut).map(dd).join(', ') + ')', 'The day is closed: ' + shut.length + ' records did not go in'],
      more: ['Rekod selamat di telefon. Bila kerani buka hari itu, tekan KUNCI SEMULA.', 'The records are safe on the phone. When the clerk opens that day, tap KUNCI SEMULA.'], who: 'Clerk', btn: ['ASK THE CLERK TO OPEN', 'Minta kerani buka'] });
    if (old.length) out.push({ key: 'old', ids: old.map(function (x) { return x.id; }),
      why: ['Terlalu lama untuk telefon: ' + old.length + ' rekod (' + days(old).map(dd).join(', ') + ')', 'Too old for the phone: ' + old.length + ' records'],
      more: ['Lebih 5 hari. Pejabat yang betulkan.', 'Over 5 days. The office corrects it.'], who: 'HQ', btn: ['REPORT', 'Laporkan'] });
    if (by.no_chit) out.push({ key: 'nochit', ids: by.no_chit.map(function (x) { return x.id; }), book: 'tutuphari',
      why: ['Tiada chit pagi untuk hari itu (' + days(by.no_chit).map(dd).join(', ') + ')', 'No morning chit for that day'], who: 'Staff', btn: ['UNDERSTOOD', 'Faham'] });
    if (by.on_chit) out.push({ key: 'onchit', ids: by.on_chit.map(function (x) { return x.id; }), book: 'estetlain',
      why: [by.on_chit.length + ' orang sudah dalam chit estet lain hari itu', by.on_chit.length + ' people are already on another estate\'s chit that day'], who: 'Staff', btn: ['UNDERSTOOD', 'Faham'] });
    if (by.ticketed) out.push({ key: 'ticketed', ids: by.ticketed.map(function (x) { return x.id; }),
      why: ['Pembetulan DN ditolak: lori sudah ada tiket', 'DN correction refused: the lorry already has a ticket'], who: 'Clerk', btn: ['UNDERSTOOD', 'Faham'] });
    var other = []; Object.keys(by).forEach(function (k) { if (['day_closed', 'already_closed', 'no_chit', 'on_chit', 'ticketed'].indexOf(k) < 0) other = other.concat(by[k]); });
    if (other.length) out.push({ key: 'unsure', ids: other.map(function (x) { return x.id; }),
      why: ['App tidak pasti kenapa pejabat menolak ' + other.length + ' rekod', 'The app is not sure why the office refused ' + other.length + ' records'], who: 'HQ', btn: ['REPORT A PROBLEM', 'Laporkan masalah'] });
    var q = EA.local.get('ea.queue', []).filter(function (it) { return it && it.row && (!u || it.row.keyed_by === u.code); });
    var oldest = q.reduce(function (a, it) { return Math.min(a, it.savedAt || Date.now()); }, Date.now());
    if (q.length && Date.now() - oldest > WAIT_MIN * 60000 && !(EA.isSending && EA.isSending())) out.push({ key: 'wait', book: 'hantar',
      why: ['Rekod selamat di telefon, belum sampai ke pejabat (' + q.length + ')', 'Records are safe on the phone, not at the office yet (' + q.length + ')'],
      more: ['Jangan isi semula.', 'Do not key them again.'], who: 'self', btn: ['SEND', 'Hantar'] });
    if (B.newVersion) out.push({ key: 'ver', book: 'muat', why: ['Versi app sudah lama', 'The app version is old'], who: 'self', btn: ['LOAD IT', 'Muat'] });
    return out;
  };
  // the shell draws them under the sending bar; acts for each key
  B.globalHtml = function (u, est) { return B.on(est) ? B.globalStops(u, est).map(B.card).join('') : ''; };
  B.globalWire = function (scope, u, est, redraw) {
    var stops = B.globalStops(u, est), by = {}; stops.forEach(function (s) { by[s.key] = s; });
    function fin(k) { if (by[k] && by[k].ids) B.done(by[k].ids); redraw(); }
    var acts = {
      again: function () { var n = EA.requeueRefused(by.again.ids); ui().toast(n + t(' rekod dikunci semula · dihantar bila ada isyarat', ' records keyed again · sent when there is signal')); if (navigator.onLine && EA.send) EA.send(); redraw(); },
      closed: function () { B.book(u, est, 'ditutup'); },
      old: function () { if (EA.reportProblem) EA.reportProblem(u, est, t('Terlalu lama untuk telefon: ', 'Too old for the phone: ') + by.old.ids.join(', ')); B.done(by.old.ids); },
      nochit: function () { fin('nochit'); }, onchit: function () { fin('onchit'); }, ticketed: function () { fin('ticketed'); },
      unsure: function () { if (EA.reportProblem) EA.reportProblem(u, est, t('Ditolak pejabat: ', 'Refused by the office: ') + by.unsure.ids.join(', ')); B.done(by.unsure.ids); },
      wait: function () { if (EA.send) EA.send(); },
      ver: function () { if (EA.loadUpdate) EA.loadUpdate(); }
    };
    B.wire(scope, acts, null, u, est);
  };

  // ---------- C · the answer book ----------
  function mineList(u, est) {
    var role = u ? u.role : '', kk = !!(EA.keraniKerja && EA.keraniKerja(est));
    return (EA.lists.jawapan || []).filter(function (a) {
      if (a.kk && !kk) return false;
      return a.roles.indexOf('*') >= 0 || a.roles.indexOf(role) >= 0 || role === 'Owner' || role === 'HQ';
    });
  }
  B.answers = mineList;
  function entryHtml(a, open) {
    return '<details class="bt-q" data-btq="' + esc(a.id) + '"' + (open ? ' open' : '') + '><summary>' + esc(t(a.q[0], a.q[1])) + '</summary><ol>' +
      a.steps.slice(0, 5).map(function (s) { return '<li>' + esc(t(s[0], s[1])) + '</li>'; }).join('') + '</ol></details>';
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' '); }
  // 1.141 (YC Lee 17 Dec 2026, built as 1.136 10:32 pm "build 1.136", after the practical test: 16 of 53 everyday searches found nothing,
  // 3 the wrong answer). Small words people add ("tak boleh hantar") are left out; a word matches the start of a whole word
  // ("brondol" finds "brondolan", "tak" no longer finds "traktor"); each answer also carries the other words people use (k);
  // a word in the question counts most, then those words, then the steps; best first. Two-letter words must match whole.
  var STOP = ' tak tidak x boleh bole nak mahu hendak saya aku kami kita kenapa mengapa macam mana bagaimana apa cara how why what ' +
    'to the a an is are i my me can cannot cant not no dan di ke dari yang dengan itu ini ada sudah dah lagi pun la lah je sahaja ' +
    'untuk buat do does it in on of for please tolong ';
  function words(s) { return norm(s).split(/\s+/).filter(function (x) { return x.length > 1; }); }
  B.terms = function (text) { return words(text).filter(function (x) { return STOP.indexOf(' ' + x + ' ') < 0; }); };
  function hit(ws, x) { for (var i = 0; i < ws.length; i++) { if (x.length < 3 ? ws[i] === x : ws[i].indexOf(x) === 0) return true; } return false; }
  B.search = function (list, text) {
    var w = B.terms(text);
    if (!w.length) return list;
    return list.map(function (a, i) {
      var tq = words(a.q.join(' ')), tk = words(a.k || ''), ts = words(a.steps.map(function (s) { return s.join(' '); }).join(' '));
      var sc = 0, got = 0;
      w.forEach(function (x) { var v = hit(tq, x) ? 3 : hit(tk, x) ? 2 : hit(ts, x) ? 1 : 0; sc += v; if (v) got++; });
      return { a: a, sc: sc + got * 10, i: i };
    }).filter(function (r) { return r.sc > 0; })
      .sort(function (x, y) { return y.sc - x.sc || x.i - y.i; })
      .map(function (r) { return r.a; });
  };
  var STATE = function (r) {
    if (r.answer) return '<span class="pb-st ok">' + t('DIJAWAB', 'ANSWERED') + '</span>';
    if (r.state === 'fixed') return '<span class="pb-st ok">' + t('DIBAIKI', 'FIXED') + (r.fixedIn ? ' ' + esc(r.fixedIn) : '') + '</span>';
    if (r.state === 'seen') return '<span class="pb-st warn">' + t('DILIHAT', 'SEEN') + '</span>';
    return '<span class="pb-st bad">' + t('BARU', 'NEW') + '</span>';
  };
  B.book = function (u, est, openId) {
    u = u || EA.currentUser(); est = est || (EA.currentEstate && EA.currentEstate()) || '';
    var list = mineList(u, est);
    ui().openSheet('<h2 id="sheet-title">' + t('Bantuan · Soalan & Jawapan', 'Help · Questions & Answers') + '</h2>' +
      '<div class="field"><input id="bt-find" class="text-input" type="search" placeholder="' + t('Cari, cth tandan, chit, HANTAR', 'Search, e.g. bunches, chit, HANTAR') + '" autocomplete="off"></div>' +
      // 1.141: the two buttons and Soalan saya sit under the search box, not below 13 questions (small phones had to scroll)
      '<div class="actions bt-top"><button class="btn btn-main" type="button" id="bt-ask">ASK ANOTHER QUESTION<small>Tanya soalan lain</small></button>' +
      '<button class="btn btn-ghost" type="button" id="bt-rep">REPORT A PROBLEM<small>Laporkan masalah</small></button></div>' +
      '<div id="bt-mine"></div>' +
      '<div id="bt-list" class="bt-list"></div>',
      function (sh) {
        var box = sh.querySelector('#bt-list'), find = sh.querySelector('#bt-find');
        function draw() {
          var l = B.search(list, find.value);
          var q = B.terms(find.value).length;   // 1.141: with a search, the best answer opens by itself
          box.innerHTML = l.length ? l.map(function (a, i) { return entryHtml(a, a.id === openId || l.length === 1 || (q && i === 0)); }).join('') :
            '<p class="hint">' + t('Tiada jawapan untuk itu. Tekan TANYA SOALAN LAIN.', 'No answer for that. Tap TANYA SOALAN LAIN.') + '</p>';
        }
        find.oninput = draw; draw();
        if (openId) { var o = box.querySelector('[data-btq="' + openId + '"]'); if (o) o.scrollIntoView({ block: 'nearest' }); }
        sh.querySelector('#bt-ask').onclick = function () { B.ask(u, est, find.value); };
        sh.querySelector('#bt-rep').onclick = function () { if (EA.reportProblem) EA.reportProblem(u, est); };
        B.mine(sh.querySelector('#bt-mine'));
      });
  };
  // Soalan saya: each typed question and its answer (from the office; with no signal, the ones on this phone)
  B.mine = function (box) {
    if (!box) return;
    var local = EA.local.get('ea.tanya', []);
    function draw(rs) {
      box.innerHTML = rs.length ? '<h3 class="ref-h">' + t('Soalan saya', 'My questions') + '</h3><ul class="ref-list bt-mine">' + rs.map(function (r) {
        return '<li><span>' + esc(r.message) + (r.answer ? '<b class="bt-ans">' + esc(r.answer) + '</b>' : '') + '<small>' + esc(EA.ui.dShort ? EA.ui.dShort(r.at) : r.at) + '</small></span>' + STATE(r) + '</li>';
      }).join('') + '</ul>' : '';
    }
    draw(local);
    if (!navigator.onLine || !EA.sendLink || !EA.sendLink()) return;
    EA.askFull('myReports', {}).then(function (j) {
      if (!j || !j.ok || !document.body.contains(box)) return;
      var rs = (j.reports || []).filter(function (r) { return r.kind === 'tanya'; });
      var ids = rs.map(function (r) { return r.id; });
      draw(rs.concat(local.filter(function (x) { return ids.indexOf(x.id) < 0; })));
    });
  };
  B.ask = function (u, est, start) {
    var scr = (EA.screenName && EA.screenName(location.hash.slice(1))) || '';
    ui().openSheet('<h2 id="sheet-title">' + t('Tanya soalan lain', 'Ask another question') + '</h2>' +
      '<p class="hint">' + t('Jawapan datang dalam app, di Soalan saya (tekan ? di atas).', 'The answer comes in the app, under My questions (tap ? at the top).') + '</p>' +
      '<div class="field"><textarea id="bt-q" class="text-input" rows="4" maxlength="300" placeholder="' + t('cth Kenapa saya tidak boleh simpan kerja semalam?', 'e.g. Why can\'t I save yesterday\'s work?') + '">' + esc(start || '') + '</textarea></div>' +
      '<p class="msg" id="bt-qerr" hidden></p><div class="actions"><button class="btn btn-main" type="button" id="bt-qsend">SEND<small>Hantar</small></button></div>',
      function (sh) {
        sh.querySelector('#bt-qsend').onclick = function () {
          var q = sh.querySelector('#bt-q').value.replace(/\s+/g, ' ').trim();
          if (q.length < 5) { var m = sh.querySelector('#bt-qerr'); m.textContent = t('Tulis sedikit lagi (sekurang-kurangnya 5 huruf).', 'Write a little more (at least 5 letters).'); m.hidden = false; return; }
          var row = EA.save('APP_ERROR', 'EA', est, { where: 'tanya: ' + scr, message: q, stack: '', version: String(EA.VERSION), agent: 'v' + EA.RELEASE + ' · ' + navigator.userAgent.slice(0, 160) });
          var l = EA.local.get('ea.tanya', []); l.unshift({ id: row.id, message: q, at: row.keyed_at, state: '' }); EA.local.set('ea.tanya', l.slice(0, 30));
          ui().closeSheet(); ui().toast(t('Soalan disimpan · dihantar bila ada isyarat', 'Question saved · sent when there is signal'));
          if (navigator.onLine && EA.send) EA.send();
        };
      });
  };

  // ---------- the round ? at the top (C) ----------
  B.topButton = function (u, est) {
    var who = document.querySelector('#top .who');
    if (!who) return;
    var b = document.getElementById('help-btn');
    if (!B.on(est)) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'help-btn'; b.type = 'button'; b.className = 'help-btn'; b.textContent = '?'; who.parentNode.insertBefore(b, who.nextSibling); }
    b.setAttribute('aria-label', t('Bantuan · Soalan & Jawapan', 'Help · Questions & Answers'));
    b.onclick = function () { B.book(EA.currentUser(), EA.currentEstate ? EA.currentEstate() : est); };
  };
})();
