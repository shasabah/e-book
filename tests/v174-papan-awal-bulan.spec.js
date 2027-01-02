// E-Book test: Kawananan's line on the Owner's first page at the start of a month. Before the month's first lorry and harvester
// day are loaded, last month's newest ones stand, with their own dates; red only when the record is really late. Made-up figures (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ALL = ['SDK', 'SSGT', 'PTAN', 'KWNN'];
  const crop = (month, mt, tickets, rec) => ({ ok: true, month, at: month + '-01 06:00', tickets, months: [{ month, mt }], budget: { mt: 100, abw: 19, days: 25 }, harvesters: [], rec: rec || null });
  const day = (date, ha) => ({ date, total: 40, ha, a: 10, rd: 0, pr: 0, ld: 0, l: 0, s: 0, ot: 0, nm: 30 - ha });
  const HELD = { lines: 100, bunches: 9499, why: { NAMA: [100, 9499] } };
  async function session(time, now, old, o = {}) {
    const cx = await b.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Kuching' }), p = await cx.newPage(), errs = [], reads = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { window.EA_TEST_BARU_papan = 1; window.EA_TEST_BARU_muka = 1; });
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'), sw = { testModeOff: true, live: { 'field-harvest': ['SSGT', 'PTAN'], 'baru:papan': ALL }, cleanFrom: '' }; let r = { ok: true, sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role: 'Owner', estates: ALL }, sw };
      else if (bd.action === 'todo') r = { ok: true, estate: bd.estate, items: [] };
      else if (bd.action === 'late') r = { ok: true, at: '', today: time.slice(0, 10), estates: [] };
      else if (bd.action === 'crop') { reads.push(bd.estate + ' ' + bd.month); r = bd.estate !== 'KWNN' ? crop(bd.month, 30, []) : bd.month === time.slice(0, 7) ? now : old || { ok: false, error: 'busy' }; }
      else if (bd.action === 'history') r = { ok: true, at: '', days: [] };
      else if (bd.action === 'backlog') r = { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date(time + ':00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(e => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S('ea.phone', 'P21'); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); S('ea.estate', e); }, o.chosen || 'SSGT');
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(5000);
    const t = await p.textContent('#pp-mt'), f = await p.$('#pp-mt [data-fresh]');
    return { p, cx, errs, reads, t, fresh: f && await f.getAttribute('data-fresh') };
  }
  const tix = d => [{ no: '1', date: d, nett: 12 }], OLD = crop('2026-12', 900, tix('2026-12-31'), { days: [day('2026-12-30', 25), day('2026-12-31', 18)], held: HELD, men: [] });
  const EMPTY = crop('2027-01', 0, []);
  for (const time of ['2027-01-01T07:00', '2027-01-02T08:00', '2027-01-04T08:00']) {
    const s = await session(time, EMPTY, OLD), tag = time.replace('T', ' ') + ': ';
    check(tag + 'not red, and the last lorry is 31/12', s.fresh === 'g' && /31\/12/.test(s.t) && !/Tiada lori bulan ini|No lorry this month/.test(s.t), s.fresh + ' ' + s.t);
    check(tag + 'the newest harvester day and the held lines stay', /18 \/ 40/.test(s.t) && /9,499/.test(s.t), s.t);
    check(tag + 'last month\'s tonnes are not counted in this month', !/900/.test(s.t) && /0\.0 \/ 100\.0/.test(await s.p.textContent('#pp-mt [data-rec="KWNN"]')), s.t);
    check(tag + 'no page errors', !s.errs.length, s.errs.join(' | ')); await s.cx.close();
  }
  let s = await session('2027-01-06T12:00', EMPTY, crop('2026-12', 900, tix('2026-12-28')));
  check('really late: still red, with the last lorry\'s date', s.fresh === 'r' && /28\/12/.test(s.t), s.fresh + ' ' + s.t); await s.cx.close();
  s = await session('2027-01-02T08:00', EMPTY, null);
  check('last month not on the phone yet: it says so, and is not red', s.fresh === 'w' && /(Lori bulan lepas belum dimuat|Last month's lorries not loaded yet)/.test(s.t) && !s.errs.length, s.fresh + ' ' + s.t); await s.cx.close();
  s = await session('2027-01-06T12:00', EMPTY, crop('2026-12', 0, []));
  check('no lorry in either month: red, as before', s.fresh === 'r' && /(Tiada lori bulan ini|No lorry this month)/.test(s.t), s.fresh + ' ' + s.t); await s.cx.close();
  s = await session('2027-01-06T12:00', crop('2027-01', 12, tix('2027-01-05'), { days: [day('2027-01-05', 33)], held: { lines: 0, bunches: 0, why: {} }, men: [] }), OLD);
  check('this month has its own: only its own shows, and last month is not asked', s.fresh === 'g' && /33 \/ 40/.test(s.t) && !/31\/12|9,499/.test(s.t) && !s.reads.includes('KWNN 2026-12'), s.t + s.reads.join()); await s.cx.close();
  s = await session('2027-01-02T08:00', EMPTY, OLD, { chosen: 'KWNN' });
  const row = await s.p.$('[data-recrow="KWNN"]'), rt = row ? await row.textContent() : '';
  check('Kawananan chosen: its row in "Estates today" is the same', /31\/12/.test(rt) && !/Tiada lori bulan ini|No lorry this month/.test(rt) && !s.errs.length, rt + s.errs.join()); await s.cx.close();
  await b.close();
})().catch(e => { console.log('FAIL Error ' + e.stack); process.exit(1); });
