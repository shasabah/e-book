// E-Book test (1.141) Brief_Kenapa_Tak_Boleh_Kunci v1.1, B + C, signed by YC Lee 17 Dec 2026 7:22 am ("Sign b plus c"), §6A cases
// added 7:26 am. B: the reason card shows by itself (reason, who acts, one button; "Bukan ini masalah saya"). C: a round ? at
// the top opens the answer book (questions for his position, search), TANYA SOALAN LAIN and Soalan saya. A refused record is
// never lost: KUNCI SEMULA. Behind Ciri baru "bantuan" (Latihan first). Fake office, made-up names and numbers (Rule 8).
const vis = async (p, sel, tag) => { const r = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), vh: innerHeight }; }, sel); console.log('VIS', tag, sel, r ? (r.bottom <= r.vh && r.top >= 0 ? 'SEEN without scrolling' : 'NEEDS SCROLL') + ' ' + JSON.stringify(r) : 'not found'); };
const PH = [["hantar", "hantar"], ["tak boleh hantar", "hantar"], ["tidak boleh hantar", "hantar"], ["rekod tak masuk", "hantar"], ["tak sampai", "hantar"], ["line", "tiadaisyarat"], ["tiada line", "tiadaisyarat"], ["isyarat", "tiadaisyarat"], ["no signal", "tiadaisyarat"], ["offline", "tiadaisyarat"], ["update", "muat"], ["versi", "muat"], ["muat", "muat"], ["hari tutup", "ditutup"], ["ditutup", "ditutup"], ["buka hari", "ditutup"], ["betulkan", "ditutup"], ["salah isi", "ditutup"], ["edit", "ditutup"], ["chit", "tiadachit"], ["chit tak sampai", "tiadachit"], ["chit hilang", "tiadachit"], ["tandan", "tandankosong"], ["tandan kosong", "tandankosong"], ["jumlah tandan", "tandankosong"], ["bunches", "tandankosong"], ["trailer", "trailer"], ["trailer rosak", "trailer"], ["buah tak angkat", "trailer"], ["buah gugur", "buahgugur"], ["brondol", "buahgugur"], ["brondolan", "buahgugur"], ["timbang", "buahgugur"], ["loose fruit", "buahgugur"], ["traktor", "traktor"], ["semua habis", "traktor"], ["petak", "traktor"], ["pin", "pin"], ["lupa pin", "pin"], ["tukar pin", "pin"], ["password", "pin"], ["kata laluan", "pin"], ["latihan", "latihan"], ["tutup hari", "tutuphari"], ["tak boleh tutup", "tutuphari"], ["pekerja tiada", "luarchit"], ["nama pekerja tiada", "luarchit"], ["pekerja estet lain", "estetlain"], ["jumlah tak sama", "jumlahkertas"], ["kertas", "jumlahkertas"], ["kerja", "stafkerja"], ["kunci", "ditutup"], ["tak boleh kunci", "ditutup"]];
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const { chromium } = require('playwright');
const pad = n => String(n).padStart(2, '0');
const ago = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const PORT = process.env.EB_PORT || '8765';
(async () => {
  const b = await chromium.launch();
  const state = { role: 'Clerk', chits: [], reports: [], sent: [] };
  async function page(flag) {
    const p = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 });
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    if (flag) await p.addInitScript(() => { window.EA_TEST_BARU_bantuan = 1; });
    await p.route('https://script.google.com/**', async rt => {
      const q = JSON.parse(rt.request().postData() || '{}');
      const sw = { live: { 'field-harvest': ['MELU', 'SSGT'] }, rupaBaru: ['MELU'], rupaEstates: ['MELU'], keraniDn: ['MELU'], keraniKerja: ['MELU'] };
      let o = { ok: true, sw };
      if (q.action === 'login') o = { ok: true, user: state.role === 'Clerk' ? { code: 'CLK-MELU-01', name: 'Kerani Contoh', role: 'Clerk', estates: ['MELU'] } : { code: 'STF-MELU-01', name: 'Staf Contoh', role: 'Staff', estates: ['MELU'] }, sw };
      else if (q.action === 'chits') o = { ok: true, estate: q.estate, at: '', chits: q.estate === 'MELU' ? state.chits : [] };
      else if (q.action === 'dayclose') o = { ok: true, estate: q.estate, from: '2020-01-01', days: [] };
      else if (q.action === 'backlog') o = { ok: true, estate: q.estate, at: '', field: [], fieldTotal: 0, ramp: { bunches: 0, blocks: [] }, checks: [], grading: [], tonnage: null, ownLorries: [] };
      else if (q.action === 'todo') o = { ok: true, items: [], sw };
      else if (q.action === 'myReports') o = { ok: true, reports: state.reports };
      else if (q.action === 'saveBatch') { state.sent = state.sent.concat(q.items || []); o = { ok: true, results: (q.items || []).map(it => ({ ok: true, id: it.row.id })) }; }
      rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    });
    return p;
  }
  async function login(p, role, extra) {
    state.role = role;
    await p.goto('http://localhost:' + PORT + '/index.html');
    await p.evaluate(x => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P94')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/X/exec'));
      Object.keys(x || {}).forEach(k => localStorage.setItem(k, JSON.stringify(x[k]))); }, extra);
    await p.evaluate(() => EA.setLang('bm'));
    await p.reload(); await p.fill('#key', '583920'); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(1000);
  }
  const D = ago(1);
  const row = (id, w, task, block, lots) => ({ id, worker_id: w, muster: 'H', task_code: task, block, lots, mandor: '', machine: '', note: '', k2: '' });
  const chitD = { chit: 'MC-MELU-B-1', date: D, estate: 'MELU', office: true, rev: 1, keyedBy: 'STF-MELU-01', keyedName: 'Staf Contoh', confirmedAt: D + ' 06:52', work: [], jobdays: [],
    rows: [row('m1', 'W-MELU-001', 'HA', '06', '6-4'), row('m2', 'W-MELU-002', 'HA', '06', '6-4')] };
  state.chits = [chitD];


  // ---- 1 · the refused message: a box, words not cut, stays until tapped (every estate, with or without Bantuan) ----
  let p = await page(false);
  await login(p, 'Clerk');
  await p.evaluate(d => { localStorage.setItem('ea.refused', JSON.stringify([{ id: 'X9', tab: 'FH_WORK', date: d, error: 'day_closed', at: Date.now(), estate: 'MELU' }])); window.dispatchEvent(new CustomEvent('ea:refused', { detail: { n: 1 } })); }, D);
  await p.waitForTimeout(300);
  const box = () => p.evaluate(() => { const t = document.getElementById('toast'); const r = t.getBoundingClientRect(); return { hidden: t.hidden, text: t.innerText, l: r.left, r: r.right, w: r.width, h: r.height, vw: innerWidth }; });
  let b1 = await box();
  await p.screenshot({ path: '/tmp/v136-ditolak.png' });
  check('1: the reason is shown in full: closed day, MINTA BETULKAN CHIT, "Tekan untuk tutup"', !b1.hidden && /1 rekod ditolak \(\d\d\/\d\d\): Hari itu sudah ditutup \(TUTUP HARI\)\. Pembetulan hanya melalui MINTA BETULKAN CHIT \(kerani\), dalam 5 hari\./.test(b1.text) && /Tekan untuk tutup/.test(b1.text), b1.text);
  check('1: a box, not a bubble: inside the screen and wider than it is tall', b1.l >= 8 && b1.r <= b1.vw - 8 && b1.w > b1.h && b1.w > b1.vw * 0.7, JSON.stringify(b1));
  await p.waitForTimeout(4000);
  check('1: still there after 4 seconds (it used to go after 3)', !(await box()).hidden);
  await p.evaluate(() => EA.ui.toast('2 dihantar')); await p.waitForTimeout(300);
  check('1: a short message can show over it …', /2 dihantar/.test((await box()).text));
  await p.waitForTimeout(3500);
  check('… and the reason comes back after it', /Hari itu sudah ditutup/.test((await box()).text) && !(await box()).hidden);
  await p.click('#toast'); await p.waitForTimeout(200);
  check('1: one tap closes it', (await box()).hidden);
  await p.evaluate(() => EA.ui.toast('Selamat datang, Staf')); await p.waitForTimeout(200);
  const b2 = await box();
  check('1: a short message is still one short line, and goes by itself', b2.h < 60 && !/Tekan untuk tutup/.test(b2.text), JSON.stringify(b2));
  await p.waitForTimeout(3500);
  check('… gone after 3 seconds', (await box()).hidden);
  check('no page errors (1)', p.errs.length === 0, p.errs.join(' | '));
  await p.close();

  // ---- 2 · search with the words people really type (53 phrases from the practical test, 17 Dec) ----
  p = await page(true);
  await login(p, 'Staff');
  const res = await p.evaluate(ph => ph.map(([q, want]) => { const ids = EA.bantuan.search(EA.lists.jawapan, q).map(a => a.id); return { q, want, first: ids[0] || '', top2: ids.slice(0, 2).indexOf(want) >= 0 }; }), PH);
  const first = res.filter(r => r.first === r.want).length, top2 = res.filter(r => r.top2).length, none = res.filter(r => !r.first);
  check('2: 52 or more of the 53 find the right answer first', first >= 52, first + ' of ' + res.length + ' · not first: ' + res.filter(r => r.first !== r.want).map(r => r.q + '→' + r.first).join(', '));
  check('2: all 53 have the right answer in the first two', top2 === res.length, res.filter(r => !r.top2).map(r => r.q + '→' + r.first).join(', '));
  check('2: none finds nothing', none.length === 0, none.map(r => r.q).join(', '));
  const S = q => p.evaluate(q => EA.bantuan.search(EA.lists.jawapan, q).map(a => a.id), q);
  check('2: "tak boleh tutup" no longer gives the tractor ("tak" inside "traktor")', (await S('tak boleh tutup'))[0] === 'tutuphari');
  check('2: only small words ("tak boleh") keeps the whole list', (await S('tak boleh')).length === 17);
  check('2: nonsense finds nothing', (await S('zzzz')).length === 0);
  check('2: "lf" (two letters) matches the whole word only', (await S('lf'))[0] === 'buahgugur');
  check('no page errors (2)', p.errs.length === 0, p.errs.join(' | '));
  await p.close();

  // ---- 3 · the answer book on a small phone (Kerani at Meliau) ----
  p = await page(true);
  await login(p, 'Clerk');
  await p.click('#help-btn'); await p.waitForTimeout(400);
  const pos = await p.evaluate(() => { const f = s => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }; return { ask: f('#bt-ask'), rep: f('#bt-rep'), list: f('#bt-list'), vh: innerHeight }; });
  await p.screenshot({ path: '/tmp/v136-buku.png' });
  check('3: TANYA SOALAN LAIN and LAPORKAN MASALAH are on screen without scrolling (360 × 640)', pos.ask.bottom <= pos.vh && pos.rep.bottom <= pos.vh, JSON.stringify(pos));
  check('3: … above the list of questions', pos.ask.top < pos.list.top);
  await p.fill('#bt-find', 'tak boleh hantar'); await p.waitForTimeout(250);
  const o = await p.$$eval('#bt-list .bt-q', xs => xs.map(x => ({ id: x.dataset.btq, open: x.open })));
  check('3: "tak boleh hantar": the right answer first, and open', o.length && o[0].id === 'hantar' && o[0].open && o.filter(x => x.open).length === 1, JSON.stringify(o));
  await p.fill('#bt-find', 'brondol'); await p.waitForTimeout(250);
  const o2 = await p.$$eval('#bt-list .bt-q', xs => xs.map(x => ({ id: x.dataset.btq, open: x.open })));
  check('3: "brondol" finds loose fruit for the Kerani', o2.length && o2[0].id === 'buahgugur' && o2[0].open, JSON.stringify(o2));
  await p.screenshot({ path: '/tmp/v136-brondol.png' });
  await p.fill('#bt-find', 'zzzz'); await p.waitForTimeout(200);
  check('3: nothing found: says so and points to TANYA SOALAN LAIN', /Tekan TANYA SOALAN LAIN/.test(await p.innerText('#bt-list')));
  check('no page errors (3)', p.errs.length === 0, p.errs.join(' | '));
  await b.close();
})();
