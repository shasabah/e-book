// E-Book · Lapor masalah dengan gambar (Report a problem, with a picture), Part 1: the phone.
// Brief_Lapor_Masalah_Dengan_Gambar v1.0, signed by YC Lee 23 Dec 2026 12:59 pm ("sign"); sample 2 "all in".
//   1 · LAPOR on any red message, on every screen: one shared piece (Rule 5). Two presses from the error to sent.
//   2 · The app adds the facts and its own picture of the screen, kept as words (about 10 KB). Typing is optional.
//   3 · Four big buttons, and up to two gallery photos made small on the phone (the shared photo part, core/foto.js).
//   4 · The report's number and the time it is answered by. No signal: kept on the phone and sent by itself later.
//   5 · Soalan & laporan saya: each report with its four steps; a red dot on ? and one line when an answer has come.
//   6 · The "menunggu" mark at the top opens the waiting and refused records by day, each with its reason and one button.
// The page opens over the screen in a layer of its own, so what a person was keying under it is still there when he goes back.
// A report is a record like any other (tab APP_ERROR), sent with the one sending queue. It changes no estate record.
// Behind Ciri baru "lapor". Off: nothing here runs, and every screen is as before.
(function () {
  window.EA = window.EA || {};
  var L = EA.lapor = {}, KEY = 'ea.laporan';
  function t(bm, en) { return EA.t(bm, en); }
  function esc(s) { return EA.ui.esc(s); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function prac() { return EA.practice && EA.practice() ? 1 : 0; }
  function estNow() { return EA.currentEstate ? EA.currentEstate() : ''; }
  L.on = function (est) { return !!(EA.baru && EA.currentUser && EA.currentUser() && EA.baru('lapor', est || estNow())); };

  var KIND = L.KIND = [['simpan', 'Tak boleh simpan', 'Cannot save'], ['hantar', 'Tak boleh hantar', 'Cannot send'], ['nombor', 'Nombor salah', 'Wrong number'], ['lain', 'Lain-lain', 'Other']];
  L.kindName = function (k) { var x = KIND.filter(function (y) { return y[0] === k; })[0]; return x ? t(x[1], x[2]) : ''; };
  function guess(red) {
    var s = String(red || '').toLowerCase();
    return /hantar|kirim|\bsen[dt]\b|isyarat|signal|pautan|google|pejabat|office/.test(s) ? 'hantar' : /nombor|jumlah|tandan|number|bunches|total/.test(s) ? 'nombor' : 'simpan';
  }
  // The number people say: L, the phone, the running number of its record. EA-SSGT-P13-000412-x -> L-13-412
  L.no = function (id) { var m = /-P(\d+)-(\d+)/.exec(String(id || '')); return m ? 'L-' + m[1] + '-' + String(Number(m[2])).padStart(3, '0') : 'L-' + String(id || '').slice(-6); };

  // ---------- the time it is answered by: the next 9:00, 13:00 or 18:00 at least an hour away, Monday to Saturday ----------
  // (the same rule as laporBy_ in the office)
  L.by = function (d) {
    var min = d.getHours() * 60 + d.getMinutes() + 60;
    for (var i = 0; i < 9; i++) {
      var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
      if (x.getDay() === 0) continue;
      var s = [540, 780, 1080].filter(function (v) { return i > 0 || v >= min; })[0];
      if (s) return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()) + ' ' + pad(Math.floor(s / 60)) + ':00';
    }
    return '';
  };
  function nowStr() { var d = new Date(); return EA.today() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function byText(p) {
    var h = Number(p.slice(11, 13)), day = p.slice(0, 10), tm = new Date(); tm.setDate(tm.getDate() + 1);
    var tomorrow = tm.getFullYear() + '-' + pad(tm.getMonth() + 1) + '-' + pad(tm.getDate());
    var clock = h < 12 ? h + ':00' + t(' pagi', ' am') : (h === 12 ? 12 : h - 12) + ':00' + t(' petang', ' pm');
    return (day === EA.today() ? '' : day === tomorrow ? t('esok ', 'tomorrow ') : EA.ui.dShort(day) + ' ') + clock;
  }
  function when(at) { at = String(at || ''); return (at.slice(0, 10) === EA.today() ? '' : EA.ui.dShort(at) + ' ') + at.slice(11, 16); }

  // ---------- the app's own picture of the screen, kept as words ----------
  // What is on the screen now, as plain page words: no pictures, no links, no scripts, no PIN and no sending link.
  // A page with a PIN or the phone's setup is never kept.
  var CAP = 10500, SKIP = /^(script|style|svg|img|canvas|iframe|video|audio|object|embed|link|meta|template)$/;
  var TAGS = /^(div|span|p|b|i|em|small|strong|u|br|hr|h[1-6]|ul|ol|li|dl|dt|dd|table|thead|tbody|tfoot|tr|td|th|caption|section|article|aside|main|header|footer|nav|button|label|input|textarea|select|option|details|summary|pre|a|time|mark|form|fieldset|legend|output)$/;
  function safe(s) { return String(s).replace(/https?:\/\/\S+/gi, '…').replace(/\s+/g, ' '); }
  function secret() {
    var h = location.hash.replace('#', '').split('/')[0];
    return h === 'users' || h === 'admin' || !!document.querySelector('#home input[type=password], #sheet input[type=password], #room input[type=password]') || !!document.querySelector('#set-link, .us-pin');
  }
  function words(el, left, top) {
    var tag = el.tagName.toLowerCase();
    if (SKIP.test(tag) || el.hidden || el.id === 'lp-back') return '';
    if (!TAGS.test(tag)) tag = 'div';
    var r = el.getBoundingClientRect();
    if (tag !== 'option' && !el.getClientRects().length) return '';
    if (!top && tag !== 'option' && (r.bottom < 0 || r.top > innerHeight)) return '';
    var a = '';
    if (el.id) a += ' id="' + esc(el.id) + '"';
    if (typeof el.className === 'string' && el.className) a += ' class="' + esc(el.className.replace(/\s+/g, ' ').trim()) + '"';
    ['type', 'colspan', 'rowspan', 'aria-pressed', 'data-pane', 'data-l2'].forEach(function (k) { var v = el.getAttribute(k); if (v != null) a += ' ' + k + '="' + esc(v) + '"'; });
    if (el.disabled) a += ' disabled'; if (tag === 'details' && el.open) a += ' open';
    if (tag === 'input') {
      if (/^(checkbox|radio)$/.test(el.type)) return '<input' + a + (el.checked ? ' checked' : '') + '>';
      if (/^(file|hidden)$/.test(el.type)) return '';
      return '<input' + a + ' value="' + esc(safe(el.type === 'password' ? '' : el.value || el.placeholder || '').slice(0, 60)) + '">';
    }
    if (tag === 'br' || tag === 'hr') return '<' + tag + '>';
    if (tag === 'textarea') return '<textarea' + a + '>' + esc(safe(el.value).slice(0, 200)) + '</textarea>';
    if (tag === 'select') { var o = el.options[el.selectedIndex]; return '<select' + a + '><option>' + esc(o ? safe(o.text) : '') + '</option></select>'; }
    var open = '<' + tag + a + '>', close = '</' + tag + '>', body = '', room = left - open.length - close.length;
    if (room < 0) return '';
    for (var n = el.firstChild; n && room > 0; n = n.nextSibling) {
      var s = n.nodeType === 3 ? esc(safe(n.nodeValue).slice(0, 300)) : n.nodeType === 1 ? words(n, room) : '';
      if (s.length <= room) { body += s; room -= s.length; }
    }
    return open + body + close;
  }
  L.shot = function (noSheet) {
    try {
      if (secret()) return '';
      var sh = document.getElementById('sheet-back'), over = sh && !sh.hidden && !noSheet, out = '', room = CAP;
      var parts = [document.getElementById('top')].concat(over ? [document.getElementById('sheet')] : [document.getElementById('sync'), document.getElementById('bt-global'), document.getElementById('home-main'), document.getElementById('room')]);
      parts.forEach(function (el) { if (!el || room < 200) return; var s = words(el, room, true); out += s; room -= s.length; });
      return innerWidth + 'x' + innerHeight + '|' + out;
    } catch (e) { return ''; }
  };
  // Drawn again from the words. Read afresh against the same short list of tags and kept in a closed frame where nothing can
  // run or load, so a report can never do anything on the reader's phone.
  function clean(html) {
    var d = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
    d.querySelectorAll('body *').forEach(function (el) {
      if (!TAGS.test(el.tagName.toLowerCase())) { el.remove(); return; }
      Array.from(el.attributes).forEach(function (a) { if (!/^(id|class|type|colspan|rowspan|aria-pressed|data-pane|data-l2|value|checked|disabled|open)$/.test(a.name)) el.removeAttribute(a.name); });
    });
    return d.body.innerHTML;
  }
  var css = null;
  function look() {
    if (css === null) {
      css = '';
      Array.from(document.styleSheets).forEach(function (s) { try { if (/look\.css/.test(s.href || '')) css += Array.from(s.cssRules).map(function (r) { return r.cssText; }).join('\n'); } catch (e) {} });
      css = css.replace(/<\/style/gi, '');
    }
    return css;
  }
  L.draw = function (box, snap, width) {
    var m = /^(\d+)x(\d+)\|([\s\S]*)$/.exec(String(snap || ''));
    if (!box) return; box.innerHTML = '';
    if (!m || !m[3]) { box.classList.add('none'); return; }
    var w = Math.min(1600, Math.max(280, Number(m[1]))), h = Math.min(1600, Math.max(280, Number(m[2]))), k = width / w, f = document.createElement('iframe');
    f.setAttribute('sandbox', ''); f.setAttribute('tabindex', '-1'); f.setAttribute('scrolling', 'no'); f.title = t('Gambar skrin', 'Picture of the screen');
    f.style.cssText = 'width:' + w + 'px;height:' + h + 'px;border:0;transform-origin:0 0;transform:scale(' + k + ');pointer-events:none';
    f.srcdoc = '<!DOCTYPE html><html data-lang="' + EA.lang() + '"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">' +
      '<style>' + look() + '</style><style>html,body{overflow:hidden}.sheet{max-height:none!important;margin:0 auto}#home-bar{display:none}</style></head><body>' + clean(m[3]) + '</body></html>';
    box.style.width = Math.round(width) + 'px'; box.style.height = Math.round(h * k) + 'px';
    box.appendChild(f);
  };

  // ---------- the facts the app adds ----------
  var red = { text: '', at: 0 }, pageErr = null;
  window.addEventListener('error', function (e) { pageErr = { text: String((e.error && e.error.message) || e.message || '').slice(0, 160), at: Date.now() }; });
  function hhmm(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dm(ms) { var d = new Date(ms); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + hhmm(ms); }
  function screenNow(from) {
    var h = location.hash.slice(1);
    if (h) return EA.screenName(h);
    if (from) return EA.screenName(from);
    var p = EA.local.get('ea.homePane', 'today'), n = { today: ['Hari ini', 'Today'], rekod: ['Rekod', 'Records'], laporan: ['Laporan', 'Reports'], lists: ['Senarai', 'Lists'] }[p] || ['Hari ini', 'Today'];
    return n[0];
  }
  function dayState(est) {
    try {
      var d = EA.today(), has = EA.fh && EA.fh.estateChits && EA.fh.estateChits(est).some(function (c) { return c.date === d; }), shut = EA.fh && EA.fh.dayclose && EA.fh.dayclose.isClosed(est, d);
      return (has ? t('chit ada', 'chit in') : t('tiada chit di telefon', 'no chit on the phone')) + ', ' + (shut ? t('hari ditutup', 'day closed') : t('hari belum ditutup', 'day not closed'));
    } catch (e) { return '—'; }
  }
  function facts(est, scr) {
    var q = EA.local.get('ea.queue', []), old = q.reduce(function (a, x) { return Math.min(a, x.savedAt || a); }, Infinity), rf = EA.bantuan.refusedOpen().length;
    var err = red.text && Date.now() - red.at < 6e5 ? red.text + ' ' + hhmm(red.at) : EA.lastSendError ? t('hantar: ', 'sending: ') + EA.lastSendError.e + ' ' + hhmm(EA.lastSendError.at) : pageErr ? pageErr.text + ' ' + hhmm(pageErr.at) : t('tiada', 'none');
    return [[t('Skrin', 'Screen'), scr], [t('Telefon', 'Phone'), (EA.phone() || '—') + ' · v' + EA.RELEASE],
      [t('Menunggu', 'Waiting'), q.length ? q.length + t(' rekod sejak ', ' records since ') + dm(old) : '0'].concat(rf ? [rf + t(' ditolak', ' refused')] : []),
      [t('Hari ini', 'Today'), dayState(est)], [t('Ralat', 'Error'), safe(err).slice(0, 140)], [t('Isyarat', 'Signal'), navigator.onLine ? t('ada', 'yes') : t('tiada', 'none')]]
      .map(function (x) { return x.length > 2 ? [x[0], x[1] + ' · ' + x[2]] : x; });
  }

  // ---------- 1 · LAPOR on the red message ----------
  var BTN = 'REPORT<small>Lapor</small>';
  function button(text) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn lp-btn'; b.innerHTML = BTN;
    b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); L.open({ red: text() }); };
    return b;
  }
  // The shell calls this for a red toast; true = the button is on it (the message then stays a little longer).
  L.onToast = function (el, text) {
    if (!L.on()) return false;
    red = { text: String(text), at: Date.now() };
    el.classList.add('has-lp'); el.appendChild(button(function () { return text; }));
    return true;
  };
  // Every other red message is a .msg box; this watches for one that shows and puts the button in it, whichever room made it.
  function own(m) { return Array.from(m.childNodes).filter(function (n) { return !(n.classList && n.classList.contains('lp-btn')); }).map(function (n) { return n.nodeType === 1 && getComputedStyle(n).display === 'none' ? '' : n.textContent; }).join(' ').replace(/\s+/g, ' ').trim(); }
  function scan() {
    document.querySelectorAll('#home .msg, #home-main .msg, #room .msg, #sheet .msg').forEach(function (m) {
      if (m.hidden || /\b(ok-msg|ok-note|pp-ask)\b/.test(m.className) || m.closest('#lp-back, #login') || m.querySelector('.lp-btn')) return;
      var s = own(m); if (!s) return;
      red = { text: s, at: Date.now() };
      m.appendChild(button(function () { return own(m); }));
    });
  }
  var watch = null, asked = false;
  function start() {
    if (watch) return;
    watch = new MutationObserver(function () { if (!asked) { asked = true; requestAnimationFrame(function () { asked = false; if (watch) scan(); }); } });
    watch.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    scan();
  }
  function stop() { if (watch) { watch.disconnect(); watch = null; } document.querySelectorAll('.lp-btn').forEach(function (b) { b.remove(); }); }

  // ---------- the layer over the screen ----------
  var view = '', back = null, cur = '';
  function layer(html, onBack) {
    var o = document.getElementById('lp-back');
    if (!o) {
      o = document.createElement('div'); o.id = 'lp-back'; o.className = 'lp-back'; back = document.activeElement;
      o.innerHTML = '<div class="sheet" id="lp" role="dialog" aria-modal="true" aria-labelledby="lp-title"></div>'; document.body.appendChild(o);
      o.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } });
    }
    var s = o.querySelector('#lp');
    s.innerHTML = '<div class="sheet-top"><button type="button" class="back-btn sheet-x" id="lp-x">‹ BACK<small>‹ BALIK</small></button></div>' + html;
    s.scrollTop = 0; s.querySelector('#lp-x').onclick = onBack || shut;
    var h = s.querySelector('#lp-title'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    return s;
  }
  function shut() { var o = document.getElementById('lp-back'); view = ''; if (o) o.remove(); if (back && document.body.contains(back)) try { back.focus({ preventScroll: true }); } catch (e) {} back = null; }
  L.close = shut;

  // ---------- 2, 3 · the report page ----------
  // o = { red: the red message, text: words to start with, from: the screen before (from Senarai), noSheet: the ? book was open }
  L.open = function (o) {
    o = o || {};
    var u = EA.currentUser(), est = estNow(); if (!u) return;
    var scr = screenNow(o.from), f = facts(est, scr), snap = o.from ? '' : L.shot(o.noSheet), pics = [], busy = 0, sent = false;
    var kind = o.red ? guess(o.red) : '';
    view = 'form';
    var s = layer('<h2 id="lp-title">' + t('Laporkan masalah', 'Report a problem') + '</h2>' +
      (o.red ? '<p class="lp-red">' + esc(o.red) + '</p>' : '') +
      '<div class="lp-auto"><div class="lp-shot" id="lp-shot"></div><div><b>' + t('App tambah sendiri', 'Added by the app') + '</b><dl>' +
      f.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') +
      '<dt>' + t('Gambar', 'Picture') + '</dt><dd>' + (snap ? t('skrin ini · ', 'this screen · ') + Math.max(1, Math.round(snap.length / 1024)) + ' KB' : t('tiada', 'none')) + '</dd></dl></div></div>' +
      '<b class="lp-lab" id="lp-klab">' + t('Apa masalahnya?', 'What is the problem?') + '</b><div class="lp-pick" role="group" aria-labelledby="lp-klab">' +
      KIND.map(function (k) { return '<button type="button" data-lk="' + k[0] + '" aria-pressed="' + (kind === k[0]) + '">' + t(k[1], k[2]) + '</button>'; }).join('') + '</div>' +
      '<div class="field"><label for="lp-text">' + t('Tulis jika mahu (pilihan)', 'Write if you like (optional)') + '</label><textarea id="lp-text" class="text-input" rows="2" maxlength="300">' + esc(o.text || '') + '</textarea></div>' +
      '<div class="lp-pics" id="lp-pics"></div>' +
      '<label class="btn btn-ghost lp-add" id="lp-add"><input type="file" id="lp-file" accept="image/*" multiple>' + t('+ TAMBAH GAMBAR DARI GALERI', '+ ADD A PHOTO FROM THE GALLERY') + '</label>' +
      '<p class="hint">' + t('Gambar dikecilkan, dan dibuang dari telefon selepas dihantar.', 'Photos are made small, and leave the phone once sent.') + '</p>' +
      '<p class="lp-err" id="lp-err" role="alert" hidden></p>' +
      '<div class="actions"><button class="btn btn-main" type="button" id="lp-send">SEND<small>Hantar</small></button></div>');
    L.draw(s.querySelector('#lp-shot'), snap, 84);
    function err(x) { var e = s.querySelector('#lp-err'); e.textContent = x || ''; e.hidden = !x; if (x) e.scrollIntoView({ block: 'nearest' }); }
    function picsDraw() {
      s.querySelector('#lp-pics').innerHTML = pics.map(function (p, i) { return '<div class="lp-pic"><img alt="' + t('Gambar ', 'Photo ') + (i + 1) + '" src="data:image/jpeg;base64,' + p.data + '"><button type="button" data-lx="' + i + '" aria-label="' + t('Buang gambar', 'Remove photo') + '">×</button><small>' + size(p.from) + ' → ' + size(p.bytes) + '</small></div>'; }).join('') + (busy ? '<span class="hint">' + t('Mengecilkan gambar…', 'Making the photo small…') + '</span>' : '');
      s.querySelector('#lp-add').hidden = pics.length + busy >= 2; s.querySelector('#lp-send').disabled = !!busy;
      s.querySelectorAll('[data-lx]').forEach(function (b) { b.onclick = function () { pics.splice(Number(b.dataset.lx), 1); picsDraw(); }; });
    }
    s.querySelectorAll('[data-lk]').forEach(function (b) { b.onclick = function () { kind = b.dataset.lk; err(''); s.querySelectorAll('[data-lk]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
    s.querySelector('#lp-file').onchange = function () {
      var fs = Array.from(this.files || []), room = 2 - pics.length - busy; this.value = ''; err(fs.length > room ? t('Paling banyak 2 gambar.', 'Two photos at most.') : '');
      fs.slice(0, room).forEach(function (file) {
        busy++; picsDraw();
        EA.foto.take(file, '', { aim: 190000, hard: 250000 }).then(function (p) { busy--; pics.push({ data: p.data, bytes: p.bytes, from: file.size }); picsDraw(); })
          .catch(function () { busy--; picsDraw(); err(t('Gambar itu tidak boleh dibaca. Pilih gambar lain.', 'That photo cannot be read. Pick another one.')); });
      });
    };
    s.querySelector('#lp-send').onclick = function () {
      if (sent) return;
      var txt = s.querySelector('#lp-text').value.replace(/\s+/g, ' ').trim();
      if (!kind && !txt) return err(t('Tekan satu daripada empat butang.', 'Tap one of the four buttons.'));
      var k = kind || 'lain', K = KIND.filter(function (x) { return x[0] === k; })[0], at = nowStr(), row;
      try {
        row = EA.save('APP_ERROR', 'EA', est, { where: 'lapor: ' + scr, message: txt || (o.red ? K[1] + ': ' + safe(o.red).slice(0, 240) : K[1]), stack: safe(o.red || '').slice(0, 400), version: String(EA.VERSION),
          agent: 'v' + EA.RELEASE + ' · ' + navigator.userAgent.slice(0, 160), jenis: k, facts: f.map(function (x) { return x[0] + ': ' + x[1]; }).join(' | ').slice(0, 600), pics: pics.length, promised: navigator.onLine ? L.by(new Date()) : '', snap: snap });
      } catch (e) { return err(t('Telefon penuh. Laporan tidak dapat disimpan.', 'The phone is full. The report could not be saved.')); }
      sent = true;
      var l = EA.local.get(KEY, []);
      if (!EA.local.get('ea.laporFrom', '')) EA.local.set('ea.laporFrom', at);
      l.unshift({ id: row.id, by: u.code, pr: prac(), kind: 'lapor', jenis: k, where: scr, message: row.message, at: at, pics: pics.length, promised: row.promised, state: '', answer: '' });
      EA.local.set(KEY, l.slice(0, 40));
      cur = row.id; view = 'sent'; sentDraw(true);
      Promise.all(pics.map(function (p, i) { return EA.foto.put({ ref: row.id, n: i + 1, kind: 'lapor', est: est, data: p.data, at: at }); })).catch(function () {})
        .then(function () { return navigator.onLine && EA.send ? EA.send() : 0; }).catch(function () {})
        .then(function () { if (view === 'sent' && cur === row.id) sentDraw(false); return EA.foto.sendAll(); }).catch(function () {});
    };
    picsDraw();
  };
  function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }

  // ---------- 4 · sent ----------
  function mineAll() { var u = EA.currentUser() || {}; return EA.local.get(KEY, []).filter(function (x) { return x.by === u.code && !!x.pr === !!prac(); }); }
  function sentDraw(going) {
    var r = mineAll().filter(function (x) { return x.id === cur; })[0]; if (!r) return;
    var wait = EA.isWaiting(r.id);
    if (!wait && !r.promised) promise(r);
    var h = wait && (going || (EA.isSending && EA.isSending())) && navigator.onLine ? '<div class="lp-note"><b>' + t('Menghantar laporan…', 'Sending the report…') + '</b></div>'
      : wait ? '<div class="lp-note warn"><b>' + t('Laporan disimpan di telefon', 'The report is kept on the phone') + '</b>' + t('Belum sampai ke pejabat. Dihantar sendiri bila ada isyarat.', 'Not at the office yet. It goes by itself when there is signal.') + '</div>'
      : '<div class="lp-note ok"><b>' + t('Laporan dihantar · ', 'Report sent · ') + esc(L.no(r.id)) + '</b>' + t('Jawapan sebelum ', 'Answered before ') + esc(byText(r.promised)) + t(', di sini dalam app.', ', here in the app.') + '</div>';
    var s = layer('<h2 id="lp-title">' + t('Laporan anda', 'Your report') + '</h2>' + h + '<p class="hint">' + t('Sementara menunggu: tulis di kertas.', 'While you wait: write it on paper.') + '</p>' + card(r) +
      '<div class="actions"><button class="btn btn-main" type="button" id="lp-home">BACK TO MY WORK<small>Balik ke kerja saya</small></button></div>');
    s.querySelector('#lp-home').onclick = shut;
  }
  function promise(r) { r.promised = L.by(new Date()); var l = EA.local.get(KEY, []); l.forEach(function (x) { if (x.id === r.id) x.promised = r.promised; }); EA.local.set(KEY, l); }

  // ---------- 5 · Soalan & laporan saya ----------
  var STEP = [['Dihantar', 'Sent'], ['Disusun', 'Sorted'], ['Dibaiki', 'Fixed'], ['Disahkan', 'Confirmed']];
  function chip(c, x) { return '<span class="pb-st ' + c + '">' + x + '</span>'; }
  function card(r) {
    var wait = EA.isWaiting(r.id), n = wait ? 0 : r.state === 'fixed' ? 3 : r.state ? 2 : 1, tanya = r.kind === 'tanya';
    var st = wait ? chip('warn', t('MENUNGGU ISYARAT', 'WAITING FOR SIGNAL')) : r.state === 'fixed' ? chip('ok', t('DIBAIKI', 'FIXED') + (r.fixedIn ? ' ' + esc(r.fixedIn) : '')) : r.answer ? chip('ok', t('DIJAWAB', 'ANSWERED')) : r.state === 'seen' ? chip('warn', t('SEDANG DISEMAK', 'BEING CHECKED')) : chip('new', t('DIHANTAR', 'SENT'));
    var due = !wait && !r.answer && r.state !== 'fixed' && r.promised ? (r.promised > nowStr() ? t('Jawapan sebelum ', 'Answered before ') + esc(byText(r.promised)) : t('Belum dijawab. Kami masih menyemak.', 'Not answered yet. We are still checking.')) : '';
    return '<div class="lp-card" data-lr="' + esc(r.id) + '"><div class="lp-h"><span><b>' + esc(tanya ? r.message : r.where + (r.jenis ? ': ' + L.kindName(r.jenis).toLowerCase() : '')) + '</b><small>' +
      (tanya ? t('Soalan', 'Question') : esc(L.no(r.id))) + ' · ' + esc(when(r.at)) + (r.pics ? ' · ' + r.pics + t(' gambar', ' photos') : '') + '</small></span>' + st + '</div>' +
      (tanya ? '' : '<div class="lp-steps">' + STEP.map(function (x, i) { return '<span class="' + (i < n ? 'd' : '') + '">' + t(x[0], x[1]) + '</span>'; }).join('') + '</div><p class="lp-m">' + esc(r.message) + '</p>') +
      (r.answer ? '<div class="lp-ans">' + esc(r.answer) + '</div>' : '') +
      (r.state === 'fixed' ? '<div class="lp-ans">' + t('Sudah dibaiki. Tekan MUAT jika ada, kemudian cuba lagi.', 'Fixed. Tap LOAD IT if it shows, then try again.') + '</div>' : '') +
      (due ? '<small>' + due + '</small>' : '') + '</div>';
  }
  function sig(r) { return r.state + '|' + (r.fixedIn || '') + '|' + (r.answer || ''); }
  function told(r) { return !!r.answer || r.state === 'fixed'; }
  // An answer or a fix that has come since, not opened yet. Older ones (from before this phone had the piece) are not news.
  L.news = function () {
    if (!L.on()) return 0;
    var seen = EA.local.get('ea.laporSeen', {}), from = EA.local.get('ea.laporFrom', '') || '9999';
    return mineAll().filter(function (r) { return told(r) && r.at >= from && seen[r.id] !== sig(r); }).length;
  };
  function markSeen() { var s = {}; mineAll().forEach(function (r) { if (told(r)) s[r.id] = sig(r); }); EA.local.set('ea.laporSeen', Object.assign(EA.local.get('ea.laporSeen', {}), s)); }
  function keep(rs) {
    var u = EA.currentUser() || {}, l = EA.local.get(KEY, []), by = {}; l.forEach(function (x) { by[x.id] = x; });
    if (!EA.local.get('ea.laporFrom', '')) EA.local.set('ea.laporFrom', nowStr());
    rs.forEach(function (r) {
      var x = by[r.id] || { id: r.id, by: u.code, pr: prac() }; if (!by[r.id]) l.push(x);
      ['kind', 'at', 'where', 'message', 'state', 'fixedIn', 'answer', 'jenis', 'pics', 'promised'].forEach(function (k) { if (r[k] !== undefined && !(k === 'promised' && !r[k])) x[k] = r[k]; });
    });
    l.sort(function (a, b) { return a.at < b.at ? 1 : -1; }); EA.local.set(KEY, l.slice(0, 40));
  }
  var asking = false, lastAsk = 0;
  function fetchMine() {
    if (asking || !navigator.onLine || !EA.sendLink || !EA.sendLink()) return Promise.resolve(false);
    asking = true; lastAsk = Date.now();
    var who = (EA.currentUser() || {}).code, md = prac();
    return EA.askFull('myReports', {}).then(function (j) { asking = false; if (!j || !j.ok || !EA.currentUser() || EA.currentUser().code !== who || prac() !== md) return false; keep(j.reports || []); return true; }).catch(function () { asking = false; return false; });
  }
  L.mine = function () {
    view = 'mine';
    function draw(first) {
      var rs = mineAll(), loc = EA.local.get('ea.tanya', []).filter(function (x) { return EA.isWaiting(x.id) && !rs.some(function (r) { return r.id === x.id; }); }).map(function (x) { return { id: x.id, kind: 'tanya', message: x.message, at: x.at, state: '', answer: '' }; });
      rs = loc.concat(rs);
      layer('<h2 id="lp-title">' + t('Soalan & laporan saya', 'My questions & reports') + '</h2>' + (rs.length ? rs.map(card).join('') : '<p class="hint">' + (first && navigator.onLine ? t('Memuat…', 'Loading…') : t('Belum ada laporan.', 'No reports yet.')) + '</p>') +
        '<p class="hint">' + t('App tak boleh dibuka langsung? WhatsApp kumpulan ESTATE BOOK seperti biasa.', 'The app will not open at all? WhatsApp the ESTATE BOOK group as usual.') + '</p>');
      markSeen(); L.tick();
    }
    draw(true);
    fetchMine().then(function (ok) { if (ok && view === 'mine') draw(false); });
  };
  L.newsHtml = function () { return L.news() ? '<button type="button" class="lp-new" id="lp-new">● ' + t('Jawapan untuk laporan anda sudah ada · LIHAT', 'There is an answer to your report · SEE IT') + '</button>' : ''; };

  // ---------- 6 · what waits, by day, each with its reason and one button ----------
  var TAB = { FH_CHIT: ['Chit pagi', 'Morning chit'], FH_MUSTER: ['Pekerja dalam chit', 'Workers on the chit'], FH_PLAN: ['Rancangan', 'Plan'], FH_WORK: ['Kerja', 'Work'], FH_JOBDAY: ['Kerja hari itu', 'The day\'s jobs'], FH_COLLECT: ['Ramp', 'Ramp'], FH_DISPATCH: ['DN lori', 'Lorry DN'],
    FH_DISPATCH_LOT: ['DN, petak', 'DN, lots'], FH_TICKET: ['Tiket kilang', 'Mill ticket'], FH_TICKET_BLOCK: ['Tiket, blok', 'Ticket, blocks'], FH_TICKET_HARV: ['Tiket, penuai', 'Ticket, harvesters'], FH_GRADING: ['Gred', 'Grading'], FH_DAYCLOSE: ['Tutup hari', 'Day close'], FH_ALERT: ['Amaran dan jawapan', 'Alerts and answers'], APP_ERROR: ['Laporan, soalan', 'Reports, questions'] };
  function tabName(k) { var x = TAB[k]; return x ? t(x[0], x[1]) : /^FL_/.test(k) ? t('Servis kenderaan', 'Vehicle service') : String(k).replace(/^FH_|^LIST_/, ''); }
  function other(it, u) { return !!it.row && (!it.row.keyed_by || it.row.keyed_by === u.code) && !/^L-/.test(String(u.code)) && !!it.pr !== !!prac(); }
  // The red "over 24 hours" mark counts what can be sent from here. Practice records outside Latihan (and the other way) are
  // named beside it, not counted in it (Izza, Meliau, 22-23 Dec 2026: "113 menunggu", nothing to press).
  L.pill = function () {
    var u = EA.currentUser() || {}, q = EA.local.get('ea.queue', []), oth = q.filter(function (it) { return other(it, u); }), here = q.filter(function (it) { return !other(it, u); });
    return { n: here.length, oldest: here.reduce(function (a, it) { return a ? Math.min(a, it.savedAt || a) : it.savedAt || 0; }, 0), other: oth.length, otherName: prac() ? t(' rekod sebenar', ' real records') : t(' rekod Latihan', ' practice records'), refused: EA.bantuan.refusedOpen().length };
  };
  function groups() {
    var u = EA.currentUser() || {}, out = {}, fail = EA.lastSendError, stuck = fail && /^(not_allowed|not_your_estate|bad_|unknown_col|no_tab|tab_|no_id|id_clash|wrong_key|locked|login)/.test(fail.e);
    function add(day, k, why, btn, tab, ms, at) { var g = out[day + '|' + k] = out[day + '|' + k] || { day: day, why: why, btn: btn, n: 0, tabs: {}, lines: [] }; g.n++; g.tabs[tab] = (g.tabs[tab] || 0) + 1; g.lines.push(tabName(tab) + ' · ' + (at || (ms ? dm(ms) : ''))); }
    EA.local.get('ea.queue', []).forEach(function (it) {
      if (!it || !it.row) return; var d = String(it.row.date || ''), at = String(it.row.keyed_at || '');
      if (other(it, u)) return add(d, 'oth', prac() ? t('Rekod sebenar. Keluar dari Latihan dahulu: KELUAR LATIHAN, kemudian HANTAR.', 'Real records. Leave practice first: LEAVE PRACTICE, then SEND.') : t('Rekod Latihan (bukan kerja sebenar). Dihantar dari dalam Latihan sahaja: tekan nama anda di atas, MASUK LATIHAN, HANTAR, kemudian KELUAR LATIHAN.', 'Practice records (not real work). They go only from inside practice: tap your name at the top, PRACTICE, SEND, then LEAVE PRACTICE.'), 'lapor', it.tab, it.savedAt, at);
      if (it.row.keyed_by && it.row.keyed_by !== u.code) return add(d, 'u' + it.row.keyed_by, t('Milik ', 'Keyed by ') + it.row.keyed_by + t('. Dihantar bila dia masuk di telefon ini.', '. They go when that person logs in on this phone.'), 'lapor', it.tab, it.savedAt, at);
      if (stuck) return add(d, 'bad', EA.refusalText ? EA.refusalText(fail.e) : fail.e, 'lapor', it.tab, it.savedAt, at);
      add(d, 'mine', !EA.sendLink() ? t('Pautan hantar belum ditetapkan.', 'The sending link is not set.') : !navigator.onLine ? t('Tiada isyarat. Selamat di telefon.', 'No signal. Safe on the phone.') : fail ? (EA.refusalText && /^(slow|busy|office_error|refused)$/.test(fail.e) ? EA.refusalText(fail.e) : t('Hantar kali lepas tidak sampai. Selamat di telefon.', 'The last sending did not get through. Safe on the phone.')) : t('Belum dihantar. Selamat di telefon.', 'Not sent yet. Safe on the phone.'), EA.sendLink() ? 'hantar' : 'lapor', it.tab, it.savedAt, at);
    });
    EA.bantuan.refusedOpen().forEach(function (x) { var k = String(x.error || '').split(':')[0]; add(String(x.date || ''), 'r' + k, t('Ditolak pejabat. ', 'Refused by the office. ') + (k === 'ticketed' ? t('Lori sudah ada tiket. Hubungi kerani.', 'The lorry already has a ticket. Call the clerk.') : EA.refusalText ? EA.refusalText(x.error) : k), 'lapor', x.tab, x.at, x.row && x.row.keyed_at); });
    return Object.keys(out).map(function (k) { return out[k]; }).sort(function (a, b) { return a.day < b.day ? 1 : a.day > b.day ? -1 : 0; });
  }
  L.waits = function (msg) {
    view = 'waits';
    var gs = groups(), day = '';
    var s = layer('<h2 id="lp-title">' + t('Rekod yang menunggu', 'Records waiting') + '</h2>' + (msg ? '<p class="lp-note warn">' + esc(msg) + '</p>' : '') +
      (gs.length ? '<p class="hint">' + t('Rekod selamat di telefon. Jangan isi semula.', 'The records are safe on the phone. Do not key them again.') + '</p>' : '<div class="lp-note ok"><b>' + t('Semua sudah dihantar', 'Everything is sent') + '</b></div>') +
      gs.map(function (g, i) {
        var h = g.day !== day ? '<h3 class="lp-day">' + esc(g.day ? EA.ui.dShort(g.day) : '—') + '</h3>' : ''; day = g.day;
        return h + '<div class="lp-card" data-lw="' + i + '"><b>' + g.n + t(' rekod · ', ' records · ') + esc(Object.keys(g.tabs).map(function (k) { return tabName(k) + ' ' + g.tabs[k]; }).join(', ')) + '</b><p class="lp-m">' + esc(g.why) + '</p>' +
          '<details><summary>' + t('Lihat setiap rekod', 'See each record') + '</summary><ul>' + g.lines.slice(0, 60).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + (g.lines.length > 60 ? '<li>+' + (g.lines.length - 60) + '</li>' : '') + '</ul></details>' +
          '<button type="button" class="btn ' + (g.btn === 'hantar' ? 'btn-main' : 'btn-ghost') + '" data-lb="' + i + '">' + (g.btn === 'hantar' ? 'SEND<small>Hantar</small>' : BTN) + '</button></div>';
      }).join(''));
    s.querySelectorAll('[data-lb]').forEach(function (b) {
      b.onclick = function () {
        var g = gs[Number(b.dataset.lb)];
        if (g.btn !== 'hantar') return L.open({ red: (g.day ? EA.ui.dShort(g.day) + ' · ' : '') + g.n + t(' rekod: ', ' records: ') + g.why });
        b.disabled = true;
        EA.send().then(function (r) { if (view === 'waits') L.waits(r && r.error && r.error !== 'offline' ? '' : r && r.error ? t('Tiada isyarat. Cuba lagi bila ada isyarat.', 'No signal. Try again when there is signal.') : ''); });
      };
    });
  };
  // the mark at the top becomes a button while something waits
  function pillTap(el, can) {
    if (!el) return;
    if (!can) { if (el.dataset.lp) { delete el.dataset.lp; el.removeAttribute('role'); el.removeAttribute('tabindex'); el.classList.remove('lp-tap'); el.onclick = el.onkeydown = null; } return; }
    el.dataset.lp = '1'; el.setAttribute('role', 'button'); el.tabIndex = 0; el.classList.add('lp-tap');
    el.onclick = function () { L.waits(); }; el.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); L.waits(); } };
  }

  // ---------- the shell calls this whenever it draws the top of the page ----------
  L.tick = function () {
    var on = L.on(), pill = document.getElementById('wait-pill'), q = document.getElementById('help-btn');
    if (!on) { stop(); pillTap(pill, false); if (q) q.classList.remove('dot'); if (document.getElementById('lp-back')) shut(); return; }
    start();
    var p = L.pill(); pillTap(pill, p.n + p.other + p.refused > 0);
    if (q) q.classList.toggle('dot', L.news() > 0);
    // A look for an answer only while this phone has an open report or question, at most every 15 minutes.
    var u = EA.currentUser() || {}, far = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    var open = mineAll().some(function (r) { return !told(r) && r.at > far && !EA.isWaiting(r.id); });
    if (u.code && open && Date.now() - lastAsk > 15 * 60000 && navigator.onLine) { lastAsk = Date.now(); setTimeout(function () { fetchMine().then(function (ok) { if (ok && L.on()) document.dispatchEvent(new CustomEvent('ea:sync')); }); }, 8000); }
  };
  var fotoAt = 0;
  document.addEventListener('ea:sync', function () {
    if (!L.on()) return;
    if (view === 'sent' && cur && document.getElementById('lp-back') && !(EA.isSending && EA.isSending())) sentDraw(false);
    // a photo left behind by a cut line goes with the next sending
    if (EA.foto && EA.foto.waiting() && navigator.onLine && !(EA.isSending && EA.isSending()) && !EA.waitingMine() && Date.now() - fotoAt > 60000) { fotoAt = Date.now(); setTimeout(function () { EA.foto.sendAll(); }, 1500); }
  });

  // ---------- Masalah: one report opened (the Owner and Ibu Pejabat) ----------
  L.view = function (id) {
    view = 'view'; cur = id;
    layer('<h2 id="lp-title">' + t('Laporan ', 'Report ') + esc(L.no(id)) + '</h2><p class="hint">' + t('Memuat dari pejabat…', 'Loading from the office…') + '</p>');
    EA.askFull('laporGet', { ref: id }, 45000).then(function (j) {
      if (view !== 'view' || cur !== id) return;
      if (!j || !j.ok) { layer('<h2 id="lp-title">' + t('Laporan ', 'Report ') + esc(L.no(id)) + '</h2><div class="lp-note warn">' + t('Tidak dapat dibuka sekarang. Cuba lagi.', 'It cannot be opened now. Try again.') + '</div>'); return; }
      var r = j.report || {};
      var s = layer('<h2 id="lp-title">' + t('Laporan ', 'Report ') + esc(L.no(id)) + '</h2><p><b>' + esc(L.kindName(r.jenis)) + '</b> · ' + esc(r.where) + ' · ' + esc(r.estate) + '</p>' + (j.red ? '<p class="lp-red">' + esc(j.red) + '</p>' : '') + '<p>' + esc(r.message) + '</p>' +
        '<dl class="lp-facts">' + String(r.facts || '').split(' | ').filter(Boolean).map(function (x) { var i = x.indexOf(': '); return '<dt>' + esc(x.slice(0, i)) + '</dt><dd>' + esc(x.slice(i + 2)) + '</dd>'; }).join('') + '</dl>' +
        '<b class="lp-lab">' + t('Gambar skrin oleh app', 'The app\'s picture of the screen') + '</b><div class="lp-shot big" id="lp-big"></div>' +
        (r.pics ? '<b class="lp-lab">' + t('Gambar dari galeri', 'Photos from the gallery') + ' (' + (j.fotos || []).length + ' / ' + r.pics + ')</b>' : '') +
        (j.fotos || []).map(function (f) { return /^[A-Za-z0-9+\/=]+$/.test(f.data || '') ? '<img class="lp-photo" alt="' + t('Gambar ', 'Photo ') + f.n + '" src="data:image/jpeg;base64,' + f.data + '">' : '<p class="hint">' + t('Gambar ', 'Photo ') + f.n + t(' tidak dapat dibuka.', ' cannot be opened.') + '</p>'; }).join(''));
      var big = s.querySelector('#lp-big'); L.draw(big, j.snap, Math.min(360, s.clientWidth - 48));
      if (big.classList.contains('none')) big.textContent = t('Tiada gambar skrin.', 'No picture of the screen.');
    });
  };
})();
