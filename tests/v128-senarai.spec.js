// E-Book test (1.128). Brief_Senarai_Susun_Semula, signed by YC Lee 13 Dec 2026 11:26 am: the new Lists page and Admin,
// part 2. Office: the marks (workers not at work 7 days, changes waiting, jobs with no rate, a machine with no driver,
// mill requests waiting), each sent to the position that fixes it on Perlu tindakan; the User keeper; removing one
// device; a person's own problem report with Baru → Dilihat → Dibaiki; the change log; a "Live at every estate" switch
// that is all or none. Phone: the Lists page (problems first, who acts, how old), the Workers list with search, the
// Admin fold, Report a problem, the estate summary under Laporan, the switches table. Made-up people only (Rule 8).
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
// A change waiting for the Pengurus: the clerk keys W1 resigned (3 days ago).
put('WORKER_LOG', { worker_id: 'SSGTW01', name: 'Ali Contoh', kind: 'resigned', day: day(1), note: 'balik kampung', keyed_by: clk.code, keyed_at: day(3) + ' 08:00' });
// Rates: harvest has one; manuring was keyed this month and has none.
put('LIST_RATES', { task_code: 'HA', pay_unit: 'tandan', band: 'semua', rate_rm: '0.5', from_date: '2026-01-01' });
put('FH_WORK', { work_id: 'WK1', task_code: 'HA', worker_id: 'SSGTW01', block: '01', qty: 40 });
put('FH_WORK', { work_id: 'WK2', task_code: 'MAN', worker_id: 'SSGTW02', block: '02', qty: 10 });
// A tractor with no driver yesterday.
put('LIST_MACHINES', { reg_no: 'XYZ1234', kind: 'traktor', model: 'Contoh', year: '2020', home_estate: 'SSGT', owner_co: 'SPLT', on_chit: 'Y' }, 'SDK');
put('FH_MACHDAY', { chit: 'C1', reg_no: 'XYZ1234', kind: 'tractor', state: 'N', date: day(1) });
// A mill request waiting for HQ's check (4 days).
put('MILL_LOG', { ref: '', name: 'Kilang Contoh', mill_kind: 'mill', location: '', kind: 'request', note: 'dekat', keyed_at: day(4) + ' 09:00' });

// ---- the marks ----
const m = asC({ action: 'listMarks', estate: 'SSGT' });
check('marks: workers not at work 7 days, oldest first (W3 never, W2 9 days); a new man and one at work today are not', m.ok && m.workers.notSeen.map(x => x.id).join() === 'SSGTW03,SSGTW02' && m.workers.notSeen[1].days === 9, JSON.stringify(m.workers));
check('marks: the changes waiting for the Pengurus (Ali resigned 3 days ago, Dani new today)', m.workers.waiting.length === 2 && m.workers.waiting.find(x => x.id === 'SSGTW01').days === 3 && m.workers.waiting.find(x => x.id === 'SSGTW04').kind === 'new');
check('marks: a job keyed this month with no rate (MAN), the count only, no amounts', m.rates.missing.length === 1 && m.rates.missing[0].task === 'MAN' && m.rates.missing[0].n === 1 && !JSON.stringify(m).includes('0.5'));
check('marks: the tractor with no driver', m.machines.noDriver.length === 1 && m.machines.noDriver[0].reg === 'XYZ1234', JSON.stringify(m.machines));
check('marks: the mill request waiting 4 days', m.mills.waiting.length === 1 && m.mills.waiting[0].days === 4 && m.mills.waiting[0].name === 'Kilang Contoh');
check('marks: field staff do not ask; another estate is refused', asS({ action: 'listMarks', estate: 'SSGT' }).error === 'not_allowed' && asC({ action: 'listMarks', estate: 'PTAN' }).error === 'not_your_estate');
// an estate with no chit for 7 days says so instead of naming every worker
put('LIST_PEOPLE', { worker_id: 'MELUW01', name: 'Eko Contoh', job: 'Tuai', gang: 'Tuai', sex: 'M', mandor: '', active: 'Y' }, 'MELU');
put('FH_MUSTER', { chit: 'CM', worker_id: 'MELUW01', muster: 'H', date: day(12) }, 'MELU');
const mm = own({ action: 'listMarks', estate: 'MELU' });
check('marks: an estate with no chit for 7 days shows "no chit since", not every worker', mm.ok && mm.workers.noChit && mm.workers.noChit.days === 12 && mm.workers.notSeen.length === 0, JSON.stringify(mm.workers));
const wr = asC({ action: 'workers', estate: 'SSGT' });
check('Workers list: each person carries the last day at work', wr.ok && wr.people.find(p => p.id === 'SSGTW02').last === day(9) && wr.people.find(p => p.id === 'SSGTW03').last === '');

