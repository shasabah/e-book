// Field & Harvest: Laporan › Bulanan › Laporan kemajuan · the monthly progress report, new style (Gaya baharu).
// Brief_Laporan_Kemajuan_Bulanan v1.0, signed by YC Lee 25 Dec 2026 1:53 pm ("Sign 4"); sample "E-Book monthly progress report".
// - The pages are filled by the office from the records (lkb_ in server/core.gs); nothing is keyed twice.
// - Four areas are rated first: Hasil, Kerja, Pekerja, Jentera. The weak point of a page is picked by rule; nobody keys it.
//   Cost prints as status only, and what E-Book does not hold prints "belum".
// - The action comes from people: the weekly meeting's action is offered; the manager gives every focus a target figure, a
//   name and a date. No action recorded shows in red. The app never invents one.
// - The staff in charge keys one forecast a block in the last week. The clerk marks each page same as Excel or different.
//   The manager answers last month's promises, writes his comment and taps LULUS by the 8th; the office keeps the figures.
// - No worker name and no ringgit on the workers' page. The group page (K) ranks the estates on the four areas.
// Behind Ciri baru "Laporan kemajuan" (kemajuan). Not here (next part): Gaya lama's 19 pages, the minimum wage line and
// harvesting cost (they wait for the piece rate form's Part B), the mandor ranking, earlier years.
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var TAB = 'FH_FORMCHECK', el, ctx, month = '', pg = 1, F = {}, edit = '', err = '', style = 'n', live = false, busyKey = '', askedAt = {}, bad = {}, ALL = {}, acting = false;
  var PG = [[1, 'Ringkasan', 'Summary'], [2, 'Hasil', 'Crop'], [3, 'Tuai', 'Harvesting'], [4, 'Pekerja', 'Workers'], [5, 'Rawatan', 'Upkeep'], [6, 'Jentera', 'Vehicles'], [7, 'Stor', 'Store'], [8, 'Durian', 'Durian'], [9, 'Kumpulan', 'All estates']];
  var ERR = { lk_open: ['Bulan belum habis. Lulus selepas hujung bulan.', 'The month is not over. Approve after month end.'], lk_ticks: ['Kerani belum semak semua muka 1 hingga 6.', 'The clerk has not checked all of pages 1 to 6.'], lk_need_focus: ['Titik lemah belum ada fokus dengan sasaran.', 'A weak point has no focus with a target yet.'],
    lk_promise: ['Jawab janji bulan lepas: tercapai atau tidak.', 'Answer last month\'s promises: met or not.'], lk_comment: ['Tulis ulasan Pengurus.', 'Write the manager\'s comment.'], lk_target: ['Sasaran mesti ada angka, cth. 52 MT.', 'The target must have a figure, e.g. 52 MT.'], lk_focus: ['Isi fokus, nama dan tarikh.', 'Fill the focus, the name and the date.'],
    lk_note: ['Tulis apa yang beza.', 'Write what is different.'], lk_forecast: ['Isi angka MT dan cara dapat.', 'Key the MT and how you got it.'], lk_when: ['Ramalan dikunci dari 7 hari sebelum bulan itu hingga 5hb.', 'The forecast is keyed from 7 days before the month to the 5th.'], bad_form_same: ['Orang yang semak tidak boleh lulus laporan yang sama.', 'The person who checked may not approve the same report.'], lk_done: ['Sudah lulus dan tiada angka berubah.', 'Already approved and no figure has changed.'],
    not_allowed: ['Anda tidak boleh buat ini.', 'You cannot do this.'], offline: ['Perlu isyarat untuk LULUS.', 'Approving needs signal.'], nolink: ['Perlu isyarat untuk LULUS.', 'Approving needs signal.'], busy: ['Pejabat sibuk. Cuba lagi.', 'The office is busy. Try again.'], lk_big: ['Laporan terlalu besar untuk disimpan. Beritahu YC Lee.', 'The report is too big to keep. Tell YC Lee.'] };
  var TN = { HA: ['Tuai, MT seorang sehari', 'Harvesting, MT a man a day'], CPS: ['Racun, Ha seorang sehari', 'Spraying, Ha a man a day'], PR: ['Cantas, pokok seorang sehari', 'Pruning, palms a man a day'], MAN: ['Baja, beg seorang sehari', 'Manuring, bags a man a day'], REJ: ['Had tandan ditolak, %', 'Limit of rejected bunches, %'], AVAIL: ['Jentera sedia guna, %', 'Vehicles available, %'], USE: ['Jentera diguna, %', 'Vehicles used, %'], WAGE: ['Garis gaji minimum, RM sebulan', 'Minimum wage line, RM a month'] };
  function esc(s) { return EA.ui.esc(s); }
  function T(a, b) { return EA.t(a, b); }
  function p2(n) { return String(n).padStart(2, '0'); }
  function mAdd(m, n) { var d = new Date(m + '-01T00:00:00'); d.setMonth(d.getMonth() + n); return d.getFullYear() + '-' + p2(d.getMonth() + 1); }
  function mName(m, en) { return ((en ? 'January February March April May June July August September October November December' : 'Januari Februari Mac April Mei Jun Julai Ogos September Oktober November Disember').split(' '))[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(0, 4); }
  function mn(m) { return T(mName(m), mName(m, true)); }
  function dm(s) { s = String(s || ''); return s ? Number(s.slice(8, 10)) + '/' + Number(s.slice(5, 7)) : ''; }
  function f(n, d) { return n == null || n === '' || isNaN(n) ? '—' : Number(n).toLocaleString('en', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function nm(e) { return EA.lists.estateName ? EA.lists.estateName(e) : e; }
  function job(k) { var t = EA.lists.task(k); return t ? T(t.bm, t.en) : k; }
  function practice() { return !!(EA.practice && EA.practice()); }
  function key(e, m) { return 'fh.lkb.' + e + '.' + m; }
  function blocks() { return (EA.lists.blocksFor(ctx.estate) || []).filter(function (b) { return !(EA.lists.isDurian && EA.lists.isDurian(ctx.estate, b.block)); }); }
  function ha(b) { var x = blocks().find(function (k) { return k.block === b; }); return x ? Number(x.ha) || 0 : 0; }
  function bn(b) { var x = blocks().find(function (k) { return k.block === b; }); return x && x.name ? x.name : T('Blok ', 'Block ') + b; }
  function haAll() { return blocks().reduce(function (a, b) { return a + (Number(b.ha) || 0); }, 0); }
  function onlyForecast(u) { return u.role === 'Staff' && !practice() && !(EA.keraniKerja && EA.keraniKerja(ctx.estate)); }

  // The office's answer, with this phone's own taps that still wait to be sent laid on top.
  function data() {
    var a = EA.local.get(key(ctx.estate, month), null); if (!a || !a.fig) return null;
    a = JSON.parse(JSON.stringify(a)); var me = EA.currentUser() || {};
    (EA.local.get('ea.queue', []) || []).forEach(function (it) { var r = it && it.row; if (r && !!it.pr === practice() && it.tab === TAB && r.estate === ctx.estate && String(r.form).slice(0, 2) === 'LK') lay(a, r, me); });
    a.gap = gap(a); return a;
  }
  function lay(a, r, me) {
    var x = { r: String(r.result), note: r.note || '', by: me.name, code: me.code, at: r.keyed_at }, g = String(r.form);
    if (r.kind === 'target') { if (r.month <= a.month) { x.v = Number(r.result); x.from = r.month; a.targets[g.slice(5)] = x; } return; }
    if (r.kind === 'forecast') { x.v = Number(r.result); if (r.month === a.month) a.fc[g.slice(5)] = x; else if (r.month === mAdd(a.month, 1)) a.fcNext[g.slice(5)] = x; return; }
    if (r.month !== a.month) return;
    if (r.kind === 'tick') { if (r.result === 'none') delete a.tick[g.slice(3)]; else a.tick[g.slice(3)] = x; }
    else if (r.kind === 'focus') { x.who = r.who; x.whoN = ((a.names || []).find(function (n) { return n.code === r.who; }) || {}).name || r.who; x.due = r.due; a.focus[g.slice(3)] = x; }
    else if (r.kind === 'promise') a.promise[g.slice(3)] = x; else if (r.kind === 'comment') a.comment = x;
  }
  function gap(a) {
    if (a.fig.open) return 'lk_open';
    if ([1, 2, 3, 4, 5, 6].some(function (p) { return !a.tick['P' + p]; })) return 'lk_ticks';
    if (a.top.some(function (p) { return !a.focus['K' + p]; })) return 'lk_need_focus';
    if (Object.keys(a.promises).some(function (k) { return !a.promise['J' + k.slice(1)]; })) return 'lk_promise';
    return a.comment ? '' : 'lk_comment';
  }
  // An approved month shows the figures as they were approved; the figures of today are one tap away.
  function shown(a) { if (!a.snap || live) return a; var s = Object.assign({}, a, a.snap); s.targets = Object.assign({}, a.snap.targets); return s; }

  // ---------- words ----------
  function weakTxt(w) {
    if (w.k === 'crop') return T('Hasil ' + w.pct + '% daripada bajet: kurang ' + f(w.short, 1) + ' MT', 'Crop ' + w.pct + '% of budget: ' + f(w.short, 1) + ' MT short') + (w.b ? T('. Paling rendah ', '. Lowest: ') + bn(w.b) : '');
    if (w.k === 'round') return T('Pusingan ' + bn(w.b) + ' ' + f(w.v, 1) + ' hari (sasaran 10 hingga 12); paling lama ' + w.max + ' hari', 'Round of ' + bn(w.b) + ' ' + f(w.v, 1) + ' days (target 10 to 12); longest ' + w.max + ' days');
    if (w.k === 'rej') return T(f(w.v, 1) + '% tandan ditolak kilang (had ' + f(w.t, 1) + '%)', f(w.v, 1) + '% of bunches rejected by the mill (limit ' + f(w.t, 1) + '%)');
    if (w.k === 'need') return T('Penuai sehari ' + f(w.v, 1) + ', perlu ' + w.t, 'Harvesters a day ' + f(w.v, 1) + ', need ' + w.t);
    if (w.k === 'out') return job(w.task) + ': ' + T(f(w.v, 2) + ' seorang sehari, sasaran ' + f(w.t, 2), f(w.v, 2) + ' a man a day, target ' + f(w.t, 2));
    if (w.k === 'upkeep') return job(w.task) + ' ' + w.v + T('% daripada program; tinggal ', '% of the programme; ') + f(w.left, 1) + T(' Ha', ' Ha left');
    return w.reg + ': ' + T('rosak ' + w.days + ' hari', 'down ' + w.days + ' days') + (w.again ? T(', berulang', ', again') : '') + T('; sedia guna ', '; available ') + w.v + '%';
  }
  function tb(h, r, foot) {
    function c(x) { return String(x).slice(0, 3) === '<td' ? x : '<td>' + x + '</td>'; }
    return '<div class="lk-tw"><table class="lk-t"><thead><tr>' + h.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + r.map(function (x) { return '<tr>' + x.map(c).join('') + '</tr>'; }).join('') + (foot ? '<tr class="t">' + foot.map(c).join('') + '</tr>' : '') + '</tbody></table></div>';
  }
  function bel() { return '<td class="lk-bel">' + T('belum', 'not yet') + '</td>'; }
  function red(x) { return '<td class="lk-r">' + x + '</td>'; }
  function grn(x) { return '<td class="lk-g">' + x + '</td>'; }
  function sub(a, b) { return '<h3 class="lk-s">' + T(a, b) + '</h3>'; }
  function tgt(a, ks) {
    var x = ks.filter(function (k) { return a.targets[k]; }).map(function (k) { var t = a.targets[k]; return T(TN[k][0], TN[k][1]) + ' ' + f(t.v, t.v % 1 ? 2 : 0) + ' (' + esc(t.by) + ', ' + dm(t.at) + ')'; }), no = ks.filter(function (k) { return !a.targets[k]; }).map(function (k) { return T(TN[k][0], TN[k][1]); });
    return '<p class="hint">' + (x.length ? T('Sasaran: ', 'Targets: ') + x.join(' · ') + '. ' : '') + (no.length ? T('Sasaran belum ditetapkan: ', 'Target not set yet: ') + no.join(', ') + '.' : '') + '</p>';
  }
  // ---------- weak point and focus of a page ----------
  function wf(a, p, print) {
    var w = a.weak[p], g = a.focus['K' + p], m = a.meet && a.meet[p], h = '';
    if (!w) return '<div class="lk-ok">✓ ' + T('Tiada titik lemah ikut peraturan di muka ini.', 'No weak point by rule on this page.') + '</div>';
    h += '<div class="lk-wk"><small>' + T('Titik lemah', 'Weak point') + '</small><b>' + esc(weakTxt(w)) + '</b></div>';
    if (edit === 'K' + p && !print) return h + focusForm(a, p, g, m);
    if (g) h += '<div class="lk-fk"><small>' + T('Fokus bulan depan', 'Focus next month') + '</small><b>' + esc(g.note) + '</b><span>' + T('Sasaran: ', 'Target: ') + '<b>' + esc(g.r) + '</b> · ' + esc(g.whoN || g.who) + ' · ' + T('sebelum ', 'by ') + dm(g.due) + '</span></div>';
    else if (m && m.text) h += '<div class="lk-fk no"><small>' + T('Tindakan mesyuarat mingguan · belum ada angka sasaran', 'Weekly meeting\'s action · no target figure yet') + '</small><b>' + esc(m.text) + '</b><span>' + esc(m.whoN || '') + ' · ' + T('sebelum ', 'by ') + dm(m.due) + '</span></div>';
    else h += '<div class="lk-wk"><b>' + T('Tiada tindakan direkod', 'No action recorded') + '</b>' + (m && m.none ? '<small>' + esc(m.none) + '</small>' : '') + '</div>';
    if (!print && a.can.mgr && !frozen(a)) h += '<button type="button" class="btn btn-ghost" data-ed="K' + p + '">' + (g ? 'CHANGE THE FOCUS<small>TUKAR FOKUS</small>' : 'SET THE FOCUS<small>TETAPKAN FOKUS</small>') + '</button>';
    return h;
  }
  function focusForm(a, p, g, m) {
    var d = F.t != null ? F : { t: g ? g.note : m && m.text || '', r: g ? g.r : '', w: g ? g.who : m && m.who || '', d: g ? g.due : m && m.due || '' };
    return '<div class="lk-form"><label>' + T('Fokus: apa yang akan dibuat', 'Focus: what will be done') + '<textarea id="lk-t" rows="2" maxlength="200">' + esc(d.t) + '</textarea></label><label>' + T('Sasaran, dengan angka', 'Target, with a figure') + '<input id="lk-r" maxlength="60" placeholder="' + T('cth. Blok 3: 52 MT', 'e.g. Block 3: 52 MT') + '" value="' + esc(d.r) + '"></label><label>' + T('Siapa', 'Who') + '<select id="lk-w"><option value="">—</option>' + (a.names || []).map(function (n) { return '<option value="' + esc(n.code) + '"' + (n.code === d.w ? ' selected' : '') + '>' + esc(n.name) + '</option>'; }).join('') + '</select></label><label>' + T('Sebelum', 'By') + '<input type="date" id="lk-d" value="' + esc(d.d) + '"></label>' +
      '<p class="msg" id="lk-err" role="alert">' + esc(err) + '</p><div class="actions"><button type="button" class="btn btn-ghost" data-cx="1">CANCEL<small>Batal</small></button><button type="button" class="btn btn-main" data-fs="' + p + '">SAVE<small>SIMPAN</small></button></div></div>';
  }
  function frozen(a) { return !!a.snap && !live; }

  // ---------- the pages ----------
  function kpi(area, cls, v, s, tr) { return '<div class="' + cls + '"><small>' + area + '</small><b>' + v + '</b><span>' + s + '</span><small>' + tr + '</small></div>'; }
  function page1(a, print) {
    var o = a.fig, P = a.prev, H = haAll(), m1 = mAdd(a.month, -2), m2 = mAdd(a.month, -1), s3 = function (m) { return mn(m).slice(0, 3); };
    function tr(k, d, u) { return [m1, m2].map(function (m, i) { return s3(m) + ' ' + f(P[i][k], d) + (P[i][k] == null ? '' : u || ''); }).join(' · '); }
    var fT = Object.keys(a.fcNext || {}).reduce(function (x, b) { return x + a.fcNext[b].v; }, 0), AR = { h: T('Hasil', 'Crop'), k: T('Kerja', 'Work'), p: T('Pekerja', 'Workers'), j: T('Jentera', 'Vehicles'), c: T('Kos', 'Cost') };
    var part = o.open ? '<p class="warn">' + T('Bulan belum habis: angka setakat ', 'The month is not over: figures to ') + dm(o.upto) + '.</p>' : '';
    var h = part + '<div class="lk-kp">' +
      kpi(AR.h, o.bud && o.mt < o.bud && !o.open ? 'r' : '', f(o.mt, 1) + ' MT', T('bajet ', 'budget ') + f(o.bud) + (o.bud ? ' · ' + Math.round(o.mt * 100 / o.bud) + '%' : ''), tr('mt', 1) + (o.ly ? ' · ' + s3(a.month) + ' ' + (Number(a.month.slice(0, 4)) - 1) + ': ' + f(o.ly, 1) : '')) +
      kpi(AR.h, '', H ? f(o.mt / H, 2) + ' MT/Ha' : '—', H ? T('tahun ini ', 'this year ') + f(o.ytd / H, 2) + (o.ytdBud ? T(' · bajet ', ' · budget ') + f(o.ytdBud / H, 2) : '') : '', fT ? T('Ramalan bulan depan: ', 'Forecast next month: ') + f(fT) + ' MT' : T('Ramalan belum dikunci', 'No forecast keyed')) +
      kpi(AR.k, o.round > 12 ? 'r' : '', o.round == null ? '—' : f(o.round, 1) + T(' hari', ' days'), T('pusingan · sasaran 10 hingga 12', 'round · target 10 to 12'), tr('round', 1)) +
      kpi(AR.k, o.upkeep != null && o.upkeep < 100 && !o.open ? 'r' : '', o.upkeep == null ? '—' : o.upkeep + '%', T('rawatan siap ikut program', 'upkeep done against the programme'), tr('upkeep', 0, '%')) +
      kpi(AR.p, o.need && o.gang != null && o.gang < o.need ? 'r' : '', f(o.gang, 1) + ' / ' + f(o.need), T('penuai sehari / perlu', 'harvesters a day / need') + ' · ' + T('hadir ', 'present ') + f(o.attend) + (o.attend == null ? '' : '%'), tr('gang', 1)) +
      kpi(AR.p, a.targets.HA && o.mtmd < a.targets.HA.v ? 'r' : '', f(o.mtmd, 2) + ' MT', T('tuai seorang sehari', 'harvested a man a day') + (a.targets.HA ? T(' · sasaran ', ' · target ') + f(a.targets.HA.v, 2) : ''), tr('mtmd', 2)) +
      kpi(AR.j, a.targets.AVAIL && o.avail < a.targets.AVAIL.v ? 'r' : '', o.avail == null ? '—' : o.avail + '%', T('sedia guna', 'available') + (a.targets.AVAIL ? T(' · sasaran ', ' · target ') + a.targets.AVAIL.v + '%' : ''), tr('avail', 0, '%')) +
      kpi(AR.j, a.targets.USE && o.use < a.targets.USE.v ? 'r' : '', o.use == null ? '—' : o.use + '%', T('diguna', 'used'), tr('use', 0, '%')) +
      kpi(AR.c, '', T('belum', 'not yet'), T('tuai setiap MT', 'harvesting per MT'), T('tunggu borang kadar upah, Bahagian B', 'waits for the piece rate form, Part B')) + kpi(AR.c, '', T('belum', 'not yet'), T('kos penuh setiap MT dan Ha', 'full cost per MT and Ha'), T('tunggu Stor dan Fleet', 'waits for Store and Fleet')) + '</div>';
    h += sub('Tiga titik paling lemah', 'The three weakest points') + (a.top.length ? a.top.map(function (p, i) { return '<button type="button" class="lk-wk lk-go" data-pg="' + p + '"><b>' + (i + 1) + '. ' + esc(weakTxt(a.weak[p])) + '</b><small>' + T('Muka ', 'Page ') + p + ' · ' + T(PG[p - 1][1], PG[p - 1][2]) + '</small></button>'; }).join('') : '<div class="lk-ok">✓ ' + T('Tiada titik lemah ikut peraturan.', 'No weak point by rule.') + '</div>') +
      (a.top.length ? sub('Arah bulan depan', 'Direction for next month') + a.top.map(function (p, i) { var g = a.focus['K' + p]; return g ? '<div class="lk-fk"><b>' + (i + 1) + '. ' + esc(g.note) + '</b><span>' + T('Sasaran: ', 'Target: ') + '<b>' + esc(g.r) + '</b> · ' + esc(g.whoN || g.who) + ' · ' + T('sebelum ', 'by ') + dm(g.due) + '</span></div>' : '<div class="lk-wk"><b>' + (i + 1) + '. ' + T('Belum ada fokus dengan sasaran', 'No focus with a target yet') + '</b><small>' + T('Muka ', 'Page ') + p + '</small></div>'; }).join('') : '');
    var J = Object.keys(a.promises || {}).sort();
    h += sub('Janji bulan lepas', 'Last month\'s promises') + (J.length ? J.map(function (k) {
      var g = a.promises[k], j = a.promise['J' + k.slice(1)];
      return '<div class="lk-pr"><b>' + esc(g.note) + '</b><span>' + T('Sasaran: ', 'Target: ') + esc(g.r) + ' · ' + esc(g.whoN || g.who) + '</span>' + (j ? '<span class="' + (j.r === 'met' ? 'lk-g' : 'lk-r') + '"><b>' + (j.r === 'met' ? T('✓ Tercapai', '✓ Met') : T('✗ Tidak tercapai', '✗ Not met')) + '</b>' + (j.note ? ' · ' + esc(j.note) : '') + '</span>' : '') +
        (!print && a.can.mgr && !frozen(a) ? '<span class="lk-two"><button type="button" class="btn btn-ghost" data-jm="' + k.slice(1) + '" aria-pressed="' + !!(j && j.r === 'met') + '">MET<small>TERCAPAI</small></button><button type="button" class="btn btn-ghost" data-jn="' + k.slice(1) + '" aria-pressed="' + !!(j && j.r === 'not') + '">NOT MET<small>TIDAK</small></button></span>' : '') + '</div>';
    }).join('') : '<p class="hint">' + T('Tiada laporan yang diluluskan bulan lepas.', 'No approved report last month.') + '</p>');
    h += sub('Ulasan Pengurus', 'Manager\'s comment') + (edit === 'C' && !print ? '<div class="lk-form"><label>' + T('Kenapa, dengan kata sendiri', 'Why, in your own words') + '<textarea id="lk-c" rows="4" maxlength="600">' + esc(F.c != null ? F.c : a.comment ? a.comment.note : '') + '</textarea></label><p class="msg" id="lk-err" role="alert">' + esc(err) + '</p><div class="actions"><button type="button" class="btn btn-ghost" data-cx="1">CANCEL<small>Batal</small></button><button type="button" class="btn btn-main" data-cs="1">SAVE<small>SIMPAN</small></button></div></div>' :
      (a.comment ? '<div class="lk-pr"><span>' + esc(a.comment.note) + '</span><small>' + esc(a.comment.by) + ' · ' + dm(a.comment.at) + '</small></div>' : '<p class="hint">' + T('Belum ditulis.', 'Not written yet.') + '</p>') + (!print && a.can.mgr && !frozen(a) ? '<button type="button" class="btn btn-ghost" data-ed="C">WRITE THE COMMENT<small>TULIS ULASAN</small></button>' : ''));
    return h;
  }
  function bars(o) {
    var mx = Math.max.apply(null, o.year.map(function (x) { return Math.max(x[0] || 0, x[1] || 0); }).concat([1]));
    return '<div class="lk-bars" role="img" aria-label="' + T('Hasil sebenar dan bajet setiap bulan', 'Crop and budget by month') + '">' + o.year.map(function (x, i) { return '<div><i class="b" style="height:' + (x[1] || 0) / mx * 100 + '%"></i><i class="' + (x[0] && x[1] && x[0] < x[1] ? 'r' : 'a') + '" style="height:' + (x[0] || 0) / mx * 100 + '%"></i><small>' + 'JFMAMJJASOND'.charAt(i) + '</small></div>'; }).join('') + '</div><p class="hint">' + T('Kelabu: bajet. Hijau: sebenar. Merah: bawah bajet.', 'Grey: budget. Green: actual. Red: below budget.') + '</p>';
  }
  function page2(a) {
    var o = a.fig, H = haAll(), F0 = a.fc || {}, bs = blocks().map(function (b) { return b.block; }), by = {}; o.blocks.forEach(function (b) { by[b.b] = b; if (bs.indexOf(b.b) < 0) bs.push(b.b); });
    var r = bs.map(function (b) { var x = by[b] || { mt: 0, ytd: 0 }, h = ha(b), fc = F0[b], nx = (a.fcNext || {})[b]; return [bn(b), h ? f(h, 2) : '—', f(x.mt, 2), h ? f(x.mt / h, 2) : '—', fc ? f(fc.v) : '—', f(x.ytd, 1), h ? f(x.ytd / h, 2) : '—', nx ? f(nx.v) : '—']; });
    var diff = o.bud ? o.mt - o.bud : null;
    return tb([T('Bulan ini', 'This month'), T('Sebenar MT', 'Actual MT'), T('Bajet', 'Budget'), T('Beza', 'Difference'), T('Tahun lepas', 'Last year'), T('MT tahun', 'MT this year'), T('Bajet tahun', 'Budget this year')], [[nm(ctx.estate), f(o.mt, 2), f(o.bud), diff == null ? '—' : diff < 0 ? red(f(diff, 1)) : grn('+' + f(diff, 1)), o.ly == null ? '<td class="lk-bel">' + T('belum dimuat', 'not loaded') + '</td>' : f(o.ly, 1), f(o.ytd, 1), f(o.ytdBud)]]) +
      sub('Ikut blok', 'By block') + tb([T('Blok', 'Block'), 'Ha', 'MT', 'MT / Ha', T('Ramalan', 'Forecast'), T('MT tahun', 'MT this year'), T('MT / Ha tahun', 'MT / Ha this year'), T('Ramalan depan', 'Next forecast')], r, [T('Jumlah', 'Total'), f(H, 2), f(o.mt, 2), H ? f(o.mt / H, 2) : '—', Object.keys(F0).length ? f(Object.keys(F0).reduce(function (x, b) { return x + F0[b].v; }, 0)) : '—', f(o.ytd, 1), H ? f(o.ytd / H, 2) : '—', Object.keys(a.fcNext || {}).length ? f(Object.keys(a.fcNext).reduce(function (x, b) { return x + a.fcNext[b].v; }, 0)) : '—']) +
      (o.noblock > 0.05 ? '<p class="warn">' + f(o.noblock, 2) + T(' MT pada tiket tanpa blok; tidak masuk mana-mana blok.', ' MT is on tickets with no block; it is in no block above.') + '</p>' : '') + '<p class="hint">' + T('Bajet dalam E-Book ialah untuk ladang, bukan ikut blok.', 'The budget in E-Book is for the estate, not by block.') + '</p>' + bars(o);
  }
  function page3(a) {
    var o = a.fig, P = a.prev[1], rj = a.targets.REJ;
    return sub('Pusingan', 'Round') + tb([T('Blok', 'Block'), T('Kali bulan ini', 'Times this month'), T('Purata hari', 'Average days'), T('Paling lama', 'Longest'), T('Sasaran', 'Target')], o.blocks.filter(function (b) { return b.pass != null; }).map(function (b) { return [bn(b.b), f(b.pass, 1), b.avg == null ? '—' : b.avg > 12 ? red(f(b.avg, 1)) : f(b.avg, 1), b.max == null ? '—' : b.max > 15 ? red(b.max) : b.max, '10–12']; }), [nm(ctx.estate), '', f(o.round, 1), '', '10–12']) +
      sub('Kualiti dan kehilangan', 'Quality and losses') + tb(['', T('Bulan ini', 'This month'), T('Bulan lepas', 'Last month'), T('Had', 'Limit')], [[T('Tandan ditolak kilang', 'Bunches rejected by the mill'), o.rej == null ? '—' : rj && o.rej > rj.v ? red(f(o.rej, 1) + '%') : f(o.rej, 1) + '%', P.rej == null ? '—' : f(P.rej, 1) + '%', rj ? f(rj.v, 1) + '%' : '—'],
        [T('Tandan muda', 'Unripe bunches'), o.rejs ? f(o.rejs.ur) : '—', '', ''], [T('Tandan kosong', 'Empty bunches'), o.rejs ? f(o.rejs.emp) : '—', '', ''], [T('Tandan busuk', 'Rotten bunches'), o.rejs ? f(o.rejs.rott) : '—', '', ''],
        [T('Buah gugur dikutip', 'Loose fruit collected'), o.lf ? f(o.lf) + ' kg' + (o.mt ? ' · ' + f(o.lf / o.mt, 1) + ' kg/MT' : '') : o.lfb ? f(o.lfb) + T(' beg', ' bags') : '—', '', ''], [T('Hari buah bermalam di ramp', 'Days fruit stayed at the ramp'), o.night == null ? '—' : o.night ? red(o.night) : '0', '', '0']]) +
      sub('Kos tuai · status sahaja', 'Harvesting cost · status only') + tb(['', 'RM', 'RM / MT'], [[T('Upah penuai dan insentif', 'Harvesters\' pay and incentive'), bel(), bel()]]) + '<p class="hint">' + T('Datang dari borang kadar upah, bila tuai masuk ke dalamnya (Bahagian B).', 'It comes from the piece rate form, once harvesting is in it (Part B).') + '</p>' + tgt(a, ['REJ']);
  }
  function page4(a) {
    var o = a.fig, P = a.prev, U = { Ha: 'Ha', bag: T('beg', 'bags'), palm: T('pokok', 'palms'), kg: 'kg', MT: 'MT' };
    var rows = (o.mtmd ? [{ task: 'HA', unit: 'MT', q: o.mt, md: o.md, per: o.mtmd }] : []).concat(o.out || []);
    return sub('Cukup orang?', 'Enough people?') + tb(['', T('Perlu', 'Need'), T('Ada', 'On hand'), T('Kurang', 'Short')], [[T('Penuai sehari', 'Harvesters a day'), f(o.need), f(o.gang, 1), o.need && o.gang != null && o.gang < o.need ? red('−' + f(o.need - o.gang, 1)) : '0']]) +
      '<p class="hint">' + T('Perlu = bajet bulan ÷ hari tuai ÷ 1.5 MT seorang sehari.', 'Need = the month\'s budget ÷ harvesting days ÷ 1.5 MT a man a day.') + '</p>' + tb([T('Kerja dalam senarai', 'Job on the list'), T('Orang', 'People')], o.jobs.map(function (j) { return [esc(j[0]), j[1]]; }), [T('Jumlah aktif', 'Total active'), o.people]) +
      '<p>' + T('Hadir ', 'Present ') + '<b>' + f(o.attend) + '%</b> · ' + T('baharu ', 'new ') + o.log['new'] + ' · ' + T('lari ', 'absconded ') + o.log.absconded + ' · ' + T('berhenti ', 'resigned ') + o.log.resigned + '</p>' +
      sub('Hasil kerja seorang sehari', 'Output a man a day') + tb([T('Kerja', 'Work'), T('Unit', 'Unit'), T('Sasaran', 'Target'), T('Sebenar', 'Actual'), T('Hari kerja', 'Man-days')], rows.map(function (x) { var t = a.targets[x.task]; return [esc(job(x.task)), U[x.unit] || esc(x.unit), t ? f(t.v, 2) : '—', t && x.per < t.v ? red(f(x.per, 2)) : f(x.per, 2), f(x.md)]; })) +
      sub('Garis gaji minimum', 'Minimum wage line') + tb([T('Kumpulan', 'Gang'), T('Lepas garis', 'Above the line'), T('Bawah', 'Below')], [[T('Semua', 'All'), bel(), bel()]]) + '<p class="hint">' + T('Tunggu upah tuai dalam borang kadar upah (Bahagian B). Di kertas nanti: ID dan jurang sahaja, tiada nama, tiada ringgit.', 'Waits for harvesting pay in the piece rate form (Part B). On paper it will be ID and gap only: no names, no ringgit.') + '</p>' + tgt(a, ['HA', 'CPS', 'PR', 'MAN']);
  }
  function page5(a) {
    var o = a.fig;
    return sub('Kerja rawatan lawan program', 'Upkeep against the programme') + (o.jobsPlan.length ? tb([T('Kerja', 'Work'), T('Program Ha', 'Programme Ha'), T('Siap Ha', 'Done Ha'), '%', T('Bahan RM', 'Material RM')], o.jobsPlan.map(function (j) { return [esc(job(j.task)), f(j.plan, 2), f(j.did, 2), j.pct >= 100 ? grn(j.pct + '%') : !o.open && j.pct < 80 ? red(j.pct + '%') : j.pct + '%', bel()]; }), [T('Semua', 'All'), '', '', f(o.upkeep) + '%', '']) : '<p class="hint">' + T('Tiada program rawatan untuk bulan ini dalam E-Book.', 'No upkeep programme for this month in E-Book.') + '</p>') +
      sub('Baja, tahun ini ikut blok', 'Manuring this year, by block') + (o.man.length ? tb([T('Blok', 'Block'), T('Program Ha', 'Programme Ha'), T('Siap Ha', 'Done Ha'), T('Baki Ha', 'Left Ha'), T('Beg ditabur', 'Bags used')], o.man.map(function (x) { var l = x.plan - x.did; return [bn(x.b), f(x.plan, 2), f(x.did, 2), l > 0.05 ? red(f(l, 2)) : grn('0'), f(x.bags)]; })) : '<p class="hint">' + T('Tiada rekod.', 'No record.') + '</p>') + '<p class="hint">' + T('Program ditetapkan oleh HQ. Kos bahan menunggu bilik Belian & Stor.', 'The programme is set by HQ. Material cost waits for Purchase & Store.') + '</p>';
  }
  function page6(a) {
    var o = a.fig, av = a.targets.AVAIL, S = { due: T('Lewat', 'Late'), soon: T('Hampir', 'Nearly due'), wait: T('Tunggu Liew', 'With Liew'), none: T('Tepat masa', 'On time') }, K = { lorry: ['Lori', 'Lorry'], tractor: ['Traktor', 'Tractor'], backhoe: ['Backhoe', 'Backhoe'], excavator: ['Excavator', 'Excavator'] };
    if (!o.mach.length) return '<p class="hint">' + T('Tiada rekod hari jentera bulan ini. Ia datang dari chit pagi, di ladang yang Jentera sudah dibuka.', 'No machine day this month. It comes from the morning chit, at estates where Jentera is switched on.') + '</p>' + tgt(a, ['AVAIL', 'USE']);
    return tb([T('Jentera', 'Vehicle'), T('Hari kerja', 'Days worked'), T('Hari rosak', 'Days down'), T('Sedia guna', 'Available'), T('Diguna', 'Used'), T('Jam / hari', 'Hours / day'), T('Rosak (kali)', 'Breakdowns'), T('Servis', 'Service')], o.mach.map(function (x) {
      return [esc(x.reg) + '<small>' + esc(K[x.kind] ? T(K[x.kind][0], K[x.kind][1]) : x.kind) + '</small>', x.w, x.b ? red(x.b) : '0', av && x.avail < av.v ? red(x.avail + '%') : x.avail + '%', x.use == null ? '—' : x.use + '%', x.hrs && x.w ? f(x.hrs / x.w, 1) : '—', x.again ? red(x.runs + T(' · ulang', ' · again')) : x.runs, x.svc === 'due' ? red(S.due) : S[x.svc] || '—'];
    }), [T('Semua', 'All'), '', '', (o.avail == null ? '—' : o.avail + '%'), o.use == null ? '—' : o.use + '%', '', '', '']) + '<p class="hint">' + T('Sedia guna = hari tidak rosak. Diguna = jam kerja daripada 8 jam setiap hari yang sedia. Diesel dan kos baiki: belum.', 'Available = days not broken down. Used = hours worked out of 8 hours on each available day. Diesel and repair cost: not yet.') + '</p>' + tgt(a, ['AVAIL', 'USE']);
  }
  function page9() {
    var A = ALL[month]; if (!A) return '<p class="hint">' + (bad.all ? T('Tiada jawapan pejabat. Cuba bila ada isyarat.', 'No answer from the office. Try when there is signal.') : T('Memuat semua ladang…', 'Loading every estate…')) + '</p>';
    var R = [['pct', T('Hasil lawan bajet', 'Crop against budget'), 1, '%'], ['round', T('Pusingan (hari)', 'Round (days)'), -1, ''], ['upkeep', T('Rawatan siap', 'Upkeep done'), 1, '%'], ['attend', T('Hadir', 'Present'), 1, '%'], ['avail', T('Jentera sedia guna', 'Vehicles available'), 1, '%'], ['use', T('Jentera diguna', 'Vehicles used'), 1, '%']];
    return tb([''].concat(A.list.map(function (e) { return esc(nm(e.e)); })), R.map(function (r) {
      var v = A.list.map(function (e) { return e[r[0]]; }), has = v.filter(function (x) { return x != null; }), w = has.length > 1 ? (r[2] > 0 ? Math.min : Math.max).apply(null, has) : null;
      return [r[1]].concat(v.map(function (x) { var s = x == null ? '—' : f(x, r[0] === 'round' ? 1 : 0) + r[3]; return x != null && x === w ? red(s) : s; }));
    }).concat([[T('Kedudukan', 'Rank')].concat(A.list.map(function (e) { return e.rank ? '<b>' + e.rank + '</b>' : '—'; }))])) + '<p class="hint">' + T('Paling lemah dalam setiap baris merah. Kedudukan ikut empat bahagian: hasil, kerja, pekerja, jentera. Ladang yang ada rekod kurang daripada tiga bahagian ditunjuk, tidak diberi kedudukan. Kedudukan mandor menunggu garis gaji.', 'The weakest in each row is red. Ranked on the four areas: crop, work, workers, vehicles. An estate with records in fewer than three areas is shown, not ranked. The mandor ranking waits for the wage line.') + '</p>';
  }
  var BODY = { 1: page1, 2: page2, 3: page3, 4: page4, 5: page5, 6: page6 };
  function body(a, p, print) {
    if (p === 7) return '<p class="hint">' + T('Menunggu bilik Belian & Stor. Sehingga itu muka ini ditaip seperti sekarang dan dilampirkan.', 'Waits for Purchase & Store. Until then this page is typed as today and attached.') + '</p>';
    if (p === 8) return '<p class="hint">' + T('Kerja durian Sugut belum masuk ke laporan ini.', 'Sugut\'s durian work is not in this report yet.') + '</p>';
    if (p === 9) return page9();
    return BODY[p](a, print) + (p > 1 ? wf(a, p, print) : '');
  }
  // ---------- forecast and targets ----------
  function fcMonth() { var t = EA.today(), n = mAdd(t.slice(0, 7), 1), d = new Date(n + '-01T00:00:00'); d.setDate(d.getDate() - 7); var from = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); return t >= from ? n : Number(t.slice(8, 10)) <= 5 ? t.slice(0, 7) : ''; }
  function fcHtml() {
    var m = fcMonth(); if (!m) return '<p class="hint" id="lk-fcno">' + T('Ramalan bulan depan dikunci dalam 7 hari terakhir bulan ini.', 'Next month\'s forecast is keyed in the last 7 days of this month.') + '</p>';
    var a = data(), had = a ? (a.month === m ? a.fc : mAdd(a.month, 1) === m ? a.fcNext : {}) : {}, q = {};
    (EA.local.get('ea.queue', []) || []).concat(EA.local.get('fh.lkbfc.' + ctx.estate + '.' + m, []).map(function (r) { return { tab: TAB, row: r, pr: practice() ? 1 : undefined }; })).forEach(function (it) { var r = it && it.row; if (r && it.tab === TAB && r.kind === 'forecast' && r.month === m && r.estate === ctx.estate && !!it.pr === practice()) q[String(r.form).slice(5)] = { v: Number(r.result), note: r.note }; });
    var how = F.how || (Object.keys(q)[0] && q[Object.keys(q)[0]].note) || (Object.keys(had)[0] && had[Object.keys(had)[0]].note) || '';
    return '<div class="card" id="lk-fc"><h2>' + T('Ramalan ', 'Forecast ') + mn(m) + '</h2><p class="hint">' + T('Satu angka MT setiap blok. Laporan depan tunjuk ramalan lawan sebenar.', 'One MT figure a block. The next report shows forecast against actual.') + '</p>' + blocks().map(function (b) { var x = q[b.block] || had[b.block], v = F.fc && F.fc[b.block] != null ? F.fc[b.block] : x ? x.v : ''; return '<label class="lk-fcr"><span>' + esc(bn(b.block)) + '<small>' + f(b.ha, 2) + ' Ha</small></span><input inputmode="decimal" data-fc="' + esc(b.block) + '" value="' + esc(v) + '" aria-label="MT ' + esc(bn(b.block)) + '"><b>MT</b></label>'; }).join('') +
      '<p><b>' + T('Bagaimana dapat angka ini?', 'How did you get it?') + '</b></p><div class="us-pills"><button type="button" data-how="tandan" aria-pressed="' + (how === 'tandan') + '">' + T('Kira tandan', 'Bunch count') + '</button><button type="button" data-how="anggaran" aria-pressed="' + (how === 'anggaran') + '">' + T('Anggaran saya', 'My estimate') + '</button></div><p class="msg" id="lk-err" role="alert">' + esc(err) + '</p><button type="button" class="btn btn-main" data-fcs="' + m + '">SAVE THE FORECAST<small>SIMPAN RAMALAN</small></button></div>';
  }
  function tgHtml(a) {
    if (!a.can.T.length) return '';
    return '<details class="card" id="lk-tg"' + (F.tg ? ' open' : '') + '><summary><b>' + T('Sasaran', 'Targets') + '</b></summary><p class="hint">' + T('Berkuat kuasa mulai ', 'In force from ') + mn(month) + T('. Muka laporan cetak siapa tetapkan dan bila.', '. The pages print who set it and when.') + '</p>' + a.can.T.map(function (k) { var t = a.targets[k]; return '<label class="lk-fcr"><span>' + T(TN[k][0], TN[k][1]) + (t ? '<small>' + esc(t.by) + ' · ' + dm(t.at) + '</small>' : '') + '</span><input inputmode="decimal" data-tg="' + k + '" value="' + esc(F.tgv && F.tgv[k] != null ? F.tgv[k] : t ? t.v : '') + '"></label>'; }).join('') + '<button type="button" class="btn btn-ghost" data-tgs="1">SAVE THE TARGETS<small>SIMPAN SASARAN</small></button></details>';
  }
  // ---------- the screen ----------
  function head(s) { return '<div class="room-top"><button type="button" class="back-btn" id="lk-back">‹ BACK<small>‹ BALIK</small></button><div class="grow"><h1>' + T('Laporan kemajuan', 'Progress report') + '</h1><span class="brand-sub">' + esc(nm(ctx.estate)) + s + '</span></div></div>'; }
  function html() {
    if (onlyForecast(ctx.user)) return head('') + fcHtml();
    var a0 = data(), k = key(ctx.estate, month), nav = '<div class="lk-nav"><button type="button" data-mv="-1" aria-label="' + T('Bulan sebelum', 'Month before') + '">‹</button><b>' + mn(month) + '</b><button type="button" data-mv="1" aria-label="' + T('Bulan selepas', 'Month after') + '"' + (month >= EA.today().slice(0, 7) ? ' disabled' : '') + '>›</button></div>';
    var sw = '<div class="lk-seg"><button type="button" data-st="n" aria-pressed="' + (style === 'n') + '">' + '<b>' + T('Gaya baharu', 'New style') + '</b><small>' + T('Titik lemah dan arah', 'Weak points and direction') + '</small></button><button type="button" data-st="o" aria-pressed="' + (style === 'o') + '">' + '<b>' + T('Gaya lama', 'Old style') + '</b><small>' + T('19 muka seperti Excel', '19 pages as in Excel') + '</small></button></div>';
    if (style === 'o') return head('') + sw + '<div class="card"><p>' + T('19 muka gaya lama belum siap dalam E-Book. Guna fail Excel sekarang sehingga ia siap.', 'The 19 old pages are not ready in E-Book yet. Use today\'s Excel file until they are.') + '</p></div>';
    if (!a0) return head('') + sw + nav + '<p class="hint" id="lk-wait">' + (bad[k] === 'old' ? T('Pejabat belum ada laporan kemajuan. Pemilik perlu kemas kini skrip pejabat.', 'The office has no progress report yet. The Owner must update the office script.') : bad[k] ? T('Tiada jawapan pejabat. Cuba bila ada isyarat.', 'No answer from the office. Try when there is signal.') : T('Sedang tanya pejabat…', 'Asking the office…')) + '</p>';
    var a = shown(a0), t = a0.tick['P' + pg], u = ctx.user, n = [1, 2, 3, 4, 5, 6].filter(function (p) { return a0.tick['P' + p]; }).length, seesK = u.role === 'Owner' || u.role === 'HQ' || u.role === 'Manager' || practice();
    var h = head(' · ' + T('perlu sampai SDK 8/', 'due at SDK 8/') + Number(mAdd(month, 1).slice(5))) + sw + nav + (a0.demo ? '<p class="warn">' + T('LATIHAN: angka contoh.', 'PRACTICE: made-up figures.') + '</p>' : '');
    if (a0.approved) h += '<div class="lk-ok"><b>✓ ' + T('Diluluskan', 'Approved') + ' · ' + T('versi ', 'version ') + a0.ver + '</b> ' + esc(a0.approved.by) + ' · ' + dm(a0.approved.at) + '</div>' + (a0.changed && a0.changed.length ? '<div class="lk-wk"><b>' + T('Rekod berubah selepas lulus: ', 'Records changed after approval: ') + a0.changed.length + T(' angka', a0.changed.length === 1 ? ' figure' : ' figures') + '</b><small>' + a0.changed.map(function (c) { return KN(c[0]) + ' ' + f(c[1], 1) + ' → ' + f(c[2], 1); }).join(' · ') + '</small></div>' : '') +
      '<button type="button" class="btn btn-ghost" data-live="1">' + (live ? 'THE APPROVED FIGURES<small>ANGKA YANG DILULUSKAN</small>' : 'TODAY\'S FIGURES<small>ANGKA TERKINI</small>') + '</button>';
    h += '<div class="lk-pgs" role="group" aria-label="' + T('Muka', 'Pages') + '">' + PG.filter(function (p) { return p[0] !== 9 || seesK; }).map(function (p) { var x = a0.tick['P' + p[0]]; return '<button type="button" data-pg="' + p[0] + '" aria-pressed="' + (p[0] === pg) + '" class="' + (p[0] > 6 && p[0] < 9 ? 'n' : a.weak[p[0]] ? 'w' : 'f') + '"><b>' + (p[0] === 9 ? 'K' : p[0]) + (x ? x.r === 'same' ? ' ✓' : ' ✗' : '') + '</b><small>' + T(p[1], p[2]) + '</small></button>'; }).join('') + '</div>';
    h += '<section class="card lk-pg"><h2>' + (pg === 9 ? T('Kumpulan · semua ladang', 'All estates') : pg + ' · ' + T(PG[pg - 1][1], PG[pg - 1][2])) + '</h2>' + body(a, pg, false) + '</section>';
    if (pg <= 6) {
      if (t) h += '<p class="' + (t.r === 'same' ? 'lk-g' : 'lk-r') + '">' + (t.r === 'same' ? T('✓ Angka sama dengan Excel', '✓ Figures match Excel') : T('✗ Beza dengan Excel: ', '✗ Different from Excel: ') + esc(t.note)) + ' · ' + esc(t.by) + ' ' + dm(t.at) + '</p>';
      if (a0.can.tick && !frozen(a0)) h += edit === 'X' ? '<div class="card lk-form"><label>' + T('Apa yang beza?', 'What is different?') + '<textarea id="lk-x" rows="2" maxlength="200">' + esc(F.x || '') + '</textarea></label><p class="msg" id="lk-err" role="alert">' + esc(err) + '</p><div class="actions"><button type="button" class="btn btn-ghost" data-cx="1">CANCEL<small>Batal</small></button><button type="button" class="btn btn-main" data-xs="1">SAVE<small>SIMPAN</small></button></div></div>' :
        '<div class="lk-two"><button type="button" class="btn btn-ghost" data-same="1" aria-pressed="' + !!(t && t.r === 'same') + '">SAME AS EXCEL<small>ANGKA SAMA DENGAN EXCEL</small></button><button type="button" class="btn btn-ghost" data-ed="X" aria-pressed="' + !!(t && t.r === 'diff') + '">DIFFERENT<small>BEZA</small></button></div>';
    }
    if (a0.can.mgr && (!a0.approved || (a0.changed && a0.changed.length))) h += '<div class="card"><p class="hint">' + n + ' / 6 ' + T('muka disemak', 'pages checked') + (a0.gap ? ' · ' + T(ERR[a0.gap][0], ERR[a0.gap][1]) : '') + '</p>' + (edit ? '' : '<p class="msg" id="lk-aerr" role="alert">' + esc(err) + '</p>') + '<button type="button" class="btn btn-main" data-lulus="1"' + (a0.gap || acting ? ' disabled' : '') + '>' + (a0.approved ? 'APPROVE THE NEW VERSION<small>LULUS VERSI BARU</small>' : 'APPROVE AND SEND<small>LULUS DAN HANTAR</small>') + '</button></div>';
    h += '<button type="button" class="btn btn-ghost" id="lk-print">PRINT<small>CETAK</small></button>';
    if (a0.can.fc) h += fcHtml();
    return h + tgHtml(a0) + '<p class="hint">' + T('Dari pejabat ', 'From the office ') + esc(String(a0.at || '').slice(11)) + '</p>';
  }
  function KN(k) { var N = { mt: ['Hasil MT', 'Crop MT'], bud: ['Bajet', 'Budget'], round: ['Pusingan', 'Round'], upkeep: ['Rawatan %', 'Upkeep %'], attend: ['Hadir %', 'Present %'], gang: ['Penuai sehari', 'Harvesters a day'], need: ['Penuai perlu', 'Harvesters needed'], mtmd: ['MT seorang', 'MT a man'], avail: ['Sedia guna %', 'Available %'], use: ['Diguna %', 'Used %'], rej: ['Ditolak %', 'Rejected %'], ly: ['Tahun lepas', 'Last year'] }[k] || [k, k]; return T(N[0], N[1]); }
  function print(a0) {
    var a = shown(a0), e = (EA.lists.estates || []).find(function (x) { return x.code === ctx.estate; }) || {}, ps = [1, 2, 3, 4, 5, 6];
    EA.ui.printDoc(ps.map(function (p, i) {
      return '<section class="pr-pg lk-prn"><div class="pr-hd"><div><h1>' + esc(e.company || '') + ' · ' + esc(nm(ctx.estate)) + '</h1><span class="s"><b>' + T('LAPORAN KEMAJUAN BULANAN', 'MONTHLY PROGRESS REPORT') + ' · ' + esc(mn(a.month).toUpperCase()) + '</b> · ' + p + ' · ' + T(PG[p - 1][1], PG[p - 1][2]) + '</span></div><div class="r">' + (a.demo ? '<b>LATIHAN</b><br>' : '') + (a0.approved && !live ? T('Diluluskan, versi ', 'Approved, version ') + a0.ver : '<b>' + T('DRAF', 'DRAFT') + '</b>') + '<br>' + T('Muka ', 'Page ') + (i + 1) + ' / ' + ps.length + '</div></div><div class="lk-pb">' + body(a, p, true).replace(/<button[^>]*class="lk-wk lk-go"[^>]*>/g, '<div class="lk-wk">').replace(/<\/button>/g, '</div>') + '</div>' +
        (i === ps.length - 1 ? '<div class="pr-sig"><div>' + T('Disemak: Kerani', 'Checked: Clerk') + '<br>' + esc(((a.tick || {}).P1 || {}).by || '') + '</div><div>' + T('Diluluskan: Pengurus', 'Approved: Manager') + '<br>' + (a0.approved && !live ? esc(a0.approved.by) + ' · E-Book ' + dm(a0.approved.at) : '') + '</div><div>' + T('Diterima: HQ', 'Received: HQ') + '<br></div></div>' : '') + '<p class="note">' + T('Diisi dari rekod E-Book. "belum" = E-Book belum ada rekodnya. Dicetak ', 'Filled from E-Book\'s records. "not yet" = E-Book does not hold it yet. Printed ') + esc(EA.today()) + ' · E-Book ' + esc(EA.RELEASE || '') + '</p></section>';
    }).join(''), 'Laporan_Kemajuan_' + ctx.estate + '_' + month);
  }
  function save(fields, m) {
    var row = EA.save(TAB, 'FH', ctx.estate, Object.assign({ month: m || month, note: '' }, fields)), a = EA.local.get(key(ctx.estate, month), null);
    if (a && a.fig) { lay(a, row, EA.currentUser() || {}); EA.local.set(key(ctx.estate, month), a); }
    askedAt[key(ctx.estate, month)] = Date.now(); return row;
  }
  function sent() { setTimeout(async function () { try { if (EA.send) await EA.send(); } catch (e) {} ask(); }, 60); }
  function typing() { return !!(edit || (el && el.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName))); }
  async function ask() {
    var k = key(ctx.estate, month), est = ctx.estate, m = month; if (busyKey === k) return; busyKey = k; askedAt[k] = Date.now();
    var j = null; try { j = await EA.askFull('lkb', { estate: est, month: m }); } catch (e) {}
    busyKey = ''; if (j && j.ok && j.fig) { bad[k] = ''; EA.local.set(k, j); } else bad[k] = j && /unknown_action|bad_action/.test(String(j.error)) ? 'old' : 'no';
    if (here() && !typing()) draw();
  }
  async function askAll() {
    var m = month; if (ALL[m] || busyKey === 'all') return; busyKey = 'all'; bad.all = ''; var j = null; try { j = await EA.askFull('lkbAll', { estate: ctx.estate, month: m }); } catch (e) {} busyKey = '';
    if (j && j.ok) ALL[m] = j; else bad.all = 1; if (here() && pg === 9) draw();
  }
  function here() { return el && document.body.contains(el) && location.hash.indexOf('progress') > 0; }
  function keep() { var q = function (s) { return el.querySelector(s); }; if (q('#lk-t')) { F.t = q('#lk-t').value; F.r = q('#lk-r').value; F.w = q('#lk-w').value; F.d = q('#lk-d').value; } if (q('#lk-c')) F.c = q('#lk-c').value; if (q('#lk-x')) F.x = q('#lk-x').value;
    el.querySelectorAll('[data-fc]').forEach(function (i) { F.fc = F.fc || {}; F.fc[i.dataset.fc] = i.value; }); if (q('#lk-tg')) { F.tg = q('#lk-tg').open; el.querySelectorAll('[data-tg]').forEach(function (i) { F.tgv = F.tgv || {}; F.tgv[i.dataset.tg] = i.value; }); } }
  function fail(e) { keep(); err = ERR[e] ? T(ERR[e][0], ERR[e][1]) : T('Pejabat menolak: ', 'Office refused: ') + e; draw(); }
  function draw() { el.innerHTML = '<div class="lk">' + html() + '</div>'; wire(); }
  function wire() {
    el.querySelector('#lk-back').onclick = function () { location.hash = ''; };
    var pb = el.querySelector('#lk-print'); if (pb) pb.onclick = function () { var a = data(); if (a) print(a); };
    el.onclick = function (ev) {
      var b = ev.target.closest('button'); if (!b || b.id === 'lk-back' || b.id === 'lk-print' || !el.contains(b)) return; var g = b.dataset;
      if (g.st) { style = g.st; return draw(); }
      if (g.mv) { month = mAdd(month, Number(g.mv)); edit = ''; F = {}; err = ''; live = false; return draw(); }
      if (g.pg) { pg = Number(g.pg); edit = ''; F = {}; err = ''; draw(); if (pg === 9) askAll(); return; }
      if (g.live) { live = !live; return draw(); }
      if (g.ed) { edit = g.ed; F = {}; err = ''; draw(); var fx = el.querySelector('.lk-form textarea'); if (fx) fx.focus(); return; }
      if (g.cx) { edit = ''; F = {}; err = ''; return draw(); }
      keep(); err = '';
      if (g.fs) {
        if (!String(F.t).trim() || !F.w || !F.d) return fail('lk_focus'); if (!/\d/.test(F.r)) return fail('lk_target');
        save({ form: 'LK|K' + g.fs, kind: 'focus', note: F.t.trim(), result: F.r.trim(), who: F.w, due: F.d }); edit = ''; F = {}; draw(); return sent();
      }
      if (g.cs) { if (!String(F.c).trim()) return fail('lk_comment'); save({ form: 'LK', kind: 'comment', note: F.c.trim(), result: 'yes' }); edit = ''; F = {}; draw(); return sent(); }
      if (g.xs) { if (!String(F.x).trim()) return fail('lk_note'); save({ form: 'LK|P' + pg, kind: 'tick', result: 'diff', note: F.x.trim() }); edit = ''; F = {}; draw(); return sent(); }
      if (g.same) { var a1 = data(), t1 = a1.tick['P' + pg]; save({ form: 'LK|P' + pg, kind: 'tick', result: t1 && t1.r === 'same' ? 'none' : 'same' }); draw(); return sent(); }
      if (g.jm || g.jn) { save({ form: 'LK|J' + (g.jm || g.jn), kind: 'promise', result: g.jm ? 'met' : 'not' }); draw(); return sent(); }
      if (g.how) { F.how = g.how; return draw(); }
      if (g.fcs) {
        var how = F.how || (el.querySelector('[data-how][aria-pressed="true"]') || { dataset: {} }).dataset.how, vs = Object.keys(F.fc || {}).filter(function (k) { return String(F.fc[k]).trim() !== ''; });
        if (!how || !vs.length || vs.some(function (k) { return !(Number(F.fc[k]) > 0); })) return fail('lk_forecast');
        var ck = 'fh.lkbfc.' + ctx.estate + '.' + g.fcs, kept = EA.local.get(ck, []); vs.forEach(function (k) { kept.push(save({ form: 'LK|F|' + k, kind: 'forecast', result: Number(F.fc[k]), note: how }, g.fcs)); }); EA.local.set(ck, kept.slice(-80));
        F = {}; draw(); EA.ui.toast(T('Ramalan disimpan', 'Forecast saved')); return sent();
      }
      if (g.tgs) {
        var a2 = data(), n2 = 0; Object.keys(F.tgv || {}).forEach(function (k) { var v = Number(F.tgv[k]), t = a2.targets[k]; if (!(v > 0) || (t && t.v === v)) return; save({ form: 'LK|T|' + k, kind: 'target', result: v }); n2++; });
        F = { tg: true }; draw(); if (n2) { EA.ui.toast(T('Sasaran disimpan', 'Targets saved')); sent(); } return;
      }
      if (g.lulus) {
        acting = true; b.disabled = true;
        (async function () {
          var j = null; try { if (EA.send) await EA.send(); j = await EA.askFull('lkbApprove', { estate: ctx.estate, month: month }); } catch (e) {}
          acting = false; if (!j || !j.ok) return fail((j && j.error) || 'busy');
          EA.local.set(key(ctx.estate, month), j); live = false; draw(); EA.ui.toast(T('Diluluskan · HQ nampak laporan ini', 'Approved · HQ sees the report'));
        })();
      }
    };
    var k = key(ctx.estate, month); if (style === 'n' && !askedAt[k] || (style === 'n' && Date.now() - askedAt[k] > 60000)) ask();
  }
  EA.fh.progress = {
    on: function (est) { return !!(EA.baru && EA.baru('kemajuan', est)); },
    render: function (box, c) { var same = ctx && ctx.estate === c.estate && el === box && el.querySelector('.lk'); if (same && typing()) return; el = box; if (!ctx || ctx.estate !== c.estate) { month = ''; pg = 1; edit = ''; F = {}; } ctx = c; if (!month) month = mAdd(EA.today().slice(0, 7), -1); draw(); },
    reset: function () { month = ''; pg = 1; edit = ''; F = {}; err = ''; askedAt = {}; ALL = {}; style = 'n'; live = false; }
  };
})();
