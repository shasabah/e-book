// Field & Harvest: Rekod › Penghantaran bulan · the month's deliveries by block. Brief_Tiket_Dulu_DN_Kemudian v1.0, Part D,
// signed by YC Lee 23 Dec 2026, 11:14 am ("Like Wawa format. By area and with block"); sample "ticket first, DN later,
// delivery by block". HQ's paper "FFB delivery for the month": one line per mill ticket, with the BLOCK (MT) columns filled.
// - It only shows. Every number comes from the office (hantar_ in server/core.gs); nothing is keyed or saved here.
// - Sugut has one group of blocks; the Paitan group one for each area, each with its own blocks (EA.lists.areasOf).
// - Tonnes that cannot be put on a block (no DN yet, old tickets) stand in their own column, so the blocks always add up.
// - Estimated reject MT = rejected bunches × the month's bunch weight of that area, as on HQ's sheet.
// For the clerk, the manager, HQ and the Owner, at Sugut and Paitan (the brief leaves Meliau and Kawananan for later).
// Behind Ciri baru "Penghantaran bulan" (hantar).
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var ESTATES = ['SSGT', 'PTAN'], busyKey = '', askedAt = {}, bad = {};
  var CO_NAME = { SPLT: 'S.H.A. HUP AIK PLANTATION SDN BHD', PJSB: 'PELITA JUJUR SDN BHD' };
  function esc(s) { return EA.ui.esc(s); }
  function key(e, m) { return 'fh.hantar.' + e + '.' + m; }
  function f2(n) { return (Math.round((Number(n) || 0) * 100 + 1e-6) / 100).toFixed(2); }
  function n0(n) { return Math.round(Number(n) || 0).toLocaleString('en'); }
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function monthEn(m) { return 'January February March April May June July August September October November December'.split(' ')[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(0, 4); }
  function may(u, est) { return !!u && /^(Owner|HQ|Clerk|Manager)$/.test(u.role) && ESTATES.indexOf(est) >= 0 && !!(EA.baru && EA.baru('hantar', est)); }
  function mill(x) { return String(x || '').replace(/^.*\(([^)]+)\)\s*$/, '$1'); }

  // The office's answer worked into the sheet: the lines, the columns, the totals.
  function sheet(estate, a) {
    var areas = (EA.lists.areasOf ? EA.lists.areasOf(estate) : []).map(function (x) { return { co: x.company, name: x.name, blocks: x.blocks.slice() }; });
    var known = {}, abw = {}, S = { areas: areas, rows: [], tot: {}, none: 0, mt: 0, rmt: 0, ur: 0, emp: 0, rott: 0, wait: 0, late: 0, target: 0 };
    areas.forEach(function (x) { x.mt = 0; x.blocks.forEach(function (b) { known[b] = x; S.tot[b] = 0; }); });
    a.tickets.forEach(function (t) { if (!(t.bunches > 0) || !(t.nett > 0)) return; var o = abw[t.co] || (abw[t.co] = { b: 0, mt: 0 }); o.b += t.bunches; o.mt += t.nett; });
    function kg(co) { return abw[co] ? abw[co].mt * 1000 / abw[co].b : 0; }
    var run = 0, rrun = 0;
    a.tickets.forEach(function (t) {
      var rej = t.ur + t.emp + t.rott, on = 0, by = {}, k = kg(t.co);
      Object.keys(t.blocks).forEach(function (b) { if (!known[b]) return; by[b] = t.blocks[b]; on += t.blocks[b]; S.tot[b] = r3(S.tot[b] + t.blocks[b]); known[b].mt = r3(known[b].mt + t.blocks[b]); });
      var none = r3(t.nett - on); if (Math.abs(none) < 0.005) none = 0;
      run = r3(run + t.nett); rrun += rej;
      var rm = t.rmt || (rej && k ? rej * k / 1000 : 0);
      S.rows.push({ t: t, by: by, none: none, run: run, rej: rej, rrun: rrun, rmt: rm, rno: !!rej && !rm });
      S.none = r3(S.none + none); S.rmt += rm; S.ur += t.ur; S.emp += t.emp; S.rott += t.rott; if (t.wait) S.wait++; if (t.late) S.late++;
    });
    S.mt = run; S.hasNone = S.rows.some(function (x) { return x.none; });
    areas.forEach(function (x) { x.abw = kg(x.co); x.target = (a.target || {})[x.co] || 0; S.target += x.target; });
    return S;
  }
  function blockName(S, b) { return S.areas.length > 1 ? b : String(b).replace(/^0+(?=\d)/, ''); }
  function each(S, fn) { return S.areas.map(function (x) { return x.blocks.map(function (b, i) { return fn(b, x, i); }).join(''); }).join(''); }
  // One table for the screen and for the paper. On paper the headings are the ones on HQ's sheet.
  function table(S, paper, style) {
    var T = paper ? function (bm, en) { return en; } : EA.t, one = S.areas.length === 1, nB = S.areas.reduce(function (n, x) { return n + x.blocks.length; }, 0);
    function th(x) { return '<th rowspan="2">' + x + '</th>'; }
    var h = '<table class="hb-t"' + (style ? ' style="' + style + '"' : '') + '><thead><tr>' + (paper ? th('No') : '') + '<th rowspan="2" class="nm">' + T('No. tiket', 'Ticket No.') + '</th>' + th(T('Tarikh', 'Date')) + th(T('Masa', 'Time')) + th(T('Pusat', 'Collect Centre')) + th('DO No.') + th(T('No. lori', 'Lorry No.')) + th(T('Pemandu', 'Driver')) +
      th(T('Berat 1 (MT)', '1st Weight (MT)')) + th(T('Berat 2 (MT)', '2nd Weight (MT)')) + th(T('Bersih (MT)', 'Nett Weight (MT)')) + th(T('Hingga kini (MT)', 'Todate Tonnage (MT)')) + th(T('Anggaran tolak (MT)', 'Esti Reject (MT)')) +
      '<th colspan="5">' + T('Ditolak · tandan', 'Rejection · Bunches') + '</th>' +
      S.areas.map(function (x) { return '<th class="bk bl" colspan="' + x.blocks.length + '">' + (one ? T('BLOK (MT)', 'BLOCK (MT)') : esc(x.name) + ' (MT)') + '</th>'; }).join('') + (S.hasNone ? '<th rowspan="2" class="nb bl">' + T('Tiada blok (MT)', 'No block (MT)') + '</th>' : '') + '</tr><tr>' +
      '<th>UR</th><th>EMP</th><th>ROTT</th><th>' + T('Jumlah', 'Total Reject') + '</th><th>' + T('Hingga kini', 'Todate Reject') + '</th>' + each(S, function (b, x, i) { return '<th class="bk' + (i ? '' : ' bl') + '">' + esc(blockName(S, b)) + '</th>'; }) + '</tr></thead><tbody>';
    function z(n) { return n ? n0(n) : '-'; }
    S.rows.forEach(function (r, i) {
      var t = r.t, d = t.date;
      h += '<tr' + (t.wait ? ' class="w"' : '') + '>' + (paper ? '<td>' + (i + 1) + '</td>' : '') + '<td class="nm">' + esc(t.no) + '</td><td>' + d.slice(8, 10) + (paper ? '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : '/' + d.slice(5, 7)) + '</td><td>' + esc(t.time || '-') + '</td><td>' + esc(mill(t.mill) || '-') + '</td>' +
        '<td>' + esc(t.dn || '-') + (t.wait ? ' <i class="hb-w">' + T('menunggu DN', 'waiting for DN') + '</i>' : t.late ? ' <i class="hb-l">' + T('lewat', 'late') + '</i>' : '') + '</td><td>' + esc(t.lorry || '-') + '</td><td>' + esc(t.driver || '-') + '</td>' +
        '<td>' + (t.w1 ? f2(t.w1 / 1000) : '-') + '</td><td>' + (t.w2 ? f2(t.w2 / 1000) : '-') + '</td><td><b>' + f2(t.nett) + '</b></td><td><b>' + f2(r.run) + '</b></td><td>' + (r.rmt ? f2(r.rmt) : r.rno ? '?' : '-') + '</td>' +
        '<td>' + z(t.ur) + '</td><td>' + z(t.emp) + '</td><td>' + z(t.rott) + '</td><td><b>' + z(r.rej) + '</b></td><td><b>' + z(r.rrun) + '</b></td>' +
        each(S, function (b, x, k) { return '<td class="bk' + (k ? '' : ' bl') + '">' + (r.by[b] ? f2(r.by[b]) : '') + '</td>'; }) + (S.hasNone ? '<td class="nb bl">' + (r.none ? f2(r.none) : '') + '</td>' : '') + '</tr>';
    });
    // Before "net weight" there are 9 columns on the screen and 10 on paper (its line number).
    function lead(x) { return paper ? '<td class="nm" colspan="10">' + x + '</td>' : '<td class="nm">' + x + '</td><td colspan="8"></td>'; }
    var rej = S.ur + S.emp + S.rott;
    h += '</tbody><tfoot><tr class="tot">' + lead(T('Jumlah', 'Total')) + '<td>' + f2(S.mt) + '</td><td></td><td>' + (S.rmt ? f2(S.rmt) : '-') + '</td><td>' + z(S.ur) + '</td><td>' + z(S.emp) + '</td><td>' + z(S.rott) + '</td><td>' + z(rej) + '</td><td></td>' +
      each(S, function (b, x, i) { return '<td class="bk' + (i ? '' : ' bl') + '">' + f2(S.tot[b]) + '</td>'; }) + (S.hasNone ? '<td class="nb bl">' + f2(S.none) + '</td>' : '') + '</tr>' +
      '<tr class="sh">' + lead(T('Bahagian blok', 'Share by block')) + '<td colspan="8"></td>' + each(S, function (b, x, i) { return '<td class="bk' + (i ? '' : ' bl') + '">' + pct(S.tot[b], S.mt) + '</td>'; }) + (S.hasNone ? '<td class="nb bl">' + pct(S.none, S.mt) + '</td>' : '') + '</tr>' +
      (one ? '' : '<tr class="tot">' + lead(T('Jumlah kawasan', 'Total by area')) + '<td colspan="8"></td>' + S.areas.map(function (x) { return '<td class="bk bl" colspan="' + x.blocks.length + '">' + f2(x.mt) + ' · ' + pct(x.mt, S.mt) + '</td>'; }).join('') + (S.hasNone ? '<td class="nb bl"></td>' : '') + '</tr>') + '</tfoot></table>';
    return nB ? h : '';
  }
  function pct(x, y) { return y ? Math.round(x / y * 100) + '%' : '0%'; }

  function html(estate, month, user) {
    if (!may(user, estate)) return '';
    var a = EA.local.get(key(estate, month), null), k = key(estate, month);
    if (!a || !a.tickets) return '<p class="hint" id="hb-wait">' + (bad[k] === 'old' ? EA.t('Pejabat belum ada helaian ini. Pemilik perlu kemas kini skrip pejabat.', 'The office does not have this sheet yet. The Owner must update the office script.') :
      bad[k] ? EA.t('Tiada jawapan pejabat. Cuba bila ada isyarat.', 'No answer from the office. Try when there is signal.') : EA.t('Sedang tanya pejabat…', 'Asking the office…')) + '</p>';
    if (!a.tickets.length) return '<p class="hint">' + EA.t('Tiada tiket kilang bulan ini.', 'No mill tickets this month.') + '</p>';
    var S = sheet(estate, a), max = 0; S.areas.forEach(function (x) { x.blocks.forEach(function (b) { max = Math.max(max, S.tot[b]); }); });
    var h = '<div class="fm-sum"><div><b>' + f2(S.mt) + '</b><small>MT' + (S.target ? ' · ' + EA.t('sasaran ', 'target ') + n0(S.target) + ' · ' + pct(S.mt, S.target) : '') + '</small></div><div><b>' + S.rows.length + '</b><small>' + EA.t('tiket', 'tickets') + '</small></div>' +
      '<div><b>' + n0(S.ur + S.emp + S.rott) + '</b><small>' + EA.t('tandan ditolak', 'rejected bunches') + '</small></div>' + (S.wait ? '<div class="no"><b>' + S.wait + '</b><small>' + EA.t('menunggu DN', 'waiting for DN') + '</small></div>' : '') + '</div>';
    h += '<div class="card rk-card hb-bl"><h2>' + EA.t('Tan ikut blok', 'Tonnes by block') + '</h2>' + S.areas.map(function (x) {
      return (S.areas.length > 1 ? '<p class="hb-ar"><b>' + esc(x.name) + '</b><span>' + f2(x.mt) + ' MT</span></p>' : '') + x.blocks.map(function (b) {
        return '<div class="hb-r"><span>' + esc(b) + '</span><i><u style="width:' + (max ? Math.round(S.tot[b] / max * 100) : 0) + '%"></u></i><b>' + f2(S.tot[b]) + '</b><small>' + pct(S.tot[b], S.mt) + '</small></div>'; }).join('');
    }).join('') + (S.hasNone ? '<p class="hb-no">' + EA.t('Tiada blok: ', 'No block: ') + '<b>' + f2(S.none) + ' MT</b> · ' + (S.wait ? EA.t('tiket menunggu DN, atau tiket lama tanpa DN.', 'tickets waiting for their DN, or old tickets with no DN.') : EA.t('tiket tanpa DN dalam E-Book.', 'tickets with no DN in E-Book.')) + '</p>' : '') + '</div>';
    h += '<div class="hb-grid" tabindex="0" role="region" aria-label="' + EA.t('Jadual tiket bulan ini', 'This month\'s ticket table') + '">' + table(S, false) + '</div>' +
      '<button type="button" class="rk-print" id="hb-print"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg><span>PRINT<small>CETAK</small></span></button>';
    return h + '<p class="hint">' + EA.t('↔ Leret jadual. Berat dan tandan ditolak dari tiket dan gred Kerani. Tan blok = berat bersih dikongsi ikut tandan pada DN. "lewat" = DN diisi selepas hari lori. ', '↔ Swipe the table. Weights and rejects are from the clerk\'s ticket and grading. Block tonnes = the net weight shared by the bunches on the DN. "late" = DN keyed after its lorry day. ') +
      EA.t('Dari pejabat ', 'From the office ') + esc(a.at || '') + (bad[k] ? EA.t(' · tiada isyarat, salinan terakhir', ' · no signal, the last copy') : '') + '</p>';
  }
  // The paper: one A4 landscape page, however many lorries: the lines get lower and the letters smaller as the month fills.
  function print(estate, month, a) {
    var S = sheet(estate, a), e = (EA.lists.estate && EA.lists.estate(estate)) || {}, one = S.areas.length === 1, n = S.rows.length;
    var rh = Math.max(7.5, Math.min(17, 470 / (n + 3))), fs = Math.max(5.6, Math.min(9.2, rh * 0.68)); if (!one) fs = Math.min(fs, 7.4);
    var meta = S.areas.map(function (x) { return '<span>' + (one ? '' : '<b>' + esc(x.name) + '</b> ') + 'Target <b>' + (x.target ? n0(x.target) : '-') + '</b> · ABW <b>' + (x.abw ? f2(x.abw) : '-') + '</b></span>'; }).join('');
    var u = EA.currentUser && EA.currentUser();
    EA.ui.printDoc('<section class="pr-pg hb-pr"><div class="pr-hd"><div><h1>' + esc(one ? CO_NAME[e.company] || e.company || '' : S.areas.map(function (x) { return x.name + ' (' + x.co + ')'; }).join(' · ')) + '</h1><span class="s"><b>FFB DELIVERY FOR THE MONTH OF ' + esc(monthEn(month).toUpperCase()) + '</b> · Estate: <b>' + esc((e.company || '') + '.' + estate) + '</b></span></div>' +
      '<div class="r">E-Book ' + esc(EA.RELEASE || '') + ' · ' + EA.t('Dicetak ', 'Printed ') + esc(EA.today()) + (u ? EA.t(' oleh ', ' by ') + esc(u.name || '') : '') + '<br>' + EA.t('Data pejabat ', 'Office data ') + esc(a.at || '') + (EA.practice && EA.practice() ? '<br><b>LATIHAN</b>' : '') + '</div></div>' +
      '<p class="hb-meta">' + meta + '</p>' + table(S, true, '--rh:' + rh.toFixed(1) + 'px;--fs:' + fs.toFixed(1) + 'px') +
      '<div class="pr-sig"><div>' + EA.t('Disediakan · Prepared by', 'Prepared by · Disediakan') + '<br><b>' + EA.t('Kerani', 'Clerk') + '</b></div><div>' + EA.t('Disemak · Checked by', 'Checked by · Disemak') + '<br><b>' + EA.t('Ibu Pejabat', 'HQ') + '</b></div><div>' + EA.t('Dilihat · Seen by', 'Seen by · Dilihat') + '<br><b>' + EA.t('Pengurus', 'Manager') + '</b></div></div>' +
      '<p class="note">' + EA.t('BLOCK = berat bersih setiap tiket, dikongsi ikut tandan pada DN. Esti Reject = tandan ditolak × ABW bulan ini. "late" = DN diisi selepas hari lori.', 'BLOCK = each ticket\'s net weight, shared by the bunches on its DN. Esti Reject = rejected bunches × this month\'s ABW. "late" = DN keyed after its lorry day.') +
      (S.wait ? ' <b>' + S.wait + EA.t(' tiket menunggu DN: tan ikut blok belum lengkap.', ' tickets waiting for their DN: the block tonnes are not complete.') + '</b>' : '') + '</p></section>', 'Penghantaran_' + estate + '_' + month);
  }
  async function ask(estate, month, redraw) {
    var k = key(estate, month); if (busyKey === k) return; busyKey = k; askedAt[k] = Date.now();
    var j = null; try { j = await EA.askFull('hantar', { estate: estate, month: month }); } catch (e) {}
    busyKey = '';
    if (j && j.ok && j.tickets) { bad[k] = ''; EA.local.set(k, { at: j.at, tickets: j.tickets, target: j.target || {} }); }
    else bad[k] = j && /unknown_action|bad_action/.test(String(j.error)) ? 'old' : 'no';
    redraw();
  }
  function wire(box, ctx, month, redraw) {
    if (!box) return;
    var e = ctx.estate, k = key(e, month), pb = box.querySelector('#hb-print');
    if (pb) pb.onclick = function () { var a = EA.local.get(k, null); if (a && a.tickets) print(e, month, a); };
    if (!askedAt[k] || Date.now() - askedAt[k] > 45000) ask(e, month, redraw);
  }
  EA.fh.hantar = { may: may, html: html, wire: wire, sheet: sheet, reset: function () { askedAt = {}; } };
})();
