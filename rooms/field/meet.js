// Field & Harvest: Laporan › Mingguan › Mesyuarat · the weekly meeting, Part A (1.152).
// Brief_Mesyuarat_Mingguan v1.0, signed by YC Lee 25 Dec 2026 12:16 pm ("Sign 3"); Brief_Mesyuarat_Mingguan_Tambahan_Prestasi
// v1.0, signed 28 Dec 2026 9:20 pm ("Sign"); sample "E-Book weekly meeting".
// - The clerk launches and writes (a staff in charge may stand in). Four steps: last week's promises, this week's results,
//   issues and own agenda, next week. The agenda lines are built by the office from what is already keyed; nobody types them.
// - The most serious lines each need an action (a solution, a name, a date) or "tiada tindakan" with a reason.
// - Anyone with a login adds his own agenda item on any day. The Owner's direction is a red line the meeting must answer.
// - TAMAT DAN SIMPAN MINIT sends the minutes to the manager: DISAHKAN, or PULANGKAN with a note.
// - After DISAHKAN each action shows under "Tindakan saya" of the named person. It closes only with its proof:
//   a photo, an E-Book record, or the manager's "saya sudah lihat" (meetErr_ in server/core.gs decides).
// - Every tap is its own row in FH_MEET; the newest stands; nothing is deleted. Behind Ciri baru "Mesyuarat mingguan".
// - Late promises climb; TUNDA MESYUARAT; the Friday and holiday rule; Sugut's 2-week in-person mark; "Semua estet" for the
//   Owner and HQ; CETAK MINIT; made-up lines in Latihan.
// Not here (next parts): the Prestasi minggu page (B), lorry by driver and named lines (C), Kawananan (D).
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var TAB = 'FH_MEET', el, ctx, week = '', tab = 'm', step = 0, edit = '', F = {}, more = false, err = '', busyKey = '', askedAt = {}, bad = {};
  var tundaWhy = '';
  var pre = { mode: 'tempat', att: {}, foto: null }, proofOf = '', PF = {}, backNote = false, tundaOn = false, tundaTo = '', ALL = null, allAt = 0, allBad = '';
  var MODE = { tempat: ['Di tempat', 'In person'], panggilan: ['Melalui panggilan', 'By call'], pengganti: ['Pengganti (staf tulis)', 'Stand-in (staff writes)'] };
  var STEPS = [['Janji minggu lepas', 'Last week\'s promises', 'Janji'], ['Keputusan minggu ini', 'This week\'s results', 'Minggu ini'], ['Isu dan agenda', 'Issues and own agenda', 'Isu'], ['Minggu depan', 'Next week', 'Depan']];
  var SRC = { left: ['Buah tertinggal', 'Fruit left'], mach: ['Jentera', 'Machines'], svc: ['Servis', 'Service'], upkeep: ['Rawatan', 'Upkeep'], need: ['Tenaga kerja', 'Labour'], crop: ['Hasil', 'Crop'], round: ['Pusingan', 'Round'], quality: ['Kualiti buah', 'Fruit quality'], close: ['Tutup hari', 'Day close'], attend: ['Hadir', 'Attendance'], rain: ['Hujan', 'Rain'] };
  var QP = { left: ['Lori datang sebelum 3 petang', 'Minta trip tambahan'], mach: ['Liew hantar alat ganti', 'Panggil bengkel luar'], svc: ['Servis minggu ini'], upkeep: ['Tambah orang minggu depan', 'Sambung ke bulan depan'], need: ['Minta HQ tambah penuai', 'Pindah orang dari rawatan'], crop: ['Tambah penuai minggu depan', 'Tuai hari Ahad, minta lulus', 'Dahulukan blok hasil tinggi'], round: ['Masuk blok ini dahulu Isnin', 'Pinjam penuai dari estet lain'],
    quality: ['Mandor semak buah di ramp setiap hari', 'Taklimat penuai tentang buah masak'], close: ['Tutup hari-hari ini hari ini'] };
  var NR = ['Hujan lebat', 'Cuti umum', 'Sudah selesai sebelum mesyuarat'], OUT = ['Dibincang sahaja', 'Tangguh ke minggu depan'];
  var ROLE3 = [['s', 'Staf bertugas', 'Staff in charge'], ['k', 'Kerani', 'Clerk'], ['m', 'Pengurus', 'Manager']];
  function esc(s) { return EA.ui.esc(s); }
  function T(a, b) { return EA.t(a, b); }
  function p2(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function dAdd(s, n) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return iso(d); }
  function monday(s) { var d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); }
  function dm(s) { s = String(s || ''); return s ? Number(s.slice(8, 10)) + '/' + Number(s.slice(5, 7)) : ''; }
  function dayN(s) { var i = new Date(s + 'T00:00:00').getDay(); return T('Ahad Isnin Selasa Rabu Khamis Jumaat Sabtu'.split(' ')[i], 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ')[i]); }
  function hm(at) { return String(at || '').slice(11, 16); }
  function key(e, w) { return 'fh.meet.' + e + '.' + w; }
  function practice() { return !!(EA.practice && EA.practice()); }
  function canWrite(u) { return u.role === 'Clerk' || u.role === 'Staff' || u.role === 'Owner' || practice(); }
  function canConf(u) { return u.role === 'Manager' || u.role === 'Owner' || practice(); }
  function seeAll(u) { return u.role === 'Owner' || u.role === 'HQ' || practice(); }
  function open(a) { return a.status === 'started' || a.status === 'back'; }
  function nameOf(a, c) { var x = (a.names || []).find(function (n) { return n.code === c; }); return x ? x.name : c; }

  // The office's answer, with this phone's own rows that still wait to be sent laid on top.
  function data() {
    var a = EA.local.get(key(ctx.estate, week), null); if (!a || !a.lines) return null;
    a = JSON.parse(JSON.stringify(a));
    (EA.local.get('ea.queue', []) || []).forEach(function (it) {
      var r = it && it.row; if (!r || !!it.pr !== practice() || it.tab !== TAB || r.estate !== ctx.estate) return;
      lay(a, r, (EA.currentUser() || {}).name);
    });
    return a;
  }
  function lay(a, r, name) {
    var k = r.kind, at = r.keyed_at, same = r.week === a.week;
    function has(list) { return (list || []).some(function (x) { return x.id === r.id; }); }
    if (k === 'agenda' || k === 'arahan') { if (r.week <= a.week && !has(a[k])) a[k].push({ id: r.id, text: r.text, by: name, code: r.keyed_by, at: at, held: 0 }); return; }
    if (k === 'done') { [a.mine, a.team, a.promises].forEach(function (l) { (l || []).forEach(function (x) { if (x.id === r.ref) { x.done = { kind: r.result, note: r.note, at: at, by: name }; x.closed = 1; } }); }); return; }
    if (!same) return;
    if (k === 'tunda') { if (!a.start) { a.status = 'postponed'; a.tunda = { reason: r.note, date: r.due, by: name }; } }
    else if (k === 'start') { a.status = 'started'; a.start = { at: at, by: name, mode: r.result, attend: r.text, photo: r.note }; a.end = null; a.confirm = null; }
    else if (k === 'promise') a.promises.forEach(function (p) { if (p.id === r.ref) p.ans = r.result; });
    else if (k === 'act') {
      a.acts = a.acts.filter(function (x) { return x.ref !== r.ref; });
      var o = { id: r.id, ref: r.ref, week: r.week, text: r.text, who: r.who, whoName: nameOf(a, r.who), due: r.due, by: name };
      if (r.result === 'none') { o.none = 1; o.reason = r.note; } else if (r.note) o.issue = r.note;
      a.acts.push(o);
    }
    else if (k === 'none') a.none[r.ref] = r.result === 'yes';
    else if (k === 'safe') a.safe = String(r.result);
    else if (k === 'stock') a.stock = r.text;
    else if (k === 'target') a.target = Number(r.result) || 0;
    else if (k === 'end') { a.status = 'sent'; a.end = { at: at, by: name }; a.back = null; }
    else if (k === 'confirm') { a.status = 'confirmed'; a.confirm = { at: at, by: name }; }
    else if (k === 'back') { a.status = 'back'; a.back = { at: at, by: name, note: r.note }; }
    else if (k === 'komen' && !a.komen.some(function (x) { return x.at === at && x.text === r.text; })) a.komen.push({ text: r.text, by: name, at: at });
  }
  function save(fields) {
    var row = EA.save(TAB, 'FH', ctx.estate, Object.assign({ week: week, date: EA.today(), ref: '', text: '', who: '', due: '', result: '', note: '' }, fields));
    var k = key(ctx.estate, week), a = EA.local.get(k, null);
    if (a && a.lines) { lay(a, row, (EA.currentUser() || {}).name); EA.local.set(k, a); }
    askedAt[k] = Date.now();
    setTimeout(async function () { try { if (EA.send) await EA.send(); } catch (e) {} if (EA.foto) EA.foto.sendAll().catch(function () {}); }, 50);
    return row;
  }
  async function ask() {
    var k = key(ctx.estate, week); if (busyKey === k) return; busyKey = k; askedAt[k] = Date.now();
    var j = null; try { j = EA.askFull ? await EA.askFull('meet', { estate: ctx.estate, week: week }) : await EA.ask('meet', { estate: ctx.estate, week: week }); } catch (e) {}
    busyKey = '';
    if (j && j.ok && j.lines) { bad[k] = ''; EA.local.set(k, j); }
    else bad[k] = j && /unknown_action|bad_action/.test(String(j.error)) ? 'old' : 'no';
    if (el && document.body.contains(el) && !el.hidden && !el.querySelector('#mt-txt, #mt-iss, #mt-ag, #mt-own, #mt-kom, #mt-pn, #mt-bn, #mt-tn')) draw();
  }

  // ---- what each agenda line says ----
  function lineText(l) {
    if (l.k === 'crop') return l.bud ? T('Tuai ' + l.v + ' MT, bajet ' + l.bud + ' MT', 'Harvested ' + l.v + ' MT, budget ' + l.bud + ' MT') : T('Tuai ' + l.v + ' MT · tiada bajet minggu', 'Harvested ' + l.v + ' MT · no budget for the week');
    if (l.k === 'round') return l.nodata ? T('Pusingan belum dapat dikira', 'The round cannot be counted yet') : T('Blok ' + l.block + ' · ' + l.v + ' hari sejak tuai', 'Block ' + l.block + ' · ' + l.v + ' days since harvest');
    if (l.k === 'quality') return l.nodata ? T('Tiada data gred dari kilang', 'No grading data from the mill') : T(l.v + ' daripada ' + l.of + ' tiket gred lemah', l.v + ' of ' + l.of + ' tickets graded poorly');
    if (l.k === 'close') return l.v ? T(l.v + ' hari belum ditutup: ', l.v + ' days not closed: ') + l.days.map(dm).join(', ') : T('Semua hari ditutup', 'Every day is closed');
    if (l.k === 'attend') return l.nodata ? T('Tiada chit minggu ini', 'No chit this week') : T('Hadir ' + l.v + '%', 'Attendance ' + l.v + '%');
    if (l.k === 'rain') return T('Hujan ' + l.days + ' hari, ' + l.v + ' mm', 'Rain on ' + l.days + ' days, ' + l.v + ' mm');
    if (l.k === 'left') return l.v ? T(l.v + ' hari buah bermalam di ladang atau ramp', 'Fruit left overnight in the field or on the ramp on ' + l.v + ' days') : T('Tiada buah bermalam', 'No fruit left overnight');
    if (l.k === 'mach') return (l.down || []).map(function (m) { return m.reg + T(' rosak ' + m.days + ' hari', ' down ' + m.days + ' days') + (m.why ? ' · ' + m.why : ''); }).concat((l.dead || []).map(function (m) { return m.reg + T(' meter rosak ' + m.days + ' hari', ' meter broken ' + m.days + ' days'); })).join('; ');
    if (l.k === 'svc') return T(l.v + ' kenderaan lewat servis: ', l.v + ' vehicles past their service: ') + (l.regs || []).join(', ');
    if (l.k === 'upkeep') { var tk = EA.lists.task && EA.lists.task(l.task), tn = tk ? T(tk.bm, tk.en) : l.task; return tn + ' ' + l.v + T('% daripada program bulan (sepatutnya kira-kira ' + l.exp + '%)', '% of the month\'s programme (should be about ' + l.exp + '%)'); }
    if (l.k === 'need') return T(l.v + ' penuai sehari, perlu ' + l.need, l.v + ' harvesters a day, need ' + l.need);
    return l.k;
  }
  // The meeting day: Friday; a public holiday moves it to Thursday, then Wednesday (15 Nov). Minutes by 11:00 am the next day.
  function mday(w) { var h = (EA.lists && EA.lists.holidays) || [], d = dAdd(w, 4); while (h.indexOf(d) >= 0 && d > dAdd(w, 2)) d = dAdd(d, -1); return d; }
  function spark(l) { if (!l.tr) return ''; var m = Math.max.apply(null, l.tr) || 1; return '<span class="mt-tr" aria-hidden="true">' + l.tr.map(function (v) { return '<i style="height:' + Math.max(3, Math.round(v / m * 20)) + 'px"></i>'; }).join('') + '</span>'; }
  function actOf(a, ref) { return a.acts.find(function (x) { return x.ref === ref; }); }
  function shown(x) {
    if (!x) return '';
    if (x.none) return '<div class="mt-done"><b>' + (/^(Dibincang|Tangguh)/.test(x.reason) ? esc(x.reason) : T('Tiada tindakan', 'No action')) + '</b>' + (/^(Dibincang|Tangguh)/.test(x.reason) ? '' : '<small>' + T('Sebab: ', 'Reason: ') + esc(x.reason) + '</small>') + '</div>';
    return '<div class="mt-done">' + (x.issue ? '<small>' + esc(x.issue) + '</small>' : '') + '<b>' + esc(x.text) + '</b><small>' + esc(x.whoName || x.who) + ' · ' + T('sebelum ', 'by ') + dm(x.due) + '</small></div>';
  }
  function top5(a) { return a.lines.filter(function (l) { return l.lv === 'r'; }).slice(0, 5); }
  function stepOk(a, i) {
    if (i === 0) return a.promises.every(function (p) { return p.ans || p.closed; });
    if (i === 1) return top5(a).every(function (l) { return actOf(a, 'L:' + l.k); }) && a.safe !== '';
    if (i === 2) return a.agenda.every(function (g) { return actOf(a, 'G:' + g.id); }) && a.arahan.every(function (g) { var x = actOf(a, 'O:' + g.id); return x && !x.none; }) &&
      ROLE3.every(function (r) { return a.none[r[0]] || a.acts.some(function (x) { return x.ref.indexOf('I:' + r[0] + ':') === 0; }); });
    return true;
  }
  function chips(list, attr, on) { return '<div class="mt-chips">' + list.map(function (x) { var v = x.v !== undefined ? x.v : x, t = x.t || x; return '<button type="button" data-' + attr + '="' + esc(v) + '" aria-pressed="' + (on(v) ? 'true' : 'false') + '">' + esc(t) + '</button>'; }).join('') + '</div>'; }
  function form(a, ref, qp, iss, outs) {
    var t = EA.today(), dates = [1, 3, 5, 7].map(function (n) { return dAdd(t, n); });
    return '<div class="mt-form">' + (iss ? '<input class="mt-in" id="mt-iss" maxlength="200" placeholder="' + T('Isu', 'The issue') + '" value="' + esc(F.iss || '') + '">' : '') +
      (qp ? '<small>' + T('Pilih, atau taip sendiri', 'Pick one, or type') + '</small>' + chips(qp, 'qp', function (v) { return F.txt === v; }) : '') +
      '<input class="mt-in" id="mt-txt" maxlength="200" placeholder="' + T('Penyelesaian', 'The solution') + '" value="' + esc(F.txt || '') + '">' +
      '<small>' + T('Siapa', 'Who') + '</small>' + chips((a.names || []).map(function (n) { return { v: n.code, t: n.name.split(' ')[0] }; }), 'fw', function (v) { return F.who === v; }) +
      '<input class="mt-in" id="mt-who" maxlength="60" placeholder="' + T('atau nama orang tanpa login', 'or the name of a person with no login') + '" value="' + esc(F.whoTxt || '') + '">' +
      '<small>' + T('Bila', 'By when') + '</small>' + chips(dates.map(function (d) { return { v: d, t: dayN(d).slice(0, 3) + ' ' + dm(d) }; }), 'fb', function (v) { return F.by === v; }) +
      '<button type="button" class="btn btn-main" data-fs="' + esc(ref) + '">SAVE ACTION<small>SIMPAN TINDAKAN</small></button>' +
      (iss || (outs && !outs.length) ? '' : '<small>' + (outs ? T('Atau tiada tindakan', 'Or no action') : T('Atau tiada tindakan, sebab', 'Or no action, because')) + '</small>' + chips(outs || NR, 'nr', function () { return false; })) + '</div>';
  }
  function lineCard(a, l, lock) {
    var ref = 'L:' + l.k, x = actOf(a, ref), s = SRC[l.k] || [l.k, l.k], red = l.lv === 'r';
    return '<div class="card mt-c' + (red && !x ? ' r' : x ? ' d' : '') + '"><span><span class="pill ' + (red ? 'bad' : 'plain') + '">' + T(s[0], s[1]) + '</span>' + spark(l) + '</span><b>' + esc(lineText(l)) + '</b>' +
      (l.tr ? '<small>' + T('4 minggu: ', '4 weeks: ') + l.tr.join(' → ') + '</small>' : '') + shown(x) +
      (lock || !red ? '' : edit === ref ? form(a, ref, QP[l.k]) : '<button type="button" class="btn mt-sec" data-ed="' + ref + '">' + (x ? 'CHANGE<small>TUKAR</small>' : '+ ACTION<small>+ TINDAKAN</small>') + '</button>') + '</div>';
  }
  function itemCard(a, g, pre2, lock, pillTxt, pillCls) {
    var ref = pre2 + g.id, x = actOf(a, ref), own = pre2 === 'O:';
    return '<div class="card mt-c' + (x ? ' d' : ' r') + '"><span class="pill ' + pillCls + '">' + esc(pillTxt) + '</span><b>' + esc(g.text) + '</b>' + (g.held >= 2 ? '<small class="mt-red">' + T('Sudah ditangguh ' + g.held + ' kali', 'Held over ' + g.held + ' times') + '</small>' : '') + shown(x) +
      (lock ? '' : edit === ref ? form(a, ref, null, false, own ? [] : OUT) :
        '<button type="button" class="btn mt-sec" data-ed="' + ref + '">' + (x ? 'CHANGE<small>TUKAR</small>' : own ? '+ ANSWER<small>+ JAWAPAN</small>' : '+ OUTCOME<small>+ KEPUTUSAN</small>') + '</button>') + '</div>';
  }

  // ---- the pages ----
  function head(a) {
    var w = week, cur = monday(EA.today());
    return '<div class="room-top"><button type="button" class="back-btn" id="mt-back">‹ BACK<small>‹ BALIK</small></button><div class="grow"><h1>' + T('Mesyuarat mingguan', 'Weekly meeting') + '</h1><span class="brand-sub">' +
      esc(EA.lists.estateName ? EA.lists.estateName(ctx.estate) : ctx.estate) + '</span></div>' + (practice() ? '<span class="test-badge">LATIHAN</span>' : '') + '</div>' +
      '<div class="mt-wk"><button type="button" id="mt-prev" aria-label="' + T('Minggu lepas', 'Earlier week') + '">‹</button><b>' + T('Minggu ', 'Week ') + dm(w) + '–' + dm(dAdd(w, 6)) + '/' + w.slice(0, 4) + '</b><button type="button" id="mt-next" aria-label="' + T('Minggu depan', 'Later week') + '"' + (w >= cur ? ' disabled' : '') + '>›</button></div>' +
      (a ? '<div class="mt-seg">' + [['m', 'Mesyuarat', 'Meeting'], ['t', 'Tindakan saya', 'My actions'], ['g', 'Agenda saya', 'My agenda']].concat(seeAll(ctx.user) ? [['a', 'Semua estet', 'All estates']] : []).map(function (x) {
        var n = x[0] === 't' ? a.mine.filter(function (m) { return !m.done; }).length : 0;
        return '<button type="button" data-tab="' + x[0] + '" aria-pressed="' + (tab === x[0]) + '">' + T(x[1], x[2]) + (n ? ' · ' + n : '') + '</button>'; }).join('') + '</div>' : '');
  }
  function status(a) {
    var s = a.status, t = s === 'confirmed' ? [T('Disahkan · ', 'Confirmed · ') + a.confirm.by, 'ok'] : s === 'sent' ? [T('Dihantar · tunggu Pengurus', 'Sent · waiting for the manager'), 'wait'] : s === 'back' ? [T('Dipulangkan · ', 'Sent back · ') + a.back.by, 'bad'] :
      s === 'started' ? [T('Sedang berjalan · mula ', 'In progress · started ') + hm(a.start.at), 'wait'] : a.missed ? [T('Mesyuarat tidak diadakan', 'The meeting was not held'), 'bad'] : s === 'postponed' ? [T('Ditunda ke ', 'Postponed to ') + dayN(a.tunda.date) + ' ' + dm(a.tunda.date), 'bad'] : [T('Belum mula', 'Not started'), 'plain'];
    var md = mday(a.week), hol = md !== dAdd(a.week, 4);
    return '<dl class="mt-kv"><dt>' + T('Hari mesyuarat', 'Meeting day') + '</dt><dd>' + dayN(md) + ' ' + dm(md) + (hol ? '<small>' + T('Jumaat cuti umum, jadi dibawa ke hadapan', 'Friday is a public holiday, so it is moved earlier') + '</small>' : '') + '</dd><dt>' + T('Minit sebelum', 'Minutes by') + '</dt><dd>' + dayN(dAdd(md, 1)) + ' ' + dm(dAdd(md, 1)) + ', 11:00 ' + T('pagi', 'am') + '</dd><dt>Status</dt><dd><span class="pill ' + t[1] + '">' + esc(t[0]) + '</span></dd></dl>' +
      (s === 'back' ? '<p class="mt-red">' + T('Nota Pengurus: ', 'The manager\'s note: ') + esc(a.back.note) + '</p>' : '') + (s === 'postponed' ? '<p class="mt-red">' + T('Sebab: ', 'Reason: ') + esc(a.tunda.reason) + '</p>' : '') +
      (a.inPersonLate ? '<p class="mt-red">' + T('Kerani sudah lebih 2 minggu tidak hadir di tempat.', 'The clerk has not joined in person for more than 2 weeks.') + '</p>' : '') + (a.demo ? '<p class="hint">' + T('Latihan · baris agenda ialah angka contoh.', 'Practice · the agenda lines are made-up figures.') + '</p>' : '');
  }
  function minutes(a) {
    var acts = a.acts.filter(function (x) { return !x.none; });
    return '<p class="hint">' + T('Ditulis oleh ', 'Written by ') + esc(a.start.by) + ' · ' + T((MODE[a.start.mode] || MODE.tempat)[0].toLowerCase(), (MODE[a.start.mode] || MODE.tempat)[1].toLowerCase()) + ' · ' + hm(a.start.at) + (a.end ? '–' + hm(a.end.at) : '') +
      (a.start.attend ? ' · ' + T('hadir: ', 'present: ') + esc(a.start.attend) : '') + (a.start.photo ? ' · ' + T('ada gambar', 'with a photo') : '') + '</p>' +
      '<h2 class="mt-h">' + T('Tindakan', 'Actions') + ' · ' + acts.length + '</h2>' + (acts.length ? acts.map(function (x) { return '<div class="card mt-c">' + shown(x) + '</div>'; }).join('') : '<p class="hint">' + T('Tiada tindakan.', 'No actions.') + '</p>') +
      '<h2 class="mt-h">' + T('Sasaran minggu depan', 'Next week\'s target') + '</h2><div class="card mt-c"><b>' + T('Tuai ', 'Harvest ') + (a.target || crop(a).bud || 0) + ' MT</b></div>';
  }
  function crop(a) { return a.lines.find(function (l) { return l.k === 'crop'; }) || {}; }
  function pageMeet(a, u) {
    var h = status(a), w = canWrite(u), s = a.status;
    if (s === 'none' || s === 'postponed') {
      if (!w) return h + '<p class="hint">' + T('Mesyuarat belum dimulakan. Kerani yang mulakan.', 'The meeting has not started. The clerk starts it.') + '</p>';
      return h + '<h2 class="mt-h">' + T('Sebelum mula', 'Before starting') + '</h2><small>' + T('Kerani menyertai', 'How the clerk joins') + '</small>' + chips(Object.keys(MODE).map(function (k) { return { v: k, t: T(MODE[k][0], MODE[k][1]) }; }), 'mode', function (v) { return pre.mode === v; }) +
        '<small>' + (a.lastInPerson ? T('Terakhir di tempat: ', 'Last in person: ') + dm(a.lastInPerson) : T('Belum pernah di tempat dalam E-Book.', 'Not yet in person in E-Book.')) + (pre.mode === 'pengganti' ? ' ' + T('Minit ditanda "ditulis oleh pengganti".', 'The minutes are marked "written by a stand-in".') : '') + '</small>' +
        '<small>' + T('Hadir', 'Who is here') + '</small>' + chips((a.names || []).map(function (n) { return { v: n.code, t: n.name.split(' ')[0] }; }), 'att', function (v) { return !!pre.att[v]; }) +
        '<label class="btn mt-sec" for="mt-foto">' + (pre.foto ? '✓ ' + T('Gambar mesyuarat diambil', 'Meeting photo taken') : T('Gambar mesyuarat', 'Meeting photo')) + '<small>' + T('Satu gambar', 'One photo') + '</small></label><input type="file" id="mt-foto" accept="image/*" capture="environment" hidden>' +
        '<button type="button" class="btn btn-main" id="mt-start">START MEETING<small>MULA MESYUARAT</small></button>' +
        (tundaOn ? '<div class="card mt-c"><b>' + T('Tunda mesyuarat', 'Postpone the meeting') + '</b><input class="mt-in" id="mt-tn" maxlength="200" placeholder="' + T('Sebab', 'The reason') + '"><small>' + T('Tarikh baharu · selewatnya Isnin', 'The new date · Monday at the latest') + '</small>' +
          chips([1, 2, 3].map(function (n) { var d = dAdd(mday(a.week), n); return d <= dAdd(a.week, 7) ? { v: d, t: dayN(d).slice(0, 3) + ' ' + dm(d) } : null; }).filter(Boolean), 'td', function (v) { return tundaTo === v; }) +
          '<button type="button" class="btn mt-sec" id="mt-tok">POSTPONE<small>TUNDA</small></button></div>' : '<button type="button" class="btn mt-sec" id="mt-tunda">POSTPONE MEETING<small>TUNDA MESYUARAT</small></button>');
    }
    if (s === 'sent' || s === 'confirmed') {
      h += minutes(a) + '<button type="button" class="btn mt-sec" id="mt-print">PRINT MINUTES<small>CETAK MINIT</small></button>';
      if (s === 'sent' && canConf(u)) h += (backNote ? '<input class="mt-in" id="mt-bn" maxlength="200" placeholder="' + T('Kenapa dipulangkan', 'Why it is sent back') + '"><button type="button" class="btn mt-sec" id="mt-backok">SEND BACK<small>PULANGKAN</small></button>' :
        '<button type="button" class="btn btn-main" id="mt-conf">CONFIRM<small>DISAHKAN</small></button><button type="button" class="btn mt-sec" id="mt-ret">SEND BACK<small>PULANGKAN</small></button>');
      if (practice()) h += '<div class="card mt-c mt-kom"><b>' + T('Latihan · komen kerani', 'Practice · the clerk\'s comment') + '</b><small>' + T('Apa yang susah, lambat atau tiada? Ia pergi kepada YC Lee sebelum halaman ini Live.', 'What was hard, slow or missing? It goes to YC Lee before this page goes Live.') + '</small>' +
        a.komen.map(function (k) { return '<div class="mt-done">' + esc(k.text) + '<small>' + esc(k.by) + '</small></div>'; }).join('') + '<input class="mt-in" id="mt-kom" maxlength="300" placeholder="' + T('cth. Langkah 2 terlalu panjang', 'e.g. Step 2 is too long') + '"><button type="button" class="btn mt-sec" id="mt-komok">SEND COMMENT<small>HANTAR KOMEN</small></button></div>';
      return h;
    }
    // started, or sent back: the four steps
    if (!w) return h + '<p class="hint">' + T('Kerani sedang menulis minit.', 'The clerk is writing the minutes.') + '</p>' + minutes(a);
    var nav = '<div class="mt-seg mt-steps">' + STEPS.map(function (x, i) { return '<button type="button" data-step="' + i + '" aria-pressed="' + (i === step) + '">' + (stepOk(a, i) ? '✓' : i + 1) + ' ' + esc(x[2]) + '</button>'; }).join('') + '</div>', c = '';
    if (step === 0) c = '<h2 class="mt-h">1 · ' + T(STEPS[0][0], STEPS[0][1]) + '</h2>' + (a.promises.length ? a.promises.map(function (p) {
      return '<div class="card mt-c' + (p.ans === 'done' || p.closed ? ' d' : p.ans === 'late' ? ' r' : '') + '"><b>' + esc(p.text) + '</b><small>' + esc(p.whoName) + ' · ' + T('sepatutnya ', 'due ') + dm(p.due) + (p.late ? ' · ' + T('sudah lewat ' + p.late + ' kali', 'late ' + p.late + ' times already') : '') + '</small>' +
        (p.ans === 'late' ? '<small class="mt-red">' + [T('Masuk agenda minggu depan lagi.', 'It goes onto next week\'s agenda again.'), T('Kali ke-2 lewat: naik ke bawah nama Pengurus.', 'Late a second time: it now sits under the manager\'s name.'), T('Kali ke-3 lewat: naik kepada Pemilik.', 'Late a third time: it goes to the Owner.')][Math.min(3, p.late + 1) - 1] + '</small>' : '') +
        (p.closed ? '<small>✓ ' + T('Ditutup dengan bukti', 'Closed with proof') + '</small>' : '<button type="button" class="btn mt-sec' + (p.ans === 'late' ? ' mt-on' : '') + '" data-pr="' + p.id + '" data-v="late">' + (p.ans === 'late' ? '✓ ' : '') + 'NOT DONE YET<small>' + (p.ans === 'late' ? '✓ ' : '') + 'BELUM SELESAI</small></button>' + (p.ans ? '' : '<small>' + T('Sudah selesai? Orang yang dinamakan tutup dengan bukti di "Tindakan saya".', 'Already done? The named person closes it with proof under "My actions".') + '</small>')) + '</div>'; }).join('') :
      '<p class="hint">' + T('Tiada janji dari minggu lepas.', 'No promises from earlier weeks.') + '</p>');
    if (step === 1) {
      var tp = top5(a), rest = a.lines.filter(function (l) { return tp.indexOf(l) < 0; });
      c = '<h2 class="mt-h">2 · ' + T(STEPS[1][0], STEPS[1][1]) + '</h2><p class="hint">' + T('Dibina oleh E-Book. Setiap baris merah perlu tindakan, atau sebab jika tiada.', 'Built by E-Book. Each red line needs an action, or a reason for none.') + '</p>' + tp.map(function (l) { return lineCard(a, l); }).join('') +
        '<button type="button" class="btn mt-sec" id="mt-more">' + (more ? 'HIDE<small>SEMBUNYI</small>' : 'OTHER LINES (' + rest.length + ')<small>LAIN-LAIN (' + rest.length + ')</small>') + '</button>' + (more ? rest.map(function (l) { return lineCard(a, l); }).join('') : '') +
        '<div class="card mt-c' + (a.safe === '' ? ' r' : ' d') + '"><b>' + T('Keselamatan', 'Safety') + '</b>' + chips([{ v: '0', t: T('Tiada kemalangan', 'No accident') }, { v: '1', t: T('Ada kemalangan', 'An accident') }], 'safe', function (v) { return a.safe === v; }) + '</div>' +
        '<div class="card mt-c"><b>' + T('Stor · hampir habis', 'Store · about to run out') + '</b>' + chips(['Baja', 'Racun', 'Diesel', 'Tiada'], 'stock', function (v) { return (',' + a.stock + ',').indexOf(',' + v + ',') >= 0; }) + '</div>';
    }
    if (step === 2) c = '<h2 class="mt-h">3 · ' + T(STEPS[2][0], STEPS[2][1]) + '</h2>' + a.arahan.map(function (g) { return itemCard(a, g, 'O:', false, T('Arahan Pemilik', 'The Owner\'s direction'), 'bad'); }).join('') +
      a.agenda.map(function (g) { return itemCard(a, g, 'G:', false, T('Dibawa oleh ', 'Brought by ') + g.by, 'wait'); }).join('') +
      '<input class="mt-in" id="mt-ag" maxlength="200" placeholder="' + T('Agenda baharu di mesyuarat', 'A new item raised now') + '"><button type="button" class="btn mt-sec" id="mt-agok">+ AGENDA<small>+ AGENDA</small></button>' +
      '<p class="hint">' + T('Staf, kerani dan pengurus: setiap seorang bawa isu, atau "Tiada isu".', 'Staff, clerk and manager: each brings an issue, or "No issue".') + '</p>' + ROLE3.map(function (r) {
        var mine = a.acts.filter(function (x) { return x.ref.indexOf('I:' + r[0] + ':') === 0; }), ref = 'I:' + r[0] + ':new';
        return '<div class="card mt-c"><b>' + T(r[1], r[2]) + '</b>' + mine.map(shown).join('') + (edit === ref ? form(a, ref, null, true) : '<div class="mt-two"><button type="button" class="btn mt-sec" data-ed="' + ref + '">+ ISSUE<small>+ ISU</small></button><button type="button" class="btn mt-sec' + (a.none[r[0]] ? ' mt-yes' : '') + '" data-none="' + r[0] + '">' + (a.none[r[0]] ? '✓ ' : '') + 'NO ISSUE<small>' + (a.none[r[0]] ? '✓ ' : '') + 'TIADA ISU</small></button></div>') + '</div>'; }).join('');
    if (step === 3) { var bud = crop(a).bud || 0, tg = a.target || bud;
      c = '<h2 class="mt-h">4 · ' + T(STEPS[3][0], STEPS[3][1]) + '</h2><div class="card mt-c"><b>' + T('Sasaran tuai · ', 'Harvest target · ') + tg + ' MT</b><small>' + (bud ? T('Bajet minggu ' + bud + ' MT', 'The week\'s budget is ' + bud + ' MT') : T('Tiada bajet minggu', 'No budget for the week')) + '</small><div class="mt-two"><button type="button" class="btn mt-sec" data-tg="-2">− 2 MT</button><button type="button" class="btn mt-sec" data-tg="2">+ 2 MT</button></div></div>' +
        '<p class="hint">' + T('Baki program bulan ini, dibaca dari rekod, tidak ditaip semula:', 'What is left of this month\'s programme, read from the records, not typed again:') + '</p>' +
        ((a.plan || []).length ? a.plan.map(function (pl) { var tk = EA.lists.task && EA.lists.task(pl.task); return '<div class="card mt-c"><b>' + esc(tk ? T(tk.bm, tk.en) : pl.task) + ' · ' + T('Blok ', 'Block ') + esc(pl.block) + '</b><small>' + pl.ha + ' Ha ' + T('lagi', 'left') + '</small></div>'; }).join('') : '<p class="hint">' + T('Tiada baki program untuk bulan ini.', 'Nothing is left in this month\'s programme.') + '</p>'); }
    var n = [0, 1, 2, 3].filter(function (i) { return stepOk(a, i); }).length;
    return h + nav + c + '<p class="mt-red" role="alert">' + esc(err) + '</p>' + (step < 3 ? '<button type="button" class="btn btn-main" id="mt-nx">NEXT · ' + esc(STEPS[step + 1][1].toUpperCase()) + '<small>SETERUSNYA · ' + esc(STEPS[step + 1][0].toUpperCase()) + '</small></button>' :
      '<p class="hint">' + n + ' / 4 ' + T('langkah siap', 'steps complete') + '</p><button type="button" class="btn btn-main" id="mt-end">END AND SAVE MINUTES<small>TAMAT DAN SIMPAN MINIT</small></button>');
  }
  function actCard(a, x, u, team) {
    var d = x.done, mgrOnly = team && x.who !== a.me;
    var h = '<div class="card mt-c' + (d ? ' d' : x.late ? ' r' : '') + '"><b>' + esc(x.text) + '</b><small>' + (team ? esc(x.whoName) + ' · ' : '') + T('sebelum ', 'by ') + dm(x.due) + (x.late ? ' · ' + T('lewat ' + x.late + ' kali', 'late ' + x.late + ' times') : '') + '</small>';
    if (d) return h + '<div class="mt-done"><b>✓ ' + T('Selesai dengan bukti', 'Closed with proof') + '</b><small>' + (d.kind === 'foto' ? T('Foto', 'Photo') : d.kind === 'rekod' ? T('Rekod E-Book: ', 'E-Book record: ') + esc(d.note) : T('Pengurus sudah lihat: ', 'Seen by the manager: ') + esc(d.note)) + ' · ' + esc(d.by) + ' · ' + dm(d.at) + '</small></div></div>';
    if (proofOf !== x.id) return h + '<button type="button" class="btn btn-main" data-pf="' + x.id + '">' + (mgrOnly ? 'I HAVE SEEN IT<small>SAYA SUDAH LIHAT</small>' : 'DONE<small>SELESAI</small>') + '</button><small>' + (mgrOnly ? T('Untuk tindakan tanpa foto atau rekod', 'For an action with no photo or record') : T('Perlu bukti', 'Needs its proof')) + '</small></div>';
    var opt = function (k, bm, en, sb, se) { return '<button type="button" class="mt-opt" data-pk="' + k + '" aria-pressed="' + (PF.kind === k) + '"><b>' + T(bm, en) + '</b><span class="mt-sub">' + T(sb, se) + '</span></button>'; };
    return h + '<small><b>' + T('Bukti', 'Proof') + '</b> · ' + T('Tindakan ditutup hanya dengan bukti', 'An action closes only on its proof') + '</small>' +
      (mgrOnly ? '' : opt('foto', 'Foto', 'Photo', PF.data ? '✓ Foto diambil' : 'Ambil satu foto', PF.data ? '✓ Photo taken' : 'Take one photo') + '<input type="file" id="mt-pfoto" accept="image/*" capture="environment" hidden>' +
        opt('rekod', 'Rekod E-Book', 'An E-Book record', 'Tulis rekod yang menunjukkannya', 'Write which record shows it')) +
      (canConf(u) && (mgrOnly || u.role !== 'Clerk') && (u.role === 'Manager' || u.role === 'Owner' || practice()) ? opt('lihat', 'Saya sudah lihat', 'I have seen it', 'Pengurus sahaja · satu baris ayat', 'Manager only · one line of words') : '') +
      (PF.kind === 'rekod' || PF.kind === 'lihat' ? '<input class="mt-in" id="mt-pn" maxlength="200" placeholder="' + (PF.kind === 'rekod' ? T('cth. Kerja 12/1 · Tuai Blok 3', 'e.g. Kerja 12/1 · Harvest Block 3') : T('Apa yang anda lihat', 'What you saw')) + '" value="' + esc(PF.note || '') + '">' : '') +
      '<button type="button" class="btn btn-main" data-pd="' + x.id + '"' + (PF.kind && (PF.kind !== 'foto' || PF.data) ? '' : ' disabled') + '>DONE<small>SELESAI</small></button><small>' + (PF.kind ? T('Bukti dilampir', 'Proof attached') : T('Pilih bukti dahulu', 'Choose the proof first')) + '</small></div>';
  }
  function pageActs(a, u) {
    var team = (a.team || []).filter(function (x) { return x.who !== a.me; });
    return '<h2 class="mt-h">' + T('Tindakan saya', 'My actions') + '</h2>' + (a.mine.length ? a.mine.map(function (x) { return actCard(a, x, u, false); }).join('') : '<p class="hint">' + T('Tiada. Tindakan tiba selepas Pengurus sahkan minit.', 'None. Actions arrive after the manager confirms the minutes.') + '</p>') +
      (team.length ? '<h2 class="mt-h">' + T('Tindakan pasukan', 'The team\'s actions') + '</h2>' + team.map(function (x) { return actCard(a, x, u, true); }).join('') : '');
  }
  function pageAgenda(a, u) {
    var mine = a.agenda.filter(function (g) { return g.code === a.me; }), own = u.role === 'Owner';
    return '<h2 class="mt-h">' + T('Agenda saya', 'My own agenda') + '</h2><p class="hint">' + T('Tambah pada bila-bila hari sebelum mesyuarat. Mesyuarat mesti beri keputusan.', 'Add on any day before the meeting. The meeting must give it an outcome.') + '</p>' +
      mine.map(function (g) { return '<div class="card mt-c"><b>' + esc(g.text) + '</b><small>' + T('Menunggu mesyuarat', 'Waiting for the meeting') + '</small></div>'; }).join('') +
      '<input class="mt-in" id="mt-ag" maxlength="200" placeholder="' + T('cth. Minta 20 pasang but getah', 'e.g. Ask for 20 pairs of rubber boots') + '"><button type="button" class="btn btn-main" id="mt-agok">ADD TO AGENDA<small>TAMBAH KE AGENDA</small></button>' +
      (own ? '<h2 class="mt-h">' + T('Arahan Pemilik', 'The Owner\'s direction') + '</h2><p class="hint">' + T('Menjadi baris merah yang mesyuarat mesti jawab.', 'It becomes a red line the meeting must answer.') + '</p>' + a.arahan.map(function (g) { return '<div class="card mt-c r"><b>' + esc(g.text) + '</b><small>' + T('Menunggu jawapan mesyuarat', 'Waiting for the meeting') + '</small></div>'; }).join('') +
        '<input class="mt-in" id="mt-own" maxlength="200" placeholder="' + T('cth. Kenapa Blok 3 lewat 3 minggu?', 'e.g. Why is Block 3 late 3 weeks running?') + '"><button type="button" class="btn btn-main" id="mt-ownok">SEND DIRECTION<small>HANTAR ARAHAN</small></button>' : '');
  }
  function draw() {
    if (!el) return;
    var u = ctx.user, a = data(), k = key(ctx.estate, week), h = head(a);
    if (!a) h += '<p class="hint" id="mt-wait">' + (bad[k] === 'old' ? T('Pejabat belum dikemas kini untuk mesyuarat mingguan.', 'The office is not updated for the weekly meeting yet.') : bad[k] === 'no' ? T('Pejabat tidak menjawab. Cuba lagi bila ada isyarat.', 'The office did not answer. Try again with signal.') : T('Memuat dari pejabat…', 'Loading from the office…')) + '</p>';
    else h += tab === 't' ? pageActs(a, u) : tab === 'g' ? pageAgenda(a, u) : tab === 'a' && seeAll(u) ? pageAll() : pageMeet(a, u);
    el.innerHTML = '<div class="mt">' + h + '</div>';
    wire(a, u);
    if (!askedAt[k] || Date.now() - askedAt[k] > 45000) ask();
  }
  function keep() { var q = function (id) { var x = el.querySelector(id); return x ? x.value : undefined; }; var v;
    if ((v = q('#mt-txt')) !== undefined) F.txt = v; if ((v = q('#mt-iss')) !== undefined) F.iss = v; if ((v = q('#mt-who')) !== undefined) F.whoTxt = v; if ((v = q('#mt-pn')) !== undefined) PF.note = v; }
  function wire(a, u) {
    var $ = function (s) { return el.querySelector(s); }, all = function (s, fn) { el.querySelectorAll(s).forEach(function (b) { b.onclick = function () { err = ''; fn(b); }; }); };
    $('#mt-back').onclick = function () { EA.local.set('ea.pane', 'laporan'); location.hash = ''; };
    $('#mt-prev').onclick = function () { week = dAdd(week, -7); reset(); draw(); };
    $('#mt-next').onclick = function () { if (week < monday(EA.today())) { week = dAdd(week, 7); reset(); draw(); } };
    all('[data-tab]', function (b) { tab = b.dataset.tab; edit = ''; proofOf = ''; PF = {}; draw(); });
    if (!a) return;
    if (tab === 'a') askAll();
    if ($('#mt-print')) $('#mt-print').onclick = function () { print(a); };
    if ($('#mt-tunda')) $('#mt-tunda').onclick = function () { tundaOn = true; draw(); };
    all('[data-td]', function (b) { var x = $('#mt-tn'); tundaWhy = x ? x.value : tundaWhy; tundaTo = b.dataset.td; draw(); var y = $('#mt-tn'); if (y) y.value = tundaWhy; });
    if ($('#mt-tok')) $('#mt-tok').onclick = function () { var v = $('#mt-tn').value.trim(); if (!v || !tundaTo) { EA.ui.toast(T('Tulis sebab dan pilih tarikh baharu.', 'Write the reason and pick the new date.'), 'bad'); return; } save({ kind: 'tunda', note: v, due: tundaTo }); tundaOn = false; tundaTo = ''; draw(); };
    all('[data-mode]', function (b) { pre.mode = b.dataset.mode; draw(); });
    all('[data-att]', function (b) { pre.att[b.dataset.att] = !pre.att[b.dataset.att]; draw(); });
    var fi = $('#mt-foto'); if (fi) fi.onchange = function () { var f = fi.files && fi.files[0]; if (!f || !EA.foto) return; EA.foto.take(f, ctx.estate + ' · ' + EA.today() + ' · ' + (u.name || '')).then(function (pc) { pre.foto = pc.data; draw(); }).catch(function () { EA.ui.toast(T('Gambar tidak dapat diambil.', 'The photo could not be taken.'), 'bad'); }); };
    if ($('#mt-start')) $('#mt-start').onclick = function () {
      var att = Object.keys(pre.att).filter(function (c) { return pre.att[c]; }).map(function (c) { return nameOf(a, c).split(' ')[0]; }).join(', ');
      var r = save({ kind: 'start', result: pre.mode, text: att, note: pre.foto ? '1' : '' });
      if (pre.foto && EA.foto) EA.foto.put({ ref: r.id, n: 1, kind: 'mesyuarat', est: ctx.estate, reg: '', data: pre.foto, at: r.keyed_at || '' }).catch(function () {});
      pre = { mode: 'tempat', att: {}, foto: null }; step = 0; draw();
    };
    all('[data-step]', function (b) { step = Number(b.dataset.step); edit = ''; F = {}; draw(); });
    all('[data-pr]', function (b) { save({ kind: 'promise', ref: b.dataset.pr, result: b.dataset.v }); draw(); });
    if ($('#mt-more')) $('#mt-more').onclick = function () { more = !more; draw(); };
    all('[data-safe]', function (b) { save({ kind: 'safe', result: b.dataset.safe }); draw(); });
    all('[data-stock]', function (b) { var v = b.dataset.stock, cur = a.stock ? a.stock.split(',') : []; cur = v === 'Tiada' ? ['Tiada'] : cur.filter(function (x) { return x !== 'Tiada'; }); var i = cur.indexOf(v); if (v !== 'Tiada') { if (i >= 0) cur.splice(i, 1); else cur.push(v); } save({ kind: 'stock', text: cur.join(',') }); draw(); });
    all('[data-ed]', function (b) { edit = b.dataset.ed; F = {}; draw(); });
    all('[data-qp]', function (b) { keep(); F.txt = b.dataset.qp; draw(); });
    all('[data-fw]', function (b) { keep(); F.who = F.who === b.dataset.fw ? '' : b.dataset.fw; F.whoTxt = ''; draw(); });
    all('[data-fb]', function (b) { keep(); F.by = b.dataset.fb; draw(); });
    all('[data-nr]', function (b) { save({ kind: 'act', ref: edit, result: 'none', note: b.dataset.nr }); edit = ''; F = {}; draw(); });
    all('[data-fs]', function (b) {
      keep(); var ref = b.dataset.fs, iss = ref.indexOf('I:') === 0, who = F.who || String(F.whoTxt || '').trim();
      if (!String(F.txt || '').trim() || !who || !F.by || (iss && !String(F.iss || '').trim())) { err = T('Isi penyelesaian, siapa dan bila.', 'Fill the solution, who and by when.'); draw(); return; }
      if (iss) ref = ref.replace(/new$/, String(Date.now()).slice(-8));
      save({ kind: 'act', ref: ref, text: F.txt.trim(), who: who, due: F.by, note: iss ? F.iss.trim() : '' });
      if (iss && a.none[ref.split(':')[1]]) save({ kind: 'none', ref: ref.split(':')[1], result: 'no' });
      edit = ''; F = {}; draw();
    });
    all('[data-none]', function (b) { save({ kind: 'none', ref: b.dataset.none, result: a.none[b.dataset.none] ? 'no' : 'yes' }); draw(); });
    all('[data-tg]', function (b) { var base = a.target || crop(a).bud || 0; save({ kind: 'target', result: String(Math.max(0, Math.round((base + Number(b.dataset.tg)) * 10) / 10)) }); draw(); });
    var addAg = function (kind, id) { var x = $(id), v = x ? x.value.trim() : ''; if (!v) return; save({ kind: kind, text: v, week: monday(EA.today()) }); draw(); };
    if ($('#mt-agok')) $('#mt-agok').onclick = function () { addAg('agenda', '#mt-ag'); };
    if ($('#mt-ownok')) $('#mt-ownok').onclick = function () { addAg('arahan', '#mt-own'); };
    if ($('#mt-nx')) $('#mt-nx').onclick = function () {
      if (!stepOk(a, step)) { err = [T('Jawab setiap janji: ditutup dengan bukti, atau BELUM SELESAI.', 'Answer every promise: closed with proof, or not done yet.'), T('Setiap baris merah perlu tindakan atau sebab, dan jawab Keselamatan.', 'Every red line needs an action or a reason, and answer Safety.'),
        T('Setiap agenda perlu keputusan. Arahan Pemilik mesti dijawab. Staf, kerani dan pengurus: isu atau "Tiada isu".', 'Every agenda item needs an outcome. The Owner\'s direction must be answered. Staff, clerk and manager: an issue or "No issue".')][step]; draw(); return; }
      step++; edit = ''; F = {}; draw();
    };
    if ($('#mt-end')) $('#mt-end').onclick = function () {
      var badStep = [0, 1, 2, 3].find(function (i) { return !stepOk(a, i); });
      if (badStep !== undefined) { err = T('Langkah ' + (badStep + 1) + ' belum siap.', 'Step ' + (badStep + 1) + ' is not complete.'); step = badStep; draw(); return; }
      if (!a.target) save({ kind: 'target', result: String(crop(a).bud || 0) });
      save({ kind: 'end', result: 'sent' }); step = 0; draw();
    };
    if ($('#mt-conf')) $('#mt-conf').onclick = function () { save({ kind: 'confirm', result: 'yes' }); draw(); };
    if ($('#mt-ret')) $('#mt-ret').onclick = function () { backNote = true; draw(); };
    if ($('#mt-backok')) $('#mt-backok').onclick = function () { var v = $('#mt-bn').value.trim(); if (!v) { EA.ui.toast(T('Tulis sebab dipulangkan.', 'Write why it is sent back.'), 'bad'); return; } save({ kind: 'back', note: v }); backNote = false; draw(); };
    if ($('#mt-komok')) $('#mt-komok').onclick = function () { var v = $('#mt-kom').value.trim(); if (!v) return; save({ kind: 'komen', text: v }); draw(); };
    all('[data-pf]', function (b) { proofOf = b.dataset.pf; var x = (a.team || []).concat(a.mine).find(function (y) { return y.id === proofOf; }); PF = x && x.who !== a.me && !a.mine.some(function (m) { return m.id === proofOf; }) ? { kind: 'lihat' } : {}; draw(); });
    all('[data-pk]', function (b) { keep(); PF.kind = b.dataset.pk; if (PF.kind === 'foto' && !PF.data) { draw(); var f = el.querySelector('#mt-pfoto'); if (f) f.click(); return; } draw(); });
    var pfi = $('#mt-pfoto'); if (pfi) pfi.onchange = function () { var f = pfi.files && pfi.files[0]; if (!f || !EA.foto) return; EA.foto.take(f, ctx.estate + ' · ' + EA.today() + ' · ' + (u.name || '')).then(function (pc) { PF.kind = 'foto'; PF.data = pc.data; draw(); }).catch(function () { EA.ui.toast(T('Gambar tidak dapat diambil.', 'The photo could not be taken.'), 'bad'); }); };
    all('[data-pd]', function (b) {
      keep(); var note = String(PF.note || '').trim();
      if (!PF.kind || (PF.kind === 'foto' && !PF.data)) return;
      if (PF.kind !== 'foto' && !note) { EA.ui.toast(PF.kind === 'rekod' ? T('Tulis rekod yang menunjukkannya.', 'Write which record shows it.') : T('Tulis satu baris apa yang anda lihat.', 'Write one line of what you saw.'), 'bad'); return; }
      var r = save({ kind: 'done', ref: b.dataset.pd, result: PF.kind, note: PF.kind === 'foto' ? '1 foto' : note });
      if (PF.kind === 'foto' && EA.foto) EA.foto.put({ ref: r.id, n: 1, kind: 'bukti', est: ctx.estate, reg: '', data: PF.data, at: r.keyed_at || '' }).catch(function () {});
      proofOf = ''; PF = {}; draw();
    });
  }
  // Every estate, for the Owner and HQ (and anyone in Latihan).
  function estName(c) { return EA.lists.estateName ? EA.lists.estateName(c) : c; }
  function pageAll() {
    if (!ALL || ALL.week !== week) return '<p class="hint" id="mt-allwait">' + (allBad ? T('Pejabat tidak menjawab.', 'The office did not answer.') : T('Memuat semua estet…', 'Loading every estate…')) + '</p>';
    var late = [];
    var h = '<h2 class="mt-h">' + T('Semua estet · minggu ini', 'Every estate · this week') + '</h2>' + ALL.estates.map(function (e) {
      e.late.forEach(function (l) { late.push(Object.assign({ estate: e.estate }, l)); });
      var s = e.status, pill = e.missed ? [T('Mesyuarat tidak diadakan', 'The meeting was not held'), 'bad'] : s === 'confirmed' ? [T('Disahkan · ', 'Confirmed · ') + e.confirm.by, 'ok'] : s === 'sent' ? [T('Tunggu Pengurus', 'Waiting for the manager'), 'wait'] : s === 'back' ? [T('Dipulangkan', 'Sent back'), 'bad'] :
        s === 'started' ? [T('Sedang berjalan', 'In progress'), 'wait'] : s === 'postponed' ? [T('Ditunda ke ', 'Postponed to ') + dm(e.tunda.date) + ' · ' + e.tunda.reason, 'bad'] : [T('Belum mula', 'Not started'), 'plain'];
      return '<div class="card mt-c' + (e.missed || s === 'postponed' ? ' r' : s === 'confirmed' ? ' d' : '') + '"><b>' + esc(estName(e.estate)) + '</b><span class="pill ' + pill[1] + '">' + esc(pill[0]) + '</span>' +
        (e.mode ? '<small>' + T('Ditulis oleh ', 'Written by ') + esc(e.by) + ' · ' + T((MODE[e.mode] || MODE.tempat)[0].toLowerCase(), (MODE[e.mode] || MODE.tempat)[1].toLowerCase()) + (e.mins ? ' · ' + e.mins + T(' minit', ' minutes') : '') + ' · ' + (e.photo ? T('ada gambar', 'with a photo') : T('tiada gambar', 'no photo')) + ' · ' + e.acts + T(' tindakan', ' actions') + '</small>' : '') +
        (e.inPersonLate ? '<small class="mt-red">' + T('Kerani lebih 2 minggu tidak di tempat', 'The clerk has not joined in person for more than 2 weeks') + (e.lastInPerson ? ' · ' + T('terakhir ', 'last ') + dm(e.lastInPerson) : '') + '</small>' : '') +
        e.top.map(function (x) { return '<small>• ' + esc(x.text) + ' → ' + esc(x.whoName) + ' · ' + dm(x.due) + '</small>'; }).join('') +
        e.arahan.map(function (x) { return '<small class="mt-red">' + T('Arahan belum dijawab: ', 'Direction not answered yet: ') + esc(x.text) + '</small>'; }).join('') + '</div>'; }).join('');
    h += '<h2 class="mt-h">' + T('Janji yang lewat', 'Late promises') + '</h2>' + (late.length ? late.sort(function (x, y) { return y.n - x.n; }).map(function (l) {
      return '<div class="card mt-c r"><b>' + esc(l.text) + ' · ' + esc(estName(l.estate)) + '</b><small>' + esc(l.whoName) + ' · ' + T('sepatutnya ', 'due ') + dm(l.due) + ' · ' + T('lewat ' + l.n + ' kali', 'late ' + l.n + ' times') + ' → ' + [T('agenda minggu depan', 'next week\'s agenda'), T('di bawah nama Pengurus', 'under the manager\'s name'), T('kepada Pemilik', 'to the Owner')][l.level - 1] + '</small></div>'; }).join('') :
      '<p class="hint">' + T('Tiada janji yang lewat.', 'No late promises.') + '</p>');
    return h;
  }
  async function askAll() {
    if (allAt && Date.now() - allAt < 45000 && ALL && ALL.week === week) return; allAt = Date.now();
    var j = null; try { j = await EA.askFull('meetAll', { week: week }); } catch (e) {}
    if (j && j.ok && j.estates) { ALL = j; allBad = ''; } else allBad = 'no';
    if (el && document.body.contains(el) && tab === 'a') draw();
  }
  // The minutes on paper: A4.
  function print(a) {
    var e = (EA.lists.estate && EA.lists.estate(ctx.estate)) || {}, co = { SPLT: 'S.H.A. HUP AIK PLANTATION SDN BHD', PJSB: 'PELITA JUJUR SDN BHD' }[e.company] || e.company || '';
    var row = function (c) { return '<tr>' + c.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }, act = function (x) { return !x ? '' : x.none ? (/^(Dibincang|Tangguh)/.test(x.reason) ? esc(x.reason) : 'Tiada tindakan · ' + esc(x.reason)) : esc(x.text); };
    var who = function (x) { return x && !x.none ? esc(x.whoName || x.who) : ''; }, due = function (x) { return x && !x.none ? dm(x.due) : ''; };
    var rows = a.promises.map(function (p) { return row(['Janji', esc(p.text), p.closed ? 'Selesai dengan bukti' : p.ans === 'done' ? 'Selesai' : p.ans === 'late' ? 'BELUM' : '', esc(p.whoName), dm(p.due)]); }).join('') +
      a.lines.map(function (l) { var x = actOf(a, 'L:' + l.k), s = SRC[l.k] || [l.k]; return l.lv === 'r' || x ? row([esc(s[0]), esc(lineText(l)), act(x), who(x), due(x)]) : ''; }).join('') +
      a.arahan.map(function (g) { var x = actOf(a, 'O:' + g.id); return row(['Arahan Pemilik', esc(g.text), act(x), who(x), due(x)]); }).join('') +
      a.agenda.map(function (g) { var x = actOf(a, 'G:' + g.id); return row(['Agenda · ' + esc(g.by), esc(g.text), act(x), who(x), due(x)]); }).join('') +
      a.acts.filter(function (x) { return x.ref.indexOf('I:') === 0; }).map(function (x) { return row(['Isu', esc(x.issue || ''), act(x), who(x), due(x)]); }).join('');
    EA.ui.printDoc('<section class="pr-pg mt-pr"><div class="pr-hd"><div><h1>' + esc(co) + '</h1><span class="s"><b>MINIT MESYUARAT MINGGUAN</b> · ' + esc(estName(ctx.estate)) + ' · minggu ' + dm(a.week) + '–' + dm(dAdd(a.week, 6)) + '/' + a.week.slice(0, 4) + '</span></div><div class="r">' + (a.practice ? '<b>LATIHAN</b><br>' : '') + 'E-Book ' + esc(EA.RELEASE || '') + '</div></div>' +
      '<p>Ditulis oleh <b>' + esc(a.start.by) + '</b> · ' + esc((MODE[a.start.mode] || MODE.tempat)[0].toLowerCase()) + ' · ' + dm(a.start.at) + ' ' + hm(a.start.at) + (a.end ? '–' + hm(a.end.at) : '') + (a.start.attend ? ' · Hadir: ' + esc(a.start.attend) : '') + '</p>' +
      '<table class="mt-pt"><thead><tr><th>Perkara</th><th>Butiran</th><th>Tindakan</th><th>Siapa</th><th>Bila</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p>Keselamatan: <b>' + (a.safe === '1' ? 'Ada kemalangan' : a.safe === '0' ? 'Tiada kemalangan' : '') + '</b> · Stor hampir habis: <b>' + esc(a.stock || '—') + '</b> · Sasaran tuai minggu depan: <b>' + (a.target || crop(a).bud || 0) + ' MT</b></p>' +
      '<div class="pr-sig"><div>Ditulis oleh <b>Kerani</b><br>' + esc(a.start.by) + (a.end ? ' · E-Book ' + esc(a.end.at) : '') + '</div><div>Disahkan oleh <b>Pengurus</b><br>' + (a.confirm ? esc(a.confirm.by) + ' · E-Book ' + esc(a.confirm.at) : '') + '</div><div>Dibaca oleh <b>Pemilik</b><br>&nbsp;</div></div>' +
      '<p class="note">Agenda dibina oleh E-Book dari rekod. Tindakan ditutup hanya dengan bukti. Dicetak ' + esc(EA.today()) + '</p></section>', 'Minit_Mesyuarat_' + ctx.estate + '_' + a.week);
  }
  function reset() { tundaOn = false; tundaTo = ''; step = 0; edit = ''; F = {}; more = false; err = ''; proofOf = ''; PF = {}; backNote = false; }
  EA.fh.meet = {
    render: function (box, c) { var same = ctx && ctx.estate === c.estate; el = box; ctx = c; if (!week) week = monday(EA.today()); if (!same) { reset(); tab = 'm'; } draw(); },
    on: function (est) { return !!(EA.baru && EA.baru('mesyuarat', est)); },
    reset: function () { week = ''; askedAt = {}; reset(); tab = 'm'; }
  };
})();
