// E-Book test: Papan pemuka Part B, the phone side of the office part (Brief_Papan_Pemuka v1.0, row 13 and section 6).
// INGATKAN on another person's late line, the one line the reminded person sees, and the team list for the Pengurus and
// for the staff in charge at Pengurus level (Meliau). Only with the new first page on; off = as before. Made-up people only.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2] || '/tmp';
const I = (id, role, who, bm, x) => Object.assign({ id, kind: id.slice(0, 2), role, who, bm, en: bm, sub: '', fix: 'Buka E-Book', st: 'new', ans: '', mg: false }, x);
const EST = (estate, items) => ({ estate, staff: 'Staf ' + estate, clerk: 'Kerani ' + estate, manager: 'Pengurus Contoh', withManager: false, board: { chit: 'ok', close: 'no', ticket: 'no', fruit: 'none' }, items });
const LATE = es => ({ ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: es.map(e => EST(e, [I('TH:2026-11-11', 'Staff', 'Staf ' + e, 'Hari Rabu 11/11 belum ditutup'), I('DN:T2', 'Clerk', 'Kerani ' + e, 'LEWAT: tiket DN 8002')])) });
(async () => {
  const b = await chromium.launch();
  async function session(role, est, o = {}) {
    const cx = await b.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Kuching' }), p = await cx.newPage(), errs = [], asked = [];
    p.on('pageerror', e => errs.push(e.message)); const on = o.on !== false;
    await p.addInitScript(v => { window[v ? 'EA_TEST_BARU_papan' : 'EA_TEST_NOBARU_papan'] = 1; }, on);
    const live = { 'field-harvest': ['SSGT', 'PTAN', 'MELU'] }; if (on) live['baru:papan'] = ['SSGT', 'PTAN', 'MELU'];
    const sw = { testModeOff: true, live, cleanFrom: '', keraniKerja: ['MELU'], keraniDn: ['MELU'] };
    await p.route('https://script.google.com/**', rt => {
      const bd = JSON.parse(rt.request().postData() || '{}'); asked.push(bd); let r = { ok: false, error: 'busy', sw };
      if (bd.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates: est }, sw };
      else if (bd.action === 'todo') r = { ok: true, estate: bd.estate, items: [], rem: (o.rem || {})[bd.estate], sw };
      else if (bd.action === 'late') r = o.late || LATE(est);
      else if (bd.action === 'remind') r = o.remind || { ok: true, estate: bd.estate, ref: bd.ref, rm: { by: 'YC Lee', at: '10:32' } };
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date('2026-11-12T10:32:00+08:00') });
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(e => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S('ea.phone', 'P21'); S('ea.sendLink', 'https://script.google.com/macros/s/X/exec'); S('ea.estate', e); S('ea.asked', { code: 'X-1', day: '2026-11-12' }); }, est[0]);
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1800);
    return { p, cx, errs, n: a => asked.filter(x => x.action === a) };
  }
  // ---------- the Owner, HQ and the Pengurus ----------
  for (const [role, wa] of [['Owner', true], ['HQ', true], ['Manager', false]]) {
    const s = await session(role, ['SSGT']), p = s.p;
    check(role + ': the follow-up and the team are on the page', await p.isVisible('#pp-late') && /Staf SSGT/.test(await p.textContent('#papan')), await p.textContent('#papan'));
    check('  WhatsApp texts only for the Owner and HQ', (await p.$('#pp-board') !== null) === wa);
    await p.click('#pp-late'); check('  each late line has INGATKAN', (await p.$$('#sheet [data-rm]')).length === 2 && (await p.$('#sheet .lt-wa') !== null) === wa && (await p.$('#lt-board') !== null) === wa);
    if (role === 'Manager') await p.screenshot({ path: path.join(out, 'ingatkan-pengurus.png'), fullPage: true });
    await p.click('#sheet [data-rm="0|1"]'); await p.waitForTimeout(300); const q = s.n('remind');
    check('  a tap sends one reminder for that line', q.length === 1 && q[0].ref === 'DN:T2' && q[0].estate === 'SSGT', JSON.stringify(q));
    check('  the button turns into "reminded today", the other line keeps its own', (await p.$$('#sheet [data-rm]')).length === 1 && /YC Lee 10:32/.test(await p.textContent('#sheet')));
    await p.click('#lt-no'); await p.waitForTimeout(150); await p.click('#pp-late'); check('  opened again: still reminded', (await p.$$('#sheet [data-rm]')).length === 1);
    check('  no page errors', !s.errs.length, s.errs.join(' | ')); await s.cx.close();
  }
  let s = await session('Owner', ['SSGT'], { remind: { ok: false, error: 'already' } }), p = s.p;
  await p.click('#pp-late'); await p.click('#sheet [data-rm="0|0"]'); await p.waitForTimeout(300); check('someone reminded him already: said, no error', /Sudah diingatkan|Reminded today/.test(await p.textContent('#sheet')) && !(await p.$('#sheet .msg'))); await s.cx.close();
  s = await session('Owner', ['SSGT'], { remind: { ok: false, error: 'busy' } }); p = s.p;
  await p.click('#pp-late'); await p.click('#sheet [data-rm="0|0"]'); await p.waitForTimeout(300); check('not sent: said, and the button stays', /Tidak dihantar|Not sent/.test(await p.textContent('#sheet')) && (await p.$$('#sheet [data-rm]:not([disabled])')).length === 2); await s.cx.close();

  // ---------- Meliau's staff in charge ----------
  s = await session('Staff', ['MELU']); p = s.p;
  check('Meliau staff at Pengurus level: the team list', await p.isVisible('#pp-late') && /Kerani MELU/.test(await p.textContent('#papan')) && !(await p.$('#pp-board')));
  await p.click('#pp-late'); check('  he may remind the clerk, not himself', (await p.$$eval('#sheet [data-rm]', a => a.map(x => x.dataset.rm).join())) === '0|1'); await s.cx.close();

  // ---------- the person reminded ----------
  s = await session('Staff', ['SSGT'], { rem: { SSGT: { n: 2, by: 'YC Lee', at: '10:32', lines: ['Hari Rabu 11/11 belum ditutup', 'Buah di ladang'] } } }); p = s.p;
  check('the reminded person sees one line: who, when, what', (await p.$$('.pp-rem')).length === 1 && /YC Lee/.test(await p.textContent('.pp-rem')) && /10:32/.test(await p.textContent('.pp-rem')) && /belum ditutup/.test(await p.textContent('.pp-rem')));
  check('  Sugut staff gets no team list and never asks for it', !(await p.$('#pp-late')) && !s.n('late').length);
  check('  no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);
  await p.screenshot({ path: path.join(out, 'ingatkan-staf.png'), fullPage: true });
  await s.cx.setOffline(true); await p.clock.setFixedTime(new Date('2026-11-13T06:00:00+08:00')); await p.evaluate(() => EA.renderHome()); check('  the next day it is gone, with no signal too', !(await p.$('.pp-rem'))); await s.cx.close();

  // ---------- an office from before this change, and the switch off ----------
  s = await session('Manager', ['SSGT'], { late: { ok: false, error: 'not_allowed' } }); p = s.p; const n1 = s.n('late').length;
  await p.clock.runFor(120000); await p.evaluate(() => EA.renderHome()); await p.waitForTimeout(300);
  check('old office: the Pengurus sees the page without the list, no error, asked once', !(await p.$('#pp-late')) && !s.errs.length && n1 === 1 && s.n('late').length === 1, String(s.n('late').length)); await s.cx.close();
  for (const role of ['Manager', 'Staff']) { s = await session(role, ['MELU'], { on: false, rem: { MELU: { n: 1, by: 'YC Lee', at: '10:32', lines: ['x'] } } }); check(role + ', switch off: nothing asked, nothing shown', !s.n('late').length && !(await s.p.$('.pp-rem')) && !(await s.p.isVisible('#late'))); await s.cx.close(); }
  s = await session('Owner', ['SSGT'], { on: false }); p = s.p; await p.click('#lt-open'); check('Owner, switch off: the list as before, no INGATKAN', !(await p.$('#sheet [data-rm]')) && (await p.$('#sheet .lt-wa')) !== null && await p.isVisible('#lt-board')); await s.cx.close();
  await b.close();
})().catch(e => { console.log('FAIL v156 (error) — ' + e.message); process.exitCode = 1; });
