// E-Book test: Kad skor on top of 1.156, beside Papan pemuka (core/skor.js, core/papan.js). Brief_Semakan_Harian_Mingguan_Bulanan
// v1.0, M4 ("staff key exactly as before"). Where the dashboard is on, the card stands under it and hides nothing of it; every
// key-in screen is the same with the scorecard on and off, and a saved ticket is the same. Made-up people and numbers (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright'), OUT = process.argv[2] || '/tmp', E3 = ['SSGT', 'PTAN', 'MELU'];
const P = (name, role, ests, pct) => ({ name, role, ests, n: 20, ok: pct / 5, late: 20 - pct / 5, miss: 0, pct, streak: 0, last: 80, now: pct, fix: 'dn', ifPct: 100, items: [{ k: 'dn', ok: pct / 5, n: 20, bad: [{ d: '2027-01-12', e: ests[0], s: 'late', at: '2027-01-13 08:00', x: '' }] }], nc: [], weeks: [{ a: '2027-01-04', b: '2027-01-10', pct }] });
(async () => {
  const b = await chromium.launch();
  async function session(role, est, skor, o) {
    o = o || {}; const all = role === 'Owner' || role === 'HQ', ests = all ? E3 : [est];
    const cx = await b.newContext({ viewport: { width: o.w || 390, height: 844 }, timezoneId: 'Asia/Kuching', deviceScaleFactor: 2 }), p = await cx.newPage(), errs = [], sent = [];
    p.on('pageerror', e => errs.push(e.message));
    const live = { 'field-harvest': E3 }; ['tiketdulu', 'servis'].concat(o.papan ? ['papan', 'muka'] : [], skor ? ['skor'] : []).forEach(k => { live['baru:' + k] = E3; });
    const sw = { testModeOff: true, live, cleanFrom: '', keraniKerja: ['MELU'], keraniDn: ['MELU'] };
    const ans = { ok: true, at: '2027-01-14 09:30', today: '2027-01-14', month: '2027-01', from: '2027-01-04', me: all ? null : P('Orang Contoh', role, ests, 90), team: /Staff|Clerk/.test(role) ? [] : [P('Eka Contoh', 'Clerk', ['SSGT'], 80), P('Adi Contoh', 'Staff', ['SSGT'], 95)], avg: 88 };
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'); sent.push(bd.action); let r = { ok: false, error: 'busy', sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates: ests }, sw };
      else if (bd.action === 'todo') r = { ok: true, estate: bd.estate, items: [], sw };
      else if (bd.action === 'score') r = ans;
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.setFixedTime(new Date('2027-01-14T09:30:00+08:00'));
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(e => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S('ea.phone', 'P21'); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); S('ea.estate', e); S('ea.asked', { code: 'X-1', day: '2027-01-14' });
      S('ea.people.' + e, [{ worker_id: 'W1', estate: e, name: 'Pekerja Contoh', job: 'HARVESTER', active: 'Y' }]); S('ea.people.at', Date.now());
      S('fh.chits2', [{ chit: e + '-T', date: '2027-01-14', estate: e, confirmedAt: '06:05', rain_mm: '8', rain_time: '18-24', jobs: [{ key: 'j1', task: 'HA', block: '04' }], rows: [{ worker_id: 'W1', muster: 'H', task_code: 'HA' }] }]); }, est);
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1000);
    return { p, cx, errs, sent };
  }

  // ---------- beside the dashboard ----------
  for (const role of ['Staff', 'Clerk', 'Manager', 'HQ', 'Owner']) for (const w of role === 'Staff' || role === 'Owner' ? [390, 1280] : [390]) {
    const [A, B] = await Promise.all([true, false].map(on => session(role, 'SSGT', on, { papan: true, w }))), own = role === 'Owner';
    const pp = s => s.p.evaluate(() => document.getElementById('papan').innerHTML);
    check(role + ' ' + w + ': dashboard on, the card is there', await A.p.isVisible('#papan') && await A.p.isVisible('#skor') && (own || !(await B.p.isVisible('#skor'))));
    check('  the dashboard itself is the same, word for word', await pp(A) === await pp(B));
    const g = await A.p.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r('#papan'), k = r('#skor'); return { gap: k.top - a.bottom, right: k.right, w: innerWidth, sw: document.documentElement.scrollWidth, kw: k.width, aw: a.width }; });
    check('  under the dashboard, inside the page', g.gap >= 0 && g.right <= g.w + 1 && g.sw <= g.w, JSON.stringify(g));
    await A.p.screenshot({ path: OUT + '/skor-papan-' + role + '-' + w + '.png', fullPage: true });
    if (/HQ|Owner/.test(role)) { await A.p.click('#sk-box'); await A.p.click('.sk-row[data-sk="0"]'); await A.p.click('[data-ska="0"]'); } else await A.p.click('#sk-me'); check('  a tap opens the sheet', await A.p.isVisible('.sk-sheet')); await A.p.click('#sk-x');
    check('  no page errors', !A.errs.length && !B.errs.length, A.errs.concat(B.errs).join(' | ')); await A.cx.close(); await B.cx.close();
  }

  // ---------- every key-in screen, with the scorecard on and off ----------
  const room = p => p.evaluate(() => { const r = document.getElementById('room').cloneNode(true); r.querySelectorAll('input,select,textarea').forEach(x => x.setAttribute('data-v', x.value)); return r.innerHTML.replace(/\s+/g, ' '); });
  for (const [role, est, screens] of [['Staff', 'SSGT', ['', '/work', '/collect', '/close']], ['Staff', 'PTAN', ['', '/work', '/collect', '/close']], ['Staff', 'MELU', ['', '/work', '/collect', '/close']], ['Clerk', 'SSGT', ['/ticket']], ['Clerk', 'MELU', ['/work', '/collect', '/ticket']], ['Manager', 'SSGT', ['/history']]]) {
    const [A, B] = await Promise.all([true, false].map(on => session(role, est, on)));
    check(role + ' ' + est + ': the scorecard is on in one and off in the other', await A.p.isVisible('#skor') && !(await B.p.isVisible('#skor')) && B.sent.indexOf('score') < 0);
    for (const h of screens) {
      const R = await Promise.all([A, B].map(async s => { await s.p.evaluate(x => { location.hash = 'field-harvest' + x; }, h); await s.p.waitForTimeout(400); const x = await room(s.p); await s.p.evaluate(() => { EA.ui.closeSheet(); location.hash = ''; }); await s.p.waitForTimeout(150); return x; }));
      let i = 0; while (i < R[0].length && R[0][i] === R[1][i]) i++;
      check('  ' + (h || '/chit') + ' is the same screen', R[0] === R[1] && R[0].length > 200, R[0].slice(i - 40, i + 80) + ' <> ' + R[1].slice(i - 40, i + 80));
    }
    check('  no page errors', !A.errs.length && !B.errs.length, A.errs.concat(B.errs).join(' | ')); await A.cx.close(); await B.cx.close();
  }

  // ---------- one real save ----------
  const saved = [];
  for (const on of [true, false]) {
    const s = await session('Clerk', 'SSGT', on), p = s.p;
    await p.evaluate(() => { location.hash = 'field-harvest/ticket'; }); await p.waitForSelector('#tk-save'); await p.waitForTimeout(300);
    await p.fill('#tk-do', '8556'); await p.waitForTimeout(300);
    await p.fill('#tk-no', '471901'); await p.fill('#tk-w1', '26200'); await p.fill('#tk-w2', '16170'); await p.click('#tk-time');
    await p.click('#tk-save'); await p.waitForTimeout(500); if (await p.$('#gs-cancel')) { await p.click('#gs-cancel'); await p.waitForTimeout(300); }
    saved.push(await p.evaluate(() => (JSON.parse(localStorage.getItem('ea.queue') || '[]')).map(x => ({ tab: x.tab, row: x.row }))));
    check('ticket saved, scorecard ' + (on ? 'on' : 'off'), saved[saved.length - 1].filter(x => x.tab === 'FH_TICKET').length === 1 && !s.errs.length, s.errs.join()); await s.cx.close();
  }
  const same = l => JSON.stringify(l.map(x => { const r = Object.assign({}, x.row); Object.keys(r).forEach(k => { r[k] = String(r[k]).replace(/-[a-z0-9]{5}$/, ''); }); return [x.tab, r]; }));   // the last five letters of an id are drawn by lot
  check('the saved records are the same, line for line', same(saved[0]) === same(saved[1]), same(saved[0]) + ' <> ' + same(saved[1]));
  await b.close();
})().catch(e => { console.log('FAIL Error ' + e.stack); process.exit(1); });
