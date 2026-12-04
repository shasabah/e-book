// E-Book test (1.120) a loader with no tractor on the chit, new look. YC Lee, 5 Dec 2026 6:29 am, Ferezelly's screens
// (Sugut 3 Dec, "Muat BTS (ladang) · Blok 01", Herman alone, IKUT TIKET): the step asked "kerja ini SIAP atau BELUM?"
// but the card had no SIAP / BELUM, so SIAP · KE SENARAI, Kerja and Tutup hari stayed shut. 6:34 am: "Why dun you fix
// the bug ?". Now the loader's card has SIAP / BELUM like the old look. Made-up names only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.EA_TEST_NOJT = 1; });
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(400);
  const s = await p.evaluate(() => {
    const est = 'SSGT', mandor = (EA.lists.mandorsFor(est) || [])[0], all = EA.lists.workersFor(est) || [], date = EA.today();
    const hv = all.slice(0, 2), ld = all[2], HL = ['1-14', '1-15'], LL = ['1-14', '1-15'];
    const row = (w, i, t, lots) => ({ id: 'r' + t + i, worker_id: w.id, muster: 'H', task_code: t, block: '01', lots: lots.join(' '), mandor: t === 'HA' ? mandor.id : '', status: 'active' });
    localStorage.setItem('fh.chits2', JSON.stringify([{ chit: 'MC-LF', date, estate: est, rev: 1, confirmedAt: '06:10', chitRowId: 'rc', alerts: [], rain_mm: '', rain_time: '', checker: 'Ujian',
      jobs: [{ key: 'j1', task: 'HA', block: '01', lots: HL, mandor: mandor.id }, { key: 'j3', task: 'LFF', block: '01', lots: LL }],
      rows: [row(mandor, 99, 'HA', HL)].concat(hv.map((w, i) => row(w, i, 'HA', HL)), [row(ld, 0, 'LFF', LL)]) }]));
    localStorage.setItem('fh.dayclose', JSON.stringify([])); localStorage.setItem('fh.work', JSON.stringify([])); localStorage.setItem('fh.collect', JSON.stringify([]));
    return { ld: ld.id };
  });
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  const cards = await p.evaluate(() => [...document.querySelectorAll('.rb-steps [data-rbj]')].map(c => c.dataset.rbj).join(','));
  check('two cards: Menuai, and the loader on its own (no tractor on the chit)', cards === 'j1,j3', cards);
  await p.click('[data-rbj="j1"]'); await p.waitForTimeout(300);
  await p.click('[data-rbopen] [data-pick-lot="1-14"]'); await p.waitForTimeout(300); await p.keyboard.type('120'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.keyboard.type('100'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  for (const l of ['1-14', '1-15']) { await p.click('[data-rbtile="h|j1|' + l + '"]'); await p.waitForTimeout(150); await p.click('#sheet [data-sv="Y"]'); await p.waitForTimeout(250); }
  await p.click('#rb-done'); await p.waitForTimeout(400);
  check('SIAP · KERJA SETERUSNYA opens the loader', await p.evaluate(() => (document.querySelector('[data-rbjob].on') || {}).dataset.rbjob) === 'j3');
  const j3 = (await p.innerText('[data-rbjob="j3"]')).replace(/\s+/g, ' ');
  check('the loader is still IKUT TIKET, with nothing to key', /Tiada apa untuk diisi/.test(j3) && /IKUT TIKET/.test(j3), j3.slice(0, 300));
  check('the loader\'s card has SIAP and BELUM (the bug: it had none)', await p.locator('[data-st="j3"][data-v="Y"]').count() === 1 && await p.locator('[data-st="j3"][data-v="N"]').count() === 1);
  check('before an answer the step asks SIAP atau BELUM and the button is shut', await p.isDisabled('#rb-done') && /SIAP atau BELUM/.test(await p.innerText('body')));
  await p.click('[data-st="j3"][data-v="N"]'); await p.waitForTimeout(250);
  check('BELUM opens the reason box and asks for it', await p.isVisible('[data-reason="j3"]') && /tulis sebab/.test(await p.innerText('body')));
  await p.click('[data-st="j3"][data-v="Y"]'); await p.waitForTimeout(250);
  check('SIAP opens the button', !(await p.isDisabled('#rb-done')));
  await p.click('#rb-done'); await p.waitForTimeout(400);
  await p.evaluate(() => { localStorage.setItem('ea.queue', '[]'); });
  check('both jobs ticked: SIMPAN is open', !(await p.isDisabled('#wk-check')));
  await p.click('#wk-check'); await p.waitForTimeout(500);
  for (let i = 0; i < 4; i++) { const go = await p.$('#wc-ok, #wp-ok, #ck-go'); if (go) { await go.click(); await p.waitForTimeout(400); } }
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').map(it => ({ tab: it.tab, task: it.row.task_code, st: it.row.job_status, w: it.row.worker_id, qty: it.row.qty })));
  const jd = q.find(x => x.tab === 'FH_JOBDAY' && x.task === 'LFF') || {};
  check('the day saves: the loader\'s job is "done"', jd.st === 'done', JSON.stringify(q.filter(x => x.tab === 'FH_JOBDAY')));
  check('the loader still has his work line', q.some(x => x.tab === 'FH_WORK' && x.task === 'LFF' && x.w === s.ld), JSON.stringify(q.filter(x => x.tab === 'FH_WORK')));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
