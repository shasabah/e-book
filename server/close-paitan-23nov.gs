// ---------------- office one-off: close Paitan 23 Nov from the office ----------------
// YC Lee, 22 Dec 2026 8:55 am: "Ok" (Yasin's phone, 8:46 am: "Not complete · Monday 23 Nov · This day is too old to
// key on the phone — ask the office").
// 23 Nov was one of Paitan's first trial chits (MC-PTAN-P19-20261123-1, 21 present). Its harvest was loaded on 17 Dec
// from the Paitan FFB Bunches book (6 harvesters, 1,042 bunches, keyed_by IMPORT). The other work of that day is only
// in the estate book, and November pay was done from the estate spreadsheet. It is the one Paitan day still open.
// Closing it changes no bunches, no man-days and no pay. New row only (Rule 4).
// Run 22 Dec 2026 8:58 am on the LIVE sheet: check 6 harvesters, 1,042 bunches; written; checked again: closed.
// closePaitan23Nov() only checks. closePaitan23NovWrite() writes. Running it again changes nothing.
function closePaitan23Nov(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, chit: false, already: false, harvest: 0, bunches: 0, wrote: false };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var D = '2026-11-23', CHIT = 'MC-PTAN-P19-20261123-1';
    standingRows_('FH_CHIT', 'PTAN').forEach(function (r) { if (String(r.date).slice(0, 10) === D && r.chit === CHIT) out.chit = true; });
    standingRows_('FH_WORK', 'PTAN').forEach(function (r) { if (String(r.date).slice(0, 10) === D && r.task_code === 'HA') { out.harvest++; out.bunches += Number(r.bunches) || 0; } });
    var cl = dayCloses_('PTAN'); out.already = !!(cl[D] && cl[D].closed);
    if (!out.chit || out.already || !write) return out;
    if (out.harvest !== 6 || out.bunches !== 1042) { out.stop = 'counts differ from the note'; return out; }
    var sh = roomTab_(ss, 'FH_DAYCLOSE'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var row = { id: 'OFC-PTAN-DC-20261123', date: D, company: 'SPLT', estate: 'PTAN', keyed_by: 'OWNER-FIX', keyed_at: now,
      phone: 'OFFICE', status: 'active', replaces: '', chit: CHIT, kind: 'close', closed_by: 'OWNER-FIX', closed_at: now,
      checks: 'Hari percubaan Nov · tuai dari buku FFB Paitan Nov (6 penuai, 1,042 tandan) · kerja lain dalam buku estet · gaji Nov dari spreadsheet',
      present: 21, bunches: 1042, received_at: now,
      note: 'Ditutup oleh pejabat 22/12 (sah YC Lee): hari percubaan lama, terlalu lama untuk telefon.' };
    sh.appendRow(head.map(function (k) { return plain(row[k] === undefined ? '' : row[k]); }));
    out.wrote = true;
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; CLOSED_MEMO_ = null; if (write) newGen_(); Logger.log('closePaitan23Nov: ' + JSON.stringify(out)); }
  return out;
}
function closePaitan23NovWrite() { return closePaitan23Nov(true); }
