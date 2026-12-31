// E-Book test: a DN refused on a closed day and keyed a second time goes in ONCE with KUNCI SEMULA, not twice (seen 31 Dec 2026).
// Fake office, made-up names and numbers (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const pad = n => String(n).padStart(2, '0');
const d0 = new Date(), D = d0.getFullYear() + '-' + pad(d0.getMonth() + 1) + '-' + pad(d0.getDate()), Z = D.replace(/-/g, '');
const PORT = process.env.EB_PORT || '8765';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 420, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.EA_TEST_BARU_bantuan = 1; });
  let sent = [];
  await p.route('https://script.google.com/**', async rt => {
    const q = JSON.parse(rt.request().postData() || '{}');
    const sw = { live: { 'field-harvest': ['MELU'] }, rupaBaru: ['MELU'], rupaEstates: ['MELU'] };
    let o = { ok: true, sw };
    if (q.action === 'login') o = { ok: true, user: { code: 'STF-MELU-01', name: 'Staf Contoh', role: 'Staff', estates: ['MELU'] }, sw };
    else if (q.action === 'chits') o = { ok: true, estate: q.estate, at: '', chits: [] };
    else if (q.action === 'dayclose') o = { ok: true, estate: q.estate, from: '2020-01-01', days: [] };
    else if (q.action === 'backlog') o = { ok: true, estate: q.estate, at: '', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [], tonnage: null, ownLorries: [] };
    else if (q.action === 'todo') o = { ok: true, items: [], sw };
    else if (q.action === 'saveBatch') { sent = sent.concat(q.items || []); o = { ok: true, results: (q.items || []).map(it => ({ ok: true, id: it.row.id })) }; }
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  await p.goto('http://localhost:' + PORT + '/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P94')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '583920'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1000);
  // one DN = one lorry row and its lot rows
  const dn = (n, time, no, lots) => {
    const trip = 'LR-MELU-P94-' + Z + '-' + time, base = { date: D, estate: 'MELU', company: 'SPLT', keyed_by: 'STF-MELU-01', keyed_at: D + ' 08:00', phone: 'P94', status: 'active', replaces: '', trip, dn_no: no };
    const wrap = (tab, row) => ({ id: row.id, tab, trip, date: D, error: 'day_closed', at: Date.now(), pr: 0, estate: 'MELU', row });
    return [wrap('FH_DISPATCH', Object.assign({ id: 'DN' + n, bunches: '1' }, base))].concat(lots.map((l, i) => wrap('FH_DISPATCH_LOT', Object.assign({ id: 'DN' + n + '-L' + i, work_id: l[0], bunches: String(l[1]) }, base))));
  };
  async function run(refused, collect) {
    sent = [];
    await p.evaluate(([r, c]) => { localStorage.setItem('ea.queue', '[]'); localStorage.setItem('ea.refused', JSON.stringify(r)); localStorage.setItem('fh.collect', JSON.stringify(c || [])); document.dispatchEvent(new CustomEvent('ea:sync')); }, [refused, collect]);
    await p.waitForTimeout(500);
    const card = await p.innerText('#bt-global').catch(() => '');
    if (await p.$('#bt-global [data-btgo="again"]')) { await p.click('#bt-global [data-btgo="again"]'); await p.waitForTimeout(900); }
    const ids = (await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]'))).concat(sent).map(x => x.row.id);
    return { card, ids: Array.from(new Set(ids)).sort().join(','), kept: await p.evaluate(() => JSON.parse(localStorage.getItem('ea.refused')).length) };
  }
  const A = [['W1', 100], ['W2', 50]];
  let r = await run(dn(1, '103500000', '9001', A).concat(dn(2, '104200000', '9001', A)));
  check('the same DN keyed twice: only the last one is offered and sent', /3 rekod boleh dikunci semula/.test(r.card) && r.ids === 'DN2,DN2-L0,DN2-L1', r.ids);
  check('the first one is still kept on the phone', r.kept === 6, String(r.kept));
  r = await run(dn(1, '103500000', '9001', A).concat(dn(2, '104200000', '9002', A)));
  check('DN no. put right the second time, same lots: only the last one', r.ids === 'DN2,DN2-L0,DN2-L1', r.ids);
  r = await run(dn(1, '103500000', '9001', A).concat(dn(2, '104200000', '9001', [['W1', 100]])));
  check('same DN no., lots put right the second time: only the last one', r.ids === 'DN2,DN2-L0', r.ids);
  r = await run(dn(1, '103500000', '9001', [['W1', 60]]).concat(dn(2, '104200000', '9002', [['W1', 40], ['W2', 50]])));
  check('two real lorries (other DN no., other bunches): both go', r.ids === 'DN1,DN1-L0,DN2,DN2-L0,DN2-L1', r.ids);
  const later = { estate: 'MELU', date: D, at: '16:00', lines: [], ids: [], disIds: {}, lotIds: {}, dispatch: { trip: 'LR-MELU-P94-' + Z + '-160000000', dn: '9001', driver: '', lorry: 'X1', mill: 'M', blocks: {}, parts: [{ id: 'W1', bunches: 100, lot: '6-4', block: '06', date: D, worker_id: 'W' }], sel: {}, extra: {}, bunches: '100' } };
  r = await run(dn(1, '103500000', '9001', A), [later]);
  check('keyed again by hand after the day was opened: the refused one is not offered', !/dikunci semula/.test(r.card) && r.ids === '', r.ids);
  r = await run(dn(1, '103500000', '9001', A));
  check('one refused DN: goes as before', r.ids === 'DN1,DN1-L0,DN1-L1', r.ids);
  check('no page errors', !errs.length, errs.join(' | '));
  await b.close();
})();
