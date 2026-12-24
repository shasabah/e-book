// E-Book test: Papan pemuka, Part A (Brief_Papan_Pemuka v1.0, signed 24 Dec 2026). The new first page for the Owner, HQ
// and the Pengurus: every Perlu tindakan kind is on it, every tap does what it did before, and with the switch off the
// home page is as it was. Made-up people only.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), out = process.argv[2] || '/tmp';
// every kind of line the office can send, read from the office script itself: a kind added later is tested by itself
const kinds = [...new Set([...fs.readFileSync(path.resolve(__dirname, '..', 'server', 'core.gs'), 'utf8').matchAll(/id: '([A-Z]{2}):/g)].map(m => m[1]))];
const GO = ['', '#field-harvest/ticket', '#workers', '#mills', 'jobok', 'direct', 'mgr', 'help'];
const NEED = [['Lori', 'Lorry']];
const all = kinds.map((k, i) => ({ id: k + ':x', p: 1 + i % 4, ic: '!', bm: 'Baris ' + k, en: 'Line ' + k, sub: 'Butiran ' + k, go: GO[i % GO.length], ref: k + ':x', need: NEED, days: 3 }));
(async () => {
  const b = await chromium.launch();
  async function session(role, estates, lists, o = {}) {
    const cx = await b.newContext({ viewport: { width: o.w || 360, height: 740 }, timezoneId: 'Asia/Kuching' });
    const p = await cx.newPage(), errs = [], asked = []; p.on('pageerror', e => errs.push(e.message));
    if (o.on !== false) await p.addInitScript(() => { window.EA_TEST_BARU_papan = 1; }); else await p.addInitScript(() => { window.EA_TEST_NOBARU_papan = 1; });
    const live = { 'field-harvest': ['SSGT', 'PTAN'] }; if (o.on !== false) live['baru:papan'] = ['SSGT', 'PTAN'];
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'), sw = { testModeOff: true, live, cleanFrom: '' }; let r = { ok: true, sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates }, sw };
      else if (bd.action === 'todo') { asked.push(bd.estate); r = lists[bd.estate] ? { ok: true, estate: bd.estate, items: lists[bd.estate] } : { ok: false, error: 'busy' }; }
      else if (bd.action === 'late') r = { ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: [] };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date('2026-11-12T10:30:00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P21')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); });
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1500);
    return { p, cx, errs, asked };
  }
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('the office\'s kinds of line were read from its script', kinds.length >= 40, String(kinds.length));

  for (const role of ['Owner', 'HQ', 'Manager']) {
    const s = await session(role, ['SSGT'], { SSGT: all }), p = s.p, titles = await p.$$eval('.pp-t, .pp-it b', a => a.map(x => x.textContent));
    const missing = kinds.filter(k => titles.filter(x => x === 'Baris ' + k || x === 'Line ' + k).length !== 1);
    check(role + ': every kind of line is on the page, once', !missing.length, missing.join(' '));
    check(role + ': one job first, the most urgent that has a button', (await p.$$('.pp-hero')).length === 1 && (await p.$('.pp-hero.p1')) !== null);
    check(role + ': the old box and greeting are not shown twice', !(await p.isVisible('#todo')) && !(await p.isVisible('#home-main > .greet')));
    check(role + ': the bar has the four tabs and + Kunci, and the same count as the page', (await p.$$('#home-bar [data-pane]')).length === 4 && await p.isVisible('#pp-kk') && Number(await p.textContent('#home-bar .tab-n')) === await p.evaluate(() => document.querySelectorAll('.pp-hero, .pp-it').length));
    check(role + ': no sideways scrolling at 360', await wide(p) <= 0, String(await wide(p)));
    // each sort of tap opens what it opened before
    for (const g of GO.filter(Boolean)) {
      const x = all.find(i => i.go === g), sel = 'button.pp-it:has-text("Baris ' + x.id.slice(0, 2) + '")';
      const el = (await p.$(sel)) || (await p.$('#pp-go')); await el.click(); await p.waitForTimeout(150);
      const r = await p.evaluate(() => ({ h: location.hash, s: !document.getElementById('sheet-back').hidden, id: ['td-dir', 'td-ok', 'mg-done', 'hp-ok'].filter(i => document.getElementById(i)).join() }));
      check(role + ': a tap on "' + g + '" does what it did', g[0] === '#' ? r.h === g : r.s && r.id === { jobok: 'td-ok', direct: 'td-dir,td-ok', mgr: 'mg-done', help: 'hp-ok' }[g], JSON.stringify(r));
      await p.evaluate(() => { EA.ui.closeSheet(); location.hash = ''; }); await p.waitForTimeout(150);
    }
    await p.click('#pp-kk'); const k = await p.$$eval('.pp-keys button', a => a.map(x => x.dataset.k));
    check(role + ': + Kunci offers only what this position can key today', k.join() === (role === 'Manager' ? '' : 'ticket') && await p.isVisible('#pp-rep'), k.join());
    check(role + ': no page errors', !s.errs.length, s.errs.join(' | ')); await s.cx.close();
  }

  // two estates
  const L = (id, p, bm, go) => ({ id, p, ic: '!', bm, en: bm, sub: '', go });
  let s = await session('Owner', ['SDK', 'SSGT', 'PTAN'], { SSGT: [L('TH:1', 2, 'Hari Sugut', '')], PTAN: [L('TH:1', 1, 'Tiket Paitan', '#field-harvest/ticket')] }), p = s.p;
  check('two estates: both lists are asked and shown, the urgent one first, with its estate\'s name', s.asked.includes('PTAN') && /Tiket Paitan/.test(await p.textContent('.pp-hero')) && /Paitan/.test(await p.textContent('.pp-hero small')) && /Hari Sugut/.test(await p.textContent('.pp-list')), await p.textContent('#papan'));
  await p.screenshot({ path: path.join(out, 'papan-owner.png') });
  await p.click('#pp-go'); await p.waitForTimeout(200);
  check('two estates: the screen opens on the line\'s own estate', await p.evaluate(() => EA.currentEstate() === 'PTAN' && location.hash === '#field-harvest/ticket'));
  check('the new look is on the home page only, never on a key-in screen', !(await p.evaluate(() => document.body.classList.contains('papan-on'))));
  await s.cx.close();
  s = await session('Owner', ['SSGT', 'PTAN'], { SSGT: [] }); p = s.p;
  check('an estate whose list did not arrive is named; the page does not say all is done', /Belum dapat senarai: Paitan|List not received yet: Paitan/.test(await p.textContent('#papan')) && !/Semua siap|All done|Tiada yang/.test(await p.textContent('#papan')), await p.textContent('#papan')); await s.cx.close();
  s = await session('Owner', ['SSGT'], { SSGT: [] }); check('nothing waiting: it says so', /Semua siap|All done/.test(await s.p.textContent('#papan'))); await s.cx.close();
  s = await session('Owner', ['SSGT'], { SSGT: all }, { w: 1280 }); check('laptop: the bar stands on the left with + Kunci on top; no sideways scrolling', await wide(s.p) <= 0 && await s.p.evaluate(() => { const k = document.getElementById('pp-kk').getBoundingClientRect(), a = document.querySelector('#home-bar [data-pane]').getBoundingClientRect(); return k.right <= 232 && k.bottom <= a.top + 1; }));
  await s.p.screenshot({ path: path.join(out, 'papan-laptop.png') }); await s.cx.close();

  // off, and the positions of Part B
  s = await session('Owner', ['SSGT'], { SSGT: all }, { on: false }); p = s.p;
  check('switch off: Hari ini as before', !(await p.isVisible('#papan')) && await p.isVisible('#todo') && await p.isVisible('#home-main > .greet') && !(await p.$('#pp-kk')) && (await p.$$('#todo .td-it')).length === all.length && !(await p.evaluate(() => document.body.classList.contains('papan-on')))); await s.cx.close();
  for (const role of ['Staff', 'Clerk']) { s = await session(role, ['SSGT'], { SSGT: [L('ZZ:1', 2, 'Baris', '')] }); check(role + ': not in Part A, page as before', !(await s.p.isVisible('#papan')) && await s.p.isVisible('#todo') && !(await s.p.$('#pp-kk'))); await s.cx.close(); }
  await b.close();
})();
