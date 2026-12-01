// E-Book test (1.117) part of a lot to the ramp, new look. YC Lee, 1 Dec 2026 5:19 pm: Ferezelly "cannot choose farm
// tractor driver and loader uncompleted lot. so either all the ffb go to ramp or stay in the block"; 5:44 pm "ok": BELUM
// asks how many bunches reached the ramp; that part goes to the ramp, the rest stays in the block for tomorrow's chit.
// Built on the v99 day (2-3 has 40 bunches from an earlier day). Made-up names only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.EA_TEST_NOJT = 1; });   // 1.113: this test checks the new look with Jentera off (as the estates have it)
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
    const hv = all.slice(0, 3), drv = all[3], ld = all[4], HL = ['2-1', '2-2'], TL = ['2-1', '2-2', '2-3'];
    const row = (w, i, t, lots) => ({ id: 'r' + t + i, worker_id: w.id, muster: 'H', task_code: t, block: '02', lots: lots.join(' '), mandor: t === 'HA' ? mandor.id : '', status: 'active' });
    localStorage.setItem('fh.chits2', JSON.stringify([{ chit: 'MC-TK', date, estate: est, rev: 1, confirmedAt: '06:10', chitRowId: 'rc', alerts: [], rain_mm: '', rain_time: '', checker: 'Ujian',
      jobs: [{ key: 'j1', task: 'HA', block: '02', lots: HL, mandor: mandor.id }, { key: 'j2', task: 'ITF', block: '02', lots: TL }, { key: 'j3', task: 'LFF', block: '02', lots: TL }],
      rows: [row(mandor, 99, 'HA', HL)].concat(hv.map((w, i) => row(w, i, 'HA', HL)), [row(drv, 0, 'ITF', TL), row(ld, 0, 'LFF', TL)]) }]));
    localStorage.setItem('fh.dayclose', JSON.stringify([])); localStorage.setItem('fh.work', JSON.stringify([])); localStorage.setItem('fh.collect', JSON.stringify([]));
    // fruit cut on an earlier day still in the block on 2-3 (the tractor's chit carries it)
    const g = EA.fh.getBacklog; EA.fh.getBacklog = e => { const x = JSON.parse(JSON.stringify(g(e) || {})); x.field = (x.field || []).concat([{ lot: '2-3', block: '02', bunches: 40 }]); return x; };
    return { hv: hv.map(x => x.id), drv: drv.id, ld: ld.id };
  });
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  const cards = await p.evaluate(() => [...document.querySelectorAll('.rb-steps [data-rbj]')].map(c => c.dataset.rbj).join(','));
  check('two cards: Menuai, and Traktor & pemuat (the loader is inside the tractor\'s card)', cards === 'j1,j2', cards);
  check('the second card is named "Traktor & pemuat · Blok 02", closed together', /Traktor & pemuat · Blok 02/.test(await p.innerText('[data-rbj="j2"]')) && /ditutup bersama/.test(await p.innerText('[data-rbj="j2"]')), await p.innerText('[data-rbj="j2"]'));
  check('the tractor and loader are locked until the harvest is keyed ("selepas Menuai")', await p.isDisabled('[data-rbj="j2"]') && /selepas Menuai/.test(await p.innerText('[data-rbj="j2"]')));
  await p.click('[data-rbj="j1"]'); await p.waitForTimeout(300);
  // Menuai: the lot question waits for the last harvester
  await p.click('[data-rbopen] [data-pick-lot="2-1"]'); await p.waitForTimeout(300); await p.keyboard.type('120'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  // v1.101: the second man starts on the next empty lot (2-2); here he shares 2-1, through TUKAR PETAK › KONGSI PETAK
  await p.click('[data-rbopen] [data-rbtukar]'); await p.waitForTimeout(200); await p.click('[data-rbopen] [data-rbshare]'); await p.waitForTimeout(200);
  await p.click('[data-rbopen] [data-pick-lot="2-1"]'); await p.waitForTimeout(300);
  await p.keyboard.type('100'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  check('with 2 of 3 harvesters keyed there is no "Petak habis dituai?" yet, only the note (2/3)', await p.locator('[data-rbtile]').count() === 0 && /selepas semua penuai diisi \(2\/3\)/.test(await p.innerText('[data-rblots="j1"]')), await p.innerText('[data-rblots="j1"]'));
  check('the third man starts on the next lot nobody has (2-2)', /^2-2/.test((await p.innerText('[data-rbopen] .rb-picked')).trim()));
  await p.keyboard.type('90'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  check('after the last harvester it asks, for each lot with men', await p.evaluate(() => [...document.querySelectorAll('[data-rbtile^="h|"]')].map(b => b.dataset.rbtile.split('|')[2]).filter((x, i, a) => a.indexOf(x) === i).join(',')) === '2-1,2-2');
  await p.click('[data-rbtile=\"h|j1|2-1\"]'); await p.waitForTimeout(150); await p.click('#sheet [data-sv=\"Y\"]'); await p.waitForTimeout(200);
  await p.click('[data-rbtile=\"h|j1|2-2\"]'); await p.waitForTimeout(150); await p.click('#sheet [data-sv=\"N\"]'); await p.waitForTimeout(200); await p.click('#sheet [data-sw=\"hujan\"]'); await p.waitForTimeout(300);
  check('Menuai reads SIAP ✓ (1.117)', /SIAP ✓/.test(await p.innerText('[data-rbjob="j1"] .rb-jh')));
  // Traktor & pemuat
  await p.click('#rb-done'); await p.waitForTimeout(400);
  check('SIAP · KERJA SETERUSNYA opens the tractor and loader, now unlocked', await p.evaluate(() => (document.querySelector('[data-rbjob].on') || {}).dataset.rbjob) === 'j2');
  const j2 = await p.innerText('[data-rbjob="j2"]');
  check('the driver: 1 day set; no separate lot picker (the tiles answer it)', await p.getAttribute(`[data-w="${s.drv}"][data-day="1"]`, 'aria-pressed') === 'true' && await p.locator('[data-alllots],[data-onelot]').count() === 0);
  check('one SEMUA HABIS button and a tile for every lot of the job, none answered', /SEMUA HABIS · 3 petak/.test(j2) && await p.locator('[data-rbtile^="c|j2|"]').count() === 3 && (j2.match(/belum dijawab/g) || []).length === 3, j2.replace(/\s+/g, ' ').slice(0, 400));
  check('2-3 is marked "buah lama" (older fruit), the others "hari ini"', /2-3\s*40 tandan · buah lama/.test(j2) && /2-1\s*220 tandan · hari ini/.test(j2), j2.replace(/\s+/g, ' ').slice(0, 300));
  check('the loader is a line in the same card: PEMUAT · IKUT TIKET', /PEMUAT · IKUT TIKET/.test(j2));
  await p.click('[data-rbtile="c|j2|2-1"]'); await p.waitForTimeout(150); await p.click('#sheet [data-sv="Y"]'); await p.waitForTimeout(200);
  await p.click('[data-rbtile="c|j2|2-2"]'); await p.waitForTimeout(150); await p.click('#sheet [data-sv="Y"]'); await p.waitForTimeout(200);
  await p.click('[data-rbtile="c|j2|2-3"]'); await p.waitForTimeout(150); await p.click('#sheet [data-sv="N"]'); await p.waitForTimeout(250);
  const sh = (await p.innerText('#sheet')).replace(/\s+/g, ' ');
  check('BELUM asks "Berapa tandan sudah ke ramp?" with − / +, out of the 40 in the block, before the reason', /Berapa tandan sudah ke ramp\?/.test(sh) && /daripada 40 tandan/.test(sh) && await p.locator('#sheet .stp [data-stp]').count() === 2 && sh.indexOf('ke ramp?') < sh.indexOf('Sebab?'), sh.slice(0, 300));
  await p.fill('#ls-got', '40'); await p.dispatchEvent('#ls-got', 'input'); await p.click('#sheet [data-sw="sempat"]'); await p.waitForTimeout(250);
  check('all 40 typed: it says tap HABIS and the sheet stays open', await p.isVisible('#ls-gerr') && /tekan HABIS/.test(await p.innerText('#ls-gerr')) && !(await p.evaluate(() => document.getElementById('sheet-back').hidden)));
  await p.fill('#ls-got', '24'); await p.dispatchEvent('#ls-got', 'input'); await p.click('#sheet .stp [data-stp="1"]'); await p.waitForTimeout(150);
  await p.click('#sheet [data-sw="sempat"]'); await p.waitForTimeout(300);
  check('25 to the ramp (typed 24, then +): the reason closes the sheet; the tile reads "BELUM · tak sempat · 25 ke ramp"', await p.evaluate(() => document.getElementById('sheet-back').hidden) && /BELUM · tak sempat · 25 ke ramp/.test(await p.innerText('[data-rbtile="c|j2|2-3"]')), await p.innerText('[data-rbtile="c|j2|2-3"]'));
  const st = await p.evaluate(() => { const d = Object.values(JSON.parse(localStorage.getItem('fh.workdraft')))[0]; return d.status.j2; });
  check('the reason says part went: "Petak 2-3 sebahagian ke ramp (25 tandan): tak sempat, baki kutip esok"', st.done === 'N' && /Petak 2-3 sebahagian ke ramp \(25 tandan\): tak sempat, baki kutip esok/.test(st.reason), JSON.stringify(st));
  await p.click('#rb-done'); await p.waitForTimeout(400);
  await p.evaluate(() => { localStorage.setItem('ea.queue', '[]'); });
  await p.click('#wk-check'); await p.waitForTimeout(500);
  for (let i = 0; i < 4; i++) { const go = await p.$('#wc-ok, #wp-ok, #ck-go'); if (go) { await go.click(); await p.waitForTimeout(400); } }
  const q2 = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').map(it => ({ tab: it.tab, task: it.row.task_code, lot: it.row.lot, b: it.row.bunches, pr: it.row.progress, cl: it.row.cleared, note: it.row.note })));
  const itf = q2.find(x => x.tab === 'FH_JOBDAY' && x.task === 'ITF') || {};
  check('the tractor job carries it lot by lot: "2-3 belum (tak sempat · 25 ke ramp)"', /2-1 siap, 2-2 siap, 2-3 belum \(tak sempat · 25 ke ramp\)/.test(itf.pr), JSON.stringify(itf));
  const c3 = q2.filter(x => x.tab === 'FH_COLLECT' && x.lot === '2-3');
  check('the ramp gets 25 bunches of 2-3, not cleared: the other 15 stay in the block', c3.length === 1 && c3[0].b === '25' && c3[0].cl !== 'Y' && /sebahagian ke ramp/.test(c3[0].note), JSON.stringify(c3));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
