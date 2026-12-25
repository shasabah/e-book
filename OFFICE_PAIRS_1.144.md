# Office update for 1.144 (192) · Servis kenderaan, Part A core

Branch `servis-144`. Made against `server/core.gs` of **cd665bd (1.143)**. 12 find-and-replace pairs. Each FIND text occurs **exactly once** in that file; applied in any order they rebuild `server/core.gs` of this branch exactly (checked by script).

**Before applying in the office editor:** check that each FIND occurs exactly once in the live Code.gs (it holds old one-offs and the 17 Dec save-order fix that the repo does not). Never paste the whole file. Save, then Deploy › Manage deployments › New version, only on the Owner's "deploy".

sha256 of `server/core.gs` after all pairs: `7343c4a3eb0899a738e69188f854f5c1a2679d62475a7a4242c94858e070de60`

## New tabs (made by the office by itself on first use; nothing to create by hand)

- `LIST_SVC` — one row per machine: reg_no, kind (tractor, excavator, mini, backhoe, lorry, pickup, genset), model, unit (jam / km), iv_meter, iv_months, major_every (2 = every second service is major), since_major, last_date, last_meter, meter_ok (Y / N), items_minor, items_major (names joined with `|`), driver. **Loaded once by the office** from Liew's returned form and his materials list. Empty until then.
- `FL_SVC` — a service done. `FL_SVCCHK` — Liew's answer (ok / back). `FL_METER` — weekly meter. `FL_STATUS` — a change of status (W, S, B, N).

## One-time seed

None is needed for Latihan: with no `LIST_SVC` rows in the practice book, the office answers six made-up machines (`svcDemo_`). The real `LIST_SVC` load for Kawananan and Sugut is a separate one-off, to be written when Liew's form is back (not in this version).

## Switches

- Ciri baru `baru:servis` per estate (Pentadbir › Suis › Ciri baru), kept in the live list like the others: no office change needed for it.
- `svcKeeper`, `svcLiew`: lists of login codes, set from Pengguna & PIN by the Owner (`adminSwitch`).

## The pairs

### 1 · ROOM_TABS: five new tabs

FIND:

````
  // Errors on phones, so the builder can see what went wrong without asking for screenshots.
````

REPLACE WITH:

````
  // 1.144 Servis kenderaan, Part A (Brief_Servis_Kenderaan v1.0, signed by YC Lee 25 Dec 2026 11:27 am). The Fleet room's own
  // tabs (FL_): the service plan of each machine (LIST_SVC, loaded once by the office), a service done (FL_SVC, code SVC),
  // Liew's answer to it (FL_SVCCHK: ok / back), the weekly meter (FL_METER) and a change of status (FL_STATUS: W working,
  // S standby, B breakdown, N no driver). Nothing is deleted: a service sent back is keyed again as a new row.
  LIST_SVC:  ['reg_no', 'kind', 'model', 'unit', 'iv_meter', 'iv_months', 'major_every', 'since_major', 'last_date', 'last_meter', 'meter_ok', 'items_minor', 'items_major', 'driver'],
  FL_SVC:    ['reg_no', 'type', 'meter', 'meter_bad', 'items', 'done_by', 'photos', 'note'],
  FL_SVCCHK: ['svc_id', 'reg_no', 'result', 'note'],
  FL_METER:  ['reg_no', 'meter'],
  FL_STATUS: ['reg_no', 'state', 'why', 'photos', 'note'],
  // Errors on phones, so the builder can see what went wrong without asking for screenshots.
````

### 2 · READS_: servis

FIND:

