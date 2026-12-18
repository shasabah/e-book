// ---------------- office one-off: Sugut 2-15 Dec 2026 made equal to the estate's bunches book, lorries re-linked ----------------
// YC Lee, 17 Dec 2026 9:59 pm: "check again. if u can handle do not prolong this item". The estate's book (SPLT.SSGT FFB BUNCHES,
// Dec sheet) is the truth, as for November ("follow the estate spreadsheet as long as tonnage and bunches tally").
// Harvest lines (FH_WORK), each a new row, nothing erased (Rule 4):
//  - 2 Dec lot 1-9: 175 -> 142 (book).                          - 7 Dec lot 1-32, 80: removed (book: no harvest that day).
//  - 9 Dec lot 1-36 and 14 Dec lot 2-5: a second, identical 100-bunch line keyed in the same second: removed (book 210 / 126).
//  - New: 9 Dec block 01 lot 1-35, 50 (book; 1-35 is the one lot missing that day). 15 Dec block 02 lot 2-10, 10 (book; not on a lorry yet).
// Ramp (FH_COLLECT) follows the same four lots, and 1-35 is collected on 10 Dec with 1-33/1-34/1-36.
// Lorries: each carries only fruit harvested before its mill ticket (ticket times). DN 8548-8552 and 8554 get their lots again,
// each DN on its ticket's day; DN 8549 moves from 15 Dec (keyed) to 4 Dec. The tickets' bunches, ABW and the split by block
// and by harvester are rebuilt from the lots. Ticket 471607 (DN 8553, loaded 17 Dec) gets its missing block/harvester split.
// No names here (public repository). fixSugutDecBook() checks and counts; fixSugutDecBookWrite() writes. A second run adds nothing.
var SDB_P_ = 'FH-SSGT-P13-';
function sdbId_(x) { return SDB_P_ + x + (x.indexOf('-') < 0 ? '-e5sdt' : ''); }
var SDB_ = {
  replace: { '003402': [142, 'Buku ladang 2/12: 142 (E-Book 175). Sah YC Lee 17/12.'] },
  remove: { '003717': 'Buku ladang: tiada tuai 7/12. Sah YC Lee 17/12.',
            '003835': 'Baris berganda: sama dengan 003834 (dikunci saat yang sama). Buku ladang 9/12: 210.',
            '004114': 'Baris berganda: sama dengan 004113 (dikunci saat yang sama). Buku ladang 14/12: 126.' },
  add: [ ['2026-12-09', 'SSGTB261105', '01', '1-35', 50, '8552'], ['2026-12-15', 'SSGTB261105', '02', '2-10', 10, ''] ],
  collect: { '003429': 142, '003796': 0, '003850': 100, '004120': 100 },
  dn: { '8548': ['2026-12-03', 'LR-SSGT-P13-20261203-211611296', 991, ['003402', '003403', '003404', '003405', '003406', '001332-e5sdt-N', '003177-e5sdt-N', '003254-e5sdt-N']],
        '8549': ['2026-12-04', 'LR-SSGT-P13-20261215-103510797', 699, ['003582', '003583', '003584', '003585', '003563', '003564']],
        '8550': ['2026-12-05', 'LR-SSGT-P13-20261205-215444960', 569, ['003560', '003561', '003562', '003650']],
        '8551': ['2026-12-08', 'LR-SSGT-P13-20261211-071018148', 1203, ['003651', '003652', '003653', '003654', '003713', '003714', '003715', '003716']],
        '8552': ['2026-12-10', 'LR-SSGT-P13-20261211-071400811', 893, ['003801', '003802', '003803', '003804', '003832', '003833', '003834', '003836', 'ADD0']],
        '8554': ['2026-12-15', 'LR-SSGT-P13-20261215-211237687', 777, ['003880', '003881', '003948', '004082', '004083', '004084', '004085', '004112', '004113']] }
};
function fixSugutDecBook(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, ok: true, problems: [], work: 0, collect: 0, lots: 0, dnRows: 0, tickets: 0, splits: 0, dnTotal: {}, abw: {} };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; if (typeof CLOSED_MEMO_ !== 'undefined') CLOSED_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    function k(v) { return String(v).replace(/^'/, '').split('.')[0]; }
    function r3(x) { return Math.round(x * 1000) / 1000; }
    function r2(x) { return Math.round(x * 100) / 100; }
    var NOTE = 'Sugut Dis: ikut buku ladang, lori dipaut semula ikut masa tiket (sah YC Lee 17/12).';
    var W = standingRows_('FH_WORK', 'SSGT'), byW = {}; W.forEach(function (r) { byW[r.id] = r; });
    if (W.some(function (r) { return /^FIX-SSGT-BK-/.test(r.id) || /-B$/.test(r.id) && r.id.indexOf('003402') >= 0; })) { out.problems.push('sudah dibuat'); out.ok = false; return out; }
    Object.keys(SDB_.replace).concat(Object.keys(SDB_.remove)).forEach(function (x) { if (!byW[sdbId_(x)]) out.problems.push('baris kerja tiada: ' + x); });
    var C = standingRows_('FH_COLLECT', 'SSGT'), byC = {}; C.forEach(function (r) { byC[r.id] = r; });
    Object.keys(SDB_.collect).forEach(function (x) { if (!byC[sdbId_(x)]) out.problems.push('baris kutip tiada: ' + x); });
    // new harvest lines
    var newW = SDB_.add.map(function (a, i) {
      return { id: 'FIX-SSGT-BK-HA-' + a[1] + '-' + a[0].slice(8, 10) + '-' + a[3], date: a[0], worker_id: a[1], block: a[2], lot: a[3], bunches: a[4], dn: a[5], tag: 'ADD' + i };
    });
    // the lots each DN should carry
    var DL = standingRows_('FH_DISPATCH_LOT', 'SSGT'), want = {}, wantDn = {};
    Object.keys(SDB_.dn).forEach(function (dn) { SDB_.dn[dn][3].forEach(function (x) { if (/^ADD/.test(x)) return; want[sdbId_(x)] = dn; }); });
    Object.keys(SDB_.remove).forEach(function (x) { want[sdbId_(x)] = 'DROP'; });
    var oldLots = DL.filter(function (r) { return SDB_.dn[k(r.dn_no)]; }), seen = {};
    oldLots.forEach(function (r) {
      if (!want[r.work_id]) out.problems.push('petak lori tidak dirancang: DN ' + k(r.dn_no) + ' ' + r.lot + ' ' + r.work_id);
      if (seen[r.work_id]) out.problems.push('baris kerja dua kali di lori: ' + r.work_id); seen[r.work_id] = true;
    });
    Object.keys(want).forEach(function (w) { if (!seen[w]) out.problems.push('baris kerja tiada di mana-mana lori ini: ' + w); });
    // new lot set per DN
    var lotsOf = {};
    Object.keys(SDB_.dn).forEach(function (dn) { lotsOf[dn] = []; });
    oldLots.forEach(function (r) {
      var dn = want[r.work_id]; if (!dn || dn === 'DROP') return;
      var x = r.work_id.replace(SDB_P_, '').replace(/-e5sdt$/, ''), rep = SDB_.replace[x];
      lotsOf[dn].push({ old: r, work_id: rep ? r.work_id + '-B' : r.work_id, bunches: rep ? rep[0] : Number(r.bunches), block: String(r.block), lot: String(r.lot),
        date_cut: String(r.date_cut).slice(0, 10), worker_id: String(r.worker_id) });
    });
    newW.forEach(function (n) { if (n.dn) lotsOf[n.dn].push({ old: null, work_id: n.id, bunches: n.bunches, block: n.block, lot: n.lot, date_cut: n.date, worker_id: n.worker_id }); });
    Object.keys(lotsOf).forEach(function (dn) {
      var s = lotsOf[dn].reduce(function (a, l) { return a + l.bunches; }, 0); out.dnTotal[dn] = s;
      if (s !== SDB_.dn[dn][2]) out.problems.push('DN ' + dn + ' jumlah ' + s + ', dijangka ' + SDB_.dn[dn][2]);
      lotsOf[dn].sort(function (a, b) { return a.date_cut < b.date_cut ? -1 : a.date_cut > b.date_cut ? 1 : a.lot < b.lot ? -1 : a.lot > b.lot ? 1 : 0; });
    });
    // tickets
    var T = standingRows_('FH_TICKET', 'SSGT'), tkOf = {};
    T.forEach(function (t) { var dn = k(t.do_no); if (SDB_.dn[dn] || dn === '8553') { if (tkOf[dn]) out.problems.push('DN ' + dn + ' ada dua tiket'); tkOf[dn] = t; } });
    Object.keys(SDB_.dn).concat(['8553']).forEach(function (dn) { if (!tkOf[dn]) out.problems.push('tiket DN ' + dn + ' tiada'); });
    Object.keys(lotsOf).forEach(function (dn) { var t = tkOf[dn]; if (t) out.abw[dn] = r2(Number(t.nett_kg) / out.dnTotal[dn]); });
    out.ok = !out.problems.length;
    if (!write || !out.ok) return out;

    function tab(name) { var sh = roomTab_(ss, name); return { sh: sh, head: sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], rows: [] }; }
    function put(t, row) { t.rows.push(t.head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); }
    function copy(t, r, change) {
      var row = {}; t.head.forEach(function (c) { row[c] = r[c] === undefined ? '' : r[c]; });
      Object.assign(row, { replaces: r.id, status: 'active', keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE' }, change);
      if (t.head.indexOf('note') >= 0 && change.note === undefined) row.note = (String(r.note || '') ? String(r.note) + ' · ' : '') + NOTE;
      put(t, row);
    }
    function fresh(t, row) { put(t, Object.assign({ company: 'SPLT', estate: 'SSGT', keyed_by: 'OWNER-FIX', keyed_at: now, phone: 'OFFICE', status: 'active', replaces: '', received_at: now }, row)); }
    function flush(t) { if (t.rows.length) t.sh.getRange(t.sh.getLastRow() + 1, 1, t.rows.length, t.head.length).setValues(t.rows); }
    var tW = tab('FH_WORK'), tC = tab('FH_COLLECT'), tL = tab('FH_DISPATCH_LOT'), tD = tab('FH_DISPATCH'), tT = tab('FH_TICKET'), tB = tab('FH_TICKET_BLOCK'), tH = tab('FH_TICKET_HARV');
    // 1. harvest lines
    Object.keys(SDB_.replace).forEach(function (x) { var r = byW[sdbId_(x)]; copy(tW, r, { id: r.id + '-B', bunches: SDB_.replace[x][0], note: SDB_.replace[x][1] }); out.work++; });
    Object.keys(SDB_.remove).forEach(function (x) { var r = byW[sdbId_(x)]; copy(tW, r, { id: r.id + '-X', status: 'removed', note: SDB_.remove[x] }); out.work++; });
    newW.forEach(function (n) {
      fresh(tW, { id: n.id, date: n.date, chit: '', worker_id: n.worker_id, task_code: HARVEST_CODE, block: n.block, lot: n.lot, unit: 'bunch', bunches: n.bunches,
        confirmed_by: 'OWNER-FIX', confirmed_at: now, note: 'Dari buku ladang (tiada dalam E-Book). Petak ' + n.lot + ' ditetapkan pejabat. Sah YC Lee 17/12.' });
      out.work++;
    });
    // 2. ramp
    Object.keys(SDB_.collect).forEach(function (x) {
      var r = byC[sdbId_(x)], n = SDB_.collect[x];
      copy(tC, r, n ? { id: r.id + '-B', bunches: n } : { id: r.id + '-X', status: 'removed' }); out.collect++;
    });
    fresh(tC, { id: 'FIX-SSGT-BK-CL-1-35', date: '2026-12-10', block: '01', lot: '1-35', bunches: 50, cleared: 'Y', note: NOTE }); out.collect++;
    // 3. lorry lots
    Object.keys(SDB_.dn).forEach(function (dn) {
      var m = SDB_.dn[dn];
      lotsOf[dn].forEach(function (l, i) {
        var r = l.old;
        if (!r) { fresh(tL, { id: 'FIX-SSGT-BK-DL-' + dn + '-' + (i + 1), date: m[0], trip: m[1], dn_no: Number(dn), block: l.block, lot: l.lot, work_id: l.work_id, date_cut: l.date_cut, worker_id: l.worker_id, bunches: l.bunches }); out.lots++; return; }
        if (k(r.dn_no) === dn && String(r.date).slice(0, 10) === m[0] && r.trip === m[1] && r.work_id === l.work_id && Number(r.bunches) === l.bunches) return;
        copy(tL, r, { id: r.id + '-B', date: m[0], trip: m[1], dn_no: Number(dn), work_id: l.work_id, bunches: l.bunches }); out.lots++;
      });
    });
    oldLots.forEach(function (r) { if (want[r.work_id] === 'DROP') { copy(tL, r, { id: r.id + '-X', status: 'removed' }); out.lots++; } });
    // 4. DN rows (one per block)
    var D = standingRows_('FH_DISPATCH', 'SSGT');
    Object.keys(SDB_.dn).forEach(function (dn) {
      var m = SDB_.dn[dn], blk = {};
      lotsOf[dn].forEach(function (l) { blk[l.block] = (blk[l.block] || 0) + l.bunches; });
      var rows = D.filter(function (r) { return k(r.dn_no) === dn; }), had = {};
      rows.forEach(function (r) {
        var b = String(r.block), n = blk[b] || 0; had[b] = true;
        if (!n) { copy(tD, r, { id: r.id + '-X', status: 'removed' }); out.dnRows++; return; }
        if (String(r.date).slice(0, 10) === m[0] && Number(r.bunches) === n) return;
        copy(tD, r, { id: r.id + '-B', date: m[0], bunches: n }); out.dnRows++;
      });
      Object.keys(blk).forEach(function (b) {
        if (had[b]) return;
        var r = rows[0], row = {}; tD.head.forEach(function (c) { row[c] = r[c] === undefined ? '' : r[c]; });
        Object.assign(row, { id: 'FIX-SSGT-BK-DN-' + dn + '-' + b, date: m[0], block: b, bunches: blk[b], replaces: '', status: 'active', keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE', note: NOTE });
        put(tD, row); out.dnRows++;
      });
    });
    // 5. tickets: bunches, ABW, split by block and by harvester (as the ticket screen works it out)
    var TB = standingRows_('FH_TICKET_BLOCK', 'SSGT'), TH = standingRows_('FH_TICKET_HARV', 'SSGT');
    var L8553 = DL.filter(function (r) { return k(r.dn_no) === '8553'; }).map(function (r) { return { work_id: r.work_id, bunches: Number(r.bunches), block: String(r.block), lot: String(r.lot), date_cut: String(r.date_cut).slice(0, 10), worker_id: String(r.worker_id) }; });
    Object.keys(SDB_.dn).concat(['8553']).forEach(function (dn) {
      var t = tkOf[dn], parts = dn === '8553' ? L8553 : lotsOf[dn], tk = k(t.ticket_no);
      var nettKg = Number(t.nett_kg), nett = r3(nettKg / 1000), bunches = parts.reduce(function (a, l) { return a + l.bunches; }, 0), abw = r2(nett * 1000 / bunches);
      if (dn !== '8553') { copy(tT, t, { id: t.id + '-B', bunches: bunches, lorry_bunches: bunches, abw_kg: abw }); out.tickets++; }
      TB.filter(function (r) { return k(r.ticket_no) === tk; }).forEach(function (r) { copy(tB, r, { id: r.id + '-X', status: 'removed' }); out.splits++; });
      TH.filter(function (r) { return k(r.ticket_no) === tk; }).forEach(function (r) { copy(tH, r, { id: r.id + '-X', status: 'removed' }); out.splits++; });
      function share(items, get) { var left = nett; return items.map(function (it, i) { var mt = i === items.length - 1 ? r3(left) : r3(nett * get(it) / bunches); left = r3(left - mt); return mt; }); }
      var byB = {}; parts.forEach(function (l) { byB[l.block] = (byB[l.block] || 0) + l.bunches; });
      var blocks = Object.keys(byB).sort(), bm = share(blocks, function (b) { return byB[b]; }), hm = share(parts, function (l) { return l.bunches; });
      blocks.forEach(function (b, i) { fresh(tB, { id: 'FIX-SSGT-BK-TB-' + tk + '-' + b, date: t.date, ticket_no: t.ticket_no, block: b, bunches: byB[b], mt: bm[i] }); out.splits++; });
      parts.forEach(function (l, i) {
        fresh(tH, { id: 'FIX-SSGT-BK-TH-' + tk + '-' + (i + 1), date: t.date, ticket_no: t.ticket_no, work_id: l.work_id, date_cut: l.date_cut, block: l.block, lot: l.lot,
          worker_id: l.worker_id, bunches: l.bunches, abw_kg: abw, mt: hm[i], source: 'dn' }); out.splits++;
      });
    });
    flush(tW); flush(tC); flush(tL); flush(tD); flush(tT); flush(tB); flush(tH);
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; if (typeof CLOSED_MEMO_ !== 'undefined') CLOSED_MEMO_ = null; if (write && out.ok) newGen_();
    Logger.log('fixSugutDecBook: ' + JSON.stringify(out)); }
  return out;
}
function fixSugutDecBookWrite() { return fixSugutDecBook(true); }
