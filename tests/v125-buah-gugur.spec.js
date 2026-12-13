// E-Book test (1.125) Brief_Jadual_Kerja_Meliau_Tambahan_2 v1.0, signed by Yu Chen 12 Dec 2026 12:02 pm. Meliau only, loose
// fruit only: the mandor gives the bags and kg of loose fruit together, sometimes days later, so in Jadual Kerja the loose-fruit
// rows may be left empty and the day still saves; the Kerani keys bags and kg within 3 days on "Buah gugur (timbang)" as new
// lines of that day (the closed day is not reopened); after 3 days only the staff (Tuan Ramnah) keys them, red on his
// "Lihat dulu". Sugut and Paitan unchanged. Fake office, made-up names and numbers (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const pad = n => String(n).padStart(2, '0');
const ago = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const D = ago(1);
  const row = (id, w, task, block, lots) => ({ id, worker_id: w, muster: 'H', task_code: task, block, lots, mandor: '', machine: '', note: '', k2: '' });
  const chitD = { chit: 'MC-MELU-T-7', date: D, estate: 'MELU', office: true, rev: 1, keyedBy: 'STF-MELU-01', keyedName: 'Staf Contoh', confirmedAt: D + ' 06:52', work: [], jobdays: [],
    rows: [row('m1', 'W-T1', 'HA', '06', '6-4'), row('m4', 'W-T4', 'LF', '01', '1-1 1-2'), row('m5', 'W-T5', 'LF', '01', '1-1 1-2')] };
  const state = { kk: ['MELU'], role: 'Clerk', chits: [chitD], sent: [] };
  await p.route('https://script.google.com/**', async rt => {
    const q = JSON.parse(rt.request().postData() || '{}');
    const sw = { testModeOff: true, live: { 'field-harvest': ['MELU', 'SSGT'] }, rupaBaru: ['MELU'], rupaEstates: ['MELU'], keraniDn: ['MELU'], keraniKerja: state.kk };
    let o = { ok: true, sw };
    if (q.action === 'login') o = { ok: true, user: state.role === 'Clerk' ? { code: 'CLK-MELU-01', name: 'Kerani Contoh', role: 'Clerk', estates: ['MELU'] } : { code: 'STF-MELU-01', name: 'Staf Contoh', role: 'Staff', estates: ['MELU'] }, sw };
    else if (q.action === 'chits') o = { ok: true, estate: q.estate, at: '', chits: q.estate === 'MELU' ? state.chits : [] };
    else if (q.action === 'dayclose') o = { ok: true, estate: q.estate, from: '2020-01-01', days: [] };
    else if (q.action === 'backlog') o = { ok: true, estate: q.estate, at: '', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [], tonnage: null, ownLorries: [] };
    else if (q.action === 'todo') o = { ok: true, items: [], sw };
    else if (q.action === 'saveBatch') { state.sent = state.sent.concat(q.items || []); o = { ok: true, results: (q.items || []).map(it => ({ ok: true, id: it.row.id })) }; }
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  async function login(kk, role, extra) {
    state.kk = kk; state.role = role || 'Clerk';
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(x => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P96')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec'));
      Object.keys(x || {}).forEach(k => localStorage.setItem(k, JSON.stringify(x[k]))); }, extra);
    await p.evaluate(() => EA.setLang('bm'));
    await p.reload(); await p.fill('#key', '583920'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(800);
  }
  async function openWork() { await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500); }
  const txt = () => p.innerText('#room').catch(() => '');
  const sent = async () => (await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]') || [])).concat(state.sent).filter(it => it.tab === 'FH_WORK').map(it => it.row);

  // 1 · the loose-fruit rows left empty: the day saves, and the card lists who is not keyed yet
  await login(['MELU']);
  await openWork();
  check('Jadual Kerja opens with a loose-fruit sheet', /Jadual Kerja/.test(await txt()) && !!(await p.$('[data-jkv="W-T4|0|bags"]')));
  await p.selectOption('[data-jks="W-T1|0"]', '6-4'); await p.waitForTimeout(300);
  await p.fill('[data-jkv="W-T1|0|bunches"]', '120'); await p.fill('[data-jkpt="0"]', '120'); await p.waitForTimeout(200);
  const habis = async n => { if (await p.$('[data-jkall="' + n + '"]')) await p.click('[data-jkall="' + n + '"]'); else for (const x of await p.$$('[data-jkl^="' + n + '|"][data-jkl$="|Y"]')) await x.click(); await p.waitForTimeout(250); };
  await habis(0); await habis(1);
  check('an empty loose-fruit row says "belum ditimbang · isi dalam 3 hari", not red', /belum ditimbang · isi dalam 3 hari/.test(await p.innerText('[data-jkf="W-T4"]')) && !(await p.$('[data-jkf="W-T4"] .bad')), await p.innerText('[data-jkf="W-T4"]'));
  check('… the loose fruit\'s paper-total box stays on the screen ("belum ditimbang · tiada jumlah lagi")', !!(await p.$('[data-jkpt="1"]')) && /belum ditimbang · tiada jumlah lagi/.test(await p.innerText('[data-jkpc="1"]')), await p.innerText('[data-jkpc="1"]').catch(() => 'no box'));
  // bags without kg is refused: the two come together
  await p.fill('[data-jkv="W-T4|0|bags"]', '12'); await p.waitForTimeout(200);
  check('bags without kg: "isi guni dan kg bersama"', /isi guni dan kg bersama/.test(await p.innerText('[data-jkf="W-T4"]')), await p.innerText('[data-jkf="W-T4"]'));
  await p.click('#wk-check'); await p.waitForTimeout(500);
  check('… and SIMPAN is refused', !/Semak kerja hari ini/.test(await p.innerText('.sheet').catch(() => '')));
  await p.click('#wp-ok').catch(() => {}); await p.waitForTimeout(300);
  await p.fill('[data-jkv="W-T4|0|bags"]', ''); await p.waitForTimeout(200);
  await p.click('#wk-check'); await p.waitForTimeout(600);
  const sh = await p.innerText('.sheet').catch(() => '');
  check('loose-fruit rows empty: the day saves (no paper total asked for the loose fruit)', /Semak kerja hari ini/.test(sh), sh.slice(0, 300));
  check('… not "below target": the check says "Buah gugur belum ditimbang: 2 orang"', !/Bawah sasaran/.test(sh) && /Buah gugur belum ditimbang: 2 orang/.test(sh), sh.slice(0, 400));
  if (await p.$('#wc-ok')) { await p.click('#wc-ok'); await p.waitForTimeout(1200); }
  await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(300);
  const w1 = await sent();
  check('saved: the harvest line only; no empty loose-fruit lines', w1.length === 1 && w1[0].worker_id === 'W-T1', w1.map(r => r.worker_id + ':' + r.task_code).join(' '));
  const card = await p.innerText('.lf-card').catch(() => '');
  check('the saved day shows "Buah gugur belum diisi · 2 orang" with the due date and ISI BUAH GUGUR', /Buah gugur belum diisi/.test(card) && /2 orang/.test(card) && /W-T4/.test(card) && /sebelum/.test(card) && !!(await p.$('[data-lfopen="MC-MELU-T-7"]')), card);

  // 2/3 · Buah gugur (timbang): bags and kg together; the page total must match
  await p.click('[data-lfopen="MC-MELU-T-7"]'); await p.waitForTimeout(400);
  check('the small screen opens: Buah gugur (timbang), one row per worker waiting', /Buah gugur \(timbang\)/.test(await p.innerText('.sheet')) && !!(await p.$('[data-lfb="W-T4"]')) && !!(await p.$('[data-lfb="W-T5"]')));
  const fits = () => p.evaluate(() => { const w = document.querySelector('.sheet .jk-wrap'); return !!w && w.scrollWidth <= w.clientWidth + 1; });
  check('1.125.1: the sheet\'s table fits without scrolling sideways (names and kg per bag in sight), laptop', await fits());
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  check('… and on a phone (390 px)', await fits());
  await p.setViewportSize({ width: 1280, height: 900 }); await p.waitForTimeout(300);
  await p.fill('[data-lfb="W-T4"]', '12'); await p.fill('[data-lfk="W-T4"]', '305'); await p.waitForTimeout(150);
  check('kg per bag worked out (25.4)', (await p.innerText('[data-lfkb="W-T4"]')).trim() === '25.4');
  await p.fill('[data-lfb="W-T5"]', '10'); await p.fill('[data-lfk="W-T5"]', '900'); await p.waitForTimeout(150);
  check('an odd kg per bag is flagged (90.0)', !!(await p.$('[data-lfkb="W-T5"] .bad')));
  await p.fill('[data-lfb="W-T5"]', ''); await p.fill('[data-lfk="W-T5"]', ''); await p.fill('#lf-pt', '300'); await p.waitForTimeout(150);
  check('the page total different from the rows: "beza 5 kg"', /beza 5 kg/.test(await p.innerText('#lf-pc')), await p.innerText('#lf-pc'));
  await p.click('#lf-ok'); await p.waitForTimeout(300);
  check('… SIMPAN refused while the page total does not match', /mesti sama dengan baris/.test(await p.innerText('#lf-err')) && (await sent()).length === 1);
  await p.fill('#lf-pt', '305'); await p.click('#lf-ok'); await p.waitForTimeout(800);
  const w2 = await sent(), lf = w2.filter(r => r.task_code === 'LF');
  check('saved as a NEW line of day D (nothing replaced): W-T4, kg 305, 12 bags, the chit\'s lots', lf.length === 1 && lf[0].worker_id === 'W-T4' && lf[0].date === D && lf[0].chit === 'MC-MELU-T-7' &&
    lf[0].qty === '305' && lf[0].unit === 'kg' && lf[0].bags === '12' && lf[0].lot === '1-1 1-2' && !lf[0].replaces && /Buah gugur ditimbang kemudian/.test(lf[0].note) && lf[0].confirmed_at.slice(0, 10) === ago(0), JSON.stringify(lf[0] || {}));
  check('… the harvest line is untouched (no correction written)', w2.filter(r => r.task_code === 'HA').length === 1);
  const card2 = await p.innerText('.lf-card').catch(() => '');
  check('the card now lists only the one still waiting (W-T5)', /1 orang/.test(card2) && /W-T5/.test(card2) && !/W-T4/.test(card2), card2);

  // 4 · after D+3: the Kerani cannot key it; the staff can (his keying is the approval)
  const may = await p.evaluate(a => ({ c3: EA.fh.lfMayKey({ date: a[0] }, { role: 'Clerk' }), c4: EA.fh.lfMayKey({ date: a[1] }, { role: 'Clerk' }), s9: EA.fh.lfMayKey({ date: a[2] }, { role: 'Staff' }) }), [ago(3), ago(4), ago(9)]);
  check('the Kerani may key up to 3 days after the day, not after; the staff any time', may.c3 === true && may.c4 === false && may.s9 === true, JSON.stringify(may));
  const late = await p.evaluate(d => { const f = EA.fh.lfPending; EA.fh.lfPending = () => ['W-T5']; const c = { chit: 'MC-X', date: d, estate: 'MELU' };
    const o = { clerk: EA.fh.lfCard(c, { role: 'Clerk' }), staff: EA.fh.lfCard(c, { role: 'Staff', name: 'Staf Contoh' }) }; EA.fh.lfPending = f; return o; }, ago(5));
  check('over 3 days, the Kerani\'s card: red, "Lewat 3 hari. Tuan Ramnah bertanggungjawab", no button', /lf-late/.test(late.clerk) && /Lewat 3 hari\. Tuan Ramnah bertanggungjawab/.test(late.clerk) && !/data-lfopen/.test(late.clerk));
  check('… the staff\'s card has the button', /data-lfopen/.test(late.staff));

  // the staff's Tutup hari: the day closes as usual; "Lihat dulu" lists the loose fruit not keyed yet
  const officeD = Object.assign({}, chitD, { work: [{ id: 'w1', worker_id: 'W-T1', task_code: 'HA', block: '06', lot: '6-4', qty: '', unit: 'bunch', bunches: '120', bags: '', note: '', keyedBy: 'CLK-MELU-01', keyedName: 'Kerani Contoh', keyedAt: ago(0) + ' 08:41' }],
    jobdays: [{ id: 'j1', task_code: 'HA', block: '06', lots: '6-4', status: 'done', reason: '', progress: '6-4 siap', flags: '' }] });
  const localD = { chit: chitD.chit, date: D, estate: 'MELU', rev: 1, confirmedAt: '06:52', checker: 'STF-MELU-01', keyedBy: 'STF-MELU-01', rows: chitD.rows.map(r => Object.assign({ status: 'active' }, r)), jobs: [] };
  state.chits = [officeD];
  await login(['MELU'], 'Staff', { 'fh.chits2': [localD], 'fh.daypick': D });
  await p.evaluate(() => { location.hash = 'field-harvest/close'; }); await p.waitForTimeout(2200);
  const exc = await p.innerText('.dc-exc').catch(() => '');
  check('Tutup hari "Lihat dulu": "Buah gugur belum diisi: 2 orang", the clerk keys by D+3', /Buah gugur belum diisi: 2 orang/.test(exc) && /kerani isi sebelum/.test(exc), exc);
  const t = await txt();
  check('… they are not "hadir tiada baris kerja": the day is not held back for them', !/hadir tiada baris kerja/.test(t), t.slice(0, 400));
  check('… and the card at the top lets the staff key it (ISI BUAH GUGUR)', !!(await p.$('.lf-card [data-lfopen="MC-MELU-T-7"]')));

  // 5 · Sugut / Paitan (not switched): nothing changes; no loose fruit waits
  state.chits = [chitD];
  await login([], 'Clerk');
  const ss = await p.evaluate(c => ({ pend: EA.fh.lfPending ? EA.fh.lfPending(Object.assign({}, c, { estate: 'SSGT' })) : [], kk: EA.keraniKerja('SSGT') }), chitD);
  check('not switched (Sugut, Paitan): nothing waits, the old Kerja is unchanged', ss.pend.length === 0 && ss.kk === false, JSON.stringify(ss));

  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
