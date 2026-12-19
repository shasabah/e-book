// E-Book test (1.138) The chit screen redrawn after it was left. YC Lee 19 Dec 2026 2:59 pm "Fix paitan chit": the Paitan
// staff phone stopped with "Cannot set properties of null (setting 'innerHTML')" in drawRows (17 Dec 7:50 am, 19 Dec 7:55 am).
// A sheet opened from the chit (a job) can still be on screen after the phone's back button has left the
// chit; its button then redrew Kehadiran and the chit table, which were no longer there. Now nothing is drawn, nothing is
// lost, and back on the chit the change is there. New look (Rupa Baru), Paitan, made-up workers (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const PORT = process.env.EB_PORT || 8765;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 360, height: 740 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.EA_TEST_NOJT = 1; });
  await p.goto('http://localhost:' + PORT + '/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /paitan/i.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(400);
  const s = await p.evaluate(() => {
    const est = 'PTAN', all = EA.lists.workersFor(est) || [];
    const d = { date: EA.today(), nextJob: 3, marks: {}, jobOf: {}, rain_mm: '0', rain_time: '',
      jobs: [{ key: 'j1', task: 'HA', block: '01', lots: [], mandor: '' }, { key: 'j2', task: 'CPS', block: '01', lots: [], mandor: '' }] };
    all.forEach((w, i) => { if (i < 4) { d.marks[w.id] = 'H'; d.jobOf[w.id] = 'j1'; } });
    localStorage.setItem('fh.draft2', JSON.stringify({ PTAN: d }));
    return { n: all.length, ids: all.map(w => w.id), est: EA.currentEstate ? EA.currentEstate() : '' };
  });
  check('setup: Paitan has made-up workers', s.n >= 8, s.n + ' workers, estate ' + s.est);
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(1200);
  check('the chit opens with Kehadiran', await p.locator('#fh-rows').count() === 1);

  // 1 · the job sheet left open, the phone's back button, then SIMPAN on the sheet
  await p.click('[data-rbchj="j2"]'); await p.waitForTimeout(400);
  check('the CPS job sheet is open', await p.isVisible('#jb-save'));
  await p.click('#jb-who [data-rbman="' + s.ids[5] + '"]'); await p.waitForTimeout(150);
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(700);
  const sheetStill = await p.isVisible('#jb-save').catch(() => false);
  if (sheetStill) { await p.click('#jb-save'); await p.waitForTimeout(500); }
  check('back pressed with the sheet open: no "Cannot set properties of null"', !errs.some(e => /Cannot set properties of null|reading 'innerHTML'/.test(e)), errs.join(' | ') + (sheetStill ? ' (sheet stayed, SIMPAN pressed)' : ' (sheet closed with the screen)'));

  // 2 · back on the chit: what was chosen on the sheet is kept, and the screen works
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(1200);
  const d1 = await p.evaluate(() => JSON.parse(localStorage.getItem('fh.draft2')).PTAN);
  check('back on the chit: the man chosen on the sheet is on CPS (nothing lost)', d1 && d1.jobOf[s.ids[5]] === 'j2' && d1.marks[s.ids[5]] === 'H', d1 && JSON.stringify(d1.jobOf));
  check('… Kehadiran and the chit table are drawn again', await p.locator('#fh-rows .wrow, #fh-rows [data-rbrow]').count() > 0 && (await p.innerText('#fh-table')).length > 0);
  check('… and the CPS line shows him', /1 orang/.test(await p.innerText('[data-rbchj="j2"]')), await p.innerText('[data-rbchj="j2"]'));
  check('no page errors at all', errs.length === 0, errs.join(' | '));
  await b.close();
})();