````
var READS_ = { chitMen: 1, crop: 1,
````

REPLACE WITH:

````
var READS_ = { servis: 1, chitMen: 1, crop: 1,
````

### 3 · doRead_: action servis

FIND:

````
  if (req.action === 'rates') return rates_(user, req.estate);
````

REPLACE WITH:

````
  if (req.action === 'servis') return servis_(user, req.estate, !!req.all);   // 1.144
  if (req.action === 'rates') return rates_(user, req.estate);
````

### 4 · canWrite_: the FL_ tabs

FIND:

````
  if (tab === 'APP_ERROR' || tab === 'CHECK') return true;
````

REPLACE WITH:

````
  if (tab === 'APP_ERROR' || tab === 'CHECK') return true;
  if (/^FL_/.test(tab)) return svcMay_(user, tab);   // 1.144
````

### 5 · saveRow: svcErr_

FIND:

````
  var dc = dayCloseCheck_(user, tab, row); if (dc) return { ok: false, error: dc };
````

REPLACE WITH:

````
  var dc = dayCloseCheck_(user, tab, row) || svcErr_(user, tab, row); if (dc) return { ok: false, error: dc };
````

### 6 · saveBatch: svcErr_

FIND:

````
      var dcErr = dayCloseCheck_(user, tab, row); if (dcErr) return fail(dcErr);
````

REPLACE WITH:

````
      var dcErr = dayCloseCheck_(user, tab, row) || svcErr_(user, tab, row, t.add.map(function (v) { var o = {}; t.head.forEach(function (c, i) { o[c] = v[i]; }); return o; })); if (dcErr) return fail(dcErr);
````

### 7 · switches_: svcKeeper, svcLiew

FIND:

````
userKeeper: w.userKeeper || [], closedTo: closedToAll_() }; }
````

REPLACE WITH:

````
userKeeper: w.userKeeper || [], svcKeeper: w.svcKeeper || [], svcLiew: w.svcLiew || [], closedTo: closedToAll_() }; }
````

### 8 · adminSwitches answer: both lists

FIND:

````
jentera: sw.jentera, userKeeper: sw.userKeeper, people:
````

REPLACE WITH:

````
jentera: sw.jentera, userKeeper: sw.userKeeper, svcKeeper: sw.svcKeeper, svcLiew: sw.svcLiew, people:
````

### 9 · adminSwitch_: name a keeper / a confirmer

FIND:

