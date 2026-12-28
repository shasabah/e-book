// Pentadbir · Admin (v1.16). The Owner's page: Ringkasan (summary per estate), Telefon (every device),
// Masalah (errors and refused saves), Suis (trial switches, in order). HQ sees Ringkasan only.
// It only reads what the office sheet already holds; the last answer is kept on the phone so the
// page shows at once and refreshes behind.
window.EA = window.EA || {};
EA.roomViews = EA.roomViews || {};
(function () {
  var el = null, ctx = null, busy = {}, err = {}, month = false;
  var PARTS = { summary: 'adminSummary', phones: 'adminPhones', problems: 'adminProblems', switches: 'adminSwitches', log: 'adminLog' };
  var ICON = {
    summary: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    phones: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    problems: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    switches: '<rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="17" cy="12" r="3"/>'
  };
  var ERR = {
    offline: ['Tiada isyarat. Ini maklumat terakhir di telefon.', 'No signal. This is the last information on the phone.'],
    nolink: ['Skrin ini perlu pautan hantar dan isyarat.', 'This screen needs the sending link and signal.'],
    busy: ['Pejabat sibuk. Cuba lagi sebentar.', 'The office is busy. Try again in a moment.'],
    not_allowed: ['Hanya Pemilik boleh buka bahagian ini.', 'Only the Owner can open this part.'],
    not_in_practice: ['Tidak boleh dalam Latihan. Tekan KELUAR LATIHAN dahulu.', 'Not in practice. Press LEAVE PRACTICE first.'],
    test_user: ['PIN ujian tidak boleh buka Pentadbir. Masuk dengan PIN anda sendiri.', 'A test PIN cannot open Admin. Log in with your own PIN.'],
    not_ready: ['Belum boleh: semua orang sebenar mesti masuk sekali dahulu.', 'Not yet: every real person must log in once first.'],
    order: ['Ikut turutan: 1 → 2 → 3.', 'Follow the order: 1 → 2 → 3.'],
    removed: ['Ini sudah dibuang demi keselamatan.', 'This was removed for safety.'],
    unknown_action: ['Skrip pejabat belum dikemas kini.', 'The office script is not updated yet.'],
    slow: ['Google lambat menjawab. Cuba lagi sebentar.', 'Google is slow to answer. Try again in a moment.'],
    office_error: ['Pejabat ada masalah. Cuba lagi; jika berulang, beritahu Yu Chen.', 'The office had a problem. Try again; if it keeps happening, tell Yu Chen.']
  };
  function esc(s) { return EA.ui.esc(s); }
  function t(bm, en) { return EA.t(bm, en); }
  function errText(e) { var m = ERR[e] || ['Pejabat menolak: ' + e, 'Office refused: ' + e]; return t(m[0], m[1]); }
  function owner() { return ctx && ctx.user.role === 'Owner'; }
  // 1.128: the User keeper (an HQ login the Owner names) also opens Telefon.
  function keeper() { return !!(ctx && EA.userKeeper && EA.userKeeper(ctx.user)); }
  function part() { var s = ctx.screen || 'summary'; return owner() && PARTS[s] ? s : keeper() && s === 'phones' ? s : 'summary'; }
  function cacheKey(p) { return 'ea.admin.' + p + '.' + ctx.user.code; }
  function cached(p) { return EA.local.get(cacheKey(p), null); }
  function hhmm(s) { return String(s || '').slice(11, 16); }
  function dshort(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? Number(m[3]) + ' ' + EA.t(EA.ui.monBm, EA.ui.monEn)[Number(m[2]) - 1] : String(s || '');
  }
  function when(s) { var td = EA.today(); return String(s || '').slice(0, 10) === td ? hhmm(s) : dshort(s) + ' ' + hhmm(s); }

  async function load(p, action, extra) {
    if (!action && busy[p]) return null;   // v1.19: already asking for this part
    busy[p] = true; draw();
    var j = await EA.askFull(action || PARTS[p], extra || {});
    busy[p] = false;
    if (j && j.ok) { err[p] = ''; j.loadedAt = Date.now(); EA.local.set(cacheKey(p), j); }
    else err[p] = (j && j.error) || 'busy';
    draw();
    return j;
  }

  function bar(active) {
    return '';   // v1.66: the four tiles in Senarai open these pages; the strip here repeated them
    var n = (cached('problems') || {}).fresh || 0;
    return '<nav class="tabs adm-tabs" aria-label="' + t('Skrin', 'Screens') + '">' +   // v1.62: a strip at the top; the bottom is the four tabs
      [['summary', '', 'Ringkasan', 'Summary'], ['phones', '/phones', 'Telefon', 'Phones'], ['problems', '/problems', 'Masalah', 'Problems'], ['switches', '/switches', 'Suis', 'Switches']].map(function (it) {
        return '<a href="#admin' + it[1] + '"' + (active === it[0] ? ' aria-current="page"' : '') + ' data-tab="' + it[0] + '">' +
          (it[0] === 'problems' && n ? '<span class="adm-cnt">' + n + '</span>' : '') +
          '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[it[0]] + '</svg>' +
          '<span class="bm">' + it[2] + '</span><span class="en">' + it[3] + '</span></a>';
      }).join('') + '</nav>';
  }
  function top(p) {
    var names = { summary: t('Ringkasan', 'Summary'), phones: t('Telefon', 'Phones'), problems: t('Masalah', 'Problems'), switches: t('Suis', 'Switches'), log: t('Rekod perubahan', 'Change log') };
    var c = cached(p), line = names[p] + (busy[p] ? ' · ' + t('memuat…', 'loading…') : c && c.at ? ' · ' + t('dimuat ', 'loaded ') + hhmm(c.at) : '');
    return '<div class="room-top"><button type="button" class="back-btn" id="ad-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<div class="grow"><h1>' + t('Pentadbir', 'Admin') + '</h1><span class="brand-sub">' + esc(line) + '</span></div>' +
      '<button type="button" class="btn btn-ghost adm-reload" id="ad-reload"' + (busy[p] ? ' disabled' : '') + '>↻</button></div>';
  }
  function note(p) { return err[p] ? '<p class="warn">' + esc(errText(err[p])) + '</p>' : ''; }

  // ---------- Ringkasan ----------
  function kpi(cls, big, small) { return '<div class="adm-k ' + (cls || '') + '"><b>' + big + '</b><span>' + small + '</span></div>'; }
  function flag(c, html) { return '<div class="adm-flag"><i class="adm-dot ' + c + '"></i><div>' + html + '</div></div>'; }
  function summaryHtml() {
    var d = cached('summary');
    var h = '<div class="us-pills adm-pills"><button type="button" data-month="0" aria-pressed="' + !month + '">' + t('Hari ini', 'Today') + '</button>' +
      '<button type="button" data-month="1" aria-pressed="' + month + '">' + t('Bulan ini', 'This month') + '</button></div>';
    if (!d) return h + (busy.summary ? '<div class="card"><p class="hint">' + t('Memuat dari pejabat…', 'Loading from the office…') + '</p></div>' : '');
    (d.cards || []).forEach(function (c) {
      var est = (EA.lists.estates || []).find(function (x) { return x.code === c.estate; }), nm = est ? est.name : c.estate;
      if (!c.used) { h += '<div class="card adm-card"><h2>' + esc(nm) + ' (' + c.estate + ')<small>' + t('belum guna app', 'not using the app yet') + '</small></h2></div>'; return; }
      h += '<div class="card adm-card"><h2>' + esc(nm) + ' (' + c.estate + ')<small>' + (c.live ? t('Digunakan', 'In use') : t('Ujian', 'Test')) + ' · ' + esc(month ? c.month : dshort(c.today)) + '</small></h2><div class="adm-kpi">';
      if (!month) {
        h += kpi(c.chitAt ? (c.chitAt <= '07:30' ? 'ok' : 'warn') : 'bad', c.chitAt ? '✓ ' + esc(c.chitAt) : t('Belum', 'Not yet'), t('Chit pagi', 'Morning chit')) +
          kpi(c.workDone ? 'ok' : 'warn', c.workDone ? '✓' : t('Belum', 'Not yet'), t('Kerja harian', "Day's work")) +
          kpi('', c.total ? c.present + ' / ' + c.total : '–', t('Hadir', 'Present')) +
          kpi('', String(c.bunchesToday || 0), t('Tandan hari ini', 'Bunches today')) +
          kpi('', String(c.mtMonth || 0), t('MT bulan ini', 'MT this month')) +
          kpi('', c.abw ? String(c.abw) : '–', t('ABW kg', 'ABW kg'));
      } else {
        h += kpi('', String(c.mtMonth || 0), t('MT bulan ini', 'MT this month')) +
          kpi('', c.abw ? String(c.abw) : '–', t('ABW kg', 'ABW kg')) +
          kpi('', String(c.chitDays || 0), t('Hari ada chit', 'Days with a chit')) +
          kpi(c.late ? 'warn' : 'ok', String(c.late || 0), t('Chit lewat 9 pagi', 'Chit after 9 am')) +
          kpi(c.corrections ? 'warn' : 'ok', String(c.corrections || 0), t('Pembetulan', 'Corrections')) +
          kpi(c.alertsOpen ? 'bad' : 'ok', (c.alerts - c.alertsOpen) + ' / ' + c.alerts, t('Amaran dijawab', 'Alerts answered'));
      }
      h += '</div>';
      var nt = c.noTicket || [];
      if (nt.length) h += flag('r', '<b>' + nt.length + ' ' + t('lori', 'lorry') + '</b> ' + t('tiada tiket kilang', 'without a mill ticket') + ' (' + nt.slice(0, 3).map(function (x) { return 'DN ' + esc(x.dn || '?') + ', ' + esc(dshort(x.date)); }).join('; ') + ')');
      if (c.field || c.ramp) h += flag('a', '<b>' + t('Baki:', 'Left over:') + '</b> ' + t('ladang ', 'field ') + c.field + ' · ramp ' + c.ramp + ' ' + t('tandan', 'bunches'));
      if (c.below) h += flag('a', '<b>' + c.below + ' ' + t('kerja', 'jobs') + '</b> ' + t('tidak siap', 'not done') + ' (' + esc(dshort(c.belowDate)) + ')');
      if (c.alertsOpen) h += flag('r', '<b>' + c.alertsOpen + ' ' + t('amaran', 'alerts') + '</b> ' + t('belum dijawab', 'not answered'));
      if (!nt.length && !c.field && !c.ramp && !c.below && !c.alertsOpen) h += flag('g', t('Tiada perkara perlu tindakan.', 'Nothing needs action.'));
      else h += flag('g', t('Pembetulan ', 'Corrections ') + (c.corrections || 0) + ' · ' + t('lewat ', 'late ') + (c.late || 0) + ' ' + t('hari', 'days'));
      h += '</div>';
    });
    return h;
  }

  // ---------- Telefon ----------
  function phonesHtml() {
    var d = cached('phones');
    if (!d) return busy.phones ? '<div class="card"><p class="hint">' + t('Memuat dari pejabat…', 'Loading from the office…') + '</p></div>' : '';
    var now = Date.now(), h = '<div class="card"><h2>' + t('Peranti', 'Devices') + '<small>' + (d.phones || []).length + '</small></h2>';
    (d.phones || []).forEach(function (p) {
      var s = p.seen, cls = 'r2', txt = t('belum pernah masuk', 'never logged in');
      if (s && !s.other) {
        var age = now - new Date(String(s.at).replace(' ', 'T') + ':00+08:00').getTime();
        cls = age > 4 * 86400000 ? 'r2' : age > 86400000 ? 'a2' : 'g2';   // 1.128: red after 4 days (Brief_Senarai_Susun_Semula), amber after 1 day
        txt = when(s.at) + ' · ' + (s.w === '' ? '–' : s.w);
      } else if (s && s.other) { cls = 'a2'; txt = t('dipakai ', 'used by ') + s.other; }
      var old = s && s.v && Number(s.v) < EA.VERSION;
      h += '<button type="button" class="adm-dv" data-phone="' + esc(p.phone) + '"><div><b>' + esc(p.name) + '</b><span><i class="us-code">' + esc(p.phone) + '</i> ' +
        (p.label ? esc(p.label) : '<em>' + t('tiada nama peranti', 'no device name') + '</em>') + (s && s.v ? ' · v' + esc(s.v) : '') + (old ? ' <b class="adm-old">' + t('versi lama', 'old version') + '</b>' : '') + '</span></div>' +
        '<i class="adm-st ' + cls + '">' + esc(txt) + '</i></button>';
    });
    if (!(d.phones || []).length) h += '<p class="hint">' + t('Belum ada peranti.', 'No devices yet.') + '</p>';
    // v1.90 Latihan satu login: how much of today's office work is practice, and who practised today.
    var pu = d.practiceUse;
    if (pu) {
      var pct = pu.all ? Math.round(100 * pu.req / pu.all) : 0;
      h += '</div><div class="card"><h2>' + t('Latihan hari ini', 'Practice today') + '<small>' + (pu.who || []).length + ' ' + t('orang', 'people') + '</small></h2>' +
        '<p class="adm-lat">' + t(pu.req + ' panggilan ke pejabat daripada kira-kira ' + pu.all + ' hari ini (' + pct + '%) · ' + pu.rec + ' rekod latihan',
          pu.req + ' office calls out of about ' + pu.all + ' today (' + pct + '%) · ' + pu.rec + ' practice records') + '</p>';
      (pu.who || []).forEach(function (x) { h += '<div class="adm-dv"><div><b>' + esc(x.name) + '</b><span>' + esc(x.code) + '</span></div><i class="tag-practice">' + esc(x.at) + '</i></div>'; });
    }
    // v1.24 Mod Latihan: practice users apart; their logins never change the device lines above.
    if ((d.practice || []).length) {
      h += '</div><div class="card"><h2>' + t('Latihan', 'Practice') + '<small>' + d.practice.length + '</small></h2>';
      d.practice.forEach(function (x) {
        var s = x.seen;
        h += '<div class="adm-dv"><div><b>' + esc(x.name) + '</b><span>' + esc((x.estates || []).join(', ')) + ' · ' + esc(x.code) + '</span></div>' +
          '<i class="tag-practice">' + (s ? esc(when(s.at)) + ' · ' + esc(s.phone) : t('belum guna', 'not used yet')) + '</i></div>';
      });
    }
    h += '</div><p class="hint">' + t('Masa = kali terakhir sampai ke pejabat · nombor = rekod menunggu di telefon itu. Merah: tiada 4 hari, atau belum pernah masuk; kuning: lebih 1 hari. Versi lama: minta tekan LOAD IT. Tekan satu peranti untuk beri nama.',
      'Time = last reached the office · number = records waiting on that phone. Red: nothing for 4 days, or never logged in; amber: over a day. Old version: ask them to tap LOAD IT. Tap a device to name it.') + '</p>';
    return h;
  }
  function nameDevice(p) {
    var d = (cached('phones') || {}).phones || [], x = d.find(function (q) { return q.phone === p; });
    if (!x) return;
    EA.ui.openSheet('<h2 id="sheet-title">' + esc(x.phone) + ' · ' + esc(x.name) + '</h2>' +
      '<div class="field"><label for="dn-label">' + t('Nama peranti', 'Device name') + '</label><input id="dn-label" class="text-input" maxlength="40" value="' + esc(x.label || '') + '" placeholder="' + t('cth Telefon syarikat Sugut', 'e.g. Sugut company phone') + '"></div>' +
      '<p class="msg" id="dn-err" hidden></p><div class="actions"><button class="btn btn-ghost btn-back" type="button" id="dn-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<button class="btn btn-main" type="button" id="dn-save">SAVE<small>Simpan</small></button></div>' +
      (x.role === 'Owner' || (x.role === 'HQ' && !owner()) ? '' : '<div class="actions"><button class="btn btn-ghost us-bad" type="button" id="dn-unlink">UNLINK THIS PHONE<small>Buang peranti ini</small></button></div>' +
        '<p class="hint">' + t('Telefon hilang atau diganti: kod ini tidak boleh masuk lagi. Peranti lain orang ini terus berfungsi. Dicatat dalam log.', 'Lost or replaced phone: this code can no longer log in. The person\'s other devices keep working. Logged.') + '</p>'), function (s) {
        s.querySelector('#dn-back').onclick = EA.ui.closeSheet;
        var ul = s.querySelector('#dn-unlink');
        if (ul) ul.onclick = async function () {
          if (!ul.dataset.sure) { ul.dataset.sure = '1'; ul.innerHTML = 'YES, UNLINK ' + esc(x.phone) + '<small>Ya, buang ' + esc(x.phone) + '</small>'; return; }
          ul.disabled = true;
          var j = await EA.askFull('userUnlink', { code: x.code, device: x.phone, reason: 'Telefon' });
          if (!j || !j.ok) { ul.disabled = false; var m = s.querySelector('#dn-err'); m.textContent = errText((j && j.error) || 'busy'); m.hidden = false; return; }
          EA.ui.closeSheet(); EA.ui.toast(t('Peranti dibuang', 'Phone unlinked')); load('phones');
        };
        s.querySelector('#dn-save').onclick = async function () {
          this.disabled = true;
          var j = await load('phones', 'adminPhoneName', { device: x.phone, label: s.querySelector('#dn-label').value });
          if (!j || !j.ok) { this.disabled = false; var m = s.querySelector('#dn-err'); m.textContent = errText((j && j.error) || 'busy'); m.hidden = false; return; }
          EA.ui.closeSheet(); EA.ui.toast(t('Disimpan', 'Saved'));
        };
      });
  }

  // ---------- Masalah ----------
  var showAll = false;
  function problemsHtml() {
    var d = cached('problems');
    if (!d) return busy.problems ? '<div class="card"><p class="hint">' + t('Memuat dari pejabat…', 'Loading from the office…') + '</p></div>' : '';
    var list = (d.problems || []).filter(function (x) { return showAll || !x.seen; });
    var h = '<div class="us-pills adm-pills"><button type="button" data-all="0" aria-pressed="' + !showAll + '">' + t('Baru', 'New') + ' (' + (d.fresh || 0) + ')</button>' +
      '<button type="button" data-all="1" aria-pressed="' + showAll + '">' + t('Semua', 'All') + '</button></div><div class="card">';
    if (!list.length) h += '<p class="hint">' + t('Tiada masalah baru.', 'No new problems.') + '</p>';
    list.forEach(function (x) {
      // 1.128: a person's own report first; each problem moves Baru → Dilihat → Dibaiki (versi), and the sender sees it.
      var head = x.kind === 'tanya' ? t('Soalan: ', 'Question: ') + esc(x.message) : x.kind === 'report' ? t('Laporan: ', 'Report: ') + esc(x.message) : x.kind === 'refused' ? t('Ditolak pejabat: ', 'Refused by the office: ') + esc(x.message) : t('Ralat di telefon: ', 'Error on a phone: ') + esc(x.where);
      var st = x.state === 'answered' ? '<i class="pb-st ok">' + t('DIJAWAB', 'ANSWERED') + '</i>' : x.state === 'fixed' ? '<i class="pb-st ok">' + t('DIBAIKI', 'FIXED') + (x.fixedIn ? ' ' + esc(x.fixedIn) : '') + '</i>' : x.state === 'seen' || x.seen ? '<i class="pb-st warn">' + t('DILIHAT', 'SEEN') + '</i>' : '<i class="pb-st bad">' + t('BARU', 'NEW') + '</i>';
      var lap = x.kind === 'report' && x.jenis && EA.lapor && EA.lapor.on();   // Lapor masalah dengan gambar
      if (lap) head = '<span class="lp-no">' + esc(EA.lapor.no(x.id)) + '</span> ' + esc(EA.lapor.kindName(x.jenis)) + (EA.lapor.KIND.some(function (k) { return k[1] === x.message; }) ? '' : ': ' + esc(x.message));
      h += '<div class="adm-pb' + (x.seen ? ' seen' : '') + (x.kind === 'report' || x.kind === 'tanya' ? ' rep' : '') + '"><b>' + head + ' ' + st + '</b>' + (x.kind === 'refused' || x.kind === 'report' || x.kind === 'tanya' ? esc(x.where) : esc(x.message)) +
        (x.answer ? '<span class="bt-ans">' + t('Jawapan: ', 'Answer: ') + esc(x.answer) + '</span>' : '') +
        '<span>' + esc(x.who) + ' · ' + esc(x.phone) + ' · ' + esc(when(x.at)) + (x.version ? ' · v' + esc(x.version) : '') + '</span>' +
        (lap ? '<span class="pb-acts"><button type="button" class="btn btn-ghost" data-pbv="' + esc(x.id) + '">SEE THE PICTURE<small>Lihat gambar' + (x.pics ? ' · +' + Number(x.pics) : '') + '</small></button></span>' : '') +
        (x.state !== 'fixed' ? '<span class="pb-acts">' + (!x.seen ? '<button type="button" class="btn btn-ghost" data-pbs="' + esc(x.id) + '">SEEN<small>Dilihat</small></button>' : '') +
          (x.kind === 'tanya' || lap ? '<button type="button" class="btn btn-main" data-pba="' + esc(x.id) + '">ANSWER<small>Jawab</small></button>' : '') +   // 1.135 Bantuan
          '<button type="button" class="btn btn-ghost" data-pbf="' + esc(x.id) + '">FIXED IN…<small>Dibaiki dalam…</small></button></span>' : '') + '</div>';
    });
    h += '</div>';
    if (d.fresh) h += '<div class="actions"><button class="btn btn-main" type="button" id="pb-seen">ALL SEEN<small>Sudah tengok semua</small></button></div>';
    h += '<p class="hint">' + t('Laporan dari orang dahulu. Yang menghantar nampak langkahnya. Tiada yang dipadam.', 'People\'s reports first. The sender sees each step. Nothing is deleted.') + '</p>';
    return h;
  }

  // ---------- Suis ----------
  function toggle(id, on, ok) { return '<button type="button" class="adm-tg' + (on ? ' on' : '') + '" id="' + id + '"' + (ok ? '' : ' disabled') + ' aria-pressed="' + on + '"></button>'; }
  function switchesHtml() {
    var d = cached('switches');
    if (!d) return busy.switches ? '<div class="card"><p class="hint">' + t('Memuat dari pejabat…', 'Loading from the office…') + '</p></div>' : '';
    var ppl = d.people || [], allIn = ppl.length && ppl.every(function (p) { return p.loggedIn; });
    var pinsOff = !d.testPinsOn, modeOff = !!d.testModeOff, live = (d.live || {})['field-harvest'] || [];
    var h = '<div class="card"><div class="adm-sw"><div><b>1 · ' + t('Tutup PIN ujian', 'Switch off test PINs') + '</b><span>' + t('111111–888888 berhenti di semua telefon', '111111–888888 stop on every phone') + '</span></div>' + toggle('sw-pins', pinsOff, pinsOff || allIn) + '</div>' +
      '<div class="adm-chk">' + (ppl.length ? ppl.map(function (p) { return '<div><i class="' + (p.loggedIn ? 'yes">✓' : 'no">✗') + '</i> ' + esc(p.name) + ' · ' + (p.loggedIn ? t('sudah masuk', 'has logged in') : t('belum pernah masuk', 'never logged in')) + '</div>'; }).join('') :
        '<div><i class="no">✗</i> ' + t('Belum ada Staf, Kerani atau Pengurus sebenar.', 'No real Staff, Clerk or Manager yet.') + '</div>') + '</div></div>';
    h += '<div class="card"><div class="adm-sw"><div><b>2 · ' + t('Mod ujian OFF', 'Test mode OFF') + '</b><span>' + (modeOff ? t('Sudah OFF · tidak boleh dibuka semula di sini', 'Already OFF · cannot be turned on again here') : t('Tiada lagi tanda UJIAN dan PIN contoh', 'No more TEST marks or sample PINs')) + '</span></div>' + toggle('sw-mode', modeOff, !modeOff && pinsOff) + '</div>';
    h += '<p class="hint">' + t('Ikut turutan 1 → 2. Suis yang kelabu menunggu langkah sebelumnya. Setiap suis = satu baris dalam log.', 'Follow the order 1 → 2. A grey switch waits for the step before. Each switch is one line in the log.') + '</p></div>';
    // 1.128 (Brief_Senarai_Susun_Semula, signed 13 Dec 2026): one table instead of many toggles — what is on where, feature
    // down, estate across. Tap a cell; it always asks "Ya?" and writes a line in the log. No SDK column (HQ keys no field work).
    var ests = ctx.user.estates.filter(function (e) { return e !== 'SDK'; });
    var rows = [['live', t('Kerja Ladang', 'Field & Harvest'), live, modeOff], ['rupa', t('Rupa Baru', 'New look'), d.rupaEstates || [], true],
      ['kdn', t('Kerani isi DN', 'Clerk keys the DN'), d.keraniDn || [], true], ['kk', t('Kerani isi Kerja', 'Clerk keys the work'), d.keraniKerja || [], true],
      ['jen', t('Jentera', 'Machines'), d.jentera || [], true]];
    (EA.BARU || []).forEach(function (f) { rows.push(['baru-' + f.key, t(f.bm, f.en), (d.live || {})['baru:' + f.key] || [], true, f]); });
    h += '<div class="card"><h2>' + t('Apa dibuka di mana', 'What is on where') + '</h2><div class="sw-wrap"><table class="sw-tab"><thead><tr><th></th>' + ests.map(function (e) { return '<th>' + esc(e) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        var isBaru = r[0].indexOf('baru-') === 0;
        return '<tr><th scope="row">' + esc(r[1]) + (isBaru ? '<small>' + t('Ciri baru', 'New piece') + '</small>' : '') + '</th>' + ests.map(function (e) {
          var on = r[2].indexOf(e) >= 0, lbl = on ? (isBaru ? 'LIVE' : t('BUKA', 'ON')) : (isBaru ? t('LATIHAN', 'LATIHAN') : t('TUTUP', 'OFF'));
          var id = { live: 'sw-live-', rupa: 'sw-rupa-', kdn: 'sw-kdn-', kk: 'sw-kk-', jen: 'sw-jen-' }[r[0]];
          return '<td><button type="button" class="sw-cell' + (on ? ' on' : isBaru ? ' prac' : '') + '" id="' + (id ? id + e : 'sw-' + r[0] + '-' + e) + '" data-swc="' + r[0] + '" data-est="' + e + '" aria-pressed="' + on + '"' + (r[3] ? '' : ' disabled') + '>' + lbl + '</button></td>';
        }).join('') + '</tr>' + (isBaru && live.length ? (function () {
          // "All": every estate where Kerja Ladang is in use, in one request (all or none).
          var allOn = live.every(function (e) { return r[2].indexOf(e) >= 0; });
          return '<tr class="sw-all"><th></th><td colspan="' + ests.length + '"><button type="button" class="btn btn-ghost" id="sw-baru-' + r[4].key + '" aria-pressed="' + allOn + '">' +
            (allOn ? 'ALL BACK TO LATIHAN<small>Semua ke Latihan · ' + esc(live.join(', ')) + '</small>' : 'LIVE AT EVERY ESTATE IN USE<small>Live di ' + esc(live.join(', ')) + '</small>') + '</button></td></tr>';
        })() : '');
      }).join('') + '</tbody></table></div>' +
      '<p class="hint">' + t('Rekod sama. Tutup = kembali seperti dulu serta-merta, tanpa versi baru. Ciri baru: Latihan dahulu, Live bila Pemilik setuju. "Semua" berlaku di semua ladang atau tiada langsung.', 'Same records. Off = back as before at once, no new version. New pieces: Latihan first, Live on the Owner\'s OK. "All" happens at every estate or at none.') + '</p></div>';
    h += '<div class="card"><h2>' + t('Log suis', 'Switch log') + '</h2>' + ((d.log || []).length ? d.log.map(function (l) { return '<div class="us-logline"><b>' + esc(l.at) + ' · ' + esc(l.by) + '</b><br>' + esc(l.detail) + '</div>'; }).join('') : '<p class="hint">' + t('Belum ada.', 'Nothing yet.') + '</p>') + '</div>';
    return h;
  }
  // 1.119: a new piece Live (or back to Latihan) at every estate where Kerja Ladang is in use, one estate at a time.
  function confirmBaru(f, on, estates) {
    EA.ui.openSheet('<h2 id="sheet-title">' + esc(on ? t('Live: ' + f.bm + '?', 'Live: ' + f.en + '?') : t('Kembali ke Latihan: ' + f.bm + '?', 'Back to Latihan: ' + f.en + '?')) + '</h2><p>' +
      esc(on ? t('Semua di ' + estates.join(', ') + ' guna ini mulai sekarang, dalam 30 minit.', 'Everyone at ' + estates.join(', ') + ' uses it from now, within 30 minutes.') : t('Hanya Latihan dan login Pemilik.', 'Only Latihan and the Owner\'s login.')) + '</p><p class="msg" id="cs-err" hidden></p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="cs-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<button class="btn btn-main" type="button" id="cs-ok">YES<small>Ya</small></button></div>', function (s) {
        s.querySelector('#cs-back').onclick = EA.ui.closeSheet;
        s.querySelector('#cs-ok').onclick = async function () {
          this.disabled = true;
          // 1.128: every estate in one request, all or none (the office checks them all before changing any).
          var j = await load('switches', 'adminSwitch', { which: 'live', on: on, estates: estates, estate: estates[0], room: 'baru:' + f.key });
          if (!j || !j.ok) { this.disabled = false; var m = s.querySelector('#cs-err'); m.textContent = errText((j && j.error) || 'busy'); m.hidden = false; return; }
          EA.ask('switches'); EA.ui.closeSheet(); EA.ui.toast(t('Suis disimpan', 'Switch saved'));
        };
      });
  }
  // 1.128: one cell of the table for a new piece: Live (or back to Latihan) at one estate.
  function cellSwitch(kind, est) {
    if (kind.indexOf('baru-') !== 0) return;
    var key = kind.slice(5), f = (EA.BARU || []).find(function (x) { return x.key === key; }); if (!f) return;
    var d = cached('switches') || {}, on = (((d.live || {})['baru:' + key]) || []).indexOf(est) < 0;
    EA.ui.openSheet('<h2 id="sheet-title">' + esc(on ? t('Live di ' + est + ': ' + f.bm + '?', 'Live at ' + est + ': ' + f.en + '?') : t('Kembali ke Latihan di ' + est + ': ' + f.bm + '?', 'Back to Latihan at ' + est + ': ' + f.en + '?')) + '</h2><p>' +
      esc(on ? t('Semua di ' + est + ' guna ini mulai sekarang, dalam 30 minit.', 'Everyone at ' + est + ' uses it from now, within 30 minutes.') : t('Di ' + est + ': hanya Latihan dan login Pemilik.', 'At ' + est + ': only Latihan and the Owner\'s login.')) + '</p><p class="msg" id="cs-err" hidden></p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="cs-back">‹ BACK<small>‹ BALIK</small></button><button class="btn btn-main" type="button" id="cs-ok">YES<small>Ya</small></button></div>', function (sh) {
        sh.querySelector('#cs-back').onclick = EA.ui.closeSheet;
        sh.querySelector('#cs-ok').onclick = async function () {
          this.disabled = true;
          var j = await load('switches', 'adminSwitch', { which: 'live', on: on, estate: est, room: 'baru:' + key });
          if (!j || !j.ok) { this.disabled = false; var m = sh.querySelector('#cs-err'); m.textContent = errText((j && j.error) || 'busy'); m.hidden = false; return; }
          EA.ask('switches'); EA.ui.closeSheet(); EA.ui.toast(t('Suis disimpan', 'Switch saved'));
        };
      });
  }
  // 1.128: a problem fixed, and in which release (the sender sees it).
  // 1.135 Bantuan: answer a typed question; the sender sees it under "Soalan saya" (at most 5 short steps, button names as on screen)
  function answerSheet(id) {
    EA.ui.openSheet('<h2 id="sheet-title">' + t('Jawab soalan', 'Answer the question') + '</h2>' +
      '<div class="field"><textarea id="pa-text" class="text-input" rows="5" maxlength="500" placeholder="' + t('1. … 2. … (butang seperti di skrin)', '1. … 2. … (buttons as on the screen)') + '"></textarea></div><p class="msg" id="pa-err" hidden></p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="pa-back">‹ BACK<small>‹ BALIK</small></button><button class="btn btn-main" type="button" id="pa-ok">SEND<small>Hantar jawapan</small></button></div>', function (sh) {
        sh.querySelector('#pa-back').onclick = EA.ui.closeSheet;
        sh.querySelector('#pa-ok').onclick = async function () {
          var a = sh.querySelector('#pa-text').value.replace(/\s+/g, ' ').trim();
          if (a.length < 3) { var m = sh.querySelector('#pa-err'); m.textContent = t('Tulis jawapan.', 'Write the answer.'); m.hidden = false; return; }
          this.disabled = true;
          var j = await load('problems', 'adminProblemState', { state: 'answered', answer: a, ids: [id] });
          if (!j || !j.ok) { this.disabled = false; var m2 = sh.querySelector('#pa-err'); m2.textContent = errText((j && j.error) || 'busy'); m2.hidden = false; return; }
          EA.ui.closeSheet(); EA.ui.toast(t('Jawapan dihantar', 'Answer sent'));
        };
      });
  }
  function fixedSheet(id) {
    EA.ui.openSheet('<h2 id="sheet-title">' + t('Dibaiki dalam versi?', 'Fixed in which version?') + '</h2>' +
      '<div class="field"><input id="pf-ver" class="text-input" inputmode="decimal" maxlength="10" value="' + esc(EA.RELEASE) + '"></div><p class="msg" id="pf-err" hidden></p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="pf-back">‹ BACK<small>‹ BALIK</small></button><button class="btn btn-main" type="button" id="pf-ok">SAVE<small>Simpan</small></button></div>', function (sh) {
        sh.querySelector('#pf-back').onclick = EA.ui.closeSheet;
        sh.querySelector('#pf-ok').onclick = async function () {
          var v = sh.querySelector('#pf-ver').value.trim();
          if (!/^\d+(\.\d+){1,2}$/.test(v)) { var m = sh.querySelector('#pf-err'); m.textContent = t('Tulis versi, cth 1.128', 'Write the version, e.g. 1.128'); m.hidden = false; return; }
          this.disabled = true;
          var j = await load('problems', 'adminProblemState', { state: 'fixed', fixedIn: v, ids: [id] });
          if (!j || !j.ok) { this.disabled = false; var m2 = sh.querySelector('#pf-err'); m2.textContent = errText((j && j.error) || 'busy'); m2.hidden = false; return; }
          EA.ui.closeSheet(); EA.ui.toast(t('Disimpan', 'Saved'));
        };
      });
  }
  // ---------- 1.128 Rekod perubahan · Change log (read only) ----------
  var logWhat = '', logPage = 0;
  function logHtml() {
    var d = cached('log');
    var pills = [['', t('Semua', 'All')], ['user', t('Pengguna', 'Users')], ['switch', t('Suis', 'Switches')], ['worker', t('Pekerja', 'Workers')], ['mill', t('Kilang', 'Mills')]];
    var h = '<div class="us-pills adm-pills">' + pills.map(function (x) { return '<button type="button" data-lw="' + x[0] + '" aria-pressed="' + (logWhat === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
    if (!d) return h + (busy.log ? '<div class="card"><p class="hint">' + t('Memuat dari pejabat…', 'Loading from the office…') + '</p></div>' : '');
    var W = { user: t('Pengguna', 'User'), switch: t('Suis', 'Switch'), worker: t('Pekerja', 'Worker'), mill: t('Kilang', 'Mill') };
    h += '<div class="card">' + ((d.lines || []).length ? d.lines.map(function (l) {
      return '<div class="us-logline"><b>' + esc(when(l.at)) + ' · ' + esc(l.by) + '</b> <i class="lg-' + esc(l.what) + '">' + esc(W[l.what] || l.what) + '</i><br>' + esc(l.act) + (l.who && l.who !== '-' ? ' · ' + esc(l.who) : '') + (l.detail ? ' · ' + esc(l.detail) : '') + '</div>';
    }).join('') : '<p class="hint">' + t('Belum ada.', 'Nothing yet.') + '</p>') + '</div>';
    if ((d.page + 1) * 100 < d.total) h += '<div class="actions"><button class="btn btn-ghost" type="button" id="log-more">OLDER ›<small>Lebih lama</small></button></div>';
    h += '<p class="hint">' + t('Lihat sahaja. Setiap perubahan kepada pengguna, suis, pekerja dan kilang, terbaru dahulu. ', 'View only. Every change to users, switches, workers and mills, newest first. ') + (d.total ? d.total + t(' baris', ' lines') : '') + '</p>';
    return h;
  }
  function confirmSwitch(which, on, estate, title, body) {
    EA.ui.openSheet('<h2 id="sheet-title">' + esc(title) + '</h2><p>' + esc(body) + '</p><p class="msg" id="cs-err" hidden></p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="cs-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<button class="btn btn-main" type="button" id="cs-ok">YES<small>Ya</small></button></div>', function (s) {
        s.querySelector('#cs-back').onclick = EA.ui.closeSheet;
        s.querySelector('#cs-ok').onclick = async function () {
          this.disabled = true;
          var j = await load('switches', 'adminSwitch', { which: which, on: on, estate: estate || '', room: 'field-harvest' });
          if (!j || !j.ok) { this.disabled = false; var m = s.querySelector('#cs-err'); m.textContent = errText((j && j.error) || 'busy'); m.hidden = false; return; }
          EA.ask('switches'); EA.ui.closeSheet(); EA.ui.toast(t('Suis disimpan', 'Switch saved'));
        };
      });
  }

  // ---------- drawing ----------
  function draw() {
    if (!el || location.hash.replace('#', '').split('/')[0] !== 'admin') return;
    var p = part();
    var body = p === 'phones' ? phonesHtml() : p === 'problems' ? problemsHtml() : p === 'switches' ? switchesHtml() : p === 'log' ? logHtml() : summaryHtml();
    el.innerHTML = '<div class="us adm">' + top(p) + note(p) + body + bar(p) + '</div>';
    el.querySelector('#ad-back').onclick = function () { location.hash = ''; };
    el.querySelector('#ad-reload').onclick = function () { if (p === 'log') load('log', 'adminLog', { what: logWhat, page: 0 }); else load(p); };
    el.querySelectorAll('[data-month]').forEach(function (b) { b.onclick = function () { month = b.dataset.month === '1'; draw(); }; });
    el.querySelectorAll('[data-all]').forEach(function (b) { b.onclick = function () { showAll = b.dataset.all === '1'; draw(); }; });
    el.querySelectorAll('[data-phone]').forEach(function (b) { b.onclick = function () { nameDevice(b.dataset.phone); }; });
    var ps = el.querySelector('#pb-seen');
    if (ps) ps.onclick = function () { var d = cached('problems') || {}; load('problems', 'adminProblemState', { state: 'seen', ids: (d.problems || []).filter(function (x) { return !x.seen; }).map(function (x) { return x.id; }) }); };
    el.querySelectorAll('[data-pbs]').forEach(function (b) { b.onclick = function () { load('problems', 'adminProblemState', { state: 'seen', ids: [b.dataset.pbs] }); }; });
    el.querySelectorAll('[data-pbf]').forEach(function (b) { b.onclick = function () { fixedSheet(b.dataset.pbf); }; });
    el.querySelectorAll('[data-pba]').forEach(function (b) { b.onclick = function () { answerSheet(b.dataset.pba); }; });
    el.querySelectorAll('[data-pbv]').forEach(function (b) { b.onclick = function () { EA.lapor.view(b.dataset.pbv); }; });
    el.querySelectorAll('[data-lw]').forEach(function (b) { b.onclick = function () { logWhat = b.dataset.lw; logPage = 0; load('log', 'adminLog', { what: logWhat, page: 0 }); }; });
    var lm = el.querySelector('#log-more'); if (lm) lm.onclick = function () { logPage++; load('log', 'adminLog', { what: logWhat, page: logPage }); };
    el.querySelectorAll('[data-swc]').forEach(function (b) { b.onclick = function () { cellSwitch(b.dataset.swc, b.dataset.est); }; });
    var d = cached('switches') || {};
    var pins = el.querySelector('#sw-pins');
    if (pins) pins.onclick = function () { var off = !!d.testPinsOn;
      confirmSwitch('testPins', !off, '', off ? t('Tutup semua PIN ujian?', 'Switch off all test PINs?') : t('Buka semula PIN ujian?', 'Switch test PINs on again?'),
        off ? t('PIN 111111 hingga 888888 tidak boleh masuk lagi di mana-mana telefon.', 'PINs 111111 to 888888 will no longer log in on any phone.') : t('PIN ujian boleh masuk semula.', 'The test PINs can log in again.')); };
    var mode = el.querySelector('#sw-mode');
    // 1.127 (Brief_Senarai_Susun_Semula, signed 13 Dec 2026): test mode goes OFF once. Turning it on again wiped every
    // Live switch in one tap, so that way is closed here and at the office.
    if (mode) mode.onclick = function () { if (d.testModeOff) return;
      confirmSwitch('testMode', false, '', t('Mod ujian OFF?', 'Test mode OFF?'),
        t('Tanda UJIAN dan senarai PIN contoh hilang dari semua telefon dalam 30 minit. Ini tidak boleh dibuka semula.', 'TEST marks and the sample PIN list go from every phone within 30 minutes. This cannot be turned on again.')); };
    (EA.BARU || []).forEach(function (f) {
      var bb = el.querySelector('#sw-baru-' + f.key);
      if (bb) bb.onclick = function () { var liveE = ((d.live || {})['field-harvest'] || []);
        var on = !(liveE.length > 0 && liveE.every(function (e) { return ((d.live || {})['baru:' + f.key] || []).indexOf(e) >= 0; }));
        var list = on ? liveE : liveE.concat(((d.live || {})['baru:' + f.key] || []).filter(function (e) { return liveE.indexOf(e) < 0; }));
        if (list.length) confirmBaru(f, on, list); };
    });
    ctx.user.estates.forEach(function (e) {
      var rb = el.querySelector('#sw-rupa-' + e);
      if (rb) rb.onclick = function () { var on = (d.rupaEstates || []).indexOf(e) < 0;
        confirmSwitch('rupaEstate', on, e, on ? t('Rupa Baru untuk semua di ' + e + '?', 'New look for everyone at ' + e + '?') : t('Kembali ke rupa lama untuk semua di ' + e + '?', 'Back to the old look for everyone at ' + e + '?'),
          on ? t('Semua di ' + e + ' nampak Chit dan Kerja dalam rupa baru, tanpa butang KEMBALI. Rekod sama.', 'Everyone at ' + e + ' gets Chit and Kerja in the new look, with no way back on the phone. Same records.')
            : t('Semua di ' + e + ' kembali ke rupa lama. Tiada rekod hilang.', 'Everyone at ' + e + ' goes back to the old look. No record is lost.')); };
      var kb = el.querySelector('#sw-kdn-' + e);
      var kkb = el.querySelector('#sw-kk-' + e);
      if (kkb) kkb.onclick = function () { var on = (d.keraniKerja || []).indexOf(e) < 0;
        confirmSwitch('keraniKerja', on, e, on ? t('Kerani isi Kerja di ' + e + '?', 'Clerk keys the work at ' + e + '?') : t('Kembali: Staf isi Kerja di ' + e + '?', 'Back: the staff keys the work at ' + e + '?'),
          on ? t('Kerani di ' + e + ' nampak KERJA (Jadual Kerja). Staf masih boleh, dan Staf tutup hari.', 'The clerk at ' + e + ' gets KERJA (work table). The staff still can, and closes the day.')
            : t('Kerani di ' + e + ' tiada KERJA lagi. Tiada rekod hilang.', 'The clerk at ' + e + ' no longer has KERJA. No record is lost.')); };
      if (kb) kb.onclick = function () { var on = (d.keraniDn || []).indexOf(e) < 0;
        confirmSwitch('keraniDn', on, e, on ? t('Kerani isi DN di ' + e + '?', 'Clerk keys the DN at ' + e + '?') : t('Kembali: Staf isi DN di ' + e + '?', 'Back: the staff keys the DN at ' + e + '?'),
          on ? t('Kerani di ' + e + ' nampak RAMP & LORI dan boleh simpan DN. Staf masih boleh, dan Staf tutup hari.', 'The clerk at ' + e + ' gets RAMP & LORRY and can save the DN. The staff still can, and closes the day.')
            : t('Kerani di ' + e + ' kembali ke tiket sahaja. Tiada rekod hilang.', 'The clerk at ' + e + ' is back to tickets only. No record is lost.')); };
      var jb = el.querySelector('#sw-jen-' + e);
      if (jb) jb.onclick = function () { var on = (d.jentera || []).indexOf(e) < 0;
        confirmSwitch('jentera', on, e, on ? t('Buka Jentera di ' + e + '?', 'Open Machines at ' + e + '?') : t('Tutup Jentera di ' + e + '?', 'Close Machines at ' + e + '?'),
          on ? t('Staf di ' + e + ' (rupa baru) nampak setiap jentera dalam chit dan Kerja.', 'The staff at ' + e + ' (new look) get each machine on the chit and in Kerja.')
            : t('Baris Jentera hilang di ' + e + '. Tiada rekod hilang.', 'The Jentera lines go at ' + e + '. No record is lost.')); };
      var b = el.querySelector('#sw-live-' + e);
      if (b) b.onclick = function () { var on = ((d.live || {})['field-harvest'] || []).indexOf(e) < 0;
        confirmSwitch('live', on, e, on ? t('Buka Kerja Ladang untuk ' + e + '?', 'Open Field & Harvest for ' + e + '?') : t('Tutup Kerja Ladang untuk ' + e + '?', 'Close Field & Harvest for ' + e + '?'),
          on ? t('Bilik jadi "Digunakan" untuk ' + e + ' di semua telefon dalam 30 minit.', 'The room becomes "In use" for ' + e + ' on every phone within 30 minutes.') : t('Bilik kembali ke ujian untuk ' + e + '.', 'The room goes back to test for ' + e + '.')); };
    });
  }

  EA.roomViews.admin = {
    render: function (container, c) {
      el = container; ctx = c;
      var p = part();
      draw();
      var have = cached(p);
      if (!busy[p] && (!have || Date.now() - (have.loadedAt || 0) > 60000)) { if (p === 'log') load('log', 'adminLog', { what: logWhat, page: logPage }); else load(p); }
      if (owner() && p !== 'problems' && !busy.problems && !cached('problems')) load('problems');
    }
  };
})();
