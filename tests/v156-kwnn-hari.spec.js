// E-Book test: 1.156, Kawananan's harvester days and held lines (Brief_Kawananan_Hari_Penuai v1.0, signed 29 Dec 2026).
// Two lines on the Owner's page and the book's marks in Rekod's month grid. Made-up names and figures.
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

  const day = (date, ha, o = {}) => Object.assign({ date, total: 40, ha, a: 10, rd: 3, pr: 4, ld: 2, l: 1, s: 1, ot: 0, nm: 40 - ha - 21 }, o);
  const rec = (days, held) => ({ days, held: held || { lines: 0, bunches: 0, why: {} }, men: [{ id: 'K1', name: 'Awang Contoh', days: { 3: 'A' } }, { id: 'K2', name: 'Budi Contoh', days: { 2: 'PR', 3: 'OT' } }] });
  const withRec = r => { const k = kw(723.34, 1244); k.crop.rec = r; k.crop.blocks = [{ block: '09', days: { 2: 88 } }]; k.crop.harvesters = [{ id: 'K1', name: 'Awang Contoh', old: true, days: { 2: 88 } }]; return Object.assign({}, DATA, { KWNN: k }); };
  const page = async (r, o = {}) => { const s = await session('Owner', ['SDK', 'SSGT', 'PTAN', 'KWNN'], Object.assign({ data: withRec(r) }, o)); return s; };
  const HELD = { lines: 100, bunches: 9499, why: { KOD2: [49, 5414], NAMA: [33, 2620], BLOK: [18, 1465] } };
  // today is Thu 12 Nov 2026
  for (const muka of [false, true]) {
    const tag = muka ? 'by person' : 'first page', s = await page(rec([day('2026-11-10', 33), day('2026-11-11', 18)], HELD), { muka }), t = await s.p.textContent('#pp-mt');
    check(tag + ': harvested yesterday 18 of 40, with the other states', /(Menuai semalam|Harvested yesterday) 18 \/ 40/.test(t) && /(tidak hadir|absent) 10/.test(t) && /(rehat|rest) 3/.test(t) && /(kerja lain|other work) 6/.test(t) && /(cuti \/ sakit|leave \/ sick) 2/.test(t) && /(tidak ditanda|not marked) 1/.test(t), t);
    check(tag + ': under 30 of 40 on a working day is red', await s.p.getAttribute('#pp-mt .pp-rh', 'data-ha') === 'r');
    check(tag + ': the held lines and bunches show', /100 (baris menunggu Wawa|lines wait for Wawa) · 9,499/.test(t));
    check(tag + ': the reasons open with a tap', !(await s.p.isVisible('#pp-mt .pp-held p')) && (await s.p.click('#pp-mt .pp-held summary'), await s.p.isVisible('#pp-mt .pp-held p')) && /5,414/.test(await s.p.textContent('#pp-mt .pp-held')));
    check(tag + ': no names on the page', !/Contoh/.test((await s.p.textContent('#pp-mt'))));
    check(tag + ': Kawananan is in the Owner\'s total and %', /833\.3/.test(t) && /131%/.test(t));
    check(tag + ': fits at 360, no page errors', await wide(s.p) <= 0 && !s.errs.length, s.errs.join('|'));
    await s.cx.close();
  }
  let s = await page(rec([day('2026-11-11', 30, { nm: 0, rd: 0, a: 2 })]));
  check('30 of 40 is not red; no held lines, no such line', await s.p.getAttribute('#pp-mt .pp-rh', 'data-ha') === '' && !(await s.p.$('.pp-held'))); await s.cx.close();
  s = await page(rec([day('2026-11-08', 2)]));
  let t = await s.p.textContent('#pp-mt .pp-rh');
  check('the newest day is a Sunday: its own date, not "yesterday", and never red', /8\/11/.test(t) && !/semalam|yesterday/.test(t) && await s.p.getAttribute('#pp-mt .pp-rh', 'data-ha') === '', t); await s.cx.close();
  s = await page(undefined);
  check('the office of today (no such part in its answer): the page as in 1.155', !(await s.p.$('.pp-rh')) && !(await s.p.$('.pp-held')) && /723\.3 \/ 1,244\.0/.test(await s.p.textContent('#pp-mt')) && !s.errs.length); await s.cx.close();
  // Rekod: the month grid
  for (const has of [true, false]) {
    s = await page(has ? rec([day('2026-11-11', 18)]) : undefined);
    await s.p.evaluate(() => { localStorage.setItem('ea.estate', JSON.stringify('KWNN')); }); await s.p.reload(); await s.p.fill('#key', '123456', { timeout: 4000 }).catch(() => {}); await s.p.waitForSelector('#home:not([hidden])'); await s.p.waitForTimeout(1500);
    for (const x of ['field-harvest/history', '', 'field-harvest/history']) { await s.p.evaluate(y => { location.hash = y; }, x); await s.p.waitForTimeout(700); } await s.p.waitForTimeout(1500);
    const b2 = await s.p.$('.rk-sum [data-detail="tandan"]'); if (b2) { await b2.click(); await s.p.waitForTimeout(800); }
    const g = await s.p.evaluate(() => { const T = document.querySelector('.rk-grid table'); return T ? [...T.rows].map(r => [...r.cells].map(c => c.textContent)) : null; });
    if (!g) { console.log('screen: ' + (await s.p.evaluate(() => location.hash + ' ' + (document.querySelector('#room, .room:not([hidden]), main:not([hidden])') || document.body).innerText.slice(0, 500) + ' | ' + [...document.querySelectorAll('main > *, body > *')].filter(x => x.offsetParent).map(x => x.id || x.className).join())).replace(/\n/g, ' ')); if (process.argv[2]) await s.p.screenshot({ path: process.argv[2] + '/v156.png' }); check('Rekod: the month grid opens', false); await s.cx.close(); continue; }
    if (has) {
      const a = (g || []).find(r => /Awang/.test(r[0])) || [], bb = (g || []).find(r => /Budi/.test(r[0])) || [], tot = (g || []).find(r => /Jumlah hari|Day total/.test(r[0])) || [];
      check('Rekod: bunches on day 2, the mark A on day 3, a dot where nothing is written', a[2] === '88' && a[3] === 'A' && a[1] === '·', JSON.stringify(a));
      check('Rekod: a man with marks only is a row too (PR, and ? for other)', bb[2] === 'PR' && bb[3] === '?', JSON.stringify(bb));
      check('Rekod: the marks add nothing to the totals', tot[2] === '88' && tot[3] === '·', JSON.stringify(tot));
      check('Rekod: the marks are explained under the table', !!(await s.p.$('#rk-marks')));
      await s.p.click('[data-by="b"]'); await s.p.waitForTimeout(300);
      check('Rekod: by block, no marks', !(await s.p.$('.rk-grid td.mk')) && !(await s.p.$('#rk-marks')));
    } else check('Rekod without the new part: the grid as before', !!g && !g.some(r => /Budi/.test(r[0])) && !(await s.p.$('.rk-grid td.mk')) && !(await s.p.$('#rk-marks')), JSON.stringify(g && g.slice(0, 2)));
    check('Rekod: no page errors', !s.errs.length, s.errs.join('|')); await s.cx.close();
  }
  // A record estate opens in Rekod only, for the Owner and HQ
  for (const role of ['Owner', 'HQ', 'Manager']) {
    s = await session(role, ['SDK', 'SSGT', 'PTAN', 'KWNN'], { data: withRec(rec([day('2026-11-11', 18)])) });
    await s.p.evaluate(() => { localStorage.setItem('ea.estate', JSON.stringify('KWNN')); }); await s.p.reload(); await s.p.fill('#key', '123456', { timeout: 4000 }).catch(() => {}); await s.p.waitForSelector('#home:not([hidden])'); await s.p.waitForTimeout(1500);
    const go = async h => { await s.p.evaluate(y => { location.hash = y; }, h); await s.p.waitForTimeout(700); return s.p.isVisible('#room'); };
    const may = role !== 'Manager';
    check(role + ': Kawananan opens in Rekod: ' + (may ? 'yes' : 'no'), await go('field-harvest/history') === may);
    if (may) check(role + ': no day list, no "nothing came in", no print, no other screens of the room', !!(await s.p.$('#hs-rec')) && !(await s.p.$('.rk-miss')) && !(await s.p.$('#rk-print')) && !(await s.p.$('#room .test-badge')) && await wide(s.p) <= 0);
    check(role + ': the chit, work, ramp and close of Kawananan stay shut', !(await go('field-harvest')) && !(await go('field-harvest/work')) && !(await go('field-harvest/collect')) && !(await go('field-harvest/close')));
    check(role + ': no page errors', !s.errs.length, s.errs.join('|')); await s.cx.close();
  }
  await b.close();
})();
