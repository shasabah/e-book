// E-Book test (1.113) Jentera peringkat 1 in Kerja. Handoff_Jentera_Peringkat_1 §2.3 and §3, YC Lee 30 Nov 2026.
// Jentera is one job; one machine at a time, SETERUSNYA to the next. Tractor carrying fruit: no hours, the old
// "Traktor & pemuat" card merged in (one ITF line per driver, not two); other work block and hours. Lorry: fruit trips
// from the delivery notes, road stone keyed. Backhoe: up to 4 lines, end meter, start from yesterday, the difference in
// red but never locked; Meter rosak, Meter diganti, Rosak hari ini. Made-up people (Rule 8).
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
    const rows = [R(hv[0], 'HA', '01', '1-7', '', 1), R(hv[1], 'HA', '01', '1-7', '', 2), R(d1, 'ITF', '01', '1-7', 'SMQ6237', 3), R(ld, 'LFF', '01', '1-7', 'SMQ6237', 4),
      R(d2, 'OPR', '02', '', 'SD3894R', 5), R(d3, 'ETF', '', '', 'SJQ6259', 6)];
    localStorage.setItem('fh.chits2', JSON.stringify([{ chit: 'MC-T1', date: t, estate: est, rev: 1, confirmedAt: '06:10', chitRowId: 'rc', alerts: [], rain_mm: '0', rain_time: '', checker: 'Ujian',
      jobs: [{ key: 'j1', task: 'HA', block: '01', lots: ['1-7'], mandor: '' }, { key: 'j2', task: 'ITF', block: '01', lots: ['1-7'], mandor: '', mach: 'SMQ6237', wk: 'ffb', wks: ['workers', 'ffb'] },
        { key: 'j3', task: 'LFF', block: '01', lots: ['1-7'], mandor: '', mach: 'SMQ6237', wk: 'ffb' }, { key: 'j4', task: 'OPR', block: '02', lots: [], mandor: '', mach: 'SD3894R', wk: 'road' },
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
  const steps = await p.evaluate(() => [...document.querySelectorAll('[data-rbj]')].map(x => x.dataset.rbj + ':' + x.innerText.replace(/\s+/g, ' ')));
  check('Kerja: two jobs — Menuai and Jentera; no separate "Traktor & pemuat", no OPR or ETF job', steps.length === 2 && /^j1:/.test(steps[0]) && /^JT:.*Jentera.*3 jentera/.test(steps[1]) && !steps.some(s => /Traktor & pemuat/.test(s)), steps.join(' || '));

  // the harvest first
  await p.click('[data-rbj="j1"]'); await p.waitForTimeout(300);
  for (let i = 0; i < 2; i++) { const inp = await p.$('[data-rbopen] input[data-rbin="j1"]'); if (inp) { await inp.fill('40'); await inp.press('Enter'); } await p.waitForTimeout(300); }
  await p.click('[data-rball="h|j1"]').catch(() => {}); await p.waitForTimeout(300);
  if (await p.$eval('#rb-done', x => x.disabled)) console.log('HARVEST: ' + (await p.innerText('#rb-list')).replace(/\s+/g, ' ').slice(0, 400) + ' | ' + await p.innerText('#rb-done-hint'));
  await p.click('#rb-done'); await p.waitForTimeout(500);
  if (!(await p.$('[data-jtcard]'))) { await p.click('[data-rbj="JT"]').catch(() => {}); await p.waitForTimeout(400); }
  const first = await p.evaluate(() => { const c = document.querySelector('[data-jtcard]'); return c ? c.dataset.jtcard : ''; });
  check('Jentera opens on one machine at a time, the tractor first', first === 'SMQ6237' && (await p.$$('[data-jtcard]')).length === 1, first);
  check('the tractor\'s fruit line: hours box shut', await p.$eval('[data-jtcard="SMQ6237"] input[data-jtl="hrs"][data-n="0"]', x => x.disabled));
  // 1.116 (YC Lee 30 Nov 8:57 pm, sample item 5): the work in full on its own line, Blok and Jam named under it, the note one line
  const lay = await p.evaluate(() => { const c = document.querySelector('[data-jtcard="SMQ6237"]'), w = c.querySelector('select[data-jtl="wk"]'), ln = w.parentNode;
    return { full: w.getBoundingClientRect().width >= ln.getBoundingClientRect().width - 4, head: !!c.querySelector('.jt-lnh'), lbl: [...ln.querySelectorAll('.jt-lb > span')].map(x => x.innerText).join(','), merged: /digabung di sini/.test(c.innerText) }; });
  check('1.116: the tractor\'s work runs the full width; Blok and Jam named under it; no old note', lay.full && !lay.head && lay.lbl === 'Blok,Jam' && !lay.merged, JSON.stringify(lay));
  if (process.env.SHOT) { const c = await p.$('[data-jtcard="SMQ6237"]'); await c.screenshot({ path: process.env.SHOT + '/tractor.png' }); }
  check('the old Traktor & pemuat lot question is inside the tractor\'s card', !!(await p.$('[data-jtcard="SMQ6237"] [data-rball="c|j2"]')) && /PEMUAT · IKUT TIKET/.test(await p.innerText('[data-jtcard="SMQ6237"]')));
  await p.click('[data-rball="c|j2"]'); await p.waitForTimeout(400);
  // 1.115: the chit gave the tractor two works (send workers in the morning, then fruit): Kerja opens a line for each, fruit first
  const wk0 = await p.$eval('[data-jtcard="SMQ6237"] select[data-jtl="wk"][data-n="0"]', x => x.value), wk1 = await p.$eval('[data-jtcard="SMQ6237"] select[data-jtl="wk"][data-n="1"]', x => x.value);
  check('the chit\'s two tractor works open as two lines: fruit (no hours) and "Hantar pekerja ke ladang"', wk0 === 'ffb' && wk1 === 'workers', wk0 + ' / ' + wk1);
  await p.click('[data-jtadd="SMQ6237"]'); await p.waitForTimeout(300);
  const wk2 = await p.$eval('[data-jtcard="SMQ6237"] select[data-jtl="wk"][data-n="2"]', x => x.value);
  check('+ KERJA LAIN HARI INI adds a third line (Angkut baja), not fruit again', wk2 === 'fert', wk2);
  await p.click('[data-jtdel="SMQ6237"]'); await p.waitForTimeout(300);
  check('SETERUSNYA shut: block and hours of the second line missing', await p.$eval('[data-jtnext="SMQ6237"]', x => x.disabled));
  await p.selectOption('[data-jtcard="SMQ6237"] select[data-jtl="block"][data-n="1"]', '03'); await p.waitForTimeout(300);
  await p.fill('[data-jtcard="SMQ6237"] input[data-jtl="hrs"][data-n="1"]', '2.5'); await p.waitForTimeout(200);
  check('… open once both are keyed', !(await p.$eval('[data-jtnext="SMQ6237"]', x => x.disabled)), await p.innerText('[data-jtcalc="SMQ6237"]'));
  await p.click('[data-jtnext="SMQ6237"]'); await p.waitForTimeout(400);

  // the lorry
  const lr = await p.innerText('[data-jtcard="SJQ6259"]').catch(() => '');
  check('lorry: "2 trip setakat ini" from the delivery notes (this phone 1, office 2), nothing to key for fruit', /2 trip setakat ini/.test(lr), lr.replace(/\s+/g, ' ').slice(0, 200));
  await p.fill('[data-jtcard="SJQ6259"] input[data-jtf="trips"]', '3'); await p.waitForTimeout(200);
  check('road stone keyed: "= 2 trip buah + 3 trip batu"', /= 2 trip buah \+ 3 trip batu/.test(await p.innerText('[data-jtcalc="SJQ6259"]')));
  await p.click('[data-jtnext="SJQ6259"]'); await p.waitForTimeout(400);

  // the backhoe
  const bh = '[data-jtcard="SD3894R"]';
  check('backhoe: the start meter is yesterday\'s (7836)', /Meter mula \(dari semalam\)\s*7836/.test(await p.innerText(bh)), (await p.innerText(bh)).replace(/\s+/g, ' ').slice(0, 300));
  check('SETERUSNYA shut: hours and end meter missing', await p.$eval(bh + ' [data-jtnext]', x => x.disabled));
  await p.fill(bh + ' input[data-jtl="hrs"][data-n="0"]', '6'); await p.fill(bh + ' input[data-jtf="end"]', '7830'); await p.waitForTimeout(200);
  check('end below start: says so, shut', /Meter tamat mesti lebih/.test(await p.innerText(bh + ' [data-jtcalc]')) && await p.$eval(bh + ' [data-jtnext]', x => x.disabled));
  await p.fill(bh + ' input[data-jtf="end"]', '7841'); await p.waitForTimeout(200);
  const calc = await p.innerText(bh + ' [data-jtcalc]');
  check('hours 6 against meter 5: "beza +1" in amber (1.117: blocks nothing, so not red), SETERUSNYA still open (no lock)', /Jumlah 6 jam · meter 5 · beza \+1/.test(calc) && !!(await p.$(bh + ' [data-jtcalc] .warn')) && !(await p.$eval(bh + ' [data-jtnext]', x => x.disabled)), calc);
  await p.fill(bh + ' input[data-jtl="hrs"][data-n="0"]', '17'); await p.waitForTimeout(200);
  check('more than 16 hours: shut', /Lebih 16 jam/.test(await p.innerText(bh + ' [data-jtcalc]')) && await p.$eval(bh + ' [data-jtnext]', x => x.disabled));
  await p.fill(bh + ' input[data-jtl="hrs"][data-n="0"]', '6'); await p.waitForTimeout(200);
  for (let i = 0; i < 3; i++) { await p.click('[data-jtadd="SD3894R"]'); await p.waitForTimeout(250); }
  check('up to 4 lines, then no + KERJA LAIN', (await p.$$(bh + ' select[data-jtl="wk"]')).length === 4 && !(await p.$('[data-jtadd="SD3894R"]')));
  for (let i = 0; i < 3; i++) { await p.click('[data-jtdel="SD3894R"]'); await p.waitForTimeout(250); }
  await p.click(bh + ' [data-jttick="dead"]'); await p.waitForTimeout(300);
  check('Meter rosak: the meter boxes go, hours from the book, open; "hari ke-7 naik kepada Liew"', !(await p.$(bh + ' input[data-jtf="end"]')) && /hari ke-7 naik kepada Liew/.test(await p.innerText(bh)) && !(await p.$eval(bh + ' [data-jtnext]', x => x.disabled)));
  await p.click(bh + ' [data-jttick="dead"]'); await p.waitForTimeout(300);
  await p.click(bh + ' [data-jttick="swap"]'); await p.waitForTimeout(300);
  await p.fill(bh + ' input[data-jtf="oldEnd"]', '7838'); await p.fill(bh + ' input[data-jtf="newStart"]', '0'); await p.fill(bh + ' input[data-jtf="end"]', '3'); await p.waitForTimeout(200);
  check('Meter diganti: both parts count (2 + 3 = meter 5)', /meter 5/.test(await p.innerText(bh + ' [data-jtcalc]')), await p.innerText(bh + ' [data-jtcalc]'));
  await p.click(bh + ' [data-jttick="brk"]'); await p.waitForTimeout(300);
  check('Rosak hari ini: shut until what broke is picked', await p.$eval(bh + ' [data-jtnext]', x => x.disabled) && /Pilih apa yang rosak/.test(await p.innerText(bh + ' [data-jtcalc]')));
  await p.click(bh + ' [data-jtwhy="Hidraulik"]'); await p.waitForTimeout(300);
  if (process.env.SHOT) { const c = await p.$(bh); await c.screenshot({ path: process.env.SHOT + '/backhoe.png' }); }
  await p.click(bh + ' [data-jtnext]'); await p.waitForTimeout(400);
  const left = await p.evaluate(() => document.body.innerText);
  check('all three keyed: "Tiada apa untuk dikunci" lists stand by and broken from the chit', /Tiada apa untuk dikunci/.test(left) && /SD4867U[\s\S]*SIMPANAN/.test(left) && /SAA9052R[\s\S]*ROSAK/.test(left));
  await p.click('#rb-done'); await p.waitForTimeout(500);
  await p.click('#wk-check'); await p.waitForTimeout(500);
  const sheet = await p.innerText('#sheet').catch(() => '');
  if (!(await p.$('#wc-ok'))) console.log('SHEET: ' + sheet.slice(0, 600));
  for (const bt of await p.$$('#sheet [data-low][data-why="0"]')) { await bt.click(); await p.waitForTimeout(100); }   // under 80% of target: pick a reason
  if (await p.$eval('#wc-ok', x => x.disabled)) console.log('SHEET: ' + sheet.replace(/\s+/g, ' ').slice(0, 600));
  await p.click('#wc-ok'); await p.waitForTimeout(600);
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]'));
  const W = q.filter(x => x.tab === 'FH_WORK').map(x => x.row), J = q.filter(x => x.tab === 'FH_JOBDAY').map(x => x.row);
  const of = (w, t) => W.filter(r => r.worker_id === w && (!t || r.task_code === t));
  check('one ITF line for the tractor driver, not two (machine SMQ6237, work ffb, the lot)', of(ids.d1, 'ITF').length === 1 && of(ids.d1, 'ITF')[0].machine === 'SMQ6237' && of(ids.d1, 'ITF')[0].work === 'ffb' && of(ids.d1, 'ITF')[0].lot === '1-7', JSON.stringify(of(ids.d1)));
  check('… and his sending-workers line: OPF · Blk 03 · 2.5 h · qty 0 (the day stays on the fruit line)', of(ids.d1, 'OPF').length === 1 && of(ids.d1, 'OPF')[0].block === '03' && of(ids.d1, 'OPF')[0].hours === '2.5' && of(ids.d1, 'OPF')[0].qty === '0' && of(ids.d1, 'OPF')[0].work === 'workers');
  check('the loader keeps his LFF line, no machine', of(ids.ld, 'LFF').length === 1 && !of(ids.ld, 'LFF')[0].machine);
  const e = of(ids.d3, 'ETF');
  check('lorry: ETF mill qty 1 with 2 trips, and road stone qty 0 with 3 trips', e.length === 2 && e.some(r => r.work === 'mill' && r.qty === '1' && r.trips === '2') && e.some(r => r.work === 'stone' && r.qty === '0' && r.trips === '3'), JSON.stringify(e));
  const o = of(ids.d2, 'OPR');
  check('backhoe: OPR road Blk 02, 6 h, qty 1, meters 7836 → 3 with the replaced meter (7838 / 0), broke Hidraulik', o.length === 1 && o[0].block === '02' && o[0].hours === '6' && o[0].qty === '1' && o[0].meter_start === '7836' && o[0].meter_end === '3' &&
    o[0].meter_old_end === '7838' && o[0].meter_new_start === '0' && o[0].broke === 'Hidraulik' && o[0].machine === 'SD3894R', JSON.stringify(o));
  check('the job lines carry the machine (FH_JOBDAY machine)', J.some(j => j.task_code === 'OPR' && j.machine === 'SD3894R') && J.some(j => j.task_code === 'ITF' && j.machine === 'SMQ6237'), JSON.stringify(J.map(j => j.task_code + ':' + j.machine)));
  // the next morning's chit opens the backhoe as ROSAK (it broke in Kerja)
  await p.evaluate(() => {
    const cs = JSON.parse(localStorage.getItem('fh.chits2')), d = new Date(EA.today() + 'T00:00:00'); d.setDate(d.getDate() - 1);
    cs[0].date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    localStorage.setItem('fh.chits2', JSON.stringify(cs)); localStorage.setItem('fh.draft2', JSON.stringify({}));
    EA.ui.closeSheet(); location.hash = 'field-harvest';
  });
  await p.waitForTimeout(1200);
  const nx = await p.evaluate(() => { const x = document.querySelector('#fh-mach [data-jt="SD3894R"]'); return x ? x.innerText.replace(/\s+/g, ' ') : ''; });
  check('"Rosak hari ini" in Kerja: tomorrow\'s chit opens the backhoe as ROSAK · Hidraulik', /ROSAK/.test(nx) && /Hidraulik/.test(nx), nx);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