// ---- each mark on the Perlu tindakan of the position that fixes it ----
const ids = r => (r.items || []).map(x => x.id.split(':')[0]);
const tc = asC({ action: 'todo', estate: 'SSGT' }), tm = asM({ action: 'todo', estate: 'SSGT' }), to = own({ action: 'todo', estate: 'SSGT' }), th = asH({ action: 'todo', estate: 'SSGT' });
check('Perlu tindakan: Kerani gets the workers not at work (with the oldest age)', ids(tc).includes('LW') && /2 pekerja tidak bekerja 7 hari · paling lama 60 hari/.test(tc.items.find(x => /^LW/.test(x.id)).bm), JSON.stringify(tc.items.map(x => x.bm)));
check('Perlu tindakan: Pengurus gets the change waiting; not the Kerani', ids(tm).includes('LP') && !ids(tc).includes('LP'));
check('Perlu tindakan: Owner gets the job with no rate; HQ gets the mill request', ids(to).includes('LR') && ids(th).includes('LM') && !ids(to).includes('LW'));

// ---- the User keeper ----
check('keeper: an HQ login is not a keeper until the Owner says so', asH({ action: 'users' }).error === 'not_allowed');
check('keeper: only an HQ login can be named', own({ action: 'adminSwitch', which: 'userKeeper', code: clk.code, on: true }).error === 'bad_keeper');
const k1 = own({ action: 'adminSwitch', which: 'userKeeper', code: hq.code, on: true });
check('keeper: the Owner names HQ Contoh; logged; it reaches the phones with the switches', k1.ok && k1.userKeeper.includes(hq.code) && asH({ action: 'switches' }).sw.userKeeper.includes(hq.code));
const ku = asH({ action: 'users' });
check('keeper: sees Pengguna & PIN', ku.ok && ku.users.length >= 5);
const nw = asH({ action: 'userAdd', name: 'Mandor Contoh', role: 'Staff', estates: ['SSGT'] });
check('keeper: adds a Staff login', nw.ok && /^\d{6}$/.test(nw.pin));
check('keeper: cannot make an Owner or HQ login', asH({ action: 'userAdd', name: 'X Contoh', role: 'HQ', estates: ['SDK'] }).error === 'not_allowed' && asH({ action: 'userAdd', name: 'Y Contoh', role: 'Owner', estates: ['SDK'] }).error === 'not_allowed');
check('keeper: cannot touch the Owner or her own login', asH({ action: 'userPin', code: 'OWN-ALL-01' }).error === 'not_allowed' && asH({ action: 'userOff', code: hq.code }).error === 'not_allowed');
check('keeper: a new PIN for the clerk', asH({ action: 'userPin', code: clk.code }).ok);
check('keeper: sees Telefon, never Switches, Problems or the log', asH({ action: 'adminPhones' }).ok && ['adminSwitches', 'adminProblems', 'adminLog'].every(a => asH({ action: a }).error === 'not_allowed'));

// ---- remove one device (a lost phone) ----
const dv = own({ action: 'userDevice', code: stf.code, label: 'Telefon kedua' });
const ul = own({ action: 'userUnlink', code: stf.code, device: stf.phone, reason: 'hilang' });
check('remove device: the lost phone code is gone, the second one stays', ul.ok && ul.users.find(u => u.code === stf.code).phones.join() === dv.phone, JSON.stringify(ul.users.find(u => u.code === stf.code)));
check('remove device: the lost phone can no longer log in; the second can', post({ key: stf.pin, action: 'login', phone: stf.phone }).ok === false && post({ key: stf.pin, action: 'login', phone: dv.phone }).ok === true);
check('remove device: logged, and a code the person does not have is refused', tabs.USERS_LOG.rows.some(r => r[3] === 'unlink' && r[4] === stf.code) && own({ action: 'userUnlink', code: stf.code, device: 'P99' }).error === 'no_phone');

