// E-Book test · Brief_Tambah_Jawapan_Bantuan v1.0, signed by YC Lee 26 Dec 2026 1:23 pm: 11 more answers in the answer book (?).
// Text only: no record, no office part. Made-up names (Rule 8).
const fs = require('fs'), path = require('path'), vm = require('vm');
const check = (name, ok, detail) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); if (!ok) process.exitCode = 1; };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const w = {}; w.window = w; w.document = {}; w.EA = { ui: {}, local: { get: (k, d) => d }, t: a => a, lists: {}, keraniKerja: () => false }; vm.createContext(w);
['lists/jawapan.js', 'core/bantuan.js'].forEach(f => vm.runInContext(read(f), w));
const L = w.EA.lists.jawapan, by = {}; L.forEach(a => { by[a.id] = a; });
const OLD = ['hantar', 'muat', 'tiadaisyarat', 'ditutup', 'tiadachit', 'stafkerja', 'tandankosong', 'trailer', 'buahgugur', 'buahguguelewat', 'jumlahkertas', 'luarchit', 'tutuphari', 'traktor', 'estetlain', 'latihan', 'pin'];
const NEW = { pekerjabaru: ['pekerja baru', 'daftar pekerja', 'orang baru'], dnsalah: ['dn salah', 'nota hantar', 'dn tersilap'], tiketsalah: ['tiket salah', 'tiket double', 'ticket'], gred: ['reject', 'gred', 'mentah'],
  siapaisi: ['siapa', 'siapa isi', 'tugas'], stafcuti: ['cuti', 'staf cuti', 'leave'], telefonbaru: ['tukar telefon', 'telefon baru', 'tukar henset'], namasalah: ['ejaan', 'nama salah', 'jantina'],
  berhenti: ['berhenti', 'lari', 'resign'], hujan: ['hujan', 'rain', 'tolok'], belumramp: ['ramp', 'buah belum ke ramp', 'tinggal di ladang'] };
check('the 17 old answers are all there', OLD.every(i => by[i]), OLD.filter(i => !by[i]).join(', '));
check('the 11 new answers are there, no id twice', Object.keys(NEW).every(i => by[i]) && new Set(L.map(a => a.id)).size === L.length, L.length + ' answers');
check('no answer has more than 5 steps; every line in Bahasa and English', L.every(a => a.steps.length >= 1 && a.steps.length <= 5 && a.q.length === 2 && a.steps.every(s => s.length === 2 && s[0] && s[1])));
const miss = []; Object.keys(NEW).forEach(id => NEW[id].forEach(q => { const f = (w.EA.bantuan.search(L, q)[0] || {}).id; if (f !== id) miss.push(q + '→' + f); }));
check('each new answer comes first for 3 everyday words', !miss.length, miss.join(', '));
const see = role => w.EA.bantuan.answers({ role }, 'SSGT').map(a => a.id), N = Object.keys(NEW), got = r => N.filter(i => see(r).indexOf(i) >= 0).sort().join(' ');
check('Staff sees only his', got('Staff') === ['pekerjabaru', 'dnsalah', 'siapaisi', 'stafcuti', 'telefonbaru', 'hujan', 'belumramp'].sort().join(' '), got('Staff'));
check('Clerk sees only hers', got('Clerk') === ['pekerjabaru', 'dnsalah', 'tiketsalah', 'gred', 'siapaisi', 'telefonbaru', 'namasalah', 'berhenti'].sort().join(' '), got('Clerk'));
check('Manager sees only his', got('Manager') === ['siapaisi', 'stafcuti', 'telefonbaru', 'berhenti', 'belumramp'].sort().join(' '), got('Manager'));
// every button an answer names is on that screen
[['core/workers.js', '+ Baru'], ['core/workers.js', 'Betulkan nama / jantina'], ['core/workers.js', '<small>Berhenti</small>'], ['core/workers.js', '<small>Lari</small>'], ['core/workers.js', 'Perubahan'], ['core/workers.js', 'menunggu lulus'],
  ['rooms/field/collect.js', 'CORRECT DN<small>Betulkan</small>'], ['rooms/field/ticket.js', 'GRADE<small>Isi gred</small>'], ['rooms/field/ticket.js', 'Gred kilang'], ['rooms/field/ticket.js', 'CORRECT<small>Betulkan</small>'],
  ['rooms/field/muster.js', 'Rancang hari lain'], ['rooms/field/muster.js', 'Rancangan esok &amp; hari cuti'], ['rooms/field/muster.js', 'PLAN_AHEAD = 5'], ['rooms/field/muster.js', 'PLAN_OPEN_WORKDAYS = 5'], ['rooms/field/muster.js', 'TIADA HUJAN'],
  ['rooms/field/dayclose.js', 'SEMUA KE RAMP'], ['rooms/field/dayclose.js', 'TINGGAL DI LADANG'], ['core/home.js', 'Tetapan telefon'], ['core/home.js', 'TIKET KILANG'], ['core/bantuan.js', 'Laporkan masalah']
].forEach(x => check('on the screen: ' + x[1] + ' (' + x[0] + ')', read(x[0]).indexOf(x[1]) >= 0));
