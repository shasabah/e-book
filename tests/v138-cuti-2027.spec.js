// E-Book test (1.138) The 2027 public holidays (Yu Chen, 18 Dec 2026: "ok"). The 15 week days of the list in Christy's
// 2027 business plans (298 working days), the same at every estate; Good Friday, Wesak and the second Kaamatan day are
// not estate holidays (Christy 15 Dec, accepted 16 Dec). The estates' own off days are still 2026 only, so in 2027 the
// sheet must not show 2026's off days or days a month as 2027's.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const want = ['2027-01-01', '2027-02-06', '2027-02-08', '2027-03-10', '2027-03-11', '2027-03-30', '2027-05-01', '2027-05-17', '2027-05-31', '2027-06-07', '2027-06-08', '2027-08-16', '2027-08-31', '2027-09-16', '2027-12-25'];
async function open(b, time, user) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.addInitScript(() => { window.EA_TEST_NOBARU_senarai = 1; });
  await p.clock.install({ time: new Date(time) });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('https://script.google.com/**', rt => { const bd = JSON.parse(rt.request().postData() || '{}'); const sw = { testModeOff: true, live: { 'field-harvest': ['SSGT', 'PTAN'] }, cleanFrom: '' };
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(bd.action === 'login' ? { ok: true, user, sw } : bd.action === 'todo' ? { ok: true, estate: 'SSGT', items: [] } : { ok: false, error: 'busy' }) }); });
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); });
  await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(500);
  return { p, errs };
}
(async () => {
  const b = await chromium.launch();
  const staff = { code: 'STF-SSGT-01', name: 'Staf Contoh', role: 'Staff', estates: ['SSGT'] };
  // the list itself
  let { p, errs } = await open(b, '2026-12-18T22:30:00+08:00', staff);
  const L = await p.evaluate(() => EA.lists.holidays.slice());
  const y = L.filter(d => d.slice(0, 4) === '2027');
  check('2027: the 15 week-day holidays of the business plan, in order', JSON.stringify(y) === JSON.stringify(want), y.join(' '));
  check('2027: none on a Sunday', y.every(d => new Date(d + 'T00:00:00').getDay() !== 0));
  check('2027: Good Friday 26 Mar, Wesak 20 May and 1 Jun are working days', ['2027-03-26', '2027-05-20', '2027-06-01'].every(d => L.indexOf(d) < 0));
  check('2027: no Deepavali, no Christmas Eve', L.indexOf('2027-10-29') < 0 && L.indexOf('2027-12-24') < 0);
  check('2027: 298 working days (Mon-Sat less the holidays)', (() => { let n = 0; for (let d = new Date('2027-01-01T00:00:00'); d.getFullYear() === 2027; d.setDate(d.getDate() + 1)) { const s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (d.getDay() !== 0 && y.indexOf(s) < 0) n++; } return n === 298; })());
  check('2026 is unchanged: 15 days, 25 Dec the last', L.filter(d => d.slice(0, 4) === '2026').length === 15 && L.indexOf('2026-12-25') === 14);
  // New Year's Day acts like a Sunday on the chit
  const T = (o) => p.evaluate((o) => EA.roomViews['field-harvest'].chitText(Object.assign({ estate: 'SSGT', rows: [], jobs: [], alerts: [], backlog: { field: [], fieldTotal: 0, ramp: { bunches: 0 } } }, o)), o);
  let t = await T({ date: '2027-01-01', isPlan: true, planAt: '2026-12-31 17:30' });
  check('WhatsApp plan for 1 Jan 2027: "Cuti umum: perlu lulus Penolong Pengurus"', /⚠ Cuti umum: perlu lulus Penolong Pengurus/.test(t));
  t = await T({ date: '2027-03-26', isPlan: true, planAt: '2027-03-25 17:30' });
  check('Good Friday 26 Mar 2027 is an ordinary working day: no approval line', !/perlu lulus Penolong Pengurus/.test(t));
  check('no page errors (Dec 2026)', errs.length === 0, errs.join(' | '));
  await p.close();
  // the Owner is no longer told in December that next year's holidays are missing
  ({ p, errs } = await open(b, '2026-12-18T22:30:00+08:00', { code: 'OWN-ALL-01', name: 'Pemilik Contoh', role: 'Owner', estates: ['SSGT', 'PTAN'] }));
  const todo = await p.evaluate(() => (EA.todoItems ? JSON.stringify(EA.todoItems()) : document.body.innerText));
  check('Owner in December: no "Cuti umum 2027 belum dimuat naik"', !/2027 belum dimuat naik|2027 public holidays not loaded|2027 holidays not loaded/.test(todo + await p.evaluate(() => document.body.innerText)));
  await p.close();
  // Senarai › Cuti umum in 2027
  ({ p, errs } = await open(b, '2027-01-04T07:00:00+08:00', staff));
  await p.evaluate(() => EA.homePane('lists')); await p.waitForTimeout(200);
  check('tile in 2027: "15 cuti umum 2027"', /15 cuti umum 2027|15 holidays 2027/.test(await p.textContent('[data-ref="hol"]')), await p.textContent('[data-ref="hol"]'));
  await p.click('[data-ref="hol"]'); await p.waitForTimeout(200);
  const sh = await p.innerText('#sheet');
  check('sheet 2027: the 15 holidays, next one named', await p.locator('#sheet .ref-list li').count() === 15 && /Seterusnya|Next/.test(sh), sh.replace(/\n+/g, ' | ').slice(0, 160));
  check('sheet 2027: 2026 off days and days a month are not shown as 2027', await p.locator('#sheet .ref-tab').count() === 0 && !/tuai bekerja|harvesting works/.test(sh) && !/2026/.test(sh));
  check('sheet 2027: says the estate\'s own 2027 off days come with the approved plan', /dimuat naik bila Pelan 2027 diluluskan|loaded when the 2027 plan is approved/.test(sh));
  const wide = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  check('the sheet is not wider than the phone screen', wide[0] <= wide[1] + 1, wide.join(' '));
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v138-cuti-2027.png' });
  check('no page errors (2027)', errs.length === 0, errs.join(' | '));
  await b.close();
})();
