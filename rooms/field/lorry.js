// Field & Harvest: Minta lori · Request a lorry (Brief_Rekod_Lori v1.2, Part D; signed by YC Lee 29 Dec 2026 11:27 am; sample
// "E-Book lorry sample" agreed 11:42 am). Sugut only, behind Ciri baru "Minta lori" (mintalori).
// - The staff taps MINTA LORI under the "panggil lori" line on Hari ini, or on Ke ramp & lori: today or tomorrow. The time he taps
//   and the tonnes on the ramp are kept, with no signal too (it goes by itself later, with the time he tapped).
// - The Pengurus answers from Perlu tindakan: LORI DATANG with the time, or TIDAK BOLEH with why. A new answer replaces the old one.
// - The first DN keyed after it closes the request. One open request at a time. A DN needs no request.
// Also here, once for both screens (Rule 5): the clock value of the DN's and the ticket's time boxes (Part B, "lorimasa").
window.EA = window.EA || {};
(function () {
  function esc(s) { return EA.ui.esc(s); }
  function T(a, b) { return EA.t(a, b); }
  function p2(n) { return String(n).padStart(2, '0'); }
  var WHY = [['Lori di ladang lain', 'At another estate'], ['Lori rosak', 'Breakdown'], ['Jalan rosak', 'Bad road'], ['Kilang tutup', 'Mill closed']];
  var L = EA.lorry = { EST: ['SSGT'] };
  // ---------- times (Part B) ----------
  L.timesOn = function (est) { return !!(EA.baru && EA.baru('lorimasa', est)); };
  L.t12 = function (v) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); if (!m) return ''; var h = Number(m[1]); return (h % 12 || 12) + '.' + m[2] + (h < 12 ? ' AM' : ' PM'); };
  // An old ticket's "15.34" as a clock value. "5.15" may be morning or evening: never guessed, the box stays empty.
  L.clock = function (v) {
    var s = String(v || '').trim(), m = /^(\d{1,2})[.:](\d{1,2})$/.exec(s); if (!m) return '';
    var h = Number(m[1]), mi = Number(m[2].length < 2 ? m[2] + '0' : m[2]); if (h > 23 || mi > 59) return '';
    return s.indexOf(':') > 0 || h >= 13 ? p2(h) + ':' + p2(mi) : '';
  };
  L.box = function (id, bm, en, val, hint) {
    return '<div class="field"><label for="' + id + '"><span class="bm">' + esc(bm) + '</span><span class="en">' + esc(en) + '</span></label><input id="' + id + '" type="time" class="text-input" value="' + esc(L.clock(val)) + '">' + (hint ? '<p class="hint">' + hint + '</p>' : '') + '</div>';
  };
  // ---------- the request ----------
  L.on = function (est) { return L.EST.indexOf(est) >= 0 && !!(EA.baru && EA.baru('mintalori', est)); };
  function key(est) { return 'fh.lorry.' + est + (EA.practice && EA.practice() ? '.L' : ''); }
  // The office's answer came with the ramp check or the to-do list.
  L.take = function (est, o) { if (o && o.est === est) EA.local.set(key(est), { at: Date.now(), req: o.req || null }); };
  function known(est) { return EA.local.get(key(est), null); }
  function num6(id) { var m = /-(\d{6})-/.exec(String(id)); return m ? Number(m[1]) : 0; }
  function after(a, b) { var x = a.at, y = String(b.keyed_at).slice(0, 16); return x !== y ? y > x : num6(b.id) > num6(a.ref) || String(b.phone) !== String(a.phone || b.phone); }
  // The last request as this phone knows it: the office's answer with this phone's own unsent rows laid on top.
  L.state = function (est) {
    var c = known(est), s = c && c.req ? Object.assign({}, c.req) : null, me = EA.currentUser() || {}, pr = !!(EA.practice && EA.practice());
    (EA.local.get('ea.queue', []) || []).forEach(function (it) {
      var r = it && it.row; if (!r || r.estate !== est || !!it.pr !== pr) return;
      if (it.tab === 'FH_LORRYREQ' && r.kind === 'ask') s = { ref: r.id, at: r.keyed_at, by: me.name, n: Number(r.bunches) || 0, mt: Number(r.mt) || 0, day: r.day, st: 'ask', wait: true, phone: r.phone };
      else if (it.tab === 'FH_LORRYREQ' && s && r.ref === s.ref) { s.st = r.kind; s.ansAt = r.keyed_at; s.ansBy = me.name; s.arrive = r.arrive; s.reason = r.reason; }
      else if (it.tab === 'FH_DISPATCH' && s && (s.st === 'ask' || s.st === 'yes') && !r.replaces && Number(r.bunches) > 0 && after(s, r)) { s.st = 'done'; s.dn = r.dn_no; s.out = r.time_out || ''; s.doneAt = r.keyed_at; }
    });
    if (s && (s.st === 'ask' || s.st === 'yes')) { var d = new Date(s.day + 'T00:00:00'); d.setDate(d.getDate() + 2); if (EA.today() > d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())) s.st = 'old'; }
    return s;
  };
  function tomorrow() { return EA.dayAgo(-1); }
  function dayTxt(d) { return d === EA.today() ? T('hari ini', 'today') : d === tomorrow() ? T('esok', 'tomorrow') : EA.ui.dShort(d); }
  function when(at) { return (String(at).slice(0, 10) === EA.today() ? '' : EA.ui.dShort(String(at).slice(0, 10)) + ' ') + L.t12(String(at).slice(11, 16)); }
  function ramp(est) {
    // the to-do line's own figures when they are newer than the last ramp check on this phone
    var c = EA.local.get('ea.todo.' + est, null), x = c && (c.items || []).find(function (i) { return /^RP:/.test(i.id) && i.rb; });
    var b = EA.fh && EA.fh.getBacklog ? EA.fh.getBacklog(est) : null, n = b && b.ramp ? Number(b.ramp.bunches) || 0 : 0, a = b && b.tonnage && EA.fh.abwOf ? EA.fh.abwOf(b.tonnage) : 0;
    var bAt = b && b.at ? new Date(String(b.at).replace(' ', 'T') + ':00').getTime() : 0;
    if (x && c.at > bAt + 60000) return { n: Number(x.rb) || 0, mt: Number(x.rt) || 0 };
    return { n: n, mt: n && a ? Math.round(n * a / 100) / 10 : 0 };
  }
  function tan(s) { return s.mt ? '~' + Number(s.mt).toFixed(1) + T(' tan di ramp', ' t on the ramp') : s.n ? s.n + T(' tandan di ramp', ' bunches on the ramp') : ''; }
  var pick = {};
  // The staff's box: ask, or what became of the request.
  L.cardHtml = function (est) {
    var s = L.state(est), h = '', today = EA.today(), live = s && (s.st === 'ask' || s.st === 'yes'), show = s && (live || (s.st === 'no' && String(s.ansAt).slice(0, 10) === today) || (s.st === 'done' && String(s.doneAt).slice(0, 10) === today));
    if (show) h += '<div class="lrq-l"><b>' + T('Lori diminta ', 'Lorry requested ') + when(s.at) + ' · ' + T('untuk ', 'for ') + dayTxt(s.day) + '</b><small>' + tan(s) + (s.wait ? ' · ' + T('disimpan dalam telefon, dihantar bila ada talian', 'saved in the phone, sent when there is a line') : '') + '</small></div>';
    if (show && s.st === 'ask') h += '<div class="lrq-l"><small>' + T('Menunggu jawapan Pengurus', 'Waiting for the manager') + '</small></div>';
    if (show && s.arrive && (s.st === 'yes' || s.st === 'done')) h += '<div class="lrq-l ok"><b>' + T('Lori datang ', 'Lorry coming ') + L.t12(s.arrive) + '</b><small>' + T('Dijawab ', 'Answered by ') + esc(s.ansBy) + ' ' + when(s.ansAt) + '</small></div>';
    if (show && s.st === 'no') h += '<div class="lrq-l bad"><b>' + T('Tidak boleh', 'Cannot') + ' · ' + whyTxt(s.reason) + '</b><small>' + T('Dijawab ', 'Answered by ') + esc(s.ansBy) + ' ' + when(s.ansAt) + '</small></div>';
    if (show && s.st === 'done') h += '<div class="lrq-l ok"><b>DN ' + esc(s.dn || '—') + (s.out ? ' · ' + T('lori keluar ', 'lorry left ') + L.t12(s.out) : '') + '</b><small>' + T('Permintaan ditutup sendiri', 'The request closed by itself') + '</small></div>';
    if (!live) {
      var d = pick[est] || 't', re = show && s.st === 'no';
      h += '<div class="lrq-q">' + T('Lori perlu bila?', 'When is the lorry needed?') + '</div><div class="sv-seg" style="grid-template-columns:1fr 1fr">' + [['t', T('Hari ini', 'Today')], ['m', T('Esok', 'Tomorrow')]].map(function (x) { return '<button type="button" data-lrd="' + x[0] + '" aria-pressed="' + (d === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<button type="button" class="btn btn-main" data-lrask="1">' + (re ? 'REQUEST AGAIN<small>MINTA SEMULA</small>' : 'REQUEST LORRY<small>MINTA LORI</small>') + '</button>';
    }
    return '<section class="card lrq" data-lr="' + esc(est) + '">' + h + '</section>';
  };
  function whyTxt(w) { var x = WHY.find(function (y) { return y[0] === w; }); return x ? T(x[0], x[1]) : esc(w || ''); }
  L.wire = function (root, est, redraw) {
    root.querySelectorAll('[data-lr="' + est + '"]').forEach(function (box) {
      box.onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.lrd) { pick[est] = b.dataset.lrd; redraw(); return; }
        if (!b.dataset.lrask) return;
        var s = L.state(est); if (s && (s.st === 'ask' || s.st === 'yes')) { redraw(); return; }   // asked meanwhile
        var r = ramp(est);
        try { EA.save('FH_LORRYREQ', 'FH', est, { kind: 'ask', ref: '', bunches: r.n || '', mt: r.mt || '', day: pick[est] === 'm' ? tomorrow() : EA.today() }); }
        catch (x) { EA.ui.toast(T('Tidak dapat simpan: ', 'Could not save: ') + x.message, 'bad'); return; }
        pick[est] = 't'; EA.ui.toast(T('Lori diminta. Pengurus akan nampak.', 'Lorry requested. The manager will see it.')); redraw(); push(est, redraw);
      };
    });
  };
  // Send now if there is a line, then ask the office how it stands.
  async function push(est, redraw) {
    if (!navigator.onLine || !EA.sendLink()) return;
    try { await EA.send(); if (EA.fh && EA.fh.refreshBacklog) await EA.fh.refreshBacklog(est); } catch (e) {}
    redraw();
  }
  // ---------- the Pengurus answers ----------
  L.answerSheet = function (u, est, x) {
    var q = x.lorry, nm = EA.lists.estateName ? EA.lists.estateName(q.est) : q.est, why = q.reason || '';
    EA.ui.openSheet('<h2 id="sheet-title">' + esc(nm) + T(' minta lori', ' asks for a lorry') + '</h2><p><b>' + tan(q) + '</b></p><p class="hint">' + esc(q.by) + ' · ' + when(q.at) + ' · ' + T('untuk ', 'for ') + dayTxt(q.day) + '</p>' +
      '<div class="field"><label for="lr-t">' + T('Lori sampai pukul', 'The lorry arrives at') + '</label><input id="lr-t" type="time" class="text-input" value="' + esc(q.arrive || '') + '"></div><button type="button" class="btn btn-main" id="lr-yes">LORRY COMING<small>LORI DATANG</small></button>' +
      '<div class="field"><label>' + T('Sebab, jika tidak boleh', 'Why, if it cannot') + '</label><div class="sv-chips" id="lr-why">' + WHY.map(function (w) { return '<button type="button" data-w="' + w[0] + '" aria-pressed="' + (why === w[0]) + '">' + T(w[0], w[1]) + '</button>'; }).join('') + '</div></div><button type="button" class="btn btn-ghost" id="lr-no">CANNOT<small>TIDAK BOLEH</small></button>' +
      '<p class="msg" id="lr-err" role="alert" hidden></p><div class="actions"><button class="btn btn-ghost btn-back" type="button" id="lr-back">‹ BACK<small>‹ BALIK</small></button></div>',
      function (s) {
        var err = function (t) { var m = s.querySelector('#lr-err'); m.textContent = t; m.hidden = false; };
        s.querySelector('#lr-back').onclick = EA.ui.closeSheet;
        s.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { why = b.dataset.w; s.querySelectorAll('[data-w]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); }; });
        function save(f, say) {
          try { EA.save('FH_LORRYREQ', 'FH', q.est, Object.assign({ ref: q.ref, bunches: '', mt: '', day: q.day, arrive: '', reason: '' }, f)); } catch (e) { return err(e.message); }
          EA.ui.closeSheet(); EA.ui.toast(say); if (EA.renderHome) EA.renderHome();
          if (navigator.onLine && EA.sendLink()) EA.send().then(function () { return EA.askFull('todo', { estate: est }); }).then(function (j) { if (j && j.ok && EA.todoKeep) EA.todoKeep(u, est, j); }).catch(function () {});
        }
        s.querySelector('#lr-yes').onclick = function () { var t = s.querySelector('#lr-t').value; if (!/^\d{2}:\d{2}$/.test(t)) return err(T('Isi pukul berapa lori sampai.', 'Key the time the lorry arrives.')); save({ kind: 'yes', arrive: t }, T('Dijawab: lori datang ', 'Answered: lorry coming ') + L.t12(t)); };
        s.querySelector('#lr-no').onclick = function () { if (!why) return err(T('Pilih sebab.', 'Pick why.')); save({ kind: 'no', reason: why }, T('Dijawab: tidak boleh', 'Answered: cannot')); };
      });
  };
  // A request answered on this phone and not sent yet: the line says so at once.
  L.fold = function (items) {
    var q = EA.local.get('ea.queue', []) || [];
    return items.map(function (x) {
      if (x.go !== 'lorry' || !x.lorry) return x;
      var a = q.filter(function (it) { return it && it.tab === 'FH_LORRYREQ' && it.row.ref === x.lorry.ref; }).pop(); if (!a) return x;
      if (a.row.kind === 'no') return null;
      return Object.assign({}, x, { p: 4, bm: x.bm.replace(/ (minta|· lori).*$/, '') + ' · lori datang ' + a.row.arrive, en: x.en.replace(/ (asks|· lorry).*$/, '') + ' · lorry coming ' + a.row.arrive, lorry: Object.assign({}, x.lorry, { st: 'yes', arrive: a.row.arrive }) });
    }).filter(Boolean);
  };
})();
