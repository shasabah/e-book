// Foundation: Kad skor · Prestasi saya (scorecard). Brief_Semakan_Harian_Mingguan_Bulanan v1.0, line M4 (signed by YC Lee
// 22 Dec 2026); Brief_Amaran 0.7; the sample agreed 25 Dec 2026, 7:25 am ("score card ok"). Behind Ciri baru "skor".
// It only shows. The office works the numbers out from the records already keyed (read 'score'); the phone keeps the last
// answer (ea.skor, marked with whose it is and whether it is Latihan's), so the card shows with no signal. Nothing is keyed and nothing is saved.
// - Prestasi saya: the person's own card on Hari ini (Staf, Kerani, Pengurus); a tap opens the sheet.
// - Prestasi pasukan: the Pengurus (his people), Ibu Pejabat and the Owner; the lowest first; a tap opens that person's sheet.
window.EA = window.EA || {};
(function () {
  var K = {}, CACHE = 'ea.skor', FAIL = 'ea.skorNo', asking = false;
  EA.skor = K;
  function t(bm, en) { return EA.t(bm, en); }
  function esc(s) { return EA.ui.esc(s); }
  var ITEM = {
    chit: ['Chit pagi', 'Morning chit'], kerja: ['Kerja dikunci', 'Work keyed'], ramp: ['Buah ke ramp dalam 1 hari', 'Fruit to the ramp within 1 day'], dn: ['DN dikunci', 'DN keyed'],
    tutup: ['Tutup hari', 'Close the day'], tiket: ['Tiket sebelum 10:00 pagi', 'Ticket before 10:00 am'], lewat: ['Perkara lewat dijawab', 'Late items answered'], lulus: ['Kelulusan dibuat', 'Approvals done']
  };
  var WHY = {
    leave: ['cuti dirancang', 'planned leave'], idle: ['tiada sesiapa bekerja', 'nobody worked'], office: ['dikunci oleh pejabat', 'keyed by the office'], rain: ['buah ditahan hujan', 'fruit held by rain'],
    kerja: ['menunggu Kerja daripada Kerani', 'waiting for the Clerk\'s work'], chit: ['menunggu chit pagi', 'waiting for the morning chit'], photo: ['pemandu belum hantar gambar tiket', 'the driver had not sent the ticket photo'], dn: ['menunggu DN daripada Staf', 'waiting for the staff\'s DN']
  };
  var LINE = { CH: ['chit', 'chit'], TH: ['tutup hari', 'day close'], FO: ['buah di ladang', 'fruit in the field'], DN: ['tiket', 'ticket'], FA: ['betulkan chit', 'chit fix'] };
  function L(p) { return p ? t(p[0], p[1]) : ''; }
  function dt(d) { return new Date(d + 'T00:00:00'); }
  var MBM = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'], MEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function mi(m) { return Number(String(m).slice(5, 7)) - 1; }
  function mon(m) { return t(MBM, MEN)[mi(m)]; }
  function dm(d) { return Number(d.slice(8, 10)) + ' ' + t(EA.ui.monBm, EA.ui.monEn)[mi(d)]; }
  function day(d) { return t(EA.ui.dayBm, EA.ui.dayEn)[dt(d).getDay()].slice(0, 3) + ' ' + dm(d); }
  function clock(hm) { var h = Number(hm.slice(0, 2)), m = hm.slice(3, 5); return (h % 12 || 12) + ':' + m + ' ' + (h < 12 ? t('pagi', 'am') : h < 14 ? t('tgh hari', 'pm') : h < 19 ? t('ptg', 'pm') : t('mlm', 'pm')); }
  function col(p) { return p >= 90 ? 'ok' : p >= 60 ? 'wt' : 'bd'; }
  function grade(p) { return p >= 90 ? t('Baik', 'Good') : p >= 60 ? t('Boleh lebih baik', 'Can improve') : t('Perlu bantuan', 'Needs help'); }
  function item(o, k) { return o.items.filter(function (i) { return i.k === k; })[0]; }
  function arrow(o) { return o.last == null || o.now == null ? '' : o.now > o.last ? ' ↑' : o.now < o.last ? ' ↓' : ' ='; }
  function trend(o) { return (o.last == null ? '' : t('minggu lepas ', 'last week ') + o.last + '%') + (o.last != null && o.now != null ? ' → ' : '') + (o.now == null ? '' : t('minggu ini ', 'this week ') + o.now + '%') + arrow(o); }
  function badN(o) { var i = item(o, o.fix); return i ? i.n - i.ok : 0; }
  function fixLine(o) { return o.fix ? L(ITEM[o.fix]) + ' · ' + badN(o) + t(' tidak ikut masa', ' not on time') : ''; }
  function streak(o) { return o.streak ? '✓ ' + o.streak + t(' hari berturut ikut masa', o.streak > 1 ? ' days in a row on time' : ' day on time') : ''; }

  // ---------- who sees it, and asking the office ----------
  function estates(u) { var live = (EA.switches().live || {})['baru:skor'] || [], own = EA.realRole && EA.realRole() === 'Owner';   // YC Lee, 2 Jan 2027, 7:33 am: he looks at it himself first, so Latihan does not show it to the others yet
    return (u.estates || []).filter(function (e) { return e !== 'SDK' && EA.baru && (own || live.indexOf(e) >= 0) && EA.baru('skor', e); }); }
  K.on = function (u) { return !!u && /^(Staff|Clerk|Manager|HQ|Owner)$/.test(u.role) && !!EA.baru && estates(u).length > 0; };
  function who(u) { return u.code + '|' + u.role + (EA.practice && EA.practice() ? '|L' : ''); }
  function cached(u) { var c = EA.local.get(CACHE, null); return c && c.who === who(u) ? c : null; }
  function firstOf(m, n) { var d = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  // The public holidays around the month, from the one list (lists/calendar.js).
  function ask(m) {
    var a = firstOf(m, -3) + '-01', b = firstOf(m, 2) + '-01';
    return EA.askFull('score', { month: m, rest: ((EA.lists && EA.lists.holidays) || []).filter(function (d) { return d >= a && d < b; }).join(',') });
  }
  K.peek = function (u) {
    if (asking || !K.on(u) || !EA.sendLink() || !navigator.onLine) return;
    var c = cached(u), no = EA.local.get(FAIL, null);
    if (c && c.day === EA.today() && Date.now() - c.at < 30 * 60000) return;
    if (no && no.who === who(u) && no.v === EA.VERSION && Date.now() < no.till) return;
    asking = true; var w = who(u);
    var cm = EA.today().slice(0, 7);
    ask(u.role === 'Owner' && Number(EA.today().slice(8, 10)) <= 7 && cm > '2026-12' ? firstOf(cm, -1) : cm).then(function (j) {   // the first week of a month says little: the Owner opens on the month before
      asking = false;
      if (j && j.ok && j.from) { EA.local.set(CACHE, { who: w, at: Date.now(), day: EA.today(), data: j }); EA.local.set(FAIL, null); if (!location.hash && EA.renderHome) EA.renderHome(); }
      // An office that does not know the question yet is not asked again for 6 hours; a busy one for 5 minutes.
      else EA.local.set(FAIL, { who: w, v: EA.VERSION, till: Date.now() + (j && j.error === 'unknown_action' ? 6 * 3600000 : 5 * 60000) });
    });
  };

  // ---------- Hari ini ----------
  function card(o, d) {
    if (o.pct == null) return '<section class="card sk-card"><span class="sk-eye">' + t('Prestasi saya', 'My scorecard') + ' · ' + esc(mon(d.month)) + '</span><p class="hint">' + t('Belum ada yang dikira bulan ini.', 'Nothing counted yet this month.') + '</p></section>';
    var f = fixLine(o), st = streak(o), tr = trend(o);
    return '<button type="button" class="card sk-card" id="sk-me"><span class="sk-eye">' + t('Prestasi saya', 'My scorecard') + ' · ' + esc(mon(d.month)) + '</span>' +
      '<span class="sk-big">' + o.pct + '<i> ' + t('markah', 'marks') + '</i></span>' +
      '<small><b class="sk-' + col(o.pct) + '">' + grade(o.pct) + '</b>' + (tr ? ' · ' + tr : '') + '</small>' +
      '<small>' + (f ? '<b>' + t('Baiki dahulu', 'Fix first') + ':</b> ' + esc(f) : esc(st)) + '</small><span class="sk-ar" aria-hidden="true">›</span></button>';
  }
  // What puts it right, in plain words (one line under each person)
  var DO = {
    chit: ['Hantar chit pagi ikut masa.', 'Send the morning chit on time.'], kerja: ['Kunci Kerja sebaik chit pagi masuk.', 'Key the work as soon as the chit is in.'], ramp: ['Hantar semua buah ke ramp esoknya.', 'Bring all the fruit to the ramp the next day.'], dn: ['Kunci DN ikut masa.', 'Key the DN on time.'],
    tutup: ['Tutup hari ikut masa.', 'Close the day on time.'], tiket: ['Kunci tiket sebelum 10:00 pagi esoknya.', 'Key the ticket before 10:00 am the next day.'], lewat: ['Jawab perkara lewat pada hari yang sama.', 'Answer late items the same day.'], lulus: ['Luluskan atau tolak esoknya.', 'Approve or reject by the next day.']
  };
  var SHORT = { chit: ['Chit pagi', 'Morning chit'], kerja: ['Kerja', 'Work'], ramp: ['Buah ke ramp', 'Fruit to the ramp'], dn: ['DN', 'DN'], tutup: ['Tutup hari', 'Day closed'], tiket: ['Tiket', 'Ticket'], lewat: ['Perkara lewat', 'Late items'], lulus: ['Kelulusan', 'Approvals'] };
  // on time = 1 mark, late = half, not done = 0 (YC Lee, 2 Jan 2027, 7:52 am)
  function late(i) { return i.late != null ? i.late : i.bad.filter(function (b) { return b.s === 'late'; }).length; }
  function pc(i) { return Math.floor(100 * (i.ok + late(i) / 2) / i.n); }
  function bar2(i) { return '<span class="sk-bar sk-b2"><i style="width:' + 100 * i.ok / i.n + '%"></i><i class="wt" style="width:' + 100 * late(i) / i.n + '%"></i></span>'; }
  function waits(o) {
    var n = {}, k = ['chit', 'kerja', 'dn', 'photo'].filter(function (w) { return (n[w] = o.nc.filter(function (x) { return x.why === w; }).length); });
    return k.length ? '<p class="hint">' + t('Tidak dikira: ', 'Not counted: ') + k.map(function (w) { return n[w] + ' ' + esc(L(WHY[w])); }).join(', ') + '.</p>' : '';
  }
  function detail(o, i) {
    return (o.pct == null ? '<p class="hint">' + t('Belum ada yang dikira bulan ini.', 'Nothing counted yet this month.') + '</p>' : o.items.map(function (x) {
      return '<div class="sk-j"><span>' + L(SHORT[x.k]) + '</span>' + bar2(x) + '<b>' + pc(x) + '</b></div>'; }).join('') + '<p class="sk-lg"><span><i class="pp-td g"></i>' + t('ikut masa', 'on time') + '</span><span><i class="pp-td a"></i>' + t('lewat, separuh markah', 'late, half mark') + '</span><span><i class="pp-td n"></i>' + t('belum dikunci', 'not keyed') + '</span></p>' +
      (o.fix ? '<p class="sk-do"><b>' + t('Baiki dahulu', 'Fix first') + ':</b> ' + esc(L(DO[o.fix])) + '</p>' : '') + waits(o)) +
      '<button type="button" class="btn btn-ghost" data-ska="' + i + '">SEE THE DAYS<small>Lihat harinya</small></button>';
  }
  // One line for each person, the lowest first; a press shows or hides the detail (sample agreed by YC Lee 2 Jan 2027, 7:33 am).
  // The score is one closed line at the foot of Hari ini; a press opens it (YC Lee, 2 Jan 2027, 8:52 am, "Ok tonight").
  var open = '', past = null, busy = false, big = false;
  function team(d, u) {
    var a = d.team || [], cm = EA.today().slice(0, 7);
    if (!a.length) return '';
    return '<section class="card sk-team" aria-labelledby="sk-th"><h2 id="sk-th"><button type="button" class="sk-top1" id="sk-box" aria-expanded="' + big + '"><i class="pp-td ' + (d.avg == null ? 'n' : { ok: 'g', wt: 'a', bd: 'r' }[col(d.avg)]) + '"></i><span>' + t('Prestasi pasukan', 'Team score') + '<small>' + esc(mon(d.month)) + (d.avg == null ? '' : ' · ' + t('purata ', 'average ') + d.avg) + '</small></span><span class="sk-pm" aria-hidden="true">' + (big ? '−' : '+') + '</span></button></h2><div id="sk-body"' + (big ? '' : ' hidden') + '>' +
      '<div class="pp-cm sk-cm">' + [[firstOf(d.month, -1), '‹', t('Bulan lepas', 'Previous month')], null, [firstOf(d.month, 1), '›', t('Bulan depan', 'Next month')]].map(function (x) {   // the month with its arrows, as on the calendar (YC Lee, 2 Jan 2027, 8:47 and 8:50 am)
        return !x ? '<b>' + esc(mon(d.month)) + ' ' + d.month.slice(0, 4) + '</b>' : '<button type="button" data-skm="' + x[0] + '" aria-label="' + x[2] + '"' + (x[0] < d.from.slice(0, 7) || x[0] > cm ? ' disabled' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>' +
      a.map(function (o, i) {
        var k = o.pct == null ? '' : col(o.pct), key = o.role + '|' + o.name, on = open === key, ar = o.last == null || o.now == null || o.now === o.last ? '' : o.now > o.last ? '<span class="sk-ok" aria-label="' + t('naik', 'up') + '">↑</span>' : '<span class="sk-bd" aria-label="' + t('turun', 'down') + '">↓</span>';
        return '<button type="button" class="sk-row" data-sk="' + i + '" aria-expanded="' + on + '"><i class="pp-td ' + ({ ok: 'g', wt: 'a', bd: 'r' }[k] || 'n') + '"></i><span><b>' + esc(o.name) + '</b> <small>' + esc(o.ests.map(EA.lists.estateName).join(', ')) + '</small></span>' + ar +
          '<b class="sk-pc">' + (o.pct == null ? '–' : o.pct) + '</b><span class="sk-pm" aria-hidden="true">' + (on ? '−' : '+') + '</span></button><div class="sk-dt"' + (on ? '' : ' hidden') + '>' + detail(o, i) + '</div>';
      }).join('') +
      '<p class="sk-lg"><span><i class="pp-td g"></i>' + t('90 ke atas', '90 and up') + '</span><span><i class="pp-td a"></i>60–89</span><span><i class="pp-td r"></i>' + t('bawah 60', 'under 60') + '</span></p>' +
      (u.role === 'HQ' ? '<p class="hint">' + t('Ibu Pejabat belum ada markah: susulan 10:30 pagi belum direkod dalam E-Book.', 'HQ has no score yet: the 10:30 am follow-up is not recorded in E-Book.') + '</p>' : '') + '</div></section>';
  }
  K.render = function (box, u) {
    if (!box) return;
    var c = K.on(u) ? cached(u) : null, d = c && c.data;
    if (!d) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    if (EA.today() < d.from) { box.innerHTML = '<section class="card sk-card"><span class="sk-eye">' + (d.me || /^(Staff|Clerk)$/.test(u.role) ? t('Prestasi saya', 'My scorecard') : t('Prestasi pasukan', 'Team scorecard')) + '</span><p class="hint">' + t('Mula dikira ', 'Counting starts ') + esc(day(d.from)) + ' ' + d.from.slice(0, 4) + '.</p></section>'; return; }
    var dt2 = past && past.who === who(u) ? past.data : d;
    box.innerHTML = (d.me ? card(d.me, d) : '') + team(dt2, u) + (d.me || (d.team || []).length ? '<p class="hint sk-at">' + t('Setakat ', 'As at ') + esc(dm(d.at.slice(0, 10)) + ' ' + clock(d.at.slice(11, 16))) + '</p>' : '');
    var me = box.querySelector('#sk-me'); if (me) me.onclick = function () { K.sheet(d.me, d, u, true); };
    wireTeam(box, dt2, u);
    var tb = box.querySelector('#sk-box'); if (tb) tb.onclick = function () { big = !big; box.querySelector('#sk-body').hidden = !big; tb.setAttribute('aria-expanded', big); tb.querySelector('.sk-pm').textContent = big ? '−' : '+'; };
    box.querySelectorAll('[data-skm]').forEach(function (b) { b.onclick = async function () {
      var m = b.dataset.skm; if (busy || m === dt2.month) return;
      if (m === d.month) { past = null; K.render(box, u); return; }
      busy = true; box.querySelector('.sk-cm b').textContent = t('Tunggu…', 'Wait…');
      var j = null; try { j = await ask(m); } catch (e) {} busy = false;
      if (j && j.ok && j.month === m && (j.team || []).length) past = { who: who(u), data: j }; else EA.ui.toast(t('Perlu isyarat. Cuba lagi.', 'Needs signal. Try again.'), 'wait');
      K.render(box, u);
    }; });
  };
  function wireTeam(box, d, u) {
    box.querySelectorAll('[data-sk]').forEach(function (b) { b.onclick = function () {
      var o = d.team[Number(b.dataset.sk)], x = b.nextElementSibling, on = x.hidden; x.hidden = !on; b.setAttribute('aria-expanded', on); b.querySelector('.sk-pm').textContent = on ? '−' : '+'; open = on ? o.role + '|' + o.name : '';
    }; });
    box.querySelectorAll('[data-ska]').forEach(function (b) { b.onclick = function () { K.sheet(d.team[Number(b.dataset.ska)], d, u, false); }; });
  }

  // ---------- the sheet ----------
  function badText(b, o, k) {
    var w = '';
    if (k === 'ramp') w = b.x + t(' tandan tinggal', ' bunches left') + (b.s === 'miss' ? t(', masih di ladang', ', still in the field') : '');
    else if (k === 'lewat') { var p = b.x.split('|'); w = L(LINE[p[0]]) + ' ' + dm(p[1]) + ': ' + (b.s === 'miss' ? t('belum dijawab', 'not answered') : t('dijawab ', 'answered ') + dm(b.at) + ' ' + clock(b.at.slice(11, 16))); }
    else if (b.s === 'miss') w = k === 'lulus' ? t('belum dijawab', 'not answered') : k === 'tutup' ? t('belum ditutup', 'not closed') : t('belum dikunci', 'not keyed');
    else w = t('lewat, ', 'late, ') + (b.at.slice(0, 10) === b.d ? '' : dm(b.at) + ' ') + clock(b.at.slice(11, 16));
    return day(b.d) + (o.ests.length > 1 ? ' (' + EA.lists.estateName(b.e) + ')' : '') + ': ' + w;
  }
  function bads(i, o) { return i.bad.slice(0, 5).map(function (b) { return esc(badText(b, o, i.k)); }).join('<br>') + (i.bad.length > 5 ? '<br>+' + (i.bad.length - 5) + t(' lagi', ' more') : ''); }
  function head(bm, en) { return '<h3 class="sk-h">' + t(bm, en) + '</h3>'; }
  K.html = function (o, d, own) {
    var cur = d.month === d.today.slice(0, 7);
    var h = '<h2 id="sheet-title">' + esc(own ? t('Prestasi saya', 'My scorecard') : o.name) + ' · ' + esc(mon(d.month)) + (cur ? t(' setakat ini', ' so far') : '') + '</h2>';
    if (o.pct == null) h += '<p class="hint">' + t('Belum ada yang dikira bulan ini.', 'Nothing counted yet this month.') + '</p>';
    else {
      var f = item(o, o.fix);
      h += '<p class="sk-top sk-' + col(o.pct) + '">' + o.pct + '% · ' + grade(o.pct) + '</p>';
      if (cur) h += '<p class="hint">' + (streak(o) || t('Hari terakhir ada yang tidak ikut masa.', 'On the last day something was not on time.')) + '</p>';
      if (f) h += '<div class="sk-fix"><small>' + t('Baiki dahulu', 'Fix this first') + '</small><b>' + L(ITEM[f.k]) + '</b><small>' + bads(f, o) + '</small><small>' + (own ? t('Kalau ini ikut masa, markah anda ', 'If this is on time, your score is ') : t('Kalau ini ikut masa, markahnya ', 'If this is on time, the score is ')) + o.ifPct + '%.</small></div>';
      if (o.weeks.length) h += head('Minggu demi minggu', 'Week by week') + o.weeks.map(function (w) {
        return '<div class="sk-wk"><span><span>' + (w.a === w.b ? '' : Number(w.a.slice(8)) + '–') + dm(w.b) + '</span><b class="sk-' + col(w.pct) + '">' + w.pct + '%</b></span><span class="sk-bar"><i class="' + col(w.pct) + '" style="width:' + w.pct + '%"></i></span></div>'; }).join('');
      h += head('Setiap perkara', 'Each item') + o.items.map(function (i) {
        return '<div class="sk-it"><span>' + L(ITEM[i.k]) + '<small>' + (i.bad.length ? bads(i, o) : t('semua ikut masa', 'all on time')) + '</small></span><b class="sk-' + col(pc(i)) + '">' + i.ok + ' / ' + i.n + '</b></div>'; }).join('');
    }
    if (o.nc.length) h += head('Tidak dikira', 'Not counted') + '<ul class="sk-nc">' + o.nc.slice(0, 12).map(function (x) { return '<li>' + esc(day(x.d) + (o.ests.length > 1 ? ' (' + EA.lists.estateName(x.e) + ')' : '') + ' · ' + L(ITEM[x.k]) + ': ' + L(WHY[x.why])) + '</li>'; }).join('') + (o.nc.length > 12 ? '<li>+' + (o.nc.length - 12) + t(' lagi', ' more') + '</li>' : '') + '</ul>';
    return h + '<p class="hint">' + t('Ikut masa 1 markah, lewat separuh, belum dikunci 0. 90% ke atas baik · 60–89% boleh lebih baik · bawah 60% perlu bantuan. Cuti dirancang, hari rehat, cuti umum dan menunggu orang lain tidak dikira. Rekod dikira ikut masa dikunci, bukan masa sampai.', 'On time 1 mark, late half, not keyed 0. 90% and above good · 60–89% can improve · under 60% needs help. Planned leave, rest days, public holidays and waiting for another person are not counted. A record counts by the time it was keyed, not the time it arrived.') + '</p>' +
      '<p class="hint">' + (own ? t('Yang boleh lihat: anda, Pengurus anda, Ibu Pejabat dan Pemilik.', 'Who can see this: you, your Manager, HQ and the Owner.') : t('Yang boleh lihat: orang itu sendiri, Pengurusnya, Ibu Pejabat dan Pemilik.', 'Who can see this: the person, their Manager, HQ and the Owner.')) + '</p>';
  };
  function acts(d) {
    var pm = firstOf(d.today.slice(0, 7), -1), has = d.month === d.today.slice(0, 7) && pm >= d.from.slice(0, 7);
    return '<div class="actions">' + (has ? '<button class="btn btn-ghost" type="button" id="sk-prev" data-m="' + pm + '">' + esc(MEN[mi(pm)].toUpperCase()) + '<small>Bulan lepas · ' + esc(MBM[mi(pm)]) + '</small></button>' : '') + '<button class="btn btn-main" type="button" id="sk-x">CLOSE<small>TUTUP</small></button></div>';
  }
  K.sheet = function (o, d, u, own) {
    EA.ui.openSheet('<div class="sk-sheet">' + K.html(o, d, own) + acts(d) + '</div>', function (s) {
      s.querySelector('#sk-x').onclick = EA.ui.closeSheet;
      var h = s.querySelector('#sheet-title'); h.tabIndex = -1; h.focus();        // openSheet goes to the first button, which is at the bottom here: open at the top
      for (var q = h; q; q = q.parentElement) if (q.id === 'sheet' || q.id === 'sheet-back') q.scrollTop = 0;
      var p = s.querySelector('#sk-prev');
      if (p) p.onclick = async function () {
        p.disabled = true;
        var j = await ask(p.dataset.m), n = j && j.ok ? (own ? j.me : (j.team || []).filter(function (x) { return x.name === o.name && x.role === o.role; })[0]) : null;
        if (!s.contains(p)) return;                       // closed meanwhile
        if (!n) { p.disabled = false; EA.ui.toast(j && j.ok ? t('Tiada markah bulan itu', 'No score for that month') : t('Perlu isyarat. Cuba lagi.', 'Needs signal. Try again.'), 'wait'); return; }
        K.sheet(n, j, u, own);
      };
    });
  };
})();
