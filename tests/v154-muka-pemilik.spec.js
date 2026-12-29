// E-Book test: Muka depan Pemilik (Brief_Muka_Depan_Pemilik v1.0, signed 28 Dec 2026). The Owner's first page: the number
// counts only his own decisions, late work stands under the person, and no line of the old list is lost. Made-up people only.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), out = process.argv[2] || '/tmp';
const kinds = [...new Set([...fs.readFileSync(path.resolve(__dirname, '..', 'server', 'core.gs'), 'utf8').matchAll(/id: '([A-Z]{2}):/g)].map(m => m[1]))];
const L = (id, p, bm, sub, go) => ({ id, p, ic: '!', bm, en: bm.replace(/^Tersangkut/, 'Stuck'), sub: sub || '', go: go || '', ref: id });
(async () => {
  const b = await chromium.launch();
  async function session(role, estates, lists, o = {}) {
    const cx = await b.newContext({ viewport: { width: o.w || 360, height: 740 }, timezoneId: 'Asia/Kuching' });
    const p = await cx.newPage(), errs = [], sent = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(k => { window.EA_TEST_BARU_papan = 1; window[k] = 1; }, o.off ? 'EA_TEST_NOBARU_muka' : 'EA_TEST_BARU_muka');
    const live = { 'field-harvest': ['SSGT', 'PTAN'], 'baru:papan': ['SSGT', 'PTAN'] }; if (!o.off) live['baru:muka'] = ['SSGT', 'PTAN'];
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'), sw = { testModeOff: true, live, cleanFrom: '' }; let r = { ok: true, sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates }, sw };
      else if (bd.action === 'todo') r = lists[bd.estate] ? { ok: true, estate: bd.estate, items: lists[bd.estate] } : { ok: false, error: 'busy' };
      else if (bd.action === 'late') r = o.late || { ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: [] };
      else sent.push(bd.action);
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date('2026-11-12T10:30:00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P21')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); localStorage.setItem('ea.estate', JSON.stringify('SSGT')); });
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1800);
    return { p, cx, errs, sent };
  }
  const wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const est = (estate, staff, clerk, manager) => ({ estate, staff, clerk, manager, board: { chit: 'ok', close: 'no', ticket: 'no', fruit: 'ok' }, items: [] });
  const LATE = { ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: [est('SSGT', 'Staf Satu', 'Kerani Satu', 'Pengurus Satu'), est('PTAN', 'Staf Dua', 'Kerani Satu', 'Pengurus Satu')] };
  const num = async p => Number((await p.textContent('.pp-h1')).trim().split(' ')[0]);
  const card = (p, n) => p.locator('.pp-who', { has: p.locator('summary b', { hasText: new RegExp('^' + n + '$') }) });

  // 1. every kind the office can send is still on the page, once, in one of the parts; a kind nobody knows is his
  const all = kinds.concat(['ZZ']).map((k, i) => L(k + ':' + k + 'x', 1 + i % 4, 'Baris ' + k, 'Butiran ' + k, i % 3 ? '' : '#workers'));
  let s = await session('Owner', ['SSGT'], { SSGT: all }, { late: LATE }), p = s.p;
  const LRok = await p.evaluate(() => /1 (kerja perlu kadar|job needs a pay rate)/.test(document.getElementById('pp-mine').textContent));
  const shown = (await p.$$eval('#papan .pp-it > span:not(.pp-ar)', a => a.map(x => x.textContent))).join(' | ');   // joined lines name each other in the line under
  const miss = kinds.concat(['ZZ']).filter(k => k !== 'LR' && shown.split('Baris ' + k).length !== 2);
  check('every kind of line is found on the page, once', kinds.length >= 40 && !miss.length && LRok, miss.join(' ') + ' LR ' + LRok);
  const top = await p.$$eval('#pp-mine .pp-it b', a => a.map(x => x.textContent));
  check('his decisions are his: dose, Sunday work, name fix, new mill, help, and any kind the page does not know', ['DA', 'SA', 'FX', 'ML', 'HP', 'ZZ'].every(k => top.includes('Baris ' + k)), top.join());
  check('late work and information are never in his number', !['ST', 'SJ', 'SD', 'SF', 'SP', 'RO', 'FW', 'TO', 'LF', 'WD', 'MO', 'DN', 'TL', 'HQ', 'PH', 'PE'].some(k => top.includes('Baris ' + k)), top.join());
  check('the number is the lines under it, and the badge on Hari ini is the same', await num(p) === top.length && Number(await p.textContent('#home-bar .tab-n')) === top.length, await num(p) + ' ' + top.length);
  check('no page errors, nothing is sent, no sideways scrolling', !s.errs.length && !s.sent.some(a => /save|answer|direct|switch/i.test(a)) && await wide(p) <= 0, s.errs.join() + s.sent.join());
  await s.cx.close();

  // 2. a day like 28 December
  const SG = [L('TO:2026-11-03', 1, 'Tersangkut: hari 3/11 belum ditutup (9 hari)'), L('OW:TH:2026-11-05', 1, 'Tersangkut: Hari 5/11 belum ditutup', 'Staf Satu: belum jawab'), L('TO:2026-11-05', 1, 'Tersangkut: hari 5/11 belum ditutup (7 hari)'),
    L('OW:LF:2026-11-06', 1, 'Tersangkut: Buah gugur 6/11 belum diisi'), L('LF:2026-11-06', 1, 'Buah gugur 6/11 belum diisi'),
    L('DN:T1', 1, 'Tersangkut: tiket DN 8001 belum dikunci', '', '#field-harvest/ticket'), L('DN:T2', 1, 'Tersangkut: tiket DN 8002 belum dikunci', '', '#field-harvest/ticket'),
    L('ST:W1', 1, 'Tersangkut: Pekerja Satu menunggu Pengurus', 'Sejak 11/11 (1 hari)', '#workers'), L('MT:C:2026-11-09', 2, 'Sahkan minit mesyuarat'), L('PH:2026-11-12', 3, '2 telefon tidak hantar'), L('PE:2026-11-12', 3, '1 masalah telefon baru'), L('HQ:R1', 2, 'SELESAI: Pekerja Tiga', '', '#workers'), L('TL:2026-11-11', 4, 'Petak 11/11')];
  const PT = [L('PH:2026-11-12', 3, '2 telefon tidak hantar'), L('PE:2026-11-12', 3, '1 masalah telefon baru'), L('LR:PTAN:BUS', 2, '1 kerja tiada kadar')];
  s = await session('Owner', ['SDK', 'SSGT', 'PTAN'], { SSGT: SG, PTAN: PT }, { late: LATE }); p = s.p;
  const days = await p.evaluate(() => (EA.lists.tasks.find(x => x.pay === 'day') || {}).code);
  const c1 = await card(p, 'Staf Satu').innerText();
  check('two closed-late days are one line with their dates, and one told twice is counted once', await card(p, 'Staf Satu').locator('.pp-wn').textContent() === '3' && /(Close 2 days|Tutup 2 hari)[\s\S]*3\/11, 5\/11/.test(await card(p, 'Staf Satu').textContent()), c1);
  check('the clerk has her tickets, joined', await card(p, 'Kerani Satu').locator('.pp-wn').textContent() === '2' && /DN 8001, DN 8002/.test(await card(p, 'Kerani Satu').textContent()));
  check('a clerk of two estates has one card with both', await card(p, 'Kerani Satu').count() === 1 && /Sugut.*Paitan/.test(await card(p, 'Kerani Satu').textContent()));
  check('the most late stands first; nothing late is a green 0', /^Staf Satu/.test(await p.textContent('#pp-people .pp-who summary')) && await card(p, 'Staf Dua').locator('.pp-wn.g').textContent() === '0');
  check('a worker change of one day and the meeting\'s minutes are the manager\'s, not yet his', await card(p, 'Pengurus Satu').locator('.pp-wn').textContent() === '2' && !/Pengurus Satu/.test(await p.textContent('#pp-mine')));
  check('phone lines of two estates are shown once, folded and not counted', (await p.textContent('#papan')).split('2 telefon tidak hantar').length === 2 && !(await p.isVisible('text=2 telefon tidak hantar')));
  check('only the job that needs a rate is his', await num(p) === 1, await p.textContent('.pp-h1'));
  await p.screenshot({ path: path.join(out, 'muka-1.png'), fullPage: true });
  await card(p, 'Staf Satu').locator('summary').click(); await p.waitForTimeout(150);
  check('a tap on a name opens the list, no sideways scrolling', await p.isVisible('text=3/11, 5/11') && await wide(p) <= 0);
  await p.screenshot({ path: path.join(out, 'muka-2.png'), fullPage: true });
  await p.evaluate(() => EA.renderHome()); await p.waitForTimeout(200); check('it stays open when the page is drawn again', await p.isVisible('text=3/11, 5/11'));
  await card(p, 'Kerani Satu').locator('summary').click(); await card(p, 'Kerani Satu').locator('button.pp-it').click(); await p.waitForTimeout(200);
  check('a tap on a line opens what it opened before', await p.evaluate(() => location.hash === '#field-harvest/ticket'));
  await p.evaluate(() => { location.hash = ''; }); await p.waitForTimeout(200); await p.click('[data-pt="cal"]'); check('the calendar still opens', await p.isVisible('.pp-cal'));
  check('his calendar carries no waiting work: no line, no count on a day (YC Lee 29 Dec 2026)', !(await p.$('#papan .pp-g7 i')) && !(await p.$('#papan .pp-list .pp-ar')) && !/belum ditutup|not closed|DN 800/.test(await p.textContent('#papan')) && await p.isVisible('#pp-calnote'));
  await p.click('[data-cm="2026-12"]'); await p.click('[data-cd="2026-12-25"]'); check('his calendar still shows a public holiday', /Cuti umum|Public holiday/.test(await p.textContent('#papan .pp-list')));
  await p.screenshot({ path: path.join(out, 'kalendar.png') });
  await p.click('[data-pt="today"]'); check('back on Hari ini every line is still there', /DN 8001, DN 8002/.test(await p.textContent('#papan')));
  check('no page errors', !s.errs.length, s.errs.join()); await s.cx.close();

  // 3. day jobs, a manager who has not acted, nothing waiting, a list not received
  s = await session('Owner', ['SSGT'], { SSGT: [L('LR:SSGT:' + days, 2, '1 kerja tiada kadar'), L('ST:W1', 1, 'Tersangkut: Pekerja Satu menunggu Pengurus', 'Sejak 7/11 (5 hari)', '#workers'), L('ST:W2', 1, 'Tersangkut: Pekerja Dua menunggu Pengurus', 'Sejak 7/11 (5 hari)', '#workers')] }, { late: LATE }); p = s.p;
  check('3 working days with no answer: one line for the manager, with the names; the lines stay under him too', !!days && await num(p) === 1 && /Pengurus Satu[\s\S]*2[\s\S]*Pekerja Satu, Pekerja Dua/.test(await p.textContent('#pp-mine')) && await card(p, 'Pengurus Satu').locator('.pp-wn').textContent() === '2', await p.textContent('#papan'));
  check('a job paid by the day does not ask him for a rate', !/perlu kadar|pay rate/.test(await p.textContent('#pp-mine')) && /tidak perlu kadar|no rate needed/.test(await p.textContent('#papan'))); await s.cx.close();
  const NM = { ok: true, at: LATE.at, today: LATE.today, estates: [est('SSGT', 'Contoh Satu Bin Dua', 'Contoh Tiga A/P Empat', 'Pengurus')] };
  s = await session('Owner', ['SSGT'], { SSGT: ['W1', 'W2'].map((w, i) => L('ST:' + w, 1, 'Tersangkut: Pekerja ' + i + ' menunggu Pengurus', 'Sejak 11/11 (2 hari)', '#workers')).concat([L('SJ:2026-11-12', 1, 'Tersangkut: 2 kerja lain')]) }, { late: NM }); p = s.p;
  check('an estate with no manager: its worker changes are his, one line, and a tap opens them', await num(p) === 1 && /Pekerja 0, Pekerja 1/.test(await p.textContent('#pp-mine')) && await card(p, 'Contoh Satu').locator('.pp-wn').textContent() === '1' && await card(p, 'Contoh Tiga').count() === 1, await p.textContent('#papan'));
  await p.click('#pp-mine button.pp-it'); await p.waitForTimeout(200); check('the tap opens the workers', await p.evaluate(() => location.hash === '#workers')); await s.cx.close();
  s = await session('Owner', ['SSGT'], { SSGT: [] }, { late: LATE }); check('nothing waiting: 0, and it says so', await num(s.p) === 0 && /Tiada yang perlu keputusan|Nothing needs your decision/.test(await s.p.textContent('#pp-mine')) && !(await s.p.$('#home-bar .tab-n'))); await s.cx.close();
  s = await session('Owner', ['SSGT', 'PTAN'], { SSGT: [] }, { late: LATE }); check('a list that did not arrive is named, and the page does not say 0', /(Belum dapat senarai|List not received yet): Paitan/.test(await s.p.textContent('#papan')) && !/^\s*0/.test(await s.p.textContent('.pp-h1')) && !(await s.p.$('#pp-mine'))); await s.cx.close();
  s = await session('Owner', ['SDK', 'SSGT', 'PTAN'], { SSGT: SG, PTAN: PT }); check('the names have not arrived: the lines stand under the position', await s.p.locator('.pp-who').count() >= 3 && !s.errs.length); await s.cx.close();
  s = await session('Owner', ['SDK', 'SSGT', 'PTAN'], { SSGT: SG, PTAN: PT }, { late: LATE, w: 1280 }); check('laptop: no sideways scrolling', await wide(s.p) <= 0); await s.p.screenshot({ path: path.join(out, 'muka-laptop.png') }); await s.cx.close();

  // 4. every word readable, light and dark
  s = await session('Owner', ['SDK', 'SSGT', 'PTAN'], { SSGT: SG, PTAN: PT }, { late: LATE }); p = s.p; await p.evaluate(() => document.querySelectorAll('.pp-who').forEach(d => { d.open = true; }));
  for (const colorScheme of ['light', 'dark']) { await p.emulateMedia({ colorScheme }); await p.waitForTimeout(300);
    const low = await p.evaluate(() => { const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const rgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
      const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
      const bg = e => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > .9) return c; } return [0, 0, 0, 1]; };
      return [...document.querySelectorAll('#papan .pp-who *, #papan .pp-h1, #pp-mine *')].filter(e => e.checkVisibility() && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => { const a = lum(rgb(getComputedStyle(e).color)), c = lum(bg(e)), r = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); return r < 4.5 ? e.className + ' "' + e.textContent.trim().slice(0, 20) + '" ' + r.toFixed(1) : ''; }).filter(Boolean); });
    check(colorScheme + ': every word is readable', !low.length, low.join(' | ')); }
  await p.screenshot({ path: path.join(out, 'muka-dark.png'), fullPage: true }); await s.cx.close();

  // 5. everybody else, and the switch off: exactly as before
  for (const role of ['HQ', 'Manager']) {
    const h = []; for (const off of [true, false]) { s = await session(role, ['SSGT'], { SSGT: SG }, { late: LATE, off }); h.push(await s.p.innerHTML('#papan') + await s.p.innerHTML('#home-bar')); await s.cx.close(); }
    check(role + ': the page is the same with the switch on or off', h[0] === h[1] && /pp-hero/.test(h[0]) && !/pp-who/.test(h[0]));
  }
  s = await session('Owner', ['SSGT'], { SSGT: SG }, { late: LATE, off: true }); check('switch off: the Owner\'s page as before', await s.p.$('.pp-hero') !== null && !(await s.p.$('.pp-who')) && await s.p.isVisible('#pp-team')); await s.cx.close();
  await b.close();
})();
