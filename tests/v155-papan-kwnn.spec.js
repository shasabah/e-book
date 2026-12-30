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
    await p.clock.install({ time: new Date('2026-11-12T' + (o.time || '10:30') + ':00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(est0 => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P21')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); localStorage.setItem('ea.estate', JSON.stringify(est0)); }, o.est || 'SSGT');
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(4000);
    return { p, cx, errs, reads, asked };
  }
  const nov = (mt, budget) => ({ months: [{ month: '2026-10', mt: 999 }, { month: '2026-11', mt }], budget: budget ? { mt: budget, abw: 19, days: 25 } : null, harvesters: [] });
  const est = (mt, budget) => ({ crop: Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30', tickets: [] }, nov(mt, budget)), history: { ok: true, at: '2026-11-12 10:30', days: [] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } });
  const kw = (mt, budget, last) => ({ crop: Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30', tickets: last === '' ? [] : [{ no: '1', date: '2026-11-03', nett: 10 }, { no: '2', date: last || '2026-11-10', nett: 12 }, { no: '3', date: '2026-11-02', nett: 9 }] }, nov(mt, budget)) });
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
  // ---- the target and the "up to date" alert (YC Lee 29 Dec 7:31 am) ----
  // Thu 12 Nov 2026. Before 11:00 the load of the day has not run: the newest lorry should be of Tue 10 Nov. After 11:00: Wed 11 Nov.
  const fr = async (last, time, budget) => { const x = await session('Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: Object.assign({}, DATA, { KWNN: kw(723.34, budget || 0, last) }), time }); const el = await x.p.$('#pp-mt [data-fresh]'); const r = { cl: el ? await el.getAttribute('data-fresh') : '', txt: await x.p.textContent('#pp-mt'), errs: x.errs }; await x.cx.close(); return r; };
  let f = await fr('2026-11-10', '10:30');
  check('10:30 am, last lorry Tue 10 Nov: record up to date (green)', f.cl === 'g' && /Rekod terkini|Record up to date/.test(f.txt) && /10\/11/.test(f.txt), f.txt);
  f = await fr('2026-11-09', '10:30');
  check('10:30 am, last lorry Mon 9 Nov: one working day with no new lorry (amber), the day is named', f.cl === 'a' && /Tiada lori baharu untuk|No new lorry for/.test(f.txt) && /10\/11/.test(f.txt) && /9\/11/.test(f.txt), f.txt);
  f = await fr('2026-11-03', '10:30');
  check('last lorry Tue 3 Nov: the record is 6 working days late (red; Sunday is not counted)', f.cl === 'r' && /6 (hari kerja|working days)/.test(f.txt), f.txt);
  f = await fr('2026-11-10', '11:30');
  check('after 11:00 am the load of the day has run: last lorry Tue 10 Nov is now one day behind (amber)', f.cl === 'a' && /11\/11/.test(f.txt), f.txt);
  f = await fr('2026-11-11', '11:30');
  check('after 11:00 am, last lorry Wed 11 Nov: up to date (green)', f.cl === 'g', f.txt);
  f = await fr('', '10:30');
  check('no lorry at all this month: red, and it says so', f.cl === 'r' && /Tiada lori bulan ini|No lorry this month/.test(f.txt) && !f.errs.length, f.txt + f.errs.join());
  // target: 1,244 for the month, 10 of 25 working days = 497.6 due; 723.34 = 145%
  f = await fr('2026-11-10', '10:30', 1244);
  check('with the month\'s target: tonnes / target and its own % of what is due by today', /723\.3 \/ 1,244\.0/.test(f.txt) && /145%/.test(f.txt) && /79%/.test(f.txt), f.txt);
  f = await fr('2026-11-10', '10:30');
  check('no target loaded: it says so, and shows no % for Kawananan', /Sasaran bulan ini belum dimuat|target is not loaded/.test(f.txt) && (f.txt.match(/%/g) || []).length === 1, f.txt);
  // ---- Kawananan chosen as the estate: no false red (it keys no chit, work, DN or close) ----
  const KW2 = Object.assign({}, kw(723.34, 1244), { history: { ok: true, at: '2026-11-12 10:30', days: [{ date: '2026-11-11', harvest: 900, tickets: [{ no: '9' }] }] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } });
  for (const muka of [false, true]) {
    s = await session('Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: Object.assign({}, DATA, { KWNN: KW2 }), est: 'KWNN', muka });
    const row = await s.p.$('#pp-est [data-es="KWNN"]'), rt = row ? await row.textContent() : '', tag = muka ? 'by person' : 'first page';
    check(tag + ': Kawananan chosen: its line shows no chit, work, DN or close mark', !!row && !(await row.$('.pp-ch')) && !/✗|Chit|Kerja|Tutup/.test(rt), rt);
    check(tag + ': it shows its newest lorry (12.0, 10/11) and that the record is up to date', /10\/11/.test(rt) && /12\.0/.test(rt) && /Rekod terkini|Record up to date/.test(rt), rt);
    check(tag + ': Sugut, which keys, still has its five marks', !!(await s.p.$('#pp-est [data-es="SSGT"] .pp-ch')));
    check(tag + ': fits 360 px, no page errors', await wide(s.p) <= 0 && !s.errs.length, s.errs.join());
    if (process.argv[2]) await (await s.p.$('#pp-est')).screenshot({ path: process.argv[2] + '/kwnn-row-' + (muka ? 2 : 1) + '.png' });
    await s.cx.close();
  }
  s = await session('HQ', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: Object.assign({}, DATA, { KWNN: KW2 }), est: 'KWNN' });
  check('Ibu Pejabat, Kawananan chosen: not in the complete days, no false red', !/Kawananan/.test(await s.p.textContent('#pp-days')) && !(await s.p.$('#pp-est [data-es="KWNN"] .pp-ch')), await s.p.textContent('#pp-days')); await s.cx.close();
  s = await session('Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: Object.assign({}, DATA, { KWNN: KW2 }), est: 'KWNN', live: ['SSGT', 'PTAN', 'KWNN'] });
  check('the day Kawananan keys itself it gets the five marks like the others', !!(await s.p.$('#pp-est [data-es="KWNN"] .pp-ch'))); await s.cx.close();
  await b.close();
})();
