// Shared list: people (owned by HR). Every room only reads it.
// Real names live only in the office sheet (tab LIST_PEOPLE) and come to the phone through
// the office, never through GitHub (these files are public). The phone keeps its own copy
// so the muster works with no signal. Only name, job, worker code, gender and gang;
// never IC, passport, date of birth, bank or pay (Rule 8).
// With no list from the office (the test copy, or before the first signal) the made-up
// test workers are used, so screens can still be tried.
window.EA = window.EA || {};
EA.lists = EA.lists || {};
(function () {
  var KEY = 'ea.people.', AT = 'ea.people.at';
  function prac() { return !!(EA.practice && EA.practice()); }
  // v1.114 (YC Lee, 30 Nov 2026 5:58 pm "Yes", reversing the 21 Oct decision "made-up workers only"): Latihan shows the real
  // worker list. In Latihan the office sends it again (kept under the practice key); until it comes, the live list already
  // on this phone is used. Only the names are shared: practice records still go to the practice book.
  function liveCopy(estate) { try { var v = JSON.parse(localStorage.getItem(KEY + estate) || 'null'); return v && v.length ? v : null; } catch (e) { return null; } }
  function real(estate) { var p = EA.local ? EA.local.get(KEY + estate, null) : null; return p && p.length ? p : prac() ? liveCopy(estate) : null; }
  EA.lists.realPeople = function (estate) { return !!real(estate); };
  // The made-up workers are only for the made-up test people (codes T-…). A real person with no
  // list yet gets none, and the muster asks for signal once (v1.9), so no made-up worker is ever sent.
  function testOk() { var u = EA.currentUser && EA.currentUser(); return !u || /^[TL]-/.test(String(u.code)) || prac(); }
  // v1.24: the made-up workers serve every estate in Mod Latihan (W-PTAN-001 is Pekerja Contoh 1 at Paitan).
  function made(estate) {
    return EA.lists.testWorkers.filter(function (w) { return w.estate === 'SSGT'; }).map(function (w) {
      return estate === 'SSGT' ? w : Object.assign({}, w, { id: w.id.replace('W-SSGT-', 'W-' + estate + '-'), estate: estate });
    });
  }
  function fallback(estate) { return testOk() ? made(estate) : []; }
  EA.lists.needPeople = function (estate) { return !real(estate) && !testOk(); };
  EA.lists.workersFor = function (estate) {
    var p = real(estate);
    return (p || fallback(estate)).filter(function (w) { return !w.mdr; });
  };
  EA.lists.mandorsFor = function (estate) {
    var p = real(estate);
    return (p || fallback(estate)).filter(function (w) { return w.mdr; });
  };
  // 1.121 Dua kerja sehari: in Kerja a man's second job is kept under "W-…~2" so its numbers stay apart; it is the same man.
  EA.lists.realId = function (id) { return String(id == null ? '' : id).replace(/~2$/, ''); };
  EA.lists.worker = function (id) {
    id = EA.lists.realId(id);
    var found = null;
    if (EA.local) (EA.lists.estates || []).some(function (e) { var p = real(e.code); found = p && p.find(function (w) { return w.id === id; }); return !!found; });
    if (found) return found;
    var m = /^W-([A-Z]+)-/.exec(String(id || ''));
    return (m ? made(m[1]) : EA.lists.testWorkers).find(function (w) { return w.id === id; }) || null;
  };
  // 1.130 Pekerja estet lain (Brief_Pekerja_Estet_Lain 1.0, signed by YC Lee 15 Dec 2026 11:34 am).
  // The estate a man belongs to: the given estate when he is on its list, else the other estate whose list has him.
  EA.lists.homeOf = function (id, estate) {
    id = EA.lists.realId(id);
    function has(e) { return (real(e) || fallback(e)).some(function (w) { return w.id === id; }); }
    if (estate && has(estate)) return estate;
    var w = EA.lists.worker(id);
    if (w && w.estate) return w.estate;
    var m = /^W-([A-Z]+)-/.exec(id);
    return m ? m[1] : '';
  };
  // The other estates that can lend workers to this one: every standing estate (not HQ) with a list on this phone.
  EA.lists.lendersFor = function (estate) {
    return EA.lists.estatesLive().filter(function (e) { return e.code !== estate && e.code !== 'SDK'; })
      .map(function (e) { return { code: e.code, workers: (real(e.code) || fallback(e.code)).filter(function (w) { return !w.mdr; }) }; })
      .filter(function (x) { return x.workers.length; });
  };
  // Who is present on a chit on a day at every estate, from the office (kept on the phone for that day):
  // { worker: { e: estate of the chit, h: his home estate when helping } }. Empty with no signal.
  var CM = 'ea.chitMen.';
  EA.lists.chitMen = function (date) { return (EA.local && EA.local.get(CM + date, null)) || {}; };
  EA.lists.chitAway = function (date) { return (EA.local && EA.local.get('ea.chitAway.' + date, null)) || {}; };   // Part 2: who a chit marks as not present
  EA.lists.refreshChitMen = async function (date) {
    if (!EA.sendLink || !EA.sendLink() || !EA.ask) return false;
    var r; try { r = await EA.ask('chitMen', { date: date }); } catch (e) { r = null; }
    if (!r || !r.ok || !r.men) return false;
    var by = {}; r.men.forEach(function (m) { by[m.w] = { e: m.e, h: m.h }; });
    EA.local.set(CM + date, by);
    if (r.away) { var aw = {}; r.away.forEach(function (m) { aw[m.w] = { e: m.e, m: m.m }; }); EA.local.set('ea.chitAway.' + date, aw); }   // Part 2
    return true;
  };
  // Ask the office for the list (at most every 6 hours, or when forced).
  var asking = false, failedAt = 0;
  EA.lists.refreshPeople = async function (force) {
    if (!EA.sendLink || !EA.sendLink() || !EA.ask) return false;
    var last = EA.local.get(AT, 0);
    if (!force && Date.now() - last < 6 * 3600e3) return false;
    // v1.19: never two at once, and after a failure wait 10 minutes (not on every screen change).
    if (asking || (!force && Date.now() - failedAt < 10 * 60e3)) return false;
    asking = true;
    var r; try { r = await EA.ask('people', {}); } finally { asking = false; }
    if (!r || !r.people) { failedAt = Date.now(); return false; }
    var by = {};
    r.people.forEach(function (w) { (by[w.estate] = by[w.estate] || []).push(w); });
    Object.keys(by).forEach(function (e) { EA.local.set(KEY + e, by[e]); });
    EA.local.set(AT, Date.now());
    return true;
  };
})();
