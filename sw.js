// Foundation: keeps a copy of the whole app on the phone, so E-Book opens
// with no signal. Entries are NOT kept here; they stay in the phone's
// saving (core/sync.js) until sent.
//
// Brief_EBook_Lebih_Laju Part A (signed by YC Lee 27 Dec 2026, 9:00 pm). The page finds a new version, has this file
// fetch it quietly (sw.js?v=<new>&q=1), and shows MUAT only when every file is on the phone. MUAT then only switches.
// This file no longer reads core/version.js by importScripts: the browser looks at sw.js again by itself at every opening,
// saw the new number there, and began writing the new files into the OLD version's copy.
var ASK = new URL(location.href).searchParams, VER = Number(ASK.get('v')) || 0, QUIET = ASK.has('q');
var CACHE = 'ebook-v' + VER;
var FILES = [
  './',
  'index.html',
  'core/look.css',
  'core/version.js',
  'core/config.js',
  'core/rooms.js',
  'core/sync.js',
  'core/lang.js',
  'core/login.js',
  'core/update.js',
  'core/home.js',
  'lists/estates.js',
  'lists/test-users.js',
  'lists/tasks.js',
  'lists/lots.js', 'lists/lot-shapes.js',
  'lists/targets.js',
  'rooms/field/jentera.js', 'rooms/field/muster.js',
  'rooms/field/work.js', 'rooms/field/dayclose.js',
  'rooms/field/harvest.js', 'rooms/field/collect.js', 'rooms/field/ticket.js',
  'rooms/field/history.js', 'rooms/field/program.js', 'rooms/field/people.js', 'rooms/field/rain.js', 'rooms/field/servis.js', 'core/foto.js', 'rooms/field/forms.js', 'rooms/field/kadar.js',
  'core/users.js', 'core/workers.js', 'core/mills.js', 'core/todo.js', 'core/late.js', 'core/today.js', 'core/admin.js', 'core/qr-app.svg',
  'manifest.webmanifest', 'core/icons/logo.svg', 'core/icons/favicon-32.png', 'core/icons/apple-touch-icon.png',
  'core/icons/icon-192.png', 'core/icons/icon-512.png', 'core/icons/icon-maskable-512.png',
  'lists/test-workers.js',
  'lists/people.js', 'lists/calendar.js',
  'lists/jawapan.js', 'core/bantuan.js'
];

// v1.77 (Yu Chen, 19 Nov 2026: "we have difficulty and delay time of loading a new version").
// Every release used to pull all 44 files again — 1.6 MB — even when 230 lines had changed, because
// cache: 'reload' means "ignore anything you have, send it again". The icons alone are 366 KB and had not
// changed in four weeks. Worse, addAll is one batch: ONE file dropping out on an estate line failed the whole
// install, so the phone silently stayed on the old version with nothing to show for the wait.
//
// Two changes. cache: 'no-cache' still checks the site every time — it never serves a stale file — but an
// unchanged file answers "not changed" in about 200 bytes instead of resending itself. And each file is
// fetched on its own, falling back to the copy already on the phone, so a dropout costs one file, not the
// release. Pictures may fail outright: a missing icon must never stop an update.
// (27 Dec 2026: the second change is replaced below. Each file is still fetched on its own, and now tried three times.)
var MUST = FILES.filter(function (f) { return !/\.(png|svg)$/.test(f); });

// One file: up to three tries, each at most 45 seconds. A file is never taken from an older version's copy (it was, from
// 1.77): that gave a phone a mix of two versions. If one still fails, the whole new copy is dropped and the phone stays on
// the version it has; the page tries again later by itself, with nobody waiting for it.
var WAIT = [0, 1500, 5000];
function get(f) {
  var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 45000);
  return fetch(new Request(f, { cache: 'no-cache' }), { signal: ctl.signal }).then(function (res) {
    if (!res || !res.ok) throw new Error('bad status');
    return res.blob().then(function (b) { return new Response(b, { status: 200, headers: res.headers }); });   // the whole file, not half of it
  }).finally(function () { clearTimeout(t); });
}
function tryGet(f, n) {
  return new Promise(function (ok) { setTimeout(ok, WAIT[n]); }).then(function () { return get(f); })
    .catch(function (err) { if (n + 1 < WAIT.length) return tryGet(f, n + 1); throw err; });
}
function keep(c, f) { return tryGet(f, 0).then(function (res) { return c.put(f, res); }); }
// The site must be serving exactly the version this copy is for.
function sameVersion() {
  return tryGet('core/version.js', 0).then(function (res) { return res.text(); }).then(function (t) {
    var m = t.match(/VERSION\s*=\s*(\d+)/);
    if (!m || Number(m[1]) !== VER) throw new Error('the site has another version');
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(sameVersion().then(function () { return caches.open(CACHE); }).then(function (c) {
    var must = MUST.map(function (f) { return keep(c, f); });
    // Pictures are allowed to fail; the app works without them and they are the biggest files here.
    var extra = FILES.filter(function (f) { return MUST.indexOf(f) < 0; })
      .map(function (f) {
        return keep(c, f).catch(function () { return caches.match(f, { ignoreSearch: true }).then(function (old) { if (old) return c.put(f, old); }); }).catch(function () {});
      });
    return Promise.all(must.concat(extra));
  }).then(sameVersion).then(function () { if (!QUIET) return self.skipWaiting(); }));   // a phone still on 1.151 or older has no 'muat' to send
});
self.addEventListener('message', function (e) { if (e.data === 'muat') self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('ebook-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                       // sending to Google is never touched
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;             // only our own files
  // Files asked with '?…' (like the version check) always go to the site.
  // A page opened with '?…' in its link still opens from the phone's copy.
  if (url.search && req.mode !== 'navigate') return;
  e.respondWith(
    caches.open(CACHE).then(function (c) {
      return c.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;                                // the phone's copy, works with no signal
        return fetch(req).then(function (res) {
          if (res.ok) c.put(req, res.clone());
          return res;
        }).catch(function () {
          // No signal and not kept: open the main page instead of an error.
          return req.mode === 'navigate' ? c.match('index.html') : Response.error();
        });
      });
    })
  );
});
