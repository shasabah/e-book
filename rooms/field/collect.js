// Field & Harvest room — screen 3: collect & dispatch (Kutip & hantar).
// v22 (Yu Chen, for the pilot): keyed by the staff only, from the paper. The mandor and the
// loader keep their paper and whiteboard until the app runs smoothly.
// One list of the lots with crop not yet sent to the mill. For each lot:
//   Dikutip (collected to the ramp) starts with the mandor's bunches still in the field;
//   the staff changes it only where the loader's paper differs (a difference becomes a
//   count check on the next morning's chit).
//   Ke lori (on the lorry), shown when there is a lorry, starts ticked with what is at the
//   ramp; the staff unticks a lot that stayed, or lowers it for a part load.
// The office compares all this to work out the backlog in the field and at the ramp.
// A delivery note can be corrected until its lorry has a mill ticket. Nothing is deleted.
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};

  var TAB = 'FH_COLLECT', ROOM = 'FH';   // the delivery note's rows are written by EA.fh.harvest.writeDn
  var K = { draft: 'fh.collectdraft', saved: 'fh.collect' };

  var el, ctx, draft;
  function ui() { return EA.ui; }
  function esc(s) { return EA.ui.esc(s); }
  function $(sel) { return el.querySelector(sel); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function person(id) { var w = EA.lists.worker(id); return w ? w.name : id; }

  function saved() { var from = EA.dayAgo(40); return EA.local.get(K.saved, []).filter(function (s) { return s.date >= from; }); }
  // A lorry keyed today for an earlier DN date (Tarikh DN) belongs to its own day, but stays on today's list so it can be corrected.
  function todays() { return saved().filter(function (s) { return s.estate === ctx.estate && (s.date === EA.today() || s.keyedOn === EA.today()); }); }
  function blank() { return { v: 22, date: EA.today(), estate: ctx.estate, lots: {}, dispatch: blankDis() }; }
  function blankDis() { return { on: false, lot: {}, extra: {}, lorry: '', mill: EA.lists.millsFor(ctx.estate)[0], dn: '', driver: '', ramp_cleared: '', replacing: '', date: '', kind: '', loose: {}, est: false }; }
  function sumOf(o) { return Object.keys(o || {}).reduce(function (a, b) { return a + num(o[b]); }, 0); }
  function loadDraft() {
    var all = EA.local.get(K.draft, {}), d = all[ctx.estate];
    if (!d || d.date !== EA.today() || d.v !== 22) return blank();     // a draft from an older version starts fresh
    var bd = blankDis();
    Object.keys(bd).forEach(function (k) { if (d.dispatch[k] == null) d.dispatch[k] = bd[k]; });
    return d;
  }
  function keepDraft() { var all = EA.local.get(K.draft, {}); all[ctx.estate] = draft; EA.local.set(K.draft, all); }
  function dropDraft() { var all = EA.local.get(K.draft, {}); delete all[ctx.estate]; EA.local.set(K.draft, all); }

  // ---------- the lots, with what is in the field and at the ramp ----------
  function fixing() { return !!draft.dispatch.replacing; }
  function lorryOn() { return fixing() || !!draft.dispatch.on; }
  // Tarikh DN (Brief_Tarikh_DN v1.0, signed by Yu Chen 27 Nov 2026 6:01 pm): the lorry goes on the date on the DN paper, today or
  // up to FIX_DAYS days counting today (the one window, EA.fh.fixFrom). Behind Ciri baru 'tarikhdn'.
  function dateOn() { return !!(EA.baru && EA.baru('tarikhdn', ctx.estate)); }
  function dnFrom() { return EA.fh.fixFrom ? EA.fh.fixFrom() : EA.dayAgo(4); }
  function dnDate() { return lorryOn() && dateOn() && draft.dispatch.date ? draft.dispatch.date : EA.today(); }
  function late() { return dnDate() < EA.today(); }
  // DN buah relai (Brief_DN_Buah_Relai v1.0, signed by YC Lee 28 Dec 2026): a lorry with loose fruit only, kg by block, no bunches.
  // Behind its own Ciri baru 'dnrelai'. A saved loose fruit DN can still be corrected when the switch is off.
  function relaiOn() { return !!(EA.baru && EA.baru('dnrelai', ctx.estate)) || (fixing() && draft.dispatch.wasRelai === true); }
  function relai() { return lorryOn() && draft.dispatch.kind === 'relai' && relaiOn(); }
  // Only the lorry is keyed, not the fruit brought to the ramp: a correction, a late DN, or loose fruit.
  function lorryOnly() { return fixing() || late() || relai(); }
  function rows() {
    var fl = EA.fh.harvest.fieldLeft(ctx.estate);
    return EA.fh.harvest.openLots(ctx.estate, { trip: draft.dispatch.replacing }).map(function (l) {
      // Fruit harvested after the DN date cannot be on that lorry.
      if (late()) {
        l.lines = l.lines.filter(function (h) { return String(h.date).slice(0, 10) <= dnDate(); });
        l.open = l.lines.reduce(function (a, h) { return a + h.bunches; }, 0);
        l.dates = l.dates.filter(function (x) { return String(x).slice(0, 10) <= dnDate(); });
        l.workers = l.workers.filter(function (w) { return l.lines.some(function (h) { return h.worker_id === w; }); });
      }
      var field = Math.max(0, Math.min(fl[l.lot] || 0, l.open));
      return Object.assign(l, { field: field, ramp: l.open - field });
    }).filter(function (l) { return l.open > 0; });
  }
  // Each number starts from the record; draft.lots / draft.dispatch.lot hold only what the staff changed.
  // A lot already collected today (saved earlier on this phone) starts at 0, so it is not counted twice.
  function doneToday() { var m = {}; todays().forEach(function (s) { (s.lines || []).forEach(function (l) { m[l.lot] = true; }); }); return m; }
  function dik(r) {
    var o = draft.lots[r.lot];
    if (lorryOnly()) return 0;
    if (o && o.bunches != null) return num(o.bunches);
    return doneToday()[r.lot] ? 0 : r.field;
  }
  function habis(r) {
    if (lorryOnly()) return '';
    var o = draft.lots[r.lot];
    if (o && o.cleared != null) return o.cleared;
    return r.field > 0 && dik(r) > 0 && dik(r) >= r.field ? 'Y' : '';
  }
  function base(r) { return fixing() ? r.open : late() ? (r.ramp || r.open) : Math.min(r.open, r.ramp + dik(r)); }
  function lorryOf(r) {
    var o = draft.dispatch.lot[r.lot], b = base(r);
    if (!o) return { on: !fixing() && (late() ? r.ramp > 0 : b > 0), n: b };
    return { on: !!o.on, n: o.n == null || o.n === '' ? b : Math.min(num(o.n), r.open) };
  }
  function lorrySel(list) {
    var sel = {};
    if (lorryOn() && !relai()) list.forEach(function (r) { var x = lorryOf(r); if (x.on && x.n > 0) sel[r.lot] = x.n; });
    return sel;
  }

  // For the delivery note's "Estimated tonnage": bunches x this month's bunch weight.
  function abwNow() {
    var b = EA.fh.getBacklog(ctx.estate), t = b && b.tonnage, a = EA.fh.abwOf ? EA.fh.abwOf(t) : 0;
    if (a) return a;
    // v1.39: only tickets with a bunch count make the ABW.
    var m = EA.today().slice(0, 7), mt = 0, n = 0;
    EA.local.get('fh.tickets', []).forEach(function (x) {
      if (x.estate === ctx.estate && x.date.slice(0, 7) === m && Number(x.bunches) > 0 && Number(x.nett) > 0) { mt += Number(x.nett); n += Number(x.bunches); }
    });
    return n ? mt * 1000 / n : 0;
  }
  function looseKg() { return sumOf(draft.dispatch.loose); }
  function kgText(n) { return Number(n || 0).toLocaleString('en-US') + ' kg'; }
  function totals(list) {
    if (relai()) return '<p class="hint" id="cl-dtot">' + EA.t('Jumlah ke lori: <b>', 'Total on the lorry: <b>') + kgText(looseKg()) + '</b> ' + EA.t('buah relai. Tandan di ramp tidak berubah.', 'loose fruit. Bunches at the ramp do not change.') + '</p>';
    var sel = lorrySel(list), n = sumOf(sel) + (lorryOn() ? sumOf(draft.dispatch.extra) : 0), a = abwNow(), after = {};
    list.forEach(function (r) { after[r.block] = (after[r.block] || 0) + r.open - (sel[r.lot] || 0); });
    var bl = Object.keys(after).filter(function (k) { return after[k] > 0; }).sort();
    return (lorryOn() ? '<p class="hint" id="cl-dtot">' + EA.t('Jumlah ke lori: <b>', 'Total on the lorry: <b>') + n + '</b> tandan' +
        (n && a ? ' · ' + EA.t('anggaran', 'estimated') + ' <b>' + (n * a / 1000).toFixed(1) + ' MT</b> (ABW ' + a.toFixed(1) + ' kg)' : '') + '</p>' : '') +
      (bl.length ? '<p class="hint"><b>' + (lorryOn() ? EA.t('Baki blok selepas lori ini', 'Block balance after this lorry') : EA.t('Baki blok', 'Block balance (field + ramp)')) + ':</b> ' +
        bl.map(function (k) { return 'Blk ' + esc(k) + ' ' + after[k] + ' tandan'; }).join(' · ') + '</p>' : '');
  }

  // ---------- the screen ----------
  // v1.112 (Brief_Kerani_DN_Meliau §2): an estate with lorries of its own (LIST_MACHINES serves, from the office with the
  // ramp check) picks the lorry, so no number is typed wrong; "Lain-lain" still lets a hired lorry be typed. An estate
  // with no lorry of its own (Sugut, Paitan) types it, as before.
  function ownRegs() {
    var b = EA.fh.getBacklog ? EA.fh.getBacklog(ctx.estate) : null;
    return ((b && b.ownLorries) || []).map(function (x) { return String(x.reg || '').toUpperCase(); }).filter(String);
  }
  function lorryField(d) {
    var own = ownRegs(), lab = '<label for="cl-lr"><span class="bm">No. lori</span><span class="en">Lorry number</span></label>';
    var text = '<input id="cl-lr" class="text-input" value="' + esc(d.lorry) + '">';
    if (!own.length) return '<div class="field">' + lab + text + '</div>';
    var other = !!d.lorryOther || (!!d.lorry && own.indexOf(String(d.lorry).toUpperCase()) < 0);
    return '<div class="field"><label for="cl-lrs"><span class="bm">No. lori</span><span class="en">Lorry number</span></label>' +
      '<select id="cl-lrs" class="text-input"><option value=""' + (!d.lorry && !other ? ' selected' : '') + '>' + EA.t('— pilih lori —', '— pick the lorry —') + '</option>' +
      own.map(function (r) { return '<option value="' + esc(r) + '"' + (!other && String(d.lorry).toUpperCase() === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') +
      '<option value="__other"' + (other ? ' selected' : '') + '>' + EA.t('Lain-lain (taip)', 'Other (type it)') + '</option></select>' +
      (other ? text : '') + '</div>';
  }
  // ---------- Tandan / Buah relai, and the date on the DN ----------
  function kindBox() {
    if (!lorryOn() || !relaiOn()) return '';
    var r = relai();
    return '<h3 class="cl-q">' + EA.t('Apa dalam lori?', 'What is on the lorry?') + '</h3>' +
      '<div class="choice" role="group" id="cl-kind" aria-label="' + EA.t('Apa dalam lori', 'What is on the lorry') + '">' +
        '<button type="button" class="btn ' + (r ? 'btn-ghost' : 'btn-main') + '" id="cl-k-tandan" aria-pressed="' + (r ? 'false' : 'true') + '">BUNCHES<small>Tandan</small></button>' +
        '<button type="button" class="btn ' + (r ? 'btn-main' : 'btn-ghost') + '" id="cl-k-relai" aria-pressed="' + (r ? 'true' : 'false') + '">LOOSE FRUIT<small>Buah relai</small></button>' +
      '</div>' + (r ? '<p class="hint">' + EA.t('Ada tandan dalam lori? Pilih Tandan.', 'Bunches on the lorry? Choose Bunches.') + '</p>' : '');
  }
  function dateBox() {
    if (!lorryOn() || !dateOn()) return '';
    return '<div class="fields"><div class="field"><label for="cl-date"><span class="bm">Tarikh DN</span><span class="en">Date on the delivery note</span></label>' +
      '<input id="cl-date" type="date" class="text-input" value="' + esc(dnDate()) + '" min="' + esc(dnFrom()) + '" max="' + esc(EA.today()) + '"></div></div>' +
      (late() ? '<p class="warn" id="cl-late"><span class="bm">Lori ini masuk ' + esc(EA.fh.shortDate(dnDate())) + ' (dikunci lewat).' + (relai() ? '' : ' Hanya buah yang dituai pada atau sebelum hari itu. Kutip ke ramp dikunci berasingan.') + '</span>' +
          '<span class="en">This lorry goes on ' + esc(EA.fh.shortDate(dnDate())) + ' (keyed late).' + (relai() ? '' : ' Only fruit harvested on or before that day. Fruit brought to the ramp is keyed separately.') + '</span></p>'
        : '<p class="hint">' + EA.t('DN lewat? Tukar ke tarikh pada kertas DN, sehingga ', 'Late DN? Change it to the date on the DN paper, back to ') + esc(EA.fh.shortDate(dnFrom())) + '.</p>');
  }
  function looseBox() {
    if (!relai()) return '';
    return '<div class="blk-in" id="cl-loose">' + EA.lists.blocksFor(ctx.estate).map(function (b) {
      return '<div class="field"><label for="cl-lk-' + esc(b.block) + '"><span class="bm">Blok ' + esc(b.block) + ' · Buah relai (kg)</span><span class="en">Block ' + esc(b.block) + ' · Loose fruit, kg</span></label>' +
        '<input id="cl-lk-' + esc(b.block) + '" class="text-input" inputmode="numeric" data-lkg="' + esc(b.block) + '" value="' + esc(draft.dispatch.loose[b.block] || '') + '"></div>';
    }).join('') + '</div>' +
      '<label class="inline-check"><input type="checkbox" id="cl-est"' + (draft.dispatch.est ? ' checked' : '') + '> ' + EA.t('Anggaran: kertas DN tiada kg', 'Estimate: the DN paper shows no kg') + '</label>';   // open question 1, yes by YC Lee 28 Dec 2026 11:33 pm
  }
  function wireDn() {
    function kind(k) { return function () { draft.dispatch.kind = k; keepDraft(); render(el, ctx); }; }
    if ($('#cl-k-tandan')) { $('#cl-k-tandan').onclick = kind(''); $('#cl-k-relai').onclick = kind('relai'); }
    if ($('#cl-est')) $('#cl-est').onchange = function () { draft.dispatch.est = this.checked; keepDraft(); };
    if ($('#cl-date')) $('#cl-date').onchange = function () {
      var v = this.value || EA.today();
      if (v > EA.today()) { ui().toast(EA.t('Tarikh DN tidak boleh akan datang.', 'The DN date cannot be in the future.'), 'bad'); v = dnDate(); }
      else if (v < dnFrom()) { problemSheet([tooOld(v)]); v = dnDate(); }
      draft.dispatch.date = v === EA.today() && !fixing() ? '' : v; keepDraft(); render(el, ctx);
    };
    el.querySelectorAll('input[data-lkg]').forEach(function (i) {
      i.oninput = function () { draft.dispatch.loose[i.dataset.lkg] = i.value.replace(/[.,].*$/, '').replace(/\D/g, ''); keepDraft(); drawTot(); };
    });
  }
  function tooOld(v) {
    return ['Tarikh DN ' + EA.fh.shortDate(v) + ' lebih ' + (EA.fh.FIX_DAYS || 5) + ' hari. Beritahu pejabat.', 'DN date ' + EA.fh.shortDate(v) + ' is older than ' + (EA.fh.FIX_DAYS || 5) + ' days. Tell the office.'];
  }
  // The mill ticket already in for this DN (Tiket dulu, DN kemudian): keyed on this phone, or known from the office's reminders.
  function ticketDay(dn) {
    dn = String(dn || '').replace(/\D/g, '').replace(/^0+/, ''); if (!dn) return '';
    var t = EA.local.get('fh.tickets', []).find(function (x) { return x.estate === ctx.estate && !x.trip && String(x.do_no || '').replace(/\D/g, '').replace(/^0+/, '') === dn; });
    return t ? t.date : '';
  }
  function render(container, c) {
    el = container; ctx = c;
    var testing = !EA.roomLive(ctx.room, ctx.estate);
    var head = '<div class="room-top">' +
      '<button type="button" class="back-btn" id="cl-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<div class="grow"><h1>' + EA.t('Ke ramp & lori', 'To the ramp & lorry') + '</h1><span class="brand-sub">' + esc(ctx.estate) + '</span></div>' +
      (testing ? '<span class="test-badge">' + EA.t('UJIAN', 'TEST') + '</span>' : '') + '</div>';
    if (ctx.user.role === 'Worker') {
      // Parked for the pilot (v22): the tractor driver and loader keep the paper; the staff keys it.
      el.innerHTML = head + '<section class="card"><p class="msg"><span class="bm">Belum dibuka untuk pemandu traktor dan pemuat. Teruskan dengan kertas; staf akan isi dalam aplikasi.</span>' +
        '<span class="en">Not open yet for the tractor driver and loader. Keep using the paper; the staff keys it into the app.</span></p></section>';
      $('#cl-back').onclick = function () { location.hash = ''; };
      return;
    }
    draft = loadDraft();
    var d = draft.dispatch;
    el.innerHTML = head + EA.fh.tabs('collect', ctx.user) +
      EA.fh.backlogCard(ctx.estate) +
      (fixing() ? '<p class="warn"><span class="bm">Membetulkan nota hantar DN ' + esc(d.dn) + '. Yang lama kekal; yang baru menggantikannya.</span><span class="en">Correcting a delivery note. The old one stays on record; this one replaces it.</span> <button type="button" class="btn btn-ghost" id="cl-fixstop">STOP<small>Batal betulkan</small></button></p>' : '') +

      // v1.33.1 (Yu Chen, 23 Oct): step 1 is the tractor and loader bringing the FFB to the ramp, with its own
      // button; whether a lorry went is asked after the lots.
      '<section class="card" aria-labelledby="cl-s1"><h2 id="cl-s1"><span class="step">1</span><span class="inline"><span class="bm">Traktor & pemuat → ramp</span> · <span class="en">Tractor & loader to the ramp</span></span></h2>' +
      (lorryOnly() ? '' : '<p class="hint">' + EA.t('Tandan yang dibawa ke ramp. Nombor dari Kerja harian; ubah hanya jika kertas pemuat berbeza.', 'Bunches brought to the ramp. Numbers from Day\'s work; change them only where the loader\'s paper differs.') + '</p>' +
'') +
      '<div id="cl-rows"></div>' +
      (fixing() ? '' : '<h3 class="cl-q">' + EA.t('Lori keluar hari ini?', 'Did a lorry go today?') + '</h3>' +
        '<div class="choice" role="group" aria-label="' + EA.t('Lori hari ini', 'Lorry today') + '">' +
          '<button type="button" class="btn ' + (d.on ? 'btn-main' : 'btn-ghost') + '" id="cl-lorry-yes" aria-pressed="' + (d.on ? 'true' : 'false') + '">A LORRY WENT<small>Ada lori</small></button>' +
          '<button type="button" class="btn ' + (d.on ? 'btn-ghost' : 'btn-main') + '" id="cl-lorry-no" aria-pressed="' + (d.on ? 'false' : 'true') + '">NO LORRY<small>Tiada lori</small></button>' +
        '</div>') + kindBox() + dateBox() + looseBox() +
      (lorryOn() && !relai() ? '<details class="card-sub" id="cl-extra"' + (sumOf(d.extra) ? ' open' : '') + '><summary><span class="bm">Tandan tanpa rekod tuai, ikut blok</span> · <span class="en">Bunches with no harvest record, by block</span></summary>' +
        '<div class="blk-in">' + EA.lists.blocksFor(ctx.estate).map(function (b) {
          return '<div class="field"><label for="cl-db-' + esc(b.block) + '"><span class="bm">Blok ' + esc(b.block) + '</span><span class="en">' + EA.t('tandan', 'bunches') + '</span></label>' +
            '<input id="cl-db-' + esc(b.block) + '" class="text-input" inputmode="numeric" data-dblock="' + esc(b.block) + '" value="' + esc(d.extra[b.block] || '') + '" placeholder=""></div>';
        }).join('') + '</div></details>' : '') +
      '<div id="cl-tot"></div></section>' +

      (lorryOn() ? '<section class="card" aria-labelledby="cl-s2"><h2 id="cl-s2"><span class="step">2</span><span class="inline"><span class="bm">Nota hantar (DN)</span> · <span class="en">Delivery note</span></span></h2>' +
      '<div class="fields">' +
        '<div class="field"><label for="cl-dn"><span class="bm">No. nota hantar (DN)</span><span class="en">Delivery note no.</span></label><input id="cl-dn" class="text-input" inputmode="numeric" value="' + esc(d.dn) + '"></div>' +
        lorryField(d) +
        '<div class="field"><label for="cl-dr"><span class="bm">Pemandu</span><span class="en">Driver</span></label><input id="cl-dr" class="text-input" value="' + esc(d.driver) + '"></div>' +
        '<div class="field"><label for="cl-ml"><span class="bm">Kilang</span><span class="en">Mill or collecting centre</span></label><select id="cl-ml" class="text-input">' +
          EA.lists.millsFor(ctx.estate).concat(['Lain-lain · Other']).map(function (m) { return '<option' + (m === d.mill ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></div>' +
      '</div>' +
      (relai() ? '' : '<label class="inline-check"><input type="checkbox" id="cl-rc"' + (d.ramp_cleared === 'Y' ? ' checked' : '') + '> ' + EA.t('Ramp kosong selepas lori ini', 'Ramp empty after this lorry') + '</label>') +
      '</section>' : '') +

      '<div class="bottom-bar"><button type="button" class="btn btn-main" id="cl-save">' + (lorryOn() ? 'SAVE<small>Simpan</small>' : 'SAVE TO THE RAMP<small>Simpan ke ramp</small>') + '</button></div>' +
      todayCard();

    $('#cl-back').onclick = function () { location.hash = ''; };
    if ($('#cl-fixstop')) $('#cl-fixstop').onclick = function () { draft.dispatch = blankDis(); keepDraft(); render(el, ctx); };
    if ($('#cl-lorry-yes')) {
      $('#cl-lorry-yes').onclick = function () { draft.dispatch.on = true; keepDraft(); render(el, ctx); };
      $('#cl-lorry-no').onclick = function () { draft.dispatch.on = false; keepDraft(); render(el, ctx); };
    }
    el.querySelectorAll('input[data-dblock]').forEach(function (i) {
      i.oninput = function () { draft.dispatch.extra[i.dataset.dblock] = i.value.replace(/\D/g, ''); keepDraft(); drawTot(); };
    });
    if ($('#cl-dn')) {
      $('#cl-dn').oninput = function () { draft.dispatch.dn = this.value.replace(/\s/g, ''); keepDraft(); };
      $('#cl-dr').oninput = function () { draft.dispatch.driver = this.value; keepDraft(); };
      if ($('#cl-lr')) $('#cl-lr').oninput = function () { draft.dispatch.lorry = this.value.toUpperCase(); keepDraft(); };
      if ($('#cl-lrs')) $('#cl-lrs').onchange = function () {
        if (this.value === '__other') { draft.dispatch.lorryOther = true; draft.dispatch.lorry = ''; } else { draft.dispatch.lorryOther = false; draft.dispatch.lorry = this.value; }
        keepDraft(); render(el, ctx);
      };
      $('#cl-ml').onchange = function () { draft.dispatch.mill = this.value; keepDraft(); };
      if ($('#cl-rc')) $('#cl-rc').onchange = function () { draft.dispatch.ramp_cleared = this.checked ? 'Y' : ''; keepDraft(); };
    }
    $('#cl-save').onclick = save;
    wireDn();

    drawRows();
    wireToday();
    EA.fh.wireBacklog(el, ctx.estate);
    Promise.all([EA.fh.refreshBacklog(ctx.estate), EA.fh.harvest.refreshOpen(ctx.estate)]).then(function () {
      if (el && document.body.contains(el) && !el.hidden && $('#cl-rows') && !el.contains(document.activeElement)) {
        // v1.112: the estate's own lorries came with the ramp check: draw the pick list once.
        if (ownRegs().length && $('#cl-lr') && !$('#cl-lrs')) return render(el, ctx);
        drawRows(); $('#cl-today').outerHTML = todayCard(); wireToday();
      }
    });
  }

  function drawRows() {
    if (relai()) { $('#cl-rows').innerHTML = ''; drawTot(); return; }     // no lots and no bunches for loose fruit
    var list = rows(), on = lorryOn();
    // v1.33.1: one button for "the tractor took everything to the ramp" (each lot collected and cleared).
    var allBtn = !lorryOnly() && list.some(function (r) { return r.field > 0; }) ? '<button type="button" class="btn btn-ok" id="cl-all">ALL TO THE RAMP<small>Semua ke ramp · habis semua petak</small></button>' : '';
    $('#cl-rows').innerHTML = list.length ? allBtn + '<div class="rows">' + list.map(function (r) {
      var x = lorryOf(r), h = habis(r);
      return '<div class="list-line lot-row" data-row="' + esc(r.lot) + '"><div class="grow">' +
        '<b>' + esc(EA.fh.lotLabel(r.lot, r.block)) + '</b>' +
        '<span class="en">' + EA.t('Menuai ', 'Harvested ') + r.dates.map(EA.fh.shortDate).join(', ') + ' · ' + esc(r.workers.map(person).join(', ')) + '</span>' +
        '<span class="en">' + EA.t('Ladang <b>', 'Field <b>') + r.field + '</b> · Ramp <b>' + r.ramp + '</b> · ' + EA.t('belum dihantar ', 'not yet sent ') + r.open + '</span>' +
        (!lorryOnly() && r.field > 0 ? '<div class="wline"><label class="inline-label">' + EA.t('Dikutip ', 'Collected ') + '<input class="qty" inputmode="numeric" data-dik="' + esc(r.lot) + '" value="' + dik(r) + '" aria-label="Dikutip petak ' + esc(r.lot) + '"></label>' +
          '<label class="inline-check"><input type="checkbox" data-hab="' + esc(r.lot) + '"' + (h === 'Y' ? ' checked' : '') + '>' + EA.t(' Habis', ' Lot cleared') + '</label></div>' : '') +
        (on ? '<div class="wline"><label class="inline-check"><input type="checkbox" data-lon="' + esc(r.lot) + '"' + (x.on ? ' checked' : '') + '>' + EA.t(' Ke lori', ' On lorry') + '</label>' +
          '<input class="qty" inputmode="numeric" data-ln="' + esc(r.lot) + '" value="' + (x.on ? x.n : '') + '"' + (x.on ? '' : ' disabled') + ' aria-label="Ke lori petak ' + esc(r.lot) + '"></div>' : '') +
        '</div></div>';
    }).join('') + '</div>'
      : late() ? '<p class="hint">' + EA.t('Tiada buah belum dihantar yang dituai pada atau sebelum ', 'No crop waiting that was harvested on or before ') + esc(EA.fh.shortDate(dnDate())) + '.</p>'
      : '<p class="hint">' + EA.t('Tiada buah belum dihantar. Isi tandan penuai di Kerja harian dahulu.', 'No crop waiting. Key the harvesters\' bunches on Day\'s work first.') + '</p>';
    function rowOf(lot) { return list.find(function (r) { return r.lot === lot; }); }
    var ab = el.querySelector('#cl-all'); if (ab) ab.onclick = function () {
      list.forEach(function (r) { if (r.field > 0) draft.lots[r.lot] = { bunches: String(r.field), cleared: 'Y', block: r.block }; });
      keepDraft(); drawRows(); ui().toast(EA.t('Semua petak: dikutip & habis. Semak, kemudian SIMPAN.', 'All lots: collected & cleared. Check, then SAVE.'));
    };
    function refreshRow(r) {
      var hb = el.querySelector('input[data-hab="' + r.lot + '"]'); if (hb) hb.checked = habis(r) === 'Y';
      var x = lorryOf(r), lc = el.querySelector('input[data-lon="' + r.lot + '"]'), ln = el.querySelector('input[data-ln="' + r.lot + '"]');
      if (lc) lc.checked = x.on;
      if (ln) { ln.disabled = !x.on; if (document.activeElement !== ln) ln.value = x.on ? x.n : ''; }
      drawTot();
    }
    el.querySelectorAll('input[data-dik]').forEach(function (i) {
      i.oninput = function () { var r = rowOf(i.dataset.dik), o = draft.lots[r.lot] = draft.lots[r.lot] || {}; o.bunches = i.value.replace(/\D/g, ''); o.block = r.block; keepDraft(); refreshRow(r); };
    });
    el.querySelectorAll('input[data-hab]').forEach(function (i) {
      i.onchange = function () { var r = rowOf(i.dataset.hab), o = draft.lots[r.lot] = draft.lots[r.lot] || {}; o.cleared = i.checked ? 'Y' : ''; o.block = r.block; keepDraft(); };
    });
    el.querySelectorAll('input[data-lon]').forEach(function (i) {
      i.onchange = function () { var r = rowOf(i.dataset.lon), o = draft.dispatch.lot[r.lot] = draft.dispatch.lot[r.lot] || {}; o.on = i.checked; if (i.checked && !num(o.n)) o.n = ''; keepDraft(); refreshRow(r); };
    });
    el.querySelectorAll('input[data-ln]').forEach(function (i) {
      i.oninput = function () {
        var r = rowOf(i.dataset.ln), o = draft.dispatch.lot[r.lot] = draft.dispatch.lot[r.lot] || { on: true };
        var raw = i.value.replace(/\D/g, ''); if (raw !== '' && num(raw) > r.open) { raw = String(r.open); i.value = raw; }
        o.on = true; o.n = raw === '' ? '0' : raw; keepDraft(); drawTot();
      };
    });
    drawTot();
  }
  function drawTot() { var t = $('#cl-tot'); if (t) t.innerHTML = totals(rows()); }

  function problemSheet(p) {
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Belum lengkap</span><span class="en">Not complete yet</span></h2>' +
      p.map(function (x) { return '<p class="msg"><span class="bm">' + esc(x[0]) + '</span><span class="en">' + esc(x[1]) + '</span></p>'; }).join('') +
      '<div class="actions"><button class="btn btn-main" type="button" id="cp-ok">OK<small>Betulkan</small></button></div>',
      function (s) { s.querySelector('#cp-ok').onclick = ui().closeSheet; });
  }
  function shortSheet(short) {
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Tandan tidak sama</span><span class="en">The counts do not match</span></h2>' +
      short.map(function (r) {
        return '<div class="field"><label for="sh-' + esc(r.lot) + '"><span class="bm">' + esc(EA.fh.lotLabel(r.lot, r.block)) + ': menuai ' + r.field + ' (belum dikutip), dikutip ' + dik(r) + '. Berapa tandan dihantar ke ramp?</span>' +
          '<span class="en">Harvested ' + r.field + ' (not yet collected), collected ' + dik(r) + '. How many bunches went to the ramp?</span></label>' +
          '<input id="sh-' + esc(r.lot) + '" class="text-input" inputmode="numeric" data-sh="' + esc(r.lot) + '" value="' + dik(r) + '"></div>';
      }).join('') +
      '<p class="hint">' + EA.t('Baki yang tidak dikutip kekal sebagai baki di ladang, dan keluar dalam chit pagi esok.', 'What was not collected stays as field backlog and shows on tomorrow\'s morning chit.') + '</p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="sh-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<button class="btn btn-ok" type="button" id="sh-ok">SAVE<small>Simpan</small></button></div>',
      function (sh) {
        sh.querySelector('#sh-back').onclick = ui().closeSheet;
        sh.querySelector('#sh-ok').onclick = function () {
          short.forEach(function (r) {
            var v = num(String(sh.querySelector('[data-sh="' + r.lot + '"]').value).replace(/\D/g, ''));
            var o = draft.lots[r.lot] = draft.lots[r.lot] || {};
            o.block = r.block; o.bunches = String(v);
            o.cleared = v >= r.field ? 'Y' : '';      // all collected: cleared; otherwise the rest stays in the field
          });
          draft.shortOk = true; keepDraft(); ui().closeSheet(); save();
        };
      });
  }
  function save() {
    var list = rows(), dis = draft.dispatch;
    var lines = list.filter(function (r) { return !lorryOnly() && r.field > 0 && (dik(r) > 0 || habis(r) === 'Y'); })
      .map(function (r) { return { lot: r.lot, block: r.block, bunches: String(dik(r)), cleared: habis(r) }; });
    var rl = relai(), loose = {};
    if (rl) Object.keys(dis.loose).forEach(function (b) { if (num(dis.loose[b]) > 0) loose[b] = num(dis.loose[b]); });
    var sel = lorrySel(list), extra = lorryOn() && !rl ? dis.extra : {};
    var total = rl ? sumOf(loose) : sumOf(sel) + sumOf(extra), hasDis = lorryOn() && (total > 0 || (!rl && dis.ramp_cleared === 'Y'));
    var p = [];
    if (rl && !total) p.push(['Isi kg buah relai untuk sekurang-kurangnya satu blok.', 'Fill in the loose fruit kg for at least one block.']);
    else if (!lines.length && !hasDis) p.push(['Tiada apa untuk disimpan.', 'Nothing to save yet.']);
    if (lorryOn() && total > 0 && !dis.dn) p.push(['Isi no. nota hantar (DN).', 'Fill in the delivery note number.']);
    if (lorryOn() && total > 0 && !dis.lorry.trim()) p.push(['Isi no. lori.', 'Fill in the lorry number.']);
    if (rl) Object.keys(loose).forEach(function (b) { if (loose[b] < 50) p.push(['Blok ' + b + ': ' + loose[b] + ' kg terlalu kecil. Isi dalam kg, cth 3300.', 'Block ' + b + ': ' + loose[b] + ' kg is too small. Key it in kg, e.g. 3300.']); });
    if (hasDis && dateOn()) {
      if (dnDate() > EA.today()) p.push(['Tarikh DN tidak boleh akan datang.', 'The DN date cannot be in the future.']);
      if (dnDate() < dnFrom()) p.push(tooOld(dnDate()));
      var td = ticketDay(dis.dn);
      if (td && dnDate() > td) p.push(['Tiket untuk DN ' + dis.dn + ' bertarikh ' + EA.fh.shortDate(td) + '. Tarikh DN tidak boleh selepas tiket.', 'The ticket for DN ' + dis.dn + ' is dated ' + EA.fh.shortDate(td) + '. The DN date cannot be after it.']);
    }
    if (lorryOn() && !rl && !total && dis.ramp_cleared !== 'Y') p.push(['Tanda petak ke lori, atau pilih TIADA LORI.', 'Tick the lots on the lorry, or choose NO LORRY.']);
    // v1.3 (Yu Chen): a lorry must carry ticked lots, so each harvester's tonnes follow from the ticket.
    // Bunches not ticked stay at the ramp (ramp backlog).
    if (lorryOn() && !rl && total > 0 && !sumOf(sel)) p.push(['Tanda sekurang-kurangnya satu petak ke lori. Tandan yang tidak ditanda kekal di ramp.', 'Tick at least one lot on the lorry. Bunches not ticked stay at the ramp.']);
    if (fixing() && !rl && !total) p.push(['Nota hantar yang dibetulkan mesti ada tandan.', 'A corrected delivery note needs its bunches.']);
    if (p.length) return problemSheet(p);
    // v1.3 (Yu Chen): "Habis" ticked but fewer bunches collected than harvested: ask how many went to
    // the ramp; whatever was not collected stays as field backlog (the lot is not marked cleared).
    var short = list.filter(function (r) { return !lorryOnly() && r.field > 0 && habis(r) === 'Y' && dik(r) < r.field; });
    if (short.length && !draft.shortOk) return shortSheet(short);
    draft.shortOk = false;
    var old = fixing() ? saved().find(function (s) { return s.dispatch && s.dispatch.trip === dis.replacing && !s.dispatch.replacedBy; }) : null;
    if (fixing() && !old) { ui().toast(EA.t('Nota hantar lama tidak dijumpai', 'Old delivery note not found'), 'bad'); return; }
    var now = new Date();
    // One trip code ties together the rows of this lorry (one per block); a correction keeps it.
    var trip = old ? old.dispatch.trip : 'LR-' + ctx.estate + '-' + (EA.phone() || 'P00') + '-' + EA.today().replace(/-/g, '') + '-' + EA.ui.hhmm(now).replace(':', '') + String(now.getSeconds()).padStart(2, '0') + String(now.getMilliseconds()).padStart(3, '0');
    var dcopy = null;
    if (hasDis) {
      var parts = EA.fh.harvest.takeParts(list, sel), blocks = {};
      parts.forEach(function (h) { blocks[h.block] = (blocks[h.block] || 0) + h.bunches; });
      Object.keys(extra).forEach(function (b) { if (num(extra[b])) blocks[b] = (blocks[b] || 0) + num(extra[b]); });
      dcopy = { trip: trip, dn: dis.dn, driver: dis.driver.trim(), lorry: dis.lorry.trim(), mill: dis.mill, ramp_cleared: dis.ramp_cleared,
                blocks: blocks, parts: parts, sel: sel, extra: JSON.parse(JSON.stringify(extra)), bunches: String(sumOf(blocks)) };
      if (rl) { Object.keys(loose).forEach(function (b) { blocks[b] = 0; }); dcopy.loose = loose; dcopy.looseKg = sumOf(loose); dcopy.est = !!dis.est; dcopy.ramp_cleared = ''; }
    }
    var rec = { date: hasDis && dateOn() ? dnDate() : old ? old.date : EA.today(), keyedOn: EA.today(), estate: ctx.estate, at: EA.ui.hhmm(now), tractor: '', loader: '', lines: lines, dispatch: dcopy, ids: [], disIds: {}, lotIds: {} };
    try {
      EA.batchStart();
      lines.forEach(function (l) {
        l.id = EA.save(TAB, ROOM, ctx.estate, { block: l.block, lot: l.lot, bunches: l.bunches, cleared: l.cleared, tractor: '', loader: '', note: '' }).id;
        rec.ids.push(l.id);
      });
      if (hasDis) EA.fh.harvest.writeDn(ctx.estate, rec, old);
      EA.batchEnd();
    } catch (e) { EA.batchCancel(); ui().toast(EA.t('Tidak dapat simpan: ', 'Could not save: ') + e.message, 'bad'); return; }
    var all = EA.local.get(K.saved, []);
    if (old) all.forEach(function (s) { if (s.dispatch && s.dispatch.trip === trip && !s.dispatch.replacedBy) s.dispatch.replacedBy = rec.at; });
    all.push(rec); EA.local.set(K.saved, all);
    dropDraft();
    ui().toast(old ? EA.t('Nota hantar dibetulkan', 'Delivery note corrected') : EA.t('Disimpan', 'Saved'));
    render(el, ctx);
    // v1.46 TUTUP HARI: the lorry is often the last thing keyed; when the day is now complete, ask to close it.
    if (EA.fh.offerClose && ctx.user) { try { EA.fh.offerClose(ctx.estate, ctx.user, rec.date || EA.today()); } catch (e) {} }
    if (navigator.onLine && EA.sendLink()) EA.send().then(function () {
      return Promise.all([EA.fh.refreshBacklog(ctx.estate), EA.fh.harvest.refreshOpen(ctx.estate)]);
    }).then(function () { if (el && document.body.contains(el) && !el.hidden && $('#cl-rows')) render(el, ctx); });
  }

  function todayCard() {
    var list = todays();
    return '<section class="card" id="cl-today"><h2><span class="inline"><span class="bm">Hari ini di telefon ini</span> · <span class="en">Today on this phone</span></span></h2>' +
      (list.length ? list.map(function (s) {
        var waiting = s.ids.some(function (i) { return EA.isWaiting(i); });
        return '<div class="list-line"><div><b>' + esc(s.at) + '</b><span class="en">' +
          (s.lines.length ? 'Kutip: ' + s.lines.map(function (l) { return l.lot + ' ' + (l.bunches || 0) + (l.cleared === 'Y' ? ' (habis)' : ''); }).join(', ') : '') +
          (s.dispatch ? (s.lines.length ? ' · ' : '') + (s.date !== EA.today() ? 'DN ' + esc(EA.fh.shortDate(s.date)) + ' · ' : '') + 'Lori ' + esc(s.dispatch.lorry || '') + ': ' + (s.dispatch.loose ? EA.t('buah relai ', 'loose fruit ') + kgText(s.dispatch.looseKg) + (s.dispatch.est ? EA.t(' anggaran', ' estimate') : '') + ' (' + Object.keys(s.dispatch.loose).sort().map(function (b) { return 'Blk ' + esc(b) + ' ' + kgText(s.dispatch.loose[b]); }).join(', ') + ')' : (s.dispatch.bunches || 0) + ' tandan') + (!s.dispatch.loose && s.dispatch.blocks && Object.keys(s.dispatch.blocks).length ? ' (' + Object.keys(s.dispatch.blocks).map(function (b) { return 'Blk ' + b + ' ' + s.dispatch.blocks[b]; }).join(', ') + ')' : '') + ' ke ' + esc(s.dispatch.mill) + (s.dispatch.ramp_cleared === 'Y' ? ' (ramp kosong)' : '') : '') +
          (s.dispatch && s.dispatch.replacedBy ? ' <i>' + EA.t('(dibetulkan)', '(corrected)') + '</i>' : '') +
          (refusedDn(s) ? '<br><b class="warn-t">' + EA.t('Pembetulan ditolak: lori ini sudah ada tiket. Hubungi kerani.', 'Correction refused: this lorry already has a ticket. Call the clerk.') + '</b>' : '') +
          '</span><span class="pill ' + (waiting ? 'wait">' + EA.t('Menunggu', 'Waiting') : 'ok">' + EA.t('Dihantar', 'Sent')) + '</span></div>' +
          (canFix(s) ? '<div class="acts"><button type="button" class="btn btn-ghost" data-dfix="' + esc(s.dispatch.trip) + '">CORRECT DN<small>Betulkan</small></button></div>' : '') + '</div>';
      }).join('') : '<p class="hint">' + EA.t('Belum ada hari ini.', 'Nothing yet today.') + '</p>') + '</section>';
  }
  function refusedDn(s) { var r = EA.local.get('ea.refused', []); return !!(s.dispatch && r.some(function (x) { return x.trip === s.dispatch.trip; })); }
  // A delivery note can be corrected (by the staff, not the loader) until its lorry has a mill ticket.
  function canFix(s) {
    var d = s.dispatch;
    if (ctx.user.role === 'Worker' || !d || d.replacedBy || !d.trip || !s.disIds || !Object.keys(s.disIds).length || draft.dispatch.replacing) return false;
    if (EA.local.get('fh.tickets', []).some(function (t) { return t.trip === d.trip; })) return false;
    if (!EA.sendLink()) return true;
    var stillHere = Object.keys(s.disIds).some(function (b) { return EA.isWaiting(s.disIds[b]); });
    return stillHere || EA.local.get('fh.trips.' + ctx.estate, []).some(function (x) { return x.trip === d.trip; });
  }
  function wireToday() {
    el.querySelectorAll('[data-dfix]').forEach(function (b) {
      b.onclick = function () {
        var s = saved().find(function (x) { return x.dispatch && x.dispatch.trip === b.dataset.dfix && !x.dispatch.replacedBy; });
        if (!s) return;
        var d = s.dispatch;
        var lot = {};
        Object.keys(d.sel || {}).forEach(function (k) { lot[k] = { on: true, n: String(d.sel[k]) }; });
        draft.dispatch = { on: true, lot: lot, extra: JSON.parse(JSON.stringify(d.extra || {})), lorry: d.lorry || '', mill: d.mill, dn: d.dn || '', driver: d.driver || '',
                           ramp_cleared: d.ramp_cleared || '', replacing: d.trip, date: s.date, kind: d.loose ? 'relai' : '', wasRelai: !!d.loose, loose: {}, est: !!d.est };
        Object.keys(d.loose || {}).forEach(function (b) { draft.dispatch.loose[b] = String(d.loose[b]); });
        draft.lots = {};
        keepDraft(); render(el, ctx);
        var sec = $('#cl-s1'); if (sec && sec.scrollIntoView) sec.scrollIntoView();
      };
    });
  }

  document.addEventListener('ea:sync', function () {
    if (!el || !document.body.contains(el) || el.hidden) return;
    var card = el.querySelector('#cl-today');
    if (card) { card.outerHTML = todayCard(); wireToday(); }
  });

  // v1.88 (Brief_Tutup_Hari_Baru, signed 23 Nov 2026): TUTUP HARI's SEMUA KE RAMP puts a day's lots to the ramp
  // without leaving the close. It is written here, beside the Ramp's own save, so the record is the same one the
  // Ramp writes (Rule 5): one FH_COLLECT row per lot, collected and cleared ("habis"), dated the day it is keyed.
  // lots: [{ lot, block, bunches }]. Returns the bunches put to the ramp; throws if the save fails.
  EA.fh.toRamp = function (estate, lots, note) {
    lots = (lots || []).filter(function (l) { return l && l.lot && num(l.bunches) > 0; });
    if (!lots.length) return 0;
    var now = new Date(), rec = { date: EA.today(), estate: estate, at: EA.ui.hhmm(now), tractor: '', loader: '', lines: [], dispatch: null, ids: [], disIds: {}, lotIds: {}, fromClose: true };
    try {
      EA.batchStart();
      lots.forEach(function (l) {
        var line = { lot: String(l.lot), block: String(l.block || ''), bunches: String(num(l.bunches)), cleared: 'Y' };
        line.id = EA.save(TAB, ROOM, estate, { block: line.block, lot: line.lot, bunches: line.bunches, cleared: 'Y', tractor: '', loader: '', note: note || '' }).id;
        rec.lines.push(line); rec.ids.push(line.id);
      });
      EA.batchEnd();
    } catch (e) { EA.batchCancel(); throw e; }
    var all = EA.local.get(K.saved, []); all.push(rec); EA.local.set(K.saved, all);
    return rec.lines.reduce(function (a, l) { return a + num(l.bunches); }, 0);
  };
  EA.fh.collect = { render: render };
})();
