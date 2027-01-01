// Fleet: Servis kenderaan · Vehicle service and status, Part A core (1.144). Brief_Servis_Kenderaan v1.0, signed by YC Lee
// 25 Dec 2026 11:27 am ("Send and sign"); sample "E-Book service key-in". It is the Service part of Fleet stage 2, pulled forward.
// - Three hands: the Penjaga kenderaan keys a service, the weekly meter and the status when it changes; Liew confirms a
//   service or sends it back with a note; the one who keyed never confirms. The office decides all of it (svcErr_).
// - A service is due by the meter or by the months, whichever comes first: Belum, Hampir (amber), Sampai masa (red).
// - Where the estate keys the machine day and the meter in the chit and Kerja (switch Jentera), status and meter are read
//   from there and never keyed again (Rule 3). Nothing is deleted: a service sent back is keyed again as a new record.
// - Behind Ciri baru "Servis kenderaan" (servis), per estate. In Latihan anyone may try both hands, with made-up machines.
// - Photos: taken with the camera and counted on the record. The picture itself is not sent to the office yet (the photo
//   part of "Lapor masalah" is not in this version); it comes with that part.
// - Second half of Part A: the auditor (Juruaudit servis) picks 5 services at random and marks each right or an issue, on her
//   own record; the Owner sees only late services and breakdowns over 3 days, and the five ticks before an estate's switch
//   goes on; Monday's reminder stands until every meter of the week is in. Not here: Part B (calendar, report).
// 1.156 (YC Lee 30 Dec 2026): Liew's and the Owner's view is one page of boxes, then estates, then machines (kotak,
//   machineL below). The keeper's view is as before.
(function () {
  window.EA = window.EA || {};
  EA.roomViews = EA.roomViews || {};
  var el, ctx, who = '', tab = 0, open = '', sub = 0, pick = '', form = {}, mt = {}, cm = 0, toast = '', busy = '', askedAt = {}, bad = {};
  var lv = { box: '', est: '', q: '', fe: '', fk: '' }, mg = '';   // 1.156: where Liew stands in his boxes, and the button on the machine page
  var ST = { W: ['Kerja', 'Working', 'ok'], S: ['Simpanan', 'Standby', ''], B: ['Rosak', 'Breakdown', 'bad'], N: ['Tiada pemandu', 'No driver', ''], X: ['Tiada status', 'No status', ''] };
  var WHY = [['Enjin', 'Engine'], ['Hidraulik', 'Hydraulic'], ['Tayar', 'Tyre'], ['Elektrik', 'Electrical'], ['Lain-lain', 'Other']];
  var KIND = { tractor: ['Traktor', 'Tractor'], excavator: ['Excavator', 'Excavator'], mini: ['Mini excavator', 'Mini excavator'], backhoe: ['Backhoe', 'Backhoe'], lorry: ['Lori', 'Lorry'], pickup: ['Pacuan', 'Pickup'], genset: ['Genset', 'Genset'] };
  var MB = 'Januari Februari Mac April Mei Jun Julai Ogos September Oktober November Disember'.split(' '), ME = 'January February March April May June July August September October November December'.split(' ');
  function sv(p) { return '<svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var IC = { tractor: sv('<circle cx="21.5" cy="21" r="6"/><circle cx="21.5" cy="21" r="1.6"/><circle cx="7" cy="23.5" r="3.5"/><path d="M15.5 20.5H10.6M4 20V15h9v-5h9l2 5.4M13 15v4M8 15v-4"/>'),
    excavator: sv('<rect x="3" y="23" width="17" height="5" rx="2.5"/><path d="M6 23v-4h11v4M9 19v-6h6l2 6M15 14l8-9 4 8M27 13l-1 5h-4l2-5"/>'),
    backhoe: sv('<circle cx="11" cy="24" r="3"/><circle cx="21" cy="23" r="4"/><path d="M14 24h3M9 21v-5h6v-5h6l1.5 8M9 18H5l-2 4h4l2-2M22 12l5-4 2 7-3 3"/>'),
    lorry: sv('<circle cx="9" cy="24" r="3"/><circle cx="23" cy="24" r="3"/><path d="M12 24h8M3 21V11h15v10M18 14h6l4 5v5h-2M3 24h3"/>'),
    genset: sv('<rect x="4" y="9" width="24" height="14" rx="2"/><path d="M7 27h18M9 23v4M23 23v4M17 11l-4 6h5l-3 5M8 13h2M8 16h2M23 13h1"/>') };
  IC.mini = IC.excavator; IC.pickup = IC.lorry;
  function esc(s) { return EA.ui.esc(s); }
  function T(a, b) { return EA.t(a, b); }
  function num(n) { return Number(n).toLocaleString('en'); }
  function p2(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function dAdd(s, n) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); }
  function mAdd(s, n) { var p = s.split('-'), y = Number(p[0]), m = Number(p[1]) - 1 + n, last = new Date(y, m + 1, 0).getDate(); return iso(new Date(y, m, Math.min(Number(p[2]), last))); }
  function dDiff(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }
  function dmy(s) { s = String(s || ''); return s ? Number(s.slice(8, 10)) + '/' + Number(s.slice(5, 7)) + '/' + s.slice(2, 4) : ''; }
  function kd(u) { var k = KIND[u.kind] || [u.kind, u.kind]; return T(k[0], k[1]); }
  function ico(u) { return '<span class="sv-ico">' + (IC[u.kind] || IC.tractor) + '</span>'; }
  function unitName(u) { return u.unit === 'km' ? 'km' : T('jam', 'hours'); }
  function today() { return EA.today(); }

  // Who is what. The office answers it too (keeper / liew); the switches let the tile show with no signal.
  EA.svcKeeper = function (u) { u = u || EA.currentUser(); return !!u && ((EA.switches().svcKeeper) || []).indexOf(u.code) >= 0; };
  EA.svcLiew = function (u) { u = u || EA.currentUser(); return !!u && ((EA.switches().svcLiew) || []).indexOf(u.code) >= 0; };
  EA.svcSees = function (u, est) {
    u = u || EA.currentUser();
    if (!u || !EA.baru || !EA.baru('servis', est)) return false;
    return u.role === 'Owner' || !!(EA.practice && EA.practice()) || EA.svcKeeper(u) || EA.svcLiew(u) || EA.svcAudit(u) || EA.svcView(u);
  };
  EA.svcAudit = function (u) { u = u || EA.currentUser(); return !!u && ((EA.switches().svcAudit) || []).indexOf(u.code) >= 0; };
  // The one who looks on (YC Lee 30 Dec 2026, 7:49 pm: "Asistant need to knw his staff doing the job"; Liew stays the final confirmer).
  EA.svcView = function (u) { u = u || EA.currentUser(); return !!u && ((EA.switches().svcView) || []).indexOf(u.code) >= 0; };
  function both(u) { return u.role === 'Owner' || !!(EA.practice && EA.practice()) || (EA.svcKeeper(u) && EA.svcLiew(u)); }
  function canKey(u) { return u.role === 'Owner' || !!(EA.practice && EA.practice()) || EA.svcKeeper(u); }
  function canConf(u) { return u.role === 'Owner' || !!(EA.practice && EA.practice()) || EA.svcLiew(u); }
  function canAud(u) { return u.role === 'Owner' || !!(EA.practice && EA.practice()) || EA.svcAudit(u); }
  function view() { var u = ctx.user; if (both(u)) return who || (u.role !== 'Owner' && EA.svcLiew(u) ? 'L' : 'P'); return canKey(u) ? 'P' : EA.svcAudit(u) ? 'A' : EA.svcLiew(u) ? 'L' : EA.svcView(u) ? 'V' : 'L'; }
  function wide() { return view() !== 'P' && view() !== 'V'; }   // Liew, the auditor and the Owner see every estate

  function key(e, all) { return 'fl.servis.' + e + (all ? '.all' : ''); }
  // What is left before the next service, and the stage, from the same rule as the office.
  function calc(u, t) {
    var soon = u.unit === 'km' ? 1000 : 80;
    u.left = u.bad || !u.ivm ? null : u.last.meter + u.ivm - u.cur;
    u.dueOn = u.last.date && u.ivmo ? mAdd(u.last.date, u.ivmo) : '';
    u.days = u.dueOn ? dDiff(t, u.dueOn) : null;
    u.stage = u.open ? 'wait' : (u.left !== null && u.left <= 0) || (u.days !== null && u.days <= 0) ? 'due' : (u.left !== null && u.left <= soon) || (u.days !== null && u.days <= 14) ? 'soon' : 'none';
  }
  // One record laid on an answer: the screen shows it at once; the office's own answer follows.
  function lay(a, tabName, r, me) {
    var it = { tab: tabName };
      var u = a.units.find(function (x) { return x.est === r.estate && x.reg === r.reg_no; }); if (!u) return;
      if (it.tab === 'FL_SVC') {
        if (u.svc.some(function (s) { return s.id === r.id; })) return;
        u.svc.unshift({ id: r.id, date: r.date, type: r.type, meter: Number(r.meter) || 0, bad: r.meter_bad === 'Y', items: String(r.items).split('|').filter(String), by: me.name, code: me.code, at: r.keyed_at, done: r.done_by, photos: r.photos, note: r.note, chk: null, q: 1 });
        u.open = r.id; u.back = null; u.last = { date: r.date, meter: r.meter_bad === 'Y' ? u.last.meter : Number(r.meter), type: r.type }; if (r.meter_bad === 'Y') u.bad = true; else { u.bad = false; u.cur = Math.max(u.cur, Number(r.meter)); }
      } else if (it.tab === 'FL_SVCCHK') {
        var s = u.svc.find(function (x) { return x.id === r.svc_id; }); if (!s || s.chk) return;
        s.chk = { r: r.result, note: r.note, by: me.name, at: r.keyed_at }; u.open = '';
        if (r.result === 'back') u.back = { note: r.note, by: me.name, at: r.keyed_at };
      } else if (it.tab === 'FL_AUDIT') {
        var sa = u.svc.find(function (x) { return x.id === r.svc_id; }); if (sa) sa.aud = { r: r.result, note: r.note, by: me.name, at: r.keyed_at };
      } else if (it.tab === 'FL_METER') { u.cur = Math.max(u.cur, Number(r.meter) || 0); u.week = true; }
      else if (it.tab === 'FL_REPAIR') {
        var b0 = u.bd[0]; if (!b0 || b0.to || !b0.rp || b0.rp.some(function (x) { return x.id === r.id; })) return;
        if (r.undo_of) { if (b0.rp.length && b0.rp[b0.rp.length - 1].id === r.undo_of) b0.rp.pop(); }
        else b0.rp.push({ id: r.id, k: r.step, d: r.date, n: r.note || '', r: r.ready || '', by: me.name });
      } else if (it.tab === 'FL_STATUS') {
        if (u.st.st === 'B' && r.state !== 'B' && u.bd[0] && !u.bd[0].to) { u.bd[0].to = r.date; u.bd[0].days = Math.max(1, dDiff(u.bd[0].from, r.date)); }
        if (r.state === 'B' && u.st.st !== 'B') u.bd.unshift({ id: r.id, key: r.id, rp: [], from: r.date, to: '', why: r.why, days: dDiff(r.date, a.today) + 1 });
        if (u.st.st !== r.state) u.st = { st: r.state, since: r.date, why: r.why, days: dDiff(r.date, a.today) + 1 };
      }
  }
  function bk(a) { return !!(a && a.rp && EA.baiki && EA.baiki.on(ctx.user, ctx.estate)); }   // Peringkat baik pulih: the switch, and an office that knows it
  // The office's answer, with this phone's own records that are still waiting to be sent laid on top.
  function data() {
    var all = wide(), a = EA.local.get(key(ctx.estate, all), null); if (!a || !a.units) return null;
    a = JSON.parse(JSON.stringify(a)); a.today = today();
    var me = EA.currentUser() || {};
    (EA.local.get('ea.queue', []) || []).forEach(function (it) {
      var r = it && it.row; if (!r || !!it.pr !== !!EA.practice() || !/^FL_/.test(it.tab)) return;
      lay(a, it.tab, r, me);
    });
    a.units.forEach(function (u) { calc(u, a.today); });
    return a;
  }
  function waiting() { return (EA.local.get('ea.queue', []) || []).filter(function (it) { return it && /^FL_/.test(it.tab) && !!it.pr === !!EA.practice(); }).length; }
  function late(u) { return u.stage === 'due'; }
  function fromChit(u) { return u.src === 'chit'; }                                            // its status is keyed in the chit
  function fromKerja(u) { return u.msrc === undefined ? fromChit(u) : u.msrc === 'kerja'; }    // its meter is keyed in Kerja (backhoe, excavator)
  // X: nobody has keyed a status for it yet. It is never counted as working (YC Lee 30 Dec 2026).
  function stOf(u) { return ST[u.st.st] ? u.st.st : 'X'; }
  function dueText(u) {
    if (u.stage === 'wait') return T('sudah dikunci · menunggu Liew', 'keyed · waiting for Liew');
    if (u.left !== null && u.left <= 0) return '<b class="sv-red">' + T('Sampai masa · ', 'Due · ') + num(u.cur - u.last.meter) + ' ' + unitName(u) + T(' sejak servis', ' since service') + '</b>';
    if (u.days !== null && u.days <= 0) return '<b class="sv-red">' + T('Sampai masa · ' + u.ivmo + ' bulan sudah cukup', 'Due · ' + u.ivmo + ' months are up') + '</b>';
    return (u.left === null ? T('Meter rosak · ', 'Meter broken · ') : T('lagi ', '') + num(u.left) + ' ' + unitName(u) + T(' atau ', ' or ')) + (u.days === null ? '' : u.days + T(' hari', ' days')) + (u.left === null ? '' : T('', ' left'));
  }
  function pill(u) {
    var s = u.svc[0];
    if (u.back && !u.open) return ['bad', T('Dipulangkan', 'Sent back')];
    if (u.stage === 'wait') return ['', T('Tunggu Liew', 'Waiting for Liew')];
    if (u.stage === 'due') return ['bad', T('Sampai masa', 'Due')];
    if (u.stage === 'soon') return ['', T('Hampir', 'Nearly due')];
    return [s && s.chk && s.chk.r === 'ok' && dDiff(s.date, today()) < 31 ? 'ok' : 'gy', s && s.chk && s.chk.r === 'ok' && dDiff(s.date, today()) < 31 ? T('Disahkan', 'Confirmed') : T('Belum', 'Not yet')];
  }
  // 1.146: the pictures kept for one record. Filled after the page is drawn: first what still waits in this phone, then what the office keeps.
  function picBox(est, ref, n) { return ref && n > 0 && EA.foto ? '<div class="sv-pics" data-pics="' + esc(est + '|' + ref) + '" data-n="' + n + '"><small class="sv-mut">' + T('Memuat gambar…', 'Loading the photos…') + '</small></div>' : ''; }
  function picHtml(list, wait) { return list.map(function (x) { return x.data ? '<button type="button" class="sv-pic" data-big="1"><img alt="' + T('Gambar ', 'Photo ') + x.n + '" src="data:image/jpeg;base64,' + x.data + '">' + (wait ? '<small class="sv-amb">' + T('menunggu dihantar', 'waiting to be sent') + '</small>' : '') + '</button>' : ''; }).join(''); }
  function loadPics() {
    if (!EA.foto || !el) return;
    Array.prototype.forEach.call(el.querySelectorAll('[data-pics]'), function (box) {
      if (box.dataset.done) return; box.dataset.done = '1';
      var k = box.dataset.pics.split('|'), est = k[0], ref = k[1], want = Number(box.dataset.n) || 0;
      EA.foto.local(ref).then(function (loc) {
        if (loc.length) box.innerHTML = picHtml(loc, true);
        return EA.foto.get(est, ref).then(function (got) {
          if (!document.body.contains(box)) return;
          var have = (got || []).filter(function (x) { return x.data; }), ns = have.map(function (x) { return x.n; }), rest = loc.filter(function (x) { return ns.indexOf(x.n) < 0; });
          var h = picHtml(have, false) + picHtml(rest, true), miss = want - have.length - rest.length;
          if (!got && !loc.length) h = '<small class="sv-mut">' + T('Perlu talian untuk lihat gambar.', 'A line is needed to see the photos.') + '</small>';
          else if (miss > 0) h += '<small class="sv-mut">' + (have.length + rest.length ? miss + T(' gambar belum sampai.', ' photos have not arrived yet.') : T('Gambar belum sampai ke E-Book.', 'The photos have not reached E-Book yet.')) + '</small>';
          box.innerHTML = h;
        });
      }).catch(function () {});
    });
  }
  function typeNow(u) { var s = u.open && u.svc.find(function (x) { return x.id === u.open; }); return s ? s.type : u.next; }   // the service that waits, else the next one
  function typeName(t, big) { return t === 'major' ? (big ? T('servis BESAR', 'MAJOR service') : T('BESAR', 'MAJOR')) : (big ? T('servis kecil', 'minor service') : T('Kecil', 'Minor')); }
  function row(u, L) {
    var p = pill(u);
    return '<button type="button" class="sv-row" data-o="' + esc(u.est + '|' + u.reg) + '">' + ico(u) + '<span><b>' + esc(u.reg) + '</b><small>' + esc(kd(u)) + ' · ' + (L ? esc(nm(u.est)) + ' · ' : '') + typeName(typeNow(u), true) + '</small><small>' + dueText(u) + '</small></span><span class="sv-p ' + p[0] + '">' + esc(p[1]) + '</span></button>';
  }
  function nm(code) { return EA.lists.estateName ? EA.lists.estateName(code) : code; }   // 1.145: the estate's name, not its code
  function head(h1, s2) {
    return '<div class="room-top"><button type="button" class="back-btn" id="sv-back">‹ BACK<small>‹ BALIK</small></button><div class="grow"><h1>' + esc(h1) + '</h1><span class="brand-sub">' + esc(s2) + '</span></div></div>';
  }
  function seg(id, items, on, attr) { return '<div class="sv-seg" id="' + id + '" style="grid-template-columns:repeat(' + items.length + ',minmax(0,1fr))">' + items.map(function (x, i) { return '<button type="button" ' + attr + '="' + i + '" aria-pressed="' + (i === on) + '">' + x + '</button>'; }).join('') + '</div>'; }
  function bdg(n) { return n ? '<span class="sv-bdg">' + n + '</span>' : ''; }
  function toastHtml() { return toast ? '<div class="sv-toast" role="status"><b>✓ ' + esc(toast) + '</b>' + (navigator.onLine === false ? '<small>' + T('Tiada talian: disimpan dalam telefon. Ia dihantar sendiri bila ada talian.', 'No signal: saved in the phone. It goes by itself when the line is back.') + '</small>' : '') + '</div>' : ''; }
  function find(a, k) { var p = String(k).split('|'); return a.units.find(function (u) { return u.est === p[0] && u.reg === p[1]; }) || null; }

  // ---------- one machine: the next services and the history ----------
  function coming(u, t) {
    var o = [], done = u.stage === 'wait';
    for (var i = 0; i < 5; i++) {
      var k = u.since + 1 + i, now = i === 0 && !done && u.stage === 'due';
      o.push({ now: now, d: now ? t : u.dueOn ? mAdd(u.dueOn, i * u.ivmo) : '', type: k % u.every === 0 ? 'major' : 'minor', at: u.bad || !u.ivm ? null : u.last.meter + u.ivm * (i + 1) });
    }
    return o;
  }
  function jadual(u, a, once) {
    var t = a.today, C = coming(u, t), nx = C[0], base = new Date((nx.d || t).slice(0, 7) + '-01T00:00:00'); base.setMonth(base.getMonth() + cm);
    var y = base.getFullYear(), mo = base.getMonth(), ev = {};
    u.svc.forEach(function (s) { if (!s.chk || s.chk.r !== 'back') ev[s.date] = { c: 'p', type: s.type }; });
    C.forEach(function (c) { if (c.d) ev[c.d] = { c: c.now ? 'n' : 'c', type: c.type }; });
    u.bd.forEach(function (b) { for (var i = 0, d = b.from; i < 370 && d < (b.to || dAdd(t, 1)); i++, d = dAdd(d, 1)) if (!ev[d]) ev[d] = { c: 'b' }; });
    var first = (new Date(y, mo, 1).getDay() + 6) % 7, nd = new Date(y, mo + 1, 0).getDate(), cells = '';
    for (var i = 0; i < first; i++) cells += '<span></span>';
    for (var d = 1; d <= nd; d++) { var k = y + '-' + p2(mo + 1) + '-' + p2(d), e = ev[k]; cells += '<span class="cd' + (e ? ' v' + e.c : '') + (k === t ? ' td' : '') + '">' + d + (e && e.c !== 'b' ? '<b>' + (e.type === 'major' ? 'B' : 'K') + '</b>' : '') + '</span>'; }
    var hist = u.svc.map(function (s) { return { d: s.date + ' ' + s.at, h: '<div class="sv-row"><span><b>' + dmy(s.date) + ' · ' + typeName(s.type, true) + '</b><small>Meter ' + (s.bad ? T('rosak', 'broken') : num(s.meter) + ' ' + unitName(u)) + ' · ' + esc(s.by || '') + '</small></span><span class="sv-p ' + (s.chk ? (s.chk.r === 'ok' ? 'ok' : 'bad') : '') + '">' + (s.chk ? (s.chk.r === 'ok' ? T('Disahkan', 'Confirmed') : T('Dipulangkan', 'Sent back')) : T('Tunggu Liew', 'Waiting for Liew')) + '</span></div>' }; })
      .concat((once ? [] : u.bd).map(function (b) { return { d: b.from + ' 00:00', h: '<div class="sv-row"><span><b>' + dmy(b.from) + ' · ' + esc(b.why || T('rosak', 'breakdown')) + '</b><small>' + (b.to ? '' : T('masih rosak · ', 'still down · ')) + b.days + T(' hari', ' days') + '</small></span><span class="sv-p bad">' + T('Rosak', 'Breakdown') + '</span></div>' + picBox(b.est || u.est, b.id, 1) }; }))
      .sort(function (x, z) { return x.d < z.d ? 1 : -1; }).map(function (x) { return x.h; }).join('');
    var items = u.items[nx.type] && u.items[nx.type].length ? u.items[nx.type] : u.items.minor;
    return '<div class="sv-box' + (nx.now ? ' red' : '') + '"><small>' + T('Servis seterusnya', 'Next service') + '</small><b class="sv-big' + (nx.now ? ' sv-red' : '') + '">' + (nx.now ? T('Sekarang · sampai masa', 'Now · due') : dmy(nx.d) || '—') + ' · ' + typeName(nx.type) + '</b><span>' +
      (nx.at === null ? T('Meter rosak · ikut bulan sahaja', 'Meter broken · by months only') : T('atau pada ', 'or at ') + num(nx.at) + ' ' + unitName(u) + T(', mana dahulu', ', whichever comes first')) + '</span></div>' +
      '<div class="sv-cal"><div class="sv-calh"><button type="button" data-cm="-1" aria-label="' + T('Bulan sebelum', 'Month before') + '">‹</button><b>' + T(MB[mo], ME[mo]) + ' ' + y + '</b><button type="button" data-cm="1" aria-label="' + T('Bulan selepas', 'Month after') + '">›</button></div>' +
      '<div class="sv-calg">' + T(['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'], ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']).map(function (x) { return '<i>' + x + '</i>'; }).join('') + cells + '</div>' +
      '<div class="sv-leg"><span><i class="cd vc"></i>' + T('Akan datang', 'Coming') + '</span><span><i class="cd vp"></i>' + T('Sudah', 'Done') + '</span><span><i class="cd vb"></i>' + T('Rosak', 'Breakdown') + '</span><span><i class="cd td"></i>' + T('Hari ini', 'Today') + '</span></div></div>' +
      '<h2 class="sv-h">' + T('Akan datang', 'Coming') + '<small>K = ' + T('kecil', 'minor') + ', B = ' + T('besar', 'major') + '</small></h2>' +
      C.map(function (c, i) { return '<div class="sv-row"><span><b>' + (c.now ? '<span class="sv-red">' + T('Sekarang', 'Now') + '</span>' : dmy(c.d) || '—') + ' · ' + typeName(c.type) + '</b><small>' + (c.at === null ? T('ikut bulan sahaja', 'by months only') : T('atau pada ', 'or at ') + num(c.at) + ' ' + unitName(u)) + '</small></span><span class="sv-p">' + (i ? T('Dirancang', 'Planned') : T('Seterusnya', 'Next')) + '</span></div>'; }).join('') +
      (once ? '' : '<div><small class="sv-mut">' + T('Bahan untuk servis seterusnya', 'Materials for the next service') + '</small>' + items.map(function (x) { return '<div class="sv-ck">• ' + esc(x) + '</div>'; }).join('') + '</div>') +
      '<h2 class="sv-h">' + (once ? T('Sejarah servis', 'Service history') : T('Sejarah', 'History')) + '<small>' + (once ? T('Terbaru dahulu', 'Newest first') : T('Servis dan rosak, terbaru dahulu', 'Services and breakdowns, newest first')) + '</small></h2>' + (hist || '<p class="hint">' + T('Tiada rekod lagi.', 'No record yet.') + '</p>');
  }
  // ---------- one machine: the key-in ----------
  function dateOf() { var t = today(); return form.d === 'yest' ? dAdd(t, -1) : form.d === 'other' ? (form.dt || '') : t; }
  function mval() { return Number(String(form.m || '').replace(/\D/g, '')) || 0; }
  function needPhotos() { return form.by === 'bengkel' ? 3 : 2; }
  function photos() { return (form.f1 === 1 ? 1 : 0) + (form.f2 === 1 ? 1 : 0) + (form.by === 'bengkel' && form.f3 === 1 ? 1 : 0); }
  // 1.146: the picture itself is kept (EA.foto): made small and stamped on the phone, sent after its record.
  function stamp(reg) { var d = new Date(), me = EA.currentUser() || {}; return dmy(today()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ' · ' + (me.name || '') + ' · ' + reg; }
  function putPics(r, est, reg, kinds) {
    if (!EA.foto || !r || !r.id) return;
    var jobs = []; kinds.forEach(function (k, i) { var d = form['d' + (i + 1)]; if (d && form['f' + (i + 1)] === 1) jobs.push(EA.foto.put({ ref: r.id, n: i + 1, kind: k, est: est, reg: reg, data: d, at: r.keyed_at || '' })); });
    Promise.all(jobs).then(function () { return EA.send ? EA.send() : 0; }).catch(function () {}).then(function () { return EA.foto.sendAll(); }).catch(function () {}).then(function () { if (el && document.body.contains(el) && !el.querySelector('#sv-m, #sv-n, #sv-bn, #sv-an, #rp-n, #rp-d, [data-mt]')) draw(); });
  }
  function foto(n, bm, en, sbm, sen) { return '<label class="sv-foto' + (form['f' + n] ? ' on' : '') + '"><input type="file" accept="image/*" capture="environment" data-f="' + n + '" hidden>' + (form['f' + n] === 2 ? '⏳ ' : form['f' + n] ? '✅ ' : '📷 ') + T(bm, en) + '<small>' + T(sbm, sen) + '</small></label>'; }
  function keyIn(u, a) {
    var items = u.items[u.next] && u.items[u.next].length ? u.items[u.next] : u.items.minor, x = form.x || [], dk = form.d || 'today', mv = mval();
    var ok1 = !!form.bad || mv > u.last.meter, ok2 = x.length > 0, ok3 = photos() >= needPhotos(), h = '';
    if (form.rev) {
      var early = u.stage !== 'due';
      return '<h2 class="sv-h">' + T('Semak sebelum hantar', 'Check before you send') + '<small>' + T('Selepas dihantar, hanya Liew boleh pulangkan.', 'After sending, only Liew can send it back.') + '</small></h2><dl class="sv-kv"><dt>' + T('Tarikh', 'Date') + '</dt><dd>' + dmy(dateOf()) + '</dd><dt>Meter</dt><dd>' +
        (form.bad ? T('Meter rosak', 'Meter broken') : num(mv) + ' ' + unitName(u) + T(' · beza ', ' · difference ') + num(mv - u.last.meter)) + '</dd><dt>' + T('Dibuat oleh', 'Done by') + '</dt><dd>' + (form.by === 'bengkel' ? T('Bengkel luar', 'Outside workshop') : T('Sendiri', 'At the estate')) + '</dd><dt>' + T('Bahan', 'Materials') + '</dt><dd>' + x.length + ' / ' + items.length + T(' ditukar', ' changed') +
        (x.length < items.length ? '<small class="sv-red">' + T('Tidak ditukar: ', 'Not changed: ') + esc(items.filter(function (_, i) { return x.indexOf(i) < 0; }).join(', ')) + '</small>' : '') + '</dd><dt>' + T('Gambar', 'Photos') + '</dt><dd>' + photos() + '</dd>' +
        (early ? '<dt>' + T('Nota', 'Note') + '</dt><dd class="sv-amb">' + T('Servis awal · sebelum sampai masa', 'Early service · before it is due') + '<small>' + T('Dibenarkan; Liew akan nampak.', 'Allowed; Liew will see it.') + '</small></dd>' : '') + (form.n ? '<dt>' + T('Catatan', 'Remark') + '</dt><dd>' + esc(form.n) + '</dd>' : '') + '</dl>' +
        '<div class="sv-sticky"><button type="button" class="btn btn-main" data-send="1">SEND<small>HANTAR · ' + T('kepada Liew', 'to Liew') + '</small></button><button type="button" class="btn btn-ghost" data-edit="1">CHANGE<small>Betulkan</small></button></div>';
    }
    if (u.back) h += '<div class="sv-box red"><b>' + T('Dipulangkan oleh ', 'Sent back by ') + esc(u.back.by) + '</b><span>' + esc(u.back.note) + '</span><small>' + T('Kunci semula. Rekod lama kekal.', 'Key it again. The old record stays.') + '</small></div>';
    h += '<div class="sv-chips" role="group" aria-label="' + T('Tarikh servis', 'Service date') + '">' + [['today', 'Hari ini', 'Today'], ['yest', 'Semalam', 'Yesterday'], ['other', 'Tarikh lain', 'Other date']].map(function (c) { return '<button type="button" data-day="' + c[0] + '" aria-pressed="' + (dk === c[0]) + '">' + T(c[1], c[2]) + '</button>'; }).join('') + '</div>' +
      (dk === 'other' ? '<label class="sv-f">' + T('Pilih tarikh servis', 'Pick the service date') + '<small>' + T('Tidak lewat daripada hari ini', 'Not later than today') + '</small><input type="date" id="sv-dt" max="' + today() + '" value="' + esc(form.dt || '') + '"></label>' : '') +
      '<div class="sv-st"><h2><span class="sv-sn' + (ok1 ? ' d' : '') + '">' + (ok1 ? '✓' : 1) + '</span>Meter<small>' + (u.unit === 'km' ? 'Odometer' : T('Meter jam', 'Hour meter')) + T(' · servis lepas ', ' · last service ') + num(u.last.meter) + '</small></h2>' +
      (form.bad ? '<p class="sv-amb"><b>' + T('Meter rosak dicatat.', 'Meter broken noted.') + '</b><small>' + T('Liew akan nampak. Servis ikut bulan sehingga dibaiki.', 'Liew will see it. Service goes by months until it is repaired.') + '</small></p>' :
        '<input class="sv-num" id="sv-m" inputmode="numeric" aria-label="' + T('Meter sekarang', 'Meter now') + '" placeholder="' + num(u.last.meter + (u.ivm || 250)) + '" value="' + esc(form.m || '') + '"><p id="sv-dif" class="sv-dif" aria-live="polite"></p>') +
      '<div class="sv-chips"><button type="button" data-bad="1" aria-pressed="' + !!form.bad + '">' + T('Meter rosak', 'Meter broken') + '</button></div></div>' +
      '<div class="sv-st"><h2><span class="sv-sn' + (ok2 ? ' d' : '') + '">' + (ok2 ? '✓' : 2) + '</span>' + T('Bahan ditukar', 'What was changed') + '<small>' + T('Senarai Liew untuk jentera ini', 'Liew\'s list for this machine') + '</small></h2>' +
      '<button type="button" class="btn btn-ghost" data-all="1">' + (x.length === items.length ? '✓ ' : '') + 'ALL CHANGED<small>Semua ditukar</small></button>' +
      items.map(function (t, i) { return '<label class="sv-ck"><input type="checkbox" data-i="' + i + '"' + (x.indexOf(i) >= 0 ? ' checked' : '') + '>' + esc(t) + '</label>'; }).join('') +
      '<div class="sv-chips" role="group" aria-label="' + T('Dibuat oleh', 'Done by') + '">' + [['sendiri', 'Sendiri', 'At the estate'], ['bengkel', 'Bengkel luar', 'Outside workshop']].map(function (c) { return '<button type="button" data-by="' + c[0] + '" aria-pressed="' + ((form.by || 'sendiri') === c[0]) + '">' + T(c[1], c[2]) + '</button>'; }).join('') + '</div></div>' +
      '<div class="sv-st"><h2><span class="sv-sn' + (ok3 ? ' d' : '') + '">' + (ok3 ? '✓' : 3) + '</span>' + T('Gambar', 'Photos') + '<small>' + T('Diambil sekarang dengan kamera', 'Taken now with the camera') + '</small></h2><div class="sv-two">' + foto(1, 'Meter', 'Meter', 'Bacaan meter', 'The meter reading') + foto(2, 'Penapis lama', 'Old filters', 'Penapis yang ditukar', 'The filters taken out') + '</div>' +
      (form.by === 'bengkel' ? foto(3, 'Bil bengkel', 'Workshop bill', 'Bil daripada bengkel', 'The workshop\'s bill') : '') + '</div>' +
      '<label class="sv-f">' + T('Nota (jika ada)', 'Note, if any') + '<textarea id="sv-n" rows="2" placeholder="' + T('cth. tali kipas haus', 'e.g. fan belt worn') + '">' + esc(form.n || '') + '</textarea></label>' +
      '<div class="sv-sticky"><p id="sv-err" class="sv-err" role="alert"></p><button type="button" class="btn btn-main" data-save="1">CHECK AND SEND<small>SEMAK DAN HANTAR · ' + [ok1, ok2, ok3].filter(Boolean).length + ' / 3</small></button></div>';
    return h;
  }
  function svcView(u, s, L) {
    var items = u.items[s.type] && u.items[s.type].length ? u.items[s.type] : s.items, prev = u.svc.filter(function (x) { return x !== s && x.date <= s.date && !x.bad && (!x.chk || x.chk.r !== 'back'); })[0];
    return '<dl class="sv-kv"><dt>' + T('Tarikh servis', 'Service date') + '</dt><dd>' + dmy(s.date) + ' · ' + typeName(s.type) + '</dd><dt>Meter</dt><dd>' + (s.bad ? '<span class="sv-red">' + T('Meter rosak', 'Meter broken') + '</span>' : num(s.meter) + ' ' + unitName(u)) + '</dd><dt>' + T('Dikunci oleh', 'Keyed by') + '</dt><dd>' + esc(s.by || '') + ' · ' + (s.done === 'bengkel' ? T('Bengkel luar', 'Outside workshop') : T('Sendiri', 'At the estate')) + '</dd></dl>' +
      '<div><small class="sv-mut">' + T('Bahan diguna', 'Materials used') + '</small>' + items.map(function (x) { var on = s.items.indexOf(x) >= 0; return '<div class="sv-ck">' + (on ? '☑ ' : '☐ ') + esc(x) + (on ? '' : '<b class="sv-red sv-r">' + T('tidak ditukar', 'not changed') + '</b>') + '</div>'; }).join('') + '</div>' +
      '<div class="sv-foto">📷 ' + s.photos + T(' gambar diambil', ' photos taken') + '<small>' + T('Kamera sahaja · ', 'Camera only · ') + esc(s.at) + ' · ' + esc(s.by || '') + '</small></div>' + picBox(s.est || u.est, s.id, s.photos) + (s.note ? '<p><small class="sv-mut">' + T('Nota', 'Note') + '</small>' + esc(s.note) + '</p>' : '') +
      (s.chk ? '<p class="' + (s.chk.r === 'ok' ? 'sv-okt' : 'sv-red') + '"><b>' + (s.chk.r === 'ok' ? T('Disahkan · ', 'Confirmed · ') : T('Dipulangkan · ', 'Sent back · ')) + esc(s.chk.by) + '</b> ' + esc(s.chk.note || '') + '</p>' :
        L && canConf(ctx.user) ? (form.back ? '<label class="sv-f">' + T('Kenapa dipulangkan?', 'Why is it sent back?') + '<textarea id="sv-bn" rows="2" placeholder="' + T('cth. gambar tidak jelas, ambil semula', 'e.g. photo not clear, take it again') + '">' + esc(form.bn || '') + '</textarea></label><p id="sv-err" class="sv-err" role="alert"></p><button type="button" class="btn btn-main sv-bad" data-r2="1">SEND BACK<small>PULANGKAN</small></button>' :
          '<p id="sv-err" class="sv-err" role="alert"></p><button type="button" class="btn btn-main" data-c="1">CONFIRMED<small>DISAHKAN</small></button><button type="button" class="btn btn-ghost sv-bad" data-r="1">SEND BACK<small>PULANGKAN · ' + T('dengan nota', 'with a note') + '</small></button>') :
        '<p><b>' + T('Menunggu Liew', 'Waiting for Liew') + '</b></p>');
  }
  function machine(u, a) {
    if (view() === 'L') return machineL(u, a);   // 1.156: Liew's and the Owner's machine page
    var L = view() === 'L', au = form.au ? u.svc.find(function (x) { return x.id === form.au; }) : null, s = u.open ? u.svc.find(function (x) { return x.id === u.open; }) : null, first = view() !== 'P' || s ? T('Servis ini', 'This service') : T('Kunci servis', 'Key the service');
    var h = head(u.reg, kd(u) + ' · ' + nm(u.est) + (u.drv ? ' · ' + u.drv : '') + ' · ' + typeName(typeNow(u), true)) + (form.rev ? '' : seg('sv-sub', [first, T('Jadual & sejarah', 'Schedule & history')], sub, 'data-sub'));
    if (sub === 1) return h + jadual(u, a);
    if (au) return h + svcView(u, au, false) + audBox(u, au);
    if (s) return h + svcView(u, s, L);
    if (view() === 'P' && canKey(ctx.user)) return h + keyIn(u, a);
    var lastOk = u.svc.find(function (x) { return x.chk && x.chk.r === 'ok'; });
    return h + '<p>' + T('Belum dikunci oleh Penjaga kenderaan.', 'Not keyed yet by the vehicle keeper.') + '<small class="sv-mut">' + dueText(u) + '</small></p>' + (lastOk ? '<h2 class="sv-h">' + T('Servis akhir', 'Last service') + '</h2>' + svcView(u, lastOk, false) : '') +
      '<div><small class="sv-mut">' + T('Bahan dirancang', 'Planned materials') + '</small>' + (u.items[u.next] || []).map(function (x) { return '<div class="sv-ck">☐ ' + esc(x) + '</div>'; }).join('') + '</div>';
  }
  // ---------- the lists ----------
  function wrap(inner, title, s2) { return head(title, s2) + inner; }
  function whoSeg() {
    if (!both(ctx.user)) return '';
    var own = ctx.user.role === 'Owner', it = [T('Penjaga · kunci', 'Keeper · keys'), T('Liew · sahkan', 'Liew · confirms')];
    if (canAud(ctx.user)) it.push(T('Audit · semak', 'Audit · checks'));
    if (own) it.push(T('Pemilik', 'Owner'));
    return seg('sv-who', it, 'PLAO'.indexOf(view()), 'data-w');
  }
  // ---------- audit: her own mark; the service is never changed ----------
  function rndKey() { return 'fl.audit.' + ctx.user.code + (EA.practice && EA.practice() ? '.L' : ''); }
  function pool(a) { var o = []; a.units.forEach(function (u) { u.svc.forEach(function (s) { if (!(s.chk && s.chk.r === 'back') && !s.aud && !s.q) o.push(u.est + '|' + u.reg + '|' + s.id); }); }); return o; }
  function pick5(a) {
    var p = pool(a), o = [];
    while (p.length && o.length < 5) o.push(p.splice(Math.floor(Math.random() * p.length), 1)[0]);
    EA.local.set(rndKey(), { at: today(), ids: o });
  }
  function audPill(s) { return s.aud ? (s.aud.r === 'ok' ? ['ok', T('✓ Betul', '✓ Right')] : ['bad', T('✗ Ada isu', '✗ Issue')]) : ['gy', T('Belum semak', 'Not checked')]; }
  function audBox(u, s) {
    var own = s.code === ctx.user.code && ctx.user.role !== 'Owner' && !EA.practice();
    return '<div class="sv-box"><b>' + T('Semakan anda', 'Your check') + '</b>' + (s.aud ? '<span class="' + (s.aud.r === 'ok' ? 'sv-okt' : 'sv-red') + '"><b>' + audPill(s)[1] + '</b> · ' + esc(s.aud.by || '') + ' · ' + dmy(s.aud.at) + (s.aud.note ? ' · ' + esc(s.aud.note) : '') + '</span>' : '') + '<small>' + T('Rekod anda sendiri. Servis itu tidak berubah.', 'Your own record. The service itself is not changed.') + '</small></div>' +
      (own ? '' : '<label class="sv-f">' + T('Nota (jika ada)', 'Note, if any') + '<textarea id="sv-an" rows="2" placeholder="' + T('cth. meter dalam gambar tidak sama', 'e.g. the meter in the photo is different') + '">' + esc(form.an || '') + '</textarea></label><p id="sv-err" class="sv-err" role="alert"></p>' +
        '<div class="sv-two"><button type="button" class="btn btn-main" data-aok="1">✓ RIGHT<small>BETUL</small></button><button type="button" class="btn btn-ghost sv-bad" data-abad="1">✗ ISSUE<small>ADA ISU</small></button></div>');
  }
  function auditHtml(a) {
    var c = EA.local.get(rndKey(), null), rows = [], n = 0, left = pool(a).length;
    (c && c.ids || []).forEach(function (k) { var p = k.split('|'), u = a.units.find(function (x) { return x.reg === p[1]; }), s = u && u.svc.find(function (x) { return x.id === p[2]; }); if (s) { rows.push([u, s]); if (s.aud) n++; } });
    var iss = []; a.units.forEach(function (u) { u.svc.forEach(function (s) { if (s.aud && s.aud.r === 'issue') iss.push([u, s]); }); });
    function line(x) { var u = x[0], s = x[1], p = audPill(s); return '<button type="button" class="sv-row" data-au="' + esc(u.est + '|' + u.reg + '|' + s.id) + '">' + ico(u) + '<span><b>' + esc(u.reg) + ' · ' + dmy(s.date) + '</b><small>' + esc(kd(u)) + ' · ' + esc(nm(s.est || u.est)) + ' · ' + typeName(s.type, true) + '</small><small>Meter ' + (s.bad ? T('rosak', 'broken') : num(s.meter) + ' ' + unitName(u)) + ' · ' + s.photos + T(' gambar', ' photos') + '</small></span><span class="sv-p ' + p[0] + '">' + p[1] + '</span></button>'; }
    return '<h2 class="sv-h">' + T('Semakan rawak', 'Random check') + '<small>' + T('Rekod anda sendiri; servis tidak berubah', 'Your own record; the service is not changed') + '</small></h2>' +
      (left ? '<button type="button" class="btn btn-main" data-rnd="1">PICK 5 AT RANDOM<small>PILIH 5 SECARA RAWAK</small></button>' : '<p class="hint" id="sv-noaud">' + T('Tiada servis yang belum disemak.', 'No service is left to check.') + '</p>') +
      (rows.length ? '<div id="sv-rnd" class="sv-list">' + rows.map(line).join('') + '</div><p class="hint">' + n + ' / ' + rows.length + T(' disemak · dipilih ', ' checked · picked ') + dmy(c.at) + '</p>' : '') +
      (iss.length ? '<h2 class="sv-h sv-red">' + T('Ada isu', 'With an issue') + '</h2>' + iss.map(line).join('') : '');
  }
  // ---------- the Owner: only what is late or stuck, and is the estate ready to start ----------
  var READY = { list: ['Senarai kenderaan dimuat', 'Machine list loaded'], last: ['Servis akhir disahkan Liew', 'Last service date and meter confirmed by Liew'], meter: ['Meter rosak diselesaikan', 'Broken meters repaired, or accepted as months only'], keeper: ['Penjaga dinamakan, ada login', 'Keepers named, with logins, and a confirmer'], latihan: ['Latihan satu pusingan', 'One practice round in Latihan'] };
  function ownerHtml(a) {
    var lt = a.units.filter(late), dn = a.units.filter(function (u) { return stOf(u) === 'B' && u.st.days > 3; }), R = a.ready;
    var h = '<h2 class="sv-h">' + T('Perlu anda tahu', 'For you to know') + '<small>' + T('Hanya servis lewat dan rosak lebih 3 hari', 'Only late services and breakdowns over 3 days') + '</small></h2>' +
      lt.map(function (u) { return '<button type="button" class="sv-row red" data-o="' + esc(u.est + '|' + u.reg) + '">' + ico(u) + '<span><b>' + esc(u.reg) + T(' · servis lewat', ' · service late') + '</b><small>' + esc(kd(u)) + ' · ' + esc(nm(u.est)) + '</small><small>' + dueText(u) + '</small></span><span class="sv-p bad">' + T('Lewat', 'Late') + '</span></button>'; }).join('') +
      dn.map(function (u) { return '<div class="sv-row red">' + ico(u) + '<span><b>' + esc(u.reg) + T(' · rosak ', ' · down ') + u.st.days + T(' hari', ' days') + '</b><small>' + esc(kd(u)) + ' · ' + esc(nm(u.est)) + (u.st.why ? ' · ' + esc(u.st.why) : '') + '</small></span><span class="sv-p bad">' + T('Rosak', 'Breakdown') + '</span></div>'; }).join('') +
      (lt.length + dn.length ? '' : '<p class="hint">' + T('Tiada.', 'Nothing needs you.') + '</p>');
    if (!R || R.est !== ctx.estate) return h;
    h += '<h2 class="sv-h" id="sv-ready">' + T('Sedia untuk mula? ', 'Ready to start? ') + esc(nm(R.est)) + ' · ' + R.n + ' / 5<small>' + T('Suis estet kekal tutup sehingga cukup lima', 'The estate\'s switch stays off until all five are ticked') + '</small></h2>';
    return h + R.ticks.map(function (t) {
      var n = READY[t.k], v = t.k === 'list' || t.k === 'last' ? t.a + ' / ' + t.b : t.k === 'meter' ? (t.a ? t.a + T(' rosak', ' broken') : T('tiada', 'none')) : t.k === 'keeper' ? t.a + T(' orang', t.a === 1 ? ' person' : ' people') : t.own ? dmy(t.own) : T('belum', 'not yet');
      var more = t.k === 'list' && t.miss.length ? T('Tiada pelan servis: ', 'No service plan: ') + t.miss.join(', ') : t.k === 'keeper' && t.names.length ? t.names.join(', ') : '';
      var can = t.k === 'latihan' || (t.k === 'meter' && t.a);
      return '<div class="sv-row"><span><b>' + (t.ok ? '✓' : '○') + ' ' + T(n[0], n[1]) + '</b>' + (more ? '<small>' + esc(more) + '</small>' : '') + (can ? '<button type="button" class="btn btn-ghost sv-tick" data-tick="' + t.k + '" data-on="' + (t.own ? 0 : 1) + '">' + (t.own ? 'TAKE BACK<small>Tarik balik</small>' : t.k === 'meter' ? 'ACCEPT: MONTHS ONLY<small>Terima: ikut bulan sahaja</small>' : 'DONE<small>Sudah dibuat</small>') + '</button>' : '') + '</span><span class="sv-p ' + (t.ok ? 'ok' : '') + '">' + v + '</span></div>';
    }).join('') + '<p id="sv-err" class="sv-err" role="alert"></p>';
  }
  // What the keepers did this week, by name, and what is still not done. Read only; nothing to tap but the machines.
  function weekHtml(units, keyed, nMeter) {
    var t = today(), mon = dAdd(t, -((new Date(t + 'T00:00:00').getDay() + 6) % 7)), P = {};
    function who1(n) { return P[n] || (P[n] = { s: 0, m: 0, t: 0 }); }
    units.forEach(function (u) {
      u.svc.forEach(function (s) { if (String(s.at || s.date).slice(0, 10) >= mon) who1(s.by).s++; });
      if (u.wby && !fromKerja(u)) who1(u.wby).m++;
      if (u.st.by && u.st.since >= mon && !fromChit(u)) who1(u.st.by).t++;
    });
    var n = Object.keys(P).sort(), lt = units.filter(late).length;
    return '<h2 class="sv-h">' + T('Kerja penjaga minggu ini', 'The keepers this week') + '<small>' + T('sejak Isnin ', 'since Monday ') + dmy(mon) + '</small></h2>' +
      (n.length ? n.map(function (x) { var p = P[x]; return '<div class="sv-row" data-who="1"><span><b>' + esc(x) + '</b><small>' + p.s + T(' servis · ', p.s === 1 ? ' service · ' : ' services · ') + p.m + T(' meter · ', p.m === 1 ? ' meter · ' : ' meters · ') + p.t + T(' tukar status', p.t === 1 ? ' status change' : ' status changes') + '</small></span></div>'; }).join('') : '<p class="hint">' + T('Belum ada yang dikunci minggu ini.', 'Nothing keyed yet this week.') + '</p>') +
      (lt || nMeter ? '<div class="sv-box" id="sv-left"><b class="sv-red">' + T('Belum dibuat', 'Not done yet') + '</b><span>' + [lt ? lt + T(' servis sampai masa', lt === 1 ? ' service due' : ' services due') : '', nMeter ? nMeter + T(' meter minggu ini', nMeter === 1 ? ' meter this week' : ' meters this week') : ''].filter(String).join(' · ') + '</span></div>' : '');
  }
  function listHtml(a) {
    if (view() === 'O') return wrap(whoSeg() + ownerHtml(a), T('Kenderaan · Pemilik', 'Vehicles · Owner'), nm(ctx.estate));
    var L = wide(), units = L ? a.units : a.units.filter(function (u) { return u.est === ctx.estate; });
    if (view() === 'L' && units.length) return kotak(a, units);   // 1.156: Liew's and the Owner's one page of boxes (the L parts below now serve only the empty list)
    var TABS = view() === 'A' ? ['Semakan', 'Servis', 'Status'] : L ? ['Servis', 'Status'] : ['Servis', 'Meter', 'Status']; if (tab >= TABS.length) tab = 0;
    var keyed = units.filter(function (u) { return !fromKerja(u) && !u.bad; });
    var B = { Servis: L ? units.filter(function (u) { return u.stage === 'wait'; }).length : units.filter(late).length, Meter: keyed.filter(function (u) { return !u.week; }).length, Status: units.filter(function (u) { return stOf(u) === 'B'; }).length };
    var tb = seg('sv-tabs', TABS.map(function (x) { return x + bdg(B[x]); }), tab, 'data-t'), name = TABS[tab], h = whoSeg() + tb + toastHtml();
    if (!units.length) return wrap(whoSeg() + '<p class="hint">' + T('Tiada kenderaan dalam senarai servis untuk estet ini. Pejabat muatkan senarai sekali.', 'No vehicle on the service list for this estate. The office loads the list once.') + '</p>', T('Servis kenderaan', 'Vehicle service'), nm(ctx.estate));
    if (name === 'Semakan') return wrap(h + auditHtml(a), T('Audit servis · semua estet', 'Service audit · all estates'), units.length + T(' jentera', ' machines'));
    var V = view() === 'V';
    if (name === 'Meter' && V) return wrap(h + '<p>' + T('Siapa sudah baca meter minggu ini.', 'Who has read the meter this week.') + '</p>' + units.slice().sort(function (x, z) { return (x.week ? 1 : 0) - (z.week ? 1 : 0); }).map(function (u) {
      var p = fromKerja(u) ? ['gy', T('dari Kerja', 'from Kerja')] : u.bad ? ['bad', T('Meter rosak', 'Meter broken')] : u.week ? ['ok', T('✓ minggu ini', '✓ this week')] : ['bad', T('Belum', 'Not yet')];
      return '<div class="sv-row">' + ico(u) + '<span><b>' + esc(u.reg) + '</b><small>' + esc(kd(u)) + ' · ' + num(u.cur) + ' ' + unitName(u) + (u.week && u.wby && !fromKerja(u) ? ' · ' + esc(u.wby) : '') + '</small></span><span class="sv-p ' + p[0] + '">' + p[1] + '</span></div>';
    }).join(''), T('Bacaan meter mingguan', 'Weekly meter reading'), nm(ctx.estate));
    if (name === 'Meter') {
      var mine = units.filter(fromKerja);
      h += '<p>' + T('Satu nombor bagi setiap kenderaan, seminggu sekali.', 'One number per vehicle, once a week.') + '<small class="sv-mut">' + T('Langkau yang tidak bergerak.', 'Skip one that did not move.') + '</small></p>' +
        units.map(function (u) {
          return '<div class="sv-row sv-mrow"><span class="sv-mh">' + ico(u) + '<span><b>' + esc(u.reg) + '</b><small>' + esc(kd(u)) + T(' · bacaan lepas ', ' · last reading ') + num(u.cur) + ' ' + unitName(u) + (u.week ? ' · <b class="sv-okt">✓ ' + T('minggu ini', 'this week') + '</b>' : '') + '</small><small>' + dueText(u) + '</small></span></span>' +
            (fromKerja(u) ? '<span class="sv-p gy">' + T('dari Kerja · tidak perlu kunci', 'from Kerja · nothing to key') + '</span>' : u.bad ? '<span class="sv-p bad">' + T('Meter rosak', 'Meter broken') + '</span>' :
              '<input class="sv-num" data-mt="' + esc(u.reg) + '" inputmode="numeric" aria-label="Meter ' + esc(u.reg) + '" placeholder="' + num(u.cur) + '" value="' + esc(mt[u.reg] || '') + '"><small class="sv-dif" data-md="' + esc(u.reg) + '"></small>') + '</div>';
        }).join('') + (mine.length === units.length ? '' : '<div class="sv-sticky"><p id="sv-err" class="sv-err" role="alert"></p><button type="button" class="btn btn-main" data-msave="1">SAVE THE READINGS<small>SIMPAN BACAAN</small></button></div>');
      return wrap(h, T('Bacaan meter mingguan', 'Weekly meter reading'), nm(ctx.estate));
    }
    if (name === 'Status') {
      h += '<div class="sv-sum">' + [['W', T('Kerja', 'Working'), 'sv-okt'], ['SN', T('Simpanan / tiada pemandu', 'Standby / no driver'), ''], ['B', T('Rosak', 'Breakdown'), 'sv-red']].map(function (x) { return '<div><b class="' + x[2] + '">' + units.filter(function (u) { return x[0].indexOf(stOf(u)) >= 0; }).length + '</b>' + x[1] + '</div>'; }).join('') + '</div>' +
        (units.some(function (u) { return stOf(u) === 'X'; }) ? '<p class="sv-amb"><b>' + T('Tiada status', 'No status') + ' · ' + mach(units.filter(function (u) { return stOf(u) === 'X'; }).length) + '</b></p>' : '') +
        (L || V ? '' : '<p>' + T('Tekan hanya bila status berubah.', 'Tap only when the status changes.') + '<small class="sv-mut">' + T('Ia kekal sehingga anda tukar.', 'It stays until you change it.') + '</small></p>') +
        units.slice().sort(function (x, z) { return (stOf(z) === 'B') - (stOf(x) === 'B'); }).map(function (u) {
          var can = !L && !fromChit(u) && canKey(ctx.user), s = stOf(u), t = can ? 'button type="button" data-p="' + esc(u.est + '|' + u.reg) + '"' : 'div';
          return '<' + t + ' class="sv-row">' + ico(u) + '<span><b>' + esc(u.reg) + '</b><small>' + esc(kd(u)) + ' · ' + (L ? esc(nm(u.est)) + ' · ' : '') + (u.st.since ? T('sejak ', 'since ') + dmy(u.st.since) + ' · ' + u.st.days + T(' hari', ' days') : T('belum dikunci', 'not keyed yet')) + (s === 'B' && u.st.why ? ' · ' + esc(u.st.why) : '') + (fromChit(u) ? T(' · dari chit pagi', ' · from the morning chit') : V && u.st.by ? ' · ' + esc(u.st.by) : '') + '</small></span><span class="sv-p ' + ST[s][2] + '">' + T(ST[s][0], ST[s][1]) + '</span></' + (can ? 'button' : 'div') + '>';
        }).join('');
      return wrap(h, L ? T('Status kenderaan · semua estet', 'Vehicle status · all estates') : T('Status kenderaan', 'Vehicle status'), L ? units.length + T(' jentera', ' machines') : nm(ctx.estate));
    }
    var due = units.filter(function (u) { return u.stage !== 'wait'; }).sort(function (x, z) { return (late(z) * 2 + (z.stage === 'soon')) - (late(x) * 2 + (x.stage === 'soon')); }), wait = units.filter(function (u) { return u.stage === 'wait'; }), w = waiting();
    if (L) {
      var dn = units.filter(function (u) { return stOf(u) === 'B'; });
      h += (dn.length ? '<h2 class="sv-h sv-red">' + T('Rosak sekarang', 'Down now') + '<small>' + T('Sampai kepada Liew sebaik dikunci', 'Reaches Liew the moment it is keyed') + '</small></h2>' + dn.map(function (u) { return '<div class="sv-row red">' + ico(u) + '<span><b>' + esc(u.reg) + ' · ' + esc(u.st.why || T('rosak', 'breakdown')) + '</b><small>' + esc(kd(u)) + ' · ' + esc(nm(u.est)) + T(' · sejak ', ' · since ') + dmy(u.st.since) + ' · ' + u.st.days + T(' hari', ' days') + '</small></span><span class="sv-p bad">' + T('Rosak', 'Breakdown') + '</span></div>'; }).join('') : '') +
        '<h2 class="sv-h">' + T('Menunggu disahkan', 'Waiting to be confirmed') + '</h2>' + (wait.map(function (u) { return row(u, true); }).join('') || '<p class="hint">' + T('Tiada.', 'None.') + '</p>') +
        '<h2 class="sv-h">' + T('Belum dibuat', 'Not done yet') + '<small>' + T('Jam atau bulan, mana dahulu', 'Hours or months, whichever comes first') + '</small></h2>' + due.map(function (u) { return row(u, true); }).join('');
      return wrap(h, T('Servis · semua estet', 'Service · all estates'), units.length + T(' jentera', ' machines'));
    }
    // 1.145: To do holds only what needs the keeper now (due, nearly due, sent back); the rest sit under their own heading.
    var need = function (u) { return late(u) || u.stage === 'soon' || (u.back && !u.open); }, todo = due.filter(need), rest = due.filter(function (u) { return !need(u); });
    if (V) h += weekHtml(units, keyed, B.Meter);
    if (B.Meter && !V) h += '<button type="button" class="sv-row sv-mon" id="sv-mon" data-t="1"><span><b>🔔 ' + T('Peringatan Isnin', 'Monday reminder') + '</b><small>' + B.Meter + T(' meter belum dikunci minggu ini', B.Meter === 1 ? ' meter not keyed this week' : ' meters not keyed this week') + '</small></span><span class="sv-p">' + T('Buka ›', 'Open ›') + '</span></button>';
    h += '<div class="sv-sum"><div><b class="sv-red">' + due.filter(late).length + '</b>' + T('Sampai masa', 'Due') + '</div><div><b class="sv-amb">' + due.filter(function (u) { return u.stage === 'soon'; }).length + '</b>' + T('Hampir', 'Nearly due') + '</div><div><b class="sv-okt">' + wait.length + '</b>' + T('Tunggu Liew', 'With Liew') + '</div></div>' +
      (V ? '' : '<div class="sv-box"><b>' + T('Hari ini · untuk anda', 'Today · for you') + '</b><span>' + B.Servis + T(' servis sampai masa · ', B.Servis === 1 ? ' service due · ' : ' services due · ') + due.filter(function (u) { return u.stage === 'soon'; }).length + T(' hampir · ', ' nearly due · ') + B.Status + T(' rosak', ' down') + (keyed.length ? T(' · meter minggu ini ', ' · meter this week ') + (keyed.length - B.Meter) + ' / ' + keyed.length : '') + '</span>' +
      '<small class="' + (w ? 'sv-amb' : '') + '" id="sv-wait">' + (w ? w + T(' rekod menunggu dihantar', ' records waiting to be sent') : T('Semua sudah dihantar', 'Everything is sent')) + '</small>' + (EA.foto && EA.foto.waiting() ? '<small class="sv-amb" id="sv-fwait">' + EA.foto.waiting() + T(' gambar menunggu dihantar', ' photos waiting to be sent') + '</small>' : '') + '</div>') +
      '<h2 class="sv-h">' + (V ? T('Perlu dibuat oleh penjaga', 'For the keepers to do') : T('Perlu dibuat', 'To do')) + '<small>' + T('Jam atau bulan, mana dahulu', 'Hours or months, whichever comes first') + '</small></h2>' + (todo.map(function (u) { return row(u); }).join('') || '<p class="hint">' + T('Semua sudah.', 'All done.') + '</p>') +
      (rest.length ? '<h2 class="sv-h">' + T('Belum sampai masa', 'Not due yet') + '</h2>' + rest.map(function (u) { return row(u); }).join('') : '') +
      (wait.length ? '<h2 class="sv-h">' + T('Tunggu Liew', 'Waiting for Liew') + '</h2>' + wait.map(function (u) { return row(u); }).join('') : '');
    return wrap(h, T('Servis kenderaan', 'Vehicle service'), nm(ctx.estate));
  }
  // ---------- 1.156: Liew's and the Owner's view. One page of boxes, then estates, then machines (YC Lee 30 Dec 2026) ----------
  // Four boxes that need action (to confirm, to prepare, breakdown, no driver), two quiet ones (working, standby) and all
  // machines with a search. Worst first everywhere. Only what the office already sends is used; nothing is keyed here.
  var BOX = { wait: ['Untuk disahkan', 'To confirm'], prep: ['Untuk disediakan', 'To prepare'], bd: ['Rosak', 'Breakdown'], nd: ['Tiada pemandu', 'No driver'], work: ['Bekerja', 'Working'], stby: ['Simpanan', 'Standby'], none: ['Tiada status', 'No status'],
    late: ['Lewat dari tarikh janji', 'Past the promised date'], part: ['Alat ganti', 'Parts'], veh: ['Kenderaan rosak', 'Vehicles broken'] };   // Peringkat baik pulih: these three stand in place of Rosak
  var BOX2 = { prep: ['Servis untuk disediakan', 'Service to prepare'], wait: ['Servis untuk disahkan', 'Service to confirm'] };
  function dys(n, bm, en1, en) { return num(n) + (EA.t(' ' + bm, ' ' + (n === 1 ? en1 : en))); }
  function duePill(u) {
    if (u.stage === 'wait') return ['', T('Untuk disahkan', 'To confirm')];
    if (u.days !== null && u.days < 0) return ['bad', dys(-u.days, 'hari lewat', 'day late', 'days late')];
    if (u.left !== null && u.left < 0) return ['bad', num(-u.left) + ' ' + unitName(u) + T(' lebih', ' over')];
    if ((u.days !== null && u.days === 0) || (u.left !== null && u.left === 0)) return ['bad', u.days === 0 ? T('Sampai masa hari ini', 'Due today') : T('Sampai masa', 'Due')];
    var c = u.stage === 'soon' ? '' : 'gy', soonM = u.left !== null && u.left <= (u.unit === 'km' ? 1000 : 80), soonD = u.days !== null && u.days <= 14;
    if (soonD || (!soonM && u.days !== null)) return [c, dys(u.days, 'hari lagi', 'day left', 'days left')];
    if (u.left !== null) return [c, num(u.left) + ' ' + unitName(u) + T(' lagi', ' left')];
    return ['gy', T('Belum', 'Not yet')];
  }
  function stPill(u) { var s = stOf(u); return [s === 'B' ? 'bad' : s === 'W' ? 'ok' : s === 'S' ? 'gy' : '', T(ST[s][0], ST[s][1])]; }
  function dayPill(u, red) { return [red && u.st.days > 3 ? 'bad' : '', T('Hari ', 'Day ') + num(u.st.days || 1)]; }
  function big9(v) { return v === null ? 1e9 : v; }
  // To prepare: most days late, then most over the meter, then fewest days left.
  function prepSort(x, z) {
    var g = function (u) { return u.days !== null && u.days < 0 ? 0 : u.left !== null && u.left < 0 ? 1 : u.stage === 'due' ? 2 : 3; }, a = g(x), b = g(z);
    if (a !== b) return a - b;
    if (a === 0) return x.days - z.days || big9(x.left) - big9(z.left);
    if (a === 1) return x.left - z.left;
    return big9(x.days) - big9(z.days) || big9(x.left) - big9(z.left);
  }
  function soonSort(x, z) { var r = { due: 0, soon: 1, wait: 2, none: 2 }; return r[x.stage] - r[z.stage] || (x.stage === 'due' || x.stage === 'soon' ? prepSort(x, z) : big9(x.days) - big9(z.days) || big9(x.left) - big9(z.left)); }
  function daySort(x, z) { return (z.st.days || 0) - (x.st.days || 0); }
  function waitAt(u) { var s = u.svc.find(function (x) { return x.id === u.open; }); return s ? String(s.date) + ' ' + String(s.at) : ''; }
  function rpNow(u) { return EA.baiki.now(u, today()); }
  function groups(units) {
    var G = { wait: [], prep: [], bd: [], nd: [], work: [], stby: [], none: [], late: [], part: [], veh: [] };
    units.forEach(function (u) {
      var s = stOf(u);
      if (u.stage === 'wait') G.wait.push(u); else if (u.stage === 'due' || u.stage === 'soon') G.prep.push(u);
      G[s === 'B' ? 'bd' : s === 'N' ? 'nd' : s === 'S' ? 'stby' : s === 'W' ? 'work' : 'none'].push(u);
    });
    if (EA.baiki) {
      G.bd.forEach(function (u) { var n = rpNow(u); if (!n) return; G[n.stage === 4 ? 'part' : 'veh'].push(u); if (n.late) G.late.push(u); });
      G.late.sort(function (x, z) { return rpNow(z).late - rpNow(x).late; });
      ['part', 'veh'].forEach(function (k) { G[k].sort(function (x, z) { return rpNow(z).all - rpNow(x).all; }); });
    }
    G.wait.sort(function (x, z) { return waitAt(x) < waitAt(z) ? -1 : 1; }); G.prep.sort(prepSort); G.bd.sort(daySort); G.nd.sort(daySort); G.work.sort(soonSort); G.stby.sort(soonSort); G.none.sort(soonSort);
    return G;
  }
  function boxPill(u, k) {
    if (k === 'late' || k === 'part' || k === 'veh') { var n = rpNow(u); return k === 'late' ? ['bad', dys(n.late, 'hari lewat', 'day late', 'days late')] : [n.d > 7 ? 'bad' : '', EA.baiki.days(n.d)]; }   // the days at this stage
    return k === 'bd' || k === 'nd' ? dayPill(u, k === 'bd') : k === 'all' ? stPill(u) : duePill(u);
  }
  // One machine on Liew's lists. The red line shows only where two problems meet on one machine.
  function lrow(u, k) {
    var s = stOf(u), p = boxPill(u, k), l2 = '', x = '';
    if (k === 'late' || k === 'part' || k === 'veh') {
      var n = rpNow(u);
      return '<button type="button" class="sv-row" data-o="' + esc(u.est + '|' + u.reg) + '">' + ico(u) + '<span><b>' + esc(u.reg) + '</b><small>' + esc(nm(u.est)) + ' · ' + esc(n.fault || u.st.why || T('rosak', 'breakdown')) + ' · ' + T('rosak ', 'broken ') + EA.baiki.days(n.all) + '</small><small><b>' + n.stage + '. ' + esc(EA.baiki.full(n.k)) + '</b></small></span><span class="sv-p ' + p[0] + '">' + esc(p[1]) + '</span></button>';
    }
    if (k === 'bd') { l2 = esc(u.st.why || T('rosak', 'breakdown')); if (u.stage === 'due') x = T('Servis juga lewat', 'Service is also late'); }
    else if (k === 'nd') { if (u.stage === 'due') x = T('Servis juga lewat', 'Service is also late'); }
    else if (k === 'all') l2 = esc(u.model);
    else { l2 = typeName(typeNow(u), true); if (k === 'prep') x = s === 'B' ? T('Juga rosak', 'Also broken down') : s === 'N' ? T('Juga tiada pemandu', 'Also no driver') : ''; }
    return '<button type="button" class="sv-row" data-o="' + esc(u.est + '|' + u.reg) + '">' + ico(u) + '<span><b>' + esc(u.reg) + '</b><small>' + esc(nm(u.est)) + ' · ' + esc(kd(u)) + (l2 ? ' · ' + l2 : '') + '</small>' + (x ? '<small class="sv-x">' + x + '</small>' : '') + '</span><span class="sv-p ' + p[0] + '">' + esc(p[1]) + '</span></button>';
  }
  function mach(n) { return num(n) + T(' jentera', n === 1 ? ' machine' : ' machines'); }
  function allList(units) {
    var q = String(lv.q || '').toUpperCase().replace(/\s+/g, '');
    return units.filter(function (u) { return (!lv.fe || u.est === lv.fe) && (!lv.fk || u.kind === lv.fk) && (!q || String(u.reg).toUpperCase().indexOf(q) >= 0); })
      .sort(function (x, z) { return x.reg < z.reg ? -1 : x.reg > z.reg ? 1 : 0; });
  }
  function allRows(units) {
    var l = allList(units);
    return '<p id="sv-cnt"><b>' + num(l.length) + T(' daripada ', ' of ') + mach(units.length) + '</b></p>' + (l.map(function (u) { return lrow(u, 'all'); }).join('') || '<p class="hint">' + T('Tiada', 'None') + '</p>');
  }
  function uniq(l) { return l.filter(function (x, i) { return x && l.indexOf(x) === i; }); }
  function allPage(units) {
    var ests = uniq(units.map(function (u) { return u.est; })), kinds = uniq(units.map(function (u) { return u.kind; }));
    if (lv.fe && ests.indexOf(lv.fe) < 0) lv.fe = ''; if (lv.fk && kinds.indexOf(lv.fk) < 0) lv.fk = '';
    var chips = function (lab, attr, on, list, name) { return '<div class="sv-chips" role="group" aria-label="' + lab + '"><button type="button" ' + attr + '="" aria-pressed="' + !on + '">' + T('Semua', 'All') + '</button>' + list.map(function (c) { return '<button type="button" ' + attr + '="' + esc(c) + '" aria-pressed="' + (on === c) + '">' + esc(name(c)) + '</button>'; }).join('') + '</div>'; };
    return wrap('<label class="sv-f">' + T('Cari no. plat', 'Search by plate no.') + '<input id="sv-q" type="search" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="' + T('cth. 8008', 'e.g. 8008') + '" value="' + esc(lv.q || '') + '"></label>' +
      chips(T('Estet', 'Estate'), 'data-fe', lv.fe, ests, nm) + chips(T('Jenis', 'Kind'), 'data-fk', lv.fk, kinds, function (c) { return kd({ kind: c }); }) +
      '<div class="sv-list" id="sv-all">' + allRows(units) + '</div>', T('Semua jentera', 'All machines'), mach(units.length));
  }
  // Liew's page: what is past its promised date first, then parts, vehicles, service. The same on his Hari ini and here.
  function myPage(G, units, box, quiet, first) {
    var hr = function (u) { return T('paling lama ', 'longest ') + EA.baiki.days(rpNow(u).all); };
    return '<div class="sv-kot sv-my">' + box('late', 'sv-red', first(G.late, function (u) { return u.reg + ' · ' + boxPill(u, 'late')[1]; })) +
      box('part', 'sv-amb', first(G.part, hr)) + box('veh', 'sv-red', first(G.veh, hr)) +
      box('prep', G.prep.some(late) ? 'sv-red' : 'sv-amb', first(G.prep, function (u) { return duePill(u)[1]; })) + box('wait', 'sv-amb', first(G.wait, function (u) { return T('paling lama ', 'oldest ') + dmy(waitAt(u).slice(0, 10)); })) +
      (G.none.length ? '<button type="button" class="sv-ns" data-k="none"><span>' + T(BOX.none[0], BOX.none[1]) + '<small>' + T('Estet belum kunci status', 'The estate has not keyed a status') + '</small></span><b class="sv-amb">' + G.none.length + '</b></button>' : '') + '</div>' +
      '<div class="sv-kot sv-q">' + quiet('nd') + quiet('work') + quiet('stby') + quiet2(units) + '</div>';
  }
  function quiet2(units) { return '<button type="button" data-k="all"><span>' + T('Semua jentera', 'All machines') + '</span><b>' + num(units.length) + '</b></button>'; }
  function kotak(a, units) {
    var G = groups(units), k = lv.box;
    if (k === 'all') return allPage(units);
    if (BOX[k]) {
      var list = G[k], inner;
      if (lv.est) list = list.filter(function (u) { return u.est === lv.est; });
      if (!list.length) inner = '<p class="hint">' + T('Tiada', 'None') + '</p>';
      else if (lv.est || list.length <= 3 || k === 'late' || k === 'part' || k === 'veh') inner = list.map(function (u) { return lrow(u, k); }).join('');
      else inner = uniq(list.map(function (u) { return u.est; })).map(function (e) {
        var m = list.filter(function (u) { return u.est === e; }), p = boxPill(m[0], k);
        return '<button type="button" class="sv-row" data-e="' + esc(e) + '"><span><b>' + esc(nm(e)) + '</b><small>' + mach(m.length) + '</small></span><span class="sv-p ' + p[0] + '">' + esc(p[1]) + '</span></button>';
      }).join('');
      return wrap(toastHtml() + inner, T(BOX[k][0], BOX[k][1]), (lv.est ? nm(lv.est) + ' · ' : '') + mach(list.length));
    }
    lv.box = ''; lv.est = ''; lv.my = bk(a);
    var first = function (l, f) { return l.length ? f(l[0]) : T('Tiada', 'None'); };
    var box = function (key, cls, line) {
      var n = G[key].length;
      return '<button type="button" data-k="' + key + '"><b class="sv-n ' + (n ? cls : 'sv-mut') + '">' + n + '</b><span>' + T((lv.my && BOX2[key] || BOX[key])[0], (lv.my && BOX2[key] || BOX[key])[1]) + '</span><small>' + esc(line) + '</small></button>';
    };
    var quiet = function (key) { return '<button type="button" data-k="' + key + '"><span>' + T(BOX[key][0], BOX[key][1]) + '</span><b>' + G[key].length + '</b></button>'; };
    if (bk(a)) return wrap((lv.at === 'home' ? '' : whoSeg() + toastHtml()) + myPage(G, units, box, quiet, first), T('Kenderaan & jentera · semua estet', 'Vehicles & machines · all estates'), mach(units.length));
    return wrap(whoSeg() + toastHtml() +
      '<h2 class="sv-h">' + T('Perlu tindakan', 'Needs action') + '</h2><div class="sv-kot">' +
      box('wait', 'sv-amb', first(G.wait, function (u) { return T('paling lama ', 'oldest ') + dmy(waitAt(u).slice(0, 10)); })) +
      box('prep', G.prep.some(late) ? 'sv-red' : 'sv-amb', first(G.prep, function (u) { return duePill(u)[1]; })) +
      box('bd', 'sv-red', first(G.bd, function (u) { return T('hari ', 'day ') + num(u.st.days || 1); })) +
      box('nd', 'sv-amb', first(G.nd, function (u) { return T('hari ', 'day ') + num(u.st.days || 1); })) +
      (G.none.length ? '<button type="button" class="sv-ns" data-k="none"><span>' + T(BOX.none[0], BOX.none[1]) + '<small>' + T('Estet belum kunci status', 'The estate has not keyed a status') + '</small></span><b class="sv-amb">' + G.none.length + '</b></button>' : '') + '</div>' +
      '<h2 class="sv-h">' + T('Berjalan baik', 'Running fine') + '</h2><div class="sv-kot sv-q">' + quiet('work') + quiet('stby') + '</div>' +
      '<button type="button" class="btn btn-ghost sv-allb" data-k="all">' + T('Semua ' + num(units.length) + ' jentera', 'All ' + mach(units.length)) + '</button>',
      T('Servis kenderaan · semua estet', 'Vehicle service · all estates'), mach(units.length));
  }
  // The machine page for Liew and the Owner: each fact in one place. A broken machine or one with no driver gets buttons;
  // any other machine shows its service at once. Past no-driver periods do not reach the phone yet, so there is no Pemandu button.
  function sejarah(u, a) {
    var t = a.today, from = dAdd(t, -89), n = 0, d = 0, why = {}, rep = '';
    u.bd.forEach(function (b) {
      var end = b.to || dAdd(t, 1); if (end <= from) return;
      n++; d += Math.max(1, dDiff(b.from < from ? from : b.from, end));
      if (b.why) { why[b.why] = (why[b.why] || 0) + 1; if (why[b.why] === 2) rep = b.why; }
    });
    var past = u.bd.filter(function (b) { return !!b.to; });
    return '<div class="sv-sum sv-two"><div><b>' + n + '</b>' + T('rosak dalam 90 hari', 'breakdowns in 90 days') + '</div><div><b>' + d + '</b>' + T('hari rosak dalam 90 hari', 'days down in 90 days') + '</div></div>' +
      (rep ? '<p class="sv-red"><b>' + T('Rosak berulang', 'Repeat fault') + ' · ' + esc(rep) + '</b></p>' : '') +
      '<h2 class="sv-h">' + T('Rosak sebelum ini', 'Earlier breakdowns') + '<small>' + T('Terbaru dahulu', 'Newest first') + '</small></h2>' +
      (past.map(function (b) { return '<div class="sv-row"><span><b>' + dmy(b.from) + ' · ' + esc(b.why || T('rosak', 'breakdown')) + '</b></span><span class="sv-p gy">' + dys(b.days, 'hari', 'day', 'days') + '</span></div>' + (bk(a) && b.rp && b.rp.length ? EA.baiki.log(b, t) : ''); }).join('') || '<p class="hint">' + T('Tiada', 'None') + '</p>');
  }
  function statusL(u, a) {
    if (bk(a) && rpNow(u)) {
      var n9 = rpNow(u), b9 = n9.b;
      return EA.baiki.ask(u, form.rp || {}, a.today, canConf(ctx.user)) + (form.rp && (form.rp.k || form.rp.q) ? '' :
        '<h2 class="sv-h">' + T('Peringkat', 'Stages') + '<small>' + esc(u.st.why || '') + ' · ' + T('rosak sejak ', 'broken since ') + dmy(b9.from) + ', ' + EA.baiki.days(n9.all) + '</small></h2>' + EA.baiki.log(b9, a.today) + (b9.id && !/^DEMO-/.test(b9.id) ? picBox(u.est, b9.id, 1) : '') + spare(u, a));
    }
    var s = stOf(u), since = '<dt>' + T('Sejak', 'Since') + '</dt><dd>' + (dmy(u.st.since) || '—') + ' · ' + T('hari ', 'day ') + num(u.st.days || 1) + '</dd>';
    if (s !== 'B') return '<dl class="sv-kv">' + since + '</dl>';
    var cur = u.bd[0] && !u.bd[0].to ? u.bd[0] : null;
    return '<dl class="sv-kv"><dt>' + T('Apa yang rosak', 'What is broken') + '</dt><dd>' + esc(u.st.why || '—') + '</dd>' + since + '</dl>' + (cur && cur.id ? picBox(u.est, cur.id, 1) : '') + spare(u, a);
  }
  function spare(u, a) {
    var sp = a.units.filter(function (x) { return x !== u && x.kind === u.kind && x.st.st === 'S'; }).sort(function (x, z) { return (z.est === u.est) - (x.est === u.est) || (x.reg < z.reg ? -1 : 1); });
    return '<h2 class="sv-h">' + T('Jentera ganti', 'Spare') + '<small>' + T('Jenis sama, dalam simpanan', 'Same kind, on standby') + '</small></h2>' +
      (sp.map(function (x) { return '<div class="sv-row sv-sp">' + ico(x) + '<span><b>' + esc(x.reg) + '</b><small>' + esc(nm(x.est)) + (x.model ? ' · ' + esc(x.model) : '') + '</small></span></div>'; }).join('') || '<p class="hint">' + T('Tiada', 'None') + '</p>');
  }
  function servisL(u, a, s) {
    var p = duePill(u), h = '<div class="sv-row"><span><b>' + (s ? T('Servis ini', 'This service') : T('Servis seterusnya', 'Next service') + ' · ' + typeName(u.next)) + '</b></span><span class="sv-p ' + p[0] + '">' + esc(p[1]) + '</span></div>';
    if (s) h += svcView(u, s, true);
    else {
      var items = u.items[u.next] && u.items[u.next].length ? u.items[u.next] : u.items.minor, lastOk = u.svc.find(function (x) { return x.chk && x.chk.r === 'ok'; });
      h += '<div><small class="sv-mut">' + T('Bahan', 'Materials') + '</small>' + items.map(function (x) { return '<div class="sv-ck">• ' + esc(x) + '</div>'; }).join('') + '</div>' +
        (u.back ? '<p class="sv-red"><b>' + T('Dipulangkan · menunggu penjaga kunci semula', 'Sent back · waiting for the keeper to key it again') + '</b></p>' : '') +
        (lastOk ? '<p><small class="sv-mut">' + T('Servis akhir', 'Last service') + '</small>' + dmy(lastOk.date) + ' · ' + (lastOk.bad ? T('meter rosak', 'meter broken') : num(lastOk.meter) + ' ' + unitName(u)) + '</p>' : '');
    }
    return h + '<button type="button" class="btn btn-ghost" data-jd="1">SCHEDULE &amp; HISTORY<small>Jadual &amp; sejarah servis</small></button>';
  }
  function machineL(u, a) {
    var st = stOf(u), s = u.open ? u.svc.find(function (x) { return x.id === u.open; }) : null, h = head(u.reg, nm(u.est) + ' · ' + kd(u));
    if (sub === 1) return h + jadual(u, a, true);
    var tabs = st === 'B' ? ['st', 'hi', 'sv'] : st === 'N' ? ['st', 'sv'] : [], g = !tabs.length ? 'sv' : tabs.indexOf(mg) >= 0 ? mg : s ? 'sv' : 'st';
    var NAME = { st: bk(a) && st === 'B' ? T('Baik pulih', 'Repair') : 'Status', hi: T('Sejarah', 'History'), sv: T('Servis', 'Service') }, sp = stPill(u), x = tabs.length && u.stage === 'due';
    h += toastHtml() + '<div class="sv-box sv-card"><dl class="sv-kv">' + (u.model ? '<dt>Model</dt><dd>' + esc(u.model) + '</dd>' : '') + (u.drv ? '<dt>' + T('Pemandu', 'Driver') + '</dt><dd>' + esc(u.drv) + '</dd>' : '') + '</dl><span class="sv-p ' + sp[0] + '">' + esc(sp[1]) + '</span>' +
      (x ? '<b class="sv-red sv-x">' + T('Servis juga lewat', 'Service is also late') + '</b>' : '') + '</div>';
    if (tabs.length) h += '<div class="sv-seg" id="sv-mg" style="grid-template-columns:repeat(' + tabs.length + ',minmax(0,1fr))">' + tabs.map(function (k) { return '<button type="button" data-g="' + k + '" aria-pressed="' + (k === g) + '">' + NAME[k] + '</button>'; }).join('') + '</div>';
    return h + (g === 'st' ? statusL(u, a) : g === 'hi' ? sejarah(u, a) : servisL(u, a, s));
  }
  // Peringkat baik pulih: the estate's three taps, one question on a screen. A status with nothing more to ask is saved at once.
  function step1(u, s) {
    var back = '<button type="button" class="btn btn-ghost" data-nsb="1">BACK TO THE LAST QUESTION<small>Balik ke soalan tadi</small></button>', e = '<p id="sv-err" class="sv-err" role="alert"></p>';
    var ans = function (at, k, t, s2) { return '<button type="button" class="sv-ans" ' + at + '="' + k + '"><span>' + t + '</span>' + (s2 ? '<small>' + s2 + '</small>' : '') + '</button>'; };
    var tap3 = function (n) { return '<p class="sv-mut">' + T('Tekan ' + n + ' daripada 3', 'Tap ' + n + ' of 3') + '</p>'; };
    if (form.ns === 'B' && !form.why) return tap3(2) + '<h2 class="sv-q1">' + T('Apa yang rosak?', 'What is broken?') + '</h2>' + WHY.map(function (w) { return ans('data-why', w[0], T(w[0], w[1])); }).join('') + back;
    if (form.ns === 'B') return tap3(3) + '<h2 class="sv-q1">' + T('Ambil gambar kerosakan', 'Take a photo of the fault') + '<small>' + T(form.why, (WHY.find(function (w) { return w[0] === form.why; }) || [])[1]) + '</small></h2>' + foto(1, 'AMBIL GAMBAR DAN SIMPAN', 'TAKE A PHOTO AND SAVE', 'Disimpan sendiri selepas gambar diambil', 'It is saved by itself once the photo is taken') + e + back;
    if (s === 'B' && form.ns === undefined) return '<p><b class="sv-red">' + T('Rosak sejak ', 'Broken since ') + dmy(u.st.since) + ' · ' + EA.baiki.days(u.st.days) + '</b><small class="sv-mut">' + esc(u.st.why || '') + '</small></p>' + (rpNow(u) ? EA.baiki.log(rpNow(u).b, today()) : '') +
      '<button type="button" class="btn btn-main" data-fix="1">BACK TO WORK<small>KERJA SEMULA</small></button><p class="hint">' + T('Tekan bila jentera betul-betul sudah kerja.', 'Press only when the machine is really working again.') + '</p>' + e + '<button type="button" class="btn btn-ghost" data-ns="X">ANOTHER STATUS<small>Tukar status lain</small></button>';
    return '<h2 class="sv-q1">' + T('Status hari ini?', 'Status today?') + '</h2>' + ['W', 'S', 'B', 'N'].filter(function (k) { return k !== 'B' || s !== 'B'; }).map(function (k) { return ans('data-ns1', k, T(ST[k][0], ST[k][1]), s === k ? T('Status sekarang', 'Status now') : ''); }).join('') + e;
  }
  function saveSt(pu) {
    var rst = save('FL_STATUS', pu.est, { reg_no: pu.reg, state: form.ns, why: form.ns === 'B' ? form.why : '', photos: form.ns === 'B' ? 1 : 0, note: '' });
    if (form.ns === 'B') putPics(rst, pu.est, pu.reg, ['rosak']);
    toast = pu.reg + ' · ' + T(ST[form.ns][0], ST[form.ns][1]) + (form.ns === 'B' ? T(' · Liew nampak terus', ' · Liew sees it at once') : ''); pick = ''; form = {}; draw(); window.scrollTo(0, 0);
  }
  function saveRp(u, step, note, ready, undo) {
    var n = rpNow(u); if (!n) return;
    save('FL_REPAIR', u.est, { bd: n.b.key, reg_no: u.reg, step: step, note: note || '', ready: ready || '', undo_of: undo || '' });
    toast = undo ? T('Langkah akhir dibuang · ', 'The last step was taken back · ') + u.reg : u.reg + ' · ' + EA.baiki.full(step); form = {}; draw(); window.scrollTo(0, 0);
  }
  function statusPick(u) {
    var s = stOf(u), h = head(u.reg, kd(u) + ' · ' + nm(u.est) + T(' · status sekarang: ', ' · status now: ') + T(ST[s][0], ST[s][1]));
    if (bk(data())) return h + step1(u, s);
    if (s === 'B' && form.ns === undefined) return h + '<p><b class="sv-red">' + T('Rosak sejak ', 'Down since ') + dmy(u.st.since) + ' · ' + u.st.days + T(' hari', ' days') + '</b><small class="sv-mut">' + esc(u.st.why || '') + '</small></p><button type="button" class="btn btn-main" data-fix="1">REPAIRED<small>SUDAH BAIK · ' + T('kerja semula hari ini', 'back to work today') + '</small></button><button type="button" class="btn btn-ghost" data-ns="X">ANOTHER STATUS<small>Tukar status lain</small></button>';
    return h + '<h2 class="sv-h">' + T('Status baharu', 'New status') + '<small>' + T('Mulai hari ini', 'From today') + '</small></h2><div class="sv-two">' + ['W', 'S', 'B', 'N'].map(function (k) { return '<button type="button" class="sv-foto' + (form.ns === k ? ' on' : '') + '" data-ns="' + k + '"><b>' + T(ST[k][0], ST[k][1]) + '</b></button>'; }).join('') + '</div>' +
      (form.ns === 'B' ? '<h2 class="sv-h">' + T('Apa yang rosak?', 'What is wrong?') + '</h2><div class="sv-chips">' + WHY.map(function (w) { return '<button type="button" data-why="' + w[0] + '" aria-pressed="' + (form.why === w[0]) + '">' + T(w[0], w[1]) + '</button>'; }).join('') + '</div>' + foto(1, 'Ambil gambar', 'Take a photo', 'Satu gambar kerosakan', 'One photo of the fault') : '') +
      '<div class="sv-sticky"><p id="sv-err" class="sv-err" role="alert"></p><button type="button" class="btn btn-main" data-ssave="1">SAVE THE STATUS<small>SIMPAN STATUS</small></button></div>';
  }
  function html() {
    var a = data(), k = key(ctx.estate, wide());
    if (!a) return head(T('Servis kenderaan', 'Vehicle service'), nm(ctx.estate)) + whoSeg() + '<p class="hint" id="sv-wait0">' + (bad[k] === 'old' ? T('Pejabat belum ada servis kenderaan. Pemilik perlu kemas kini skrip pejabat.', 'The office has no vehicle service yet. The Owner must update the office script.') :
      bad[k] ? T('Tiada jawapan pejabat. Cuba bila ada isyarat.', 'No answer from the office. Try when there is signal.') : T('Sedang tanya pejabat…', 'Asking the office…')) + '</p>';
    if (pick) { var pu = find(a, pick); if (pu) return statusPick(pu); pick = ''; }
    if (open) { var u = find(a, open); if (u) return machine(u, a); open = ''; }
    return listHtml(a);
  }
  // ---------- saving and asking ----------
  function keep() {
    var q = function (s) { return el.querySelector(s); };
    if (q('#sv-dt')) form.dt = q('#sv-dt').value;
    if (q('#sv-m')) form.m = q('#sv-m').value;
    if (q('#sv-n')) form.n = q('#sv-n').value;
    if (q('#sv-bn')) form.bn = q('#sv-bn').value;
    if (q('#sv-an')) form.an = q('#sv-an').value;
    if (q('#rp-n') && form.rp) form.rp.n = q('#rp-n').value;
    if (q('#rp-d') && form.rp) form.rp.d = q('#rp-d').value;
    if (q('[data-i]')) form.x = [].slice.call(el.querySelectorAll('[data-i]')).filter(function (c) { return c.checked; }).map(function (c) { return Number(c.dataset.i); });
  }
  function dif() {
    var a = data(); if (!a) return;
    var e = el.querySelector('#sv-m'), o = el.querySelector('#sv-dif'), u = open && find(a, open);
    if (e && o && u) {
      var v = Number(e.value.replace(/\D/g, '')) || 0, d = v - u.last.meter, big = u.ivm ? u.ivm * 6 : 1500;
      o.className = 'sv-dif ' + (!v ? '' : d <= 0 || d > big ? 'sv-red' : 'sv-okt');
      o.textContent = !v ? '' : d <= 0 ? T('Lebih rendah daripada servis lepas', 'Lower than the last service') : d > big ? '+' + num(d) + ' ' + unitName(u) + T(' · besar sangat, semak semula', ' · very large, check again') : '+' + num(d) + ' ' + unitName(u) + T(' sejak servis lepas', ' since the last service');
    }
    el.querySelectorAll('[data-mt]').forEach(function (x) {
      var m = a.units.find(function (z) { return z.est === ctx.estate && z.reg === x.dataset.mt; }), out = el.querySelector('[data-md="' + x.dataset.mt + '"]'), val = Number(x.value.replace(/\D/g, '')) || 0;
      if (!m || !out) return; var dd = val - m.cur, bad2 = dd < 0 || (m.unit !== 'km' && dd > 400);
      out.className = 'sv-dif ' + (!val ? '' : bad2 ? 'sv-red' : 'sv-okt');
      out.textContent = !val ? '' : dd < 0 ? T('Lebih rendah daripada bacaan lepas', 'Lower than the last reading') : bad2 ? '+' + num(dd) + T(' jam seminggu · semak semula', ' hours in a week · check again') : '+' + num(dd) + ' ' + unitName(m) + T(' minggu ini', ' this week');
    });
  }
  function err(t) { draw(); var e = el.querySelector('#sv-err'); if (e) e.textContent = t; dif(); }
  function save(tabName, est, fields) {
    var r = EA.save(tabName, 'FL', est, fields), me = EA.currentUser() || {};
    [key(ctx.estate, false), key(ctx.estate, true)].forEach(function (k) { var a = EA.local.get(k, null); if (a && a.units) { a.today = today(); lay(a, tabName, r, me); EA.local.set(k, a); } });
    setTimeout(async function () { try { if (EA.send) await EA.send(); } catch (e) {} askedAt = {}; ask(); }, 50);
    return r;
  }
  async function ask() {
    if (EA.foto) EA.foto.sendAll().then(function (n) { if (n && el && document.body.contains(el) && !el.querySelector('#sv-m, #sv-n, #sv-bn, #sv-an, #rp-n, #rp-d, [data-mt]')) draw(); }).catch(function () {});   // 1.146
    var all = wide(), k = key(ctx.estate, all); if (busy === k) return; busy = k; askedAt[k] = Date.now();
    var j = null; try { j = EA.askFull ? await EA.askFull('servis', { estate: ctx.estate, all: all ? 1 : 0 }) : await EA.ask('servis', { estate: ctx.estate, all: all ? 1 : 0 }); } catch (e) {}
    busy = '';
    if (j && j.ok && j.units) { bad[k] = ''; EA.local.set(k, { at: j.at, today: j.today, units: j.units, keeper: j.keeper, liew: j.liew, rp: j.rp, ready: j.ready || null }); }
    else bad[k] = j && /unknown_action|bad_action/.test(String(j.error)) ? 'old' : 'no';
    if (!location.hash) hdraw();
    if (el && document.body.contains(el) && !el.hidden && location.hash.indexOf('fleet') >= 0 && !el.querySelector('#sv-m, #sv-n, #sv-bn, #sv-an, #rp-n, #rp-d, [data-mt]')) draw();
  }
  // One material ticked: only what the tick changes is put right (the ALL CHANGED button, step 2's mark, the count on the button).
  function ticked() {
    var bx = [].slice.call(el.querySelectorAll('[data-i]')), n = bx.filter(function (x) { return x.checked; }).length, all = el.querySelector('[data-all]');
    function texts(b, f) { if (!b) return; var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), t; while ((t = w.nextNode())) { var v = f(t.nodeValue); if (v !== t.nodeValue) t.nodeValue = v; } }   // the button's own words, in the language it shows
    var first = true; texts(all, function (v) { if (!first || !v.trim()) return v; first = false; return (n === bx.length ? '✓ ' : '') + v.replace(/^\s*✓\s*/, ''); });
    var st = all && all.closest('.sv-st'), sn = st && st.querySelector('.sv-sn'), done;
    if (sn) { sn.classList.toggle('d', n > 0); sn.textContent = n > 0 ? '✓' : '2'; }
    done = el.querySelectorAll('.sv-st .sv-sn.d').length; texts(el.querySelector('[data-save]'), function (v) { return v.replace(/\d(?= \/ 3)/, String(done)); });
  }
  function draw() {
    var f = document.activeElement && document.activeElement.id === 'sv-q';   // 1.156: the search box keeps the keyboard when the office answers
    var y0 = window.scrollY; el.style.minHeight = el.offsetHeight + 'px';   // the page keeps its height while it is rebuilt, so a phone does not jump
    el.innerHTML = '<div class="sv">' + html() + '</div>'; wire(); dif(); loadPics();
    el.style.minHeight = ''; if (window.scrollY !== y0) window.scrollTo(0, y0);
    var q = f && el.querySelector('#sv-q'); if (q) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) {} }
  }
  function wire() {
    var a = data(), u = a && open ? find(a, open) : null;
    el.querySelector('#sv-back').onclick = function () {
      if (form.rev) { form.rev = 0; draw(); return; }
      if (form.au) { open = ''; form = {}; sub = 0; draw(); return; }
      if (view() === 'L' && !pick) {   // 1.156: one layer up
        if (open && sub) { sub = 0; cm = 0; draw(); return; }
        if (open) { open = ''; form = {}; mg = ''; draw(); window.scrollTo(0, 0); return; }
        if (lv.est) { lv.est = ''; draw(); return; }
        if (lv.box && lv.home) { lv = { box: '', est: '', q: '', fe: '', fk: '' }; toast = ''; location.hash = ''; return; }
        if (lv.box) { lv = { box: '', est: '', q: '', fe: '', fk: '' }; toast = ''; draw(); return; }
      }
      if (open || pick) { open = ''; pick = ''; form = {}; sub = 0; cm = 0; draw(); return; }
      location.hash = '';
    };
    el.oninput = function (e) { var t = e.target, er = el.querySelector('#sv-err'); if (er) er.textContent = '';   // 1.145: the red line goes once he types again
      if (t.id === 'sv-m') dif(); if (t.dataset && t.dataset.mt) { mt[t.dataset.mt] = t.value; dif(); }
      if (t.id === 'sv-q') { lv.q = t.value; var qa = data(), box = el.querySelector('#sv-all'); if (qa && box) box.innerHTML = allRows(qa.units); } };
    el.onchange = function (e) {
      var t = e.target; if (!t.dataset) return;
      if (t.dataset.i) { keep(); ticked(); }   // 31 Dec 2026: a tick stays on the page as it is. Building the whole page again made a phone jump to another place
      else if (t.dataset.f && t.files && t.files.length) {
        keep(); var fn = t.dataset.f, fileF = t.files[0], fu = (open || pick) && data() ? find(data(), open || pick) : null, f0 = form;
        if (!EA.foto) { form['f' + fn] = 1; draw(); return; }
        form['f' + fn] = 2; draw();                                   // 2 = being made small
        EA.foto.take(fileF, stamp(fu ? fu.reg : '')).then(function (pc) { if (f0 !== form) return; keep(); form['f' + fn] = 1; form['d' + fn] = pc.data; if (pick && fu && form.ns === 'B' && form.why && bk(data())) { saveSt(fu); return; } draw(); })
          .catch(function () { if (f0 !== form) return; keep(); form['f' + fn] = 0; delete form['d' + fn]; err(T('Gambar tidak dapat dibaca. Ambil semula.', 'The photo could not be read. Take it again.')); });
      }
    };
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b || b.id === 'sv-back' || !el.contains(b)) return;
      var g = b.dataset;
      if (g.w) { who = 'PLAO'.charAt(Number(g.w)); tab = 0; open = ''; pick = ''; form = {}; toast = ''; lv = { box: '', est: '', q: '', fe: '', fk: '' }; mg = ''; draw(); return; }
      if (g.t) { tab = Number(g.t); toast = ''; form = {}; draw(); return; }
      if (g.o) { open = g.o; sub = 0; cm = 0; form = {}; toast = ''; mg = ''; draw(); window.scrollTo(0, 0); return; }
      if (g.rnd && a) { pick5(a); draw(); return; }
      if (g.au) { var ap = g.au.split('|'); open = ap[0] + '|' + ap[1]; sub = 0; cm = 0; form = { au: ap[2] }; toast = ''; draw(); window.scrollTo(0, 0); return; }
      if ((g.aok || g.abad) && u && form.au) {
        keep(); var sx = u.svc.find(function (x) { return x.id === form.au; }), an = String(form.an || '').trim(); if (!sx) return;
        if (g.abad && !an) return err(T('Tulis apa isunya.', 'Write what the issue is.'));
        save('FL_AUDIT', u.est, { svc_id: sx.id, reg_no: u.reg, result: g.aok ? 'ok' : 'issue', note: an }); toast = u.reg + ' · ' + (g.aok ? T('✓ Betul', '✓ Right') : T('✗ Ada isu', '✗ Issue')); open = ''; form = {}; draw(); return;
      }
      if (g.tick) {
        b.disabled = true;
        EA.askFull('adminSwitch', { which: 'svcReady', estate: ctx.estate, item: g.tick, on: g.on === '1' }).then(function (j) {
          if (!j || !j.ok) { b.disabled = false; var ee = el.querySelector('#sv-err'); if (ee) ee.textContent = T('Tidak disimpan. Perlu isyarat; cuba lagi.', 'Not saved. It needs signal; try again.'); return; }
          askedAt = {}; ask();
        });
        return;
      }
      if (g.k) { lv = { box: g.k, est: '', q: '', fe: '', fk: '' }; toast = ''; draw(); window.scrollTo(0, 0); return; }   // 1.156: a box, an estate, a filter, a button on the machine page
      if (g.e) { lv.est = g.e; draw(); window.scrollTo(0, 0); return; }
      if (g.fe !== undefined) { lv.fe = g.fe; draw(); return; }
      if (g.fk !== undefined) { lv.fk = g.fk; draw(); return; }
      if (g.g) { keep(); mg = g.g; form.back = 0; draw(); return; }
      if (g.jd) { sub = 1; cm = 0; draw(); window.scrollTo(0, 0); return; }
      if (g.sub) { keep(); sub = Number(g.sub); cm = 0; draw(); return; }
      if (u && (g.rk || g.rn || g.rd !== undefined || g.rod || g.rdate || g.rb || g.ru)) {   // Peringkat baik pulih: Liew's answers
        keep(); var rp = form.rp = form.rp || {}, nw = rpNow(u); toast = '';
        if (!nw || !canConf(ctx.user)) { form = {}; draw(); return; }
        if (g.rb) { if (rp.od) rp.od = 0; else form.rp = rp.k && rp.q ? { q: rp.q } : {}; draw(); return; }
        if (g.ru) { var lr = nw.b.rp[nw.b.rp.length - 1]; if (lr) saveRp(u, lr.k, '', '', lr.id); return; }
        if (g.rn) { if (!String(rp.n || '').trim()) return err(T('Tulis apa yang rosak.', 'Write what is wrong.')); saveRp(u, 'fnd', String(rp.n).trim()); return; }
        if (g.rod) { rp.od = 1; draw(); return; }
        if (g.rdate) { if (!/^\d{4}-\d{2}-\d{2}$/.test(rp.d || '') || rp.d < today()) return err(T('Pilih tarikh, hari ini atau selepasnya.', 'Pick a date, today or later.')); saveRp(u, rp.k, '', rp.d); return; }
        if (g.rd !== undefined) { saveRp(u, rp.k, '', g.rd); return; }
        if (g.rk[0] === '#') { rp.q = g.rk; delete rp.k; } else if (g.rk === 'fnd' || EA.baiki.READY[g.rk]) rp.k = g.rk; else { saveRp(u, g.rk); return; }
        draw(); window.scrollTo(0, 0); return;
      }
      if (g.big) { b.classList.toggle('big'); return; }   // 1.146: tap a picture to see it large, tap again to make it small
      if (g.cm) { cm += Number(g.cm); draw(); return; }
      if (g.p) { pick = g.p; form = {}; toast = ''; draw(); window.scrollTo(0, 0); return; }
      if (g.day) { keep(); form.d = g.day; draw(); return; }
      if (g.by) { keep(); form.by = g.by; draw(); return; }
      if (g.bad) { keep(); form.bad = !form.bad; draw(); return; }
      if (g.all && u) { keep(); var n = (u.items[u.next] && u.items[u.next].length ? u.items[u.next] : u.items.minor).length; form.x = (form.x || []).length === n ? [] : Array.from({ length: n }, function (_, i) { return i; }); draw(); return; }
      if (g.edit) { form.rev = 0; draw(); return; }
      if (g.save && u) {
        keep(); var v = mval(), d = dateOf();
        if (form.d === 'other' && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > today())) return err(T('Pilih tarikh servis, tidak lewat daripada hari ini.', 'Pick the service date, not later than today.'));
        if (!form.bad && !(v > u.last.meter)) return err('1 · ' + T('Isi meter (lebih daripada ' + num(u.last.meter) + '), atau tekan Meter rosak.', 'Key the meter (more than ' + num(u.last.meter) + '), or tap Meter broken.'));
        if (!(form.x || []).length) return err('2 · ' + T('Tanda bahan yang ditukar.', 'Tick what was changed.'));
        if (photos() < needPhotos()) return err('3 · ' + (form.by === 'bengkel' && form.f1 && form.f2 ? T('Ambil gambar bil bengkel.', 'Take a photo of the workshop bill.') : T('Ambil 2 gambar.', 'Take the 2 photos.')));
        form.rev = 1; draw(); window.scrollTo(0, 0); return;
      }
      if (g.send && u) {
        var items = u.items[u.next] && u.items[u.next].length ? u.items[u.next] : u.items.minor;
        var rs = save('FL_SVC', u.est, { date: dateOf(), reg_no: u.reg, type: u.next, meter: form.bad ? '' : mval(), meter_bad: form.bad ? 'Y' : '', items: (form.x || []).map(function (i) { return items[i]; }).join('|'), done_by: form.by || 'sendiri', photos: photos(), note: form.n || '' });
        putPics(rs, u.est, u.reg, ['meter', 'penapis', 'bil']);
        toast = T('Dihantar kepada Liew · ', 'Sent to Liew · ') + u.reg; open = ''; form = {}; sub = 0; draw(); window.scrollTo(0, 0); return;
      }
      if (g.c && u && u.open) {
        var s = u.svc.find(function (x) { return x.id === u.open; });
        if (s && s.code === ctx.user.code && ctx.user.role !== 'Owner' && !EA.practice()) return err(T('Orang yang kunci tidak boleh sahkan servis yang sama.', 'The person who keyed a service may not confirm it too.'));
        save('FL_SVCCHK', u.est, { svc_id: u.open, reg_no: u.reg, result: 'ok', note: '' }); toast = T('Disahkan · ', 'Confirmed · ') + u.reg; open = ''; form = {}; draw(); return;
      }
      if (g.r) { form.back = 1; draw(); return; }
      if (g.r2 && u && u.open) {
        keep(); if (!String(form.bn || '').trim()) return err(T('Tulis sebabnya, supaya penjaga tahu apa yang perlu dibetulkan.', 'Write the reason, so the keeper knows what to correct.'));
        save('FL_SVCCHK', u.est, { svc_id: u.open, reg_no: u.reg, result: 'back', note: String(form.bn).trim() }); toast = T('Dipulangkan · ', 'Sent back · ') + u.reg; open = ''; form = {}; draw(); return;
      }
      if (g.msave && a) {
        var ks = Object.keys(mt).filter(function (k) { return String(mt[k]).replace(/\D/g, ''); }), wrong = '';
        ks.forEach(function (k) { var m = a.units.find(function (z) { return z.est === ctx.estate && z.reg === k; }); if (m && Number(mt[k].replace(/\D/g, '')) < m.cur) wrong = k; });
        if (!ks.length) return err(T('Isi sekurang-kurangnya satu bacaan.', 'Key at least one reading.'));
        if (wrong) return err(wrong + T(': lebih rendah daripada bacaan lepas.', ': lower than the last reading.'));
        ks.forEach(function (k) { save('FL_METER', ctx.estate, { reg_no: k, meter: Number(mt[k].replace(/\D/g, '')) }); });
        toast = ks.length + T(' bacaan disimpan', ' readings saved'); mt = {}; draw(); return;
      }
      var pu = a && pick ? find(a, pick) : null;
      if (g.nsb) { if (form.why) delete form.why; else form = pu && stOf(pu) === 'B' ? { ns: null } : {}; draw(); return; }
      if (g.ns1 && pu) { form.ns = g.ns1; if (g.ns1 === 'B') { draw(); window.scrollTo(0, 0); } else saveSt(pu); return; }
      if (g.ns) { form.ns = g.ns === 'X' ? null : g.ns; draw(); return; }
      if (g.why) { form.why = g.why; draw(); return; }
      if (g.fix && pu) { save('FL_STATUS', pu.est, { reg_no: pu.reg, state: 'W', why: '', photos: 0, note: '' }); toast = pu.reg + T(' · Kerja semula', ' · Working again'); pick = ''; form = {}; draw(); return; }
      if (g.ssave && pu) {
        if (!form.ns) return err(T('Pilih status.', 'Pick a status.'));
        if (form.ns === 'B' && !form.why) return err(T('Pilih apa yang rosak.', 'Pick what is wrong.'));
        if (form.ns === 'B' && form.f1 !== 1) return err(form.f1 === 2 ? T('Tunggu gambar siap.', 'Wait for the photo to finish.') : T('Ambil satu gambar.', 'Take one photo.'));
        var rst = save('FL_STATUS', pu.est, { reg_no: pu.reg, state: form.ns, why: form.ns === 'B' ? form.why : '', photos: form.ns === 'B' ? 1 : 0, note: '' });
        if (form.ns === 'B') putPics(rst, pu.est, pu.reg, ['rosak']);
        toast = pu.reg + ' · ' + T(ST[form.ns][0], ST[form.ns][1]) + (form.ns === 'B' ? T(' · Liew dimaklumkan', ' · Liew is told') : ''); pick = ''; form = {}; draw(); return;
      }
    };
    var k = key(ctx.estate, wide());
    if (!askedAt[k] || Date.now() - askedAt[k] > 45000) ask();
  }
  EA.roomViews.fleet = {
    render: function (box, c) { var same = ctx && ctx.estate === c.estate; if (same && el === box && el.querySelector('.sv')) keep(); el = box; ctx = c; if (!same) { open = ''; pick = ''; form = {}; mt = {}; tab = 0; lv = { box: '', est: '', q: '', fe: '', fk: '' }; mg = ''; }
      // Liew's line on Hari ini (YC Lee 31 Dec 2026, "Yes") opens the box of services that wait for him
      if (location.hash === '#fleet/wait') { history.replaceState(null, '', '#fleet'); if (EA.svcLiew(ctx.user)) { who = 'L'; open = ''; pick = ''; form = {}; mg = ''; lv = { box: 'wait', est: '', q: '', fe: '', fk: '' }; } }
      draw(); },
    reset: function () { who = ''; tab = 0; open = ''; pick = ''; form = {}; mt = {}; askedAt = {}; toast = ''; lv = { box: '', est: '', q: '', fe: '', fk: '' }; mg = ''; },
    calc: calc,
    // Peringkat baik pulih: Liew's Hari ini. The same boxes; a box opens its list in the room, and BACK comes home.
    home: function (box, c) {
      if (!ctx || ctx.estate !== c.estate || !el || el.hidden || !document.body.contains(el)) ctx = c;
      hb = box; hdraw();
      var k = key(ctx.estate, true); if (!askedAt[k] || Date.now() - askedAt[k] > 45000) ask();
    },
    lateN: function () { var a = ctx && data(); return a && bk(a) ? groups(a.units).late.length : 0; }
  };
  var hb = null;
  function hdraw() {
    if (!hb || !ctx || !EA.baiki.home(ctx.user, ctx.estate)) return;
    var w0 = lv, a = data(); lv = { box: '', est: '', q: '', fe: '', fk: '', at: 'home' };
    hb.innerHTML = '<div class="sv">' + (a && bk(a) ? kotak(a, a.units).replace(/^<div class="room-top">.*?<\/h1>.*?<\/div><\/div>/, '') : '<p class="hint">' + (a ? T('Pejabat perlu dikemas kini dahulu.', 'The office must be updated first.') : T('Sedang tanya pejabat…', 'Asking the office…')) + '</p>') + '</div>';
    lv = w0;
    hb.onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; open = ''; pick = ''; form = {}; sub = 0; mg = ''; toast = ''; lv = { box: b.dataset.k, est: '', q: '', fe: '', fk: '', home: 1 }; location.hash = 'fleet'; window.scrollTo(0, 0); };
  }
})();
