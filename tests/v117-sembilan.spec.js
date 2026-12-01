// E-Book test (1.117) "Road to 9 out of 10" in Kerja, new look. YC Lee, 1 Dec 2026 6:53 am, "both ok". While a job is open
// the bottom menu hides and the SIAP bar is thinner; help is one line with "?" for the rest; a lot is HABIS / BELUM, a job
// SIAP / BELUM; BATAL for 5 seconds after SAMA SEMUA PETAK puts the lots back. Made-up people (Rule 8).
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
  const nav = () => p.evaluate(() => { const n = document.querySelector('.botbar'); return !!n && getComputedStyle(n).display !== 'none'; });
  check('the job list: the bottom menu is there', await nav());
  await p.click('[data-rbj="j1"]'); await p.waitForTimeout(400);
  check('a job open: the bottom menu hides; ‹ Senarai kerja is the way back', !(await nav()) && /Senarai kerja/i.test(await p.innerText('#room')));
  const bh = await p.evaluate(() => document.querySelector('.rb-bb').getBoundingClientRect().height);
  check('the SIAP bar is thin (under 120 px with its next-step line)', bh < 120, String(bh));
  const t = await p.innerText('.rb-jb');
  check('a lot is HABIS / BELUM (one word): "Petak habis?"', /Petak habis\?/.test(t) && await p.locator('[data-lj="j1"][data-lv="Y"]').first().innerText() === 'HABIS' && await p.locator('[data-lj="j1"][data-lv="N"]').first().innerText() === 'BELUM' && !/BELUM SIAP/.test(t), t.replace(/\s+/g, ' ').slice(0, 200));
  check('help is one line; the rest is hidden behind ?', /Tekan HABIS atau BELUM untuk setiap petak\./.test(t) && await p.isHidden('.rb-jb .q-more'));
  await p.click('.rb-jb [data-qhelp]'); await p.waitForTimeout(150);
  check('? opens the full help', await p.isVisible('.rb-jb .q-more') && /Kerja dikira ikut petak yang habis/.test(await p.innerText('.rb-jb .q-more')));
  for (const l of ids.lots) { const b2 = await p.$(`[data-lj="j1"][data-ll="${l}"][data-lv="Y"][aria-pressed="false"]`); if (b2) { await b2.click(); await p.waitForTimeout(250); } }
  await p.click('.rb-jb [data-allwho="j1"]'); await p.waitForTimeout(400);
  const ub = await p.evaluate(() => { const u = document.getElementById('undo-bar'); return u && !u.hidden ? u.innerText.replace(/\s+/g, ' ') : ''; });
  check('SAMA SEMUA PETAK: "BATAL · 5" at the top', /Sama semua petak · 2 orang BATAL · 5/.test(ub), ub);
  await p.click('#undo-btn'); await p.waitForTimeout(400);
  const h1 = await p.innerText('#rb-done-hint').catch(() => '');
  check('BATAL: the people have no lots again', /^Langkah: tekan SAMA SEMUA PETAK, atau petak setiap orang \(2 orang lagi\)/.test(h1), h1);
  await p.click('.rb-jb [data-allwho="j1"]'); await p.waitForTimeout(400);
  check('the job reads SIAP ✓', /SIAP ✓/.test(await p.innerText('[data-rbjob="j1"] .rb-jh')));
  await p.click('#rb-done'); await p.waitForTimeout(500);
  const st = await p.evaluate(() => [...document.querySelectorAll('[data-rbjob].on [data-st]')].map(b => b.innerText).join('|'));
  check('a day job: SIAP / BELUM', st === 'SIAP|BELUM', st);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
