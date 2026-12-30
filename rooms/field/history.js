// Field & Harvest: Rekod · Records (v1.26; was Sejarah · History, v1.7). Read only: it shows what was keyed.
// Approved by Yu Chen 21 Oct 2026 (Field & Harvest Brief, "Rekod & laporan bulan"; format A).
// - The month: four boxes (tandan, MT, ABW, hari tuai) that open detail pages like the estate's Excel,
//   PRINT MONTH REPORT (A4, 2 pages), then one short line per day grouped by week (P K L, present, bunches, MT).
// - One day opened: one page (plan and result per job, who did not work, lorries, one line for corrections).
// Where it comes from: this phone's own records (last 40 days, no signal needed), and with signal
// the office sends the whole month for the estate (days keyed on other phones too) and the crop detail.
// A record on this phone always wins over the office copy of the same record (it may be newer).
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var K = { cache: 'fh.hist.' };
  var el, ctx, month, openDay = '', pane = 'chit';
  var view = '';   // v1.47: '' = HARIAN (days), 'prog' = PROGRAM · Rancangan vs sebenar (rooms/field/program.js)
  // Rekod susun baru (Brief_Rekod_Susun_Baru v1.0, signed by YC Lee 30 Dec 2026 2:39 pm), Part A. Behind Ciri baru "rekodbaru".
  // via: 'home' = opened from a Rekod tile or line, 'lapor' = from Laporan › Bulanan (the month report's print), '' = the old ways in.
  var via = '';
  function lay() { return !!(EA.baru && ctx && EA.baru('rekodbaru', ctx.estate)); }
  function ui() { return EA.ui; }
  function esc(s) { return EA.ui.esc(s); }
  function $(sel) { return el.querySelector(sel); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function person(id) { var w = EA.lists.worker(id); return w ? w.name : id; }
  function task(code) { return EA.lists.task(code); }
  function jobName(code) { var t = task(code); return t ? EA.t(t.bm, t.en) : (code || ''); }
  function ym(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function monthLabel(m) { var x = new Date(m + '-01T00:00:00'); return EA.t(ui().monBm, ui().monEn)[x.getMonth()] + ' ' + x.getFullYear(); }
  var FULL_BM = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  var FULL_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function monthLong(m) { var x = new Date(m + '-01T00:00:00'); return EA.t(FULL_BM, FULL_EN)[x.getMonth()] + ' ' + x.getFullYear(); }
  function addMonths(m, n) { var x = new Date(m + '-01T00:00:00'); return ym(new Date(x.getFullYear(), x.getMonth() + n, 1)); }
  var FIRST_MONTH = '2026-01';   // nothing in E-Book before this
  function dayLabel(iso) { var d = new Date(iso + 'T00:00:00'); return EA.t(ui().dayBm, ui().dayEn)[d.getDay()] + ' ' + d.getDate() + ' ' + EA.t(ui().monBm, ui().monEn)[d.getMonth()]; }
  function gangShort(g) { var p = String(g || '').split(' · '); return EA.lang() === 'en' && p[1] ? p[1] : p[0] || EA.t('Lain-lain', 'Other'); }

  // ---------- the days, from this phone ----------
  function localDays(estate) {
    var days = {};
    function day(d) { return days[d] || (days[d] = { date: d, chits: [], work: [], harvest: 0, lorries: [], tickets: [], local: {} }); }
    (EA.fh.allChits ? EA.fh.allChits() : []).forEach(function (c) {
      if (c.estate !== estate) return;
      day(c.date).chits.push({ id: c.chit, at: c.confirmedAt, by: c.keyedName || c.keyedBy, rain: c.rain_mm, rainTime: c.rain_time || '',
        rows: c.rows.filter(function (r) { return r.status !== 'removed'; }),
        versions: c.versions || [{ at: c.confirmedAt, by: c.keyedName || c.keyedBy, changes: [] }], rev: c.rev || 1, raw: c });
    });
    EA.local.get('fh.work', []).forEach(function (s) {
      if (s.estate !== estate || !s.rec) return;
      var d = day(s.date); d.local.work = true;
      (s.rec.jobs || []).forEach(function (j) {
        d.work.push({ task: j.task_code, block: j.block, lots: j.lots, workers: j.workers, qty: j.qty, unit: j.unit, bunches: j.bunches, status: j.status, reason: j.reason, progress: j.progress, target: j.target, by: s.rec.keyedName || '', kat: s.rec.at || '' });
      });
      (s.rec.lines || []).forEach(function (l) { if (l.task_code === EA.lists.HARVEST) d.harvest += num(l.bunches); });
    });
    var tickets = {};
    EA.local.get('fh.tickets', []).forEach(function (t) {
      if (t.estate !== estate) return;
      var x = { no: t.ticket_no, trip: t.trip, mt: num(t.nett), bunches: num(t.bunches), abw: num(t.abw), date: t.date, by: t.keyedName || '', kat: t.at || '' };
      if (t.trip) tickets[t.trip] = x; else day(t.date).tickets.push(x);
    });
    EA.local.get('fh.collect', []).forEach(function (s) {
      var dsp = s.dispatch;
      if (s.estate !== estate || !dsp || dsp.replacedBy || !dsp.trip) return;
      day(s.date).lorries.push({ trip: dsp.trip, dn: dsp.dn, lorry: dsp.lorry, mill: dsp.mill, bunches: num(dsp.bunches), ticket: tickets[dsp.trip] || null });
      delete tickets[dsp.trip];
    });
    // A ticket for a lorry keyed on another phone: shown on its own ticket date.
    Object.keys(tickets).forEach(function (k) { var t = tickets[k]; day(t.date).tickets.push(t); });
    return days;
  }
  // This phone's records over the office's: same chit / lorry / ticket → the phone's copy.
  function merged(estate, m) {
    var loc = localDays(estate), off = (EA.local.get(K.cache + estate + '.' + m, null) || { days: [] }).days, out = {};
    off.forEach(function (d) { if (d.date.slice(0, 7) === m) out[d.date] = JSON.parse(JSON.stringify(d)); });
    Object.keys(loc).forEach(function (date) {
      if (date.slice(0, 7) !== m) return;
      var l = loc[date], o = out[date];
      if (!o) { out[date] = l; return; }
      l.chits.forEach(function (c) { o.chits = o.chits.filter(function (x) { return x.id !== c.id; }).concat([c]); });
      if (l.local.work) { o.work = l.work; o.harvest = l.harvest; }
      l.lorries.forEach(function (x) {
        var had = o.lorries.find(function (y) { return y.trip === x.trip; });
        if (had && !x.by && had.by) { x.by = had.by; x.kat = had.kat; }
        if (had && !x.ticket && had.ticket) x.ticket = had.ticket;          // the ticket keyed on the clerk's phone
        o.lorries = o.lorries.filter(function (y) { return y.trip !== x.trip; }).concat([x]);
      });
      l.tickets.forEach(function (t) { o.tickets = o.tickets.filter(function (y) { return y.no !== t.no; }).concat([t]); });
    });
    return Object.keys(out).sort().reverse().map(function (d) { return out[d]; });
  }

  // ---------- the numbers of a day ----------
  function dayFacts(d) {
    var rows = [];
    d.chits.forEach(function (c) { rows = rows.concat(c.rows); });
    var working = rows.filter(function (r) { return r.muster === 'H'; }).length, away = rows.length - working;
    var mt = 0, noTicket = 0;
    d.lorries.forEach(function (x) { if (x.ticket) mt += num(x.ticket.mt); else noTicket++; });
    d.tickets.forEach(function (t) { mt += num(t.mt); });
    var corrected = d.chits.reduce(function (a, c) { return a + Math.max(0, (c.versions || []).length - 1); }, 0);
    return { working: working, away: away, mt: Math.round(mt * 100) / 100, noTicket: noTicket, corrected: corrected };
  }

  // ---------- v1.26 Rekod: the month's crop from the office (bunches per harvester, tickets, budget) ----------
  var KC = 'fh.crop.';
  function crop(estate, m) { return EA.local.get(KC + estate + '.' + m, null); }
  // ---------- v1.137 Hasil ikut kawasan (Brief_Hasil_Ikut_Kawasan, signed by YC Lee 17 Dec 2026 2:48 pm) ----------
  // An estate whose land has more than one area (the Paitan group: Paitan SPLT, TKRS PJSB, 43 Acres 43AC) gets the office's
  // crop for each area beside the group's (crop.areas, keyed by company). Behind Ciri baru "Hasil ikut kawasan" (baru:kawasan).
  // Sugut and Meliau have one area: their answer has no areas, so nothing here shows and their screens are as before.
  var area = '', curCr = null;
  var AREA_COL = ['#2F6B3A', '#1d4e89', '#a35a0c', '#6b3a8f'];
  function areaList(cr, est) {
    est = est || (ctx && ctx.estate);
    if (!cr || !cr.areas || !(EA.baru && EA.baru('kawasan', est))) return null;
    var A = EA.lists.areasOf ? EA.lists.areasOf(est) : [];
    // In the block list's order (Paitan, TKRS, 43 Acres); an area the list does not know comes last.
    var cos = A.map(function (x) { return x.company; }).filter(function (co) { return cr.areas[co]; });
    Object.keys(cr.areas).forEach(function (co) { if (cos.indexOf(co) < 0) cos.push(co); });
    var out = cos.map(function (co, i) {
      var a = A.find(function (x) { return x.company === co; }) || { company: co, name: co, ha: 0 };
      return { company: co, name: a.name, ha: a.ha, blocks: a.blocks || [], col: AREA_COL[i % AREA_COL.length] };
    });
    return out.length > 1 ? out : null;
  }
  function areaCrop(cr, co) {
    co = co === undefined ? area : co;
    if (!co || !areaList(cr) || !cr.areas[co]) return cr;
    return Object.assign({ area: co, at: cr.at, estate: cr.estate, month: cr.month }, cr.areas[co]);
  }
  function areaName(cr, co) { var a = (areaList(cr) || []).find(function (x) { return x.company === co; }); return a ? a.name : co; }
  // The day's harvest by area (bunches), from the office's crop of the month.
  function areaDay(cr, iso) {
    var L = areaList(cr); if (!L || iso.slice(0, 7) !== cr.month) return [];
    var n = Number(iso.slice(8, 10));
    return L.map(function (a) { var b = 0; cr.areas[a.company].harvesters.forEach(function (h) { b += num(h.days[n]); }); return { a: a, b: b }; }).filter(function (x) { return x.b > 0; });
  }
  function areaTags(cr, iso) {
    return areaDay(cr, iso).map(function (x) { return '<i class="rk-ar" style="background:' + x.a.col + '">' + esc(x.a.name) + (areaDay(cr, iso).length > 1 ? ' ' + n0(x.b) : '') + '</i>'; }).join('');
  }
  function areaBlock(cr, list) {
    var L = areaList(cr); if (!L) return '';
    var h = '<div class="rk-chips" role="group" aria-label="' + EA.t('Kawasan', 'Area') + '"><button type="button" data-area=""' + (area ? '' : ' class="on" aria-pressed="true"') + '>' + EA.t('Semua', 'All') + '</button>' +
      L.map(function (a) { return '<button type="button" data-area="' + esc(a.company) + '"' + (area === a.company ? ' class="on" aria-pressed="true"' : '') + '><i style="background:' + a.col + '"></i>' + esc(a.name) + '</button>'; }).join('') + '</div>';
    if (area) {
      var a0 = L.find(function (x) { return x.company === area; }) || {};
      return h + '<p class="rk-arsub">' + esc(a0.company) + (a0.blocks && a0.blocks.length ? ' · ' + EA.t('Blok ', 'Blocks ') + esc(a0.blocks.join(', ')) : '') + (a0.ha ? ' · ' + a0.ha + ' Ha' : '') + '</p>';
    }
    var g = totals([], Object.assign({ area: '*' }, cr));
    h += '<div class="card rk-card rk-atot"><div class="ct"><b>' + EA.t('Jumlah kumpulan', 'Group total') + '</b><b class="big">' + f2(g.mt) + ' t</b></div><small>' + n0(g.bunches) + EA.t(' tandan · ', ' bunches · ') + cr.tickets.length + EA.t(' tiket', ' tickets') + (g.abw ? ' · ' + g.abw.toFixed(1) + ' kg' : '') + '</small></div>';
    h += L.map(function (a) {
      var t = totals([], areaCrop(cr, a.company)), b = cr.areas[a.company].budget;
      return '<button type="button" class="card rk-card rk-acard" data-area="' + esc(a.company) + '"><div class="ct"><b><i style="background:' + a.col + '"></i>' + esc(a.name) + '</b><b class="big">' + f2(t.mt) + ' t</b></div>' +
        '<div class="k3"><span><b>' + n0(t.bunches) + '</b>' + EA.t('tandan', 'bunches') + '</span><span><b' + (b && b.abw && t.abw && t.abw < b.abw ? ' class="bad-text"' : '') + '>' + (t.abw ? t.abw.toFixed(1) + ' kg' : '—') + '</b>' + EA.t('sebiji', 'a bunch') + '</span><span><b>' + t.harvestDays + '</b>' + EA.t('hari tuai', 'harvest days') + '</span></div>' +
        '<small>' + esc(a.company) + ' · ' + t.lorries + EA.t(' tiket', ' tickets') + (b && b.mt ? ' · ' + EA.t('bajet ', 'budget ') + b.mt + ' t · ' + Math.round(t.mt / b.mt * 100) + '%' : '') + (a.ha && t.mt ? ' · ' + (t.mt / a.ha).toFixed(2) + ' t/ha' : '') + ' ›</small></button>';
    }).join('');
    // Where the gang harvested each day: a small calendar, a colour per area (two colours when it split).
    var dm = daysIn(cr.month), x = new Date(cr.month + '-01T00:00:00'), cells = '';
    for (var i = 1; i <= dm; i++) {
      var ad = areaDay(cr, cr.month + '-' + String(i).padStart(2, '0')), bg = '';
      if (ad.length === 1) bg = ad[0].a.col; else if (ad.length > 1) bg = 'linear-gradient(135deg,' + ad[0].a.col + ' 50%,' + ad[1].a.col + ' 50%)';
      cells += '<span class="' + (bg ? 'y' : '') + (new Date(x.getFullYear(), x.getMonth(), i).getDay() === 0 ? ' sun' : '') + '"' + (bg ? ' style="background:' + bg + '"' : '') + '>' + i + '</span>';
    }
    h += '<div class="card rk-card"><h2>' + EA.t('Kumpulan tuai di mana', 'Where the gang harvested') + '</h2><div class="rk-acal">' + cells + '</div><p class="rk-aleg">' +
      L.map(function (a) { return '<span><i style="background:' + a.col + '"></i>' + esc(a.name) + '</span>'; }).join('') + '<span><i class="z"></i>' + EA.t('tiada tuai', 'no harvest') + '</span></p></div>';
    return h;
  }
  function canPrint(u) { return !!u && /^(Owner|HQ|Clerk|Manager)$/.test(u.role); }
  function daysIn(m) { var x = new Date(m + '-01T00:00:00'); return new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); }
  function shortDay(iso) { var d = new Date(iso + 'T00:00:00'); return EA.t(['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])[d.getDay()] + ' ' + d.getDate(); }
  function f2(n) { return (Math.round(num(n) * 100) / 100).toFixed(2); }
  function n0(n) { return Math.round(num(n)).toLocaleString('en-US'); }
  // The month's totals: from the office's crop answer when there is one, otherwise from the days.
  function totals(list, c) {
    var t = { bunches: 0, mt: 0, harvestDays: 0, lorries: 0 };
    if (c && c.area) list = [];   // v1.137: one area's crop comes from the office only (the phone's days are the whole group's)
    list.forEach(function (d) { if (d.harvest > 0) t.harvestDays++; t.lorries += d.lorries.length + d.tickets.length; });
    if (c && c.harvesters) {
      var days = {};
      c.harvesters.forEach(function (h) { Object.keys(h.days).forEach(function (k) { t.bunches += num(h.days[k]); days[k] = 1; }); });
      t.harvestDays = Math.max(t.harvestDays, Object.keys(days).length);
      t.mt = c.tickets.reduce(function (a, x) { return a + num(x.nett); }, 0);
      t.lorries = Math.max(t.lorries, c.tickets.length);
    } else {
      list.forEach(function (d) { t.bunches += d.harvest; t.mt += dayFacts(d).mt; });
    }
    t.mt = Math.round(t.mt * 100) / 100;
    t.abw = t.bunches && t.mt ? Math.round(t.mt * 1000 / t.bunches * 100) / 100 : 0;
    return t;
  }
  function tiles(t, on) {
    return '<div class="rk-sum">' + [['tandan', n0(t.bunches), EA.t('tandan', 'bunches')], ['mt', f2(t.mt), 'MT'], ['abw', t.abw ? t.abw.toFixed(2) : '—', EA.t('ABW kg', 'ABW kg')], ['hari', String(t.harvestDays), EA.t('hari tuai', 'harvest days')]].map(function (x) {
      return '<button type="button" data-detail="' + x[0] + '"' + (on === x[0] ? ' class="on" aria-pressed="true"' : '') + '><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></button>';
    }).join('') + '</div>';
  }

  // ---------- the screen ----------
  var detail = '';
  // v1.62: the Rekod tab's tiles pick the view, so the screen says which one it is (no second row of buttons)
  function ktK() { return /^kertas[TDAH]$/.test(view) && EA.fh.kertas && EA.fh.kertas.on(ctx.estate) ? view.slice(6) : ''; }   // Part C: a record checked against paper
  function title() { var vo = EA.fh.viewOnly && EA.fh.viewOnly(ctx.user);
    if (lay() && !view) return via === 'lapor' ? EA.t('Laporan bulan', 'Month report') : EA.t('Rekod harian', 'Daily record');
    if (lay() && view === 'prog') return EA.t('Rawatan ikut blok', 'Upkeep by block');
    if (ktK()) return EA.fh.kertas.name(ktK());
    if (view === 'borang') return EA.t('Borang', 'Forms'); if (view === 'kadar') return EA.t('Kadar upah', 'Piece rate');   // 1.148: short, so the title stays on one line on a phone
    return (vo ? EA.t('Operasi', 'Operations') : EA.t('Rekod', 'Records')) + ' · ' + (view === 'prog' ? EA.t('Program', 'Plan vs actual') : view === 'org' ? EA.t('Orang', 'People') : view === 'hujan' ? EA.t('Hujan', 'Rain') : view === 'borang' ? EA.t('Borang', 'Forms') : view === 'kadar' ? EA.t('Kadar upah', 'Piece rate') : EA.t('Harian', 'Daily')); }
  function head(h1, sub, backId) {
    var vo = EA.fh.viewOnly && EA.fh.viewOnly(ctx.user), testing = !EA.roomLive(ctx.room, ctx.estate);
    return '<div class="room-top"><button type="button" class="back-btn" id="' + backId + '">‹ BACK<small>‹ BALIK</small></button>' +
      '<div class="grow"><h1>' + h1 + '</h1><span class="brand-sub">' + sub + '</span></div>' +
      (vo && !(ktK() && /^(Clerk|Owner)$/.test(ctx.user.role)) ? '<span class="view-badge">' + EA.t('LIHAT SAHAJA', 'VIEW ONLY') + '</span>' : '') +
      (testing ? '<span class="test-badge">' + EA.t('UJIAN', 'TEST') + '</span>' : '') + '</div>' + EA.fh.tabs('history', ctx.user);
  }
  function render(container, c) {
    el = container; ctx = c; rainMap = null;
    if (!month) month = ym(new Date());
    if (detail) return renderDetail();
    if (openDay) return renderDay();
    var vo = EA.fh.viewOnly && EA.fh.viewOnly(ctx.user);
    var list = merged(ctx.estate, month), thisMonth = ym(new Date());
    var cr = crop(ctx.estate, month), t = totals(list, areaCrop(cr));
    curCr = cr; if (area && !areaList(cr)) area = '';
    var cache = EA.local.get(K.cache + ctx.estate + '.' + month, null);
    var progOn = EA.fh.program && (EA.practice && EA.practice() || (ctx.user && ctx.user.role === 'Owner') || EA.today() >= (EA.lists.programFrom || ''));
    var prog = view === 'prog' && progOn;
    var rain = view === 'hujan' && !!EA.fh.rain;   // v1.129: HUJAN, the month's rainfall record (rooms/field/rain.js)
    var kadar = view === 'kadar' && !!EA.fh.kadar && !!EA.baru && EA.baru('kadar', ctx.estate);   // 1.148: KADAR UPAH, the piece rate form (rooms/field/kadar.js)
    var forms = view === 'borang' && !!EA.fh.forms && !!EA.baru && EA.baru('borang', ctx.estate);   // 1.145: BORANG, the group's maintenance forms (rooms/field/forms.js)
    var orgOn = !!EA.fh.people, org = view === 'org' && orgOn;          // v1.50: ORANG, the month by person (everyone who sees Rekod)
    el.innerHTML = head(esc(title()), esc(ctx.estate), 'hs-back') +
      (vo && month === thisMonth && !prog && !org && !rain && !forms && !kadar && !ktK() ? todayCard(list) : '') +
      // v1.62: HARIAN · PROGRAM · ORANG are the Rekod tab's tiles now; the row of buttons that repeated them is gone.

      // v1.11: one line for any number of months: ‹ Month › and a year grid behind the month name.
      '<div class="mstep" role="group" aria-label="' + EA.t('Bulan', 'Month') + '">' +
        '<button type="button" id="hs-prev" aria-label="' + EA.t('Bulan sebelum', 'Month before') + '"' + (month <= FIRST_MONTH ? ' disabled' : '') + '>‹</button>' +
        '<button type="button" class="m" id="hs-pick"><b>' + esc(monthLong(month)) + ' ▾</b><small>' + list.length + EA.t(' hari ada rekod', ' days with records') + '</small></button>' +
        '<button type="button" id="hs-next" aria-label="' + EA.t('Bulan selepas', 'Month after') + '"' + (month >= thisMonth ? ' disabled' : '') + '>›</button></div>' +
      (prog ? '<div id="pg-box">' + EA.fh.program.html(ctx.estate, month, lay() ? { rawat: true, judge: !(EA.papan && EA.papan.on(ctx.user, ctx.estate)) } : null) + '</div>' :
       org ? '<div id="or-box">' + EA.fh.people.html(ctx.estate, month, list, cr, ctx.user) + '</div>' :
       rain ? '<div id="rn-box">' + EA.fh.rain.html(ctx.estate, month, rainDays(), ctx.user) + '</div>' :
       kadar ? '<div id="ku-box">' + EA.fh.kadar.html(ctx.estate, month, ctx.user) + '</div>' :
       ktK() ? '<div id="kt-box">' + EA.fh.kertas.html(ctx.estate, month, ctx.user, ktK()) + '</div>' :
       forms ? '<div id="fm-box">' + EA.fh.forms.html(ctx.estate, month, ctx.user) + '</div>' : areaBlock(cr, list) + dayRest(list, t, cache));
    wireMain(prog, org, list, cr, rain, forms, kadar);
  }
  // The gauge reading for the last day of a month is on the chit of the 1st, so the rain page reads both months.
  function rainDays() { return merged(ctx.estate, month).concat(merged(ctx.estate, addMonths(month, 1))); }
  function dayRest(list, t, cache) {
    // new layout: the boxes are the Hasil tile's lines, and the month report prints from Laporan
    return (lay() ? '' : tiles(t, '')) +
      (canPrint(ctx.user) && (!lay() || via === 'lapor') ? '<button type="button" class="rk-print" id="rk-print"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg><span>PRINT MONTH REPORT<small>Cetak laporan bulan · PDF</small></span></button>' : '') +
      '<div id="hs-list">' + (list.length || month === ym(new Date()) ? weeks(withMissing(list)) :
        '<p class="hint">' + EA.t('Tiada rekod untuk bulan ini.', 'No records for this month.') + '</p>') + '</div>' +
      '<p class="hint" id="hs-note">' + EA.t('P = chit pagi · K = kerja harian · L = lori/tiket. Hijau ada, kuning patut ada tetapi tiada. ', 'P = morning chit · K = day\'s work · L = lorry/ticket. Green there, yellow should be there but is not. ') +
        (cache ? EA.t('Dari pejabat dan telefon ini · dikemas kini ', 'From the office and this phone · updated ') + esc(cache.at) :
        EA.t('Dari telefon ini sahaja (40 hari). Bulan lain dari pejabat bila ada isyarat.', 'From this phone only (40 days). Other months come from the office when there is signal.')) + '</p>';
  }
  function wireMain(prog, org, list, cr, rain, forms, kadar) {
    var thisMonth = ym(new Date());
    el.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { view = b.dataset.view; if (EA.fh.peopleReset) EA.fh.peopleReset(); render(el, ctx); }; });
    $('#hs-back').onclick = function () { if (pop()) return; location.hash = ''; };
    if (via !== 'lapor') remember(title());
    function go(m) { month = m; if (EA.fh.peopleReset) EA.fh.peopleReset(); render(el, ctx); }
    $('#hs-prev').onclick = function () { if (month > FIRST_MONTH) go(addMonths(month, -1)); };
    $('#hs-next').onclick = function () { if (month < thisMonth) go(addMonths(month, 1)); };
    $('#hs-pick').onclick = function () { pickMonth(Number(month.slice(0, 4)), go); };
    el.querySelectorAll('[data-day]').forEach(function (b) { b.onclick = function () { openDay = b.dataset.day; render(el, ctx); window.scrollTo(0, 0); }; });
    el.querySelectorAll('[data-detail]').forEach(function (b) { b.onclick = function () { detail = b.dataset.detail; render(el, ctx); window.scrollTo(0, 0); }; });
    var pb = $('#rk-print'); if (pb) pb.onclick = printSheet;
    el.querySelectorAll('[data-area]').forEach(function (b) { b.onclick = function () { area = b.dataset.area; render(el, ctx); }; });
    if (prog) { EA.fh.program.wire($('#pg-box'), ctx, month, function () { if (el && document.body.contains(el) && !el.hidden) render(el, ctx); }); return; }
    if (rain) EA.fh.rain.wire($('#rn-box'), ctx, month, rainDays(), function () { if (el && document.body.contains(el) && !el.hidden) { quiet = true; try { render(el, ctx); } finally { quiet = false; } } });
    if (kadar) { EA.fh.kadar.wire($('#ku-box'), ctx, month, function () { if (el && document.body.contains(el) && !el.hidden && view === 'kadar') { quiet = true; try { render(el, ctx); } finally { quiet = false; } } }); return; }
    if (ktK()) { EA.fh.kertas.wire($('#kt-box'), ctx, month, ktK(), function () { if (el && document.body.contains(el) && !el.hidden && $('#kt-box')) { quiet = true; try { render(el, ctx); } finally { quiet = false; } } }); if (!quiet) refresh(); return; }   // the days too: a tap on a day opens it
    if (forms) { EA.fh.forms.wire($('#fm-box'), ctx, month, function () { if (el && document.body.contains(el) && !el.hidden && view === 'borang') { quiet = true; try { render(el, ctx); } finally { quiet = false; } } }); return; }
    if (org) EA.fh.people.wire($('#or-box'), ctx, month, function () { if (el && document.body.contains(el) && !el.hidden) render(el, ctx); }, list, cr);
    if (!quiet) refresh();
  }
  // v1.51.3 (Yu Chen, 6 Nov: "cannot show 5 and 6 Nov record?"): a working day with nothing keyed used to vanish
  // from the list. Now every working day (Monday to Saturday, not a public holiday) from the first live day of the
  // month (or the 1st, this month) up to today gets a row; a day with nothing gets yellow P and K: "tiada rekod".
  function withMissing(list) {
    var t = EA.today(), have = {}, live = list.filter(function (d) { return !d.imp || d.chits.some(function (c) { return !c.imp; }); });
    list.forEach(function (d) { have[d.date] = true; });
    var from = live.length ? live[live.length - 1].date : (month === ym(new Date()) ? month + '-01' : '');
    if (!from) return list;
    var end = month + '-' + String(daysIn(month)).padStart(2, '0'), stop = t < end ? t : end, out = list.slice();
    var hol = EA.lists.holidays || [];
    for (var d = new Date(from + 'T00:00:00'); ; d.setDate(d.getDate() + 1)) {
      var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (iso > stop) break;
      if (!have[iso] && d.getDay() !== 0 && hol.indexOf(iso) < 0) out.push({ date: iso, missing: true });
    }
    return out.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }
  function missLine(d) {
    var today = d.date === EA.today();
    return '<div class="rk-r rk-miss"><span class="d"><b>' + esc(shortDay(d.date)) + '</b><small><i class="rk-open">' +
      (today ? EA.t('belum ada rekod hari ini', 'nothing yet today') : EA.t('tiada rekod', 'nothing came in')) + '</i></small></span>' +
      '<span class="rk-dots"><i class="w">P</i><i class="' + (today ? 'o' : 'w') + '">K</i><i class="o">L</i></span>' +
      '<span class="n">—</span><span class="n">—</span><span class="n">—</span></div>';
  }
  // Monday-to-Sunday weeks, newest first, each with its bunches and MT.
  function weekStart(iso) { var d = new Date(iso + 'T00:00:00'), k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return d; }
  function weeks(list) {
    var groups = [], by = {};
    list.forEach(function (d) {
      var s = weekStart(d.date), key = s.toDateString();
      if (!by[key]) { by[key] = { start: s, days: [] }; groups.push(by[key]); }
      by[key].days.push(d);
    });
    var nowKey = weekStart(EA.today()).toDateString();
    return groups.map(function (g) {
      var e = new Date(g.start); e.setDate(e.getDate() + 6);
      var b = 0, mt = 0; g.days.forEach(function (d) { if (d.missing) return; b += d.harvest; mt += dayFacts(d).mt; });
      var mons = EA.t(ui().monBm, ui().monEn);
      var label = (g.start.toDateString() === nowKey ? EA.t('Minggu ini · ', 'This week · ') : '') + g.start.getDate() + (g.start.getMonth() !== e.getMonth() ? ' ' + mons[g.start.getMonth()] : '') + '–' + e.getDate() + ' ' + mons[e.getMonth()];
      return '<div class="rk-wk"><span>' + esc(label) + '</span><span>' + n0(b) + EA.t(' tandan', ' bunches') + (mt ? ' · ' + f2(mt) + ' MT' : '') + '</span></div>' +
        '<div class="rk-tbl"><div class="rk-r rk-h"><span>' + EA.t('Hari', 'Day') + '</span><span>P K L</span><span class="n">' + EA.t('Hadir', 'Present') + '</span><span class="n">' + EA.t('Tandan', 'Bunches') + '</span><span class="n">MT</span></div>' +
        g.days.map(function (d) { return d.missing ? missLine(d) : dayLine(d); }).join('') + '</div>';
    }).join('');
  }
  // The rain that FELL that day (its reading is keyed on the next morning's chit), from the same reader as the Rain page, so the two never differ.
  var rainMap = null, rainFor = '';
  function rainOf(d) {
    if (!EA.fh.rain) return null;
    if (!rainMap || rainFor !== ctx.estate + '.' + month) { rainMap = EA.fh.rain.readings(rainDays()); rainFor = ctx.estate + '.' + month; }
    var x = rainMap[d.date]; return x ? x.mm : null;
  }
  function dayLine(d) {
    var f = dayFacts(d), today = EA.today();
    var hasChit = d.chits.length > 0, hasWork = d.work.length > 0, hasLorry = d.lorries.length + d.tickets.length > 0;
    var anyH = f.working > 0, live = !d.imp || d.chits.some(function (c) { return !c.imp; });
    var P = hasChit ? 'y' : (live && (hasWork || hasLorry) ? 'w' : 'o');
    var Kd = hasWork ? 'y' : (live && hasChit && anyH && d.date < today && !d.imp ? 'w' : 'o');
    var L = hasLorry ? 'y' : 'o';
    var rest = !d.harvest && !hasWork && !hasLorry && !anyH;
    var sub = f.corrected ? EA.t('dibetulkan ', 'corrected ') + f.corrected + '×' : d.imp && !d.chits.some(function (c) { return !c.imp; }) ? '<i class="rk-old">' + EA.t('Data lama', 'Old data') + '</i>' : rest ? EA.t('tiada tuaian', 'no harvest') : f.noTicket ? EA.t('belum ada tiket', 'no ticket yet') : '';
    var rows = f.working + f.away;
    var at = areaTags(curCr, d.date); if (at) sub = at + (sub ? ' · ' + sub : '');   // v1.137: the day's area(s)
    if (lay() && rainOf(d) > 0) sub = '<i class="rk-rain">' + EA.t('hujan ', 'rain ') + rainOf(d) + ' mm</i>' + (sub ? ' · ' + sub : '');
    // v1.43 TUTUP HARI: the day's close from the office (closed · open · reopened for a fix).
    if (d.close === 'closed') sub = (sub ? sub + ' · ' : '') + '<i class="rk-closed">' + EA.t('ditutup', 'closed') + '</i>';
    else if (d.close === 'reopened' || d.close === 'fixing') sub = (sub ? sub + ' · ' : '') + '<i class="rk-open">' + EA.t('dibuka semula', 'reopened') + '</i>';
    else if (d.close === 'open' && hasChit && d.date < today) sub = (sub ? sub + ' · ' : '') + '<i class="rk-open">' + EA.t('belum ditutup', 'not closed') + '</i>';
    return '<button type="button" class="rk-r' + (rest ? ' rest' : '') + '" data-day="' + d.date + '"><span class="d"><b>' + esc(shortDay(d.date)) + '</b><small>' + sub + '</small></span>' +
      '<span class="rk-dots"><i class="' + P + '">P</i><i class="' + Kd + '">K</i><i class="' + L + '">L</i></span>' +
      '<span class="n">' + (rows ? f.working + '/' + rows : '—') + '</span><span class="n">' + (d.harvest ? n0(d.harvest) : '—') + '</span>' +
      '<span class="n' + (f.mt > 0 ? ' mt' : '') + '">' + (f.mt > 0 ? f2(f.mt) : '—') + '</span></button>';
  }
  // v1.12 Operasi: the estate's day at a glance, for the clerk and the manager (view only).
  function todayCard(list) {
    var t = EA.today(), d = list.find(function (x) { return x.date === t; });
    var cache = EA.local.get(K.cache + ctx.estate + '.' + month, null);
    var at = cache && cache.at ? String(cache.at).slice(-5) : '';
    var chit = d && d.chits.length ? d.chits[d.chits.length - 1] : null;
    var f = d ? dayFacts(d) : null;
    var workDone = d && d.work && d.work.length;
    var lorries = d ? d.lorries.length : 0, waitTicket = f ? f.noTicket : 0;
    var jobs = [];
    if (chit) chit.rows.forEach(function (r) { if (r.muster === 'H' && r.task_code) { var k = (EA.lists.task(r.task_code) ? EA.t(EA.lists.task(r.task_code).bm, EA.lists.task(r.task_code).en) : r.task_code) + ' ' + EA.t('Blk ', 'Blk ') + (r.block || ''); if (jobs.indexOf(k) < 0) jobs.push(k); } });
    function box(cls, big, small) { return '<div class="tc ' + cls + '"><b>' + big + '</b>' + small + '</div>'; }
    return '<button type="button" class="card today-card"' + (d ? ' data-day="' + t + '"' : '') + '>' +
      '<div class="tc-top"><b>' + EA.t('Hari ini', 'Today') + ' · ' + esc(dayLabel(t)) + '</b>' + (at ? '<span class="live">● ' + esc(at) + '</span>' : '') + '</div>' +
      '<div class="tc-row">' +
        box(chit ? 'ok' : 'wait', chit ? '✓ ' + esc(chit.at || '') : EA.t('Belum', 'Not yet'), EA.t('Pagi', 'Morning')) +
        box(workDone ? 'ok' : 'wait', workDone ? '✓' : EA.t('Belum', 'Not yet'), EA.t('Kerja', 'Work')) +
        box(waitTicket ? 'wait' : (lorries ? 'ok' : ''), lorries + EA.t(' lori', lorries === 1 ? ' lorry' : ' lorries'), waitTicket ? EA.t('Tiket belum', 'No ticket yet') : EA.t('Lori', 'Lorry')) +
      '</div>' +
      (chit ? '<p class="hint">' + f.working + EA.t(' hadir · ', ' at work · ') + f.away + EA.t(' tidak', ' not') + (jobs.length ? ' · ' + esc(jobs.slice(0, 3).join(' · ')) : '') + '</p>' :
        '<p class="hint">' + EA.t('Belum ada rekod hari ini dari staf. Perlu isyarat untuk muat dari pejabat.', 'Nothing from the staff yet today. Needs signal to load from the office.') + '</p>') +
      '</button>';
  }
  // The year grid: 12 months, a dot where this phone has records, months to come greyed out.
  function hasData(m) { return merged(ctx.estate, m).length > 0; }
  function pickMonth(year, go) {
    var thisMonth = ym(new Date()), firstY = Number(FIRST_MONTH.slice(0, 4)), nowY = Number(thisMonth.slice(0, 4));
    var mons = EA.t(ui().monBm, ui().monEn);
    ui().openSheet('<h2 id="sheet-title">' + EA.t('Pilih bulan', 'Pick a month') + '</h2>' +
      '<div class="yr"><button type="button" id="yr-prev"' + (year <= firstY ? ' disabled' : '') + '>‹</button><b>' + year + '</b>' +
      '<button type="button" id="yr-next"' + (year >= nowY ? ' disabled' : '') + '>›</button></div>' +
      '<div class="mgrid">' + mons.map(function (name, i) {
        var m = year + '-' + String(i + 1).padStart(2, '0'), off = m > thisMonth || m < FIRST_MONTH;
        return '<button type="button" data-m="' + m + '"' + (off ? ' disabled' : '') + (m === month ? ' class="on"' : '') + '>' + esc(name) +
          (!off && hasData(m) ? '<i class="dot"></i>' : '') + '</button>';
      }).join('') + '</div>' +
      '<p class="hint">' + EA.t('Titik = ada rekod di telefon ini. Bulan lain dimuat dari pejabat bila ada isyarat.', 'Dot = records on this phone. Other months load from the office with signal.') + '</p>' +
      '<div class="actions"><button class="btn btn-ghost" type="button" id="mq-this">THIS MONTH<small>Bulan ini</small></button>' +
      '<button class="btn btn-ghost" type="button" id="mq-last">LAST MONTH<small>Bulan lepas</small></button></div>',
      function (s) {
        s.querySelector('#yr-prev').onclick = function () { pickMonth(year - 1, go); };
        s.querySelector('#yr-next').onclick = function () { pickMonth(year + 1, go); };
        s.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { ui().closeSheet(); go(b.dataset.m); }; });
        s.querySelector('#mq-this').onclick = function () { ui().closeSheet(); go(thisMonth); };
        s.querySelector('#mq-last').onclick = function () { ui().closeSheet(); go(addMonths(thisMonth, -1)); };
      });
  }
  var quiet = false, asking = {};
  async function refresh() {
    if (!EA.sendLink() || !navigator.onLine) return;
    var m = month, est = ctx.estate, key = est + '.' + m;
    if (asking[key]) return;
    asking[key] = true;
    var r = null, c = null;
    var nm = addMonths(m, 1), more = view === 'hujan' && nm <= ym(new Date()) ? EA.ask('history', { estate: est, month: nm }) : null;   // v1.129: the 31st's rain is on the next month's first chit
    try { var both = await Promise.all([EA.ask('history', { estate: est, month: m }), EA.ask('crop', { estate: est, month: m }), more]); r = both[0]; c = both[1]; if (both[2] && both[2].days) EA.local.set(K.cache + est + '.' + nm, { at: both[2].at, days: both[2].days }); }
    finally { asking[key] = false; }
    if (r && r.days) EA.local.set(K.cache + key, { at: r.at, days: r.days });
    if (c && c.harvesters) EA.local.set(KC + key, c);
    if (!r && !c) return;
    // v1.19: redraw without asking again (asking on every redraw made a loop of office calls).
    if (el && document.body.contains(el) && !el.hidden && month === m && ctx.estate === est) { quiet = true; try { render(el, ctx); } finally { quiet = false; } }
  }

  // ---------- Rekod susun baru, Part B (Brief_Rekod_Susun_Baru v1.0 §3c and §5): no dead ends, who keyed it, find, continue ----------
  // A ticket, DN, name, block or date on a page is a link. Every link remembers the page it left, so BALIK goes back there.
  var trail = [], LAST = 'ea.rekod.last', dayNow = null;
  function onPage() { return !!(el && ctx && location.hash.indexOf('field-harvest/history') >= 0 && document.body.contains(el) && !el.hidden); }
  function now() { return { view: view, detail: detail, openDay: openDay, month: month, via: via, byBlock: byBlock, man: EA.fh.peopleAt ? EA.fh.peopleAt() : '', y: window.scrollY || 0 }; }
  function put(o) { view = o.view || ''; detail = o.detail || ''; openDay = o.openDay || ''; month = o.month || month; via = o.via || via; byBlock = !!o.byBlock; if (EA.fh.peopleReset) EA.fh.peopleReset(); if (o.man && EA.fh.peopleOpen) EA.fh.peopleOpen(o.man); }
  function pop() { if (!trail.length) return false; var o = trail.pop(); put(o); render(el, ctx); window.scrollTo(0, o.y || 0); return true; }
  EA.fh.recBack = pop;
  function leap(est, o) {   // o: { day } | { detail, month } | { view, month, man }
    ui().closeSheet();
    var m = o.month || (o.day ? o.day.slice(0, 7) : month);
    if (onPage() && ctx.estate === est) { trail.push(now()); put({ view: o.view, detail: o.detail, openDay: o.day, month: m, man: o.man, via: via }); render(el, ctx); window.scrollTo(0, 0); return; }
    EA.fh.history.open({ view: o.view, detail: o.detail, day: o.day, month: m, man: o.man }); location.hash = 'field-harvest/history';
  }
  function remember(label) { if (lay() && via !== 'lapor') EA.local.set(LAST, { u: ctx.user.code, e: ctx.estate, d: EA.today(), n: label, s: now() }); }
  EA.fh.recResume = function (x) { var s = x.s || {}; EA.fh.history.open({ view: s.view, detail: s.detail, day: s.openDay, month: s.month, man: s.man }); location.hash = 'field-harvest/history'; };
  // A line that opens something is a button; without a link, or in the old layout, it is the plain line of before.
  function row(link, inner) { return link && lay() ? '<button type="button" class="rk-job rk-go" ' + link + '>' + inner + '<i class="rk-ar" aria-hidden="true">›</i></button>' : '<div class="rk-job">' + inner + '</div>'; }
  function dmy(iso) { return Number(String(iso).slice(8, 10)) + '/' + Number(String(iso).slice(5, 7)); }
  function keyed(x, imp) {
    if (imp) return EA.t('Data lama, dari fail ladang', 'Old data, from the estate files');
    if (!x || !x.by) return EA.t('Belum diketahui di telefon ini', 'Not known on this phone yet');
    var k = String(x.kat || ''), t = (k.match(/(\d\d:\d\d)/) || [])[1] || '', d = /^\d{4}-\d\d-\d\d/.test(k) ? dmy(k) + (t ? ', ' : '') : '';
    return x.by + (d || t ? ' · ' + d + t : '');
  }
  function line(a, b, bad) { return '<div class="hrow"><span>' + a + '</span><b' + (bad ? ' class="bad-text"' : '') + '>' + b + '</b></div>'; }
  function btn(id, bm, en) { return '<button type="button" class="btn btn-ghost" id="' + id + '">' + en.toUpperCase() + '<small>' + bm.toUpperCase() + '</small></button>'; }
  // Who keyed each part of one day: the chit, the work, the DN, the ticket, the close.
  function whoSheet(d) {
    var c = d.chits.length ? d.chits[d.chits.length - 1] : null, tk = d.lorries.map(function (x) { return x.ticket; }).filter(Boolean).concat(d.tickets);
    function many(a) { var s = []; a.forEach(function (x) { var k = keyed(x, d.imp); if (s.indexOf(k) < 0) s.push(k); }); return s.length > 3 ? s.slice(0, 3).map(esc).join('<br>') + '<br>+' + (s.length - 3) : s.map(esc).join('<br>'); }
    ui().openSheet('<h2 id="sheet-title">' + EA.t('Siapa kunci? · ', 'Who keyed it? · ') + esc(shortDay(d.date)) + '</h2>' +
      (c ? line('Chit', esc(keyed({ by: c.byName || c.by, kat: c.at }, c.imp)) + ((c.versions || []).length > 1 ? '<br>' + EA.t('dibetulkan ', 'corrected ') + (c.versions.length - 1) + '×' : '')) : line('Chit', EA.t('tiada', 'none'))) +
      line(EA.t('Kerja', 'Work'), d.work.length ? many(d.work) : EA.t('tiada', 'none')) + line('DN', d.lorries.length ? many(d.lorries) : EA.t('tiada', 'none')) + line(EA.t('Tiket', 'Ticket'), tk.length ? many(tk) : EA.t('tiada', 'none')) +
      line(EA.t('Tutup hari', 'Day close'), d.close === 'closed' ? esc(keyed({ by: d.closeBy, kat: d.closeAt })) : EA.t('belum', 'not yet')) +
      '<p class="hint">' + EA.t('Nombor salah? Orang yang kunci betulkan di skrinnya, bukan di sini.', 'A wrong number? The person who keyed it corrects it on his own screen, not here.') + '</p>');
  }
  // Every lorry and ticket this phone holds for one month: the day list and the crop answer say the same lorry in two ways.
  function recsOf(est, m) {
    var out = [], byNo = {}, cr = crop(est, m);
    merged(est, m).forEach(function (d) {
      d.lorries.forEach(function (x) { var t = x.ticket, r = { trip: x.trip, dn: String(x.dn || ''), day: d.date, lorry: x.lorry || '', mill: x.mill || '', bunches: num(x.bunches), dnBy: x, imp: !!d.imp, no: t ? String(t.no) : '', t: t }; if (t) byNo[r.no] = r; out.push(r); });
      d.tickets.forEach(function (t) { var r = { dn: '', day: '', lorry: '', mill: '', bunches: num(t.bunches), imp: !!d.imp, no: String(t.no), t: t }; byNo[r.no] = r; out.push(r); });
    });
    (cr && cr.tickets || []).forEach(function (c) {
      var r = byNo[String(c.no)];
      if (!r) { r = { dn: '', day: '', lorry: '', mill: '', bunches: num(c.bunches), imp: !!c.imp, no: String(c.no), t: { no: c.no, mt: c.nett, abw: c.abw, date: c.date } }; byNo[r.no] = r; out.push(r); }
      r.c = c; r.dn = r.dn || c.dn; r.lorry = r.lorry || c.lorry; r.mill = r.mill || c.mill; r.bunches = r.bunches || num(c.bunches);
    });
    // a ticket keyed without its lorry, but with the same DN number: it is that lorry's ticket, not a missing one
    out.forEach(function (r) {
      if (r.t || !r.dn) return;
      var k = out.filter(function (q) { return q.t && !q.trip && String(q.dn) === r.dn; })[0];
      if (k) { r.t = k.t; r.no = k.no; r.c = k.c; k.dup = 1; }
    });
    return out.filter(function (r) { return !r.dup; });
  }
  function noTicketLate(day) {   // a ticket is due by 10:00 am on the next working day
    var d = new Date(day + 'T00:00:00'), i = 0, s;
    do { d.setDate(d.getDate() + 1); s = ym(d) + '-' + String(d.getDate()).padStart(2, '0'); } while ((d.getDay() === 0 || (EA.lists.holidays || []).indexOf(s) >= 0) && ++i < 10);
    d.setHours(10, 0, 0, 0); return new Date() > d;
  }
  // One lorry: its DN and its mill ticket together, who keyed each, and the way to its day.
  function recSheet(est, r) {
    var t = r.t, c = r.c || {}, on = r.day || (t && t.date) || '', late = !t && !r.imp && noTicketLate(r.day);
    ui().openSheet('<h2 id="sheet-title">' + (r.no ? EA.t('Tiket ', 'Ticket ') + esc(r.no) : 'DN ' + esc(r.dn || '—')) + '</h2>' +
      (t ? '' : '<p class="msg' + (late ? '' : ' ok-msg') + '">' + (late ? EA.t('Tiada tiket. Kerani kunci tiket lori ini.', 'No ticket. The clerk keys this lorry\'s ticket.') : EA.t('Tiket belum sampai masa.', 'The ticket is not due yet.')) + '</p>') +
      line('DN', esc(r.dn || '—') + (r.day ? ' · ' + dmy(r.day) : '')) + line(EA.t('Lori', 'Lorry'), esc(r.lorry || '—')) + line(EA.t('Kilang', 'Mill'), esc(r.mill || '—')) + line(EA.t('Tandan', 'Bunches'), r.bunches ? n0(r.bunches) : '—') +
      (t ? line(EA.t('Bersih', 'Nett'), f2(t.mt) + ' MT') + (num(c.w1) ? line(EA.t('Timbang 1 / 2', 'Weight 1 / 2'), f2(c.w1 / 1000) + ' / ' + f2(num(c.w2) / 1000) + ' MT') : '') + line('ABW', num(t.abw || c.abw) ? num(t.abw || c.abw).toFixed(2) + ' kg' : '—') + (c.rej != null ? line('Reject', String(c.rej)) : '') + line(EA.t('Tarikh tiket', 'Ticket date'), dmy(t.date)) : '') +
      (r.dnBy ? line(EA.t('DN dikunci', 'DN keyed'), esc(keyed(r.dnBy, r.imp))) : '') + (t ? line(EA.t('Tiket dikunci', 'Ticket keyed'), esc(keyed(t, r.imp))) : '') +
      '<div class="actions">' + (on && !(onPage() && openDay === on) ? btn('rc-day', 'Buka hari ' + dmy(on), 'Open day ' + dmy(on)) : '') + (on && !(onPage() && detail === 'mt') ? btn('rc-list', 'Semua tiket', 'All tickets') : '') + '</div>',
      function (s) {
        var a = s.querySelector('#rc-day'), b = s.querySelector('#rc-list');
        if (a) a.onclick = function () { leap(est, { day: on }); };
        if (b) b.onclick = function () { leap(est, { detail: 'mt', month: (t && t.date || on).slice(0, 7) }); };
      });
  }
  function jobSheet(d, task, block) {
    var ws = d.work.filter(function (w) { return w.task === task && String(w.block) === block; }), harvest = task === EA.lists.HARVEST;
    ui().openSheet('<h2 id="sheet-title">' + esc(jobName(task)) + ' · Blk ' + esc(block) + '</h2>' + line(EA.t('Hari', 'Day'), esc(shortDay(d.date))) +
      line(EA.t('Dikunci', 'Keyed'), ws.length ? esc(keyed(ws[0], d.imp)) : EA.t('kerja belum dikunci', 'the work is not keyed yet')) + (ws.length && ws[0].lots ? line(EA.t('Petak', 'Lots'), esc(ws[0].lots)) : '') +
      '<div class="actions">' + btn('jb-go', harvest ? 'Hari tuai semua blok' : 'Rawatan ikut blok', harvest ? 'Harvest days by block' : 'Upkeep by block') + '</div>',
      function (s) { s.querySelector('#jb-go').onclick = function () { leap(ctx.estate, harvest ? { detail: 'hari', month: d.date.slice(0, 7) } : { view: 'prog', month: d.date.slice(0, 7) }); }; });
  }
  // Lorries that went out and have no ticket: red, on top of the tickets. Before, such a lorry was simply not in the list.
  function missingCard() {
    var L = recsOf(ctx.estate, month).filter(function (r) { return !r.t && !r.imp && r.day; }).sort(function (a, b) { return a.day < b.day ? -1 : 1; }), late = L.filter(function (r) { return noTicketLate(r.day); });
    if (!late.length) return '';
    return '<section class="card rk-card rk-miss"><h2>' + EA.t('Lori tiada tiket', 'Lorries with no ticket') + '<small>' + late.length + '</small></h2>' + late.map(function (r) { return row('data-rktrip="' + esc(r.trip) + '"', '<div><b>DN ' + esc(r.dn || '—') + ' · ' + dmy(r.day) + '</b><small>' + esc(r.lorry) + ' · ' + n0(r.bunches) + EA.t(' tandan', ' bunches') + (r.mill ? ' · ' + esc(r.mill) : '') + '</small></div>'); }).join('') + '</section>';
  }
  // One listener for every link; the pages draw themselves again and again.
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('[data-rkno],[data-rktrip],[data-rkday],[data-rkman],[data-rkjob],[data-rkwho]') : null;
    if (!b || !onPage() || !el.contains(b) || !lay()) return;
    var x = b.dataset, m = openDay ? openDay.slice(0, 7) : month;
    if (x.rkday) return leap(ctx.estate, { day: x.rkday });
    if (x.rkman) return leap(ctx.estate, { view: 'org', month: m, man: x.rkman });
    if (x.rkwho && dayNow) return whoSheet(dayNow);
    if (x.rkjob && dayNow) { var p = x.rkjob.split('|'); return jobSheet(dayNow, p[0], p[1]); }
    var r = recsOf(ctx.estate, m).filter(function (q) { return x.rktrip ? q.trip === x.rktrip : q.no === x.rkno; })[0];
    if (r) recSheet(ctx.estate, r);
  });
  document.addEventListener('keydown', function (ev) { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.dataset && ev.target.dataset.rkwho) { ev.preventDefault(); ev.target.click(); } });
  // Find: a ticket, a DN, a lorry or a name, in the months this phone already holds. The office is asked only for a month he taps.
  function heldMonths(est) { var out = [], m = ym(new Date()), i = 0; while (m >= FIRST_MONTH && i++ < 60) { if (EA.local.get(K.cache + est + '.' + m, null) || crop(est, m)) out.push(m); m = addMonths(m, -1); } return out; }
  function find(est, q) {
    q = String(q || '').trim().toLowerCase(); var out = [], seen = {}, plain = q.replace(/[^a-z0-9]/g, '');
    if (q.length < 2) return out;
    var ms = heldMonths(est), cur = ym(new Date()); if (ms.indexOf(cur) < 0) ms.unshift(cur);
    function has(v) { v = String(v || '').toLowerCase(); return !!plain && v.replace(/[^a-z0-9]/g, '').indexOf(plain) >= 0; }
    ms.forEach(function (m) {
      recsOf(est, m).forEach(function (r) {
        if (!has(r.no) && !has(r.dn) && !has(r.lorry)) return;
        var k = (r.no || 'DN' + r.dn) + (r.day || r.t && r.t.date); if (seen[k]) return; seen[k] = 1;
        out.push({ kind: 'rec', r: r, exact: r.no.toLowerCase() === q || r.dn.toLowerCase() === q, date: r.day || r.t.date });
      });
      var men = {}; merged(est, m).forEach(function (d) { d.chits.forEach(function (c) { c.rows.forEach(function (x) { men[x.worker_id] = person(x.worker_id); }); }); });
      ((crop(est, m) || {}).harvesters || []).forEach(function (h) { men[h.id] = h.name; });
      Object.keys(men).forEach(function (id) { if (seen['m' + id] || (String(men[id]).toLowerCase().indexOf(q) < 0 && id.toLowerCase() !== q)) return; seen['m' + id] = 1; out.push({ kind: 'man', id: id, name: men[id], month: m, date: m + '-32' }); });
    });
    return out.sort(function (a, b) { return (b.exact ? 1 : 0) - (a.exact ? 1 : 0) || (a.date < b.date ? 1 : a.date > b.date ? -1 : 0); }).slice(0, 30);
  }
  async function loadMonth(est, m) {
    if (!EA.sendLink() || !navigator.onLine) return false;
    var a = await Promise.all([EA.ask('history', { estate: est, month: m }), EA.ask('crop', { estate: est, month: m })]);
    if (a[0] && a[0].days) EA.local.set(K.cache + est + '.' + m, { at: a[0].at, days: a[0].days });
    if (a[1] && a[1].harvesters) EA.local.set(KC + est + '.' + m, a[1]);
    return !!(a[0] && a[0].days);
  }
  EA.fh.recFind = function (est) {
    function monthsText() { var h = heldMonths(est); return h.length ? EA.t('Dicari dalam: ', 'Searched in: ') + h.map(monthLabel).join(', ') : EA.t('Belum ada bulan di telefon ini.', 'No month on this phone yet.'); }
    ui().openSheet('<h2 id="sheet-title">' + EA.t('Cari', 'Find') + '</h2><input id="rf-q" type="search" autocomplete="off" aria-label="' + EA.t('Tiket, DN, lori atau nama', 'Ticket, DN, lorry or name') + '" placeholder="' + EA.t('Tiket, DN, lori atau nama', 'Ticket, DN, lorry or name') + '"><div id="rf-out"></div><p class="hint" id="rf-m"></p>' +
      '<button type="button" class="btn btn-ghost" id="rf-more">SEARCH ONE MORE MONTH<small>CARI SEBULAN LAGI</small></button>',
      function (s) {
        var q = s.querySelector('#rf-q'), out = s.querySelector('#rf-out'), more = s.querySelector('#rf-more'), L = [];
        function next() { var m = ym(new Date()), h = heldMonths(est); while (h.indexOf(m) >= 0) m = addMonths(m, -1); return m >= FIRST_MONTH ? m : ''; }
        function draw() {
          L = find(est, q.value); s.querySelector('#rf-m').textContent = monthsText(); more.hidden = !next();
          out.innerHTML = q.value.trim().length < 2 ? '' : L.length ? L.map(function (x, i) {
            var r = x.r;
            return '<button type="button" class="rk-job rk-go" data-rf="' + i + '"><div>' + (x.kind === 'man' ? '<b>' + esc(x.name) + '</b><small>' + EA.t('Kehadiran ', 'Attendance ') + esc(monthLabel(x.month)) + '</small>' :
              '<b>' + (r.no ? EA.t('Tiket ', 'Ticket ') + esc(r.no) : 'DN ' + esc(r.dn)) + '</b><small>' + (r.no && r.dn ? 'DN ' + esc(r.dn) + ' · ' : '') + dmy(x.date) + ' · ' + esc(r.lorry || '—') + (r.t ? ' · ' + f2(r.t.mt) + ' MT' : ' · ' + EA.t('tiada tiket', 'no ticket')) + '</small>') + '</div><i class="rk-ar" aria-hidden="true">›</i></button>';
          }).join('') : '<p class="hint">' + EA.t('Tidak jumpa.', 'Nothing found.') + '</p>';
          out.querySelectorAll('[data-rf]').forEach(function (b) { b.onclick = function () { var x = L[Number(b.dataset.rf)]; if (x.kind === 'man') leap(est, { view: 'org', month: x.month, man: x.id }); else recSheet(est, x.r); }; });
        }
        q.oninput = draw; draw();
        more.onclick = async function () {
          var m = next(); if (!m || more.disabled) return; more.disabled = true; s.querySelector('#rf-m').textContent = EA.t('Memuat ', 'Loading ') + monthLabel(m) + '…';
          var ok = false; try { ok = await loadMonth(est, m); } catch (e) {} more.disabled = false;
          if (!document.body.contains(q)) return; draw(); if (!ok) s.querySelector('#rf-m').textContent = EA.t('Perlu isyarat. Cuba lagi.', 'Needs signal. Try again.');
        };
      });
  };

  // ---------- one day: one page, no tabs (v1.26) ----------
  function renderDay() {
    var d = merged(ctx.estate, openDay.slice(0, 7)).find(function (x) { return x.date === openDay; });
    if (!d) { openDay = ''; return render(el, ctx); }
    var f = dayFacts(d), chit = d.chits.length ? d.chits[d.chits.length - 1] : null;
    var oldOnly = d.imp && !d.chits.some(function (c) { return !c.imp; });
    var who = chit ? (chit.byName || chit.by || '') : '';
    var sub = esc(ctx.estate) + (chit && chit.at ? ' · chit ' + esc(chit.at) : '') + (who && !oldOnly ? ' · ' + esc(who) : '') + (oldOnly ? ' · <i class="rk-old">' + EA.t('Data lama', 'Old data') + '</i> ' + EA.t('dari fail ladang', 'from the estate files') : '');
    var cr = crop(ctx.estate, openDay.slice(0, 7)), dayN = Number(openDay.slice(8, 10));
    var harv = cr ? cr.harvesters.filter(function (h) { return num(h.days[dayN]) > 0; }).map(function (h) { return { id: h.id, name: h.name, b: num(h.days[dayN]) }; }) : [];
    var rows = f.working + f.away;
    var h = head(esc(dayLabel(d.date)), sub, 'hs-up') +
      (lay() ? '<div class="rk-strip" role="button" tabindex="0" data-rkwho="1" aria-label="' + EA.t('Siapa kunci?', 'Who keyed it?') + '"><div><b>' : '<div class="rk-strip"><div><b>') + (rows ? f.working + ' / ' + rows : '—') + '</b><small>' + EA.t('hadir', 'present') + '</small></div>' +
      '<div><b>' + (d.harvest ? n0(d.harvest) : '—') + '</b><small>' + EA.t('tandan', 'bunches') + '</small></div>' +
      '<div><b>' + (f.mt ? f2(f.mt) : '—') + '</b><small>' + (d.lorries.length + d.tickets.length) + EA.t(' lori · MT', ' lorry · MT') + '</small></div></div>' +
      (lay() ? '<p class="hint rk-under">' + (rainOf(d) != null ? EA.t('Hujan ', 'Rain ') + rainOf(d) + ' mm · ' : '') + EA.t('Tekan nombor: siapa kunci', 'Tap a number: who keyed it') + '</p>' : '') +
      jobsCard(d, chit) + (harv.length ? harvCard(harv) : '') + lorryCard(d, f);
    if (f.corrected) h += '<button type="button" class="card rk-fix" id="rk-fix"><span>' + EA.t('Chit dibetulkan ', 'Chit corrected ') + f.corrected + '×</span><b>' + EA.t('LIHAT ›', 'SEE ›') + '</b></button>';
    // v1.32 C: the clerk (or the Owner) asks the staff to fix a chit of the last 3 days.
    // v1.76: was EA.dayAgo(3), so the clerk's own MINTA BETULKAN CHIT button vanished after 3 days while
    // the phone and the office had both moved to 5 on 19 Nov. Ria could not ask for a fix on a day
    // Ferezelly was still allowed to make.
    var canAsk = chit && !chit.imp && /^(Clerk|Owner)$/.test(ctx.user.role) && d.date >= (EA.fh.fixFrom ? EA.fh.fixFrom() : EA.dayAgo(4));
    if (canAsk) h += '<button type="button" class="btn btn-ghost rk-ask" id="rk-ask">ASK TO FIX THIS CHIT<small>Minta betulkan chit</small></button>';
    if (chit && chit.raw) h += '<button type="button" class="btn btn-ghost rk-wa" data-wa="' + esc(chit.id) + '">WHATSAPP TEXT<small>Lihat teks WhatsApp</small></button>';
    el.innerHTML = h;
    $('#hs-up').onclick = function () { if (pop()) return; openDay = ''; render(el, ctx); };
    dayNow = lay() ? d : null; remember(EA.t('Rekod harian', 'Daily record') + ' · ' + dmy(d.date));
    var ak = $('#rk-ask'); if (ak) ak.onclick = function () { askFix(d, chit); };
    var fx = $('#rk-fix'); if (fx) fx.onclick = function () {
      ui().openSheet('<h2 id="sheet-title">' + EA.t('Pembetulan', 'Corrections') + '</h2>' + fixPane(d) + '<div class="actions"><button class="btn btn-ghost" type="button" id="fx-close">CLOSE<small>Tutup</small></button></div>',
        function (s) { s.querySelector('#fx-close').onclick = ui().closeSheet; });
    };
    el.querySelectorAll('[data-wa]').forEach(function (b) {
      b.onclick = function () {
        var c = d.chits.find(function (x) { return x.id === b.dataset.wa; });
        if (!c || !c.raw || !EA.fh.chitText) return;
        var text = EA.fh.chitText(c.raw);
        ui().openSheet('<h2 id="sheet-title">' + EA.t('Teks WhatsApp', 'WhatsApp text') + '</h2><pre class="chit">' + esc(text) + '</pre>' +
          '<div class="actions"><button class="btn btn-ghost" type="button" id="wa-copy">COPY<small>Salin</small></button>' +
          '<button class="btn btn-ghost" type="button" id="wa-close">CLOSE<small>Tutup</small></button></div>',
          function (s) { s.querySelector('#wa-close').onclick = ui().closeSheet; s.querySelector('#wa-copy').onclick = function () { EA.fh.copyText(text); }; });
      };
    });
  }
  function unitWord(u) { return u === 'bag' ? EA.t('beg', 'bags') : u === 'palm' ? EA.t('pokok', 'palms') : u === 'day' ? EA.t('hari', 'day') : u === 'bunch' ? EA.t('tandan', 'bunches') : (u || ''); }
  // The morning's plan and the afternoon's result in one line per job.
  function jobsCard(d, chit) {
    var jobs = [], by = {};
    function job(task, block) { var k = task + '|' + (block || ''); if (!by[k]) { by[k] = { task: task, block: block || '', people: 0, lots: [], res: null }; jobs.push(by[k]); } return by[k]; }
    if (chit && EA.fh.summary) EA.fh.summary(chit.rows).sections.forEach(function (x) {
      x.lines.forEach(function (l) { var j = job(l.task, l.block); j.people += l.mdr + l.m + l.f; l.lots.forEach(function (lt) { if (j.lots.indexOf(lt) < 0) j.lots.push(lt); }); });
    });
    d.work.forEach(function (w) { var j = job(w.task, w.block); j.res = w; if (!j.people) j.people = w.workers || 0; if (!j.lots.length && w.lots) j.lots = String(w.lots).split(/[\s,]+/).filter(String); });
    var away = [];
    if (chit) chit.rows.forEach(function (r) { if (r.muster !== 'H') away.push(person(r.worker_id) + ' (' + ((EA.fh.marks || {})[r.muster] ? EA.t(EA.fh.marks[r.muster][0], EA.fh.marks[r.muster][1]).toLowerCase() : r.muster) + ')'); });
    if (!jobs.length && !away.length) return '';
    var people = jobs.reduce(function (a, j) { return a + j.people; }, 0);
    return '<section class="card rk-card"><h2>' + EA.t('Kerja', 'Work') + '<small>' + jobs.length + EA.t(' kerja · ', ' jobs · ') + people + EA.t(' orang', ' people') + '</small></h2>' +
      jobs.map(function (j) {
        var r = j.res, lines = [], st = '';
        lines.push((j.people ? j.people + EA.t(' orang', ' people') : '') + (j.lots.length ? (j.people ? ' · ' : '') + EA.t('petak ', 'lots ') + j.lots.join(', ') : ''));
        if (r) {
          var what = num(r.bunches) ? n0(r.bunches) + EA.t(' tandan', ' bunches') : r.qty ? r.qty + (r.target ? ' / ' + r.target : '') + ' ' + unitWord(r.unit) : '';
          if (what) lines.push(what);
          if (r.status === 'not_done' && r.reason) lines.push('<span class="why">' + esc(r.reason) + '</span>');
          st = r.status === 'done' ? '<span class="pill ok">' + EA.t('Siap', 'Done') + '</span>' : r.status === 'not_done' ? '<span class="pill wait">' + EA.t('Belum siap', 'Not done') + '</span>' : '';
        } else if (!d.imp) st = '<span class="pill plain">' + EA.t('Tiada hasil', 'No result') + '</span>';
        return row(j.block ? 'data-rkjob="' + esc(j.task + '|' + j.block) + '"' : '', '<div><b>' + esc(jobName(j.task) + (j.block ? ' · Blk ' + j.block : '')) + '</b>' + lines.filter(String).map(function (x) { return '<small>' + (/^<span/.test(x) ? x : esc(x)) + '</small>'; }).join('') + '</div>' + st);
      }).join('') + (away.length ? '<p class="rk-away">' + EA.t('Tidak bekerja: ', 'Not working: ') + esc(away.join(' · ')) + '</p>' : '') + '</section>';
  }
  function harvCard(harv) {
    return '<section class="card rk-card"><h2>' + EA.t('Tuaian ikut penuai', 'Harvest by harvester') + '<small>' + harv.length + EA.t(' penuai', ' harvesters') + '</small></h2>' +
      harv.map(function (x) { return row(x.id ? 'data-rkman="' + esc(x.id) + '"' : '', '<div><b>' + esc(x.name) + '</b></div><b>' + n0(x.b) + '</b>'); }).join('') + '</section>';
  }
  function lorryCard(d, f) {
    var n = d.lorries.length + d.tickets.length;
    var h = '<section class="card rk-card"><h2>' + EA.t('Lori & tiket', 'Lorries & tickets') + '<small>' + (n ? f2(f.mt) + ' MT' : EA.t('tiada lori hari ini', 'no lorry this day')) + '</small></h2>';
    d.lorries.forEach(function (x) {
      var t = x.ticket;
      h += row('data-rktrip="' + esc(x.trip) + '"', '<div><b>DN ' + esc(x.dn || '—') + ' · ' + esc(x.lorry || '') + '</b><small>' + n0(x.bunches) + EA.t(' tandan', ' bunches') + ' · ' + esc(x.mill || '') + (t ? ' · ' + EA.t('tiket ', 'ticket ') + esc(t.no) + (t.abw ? ' · ABW ' + num(t.abw).toFixed(2) + ' kg' : '') : '') + '</small></div>' +
        (t ? '<b class="ok-t">' + f2(t.mt) + ' MT</b>' : '<span class="chip2">' + EA.t('belum ada tiket', 'no ticket yet') + '</span>'));
    });
    d.tickets.forEach(function (t) { h += row('data-rkno="' + esc(t.no) + '"', '<div><b>' + EA.t('Tiket ', 'Ticket ') + esc(t.no) + '</b><small>' + EA.t('tandan ikut lori tidak direkod', 'bunches per lorry not recorded') + '</small></div><b class="ok-t">' + f2(t.mt) + ' MT</b>'); });
    return h + '</section>';
  }
  function changeText(ch) {
    var marks = EA.fh.marks || {};
    function what(x) { return x.muster === 'H' || !x.muster ? jobName(x.task) + (x.block ? ' Blk ' + x.block : '') : (marks[x.muster] ? EA.t(marks[x.muster][0], marks[x.muster][1]) : x.muster); }
    if (ch.kind === 'add') return '+ ' + person(ch.w) + ' → ' + what(ch);
    if (ch.kind === 'off') return '− ' + person(ch.w) + EA.t(' (dikeluarkan dari ', ' (taken off ') + what(ch) + ')';
    return person(ch.w) + ': ' + what(ch.from || {}) + ' → ' + what(ch);
  }
  function askFix(d, chit) {
    var s0 = chit.rows ? chit.rows.filter(function (r) { return r.status !== 'removed'; }).length : 0;
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Minta betulkan chit</span><span class="en">Ask to fix this chit</span></h2>' +
      '<p class="hint">' + esc(dayLabel(d.date)) + ' · ' + esc(chit.byName || chit.by || '') + (s0 ? ' · ' + s0 + EA.t(' pekerja', ' workers') : '') + '</p>' +
      '<div class="field"><label for="ak-note">' + EA.t('Apa yang salah? (cth. Pekerja Contoh 3 tanda H, sepatutnya T)', 'What is wrong? (e.g. Pekerja Contoh 3 marked H, should be T)') + ' *</label><textarea id="ak-note" class="text-input" rows="3" maxlength="200"></textarea></div>' +
      '<p class="note-sun">' + EA.t('Hanya chit ' + (EA.fh.FIX_DAYS || 5) + ' hari terakhir. Staf nampak di "Perlu tindakan". Pengurus diberitahu bila dibetulkan.', 'Only chits of the last ' + (EA.fh.FIX_DAYS || 5) + ' days. The staff sees it in "Needs action". The manager is told when it is fixed.') + '</p>' +
      '<p class="msg" id="ak-err" hidden></p><div class="actions"><button class="btn btn-ghost btn-back" type="button" id="ak-no">‹ BACK<small>‹ BALIK</small></button>' +
      '<button class="btn btn-main" type="button" id="ak-ok">SEND<small>Hantar</small></button></div>',
      function (s) {
        s.querySelector('#ak-no').onclick = ui().closeSheet;
        s.querySelector('#ak-ok').onclick = async function () {
          var n = s.querySelector('#ak-note').value.trim(), m = s.querySelector('#ak-err');
          function show(t) { m.textContent = t; m.hidden = false; }
          if (n.length < 3) return show(EA.t('Tulis apa yang salah.', 'Write what is wrong.'));
          if (!EA.sendLink() || !navigator.onLine) return show(EA.t('Perlu isyarat.', 'Needs signal.'));
          this.disabled = true;
          var j = await EA.askFull('chitAsk', { estate: ctx.estate, chit: chit.id, note: n });
          if (!j || !j.ok) {
            this.disabled = false;
            var E = { already: ['Sudah diminta dan menunggu Staf.', 'Already asked and waiting for the staff.'], too_old: ['Chit lebih ' + (EA.fh && EA.fh.FIX_DAYS || 5) + ' hari. Beritahu Pengurus.', 'The chit is over ' + (EA.fh && EA.fh.FIX_DAYS || 5) + ' days old. Tell the manager.'], no_chit: ['Chit belum sampai di pejabat.', 'The chit has not reached the office yet.'] }[(j && j.error) || ''];
            return show(E ? EA.t(E[0], E[1]) : EA.t('Tidak dihantar: ', 'Not sent: ') + ((j && j.error) || 'busy'));
          }
          ui().closeSheet(); ui().toast(EA.t('Dihantar · Staf akan nampak', 'Sent · the staff will see it'));
        };
      });
  }
  function fixPane(d) {
    return d.chits.map(function (c) {
      var vs = (c.versions || []).slice().reverse();
      return '<section class="card"><h2>' + EA.t('Chit ', 'Chit ') + esc(c.at || '') + '</h2>' + vs.map(function (v, i) {
        var n = vs.length - i, first = n === 1;
        var sub = first ? EA.t('Chit asal', 'Original chit') : (v.changes && v.changes.length ? v.changes.map(function (ch) { return esc(changeText(ch)); }).join('<br>') : EA.t('Hujan atau nota diubah', 'Rain or notes changed'));
        return '<div class="hrow"><div><b>' + esc((v.at || '') + ' · ' + (c.byName || v.by || '')) + '</b><span class="s">' + sub + '</span></div><span class="pill ' + (first ? 'plain' : 'wait') + '">v' + n + '</span></div>';
      }).join('') + '</section>';
    }).join('');
  }

  // ---------- the four detail pages (v1.26), like the estate's Excel sheets ----------
  var byBlock = false;
  // v1.47 (Yu Chen, 28 Oct): "due by today" counts working days (Monday–Saturday), not calendar days: no harvest on Sunday.
  // done = working days from the 1st to today (the whole month once it is past), total = working days in the month.
  function workShare(m) {
    var t = EA.today(), x = new Date(m + '-01T00:00:00'), dm = daysIn(m), upTo = m < t.slice(0, 7) ? dm : m > t.slice(0, 7) ? 0 : Number(t.slice(8, 10)), done = 0, total = 0;
    for (var i = 1; i <= dm; i++) { if (new Date(x.getFullYear(), x.getMonth(), i).getDay() === 0) continue; total++; if (i <= upTo) done++; }
    return { done: done, total: total, frac: total ? done / total : 0 };
  }
  EA.fh.workShare = workShare;
  function elapsed(m) { var t = EA.today(); return m < t.slice(0, 7) ? daysIn(m) : m > t.slice(0, 7) ? 0 : Number(t.slice(8, 10)); }
  function renderDetail() {
    var list = merged(ctx.estate, month), cr0 = crop(ctx.estate, month), cr = areaCrop(cr0), t = totals(list, cr);
    var names = { tandan: EA.t('Tandan', 'Bunches'), mt: EA.t('Penghantaran', 'Deliveries'), abw: 'ABW', hari: EA.t('Hari tuai', 'Harvest days') };
    var h = head(esc(names[detail]) + ' · ' + esc(monthLong(month)), esc(ctx.estate) + (cr && cr.area ? ' · ' + esc(areaName(cr0, cr.area)) : ''), 'hs-up') + tiles(t, detail);
    if (!cr) h += '<div class="card"><p class="hint">' + (EA.sendLink() && navigator.onLine ? EA.t('Memuat dari pejabat…', 'Loading from the office…') : EA.t('Perlu isyarat untuk muat dari pejabat.', 'Needs signal to load from the office.')) + '</p></div>';
    else h += detail === 'tandan' ? bunchPage(cr, t) : detail === 'mt' ? mtPage(cr, t) : detail === 'abw' ? abwPage(cr, t) : dayPage(cr, list);
    // new layout: harvest by lot stands with harvest by block (it was a card of Program)
    var lots = lay() && detail === 'hari' && EA.fh.program && month === ym(new Date());
    if (lots) h += '<div id="pg-box">' + EA.fh.program.html(ctx.estate, month, { only: 'tuai' }) + '</div>';
    el.innerHTML = h;
    if (lots) EA.fh.program.wire($('#pg-box'), ctx, month, function () { if (el && document.body.contains(el) && !el.hidden && detail === 'hari') { quiet = true; try { renderDetail(); } finally { quiet = false; } } });
    remember(EA.t('Hasil', 'Crop') + ' · ' + esc(names[detail]));
    $('#hs-up').onclick = function () { if (pop()) return; detail = ''; if (lay() && via === 'home') { location.hash = ''; return; } render(el, ctx); };
    el.querySelectorAll('[data-detail]').forEach(function (b) { b.onclick = function () { detail = b.dataset.detail; renderDetail(); }; });
    el.querySelectorAll('[data-by]').forEach(function (b) { b.onclick = function () { byBlock = b.dataset.by === 'b'; renderDetail(); }; });
    var g = el.querySelector('.rk-grid'); if (g) g.scrollLeft = g.scrollWidth;
    if (!cr && !quiet) refresh();
  }
  function budgetCard(cr, t) {
    var b = cr.budget, el2 = elapsed(month), dm = daysIn(month);
    if (!b || !b.mt) return '<div class="card"><p class="hint">' + EA.t('Bajet bulan ini belum dimuat di pejabat.', 'This month\'s budget is not loaded in the office yet.') + '</p></div>';
    var abw = b.abw || t.abw || 0, tgtB = abw ? Math.round(b.mt * 1000 / abw) : 0, perDay = b.days && tgtB ? Math.round(tgtB / b.days) : 0;
    var due = perDay ? Math.round(perDay * b.days * workShare(month).frac) : 0, pct = tgtB ? Math.round(t.bunches / tgtB * 100) : 0, beza = t.bunches - due;
    return '<div class="card rk-card"><h2>' + EA.t('Bulan ini', 'This month') + '<small>' + EA.t('bajet ', 'budget ') + b.mt + ' MT · ABW ' + (b.abw || '—') + '</small></h2>' +
      '<div class="rk-kv"><span>' + EA.t('Sasaran tandan bulan', 'Target bunches, month') + '</span><b>' + n0(tgtB) + '</b>' +
      '<span>' + EA.t('Sasaran sehari', 'Target per day') + ' (' + b.days + EA.t(' hari kerja)', ' working days)') + '</span><b>' + n0(perDay) + '</b>' +
      '<span>' + EA.t('Hingga kini', 'To date') + '</span><b>' + n0(t.bunches) + ' · ' + pct + '%</b>' +
      '<span>' + EA.t('Beza hingga kini', 'Variance to date') + '</span><b class="' + (beza < 0 ? 'bad-text' : 'ok-t') + '">' + (beza > 0 ? '+' : '') + n0(beza) + '</b></div>' +
      '<div class="rk-bar"><i style="width:' + Math.min(100, pct) + '%"></i></div></div>';
  }
  function bunchGrid(cr, opts) {
    var dm = daysIn(month), last = opts && opts.upTo ? opts.upTo : (elapsed(month) || dm), todayN = month === EA.today().slice(0, 7) ? Number(EA.today().slice(8, 10)) : 0;
    var rows = opts && opts.block ? cr.blocks.map(function (b) { return { name: b.block === '?' ? EA.t('Blok ?', 'Block ?') : 'Blk ' + b.block, days: b.days }; }) : cr.harvesters;
    var abw = totals([], cr).abw || (cr.budget && cr.budget.abw) || 0, perDay = 0;
    if (cr.budget && cr.budget.mt && cr.budget.days && (cr.budget.abw || abw)) perDay = Math.round(cr.budget.mt * 1000 / (cr.budget.abw || abw) / cr.budget.days);
    var D = []; for (var i = 1; i <= last; i++) D.push(i);
    // An area the gang visits only a few days (TKRS 7, 43 Acres 4): its month target is shared over the month's working days
    // and is 0 on a Sunday or a public holiday, so the last "to date" figure is the month's true balance. One-area estates as before.
    var tgt = D.map(function () { return perDay; });
    if (cr.area && perDay) {
      var off = function (d) { var s = month + '-' + ('0' + d).slice(-2); return new Date(s + 'T00:00:00').getDay() === 0 || (EA.lists.holidays || []).indexOf(s) >= 0; };
      var wd = 0; for (var q = 1; q <= dm; q++) if (!off(q)) wd++;
      var mTot = Math.round(cr.budget.mt * 1000 / (cr.budget.abw || abw)), n = 0, prev = 0;
      tgt = D.map(function (d) { if (off(d)) return 0; n++; var c = Math.round(mTot * n / wd), v = c - prev; prev = c; return v; });
    }
    var h = '<table class="rk-x' + (opts && opts.print ? ' rk-bg' : '') + '"><tr><th class="nm">' + (opts && opts.block ? EA.t('Blok', 'Block') : EA.t('Nama', 'Name')) + '</th>' + D.map(function (d) { return '<th' + (d === todayN ? ' class="td"' : '') + '>' + d + '</th>'; }).join('') +
      '<th>' + EA.t('Jumlah', 'Total') + '</th><th>MT</th><th>' + EA.t('Hari', 'Days') + '</th><th>' + EA.t('Purata', 'Avg') + '</th></tr>';
    var col = D.map(function () { return 0; });
    rows.forEach(function (r) {
      var s = 0, m = 0;
      h += '<tr><td class="nm">' + (r.id && !(opts && opts.print) && lay() ? '<button type="button" class="rk-lk" data-rkman="' + esc(r.id) + '">' + esc(r.name) + '</button>' : esc(r.name)) + (r.old ? ' <i class="rk-old">' + EA.t('lama', 'old') + '</i>' : '') + '</td>' + D.map(function (d, i) { var v = num(r.days[d]); s += v; if (v) m++; col[i] += v; return '<td class="' + (v ? '' : 'z') + (d === todayN ? ' td' : '') + '">' + (v ? n0(v) : '·') + '</td>'; }).join('') +
        '<td class="t">' + n0(s) + '</td><td class="t">' + (abw ? f2(s * abw / 1000) : '—') + '</td><td class="t">' + m + '</td><td class="t">' + (m ? n0(s / m) : '—') + '</td></tr>';
    });
    var all = col.reduce(function (a, b) { return a + b; }, 0), run = 0, vrun = 0;
    h += '<tr class="tot"><td class="nm">' + EA.t('Jumlah hari', 'Day total') + '</td>' + col.map(function (v, i) { return '<td' + (D[i] === todayN ? ' class="td"' : '') + '>' + (v ? n0(v) : '·') + '</td>'; }).join('') + '<td>' + n0(all) + '</td><td>' + (abw ? f2(all * abw / 1000) : '—') + '</td><td></td><td></td></tr>';
    h += '<tr><td class="nm">' + EA.t('Hingga kini', 'To date') + '</td>' + col.map(function (v, i) { run += v; return '<td' + (D[i] === todayN ? ' class="td"' : '') + '>' + n0(run) + '</td>'; }).join('') + '<td colspan="4"></td></tr>';
    if (perDay) {
      h += '<tr><td class="nm">' + EA.t('Sasaran / hari', 'Target / day') + '</td>' + col.map(function (v, i) { return '<td' + (D[i] === todayN ? ' class="td"' : '') + '>' + n0(tgt[i]) + '</td>'; }).join('') + '<td colspan="4"></td></tr>';
      h += '<tr class="v"><td class="nm">' + EA.t('Beza hari', 'Day variance') + '</td>' + col.map(function (v, i) { var x = v - tgt[i]; return '<td class="' + (x >= 0 ? 'p' : '') + (D[i] === todayN ? ' td' : '') + '">' + n0(x) + '</td>'; }).join('') + '<td colspan="4"></td></tr>';
      if (opts && opts.print) h += '<tr class="v"><td class="nm">' + EA.t('Beza hingga kini', 'Variance to date') + '</td>' + col.map(function (v, i) { vrun += v - tgt[i]; return '<td>' + n0(vrun) + '</td>'; }).join('') + '<td colspan="4"></td></tr>';
    }
    return h + '</table>';
  }
  function bunchPage(cr, t) {
    return budgetCard(cr, t) +
      '<div class="seg2" role="group"><button type="button" data-by="w" class="' + (byBlock ? '' : 'on') + '">' + EA.t('Ikut penuai', 'By harvester') + '</button><button type="button" data-by="b" class="' + (byBlock ? 'on' : '') + '">' + EA.t('Ikut blok', 'By block') + '</button></div>' +
      '<div class="rk-grid">' + bunchGrid(cr, { block: byBlock }) + '</div>' +
      '<p class="hint">' + EA.t('↔ Leret untuk hari lain. Lajur kuning = hari ini. MT = tandan × ABW bulan.', '↔ Swipe for other days. Yellow column = today. MT = bunches × the month\'s ABW.') + (cr.imp ? ' ' + EA.t('Sebahagian dari fail ladang (Data lama).', 'Partly from the estate files (old data).') : '') + '</p>';
  }
  function mills(cr) {
    var by = {};
    cr.tickets.forEach(function (x) { var k = x.mill || '—'; var o = by[k] || (by[k] = { mill: k, n: 0, mt: 0, rej: 0 }); o.n++; o.mt += num(x.nett); o.rej += num(x.rej); });
    return Object.keys(by).map(function (k) { return by[k]; });
  }
  function ticketTable(cr, link) {   // link: on the screen of the new layout a ticket opens and a date opens its day; the print has no links
    var run = 0; link = link && lay();
    return '<table class="rk-x"><tr><th class="nm">' + EA.t('Tiket', 'Ticket') + '</th><th>' + EA.t('Tarikh', 'Date') + '</th><th>' + EA.t('Masa', 'Time') + '</th><th>' + EA.t('Kilang', 'Mill') + '</th><th>DN</th><th>' + EA.t('Timb. 1', '1st wt') + '</th><th>' + EA.t('Timb. 2', '2nd wt') + '</th><th>' + EA.t('Bersih MT', 'Nett MT') + '</th><th>' + EA.t('Hingga kini', 'To date') + '</th><th>ABW</th><th>Reject</th></tr>' +
      cr.tickets.map(function (x) { run += num(x.nett); return '<tr><td class="nm">' + (link ? '<button type="button" class="rk-lk" data-rkno="' + esc(x.no) + '">' + esc(x.no) + '</button>' : esc(x.no)) + '</td><td>' + (link ? '<button type="button" class="rk-lk" data-rkday="' + esc(x.date) + '">' + esc(x.date.slice(8, 10) + '/' + x.date.slice(5, 7)) + '</button>' : esc(x.date.slice(8, 10) + '/' + x.date.slice(5, 7))) + '</td><td>' + esc(x.time) + '</td><td>' + esc(String(x.mill).replace(/^.*\((\w+)\)$/, '$1')) + '</td><td>' + esc(x.dn) + '</td><td>' + (x.w1 ? f2(x.w1 / 1000) : '—') + '</td><td>' + (x.w2 ? f2(x.w2 / 1000) : '—') + '</td><td class="t">' + f2(x.nett) + '</td><td>' + f2(run) + '</td><td>' + (x.abw ? num(x.abw).toFixed(2) : '—') + '</td><td>' + (x.rej || 0) + '</td></tr>'; }).join('') +
      '<tr class="tot"><td class="nm">' + EA.t('Jumlah', 'Total') + '</td><td colspan="6">' + cr.tickets.length + EA.t(' lori', ' lorries') + '</td><td>' + f2(run) + '</td><td></td><td></td><td>' + cr.tickets.reduce(function (a, x) { return a + num(x.rej); }, 0) + '</td></tr></table>';
  }
  function mtPage(cr, t) {
    var b = cr.budget, el2 = elapsed(month), dm = daysIn(month);
    var h = b && b.mt ? '<div class="card rk-card"><h2>' + EA.t('Bajet', 'Budget') + '<small>' + b.mt + ' MT</small></h2><div class="rk-kv"><span>' + EA.t('Hingga kini', 'To date') + '</span><b>' + f2(t.mt) + ' MT · ' + Math.round(t.mt / b.mt * 100) + '%</b>' +
      '<span>' + EA.t('Patut hingga hari ini', 'Due by today') + '</span><b>' + (b.mt * workShare(month).frac).toFixed(1) + ' MT</b></div><div class="rk-bar"><i style="width:' + Math.min(100, Math.round(t.mt / b.mt * 100)) + '%"></i></div></div>'
      : '<div class="card"><p class="hint">' + EA.t('Bajet bulan ini belum dimuat di pejabat.', 'This month\'s budget is not loaded in the office yet.') + '</p></div>';
    h += '<div class="card rk-card"><h2>' + EA.t('Ikut kilang', 'By mill') + '</h2><div class="rk-mills">' + mills(cr).map(function (m) { return '<div>' + esc(m.mill) + '<b>' + f2(m.mt) + ' MT</b>' + m.n + EA.t(' lori', ' lorries') + ' · reject ' + m.rej + '</div>'; }).join('') + '</div></div>';
    if (lay() && !cr.area) h = missingCard() + h;
    return h + (cr.tickets.length ? '<div class="rk-grid">' + ticketTable(cr, true) + '</div><p class="hint">' + EA.t('↔ Leret untuk timbangan, ABW dan reject.', '↔ Swipe for weights, ABW and reject.') + '</p>' : '<p class="hint">' + EA.t('Tiada tiket bulan ini.', 'No tickets this month.') + '</p>');
  }
  function abwPage(cr, t) {
    var b = cr.budget, tg = b && b.abw ? b.abw : 0;
    var h = '<div class="card rk-card"><h2>' + EA.t('Bulan ini', 'This month') + '<small>' + (tg ? EA.t('sasaran ', 'target ') + tg + ' kg' : '') + '</small></h2><div class="rk-kv"><span>' + f2(t.mt) + ' MT ÷ ' + n0(t.bunches) + EA.t(' tandan', ' bunches') + '</span><b>' + (t.abw ? t.abw.toFixed(2) + ' kg' : '—') + '</b>' +
      (tg && t.abw ? '<span>' + EA.t('Beza sasaran', 'Against target') + '</span><b class="' + (t.abw < tg ? 'bad-text' : 'ok-t') + '">' + (t.abw >= tg ? '+' : '') + (t.abw - tg).toFixed(2) + ' kg</b>' : '') + '</div>' +
      '<p class="hint">' + EA.t('Sementara: tandan belum dihantar masih dikira hingga akhir bulan.', 'For now: bunches not yet delivered still count until the month ends.') + '</p></div>';
    var ms = (cr.months || []).filter(function (m) { return m.abw > 0; }), max = ms.reduce(function (a, m) { return Math.max(a, m.abw); }, 0) || 1;
    h += '<div class="card rk-card"><h2>' + EA.t('Ikut bulan', 'By month') + '<small>' + month.slice(0, 4) + '</small></h2>' + (ms.length ? '<div class="rk-bars">' + ms.map(function (m) {
      var mon = EA.t(ui().monBm, ui().monEn)[Number(m.month.slice(5, 7)) - 1];
      return '<div class="' + (m.month === month ? 'on' : '') + '"><i style="height:' + Math.round(m.abw / max * 80) + 'px"></i>' + m.abw.toFixed(1) + '<br>' + esc(mon) + '</div>';
    }).join('') + '</div><p class="hint">' + EA.t('Bulan tanpa rekod tandan tidak ditunjuk.', 'Months with no bunch records are left out.') + '</p>' : '<p class="hint">' + EA.t('Belum ada.', 'None yet.') + '</p>') + '</div>';
    var withB = cr.tickets.filter(function (x) { return x.abw > 0; });
    h += '<div class="card rk-card"><h2>' + EA.t('Ikut lori', 'By lorry') + '</h2>' + (withB.length ? withB.map(function (x) { return row('data-rkno="' + esc(x.no) + '"', '<div><b>DN ' + esc(x.dn) + ' · ' + esc(x.date.slice(8, 10) + '/' + x.date.slice(5, 7)) + '</b><small>' + n0(x.bunches) + EA.t(' tandan · ', ' bunches · ') + f2(x.nett) + ' MT</small></div><b>' + num(x.abw).toFixed(2) + ' kg</b>'); }).join('')
      : '<p class="hint">' + EA.t('Tandan setiap lori belum direkod bulan ini. ABW setiap lori keluar sendiri bila DN ada tandan.', 'Bunches per lorry not recorded this month yet. ABW per lorry comes by itself once a DN has bunches.') + '</p>') + '</div>';
    return h;
  }
  function dayPage(cr, list) {
    var dm = daysIn(month), last = elapsed(month) || dm, D = []; for (var i = 1; i <= last; i++) D.push(i);
    var blocks = cr.blocks.filter(function (b) { return b.block !== '?'; }), noBlk = cr.blocks.find(function (b) { return b.block === '?'; });
    var any = {}; cr.blocks.forEach(function (b) { Object.keys(b.days).forEach(function (k) { if (num(b.days[k])) any[k] = 1; }); });
    var h = '<div class="card rk-card"><h2>' + EA.t('Ikut blok', 'By block') + '<small>1–' + last + '</small></h2><div class="rk-cal" style="grid-template-columns:46px repeat(' + D.length + ',1fr)"><span></span>' + D.map(function (d) { return '<span class="h">' + d + '</span>'; }).join('');
    (blocks.length ? blocks : [{ block: EA.t('Semua', 'All'), days: any }]).forEach(function (b) {
      h += '<span class="b">' + (blocks.length ? 'Blk ' + esc(b.block) : esc(b.block)) + '</span>' + D.map(function (d) { return '<i class="' + (num(b.days[d]) ? 'y' : '') + '"></i>'; }).join('');
    });
    h += '</div><p class="hint">' + EA.t('Hijau = dituai.', 'Green = harvested.') + (noBlk ? ' ' + EA.t('Data lama tiada blok.', 'Old data has no block.') : '') + '</p></div>';
    if (blocks.length) h += '<div class="card rk-card"><h2>' + EA.t('Hari dituai', 'Days harvested') + '<small>' + EA.t('sasaran 2–3 pusingan sebulan', 'target 2–3 rounds a month') + '</small></h2>' + blocks.map(function (b) {
      var ds = Object.keys(b.days).filter(function (k) { return num(b.days[k]); }).map(Number).sort(function (a, c) { return a - c; }), lastD = ds[ds.length - 1];
      return row(lastD ? 'data-rkday="' + month + '-' + ('0' + lastD).slice(-2) + '"' : '', '<div><b>Blk ' + esc(b.block) + '</b><small>' + (lastD ? EA.t('terakhir ', 'last ') + lastD + ' ' + EA.t(ui().monBm, ui().monEn)[Number(month.slice(5, 7)) - 1] : '') + '</small></div><b>' + ds.length + EA.t(' hari', ' days') + '</b>');
    }).join('') + '</div>';
    var none = D.filter(function (d) { return !any[d]; });
    h += '<div class="card rk-card"><h2>' + EA.t('Hari tiada tuaian', 'Days with no harvest') + '<small>' + none.length + EA.t(' hari', ' days') + '</small></h2><p class="rk-away">' + (none.length ? none.join(', ') : '—') + '</p></div>';
    return h;
  }

  // ---------- the month report, printed (v1.26) ----------
  function printSheet() {
    var full = true;
    function draw(s) {
      s.querySelector('#pr-full').className = full ? 'on' : ''; s.querySelector('#pr-today').className = full ? '' : 'on';
    }
    ui().openSheet('<h2 id="sheet-title">' + EA.t('Laporan bulan · ', 'Month report · ') + esc(monthLong(month)) + '</h2>' +
      '<div class="seg2"><button type="button" id="pr-full" class="on">' + EA.t('Bulan penuh', 'Whole month') + '</button><button type="button" id="pr-today">' + EA.t('Hingga hari ini', 'Up to today') + '</button></div>' +
      (function () {   // an estate with areas: the group on page 1, then a page for each area; one area picked: that page only
        var AL = areaList(curCr);
        if (!AL) return [EA.t('Muka 1 · Tandan ikut penuai', 'Page 1 · Bunches by harvester'), EA.t('Muka 2 · Penghantaran, ABW, pusingan', 'Page 2 · Deliveries, ABW, rounds')];
        if (area) return [EA.t('1 muka · ', '1 page · ') + esc(areaName(curCr, area))];
        return [EA.t('Muka 1 · Semua kawasan', 'Page 1 · All areas'), EA.t('Muka 2 · Penghantaran semua lori', 'Page 2 · Every lorry')].concat(AL.map(function (a, i) { return EA.t('Muka ', 'Page ') + (i + 3) + ' · ' + esc(a.name); }));
      })().map(function (x) { return '<div class="hrow"><span>' + x + '</span><b>✓</b></div>'; }).join('') +
      '<div class="hrow"><span>' + EA.t('Tandatangan', 'Signatures') + '</span><span>' + EA.t('Kerani · Staf · Pengurus', 'Clerk · Staff · Manager') + '</span></div>' +
      '<p class="msg" id="pr-err" hidden></p>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="pr-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<button class="btn btn-main" type="button" id="pr-go">MAKE PDF<small>Buat PDF · cetak / simpan</small></button></div>' +
      '<p class="hint">' + EA.t('Perlu isyarat. Pilih "Simpan sebagai PDF" untuk hantar di WhatsApp.', 'Needs signal. Choose "Save as PDF" to send it on WhatsApp.') + '</p>',
      function (s) {
        s.querySelector('#pr-full').onclick = function () { full = true; draw(s); };
        s.querySelector('#pr-today').onclick = function () { full = false; draw(s); };
        s.querySelector('#pr-back').onclick = ui().closeSheet;
        s.querySelector('#pr-go').onclick = async function () {
          var btn = this, err = s.querySelector('#pr-err');
          btn.disabled = true;
          var est = ctx.estate, m = month;
          var r = null, c = null;
          if (EA.sendLink() && navigator.onLine) { var both = await Promise.all([EA.ask('history', { estate: est, month: m }), EA.ask('crop', { estate: est, month: m })]); r = both[0]; c = both[1]; }
          btn.disabled = false;
          if (!c || !c.harvesters) { err.textContent = EA.t('Tiada isyarat atau pejabat sibuk. Cuba lagi.', 'No signal or the office is busy. Try again.'); err.hidden = false; return; }
          if (r && r.days) EA.local.set(K.cache + est + '.' + m, { at: r.at, days: r.days });
          EA.local.set(KC + est + '.' + m, c);
          ui().closeSheet();
          EA.fh.printReport(est, m, full);
        };
      });
  }
  // v1.137: the month report of an estate with more than one area. YC Lee, 25 Dec 2026: "all in one page and also each area
  // one page". Page 1 is the whole group (each area against its budget, where the gang harvested, each harvester's bunches by
  // area, ABW by month, jobs not done). Then one full page for each area, under its own company: its boxes, bunches by
  // harvester, tickets, ABW by month, harvest days by block. With one area picked on the screen, only that area's page prints.
  var CO_NAME = { SPLT: 'S.H.A. Hup Aik Plantation Sdn Bhd', PJSB: 'Pelita Jujur Sdn Bhd' };
  function printAreas(est, m, full, cr, list, AL) {
    var upTo = full || m !== EA.today().slice(0, 7) ? daysIn(m) : Number(EA.today().slice(8, 10));
    var co = (EA.lists.estate(est) || {}).company || '', nm = ((EA.lists.estate(est) || {}).name || est);
    var now = new Date(), stamp = now.getDate() + ' ' + EA.t(ui().monBm, ui().monEn)[now.getMonth()] + ' ' + now.getFullYear() + ' ' + ui().hhmm(now);
    var who = (ctx && ctx.user && ctx.user.name) || '', D = []; for (var i = 1; i <= upTo; i++) D.push(i);
    var pick = area && AL.some(function (a) { return a.company === area; }) ? area : '', nPg = pick ? 1 : AL.length + 2;   // 1.150: page 2 is every lorry of the group
    var X = AL.map(function (a) {
      var c = areaCrop(cr, a.company), t = totals([], c), b = c.budget || {};
      return { a: a, c: c, t: t, b: b, tg: b.mt && (b.abw || t.abw) ? Math.round(b.mt * 1000 / (b.abw || t.abw)) : 0, tk: c.tickets.filter(function (x) { return Number(x.date.slice(8, 10)) <= upTo; }) };
    });
    function pct(x, y) { return y ? Math.round(x / y * 100) + '%' : '—'; }
    function monNm(mm) { return esc(EA.t(FULL_BM, FULL_EN)[Number(mm.slice(5, 7)) - 1]); }
    function hd(title, sub, pg) {
      return '<div class="pr-hd"><div><h1>' + title + '</h1><div class="s">' + sub + ' · ' + esc(monthLong(m)) + (upTo < daysIn(m) ? EA.t(' · hingga ', ' · up to ') + upTo : '') + '</div></div><div class="r">E-Book · ' + EA.t('Laporan bulanan', 'Monthly report') +
        '<br>' + EA.t('Dicetak ', 'Printed ') + esc(stamp) + (who ? EA.t(' oleh ', ' by ') + esc(who) : '') + '<br>' + EA.t('Muka ', 'Page ') + pg + ' / ' + nPg + '</div></div>';
    }
    function box(l, v, s2) { return '<div><small>' + l + '</small><b>' + v + '</b>' + (s2 || '&nbsp;') + '</div>'; }
    function mil(tk) { return esc(mills({ tickets: tk }).map(function (x) { return String(x.mill).replace(/^.*\((\w+)\)$/, '$1') + ' ' + x.n; }).join(' · ')); }
    function cal(first, rows, val) {
      return '<table class="pr-cal"><tr><th class="l">' + first + '</th>' + D.map(function (d) { return '<th>' + d + '</th>'; }).join('') + '<th>' + (val ? EA.t('Jumlah', 'Total') : EA.t('Hari', 'Days')) + '</th></tr>' + rows.map(function (r) {
        var n = 0; return '<tr><td class="l">' + r.name + '</td>' + D.map(function (d) { var v = num(r.days[d]); n += val ? v : (v > 0 ? 1 : 0); return '<td class="' + (v > 0 ? 'y' : '') + '">' + (val && v ? n0(v) : '') + '</td>'; }).join('') + '<td>' + n0(n) + '</td></tr>';
      }).join('') + '</table>';
    }
    var sig = '<div class="pr-sig"><div>' + EA.t('Disediakan oleh · Prepared by', 'Prepared by · Disediakan oleh') + '<br><b>' + EA.t('Kerani', 'Clerk') + '</b></div><div>' + EA.t('Disemak oleh · Checked by', 'Checked by · Disemak oleh') + '<br><b>' + EA.t('Staf ladang', 'Field staff') + '</b></div><div>' + EA.t('Diluluskan oleh · Approved by', 'Approved by · Diluluskan oleh') + '<br><b>' + EA.t('Pengurus', 'Manager') + '</b></div></div>' +
      '<p class="note">' + EA.t('Angka dari E-Book (satu sumber). Cetakan ini salinan pada tarikh cetak.', 'Numbers from E-Book (one source). This print is a copy on the print date.') + (cr.imp ? ' ' + EA.t('Sebahagian data dari fail ladang (Data lama).', 'Part of the data is from the estate files (old data).') : '') + '</p>';

    function groupPage() {
      var t = totals([], Object.assign({ area: '*' }, cr)), S = function (f) { return X.reduce(function (a, x) { return a + (f(x) || 0); }, 0); };
      var bMt = S(function (x) { return x.b.mt; }), tg = S(function (x) { return x.tg; }), ha = S(function (x) { return x.a.ha; }), rej = cr.tickets.reduce(function (a, x) { return a + num(x.rej); }, 0);
      var h = hd(EA.t('Laporan Tuaian Bulanan · Kumpulan ', 'Monthly Crop Report · Group ') + esc(nm), esc(AL.map(function (a) { return a.name + ' (' + a.company + ')'; }).join(' · ')), 1) +
        '<div class="pr-kp">' + box(EA.t('Tandan', 'Bunches'), n0(t.bunches), tg ? EA.t('sasaran ', 'target ') + n0(tg) : '') + box('MT', f2(t.mt), bMt ? EA.t('bajet ', 'budget ') + n0(bMt) + ' · ' + pct(t.mt, bMt) : '') +
        box('ABW', t.abw ? t.abw.toFixed(2) + ' kg' : '—') + box(EA.t('Hari tuai', 'Harvest days'), t.harvestDays) + box(EA.t('Lori', 'Lorries'), cr.tickets.length, mil(cr.tickets)) + box('Reject', n0(rej), EA.t('tandan', 'bunches')) + '</div>';
      h += '<h2>1 · ' + EA.t('Setiap kawasan', 'Each area') + '</h2><table class="pr-sum"><tr><th class="l">' + EA.t('Kawasan', 'Area') + '</th><th>Ha</th><th>' + EA.t('Tandan', 'Bunches') + '</th><th>' + EA.t('Sasaran', 'Target') + '</th><th>%</th><th>MT</th><th>' + EA.t('Bajet', 'Budget') + '</th><th>%</th><th>' + EA.t('Baki MT', 'Balance MT') +
        '</th><th>ABW</th><th>' + EA.t('Sasaran', 'Target') + '</th><th>MT/ha</th><th>' + EA.t('Hari tuai', 'Harvest days') + '</th><th>' + EA.t('Dirancang', 'Planned') + '</th><th>' + EA.t('Lori', 'Lorries') + '</th></tr>' +
        X.map(function (x) {
          return '<tr><td class="l"><b>' + esc(x.a.name) + '</b> · ' + esc(x.a.company) + '</td><td>' + (x.a.ha || '—') + '</td><td>' + n0(x.t.bunches) + '</td><td>' + (x.tg ? n0(x.tg) : '—') + '</td><td>' + pct(x.t.bunches, x.tg) + '</td><td><b>' + f2(x.t.mt) + '</b></td><td>' + (x.b.mt || '—') + '</td><td><b>' + pct(x.t.mt, x.b.mt) + '</b></td><td>' + (x.b.mt ? f2(x.b.mt - x.t.mt) : '—') +
            '</td><td>' + (x.t.abw ? x.t.abw.toFixed(2) : '—') + '</td><td>' + (x.b.abw || '—') + '</td><td>' + (x.a.ha ? f2(x.t.mt / x.a.ha) : '—') + '</td><td>' + x.t.harvestDays + '</td><td>' + (x.b.days || '—') + '</td><td>' + x.c.tickets.length + '</td></tr>';
        }).join('') + '<tr class="tot"><td class="l">' + EA.t('Jumlah kumpulan', 'Group total') + '</td><td>' + f2(ha) + '</td><td>' + n0(t.bunches) + '</td><td>' + (tg ? n0(tg) : '—') + '</td><td>' + pct(t.bunches, tg) + '</td><td>' + f2(t.mt) + '</td><td>' + (bMt ? n0(bMt) : '—') + '</td><td>' + pct(t.mt, bMt) + '</td><td>' + (bMt ? f2(bMt - t.mt) : '—') +
        '</td><td>' + (t.abw ? t.abw.toFixed(2) : '—') + '</td><td></td><td>' + (ha ? f2(t.mt / ha) : '—') + '</td><td>' + t.harvestDays + '</td><td></td><td>' + cr.tickets.length + '</td></tr></table>';
      h += '<h2>2 · ' + EA.t('Kumpulan tuai di mana (tandan)', 'Where the gang harvested (bunches)') + '</h2>' + cal(EA.t('Kawasan', 'Area'), X.map(function (x) {
        var d = {}; x.c.harvesters.forEach(function (k) { Object.keys(k.days).forEach(function (q) { d[q] = (d[q] || 0) + num(k.days[q]); }); }); return { name: esc(x.a.name), days: d }; }), true);
      var mons = {}; X.forEach(function (x) { (x.c.months || []).forEach(function (y) { mons[y.month] = 1; }); });
      h += '<div class="pr-two"><div><h2>3 · ' + EA.t('Tandan ikut penuai, ikut kawasan', 'Bunches by harvester, by area') + '</h2><table><tr><th class="l">' + EA.t('Nama', 'Name') + '</th>' + AL.map(function (a) { return '<th>' + esc(a.name) + '</th>'; }).join('') + '<th>' + EA.t('Jumlah', 'Total') + '</th><th>MT</th><th>' + EA.t('Hari', 'Days') + '</th><th>' + EA.t('Purata', 'Avg') + '</th></tr>' +
        cr.harvesters.map(function (k) {
          var mt = 0, all = 0, dy = Object.keys(k.days).filter(function (q) { return num(k.days[q]); }).length;
          var tds = X.map(function (x) { var o = x.c.harvesters.find(function (y) { return y.id === k.id; }), v = o ? Object.keys(o.days).reduce(function (a, q) { return a + num(o.days[q]); }, 0) : 0; all += v; mt += v * (x.t.abw || x.b.abw || 0) / 1000; return '<td>' + (v ? n0(v) : '·') + '</td>'; }).join('');
          return '<tr><td class="l">' + esc(k.name) + '</td>' + tds + '<td><b>' + n0(all) + '</b></td><td>' + f2(mt) + '</td><td>' + dy + '</td><td>' + (dy ? n0(all / dy) : '—') + '</td></tr>';
        }).join('') + '<tr class="tot"><td class="l">' + EA.t('Jumlah', 'Total') + '</td>' + X.map(function (x) { return '<td>' + n0(x.t.bunches) + '</td>'; }).join('') + '<td>' + n0(t.bunches) + '</td><td colspan="3"></td></tr></table><p class="note">' + EA.t('MT penuai = tandan × ABW bulan kawasan itu.', 'Harvester MT = bunches × that area\'s ABW for the month.') + '</p></div>';
      h += '<div><h2>4 · ' + EA.t('ABW ikut bulan, setiap kawasan', 'ABW by month, each area') + '</h2><table><tr><th class="l">' + EA.t('Bulan', 'Month') + '</th>' + AL.map(function (a) { return '<th>' + esc(a.name) + ' MT</th><th>ABW</th>'; }).join('') + '</tr>' + Object.keys(mons).sort().map(function (mm) {
        return '<tr' + (mm === m ? ' class="tot"' : '') + '><td class="l">' + monNm(mm) + '</td>' + X.map(function (x) { var y = (x.c.months || []).find(function (q) { return q.month === mm; }) || {}; return '<td>' + (y.mt ? f2(y.mt) : '—') + '</td><td>' + (y.abw ? y.abw.toFixed(2) : '—') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
      var notDone = [];
      list.forEach(function (d) { if (Number(d.date.slice(8, 10)) > upTo) return; d.work.forEach(function (w) { if (w.status === 'not_done') notDone.push({ date: d.date, job: jobName(w.task) + (w.block ? ' · Blk ' + w.block : ''), why: w.reason || '' }); }); });
      notDone.sort(function (a, c) { return a.date < c.date ? -1 : 1; });
      h += '<h2>5 · ' + EA.t('Kerja tidak siap & sebab', 'Jobs not done & why') + '</h2>' + (notDone.length ? '<table>' + notDone.slice(0, 10).map(function (x) { return '<tr><td class="l">' + esc(x.date.slice(8, 10) + '/' + x.date.slice(5, 7)) + '</td><td class="l">' + esc(x.job) + '</td><td class="l">' + esc(x.why) + '</td></tr>'; }).join('') + '</table>' + (notDone.length > 10 ? '<p class="note">+ ' + (notDone.length - 10) + EA.t(' lagi dalam E-Book', ' more in E-Book') + '</p>' : '') : '<p class="note">—</p>') + '</div></div>';
      return h + sig;
    }
    // 1.150 (YC Lee, 26 Dec 2026): the group's deliveries were left out of the printed report when it became one page for
    // each area. Page 2 lists every lorry of the month with its area, then each area and each mill added up.
    function deliveriesPage() {
      var areaOf = function (tk) { var x = X.find(function (y) { return y.c.tickets.some(function (z) { return z.no === tk.no && z.date === tk.date; }); }); return x ? x.a.name : '—'; };
      var tk = cr.tickets.filter(function (x) { return Number(x.date.slice(8, 10)) <= upTo; }).slice().sort(function (a, c) { return (a.date + (a.time || '')) < (c.date + (c.time || '')) ? -1 : 1; }), run = 0;
      var h = hd(EA.t('Penghantaran Bulanan · Kumpulan ', 'Monthly Deliveries · Group ') + esc(nm), esc(AL.map(function (a) { return a.name + ' (' + a.company + ')'; }).join(' · ')), 2);
      h += '<div class="pr-two"><div><h2>1 · ' + EA.t('Semua lori ikut tiket', 'Every lorry by ticket') + '</h2>' + (tk.length ? '<table><tr><th class="l">' + EA.t('Tiket', 'Ticket') + '</th><th>' + EA.t('Tarikh', 'Date') + '</th><th>' + EA.t('Masa', 'Time') + '</th><th class="l">' + EA.t('Kawasan', 'Area') + '</th><th>' + EA.t('Kilang', 'Mill') + '</th><th>DN</th><th>' + EA.t('Bersih MT', 'Nett MT') + '</th><th>' + EA.t('Hingga kini', 'To date') + '</th><th>ABW</th><th>Reject</th></tr>' +
        tk.map(function (x) { run += num(x.nett); return '<tr><td class="l">' + esc(x.no) + '</td><td>' + esc(x.date.slice(8, 10) + '/' + x.date.slice(5, 7)) + '</td><td>' + esc(x.time || '') + '</td><td class="l">' + esc(areaOf(x)) + '</td><td>' + esc(String(x.mill).replace(/^.*\((\w+)\)$/, '$1')) + '</td><td>' + esc(x.dn || '') + '</td><td><b>' + f2(x.nett) + '</b></td><td>' + f2(run) + '</td><td>' + (x.abw ? num(x.abw).toFixed(2) : '—') + '</td><td>' + (x.rej || 0) + '</td></tr>'; }).join('') +
        '<tr class="tot"><td class="l">' + EA.t('Jumlah', 'Total') + '</td><td colspan="5">' + tk.length + EA.t(' lori', ' lorries') + '</td><td>' + f2(run) + '</td><td></td><td></td><td>' + tk.reduce(function (a, x) { return a + num(x.rej); }, 0) + '</td></tr></table>' : '<p class="note">—</p>') + '</div>';
      h += '<div><h2>2 · ' + EA.t('Ikut kawasan', 'By area') + '</h2><table><tr><th class="l">' + EA.t('Kawasan', 'Area') + '</th><th>' + EA.t('Lori', 'Lorries') + '</th><th>MT</th><th>' + EA.t('Bajet', 'Budget') + '</th><th>%</th><th>Reject</th></tr>' +
        X.map(function (x) { var mt = x.tk.reduce(function (a, y) { return a + num(y.nett); }, 0); return '<tr><td class="l"><b>' + esc(x.a.name) + '</b> · ' + esc(x.a.company) + '</td><td>' + x.tk.length + '</td><td><b>' + f2(mt) + '</b></td><td>' + (x.b.mt || '—') + '</td><td>' + pct(mt, x.b.mt) + '</td><td>' + x.tk.reduce(function (a, y) { return a + num(y.rej); }, 0) + '</td></tr>'; }).join('') +
        '<tr class="tot"><td class="l">' + EA.t('Jumlah kumpulan', 'Group total') + '</td><td>' + tk.length + '</td><td>' + f2(run) + '</td><td colspan="3"></td></tr></table>';
      h += '<h2>3 · ' + EA.t('Ikut kilang', 'By mill') + '</h2><table><tr><th class="l">' + EA.t('Kilang', 'Mill') + '</th><th>' + EA.t('Lori', 'Lorries') + '</th><th>MT</th><th>Reject</th></tr>' + mills({ tickets: tk }).map(function (x) { return '<tr><td class="l">' + esc(x.mill) + '</td><td>' + x.n + '</td><td>' + f2(x.mt) + '</td><td>' + x.rej + '</td></tr>'; }).join('') + '</table>' +
        '<p class="note">' + EA.t('Kawasan lori ikut DN (satu lori satu kawasan).', 'A lorry\'s area is its DN\'s (one lorry, one area).') + '</p></div></div>';
      return h + sig;
    }
    function areaPage(x, pg) {
      var rej = x.tk.reduce(function (a, y) { return a + num(y.rej); }, 0);
      var h = hd(EA.t('Laporan Tuaian Bulanan · ', 'Monthly Crop Report · ') + esc(x.a.name), '<b>' + esc(CO_NAME[x.a.company] || x.a.company) + '</b> · ' + EA.t('Blok ', 'Blocks ') + esc((x.a.blocks || []).join(', ')) + (x.a.ha ? ' · ' + x.a.ha + ' Ha' : ''), pg) +
        '<div class="pr-kp">' + box(EA.t('Tandan', 'Bunches'), n0(x.t.bunches), x.tg ? EA.t('sasaran ', 'target ') + n0(x.tg) + ' · ' + pct(x.t.bunches, x.tg) : '') + box('MT', f2(x.t.mt), x.b.mt ? EA.t('bajet ', 'budget ') + x.b.mt + ' · ' + pct(x.t.mt, x.b.mt) : '') + box('ABW', x.t.abw ? x.t.abw.toFixed(2) + ' kg' : '—', x.b.abw ? EA.t('sasaran ', 'target ') + x.b.abw : '') +
        box(EA.t('Hari tuai', 'Harvest days'), x.t.harvestDays, x.b.days ? EA.t('dirancang ', 'planned ') + x.b.days : '') + box(EA.t('Lori', 'Lorries'), x.tk.length, mil(x.tk)) + box('Reject', n0(rej), EA.t('tandan', 'bunches')) + '</div>';
      h += '<h2>1 · ' + EA.t('Tandan ikut penuai', 'Bunches by harvester') + '</h2>' + (x.c.harvesters.length ? bunchGrid(x.c, { upTo: upTo, print: true }) : '<p class="note">' + EA.t('Tiada tuaian bulan ini.', 'No harvest this month.') + '</p>');
      h += '<div class="pr-two"><div><h2>2 · ' + EA.t('Penghantaran ikut tiket', 'Deliveries by ticket') + '</h2>' + (x.tk.length ? ticketTable({ tickets: x.tk }) : '<p class="note">—</p>') + '</div>';
      h += '<div><h2>3 · ' + EA.t('ABW ikut bulan', 'ABW by month') + '</h2><table><tr><th class="l">' + EA.t('Bulan', 'Month') + '</th><th>' + EA.t('Tandan', 'Bunches') + '</th><th>MT</th><th>ABW kg</th></tr>' + (x.c.months || []).map(function (y) { return '<tr' + (y.month === m ? ' class="tot"' : '') + '><td class="l">' + monNm(y.month) + '</td><td>' + (y.bunches ? n0(y.bunches) : '—') + '</td><td>' + (y.mt ? f2(y.mt) : '—') + '</td><td>' + (y.abw ? y.abw.toFixed(2) : '—') + '</td></tr>'; }).join('') + '</table>';
      h += '<h2>4 · ' + EA.t('Hari tuai ikut blok', 'Harvest days by block') + '</h2>' + (x.c.blocks.length ? cal(EA.t('Blok', 'Block'), x.c.blocks.map(function (b) { return { name: b.block === '?' ? EA.t('Tiada blok', 'No block') : 'Blk ' + esc(b.block), days: b.days }; })) : '<p class="note">—</p>') + '</div></div>';
      return h + sig;
    }
    var pages = pick ? [areaPage(X.find(function (x) { return x.a.company === pick; }), 1)] : [groupPage(), deliveriesPage()].concat(X.map(function (x, k) { return areaPage(x, k + 3); }));
    EA.ui.printDoc(pages.map(function (p) { return '<section class="pr-pg pr-tight">' + p + '</section>'; }).join(''), 'Laporan_' + est + (pick ? '_' + AL.find(function (a) { return a.company === pick; }).name.replace(/\W+/g, '') : '') + '_' + m);   // 1.142: the paper copy on screen first, then CETAK
  }
  EA.fh.printReport = function (est, m, full) {
    var cr = crop(est, m), list = merged(est, m);
    if (!cr) return;
    var AL = areaList(cr, est); if (AL) return printAreas(est, m, full, cr, list, AL);   // v1.137
    var upTo = full || m !== EA.today().slice(0, 7) ? daysIn(m) : Number(EA.today().slice(8, 10));
    var t = totals(list, cr), b = cr.budget || {}, co = (EA.lists.estate(est) || {}).company || '', nm = ((EA.lists.estate(est) || {}).name || est);
    var now = new Date(), stamp = now.getDate() + ' ' + EA.t(ui().monBm, ui().monEn)[now.getMonth()] + ' ' + now.getFullYear() + ' ' + ui().hhmm(now);
    var who = (ctx && ctx.user && ctx.user.name) || '';
    function hd(title, pg) { return '<div class="pr-hd"><div><h1>' + title + '</h1><div class="s">' + (co === 'PJSB' ? 'Pelita Jujur Sdn Bhd' : 'S.H.A. Hup Aik Plantation Sdn Bhd') + ' · ' + esc(co + '.' + est) + ' (' + esc(nm) + ') · ' + esc(monthLong(m)) + (upTo < daysIn(m) ? EA.t(' · hingga ', ' · up to ') + upTo : '') + '</div></div><div class="r">E-Book · ' + EA.t('Laporan bulanan', 'Monthly report') + '<br>' + EA.t('Dicetak ', 'Printed ') + esc(stamp) + (who ? EA.t(' oleh ', ' by ') + esc(who) : '') + '<br>' + EA.t('Muka ', 'Page ') + pg + ' / 2</div></div>'; }
    var tgtB = b.mt && (b.abw || t.abw) ? Math.round(b.mt * 1000 / (b.abw || t.abw)) : 0;
    var rej = cr.tickets.reduce(function (a, x) { return a + num(x.rej); }, 0), ms = mills(cr);
    var kp = '<div class="pr-kp"><div><small>' + EA.t('Tandan', 'Bunches') + '</small><b>' + n0(t.bunches) + '</b>' + (tgtB ? EA.t('sasaran ', 'target ') + n0(tgtB) : '') + '</div>' +
      '<div><small>MT</small><b>' + f2(t.mt) + '</b>' + (b.mt ? EA.t('bajet ', 'budget ') + b.mt + ' · ' + Math.round(t.mt / b.mt * 100) + '%' : '') + '</div>' +
      '<div><small>ABW</small><b>' + (t.abw ? t.abw.toFixed(2) + ' kg' : '—') + '</b>' + (b.abw ? EA.t('sasaran ', 'target ') + b.abw : '') + '</div>' +
      '<div><small>' + EA.t('Hari tuai', 'Harvest days') + '</small><b>' + t.harvestDays + '</b>' + (b.days ? b.days + EA.t(' hari kerja', ' working days') : '') + '</div>' +
      '<div><small>' + EA.t('Lori', 'Lorries') + '</small><b>' + cr.tickets.length + '</b>' + esc(ms.map(function (x) { return String(x.mill).replace(/^.*\((\w+)\)$/, '$1') + ' ' + x.n; }).join(' · ')) + '</div>' +
      '<div><small>Reject</small><b>' + rej + '</b>' + EA.t('tandan', 'bunches') + '</div></div>';
    var p1 = hd(EA.t('Laporan Tuaian Bulanan', 'Monthly Crop Report'), 1) + kp + '<h2>1 · ' + EA.t('Tandan ikut penuai', 'Bunches by harvester') + '</h2>' + bunchGrid(cr, { upTo: upTo, print: true }) +
      '<p class="note">' + EA.t('MT penuai = tandan × ABW bulan.', 'Harvester MT = bunches × the month\'s ABW.') + (cr.imp ? ' ' + EA.t('Sebahagian data dari fail ladang (Data lama).', 'Part of the data is from the estate files (old data).') : '') + '</p>';
    var tk = { tickets: cr.tickets.filter(function (x) { return Number(x.date.slice(8, 10)) <= upTo; }) };
    var notDone = [];
    list.forEach(function (d) { if (Number(d.date.slice(8, 10)) > upTo) return; d.work.forEach(function (w) { if (w.status === 'not_done') notDone.push({ date: d.date, job: jobName(w.task) + (w.block ? ' · Blk ' + w.block : ''), why: w.reason || '' }); }); });
    notDone.sort(function (a, c) { return a.date < c.date ? -1 : 1; });
    var mb = (cr.months || []).map(function (x) { return '<tr' + (x.month === m ? ' class="tot"' : '') + '><td class="l">' + esc(EA.t(FULL_BM, FULL_EN)[Number(x.month.slice(5, 7)) - 1]) + '</td><td>' + (x.bunches ? n0(x.bunches) : '—') + '</td><td>' + f2(x.mt) + '</td><td>' + (x.abw ? x.abw.toFixed(2) : '—') + '</td></tr>'; }).join('');
    var dm = upTo, D = []; for (var i = 1; i <= dm; i++) D.push(i);
    var cal = '<table class="pr-cal"><tr><th class="l">' + EA.t('Blok', 'Block') + '</th>' + D.map(function (d) { return '<th>' + d + '</th>'; }).join('') + '<th>' + EA.t('Hari', 'Days') + '</th></tr>' + cr.blocks.map(function (bk) {
      var n = 0; return '<tr><td class="l">' + (bk.block === '?' ? EA.t('Tiada blok', 'No block') : 'Blk ' + esc(bk.block)) + '</td>' + D.map(function (d) { var y = num(bk.days[d]) > 0; if (y) n++; return '<td class="' + (y ? 'y' : '') + '"></td>'; }).join('') + '<td>' + n + '</td></tr>'; }).join('') + '</table>';
    var p2 = hd(EA.t('Penghantaran, ABW & Pusingan', 'Deliveries, ABW & Rounds'), 2) + '<div class="pr-two"><div><h2>2 · ' + EA.t('Penghantaran ikut tiket', 'Deliveries by ticket') + '</h2>' + (tk.tickets.length ? ticketTable(tk) : '<p class="note">—</p>') +
      '<h2>' + EA.t('Ikut kilang', 'By mill') + '</h2><table><tr><th class="l">' + EA.t('Kilang', 'Mill') + '</th><th>' + EA.t('Lori', 'Lorries') + '</th><th>MT</th><th>Reject</th></tr>' + mills(tk).map(function (x) { return '<tr><td class="l">' + esc(x.mill) + '</td><td>' + x.n + '</td><td>' + f2(x.mt) + '</td><td>' + x.rej + '</td></tr>'; }).join('') + '</table></div>' +
      '<div><h2>3 · ' + EA.t('ABW ikut bulan', 'ABW by month') + '</h2><table><tr><th class="l">' + EA.t('Bulan', 'Month') + '</th><th>' + EA.t('Tandan', 'Bunches') + '</th><th>MT</th><th>ABW kg</th></tr>' + mb + '</table>' +
      '<h2>4 · ' + EA.t('Hari tuai ikut blok', 'Harvest days by block') + '</h2>' + cal +
      '<h2>' + EA.t('Kerja tidak siap & sebab', 'Jobs not done & why') + '</h2>' + (notDone.length ? '<table><tr><th class="l">' + EA.t('Tarikh', 'Date') + '</th><th class="l">' + EA.t('Kerja', 'Job') + '</th><th class="l">' + EA.t('Sebab', 'Why') + '</th></tr>' + notDone.slice(0, 14).map(function (x) { return '<tr><td class="l">' + esc(x.date.slice(8, 10) + '/' + x.date.slice(5, 7)) + '</td><td class="l">' + esc(x.job) + '</td><td class="l">' + esc(x.why) + '</td></tr>'; }).join('') + '</table>' : '<p class="note">—</p>') + '</div></div>' +
      '<div class="pr-sig"><div>' + EA.t('Disediakan oleh · Prepared by', 'Prepared by · Disediakan oleh') + '<br><b>' + EA.t('Kerani', 'Clerk') + '</b></div><div>' + EA.t('Disemak oleh · Checked by', 'Checked by · Disemak oleh') + '<br><b>' + EA.t('Staf ladang', 'Field staff') + '</b></div><div>' + EA.t('Diluluskan oleh · Approved by', 'Approved by · Diluluskan oleh') + '<br><b>' + EA.t('Pengurus', 'Manager') + '</b></div></div>' +
      '<p class="note">' + EA.t('Angka dari E-Book (satu sumber). Cetakan ini salinan pada tarikh cetak.', 'Numbers from E-Book (one source). This print is a copy on the print date.') + '</p>';
    EA.ui.printDoc('<section class="pr-pg">' + p1 + '</section><section class="pr-pg">' + p2 + '</section>', 'Laporan_' + est + '_' + m);   // 1.142: the paper copy on screen first, then CETAK
  };
  window.addEventListener('afterprint', function () { document.title = 'Estate Book'; });

  // Leaving Rekod closes the day or page that was open, so the tab always opens on the list.
  window.addEventListener('hashchange', function () { if (location.hash.indexOf('history') < 0) { openDay = ''; detail = ''; trail = []; } });
  EA.fh.history = { render: render, reset: function () { openDay = ''; detail = ''; trail = []; },
    // Rekod susun baru: the home page's tiles and lines open one page straight away
    open: function (o) { o = o || {}; view = o.view || ''; detail = o.detail || ''; openDay = o.day || ''; via = o.via || 'home'; trail = []; if (o.month) month = o.month; if (EA.fh.peopleReset) EA.fh.peopleReset(); if (o.man && EA.fh.peopleOpen) EA.fh.peopleOpen(o.man); },
    find: find, months: heldMonths, load: loadMonth, ticket: function (est, r) { recSheet(est, r); }, last: function (u, est) { var x = EA.local.get(LAST, null); return x && x.u === u.code && x.e === est && x.d === EA.today() ? x : null; },
    pick: function (go) { if (!month) month = ym(new Date()); pickMonth(Number(month.slice(0, 4)), go); }, monthLong: monthLong, first: FIRST_MONTH,
    sum: function (estate, m) { try { var list = merged(estate, m), t = totals(list, crop(estate, m)); return { days: list.length, bunches: t.bunches, mt: t.mt }; } catch (e) { return null; } } };
  EA.fh.recMonth = function (m) { if (m) month = m; if (!month) month = ym(new Date()); return month; };   // one month for every Rekod page
  EA.fh.recView = function (v) { view = v || ''; via = ''; };
  EA.fh.recNow = function () { return view; };   // v1.65: the laptop side menu lights the record on the screen
  EA.fh.recShow = function (v) { view = v || ''; if (EA.fh.peopleReset) EA.fh.peopleReset(); if (el && ctx) render(el, ctx); };   // the old in-screen switch, kept for the tests   // v1.61: the Rekod tiles on the home page pick HARIAN, PROGRAM or ORANG
})();
