// E-Book test (1.142) Salinan kertas · the paper copy on screen before printing (core/home.js EA.ui.printDoc).
// YC Lee 23 Dec 2026: the rainfall printing copy took >10 s and showed the calendar; he wants to see the paper first,
// with a zoom that steps more than once ("ok build"). Made-up data only (Rule 8).
// - BORANG BULAN · CETAK opens the paper copy at once and does NOT call the phone's print.
// - The paper is A4 landscape (1123 px wide), scaled to fit; + / − step the size; the % button goes back to fit.
// - Two fingers pinch; a double tap goes to 100% and back.
// - CETAK disables itself, says the phone may take 10 seconds, and calls print once. BALIK closes it.
// - KALENDAR | BORANG on the Hujan screen; BORANG shows the company form with no print.
// - The other print buttons (Kedatangan, Laporan bulanan) open the same paper copy.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const D = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const chit = (date, mm, time) => ({ date, chits: [{ id: 'MC-' + date, at: '06:30', by: 'STF-SSGT-01', rain: mm, rainTime: time, rows: [], versions: [] }], work: [], harvest: 0, lorries: [], tickets: [] });
(async () => {
  const b = await chromium.launch();
  const errs = [];
  async function open(user, live) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(() => { window.EA_TEST_NOBARU_rekodbaru = 1; });   /* this test keeps Rekod as before (v167-rekod-susun has the new layout) */
    const asks = { history: [] };
    await p.route('https://script.google.com/**', async rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'); const sw = { testModeOff: true, live: Object.assign({ 'field-harvest': ['SSGT', 'MELU'] }, live || {}), cleanFrom: '' };
      let o = { ok: true, sw };
      if (bd.action === 'login') o = { ok: true, user, sw };
      else if (bd.action === 'history') { asks.history.push(bd.estate + ' ' + bd.month); o = { ok: true, at: D(0) + ' 07:00', days: bd.estate === 'SSGT' && bd.month === D(0).slice(0, 7) ? NOW : [], sw }; }
      else if (bd.action === 'todo') o = { ok: true, estate: 'SSGT', items: [] };
      else if (bd.action === 'dayclose') o = { ok: true, estate: 'SSGT', from: '2020-01-01', days: [] };
      else o = { ok: false, error: 'busy' };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec'));
      localStorage.setItem('fh.dayclose.office.SSGT', JSON.stringify({ at: Date.now(), from: '2020-01-01', days: [] })); });
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])');
    return { p, asks };
  }
  // this month, for the screen: 12 mm yesterday afternoon, none the day before
  const NOW = [chit(D(0), '12', 'hari=' + D(1) + ' 12-18@14:00-15:00'), chit(D(1), '0', 'hari=' + D(2))];
  const OWNER = { code: 'OWN-ALL-01', name: 'Pemilik', role: 'Owner', estates: ['SDK', 'MELU', 'SSGT', 'PTAN'] };
  const STAFF = { code: 'STF-SSGT-01', name: 'Staf', role: 'Staff', estates: ['SSGT'] };


  const o = await open(OWNER); const p = o.p;
  await p.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  await p.evaluate(() => { EA.homePane('rekod'); }); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#pane-rekod [data-rec="hujan"]').click()); await p.waitForSelector('#rn-box'); await p.waitForTimeout(900);

  // KALENDAR | BORANG
  const v0 = await p.evaluate(() => ({ seg: document.querySelectorAll('.rn-seg [data-rnv]').length, on: (document.querySelector('.rn-seg .on') || {}).dataset, cal: !!document.querySelector('.rn-cal'), form: !!document.querySelector('.rn-form') }));
  check('the switch shows one language: KALENDAR | BORANG', (await p.innerText('.rn-seg')).replace(/\s+/g, ' ').trim() === 'KALENDAR BORANG', await p.innerText('.rn-seg'));
  check('Hujan opens on KALENDAR, with the KALENDAR | BORANG switch', v0.seg === 2 && v0.on && v0.on.rnv === 'cal' && v0.cal && !v0.form, JSON.stringify(v0));
  await p.click('[data-rnv="form"]'); await p.waitForTimeout(200);
  const v1 = await p.evaluate(() => ({ cal: !!document.querySelector('.rn-cal'), form: !!document.querySelector('.rn-form'), txt: (document.querySelector('.rn-form') || {}).textContent || '', wide: document.documentElement.scrollWidth <= window.innerWidth + 1, printed: window.__printed }));
  check('BORANG: the company form on the screen, no calendar, no printing', !v1.cal && v1.form && /HINGGA KINI|TO DATE/.test(v1.txt) && v1.printed === 0, JSON.stringify({ cal: v1.cal, form: v1.form }));
  check('BORANG: the page does not scroll sideways (the form scrolls in its own box)', v1.wide);
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v142-borang.png' });
  await p.click('[data-rnv="cal"]'); await p.waitForTimeout(200);
  check('KALENDAR again: the calendar is back', await p.locator('.rn-cal').count() === 1);

  // the paper copy
  const t0 = Date.now();
  await p.click('#rn-print'); await p.waitForSelector('#pvw:not([hidden])');
  const ms = Date.now() - t0;
  const q = await p.evaluate(() => ({ printed: window.__printed, pages: document.querySelectorAll('#pvw-paper .pr-pg').length, txt: document.getElementById('pvw-paper').textContent, w: document.getElementById('pvw-paper').offsetWidth,
    pct: document.getElementById('pvw-fit').textContent, title: document.title, area: document.querySelectorAll('#print-area .pr-pg').length, fits: document.getElementById('pvw-wrap').getBoundingClientRect().width <= window.innerWidth }));
  check('BORANG BULAN · CETAK opens the paper copy at once (under 1 second) and does not call print', q.printed === 0 && ms < 1000, ms + ' ms');
  check('the paper copy is the printed form: REKOD HUJAN, the estate, TO DATE, signatures; A4 landscape 1123 px', q.pages === 1 && /REKOD HUJAN|RAINFALL RECORD/.test(q.txt) && /SSGT/.test(q.txt) && /HINGGA KINI|TO DATE/.test(q.txt) && /Pengurus|Manager/.test(q.txt) && q.w === 1123, q.w + ' px');
  check('the print copy is also ready (same page) and the file name is set', q.area === 1 && /^Hujan_SSGT_/.test(q.title), q.title);
  const fitPct = Number((/(\d+)%/.exec(q.pct) || [])[1]);
  check('it opens fitted to the phone (the whole width shows)', q.fits && fitPct > 20 && fitPct < 40, q.pct);
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v142-kertas-fit.png' });
  for (const w of [360, 390]) {
    await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(150);
    const bar = await p.evaluate(() => ['pvw-x', 'pvw-out', 'pvw-fit', 'pvw-in', 'pvw-print'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().right)));
    check('a ' + w + ' px phone: BALIK, − % +, CETAK all fit on one line', Math.max.apply(null, bar) <= w && bar.join(',') === bar.slice().sort((x, y) => x - y).join(','), bar.join(','));
  }
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(150);
  const pct = async () => Number((/(\d+)%/.exec(await p.textContent('#pvw-fit')) || [])[1]);
  const seen = [fitPct];
  for (let i = 0; i < 6; i++) { await p.click('#pvw-in'); await p.waitForTimeout(80); seen.push(await pct()); }
  check('+ steps more than once: 50, 75, 100, 125, 150, 200 %', seen.slice(1).join(',') === '50,75,100,125,150,200', seen.join(','));
  await p.click('#pvw-in'); await p.waitForTimeout(80);
  check('+ stops at 200 % (no step past the top)', await pct() === 200);
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v142-kertas-200.png' });
  const sc = await p.evaluate(() => { const s = document.getElementById('pvw-st'); return s.scrollWidth > s.clientWidth; });
  check('at 200 % the paper scrolls sideways inside its box to read every column', sc);
  await p.click('#pvw-out'); await p.waitForTimeout(80); const back1 = await pct();
  await p.click('#pvw-out'); await p.waitForTimeout(80); const back2 = await pct();
  check('− steps back: 150 %, then 125 %', back1 === 150 && back2 === 125, back1 + ',' + back2);
  await p.click('#pvw-fit'); await p.waitForTimeout(80);
  check('the % button goes back to fit the screen', await pct() === fitPct);
  for (let i = 0; i < 4; i++) { await p.click('#pvw-out'); await p.waitForTimeout(60); }
  check('− stops at fit (the paper never gets smaller than the screen)', await pct() === fitPct);
  // double tap: 100 %, and again: fit
  const st = await p.locator('#pvw-st').boundingBox();
  await p.mouse.click(st.x + 60, st.y + 60); await p.waitForTimeout(60); await p.mouse.click(st.x + 60, st.y + 60); await p.waitForTimeout(120);
  const dt1 = await pct();
  await p.waitForTimeout(400);
  await p.mouse.click(st.x + 60, st.y + 60); await p.waitForTimeout(60); await p.mouse.click(st.x + 60, st.y + 60); await p.waitForTimeout(120);
  check('a double tap goes to 100 %, a second double tap back to fit', dt1 === 100 && await pct() === fitPct, dt1 + ',' + await pct());
  // pinch: two fingers apart → larger, never past 300 %
  await p.evaluate(() => {
    const el = document.getElementById('pvw-st'), r = el.getBoundingClientRect();
    const T = (id, x, y) => new Touch({ identifier: id, target: el, clientX: r.left + x, clientY: r.top + y });
    const fire = (type, a) => el.dispatchEvent(new TouchEvent(type, { touches: a, targetTouches: a, changedTouches: a, bubbles: true, cancelable: true }));
    fire('touchstart', [T(1, 150, 200), T(2, 200, 200)]);
    fire('touchmove', [T(1, 100, 200), T(2, 250, 200)]);
  });
  await p.waitForTimeout(80); const pin = await pct();
  await p.evaluate(() => {
    const el = document.getElementById('pvw-st'), r = el.getBoundingClientRect();
    const T = (id, x, y) => new Touch({ identifier: id, target: el, clientX: r.left + x, clientY: r.top + y });
    const fire = (type, a) => el.dispatchEvent(new TouchEvent(type, { touches: a, targetTouches: a, changedTouches: a, bubbles: true, cancelable: true }));
    fire('touchmove', [T(1, 0, 200), T(2, 380, 200)]); fire('touchmove', [T(1, -2000, 200), T(2, 2000, 200)]); fire('touchend', []);
  });
  await p.waitForTimeout(80); const pin2 = await pct();
  check('pinch: two fingers apart make it 3 times larger; it stops at 300 %', pin >= fitPct * 2.8 && pin <= fitPct * 3.2 && pin2 === 300, pin + ',' + pin2);

  // CETAK
  await p.click('#pvw-print'); await p.waitForTimeout(250);
  const c = await p.evaluate(() => ({ n: window.__printed, busy: !document.getElementById('pvw-busy').hidden, txt: document.getElementById('pvw-busy').textContent, dis: document.getElementById('pvw-print').disabled }));
  check('CETAK calls the phone\'s print once, and says it can take 10 seconds; CETAK cannot be pressed twice', c.n === 1 && c.busy && /10 saat|10 seconds/.test(c.txt) && c.dis, JSON.stringify(c));
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v142-cetak.png' });
  await p.evaluate(() => window.dispatchEvent(new Event('afterprint'))); await p.waitForTimeout(80);
  const af = await p.evaluate(() => ({ busy: !document.getElementById('pvw-busy').hidden, dis: document.getElementById('pvw-print').disabled, title: document.title }));
  check('when the phone\'s print closes: the note goes, CETAK works again', !af.busy && !af.dis && af.title === 'Estate Book', JSON.stringify(af));
  await p.click('#pvw-x'); await p.waitForTimeout(150);
  check('BALIK closes the paper copy; the Hujan screen is there', await p.evaluate(() => document.getElementById('pvw').hidden) && await p.locator('#rn-box').count() === 1);
  // Android back button (hash change) also closes it
  await p.click('#rn-print'); await p.waitForSelector('#pvw:not([hidden])');
  await p.evaluate(() => { location.hash = 'home'; }); await p.waitForTimeout(250);
  check('the phone\'s back (leaving the screen) closes the paper copy too', await p.evaluate(() => document.getElementById('pvw').hidden));
  // print media: only the print copy, no paper-copy screen
  await p.evaluate(() => document.querySelector('#rn-print') || null);
  await p.emulateMedia({ media: 'print' });
  const pm = await p.evaluate(() => ({ area: getComputedStyle(document.getElementById('print-area')).display, pv: getComputedStyle(document.getElementById('pvw')).display }));
  check('on paper: the print copy shows and the paper-copy screen does not', pm.area === 'block' && pm.pv === 'none', JSON.stringify(pm));
  await p.emulateMedia({ media: 'screen' });
  check('on screen: the print copy itself stays hidden (only the paper copy shows it)', !(await p.isVisible('#print-area')));
  // two pages (the monthly report) show one under the other
  await p.evaluate(() => { window.__printed = 0; EA.ui.printDoc('<section class="pr-pg"><div class="pr-hd"><div><h1>Laporan Tuaian Bulanan</h1></div></div>Muka 1</section><section class="pr-pg">Muka 2</section>', 'Laporan_SSGT_2026-12'); });
  await p.waitForSelector('#pvw:not([hidden])');
  const two = await p.evaluate(() => { const pg = document.querySelectorAll('#pvw-paper .pr-pg'); return { n: pg.length, below: pg.length === 2 && pg[1].getBoundingClientRect().top > pg[0].getBoundingClientRect().bottom, printed: window.__printed }; });
  check('a two-page report shows both pages, one under the other, without printing', two.n === 2 && two.below && two.printed === 0, JSON.stringify(two));
  await p.click('#pvw-x'); await p.waitForTimeout(100);
  // switch off (an estate not Live yet): straight to the phone's print, as before 1.142
  await p.evaluate(() => { window.EA_TEST_NOBARU_kertas = 1; window.__printed = 0; EA.ui.printDoc('<section class="pr-pg">Kedatangan</section>', 'Kedatangan_SSGT_2026-12'); });
  await p.waitForTimeout(200);
  const off = await p.evaluate(() => ({ printed: window.__printed, open: !document.getElementById('pvw').hidden, area: document.getElementById('print-area').textContent, title: document.title }));
  check('Ciri baru off: the print box comes straight away, as before (no paper copy)', off.printed === 1 && !off.open && off.area === 'Kedatangan' && off.title === 'Kedatangan_SSGT_2026-12', JSON.stringify(off));
  await p.evaluate(() => { delete window.EA_TEST_NOBARU_kertas; });
  await p.reload(); await p.waitForTimeout(600);
  await p.evaluate(() => { EA.homePane('rekod'); }); await p.waitForTimeout(300);
  await p.evaluate(() => { window.EA_TEST_NOBARU_kertas = 1; document.querySelector('#pane-rekod [data-rec="hujan"]').click(); }); await p.waitForSelector('#rn-box'); await p.waitForTimeout(700);
  check('Ciri baru off: the Hujan screen is as before (no KALENDAR | BORANG; the day list folded)', await p.locator('.rn-seg').count() === 0 && await p.locator('.rn-more').count() === 1);
  await p.close();
  // every print button uses the one paper copy (Rule 5)
  const fs = require('fs'), src = f => fs.readFileSync(require('path').resolve(__dirname, '..', f), 'utf8');
  const files = ['rooms/field/rain.js', 'rooms/field/people.js', 'rooms/field/history.js'];
  const calls = files.map(f => (src(f).match(/EA\.ui\.printDoc\(/g) || []).length), own = files.filter(f => /window\.print\(/.test(src(f)));
  check('Rule 5: the 4 print buttons (Hujan, Kedatangan, Laporan ×2) all use EA.ui.printDoc; no room calls print itself', calls.join(',') === '1,1,2' && own.length === 0, calls.join(',') + ' ' + own.join(','));

  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL crashed — ' + e.message); process.exitCode = 1; });
