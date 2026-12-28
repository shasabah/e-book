// ---------------- office: Kawananan workers and harvester days, as a record (Brief_Muat_Harian_Kawananan v1.0) ----------------
// YC Lee, 29 Dec 2026, 6:58 am: "Add workers". Kawananan's harvesters go on the people list so that their bunches,
// from the estate's bunches book (PJSB.KWNN FFB BUNCHES, six phase tabs), can be loaded as harvest lines.
// The data is NOT in this file: names and figures live only in the office project's own file (kwnn-data.gs, never on
// GitHub), which defines
//   KWNN_PEOPLE_  = ['code|name|job|sex', ...]
//   KWNN_HA_      = [{ month: 'yyyy-MM', book: '...', days: { 'dd': total to load that day }, rows: ['code|phase|dd:bunches:block,dd:bunches:block', ...] }]
// A record only: Kawananan does not key E-Book, so its people are listed as not active (no chit, no muster, no day
// close is asked of them) and every line is keyed_by IMPORT.
// Count first: a month is written only if every day adds up to the day total given with it. A line already in is
// skipped; a line whose bunches changed in the book gets a new record that replaces the old one (Rule 4).
// kwnnPeople() and kwnnHa() only count. kwnnPeopleWrite() and kwnnHaWrite() write. A second run adds nothing.
var KWNN_GANG_ = { harvester: 'Tuai · Harvest', maintenance: 'Rawatan · Maintenance' };
function kwnnPeople(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, inFile: 0, added: 0, same: 0, refused: [] };
  try {
    if (typeof KWNN_PEOPLE_ === 'undefined') { out.error = 'no_data_file'; return out; }
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), est = 'KWNN', co = ESTATE_COMPANY[est] || 'PJSB', now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var sh = roomTab_(ss, 'LIST_PEOPLE'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], rows = [], mine = {}, other = {}, seen = {};
    standingRows_('LIST_PEOPLE', null).forEach(function (r) { if (r.estate === est) mine[String(r.worker_id)] = true; else other[String(r.worker_id)] = r.estate; });
    out.inFile = KWNN_PEOPLE_.length;
    KWNN_PEOPLE_.forEach(function (s) {
      var p = String(s).split('|'), code = String(p[0] || '').trim(), name = String(p[1] || '').replace(/\s+/g, ' ').trim(), job = String(p[2] || '').trim(), sex = String(p[3] || '').trim().toUpperCase();
      if (!/^KWNN[A-Z]{1,2}\d{6}$/.test(code) || !name) { out.refused.push({ code: code, why: 'kod atau nama tidak lengkap' }); return; }
      if (seen[code]) { out.refused.push({ code: code, why: 'kod dua kali dalam fail' }); return; }
      seen[code] = true;
      if (other[code]) { out.refused.push({ code: code, why: 'kod sudah ada di ' + other[code] }); return; }
      if (mine[code]) { out.same++; return; }
      mine[code] = true; out.added++;
      var row = { id: 'PPL-' + est + '-IMP-' + code, date: now.slice(0, 10), company: co, estate: est, keyed_by: IMPORT_BY, keyed_at: now, phone: 'office', status: 'active', replaces: '',
        received_at: now, worker_id: code, name: name, job: job, gang: KWNN_GANG_[job.toLowerCase()] || (/driver/i.test(job) ? 'Pemandu · Driver' : ''), sex: sex === 'M' || sex === 'F' ? sex : '', mandor: 'N', active: 'N' };
      rows.push(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    });
    if (out.refused.length) { out.error = 'refused'; return out; }   // all or nothing
    if (write && rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setValues(rows);
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; if (write) newGen_(); }
  Logger.log('kwnnPeople: ' + JSON.stringify(out) + ' (live sheet only)');
  return out;
}
function kwnnPeopleWrite() { return kwnnPeople(true); }

