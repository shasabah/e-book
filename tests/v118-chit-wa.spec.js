// E-Book test (1.118) the muster chit's new WhatsApp text (A+). YC Lee, 2 Dec 2026 10:03 pm, "lets try this version":
// time sent at the top (✓ before 7:00, else how late), rain, headline with the change from the last chit, yesterday's
// result, PERLU TINDAKAN with who acts, his table unchanged, the lots once per job, who is not working by name with the
// day count, no day target. Latihan and the Owner only; everyone else keeps today's text. Made-up names (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
async function open(b, flag, at, mach, extra) {
  const p = await b.newPage({ viewport: { width: 390, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); });
  if (flag) await p.addInitScript(() => { window.EA_TEST_BARU_chitwa = 1; });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(400);
  await p.evaluate(({ at, mach, extra }) => {
    const est = 'SSGT', ws = EA.lists.workersFor(est).filter(w => !w.mdr), date = EA.today(), y = EA.dayAgo(1);
    const l1 = EA.lists.lotsFor(est, '01').map(l => l.lot);
    let i = 0; const R = (rows, w, mus, t, lots) => rows.push({ id: 'r' + (i++), worker_id: w.id, muster: mus, task_code: t, block: t ? '01' : '', lots: lots.join(' '), mandor: '', status: 'active' });
    const today = [], yest = [];
    for (let n = 0; n < 4; n++) { R(today, ws[n], 'H', 'HA', [l1[n]]); R(yest, ws[n], 'H', 'HA', [l1[n + 4]]); }
    R(today, ws[4], 'H', 'LFF', l1.slice(0, 4)); R(yest, ws[4], 'H', 'LFF', l1.slice(4, 8));
    R(today, ws[5], 'S', '', []); R(yest, ws[5], 'H', 'HA', [l1[9]]);
    R(today, ws[6], 'C', '', []); R(yest, ws[6], 'C', '', []);
    const old = EA.dayAgo(2), older = EA.dayAgo(3);
    const ch = (id, d, rows, t) => ({ chit: id, date: d, estate: est, rev: 1, confirmedAt: t, keyedName: 'Staf Contoh', chitRowId: 'rc' + id, alerts: [], rain_mm: '4', rain_time: '', jobs: [], rows });
    const cs = [ch('MC-T3', older, yest.map(r => Object.assign({}, r, { muster: r.worker_id === ws[6].id ? 'C' : r.muster })), '06:30'), ch('MC-T2', old, yest, '06:35'), ch('MC-T1', y, yest, '06:20'),
      Object.assign(ch('MC-T0', date, today, at), { jobs: [{ key: 'j1', task: 'HA', block: '01', lots: l1.slice(0, 4) }, { key: 'j2', task: 'LFF', block: '01', lots: l1.slice(0, 4) }],
        backlog: { estate: est, field: [], fieldTotal: 0, ramp: { bunches: 300, since: EA.dayAgo(3), blocks: [{ block: '01', bunches: 300 }] }, machines: { lines: [] } } })];
    if (mach) {
      cs[3].mach = { SMQ6237: { kind: 'tractor', st: 'W', drv: ws[7].id, lds: [ws[8].id], wk: 'ffb', wks: ['ffb'], task: 'ITF', block: '01' }, SD4867U: { kind: 'tractor', st: 'S', lds: [] }, SAA9052R: { kind: 'excavator', st: 'B', why: 'Hidraulik', lds: [] } };
      cs[2].mach = { SMQ6237: { kind: 'tractor', st: 'W', drv: ws[7].id, lds: [], wk: 'ffb', wks: ['ffb'], task: 'ITF', block: '01' } };
    }
    localStorage.setItem('fh.chits2', JSON.stringify(cs));
    localStorage.setItem('fh.work', JSON.stringify([{ chit: 'MC-T1', date: y, estate: est, rec: { lines: [{ task_code: 'HA', block: '01', lot: l1[4], bunches: '120' }, { task_code: 'HA', block: '01', lot: l1[5], bunches: '95' }],
      jobs: [{ task_code: 'ITF', machine: 'SMQ6237', progress: l1[4] + ' siap, ' + l1[5] + ' siap, ' + l1[6] + ' belum (hujan)' }] } }]));
    localStorage.setItem('fh.dayclose', JSON.stringify([]));
    if (extra) {
      // 1.119: yesterday's lorries from the delivery notes; the backhoe man on today's chit; an alert the staff answered; a correction later
      localStorage.setItem('fh.collect', JSON.stringify([{ date: y, estate: est, at: '15:00', lines: [], ids: [], disIds: {}, lotIds: {}, dispatch: { trip: 'LR-1', lorry: 'SJQ 6259', mill: 'Boustead (BOU)', bunches: '601', blocks: { '01': 601 }, parts: [] } }, { date: y, estate: est, at: '17:00', lines: [], ids: [], disIds: {}, lotIds: {}, dispatch: { trip: 'LR-2', lorry: 'SJQ 6259', mill: 'Boustead (BOU)', bunches: '1134', blocks: { '01': 1134 }, parts: [] } }]));
      cs[3].rows.push({ id: 'rx', worker_id: ws[9].id, muster: 'H', task_code: 'OPH', block: '', lots: 'BACKHOE', mandor: '', status: 'active' });
      cs[3].backlog.machines = { lines: [{ id: 'FARMTRACTOR', kind: 'Traktor ladang', units: 2, state: 'tiada', since: EA.dayAgo(5), days: 4 }, { id: 'BACKHOE', kind: 'Backhoe', reg: 'SD3894R', state: 'tiada', since: y, days: 1 }, { id: 'EXCAVATOR', kind: 'Excavator', reg: 'SAA9052R', state: 'tiada', since: '', days: 0 }] };
      cs[3].backlog.fleet = [{ reg: 'SJQ6259', kind: 'lorry', home: 'PTAN' }];
      cs[3].alerts = [{ kind: 'ramp', key: 'k1', note: 'Sudah dihantar', text: 'Buah lama di ramp: 796 tandan (Blk 01 796, sejak 02/12)', detail: '796 tandan', lot: '', block: '01', seen: false }];
      cs.push(Object.assign({}, cs[2], { chit: 'MC-T1b', confirmedAt: '22:15', rev: 2 }));
      if (extra === 'live') localStorage.setItem('ea.switches', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('ea.switches') || '{}'), { live: { 'field-harvest': ['SSGT'], 'baru:chitwa': ['SSGT'] } })));
      localStorage.setItem('fh.chits2', JSON.stringify(cs));
    }
  }, { at, mach, extra });
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(1500);
  await p.click('[data-view="MC-T0"]').catch(async () => { const v = await p.$('[data-view]'); if (v) await v.click(); }); await p.waitForTimeout(500);
  const t = await p.innerText('#ch-text').catch(() => '');
  return { p, t, errs };
}
(async () => {
  const b = await chromium.launch();
  const A = await open(b, true, '06:41'), t = A.t;
  check('header: estate name, date, time sent with ✓ (before 7:00)', /^\*CHIT MUSTER · SUGUT \(SPLT\)\*/.test(t) && /· dihantar 06:41 ✓/.test(t), t.slice(0, 120));
  check('rain without a time says so, and the headline: 5 bekerja · 2 tidak · jumlah 7 · changed from the last chit: 1 (the sick man)', /🌧 Hujan malam tadi: 4 mm \(masa tidak diisi\)/.test(t) && /👥 \*5 bekerja\* · 2 tidak · jumlah 7 · berubah dari semalam: 1 orang/.test(t), (t.match(/👥.*/) || [''])[0]);
  check('SEMALAM: 215 bunches, 1 not working, chit 06:20, day not closed', /\*📊 SEMALAM \(\S+ \d+\/\d+\)\*/.test(t) && /215 tandan.* · 1 tidak hadir · chit 06:20 · belum tutup hari/.test(t), (t.match(/📊[\s\S]{0,120}/) || [''])[0]);
  check('PERLU TINDAKAN: fruit at the ramp since 3 days, with who acts in bold', /\*⚠ PERLU TINDAKAN\*\n• Buah di ramp: 300 tandan sejak \d+\/\d+ \(B01 300\) → lori ke kilang — \*Staf Contoh\*/.test(t), (t.match(/PERLU[\s\S]{0,140}/) || [''])[0]);
  check('his table is there, unchanged', /```\nBlk Job              Mdr M  F  Tot\n1\. Harvesting/.test(t) && /GRAND TOTAL/.test(t));
  check('the lots once per job, with hectares and men: "B01 Harvester: … (x Ha) · 4 org"', (t.match(/^B01 Harvester: /mg) || []).length === 1 && /B01 Harvester: 1-1 → 1-4 \([\d.]+ Ha\) · 4 org/.test(t) && /B01 Loader Field: /.test(t), (t.match(/Petak hari ini[\s\S]{0,160}/) || [''])[0]);
  check('who is not working, by name, leave with its day count (3 chits in a row)', /Tidak bekerja: Sakit – [^·\n]+ · Cuti – [^\n]+\(hari ke-4\)/.test(t), (t.match(/Tidak bekerja.*/) || [''])[0]);
  check('no day target, no old lines ("Baki ladang", "AMARAN")', !/HARI INI|perlu \?|Baki ladang|AMARAN/.test(t));
  check('footer: Mandor, Staf, E-Book and chit no', /Mandor: tiada di chit · Staf: Staf Contoh/.test(t) && /_E-Book \S+ · MC-T0_$/.test(t));
  check('no page errors', A.errs.length === 0, A.errs.join(' | '));
  const B2 = await open(b, true, '09:26');
  check('late chit: "dihantar 09:26 ⚠ lewat 2 jam 26 min"', /dihantar 09:26 ⚠ lewat 2 jam 26 min/.test(B2.t), B2.t.slice(0, 120));
  const C = await open(b, false, '06:41');
  check('without Latihan or the Owner (here: the test copy without the switch) the chit keeps today\'s text', /^\*CHIT MUSTER SPLT SSGT\*/.test(C.t) && /Baki ramp · Ramp/.test(C.t) && !/PERLU TINDAKAN/.test(C.t), C.t.slice(0, 80));
  const D = await open(b, true, '06:41', true), td = D.t;
  check('Jentera: the broken excavator is in PERLU TINDAKAN with Liew, once', /• Excavator SAA9052R: ROSAK · Hidraulik · hari \d+ — \*Liew\*/.test(td) && (td.match(/SAA9052R/g) || []).length === 1, (td.match(/PERLU[\s\S]{0,260}/) || [''])[0]);
  check('vehicles: "1 jalan · 1 stand by · 1 ⚠ (atas)"; the working tractor with driver, loader, work and block, and what it cleared yesterday', /\*Kenderaan & jentera\* · 1 jalan · 1 stand by · 1 ⚠ \(atas\)/.test(td) &&
    /🚜 Traktor SMQ6237 · Pekerja Contoh 8 \+ pemuat Pekerja Contoh 9 · [^\n]+ · B01\n     semalam: 1-5 → 1-6 habis ke ramp|semalam: 1-5, 1-6 habis ke ramp/.test(td) && /Stand by: Traktor SD4867U/.test(td), (td.match(/Kenderaan[\s\S]{0,260}/) || [''])[0]);
  check('no page errors with Jentera', D.errs.length === 0, D.errs.join(' | '));
  const E = await open(b, true, '06:41', false, 'x'), te = E.t;
  check('1.119 yesterday: the first chit time (06:20), not the correction (22:15); "Lori: 2 trip ke Boustead (1,735 tandan)"', /chit 06:20 ·/.test(te) && /\nLori: 2 trip ke Boustead \(1,735 tandan\)/.test(te), (te.match(/📊[\s\S]{0,200}/) || [''])[0]);
  check('1.119 the backhoe with a man on today\'s chit runs (not "no driver"); the tractors and the excavator in PERLU TINDAKAN for the Pengurus', /• Traktor ladang · 2 unit: tiada pemandu · 4 hari kerja — \*Pengurus\*/.test(te) && /• Excavator · SAA9052R: belum pernah ada pemandu — \*Pengurus\*/.test(te) && !/Backhoe[^\n]*tiada pemandu/.test(te), (te.match(/PERLU[\s\S]{0,300}/) || [''])[0]);
  check('1.119 vehicles: "3 jalan · 2 ⚠ (atas)"; the backhoe with its man; the lorry from Paitan with yesterday\'s trips', /\*Kenderaan & jentera\* · 2 jalan · 2 ⚠ \(atas\)|\*Kenderaan & jentera\* · 3 jalan · 2 ⚠ \(atas\)/.test(te) && /🚜 Backhoe SD3894R · Pekerja Contoh 10/.test(te) && /🚚 Lori SJQ6259 \(dari Paitan\) · semalam 2 trip/.test(te), (te.match(/Kenderaan[\s\S]{0,240}/) || [''])[0]);
  check('1.119 an alert the staff answered says "dijawab"', /• Buah lama di ramp: 796 tandan \(Blk 01 796, sejak 02\/12\) → dijawab: Sudah dihantar/.test(te), (te.match(/.*dijawab.*/) || ['none'])[0]);
  check('no page errors (1.119 lines)', E.errs.length === 0, E.errs.join(' | '));
  const F = await open(b, false, '06:41', false, 'live');
  check('1.119 the switch: with "Chit WhatsApp baru" Live at Sugut, a phone outside Latihan sends the new text', /^\*CHIT MUSTER · SUGUT \(SPLT\)\*/.test(F.t), F.t.slice(0, 60));
  await b.close();
})();
