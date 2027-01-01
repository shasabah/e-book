// E-Book test: Tan ikut ladang (Brief_Tan_Ikut_Ladang v1.0, signed 29 Dec 2026): press an estate in "Tan bulan ini" and see
// the month day by day and the year month by month against the target. Only shows. Made-up figures.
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

  // today is Thu 12 Nov 2026: 25 working days in November (Mon to Sat), 10 of them by the 12th = 0.4
  const tix = L => L.map((x, i) => ({ no: String(i + 1), date: '2026-11-' + ('0' + x[0]).slice(-2), nett: x[1] })), sum = L => L.reduce((a, x) => a + x[1], 0);
  const crop = (L, budget, months, targets, more) => ({ ok: true, month: '2026-11', at: '2026-11-12 10:30', harvesters: [], blocks: [], tickets: tix(L), budget: budget ? { mt: budget, abw: 15, days: 25 } : null,
    months: Object.keys(months || {}).map(k => ({ month: '2026-' + k, mt: months[k] })).concat([{ month: '2026-11', mt: sum(L) }]), ...(targets ? { targets } : {}), ...(more || {}) });
  const yr = v => { const o = {}; for (let i = 1; i <= 12; i++) o['2026-' + ('0' + i).slice(-2)] = v; return o; };
  const M1 = {}; for (let i = 1; i <= 10; i++) M1[('0' + i).slice(-2)] = i === 3 ? 260 : 200;                 // Jan–Oct: 200 each, March 260
  const SL = [[2, 12.5], [4, 20], [9, 17.5], [11, 30]];                                                        // 80 tonnes
  const base = { history: { ok: true, at: '2026-11-12 10:30', days: [] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } };
  const D2 = { SSGT: { crop: crop(SL, 250, M1, yr(250)), ...base },
    PTAN: { crop: crop([[3, 30], [5, 7]], 100, {}, yr(100), { areas: { SPLT: crop([[3, 30]], 100, { '10': 90 }, yr(100)), PJSB: crop([[5, 7]], 0, {}, {}) } }), ...base },
    KWNN: { crop: crop([[2, 300], [10, 423.3]], 1244, { '10': 1000 }, yr(1200)) } };
  const U = ['SDK', 'SSGT', 'PTAN', 'KWNN'], box = p => p.textContent('#papan');
  const pick = async (p, e) => { await p.evaluate(x => localStorage.setItem('ea.estate', JSON.stringify(x)), e); await p.reload(); await p.fill('#key', '123456', { timeout: 4000 }).catch(() => {}); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(3500); };
  let s = await session('Owner', U, { data: D2 }), p = s.p, a = (await p.textContent('#pp-mt')).replace(/Rekod terkini.*|Record up to date.*/, '');
  // 80 + 37 + 723.3 = 840.3; with a target 833.3 of (250 + 100 + 1244) × 0.4 = 637.6 = 131%
  check('the box: total 840.3, 131% of 637.6; TKRS with no target is in the total only', /840\.3/.test(a) && /131%/.test(a) && /637\.6/.test(a), a);
  await pick(p, 'KWNN'); const b1 = (await p.textContent('#pp-mt')).replace(/Rekod terkini.*|Record up to date.*/, '');
  check('the same total and lines when Kawananan is the estate chosen; it is there once', b1 === a && (await p.$$('#pp-mt [data-ton="KWNN"]')).length === 1, b1);
  await pick(p, 'PTAN'); check('and when Paitan is chosen', (await p.textContent('#pp-mt')).replace(/Rekod terkini.*|Record up to date.*/, '') === a);
  await pick(p, 'SSGT');
  const dots = await p.$$eval('#pp-mt .pp-tr', r => r.map(x => x.dataset.ton + ':' + ((x.querySelector('.pp-td') || {}).className || '').replace('pp-td ', '')));
  check('a dot by the line\'s own %: Sugut 80 of 100 red, Paitan 30 of 40 red, TKRS none, Kawananan green', dots.join() === 'SSGT:r,PTAN/SPLT:r,PTAN/PJSB:,KWNN:g', dots.join());
  // ---- this month ----
  await p.click('[data-ton="SSGT"]'); await p.waitForTimeout(300); let x = await box(p);
  check('press Sugut: its page opens, this month first', await p.evaluate(() => location.hash) === '#tan/SSGT' && /Sugut/.test(x) && await p.getAttribute('[data-tv="m"]', 'aria-pressed') === 'true');
  check('80.0 / 250.0, 80% of what is due, due 100.0, 20.0 behind, likely month end 200.0 (80%)', /80\.0 \/ 250\.0/.test(x) && /80%/.test(x) && /100\.0(patut|due)/.test(x) && /−20\.0(ketinggalan|behind)/.test(x) && /200\.0(jangkaan|likely)[^0-9]*80%/.test(x), x);
  const wk = await p.$$eval('#tn-w tr', r => r.slice(1).map(q => [...q.cells].map(c => c.textContent)));
  const num = v => Number(String(v).replace(/[^0-9.\-−+]/g, '').replace('−', '-'));
  check('weeks: Sun 1; 2–8; 9–15; they add up to the month and to what is due', wk.length === 3 && Math.abs(wk.reduce((q, r) => q + num(r[1]), 0) - 80) < .05 && Math.abs(wk.reduce((q, r) => q + num(r[2]), 0) - 100) < .05 && num(wk[1][1]) === 32.5, JSON.stringify(wk));
  check('the chart starts on the last day with figures: 11 Nov, 30.0 that day, 80.0 to date, due 90.0', /11 Nov/.test(await p.textContent('[data-say]')) && /30\.0/.test(await p.textContent('[data-say]')) && /80\.0/.test(await p.textContent('[data-say]')) && /90\.0/.test(await p.textContent('[data-say]')), await p.textContent('[data-say]'));
  const bb = await (await p.$('[data-ch="d"]')).boundingBox(); await p.click('[data-ch="d"]', { position: { x: (42 + 310 * 4 / 30) / 360 * bb.width, y: 60 } });
  check('tap 4 Nov: 20.0 that day, 32.5 to date', /4 Nov/.test(await p.textContent('[data-say]')) && /20\.0/.test(await p.textContent('[data-say]')) && /32\.5/.test(await p.textContent('[data-say]')), await p.textContent('[data-say]'));
  check('fits at 360', await wide(p) <= 0);
  check('the estate page stands alone: no other card of the first page under it', await p.$$eval('#home-main > *', q => q.filter(e => e.offsetParent && e.id !== 'papan').length) === 0);
  // ---- this year ----
  await p.click('[data-tv="y"]'); x = await box(p);
  // Jan–Oct 2,060 + 80 = 2,140 of 12 × 250 = 3,000; due 2,500 + 100 = 2,600 = 82%; March alone on target
  check('the year: 2,140.0 / 3,000.0, 82% of 2,600.0, 460.0 behind, 1 of 10 months on target', /2,140\.0 \/ 3,000\.0/.test(x) && /82%/.test(x) && /2,600\.0/.test(x) && /−460\.0/.test(x) && /1 \/ 10/.test(x), x);
  const yt = await p.$$eval('#tn-y tr', r => r.slice(1).map(q => [...q.cells].map(c => c.textContent)));
  check('the table: January to this month; months add up; the last gap is the year\'s gap', yt.length === 11 && Math.abs(yt.reduce((q, r) => q + num(r[1]), 0) - 2140) < .1 && num(yt[10][4]) === -460 && num(yt[2][3]) === 104 && /\*/.test(yt[10][0]) && num(yt[10][2]) === 100, JSON.stringify(yt));
  await p.click('#tn-y tr[data-tm="3"]'); check('tap March: 260.0 / 250.0, 104%', /260\.0 \/ 250\.0/.test(await p.textContent('[data-say]')) && /104%/.test(await p.textContent('[data-say]')));
  const yb = await (await p.$('[data-ch="y"]')).boundingBox(); await p.click('[data-ch="y"]', { position: { x: (42 + 314 / 12 * 11.5) / 360 * yb.width, y: 60 } });
  check('tap December: not started, target 250.0, never a zero', /(belum mula|not started) \/ 250\.0/.test(await p.textContent('[data-say]')), await p.textContent('[data-say]'));
  check('the year fits at 360, no page errors', await wide(p) <= 0 && !s.errs.length, s.errs.join('|')); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/v157-y.png', fullPage: true });
  await p.click('#tn-back'); await p.waitForTimeout(400); check('back: the first page again', await p.isVisible('#pp-mt') && !(await p.evaluate(() => document.body.classList.contains('tan-on'))) && !(await p.$('.tn')) && await p.evaluate(() => location.hash) === '');
  // ---- areas, record estate, no target ----
  await p.click('[data-ton="PTAN/PJSB"]'); await p.waitForTimeout(300); x = await box(p);
  check('TKRS opens on its own: 7.0, "no target", no % and no due', /7\.0/.test(x) && /Tiada sasaran|No target/.test(x) && !/daripada yang patut|of what is due/.test(x) && !/37\.0/.test(x), x);
  await p.click('#tn-back'); await p.waitForTimeout(300); await p.click('[data-ton="PTAN/SPLT"]'); await p.click('[data-tv="y"]'); x = await box(p);
  check('Paitan\'s own year: 120.0 (90 + 30), not the group\'s', /120\.0 \/ 1,200\.0/.test(x), x);
  await p.click('#tn-back'); await p.waitForTimeout(300); await p.click('[data-ton="KWNN"]'); await p.waitForTimeout(300); x = await box(p);
  check('Kawananan opens, named as a record', /Kawananan/.test(x) && /723\.3 \/ 1,244\.0/.test(x) && /rekod dari Drive|record from Drive/.test(x), x);
  await p.click('#tn-tix'); await p.waitForTimeout(900);
  check('its tickets open in Rekod', await p.evaluate(() => location.hash) === '#field-harvest/history' && await p.isVisible('#room') && /Penghantaran|Deliveries/.test(await p.textContent('#room')) && await p.evaluate(() => EA.currentEstate()) === 'KWNN');
  check('nothing was sent or saved to the office', !s.reads.some(r => /save/i.test(r)) && !s.errs.length, s.errs.join('|'));
  // no signal
  await p.evaluate(() => { location.hash = ''; localStorage.setItem('ea.estate', JSON.stringify('SSGT')); }); await p.waitForTimeout(300); await s.cx.setOffline(true); await p.evaluate(() => { location.hash = 'tan/SSGT'; }); await p.waitForTimeout(400);
  check('no signal: the page from what the phone holds', /80\.0 \/ 250\.0/.test(await box(p))); await s.cx.setOffline(false); await s.cx.close();
  // the office of before this change: no targets of the year
  s = await session('Owner', U, { data: { SSGT: { crop: crop(SL, 250, M1), ...base }, PTAN: D2.PTAN, KWNN: D2.KWNN } }); p = s.p; await p.click('[data-ton="SSGT"]'); await p.click('[data-tv="y"]');
  check('an office answer without the year\'s targets: it says so, no made-up %', /Sasaran tahun belum|targets have not come/.test(await box(p)) && !/%/.test(await p.textContent('.tn')) && !s.errs.length); await s.cx.close();
  // who
  s = await session('Manager', ['SSGT', 'PTAN'], { data: D2 }); p = s.p;
  check('Pengurus: opens his own estate', !!(await p.$('[data-ton="SSGT"]')) && !(await p.$('[data-ton="KWNN"]')));
  await p.evaluate(() => { location.hash = 'tan/PTAN/SPLT'; }); await p.waitForTimeout(400); check('Pengurus: his other estate too', !!(await p.$('.tn')));
  await p.evaluate(() => { location.hash = 'tan/KWNN'; }); await p.waitForTimeout(400); check('Pengurus: an estate that is not his does not open', !(await p.$('.tn'))); await s.cx.close();
  s = await session('HQ', U, { data: D2 }); p = s.p; await p.evaluate(() => { location.hash = 'tan/SSGT'; }); await p.waitForTimeout(400); check('Ibu Pejabat: her first page is as before', !(await p.$('.tn')) && !!(await p.$('#pp-days'))); await s.cx.close();
  await b.close();
})();
