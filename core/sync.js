// Foundation: saving on the phone and sending to the Google sheet.
// Every room saves through EA.save() and nothing else.
window.EA = window.EA || {};
(function () {
  var K = {
    queue: 'ea.queue', lastSent: 'ea.lastSent', counters: 'ea.counters',
    phone: 'ea.phone', link: 'ea.sendLink', testSent: 'ea.testSent'
  };

  // Phone storage. Wrapped so a blocked or full store never breaks the page.
  // v1.24 Mod Latihan: a practice login (code L-) keeps its own field records, drafts, office answers and
  // worker list apart (keys start with "L:"), so practice never mixes with a real person's on a shared phone.
  // The queue, the login, the phone code and the sending link stay shared.
  // v1.90 Latihan satu login (Yu Chen, 24 Nov 2026): a real person enters Latihan from his name menu, with his own
  // login. It is kept only for this opening of the app (sessionStorage), so closing the app ends Latihan.
  var PRACT = null, LAT = 'ea.latihan';
  function latOwn() { try { return sessionStorage.getItem(LAT) || ''; } catch (e) { return ''; } }
  function practiceNow() {
    if (PRACT === null) { try { var u = JSON.parse(localStorage.getItem('ea.user') || 'null'); PRACT = !!(u && (/^L-/.test(String(u.code)) || latOwn() === String(u.code))); } catch (e) { PRACT = false; } }
    return PRACT;
  }
  // Latihan entered from the name menu (not a practice login L-).
  EA.practiceOwn = function () { var u = null; try { u = JSON.parse(localStorage.getItem('ea.user') || 'null'); } catch (e) {} return !!(u && !/^L-/.test(String(u.code)) && latOwn() === String(u.code)); };
  EA.setPractice = function (on) {
    var u = null; try { u = JSON.parse(localStorage.getItem('ea.user') || 'null'); } catch (e) {}
    try { if (on && u) sessionStorage.setItem(LAT, String(u.code)); else { sessionStorage.removeItem(LAT); sessionStorage.removeItem(LATROLE); } } catch (e) {}
    PRACT = null;
  };
  // v1.91 LATIH SEBAGAI: in Latihan the Owner or HQ may practise as Staf bertugas, Kerani or Pengurus (this opening only).
  // v1.108 (Yu Chen, 26 Nov 2026: the Meliau assistant and clerk practise each other's job before the structure is set):
  // every real login may pick the position in Latihan. Practice IDs (L-) and test IDs (T-) keep their own.
  var LATROLE = 'ea.latihanRole';
  EA.realRole = function () { try { var u = JSON.parse(localStorage.getItem('ea.user') || 'null'); return u ? String(u.role) : ''; } catch (e) { return ''; } };
  EA.canPickRole = function () {
    try { var u = JSON.parse(localStorage.getItem('ea.user') || 'null'); return !!u && !!u.role && !/^[TL]-/.test(String(u.code)); } catch (e) { return false; }
  };
  EA.latihanRole = function () {
    if (!EA.practiceOwn() || !EA.canPickRole()) return '';
    var r = ''; try { r = sessionStorage.getItem(LATROLE) || ''; } catch (e) {}
    return /^(Staff|Clerk|Manager)$/.test(r) ? r : '';
  };
  EA.setLatihanRole = function (r) { try { if (/^(Staff|Clerk|Manager)$/.test(r)) sessionStorage.setItem(LATROLE, r); else sessionStorage.removeItem(LATROLE); } catch (e) {} };
  function latBody(user) { if (!practiceNow() || /^L-/.test(String(user.code))) return {}; var o = { latihan: 1 }, r = EA.latihanRole(); if (r) o.latihanRole = r; return o; }
  function nk(k) { return practiceNow() && /^(fh\.|ea\.people|ea\.refused|ea\.errSeen|ea\.admin)/.test(k) ? 'L:' + k : k; }
  function get(k, d) { try { var v = localStorage.getItem(nk(k)); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(nk(k), JSON.stringify(v)); if (k === 'ea.user') PRACT = null; return true; } catch (e) { return false; } }
  function del(k) { try { localStorage.removeItem(nk(k)); if (k === 'ea.user') PRACT = null; } catch (e) {} }
  EA.practice = practiceNow;
  EA.local = { get: get, set: set, del: del };

  function pad(n, w) { return String(n).padStart(w, '0'); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); }
  function stamp() { var d = new Date(); return today() + ' ' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2); }
  EA.today = today;
  // The phone's own date n days ago (Malaysia time on the phone, never UTC).
  EA.dayAgo = function (n) { var d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); };

  EA.phone = function () { return get(K.phone, ''); };
  EA.setPhone = function (p) { set(K.phone, String(p || '').toUpperCase().replace(/\s+/g, '')); };
  EA.sendLink = function () { return get(K.link, ''); };
  // Pasted links often carry hidden spaces or line breaks (from WhatsApp or a chat).
  // Remove every one of them, so the link always works.
  EA.cleanLink = function (l) { return String(l || '').replace(/[\s\u200B-\u200D\u2060\uFEFF]/g, ''); };
  EA.setSendLink = function (l) { set(K.link, EA.cleanLink(l)); };

  // v1.16: the trial switches come from the office (Pentadbir → Suis) with the login and each send,
  // so going live needs no new copy of the app.
  EA.switches = function () { return get('ea.switches', { testModeOff: false, live: {} }) || { testModeOff: false, live: {} }; };
  EA.setSwitches = function (sw) {
    if (!sw || typeof sw !== 'object') return;
    set('ea.switches', { testModeOff: !!sw.testModeOff, live: sw.live || {}, rupaBaru: Array.isArray(sw.rupaBaru) ? sw.rupaBaru : [], rupaEstates: Array.isArray(sw.rupaEstates) ? sw.rupaEstates : [], keraniDn: Array.isArray(sw.keraniDn) ? sw.keraniDn : [], keraniKerja: Array.isArray(sw.keraniKerja) ? sw.keraniKerja : [], jentera: Array.isArray(sw.jentera) ? sw.jentera : [], at: Date.now() , userKeeper: Array.isArray(sw.userKeeper) ? sw.userKeeper : [], svcKeeper: Array.isArray(sw.svcKeeper) ? sw.svcKeeper : [], svcLiew: Array.isArray(sw.svcLiew) ? sw.svcLiew : [], svcAudit: Array.isArray(sw.svcAudit) ? sw.svcAudit : [], svcView: Array.isArray(sw.svcView) ? sw.svcView : [] });
    if (sw.cleanFrom && !practiceNow() && get('ea.cleanDone', '') !== sw.cleanFrom) EA.cleanBefore(sw.cleanFrom);
  };

  // v1.18: the clean start of the Sugut trial. Once per trial date, this phone drops the practice records
  // dated before it: field records kept on the phone, drafts, saved office answers, and entries still
  // waiting to send. Real work (dated from the trial day) stays. The login, phone code, sending link,
  // language and worker list stay too. Practice records never reached the clean office sheet, so nothing
  // real is removed.
  EA.cleanBefore = function (from) {
    try {
      var old = function (x) { return x && typeof x === 'object' && x.date && String(x.date) < from; };
      set(K.queue, get(K.queue, []).filter(function (it) { return !(it && it.row && String(it.row.date) < from); }));
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      keys.forEach(function (k) {
        if (!/^fh\./.test(k) || k === 'fh.chitNo') return;
        if (/^fh\.(hist|backlog|trips|harv|ungraded)\./.test(k)) { del(k); return; }      // saved office answers: fetched again
        var v = get(k, null);
        if (Array.isArray(v)) set(k, v.filter(function (x) { return !old(x); }));
        else if (v && typeof v === 'object') {
          if (old(v)) { del(k); return; }
          Object.keys(v).forEach(function (e) { if (old(v[e])) delete v[e]; });          // drafts kept per estate
          set(k, v);
        }
      });
      ['ea.refused', 'ea.testSent', 'ea.errSeen'].forEach(del);
      set('ea.cleanDone', from);
      if (typeof changed === 'function') changed();
    } catch (e) {}
  };
  // v1.92 Rupa Baru (Brief_Rupa_Baru, signed 24 Nov 2026): the new look for Kerja, behind its own door. Who may try it is
  // the Owner's tick list (office switch rupaBaru); the Owner always may. Each phone remembers whether it is on.
  EA.rupaBaruAllowed = function () {
    var raw = null; try { raw = JSON.parse(localStorage.getItem('ea.user') || 'null'); } catch (e) {}
    if (!raw || /^L-/.test(String(raw.code))) return false;
    return raw.role === 'Owner' || (EA.switches().rupaBaru || []).indexOf(String(raw.code)) >= 0;
  };
  // v1.111 (Brief_Meliau_Mula §1, Yu Chen 27 Nov "sign 1"): an estate the Owner switched to the new look (Suis) has it
  // for everyone working there, practice too, with no CUBA / KEMBALI card; switched off, the estate is back on the old look.
  EA.rupaEstate = function (est) {
    var raw = null; try { raw = JSON.parse(localStorage.getItem('ea.user') || 'null'); } catch (x) {}
    if (!raw) return false;
    var mine = raw.estates || [], e = est || get('ea.estate', '');
    if (mine.indexOf(e) < 0) e = mine.length === 1 ? mine[0] : '';
    if (!e) return false;
    return ((EA.switches().rupaEstates) || []).indexOf(e) >= 0;
  };
  // v1.112 (Brief_Kerani_DN_Meliau): at an estate with "Kerani isi DN" on, the Kerani keys Ramp & lorry and the DN.
  EA.keraniDn = function (est) { return !!est && ((EA.switches().keraniDn) || []).indexOf(est) >= 0; };
  // 1.123 (Brief_Kerani_Isi_Kerja_Meliau): at an estate with "Kerani isi Kerja" on, the Kerani keys the day's work in Jadual Kerja.
  // 1.123: Latihan has it at Meliau only (YC Lee 9 Dec: Sugut and Paitan keep the old way), so Izza and the staff can try it
  // before the switch. The same list is in the office script (KERANI_KERJA_LATIHAN).
  EA.KERANI_KERJA_LATIHAN = ['MELU'];
  EA.keraniKerja = function (est) { return !!est && (((EA.switches().keraniKerja) || []).indexOf(est) >= 0 || (!!(EA.practice && EA.practice()) && EA.KERANI_KERJA_LATIHAN.indexOf(est) >= 0)); };
  // v1.113 Jentera peringkat 1 (Handoff_Jentera_Peringkat_1 §1): the machine lines on the chit and in Kerja, new look only.
  // Live where the Owner switched the estate on (Suis → Jentera); otherwise only the Owner sees them, on his own login and
  // in Latihan (LATIH SEBAGAI keeps his real role).
  EA.jentera = function (est) {
    if (!EA.rupaBaru() || window.EA_TEST_NOJT) return false;   // EA_TEST_NOJT: set only by the older tests, which check the new look with Jentera off
    var e = est || get('ea.estate', '');
    if (e && ((EA.switches().jentera) || []).indexOf(e) >= 0) return true;
    // 1.122 (YC Lee, 8 Dec 2026 3:26 pm, "1.122"; the Latihan-first rule of 3 Dec): Latihan has Jentera at every estate,
    // so the staff can try it before the switch puts it on the real chit.
    if (EA.practice && EA.practice()) return true;
    return EA.realRole() === 'Owner';
  };
  // 1.119 Ciri baru: Latihan dahulu, kemudian Live (YC Lee, 3 Dec 2026 8:46 am, "ok for 3"). A new piece is on in Latihan
  // and on the Owner's own login; when he is happy he flips it Live for every estate in Pentadbiran → Suis → Ciri baru.
  // Kept in the office's live list under "baru:<key>" (one estate per line), so no new office version is needed.
  EA.BARU = [{ key: 'chitwa', bm: 'Chit WhatsApp baru', en: 'New WhatsApp chit',
    nbm: 'Masa hantar, Semalam, PERLU TINDAKAN dengan siapa bertindak, jadual sama, petak sekali sekerja, kenderaan, tidak bekerja dengan nama.',
    nen: 'Time sent, Yesterday, ACTION NEEDED with who acts, same table, lots once per job, vehicles, not working by name.' },
    // 1.121 (Brief_Dua_Kerja_Sehari 1.0, YC Lee 5 Dec 2026 7:49 am "Sign dua kerja"): one man, two jobs on the chit
    { key: 'duakerja', bm: 'Dua kerja sehari', en: 'Two jobs a day',
    nbm: 'Di chit, tekan nama orang yang sudah ada kerja: PINDAH atau TAMBAH KERJA KEDUA. Dikira sekali; dua kerja harian ½ + ½.',
    nen: 'On the chit, tap a man already on a job: MOVE or ADD AS 2ND JOB. Counted once; two day jobs ½ + ½.' },
    // 1.128 (Brief_Senarai_Susun_Semula, signed by YC Lee 13 Dec 2026 11:26 am): the new Lists page
    { key: 'senarai', bm: 'Senarai baru', en: 'New Lists page',
    nbm: 'Senarai yang perlu dibaiki dahulu, siapa bertindak dan berapa lama; senarai pekerja penuh dengan carian; Jentera; Laporkan masalah; Pentadbiran dilipat.',
    nen: 'Lists needing work first, who acts and how long; the full worker list with search; Machines; Report a problem; Admin folded.' },
    // 1.129 (Brief_Hujan 0.2 sections 7–8, agreed 19 Nov 2026; the calendar chosen by YC Lee 14 Dec 2026 8:19 pm): Rekod › Hujan
    { key: 'hujan', bm: 'Rekod hujan', en: 'Rainfall record',
    nbm: 'Rekod › Hujan: mm hingga kini, hari hujan, hari tiada bacaan; kalendar bulan; borang hujan syarikat untuk dicetak. Tiada isian baru.',
    nen: 'Records › Rain: mm to date, rain days, days with no reading; the month calendar; the company rainfall form to print. Nothing new to key.' },
    // 1.130 (Brief_Pekerja_Estet_Lain 1.0, signed by YC Lee 15 Dec 2026 11:34 am): helpers from another estate on the chit
    { key: 'estetlain', bm: 'Pekerja estet lain', en: 'Workers from another estate',
    nbm: 'Di chit, buka kerja → + PEKERJA ESTET LAIN → pilih estet dan nama. Dia kekal kod estet asal; tandan masuk estet ini. Seorang, satu chit sehari.',
    nen: 'On the chit, open a job → + WORKERS FROM ANOTHER ESTATE → pick the estate and names. He keeps his home code; the crop is this estate\'s. One man, one chit a day.' },
    // 1.135 (Brief_Kenapa_Tak_Boleh_Kunci v1.1, signed by YC Lee 17 Dec 2026 7:22 am "Sign b plus c"): help in the app
    { key: 'bantuan', bm: 'Bantuan · kenapa tak boleh kunci', en: 'Help · why can\'t I key',
    nbm: 'Bila app menghalang, kad menyatakan sebab, siapa bertindak dan satu butang. ? di atas: soalan & jawapan, cari, TANYA SOALAN LAIN, Soalan saya. Rekod ditolak kekal di telefon: KUNCI SEMULA.',
    nen: 'When the app stops someone, a card says why, who acts and one button. ? at the top: questions & answers, search, ask another question, my questions. Refused records stay on the phone: KEY AGAIN.'  },
    // 1.137 (Brief_Hasil_Ikut_Kawasan, signed by YC Lee 17 Dec 2026 2:48 pm): the crop split by area where an estate has more than one
    { key: 'kawasan', bm: 'Hasil ikut kawasan', en: 'Crop by area',
    nbm: 'Rekod: butang Semua · Paitan · TKRS · 43 Acres, kad setiap kawasan, kalendar di mana kumpulan menuai, tanda kawasan setiap hari; laporan bulan dengan jadual setiap kawasan. Hanya estet yang ada lebih dari satu kawasan. Tiada isian baru.',
    nen: 'Records: All · Paitan · TKRS · 43 Acres buttons, a card per area, a calendar of where the gang harvested, an area tag on each day; the month report with a table per area. Only estates with more than one area. Nothing new to key.' },
    // 1.142 (YC Lee 23 Dec 2026, sample "Salinan kertas hujan", "ok build"): see the paper before printing
    { key: 'kertas', bm: 'Salinan kertas sebelum cetak', en: 'Paper copy before printing',
    nbm: 'Butang cetak membuka salinan kertas dahulu (A4 melintang): − / + untuk besar kecil, cubit dua jari, tekan dua kali. CETAK di atas untuk cetak. Hujan: KALENDAR | BORANG.',
    nen: 'Print buttons open the paper copy first (A4 landscape): − / + to size it, pinch, double tap. CETAK at the top prints. Rain: CALENDAR | FORM.' },
    // 1.140 (Brief_Tiket_Dulu_DN_Kemudian, signed by YC Lee 23 Dec 2026 11:14 am): the ticket never waits for the staff's DN
    { key: 'tiketdulu', bm: 'Tiket dulu, DN kemudian', en: 'Ticket first, DN later',
    nbm: 'Kerani simpan tiket dengan No. DO walaupun staf belum isi DN. Bila DN masuk, pejabat padankan ikut No. DO, tarikh DN ikut tiket, blok dan tan penuai diisi sendiri. Tiket tanpa DN merah di Hari ini staf dan senarai Pengurus.',
    nen: 'The clerk saves the ticket with its DO no. even before the staff keys the DN. When the DN comes in, the office matches it by DO no., dates it on the ticket, and fills the block and harvester tonnes. A ticket with no DN shows red on the staff\'s Hari ini and the Pengurus\'s list.' },
    // 1.144 (Brief_Servis_Kenderaan v1.0, signed by YC Lee 25 Dec 2026 11:27 am): vehicle service and status, Part A
    { key: 'servis', bm: 'Servis kenderaan', en: 'Vehicle service',
    nbm: 'Jubin Kenderaan & Jentera di Hari ini. Penjaga kenderaan kunci servis (tarikh, meter, bahan, gambar), meter seminggu sekali dan status bila berubah. Liew sahkan atau pulangkan. Sampai masa ikut jam atau bulan, mana dahulu. Namakan Penjaga dan Pengesah di Pengguna & PIN.',
    nen: 'The Fleet tile on Hari ini. The vehicle keeper keys a service (date, meter, materials, photos), the meter once a week and the status when it changes. Liew confirms or sends back. Due by hours or months, whichever comes first. Name the keeper and the confirmer in Users & PIN.' },
    // Brief_Senarai_Jentera v1.0 (signed by YC Lee 25 Dec 2026 9:20 pm): new vehicle, move, write off
    { key: 'jenteralist', bm: 'Senarai jentera', en: 'Machine list',
    nbm: 'Senarai › Jentera: setiap jentera ikut estet. Liew atau Ibu Pejabat minta kenderaan baharu, pindah atau lupus; senarai berubah hanya selepas Pemilik tekan LULUS. Rekod servis ikut jentera. Setiap perubahan direkod: siapa minta, siapa lulus, bila.',
    nen: 'Lists › Machines: every machine by estate. Liew or HQ asks for a new vehicle, a move or a write-off; the list changes only after the Owner taps APPROVE. The service history goes with the machine. Every change is kept: who asked, who approved, when.' },
    // Brief_Peringkat_Baik_Pulih v1.0 (signed by YC Lee 31 Dec 2026 11:21 am): the stages of a repair, and Liew's own first page
    { key: 'baiki', bm: 'Baik pulih · peringkat dan skrin Liew', en: 'Repair stages and Liew\'s page',
    nbm: 'Perlu Servis kenderaan. Estet kunci Rosak (apa yang rosak, gambar) dan Kerja semula sahaja. Liew jawab satu soalan pada satu skrin: diperiksa, punca, alat ganti, siapa baiki, bila siap. Hari ini Liew hanya tunjuk kerja dia: lewat, alat ganti, kenderaan, servis.',
    nen: 'Needs Vehicle service. The estate keys only Broken (what is broken, a photo) and Back to work. Liew answers one question on a screen: checking, the fault, parts, who repairs, ready when. Liew\'s Hari ini shows only his work: late, parts, vehicles, service.' },
    // 1.147 (Brief_Borang_Penyelenggaraan v1.0, signed by YC Lee 25 Dec 2026): the group's paper forms, filled from Kerja
    { key: 'borang', bm: 'Borang penyelenggaraan', en: 'Maintenance forms',
    nbm: 'Rekod › Borang: baja, racun, tebas, buah gugur dan kerja lain dalam susunan borang kertas, diisi dari Kerja. Kerani tanda setiap hari sama atau beza dengan kertas, kemudian DISEMAK; Pengurus lulus bulan itu. Kerja dan gaji tidak berubah.',
    nen: 'Records › Forms: manuring, spraying, slashing, loose fruit and other work laid out as the paper forms, filled from Kerja. The clerk ticks each day same as paper or different, then CHECKED; the manager approves the month. Kerja and pay do not change.' },
    // 1.148 (Brief_Borang_Kadar_Upah v1.0, signed by YC Lee 25 Dec 2026 11:55 am): the piece rate form, Part A
    { key: 'kadar', bm: 'Borang kadar upah', en: 'Piece rate form',
    nbm: 'Rekod › Kadar upah: satu kotak bagi setiap kerja dan blok, satu baris bagi setiap pekerja: kuantiti dan hari dari Kerja, kadar dari senarai kadar yang diluluskan. Tiada kadar, tiada jumlah. Ringgit hanya untuk Kerani, Pengurus, Ibu Pejabat dan Pemilik. Kerani tanda sama atau beza dengan kertas; Pengurus lulus bulan itu. Gaji masih di Ekklesia.',
    nen: 'Records › Piece rate: one box per work and block, one line per worker: quantity and man-days from Kerja, the rate from the approved rate list. No rate, no amount. Ringgit shows only for the clerk, the manager, HQ and the Owner. The clerk marks same as paper or different; the manager approves the month. Pay is still in Ekklesia.' },
    // Brief_Papan_Pemuka v1.0 (signed by YC Lee 24 Dec 2026 7:01 pm), Part A: the first page by position
    { key: 'papan', bm: 'Papan pemuka', en: 'Dashboard by position',
    nbm: 'Muka pertama baru ikut jawatan: Buat ini dahulu, Selepas itu, butang + Kunci. Skrin kunci masuk tidak berubah.',
    nen: 'A new first page by position: Do this first, After that, a + Key in button. The key-in screens do not change.' },
    // 1.153 (Brief_Mesyuarat_Mingguan v1.0, signed 25 Dec 2026; Brief_Mesyuarat_Mingguan_Tambahan_Prestasi v1.0, signed 28 Dec 2026): Part A
    { key: 'mesyuarat', bm: 'Mesyuarat mingguan', en: 'Weekly meeting',
    nbm: 'Laporan › Mingguan: kerani mulakan dan tulis mesyuarat dalam empat langkah. Agenda dibina oleh E-Book dari rekod. Setiap tindakan ada nama dan tarikh. Pengurus sahkan minit. Tindakan ditutup hanya dengan bukti: foto, rekod E-Book, atau Pengurus sudah lihat. Kunci harian dan gaji tidak berubah.',
    nen: 'Reports › Weekly: the clerk starts and writes the meeting in four steps. The agenda is built by E-Book from the records. Every action has a name and a date. The manager confirms the minutes. An action closes only on its proof: a photo, an E-Book record, or seen by the manager. Daily key-in and pay do not change.' },
    // Brief_Muka_Depan_Pemilik v1.0 (signed by YC Lee 28 Dec 2026 10:40 pm): the Owner's own first page, by person
    { key: 'muka', bm: 'Muka depan Pemilik · ikut orang', en: 'Owner\'s first page · by person',
    nbm: 'Hanya untuk Pemilik: nombor besar mengira yang perlu keputusannya sahaja. Kerja lewat di bawah nama orang yang perlu membuatnya. Tiada baris dibuang.',
    nen: 'The Owner only: the big number counts what needs his decision. Late work stands under the name of the person who must do it. No line is dropped.' }];
  // 1.128: the User keeper (Penjaga pengguna), an HQ login the Owner names in Pengguna & PIN.
  EA.userKeeper = function (u) { u = u || EA.currentUser(); return !!u && u.role === 'HQ' && ((EA.switches().userKeeper) || []).indexOf(u.code) >= 0; };
  EA.baru = function (key, est) {
    if (window['EA_TEST_NOBARU_' + key]) return false;   // 1.128: a test of the old screens keeps them (as estates have them before Live)
    var e = est || get('ea.estate', ''), l = (EA.switches().live || {})['baru:' + key] || [];
    if (e && l.indexOf(e) >= 0) return true;
    if (EA.testMode()) return !!window['EA_TEST_BARU_' + key];   // the test copy: only tests that ask for it
    return !!((EA.practice && EA.practice()) || EA.realRole() === 'Owner');
  };
  EA.rupaBaru = function () { try { return EA.rupaEstate() || (EA.rupaBaruAllowed() && localStorage.getItem('ea.rupaBaru') === '1'); } catch (e) { return false; } };
  EA.setRupaBaru = function (on) { try { if (on) localStorage.setItem('ea.rupaBaru', '1'); else localStorage.removeItem('ea.rupaBaru'); } catch (e) {} };
  EA.testMode = function () { return !!EA.config.TEST_MODE && !EA.switches().testModeOff; };
  // 1.157 (Brief_Kawananan_Hari_Penuai v1.0): estates that do not key E-Book but are loaded every day as a record from their
  // Drive books. The Owner and HQ may read their crop in Rekod, and nothing else of the room opens there.
  EA.RECORD_ESTATES = ['KWNN'];
  // It is NOT asked of the Live list (KWNN stands in it on the Owner's own login, found 29 Dec 2026): an estate stays a record
  // estate until the office holds a muster chit of its own for it.
  EA.isRecord = function (estate) {
    if (EA.RECORD_ESTATES.indexOf(estate) < 0) return false;
    var m = EA.today().slice(0, 7), p = new Date(Number(m.slice(0, 4)), Number(m.slice(5)) - 2, 1), pm = p.getFullYear() + '-' + ('0' + (p.getMonth() + 1)).slice(-2);
    return ![m, pm].some(function (k) { var c = EA.local.get('fh.hist.' + estate + '.' + k, null); return !!(c && c.days) && c.days.some(function (d) { return (d.chits || []).some(function (x) { return !x.imp; }); }); });
  };
  EA.recordOnly = function (u, estate) {
    if (!u || (u.role !== 'Owner' && u.role !== 'HQ') || u.estates.indexOf(estate) < 0) return false;
    return EA.isRecord(estate) && !EA.testMode() && !(EA.practice && EA.practice());
  };
  EA.roomLive = function (r, estate) { if (!r) return false; if (r.state === 'live') return true; var l = (EA.switches().live || {})[r.id] || []; return l.indexOf(estate) >= 0; };

  // ID pattern from the rule book: ROOM-ESTATE-PHONE-000123, plus a short tag made once per
  // install (v1.9). A phone set up again after its data was cleared starts counting from 1, so
  // without the tag its new entries would repeat numbers the office already has and stay stuck.
  function installTag() {
    var t = get('ea.install', '');
    if (!t) { t = (Date.now().toString(36).slice(-3) + Math.random().toString(36).slice(2, 4)); set('ea.install', t); }
    return t;
  }
  function nextId(roomCode, estate) {
    var base = roomCode + '-' + estate + '-' + (EA.phone() || 'P00');
    var c = get(K.counters, {});
    c[base] = (c[base] || 0) + 1;
    set(K.counters, c);
    return base + '-' + pad(c[base], 6) + '-' + installTag();
  }
  // Office calls stop after 60 seconds on weak signal instead of hanging (v1.9). A send cut off
  // halfway is safe to repeat: the office keeps each entry once by its number.
  EA.fetchWait = function (url, opts, ms) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms || 60000) : null;
    return fetch(url, Object.assign({}, opts, ctl ? { signal: ctl.signal } : {})).finally(function () { if (timer) clearTimeout(timer); });
  };

  function changed() { document.dispatchEvent(new CustomEvent('ea:sync')); }

  // Save one entry on the phone. The standard columns always come first
  // and cannot be overwritten by the room's own fields.
  EA.save = function (tab, roomCode, estate, fields, replaces, status) {
    var user = EA.currentUser();
    if (!user) throw new Error('Not logged in');
    var est = EA.lists.estate(estate);
    // v1.60: the company comes from the piece the land belongs to, not from the estate and never from the
    // worker. A record with no block (a general job, a ticket, a user change) keeps the estate's own company.
    var own = est ? est.company : '';
    if (fields && fields.block && EA.lists.pieceOf) own = EA.lists.pieceOf(estate, fields.block).company || own;
    var row = {
      id: nextId(roomCode, estate),
      date: (fields && fields.date) || today(),
      company: own,
      estate: estate,
      keyed_by: user.code,
      keyed_at: stamp(),
      phone: EA.phone(),
      status: status === 'removed' ? 'removed' : 'active',
      replaces: replaces || ''
    };
    Object.keys(fields || {}).forEach(function (k) { if (!(k in row)) row[k] = fields[k]; });
    // 1.130 Pekerja estet lain (Brief_Pekerja_Estet_Lain 1.0): a helper from another estate keeps his own code; his chit,
    // plan and work lines say which estate he belongs to. Done here, once, for every screen that saves a man's line.
    // Only where Ciri baru "Pekerja estet lain" is on: elsewhere a row is sent exactly as before 1.130.
    if ((tab === 'FH_MUSTER' || tab === 'FH_PLAN' || tab === 'FH_WORK') && row.worker_id && !('home_estate' in row) && EA.lists.homeOf && EA.baru && EA.baru('estetlain', estate)) {
      var he = EA.lists.homeOf(row.worker_id, estate);
      if (he && he !== estate) row.home_estate = he;
    }
    var item = { tab: tab, row: row, savedAt: Date.now() };
    if (practiceNow()) item.pr = 1;     // v1.90: a practice record is sent only in Latihan, to the practice book
    if (batchQ) { batchQ.push(item); return row; }
    var q = get(K.queue, []);
    q.push(item);
    if (!set(K.queue, q)) throw new Error('Phone storage is full');
    changed();
    return row;
  };
  // All the lines of one chit, day's work, collection or ticket go onto the waiting list in ONE
  // write (v1.9): if the phone's storage is full, none of them is kept, so pressing SAVE again
  // never leaves half a chit plus a second copy.
  var batchQ = null;
  EA.batchStart = function () { batchQ = []; };
  EA.batchCancel = function () { batchQ = null; };
  EA.batchEnd = function () {
    var add = batchQ || []; batchQ = null;
    if (!add.length) return;
    var q = get(K.queue, []).concat(add);
    if (!set(K.queue, q)) throw new Error('Phone storage is full');
    changed();
  };

  EA.waiting = function () { return get(K.queue, []).length; };
  // Entries this person can send now (their own).
  // 1.135 KUNCI SEMULA: put refused records back on the waiting list as they were (same id: the office never took them).
  // The entries stay in ea.refused, marked again:true, so the card that offered it is cleared.
  EA.requeueRefused = function (ids) {
    var r = get('ea.refused', []), q = get(K.queue, []), have = {}, n = 0;
    q.forEach(function (it) { if (it && it.row) have[it.row.id] = 1; });
    r.forEach(function (x) { if (ids.indexOf(x.id) >= 0 && x.row && !x.again && !have[x.id]) { var it = { tab: x.tab, row: x.row, savedAt: Date.now() }; if (x.pr) it.pr = 1; q.push(it); x.again = Date.now(); n++; } });
    if (!n) return 0;
    if (!set(K.queue, q)) return 0;
    set('ea.refused', r); changed();
    return n;
  };
  EA.waitingMine = function () { var u = EA.currentUser(); return u ? get(K.queue, []).filter(mine(u)).length : 0; };
  // Is this entry still waiting on the phone?
  EA.isWaiting = function (id) { return get(K.queue, []).some(function (q) { return q.row.id === id; }); };
  EA.lastSent = function () { return get(K.lastSent, 0); };
  EA.oldestWaiting = function () { var q = get(K.queue, []); return q.length ? q[0].savedAt : 0; };

  // Send waiting entries (all in one trip). Anything refused stays waiting.
  var sending = false;
  // Each person's entries are sent with that person's own key, so "who keyed it" stays
  // right on a shared phone. Someone else's entries wait until they log in again.
  // v1.90: and only in the same mode it was keyed in: practice records in Latihan, real records outside it.
  function sameMode(user, it) { return /^L-/.test(String(user.code)) || !!it.pr === practiceNow(); }
  function mine(user) { return function (it) { return (!it.row.keyed_by || it.row.keyed_by === user.code) && sameMode(user, it); }; }
  EA.waitingOtherMode = function () { var u = EA.currentUser(); return u ? get(K.queue, []).filter(function (it) { return (!it.row.keyed_by || it.row.keyed_by === u.code) && !sameMode(u, it); }).length : 0; };
  EA.waitingOthers = function () {
    var u = EA.currentUser(); if (!u) return [];
    var by = {};
    get(K.queue, []).forEach(function (it) { if (!mine(u)(it) && it.row.keyed_by !== u.code) by[it.row.keyed_by] = (by[it.row.keyed_by] || 0) + 1; });
    return Object.keys(by).map(function (k) { return { code: k, n: by[k] }; });
  };
  async function sendNow() {
    if (sending) return { busy: true };
    var user = EA.currentUser();
    if (!user) return { error: 'login' };
    var isMine = mine(user);
    var q = get(K.queue, []).filter(isMine);
    if (!q.length) { set(K.lastSent, Date.now()); changed(); return { sent: 0 }; }
    var link = EA.sendLink();
    if (!link) {
      // Pretend-sending is only for the made-up test people (codes T-…). A real person's entries
      // always wait for the sending link, so nothing real is ever dropped (v1.9).
      if (!EA.testMode() || !/^T-/.test(String(user.code))) return { error: 'nolink' };
      // Test copy with no link: pretend to send, and keep a copy so it can be checked.
      var ids = {}; q.forEach(function (it) { ids[it.row.id] = true; });
      var done0 = get(K.testSent, []).concat(q).slice(-500);
      set(K.testSent, done0); set(K.queue, get(K.queue, []).filter(function (it) { return !ids[it.row.id]; }));
      set(K.lastSent, Date.now()); changed();
      return { sent: q.length, test: true };
    }
    if (!navigator.onLine) return { error: 'offline' };
    sending = true; changed();
    var sent = 0, err = null, refusedAll = 0;
    function post(body) {
      return EA.fetchWait(link, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ key: user.key, version: EA.VERSION, phone: EA.phone(), waiting: get(K.queue, []).length }, latBody(user), body)) }).then(function (r) { return r.json(); });
    }
    try {
      // Everything waiting goes in one trip (up to 50 at a time).
      var oneByOne = false;
      while (q.length && !oneByOne) {
        var chunk = q.slice(0, 50);
        var j = await post({ action: 'saveBatch', items: chunk.map(function (it) { return { tab: it.tab, row: it.row }; }) });
        if (j && j.error === 'unknown_action') { oneByOne = true; break; }     // older office script
        if (!j || !j.ok) { err = (j && j.error) || 'refused'; break; }
        if (j.sw) EA.setSwitches(j.sw);
        var done = {}, firstErr = null;
        var refused = [];
        (j.results || []).forEach(function (r) {
          if (r.ok) done[r.id] = true;
          // A delivery note correction refused because the lorry already has a ticket: it can never be
          // accepted, so it leaves the waiting list and is kept apart (shown on Collect & dispatch).
          else if (r.error === 'ticketed') { done[r.id] = true; refused.push(r.id); }
          // v1.43 TUTUP HARI: an entry for a day already closed (or a close for a day with no chit, or closed twice)
          // can never be accepted either: it leaves the waiting list and is kept apart, with the reason shown.
          else if (/^(day_closed|already_closed|no_chit)$/.test(String(r.error))) { done[r.id] = true; refused.push(r.id); }
          // 1.130 Pekerja estet lain: the man is already present on another estate's chit that day (one man, one chit; the first
          // saved wins). It can never be accepted: kept apart with the reason, like a closed day.
          else if (/^on_chit:/.test(String(r.error))) { done[r.id] = true; refused.push(r.id); }
          else if (!firstErr) firstErr = r.error;
        });
        if (refused.length) {
          var keep = get('ea.refused', []);
          chunk.forEach(function (it) { if (refused.indexOf(it.row.id) >= 0) { var rr = (j.results || []).find(function (x) { return x.id === it.row.id; }); keep.push({ id: it.row.id, tab: it.tab, trip: it.row.trip || '', date: it.row.date || '', error: rr ? rr.error : '', at: Date.now(),
            // 1.135 (Brief_Kenapa_Tak_Boleh_Kunci v1.1 §3: "A refused record is never lost"): the whole record, so that once
            // the day is opened again it is keyed again with KUNCI SEMULA, never typed again
            pr: it.pr ? 1 : 0, estate: it.row.estate || '', row: it.row }); } });
          set('ea.refused', keep.slice(-200)); refusedAll += refused.length;
        }
        // Read the list again: something may have been saved while this was sending.
        var now = get(K.queue, []), before = now.length;
        now = now.filter(function (it) { return !done[it.row.id]; });
        sent += before - now.length - refused.length;
        set(K.queue, now); set(K.lastSent, Date.now()); changed();
        if (firstErr) { err = firstErr; break; }
        if (before === now.length) { err = 'refused'; break; }
        q = now.filter(isMine);
      }
      // Older office script: one entry per trip, as before.
      while (oneByOne && q.length) {
        var item = q[0];
        var r1 = await post({ action: 'save', tab: item.tab, row: item.row });
        if (!r1 || !r1.ok) { err = (r1 && r1.error) || 'refused'; break; }
        set(K.queue, get(K.queue, []).filter(function (it) { return it.row.id !== item.row.id; })); sent++;
        q = get(K.queue, []).filter(isMine);
        set(K.lastSent, Date.now()); changed();
      }
    } catch (e) { err = e && (e.name === 'AbortError' || e.name === 'SyntaxError') ? 'slow' : 'network'; }   // v1.19: late or unreadable answer = Google slow
    sending = false; changed();
    return err ? { sent: sent, error: err, refused: refusedAll } : { sent: sent, refused: refusedAll };
  }

  // ---------- asking the office for something back ----------
  // Shared by every room: e.g. the crop backlog worked out from everyone's entries.
  // Returns the office's answer, or null when there is no signal / no link.
  // An error on the phone is kept as an entry for the office (tab APP_ERROR), once per message a day.
  EA.reportError = function (where, err, estate) {
    try {
      var msg = String((err && err.message) || err || '').slice(0, 300);
      var stack = String((err && err.stack) || '').split('\n').slice(0, 3).join(' | ').slice(0, 400);
      var seen = get('ea.errSeen', {}), k = today() + '|' + where + '|' + msg;
      if (seen[k]) return;
      seen = {}; Object.keys(get('ea.errSeen', {})).forEach(function (x) { if (x.indexOf(today()) === 0) seen[x] = true; });
      seen[k] = true; set('ea.errSeen', seen);
      var user = EA.currentUser();
      var est = estate || (user && user.estates && user.estates[0]);
      if (!user || !est) return;
      EA.save('APP_ERROR', 'EA', est, { where: where, message: msg, stack: stack, version: String(EA.VERSION), agent: navigator.userAgent.slice(0, 200) });
    } catch (e) {}
  };
  window.addEventListener('error', function (e) { EA.reportError('page', e.error || e.message); });
  window.addEventListener('unhandledrejection', function (e) { EA.reportError('promise', e.reason); });

  // EA.askFull: the office's whole answer, or { ok:false, error:'nolink'|'offline'|'busy' } (v1.9).
  EA.askFull = async function (action, extra, waitMs) {
    var link = EA.sendLink(), user = EA.currentUser();
    if (!link || !user) return { ok: false, error: 'nolink' };
    if (!navigator.onLine) return { ok: false, error: 'offline' };
    try {
      // v1.19: asking for something back waits at most 30 s (sending still waits 60 s).
      var res = await EA.fetchWait(link, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: action, key: user.key, version: EA.VERSION, phone: EA.phone(), waiting: get(K.queue, []).length }, latBody(user), extra || {})) }, waitMs || 30000);
      var j = null;
      try { j = await res.json(); } catch (e2) { j = null; }
      if (j && j.sw) EA.setSwitches(j.sw);
      return j || { ok: false, error: 'slow' };          // Google's own error page: Google is slow
    } catch (e) { return { ok: false, error: e && e.name === 'AbortError' ? 'slow' : 'offline' }; }
  };
  // v1.97 MULA SEMULA LATIHAN (Brief_Latihan_Satu_Login 1.2 §2b, signed by Yu Chen 24 Nov 2026 "sign reset"): this phone's
  // practice records (the keys kept apart under "L:") and its practice entries still waiting to be sent are cleared.
  // Only ever in Latihan, and only keys that start with "L:fh." — a real record has no such key.
  EA.resetPracticeLocal = function () {
    if (!practiceNow()) return 0;
    var n = 0;
    try {
      var ks = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('L:fh.') === 0) ks.push(k); }
      ks.forEach(function (k) { localStorage.removeItem(k); n++; });
      var u = EA.currentUser(), lcode = !!u && /^L-/.test(String(u.code));
      var q = JSON.parse(localStorage.getItem(K.queue) || '[]');
      var keep = q.filter(function (it) { return !(it.pr || (lcode && it.row && it.row.keyed_by === u.code)); });
      if (keep.length !== q.length) localStorage.setItem(K.queue, JSON.stringify(keep));
    } catch (e) {}
    return n;
  };
  EA.ask = async function (action, extra) {
    var j = await EA.askFull(action, extra);
    return j && j.ok ? j : null;
  };

  // ---------- trying again by itself ----------
  // When the office is busy or there is no signal, the phone tries again after a
  // random wait (so many phones do not all try at the same second): about
  // 20–40 s, then longer each time, at most 5–10 minutes. Errors a person must
  // fix (wrong key, phone code clash, another estate...) are not retried.
  var NO_RETRY = /^(id_clash|not_your_estate|not_allowed|wrong_key|old_version|login|nolink|bad_|unknown_col|tab_missing_col|no_id)/;
  var retryTimer = null, fails = 0;
  EA.nextRetry = 0;
  function planRetry(err) {
    clearTimeout(retryTimer); retryTimer = null; EA.nextRetry = 0;
    if (!err || NO_RETRY.test(String(err))) { if (!err) fails = 0; changed(); return; }
    fails++;
    var base = Math.min(20000 * Math.pow(2, fails - 1), 300000);
    var wait = Math.round(base + Math.random() * base);
    EA.nextRetry = Date.now() + wait;
    retryTimer = setTimeout(autoSend, wait);
    changed();
  }
  function autoSend() {
    if (!EA.currentUser() || !EA.waitingMine() || sending) return;
    EA.send();
  }
  EA.send = async function () {
    if (sending) return { busy: true };
    var r = await sendNow();
    if (!r.test) planRetry(r.error || (EA.waitingMine() ? 'refused' : ''));
    // 1.134 (Brief_Kenapa_Tak_Boleh_Kunci v1.1, A2): a record the office refused leaves the waiting list, whether HANTAR
    // was pressed or the phone sent by itself. Say so every time (the shell shows it), not only after HANTAR.
    if (r.refused) { try { window.dispatchEvent(new CustomEvent('ea:refused', { detail: { n: r.refused } })); } catch (e) {} }
    return r;
  };
  EA.isSending = function () { return sending; };

  // Send by itself when signal comes back, when E-Book is opened again, and a
  // check every 3 minutes in case anything is still waiting.
  window.addEventListener('online', function () { fails = 0; autoSend(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') autoSend(); });
  setInterval(function () { if (!retryTimer) autoSend(); }, 180000);
})();
