// E-Book test (1.78) which day you are closing is the first thing on the screen, and practice reads the
// real worker list.
//
// Yu Chen, 20 Nov 2026, just after midnight, from the practice login:
//   00:48 "I can't close today date cause it keep asking me to close the prevoise date first"
//   00:51 "I can't find the selection day for closing. I believe ferezelly facing the same"
//   00:58 "I wan the pratice mode same like actually the real one... I wan the exactly same like the
//          name list and all"
//
// Two separate faults, found by driving the screen rather than reading it — twice I answered him from the
// source and twice I was wrong about what he could SEE.
//
// 1 · The day chooser was a grey <select>, drawn only when more than one day was open. It read as a label
//     rather than a choice, it scrolled away while the card heading below kept naming a different date, and
//     with one day open it did not exist at all — so nobody ever learnt it was there. They met it for the
//     first time on the morning four days were open and they were already behind. Nothing ever demanded the
//     oldest day; the screen just silently picked it. It is now the days themselves, always drawn, with the
//     count and "tidak perlu ikut turutan" under them.
//
// 2 · The office sent a practice login an EMPTY worker list, so the phone fell back to 22 made-up workers.
//     Every other list — tasks, blocks, lots, estates, targets, calendar — was already shared; the roll was
//     the odd one out, which is what made practice not look like the day it was meant to rehearse.
//     Practice still keeps its own RECORDS: that is the point of practice and it does not change.
//
// Made-up names only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');

