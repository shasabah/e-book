// E-Book · Gambar (1.146). The shared photo part (Rule 5: built once, used by every room that keeps a picture).
// Brief_Servis_Kenderaan v1.0, section 3: camera only, shrunk on the phone to about 150 KB, stamped with date, time and who,
// saved in the phone first and sent when there is a line. YC Lee, 25 Dec 2026, 5:06 pm: "It should keep the photo for cross check".
//
//   EA.foto.take(file, stamp)      -> { data: base64 JPEG (no "data:" head), bytes }   shrinks and stamps one picture
//   EA.foto.put({ ref, n, kind, est, reg, data, at })   keeps it in the phone until the office has it
//   EA.foto.sendAll()              sends what waits, after the records themselves; safe to call often
//   EA.foto.waiting()              how many still wait in this phone (this mode: practice or real)
//   EA.foto.local(ref)             the pictures of one record still in this phone
//   EA.foto.get(est, ref)          the pictures the office keeps for one record
window.EA = window.EA || {};
(function () {
  var DB = 'ea-foto', STORE = 'q', MAX_SIDE = 1280, AIM = 150000, HARD = 280000;
  var mem = {}, useMem = false, count = { p: 0, r: 0 }, busy = false, got = {};

  function db() {
    return new Promise(function (res, rej) {
      if (useMem || !window.indexedDB) { useMem = true; return rej(new Error('no_idb')); }
      var rq;
      try { rq = indexedDB.open(DB, 1); } catch (e) { useMem = true; return rej(e); }
      rq.onupgradeneeded = function () { rq.result.createObjectStore(STORE, { keyPath: 'k' }); };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { useMem = true; rej(rq.error); };
    });
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(STORE, mode), s = t.objectStore(STORE), out = fn(s);
        t.oncomplete = function () { d.close(); res(out && out.result !== undefined ? out.result : out); };
        t.onerror = t.onabort = function () { d.close(); rej(t.error); };
      });
    });
  }
  function all() {
    return tx('readonly', function (s) { return s.getAll(); }).catch(function () { return Object.keys(mem).map(function (k) { return mem[k]; }); });
  }
  function setRec(r) { return tx('readwrite', function (s) { return s.put(r); }).catch(function () { mem[r.k] = r; }); }
  function del(k) { return tx('readwrite', function (s) { return s.delete(k); }).catch(function () { delete mem[k]; }); }
  function mode() { return EA.practice && EA.practice() ? 'p' : 'r'; }
  function recount() {
    return all().then(function (a) { count = { p: 0, r: 0 }; a.forEach(function (x) { if (!x.bad) count[x.pr ? 'p' : 'r']++; }); return count; });
  }

  function load(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); res(im); };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('bad_image')); };
      im.src = url;
    });
  }
  function draw(im, side, stamp) {
    var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, side / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    var g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
    if (stamp) {
      var fs = Math.max(12, Math.round(c.width / 38)), pad = Math.round(fs * 0.5);
      g.font = '600 ' + fs + 'px sans-serif'; g.textBaseline = 'bottom';
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, c.height - fs - pad * 2, c.width, fs + pad * 2);
      g.fillStyle = '#fff'; g.fillText(String(stamp).slice(0, 80), pad, c.height - pad, c.width - pad * 2);
    }
    return c;
  }
  function b64(c, q) { return c.toDataURL('image/jpeg', q).split(',')[1] || ''; }

  EA.foto = {
    take: async function (file, stamp) {
      var im = await load(file), side = MAX_SIDE, data = '';
      for (var round = 0; round < 5; round++) {
        var c = draw(im, side, stamp);
        for (var q = 0.72; q >= 0.4; q -= 0.08) { data = b64(c, q); if (data.length * 0.75 <= AIM) break; }
        if (data.length * 0.75 <= HARD) break;
        side = Math.round(side * 0.8);
      }
      if (!data || data.length * 0.75 > HARD) throw new Error('too_big');
      return { data: data, bytes: Math.round(data.length * 0.75) };
    },
    put: async function (r) {
      var rec = { k: r.ref + '|' + r.n, ref: r.ref, n: r.n, kind: r.kind || '', est: r.est, reg: r.reg || '', data: r.data, at: r.at || '', pr: mode() === 'p' ? 1 : 0, tries: 0 };
      await setRec(rec); await recount(); return rec;
    },
    // A picture taken before its record exists (a broken machine on a chit not yet confirmed): held in the phone, then given to the
    // record when the chit is saved. A held picture is never sent and never counted; one older than 3 days is dropped.
    hold: async function (key, r) {
      var old = Date.now() - 3 * 864e5;
      (await all()).forEach(function (x) { if (x.bad === 'hold' && (x.t || 0) < old) del(x.k); });
      await setRec({ k: 'hold|' + mode() + '|' + key, ref: 'hold|' + key, n: 1, kind: r.kind || '', est: r.est, reg: r.reg || '', data: r.data, pr: mode() === 'p' ? 1 : 0, tries: 0, bad: 'hold', t: Date.now() });
    },
    release: async function (key, ref, at) {
      var k = 'hold|' + mode() + '|' + key, x = (await all()).find(function (y) { return y.k === k; }); if (!x) return false;
      await EA.foto.put({ ref: ref, n: 1, kind: x.kind, est: x.est, reg: x.reg, data: x.data, at: at || '' }); await del(k); return true;
    },
    waiting: function () { return count[mode()] || 0; },
    recount: recount,
    local: async function (ref) { return (await all()).filter(function (x) { return x.ref === ref; }).sort(function (a, b) { return a.n - b.n; }); },
    sendAll: async function () {
      if (busy || !EA.askFull || !navigator.onLine) return 0;
      busy = true; var sent = 0;
      try {
        var list = (await all()).filter(function (x) { return !x.bad && !!x.pr === (mode() === 'p'); });
        for (var i = 0; i < list.length; i++) {
          var x = list[i];
          // its record must leave the phone first: while it still waits in the queue the office cannot know it
          var q = (EA.local && EA.local.get('ea.queue', [])) || [];
          if (q.some(function (it) { return it && it.row && it.row.id === x.ref; })) continue;
          var j = await EA.askFull('foto', { estate: x.est, ref: x.ref, n: x.n, kind: x.kind, at: x.at, data: x.data }, 60000);
          if (j && j.ok) { await del(x.k); delete got[x.est + '|' + x.ref]; sent++; }
          else if (j && /^(bad_foto|not_allowed|not_your_estate)/.test(String(j.error))) { x.bad = String(j.error); await setRec(x); }
          else if (j && /offline|slow|nolink/.test(String(j.error))) break;      // no line: stop, try later
          // foto_wait, foto_drive, busy, unknown_action: keep it and try again later
        }
      } catch (e) {}
      busy = false; await recount();
      return sent;
    },
    get: async function (est, ref, fresh) {
      var k = est + '|' + ref;
      if (got[k] && !fresh) return got[k];
      var j = EA.askFull ? await EA.askFull('fotoGet', { estate: est, ref: ref }, 45000) : null;
      if (j && j.ok && j.fotos) { got[k] = j.fotos; return j.fotos; }
      return null;
    }
  };
  recount().catch(function () {});
  window.addEventListener('online', function () { setTimeout(function () { EA.foto.sendAll(); }, 3000); });
})();
