// E-Book test (Brief_EBook_Lebih_Laju v1.0, signed by YC Lee 27 Dec 2026 9:00 pm), Part A. Made-up names only.
// A: the new version comes to the phone quietly; MUAT shows only when it is whole, and then only switches (even with no
//    signal). A download cut halfway leaves the old version working. Records waiting to be sent are still there after MUAT.
//    A phone still on the version before this one moves over with its old button.
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), SITE = fs.mkdtempSync('/tmp/ebook-laju-'), PORT = 8794, URL0 = 'http://localhost:' + PORT + '/index.html';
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
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await new Promise(r => server.listen(PORT, r));
  const V = Number(fs.readFileSync(path.join(SITE, 'core/version.js'), 'utf8').match(/EA\.VERSION = (\d+)/)[1]);
  const b = await chromium.launch();
  // ---------- A
  mark('a');
  let cx = await b.newContext(), p = await cx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL0); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => navigator.serviceWorker.controller); await sleep(300);
  check('no notice when there is nothing new', await p.locator('#notice-update').isHidden());
  await p.evaluate(() => { localStorage.setItem('ea.user', JSON.stringify({ code: 'STF-UJI-01', name: 'Staf Contoh', role: 'Staff', estates: ['SSGT'], key: '111111' })); localStorage.setItem('ea.queue', JSON.stringify([{ tab: 'FH_WORK', row: { id: 'UJIAN-1', keyed_by: 'STF-UJI-01' } }])); EA.renderHome(); });
  setV(V + 1); mark('b'); cut = 'core/today.js';
  await p.evaluate(() => EA.prepareUpdate());
  check('a download cut halfway: no MUAT, still the old version', await p.locator('#notice-update').isHidden() && (await ver(p)) === V);
  await cx.setOffline(true); await p.reload(); await p.waitForFunction(() => window.EA && EA.VERSION);
  check('and the old version still opens with no signal, whole (not a mix)', (await ver(p)) === V && (await p.evaluate(() => EA.MARK)) === 'a');
  await cx.setOffline(false); cut = '';
  // the browser looks at sw.js by itself: that must not touch the old copy either
  await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); try { await r.update(); } catch (e) {} }); await sleep(500);
  check('the browser\'s own look at the site leaves the old copy alone', (await p.evaluate(async v => (await (await (await caches.open('ebook-v' + v)).match('core/today.js')).text()).includes('"a"'), V)));
  slow = 60;
  const quiet = p.evaluate(() => EA.prepareUpdate().then(() => document.dispatchEvent(new CustomEvent('ea:update-ready')))); await sleep(40);
  check('while it is still downloading, MUAT does not show', await p.locator('#notice-update').isHidden());
  await quiet; slow = 0;
  check('MUAT shows when every file is on the phone', await p.locator('#notice-update').isVisible() && (await ver(p)) === V, await p.innerText('#notice-update'));
  await cx.setOffline(true);
  const t0 = Date.now(); await p.click('#load-btn'); await p.waitForFunction(v => window.EA && EA.VERSION === v && document.readyState === 'complete', V + 1, { timeout: 15000 }).catch(() => {});
  const ms = Date.now() - t0;
  check('MUAT switches at once, even with no signal', (await ver(p)) === V + 1 && ms < 3000 && (await p.evaluate(() => EA.MARK)) === 'b', ms + ' ms');
  await cx.setOffline(false); await sleep(500);
  check('the record waiting to be sent is still there after MUAT', await p.evaluate(() => JSON.parse(localStorage.getItem('ea.queue'))[0].row.id === 'UJIAN-1'));
  check('the notice is gone, one copy is kept, and it is not fetched twice', await p.locator('#notice-update').isHidden() && await p.evaluate(async v => (await caches.keys()).join() === 'ebook-v' + v && !(await navigator.serviceWorker.getRegistration()).waiting, V + 1), (await p.evaluate(() => caches.keys())).join());
  // a phone on the version before this one: its own old button (1.151's code) must bring it over
  setV(V + 2); mark('c');
  await p.evaluate(async v => {
    const sw = new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 10000); });
    const reg = await navigator.serviceWorker.register('sw.js?v=' + v, { updateViaCache: 'none' }); await reg.update();
    if (reg.installing || reg.waiting) await sw;
  }, V + 2);
  await p.reload(); await p.waitForFunction(() => window.EA && EA.VERSION);
  check('a phone on the version before this one comes over with its old MUAT', (await ver(p)) === V + 2 && (await p.evaluate(() => EA.MARK)) === 'c');
  check('no errors on the page (A)', !errs.length, errs.join(' | '));
  await cx.close();
  await b.close(); server.close(); fs.rmSync(SITE, { recursive: true, force: true });
})().catch(e => { console.log('FAIL ' + e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
