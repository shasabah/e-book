// E-Book · Jentera peringkat 1 (Fleet stage 1). Handoff_Jentera_Peringkat_1, approved by YC Lee 30 Nov 2026 3:57 pm
// ("keep the standby button and build the sample"); Brief_Jentera_2 1.0 signed 27 Nov 2026; sample "E-Book Jentera
// Kunci Masuk" version 6. The shared part of the machine lines, used by the chit (muster.js) and Kerja (work.js), so
// the kinds of work, their job codes and the machine list are kept in one place (Rule 5).
//   · New look only, behind the Owner's switch "Jentera" per estate (EA.jentera, core/sync.js).
//   · The machines come from the office's machine list (LIST_MACHINES, "Melayani" deciding which estate sees which
//     machine), with the ramp check: fh.backlog.<estate>.fleet. Nothing about a machine is typed on the phone.
//   · The kind of work is finer than the job code and is kept on its own (FH_MACHDAY.work, FH_WORK.work).
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};
  var J = EA.jt = {};

  // What broke (ROSAK on the chit, "Rosak hari ini" in Kerja). Kept in Bahasa in the records.
  J.WHY = [['Enjin', 'Engine'], ['Hidraulik', 'Hydraulic'], ['Tayar', 'Tyre'], ['Elektrik', 'Electrical'], ['Brek', 'Brakes'], ['Lain-lain', 'Other']];
  // The headings the estates rule in their own machine log books (Paitan, Sugut, Kawananan), with the cost code each
  // goes to (Handoff §2.4). Road stone on the lorry keeps ETF until its road upkeep code is settled; work = 'stone'
  // tells it apart.
  var DIG = [['road', 'OPR', 'Baiki jalan', 'Road repair'], ['newroad', 'OPR', 'Jalan baru', 'New road'], ['bridge', 'OPR', 'Jambatan & kalbet', 'Bridge & culvert'],
    ['drain', 'OPR', 'Parit', 'Drain repair'], ['slide', 'OPR', 'Tanah runtuh', 'Landslide soil'], ['loadffb', 'OPH', 'Muat buah → ramp', 'Loading FFB'],
    ['escort', 'OPF', 'Iring traktor', 'Escort farm tractor'], ['loadfert', 'OPF', 'Muat baja', 'Loading fertiliser']];
  J.WORK = {
    lorry: [['mill', 'ETF', 'Ramp → kilang', 'Ramp → mill'], ['stone', 'ETF', 'Batu jalan', 'Road stone']],
    tractor: [['ffb', 'ITF', 'Buah ladang → ramp', 'FFB field to ramp'], ['fert', 'OPF', 'Angkut baja', 'Transport fertiliser'], ['water', 'OPF', 'Angkut air sembur', 'Water for spraying'],
      ['helper', 'OPF', 'Angkut + pembantu', 'With helper'], ['workers', 'OPF', 'Hantar pekerja ke ladang', 'Sending workers to field']],
    backhoe: DIG, excavator: DIG
  };
  J.KIND = { lorry: ['Lori', 'Lorry', 'LR'], tractor: ['Traktor', 'Tractor', 'TR'], backhoe: ['Backhoe', 'Backhoe', 'BH'], excavator: ['Excavator', 'Excavator', 'EX'] };
  // The job codes the Jentera lines take over on the chit (the shortcut buttons hide them while Jentera is on).
  J.TASKS = ['ITF', 'LFF', 'ETF', 'OPH', 'OPR', 'OPF', 'OP'];
  J.MAX_LINES = 4;      // backhoe / excavator: up to 4 kinds of work a day (Handoff §2.3)
  J.MAX_HOURS = 16;     // more than 16 hours in a day shuts SETERUSNYA

  J.on = function (est) { return !!(EA.jentera && EA.jentera(est)); };
  J.units = function (est) { var b = EA.local.get('fh.backlog.' + est, null); return b && Array.isArray(b.fleet) ? b.fleet : []; };
  J.unit = function (est, reg) { return J.units(est).find(function (u) { return u.reg === reg; }) || null; };
  J.work = function (kind, key) { return (J.WORK[kind] || []).find(function (w) { return w[0] === key; }) || null; };
  J.code = function (kind, key) { var w = J.work(kind, key); return w ? w[1] : ''; };
  J.workName = function (kind, key) { var w = J.work(kind, key); return w ? EA.t(w[2], w[3]) : (key || ''); };
  J.workBm = function (kind, key) { var w = J.work(kind, key); return w ? w[2] : (key || ''); };
  J.firstWork = function (kind) { return ((J.WORK[kind] || [])[0] || [''])[0]; };
  J.kindName = function (u) { var k = J.KIND[u.kind] || [u.kind, u.kind]; return EA.t(k[0], k[1]); };
  J.kindShort = function (u) { return (J.KIND[u.kind] || ['', '', '?'])[2]; };
  // "Lori · SS6586X" — the model goes underneath where there is room.
  J.title = function (u) { return J.kindName(u) + ' · ' + u.reg; };
  J.needsBlock = function (u) { return u.kind !== 'lorry'; };
  J.hasMeter = function (u) { return u.kind === 'backhoe' || u.kind === 'excavator'; };
  J.whyName = function (bm) { var w = J.WHY.find(function (x) { return x[0] === bm; }); return w ? EA.t(w[0], w[1]) : bm; };
  function reg(v) { return String(v || '').toUpperCase().replace(/\s+/g, ''); }
  J.reg = reg;
  // A lorry's fruit trips on a day: counted from the delivery notes that carry it — this phone's own notes, and the
  // office's count (notes keyed by the clerk or on another phone). A note keyed late corrects the count by itself.
  J.trips = function (est, r, date) {
    var n = 0;
    (EA.local.get('fh.collect', []) || []).forEach(function (s) {
      if (s.estate === est && s.date === date && s.dispatch && !s.dispatch.replacedBy && reg(s.dispatch.lorry) === r) n++;
    });
    var u = J.unit(est, r), o = u && u.trips ? Number(u.trips[date] || 0) : 0;
    return Math.max(n, o);
  };
})();
