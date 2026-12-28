// E-Book test. Tarikh DN and DN buah relai — the phone (Brief_Tarikh_DN v1.0, Yu Chen 27 Nov 2026; Brief_DN_Buah_Relai v1.0, YC Lee 28 Dec 2026).
// Lorry screen: the DN date box, the Tandan / Buah relai choice, corrections both ways. Ticket: tonnes shared by the DN's kg, the date check.
// With both switches off the screen is as before. Made-up names and numbers only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { const f = JSON.parse(localStorage.getItem('test.baru') || '{}'); Object.keys(f).forEach(k => { window['EA_TEST_BARU_' + k] = f[k]; }); });
  const t = s => (s || '').replace(/\s+/g, ' ').trim();
  const text = async s => t(await p.textContent(s));
  const ago = n => p.evaluate(x => EA.dayAgo(x), n);
  const queue = tab => p.evaluate(x => JSON.parse(localStorage.getItem('ea.queue') || '[]').filter(q => q.tab === x).map(q => q.row), tab);
  // rows that stand on the phone's own queue: not replaced and not removed
  const stand = async tab => { const q = await queue(tab), rep = {}; q.forEach(r => { if (r.replaces) rep[r.replaces] = 1; }); return q.filter(r => r.status !== 'removed' && !rep[r.id]); };
  const shut = async () => { await p.waitForTimeout(350); await p.evaluate(() => { try { EA.ui.closeSheet(); } catch (e) {} }); await p.waitForTimeout(150); };
  const go = async h => { await p.evaluate(x => { location.hash = ''; }, h); await p.waitForTimeout(150); await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(400); };
  const start = async (pin, flags, keep) => {
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(([f, keep]) => {
      const col = localStorage.getItem('fh.collect'); localStorage.clear(); if (keep) localStorage.setItem('fh.collect', col);
      localStorage.setItem('ea.phone', JSON.stringify('P96')); localStorage.setItem('test.baru', JSON.stringify(f));
      const w = (n, id, lot, q) => ({ chit: 'Y' + n, date: EA.dayAgo(n), estate: 'SSGT', rec: { lines: [{ id: id, worker_id: 'W-SSGT-001', task_code: 'HA', block: lot.split('-')[0].padStart(2, '0'), lot: lot, bunches: String(q) }], jobs: [] } });
      localStorage.setItem('fh.work', JSON.stringify([w(3, 'W-3', '3-30', 100), w(1, 'W-1', '3-31', 70)]));
    }, [flags, !!keep]);
    await p.reload(); await p.fill('#key', pin); await p.waitForSelector('#home:not([hidden])');
  };
  const lorry = async () => { await go('field-harvest/collect'); await p.waitForSelector('#cl-rows'); await p.click('#cl-lorry-yes'); await p.waitForSelector('#cl-dn'); };
  const setDate = async v => { await p.evaluate(x => { const i = document.querySelector('#cl-date'); i.value = x; i.onchange(); }, v); await p.waitForTimeout(250); };

  // ----- both switches off: as before -----
  await start('777777', { tarikhdn: false, dnrelai: false }); await lorry();
  check('switches off: no date box and no Tandan / Buah relai choice', !(await p.$('#cl-date')) && !(await p.$('#cl-kind')));
  check('switches off: both lots are offered', /3-30/.test(await text('#cl-rows')) && /3-31/.test(await text('#cl-rows')));

  // ----- Tarikh DN -----
  await start('777777', { tarikhdn: true, dnrelai: false }); await lorry();
  const box = await p.evaluate(() => { const i = document.querySelector('#cl-date'); return [i.value, i.min, i.max, EA.today(), EA.dayAgo(4)]; });
  check('Tarikh DN starts at today, 5 days counting today', box[0] === box[3] && box[2] === box[3] && box[1] === box[4], box.join(' '));
  await setDate(await ago(5));
  check('6 days back is refused', (await p.inputValue('#cl-date')) === box[3] && /Tell the office/.test(await text('#sheet'))); await shut();
  await setDate(await ago(-1));
  check('a future date is refused', (await p.inputValue('#cl-date')) === box[3]);
  await setDate(await ago(2));
  const rowsT = await text('#cl-rows');
  check('2 days back: only the lot harvested on or before that day', /3-30/.test(rowsT) && !/3-31/.test(rowsT), rowsT.slice(0, 140));
  check('kutip ke ramp is hidden', !(await p.$('#cl-rows input[data-dik]')));
  await p.locator('#cl-rows input[data-lon="3-30"]').check(); await p.waitForTimeout(150);
  await p.fill('#cl-dn', '9100'); await p.fill('#cl-lr', 'SA 1');
  await p.click('#cl-save'); await shut();
  let d = await stand('FH_DISPATCH'), day2 = await ago(2);
  check('the lorry is saved on the DN date', d.length === 1 && d[0].date === day2 && d[0].bunches === '100', JSON.stringify(d));
  check('its lots too, and nothing for kutip ke ramp', (await stand('FH_DISPATCH_LOT')).every(x => x.date === day2) && (await queue('FH_COLLECT')).length === 0);
  check('a tandan row is sent without loose_kg', !('loose_kg' in d[0]));
  await go('field-harvest/collect');
  check('it stays on today\'s list with its DN date', /DN .*100 tandan/.test(await text('#view, main, body')));

  // ----- DN buah relai -----
  await start('777777', { tarikhdn: true, dnrelai: true }); await lorry();
  check('Tandan is the default', (await p.getAttribute('#cl-k-tandan', 'aria-pressed')) === 'true' && !!(await p.$('#cl-rc')));
  await p.click('#cl-k-relai'); await p.waitForTimeout(250);
  check('Buah relai: no lots, no kutip, no Ramp kosong tick', (await text('#cl-rows')) === '' && !(await p.$('#cl-rc')) && !(await p.$('#cl-extra')) && !!(await p.$('#cl-lk-03')));
  await p.fill('#cl-dn', '7766'); await p.fill('#cl-lr', 'SA 2');
  await p.click('#cl-save'); await p.waitForTimeout(300);
  check('no kg: refused', /at least one block/.test(await text('#sheet')) && !(await queue('FH_DISPATCH')).length); await shut();
  await p.fill('#cl-lk-03', '2200'); await p.fill('#cl-lk-04', '1100');
  check('the total is in kg', /3,300 kg/.test(await text('#cl-dtot')), await text('#cl-dtot'));
  await p.evaluate(() => document.querySelector('#cl-kind').scrollIntoView({ block: 'center' })); await p.screenshot({ path: out + '/dn-relai.png' });
  await p.check('#cl-est');
  await p.click('#cl-save'); await shut();
  d = await stand('FH_DISPATCH');
  check('Anggaran is kept in the note of the DN', d.every(x => x.note === 'Anggaran kg'));
  check('two rows, kg by block, bunches 0', d.map(x => x.block + ':' + x.loose_kg + ':' + x.bunches).sort().join() === '03:2200:0,04:1100:0', JSON.stringify(d));
  check('no lots and no kutip', !(await queue('FH_DISPATCH_LOT')).length && !(await queue('FH_COLLECT')).length);
  await go('field-harvest/collect');
  let body = await text('body');
  check('shown as buah relai in kg, not 0 tandan', /3,300 kg/.test(body) && !/Lori SA 2: 0 tandan/.test(body));
  check('the ramp still has all its fruit', /100/.test(await text('#cl-rows')) && /70/.test(await text('#cl-rows')));
  // correct: Buah relai -> Tandan -> Buah relai, nothing double
  const fix = async () => { await go('field-harvest/collect'); await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(q => /BETULKAN|CORRECT|Betulkan/.test(q.textContent) && q.offsetParent); x.click(); }); await p.waitForTimeout(400); };
  await fix();
  check('a correction keeps the Anggaran tick', await p.isChecked('#cl-est'));
  check('a correction opens with the saved kg', (await p.inputValue('#cl-lk-03')) === '2200');
  await p.click('#cl-k-tandan'); await p.waitForTimeout(250);
  await p.locator('#cl-rows input[data-lon="3-30"]').check(); await p.waitForTimeout(100);
  await p.click('#cl-save'); await shut();
  d = await stand('FH_DISPATCH');
  check('changed to Tandan: one row of 100, no kg left', d.length === 1 && d[0].note === '' && d[0].bunches === '100' && !d[0].loose_kg, JSON.stringify(d));
  check('its lot is there', (await stand('FH_DISPATCH_LOT')).length === 1);
  await fix(); await p.click('#cl-k-relai'); await p.waitForTimeout(250); await p.fill('#cl-lk-03', '2200'); await p.fill('#cl-lk-04', '1100');
  await p.click('#cl-save'); await shut();
  d = await stand('FH_DISPATCH');
  check('changed back to Buah relai: 2 rows, no bunches, no lots left', d.length === 2 && d.every(x => x.bunches === '0' && x.loose_kg) && !(await stand('FH_DISPATCH_LOT')).length, JSON.stringify(d) + JSON.stringify(await stand('FH_DISPATCH_LOT')));

  // ----- the ticket for the loose fruit DN -----
  await start('333333', { tarikhdn: true, dnrelai: false }, true);
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('fh.collect')); l.forEach(s => { s.date = EA.dayAgo(2); }); localStorage.setItem('fh.collect', JSON.stringify(l)); });
  await go('field-harvest/ticket'); await p.waitForSelector('#tk-save'); await p.waitForTimeout(300);
  await p.fill('#tk-do', '7766'); await p.waitForTimeout(400);
  check('the DN is found, with kg by block (also with the switch off)', /2,200 kg/.test(await text('#tk-lots')), await text('#tk-lots'));
  await p.fill('#tk-no', '014624'); await p.fill('#tk-w1', '9000'); await p.fill('#tk-w2', '6000'); await p.click('#tk-time');
  check('3.00 MT shared 2:1', /Blk 03: 2\.00 MT · Blk 04: 1\.00 MT/.test(await text('#tk-sum')), await text('#tk-sum'));
  const dayBefore = await ago(3);
  const tdate = async v => p.evaluate(x => { const i = document.querySelector('#tk-date'); i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  await tdate(dayBefore); await p.waitForTimeout(200); await p.click('#tk-save'); await p.waitForTimeout(300);
  check('a ticket before the DN date is stopped', /before the DN date/.test(await text('#sheet')) && !(await queue('FH_TICKET')).length, (await text('#sheet')).slice(0, 160)); await shut();
  await tdate(await ago(0)); await p.waitForTimeout(200); await p.click('#tk-save'); await p.waitForTimeout(300);
  check('2 days after the DN: a reason is asked', !!(await p.$('#tg-why')) && !(await queue('FH_TICKET')).length);
  await p.fill('#tg-why', 'lori rosak'); await p.click('#tg-ok'); await p.waitForTimeout(500);
  if (await p.isVisible('#gs-cancel').catch(() => false)) await p.click('#gs-cancel');
  await shut();
  const tk = await stand('FH_TICKET'), bl = await stand('FH_TICKET_BLOCK');
  check('the ticket is saved with the reason in its note', tk.length === 1 && /Tiket 2 hari selepas DN: lori rosak/.test(tk[0].note) && tk[0].bunches === '0' && Number(tk[0].abw_kg) === 0, JSON.stringify(tk));
  check('tonnes by block, no harvester lines', bl.map(x => x.block + ':' + Number(x.mt)).sort().join() === '03:2,04:1' && !(await queue('FH_TICKET_HARV')).length, JSON.stringify(bl));
  // ----- a ticket one day after the DN passes with no question -----
  await start('333333', { tarikhdn: true, dnrelai: false }, true);
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('fh.collect')); l.forEach(s => { s.date = EA.dayAgo(1); }); localStorage.setItem('fh.collect', JSON.stringify(l)); });
  await go('field-harvest/ticket'); await p.waitForSelector('#tk-save'); await p.waitForTimeout(300);
  await p.fill('#tk-do', '7766'); await p.waitForTimeout(400);
  await p.fill('#tk-no', '014625'); await p.fill('#tk-w1', '9000'); await p.fill('#tk-w2', '6000'); await p.click('#tk-time');
  await tdate(await ago(0)); await p.waitForTimeout(200); await p.click('#tk-save'); await p.waitForTimeout(500);
  const t1 = await stand('FH_TICKET');
  check('3,300 kg against 3,000 kg (under 20%): no "Betul?"', !(await p.$('#kf-ok')));
  check('1 day after the DN: saved, no question, empty note', !(await p.$('#tg-why')) && t1.length === 1 && t1[0].note === '', JSON.stringify(t1.map(x => x.note)));
  // ----- the DN's kg and the ticket more than 20% apart: asks, does not stop -----
  await start('333333', { tarikhdn: true, dnrelai: false }, true);
  await p.evaluate(() => { const l = JSON.parse(localStorage.getItem('fh.collect')); l.forEach(s => { s.date = EA.today(); }); localStorage.setItem('fh.collect', JSON.stringify(l)); });
  await go('field-harvest/ticket'); await p.waitForSelector('#tk-save'); await p.waitForTimeout(300);
  await p.fill('#tk-do', '7766'); await p.waitForTimeout(400);
  await p.fill('#tk-no', '014626'); await p.fill('#tk-w1', '8000'); await p.fill('#tk-w2', '6000'); await p.click('#tk-time');
  await p.click('#tk-save'); await p.waitForTimeout(400);
  check('3,300 kg against 2,000 kg: "Betul?" is asked', /3,300 kg/.test(await text('#sheet')) && !!(await p.$('#kf-ok')) && !(await queue('FH_TICKET')).length);
  await p.click('#kf-ok'); await p.waitForTimeout(500);
  check('Betul: the ticket is saved', (await stand('FH_TICKET')).length === 1);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})().catch(e => { console.log('FAIL v152-dn (error) — ' + e.message); process.exitCode = 1; });
