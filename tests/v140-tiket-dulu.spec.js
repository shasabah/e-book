// E-Book test (1.140). Tiket dulu, DN kemudian — the clerk's ticket screen (Brief_Tiket_Dulu_DN_Kemudian v1.0,
// signed by YC Lee 23 Dec 2026 11:14 am). With Ciri baru "Tiket dulu" a ticket with its DO no. saves before the staff's DN
// ("menunggu DN", no trip, no block or harvester lines). Without the switch the screen is exactly as before.
// Made-up names and numbers only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P07')); });
  const t = s => (s || '').replace(/\s+/g, ' ').trim();
  const clerkTicket = async (baru) => {
    await p.evaluate(v => { localStorage.removeItem('fh.ticketdraft'); localStorage.removeItem('ea.queue'); window.EA_TEST_BARU_tiketdulu = v; }, baru);
    await p.reload(); await p.evaluate(v => { window.EA_TEST_BARU_tiketdulu = v; }, baru);
    await p.fill('#key', '333333'); await p.waitForSelector('#home:not([hidden])');
    await p.evaluate(v => { window.EA_TEST_BARU_tiketdulu = v; location.hash = 'field-harvest/ticket'; }, baru);
    await p.waitForSelector('#tk-save'); await p.waitForTimeout(300);
    await p.fill('#tk-do', '8556'); await p.waitForTimeout(300);
    await p.fill('#tk-no', '471901'); await p.fill('#tk-w1', '26200'); await p.fill('#tk-w2', '16170'); await p.click('#tk-time');
  };
  // ----- switch on -----
  await clerkTicket(true);
  const note = t(await p.textContent('#tk-lots'));
  check('red note: DN 8556 not keyed by the staff yet, the ticket can be saved', /DN 8556 belum diisi oleh staf/.test(note) && /Tiket boleh disimpan sekarang/.test(note), note);
  await p.click('#tk-save'); await p.waitForTimeout(500);
  if (await p.$('#gs-cancel')) { await p.click('#gs-cancel'); await p.waitForTimeout(300); }
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]'));
  const tk = q.filter(x => x.tab === 'FH_TICKET'), bl = q.filter(x => x.tab === 'FH_TICKET_BLOCK' || x.tab === 'FH_TICKET_HARV');
  check('the ticket is saved with its DO no. and no trip', tk.length === 1 && tk[0].row.do_no === '8556' && tk[0].row.trip === '' && tk[0].row.nett_mt === '10.03', JSON.stringify(tk.map(x => x.row)));
  check('no block or harvester lines yet (the office writes them when the DN comes)', bl.length === 0, bl.length + ' lines');
  // ----- switch off: as before -----
  if (await p.$('#tt-close')) { await p.click('#tt-close'); await p.waitForTimeout(200); }
  await p.evaluate(() => { try { EA.ui.closeSheet(); } catch (e) {} location.hash = ''; }); await p.waitForTimeout(300);
  await p.click('#who-name'); await p.click('#logout'); if (await p.isVisible('#lo-out')) await p.click('#lo-out');
  await clerkTicket(false);
  const note2 = t(await p.textContent('#tk-lots'));
  check('switch off: the old note (ask the staff to write the DN first)', /minta staf isi nota hantar/.test(note2) && !/Tiket boleh disimpan sekarang/.test(note2), note2);
  await p.click('#tk-save'); await p.waitForTimeout(400);
  const sheet = t(await p.textContent('body'));
  check('switch off: saving still asks for the staff\'s DN', /Taip No\. DO untuk cari nota hantar staf/.test(sheet));
  const q2 = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]'));
  check('switch off: nothing saved', !q2.some(x => x.tab === 'FH_TICKET'));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL v140 (error) — ' + e.message); process.exitCode = 1; });