````
    } else if (which === 'jentera') {
````

REPLACE WITH:

````
    } else if (which === 'svcKeeper' || which === 'svcLiew') {
      // 1.144 (Brief_Servis_Kenderaan §5): the Owner names a login Penjaga kenderaan (keys service, meter, status) or the
      // one who confirms (Liew). Any real, active login; never a test or practice code.
      var sc = String(req.code || ''), su = readUsers_().list.find(function (u) { return u.user_code === sc; });
      if (!su || su.status !== 'active' || isTestCode_(sc) || isPracticeCode_(sc)) return { ok: false, error: 'bad_keeper' };
      w[which] = (w[which] || []).filter(function (x) { return x !== sc; });
      if (on) w[which].push(sc);
      detail = (which === 'svcKeeper' ? (on ? 'Penjaga kenderaan: ' : 'Bukan penjaga kenderaan lagi: ') : (on ? 'Pengesah servis: ' : 'Bukan pengesah servis lagi: ')) + String(su.name).replace(/^'/, '') + ' (' + sc + ')';
    } else if (which === 'jentera') {
````

### 10 · New functions (svcMay_ … svcErr_), put before the v1.47 block

FIND:

````
// ---------------- v1.47 Rancangan vs sebenar
````

REPLACE WITH:

````
// ---------------- 1.144 Servis kenderaan · vehicle service and status, Part A core (Brief v1.0, 25 Dec 2026) ----------------
// A service is due by the meter or by the months, whichever comes first. Three hands: the Penjaga kenderaan keys, Liew
// confirms or sends back, and the one who keyed never confirms. Where an estate keys the machine day and the meter in the
// chit and Kerja (switch Jentera), the status and the meter are read from there and never keyed again (Rule 3).
var SVC_SOON = { jam: 80, km: 1000, days: 14 };
var SVC_STATES = ['W', 'S', 'B', 'N'];
var SVC_WHY = ['Enjin', 'Hidraulik', 'Tayar', 'Elektrik', 'Lain-lain'];
function svcMay_(user, tab) {
  if (user.role === 'Owner' || isPractice_(user)) return true;   // Latihan: any position practises both hands, no new login
  var sw = switches_(), c = String(user.user_code);
  return tab === 'FL_SVCCHK' ? (sw.svcLiew || []).indexOf(c) >= 0 : (sw.svcKeeper || []).indexOf(c) >= 0;
}
// Made-up machines for Latihan, so practice needs no loading. Dates are counted back from today so one is always due.
function svcDemo_(estate) {
  var t = todayKL_();
  function row(reg, kind, model, unit, iv, mo, every, since, ago, last, drv, ok) {
    return { id: 'DEMO-' + reg, date: t, estate: estate, status: 'active', reg_no: reg, kind: kind, model: model, unit: unit, iv_meter: iv, iv_months: mo, major_every: every, since_major: since,
      last_date: dayAdd_(t, -ago), last_meter: last, meter_ok: ok || 'Y', driver: drv,
      items_minor: kind === 'lorry' ? 'Minyak enjin 15W/40|Penapis minyak|Penapis diesel (2)|Gris' : kind === 'genset' ? 'Minyak enjin 15W/40|Penapis minyak|Penapis diesel|Air bateri' : kind === 'backhoe' ? 'Minyak enjin 15W/40|Penapis minyak|Penapis diesel|Penapis hidraulik|Penapis transmisi|Gris' : 'Minyak enjin 15W/40|Penapis minyak|Penapis diesel|Gris',
      items_major: kind === 'lorry' ? 'Minyak enjin 15W/40|Minyak transmisi|Minyak gandar|Penapis minyak|Penapis diesel (2)|Penapis udara|Gris' : kind === 'genset' ? 'Minyak enjin 15W/40|Penapis minyak|Penapis diesel|Penapis udara|Penyejuk radiator|Air bateri' : 'Minyak enjin 15W/40|Minyak transmisi|Minyak gandar|Penapis minyak|Penapis diesel|Penapis hidraulik|Penapis udara|Gris' };
  }
  return [row('TR8008', 'tractor', 'Traktor contoh', 'jam', 300, 2, 2, 0, 48, 2210, 'Pemandu A'), row('TR8010', 'tractor', 'Traktor contoh', 'jam', 250, 2, 2, 1, 66, 5530, 'Pemandu B'),
    row('BH8020', 'backhoe', 'Backhoe contoh', 'jam', 500, 3, 2, 0, 70, 3360, 'Pemandu C'), row('LR9009', 'lorry', 'Lori contoh', 'km', 10000, 6, 2, 0, 60, 118179, 'Pemandu D'),
    row('EX8040', 'excavator', 'Excavator contoh', 'jam', 500, 3, 2, 1, 40, 3024, 'Pemandu E'), row('GS8050', 'genset', 'Genset contoh', 'jam', 250, 2, 2, 0, 30, 9120, 'Rumah genset')];
}
function svcReg_(v) { return String(v || '').toUpperCase().replace(/\s+/g, ''); }
function svcList_(estate) {
  var l = standingRows_('LIST_SVC', estate);
  return l.length || !PRACTICE_ ? l : svcDemo_(estate);
}
function svcMonths_(d, n) {
  var p = String(d).slice(0, 10).split('-'), y = Number(p[0]), m = Number(p[1]) - 1 + n, dd = Number(p[2]);
  var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), x = new Date(Date.UTC(y, m, Math.min(dd, last)));
  return x.toISOString().slice(0, 10);
}
function svcDays_(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
function svcAt_(r) { return String(r.date).slice(0, 10) + ' ' + String(r.keyed_at).slice(11, 16); }
// Everything the phone needs about one estate's machines: the plan, the last service, the meter, the status, what waits.
function svcUnits_(estate) {
  var today = todayKL_(), un = {}, jen = (switches_().jentera || []).indexOf(estate) >= 0, fl = {};
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  var list = svcList_(estate); if (!list.length) return [];
  if (jen) { try { (fleet_(estate, new Date()) || []).forEach(function (u) { fl[u.reg] = u; }); } catch (e) {} }
  var chk = {}; standingRows_('FL_SVCCHK', estate).forEach(function (r) { var o = chk[r.svc_id]; if (!o || String(r.keyed_at) >= o.at) chk[r.svc_id] = { r: String(r.result), note: String(r.note || ''), by: un[r.keyed_by] || String(r.keyed_by), at: String(r.keyed_at).slice(0, 16) }; });
  var svc = {}, met = {}, sta = {};
  standingRows_('FL_SVC', estate).forEach(function (r) { (svc[svcReg_(r.reg_no)] = svc[svcReg_(r.reg_no)] || []).push(r); });
  standingRows_('FL_METER', estate).forEach(function (r) { (met[svcReg_(r.reg_no)] = met[svcReg_(r.reg_no)] || []).push(r); });
  if (!jen) standingRows_('FL_STATUS', estate).forEach(function (r) { (sta[svcReg_(r.reg_no)] = sta[svcReg_(r.reg_no)] || []).push({ d: String(r.date).slice(0, 10), k: svcAt_(r), st: String(r.state), why: String(r.why || '') }); });
  else {
    var day = {};
    try { standingRows_('FH_MACHDAY', estate).forEach(function (r) {
      var g = svcReg_(r.reg_no), d = machDay_(r.date); if (!d || d > today) return;
      var m = day[g] = day[g] || {}; if (!m[d] || String(r.keyed_at) > m[d].k) m[d] = { d: d, k: String(r.keyed_at), st: String(r.state) === 'W' && !String(r.worker_id || '') ? 'N' : String(r.state), why: String(r.why || '') };
    }); } catch (e) {}
    Object.keys(day).forEach(function (g) { sta[g] = Object.keys(day[g]).sort().map(function (d) { return day[g][d]; }); });
  }
  return list.map(function (L) {
    var reg = svcReg_(L.reg_no), unit = String(L.unit || 'jam') === 'km' ? 'km' : 'jam', ivm = Number(L.iv_meter) || 0, ivmo = Number(L.iv_months) || 0, every = Math.max(1, Number(L.major_every) || 2);
    var u = { est: estate, reg: reg, kind: String(L.kind || ''), model: String(L.model || ''), unit: unit, ivm: ivm, ivmo: ivmo, drv: String(L.driver || ''), src: jen ? 'chit' : '',
      items: { minor: String(L.items_minor || '').split('|').filter(String), major: String(L.items_major || '').split('|').filter(String) } };
    var all = (svc[reg] || []).slice().sort(function (a, b) { return svcAt_(a) < svcAt_(b) ? -1 : 1; });
    var last = { date: String(L.last_date || '').slice(0, 10), meter: Number(L.last_meter) || 0, type: '' }, since = Number(L.since_major) || 0, bad = String(L.meter_ok || 'Y').toUpperCase() === 'N', open = null, back = null;
    u.svc = all.map(function (r) {
      var c = chk[r.id] || null, o = { id: String(r.id), date: String(r.date).slice(0, 10), type: String(r.type), meter: Number(r.meter) || 0, bad: String(r.meter_bad) === 'Y', items: String(r.items || '').split('|').filter(String),
        by: un[r.keyed_by] || String(r.keyed_by), code: String(r.keyed_by), at: String(r.keyed_at).slice(0, 16), done: String(r.done_by || ''), photos: Number(r.photos) || 0, note: String(r.note || ''), chk: c };
      if (c && c.r === 'back') { back = o; return o; }
      back = null;
      if (!o.bad) last.meter = o.meter;
      last.date = o.date; last.type = o.type; bad = o.bad; since = o.type === 'major' ? 0 : since + 1;
      open = c ? null : o;
      return o;
    }).reverse();
    u.last = last; u.bad = bad; u.open = open ? open.id : ''; u.back = back ? { note: back.chk.note, by: back.chk.by, at: back.chk.at } : null;
    u.next = since + 1 >= every ? 'major' : 'minor'; u.since = since; u.every = every;
    var cur = last.meter, curAt = last.date;
    (met[reg] || []).forEach(function (r) { var v = Number(r.meter) || 0; if (v >= cur) { cur = v; if (String(r.date).slice(0, 10) > curAt) curAt = String(r.date).slice(0, 10); } });
    u.week = (met[reg] || []).some(function (r) { return String(r.date).slice(0, 10) >= dayAdd_(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7)); });
    var f = fl[reg];
    if (f) { if (f.meter != null && f.meter >= cur) { cur = f.meter; curAt = f.meterAt || curAt; } if (f.dead) bad = u.bad = true; }
    u.cur = cur; u.curAt = curAt;
    var left = bad || !ivm ? null : last.meter + ivm - cur, dueOn = last.date && ivmo ? svcMonths_(last.date, ivmo) : '', days = dueOn ? svcDays_(today, dueOn) : null;
    u.left = left; u.days = days; u.dueOn = dueOn;
    u.stage = open ? 'wait' : (left !== null && left <= 0) || (days !== null && days <= 0) ? 'due' : (left !== null && left <= SVC_SOON[unit]) || (days !== null && days <= SVC_SOON.days) ? 'soon' : 'none';
    // status: the run it stands in now, and the breakdowns before it
    var ev = (sta[reg] || []).slice().sort(function (a, b) { return a.k < b.k ? -1 : 1; }), runs = [];
    ev.forEach(function (e) { var r = runs[runs.length - 1]; if (r && r.st === e.st) { if (!r.why && e.why) r.why = e.why; r.to = e.d; } else runs.push({ st: e.st, from: e.d, to: e.d, why: e.why }); });
    var now = runs[runs.length - 1];
    u.st = now ? { st: now.st, since: now.from, why: now.why, days: svcDays_(now.from, today) + 1 } : { st: '', since: '', why: '', days: 0 };
    u.bd = []; runs.forEach(function (r, i) { if (r.st !== 'B') return; var end = runs[i + 1] ? runs[i + 1].from : ''; u.bd.push({ from: r.from, to: end, why: r.why, days: end ? Math.max(1, svcDays_(r.from, end)) : svcDays_(r.from, today) + 1 }); });
    u.bd.reverse();
    return u;
  });
}
function servis_(user, estate, all) {
  // In Latihan the made-up machines stand at the estate being looked at only (the same six at every estate would repeat).
  var ests = all && !PRACTICE_ ? user.estates.filter(function (e) { return ESTATES_LIVE.indexOf(e) >= 0; }) : [estate], units = [];
  ests.forEach(function (e) { try { units = units.concat(svcUnits_(e)); } catch (x) {} });
  var sw = switches_(), c = String(user.user_code), own = user.role === 'Owner' || isPractice_(user);
  return { ok: true, estate: estate, all: !!all, today: todayKL_(), at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), units: units,
    jentera: (sw.jentera || []).filter(function (e) { return ests.indexOf(e) >= 0; }), keeper: own || (sw.svcKeeper || []).indexOf(c) >= 0, liew: own || (sw.svcLiew || []).indexOf(c) >= 0, soon: SVC_SOON };
}
function svcErr_(user, tab, row, adding) {
  if (!/^FL_/.test(String(tab))) return '';
  var est = String(row.estate), reg = svcReg_(row.reg_no), today = todayKL_();
  if (standingRows_(tab, est).some(function (r) { return r.id === row.id; })) return '';   // the same row sent again: answered as before
  if (String(row.date) > today) return 'bad_date';
  var u = svcUnits_(est).filter(function (x) { return x.reg === reg; })[0];
  if (!u) return 'bad_machine';
  var mine = (adding || []).filter(function (r) { return svcReg_(r.reg_no) === reg; });
  if (tab === 'FL_SVC') {
    if (row.type !== 'minor' && row.type !== 'major') return 'bad_svc';
    if (u.open || mine.length) return 'svc_waiting';
    if (String(row.meter_bad) !== 'Y' && !(Number(row.meter) > u.last.meter)) return 'bad_meter';
    if (!String(row.items || '').split('|').filter(String).length) return 'bad_items';
    if (row.done_by !== 'sendiri' && row.done_by !== 'bengkel') return 'bad_svc';
    if ((Number(row.photos) || 0) < (row.done_by === 'bengkel' ? 3 : 2)) return 'bad_photos';
    return '';
  }
  if (tab === 'FL_SVCCHK') {
    var s = u.svc.filter(function (x) { return x.id === String(row.svc_id); })[0];
    if (!s || s.chk || mine.length) return 'bad_svc';
    if (row.result !== 'ok' && row.result !== 'back') return 'bad_svc';
    if (row.result === 'back' && !String(row.note || '').trim()) return 'need_note';
    if (s.code === String(user.user_code) && user.role !== 'Owner' && !isPractice_(user)) return 'svc_same';   // never one's own key-in
    return '';
  }
  if (u.src === 'chit') return 'from_kerja';   // this estate keys the machine day and the meter in the chit and Kerja
  if (tab === 'FL_METER') return u.bad ? 'bad_meter' : Number(row.meter) >= u.cur && Number(row.meter) > 0 ? '' : 'bad_meter';
  if (tab === 'FL_STATUS') {
    if (SVC_STATES.indexOf(String(row.state)) < 0) return 'bad_state';
    if (row.state === 'B' && (SVC_WHY.indexOf(String(row.why)) < 0 || (Number(row.photos) || 0) < 1)) return 'need_why';
    return '';
  }
  return 'bad_svc';
}

// ---------------- v1.47 Rancangan vs sebenar
````

### 11 · readCached_: servis is personal

FIND:

````
var personal = req.action === 'people' ||
````

REPLACE WITH:

````
var personal = req.action === 'servis' || req.action === 'people' ||
````

### 12 · readCached_: the cache key tells "all estates" apart

FIND:

````
String(req.what || '') + String(req.page || '')].join('|')
````

REPLACE WITH:

````
String(req.what || '') + String(req.page || '') + (req.all ? 'A' : '')].join('|')
````

Note: where a FIND block is a whole line, keep the line break after it as it is.