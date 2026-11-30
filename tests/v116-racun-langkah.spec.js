// E-Book test (1.116) Kerja in the new look: the bar above SIAP says the next step, and Racun's SAMA SEMUA PETAK is one wide
// button above the people. YC Lee, 30 Nov 2026 8:57 pm, "i agree with the 6" (sample "Sampel 6 Pembaikan" items 4 and 6).
// Names in a Ha job use the same letters as every other job. Made-up people (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.addInitScript(() => { window.EA_TEST_NOJT = 1; });
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(400);
  const ids = await p.evaluate(() => {
    const est = 'SSGT', all = EA.lists.workersFor(est).filter(w => !w.mdr), t = EA.today(), d = new Date(t + 'T00:00:00'); d.setDate(d.getDate() - 1);
    const y = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const lots = EA.lists.lotsFor(est, '02').slice(0, 2).map(l => l.lot), w = all.slice(0, 3).map(x => x.id);
    const R = (id, task, i, l) => ({ id: 'r' + i, worker_id: id, muster: 'H', task_code: task, block: '02', lots: l, mandor: '', status: 'active' });
    localStorage.setItem('fh.chits2', JSON.stringify([{ chit: 'MC-T1', date: t, estate: est, rev: 1, confirmedAt: '06:10', chitRowId: 'rc', alerts: [], rain_mm: '0', rain_time: '', checker: 'Ujian',
      jobs: [{ key: 'j1', task: 'CPS', block: '02', lots, mandor: '' }, { key: 'j2', task: 'MDR', block: '', lots: [], mandor: '' }],
      rows: [R(w[0], 'CPS', 1, lots.join(' ')), R(w[1], 'CPS', 2, lots.join(' ')), R(w[2], 'MDR', 3, '')] }]));
    localStorage.setItem('fh.dayclose', JSON.stringify([{ estate: est, date: y, closedAt: '18:00', status: 'closed' }])); localStorage.setItem('fh.work', JSON.stringify([]));
    return { w, lots };
  });
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  await p.click('[data-rbj="j1"]'); await p.waitForTimeout(400);
  const hint = () => p.innerText('#rb-done-hint').catch(() => '');
  // the lots may open answered (SIAP) or not; answer any that are not
  for (const l of ids.lots) { const b2 = await p.$(`[data-lj="j1"][data-ll="${l}"][data-lv="Y"][aria-pressed="false"]`); if (b2) { await b2.click(); await p.waitForTimeout(250); } }
  const h1 = await hint();
  check('the bar above SIAP says the next step in plain words (not "Belum lengkap: belum lengkap")', /^Langkah: tekan SAMA SEMUA PETAK, atau petak setiap orang \(2 orang lagi\)/.test(h1) && !/Belum lengkap/.test(h1), h1);
  const pos = await p.evaluate(() => { const b = document.querySelector('.rb-jb button.rb-all[data-allwho="j1"]'), r = document.querySelector('.rb-jb .wrow'); return b && r ? { wide: b.getBoundingClientRect().width > 250, above: !!(b.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING), text: b.innerText } : null; });
  check('SAMA SEMUA PETAK is one wide button above the people', !!pos && pos.wide && pos.above && /SAMA SEMUA PETAK/.test(pos.text) && await p.locator('.rb-jb .btn-ghost[data-allwho]').count() === 0, JSON.stringify(pos));
  const font = await p.evaluate(() => { const x = document.querySelector('.rb-jb .wrow .who-w b'); return x ? getComputedStyle(x).fontFamily : ''; });
  check('names use the same letters as other jobs (not the typewriter font)', !!font && !/mono|Menlo|Consolas/i.test(font), font);
  await p.click('.rb-jb [data-allwho="j1"]'); await p.waitForTimeout(400);
  check('SAMA SEMUA PETAK: the job is complete, the bar goes and SIAP opens', await p.isHidden('#rb-done-hint') && !(await p.$eval('#rb-done', x => x.disabled)), await hint());
  await p.click('#rb-done'); await p.waitForTimeout(500);
  if (!(await p.$('[data-rbjob="j2"].on'))) { await p.click('[data-rbj="j2"]').catch(() => {}); await p.waitForTimeout(400); }
  const h2 = await hint();
  check('a day job asks its own next step: "kerja ini SIAP atau BELUM?"', /^Langkah: kerja ini SIAP atau BELUM\?/.test(h2), h2);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
