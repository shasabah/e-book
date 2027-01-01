// Fleet: Peringkat baik pulih · the stages of a repair, and Liew's own page. Brief_Peringkat_Baik_Pulih v1.0, signed by YC Lee
// 31 Dec 2026 11:21 am ("sign"); practice page "Breakdown stages practice" ("the key is ok", 11:18 am).
// - The estate keys two things only: Rosak (chit pagi, or the vehicle page) and Kerja semula. Liew keys all that is between.
// - One question on a screen, one tap an answer. A wrong tap is taken back with a new record; nothing is deleted.
// - SDK buying and Under repair also ask "Ready when?"; it may be skipped (No date).
// - Behind Ciri baru "Baik pulih" (baiki), and only when the office answers with the steps (a.rp). servis.js draws the pages.
(function () {
  window.EA = window.EA || {};
  function T(a, b) { return EA.t(a, b); }
  function esc(s) { return EA.ui.esc(s); }
  // step: [stage 1-6, Bahasa, English]
  var STEP = { rep: [1, 'Dilaporkan rosak', 'Reported broken'],
    trb: [2, 'Mekanik sendiri periksa', 'Our mechanic checks'], tcn: [2, 'Kontraktor periksa', 'Contractor checks'], tsk: [2, 'SDK periksa', 'SDK checks'],
    fnd: [3, 'Punca dijumpai', 'Problem found'],
    sam: [4, 'Sampel dari estet', 'Sample from the estate'], buy: [4, 'SDK sedang beli', 'SDK is buying'], way: [4, 'Alat dalam perjalanan', 'Part on the way'],
    mec: [5, 'Mekanik sendiri baiki', 'Our mechanic repairs'], con: [5, 'Kontraktor baiki', 'Contractor repairs'], sdk: [5, 'Bengkel SDK baiki', 'SDK workshop repairs'],
    ok: [6, 'Kerja semula', 'Back to work'] };
  var STAGE = ['', ['Dilaporkan rosak', 'Reported broken'], ['Sedang diperiksa', 'Troubleshooting'], ['Punca dijumpai', 'Problem found'], ['Tunggu alat ganti', 'Waiting for parts'], ['Sedang dibaiki', 'Under repair'], ['Kerja semula', 'Back to work']];
  var READY = { buy: 1, mec: 1, con: 1, sdk: 1 };   // these ask "Ready when?"
  var FIX = ['Sudah boleh kerja?', 'Is it working again?', ['Ya', 'Yes', '#done'], ['Tidak, perlu alat lain', 'No, another part is needed', '#part'], ['Tidak, masih rosak', 'No, still broken', 'trb']];
  // what Liew is asked at each step: [Bahasa, English, answers…]; an answer starting with # is one more question, not a record
  var ASK = {
    rep: ['Punca dijumpai?', 'Problem found?', ['Ya', 'Yes', 'fnd'], ['Belum, mekanik sendiri sedang periksa', 'Not yet, our mechanic is checking', 'trb'], ['Tidak, panggil kontraktor periksa', 'No, call a contractor to check', 'tcn'], ['Tidak, hantar ke SDK untuk diperiksa', 'No, send to SDK to check', 'tsk']],
    trb: ['Punca dijumpai?', 'Problem found?', ['Ya', 'Yes', 'fnd'], ['Tidak, panggil kontraktor periksa', 'No, call a contractor to check', 'tcn'], ['Tidak, hantar ke SDK untuk diperiksa', 'No, send to SDK to check', 'tsk']],
    tcn: ['Kontraktor jumpa puncanya?', 'Did the contractor find the problem?', ['Ya', 'Yes', 'fnd'], ['Tidak, hantar ke SDK untuk diperiksa', 'No, send to SDK to check', 'tsk']],
    tsk: ['SDK jumpa puncanya?', 'Did SDK find the problem?', ['Ya', 'Yes', 'fnd'], ['Tidak, panggil kontraktor periksa', 'No, call a contractor to check', 'tcn']],
    fnd: ['Perlu alat ganti?', 'Is a part needed?', ['Tidak', 'No', '#who'], ['Ya, SDK boleh beli terus', 'Yes, SDK can buy now', 'buy'], ['Ya, SDK perlu sampel dahulu', 'Yes, SDK needs a sample first', 'sam']],
    '#part': ['Macam mana SDK beli?', 'How does SDK buy it?', ['SDK boleh beli terus', 'SDK can buy now', 'buy'], ['SDK perlu sampel dahulu', 'SDK needs a sample first', 'sam']],
    sam: ['SDK sudah terima sampel?', 'Has SDK received the sample?', ['Ya, SDK sedang beli', 'Yes, SDK is buying', 'buy']],
    buy: ['SDK sudah dapat alat ganti?', 'Has SDK got the part?', ['Ya, sudah hantar ke estet', 'Yes, sent to the estate', 'way'], ['Ya, dan jentera ada di SDK', 'Yes, and the machine is at SDK', 'sdk']],
    way: ['Alat sudah sampai di estet. Siapa baiki?', 'The part has reached the estate. Who repairs?', ['Mekanik sendiri', 'Our mechanic', 'mec'], ['Kontraktor', 'Contractor', 'con']],
    '#who': ['Siapa baiki?', 'Who repairs it?', ['Mekanik sendiri', 'Our mechanic', 'mec'], ['Kontraktor', 'Contractor', 'con'], ['Bengkel SDK', 'SDK workshop', 'sdk']],
    mec: FIX, con: FIX, sdk: FIX };
  function dDiff(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }
  function dAdd(s, n) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dmy(s) { return s ? Number(s.slice(8, 10)) + '/' + Number(s.slice(5, 7)) + '/' + s.slice(2, 4) : ''; }
  function days(n) { return n < 1 ? T('kurang sehari', 'under a day') : n + T(' hari', n === 1 ? ' day' : ' days'); }
  function full(k) { var s = STEP[k] || [0, k, k], g = STAGE[s[0]]; return s[0] === 2 || s[0] === 4 || s[0] === 5 ? T(g[0], g[1]) + ' · ' + T(s[1], s[2]) : T(s[1], s[2]); }

  function bd(u) { return u.st && u.st.st === 'B' && u.bd[0] && !u.bd[0].to && u.bd[0].rp ? u.bd[0] : null; }
  // The run of one breakdown: Rosak first, a step keyed twice in a row (a new promised date) told once.
  function run(b) {
    var o = [{ k: 'rep', d: b.from, n: b.why || '', r: '' }];
    b.rp.forEach(function (x) { var l = o[o.length - 1]; if (l.k === x.k) { l.r = x.r; l.id = x.id; } else o.push({ k: x.k, d: x.d, n: x.n, r: x.r, by: x.by, id: x.id }); });
    if (b.to) o.push({ k: 'ok', d: b.to, n: '', r: '' });
    return o;
  }
  // Where a broken machine stands now. null: not broken, or the office does not send steps yet.
  function now(u, t) {
    var b = bd(u); if (!b) return null;
    var R = run(b), c = R[R.length - 1], f = R.filter(function (x) { return x.k === 'fnd'; }).pop(), r = c.r;
    if (c.k === 'way') R.forEach(function (x) { if (x.k === 'buy') r = x.r; });   // the part is on the way: its promised day still stands
    return { b: b, k: c.k, stage: STEP[c.k] ? STEP[c.k][0] : 1, d: Math.max(0, dDiff(c.d, t)), all: Math.max(1, dDiff(b.from, t) + 1), ready: r || '', late: r && r < t ? dDiff(r, t) : 0, fault: f ? f.n : '', asks: !!READY[c.k] };
  }
  function box(u, t) { var n = now(u, t); return !n ? '' : n.stage === 4 ? 'part' : 'veh'; }

  // The history of one breakdown: each step, its days, the longest one marked (YC Lee looks at this).
  function log(b, t) {
    var R = run(b), n = R.map(function (x, i) { return Math.max(0, dDiff(x.d, i + 1 < R.length ? R[i + 1].d : t)); }), mx = Math.max.apply(null, n);
    return '<div class="sv-log">' + R.map(function (x, i) {
      var last = i === R.length - 1 && x.k !== 'ok', lt = last && x.r && x.r < t;
      return '<div class="sv-row"><i class="sv-sn' + (last ? '' : ' d') + '">' + (STEP[x.k] ? STEP[x.k][0] : '?') + '</i><span><b>' + esc(full(x.k)) + '</b><small>' + dmy(x.d) + (x.k === 'ok' ? '' : ' · ' + (last ? T('sekarang, ', 'now, ') : '') + days(n[i])) + (x.by ? ' · ' + esc(x.by) : '') + '</small>' +
        (x.n ? '<small>' + esc(x.n) + '</small>' : '') + (x.r ? '<small' + (lt ? ' class="sv-x"' : '') + '>' + T('Dijangka siap ', 'Ready by ') + dmy(x.r) + (lt ? T(' · lewat', ' · late') : '') + '</small>' : '') + '</span>' +
        (n[i] === mx && mx > 1 && x.k !== 'ok' ? '<span class="sv-p bad">' + T('Paling lama', 'Longest') + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function big(attr, val, txt, sub) { return '<button type="button" class="sv-ans" ' + attr + '="' + esc(val) + '"><span>' + esc(txt) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>'; }
  // Liew's one question. f (the page's form): q = a second question open, k = the answer that waits for its words or its date.
  function ask(u, f, t, may) {
    var n = now(u, t); if (!n) return '';
    var h = '<p class="sv-nowp">' + T('Sekarang', 'Now') + ': <b>' + n.stage + '. ' + esc(full(n.k)) + '</b> · ' + days(n.d) + (n.fault && n.k !== 'fnd' ? '<small>' + esc(n.fault) + '</small>' : '') +
      (n.asks ? '<small class="' + (n.late ? 'sv-x' : '') + '" id="rp-ready">' + (n.ready ? T('Dijangka siap ', 'Ready by ') + dmy(n.ready) + (n.late ? ' · ' + n.late + T(' hari lewat', n.late === 1 ? ' day late' : ' days late') : '') : T('Tiada tarikh siap', 'No ready date')) + '</small>' : '') + '</p>';
    if (!may) return h;
    var back = '<button type="button" class="btn btn-ghost" data-rb="1">BACK TO THE LAST QUESTION<small>Balik ke soalan tadi</small></button>';
    if (f.k === 'fnd') return h + '<label class="sv-f sv-q1">' + T('Apa yang rosak?', 'What is wrong?') + '<input id="rp-n" maxlength="120" autocomplete="off" placeholder="' + T('cth. pam hidraulik bocor', 'e.g. hydraulic pump leaking') + '" value="' + esc(f.n || '') + '"></label><p id="sv-err" class="sv-err" role="alert"></p><button type="button" class="btn btn-main" data-rn="1">SAVE<small>SIMPAN</small></button>' + back;
    if (f.k) return h + '<h2 class="sv-q1">' + T('Bila siap?', 'Ready when?') + '<small>' + esc(full(f.k)) + '</small></h2>' +
      (f.od ? '<label class="sv-f">' + T('Pilih tarikh', 'Pick the date') + '<input type="date" id="rp-d" min="' + t + '" value="' + esc(f.d || '') + '"></label><p id="sv-err" class="sv-err" role="alert"></p><button type="button" class="btn btn-main" data-rdate="1">SAVE<small>SIMPAN</small></button>' :
        [[1, 'Esok', 'Tomorrow'], [3, '3 hari lagi', 'In 3 days'], [7, 'Seminggu lagi', 'In a week'], [14, '2 minggu lagi', 'In 2 weeks']].map(function (x) { return big('data-rd', dAdd(t, x[0]), T(x[1], x[2]), dmy(dAdd(t, x[0]))); }).join('') +
        big('data-rod', '1', T('Tarikh lain', 'Another date')) + big('data-rd', '', T('Belum tahu', 'Not known yet'), T('Tiada tarikh', 'No date'))) + back;
    if (f.q === '#done') return h + '<div class="sv-toast"><b>' + T('Beritahu estet sekarang.', 'Tell the estate now.') + '</b><small>' + (u.src === 'chit' ? T('Estet kunci BEKERJA dalam chit pagi. Selagi belum, jentera ini kekal di sini.', 'The estate keys WORKING in the morning chit. Until then this machine stays here.') : T('Penjaga kenderaan kunci KERJA SEMULA. Selagi belum, jentera ini kekal di sini.', 'The vehicle keeper keys BACK TO WORK. Until then this machine stays here.')) + '</small></div>' + back;
    var q = ASK[f.q || n.k] || ASK.rep;
    h += '<h2 class="sv-q1">' + T(q[0], q[1]) + '</h2>' + q.slice(2).map(function (a) { return big('data-rk', a[2], T(a[0], a[1])); }).join('') + '<p id="sv-err" class="sv-err" role="alert"></p>';
    if (f.q) return h + back;
    return h + (n.asks ? '<button type="button" class="btn btn-ghost" data-rk="' + n.k + '">CHANGE THE READY DATE<small>Tukar tarikh siap</small></button>' : '') +
      (n.b.rp.length ? '<button type="button" class="btn btn-ghost" data-ru="1">WRONG TAP? TAKE BACK THE LAST STEP<small>Salah tekan? Buang langkah akhir</small></button>' : '');
  }
  EA.baiki = { STEP: STEP, ASK: ASK, READY: READY, full: full, now: now, box: box, log: log, ask: ask, days: days, dmy: dmy,
    // Liew looks after every estate he sees: his page is on once one of them is (always in Latihan and for the Owner)
    on: function (u, est) { u = u || EA.currentUser(); return !!(u && EA.baru && ([est].concat(u.estates || [])).some(function (e) { return e && EA.baru('baiki', e); })); },
    // his own Hari ini: only a login named Pengesah servis, never the Owner
    home: function (u, est) { u = u || EA.currentUser(); return !!(u && u.role !== 'Owner' && EA.svcLiew && EA.svcLiew(u) && EA.svcSees(u, est) && EA.baiki.on(u, est)); } };
})();
