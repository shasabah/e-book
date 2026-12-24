// E-Book test: Papan pemuka, Part B (Brief_Papan_Pemuka v1.0, signed 24 Dec 2026). The first page of the staff in charge
// and the clerk, estate by estate: who keys what comes from the office's own switches (Kerani isi Kerja, Kerani isi DN),
// every key-in tile opens today's screen, nobody sees a step that is not theirs, and with the switch off all is as before.
// Made-up people only.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const path = require('path'), out = process.argv[2] || '/tmp';
const L = (id, p, bm, go, x) => Object.assign({ id, p, ic: '!', bm, en: bm, sub: '', go }, x);
const day = (date, x) => Object.assign({ date, chits: [{ at: '06:20', rows: [{ worker_id: 'H1', muster: 'H', task_code: 'HA' }] }], work: [{ task: 'HA' }], harvest: 100, lorries: [{ dn: '1', ticket: { mt: 5 } }], tickets: [], close: 'closed' }, x);
const crop = (tickets, budget, areas) => ({ ok: true, at: '2026-11-12 08:00', month: '2026-11', harvesters: [], months: [{ month: '2026-11', mt: 80 }], tickets, budget, areas });
const DATA = (e, x) => ({ crop: crop([{ date: '2026-11-11', nett: 9 }, { date: '2026-11-11', nett: 3 }, { date: '2026-11-10', nett: 50 }], { mt: 250, days: 25, abw: 19 }), history: { ok: true, at: '2026-11-12 08:00', days: [day('2026-11-11', x), day('2026-11-10'), day('2026-11-09')] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } });
(async () => {
  const b = await chromium.launch();
  async function session(role, estates, o = {}) {
    const cx = await b.newContext({ viewport: { width: o.w || 360, height: 740 }, timezoneId: 'Asia/Kuching' }), p = await cx.newPage(), errs = [], other = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(on => { window[on ? 'EA_TEST_BARU_papan' : 'EA_TEST_NOBARU_papan'] = 1; }, o.on !== false);
    const live = { 'field-harvest': ['SSGT', 'PTAN', 'MELU'] }; if (o.on !== false) live['baru:papan'] = ['SSGT', 'PTAN', 'MELU'];
    const sw = { testModeOff: true, live, cleanFrom: '', keraniKerja: ['MELU'], keraniDn: ['MELU'] };
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'); let r = { ok: true, sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates }, sw };
      else if (bd.action === 'todo') r = { ok: true, estate: bd.estate, items: (o.todo || {})[bd.estate] || [] };
      else if (['crop', 'history', 'backlog'].includes(bd.action)) r = ((o.data || {})[bd.estate] || {})[bd.action] || { ok: false, error: 'busy' };
      else other.push(bd.action);
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date(o.now || '2026-11-12T10:30:00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(([e, ls]) => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S('ea.phone', 'P21'); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); S('ea.estate', e); S('ea.asked', { code: 'X-1', day: '2026-11-12' }); Object.keys(ls).forEach(k => S(k, ls[k])); }, [estates[0], o.ls || {}]);
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(2000);
    return { p, cx, errs, other };
  }
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const tiles = (p, box) => p.$$eval((box || '#papan') + ' .pp-tiles [data-key]', a => a.map(x => x.dataset.key).join(' '));
  const six = e => ['rain', 'chit', 'work', 'ramp', 'close', 'plan'].map(k => e + '|' + k).join(' ');
  const HASH = { rain: '#field-harvest', chit: '#field-harvest', work: '#field-harvest/work', ramp: '#field-harvest/collect', close: '#field-harvest/close', plan: '#field-harvest', ticket: '#field-harvest/ticket', workers: '#workers' };
  const CHIT = (e, x) => Object.assign({ chit: e + '-T', date: '2026-11-12', estate: e, confirmedAt: '06:05', rain_mm: '8', rain_time: '18-24', jobs: [{ key: 'j1', task: 'HA', block: '04' }], rows: [{ worker_id: 'W1', muster: 'H', task_code: 'HA' }] }, x);

  // ---------- who sees which key-in ----------
  for (const [role, est, want, name] of [['Staff', ['SSGT'], six('SSGT'), 'Sugut staff: six steps'], ['Staff', ['PTAN'], six('PTAN'), 'Paitan staff: six steps'],
    ['Staff', ['MELU'], 'MELU|rain MELU|chit MELU|close MELU|plan', 'Meliau staff: rain, chit, close, plan; the clerk keys the work and the DN'],
    ['Clerk', ['MELU'], 'MELU|work MELU|ramp MELU|ticket MELU|workers', 'Meliau clerk: work, DN, ticket, workers'],
    ['Clerk', ['SSGT', 'PTAN'], 'SSGT|ticket SSGT|workers PTAN|ticket PTAN|workers', 'the clerk of two estates: ticket and workers, for each estate']]) {
    const s = await session(role, est, { data: { SSGT: DATA('SSGT'), PTAN: DATA('PTAN'), MELU: DATA('MELU') } }), p = s.p;
    check(name, (await tiles(p)) === want, await tiles(p));
    if (est.length > 1) check('  each estate is named above its own tiles', (await p.$$eval('#papan .pp-h3', a => a.map(x => x.textContent).join())) === 'Sugut,Paitan');
    await p.click('#pp-kk'); check('  + Kunci offers the same', (await tiles(p, '#sheet')) === want && await p.isVisible('#pp-rep'), await tiles(p, '#sheet'));
    const more = await p.$$eval('#sheet .pp-two [data-key]', a => a.map(x => x.dataset.key.split('|')[1]).join());
    check('  "Lagi" for this person', more.replace(',durian', '') === (role === 'Clerk' ? 'mills' : est[0] === 'MELU' ? 'work,ramp,leave' : 'leave'), more);
    await p.evaluate(() => EA.ui.closeSheet());
    for (const k of want.split(' ')) {
      await p.click('#papan .pp-tiles [data-key="' + k + '"]'); await p.waitForTimeout(150);
      const r = await p.evaluate(() => [location.hash, EA.currentEstate(), !document.getElementById('room').hidden, /tidak dapat dibuka|could not open/.test(document.getElementById('room').textContent)]);
      check('  ' + k + ' opens today\'s screen, on that estate', r[0] === HASH[k.split('|')[1]] && r[1] === k.split('|')[0] && r[2] && !r[3], r.join());
      await p.evaluate(e => { EA.ui.closeSheet(); localStorage.removeItem('fh.draft2'); location.hash = ''; localStorage.setItem('ea.estate', JSON.stringify(e)); }, est[0]); await p.waitForTimeout(150); await p.evaluate(() => EA.renderHome());
    }
    check('  the old steps, box and buttons are not shown twice', !(await p.isVisible('#today')) && !(await p.isVisible('#todo')) && !(await p.isVisible('#work-screens')));
    check('  no sideways scrolling, no page errors, nothing sent', await wide(p) <= 0 && !s.errs.length && !s.other.some(a => /save|answer|direct/i.test(a)), await wide(p) + ' ' + s.errs.join(' | ') + s.other.join());
    await p.screenshot({ path: path.join(out, 'staf-' + role + '-' + est.join('') + '.png'), fullPage: true }); await s.cx.close();
  }

  // ---------- what comes first ----------
  let s = await session('Staff', ['SSGT'], { data: { SSGT: DATA('SSGT') } }), p = s.p;
  check('no chit yet: the chit is the one job first', /[Cc]hit/.test(await p.textContent('.pp-hero .pp-t')) && await p.isVisible('#pp-go'), await p.textContent('.pp-hero')); await s.cx.close();
  s = await session('Staff', ['SSGT'], { data: { SSGT: DATA('SSGT') }, ls: { 'fh.chits2': [CHIT('SSGT')] }, todo: { SSGT: [L('LF:1', 3, 'Untuk makluman sahaja', '#workers')] } }); p = s.p;
  check('nothing late: the next step of the day comes first, the note stays under "Selepas itu"', /Kerja|Work/.test(await p.textContent('.pp-hero .pp-t')) && /Untuk makluman sahaja/.test(await p.textContent('.pp-list')), await p.textContent('#papan'));
  check('finished steps are ticked', (await p.$$eval('.pp-key.ok', a => a.map(x => x.dataset.key.split('|')[1]).join())) === 'rain,chit');
  await p.click('.pp-hero [data-key]'); await p.waitForTimeout(150); check('its button opens the screen', await p.evaluate(() => location.hash) === '#field-harvest/work'); await s.cx.close();
  s = await session('Staff', ['MELU'], { data: { MELU: DATA('MELU') }, ls: { 'fh.chits2': [CHIT('MELU')] } }); p = s.p;
  check('Meliau after the chit: plan tomorrow is next, never the clerk\'s work or a close that waits for her', /Rancang|Plan/.test(await p.textContent('.pp-hero .pp-t')), await p.textContent('.pp-hero'));
  check('Meliau staff also sees the month against budget (the manager\'s number); his login is still Staff', await p.isVisible('#pp-mt') && await p.evaluate(() => EA.currentUser().role) === 'Staff'); await s.cx.close();
  const ASK = { ask: [['Tiada isyarat', 'No signal'], ['Lain-lain', 'Other']], st: 'new' };
  s = await session('Clerk', ['SSGT', 'PTAN'], { data: { SSGT: DATA('SSGT', { lorries: [{ dn: '1', ticket: null }, { dn: '2', ticket: null }] }), PTAN: DATA('PTAN') }, todo: { SSGT: [], PTAN: [L('DN:P', 1, 'Tiket Paitan lewat', '#field-harvest/ticket', ASK)] } }); p = s.p;
  check('clerk: a late line of her other estate comes first, with the estate\'s name', /Tiket Paitan lewat/.test(await p.textContent('.pp-hero')) && /Paitan/.test(await p.textContent('.pp-hero small')) && /belum dijawab|Not answered|not answered/.test(await p.textContent('.pp-hero')));
  check('clerk: the ticket tile counts the lorries waiting, red after 10 am', /2/.test(await p.textContent('[data-key="SSGT|ticket"]')) && (await p.$('[data-key="SSGT|ticket"].no')) !== null && (await p.$('[data-key="PTAN|ticket"].ok')) !== null, await p.textContent('#papan .pp-tiles'));
  check('the page never says the whole day is done to someone who still keys', !/Semua siap|All done/.test(await p.textContent('#papan')));
  check('clerk: complete days, not tonnes', await p.isVisible('#pp-days') && !(await p.$('#pp-mt')) && !(await p.$('#pp-day')));
  check('clerk: this week needs both estates complete', (await p.$$eval('.pp-wk > span', a => a.map(x => x.className.split(' ')[0]).join())) === 'ok,ok,no,wait,wait,wait,none', await p.$$eval('.pp-wk > span', a => a.map(x => x.className).join()));
  await p.click('[data-ask="PTAN"]'); await p.waitForTimeout(150); check('JAWAB opens the same two questions', /Tiket Paitan lewat/.test(await p.textContent('#sheet')) && await p.isVisible('#sheet .aq-why')); await s.cx.close();

  // Rancang cuti: the button lands on "Rancang hari lain", with a chit made and without
  for (const made of [true, false]) {
    s = await session('Staff', ['SSGT'], { ls: Object.assign({ 'ea.people.SSGT': [{ worker_id: 'W1', estate: 'SSGT', name: 'Pekerja Contoh', job: 'HARVESTER', active: 'Y' }], 'ea.people.at': Date.now() }, made ? { 'fh.chits2': [CHIT('SSGT')] } : {}) }); p = s.p;
    await p.click('#pp-kk'); await p.click('#sheet [data-key="SSGT|leave"]'); await p.waitForTimeout(700);
    const y = await p.evaluate(() => { const e = document.getElementById('fh-plan'); return e ? e.getBoundingClientRect().top : -1; });
    check('Rancang cuti, chit ' + (made ? 'made' : 'not made') + ': the button to plan another day is on the screen', y > 0 && y < 700, String(y)); await s.cx.close();
  }
  s = await session('Staff', ['SSGT'], { data: { SSGT: DATA('SSGT') }, ls: { 'fh.chits2': [CHIT('SSGT')] }, todo: { SSGT: [L('TH:1', 1, 'Satu', '#field-harvest/close'), L('FO:1', 1, 'Dua lewat', '#field-harvest/collect')] } }); p = s.p;
  check('a second late line stands above the numbers, not under them', await p.evaluate(() => { const l = [...document.querySelectorAll('.pp-list .pp-it b')].find(x => x.textContent === 'Dua lewat'); return l.getBoundingClientRect().top < document.getElementById('pp-day').getBoundingClientRect().top; })); await s.cx.close();

  // ---------- numbers ----------
  s = await session('Staff', ['SSGT'], { data: { SSGT: DATA('SSGT', { lorries: [{ dn: '1', ticket: { mt: 9 } }, { dn: '2', ticket: null }] }) } }); p = s.p;
  let t = await p.textContent('#pp-day'); check('staff: tonnes of the last working day against a day\'s need (12 of 250/25 = 10), and the ticket still missing is said', /12\.0/.test(t) && /120%/.test(t) && /10\.0/.test(t) && /1 (lori|lorr)/.test(t), t); await s.cx.close();
  s = await session('Staff', ['PTAN'], { data: { PTAN: Object.assign(DATA('PTAN'), { crop: crop([{ date: '2026-11-11', nett: 6 }], { mt: 100, days: 25 }, { SPLT: { budget: { mt: 100, days: 25 } }, PJSB: { budget: { mt: 200, days: 25 } } }) }) } }); p = s.p;
  t = await p.textContent('#pp-day'); check('Paitan group: a day\'s need adds every area\'s budget (4 + 8 = 12)', /50%/.test(t) && /12\.0/.test(t), t); await s.cx.close();
  s = await session('Staff', ['SSGT'], { data: { SSGT: Object.assign(DATA('SSGT', { lorries: [{ dn: '2', ticket: null }] }), { crop: crop([], { mt: 250, days: 25 }) }) } }); p = s.p;
  t = await p.textContent('#pp-day'); check('no ticket yet: it says so, never 0 tonnes in red', /belum ada tiket|without a ticket/.test(t) && !/(^|[^\d])0\.0/.test(t) && !/%/.test(t), t); await s.cx.close();
  s = await session('Staff', ['SSGT'], { now: '2026-12-24T09:00:00+08:00', ls: { 'ea.asked': { code: 'X-1', day: '2026-12-24' } } }); p = s.p;
  check('the next 7 days name the public holiday', /Cuti umum|Public holiday/.test(await p.textContent('#papan')) && /25\/12/.test(await p.textContent('#papan')));
  check('nothing loaded: said, no error', /Belum dimuat|Not loaded yet/.test(await p.textContent('#pp-day')) && !s.errs.length, s.errs.join()); await s.cx.close();
  s = await session('Staff', ['SSGT'], { now: '2026-11-15T09:00:00+08:00', ls: { 'ea.asked': { code: 'X-1', day: '2026-11-15' } } }); p = s.p;
  check('Sunday: no step is pushed', !(await p.$('.pp-hero')));
  await p.click('#pp-kk'); check('Sunday: work on a rest day has its own button in "Lagi"', await p.isVisible('#sheet [data-key="SSGT|sun"]')); await s.cx.close();

  // ---------- the plain page, the laptop, and off ----------
  for (const role of ['Mandor', 'Store', 'Worker']) { s = await session(role, ['SSGT']); p = s.p; check(role + ': a plain page, no key-in, no error', /Tiada yang tunggu anda|Nothing waits/.test(await p.textContent('#papan')) && !(await p.$('.pp-tiles')) && !(await p.$('.pp-un')) && !s.errs.length, await p.textContent('#papan') + s.errs.join()); await s.cx.close(); }
  for (const role of ['Staff', 'Clerk']) {
    s = await session(role, ['SSGT'], { w: 1280, data: { SSGT: DATA('SSGT') } }); check(role + ': laptop, no sideways scrolling', await wide(s.p) <= 0); await s.p.screenshot({ path: path.join(out, 'staf-lap-' + role + '.png'), fullPage: true }); await s.cx.close();
    s = await session(role, ['SSGT'], { on: false, todo: { SSGT: [L('ZZ:1', 2, 'Baris', '')] } }); p = s.p;
    check(role + ': switch off, page as before', !(await p.isVisible('#papan')) && await p.isVisible('#todo') && !(await p.$('#pp-kk')) && (role === 'Staff' ? await p.isVisible('#today') : await p.isVisible('#work-screens'))); await s.cx.close();
  }
  await b.close();
})();