// ---- Laporkan masalah: Baru → Dilihat → Dibaiki ----
const asS2 = P(stf.pin, dv.phone);
const sv = asS2({ action: 'saveBatch', items: [{ tab: 'APP_ERROR', row: { id: 'EA-SSGT-R1', date: today, company: 'SPLT', estate: 'SSGT', status: 'active', keyed_at: today + ' 10:42', where: 'lapor: Kerja Ladang › Kerja', message: 'Tiada butang tutup ladang ke ramp', version: '176' } },
  { tab: 'APP_ERROR', row: { id: 'EA-SSGT-E1', date: today, company: 'SPLT', estate: 'SSGT', status: 'active', keyed_at: today + ' 10:40', where: 'room field-harvest', message: 'x is undefined', version: '176' } }] });
const pb = own({ action: 'adminProblems' });
const rep = pb.problems.find(x => x.id === 'EA-SSGT-R1');
check('Masalah: the person\'s report is kind "report", listed first, new', sv.ok && rep && rep.kind === 'report' && pb.problems[0].id === 'EA-SSGT-R1' && rep.state === '' && rep.where === 'Kerja Ladang › Kerja', JSON.stringify(pb.problems.slice(0, 2)));
const my0 = asS2({ action: 'myReports' });
check('Laporan saya: the sender sees it as new', my0.ok && my0.reports.length === 1 && my0.reports[0].state === '');
const sn = own({ action: 'adminProblemState', state: 'seen', ids: ['EA-SSGT-R1'] });
check('Dilihat: the report is seen; the other is still new', sn.ok && sn.problems.find(x => x.id === 'EA-SSGT-R1').state === 'seen' && sn.fresh >= 1);
const nv = own({ action: 'adminProblemState', state: 'fixed', ids: ['EA-SSGT-R1'] });
check('Dibaiki needs a version', nv.error === 'need_version', JSON.stringify(nv).slice(0, 200));
const fx = own({ action: 'adminProblemState', state: 'fixed', fixedIn: '1.128', ids: ['EA-SSGT-R1'] });
const my1 = asS2({ action: 'myReports' });
check('Dibaiki 1.128: the sender sees it fixed, with the version; one line per step, nothing deleted', fx.ok && my1.reports[0].state === 'fixed' && my1.reports[0].fixedIn === '1.128' && tabs.PROBLEM_LOG.rows.length === 3);
const ncl = asM({ action: 'adminProblemState', state: 'seen', ids: ['EA-SSGT-E1'] });
check('Masalah: only the Owner sets a step', ncl.error === 'not_allowed', JSON.stringify(ncl).slice(0, 200));

// ---- Rekod perubahan ----
const lg = own({ action: 'adminLog' });
check('Rekod perubahan: users, switches and workers in one list, newest first', lg.ok && ['user', 'switch', 'worker', 'mill'].every(w => lg.lines.some(l => l.what === w)) && lg.lines[0].at >= lg.lines[lg.lines.length - 1].at, JSON.stringify(lg.lines.slice(0, 3)));
const ls = own({ action: 'adminLog', what: 'switch' });
check('Rekod perubahan: only switches when asked; the keeper line is there', ls.lines.length && ls.lines.every(l => l.what === 'switch') && ls.lines.some(l => /Penjaga pengguna: HQ Contoh/.test(l.detail)));

// ---- a new piece Live at several estates: all or none ----
const bad = own({ action: 'adminSwitch', which: 'live', on: true, room: 'baru:senarai', estates: ['SSGT', 'XXXX'] });
check('Suis: one estate wrong → nothing changes at any estate', bad.error === 'bad_estates' && !(ctx.switches_().live['baru:senarai'] || []).length);
const all = own({ action: 'adminSwitch', which: 'live', on: true, room: 'baru:senarai', estates: ['SSGT', 'MELU'] });
check('Suis: both estates in one step, one log line', all.ok && ctx.switches_().live['baru:senarai'].join() === 'SSGT,MELU' && tabs.USERS_LOG.rows.filter(r => /baru:senarai SSGT, MELU/.test(r[6])).length === 1);
own({ action: 'adminSwitch', which: 'live', on: false, room: 'baru:senarai', estates: ['SSGT', 'MELU'] });

