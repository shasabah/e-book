// E-Book test (1.115) "Semak dulu": BETULKAN goes to the thing itself. YC Lee, 30 Nov 2026 7:18 pm, from Latihan with a
// screenshot of "Check first · 2 things" (tractor with no loader; names nearly the same): "The fix should press and go to
// the error". Each item has BETULKAN INI ›; ‹ FIX goes to the first. A tractor goes to its Jentera sheet; a name goes to
// that person's row in Kehadiran, lit up. In Jentera, a tractor whose staff chose "Tiada · muat sendiri" is not asked.
// Made-up names (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = EA.today(), P = (id, name, gang) => ({ id, name, gang: gang || 'Tuai · Harvest', sex: 'P', estate: 'SSGT' });
    localStorage.setItem('ea.people.SSGT', JSON.stringify([P('A1', 'Mariam Binti Abdullah'), P('A2', 'Maria Binti Lim'), P('H1', 'Halim Bin Contoh'), P('D1', 'Darman Bin Contoh', 'Pemandu')]));
    localStorage.setItem('fh.chits2', '[]'); localStorage.setItem('fh.work', '[]');
    localStorage.setItem('fh.backlog.SSGT', JSON.stringify({ estate: 'SSGT', at: '05:30', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [], fleet: [{ reg: 'SMQ6237', kind: 'tractor', model: 'Kinta SB100' }] }));
    const dr = { date: t, nextJob: 3, marks: { A1: 'H', H1: 'H', D1: 'H', A2: 'T' }, jobOf: { A1: 'j1', H1: 'j1', D1: 'j2' }, rain_mm: '0', rain_time: '', notes: {}, alertNotes: {},
      jobs: [{ key: 'j1', task: 'HA', block: '01', lots: ['1-7'], mandor: '' }, { key: 'j2', task: 'ITF', block: '01', lots: ['1-7'], mandor: '', mach: 'SMQ6237', wk: 'ffb' }],
      mach: { SMQ6237: { st: 'W', why: '', sdrv: '', sdo: '', kind: 'tractor' } } };
    localStorage.setItem('fh.draft2', JSON.stringify({ SSGT: dr }));
  });
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(1200);
  await p.click('#fh-check'); await p.waitForTimeout(500);
  const items = await p.evaluate(() => [...document.querySelectorAll('#sheet .ck-warn')].map(x => x.innerText.replace(/\s+/g, ' ')));
  check('"Semak dulu" lists the tractor with no loader and the near names, each with BETULKAN INI', items.length === 2 && /Traktor tanpa pemuat: Darman Bin Contoh \(SMQ6237\)/.test(items[0]) && /Mariam Binti Abdullah \(H\) · Maria Binti Lim \(T\)/.test(items[1]) && items.every(x => /BETULKAN INI/.test(x)), items.join(' || '));
  await p.click('#sheet [data-ckgo="1"]'); await p.waitForTimeout(600);
  const lit = await p.evaluate(() => { const x = document.querySelector('.ck-here'); if (!x) return ''; const r = x.getBoundingClientRect(); return x.innerText.replace(/\s+/g, ' ').slice(0, 60) + '|' + (r.top >= 0 && r.bottom <= innerHeight); });
  check('BETULKAN INI on the names: the sheet closes and Maria\'s row in Kehadiran is lit up, on the screen', !(await p.$('#sheet:not([hidden]) .ck-warn')) && /Maria Binti Lim/.test(lit) && /\|true$/.test(lit), lit);
  await p.click('#fh-check'); await p.waitForTimeout(500);
  await p.click('#ck-back'); await p.waitForTimeout(500);
  check('‹ FIX goes to the first thing: the tractor\'s own Jentera sheet opens', /SMQ6237/.test(await p.innerText('#jt-sh').catch(() => '')) && /Pemuat/.test(await p.innerText('#jt-sh').catch(() => '')));
  await p.click('#jt-sh [data-jtld=""]'); await p.waitForTimeout(200); await p.click('#jt-ok'); await p.waitForTimeout(400);
  await p.click('#fh-check'); await p.waitForTimeout(500);
  const items2 = await p.evaluate(() => [...document.querySelectorAll('#sheet .ck-warn')].map(x => x.innerText.replace(/\s+/g, ' ')));
  check('"Tiada · muat sendiri" chosen: the tractor is no longer asked about', items2.length === 1 && !/Traktor/.test(items2[0]), items2.join(' || '));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
