// E-Book test (1.134) Brief_Kenapa_Tak_Boleh_Kunci v1.1, Part A, signed by YC Lee 17 Dec 2026 7:22 am. Three wrong messages:
// A1 a record refused for a closed day was told as "pembetulan DN ditolak: lori sudah ada tiket"; A2 nothing was said when
// the phone sent by itself; A3 Kerja's band said "dibetulkan atas permintaan kerani" on an older day nobody asked about.
// Fake office, made-up records (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const pad = n => String(n).padStart(2, '0');
const ago = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const state = { answer: {} };
  await p.route('https://script.google.com/**', async rt => {
    const q = JSON.parse(rt.request().postData() || '{}');
    const sw = { testModeOff: true, live: { 'field-harvest': ['SSGT'] } };
    let o = { ok: true, sw };
    if (q.action === 'login') o = { ok: true, user: { code: 'STF-SSGT-01', name: 'Staf Contoh', role: 'Staff', estates: ['SSGT'] }, sw };
    else if (q.action === 'saveBatch') o = { ok: true, results: (q.items || []).map(it => ({ ok: !state.answer[it.row.id], id: it.row.id, error: state.answer[it.row.id] || undefined })) };
    else if (q.action === 'todo') o = { ok: true, items: [], sw };
    rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P97')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '583920'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1500);
  const D = ago(3);
  async function queue(items) {
    await p.evaluate(x => {
      const q = JSON.parse(localStorage.getItem('ea.queue') || '[]');
      x.forEach(it => q.push({ tab: it.tab, room: 'field-harvest', row: Object.assign({ id: it.id, date: it.date, estate: 'SSGT', company: 'SPLT', keyed_by: 'STF-SSGT-01', keyed_at: it.date + ' 08:00', phone: 'P97', status: 'active', replaces: '' }, it.extra || {}) }));
      localStorage.setItem('ea.queue', JSON.stringify(q));
      document.getElementById('send-btn').disabled = false;   // the bar learns of a queue written behind its back only on its next look
    }, items);
  }
  const toastText = () => p.evaluate(() => { const t = document.getElementById('toast'); return t && !t.hidden ? t.textContent : ''; });

  // A1 · a closed day, pressed HANTAR
  state.answer = { 'W-A1': 'day_closed', 'W-A2': 'day_closed' };
  await queue([{ id: 'W-A1', tab: 'FH_WORK', date: D }, { id: 'W-A2', tab: 'FH_WORK', date: D }]);
  await p.click('#send-btn'); await p.waitForTimeout(800);
  let t = await toastText();
  check('A1: a closed day is told as a closed day, with the date and MINTA BETULKAN CHIT', /2 rekod ditolak \(\d\d\/\d\d\): Hari itu sudah ditutup/.test(t) && /MINTA BETULKAN CHIT/.test(t), t);
  check('A1: … not as a lorry ticket', !/lori sudah ada tiket/.test(t), t);
  // A1 · the DN words stay for a DN correction refused because the lorry has a ticket
  state.answer = { 'DN-1': 'ticketed' };
  await queue([{ id: 'DN-1', tab: 'FH_COLLECT', date: D }]);
  await p.click('#send-btn'); await p.waitForTimeout(800);
  t = await toastText();
  check('A1: "ticketed" still says the lorry already has a ticket', /1 pembetulan DN ditolak: lori sudah ada tiket/.test(t), t);
  // A1 · two reasons at once: each said
  state.answer = { 'W-B1': 'day_closed', 'DN-2': 'ticketed' };
  await queue([{ id: 'W-B1', tab: 'FH_WORK', date: D }, { id: 'DN-2', tab: 'FH_COLLECT', date: D }]);
  await p.click('#send-btn'); await p.waitForTimeout(800);
  t = await toastText();
  check('A1: two reasons in one send: both said, each in its own words', /1 rekod ditolak.*Hari itu sudah ditutup/.test(t) && /1 pembetulan DN ditolak/.test(t), t);

  // A2 · the phone sends by itself (no button): still told
  await p.evaluate(() => { const t = document.getElementById('toast'); if (t) t.hidden = true; });
  state.answer = { 'W-C1': 'no_chit' };
  await queue([{ id: 'W-C1', tab: 'FH_WORK', date: D }]);
  await p.evaluate(() => EA.send()); await p.waitForTimeout(800);
  t = await toastText();
  check('A2: sending by itself, a refusal is still told, by its own reason', /1 rekod ditolak.*Tiada chit pagi untuk hari itu/.test(t), t);
  const left = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.refused') || '[]').map(x => x.id + ':' + x.error));
  check('… and the refused records are kept with their reason (ea.refused)', ['W-A1:day_closed', 'DN-1:ticketed', 'W-C1:no_chit'].every(x => left.indexOf(x) >= 0), left.join(' '));

  // A3 · Kerja on an older day nobody asked to fix: no "atas permintaan kerani"
  await p.evaluate(d => {
    const R = (w, i) => ({ id: 'r' + i, worker_id: w, muster: 'H', task_code: 'HA', block: '01', lots: '1-7', mandor: '', machine: '', status: 'active' });
    const ws = EA.lists.workersFor('SSGT').filter(w => !w.mdr).slice(0, 2).map(w => w.id);
    localStorage.setItem('fh.chits2', JSON.stringify([{ chit: 'MC-OLD', date: d, estate: 'SSGT', rev: 1, confirmedAt: '06:10', chitRowId: 'rc', alerts: [], rain_mm: '0', rain_time: '', checker: 'Ujian',
      jobs: [{ key: 'j1', task: 'HA', block: '01', lots: ['1-7'], mandor: '' }], rows: ws.map(R) }]));
    localStorage.setItem('fh.work', '[]');
  }, ago(2));
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1500);
  const opt = await p.$$eval('#wk-chit option', os => os.map(o => o.value)).catch(() => []);
  if (opt.indexOf('MC-OLD') >= 0) { await p.selectOption('#wk-chit', 'MC-OLD'); await p.waitForTimeout(800); }
  const band = await p.innerText('#wk-fixband').catch(() => '');
  check('A3: an older day nobody asked to fix: the band says the day is not closed yet', /belum ditutup/.test(band) && /dalam 5 hari/.test(band), band);
  check('A3: … and never "dibetulkan atas permintaan kerani"', !!band && !/atas permintaan kerani/.test(band), band);

  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
