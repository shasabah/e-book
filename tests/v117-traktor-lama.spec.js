// E-Book test (1.117) old look: the tractor job tells the staff what to do when fruit is left in the field. YC Lee,
// 1 Dec 2026 5:44 pm, "ok" (Ferezelly at Sugut: SIAP sends every lot fully to the ramp). Made-up names (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const est = 'SSGT', mandor = (EA.lists.mandorsFor(est) || [])[0], all = EA.lists.workersFor(est) || [], date = EA.today();
    const hv = all.slice(0, 3), drv = all[3], ld = all[4], HL = ['2-1', '2-2'], TL = ['2-1', '2-2', '2-3'];
    const row = (w, i, t, lots) => ({ id: 'r' + t + i, worker_id: w.id, muster: 'H', task_code: t, block: '02', lots: lots.join(' '), mandor: t === 'HA' ? mandor.id : '', status: 'active' });
    localStorage.setItem('fh.chits2', JSON.stringify([{ chit: 'MC-TK', date, estate: est, rev: 1, confirmedAt: '06:10', chitRowId: 'rc', alerts: [], rain_mm: '', rain_time: '', checker: 'Ujian',
      jobs: [{ key: 'j1', task: 'HA', block: '02', lots: HL, mandor: mandor.id }, { key: 'j2', task: 'ITF', block: '02', lots: TL }, { key: 'j3', task: 'LFF', block: '02', lots: TL }],
      rows: [row(mandor, 99, 'HA', HL)].concat(hv.map((w, i) => row(w, i, 'HA', HL)), [row(drv, 0, 'ITF', TL), row(ld, 0, 'LFF', TL)]) }]));
    localStorage.setItem('fh.dayclose', JSON.stringify([])); localStorage.setItem('fh.work', JSON.stringify([])); localStorage.setItem('fh.collect', JSON.stringify([]));
  });
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  const cards = await p.evaluate(() => [...document.querySelectorAll('section')].map(x => x.innerText.replace(/\s+/g, ' ')));
  const itf = cards.find(t => /^1\. Angkut BTS/.test(t)) || '', lff = cards.find(t => /Muat BTS/.test(t)) || '';
  check('old look, tractor job: "Ada buah tinggal di ladang? Pilih BELUM SIAP, kemudian isi tandan di RAMP & LORI."', /Ada buah tinggal di ladang\? Pilih BELUM SIAP, kemudian isi tandan di RAMP & LORI\./.test(itf), itf.slice(-200));
  check('not on the loader or other jobs', !/Ada buah tinggal/.test(lff) && cards.filter(t => /Ada buah tinggal/.test(t)).length === 1);
  check('no page errors', errs.length === 0, errs.join(' | '));
 await b.close();
})();
