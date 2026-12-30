// E-Book test: Kawananan's daily chit as a record (Brief_Kawananan_Chit_Harian v1.0, signed 29 Dec 2026; sample agreed
// 30 Dec 2026, "chit ok"): one line on the Owner's page, its details, every chit of the month, and the rain in Rekod. Made-up figures.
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
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P21')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); });
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(4000);
    return { p, cx, errs, reads, asked };
  }
  const nov = (mt, budget) => ({ months: [{ month: '2026-10', mt: 999 }, { month: '2026-11', mt }], budget: budget ? { mt: budget, abw: 19, days: 25 } : null, harvesters: [] });
  const est = (mt, budget) => ({ crop: Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30', tickets: [] }, nov(mt, budget)), history: { ok: true, at: '2026-11-12 10:30', days: [] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } });
  const kw = (mt, budget, last) => ({ crop: Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30', tickets: last === '' ? [] : [{ no: '1', date: '2026-11-03', nett: 10 }, { no: '2', date: last || '2026-11-10', nett: 12 }, { no: '3', date: '2026-11-02', nett: 9 }] }, nov(mt, budget)) });
  const DATA = { SSGT: est(80, 250), PTAN: est(30, 100), KWNN: kw(723.34, 0) };
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);


  // today is Thu 12 Nov 2026
  const ch = (dd, o = {}) => Object.assign({ date: '2026-11-' + dd, rd: '2026-11-' + ('0' + (Number(dd) - 1)).slice(-2), rt: 'hari=2026-11-' + ('0' + (Number(dd) - 1)).slice(-2), why: '', mm: 0, h: 34, m: 6, ld: 6, lf: 0, mn: 27, g: 8, dr: 12, w: 93, a: 10, s: 0, l: 0, t: 103, f: 10, r: 16, n: 0 }, o);
  const rep = [{ reg: 'SAB1G', name: 'Traktor Contoh No.3', since: '2026-11-09' }, { reg: 'SS2W', name: '', since: '2026-11-11' }];
  const D = [ch('02', { rd: '2026-11-01', mm: 4 }), ch('03', { mm: null, rt: '', why: 'hujan 02/11: chit tulis 32.5 mm, jumlah bulan naik 2.0 mm' }), ch('04'), ch('05'), ch('06'), ch('07'), ch('09', { rd: '2026-11-08' }), ch('10', { n: null, w: null, a: null, why: 'pekerja: tidak diisi | jentera: tidak diisi' }),
    ch('11', { mm: 10.5, rt: 'hari=2026-11-10 12-18@15:30-17:30', n: 2 })];
  const withChit = (days, last) => { const k = kw(723.34, 1244); if (days) k.crop.chit = { days, last }; return Object.assign({}, DATA, { KWNN: k }); };
  const page = (data, o = {}) => session(o.role || 'Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], Object.assign({ data }, o));
  const last = Object.assign({}, D[D.length - 1], { rep });
  let s, t;
  for (const muka of [false, true]) {
    const tag = muka ? 'by person' : 'first page'; s = await page(withChit(D, last), { muka });
    t = await s.p.textContent('#pp-mt .pp-cr summary');
    check(tag + ': one line: rain, machines under repair, fruit not yet sent, and the date of the chit', /(Hujan|Rain) 10\.5 mm · 2 (jentera dibaiki|machines under repair) · 26 (tan belum dihantar|MT not yet sent)/.test(t) && /11\/11/.test(t) && !/belum dimuat|no newer/.test(t), t);
    check(tag + ': the details are shut until the tap', !(await s.p.isVisible('#pp-mt .pp-cr .cr')));
    await s.p.click('#pp-mt .pp-cr summary'); await s.p.waitForTimeout(200); t = await s.p.textContent('#pp-mt .pp-cr');
    check(tag + ': machine names and days under repair', /Traktor Contoh No\.3 \(SAB1G\) · (hari|day) 3/.test(t) && /SS2W · (hari|day) 1/.test(t), t);
    check(tag + ': the rain is dated the day before, the rest the date on the chit', /(Hujan|Rain), 10\/11/.test(t) && /(Jentera dibaiki|Machines under repair), 11\/11/.test(t) && /(Bekerja|Working), 11\/11/.test(t));
    check(tag + ': when it fell, the month to date, field and ramp, workers per job, absent', /15:30–17:30/.test(t) && /14\.5 mm/.test(t) && /(Ladang|Field) 10 · ramp 16/.test(t) && /34/.test(t) && /(pemandu|drivers) 12/.test(t) && /(Tidak hadir|Absent) 10/.test(t), t);
    check(tag + ': the harvesters are said to be the chit\'s own count', /(penuai pada chit|harvesters on the chit) 34/.test(t));
    await s.p.evaluate(() => EA.renderHome()); await s.p.waitForTimeout(300);
    check(tag + ': it stays open when the page draws itself again', await s.p.isVisible('#pp-mt .pp-cr .cr'));
    check(tag + ': fits at 360, no page errors', await wide(s.p) <= 0 && !s.errs.length, s.errs.join('|'));
    if (process.argv[2]) await (await s.p.$('#pp-mt')).screenshot({ path: process.argv[2] + '/chit-' + (muka ? 2 : 1) + '.png' });
    await s.p.click('[data-cdays]'); await s.p.waitForTimeout(400);
    const g = await s.p.evaluate(() => [...document.querySelectorAll('#cr-t tbody tr')].map(r => [...r.cells].map(c => c.textContent)));
    check(tag + ': all chits, newest first; what was not read is ?, never 0', g.length === 9 && g[0].join() === '11/11,10.5,2,26,93,10' && g[1].join() === '10/11,0,?,26,?,?' && g[7][1] === '?', JSON.stringify(g));
    if (process.argv[2] && !muka) await s.p.screenshot({ path: process.argv[2] + '/chit-days.png' });
    await s.p.click('#cr-close'); await s.p.waitForTimeout(300);
    await s.p.click('[data-crain]'); await s.p.waitForTimeout(2000);
    t = await s.p.evaluate(() => (document.querySelector('#rn-box') || {}).innerText || document.querySelector('#room').innerText.slice(0, 300));
    const cell = d => s.p.evaluate(x => { const e = [...document.querySelectorAll('.rn-cal .c')].find(y => y.firstChild.textContent === String(x)); return e ? e.className + '|' + e.querySelector('b').textContent.trim() : ''; }, d);
    check(tag + ': RAIN RECORD opens the month\'s rain of Kawananan: 14.5 mm, 2 rain days', /14\.5 mm/.test(t), t);
    check(tag + ': 10 Nov 10.5; 4 Nov no rain; 2 Nov not read is a hole', /10\.5$/.test(await cell(10)) && /·$/.test(await cell(4)) && / no.*\?$/.test(await cell(2)), [await cell(10), await cell(4), await cell(2)].join());
    check(tag + ': a Sunday is read like any day; a day with no chit between is a hole (7 Nov), not "inside the next"', /·$/.test(await cell(8)) && /\?$/.test(await cell(7)), await cell(8) + ' ' + await cell(7));
    check(tag + ': yesterday, not loaded yet, is not called missing', /fu/.test(await cell(11)), await cell(11));
    await s.p.click('[data-rd="2026-11-02"]'); await s.p.waitForTimeout(300);
    check(tag + ': the hole gives the reason', /32\.5 mm/.test(await s.p.textContent('#rn-det')));
    check(tag + ': rain page: from the paper chit, fits, no errors, no day list or key-in', /(chit kertas|paper chit)/.test(await s.p.textContent('#rn-box')) && !(await s.p.$('#hs-list')) && await wide(s.p) <= 0 && !s.errs.length, s.errs.join('|'));
    if (process.argv[2] && !muka) await s.p.screenshot({ path: process.argv[2] + '/chit-rain.png', fullPage: true });
    if (!muka) { await s.p.click('#rn-all'); await s.p.waitForTimeout(1500); t = await s.p.textContent('#rn-allbox'); check('ALL ESTATES: Kawananan with its own readings', /Kawananan14\.52/.test(t), t); }
    await s.cx.close();
  }
  const HELD = Object.assign(ch('11', { mm: null, f: null, r: null, n: null, w: null, a: null, why: 'jentera: 2 ditulis dibaiki, pemandu 12, sepatutnya 13 | buah belum dihantar: ladang 4/4, ramp 32/26, jumlah 30' }));
  s = await page(withChit([HELD], HELD)); t = await s.p.textContent('#pp-mt .pp-cr');
  check('nothing could be read: said so for each, never a 0', /(Hujan belum dibaca|Rain not read) · (jentera belum pasti|machines not sure) · (buah belum pasti|fruit not sure)/.test(t) && !/0 mm|: 0|null|NaN/.test(t), t);
  check('the reasons stand beside their own item', /sepatutnya 13/.test(t) && /ramp 32\/26/.test(t) && /tidak diisi|not filled in/.test(t), t); await s.cx.close();
  s = await page(withChit([ch('09', { rd: '2026-11-08' })], ch('09', { rd: '2026-11-08' }))); t = await s.p.textContent('#pp-mt .pp-cr summary');
  check('no chit loaded for the last working day: it says so', /(chit baharu belum dimuat|no newer chit loaded)/.test(t) && /(Tiada hujan|No rain)/.test(t) && /(tiada jentera dibaiki|no machine under repair)/.test(t), t); await s.cx.close();
  s = await page(withChit(null)); check('the office of today (no such part): the page as before', !(await s.p.$('.pp-cr')) && !!(await s.p.$('[data-rec="KWNN"]')) && !s.errs.length); await s.cx.close();
  s = await page(withChit([], last)); t = await s.p.textContent('#pp-mt .pp-cr'); check('the first morning of a month: the newest chit still shows', /10\.5 mm/.test(t)); await s.cx.close();
  for (const role of ['Manager', 'HQ', 'Staff']) {
    s = await page(withChit(D, last), { role }); check(role + ': no such line on the first page', !(await s.p.$('.pp-cr')));
    if (role === 'HQ') {
      await s.p.evaluate(() => { localStorage.setItem('ea.estate', JSON.stringify('KWNN')); EA.fh.recView('hujan'); location.hash = 'field-harvest/history'; }); await s.p.waitForTimeout(2500);
      check('Ibu Pejabat: the rain of Kawananan opens in Rekod', /14\.5 mm/.test(await s.p.evaluate(() => (document.querySelector('#rn-box') || {}).innerText || '')), await s.p.evaluate(() => document.body.innerText.slice(0, 300)));
    }
    await s.cx.close();
  }
  s = await page(withChit(D, last), { live: ['SSGT', 'PTAN', 'KWNN'] });
  check('Kawananan in the Live list: the same line, once', (await s.p.$$('.pp-cr')).length === 1); await s.cx.close();
  await b.close();
})();
