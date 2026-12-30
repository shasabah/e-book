// E-Book test: Papan pemuka, Part B on top of 1.154 (Brief_Papan_Pemuka v1.0, section 5: "must stay exactly as before").
// The same made-up person keys the same thing with the new first page on and off: every key-in screen is the same, word for
// word, and the saved records are the same. The rooms that came after Part B was built (Kenderaan & Jentera, Tiket dulu)
// still have their place on the staff's and the clerk's page. Made-up people and numbers only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const L = (id, p, bm, go) => ({ id, p, ic: '!', bm, en: bm, sub: '', go });
(async () => {
  const b = await chromium.launch();
  async function session(role, est, papan, todo) {
    const cx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuching' }), p = await cx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(on => { window[on ? 'EA_TEST_BARU_papan' : 'EA_TEST_NOBARU_papan'] = 1; }, papan);
    const live = { 'field-harvest': ['SSGT', 'PTAN', 'MELU'] }; ['tiketdulu', 'servis'].concat(papan ? ['papan'] : []).forEach(k => { live['baru:' + k] = ['SSGT', 'PTAN', 'MELU']; });
    const sw = { testModeOff: true, live, cleanFrom: '', keraniKerja: ['MELU'], keraniDn: ['MELU'] };
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'); let r = { ok: false, error: 'busy', sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates: [est] }, sw };
      else if (bd.action === 'todo') r = { ok: true, estate: bd.estate, items: todo || [], sw };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.setFixedTime(new Date('2026-11-12T10:30:00+08:00'));
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(e => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S('ea.phone', 'P21'); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); S('ea.estate', e); S('ea.asked', { code: 'X-1', day: '2026-11-12' });
      S('ea.people.' + e, [{ worker_id: 'W1', estate: e, name: 'Pekerja Contoh', job: 'HARVESTER', active: 'Y' }]); S('ea.people.at', Date.now());
      S('fh.chits2', [{ chit: e + '-T', date: '2026-11-12', estate: e, confirmedAt: '06:05', rain_mm: '8', rain_time: '18-24', jobs: [{ key: 'j1', task: 'HA', block: '04' }], rows: [{ worker_id: 'W1', muster: 'H', task_code: 'HA' }] }]); }, est);
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(900);
    return { p, cx, errs };
  }
  const room = p => p.evaluate(() => { const r = document.getElementById('room').cloneNode(true); r.querySelectorAll('input,select,textarea').forEach(x => x.setAttribute('data-v', x.value)); return r.innerHTML.replace(/\s+/g, ' '); });

  // ---------- every key-in screen, with the new first page on and off ----------
  for (const [role, est, screens] of [['Staff', 'SSGT', ['', '/work', '/collect', '/close']], ['Staff', 'PTAN', ['', '/work', '/collect', '/close']], ['Staff', 'MELU', ['', '/work', '/collect', '/close']], ['Clerk', 'SSGT', ['/ticket']], ['Clerk', 'MELU', ['/work', '/collect', '/ticket']], ['Manager', 'SSGT', ['/history']]]) {
    const A = await session(role, est, true), B = await session(role, est, false);
    check(role + ' ' + est + ': the new page is on in one and off in the other', await A.p.isVisible('#papan') && !(await B.p.isVisible('#papan')));
    for (const h of screens) {
      const R = [];
      for (const s of [A, B]) { await s.p.evaluate(x => { location.hash = 'field-harvest' + x; }, h); await s.p.waitForTimeout(400); R.push(await room(s.p)); await s.p.evaluate(() => { EA.ui.closeSheet(); location.hash = ''; }); await s.p.waitForTimeout(150); }
      let i = 0; while (i < R[0].length && R[0][i] === R[1][i]) i++;
      check('  ' + (h || '/chit') + ' is the same screen', R[0] === R[1] && R[0].length > 200, R[0].slice(i - 40, i + 80) + ' <> ' + R[1].slice(i - 40, i + 80));
    }
    check('  no page errors', !A.errs.length && !B.errs.length, A.errs.concat(B.errs).join(' | ')); await A.cx.close(); await B.cx.close();
  }

  // ---------- one real save: the clerk's ticket, from the tile of the new page and from the old button ----------
  const saved = [];
  for (const on of [true, false]) {
    const s = await session('Clerk', 'SSGT', on), p = s.p;
    if (on) await p.click('#papan [data-key="SSGT|ticket"]'); else await p.evaluate(() => { location.hash = 'field-harvest/ticket'; });
    await p.waitForSelector('#tk-save'); await p.waitForTimeout(300);
    await p.fill('#tk-do', '8556'); await p.waitForTimeout(300);
    await p.fill('#tk-no', '471901'); await p.fill('#tk-w1', '26200'); await p.fill('#tk-w2', '16170'); await p.click('#tk-time');
    await p.click('#tk-save'); await p.waitForTimeout(500); if (await p.$('#gs-cancel')) { await p.click('#gs-cancel'); await p.waitForTimeout(300); }
    saved.push(await p.evaluate(() => (JSON.parse(localStorage.getItem('ea.queue') || '[]')).map(x => ({ tab: x.tab, row: x.row }))));
    check('ticket saved, new page ' + (on ? 'on' : 'off'), saved[saved.length - 1].filter(x => x.tab === 'FH_TICKET').length === 1 && !s.errs.length, s.errs.join()); await s.cx.close();
  }
  const same = l => JSON.stringify(l.map(x => { const r = Object.assign({}, x.row); Object.keys(r).forEach(k => { r[k] = String(r[k]).replace(/-[a-z0-9]{5}$/, ''); }); return [x.tab, r]; }));   // the last five letters of an id are drawn by lot
  check('the saved records are the same, line for line', same(saved[0]) === same(saved[1]), same(saved[0]) + ' <> ' + same(saved[1]));

  // ---------- what came after Part B was built keeps its place ----------
  for (const role of ['Staff', 'Clerk']) {
    const s = await session(role, 'SSGT', true, [L('WD:471901', 1, 'DN 8556 belum diisi', '#field-harvest/collect')]), o = await session(role, 'SSGT', false), p = s.p;
    const vis = q => q.$$eval('#tiles .tile', a => a.filter(x => x.offsetParent).map(x => x.textContent.replace(/\s+/g, ' ').trim()).join('|'));
    const a = await vis(p), c = await vis(o.p);
    check(role + ': the room tiles on Hari ini are those of the old page', a === c, a + ' <> ' + c);
    check(role + ': a ticket waiting for its DN (Tiket dulu) is on the page', /DN 8556 belum diisi/.test(await p.textContent('#papan')));
    check(role + ': the four tabs are those of the old page', await p.$$eval('#home-bar [data-pane]', x => x.map(y => y.dataset.pane).join()) === await o.p.$$eval('#home-bar [data-pane]', x => x.map(y => y.dataset.pane).join()));
    await s.cx.close(); await o.cx.close();
  }
  await b.close();
})().catch(e => { console.log('FAIL v155 (error) — ' + e.message); process.exitCode = 1; });
