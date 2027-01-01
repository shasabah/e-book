// E-Book test (1.156): dark mode. YC Lee, 30 Dec 2026, 7:39 pm: the change log showed pale words on a pale card on his phone.
// Every page of Admin and Lists, and the first pages, opened with the phone in dark mode: no word may stand on a colour it
// cannot be read on. In light mode nothing changes. Made-up people only (Rule 8).
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const fs = require('fs'); const vm = require('vm'); const crypto = require('crypto');
const code = fs.readFileSync(require('path').resolve(__dirname, '..', 'server', 'core.gs'), 'utf8');

function Sheet(rows) { this.rows = rows; }
Sheet.prototype.getLastRow = function () { return this.rows.length; };
Sheet.prototype.getLastColumn = function () { return this.rows.length ? this.rows[0].length : 0; };
const unq = v => typeof v === 'string' && v[0] === "'" ? v.slice(1) : v;
Sheet.prototype.appendRow = function (r) { this.rows.push(r.map(unq)); };
Sheet.prototype.getRange = function (r, c, nr, nc) { const s = this; return {
  getValues: () => s.rows.slice(r - 1, r - 1 + (nr || 1)).map(x => { const y = x.slice(c - 1, c - 1 + (nc || 1)); while (y.length < (nc || 1)) y.push(''); return y; }),
  getDisplayValue: () => String((s.rows[r - 1] || [])[c - 1] || ''),
  getDisplayValues: () => s.rows.slice(r - 1, r - 1 + (nr || 1)).map(x => { const y = x.slice(c - 1, c - 1 + (nc || 1)).map(v => String(v)); while (y.length < (nc || 1)) y.push(''); return y; }),
  setValue: v => { while (s.rows.length < r) s.rows.push([]); s.rows[r - 1][c - 1] = unq(v); },
  createTextFinder: t => ({ matchEntireCell: () => ({ findNext: () => { for (let i = r - 1; i < r - 1 + nr; i++) if (String(s.rows[i][c - 1]) === String(t)) return { getRow: () => i + 1 }; return null; } }) }),
  setValues: v => { v.forEach((row, i) => row.forEach((x, j) => { s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; s.rows[r - 1 + i][c - 1 + j] = unq(x); })); } }; };
