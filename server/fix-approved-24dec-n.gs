// ---------------- office one-off: the office fixes for the night of 24 Dec 2026 ----------------
// Approved by YC Lee, 24 Dec 2026 (Decisions Log parts dari_24Dec_PindahSemakan, _SuisLive, _MenungguTuan; open items OI-135, 152, 153, 154):
//  1  10:40 am  PTAN: the DN keyed as "0.8556" is DN 8670, 19 Dec.
//  2  10:49 am  MELU: DNs keyed on 23 Dec go to the date of their mill ticket (22 DN lines, 70 lot lines).
//  3  9:15 pm   MELU F1: DN 7750 and 7751 swap numbers. F2: the 419 bunches under DN 7754 are DN 7753. F3: DN 7749 lots.
//  4  9:21 pm   MELU F4: 7 double lot lines out. F5: DN 7749 is block 02 only (DN and ticket block).
//  5  afternoon MELU: 16 bunches of 15 Dec in the book count under 14 Dec.
//  6  11:11 am  MELU: the office closes 20 Dec.
//  7  11:10-11:11 am  SSGT 16, 20, 21 Dec and PTAN 20 Dec: harvest from the FFB Bunches books. Harvest only.
// Clear record mistake (rule of 21 Dec, confirmed 24 Dec 11:06 am):
//  8  PTAN ticket 1367891: DO 0.8556 is 8673 (its own DN and TONNAGE PTAN), and DN 8673 goes from 24 Dec to the ticket's day, 23 Dec.
// Each fix counts first and is written only when its counts match. New rows only (Rule 4). Codes only, no names here.
// Later fixes read the rows of the earlier ones, also in a count. All rows are written together at the end, under the lock.
// fixNight24Dec() only counts. fixNight24DecWrite() writes. Running it again changes nothing.
function fixNight24Dec(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, wrote: 0, fixes: {} }, lock = null;
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null;
    if (write) { lock = LockService.getScriptLock(); if (!lock.tryLock(25000)) { lock = null; out.error = 'busy'; return out; } }
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), OK = ' (sah YC Lee 24/12)', queue = [], cache = {};
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    if (out.book !== 'E-Book LIVE sheet') { out.error = 'not the LIVE sheet'; return out; }
    function tab(name) {   // every row of a tab, plus the rows this run has planned
      if (cache[name]) return cache[name];
      var c = cache[name] = { rows: readRows_(name, null).all.slice(), ids: {}, rep: {} };
      c.rows.forEach(function (r) { c.ids[r.id] = r; if (r.replaces) c.rep[r.replaces] = true; });
      return c;
    }
    function stand(name, est) { var c = tab(name); return c.rows.filter(function (r) { return r.estate === est && r.status === 'active' && !c.rep[r.id]; }); }
    function plan(name, row) { var c = tab(name); queue.push([name, row]); c.rows.push(row); c.ids[row.id] = row; if (row.replaces) c.rep[row.replaces] = true; }
    function day(r) { return String(r.date).slice(0, 10); }
    function sum(l) { return l.reduce(function (t, r) { return t + (Number(r.bunches) || 0); }, 0); }
    function note(r, t) { return (String(r.note || '') ? String(r.note) + ' · ' : '') + t; }
    function again(r, tail, more) {   // the same row, new id, replacing the old one
      return Object.assign({}, r, { id: String(r.id) + tail, replaces: r.id, status: 'active', keyed_by: 'OWNER-FIX', keyed_at: now, received_at: now, phone: 'OFFICE' }, more);
    }
    function find(name, est, ids) { var want = {}; ids.forEach(function (i) { want[i] = true; }); return stand(name, est).filter(function (r) { return want[r.id]; }); }
    function step(name, p) {   // p: { ids: [[tab, new id]], n: counts, want: counts, rows: [[tab, row]] }
      var f = out.fixes[name] = { n: p.n }, have = p.ids.filter(function (x) { return tab(x[0]).ids[x[1]]; }).length;
      if (have === p.ids.length) { f.state = 'already done'; return; }
      if (have || p.rows.length !== p.ids.length || JSON.stringify(p.n) !== JSON.stringify(p.want)) { f.state = 'STOP: counts differ'; f.want = p.want; f.have = have; return; }
      f.state = write ? 'written' : 'ready'; f.rows = p.rows.length;
      p.rows.forEach(function (x) { plan(x[0], x[1]); });
    }
    function rowsOf(name, list, tail, more) { return list.map(function (r) { return [name, again(r, tail, more(r))]; }); }
    function idsOf(name, ids, tail) { return ids.map(function (i) { return [name, i + tail]; }); }
    function span(pre, a, b, post) { var o = []; for (var i = a; i <= b; i++) o.push(pre + ('000000' + i).slice(-6) + post); return o; }
    var D = 'FH_DISPATCH', L = 'FH_DISPATCH_LOT', MP = 'FH-MELU-P22-', MS = '-awq1j', PP = 'FH-PTAN-P19-', PS = '-yzlwv';
    function m(n) { return MP + ('000000' + n).slice(-6) + MS; }

    // 1. PTAN DN 8670
    var h = find(D, 'PTAN', [PP + '000379' + PS]), li = span(PP, 380, 386, PS), l = find(L, 'PTAN', li);
    var was1 = h.concat(l).filter(function (r) { return Number(r.dn_no) === 0.8556 && day(r) === '2026-12-22'; }).length;
    step('1 PTAN DN 8670', { ids: idsOf(D, [PP + '000379' + PS], '-N').concat(idsOf(L, li, '-N')), n: [h.length, l.length, sum(h), sum(l), was1], want: [1, 7, 742, 742, 8],
      rows: rowsOf(D, h, '-N', function (r) { return { dn_no: '8670', date: '2026-12-19', note: note(r, 'DN 0.8556 → 8670; tarikh 22/12 → 19/12, ikut tiket kilang 471917' + OK + '.') }; })
        .concat(rowsOf(L, l, '-N', function () { return { dn_no: '8670', date: '2026-12-19' }; })) });

    // 2. MELU DN dates: [date, DN no., DN lines, first lot, last lot, bunches]
    var MOVE = [['2026-12-16', 7750, [482], 483, 487, 496], ['2026-12-16', 7751, [475], 476, 479, 281], ['2026-12-16', 7752, [447], 448, 450, 277],
      ['2026-12-17', 7754, [451], 452, 456, 419], ['2026-12-17', 7754, [457], 458, 460, 253], ['2026-12-17', 7755, [461], 462, 465, 261],
      ['2026-12-18', 7756, [466], 467, 472, 316], ['2026-12-18', 7757, [473], 474, 474, 90], ['2026-12-18', 7758, [492], 493, 499, 357],
      ['2026-12-19', 7759, [500], 501, 507, 340], ['2026-12-19', 7760, [508, 509], 510, 515, 252], ['2026-12-19', 7761, [516], 517, 518, 266],
      ['2026-12-20', 7762, [519], 520, 522, 225], ['2026-12-21', 7763, [523, 524, 525], 526, 529, 302], ['2026-12-21', 7764, [530], 531, 531, 254],
      ['2026-12-21', 7765, [532, 533], 534, 539, 286], ['2026-12-22', 7767, [540, 541], 542, 544, 171]];
    var ids2 = [], rows2 = [], nD = 0, nL = 0, bD = 0, bL = 0, right = 0;
    MOVE.forEach(function (x) {
      var di = x[2].map(m), lo = span(MP, x[3], x[4], MS), dd = find(D, 'MELU', di), ll = find(L, 'MELU', lo);
      if (sum(dd) === x[5] && sum(ll) === x[5] && dd.concat(ll).every(function (r) { return Number(r.dn_no) === x[1] && day(r) === '2026-12-23'; })) right++;
      nD += dd.length; nL += ll.length; bD += sum(dd); bL += sum(ll);
      ids2 = ids2.concat(idsOf(D, di, '-D'), idsOf(L, lo, '-D'));
      rows2 = rows2.concat(rowsOf(D, dd, '-D', function (r) { return { date: x[0], note: note(r, 'Tarikh dibetulkan: 2026-12-23 → ' + x[0] + ', ikut tiket kilang' + OK + '.') }; }), rowsOf(L, ll, '-D', function () { return { date: x[0] }; }));
    });
    step('2 MELU DN dates', { ids: ids2, n: [nD, nL, bD, bL, right], want: [22, 70, 4846, 4846, MOVE.length], rows: rows2 });

    // 3. F1 and F2: DN numbers. Done on the newest rows (after 2)
    [['3 F1 DN 7750 to 7751', 482, 483, 487, 7750, '7751', '2026-12-16', 496, 'nombor DN tertukar dengan 7750; ikut buku tonnage dan berat tiket'],
     ['3 F1 DN 7751 to 7750', 475, 476, 479, 7751, '7750', '2026-12-16', 281, 'nombor DN tertukar dengan 7751; ikut buku tonnage dan berat tiket'],
     ['3 F2 DN 7754 to 7753', 451, 452, 456, 7754, '7753', '2026-12-17', 419, 'ikut salinan DN kerani dan tiket A062226']].forEach(function (x) {
      var di = [m(x[1]) + '-D'], lo = span(MP, x[2], x[3], MS + '-D'), dd = find(D, 'MELU', di), ll = find(L, 'MELU', lo);
      var ok = dd.concat(ll).filter(function (r) { return Number(r.dn_no) === x[4] && day(r) === x[6]; }).length, k = x[3] - x[2] + 1;
      step(x[0], { ids: idsOf(D, di, '-N').concat(idsOf(L, lo, '-N')), n: [dd.length, ll.length, sum(dd), sum(ll), ok], want: [1, k, x[7], x[7], k + 1],
        rows: rowsOf(D, dd, '-N', function (r) { return { dn_no: x[5], note: note(r, 'DN ' + x[4] + ' → ' + x[5] + ': ' + x[8] + OK + '.') }; }).concat(rowsOf(L, ll, '-N', function () { return { dn_no: x[5] }; })) });
    });
    // 3. F3: DN 7749 lots. A line is double only when its work row no longer stands
    var stands = {}; stand('FH_WORK', 'MELU').forEach(function (r) { stands[r.id] = true; });
    function dead(list) { return list.filter(function (r) { return !stands[r.work_id]; }).length; }
    var xi = [232, 233, 235].map(m), ki = [230, 231, 234, 236].map(m), xo = find(L, 'MELU', xi), ko = find(L, 'MELU', ki);
    var ok3 = xo.concat(ko).filter(function (r) { return Number(r.dn_no) === 7749 && day(r) === '2026-12-19'; }).length;
    step('3 F3 DN 7749 lots', { ids: idsOf(L, xi, '-X').concat(idsOf(L, ki, '-D')), n: [xo.length, sum(xo), dead(xo), ko.length, sum(ko), dead(ko), ok3], want: [3, 167, 3, 4, 206, 0, 7],
      rows: rowsOf(L, xo, '-X', function () { return { status: 'removed' }; }).concat(rowsOf(L, ko, '-D', function () { return { date: '2026-12-15' }; })) });
    // 4. F4: the other double lots, on the newest rows
    var i4 = [m(449) + '-D', m(456) + '-D-N', m(478) + '-D-N', m(470) + '-D', m(518) + '-D', m(531) + '-D', m(521) + '-D'], r4 = find(L, 'MELU', i4);
    step('4 F4 double lots', { ids: idsOf(L, i4, '-X'), n: [r4.length, sum(r4), dead(r4)], want: [7, 701, 7], rows: rowsOf(L, r4, '-X', function () { return { status: 'removed' }; }) });
    // 4. F5: DN 7749 is block 02 only
    var B = 'FH_TICKET_BLOCK', a1 = m(228) + '-T15', a2 = m(229) + '-T15', d1 = find(D, 'MELU', [a1]), d2 = find(D, 'MELU', [a2]), t1 = find(B, 'MELU', [m(248)]), t2 = find(B, 'MELU', [m(249)]);
    var mt = Math.round(t1.concat(t2).reduce(function (t, r) { return t + (Number(r.mt) || 0); }, 0) * 1000) / 1000, bl = [d1, d2, t1, t2].map(function (x) { return x.length === 1 ? Number(x[0].block) : 0; });
    step('4 F5 DN 7749 block 02', { ids: [[D, a1 + '-X'], [D, a2 + '-B'], [B, m(248) + '-X'], [B, m(249) + '-B']], n: [bl, sum(d1), sum(d2), sum(t1), sum(t2), mt], want: [[1, 2, 1, 2], 182, 191, 182, 191, 8.07],
      rows: rowsOf(D, d1, '-X', function (r) { return { status: 'removed', note: note(r, 'DN kertas: blok 02 sahaja, 373 tandan' + OK + '.') }; })
        .concat(rowsOf(D, d2, '-B', function (r) { return { bunches: 373, note: note(r, 'Blok 02 sahaja ikut DN kertas: 191 → 373 tandan' + OK + '.') }; }),
          rowsOf(B, t1, '-X', function () { return { status: 'removed' }; }), rowsOf(B, t2, '-B', function () { return { bunches: 373, mt: 8.07 }; })) });

    // 5 and 7. harvest from the books: [name, estate, date, [[worker, bunches]], rows before, bunches before, id tail, block, note]
    var S = 'SPLT', BK = 'Data lama 24/12: buku FFB Bunches ';
    [['5 MELU 14 Dec 16 bunches', 'MELU', '2026-12-14', [['MELUSC260502', 16]], 10, 843, '-1214-B15', '02', 'Tuai 14/12, tinggal di blok; dalam buku 15/12, lot 06. Sah YC Lee 24/12.'],
     ['7 SSGT 16 Dec', 'SSGT', '2026-12-16', [['SSGTSC261201', 121]], 4, 490, '-1216', '', BK + 'Sugut Dis 2026; petak tidak direkod dalam buku. Sah YC Lee 24/12.'],
     ['7 SSGT 20 Dec', 'SSGT', '2026-12-20', [['SSGTSC260803', 230], ['SSGTSC261201', 83]], 0, 0, '-1220', '', BK + 'Sugut Dis 2026; petak tidak direkod dalam buku. Sah YC Lee 24/12.'],
     ['7 SSGT 21 Dec', 'SSGT', '2026-12-21', [['SSGTSC261201', 70]], 2, 310, '-1221', '', BK + 'Sugut Dis 2026; petak tidak direkod dalam buku. Sah YC Lee 24/12.'],
     ['7 PTAN 20 Dec', 'PTAN', '2026-12-20', [['PTANSC260301', 167], ['PTANSC251109', 127]], 0, 0, '-1220', '', BK + 'Paitan Dis 2026; petak tidak direkod dalam buku. Sah YC Lee 24/12.']].forEach(function (x) {
      var ha = stand('FH_WORK', x[1]).filter(function (r) { return day(r) === x[2] && r.task_code === 'HA'; }), on = {}, own = 0;
      stand('LIST_PEOPLE', x[1]).forEach(function (r) { if (String(r.active).toUpperCase() !== 'N') on[r.worker_id] = true; });
      ha.forEach(function (r) { x[3].forEach(function (w) { if (r.worker_id === w[0]) own += Number(r.bunches) || 0; }); });
      var id = function (w) { return 'IMP-' + x[1] + '-HA-' + w[0] + x[6]; };
      step(x[0], { ids: x[3].map(function (w) { return ['FH_WORK', id(w)]; }), n: [ha.length, sum(ha), own, x[3].filter(function (w) { return on[w[0]]; }).length], want: [x[4], x[5], x[1] === 'MELU' ? 189 : 0, x[3].length],
        rows: x[3].map(function (w) { return ['FH_WORK', { id: id(w), date: x[2], company: S, estate: x[1], keyed_by: 'IMPORT', keyed_at: now, status: 'active', worker_id: w[0], task_code: 'HA', block: x[7], bunches: w[1], note: x[8], received_at: now }]; }) });
    });

    // 6. close MELU 20 Dec
    var D6 = '2026-12-20', C6 = 'MC-MELU-OFF-20261220-1', on6 = function (r) { return day(r) === D6; }, ch = stand('FH_CHIT', 'MELU').filter(on6), w6 = stand('FH_WORK', 'MELU').filter(function (r) { return on6(r) && r.task_code === 'HA'; }),
      p6 = stand('FH_MUSTER', 'MELU').filter(function (r) { return on6(r) && r.muster === 'H'; }).length, c6 = stand('FH_DAYCLOSE', 'MELU').filter(on6).length;
    step('6 close MELU 20 Dec', { ids: [['FH_DAYCLOSE', 'OFC-MELU-DC-20261220']], n: [ch.length, ch.length ? ch[0].chit : '', w6.length, sum(w6), p6, c6], want: [1, C6, 6, 415, 10, 0],
      rows: [['FH_DAYCLOSE', { id: 'OFC-MELU-DC-20261220', date: D6, company: S, estate: 'MELU', keyed_by: 'OWNER-FIX', keyed_at: now, phone: 'OFFICE', status: 'active', chit: C6, kind: 'close', closed_by: 'OWNER-FIX', closed_at: now,
        checks: 'pejabat · Kerja sama dengan buku Wawa (415 tandan)', present: 10, bunches: 415, received_at: now, note: 'Ditutup oleh pejabat 24/12 (sah YC Lee): terlalu lama untuk telefon.' }]] });

    // 8. PTAN ticket 1367891 and DN 8673 (clear record mistake)
    var K = ' (rekod jelas, peraturan 21/12).', T = 'FH_TICKET', ti = 'FH-PTAN-P10-000010-tmnqo', tk = find(T, 'PTAN', [ti]), d8 = find(D, 'PTAN', [PP + '000592' + PS]), l8i = span(PP, 593, 599, PS), l8 = find(L, 'PTAN', l8i);
    var same = d8.concat(l8).filter(function (r) { return Number(r.dn_no) === 8673 && day(r) === '2026-12-24' && tk.length && r.trip === tk[0].trip; }).length;
    step('8 PTAN ticket 1367891, DN 8673', { ids: [[T, ti + '-N'], [D, PP + '000592' + PS + '-D']].concat(idsOf(L, l8i, '-D')),
      n: tk.length ? [String(tk[0].ticket_no), Number(tk[0].do_no), day(tk[0]), sum(tk), sum(d8), sum(l8), same] : [], want: ['1367891', 0.8556, '2026-12-23', 813, 813, 813, 8],
      rows: rowsOf(T, tk, '-N', function (r) { return { do_no: '8673', note: note(r, 'No. DO 0.8556 → 8673, ikut DN dan buku TONNAGE PTAN' + K) }; })
        .concat(rowsOf(D, d8, '-D', function (r) { return { date: '2026-12-23', note: note(r, 'Tarikh dibetulkan: 2026-12-24 → 2026-12-23, ikut tiket kilang 1367891' + K) }; }), rowsOf(L, l8, '-D', function () { return { date: '2026-12-23' }; })) });

    if (write && queue.length) {   // one write per tab, below the last row
      var by = {}; queue.forEach(function (q) { (by[q[0]] = by[q[0]] || []).push(q[1]); });
      Object.keys(by).forEach(function (name) {   // room for the new rows in every tab first, so nothing stops half way
        var sh = ss.getSheetByName(name), need = sh.getLastRow() + by[name].length - sh.getMaxRows();
        if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
      });
      Object.keys(by).forEach(function (name) {
        var sh = ss.getSheetByName(name), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
        sh.getRange(sh.getLastRow() + 1, 1, by[name].length, head.length).setValues(by[name].map(function (row) { return head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }); }));
        out.wrote += by[name].length;
      });
      SpreadsheetApp.flush();
    }
  } finally { if (lock) lock.releaseLock(); PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('fixNight24Dec: ' + JSON.stringify(out)); }
  return out;
}
function fixNight24DecWrite() { return fixNight24Dec(true); }
