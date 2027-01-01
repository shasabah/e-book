// E-Book test: Pusingan tuai on top of 1.157, beside Papan pemuka (rooms/field/pusingan.js, core/papan.js, core/todo.js).
// Brief_Pusingan_Tuai v1.0 (signed 17 Dec 2026), places 4, 5 and 6, on the new first page; and the first days of January.
// The card stands under the dashboard and changes nothing in it but the late lines of the Pengurus, shown once, each opening
// the round sheet of its own estate. A record estate (Kawananan) has no round. Every name and number here is made up (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + String(detail).replace(/\s+/g, ' ') : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright'), OUT = process.argv[2] || '/tmp', E3 = ['SSGT', 'PTAN', 'MELU'];
const NOW = '2027-01-05T09:30:00+08:00';
// Tue 5 Jan 2027. Sugut Blk 01: 14 Dec to 2 Jan, no 5 day gap: day 23, over New Year. Blk 02: 28 Dec: day 9. Blk 03: 4 Jan, after 20 Nov: day 2.
// Meliau Blk 01: 10 Dec: day 27. Blocks that were never harvested show a dash. Paitan: harvest with no block.
const CROP = { 'SSGT 2026-12': { '01': [14, 15, 17, 19, 22, 26, 30], '02': [28, 29] }, 'SSGT 2027-01': { '01': [2], '03': [4] }, 'SSGT 2026-11': { '03': [20], '01': [3] },
  'MELU 2026-12': { '01': [10] }, 'MELU 2026-11': { '01': [1] }, 'PTAN 2026-12': { '?': [20, 21] } };
