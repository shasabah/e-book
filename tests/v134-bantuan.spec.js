// E-Book test (1.134) Brief_Kenapa_Tak_Boleh_Kunci v1.1, B + C, signed by YC Lee 17 Dec 2026 7:22 am ("Sign b plus c"), §6A cases
// added 7:26 am. B: the reason card shows by itself (reason, who acts, one button; "Bukan ini masalah saya"). C: a round ? at
// the top opens the answer book (questions for his position, search), TANYA SOALAN LAIN and Soalan saya. A refused record is
// never lost: KUNCI SEMULA. Behind Ciri baru "bantuan" (Latihan first). Fake office, made-up names and numbers (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const pad = n => String(n).padStart(2, '0');
const ago = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const PORT = process.env.EB_PORT || '8765';
(async () => {
  const b = await chromium.launch();
  const state = { role: 'Clerk', chits: [], reports: [], sent: [] };
  async function page(flag) {
    const p = await b.newPage({ viewport: { width: 1100, height: 900 } });
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    if (flag) await p.addInitScript(() => { window.EA_TEST_BARU_bantuan = 1; });
    await p.route('https://script.google.com/**', async rt => {
      const q = JSON.parse(rt.request().postData() || '{}');
      const sw = { live: { 'field-harvest': ['MELU', 'SSGT'] }, rupaBaru: ['MELU'], rupaEstates: ['MELU'], keraniDn: ['MELU'], keraniKerja: ['MELU'] };
      let o = { ok: true, sw };
      if (q.action === 'login') o = { ok: true, user: state.role === 'Clerk' ? { code: 'CLK-MELU-01', name: 'Kerani Contoh', role: 'Clerk', estates: ['MELU'] } : { code: 'STF-MELU-01', name: 'Staf Contoh', role: 'Staff', estates: ['MELU'] }, sw };
      else if (q.action === 'chits') o = { ok: true, estate: q.estate, at: '', chits: q.estate === 'MELU' ? state.chits : [] };
      else if (q.action === 'dayclose') o = { ok: true, estate: q.estate, from: '2020-01-01', days: [] };
      else if (q.action === 'backlog') o = { ok: true, estate: q.estate, at: '', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [], tonnage: null, ownLorries: [] };
      else if (q.action === 'todo') o = { ok: true, items: [], sw };
      else if (q.action === 'myReports') o = { ok: true, reports: state.reports };
      else if (q.action === 'saveBatch') { state.sent = state.sent.concat(q.items || []); o = { ok: true, results: (q.items || []).map(it => ({ ok: true, id: it.row.id })) }; }
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    });
    return p;
  }
  async function login(p, role, extra) {
    state.role = role;
    await p.goto('http://localhost:' + PORT + '/index.html');
    await p.evaluate(x => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P94')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec'));
      Object.keys(x || {}).forEach(k => localStorage.setItem(k, JSON.stringify(x[k]))); }, extra);
    await p.evaluate(() => EA.setLang('bm'));
    await p.reload(); await p.fill('#key', '583920'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1000);
  }
  const D = ago(1);
  const row = (id, w, task, block, lots) => ({ id, worker_id: w, muster: 'H', task_code: task, block, lots, mandor: '', machine: '', note: '', k2: '' });
  const chitD = { chit: 'MC-MELU-B-1', date: D, estate: 'MELU', office: true, rev: 1, keyedBy: 'STF-MELU-01', keyedName: 'Staf Contoh', confirmedAt: D + ' 06:52', work: [], jobdays: [],
    rows: [row('m1', 'W-MELU-001', 'HA', '06', '6-4'), row('m2', 'W-MELU-002', 'HA', '06', '6-4')] };
  state.chits = [chitD];

  // ---- off (not Latihan, not asked for): nothing new ----
  let p = await page(false);
  await login(p, 'Clerk');
  check('Bantuan off: no ? at the top, no card', !(await p.$('#help-btn')) && await p.$eval('#bt-global', x => x.hidden));
  await p.close();

  // ---- C · the ? and the answer book (Kerani at Meliau, where the clerk keys the work) ----
  p = await page(true);
  await login(p, 'Clerk');
  check('C: a round ? beside the name', !!(await p.$('#top #help-btn')) && (await p.innerText('#help-btn')).trim() === '?');
  await p.click('#help-btn'); await p.waitForTimeout(400);
  const book = await p.innerText('.sheet');
  check('C: the answer book for the Kerani: her questions (bunches, loose fruit, the chit not at the office)', /Bantuan · Soalan & Jawapan/.test(book) && /Penuai tiada jumlah tandan/.test(book) && /Buah gugur belum ditimbang/.test(book) && /Chit belum sampai ke pejabat/.test(book), book.slice(0, 400));
  check('C: … not the staff\'s questions (TUTUP HARI)', !/TUTUP HARI tidak boleh ditekan/.test(book));
  await p.fill('#bt-find', 'trailer'); await p.waitForTimeout(200);
  const one = await p.$$eval('#bt-list .bt-q', xs => xs.map(x => ({ q: x.querySelector('summary').innerText, n: x.querySelectorAll('li').length, open: x.open })));
  check('C: search "trailer" finds "Buah belum diangkat (trailer rosak)", open, 5 steps', one.length === 1 && /trailer rosak/.test(one[0].q) && one[0].n === 5 && one[0].open, JSON.stringify(one));
  await p.fill('#bt-find', 'zzzz'); await p.waitForTimeout(200);
  check('C: nothing found: says so and points to TANYA SOALAN LAIN', /Tekan TANYA SOALAN LAIN/.test(await p.innerText('#bt-list')));
  await p.click('#bt-ask'); await p.waitForTimeout(300);
  await p.fill('#bt-q', 'Kenapa lori semalam tiada dalam senarai?'); await p.click('#bt-qsend'); await p.waitForTimeout(600);
  const q1 = (await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]'))).concat(state.sent).filter(x => x.tab === 'APP_ERROR').map(x => x.row);
  check('C: TANYA SOALAN LAIN is a record like any other (APP_ERROR, where "tanya: …", the screen added)', q1.length === 1 && /^tanya: /.test(q1[0].where) && /lori semalam/.test(q1[0].message), JSON.stringify(q1.map(r => r.where + ' | ' + r.message)));
  state.reports = [{ id: q1[0] ? q1[0].id : 'x', kind: 'tanya', at: D + ' 09:00', where: 'Senarai', message: 'Kenapa lori semalam tiada dalam senarai?', state: 'answered', answer: '1. Buka RAMP & LORI. 2. Pilih semalam.' }];
  await p.click('#help-btn'); await p.waitForTimeout(800);
  const mine = await p.innerText('#bt-mine');
  check('C: Soalan saya shows the question with its answer (DIJAWAB)', /Soalan saya/.test(mine) && /lori semalam/.test(mine) && /Buka RAMP & LORI/.test(mine) && /DIJAWAB/.test(mine), mine);
  await p.evaluate(() => EA.ui.closeSheet());

  // ---- §6A case 2 · a harvester with no bunch count at save ----
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1600);
  await p.selectOption('[data-jks="W-MELU-001|0"]', '6-4'); await p.waitForTimeout(200); await p.fill('[data-jkv="W-MELU-001|0|bunches"]', '120');
  await p.selectOption('[data-jks="W-MELU-002|0"]', '6-4'); await p.waitForTimeout(200);
  await p.fill('[data-jkpt="0"]', '120'); await p.waitForTimeout(200);
  if (await p.$('[data-jkall="0"]')) await p.click('[data-jkall="0"]'); else for (const x of await p.$$('[data-jkl^="0|"][data-jkl$="|Y"]')) await x.click();
  await p.waitForTimeout(200);
  await p.click('#wk-check'); await p.waitForTimeout(500);
  const card2 = await p.innerText('.sheet [data-bt="nobunch"]').catch(() => '');
  check('case 2: SIMPAN with a harvester\'s bunches empty: the card names him, "Jangan isi 0", who acts: Kerani with the mandor\'s count', /Pekerja Contoh 2 belum ada jumlah tandan\. Minta jumlah dari mandor\. Jangan isi 0\./.test(card2) && /Kerani, dengan jumlah dari mandor/.test(card2), card2);
  await p.click('.sheet [data-btgo="nobunch"]'); await p.waitForTimeout(400);
  const foc = await p.evaluate(() => document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.jkv : '');
  check('case 2: the button goes to his row (his bunches box has the focus)', foc === 'W-MELU-002|0|bunches', foc);
  const w2 = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').filter(x => x.tab === 'FH_WORK').length);
  check('case 2: nothing is saved', w2 === 0, String(w2));

  // ---- B · a refused record is never lost: KUNCI SEMULA ----
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(400);
  await p.evaluate(d => {
    const r = { id: 'FH-MELU-P94-000099-zz', date: d, estate: 'MELU', company: 'SPLT', keyed_by: 'CLK-MELU-01', keyed_at: d + ' 08:00', phone: 'P94', status: 'active', replaces: '', worker_id: 'W-MELU-001', task_code: 'HA', bunches: '120' };
    localStorage.setItem('ea.refused', JSON.stringify([{ id: r.id, tab: 'FH_WORK', trip: '', date: d, error: 'day_closed', at: Date.now(), pr: 0, estate: 'MELU', row: r }]));
    window.dispatchEvent(new Event('online')); document.dispatchEvent(new CustomEvent('ea:sync'));
  }, D);
  await p.waitForTimeout(500);
  const g1 = await p.innerText('#bt-global').catch(() => '');
  check('B: the day is open again: "1 rekod boleh dikunci semula", who acts: you, KUNCI SEMULA', /1 rekod boleh dikunci semula/.test(g1) && /Anda sendiri/.test(g1) && /KUNCI SEMULA/.test(g1) && /Bukan ini masalah saya/.test(g1), g1);
  await p.click('#bt-global [data-btgo="again"]'); await p.waitForTimeout(600);
  const back = (await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]'))).concat(state.sent).map(x => x.row.id);
  const sent = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.refused') || '[]')[0].again);
  check('B: KUNCI SEMULA puts the same record back (same id, nothing typed again), and the card goes', back.indexOf('FH-MELU-P94-000099-zz') >= 0 && !!sent && !/dikunci semula/.test(await p.innerText('#bt-global').catch(() => '')), JSON.stringify(back));
  // the day is still closed: the card says so and who acts
  await p.evaluate(d => {
    localStorage.setItem('ea.refused', JSON.stringify([{ id: 'X2', tab: 'FH_WORK', date: d, error: 'day_closed', at: Date.now(), estate: 'MELU', row: { id: 'X2', date: d, estate: 'MELU' } }]));
    localStorage.setItem('fh.dayclose', JSON.stringify([{ estate: 'MELU', date: d, closedAt: '18:00', status: 'closed' }]));
    document.dispatchEvent(new CustomEvent('ea:sync'));
  }, D);
  await p.waitForTimeout(500);
  const g2 = await p.innerText('#bt-global').catch(() => '');
  check('B: the day still closed: "Hari sudah ditutup: 1 rekod tidak masuk", who acts: Kerani, MINTA KERANI BUKA', /Hari sudah ditutup: 1 rekod tidak masuk/.test(g2) && /Kerani/.test(g2) && /MINTA KERANI BUKA/.test(g2), g2);
  await p.click('#bt-global [data-btgo="closed"]'); await p.waitForTimeout(400);
  check('B: … the button opens the answer "Hari sudah ditutup, mahu betulkan"', !!(await p.$('.sheet [data-btq="ditutup"][open]')));
  await p.evaluate(() => EA.ui.closeSheet());
  check('no page errors (Kerani)', p.errs.length === 0, p.errs.join(' | '));
  await p.close();

  // ---- §6A case 1 · the staff opens the clerk's Kerja ----
  p = await page(true);
  const old = { chit: 'MC-OLD-2', date: ago(2), estate: 'MELU', rev: 1, confirmedAt: '06:10', chitRowId: 'rc', alerts: [], rain_mm: '0', rain_time: '', checker: 'Ujian', jobs: [{ key: 'j1', task: 'HA', block: '06', lots: ['6-4'], mandor: '' }],
    rows: [Object.assign({ status: 'active' }, row('r1', 'W-MELU-001', 'HA', '06', '6-4'))] };
  await login(p, 'Staff', { 'fh.chits2': [old], 'fh.workchit': 'MC-OLD-2' });
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  const c1 = await p.innerText('[data-bt="kkstaff"]').catch(() => '');
  check('case 1: Staff at an estate where the clerk keys the work: "Kerja ini dikunci oleh kerani. Untuk chit hari ini, tekan CHIT." who acts: Kerani', /Kerja ini dikunci oleh kerani\. Untuk chit hari ini, tekan CHIT\./.test(c1) && /Siapa bertindak: Kerani/.test(c1), c1);
  check('case 1: … and no "dibetulkan atas permintaan kerani" band', !(await p.$('#wk-fixband')));
  await p.click('[data-btgo="kkstaff"]'); await p.waitForTimeout(800);
  check('case 1: CHIT HARI INI lands on today\'s morning chit', await p.evaluate(() => location.hash) === '#field-harvest');
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1200);
  await p.click('[data-btalt="kkstaff"]'); await p.waitForTimeout(800);
  check('case 1: KERANI CUTI · ISI SENDIRI opens the form (today only)', !(await p.$('[data-bt="kkstaff"]')) && await p.evaluate(() => JSON.parse(localStorage.getItem('fh.selfkey') || '""')) === await p.evaluate(() => EA.today()));
  check('no page errors (Staf)', p.errs.length === 0, p.errs.join(' | '));
  await b.close();
})();
