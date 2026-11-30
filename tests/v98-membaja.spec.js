// E-Book test (1.94) Membaja in the new look. Brief_Membaja_Rupa_Baru, signed by Yu Chen on 24 Nov 2026 ("since is the new
// look . i sign and do it now"); sample "E-Book Membaja" approved ("ok"). His rules: "dose and variety of fertilizer in the
// programme cannot be change unless aprroval from the owner"; "the bag should have option split even".
// Made-up names and fertiliser only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P13')); localStorage.setItem('ea.rupaBaru', '1'); });
  await p.evaluate(() => EA.setLang('bm'));
  await p.reload(); await p.fill('#key', '111111'); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { const x = [...document.querySelectorAll('#home button,#home a')].find(e => /▾/.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button,li,a')].find(e => /sugut/i.test(e.innerText)); if (x) x.click(); });
  await p.waitForTimeout(400);
  const s = await p.evaluate(() => {
    const est = 'SSGT', all = EA.lists.workersFor(est), date = EA.today(), month = date.slice(0, 7);
    localStorage.setItem('fh.prog.' + est + '.' + month, JSON.stringify({ at: Date.now(), programme: [{ task: 'MAN', block: '01', month: month, round: 'Baja Contoh', ha: 30, dose: 2.5 }], lots: {}, lotJobs: {} }));
    const men = all.slice(0, 2).map(w => w.id), LOTS = ['1-13', '1-14', '1-15', '1-16', '1-17'];
    const d = { date: date, marks: {}, jobOf: {}, jobs: [{ key: 'j1', task: 'MAN', block: '01', lots: LOTS, mandor: '' }], nextJob: 2, checker: 'Ujian', rain_mm: '0', rain_time: '' };
    men.forEach(w => { d.marks[w] = 'H'; d.jobOf[w] = 'j1'; });
    all.slice(2).concat(EA.lists.mandorsFor(est)).forEach(w => { d.marks[w.id] = 'C'; });
    localStorage.setItem('fh.draft2', JSON.stringify({ SSGT: d }));
    return { men, lots: LOTS };
  });
  await p.evaluate(() => { location.hash = 'field-harvest'; }); await p.waitForTimeout(900);
  // 1.104: on the chit each job is one line; Membaja's programme and bags are in its sheet
  check('chit: Membaja is one line, red "KURANG BEG" (35 bags planned for 2 × 20)', /KURANG BEG/.test(await p.innerText('[data-rbchj="j1"]')), await p.innerText('[data-rbchj="j1"]'));
  check('1.115: the chit line shows the bags too ("35 beg")', /· 35 beg · 2 orang/.test((await p.innerText('[data-rbchj="j1"]')).replace(/\s+/g, ' ')), await p.innerText('[data-rbchj="j1"]'));
  await p.click('[data-rbchj="j1"]'); await p.waitForTimeout(400);
  const pan = () => p.evaluate(() => (document.querySelector('.man-panel') || {}).innerText || '');
  let t = await pan();
  check('chit: the fertiliser and dose come from the programme, locked', /🔒 Ikut program · Baja Contoh · 2.5 kg sepokok/.test(t), t.replace(/\s+/g, ' ').slice(0, 200));
  check('chit: bags per lot = palms × dose ÷ 50, rounded up (1-13 158 palms → 8)', /1-13 · 8/.test(t) && /=\s*35 beg/.test(t), t.replace(/\s+/g, ' ').slice(0, 260));
  // 1.116: the target is said once, on the bar above (amber), not again in the panel
  check('1.116: the panel does not repeat the target (said once, on the bar)', !/Sasaran/.test(t) && !/KURANG 5 beg/.test(t), t.replace(/\s+/g, ' ').slice(0, 300));
  check('chit: BAWA DARI STOR 35 beg', /BAWA DARI STOR[\s\S]*35 beg/.test(t));
  // 1.115 (YC Lee 30 Nov 7:38 pm: "at beginning of chit only show how many lot was choose. What about bag?")
  const bar = await p.evaluate(() => { const x = document.querySelector('#jb-tot'); return x ? x.className + '|' + x.innerText.replace(/\s+/g, ' ') : ''; });
  check('1.116: the bar carries the bags against the target, amber (not red) when short, and says what to do', /rb-tot-a/.test(bar) && !/rb-tot-r/.test(bar) && /5 petak · [\d.]+ Ha · 35 beg/.test(bar) && /Sasaran 2 × 20 = 40 · kurang 5 · tambah petak atau kurangkan orang/.test(bar), bar);
  const sv = await p.evaluate(() => document.querySelector('#jb-save').innerText.replace(/\s+/g, ' '));
  check('1.116: SIMPAN names the bags (SIMPAN · 5 petak · 35 beg)', /SIMPAN · 5 petak · 35 beg/i.test(sv), sv);
  const lot13 = await p.evaluate(() => { const x = document.querySelector('#jb-lots [data-lot="1-13"]'); return x ? x.innerText.replace(/\s+/g, ' ') : ''; });
  check('1.115: each Membaja lot button shows the bags it needs (1-13 · 8 beg)', /1-13 8 beg/.test(lot13), lot13);
  await p.click('#jb-lots [data-lot="1-18"]'); await p.waitForTimeout(200);
  const bar2 = await p.evaluate(() => document.querySelector('#jb-tot').innerText.replace(/\s+/g, ' '));
  check('1.115: a lot tapped changes the bags on the bar at once', /6 petak · [\d.]+ Ha · \d+ beg/.test(bar2) && !/· 35 beg/.test(bar2), bar2);
  await p.click('#jb-lots [data-lot="1-18"]'); await p.waitForTimeout(200);
  check('chit: the dose has no box to type — only a request to the Owner', await p.locator('.man-panel input').count() === 0 && await p.locator('[data-mreq]').count() === 1);
  // ask for a change
  await p.click('[data-mreq="j1"]'); await p.waitForSelector('#mr-ok');
  await p.fill('#mr-d', '2'); await p.fill('#mr-w', 'pokok muda di petak 1-17'); await p.click('#mr-ok'); await p.waitForTimeout(300);
  await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(200);
  await p.click('[data-rbchj="j1"]'); await p.waitForTimeout(400);
  t = await pan();
  check('MINTA TUKAR: shows "menunggu lulus Pemilik", the chit keeps the programme dose', /menunggu lulus Pemilik/i.test(t) && /2.5 kg sepokok/.test(t) && /=\s*35 beg/.test(t), t.replace(/\s+/g, ' ').slice(0, 300));
  // save the chit
  await p.evaluate(() => EA.ui.closeSheet()); await p.waitForTimeout(200);
  await (async () => { if (await p.$('#fh-rain-no') && await p.getAttribute('#fh-rain-no', 'aria-pressed') !== 'true') { await p.click('#fh-rain-no'); await p.waitForTimeout(150); } await p.click('#fh-check'); })();
  await p.waitForTimeout(400); if (await p.$('#ck-go')) { await p.click('#ck-go'); await p.waitForTimeout(300); }
  await p.waitForSelector('#cf-ok'); await p.click('#cf-ok'); await p.waitForTimeout(600);
  const q = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').map(it => ({ tab: it.tab, kind: it.row.kind, lot: it.row.lot, bags: it.row.bags, mat: it.row.material, dose: it.row.dose, detail: it.row.detail })));
  const bawa = q.filter(x => x.tab === 'FH_MATERIAL' && x.kind === 'bawa');
  check('SIMPAN CHIT: one FH_MATERIAL "bawa" row a lot, 35 bags in all, fertiliser and dose with it', bawa.length === 5 && bawa.reduce((a, x) => a + x.bags, 0) === 35 && bawa.every(x => x.mat === 'Baja Contoh' && x.dose === 2.5), JSON.stringify(bawa).slice(0, 300));
  const ask = q.find(x => x.tab === 'FH_ALERT' && x.kind === 'doseask');
  check('the change goes to the Owner as one alert "doseask"', !!ask && /Baja Contoh 2.5 kg → Baja Contoh 2 kg/.test(ask.detail), JSON.stringify(ask));
  const wa = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('fh.chits2')).slice(-1)[0]; return EA.fh.chitText(c); });
  check('the WhatsApp chit says BAWA DARI STOR and the change asked', /BAWA DARI STOR · Membaja Blk 01: 35 beg Baja Contoh/.test(wa) && /Minta tukar \(lulus Pemilik\)/.test(wa), wa.split('\n').filter(l => /BAWA|Minta/.test(l)).join(' | '));

  // ---------- Kerja ----------
  await p.evaluate(() => { EA.ui.closeSheet(); location.hash = ''; }); await p.waitForTimeout(200);
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(1200);
  await p.click('[data-rbj="j1"]'); await p.waitForTimeout(300);   // v1.99: Kerja opens on the list
  const body = () => p.innerText('[data-rbjob].on .rb-jb');
  t = await body();
  check('Kerja: 🔒 fertiliser and dose, bawa 35 beg', /🔒 Baja Contoh · 2.5 kg sepokok · bawa 35 beg/.test(t), t.slice(0, 160));
  check('Kerja: ① lots first, each with what it needs', /① Petak habis dibaja\?/.test(t) && /1-13 · perlu 8 beg/.test(t));
  check('1.116: SEMUA HABIS for the lots; the men\'s bags locked until the lots are answered', await p.locator('[data-mallh="j1"]').count() === 1 && await p.locator('.rb-lockd').count() === 1 && await p.locator('[data-mbag]').count() === 0 && await p.locator('[data-meven]').count() === 0);
  check('1.116: the bar above SIAP says the next step', /^Langkah: jawab 5 petak lagi \(atau SEMUA HABIS\)/.test(await p.innerText('#rb-done-hint')), await p.innerText('#rb-done-hint'));
  await p.click('[data-mallh="j1"]'); await p.waitForTimeout(300);   // 1.116: SEMUA HABIS answers every lot at once
  check('1.116: SEMUA HABIS sets every lot HABIS with its bags; BAHAGI SAMA opens; the bar says the next step', (await p.locator('[data-ml$="|Y"][aria-pressed="true"]').count()) === s.lots.length && await p.locator('[data-meven="j1"]').count() === 1 && await p.locator('[data-mallh]').count() === 0 &&
    /^Langkah: tekan BAHAGI SAMA, atau isi beg setiap orang \(2 orang lagi\)/.test(await p.innerText('#rb-done-hint')), await p.innerText('#rb-done-hint'));
  t = await body();
  check('HABIS fills the bags the lot needed, dose right', (await p.inputValue('[data-mused="j1|1-13"]')) === '8' && /dos betul/.test(t));
  // 1.117 (sample item 4): − / + beside the bags; one tap changes it by 1, the number can still be typed
  await p.click('.stp:has([data-mused="j1|1-13"]) [data-stp="1"]'); await p.waitForTimeout(300);
  const up = await p.inputValue('[data-mused="j1|1-13"]');
  await p.click('.stp:has([data-mused="j1|1-13"]) [data-stp="-1"]'); await p.waitForTimeout(300);
  check('1.117: + makes 8 bags 9, − brings it back to 8', up === '9' && (await p.inputValue('[data-mused="j1|1-13"]')) === '8', up);
  await p.fill('[data-mused="j1|1-15"]', '5'); await p.press('[data-mused="j1|1-15"]', 'Tab'); await p.waitForTimeout(250);
  t = await body();
  check('5 bags on a lot that needs 7: "dos kurang?" and the reasons', /dos kurang\?/.test(t) && /Pokok mati \/ kosong/.test(t), t.replace(/\s+/g, ' ').slice(0, 400));
  await p.click('[data-mwhy="j1|1-15|pokok"]'); await p.waitForTimeout(200);
  await p.click('[data-ml="j1|1-17|N"]'); await p.waitForTimeout(150);
  await p.fill('[data-mused="j1|1-17"]', '2'); await p.press('[data-mused="j1|1-17"]', 'Tab'); await p.waitForTimeout(250);
  await p.click('[data-mwhy="j1|1-17|hujan"]'); await p.waitForTimeout(200);
  t = await body();
  check('BELUM: baki 4 beg · sambung esok', /baki 4 beg · sambung esok/.test(t));
  check('bawa 35 · guna 29 · pulang 6', /35\s*bawa[\s\S]*29\s*guna[\s\S]*6\s*pulang/.test(t), t.replace(/\s+/g, ' ').match(/\d+ bawa.*pulang/));
  // 1.115 (YC Lee 30 Nov 7:40 pm: "If I split even or certain workers can do more?"): one man did more — key him, then ISI BAKI
  await p.fill('[data-mbag="j1|' + s.men[0] + '"]', '20'); await p.press('[data-mbag="j1|' + s.men[0] + '"]', 'Enter'); await p.waitForTimeout(300);
  const restTxt = await p.evaluate(() => [...document.querySelectorAll('[data-rbjob].on .rb-prog')].map(x => x.innerText).join(' | '));
  check('1.115: ② says how many bags are left to give out (20 / 29 · baki 9)', /20 \/ 29 beg · baki 9/.test(restTxt), restTxt);
  await p.click('[data-mrest="j1|' + s.men[1] + '"]'); await p.waitForTimeout(250);
  const b2 = await p.evaluate(m => { const d = Object.values(JSON.parse(localStorage.getItem('fh.workdraft')))[0]; return m.map(w => d.pbags.j1[w]); }, s.men);
  check('1.115: ISI BAKI gives the second man what is left (20 + 9)', b2.join('+') === '20+9', b2.join('+'));
  await p.click('[data-meven="j1"]'); await p.waitForTimeout(250);
  const bags = await p.evaluate(m => { const d = Object.values(JSON.parse(localStorage.getItem('fh.workdraft')))[0]; return m.map(w => d.pbags.j1[w]); }, s.men);
  check('BAHAGI SAMA: 29 ÷ 2 = 15 + 14 (the extra to the first man)', bags.join('+') === '15+14', bags.join('+'));
  await p.click('[data-mpul="j1|N"]'); await p.waitForTimeout(150); await p.click('[data-mpulw="j1|ladang"]'); await p.waitForTimeout(200);
  check('the job reads SIAP ✓ (1.117: one word, SIAP)', /SIAP ✓/.test(await p.innerText('[data-rbjob="j1"] .rb-jh')), await p.innerText('[data-rbjob="j1"] .rb-jh'));
  const st = await p.evaluate(() => { const d = Object.values(JSON.parse(localStorage.getItem('fh.workdraft')))[0]; return { st: d.status.j1, dose: d.dose.j1, prog: d.prog.j1, why: d.lotwhy.j1 }; });
  check('the old screen\'s fields are filled: job BELUM SIAP, 1-17 not done with its reason, the dose from the programme', st.st.done === 'N' && st.prog['1-17'] === '0' && st.prog['1-13'] === '100' && /hujan · baki 4 beg/.test(st.why['1-17'].note) && st.dose === '2.5', JSON.stringify(st).slice(0, 300));
  // SIMPAN
  await p.evaluate(() => { localStorage.setItem('ea.queue', '[]'); });
  await p.click('#rb-done'); await p.waitForTimeout(400);
  await p.click('#wk-check'); await p.waitForTimeout(500);
  const sheet1 = await p.evaluate(() => document.getElementById('sheet').innerText.replace(/\s+/g, ' ').slice(0, 300));
  for (let i = 0; i < 3; i++) { const go = await p.$('#wc-ok, #wp-ok, #ck-go'); if (go) { await go.click(); await p.waitForTimeout(400); } }
  const q2 = await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue') || '[]').map(it => ({ tab: it.tab, kind: it.row.kind, lot: it.row.lot, bags: it.row.bags, done: it.row.done, reason: it.row.reason, task: it.row.task_code })));
  const guna = q2.filter(x => x.tab === 'FH_MATERIAL' && x.kind === 'guna'), pul = q2.find(x => x.tab === 'FH_MATERIAL' && x.kind === 'pulang');
  check('SIMPAN: one "guna" row a lot, 29 bags in all, the short lot and the unfinished lot with their reasons', guna.length === 5 && guna.reduce((a, x) => a + x.bags, 0) === 29 &&
    /dos kurang: Pokok mati/.test(guna.find(x => x.lot === '1-15').reason) && guna.find(x => x.lot === '1-17').done === 'N' && /Hujan/.test(guna.find(x => x.lot === '1-17').reason), JSON.stringify(guna).slice(0, 400));
  check('and one "pulang" row: 0 back, "Tinggal di ladang"', !!pul && pul.bags === 0 && pul.reason === 'Tinggal di ladang', JSON.stringify(pul));
  const work = q2.filter(x => x.tab === 'FH_WORK' && x.task === 'MAN');
  check('the work lines are saved as before (FH_WORK, MAN)', work.length >= 2, String(work.length) + ' · ' + sheet1);
  const ap = await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('fh.chits2')).slice(-1)[0];
    localStorage.setItem('ea.todo.SSGT', JSON.stringify({ at: Date.now(), code: 'x', items: [{ id: 'DD:A2', dose: { chit: c.chit, block: '01', fert: 'Baja Contoh', dose: 2, ok: true } }] }));
    return [EA.fh.manApproved('SSGT', c.chit, '01'), EA.fh.manApproved('SSGT', 'OTHER', '01')]; });
  check('a LULUS from the Owner (on the staff\'s Perlu tindakan) gives that chit and block the new dose, and nothing else', ap[0] && ap[0].dose === 2 && ap[1] === null, JSON.stringify(ap));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
})();
