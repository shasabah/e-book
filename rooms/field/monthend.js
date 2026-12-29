// Field & Harvest: Laporan › Bulanan › Tutup bulan · the month end check (Brief_Semakan_Harian_Mingguan_Bulanan v1.0, M1 and M2;
// sample "E-Book daily board", agreed by YC Lee 29 Dec 2026 10:26 pm).
// 1 · Bulan lengkap? every working day has its chit, its work and its day close. 2 · Tan sama? tonnes by block = mill tickets =
// HQ's own file (she keys one figure an estate). SAHKAN BULAN opens when both are clear; the office checks again and writes what
// it checked. The month's pay waits for the sign. Nothing here changes a daily record; a correction after the sign is a new record
// and shows as changed. The office gives the days and the tonnes (action tb); the phone leaves out the public holidays it knows.
// Behind Ciri baru "Tutup bulan" (tutupbulan). Ibu Pejabat and Pemilik act; a Pengurus only reads.
(function () {
  window.EA = window.EA || {}; EA.fh = EA.fh || {};
  var el, ctx, month = '', data = null, busy = false, msg = '', typed = {}, asked = '';
  function t(b, e) { return EA.t(b, e); }
  function esc(s) { return EA.ui.esc(s); }
  function f2(n) { return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function add(d, n) { var x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); }
  function mAdd(m, n) { var y = Number(m.slice(0, 4)), k = Number(m.slice(5, 7)) - 1 + n; y += Math.floor(k / 12); k = ((k % 12) + 12) % 12; return y + '-' + ('0' + (k + 1)).slice(-2); }
  function hol(d) { return (EA.lists.holidays || []).indexOf(d) >= 0; }
  function rest(d) { return new Date(d + 'T00:00:00').getDay() === 0 || hol(d); }
  function mName(m) { return t('Januari Februari Mac April Mei Jun Julai Ogos September Oktober November Disember', 'January February March April May June July August September October November December').split(' ')[Number(m.slice(5, 7)) - 1] + ' ' + m.slice(0, 4); }
  function day(d) { return t('Ahd Isn Sel Rab Kha Jum Sab', 'Sun Mon Tue Wed Thu Fri Sat').split(' ')[new Date(d + 'T00:00:00').getDay()] + ' ' + Number(d.slice(8, 10)) + '/' + Number(d.slice(5, 7)); }
  function limit(m) { var d = mAdd(m, 1) + '-01', n = 0; for (;; d = add(d, 1)) if (!rest(d) && ++n === 2) return d; }   // 12 noon on the 2nd working day of the next month
  function holidays(m) { var out = [], d = m + '-01'; for (; d.slice(0, 7) === m; d = add(d, 1)) if (hol(d)) out.push(d); return out; }
  var STEP = { chit: ['Chit pagi', 'Morning chit'], work: ['Kerja', 'Day\'s work'], close: ['Tutup hari', 'Day close'] };
  function missing(s) {
    var out = [];
    s.days.forEach(function (x) {
      if (!x.chit) { if (!rest(x.d)) out.push({ d: x.d, s: 'chit' }); return; }
      if (!x.work) out.push({ d: x.d, s: 'work' });
      if (!x.close) out.push({ d: x.d, s: 'close' });
    });
    return out;
  }
  function due(s) { return s.days.filter(function (x) { return x.chit || !rest(x.d); }).length; }
  function when(at) { var x = String(at || ''); return Number(x.slice(8, 10)) + '/' + Number(x.slice(5, 7)) + ', ' + x.slice(11, 16); }
  function near(a, b) { return Math.abs(Number(a) - Number(b)) < 0.006; }
  function match(s) { return s.same && !!s.wawa && near(s.wawa.v, s.mtTicket); }
  function done(s) { return !!s.signed && !s.changed; }
  function ready(s) { return !missing(s).length && match(s); }

  function load(force) {
    if (!EA.sendLink() || !navigator.onLine) return;
    if (!force && asked === month + ctx.estate) return;
    asked = month + ctx.estate; busy = true;
    EA.ask('tb', { estate: ctx.estate, month: month }).then(function (r) {
      busy = false; if (r && r.month === month) { data = r; EA.local.set('fh.tb.' + month, r); }
      if (el && document.body.contains(el) && !el.hidden && el.querySelector('#tb')) draw();
    }, function () { busy = false; });
  }
  function send(then) { if (navigator.onLine && EA.sendLink()) EA.send().then(function () { load(true); if (then) then(); }, function () {}); }

  function daysCard() {
    var n = 0, h = data.estates.map(function (s) {
      var M = missing(s); n += M.length;
      if (!M.length) return '<p class="tb-ok">✓ ' + esc(EA.lists.estateName(s.e)) + ' ' + due(s) + ' / ' + due(s) + t(' hari', ' days') + '</p>';
      return M.slice(0, 12).map(function (x) {
        var who = x.s === 'work' && EA.keraniKerja && EA.keraniKerja(s.e) ? s.clerk || t('Kerani', 'Clerk') : s.staff || t('Staf bertugas', 'Staff in charge');
        return '<div class="tb-it"><span><b>' + esc(EA.lists.estateName(s.e)) + ' · ' + day(x.d) + '</b><small>' + t(STEP[x.s][0], STEP[x.s][1]) + ' · ' + esc(who) + '</small></span><span class="tb-bad">' + t('BELUM', 'MISSING') + '</span></div>';
      }).join('') + (M.length > 12 ? '<p class="hint">' + t('dan ', 'and ') + (M.length - 12) + t(' lagi di ', ' more at ') + esc(EA.lists.estateName(s.e)) + '</p>' : '');
    }).join('');
    return '<section class="card" id="tb-1"><div class="tb-r"><h2>1 · ' + t('Bulan lengkap?', 'Is the month complete?') + '</h2><b class="' + (n ? 'tb-bad' : 'tb-okc') + '" id="tb-n1">' + (n ? n + t(' belum', ' missing') : '✓') + '</b></div>' +
      '<p class="hint">' + t('Setiap hari kerja mesti ada chit, Kerja dan Tutup hari. Orang yang dinamakan membetulkannya di skrin biasa.', 'Every working day needs its chit, its work and its day close. The person named corrects it on the usual screen.') + '</p>' + h + '</section>';
  }
  function tonnesCard() {
    var ok = data.estates.every(match);
    var h = data.estates.map(function (s) {
      var k = month + s.e, v = typed[k] != null ? typed[k] : s.wawa ? String(s.wawa.v) : '', w = parseFloat(v), m = match(s);
      var df = Math.max(Math.abs(s.mtBlock - s.mtTicket), s.wawa ? Math.abs(s.wawa.v - s.mtTicket) : 0);
      return '<div class="tb-e" data-tbe="' + esc(s.e) + '"><div class="tb-r"><b>' + esc(EA.lists.estateName(s.e)) + '</b><span class="' + (m ? 'tb-okc' : 'tb-bad') + '">' + (m ? t('✓ sama', '✓ same') : !s.wawa && s.same ? t('isi angka fail', 'key the file\'s figure') : t('✗ beza ', '✗ differs by ') + f2(df) + ' MT') + '</span></div>' +
        '<div class="tb-kv"><span>' + t('Ikut blok dalam E-Book', 'By block in E-Book') + '</span><b>' + f2(s.mtBlock) + '</b><span>' + t('Tiket kilang', 'Mill tickets') + ' (' + s.n + ')</span><b>' + f2(s.mtTicket) + '</b>' +
        '<label for="tb-w-' + esc(s.e) + '">' + t('Fail Ibu Pejabat', 'HQ\'s file') + '</label>' + (data.can ? '<input class="text-input tb-in" id="tb-w-' + esc(s.e) + '" data-tbw="' + esc(s.e) + '" inputmode="decimal" value="' + esc(v) + '">' : '<b>' + (s.wawa ? f2(s.wawa.v) : '—') + '</b>') + '</div>' +
        (data.can && v !== '' && isFinite(w) && (!s.wawa || !near(s.wawa.v, w)) ? '<button type="button" class="btn btn-ghost tb-sv" data-tbs="' + esc(s.e) + '">SAVE THE FIGURE<small>SIMPAN ANGKA</small></button>' : s.wawa ? '<p class="hint">' + esc(s.wawa.by) + ' · ' + esc(when(s.wawa.at)) + '</p>' : '') +
        s.noBlock.map(function (x) { return '<div class="tb-it"><span><b>' + t('Tiket ', 'Ticket ') + esc(x.no) + ' · ' + f2(x.mt) + ' MT</b><small>' + t('belum ada blok: DN ', 'no block yet: DN ') + esc(x.dn || '—') + t(' belum diisi · ', ' not keyed · ') + esc(s.staff || t('Staf bertugas', 'Staff in charge')) + '</small></span><span class="tb-bad">›</span></div>'; }).join('') + '</div>';
    }).join('');
    return '<section class="card" id="tb-2"><div class="tb-r"><h2>2 · ' + t('Tan sama?', 'Do the tonnes match?') + '</h2><b class="' + (ok ? 'tb-okc' : 'tb-bad') + '" id="tb-n2">' + (ok ? '✓' : t('TIDAK SAMA', 'NOT THE SAME')) + '</b></div>' +
      '<p class="hint">' + t('Tiga angka mesti sama. Ibu Pejabat isi satu angka sahaja setiap ladang: jumlah dalam failnya.', 'Three figures must agree. HQ keys one figure an estate: the total in her own file.') + '</p>' + h + '</section>';
  }
  function signCard() {
    var E = data.estates, all = E.length && E.every(done), go = data.over && E.length && E.every(ready) && !all, ch = E.filter(function (s) { return s.changed; });
    var h = ch.map(function (s) { return '<p class="msg">' + esc(EA.lists.estateName(s.e)) + ': ' + t('rekod berubah selepas disahkan, ', 'a record changed after the sign, ') + f2(s.signed.v) + ' → ' + f2(s.mtTicket) + ' MT. ' + t('Sahkan semula.', 'Sign again.') + '</p>'; }).join('');
    if (all) { var s0 = E[0].signed; return h + '<div class="tb-box g" id="tb-signed"><b>✓ ' + t('Bulan disahkan', 'Month signed') + ' · ' + esc(s0.by) + ' · ' + esc(when(s0.at)) + (s0.ver > 1 ? ' · ' + t('versi ', 'version ') + s0.ver : '') + '</b><br>' + mName(month) + t(' lulus untuk gaji. Pembetulan selepas ini ialah rekod baru dan ditunjuk di sini.', ' is passed for pay. A correction after this is a new record and shows here.') + '</div>'; }
    if (!data.can) return h + '<p class="hint">' + t('Ibu Pejabat mengesahkan bulan.', 'HQ signs the month.') + '</p>';
    return h + '<div class="bottom-bar"><button type="button" class="btn btn-main" id="tb-sign"' + (go ? '' : ' disabled') + '>SIGN THE MONTH<small>SAHKAN BULAN</small></button></div><p class="hint" id="tb-why">' +
      (!data.over ? t('Bulan belum tamat. Semakan ini setakat semalam.', 'The month is not over. This check is up to yesterday.') : go ? t('Semua sama. Boleh disahkan.', 'All clear. It can be signed.') : t('Terbuka bila 1 dan 2 hijau. Gaji bulan ini tunggu ini. Lepas had, Pemilik diberitahu.', 'Opens when 1 and 2 are green. The month\'s pay waits for it. After the limit the Owner is told.')) + '</p>';
  }
  function draw() {
    var today = EA.today(), lim = limit(month), late = today > lim || (today === lim && new Date().getHours() >= 12);
    var head = '<div class="room-top"><button type="button" class="back-btn" id="tb-back">‹ BACK<small>‹ BALIK</small></button><div class="grow"><h1>' + t('Tutup bulan', 'Month end') + '</h1><span class="brand-sub">' + t('Semua ladang anda', 'All your estates') + '</span></div></div>';
    var nav = '<div class="tb-nav"><button type="button" id="tb-prev" aria-label="' + t('Bulan sebelum', 'Month before') + '">‹</button><b id="tb-m">' + mName(month) + '</b><button type="button" id="tb-next" aria-label="' + t('Bulan selepas', 'Month after') + '"' + (month >= today.slice(0, 7) ? ' disabled' : '') + '>›</button></div>';
    var body;
    if (!data) body = '<p class="hint" id="tb-wait">' + (busy ? t('Memuat…', 'Loading…') : t('Belum dimuat. Perlu isyarat.', 'Not loaded yet. Needs signal.')) + '</p>';
    else if (!data.estates.length) body = '<p class="hint" id="tb-none">' + t('Tiada ladang dengan rekod untuk bulan ini.', 'No estate has records for this month.') + '</p>';
    else body = (data.over && !data.estates.every(done) ? '<div class="tb-box ' + (late ? 'b' : 'a') + '" id="tb-lim"><b>' + t('Had: 12:00 tengah hari, ', 'Limit: 12 noon, ') + day(lim) + (late ? t(' · sudah lepas', ' · passed') : '') + '</b></div>' : '') +
      (msg ? '<p class="msg" id="tb-msg" role="alert">' + esc(msg) + '</p>' : '') + daysCard() + tonnesCard() + signCard() + '<p class="hint">' + t('Dari pejabat ', 'From the office ') + esc(String(data.at || '').slice(11, 16)) + '</p>';
    el.innerHTML = '<div id="tb">' + head + nav + body + '</div>';
    el.querySelector('#tb-back').onclick = function () { location.hash = ''; };
    el.querySelector('#tb-prev').onclick = function () { go(mAdd(month, -1)); };
    el.querySelector('#tb-next').onclick = function () { go(mAdd(month, 1)); };
    el.querySelectorAll('[data-tbw]').forEach(function (i) { i.oninput = function () { var v = i.value.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'); i.value = v; typed[month + i.dataset.tbw] = v; var b = el.querySelector('[data-tbs="' + i.dataset.tbw + '"]'); if (!b) { var p = i.selectionStart; draw(); var j = el.querySelector('[data-tbw="' + i.dataset.tbw + '"]'); if (j) { j.focus(); try { j.setSelectionRange(p, p); } catch (e) {} } } }; });
    el.querySelectorAll('[data-tbs]').forEach(function (b) { b.onclick = function () { saveFigure(b.dataset.tbs); }; });
    var sg = el.querySelector('#tb-sign'); if (sg) sg.onclick = sign;
  }
  function go(m) { month = m; data = EA.local.get('fh.tb.' + m, null); msg = ''; asked = ''; draw(); load(true); }
  function saveFigure(e) {
    var v = parseFloat(typed[month + e]); if (!isFinite(v) || v < 0) return;
    EA.save('FH_FORMCHECK', 'FH', e, { month: month, form: 'TB', kind: 'wawa', result: String(Math.round(v * 100) / 100), note: '' });
    var s = data.estates.filter(function (x) { return x.e === e; })[0]; if (s) s.wawa = { v: Math.round(v * 100) / 100, by: ctx.user.name, at: EA.today() + ' ' + EA.ui.hhmm(new Date()) };   // shown at once; the office's answer replaces it
    delete typed[month + e]; EA.ui.toast(t('Angka disimpan', 'Figure saved')); draw(); send();
  }
  function sign() {
    var E = data.estates; if (!data.over || !E.every(ready)) return;
    EA.ui.openSheet('<h2 id="sheet-title">' + t('Sahkan ', 'Sign ') + mName(month) + '?</h2><p>' + t('Semua hari lengkap dan tan sama. Selepas ini bulan lulus untuk gaji.', 'Every day is complete and the tonnes match. After this the month is passed for pay.') + '</p>' +
      E.map(function (s) { return '<div class="tb-r"><span>' + esc(EA.lists.estateName(s.e)) + '</span><b>' + f2(s.mtTicket) + ' MT</b></div>'; }).join('') +
      '<div class="actions"><button type="button" class="btn btn-ghost btn-back" id="tb-no">‹ BACK<small>‹ BALIK</small></button><button type="button" class="btn btn-ok" id="tb-yes">SIGN<small>SAHKAN</small></button></div>',
      function (sh) {
        sh.querySelector('#tb-no').onclick = EA.ui.closeSheet;
        sh.querySelector('#tb-yes').onclick = function () {
          var H = JSON.stringify(holidays(month));
          try { EA.batchStart(); E.forEach(function (s) { if (!done(s)) EA.save('FH_FORMCHECK', 'FH', s.e, { month: month, form: 'TB', kind: 'signed', result: '', note: H }); }); EA.batchEnd(); } catch (e) { EA.batchCancel(); throw e; }
          EA.ui.closeSheet(); msg = navigator.onLine ? t('Menghantar ke pejabat…', 'Sending to the office…') : t('Disimpan di telefon. Pejabat menyemak dan mengesahkan bila ada isyarat.', 'Saved on the phone. The office checks and signs once there is signal.'); draw();
          send(function () { msg = ''; });
        };
      });
  }
  window.addEventListener('ea:refused', function () { if (el && document.body.contains(el) && !el.hidden && el.querySelector('#tb')) { msg = t('Pejabat tidak mengesahkan: rekod berubah. Lihat 1 dan 2 semula.', 'The office did not sign: a record changed. Look at 1 and 2 again.'); load(true); draw(); } });

  EA.fh.monthend = {
    on: function (u) { return !!u && ['HQ', 'Owner', 'Manager'].indexOf(u.role) >= 0 && (u.estates || []).some(function (e) { return !!(EA.baru && EA.baru('tutupbulan', e)); }); },
    render: function (container, c) {
      el = container; ctx = c;
      var td = EA.today(); month = month || (Number(td.slice(8, 10)) <= 15 ? mAdd(td.slice(0, 7), -1) : td.slice(0, 7));   // in the first half of a month, the month just ended
      data = EA.local.get('fh.tb.' + month, null); msg = ''; asked = ''; draw(); load(true);
    },
    reset: function () { month = ''; typed = {}; }
  };
})();
