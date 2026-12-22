// E-Book test (1.140) Brief_Semakan_Harian_Mingguan_Bulanan 1.0 Part 1, signed by YC Lee 22 Dec 2026 12:36 pm, on the phone:
// D7 Telefon senyap shows on the phone itself (no signal needed), with the records waiting and the last contact; D8 Berat
// setandan luar julat opens a sheet: the Kerani's BETULKAN TIKET / TIKET BETUL, the Staf's TANDAN BETUL / TANDAN LAIN.
// Behind Ciri baru "semakan" (Latihan first). Fake office, made-up names and numbers (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const PORT = process.env.EB_PORT || '8765';
(async () => {
  const b = await chromium.launch();
  const state = { role: 'Clerk', items: [], asked: [], offline: false };
  async function page(flag) {
    const p = await b.newPage({ viewport: { width: 360, height: 740 } });
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    if (flag) await p.addInitScript(() => { window.EA_TEST_BARU_semakan = 1; });
    await p.route('https://script.google.com/**', async rt => {
      if (state.offline) return rt.abort();
      const q = JSON.parse(rt.request().postData() || '{}');
      const sw = { live: { 'field-harvest': ['MELU'] }, rupaBaru: ['MELU'], rupaEstates: ['MELU'] };
      let o = { ok: true, sw };
      const users = { Clerk: { code: 'CLK-MELU-01', name: 'Kerani Contoh', role: 'Clerk', estates: ['MELU'] }, Staff: { code: 'STF-MELU-01', name: 'Staf Contoh', role: 'Staff', estates: ['MELU'] } };
      if (q.action === 'login') o = { ok: true, user: users[state.role], sw };
      else if (q.action === 'chits') o = { ok: true, estate: q.estate, at: '', chits: [] };
      else if (q.action === 'dayclose') o = { ok: true, estate: q.estate, from: '2020-01-01', days: [] };
      else if (q.action === 'backlog') o = { ok: true, estate: q.estate, at: '', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [], tonnage: null, ownLorries: [] };
      else if (q.action === 'todo') o = { ok: true, estate: q.estate, items: state.items, limits: { d7_hours: 24 }, sw };
      else if (q.action === 'semakAbw') { state.asked.push(q); state.items = []; o = { ok: true, estate: q.estate, items: [], limits: { d7_hours: 24 }, done: q.step === 'clerk' ? 'abwok' : 'abwcount' }; }
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    });
    return p;
  }
  async function login(p, role) {
    state.role = role;
    await p.goto('http://localhost:' + PORT + '/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P94')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); });
    await p.evaluate(() => EA.setLang('bm'));
    await p.reload(); await p.fill('#key', '583920'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1200);
  }
  const td = p => p.evaluate(() => { const u = EA.currentUser(); const t = EA.todoItems(u, 'MELU'); return t ? t.items : []; });
  const D8c = { id: 'BS:K070', p: 1, ic: 'TK', bm: 'Berat setandan luar julat · tiket K070: 7.0 kg', en: 'Bunch weight out of range · ticket K070: 7.0 kg',
    sub: 'DN 805 · 100 tandan · 0.70 tan · purata bulan 15.0 kg (julat 11.3–18.8) · semak berat tiket dan nombor DN', go: 'abw', step: 'clerk', abw: { ticket: 'K070', dn: '805', bunches: 100, abw: 7, avg: 15 } };

  // ---- D7 on the phone ----
  let p = await page(true);
  await login(p, 'Staff');
  check('a reply from the office stamps "last seen"', await p.evaluate(() => Date.now() - EA.lastSeen() < 60000));
  state.offline = true;
  await p.evaluate(() => { localStorage.setItem('ea.lastSeen', JSON.stringify(Date.now() - 23 * 3600e3)); });
  check('D7: 23 hours since the office: no line', !(await td(p)).some(i => /^TS:/.test(i.id)));
  await p.evaluate(() => {
    localStorage.setItem('ea.lastSeen', JSON.stringify(Date.now() - 25 * 3600e3));
    const u = EA.currentUser(), q = [1, 2, 3].map(i => ({ tab: 'FH_WORK', row: { id: 'FH-MELU-P94-x-' + i, estate: 'MELU', keyed_by: u.code, date: EA.today() }, savedAt: Date.now() - 25 * 3600e3 }));
    localStorage.setItem('ea.queue', JSON.stringify(q));
  });
  const it7 = (await td(p)).find(i => /^TS:/.test(i.id));
  check('D7: at 25 hours with 3 waiting: "Telefon senyap · 3 rekod menunggu · terakhir …", red, HANTAR', it7 && it7.id === 'TS:P94' && it7.p === 1 && it7.go === 'send' && /^Telefon senyap · 3 rekod menunggu · terakhir \d\d\/\d\d \d\d:\d\d$/.test(it7.bm), JSON.stringify(it7));
  await p.evaluate(() => EA.renderHome && EA.renderHome()); await p.waitForTimeout(300);
  check('D7: the line is on Perlu tindakan with no signal', /Telefon senyap · 3 rekod menunggu/.test(await p.innerText('#home')));
  await p.screenshot({ path: '/tmp/v140-d7.png' });
  await p.evaluate(() => { localStorage.setItem('ea.lastSeen', JSON.stringify(0)); });
  check('D7: a phone that never reached the office since the update raises nothing (no guess)', !(await td(p)).some(i => /^TS:/.test(i.id)));
  check('no page errors (D7)', p.errs.length === 0, p.errs.join(' | '));
  await p.close();
  state.offline = false;

  // switch off: nothing new
  p = await page(false);
  await login(p, 'Staff');
  await p.evaluate(() => localStorage.setItem('ea.lastSeen', JSON.stringify(Date.now() - 30 * 3600e3)));
  check('switch off: no D7 line on a live phone', !(await td(p)).some(i => /^TS:/.test(i.id)));
  await p.close();

  // ---- D8 · the Kerani ----
  state.items = [D8c];
  p = await page(true);
  await login(p, 'Clerk');
  await p.evaluate(() => EA.renderHome && EA.renderHome()); await p.waitForTimeout(400);
  check('D8: the Kerani\'s line is on Perlu tindakan', /Berat setandan luar julat · tiket K070: 7\.0 kg/.test(await p.innerText('#home')));
  await p.click('button.td-it:has-text("K070")'); await p.waitForTimeout(300);
  const sh1 = await p.innerText('.sheet');
  check('D8 Kerani sheet: the facts, what to check, BETULKAN TIKET and TIKET BETUL', /purata bulan 15\.0 kg/.test(sh1) && /Semak tiket: berat bersih dan nombor DN/.test(sh1) && /BETULKAN TIKET/.test(sh1) && /TIKET BETUL/.test(sh1), sh1);
  await p.screenshot({ path: '/tmp/v140-d8-kerani.png' });
  await p.click('#ab-ok'); await p.waitForTimeout(500);
  const a1 = state.asked[0] || {};
  check('TIKET BETUL sends semakAbw step clerk for K070, and the line goes', a1.action === 'semakAbw' && a1.step === 'clerk' && a1.ref === 'K070' && a1.estate === 'MELU' && !(await td(p)).some(i => i.id === 'BS:K070'), JSON.stringify(a1));
  state.items = [D8c];
  await p.evaluate(() => { EA.local.set('ea.todo.MELU', null); }); await p.reload(); await p.fill('#key', '583920').catch(() => {}); await p.waitForTimeout(1500);
  await p.evaluate(() => EA.renderHome && EA.renderHome()); await p.waitForTimeout(300);
  await p.click('button.td-it:has-text("K070")'); await p.waitForTimeout(300);
  await p.click('#ab-fix'); await p.waitForTimeout(600);
  check('BETULKAN TIKET opens the Ticket screen', /field-harvest\/ticket/.test(await p.evaluate(() => location.hash)));
  check('no page errors (Kerani)', p.errs.length === 0, p.errs.join(' | '));
  await p.close();

  // ---- D8 · the Staf ----
  state.items = [Object.assign({}, D8c, { step: 'staff', bm: 'Kira semula tandan DN 805 · 7.0 kg setandan', sub: 'DN 805 · 100 tandan · Kerani sahkan tiket betul (Kerani Contoh 21/12 09:10)' })];
  state.asked = [];
  p = await page(true);
  await login(p, 'Staff');
  await p.evaluate(() => EA.renderHome && EA.renderHome()); await p.waitForTimeout(400);
  await p.click('button.td-it:has-text("DN 805")'); await p.waitForTimeout(300);
  const sh2 = await p.innerText('.sheet');
  check('D8 Staf sheet: recount DN 805 with the mandor (DN: 100), TANDAN BETUL and TANDAN LAIN', /Kira semula tandan DN 805 bersama mandor \(DN: 100 tandan\)/.test(sh2) && /TANDAN BETUL/.test(sh2) && /TANDAN LAIN/.test(sh2), sh2);
  await p.click('#ab-diff'); await p.waitForTimeout(150);
  await p.fill('#ab-n', '100'); await p.click('#ab-diff'); await p.waitForTimeout(150);
  check('TANDAN LAIN with the DN\'s own number: told to press TANDAN BETUL, nothing sent', /Sama dengan DN/.test(await p.innerText('#ab-err')) && state.asked.length === 0);
  await p.fill('#ab-n', '167'); await p.fill('#ab-note', 'mandor tulis salah'); await p.screenshot({ path: '/tmp/v140-d8-staf.png' });
  await p.click('#ab-diff'); await p.waitForTimeout(500);
  const a2 = state.asked[0] || {};
  check('TANDAN LAIN 167 sends step staff, count 167 and the note', a2.step === 'staff' && a2.same === false && a2.count === 167 && a2.note === 'mandor tulis salah', JSON.stringify(a2));
  check('no page errors (Staf)', p.errs.length === 0, p.errs.join(' | '));
  await b.close();
})();