(async () => {
  const b = await chromium.launch();

  async function screen(open) {
    const p = await b.newPage({ viewport: { width: 390, height: 760 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); });
    await p.evaluate(() => EA.setLang('bm'));
    await p.reload();
    await p.fill('#key', '111111');
    await p.waitForSelector('#home:not([hidden])');
    await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); });
    await p.waitForTimeout(400);
    await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); });
    await p.waitForTimeout(600);
    await p.evaluate(count => {
      const est = 'SSGT', people = (EA.lists.peopleFor(est) || []).slice(0, 3);
      const mk = n => ({ chit: 'MC-' + n, date: EA.dayAgo(n), estate: est, rev: 1, confirmedAt: '06:10',
        chitRowId: 'r' + n, alerts: [], rain_mm: '', rain_time: '', checker: 'Ujian',
        jobs: [{ key: 'j1', task: 'HA', block: '01', lots: ['1-1'], mandor: '' }],
        rows: people.map((w, i) => ({ id: 'x' + n + i, worker_id: w.id, muster: 'H', task_code: 'HA', block: '01', lots: '1-1', mandor: '', status: 'active' })) });
      localStorage.setItem('fh.chits2', JSON.stringify(Array.from({ length: count }, (_, i) => mk(i))));
      localStorage.setItem('fh.work', JSON.stringify([]));
      localStorage.setItem('fh.dayclose', JSON.stringify([]));
    }, open);
    await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(200);
    await p.evaluate(() => { location.hash = 'field-harvest/close'; }); await p.waitForTimeout(1100);
    return { p, errs };
  }

  // ---- five days open ----
  let { p, errs } = await screen(5);
  let r = await p.evaluate(() => {
    const row = [...document.querySelectorAll('.dc-day')];
    const card = document.querySelector('.dc-days');
    const checks = [...document.querySelectorAll('#room .card h2')].find(h => /Semakan|Checks|Belum lengkap|Not complete|Semua lengkap|All complete/.test(h.textContent));
    return { days: row.map(e => e.innerText.replace(/\s+/g, ' ').trim()),
      on: (document.querySelector('.dc-day.on') || {}).innerText || '',
      hint: ((document.querySelector('.dc-days h2') || {}).textContent || '') + ' · ' + ((document.querySelector('.dc-days .hint') || {}).textContent || ''),
      cardTop: card ? Math.round(card.getBoundingClientRect().top) : -1,
      checksTop: checks ? Math.round(checks.getBoundingClientRect().top) : -1,
      widest: Math.max(...row.map(e => Math.round(e.getBoundingClientRect().right))),
      noSelect: !document.querySelector('#dc-pick') };
  });
  check('every open day is a button of its own', r.days.length === 5, JSON.stringify(r.days));
  check('each one shows the date and the day name', /^\d+\/\d+ \w+/.test(r.days[0]), r.days[0]);
  check('the day chosen is marked', !!r.on.trim() && r.days.indexOf(r.on.replace(/\s+/g, ' ').trim()) >= 0, r.on.replace(/\s+/g, ' '));   // 25 Nov: was tied to 16–20 Nov
  check('it says how many are waiting, and that order does not matter',
    /5 hari belum ditutup/.test(r.hint) && /tidak perlu ikut turutan/.test(r.hint), r.hint);
  check('the choice comes BEFORE the checks card that names a date',
    r.cardTop >= 0 && r.cardTop < r.checksTop, 'row at ' + r.cardTop + ', checks at ' + r.checksTop);
  check('five days fit a 390px phone without scrolling sideways', r.widest <= 390, 'rightmost edge ' + r.widest);
  check('the old grey select is gone', r.noSelect);

  // pressing another day really moves the screen to it
  await p.evaluate(() => { const d = [...document.querySelectorAll('.dc-day')].pop(); d.click(); });
  await p.waitForTimeout(700);
  const moved = await p.evaluate(() => ({
    on: (document.querySelector('.dc-day.on') || {}).innerText.replace(/\s+/g, ' ').trim(),
    heading: ([...document.querySelectorAll('#room .card h2')].find(h => /Semakan|Checks|Belum lengkap|Not complete|Semua lengkap|All complete/.test(h.textContent)) || {}).textContent || '' }));
  check('pressing a day switches the checks to that day',
    moved.heading.indexOf(moved.on.split(' ')[0].split('/')[0]) >= 0, moved.on + ' vs ' + moved.heading);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await p.close();

  // ---- one day open ----
  // 1.88 (Brief_Tutup_Hari_Baru, signed 23 Nov 2026): the day is now named on the close button itself
  // (TUTUP HARI JUMAAT 20 NOV), so one open day needs no row; the row comes back as soon as two days are open.
  ({ p, errs } = await screen(1));
  r = await p.evaluate(() => ({
    days: [...document.querySelectorAll('.dc-day')].length,
    btn: (document.querySelector('#dc-close') || {}).textContent || '' }));
  check('with one day open there is no row: the day is named on the close button', r.days === 0 && /^TUTUP HARI \S+ \d+ \S+$/.test(r.btn.trim()), r.days + ' buttons · ' + r.btn);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await p.close();
  await b.close();

  // ---- practice and the worker list ----
  // Yu Chen asked at 00:58 for practice to read the real roll. It was built, and v34-practice went red:
  // "made-up workers only" is his own decision of 21 Oct 2026, in the Decisions Log and the Field & Harvest
  // Brief ("Mod Latihan"). So the office change was taken back out, and it stays out until he reverses that
  // decision deliberately. The test that stopped it is doing its job; this one holds the same line.
  const gs = fs.readFileSync(path.join(root, 'server', 'core.gs'), 'utf8');
  const code = gs.split('\n').filter(l => !/^\s*(\/\/|\*)/.test(l)).join('\n');
  // 1.114: YC Lee reversed the 21 Oct decision on 30 Nov 2026 5:58 pm ("Yes", asked first with the decision named):
  // practice now reads the real worker list from the live book. Only the list; the records below still stay apart.
  // 1.130 (Pekerja estet lain): the list is every live estate's (peopleEstates_), own estate first; the rule is the same.
  check('practice reads the real worker list from the live book (reversed by YC Lee 30 Nov, not quietly)',
    /if \(!isPractice_\(user\)\) return peopleOf_\(peopleEstates_\(user\)\);/.test(code) && /PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = \{\}; var o = peopleOf_\(peopleEstates_\(user\)\); o\.practice = true; return o;/.test(code) && /finally \{ PRACTICE_ = was; BOOK_ = wb; ROWS_MEMO_ = wm; \}/.test(code), 'people_');
  check('practice records still go to their own book, not the real one',
    /if \(user && \(isPracticeCode_\(user\.user_code\) \|\| \(Number\(req\.latihan\) === 1 && req\.action !== 'login'\)\)\) \{ PRACTICE_ = true; BOOK_ = null; \}/.test(code), 'PRACTICE_');   // 1.90: or Latihan with one login
  const sync = fs.readFileSync(path.join(root, 'core', 'sync.js'), 'utf8');
  check('and the phone still keeps practice records under their own keys',
    /'L:' \+ k/.test(sync) && /\^\(fh\\\./.test(sync), 'nk()');
})();
