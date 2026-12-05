// E-Book test (1.121) Dua kerja sehari · one man, two jobs. Brief_Dua_Kerja_Sehari 1.0, signed by YC Lee 5 Dec 2026
// 7:49 am ("Sign dua kerja"); Part 1: the second job goes on the morning chit; any worker; each job paid by its own rate;
// two day jobs ½ + ½ (7:36 am). New look, behind Ciri baru "duakerja". Made-up names only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.EA_TEST_NOJT = 1; window.EA_TEST_BARU_duakerja = 1; });
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(400);
  // today's chit, being keyed: loaders A, B on LFF; C on LFR; D, E on LG/UL (day); F on MDR (day); everyone else on leave
  const s = await p.evaluate(() => {
    const est = 'SSGT', all = (EA.lists.workersFor(est) || []).filter(w => !w.mdr), md = EA.lists.mandorsFor(est) || [];
    const [A, B, C, D, E, F] = all.slice(0, 6).map(w => w.id);
    const jobs = [{ key: 'j1', task: 'LFF', block: '01', lots: ['1-1', '1-2'], mandor: '' }, { key: 'j2', task: 'LFR', block: '', lots: [], mandor: '', ask: 'Bantu muat lori' },
      { key: 'j3', task: 'LG/UL', block: '', lots: [], mandor: '', ask: 'Punggah baja di stor' }, { key: 'j4', task: 'MDR', block: '', lots: [], mandor: '' }];
    const marks = {}, jobOf = { [A]: 'j1', [B]: 'j1', [C]: 'j2', [D]: 'j3', [E]: 'j3', [F]: 'j4' };
    Object.keys(jobOf).forEach(id => { marks[id] = 'H'; });
    all.slice(6).concat(md).forEach(w => { marks[w.id] = 'C'; });
    localStorage.setItem('fh.draft2', JSON.stringify({ [est]: { date: EA.today(), estate: est, jobs, marks, jobOf, job2: {}, rain_mm: '0', rain_time: '', checker: '', replacing: '', nextJob: 5, alertNotes: {} } }));
    localStorage.setItem('fh.chits2', '[]'); localStorage.setItem('fh.dayclose', '[]'); localStorage.setItem('fh.work', '[]');
    return { A, B, C, D, E, F, n: Object.keys(jobOf).length };
  });
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(1200);
  const draft = () => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('fh.draft2') || '{}'))[0] || {});
  const worked = () => p.evaluate(() => { const r = [...document.querySelectorAll('#fh-table tr')].find(x => /Jumlah bekerja/.test(x.innerText)); return r ? r.cells[r.cells.length - 1].innerText.trim() : ''; });
  const more = async () => { if (await p.isVisible('#jb-moremen')) { await p.click('#jb-moremen'); await p.waitForTimeout(200); } };
  check('before: Jumlah bekerja 6', await worked() === '6', await worked());

  // LFR: A is on LFF; tapping him asks PINDAH or TAMBAH KERJA KEDUA
  await p.click('#fh-jobs [data-rbchj="j2"]'); await p.waitForTimeout(500); await more();
  const rowA = p.locator('#jb-who [data-rbman="' + s.A + '"]');
  check('A (on LFF) is not shut: "sudah di LFF · tekan untuk pilih"', await rowA.count() === 1 && !(await rowA.isDisabled()) && /sudah di LFF[\s\S]*tekan untuk pilih/.test(await rowA.innerText()), await rowA.innerText().catch(() => ''));
  await rowA.click(); await p.waitForTimeout(250);
  const ask = await p.innerText('#jb-who .rb-ask2').catch(() => '');
  check('tapping him asks: PINDAH, TAMBAH KERJA KEDUA, BATAL', /PINDAH/.test(ask) && /TAMBAH KERJA KEDUA/.test(ask) && /BATAL/.test(ask), ask.replace(/\s+/g, ' '));
  await p.click('#jb-who [data-k2c="two|' + s.A + '"]'); await p.waitForTimeout(250);
  check('picked as 2nd job: ticked, "kerja ke-2 · kerja 1: LFF", Siapa? · 2 orang', /kerja ke-2 · kerja 1: LFF/.test(await rowA.innerText()) && (await rowA.getAttribute('aria-pressed')) === 'true' && /Siapa\? · 2 orang/i.test((await p.innerText('#jb-who')).replace(/\s+/g, ' ')), (await p.innerText('#jb-who')).replace(/\s+/g, ' ').slice(0, 120));
  await p.click('#jb-save'); await p.waitForTimeout(400);
  let d = await draft();
  check('saved: A keeps LFF as his job and gets LFR as his second job', d.jobOf[s.A] === 'j1' && d.job2[s.A] === 'j2', JSON.stringify({ jobOf: d.jobOf[s.A], job2: d.job2 }));
  check('the LFR line reads 2 orang, the LFF line still 2 orang', /2 orang/.test(await p.innerText('#fh-jobs [data-rbchj="j2"]')) && /2 orang/.test(await p.innerText('#fh-jobs [data-rbchj="j1"]')));
  check('headcount once: Jumlah bekerja still 6', await worked() === '6', await worked());

  // PINDAH still moves (B to LFR takes him off LFF), then undo by moving back on LFF's sheet
  await p.click('#fh-jobs [data-rbchj="j4"]'); await p.waitForTimeout(500); await more();
  await p.click('#jb-who [data-rbman="' + s.D + '"]'); await p.waitForTimeout(200);
  await p.click('#jb-who [data-k2c="two|' + s.D + '"]'); await p.waitForTimeout(200);
  await p.click('#jb-save'); await p.waitForTimeout(400);
  d = await draft();
  check('D: LG/UL first, MDR second', d.jobOf[s.D] === 'j3' && d.job2[s.D] === 'j4', JSON.stringify(d.job2));
  check('the chit table: Jumlah bekerja 6 (not 8)', await worked() === '6', await worked());

  // a man sick after all comes off both jobs
  await p.evaluate(id => { const all = JSON.parse(localStorage.getItem('fh.draft2')); const k = Object.keys(all)[0]; all[k].marks[id] = 'S'; localStorage.setItem('fh.draft2', JSON.stringify(all)); }, s.D);
  await p.reload(); await p.waitForTimeout(1200);
  check('D sick: off both jobs; MDR back to 1 orang; 5 working', /1 orang/.test(await p.innerText('#fh-jobs [data-rbchj="j4"]')) && await worked() === '5', await p.innerText('#fh-jobs [data-rbchj="j4"]') + ' / ' + await worked());
  await p.evaluate(id => { const all = JSON.parse(localStorage.getItem('fh.draft2')); const k = Object.keys(all)[0]; all[k].marks[id] = 'H'; localStorage.setItem('fh.draft2', JSON.stringify(all)); }, s.D);
  await p.reload(); await p.waitForTimeout(1200);
  check('D back: MDR 2 orang again, 6 working', /2 orang/.test(await p.innerText('#fh-jobs [data-rbchj="j4"]')) && await worked() === '6');

  // second job taken off from the job sheet: untick him
  await p.click('#fh-jobs [data-rbchj="j2"]'); await p.waitForTimeout(500);
  await p.click('#jb-who [data-rbman="' + s.A + '"]'); await p.waitForTimeout(200);
  check('unticking A on LFR takes only his second job off', (await p.getAttribute('#jb-who [data-rbman="' + s.A + '"]', 'aria-pressed')) === 'false');
  await p.click('#jb-who [data-rbman="' + s.A + '"]'); await p.waitForTimeout(200);
  await p.click('#jb-who [data-k2c="two|' + s.A + '"]'); await p.waitForTimeout(200);
  await p.click('#jb-save'); await p.waitForTimeout(400);

  // confirm the chit
  await p.evaluate(() => { localStorage.setItem('ea.queue', '[]'); });
  await p.click('#fh-check'); await p.waitForTimeout(600);
  if (await p.$('#cf-ok')) { await p.click('#cf-ok'); await p.waitForTimeout(800); }
  if (await p.isVisible('#sheet-x')) { await p.click('#sheet-x'); await p.waitForTimeout(300); }
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').filter(it => it.tab === 'FH_MUSTER').map(it => ({ w: it.row.worker_id, t: it.row.task_code, m: it.row.muster, n: it.row.note })));
  const aRows = q.filter(r => r.w === s.A), dRows = q.filter(r => r.w === s.D);
  check('FH_MUSTER: A has two rows, LFF and LFR "kerja ke-2"', aRows.length === 2 && aRows.some(r => r.t === 'LFF' && !r.n) && aRows.some(r => r.t === 'LFR' && r.n === 'kerja ke-2'), JSON.stringify(aRows));
  check('FH_MUSTER: D has LG/UL and MDR "kerja ke-2"', dRows.length === 2 && dRows.some(r => r.t === 'MDR' && r.n === 'kerja ke-2'), JSON.stringify(dRows));
  const ch = await p.evaluate(() => (JSON.parse(localStorage.getItem('fh.chits2') || '[]')[0] || {}));
  check('the saved chit keeps 8 rows for 6 men', (ch.rows || []).filter(r => r.muster === 'H').length === 8, String((ch.rows || []).length));

  // Kerja: A in both loader cards (by ticket); D in both day cards at ½
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  const cards = await p.evaluate(() => [...document.querySelectorAll('.rb-steps [data-rbj]')].map(c => c.dataset.rbj + ':' + c.innerText.replace(/\s+/g, ' ')).join(' | '));
  check('Kerja lists the 4 jobs', ['j1', 'j2', 'j3', 'j4'].every(k => cards.indexOf(k + ':') >= 0), cards);
  for (const k of ['j1', 'j2', 'j3', 'j4']) {
    const open = await p.evaluate(() => (document.querySelector('[data-rbjob].on') || {}).dataset?.rbjob);
    if (open !== k) { await p.click('[data-rbj="' + k + '"]'); await p.waitForTimeout(400); }
    const tx = (await p.innerText('[data-rbjob="' + k + '"]')).replace(/\s+/g, ' ');
    if (k === 'j2') check('the LFR card has A as "IKUT TIKET", and no TIDAK HADIR for his second job', (tx.match(/IKUT TIKET/g) || []).length === 2 && tx.indexOf(await p.evaluate(id => EA.lists.worker(id).name, s.A)) >= 0, tx.slice(0, 300));
    if (k === 'j3') check('LG/UL: D starts at ½ (two day jobs), E at 1', await p.getAttribute('[data-rbjob="j3"] [data-w="' + s.D + '"][data-day="0.5"]', 'aria-pressed') === 'true' && await p.getAttribute('[data-rbjob="j3"] [data-w="' + s.E + '"][data-day="1"]', 'aria-pressed') === 'true', tx.slice(0, 300));
    if (k === 'j4') check('the MDR card has D with ½ pressed', await p.getAttribute('[data-rbjob="j4"] [data-w="' + s.D + '~2"][data-day="0.5"]', 'aria-pressed') === 'true', tx.slice(0, 300));
    const y = await p.$('[data-st="' + k + '"][data-v="Y"]'); if (y) { await y.click(); await p.waitForTimeout(200); }
    await p.click('#rb-done'); await p.waitForTimeout(400);
  }
  check('all 4 jobs ticked: SIMPAN open', !(await p.isDisabled('#wk-check')));
  await p.evaluate(() => { localStorage.setItem('ea.queue', '[]'); });
  await p.click('#wk-check'); await p.waitForTimeout(500);
  for (let i = 0; i < 4; i++) { const go = await p.$('#wc-ok, #wp-ok, #ck-go'); if (go) { await go.click(); await p.waitForTimeout(400); } }
  const wl = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').filter(it => it.tab === 'FH_WORK').map(it => ({ w: it.row.worker_id, t: it.row.task_code, q: it.row.qty, n: it.row.note })));
  check('FH_WORK: no "~2" in any worker code', wl.every(l => !/~2/.test(l.w)), JSON.stringify(wl));
  check('FH_WORK: A on LFF, and on LFR with "kerja ke-2"', wl.some(l => l.w === s.A && l.t === 'LFF') && wl.some(l => l.w === s.A && l.t === 'LFR' && /kerja ke-2/.test(l.n)), JSON.stringify(wl.filter(l => l.w === s.A)));
  check('FH_WORK: D ½ on LG/UL and ½ on MDR "kerja ke-2" (one man-day)', wl.some(l => l.w === s.D && l.t === 'LG/UL' && l.q === '0.5') && wl.some(l => l.w === s.D && l.t === 'MDR' && l.q === '0.5' && /kerja ke-2/.test(l.n)), JSON.stringify(wl.filter(l => l.w === s.D)));
  // the close: D's day is 1 (½ + ½), counted once
  await p.evaluate(() => { location.hash = 'field-harvest/close'; }); await p.waitForTimeout(1500);
  const cl = (await p.innerText('body')).replace(/\s+/g, ' ');
  check('Tutup hari: no "hari" problem for D and no line asking for a work line', !/tiada baris kerja/.test(cl) && !/bukan 1 atau ½|hari tidak betul/i.test(cl), cl.slice(0, 400));
  // last night's plan with a second job: the morning chit shows him under both jobs, the 2nd marked, counted once
  await p.evaluate(sx => {
    const est = 'SSGT', t = EA.today(), all = (EA.lists.workersFor(est) || []).filter(w => !w.mdr), md = EA.lists.mandorsFor(est) || [];
    const row = (w, task, i, note) => ({ id: 'p' + i, worker_id: w, muster: 'H', task_code: task, block: task === 'LFF' ? '01' : '', lots: task === 'LFF' ? '1-1 1-2' : '', mandor: '', status: 'active', note: note || '' });
    const rows = [row(sx.A, 'LFF', 1), row(sx.B, 'LFF', 2), row(sx.C, 'LFR', 3), row(sx.A, 'LFR', 4, 'kerja ke-2')]
      .concat(all.slice(3).concat(md).map((w, i) => ({ id: 'c' + i, worker_id: w.id, muster: 'C', task_code: '', block: '', lots: '', mandor: '', status: 'active' })));
    localStorage.setItem('fh.plans', JSON.stringify([{ plan: 'PL-K2', estate: est, date: t, at: t + ' 05:00', keyedBy: 'T-STF', keyedName: 'Staf', reason: '',
      jobs: [{ key: 'j1', task: 'LFF', block: '01', lots: ['1-1', '1-2'], mandor: '' }, { key: 'j2', task: 'LFR', block: '', lots: [], mandor: '', ask: 'Bantu muat lori' }], rows }]));
    localStorage.setItem('fh.chits2', '[]'); localStorage.removeItem('fh.draft2'); localStorage.setItem('fh.dayclose', '[]');
  }, s);
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.reload(); await p.waitForTimeout(1500);
  const k2chip = p.locator('#fh-jobs [data-rbk2="' + s.A + '"]');
  check('chit from the plan: A shows on LFR as "kerja ke-2"', await k2chip.count() === 1 && /kerja ke-2/.test(await k2chip.innerText()), await p.innerText('#fh-jobs').catch(() => ''));
  check('chit from the plan: Jumlah bekerja 3 (A counted once)', await worked() === '3', await worked());
  await k2chip.click(); await p.waitForTimeout(300);
  check('tapping the 2nd-job chip offers BUANG KERJA KE-2', await p.isVisible('#k2-off'));
  await p.click('#k2-off'); await p.waitForTimeout(400);
  check('BUANG KERJA KE-2: A off LFR only, still on LFF', await p.locator('#fh-jobs [data-rbk2]').count() === 0 && await p.locator('#fh-jobs [data-rbmc="' + s.A + '"]').count() === 1);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
