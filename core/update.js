// Foundation: the phone's offline copy, and the LOAD IT button.
window.EA = window.EA || {};

// Keep a copy of the app on the phone (sw.js), so it opens with no signal.
EA.offlineReady = false;
EA.swVersion = function (w) { try { return Number(new URL(w.scriptURL).searchParams.get('v')) || 0; } catch (e) { return 0; } };
EA.startOffline = function (swPath) {
  if (!('serviceWorker' in navigator)) return;
  // The version number is in the address of sw.js, so every new version is a new address and the phone always
  // fetches it. 'none' = never use an old browser copy of sw.js. A phone that already keeps this version
  // (MUAT has just switched to it) does not fetch it a second time.
  navigator.serviceWorker.getRegistration().then(function (r) {
    if (r && r.active && EA.swVersion(r.active) >= EA.VERSION) return;
    return navigator.serviceWorker.register((swPath || 'sw.js') + '?v=' + EA.VERSION, { updateViaCache: 'none' });
  }).catch(function () {});
  navigator.serviceWorker.ready.then(function () {
    EA.offlineReady = true;
    document.dispatchEvent(new CustomEvent('ea:offline-ready'));
  });
};

// Reads core/version.js fresh from the site and compares it with the
// version this phone is running.
EA.checkUpdate = async function () {
  try {
    var res = await fetch('core/version.js?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return null;
    var m = (await res.text()).match(/VERSION\s*=\s*(\d+)/);
    var latest = m ? Number(m[1]) : 0;
    return latest > EA.VERSION ? latest : null;
  } catch (e) { return null; }
};

// Brief_EBook_Lebih_Laju Part A (signed by YC Lee 27 Dec 2026, 9:00 pm): the new version is fetched quietly while the
// person works, after what the page itself is asking for. EA.updateReady is its number once every file is on the phone, and
// only then does the MUAT notice show. A download cut off changes nothing: the phone keeps its version, and tries again
// after 1, 5 and then every 15 minutes, or when the signal comes back.
EA.updateReady = 0;
(function () {
  var busy = null, hurry = false, fails = 0, timer = null;
  function pause(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function settled(w) {
    return new Promise(function (ok) {
      var t = setTimeout(function () { ok(false); }, 240000);
      function look() { if (w.state !== 'installing') { clearTimeout(t); ok(w.state !== 'redundant'); } }
      w.addEventListener('statechange', look); look();
    });
  }
  // The newest version whose files are all on this phone and which is not the one running.
  function onPhone(r) { var v = Math.max(r && r.waiting ? EA.swVersion(r.waiting) : 0, r && r.active ? EA.swVersion(r.active) : 0); return v > EA.VERSION ? v : 0; }
  async function prepare() {
    var r = await navigator.serviceWorker.getRegistration(), have = onPhone(r);
    var latest = await EA.checkUpdate();
    if (!latest || have >= latest) return have;
    for (var i = 0; i < 40 && !hurry && EA.asking && EA.asking(); i++) await pause(500);
    var ok = false;
    try {
      r = await navigator.serviceWorker.register('sw.js?v=' + latest + '&q=1', { updateViaCache: 'none' });
      if (r.installing && EA.swVersion(r.installing) === latest) ok = await settled(r.installing);
      else ok = onPhone(r) === latest;
    } catch (e) { ok = false; }
    if (ok) { fails = 0; return latest; }
    clearTimeout(timer); timer = setTimeout(again, [60000, 300000, 900000][Math.min(fails, 2)]); fails++;
    return have;
  }
  function again() { timer = null; EA.prepareUpdate().then(function (v) { if (v) document.dispatchEvent(new CustomEvent('ea:update-ready')); }); }
  window.addEventListener('online', function () { if (timer) { clearTimeout(timer); again(); } });
  EA.prepareUpdate = async function () {
    if (!('serviceWorker' in navigator)) return (await EA.checkUpdate()) || 0;   // no copy kept on this phone: MUAT simply opens the page again
    if (!busy) busy = prepare().catch(function () { return 0; }).then(function (v) { busy = null; EA.updateReady = v; return v; });
    return busy;
  };

  // MUAT: the files are here already, so only switch to them and open the page again; no signal is needed. Pressed where
  // nothing is ready yet (the office refused an old version, a screen that could not open), it fetches first.
  EA.loadUpdate = async function () {
    try {
      if ('serviceWorker' in navigator) {
        var r = await navigator.serviceWorker.getRegistration();
        if (!onPhone(r)) {
          if (EA.ui && EA.ui.toast) EA.ui.toast(EA.t('Memuat turun versi baru…', 'Downloading the new version…'));
          hurry = true; await EA.prepareUpdate(); hurry = false;
          r = await navigator.serviceWorker.getRegistration();
        }
        var w = r && r.waiting;
        if (w && EA.swVersion(w) > EA.VERSION) {
          var switched = new Promise(function (ok) {
            navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true });
            setTimeout(ok, 8000);
          });
          w.postMessage('muat');
          await switched;
        }
      }
    } catch (e) { hurry = false; }
    location.reload();
  };
})();
