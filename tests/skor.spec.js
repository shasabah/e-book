// E-Book test: Kad skor · Prestasi saya on the phone (core/skor.js). Brief_Semakan_Harian_Mingguan_Bulanan v1.0, M4; sample
// agreed by YC Lee 25 Dec 2026, 7:25 am. The card, the sheet, the team list, who sees what; the switch off changes nothing;
// key-in, saved records and the other cards are the same as before. Made-up people and numbers only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright'), fs = require('fs'), OUT = process.argv[2] || '/tmp';
const J = n => '2027-01-' + String(n).padStart(2, '0');
const P = (name, role, ests, o) => Object.assign({ name, role, ests, n: 40, ok: 36, late: 4, miss: 0, pct: 90, streak: 0, last: 85, now: 95, fix: '', ifPct: null, items: [], nc: [], weeks: [{ a: J(4), b: J(10), pct: 85 }, { a: J(11), b: J(14), pct: 95 }] }, o);
const ADI = P('Adi Contoh', 'Staff', ['SSGT'], { fix: 'tutup', ifPct: 95, streak: 3,
  items: [{ k: 'chit', ok: 10, n: 10, bad: [] }, { k: 'kerja', ok: 9, n: 10, bad: [{ d: J(5), e: 'SSGT', s: 'late', at: J(6) + ' 08:00', x: '' }] }, { k: 'ramp', ok: 9, n: 10, bad: [{ d: J(12), e: 'SSGT', s: 'miss', at: '', x: '38' }] },
    { k: 'tutup', ok: 8, n: 10, bad: [{ d: J(5), e: 'SSGT', s: 'late', at: J(6) + ' 09:00', x: '' }, { d: J(9), e: 'SSGT', s: 'miss', at: '', x: '' }] }],
  nc: [{ d: J(7), e: 'SSGT', k: 'chit', why: 'leave' }] });
const EKA = P('Eka <b>Contoh</b>', 'Clerk', ['SSGT', 'PTAN'], { pct: 80, n: 10, ok: 8, last: 100, now: 50, fix: 'tiket', ifPct: 100, items: [{ k: 'tiket', ok: 8, n: 10, bad: [{ d: J(8), e: 'SSGT', s: 'late', at: J(9) + ' 11:40', x: '' }, { d: J(13), e: 'PTAN', s: 'miss', at: '', x: '' }] }], nc: [{ d: J(7), e: 'PTAN', k: 'tiket', why: 'photo' }] });
const BUDI = P('Budi Contoh', 'Staff', ['PTAN'], { pct: 100, ok: 40, late: 0, streak: 9, last: 100, now: 100, items: [{ k: 'chit', ok: 10, n: 10, bad: [] }] });
const GANI = P('Encik Gani', 'Manager', ['SSGT', 'PTAN'], { pct: 50, n: 2, ok: 1, fix: 'lewat', ifPct: 100, last: null, now: 50, items: [{ k: 'lewat', ok: 1, n: 2, bad: [{ d: J(7), e: 'SSGT', s: 'late', at: J(8) + ' 08:00', x: 'TH|' + J(6) }] }] });
const ANS = (me, team, avg, o) => Object.assign({ ok: true, at: J(14) + ' 09:30', today: J(14), month: '2027-01', from: J(4), me: me || null, team: team || [], avg: avg == null ? null : avg }, o);
const U = { adi: { code: 'STF-SSGT-01', name: 'Adi Contoh', role: 'Staff', estates: ['SSGT'] }, eka: { code: 'CLK-SSGT-01', name: 'Eka Contoh', role: 'Clerk', estates: ['SSGT', 'PTAN'] }, gani: { code: 'MGR-SSGT-01', name: 'Encik Gani', role: 'Manager', estates: ['SSGT', 'PTAN'] },
  hana: { code: 'HQ-SDK-01', name: 'Hana Contoh', role: 'HQ', estates: ['SSGT', 'PTAN'] }, own: { code: 'OWN-ALL-01', name: 'Pemilik Contoh', role: 'Owner', estates: ['SSGT', 'PTAN', 'MELU'] }, wrk: { code: 'WRK-SSGT-01', name: 'Pekerja Contoh', role: 'Worker', estates: ['SSGT'] } };
