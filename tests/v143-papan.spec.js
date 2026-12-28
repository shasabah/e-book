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
    const p = await cx.newPage(); await p.addInitScript(() => { window.EA_TEST_NOBARU_muka = 1; }); const errs = [], asked = [], reads = [], other = []; p.on('pageerror', e => errs.push(e.message));
    if (o.on !== false) await p.addInitScript(() => { window.EA_TEST_BARU_papan = 1; }); else await p.addInitScript(() => { window.EA_TEST_NOBARU_papan = 1; });
    const live = { 'field-harvest': ['SSGT', 'PTAN'] }; if (o.on !== false) live['baru:papan'] = ['SSGT', 'PTAN'];
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'), sw = { testModeOff: true, live, cleanFrom: '' }; let r = { ok: true, sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates }, sw };
      else if (bd.action === 'todo') { asked.push(bd.estate); r = lists[bd.estate] ? { ok: true, estate: bd.estate, items: lists[bd.estate] } : { ok: false, error: 'busy' }; }
      else if (bd.action === 'late') r = o.late || { ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: [] };
      else if (o.data && ['crop', 'history', 'backlog'].includes(bd.action)) { reads.push(bd.action + ' ' + bd.estate); r = (o.data[bd.estate] || {})[bd.action] || { ok: false, error: 'busy' }; }
      else other.push(bd.action);
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date('2026-11-12T10:30:00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P21')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); });
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1500);
    return { p, cx, errs, asked, reads, other };
  }
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('the office\'s kinds of line were read from its script', kinds.length >= 40, String(kinds.length));

  for (const role of ['Owner', 'HQ', 'Manager']) {
    const s = await session(role, ['SSGT'], { SSGT: all }), p = s.p, titles = await p.$$eval('.pp-t, .pp-it b', a => a.map(x => x.textContent));
    const missing = kinds.filter(k => titles.filter(x => x === 'Baris ' + k || x === 'Line ' + k).length !== 1);
    check(role + ': every kind of line is on the page, once', !missing.length, missing.join(' '));
    check(role + ': one job first, the most urgent that has a button', (await p.$$('.pp-hero')).length === 1 && (await p.$('.pp-hero.p1')) !== null);
    check(role + ': the old box and greeting are not shown twice', !(await p.isVisible('#todo')) && !(await p.isVisible('#home-main > .greet')));
    check(role + ': the bar has the four tabs and + Kunci, and the same count as the page', (await p.$$('#home-bar [data-pane]')).length === 4 && await p.isVisible('#pp-kk') && Number(await p.textContent('#home-bar .tab-n')) === await p.evaluate(() => document.querySelectorAll('.pp-hero, .pp-it[data-i]').length));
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

  // ---------- step 2: tonnes, estates, team, calendar ----------
  const row = (w, m, k) => ({ worker_id: w, muster: m, task_code: k });
  const day = (date, x) => Object.assign({ date, chits: [{ at: '06:20', rows: [row('H1', 'H', 'HA'), row('H1', 'H', 'LF'), row('H2', 'H', 'MAN'), row('H3', 'T', '')] }], work: [{ task: 'HA' }], harvest: 100, lorries: [{ dn: '1', ticket: { mt: 5 } }], tickets: [], close: 'closed' }, x);
  const nov = (mt, budget) => ({ months: [{ month: '2026-10', mt: 999 }, { month: '2026-11', mt }], budget: budget ? { mt: budget, abw: 19, days: 25 } : null, harvesters: [] });
  const DATA = {
    SSGT: { crop: Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30' }, nov(80, 250)),
      history: { ok: true, at: '2026-11-12 10:30', days: [day('2026-11-12', { close: 'open', lorries: [], work: [] }), day('2026-11-11', { lorries: [{ dn: '8', ticket: null }], close: 'open' }), day('2026-11-10', {})] },
      backlog: { ok: true, field: [], fieldTotal: 120, ramp: { bunches: 80 } } },
    PTAN: { crop: Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30', areas: { SPLT: nov(30, 100), PJSB: nov(7, 0) } }, nov(37, 100)),
      history: { ok: true, at: '2026-11-12 10:30', days: [] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } } };
  const LATE = { ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: [{ estate: 'SSGT', staff: 'Staf Contoh', clerk: 'Kerani Contoh', manager: 'Pengurus Contoh', board: { chit: 'ok', close: 'no', ticket: 'no', fruit: 'ok' }, items: [{ id: 'TH:2026-11-11', kind: 'TH', who: 'Staf Contoh', bm: 'Hari 11/11 belum ditutup' }] }] };
  const TD = { SSGT: [L('TH:2026-11-11', 1, 'Hari Sugut', '#workers'), L('JA:7', 2, 'Kerja lain', '')], PTAN: [] };
  for (const w of [360, 1280]) {
    s = await session('Owner', ['SDK', 'SSGT', 'PTAN'], TD, { data: DATA, late: LATE, w }); p = s.p; await p.waitForTimeout(2500);
    const mt = await p.textContent('#pp-mt');
    // Nov 2026: 25 working days, 10 to the 12th = 0.4. Budgets 250 + 100 = 350, due 140; tonnes with a budget 80 + 30 = 110 = 79%. TKRS (7 t, no budget) is in the total only.
    check(w + ': tonnes: the total has every area; the % counts only areas with a budget, by working days', /117\.0/.test(mt) && /79%/.test(mt) && /140\.0/.test(mt) && /350\.0/.test(mt), mt);
    check(w + ': tonnes: the area with no budget is named', /(Bajet belum dimuat|Budget not loaded): ([^(]+)/.test(mt) && !/Sugut/.test(mt.split(/Bajet belum dimuat|Budget not loaded/)[1]), mt);
    const ch = await p.$$eval('#pp-est .pp-es', a => a.map(e => [...e.querySelectorAll('.pp-ch > span')].map(x => x.className).join()));
    check(w + ': the five marks of the last working day: ticket and close missing at Sugut; no chit at Paitan', ch[0] === 'ok,ok,ok,no,no' && ch[1] === 'no,wait,wait,wait,wait', ch.join(' | '));
    const e0 = await p.textContent('#pp-est .pp-es');
    check(w + ': today: chit time, men counted once, harvesters, fruit left', /06:20/.test(e0) && /2\/3/.test(e0) && /1 (penuai|harvesters)/.test(e0) && /120/.test(e0) && /80/.test(e0), e0);
    const tm = await p.textContent('#pp-team');
    check(w + ': the team: late first, the others folded as on time', /^Staf Contoh/.test(tm) && /1 (lewat|late)/.test(tm) && !(await p.isVisible('#pp-team details .pp-it')) && /Kerani Contoh/.test(tm), tm);
    check(w + ': the old follow-up card is not shown twice', !(await p.isVisible('#late')));
    check(w + ': no sideways scrolling', await wide(p) <= 0, String(await wide(p)));
    check(w + ': each number is asked for once, and nothing is ever sent', new Set(s.reads).size === s.reads.length && s.reads.length === 6 && !s.other.some(a => /save|answer|direct|switch/i.test(a)), s.reads.join(' | ') + ' // ' + s.other.join());
    await p.screenshot({ path: path.join(out, 'papan2-' + w + '.png'), fullPage: true });
    await p.click('#pp-late'); await p.waitForTimeout(150); check(w + ': the list opens the same follow-up, with its WhatsApp buttons', await p.isVisible('#sheet .lt-wa') && await p.isVisible('#lt-board')); await p.evaluate(() => EA.ui.closeSheet());
    await p.click('[data-pt="cal"]');
    const cal = await p.textContent('#papan');
    check(w + ': calendar: the late line on its own day, the other line today, each once', (cal.match(/Hari Sugut/g) || []).length === 1 && (cal.match(/Kerja lain/g) || []).length === 1 && await p.isVisible('[data-cd="2026-11-11"] i.late') && await p.isVisible('[data-cd="2026-11-12"] i'), cal);
    await p.screenshot({ path: path.join(out, 'papan2-cal-' + w + '.png') });
    await p.click('[data-cm="2026-12"]'); await p.click('[data-cd="2026-12-25"]');
    check(w + ': calendar: a public holiday shows on its day', /Cuti umum|Public holiday/.test(await p.textContent('#papan .pp-list')) && await wide(p) <= 0);
    await p.click('[data-pt="today"]'); await p.click('#pp-est .pp-es >> nth=1'); await p.waitForTimeout(200);
    check(w + ': a tap on an estate opens its day by day record', await p.evaluate(() => location.hash === '#field-harvest/history' && EA.currentEstate() === 'PTAN'));
    check(w + ': no page errors', !s.errs.length, s.errs.join(' | ')); await s.cx.close();
  }
  s = await session('HQ', ['SDK', 'SSGT'], TD, { data: DATA, late: LATE }); p = s.p; await p.waitForTimeout(1500);
  // working days before Thu 12 Nov: 2-7, 9-11 = 9; only the 10th has every step done
  check('HQ: her number is complete days, not tonnes', /^1 \/ 9/.test((await p.textContent('#pp-days')).trim()) && !(await p.$('#pp-mt')), await p.textContent('#pp-days')); await s.cx.close();
  s = await session('Manager', ['SSGT'], TD, { data: DATA, late: LATE }); p = s.p; await p.waitForTimeout(1500);
  check('Manager: tonnes and his estate; the follow-up stays with the Owner and HQ', await p.isVisible('#pp-mt') && await p.isVisible('#pp-est') && !(await p.$('#pp-late')) && !(await p.$('#pp-team'))); await s.cx.close();
  s = await session('Owner', ['SSGT'], TD, { data: {} }); p = s.p; await p.waitForTimeout(800);
  check('office busy: the page says not loaded, never a zero, and does not ask again and again', /Belum dimuat|Not loaded yet/.test(await p.textContent('#pp-mt')) && /Belum dimuat|Not loaded yet/.test(await p.textContent('#pp-est')) && s.reads.length <= 1, s.reads.length + ' ' + await p.textContent('#pp-mt'));
  const c = await p.evaluate(() => { const f = (d, x, o) => EA.dayChain(d, x, o).map(s => s.st).join(); const d = { chits: [{}], work: [], harvest: 0 };
    return [f(d, '2026-11-11'), f(d, '2026-11-12', { nextMorning: true }), f({ chits: [{}], work: [{}], harvest: 0, close: 'closed' }, '2026-11-11'), f({ chits: [{}], work: [{}], harvest: 9, lorries: [{ ticket: null }] }, '2026-11-12')]; });
  check('the marks: work missing; Meliau\'s next-morning work waits; a day with no harvest has no DN or ticket; today\'s ticket is not late', c.join(' ') === 'ok,no,wait,wait,wait ok,wait,wait,wait,wait ok,ok,none,none,ok ok,ok,ok,wait,wait', c.join(' ')); await s.cx.close();

  s = await session('Owner', ['SSGT'], { SSGT: [L('DN:1', 1, 'Tiket A', '#field-harvest/ticket'), L('DN:2', 1, 'Tiket B', '#field-harvest/ticket'), L('WK:1', 1, 'Pekerja', '#workers'), L('DN:3', 3, 'Tiket C', '#field-harvest/ticket')] }, { data: DATA, late: LATE }); p = s.p; await p.waitForTimeout(1500);
  check('+ Kunci: the red count is the late key-ins only', (await p.textContent('#pp-kk .pp-kn')) === '2', await p.textContent('#pp-kk'));
  // no signal: the page draws again from what the phone holds
  const before = await p.textContent('#papan .pp-cols'); await s.cx.setOffline(true);
  await p.evaluate(() => { document.getElementById('papan').innerHTML = ''; EA.renderHome(); }); await p.waitForTimeout(300);
  check('no signal: the same page, from the phone', (await p.textContent('#papan .pp-cols')) === before && /setakat|as at/.test(before));
  await p.evaluate(() => { EA.local.set('ea.papanAt', {}); Object.keys(localStorage).filter(k => /fh\.(crop|hist|backlog)/.test(k)).forEach(k => localStorage.removeItem(k)); EA.renderHome(); });
  check('no signal and nothing kept: it says not loaded, no error', /Belum dimuat|Not loaded yet/.test(await p.textContent('#pp-mt')) && !s.errs.length, s.errs.join()); await s.cx.setOffline(false); await s.cx.close();
  // dark mode: every word readable on its own ground (contrast 4.5, or 3 for large)
  s = await session('Owner', ['SSGT', 'PTAN'], TD, { data: DATA, late: LATE }); p = s.p; await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(2500);
  const low = () => p.evaluate(() => { const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    const bg = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > .9) return c; } return [0, 0, 0, 1]; };
    return [...document.querySelectorAll('#papan *, #home-bar *, #top *, #sync *')].filter(e => e.checkVisibility() && !e.closest('button:disabled') && !e.closest('.pp-sr') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => { const s = getComputedStyle(e), a = lum(rgb(s.color)), b = lum(bg(e)), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && s.fontWeight >= 700); return r < (big ? 3 : 4.5) ? e.className + ' "' + e.textContent.trim().slice(0, 20) + '" ' + r.toFixed(1) : ''; }).filter(Boolean); });
  let lw = await low(); check('dark mode: Hari ini is readable', !lw.length, lw.join(' | ')); await p.screenshot({ path: path.join(out, 'dark.png'), fullPage: true });
  await p.click('[data-pt="cal"]'); lw = await low(); check('dark mode: Kalendar is readable', !lw.length, lw.join(' | '));
  await p.emulateMedia({ colorScheme: 'light' }); lw = await low(); check('light: Kalendar is readable', !lw.length, lw.join(' | '));
  await p.click('[data-pt="today"]'); lw = await low(); check('light: Hari ini is readable', !lw.length, lw.join(' | ')); await s.cx.close();

  // off, and the positions of Part B
  s = await session('Owner', ['SSGT'], { SSGT: all }, { on: false }); p = s.p;
  check('switch off: Hari ini as before', !(await p.isVisible('#papan')) && await p.isVisible('#todo') && await p.isVisible('#home-main > .greet') && !(await p.$('#pp-kk')) && (await p.$$('#todo .td-it')).length === all.length && !(await p.evaluate(() => document.body.classList.contains('papan-on')))); await s.cx.close();
  for (const role of ['Staff', 'Clerk']) { s = await session(role, ['SSGT'], { SSGT: [L('ZZ:1', 2, 'Baris', '')] }); check(role + ': not in Part A, page as before', !(await s.p.isVisible('#papan')) && await s.p.isVisible('#todo') && !(await s.p.$('#pp-kk'))); await s.cx.close(); }
  await b.close();
})();