// ---------------- on the phone ----------------
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch(); const p = await br.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(() => { window.EA_TEST_NOBARU_lapor = 1; });   // the report page as the estates have it before Lapor masalah dengan gambar (that one: v153)
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.exposeFunction('office', body => ctx.doPost({ postData: { contents: body } }));
  await p.route('https://script.google.com/**', async rt => rt.fulfill({ status: 200, contentType: 'application/json', body: await p.evaluate(b => window.office(b), rt.request().postData()) }));
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(ph => { localStorage.clear(); localStorage.setItem('ea.phone', JSON.stringify(ph)); localStorage.setItem('ea.sendLink', JSON.stringify('https://script.google.com/macros/s/TEST/exec')); }, 'P01');
  await p.reload(); await p.fill('#key', OWN); await p.waitForSelector('#home:not([hidden])');
  await p.evaluate(() => { localStorage.setItem('ea.estate', JSON.stringify('SSGT')); EA.homePane('lists'); });
  await p.waitForSelector('#senarai:not([hidden]) .sn-fix', { timeout: 15000 });
  const sen = await p.innerText('#senarai');
  check('phone: the Owner sees the new Lists page; the old tiles are not shown', await p.isHidden('#tiles-lists') && await p.isHidden('#tiles-ref') && /Perlu dibaiki|To fix/.test(sen));
  // 1.140: next year's holidays are amber only in December and only while that year is not loaded (2027 now is).
  const nextYrMissing = await p.evaluate(() => { const d = new Date(), n = String(d.getFullYear() + 1); return d.getMonth() === 11 && !EA.lists.holidays.some(x => x.slice(0, 4) === n); });
  const fixes = await p.$$eval('.sn-fix', a => a.map(x => x.dataset.sn + ':' + (x.classList.contains('sn-bad') ? 'bad' : 'warn')));
  check('phone: lists to fix come first, red before amber (workers, machines red; rates, mills, next year\'s holidays amber)', fixes.slice(0, 4).join() === 'workers:bad,machines:bad,rates:warn,mills:warn' && fixes.length === (nextYrMissing ? 5 : 4), fixes.join());
  const wcard = await p.innerText('.sn-fix[data-sn="workers"]');
  check('phone: each card says who acts and how old: workers → Kerani, oldest over 60 days', /Kerani|Clerk/.test(wcard) && /2 tidak bekerja 7 hari|2 not at work for 7 days/.test(wcard) && /lebih 60 hari|over 60 days/.test(wcard), wcard);
  check('phone: the machine card names the tractor and the Pengurus', /XYZ1234/.test(await p.innerText('.sn-fix[data-sn="machines"]')) && /Pengurus|Manager/.test(await p.innerText('.sn-fix[data-sn="machines"]')));
  check('phone: complete lists are small rows below (job codes)', await p.locator('.sn-ok[data-sn="jobs"]').count() === 1 || await p.locator('.sn-ok').count() >= 1);
  check('phone: the time the marks came from the office', /Tanda dari pejabat|Marks from the office/.test(sen));
  // the full worker list, focused on the two not at work, with search
  await p.click('.sn-fix[data-sn="workers"]'); await p.waitForSelector('#wk-rows .wk-row', { timeout: 15000 });
  let wl = await p.innerText('#wk-rows');
  check('phone: Workers opens on the two not at work (Chong first, never; then Ben, 9 days)', /Chong Contoh[\s\S]*Ben Contoh/.test(wl) && !/Dani Contoh/.test(wl), wl.slice(0, 200));
  await p.click('#wk-focus'); await p.fill('#wk-q', 'dan'); await p.waitForTimeout(150);
  wl = await p.innerText('#wk-rows');
  check('phone: show everyone, then search "dan" finds Dani only', /Dani Contoh/.test(wl) && !/Ali Contoh|Chong/.test(wl), wl);
  await p.fill('#wk-q', ''); await p.click('[data-wg="Am"]'); await p.waitForTimeout(150);
  wl = await p.innerText('#wk-rows');
  check('phone: the gang filter (Am): Chong and Dani only', /Chong Contoh/.test(wl) && /Dani Contoh/.test(wl) && !/Ali Contoh|Ben Contoh/.test(wl), wl);
  await p.click('[data-wtab="changes"]'); await p.waitForSelector('[data-wtab="changes"][aria-pressed="true"]');
  check('phone: the Changes tab keeps the change waiting for the manager', /Ali Contoh/.test(await p.innerText('#room')) && /Perlu lulus Pengurus|For the manager to approve/.test(await p.innerText('#room')));
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v128-workers.png' });
  // Admin fold, Report a problem
  await p.evaluate(() => { location.hash = ''; EA.homePane('lists'); }); await p.waitForSelector('#sn-fold');
  check('phone: Pentadbiran is folded', await p.locator('[data-adm2]').count() === 0);
  await p.click('#sn-fold');
  const rowsA = await p.$$eval('[data-adm2]', a => a.map(x => x.dataset.adm2).join());
  check('phone: unfolded: Users & PIN, Phones, Switches, Problems, Change log, Share', rowsA === 'users,phones,switches,problems,log,share', rowsA);
  await p.screenshot({ path: (process.argv[2] || '/tmp') + '/v128-lists.png', fullPage: true });
  await p.evaluate(() => { location.hash = 'field-harvest/work'; }); await p.waitForTimeout(300);
  await p.evaluate(() => { location.hash = ''; EA.homePane('lists'); }); await p.waitForSelector('#sn-report');
  await p.click('#sn-report'); await p.waitForSelector('#pb-text');
  const auto = await p.innerText('.pb-auto');
  check('phone: Report a problem adds the screen, the phone and the version by itself', /Kerja Ladang › Kerja/.test(auto) && /P01/.test(auto) && auto.includes(await p.evaluate(() => EA.RELEASE)), auto);
  await p.fill('#pb-text', 'Contoh: butang tidak keluar'); await p.click('#pb-send');
  await p.waitForFunction(() => !(JSON.parse(localStorage.getItem('ea.queue') || '[]')).some(x => x.tab === 'APP_ERROR'), null, { timeout: 15000 }).catch(() => {});
  const sent = tabs.APP_ERROR.rows.slice(1).some(r => r.includes('lapor: Kerja Ladang › Kerja') && r.includes('Contoh: butang tidak keluar'));
  check('phone: the report is sent with the rest (the one sending queue) and reaches the office', sent);
  // Laporan: the estate summary moved here
  await p.evaluate(() => EA.homePane('laporan')); await p.waitForSelector('#lp-sum');
  check('phone: Laporan has the estate summary for the Owner', /Ringkasan ladang|Estate summary/.test(await p.innerText('#pane-laporan')));
  // Switches table, Users & PIN without "who may try", keeper toggle
  await p.evaluate(() => { location.hash = 'admin/switches'; }); await p.waitForSelector('.sw-tab');
  const cols = await p.$$eval('.sw-tab thead th', a => a.map(x => x.innerText.trim()).filter(Boolean).join());
  check('phone: Switches is one table, estates across, no SDK', !/SDK/.test(cols) && /SSGT/.test(cols) && await p.locator('#sw-live-SSGT').count() === 1, cols);
  await p.evaluate(() => { location.hash = 'users'; }); await p.waitForSelector('#us-add');
  check('phone: Users & PIN has no "New look · who may try", and the keeper is marked', await p.locator('#us-rupa').count() === 0 && await p.locator('.tag-keeper').count() === 1);
  await p.evaluate(() => { location.hash = 'admin/log'; }); await p.waitForSelector('.us-logline', { timeout: 15000 });
  check('phone: Rekod perubahan lists the changes', /unlink/.test(await p.innerText('#room')));
  await p.evaluate(() => { location.hash = 'admin/problems'; }); await p.waitForSelector('[data-all="1"]'); await p.click('[data-all="1"]'); await p.waitForSelector('.adm-pb.rep');
  const reps = await p.$$eval('.adm-pb.rep', a => a.map(x => x.innerText).join(' || '));
  check('phone: Masalah shows the reports with their step (the new one BARU, the fixed one DIBAIKI 1.128)', /BARU|NEW/.test(reps) && /DIBAIKI 1\.128|FIXED 1\.128/.test(reps), reps.slice(0, 300));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await br.close();
})().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
