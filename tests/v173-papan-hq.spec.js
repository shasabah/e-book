// E-Book test: the Owner's first page with Sandakan HQ chosen at the top (YC Lee's picture, 1 Jan 2027). HQ is an office, not an
// estate: no tonnes line, no "budget not loaded", no day marks, and nothing of a field asked for it. Made-up figures (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ALL = ['SDK', 'SSGT', 'PTAN', 'KWNN'];
  const est = mt => ({ crop: { ok: true, month: '2026-11', at: '2026-11-12 10:30', tickets: [{ no: '1', date: '2026-11-10', nett: 10 }], months: [{ month: '2026-11', mt }], budget: mt ? { mt: 100, abw: 19, days: 25 } : null, harvesters: [] }, history: { ok: true, at: '2026-11-12 10:30', days: [] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } });
  const DATA = { SDK: est(0), SSGT: est(80), PTAN: est(30), KWNN: est(50) };
  async function session(role, estates, chosen, muka) {
    const cx = await b.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Kuching' }), p = await cx.newPage(), errs = [], reads = [], asked = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(m => { window.EA_TEST_BARU_papan = 1; window[m ? 'EA_TEST_BARU_muka' : 'EA_TEST_NOBARU_muka'] = 1; }, muka);
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'), sw = { testModeOff: true, live: { 'field-harvest': ['SSGT', 'PTAN'], 'baru:papan': ALL }, cleanFrom: '' }; let r = { ok: true, sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates }, sw };
      else if (bd.action === 'todo') { asked.push(bd.estate); r = { ok: true, estate: bd.estate, items: bd.estate === 'SDK' ? [{ id: 'HQ:X1', p: 2, ic: 'PK', bm: 'SELESAI: Pekerja Contoh (baru)', en: 'SDK done: Pekerja Contoh', sub: '', go: '#workers' }] : [] }; }
      else if (bd.action === 'late') r = { ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: [] };
      else if (['crop', 'history', 'backlog'].includes(bd.action)) { reads.push(bd.action + ' ' + bd.estate + ' ' + (bd.month || '')); r = DATA[bd.estate][bd.action]; }
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date('2026-11-12T10:30:00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(e => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S('ea.phone', 'P21'); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); S('ea.estate', e); }, chosen);
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(4000);
    return { p, cx, errs, reads, asked };
  }
  for (const muka of [false, true]) {
    const tag = muka ? 'by person: ' : 'first page: ', s = await session('Owner', ALL, 'SDK', muka), p = s.p;
    const mt = await p.textContent('#pp-mt'), es = await p.textContent('#pp-est');
    check(tag + 'HQ has no tonnes line and is not named as without a budget', !/Sandakan|SDK/.test(mt) && !(await p.$('[data-ton^="SDK"]')), mt);
    check(tag + 'HQ has no day marks', !(await p.$('#pp-est [data-es="SDK"]')), es);
    check(tag + 'every estate is there', !!(await p.$('[data-ton^="SSGT"]')) && !!(await p.$('[data-ton^="PTAN"]')) && !!(await p.$('[data-rec="KWNN"]')) && !!(await p.$('[data-es="SSGT"]')) && !!(await p.$('[data-es="PTAN"]')), mt + es);
    check(tag + 'the total is of the estates (160.0)', /160\.0/.test(mt), mt);
    check(tag + 'no tonnes, day record or fruit count is asked for HQ', !s.reads.some(x => / SDK /.test(x)), s.reads.join());
    const m = s.reads.filter((x, i) => s.reads.indexOf(x) === i).slice(0, 3).sort().join();
    check(tag + 'this month\'s tonnes of every estate are asked before the rest', m === 'crop KWNN 2026-11,crop PTAN 2026-11,crop SSGT 2026-11', s.reads.join());
    check(tag + 'a waiting line that the office keeps under HQ still shows', s.asked.includes('SDK') && /Pekerja Contoh/.test(await p.textContent('#papan')), s.asked.join());
    check(tag + 'no page errors', !s.errs.length, s.errs.join(' | ')); await s.cx.close();
  }
  let s = await session('HQ', ALL, 'SDK', false), d = await s.p.textContent('#papan');
  check('Ibu Pejabat with HQ chosen: no day count or marks for HQ, the line under HQ still shows', !(await s.p.$('[data-es="SDK"]')) && !/Sandakan/.test(await s.p.textContent("#pp-days")) && /Pekerja Contoh/.test(d) && !s.errs.length, d); await s.cx.close();
  s = await session('Owner', ALL, 'PTAN', true);
  check('an estate chosen: it still stands first in "Estates today"', await s.p.$eval('#pp-est [data-es]', x => x.dataset.es) === 'PTAN' && !s.asked.includes('SDK')); await s.cx.close();
  await b.close();
})().catch(e => { console.log('FAIL Error ' + e.stack); process.exit(1); });