Sheet.prototype.getMaxColumns = function () { return 60; };
Sheet.prototype.insertColumnsAfter = function () {};
const KL = d => new Date(d.getTime() + 8 * 3600e3).toISOString();
const fmt = (d, tz, f) => { const s = KL(d); return f.replace('yyyy', s.slice(0, 4)).replace('MM', s.slice(5, 7)).replace('dd', s.slice(8, 10)).replace('HH', s.slice(11, 13)).replace('mm', s.slice(14, 16)).replace('ss', s.slice(17, 19)); };
const tabs = {}, props = {}, cache = {};
const ctx = {
  SpreadsheetApp: { openById: () => ({ getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = new Sheet([])) }) },
  Utilities: { formatDate: fmt, getUuid: () => crypto.randomUUID(), DigestAlgorithm: { SHA_256: 's' },
    computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s).digest()).map(x => x > 127 ? x - 256 : x) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
  LockService: { getScriptLock: () => ({ waitLock: () => {}, tryLock: () => true, releaseLock: () => {} }) },
  ContentService: { createTextOutput: s => ({ setMimeType: () => s }), MimeType: { JSON: 'json' } },
  Session: { getScriptTimeZone: () => 'Asia/Kuala_Lumpur' }
};
vm.createContext(ctx); vm.runInContext(code, ctx);
ctx.setupTestCopy();
ctx.addUser('OWN-ALL-01', 'Pemilik Contoh', 'Owner', 'SDK,MELU,SSGT,PTAN,TKRS,KWNN', '583920');
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ version: 99, phone: 'P01' }, body)) } }));
const OWN = '583920';
const day = n => fmt(new Date(Date.now() - n * 864e5), '', 'yyyy-MM-dd'), today = day(0);
// The test copy starts in test mode; the trial switches as at the estates (test mode off, Field & Harvest open at SSGT).
ctx.setJson_('SWITCHES', { testModeOff: true, live: { 'field-harvest': ['SSGT'] } });
const mk = (role, est, nm) => { const u = post({ key: OWN, action: 'userAdd', name: nm, role: role, estates: est }); post({ key: u.pin, action: 'login', phone: u.phone }); return u; };
const stf = mk('Staff', ['SSGT'], 'Staf Contoh'), clk = mk('Clerk', ['SSGT'], 'Kerani Contoh'), mgr = mk('Manager', ['SSGT'], 'Pengurus Contoh'), hq = mk('HQ', ['SDK', 'SSGT'], 'HQ Contoh');
const P = (key, ph) => b => post(Object.assign({ key: key, phone: ph }, b));
const own = P(OWN, 'P01'), asC = P(clk.pin, clk.phone), asM = P(mgr.pin, mgr.phone), asH = P(hq.pin, hq.phone), asS = P(stf.pin, stf.phone);
// Rows straight into the book (the office's own way of adding a line), for the records the app keys elsewhere.
let nId = 0;
const put = (tab, o, est) => { const sh = ctx.roomTab_(ctx.book_(), tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const row = Object.assign({ id: tab + '-' + (++nId), date: today, company: 'SPLT', estate: est || 'SSGT', keyed_by: 'OWN-ALL-01', keyed_at: today + ' 07:00', phone: 'P01', status: 'active', replaces: '' }, o);
  sh.appendRow(head.map(c => row[c] === undefined ? '' : row[c])); return row; };
// Four made-up workers. W1 at work today, W2 last at work 9 days ago, W3 never on a chit, W4 new (started 2 days ago).
[['SSGTW01', 'Ali Contoh', 'Tuai'], ['SSGTW02', 'Ben Contoh', 'Tuai'], ['SSGTW03', 'Chong Contoh', 'Am'], ['SSGTW04', 'Dani Contoh', 'Am']].forEach(w => put('LIST_PEOPLE', { worker_id: w[0], name: w[1], job: w[2], gang: w[2], sex: 'M', mandor: '', active: 'Y' }));
put('WORKER_LOG', { worker_id: 'SSGTW04', name: 'Dani Contoh', kind: 'new', day: day(2), note: 'baru masuk' });
put('FH_MUSTER', { chit: 'C0', worker_id: 'SSGTW01', muster: 'H', task_code: 'HA' });
put('FH_MUSTER', { chit: 'C9', worker_id: 'SSGTW02', muster: 'H', task_code: 'HA', date: day(9) });
put('FH_MUSTER', { chit: 'C0', worker_id: 'SSGTW03', muster: 'A' });
// a typed question, so that Admin › Problems shows its ANSWER button
put('APP_ERROR', { where: 'tanya: Kerja Ladang › Tutup hari', message: 'Contoh soalan', stack: '', version: '203', agent: 'contoh' });
(async () => {
  const { chromium } = require('playwright'); const br = await chromium.launch(), out = process.argv[2] || '/tmp';
  // every visible word: its colour against the first solid colour behind it (WCAG contrast)
  const audit = min => {
    const pc = s => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const a = m[1].split(/[ ,\/]+/).map(Number); return { r: a[0], g: a[1], b: a[2], a: a[3] === undefined ? 1 : a[3] }; };
    const L = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
    const bad = {}, w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, seen = 0;
    while ((n = w.nextNode())) {
      const t = n.textContent.trim(), el = n.parentElement; if (!t || !el || /^(SCRIPT|STYLE|OPTION)$/.test(el.tagName) || !el.getClientRects().length) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || Number(cs.opacity) < .3) continue;
      let e = el, bg = null; while (e) { const s = getComputedStyle(e); const g = /gradient/.test(s.backgroundImage) ? pc(s.backgroundImage) : pc(s.backgroundColor); if (g && g.a > .6) { bg = g; break; } e = e.parentElement; }
      const c = pc(cs.color); if (!bg || !c) continue; seen++;
      const a = L(c), b = L(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      if (k < min) { const id = el.tagName.toLowerCase() + '.' + String(el.className).split(' ').join('.') + ' in .' + String(e && e.className).split(' ').join('.'); if (!bad[id]) bad[id] = k.toFixed(2) + ' "' + t.slice(0, 24) + '"'; }
    }
    return { seen, bad: Object.keys(bad).map(k => k + ' ' + bad[k]) };
  };
  for (const scheme of ['dark', 'light']) {
    const cx = await br.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme }), p = await cx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.route('https://script.google.com/**', async rt => rt.fulfill({ status: 200, contentType: 'application/json', body: ctx.doPost({ postData: { contents: rt.request().postData() } }) }));
    await p.goto('http://localhost:8765/index.html');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify('P01')); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/TEST/exec')); });
    await p.reload(); await p.fill('#key', OWN); await p.waitForSelector('#home:not([hidden])');
    const look = async (name, est) => { const r = await p.evaluate(audit, 2.4); check(scheme + ', ' + est + ', ' + name + ': every word can be read (' + r.seen + ' looked at)', r.seen > 3 && !r.bad.length, r.bad.join(' | ')); };
    for (const est of ['SDK', 'SSGT']) {
      await p.evaluate(e => { localStorage.setItem('ea.estate', JSON.stringify(e)); location.hash = ''; }, est); await p.reload(); await p.waitForSelector('#home:not([hidden])'); await p.waitForTimeout(900);
      for (const pane of ['today', 'rekod', 'laporan', 'lists']) { await p.evaluate(x => { try { EA.homePane(x); } catch (e) {} }, pane); await p.waitForTimeout(500); await look('first page, ' + pane, est); }
      for (const h of ['admin/log', 'admin/switches', 'admin/phones', 'admin/problems', 'users'].concat(est === 'SSGT' ? ['field-harvest', 'field-harvest/work', 'field-harvest/collect', 'field-harvest/history', 'field-harvest/ticket', 'tan/SSGT'] : ['tan/KWNN'])) {
        await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(900);
        if (h === 'admin/log' && !(await p.$('.us-logline'))) check(scheme + ', ' + est + ': the change log has lines to look at', false);
        if (h === 'admin/problems' && est === 'SDK') check(scheme + ': the question has its ANSWER button', await p.locator('[data-pba]').count() === 1);
        await look(h, est); if (/admin\/log/.test(h)) await p.screenshot({ path: out + '/v156-log-' + scheme + '-' + est + '.png' });
      }
    }
    check(scheme + ': no page errors', !errs.length, errs.join(' | ')); await cx.close();
  }
  await br.close();
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
