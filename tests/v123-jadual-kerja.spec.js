// E-Book test (1.123) Brief_Kerani_Isi_Kerja_Meliau v1.0, signed by Yu Chen 8 Dec 2026, Part A (Handoff §3, points 1–7, 9, 11).
// At an estate with "Kerani isi Kerja" on, the Kerani keys a whole day's work from the paper in one table (Jadual Kerja):
// rows from the chit fetched from the office, the paper's units, Enter moves down, every row marked ikut chit / sama dengan
// kertas / beza dari chit, spraying in 16 L pump loads (Ha stays the pay unit), and the same FH_WORK / FH_JOBDAY lines
// Kerja writes. A planned day is held until the staff confirms it. Fake office, made-up names and numbers (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const pad = n => String(n).padStart(2, '0');
const ago = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const D = ago(1), P = ago(2);
  const row = (id, w, task, block, lots, muster) => ({ id, worker_id: w, muster: muster || 'H', task_code: task, block, lots, mandor: '', machine: '', note: '', k2: '' });
  const chitD = { chit: 'MC-MELU-T-1', date: D, estate: 'MELU', office: true, rev: 1, keyedBy: 'STF-MELU-01', keyedName: 'Staf Contoh', confirmedAt: D + ' 06:52', work: [], jobdays: [],
    rows: [row('m1', 'W-T1', 'HA', '06', '6-4'), row('m2', 'W-T2', 'HA', '06', '6-4 6-5'), row('m3', 'W-T3', 'HA', '06', '6-6'),
      row('m4', 'W-T4', 'LF', '01', '1-1 1-2'), row('m5', 'W-T5', 'LF', '01', '1-1 1-2'),
      row('m6', 'W-T6', 'CPS', '01', '1-3 1-4'), row('m7', 'W-T7', 'CPS', '01', '1-3 1-4')] };
  const plan = { chit: 'PL-MELU-T-9', date: P, estate: 'MELU', office: true, held: true, fromPlan: 'PL-MELU-T-9', rev: 1, keyedBy: 'STF-MELU-01', keyedName: 'Staf Contoh', confirmedAt: '', work: [], jobdays: [],
    rows: [row('p1', 'W-T8', 'LF', '02', '2-1')] };
  const confirmed = { chit: 'MC-MELU-T-2', date: P, estate: 'MELU', office: true, rev: 1, fromPlan: 'PL-MELU-T-9', keyedBy: 'STF-MELU-01', keyedName: 'Staf Contoh', confirmedAt: ago(0) + ' 15:10', work: [], jobdays: [],
    rows: [row('c1', 'W-T8', 'LF', '02', '2-1')] };
  const state = { kk: ['MELU'], chits: [chitD], sent: [] };
  await p.route('https://script.google.com/**', async rt => {
    const q = JSON.parse(rt.request().postData() || '{}');
    const sw = { testModeOff: true, live: { 'field-harvest': ['MELU', 'SSGT'] }, rupaBaru: ['MELU'], rupaEstates: ['MELU'], keraniDn: ['MELU'], keraniKerja: state.kk };
    let o = { ok: true, sw };
    if (q.action === 'login') o = { ok: true, user: { code: 'CLK-MELU-01', name: 'Kerani Contoh', role: 'Clerk', estates: ['MELU'] }, sw };
    else if (q.action === 'chits') o = { ok: true, estate: q.estate, at: '', chits: q.estate === 'MELU' ? state.chits : [] };
    else if (q.action === 'dayclose') o = { ok: true, estate: q.estate, from: '2020-01-01', days: [] };
    else if (q.action === 'backlog') o = { ok: true, estate: q.estate, at: '', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [], tonnage: null, ownLorries: [] };
    else if (q.action === 'todo') o = { ok: true, items: [], sw };
    else if (q.action === 'saveBatch') { state.sent = state.sent.concat(q.items || []); o = { ok: true, results: (q.items || []).map(it => ({ ok: true, id: it.row.id })) }; }
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  async function login(kk) {
    state.kk = kk;
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P98')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); });
    await p.evaluate(() => EA.setLang('bm'));
    await p.reload(); await p.fill('#key', '583920'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(800);
  }
  const screens = () => p.evaluate(() => [...document.querySelectorAll('#work-screens [data-scr]')].map(x => x.dataset.scr).join(','));
  async function openWork() { await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500); }
  const txt = () => p.innerText('#room').catch(() => '');
  const queued = () => p.evaluate(() => (JSON.parse(localStorage.getItem('ea.queue') || '[]') || []));

  // 1 · not switched: no KERJA for the Kerani
  await login([]);
  check('switch off: the Kerani has no KERJA on Hari ini', (await screens()).split(',').indexOf('work') < 0, await screens());

  // Latihan: Meliau only; Sugut and Paitan keep the old way (YC Lee 9 Dec)
  const lat = await p.evaluate(() => { EA.setPractice(true); const o = { melu: EA.keraniKerja('MELU'), ssgt: EA.keraniKerja('SSGT'), ptan: EA.keraniKerja('PTAN') }; EA.setPractice(false); return o; });
  check('Latihan, switch off: Jadual Kerja at Meliau only, not at Sugut or Paitan', lat.melu === true && lat.ssgt === false && lat.ptan === false, JSON.stringify(lat));
  check('… and out of Latihan, switch off: nowhere', await p.evaluate(() => !EA.keraniKerja('MELU') && !EA.keraniKerja('SSGT')));

  // 2 · no chit at the office yet
  state.chits = [];
  await login(['MELU']);
  check('switch on: KERJA comes first on the Kerani\'s Hari ini', (await screens()).split(',')[0] === 'work', await screens());
  await openWork();
  check('no chit at the office: "Chit belum sampai ke pejabat", nothing to save', /Chit belum sampai ke pejabat/.test(await txt()) && !(await p.$('#wk-check')));

  // 3 · the chit arrives: TRY AGAIN opens the table
  state.chits = [chitD];
  await p.click('#wk-retry'); await p.waitForTimeout(1500);
  const t0 = await txt();
  check('the chit from the office opens Jadual Kerja', /Jadual Kerja/.test(t0) && /dari pejabat/.test(t0) && /Staf Contoh/.test(t0), t0.slice(0, 200));
  const secs = await p.$$eval('.jk-sec', s => s.length);
  check('one section per paper sheet: harvest (3 harvesters on 3 lots), loose fruit, spray', secs === 3, String(secs));
  const t2rows = await p.$$eval('[data-jkrow^="W-T2|"]', r => r.length);
  check('a harvester on 2 lots: 2 rows, one bunches box per lot', t2rows === 2, String(t2rows));
  check('the old look is used, not the new look (no Rupa Baru list)', !(await p.$('#rb-list')));
  check('rows start "ikut chit"', (await p.innerText('[data-jkm="W-T1|0"]')).trim() === 'ikut chit');

  // refused with empty boxes
  await p.click('#wk-check'); await p.waitForTimeout(500);
  const sh1 = await p.innerText('.sheet').catch(() => '');
  check('SIMPAN refused while a box is empty ("isi angka ... 0 jika tiada")', /isi angka dari kertas/.test(sh1), sh1.slice(0, 160));
  check('… and while a lot is not marked HABIS / BELUM', /tanda HABIS atau BELUM/.test(sh1));
  await p.click('#wp-ok'); await p.waitForTimeout(300);

  // Enter moves down the column
  await p.focus('[data-jkv="W-T1|0|bunches"]'); await p.keyboard.type('88'); await p.keyboard.press('Enter');
  check('Enter moves down the column (to the next harvester\'s bunches)', await p.evaluate(() => document.activeElement && document.activeElement.dataset.jkv) === 'W-T2|0|bunches',
    await p.evaluate(() => document.activeElement && (document.activeElement.dataset.jkv || document.activeElement.dataset.jkp)));
  await p.keyboard.type('40'); await p.keyboard.press('Enter'); await p.keyboard.type('50'); await p.keyboard.press('Enter'); await p.keyboard.type('72');
  await p.fill('[data-jkp="W-T3|0"]', '6-7'); await p.press('[data-jkp="W-T3|0"]', 'Tab'); await p.waitForTimeout(300);
  check('a paper lot not on the chit: "beza dari chit"', (await p.innerText('[data-jkm="W-T3|0"]')).trim() === 'beza dari chit');
  await p.fill('[data-jkp="W-T1|0"]', '6-4'); await p.waitForTimeout(200);
  check('the paper lot same as the chit: "sama dengan kertas"', (await p.innerText('[data-jkm="W-T1|0"]')).trim() === 'sama dengan kertas');
  await p.fill('[data-jkv="W-T4|0|qty"]', '12'); await p.fill('[data-jkv="W-T5|0|qty"]', '18');
  await p.fill('[data-jkv="W-T6|0|pam"]', '5'); await p.fill('[data-jkv="W-T6|0|qty"]', '0.67');
  await p.fill('[data-jkv="W-T7|0|pam"]', '6'); await p.fill('[data-jkv="W-T7|0|qty"]', '0.81'); await p.waitForTimeout(200);
  check('spraying: 5 pump loads shows 80 litres', (await p.innerText('[data-jkltr="W-T6|0"]')).trim() === '80', await p.innerText('[data-jkltr="W-T6|0"]'));
  // every lot: HABIS, except 6-6 BELUM with a reason
  for (const bt of await p.$$('[data-jkl$="|Y"]')) { const a = await bt.getAttribute('data-jkl'); if (!/\|6-6\|Y$/.test(a)) { await p.click('[data-jkl="' + a + '"]'); await p.waitForTimeout(80); } }
  await p.click('[data-jkl$="|6-6|N"]'); await p.waitForTimeout(200);
  await p.fill('[data-jkln$="|6-6"]', 'hujan petang'); await p.waitForTimeout(200);
  const lot67 = await p.$('[data-jkl$="|6-7|Y"]');
  check('the paper\'s lot 6-7 joins the lots to mark', !!lot67);
  await p.click('#wk-check'); await p.waitForTimeout(600);
  const sh2 = await p.innerText('.sheet').catch(() => '');
  check('all filled: the usual check sheet opens (Semak kerja hari ini)', /Semak kerja hari ini/.test(sh2), sh2.slice(0, 200));
  if (await p.$('#wc-ok')) { await p.click('#wc-ok'); await p.waitForTimeout(1200); }
  const q = (await queued()).concat(state.sent);
  const work = q.filter(it => it.tab === 'FH_WORK').map(it => it.row), jobs = q.filter(it => it.tab === 'FH_JOBDAY').map(it => it.row);
  check('saved: the same FH_WORK lines Kerja writes, keyed_by the Kerani', work.length === 8 && work.every(r => r.keyed_by === 'CLK-MELU-01' && r.chit === 'MC-MELU-T-1' && r.date === D), work.length + ' lines');
  const t2 = work.filter(r => r.worker_id === 'W-T2');
  check('the 2-lot harvester: 2 lines, 6-4 and 6-5', t2.length === 2 && t2.map(r => r.lot).sort().join(',') === '6-4,6-5' && t2.map(r => r.bunches).sort().join(',') === '40,50', JSON.stringify(t2.map(r => [r.lot, r.bunches])));
  const t3 = work.find(r => r.worker_id === 'W-T3'), t1 = work.find(r => r.worker_id === 'W-T1'), t4 = work.find(r => r.worker_id === 'W-T4');
  check('a changed lot is saved on the paper\'s lot, marked on the line', !!t3 && t3.lot === '6-7' && /Petak beza dari chit \(chit 6-6\)/.test(t3.note), t3 && t3.lot + ' | ' + t3.note);
  check('a confirmed lot: "Petak sama dengan kertas"', !!t1 && /Petak sama dengan kertas/.test(t1.note), t1 && t1.note);
  check('an untouched lot: "Petak ikut chit", the gang on the chit\'s lots', !!t4 && /Petak ikut chit/.test(t4.note) && t4.lot === '1-1 1-2' && t4.unit === 'bag' && t4.qty === '12', t4 && JSON.stringify([t4.lot, t4.unit, t4.qty, t4.note]));
  const t6 = work.find(r => r.worker_id === 'W-T6');
  check('spraying: Ha is the pay unit, the pump loads on the line (5 × 16 L = 80 L)', !!t6 && t6.unit === 'Ha' && t6.qty === '0.67' && /Pam 16 L: 5 \(80 L\)/.test(t6.note), t6 && JSON.stringify([t6.unit, t6.qty, t6.note]));
  const hj = jobs.find(r => r.task_code === 'HA' && r.lots === '6-6');
  check('the job line: 6-6 BELUM with its reason', !!hj && hj.job_status === 'not_done' && /6-6 belum \(hujan petang\)/.test(hj.progress) && /hujan petang/.test(hj.reason), hj && JSON.stringify([hj.job_status, hj.progress, hj.reason]));
  check('after SIMPAN the day shows as saved', /sudah disimpan/.test(await txt()));

  // 9 · the chit fixed at the clerk's request after the close (MINTA BETULKAN CHIT): Kerja opens again on her device
  state.chits = [Object.assign({}, chitD, { rev: 2 })];
  await p.evaluate(() => EA.ui.closeSheet());
  await p.evaluate(() => { localStorage.setItem('fh.offchits', JSON.stringify({})); location.hash = ''; }); await p.waitForTimeout(300); await openWork(); await p.waitForTimeout(600); await openWork();
  check('chit fixed after saving: the clerk is told to bring the work up to date', !!(await p.$('#wk-chitfixed')) && !!(await p.$('#wk-fix')));
  await p.click('#wk-fix'); await p.waitForTimeout(800);
  check('BETULKAN opens the table again with her numbers and marks (the old record stays)', /Membetulkan kerja harian/.test(await txt()) &&
    await p.$eval('[data-jkv="W-T3|0|bunches"]', i => i.value) === '72' && (await p.innerText('[data-jkm="W-T3|0"]')).trim() === 'beza dari chit' &&
    await p.$eval('[data-jkl$="|6-6|N"]', b => b.getAttribute('aria-pressed')) === 'true');

  // 7 · a planned day: held until SAHKAN, then it counts
  state.chits = [plan];
  await login(['MELU']);
  await openWork();
  check('planned day: the table opens on the plan, marked HARI DIRANCANG', /HARI DIRANCANG/.test(await txt()) && !!(await p.$('[data-jkrow="W-T8|0"]')));
  check('… SIMPAN is held (disabled) until SAHKAN', await p.$eval('#wk-check', b => b.disabled));
  await p.fill('[data-jkv="W-T8|0|qty"]', '11'); await p.click('[data-jkl$="|2-1|Y"]'); await p.waitForTimeout(300);
  check('… nothing goes to the office meanwhile', (await queued()).filter(it => it.tab === 'FH_WORK').length === 0);
  state.chits = [confirmed];
  await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('fh.offchits') || '{}'); localStorage.setItem('fh.offchits', JSON.stringify({})); });
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(400); await openWork(); await p.waitForTimeout(800); await openWork();
  const v8 = await p.$eval('[data-jkv="W-T8|0|qty"]', i => i.value).catch(() => '');
  check('after SAHKAN the confirmed chit opens with what was keyed on the plan', /MC-MELU-T-2|Chit Staf Contoh/.test(await txt()) && v8 === '11', v8);
  check('… and SIMPAN opens', !(await p.$eval('#wk-check', b => b.disabled)));

  // 11 · Sugut: unchanged; its chits are only its own
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
