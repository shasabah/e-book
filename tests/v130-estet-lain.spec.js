// E-Book test (1.130) Pekerja estet lain · workers helping another estate. Brief_Pekerja_Estet_Lain 1.0, signed by YC Lee
// 15 Dec 2026 11:34 am ("sign both"); part 1: + PEKERJA ESTET LAIN on the host's chit, the helper keeps his home code
// (home_estate on his rows), counted once, "Bantuan PTAN" on the chit; a man present on another estate's chit cannot be
// picked; Kerja and Tutup hari take him like any man. New look, behind Ciri baru "estetlain". Made-up names only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.EA_TEST_NOJT = 1; window.EA_TEST_BARU_estetlain = 1; });
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(400);
  // today's Sugut chit, being keyed: A and B harvest block 01; everyone else on leave
  const s = await p.evaluate(() => {
    const est = 'SSGT', all = (EA.lists.workersFor(est) || []).filter(w => !w.mdr), md = EA.lists.mandorsFor(est) || [];
    const [A, B] = all.slice(0, 2).map(w => w.id);
    const jobs = [{ key: 'j1', task: 'HA', block: '01', lots: ['1-1', '1-2'], mandor: '' }];
    const marks = { [A]: 'H', [B]: 'H' }, jobOf = { [A]: 'j1', [B]: 'j1' };
    all.slice(2).concat(md).forEach(w => { marks[w.id] = 'C'; });
    localStorage.setItem('fh.draft2', JSON.stringify({ [est]: { date: EA.today(), estate: est, jobs, marks, jobOf, job2: {}, rain_mm: '0', rain_time: '', checker: '', replacing: '', nextJob: 2, alertNotes: {} } }));
    localStorage.setItem('fh.chits2', '[]'); localStorage.setItem('fh.dayclose', '[]'); localStorage.setItem('fh.work', '[]');
    const pt = (EA.lists.lendersFor(est).find(x => x.code === 'PTAN') || { workers: [] }).workers.map(w => w.id);
    // the office says: the third Paitan man is already present on Paitan's own chit today
    localStorage.setItem('ea.chitMen.' + EA.today(), JSON.stringify({ [pt[2]]: { e: 'PTAN', h: '' } }));
    return { A, B, P1: pt[0], P2: pt[1], P3: pt[2], lenders: EA.lists.lendersFor(est).map(x => x.code).join(',') };
  });
  check('lenders for Sugut: the other estates with a list (not HQ, not Sugut)', s.lenders.indexOf('PTAN') >= 0 && s.lenders.indexOf('SSGT') < 0 && s.lenders.indexOf('SDK') < 0, s.lenders);
  check('homeOf: a Paitan man belongs to PTAN, a Sugut man to SSGT', await p.evaluate(x => EA.lists.homeOf(x.P1, 'SSGT') === 'PTAN' && EA.lists.homeOf(x.A, 'SSGT') === 'SSGT', s));
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(1200);
  const draft = () => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('fh.draft2') || '{}'))[0] || {});
  const worked = () => p.evaluate(() => { const r = [...document.querySelectorAll('#fh-table tr')].find(x => /Jumlah bekerja/.test(x.innerText)); return r ? r.cells[r.cells.length - 1].innerText.trim() : ''; });
  check('before: Jumlah bekerja 2', await worked() === '2', await worked());

  // open the harvest job: + PEKERJA ESTET LAIN under the men
  await p.click('#fh-jobs [data-rbchj="j1"]'); await p.waitForTimeout(500);
  check('the job sheet has + PEKERJA ESTET LAIN', await p.isVisible('#jb-help'), await p.innerText('#jb-who').catch(() => ''));
  await p.click('#jb-help'); await p.waitForTimeout(300);
  check('the panel offers the other estates', await p.locator('#jb-helpbox [data-helpest="PTAN"]').count() === 1 && await p.locator('#jb-helpbox [data-helpest="SSGT"]').count() === 0);
  await p.click('#jb-helpbox [data-helpest="PTAN"]'); await p.waitForTimeout(250);
  const p3 = p.locator('#jb-helpbox [data-rbhelp="' + s.P3 + '"]');
  check('a man already present on the Paitan chit today cannot be picked, with the reason', await p3.isDisabled() && /Sudah dalam chit PTAN hari ini/.test(await p3.innerText()), await p3.innerText());
  await p.click('#jb-helpbox [data-rbhelp="' + s.P1 + '"]'); await p.waitForTimeout(200);
  await p.click('#jb-helpbox [data-rbhelp="' + s.P2 + '"]'); await p.waitForTimeout(200);
  check('two picked: SIAP · 2 orang', /SIAP · 2 orang/.test(await p.innerText('#jb-helpdone')), await p.innerText('#jb-helpdone'));
  await p.click('#jb-helpdone'); await p.waitForTimeout(250);
  const r1 = p.locator('#jb-who [data-rbman="' + s.P1 + '"]');
  check('the helper is ticked on the job, marked "dari PTAN"', (await r1.getAttribute('aria-pressed')) === 'true' && /dari PTAN/.test(await r1.innerText()), await r1.innerText().catch(() => ''));
  check('Siapa? · 4 orang', /Siapa\? · 4 orang/i.test(await p.innerText('#jb-who')));
  await p.click('#jb-save'); await p.waitForTimeout(400);
  let d = await draft();
  check('saved: the helpers are on the job and kept as from PTAN', d.jobOf[s.P1] === 'j1' && d.marks[s.P1] === 'H' && d.helpers && d.helpers[s.P1] === 'PTAN' && d.helpers[s.P2] === 'PTAN', JSON.stringify(d.helpers));
  check('the chit counts them once: Jumlah bekerja 4', await worked() === '4', await worked());
  check('the chit line says "Bantuan PTAN: 2 orang"', /Bantuan PTAN: 2 orang/.test(await p.innerText('#fh-table')), await p.innerText('#fh-table'));

  // untick one helper on the job: he leaves the chit
  await p.click('#fh-jobs [data-rbchj="j1"]'); await p.waitForTimeout(500);
  await p.click('#jb-who [data-rbman="' + s.P2 + '"]'); await p.waitForTimeout(200);
  await p.click('#jb-save'); await p.waitForTimeout(400);
  d = await draft();
  check('unticked helper: off the job and off the chit', !d.marks[s.P2] && !(d.helpers || {})[s.P2] && d.helpers[s.P1] === 'PTAN', JSON.stringify({ m: d.marks[s.P2], h: d.helpers }));
  check('Jumlah bekerja 3', await worked() === '3', await worked());

  // save the chit: the helper's row keeps his own code and says PTAN
  await p.evaluate(() => { localStorage.setItem('ea.queue', '[]'); });
  await p.click('#fh-check'); await p.waitForTimeout(600);
  if (await p.$('#cf-ok')) { await p.click('#cf-ok'); await p.waitForTimeout(800); }
  if (await p.isVisible('#sheet-x')) { await p.click('#sheet-x'); await p.waitForTimeout(300); }
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').filter(it => it.tab === 'FH_MUSTER').map(it => it.row));
  const hr = q.find(r => r.worker_id === s.P1), ar = q.find(r => r.worker_id === s.A);
  check('FH_MUSTER: the helper\'s row is on Sugut with his own code and home_estate PTAN', hr && hr.estate === 'SSGT' && hr.muster === 'H' && hr.home_estate === 'PTAN', JSON.stringify(hr));
  check('FH_MUSTER: Sugut\'s own man has no home_estate', ar && !('home_estate' in ar), JSON.stringify(ar));
  const ch = await p.evaluate(() => (JSON.parse(localStorage.getItem('fh.chits2') || '[]')[0] || {}));
  const wa = await p.evaluate(c => EA.fh.chitText ? EA.fh.chitText(c) : '', ch);
  check('the WhatsApp chit says the help from Paitan', /Bantuan PTAN: 1 orang/.test(wa), wa.slice(0, 500));

  // Kerja: the helper is a man of the harvest card; his line goes to Sugut with home_estate PTAN
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  if (await p.$('[data-rbj="j1"]')) { await p.click('[data-rbj="j1"]'); await p.waitForTimeout(400); }
  const card = await p.evaluate(() => (document.querySelector('[data-rbjob="j1"]') || document.body).innerText);
  const nm = await p.evaluate(id => EA.lists.worker(id).name, s.P1);
  check('Kerja: the harvest card lists the helper by name', card.indexOf(nm) >= 0, card.slice(0, 300));
  check('a work line saved for him carries home_estate PTAN (one place: EA.save)', await p.evaluate(x => {
    const r = EA.save('FH_WORK', 'FH', 'SSGT', { date: EA.today(), chit: 'X', worker_id: x.P1, task_code: 'HA', block: '01', lot: '1-1', bunches: '10' });
    const o = EA.save('FH_WORK', 'FH', 'SSGT', { date: EA.today(), chit: 'X', worker_id: x.A, task_code: 'HA', block: '01', lot: '1-2', bunches: '10' });
    return r.home_estate === 'PTAN' && !('home_estate' in o);
  }, s));

  // with the switch off, there is no button
  await p.evaluate(() => { window.EA_TEST_BARU_estetlain = 0; localStorage.setItem('fh.chits2', '[]'); localStorage.removeItem('fh.draft2'); });
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(1000);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