function kwnnBlock_(b) { var m = /^(\d{1,2})([AB]?)$/.exec(String(b).trim().toUpperCase()); return m ? ('0' + m[1]).slice(-2) + m[2] : ''; }
function kwnnHa(write) {
  var was = PRACTICE_, out = { book: '', write: !!write, months: [], days: 0, bunches: 0, same: 0, changed: 0, notOnList: [], badLine: 0, dayOff: [] };
  try {
    if (typeof KWNN_HA_ === 'undefined') { out.error = 'no_data_file'; return out; }
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), est = 'KWNN', co = ESTATE_COMPANY[est] || 'PJSB', now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var sh = roomTab_(ss, 'FH_WORK'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], rows = [];
    var listed = {}; standingRows_('LIST_PEOPLE', est).forEach(function (r) { listed[String(r.worker_id)] = true; });
    var have = {}; standingRows_('FH_WORK', est).forEach(function (r) { if (r.task_code === HARVEST_CODE) have[String(r.worker_id) + '|' + String(r.date).slice(0, 10) + '|' + String(r.block).replace(/^'/, '')] = r; });
    KWNN_HA_.forEach(function (mo) {
      var byDay = {}, add = [], stamp = now.replace(/[^0-9]/g, '');
      out.months.push(mo.month);
      mo.rows.forEach(function (s) {
        var p = String(s).split('|'), w = p[0], ph = p[1];
        if (!listed[w]) { if (out.notOnList.indexOf(w) < 0) out.notOnList.push(w); return; }
        String(p[2] || '').split(',').forEach(function (x) {
          var y = x.split(':'), dd = ('0' + y[0]).slice(-2), b = Number(y[1]), blk = kwnnBlock_(y[2]), date = mo.month + '-' + dd;
          if (!/^\d{2}$/.test(dd) || !(b > 0) || b !== Math.round(b) || !blk) { out.badLine++; return; }
          byDay[dd] = (byDay[dd] || 0) + b;
          var k = w + '|' + date + '|' + blk, old = have[k];
          var note = 'Data harian Drive: buku ' + (mo.book || 'PJSB.KWNN FFB BUNCHES') + '. Fasa ' + ph + '. Brief_Muat_Harian_Kawananan.';
          var row = { id: 'IMP-' + est + '-HA-' + w + '-' + mo.month.slice(2, 4) + mo.month.slice(5, 7) + dd + '-' + blk, date: date, company: co, estate: est, keyed_by: IMPORT_BY, keyed_at: now,
            phone: '', status: 'active', replaces: '', chit: '', worker_id: w, task_code: HARVEST_CODE, block: blk, lot: '', qty: '', unit: '',
            bunches: b, confirmed_by: '', confirmed_at: '', bags: '', machine: '', meter_start: '', meter_end: '', hours: '', note: note, received_at: now };
          if (old) {
            if (Number(old.bunches) === b) { out.same++; return; }
            out.changed++; row.id = row.id + '-P' + stamp; row.replaces = old.id; row.note = note + ' Pembetulan: buku diubah selepas dimuat.';
          } else out.days++;
          have[k] = row; out.bunches += b; add.push(row);
        });
      });
      // count first: every day of the month must add up to the total given with the data
      var off = [];
      Object.keys(mo.days || {}).concat(Object.keys(byDay)).forEach(function (dd) { if (Number((mo.days || {})[dd] || 0) !== Number(byDay[dd] || 0) && off.indexOf(dd) < 0) off.push(dd); });
      if (off.length) { off.sort().forEach(function (dd) { out.dayOff.push(mo.month + '-' + dd); }); return; }
      add.forEach(function (row) { rows.push(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); });
    });
    if (out.notOnList.length || out.badLine || out.dayOff.length) { out.error = 'not_written'; return out; }   // all or nothing
    if (write && rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setValues(rows);
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; if (write) newGen_(); }
  Logger.log('kwnnHa: ' + JSON.stringify(out) + ' (live sheet only)');
  return out;
}
function kwnnHaWrite() { return kwnnHa(true); }
