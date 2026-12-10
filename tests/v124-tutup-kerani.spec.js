// E-Book test (1.124, from 1.123; lot checks per Brief_Jadual_Kerja_Meliau_Tambahan_1, Yu Chen 10 Dec 2026) Brief_Kerani_Isi_Kerja_Meliau v1.0, Part A (Handoff §3 point 8, A10/A11). The day's work keyed on the
// Kerani's device reaches the staff's Tutup hari from the office: "Kerja dikunci oleh …", what needs a look first (under 115
// bunches, lots BELUM, rows beza dari chit, rows ikut chit, work not on the chit), and the work checks read it as the
// staff's own. Not switched: the close reads only the phone's own work, as before. Fake office, made-up data (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const pad = n => String(n).padStart(2, '0');
const ago = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const D = ago(1);
  const row = (w, task, block, lots) => ({ worker_id: w, muster: 'H', task_code: task, block, lots, mandor: '', machine: '', note: '', status: 'active' });
  const local = { chit: 'MC-MELU-T-5', date: D, estate: 'MELU', rev: 1, confirmedAt: '06:52', checker: 'STF-MELU-01', keyedBy: 'STF-MELU-01',
    rows: [row('W-T1', 'HA', '06', '6-4 6-6'), row('W-T2', 'HA', '06', '6-4 6-6'), row('W-T4', 'LF', '01', '1-1 1-2'), row('W-T6', 'CPS', '01', '1-3')], jobs: [] };
  const wl = (id, w, task, block, lot, qty, unit, bunches, note) => ({ id, worker_id: w, task_code: task, block, lot, qty, unit, bunches, bags: '', note, keyedBy: 'CLK-MELU-01', keyedName: 'Kerani Contoh', keyedAt: ago(0) + ' 08:41' });
  const office = Object.assign({}, local, { office: true, keyedName: 'Staf Contoh',
    work: [wl('w1', 'W-T1', 'HA', '06', '6-4', '', 'bunch', '88', ''), wl('w2', 'W-T2', 'HA', '06', '6-7', '', 'bunch', '130', ''), wl('w5', 'W-T6', 'CPS', '01', '1-3', '0.67', 'Ha', '', 'Pokok 75 · Gelen 3 · 25.0 pokok/gelen'),
      wl('w3', 'W-T4', 'LF', '01', '1-1 1-2', '305', 'kg', '', ''), wl('w4', 'W-T9', 'LF', '01', '1-1 1-2', '100', 'kg', '', '')],
    jobdays: [{ id: 'j2', task_code: 'HA', block: '06', lots: '6-4 6-6', status: 'not_done', reason: '6-7 belum: hujan petang', progress: '6-4 siap, 6-7 belum (hujan petang)', flags: '' },
      { id: 'j3', task_code: 'LF', block: '01', lots: '1-1 1-2', status: 'done', reason: '', progress: '1-1 siap, 1-2 siap', flags: '' }] });
  const state = { kk: ['MELU'] };
  await p.route('https://script.google.com/**', async rt => {
    const q = JSON.parse(rt.request().postData() || '{}');
    const sw = { testModeOff: true, live: { 'field-harvest': ['MELU', 'SSGT'] }, rupaBaru: [], rupaEstates: [], keraniDn: ['MELU'], keraniKerja: state.kk };
    let o = { ok: true, sw };
    if (q.action === 'login') o = { ok: true, user: { code: 'STF-MELU-01', name: 'Staf Contoh', role: 'Staff', estates: ['MELU'] }, sw };
    else if (q.action === 'chits') o = { ok: true, estate: q.estate, at: '', chits: [office] };
    else if (q.action === 'dayclose') o = { ok: true, estate: q.estate, from: '2020-01-01', days: [] };
    else if (q.action === 'backlog') o = { ok: true, estate: q.estate, at: '', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [], tonnage: null, ownLorries: [] };
    else if (q.action === 'todo') o = { ok: true, items: [], sw };
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  async function login(kk) {
    state.kk = kk;
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(ch => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P97')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec'));
      localStorage.setItem('fh.chits2', JSON.stringify([ch])); }, local);
    await p.evaluate(() => EA.setLang('bm'));
    await p.reload(); await p.fill('#key', '583920'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(800);
    await p.evaluate(d => { localStorage.setItem('fh.daypick', JSON.stringify(d)); location.hash = 'field-harvest/close'; }, D); await p.waitForTimeout(2000);
  }
  const txt = () => p.innerText('#room').catch(() => '');

  await login(['MELU']);
  const t = await txt();
  check('Tutup hari shows the work keyed on the Kerani\'s device: "Kerja dikunci oleh Kerani Contoh 08:41"', /Kerja dikunci oleh Kerani Contoh 08:41/.test(t), t.slice(0, 300));
  check('… the work is read as keyed (no "Kerja harian belum dikunci")', !/Kerja harian belum dikunci/.test(t));
  const exc = await p.innerText('.dc-exc').catch(() => '');
  check('look first: harvesters under 115 bunches', /bawah 115 tandan/.test(exc) && /W-T1 88/.test(exc), exc);
  check('… lots BELUM with the reason', /Petak BELUM habis/.test(exc) && /6-7 belum \(hujan petang\)/.test(exc));
  check('… a lot harvested that was not on the chit, with who', /Petak dituai di luar chit/.test(exc) && /6-7 \(W-T2\)/.test(exc), exc);
  check('… a chit lot not harvested', /Petak chit tidak dituai/.test(exc) && /6-6/.test(exc));
  check('… spraying outside 12–15 palms a gallon', /Racun di luar 12–15 pokok segelen/.test(exc) && /W-T6 25\.0/.test(exc));
  check('… work not on the chit', /Kerja tiada dalam chit/.test(exc) && /W-T9/.test(exc));
  const order = await p.evaluate(() => { const a = document.querySelector('.dc-exc'), b = document.querySelector('.dc-miss, .dc-done'); return !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); });
  check('the look-first card comes before the checks', order);

  await login([]);
  const t2 = await txt();
  check('not switched: the close reads only the phone\'s own work (not keyed here)', /Kerja harian belum dikunci/.test(t2) && !(await p.$('.dc-exc')), t2.slice(0, 200));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
