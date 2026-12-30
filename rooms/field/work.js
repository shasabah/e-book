// Field & Harvest room — screen 2: the day's work (Kerja harian), keyed in the evening.
// From the Field & Harvest Brief (Sugut), approved by Yu Chen 18 Oct 2026.
//
// It starts from the morning muster chit, so nothing is keyed twice:
//   1. For each job on the chit and each person on it: what was done, by lot.
//      Ha / bags / palms / seedlings / hours as the job's unit; bunches for
//      harvesters (their tonnes come later from the mill ticket); day-rate jobs
//      are a full or half day; loading and checking go by the mill ticket.
//   2. Each job: Siap (done) or Belum siap (not finished) with the reason and
//      what will be done about it.
//   3. Flags: harvester under 115 bunches; more hectares than the lot has.
//   4. The mandor confirms; saved per person per lot (FH_WORK) and per job
//      (FH_JOBDAY); the evening report is ready for WhatsApp.
// Piece rates are not here: the office adds the rate in force on the date.
// A correction is new rows that point to the old ones (nothing is deleted).
(function () {
  window.EA = window.EA || {};
  EA.fh = EA.fh || {};

  var TAB = 'FH_WORK', TAB_JOB = 'FH_JOBDAY', ROOM = 'FH';
  var K = { draft: 'fh.workdraft', saved: 'fh.work' };
  var LOW_BUNCHES = 115;            // from the brief: harvesters under 115 bunches a day are shown

  var el, ctx, chit, draft;
  function ui() { return EA.ui; }
  function esc(s) { return EA.ui.esc(s); }
  function $(sel) { return el.querySelector(sel); }
  function canKey(u) { return u.role !== 'HQ'; }
  function task(code) { return EA.lists.task(code); }
  function jobName(code) { var t = task(code); return t ? EA.t(t.bm, t.en) : code; }
  function shortName(code) { return (EA.lists.chitNames && EA.lists.chitNames[code]) || (task(code) ? task(code).en : code); }
  function person(id) { var w = EA.lists.worker(id); return w ? w.name : id; }
  function realId(id) { return String(id == null ? '' : id).replace(/~2$/, ''); }   // 1.121: "W-…~2" is the man's second job
  function isK2Id(id) { return /~2$/.test(String(id || '')); }
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function niceDate(iso) { var d = new Date(iso + 'T00:00:00'); return ui().dayBm[d.getDay()] + ' ' + d.getDate() + ' ' + ui().monBm[d.getMonth()]; }

  // What is keyed for a job, from its unit.
  //   qty     — a number in the job's unit, per lot (Ha, bag, palm, seedling)
  //   bunches — harvesters: bunches per lot
  //   day     — full or half day
  //   hour    — hours (machines)
  //   ticket  — nothing keyed: paid from the mill ticket tonnes
  // v1.51 (Yu Chen, 5 Nov): every job at the durian farm is paid by the day (1, ½ or 0), whatever its code.
  function isDurianBlock(block) { var d = EA.lists.durian && ctx && EA.lists.durian[ctx.estate]; return !!(d && block && String(block) === d.block); }
  function kind(code, block) {
    var t = task(code);
    if (!t) return 'day';
    if (isDurianBlock(block)) return 'day';
    if (code === EA.lists.HARVEST) return 'bunches';
    // Crop jobs (loaders) are paid from the mill ticket tonnes.
    if (t.unit === 'MT') return 'ticket';
    if (t.unit === 'day') return 'day';
    if (t.unit === 'hour') return 'hour';
    return 'qty';
  }
  function unitLabel(code, block) {
    var k = kind(code, block), t = task(code);
    if (jk && code === 'LF' && lfKg()) return 'kg';
    return k === 'bunches' ? 'tandan' : k === 'day' ? 'hari' : k === 'hour' ? 'jam' : k === 'ticket' ? 'MT' : (t.unit === 'bag' ? 'beg' : t.unit === 'palm' ? 'pokok' : t.unit === 'seedling' ? 'anak benih' : t.unit);
  }

  // ---------- which chit ----------
  // v1.75: which days Kerja LISTS and which days it lets this phone KEY are two different questions, and
  // running them off one answer made a day vanish the moment it was closed — the staff closes 17 Nov, comes
  // back to Kerja, and his work is simply gone from the screen. A day inside the window is always listed, so
  // its card can say "✓ Hari ditutup"; whether he may change it is workChitOpen's business, asked separately.
  function inWindow(c) { return !!c && c.date <= EA.today() && c.date >= oldestOpen(); }
  function chitsFor(estate) {
    // 1.123 A1: where "Kerani isi Kerja" is on, the office's chits of the estate come in too (EA.fh.estateChits)
    var pool = EA.fh.estateChits ? EA.fh.estateChits(estate) : EA.fh.allChits().filter(function (c) { return c.estate === estate; });
    return pool.filter(function (c) { return inWindow(c) || EA.fh.workChitOpen(c); })
      .sort(function (a, b) { return (a.date + a.confirmedAt) < (b.date + b.confirmedAt) ? 1 : -1; });
  }
  // v1.35 C2 · Betulkan kerja hari (Yu Chen, 24 Oct): an older day's work opens again only when its chit was
  // fixed at the clerk's request (MINTA BETULKAN CHIT), only for 3 days, and only on the phone that saved it
  // (so the fix replaces the old lines, never adds a second copy). The staff cannot open an old day herself:
  // a past chit can only change through the clerk's request (v1.32).
  function past(c) { return !!c && c.date < daysAgo(1); }
  // v1.75: the window comes from the chit screen, which owns it (EA.fh.FIX_DAYS), instead of a 3 written here
  // as well. The office holds the matching number (server FIX_DAYS) and the three must always move together.
  // "5 days" counts TODAY: on 19 Nov the oldest day anyone may touch is 15 Nov, not 14. Correcting a chit and
  // keying its work must reach exactly the same day, or the staff can key work for a day whose chit he cannot
  // fix — which is the trap Ferezelly was already in, one day further back.
  function windowDays() { return EA.fh && EA.fh.FIX_DAYS ? EA.fh.FIX_DAYS : 5; }
  function oldestOpen() { return daysAgo(windowDays() - 1); }
  function fixOpen(c) {
    if (!c || c.date >= daysAgo(1) || c.date < oldestOpen()) return false;
    var s = savedFor(c.chit);
    return !!(c.fixAsk || (c.rev || 1) > 1) && !!s && (s.chitRev || 1) < (c.rev || 1);
  }
  // v1.40 E · Rancang & sahkan: a planned leave day confirmed on return opened for its work up to 3 days back,
  // until that work was saved. v1.75 folded that into the one rule below — a planned day that is not closed is
  // open like any other unclosed day — so planOpen is gone rather than left sitting unused beside it (Rule 5).
  // v1.72: the one place that says whether this phone may still key a day's work. TUTUP HARI asks it before it
  // offers a red line that jumps to Kerja, because since 1.71 the close reaches back 40 days.
  //
  // v1.75 (Yu Chen, 19 Nov 2026: "i wan him able to open and close the chit, especially 17 and 18 closing").
  // The old rule was today, yesterday, a clerk-asked fix, or a planned day. A day whose chit was saved but whose
  // work was never keyed matched none of them, so it locked after one night: on 19 Nov Ferezelly could key
  // 18 Nov and nothing else, and 15, 16 and 17 Nov could not be closed by him, by Ria, or by anybody.
  //
  // The rule is now the one people already use in their heads: **a day that is not closed yet is still open.**
  // Open on the phone for the shared window (EA.fh.FIX_DAYS days, counting today); once it is closed it
  // changes only through the clerk's MINTA BETULKAN
  // CHIT, exactly as decided 24 Oct. Closing is the lock, not the clock.
  EA.fh.workChitOpen = function (c) {
    if (!c) return false;
    if (c.date > EA.today()) return false;                 // a plan for a day ahead is not keyable
    if (c.date === EA.today()) return true;
    // 1.139 (Brief_Rancang_Cuti_5_Hari): a day planned for the staff's leave stays open 5 working days (EA.fh.planFrom)
    if (c.date < oldestOpen() && !(c.fromPlan && EA.fh.planFrom && c.date >= EA.fh.planFrom())) return false;   // older than the window: the office's
    var closed = EA.fh.dayclose && EA.fh.dayclose.isClosed ? EA.fh.dayclose.isClosed(c.estate, c.date) : false;
    return closed ? fixOpen(c) : true;                     // closed → only the clerk's ask reopens it
  };
  // The jobs on a chit, each with the people present on it.
  function jobsOf(c) {
    var jobs = (c.jobs || []).map(function (j) { return { key: j.key, task: j.task, block: j.block, lots: j.lots || [], mandor: j.mandor, ask: j.ask || '', people: [], mandors: [], mach: j.mach || '', wk: j.wk || '', wks: j.wks || null }; });
    c.rows.forEach(function (r) {
      if (r.status === 'removed' || r.muster !== 'H') return;
      // v1.113 Jentera: two tractors on one block are two jobs, told apart by the machine
      var j = jobs.find(function (x) { return x.task === r.task_code && x.block === r.block && x.lots.join(' ') === r.lots && (x.mach || '') === (r.machine || ''); });
      if (!j) { j = { key: 'r' + jobs.length, task: r.task_code, block: r.block, lots: r.lots ? r.lots.split(' ') : [], mandor: r.mandor, people: [], mandors: [], mach: r.machine || '', wk: '' }; jobs.push(j); }
      var w = EA.lists.worker(r.worker_id);
      if (r.k2 === 'Y' || r.note === 'kerja ke-2') { if (!(w && w.mdr)) j.people.push(r.worker_id + '~2'); return; }   // 1.121: his second job, its own numbers
      if (w && w.mdr) j.mandors.push(r.worker_id);     // a mandor supervises: nothing to key for him
      else j.people.push(r.worker_id);
    });
    // 1.105 (Brief_Tuai_Kutip_Rupa_Baru 1.3 §5b, new look): the tractor and loader also cover the harvest's lots in their block
    if (rbOn()) jobs.forEach(function (j) {
      if (j.task !== 'ITF' && j.task !== 'LFF') return;
      jobs.forEach(function (h) { if (h.task === EA.lists.HARVEST && h.block === j.block) h.lots.forEach(function (l) { if (j.lots.indexOf(l) < 0) j.lots = j.lots.concat([l]); }); });
    });
    return jobs.filter(function (j) { return j.people.length || j.mandors.length; }).sort(function (a, b) {
      var sa = EA.lists.sectionOf(a.task), sb = EA.lists.sectionOf(b.task);
      return sa.code < sb.code ? -1 : sa.code > sb.code ? 1 : sa.tasks.indexOf(a.task) - sb.tasks.indexOf(b.task);
    });
  }

  // ---------- phone memory ----------
  function saved() { return EA.local.get(K.saved, []).filter(function (s) { return s.date >= daysAgo(40); }); }
  function daysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function savedFor(chitId) { return saved().find(function (s) { return s.chit === chitId; }) || null; }
  function keepSaved(s) { var list = saved().filter(function (x) { return x.chit !== s.chit; }); list.push(s); EA.local.set(K.saved, list); }
  function loadDraft(c) {
    var all = EA.local.get(K.draft, {});
    var d = all[c.chit];
    if (d) {
      d.prog = d.prog || {}; d.manual = d.manual || {}; d.bags = d.bags || {}; d.pbags = d.pbags || {}; d.dose = d.dose || {}; d.lotwhy = d.lotwhy || {}; normProg(d);
      // v1.41: a draft begun before per-person lots keeps its equal share (everyone on every lot).
      if (!d.who) { d.who = {}; jobsOf(c).forEach(function (j) { if (isHa(j)) d.who[j.key] = allWho(j, d); }); }
      // The morning chit was corrected after this draft began (v1.3): people added get their
      // lines, people taken off lose theirs; what was already keyed for the others stays.
      if ((d.chitRev || 1) !== (c.rev || 1)) {
        var fresh = freshDraft(c), keep = d.lines, was = {}, now = {}, sv = savedFor(c.chit);
        // v1.35: a person whose job changed on the fixed chit (e.g. MT → ITF) starts from the new job, not the old line.
        ((sv && sv.rec && sv.rec.lines) || []).forEach(function (l) { if (!was[l.worker_id]) was[l.worker_id] = l.task_code + '|' + (l.block || ''); });
        jobsOf(c).forEach(function (j) { j.people.forEach(function (w) { now[w] = j.task + '|' + (j.block || ''); }); });
        d.lines = {};
        Object.keys(fresh.lines).forEach(function (w) { d.lines[w] = keep[w] && (!was[w] || was[w] === now[w]) ? keep[w] : fresh.lines[w]; });
        Object.keys(fresh.status).forEach(function (k) { if (!d.status[k]) d.status[k] = fresh.status[k]; });
        Object.keys(fresh.prog).forEach(function (k) { if (!d.prog[k]) d.prog[k] = fresh.prog[k]; });
        // v1.48.1 (Ferezelly, 29 Oct: the chit fixed to 6 lots, Kerja still showed all the old lots): lots taken off the
        // job on the fixed chit leave Kerja too, unless they were added here by hand (+ Petak lain).
        d.added = d.added || {};
        jobsOf(c).forEach(function (j) {
          var pg = d.prog[j.key], add = d.added[j.key] || [];
          if (!pg) return;
          Object.keys(pg).forEach(function (l) { if (j.lots.indexOf(l) < 0 && add.indexOf(l) < 0) { delete pg[l]; if (d.lotwhy && d.lotwhy[j.key]) delete d.lotwhy[j.key][l]; } });
          if (d.who && d.who[j.key]) Object.keys(d.who[j.key]).forEach(function (w) { d.who[j.key][w] = (d.who[j.key][w] || []).filter(function (l) { return j.lots.indexOf(l) >= 0 || add.indexOf(l) >= 0; }); });
        });
        Object.keys(fresh.who).forEach(function (k) { if (!d.who[k]) d.who[k] = fresh.who[k]; });
        d.chitRev = c.rev || 1;
      }
      return d;
    }
    if (jk && !c.held) { var cd = jkCarry(c); if (cd) return cd; }   // 1.123 A9: the clerk's held plan becomes this chit's draft
    return freshDraft(c);
  }
  function freshDraft(c) {
    var d = { chit: c.chit, chitRev: c.rev || 1, lines: {}, status: {}, checker: c.checker || '', replacing: '', prog: {}, manual: {}, bags: {}, who: {}, pbags: {}, dose: {}, lotwhy: {} };
    var mine = ownLots(), days2 = {};
    // 1.121 Dua kerja: a man on two day-paid jobs starts at ½ in each (one man-day, for the record)
    jobsOf(c).forEach(function (j) { if (kind(j.task, j.block) === 'day') j.people.forEach(function (w) { var r = realId(w); days2[r] = (days2[r] || 0) + 1; }); });
    jobsOf(c).forEach(function (j) {
      j.people.forEach(function (w) {
        var k = kind(j.task, j.block);
        // A harvester keeps his own lot: the one he cut last time, when it is on today's job.
        var own = k === 'bunches' && mine[w] && j.lots.indexOf(mine[w]) >= 0 ? mine[w] : '';
        // v1.34.1: a day-paid job (e.g. the farm tractor ITF) covers all its lots in the day: they all start chosen.
        d.lines[w] = [{ lot: j.lots.length === 1 ? j.lots[0] : k === 'day' ? j.lots.join(' ') : own, qty: k === 'day' ? (days2[realId(w)] > 1 ? '0.5' : '1') : '', bunches: '' }];
        // v1.41: an operator's day starts from the machine's last hour meter.
        if (isOp(j)) { var lm = lastMeter(machOf(j), c.chit); d.lines[w][0].ms = lm == null ? '' : String(lm); d.lines[w][0].me = ''; }
      });
      d.status[j.key] = { done: '', reason: '' };
      // Ha jobs (CPS, manuring, slashing): the morning's lots start as done (100%);
      // the staff changes only a lot that was not finished.
      if (kind(j.task, j.block) === 'qty' && task(j.task) && task(j.task).unit === 'Ha' && j.lots.length) {
        d.prog[j.key] = {}; j.lots.forEach(function (l) { d.prog[j.key][l] = '100'; });
        // v1.41: one person, or one lot: nothing to choose. A gang on several lots: each person taps his own.
        d.who[j.key] = j.people.length === 1 || j.lots.length === 1 ? allWho(j, d) : {};
      }
    });
    return d;
  }
  function keepDraft() { var all = EA.local.get(K.draft, {}); all[draft.chit] = draft; EA.local.set(K.draft, all); }
  // Each harvester's own lot (lots are fixed to a harvester): the lot of his last harvest line.
  function ownLots() {
    var m = {};
    saved().slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (s) {
      ((s.rec && s.rec.lines) || []).forEach(function (l) { if (l.task_code === EA.lists.HARVEST && l.lot && !/^Blk /.test(l.lot)) m[l.worker_id] = l.lot; });
    });
    return m;
  }
  // The day's target for this job (2025 performance standard): people x target per person.
  function targetOf(j) {
    var t = EA.lists.target && EA.lists.target(j.task, ctx.estate);
    if (!t) return null;
    var per = t.per;
    // v1.41: manuring's target per person follows the dose (Daily Performance Standard 2025): over 2 kg a palm
    // 20 bags, under that 15 bags (the table says under 1.5 kg; 1.5–2 kg taken as 15 until HQ says), borate 2 bags.
    if (j.task === 'MAN' && draft && draft.dose && num(draft.dose[j.key]) > 0 && EA.lists.manTarget) per = EA.lists.manTarget(ctx.estate, num(draft.dose[j.key]));
    return { per: per, unit: t.unit, total: Math.round(per * j.people.length * 100) / 100 };
  }
  function isBagTarget(j) { var t = targetOf(j); return !!(t && t.unit === 'bag' && task(j.task) && task(j.task).unit === 'Ha'); }

  // ---------- v1.41 F · Kerja seorang-seorang (Yu Chen, 26 Oct): each person's own work, like harvesting ----------
  // Ha jobs: each person taps the lots he worked; a lot is split only among the people who tapped it.
  // Manuring: each person's own bags (the gang's bags are their sum) and the dose for the rate band.
  // Operators: the machine's hour meter at the start and end of the day (the backhoe is paid per hour).
  var OP_JOBS = ['OPH', 'OPR', 'OPF'];
  function isOp(j) { return OP_JOBS.indexOf(j.task) >= 0; }
  function machOf(j) { return EA.lists.splitMach(ctx.estate, j.lots).mach[0] || ''; }
  function isBagJob(j) { return j.task === 'MAN' || isBagTarget(j); }
  function who(j) { draft.who = draft.who || {}; return (draft.who[j.key] = draft.who[j.key] || {}); }
  function pbags(j) { draft.pbags = draft.pbags || {}; return (draft.pbags[j.key] = draft.pbags[j.key] || {}); }
  function gangBags(j) {
    var p = pbags(j), any = false, t = 0;
    j.people.forEach(function (w) { var v = String(p[w] == null ? '' : p[w]).trim(); if (v !== '') { any = true; t += num(v); } });
    return any ? t : null;
  }
  function hoursOf(l) { var a = num(l.ms), b = num(l.me); return String(l.ms || '') !== '' && String(l.me || '') !== '' && b > a ? r2(b - a) : 0; }
  // The machine's last hour meter at the end of a day (this phone's saved work), so today starts from it.
  function lastMeter(m, chitId) {
    var best = null;
    saved().slice().sort(function (a, b) { return (a.date + (a.rec && a.rec.at)) < (b.date + (b.rec && b.rec.at)) ? -1 : 1; }).forEach(function (s) {
      if (s.chit === chitId) return;
      ((s.rec && s.rec.lines) || []).forEach(function (l) { if (l.machine === m && String(l.meter_end || '') !== '') best = l.meter_end; });
    });
    return best;
  }
  // Everyone on every lot of the job (a gang that worked together; also older drafts made before v1.41).
  function allWho(j, d) {
    var p = (d.prog || {})[j.key] || {}, lots = j.lots.slice();
    Object.keys(p).forEach(function (l) { if (lots.indexOf(l) < 0) lots.push(l); });
    var o = {}; j.people.forEach(function (w) { o[w] = lots.slice(); }); return o;
  }
  function dropDraft() { var all = EA.local.get(K.draft, {}); delete all[draft.chit]; EA.local.set(K.draft, all); }

  // ---------- Ha jobs: % of each lot, shared equally ----------
  // Staff do not remember lot sizes; they know how much of a lot is done.
  // Ha = lot size (from the map) x %; each person on the job gets an equal share.
  // "Set per person" switches to keying each person's Ha by hand.
  function isHa(j) { return kind(j.task, j.block) === 'qty' && task(j.task) && task(j.task).unit === 'Ha'; }
  function auto(j) { return isHa(j) && !draft.manual[j.key]; }
  function progLots(j) {
    var p = draft.prog[j.key] || {}, out = j.lots.slice();
    Object.keys(p).forEach(function (l) { if (out.indexOf(l) < 0) out.push(l); });
    return out;
  }
  function lotHa(lot) { var l = EA.lists.lot(ctx.estate, lot); return l ? l.ha : 0; }
  // v1.41 (Yu Chen, 26 Oct): maintenance counts by finished lot, no percentage. Each lot is SIAP ('100') or
  // BELUM SIAP ('0') with why (rain or other) and when it continues; '' = not chosen yet.
  function doneLots(j) { var p = draft.prog[j.key] || {}; return progLots(j).filter(function (l) { return num(p[l]) > 0; }); }
  function chosenLots(j) { var p = draft.prog[j.key] || {}; return progLots(j).filter(function (l) { return String(p[l]) === '100' || String(p[l]) === '0'; }); }
  function lotWhy(j) { draft.lotwhy = draft.lotwhy || {}; return (draft.lotwhy[j.key] = draft.lotwhy[j.key] || {}); }
  // An older draft may still hold a percentage: anything above 0 counts as a finished lot.
  function normProg(d) { Object.keys(d.prog || {}).forEach(function (k) { Object.keys(d.prog[k]).forEach(function (l) { var v = String(d.prog[k][l]); if (v !== '' && v !== '0' && v !== '100') d.prog[k][l] = num(v) > 0 ? '100' : '0'; }); }); return d; }
  function niceShort(iso) { var d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.getDate() + '/' + (d.getMonth() + 1); }
  function whyText(w) { return (w.why === 'rain' ? 'Hujan' + rainText(w) : 'Lain') + (w.note ? ': ' + w.note : '') + (w.until ? ' · sambung ' + niceShort(w.until) : ''); }
  // v1.46 TUTUP HARI on save (Yu Chen, 27 Oct): rain is told on the lot, where it happened: what kind (from the job's rain
  // group, lists/tasks.js) and how much of the day was lost (¼–1). The day close reads it from here; nothing asked twice.
  function rainKinds(code) { var g = EA.lists.rainOf ? EA.lists.rainOf(code) : 'B'; return (EA.lists.rainReasons || []).filter(function (r) { return r.groups.indexOf(g) >= 0; }); }
  function rainText(w) {
    var r = (EA.lists.rainReasons || []).find(function (x) { return x.code === w.rain; }), l = (EA.lists.lostDay || []).find(function (x) { return x.v === Number(w.lost); });
    return r || l ? ' (' + [r ? r.bm.replace(/^Hujan — /, '') : '', l ? l.bm : ''].filter(Boolean).join(', ') + ')' : '';
  }
  // The job is SIAP when every lot is finished; otherwise BELUM SIAP with each lot's reason.
  function syncHaStatus(j) {
    if (!isHa(j)) return;
    if (draft.jk && jk && jkType(j) === 'palm') { jkSync(j); return; }   // 1.124: the clerk's table marks the lots picked on the rows
    var p = draft.prog[j.key] || {}, lots = progLots(j), lw = lotWhy(j), st = draft.status[j.key] = draft.status[j.key] || { done: '', reason: '' };
    if (!lots.length || lots.some(function (l) { return String(p[l] == null ? '' : p[l]) === ''; })) { st.done = ''; st.reason = ''; return; }
    var nd = lots.filter(function (l) { return String(p[l]) === '0'; });
    st.done = nd.length ? 'N' : 'Y';
    st.reason = nd.map(function (l) { return l + ' ' + whyText(lw[l] || {}); }).join('; ');
  }
  // v1.42 (Yu Chen, 26 Oct): a lot left BELUM SIAP (rain) keeps who worked it with 0 Ha. The day it is finished,
  // its Ha is shared over every person-day on it in the last 14 days, so each worker gets what he did; the earlier
  // days' 0 Ha lines are corrected by new lines on their own day (nothing deleted). Only this phone's saved days.
  var SETTLE_DAYS = 14;
  function earlierDays(task, lot) {
    if (!chit) return [];
    var from = new Date(chit.date + 'T00:00:00'); from.setDate(from.getDate() - SETTLE_DAYS);
    var fromIso = from.getFullYear() + '-' + String(from.getMonth() + 1).padStart(2, '0') + '-' + String(from.getDate()).padStart(2, '0'), out = [];
    saved().forEach(function (s) {
      if (s.chit === chit.chit || s.estate !== chit.estate || s.date >= chit.date || s.date < fromIso) return;
      ((s.rec && s.rec.lines) || []).forEach(function (l, i) {
        if (l.task_code !== task || l.lot !== lot || !l.id) return;
        if ((num(l.qty) === 0 && !l.settledBy) || l.settledBy === chit.chit) out.push({ s: s, i: i, line: l });
      });
    });
    return out;
  }
  function shareOut(j) {           // v1.41: each person's lines from the lots he tapped; a lot is split among its people
    var p = draft.prog[j.key] || {}, wh = who(j), lots = chosenLots(j), count = {};
    lots.forEach(function (l) {
      count[l] = j.people.filter(function (w) { return (wh[w] || []).indexOf(l) >= 0; }).length;
      if (p[l] === '100' && count[l] && !draft.manual[j.key]) count[l] += earlierDays(j.task, l).length;   // v1.42: earlier person-days on it
    });
    j.people.forEach(function (w) {
      var mine = lots.filter(function (l) { return (wh[w] || []).indexOf(l) >= 0; });
      // A finished lot's Ha is split among the people on it; a lot not finished is kept with 0 Ha (who worked there).
      draft.lines[w] = mine.length ? mine.map(function (l) {
        return { lot: l, qty: String(p[l] === '100' ? Math.round(lotHa(l) / count[l] * 1000) / 1000 : 0), bunches: '' };
      }) : [{ lot: '', qty: '', bunches: '' }];
    });
  }
  function progText(j) {
    var p = draft.prog[j.key] || {};
    var lw = lotWhy(j);
    return chosenLots(j).map(function (l) { return l + (p[l] === '100' ? ' siap' : ' belum siap (' + whyText(lw[l] || {}) + ')'); }).join(', ');
  }

  // ---------- totals and flags ----------
  function jobTotals(j) {
    var k = kind(j.task, j.block), qty = 0, bunches = 0, byLot = {}, flags = [];
    j.people.forEach(function (w) {
      var pb = 0;
      (draft.lines[w] || []).forEach(function (l) {
        qty += num(l.qty); bunches += num(l.bunches); pb += num(l.bunches);
        if (l.lot) byLot[l.lot] = r2((byLot[l.lot] || 0) + num(k === 'bunches' ? l.bunches : l.qty));
      });
      if (k === 'bunches' && pb > 0 && pb < LOW_BUNCHES) flags.push({ w: w, text: person(w) + ' ' + pb + ' tandan (bawah ' + LOW_BUNCHES + ')', bad: false });
    });
    if (task(j.task) && task(j.task).unit === 'Ha') {
      Object.keys(byLot).forEach(function (lot) {
        var l = EA.lists.lot(ctx.estate, lot);
        if (l && byLot[lot] > l.ha * 1.05) flags.push({ text: 'Petak ' + lot + ': ' + byLot[lot] + ' Ha lebih daripada saiz petak ' + l.ha.toFixed(2) + ' Ha', bad: true });
      });
    }
    var planHa = 0; j.lots.forEach(function (n) { var l = EA.lists.lot(ctx.estate, n); if (l) planHa += l.ha; });
    // Against the target: Ha done, or bags used for manuring (targeted in bags), or the unit itself.
    var tg = targetOf(j), actual = null, unit = '';
    // 1.125: loose fruit waiting for the mandor's weighing is not below target; it is said once, as a note
    var lfw = jk && jkType(j) === 'lf' ? j.people.filter(function (w) { return jkLfWait(j, w); }).length : 0;
    if (lfw) { flags.push({ text: 'Buah gugur belum ditimbang: ' + lfw + ' orang (isi dalam ' + LF_LATE + ' hari)', bad: false }); tg = null; }
    if (tg && j.people.length) {
      // Bags not filled in: no below-target flag (an empty box is not 0 bags).
      if (isBagTarget(j)) { actual = gangBags(j); unit = 'beg'; }
      else if (tg.unit === (task(j.task) || {}).unit && k === 'qty') { actual = r2(qty); unit = tg.unit; }
      if (actual != null && actual < tg.total - 0.005) flags.push({ text: 'Bawah sasaran · below target: ' + actual + ' / ' + tg.total + ' ' + unit + ' (' + j.people.length + ' × ' + tg.per + ')', bad: true });
    }
    // v1.41: each person against his own target (shown, not a stop).
    if (tg && (k === 'qty')) j.people.forEach(function (w) {
      var mine = tg.unit === 'bag' && isBagJob(j) ? String(pbags(j)[w] == null ? '' : pbags(j)[w]).trim() : (tg.unit === (task(j.task) || {}).unit ? String(r2((draft.lines[w] || []).reduce(function (a, l) { return a + num(l.qty); }, 0))) : '');
      if (mine !== '' && num(mine) > 0 && num(mine) < tg.per - 0.005) flags.push({ w: w, text: person(w) + ' ' + num(mine) + ' ' + (tg.unit === 'bag' ? 'beg' : tg.unit) + EA.t(' (sasaran ', ' (target ') + tg.per + ')', bad: false });
    });
    var hours = 0; if (isOp(j)) j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) { hours += hoursOf(l); }); });
    return { qty: r2(qty), bunches: bunches, byLot: byLot, flags: flags, planHa: r2(planHa), target: tg, actual: actual, tunit: unit, hours: r2(hours), bags: isBagJob(j) ? gangBags(j) : null };
  }

  // ---------- the screen ----------
  // ---------- v1.92 Rupa Baru (Brief_Rupa_Baru, signed by Yu Chen 24 Nov 2026) ----------
  // The screen agreed in the sample (CADANGAN, 23–24 Nov): the jobs as one list, one job open at a time, each marked
  // LENGKAP ✓ when done; on a per-man job one man open at a time — the men already keyed fold to one line
  // ("1-13 · 101 tandan ✓"), the rest read BELUM DIISI ›; SETERUSNYA › (or Enter) goes to the next man, who starts on
  // the lot of the man before him; "Petak habis dituai?" once per lot, its answers filling the job's SIAP / BELUM SIAP.
  // Only the screen is new. Every button writes the same draft through the same handlers (wireJobs), and SIMPAN,
  // the checks and the records are the ones the old screen uses. Jobs the sample did not redraw (CPS by lot, a day
  // job over several lots) open with the old card inside, so nothing is lost.
  function rbOn() { return !jk && !!(EA.rupaBaru && EA.rupaBaru()); }   // 1.123: the clerk's Jadual Kerja keeps the old look's rules
  // The big estate heading is folded away on the new Kerja (the thin green line says where you are), as in the sample;
  // the sending line with HANTAR stays. Back on any other screen the heading returns.
  function rbRoom(on) { try { document.body.classList.toggle('rb-room', !!on); } catch (e) {} }
  window.addEventListener('hashchange', function () { if (location.hash.indexOf('field-harvest/work') < 0) rbRoom(false); });
  var rbMan = {}, rbFocus = '', rbSeeLot = '';
  function rbKey() { return 'fh.rbJob.' + (chit ? chit.chit : ''); }
  function rbType(j) {
    if (j.jt) return 'jt';                               // v1.113 Jentera: every machine in one job
    var k = kind(j.task, j.block);
    if (j.task === 'ITF') return 'col';                  // v1.95 Traktor & pemuat (Brief_Tuai_Kutip_Rupa_Baru)
    if (j.task === 'LFF' && rbColOf(j)) return 'colx';   // the loader closes with the tractor, inside its card
    if (k === 'ticket') return 'ticket';
    if (j.task === 'MAN' && rbMan0(j)) return 'man';     // v1.94 Membaja (Brief_Membaja_Rupa_Baru)
    if (isHa(j)) return 'old';
    if (isOp(j)) return 'op';
    if (k === 'day') return j.lots.length > 1 && EA.lists.MACHINE_JOBS.indexOf(j.task) < 0 ? 'old' : 'day';
    if (k === 'bunches') return 'harv';
    return j.lots.length > 1 ? 'harv' : 'num';     // a qty job over several lots goes man by man, like harvesting
  }
  function rbHarvest(j) { return rbOn() && kind(j.task, j.block) === 'bunches'; }
  function rbDefaults(jobs) {
    var ch = false, dayJobs = {};
    // 1.121 Dua kerja (YC Lee 5 Dec 7:36 am): a man on two day jobs gets ½ in each, for the record
    jobs.forEach(function (j) { if (rbType(j) === 'day') j.people.forEach(function (w) { var r = realId(w); dayJobs[r] = (dayJobs[r] || 0) + 1; }); });
    jobs.forEach(function (j) {
      if (rbType(j) !== 'day') return;
      j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) { if (String(l.qty == null ? '' : l.qty) === '' && !zeroWhy(w)) { l.qty = dayJobs[realId(w)] > 1 ? '0.5' : '1'; ch = true; } }); });
    });
    if (ch) keepDraft();
  }
  function rbManDone(j, w) {
    if (rbType(j) === 'man') return num(pbags(j)[w]) > 0;
    var k = kind(j.task, j.block), ls = draft.lines[w] || [];
    if (isOp(j)) return ls.length > 0 && ls.every(function (l) { return hoursOf(l) > 0; });
    if (k === 'day') return ls.length > 0 && ls.every(function (l) { return !!l.qty; });
    return answered(w, k) && (j.lots.length < 2 || ls.every(function (l) { return !!l.lot || !(num(k === 'bunches' ? l.bunches : l.qty) > 0); }));
  }
  function rbFilled(j) {
    var t = rbType(j);
    if (t === 'jt') return jtAllOk();
    if (t === 'colx') { var cj = rbColOf(j); return cj ? rbFilled(cj) : true; }
    if (problems(t === 'col' ? [j].concat(rbColPartners(j)) : [j]).length) return false;
    if (t === 'col') return rbAllKeyed(j) && rbColAnswered(j);
    return t === 'ticket' || auto(j) || j.people.every(function (w) { return rbManDone(j, w); });
  }
  // v1.99 Satu kerja satu skrin: the list shows when no job is open; a job opens only when it is tapped (or follows SIAP).
  function rbOpenJob(jobs) {
    var k = EA.local.get(rbKey(), null);
    return k && jobs.some(function (j) { return j.key === k; }) ? k : '';
  }
  function rbUnit(j) { return kind(j.task, j.block) === 'bunches' ? EA.t('tandan', 'bunches') : unitLabel(j.task, j.block); }
  function rbVal(j, l) { return kind(j.task, j.block) === 'bunches' ? l.bunches : l.qty; }
  function rbSumLine(j, w) {
    var ls = (draft.lines[w] || []).filter(function (l) { return String(rbVal(j, l) || '') !== ''; });
    if (!ls.length && zeroWhy(w)) return '0 · ' + esc(zeroWhy(w));
    return ls.map(function (l) { return (l.lot ? esc(l.lot) + ' · ' : '') + '<b>' + esc(rbVal(j, l)) + '</b>'; }).join(' + ') + ' ' + esc(rbUnit(j));
  }
  // v1.101 Pilih petak (Brief_Rupa_Baru 1.2 §3b; Yu Chen, 25 Nov 2026: "Too many lots it show smaller screen",
  // "Can lot already taken hide or the cursor straight to new lot", "No button for remove or redo if wrong select";
  // sharing a lot is "seldom"; sample "E-Book Pilih Petak" v2, "Ok"). Lots 5 a row that never shrink. Once a man has a
  // lot it folds to one line with TUKAR PETAK. The list shows only lots nobody has yet; the others wait behind
  // KONGSI PETAK. The man after gets the next empty lot (rbNextMan).
  var rbGrid = {}, rbShare = {};
  function rbLotCount(j, w, i) {
    var count = {}; j.lots.forEach(function (n) { count[n] = 0; });
    j.people.forEach(function (ww) { (draft.lines[ww] || []).forEach(function (ll, ii) { if ((ww !== w || ii !== i) && ll.lot && count[ll.lot] !== undefined) count[ll.lot]++; }); });
    return count;
  }
  function rbLotBtns(j, w, i) {
    if (j.lots.length < 2) return '';
    var l = (draft.lines[w] || [])[i] || {}, k = j.key + '|' + w + '|' + i, count = rbLotCount(j, w, i);
    var palms = function (n) { var lo = EA.lists.lot(ctx.estate, n); return lo && lo.palms ? lo.palms + ' pk' : ''; };
    if (l.lot && rbGrid[k] !== l.lot) {
      return '<div class="rb-picked"><b>' + esc(l.lot) + '</b><span class="rb-s">' + [palms(l.lot), count[l.lot] ? count[l.lot] + EA.t(' org lain', ' others') : ''].filter(Boolean).join(' · ') + '</span>' +
        '<button type="button" data-rbtukar="' + esc(k) + '">' + EA.t('TUKAR PETAK', 'CHANGE LOT') + '</button></div>';
    }
    var btn = function (n) {
      var c = count[n];
      return '<button type="button" data-w="' + esc(w) + '" data-i="' + i + '" data-pick-lot="' + esc(n) + '"' + (c ? ' data-taken' : '') + ' aria-pressed="' + (l.lot === n) + '">' + esc(n) +
        (palms(n) ? '<span class="rb-s">' + palms(n) + '</span>' : '') + '<span class="rb-s">' + (c ? '<b>' + c + ' org</b>' : EA.t('kosong', 'nobody')) + '</span></button>';
    };
    var free = j.lots.filter(function (n) { return !count[n] || l.lot === n; }), used = j.lots.filter(function (n) { return count[n] && l.lot !== n; });
    if (!free.length) { free = used; used = []; }
    return '<p class="hint rb-lead"><b>' + EA.t('Pilih petak', 'Pick the lot') + '</b>' + (used.length ? ' · ' + EA.t('belum ada orang', 'nobody on it yet') : '') + '</p>' +
      '<div class="rb-lots rb-grid5">' + free.map(btn).join('') + '</div>' +
      (used.length ? (rbShare[k] ? '<p class="hint rb-lead"><b>' + EA.t('Kongsi petak', 'Share a lot') + '</b> · ' + EA.t('sudah ada orang', 'already has someone') + '</p><div class="rb-lots rb-grid5">' + used.map(btn).join('') + '</div>'
        : '<button type="button" class="rb-share" data-rbshare="' + esc(k) + '">' + EA.t('KONGSI PETAK', 'SHARE A LOT') + ' · ' + used.length + EA.t(' petak sudah ada orang', ' lots already have someone') + '</button>') : '');
  }
  function rbManList(j) {
    var k = kind(j.task, j.block), unit = rbUnit(j), f = k === 'bunches' ? 'bunches' : 'qty';
    var done = j.people.filter(function (w) { return rbManDone(j, w); }).length;
    var tot = j.people.reduce(function (a, w) { return a + (draft.lines[w] || []).reduce(function (b, l) { return b + num(rbVal(j, l)); }, 0); }, 0);
    var open = rbMan[j.key];
    if (open === undefined || j.people.indexOf(open) < 0) open = rbMan[j.key] = j.people.find(function (w) { return !rbManDone(j, w); }) || '';
    var h = '<p class="rb-prog"><b>' + done + EA.t(' daripada ', ' of ') + j.people.length + EA.t(' orang diisi · ', ' people keyed · ') + (Math.round(tot * 100) / 100) + ' ' + esc(unit) + '</b></p>';
    h += j.people.map(function (w) {
      if (w !== open) {
        var ok = rbManDone(j, w);
        return '<button type="button" class="rb-row" data-rbman="' + esc(j.key) + '|' + esc(w) + '"><b>' + esc(person(w)) + '</b>' +
          (ok ? '<span>' + rbSumLine(j, w) + ' <i class="rb-ok">✓</i></span>' : '<span class="rb-chip w">' + EA.t('BELUM DIISI ›', 'NOT KEYED ›') + '</span>') + '</button>';
      }
      var ls = draft.lines[w] || [];
      return '<div class="rb-open" data-rbopen="' + esc(j.key) + '"><b class="rb-name">' + esc(person(w)) + '</b>' +
        ls.map(function (l, i) {
          return (i > 0 ? '<div class="rb-second"><span>' + EA.t('Petak kedua', 'Second lot') + '</span><button type="button" class="rb-delbtn" data-w="' + esc(w) + '" data-del="' + i + '">' + EA.t('× BUANG PETAK INI', '× REMOVE THIS LOT') + '</button></div>' : '') +
            rbLotBtns(j, w, i) +
            '<div class="rb-box"><input inputmode="numeric" data-f="' + f + '" data-w="' + esc(w) + '" data-i="' + i + '" data-rbin="' + esc(j.key) + '" value="' + esc(rbVal(j, l) || '') + '" aria-label="' + esc(unit + ' ' + person(w)) + '"> ' + esc(unit) +
            (i === ls.length - 1 ? '<button type="button" class="rb-next" data-rbnext="' + esc(j.key) + '|' + esc(w) + '">' + EA.t('SETERUSNYA ›', 'NEXT ›') + '</button>' : '') + '</div>';
        }).join('') + bagBox(j, w) +
        '<div class="rb-b2">' + (j.lots.length > 1 ? '<button type="button" data-w="' + esc(w) + '" data-add="1">' + EA.t('+ PETAK LAIN', '+ ANOTHER LOT') + '</button>' : '') +
        ((draft.lines[w] || []).some(function (l) { return l.lot || l.bunches || l.qty; }) ? '<button type="button" class="rb-red" data-rbclear="' + esc(j.key) + '|' + esc(w) + '">' + EA.t('KOSONGKAN', 'CLEAR') + '</button>' : '') +
        (askable(j) && !isK2Id(w) ? '<button type="button" data-awayw="' + esc(w) + '" data-awayj="' + esc(j.key) + '">' + EA.t('TIDAK HADIR / TIADA KERJA', 'ABSENT / NO WORK') + '</button>' : '') + '</div></div>';
    }).join('');
    return h;
  }
  function rbStatus(j) {
    var st = draft.status[j.key] || { done: '', reason: '' };
    return '<div class="rb-lst"><div class="rb-top"><b>' + EA.t('Kerja ini', 'This job') + '</b><span class="seg">' +
      '<button type="button" data-st="' + j.key + '" data-v="Y" aria-pressed="' + (st.done === 'Y') + '">' + EA.t('SIAP', 'DONE') + '</button>' +
      '<button type="button" data-st="' + j.key + '" data-v="N" aria-pressed="' + (st.done === 'N') + '">' + EA.t('BELUM', 'NOT YET') + '</button></span></div>' +
      '<div class="field" data-reasonbox="' + j.key + '"' + (st.done === 'N' ? '' : ' hidden') + '><textarea class="text-input" rows="2" data-reason="' + j.key + '" placeholder="' + EA.t('sebab dan tindakan', 'why, and what will be done') + '">' + esc(st.reason || '') + '</textarea></div></div>';
  }
  function rbBody(j) {
    if (rbType(j) === 'man') return rbManBody(j);
    var t = rbType(j), mand = j.mandors && j.mandors.length ? '<p class="hint">' + EA.t('Mandor ', 'Mandor ') + j.mandors.map(person).map(esc).join(', ') + EA.t(' · ikut kumpulan, tiada angka', ' · goes by the gang, no number') + '</p>' : '';
    if (t === 'old') return jobCard(j);
    var dose = j.task === 'MAN' ? '<div class="wline"><label class="inline-label">' + EA.t('Dos baja (kg sepokok) ', 'Dose (kg per palm) ') + '<input class="qty" inputmode="decimal" data-dose="' + j.key + '" value="' + esc((draft.dose || {})[j.key] || '') + '"></label></div>' : '';
    if (t === 'col') return rbColBody(j);
    if (t === 'jt') return jtBody();
    if (t === 'harv') return mand + dose + rbManList(j) + (kind(j.task, j.block) === 'bunches' ? rbLotsHtml(j) : rbStatus(j));
    // v1.120: a loader with no tractor on the chit (Sugut, Herman 3 Dec) is still asked SIAP / BELUM, as in the old look;
    // without the buttons the step asked for an answer that could not be given, so Kerja and Tutup hari were stuck.
    if (t === 'ticket') return '<p class="hint"><b>' + EA.t('Tiada apa untuk diisi.', 'Nothing to key.') + '</b> ' + EA.t('Dibayar ikut tan pada tiket kilang.', 'Paid by the tonnes on the mill ticket.') + '</p>' +
      j.people.map(function (w) { return '<div class="rb-row"><b>' + esc(person(w)) + '</b><span class="rb-chip">' + EA.t('IKUT TIKET', 'BY TICKET') + '</span></div>'; }).join('') + rbStatus(j);
    if (t === 'op') return '<p class="hint">' + EA.t('Isi jam meter mula dan tamat.', 'Key the hour meter at start and end.') + '</p>' + j.people.map(function (w) {
      return (draft.lines[w] || []).map(function (l, i) {
        return '<div class="rb-row rb-wrap"><b>' + esc(person(w)) + '</b><span class="rb-inl"><input inputmode="decimal" data-w="' + esc(w) + '" data-i="' + i + '" data-f="ms" value="' + esc(l.ms || '') + '" placeholder="' + EA.t('mula', 'start') + '"> ' +
          '<input inputmode="decimal" data-w="' + esc(w) + '" data-i="' + i + '" data-f="me" value="' + esc(l.me || '') + '" placeholder="' + EA.t('tamat', 'end') + '"> <b data-hrs="' + esc(w) + '|' + i + '"></b></span></div>';
      }).join('');
    }).join('') + rbStatus(j);
    if (t === 'day') return '<p class="hint"><b>' + EA.t('1 hari.', '1 day.') + '</b> ' + EA.t('Tekan ½ untuk separuh hari sahaja.', 'Tap ½ for half a day only.') + '</p>' + j.people.map(function (w) {
      return (draft.lines[w] || []).map(function (l, i) {
        return '<div class="rb-row"><b>' + esc(person(w)) + '</b><span class="seg"><button type="button" data-w="' + esc(w) + '" data-i="' + i + '" data-day="1" aria-pressed="' + (l.qty === '1') + '">1</button>' +
          '<button type="button" data-w="' + esc(w) + '" data-i="' + i + '" data-day="0.5" aria-pressed="' + (l.qty === '0.5') + '">½</button></span></div>';
      }).join('');
    }).join('') + rbStatus(j);
    // one lot, one number a man (loose fruit, manuring…)
    var sum = j.people.reduce(function (a, w) { return a + (draft.lines[w] || []).reduce(function (b, l) { return b + num(l.qty); }, 0); }, 0);
    return mand + dose + '<p class="rb-prog"><b>' + EA.t('Jumlah: ', 'Total: ') + (Math.round(sum * 100) / 100) + ' ' + esc(rbUnit(j)) + '</b> · ' + EA.t('seorang satu angka', 'one number a man') + '</p>' +
      j.people.map(function (w) {
        return (draft.lines[w] || []).map(function (l, i) {
          return '<div class="rb-row rb-wrap"><b>' + esc(person(w)) + '</b><span class="rb-inl"><input inputmode="decimal" data-f="qty" data-w="' + esc(w) + '" data-i="' + i + '" data-rbin="' + esc(j.key) + '" value="' + esc(l.qty || '') + '"> ' + esc(rbUnit(j)) + '</span>' +
            (askable(j) && !isK2Id(w) ? '<button type="button" class="link-btn" data-awayw="' + esc(w) + '" data-awayj="' + esc(j.key) + '">' + EA.t('tidak hadir', 'absent') + '</button>' : '') + bagBox(j, w) + '</div>';
        }).join('');
      }).join('') + rbStatus(j);
  }
  function rbLeft(j) {
    var t = rbType(j);
    if (t === 'jt') { var js = jtJobs(); return js.filter(jtOk).length + '/' + js.length + EA.t(' jentera diisi', ' machines keyed'); }
    if (t === 'op') return EA.t('meter belum diisi', 'meter not keyed');
    if (t === 'col') return !rbAllKeyed(j) ? EA.t('pemandu belum diisi', 'driver not keyed') : !rbColReady(j) ? EA.t('tunggu penuai', 'waiting for the harvesters') : EA.t('petak habis dikutip?', 'lots collected?');
    var left = j.people.filter(function (w) { return !rbManDone(j, w); }).length;
    if (t === 'man') { var ml = progLots(j).filter(function (l) { return !(rbMl(j)[l] || {}).v; }).length; if (ml) return ml + EA.t(' petak belum dijawab', ' lots to answer'); if (left) return (j.people.length - left) + '/' + j.people.length + EA.t(' diisi', ' keyed'); }
    if ((t === 'harv' || t === 'num') && left) return (j.people.length - left) + '/' + j.people.length + EA.t(' diisi', ' keyed');
    var st = draft.status[j.key] || {};
    if (!left && !st.done) return EA.t(kind(j.task, j.block) === 'bunches' ? 'petak habis?' : 'SIAP / BELUM?', kind(j.task, j.block) === 'bunches' ? 'lots done?' : 'DONE / NOT YET?');
    return EA.t('belum siap', 'not done');   // 1.117 (item 6): a job is SIAP or not; "lengkap" is no longer used
  }
  // 1.116 (YC Lee, 30 Nov 2026 8:57 pm, "i agree with the 6"; sample "Sampel 6 Pembaikan" items 4 and 6): the bar above SIAP
  // says what to press next, in the staff's words, instead of "Belum lengkap: belum lengkap". rbLeft stays the short chip.
  function rbNext(j) {
    var t = rbType(j), L = function (bm, en) { return EA.t('Langkah: ' + bm, 'Next: ' + en); };
    if (t === 'jt') { var js = jtJobs(), n = js.filter(function (x) { return !jtOk(x); }).length; return L('isi ' + n + ' jentera lagi, satu demi satu', 'key ' + n + ' more machines, one at a time'); }
    if (t === 'op') return L('isi meter mula dan tamat', 'key the meter start and end');
    if (t === 'col') return !rbAllKeyed(j) ? L('isi hari pemandu', 'key the driver\'s day') : !rbColReady(j) ? L('siapkan Menuai dahulu', 'finish Harvesting first') : L('buah habis ke ramp? Tekan SEMUA HABIS, atau jawab setiap petak', 'fruit all to the ramp? Tap ALL DONE, or answer each lot');
    if (t === 'man') {
      var ml = rbMl(j), un = progLots(j).filter(function (l) { return !(ml[l] || {}).v; }).length;
      if (un) return L('jawab ' + un + ' petak lagi' + (un > 1 ? ' (atau SEMUA HABIS)' : ''), 'answer ' + un + ' more lots' + (un > 1 ? ' (or ALL DONE)' : ''));
      var mp = rbManProblems(j).filter(function (x) { return !/tidak sama dengan beg petak/.test(x[0]); });
      if (mp.length) return L(mp[0][0].replace(/^Membaja Blk [^:]+: /, ''), mp[0][1]);
      var nk = j.people.filter(function (w) { return !(num(pbags(j)[w]) > 0); }).length;
      if (nk) return L('tekan BAHAGI SAMA, atau isi beg setiap orang (' + nk + ' orang lagi)', 'tap SPLIT EVENLY, or key each man\'s bags (' + nk + ' more)');
      var m = rbManInfo(j), mt = j.people.reduce(function (a, w) { return a + num(pbags(j)[w]); }, 0);
      if (mt !== m.used) return L('beg orang ' + mt + ', beg petak ' + m.used + ' · ' + (mt < m.used ? 'baki ' + (m.used - mt) : 'lebih ' + (mt - m.used)), 'men\'s bags ' + mt + ', lots\' bags ' + m.used);
    }
    if (auto(j)) {
      var pg = draft.prog[j.key] || {}, un2 = progLots(j).filter(function (l) { return String(pg[l] == null ? '' : pg[l]) === ''; }).length;
      if (un2) return L('jawab ' + un2 + ' petak: HABIS atau BELUM', 'answer ' + un2 + ' lots: DONE or NOT YET');
      var d = chosenLots(j), wh = who(j), none = j.people.filter(function (w) { return !d.some(function (l) { return (wh[w] || []).indexOf(l) >= 0; }); }).length;
      if (none) return L('tekan SAMA SEMUA PETAK, atau petak setiap orang (' + none + ' orang lagi)', 'tap SAME FOR ALL, or each person\'s lots (' + none + ' more)');
    }
    var left = j.people.filter(function (w) { return !rbManDone(j, w); }).length;
    if ((t === 'harv' || t === 'num') && left) return L('isi ' + left + ' orang lagi', 'key ' + left + ' more people');
    var st = draft.status[j.key] || {};
    if (!st.done && kind(j.task, j.block) !== 'bunches' && !rbHarvest(j)) return L('kerja ini SIAP atau BELUM?', 'is this job DONE or NOT YET?');
    var pr = problems([j]);
    if (pr.length) return L(pr[0][0].replace(/^[^:]{1,40}: /, ''), pr[0][1]);
    if (!st.done) return kind(j.task, j.block) === 'bunches' ? L('petak habis dituai? Tekan SEMUA HABIS, atau jawab setiap petak', 'lots finished? Tap ALL DONE, or answer each lot') : L('kerja ini SIAP atau BELUM?', 'is this job DONE or NOT YET?');
    if (st.done === 'N' && !String(st.reason || '').trim()) return L('tulis sebab kerja belum siap', 'write why the job is not done');
    return L('semak, kemudian tekan SIAP', 'check, then tap DONE');
  }
  // ---------- v1.99 Satu kerja satu skrin (Brief_Rupa_Baru 1.1 §3a; Yu Chen, 24 Nov 2026: "any where to completed one
  // task by task ? or better option that is no confuse?"; sample "E-Book Kerja Satu Demi Satu" v2, "ok") ----------
  // Kerja opens on the list of the day's jobs. A job tapped fills the screen alone, the finished jobs as ticked lines on
  // top ("i need those completed task show at top like the practice"). SIAP · KERJA SETERUSNYA ticks it and opens the
  // next; a tick holds only while the job is still complete. The tractor and loader wait for the harvest. SIMPAN opens
  // on the list when every job is ticked. The day is still saved once, as one record; nothing in the record changes.
  function rbVis(all) {   // the loader is inside the tractor's card; v1.113: the machines are one job, JENTERA, where the first of them sits
    var out = [], jt = jtOn(), put = false;
    all.forEach(function (j) {
      if (jt && j.mach) { if (!put && jtMach(j)) { out.push(JT); put = true; } return; }
      if (rbType(j) !== 'colx') out.push(j);
    });
    return out;
  }
  function rbTicked(j) { return !!(draft.rbTick && draft.rbTick[j.key]) && rbFilled(j); }
  function rbLocked(j) { return !j.jt && rbType(j) === 'col' && jobsOf(chit).some(function (x) { return kind(x.task, x.block) === 'bunches' && !rbFilled(x); }); }
  function rbJobName(j) { if (j.jt) return EA.t('Jentera', 'Machines'); return (rbType(j) === 'col' ? EA.t('Traktor & pemuat', 'Tractor & loader') : jobName(j.task)) + (j.block ? ' · Blok ' + j.block : ''); }
  function rbJobSub(j) {
    if (j.jt) { var js = jtJobs(); return js.length + EA.t(' jentera · dari buku log pemandu', ' machines · from the drivers\' log books'); }
    if (rbType(j) === 'col') return EA.t('Angkut BTS (ITF) + Muat BTS (LFF) · ditutup bersama', 'Tractor (ITF) + loader (LFF) · closed together') + (j.lots.length ? ' · ' + j.lots.length + EA.t(' petak', ' lots') : '');
    return j.people.length + EA.t(' orang', ' people') + (j.lots.length ? ' · ' + EA.t('Petak ', 'Lots ') + (j.lots.length > 3 ? j.lots[0] + EA.t(' hingga ', ' to ') + j.lots[j.lots.length - 1] : j.lots.join(', ')) : '') + (j.ask ? ' · ' + EA.t('minta lulus', 'needs approval') : '');
  }
  // One line of what a finished job came to.
  function rbSum(j) {
    if (j.jt) { var hs = jtJobs().reduce(function (a, x) { return a + jtTotal(x); }, 0); return jtJobs().length + EA.t(' jentera · ', ' machines · ') + r2(hs) + EA.t(' jam', ' hours'); }
    var t = rbType(j), st = draft.status[j.key] || {}, end = st.done === 'Y' ? EA.t('siap', 'done') : EA.t('belum siap', 'not done');
    if (t === 'col') { var ok = j.lots.filter(function (l) { return rbColState(j, l) === 'Y'; }), no = j.lots.filter(function (l) { return ok.indexOf(l) < 0; });
      return ok.length + '/' + j.lots.length + EA.t(' petak ke ramp', ' lots to the ramp') + (no.length ? ' · ' + no.join(', ') + EA.t(' belum', ' not yet') : ''); }
    if (kind(j.task, j.block) === 'bunches') { var hl = rbHl(j), nb = rbLotsOf(j).filter(function (l) { return (hl[l] || {}).v !== 'Y'; });
      return jobTotals(j).bunches + EA.t(' tandan · ', ' bunches · ') + (nb.length ? nb.join(', ') + EA.t(' belum habis', ' not finished') : EA.t('semua petak habis', 'every lot done')); }
    if (t === 'ticket') return j.people.length + EA.t(' orang · ikut tiket kilang', ' people · by the mill ticket');
    return j.people.length + EA.t(' orang · ', ' people · ') + end;
  }
  function rbStepRow(j, n, cls, small) {
    var tk = rbTicked(j), lk = !tk && rbLocked(j), full = rbFilled(j);
    return '<button type="button" class="rb-step' + (tk ? ' done' : '') + (cls ? ' ' + cls : '') + (small ? ' sm' : '') + '" data-rbj="' + esc(j.key) + '"' + (lk ? ' disabled' : '') + '><span class="rb-dot">' + (tk ? '✓' : n + 1) + '</span>' +
      '<span class="t"><b>' + (small ? (n + 1) + '. ' : '') + esc(rbJobName(j)) + '</b><span class="rb-s">' + esc(tk ? rbSum(j) : rbJobSub(j)) + '</span></span>' +
      '<span class="rb-chip' + (tk ? '' : ' w') + '">' + (tk ? EA.t('SIAP ✓', 'DONE ✓') : lk ? '🔒 ' + EA.t('selepas Menuai', 'after harvesting') : full ? EA.t('semak & SIAP', 'check & DONE') : esc(rbLeft(j))) + '</span></button>';
  }
  function rbJobs(all) {
    var jobs = rbVis(all), openK = rbOpenJob(jobs), nd = jobs.filter(rbTicked).length;
    if (!openK) {
      var nx = jobs.find(function (j) { return !rbTicked(j) && !rbLocked(j); });
      return '<p class="hint rb-lead"><b>' + nd + EA.t(' daripada ', ' of ') + jobs.length + EA.t(' kerja siap.', ' jobs done.') + '</b> ' + EA.t('Tekan kerja pertama yang belum bertanda.', 'Tap the first job not ticked.') + '</p>' +
        '<div class="rb-bar"><i style="width:' + (jobs.length ? Math.round(nd / jobs.length * 100) : 0) + '%"></i></div>' +
        '<div class="card rb-steps">' + jobs.map(function (j, n) { return rbStepRow(j, n, nx && nx.key === j.key ? 'next' : ''); }).join('') + '</div>';
    }
    var n = jobs.findIndex(function (j) { return j.key === openK; }), j = jobs[n], d = rbFilled(j);
    var top = jobs.map(function (x, i) { return x.key !== openK && rbTicked(x) ? rbStepRow(x, i, '', true) : ''; }).join('');
    return (top ? '<div class="card rb-steps rb-donetop">' + top + '</div>' : '') +
      '<div class="card rb-job on" data-rbjob="' + esc(j.key) + '"><div class="rb-jh"><span class="t"><b>' + (n + 1) + '. ' + esc(rbJobName(j)) + '</b><span class="rb-s">' + esc(rbJobSub(j)) + ' · ' + EA.t('kerja ', 'job ') + (n + 1) + '/' + jobs.length + '</span></span>' +
      '<span class="rb-chip' + (d ? '' : ' w') + '">' + (d ? EA.t('SIAP ✓', 'DONE ✓') : esc(rbLeft(j))) + '</span></div><div class="rb-jb">' + rbBody(j) + '</div></div>';
  }
  // ---------- v1.94 Membaja in the new look (Brief_Membaja_Rupa_Baru, signed by Yu Chen 24 Nov 2026) ----------
  // ① each lot HABIS / BELUM with the bags used (HABIS fills what the lot needed; more than 10% off asks why);
  // ② the bags of each man, with BAHAGI SAMA; bawa · guna · pulang. The answers fill the same draft the old screen
  // fills (prog, lotwhy, who, pbags, dose), so the checks, SIMPAN and the work records are the old ones; the bags per lot
  // and the bags back go to FH_MATERIAL. The dose is the programme's (or the Owner's approved change), never typed.
  var RB_MWHY_N = [['hujan', 'Hujan', 'Rain'], ['orang', 'Kurang orang', 'Short of men'], ['baja', 'Baja tak cukup', 'Not enough fertiliser'], ['lain', 'Lain-lain', 'Other']];
  var RB_MWHY_K = [['pokok', 'Pokok mati / kosong', 'Dead or missing palms'], ['air', 'Kawasan berair', 'Waterlogged'], ['baja', 'Baja tak cukup', 'Not enough fertiliser'], ['lain', 'Lain-lain', 'Other']];
  var RB_MWHY_L = [['lebih', 'Pokok lebih dari senarai', 'More palms than listed'], ['beg', 'Beg tak penuh', 'Bags not full'], ['tumpah', 'Tumpah', 'Spilt'], ['lain', 'Lain-lain', 'Other']];
  var RB_PWHY = [['rosak', 'Rosak', 'Damaged'], ['tumpah', 'Tumpah', 'Spilt'], ['ladang', 'Tinggal di ladang', 'Left in the field'], ['lain', 'Lain-lain', 'Other']];
  function rbMan0(j) { return !!(EA.fh.manPlan && chit && EA.fh.manPlan(ctx.estate, j.block, chit.date)); }
  function rbMl(j) { draft.mlot = draft.mlot || {}; return (draft.mlot[j.key] = draft.mlot[j.key] || {}); }
  function rbMp(j) { draft.mpul = draft.mpul || {}; return (draft.mpul[j.key] = draft.mpul[j.key] || {}); }
  function rbManInfo(j) {
    var mp = EA.fh.manPlan(ctx.estate, j.block, chit.date), ap = EA.fh.manApproved ? EA.fh.manApproved(ctx.estate, chit.chit, j.block) : null;
    var dose = ap ? Number(ap.dose) : mp.dose, fert = ap ? ap.fert : mp.fert, need = {}, sum = 0;
    progLots(j).forEach(function (l) { need[l] = EA.fh.manBags(ctx.estate, l, dose, mp.bagKg); sum += need[l]; });
    var cj = (chit.jobs || []).find(function (x) { return x.task === 'MAN' && String(x.block) === String(j.block) && x.mat; });
    var used = progLots(j).reduce(function (a, l) { var x = rbMl(j)[l]; return a + (x && x.v ? num(x.used) : 0); }, 0);
    return { fert: fert, dose: dose, kg: mp.bagKg, need: need, bawa: cj ? Number(cj.mat.bawa) || sum : sum, used: used, approved: !!ap };
  }
  function rbOff(need, used) { return used < need * 0.9 ? 'kurang' : used > need * 1.1 ? 'lebih' : ''; }
  function rbWhyName(list, k) { var x = list.find(function (y) { return y[0] === k; }); return x ? x[1] : ''; }
  // The lots' answers written into the old screen's own fields.
  function rbManSync(j) {
    var m = rbManInfo(j), ml = rbMl(j), p = draft.prog[j.key] = draft.prog[j.key] || {}, lw = lotWhy(j), nextDay = (function () { var d = new Date(chit.date + 'T00:00:00'); d.setDate(d.getDate() + 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
    progLots(j).forEach(function (l) {
      var x = ml[l] || {};
      if (x.v === 'Y') { p[l] = '100'; delete lw[l]; }
      else if (x.v === 'N') { p[l] = '0'; lw[l] = { why: 'other', note: 'Belum habis' + (x.why ? ': ' + rbWhyName(RB_MWHY_N, x.why).toLowerCase() : '') + ' · baki ' + Math.max(0, m.need[l] - num(x.used)) + ' beg', until: nextDay }; }
      else delete p[l];
    });
    draft.manual[j.key] = false;
    draft.who = draft.who || {}; draft.who[j.key] = allWho(j, draft);
    draft.dose = draft.dose || {}; draft.dose[j.key] = String(m.dose);
    shareOut(j); syncHaStatus(j);
  }
  function rbManProblems(j) {
    var m = rbManInfo(j), ml = rbMl(j), out = [], n = 'Membaja Blk ' + j.block;
    progLots(j).forEach(function (l) {
      var x = ml[l] || {};
      if (!x.v) { out.push([n + ': petak ' + l + ' HABIS atau BELUM?', 'Lot ' + l + ': done or not?']); return; }
      if (String(x.used == null ? '' : x.used) === '') { out.push([n + ': beg diguna di petak ' + l, 'Bags used on lot ' + l]); return; }
      if ((x.v === 'N' || rbOff(m.need[l], num(x.used))) && !x.why) out.push([n + ': petak ' + l + ' · pilih sebab', 'Lot ' + l + ': pick why']);
    });
    var mt = j.people.reduce(function (a, w) { return a + num(pbags(j)[w]); }, 0);
    if (!out.length && j.people.every(function (w) { return num(pbags(j)[w]) > 0; }) && mt !== m.used) out.push([n + ': beg orang (' + mt + ') tidak sama dengan beg petak (' + m.used + ')', 'The men\'s bags do not match the lots\' bags']);
    if (m.used > m.bawa) out.push([n + ': guna (' + m.used + ') lebih dari bawa (' + m.bawa + ') · semak', 'More used than taken']);
    var pv = rbMp(j);
    if (!out.length && m.bawa - m.used > 0 && (!pv.v || (pv.v === 'N' && !pv.why))) out.push([n + ': ' + (m.bawa - m.used) + ' beg pulang ke stor?', 'Bags back to the store?']);
    return out;
  }
  function rbManBody(j) {
    rbManSync(j);
    var m = rbManInfo(j), ml = rbMl(j), pv = rbMp(j), pul = m.bawa - m.used, allA = progLots(j).every(function (l) { return (ml[l] || {}).v; });
    var h = '<div class="man-prog' + (m.approved ? ' ok' : '') + '"><b>🔒 ' + esc(m.fert) + ' · ' + m.dose + EA.t(' kg sepokok', ' kg per palm') + ' · ' + EA.t('bawa ', 'taken ') + m.bawa + EA.t(' beg', ' bags') + '</b><span>' +
      (m.approved ? EA.t('Dos diluluskan Pemilik.', 'Dose approved by the Owner.') : EA.t('Ikut program. Berubah hanya dengan kelulusan Pemilik.', 'From the programme. Changes only with the Owner\'s approval.')) + '</span></div>';
    h += '<p class="rb-prog"><b>' + EA.t('① Petak habis dibaja?', '① Is the lot manured out?') + '</b> ' + EA.t('HABIS: beg diisi ikut keperluan, ubah jika lain.', 'DONE fills the bags the lot needed; change it if different.') + '</p>';
    // 1.116 (YC Lee, 30 Nov 2026 8:57 pm, "i agree with the 6"; sample "Sampel 6 Pembaikan" item 1): SEMUA HABIS, as Tuai and
    // Traktor have. It answers only the lots not yet answered; one may still be turned to BELUM after.
    var unA = progLots(j).filter(function (l) { return !(ml[l] || {}).v; });
    if (unA.length > 1) h += '<button type="button" class="rb-all" data-mallh="' + j.key + '">' + EA.t('SEMUA HABIS · ', 'ALL DONE · ') + unA.length + EA.t(' petak', ' lots') + '</button>';
    h += progLots(j).map(function (l) {
      var x = ml[l] || {}, lo = EA.lists.lot(ctx.estate, l), off = x.v === 'Y' && String(x.used == null ? '' : x.used) !== '' ? rbOff(m.need[l], num(x.used)) : '';
      var list = x.v === 'N' ? RB_MWHY_N : off === 'kurang' ? RB_MWHY_K : off === 'lebih' ? RB_MWHY_L : null;
      return '<div class="rb-lst"><div class="rb-top"><span><b>' + esc(l) + '</b> · ' + EA.t('perlu ', 'needs ') + m.need[l] + EA.t(' beg', ' bags') + '<small>' + (lo && lo.palms ? lo.palms + EA.t(' pokok × ', ' palms × ') + m.dose + ' kg' : '') + '</small></span><span class="seg">' +
        '<button type="button" data-ml="' + j.key + '|' + esc(l) + '|Y" aria-pressed="' + (x.v === 'Y') + '">' + EA.t('HABIS', 'DONE') + '</button><button type="button" data-ml="' + j.key + '|' + esc(l) + '|N" aria-pressed="' + (x.v === 'N') + '">' + EA.t('BELUM', 'NOT YET') + '</button></span></div>' +
        (x.v ? '<div class="rb-used">' + EA.t('Beg diguna ', 'Bags used ') + ui().stepper('<input inputmode="numeric" data-mused="' + j.key + '|' + esc(l) + '" value="' + esc(x.used == null ? '' : x.used) + '">', 1) +
          (x.v === 'N' ? '<span class="rb-chip w">' + EA.t('baki ', 'left ') + Math.max(0, m.need[l] - num(x.used)) + EA.t(' beg · sambung esok', ' bags · tomorrow') + '</span>' : off ? '<span class="rb-chip w">' + (off === 'kurang' ? EA.t('dos kurang?', 'dose short?') : EA.t('dos lebih?', 'dose over?')) + '</span>' : String(x.used) !== '' ? '<span class="rb-chip">✓ ' + EA.t('dos betul', 'dose right') + '</span>' : '') + '</div>' : '') +
        (list ? '<div class="rb-why">' + list.map(function (y) { return '<button type="button" data-mwhy="' + j.key + '|' + esc(l) + '|' + y[0] + '" aria-pressed="' + (x.why === y[0]) + '">' + esc(EA.t(y[1], y[2])) + '</button>'; }).join('') + '</div>' : '') + '</div>';
    }).join('');
    var mt = j.people.reduce(function (a, w) { return a + num(pbags(j)[w]); }, 0);
    h += '<div class="rb-figs"><span><b>' + m.bawa + '</b>' + EA.t('bawa', 'taken') + '</span><span><b>' + m.used + '</b>' + EA.t('guna', 'used') + '</span><span class="' + (pul < 0 ? 'r' : '') + '"><b>' + pul + '</b>' + EA.t('pulang', 'back') + '</span></div>';
    if (pul < 0) h += '<p class="man-line r">' + EA.t('Guna lebih dari bawa. Semak.', 'More used than taken. Check.') + '</p>';
    if (allA && pul > 0) h += '<div class="rb-lst"><div class="rb-top"><b>' + pul + EA.t(' beg pulang ke stor?', ' bags back to the store?') + '</b><span class="seg"><button type="button" data-mpul="' + j.key + '|Y" aria-pressed="' + (pv.v === 'Y') + '">' + EA.t('YA', 'YES') + '</button><button type="button" data-mpul="' + j.key + '|N" aria-pressed="' + (pv.v === 'N') + '">' + EA.t('TIDAK', 'NO') + '</button></span></div>' +
      (pv.v === 'N' ? '<div class="rb-why">' + RB_PWHY.map(function (y) { return '<button type="button" data-mpulw="' + j.key + '|' + y[0] + '" aria-pressed="' + (pv.why === y[0]) + '">' + esc(EA.t(y[1], y[2])) + '</button>'; }).join('') + '</div>' : '') + '</div>';
    // ② the men
    var open = rbMan[j.key];
    if (open === undefined || j.people.indexOf(open) < 0) open = rbMan[j.key] = j.people.find(function (w) { return !(num(pbags(j)[w]) > 0); }) || '';
    // 1.115 (YC Lee, 30 Nov 2026 7:40 pm: "If I split even or certain workers can do more?"): both — BAHAGI SAMA, or each
    // man his own number. The line says how many of the lots' bags are still to give out, and the man open gets ISI BAKI.
    var rest = m.used - mt;
    // 1.116 (sample item 2): the men's bags open only once every lot is answered; before that the box would be filled and
    // then changed again by the lots.
    if (!allA) return h + '<p class="rb-prog" style="margin-top:12px"><b>' + EA.t('② Beg setiap orang', '② Bags of each man') + '</b></p>' +
      '<p class="rb-lockd">🔒 ' + EA.t('Jawab petak dahulu. Kemudian tekan BAHAGI SAMA, atau isi beg orang yang buat lebih.', 'Answer the lots first. Then SPLIT EVENLY, or key the bags of a man who did more.') + '</p>';
    h += '<p class="rb-prog" style="margin-top:12px"><b>' + EA.t('② Beg setiap orang', '② Bags of each man') + '</b> · ' + j.people.filter(function (w) { return num(pbags(j)[w]) > 0; }).length + EA.t(' daripada ', ' of ') + j.people.length + EA.t(' orang diisi · ', ' keyed · ') + mt + ' / ' + m.used + EA.t(' beg', ' bags') +
      (m.used ? (rest > 0 ? ' · <b class="warn-t">' + EA.t('baki ', 'left ') + rest + '</b>' : rest < 0 ? ' · <b class="bad-text">' + EA.t('lebih ', 'over ') + (-rest) + '</b>' : ' ✓') : '') + '</p>' +
      '<p class="hint">' + EA.t('Sama rata: BAHAGI SAMA. Ada yang buat lebih: isi beg orang itu.', 'Even: SPLIT EVENLY. Some did more: key that man\'s bags.') + '</p>' +
      (m.used ? '<button type="button" class="rb-even" data-meven="' + j.key + '">' + EA.t('BAHAGI SAMA · ', 'SPLIT EVENLY · ') + m.used + EA.t(' beg ÷ ', ' bags ÷ ') + j.people.length + EA.t(' orang', ' men') + '</button>' : '<p class="hint">' + EA.t('Jawab petak dahulu, kemudian BAHAGI SAMA atau isi seorang-seorang.', 'Answer the lots first, then SPLIT EVENLY or key each man.') + '</p>');
    h += j.people.map(function (w) {
      var v = pbags(j)[w] || '';
      if (w !== open) return '<button type="button" class="rb-row" data-rbman="' + esc(j.key) + '|' + esc(w) + '"><b>' + esc(person(w)) + '</b>' + (num(v) > 0 ? '<span><b>' + esc(v) + '</b> ' + EA.t('beg', 'bags') + ' <i class="rb-ok">✓</i></span>' : '<span class="rb-chip w">' + EA.t('BELUM DIISI ›', 'NOT KEYED ›') + '</span>') + '</button>';
      return '<div class="rb-open" data-rbopen="' + esc(j.key) + '"><b class="rb-name">' + esc(person(w)) + '</b><div class="rb-box">' + ui().stepper('<input inputmode="numeric" data-mbag="' + esc(j.key) + '|' + esc(w) + '" data-rbin="' + esc(j.key) + '" data-w="' + esc(w) + '" value="' + esc(v) + '">', 1) + ' ' + EA.t('beg', 'bags') +
        '<button type="button" class="rb-next" data-mnext="' + esc(j.key) + '|' + esc(w) + '">' + EA.t('SETERUSNYA ›', 'NEXT ›') + '</button></div>' +
        (rest + num(v) > 0 && num(v) !== rest + num(v) ? '<button type="button" class="rb-even" data-mrest="' + esc(j.key) + '|' + esc(w) + '">' + EA.t('ISI BAKI · ', 'FILL WHAT IS LEFT · ') + (rest + num(v)) + EA.t(' beg untuk ', ' bags for ') + esc(person(w)) + '</button>' : '') +
        ('<div class="rb-b2"><button type="button" data-awayw="' + esc(w) + '" data-awayj="' + esc(j.key) + '">' + EA.t('TIDAK HADIR / TIADA KERJA', 'ABSENT / NO WORK') + '</button></div>') + '</div>';
    }).join('');
    return h;
  }
  function rbManNext(j, w) {
    var i = j.people.indexOf(w), nxt = '';
    for (var n = 1; n <= j.people.length; n++) { var c = j.people[(i + n) % j.people.length]; if (c !== w && !(num(pbags(j)[c]) > 0)) { nxt = c; break; } }
    rbMan[j.key] = nxt; rbFocus = nxt ? j.key + '|' + nxt : '';
  }
  function rbManWire(jobs) {
    el.querySelectorAll('[data-rbtukar]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.rbtukar.split('|'), l = (draft.lines[x[1]] || [])[Number(x[2])] || {}; rbGrid[b.dataset.rbtukar] = l.lot || ''; delete rbShare[b.dataset.rbtukar]; render(el, ctx); };
    });
    el.querySelectorAll('[data-rbshare]').forEach(function (b) { b.onclick = function () { rbShare[b.dataset.rbshare] = 1; render(el, ctx); }; });
    el.querySelectorAll('[data-rbclear]').forEach(function (b) {
      b.onclick = function () {
        var x = b.dataset.rbclear.split('|'), ls = draft.lines[x[1]] || [];
        if (!ls.length) return;
        ls.splice(1); ls[0].lot = ''; ls[0].bunches = ''; ls[0].qty = ''; ls[0].bags = '';
        Object.keys(rbGrid).forEach(function (k) { if (k.indexOf(x[0] + '|' + x[1] + '|') === 0) delete rbGrid[k]; });
        rbFocus = ''; keepDraft(); render(el, ctx);
      };
    });
    var byKey = {}; jobs.forEach(function (j) { byKey[j.key] = j; });
    el.querySelectorAll('[data-ml]').forEach(function (b) {
      b.onclick = function () {
        var x = b.dataset.ml.split('|'), j = byKey[x[0]], ml = rbMl(j), m = rbManInfo(j);
        ml[x[1]] = { v: x[2], used: x[2] === 'Y' ? String(m.need[x[1]]) : '', why: '' };
        rbManSync(j); keepDraft(); rbRedraw();
      };
    });
    el.querySelectorAll('[data-mallh]').forEach(function (b) {
      b.onclick = function () {
        var j = byKey[b.dataset.mallh], ml = rbMl(j), m = rbManInfo(j), snap = rbSnap(), n = 0;
        progLots(j).forEach(function (l) { if (!(ml[l] || {}).v) { ml[l] = { v: 'Y', used: String(m.need[l]), why: '' }; n++; } });
        rbManSync(j); keepDraft(); rbRedraw(); rbUndo(snap, n + EA.t(' petak HABIS', ' lots DONE'));
      };
    });
    el.querySelectorAll('[data-mused]').forEach(function (inp) {
      inp.oninput = function () { var x = inp.dataset.mused.split('|'), j = byKey[x[0]]; rbMl(j)[x[1]].used = inp.value.replace(/\D/g, ''); rbManSync(j); keepDraft(); };
      inp.onchange = function () { rbRedraw(); };
    });
    el.querySelectorAll('[data-mwhy]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.mwhy.split('|'), j = byKey[x[0]]; rbMl(j)[x[1]].why = x[2]; rbManSync(j); keepDraft(); rbRedraw(); };
    });
    el.querySelectorAll('[data-mpul]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.mpul.split('|'), j = byKey[x[0]]; var pv = rbMp(j); pv.v = x[1]; pv.why = ''; keepDraft(); rbRedraw(); };
    });
    el.querySelectorAll('[data-mpulw]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.mpulw.split('|'), j = byKey[x[0]]; rbMp(j).why = x[1]; keepDraft(); rbRedraw(); };
    });
    el.querySelectorAll('[data-meven]').forEach(function (b) {
      b.onclick = function () {
        var j = byKey[b.dataset.meven], m = rbManInfo(j), n = j.people.length, per = Math.floor(m.used / n), rem = m.used - per * n, snap = rbSnap();
        j.people.forEach(function (w, i) { pbags(j)[w] = String(per + (i < rem ? 1 : 0)); });
        rbMan[j.key] = ''; keepDraft(); rbRedraw();
        rbUndo(snap, rem ? EA.t('Dibahagi: ', 'Split: ') + j.people.map(function (w) { return pbags(j)[w]; }).join(' + ') + EA.t(' beg', ' bags') : EA.t('Dibahagi sama: ' + per + ' beg seorang', 'Split evenly: ' + per + ' bags each'));
      };
    });
    el.querySelectorAll('[data-mrest]').forEach(function (b) {
      b.onclick = function () {
        var x = b.dataset.mrest.split('|'), j = byKey[x[0]], m = rbManInfo(j);
        var others = j.people.reduce(function (a, w) { return a + (w === x[1] ? 0 : num(pbags(j)[w])); }, 0);
        pbags(j)[x[1]] = String(Math.max(0, m.used - others)); keepDraft(); rbRedraw();
      };
    });
    el.querySelectorAll('[data-mbag]').forEach(function (inp) {
      inp.oninput = function () { var x = inp.dataset.mbag.split('|'), j = byKey[x[0]]; pbags(j)[x[1]] = inp.value.replace(/\D/g, ''); keepDraft(); refresh(jobs); };
      inp.onkeydown = function (e) { if (e.key !== 'Enter') return; e.preventDefault(); var x = inp.dataset.mbag.split('|'); rbManNext(byKey[x[0]], x[1]); rbRedraw(); };
    });
    el.querySelectorAll('[data-mnext]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.mnext.split('|'); rbManNext(byKey[x[0]], x[1]); rbRedraw(); };
    });
  }
  // FH_MATERIAL on SIMPAN: one "guna" row a lot, and one "pulang" row. A correction replaces the rows it saved before.
  function rbManSave(jobs, rec, old) {
    if (!rbOn()) return {};
    var out = {}, oldIds = (old && old.mids) || {};
    jobs.forEach(function (j) {
      if (rbType(j) !== 'man') return;
      var m = rbManInfo(j), ml = rbMl(j), pv = rbMp(j), o = oldIds[j.key] || {}, ids = out[j.key] = {};
      progLots(j).forEach(function (l) {
        var x = ml[l] || {}, off = x.v === 'Y' ? rbOff(m.need[l], num(x.used)) : '';
        var why = x.why ? rbWhyName(x.v === 'N' ? RB_MWHY_N : off === 'kurang' ? RB_MWHY_K : RB_MWHY_L, x.why) : '';
        ids[l] = EA.save('FH_MATERIAL', ROOM, ctx.estate, { date: rec.date, chit: rec.chit, kind: 'guna', task_code: 'MAN', block: j.block, lot: l, material: m.fert, dose: m.dose, bag_kg: m.kg,
          bags: num(x.used), done: x.v || '', reason: (off ? 'dos ' + off + ': ' : '') + why, note: 'perlu ' + m.need[l] + ' beg' }, o[l] || '').id;
      });
      var pul = Math.max(0, m.bawa - m.used);
      ids._pulang = EA.save('FH_MATERIAL', ROOM, ctx.estate, { date: rec.date, chit: rec.chit, kind: 'pulang', task_code: 'MAN', block: j.block, lot: '', material: m.fert, dose: m.dose, bag_kg: m.kg,
        bags: pv.v === 'N' ? 0 : pul, done: '', reason: pv.v === 'N' ? rbWhyName(RB_PWHY, pv.why) : '', note: 'bawa ' + m.bawa + ' · guna ' + m.used }, o._pulang || '').id;
    });
    return out;
  }
  function rbHl(j) { draft.hlot = draft.hlot || {}; return (draft.hlot[j.key] = draft.hlot[j.key] || {}); }
  var RB_WHY = [['besar', 'Petak besar', 'Big lot'], ['hujan', 'Hujan', 'Rain'], ['orang', 'Kurang orang', 'Short of men'], ['lain', 'Lain-lain', 'Other']];
  function rbLotsOf(j) {
    var used = [];
    j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) {
      var lot = l.lot || (j.lots.length === 1 ? j.lots[0] : '');
      if (lot && num(l.bunches) > 0 && used.indexOf(lot) < 0) used.push(lot);
    }); });
    return j.lots.filter(function (x) { return used.indexOf(x) >= 0; });
  }
  // The answers per lot become the job's SIAP / BELUM SIAP and its reason (the same fields the old screen fills).
  function rbSync(j) {
    if (!rbHarvest(j)) return;
    var lots = rbLotsOf(j), hl = rbHl(j);
    if (!Object.keys(hl).length) return;          // nothing answered here yet: an answer from the old screen stays as it is
    var st = draft.status[j.key] = draft.status[j.key] || { done: '', reason: '' };
    if (!lots.length || lots.some(function (l) { return !hl[l] || !hl[l].v || (hl[l].v === 'N' && !hl[l].why); })) { st.done = ''; st.reason = ''; return; }
    var not = lots.filter(function (l) { return hl[l].v === 'N'; });
    if (!not.length) { st.done = 'Y'; st.reason = ''; return; }
    st.done = 'N';
    st.reason = not.map(function (l) {
      var w = hl[l], why = (RB_WHY.find(function (x) { return x[0] === w.why; }) || ['', ''])[1];
      return 'Petak ' + l + ' belum habis' + (why ? ': ' + why.toLowerCase() : '') + (w.note ? ' (' + w.note + ')' : '') + ', sambung esok';
    }).join('; ');
  }
  // ---------- v1.96 Jubin (Yu Chen, 24 Nov 2026, sample "E-Book Kutip Pilihan Susun Atur": "a") ----------
  // The lot questions of Menuai and of Traktor & pemuat as tiles: one SEMUA HABIS button, then only the lot that is not
  // done is tapped, and its answer and reason are picked on the shared sheet. Nothing starts answered. Same draft
  // fields as 1.95 (hlot, clot), so the checks, SIMPAN and the records do not change.
  function rbTileLabel(c, col) {
    var W = col ? RB_CWHY : RB_WHY, w = W.find(function (x) { return x[0] === c.why; });
    var why = w ? (c.why === 'lain' && c.note ? c.note : EA.t(w[1], w[2])).toLowerCase() : EA.t('sebab?', 'why?');
    return c.v === 'Y' ? EA.t('HABIS ✓', 'DONE ✓') : c.v === 'N' ? EA.t('BELUM', 'NOT YET') + ' · ' + why + (col && num(c.got) > 0 ? ' · ' + num(c.got) + EA.t(' ke ramp', ' to ramp') : '') : c.v === 'X' ? EA.t('TIDAK PERGI', 'NOT GONE TO') + ' · ' + why : EA.t('belum dijawab', 'not answered');
  }
  function rbTiles(kind, j, lots, st, sub) {
    var any = lots.some(function (l) { return (st[l] || {}).v; });
    return '<button type="button" class="rb-all' + (any ? ' ghost' : '') + '" data-rball="' + kind + '|' + j.key + '">' + EA.t('SEMUA HABIS', 'ALL DONE') + ' · ' + lots.length + EA.t(' petak', ' lots') + '</button>' +
      '<div class="rb-tiles">' + lots.map(function (l) {
        var c = st[l] || {};
        return '<button type="button" class="rb-tile' + (c.v ? ' ' + (c.v === 'Y' ? 'y' : 'n') : '') + '" data-rbtile="' + kind + '|' + j.key + '|' + esc(l) + '"><b>' + esc(l) + '</b><span class="rb-s">' + sub(l) + '</span><i>' + esc(rbTileLabel(c, kind === 'c')) + '</i></button>';
      }).join('') + '</div>';
  }
  function rbLotSheet(kind, j, l) {
    var col = kind === 'c', st = col ? rbCl(j) : rbHl(j), c = st[l] = st[l] || {}, W = col ? RB_CWHY : RB_WHY;
    function keep() { if (col) { rbColLines(j); rbColSync(j); } else rbSync(j); keepDraft(); rbRedraw(); }
    var opts = [['Y', 'HABIS', 'DONE'], ['N', 'BELUM', 'NOT YET']].concat(col ? [['X', 'TIDAK PERGI', 'NOT GONE TO']] : []), part = col && c.v === 'N';
    function gotOk() { var tot = part ? rbLotBunches(l) : 0; return !(part && tot > 0 && num(c.got) >= tot); }   // all of it went: that is HABIS
    ui().openSheet('<h2 id="sheet-title">' + EA.t('Petak ', 'Lot ') + esc(l) + '</h2><p class="hint">' + (col ? rbLotBunches(l) + EA.t(' tandan di blok sebelum kutip', ' bunches in the block before collection') : EA.t('Petak habis dituai?', 'Is the lot harvested out?')) + '</p>' +
      '<div class="rb-sopts">' + opts.map(function (o) { return '<button type="button" data-sv="' + o[0] + '" aria-pressed="' + (c.v === o[0]) + '">' + EA.t(o[1], o[2]) + '</button>'; }).join('') + '</div>' +
      // 1.117 (YC Lee, 1 Dec 2026 5:19 pm: Ferezelly "cannot choose ... uncompleted lot. so either all the ffb go to ramp or
      // stay in the block"; 5:44 pm "ok" to build it in the new look): a lot not finished may still have sent part of its
      // fruit. Asked before the reason, so the reason still closes the sheet: that part goes to the ramp, the rest stays in
      // the block and comes back on tomorrow's chit.
      (part ? '<p class="hint" style="margin-top:12px"><b>' + EA.t('Berapa tandan sudah ke ramp?', 'How many bunches reached the ramp?') + '</b> ' + EA.t('Kosong jika tiada. Baki kekal di blok, keluar dalam chit esok.', 'Leave empty if none. The rest stays in the block, on tomorrow\'s chit.') + '</p>' +
        '<div class="rb-box">' + ui().stepper('<input inputmode="numeric" id="ls-got" value="' + esc(c.got || '') + '" aria-label="' + EA.t('Tandan ke ramp', 'Bunches to the ramp') + '">', 1) + ' ' + EA.t('daripada ', 'of ') + rbLotBunches(l) + EA.t(' tandan', ' bunches') + '</div>' +
        '<p class="hint rb-err" id="ls-gerr" hidden></p>' : '') +
      (c.v === 'N' || c.v === 'X' ? '<p class="hint"><b>' + EA.t('Sebab?', 'Why?') + '</b></p><div class="rb-why">' + W.map(function (x) { return '<button type="button" data-sw="' + x[0] + '" aria-pressed="' + (c.why === x[0]) + '">' + esc(EA.t(x[1], x[2])) + '</button>'; }).join('') + '</div>' +
        (c.why === 'lain' ? '<input class="text-input" id="ls-note" value="' + esc(c.note || '') + '" placeholder="' + EA.t('tulis sebab', 'write why') + '"><div class="actions"><button type="button" class="btn btn-ok" id="ls-ok">OK<small>Siap</small></button></div>' : '') : ''),
      function (s) {
        s.querySelectorAll('[data-sv]').forEach(function (b) { b.onclick = function () {
          c.v = b.dataset.sv; delete c.why; delete c.note; delete c.got; keep();
          if (c.v === 'Y') ui().closeSheet(); else rbLotSheet(kind, j, l);
        }; });
        s.querySelectorAll('[data-sw]').forEach(function (b) { b.onclick = function () {
          c.why = b.dataset.sw; if (c.why !== 'lain') delete c.note; keep();
          if (c.why === 'lain') { rbLotSheet(kind, j, l); var n = document.getElementById('ls-note'); if (n) n.focus(); } else if (!gotOk()) rbLotSheet(kind, j, l); else ui().closeSheet();
        }; });
        var note = s.querySelector('#ls-note'), okb = s.querySelector('#ls-ok');
        if (note) note.oninput = function () { c.note = note.value; if (col) rbColSync(j); else rbSync(j); keepDraft(); };
        var got = s.querySelector('#ls-got'), gerr = s.querySelector('#ls-gerr');
        if (got) got.oninput = function () { var v = String(got.value).replace(/\D/g, ''); if (v) c.got = v; else delete c.got; if (gerr) gerr.hidden = true; rbColSync(j); keepDraft(); };
        if (gerr && !gotOk()) { gerr.textContent = EA.t('Semua tandan ke ramp: tekan HABIS.', 'All the bunches reached the ramp: tap DONE.'); gerr.hidden = false; }
        if (okb) okb.onclick = function () { if (String(c.note || '').trim().length < 3) { note.focus(); return; } if (!gotOk()) { rbLotSheet(kind, j, l); return; } ui().closeSheet(); rbRedraw(); };
      });
  }
  function rbTileWire(byKey) {
    el.querySelectorAll('[data-rball]').forEach(function (b) {
      b.onclick = function () {
        var x = b.dataset.rball.split('|'), j = byKey[x[1]], col = x[0] === 'c', st = col ? rbCl(j) : rbHl(j), snap = rbSnap(), ls = col ? j.lots : rbLotsOf(j);
        ls.forEach(function (l) { st[l] = { v: 'Y' }; });
        if (col) { rbColLines(j); rbColSync(j); } else rbSync(j);
        keepDraft(); rbRedraw(); rbUndo(snap, ls.length + EA.t(' petak HABIS', ' lots DONE'));
      };
    });
    el.querySelectorAll('[data-rbtile]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.rbtile.split('|'); rbLotSheet(x[0], byKey[x[1]], x[2]); };
    });
  }
  // v1.95 (Yu Chen, 24 Nov 2026): asked once, at the end, after every harvester is keyed.
  function rbLotsKey(j) { return (rbAllKeyed(j) ? '1:' : '0:') + rbLotsOf(j).join(' '); }
  function rbLotsHtml(j) {
    rbSync(j);
    var lots = rbLotsOf(j), hl = rbHl(j), key = esc(rbLotsKey(j));
    if (!rbAllKeyed(j)) return '<div class="rb-lots-q" data-rblots="' + j.key + '" data-rbl="' + key + '"><p class="rb-wait"><b>' + EA.t('Petak habis dituai?', 'Is the lot harvested out?') + '</b> ' +
      EA.t('keluar di sini selepas semua penuai diisi', 'comes here once every harvester is keyed') + ' (' + j.people.filter(function (w) { return rbManDone(j, w); }).length + '/' + j.people.length + ').</p></div>';
    if (!lots.length) return '<div class="rb-lots-q" data-rblots="' + j.key + '" data-rbl="' + key + '"></div>';
    return '<div class="rb-lots-q" data-rblots="' + j.key + '" data-rbl="' + key + '"><p class="hint rb-lead"><b>' + EA.t('Petak habis dituai?', 'Is the lot harvested out?') + '</b> ' +
      EA.t('Tekan SEMUA HABIS, kemudian tekan hanya petak yang belum. Petak belum habis masuk chit esok.', 'Tap ALL DONE, then tap only a lot that is not. A lot not finished goes on tomorrow\'s chit.') + '</p>' +
      rbTiles('h', j, lots, hl, function (l) {
        var lo = EA.lists.lot(ctx.estate, l);
        var men = j.people.filter(function (p) { return (draft.lines[p] || []).some(function (x) { return (x.lot || (j.lots.length === 1 ? j.lots[0] : '')) === l && num(x.bunches) > 0; }); }).length;
        var bun = j.people.reduce(function (a, p) { return a + (draft.lines[p] || []).reduce(function (b, x) { return b + ((x.lot || (j.lots.length === 1 ? j.lots[0] : '')) === l ? num(x.bunches) : 0); }, 0); }, 0);
        return (lo && lo.palms ? lo.palms + ' pk · ' : '') + men + ' org · ' + bun + EA.t(' tandan', ' bunches');
      }) + '</div>';
  }
  // The next man of the job who is not keyed yet; he starts on the lot of the man just keyed (one tap to change).
  function rbNextMan(j, w) {
    var i = j.people.indexOf(w), nxt = '';
    for (var n = 1; n <= j.people.length; n++) { var c = j.people[(i + n) % j.people.length]; if (c !== w && !rbManDone(j, c)) { nxt = c; break; } }
    var mine = (draft.lines[w] || []).filter(function (l) { return l.lot; }), last = mine.length ? mine[mine.length - 1].lot : '';
    if (nxt && last && j.lots.length > 1) {
      var l0 = (draft.lines[nxt] || [])[0];
      if (l0 && !l0.lot) {
        // v1.101: sharing a lot is seldom, so the next man gets the next lot nobody has yet (chit order), else the same lot
        var cnt = rbLotCount(j, nxt, 0), at = j.lots.indexOf(last), ring = j.lots.slice(at + 1).concat(j.lots.slice(0, at + 1));
        l0.lot = ring.find(function (n) { return !cnt[n]; }) || last; keepDraft();
      }
    }
    rbMan[j.key] = nxt; rbFocus = nxt ? j.key + '|' + nxt : '';
  }
  // ---------- v1.95 Tuai & kutip (Brief_Tuai_Kutip_Rupa_Baru, signed by Yu Chen 24 Nov 2026) ----------
  // "Havest bunches and evacuate ffb to ramp is separate matter"; "each day need to knw which lot been delivery to
  // ramp which lot no yet". Harvesting is closed by "Petak habis dituai?" (above). The tractor (ITF) and its loader
  // (LFF) are one card, closed together: the lots the driver went to (SEMUA or one by one) and his day, as before; then,
  // once every harvester and driver is keyed, "Buah habis dikutip ke ramp?" for each lot of the job. Only the lots
  // answered HABIS go to the ramp (autoCollect); the others stay in the block and come back on tomorrow's chit. The
  // answers fill both jobs' SIAP / BELUM SIAP and reason, and a lot-by-lot line in the job's progress (3-1 siap,
  // 3-2 belum (traktor rosak), 3-5 tidak pergi (tak sempat)) that the chit's copy, Hari ini and the office read.
  var RB_CWHY = [['rosak', 'Traktor rosak', 'Tractor broke down'], ['hujan', 'Hujan · jalan basah', 'Rain · wet road'], ['sempat', 'Tak sempat', 'No time'], ['lain', 'Lain-lain', 'Other']];
  function rbAllKeyed(j) { return j.people.every(function (w) { return rbManDone(j, w); }); }
  function rbColOf(x) {
    var itf = jobsOf(chit).filter(function (y) { return y.task === 'ITF'; });
    if (x.mach) return itf.find(function (y) { return y.mach === x.mach; }) || null;   // v1.113: the loader of this tractor
    return itf.find(function (y) { return y.block === x.block; }) || itf[0] || null;
  }
  function rbColPartners(j) { return jobsOf(chit).filter(function (x) { return x.task === 'LFF' && (rbColOf(x) || {}).key === j.key; }); }
  function rbCl(j) { draft.clot = draft.clot || {}; return (draft.clot[j.key] = draft.clot[j.key] || {}); }
  function rbWent(j) {
    var on = [];
    j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) { String(l.lot || '').split(' ').filter(Boolean).forEach(function (n) { if (on.indexOf(n) < 0) on.push(n); }); }); });
    return j.lots.filter(function (n) { return on.indexOf(n) >= 0; });
  }
  function rbColReady(j) {
    return rbAllKeyed(j) && jobsOf(chit).every(function (x) { return kind(x.task, x.block) !== 'bunches' || rbAllKeyed(x); });
  }
  function rbCwhy(c) { var x = RB_CWHY.find(function (y) { return y[0] === c.why; }); return x ? (c.why === 'lain' && c.note ? c.note : x[1]).toLowerCase() : ''; }
  // v1.96: each lot's answer is HABIS (Y), BELUM (N) or TIDAK PERGI (X), on its tile; the driver's lots follow it.
  function rbColNorm(j) {
    var cl = rbCl(j), went = rbWent(j);
    j.lots.forEach(function (l) { if (went.indexOf(l) < 0 && !(cl[l] || {}).v) cl[l] = Object.assign(cl[l] || {}, { v: 'X' }); });
  }
  function rbColLines(j) {
    var cl = rbCl(j), go = j.lots.filter(function (l) { return (cl[l] || {}).v !== 'X'; }).join(' ');
    j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) { l.lot = go; }); });
  }
  function rbColLotOk(j, l) {
    var c = rbCl(j)[l] || {}, why = !!c.why && (c.why !== 'lain' || String(c.note || '').trim().length > 2);
    return c.v === 'Y' || ((c.v === 'N' || c.v === 'X') && why);
  }
  // 1.133 (Ferezelly, Sugut, 16 Dec 2026 6:43 am, "issue to submit"): a tractor the chit gave no lot has no lot to answer;
  // before, "SEMUA HABIS · 0 petak" could never be answered and SETERUSNYA stayed shut for good.
  function rbColAnswered(j) { return j.lots.every(function (l) { return rbColLotOk(j, l); }); }
  function rbColState(j, l) { var c = rbCl(j)[l] || {}; return c.v === 'X' ? 'x' : c.v === 'Y' ? 'Y' : 'N'; }
  function rbColSync(j) {
    if (!rbOn() || !chit) return;
    if (j.task === 'LFF') { var cj = rbColOf(j); if (cj) rbColSync(cj); return; }
    if (j.task !== 'ITF') return;
    var cl = rbCl(j), all = [j].concat(rbColPartners(j)), st = { done: '', reason: '' };
    // 1.133: no lot on the chit, nothing to answer: the tractor and its loader are done with the day's work
    if (!j.lots.length) { all.forEach(function (x) { draft.status[x.key] = { done: 'Y', reason: '', rbc: 1 }; }); return; }
    if (!Object.keys(cl).length && !(draft.status[j.key] || {}).rbc) return;      // nothing answered here yet
    if (rbColAnswered(j)) {
      var not = j.lots.filter(function (l) { return rbColState(j, l) !== 'Y'; });
      st.done = not.length ? 'N' : 'Y';
      st.reason = not.map(function (l) { var g = rbColState(j, l) === 'N' ? num((cl[l] || {}).got) : 0; return 'Petak ' + l + (rbColState(j, l) === 'x' ? ' tidak dipergi' : g > 0 ? ' sebahagian ke ramp (' + g + ' tandan)' : ' belum ke ramp') + ': ' + rbCwhy(cl[l] || {}) + ', ' + (g > 0 ? 'baki ' : '') + 'kutip esok'; }).join('; ');
    }
    st.rbc = 1;
    all.forEach(function (x) { draft.status[x.key] = { done: st.done, reason: st.reason, rbc: 1 }; });
  }
  function rbColProg(j) {
    if (j.task === 'LFF') { var cj = rbColOf(j); return cj ? rbColProg(cj) : ''; }
    if (!rbColAnswered(j)) return '';
    return j.lots.map(function (l) { var s = rbColState(j, l), c = rbCl(j)[l] || {}; return l + (s === 'Y' ? ' siap' : (s === 'x' ? ' tidak pergi (' : ' belum (') + rbCwhy(c) + (s === 'N' && num(c.got) > 0 ? ' · ' + num(c.got) + ' ke ramp' : '') + ')'); }).join(', ');
  }
  function rbHarvProg(j) {
    if (!rbHarvest(j)) return '';
    var lots = rbLotsOf(j), hl = rbHl(j);
    if (!lots.length || lots.some(function (l) { return !hl[l] || !hl[l].v || (hl[l].v === 'N' && !hl[l].why); })) return '';
    return lots.map(function (l) {
      var w = hl[l], why = (RB_WHY.find(function (x) { return x[0] === w.why; }) || ['', ''])[1];
      return l + (w.v === 'Y' ? ' siap' : ' belum (' + (w.why === 'lain' && w.note ? w.note : why).toLowerCase() + ')');
    }).join(', ');
  }
  // The job line's lot-by-lot progress in the new look (Ha jobs keep their own, progText).
  function rbProg(j) {
    if (draft && draft.jk) return jkProg(j);   // 1.123 Jadual Kerja: each lot HABIS / BELUM
    if (!rbOn()) return '';
    if (j.task === 'ITF' || (j.task === 'LFF' && rbColOf(j))) return rbColProg(j);
    return rbHarvProg(j);
  }
  function rbColProblems(j) {
    if (!rbAllKeyed(j) || rbColAnswered(j)) return [];
    return [[EA.t('Traktor & pemuat', 'Tractor & loader') + (j.block ? ' Blk ' + j.block : '') + ': jawab "Buah habis dikutip ke ramp?" bagi setiap petak', 'Answer "All fruit to the ramp?" for each lot']];
  }
  // Bunches on the lot before the tractor: today's harvest (this draft) and fruit still in the block from before.
  function rbLotBunches(l) {
    var n = 0, fl = draft.replacing || !EA.fh.harvest ? {} : EA.fh.harvest.fieldLeft(ctx.estate);
    jobsOf(chit).forEach(function (x) {
      if (kind(x.task, x.block) !== 'bunches') return;
      x.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (y) { if ((y.lot || (x.lots.length === 1 ? x.lots[0] : '')) === l) n += num(y.bunches); }); });
    });
    return n + (fl[l] || 0);
  }
  function rbTodayLot(l) { return jobsOf(chit).some(function (x) { return kind(x.task, x.block) === 'bunches' && x.lots.indexOf(l) >= 0; }); }
  function rbColBody(j) {
    var parts = rbColPartners(j);
    var h = j.people.map(function (w) {
      return (draft.lines[w] || []).map(function (l, i) {
        return '<div class="rb-row"><b>' + esc(person(w)) + '</b><span class="seg"><button type="button" data-w="' + esc(w) + '" data-i="' + i + '" data-day="1" aria-pressed="' + (l.qty === '1') + '">1</button>' +
          '<button type="button" data-w="' + esc(w) + '" data-i="' + i + '" data-day="0.5" aria-pressed="' + (l.qty === '0.5') + '">½</button></span></div>';
      }).join('');
    }).join('');
    h += parts.map(function (p) { return p.people.map(function (w) { return '<div class="rb-row"><b>' + esc(person(w)) + '</b><span class="rb-chip">' + EA.t('PEMUAT · IKUT TIKET', 'LOADER · BY TICKET') + '</span></div>'; }).join(''); }).join('');
    return h + rbColLotsHtml(j);
  }
  function rbColLotsHtml(j) {
    rbColNorm(j); rbColSync(j);
    if (!j.lots.length) return '<div class="rb-lots-q" data-rbcol="' + j.key + '"><p class="hint rb-lead"><b>' + EA.t('Tiada petak dalam chit untuk traktor ini.', 'The chit gives this tractor no lot.') + '</b> ' +
      EA.t('Tiada soalan petak. Teruskan.', 'No lot question. Carry on.') + '</p></div>';
    if (!rbColReady(j)) return '<div class="rb-lots-q" data-rbcol="' + j.key + '"><p class="rb-wait"><b>' + EA.t('Buah habis dikutip ke ramp?', 'All fruit taken to the ramp?') + '</b> ' +
      EA.t('keluar di sini selepas semua penuai dan pemandu diisi.', 'comes here once every harvester and driver is keyed.') + '</p></div>';
    return '<div class="rb-lots-q" data-rbcol="' + j.key + '"><p class="hint rb-lead"><b>' + EA.t('Buah habis dikutip ke ramp?', 'All fruit taken to the ramp?') + '</b> ' +
      EA.t('Tekan SEMUA HABIS, kemudian tekan hanya petak yang belum atau tidak dipergi. Jawapan ini menutup traktor dan pemuat.', 'Tap ALL DONE, then tap only a lot not done or not gone to. This answer closes the tractor and the loader.') + '</p>' +
      rbTiles('c', j, j.lots, rbCl(j), function (l) { return rbLotBunches(l) + EA.t(' tandan · ', ' bunches · ') + (rbTodayLot(l) ? EA.t('hari ini', 'today') : EA.t('buah lama', 'older fruit')); }) + '</div>';
  }
  function rbRedraw() { render(el, ctx); }
  // 1.117 (YC Lee, 1 Dec 2026 6:53 am, "both ok"; sample "Road to 9 out of 10" item 5): after a big button, BATAL for 5
  // seconds at the top. What was keyed before is kept as it was and put back whole.
  function rbSnap() { return JSON.stringify(draft); }
  function rbUndo(snap, text) {
    if (!rbOn() || !ui().undo) return;
    ui().undo(text, function () {
      var o = JSON.parse(snap);
      Object.keys(draft).forEach(function (k) { delete draft[k]; });
      Object.keys(o).forEach(function (k) { draft[k] = o[k]; });
      keepDraft(); render(el, ctx);
    });
  }
  function rbWire(jobs) {
    rbManWire(jobs);
    var byKey = {}; jobs.forEach(function (j) { byKey[j.key] = j; });
    rbTileWire(byKey);
    el.querySelectorAll('[data-rbj]').forEach(function (b) {
      b.onclick = function () { EA.local.set(rbKey(), b.dataset.rbj); render(el, ctx); window.scrollTo(0, 0); };
    });
    var rbd = el.querySelector('#rb-done');
    if (rbd) rbd.onclick = function () {
      var vis = rbVis(jobs), j = vis.find(function (x) { return x.key === rbd.dataset.k; });
      if (!j || !rbFilled(j)) return;
      draft.rbTick = draft.rbTick || {}; draft.rbTick[j.key] = 1; keepDraft();
      var i = vis.indexOf(j), open = function (x) { return !rbTicked(x) && !rbLocked(x); };
      var nx = vis.slice(i + 1).find(open) || vis.find(open);
      EA.local.set(rbKey(), nx ? nx.key : ''); render(el, ctx); window.scrollTo(0, 0);
    };
    el.querySelectorAll('[data-rbman]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.rbman.split('|'); rbMan[x[0]] = x[1]; rbFocus = x[0] + '|' + x[1]; rbRedraw(); };
    });
    el.querySelectorAll('[data-rbnext]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.rbnext.split('|'); rbNextMan(byKey[x[0]], x[1]); rbRedraw(); };
    });
    el.querySelectorAll('input[data-rbin]').forEach(function (inp) {
      inp.setAttribute('enterkeyhint', 'next');
      if (inp.dataset.mbag) return;          // Membaja: its own Enter (rbManWire)
      inp.onkeydown = function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        var j = byKey[inp.dataset.rbin];
        if (rbType(j) === 'harv') { rbNextMan(j, inp.dataset.w); rbRedraw(); return; }
        var all = [].slice.call(el.querySelectorAll('input[data-rbin="' + j.key + '"]')), n = all.indexOf(inp);
        if (all[n + 1]) all[n + 1].focus(); else inp.blur();
      };
    });
    // a lot picked: the man's box takes the focus, so the number goes straight in
    // 1.103 (Yu Chen 25 Nov: "once we add lot the cursor still at the old column"): the box of the SAME line takes the
    // focus — a second lot's number goes in the second box, not the first.
    // (set in the [data-pick-lot] and [data-add] handlers below, before the screen is drawn again)
    if (rbFocus) {
      var fx = rbFocus.split('|'); rbFocus = '';
      var fi = el.querySelector('input[data-rbin="' + fx[0] + '"][data-w="' + fx[1] + '"]' + (fx[2] != null ? '[data-i="' + fx[2] + '"]' : ''));
      if (fi) { fi.focus(); fi.scrollIntoView({ block: 'center' }); }
    }
    // + PETAK LAIN: the old box lets go, and the new lot's buttons come into view
    if (rbSeeLot) {
      var sw = rbSeeLot; rbSeeLot = '';
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      var last = String((draft.lines[sw] || []).length - 1);
      var nl = el.querySelector('[data-rbopen] [data-pick-lot][data-w="' + sw + '"][data-i="' + last + '"]') || el.querySelector('[data-rbopen] input[data-w="' + sw + '"][data-i="' + last + '"]');
      if (nl) nl.scrollIntoView({ block: 'center' });
    }
  }
  // While keying, the counts and ticks follow without drawing the screen again (so the box keeps its focus).
  function rbRefresh(jobs) {
    jobs.forEach(function (j) {
      var c = el.querySelector('[data-rbjob="' + j.key + '"]'); if (!c) return;
      var chip = c.querySelector('.rb-jh .rb-chip'), d = rbFilled(j);
      if (chip) { chip.className = 'rb-chip' + (d ? '' : ' w'); chip.textContent = d ? EA.t('SIAP ✓', 'DONE ✓') : rbLeft(j); }
      var pg = c.querySelector('.rb-prog b');
      if (pg && (rbType(j) === 'harv')) {
        var tot = j.people.reduce(function (a, w) { return a + (draft.lines[w] || []).reduce(function (b, l) { return b + num(rbVal(j, l)); }, 0); }, 0);
        pg.textContent = j.people.filter(function (w) { return rbManDone(j, w); }).length + EA.t(' daripada ', ' of ') + j.people.length + EA.t(' orang diisi · ', ' people keyed · ') + (Math.round(tot * 100) / 100) + ' ' + rbUnit(j);
      }
      var q = c.querySelector('[data-rblots]');
      if (q && rbHarvest(j) && q.dataset.rbl !== rbLotsKey(j)) { var t = document.createElement('div'); t.innerHTML = rbLotsHtml(j); q.parentNode.replaceChild(t.firstChild, q); rbWire(jobs); }
    });
    var lead = el.querySelector('.rb-lead b');
    var vis = rbVis(jobs);
    if (lead && lead.parentNode.parentNode === el.querySelector('#rb-list')) lead.textContent = vis.filter(rbTicked).length + EA.t(' daripada ', ' of ') + vis.length + EA.t(' kerja siap.', ' jobs done.');
    var rbd = el.querySelector('#rb-done');
    if (rbd) { var oj = vis.find(function (x) { return x.key === rbd.dataset.k; }), okj = !!oj && rbFilled(oj); rbd.disabled = !okj;
      var dh = el.querySelector('#rb-done-hint'); if (dh) { dh.hidden = okj; dh.textContent = okj || !oj ? '' : rbNext(oj); } }
  }

  // ---------- v1.113 Jentera peringkat 1 (Handoff_Jentera_Peringkat_1 §2.3, YC Lee 30 Nov 2026; sample v6) ----------
  // Jentera is one job on the job list. One machine at a time, keyed from the driver's paper log book (Buku Log
  // Jentera); SETERUSNYA goes to the next. Machines on stand by, broken or with no driver have nothing to key.
  //   backhoe / excavator: up to 4 lines (kind of work · block · hours), then the end meter; the start is yesterday's.
  //     The hours against the meter are shown, the difference in red, never locked (YC Lee 30 Nov 3:35 pm).
  //   tractor: carrying fruit keys nothing (piece rate, follows the harvest; the old "Traktor & pemuat" card answers its
  //     lots here, once); other work (fertiliser, water, with a helper, sending workers) block and hours. No meter.
  //   lorry: fruit trips are counted from the day's delivery notes; only road stone trips are keyed. No odometer.
  // SETERUSNYA is shut only for: hours or block missing, more than 16 hours, end meter missing (unless Meter rosak),
  // end meter below start. Meter rosak: hours from the book (day 7 to Liew); Meter diganti: both parts count;
  // Rosak hari ini: what broke, hours before it may be empty, Liew and the Pengurus told, tomorrow's chit opens ROSAK.
  // Lines written: the driver's day goes on his first line (qty 1), further lines carry hours with qty 0, so pay counts
  // one day and every hour, each hour under its own cost code; the tractor's fruit line stays the ITF line of the harvest.
  function jtOn() { return rbOn() && !!EA.jt && EA.jt.on(ctx.estate); }
  function jtMach(j) { return !!j.mach && j.task !== 'LFF' && jtOn(); }
  function jtUnit(j) { return EA.jt.unit(ctx.estate, j.mach) || { reg: j.mach, kind: { ITF: 'tractor', ETF: 'lorry' }[j.task] || (j.wk && EA.jt.work('tractor', j.wk) ? 'tractor' : 'backhoe'), model: '' }; }
  function jtJobs(all) { return (all || jobsOf(chit)).filter(jtMach); }
  var JT = { key: 'JT', task: 'JT', block: '', lots: [], people: [], mandors: [], jt: true };
  var jtCur = '';
  // The machine's own keying: lines, meter, ticks. Opens with the chit's main work on its block.
  function jtD(j) {
    draft.jm = draft.jm || {};
    var m = draft.jm[j.mach];
    // 1.115: a tractor given several kinds of work on the chit opens a line for each (fruit first: its line is the harvest card's)
    var wl = (j.wks && j.wks.length ? j.wks : [j.wk || '']).slice(0, EA.jt.MAX_LINES);
    if (wl.indexOf('ffb') > 0) wl = ['ffb'].concat(wl.filter(function (k) { return k !== 'ffb'; }));
    if (!m) m = draft.jm[j.mach] = { lines: jtUnit(j).kind === 'lorry' ? [] : wl.map(function (k) { return { wk: k, block: j.block || '', hrs: '' }; }), end: '', start: '', dead: false, swap: false, oldEnd: '', newStart: '', brk: false, bwhy: '', trips: '', done: false };
    return m;
  }
  function jtFruit(u, l) { return u.kind === 'tractor' && l.wk === 'ffb'; }
  // The machine's last hour meter: this phone's saved work, or the office's when newer.
  function jtStart(j) {
    var best = null, at = '', u = jtUnit(j);
    saved().forEach(function (s) {
      if (s.chit === chit.chit || s.date > chit.date) return;
      ((s.rec && s.rec.lines) || []).forEach(function (l) { if (l.machine === j.mach && String(l.meter_end || '') !== '' && l.meter_dead !== 'Y' && s.date >= at) { best = num(l.meter_end); at = s.date; } });
    });
    if (u.meter != null && u.meterAt && u.meterAt <= chit.date && (best == null || u.meterAt > at)) best = Number(u.meter);
    return best;
  }
  function jtStartOf(j) { var m = jtD(j), k = jtStart(j); return k != null ? k : String(m.start) !== '' ? num(m.start) : null; }
  function jtTotal(j) { var u = jtUnit(j); return jtD(j).lines.reduce(function (a, l) { return a + (jtFruit(u, l) ? 0 : num(l.hrs)); }, 0); }
  function jtUsed(j) {
    var m = jtD(j), st = jtStartOf(j);
    if (String(m.end) === '' || st == null) return null;
    if (!m.swap) return r2(num(m.end) - st);
    if (String(m.oldEnd) === '' || String(m.newStart) === '') return null;
    return r2((num(m.oldEnd) - st) + (num(m.end) - num(m.newStart)));
  }
  function jtTrips(j) { return EA.jt.trips(ctx.estate, j.mach, chit.date); }
  // '' complete · 'empty' something to key · or the words of what is wrong
  function jtCheck(j) {
    var m = jtD(j), u = jtUnit(j);
    if (m.brk && !m.bwhy) return EA.t('Pilih apa yang rosak.', 'Choose what is broken.');
    if (u.kind === 'lorry') return '';
    var seen = {}, twice = false;
    var bad = m.lines.some(function (l) {
      var k = l.wk + '|' + l.block; if (seen[k]) twice = true; seen[k] = 1;
      if (jtFruit(u, l)) return !l.block;
      var h = num(l.hrs) > 0;
      return m.brk ? (h && !l.block) : (!h || !l.block);
    });
    if (twice) return EA.t('Kerja dan blok yang sama dua kali. Satukan jamnya.', 'The same work and block twice. Put the hours together.');
    if (bad) return 'empty';
    if (jtTotal(j) > EA.jt.MAX_HOURS) return EA.t('Lebih 16 jam sehari. Semak jam.', 'More than 16 hours in a day. Check the hours.');
    if (EA.jt.hasMeter(u) && !m.dead) {
      if (jtStartOf(j) == null) return 'empty';
      var used = jtUsed(j);
      if (used === null) return m.brk ? '' : 'empty';
      if (used <= 0) return EA.t('Meter tamat mesti lebih daripada meter mula.', 'The end meter must be more than the start meter.');
      if (used > EA.jt.MAX_HOURS) return EA.t('Meter lebih 16 jam sehari. Semak meter.', 'The meter shows more than 16 hours. Check the meter.');
    }
    if (j.task === 'ITF' && m.lines.some(function (l) { return jtFruit(u, l); }) && !rbColAnswered(j)) return 'empty';
    return '';
  }
  function jtCalc(j) {
    var c = jtCheck(j), u = jtUnit(j), m = jtD(j);
    if (c && c !== 'empty') return '<span class="err">' + esc(c) + '</span>';
    if (u.kind === 'lorry') return '= ' + jtTrips(j) + EA.t(' trip buah', ' fruit trips') + (num(m.trips) ? ' + ' + num(m.trips) + EA.t(' trip batu', ' stone trips') : '');
    var tot = jtTotal(j);
    if (!tot && m.lines.some(function (l) { return jtFruit(u, l); })) return esc(EA.t('Angkut buah: borong, ikut tuaian. Tiada jam.', 'Carrying fruit: piece rate, follows the harvest. No hours.'));
    if (!tot) return m.brk ? esc(EA.t('Tiada jam sebelum rosak', 'No hours before it broke')) : '';
    var h = EA.t('Jumlah ', 'Total ') + r2(tot) + EA.t(' jam', ' hours');
    if (EA.jt.hasMeter(u) && !m.dead) { var used = jtUsed(j); if (used > 0) { var d = r2(tot - used); h += ' · meter ' + used + (Math.abs(d) >= 0.05 ? ' · <span class="warn">' + EA.t('beza ', 'difference ') + (d > 0 ? '+' : '') + d + '</span>' : ' ✓'); } }
    return h;
  }
  function jtOk(j) { var m = jtD(j); return m.done && !jtCheck(j); }
  function jtAllOk(all) { return jtJobs(all).every(jtOk); }
  function jtSumOf(j) {
    var u = jtUnit(j), m = jtD(j);
    if (u.kind === 'lorry') return jtTrips(j) + (num(m.trips) ? ' + ' + num(m.trips) : '') + ' trip';
    var t = jtTotal(j);
    return (m.brk ? EA.t('ROSAK · ', 'BROKEN · ') : '') + (t ? r2(t) + EA.t(' jam', ' hours') : EA.t('buah · borong', 'fruit · piece rate')) + (m.lines.length > 1 ? ' · ' + m.lines.length + EA.t(' kerja', ' jobs') : '');
  }
  function jtCard(j) {
    var u = jtUnit(j), m = jtD(j), w = j.people[0], h = '<div class="jt-card" data-jtcard="' + esc(j.mach) + '"><div class="jt-top"><b>' + esc(EA.jt.title(u)) + '</b><small>' + esc(person(w)) + (u.model ? ' · ' + esc(u.model) : '') + '</small></div>';
    if (u.kind === 'lorry') {
      h += '<div class="jt-mrow"><span>' + EA.t('Buah ke kilang · dari nota hantar', 'Fruit to the mill · from the delivery notes') + '</span><b>' + jtTrips(j) + ' trip ' + EA.t('setakat ini', 'so far') + '</b></div>' +
        '<div class="jt-mrow"><span>' + EA.t('Trip batu jalan', 'Road stone trips') + '</span><input inputmode="numeric" data-jtf="trips" data-jtm="' + esc(j.mach) + '" value="' + esc(m.trips) + '" placeholder="0" aria-label="' + EA.t('Trip batu jalan', 'Road stone trips') + '"></div>' +
        ui().help(EA.t('Trip buah dikira dari nota hantar.', 'Fruit trips come from the delivery notes.'), EA.t('Trip buah dikira sendiri daripada nota hantar hari ini; nota yang dikunci lewat membetulkannya sendiri. Odometer dikunci bila lori ambil diesel.', 'Fruit trips are counted from today\'s delivery notes; a note keyed late corrects the count by itself. The odometer is keyed when the lorry takes diesel.'));   // 1.117 item 2
    } else {
      var works = EA.jt.WORK[u.kind], blocks = EA.lists.blocksFor(ctx.estate);
      // 1.116 (YC Lee, 30 Nov 2026 8:57 pm; sample "Sampel 6 Pembaikan" item 5): the work on a line of its own, in full
      // ("Buah ladan…" was cut off), with the block and the hours under it.
      m.lines.forEach(function (l, n) {
        var fr = jtFruit(u, l);
        h += '<div class="jt-ln"><select data-jtl="wk" data-jtm="' + esc(j.mach) + '" data-n="' + n + '" aria-label="' + EA.t('Kerja', 'Work') + '"' + (fr && n === 0 ? ' disabled' : '') + '>' +
          works.filter(function (x) { return x[0] !== 'ffb' || n === 0 || l.wk === 'ffb'; }).map(function (x) { return '<option value="' + x[0] + '"' + (l.wk === x[0] ? ' selected' : '') + '>' + esc(EA.t(x[2], x[3])) + '</option>'; }).join('') + '</select>' +
          '<label class="jt-lb"><span>' + EA.t('Blok', 'Block') + '</span><select data-jtl="block" data-jtm="' + esc(j.mach) + '" data-n="' + n + '" aria-label="' + EA.t('Blok', 'Block') + '"' + (fr ? ' disabled' : '') + '><option value="">—</option>' +
          blocks.map(function (b) { return '<option value="' + esc(b.block) + '"' + (l.block === b.block ? ' selected' : '') + '>' + esc(b.piece ? (b.name || b.block) : 'Blk ' + b.block) + '</option>'; }).join('') + '</select></label>' +
          // 1.117 (sample item 4): − / + by half an hour; a div, not a label, so tapping the word does not press −
          '<div class="jt-lb"><span>' + EA.t('Jam', 'Hours') + '</span>' + (fr ? '<input data-jtl="hrs" data-jtm="' + esc(j.mach) + '" data-n="' + n + '" disabled placeholder="' + EA.t('ikut tiket', 'by ticket') + '" value="" aria-label="' + EA.t('Jam', 'Hours') + '">' :
            ui().stepper('<input data-jtl="hrs" data-jtm="' + esc(j.mach) + '" data-n="' + n + '" inputmode="decimal" value="' + esc(l.hrs) + '" aria-label="' + EA.t('Jam', 'Hours') + '">', 0.5)) + '</div></div>';
      });
      if (m.lines.length < EA.jt.MAX_LINES) h += '<button type="button" class="jt-add" data-jtadd="' + esc(j.mach) + '">+ ' + EA.t('KERJA LAIN HARI INI', 'ANOTHER JOB TODAY') + '</button>';
      if (m.lines.length > 1) h += '<button type="button" class="jt-add del" data-jtdel="' + esc(j.mach) + '">× ' + EA.t('BUANG BARIS AKHIR', 'REMOVE THE LAST LINE') + '</button>';
      if (j.task === 'ITF' && m.lines.some(function (l) { return jtFruit(u, l); })) h += '<div class="jt-col">' + rbColBody(j) + '</div>';
      if (EA.jt.hasMeter(u)) {
        if (!m.dead) {
          var st = jtStart(j);
          h += st != null ? '<div class="jt-mrow"><span>' + EA.t('Meter mula (dari semalam)', 'Start meter (from yesterday)') + '</span><b>' + st + '</b></div>'
            : '<div class="jt-mrow"><span>' + EA.t('Meter mula (kali pertama)', 'Start meter (first time)') + '</span><input inputmode="decimal" data-jtf="start" data-jtm="' + esc(j.mach) + '" value="' + esc(m.start) + '" aria-label="' + EA.t('Meter mula', 'Start meter') + '"></div>';
          if (m.swap) h += '<div class="jt-mrow"><span>' + EA.t('Bacaan akhir meter LAMA', 'Last reading of the OLD meter') + '</span><input inputmode="decimal" data-jtf="oldEnd" data-jtm="' + esc(j.mach) + '" value="' + esc(m.oldEnd) + '"></div>' +
            '<div class="jt-mrow"><span>' + EA.t('Bacaan mula meter BARU', 'First reading of the NEW meter') + '</span><input inputmode="decimal" data-jtf="newStart" data-jtm="' + esc(j.mach) + '" value="' + esc(m.newStart) + '"></div>';
          h += '<div class="jt-mrow"><span>' + (m.swap ? EA.t('Meter tamat (meter baru)', 'End meter (new meter)') : EA.t('Meter tamat', 'End meter')) + '</span><input inputmode="decimal" data-jtf="end" data-jtm="' + esc(j.mach) + '" value="' + esc(m.end) + '" aria-label="' + EA.t('Meter tamat', 'End meter') + '"></div>';
          h += '<button type="button" class="jt-tick" data-jttick="swap" data-jtm="' + esc(j.mach) + '" aria-pressed="' + !!m.swap + '"><i>' + (m.swap ? '✓' : '') + '</i>' + EA.t('Meter diganti hari ini', 'Meter replaced today') + '</button>';
        }
        h += '<button type="button" class="jt-tick" data-jttick="dead" data-jtm="' + esc(j.mach) + '" aria-pressed="' + !!m.dead + '"><i>' + (m.dead ? '✓' : '') + '</i>' + EA.t('Meter rosak', 'Meter broken') + '</button>';
        if (m.dead) h += '<p class="jt-tell a">' + EA.t('Jam di atas diambil daripada buku. Kiraan hari meter rosak bermula; hari ke-7 naik kepada Liew.', 'The hours above come from the book. The broken-meter day count starts; on day 7 it goes to Liew.') + '</p>';
      } else h += '<p class="hint">' + EA.t('Angkut buah: tiada jam. Kerja lain: isi jam.', 'Carrying fruit: no hours. Other work: key the hours.') + '</p>';
    }
    h += '<button type="button" class="jt-tick red" data-jttick="brk" data-jtm="' + esc(j.mach) + '" aria-pressed="' + !!m.brk + '"><i>' + (m.brk ? '✓' : '') + '</i>' + EA.t('Rosak hari ini', 'Broke down today') + '</button>';
    if (m.brk) h += '<div class="jt-opts">' + EA.jt.WHY.map(function (x) { return '<button type="button" class="jt-bad" data-jtwhy="' + esc(x[0]) + '" data-jtm="' + esc(j.mach) + '" aria-pressed="' + (m.bwhy === x[0]) + '">' + esc(EA.t(x[0], x[1])) + '</button>'; }).join('') + '</div>' +
      '<p class="jt-tell">' + EA.t('Kunci jam sebelum ia rosak (boleh kosong). Liew dan Pengurus dimaklumkan. Chit esok dibuka sebagai ROSAK.', 'Key the hours before it broke (may be empty). Liew and the Pengurus are told. Tomorrow\'s chit opens it as BROKEN.') + '</p>';
    h += '<p class="jt-calc" data-jtcalc="' + esc(j.mach) + '">' + jtCalc(j) + '</p>' +
      '<button type="button" class="btn btn-main jt-next" data-jtnext="' + esc(j.mach) + '"' + (jtCheck(j) ? ' disabled' : '') + '>' + EA.t('SETERUSNYA ›', 'NEXT ›') + '</button></div>';
    return h;
  }
  function jtBody(all) {
    var js = jtJobs(all), open = js.find(function (j) { return j.mach === jtCur; }) || js.find(function (j) { return !jtOk(j); }) || null;
    jtCur = open ? open.mach : '';
    var h = ui().help(EA.t('Salin dari buku log pemandu.', 'Copy from the driver\'s log book.'), EA.t('Satu jentera satu masa. Salin daripada buku log pemandu: jam bagi setiap kerja, dengan bloknya.', 'One machine at a time. Copy from the driver\'s log book: the hours for each kind of work, with its block.'));   // 1.117 item 2
    js.forEach(function (j) {
      if (open && j === open) { h += jtCard(j); return; }
      var u = jtUnit(j), ok = jtOk(j);
      h += '<button type="button" class="rb-row" data-jtopen="' + esc(j.mach) + '"><b>' + (ok ? '✓ ' : '') + esc(EA.jt.title(u)) + '<small style="display:block;font-weight:500;color:var(--muted)">' + esc(person(j.people[0])) + ' · ' + esc(EA.jt.workName(u.kind, j.wk)) + '</small></b>' +
        (ok ? '<span class="rb-chip">' + esc(jtSumOf(j)) + '</span>' : '<span class="rb-chip w">' + EA.t('BELUM DIISI ›', 'NOT KEYED ›') + '</span>') + '</button>';
    });
    var rest = (chit.mach ? Object.keys(chit.mach) : []).filter(function (g) { var x = chit.mach[g]; return x.st && !(x.st === 'W' && x.drv); });
    if (rest.length) h += '<p class="rb-st">' + EA.t('Tiada apa untuk dikunci', 'Nothing to key') + '</p>' + rest.map(function (g) {
      var x = chit.mach[g], st = x.st === 'W' ? 'N' : x.st, u = EA.jt.unit(ctx.estate, g) || { reg: g, kind: x.kind };
      return '<div class="rb-row"><b>' + esc(EA.jt.title(u)) + '<small style="display:block;font-weight:500;color:var(--muted)">' + EA.t('Sudah direkod daripada chit', 'Already recorded from the chit') + '</small></b><span class="rb-chip jt-c' + st + '">' +
        esc(st === 'S' ? EA.t('SIMPANAN', 'STANDBY') : st === 'B' ? EA.t('ROSAK', 'BROKEN') : EA.t('TIADA PEMANDU', 'NO DRIVER')) + '</span></div>';
    }).join('');
    return h;
  }
  // While keying, the sum and SETERUSNYA follow without drawing again (the box keeps its focus).
  function jtPatch(j, jobs) {
    var c = el.querySelector('[data-jtcalc="' + j.mach + '"]'); if (c) c.innerHTML = jtCalc(j);
    var b = el.querySelector('[data-jtnext="' + j.mach + '"]'); if (b) b.disabled = !!jtCheck(j);
    rbRefresh(jobs);
  }
  function jtWire(jobs) {
    var byM = {}; jtJobs(jobs).forEach(function (j) { byM[j.mach] = j; });
    var dirty = function (j) { jtD(j).done = false; if (draft.rbTick) delete draft.rbTick.JT; };
    el.querySelectorAll('[data-jtopen]').forEach(function (b) { b.onclick = function () { jtCur = b.dataset.jtopen; render(el, ctx); }; });
    el.querySelectorAll('input[data-jtl], input[data-jtf]').forEach(function (inp) {
      var j = byM[inp.dataset.jtm]; if (!j) return;
      inp.setAttribute('enterkeyhint', 'next');
      inp.oninput = function () {
        var m = jtD(j);
        if (inp.dataset.jtl) m.lines[Number(inp.dataset.n)][inp.dataset.jtl] = inp.value.replace(',', '.'); else m[inp.dataset.jtf] = inp.value.replace(',', '.');
        dirty(j); keepDraft(); jtPatch(j, jobs);
      };
      inp.onkeydown = function (e) {
        if (e.key !== 'Enter') return; e.preventDefault();
        var all = [].slice.call(el.querySelectorAll('[data-jtcard="' + j.mach + '"] input:not([disabled])')), n = all.indexOf(inp);
        if (all[n + 1]) all[n + 1].focus(); else { var nx = el.querySelector('[data-jtnext="' + j.mach + '"]'); if (nx && !nx.disabled) nx.click(); else inp.blur(); }
      };
    });
    el.querySelectorAll('select[data-jtl]').forEach(function (sel) {
      var j = byM[sel.dataset.jtm]; if (!j) return;
      sel.onchange = function () { jtD(j).lines[Number(sel.dataset.n)][sel.dataset.jtl] = sel.value; dirty(j); keepDraft(); render(el, ctx); };
    });
    el.querySelectorAll('[data-jtadd]').forEach(function (b) { var j = byM[b.dataset.jtadd]; b.onclick = function () {
      var m = jtD(j), u = jtUnit(j), o = EA.jt.WORK[u.kind].find(function (x) { return x[0] !== 'ffb' && !m.lines.some(function (l) { return l.wk === x[0]; }); }) || EA.jt.WORK[u.kind][1] || EA.jt.WORK[u.kind][0];
      m.lines.push({ wk: o[0], block: '', hrs: '' }); dirty(j); keepDraft(); render(el, ctx); }; });
    el.querySelectorAll('[data-jtdel]').forEach(function (b) { var j = byM[b.dataset.jtdel]; b.onclick = function () { jtD(j).lines.pop(); dirty(j); keepDraft(); render(el, ctx); }; });
    el.querySelectorAll('[data-jttick]').forEach(function (b) { var j = byM[b.dataset.jtm]; b.onclick = function () {
      var m = jtD(j), k = b.dataset.jttick; m[k] = !m[k];
      if (k === 'brk' && !m.brk) m.bwhy = '';
      if (k === 'dead' && m.dead) m.swap = false;
      dirty(j); keepDraft(); render(el, ctx); }; });
    el.querySelectorAll('[data-jtwhy]').forEach(function (b) { var j = byM[b.dataset.jtm]; b.onclick = function () { jtD(j).bwhy = b.dataset.jtwhy; dirty(j); keepDraft(); render(el, ctx); }; });
    el.querySelectorAll('[data-jtnext]').forEach(function (b) { var j = byM[b.dataset.jtnext]; b.onclick = function () {
      if (jtCheck(j)) return;
      jtD(j).done = true; keepDraft();
      var nx = jtJobs(jobs).find(function (x) { return !jtOk(x); });
      jtCur = nx ? nx.mach : '';
      render(el, ctx);
      var f = nx && el.querySelector('[data-jtcard="' + nx.mach + '"] input:not([disabled])'); if (f) { f.focus(); f.scrollIntoView({ block: 'center' }); }
    }; });
  }
  // The work lines of one machine, as FH_WORK keeps them (the ITF fruit line comes from the harvest card itself).
  function jtLines(j) {
    var u = jtUnit(j), m = jtD(j), w = j.people[0], out = [];
    if (!w) return out;
    var base = { worker_id: w, task_code: '', block: '', lot: '', note: '', qty: '0', unit: 'day', bunches: '', bags: '', machine: j.mach, meter_start: '', meter_end: '', hours: '',
      work: '', trips: '', meter_dead: '', meter_old_end: '', meter_new_start: '', broke: '' };
    if (u.kind === 'lorry') {
      var fruit = jtTrips(j), stone = num(m.trips), main = j.wk === 'stone' ? 'stone' : 'mill';
      out.push(Object.assign({}, base, { task_code: 'ETF', qty: '1', work: main, trips: String(main === 'stone' ? stone : fruit) }));
      if (main === 'mill' && stone > 0) out.push(Object.assign({}, base, { task_code: 'ETF', work: 'stone', trips: String(stone) }));
      if (main === 'stone' && fruit > 0) out.push(Object.assign({}, base, { task_code: 'ETF', work: 'mill', trips: String(fruit) }));
    } else {
      m.lines.forEach(function (l) {
        if (jtFruit(u, l)) return;                                   // the ITF line of the harvest card
        if (!(num(l.hrs) > 0) && !(m.brk && !out.length)) return;
        out.push(Object.assign({}, base, { task_code: EA.jt.code(u.kind, l.wk), block: l.block, work: l.wk, hours: String(r2(num(l.hrs))) }));
      });
      var fruitLine = j.task === 'ITF' && m.lines.some(function (l) { return jtFruit(u, l); });
      if (!out.length && !fruitLine) out.push(Object.assign({}, base, { task_code: j.task, block: j.block, work: j.wk, hours: '0' }));
      if (out.length && !fruitLine) out[0].qty = '1';
      if (out.length && EA.jt.hasMeter(u)) {
        var o = out[0], st = jtStartOf(j);
        if (m.dead) o.meter_dead = 'Y';
        else {
          o.meter_start = st != null ? String(st) : ''; o.meter_end = String(m.end) !== '' ? String(num(m.end)) : '';
          if (m.swap) { o.meter_old_end = String(num(m.oldEnd)); o.meter_new_start = String(num(m.newStart)); }
        }
      }
    }
    if (m.brk && m.bwhy) { if (out.length) out[0].broke = m.bwhy; else out.push(Object.assign({}, base, { task_code: j.task, broke: m.bwhy, work: j.wk })); }
    return out;
  }

  // ---------- Jadual Kerja: the clerk's work table (Meliau) ----------
  // 1.123 Brief_Kerani_Isi_Kerja_Meliau v1.0 (Yu Chen, 8 Dec 2026). 1.124 Brief_Jadual_Kerja_Meliau_Tambahan_1 v1.0 (Yu Chen,
  // 10 Dec 2026, 3:55 pm): the format redone after the Latihan try. Where "Kerani isi Kerja" is on, the clerk keys a whole
  // day's work the next morning from the mandors' paper log sheets, in one table: a section per paper sheet, ONE ROW PER
  // WORKER in the chit's order, Enter moves down the column. Only the screen is new: every box writes the same draft, and
  // SIMPAN runs the same checks and the same save as Kerja (old look's rules: rbOn() is false while jk is on).
  //   harvest      lot from a drop-down (required; the chit's lots first) + bunches; a second lot behind "+ lot ke-2"
  //   loose fruit  bags + weighed kg; where lists/tasks.js looseFruitUnit says kg, the line's qty is kg and its bags the bags
  //   Ha jobs      lot + palms sprayed (+ gallons on a spray job); Ha = palms ÷ the lot's palms × the lot's Ha (the map)
  //   manuring     bags; Ha "Kongsi sama rata" (Kerja's own share-out of the finished lots) or "Angka sendiri"
  // Palms and gallons go on the work line's note ("Pokok 75 · Gelen 5 · 15.0 pokok/gelen"): no new column in the sheet.
  var jk = false, PALM_MIN = 12, PALM_MAX = 15, BUNCH_PER_PALM = 1.5, KGBAG_MIN = 15, KGBAG_MAX = 40;
  function isSpray(j) { var t = task(j.task); return !!t && /^Racun/.test(t.bm); }
  function hm(s) { var m = /(\d{2}:\d{2})/.exec(String(s || '')); return m ? m[1] : ''; }
  function lfKg() { return !!(EA.lists.looseFruitUnit && EA.lists.looseFruitUnit[ctx.estate] === 'kg'); }
  // The unit a job's lines carry: the task list's, but kg for loose fruit keyed in the clerk's table at a kg estate.
  function tunit(code) { var t = task(code) || {}; return jk && code === 'LF' && lfKg() ? 'kg' : t.unit; }
  function jkType(j) {
    var k = kind(j.task, j.block);
    if (k === 'ticket') return 'ticket';
    if (isOp(j)) return 'op';
    if (k === 'bunches') return 'harv';
    if (k === 'day') return 'day';
    if (j.task === 'LF' && lfKg()) return 'lf';
    if (isHa(j)) return isBagJob(j) ? 'man' : 'palm';
    return 'qty';
  }
  function jkOwn(j) { var t = jkType(j); return t === 'harv' || t === 'palm'; }   // each man's own lot comes from the paper
  function jkMode(j) { draft.jkMode = draft.jkMode || {}; return draft.jkMode[j.key] || 'share'; }
  function jkGal(j) { draft.gal = draft.gal || {}; return (draft.gal[j.key] = draft.gal[j.key] || {}); }
  function jkHa(l) {
    var lot = EA.lists.lot(ctx.estate, l.lot);
    if (!lot || !(lot.palms > 0) || String(l.palms == null ? '' : l.palms).trim() === '') return '';
    return String(Math.round(num(l.palms) / lot.palms * lot.ha * 100) / 100);
  }
  // Kongsi sama rata: everyone on every lot of the job; Kerja's own share-out splits the finished lots' Ha.
  function jkShare(j) {
    var wh = who(j);
    j.people.forEach(function (w) { wh[w] = progLots(j).slice(); });
    shareOut(j);
    j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) { l.jk = 1; }); });
    syncHaStatus(j);
  }
  function jkInit(jobs) {
    // Run on every drawing: a man added to the chit later gets his row the same way (only rows never set up are touched).
    draft.jkInit = 1; draft.jk = 2; draft.date = chit.date; draft.estate = chit.estate; draft.held = chit.held ? 1 : 0;
    draft.jobSig = {}; draft.jobOf = {}; draft.gal = draft.gal || {}; draft.jkMode = draft.jkMode || {}; draft.ptot = draft.ptot || {};
    jobs.forEach(function (j) {
      var t = jkType(j);
      draft.jobSig[j.key] = j.task + '|' + j.block + '|' + j.lots.join(' ') + '|' + (j.mach || '');
      if (t === 'palm') draft.manual[j.key] = true;
      if (t === 'man') draft.manual[j.key] = jkMode(j) === 'own';
      j.people.forEach(function (w) {
        draft.jobOf[w] = j.key;
        var ls = draft.lines[w] = draft.lines[w] && draft.lines[w].length ? draft.lines[w] : [{ lot: '', qty: '', bunches: '' }];
        if (ls[0].jk) return;
        if (t === 'harv') draft.lines[w] = [{ lot: '', qty: '', bunches: '', jk: 1 }];      // the lot is picked from the paper, never guessed
        else if (t === 'palm') draft.lines[w] = [{ lot: j.lots.length === 1 ? j.lots[0] : '', qty: '', bunches: '', palms: '', jk: 1 }];
        else ls.forEach(function (l) { if (!l.lot && j.lots.length > 1 && t !== 'ticket') l.lot = j.lots.join(' '); l.jk = 1; });
      });
      if (t === 'man' && jkMode(j) === 'share') jkShare(j);
    });
    keepDraft();
  }
  function jkNote(j, l, w) {
    if (!draft || !draft.jk || jkType(j) !== 'palm') return '';
    var out = ['Pokok ' + num(l.palms)], ls = draft.lines[w] || [], g = String(jkGal(j)[w] == null ? '' : jkGal(j)[w]).trim();
    if (isSpray(j) && ls[0] === l && g !== '') {
      var tot = ls.reduce(function (a, x) { return a + num(x.palms); }, 0);
      out.push('Gelen ' + num(g)); if (num(g) > 0) out.push((tot / num(g)).toFixed(1) + ' pokok/gelen');
    }
    return out.join(' · ');
  }
  // The lots of a job marked HABIS / BELUM. Harvest and palm jobs: the lots picked on the rows. Manuring: the chit's lots,
  // through draft.prog as in Kerja. The others: the chit's lots ('' = the job as a whole).
  function jkTl(j) { draft.tlot = draft.tlot || {}; return (draft.tlot[j.key] = draft.tlot[j.key] || {}); }
  function jkLotList(j) {
    var t = jkType(j);
    if (t === 'man') return progLots(j);
    if (t === 'ticket') return [''];
    if (t === 'harv' || t === 'palm') {
      var out = [];
      j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) { if (l.lot && out.indexOf(l.lot) < 0 && EA.lists.lot(ctx.estate, l.lot)) out.push(l.lot); }); });
      return out;
    }
    return j.lots.length ? j.lots.slice() : [''];
  }
  function jkLotState(j, l) {
    if (jkType(j) === 'man') { var v = String((draft.prog[j.key] || {})[l] == null ? '' : draft.prog[j.key][l]); return { v: v === '100' ? 'Y' : v === '0' ? 'N' : '', note: (lotWhy(j)[l] || {}).note || '' }; }
    return jkTl(j)[l] || { v: '', note: '' };
  }
  function jkSetLot(j, l, v, note) {
    if (jkType(j) === 'man') {
      var pg = draft.prog[j.key] = draft.prog[j.key] || {}, lw = lotWhy(j);
      if (v != null) pg[l] = v === 'Y' ? '100' : '0';
      if (pg[l] === '0') { lw[l] = lw[l] || {}; lw[l].why = 'other'; if (note != null) lw[l].note = note; }
      if (jkMode(j) === 'share') jkShare(j); else syncHaStatus(j);
    } else {
      var t = jkTl(j), s = t[l] = t[l] || { v: '', note: '' };
      if (v != null) s.v = v; if (note != null) s.note = note;
      jkSync(j);
    }
  }
  function jkSync(j) {
    if (jkType(j) === 'man') return;   // syncHaStatus, as in Kerja
    var lots = jkLotList(j), t = jkTl(j), st = draft.status[j.key] = draft.status[j.key] || { done: '', reason: '' };
    if (!lots.length || lots.some(function (l) { return !(t[l] && t[l].v); })) { st.done = ''; st.reason = ''; return; }
    var nd = lots.filter(function (l) { return t[l].v === 'N'; });
    st.done = nd.length ? 'N' : 'Y';
    st.reason = nd.map(function (l) { return (l ? l + ' belum: ' : '') + String(t[l].note || '').trim(); }).join('; ');
  }
  function jkProg(j) {
    if (jkType(j) === 'man') return '';
    var lots = jkLotList(j), t = jkTl(j);
    if (!lots.length || lots.some(function (l) { return !l || !(t[l] && t[l].v); })) return '';
    return lots.map(function (l) { return l + (t[l].v === 'Y' ? ' siap' : ' belum (' + String(t[l].note || '').trim().toLowerCase() + ')'); }).join(', ');
  }
  function jkName(w) { return person(realId(w)) + (isK2Id(w) ? EA.t(' (kerja ke-2)', ' (2nd job)') : ''); }
  function jkBlank(v) { return String(v == null ? '' : v).trim() === ''; }
  // 1.125 (Brief_Jadual_Kerja_Meliau_Tambahan_2): a loose-fruit row with neither bags nor kg waits for the mandor's
  // weighing; it is keyed within 3 days on "Buah gugur (timbang)" (EA.fh.lfSheet) and is not saved with the day.
  function jkLfEmpty(l) { return !!l && jkBlank(l.bags) && jkBlank(l.qty); }
  function jkLfWait(j, w) { return !!draft && !!draft.jk && jkType(j) === 'lf' && (draft.lines[w] || []).every(jkLfEmpty); }
  // One section per paper log sheet: the jobs of the chit with the same code, block and mandor, in the chit's job order.
  function jkSheets(jobs) {
    var out = [];
    jobs.forEach(function (j) {
      var k = j.task + '|' + (j.block || '') + '|' + (j.mandor || ''), sh = out.find(function (x) { return x.key === k; });
      if (!sh) { sh = { key: k, i: out.length, jobs: [] }; out.push(sh); }
      sh.jobs.push(j);
    });
    return out;
  }
  function jkSheetOf(j, jobs) { return jkSheets(jobs).find(function (sh) { return sh.jobs.indexOf(j) >= 0; }); }
  function jkSheetLots(sh) {
    var out = [];
    sh.jobs.forEach(function (j) { jkLotList(j).forEach(function (l) { if (out.indexOf(l) < 0) out.push(l); }); });
    if (out.length > 1 && out.indexOf('') >= 0) out.splice(out.indexOf(''), 1);
    return out;
  }
  // The paper's total at the foot of the sheet, and what the rows add up to (null: this kind of sheet has none).
  // 1.125: every loose-fruit row of the sheet waits for the weighing: no paper total is asked for yet (the box stays on the
  // screen, so the total can be keyed as soon as the first row is filled)
  function jkLfAllWait(sh) { return jkType(sh.jobs[0]) === 'lf' && sh.jobs.every(function (j) { return j.people.every(function (w) { return jkLfWait(j, w); }); }); }
  function jkSum(sh) {
    var t = jkType(sh.jobs[0]), s = 0;
    if (['harv', 'lf', 'palm', 'man'].indexOf(t) < 0) return null;
    sh.jobs.forEach(function (j) { j.people.forEach(function (w) {
      if (t === 'man') { s += num(pbags(j)[w]); return; }
      (draft.lines[w] || []).forEach(function (l) { s += num(t === 'harv' ? l.bunches : t === 'palm' ? l.palms : l.qty); });
    }); });
    return { sum: r2(s), unit: t === 'harv' ? EA.t('tandan', 'bunches') : t === 'lf' ? 'kg' : t === 'palm' ? EA.t('pokok', 'palms') : EA.t('guni', 'bags') };
  }
  function jkPaper(sh) { return String((draft.ptot || {})[sh.key] == null ? '' : draft.ptot[sh.key]).trim(); }
  function jkProblems(jobs) {
    var p = [];
    if (chit.held) p.push(['Hari dirancang: chit belum disahkan. Kerja kekal di telefon ini dan disimpan selepas Staf tekan SAHKAN.', 'Planned day: the chit is not confirmed yet. The work stays on this phone and saves after the staff taps SAHKAN.']);
    jobs.forEach(function (j) {
      var t = jkType(j), head = shortName(j.task) + (j.block ? ' Blk ' + j.block : '');
      if (t === 'ticket') return;
      var empty = [], nolot = [], twice = [], gal = [], bags = [];
      function add(a, w) { if (a.indexOf(jkName(w)) < 0) a.push(jkName(w)); }
      j.people.forEach(function (w) {
        var ls = draft.lines[w] || [], seen = {};
        ls.forEach(function (l) {
          if (jkOwn(j)) { if (!l.lot) add(nolot, w); else if (seen[l.lot]) add(twice, w); seen[l.lot] = 1; }
          var v = t === 'harv' ? l.bunches : t === 'palm' ? l.palms : l.qty;
          if (t === 'lf' && jkLfEmpty(l)) return;     // 1.125: waits for the weighing
          if (t !== 'op' && !(t === 'man' && jkMode(j) === 'share') && jkBlank(v)) add(empty, w);
          if (t === 'lf' && jkBlank(l.bags)) add(bags, w);
        });
        if (t === 'palm' && isSpray(j) && jkBlank(jkGal(j)[w])) add(gal, w);
      });
      if (nolot.length) p.push([head + ': pilih lot untuk ' + nolot.join(', '), 'Pick the lot from the paper']);
      if (twice.length) p.push([head + ': lot yang sama dipilih dua kali untuk ' + twice.join(', '), 'The same lot is picked twice']);
      if (empty.length) p.push([head + ': isi angka dari kertas (0 jika tiada hasil) untuk ' + empty.join(', '), 'Key the number from the paper (0 if nothing was done)']);
      if (bags.length) p.push([head + ': isi bilangan guni untuk ' + bags.join(', '), 'Key the bags']);
      if (gal.length) p.push([head + ': isi gelen (0 jika tiada) untuk ' + gal.join(', '), 'Key the gallons']);
      var lots = jkLotList(j), unset = lots.filter(function (l) { return !jkLotState(j, l).v; });
      if (unset.length) p.push([head + ': tanda HABIS atau BELUM' + (unset[0] ? ' untuk petak ' + unset.join(', ') : ''), 'Mark each lot DONE or NOT YET']);
      lots.forEach(function (l) { var s = jkLotState(j, l); if (s.v === 'N' && String(s.note || '').trim().length < 3) p.push([head + (l ? ' petak ' + l : '') + ': tulis sebab belum habis', 'Write why it is not finished']); });
    });
    jkSheets(jobs).forEach(function (sh) {
      var s = jkSum(sh), j = sh.jobs[0], head = shortName(j.task) + (j.block ? ' Blk ' + j.block : '');
      if (!s || jkLfAllWait(sh)) return;
      if (jkPaper(sh) === '') p.push([head + ': isi jumlah di kaki kertas (' + s.unit + ')', 'Key the total at the foot of the paper']);
      else if (num(jkPaper(sh)) !== s.sum) p.push([head + ': jumlah baris ' + s.sum + ' ' + s.unit + ' tidak sama dengan kertas ' + num(jkPaper(sh)), 'The rows do not add up to the paper\'s total']);
    });
    return p;
  }
  // ---- the screen ----
  function jkTaken(sh) {       // lot → the first names of the people already on it, for the drop-down's tick
    var m = {};
    sh.jobs.forEach(function (j) { if (jkOwn(j)) j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) { if (l.lot) (m[l.lot] = m[l.lot] || []).push(jkName(w).split(' ')[0]); }); }); });
    return m;
  }
  function jkSelect(sh, j, w, i, l) {
    var chitLots = [], taken = jkTaken(sh), id = w + '|' + i;
    sh.jobs.forEach(function (x) { x.lots.forEach(function (q) { if (chitLots.indexOf(q) < 0) chitLots.push(q); }); });
    var rest = EA.lists.lotsFor(ctx.estate, j.block).map(function (q) { return q.lot; }).filter(function (q) { return chitLots.indexOf(q) < 0; });
    function opt(q) { return '<option value="' + esc(q) + '"' + (l.lot === q ? ' selected' : '') + '>' + esc(q + (taken[q] ? '  ✓ ' + taken[q].join(', ') : '')) + '</option>'; }
    var cls = !l.lot ? ' jk-need' : (taken[l.lot] || []).length > 1 ? ' jk-shared' : ' jk-mine';
    return '<select class="jk-in jk-sel' + cls + '" data-jkcol="' + sh.i + '|lot' + i + '" data-jks="' + esc(id) + '" aria-label="Lot"><option value="">' + EA.t('pilih lot', 'pick the lot') + '</option>' +
      (chitLots.length ? '<optgroup label="' + EA.t('Petak chit', 'Chit lots') + '">' + chitLots.map(opt).join('') + '</optgroup>' : '') +
      (rest.length ? '<optgroup label="' + EA.t('Petak lain blok ', 'Other lots, block ') + esc(j.block) + '">' + rest.map(opt).join('') + '</optgroup>' : '') + '</select>';
  }
  function jkBox(sh, id, f, v, mode) {
    return '<input class="jk-in" inputmode="' + (mode || 'numeric') + '" data-jkcol="' + sh.i + '|' + f + '" data-jkv="' + esc(id + '|' + f) + '" value="' + esc(v == null ? '' : v) + '">';
  }
  function jkHead(sh) {
    var j = sh.jobs[0], t = jkType(j), c = [];
    if (t === 'ticket') c = [['Tiket kilang', 'From the mill ticket']];
    else if (t === 'op') c = [['Meter mula', 'Meter start'], ['Meter tamat', 'Meter end'], ['Jam', 'Hours']];
    else if (t === 'harv') c = [['Lot', 'pilih dari senarai'], ['Tandan', 'Bunches'], ['Lot ke-2', 'hanya jika ada']];
    else if (t === 'palm') { c = [['Lot', 'pilih dari senarai'], ['Pokok', 'Palms'], ['Lot ke-2', 'hanya jika ada']]; if (isSpray(j)) { c.push(['Gelen', 'Gallons']); c.push(['Pokok / gelen', PALM_MIN + '–' + PALM_MAX]); } c.push(['Ha', 'dikira']); }
    else if (t === 'lf') c = [['Guni', 'Bags'], ['kg', 'ditimbang'], ['kg / guni', 'dikira']];
    else if (t === 'man') c = [['Guni baja', 'Bags'], ['Ha', jkMode(j) === 'share' ? 'dikira' : 'dari kertas']];
    else if (t === 'day') c = [['Hari', 'Day']];
    else { var u = unitLabel(j.task, j.block); c = [[u === 'beg' ? 'Guni' : u.charAt(0).toUpperCase() + u.slice(1), tunit(j.task) || u]]; }
    return c;
  }
  function jkSecond(sh, j, w, ls, f) {     // the second lot's cell: a "+" until it is asked for
    if (ls.length < 2) return '<td><button type="button" class="jk-add" data-jkadd="' + esc(w) + '">' + EA.t('+ lot ke-2', '+ 2nd lot') + '</button></td>';
    return '<td><span class="jk-two">' + jkSelect(sh, j, w, 1, ls[1]) + jkBox(sh, w + '|1', f, ls[1][f]) +
      '<button type="button" class="jk-x" data-jkdel="' + esc(w) + '" aria-label="' + EA.t('Buang lot ke-2', 'Remove the 2nd lot') + '">×</button></span></td>';
  }
  function jkRows(sh, j, n0) {
    var t = jkType(j), cols = jkHead(sh).length;
    var rows = j.mandors.map(function (m) {
      return '<tr class="jk-mdr"><td></td><td><b>' + esc(person(m)) + '</b><small>' + esc(m) + ' · Mandor</small></td><td colspan="' + (cols + 1) + '" class="hint">' + EA.t('Menyelia · tiada angka', 'Supervises · nothing to key') + '</td></tr>';
    });
    j.people.forEach(function (w, n) {
      var ls = draft.lines[w] || [], l = ls[0] || {}, id = w + '|0', c = '';
      if (t === 'ticket') c = '<td class="hint">' + esc(j.lots.join(', ')) + '</td>';
      else if (t === 'op') c = '<td>' + jkBox(sh, id, 'ms', l.ms, 'decimal') + '</td><td>' + jkBox(sh, id, 'me', l.me, 'decimal') + '</td><td class="mono" data-jkh="' + esc(id) + '">' + hoursOf(l) + '</td>';
      else if (t === 'harv') c = '<td>' + jkSelect(sh, j, w, 0, l) + '</td><td>' + jkBox(sh, id, 'bunches', l.bunches) + '</td>' + jkSecond(sh, j, w, ls, 'bunches');
      else if (t === 'palm') c = '<td>' + jkSelect(sh, j, w, 0, l) + '</td><td>' + jkBox(sh, id, 'palms', l.palms) + '</td>' + jkSecond(sh, j, w, ls, 'palms') +
        (isSpray(j) ? '<td><input class="jk-in" inputmode="decimal" data-jkcol="' + sh.i + '|gal" data-jkg="' + esc(j.key + '|' + w) + '" value="' + esc(jkGal(j)[w] == null ? '' : jkGal(j)[w]) + '"></td><td class="mono" data-jkpg="' + esc(w) + '"></td>' : '') +
        '<td class="mono" data-jkha="' + esc(w) + '"></td>';
      else if (t === 'lf') c = '<td>' + jkBox(sh, id, 'bags', l.bags) + '</td><td>' + jkBox(sh, id, 'qty', l.qty, 'decimal') + '</td><td class="mono" data-jkkb="' + esc(w) + '"></td>';
      else if (t === 'man') c = '<td><input class="jk-in" inputmode="numeric" data-jkcol="' + sh.i + '|bag" data-jkb="' + esc(j.key + '|' + w) + '" value="' + esc(pbags(j)[w] || '') + '"></td>' +
        (jkMode(j) === 'own' ? '<td>' + jkBox(sh, id, 'qty', l.qty, 'decimal') + '</td>' : '<td class="mono" data-jkha="' + esc(w) + '"></td>');
      else if (t === 'day') c = '<td><select class="jk-in" data-jkcol="' + sh.i + '|day" data-jkd="' + esc(id) + '">' + [['', ''], ['1', '1'], ['0.5', '½'], ['0', '0']].map(function (o) { return '<option value="' + o[0] + '"' + (String(l.qty || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></td>';
      else c = '<td>' + jkBox(sh, id, 'qty', l.qty, 'decimal') + '</td>';
      rows.push('<tr data-jkrow="' + esc(w) + '"><td class="jk-no">' + (n0 + n + 1) + '</td><td class="jk-who"><b>' + esc(jkName(w)) + '</b><small>' + esc(realId(w)) + '</small></td>' + c + '<td data-jkf="' + esc(w) + '"></td></tr>');
    });
    return rows.join('');
  }
  function jkLotsBar(sh) {
    var lots = jkSheetLots(sh), t = jkType(sh.jobs[0]);
    if (!lots.length) return '<span class="hint">' + (jkOwn(sh.jobs[0]) ? EA.t('Petak yang dipilih di atas akan keluar di sini untuk ditanda HABIS atau BELUM.', 'The lots picked above come here to be marked.') : '') + '</span>';
    var cnt = {}, ppl = {};
    sh.jobs.forEach(function (j) { if (jkOwn(j)) j.people.forEach(function (w) { (draft.lines[w] || []).forEach(function (l) { if (!l.lot) return; cnt[l.lot] = (cnt[l.lot] || 0) + num(t === 'harv' ? l.bunches : l.palms); ppl[l.lot] = (ppl[l.lot] || 0) + 1; }); }); });
    return '<span class="jk-lh">' + EA.t(jkOwn(sh.jobs[0]) ? 'Petak yang dipilih' : 'Petak hari ini', jkOwn(sh.jobs[0]) ? 'Lots picked' : 'Lots today') + ':</span>' +
      (lots.length > 1 ? '<button type="button" class="jk-all" data-jkall="' + sh.i + '">' + EA.t('HABIS semua', 'ALL DONE') + '</button>' : '') +
      lots.map(function (l) {
        var j0 = sh.jobs.find(function (j) { return jkLotList(j).indexOf(l) >= 0; }) || sh.jobs[0], s = jkLotState(j0, l), a = sh.i + '|' + esc(l), lot = l && EA.lists.lot(ctx.estate, l);
        var info = lot ? lot.ha.toFixed(2) + ' Ha' + (ppl[l] ? ' · ' + ppl[l] + EA.t(' orang', ' people') + ' · ' + cnt[l] + (t === 'harv' ? EA.t(' tandan', ' bunches') : EA.t(' pokok', ' palms')) : '') : '';
        var warn = lot && lot.palms > 0 && (t === 'harv' ? cnt[l] > lot.palms * BUNCH_PER_PALM : t === 'palm' && cnt[l] > lot.palms) ? '⚠ ' + EA.t('terlalu banyak untuk ', 'too many for ') + lot.palms + EA.t(' pokok', ' palms') : '';
        return '<span class="jk-lot1"><b class="mono">' + (l ? esc(l) : EA.t('Kerja ini', 'This job')) + '</b>' + (info ? '<small>' + esc(info) + '</small>' : '') + (warn ? '<small class="jk-warn">' + esc(warn) + '</small>' : '') +
          '<span class="seg"><button type="button" data-jkl="' + a + '|Y" aria-pressed="' + (s.v === 'Y') + '">HABIS</button><button type="button" data-jkl="' + a + '|N" aria-pressed="' + (s.v === 'N') + '">BELUM</button></span>' +
          (s.v === 'N' ? '<input class="jk-in jk-why" data-jkln="' + a + '" value="' + esc(s.note) + '" placeholder="' + EA.t('sebab, cth hujan 10 pagi', 'why, e.g. rain at 10am') + '">' : '') + '</span>';
      }).join('');
  }
  function jkSection(sh, n) {
    var j = sh.jobs[0], t = task(j.task) || {}, ty = jkType(j), lots = [], n0 = 0, s = jkSum(sh);
    sh.jobs.forEach(function (x) { x.lots.forEach(function (l) { if (lots.indexOf(l) < 0) lots.push(l); }); });
    var sub = [j.mandor ? 'Mandor ' + person(j.mandor) : '', j.block ? 'Blok ' + j.block : '', lots.length ? EA.t('petak chit ', 'chit lots ') + lots.join(', ') : '',
      isHa(j) ? EA.t('dibayar ikut Ha', 'paid by Ha') : '', ty === 'lf' ? EA.t('dibayar ikut kg', 'paid by kg') : ''].filter(Boolean).join(' · ');
    return '<section class="card jk-sec" data-jksheet="' + sh.i + '"><h2>' + n + ' · ' + esc(t.bm || j.task) + ' <span class="en">' + esc(t.en || '') + '</span> (' + esc(j.task) + ')</h2>' +
      '<p class="hint">' + esc(sub) + '</p>' +
      sh.jobs.map(function (x) { return x.ask ? '<p class="hint warn-t"><b>' + EA.t('Kerja lain · minta lulus Pengurus', 'Other work · Assistant Manager to approve') + '</b> · ' + esc(x.ask) + '</p>' : ''; }).join('') +
      sh.jobs.map(function (x) {
        if (jkType(x) !== 'man') return '';
        var m = jkMode(x);
        return '<div class="jk-mode"><label class="inline-label">' + EA.t('Dos baja (kg sepokok) ', 'Dose (kg per palm) ') + (sh.jobs.length > 1 ? esc(x.lots.join(', ')) + ' ' : '') + '<input class="qty" inputmode="decimal" data-dose="' + x.key + '" value="' + esc((draft.dose || {})[x.key] || '') + '"></label>' +
          '<span class="jk-lh">Ha:</span><span class="seg"><button type="button" data-jkmode="' + x.key + '|share" aria-pressed="' + (m === 'share') + '">' + EA.t('Kongsi sama rata', 'Share evenly') + '</button><button type="button" data-jkmode="' + x.key + '|own" aria-pressed="' + (m === 'own') + '">' + EA.t('Angka sendiri', 'Individual figures') + '</button></span>' +
          '<span class="hint">' + (m === 'share' ? EA.t('Tanda petak HABIS di bawah; Ha dibahagi sama rata.', 'Mark the lots done below; the Ha is shared evenly.') : EA.t('Isi Ha setiap orang dari kertas.', 'Key each man\'s Ha from the paper.')) + '</span></div>';
      }).join('') +
      '<div class="jk-wrap"><table class="jk"><thead><tr><th>No.</th><th>Pekerja<small>Worker</small></th>' +
      jkHead(sh).map(function (c) { return '<th>' + esc(c[0]) + (c[1] ? '<small>' + esc(c[1]) + '</small>' : '') + '</th>'; }).join('') +
      '<th>Semak<small>Flags</small></th></tr></thead><tbody>' + sh.jobs.map(function (x) { var r = jkRows(sh, x, n0); n0 += x.people.length; return r; }).join('') + '</tbody></table></div>' +
      (s ? '<div class="jk-pt"><span class="jk-lh">' + EA.t('Jumlah di kertas', 'Paper total') + ':</span><input class="jk-in jk-ptin" inputmode="decimal" data-jkpt="' + sh.i + '" value="' + esc(jkPaper(sh)) + '"><span>' + esc(s.unit) + '</span><span data-jkpc="' + sh.i + '"></span></div>' : '') +
      '<div class="jk-lots" data-jklots="' + sh.i + '">' + jkLotsBar(sh) + '</div>' +
      sh.jobs.map(function (x) { return '<div data-flags="' + x.key + '"></div>'; }).join('') + '</section>';
  }
  function jkView(jobs, testing, chooser) {
    jkInit(jobs);
    jobs.forEach(jkSync);
    var people = jobs.reduce(function (a, j) { return a + j.people.length; }, 0), sheets = jkSheets(jobs);
    var by = chit.keyedName || chit.keyedBy || '';
    el.innerHTML = '<div class="room-top"><button type="button" class="back-btn" id="wk-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<div class="grow"><h1>Jadual Kerja <span class="en">Work table</span></h1><span class="brand-sub">' + esc(ctx.estate) + ' · ' + esc(niceDate(chit.date)) + '</span></div>' +
      (testing ? '<span class="test-badge">' + EA.t('UJIAN', 'TEST') + '</span>' : '') + '</div>' + EA.fh.tabs('work', ctx.user) + chooser +
      (chit.held ? '<p class="plan-band due"><b>' + EA.t('HARI DIRANCANG · belum disahkan', 'PLANNED DAY · not confirmed yet') + '</b><span>' +
          EA.t('Isi dari kertas sekarang. Kerja kekal di telefon ini dan hanya disimpan selepas Staf tekan SAHKAN untuk hari ini.', 'Key it from the paper now. It stays on this phone and saves only after the staff taps SAHKAN for this day.') + '</span></p>'
        : '<p class="msg ok-msg jk-chit"><span class="bm">✓ Chit ' + esc(by) + (hm(chit.confirmedAt) ? ' ' + esc(hm(chit.confirmedAt)) : '') + (chit.office ? ' · dari pejabat' : ' · di telefon ini') + ' · ' + people + ' orang · ' + sheets.length + ' kertas</span>' +
          '<span class="en">Chit from ' + (chit.office ? 'the office' : 'this phone') + ' · ' + people + ' people · ' + sheets.length + ' sheets</span></p>') +
      fixBand() + (EA.fh.dayCloseBand ? EA.fh.dayCloseBand(ctx.estate, ctx.user) : '') +
      (draft.replacing ? '<p class="warn"><span class="bm">Membetulkan kerja harian. Rekod lama kekal; yang baru menggantikannya.</span><span class="en">Correcting the day\'s work. The old record stays; this one replaces it.</span></p>' : '') +
      '<p class="hint jk-key">' + EA.t('Satu baris seorang, ikut susunan chit. Lot dipilih dari senarai: ✓ = sudah ada orang (boleh kongsi). Jumlah disemak dengan kaki kertas. Enter = turun ke bawah.',
        'One row per worker, in the chit\'s order. The lot is picked from the list: ✓ = someone already has it (it can be shared). The total is checked against the paper. Enter moves down.') + '</p>' +
      sheets.map(function (sh, i) { return jkSection(sh, i + 1); }).join('') +
      '<details class="card"><summary>' + EA.t('Laporan petang', 'Evening report') + '</summary><pre class="chit" id="wk-preview"></pre></details>' +
      '<div class="bottom-bar">' + (chit.held ? '<p class="hint">' + EA.t('Menunggu SAHKAN · apa yang diisi kekal di telefon ini.', 'Waiting for SAHKAN · what you keyed stays on this phone.') + '</p>' : '') +
      '<button type="button" class="btn btn-main" id="wk-check"' + (chit.held ? ' disabled' : '') + '>SAVE<small>Simpan kerja harian</small></button></div>';
    wireTop();
    jkWire(jobs);
    refresh(jobs); jkRefresh(jobs);
  }
  function jkRefresh(jobs) {
    function put(sel, html) { var n = el.querySelector(sel); if (n) n.innerHTML = html; }
    jkSheets(jobs).forEach(function (sh) {
      var s = jkSum(sh);
      if (!s) return;
      var pv = jkPaper(sh);
      put('[data-jkpc="' + sh.i + '"]', pv === '' && jkLfAllWait(sh) ? '<span class="jk-mk jk-chit">' + EA.t('belum ditimbang · tiada jumlah lagi', 'not weighed yet · no total yet') + '</span>' : pv === '' ? '<span class="jk-mk jk-chit">' + EA.t('isi jumlah dari kaki kertas · baris = ', 'key the paper\'s total · rows = ') + s.sum + '</span>'
        : num(pv) === s.sum ? '<span class="jk-mk jk-same">✓ ' + EA.t('sama dengan jumlah baris (', 'same as the rows (') + s.sum + ')</span>'
        : '<span class="jk-mk jk-diff">✗ ' + EA.t('beza ', 'differs by ') + r2(Math.abs(num(pv) - s.sum)) + ' ' + esc(s.unit) + ' · ' + EA.t('baris = ', 'rows = ') + s.sum + '</span>');
    });
    jobs.forEach(function (j) {
      var t = jkType(j);
      j.people.forEach(function (w) {
        var ls = draft.lines[w] || [], l = ls[0] || {}, fl = [];
        if (t === 'harv') {
          var pb = ls.reduce(function (a, x) { return a + num(x.bunches); }, 0);
          if (ls.some(function (x) { return !x.lot; })) fl.push(['bad', EA.t('pilih lot', 'pick the lot')]);
          if (ls.some(function (x) { return jkBlank(x.bunches); })) fl.push(['bad', EA.t('kosong', 'empty')]);
          else if (pb > 0 && pb < LOW_BUNCHES) fl.push(['', EA.t('bawah ' + LOW_BUNCHES + ' (' + pb + ')', 'under ' + LOW_BUNCHES + ' (' + pb + ')')]);
          else if (pb === 0) fl.push(['', EA.t('0 · sebab ditanya', '0 · reason asked')]);
        } else if (t === 'palm') {
          var tp = 0, ha = 0, g = jkGal(j)[w];
          ls.forEach(function (x) { x.qty = jkHa(x); tp += num(x.palms); ha += num(x.qty); });
          put('[data-jkha="' + w + '"]', ls.some(function (x) { return x.qty === ''; }) ? '' : String(r2(ha)));
          if (ls.some(function (x) { return !x.lot; })) fl.push(['bad', EA.t('pilih lot', 'pick the lot')]);
          if (ls.some(function (x) { return jkBlank(x.palms); })) fl.push(['bad', EA.t('kosong', 'empty')]);
          if (isSpray(j)) {
            var ratio = !jkBlank(g) && num(g) > 0 ? tp / num(g) : 0;
            put('[data-jkpg="' + w + '"]', ratio ? ratio.toFixed(1) : '');
            if (jkBlank(g)) fl.push(['bad', EA.t('gelen kosong', 'gallons empty')]);
            else if (ratio && (ratio < PALM_MIN || ratio > PALM_MAX)) fl.push(['bad', ratio.toFixed(1) + EA.t(' pokok/gelen · biasa ', ' palms/gallon · usual ') + PALM_MIN + '–' + PALM_MAX]);
          }
        } else if (t === 'lf') {
          var kb = num(l.bags) > 0 && !jkBlank(l.qty) ? num(l.qty) / num(l.bags) : 0;
          put('[data-jkkb="' + w + '"]', kb ? kb.toFixed(1) : '');
          if (jkLfEmpty(l)) fl.push(['', EA.t('belum ditimbang · isi dalam ' + LF_LATE + ' hari', 'not weighed yet · key within ' + LF_LATE + ' days')]);
          else if (jkBlank(l.bags) || jkBlank(l.qty)) fl.push(['bad', EA.t('isi guni dan kg bersama', 'key bags and kg together')]);
          else if (kb && (kb < KGBAG_MIN || kb > KGBAG_MAX)) fl.push(['bad', kb.toFixed(1) + EA.t(' kg/guni · luar biasa', ' kg/bag · unusual')]);
        } else if (t === 'man') {
          if (jkMode(j) === 'share') put('[data-jkha="' + w + '"]', String(r2(ls.reduce(function (a, x) { return a + num(x.qty); }, 0))));
          if (!(num(pbags(j)[w]) > 0)) fl.push(['bad', EA.t('guni kosong', 'bags empty')]);
          if (jkMode(j) === 'own' && jkBlank(l.qty)) fl.push(['bad', EA.t('Ha kosong', 'Ha empty')]);
        } else if (t === 'op') {
          put('[data-jkh="' + w + '|0"]', String(hoursOf(l)));
        } else if (t !== 'ticket' && jkBlank(l.qty)) fl.push(['bad', EA.t('kosong', 'empty')]);
        put('[data-jkf="' + w + '"]', fl.map(function (x) { return '<span class="jk-fl ' + x[0] + '">' + esc(x[1]) + '</span>'; }).join(' '));
      });
    });
  }
  function jkPaintLots(j, jobs) {
    var sh = jkSheetOf(j, jobs), box = sh && el.querySelector('[data-jklots="' + sh.i + '"]');
    if (box) { box.innerHTML = jkLotsBar(sh); jkWireLots(box, jobs); }
  }
  // A lot's mark is the sheet's: it goes to every job of the sheet that has the lot.
  function jkSheetSet(sh, lot, v, note) {
    sh.jobs.forEach(function (j) { if (jkLotList(j).indexOf(lot) >= 0) jkSetLot(j, lot, v, note); });
  }
  function jkWireLots(scope, jobs) {
    function shOf(i) { return jkSheets(jobs)[Number(i)]; }
    function done(sh) { keepDraft(); jkPaintLots(sh.jobs[0], jobs); refresh(jobs); jkRefresh(jobs); }
    scope.querySelectorAll('[data-jkl]').forEach(function (b) {
      b.onclick = function () {
        var x = b.dataset.jkl.split('|'), sh = shOf(x[0]);
        jkSheetSet(sh, x[1], x[2], null); done(sh);
        var why = el.querySelector('[data-jkln="' + x[0] + '|' + x[1] + '"]'); if (why && x[2] === 'N') why.focus();
      };
    });
    scope.querySelectorAll('[data-jkln]').forEach(function (inp) {
      inp.oninput = function () { var x = inp.dataset.jkln.split('|'); jkSheetSet(shOf(x[0]), x[1], null, inp.value); keepDraft(); refresh(jobs); };
    });
    scope.querySelectorAll('[data-jkall]').forEach(function (b) {
      b.onclick = function () { var sh = shOf(b.dataset.jkall); jkSheetLots(sh).forEach(function (l) { jkSheetSet(sh, l, 'Y', null); }); done(sh); };
    });
  }
  function jkAgain(focusSel) {       // the drop-downs' ticks and the second-lot cell are drawn afresh; the page stays where it was
    var y = window.scrollY;
    keepDraft(); render(el, ctx);
    window.scrollTo(0, y);
    var n = focusSel && el.querySelector(focusSel); if (n) n.focus();
  }
  function jkWire(jobs) {
    function jobByKey(key) { return jobs.find(function (x) { return x.key === key; }); }
    function jobOfW(w) { return jobs.find(function (x) { return x.people.indexOf(w) >= 0; }); }
    function after() { keepDraft(); refresh(jobs); jkRefresh(jobs); }
    function numText(v, dec) { return dec ? String(v).replace(/[^\d.,]/g, '').replace(',', '.') : String(v).replace(/\D/g, ''); }
    el.querySelectorAll('[data-jks]').forEach(function (s) {
      s.onchange = function () {
        var x = s.dataset.jks.split('|'), j = jobOfW(x[0]), l = draft.lines[x[0]][Number(x[1])], f = jkType(j) === 'harv' ? 'bunches' : 'palms';
        l.lot = s.value; if (jkType(j) === 'palm') l.qty = jkHa(l);
        jobs.forEach(jkSync);
        jkAgain('[data-jkv="' + x[0] + '|' + x[1] + '|' + f + '"]');
      };
    });
    el.querySelectorAll('[data-jkv]').forEach(function (inp) {
      inp.oninput = function () {
        var x = inp.dataset.jkv.split('|'), l = draft.lines[x[0]][Number(x[1])], j = jobOfW(x[0]);
        l[x[2]] = numText(inp.value, inp.getAttribute('inputmode') === 'decimal');
        if (jkType(j) === 'palm') l.qty = jkHa(l);
        after();
      };
      inp.onchange = function () { jkPaintLots(jobOfW(inp.dataset.jkv.split('|')[0]), jobs); };
    });
    el.querySelectorAll('[data-jkd]').forEach(function (s) {
      s.onchange = function () { var x = s.dataset.jkd.split('|'); draft.lines[x[0]][Number(x[1])].qty = s.value; after(); };
    });
    el.querySelectorAll('[data-jkg]').forEach(function (inp) {
      inp.oninput = function () { var x = inp.dataset.jkg.split('|'); jkGal(jobByKey(x[0]))[x[1]] = numText(inp.value, true); after(); };
    });
    el.querySelectorAll('[data-jkb]').forEach(function (inp) {
      inp.oninput = function () { var x = inp.dataset.jkb.split('|'); pbags(jobByKey(x[0]))[x[1]] = numText(inp.value); after(); };
    });
    el.querySelectorAll('[data-jkpt]').forEach(function (inp) {
      inp.oninput = function () { draft.ptot = draft.ptot || {}; draft.ptot[jkSheets(jobs)[Number(inp.dataset.jkpt)].key] = numText(inp.value, true); after(); };
    });
    el.querySelectorAll('[data-dose]').forEach(function (i) {
      i.oninput = function () { draft.dose = draft.dose || {}; draft.dose[i.dataset.dose] = i.value.replace(/[^\d.,]/g, ''); keepDraft(); refresh(jobs); };
    });
    el.querySelectorAll('[data-jkmode]').forEach(function (b) {
      b.onclick = function () {
        var x = b.dataset.jkmode.split('|'), j = jobByKey(x[0]);
        if (jkMode(j) === x[1]) return;
        draft.jkMode[j.key] = x[1]; draft.manual[j.key] = x[1] === 'own';
        if (x[1] === 'own') j.people.forEach(function (w) { draft.lines[w] = [{ lot: j.lots.join(' '), qty: '', bunches: '', jk: 1 }]; });
        else jkShare(j);
        syncHaStatus(j); jkAgain();
      };
    });
    el.querySelectorAll('[data-jkadd]').forEach(function (b) {
      b.onclick = function () { var w = b.dataset.jkadd; draft.lines[w].push({ lot: '', qty: '', bunches: '', palms: '', jk: 1 }); jkAgain('[data-jks="' + w + '|1"]'); };
    });
    el.querySelectorAll('[data-jkdel]').forEach(function (b) {
      b.onclick = function () { draft.lines[b.dataset.jkdel].splice(1); jobs.forEach(jkSync); jkAgain(); };
    });
    // Enter moves down the column, as on the paper; at the foot of a column it goes on to the next box.
    var all = Array.prototype.slice.call(el.querySelectorAll('.jk-in'));
    all.forEach(function (inp) {
      inp.addEventListener('focus', function () { if (inp.select && inp.tagName === 'INPUT') try { inp.select(); } catch (e) {} });
      inp.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        var same = all.filter(function (x) { return x.dataset.jkcol && x.dataset.jkcol === inp.dataset.jkcol; }), at = same.indexOf(inp);
        var next = at >= 0 && at < same.length - 1 ? same[at + 1] : all[all.indexOf(inp) + 1];
        if (inp.tagName === 'INPUT' && inp.onchange) inp.onchange();
        if (next) next.focus();
      });
    });
    jkWireLots(el, jobs);
    $('#wk-check').onclick = function () { if (!chit.held) check(jobs); };
  }
  // A9: the held plan's draft goes over to the day's confirmed chit, man by man and job by job (nothing keyed twice).
  function jkCarry(c) {
    var all = EA.local.get(K.draft, {}), pk = Object.keys(all).find(function (k) { var d = all[k]; return d && d.held && d.jk && d.date === c.date && d.estate === c.estate && k !== c.chit; });
    if (!pk) return null;
    var od = all[pk], nd = freshDraft(c), sig = {};
    Object.keys(od.jobSig || {}).forEach(function (k) { sig[od.jobSig[k]] = k; });
    jobsOf(c).forEach(function (j) {
      var ok = sig[j.task + '|' + j.block + '|' + j.lots.join(' ') + '|' + (j.mach || '')];
      if (!ok) return;
      ['status', 'prog', 'manual', 'dose', 'tlot', 'gal', 'jkMode', 'who'].forEach(function (f) { if (od[f] && od[f][ok] != null) { nd[f] = nd[f] || {}; nd[f][j.key] = od[f][ok]; } });
      if (od.lotwhy && od.lotwhy[ok]) nd.lotwhy[j.key] = od.lotwhy[ok];
      j.people.forEach(function (w) {
        if ((od.jobOf || {})[w] !== ok) return;
        if (od.lines[w]) nd.lines[w] = od.lines[w];
        if (od.pbags && od.pbags[ok] && od.pbags[ok][w] != null) { nd.pbags[j.key] = nd.pbags[j.key] || {}; nd.pbags[j.key][w] = od.pbags[ok][w]; }
        if (od.zero && od.zero[w]) { nd.zero = nd.zero || {}; nd.zero[w] = od.zero[w]; }
      });
    });
    nd.ptot = od.ptot || {};
    delete all[pk]; all[c.chit] = nd; EA.local.set(K.draft, all);
    return nd;
  }

  // ---------- 1.125 Buah gugur (timbang): loose fruit keyed within 3 days ----------
  // Brief_Jadual_Kerja_Meliau_Tambahan_2 v1.0 (Yu Chen, 12 Dec 2026, 12:02 pm). Where the clerk keys the work, a day's
  // loose-fruit rows may wait for the mandor's weighing. This sheet takes each waiting worker's bags and kg together,
  // from the mandor's book page dated that day, as NEW work lines for that day (Rule 4: nothing replaced). The Kerani
  // may key up to 3 days after the day; after that only the staff or manager (Tuan Ramnah: his keying is the approval).
  // The office takes these lines for a closed day under the same rule (server lfLateOk_), so the day is not reopened.
  var LF_LATE = 3;
  function lfDue(date) { var d = new Date(date + 'T00:00:00'); d.setDate(d.getDate() + LF_LATE); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function lfMayKey(c, user) { return user.role === 'Staff' || user.role === 'Manager' || (user.role === 'Clerk' && EA.today() <= lfDue(c.date)); }
  EA.fh.lfDue = lfDue;
  EA.fh.LF_LATE = LF_LATE;
  EA.fh.lfMayKey = lfMayKey;
  // The card under a saved day (Jadual Kerja) or on the close: who still waits, the due date, the button.
  EA.fh.lfCard = function (c, user) {
    var wait = EA.fh.lfPending ? EA.fh.lfPending(c) : [];
    if (!wait.length) return '';
    var late = EA.today() > lfDue(c.date), may = lfMayKey(c, user);
    return '<div class="card lf-card' + (late ? ' lf-late' : '') + '"><p class="' + (late ? 'warn' : 'hint') + '"><b>' + EA.t('Buah gugur belum diisi', 'Loose fruit not keyed yet') + ' · ' + esc(niceDate(c.date)) + ' · ' + wait.length + EA.t(' orang', ' people') + '</b><br>' +
      esc(wait.slice(0, 5).map(function (w) { return person(w); }).join(', ') + (wait.length > 5 ? ' +' + (wait.length - 5) : '')) + '<br>' +
      (late ? EA.t('Lewat ' + LF_LATE + ' hari. Tuan Ramnah bertanggungjawab: beliau isi dari buku mandor.', 'Over ' + LF_LATE + ' days. The staff in charge keys it from the mandor\'s book.')
            : EA.t('Isi guni dan kg dari buku mandor sebelum ', 'Key bags and kg from the mandor\'s book by ') + esc(niceDate(lfDue(c.date))) + '.') + '</p>' +
      (may ? '<button type="button" class="btn btn-main" data-lfopen="' + esc(c.chit) + '">' + EA.t('ISI BUAH GUGUR', 'KEY LOOSE FRUIT') + '<small>' + EA.t('Buah gugur (timbang)', 'Loose fruit (weighed)') + '</small></button>' : '') + '</div>';
  };
  EA.fh.lfWire = function (scope, user, after, pool) {
    scope.querySelectorAll('[data-lfopen]').forEach(function (b) {
      b.onclick = function () {
        var list = pool || (EA.fh.estateChits && ctx ? EA.fh.estateChits(ctx.estate) : EA.fh.allChits());
        var c = list.find(function (x) { return x.chit === b.dataset.lfopen; });
        if (c) EA.fh.lfSheet(c, user, after);
      };
    });
  };
  EA.fh.lfSheet = function (c, user, after) {
    var wait = EA.fh.lfPending(c), rowsOf = {};
    (c.rows || []).forEach(function (r) { if (r.status !== 'removed' && r.task_code === 'LF') rowsOf[r.worker_id] = r; });
    var v = {}, late = EA.today() > lfDue(c.date);
    function body() {
      var tot = 0, n = 0, bad = [];
      wait.forEach(function (w) { var x = v[w] || {}; if (!jkBlank(x.kg)) { tot += num(x.kg); n++; } });
      return '<h2 id="sheet-title"><span class="bm">Buah gugur (timbang) · ' + esc(niceDate(c.date)) + '</span><span class="en">Loose fruit (weighed)</span></h2>' +
        '<p class="hint">' + EA.t('Dari muka surat buku mandor bertarikh ', 'From the mandor\'s book page dated ') + esc(niceDate(c.date)) + '. ' +
        EA.t('Isi guni dan kg bersama. Yang belum ditimbang, biarkan kosong.', 'Key bags and kg together. Leave anyone not weighed yet empty.') + '</p>' +
        (late ? '<p class="warn">' + EA.t('Lewat ' + LF_LATE + ' hari · diisi oleh ', 'Over ' + LF_LATE + ' days · keyed by ') + esc(user.name || user.code) + EA.t(' sebagai kelulusan.', ' as the approval.') + '</p>' : '') +
        '<div class="jk-wrap"><table class="jk lf-tab"><thead><tr><th>Pekerja<small>Worker</small></th><th>Guni<small>Bags</small></th><th>kg<small>ditimbang</small></th><th>kg / guni<small>dikira</small></th></tr></thead><tbody>' +
        wait.map(function (w) { var x = v[w] || {}, kb = num(x.bags) > 0 && !jkBlank(x.kg) ? num(x.kg) / num(x.bags) : 0;
          return '<tr><td class="jk-who"><b>' + esc(person(w)) + '</b><small>' + esc(w) + '</small></td>' +
            '<td><input class="jk-in" inputmode="numeric" data-lfb="' + esc(w) + '" value="' + esc(x.bags || '') + '"></td>' +
            '<td><input class="jk-in" inputmode="decimal" data-lfk="' + esc(w) + '" value="' + esc(x.kg || '') + '"></td>' +
            '<td class="mono" data-lfkb="' + esc(w) + '">' + (kb ? kb.toFixed(1) : '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' +
        '<div class="jk-pt"><span class="jk-lh">' + EA.t('Jumlah kg di kaki buku', 'Total kg at the foot of the page') + ':</span><input class="jk-in jk-ptin" inputmode="decimal" id="lf-pt" value="' + esc(v.$pt || '') + '"><span id="lf-pc"></span></div>' +
        '<p class="warn" id="lf-err" hidden></p>' +
        '<div class="actions"><button class="btn btn-main" type="button" id="lf-ok">' + EA.t('SIMPAN', 'SAVE') + '<small>' + EA.t('Simpan buah gugur', 'Save loose fruit') + '</small></button>' +
        '<button class="btn btn-ghost" type="button" id="lf-no">CANCEL<small>BATAL</small></button></div>';
    }
    function sum() { return r2(wait.reduce(function (a, w) { var x = v[w] || {}; return a + (jkBlank(x.kg) ? 0 : num(x.kg)); }, 0)); }
    function paint(s2) {
      wait.forEach(function (w) { var x = v[w] || {}, kb = num(x.bags) > 0 && !jkBlank(x.kg) ? num(x.kg) / num(x.bags) : 0, n = s2.querySelector('[data-lfkb="' + w + '"]');
        if (n) n.innerHTML = kb ? (kb < KGBAG_MIN || kb > KGBAG_MAX ? '<span class="jk-fl bad">' + kb.toFixed(1) + '</span>' : kb.toFixed(1)) : ''; });
      var pc = s2.querySelector('#lf-pc'), pv = String(v.$pt || '').trim(), sm = sum();
      pc.innerHTML = pv === '' ? '<span class="jk-mk jk-chit">' + EA.t('baris = ', 'rows = ') + sm + '</span>' : num(pv) === sm ? '<span class="jk-mk jk-same">✓ ' + EA.t('sama (', 'same (') + sm + ')</span>' : '<span class="jk-mk jk-diff">✗ ' + EA.t('beza ', 'differs by ') + r2(Math.abs(num(pv) - sm)) + ' kg</span>';
    }
    ui().openSheet(body(), function (s2) {
      s2.querySelectorAll('[data-lfb]').forEach(function (i) { i.oninput = function () { (v[i.dataset.lfb] = v[i.dataset.lfb] || {}).bags = i.value.replace(/\D/g, ''); paint(s2); }; });
      s2.querySelectorAll('[data-lfk]').forEach(function (i) { i.oninput = function () { (v[i.dataset.lfk] = v[i.dataset.lfk] || {}).kg = i.value.replace(/[^\d.,]/g, '').replace(',', '.'); paint(s2); }; });
      s2.querySelector('#lf-pt').oninput = function () { v.$pt = this.value.replace(/[^\d.,]/g, '').replace(',', '.'); paint(s2); };
      s2.querySelector('#lf-no').onclick = function () { ui().closeSheet(); };
      paint(s2);
      s2.querySelector('#lf-ok').onclick = function () {
        var err = [], done = wait.filter(function (w) { var x = v[w] || {}; return !jkBlank(x.bags) || !jkBlank(x.kg); });
        if (!lfMayKey(c, user)) err.push(EA.t('Lewat ' + LF_LATE + ' hari: hanya Tuan Ramnah boleh isi.', 'Over ' + LF_LATE + ' days: only the staff in charge can key it.'));
        if (!done.length) err.push(EA.t('Isi sekurang-kurangnya seorang.', 'Key at least one person.'));
        done.forEach(function (w) { var x = v[w]; if (jkBlank(x.bags) || jkBlank(x.kg)) err.push(person(w) + EA.t(': isi guni dan kg bersama', ': key bags and kg together')); });
        if (String(v.$pt || '').trim() === '' || num(v.$pt) !== sum()) err.push(EA.t('Jumlah kg di kaki buku mesti sama dengan baris (', 'The page total must match the rows (') + sum() + ').');
        var e = s2.querySelector('#lf-err');
        if (err.length) { e.hidden = false; e.innerHTML = err.map(esc).join('<br>'); return; }
        var at = new Date().toISOString(), stamp = EA.today() + ' ' + EA.ui.hhmm(new Date()), unit = EA.lists.looseFruitUnit && EA.lists.looseFruitUnit[c.estate] === 'kg' ? 'kg' : 'bag', put = [];
        done.forEach(function (w) {
          var r = rowsOf[w] || {}, x = v[w];
          var ln = { worker_id: w, task_code: 'LF', block: r.block || '', lot: String(r.lots || '').trim(), qty: unit === 'kg' ? String(num(x.kg)) : String(num(x.bags)), unit: unit, bunches: '',
            bags: String(num(x.bags)), note: 'Buah gugur ditimbang kemudian, diisi ' + EA.today() + (late ? ' · lewat ' + LF_LATE + ' hari, diisi ' + (user.name || user.code) : '') + (unit === 'bag' ? ' · ' + num(x.kg) + ' kg' : ''),
            machine: '', meter_start: '', meter_end: '', hours: '' };
          ln.id = EA.save(TAB, ROOM, c.estate, { date: c.date, chit: c.chit, worker_id: ln.worker_id, task_code: 'LF', block: ln.block, lot: ln.lot, qty: ln.qty, unit: ln.unit, bunches: '',
            confirmed_by: user.code, confirmed_at: stamp, note: ln.note, bags: ln.bags, machine: '', meter_start: '', meter_end: '', hours: '',
            work: '', trips: '', meter_dead: '', meter_old_end: '', meter_new_start: '', broke: '' }).id;
          put.push(ln);
        });
        // kept on this phone: the day's later lines, and (on the device that saved the day) inside its saved record,
        // so a later BETULKAN carries them as they stand instead of writing them twice
        var late2 = EA.local.get('fh.lflate', []); late2.push({ chit: c.chit, date: c.date, estate: c.estate, at: at, by: user.code, lines: put }); EA.local.set('fh.lflate', late2.filter(function (x) { return x.date >= daysAgo(40); }));
        var sv = savedFor(c.chit);
        if (sv) {
          put.forEach(function (ln) { sv.rec.lines.push(ln); var dl = (sv.lines || {})[ln.worker_id]; if (dl && dl[0]) { dl[0].bags = ln.bags; dl[0].qty = ln.unit === 'kg' ? ln.qty : String(num(v[ln.worker_id].kg)); } });
          keepSaved(sv);
        }
        if (navigator.onLine && EA.sendLink()) EA.send();
        ui().closeSheet();
        if (ui().toast) ui().toast(EA.t('Buah gugur disimpan: ', 'Loose fruit saved: ') + done.length + EA.t(' orang', ' people'));
        if (after) after();
      };
    });
  };

  function render(container, c) {
    el = container; ctx = c;
    jk = ctx.user.role === 'Clerk' && !!EA.keraniKerja && EA.keraniKerja(ctx.estate);   // 1.123 Jadual Kerja
    rbRoom(rbOn());
    var testing = !EA.roomLive(ctx.room, ctx.estate);
    var head = '<div class="room-top">' +
      '<button type="button" class="back-btn" id="wk-back">‹ BACK<small>‹ BALIK</small></button>' +
      '<div class="grow"><h1>' + EA.t('Kerja harian', 'Day\'s work') + '</h1><span class="brand-sub">' + esc(ctx.estate) + '</span></div>' +
      (testing ? '<span class="test-badge">' + EA.t('UJIAN', 'TEST') + '</span>' : '') + '</div>' + EA.fh.tabs('work', ctx.user) +
      (EA.fh.petak && EA.fh.petak.on(ctx.estate) ? '<a class="link-btn wk-petak" id="wk-petak" href="#field-harvest/petak">' + EA.t('SEMAK PETAK ›', 'CHECK LOTS ›') + '</a>' : '');
    var list = chitsFor(ctx.estate);
    var pick = EA.local.get('fh.workchit', '');
    chit = list.find(function (x) { return x.chit === pick; }) || list[0] || null;
    // 1.123 A1: fetch the estate's chits from the office (switched estates only), and draw again if they changed
    if (EA.fh.refreshOfficeChits && EA.keraniKerja && EA.keraniKerja(ctx.estate) && !render.fetching) {
      render.fetching = true;
      EA.fh.refreshOfficeChits(ctx.estate).then(function (changed) {
        render.fetching = false;
        if (changed && el && document.body.contains(el) && !el.hidden && !el.contains(document.activeElement)) render(el, ctx);
      });
    }
    // 1.135 Bantuan (Brief_Kenapa_Tak_Boleh_Kunci v1.1 §6A case 1, Tuan Ramnah 17 Dec): where the clerk keys the work, the
    // staff who opens Kerja meant today's chit. The card says so and takes him there; the form stays one tap away for a
    // day the clerk is on leave (Prosedur_Harian_Meliau §7: then the staff keys the work himself).
    var bt = EA.bantuan && EA.bantuan.on(ctx.estate);
    if (bt && !jk && (ctx.user.role === 'Staff' || ctx.user.role === 'Manager') && EA.keraniKerja && EA.keraniKerja(ctx.estate) && EA.local.get('fh.selfkey', '') !== EA.today()) {
      el.innerHTML = head + EA.bantuan.card({ key: 'kkstaff', why: ['Kerja ini dikunci oleh kerani. Untuk chit hari ini, tekan CHIT.', 'This work is keyed by the clerk. For today\'s chit, tap CHIT.'],
        more: ['Kerani isi kerja harian pagi esok dari kertas mandor. Petang: semak Lihat dulu, kemudian TUTUP HARI.', 'The clerk keys the day\'s work next morning from the mandor\'s sheet. Afternoon: check Lihat dulu, then TUTUP HARI.'],
        who: 'Clerk', btn: ['TODAY\'S CHIT', 'Chit hari ini'], alt: ['CLERK ON LEAVE · KEY IT MYSELF', 'Kerani cuti · isi sendiri'] });
      $('#wk-back').onclick = function () { location.hash = ''; };
      EA.bantuan.wire(el, { kkstaff: function () { location.hash = 'field-harvest'; } }, { kkstaff: function () { EA.local.set('fh.selfkey', EA.today()); render(el, ctx); } }, ctx.user, ctx.estate);
      return;
    }
    if (!chit && jk && bt) {
      el.innerHTML = head + EA.bantuan.card({ key: 'nochit', why: ['Chit belum sampai ke pejabat', 'The morning chit has not reached the office yet'],
        more: ['Tiada apa disimpan. Staf bertugas perlu tekan HANTAR di telefonnya (perlu isyarat).', 'Nothing is saved. The staff in charge must tap HANTAR on his phone (needs signal).'],
        who: 'Staff', btn: ['TRY AGAIN', 'Cuba lagi'] });
      $('#wk-back').onclick = function () { location.hash = ''; };
      EA.bantuan.wire(el, { nochit: function () { render.fetching = false; if (EA.fh.refreshOfficeChits) EA.fh.refreshOfficeChits(ctx.estate).then(function () { render(el, ctx); }); } }, null, ctx.user, ctx.estate);
      return;
    }
    if (!chit && jk) {
      // 1.123 A2: nothing is saved until the chit has reached the office
      el.innerHTML = head + '<div class="card"><p class="warn"><span class="bm">Chit belum sampai ke pejabat</span><span class="en">The morning chit has not reached the office yet</span></p>' +
        '<p class="hint">' + EA.t('Tiada apa disimpan. Minta Staf bertugas hantar chit (perlu isyarat), kemudian tekan CUBA LAGI.', 'Nothing is saved. Ask the staff in charge to send the chit (needs signal), then tap TRY AGAIN.') + '</p>' +
        '<button type="button" class="btn btn-main" id="wk-retry">TRY AGAIN<small>Cuba lagi</small></button></div>';
      $('#wk-back').onclick = function () { location.hash = ''; };
      $('#wk-retry').onclick = function () { render.fetching = false; if (EA.fh.refreshOfficeChits) EA.fh.refreshOfficeChits(ctx.estate).then(function () { render(el, ctx); }); };
      return;
    }

    if (!chit) {
      el.innerHTML = head + '<div class="card"><p><span class="bm">Tiada chit pagi untuk hari ini atau semalam di telefon ini. Simpan chit pagi dahulu.</span>' +
        '<span class="en">No morning chit for today or yesterday on this phone. Save the morning chit first.</span></p>' +
        '<a class="btn btn-main" href="#field-harvest">MORNING CHIT<small>Chit pagi</small></a></div>';
      $('#wk-back').onclick = function () { location.hash = ''; };
      return;
    }
    var done = savedFor(chit.chit);
    // 1.123 A1: an office chit whose work another phone has already keyed is shown, never keyed a second time here
    if (!done && chit.office && (chit.work || []).length) {
      var kw = chit.work[0], ch1 = list.length > 1 ? '<div class="field"><label for="wk-chit"><span class="bm">Chit</span><span class="en">Which morning chit</span></label><select id="wk-chit" class="text-input">' +
        list.map(function (x) { return '<option value="' + esc(x.chit) + '"' + (x.chit === chit.chit ? ' selected' : '') + '>' + esc(niceDate(x.date) + ' · Chit ' + x.chit.split('-').pop()) + '</option>'; }).join('') + '</select></div>' : '';
      el.innerHTML = head + ch1 + '<p class="msg ok-msg"><span class="bm">Kerja ' + esc(niceDate(chit.date)) + ' sudah dikunci oleh ' + esc(kw.keyedName || kw.keyedBy) + ' ' + esc(String(kw.keyedAt || '').slice(11, 16)) + '</span>' +
        '<span class="en">This day\'s work was keyed on another device. To change it, ask the person who keyed it.</span></p>';
      $('#wk-back').onclick = function () { location.hash = ''; };
      if ($('#wk-chit')) $('#wk-chit').onchange = function () { EA.local.set('fh.workchit', this.value); render(el, ctx); };
      return;
    }
    draft = loadDraft(chit);
    var chooser = list.length > 1 ? '<div class="field"><label for="wk-chit"><span class="bm">Chit</span><span class="en">Which morning chit</span></label><select id="wk-chit" class="text-input">' +
      list.map(function (x) { return '<option value="' + esc(x.chit) + '"' + (x.chit === chit.chit ? ' selected' : '') + '>' + esc(niceDate(x.date) + ' · Chit ' + x.chit.split('-').pop() + ' · ' + x.confirmedAt + (x.fromPlan && !savedFor(x.chit) ? EA.t(' · HARI DIRANCANG', ' · PLANNED DAY') : past(x) ? EA.t(' · BETULKAN', ' · TO FIX') : '')) + '</option>'; }).join('') + '</select></div>' : '';

    if (done && !draft.replacing) {
      el.innerHTML = head + chooser +
        fixBand() + '<p class="msg ok-msg"><span class="bm">Kerja harian untuk chit ini sudah disimpan.</span><span class="en">The day\'s work for this chit is saved.</span></p>' +
        (jk && EA.fh.lfCard ? EA.fh.lfCard(chit, ctx.user) : '') + savedCard(done);
      wireTop();
      if (jk && EA.fh.lfWire) EA.fh.lfWire(el, ctx.user, function () { render(el, ctx); });
      return;
    }
    // v1.75: listed but not keyable — the day is closed (and nothing was saved against this chit, e.g. it was
    // closed as "tiada kerja"), so it is shown and not opened. A closed day changes only through the clerk.
    if (!EA.fh.workChitOpen(chit)) {
      el.innerHTML = head + chooser +
        '<div class="card"><p class="warn">' + EA.t('Hari ini sudah ditutup. Untuk mengubahnya, minta kerani tekan MINTA BETULKAN CHIT.',
          'This day is closed. To change it, ask the clerk to tap MINTA BETULKAN CHIT.') + '</p></div>';
      wireTop();
      return;
    }
    if (!canKey(ctx.user)) { el.innerHTML = head + '<div class="card"><p class="hint">' + EA.t('Pandangan pejabat akan datang kemudian.', 'The office view comes later.') + '</p></div>'; wireTop(); return; }

    var jobs = jobsOf(chit);
    if (jk) { jkView(jobs, testing, chooser); return; }
    var rb = rbOn();
    if (rb) {
      rbDefaults(jobs);
      // v1.92 Rupa Baru: a thin heading, the jobs as one list, the same bands, the same SIMPAN.
      var y0 = window.scrollY;
      rbRoom(true);
      var rbV = rbVis(jobs), rbK = rbOpenJob(rbV), rbAll = rbV.length > 0 && rbV.every(rbTicked), rbLast = !!rbK && rbV.every(function (x) { return x.key === rbK || rbTicked(x); });
      el.innerHTML = '<div class="rb-thin"><button type="button" id="wk-back">‹ ' + (rbK ? EA.t('Senarai kerja', 'Job list') : EA.t('Kerja', 'Work') + ' · ' + esc(niceDate(chit.date))) + '</button><small>' + esc(ctx.estate) + (testing ? ' · ' + EA.t('UJIAN', 'TEST') : '') + '</small></div>' + chooser +
        fixBand() + (EA.fh.dayCloseBand ? EA.fh.dayCloseBand(ctx.estate, ctx.user) : '') +
        (draft.replacing ? '<p class="warn"><span class="bm">Membetulkan kerja harian. Rekod lama kekal; yang baru menggantikannya.</span><span class="en">Correcting the day\'s work. The old record stays; this one replaces it.</span></p>' : '') +
        '<div id="rb-list">' + rbJobs(jobs) + '</div>' +
        (rbK ? '<div class="bottom-bar rb-bb"><p class="hint" id="rb-done-hint" hidden></p><button type="button" class="btn btn-main" id="rb-done" data-k="' + esc(rbK) + '">' + (rbLast ? 'DONE · TO THE LIST ›<small>SIAP · KE SENARAI ›</small>' : 'DONE · NEXT JOB ›<small>SIAP · KERJA SETERUSNYA ›</small>') + '</button></div>'
          : '<details class="card rb-report"><summary>' + EA.t('Laporan petang', 'Evening report') + '</summary><pre class="chit" id="wk-preview"></pre></details>' +
            '<div class="bottom-bar rb-bb">' + (rbAll ? '' : '<p class="hint">' + EA.t('Dibuka bila semua kerja bertanda SIAP. Apa yang diisi sudah disimpan di telefon.', 'Opens when every job is ticked DONE. What you keyed is already kept on this phone.') + '</p>') +
            '<button type="button" class="btn btn-main" id="wk-check"' + (rbAll ? '' : ' disabled') + '>SAVE<small>Simpan kerja harian</small></button></div>');
      window.scrollTo(0, y0);
      wireTop();
      if (rbK) $('#wk-back').onclick = function () { EA.local.set(rbKey(), ''); render(el, ctx); window.scrollTo(0, 0); };
      wireJobs(jobs);
      if (jtOn()) jtWire(jobs);   // v1.113 Jentera
      if ($('#wk-check')) $('#wk-check').onclick = function () { check(jobs); };
      refresh(jobs);
      // 1.111 (crosscheck old / new look): the day-close band is refreshed from the office here too, as in the old look
      if (EA.fh.refreshDayClose && navigator.onLine) EA.fh.refreshDayClose(ctx.estate).then(function (j) { if (j && el && location.hash.indexOf('/work') > 0) { var b = el.querySelector('#wk-dayclose'); var nb = EA.fh.dayCloseBand(ctx.estate, ctx.user); if (b && !nb) b.remove(); } });
      return;
    }
    el.innerHTML = head + chooser +
      '<p class="hint">' + EA.t('Dari chit pagi ', 'From the morning chit of ') + esc(niceDate(chit.date)) + ' · ' + jobs.reduce(function (a, j) { return a + j.people.length; }, 0) + EA.t(' orang bekerja, ', ' people working, ') + jobs.length + EA.t(' kerja.', ' jobs.') + '</p>' +
      fixBand() +
      (EA.fh.dayCloseBand ? EA.fh.dayCloseBand(ctx.estate, ctx.user) : '') +   // v1.43 TUTUP HARI
      (draft.replacing ? '<p class="warn"><span class="bm">Membetulkan kerja harian. Rekod lama kekal; yang baru menggantikannya.</span><span class="en">Correcting the day\'s work. The old record stays; this one replaces it.</span></p>' : '') +
      jobs.map(jobCard).join('') +
      '<section class="card"><h2><span class="inline"><span class="bm">Laporan petang</span> · <span class="en">Evening report</span></span></h2><pre class="chit" id="wk-preview"></pre></section>' +
      '<div class="bottom-bar"><button type="button" class="btn btn-main" id="wk-check">SAVE<small>Simpan kerja harian</small></button></div>';
    wireTop();
    wireJobs(jobs);
    $('#wk-check').onclick = function () { check(jobs); };
    refresh(jobs);
    if (EA.fh.refreshDayClose && navigator.onLine) EA.fh.refreshDayClose(ctx.estate).then(function (j) { if (j && el && location.hash.indexOf('/work') > 0) { var b = el.querySelector('#wk-dayclose'); var nb = EA.fh.dayCloseBand(ctx.estate, ctx.user); if (b && !nb) b.remove(); } });
  }

  function fixBand() {
    if (chit && chit.fromPlan && !chit.held && !savedFor(chit.chit)) return '<p class="plan-band due" id="wk-planband"><b>' + EA.t('KERJA SEBENAR · ', 'ACTUAL WORK · ') + esc(niceDate(chit.date)) + '</b>' +
      '<span>' + EA.t('Hari dirancang, chit sudah disahkan. Kunci kerja sebenar hari itu dari kertas; selepas itu chit hari ini dibuka.', 'A planned day, its chit confirmed. Key that day\'s actual work from the paper; then today\'s chit opens.') + '</span></p>';
    if (!past(chit)) return '';
    // v1.75: the number comes from the one window, not from a 3 typed into the sentence. It said "3 days"
    // for the whole afternoon after the window became 5 — the same fault as a Bahasa line naming an English
    // button: wording that tells the staff something the screen no longer does.
    var n = windowDays();
    // 1.134 (Brief_Kenapa_Tak_Boleh_Kunci v1.1, A3): "dibetulkan atas permintaan kerani" only when the clerk really asked
    // (the chit carries fixAsk). Tuan Ramnah saw it on 17 Dec on an older day nobody had asked about, and was confused.
    if (!chit.fixAsk) return '<p class="warn fix-band" id="wk-fixband"><b>' + esc(niceDate(chit.date)) + '</b> <span class="bm">Hari ' + esc(niceDate(chit.date)) + ' belum ditutup. Kerja hari itu boleh dikunci dalam ' + n + ' hari sahaja.</span>' +
      '<span class="en">' + esc(niceDate(chit.date)) + ' is not closed yet. Its work can be keyed for ' + n + ' days only.</span></p>';
    return '<p class="warn fix-band" id="wk-fixband"><b>' + EA.t('Betulkan · ', 'Fixing · ') + esc(niceDate(chit.date)) + '</b> <span class="bm">Chit hari itu sudah dibetulkan atas permintaan kerani. Kemas kini kerja supaya sama dengan chit. Boleh dibuat dalam ' + n + ' hari sahaja.</span>' +
      '<span class="en">That day\'s chit was fixed at the clerk\'s request. Bring the work up to date so it matches the chit. Open for ' + n + ' days only.</span></p>';
  }

  function progBlock(j) {
    var p = draft.prog[j.key] || {}, lw = lotWhy(j), min = chit ? chit.date : '';
    var others = EA.lists.lotsFor(ctx.estate, j.block).filter(function (l) { return progLots(j).indexOf(l.lot) < 0; });
    // 1.117 (YC Lee, 1 Dec 2026 6:53 am, "both ok"; sample "Road to 9 out of 10" items 2 and 6): in the new look a lot is
    // HABIS or BELUM, as in Tuai and Membaja, and the help is one line with the rest behind "?". The old look keeps its words.
    var nl = rbOn();
    return '<div class="field"><span class="inline">' + (nl ? '<span class="bm">Petak habis?</span> · <span class="en">Is each lot finished?</span>' : '<span class="bm">Petak siap?</span> · <span class="en">Is each lot finished?</span>') + '</span>' +
      (nl ? ui().help(EA.t('Tekan HABIS atau BELUM untuk setiap petak.', 'Tap DONE or NOT YET for each lot.'), EA.t('Kerja dikira ikut petak yang habis. Petak belum habis: pilih sebab dan bila disambung.', 'Work counts by finished lot. A lot not finished: choose why and when it continues.')) :
      '<p class="hint">' + EA.t('Kerja dikira ikut petak yang siap. Petak belum siap: pilih sebab dan bila disambung.', 'Work counts by finished lot. A lot not finished: choose why and when it continues.') + '</p>') +
      progLots(j).map(function (lot) {
        var v = String(p[lot] == null ? '' : p[lot]), w = lw[lot] || {};
        var row = '<div class="wline"><b class="mono">' + esc(lot) + '</b><span class="hint">' + lotHa(lot).toFixed(2) + ' Ha</span>' +
          '<div class="seg"><button type="button" data-lj="' + j.key + '" data-ll="' + esc(lot) + '" data-lv="Y" aria-pressed="' + (v === '100') + '" style="min-width:84px">' + (nl ? EA.t('HABIS', 'DONE') : EA.t('SIAP', 'DONE')) + '</button>' +
          '<button type="button" data-lj="' + j.key + '" data-ll="' + esc(lot) + '" data-lv="N" aria-pressed="' + (v === '0') + '" style="min-width:' + (nl ? 84 : 110) + 'px">' + (nl ? EA.t('BELUM', 'NOT YET') : EA.t('BELUM SIAP', 'NOT DONE')) + '</button></div></div>';
        var ed = v === '100' && !draft.manual[j.key] ? earlierDays(j.task, lot) : [];
        if (ed.length) {
          var days = ed.map(function (x) { return niceShort(x.s.date); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
          var today = j.people.filter(function (w) { return (who(j)[w] || []).indexOf(lot) >= 0; }).length;
          row += '<p class="hint" data-settle="' + j.key + '|' + esc(lot) + '">' + EA.t('Belum siap sejak ', 'Not finished since ') + esc(days.join(', ')) + ' (' + ed.length + EA.t(' orang-hari). Ha petak dibahagi: ', ' person-days). The lot\'s Ha is shared: ') +
            lotHa(lot).toFixed(2) + ' ÷ ' + (ed.length + today) + EA.t(' orang-hari', ' person-days') + '</p>';
        }
        if (v === '0') row += '<div class="wline lot-why"><div class="seg">' +
          '<button type="button" data-lwhy="' + j.key + '|' + esc(lot) + '|rain" aria-pressed="' + (w.why === 'rain') + '">' + EA.t('Hujan', 'Rain') + '</button>' +
          '<button type="button" data-lwhy="' + j.key + '|' + esc(lot) + '|other" aria-pressed="' + (w.why === 'other') + '">' + EA.t('Sebab lain', 'Other') + '</button></div>' +
          (w.why === 'rain' ? '<div class="seg lot-rain">' + rainKinds(j.task).map(function (r) {
            return '<button type="button" data-lrain="' + j.key + '|' + esc(lot) + '|' + r.code + '" aria-pressed="' + (w.rain === r.code) + '">' + esc(EA.t(r.bm.replace(/^Hujan — /, ''), r.en.replace(/^Rain — /, ''))) + '</button>';
          }).join('') + '</div><div class="seg lot-lost">' + (EA.lists.lostDay || []).map(function (o) {
            return '<button type="button" data-llost="' + j.key + '|' + esc(lot) + '|' + o.v + '" aria-pressed="' + (Number(w.lost) === o.v) + '">' + esc(EA.t(o.bm, o.en)) + '</button>';
          }).join('') + '</div>' : '') +
          '<input class="text-input" data-lwnote="' + j.key + '|' + esc(lot) + '" value="' + esc(w.note || '') + '" placeholder="' + EA.t('sebab (cth hujan 10 pagi)', 'why (e.g. rain at 10am)') + '">' +
          '<label class="inline-label">' + EA.t('Sambung bila ', 'Continue on ') + '<input type="date" class="text-input" data-lwuntil="' + j.key + '|' + esc(lot) + '" min="' + esc(min) + '" value="' + esc(w.until || '') + '"></label></div>';
        return row;
      }).join('') +
      (others.length ? '<div class="wline"><select class="text-input" data-paddlot="' + j.key + '"><option value="">' + EA.t('+ Petak lain', '+ Another lot') + '</option>' +
        others.map(function (l) { return '<option>' + l.lot + '</option>'; }).join('') + '</select></div>' : '') + '</div>';
  }

  function bagBox(j, w) {
    if (!isBagJob(j)) return '';
    return '<div class="wline"><label class="inline-label">' + EA.t('Beg baja ', 'Bags ') + '<input class="qty" inputmode="numeric" data-pbag="' + j.key + '|' + w + '" value="' + esc(pbags(j)[w] || '') + '"></label></div>';
  }
  function jobCard(j) {
    var k = kind(j.task, j.block), sec = EA.lists.sectionOf(j.task), st = draft.status[j.key] || { done: '', reason: '' };
    if (auto(j)) shareOut(j);
    var mach = EA.lists.MACHINE_JOBS.indexOf(j.task) >= 0;
    var spm = EA.lists.splitMach(ctx.estate, j.lots);
    var lotsText = mach ? EA.t('Jentera ', 'Machine ') + spm.mach.map(function (m) { var x = EA.lists.machinesFor(ctx.estate).find(function (y) { return y.id === m; }); return x ? EA.t(x.bm, x.en) : m; }).join(', ') + (spm.lots.length ? ' · ' + EA.t('Petak ', 'Lots ') + spm.lots.join(', ') : '')
      : j.lots.length ? EA.t('Petak ', 'Lot ') + j.lots.join(', ') + (isDurianBlock(j.block) ? EA.t(' · ikut hari', ' · by the day') : ' · ' + jobTotals(j).planHa.toFixed(2) + ' Ha') : '';
    var lines = j.people.map(function (w) {
      var wl = draft.lines[w] || [];
      if (auto(j)) {
        var tot = wl.reduce(function (a, l) { return a + num(l.qty); }, 0), on = who(j)[w] || [];
        return '<div class="wrow"><div class="who-w"><b>' + esc(person(w)) + '</b><span class="en">' + esc(w) + '</span></div>' +
          '<div class="mono" data-share="' + w + '">' + (Math.round(tot * 1000) / 1000) + ' Ha</div>' +
          '<div class="job" style="display:block"><div class="picks wk-lots">' + chosenLots(j).map(function (n) {
            var nd = (draft.prog[j.key] || {})[n] === '0';
            return '<button type="button" class="pick" data-wholot="' + j.key + '|' + w + '|' + esc(n) + '" aria-pressed="' + (on.indexOf(n) >= 0) + '"><b>' + esc(n) + '</b>' + (nd ? '<small>' + EA.t('belum siap', 'not done') + '</small>' : '') + '</button>'; }).join('') + '</div>' +
          bagBox(j, w) + '</div></div>';
      }
      var rows = k === 'ticket' ? '<span class="hint">' + EA.t('Ikut tiket kilang', 'From the mill ticket') + '</span>' :
        wl.map(function (l, i) {
          // v1.34.1 (Yu Chen, 23 Oct): a day-paid job picks several lots, or all (one tractor and loader cover a
          // harvester team's lots in a day); the chosen lots are kept together on one line.
          if (k === 'day' && j.lots.length > 1 && EA.lists.MACHINE_JOBS.indexOf(j.task) < 0) {
            var on = String(l.lot || '').split(' ').filter(Boolean);
            var chips = '<div class="picks wk-lots"><button type="button" class="pick" data-w="' + w + '" data-i="' + i + '" data-alllots="1" aria-pressed="' + (on.length === j.lots.length) + '"><b>' + EA.t('SEMUA', 'ALL') + '</b><small>' + j.lots.length + EA.t(' petak', ' lots') + '</small></button>' +
              j.lots.map(function (n) { return '<button type="button" class="pick" data-w="' + w + '" data-i="' + i + '" data-onelot="' + esc(n) + '" aria-pressed="' + (on.indexOf(n) >= 0) + '"><b>' + esc(n) + '</b></button>'; }).join('') + '</div>';
            return '<div class="wline">' + chips + '</div><div class="wline"><div class="seg"><button type="button" data-w="' + w + '" data-i="' + i + '" data-day="1" aria-pressed="' + (l.qty === '1') + '">1</button><button type="button" data-w="' + w + '" data-i="' + i + '" data-day="0.5" aria-pressed="' + (l.qty === '0.5') + '">½</button></div> hari</div>';
          }
          // v1.88 (Yu Chen, 23 Nov 2026: "Lot that already choose for
          // the task still able to see. If we have big group it take time to see all the task number.").
          // Measured on a 16-man gang over 5 lots: 16 dropdowns, 3,768px of screen, and nothing anywhere
          // showing which lots are already covered. A dropdown hides its options until it is opened, so the
          // staff cannot see what is left without opening all sixteen of them one at a time.
          // Chips instead, one tap, with the number of men already on each lot written under it. A lot
          // nobody is on yet is marked kosong, so what is left can be read at a glance.
          var lotSel = EA.lists.MACHINE_JOBS.indexOf(j.task) >= 0 ? '' : j.lots.length > 1 ? (function () {
            var count = {};
            j.lots.forEach(function (n) { count[n] = 0; });
            j.people.forEach(function (ww) {
              (draft.lines[ww] || []).forEach(function (ll) { if (ll.lot && count[ll.lot] !== undefined) count[ll.lot]++; });
            });
            return '<div class="picks wk-lotpick">' + j.lots.map(function (n) {
              var c = count[n], mine = n === l.lot;
              return '<button type="button" class="pick lotp' + (c ? '' : ' lotp-free') + '" data-w="' + w + '" data-i="' + i + '" data-pick-lot="' + esc(n) + '" aria-pressed="' + mine + '"><b>' + esc(n) + '</b><small>' +
                (c ? c + EA.t(' org', ' on it') : EA.t('kosong', 'nobody')) + '</small></button>';
            }).join('') + '</div>';
          })() : (j.lots[0] ? '<span class="mono">' + esc(j.lots[0]) + '</span>' : '');
          var input = k === 'day'
            ? '<div class="seg"><button type="button" data-w="' + w + '" data-i="' + i + '" data-day="1" aria-pressed="' + (l.qty === '1') + '">1</button><button type="button" data-w="' + w + '" data-i="' + i + '" data-day="0.5" aria-pressed="' + (l.qty === '0.5') + '">½</button></div> hari'
            // v1.75: an empty box used to show a grey 0, which reads as a keyed zero (Yu Chen, 19 Nov: the
            // boxes looked already answered). Blank now looks blank; a real zero still needs a reason.
            : '<input class="qty" inputmode="decimal" data-w="' + w + '" data-i="' + i + '" data-f="' + (k === 'bunches' ? 'bunches' : 'qty') + '" value="' + esc(k === 'bunches' ? l.bunches : l.qty) + '" placeholder=""> ' + esc(unitLabel(j.task, j.block));
          var meter = isOp(j) ? '<div class="wline"><label class="inline-label">' + EA.t('Meter jam mula ', 'Hour meter start ') + '<input class="qty" inputmode="decimal" data-w="' + w + '" data-i="' + i + '" data-f="ms" value="' + esc(l.ms || '') + '"></label>' +
            '<label class="inline-label">' + EA.t(' tamat ', ' end ') + '<input class="qty" inputmode="decimal" data-w="' + w + '" data-i="' + i + '" data-f="me" value="' + esc(l.me || '') + '"></label>' +
            '<span class="mono" data-hrs="' + w + '|' + i + '">= ' + hoursOf(l) + EA.t(' jam', ' hours') + '</span></div>' : '';
          return '<div class="wline">' + lotSel + input + (i > 0 ? '<button type="button" class="link-btn" data-w="' + w + '" data-del="' + i + '">' + EA.t('buang', 'remove') + '</button>' : '') + '</div>' + meter;
        }).join('') + (j.lots.length > 1 && k !== 'day' ? '<button type="button" class="link-btn" data-w="' + w + '" data-add="1">' + EA.t('+ petak lain', '+ another lot') + '</button>' : '') + bagBox(j, w) +
        // v1.75 (Yu Chen, 19 Nov: "Say I wan to change this havestor to no work. No button."). The T/S/C
        // choice existed since 1.74 but only appeared AFTER pressing SIMPAN, and only for a man whose box was
        // left empty — so standing in front of his name there was nothing to press, and "1 tandan" was the
        // cheaper path. The row now carries the same question. It opens the same card and writes the same
        // correction to the same morning chit; BETULKAN is unchanged. Two doors, one room.
        (askable(j) ? '<button type="button" class="link-btn wk-away" data-awayw="' + esc(w) + '" data-awayj="' + esc(j.key) + '">' + EA.t('tidak hadir / tiada kerja', 'absent / no work') + '</button>' : '');
      return '<div class="wrow"><div class="who-w"><b>' + esc(person(w)) + '</b><span class="en">' + esc(w) + '</span></div><div></div><div class="job" style="display:block">' + rows + '</div></div>';
    }).join('');
    // v1.80: the mandor has no box, and now the screen says so. He sat directly under the ISI box with
    // nothing to press and no word of explanation, so the box read as his — which is exactly how Yu Chen
    // read it. The close was taught the same rule in 1.79; this is the staff's side of it.
    lines = j.mandors.map(function (m) {
      return '<div class="wrow"><div class="who-w"><b>' + esc(person(m)) + '</b><span class="en">' + esc(m) + ' · Mandor · ' + EA.t('ikut kumpulan', 'goes by the gang') + '</span>' +
        '<span class="hint wk-nobox">' + EA.t('Tiada angka untuk mandor — dia menyelia.', 'No number to key for the mandor — he supervises.') + '</span></div><div></div></div>';
    }).join('') + lines;
    return '<section class="card" data-job="' + j.key + '"><h2>' + esc(sec.code + '. ' + jobName(j.task)) + (j.block ? ' · Blok ' + esc(j.block) : '') + '</h2>' +
      '<p class="hint">' + esc(j.task) + (lotsText ? ' · ' + esc(lotsText) : '') + (j.mandor ? ' · Mandor ' + esc(person(j.mandor)) : '') + '</p>' +
      (j.ask ? '<p class="hint warn-t"><b>' + EA.t('Kerja lain · minta lulus Pengurus', 'Other work · Assistant Manager to approve') + '</b> · ' + esc(j.ask) + '</p>' : '') +
      (j.task === 'MAN' ? '<div class="wline"><label class="inline-label">' + EA.t('Dos baja (kg sepokok) ', 'Dose (kg per palm) ') + '<input class="qty" inputmode="decimal" data-dose="' + j.key + '" value="' + esc((draft.dose || {})[j.key] || '') + '"></label>' +
        '<span class="hint">' + EA.t('ikut program baja', 'from the manuring programme') + '</span></div>' : '') +
      (isHa(j) ? progBlock(j) +
        // 1.116 (YC Lee, 30 Nov 2026 8:57 pm; sample "Sampel 6 Pembaikan" item 4): in the new look SAMA SEMUA PETAK is one
        // wide button above the people, the usual answer, so it is not lost beside ISI HA SENDIRI.
        (rbOn() && auto(j) && j.people.length > 1 ? '<button type="button" class="rb-all ghost" data-allwho="' + j.key + '">' + EA.t('SAMA SEMUA PETAK · semua orang', 'SAME LOTS FOR EVERYONE') + '</button>' : '') +
        '<div class="wline"><span class="hint">' + (auto(j) ? EA.t('Tekan petak yang dibuat oleh setiap orang. Petak yang dikongsi dibahagi antara mereka.', 'Tap the lots each person worked. A shared lot is split among them.') : EA.t('Ha diisi seorang-seorang.', 'Ha keyed per person.')) + '</span>' +
        (auto(j) && j.people.length > 1 && !rbOn() ? '<button type="button" class="btn btn-ghost" data-allwho="' + j.key + '">SAME FOR ALL<small>Sama semua petak</small></button>' : '') +
        '<button type="button" class="btn btn-ghost" data-manual="' + j.key + '">' + (auto(j) ? 'KEY HA<small>Isi Ha sendiri</small>' : 'BY LOT<small>Ikut petak</small>') + '</button></div>' : '') +
      // v1.80 (Yu Chen, 20 Nov 2026, looking at Blok 02: "Is this to fill mandore? It should total up the
      // number by the whole harvesting Geng"). Two answers, both on this line and the next.
      // ISI copies ONE number into every empty box. On harvesting that can only ever be wrong: every
      // harvester cuts a different number, which is what piece rate means. The screen was inviting the gang
      // total to be typed here — 872 tandan into 16 men is 13,952 tandan and it is pay. So k !== 'bunches'.
      (k !== 'ticket' && k !== 'day' && k !== 'bunches' && !auto(j) && !isHa(j) ? '<div class="wline"><span class="hint">' + EA.t('Isi sama untuk semua yang kosong:', 'Fill the same for everyone empty:') + '</span><input class="qty" inputmode="decimal" data-fill="' + j.key + '" placeholder="0"> ' + esc(unitLabel(j.task, j.block)) + '<button type="button" class="btn btn-ghost" data-fillgo="' + j.key + '">FILL<small>Isi</small></button></div>' : '') +
      // The gang total he was looking for already existed — measured 2,500px below this point, past all
      // sixteen men, where nobody on a phone has ever scrolled. It comes up here, under the block heading,
      // so it adds up in front of the mandor as he keys and he can check it against his own paper before
      // SIMPAN. Same element, same updater; only where it sits has changed.
      // Only the total comes up. The flags stayed behind on purpose: they are one amber line per man who is
      // under target, so on a poor day sixteen of them would sit between the heading and the first name and
      // push the men off the screen — the very fault being fixed. They belong at the end, where they are read.
      '<p class="wk-total" data-tot="' + j.key + '"></p>' +
      '<div class="rows">' + lines + '</div>' +
      '<div data-flags="' + j.key + '"></div>' +
      (isHa(j) ? '<p class="hint" data-hastat="' + j.key + '"></p>' : '<div class="field"><span class="inline"><span class="bm">Kerja ini</span> · <span class="en">This job</span></span>' +
        '<div class="seg"><button type="button" data-st="' + j.key + '" data-v="Y" aria-pressed="' + (st.done === 'Y') + '" style="min-width:110px">' + EA.t('SIAP', 'DONE') + '</button>' +
        '<button type="button" data-st="' + j.key + '" data-v="N" aria-pressed="' + (st.done === 'N') + '" style="min-width:' + (rbOn() ? 110 : 140) + 'px">' + (rbOn() ? EA.t('BELUM', 'NOT YET') : EA.t('BELUM SIAP', 'NOT DONE')) + '</button></div></div>' +
        // 1.117 (YC Lee, 1 Dec 2026 5:44 pm, "ok"; Ferezelly at Sugut): in the old look SIAP sends every lot of the tractor
        // fully to the ramp. When fruit is left, BELUM SIAP, and the bunches that went are keyed in RAMP & LORI.
        (j.task === 'ITF' && !rbOn() ? '<p class="hint">' + EA.t('Ada buah tinggal di ladang? Pilih BELUM SIAP, kemudian isi tandan di RAMP & LORI.', 'Fruit left in the field? Choose NOT DONE, then key the bunches in RAMP & LORRY.') + '</p>' : '') +
      '<div class="field" data-reasonbox="' + j.key + '"' + (st.done === 'N' ? '' : ' hidden') + '><label><span class="bm">Sebab & tindakan</span><span class="en">Why, and what will be done (counter-measure)</span></label>' +
        '<textarea class="text-input" rows="2" data-reason="' + j.key + '" placeholder="' + EA.t('cth: hujan 2 petang; sambung esok dengan 2 orang lagi', 'e.g. rain at 2pm; continue tomorrow with 2 more people') + '">' + esc(st.reason) + '</textarea></div>') +
      '</section>';
  }

  function wireTop() {
    $('#wk-back').onclick = function () { location.hash = ''; };
    var wc = $('#wk-close');
    if (wc) wc.onclick = function () { EA.local.set('fh.daypick', wc.dataset.date); location.hash = '#field-harvest/close'; };
    var sel = $('#wk-chit');
    if (sel) sel.onchange = function () { EA.local.set('fh.workchit', this.value); render(el, ctx); };
    var fix = $('#wk-fix');
    if (fix) fix.onclick = function () {
      var s = savedFor(chit.chit);
      draft = { chit: chit.chit, lines: JSON.parse(JSON.stringify(s.lines)), status: JSON.parse(JSON.stringify(s.status)), checker: s.checker, replacing: s.chit,
                prog: JSON.parse(JSON.stringify(s.prog || {})), manual: JSON.parse(JSON.stringify(s.manual || {})), bags: JSON.parse(JSON.stringify(s.bags || {})), chitRev: s.chitRev || 1,
                who: s.who ? JSON.parse(JSON.stringify(s.who)) : null, pbags: JSON.parse(JSON.stringify(s.pbags || {})), dose: JSON.parse(JSON.stringify(s.dose || {})), lotwhy: JSON.parse(JSON.stringify(s.lotwhy || {})),
                hlot: JSON.parse(JSON.stringify(s.hlot || {})), clot: JSON.parse(JSON.stringify(s.clot || {})), rbTick: JSON.parse(JSON.stringify(s.rbTick || {})), jm: JSON.parse(JSON.stringify(s.jm || {})),
                tlot: JSON.parse(JSON.stringify(s.tlot || {})), jk: s.jk || 0, gal: JSON.parse(JSON.stringify(s.gal || {})), jkMode: JSON.parse(JSON.stringify(s.jkMode || {})), ptot: JSON.parse(JSON.stringify(s.ptot || {})) };
      normProg(draft);
      if (!draft.who) { draft.who = {}; jobsOf(chit).forEach(function (j) { if (isHa(j)) draft.who[j.key] = allWho(j, draft); }); }
      keepDraft(); render(el, ctx);
    };
    var view = $('#wk-view');
    if (view) view.onclick = function () { showReport(savedFor(chit.chit)); };
  }

  function wireJobs(jobs) {
    if (rbOn()) rbWire(jobs);
    var jobOfW = {};
    jobs.forEach(function (j) { j.people.forEach(function (w) { jobOfW[w] = j; }); });
    el.querySelectorAll('[data-f]').forEach(function (inp) {
      var ev = inp.tagName === 'SELECT' ? 'onchange' : 'oninput';
      inp[ev] = function () {
        var l = draft.lines[inp.dataset.w][Number(inp.dataset.i)];
        l[inp.dataset.f] = inp.dataset.f === 'lot' ? inp.value : inp.value.replace(/[^\d.,]/g, '');
        keepDraft(); refresh(jobs);
      };
    });
    // v1.88: the chips write exactly what the dropdown wrote, into the same draft. Tapping a man's own lot
    // again clears it, which the dropdown did through its blank first line.
    el.querySelectorAll('[data-pick-lot]').forEach(function (b) {
      b.onclick = function () {
        var l = draft.lines[b.dataset.w][Number(b.dataset.i)];
        l.lot = l.lot === b.dataset.pickLot ? '' : b.dataset.pickLot;
        var o = b.closest('[data-rbopen]'); if (o) rbFocus = o.dataset.rbopen + '|' + b.dataset.w + '|' + (b.dataset.i || 0);
        keepDraft(); render(el, ctx);
      };
    });
    el.querySelectorAll('[data-day]').forEach(function (b) {
      b.onclick = function () {
        draft.lines[b.dataset.w][Number(b.dataset.i)].qty = b.dataset.day;
        b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        keepDraft(); refresh(jobs);
      };
    });
    el.querySelectorAll('[data-alllots],[data-onelot]').forEach(function (b) {
      b.onclick = function () {
        var j = jobs.find(function (x) { return x.people.indexOf(b.dataset.w) >= 0 && kind(x.task, x.block) === 'day'; });
        var l = draft.lines[b.dataset.w][Number(b.dataset.i)], on = String(l.lot || '').split(' ').filter(Boolean);
        if (b.dataset.alllots) on = on.length === j.lots.length ? [] : j.lots.slice();
        else { var at = on.indexOf(b.dataset.onelot); if (at >= 0) on.splice(at, 1); else on.push(b.dataset.onelot); }
        l.lot = j.lots.filter(function (n) { return on.indexOf(n) >= 0; }).join(' ');
        keepDraft(); render(el, ctx);
      };
    });
    el.querySelectorAll('[data-add]').forEach(function (b) {
      b.onclick = function () { draft.lines[b.dataset.w].push({ lot: '', qty: '', bunches: '' }); if (b.closest('[data-rbopen]')) rbSeeLot = b.dataset.w; keepDraft(); render(el, ctx); };
    });
    el.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () { draft.lines[b.dataset.w].splice(Number(b.dataset.del), 1); keepDraft(); render(el, ctx); };
    });
    // v1.75: the row's own "tidak hadir / tiada kerja" opens the SAME card SIMPAN opens, for this one man.
    el.querySelectorAll('[data-awayw]').forEach(function (b) {
      b.onclick = function () {
        var j = jobs.find(function (x) { return x.key === b.dataset.awayj; });
        if (!j) return;
        askMissing(jobs, [missEntry(j, b.dataset.awayw)], b.dataset.awayw);
      };
    });
    el.querySelectorAll('[data-fillgo]').forEach(function (b) {
      b.onclick = function () {
        var key = b.dataset.fillgo, v = el.querySelector('[data-fill="' + key + '"]').value.replace(/[^\d.,]/g, '');
        if (!v) return;
        var j = jobs.find(function (x) { return x.key === key; }), f = kind(j.task, j.block) === 'bunches' ? 'bunches' : 'qty';
        j.people.forEach(function (w) { draft.lines[w].forEach(function (l) { if (!l[f]) l[f] = v; }); });
        keepDraft(); render(el, ctx);
      };
    });
    function jobByKey(key) { return jobs.find(function (x) { return x.key === key; }); }
    el.querySelectorAll('[data-lj]').forEach(function (b) {
      b.onclick = function () {
        var j = jobByKey(b.dataset.lj); draft.prog[j.key] = draft.prog[j.key] || {};
        draft.prog[j.key][b.dataset.ll] = b.dataset.lv === 'Y' ? '100' : '0';
        shareOut(j); syncHaStatus(j); keepDraft(); render(el, ctx);
      };
    });
    el.querySelectorAll('[data-lwhy]').forEach(function (b) {
      b.onclick = function () { var x = b.dataset.lwhy.split('|'), j = jobByKey(x[0]), lw = lotWhy(j); lw[x[1]] = lw[x[1]] || {}; lw[x[1]].why = x[2]; syncHaStatus(j); keepDraft(); render(el, ctx); };
    });
    el.querySelectorAll('[data-lrain],[data-llost]').forEach(function (b) {
      b.onclick = function () { var x = (b.dataset.lrain || b.dataset.llost).split('|'), j = jobByKey(x[0]), lw = lotWhy(j); lw[x[1]] = lw[x[1]] || {};
        if (b.dataset.lrain) lw[x[1]].rain = x[2]; else lw[x[1]].lost = Number(x[2]); syncHaStatus(j); keepDraft(); render(el, ctx); };
    });
    el.querySelectorAll('[data-lwnote],[data-lwuntil]').forEach(function (i) {
      i[i.type === 'date' ? 'onchange' : 'oninput'] = function () {
        var x = (i.dataset.lwnote || i.dataset.lwuntil).split('|'), j = jobByKey(x[0]), lw = lotWhy(j); lw[x[1]] = lw[x[1]] || {};
        lw[x[1]][i.dataset.lwnote ? 'note' : 'until'] = i.value; syncHaStatus(j); keepDraft(); refresh(jobs);
      };
    });
    el.querySelectorAll('[data-paddlot]').forEach(function (s) {
      s.onchange = function () {
        if (!this.value) return; var k = s.dataset.paddlot;
        draft.prog[k] = draft.prog[k] || {}; draft.prog[k][this.value] = '';
        draft.added = draft.added || {}; draft.added[k] = (draft.added[k] || []).concat([this.value]);
        keepDraft(); render(el, ctx);
      };
    });
    el.querySelectorAll('[data-manual]').forEach(function (b) {
      b.onclick = function () { var key = b.dataset.manual; draft.manual[key] = !draft.manual[key]; if (!draft.manual[key]) shareOut(jobByKey(key)); keepDraft(); render(el, ctx); };
    });
    el.querySelectorAll('[data-wholot]').forEach(function (b) {
      b.onclick = function () {
        var x = b.dataset.wholot.split('|'), j = jobByKey(x[0]), wh = who(j), on = wh[x[1]] = (wh[x[1]] || []).slice(), at = on.indexOf(x[2]);
        if (at >= 0) on.splice(at, 1); else on.push(x[2]);
        shareOut(j); keepDraft(); render(el, ctx);
      };
    });
    el.querySelectorAll('[data-allwho]').forEach(function (b) {
      b.onclick = function () {
        var j = jobByKey(b.dataset.allwho), wh = who(j), d = chosenLots(j), snap = rbSnap();
        var full = j.people.every(function (w) { return d.every(function (l) { return (wh[w] || []).indexOf(l) >= 0; }); });
        j.people.forEach(function (w) { wh[w] = full ? [] : d.slice(); });
        shareOut(j); keepDraft(); render(el, ctx);
        if (!full) rbUndo(snap, EA.t('Sama semua petak · ', 'Same lots · ') + j.people.length + EA.t(' orang', ' people'));
      };
    });
    el.querySelectorAll('[data-pbag]').forEach(function (i) {
      i.oninput = function () { var x = i.dataset.pbag.split('|'); pbags(jobByKey(x[0]))[x[1]] = i.value.replace(/\D/g, ''); keepDraft(); refresh(jobs); };
    });
    el.querySelectorAll('[data-dose]').forEach(function (i) {
      i.oninput = function () { draft.dose = draft.dose || {}; draft.dose[i.dataset.dose] = i.value.replace(/[^\d.,]/g, ''); keepDraft(); refresh(jobs); };
    });
    el.querySelectorAll('[data-bags]').forEach(function (i) {
      i.oninput = function () { draft.bags = draft.bags || {}; draft.bags[i.dataset.bags] = i.value.replace(/\D/g, ''); keepDraft(); refresh(jobs); };
    });
    el.querySelectorAll('[data-st]').forEach(function (b) {
      b.onclick = function () {
        var key = b.dataset.st;
        draft.status[key] = draft.status[key] || { done: '', reason: '' };
        draft.status[key].done = b.dataset.v;
        b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        el.querySelector('[data-reasonbox="' + key + '"]').hidden = b.dataset.v !== 'N';
        keepDraft(); refresh(jobs);
      };
    });
    el.querySelectorAll('[data-reason]').forEach(function (t) {
      t.oninput = function () { draft.status[t.dataset.reason].reason = t.value; keepDraft(); refresh(jobs); };
    });
  }

  function refresh(jobs) {
    jobs.forEach(function (j) {
      syncHaStatus(j);
      var hs = el.querySelector('[data-hastat="' + j.key + '"]'), st0 = draft.status[j.key] || {};
      if (hs) hs.innerHTML = '<b>' + (st0.done === 'Y' ? EA.t(rbOn() ? 'Kerja ini SIAP (semua petak habis)' : 'Kerja ini SIAP (semua petak siap)', 'Job DONE (every lot finished)') : st0.done === 'N' ? EA.t(rbOn() ? 'Kerja ini BELUM (ada petak belum habis)' : 'Kerja ini BELUM SIAP', 'Job NOT DONE') + '</b> · ' + esc(st0.reason) + '<b>' : EA.t('Pilih SIAP / BELUM SIAP bagi setiap petak', 'Mark each lot')) + '</b>';
      var t = jobTotals(j), k = kind(j.task, j.block);
      var orang = EA.t(' orang · ', ' people · ');
      var line = k === 'bunches' ? j.people.length + orang + t.bunches + EA.t(' tandan · purata ', ' bunches · average ') + (j.people.length ? Math.round(t.bunches / j.people.length) : 0) + EA.t(' seorang', ' each')
        : k === 'day' ? j.people.length + orang + t.qty + EA.t(' hari', ' days')
        : k === 'ticket' ? j.people.length + orang + EA.t('tan ikut tiket kilang', 'tonnes per mill ticket')
        : j.people.length + orang + t.qty + ' ' + unitLabel(j.task, j.block) + (task(j.task).unit === 'Ha' && t.planHa ? EA.t(' daripada ', ' of ') + t.planHa.toFixed(2) + EA.t(' Ha dirancang', ' Ha planned') : '');
      if (t.bags != null) line += ' · ' + t.bags + EA.t(' beg', ' bags');
      if (isOp(j)) line += ' · ' + t.hours + EA.t(' jam', ' hours');
      if (t.target && t.actual != null) line += ' · ' + EA.t('sasaran ', 'target ') + t.target.total + ' ' + t.tunit;
      var tot = el.querySelector('[data-tot="' + j.key + '"]'); if (tot) tot.textContent = EA.t('Jumlah: ', 'Total: ') + line;
      var fl = el.querySelector('[data-flags="' + j.key + '"]');
      if (fl) fl.innerHTML = t.flags.map(function (f) { return '<p class="flag' + (f.bad ? ' bad' : '') + '">' + esc(f.text) + '</p>'; }).join('');
    });
    el.querySelectorAll('[data-hrs]').forEach(function (sp) { var x = sp.dataset.hrs.split('|'), l = (draft.lines[x[0]] || [])[Number(x[1])]; if (l) sp.textContent = '= ' + hoursOf(l) + EA.t(' jam', ' hours'); });
    if (rbOn()) rbRefresh(jobs);
    var pv = $('#wk-preview'); if (pv) pv.textContent = reportText(buildRecord(EA.t('(belum disimpan)', '(not saved yet)'), EA.ui.hhmm(new Date()), draft.checker));
  }

  // ---------- check, confirm, save ----------
  function problems(jobs) {
    var p = [];
    jobs.forEach(syncHaStatus);
    if (jk) { jobs.forEach(jkSync); jkProblems(jobs).forEach(function (x) { p.push(x); }); }
    if (rbOn()) jobs.forEach(function (j) { if (j.task === 'ITF' || j.task === 'LFF') rbColSync(j); else if (rbHarvest(j)) rbSync(j); });   // v1.95
    jobs.forEach(function (j) {
      var k = kind(j.task, j.block), st = draft.status[j.key] || {};
      if (auto(j)) {
        var pg = draft.prog[j.key] || {}, lw = lotWhy(j);
        var unset = progLots(j).filter(function (l) { return String(pg[l] == null ? '' : pg[l]) === ''; });
        if (!jk && (!progLots(j).length || unset.length)) p.push([shortName(j.task) + (j.block ? ' Blk ' + j.block : '') + ': ' + (rbOn() ? 'pilih HABIS atau BELUM untuk petak ' : 'pilih SIAP atau BELUM SIAP untuk petak ') + unset.join(', '), 'Mark each lot done or not done']);
        progLots(j).filter(function (l) { return String(pg[l]) === '0'; }).forEach(function (l) {
          var w = lw[l] || {};
          if (!w.why) p.push([shortName(j.task) + ' petak ' + l + ': pilih sebab belum siap (Hujan / Sebab lain)', 'Why is the lot not finished']);
          else if (w.why === 'rain' && !w.rain) p.push([shortName(j.task) + ' petak ' + l + ': hujan bagaimana? (lewat mula / berhenti / tanah basah)', 'What kind of rain']);
          else if (w.why === 'rain' && !w.lost) p.push([shortName(j.task) + ' petak ' + l + ': berapa hari hilang? (¼ · ½ · ¾ · 1)', 'How much of the day was lost']);
          else if (w.why === 'other' && String(w.note || '').trim().length < 3) p.push([shortName(j.task) + ' petak ' + l + ': tulis sebab', 'Write the reason']);
          if (jk) return;   // 1.124: the clerk's table asks the reason only
          if (!w.until) p.push([shortName(j.task) + ' petak ' + l + ': isi bila kerja disambung', 'When does the work continue']);
          else if (chit && w.until < chit.date) p.push([shortName(j.task) + ' petak ' + l + ': tarikh sambung sudah lepas', 'The continue date is in the past']);
        });
        if (chosenLots(j).length) {
          var wh = who(j), d = chosenLots(j);
          var none = j.people.filter(function (w) { return !d.some(function (l) { return (wh[w] || []).indexOf(l) >= 0; }); });
          if (none.length) p.push([shortName(j.task) + (j.block ? ' Blk ' + j.block : '') + ': tekan petak untuk ' + none.map(person).join(', '), 'Tap the lots each person worked']);
          var lone = doneLots(j).filter(function (l) { return !j.people.some(function (w) { return (wh[w] || []).indexOf(l) >= 0; }); });
          if (lone.length) p.push([shortName(j.task) + ': petak ' + lone.join(', ') + ' siap tetapi tiada orang', 'A lot done but nobody on it']);
        }
      } else if (k !== 'ticket') {
        // v1.73: a person with no lot picked still stops the save — the app cannot guess which lot he worked.
        // A person with no quantity does not: he is asked about on the card instead (see missingPeople).
        var noLot = j.people.filter(function (w) {
          var ls = draft.lines[w] || [];
          return ls.length && j.lots.length > 1 && ls.some(function (l) { return !l.lot; });
        });
        if (!jk && noLot.length) p.push([shortName(j.task) + (j.block ? ' Blk ' + j.block : '') + ': tekan petak untuk ' + noLot.map(person).join(', '), 'Tap the lot each person worked']);
      }
      if (isBagJob(j)) {
        var nob = j.people.filter(function (w) { return !(num(pbags(j)[w]) > 0); });
        if (nob.length) p.push([shortName(j.task) + ': isi beg baja untuk ' + nob.map(person).join(', '), 'Fill each person\'s bags']);
      }
      if (j.task === 'MAN' && !(num((draft.dose || {})[j.key]) > 0)) p.push([shortName(j.task) + (j.block ? ' Blk ' + j.block : '') + ': isi dos baja (kg sepokok)', 'Fill the dose (kg per palm)']);
      if (jtMach(j)) {      // v1.113 Jentera: the machine card's own checks; no SIAP / BELUM, no meter boxes of the old card
        var jc = jtCheck(j);
        if (jc || !jtD(j).done) p.push([EA.jt.title(jtUnit(j)) + ': ' + (jc && jc !== 'empty' ? jc : EA.t('isi daripada buku log, tekan SETERUSNYA', 'key it from the log book, tap NEXT')), j.mach + ': not keyed']);
        if (j.task === 'ITF' && rbOn()) rbColProblems(j).forEach(function (x) { p.push(x); });
        return;
      }
      if (isOp(j)) {
        var nom = j.people.filter(function (w) { return (draft.lines[w] || []).some(function (l) { return !(hoursOf(l) > 0); }); });
        if (nom.length) p.push([shortName(j.task) + ': isi meter jam mula dan tamat (tamat lebih besar) untuk ' + nom.map(person).join(', '), 'Fill the hour meter at start and end']);
      }
      if (!jk && isHa(j) && !auto(j) && !st.done) p.push([shortName(j.task) + (j.block ? ' Blk ' + j.block : '') + ': ' + (rbOn() ? 'pilih HABIS atau BELUM bagi setiap petak, dengan sebab' : 'pilih SIAP atau BELUM SIAP bagi setiap petak, dengan sebab'), 'Mark each lot done or not done, with the reason']);
      if (!jk && !st.done && !isHa(j)) p.push([shortName(j.task) + (j.block ? ' Blk ' + j.block : '') + (rbOn() ? ': pilih SIAP atau BELUM' : ': pilih SIAP atau BELUM SIAP'), 'Mark the job done or not done']);
      if (!jk && st.done === 'N' && !isHa(j) && String(st.reason || '').trim().length < 5) p.push([shortName(j.task) + ': tulis sebab dan tindakan', 'Write why and what will be done']);
      if (rbOn() && rbType(j) === 'man') rbManProblems(j).forEach(function (x) { p.push(x); });   // v1.94 Membaja
      if (rbOn() && j.task === 'ITF') rbColProblems(j).forEach(function (x) { p.push(x); });     // v1.95 Traktor & pemuat

    });
    return p;
  }

  // v1.73 (Yu Chen, 18 Nov 2026: "it might be miss out. so ask him quatity of work or absent").
  // Everyone on the chit who has no quantity yet. A blank does NOT mean the man did not come — it may simply
  // not be keyed. So the app never decides: it asks, and offers both answers on the same card.
  // v1.73: a real nothing. A man who came and cut none is not the same as a man nobody keyed, and he is not
  // absent either — on a rain day it is the commonest thing there is. So 0 is an answer, once it carries a
  // reason from the list Yu Chen approved on 11 Nov. Without this the only ways out of the screen were to
  // type a number nobody knew or to mark a man away who was standing there, which is how "1 tandan" was born.
  function zeroWhy(w) { draft.zero = draft.zero || {}; return draft.zero[w] || ''; }
  function answered(w, k) {
    var ls = draft.lines[w] || [];
    return ls.some(function (l) {
      var v = k === 'bunches' ? l.bunches : l.qty;
      if (String(v == null ? '' : v).trim() === '') return false;
      return num(v) > 0 || (num(v) === 0 && !!zeroWhy(w));
    });
  }
  // v1.75: one description of a person who still owes an answer, built in one place, so the row's own
  // TIDAK HADIR opens exactly the card SIMPAN opens (Rule 5) instead of a second copy that can drift.
  function missEntry(j, w) {
    var k = kind(j.task, j.block);
    return { job: j, w: w, k: k, unit: k === 'bunches' ? EA.t('tandan', 'bunches') : k === 'day' ? EA.t('hari', 'day') : (task(j.task) && task(j.task).unit) || '' };
  }
  function askable(j) { var k = kind(j.task, j.block); return !(auto(j) || k === 'ticket' || isOp(j) || jtMach(j)); }
  function missingPeople(jobs) {
    var out = [];
    jobs.forEach(function (j) {
      if (!askable(j)) return;
      var k = kind(j.task, j.block);
      j.people.forEach(function (w) {
        if (answered(w, k)) return;
        if (jk && jkLfWait(j, w)) return;   // 1.125: loose fruit waiting for the weighing is not missing
        out.push(missEntry(j, w));
      });
    });
    return out;
  }
  var AWAY_MARKS = [['T', 'Tidak hadir', 'Absent'], ['S', 'Sakit', 'Sick'], ['C', 'Cuti', 'Leave']];
  // The card. It is not a wall: SIMPAN is never refused because somebody is still unanswered (15 Nov rule —
  // an app that will not save pushes the staff to make up a number, which is where "1 tandan" came from).
  // The day close is what insists, so an unanswered person cannot be forgotten either.
  function askMissing(jobs, miss, one) {
    draft.away = draft.away || {};
    var byJob = [];
    miss.forEach(function (m) {
      var g = byJob.find(function (x) { return x.key === m.job.key; });
      if (!g) { g = { key: m.job.key, head: shortName(m.job.task) + (m.job.block ? ' · Blok ' + m.job.block : '') + (m.job.lots.length ? ' · petak ' + m.job.lots.join(', ') : ''), rows: [] }; byJob.push(g); }
      g.rows.push(m);
    });
    function rowHtml(m) {
      var a = draft.away[m.w] || '', l0 = (draft.lines[m.w] || [])[0] || {}, cur = jk ? String((m.k === 'bunches' ? l0.bunches : l0.qty) == null ? '' : (m.k === 'bunches' ? l0.bunches : l0.qty)) : '';
      var box = m.k === 'day'
        ? '<div class="seg mx-day"><button type="button" data-mq="' + esc(m.w) + '" data-v="1">1</button><button type="button" data-mq="' + esc(m.w) + '" data-v="0.5">½</button></div><span class="mx-unit">' + EA.t('hari', 'day') + '</span>'
        : '<input class="text-input mx-qty" inputmode="decimal" data-mq="' + esc(m.w) + '" value="' + esc(cur) + '" placeholder=""><span class="mx-unit">' + esc(m.unit) + '</span>';
      var z = zeroWhy(m.w);
      return '<div class="mx-row' + (a ? ' done' : '') + '" data-mxrow="' + esc(m.w) + '">' +
        '<div class="mx-name"><b>' + esc(person(m.w)) + '</b></div>' +
        '<div class="mx-q">' + box + '</div>' +
        '<div class="mx-zero" data-mxzero="' + esc(m.w) + '"' + (z || (cur !== '' && num(cur) === 0) ? '' : ' hidden') + '>' +
          '<p class="mx-zh">' + EA.t('Hadir tetapi tiada hasil — kenapa?', 'Present but nothing done — why?') + '</p><div class="picks">' +
          LOW_WHY.map(function (y, i) { return '<button type="button" class="pick" data-mz="' + esc(m.w) + '" data-why="' + i + '" aria-pressed="' + (z === y[0]) + '"><b>' + EA.t(y[0], y[1]) + '</b></button>'; }).join('') +
        '</div></div>' +
        // 1.123: the clerk does not change the chit; a man who did not come is the staff's correction (BETULKAN on his phone)
        (jk ? '<p class="hint">' + EA.t('Tidak hadir? Minta Staf betulkan chit.', 'Absent? Ask the staff to fix the chit.') + '</p></div>' :
        '<div class="mx-or"><span class="mx-ortext">' + EA.t('atau', 'or') + '</span>' +
        AWAY_MARKS.map(function (x) { return '<button type="button" class="mx-away" data-mw="' + esc(m.w) + '" data-mk="' + x[0] + '" aria-pressed="' + (a === x[0]) + '">' + x[0] + '<small>' + EA.t(x[1], x[2]) + '</small></button>'; }).join('') +
        '</div></div>');
    }
    // Opened from a row, the staff already knows who he means, so the card does not lecture him about blanks.
    var head = one
      ? '<h2 id="sheet-title"><span class="bm">' + esc(person(one)) + '</span><span class="en">' + esc(person(one)) + '</span></h2>' +
        '<div class="mx-note"><span class="bm">Isi jumlah kerjanya, atau tanda dia tidak turun kerja.</span>' +
        '<span class="en">Key his amount, or mark why he was away.</span></div>'
      : '<h2 id="sheet-title"><span class="bm">Belum lengkap</span><span class="en">Not complete yet</span></h2>' +
        '<div class="mx-note"><span class="bm">' + miss.length + ' orang tiada jumlah. <b>Kosong bukan bermakna tidak hadir</b> — mungkin belum diisi. Isi jumlah kerjanya, atau tanda dia tidak turun kerja.</span>' +
        '<span class="en">' + miss.length + ' people have no quantity. <b>Blank does not mean absent</b> — it may just not be keyed yet. Key the amount, or mark why he was away.</span></div>';
    ui().openSheet(head +
      byJob.map(function (g) { return '<p class="mx-head">' + esc(g.head) + '</p>' + g.rows.map(rowHtml).join(''); }).join('') +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="mx-back">‹ CHANGE<small>‹ UBAH</small></button>' +
      '<button class="btn btn-ok" type="button" id="mx-ok">SAVE<small>Simpan</small></button></div>',
      function (sh) {
        sh.querySelector('#mx-back').onclick = ui().closeSheet;
        function setAway(w, mk) {
          if (draft.away[w] === mk) delete draft.away[w]; else draft.away[w] = mk;
          var on = draft.away[w] || '';
          sh.querySelectorAll('[data-mw="' + w + '"]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mk === on); });
          var r = sh.querySelector('[data-mxrow="' + w + '"]'); if (r) r.classList.toggle('done', !!on);
          if (on) {
            sh.querySelectorAll('[data-mq="' + w + '"]').forEach(function (q) { if (q.tagName === 'INPUT') q.value = ''; q.setAttribute('aria-pressed', 'false'); });
            var zz = sh.querySelector('[data-mxzero="' + w + '"]'); if (zz) zz.hidden = true;
            if (zeroWhy(w)) delete draft.zero[w];
          }
          keepDraft();
        }
        sh.querySelectorAll('[data-mw]').forEach(function (b) { b.onclick = function () { setAway(b.dataset.mw, b.dataset.mk); }; });
        // A zero asks why, on the spot. Anything above zero puts the question away again.
        function showZero(w, on) {
          var z = sh.querySelector('[data-mxzero="' + w + '"]');
          if (z) z.hidden = !on;
          if (!on && zeroWhy(w)) { delete draft.zero[w]; keepDraft(); sh.querySelectorAll('[data-mz="' + w + '"]').forEach(function (p) { p.setAttribute('aria-pressed', 'false'); }); }
        }
        sh.querySelectorAll('[data-mz]').forEach(function (p) { p.onclick = function () {
          var w = p.dataset.mz; draft.zero = draft.zero || {};
          draft.zero[w] = LOW_WHY[Number(p.dataset.why)][0]; keepDraft();
          sh.querySelectorAll('[data-mz="' + w + '"]').forEach(function (o) { o.setAttribute('aria-pressed', o === p); });
          if (draft.away[w]) setAway(w, draft.away[w]);
        }; });
        sh.querySelectorAll('input[data-mq]').forEach(function (q) { q.oninput = function () {
          var w = q.dataset.mq, v = String(q.value).trim();
          if (v !== '' && draft.away[w]) setAway(w, draft.away[w]);
          showZero(w, v !== '' && num(v) === 0);
        }; });
        sh.querySelectorAll('button[data-mq]').forEach(function (b) { b.onclick = function () {
          var w = b.dataset.mq;
          if (draft.away[w]) setAway(w, draft.away[w]);
          sh.querySelectorAll('button[data-mq="' + w + '"]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
          b.dataset.picked = '1';
        }; });
        sh.querySelector('#mx-ok').onclick = function () {
          // 1 · what he keyed goes onto the lines, exactly as the screen itself would have put it
          miss.forEach(function (m) {
            if (draft.away[m.w]) return;
            var v = '';
            if (m.k === 'day') { var hit = sh.querySelector('button[data-mq="' + m.w + '"][aria-pressed="true"]'); v = hit ? hit.dataset.v : ''; }
            else { var inp = sh.querySelector('input[data-mq="' + m.w + '"]'); v = inp ? String(inp.value).trim() : ''; }
            if (v === '') return;
            if (num(v) === 0 && !zeroWhy(m.w)) return;   // a zero with no reason is still unanswered
            if (!(num(v) >= 0)) return;
            var ls = draft.lines[m.w] || [];
            if (!ls.length) ls = [{ lot: m.job.lots.length === 1 ? m.job.lots[0] : (m.k === 'day' ? m.job.lots.join(' ') : ''), qty: '', bunches: '' }];
            if (m.k === 'bunches') ls[0].bunches = String(num(v)); else ls[0].qty = String(num(v));
            draft.lines[m.w] = ls;
          });
          keepDraft();
          // 2 · the ones who did not come go onto the chit, as one correction (Rule 4: the old chit stays)
          var marks = Object.keys(draft.away).filter(function (w) { return miss.some(function (m) { return m.w === w; }); })
            .map(function (w) { return { worker: w, mark: draft.away[w] }; });
          ui().closeSheet();
          // v1.81: Kerja passes its own estate, so the chit screen never has to have been opened first.
          if (marks.length && EA.fh.markAway && chit && EA.fh.markAway(chit.chit, marks, ctx.estate)) {
            marks.forEach(function (m) { delete draft.away[m.worker]; delete draft.lines[m.worker]; });
            keepDraft();
            ui().toast(EA.t(marks.length + ' orang ditanda di chit · tekan SIMPAN sekali lagi', marks.length + ' marked on the chit · press SAVE again'));
            render(el, ctx); window.scrollTo(0, 0);
            return;
          }
          // 3 · nothing left to tell the chit: carry on to the usual check, and never refuse the save
          check(jobs, true);
        };
      });
  }

  // 1.135 Bantuan (Brief_Kenapa_Tak_Boleh_Kunci v1.1 §6A case 2, Izza 16 Dec): a harvester on the chit with no bunch count.
  // Never 0: 0 means he harvested nothing and cuts his pay (bunches are keyed even with the fruit still in the field,
  // rule of 11 Nov). The card names him and goes to his row; nothing is saved.
  function jkNoBunch(jobs) {
    var hit = null;
    jobs.some(function (j) {
      if (jkType(j) !== 'harv') return false;
      return j.people.some(function (w) { var ls = draft.lines[w] || []; var i = -1; ls.some(function (l, k) { if (jkBlank(l.bunches)) { i = k; return true; } return false; }); if (i >= 0) { hit = { w: w, i: i }; return true; } return false; });
    });
    return hit;
  }
  function check(jobs, skipMissing) {
    var p = problems(jobs);
    var nb = p.length && jk && EA.bantuan && EA.bantuan.on(ctx.estate) ? jkNoBunch(jobs) : null;
    if (nb) {
      var nm = jkName(nb.w);
      ui().openSheet('<h2 id="sheet-title"><span class="bm">Belum boleh simpan</span><span class="en">Cannot save yet</span></h2>' +
        EA.bantuan.card({ key: 'nobunch', why: [nm + ' belum ada jumlah tandan. Minta jumlah dari mandor. Jangan isi 0.', nm + ' has no bunch count. Ask the mandor for the count. Do not key 0.'],
          more: ['0 bermaksud dia tidak menuai, dan gajinya dipotong.', '0 means he harvested nothing, and it cuts his pay.'], who: ['Kerani, dengan jumlah dari mandor', 'The clerk, with the mandor\'s count'],
          btn: ['TO HIS ROW', 'Ke baris ' + nm] }) +
        (p.length > 1 ? '<p class="hint">' + EA.t('Juga belum lengkap:', 'Also not complete:') + '</p>' + p.slice(0, 6).map(function (x) { return '<p class="msg"><span class="bm">' + esc(x[0]) + '</span><span class="en">' + esc(x[1]) + '</span></p>'; }).join('') : ''),
        function (s) {
          EA.bantuan.wire(s, { nobunch: function () {
            ui().closeSheet();
            var inp = $('[data-jkv="' + nb.w + '|' + nb.i + '|bunches"]');
            if (inp) { inp.scrollIntoView({ block: 'center' }); inp.focus(); }
          } }, null, ctx.user, ctx.estate);
        });
      return;
    }
    if (p.length) {
      ui().openSheet('<h2 id="sheet-title"><span class="bm">Belum lengkap</span><span class="en">Not complete yet</span></h2>' +
        p.map(function (x) { return '<p class="msg"><span class="bm">' + esc(x[0]) + '</span><span class="en">' + esc(x[1]) + '</span></p>'; }).join('') +
        '<div class="actions"><button class="btn btn-main" type="button" id="wp-ok">OK<small>Betulkan</small></button></div>',
        function (s) { s.querySelector('#wp-ok').onclick = ui().closeSheet; });
      return;
    }
    if (!skipMissing) { var miss = missingPeople(jobs); if (miss.length) { askMissing(jobs, miss); return; } }
    var red = [];
    jobs.forEach(function (j) { jobTotals(j).flags.forEach(function (f) { if (f.bad) red.push(f.text); }); });
    // v1.27 A · Semak sebelum simpan: a harvester's bunches far too few or far too many on a lot.
    var cks = [];
    jobs.forEach(function (j) {
      if (kind(j.task, j.block) !== 'bunches') return;
      j.people.forEach(function (w) {
        (draft.lines[w] || []).forEach(function (l) {
          var b = num(l.bunches);
          if (b > 0 && (b < EA.lists.bunchCheck.low || b > EA.lists.bunchCheck.high)) cks.push({ ref: w, bm: person(w) + ': ' + b + EA.t(' tandan', ' bunches') + (l.lot ? EA.t(' di petak ', ' on lot ') + l.lot : '') + ' — ' + (b < EA.lists.bunchCheck.low ? EA.t('terlalu sedikit', 'very few') : EA.t('terlalu banyak', 'very many')) + '?' });
        });
      });
    });
    jobs.forEach(function (j) {
      if (!isOp(j) || jtMach(j)) return;
      var lm = lastMeter(machOf(j), chit.chit);
      j.people.forEach(function (w) {
        (draft.lines[w] || []).forEach(function (l) {
          var h = hoursOf(l);
          if (h > 14) cks.push({ ref: w, bm: person(w) + ': ' + h + EA.t(' jam pada jentera — terlalu banyak?', ' hours on the machine — too many?') });
          if (lm != null && String(l.ms) !== '' && num(l.ms) !== num(lm)) cks.push({ ref: w, bm: person(w) + EA.t(': meter mula ', ': start meter ') + num(l.ms) + EA.t(' tidak sama dengan tamat terakhir ', ' differs from the last end ') + num(lm) + '?' });
        });
      });
    });
    // v1.54 (Yu Chen, 11 Nov 2026): a harvester under 80% of the day's target needs a reason before the work
    // saves (this replaces the "very few bunches, right?" question; "1 tandan" on a rain day was keyed 7 times,
    // 6–10 Nov). Target 1.5 MT a day turned into bunches by the month's ABW (or the estate's usual bunch weight).
    var lows = [], abwKg = (EA.fh.abwNow && EA.fh.abwNow(ctx.estate)) || 0, tgt = EA.lists.target && EA.lists.target(EA.lists.HARVEST, ctx.estate);
    if (abwKg && tgt && tgt.unit === 'MT') {
      var needB = Math.round(tgt.per * 1000 / abwKg), minB = Math.ceil(needB * 0.8);
      jobs.forEach(function (j) {
        if (j.task !== EA.lists.HARVEST || kind(j.task, j.block) !== 'bunches') return;
        j.people.forEach(function (w) {
          var b = (draft.lines[w] || []).reduce(function (a, l) { return a + num(l.bunches); }, 0);
          if (b > 0 && b < minB) lows.push({ w: w, b: b, need: needB, min: minB });
        });
      });
    }
    draft.low = draft.low || {};
    Object.keys(draft.low).forEach(function (w) { if (!lows.some(function (x) { return x.w === w; })) delete draft.low[w]; });
    if (lows.length) cks = cks.filter(function (c) { return !lows.some(function (x) { return x.w === c.ref; }) || !/terlalu sedikit|very few/.test(c.bm); });
    draft.checks = cks;
    // v1.1: the staff saves directly (no mandor confirmation on the phone for now).
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Semak kerja hari ini</span><span class="en">Check today\'s work, then save</span></h2>' +
      (cks.length ? '<h3 class="ck-h">' + EA.t('Semak dulu · betul?', 'Check first · right?') + '</h3>' + cks.map(function (c) { return '<div class="ck-warn"><b>' + esc(c.bm) + '</b>' + EA.t('Jika betul, simpan. Kerani akan semak.', 'If right, save. The clerk will check.') + '</div>'; }).join('') : '') +
      (lows.length ? '<h3 class="ck-h">' + EA.t('Bawah 80% sasaran · pilih sebab', 'Under 80% of target · pick a reason') + '</h3>' +
        '<p class="hint">' + EA.t('Sasaran ' + lows[0].need + ' tandan sehari (1.5 tan). Kunci tandan sebenar, walaupun buah belum keluar. Jangan letak 1.', 'Target ' + lows[0].need + ' bunches a day (1.5 MT). Key the real bunches, even if the fruit is not out yet. Never 1.') + '</p>' +
        lows.map(function (x) { return '<div class="ck-warn wk-low" data-loww="' + esc(x.w) + '"><b>' + esc(person(x.w)) + ': ' + x.b + ' / ' + x.need + EA.t(' tandan', ' bunches') + '</b>' +
          '<div class="picks">' + LOW_WHY.map(function (y, i) { return '<button type="button" class="pick" data-low="' + esc(x.w) + '" data-why="' + i + '" aria-pressed="' + (draft.low[x.w] === y[0]) + '"><b>' + EA.t(y[0], y[1]) + '</b></button>'; }).join('') + '</div></div>'; }).join('') : '') +
      (red.length ? '<div class="msg"><span class="bm">Perhatian: ' + esc(red.join('; ')) + '</span><span class="en">These go into the report for the Assistant Manager and HQ to see. If the map size of a lot is wrong, tell HQ.</span></div>' : '') +
      '<pre class="chit">' + esc(reportText(buildRecord('(belum disimpan)', EA.ui.hhmm(new Date()), ctx.user.code))) + '</pre>' +
      '<div class="actions"><button class="btn btn-ghost btn-back" type="button" id="wc-back">‹ CHANGE<small>‹ UBAH</small></button>' +
      '<button class="btn btn-ok" type="button" id="wc-ok">SAVE<small>Simpan</small></button></div>',
      function (s) {
        s.querySelector('#wc-back').onclick = ui().closeSheet;
        var okb = s.querySelector('#wc-ok');
        function lowReady() { okb.disabled = lows.some(function (x) { return !draft.low[x.w]; }); }
        s.querySelectorAll('[data-low]').forEach(function (bt) {
          bt.onclick = function () {
            draft.low[bt.dataset.low] = LOW_WHY[Number(bt.dataset.why)][0]; keepDraft();
            s.querySelectorAll('[data-low="' + bt.dataset.low + '"]').forEach(function (o) { o.setAttribute('aria-pressed', o === bt); });
            lowReady();
          };
        });
        lowReady();
        okb.onclick = function () { if (okb.disabled) return; draft.checker = ctx.user.code; keepDraft(); ui().closeSheet(); save(jobs); };
      });
  }

  // v1.73: why a line is low, or nothing at all. A zero carries its reason the same way an under-target
  // line does, so "present, cut nothing, because rain" is a record and not a blank anybody can read as absent.
  function lineNote(j, w, l, k) {
    var n = whyNote(j, w, l, k), x = jkNote(j, l, w);   // 1.123: the lot mark and pump loads of the clerk's table (empty everywhere else)
    return n && x ? n + ' · ' + x : n || x;
  }
  function whyNote(j, w, l, k) {
    var v = k === 'bunches' ? l.bunches : l.qty;
    if (String(v == null ? '' : v).trim() !== '' && num(v) === 0 && zeroWhy(w)) return 'Hadir, tiada hasil: ' + zeroWhy(w);
    if (j.task === EA.lists.HARVEST && draft.low && draft.low[w]) return 'Bawah 80% sasaran: ' + draft.low[w];
    return '';
  }
  var LOW_WHY = [['Hujan', 'Rain'], ['Buah kurang di petak', 'Little fruit on the lot'], ['Sakit · balik awal', 'Sick · left early'], ['Penuai baru', 'New harvester'], ['Kerja lain separuh hari', 'Other work half the day']];
  // One record of the day's work: lines per person per lot, and one line per job.
  function buildRecord(label, at, checker) {
    var jobs = jobsOf(chit), lines = [], jobLines = [];
    jobs.forEach(syncHaStatus);
    jobs.forEach(function (j) {
      var k = kind(j.task, j.block), t = jobTotals(j), st = draft.status[j.key] || {};
      // v1.113 Jentera: a machine's lines come from its card; a tractor's fruit line stays the harvest card's ITF line
      var jm = jtMach(j), jx = jm ? jtLines(j) : [], jfr = jm && j.task === 'ITF' && jtD(j).lines.some(function (l) { return jtFruit(jtUnit(j), l); });
      if (jm) {
        if (jfr) j.people.forEach(function (w) {
          (draft.lines[w] || []).forEach(function (l, i) {
            var m0 = jtD(j);
            lines.push({ worker_id: w, task_code: 'ITF', block: j.block, lot: l.lot || j.lots[0] || '', note: '', qty: String(num(l.qty)), unit: 'day', bunches: '', bags: '', machine: j.mach, meter_start: '', meter_end: '', hours: '',
              work: 'ffb', trips: '', meter_dead: '', meter_old_end: '', meter_new_start: '', broke: i === 0 && m0.brk ? m0.bwhy : '' });
          });
        });
        jx.forEach(function (l) { if (jfr && l.broke && !l.hours && l.task_code === 'ITF') return; lines.push(l); });
        jobLines.push({ key: j.key, task_code: j.task, block: j.block, lots: j.lots.join(' '), workers: j.people.length, qty: String(j.people.length), unit: 'day', bunches: '', plan_ha: '',
          status: jfr ? (st.done === 'Y' ? 'done' : st.done === 'N' ? 'not_done' : '') : 'done', reason: jfr ? st.reason || '' : '', flags: '', progress: jfr ? rbProg(j) : '',
          bags: '', target: '', dose: '', hours: String(r2(jtTotal(j))), machine: j.mach });
        return;
      }
      j.people.forEach(function (w) {
        if (k === 'ticket') { lines.push({ worker_id: w, task_code: j.task, block: j.block, lot: j.lots.join(' '), qty: '', unit: 'MT', bunches: '', bags: '', machine: '', meter_start: '', meter_end: '', hours: '' }); return; }
        (draft.lines[w] || []).forEach(function (l, i) {
          if (draft.jk && jkType(j) === 'lf' && jkLfEmpty(l)) return;   // 1.125: keyed later on Buah gugur (timbang)
          var op = isOp(j);
          lines.push({ worker_id: w, task_code: j.task, block: j.block, lot: l.lot || j.lots[0] || '', note: lineNote(j, w, l, k), qty: k === 'bunches' ? '' : String(num(l.qty)),
                       unit: k === 'bunches' ? 'bunch' : k === 'day' ? 'day' : tunit(j.task), bunches: k === 'bunches' ? String(num(l.bunches)) : '',
                       // v1.41: the person's bags go on his first lot line only (never counted twice).
                       bags: isBagJob(j) && i === 0 && String(pbags(j)[w] || '') !== '' ? String(num(pbags(j)[w])) : draft.jk && jkType(j) === 'lf' && String(l.bags || '') !== '' ? String(num(l.bags)) : '',   // 1.124: loose fruit keyed by kg keeps its bags here
                       machine: op ? machOf(j) : '', meter_start: op && String(l.ms || '') !== '' ? String(num(l.ms)) : '', meter_end: op && String(l.me || '') !== '' ? String(num(l.me)) : '', hours: op ? String(hoursOf(l)) : '' });
        });
      });
      jobLines.push({ key: j.key, task_code: j.task, block: j.block, lots: j.lots.join(' '), workers: j.people.length,
                      qty: k === 'bunches' || k === 'ticket' ? '' : String(t.qty), unit: k === 'bunches' ? 'bunch' : tunit(j.task),
                      bunches: k === 'bunches' ? String(t.bunches) : '', plan_ha: t.planHa ? String(t.planHa) : '',
                      status: st.done === 'Y' ? 'done' : st.done === 'N' ? 'not_done' : '', reason: st.reason || '',
                      flags: t.flags.map(function (f) { return f.text; }).join('; '), progress: isHa(j) && !(draft.jk && jkType(j) === 'palm') ? progText(j) : rbProg(j),
                      bags: t.bags != null ? String(t.bags) : '', target: t.target ? String(t.target.total) + ' ' + (t.tunit || t.target.unit) : '',
                      dose: j.task === 'MAN' && String((draft.dose || {})[j.key] || '') !== '' ? String(num(draft.dose[j.key])) : '', hours: isOp(j) ? String(t.hours) : '', machine: j.mach || '' });
    });
    // 1.121: a second job's lines carry the man's own code, with the note "kerja ke-2"
    lines.forEach(function (l) { if (isK2Id(l.worker_id)) { l.worker_id = realId(l.worker_id); l.note = (l.note ? l.note + '; ' : '') + 'kerja ke-2'; } });
    return { chit: chit.chit, date: chit.date, estate: chit.estate, label: label, at: at, checker: checker,
             lines: lines, jobs: jobLines, keyedName: ctx.user.name };
  }

  function save(jobs) {
    var at = EA.ui.hhmm(new Date());
    var old = draft.replacing ? savedFor(draft.replacing) : null;
    var rec = buildRecord('', at, draft.checker);
    var stamp = EA.today() + ' ' + at;
    try {
      EA.batchStart();
      var oldLines = {};
      // v1.113: a driver may have several lines of one code (two blocks, two kinds of work): the block and work tell them apart
      var lkey = function (l) { return l.worker_id + '|' + l.task_code + '|' + l.lot + (l.machine ? '|' + (l.block || '') + '|' + (l.work || '') : ''); };
      if (old) old.rec.lines.forEach(function (l) { oldLines[lkey(l)] = l; });
      rec.lines.forEach(function (l) {
        var key = lkey(l), o = oldLines[key];
        var same = o && o.qty === l.qty && o.bunches === l.bunches && ['bags', 'machine', 'meter_start', 'meter_end', 'hours', 'note', 'work', 'trips', 'meter_dead', 'meter_old_end', 'meter_new_start', 'broke'].every(function (f) { return String(o[f] || '') === String(l[f] || ''); });
        if (same) { l.id = o.id; delete oldLines[key]; return; }
        l.id = EA.save(TAB, ROOM, ctx.estate, { date: rec.date, chit: rec.chit, worker_id: l.worker_id, task_code: l.task_code, block: l.block, lot: l.lot,
          qty: l.qty, unit: l.unit, bunches: l.bunches, confirmed_by: rec.checker, confirmed_at: stamp, note: l.note || '',
          bags: l.bags, machine: l.machine, meter_start: l.meter_start, meter_end: l.meter_end, hours: l.hours,
          work: l.work || '', trips: l.trips || '', meter_dead: l.meter_dead || '', meter_old_end: l.meter_old_end || '', meter_new_start: l.meter_new_start || '', broke: l.broke || '' }, o ? o.id : '').id;
        // v1.3: the line's earlier versions (id and bunches), so a lorry that already took the old
        // line still counts against the corrected one (no lot counted twice).
        if (o) l.hist = (o.hist || []).concat([[o.id, o.bunches]]);
        delete oldLines[key];
      });
      Object.keys(oldLines).forEach(function (key) {
        var o = oldLines[key];
        EA.save(TAB, ROOM, ctx.estate, { date: rec.date, chit: rec.chit, worker_id: o.worker_id, task_code: o.task_code, block: o.block, lot: o.lot,
          qty: o.qty, unit: o.unit, bunches: o.bunches, confirmed_by: rec.checker, confirmed_at: stamp, note: 'removed in correction',
          bags: o.bags || '', machine: o.machine || '', meter_start: o.meter_start || '', meter_end: o.meter_end || '', hours: o.hours || '',
          work: o.work || '', trips: o.trips || '', meter_dead: o.meter_dead || '', meter_old_end: o.meter_old_end || '', meter_new_start: o.meter_new_start || '', broke: o.broke || '' }, o.id, 'removed');
      });
      // v1.42: settle earlier days of lots finished today (their 0 Ha lines get their share, on their own day).
      var settled = [];
      jobsOf(chit).forEach(function (j) {
        if (!isHa(j) || draft.manual[j.key]) return;
        var pg = draft.prog[j.key] || {}, wh = who(j);
        progLots(j).forEach(function (lot) {
          if (pg[lot] !== '100') return;
          var today = j.people.filter(function (w) { return (wh[w] || []).indexOf(lot) >= 0; }).length;
          var ed = earlierDays(j.task, lot);
          if (!today || !ed.length) return;
          var share = String(Math.round(lotHa(lot) / (today + ed.length) * 1000) / 1000);
          ed.forEach(function (x) {
            var o = x.line;
            if (o.settledBy === chit.chit && o.qty === share) return;
            var nid = EA.save(TAB, ROOM, x.s.estate, { date: x.s.date, chit: x.s.chit, worker_id: o.worker_id, task_code: o.task_code, block: o.block, lot: o.lot,
              qty: share, unit: o.unit, bunches: '', confirmed_by: rec.checker, confirmed_at: stamp, note: 'Petak ' + lot + ' siap ' + niceShort(rec.date) + ': bahagian Ha (' + (today + ed.length) + ' orang-hari)',
              bags: o.bags || '', machine: '', meter_start: '', meter_end: '', hours: '' }, o.id).id;
            settled.push({ s: x.s, i: x.i, id: nid, qty: share });
          });
        });
      });
      var oldJobs = {};
      var jkey = function (j) { return j.task_code + '|' + j.block + '|' + j.lots + (j.machine ? '|' + j.machine : ''); };
      if (old) old.rec.jobs.forEach(function (j) { oldJobs[jkey(j)] = j; });
      rec.jobs.forEach(function (j) {
        var jk = jkey(j), o = oldJobs[jk];
        delete oldJobs[jk];
        if (o && o.qty === j.qty && o.bunches === j.bunches && o.status === j.status && o.reason === j.reason && String(o.progress || '') === String(j.progress || '') && o.workers === j.workers && String(o.bags || '') === String(j.bags || '') && String(o.dose || '') === String(j.dose || '')) { j.id = o.id; return; }
        j.id = EA.save(TAB_JOB, ROOM, ctx.estate, { date: rec.date, chit: rec.chit, task_code: j.task_code, block: j.block, lots: j.lots, workers: j.workers,
          qty: j.qty, unit: j.unit, bunches: j.bunches, plan_ha: j.plan_ha, job_status: j.status, reason: j.reason, flags: j.flags, progress: j.progress,
          bags: j.bags, target: j.target, dose: j.dose, confirmed_by: rec.checker, confirmed_at: stamp, machine: j.machine || '' }, o ? o.id : '').id;
      });
      // v1.36: a job taken off in a correction is closed too (on 22 Oct an old ITF job line stayed standing).
      Object.keys(oldJobs).forEach(function (k) {
        var o = oldJobs[k];
        if (!o.id) return;
        EA.save(TAB_JOB, ROOM, ctx.estate, { date: rec.date, chit: rec.chit, task_code: o.task_code, block: o.block, lots: o.lots, workers: o.workers,
          qty: o.qty, unit: o.unit, bunches: o.bunches, plan_ha: o.plan_ha, job_status: o.status, reason: o.reason, flags: 'removed in correction', progress: o.progress,
          bags: o.bags, target: o.target, dose: o.dose || '', confirmed_by: rec.checker, confirmed_at: stamp, machine: o.machine || '' }, o.id, 'removed');
      });
      // v1.27: warnings the staff saved anyway go to the clerk (kind "check").
      (draft.checks || []).forEach(function (k) {
        EA.save('FH_ALERT', ROOM, ctx.estate, { date: rec.date, chit: rec.chit, kind: 'check', block: '', lot: '', detail: k.bm, staff_note: 'Ya, betul (disimpan juga)', direction: '', direction_by: '', ref: k.ref || '' });
      });
      var mids = rbManSave(jobs, rec, old);   // v1.94 Membaja: bags used per lot, and bags back to the store
      EA.batchEnd();
    } catch (e) { EA.batchCancel(); ui().toast(EA.t('Tidak dapat simpan: ', 'Could not save: ') + e.message, 'bad'); return; }
    settled.forEach(function (x) {   // v1.42: the earlier day now carries its share (kept on this phone too)
      var l = x.s.rec.lines[x.i]; l.hist = (l.hist || []).concat([[l.id, l.qty]]); l.id = x.id; l.qty = x.qty; l.settledBy = rec.chit; keepSaved(x.s);
    });
    keepSaved({ chit: rec.chit, date: rec.date, estate: rec.estate, rec: rec, lines: draft.lines, status: draft.status, prog: draft.prog, manual: draft.manual, bags: draft.bags || {}, who: draft.who || {}, pbags: draft.pbags || {}, dose: draft.dose || {}, lotwhy: draft.lotwhy || {}, checker: draft.checker, rev: old ? (old.rev || 1) + 1 : 1, chitRev: chit.rev || 1, mids: mids || {}, mlot: draft.mlot || {}, mpul: draft.mpul || {}, hlot: draft.hlot || {}, clot: draft.clot || {}, rbTick: draft.rbTick || {}, jm: draft.jm || {}, tlot: draft.tlot || {}, jk: draft.jk || 0, gal: draft.gal || {}, jkMode: draft.jkMode || {}, ptot: draft.ptot || {} });
    dropDraft();
    var moved = autoCollect(rec, at, !!(chit && chit.fromPlan && !old));   // v1.40: only the first save of a planned day
    ui().toast(EA.t('Kerja harian disimpan', 'Day\'s work saved') + (moved ? ' · ' + moved + EA.t(' tandan ke ramp', ' bunches to the ramp') : ''));
    if (navigator.onLine && EA.sendLink()) EA.send();
    render(el, ctx);
    showReport(savedFor(rec.chit));
    if (chit && chit.fromPlan) ui().toast(EA.t('Kerja ' + niceDate(chit.date) + ' disimpan · seterusnya chit hari ini (Chit pagi)', 'Work of ' + niceDate(chit.date) + ' saved · next: today\'s chit (Morning chit)'));
  }

  // v1.34.2 (Yu Chen, 23 Oct): the farm tractor's job (ITF) marked SIAP means the crop on its lots went to the
  // ramp, so the staff keys it once: each of its lots with bunches still in the field is collected and cleared
  // ("Habis"), as if SEMUA KE RAMP was pressed. A correction of the same day's work does not collect again.
  // v1.95 (Brief_Tuai_Kutip_Rupa_Baru): in the new look the tractor's job carries each lot's answer in its progress
  // ("3-1 siap, 3-2 belum (traktor rosak)"); only the lots marked siap go to the ramp, whatever the job's SIAP says,
  // and a correction can still send a lot first answered BELUM (never one already sent).
  // 1.117: "2-1 belum (tak sempat · 150 ke ramp)": part of a lot reached the ramp; the rest stays in the block.
  function partLots(p) { var m, out = {}, re = /(?:^|, )([\w\-\/]+) belum \([^)]*?(\d+) ke ramp\)/g; while ((m = re.exec(String(p || '')))) out[m[1]] = Number(m[2]); return out; }
  function siapLots(p) { var m, out = {}, re = /(?:^|, )([\w\-\/]+) siap(?=,|$)/g; while ((m = re.exec(String(p || '')))) out[m[1]] = true; return out; }
  function autoCollect(rec, at, firstPlanSave) {
    var itfJobs = (rec.jobs || []).filter(function (j) { return j.task_code === 'ITF'; }), perLot = null, part = {};
    if (itfJobs.some(function (j) { return !!j.progress; })) { perLot = {}; itfJobs.forEach(function (j) { Object.assign(perLot, siapLots(j.progress)); Object.assign(part, partLots(j.progress)); }); }
    var done = perLot ? Object.keys(perLot).length + Object.keys(part).length > 0 : itfJobs.some(function (j) { return j.status === 'done'; });
    if (!done || !EA.fh.harvest) return 0;
    // v1.35: a fix of an older day never moves fruit: what is in the field now may be from later days.
    // v1.40: a planned day is keyed before today's chit (oldest first), so the field holds only fruit up to that day.
    if (rec.date < daysAgo(1) && !firstPlanSave) return 0;
    var all = EA.local.get('fh.collect', []), sent = {};
    var prev = all.filter(function (s) { return s.fromWork === rec.chit && s.estate === rec.estate; });
    if (prev.length && !perLot) return 0;
    prev.forEach(function (s) { (s.lines || []).forEach(function (l) { sent[l.lot] = true; }); });
    var lots = {}, drivers = [], loaders = [];
    rec.lines.forEach(function (l) {
      if (l.task_code === 'ITF') { if (drivers.indexOf(l.worker_id) < 0) drivers.push(l.worker_id); String(l.lot || '').split(' ').filter(Boolean).forEach(function (n) { lots[n] = l.block; }); }
      if (l.task_code === 'LFF' && loaders.indexOf(l.worker_id) < 0) loaders.push(l.worker_id);
    });
    var fl = EA.fh.harvest.fieldLeft(rec.estate), lines = [];
    Object.keys(lots).forEach(function (n) {
      var blk = lots[n] || ((EA.lists.lot(rec.estate, n) || {}).block || '');
      if (perLot && part[n] && !sent[n] && (fl[n] || 0) > 0) { var g = Math.min(part[n], fl[n]); lines.push({ lot: n, block: blk, bunches: String(g), cleared: g >= fl[n] ? 'Y' : '' }); return; }
      if (perLot && (!perLot[n] || sent[n])) return; if ((fl[n] || 0) > 0) lines.push({ lot: n, block: blk, bunches: String(fl[n]), cleared: 'Y' });
    });
    if (!lines.length) return 0;
    var cr = { date: rec.date, estate: rec.estate, at: at, tractor: drivers.join(' '), loader: loaders.join(' '), lines: lines, dispatch: null, ids: [], disIds: {}, lotIds: {}, fromWork: rec.chit };
    try {
      EA.batchStart();
      lines.forEach(function (l) {
        l.id = EA.save('FH_COLLECT', ROOM, rec.estate, { date: rec.date, block: l.block, lot: l.lot, bunches: l.bunches, cleared: l.cleared, tractor: cr.tractor, loader: cr.loader, note: perLot ? (l.cleared === 'Y' ? 'Kerja ITF: petak habis dikutip' : 'Kerja ITF: sebahagian ke ramp, baki di blok') : 'Kerja ITF siap' }).id;
        cr.ids.push(l.id);
      });
      EA.batchEnd();
    } catch (e) { EA.batchCancel(); return 0; }
    all.push(cr); EA.local.set('fh.collect', all);
    return lines.reduce(function (a, l) { return a + Number(l.bunches); }, 0);
  }

  // ---------- the evening report ----------
  function reportText(rec, rev) {
    var d = new Date(rec.date + 'T00:00:00'), est = EA.lists.estate(rec.estate);
    var L = ['*KERJA HARIAN ' + (est ? est.company + ' ' : '') + rec.estate + '*' + (rev > 1 ? ' _(dibetulkan · corrected)_' : ''),
             ui().dayBm[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear()];
    // v1.43 (Yu Chen, 27 Oct: "looks unorganized"): no line starts with a space, a number or a bullet, so WhatsApp
    // never turns lines into lists or wraps them back to the edge. Each job starts with ✅ SIAP / ⏳ BELUM SIAP;
    // a job with details stands apart with a blank line.
    var lastSec = '', lastDetail = false;
    rec.jobs.forEach(function (j) {
      var sec = EA.lists.sectionOf(j.task_code);
      if (sec.code !== lastSec) { L.push(''); L.push('*' + sec.code + ' · ' + String(sec.bm).toUpperCase() + '* · ' + sec.en); L.push(''); lastSec = sec.code; lastDetail = false; }
      var k = kind(j.task_code, j.block), what;
      if (k === 'bunches') what = j.bunches + ' tandan (purata ' + Math.round(num(j.bunches) / (j.workers || 1)) + ')';
      else if (k === 'ticket') what = 'tan ikut tiket';
      else if (k === 'day') what = j.qty + ' hari' + (num(j.hours) > 0 ? ' · ' + j.hours + ' jam' : '') + (j.task_code === 'ITF' ? ' (+ tan ikut tiket)' : '');
      else what = j.qty + ' ' + unitLabel(j.task_code, j.block) + (j.plan_ha ? ' / ' + num(j.plan_ha).toFixed(2) + ' Ha' : '');
      var icon = j.status === 'done' ? '✅' : j.status === 'not_done' ? '⏳' : '❔';
      var D = [], lots = reportLots(j.progress), flags = String(j.flags || '').split('; ').filter(Boolean);
      if (lots.notDone.length) {
        if (lots.done.length) D.push('Petak siap: ' + lots.done.join(', '));
        D.push('BELUM SIAP: ' + lots.notDone.join(', '));
        if (lots.old && j.reason) D.push('Sebab: ' + j.reason);
      } else {
        if (lots.done.length) D.push('Petak: ' + lots.done.join(', ') + ' siap');
        if (j.status === 'not_done') D.push('BELUM SIAP' + (j.reason ? ': ' + j.reason : ''));
      }
      if (j.bags) D.push('Beg baja: ' + j.bags + (j.dose ? ' · dos ' + j.dose + ' kg/pokok' : ''));
      if (j.target && !flags.some(function (f) { return /sasaran/i.test(f); })) D.push('Sasaran: ' + j.target);
      flags.forEach(function (f) { D.push('⚠ ' + f.replace(/ · below target/, '')); });
      if ((D.length || lastDetail) && L[L.length - 1] !== '') L.push('');
      L.push(icon + ' *' + shortName(j.task_code) + (j.block ? ' · Blk ' + j.block : '') + '* — ' + j.workers + ' org · ' + what);
      D.forEach(function (x) { L.push(x); });
      lastDetail = D.length > 0;
    });
    L.push('');
    L.push('Disediakan: ' + (rec.keyedName || '') + ' · ' + rec.at);
    L.push('E-Book ' + (EA.RELEASE ? EA.RELEASE + ' · ' : '') + rec.chit);
    return L.join('\n');
  }
  // The lots of a job, finished and not: "3-30 siap, 3-31 belum siap (Hujan · sambung 28/10)" (1.41 on), or the
  // older "1-15:100% 1-16:50%".
  function reportLots(p) {
    var out = { done: [], notDone: [], old: false };
    p = String(p || '').trim();
    if (!p) return out;
    if (/%/.test(p) && !/ siap/.test(p)) {
      out.old = true;
      p.split(/[ ,]+/).filter(Boolean).forEach(function (x) { var m = x.split(':'); if (m[1] === '100%') out.done.push(m[0]); else out.notDone.push(m[0] + (m[1] ? ' (' + m[1] + ')' : '')); });
      return out;
    }
    p.split(/, (?=\S+ (?:siap|belum siap))/).forEach(function (x) {
      var m = x.match(/^(\S+) (siap|belum siap)\s*(.*)$/);
      if (!m) { out.done.push(x); return; }
      if (m[2] === 'siap') out.done.push(m[1]); else out.notDone.push(m[1] + (m[3] ? ' ' + m[3] : ''));
    });
    return out;
  }

  function savedCard(s) {
    var ids = s.rec.lines.map(function (l) { return l.id; }).concat(s.rec.jobs.map(function (j) { return j.id; }));
    var waiting = ids.some(function (i) { return i && EA.isWaiting(i); });
    var notDone = s.rec.jobs.filter(function (j) { return j.status === 'not_done'; }).length;
    var chitFixed = chit && chit.chit === s.chit && (chit.rev || 1) > (s.chitRev || 1);
    return (chitFixed ? '<p class="warn" id="wk-chitfixed"><span class="bm">Chit pagi ini dibetulkan selepas kerja harian disimpan. Tekan BETULKAN untuk kemas kini.</span>' +
      '<span class="en">The morning chit was corrected after the day\'s work was saved. Tap CORRECT to bring it up to date.</span></p>' : '') +
      '<section class="card" id="wk-saved"><div class="list-line"><div><b>' + esc(niceDate(s.date)) + ' · ' + esc(s.rec.at) + (s.rev > 1 ? ' · ' + EA.t('dibetulkan', 'corrected') : '') + '</b>' +
      '<span class="en">' + s.rec.jobs.length + EA.t(' kerja · ', ' jobs · ') + (s.rec.jobs.length - notDone) + EA.t(' siap · ', ' done · ') + notDone + EA.t(' belum siap', ' not done') + '</span></div>' +
      '<div class="acts"><span class="pill ' + (waiting ? 'wait">' + EA.t('Menunggu', 'Waiting') : 'ok">' + EA.t('Dihantar', 'Sent')) + '</span>' +
      '<button type="button" class="btn btn-ghost" id="wk-view">VIEW<small>Lihat</small></button>' +
      (canKey(ctx.user) ? '<button type="button" class="btn btn-ghost" id="wk-fix">CORRECT<small>Betulkan</small></button>' : '') + '</div></div>' + closeRow(s) + '</section>';
  }
  // v1.51.1: the day close sits on the saved day's card, so it is always one tap away (not only in the sheet after SAVE).
  function closeRow(s) {
    var st = EA.fh.dayclose && EA.fh.dayclose.cardState ? EA.fh.dayclose.cardState(s.estate, ctx.user, s.date) : { state: 'none' };
    if (st.state === 'closed') return '<p class="wk-closed"><b>✓ ' + EA.t('Hari ditutup', 'Day closed') + (st.at ? ' · ' + esc(st.at) : '') + '</b></p>';
    // v1.75: the button keeps its name; what is left to do goes on the line under it, not inside it.
    if (st.state === 'ready') return '<p class="hint">✓ ' + EA.t('Semua lengkap.', 'All complete.') + '</p>' +
      '<div class="actions"><button type="button" class="btn btn-ok" id="wk-close" data-date="' + esc(s.date) + '">' + EA.t('TUTUP HARI', 'CLOSE THE DAY') + '</button></div>';
    if (st.state === 'missing') return '<p class="hint">' + st.bad + EA.t(' perkara belum lengkap.', ' things not complete.') + '</p>' +
      '<div class="actions"><button type="button" class="btn btn-ghost wk-close-wait" id="wk-close" data-date="' + esc(s.date) + '">' + EA.t('TUTUP HARI', 'CLOSE THE DAY') + '</button></div>';
    return '';
  }

  function showReport(s) {
    if (!s) return;
    var text = reportText(s.rec, s.rev);
    var cb = EA.fh.closeBlock ? EA.fh.closeBlock(s.estate, ctx.user, s.date) : null;
    ui().openSheet('<h2 id="sheet-title"><span class="bm">Laporan petang untuk WhatsApp</span><span class="en">Evening report for WhatsApp</span></h2>' +
      (cb ? cb.html : '') +
      '<pre class="chit">' + esc(text) + '</pre>' +
      '<div class="actions"><button class="btn btn-ghost" type="button" id="rp-copy">COPY<small>Salin</small></button>' +
      '<button class="btn btn-ok" type="button" id="rp-wa">WHATSAPP<small>Hantar ke WhatsApp</small></button></div>' +
      '<div class="actions"><button class="btn btn-ghost" type="button" id="rp-close">CLOSE<small>Tutup</small></button></div>',
      function (sh) {
        sh.querySelector('#rp-close').onclick = ui().closeSheet;
        if (cb) cb.wire(sh, function () { render(el, ctx); });
        sh.querySelector('#rp-copy').onclick = function () { EA.fh.copyText(text); };
        sh.querySelector('#rp-wa').onclick = function () {
          if (navigator.share) navigator.share({ text: text }).catch(function () {});
          else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
        };
      });
  }

  // Refresh the Waiting / Sent mark after sending.
  document.addEventListener('ea:sync', function () {
    if (!el || !document.body.contains(el) || el.hidden || !chit) return;
    var card = el.querySelector('#wk-saved'), s = savedFor(chit.chit);
    if (card && s) { var w0 = el.querySelector('#wk-chitfixed'); if (w0) w0.remove(); card.outerHTML = savedCard(s); wireTop(); }
  });

  EA.fh.work = { render: render, reportText: reportText };
})();