(async () => {
  const b = await chromium.launch();
  async function open(who, o) {
    o = o || {};
    const cx = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, timezoneId: 'Asia/Kuching', deviceScaleFactor: 2 }), p = await cx.newPage(), errs = [], sent = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'); sent.push(bd);
      const live = { 'field-harvest': ['SSGT', 'PTAN', 'MELU'] }; if (o.on !== false) live['baru:skor'] = o.on || ['SSGT', 'PTAN', 'MELU'];
      const sw = { testModeOff: true, live, cleanFrom: '' }; let a = { ok: true, sw };
      if (bd.action === 'login') a = { ok: true, user: U[who], sw };
      else if (bd.action === 'score') a = typeof o.ans === 'function' ? o.ans(bd) : o.ans;
      else if (bd.action === 'todo') a = { ok: true, estate: bd.estate, items: [{ id: 'TH:' + J(13), p: 1, ic: 'TH', bm: 'Hari 13/01 belum ditutup', en: 'Day 13/01 not closed', sub: 'Semalam', go: '#field-harvest/close' }] };
      else if (bd.action === 'late') a = { ok: true, at: J(14) + ' 09:30', today: J(14), estates: [] };
      else if (bd.action === 'saveBatch') a = { ok: true, results: (bd.items || []).map(i => ({ id: i.row.id, ok: true })), sw };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(a) });
    });
    await p.clock.install({ time: new Date(J(14) + 'T09:30:00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(en => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P21')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); localStorage.setItem('ea.lang', JSON.stringify(en ? 'en' : 'bm')); localStorage.setItem('ea.asked', JSON.stringify({ code: 'x', day: '' })); }, o.en);
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1100);
    return { p, cx, errs, sent, asks: () => sent.filter(x => x.action === 'score') };
  }
  const txt = async (p, q) => (await p.innerText(q)).replace(/\s+/g, ' '), wide = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && [...document.querySelectorAll('#skor *, .sk-sheet *')].every(x => x.getBoundingClientRect().right <= window.innerWidth + 1));

  // ---------- the staff ----------
  let s = await open('adi', { ans: ANS(ADI) }), p = s.p, x = await txt(p, '#skor');
  check('the staff: Prestasi saya with percent, grade, last week against this week and what to fix first', /Prestasi saya · Januari 90 markah Baik · minggu lepas 85% → minggu ini 95% ↑ Baiki dahulu: Tutup hari · 2 tidak ikut masa/.test(x), x);
  check('one question to the office, with the public holidays from the app\'s one list', s.asks().length === 1 && s.asks()[0].month === '2027-01' && /2027-01-01/.test(s.asks()[0].rest) && !/2026-08-31|2027-05/.test(s.asks()[0].rest), JSON.stringify(s.asks()[0].rest));
  check('the staff sees no team list', await p.locator('.sk-team').count() === 0);
  await p.screenshot({ path: OUT + '/skor-card.png' });
  await p.click('#sk-me'); await p.waitForSelector('.sk-sheet'); x = await txt(p, '.sk-sheet');
  check('the sheet: percent, grade, days in a row', /Prestasi saya · Januari setakat ini 90% · Baik ✓ 3 hari berturut ikut masa/.test(x), x);
  check('fix first: the late days named, and the score if it were on time', /Baiki dahulu Tutup hari Sel 5 Jan: lewat, 6 Jan 9:00 pagi Sab 9 Jan: belum ditutup Kalau ini ikut masa, markah anda 95%\./.test(x), x);
  check('the sheet opens at its top, not at its button', await p.evaluate(() => { const r = document.getElementById('sheet-title').getBoundingClientRect(); return r.top >= 0 && r.bottom < 300; }) || await p.evaluate(() => { const s = document.getElementById('sheet'); return s.scrollTop === 0 && document.getElementById('sheet-back').scrollTop === 0; }));
  await p.screenshot({ path: OUT + '/skor-top.png' });
  check('week by week, one bar a week', /Minggu demi minggu 4–10 Jan 85% 11–14 Jan 95%/.test(x) && await p.locator('.sk-bar').count() === 2, x);
  check('each item: on time out of due, the late days named', /Chit pagi semua ikut masa 10 \/ 10/.test(x) && /Buah ke ramp dalam 1 hari Sel 12 Jan: 38 tandan tinggal, masih di ladang 9 \/ 10/.test(x), x);
  check('not counted: the day with its reason; who can see it', /Tidak dikira Kha 7 Jan · Chit pagi: cuti dirancang/.test(x) && /Yang boleh lihat: anda, Pengurus anda, Ibu Pejabat dan Pemilik/.test(x), x);
  check('no "last month" before there is one (counting starts 4 Jan 2027)', await p.locator('#sk-prev').count() === 0);
  check('the sheet fits the phone', await wide(p));
  await p.locator('#sheet').screenshot({ path: OUT + '/skor-sheet.png' });
  await p.click('#sk-x'); check('CLOSE closes it', await p.evaluate(() => document.getElementById('sheet-back').hidden));
  await p.evaluate(() => EA.homePane('rekod')); await p.waitForTimeout(150);
  check('the card is on Hari ini only', !(await p.isVisible('#skor')));
  await p.evaluate(() => EA.homePane('today')); await p.waitForTimeout(150);
  await s.cx.setOffline(true); await p.evaluate(() => EA.renderHome()); await p.waitForTimeout(150);
  check('no signal: the last score still shows, with its time', /90 markah/.test(await txt(p, '#skor')) && /Setakat 14 Jan 9:30 pagi/.test(await txt(p, '#skor')));
  check('no page errors (staff)', !s.errs.length, s.errs.join(' | ')); await s.cx.close();

  // ---------- English, a small phone, the clerk of two estates ----------
  s = await open('eka', { ans: ANS(EKA), en: true, w: 320 }); p = s.p; x = await txt(p, '#skor');
  check('English on an English phone', /My scorecard · January 80 marks Can improve · last week 100% → this week 50% ↓ Fix first: Ticket before 10:00 am · 2 not on time/.test(x), x);
  await p.click('#sk-me'); x = await txt(p, '.sk-sheet');
  check('two estates: each late day says which', /Fri 8 Jan \(Sugut\): late, 9 Jan 11:40 am/.test(x) && /Wed 13 Jan \(Paitan\): not keyed/.test(x) && /Thu 7 Jan \(Paitan\) · Ticket before 10:00 am: the driver had not sent the ticket photo/.test(x), x);
  check('it fits the smallest phone', await wide(p)); await s.cx.close();

  // ---------- the Pengurus, HQ, the Owner ----------
  s = await open('gani', { ans: ANS(GANI, [EKA, ADI, BUDI], 90) }); p = s.p; x = await txt(p, '#skor');
  check('the team is one closed line at the foot, with the month and the average', /Prestasi pasukan Januari · purata 90 \+/.test(x) && !(await p.isVisible('#sk-body')) && !/Eka/.test(x), x);
  await p.click('#sk-box'); x = await txt(p, '#skor');
  check('the Pengurus: his own card, then his people, lowest first, with the average', /Prestasi saya · Januari 50 markah/.test(x) && /Prestasi pasukan Januari · purata 90 − ‹ Januari 2027 ›/.test(x) && (await p.$$eval('.sk-row .sk-pc', a => a.map(e => e.textContent).join())) === '80,90,100', x);
  check('one line each: a dot, the mark and an arrow; nothing open yet', (await p.$$eval('.sk-row .pp-td', a => a.map(e => e.className.slice(-1)).join(''))) === 'agg' && /Eka.*↓ 80 \+/.test(x) && await p.locator('.sk-dt:visible').count() === 0, x);
  await p.click('.sk-row[data-sk="0"]'); x = await txt(p, '.sk-dt:visible');
  check('a press opens it: each item, what to fix first, and who he waits for', /Tiket \d+ ikut masa lewat, separuh markah belum dikunci/.test(x) && /Baiki dahulu: Kunci tiket sebelum 10:00 pagi esoknya\./.test(x), x);
  await p.click('.sk-row[data-sk="0"]'); check('a second press closes it', await p.locator('.sk-dt:visible').count() === 0); x = await txt(p, '#skor');
  check('a name is shown as text, never as code', await p.locator('.sk-row b b').count() === 0 && /Eka <b>Contoh<\/b>/.test(x));
  await p.screenshot({ path: OUT + '/skor-team.png', fullPage: true });
  await p.click('.sk-row[data-sk="1"]'); await p.click('[data-ska="1"]'); x = await txt(p, '.sk-sheet');
  check('a tap opens that person\'s sheet', /^Adi Contoh · Januari setakat ini 90%/.test(x) && /Yang boleh lihat: orang itu sendiri, Pengurusnya/.test(x), x.slice(0, 90)); await p.click('#sk-x');
  await p.click('#sk-me'); x = await txt(p, '.sk-sheet');
  check('his own late answer: which line, whose day, when answered', /Kha 7 Jan \(Sugut\): tutup hari 6 Jan: dijawab 8 Jan 8:00 pagi/.test(x), x);
  check('no page errors (Pengurus)', !s.errs.length, s.errs.join(' | ')); await s.cx.close();
  s = await open('hana', { ans: ANS(null, [EKA, ADI], 85) }); await s.p.click('#sk-box'); x = await txt(s.p, '#skor');
  check('HQ: the team, no card of its own, and why', await s.p.locator('#sk-me').count() === 0 && /susulan 10:30 pagi belum direkod/.test(x), x); await s.cx.close();
  s = await open('own', { ans: ANS(null, [EKA, ADI], 85), on: false }); x = await txt(s.p, '#skor');
  check('the Owner sees the team while the switch is off for every estate', /Prestasi pasukan/.test(x) && s.asks().length === 1); await s.cx.close();
  s = await open('own', { ans: ANS(null, [], null, { today: '2026-12-29', from: J(4) }), on: false });
  await s.p.evaluate(() => { const c = JSON.parse(localStorage.getItem('ea.skor')); c.data.from = '2027-02-01'; localStorage.setItem('ea.skor', JSON.stringify(c)); EA.renderHome(); }); x = await txt(s.p, '#skor');
  check('before the start date it says when counting starts', /Mula dikira Isn 1 Feb 2027/.test(x), x); await s.cx.close();

  // ---------- the month before ----------
  const FEB = ANS(ADI, [], null, { month: '2027-02', today: '2027-02-10', at: '2027-02-10 09:30' });
  let s1 = false;
  s = await open('adi', { ans: bd => bd.month === '2027-01' && s1 ? ANS(P('Adi Contoh', 'Staff', ['SSGT'], { pct: 97, last: null, now: null, items: [{ k: 'chit', ok: 23, n: 24, bad: [] }] }), [], null, { today: '2027-02-10' }) : FEB }); s1 = true; p = s.p;
  await p.click('#sk-me'); check('in February the sheet offers January', /JANUARY/i.test(await p.textContent('#sk-prev')) && /Bulan lepas/.test(await p.textContent('#sk-prev')));
  await p.click('#sk-prev'); await p.waitForFunction(() => /97%/.test(document.querySelector('.sk-sheet').textContent)); x = await txt(p, '.sk-sheet');
  check('and opens the whole month', /^Prestasi saya · Januari 97%/.test(x) && await p.locator('#sk-prev').count() === 0, x.slice(0, 60)); await s.cx.close();

  s = await open('own', { on: false, en: true, ans: bd => bd.month === '2026-12' ? ANS(null, [P('Budi Contoh', 'Staff', ['MELU'], { pct: 41, last: null, now: null })], 41, { month: '2026-12', from: '2026-12-01' }) : ANS(null, [EKA, ADI], 85, { from: '2026-12-01' }) }); p = s.p;
  await p.click('#sk-box');
  check('the month with its arrows, as on the calendar; no month ahead', /‹ January 2027 ›/.test(await txt(p, '.sk-cm')) && (await p.$$eval('[data-skm]', a => a.map(e => e.disabled).join())) === 'false,true', await txt(p, '.sk-cm'));
  await p.click('[data-skm="2026-12"]'); await p.waitForFunction(() => /December 2026/.test(document.querySelector('.sk-cm b').textContent)); check('  nothing before December 2026', await p.isDisabled('[data-skm="2026-11"]')); x = await txt(p, '#skor'); check('and sees December, then January again', /Budi Contoh Meliau 41/.test(x) && !/Eka/.test(x), x);
  await p.click('[data-skm="2027-01"]'); check('  back', /Eka/.test(await txt(p, '#skor')) && !s.errs.length, s.errs.join()); await s.cx.close();

  s = await open('own', { on: false, en: true, ans: bd => ANS(null, [EKA], 80, { month: bd.month, from: '2026-12-01' }) });
  await s.p.clock.setFixedTime(new Date('2027-02-03T09:30:00+08:00')); await s.p.evaluate(() => { localStorage.removeItem('ea.skor'); EA.renderHome(); }); await s.p.waitForTimeout(600);
  check('in the first week of a month the Owner opens on the month before', s.asks().slice(-1)[0].month === '2027-01' && /January/.test(await txt(s.p, '#sk-box')), JSON.stringify(s.asks().map(a => a.month))); await s.cx.close();

  // ---------- switched off, not there yet, or not theirs: as before ----------
  const home = q => q.evaluate(() => ['todo', 'rupa-card', 'late', 'today', 'layout', 'home-bar'].map(i => { const e = document.getElementById(i); return i + (e.hidden ? '-' : '+') + e.innerHTML; }).join('\n'));
  const off = await open('adi', { ans: ANS(ADI), on: false }), on = await open('adi', { ans: ANS(ADI) });
  check('switched off: no card, and the office is not even asked', !(await off.p.isVisible('#skor')) && off.asks().length === 0);
  check('everything else on Hari ini is the same, on or off', await home(off.p) === await home(on.p));
  const key = q => q.evaluate(() => { EA.save('FH_COLLECT', 'FH', 'SSGT', { date: EA.today(), block: '01', lot: '1-1', bunches: 40, cleared: 'Y', tractor: '', loader: '', note: '' }); return JSON.stringify(EA.local.get('ea.queue', []).map(i => { const r = Object.assign({}, i.row); delete r.id; return [i.tab, r]; })); });
  const k0 = await key(off.p), k1 = await key(on.p);
  check('a record keyed is the same, on or off', k0 === k1 && /FH_COLLECT/.test(k0), k0.slice(0, 200));
  check('the scorecard itself sends nothing but its question', on.sent.every(q => !/save|Answer|Direct|help/i.test(q.action)), on.sent.map(q => q.action).join());
  await off.cx.close(); await on.cx.close();
  const some = await open('eka', { ans: ANS(EKA), on: ['MELU'] });
  check('switched on at another estate only: nothing here', !(await some.p.isVisible('#skor')) && some.asks().length === 0); await some.cx.close();
  const wrk = await open('wrk', { ans: ANS(ADI) }); check('a worker login never asks', !(await wrk.p.isVisible('#skor')) && wrk.asks().length === 0); await wrk.cx.close();
  const no = await open('own', { ans: { ok: false, error: 'unknown_action' }, on: false });
  await no.p.evaluate(() => { EA.renderHome(); EA.renderHome(); }); await no.p.waitForTimeout(300);
  check('an office without the new part: no card, no error, asked once and then left alone', !(await no.p.isVisible('#skor')) && no.asks().length === 1 && !no.errs.length, String(no.asks().length)); await no.cx.close();

  // ---------- Latihan ----------
  const lt = await open('adi', { ans: bd => bd.latihan ? ANS(P('Adi Contoh', 'Staff', ['SSGT'], { pct: 11 })) : ANS(ADI), on: false });
  check('Latihan: off outside it', !(await lt.p.isVisible('#skor')));
  const isL = await lt.p.evaluate(() => { EA.setPractice(true); EA.renderHome(); return EA.practice(); });
  await lt.p.waitForTimeout(900);
  check('Latihan: not shown to the staff while the switch is off (the Owner looks first)', isL && !(await lt.p.isVisible('#skor')), String(isL)); await lt.cx.close();

  // ---------- dark mode ----------
  const dk = await open('adi', { ans: ANS(ADI) }); await dk.p.emulateMedia({ colorScheme: 'dark' }); await dk.p.waitForTimeout(100); await dk.p.screenshot({ path: OUT + '/skor-dark.png' });
  check('dark mode: the card has a dark ground', await dk.p.evaluate(() => getComputedStyle(document.getElementById('sk-me')).backgroundColor) === 'rgb(28, 33, 31)'); await dk.cx.close();
  await b.close();
})().catch(e => { console.log('FAIL Error ' + e.stack); process.exit(1); });
