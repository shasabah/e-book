// E-Book test (1.113) Jentera peringkat 1 on the morning chit. Handoff_Jentera_Peringkat_1, YC Lee 30 Nov 2026 3:57 pm
// ("keep the standby button and build the sample"); Brief_Jentera_2 signed 27 Nov; sample v6. One line per machine,
// opened from yesterday; BEKERJA / SIMPANAN / ROSAK; the driver moved only after asking; the chit not confirmed while
// a machine is incomplete; one FH_MACHDAY row per machine; the WhatsApp chit lists only what is not normal.
// Machine reg numbers are the company's own list; people are made-up test workers (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); }); await p.waitForTimeout(400);

  // switch: off for the estate, the Owner still sees it; a Staff login would not (checked in the office test of the switch)
  check('switch off: the Owner (new look) has Jentera on his own login', await p.evaluate(() => EA.jentera('SSGT')) === true);
  check('… not in the old look', await p.evaluate(() => { localStorage.removeItem('ea.rupaBaru'); const r = EA.jentera('SSGT'); localStorage.setItem('ea.rupaBaru', '1'); return r; }) === false);

  const ids = await p.evaluate(() => {
    const est = 'SSGT', all = EA.lists.workersFor(est).filter(w => !w.mdr), t = EA.today(), d = new Date(t + 'T00:00:00'); d.setDate(d.getDate() - 1);
    const y = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    localStorage.setItem('fh.chits2', JSON.stringify([])); localStorage.setItem('fh.work', JSON.stringify([])); localStorage.setItem('fh.collect', JSON.stringify([]));
    localStorage.setItem('fh.dayclose', JSON.stringify([{ estate: est, date: y, closedAt: '18:00', status: 'closed' }]));
    localStorage.setItem('fh.backlog.SSGT', JSON.stringify({ estate: est, at: '05:30', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [],
      fleet: [{ reg: 'SJQ6259', kind: 'lorry', model: 'Howo Sinotruck TX371', home: 'PTAN', trips: {} }, { reg: 'SMQ6237', kind: 'tractor', model: 'Kinta SB100', home: 'SSGT' },
        { reg: 'SD4867U', kind: 'tractor', model: 'Kinta SB90 904', home: 'SSGT' }, { reg: 'SD3894R', kind: 'backhoe', model: 'JCB Backhoe 3DX', home: 'SSGT', meter: 7836, meterAt: y },
        { reg: 'SAA9052R', kind: 'excavator', model: 'Hitachi EX120', home: 'SSGT' }] }));
    const dr = { date: t, nextJob: 2, marks: {}, jobOf: {}, rain_mm: '0', rain_time: '', notes: {}, alertNotes: {}, jobs: [{ key: 'j1', task: 'HA', block: '01', lots: ['1-7', '1-8'], mandor: '' }] };
    all.slice(0, 3).forEach(w => { dr.marks[w.id] = 'H'; dr.jobOf[w.id] = 'j1'; });
    localStorage.setItem('fh.draft2', JSON.stringify({ SSGT: dr }));
    return { hv: all.slice(0, 3).map(w => w.id), d1: all[3].id, ld: all[4].id, d2: all[5].id, d3: all[6].id, rest: all.slice(7).map(w => w.id).concat(EA.lists.mandorsFor(est).map(w => w.id)) };
  });
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(1200);
  const draft = () => p.evaluate(() => JSON.parse(localStorage.getItem('fh.draft2')).SSGT);
  const line = reg => p.evaluate(r => { const x = document.querySelector('#fh-mach [data-jt="' + r + '"]'); return x ? x.innerText.replace(/\s+/g, ' ') : ''; }, reg);
  const tap = async sel => { await p.click(sel); await p.waitForTimeout(150); };

  const rows = await p.evaluate(() => [...document.querySelectorAll('#fh-mach [data-jt]')].map(x => x.dataset.jt).join(' '));
  check('JENTERA: one line per machine Sugut sees (Paitan\'s lorry included)', rows === 'SJQ6259 SMQ6237 SD4867U SD3894R SAA9052R', rows);
  check('first day, nothing known: each line asks "PILIH HARI INI"', (await p.innerText('#fh-mach')).match(/PILIH HARI INI/g).length === 5);
  check('the chit button says "5 JENTERA BELUM LENGKAP"', /5 JENTERA BELUM LENGKAP/.test(await p.innerText('#fh-check')), await p.innerText('#fh-check'));
  check('the old kind-level Jentera card is not shown beside it', !(await p.$('#fh-jentera')) && !/Traktor ladang/.test(await p.innerText('#fh-mach')));
  await tap('#fh-addjob'); await p.waitForTimeout(250);
  const quick = await p.evaluate(() => [...document.querySelectorAll('#jb-quick [data-quick], #jb-more [data-quick]')].map(x => x.dataset.quick));
  check('Tambah kerja: ITF, LFF, OP and ETF are on the machine lines, not on the buttons', !quick.some(c => ['ITF', 'LFF', 'OP', 'ETF'].indexOf(c) >= 0) && quick.indexOf('HA') >= 0, quick.join(','));
  await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(150);

  // a tractor carrying fruit: driver, block from the harvest, a loader
  await tap('#fh-mach [data-jt="SMQ6237"]'); await tap('#jt-sh [data-jst="W"]');
  check('BEKERJA: no driver yet reads "Tiada pemandu" ticked', await p.getAttribute('#jt-sh [data-jtdrv=""]', 'aria-pressed') === 'true');
  await tap('#jt-sh [data-jtmore="drv"]'); await tap('#jt-sh [data-jtdrv="' + ids.d1 + '"]');
  check('the main work starts on "Buah ladang → ramp" (ITF) and the block on the harvest\'s (Blk 01)', await p.getAttribute('#jt-sh [data-jtwk="ffb"]', 'aria-pressed') === 'true' && await p.getAttribute('#jt-sh [data-jtblk="01"]', 'aria-pressed') === 'true');
  check('step 5 Pemuat shows (tractor carrying fruit)', /5 · Pemuat/.test(await p.innerText('#jt-sh')));
  await tap('#jt-sh [data-jtmore="ld"]');
  const ldOffer = await p.evaluate(() => [...document.querySelectorAll('#jt-sh [data-jtld]')].map(x => x.dataset.jtld).filter(String));
  check('loader list: the harvesters and the driver himself are not offered', !ids.hv.some(h => ldOffer.indexOf(h) >= 0) && ldOffer.indexOf(ids.d1) < 0 && ldOffer.indexOf(ids.ld) >= 0, ldOffer.length + ' offered');
  await tap('#jt-sh [data-jtld="' + ids.ld + '"]');
  // 1.115 (YC Lee 30 Nov 7:14 pm): a tractor may take more than one work — morning send workers, then the fruit
  await tap('#jt-sh [data-jtwk="workers"]');
  check('tractor: a second work can be ticked (Hantar pekerja ke ladang), the fruit stays ticked', await p.getAttribute('#jt-sh [data-jtwk="workers"]', 'aria-pressed') === 'true' && await p.getAttribute('#jt-sh [data-jtwk="ffb"]', 'aria-pressed') === 'true' && /lebih satu/.test(await p.innerText('#jt-sh')));
  await tap('#jt-ok');
  let d = await draft();
  let itf = d.jobs.find(j => j.mach === 'SMQ6237' && j.task === 'ITF'), lff = d.jobs.find(j => j.mach === 'SMQ6237' && j.task === 'LFF');
  check('saved: an ITF job on SMQ6237 for the driver, the harvest\'s lots, and its own LFF job for the loader', !!itf && d.jobOf[ids.d1] === itf.key && itf.lots.join(' ') === '1-7 1-8' && !!lff && d.jobOf[ids.ld] === lff.key && lff.lots.join(' ') === '1-7 1-8', JSON.stringify(d.jobs));
  check('the tractor\'s line names both works', /Buah ladang → ramp \+ Hantar pekerja ke ladang/.test(await line('SMQ6237')), await line('SMQ6237'));
  check('the tractor is not drawn twice (no "Traktor & pemuat" line among the jobs)', !/Traktor & pemuat/.test(await p.innerText('#fh-jobs')), await p.innerText('#fh-jobs'));

  await tap('#fh-mach [data-jt="SD4867U"]'); await tap('#jt-sh [data-jst="S"]'); await tap('#jt-ok');
  check('stand by with no driver: SIMPANAN, nothing to answer', /SIMPANAN/.test(await line('SD4867U')), await line('SD4867U'));
  await tap('#fh-mach [data-jt="SD3894R"]'); await tap('#jt-sh [data-jst="W"]'); await tap('#jt-sh [data-jtmore="drv"]');
  // 1.115 (YC Lee 30 Nov 7:11 pm): a man already on another job is not offered as a driver; another machine's driver is
  const offered = await p.evaluate(() => [...document.querySelectorAll('#jt-sh [data-jtdrv]')].map(x => x.dataset.jtdrv));
  check('driver list: the harvesters and the loader (already on a job) are not offered; the tractor\'s driver is (asks Pindah?); free men are',
    !ids.hv.some(h => offered.indexOf(h) >= 0) && offered.indexOf(ids.ld) < 0 && offered.indexOf(ids.d1) >= 0 && offered.indexOf(ids.d2) >= 0, offered.length + ' offered');
  await tap('#jt-sh [data-jtdrv="' + ids.d2 + '"]');
  await tap('#jt-sh [data-jtwk="road"]');
  check('backhoe working with no block: SIMPAN reads PILIH BLOK', /PILIH BLOK/.test(await p.innerText('#jt-ok')), await p.innerText('#jt-ok'));
  await tap('#jt-sh [data-jtblk="02"]'); await tap('#jt-ok');
  check('backhoe line: driver · Baiki jalan · Blk 02', /Baiki jalan · Blk 02/.test(await line('SD3894R')) && /^OPR/.test(await line('SD3894R')), await line('SD3894R'));
  await tap('#fh-mach [data-jt="SAA9052R"]'); await tap('#jt-sh [data-jst="B"]');
  check('ROSAK: SIMPAN shut until what broke is picked', await p.$eval('#jt-ok', x => x.disabled) && /PILIH APA ROSAK/.test(await p.innerText('#jt-ok')));
  await tap('#jt-sh [data-jtwhy="Hidraulik"]');
  // Peringkat baik pulih (Ciri baru "baiki"): the third tap, a photo of the fault; off, the sheet is as before
  check('no photo is asked while Ciri baru "baiki" is off', await p.locator('#jt-foto').count() === 0);
  await p.evaluate(() => { window.EA_TEST_BARU_baiki = 1; }); await tap('#jt-sh [data-jtwhy="Hidraulik"]');
  check('baiki on: the photo is offered, and the chit does not wait for it', await p.locator('#jt-foto').count() === 1 && await p.isEnabled('#jt-ok'));
  await p.setInputFiles('#jt-foto input', { name: 'x.png', mimeType: 'image/png', buffer: Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; c.getContext('2d').fillRect(0, 0, 300, 200); return c.toDataURL('image/png').split(',')[1]; }), 'base64') });
  await p.waitForSelector('#jt-foto.on'); await p.waitForTimeout(200);
  check('the photo is taken and waits in the phone, not counted as unsent', /✅/.test(await p.innerText('#jt-foto')) && await p.evaluate(() => EA.foto.recount().then(c => c.p + c.r)) === 0);
  await tap('#jt-ok');
  check('excavator line: ROSAK · Hidraulik · hari 1 · Liew dimaklumkan', /Hidraulik · hari 1 · Liew dimaklumkan/.test(await line('SAA9052R')) && /ROSAK/.test(await line('SAA9052R')), await line('SAA9052R'));
  await tap('#fh-mach [data-jt="SJQ6259"]'); await tap('#jt-sh [data-jst="W"]'); await tap('#jt-sh [data-jtmore="drv"]'); await tap('#jt-sh [data-jtdrv="' + ids.d3 + '"]');
  check('a lorry has no "Di mana" step', !/Di mana/.test(await p.innerText('#jt-sh')));
  await tap('#jt-ok');
  check('lorry line: ETF · Ramp → kilang', /^ETF/.test(await line('SJQ6259')) && /Ramp → kilang/.test(await line('SJQ6259')), await line('SJQ6259'));

  // moving a driver asks first
  await tap('#fh-mach [data-jt="SD4867U"]'); await tap('#jt-sh [data-jst="W"]'); await tap('#jt-sh [data-jtdrv="' + ids.d2 + '"]');
  const ask = await p.evaluate(() => { const a = document.querySelector('#jt-ask'); return a ? a.innerText.replace(/\s+/g, ' ') : ''; });
  check('picking the backhoe\'s driver asks "… kini memandu SD3894R. Pindah?"', /kini memandu SD3894R/.test(ask) && /TIADA PEMANDU/.test(ask), ask);
  await tap('#jt-nomove'); d = await draft();
  check('BATAL: nothing moved', d.jobOf[ids.d2] === d.jobs.find(j => j.mach === 'SD3894R').key);
  await tap('#jt-sh [data-jtdrv="' + ids.d2 + '"]'); await tap('#jt-move'); await tap('#jt-ok');
  check('YA, PINDAH: SD3894R becomes TIADA PEMANDU', /TIADA PEMANDU/.test(await line('SD3894R')) && /Jentera elok, tiada pemandu/.test(await line('SD3894R')), await line('SD3894R'));
  await tap('#fh-mach [data-jt="SD3894R"]'); await tap('#jt-sh [data-jtdrv="' + ids.d2 + '"]'); await tap('#jt-move'); await tap('#jt-ok');
  await tap('#fh-mach [data-jt="SD4867U"]'); await tap('#jt-sh [data-jst="S"]'); await tap('#jt-ok');
  check('and back: the backhoe has its driver, the tractor stands by', /Baiki jalan/.test(await line('SD3894R')) && /SIMPANAN/.test(await line('SD4867U')));

  // stand by with a driver: what does he do today?
  await tap('#fh-mach [data-jt="SJQ6259"]'); await tap('#jt-sh [data-jst="S"]');
  check('lorry put on stand by with its driver: asks what he does (SIMPAN shut)', /buat apa hari ini/.test(await p.innerText('#jt-sh')) && await p.$eval('#jt-ok', x => x.disabled));
  await tap('#jt-sh [data-jtsdo="absent"]'); await tap('#jt-ok'); d = await draft();
  check('"Tidak hadir": the driver is marked T on the chit', d.marks[ids.d3] === 'T' && /tidak hadir/.test(await line('SJQ6259')), await line('SJQ6259'));
  await tap('#fh-mach [data-jt="SJQ6259"]'); await tap('#jt-sh [data-jst="W"]'); await tap('#jt-ok'); d = await draft();
  check('back to BEKERJA: the same driver is on the lorry again, present', d.marks[ids.d3] === 'H' && d.jobOf[ids.d3] === d.jobs.find(j => j.mach === 'SJQ6259').key);

  // confirm: no machine incomplete any more; everyone else absent; save
  check('every machine complete: the button no longer names JENTERA', !/JENTERA/.test(await p.innerText('#fh-check')), await p.innerText('#fh-check'));
  await p.evaluate(r => { const a = JSON.parse(localStorage.getItem('fh.draft2')); r.forEach(id => { a.SSGT.marks[id] = 'T'; }); localStorage.setItem('fh.draft2', JSON.stringify(a)); location.hash = 'x'; location.hash = 'field-harvest'; }, ids.rest);
  await p.waitForTimeout(900);
  await tap('#fh-check'); await p.waitForTimeout(300);
  for (let i = 0; i < 4 && !(await p.$('#cf-ok')); i++) { const g = await p.$('#ck-go') || await p.$('#lo-all') || await p.$('#lo-next'); if (g) { await g.click(); await p.waitForTimeout(400); } }
  if (!(await p.$('#cf-ok'))) console.log('SHEET: ' + (await p.innerText('#sheet').catch(() => '')).slice(0, 500));
  const wa = await p.evaluate(() => { const x = document.querySelector('#sheet pre.chit'); return x ? x.innerText : ''; });
  check('WhatsApp chit: the Jentera block lists only what is not normal (the broken excavator)', /\*JENTERA · MACHINES\*\n• Excavator SAA9052R: ROSAK · Hidraulik · hari 1/.test(wa) && !/SMQ6237|SD4867U|SJQ6259/.test(wa.split('JENTERA · MACHINES')[1].split('```')[0]), wa.slice(0, 600));
  await tap('#cf-ok'); await p.waitForTimeout(400);
  const out = await p.evaluate(() => {
    const q = JSON.parse(localStorage.getItem('ea.queue') || '[]'), c = JSON.parse(localStorage.getItem('fh.chits2'))[0];
    return { md: q.filter(x => x.tab === 'FH_MACHDAY').map(x => x.row), mu: q.filter(x => x.tab === 'FH_MUSTER').map(x => x.row), c };
  });
  const md = r => out.md.find(x => x.reg_no === r) || {};
  const ph = await p.evaluate(id => EA.foto.local(id).then(l => l.map(x => x.kind + x.reg)), out.md.find(x => x.reg_no === 'SAA9052R').id);
  check('the photo now belongs to that machine\'s row of the chit', ph.join() === 'rosakSAA9052R', ph.join());
  check('five FH_MACHDAY rows, one per machine', out.md.length === 5, out.md.map(x => x.reg_no + ':' + x.state).join(' '));
  check('… tractor W, its driver, ffb, ITF, Blk 01, loader Y', md('SMQ6237').state === 'W' && md('SMQ6237').worker_id === ids.d1 && md('SMQ6237').work === 'ffb,workers' && md('SMQ6237').task_code === 'ITF' && md('SMQ6237').block === '01' && md('SMQ6237').loader === 'Y', JSON.stringify(md('SMQ6237')));
  check('… stand by S, broken B with why Hidraulik, backhoe road OPR Blk 02, lorry mill ETF', md('SD4867U').state === 'S' && md('SAA9052R').state === 'B' && md('SAA9052R').why === 'Hidraulik' &&
    md('SD3894R').work === 'road' && md('SD3894R').task_code === 'OPR' && md('SD3894R').block === '02' && md('SJQ6259').work === 'mill' && md('SJQ6259').task_code === 'ETF');
  const mr = id => out.mu.find(x => x.worker_id === id) || {};
  check('the driver\'s chit row carries the machine (FH_MUSTER machine); the loader\'s too; a harvester\'s none', mr(ids.d1).machine === 'SMQ6237' && mr(ids.d1).task_code === 'ITF' && mr(ids.ld).machine === 'SMQ6237' && mr(ids.ld).task_code === 'LFF' && !mr(ids.hv[0]).machine, JSON.stringify([mr(ids.d1), mr(ids.ld)]));
  check('the saved chit keeps each machine\'s day (c.mach) and its row ids', out.c && out.c.mach && out.c.mach.SAA9052R.st === 'B' && Object.keys(out.c.machRows || {}).length === 5);

  // next morning: opens from yesterday
  await p.evaluate(() => {
    const cs = JSON.parse(localStorage.getItem('fh.chits2')), d = new Date(EA.today() + 'T00:00:00'); d.setDate(d.getDate() - 1);
    cs[0].date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); cs[0].chit = 'MC-Y1';
    localStorage.setItem('fh.chits2', JSON.stringify(cs)); localStorage.setItem('fh.draft2', JSON.stringify({})); localStorage.setItem('ea.queue', '[]');
    EA.ui.closeSheet(); location.hash = 'x'; location.hash = 'field-harvest';
  });
  await p.waitForTimeout(1200);
  d = await draft();
  check('next morning the machines open filled from yesterday (driver, work, block; broken stays broken)', /Baiki jalan · Blk 02/.test(await line('SD3894R')) && /ROSAK/.test(await line('SAA9052R')) && /SIMPANAN/.test(await line('SD4867U')) &&
    d.jobOf[ids.d1] === (d.jobs.find(j => j.mach === 'SMQ6237') || {}).key && d.marks[ids.d1] === 'H', await line('SD3894R') + ' | ' + await line('SAA9052R'));
  check('the broken excavator counts on: ROSAK · hari 2', /Hidraulik · hari 2/.test(await line('SAA9052R')), await line('SAA9052R'));
  check('the "same as last" button still shows (machines are not the jobs)', !!(await p.$('#fh-copy')));
  await tap('#fh-copy'); await p.waitForTimeout(500); d = await draft();
  check('SAME AS LAST: harvesters copied, machines rebuilt once (no ITF without a machine, no double)', d.jobs.filter(j => j.task === 'ITF').length === 1 && d.jobs.filter(j => j.task === 'ITF')[0].mach === 'SMQ6237' && d.jobs.filter(j => j.task === 'HA').length === 1,
    JSON.stringify(d.jobs.map(j => j.task + ':' + (j.mach || ''))));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
