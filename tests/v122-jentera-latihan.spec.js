// E-Book test (1.122) Jentera in Latihan at every estate. YC Lee, 8 Dec 2026 3:26 pm, "1.122" (the Latihan-first rule of
// 3 Dec): a staff phone in Latihan has the machine lines without the estate's switch; the real chit only with the switch
// (Pentadbiran → Suis → Jentera); the Owner as before. Made-up names (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.reload(); await p.fill('#key', '777777'); await p.waitForSelector('#home:not([hidden])');
  // Sugut, Meliau and Paitan are on the new look (the office's switch, as live since 3 Dec)
  await p.evaluate(() => localStorage.setItem('ea.switches', JSON.stringify(Object.assign(EA.switches(), { rupaEstates: ['SSGT', 'MELU', 'PTAN'], jentera: [] }))));
  const live = await p.evaluate(() => ({ role: EA.realRole(), pr: EA.practice(), jt: EA.jentera('SSGT') }));
  check('staff at Sugut, real chit, switch off: no machine lines', live.role === 'Staff' && !live.pr && live.jt === false, JSON.stringify(live));
  const lat = await p.evaluate(() => { EA.setPractice(true); return { pr: EA.practice(), jt: EA.jentera('SSGT'), melu: EA.jentera('MELU') }; });
  check('the same staff in Latihan: machine lines at Sugut (and at every estate), no switch needed', lat.pr && lat.jt === true && lat.melu === true, JSON.stringify(lat));
  const back = await p.evaluate(() => { EA.setPractice(false); return { pr: EA.practice(), jt: EA.jentera('SSGT') }; });
  check('out of Latihan: the real chit is back without them', !back.pr && back.jt === false, JSON.stringify(back));
  const sw = await p.evaluate(() => { localStorage.setItem('ea.switches', JSON.stringify(Object.assign(EA.switches(), { jentera: ['SSGT'] }))); return { jt: EA.jentera('SSGT'), melu: EA.jentera('MELU') }; });
  check('with the switch on for SSGT: the real chit at Sugut has them, Meliau not', sw.jt === true && sw.melu === false, JSON.stringify(sw));
  const old = await p.evaluate(() => { localStorage.removeItem('ea.rupaBaru'); localStorage.setItem('ea.switches', JSON.stringify(Object.assign(EA.switches(), { rupaEstates: [] }))); EA.setPractice(true); return EA.jentera('SSGT'); });
  check('the old look never has them, even in Latihan', old === false || old === undefined, String(old));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
