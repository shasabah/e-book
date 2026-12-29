// E-Book test: Papan pemuka, Part C: Minggu and Bulan (Brief_Papan_Pemuka v1.0 rows 10 and 11; core/papan-minggu.js).
// Every number is added up on the phone from answers the office already gives; nothing is keyed or sent; what is not held is
// said, never guessed. Made-up people, machines and numbers only. The clock: Thu 12 Nov 2026, 10:30 am.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2] || '/tmp';
const D = n => '2026-11-' + String(n).padStart(2, '0');
const tk = (d, nett, rej) => ({ no: 'T' + d, date: D(d), nett, bunches: nett * 50, rej: rej || 0 });
const crop = (o) => Object.assign({ ok: true, month: '2026-11', at: '2026-11-12 10:30', harvesters: [], blocks: [], tickets: [], months: [], budget: null, targets: {} }, o);
const rows = (...l) => l.map(x => ({ worker_id: x[0], muster: x[1], task_code: x[2] }));
const day = (d, r, work) => ({ date: D(d), chits: [{ at: '06:20', rows: r }], work: work || [], lorries: [], tickets: [], harvest: 0, close: 'closed' });
const gang = rows(['W1', 'H', 'HA'], ['W1', 'H', 'CPS'], ['W2', 'H', 'HA'], ['W3', 'H', 'CPS'], ['W4', 'A', '']);
const S = {   // Sugut: Nov 2026 has 25 working days; budget 250 = 10 a working day
  crop: crop({ tickets: [tk(3, 60), tk(9, 14, 30), tk(11, 10, 5)], months: [{ month: '2026-11', mt: 84 }], budget: { mt: 250, days: 25 }, harvesters: [{ id: 'W1', name: 'Nama Rahsia', days: { 3: 1, 9: 1, 11: 1 } }, { id: 'W2', name: 'Nama Rahsia Dua', days: { 3: 1, 9: 1, 10: 1, 11: 1 } }] }),
  history: { ok: true, at: '2026-11-12 10:30', days: [day(12, gang), day(10, gang, [{ task: 'CPS', block: '01', qty: 6, unit: 'Ha' }]), day(9, gang, [{ task: 'CPS', block: '01', qty: 4, unit: 'Ha' }]), day(3, gang)] },
  program: { ok: true, estate: 'SSGT', month: '2026-11', programme: [{ task: 'CPS', block: '01', month: '2026-11', ha: 30, dose: 0 }, { task: 'MAN', block: '02', month: '2026-11', ha: 20, dose: 2 }, { task: 'MAN', block: '03', month: '2026-12', ha: 25, dose: 1.5 }], done: { 'CPS|01|2026-11': 12, 'CPS|04|2026-11': 9 } },
  rounds: { ok: true, rounds: {}, lots: { HA: { '1-1': '2026-11-10', '2-1': '2026-10-24', '2-2': '2026-10-26' } } },
  meet: { ok: true, week: '2026-11-09', status: 'none', lines: [{ k: 'round', lv: 'r', v: 19, block: '02' }, { k: 'mach', lv: 'r', v: 2, down: [{ reg: 'BH 0001', days: 3, why: 'Hidraulik' }], dead: [{ reg: 'TR 0002', days: 9 }] }, { k: 'svc', lv: 'r', regs: ['LR 0003'] }], acts: [],
    promises: [{ text: 'Tampal jalan ramp', whoName: 'Staf Contoh', due: '2026-11-10' }, { text: 'Kira pokok', whoName: 'Staf Contoh', due: '2026-11-14' }, { text: 'Sudah tutup', whoName: 'Staf Contoh', due: '2026-11-09', closed: 1 }] },
  backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } };
const area = (mt, b) => crop({ tickets: [tk(10, mt)], months: [{ month: '2026-11', mt }], budget: b ? { mt: b, days: 25 } : null });
const PT = { crop: Object.assign(area(37, 100), { areas: { SPLT: area(30, 100), PJSB: area(7, 0) } }), history: { ok: true, at: '2026-11-12 10:30', days: [] }, program: { ok: true, programme: [], done: {} }, rounds: { ok: true, rounds: {}, lots: {} },
  meet: { ok: true, status: 'none', lines: [{ k: 'round', nodata: 1 }], promises: [], acts: [] }, backlog: { ok: true, field: [], fieldTotal: 0, ramp: { bunches: 0 } } };
