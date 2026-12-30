// Foundation: Rantaian hari · The day chain, Part A (Brief_Rantaian_Hari v1.0, signed by YC Lee 24 Dec 2026 11:40 am; sample
// "E-Book day chain" agreed 30 Dec 2026 10:18 am: "chain ok , red open the work"). Behind Ciri baru "rantaian".
// Each day not finished is one card with its five steps (Chit, Kerja, DN, Tiket, Tutup). A red step carries the name of who
// holds it. For that person the red box opens the work on the right day; everyone else sees who and what, nothing to press.
// Nothing is keyed or saved here. The steps come from EA.dayChain (core/papan.js), the records from the office ('chain').
window.EA = window.EA || {};
(function () {
  var R = EA.rantai = {}, CACHE = 'ea.chain.', ROLES = /^(Staff|Clerk|Manager|HQ|Owner)$/, asking = false, failAt = 0, SHOW = 3, KEEP = 5 * 60000;
  var HASH = { chit: '', work: '/work', dn: '/collect', ticket: '/ticket', close: '/close' };
  var NAME = { chit: ['Chit', 'Chit'], work: ['Kerja', 'Work'], dn: ['DN', 'DN'], ticket: ['Tiket', 'Ticket'], close: ['Tutup', 'Close'] };
  var ACT = { chit: ['Kunci chit pagi', 'Key the morning chit'], work: ['Kunci Kerja', 'Key the Work'], dn: ['Kunci DN', 'Key the DN'], ticket: ['Kunci tiket', 'Key the ticket'], close: ['Tutup hari', 'Close the day'] };
  var ROLE = { Staff: ['Staf bertugas', 'Staff in charge'], Clerk: ['Kerani', 'Clerk'], Office: ['Pejabat', 'The office'] };
  function t(bm, en) { return EA.t(bm, en); }
  function esc(s) { return EA.ui.esc(s); }
  function low(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function add(s, n) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); }
  function rest(s) { return new Date(s + 'T00:00:00').getDay() === 0 || ((EA.lists && EA.lists.holidays) || []).indexOf(s) >= 0; }
  function nextWork(s) { var d = add(s, 1), i = 0; while (rest(d) && i++ < 9) d = add(d, 1); return d; }
  function dm(s) { return Number(s.slice(8)) + '/' + Number(s.slice(5, 7)); }
  function dayName(s) { var n = new Date(s + 'T00:00:00').getDay(); return t(String(EA.ui.dayBm[n]).slice(0, 3), ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][n]) + ' ' + dm(s); }
  function ago(s) { var n = Math.round((new Date(EA.today() + 'T00:00:00') - new Date(s + 'T00:00:00')) / 864e5); return n + t(' hari lalu', n === 1 ? ' day ago' : ' days ago'); }
  function record(e) { return (EA.RECORD_ESTATES || ['KWNN']).indexOf(e) >= 0; }   // Kawananan keeps its days on paper (YC Lee: not in this part)

  R.on = function (u, e) { return !!(u && ROLES.test(u.role) && e && e !== 'SDK' && !record(e) && EA.baru && EA.baru('rantaian', e) && EA.fhOpen && EA.fhOpen(e)); };
  function cached(u, e) { var c = EA.local.get(CACHE + e, null); return c && c.code === u.code && c.data ? c : null; }
  function estates(u, est) { return (EA.papan && EA.papan.estates ? EA.papan.estates(u, est) : [est]).filter(function (e) { return R.on(u, e); }); }

  // What this phone has keyed since the office's answer: a step just done turns green at once, with or without a signal.
  function mine(e, d) {
    var x = Object.assign({}, d), w = EA.local.get('fh.work', []) || [];
    if (!(x.chits || []).length && (EA.local.get('fh.chits2', []) || []).some(function (c) { return c.estate === e && c.date === d.date; })) x.chits = ['here'];
    if (!(x.work || []).length && w.some(function (s) { return x.chits.indexOf(s.chit) >= 0; })) x.work = [1];
    var tk = EA.local.get('fh.tickets', []) || [], col = EA.local.get('fh.collect', []) || [];
    x.lorries = (x.lorries || []).map(function (l) { return !l.ticket && tk.some(function (k) { return k.estate === e && k.trip && k.trip === l.trip; }) ? Object.assign({}, l, { ticket: 1 }) : l; });
    x.wd = (x.wd || []).filter(function (k) { return !col.some(function (s) { return s.estate === e && s.dispatch && !s.dispatch.replacedBy && num(s.dispatch.dn) && num(s.dispatch.dn) === num(k.dn); }); });
    if (x.close !== 'closed' && EA.fh && EA.fh.dayclose && EA.fh.dayclose.isClosed) { try { if (EA.fh.dayclose.isClosed(e, d.date)) x.close = 'closed'; } catch (er) {} }
    return x;
  }
  function num(v) { return String(v == null ? '' : v).replace(/\D/g, '').replace(/^0+/, ''); }

  // Every day with a red step, oldest first: [{ est, date, d, steps, red: [step], who(k) }]. all = today too (the blocked screens).
  R.days = function (u, e, all) {
    var c = R.on(u, e) ? cached(u, e) : null; if (!c) return null;
    var j = c.data, today = EA.today(), list = (j.days || []).slice(), have = {}, i, d;
    list.forEach(function (x) { have[x.date] = 1; });
    // a working day with no chit at all: only the last days a phone may still key, and only once the estate has begun
    for (i = 0; i < ((EA.fh && EA.fh.FIX_DAYS) || 5); i++) { d = add(today, -i); if (!have[d] && !rest(d) && j.first && d > j.first && d >= j.since) list.push({ date: d, chits: [], work: [], lorries: [], tickets: [], wd: [], close: 'open' }); }
    return list.filter(function (x) { return x.date < today || (all && x.date === today); }).map(function (x) {
      x = mine(e, x);
      var s = EA.dayChain(x, x.date, { nextMorning: !!(EA.keraniKerja && EA.keraniKerja(e)), next: nextWork(x.date) });
      return { est: e, date: x.date, d: x, steps: s, red: s.filter(function (q) { return q.st === 'no'; }).map(function (q) { return q.k; }),
        // a past day with no chit and no plan cannot be made on a phone: the office makes the draft
        who: function (k) { return k === 'chit' && x.date < today && !x.plan ? { r: 'Office', n: '' } : (j.who || {})[k] || { r: 'Staff', n: '' }; } };
    }).filter(function (x) { return x.red.length; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  };
  function whoName(w) { return w.n || t((ROLE[w.r] || ROLE.Staff)[0], (ROLE[w.r] || ROLE.Staff)[1]); }
  function holds(u, x, k) { return x.who(k).r === u.role; }
  function myStep(u, x) { return x.red.filter(function (k) { return holds(u, x, k); })[0] || ''; }

  // Can this phone still open that day? '' = yes, or the words that say why not. Never open a different day quietly (1.72, 1.81).
  function cannot(u, x, k) {
    var id = (x.d.chits || [])[0], old = t('Hari ini terlalu lama untuk dikunci di telefon. Minta pejabat.', 'This day is too old to key on the phone. Ask the office.');
    var away = t('Chit hari ini tiada di telefon ini. Minta pejabat.', 'This day\'s chit is not on this phone. Ask the office.');
    if (k === 'work') {
      if (EA.fh.workChitOpen && !EA.fh.workChitOpen({ chit: id, date: x.date, estate: x.est })) return old;
      if (u.role === 'Staff' && EA.fh.estateChits && !EA.fh.estateChits(x.est).some(function (c) { return c.date === x.date; })) return away;
    }
    if (k === 'close' && EA.fh.openDays && !EA.fh.openDays(x.est).some(function (o) { return o.date === x.date; })) return away;
    return '';
  }
  R.go = function (u, x, k) {
    EA.local.set('ea.estate', x.est);
    if (k === 'work') { var c = EA.fh.estateChits ? EA.fh.estateChits(x.est).filter(function (q) { return q.date === x.date; })[0] : null; EA.local.set('fh.workchit', c ? c.chit : (x.d.chits || [''])[0]); }
    if (k === 'close') EA.local.set('fh.daypick', x.date);
    if (k === 'ticket') { var l = (x.d.lorries || []).filter(function (q) { return !q.ticket; })[0]; if (l) EA.local.set('fh.tickGo', { estate: x.est, trip: l.trip }); }
    location.hash = 'field-harvest' + HASH[k];
  };

  function dns(a) { return a.map(function (l) { return 'DN ' + (l.dn || '—'); }).join(', '); }
  function extra(x, k) {
    if (k === 'work' && x.d.wd.length) return dns(x.d.wd) + t(' tidak boleh disimpan sehingga Kerja dikunci', ' cannot be saved until the Work is keyed');
    if (k === 'dn') return dns(x.d.wd) + t(' · tiket sudah ada', ' · the ticket is already in');
    if (k === 'ticket') return dns(x.d.lorries.filter(function (l) { return !l.ticket; }));
    if (k === 'chit' && x.who(k).r === 'Office') return t('Pejabat buat draf chit', 'The office makes a draft chit');
    return '';
  }
  var MARK = { ok: '✓', no: '✗', wait: '○', none: '–' }, SAY = { ok: ['siap', 'done'], no: ['belum', 'missing'], wait: ['menunggu', 'waiting'], none: ['tiada', 'none'] };
  // the name is an <em>, not a <small>: core/lang.js reads <small> in a button as its Bahasa label
  function stepsHtml(u, x, i) {
    return '<div class="rt-ch">' + x.steps.map(function (s) {
      var tap = s.st === 'no' && holds(u, x, s.k) && !cannot(u, x, s.k), tag = tap ? 'button' : 'span';
      return '<' + tag + (tap ? ' type="button" data-rt="' + i + '|' + s.k + '"' : '') + ' class="' + s.st + '"><b aria-hidden="true">' + MARK[s.st] + '</b>' + t(NAME[s.k][0], NAME[s.k][1]) + '<i class="pp-sr"> ' + t(SAY[s.st][0], SAY[s.st][1]) + '</i>' + (s.st === 'no' ? '<em>' + esc(whoName(x.who(s.k))) + '</em>' : '') + '</' + tag + '>';
    }).join('') + '</div>';
  }
  function sayHtml(u, x, i) {
    var m = myStep(u, x), k = m || x.red[0], no = m ? cannot(u, x, m) : '', ex = extra(x, k), a = t(ACT[k][0], ACT[k][1]);
    return '<p>' + (m ? '<b>' + t('Giliran anda', 'Your turn') + ': ' + a + '</b>' : '<b>' + t('Menunggu ', 'Waiting for ') + esc(whoName(x.who(k))) + '</b>: ' + low(a)) + (ex ? '<small>' + esc(ex) + '</small>' : '') + '</p>' +
      (!m ? '' : no ? '<p class="hint">' + no + '</p>' : '<button type="button" class="btn btn-main" data-rt="' + i + '|' + m + '">' + ACT[m][1].toUpperCase() + '<small>' + ACT[m][0].toUpperCase() + '</small></button>');
  }
  function dayHtml(u, x, i, many) {
    return '<div class="rt-day" data-rd="' + x.est + '|' + x.date + '"><div class="rt-top"><b>' + (many ? esc(EA.lists.estateName(x.est)) + ' · ' : '') + esc(dayName(x.date)) + '</b><span>' + ago(x.date) + '</span></div>' + stepsHtml(u, x, i) + sayHtml(u, x, i) + '</div>';
  }
  // The card. The Owner and HQ: one row an estate, its chains one tap away. The others: one card a day, their own turn first.
  R.html = function (u, est, list) {
    var es = estates(u, est), got = es.filter(function (e) { return cached(u, e); }), top = u.role === 'Owner' || u.role === 'HQ', h = '';
    if (!got.length) return '';
    got.forEach(function (e) { R.days(u, e).forEach(function (x) { list.push(x); }); });
    if (top) {
      h = got.map(function (e) {
        var L = list.filter(function (x) { return x.est === e; });
        if (!L.length) return '<div class="rt-day rt-fine"><div class="rt-top"><b>' + esc(EA.lists.estateName(e)) + '</b><span>✓ ' + t('semua siap', 'all finished') + '</span></div></div>';
        var x = L[0], k = x.red[0];
        return '<details class="rt-day" data-re="' + e + '"' + (open[e] ? ' open' : '') + '><summary><span class="rt-top"><b>' + esc(EA.lists.estateName(e)) + '</b><span>' + ago(x.date) + '</span></span>' +
          '<span class="rt-one">' + esc(dayName(x.date)) + ' · <b>' + esc(whoName(x.who(k))) + '</b>: ' + low(t(ACT[k][0], ACT[k][1])) + (L.length > 1 ? ' · +' + (L.length - 1) + t(' hari', L.length > 2 ? ' days' : ' day') : '') + '</span></summary>' +
          L.map(function (y) { return '<div class="rt-in"><b>' + esc(dayName(y.date)) + '</b>' + stepsHtml(u, y, list.indexOf(y)) + (extra(y, y.red[0]) ? '<small>' + esc(extra(y, y.red[0])) + '</small>' : '') + '</div>'; }).join('') + '</details>';
      }).join('');
    } else {
      list.sort(function (a, b) { return (myStep(u, a) ? 0 : 1) - (myStep(u, b) ? 0 : 1) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0); });
      if (!list.length) return '';
      h = list.slice(0, SHOW).map(function (x, i) { return dayHtml(u, x, i, es.length > 1); }).join('');
      if (list.length > SHOW) h += '<details class="rt-more" data-re="+"' + (open['+'] ? ' open' : '') + '><summary>+' + (list.length - SHOW) + t(' hari lagi', ' more') + '</summary>' + list.slice(SHOW).map(function (x, i) { return dayHtml(u, x, i + SHOW, es.length > 1); }).join('') + '</details>';
    }
    return '<section class="rt" aria-labelledby="rt-h"><h2 class="pp-h2" id="rt-h">' + t('Hari belum siap', 'Days not finished') + (top || !list.length ? '' : ' · ' + list.length) + '</h2>' + h + '</section>';
  };
  var open = {};
  R.wire = function (box, u, list) {
    box.querySelectorAll('[data-rt]').forEach(function (b) { b.onclick = function () { var p = b.dataset.rt.split('|'); R.go(u, list[Number(p[0])], p[1]); }; });
    box.querySelectorAll('[data-re]').forEach(function (d) { d.addEventListener('toggle', function () { open[d.dataset.re] = d.open; }); });
  };
  // The old Hari ini (Papan pemuka not on): the same card above Perlu tindakan.
  R.render = function (box, u, est) {
    if (!box) return;
    var list = [], h = u && !(EA.papan && EA.papan.on(u, est)) ? R.html(u, est, list) : '';
    box.innerHTML = h; box.hidden = !h; if (h) R.wire(box, u, list);
  };

  // ---------- no repeat: a late line of a day that stands in the chain is not shown a second time ----------
  // Only the day's own lines go (close, DN, ticket, leave-day plan). A line with its own answer to give (the manager's three buttons,
  // HQ's help) stays, and so does the button for the staff's two questions.
  R.folds = function (u, e, x) {
    var L = R.days(u, e); if (!L || /^(mgr|help|jobok|direct)$/.test(x.go || '')) return false;
    var m = /^(?:OW:)?(TH|TO|DN|WD|PL|SP):(.+)$/.exec(String(x.id)); if (!m) return false;
    if (m[1] === 'TH' && cached(u, e).data.days.some(function (q) { return q.date === m[2] && q.close === 'closed'; })) return true;   // the office has its close already (keyed on another phone)
    return L.some(function (q) {
      if (m[1] === 'TH' || m[1] === 'TO') return m[2] === q.date;
      if (m[1] === 'DN') return q.d.lorries.some(function (l) { return !l.ticket && l.trip === m[2]; });
      if (m[1] === 'WD') return q.d.wd.some(function (k) { return k.no === m[2]; });
      return q.d.plan === m[2];
    });
  };
  // Days in which this person holds a red step.
  R.mine = function (u, est) { return [].concat.apply([], estates(u, est).map(function (e) { return R.days(u, e) || []; })).filter(function (x) { return myStep(u, x); }); };
  // For the Owner's cards by person: [{ role, date, k }] of one estate.
  R.held = function (u, e) { return [].concat.apply([], (R.days(u, e) || []).map(function (x) { return x.red.map(function (k) { return { role: x.who(k).r, date: x.date, day: dm(x.date), k: k, bm: ACT[k][0] + ' ' + dm(x.date), en: ACT[k][1] + ' ' + dm(x.date) }; }); })); };

  // ---------- a blocked screen says why: the step, the day, the person ----------
  var BEFORE = { work: ['chit'], collect: ['chit', 'work'], ticket: ['chit', 'work', 'dn'] };
  R.blockHtml = function (u, e, screen) {
    var L = R.days(u, e, true) || [], S = [];
    L.forEach(function (x) { var k = x.red.filter(function (q) { return (BEFORE[screen] || []).indexOf(q) >= 0; })[0]; if (k) S.push([x, k]); });
    if (!S.length) return '';
    return '<section class="card rt-block">' + S.slice(-3).map(function (s) {
      var x = s[0], k = s[1], me = holds(u, x, k), no = me ? cannot(u, x, k) : '', w = whoName(x.who(k));
      return '<div><b>' + (k === 'chit' ? 'Chit ' + dm(x.date) + t(' belum dibuat', ' is not made') : k === 'work' ? t('Kerja ' + dm(x.date) + ' belum dikunci', 'Work of ' + dm(x.date) + ' is not keyed') : t(dns(x.d.wd) + ' belum dikunci', dns(x.d.wd) + ' is not keyed')) + ' · ' + esc(w) + '</b>' +
        '<small>' + (screen === 'collect' ? t('Tandan hari itu belum ada, jadi DN hari itu belum boleh dibuat.', 'That day\'s bunches are not in yet, so its DN cannot be made.') : screen === 'work' ? t('Kerja hari itu dibuka selepas chit ada.', 'That day\'s work opens once the chit is in.') : t('Lori hari itu belum boleh dipadankan dengan tiket.', 'That day\'s lorry cannot be matched to a ticket yet.')) +
        (me ? '' : ' ' + t('Giliran ' + w + '. Anda tidak perlu buat apa-apa.', 'It is ' + w + '\'s turn. There is nothing for you to do.')) + '</small>' +
        (!me ? '' : no ? '<small>' + no + '</small>' : '<button type="button" class="btn btn-main" data-rb="' + x.est + '|' + x.date + '|' + k + '">' + ACT[k][1].toUpperCase() + ' ' + dm(x.date) + '<small>' + ACT[k][0].toUpperCase() + ' ' + dm(x.date) + '</small></button>') + '</div>';
    }).join('') + '</section>';
  };
  // one listener for every screen: the screens draw themselves again and again
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-rb]') : null, u = b && EA.currentUser(); if (!u) return;
    var p = b.dataset.rb.split('|'), x = (R.days(u, p[0], true) || []).filter(function (q) { return q.date === p[1]; })[0];
    if (x) R.go(u, x, p[2]);
  });

  // Ask the office, one estate at a time, at most every 5 minutes. A refusal (or an office without it yet) waits a minute: nothing changes.
  R.peek = function (u, est) {
    if (asking || Date.now() - failAt < 60000 || !u || !EA.sendLink() || !navigator.onLine) return;
    var e = estates(u, est).filter(function (q) { var c = cached(u, q); return !c || Date.now() - c.at > KEEP; })[0];
    if (!e) return;
    asking = true;
    EA.askFull('chain', { estate: e }).then(function (j) {
      asking = false;
      if (!(j && j.ok && j.days && j.who)) { failAt = Date.now(); return; }
      EA.local.set(CACHE + e, { at: Date.now(), code: u.code, data: j });
      if (!location.hash && EA.renderHome) EA.renderHome(); else R.peek(u, est);
    }, function () { asking = false; failAt = Date.now(); });
  };
})();
