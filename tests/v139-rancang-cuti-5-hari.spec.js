// E-Book test (1.139). Rancang cuti 5 hari (Brief_Rancang_Cuti_5_Hari, YC Lee 22 Dec 2026 6:45 am "Sign").
// Tue 22/12: the staff plans his leave days 23, 24 and 26 Dec. 26 Dec is 4 days ahead: the picker now offers 5 days.
// Mon 28/12 (25 Dec holiday, 27 Dec Sunday): the oldest planned day comes first. 23 Dec is 5 working days back
//   (28, 26, 24, 23, 22) and can still be confirmed; its chit is dated 23 Dec and its work opens.
// A normal (not planned) 23 Dec chit stays shut on 28 Dec (the 5-day window counting today, unchanged).
// Mon 4/1/2027: 23 Dec is past 5 working days and is no longer offered.
// Made-up names only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const cx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuching' });
  const p = await cx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const sent = [];
  await p.route('https://script.google.com/**', async rt => {
    const bd = JSON.parse(rt.request().postData() || '{}'); const sw = { testModeOff: true, live: { 'field-harvest': ['SSGT'] }, cleanFrom: '' };
    let o = { ok: true, sw };
    if (bd.action === 'login') o = { ok: true, user: { code: 'STF-SSGT-01', name: 'Staf Contoh', role: 'Staff', estates: ['SSGT'] }, sw };
    else if (bd.action === 'backlog') o = { ok: true, estate: 'SSGT', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [] };
    else if (bd.action === 'rounds') o = { ok: true, rounds: {}, lots: {} };
    else if (bd.action === 'saveBatch') { (bd.items || []).forEach(it => sent.push(it)); o = { ok: true, sw, results: bd.items.map(it => ({ ok: true, id: it.row.id })) }; }
    else if (bd.action === 'todo') o = { ok: true, estate: 'SSGT', items: [] };
    else o = { ok: false, error: 'busy' };
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  await p.clock.install({ time: new Date('2026-12-22T09:00:00+08:00') });
  await p.goto('http://localhost:8765/index.html');
  const people = [
    { id: 'W1', name: 'Pekerja Satu', estate: 'SSGT', gang: 'Tuai · Harvest', sex: 'M' }, { id: 'W2', name: 'Pekerja Dua', estate: 'SSGT', gang: 'Tuai · Harvest', sex: 'M' },
    { id: 'W3', name: 'Pekerja Tiga', estate: 'SSGT', gang: 'Rawatan · Maintenance', sex: 'F' }];
  await p.evaluate(pp => {
    localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec'));
    localStorage.setItem('ea.people.SSGT', JSON.stringify(pp)); localStorage.setItem('ea.people.at', JSON.stringify(Date.now()));
  }, people);
  await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])');
  const goRoom = async (h) => { await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(150); await p.evaluate(x => { location.hash = x; }, h || 'field-harvest'); await p.waitForTimeout(500); };
  const setDraft = async (fn, arg) => { await p.evaluate(fn, arg); await goRoom(); };
  const settle = async () => { await p.waitForTimeout(1500); };
  const planDay = async (date) => {
    await goRoom();
    await p.click('#fh-plan'); await p.waitForSelector('[data-pday]');
    await p.click('[data-pday="' + date + '"]'); await p.waitForTimeout(300);
    await setDraft(() => {
      const all = JSON.parse(localStorage.getItem('fh.draft2')); const d = all.SSGT;
      d.jobs = [{ key: 'j1', task: 'HA', block: '02', lots: ['2-1'], mandor: '' }, { key: 'j2', task: 'CPS', block: '01', lots: ['1-15'], mandor: '' }];
      d.nextJob = 3; d.marks = { W1: 'H', W2: 'H', W3: 'H' }; d.jobOf = { W1: 'j1', W2: 'j1', W3: 'j2' };
      localStorage.setItem('fh.draft2', JSON.stringify(all));
    });
    if (await p.$('#fh-rain-no') && await p.getAttribute('#fh-rain-no', 'aria-pressed') !== 'true') { await p.click('#fh-rain-no'); await p.waitForTimeout(150); }
    await p.click('#fh-check'); await p.waitForTimeout(300);
    if (await p.$('#ck-go')) { await p.click('#ck-go'); await p.waitForTimeout(300); }
    if (await p.$('#cf-why')) await p.fill('#cf-why', 'Staf cuti');
    await p.click('#cf-ok'); await p.waitForTimeout(400);
    if (await p.$('#ch-close')) await p.click('#ch-close');
    await settle();
  };

  // ===== Tue 22/12: the picker offers 5 days; plan 23, 24 and 26 Dec =====
  await goRoom();
  await p.click('#fh-plan'); await p.waitForSelector('[data-pday]');
  const days = await p.$$eval('[data-pday]', a => a.map(x => x.dataset.pday));
  check('picker: 5 days ahead, 23 to 27 Dec', days.join(',') === '2026-12-23,2026-12-24,2026-12-25,2026-12-26,2026-12-27', days.join(','));
  const hint = await p.evaluate(() => document.body.textContent);
  check('hint says up to 5 days', /paling jauh 5 hari/.test(hint));
  await p.evaluate(() => { if (window.EA && EA.ui && EA.ui.closeSheet) EA.ui.closeSheet(); });
  for (const d of ['2026-12-23', '2026-12-24', '2026-12-26']) await planDay(d);
  const plans = await p.evaluate(() => (JSON.parse(localStorage.getItem('fh.plans') || '[]')).map(x => x.date).sort());
  check('three plans kept on the phone: 23, 24, 26 Dec', plans.join(',') === '2026-12-23,2026-12-24,2026-12-26', plans.join(','));
  const planRows = sent.filter(x => x.tab === 'FH_PLAN');
  check('plans sent to FH_PLAN only (no muster, no chit)', planRows.length === 9 && !sent.some(x => x.tab === 'FH_MUSTER' || x.tab === 'FH_CHIT'), planRows.length + ' plan rows');

  // ===== Mon 28/12 06:00: back from leave =====
  await p.clock.setFixedTime(new Date('2026-12-28T06:00:00+08:00'));
  await goRoom('');
  const from = await p.evaluate(() => EA.fh.planFrom());
  check('planned days open back to 22 Dec (28, 26, 24, 23, 22: Sunday 27 and holiday 25 not counted)', from === '2026-12-22', from);
  const pend = await p.evaluate(() => EA.fh.pendingPlans('SSGT').map(x => x.date));
  check('all three leave days are waiting, oldest first', pend.join(',') === '2026-12-23,2026-12-24,2026-12-26', pend.join(','));
  await goRoom();
  check('the red card comes first: Rabu 23/12', !!(await p.$('.plan-due-card')) && /23\/12/.test(await p.textContent('#fh-pd')), await p.textContent('#fh-pd').catch(() => 'none'));
  await p.click('#pd-conf'); await p.waitForTimeout(300);
  check('confirm mode for 23/12', /SAHKAN · .*23\/12/.test(await p.textContent('.plan-band.due')));
  if (await p.$('#fh-rain-no') && await p.getAttribute('#fh-rain-no', 'aria-pressed') !== 'true') { await p.click('#fh-rain-no'); await p.waitForTimeout(150); }
  await p.click('#fh-check'); await p.waitForTimeout(300);
  if (await p.$('#ck-go')) { await p.click('#ck-go'); await p.waitForTimeout(300); }
  if (await p.$('#cf-why')) await p.fill('#cf-why', 'Sama');
  await p.click('#cf-ok'); await p.waitForTimeout(500);
  if (await p.$('#ch-close')) await p.click('#ch-close');
  await settle();
  const mrows = sent.filter(x => x.tab === 'FH_MUSTER');
  check('confirmed chit dated 23 Dec: MC-SSGT-P13-20261223-1', mrows.length === 3 && mrows.every(x => x.row.date === '2026-12-23' && x.row.chit === 'MC-SSGT-P13-20261223-1'), mrows.map(x => x.row.date + ' ' + x.row.chit).join(','));
  const open23 = await p.evaluate(() => { const c = EA.fh.allChits().find(x => x.date === '2026-12-23'); return { has: !!c, plan: !!(c && c.fromPlan), open: EA.fh.workChitOpen(c) }; });
  check('its work opens on 28 Dec (planned day)', open23.has && open23.plan && open23.open, JSON.stringify(open23));
  const normal = await p.evaluate(() => EA.fh.workChitOpen({ date: '2026-12-23', estate: 'SSGT', chit: 'MC-SSGT-P13-20261223-9' }));
  check('a normal (not planned) 23 Dec chit stays shut on 28 Dec', normal === false);
  const normal24 = await p.evaluate(() => EA.fh.workChitOpen({ date: '2026-12-24', estate: 'SSGT', chit: 'MC-SSGT-P13-20261224-9' }));
  check('the normal window is unchanged: 24 Dec (5 days counting today) still open', normal24 === true);

  // ===== Mon 4/1/2027: 23 Dec is past 5 working days =====
  await p.clock.setFixedTime(new Date('2027-01-04T06:00:00+08:00'));
  await goRoom('');
  const from2 = await p.evaluate(() => EA.fh.planFrom());
  check('on 4 Jan the planned window starts after 23 Dec', from2 > '2026-12-23', from2);
  const shut = await p.evaluate(() => { const c = EA.fh.allChits().find(x => x.date === '2026-12-23'); return EA.fh.workChitOpen(c); });
  check('23 Dec is no longer open on 4 Jan', shut === false);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL v139 (error) — ' + e.message); process.exitCode = 1; });
