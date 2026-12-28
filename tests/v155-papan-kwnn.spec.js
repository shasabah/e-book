// E-Book test: 1.155, Kawananan's tonnes on the Owner's dashboard, as a record (Brief_Muat_Harian_Kawananan v1.0;
// YC Lee 29 Dec 2026 "Add dashboard"). Kawananan does not key E-Book: one more line under the Owner's tonnes, not in
// the total or the percentage; no list, day marks or follow-up asked for it; nobody else sees it. Made-up figures.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  async function session(role, estates, o = {}) {
    const cx = await b.newContext({ viewport: { width: o.w || 360, height: 740 }, timezoneId: 'Asia/Kuching' });
    const p = await cx.newPage(), errs = [], reads = [], asked = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(muka => { window.EA_TEST_BARU_papan = 1; if (!muka) window.EA_TEST_NOBARU_muka = 1; else window.EA_TEST_BARU_muka = 1; }, !!o.muka);
    const fh = o.live || ['SSGT', 'PTAN'], live = { 'field-harvest': fh, 'baru:papan': fh.concat(['KWNN']) };
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'), sw = { testModeOff: true, live, cleanFrom: '' }; let r = { ok: true, sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates }, sw };
      else if (bd.action === 'todo') { asked.push(bd.estate); r = { ok: true, estate: bd.estate, items: [] }; }
      else if (bd.action === 'late') r = { ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: [] };
      else if (['crop', 'history', 'backlog'].includes(bd.action)) { reads.push(bd.action + ' ' + bd.estate); r = ((o.data || {})[bd.estate] || {})[bd.action] || { ok: false, error: 'busy' }; }
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date('2026-11-12T10:30:00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P21')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); });
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(4000);
    return { p, cx, errs, reads, asked };
  }
  const nov = (mt, budget) => ({ months: [{ month: '2026-10', mt: 999 }, { month: '2026-11', mt }], budget: budget ? { mt: budget, abw: 19, days: 25 } : null, harvesters: [] });
  const est = (mt, budget) => ({ crop: Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30', tickets: [] }, nov(mt, budget)), history: { ok: true, at: '2026-11-12 10:30', days: [] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } });
  const kw = (mt, budget) => ({ crop: Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30', tickets: [{ no: '1', date: '2026-11-03', nett: 10 }, { no: '2', date: '2026-11-10', nett: 12 }, { no: '3', date: '2026-11-07', nett: 9 }] }, nov(mt, budget)) });
  const DATA = { SSGT: est(80, 250), PTAN: est(30, 100), KWNN: kw(723.34, 0) };
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);

  for (const muka of [false, true]) {
    const tag = muka ? 'by person' : 'first page';
    let s = await session('Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: DATA, muka }), p = s.p;
    const mt = await p.textContent('#pp-mt'), rec = await p.$('#pp-mt [data-rec="KWNN"]');
    check(tag + ': Owner: Kawananan has its own line with the month\'s tonnes', !!rec && /Kawananan/.test(await rec.textContent()) && /723\.3/.test(await rec.textContent()), mt);
    check(tag + ': it is named as a record from Drive, with the date of its last ticket', /rekod dari Drive|record from Drive/.test(mt) && /10\/11/.test(mt.split(/Kawananan/)[1] || ''), mt);
    // 80 + 30 = 110 of budgets 350; 10 of 25 working days = due 140 = 79%. Kawananan is in neither.
    check(tag + ': the Owner\'s total and percentage are as before (110.0, 79%)', /^[^K]*110\.0/.test(mt.replace(/\s+/g, ' ').replace(/.*?(Tan bulan ini|Tonnes this month)/, '')) && /79%/.test(mt) && !/833\.3/.test(mt), mt);
    check(tag + ': it says it is not counted in the total', /Tidak dikira dalam jumlah|Not counted in the total/.test(mt));
    check(tag + ': only its tonnes are asked: no list, no day record, no fruit count', s.reads.includes('crop KWNN') && !s.reads.includes('history KWNN') && !s.reads.includes('backlog KWNN') && !s.asked.includes('KWNN'), s.reads.join() + ' | ' + s.asked.join());
    check(tag + ': Kawananan is not among "Estates today"', !/Kawananan/.test((await p.textContent('#pp-est')) || ''));
    check(tag + ': no sideways scrolling at 360, no page errors', await wide(p) <= 0 && !s.errs.length, s.errs.join(' | '));
    await s.cx.close();
  }
  let s = await session('Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: Object.assign({}, DATA, { KWNN: kw(723.34, 1244) }) });
  check('with a budget loaded it shows tonnes / budget', /723\.3 \/ 1,244\.0/.test(await s.p.textContent('#pp-mt [data-rec="KWNN"]')), await s.p.textContent('#pp-mt')); await s.cx.close();
  s = await session('Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: { SSGT: DATA.SSGT, PTAN: DATA.PTAN } });
  let t = await s.p.textContent('#pp-mt');
  check('office busy for Kawananan: its line says not loaded, never a zero', /Kawananan/.test(t) && /–/.test(await s.p.textContent('#pp-mt [data-rec="KWNN"]')) && !/Kawananan[^0-9]*0\.0/.test(t), t); await s.cx.close();
  s = await session('Owner', ['SDK', 'SSGT', 'PTAN'], { data: DATA });
  check('an Owner login without Kawananan: no line, nothing asked', !(await s.p.$('[data-rec]')) && !s.reads.some(x => / KWNN$/.test(x))); await s.cx.close();
  s = await session('Manager', ['SSGT', 'PTAN', 'KWNN'], { data: DATA });
  check('Pengurus: no Kawananan line, nothing asked for it', !(await s.p.$('[data-rec]')) && !s.reads.includes('crop KWNN'), s.reads.join()); await s.cx.close();
  s = await session('HQ', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: DATA });
  check('Ibu Pejabat: her page is as before (complete days), no Kawananan line', !(await s.p.$('[data-rec]')) && !(await s.p.$('#pp-mt')) && !s.reads.includes('crop KWNN')); await s.cx.close();
  s = await session('Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: Object.assign({}, DATA, { KWNN: est(50, 100) }), live: ['SSGT', 'PTAN', 'KWNN'] });
  t = await s.p.textContent('#pp-mt');
  check('the day Kawananan keys E-Book itself it is an estate like the others: in the total, no record line', !(await s.p.$('[data-rec]')) && /160\.0/.test(t) && s.reads.includes('history KWNN'), t); await s.cx.close();
  await b.close();
})();
