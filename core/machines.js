// Foundation: Senarai jentera · Machine list (Brief_Senarai_Jentera v1.0, signed by YC Lee 25 Dec 2026 9:20 pm; question 2 "A").
// Sample "E-Book machine list". Needs signal. Behind Ciri baru "Senarai jentera" (jenteralist).
// - One list (LIST_MACHINES in the office). HQ or Liew asks: a new vehicle, a move (three kinds, and back home), a write-off.
// - Nothing changes on any list until the Owner taps LULUS. The one who asks never approves. A refusal changes nothing.
// - The service history goes with the machine. A machine with a service waiting for Liew cannot be moved or written off.
// - Liew corrects the service rule of a machine, and replaces a temporary number (BARU-01) once by the real plate.
// - Every change is kept: who asked, who answered, when. Nothing is deleted. Latihan: one login practises both hands.
window.EA = window.EA || {};
EA.roomViews = EA.roomViews || {};
(function () {
  var el = null, ctx = null, data = null, loading = false, failed = '', view = 'list', cur = '', f = {}, toast = '', who = 'A', busy = false;
  var CACHE = 'ea.mach.';
  function esc(s) { return EA.ui.esc(s); }
  function T(a, b) { return EA.t(a, b); }
  function num(n) { return Number(n).toLocaleString('en'); }
  function dmy(s) { s = String(s || ''); return s ? Number(s.slice(8, 10)) + '/' + Number(s.slice(5, 7)) + '/' + s.slice(2, 4) : ''; }
  function nm(e) { return e === 'SDK' ? 'HQ Sandakan' : EA.lists.estateName ? EA.lists.estateName(e) : e; }
  function clean(v) { return String(v || '').toUpperCase().replace(/\s+/g, ''); }
  var KIND = { traktor: ['Traktor', 'Tractor'], backhoe: ['Backhoe', 'Backhoe'], lori: ['Lori', 'Lorry'], excavator: ['Excavator', 'Excavator'], pacuan: ['Pacuan', 'Pickup'], genset: ['Genset', 'Genset'] };
  var MOVE = { S: ['Sokongan sementara', 'Lent for now', 'Dipinjam. Estet asal tidak berubah.', 'Lent, no end date yet. Its home estate does not change.'],
    B: ['Agihan bertempoh', 'For a period', 'Dari satu tarikh hingga satu tarikh, kemudian ia pulang sendiri.', 'From one date to another, then it goes back by itself.'],
    T: ['Pindah tetap', 'Moved for good', 'Estet asal bertukar mulai tarikh itu.', 'Its home estate changes from that date.'] };
  var WORD = { 'new': ['Kenderaan baharu', 'New vehicle'], S: MOVE.S, B: MOVE.B, T: MOVE.T, R: ['Pulang ke estet asal', 'Back to its home estate'], off: ['Lupus', 'Write off'], rule: ['Peraturan servis dibetulkan', 'Service rule corrected'], plate: ['Nombor sebenar', 'Real number plate'] };
  var OFF = { 'Dijual': 'Sold', 'Rosak teruk': 'Badly damaged', 'Kemalangan': 'Accident', 'Lain-lain': 'Other' };
  var ERR = {
    nolink: ['Skrin ini perlu pautan hantar dan isyarat.', 'This screen needs the sending link and signal.'], offline: ['Tiada isyarat. Cuba lagi bila ada isyarat.', 'No signal. Try again when there is signal.'],
    slow: ['Google lambat. Cuba lagi sebentar.', 'Google is slow. Try again in a moment.'], busy: ['Pejabat sibuk. Cuba lagi sebentar.', 'The office is busy. Try again in a moment.'],
    unknown_action: ['Pejabat belum ada senarai jentera. Pemilik perlu kemas kini skrip pejabat.', 'The office has no machine list page yet. The Owner must update the office script.'],
    not_allowed: ['Anda tidak boleh buat ini.', 'You cannot do this.'], already: ['Sudah ada permintaan yang menunggu Pemilik.', 'A request already waits for the Owner.'],
    dup_reg: ['Nombor ini sudah ada dalam senarai.', 'This number is already on the list.'], bad_reg: ['Tulis nombor pendaftaran (3 hingga 14 huruf atau nombor).', 'Write the registration number (3 to 14 letters or digits).'],
    bad_kind: ['Pilih jenis.', 'Pick the kind.'], bad_estates: ['Pilih estet.', 'Pick the estate.'], bad_co: ['Pilih syarikat pemilik.', 'Pick the owner company.'], bad_meter: ['Isi meter sekarang.', 'Key the meter now.'],
    bad_move: ['Pilih jenis pindah.', 'Pick the kind of move.'], bad_date: ['Pilih tarikh (paling awal 31 hari lepas).', 'Pick the date (31 days ago at the earliest).'], bad_until: ['Pilih tarikh hingga, selepas tarikh dari.', 'Pick the until date, after the from date.'], need_reason: ['Pilih sebab.', 'Pick a reason.'],
    svc_waiting: ['Ada servis menunggu pengesahan Liew. Sahkan servis itu dahulu.', 'A service waits for Liew. Confirm that service first.'], mach_later: ['Sudah ada perubahan yang diluluskan dan belum bermula.', 'A change is already approved and has not started yet.'],
    mach_here: ['Jentera sudah di estet itu.', 'The machine is already at that estate.'], mach_back: ['Itu estet asalnya. Guna PULANG.', 'That is its home estate. Use BACK HOME.'], mach_home: ['Jentera sudah di estet asalnya.', 'The machine is already at its home estate.'],
    bad_machine: ['Jentera ini tiada dalam senarai atau sudah dilupus.', 'This machine is not on the list, or is written off.'], nothing_waiting: ['Permintaan ini sudah dijawab.', 'This request is already answered.'], same_person: ['Orang yang minta tidak boleh luluskan.', 'The one who asks may not approve.'],
    bad_rule: ['Isi jam atau km, bulan (1 hingga 24), servis besar setiap berapa kali, dan sekurang-kurangnya satu bahan.', 'Key the hours or km, the months (1 to 24), how often a major service comes, and at least one material.'], plate_done: ['Nombor ini bukan nombor sementara.', 'This is not a temporary number.'] };
  function errText(e) { var m = ERR[e] || ['Pejabat menolak: ' + e, 'Office refused: ' + e]; return T(m[0], m[1]); }
  function prac() { return !!(EA.practice && EA.practice()); }
  // Who sees the page: the Owner, HQ, Liew (Pengesah servis) and the auditor. The office checks it again.
  EA.machSees = function (u, est) {
    u = u || EA.currentUser();
    if (!u || !EA.baru || !EA.baru('jenteralist', est)) return false;
    return u.role === 'Owner' || u.role === 'HQ' || prac() || !!(EA.svcLiew && EA.svcLiew(u)) || !!(EA.svcAudit && EA.svcAudit(u));
  };
  function ckey(u) { return CACHE + u.code + (prac() ? '.L' : ''); }
  EA.machWaiting = function (u) { var c = u && EA.local.get(ckey(u), null); return c && c.asks && c.can && c.can.answer ? c.asks.length : 0; };
  async function call(action, x) {
    var j = null; try { j = await EA.askFull(action, Object.assign({ estate: ctx.estate }, x || {})); } catch (e) {}
    j = j || { ok: false, error: 'busy' };
    if (j.ok && j.machines) { data = j; EA.local.set(ckey(ctx.user), j); }
    return j;
  }
  async function load() {
    loading = true; failed = ''; if (!data) data = EA.local.get(ckey(ctx.user), null); draw();
    var j = await call('mach'); loading = false; if (!j.ok) failed = j.error || 'busy';
    if (el && document.body.contains(el) && (view === 'list' || !data)) draw();
  }
  function kd(k) { var x = KIND[k] || [k, k]; return T(x[0], x[1]); }
  function one(g) { return (data.machines || []).find(function (m) { return m.reg === g; }); }
  function word(c) { var w = WORD[c] || [c, c]; return T(w[0], w[1]); }
  function way(q) { return (q.from ? nm(q.from) : '') + (q.from && q.to ? ' → ' : '') + (q.to ? nm(q.to) : ''); }
  function pill(m) { return m.gone ? ['gy', T('Dilupus', 'Written off')] : m.ask ? ['', T('Menunggu Pemilik', 'Waiting for the Owner')] : m.lent ? ['', T('Di ', 'At ') + nm(m.loc)] : ['ok', T('Aktif', 'Active')]; }
  function unit(u) { return u === 'km' ? 'km' : T('jam', 'hours'); }
  function lastOf(m) { return m.last ? T('servis lepas ', 'last service ') + num(m.last.meter) + ' ' + unit(m.last.unit) + ' · ' + dmy(m.last.date) : ''; }
  function row(m, tap) {
    var p = pill(m), t = tap ? 'button type="button" data-m="' + esc(m.reg) + '"' : 'div';
    return '<' + t + ' class="sv-row"><span><b>' + esc(m.reg) + '</b><small>' + esc(kd(m.kind)) + (m.model ? ' · ' + esc(m.model) : '') + ' · ' + T('milik ', 'owned by ') + esc(m.co) + '</small>' + (m.last && !m.gone ? '<small>' + lastOf(m) + '</small>' : '') + '</span><span class="sv-p ' + p[0] + '">' + esc(p[1]) + '</span></' + (tap ? 'button' : 'div') + '>';
  }
  function head(a, b) { return '<div class="room-top"><button type="button" class="back-btn" id="mc-back">‹ BACK<small>‹ BALIK</small></button><div class="grow"><h1>' + esc(a) + '</h1><span class="brand-sub">' + esc(b) + '</span></div></div>'; }
  function chips(name, items, on) { return '<div class="sv-chips" role="group">' + items.map(function (x) { return '<button type="button" data-f="' + name + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (on === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; }
  function lbl(a, b, s1, s2) { return '<h2 class="sv-h">' + T(a, b) + (s1 ? '<small>' + T(s1, s2) + '</small>' : '') + '</h2>'; }
  function send(k, small) { return '<p class="sv-err" id="mc-err" role="alert"></p><button type="button" class="btn btn-main" data-send="' + k + '">' + (small || 'SEND TO THE OWNER<small>HANTAR KEPADA PEMILIK</small>') + '</button>'; }
  function askLine(q) {
    return '<b>' + esc(q.reg) + ' · ' + word(q.change) + '</b><small>' + (q.change === 'new' ? esc(kd(q.kind)) + (q.model ? ' · ' + esc(q.model) : '') + ' · ' + esc(nm(q.to)) + ' · ' + T('milik ', 'owned by ') + esc(q.co) + ' · meter ' + num(q.meter || 0) :
      esc(way(q)) + (q.d1 ? ' · ' + (q.change === 'off' ? '' : T('dari ', 'from ')) + dmy(q.d1) + (q.d2 ? T(' hingga ', ' to ') + dmy(q.d2) : '') : '') + (q.reason ? ' · ' + esc(T(q.reason, OFF[q.reason] || q.reason)) : '')) + (q.note ? ' · ' + esc(q.note) : '') + '</small><small>' + T('Diminta oleh ', 'Asked by ') + esc(q.by) + ' · ' + dmy(q.at) + ' ' + esc(q.at.slice(11)) + '</small>';
  }
  function asker() { return !!(data.can && data.can.ask && (!prac() || who === 'A')); }
  function answerer() { return !!(data.can && data.can.answer && (!prac() || who === 'O')); }
  function listHtml() {
    var h = head(T('Jentera', 'Machines'), T('Semua estet', 'Every estate')), D = data;
    if (prac()) h += '<div class="sv-seg" id="mc-who" style="grid-template-columns:1fr 1fr">' + [['A', T('Liew · minta', 'Liew · asks')], ['O', T('Pemilik · lulus', 'Owner · approves')]].map(function (x) { return '<button type="button" data-who="' + x[0] + '" aria-pressed="' + (who === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (toast) h += '<div class="sv-toast" role="status"><b>' + esc(toast) + '</b></div>';
    if (failed) h += '<p class="warn">' + esc(errText(failed)) + (D.at ? ' ' + T('Senarai dari ', 'List from ') + dmy(D.at) + ' ' + esc(D.at.slice(11)) + '.' : '') + '</p>';
    if (D.asks.length) h += '<h2 class="sv-h">' + (answerer() ? T('Tunggu keputusan anda', 'Waiting for your answer') : T('Menunggu Pemilik', 'Waiting for the Owner')) + ' · ' + D.asks.length + '<small>' + T('Senarai belum berubah', 'The list has not changed yet') + '</small></h2>' + D.asks.map(function (q) {
      return '<div class="sv-box" data-ask="' + esc(q.ref) + '">' + askLine(q) + (answerer() ? (f.no === q.ref ? '<label class="sv-f">' + T('Kenapa ditolak? (jika mahu)', 'Why refused? (if you wish)') + '<textarea id="mc-no" rows="2" maxlength="200"></textarea></label><div class="sv-two"><button type="button" class="btn btn-ghost" data-nox="1">BACK<small>Balik</small></button><button type="button" class="btn btn-ghost sv-bad" data-no2="' + esc(q.ref) + '">REFUSE<small>TOLAK</small></button></div>' :
        '<div class="sv-two"><button type="button" class="btn btn-main" data-ok="' + esc(q.ref) + '">APPROVE<small>LULUS</small></button><button type="button" class="btn btn-ghost sv-bad" data-no="' + esc(q.ref) + '">REFUSE<small>TOLAK</small></button></div>') : '') + '</div>';
    }).join('') + '<p class="sv-err" id="mc-err" role="alert"></p>';
    if (asker()) h += '<button type="button" class="btn btn-main" data-go="new">+ NEW VEHICLE<small>+ KENDERAAN BAHARU</small></button>';
    h += '<button type="button" class="sv-row" data-go="log"><span><b>' + T('Rekod perubahan jentera', 'Machine changes') + '</b><small>' + T('Siapa minta, siapa lulus, bila', 'Who asked, who approved, when') + '</small></span><span class="sv-p gy">' + (D.log.length + (D.more || 0)) + ' ›</span></button>';
    ['KWNN', 'SSGT', 'PTAN', 'MELU', 'SDK'].forEach(function (e) {
      var l = D.machines.filter(function (m) { return m.home === e && !m.gone; }); if (!l.length) return;
      h += '<details class="mc-est" data-e="' + e + '"' + (e === ctx.estate || (f.open || {})[e] ? ' open' : '') + '><summary><b>' + esc(nm(e)) + '</b><small>' + l.length + T(' aktif', ' active') + '</small></summary><div class="sv-list">' + l.map(function (m) { return row(m, true); }).join('') + '</div></details>';
    });
    var g = D.machines.filter(function (m) { return m.gone; });
    if (g.length) h += '<details class="mc-est" data-e="gone"' + ((f.open || {}).gone ? ' open' : '') + '><summary><b>' + T('Dilupus', 'Written off') + '</b><small>' + g.length + '</small></summary><div class="sv-list">' + g.map(function (m) { return row(m, true); }).join('') + '</div></details>';
    return h;
  }
  function oneHtml(m) {
    var h = head(m.reg, kd(m.kind) + (m.model ? ' · ' + m.model : '')), r = m.rule, pend = m.ask && data.asks.find(function (q) { return q.ref === m.ask; });
    h += '<dl class="sv-kv"><dt>' + T('Di mana', 'Where') + '</dt><dd>' + esc(nm(m.loc)) + (m.to ? T(' · hingga ', ' · until ') + dmy(m.to) : '') + '</dd><dt>' + T('Estet asal', 'Home estate') + '</dt><dd>' + esc(nm(m.home)) + '</dd><dt>' + T('Milik', 'Owned by') + '</dt><dd>' + esc(m.co) + '</dd><dt>Status</dt><dd>' + esc(pill(m)[1]) + '</dd>' +
      (m.last ? '<dt>' + T('Servis lepas', 'Last service') + '</dt><dd>' + num(m.last.meter) + ' ' + unit(m.last.unit) + ' · ' + dmy(m.last.date) + '</dd>' : '') + (r ? '<dt>' + T('Peraturan servis', 'Service rule') + '</dt><dd>' + (r.ivm ? num(r.ivm) + ' ' + unit(r.unit) + T(' atau ', ' or ') : '') + r.ivmo + T(' bulan, mana dahulu', ' months, whichever comes first') + '</dd>' : '') + (m.was ? '<dt>' + T('Nombor lama', 'Old number') + '</dt><dd>' + esc(m.was) + '</dd>' : '') + '</dl>';
    if (m.gone) return h + '<div class="sv-box"><b>' + T('Dilupus', 'Written off') + (m.off ? ' · ' + dmy(m.off) : '') + '</b><small>' + T('Rekod servisnya kekal. Tiada yang dipadam.', 'Its service history stays. Nothing is deleted.') + '</small></div>';
    if (m.next) h += '<div class="sv-box"><b>' + (m.next.to ? T('Ke ', 'To ') + esc(nm(m.next.to)) : T('Lupus', 'Write off')) + T(' mulai ', ' from ') + dmy(m.next.from) + '</b><small>' + T('Sudah diluluskan.', 'Already approved.') + '</small></div>';
    else if (pend) h += '<div class="sv-box">' + askLine(pend) + '<small class="sv-amb">' + T('Menunggu Pemilik.', 'Waiting for the Owner.') + '</small></div>';
    else if (m.wait) h += '<div class="sv-box red"><b>' + T('Ada servis menunggu pengesahan Liew.', 'A service waits for Liew.') + '</b><small>' + T('Sahkan servis itu dahulu. Kemudian baru boleh pindah atau lupus.', 'Confirm it first, then move or write off.') + '</small></div>';
    else if (asker()) h += (m.lent ? '<button type="button" class="btn btn-main" data-go="back">BACK HOME<small>PULANG KE ' + esc(nm(m.home)).toUpperCase() + '</small></button>' : '') + '<button type="button" class="btn ' + (m.lent ? 'btn-ghost' : 'btn-main') + '" data-go="move">MOVE<small>PINDAH</small></button><button type="button" class="btn btn-ghost sv-bad" data-go="off">WRITE OFF<small>LUPUS</small></button>';
    if (data.can.rule && asker()) h += (/^BARU-/.test(m.reg) && !m.was && !pend ? '<button type="button" class="btn btn-main" data-go="plate">REAL NUMBER PLATE<small>NOMBOR SEBENAR</small></button>' : '') + '<button type="button" class="btn btn-ghost" data-go="rule">SERVICE RULE<small>' + (r ? 'BETULKAN PERATURAN SERVIS' : 'ISI PERATURAN SERVIS') + '</small></button>';
    var L = data.log.filter(function (q) { return q.reg === m.reg || (m.was && q.reg === m.was); });
    if (L.length) h += lbl('Perubahan', 'Changes') + L.map(logRow).join('');
    return h;
  }
  function logRow(q) {
    return '<div class="sv-row"><span><b>' + esc(q.reg) + ' · ' + word(q.change) + '</b><small>' + (q.change === 'rule' || q.change === 'plate' ? esc(q.note) : esc(way(q)) + (q.d1 ? ' · ' + dmy(q.d1) + (q.d2 ? T(' hingga ', ' to ') + dmy(q.d2) : '') : '') + (q.reason ? ' · ' + esc(T(q.reason, OFF[q.reason] || q.reason)) : '')) + '</small><small>' + (q.ans ? T('Diminta ', 'Asked by ') + esc(q.by) + ' ' + dmy(q.at) + ' · ' + (q.ans.step === 'ok' ? T('lulus ', 'approved by ') : T('ditolak ', 'refused by ')) + esc(q.ans.by) + ' ' + dmy(q.ans.at) + (q.ans.note ? ' · ' + esc(q.ans.note) : '') : esc(q.by) + ' · ' + dmy(q.at)) + '</small></span>' +
      (q.ans ? '<span class="sv-p ' + (q.ans.step === 'ok' ? 'ok' : 'bad') + '">' + (q.ans.step === 'ok' ? T('Lulus', 'Approved') : T('Ditolak', 'Refused')) + '</span>' : '') + '</div>';
  }
  function logHtml() { return head(T('Rekod perubahan jentera', 'Machine changes'), T('Semua estet · terbaru dahulu', 'Every estate · newest first')) + (data.log.map(logRow).join('') || '<p class="hint">' + T('Belum ada perubahan.', 'No change yet.') + '</p>') + (data.more ? '<p class="hint">+' + data.more + T(' lagi di pejabat', ' more at the office') + '</p>' : '') + '<p class="hint">' + T('Tiada yang dipadam.', 'Nothing is deleted.') + '</p>'; }
  function ests(skip) { return data.ests.filter(function (e) { return skip.indexOf(e) < 0; }).map(function (e) { return [e, nm(e)]; }); }
  function formHtml() {
    var m = cur ? one(cur) : null;
    if (view === 'new') return head(T('Kenderaan baharu', 'New vehicle'), T('Pemilik luluskan dahulu', 'The Owner approves first')) +
      '<label class="sv-f">' + T('No. pendaftaran', 'Registration no.') + '<input id="mc-reg" maxlength="14" autocomplete="off" autocapitalize="characters" value="' + esc(f.reg || '') + '"></label><div class="sv-chips"><button type="button" data-temp="1">' + T('Belum ada nombor', 'No number plate yet') + '</button></div>' +
      lbl('Jenis', 'Kind') + chips('kind', Object.keys(KIND).map(function (k) { return [k, kd(k)]; }), f.kind) +
      '<label class="sv-f">' + T('Model (jika tahu)', 'Model, if known') + '<input id="mc-model" maxlength="60" value="' + esc(f.model || '') + '"></label>' +
      lbl('Estet', 'Estate') + chips('to', ests([]), f.to) + lbl('Milik syarikat', 'Owner company', 'Tidak berubah bila jentera dipindah', 'Does not change when the machine moves') + chips('co', [['SPLT', 'SPLT'], ['PJSB', 'PJSB']], f.co) +
      '<label class="sv-f">' + T('Meter sekarang (jam atau km)', 'Meter now (hours or km)') + '<input id="mc-meter" class="sv-num" inputmode="numeric" value="' + esc(f.meter || '') + '"></label>' +
      '<div class="sv-box"><small>' + T('Peraturan servis diambil dari jenis yang sama. Liew boleh betulkan selepas lulus.', 'The service rule is copied from the same kind. Liew may correct it after approval.') + '</small></div>' + send('new');
    if (!m) { view = 'list'; return listHtml(); }
    if (view === 'move') return head(T('Pindah · ', 'Move · ') + m.reg, T('Sekarang di ', 'Now at ') + nm(m.loc)) + lbl('Jenis pindah', 'Kind of move') + ['S', 'B', 'T'].map(function (k) { return '<button type="button" class="sv-row mc-pick' + (f.kd === k ? ' on' : '') + '" data-f="kd" data-v="' + k + '" aria-pressed="' + (f.kd === k) + '"><span><b>' + T(MOVE[k][0], MOVE[k][1]) + '</b><small>' + T(MOVE[k][2], MOVE[k][3]) + '</small></span></button>'; }).join('') +
      lbl('Ke estet', 'To estate') + chips('to', ests([m.loc, m.home]), f.to) + '<div class="sv-two"><label class="sv-f">' + T('Dari', 'From') + '<input type="date" id="mc-d1" value="' + esc(f.d1 || data.today) + '"></label>' + (f.kd === 'B' ? '<label class="sv-f">' + T('Hingga', 'Until') + '<input type="date" id="mc-d2" min="' + esc(f.d1 || data.today) + '" value="' + esc(f.d2 || '') + '"></label>' : '') + '</div>' +
      '<label class="sv-f">' + T('Nota (jika ada)', 'Note, if any') + '<textarea id="mc-note" rows="2" maxlength="200">' + esc(f.note || '') + '</textarea></label><div class="sv-box"><small>' + T('Rekod servis ikut jentera. Servis seterusnya dikira dari servis lepas, bukan dari hari pindah.', 'The service history goes with the machine. The next service counts from the last one, not from the day it moved.') + '</small></div>' + send('move');
    if (view === 'back') return head(T('Pulang · ', 'Back home · ') + m.reg, nm(m.loc) + ' → ' + nm(m.home)) + '<label class="sv-f">' + T('Dari', 'From') + '<input type="date" id="mc-d1" value="' + esc(f.d1 || data.today) + '"></label><label class="sv-f">' + T('Nota (jika ada)', 'Note, if any') + '<textarea id="mc-note" rows="2" maxlength="200">' + esc(f.note || '') + '</textarea></label>' + send('back');
    if (view === 'off') return head(T('Lupus · ', 'Write off · ') + m.reg, nm(m.loc)) + lbl('Sebab', 'Reason') + chips('why', data.off.map(function (w) { return [w, T(w, OFF[w] || w)]; }), f.why) + '<label class="sv-f">' + T('Tarikh', 'Date') + '<input type="date" id="mc-d1" value="' + esc(f.d1 || data.today) + '"></label><label class="sv-f">' + T('Nota (jika ada)', 'Note, if any') + '<textarea id="mc-note" rows="2" maxlength="200">' + esc(f.note || '') + '</textarea></label>' +
      '<div class="sv-box"><small>' + T('Ia hilang dari senarai servis, kalendar dan chit. Rekod lamanya kekal. Tiada yang dipadam.', 'It leaves the service list, the calendar and the chit. Its history stays. Nothing is deleted.') + '</small></div>' + send('off');
    if (view === 'plate') return head(T('Nombor sebenar · ', 'Real number · ') + m.reg, T('Sekali sahaja. Rekod lama kekal bersambung.', 'Once only. The old records stay joined.')) + '<label class="sv-f">' + T('No. pendaftaran', 'Registration no.') + '<input id="mc-reg" maxlength="14" autocomplete="off" autocapitalize="characters" value="' + esc(f.reg || '') + '"></label>' + send('plate', 'SAVE<small>SIMPAN</small>');
    var r = m.rule || { ivm: '', ivmo: '', every: 2, unit: /^(lori|pacuan)$/.test(m.kind) ? 'km' : 'jam', minor: [], major: [] };
    return head(T('Peraturan servis · ', 'Service rule · ') + m.reg, T('Mana dahulu: meter atau bulan', 'Whichever comes first: meter or months')) + '<div class="sv-two"><label class="sv-f">' + T('Setiap berapa ', 'Every how many ') + unit(r.unit) + '<input id="mc-ivm" inputmode="numeric" value="' + esc(f.ivm != null ? f.ivm : r.ivm) + '"></label><label class="sv-f">' + T('Atau setiap berapa bulan', 'Or every how many months') + '<input id="mc-ivmo" inputmode="numeric" value="' + esc(f.ivmo != null ? f.ivmo : r.ivmo) + '"></label></div>' +
      '<label class="sv-f">' + T('Servis besar setiap berapa servis (2 = selang satu)', 'A major service every how many services (2 = every other one)') + '<input id="mc-every" inputmode="numeric" value="' + esc(f.every != null ? f.every : r.every) + '"></label><label class="sv-f">' + T('Bahan servis kecil, satu sebaris', 'Materials, minor service, one a line') + '<textarea id="mc-minor" rows="5">' + esc(f.minor != null ? f.minor : r.minor.join('\n')) + '</textarea></label><label class="sv-f">' + T('Bahan servis besar, satu sebaris', 'Materials, major service, one a line') + '<textarea id="mc-major" rows="7">' + esc(f.major != null ? f.major : r.major.join('\n')) + '</textarea></label>' + send('rule', 'SAVE<small>SIMPAN</small>');
  }
  function draw() {
    if (!el) return; var h;
    if (!data) h = head(T('Jentera', 'Machines'), T('perlu isyarat', 'needs signal')) + (failed ? '<p class="msg">' + esc(errText(failed)) + '</p><button type="button" class="btn btn-main" data-retry="1">TRY AGAIN<small>Cuba lagi</small></button>' : '<p class="hint">' + T('Memuat dari pejabat…', 'Loading from the office…') + '</p>');
    else if (view === 'list') h = listHtml(); else if (view === 'log') h = logHtml(); else if (view === 'one' && one(cur)) h = oneHtml(one(cur)); else if (view === 'one') { view = 'list'; h = listHtml(); } else h = formHtml();
    el.innerHTML = '<div class="sv mc">' + h + '</div>'; wire();
  }
  function keep() { [['reg', 'reg'], ['model', 'model'], ['meter', 'meter'], ['d1', 'd1'], ['d2', 'd2'], ['note', 'note'], ['ivm', 'ivm'], ['ivmo', 'ivmo'], ['every', 'every'], ['minor', 'minor'], ['major', 'major']].forEach(function (x) { var e = el.querySelector('#mc-' + x[0]); if (e) f[x[1]] = e.value; }); }
  function err(e) { var x = el.querySelector('#mc-err'); if (x) x.textContent = errText(e); }
  function go(v, g) { view = v; if (g !== undefined) cur = g; f = {}; toast = ''; draw(); window.scrollTo(0, 0); }
  async function act(b, action, x, msg, after) {
    if (busy) return; busy = true; b.disabled = true;
    var j = await call(action, x); busy = false;
    if (!j.ok) { b.disabled = false; return err(j.error); }
    failed = ''; view = after || 'list'; f = {}; toast = msg; draw(); window.scrollTo(0, 0);
  }
  function wire() {
    el.querySelector('#mc-back').onclick = function () { if (!data || view === 'list') { location.hash = ''; return; } go(view === 'one' || view === 'new' || view === 'log' ? 'list' : 'one'); };
    el.querySelectorAll('details.mc-est').forEach(function (d) { d.ontoggle = function () { f.open = f.open || {}; f.open[d.dataset.e] = d.open; }; });
    el.oninput = function () { var e = el.querySelector('#mc-err'); if (e) e.textContent = ''; };
    el.onclick = function (ev) {
      var b = ev.target.closest('button'); if (!b || b.id === 'mc-back' || !el.contains(b)) return; var g = b.dataset;
      if (g.retry) return load();
      if (g.who) { who = g.who; f = {}; toast = ''; return draw(); }
      if (g.go) return go(g.go, g.go === 'new' ? '' : undefined);
      if (g.m) return go('one', g.m);
      if (g.f) { keep(); f[g.f] = g.v; return draw(); }
      if (g.temp) { keep(); var n = 1, used = data.machines.map(function (m) { return m.reg; }).concat(data.machines.map(function (m) { return m.was; }), data.asks.map(function (q) { return q.reg; })); while (used.indexOf('BARU-' + ('0' + n).slice(-2)) >= 0) n++; f.reg = 'BARU-' + ('0' + n).slice(-2); return draw(); }
      if (g.ok) return act(b, 'machAnswer', { ref: g.ok, ok: true }, T('✓ Diluluskan. Liew, pengurus dan penjaga nampak perubahan ini.', '✓ Approved. Liew, the manager and the keeper see the change.'));
      if (g.no) { f.no = g.no; return draw(); }
      if (g.nox) { f.no = ''; return draw(); }
      if (g.no2) return act(b, 'machAnswer', { ref: g.no2, ok: false, note: el.querySelector('#mc-no').value }, T('Ditolak. Senarai tidak berubah.', 'Refused. The list is unchanged.'));
      if (!g.send) return;
      keep(); var sent = T('✓ Dihantar kepada Pemilik. Senarai belum berubah.', '✓ Sent to the Owner. The list has not changed yet.'), m = cur && one(cur);
      if (g.send === 'new') {
        var r = clean(f.reg), mt = String(f.meter || '').replace(/[^\d]/g, '');
        if (!/^[A-Z0-9-]{3,14}$/.test(r)) return err('bad_reg');
        if (data.machines.some(function (x) { return x.reg === r || x.was === r; })) return err('dup_reg');
        if (!f.kind) return err('bad_kind'); if (!f.to) return err('bad_estates'); if (!f.co) return err('bad_co'); if (!mt) return err('bad_meter');
        return act(b, 'machAsk', { change: 'new', reg: r, kind: f.kind, model: f.model || '', to: f.to, co: f.co, meter: Number(mt) }, sent);
      }
      if (g.send === 'move') {
        if (!f.kd) return err('bad_move'); if (!f.to) return err('bad_estates'); if (!f.d1) return err('bad_date'); if (f.kd === 'B' && (!f.d2 || f.d2 < f.d1)) return err('bad_until');
        return act(b, 'machAsk', { change: f.kd, reg: m.reg, to: f.to, d1: f.d1, d2: f.kd === 'B' ? f.d2 : '', note: f.note || '' }, sent);
      }
      if (g.send === 'back') return f.d1 ? act(b, 'machAsk', { change: 'R', reg: m.reg, d1: f.d1, note: f.note || '' }, sent) : err('bad_date');
      if (g.send === 'off') return !f.why ? err('need_reason') : !f.d1 ? err('bad_date') : act(b, 'machAsk', { change: 'off', reg: m.reg, reason: f.why, d1: f.d1, note: f.note || '' }, sent);
      if (g.send === 'plate') { var p = clean(f.reg); return act(b, 'machPlate', { reg: m.reg, plate: p }, m.reg + ' → ' + p + T('. Rekod lama bersambung.', '. The old records are joined.')); }
      if (g.send === 'rule') { var ln = function (v) { return String(v || '').split('\n').map(function (t) { return t.trim(); }).filter(String); }; return act(b, 'machRule', { reg: m.reg, ivm: Number(String(f.ivm).replace(/[^\d]/g, '')), ivmo: Number(f.ivmo), every: Number(f.every), minor: ln(f.minor), major: ln(f.major) }, m.reg + T(' · peraturan servis disimpan', ' · service rule saved')); }
    };
  }
  EA.roomViews.machines = {
    render: function (box, c) {
      var first = el !== box || !ctx || ctx.user.code !== c.user.code || !el.querySelector('.mc');
      if (first) { view = 'list'; cur = ''; f = {}; toast = ''; failed = ''; data = null; }
      el = box; ctx = c;
      if (first) load(); else if (view === 'list') draw();
    }
  };
})();
