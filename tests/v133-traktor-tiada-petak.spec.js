// E-Book test (1.133) Ferezelly, Sugut, 16 Dec 2026 6:43 am: "issue to submit". The chit gave the fruit tractor no lot, so
// Jentera asked "Buah habis dikutip ke ramp?" with "SEMUA HABIS · 0 petak": nothing to answer, SETERUSNYA shut for good and
// the day could not be saved. Now a tractor with no lot has no lot question; the rest of its card is keyed as before.
// Made-up people (Rule 8). Setup copied from v113.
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
  const ids = await p.evaluate(() => {
    const est = 'SSGT', all = EA.lists.workersFor(est).filter(w => !w.mdr), t = EA.today(), d = new Date(t + 'T00:00:00'); d.setDate(d.getDate() - 1);
    const y = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const hv = all.slice(0, 2).map(w => w.id), d1 = all[2].id, ld = all[3].id, d2 = all[4].id, d3 = all[5].id;
    const R = (w, task, block, lots, mach, i) => ({ id: 'r' + i, worker_id: w, muster: 'H', task_code: task, block, lots, mandor: '', machine: mach || '', status: 'active' });
    const rows = [R(hv[0], 'HA', '01', '1-7', '', 1), R(hv[1], 'HA', '01', '1-7', '', 2), R(d1, 'ITF', '02', '', 'SMQ6237', 3), R(ld, 'LFF', '02', '', 'SMQ6237', 4),
      R(d2, 'OPR', '02', '', 'SD3894R', 5), R(d3, 'ETF', '', '', 'SJQ6259', 6)];
    localStorage.setItem('fh.chits2', JSON.stringify([{ chit: 'MC-T1', date: t, estate: est, rev: 1, confirmedAt: '06:10', chitRowId: 'rc', alerts: [], rain_mm: '0', rain_time: '', checker: 'Ujian',
      jobs: [{ key: 'j1', task: 'HA', block: '01', lots: ['1-7'], mandor: '' }, { key: 'j2', task: 'ITF', block: '02', lots: [], mandor: '', mach: 'SMQ6237', wk: 'ffb', wks: ['workers', 'ffb'] },
        { key: 'j3', task: 'LFF', block: '02', lots: [], mandor: '', mach: 'SMQ6237', wk: 'ffb' }, { key: 'j4', task: 'OPR', block: '02', lots: [], mandor: '', mach: 'SD3894R', wk: 'road' },
        { key: 'j5', task: 'ETF', block: '', lots: [], mandor: '', mach: 'SJQ6259', wk: 'mill' }],
      mach: { SMQ6237: { kind: 'tractor', st: 'W', drv: d1, wk: 'ffb', task: 'ITF', block: '01', lds: [ld] }, SD4867U: { kind: 'tractor', st: 'S', why: '', sdrv: '', sdo: '' },
        SD3894R: { kind: 'backhoe', st: 'W', drv: d2, wk: 'road', task: 'OPR', block: '02', lds: [] }, SAA9052R: { kind: 'excavator', st: 'B', why: 'Hidraulik' },
        SJQ6259: { kind: 'lorry', st: 'W', drv: d3, wk: 'mill', task: 'ETF', block: '', lds: [] } },
      rows }]));
    localStorage.setItem('fh.dayclose', JSON.stringify([{ estate: est, date: y, closedAt: '18:00', status: 'closed' }])); localStorage.setItem('fh.work', JSON.stringify([]));
    localStorage.setItem('fh.collect', JSON.stringify([{ date: t, estate: est, at: '10:00', lines: [], dispatch: { trip: 'LR-1', lorry: 'sjq 6259', dn: '1', bunches: '300' } }]));
    const tr = {}; tr[t] = 2;
    localStorage.setItem('fh.backlog.SSGT', JSON.stringify({ estate: est, at: '05:30', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [],
      fleet: [{ reg: 'SJQ6259', kind: 'lorry', model: 'Howo', home: 'PTAN', trips: tr }, { reg: 'SMQ6237', kind: 'tractor', model: 'Kinta SB100', home: 'SSGT' },
        { reg: 'SD4867U', kind: 'tractor', model: 'Kinta SB90', home: 'SSGT' }, { reg: 'SD3894R', kind: 'backhoe', model: 'JCB 3DX', home: 'SSGT', meter: 7836, meterAt: y },
        { reg: 'SAA9052R', kind: 'excavator', model: 'Hitachi EX120', home: 'SSGT' }] }));
    return { hv, d1, ld, d2, d3 };
  });
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  await p.click('[data-rbj="j1"]'); await p.waitForTimeout(300);
  for (let i = 0; i < 2; i++) { const inp = await p.$('[data-rbopen] input[data-rbin="j1"]'); if (inp) { await inp.fill('40'); await inp.press('Enter'); } await p.waitForTimeout(300); }
  await p.click('[data-rball="h|j1"]').catch(() => {}); await p.waitForTimeout(300);
  await p.click('#rb-done'); await p.waitForTimeout(500);
  if (!(await p.$('[data-jtcard]'))) { await p.click('[data-rbj="JT"]').catch(() => {}); await p.waitForTimeout(400); }
  const card = await p.innerText('[data-jtcard="SMQ6237"]').catch(() => '');
  check('the tractor with no lot on the chit: "Tiada petak dalam chit untuk traktor ini", no "SEMUA HABIS · 0 petak"', /Tiada petak dalam chit untuk traktor ini/.test(card) && !/SEMUA HABIS · 0 petak/.test(card), card.replace(/\s+/g, ' ').slice(0, 300));
  await p.selectOption('[data-jtcard="SMQ6237"] select[data-jtl="block"][data-n="1"]', '03'); await p.waitForTimeout(300);
  await p.fill('[data-jtcard="SMQ6237"] input[data-jtl="hrs"][data-n="1"]', '2'); await p.waitForTimeout(200);
  check('… SETERUSNYA opens once the other work\'s block and hours are keyed', !(await p.$eval('[data-jtnext="SMQ6237"]', x => x.disabled)), await p.innerText('[data-jtcalc="SMQ6237"]'));
  await p.click('[data-jtnext="SMQ6237"]'); await p.waitForTimeout(400);
  await p.fill('[data-jtcard="SJQ6259"] input[data-jtf="trips"]', '0').catch(() => {}); await p.waitForTimeout(200);
  await p.click('[data-jtnext="SJQ6259"]').catch(() => {}); await p.waitForTimeout(400);
  const bh = '[data-jtcard="SD3894R"]';
  await p.fill(bh + ' input[data-jtl="hrs"][data-n="0"]', '5'); await p.fill(bh + ' input[data-jtf="end"]', '7841'); await p.waitForTimeout(200);
  await p.click(bh + ' [data-jtnext]'); await p.waitForTimeout(400);
  check('every machine keyed: SIAP · KE SENARAI opens', !(await p.$eval('#rb-done', x => x.disabled)), await p.innerText('#rb-done-hint').catch(() => ''));
  await p.click('#rb-done'); await p.waitForTimeout(500);
  await p.click('#wk-check'); await p.waitForTimeout(500);
  for (const bt of await p.$$('#sheet [data-low][data-why="0"]')) { await bt.click(); await p.waitForTimeout(100); }
  const okb = await p.$('#wc-ok');
  check('the day can be saved', !!okb && !(await okb.evaluate(x => x.disabled)), (await p.innerText('#sheet').catch(() => '')).replace(/\s+/g, ' ').slice(0, 400));
  if (okb) { await okb.click(); await p.waitForTimeout(600); }
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]'));
  const W = q.filter(x => x.tab === 'FH_WORK').map(x => x.row);
  const t = W.filter(r => r.worker_id === ids.d1);
  check('the driver\'s fruit line is saved (ITF, machine SMQ6237, no lot) with his other work', t.some(r => r.task_code === 'ITF' && r.machine === 'SMQ6237' && r.lot === '') && t.some(r => r.block === '03' && r.hours === '2'), JSON.stringify(t));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
