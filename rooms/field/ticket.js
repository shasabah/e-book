// Field & Harvest room — screen 4: the mill ticket (Tiket kilang).
// From the Field & Harvest Brief (Sugut), item 5, and the papers the driver posts to
// WhatsApp after delivery (18 Oct 2026, Boustead Rimba Nilai).
//
// v22 (Yu Chen, 18 Oct 2026): this is the clerk's screen. The staff writes the delivery note on
// Kutip & hantar and ticks the lots there. The clerk keys the weighbridge ticket from the WhatsApp
// post (ticket no., DO no. = our delivery note no., 1st weight, 2nd weight, deduction, net weight
// in kg) and the grading with it. Typing the DO no. finds the delivery note and its lots; she can
// read the lots but not change them. A lorry with no lots ticked on its delivery note (bunches by
// block only) is saved split by block; the staff ticks its lots later with CORRECT DN.
// Then the batch closes on the ticket:
//   ABW kg = nett MT x 1000 / bunches on the ticket
//   each harvester's MT = his bunches x ABW  (the base of harvesting pay)
// The mill's grading sheet is keyed by the estate clerk from the WhatsApp group, as a step
// of its own (for now; to be upgraded later). Poor grading becomes an alert on the next
// morning's chit, where the staff says what is going on, for the Assistant Manager.
// Saved as FH_TICKET (one row), FH_TICKET_BLOCK (one per block), FH_TICKET_HARV (one per
// harvester line) and FH_GRADING (one per ticket, by the clerk).
// A correction is new rows that point to the old ones (nothing is deleted).
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};

  var TAB = 'FH_TICKET', TAB_BLK = 'FH_TICKET_BLOCK', TAB_HARV = 'FH_TICKET_HARV', TAB_GRADE = 'FH_GRADING', ROOM = 'FH';
  var K = { draft: 'fh.ticketdraft', saved: 'fh.tickets', trips: 'fh.trips.', harv: 'fh.harv.', grades: 'fh.gradings', ungraded: 'fh.ungraded.' };
  var MAX_LOAD = 15;                 // from the brief: a lorry load not over 15 MT
  var ABW_LOW = 5, ABW_HIGH = 30;    // kg per bunch outside this: check the lots chosen or the weight
  var GRADES = [                     // the mill's grading sheet, % of the bunches graded
    ['ur', 'UR', 'Mentah', 'Unripe'], ['udr', 'UDR', 'Kurang masak', 'Under ripe'], ['or', 'OR', 'Terlebih masak', 'Over ripe'],
    ['r', 'R', 'Masak', 'Ripe'], ['eb', 'EB', 'Tandan kosong', 'Empty bunch'],
    ['rt', 'RT', 'Busuk', 'Rotten'], ['ls', 'LS', 'Tangkai panjang', 'Long stalk'], ['pd', 'PD', 'Rosak perosak', 'Pest damage'],
    ['pf', 'PF', 'Buah tak jadi', 'Poor fruit set'], ['ds', 'DS', 'Berpenyakit', 'Diseased'], ['dt', 'DT', 'Kotor', 'Dirty'], ['dr', 'DR', 'Dura', 'Dura']];

  var el, ctx, draft;
  function ui() { return EA.ui; }
  function esc(s) { return EA.ui.esc(s); }
  function $(sel) { return el.querySelector(sel); }
  function canKey(u) { return u.role === 'Clerk' || u.role === 'Owner'; }     // the clerk keys tickets and grading (the owner can too)
  function canGrade(u) { return canKey(u); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
  // v1.27.1: weights as printed on the ticket, in tonnes (32.30) or kg (32300). Under 200 = tonnes.
  function kg(v) { var n = num(v); return n > 0 && n < 200 ? Math.round(n * 1000) : Math.round(n); }
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function sd(iso) { return EA.fh.shortDate(iso); }
  function mills() { return EA.lists.millsFor(ctx.estate); }
  function person(id) { var w = EA.lists.worker(id); return w ? w.name : id; }
  function byLot(a, b) { return String(a).localeCompare(String(b), undefined, { numeric: true }); }

  // ---------- phone memory ----------
  function daysAgo(n) { return EA.dayAgo(n); }
  function saved() { return EA.local.get(K.saved, []).filter(function (t) { return t.date >= daysAgo(70); }); }
  function keepTicket(t) { var list = EA.local.get(K.saved, []).filter(function (x) { return x.key !== t.key; }); list.push(t); EA.local.set(K.saved, list); }
  function gradings() { return EA.local.get(K.grades, []).filter(function (g) { return g.date >= daysAgo(70); }); }
  function keepGrading(g) { var list = EA.local.get(K.grades, []).filter(function (x) { return !(x.estate === g.estate && x.ticket_no === g.ticket_no); }); list.push(g); EA.local.set(K.grades, list); }
  function blank() {
    return { date: EA.today(), estate: ctx.estate, trip: '', lorryBunches: 0, ticket_no: '', time: '', mill: mills()[0], do_no: '', lorry: '', driver: '',
             w1: '', w2: '', ded: '', nett: '', blocks: {}, note: '', replacing: '', dnLots: [], tripDn: '', loose: {}, tripDate: '', gapWhy: '', kgOk: '' };
  }
  function loadDraft() {
    var all = EA.local.get(K.draft, {}), d = all[ctx.estate];
    if (!d) return blank();
    var b = blank(); Object.keys(b).forEach(function (k) { if (d[k] == null) d[k] = b[k]; });
    return d;
  }
  function keepDraft() { var all = EA.local.get(K.draft, {}); all[ctx.estate] = draft; EA.local.set(K.draft, all); }
  function dropDraft() { var all = EA.local.get(K.draft, {}); delete all[ctx.estate]; EA.local.set(K.draft, all); }

  // ---------- lorry loads waiting for their ticket ----------
  function localTrips() {
    var out = [];
    EA.local.get('fh.collect', []).forEach(function (s) {
      if (s.estate !== ctx.estate || !s.dispatch || !s.dispatch.blocks || s.dispatch.replacedBy) return;
      var total = Object.keys(s.dispatch.blocks).reduce(function (a, b) { return a + num(s.dispatch.blocks[b]); }, 0);
      var loose = s.dispatch.loose || null, lkg = loose ? Object.keys(loose).reduce(function (a, b) { return a + num(loose[b]); }, 0) : 0;
      if (!total && !lkg) return;
      out.push({ loose: loose, loose_kg: lkg, trip: s.dispatch.trip || ('L-' + s.date + '-' + s.at), date: s.date, lorry: s.dispatch.lorry, mill: s.dispatch.mill, dn: s.dispatch.dn || '', driver: s.dispatch.driver || '',
                 ramp_cleared: s.dispatch.ramp_cleared || '', blocks: s.dispatch.blocks, bunches: total, blockIds: s.disIds || {},
                 lots: (s.dispatch.parts || []).map(function (h) { return Object.assign({}, h, { row: (s.lotIds || {})[h.id] || '' }); }) });
    });
    return out;
  }
  function trips() {
    var list = localTrips();
    if (EA.sendLink()) {    // the office list, plus this phone's own lorries not yet there (a correction replaces the office copy)
      var mine = {}; list.forEach(function (x) { mine[x.trip] = x; });
      list = EA.local.get(K.trips + ctx.estate, []).filter(function (x) { return !mine[x.trip]; }).concat(list);
    }
    var done = {};
    saved().forEach(function (t) { if (t.trip && t.estate === ctx.estate && t.key !== draft.replacing) done[t.trip] = true; });
    return list.filter(function (x) { return !done[x.trip] || x.trip === draft.trip; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function kgText(n) { return Number(n || 0).toLocaleString('en-US') + ' kg'; }
  function tripLabel(x) {
    // DN buah relai (Brief_DN_Buah_Relai v1.0): kg by block, no bunches
    if (num(x.loose_kg) > 0 && !num(x.bunches)) return sd(x.date) + (x.dn ? ' · DN ' + x.dn : '') + ' · ' + (x.lorry || 'lori') + ' · ' + Object.keys(x.loose).sort().map(function (b) { return 'Blk ' + b + ' ' + kgText(x.loose[b]); }).join(', ') + ' (buah relai)';
    return sd(x.date) + (x.dn ? ' · DN ' + x.dn : '') + ' · ' + (x.lorry || 'lori') + ' · ' + Object.keys(x.blocks).sort().map(function (b) { return 'Blk ' + b + ' ' + x.blocks[b]; }).join(', ') + ' (' + x.bunches + ' tandan)';
  }

  // ---------- harvest not yet on a lorry or ticket (shared with the delivery note) ----------
  function fromDn() { return (draft.dnLots || []).length > 0; }    // the lots come from the delivery note
  // The harvest still open (not on any lorry or ticket), for a lorry whose delivery note has no lots.
  function lots() { return EA.fh.harvest.openLots(ctx.estate, { ticket: draft.replacing }); }
  // With no lorry chosen and exactly one waiting, take it.
  function autoPick() {
    if (draft.trip || draft.replacing || draft.do_no || !canKey(ctx.user)) return false;
    var list = trips();
    if (list.length !== 1) return false;
    useTrip(list[0]);
    return true;
  }
  // The clerk only reads the staff's delivery note: if the staff corrected it before the ticket is
  // saved, the newest lots and block totals are taken again (v1.3).
  function syncTrip() {
    if (!draft || !draft.trip || draft.replacing) return;
    var x = trips().find(function (y) { return y.trip === draft.trip; });
    if (!x) return;
    draft.lorryBunches = x.bunches; draft.tripDn = x.dn || draft.tripDn; takeLoose(x);
    draft.dnLots = (x.lots || []).map(function (h) { return Object.assign({}, h); });
    draft.blocks = {}; Object.keys(x.blocks).forEach(function (b) { draft.blocks[b] = String(x.blocks[b]); });
  }
  // The DN's loose fruit kg by block (only when it carries no bunches) and its own date.
  function takeLoose(x) { draft.loose = num(x.loose_kg) > 0 && !num(x.bunches) ? JSON.parse(JSON.stringify(x.loose || {})) : {}; draft.tripDate = String(x.date || '').slice(0, 10); }
  function dropTrip() { draft.trip = ''; draft.lorryBunches = 0; draft.dnLots = []; draft.blocks = {}; draft.loose = {}; draft.tripDate = ''; }
  async function refreshOffice() {
    if (!EA.sendLink()) return;
    await EA.fh.harvest.refreshOpen(ctx.estate);
    syncTrip();
    if (!draft.trip && draft.do_no) matchDn(true);
    else if (autoPick() && el && document.body.contains(el) && !el.hidden && $('#tk-tripbox')) quietRender();
    if (canGrade(ctx.user)) { var r3x = await EA.ask('ungraded', { estate: ctx.estate }); if (r3x && r3x.tickets) EA.local.set(K.ungraded + ctx.estate, r3x.tickets); }
    if (el && document.body.contains(el) && !el.hidden && $('#tk-tripbox')) { keepDraft(); drawTrip(); drawLots(); drawSums(); drawGradeList(); }
  }

  // ---------- sums ----------
  function waitOk() { return !!(EA.baru && EA.baru('tiketdulu', ctx.estate)); }   // 1.140: Ciri baru "Tiket dulu"
  function calc(d) {
    var w1 = kg(d.w1), w2 = kg(d.w2), ded = num(d.ded);
    if (ded > 0 && ded < 1 && /[.,]/.test(String(d.ded))) ded = ded * 1000;          // deduction typed in tonnes
    var nettKg = (w1 && w2) ? Math.round(w1 - w2 - ded) : kg(d.nett);
    var nett = r3(nettKg / 1000);
    var parts = [], open = {}, after = {}, byBlock = {}, dn = fromDn() && d === draft;
    var list = lots();
    list.forEach(function (l) { open[l.block] = (open[l.block] || 0) + l.open; });
    if (dn) {
      // The lots are those ticked on the delivery note; the block totals also hold any bunches with no harvest record.
      parts = d.dnLots.map(function (h) { return { id: h.id, date: h.date, lot: h.lot, block: h.block, worker_id: h.worker_id, bunches: num(h.bunches) }; });
      Object.keys(d.blocks).forEach(function (b) { if (num(d.blocks[b]) > 0) byBlock[b] = num(d.blocks[b]); });
      Object.keys(open).forEach(function (b) { after[b] = open[b]; });     // already off the open list when the lorry left
    } else {
      // No lots on the delivery note: the tonnes split by block only; the harvesters' tonnes wait for CORRECT DN.
      Object.keys(d.blocks).forEach(function (b) { if (num(d.blocks[b]) > 0) byBlock[b] = num(d.blocks[b]); });
      Object.keys(open).forEach(function (b) { after[b] = open[b]; });
    }
    var blocks = Object.keys(byBlock).sort();
    var bunches = blocks.reduce(function (a, b) { return a + byBlock[b]; }, 0);
    // A loose fruit DN: the ticket's own net weight counts, shared by block in the same share as the DN's kg. No harvester lines, no ABW.
    var lk = {}, lkg = 0; Object.keys(d.loose || {}).forEach(function (b) { if (num(d.loose[b]) > 0) { lk[b] = num(d.loose[b]); lkg += lk[b]; } });
    if (lkg && !bunches) {
      var lb = Object.keys(lk).sort(), ls = {}, rest = nett;
      lb.forEach(function (b, i) { var mt = i === lb.length - 1 ? r3(rest) : r3(nett * lk[b] / lkg); rest = r3(rest - mt); ls[b] = { bunches: 0, mt: mt, kg: lk[b] }; });
      return { nettKg: nettKg, nett: nett, blocks: lb, split: ls, bunches: 0, abw: 0, harv: [], balance: after, source: 'dn', loose: lk, looseKg: lkg };
    }
    var abw = bunches ? r2(nett * 1000 / bunches) : 0;
    function share(items, get, whole) {      // split the nett tonnes by bunches; when the items hold every bunch, the last one takes the rounding
      var left = nett;
      return items.map(function (it, i) { var mt = whole && i === items.length - 1 ? r3(left) : r3(nett * get(it) / bunches); left = r3(left - mt); return mt; });
    }
    var split = {}, bm = share(blocks, function (b) { return byBlock[b]; }, true);
    blocks.forEach(function (b, i) { split[b] = { bunches: byBlock[b], mt: bm[i] }; });
    var inParts = parts.reduce(function (a, h) { return a + h.bunches; }, 0);
    var hm = share(parts, function (h) { return h.bunches; }, inParts === bunches);
    parts.forEach(function (h, i) { h.mt = hm[i]; });
    return { nettKg: nettKg, nett: nett, blocks: blocks, split: split, bunches: bunches, abw: abw, harv: parts, balance: after, source: dn ? 'dn' : 'ticket' };
  }
  function flags(d, c) {
    var f = [];
    if (c.nett > MAX_LOAD) f.push(['Muatan lebih ' + MAX_LOAD + ' MT.', 'Load over ' + MAX_LOAD + ' MT.']);
    if (c.bunches && c.nett && (c.abw < ABW_LOW || c.abw > ABW_HIGH)) f.push(['Purata berat tandan ' + c.abw + ' kg: semak petak yang dipilih atau berat.', 'Bunch weight ' + c.abw + ' kg looks wrong: check the lots chosen or the weight.']);
    if (d.lorryBunches && c.bunches && d.lorryBunches !== c.bunches) f.push(['Petak dipilih ' + c.bunches + ' tandan, lori ' + d.lorryBunches + ' (beza ' + (c.bunches - d.lorryBunches > 0 ? '+' : '') + (c.bunches - d.lorryBunches) + ').', 'Lots chosen ' + c.bunches + ' bunches, the lorry load says ' + d.lorryBunches + '.']);
    return f;
  }

  // ---------- the screen ----------
  function render(container, c) {
    el = container; ctx = c;
    draft = loadDraft();
    if (autoPick()) keepDraft();
    var testing = !EA.roomLive(ctx.room, ctx.estate);
    var head = '<div class="room-top">' +
      '<button type="button" class="back-btn" id="tk-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<div class="grow"><h1>' + EA.t('Tiket kilang', 'Mill ticket') + '</h1><span class="brand-sub">' + esc(ctx.estate) + '</span></div>' +
      (testing ? '<span class="test-badge">' + EA.t('UJIAN', 'TEST') + '</span>' : '') + '</div>' + EA.fh.tabs('ticket', ctx.user);
    if (!canKey(ctx.user)) {
      el.innerHTML = head + monthCard() + listCard();
      wireList(); $('#tk-back').onclick = function () { location.hash = ''; };
      return;
    }
    var mOpts = mills().concat(draft.mill && mills().indexOf(draft.mill) < 0 ? [draft.mill] : []);
    el.innerHTML = head +
      (canGrade(ctx.user) ? '<section class="card" id="tk-gradebox" aria-labelledby="tk-g0"><h2 id="tk-g0"><span class="step">G</span><span class="inline"><span class="bm">Gred kilang (kerani)</span> · <span class="en">Mill grading, keyed by the clerk from WhatsApp</span></span></h2><div id="tk-gradelist"></div></section>' : '') +
      (draft.replacing ? '<p class="warn"><span class="bm">Membetulkan tiket ' + esc(draft.ticket_no) + '. Yang lama kekal; yang baru menggantikannya.</span><span class="en">Correcting a ticket. The old one stays on record; this one replaces it.</span></p>' : '') +

      '<section class="card" aria-labelledby="tk-s1"><h2 id="tk-s1"><span class="step">1</span><span class="inline"><span class="bm">Tiket</span> · <span class="en">The weighbridge ticket</span></span></h2>' +
      '<div class="fields">' +
        field('tk-no', 'No. tiket', 'Ticket no.', draft.ticket_no, 'numeric', '') +
        field('tk-do', 'No. DO / DN', 'DO no. = our delivery note no.; finds the lorry and its lots', draft.do_no, 'numeric', '') +
      '</div><div id="tk-tripbox"></div><div class="fields">' +
        '<div class="field"><label for="tk-date"><span class="bm">Tarikh</span><span class="en">Date on the ticket</span></label><input id="tk-date" type="date" class="text-input" value="' + esc(draft.date) + '" max="' + EA.today() + '"></div>' +
        field('tk-time', 'Masa', 'Time, e.g. 15.34', draft.time, 'decimal', '') +
        '<div class="field"><label for="tk-mill"><span class="bm">Kilang</span><span class="en">Mill or collecting centre</span></label><select id="tk-mill" class="text-input">' +
          mOpts.map(function (m) { return '<option' + (m === draft.mill ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') + '</select></div>' +
        field('tk-lorry', 'No. lori', 'Lorry no.', draft.lorry, 'text', '') +
        field('tk-driver', 'Pemandu', 'Driver', draft.driver, 'text', '') +
      '</div><div class="fields">' +
        field('tk-w1', 'Berat pertama', '1st weight (MT or kg, as printed)', draft.w1, 'decimal', '') +
        field('tk-w2', 'Berat kedua', '2nd weight (MT or kg)', draft.w2, 'decimal', '') +
        field('tk-ded', 'Potongan (kg)', 'Deduction, kg', draft.ded, 'decimal', '') +
        field('tk-nett', 'Berat bersih', 'Net weight (MT or kg)', draft.nett, 'decimal', '') +
      '</div><p class="hint">' + EA.t('Isi seperti di tiket: MT dengan titik (32.30) atau kg (32300).', 'Key as printed: MT with a dot (32.30) or kg (32300).') + '</p></section>' +

      '<section class="card" aria-labelledby="tk-s2"><h2 id="tk-s2"><span class="step">2</span><span class="inline"><span class="bm">Petak dalam lori ini</span> · <span class="en">The lots on this lorry</span></span></h2>' +
      (fromDn() ? '<p class="hint">' + EA.t('Dari nota hantar DN ' + esc(draft.do_no) + ' (ditanda oleh staf). Untuk ubah, staf betulkan DN di Kutip & hantar sebelum tiket disimpan.', 'From the delivery note DN ' + esc(draft.do_no) + ', ticked by the staff. To change them, the staff corrects the delivery note on Collect & dispatch before the ticket is saved.') + '</p>'
        : '') +     // no delivery note or no lots on it: the note is drawn with the lots
      '<div id="tk-lots"></div><p class="hint" id="tk-sum"></p><div id="tk-bal"></div><div id="tk-harv"></div></section>' +

      (canGrade(ctx.user) ? '<p class="hint">' + EA.t('Selepas simpan, isi gred kilang dari kertas gred yang sama.', 'After saving, key the mill grading from the same WhatsApp post.') + '</p>'
        : '<p class="hint">' + EA.t('Biasanya kerani ladang isi tiket dan gred dari kumpulan WhatsApp. Staf isi tiket hanya jika kerani tiada.', 'Usually the estate clerk keys the ticket and the grading from the WhatsApp group. The staff keys a ticket only when the clerk is away.') + '</p>') +
      field('tk-note', 'Catatan', 'Note (optional)', draft.note, 'text', '') +
      '<div class="bottom-bar"><button type="button" class="btn btn-main" id="tk-save">SAVE TICKET<small>Simpan tiket</small></button></div>' +
      monthCard() + listCard();

    $('#tk-back').onclick = function () { location.hash = ''; };
    var bind = { 'tk-no': 'ticket_no', 'tk-time': 'time', 'tk-do': 'do_no', 'tk-lorry': 'lorry', 'tk-driver': 'driver', 'tk-w1': 'w1', 'tk-w2': 'w2', 'tk-ded': 'ded', 'tk-nett': 'nett', 'tk-note': 'note' };
    Object.keys(bind).forEach(function (id) {
      $('#' + id).oninput = function () {
        var v = this.value;
        if (id === 'tk-lorry') v = v.toUpperCase();
        if (id === 'tk-no' || id === 'tk-do') v = v.replace(/\s/g, '');
        if (['tk-w1', 'tk-w2', 'tk-ded', 'tk-nett'].indexOf(id) >= 0) {
          // v1.27.1: tonnes with a dot (32.30) or kg (32300), as the mill prints it.
          v = v.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'); this.value = v;
        }
        draft[bind[id]] = v; keepDraft(); drawSums();
        if (id === 'tk-do' && !draft.trip) { if (!matchDn() && waitOk()) drawLots(); }
        if (id === 'tk-do' && draft.trip && draft.tripDn && draft.do_no !== draft.tripDn) { dropTrip(); keepDraft(); matchDn() || render(el, ctx); var i2 = $('#tk-do'); if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); } }
      };
    });
    $('#tk-date').onchange = function () { draft.date = this.value || EA.today(); keepDraft(); };
    $('#tk-mill').onchange = function () { draft.mill = this.value; keepDraft(); };
    $('#tk-save').onclick = save;
    drawTrip(); drawLots(); drawSums(); wireList(); drawGradeList();
    if (!noRefresh) refreshOffice();   // v1.19: a redraw from the office answer does not ask again
  }
  var noRefresh = false;
  function quietRender() { noRefresh = true; try { render(el, ctx); } finally { noRefresh = false; } }
  function field(id, bm, en, val, mode, ph) {
    return '<div class="field"><label for="' + id + '"><span class="bm">' + esc(bm) + '</span><span class="en">' + esc(en) + '</span></label>' +
      '<input id="' + id + '" class="text-input"' + (mode && mode !== 'text' ? ' inputmode="' + mode + '"' : '') + ' value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"></div>';
  }

  // The DO no. on the mill ticket is our delivery note number: find that lorry load.
  function matchDn(quiet) {
    var x = trips().find(function (y) { return y.dn && y.dn === draft.do_no; });
    if (!x) return false;
    useTrip(x); if (!quiet) ui().toast(EA.t('Lori dijumpai: DN ', 'Lorry load found: DN ') + x.dn);
    quietRender(); var i = $('#tk-do'); if (i && !quiet) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    return true;
  }
  function useTrip(x) {
    draft.trip = x.trip; draft.lorryBunches = x.bunches; draft.tripDn = x.dn || ''; takeLoose(x);
    draft.dnLots = (x.lots || []).map(function (h) { return Object.assign({}, h); });
    draft.blocks = {}; Object.keys(x.blocks).forEach(function (b) { draft.blocks[b] = String(x.blocks[b]); });
    if (!draft.lorry && x.lorry) draft.lorry = x.lorry;
    if (!draft.driver && x.driver) draft.driver = x.driver;
    if (!draft.do_no && x.dn) draft.do_no = x.dn;
    var m = mills().find(function (mm) { return mm === x.mill; }); if (m) draft.mill = m;
    if (x.date && draft.date === EA.today() && x.date < EA.today()) draft.date = x.date;
    keepDraft();
  }
  function drawTrip() {
    var list = trips();
    $('#tk-tripbox').innerHTML = '<div class="field"><label for="tk-trip"><span class="bm">Muatan lori (nota hantar)</span><span class="en">Lorry load (delivery note)</span></label>' +
      '<select id="tk-trip" class="text-input"><option value="">' + (list.length ? EA.t('— Pilih —', '— Choose —') : EA.t('— Tiada lori menunggu tiket —', '— No lorry load waiting —')) + '</option>' +
      list.map(function (x) { return '<option value="' + esc(x.trip) + '"' + (x.trip === draft.trip ? ' selected' : '') + '>' + esc(tripLabel(x)) + '</option>'; }).join('') + '</select></div>';
    $('#tk-trip').onchange = function () {
      var v = this.value, x = list.find(function (y) { return y.trip === v; });
      if (x) useTrip(x); else { dropTrip(); keepDraft(); }
      render(el, ctx);
    };
  }
  function drawLots() {
    if (fromDn()) {
      var c = calc(draft), inLots = {};
      draft.dnLots.forEach(function (h) { inLots[h.block] = (inLots[h.block] || 0) + num(h.bunches); });
      var g = {};
      draft.dnLots.forEach(function (h) { var x = g[h.lot] || (g[h.lot] = { lot: h.lot, block: h.block, b: 0, who: [] }); x.b += num(h.bunches); if (x.who.indexOf(h.worker_id) < 0) x.who.push(h.worker_id); });
      $('#tk-lots').innerHTML = '<div class="rows">' + Object.keys(g).sort(byLot).map(function (k) {
        return '<div class="list-line"><div><b>' + esc(EA.fh.lotLabel(k, g[k].block)) + '</b><span class="en">' + esc(g[k].who.map(person).join(', ')) + '</span></div><div class="mono">' + g[k].b + ' tandan</div></div>';
      }).join('') + c.blocks.filter(function (b) { return c.split[b].bunches > (inLots[b] || 0); }).map(function (b) {
        return '<div class="list-line"><div><b>Blk ' + esc(b) + '</b><span class="en">' + EA.t('tanpa rekod tuai', 'no harvest record') + '</span></div><div class="mono">' + (c.split[b].bunches - (inLots[b] || 0)) + ' tandan</div></div>';
      }).join('') + '</div>';
      return;
    }
    var cl = calc(draft);
    if (cl.loose) {
      $('#tk-lots').innerHTML = '<p class="hint" id="tk-relai">' + EA.t('DN buah relai: tiada petak dan tiada tandan. Berat bersih di tiket dibahagi ikut kg DN setiap blok.', 'Loose fruit DN: no lots and no bunches. The ticket\'s net weight is shared by the DN\'s kg for each block.') + '</p><div class="rows">' +
        cl.blocks.map(function (b) { return '<div class="list-line"><div><b>Blk ' + esc(b) + '</b><span class="en">' + EA.t('buah relai, dari nota hantar', 'loose fruit, from the delivery note') + '</span></div><div class="mono">' + kgText(cl.loose[b]) + '</div></div>'; }).join('') + '</div>';
      return;
    }
    // No lots on the delivery note: the clerk never ticks lots herself.
    {
      var bl = Object.keys(draft.blocks || {}).filter(function (b) { return num(draft.blocks[b]) > 0; }).sort();
      $('#tk-lots').innerHTML = !draft.trip && waitOk()
        ? '<p class="warn" id="tk-waitdn"><span class="bm">' + (String(draft.do_no || '').trim() ? 'DN ' + esc(String(draft.do_no).trim()) + ' belum diisi oleh staf. ' : '') + 'Tiket boleh disimpan sekarang. Blok dan tan penuai diisi sendiri bila staf isi DN.</span><span class="en">' + (String(draft.do_no || '').trim() ? 'DN ' + esc(String(draft.do_no).trim()) + ' not keyed by the staff yet. ' : '') + 'The ticket can be saved now. Blocks and harvesters\' tonnes fill in by themselves when the staff keys the DN.</span></p>'
        : !draft.trip
        ? '<p class="warn"><span class="bm">Taip No. DO dari tiket (atau pilih lori di atas). Petak datang dari nota hantar staf. Jika lori ini tiada dalam senarai, minta staf isi nota hantar di Kutip & hantar dahulu.</span><span class="en">Type the DO no. from the ticket (or choose the lorry above). The lots come from the staff\'s delivery note. If the lorry is not in the list, ask the staff to write its delivery note on Collect & dispatch first.</span></p>'
        : '<p class="hint">' + EA.t('Staf belum tanda petak untuk lori ini. Tiket boleh disimpan: tan dibahagi ikut blok sahaja, tan penuai belum dikira. Staf tanda petak di Kutip & hantar (BETULKAN).', 'The staff has not ticked the lots for this lorry. The ticket can be saved: tonnes split by block only, harvesters\' tonnes not yet worked out. The staff ticks the lots on Collect & dispatch (CORRECT DN).') + '</p>' +
          (bl.length ? '<div class="rows">' + bl.map(function (b) { return '<div class="list-line"><div><b>Blk ' + esc(b) + '</b><span class="en">' + EA.t('dari nota hantar', 'from the delivery note') + '</span></div><div class="mono">' + num(draft.blocks[b]) + ' tandan</div></div>'; }).join('') + '</div>' : '');
    }
  }
  function drawSums() {
    var c = calc(draft);
    if (num(draft.w1) && num(draft.w2) && $('#tk-nett') && document.activeElement !== $('#tk-nett')) { var nv = /[.,]/.test(String(draft.w1)) ? (c.nettKg / 1000).toFixed(2) : String(c.nettKg); $('#tk-nett').value = nv; draft.nett = nv; }
    var f = flags(draft, c);
    $('#tk-sum').innerHTML = c.loose ? EA.t('Tiket ini: <b>', 'This ticket: <b>') + c.nett.toFixed(2) + '</b> MT · ' + EA.t('buah relai', 'loose fruit') + '<br>' + c.blocks.map(function (b) { return 'Blk ' + esc(b) + ': ' + c.split[b].mt.toFixed(2) + ' MT'; }).join(' · ') +
      f.map(function (x) { return '<span class="warn" style="display:block;margin-top:6px">' + EA.t(esc(x[0]), esc(x[1])) + '</span>'; }).join('')
      : EA.t('Tiket ini: <b>', 'This ticket: <b>') + c.bunches + '</b> ' + EA.t('tandan', 'bunches') + ' · <b>' + c.nett.toFixed(2) + '</b> MT · ABW <b>' + (c.abw || 0) + '</b> ' + EA.t('kg/tandan', 'kg/bunch') +
      (c.blocks.length ? '<br>' + c.blocks.map(function (b) { return 'Blk ' + esc(b) + ': ' + c.split[b].bunches + EA.t(' tandan, ', ' bunches, ') + c.split[b].mt.toFixed(2) + ' MT'; }).join(' · ') : '') +
      f.map(function (x) { return '<span class="warn" style="display:block;margin-top:6px">' + EA.t(esc(x[0]), esc(x[1])) + '</span>'; }).join('');
    var bal = Object.keys(c.balance).filter(function (b) { return c.balance[b] > 0; }).sort();
    $('#tk-bal').innerHTML = bal.length ? '<p class="hint"><b>' + EA.t('Baki blok selepas tiket ini:', 'Block balance after this ticket:') + '</b> ' +
      bal.map(function (b) { return 'Blk ' + esc(b) + ' ' + c.balance[b] + EA.t(' tandan', ' bunches'); }).join(' · ') + '</p>' : '';
    var byW = {};
    c.harv.forEach(function (h) { var x = byW[h.worker_id] || (byW[h.worker_id] = { b: 0, mt: 0, lots: [] }); x.b += h.bunches; x.mt = r3(x.mt + h.mt); if (x.lots.indexOf(h.lot) < 0) x.lots.push(h.lot); });
    $('#tk-harv').innerHTML = c.harv.length && c.nett ? '<p class="hint"><b>' + EA.t('Tan setiap penuai', 'Each harvester\'s tonnes') + '</b></p><div class="rows">' + Object.keys(byW).map(function (w) {
      return '<div class="list-line"><div><b>' + esc(person(w)) + '</b><span class="en">' + esc(w) + EA.t(' · petak ', ' · lot ') + esc(byW[w].lots.join(', ')) + '</span></div><div class="mono">' + byW[w].b + EA.t(' tandan · ', ' bunches · ') + byW[w].mt.toFixed(3) + ' MT</div></div>';
    }).join('') + '</div>' : '';
  }

  // ---------- save ----------
  function problems(c) {
    var p = [];
    if (!draft.ticket_no) p.push(['Isi no. tiket.', 'Fill in the ticket number.']);
    if (!(c.nett > 0)) p.push(['Isi berat (berat pertama dan kedua, atau berat bersih).', 'Fill in the weights (1st and 2nd weight, or net weight).']);
    if (num(draft.w1) && num(draft.w2) && kg(draft.w2) >= kg(draft.w1)) p.push(['Berat kedua mesti kurang dari berat pertama.', 'The 2nd weight must be less than the 1st weight.']);
    if (c.nett > 0 && c.nett < 0.5) p.push(['Berat bersih ' + c.nettKg + ' kg terlalu kecil. Semak berat di tiket.', 'Net weight ' + c.nettKg + ' kg is too small. Check the weights on the ticket.']);
    // v1.27.1: a lorry that went before the trial day has no delivery note in the app: the ticket is saved
    // without lots (its bunches stay in the estate's old files).
    var cf = EA.local.get('ea.cleanDone', '') || '', early = !!cf && draft.date < cf;
    // 1.140 (Brief_Tiket_Dulu_DN_Kemudian, YC Lee 23 Dec 2026 11:14 am "Sign"): with Ciri baru "Tiket dulu" the ticket never
    // waits for the staff's DN. With its DO no. it saves as "menunggu DN"; the office matches the DN by DO no. when it comes.
    if (!draft.trip && !early && !(waitOk() && String(draft.do_no || '').trim())) p.push(waitOk()
      ? ['Isi No. DO dari tiket.', 'Fill in the DO no. from the ticket.']
      : ['Taip No. DO untuk cari nota hantar staf.', 'Type the DO no. to find the staff\'s delivery note.']);
    else if (draft.trip && !c.bunches && !c.loose) p.push(['Pilih petak dalam lori ini.', 'Choose the lots on this lorry.']);
    var twice = saved().find(function (t) { return t.estate === ctx.estate && t.ticket_no === draft.ticket_no && t.key !== draft.replacing; });
    if (gap() < 0) p.push(['Tarikh tiket (' + sd(draft.date) + ') lebih awal daripada tarikh DN (' + sd(draft.tripDate) + '). Semak tarikh DN atau tiket.', 'The ticket date (' + sd(draft.date) + ') is before the DN date (' + sd(draft.tripDate) + '). Check one of the two dates.']);
    if (draft.ticket_no && twice) p.push(['Tiket ' + draft.ticket_no + ' sudah disimpan (' + sd(twice.date) + ').', 'Ticket ' + draft.ticket_no + ' is already saved. Use CORRECT on it instead.']);
    return p;
  }
  // Tarikh DN (Brief_Tarikh_DN v1.0 section 2C): days from the DN's date to the ticket's. Same day or the next: fine. Two or
  // more: a short reason, kept in the ticket's note. Before the DN: stopped. Behind Ciri baru 'tarikhdn'.
  function gap() {
    if (!draft.trip || !draft.tripDate || !draft.date || !(EA.baru && EA.baru('tarikhdn', ctx.estate))) return 0;
    return Math.round((Date.parse(draft.date + 'T00:00:00Z') - Date.parse(draft.tripDate + 'T00:00:00Z')) / 864e5);
  }
  function gapSheet(n) {
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Tiket ' + n + ' hari selepas DN</span><span class="en">The ticket is ' + n + ' days after the DN</span></h2>' +
      '<p class="msg"><span class="bm">DN ' + esc(sd(draft.tripDate)) + ', tiket ' + esc(sd(draft.date)) + '. Semak kedua-dua tarikh. Kalau betul, tulis sebab ringkas.</span><span class="en">DN ' + esc(sd(draft.tripDate)) + ', ticket ' + esc(sd(draft.date)) + '. Check both dates. If they are right, write a short reason.</span></p>' +
      '<div class="field"><label for="tg-why"><span class="bm">Sebab (cth. lori rosak)</span><span class="en">Reason (e.g. lorry broke down)</span></label><input id="tg-why" class="text-input" value="' + esc(draft.gapWhy || '') + '"></div>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="tg-back">‹ BACK<small>‹ BALIK</small></button><button class="btn btn-ok" type="button" id="tg-ok">SAVE<small>Simpan</small></button></div>',
      function (s) {
        s.querySelector('#tg-back').onclick = ui().closeSheet;
        s.querySelector('#tg-ok').onclick = function () {
          var v = s.querySelector('#tg-why').value.trim();
          if (v.length < 3) { ui().toast(EA.t('Tulis sebab ringkas.', 'Write a short reason.'), 'bad'); return; }
          draft.gapWhy = v; keepDraft(); ui().closeSheet(); save();
        };
      });
  }
  // Open question 2 of Brief_DN_Buah_Relai (yes by YC Lee, 28 Dec 2026 11:33 pm): the DN's kg and the ticket's net weight more
  // than 20% apart (of the ticket) → "Betul?". It asks, it does not stop her.
  function kgFar(c) { return !!c.loose && c.nettKg > 0 && Math.abs(c.looseKg - c.nettKg) > 0.2 * c.nettKg; }
  function kgSheet(c) {
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Betul?</span><span class="en">Is this right?</span></h2>' +
      '<p class="msg"><span class="bm">DN: ' + kgText(c.looseKg) + ' buah relai. Tiket: ' + kgText(c.nettKg) + '. Beza lebih 20%. Semak kedua-dua nombor.</span><span class="en">DN: ' + kgText(c.looseKg) + ' loose fruit. Ticket: ' + kgText(c.nettKg) + '. More than 20% apart. Check both numbers.</span></p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="kf-back">‹ BACK<small>‹ BALIK</small></button><button class="btn btn-ok" type="button" id="kf-ok">YES, SAVE<small>Betul, simpan</small></button></div>',
      function (s) {
        s.querySelector('#kf-back').onclick = ui().closeSheet;
        s.querySelector('#kf-ok').onclick = function () { draft.kgOk = c.looseKg + '/' + c.nettKg; keepDraft(); ui().closeSheet(); save(); };
      });
  }
  function problemSheet(p, id) {
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Belum lengkap</span><span class="en">Not complete yet</span></h2>' +
      p.map(function (x) { return '<p class="msg"><span class="bm">' + esc(x[0]) + '</span><span class="en">' + esc(x[1]) + '</span></p>'; }).join('') +
      '<div class="actions"><button class="btn btn-main" type="button" id="' + id + '">OK<small>Betulkan</small></button></div>',
      function (s) { s.querySelector('#' + id).onclick = ui().closeSheet; });
  }
  function save() {
    syncTrip();
    var c = calc(draft), p = problems(c);
    if (p.length) return problemSheet(p, 'tp-ok');
    var g = gap(), noted = / hari selepas DN: /.test(draft.note);
    if (g >= 2 && !noted && !draft.gapWhy) return gapSheet(g);
    var kc = calc(draft);
    if (kgFar(kc) && draft.kgOk !== kc.looseKg + '/' + kc.nettKg) return kgSheet(kc);
    if (g >= 2 && !noted) draft.note = (draft.note.trim() ? draft.note.trim() + ' · ' : '') + 'Tiket ' + g + ' hari selepas DN: ' + draft.gapWhy;
    var old = draft.replacing ? saved().find(function (t) { return t.key === draft.replacing; }) : null;
    var t = { key: old ? old.key : ctx.estate + '-' + draft.ticket_no + '-' + Date.now().toString(36), date: draft.date, estate: ctx.estate,
              ticket_no: draft.ticket_no, trip: draft.trip, lorryBunches: draft.lorryBunches, time: draft.time, mill: draft.mill, do_no: draft.do_no,
              lorry: draft.lorry.trim(), driver: draft.driver.trim(), w1: draft.w1, w2: draft.w2, ded: draft.ded, nettKg: c.nettKg, nett: c.nett,
              bunches: c.bunches, abw: c.abw, split: c.split, harv: c.harv, balance: c.balance, note: draft.note.trim(),
              source: c.source, dnLots: JSON.parse(JSON.stringify(draft.dnLots || [])), blocks: JSON.parse(JSON.stringify(draft.blocks || {})), tripDn: draft.tripDn || '', tripDate: draft.tripDate || '', loose: c.loose || null,
              keyedName: ctx.user.name, rev: old ? (old.rev || 1) + 1 : 1, ids: { blocks: {}, harv: {} } };
    try {
      EA.batchStart();
      t.ids.ticket = EA.save(TAB, ROOM, ctx.estate, { date: t.date, ticket_no: t.ticket_no, trip: t.trip, mill: t.mill, do_no: t.do_no, lorry: t.lorry, driver: t.driver, time: t.time,
        first_kg: String(kg(t.w1) || ''), second_kg: String(kg(t.w2) || ''), deduct_kg: String(num(t.ded)), nett_kg: String(t.nettKg), nett_mt: String(t.nett),
        bunches: String(t.bunches), lorry_bunches: String(t.lorryBunches || ''), abw_kg: String(t.abw), note: t.note }, old ? old.ids.ticket : '').id;
      var oldB = old ? Object.assign({}, old.ids.blocks) : {};
      c.blocks.forEach(function (b) {
        t.ids.blocks[b] = EA.save(TAB_BLK, ROOM, ctx.estate, { date: t.date, ticket_no: t.ticket_no, block: b, bunches: String(c.split[b].bunches), mt: String(c.split[b].mt) },
          oldB[b] || '').id;
        delete oldB[b];
      });
      Object.keys(oldB).forEach(function (b) {
        EA.save(TAB_BLK, ROOM, ctx.estate, { date: old.date, ticket_no: old.ticket_no, block: b, bunches: String(old.split[b].bunches), mt: String(old.split[b].mt) }, oldB[b], 'removed');
      });
      var oldH = old && old.ids.harv ? Object.assign({}, old.ids.harv) : {};
      c.harv.forEach(function (h) {
        t.ids.harv[h.id] = EA.save(TAB_HARV, ROOM, ctx.estate, { date: t.date, ticket_no: t.ticket_no, work_id: h.id, date_cut: h.date, block: h.block, lot: h.lot,
          worker_id: h.worker_id, bunches: String(h.bunches), abw_kg: String(c.abw), mt: String(h.mt), source: c.source }, oldH[h.id] || '').id;
        delete oldH[h.id];
      });
      Object.keys(oldH).forEach(function (wid) {
        var h = (old.harv || []).find(function (x) { return x.id === wid; }) || {};
        EA.save(TAB_HARV, ROOM, ctx.estate, { date: old.date, ticket_no: old.ticket_no, work_id: wid, date_cut: h.date || '', block: h.block || '', lot: h.lot || '',
          worker_id: h.worker_id || '', bunches: String(h.bunches || ''), abw_kg: String(old.abw), mt: String(h.mt || ''), source: old.source || 'ticket' }, oldH[wid], 'removed');
      });
      EA.batchEnd();
    } catch (e) { EA.batchCancel(); ui().toast(EA.t('Tidak dapat simpan: ', 'Could not save: ') + e.message, 'bad'); return; }
    keepTicket(t);
    dropDraft();
    ui().toast(EA.t('Tiket disimpan', 'Ticket saved') + (old ? EA.t(' (dibetulkan)', ' (corrected)') : ''));
    if (navigator.onLine && EA.sendLink()) EA.send();
    render(el, ctx);
    // The clerk keys the grading sheet from the same WhatsApp post, straight after the ticket.
    var graded = gradings().some(function (g) { return g.estate === ctx.estate && g.ticket_no === t.ticket_no; });
    if (canGrade(ctx.user) && !graded) gradeSheet(t.ticket_no, t.date, function () { showText(t.key); });
    else showText(t.key);
  }

  // ---------- the mill grading, keyed by the estate clerk ----------
  function ungraded() {
    var graded = {};
    gradings().forEach(function (g) { if (g.estate === ctx.estate) graded[g.ticket_no] = true; });
    var list = EA.sendLink() ? EA.local.get(K.ungraded + ctx.estate, []) : [];
    saved().forEach(function (t) {     // tickets keyed on this phone, even before the office has them
      if (t.estate === ctx.estate && !list.some(function (x) { return x.ticket_no === t.ticket_no; })) list.push({ ticket_no: t.ticket_no, date: t.date, mill: t.mill, nett_mt: t.nett, do_no: t.do_no });
    });
    return list.filter(function (t) { return !graded[t.ticket_no] && t.date >= daysAgo(30); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }
  function drawGradeList() {
    if (!canGrade(ctx.user) || !$('#tk-gradelist')) return;
    var todo = ungraded();
    var done = gradings().filter(function (g) { return g.estate === ctx.estate; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 5);
    $('#tk-gradelist').innerHTML =
      (todo.length ? '<p class="hint"><b>' + EA.t('Menunggu gred', 'Waiting for grading') + '</b></p>' + todo.map(function (t) {
        return '<div class="list-line"><div><b>' + esc(sd(t.date)) + ' · tiket ' + esc(t.ticket_no) + '</b><span class="en">' + esc(t.mill || '') + (t.nett_mt ? ' · ' + num(t.nett_mt).toFixed(2) + ' MT' : '') + (t.do_no ? ' · DO ' + esc(t.do_no) : '') + '</span></div>' +
          '<div class="acts"><button type="button" class="btn btn-ok" data-grade="' + esc(t.ticket_no) + '" data-gdate="' + esc(t.date) + '">GRADE<small>Isi gred</small></button></div></div>';
      }).join('') : '<p class="hint">' + EA.t('Tiada tiket menunggu gred.', 'No ticket waiting for grading.') + '</p>') +
      (done.length ? '<p class="hint"><b>' + EA.t('Sudah digred', 'Graded') + '</b></p>' + done.map(function (g) {
        return '<div class="list-line"><div><b>' + esc(sd(g.date)) + ' · tiket ' + esc(g.ticket_no) + '</b><span class="en' + (g.flag ? ' warn-t' : '') + '">' + esc(g.flag || EA.t('Gred baik', 'Grading fine')) + '</span></div>' +
          '<div class="acts"><button type="button" class="btn btn-ghost" data-grade="' + esc(g.ticket_no) + '" data-gdate="' + esc(g.date) + '">CORRECT<small>Betulkan</small></button></div></div>';
      }).join('') : '');
    el.querySelectorAll('[data-grade]').forEach(function (b) { b.onclick = function () { gradeSheet(b.dataset.grade, b.dataset.gdate); }; });
  }
  // Poor grading: shown to the staff and the Assistant Manager. Limits are in the shared lists (draft, to confirm).
  function gradeIssues(g) {
    var L = EA.lists.gradingLimits || {}, out = [];
    var unripe = num(g.ur) + num(g.udr);
    if (L.unripe != null && unripe > L.unripe) out.push('Mentah + kurang masak ' + unripe + '% (had ' + L.unripe + '%)');
    if (L.empty != null && num(g.eb) > L.empty) out.push('Tandan kosong ' + num(g.eb) + '% (had ' + L.empty + '%)');
    if (L.rotten != null && num(g.rt) > L.rotten) out.push('Busuk ' + num(g.rt) + '% (had ' + L.rotten + '%)');
    if (L.dirty != null && num(g.dt) > L.dirty) out.push('Kotor ' + num(g.dt) + '% (had ' + L.dirty + '%)');
    if (L.longStalk != null && num(g.ls) > L.longStalk) out.push('Tangkai panjang ' + num(g.ls) + '% (had ' + L.longStalk + '%)');
    var rej = num(g.rej_ur) + num(g.rej_eb) + num(g.rej_rt);
    if (rej) out.push('Ditolak ' + rej + ' tandan (UR ' + num(g.rej_ur) + ', EB ' + num(g.rej_eb) + ', RT ' + num(g.rej_rt) + ')');
    if (num(g.penalty) > 0) out.push('Penalti ' + num(g.penalty) + '%');
    return out;
  }
  function gradeSheet(ticketNo, date, then) {
    function done() { ui().closeSheet(); if (then) setTimeout(then, 0); }
    var old = gradings().find(function (g) { return g.estate === ctx.estate && g.ticket_no === ticketNo; });
    var g = old ? JSON.parse(JSON.stringify(old.g)) : {};
    function f(id, bm, en, k, mode) {
      return '<div class="field"><label for="gs-' + id + '"><span class="bm">' + esc(bm) + '</span><span class="en">' + esc(en) + '</span></label>' +
        '<input id="gs-' + id + '" class="text-input" inputmode="' + (mode || 'decimal') + '" data-gk="' + k + '" value="' + esc(g[k] || '') + '" placeholder="0"></div>';
    }
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Gred kilang · tiket ' + esc(ticketNo) + '</span><span class="en">Mill grading sheet, ' + esc(sd(date)) + '</span></h2>' +
      '<div class="fields">' + f('sample', 'Tandan digred', 'Bunches graded', 'sample', 'numeric') + f('millb', 'Jumlah tandan (kilang)', 'Total bunches counted by the mill', 'mill_bunches', 'numeric') + '</div>' +
      '<p class="hint">' + EA.t('Peratus (%) seperti di kertas gred.', 'Percent, as on the grading sheet.') + '</p>' +
      '<div class="grade-grid">' + GRADES.map(function (x) { return f('g-' + x[0], x[1] + ' · ' + x[2], x[3] + ' %', x[0]); }).join('') + '</div>' +
      '<p class="hint"><b>' + EA.t('Tandan ditolak', 'Rejected bunches') + '</b></p><div class="grade-grid">' +
        f('rur', 'UR · Mentah', 'Unripe', 'rej_ur', 'numeric') + f('reb', 'EB · Kosong', 'Empty', 'rej_eb', 'numeric') + f('rrt', 'RT · Busuk', 'Rotten', 'rej_rt', 'numeric') + '</div>' +
      '<div class="fields">' + f('loose', 'Buah relai (kg)', 'Loose fruit, kg', 'loose') + f('pen', 'Penalti (%)', 'Penalty, %', 'penalty') + '</div>' +
      '<div id="gs-issues"></div>' +
      '<div class="actions"><button class="btn btn-ghost" type="button" id="gs-cancel">' + (then ? 'LATER<small>Gred nanti</small>' : 'CANCEL<small>Batal</small>') + '</button>' +
      '<button class="btn btn-main" type="button" id="gs-save">SAVE GRADING<small>Simpan gred</small></button></div>',
      function (s) {
        function show() {
          var iss = gradeIssues(g);
          s.querySelector('#gs-issues').innerHTML = iss.length ? '<p class="msg"><span class="bm">Gred kurang baik: ' + esc(iss.join('; ')) + '</span><span class="en">Poor grading: it goes on the next morning\'s chit; the staff says what is going on, for the Assistant Manager.</span></p>' : '';
        }
        s.querySelectorAll('[data-gk]').forEach(function (i) { i.oninput = function () { g[i.dataset.gk] = i.value.replace(/[^\d.]/g, ''); show(); }; });
        s.querySelector('#gs-cancel').onclick = done;
        s.querySelector('#gs-save').onclick = function () {
          var iss = gradeIssues(g);
          var row = { date: date, ticket_no: ticketNo, sample: g.sample || '', mill_bunches: g.mill_bunches || '', rej_ur: g.rej_ur || '', rej_eb: g.rej_eb || '', rej_rt: g.rej_rt || '',
                      loose_kg: g.loose || '', penalty_pct: g.penalty || '', grade_flag: iss.join('; ') };
          GRADES.forEach(function (x) { row['g_' + x[0]] = g[x[0]] || ''; });
          var id;
          try { id = EA.save(TAB_GRADE, ROOM, ctx.estate, row, old ? old.id : '').id; }
          catch (e) { ui().toast(EA.t('Tidak dapat simpan: ', 'Could not save: ') + e.message, 'bad'); return; }
          keepGrading({ estate: ctx.estate, ticket_no: ticketNo, date: date, g: g, flag: iss.join('; '), id: id, keyedName: ctx.user.name });
          done();
          ui().toast(EA.t('Gred disimpan', 'Grading saved'));
          if (navigator.onLine && EA.sendLink()) EA.send().then(function () { EA.fh.refreshBacklog(ctx.estate); });
          drawGradeList();
        };
        show();
      });
  }

  // ---------- month to date, and the list ----------
  function monthTickets() {
    var m = EA.today().slice(0, 7);
    return saved().filter(function (t) { return t.estate === ctx.estate && t.date.slice(0, 7) === m; });
  }
  function monthTotals() {
    var list = monthTickets(), byBlock = {}, byMill = {}, mt = 0, bunches = 0, abwMt = 0, abwN = 0;
    list.forEach(function (t) {
      mt += t.nett;
      // v1.39: ABW only from tickets that have a bunch count; a ticket with no bunches counts in tonnes only.
      if (Number(t.bunches) > 0 && Number(t.nett) > 0) { bunches += Number(t.bunches); abwMt += Number(t.nett); abwN++; }
      Object.keys(t.split).forEach(function (b) { byBlock[b] = r3((byBlock[b] || 0) + t.split[b].mt); });
      byMill[t.mill] = r3((byMill[t.mill] || 0) + t.nett);
    });
    return { n: list.length, mt: r3(mt), bunches: bunches, abwN: abwN, abw: bunches ? r2(abwMt * 1000 / bunches) : 0, byBlock: byBlock, byMill: byMill };
  }
  function monthCard() {
    var s = monthTotals();
    var d = new Date(EA.today() + 'T00:00:00');
    return '<section class="card" id="tk-month"><h2><span class="inline"><span class="bm">Bulan ini · ' + esc(ui().monBm[d.getMonth()]) + '</span> · <span class="en">Month to date (tickets on this phone)</span></span></h2>' +
      (s.n ? '<div class="list-line"><div><b>' + s.mt.toFixed(2) + ' MT · ' + s.n + ' tiket' + (s.abw ? ' · ABW ' + s.abw + ' kg' + (s.abwN < s.n ? ' (' + s.abwN + ' tiket)' : '') : '') + '</b><span class="en">' +
        Object.keys(s.byBlock).sort().map(function (b) { return 'Blk ' + esc(b) + ' ' + s.byBlock[b].toFixed(2); }).join(' · ') + '</span><span class="en">' +
        Object.keys(s.byMill).map(function (m) { return esc(m) + ' ' + s.byMill[m].toFixed(2); }).join(' · ') + '</span></div></div>'
        : '<p class="hint">' + EA.t('Belum ada tiket bulan ini.', 'No tickets this month yet.') + '</p>') + '</section>';
  }
  function allIds(t) { return [t.ids.ticket].concat(Object.keys(t.ids.blocks).map(function (b) { return t.ids.blocks[b]; }), Object.keys(t.ids.harv || {}).map(function (h) { return t.ids.harv[h]; })); }
  function listCard() {
    var list = saved().filter(function (t) { return t.estate === ctx.estate; }).sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? 1 : -1; }).slice(0, 15);
    return '<section class="card" id="tk-list"><h2><span class="inline"><span class="bm">Tiket terkini</span> · <span class="en">Recent tickets on this phone</span></span></h2>' +
      (list.length ? list.map(function (t) {
        var waiting = allIds(t).some(function (i) { return EA.isWaiting(i); });
        return '<div class="list-line"><div><b>' + esc(sd(t.date)) + ' · ' + esc(t.ticket_no) + ' · ' + t.nett.toFixed(2) + ' MT</b><span class="en">' + esc(t.mill) + ' · ' +
          Object.keys(t.split).sort().map(function (b) { return 'Blk ' + esc(b) + ' ' + t.split[b].mt.toFixed(2); }).join(', ') + (t.loose ? ' · ' + EA.t('buah relai', 'loose fruit') : ' · ABW ' + t.abw + ' kg') + '</span>' +
          '<span class="pill ' + (waiting ? 'wait">' + EA.t('Menunggu', 'Waiting') : 'ok">' + EA.t('Dihantar', 'Sent')) + '</span></div>' +
          '<div class="acts"><button type="button" class="btn btn-ghost" data-tview="' + esc(t.key) + '">VIEW<small>Lihat</small></button>' +
          (canKey(ctx.user) ? '<button type="button" class="btn btn-ghost" data-tfix="' + esc(t.key) + '">CORRECT<small>Betulkan</small></button>' : '') + '</div></div>';
      }).join('') : '<p class="hint">' + EA.t('Belum ada.', 'None yet.') + '</p>') + '</section>';
  }
  function wireList() {
    el.querySelectorAll('[data-tview]').forEach(function (b) { b.onclick = function () { showText(b.dataset.tview); }; });
    el.querySelectorAll('[data-tfix]').forEach(function (b) {
      b.onclick = function () {
        var t = saved().find(function (x) { return x.key === b.dataset.tfix; });
        if (!t) return;
        var d = blank();
        Object.assign(d, { date: t.date, trip: t.trip, lorryBunches: t.lorryBunches || 0, ticket_no: t.ticket_no, time: t.time, mill: t.mill, do_no: t.do_no, lorry: t.lorry, driver: t.driver,
                  w1: t.w1, w2: t.w2, ded: t.ded || '', nett: String(t.nettKg || Math.round(t.nett * 1000)), note: t.note || '', replacing: t.key,
                  dnLots: JSON.parse(JSON.stringify(t.dnLots || [])), tripDn: t.tripDn || '', tripDate: t.tripDate || '', loose: JSON.parse(JSON.stringify(t.loose || {})) });
        if (t.source === 'dn') d.blocks = JSON.parse(JSON.stringify(t.blocks || {}));
        else if (!(t.harv || []).length) Object.keys(t.split).forEach(function (k) { d.blocks[k] = String(t.split[k].bunches); });
        draft = d;
        keepDraft(); render(el, ctx); window.scrollTo(0, 0);
      };
    });
  }

  // ---------- the ticket text for WhatsApp ----------
  function ticketText(t) {
    var est = EA.lists.estate(t.estate), s = monthTotals();
    var L = [];
    L.push('*TIKET KILANG ' + (est ? est.company + ' ' : '') + t.estate + '*' + (t.rev > 1 ? ' _(dibetulkan · corrected)_' : ''));
    L.push('Tiket ' + t.ticket_no + ' · ' + t.mill + ' · ' + sd(t.date) + (t.time ? ' ' + t.time : ''));
    L.push('Lori ' + (t.lorry || '-') + (t.do_no ? ' · DO ' + t.do_no : ''));
    L.push('Berat bersih · Net weight: ' + t.nett.toFixed(2) + ' MT' + (num(t.w1) && num(t.w2) ? ' (' + kg(t.w1) + ' − ' + kg(t.w2) + (num(t.ded) ? ' − ' + num(t.ded) : '') + ' kg)' : ''));
    Object.keys(t.split).sort().forEach(function (b) { L.push('Blk ' + b + ': ' + (t.loose ? 'buah relai, ' : t.split[b].bunches + ' tandan, ') + t.split[b].mt.toFixed(2) + ' MT'); });
    if (!t.loose) L.push('ABW: ' + t.abw + ' kg/tandan' + (t.lorryBunches && t.lorryBunches !== t.bunches ? ' · lori ' + t.lorryBunches + ' tandan' : ''));
    if ((t.harv || []).length) {
      var lots = {}; t.harv.forEach(function (h) { lots[h.lot] = (lots[h.lot] || 0) + h.bunches; });
      L.push('Petak · Lots: ' + Object.keys(lots).sort(byLot).map(function (l) { return l + ' (' + lots[l] + ')'; }).join(', '));
    }
    var bal = Object.keys(t.balance || {}).filter(function (b) { return t.balance[b] > 0; }).sort();
    if (bal.length) L.push('Baki blok · Block balance: ' + bal.map(function (b) { return 'Blk ' + b + ' ' + t.balance[b]; }).join(', '));
    if (t.note) L.push('Catatan: ' + t.note);
    L.push('Bulan ini · Month to date: ' + s.mt.toFixed(2) + ' MT (' + s.n + ' tiket)');
    L.push('Disediakan: ' + (t.keyedName || ''));
    return L.join('\n');
  }
  function showText(key) {
    var t = saved().find(function (x) { return x.key === key; });
    if (!t) return;
    var text = ticketText(t);
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Tiket untuk WhatsApp</span><span class="en">Ticket for the WhatsApp group</span></h2>' +
      '<pre class="chit" id="tk-text">' + esc(text) + '</pre>' +
      '<div class="actions"><button class="btn btn-ghost" type="button" id="tt-copy">COPY<small>Salin</small></button>' +
      '<button class="btn btn-ok" type="button" id="tt-wa">WHATSAPP<small>Hantar ke WhatsApp</small></button></div>' +
      '<div class="actions"><button class="btn btn-ghost" type="button" id="tt-close">CLOSE<small>Tutup</small></button></div>',
      function (s) {
        s.querySelector('#tt-close').onclick = ui().closeSheet;
        s.querySelector('#tt-copy').onclick = function () { EA.fh.copyText(text); };
        s.querySelector('#tt-wa').onclick = function () {
          if (navigator.share) navigator.share({ text: text }).catch(function () {});
          else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
        };
      });
  }

  // For the morning chit with no office link: this phone's gradings that came out poor.
  function gradingAlerts(estate) {
    return gradings().filter(function (g) { return g.estate === estate && g.flag; })
      .map(function (g) { return { ticket_no: g.ticket_no, date: g.date, flag: g.flag }; });
  }

  document.addEventListener('ea:sync', function () {
    if (!el || !document.body.contains(el) || el.hidden || !$('#tk-list')) return;
    $('#tk-list').outerHTML = listCard(); wireList();
  });

  EA.fh.ticket = { render: render, gradingAlerts: gradingAlerts };
})();
