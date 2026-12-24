// ---------------- office one-off: the office fixes YC Lee approved 21-23 Dec 2026 ----------------
// YC Lee, 24 Dec 2026 10:06 am: "run the 8 fixes" (claude/Handoff_Pembetulan_Pejabat_23Dis2026.md, Part 1).
//  1  MELU: the office closes 16, 17 and 19 Dec. 18 Dec is HELD: its chit is still the office draft (the note: tell YC Lee first).
//  2  PTAN: harvest of 18 Dec from the Paitan FFB Bunches book, 6 men, 620 bunches, the way 1-16 Dec were loaded.
//  3  MELU: worker code MELUSC261003 is the same man as MELUSC261011: off the list.
//  4  PTAN: LULUS on the 19 Dec CSH landslide job.
//  5  MELU 15 Dec is in twice: 22 work lines and 12 job lines out, 7 ramp lines halved.
//  6-8 The DN date is the day of its mill ticket: 8555 -> 17 Dec, 8669 -> 18 Dec, 8556 -> 19 Dec, 8557 -> 21 Dec.
// Each fix counts first and is written only when its counts match the note. New rows only (Rule 4). No names here.
// fixApproved24Dec() only counts. fixApproved24DecWrite() writes. Running it again changes nothing.
function fixApproved24Dec(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, wrote: 0, fixes: {} };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), OK = ' (sah YC Lee)';
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var day = function (r) { return String(r.date).slice(0, 10); };
    function add(tab, row) {
      var sh = roomTab_(ss, tab) || ss.getSheetByName(tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); out.wrote++;
    }
    function again(r, tail, more) {   // the same row, new id, replacing the old one
      return Object.assign({}, r, { id: String(r.id) + tail, replaces: r.id, status: 'active', keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE' }, more);
    }
    function note(r, t) { return (String(r.note || '') ? String(r.note) + ' · ' : '') + t; }
    function step(name, plan) {   // plan: { n: counts, want: counts, rows: [[tab, row]] }
      var ok = JSON.stringify(plan.n) === JSON.stringify(plan.want), f = out.fixes[name] = { n: plan.n };
      if (plan.done) { f.state = 'already done'; return; }
      if (!ok) { f.state = 'STOP: counts differ'; f.want = plan.want; return; }
      f.state = write ? 'written' : 'ready'; f.rows = plan.rows.length;
      if (write) plan.rows.forEach(function (x) { add(x[0], x[1]); });
    }
    // 1. close MELU
    var chits = standingRows_('FH_CHIT', 'MELU'), work = standingRows_('FH_WORK', 'MELU'), mus = standingRows_('FH_MUSTER', 'MELU'), cl = dayCloses_('MELU');
    [['2026-12-16', 'MC-MELU-OFF-20261216-1', 705], ['2026-12-17', 'MC-MELU-P23-20261217-1', 760], ['2026-12-19', 'MC-MELU-P23-20261219-1', 704]].forEach(function (d) {
      var ch = chits.filter(function (r) { return day(r) === d[0]; }), b = 0, pres = 0;
      work.forEach(function (r) { if (day(r) === d[0] && r.task_code === 'HA') b += Number(r.bunches) || 0; });
      mus.forEach(function (r) { if (day(r) === d[0] && r.muster === 'H') pres++; });
      step('1 close MELU ' + d[0], { done: !!(cl[d[0]] && cl[d[0]].closed), n: [ch.length, ch.length ? ch[0].chit : '', b], want: [1, d[1], d[2]],
        rows: [['FH_DAYCLOSE', { id: 'OFC-MELU-DC-' + d[0].replace(/-/g, ''), date: d[0], company: 'SPLT', estate: 'MELU', keyed_by: 'OWNER-FIX', keyed_at: now, phone: 'OFFICE', status: 'active',
          chit: d[1], kind: 'close', closed_by: 'OWNER-FIX', closed_at: now, checks: 'pejabat · Kerja sama dengan buku Wawa (' + d[2] + ' tandan)', present: pres, bunches: d[2], received_at: now,
          note: 'Ditutup oleh pejabat 24/12' + OK + ': terlalu lama untuk telefon.' }]] });
    });
    // 2. PTAN 18 Dec from the book
    var D2 = '2026-12-18', men = [['PTANSC260301', 171], ['PTANSC260602', 150], ['PTANSC260603', 46], ['PTANSC260704', 110], ['PTANSC261202', 73], ['PTANSC261201', 70]], onList = 0, sum = 0, has = 0;
    var ppl = {}; standingRows_('LIST_PEOPLE', 'PTAN').forEach(function (r) { if (String(r.active).toUpperCase() !== 'N') ppl[r.worker_id] = true; });
    men.forEach(function (m) { if (ppl[m[0]]) onList++; sum += m[1]; });
    standingRows_('FH_WORK', 'PTAN').forEach(function (r) { if (day(r) === D2 && r.task_code === 'HA') has++; });
    step('2 load PTAN 18 Dec', { done: has === 6, n: [has, onList, sum], want: [0, 6, 620], rows: men.map(function (m) {
      return ['FH_WORK', { id: 'IMP-PTAN-HA-' + m[0] + '-1218', date: D2, company: 'SPLT', estate: 'PTAN', keyed_by: 'IMPORT', keyed_at: now, status: 'active', worker_id: m[0], task_code: 'HA', bunches: m[1],
        note: 'Data lama 24/12: buku FFB Bunches Paitan Dis 2026; petak tidak direkod dalam buku. Sah YC Lee 22/12.', received_at: now }]; }) });
    // 3. one man, two codes
    var W = 'MELUSC261003', lp = standingRows_('LIST_PEOPLE', 'MELU').filter(function (r) { return r.worker_id === W; }), left = work.filter(function (r) { return r.worker_id === W; }).length;
    step('3 MELU code off', { done: lp.length === 1 && String(lp[0].active).toUpperCase() === 'N', n: [lp.length, left], want: [1, 0], rows: !lp.length ? [] : [
      ['LIST_PEOPLE', again(lp[0], '-N', { date: now.slice(0, 10), active: 'N' })],
      ['WORKER_LOG', { id: 'WK-MELU-' + now.replace(/\D/g, '') + '-OFC3', date: now.slice(0, 10), company: 'SPLT', estate: 'MELU', keyed_by: 'OWNER-FIX', keyed_at: now, phone: 'OFFICE', status: 'active', worker_id: W, name: lp[0].name,
        kind: 'hq_done', day: now.slice(0, 10), note: String(lp[0].id) + ' Kod berganda: orang yang sama dengan MELUSC261011. Kod ini ditutup' + OK + '.', received_at: now }]] });
    // 4. LULUS
    var al = standingRows_('FH_ALERT', 'PTAN'), a4 = al.filter(function (r) { return r.id === 'FH-PTAN-P19-000144-yzlwv'; }), un = 'YC Lee';
    try { readUsers_().list.forEach(function (u) { if (u.user_code === 'OWN-ALL-01') un = String(u.name).replace(/^'/, ''); }); } catch (e) {}
    step('4 PTAN LULUS', { done: al.some(function (r) { return r.replaces === 'FH-PTAN-P19-000144-yzlwv' && r.direction; }), n: [a4.length, a4.length ? a4[0].kind : '', a4.length ? String(a4[0].direction || '') : ''], want: [1, 'jobask', ''],
      rows: !a4.length ? [] : [['FH_ALERT', Object.assign({}, a4[0], { id: 'AD-PTAN-' + now.replace(/\D/g, '') + '-ofc4', keyed_by: 'OWN-ALL-01', keyed_at: now, phone: 'OFFICE', status: 'active', replaces: a4[0].id, received_at: now, direction: 'LULUS', direction_by: un })]] });
    // 5. MELU 15 Dec twice
    function ids(pre, list) { var o = {}; list.forEach(function (n) { o[pre + ('000000' + n).slice(-6) + '-gar1m'] = true; }); return o; }
    var P = 'FH-MELU-P23-', wOut = ids(P, [256, 257, 258, 259, 262, 263, 351, 352, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277]),
      jOut = ids(P, [278, 279, 280, 281, 283, 284, 285, 286, 287, 288, 289]); jOut['FH-MELU-P22-000201-awq1j'] = true;
    var half = { 290: 182, 291: 152, 292: 304, 293: 254, 294: 144, 295: 520, 296: 180 }, D5 = '2026-12-15';
    var w5 = work.filter(function (r) { return wOut[r.id] && day(r) === D5; }), j5 = standingRows_('FH_JOBDAY', 'MELU').filter(function (r) { return jOut[r.id] && day(r) === D5; }),
      c5 = standingRows_('FH_COLLECT', 'MELU').filter(function (r) { var k = Number(String(r.id).slice(12, 18)); return String(r.id) === P + ('000000' + k).slice(-6) + '-gar1m' && half[k] && half[k] === Number(r.bunches); });
    var bun = function (l) { return l.reduce(function (s, r) { return s + (r.task_code === 'HA' ? Number(r.bunches) || 0 : 0); }, 0); }, all5 = work.filter(function (r) { return day(r) === D5; });
    step('5 MELU 15 Dec once', { done: !w5.length && !j5.length && all5.length === 24, n: [w5.length, bun(w5), j5.length, c5.length, all5.length - w5.length, bun(all5) - bun(w5)], want: [22, 868, 12, 7, 24, 915],
      rows: w5.map(function (r) { return ['FH_WORK', again(r, '-X', { status: 'removed', note: note(r, 'Baris berganda: 15/12 dikunci dua kali; set kerani disimpan' + OK + '.') })]; })
        .concat(j5.map(function (r) { return ['FH_JOBDAY', again(r, '-X', { status: 'removed', note: note(r, 'Baris berganda 15/12' + OK + '.') })]; }))
        .concat(c5.map(function (r) { return ['FH_COLLECT', again(r, '-H', { bunches: Number(r.bunches) / 2, note: note(r, 'Dikira dua kali: ' + r.bunches + ' → ' + Number(r.bunches) / 2 + OK + '.') })]; })) });
    // 6-8. DN dates
    [['8555', 'SSGT', '2026-12-19', '2026-12-17', 6, 783], ['8669', 'PTAN', '2026-12-19', '2026-12-18', 6, 578], ['8556', 'SSGT', '2026-12-21', '2026-12-19', 6, 618], ['8557', 'SSGT', '2026-12-22', '2026-12-21', 4, 627]].forEach(function (m) {
      var pick = function (tab, d) { return standingRows_(tab, m[1]).filter(function (r) { return String(r.dn_no) === m[0] && day(r) === d; }); };
      var h = pick('FH_DISPATCH', m[2]), l = pick('FH_DISPATCH_LOT', m[2]), s = function (x) { return x.reduce(function (t, r) { return t + (Number(r.bunches) || 0); }, 0); };
      step('6-8 DN ' + m[0], { done: !h.length && !l.length && pick('FH_DISPATCH', m[3]).length === 1, n: [h.length, l.length, s(h), s(l)], want: [1, m[4], m[5], m[5]],
        rows: h.map(function (r) { return ['FH_DISPATCH', again(r, '-D', { date: m[3], note: note(r, 'Tarikh dibetulkan: ' + m[2] + ' → ' + m[3] + ', ikut tiket kilang' + OK + '.') })]; })
          .concat(l.map(function (r) { return ['FH_DISPATCH_LOT', again(r, '-D', { date: m[3] })]; })) });
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('fixApproved24Dec: ' + JSON.stringify(out)); }
  return out;
}
function fixApproved24DecWrite() { return fixApproved24Dec(true); }
