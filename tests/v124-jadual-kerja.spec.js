// E-Book test (1.124) Brief_Jadual_Kerja_Meliau_Tambahan_1 v1.0, signed by Yu Chen 10 Dec 2026 (adds to Brief_Kerani_Isi_Kerja
// _Meliau v1.0). The Kerani's table, format redone: ONE ROW PER WORKER; a harvester's lot is picked from a drop-down (required,
// the chit's lots first, a lot someone has is ticked and can be shared), a second lot behind "+"; loose fruit in bags and kg
// (kg is the unit at Meliau); spraying keyed in palms and gallons, Ha worked out from the lot's map figures, 12–15 palms a
// gallon; manuring Ha shared evenly or individual; the paper's total checked; HABIS semua. The same FH_WORK / FH_JOBDAY lines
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
    rows: [row('m1', 'W-T1', 'HA', '06', '6-1 6-2 6-4 6-5'), row('m2', 'W-T2', 'HA', '06', '6-1 6-2 6-4 6-5'), row('m3', 'W-T3', 'HA', '06', '6-1 6-2 6-4 6-5'),
      row('m4', 'W-T4', 'LF', '01', '1-1 1-2'), row('m5', 'W-T5', 'LF', '01', '1-1 1-2'),
      row('m6', 'W-T6', 'CPS', '01', '1-3'),
      row('m7', 'W-T7', 'MAN', '05', '5-1 5-2'), row('m8', 'W-T9', 'MAN', '05', '5-1 5-2')] };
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
  check('one section per paper sheet: harvest, loose fruit, spray, manuring', await p.$$eval('.jk-sec', s => s.length) === 4);
  const hrows = await p.$$eval('[data-jksheet="0"] [data-jkrow]', r => r.length);
  check('3 harvesters on a chit with 4 lots: 3 rows, not 12', hrows === 3, String(hrows));
  check('a harvester\'s lot starts empty: it is picked from the paper, never guessed', await p.$eval('[data-jks="W-T1|0"]', s => s.value) === '');
  check('no lot is listed to mark until one is picked', (await p.$$('[data-jklots="0"] [data-jkl]')).length === 0);
  const opts = await p.$$eval('[data-jks="W-T1|0"] optgroup', g => g.map(x => x.label + ':' + x.children.length));
  check('the drop-down: the chit\'s lots first, then the other lots of the block', /Petak chit:4/.test(opts[0]) && /Petak lain blok 06:\d+/.test(opts[1] || ''), opts.join(' | '));

  // refused with nothing keyed
  await p.click('#wk-check'); await p.waitForTimeout(500);
  const sh1 = await p.innerText('.sheet').catch(() => '');
  check('SIMPAN refused: a harvester with no lot ("pilih lot")', /Tuai Blk 06: pilih lot untuk/.test(sh1) || /pilih lot untuk/.test(sh1), sh1.slice(0, 200));
  check('… an empty box ("isi angka … 0 jika tiada")', /isi angka dari kertas/.test(sh1));
  check('… the paper\'s total not keyed', /isi jumlah di kaki kertas/.test(sh1));
  check('… a lot not marked HABIS / BELUM', /tanda HABIS atau BELUM/.test(sh1));
  await p.click('#wp-ok'); await p.waitForTimeout(300);

  // harvest: pick lots, Enter moves down, a shared lot, a second lot, a lot not on the chit
  await p.selectOption('[data-jks="W-T1|0"]', '6-4'); await p.waitForTimeout(300);
  check('after picking the lot the cursor is in that row\'s bunches box', await p.evaluate(() => document.activeElement && document.activeElement.dataset.jkv) === 'W-T1|0|bunches');
  await p.keyboard.type('88'); await p.keyboard.press('Enter');
  check('Enter moves down the column (to the next harvester\'s bunches)', await p.evaluate(() => document.activeElement && document.activeElement.dataset.jkv) === 'W-T2|0|bunches');
  await p.keyboard.type('40');
  const lab = await p.$$eval('[data-jks="W-T2|0"] option', o => o.map(x => x.textContent).find(x => /^6-4/.test(x)));
  check('a lot someone already has is ticked with the name, and can still be picked', /✓/.test(lab || ''), lab);
  await p.selectOption('[data-jks="W-T2|0"]', '6-4'); await p.waitForTimeout(300);
  check('a shared lot is shown as shared on both rows', await p.$eval('[data-jks="W-T1|0"]', s => s.classList.contains('jk-shared')) && await p.$eval('[data-jks="W-T2|0"]', s => s.classList.contains('jk-shared')));
  check('the second lot is behind "+ lot ke-2"', !(await p.$('[data-jks="W-T2|1"]')) && !!(await p.$('[data-jkadd="W-T2"]')));
  await p.click('[data-jkadd="W-T2"]'); await p.waitForTimeout(300);
  await p.selectOption('[data-jks="W-T2|1"]', '6-5'); await p.waitForTimeout(300);
  await p.fill('[data-jkv="W-T2|1|bunches"]', '50');
  await p.selectOption('[data-jks="W-T3|0"]', '6-7'); await p.waitForTimeout(300);
  await p.fill('[data-jkv="W-T3|0|bunches"]', '999'); await p.press('[data-jkv="W-T3|0|bunches"]', 'Tab'); await p.waitForTimeout(300);
  check('bunches too many for the lot\'s palms: a warning on the lot', /terlalu banyak untuk 208 pokok/.test(await p.innerText('[data-jklots="0"]')), await p.innerText('[data-jklots="0"]'));
  await p.fill('[data-jkv="W-T3|0|bunches"]', '130'); await p.press('[data-jkv="W-T3|0|bunches"]', 'Tab'); await p.waitForTimeout(300);
  const lotsNow = await p.$$eval('[data-jklots="0"] [data-jkl$="|Y"]', b => b.map(x => x.dataset.jkl.split('|')[1]).join(','));
  check('only the lots picked are listed to mark (6-4, 6-5, 6-7; not 6-1, 6-2), each with its Ha', lotsNow === '6-4,6-5,6-7' && /1\.87 Ha/.test(await p.innerText('[data-jklots="0"]')), lotsNow);
  await p.fill('[data-jkpt="0"]', '300'); await p.waitForTimeout(200);
  check('the paper\'s total different from the rows: "beza 8"', /beza 8/.test(await p.innerText('[data-jkpc="0"]')), await p.innerText('[data-jkpc="0"]'));
  await p.click('[data-jkall="0"]'); await p.waitForTimeout(300);
  check('HABIS semua marks every picked lot', await p.$$eval('[data-jklots="0"] [data-jkl$="|Y"]', b => b.every(x => x.getAttribute('aria-pressed') === 'true')));
  await p.click('[data-jkl="0|6-5|N"]'); await p.waitForTimeout(200); await p.fill('[data-jkln="0|6-5"]', 'hujan petang'); await p.waitForTimeout(200);

  // loose fruit: bags and kg
  await p.fill('[data-jkv="W-T4|0|bags"]', '12'); await p.fill('[data-jkv="W-T4|0|qty"]', '305');
  await p.fill('[data-jkv="W-T5|0|bags"]', '18'); await p.fill('[data-jkv="W-T5|0|qty"]', '900'); await p.waitForTimeout(200);
  check('loose fruit: kg per bag worked out (25.4), an odd one flagged (50.0)', (await p.innerText('[data-jkkb="W-T4"]')).trim() === '25.4' && /50\.0 kg\/guni/.test(await p.innerText('[data-jkf="W-T5"]')), await p.innerText('[data-jkf="W-T5"]'));
  await p.fill('[data-jkv="W-T5|0|qty"]', '478'); await p.fill('[data-jkpt="1"]', '783'); await p.click('[data-jkall="1"]'); await p.waitForTimeout(200);

  // spraying: palms and gallons; the app works out the Ha from the lot (1-3: 155 palms, 1.38 Ha)
  check('a spray gang on one chit lot: the lot is filled in', await p.$eval('[data-jks="W-T6|0"]', s => s.value) === '1-3');
  await p.fill('[data-jkv="W-T6|0|palms"]', '75'); await p.fill('[data-jkg$="|W-T6"]', '3'); await p.waitForTimeout(200);
  check('75 palms on lot 1-3 = 0.67 Ha', (await p.innerText('[data-jkha="W-T6"]')).trim() === '0.67', await p.innerText('[data-jkha="W-T6"]'));
  check('75 palms with 3 gallons (25.0 a gallon) is flagged: usual 12–15', /25\.0 pokok\/gelen/.test(await p.innerText('[data-jkf="W-T6"]')), await p.innerText('[data-jkf="W-T6"]'));
  await p.fill('[data-jkg$="|W-T6"]', '5'); await p.waitForTimeout(200);
  check('… with 5 gallons (15.0) it is not', !/pokok\/gelen/.test(await p.innerText('[data-jkf="W-T6"]')) && (await p.innerText('[data-jkpg="W-T6"]')).trim() === '15.0');
  await p.fill('[data-jkpt="2"]', '75'); await p.click('[data-jkl="2|1-3|Y"]'); await p.waitForTimeout(200);

  // manuring: Ha shared evenly (the starting choice) or individual
  check('manuring starts on Kongsi sama rata: no Ha box', await p.$eval('[data-jkmode$="|share"]', b => b.getAttribute('aria-pressed')) === 'true' && !(await p.$('[data-jkv="W-T7|0|qty"]')));
  await p.click('[data-jkmode$="|own"]'); await p.waitForTimeout(300);
  check('Angka sendiri: a Ha box for each man', !!(await p.$('[data-jkv="W-T7|0|qty"]')) && !!(await p.$('[data-jkv="W-T9|0|qty"]')));
  await p.click('[data-jkmode$="|share"]'); await p.waitForTimeout(300);
  await p.fill('[data-dose]', '1.5'); await p.fill('[data-jkb$="|W-T7"]', '23'); await p.fill('[data-jkb$="|W-T9"]', '21'); await p.fill('[data-jkpt="3"]', '44');
  await p.click('[data-jkl="3|5-1|Y"]'); await p.waitForTimeout(200); await p.click('[data-jkl="3|5-2|N"]'); await p.waitForTimeout(200); await p.fill('[data-jkln="3|5-2"]', 'baja habis'); await p.waitForTimeout(200);
  check('Kongsi sama rata: the finished lot\'s 2.56 Ha shared between the 2 men (1.28 each)', (await p.innerText('[data-jkha="W-T7"]')).trim() === '1.28' && (await p.innerText('[data-jkha="W-T9"]')).trim() === '1.28', await p.innerText('[data-jkha="W-T7"]'));

  // the paper's total still wrong for harvest: refused; then right: saved
  await p.click('#wk-check'); await p.waitForTimeout(500);
  const sh2 = await p.innerText('.sheet').catch(() => '');
  check('SIMPAN refused while the rows do not add up to the paper', /jumlah baris 308 tandan tidak sama dengan kertas 300/.test(sh2), sh2.slice(0, 200));
  await p.click('#wp-ok'); await p.waitForTimeout(300);
  await p.fill('[data-jkpt="0"]', '308'); await p.waitForTimeout(200);
  await p.click('#wk-check'); await p.waitForTimeout(600);
  const sh3 = await p.innerText('.sheet').catch(() => '');
  check('all filled: the usual check sheet opens (Semak kerja hari ini)', /Semak kerja hari ini/.test(sh3), sh3.slice(0, 300));
  if (await p.$('#wc-ok')) { await p.click('#wc-ok'); await p.waitForTimeout(1200); }
  const q = (await queued()).concat(state.sent);
  const work = q.filter(it => it.tab === 'FH_WORK').map(it => it.row), jobs = q.filter(it => it.tab === 'FH_JOBDAY').map(it => it.row);
  check('saved: the same FH_WORK lines Kerja writes, keyed_by the Kerani', work.length === 11 && work.every(r => r.keyed_by === 'CLK-MELU-01' && r.chit === 'MC-MELU-T-1' && r.date === D), work.length + ' lines');
  const ha = work.filter(r => r.task_code === 'HA').map(r => r.worker_id + ':' + r.lot + ':' + r.bunches).sort().join(' ');
  check('harvest: one line per man per lot, on the lot picked (a shared lot: a line each)', ha === 'W-T1:6-4:88 W-T2:6-4:40 W-T2:6-5:50 W-T3:6-7:130', ha);
  const t4 = work.find(r => r.worker_id === 'W-T4');
  check('loose fruit: kg is the quantity and the unit, the bags beside it', !!t4 && t4.unit === 'kg' && t4.qty === '305' && t4.bags === '12', t4 && JSON.stringify([t4.unit, t4.qty, t4.bags, t4.lot]));
  const t6 = work.find(r => r.worker_id === 'W-T6');
  check('spraying: Ha is the pay unit (0.67), palms and gallons on the line', !!t6 && t6.unit === 'Ha' && t6.qty === '0.67' && t6.lot === '1-3' && /Pokok 75 · Gelen 5 · 15\.0 pokok\/gelen/.test(t6.note), t6 && JSON.stringify([t6.unit, t6.qty, t6.lot, t6.note]));
  const t7 = work.filter(r => r.worker_id === 'W-T7');
  check('manuring shared: each man 1.28 Ha on the finished lot and his own bags', t7.some(r => r.lot === '5-1' && r.qty === '1.28' && r.unit === 'Ha') && t7.some(r => r.bags === '23'), JSON.stringify(t7.map(r => [r.lot, r.qty, r.bags])));
  const hj = jobs.find(r => r.task_code === 'HA');
  check('the job line: each picked lot HABIS or BELUM with its reason', !!hj && hj.job_status === 'not_done' && /6-4 siap, 6-5 belum \(hujan petang\), 6-7 siap/.test(hj.progress), hj && JSON.stringify([hj.job_status, hj.progress, hj.reason]));
  const cj = jobs.find(r => r.task_code === 'CPS');
  check('the spray job line: done, 0.67 Ha, lot 1-3 siap', !!cj && cj.job_status === 'done' && cj.qty === '0.67' && /1-3 siap/.test(cj.progress), cj && JSON.stringify([cj.job_status, cj.qty, cj.progress]));
  check('after SIMPAN the day shows as saved', /sudah disimpan/.test(await txt()));

  // the chit fixed after the close (MINTA BETULKAN CHIT): Kerja opens again on her device with her numbers
  state.chits = [Object.assign({}, chitD, { rev: 2 })];
  await p.evaluate(() => EA.ui.closeSheet());
  await p.evaluate(() => { localStorage.setItem('fh.offchits', JSON.stringify({})); location.hash = ''; }); await p.waitForTimeout(300); await openWork(); await p.waitForTimeout(600); await openWork();
  check('chit fixed after saving: the clerk is told to bring the work up to date', !!(await p.$('#wk-chitfixed')) && !!(await p.$('#wk-fix')));
  await p.click('#wk-fix'); await p.waitForTimeout(800);
  check('BETULKAN opens the table again with her lots, numbers and marks (the old record stays)', /Membetulkan kerja harian/.test(await txt()) &&
    await p.$eval('[data-jks="W-T3|0"]', s => s.value) === '6-7' && await p.$eval('[data-jkv="W-T3|0|bunches"]', i => i.value) === '130' &&
    await p.$eval('[data-jkv="W-T2|1|bunches"]', i => i.value) === '50' && await p.$eval('[data-jkl="0|6-5|N"]', b => b.getAttribute('aria-pressed')) === 'true' &&
    await p.$eval('[data-jkg$="|W-T6"]', i => i.value) === '5' && await p.$eval('[data-jkpt="0"]', i => i.value) === '308');

  // a planned day: held until SAHKAN, then it counts
  state.chits = [plan];
  await login(['MELU']);
  await openWork();
  check('planned day: the table opens on the plan, marked HARI DIRANCANG', /HARI DIRANCANG/.test(await txt()) && !!(await p.$('[data-jkrow="W-T8"]')));
  check('… SIMPAN is held (disabled) until SAHKAN', await p.$eval('#wk-check', b => b.disabled));
  await p.fill('[data-jkv="W-T8|0|bags"]', '4'); await p.fill('[data-jkv="W-T8|0|qty"]', '100'); await p.fill('[data-jkpt="0"]', '100'); await p.click('[data-jkl="0|2-1|Y"]'); await p.waitForTimeout(300);
  check('… nothing goes to the office meanwhile', (await queued()).filter(it => it.tab === 'FH_WORK').length === 0);
  state.chits = [confirmed];
  await p.evaluate(() => { localStorage.setItem('fh.offchits', JSON.stringify({})); });
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(400); await openWork(); await p.waitForTimeout(800); await openWork();
  const v8 = await p.$eval('[data-jkv="W-T8|0|qty"]', i => i.value).catch(() => '');
  check('after SAHKAN the confirmed chit opens with what was keyed on the plan', v8 === '100' && await p.$eval('[data-jkpt="0"]', i => i.value) === '100', v8);
  check('… and SIMPAN opens', !(await p.$eval('#wk-check', b => b.disabled)));

  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