(async () => {
  const b = await chromium.launch();
  async function session(role, est, o) {
    o = Object.assign({ on: true, papan: true, w: 390 }, o || {});
    const ests = role === 'Owner' ? E3.concat('KWNN') : role === 'Manager' ? E3 : [est];
    const cx = await b.newContext({ viewport: { width: o.w, height: 844 }, timezoneId: 'Asia/Kuching', colorScheme: o.dark ? 'dark' : 'light' }), p = await cx.newPage(), errs = [], asks = [];
    p.on('pageerror', e => errs.push(e.message));
    const live = { 'field-harvest': E3.concat('KWNN') }; (o.papan ? ['papan', 'muka'] : []).concat(o.on ? ['pusingan'] : []).forEach(k => { live['baru:' + k] = E3.concat('KWNN'); });
    const sw = { testModeOff: true, live, cleanFrom: '', keraniKerja: ['MELU'], keraniDn: ['MELU'] };
    await p.route('https://script.google.com/**', rt => {
      const q = JSON.parse(rt.request().postData() || '{}'); asks.push(q.action + ' ' + (q.estate || '') + (q.month ? ' ' + q.month : '') + (q.items ? ' ROWS' : ''));
      let r = { ok: false, error: 'busy', sw };
      if (q.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates: ests }, sw };
      else if (q.action === 'todo') r = { ok: true, estate: q.estate, sw, items: role === 'Owner' ? [] : [{ id: 'DN:77', p: 1, ic: 'DN', bm: 'Tiket contoh ' + q.estate, en: 'Sample ticket ' + q.estate, sub: 'contoh', go: '#field-harvest/ticket' }]
        .concat(q.estate === 'PTAN' ? [] : [{ id: 'RL:01', p: 2, ic: 'TU', bm: 'Pusingan tuai lewat · Blok 01', en: 'Harvest round late · Block 01', sub: 'petak 1-1 (23 hari)', go: '#field-harvest/work' }]) };
      else if (q.action === 'crop' && !o.dead) { const c = CROP[q.estate + ' ' + q.month] || {}; r = { ok: true, sw, estate: q.estate, month: q.month, tickets: [], harvesters: [], blocks: Object.keys(c).map(k => ({ block: k, days: Object.fromEntries(c[k].map(d => [String(d), 100])) })) }; }
      else if (q.action === 'history') r = o.dead ? r : { ok: true, sw, at: '2027-01-05 09:30', days: [] };
      else if (q.action === 'backlog') r = { ok: true, sw, estate: q.estate, field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [] };
      else if (q.action === 'rounds') r = { ok: true, sw, rounds: {}, lots: { HA: q.estate === 'SSGT' ? { '1-1': '2027-01-02', '1-2': '2026-12-30', '3-1': '2027-01-04' } : {} } };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.setFixedTime(new Date(NOW));
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(a => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S('ea.phone', 'P21'); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); S('ea.estate', a.est); S('ea.asked', { code: 'X-1', day: '2027-01-05' }); if (a.en) S('ea.lang', 'en'); S('ea.people.at', Date.now()); }, { est, en: !!o.en });
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(3200);
    await p.evaluate(() => EA.ui.closeSheet && EA.ui.closeSheet());
    return { p, cx, errs, asks };
  }
  const shut = async s => { check('  no page errors', !s.errs.length, s.errs.join(' | ')); await s.cx.close(); };
  const lines = p => p.evaluate(() => Array.from(document.querySelectorAll('#papan .pp-hero, #papan .pp-it')).map(x => x.textContent).filter(x => /Pusingan tuai|Harvest/.test(x)));
  const papan = p => p.evaluate(() => document.getElementById('papan').innerHTML);

  // ---------- the card under the dashboard ----------
  for (const [role, w] of [['Staff', 390], ['Manager', 390], ['Manager', 1280], ['Owner', 390], ['Owner', 1280]]) {
    const [A, B] = await Promise.all([true, false].map(on => session(role, 'SSGT', { on, w })));
    check(role + ' ' + w + ': dashboard and card are both there', await A.p.isVisible('#papan') && await A.p.isVisible('#pusingan'));
    const g = await A.p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r('#papan'), k = r('#pusingan'); return { gap: k.top - a.bottom, right: k.right, w: innerWidth, sw: document.documentElement.scrollWidth, n: document.querySelectorAll('.ps-box').length }; });
    check('  one card, under the dashboard, inside the page', g.n === 1 && g.gap >= 0 && g.right <= g.w + 1 && g.sw <= g.w, JSON.stringify(g));
    const t = await A.p.innerText('#pusingan');
    check('  the round runs over New Year: Blk 01 day 23 late, Blk 02 day 9, Blk 03 day 2', /Blok 01[\s\S]*?\n23\nlewat[\s\S]*Blok 02[\s\S]*?\n9\nok[\s\S]*Blok 03[\s\S]*?\n2\nok/.test(t), t.slice(0, 500));
    const q = A.asks.filter(x => /^(crop|history|backlog|rounds) /.test(x)), twice = q.filter((x, i) => q.indexOf(x) !== i);
    check('  page and card together ask the office for each month once, the three months before too', !twice.length && q.includes('crop SSGT 2027-01') && q.includes('crop SSGT 2026-10') && q.includes('rounds SSGT'), 'twice: ' + twice.join() + ' of ' + q.join());
    if (role !== 'Manager') {
      const off = (await papan(B.p)), on = await papan(A.p);
      if (role === 'Owner') check('  switch on or off, the Owner has the card on his own login, and the dashboard is the same', on === off && await B.p.isVisible('#pusingan'));
      else { check('  switch off: no card, and the crop is not asked for it', !(await B.p.isVisible('#pusingan')) && !B.asks.some(x => /^rounds/.test(x)), B.asks.join());
        const ids = p => p.evaluate(() => EA.papan.items(EA.currentUser(), 'SSGT').map(i => i.est + i.x.id).filter(i => !/RL:/.test(i)).join()); check('  every other waiting line of the staff is the same on and off', (await ids(A.p)).length > 3 && await ids(A.p) === await ids(B.p)); }
    } else {
      const la = await lines(A.p), lb = await lines(B.p);
      check('  Perlu tindakan: one line for each late block, each estate once; the office\'s lot line is gone', la.length === 2 && /Sugut Blok 01 · hari ke-23/.test(la.join()) && /Meliau Blok 01 · hari ke-27/.test(la.join()) && !/petak 1-1/.test(la.join()), la.join(' | '));
      check('  switch off: the office\'s lines stand as they are, no card', lb.length === 2 && lb.every(x => /petak 1-1 \(23 hari\)/.test(x)) && !(await B.p.isVisible('#pusingan')), lb.join(' | '));
      const other = p => p.evaluate(() => EA.papan.items(EA.currentUser(), 'SSGT').map(i => i.est + i.x.id).filter(i => !/RL:|PT:/.test(i)).join());
      check('  every other waiting line is the same on and off', (await other(A.p)).length > 10 && await other(A.p) === await other(B.p));
      check('  Paitan says it cannot be counted yet, with no number', /Paitan\s+Belum dapat dikira: tuaian belum ada blok/.test(t), t.slice(-300));
    }
    await A.p.screenshot({ path: OUT + '/ps-papan-' + role + '-' + w + '.png', fullPage: true });
    await shut(A); await shut(B);
  }

  // ---------- a line opens the sheet of its own estate ----------
  let s = await session('Manager', 'PTAN');
  await s.p.evaluate(() => Array.from(document.querySelectorAll('#papan button.pp-it')).find(x => /Meliau Blok 01/.test(x.textContent)).click()); await s.p.waitForSelector('.ps-g'); await s.p.waitForTimeout(600);
  check('Paitan chosen at the top, Meliau\'s line tapped: Meliau\'s round sheet', await s.p.evaluate(() => JSON.parse(localStorage.getItem('ea.estate'))) === 'MELU' && /MELU/.test(await s.p.innerText('#room .room-top')) && /27/.test(await s.p.innerText('[data-psc="01"]')), await s.p.innerText('#room .room-top'));
  check('looking sends nothing', !s.asks.some(x => /ROWS/.test(x)));
  await shut(s);

  // ---------- the estate page and the record estate ----------
  s = await session('Owner', 'SSGT');
  await s.p.evaluate(() => { location.hash = 'tan/SSGT'; }); await s.p.waitForTimeout(500);
  check('the estate page (Tan ikut ladang) stands alone: no round card on it', await s.p.isVisible('#papan') && !(await s.p.isVisible('#pusingan')));
  await shut(s);
  s = await session('Owner', 'KWNN');
  check('Kawananan is a record: no round card', !(await s.p.isVisible('#pusingan')));
  await s.p.evaluate(() => EA.homePane('rekod')); await s.p.waitForTimeout(200);
  check('  and no Pusingan tuai tile; its crop tile is there', await s.p.locator('#pane-rekod [data-rec="pusingan"]').count() === 0 && await s.p.locator('#pane-rekod [data-rec=""]').count() === 1);
  check('  nothing is asked of the office for its round', !s.asks.some(x => /^rounds KWNN/.test(x)));
  await shut(s);

  // ---------- the office is busy ----------
  s = await session('Owner', 'SSGT', { dead: true });
  check('office busy: the card says not loaded, no number, and does not ask again and again', /Belum dimuat/.test(await s.p.innerText('#pusingan')) && s.asks.filter(x => /^(crop|rounds)/.test(x)).length <= 1, s.asks.join());
  await shut(s);

  // ---------- dark mode: the words can be read ----------
  s = await session('Manager', 'SSGT', { dark: true });
  await s.p.click('#pusingan [data-psb="SSGT01"]'); await s.p.waitForTimeout(200);
  const low = q => s.p.evaluate(sel => {
    const rgb = c => (c.match(/[\d.]+/g) || []).map(Number), lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    const bg = e => { while (e) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > .9) return c; e = e.parentElement; } return [255, 255, 255]; }, bad = [];
    document.querySelectorAll(sel + ' *').forEach(e => { if (!Array.from(e.childNodes).some(n => n.nodeType === 3 && n.textContent.trim())) return; const r = e.getBoundingClientRect(); if (!r.width) return;
      const a = lum(rgb(getComputedStyle(e).color)), c = lum(bg(e)), k = (Math.max(a, c) + .05) / (Math.min(a, c) + .05); if (k < 3) bad.push(e.textContent.trim().slice(0, 30) + ' ' + k.toFixed(1)); });
    return bad; }, q);
  let bad = await low('#pusingan'); check('dark mode: the card reads well', !bad.length, bad.join(' | '));
  await s.p.screenshot({ path: OUT + '/ps-papan-dark.png', fullPage: true });
  await s.p.evaluate(() => EA.fh.pusingan.goSheet('SSGT')); await s.p.waitForSelector('.ps-g'); await s.p.waitForTimeout(500);
  bad = await low('#ps-box'); check('dark mode: the round sheet reads well', !bad.length, bad.slice(0, 8).join(' | '));
  await s.p.screenshot({ path: OUT + '/ps-sheet-dark.png', fullPage: true });
  check('January: 5 days so far, 1 Jan pink, Blk 01 on day 19 on New Year\'s Day', await s.p.evaluate(() => { const h = document.querySelectorAll('.ps-g thead th'), r = document.querySelectorAll('.ps-g tbody tr')[0]; return h.length === 6 && h[1].className === 'su' && r.children[1].textContent === '19'; }));
  await shut(s);
  await b.close();
})().catch(e => { console.log('FAIL Error ' + e.stack); process.exit(1); });
