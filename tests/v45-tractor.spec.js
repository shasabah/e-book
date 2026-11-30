// E-Book test (1.34) Farm tractor (ITF) and loader (LFF): the lots fill in by themselves (today's harvest lots on
// the chit and lots with bunches not yet collected), the loader partner goes on the same lots, and a tractor with
// no loader asks "semak dulu".
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const field = [{ lot: '1-24', block: '01', bunches: 102, since: '2026-10-22' }, { lot: '1-26', block: '01', bunches: 160, since: '2026-10-22' }];
  await p.route('https://script.google.com/**', async rt => {
    const bd = JSON.parse(rt.request().postData() || '{}'); const sw = { testModeOff: true, live: { 'field-harvest': ['SSGT'] }, cleanFrom: '' };
    let o = { ok: true, sw };
    if (bd.action === 'login') o = { ok: true, user: { code: 'STF-SSGT-01', name: 'Staf', role: 'Staff', estates: ['SSGT'] }, sw };
    else if (bd.action === 'backlog') o = { ok: true, estate: 'SSGT', at: '2026-10-23 07:00', field, fieldTotal: 262, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [] };
    else if (bd.action === 'rounds') o = { ok: true, rounds: {}, lots: {} };
    else if (bd.action === 'todo') o = { ok: true, estate: 'SSGT', items: [] };
    else o = { ok: false, error: 'busy' };
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => {
    localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec'));
    localStorage.setItem('ea.people.SSGT', JSON.stringify([
      { id: 'H1', name: 'Penuai Contoh Satu', estate: 'SSGT', gang: 'Tuai · Harvest', sex: 'M' }, { id: 'T1', name: 'Pemandu Contoh', estate: 'SSGT', gang: 'Pemandu · Driver', sex: 'M' },
      { id: 'L1', name: 'Pemuat Contoh', estate: 'SSGT', gang: 'Muat · Loading', sex: 'M' }]));
    localStorage.setItem('ea.people.at', JSON.stringify(Date.now()));
    const t = (() => { const x = new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); })();
    localStorage.setItem('fh.draft2', JSON.stringify({ SSGT: { date: t, estate: 'SSGT', jobs: [{ key: 'j1', task: 'HA', block: '01', lots: ['1-29', '1-30'], mandor: '' }], marks: { H1: 'H' }, jobOf: { H1: 'j1' }, rain_mm: '', rain_time: '', checker: '', replacing: '', nextJob: 2, alertNotes: {} } }));
  });
  await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForSelector('#fh-addjob'); await p.waitForTimeout(800);
  await p.click('#fh-addjob'); await p.waitForSelector('#jb-task');
  await p.click('#jb-quick [data-quick="ITF"]'); await p.waitForTimeout(200);
  const blk = await p.inputValue('#jb-block');
  const ticked = await p.$$eval('#jb-lots .pick[aria-pressed="true"]', a => a.map(x => x.dataset.lot).sort().join(' '));
  check('ITF: the block with the crop is chosen by itself', blk === '01', blk);
  check('ITF: today\'s harvest lots and lots not yet collected are ticked', ticked === '1-24 1-26 1-29 1-30', ticked);
  const notes = await p.innerText('#jb-lots');
  check('ITF: each lot says why (tuai hari ini / baki … tandan)', /tuai hari ini/.test(notes) && /baki 102 tandan/.test(notes), notes.slice(0, 200));
  check('ITF: the loader partner box shows', await p.isVisible('#jb-pair'));
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v45-itf.png' });
  await p.selectOption('#jb-ld', 'L1'); await p.click('#jb-save'); await p.waitForTimeout(300);
  const d = await p.evaluate(() => JSON.parse(localStorage.getItem('fh.draft2')).SSGT);
  const itf = d.jobs.find(j => j.task === 'ITF'), lff = d.jobs.find(j => j.task === 'LFF');
  check('save: an LFF job on the same lots, with the loader on it (H)', itf && lff && lff.lots.join(' ') === itf.lots.join(' ') && d.marks.L1 === 'H' && d.jobOf.L1 === lff.key, JSON.stringify(d.jobs));
  // the driver on ITF, with the loader: no "semak dulu"
  await p.evaluate(() => { const all = JSON.parse(localStorage.getItem('fh.draft2')); const s = all.SSGT; const k = s.jobs.find(j => j.task === 'ITF').key; s.marks.T1 = 'H'; s.jobOf.T1 = k; localStorage.setItem('fh.draft2', JSON.stringify(all)); });
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(100); await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(500);
  for (const i of await p.$$('#fh-alerts [data-alert]')) await i.fill('Dikutip esok'); await (async () => { if (await p.$('#fh-rain-no') && await p.getAttribute('#fh-rain-no', 'aria-pressed') !== 'true') { await p.click('#fh-rain-no'); await p.waitForTimeout(150); } await p.click('#fh-check'); })(); await p.waitForTimeout(300);
  const sh1 = await p.evaluate(() => document.body.innerText); check('tractor with a loader: no tractor warning (and the chit can be checked)', !/Traktor tanpa pemuat/.test(sh1) && !/Belum lengkap/.test(sh1), sh1.slice(0, 200));
  if (await p.isVisible('#sheet-x')) await p.click('#sheet-x');
  // loader taken off: the tractor alone asks
  await p.evaluate(() => { const all = JSON.parse(localStorage.getItem('fh.draft2')); const s = all.SSGT; s.marks.L1 = 'C'; delete s.jobOf.L1; localStorage.setItem('fh.draft2', JSON.stringify(all)); });
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(100); await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(500);
  for (const i of await p.$$('#fh-alerts [data-alert]')) await i.fill('Dikutip esok'); await (async () => { if (await p.$('#fh-rain-no') && await p.getAttribute('#fh-rain-no', 'aria-pressed') !== 'true') { await p.click('#fh-rain-no'); await p.waitForTimeout(150); } await p.click('#fh-check'); })(); await p.waitForTimeout(300);
  const sh = await p.innerText('body');
  await p.waitForTimeout(300); const shx = await p.evaluate(() => (document.querySelector('#sheet') || document.querySelector('#sheet-back') || document.body).innerText); check('tractor with no loader: "semak dulu" asks (absent / little crop / add a replacement as LFF)', /Traktor tanpa pemuat: Pemandu Contoh \(ITF\)/.test(shx) && /LFF/.test(shx), shx.slice(0, 300));
  // a non-collection job is unchanged: no auto lots
  // 1.115: ‹ FIX goes to the thing itself, so here it opens the tractor's own job; close it to go on
  if (await p.isVisible('#ck-back')) { await p.click('#ck-back'); await p.waitForTimeout(400); }
  if (await p.isVisible('#jb-cancel')) { await p.click('#jb-cancel'); await p.waitForTimeout(200); }
  await p.waitForTimeout(200); await p.click('#fh-addjob'); await p.waitForSelector('#jb-task');
  await p.evaluate(() => { const d = document.querySelector('#jb-more'); if (d) d.open = true; }); await p.click('.jb-quick [data-quick="MAN"]'); await p.waitForTimeout(200);
  check('other jobs (MAN) do not fill lots by themselves', (await p.$$eval('#jb-lots .pick[aria-pressed="true"]', a => a.length)) === 0 && await p.isHidden('#jb-pair'));
  // v1.34.1: on Kerja (day's work), the tractor's day covers several lots, or all
  if (await p.isVisible('#jb-cancel')) { await p.click('#jb-cancel'); await p.waitForTimeout(200); }
  await p.evaluate(() => {
    const t = (() => { const x = new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); })();
    const rows = [{ id: 'R1', worker_id: 'T1', muster: 'H', task_code: 'ITF', block: '01', lots: '1-24 1-26 1-29 1-30', mandor: '' }];
    localStorage.setItem('fh.chits2', JSON.stringify([{ chit: 'MC-T', date: t, estate: 'SSGT', rows, jobs: [{ key: 'j1', task: 'ITF', block: '01', lots: ['1-24', '1-26', '1-29', '1-30'], mandor: '' }], alerts: [], confirmedAt: '06:30', rev: 1, chitRowId: 'C1' }]));
    localStorage.removeItem('fh.workdraft'); localStorage.removeItem('fh.draft2');
  });
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(100); await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(700);
  const allOn = await p.$$eval('[data-onelot][aria-pressed="true"]', a => a.map(x => x.dataset.onelot).join(' '));
  check('Kerja: the tractor\'s lots all start chosen (SEMUA)', allOn === '1-24 1-26 1-29 1-30' && await p.locator('[data-alllots][aria-pressed="true"]').count() === 1, allOn);
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v45-work.png' });
  await p.click('[data-onelot="1-26"]'); await p.waitForTimeout(300);
  const some = await p.$$eval('[data-onelot][aria-pressed="true"]', a => a.map(x => x.dataset.onelot).join(' '));
  check('Kerja: one lot can be taken off (several lots stay)', some === '1-24 1-29 1-30', some);
  await p.click('[data-alllots]'); await p.waitForTimeout(300);
  check('Kerja: SEMUA chooses all again', (await p.$$eval('[data-onelot][aria-pressed="true"]', a => a.length)) === 4);
  await p.click('[data-st="j1"][data-v="Y"]');
  await p.click('#wk-check'); await p.waitForTimeout(400);
  for (let k = 0; k < 3; k++) { const ok = p.locator('#sheet-back .btn-ok, #sheet-back .btn-main').last(); if (await p.isVisible('#sheet-back') && await ok.count()) { await ok.click(); await p.waitForTimeout(400); } }
  const wq = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').filter(x => x.tab === 'FH_WORK' && x.row.task_code === 'ITF').map(x => x.row.lot + '|' + x.row.qty));
  check('saved: one line, 1 day, with all the lots', wq.length === 1 && wq[0] === '1-24 1-26 1-29 1-30|1', JSON.stringify(wq));
  // v1.34.2: ITF marked SIAP = the crop on its lots went to the ramp (no second keying on the Ramp screen)
  const cq = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').filter(x => x.tab === 'FH_COLLECT').map(x => x.row.lot + ':' + x.row.bunches + ':' + x.row.cleared + ':' + x.row.tractor).sort());
  check('ITF SIAP: its lots with crop in the field are collected to the ramp and cleared (tractor named)', cq.join(' ') === '1-24:102:Y:T1 1-26:160:Y:T1', JSON.stringify(cq));
  const left = await p.evaluate(() => EA.fh.harvest.fieldLeft('SSGT'));
  check('the field shows nothing left on those lots', !(left['1-24'] > 0) && !(left['1-26'] > 0), JSON.stringify(left));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
