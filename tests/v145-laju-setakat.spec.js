// E-Book test (Brief_EBook_Lebih_Laju v1.0, signed by YC Lee 27 Dec 2026 9:00 pm), Part C. Made-up names only.
// C: the last saved list shows at once with its time; the most important request goes first and at most five are out
//    together; a screen a person opens never waits behind them; saved data never shows to a different login or in Latihan.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), SITE = fs.mkdtempSync('/tmp/ebook-laju2-'), PORT = 8795, URL0 = 'http://localhost:' + PORT + '/index.html';
['index.html', 'sw.js', 'manifest.webmanifest', 'core', 'lists', 'rooms'].forEach(f => fs.cpSync(path.join(root, f), path.join(SITE, f), { recursive: true }));
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let cut = '', slow = 0;
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
  const f = path.join(SITE, p); if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  const body = fs.readFileSync(f);
  setTimeout(() => {
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache', 'Content-Length': body.length });
    if (cut && p.endsWith(cut)) { res.write(body.subarray(0, body.length >> 1)); return setTimeout(() => res.destroy(), 50); }   // the line drops halfway
    res.end(body);
  }, slow);
});
const setV = n => { const f = path.join(SITE, 'core/version.js'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/EA\.VERSION = \d+;/, 'EA.VERSION = ' + n + ';')); };
const mark = t => { const f = path.join(SITE, 'core/today.js'); fs.writeFileSync(f, fs.readFileSync(path.join(root, 'core/today.js'), 'utf8') + '\nEA.MARK = "' + t + '";\n'); };
const ver = p => p.evaluate(() => EA.VERSION);
const OFFICE = 'https://script.google.com/macros/s/X/exec', sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await new Promise(r => server.listen(PORT, r));
  const V = Number(fs.readFileSync(path.join(SITE, 'core/version.js'), 'utf8').match(/EA\.VERSION = (\d+)/)[1]);
  const b = await chromium.launch();
  // ---------- C
  let cx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Kuching', serviceWorkers: 'block' }), p = await cx.newPage(); const errs2 = []; p.on('pageerror', e => errs2.push(e.message));
  let log = [], out = 0, most = 0, wait = 150, fail = false;
  await p.route('https://script.google.com/**', async rt => {
    const bd = JSON.parse(rt.request().postData() || '{}'), a = bd.action; log.push(a); out++; most = Math.max(most, out);
    await sleep(wait); out--;
    const sw = { testModeOff: true, live: { 'field-harvest': ['SSGT', 'PTAN', 'MELU'] }, cleanFrom: '' }; let o = { ok: true, sw };
    if (a === 'login') o = { ok: true, sw, user: bd.key === '222222' ? { code: 'OWN-UJI-02', name: 'Pemilik Dua', role: 'Owner', estates: ['SSGT', 'PTAN'] } : { code: 'OWN-UJI-01', name: 'Pemilik Contoh', role: 'Owner', estates: ['SSGT', 'PTAN'] } };
    else if (fail) o = { ok: false, error: 'busy' };
    else if (a === 'todo') o = { ok: true, estate: bd.estate, items: [{ id: 'X1', p: 1, bm: (bd.latihan ? 'Latihan ' : 'Kerja ') + bd.key.slice(0, 1) + ' ' + bd.estate, en: 'x', go: '#field-harvest' }] };
    else if (a === 'late') o = { ok: true, today: '2026-12-28', at: '2026-12-28 09:05', estates: [{ estate: 'SSGT', board: {}, items: [], manager: 'Pengurus Contoh' }] };
    else if (a === 'people') o = { ok: true, people: [{ id: 'PW1', name: 'Penuai Satu', estate: 'SSGT' }] };
    else if (a === 'workers') o = { ok: true, people: [], pending: [], hq: [], fixes: [], flags: [] };
    else if (a === 'mills') o = { ok: true, estate: bd.estate, mills: [], requests: [] };
    await rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) }).catch(() => {});
  });
  await p.clock.install({ time: new Date('2026-12-28T09:05:00+08:00') });
  await p.goto(URL0);
  await p.evaluate(l => { localStorage.clear(); localStorage.setItem('ea.phone', '"P41"'); localStorage.setItem('ea.sendLink', JSON.stringify(l)); }, OFFICE);
  await p.reload(); await p.fill('#key', '111111'); log = []; most = 0;
  await p.waitForSelector('#home:not([hidden])'); await p.waitForSelector('.td-load, .td-at');
  check('the first time, the box says it is loading (not empty)', /memuat dari pejabat/.test(await p.innerText('#todo')), await p.innerText('#todo'));
  await p.waitForFunction(() => /Kerja 1 SSGT/.test(document.getElementById('todo').innerText)); await p.waitForFunction(() => !EA.asking());
  const reads = log.filter(a => a !== 'login');
  check('Perlu tindakan is asked first, then Susulan harian', reads[0] === 'todo' && reads[1] === 'late', reads.join());
  check('at most five requests are out together', most <= 5 && reads.length >= 5, most + ' together, ' + reads.length + ' in all');
  check('every request of the first page still goes, once each', ['todo', 'late', 'people', 'workers', 'mills'].every(a => reads.filter(x => x === a).length === 1), reads.join());
  check('the list says its time', /setakat 9:05 am/.test(await p.innerText('#todo h2')), await p.innerText('#todo h2'));
  // opened again later: the saved list at once, then the new one
  await p.clock.setFixedTime(new Date('2026-12-28T20:55:00+08:00')); wait = 700;
  await p.reload(); await p.waitForSelector('#todo .td-it');
  let h = await p.innerText('#todo h2');
  check('opened again: the last list shows at once, with its time, and says it is updating', /setakat 9:05 am/.test(h) && /sedang dikemas kini/.test(h) && !/8:55/.test(h), h);
  check('Susulan harian too', /setakat 9:05 am/.test(await p.innerText('#late')) && /sedang dikemas kini/.test(await p.innerText('#late')));
  await p.waitForFunction(() => /8:55 pm/.test(document.querySelector('#todo h2').innerText));
  check('and it changes by itself when the new one comes', !/dikemas kini/.test(await p.innerText('#todo h2')), await p.innerText('#todo h2'));
  await p.waitForFunction(() => !EA.asking());
  // the office does not answer: the old list and its own time stay
  await p.clock.setFixedTime(new Date('2026-12-29T07:10:00+08:00')); fail = true; wait = 100;
  await p.reload(); await p.waitForSelector('#todo .td-it'); await p.waitForFunction(() => !EA.asking()); await sleep(200);
  h = await p.innerText('#todo h2');
  check('office busy: the old list stays with its own day and time', /setakat 28\/12 8:55 pm/.test(h) && !/dikemas kini/.test(h), h);
  fail = false;
  // a screen a person opens does not wait behind the line
  wait = 600; await p.evaluate(() => { ['ea.people.at', 'ea.late'].forEach(k => localStorage.removeItem(k)); Object.keys(localStorage).filter(k => /^ea\.(todo|workers|mills)/.test(k)).forEach(k => localStorage.removeItem(k)); });
  log = []; await p.reload(); await p.waitForFunction(() => EA.asking() >= 5); await sleep(100);
  await p.evaluate(() => { EA.ask('history', { estate: 'SSGT', month: '2026-12' }); }); await sleep(150);
  check('a screen a person opens is asked at once, before the rest of the line', log.indexOf('history') === 5, log.join());
  // another login on the same phone, and Latihan
  await p.waitForFunction(() => !EA.asking());
  await p.evaluate(() => { EA.logout(); EA.renderHome(); }); wait = 900;
  await p.fill('#key', '222222'); await p.waitForSelector('#home:not([hidden])'); await sleep(200);
  check('another login never sees the saved list', !/Kerja 1/.test(await p.innerText('#home')), (await p.innerText('#todo')).slice(0, 60));
  await p.waitForFunction(() => /Kerja 2 SSGT/.test(document.getElementById('todo').innerText)); await p.waitForFunction(() => !EA.asking());
  await p.evaluate(() => { EA.setPractice(true); EA.renderHome(); });
  check('Latihan never shows the real saved list', !/Kerja 2/.test(await p.innerText('#todo')), (await p.innerText('#todo')).slice(0, 60));
  await p.waitForFunction(() => /Latihan 2/.test(document.getElementById('todo').innerText)); await p.waitForFunction(() => !EA.asking());
  await p.evaluate(() => { EA.setPractice(false); EA.renderHome(); });
  check('and the real page never shows the practice list', !/Latihan 2/.test(await p.innerText('#todo')), (await p.innerText('#todo')).slice(0, 60));
  await p.waitForFunction(() => !EA.asking());
  // logged out while requests still wait in the line: they are dropped, never sent as someone else
  await p.evaluate(() => { Object.keys(localStorage).filter(k => /^ea\.(todo|workers|mills|late|people|lmarks|admin)/.test(k)).forEach(k => localStorage.removeItem(k)); });
  await p.reload(); await p.waitForFunction(() => EA.asking() > 5); log = [];
  await p.evaluate(() => { EA.logout(); EA.renderHome(); }); await sleep(1500);
  check('logged out: what still waited in the line is not sent', log.length === 0 && await p.evaluate(() => EA.asking() === 0), log.join());
  check('no errors on the page (C)', !errs2.length, errs2.join(' | '));
  await b.close(); server.close(); fs.rmSync(SITE, { recursive: true, force: true });
})().catch(e => { console.log('FAIL ' + e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