(async () => {
  const b = await chromium.launch(), bad = [];
  async function open(role, estates, o = {}) {
    const cx = await b.newContext({ viewport: { width: o.w || 360, height: 800 }, timezoneId: 'Asia/Kuching' }), p = await cx.newPage(), asked = []; p.on('pageerror', e => bad.push(e.message));
    await p.addInitScript(o => { window.EA_TEST_NOBARU_muka = 1; window[o ? 'EA_TEST_NOBARU_papan' : 'EA_TEST_BARU_papan'] = 1; }, !!o.off);
    const live = { 'field-harvest': ['SSGT', 'PTAN', 'MELU'] }; if (!o.off) live['baru:papan'] = ['SSGT', 'PTAN', 'MELU'];
    await p.route('https://script.google.com/**', rt => {
      const q = JSON.parse(rt.request().postData() || '{}'), sw = { testModeOff: true, live, cleanFrom: '' }; let r = { ok: true, sw };
      asked.push(q.action + ' ' + (q.estate || '') + ' ' + (q.month || q.week || ''));
      if (q.action === 'login') r = { ok: true, user: { code: 'X-1', name: 'Orang Contoh', role, estates }, sw };
      else if (q.action === 'todo') r = { ok: true, estate: q.estate, items: [] };
      else if (q.action === 'late') r = { ok: true, at: '2026-11-12 10:30', today: '2026-11-12', estates: [] };
      else if (['crop', 'history', 'backlog', 'program', 'rounds', 'meet'].includes(q.action)) { r = o.none ? { ok: false, error: 'busy' } : ({ SSGT: S, PTAN: PT, MELU: S }[q.estate] || {})[q.action] || { ok: false, error: 'busy' }; if ((q.month && q.month !== '2026-11') || (q.week && q.week !== '2026-11-09')) r = { ok: false, error: 'busy' }; }
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
    });
    await p.clock.install({ time: new Date('2026-11-12T10:30:00+08:00') }); await p.goto('http://localhost:8765/index.html');
    await p.evaluate(e => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P21')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec')); localStorage.setItem('ea.estate', JSON.stringify(e)); }, estates.filter(x => x !== 'SDK')[0]);
    await p.reload(); await p.fill('#key', '123456'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1200);
    return { p, cx, asked };
  }
  const T = async (p, s) => (await p.innerText(s)).replace(/\s+/g, ' '), wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), go = async (p, k) => { await p.click('[data-pt="' + k + '"]'); await p.waitForTimeout(1800); }, tabs = p => p.$$eval('[data-pt]', a => a.map(x => x.dataset.pt).join());

  let s = await open('Manager', ['SSGT', 'PTAN']), p = s.p;
  check('the Pengurus has Hari ini, Minggu, Bulan, Kalendar', await tabs(p) === 'today,week,month,cal');
  check('the week\'s own questions are asked only when Minggu is opened', !s.asked.some(a => /^(program|rounds|meet) /.test(a)), s.asked.join('|'));
  await go(p, 'week'); let t = await T(p, '#pm-mt');
  // Mon 9 to Thu 12 = 4 working days: due 40 at Sugut, 16 at Paitan; keyed 24 and 30. TKRS has 7 and no budget: in the total only.
  check('tonnes of the week, Monday to today, against the working days gone', /61\.0/.test(t) && /60%/.test(t) && /24\.0 \/ 60\.0/.test(t) && /40\.0/.test(t), t);
  check('the Paitan group by area; no budget is said, not guessed', /30\.0 \/ 24\.0/.test(t) && /7\.0 MT/.test(t) && /bajet belum dimuat|budget not loaded/.test(t), t);
  t = await T(p, '#pm-rd'); check('round: the block longest not harvested; no record is said', /19/.test(t) && /(Tiada rekod tuai|No harvest record)/.test(t), t);
  t = await T(p, '#pm-pg'); check('programme: only the programme\'s blocks count; the week\'s own hectares beside it', /12 \/ 30 Ha/.test(t) && /10 Ha/.test(t) && /0 \/ 20 Ha/.test(t) && /(Belum mula|Not started)/.test(t), t);
  t = await T(p, '#pm-mn'); check('manpower: a man on two jobs is one man; harvesters against the need', /75%/.test(t) && /3\.0 \/ 4\.0/.test(t) && /2\.0/.test(t) && /(perlu|need) 7/.test(t), t);
  t = await T(p, '#pm-mc'); check('machines: down, meter broken, service late', /BH 0001/.test(t) && /Hidraulik/.test(t) && /TR 0002/.test(t) && /LR 0003/.test(t), t);
  t = await T(p, '#pm-cm'); check('fertiliser still to do, with its dose; next month\'s waits until its week; stock is said as not yet', /20 Ha/.test(t) && /2 kg/.test(t) && !/25 Ha/.test(t) && /(menunggu bilik Stor|waits for the Store)/.test(t), t);
  t = await T(p, '#pm-mt2'); check('meeting actions: open ones with name and date, late ones said, closed ones gone', /Tampal jalan ramp/.test(t) && /(lewat|late)/.test(t) && /Kira pokok/.test(t) && !/Sudah tutup/.test(t) && /Staf Contoh/.test(t), t);
  t = await T(p, '#pm-lt'); check('lots to check: over 15 days, oldest first', /2-1 \(19\), 2-2 \(17\)/.test(t) && !/1-1/.test(t), t);
  check('no worker\'s name on the page; no sideways scrolling at 360', !/Rahsia/.test(await T(p, '#papan')) && await wide(p) <= 0, String(await wide(p)));
  await p.screenshot({ path: path.join(out, 'v161-week.png'), fullPage: true });
  await p.click('[data-wk="1"]'); await p.waitForTimeout(800); t = await T(p, '#papan');
  check('last week: its own dates and tonnes', /60\.0/.test(await T(p, '#pm-mt')) && /2\/11/.test(t) && /8\/11/.test(t) && await p.locator('#pm-lt').count() === 0, t.slice(0, 300)); await p.click('[data-wk="0"]');
  await go(p, 'month'); t = await T(p, '#pp-mt');
  // 10 of 25 working days gone: due 100 and 40. 84 + 30 of 140 = 81%. Sugut at this pace: 84 / 10 x 25 = 210.
  check('month: each estate against budget, what is due, and the month\'s end at this pace', /121\.0/.test(t) && /81%/.test(t) && /84\.0 \/ 250\.0/.test(t) && /84%/.test(t) && /210 MT/.test(t), t);
  t = await T(p, '#pm-4n'); check('four other numbers: a harvester\'s day, attendance, rejected; the round is said as not yet', /12\.00 MT/.test(t) && /75%/.test(t) && /35/.test(t) && /(belum|not yet)/.test(t), t);
  await p.screenshot({ path: path.join(out, 'v161-month.png'), fullPage: true }); check('month: no sideways scrolling', await wide(p) <= 0);
  await p.click('#pp-mt [data-ton="PTAN/PJSB"]'); await p.waitForTimeout(200); check('a tap opens the estate\'s own page', await p.locator('.tn').count() === 1); await p.click('#tn-back'); await p.waitForTimeout(200);
  check('and back lands on Bulan', await p.getAttribute('[data-pt="month"]', 'aria-pressed') === 'true');
  // no signal: what was loaded still shows
  await p.route('https://script.google.com/**', r => r.abort()); await s.cx.setOffline(true); await p.click('[data-pt="week"]'); await p.waitForTimeout(200);
  check('no signal: the week still shows what was loaded', /24\.0 \/ 60\.0/.test(await T(p, '#pm-mt'))); check('only reading questions were asked', !s.asked.some(a => /save|answer|direct|approve|switch/i.test(a.replace('switches', ''))), s.asked.join('|')); await s.cx.close();

  for (const [role, est, want] of [['Owner', ['SDK', 'SSGT', 'PTAN'], 'today,week,month,cal'], ['HQ', ['SDK', 'SSGT'], 'today,week,month,cal'], ['Staff', ['SSGT'], 'today,week,cal'], ['Staff', ['MELU'], 'today,week,month,cal'], ['Clerk', ['SSGT', 'PTAN'], 'today,week,cal'], ['Worker', ['SSGT'], 'today,cal']]) {
    s = await open(role, est); check(role + ' ' + est[est.length - 1] + ': the right tabs', await tabs(s.p) === want, await tabs(s.p));
    if (role === 'HQ') { await go(s.p, 'month'); check('HQ: the month shows, with no page behind it', await s.p.locator('#pp-mt .pm-r').count() === 1 && await s.p.locator('[data-ton]').count() === 0); }
    await s.cx.close();
  }
  s = await open('Owner', ['SDK', 'SSGT', 'PTAN'], { w: 1280 }); await go(s.p, 'week'); check('laptop: two columns, nothing sideways', await wide(s.p) <= 0); await s.p.screenshot({ path: path.join(out, 'v161-lap.png'), fullPage: true }); await s.cx.close();
  s = await open('Manager', ['SSGT'], { none: true }); await go(s.p, 'week'); t = await T(s.p, '#papan'); check('nothing loaded is said on every card, and no zero is shown as a number', (t.match(/Belum dimuat|Not loaded yet/g) || []).length >= 8 && !/0%/.test(t), t.slice(0, 400)); await go(s.p, 'month'); check('and on Bulan', /Belum dimuat|Not loaded yet/.test(await T(s.p, '#pp-mt'))); await s.cx.close();
  s = await open('Manager', ['SSGT'], { off: true }); check('switch off: no new page', await s.p.locator('[data-pt]').count() === 0); await s.cx.close();
  check('no page errors', !bad.length, bad.join(' | ')); await b.close();
})();
