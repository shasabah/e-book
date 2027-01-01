/**
 * E-Book (Estate Book) — foundation Google script.
 * Put this on the TEST COPY of the sheet first. Never on the DMS sheet.
 *
 * What it does:
 *  - login: checks a 6-digit key, returns who the person is.
 *  - save:  checks the key again, then writes ONE entry into its tab.
 *  - Writes one entry at a time (a lock), so two phones never overwrite each other.
 *  - The same entry sent twice is only written once (checked by id).
 *  - Nothing is ever deleted. Rows are plain values, never formulas.
 *
 * Deploy as a Web app: Execute as "Me", Who has access "Anyone".
 * When you change this script later: Deploy > Manage deployments > edit the
 * SAME deployment > New version. Never make a new deployment link.
 */

// Oldest app version still accepted. Raise it 30 days after a release.
var MIN_APP_VERSION = 1;
// The harvesting job code (company job code list, 19 Oct 2026). Older rows used HV01.
var HARVEST_CODE = 'HA';

// The test sheet this script writes into (E-Book TEST sheet).
// At the pilot, this changes to the live sheet's ID.
var SHEET_ID = '1N79YKsFE3CLvR6Z_lcy7clagEydOXhKKeTHI4sA3VWs';
// Opened once per request (opening the sheet is the slowest step).
var BOOK_ = null;
// v1.18: from the Sugut trial (21 Oct 2026) the office writes into the clean E-Book LIVE sheet, made by
// setupLiveSheet() and kept in the script settings. SHEET_ID above stays the test sheet, kept as it is.
function liveSheetId_() { try { return PropertiesService.getScriptProperties().getProperty('SHEET_ID') || SHEET_ID; } catch (e) { return SHEET_ID; } }
// v1.24 Mod Latihan: a practice user (code L-) writes and reads only the practice book (the TEST sheet).
// The people list (USERS, USERS_LOG) always stays in the real book.
var PRACTICE_ = false, UBOOK_ = null;
function isPracticeCode_(code) { return /^L-/.test(String(code)); }
// v1.90 Latihan satu login (Yu Chen, 24 Nov 2026): a real person may practise with his own login. The phone then
// sends latihan:1 with every request (not "practice": userAdd already uses that word for making an L- login), and that request reads and writes only the practice book, like an L- login.
function isPractice_(user) { return PRACTICE_ || isPracticeCode_(user && user.user_code); }
function book_() { return BOOK_ || (BOOK_ = SpreadsheetApp.openById(PRACTICE_ ? SHEET_ID : liveSheetId_())); }
function usersBook_() { if (!PRACTICE_) return book_(); return UBOOK_ || (UBOOK_ = SpreadsheetApp.openById(liveSheetId_())); }
// Records dated before the trial began are practice from the phones: they are answered "done" so the
// phone stops sending them, but never written into the clean sheet.
function liveFrom_() { try { return PropertiesService.getScriptProperties().getProperty('LIVE_FROM') || ''; } catch (e) { return ''; } }
function beforeLive_(user, row, tab) {
  var lf = liveFrom_();
  if (!(lf && row && String(row.date) < lf && !isTestCode_(user.user_code) && !isPractice_(user))) return false;
  // v1.27.1: mill tickets and grading of the trial's own month are real (the clerk keys a ticket of a lorry
  // that went before the trial day, e.g. 20 Oct). Only older practice records are skipped.
  if (TICKET_TABS.indexOf(String(tab)) >= 0 && String(row.date) >= lf.slice(0, 7) + '-01') return false;
  return true;
}

var USERS_TAB = 'USERS';
var USER_COLS = ['user_code', 'name', 'role', 'estates', 'key_hash', 'status', 'added_at', 'phones', 'position', 'move_estates', 'move_date', 'phone_names'];
// v1.15: job titles as on the organisation chart (for reading only; the role is the app access).
var POSITIONS = ['Trainee Field Staff', 'Field Staff', 'Senior Staff', 'Estate Clerk', 'Assistant Manager', 'Senior Assistant Manager', 'Mandor', 'Storekeeper', 'Account & Finance Executive', 'Operation Clerk', 'Fleet & Procurement Officer', 'AGM', 'GM'];   // v1.55.1: Operation Clerk (HQ) for Wawa
var ROLES = ['Owner', 'HQ', 'Staff', 'Clerk', 'Mandor', 'Store', 'Worker', 'Manager'];
// ESTATES is every code the office still accepts, so an old login or an old record that carries TKRS keeps
// reading. ESTATES_LIVE is the estates that still stand: that is the list a new login is made from, and the
// one that decides whether a login covers "ALL". v1.68 (Yu Chen, 16 Nov 2026): Tekara is a piece of the
// Paitan group, not an estate of its own.
var ESTATES = ['SDK', 'MELU', 'SSGT', 'PTAN', 'TKRS', 'KWNN'];
var ESTATES_RETIRED = ['TKRS'];
var ESTATES_LIVE = ESTATES.filter(function (e) { return ESTATES_RETIRED.indexOf(e) < 0; });
var ESTATE_COMPANY = { SDK: 'SPLT', MELU: 'SPLT', SSGT: 'SPLT', PTAN: 'SPLT', TKRS: 'PJSB', KWNN: 'PJSB' };   // v1.68: TKRS is a PJSB piece of the Paitan group, kept here only for old lines that carry the code
var STANDARD_COLS = ['id', 'date', 'company', 'estate', 'keyed_by', 'keyed_at', 'phone', 'status', 'replaces'];
var STATUSES = ['active', 'corrected', 'removed', 'disposed'];

// Each room's tab and its own columns (after the standard ones).
var ROOM_TABS = {
  // v1.113 Jentera peringkat 1 (Handoff_Jentera_Peringkat_1, Brief_Jentera_2 signed 27 Nov 2026): machine = the reg no of the
  // machine a driver is on (two tractors on the same block and lots are two jobs, told apart by this).
  // 1.130 Pekerja estet lain (Brief_Pekerja_Estet_Lain 1.0, signed by YC Lee 15 Dec 2026 11:34 am): home_estate = the estate a
  // helper belongs to (his own code is kept); blank for the estate's own workers.
  FH_MUSTER: ['chit', 'block', 'lots', 'mandor', 'worker_id', 'task_code', 'muster', 'confirmed_by', 'confirmed_at', 'note', 'machine', 'home_estate'],
  FH_CHIT:   ['chit', 'rain_mm', 'rain_time', 'working', 'not_working', 'grand_total', 'confirmed_by', 'confirmed_at', 'note'],
  // v1.40 E · Rancang & sahkan: the plan of a leave day, one row per person, like FH_MUSTER. Kept apart so a plan
  // never counts for pay, attendance, rounds or "lari"; the confirmed chit (FH_MUSTER / FH_CHIT) is the record.
  FH_PLAN:   ['chit', 'block', 'lots', 'mandor', 'worker_id', 'task_code', 'muster', 'confirmed_by', 'confirmed_at', 'note', 'machine', 'home_estate'],
  // v1.41 F · Kerja seorang-seorang: a person's own manuring bags (on his first lot line), and for operators the machine
  // and its hour meter at start and end of the day.
  // v1.113 Jentera: work = the kind of work, finer than the job code (road, drain, ffb, fert…; old rows have none, Rule 4);
  // trips = lorry trips (fruit: counted from the day's delivery notes; road stone: keyed); meter_dead Y = the hours came from
  // the driver's book; meter_old_end / meter_new_start = a meter replaced that day; broke = what broke on the machine today.
  FH_WORK:   ['chit', 'worker_id', 'task_code', 'block', 'lot', 'qty', 'unit', 'bunches', 'confirmed_by', 'confirmed_at', 'note', 'bags', 'machine', 'meter_start', 'meter_end', 'hours',
              'work', 'trips', 'meter_dead', 'meter_old_end', 'meter_new_start', 'broke', 'home_estate'],
  // v1.60: 'note' was missing here, so every note written to a job day (the Data lama imports, the
  // 29 Oct correction) was quietly dropped. The sheet grows the column by itself at the next write.
  FH_JOBDAY: ['chit', 'task_code', 'block', 'lots', 'workers', 'qty', 'unit', 'bunches', 'plan_ha', 'job_status', 'reason', 'flags', 'confirmed_by', 'confirmed_at', 'progress', 'bags', 'target', 'dose', 'note', 'machine'],
  // v1.113 Jentera peringkat 1: the machine day (MCD), one row per machine per morning chit, written with the chit.
  // state W bekerja · S simpanan (stand by, fit, not needed) · B rosak (why: Enjin, Hidraulik…) · N tiada pemandu.
  // worker_id = the driver (W), or the stand-by machine's driver (S, with driver_do other / absent). work = the main kind
  // of work; loader Y/N for a tractor carrying fruit. A correction is a new row replacing the old one (Rule 4).
  FH_MACHDAY: ['chit', 'reg_no', 'kind', 'state', 'worker_id', 'work', 'task_code', 'block', 'loader', 'why', 'driver_do', 'note'],
  FH_COLLECT: ['block', 'lot', 'bunches', 'cleared', 'tractor', 'loader', 'note'],
  FH_DISPATCH: ['bunches', 'lorry', 'mill', 'ramp_cleared', 'note', 'block', 'trip', 'dn_no', 'driver'],
  // The lots ticked on a delivery note: one row per harvester line on the lorry (v19).
  FH_DISPATCH_LOT: ['trip', 'dn_no', 'block', 'lot', 'work_id', 'date_cut', 'worker_id', 'bunches'],
  FH_TICKET: ['ticket_no', 'trip', 'mill', 'do_no', 'lorry', 'driver', 'time', 'first_kg', 'second_kg', 'deduct_kg', 'nett_kg', 'nett_mt',
              'bunches', 'abw_kg', 'note', 'lorry_bunches', 'mill_bunches', 'rej_ur', 'rej_emp', 'rej_rott', 'rej_mt'],
  // The mill's grading sheet, one row per ticket, keyed by the estate clerk (v16).
  FH_GRADING: ['ticket_no', 'sample', 'mill_bunches', 'g_ur', 'g_udr', 'g_or', 'g_r', 'g_eb', 'g_rt', 'g_ls', 'g_pd', 'g_pf', 'g_ds', 'g_dt', 'g_dr',
               'rej_ur', 'rej_eb', 'rej_rt', 'loose_kg', 'penalty_pct', 'grade_flag'],
  FH_TICKET_BLOCK: ['ticket_no', 'block', 'bunches', 'mt'],
  // source: 'dn' = lots from the delivery note; 'ticket' (or empty, before v19) = lots ticked on the ticket.
  FH_TICKET_HARV: ['ticket_no', 'work_id', 'date_cut', 'block', 'lot', 'worker_id', 'bunches', 'abw_kg', 'mt', 'source'],
  // 1.157 Kawananan: hari penuai (Brief_Kawananan_Hari_Penuai v1.0, signed 29 Dec 2026): the day marks of the estate's bunches
  // book, loaded by the office as a record. kind M = one harvester's mark (A absent, RD rest, PR pruning, LD loading, L leave,
  // S sick, OT other); kind D = the day's counts over every name in the book, and its lines not loaded yet (held), by reason.
  // Not an FH_ tab: nobody keys it, and it asks no chit, muster, day close or pay.
  REC_HARVDAY: ['kind', 'worker_id', 'mark', 'phase', 'total', 'ha', 'a', 'rd', 'pr', 'ld', 'l', 's', 'ot', 'nm', 'held', 'held_bunches', 'held_why', 'note'],
  FH_ALERT: ['chit', 'kind', 'block', 'lot', 'detail', 'staff_note', 'direction', 'direction_by', 'ref', 'due'],   // v1.57 due: the promised time of an answer (kind "answer")
  // v1.94 Membaja (Brief_Membaja_Rupa_Baru, signed 24 Nov 2026): fertiliser, one row a lot. kind "bawa" (taken from the store,
  // on the chit), "guna" (used on the lot, with done Y/N and the reason when short, over or not finished), "pulang"
  // (bags back to the store, lot blank, with the reason when not). Field records only: the store keeps no count here.
  FH_MATERIAL: ['chit', 'kind', 'task_code', 'block', 'lot', 'material', 'dose', 'bag_kg', 'bags', 'done', 'reason', 'note'],
  // Shared list: people (owned by HR). Name, job, worker code, gender and gang only; never IC,
  // passport, date of birth, bank or pay (Rule 8). Written only by the Owner or HQ (v1.1).
  LIST_PEOPLE: ['worker_id', 'name', 'job', 'gang', 'sex', 'mandor', 'active'],
  // v1.25 Pekerja masuk & keluar: one line per change, never deleted. kind: new, resigned, absconded
  // (waiting for the Pengurus), approved / not_absconded (the Pengurus's answer), back (a mistake undone).
  // day: start date, last working day or last day seen.
  WORKER_LOG: ['worker_id', 'name', 'kind', 'day', 'note', 'answered_by', 'answered_at', 'old_name', 'old_sex', 'new_sex', 'ref'],
  // v1.26 Rekod: the crop budget per estate and month (month = yyyy-mm). Kept only in the office sheet.
  LIST_BUDGET: ['month', 'budget_mt', 'abw_kg', 'work_days', 'note'],
  // v1.47 Rancangan vs sebenar (Brief "Rancangan & Prestasi" §3, §12 step 3): the year's field maintenance programme,
  // one line per job, block and month (month = yyyy-mm), from the approved budget (values only, never formulas).
  // Kept only in the office sheet. round: R1, R2… or the fertiliser for manuring; ha: the block's hectares; dose: kg per
  // palm (manuring). A revision is a new line that replaces the old one (nothing deleted). Loaded by seedProgramme2026.
  LIST_PROGRAMME: ['year', 'task_code', 'block', 'month', 'round', 'ha', 'dose', 'note'],
  // v1.49 (Yu Chen, 3 Nov 2026): the starting point of each lot for jobs that were keyed by block only before 21 Oct:
  // one line per lot and job, with the date the lot was last done (CPS) or the round it has reached (MAN R4).
  // Marked by Ferezelly on the printed block maps at the 5 Nov meeting, loaded once by seedLotStart. After that the
  // daily keying by lot keeps it up to date; a later line for the same lot and job replaces the earlier one.
  LIST_LOTSTART: ['task_code', 'block', 'lot', 'done_on', 'round', 'note'],
  // v1.41 the piece-rate list, keyed by HQ in the office sheet only (never in the app's code or on GitHub).
  // One line per job code, pay unit and band (e.g. manuring under / over 2 kg per palm), from a date; a new rate
  // is a new line with a later from_date (nothing deleted). target_day = the day's target per person.
  LIST_RATES: ['task_code', 'pay_unit', 'band', 'rate_rm', 'target_day', 'from_date', 'approved_by', 'note'],
  // v1.29 shared list: mills and collecting centres per estate (kind: mill or cc). Added only when a request
  // is approved (MILL_LOG), or by seedMills once. active N = no longer used (never deleted).
  LIST_MILLS: ['name', 'kind', 'location', 'note', 'active'],
  // v1.55 shared Foundation list (Brief_Jentera.md, 11 Nov 2026): the estates' vehicles and machines, one line per
  // unit. Keyed by HQ or the Owner; Liew (parts and contractors) only looks. on_chit Y = it shows on the morning
  // chit's JENTERA card (tractors, backhoe, excavator, lorry); pickups and cars are N. owner_co is the company that
  // owns the unit, which is not always the company of the estate it works at. status disposed = sold or written off
  // (never deleted). Loaded once by seedMachines from "List of vehicles & machineries 28.05.2026.xlsx".
  LIST_MACHINES: ['reg_no', 'kind', 'model', 'year', 'home_estate', 'owner_co', 'on_chit', 'note', 'serves',   // v1.111 serves: estates a lorry serves (Brief_Lori_Meliau)
    // Senarai jentera (Brief_Senarai_Jentera v1.0, signed 25 Dec 2026): one line says where the machine is on any day. Lent or given for
    // a period: now_estate from now_from (to now_to). Moved for good: home_estate from home_from (home_prev before it). off_from: written off.
    'now_estate', 'now_from', 'now_to', 'home_prev', 'home_from', 'off_from', 'was_reg'],
  // v1.29 one line per step of a new mill request. kind: request, checked, approved, rejected; ref = the request line.
  MILL_LOG: ['ref', 'name', 'mill_kind', 'location', 'kind', 'note'],
  // v1.43 TUTUP HARI (room DCL, Brief "Rancangan & Prestasi" §4–5): one row per day close. kind: close (the staff
  // closed the day) or reopen (written by the office when the clerk asks for a chit fix, so the 3-day correction can
  // be keyed; the staff closes the day again after). checks: the six checks as passed/explained (text). Rain is a
  // reason, never a reading: rain_when night/morning/work, rain_reason LEWAT/HENTI/GERIMIS/BASAH, rain_lost ¼–1 day,
  // rain_jobs the job codes it excuses. The day summary numbers are kept so the WhatsApp text can be made again.
  FH_DAYCLOSE: ['chit', 'kind', 'closed_by', 'closed_at', 'checks', 'rain_when', 'rain_reason', 'rain_lost', 'rain_jobs',
                'workers', 'present', 'bunches', 'jobs_done', 'jobs_planned', 'lorries', 'note',
                // v1.61 (Yu Chen, 15 Nov 2026): the day's own rain gauge reading — mm, and the periods it fell in (06-12, 12-18).
                'rain_mm', 'rain_time'],
  // 1.144 Servis kenderaan, Part A (Brief_Servis_Kenderaan v1.0, signed by YC Lee 25 Dec 2026 11:27 am). The Fleet room's own
  // tabs (FL_): the service plan of each machine (LIST_SVC, loaded once by the office), a service done (FL_SVC, code SVC),
  // Liew's answer to it (FL_SVCCHK: ok / back), the weekly meter (FL_METER) and a change of status (FL_STATUS: W working,
  // S standby, B breakdown, N no driver). Nothing is deleted: a service sent back is keyed again as a new row.
  LIST_SVC:  ['reg_no', 'kind', 'model', 'unit', 'iv_meter', 'iv_months', 'major_every', 'since_major', 'last_date', 'last_meter', 'meter_ok', 'items_minor', 'items_major', 'driver'],
  FL_SVC:    ['reg_no', 'type', 'meter', 'meter_bad', 'items', 'done_by', 'photos', 'note'],
  FL_SVCCHK: ['svc_id', 'reg_no', 'result', 'note'],
  FL_METER:  ['reg_no', 'meter'],
  FL_STATUS: ['reg_no', 'state', 'why', 'photos', 'note'],
  // Part A, second half: the auditor's own mark on a service (ok / issue; the newest stands). The service itself never changes.
  FL_AUDIT:  ['svc_id', 'reg_no', 'result', 'note'],
  // Senarai jentera (Brief_Senarai_Jentera v1.0): a change asked for (step ask) and its answer (ok / no, ref = the ask), a service
  // rule corrected (rule), a temporary number replaced by the real plate (plate). change: new, S lent, B for a period, T for good,
  // R back home, off written off. Only the office writes it (machAsk, machAnswer, machRule, machPlate).
  FL_MACH:   ['ref', 'step', 'change', 'reg_no', 'from_estate', 'to_estate', 'd_from', 'd_to', 'kind', 'model', 'owner_co', 'meter', 'reason', 'note'],
  // Peringkat baik pulih (Brief_Peringkat_Baik_Pulih v1.0, signed by YC Lee 31 Dec 2026 11:21 am): one row per step of a repair, keyed by
  // Liew. bd = which breakdown (its FL_STATUS id, or its first day where the chit says it); step = RP_NEXT_ below; ready = the
  // promised date, may be empty. A wrong tap is taken back with a new row (undo_of). Broken and back to work are never kept here.
  FL_REPAIR: ['bd', 'reg_no', 'step', 'note', 'ready', 'undo_of'],
  // 1.146: one row per picture kept (the picture itself is a file in the owner's Drive folder; see fotoSave_).
  FL_FOTO:   ['ref_id', 'reg_no', 'n', 'kind', 'file_id', 'bytes'],
  // 1.147 Borang penyelenggaraan (Brief_Borang_Penyelenggaraan v1.0, signed 25 Dec 2026): the maintenance forms are filled from
  // FH_WORK; only the checks are kept here, one row a check, newest stands. form = the job code. kind tick (date = the work day,
  // result same / diff / none), checked (the clerk's DISEMAK for the month), approved (the manager's LULUS).
  FH_FORMCHECK: ['month', 'form', 'kind', 'result', 'note'],
  // 1.152 Mesyuarat mingguan, Part A (Brief_Mesyuarat_Mingguan v1.0, signed 25 Dec 2026; Brief_Mesyuarat_Mingguan_Tambahan_Prestasi
  // v1.0, signed 28 Dec 2026). One row per thing said or done about a week's meeting; week = the Monday of the week the
  // meeting covers. kind: agenda (an own agenda item), arahan (the Owner's direction), start, promise (an earlier action
  // answered done / late), act (an action: ref = what it answers, text, who, due; result none + note = no action, why),
  // none (a role has no issue), safe, stock, target, end (minutes saved), confirm, back (sent back, note), done (the named
  // person closes an action with its proof: result foto / rekod / lihat), komen (Latihan). Nothing is deleted.
  FH_MEET: ['week', 'kind', 'ref', 'text', 'who', 'due', 'result', 'note'],
  // Errors on phones, so the builder can see what went wrong without asking for screenshots.
  APP_ERROR: ['where', 'message', 'stack', 'version', 'agent'],
  // 1.128 (Brief_Senarai_Susun_Semula, signed 13 Dec 2026): what the Owner did with each problem, one line per step,
  // never deleted. ref = the problem's id (APP_ERROR id, or R<row> for a refused save); state seen or fixed; version =
  // the release that fixed it. The newest line for a ref is its state now.
  PROBLEM_LOG: ['ref', 'state', 'version', 'answer']   // 1.135 answer: the reply to a typed question (Bantuan, state "answered")
};

// ---------------- v1.43 TUTUP HARI: the day lock ----------------
// Once the staff has closed a day, the office refuses new chit, work, collection and lorry rows for that estate and
// date (error day_closed). The day opens again only through MINTA BETULKAN CHIT (C / C2, within FIX_DAYS): while a
// fix ask for that date stands, rows for that date are accepted, and a fix is a new line pointing at the old one.
// The Owner and HQ are never locked out (office corrections are logged as such). Tickets, grading, alerts and the
// day-close rows themselves are never locked. Days before the TUTUP HARI start date are never locked either.
var DAY_LOCK_TABS = ['FH_MUSTER', 'FH_CHIT', 'FH_PLAN', 'FH_WORK', 'FH_JOBDAY', 'FH_COLLECT', 'FH_DISPATCH', 'FH_DISPATCH_LOT', 'FH_MACHDAY'];
var DAYCLOSE_FROM_DEFAULT = '2026-11-09';   // v1.47 (Yu Chen, 29 Oct): real trial from the week after the 6 Nov meeting (was 4 Nov)
function dayCloseFrom_() { try { return PropertiesService.getScriptProperties().getProperty('DAYCLOSE_FROM') || DAYCLOSE_FROM_DEFAULT; } catch (e) { return DAYCLOSE_FROM_DEFAULT; } }
var CLOSED_MEMO_ = null;
// The standing close per date: the newest close or reopen row wins. Returns { 'yyyy-mm-dd': { closed: true/false, by, at, id } }.
function dayCloses_(estate) {
  if (CLOSED_MEMO_ && CLOSED_MEMO_[estate]) return CLOSED_MEMO_[estate];
  var out = {};
  standingRows_('FH_DAYCLOSE', estate).forEach(function (r) {
    var d = String(r.date), prev = out[d];
    var at = String(r.closed_at || r.keyed_at);
    if (prev && prev.at > at) return;
    out[d] = { closed: r.kind !== 'reopen', by: String(r.closed_by || r.keyed_by), at: at, id: r.id, kind: String(r.kind || 'close'), rain: String(r.rain_reason || '') };
  });
  // A fix ask (C · Betulkan chit) that still stands opens the day for FIX_DAYS, even without a reopen row.
  var fixOpen = {};
  standingRows_('FH_ALERT', estate).forEach(function (a) { if (a.kind === 'fixask' && String(a.date) >= fixFrom_()) fixOpen[String(a.date)] = true; });
  Object.keys(out).forEach(function (d) { if (fixOpen[d]) out[d].fixOpen = true; });
  CLOSED_MEMO_ = CLOSED_MEMO_ || {};
  return (CLOSED_MEMO_[estate] = out);
}
function dayLocked_(user, tab, row) {
  if (DAY_LOCK_TABS.indexOf(String(tab)) < 0) return false;
  if (user.role === 'Owner' || user.role === 'HQ') return false;
  if (lfLateOk_(user, tab, row)) return false;
  var d = String(row.date);
  if (d < dayCloseFrom_()) return false;
  var c = dayCloses_(String(row.estate))[d];
  return !!(c && c.closed && !c.fixOpen);
}
// 1.125 (Brief_Jadual_Kerja_Meliau_Tambahan_2, Yu Chen 12 Dec 2026): where the clerk keys the work ("Kerani isi Kerja"; in
// Latihan, KERANI_KERJA_LATIHAN), loose fruit's bags and kg may come up to 3 days after the day, when the mandor has
// weighed. A new loose-fruit work line (never a replacement) is taken for a closed day: from the Kerani up to 3 days
// back, and after that only from the staff or manager, whose keying is the approval (Tuan Ramnah's responsibility).
var LF_LATE_DAYS = 3;
function lfLateOk_(user, tab, row) {
  if (String(tab) !== 'FH_WORK' || String(row.task_code) !== 'LF' || row.replaces) return false;
  var est = String(row.estate), on = (switches_().keraniKerja || []).indexOf(est) >= 0 || (isPractice_(user) && KERANI_KERJA_LATIHAN.indexOf(est) >= 0);
  if (!on) return false;
  if (user.role === 'Staff' || user.role === 'Manager') return true;
  return user.role === 'Clerk' && String(row.date) >= daysAgo_(LF_LATE_DAYS);
}
// 1.125: the days whose loose fruit is still not keyed more than LF_LATE_DAYS days after the day: a worker on the chit for
// loose fruit (present) with no work line at all, on a day whose work is keyed. One entry a day: { date, n }.
function lfOverdue_(est) {
  var cut = daysAgo_(LF_LATE_DAYS), out = [];
  (chitsRead_(est).chits || []).forEach(function (c) {
    if (c.held || c.date >= cut || !c.work.length) return;
    var has = {}; c.work.forEach(function (l) { has[l.worker_id] = 1; });
    var n = 0, seen = {};
    c.rows.forEach(function (r) { if (r.muster === 'H' && r.task_code === 'LF' && !has[r.worker_id] && !seen[r.worker_id]) { seen[r.worker_id] = 1; n++; } });
    if (n) out.push({ date: c.date, n: n });
  });
  return out;
}
// A day-close row: only kind close or reopen; a close needs a chit for that day (the staff cannot close a day that
// was never started); closing a day already closed is refused unless the row replaces the old close (a correction).
// The office does not repeat the phone's six checks (it would need every tab again); it records what the phone found.
function dayCloseCheck_(user, tab, row) {
  if (String(tab) !== 'FH_DAYCLOSE') return '';
  var kind = String(row.kind || 'close');
  if (kind !== 'close' && kind !== 'reopen') return 'bad_kind';
  if (kind === 'reopen' && user.role !== 'Owner' && user.role !== 'HQ') return 'not_allowed';
  var d = String(row.date), est = String(row.estate);
  if (kind === 'close') {
    var hasChit = standingRows_('FH_CHIT', est).some(function (c) { return String(c.date) === d; });
    if (!hasChit) return 'no_chit';
    var c = dayCloses_(est)[d];
    if (c && c.closed && !c.fixOpen && !row.replaces) return 'already_closed';
    if (!row.closed_by) row.closed_by = user.user_code;
    if (!row.closed_at) row.closed_at = String(row.keyed_at || '');
  }
  return '';
}
// The office writes a reopen row when the clerk asks for a chit fix on a closed day, so Rekod shows the day as
// "dibuka semula" and the staff's TUTUP HARI button comes back for it.
function reopenDay_(user, est, date, chit, why) {
  CLOSED_MEMO_ = null;   // the day locks are read fresh in every call
  var c = dayCloses_(est)[date];
  if (!c || !c.closed) return;
  var ss = book_(), sh = roomTab_(ss, 'FH_DAYCLOSE');
  if (!sh) return;
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var row = { id: 'DC-' + est + '-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6), date: date, company: ESTATE_COMPANY[est] || '', estate: est,
    keyed_by: user.user_code, keyed_at: now, phone: 'OFFICE', status: 'active', replaces: '', received_at: now,
    chit: chit, kind: 'reopen', closed_by: user.user_code, closed_at: now, checks: '', rain_when: '', rain_reason: '', rain_lost: '', rain_jobs: '',
    workers: '', present: '', bunches: '', jobs_done: '', jobs_planned: '', lorries: '', note: 'Dibuka semula: ' + String(why || '').slice(0, 150) };
  sh.appendRow(head.map(function (k) { return plain(row[k] === undefined ? '' : row[k]); }));
  CLOSED_MEMO_ = null;
}

// ---------------- requests ----------------

function doGet() {
  return reply({ ok: true, app: 'E-Book', min_version: MIN_APP_VERSION });
}

// v1.19: any error inside comes back as a clear answer the phone can read (never Google's error page).
function doPost(e) {
  try { return doPost_(e); }
  catch (err) {
    try { console.error('doPost: ' + err + ' ' + (err && err.stack)); } catch (e2) {}
    return reply({ ok: false, error: 'office_error' });
  }
}
function doPost_(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false, error: 'bad_request' }); }
  if (!req || (Number(req.version) || 0) < MIN_APP_VERSION) return reply({ ok: false, error: 'old_version' });

  // Too many wrong PINs in a short time (someone guessing): that phone waits 15 minutes (v1.9).
  // Counted per phone code, so one phone guessing cannot lock out Ria and Ferezelly; the whole
  // office stops only after very many wrong PINs from everywhere.
  var cache = CacheService.getScriptCache();
  var pk = 'badkeys:' + String(req.phone || 'none').replace(/[^A-Z0-9-]/gi, '').slice(0, 12);
  var bad = Number(cache.get(pk) || 0), badAll = Number(cache.get('badkeys') || 0);
  if (bad >= 20 || badAll >= 300) return reply({ ok: false, error: 'locked' });
  if (PRACTICE_) { PRACTICE_ = false; BOOK_ = null; }
  var user = findUser(req.key);
  if (user && (isPracticeCode_(user.user_code) || (Number(req.latihan) === 1 && req.action !== 'login'))) { PRACTICE_ = true; BOOK_ = null; }
  if (!user) { cache.put(pk, String(bad + 1), 900); cache.put('badkeys', String(badAll + 1), 900); return reply({ ok: false, error: 'wrong_key' }); }
  // v1.91 LATIH SEBAGAI (Yu Chen, 24 Nov 2026: "i wan wawa to know staff and also clerk work. so she can help me to guide
  // new person"): in Latihan only, the Owner or HQ may practise as Staf bertugas, Kerani or Pengurus. Only for that
  // request, and only in the practice book; the real login keeps its own position.
  // v1.108 (Yu Chen, 26 Nov 2026: the Meliau assistant and clerk practise each other's job before the structure is set):
  // every real login may take the position in Latihan, still only for that call and only in the practice book.
  if (PRACTICE_ && !isPracticeCode_(user.user_code) && /^(Staff|Clerk|Manager)$/.test(String(req.latihanRole || ''))) {
    user = Object.assign({}, user, { role: String(req.latihanRole), realRole: String(user.role) });
  }

  if (req.action === 'login') {
    // v1.14: a real person may log in only on a phone code that is theirs (made with the PIN).
    var pc = phoneCheck_(user, req.phone);
    if (pc) { logRefused_(user, req, 'login', '', pc, ''); return reply({ ok: false, error: pc, phone: String(req.phone || '') }); }
    noteSeen_(user, req);
    return reply({ ok: true, user: { code: user.user_code, name: user.name, role: user.role, estates: user.estates, practice: PRACTICE_ }, sw: switches_() });
  }
  noteSeen_(user, req);
  countUse_(user, req);
  if (req.action === 'switches') return reply({ ok: true, sw: switches_() });
  if (READS_[req.action]) return readCached_(user, req);
  var out = doWrite_(user, req);
  newGen_();          // something may have changed: remembered answers are not used again
  return out;
}

// ---- v1.19: read answers remembered for 60 s, shared by everyone asking the same thing ----
// Any call that may write (save, users, switches, ...) makes a new "generation", so a remembered
// answer is never older than the last change.
// Every action answered in doRead_ must be listed here, or it is sent to doWrite_ and
// comes back 'unknown_action' (1.49.1: 'program' was missing since 1.47).
var READS_ = { mach: 1, meet: 1, meetAll: 1, servis: 1, chitMen: 1, crop: 1, dayclose: 1, chits: 1, workers: 1, mills: 1, todo: 1, forms: 1, kadar: 1, ungraded: 1, harvest: 1, trips: 1, people: 1, history: 1, backlog: 1, rounds: 1, program: 1, rates: 1, adminSummary: 1, adminPhones: 1, adminProblems: 1, adminSwitches: 1, late: 1, listMarks: 1, myReports: 1, adminLog: 1 };
var READ_SECONDS = 60;
function gen_() { return CacheService.getScriptCache().get('gen') || '0'; }
function newGen_() { try { CacheService.getScriptCache().put('gen', String(Date.now()) + Math.floor(Math.random() * 1000), 21600); } catch (e) {} }
function readCached_(user, req) {
  var personal = req.action === 'mach' || req.action === 'meet' || req.action === 'meetAll' || req.action === 'kadar' || req.action === 'servis' || req.action === 'people' || req.action === 'chitMen' || req.action === 'workers' || req.action === 'mills' || req.action === 'todo' || req.action === 'late' || req.action === 'rates' || req.action === 'listMarks' || req.action === 'myReports' || /^admin/.test(String(req.action));
  var key = ['rd', PRACTICE_ ? 'L' + user.role : '', req.action, String(req.estate || ''), String(req.month || ''), personal ? user.user_code : '', gen_(), String(req.what || '') + String(req.page || '') + String(req.week || '') + (req.all ? 'A' : '')].join('|').slice(0, 240);   // 1.128: adminLog's filter and page
  var c = CacheService.getScriptCache(), hit = null;
  try { hit = c.get(key); } catch (e) {}
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  ROWS_MEMO_ = {};
  var out;
  try { out = doRead_(user, req); } finally { ROWS_MEMO_ = null; }
  var s = JSON.stringify(out);
  if (out && out.ok && s.length < 90000) { try { c.put(key, s, READ_SECONDS); } catch (e) {} }
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}
function doRead_(user, req) {
  if (/^admin/.test(String(req.action))) return adminAction_(user, req);
  if (req.action === 'workers') return workersRead_(user, req);
  if (req.action === 'meetAll') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(req.week || '')) || meetMonday_(String(req.week)) !== String(req.week)) return { ok: false, error: 'bad_week' };
    return meetAll_(user, String(req.week));
  }   // 1.152: every estate of the asker, so no single estate is checked here
  if (req.action === 'listMarks') return listMarks_(user, req);     // 1.128 Senarai
  if (req.action === 'mach') return machRead_(user);                // Senarai jentera: every estate, so no single estate is checked here
  if (req.action === 'myReports') return myReports_(user, req);     // 1.128 Laporkan masalah
  if (req.action === 'mills') return millsRead_(user, req);
  if (req.action === 'todo') return todo_(user, req);
  if (req.action === 'late') return late_(user, req);
  if (req.action === 'people') {
    if (['Owner', 'HQ', 'Staff', 'Clerk', 'Manager'].indexOf(user.role) < 0) return { ok: false, error: 'not_allowed' };
    return people_(user);
  }
  if (req.action === 'chitMen') {   // 1.130 Pekerja estet lain
    if (['Owner', 'HQ', 'Staff', 'Clerk', 'Manager'].indexOf(user.role) < 0) return { ok: false, error: 'not_allowed' };
    return chitMen_(String(req.date || ''));
  }
  if (user.estates.indexOf(req.estate) < 0) return { ok: false, error: 'not_your_estate' };
  if (req.action === 'servis') return servis_(user, req.estate, !!req.all);   // 1.144
  if (req.action === 'rates') return rates_(user, req.estate);
  if (req.action === 'ungraded') return ungraded_(req.estate);
  if (req.action === 'harvest') return openHarvest(req.estate);
  if (req.action === 'trips') return openTrips(req.estate);
  if (req.action === 'backlog') return backlog(req.estate);
  if (req.action === 'rounds') return rounds_(req.estate);
  if (req.action === 'dayclose') return dayCloseRead_(req.estate);
  if (req.action === 'chits') return chitsRead_(req.estate);
  if (req.action === 'crop') {
    if (!/^\d{4}-\d{2}$/.test(String(req.month || ''))) return { ok: false, error: 'bad_month' };
    return crop_(req.estate, String(req.month));
  }
  if (req.action === 'meet') {   // 1.152
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(req.week || '')) || meetMonday_(String(req.week)) !== String(req.week)) return { ok: false, error: 'bad_week' };
    return meet_(user, req.estate, String(req.week));
  }
  if (req.action === 'kadar') {   // 1.148
    if (!/^\d{4}-\d{2}$/.test(String(req.month || ''))) return { ok: false, error: 'bad_month' };
    return kadar_(user, req.estate, String(req.month));
  }
  if (req.action === 'forms') {   // 1.147
    if (!/^\d{4}-\d{2}$/.test(String(req.month || ''))) return { ok: false, error: 'bad_month' };
    return forms_(req.estate, String(req.month));
  }
  if (req.action === 'program') {
    if (!/^\d{4}-\d{2}$/.test(String(req.month || ''))) return { ok: false, error: 'bad_month' };
    return program_(req.estate, String(req.month));
  }
  if (req.action === 'history') {
    if (!/^\d{4}-\d{2}$/.test(String(req.month || ''))) return { ok: false, error: 'bad_month' };
    return history_(req.estate, String(req.month));
  }
  return { ok: false, error: 'unknown_action' };
}
// v1.70 (Yu Chen, 17 Nov 2026: who sees the rate list — "owner and hq"). The standing lines of LIST_RATES for one
// estate, for the Owner and HQ only; every other position is refused, and so are test and practice logins.
// The answer is kept per person (see readCached_), never under a key another login could read.
function rates_(user, estate) {
  if (user.role !== 'Owner' && user.role !== 'HQ') return { ok: false, error: 'not_allowed' };
  if (isTestCode_(user.user_code) || isPractice_(user)) return { ok: false, error: 'not_allowed' };
  var rows = standingRows_('LIST_RATES', estate).map(function (r) {
    return { id: r.id, task_code: r.task_code, pay_unit: r.pay_unit, band: r.band, rate_rm: r.rate_rm, target_day: r.target_day,
      from_date: r.from_date, note: r.note, approved_by: r.approved_by };
  });
  return { ok: true, estate: estate, rates: rows };
}
function doWrite_(user, req) {
  if (req.action === 'save') {
    var r1 = saveRow(user, req.tab, req.row);
    if (!r1.ok && r1.error !== 'busy') logRefused_(user, req, 'save', req.tab, r1.error, req.row && req.row.id);
    return reply(r1);
  }
  if (req.action === 'saveBatch') {
    var rb = saveBatch(user, req.items);
    if (rb.ok) (rb.results || []).forEach(function (x, i) { if (!x.ok) logRefused_(user, req, 'save', (req.items[i] || {}).tab, x.error, x.id); });
    rb.sw = switches_();
    return reply(rb);
  }
  // v1.90: in Latihan only records and answers go to the practice book. Nothing that changes people, PINs,
  // phones or switches (those live in the real book and the script) is done from Latihan.
  if (req.action === 'foto') return reply(fotoSave_(user, req));       // 1.146 Gambar servis
  if (req.action === 'fotoGet') return reply(fotoGet_(user, req));
  if (/^mach(Ask|Answer|Rule|Plate)$/.test(String(req.action))) return reply(machAction_(user, req));   // Senarai jentera
  if (req.action === 'latihanReset') return reply(latihanReset_(user));   // v1.97: only ever the practice book
  if (PRACTICE_ && (/^(admin|user)/.test(String(req.action)) || req.action === 'myPin' || req.action === 'testOff')) return reply({ ok: false, error: 'not_in_practice' });
  // Pentadbir (v1.16): the Owner's admin page; its reading parts are answered above.
  if (/^admin/.test(String(req.action))) return reply(adminAction_(user, req));
  // Users and PIN screen (v1.9): the Owner only.
  // Tukar PIN saya for everyone (v1.53): any real user changes his own PIN.
  if (req.action === 'myPin') return reply(myPin_(user, req));
  if (/^user/.test(String(req.action)) || req.action === 'testOff') return reply(usersAction_(user, req));
  if (/^worker/.test(String(req.action))) return reply(workersAction_(user, req));
  if (/^mill/.test(String(req.action))) return reply(millsAction_(user, req));
  if (req.action === 'todoDirect') return reply(todoDirect_(user, req));
  if (req.action === 'chitAsk') return reply(chitAsk_(user, req));
  if (req.action === 'lateAnswer') return reply(lateAnswer_(user, req));
  if (req.action === 'mgrAnswer') return reply(mgrAnswer_(user, req));
  if (req.action === 'helpDone') return reply(helpDone_(user, req));
  return reply({ ok: false, error: 'unknown_action' });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------------- people and keys ----------------

// Keys are never stored as typed. Only a scrambled form (hash) is kept in the
// sheet, mixed with a secret kept in the script settings, not in the sheet.
var SALT_ = null;
function hashKey(key) {
  var salt = SALT_;
  if (!salt) {
    var props = PropertiesService.getScriptProperties();
    salt = props.getProperty('KEY_SALT');
    if (!salt) { salt = Utilities.getUuid(); props.setProperty('KEY_SALT', salt); }
    SALT_ = salt;
  }
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + key);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

// Is there already a user with this code? (used so setupTestCopy can be run again safely)
function findUser_(code) {
  var sh = usersBook_().getSheetByName(USERS_TAB);
  if (!sh || sh.getLastRow() < 2) return false;
  var codes = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  return codes.some(function (r) { return String(r[0]) === String(code); });
}

// Who owns this key. Remembered for 10 minutes (CacheService) so most requests
// do not read the USERS tab at all. A person switched off is refused within 10 minutes;
// switchOff() also clears the memory at once.
function findUser(key) {
  if (!/^\d{6}$/.test(String(key || ''))) return null;
  var h0 = hashKey(String(key));
  var cache = CacheService.getScriptCache();
  var hit = cache.get('u:' + h0);
  if (hit) return JSON.parse(hit);
  var u = findUserInSheet_(key);
  if (u) cache.put('u:' + h0, JSON.stringify(u), 600);
  return u;
}

function findUserInSheet_(key) {
  var sh = usersBook_().getSheetByName(USERS_TAB);
  if (!sh || sh.getLastRow() < 2) return null;
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues();
  var h = hashKey(String(key));
  for (var i = 0; i < rows.length; i++) {
    var u = {};
    head.forEach(function (c, j) { u[c] = rows[i][j]; });
    if (u.key_hash === h && u.status === 'active') {
      u.estates = estatesNow_(u);
      return u;
    }
  }
  return null;
}

// ---------------- saving ----------------

// Which roles may write which tabs (v1.3). Only the staff and the clerk key field work for now;
// only the clerk keys the mill ticket and grading; only the Owner or HQ change the shared lists.
// Errors from any phone are always accepted.
var TICKET_TABS = ['FH_TICKET', 'FH_GRADING', 'FH_TICKET_BLOCK', 'FH_TICKET_HARV'];
// v1.112 (Brief_Kerani_DN_Meliau): the ramp and DN tabs a Kerani may write at an estate with "Kerani isi DN" on.
var KERANI_DN_TABS = ['FH_COLLECT', 'FH_DISPATCH', 'FH_DISPATCH_LOT'];
// 1.123 (Brief_Kerani_Isi_Kerja_Meliau, signed 8 Dec 2026): the work tabs a Kerani may write where "Kerani isi Kerja" is on.
var KERANI_KERJA_TABS = ['FH_WORK', 'FH_JOBDAY', 'FH_ALERT'];   // FH_ALERT: the "Ya, betul" checks Kerja's save sends the clerk
var KERANI_KERJA_LATIHAN = ['MELU'];   // 1.123: Latihan has the clerk's Jadual Kerja at these estates only (same list on the phone)
function canWrite_(user, tab, row, keraniDn, keraniKerja) {
  var r = user.role;
  if (tab === 'APP_ERROR' || tab === 'CHECK') return true;
  if (tab === 'FL_MACH' || tab === 'LIST_MACHINES' || tab === 'LIST_SVC') return false;   // Senarai jentera: only the office writes these, after the Owner's LULUS
  if (tab === 'FL_FOTO' && FOTO_OK_) return true;        // fotoSave_ has checked who may send this picture
  if (/^FL_/.test(tab)) return svcMay_(user, tab);   // 1.144
  if (r === 'Clerk' && KERANI_DN_TABS.indexOf(tab) >= 0 && row && (keraniDn || switches_().keraniDn || []).indexOf(String(row.estate)) >= 0) return true;
  // 1.123: in Latihan (the practice book) at Meliau only, so it can be tried before the switch (YC Lee 9 Dec)
  if (r === 'Clerk' && KERANI_KERJA_TABS.indexOf(tab) >= 0 && row && ((isPractice_(user) && KERANI_KERJA_LATIHAN.indexOf(String(row.estate)) >= 0) || (keraniKerja || switches_().keraniKerja || []).indexOf(String(row.estate)) >= 0)) return true;
  if (tab === 'FH_FORMCHECK') return formMay_(user, row, keraniKerja);   // 1.147
  if (tab === 'FH_MEET') return meetMay_(user, row);   // 1.152
  if (tab === 'REC_HARVDAY') return false;   // 1.157: the office's daily load only, never a phone
  // v1.49 SEMAK PETAK: the Staf bertugas ticks which lots have had the round (LIST_LOTSTART), for his own estate.
  // It is a record of field work, not a shared list, so the staff may write it; every tick is a new row.
  if (tab === 'LIST_LOTSTART') return r === 'Staff' || r === 'Owner' || r === 'HQ';
  if (/^LIST_/.test(tab)) return r === 'Owner' || r === 'HQ';
  if (TICKET_TABS.indexOf(tab) >= 0) return r === 'Clerk' || r === 'Owner' || r === 'HQ';
  // v1.12: the clerk keys only tickets and grading (above); the chit, day's work and lorry only the
  // staff (and Owner/HQ). The manager (Samsir) only looks: Operasi is view only.
  if (/^FH_/.test(tab)) return r === 'Staff' || r === 'Owner' || r === 'HQ';
  return r === 'Owner' || r === 'HQ';
}

function saveRow(user, tab, row) {
  if (!tab || tab === USERS_TAB || !row || typeof row !== 'object') return { ok: false, error: 'bad_entry' };
  var sh = roomTab_(book_(), String(tab));
  if (!sh) return { ok: false, error: 'no_tab:' + tab };

  // Checks before writing
  if (!row.id) return { ok: false, error: 'no_id' };
  if (user.estates.indexOf(row.estate) < 0) return { ok: false, error: 'not_your_estate' };
  if (!canWrite_(user, String(tab), row)) return { ok: false, error: 'not_allowed' };
  if (STATUSES.indexOf(row.status) < 0) return { ok: false, error: 'bad_status' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(row.date))) return { ok: false, error: 'bad_date' };
  if (beforeLive_(user, row, tab)) return { ok: true, skipped: 'before_live' };
  CLOSED_MEMO_ = null;
  if (dayLocked_(user, tab, row)) return { ok: false, error: 'day_closed' };
  var dc = dayCloseCheck_(user, tab, row) || formCheckErr_(user, tab, row) || svcErr_(user, tab, row) || meetErr_(user, tab, row); if (dc) return { ok: false, error: dc };
  if (tab === 'FH_MUSTER') { CLASH_ = null; var cl = chitClash_(row); if (cl) return { ok: false, error: cl }; }   // 1.130
  row.keyed_by = user.user_code;                 // always the person whose key it is
  row.received_at = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try {
    var lastCol = sh.getLastColumn();
    if (lastCol < 1) return { ok: false, error: 'tab_has_no_header' };
    var head = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    for (var s = 0; s < STANDARD_COLS.length; s++) {
      if (head.indexOf(STANDARD_COLS[s]) < 0) return { ok: false, error: 'tab_missing_col:' + STANDARD_COLS[s] };
    }
    var extra = Object.keys(row).filter(function (k) { return head.indexOf(k) < 0 && k !== 'received_at'; });
    if (extra.length) return { ok: false, error: 'unknown_col:' + extra.join(',') };

    // Same entry sent twice (e.g. signal dropped after saving) is written once.
    var idCol = head.indexOf('id') + 1;
    if (sh.getLastRow() > 1) {
      var found = sh.getRange(2, idCol, sh.getLastRow() - 1, 1)
        .createTextFinder(String(row.id)).matchEntireCell(true).findNext();
      if (found) {
        // Same id: only "already received" if it is truly the same entry (same
        // person, same time keyed). A different entry with the same id means two
        // phones share a phone code: refuse it loudly, never drop it quietly.
        var r = found.getRow();
        var kb = sh.getRange(r, head.indexOf('keyed_by') + 1).getDisplayValue();
        var ka = sh.getRange(r, head.indexOf('keyed_at') + 1).getDisplayValue();
        if (kb === String(row.keyed_by) && ka.slice(0, 16) === String(row.keyed_at).slice(0, 16)) return { ok: true, id: row.id, already: true };
        return { ok: false, error: 'id_clash' };
      }
    }

    var values = head.map(function (c) { return plain(row[c]); });
    sh.appendRow(values);
    return { ok: true, id: row.id };
  } finally {
    lock.releaseLock();
  }
}

// Many entries in one trip (the phone sends everything waiting at once).
// Same checks as saveRow, one lock, each tab read once, new rows written together.
// Answers one result per entry, in order: ok / already / error.
var BATCH_MAX = 100;
var RECENT_ROWS = 5000;            // about 20 days of all estates' muster rows
function daysAgo_(n) { return Utilities.formatDate(new Date(Date.now() - n * 86400000), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd'); }
var TICKETED_ = {};
function ticketed_(estate) {
  if (TICKETED_[estate]) return TICKETED_[estate];
  var m = {}; standingRows_('FH_TICKET', estate).forEach(function (r) { if (r.trip) m[r.trip] = true; });
  return (TICKETED_[estate] = m);
}
// ---------- 1.140 Tiket dulu, DN kemudian (Brief_Tiket_Dulu_DN_Kemudian v1.0, YC Lee 23 Dec 2026 11:14 am "Sign") ----------
// The clerk may save a mill ticket before the staff keys its DN ("menunggu DN": a ticket with a DO no. and no trip).
// When the DN comes in, the office finds it by DO no. at the same estate and writes, as new rows (Rule 4):
//   the ticket again with its trip, bunches and bunch weight (replacing the waiting row);
//   the tonnes by block (FH_TICKET_BLOCK) and by harvester (FH_TICKET_HARV), shared by bunches as the phone does;
//   the DN on the ticket's day, when the DN was keyed with a later date (a lorry cannot leave after it is weighed).
// Built once here, so it does not depend on which phone keyed what (Rule 5). Nothing is deleted.
var LINK_BY = 'OFFICE-LINK';
function waitingTicket_(t) {
  return !String(t.trip || '') && !!digits_(t.do_no) && live_(t) && !/^(OWNER|IMPORT)/.test(String(t.keyed_by)) && String(t.keyed_by) !== LINK_BY;
}
function digits_(v) { return String(v == null ? '' : v).replace(/\D/g, '').replace(/^0+/, ''); }
function r3_(x) { return Math.round(x * 1000) / 1000; }
function linkTickets_(ss, estates, now) {
  var done = [];
  var T = readTab_('FH_TICKET'), D = readTab_('FH_DISPATCH'), DL = readTab_('FH_DISPATCH_LOT'), TB = readTab_('FH_TICKET_BLOCK'), TH = readTab_('FH_TICKET_HARV');
  function stand(t, est) { return t.rows.filter(function (r) { return r.estate === est && r.status === 'active' && !t.replaced[r.id]; }); }
  var add = { FH_TICKET: [], FH_TICKET_BLOCK: [], FH_TICKET_HARV: [], FH_DISPATCH: [], FH_DISPATCH_LOT: [] };
  estates.forEach(function (est) {
    var tickets = stand(T, est);
    // A clerk's later correction of a ticket the office linked: her row stands and the office's link rows step aside.
    tickets.filter(function (t) { return String(t.keyed_by) === LINK_BY; }).forEach(function (l) {
      var orig = String(l.replaces), mine = T.rows.some(function (r) { return r.estate === est && r.id !== l.id && String(r.replaces) === orig && String(r.keyed_by) !== LINK_BY; });
      if (!mine) return;
      add.FH_TICKET.push(Object.assign({}, l, { id: l.id + '-X', replaces: l.id, status: 'removed', keyed_by: LINK_BY, keyed_at: now, received_at: now }));
      [['FH_TICKET_BLOCK', TB], ['FH_TICKET_HARV', TH]].forEach(function (p) {
        stand(p[1], est).filter(function (r) { return String(r.keyed_by) === LINK_BY && r.ticket_no === l.ticket_no; }).forEach(function (r) {
          add[p[0]].push(Object.assign({}, r, { id: r.id + '-X', replaces: r.id, status: 'removed', keyed_at: now, received_at: now }));
        });
      });
    });
    var waiting = tickets.filter(waitingTicket_);
    if (!waiting.length) return;
    var ticketed = {}; tickets.forEach(function (t) { if (t.trip) ticketed[t.trip] = true; });
    var byDn = {};
    stand(D, est).forEach(function (r) {
      var dn = digits_(r.dn_no); if (!dn || !r.trip) return;
      var m = byDn[dn] || (byDn[dn] = {}); (m[r.trip] = m[r.trip] || []).push(r);
    });
    var lotsAll = stand(DL, est);
    waiting.forEach(function (t) {
      var trips = byDn[digits_(t.do_no)]; if (!trips) return;
      var keys = Object.keys(trips).filter(function (k) { return !ticketed[k]; });
      if (keys.length !== 1) return;            // no free lorry with that DO no., or two: left for a person
      var trip = keys[0], drows = trips[trip], lots = lotsAll.filter(function (r) { return r.trip === trip; });
      var byBlock = {};
      drows.forEach(function (r) { var b = String(r.block || ''); byBlock[b] = (byBlock[b] || 0) + (Number(r.bunches) || 0); });
      var blocks = Object.keys(byBlock).filter(function (b) { return byBlock[b] > 0; }).sort();
      var bunches = blocks.reduce(function (a, b) { return a + byBlock[b]; }, 0);
      if (!bunches) return;
      var nett = Number(t.nett_mt) || (Number(t.nett_kg) || 0) / 1000; nett = r3_(nett);
      var abw = Math.round(nett * 1000 / bunches * 100) / 100;
      ticketed[trip] = true;
      var dn = String(drows[0].dn_no), tag = est + '-' + t.ticket_no;
      add.FH_TICKET.push(Object.assign({}, t, { id: t.id + '-L', replaces: t.id, trip: trip, bunches: String(bunches), abw_kg: String(abw),
        keyed_by: LINK_BY, keyed_at: now, received_at: now, phone: 'OFFICE',
        note: (String(t.note || '') + ' · DN ' + dn + ' dipadankan pejabat ' + now).replace(/^ · /, '') }));
      var left = nett;
      blocks.forEach(function (b, i) {
        var mt = i === blocks.length - 1 ? r3_(left) : r3_(nett * byBlock[b] / bunches); left = r3_(left - mt);
        add.FH_TICKET_BLOCK.push({ id: 'LNK-' + tag + '-B' + b, date: t.date, company: t.company, estate: est, keyed_by: LINK_BY, keyed_at: now, phone: 'OFFICE',
          status: 'active', replaces: '', ticket_no: t.ticket_no, block: b, bunches: String(byBlock[b]), mt: String(mt), received_at: now });
      });
      var inLots = lots.reduce(function (a, h) { return a + (Number(h.bunches) || 0); }, 0), hl = nett;
      lots.forEach(function (h, i) {
        var mt = (inLots === bunches && i === lots.length - 1) ? r3_(hl) : r3_(nett * (Number(h.bunches) || 0) / bunches); hl = r3_(hl - mt);
        add.FH_TICKET_HARV.push({ id: 'LNK-' + tag + '-H' + (i + 1), date: t.date, company: t.company, estate: est, keyed_by: LINK_BY, keyed_at: now, phone: 'OFFICE',
          status: 'active', replaces: '', ticket_no: t.ticket_no, work_id: String(h.work_id || ''), date_cut: String(h.date_cut || ''), block: String(h.block || ''),
          lot: String(h.lot || ''), worker_id: String(h.worker_id || ''), bunches: String(h.bunches || ''), abw_kg: String(abw), mt: String(mt), received_at: now, source: 'dn' });
      });
      // The DN takes the ticket's day when it was keyed with a later date.
      var tday = String(t.date).slice(0, 10), moved = false;
      [['FH_DISPATCH', drows], ['FH_DISPATCH_LOT', lots]].forEach(function (p) {
        p[1].forEach(function (r) {
          if (String(r.date).slice(0, 10) <= tday) return;
          moved = true;
          add[p[0]].push(Object.assign({}, r, { id: r.id + '-T', replaces: r.id, date: tday, keyed_by: LINK_BY, keyed_at: now, received_at: now, phone: 'OFFICE' }));
        });
      });
      done.push({ estate: est, ticket: t.ticket_no, dn: dn, trip: trip, bunches: bunches, blocks: blocks.length, moved: moved });
    });
  });
  Object.keys(add).forEach(function (name) {
    if (!add[name].length) return;
    var sh = roomTab_(ss, name); if (!sh) return;
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    sh.getRange(sh.getLastRow() + 1, 1, add[name].length, head.length).setValues(add[name].map(function (o) { return head.map(function (c) { return plain(o[c] === undefined ? '' : o[c]); }); }));
  });
  if (Object.keys(add).some(function (n) { return add[n].length; })) { TICKETED_ = {}; ROWS_MEMO_ = ROWS_MEMO_ ? {} : ROWS_MEMO_; CLOSED_MEMO_ = null; }
  return done;
}
function saveBatch(user, items) {
  if (!items || !items.length || items.length > BATCH_MAX) return { ok: false, error: 'bad_batch' };
  var ss = book_();
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, error: 'busy' };
  try {
    var tabs = {}, results = [];
    CLOSED_MEMO_ = null;
    function tabInfo(name) {
      if (tabs[name] !== undefined) return tabs[name];
      var sh = roomTab_(ss, name);
      if (!sh || sh.getLastColumn() < 1) return (tabs[name] = null);
      var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var missing = STANDARD_COLS.filter(function (c) { return head.indexOf(c) < 0; });
      var seen = {}, older = {};
      var last = sh.getLastRow();
      if (!missing.length && last > 1) {
        // The recent rows are read with who keyed them and when; the whole id column is read too,
        // so a resend of an old entry (reply lost a long time ago) is never written twice.
        var ci = head.indexOf('id'), cb = head.indexOf('keyed_by'), ca = head.indexOf('keyed_at');
        var w = Math.max(ci, cb, ca) + 1;
        var from = Math.max(2, last - RECENT_ROWS + 1);
        var vals = sh.getRange(from, 1, last - from + 1, w).getDisplayValues();   // one read
        for (var i = 0; i < vals.length; i++) seen[vals[i][ci]] = vals[i][cb] + '|' + String(vals[i][ca]).slice(0, 16);
        if (from > 2) {
          var olderIds = sh.getRange(2, ci + 1, from - 2, 1).getDisplayValues();
          for (var k = 0; k < olderIds.length; k++) older[olderIds[k][0]] = k + 2;
        }
      }
      return (tabs[name] = { sh: sh, head: head, missing: missing, seen: seen, older: older, add: [], last: last });
    }
    var sw0 = switches_(), keraniDn = sw0.keraniDn || [], keraniKerja = sw0.keraniKerja || [];
    CLASH_ = null;   // 1.130
    items.forEach(function (it) {
      var row = it && it.row, tab = it && it.tab;
      var id = row && row.id;
      function fail(e) { results.push({ id: id || '', ok: false, error: e }); }
      if (!tab || tab === USERS_TAB || !row || typeof row !== 'object') return fail('bad_entry');
      if (!canWrite_(user, String(tab), row, keraniDn, keraniKerja)) return fail('not_allowed');
      // v1.3: a lorry's delivery note cannot be changed once its mill ticket is keyed.
      if ((tab === 'FH_DISPATCH' || tab === 'FH_DISPATCH_LOT') && row.replaces && row.trip && ticketed_(row.estate)[row.trip]) return fail('ticketed');
      var t = tabInfo(String(tab));
      if (!t) return fail('no_tab:' + tab);
      if (t.missing.length) return fail('tab_missing_col:' + t.missing[0]);
      if (!id) return fail('no_id');
      if (user.estates.indexOf(row.estate) < 0) return fail('not_your_estate');
      if (STATUSES.indexOf(row.status) < 0) return fail('bad_status');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(row.date))) return fail('bad_date');
      if (beforeLive_(user, row, tab)) { results.push({ id: id, ok: true, skipped: 'before_live' }); return; }
      // v1.43: a closed day takes no new rows (C / C2 corrections excepted); a day close must be for a day with a chit.
      if (dayLocked_(user, tab, row)) return fail('day_closed');
      var dcErr = dayCloseCheck_(user, tab, row) || formCheckErr_(user, tab, row) || svcErr_(user, tab, row, t.add.map(function (v) { var o = {}; t.head.forEach(function (c, i) { o[c] = v[i]; }); return o; })) || meetErr_(user, tab, row, tab === 'FH_MEET' ? t.add.map(function (v) { var o = {}; t.head.forEach(function (c, i) { o[c] = v[i]; }); return o; }) : null); if (dcErr) return fail(dcErr);
      if (tab === 'FH_MUSTER') { var clErr = chitClash_(row, t.add.map(function (v) { var o = {}; t.head.forEach(function (c, i) { o[c] = v[i]; }); return o; })); if (clErr) return fail(clErr); }   // 1.130
      row.keyed_by = user.user_code;
      row.received_at = now;
      var extra = Object.keys(row).filter(function (k) { return t.head.indexOf(k) < 0; });
      if (extra.length) return fail('unknown_col:' + extra.join(','));
      var mark = row.keyed_by + '|' + String(row.keyed_at).slice(0, 16);
      // An entry older than the rows read above: its row is read for who keyed it and when.
      if (t.seen[id] === undefined && t.older[id]) {
        var rr = t.older[id];
        t.seen[id] = t.sh.getRange(rr, t.head.indexOf('keyed_by') + 1).getDisplayValue() + '|' +
                     String(t.sh.getRange(rr, t.head.indexOf('keyed_at') + 1).getDisplayValue()).slice(0, 16);
      }
      if (t.seen[id] !== undefined) {
        if (t.seen[id] === mark) { results.push({ id: id, ok: true, already: true }); return; }
        return fail('id_clash');
      }
      t.seen[id] = mark;
      t.add.push(t.head.map(function (c) { return plain(row[c]); }));
      results.push({ id: id, ok: true });
    });
    Object.keys(tabs).forEach(function (name) {
      var t = tabs[name];
      if (t && t.add.length) t.sh.getRange(t.last + 1, 1, t.add.length, t.head.length).setValues(t.add);
    });
    // 1.140: a ticket or DN came in: match waiting tickets to their DN (Brief_Tiket_Dulu_DN_Kemudian).
    var linkEst = [];
    items.forEach(function (it, i) {
      var tb = it && it.tab, e = it && it.row && it.row.estate;
      if (results[i] && results[i].ok && !results[i].already && e && /^FH_(TICKET|DISPATCH)/.test(String(tb)) && linkEst.indexOf(e) < 0) linkEst.push(e);
    });
    if (linkEst.length) { try { linkTickets_(ss, linkEst, now); } catch (e) { try { console.error('linkTickets_ ' + e); } catch (e2) {} } }
    return { ok: true, results: results };
  } finally {
    lock.releaseLock();
  }
}

// ---------------- reading back: crop backlog ----------------
// Rows that still stand: status 'active' and not replaced by a later row.
function standingRows_(tabName, estate) { return readRows_(tabName, estate).standing; }
// All of an estate's rows in a tab (corrections and removed rows too, for History), and the
// rows that still stand.
// v1.19: in a read-only call each tab is read once, then shared (ROWS_MEMO_ is null in calls that write).
var ROWS_MEMO_ = null;
function readRows_(tabName, estate) {
  var t = ROWS_MEMO_ && ROWS_MEMO_[tabName];
  if (!t) { t = readTab_(tabName); if (ROWS_MEMO_) ROWS_MEMO_[tabName] = t; }
  var mine = estate == null ? t.rows : t.rows.filter(function (r) { return r.estate === estate; });   // null: every estate (v1.16)
  return { all: mine, standing: mine.filter(function (r) { return r.status === 'active' && !t.replaced[r.id]; }) };
}
function readTab_(tabName) {
  var sh = book_().getSheetByName(tabName);
  if (!sh || sh.getLastRow() < 2) return { rows: [], replaced: {} };
  var vals = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  var head = vals.shift(), replaced = {};
  // Dates the sheet turned into real dates (older rows) come back as text again. The script
  // gets them in its own time zone, so they are read in that zone (any other shifts the day).
  var tz = Session.getScriptTimeZone();
  function txt(v, col) {
    if (Object.prototype.toString.call(v) === '[object Date]') {
      if (col === 'date') return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      var hm = Utilities.formatDate(v, tz, 'HH:mm');
      return Utilities.formatDate(v, tz, hm === '00:00' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
    }
    return String(v);
  }
  var rows = vals.map(function (v) { var o = {}; head.forEach(function (c, i) { o[c] = txt(v[i], c); }); return o; });
  rows.forEach(function (r) { if (r.replaces) replaced[r.replaces] = true; });
  return { rows: rows, replaced: replaced };
}

// ---------- Rounds (v1.22): hectares done this year per job and block, and the last date ----------
// From the day's job lines (FH_JOBDAY): the hectares keyed when the unit is Ha, otherwise the
// hectares of the lots worked (plan_ha). Old records loaded from the estate's sheets count too.
function rounds_(estate) {
  var year = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy'), out = {};
  // v1.23: the last date each lot was worked, per job (job lines, harvesters' lines, the chit's jobs).
  var lots = {}, since = Utilities.formatDate(new Date(Date.now() - 120 * 864e5), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  function lotDone(code, list, date) {
    if (!code || !list || String(date) < since) return;
    var m = lots[code] || (lots[code] = {});
    String(list).split(/[\s,]+/).forEach(function (l) { if (/^\d+-\d+$/.test(l) && (!m[l] || String(date) > m[l])) m[l] = String(date); });
  }
  standingRows_('FH_WORK', estate).forEach(function (r) { lotDone(r.task_code, r.lot, r.date); });
  standingRows_('FH_MUSTER', estate).forEach(function (r) { if (r.muster === 'H') lotDone(r.task_code, r.lots, r.date); });
  standingRows_('FH_JOBDAY', estate).forEach(function (r) {
    lotDone(r.task_code, r.lots, r.date);
    if (String(r.date).slice(0, 4) !== year || !r.block || !r.task_code) return;
    var ha = /^ha$/i.test(String(r.unit)) ? Number(r.qty) || 0 : Number(r.plan_ha) || 0;
    var k = r.task_code + '|' + r.block, o = out[k] || (out[k] = { ha: 0, last: '' });
    o.ha = Math.round((o.ha + ha) * 100) / 100;
    if (ha > 0 && r.date > o.last) o.last = String(r.date);
  });
  return { ok: true, estate: estate, year: year, rounds: out, lots: lots };
}

// ---------- History (v1.7): one month of an estate's days, read only ----------
// Each day: its chits (with the people, and every version: who changed what, when), the day's
// work per job, harvest bunches, lorries and their mill tickets. The phone shows it as it is.
function history_(estate, month) {
  CLOSED_MEMO_ = null;   // v1.43: the day locks are read fresh in every call
  function inM(d) { return String(d).slice(0, 7) === month; }
  function hm(v) { var m = String(v || '').match(/(\d\d:\d\d)$/); return m ? m[1] : ''; }
  var days = {};
  function day(d) { return days[d] || (days[d] = { date: d, chits: [], work: [], harvest: 0, lorries: [], tickets: [] }); }
  var chitT = readRows_('FH_CHIT', estate), mus = readRows_('FH_MUSTER', estate), byChit = {};
  var un = {}; try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}   // v1.26: the keyer's name
  chitT.standing.forEach(function (r) {
    if (!inM(r.date)) return;
    var c = { id: r.chit, at: hm(r.confirmed_at) || hm(r.keyed_at), by: r.keyed_by, byName: un[r.keyed_by] || '', rain: r.rain_mm, rainTime: String(r.rain_time || ''), rows: [], versions: [], imp: !live_(r) };
    byChit[r.chit] = c; day(r.date).chits.push(c);
    if (!live_(r)) day(r.date).imp = true;
  });
  mus.standing.forEach(function (r) {
    if (byChit[r.chit]) byChit[r.chit].rows.push({ worker_id: r.worker_id, muster: r.muster, task_code: r.task_code, block: r.block, lots: r.lots, mandor: r.mandor });
  });
  // Versions: every save of a chit writes its rows with one time stamp (confirmed_at).
  var rowById = {}, stamps = {};
  mus.all.forEach(function (r) { rowById[r.id] = r; });
  mus.all.concat(chitT.all).forEach(function (r) {
    if (!byChit[r.chit]) return;
    var k = r.chit + '|' + (r.confirmed_at || r.keyed_at);
    var v = stamps[k] || (stamps[k] = { chit: r.chit, stamp: String(r.confirmed_at || r.keyed_at), at: hm(r.confirmed_at || r.keyed_at), by: r.keyed_by, changes: [] });
    if (r.worker_id === undefined) return;                   // the chit's own row
    var old = r.replaces ? rowById[r.replaces] : null;
    if (r.status === 'removed') v.changes.push({ kind: 'off', w: r.worker_id, task: r.task_code, block: r.block, muster: r.muster });
    else if (old) v.changes.push({ kind: 'move', w: r.worker_id, task: r.task_code, block: r.block, muster: r.muster, from: { task: old.task_code, block: old.block, muster: old.muster } });
    else v.changes.push({ kind: 'add', w: r.worker_id, task: r.task_code, block: r.block, muster: r.muster });
  });
  Object.keys(stamps).map(function (k) { return stamps[k]; }).sort(function (a, b) { return a.stamp < b.stamp ? -1 : 1; })
    .forEach(function (v) {
      var c = byChit[v.chit];
      if (!c.versions.length) v.changes = [];                // the first save is the chit itself, not a change
      c.versions.push({ at: v.at, by: v.by, changes: v.changes });
    });
  readRows_('FH_JOBDAY', estate).standing.forEach(function (r) {
    if (!inM(r.date)) return;
    day(r.date).work.push({ task: r.task_code, block: r.block, lots: r.lots, workers: Number(r.workers) || 0, qty: r.qty, unit: r.unit,
      bunches: r.bunches, status: r.job_status, reason: r.reason, progress: r.progress, target: r.target });
  });
  standingRows_('FH_WORK', estate).forEach(function (r) {
    if (inM(r.date) && r.task_code === HARVEST_CODE) { var dd = day(r.date); dd.harvest += Number(r.bunches) || 0; if (!live_(r)) dd.imp = true; }
  });
  var trips = {};
  standingRows_('FH_DISPATCH', estate).forEach(function (r) {
    if (!inM(r.date) || !r.trip) return;
    var t = trips[r.trip];
    if (!t) { t = trips[r.trip] = { trip: r.trip, dn: r.dn_no, lorry: r.lorry, mill: r.mill, bunches: 0, ticket: null }; day(r.date).lorries.push(t); }
    t.bunches += Number(r.bunches) || 0;
  });
  standingRows_('FH_TICKET', estate).forEach(function (r) {
    var t = { no: r.ticket_no, trip: r.trip, mt: Number(r.nett_mt) || 0, bunches: Number(r.bunches) || 0, abw: Number(r.abw_kg) || 0, date: r.date };
    if (r.trip && trips[r.trip]) trips[r.trip].ticket = t;
    else if (inM(r.date) && !r.trip) { day(r.date).tickets.push(t); if (!live_(r)) day(r.date).imp = true; }
  });
  // v1.43: each day's close (TUTUP HARI): closed, open, or reopened for a fix.
  var cl = dayCloses_(estate), from = dayCloseFrom_();
  Object.keys(days).forEach(function (d) {
    if (d < from) return;
    var c = cl[d];
    days[d].close = !c ? 'open' : c.closed ? (c.fixOpen ? 'fixing' : 'closed') : 'reopened';
    if (c) { days[d].closeBy = un[c.by] || c.by; days[d].closeAt = hm(c.at); days[d].rain = c.rain || ''; }
  });
  return { ok: true, estate: estate, month: month, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'),
           days: Object.keys(days).sort().reverse().map(function (d) { return days[d]; }) };
}
// v1.43: the last 14 days with a chit and whether each is closed, for the staff's TUTUP HARI list and Perlu tindakan.
// 1.123 (Brief_Kerani_Isi_Kerja_Meliau §5, A1): any phone of the estate reads the estate's chits of the last days from the
// office (FH_CHIT + FH_MUSTER, the rows that stand), with each chit's work lines (FH_WORK, FH_JOBDAY) and who keyed them.
// Built once for every estate (Rule 5). Read only: a chit is still corrected on the phone that keyed it. Old data
// (IMPORT) is left out, as everywhere live work is counted.
var CHIT_READ_DAYS = 7;
function chitsRead_(estate) {
  var since = daysAgo_(CHIT_READ_DAYS), today = todayKL_(), out = {}, order = [];
  var un = {}; try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  function get(id, d) {
    if (!out[id]) { out[id] = { chit: id, date: d, estate: estate, rows: [], work: [], jobdays: [], rain_mm: '', confirmedAt: '', keyedBy: '', keyedName: '', note: '', rev: 0, office: true }; order.push(id); }
    return out[id];
  }
  standingRows_('FH_CHIT', estate).forEach(function (r) {
    var d = String(r.date).slice(0, 10);
    if (!live_(r) || d < since || d > today) return;
    var c = get(String(r.chit), d);
    c.rain_mm = String(r.rain_mm || ''); c.rain_time = String(r.rain_time || ''); c.confirmedAt = String(r.confirmed_at || r.keyed_at || '');
    c.keyedBy = String(r.keyed_by || ''); c.keyedName = un[c.keyedBy] || c.keyedBy; c.note = String(r.note || '');
    if (/^Dari rancangan/.test(c.note)) c.fromPlan = c.note.split(' ')[2] || 'plan';
  });
  readRows_('FH_CHIT', estate).all.forEach(function (r) { var c = out[String(r.chit)]; if (c) c.rev++; });
  standingRows_('FH_MUSTER', estate).forEach(function (r) {
    var c = out[String(r.chit)];
    if (!c || !live_(r)) return;
    c.rows.push({ id: String(r.id), worker_id: String(r.worker_id), muster: String(r.muster || ''), task_code: String(r.task_code || ''), block: String(r.block || ''),
      lots: String(r.lots || ''), mandor: String(r.mandor || ''), machine: String(r.machine || ''), note: String(r.note || ''), k2: String(r.note || '') === 'kerja ke-2' ? 'Y' : '' });
  });
  standingRows_('FH_WORK', estate).forEach(function (r) {
    var c = out[String(r.chit)];
    if (!c || !live_(r)) return;
    c.work.push({ id: String(r.id), worker_id: String(r.worker_id), task_code: String(r.task_code || ''), block: String(r.block || ''), lot: String(r.lot || ''),
      qty: String(r.qty === '' || r.qty == null ? '' : r.qty), unit: String(r.unit || ''), bunches: String(r.bunches === '' || r.bunches == null ? '' : r.bunches), bags: String(r.bags || ''),
      note: String(r.note || ''), keyedBy: String(r.keyed_by || ''), keyedName: un[String(r.keyed_by)] || String(r.keyed_by || ''), keyedAt: String(r.keyed_at || '') });
  });
  standingRows_('FH_JOBDAY', estate).forEach(function (r) {
    var c = out[String(r.chit)];
    if (!c || !live_(r)) return;
    c.jobdays.push({ id: String(r.id), flags: String(r.flags || ''), task_code: String(r.task_code || ''), block: String(r.block || ''), lots: String(r.lots || ''), status: String(r.job_status || ''), reason: String(r.reason || ''),
      progress: String(r.progress || ''), keyedBy: String(r.keyed_by || ''), keyedName: un[String(r.keyed_by)] || String(r.keyed_by || ''), keyedAt: String(r.keyed_at || '') });
  });
  // 1.123 A9 (Rancang & sahkan): a planned day whose chit the staff has not confirmed yet comes as a held chit. The clerk
  // may key its work; her phone keeps it and saves nothing until the confirmed chit of that day arrives.
  var held = [];
  try {
    plans_(estate).forEach(function (p) {
      if (p.done || p.date < since || p.date > today) return;
      var rows = p.rows.filter(function (r) { return live_(r); }).map(function (r) {
        return { id: String(r.id), worker_id: String(r.worker_id), muster: String(r.muster || ''), task_code: String(r.task_code || ''), block: String(r.block || ''),
          lots: String(r.lots || ''), mandor: String(r.mandor || ''), machine: String(r.machine || ''), note: String(r.note || ''), k2: String(r.note || '') === 'kerja ke-2' ? 'Y' : '' };
      });
      if (rows.length) held.push({ chit: p.plan, date: p.date, estate: estate, rows: rows, work: [], jobdays: [], rain_mm: '', confirmedAt: p.at, keyedBy: p.by, keyedName: un[p.by] || p.by,
        note: '', rev: 1, office: true, held: true, fromPlan: p.plan });
    });
  } catch (e) {}
  return { ok: true, estate: estate, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), since: since,
    chits: order.map(function (id) { return out[id]; }).filter(function (c) { return c.rows.length; }).concat(held) };
}
function dayCloseRead_(estate) {
  CLOSED_MEMO_ = null;   // the day locks are read fresh in every call
  var from = dayCloseFrom_(), since = daysAgo_(14), cl = dayCloses_(estate), out = {};
  standingRows_('FH_CHIT', estate).forEach(function (r) {
    var d = String(r.date);
    if (!live_(r) || d < from || d < since || d > todayKL_()) return;
    out[d] = out[d] || { date: d, chit: String(r.chit), state: 'open' };
  });
  Object.keys(out).forEach(function (d) { var c = cl[d]; if (c) { out[d].state = c.closed ? (c.fixOpen ? 'fixing' : 'closed') : 'reopened'; out[d].by = c.by; out[d].at = c.at; } });
  return { ok: true, estate: estate, from: from, days: Object.keys(out).sort().map(function (d) { return out[d]; }) };
}

// Field backlog per lot = bunches cut (harvesters, FH_WORK HA) - bunches collected
// to the ramp (FH_COLLECT), counted after the last time the lot was marked cleared.
// Ramp backlog = collected - sent on lorries (FH_DISPATCH), after the ramp was last empty.
// v1.22: records loaded from the estate's old files (keyed_by IMPORT, e.g. 1–19 Oct 2026 at Sugut)
// count in the month's totals and History, but never in the field / ramp backlog, the lorry's
// open harvest lines or the clerk's ungraded list: their lorries were not keyed lot by lot.
var IMPORT_BY = 'IMPORT';
// v1.110 (Yu Chen, 26 Nov 2026 8:37 pm "ok"): an old-data row stays history when it is corrected. The office one-off
// that moved six Meliau harvesters' days to their own codes (26 Nov, moveMeluLama) wrote its 200 new rows keyed_by
// OWNER-FIX, so the field backlog took them as live harvest with no ramp line: "LEBIH TEMPOH: 14267 tandan masih
// di ladang" at Meliau, which has not keyed a real day yet. Every old-data row carries an id starting IMP- (checked
// in every tab of the live sheet, 26 Nov), and a correction keeps it, so that id also marks history.
function live_(r) { return String(r.keyed_by) !== IMPORT_BY && String(r.id || '').indexOf('IMP-') !== 0; }
// v1.130 (YC Lee, 15 Dec 2026 11:14 am "ok", Handoff_Sugut_Nov_Ramp_dan_U50 Fix 1, "Close November"): an estate's
// closed-to date. A harvest, collect or lorry line dated on or before it is never "open": not in the lorry's or the
// ticket's lot list (openHarvest), not in the field or ramp backlog. Nothing is changed or removed (Rule 4): month
// totals, Rekod and History count those lines as before. Why: the 12 Dec November fix (fixSugutNov2026Write,
// OWNER-FIX) added 20 Sugut harvest lines that are on no delivery note, so November lots came back on Ramp & lori.
// Kept once, beside the switches (Rule 5): SWITCHES.closedTo, set from the office (closeMonth below; Sugut
// 2026-11-30 by closeSugutNov15Dec). No estate has a date until YC closes a month there.
var CLOSED_TO_DEFAULT_ = {};
function closedToAll_() { var w = getJson_('SWITCHES', {}), m = {}, k; for (k in CLOSED_TO_DEFAULT_) m[k] = CLOSED_TO_DEFAULT_[k]; for (k in (w.closedTo || {})) m[k] = w.closedTo[k]; return m; }
function closedTo_(estate) { return String(closedToAll_()[estate] || ''); }
function afterClose_(estate) { var c = closedTo_(estate); return function (r) { return !c || String(r.date).slice(0, 10) > c; }; }
function backlog(estate) {
  var open = afterClose_(estate);   // v1.130: nothing on or before the closed-to date waits in the field or at the ramp
  var cut = standingRows_('FH_WORK', estate).filter(function (r) { return r.task_code === HARVEST_CODE && live_(r) && open(r); });
  var col = standingRows_('FH_COLLECT', estate).filter(function (r) { return live_(r) && open(r); });
  var dis = standingRows_('FH_DISPATCH', estate).filter(function (r) { return live_(r) && open(r); });
  var now = new Date();
  var b = calcBacklog(cut, col, dis, Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd'));
  return { ok: true, estate: estate, at: Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'),
           field: b.field, fieldTotal: b.fieldTotal, ramp: b.ramp, checks: b.checks, grading: gradingAlerts_(estate, now), tonnage: tonnageMtd_(estate, now),
           rain: dmsRain_(estate, now), machines: machines_(estate, now), ownLorries: ownLorries_(estate), fleet: fleet_(estate, now) };
}

// v1.48 (Yu Chen, 29 Oct 2026: "staff key rainfall in the DMS daily, but the chit can't link"): the morning chit
// shows the latest rain reading from the Sugut DMS. Rain is still keyed once, in the DMS (20 Oct, Rule 3); E-Book
// only reads it. The newest DMS reading dated today or yesterday is used; with none, the nearest JPS station's
// figure that the DMS already fetches (tab JPS_RAIN), marked JPS. Remembered for an hour (the DMS book is large).
var DMS_SHEET_ID = '1BaxqGMwwbz_2m4Ryd2quBgmoAqk-uyE4gdlPcd0S2tw';
// v1.61 (15 Nov 2026): every estate keys its own gauge in E-Book; the chit no longer shows the DMS reading.
var RAIN_ESTATES = {};
function dmsDay_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  var s = String(v || '').trim(), m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  if ((m = s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}
function dmsRows_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues(), h = v[0].map(function (x) { return String(x).trim(); });
  return v.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { o[k] = r[i]; }); return o; });
}
// The DMS keys one line per rain day the next morning (about 6–8 am): date = the day the rain fell, mm, kind rain/dry,
// note (Lebat, Renyai-renyai …), bands = JSON of rain spells {"a":{"s":"17:30","e":"19:45"}, …}. Checked 29 Oct 2026.
function dmsBands_(v) {
  try {
    var o = typeof v === 'string' ? (v.trim() ? JSON.parse(v) : {}) : (v || {});
    return Object.keys(o).map(function (k) { return o[k] && o[k].s ? o[k].s + (o[k].e ? '–' + o[k].e : '') : ''; })
      .filter(String).sort().join(', ');
  } catch (e) { return ''; }
}
function dmsRain_(estate, now) {
  if (!RAIN_ESTATES[estate]) return null;
  var today = Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  var yday = Utilities.formatDate(new Date(now.getTime() - 864e5), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  var key = 'dmsrain.' + estate + '.' + today, cache = null;
  try { cache = CacheService.getScriptCache(); var hit = cache.get(key); if (hit) return JSON.parse(hit); } catch (e) { cache = null; }
  var out = { date: '', mm: null, from: 'none', bands: '', note: '', station: '' };
  try {
    var id = ''; try { id = PropertiesService.getScriptProperties().getProperty('DMS_SHEET_ID') || ''; } catch (e) {}
    var ss = SpreadsheetApp.openById(id || DMS_SHEET_ID), best = null;
    dmsRows_(ss, 'RAIN').forEach(function (r, i) {
      var d = dmsDay_(r.date), mm = Number(r.mm);
      if ((d !== today && d !== yday) || r.mm === '' || r.mm === null || !isFinite(mm)) return;
      var at = (r.at instanceof Date ? Utilities.formatDate(r.at, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm:ss') : String(r.at || '')) + ' ' + ('00000' + i).slice(-6);
      if (!best || d > best.d || (d === best.d && at > best.at)) best = { d: d, at: at, mm: mm, bands: r.bands, note: r.note };   // newest wins (a re-key replaces)
    });
    if (best) {
      out.date = best.d; out.mm = Math.round(best.mm * 10) / 10; out.from = 'DMS';
      out.bands = best.mm > 0 ? dmsBands_(best.bands).slice(0, 40) : ''; out.note = String(best.note || '').trim().slice(0, 30);
    } else {
      var j = null;                                                         // JPS: only a finished day's figure
      dmsRows_(ss, 'JPS_RAIN').forEach(function (r) {
        var d = dmsDay_(r.date), mm = Number(r.mm), fin = String(r.final).trim();
        if ((d !== today && d !== yday) || r.mm === '' || r.mm === null || !isFinite(mm) || !(fin === '1' || fin === 'true' || fin === 'Y')) return;
        if (!j || d > j.d) j = { d: d, mm: mm, station: r.station };
      });
      if (j) { out.date = j.d; out.mm = Math.round(j.mm * 10) / 10; out.from = 'JPS'; out.station = String(j.station || '').slice(0, 30); }
    }
  } catch (e) { out.from = 'error'; }
  // yesterday's DMS reading is keyed about 6–8 am, often after the chit: until it is in, look again every 10 minutes
  try { if (cache) cache.put(key, JSON.stringify(out), out.from === 'DMS' ? 3 * 3600 : 600); } catch (e) {}
  return out;
}

// The people list for the user's estates (active only), for the phones' muster and day's work.
// v1.114 (YC Lee, 30 Nov 2026 5:58 pm "Yes", reversing the 21 Oct decision "made-up workers only"): Latihan gets the real
// worker list too, read from the live book. Only the list is shared; practice records still go to the practice book.
// 1.130 Pekerja estet lain: every live estate's list is sent (name, job, code, gang only, as before), so a chit can take a
// helper from another estate. The phone keeps each estate apart; its own chit still lists only its own estate.
function peopleEstates_(user) { return user.estates.concat(ESTATES_LIVE.filter(function (e) { return e !== 'SDK' && user.estates.indexOf(e) < 0; })); }
function people_(user) {
  if (!isPractice_(user)) return peopleOf_(peopleEstates_(user));
  var was = PRACTICE_, wb = BOOK_, wm = ROWS_MEMO_;
  try { PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = {}; var o = peopleOf_(peopleEstates_(user)); o.practice = true; return o; }
  finally { PRACTICE_ = was; BOOK_ = wb; ROWS_MEMO_ = wm; }
}
function peopleOf_(estates) {
  var out = [];
  var today = todayKL_();
  estates.forEach(function (est) {
    var st = workerStates_(est);
    standingRows_('LIST_PEOPLE', est).forEach(function (r) {
      if (String(r.active).toUpperCase() === 'N') return;
      if (!onMuster_(st[r.worker_id], today)) return;          // v1.25: resigned after the last day, or absconded (approved)
      // v1.71: the day he started, from his own "new" line in WORKER_LOG. The day close needs it: a worker
      // keyed today must not be demanded on a chit of a day before he was hired, which is what blocked every
      // unclosed day of November when two Sugut workers were registered on 16 Nov with a start of 12 Nov.
      // Blank for the workers loaded before E-Book had a WORKER_LOG: those are demanded on every day, as before.
      out.push({ id: r.worker_id, name: r.name, job: r.job, gang: r.gang, sex: r.sex, mdr: String(r.mandor).toUpperCase() === 'Y', estate: est,
                 start: (st[r.worker_id] && st[r.worker_id].start) || '' });
    });
  });
  return { ok: true, people: out };
}

// 1.130 Pekerja estet lain (Brief_Pekerja_Estet_Lain 1.0): who is present on a chit on a day, at every estate, so a helper
// already on his home chit is greyed in the picker, and his home estate knows he is helping elsewhere ("Bantu SSGT").
function chitMen_(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: 'bad_date' };
  var out = [];
  standingRows_('FH_MUSTER', null).forEach(function (r) {
    if (String(r.date).slice(0, 10) !== date || r.muster !== 'H') return;
    out.push({ w: String(r.worker_id), e: r.estate, h: String(r.home_estate || '') });
  });
  return { ok: true, date: date, men: out };
}
// One man, one chit a day (decision 7: the first saved wins). A present (H) row for a man already present on another
// estate's chit that day is refused. Own rows of the same estate (corrections, a second job) are not a clash.
var CLASH_ = null;   // date -> worker -> [estates present], read once per save call
function chitClash_(row, added) {
  if (String(row.muster) !== 'H' || !row.worker_id) return '';
  var w = String(row.worker_id), d = String(row.date), e = String(row.estate), hit = '';
  if (!CLASH_) { CLASH_ = {}; standingRows_('FH_MUSTER', null).forEach(function (r) {
    if (r.muster !== 'H') return; var k = String(r.date).slice(0, 10) + '|' + r.worker_id; (CLASH_[k] = CLASH_[k] || []).push(String(r.estate)); }); }
  (CLASH_[d + '|' + w] || []).concat((added || []).filter(function (r) { return String(r.worker_id) === w && String(r.date).slice(0, 10) === d && r.muster === 'H'; })
    .map(function (r) { return String(r.estate); })).some(function (x) { if (x !== e) { hit = x; return true; } return false; });
  return hit ? 'on_chit:' + hit : '';
}

// Month-to-date tonnes from the mill tickets, for the morning chit (v22). Counted by the delivery
// note date (the day the crop left the estate); a ticket with no delivery note by its own date.
function tonnageMtd_(estate, now) {
  var month = Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'yyyy-MM');
  var dnDate = {};
  standingRows_('FH_DISPATCH', estate).forEach(function (r) { if (r.trip && (!dnDate[r.trip] || r.date < dnDate[r.trip])) dnDate[r.trip] = r.date; });
  // v1.39: ABW only from tickets that have a bunch count (abwMt ÷ bunches). Tickets with no bunches
  // (loaded from the old files, or keyed before the lorry's lots were in E-Book) still count in the
  // month's tonnes, never in the ABW (22 Oct 2026: 117.72 MT ÷ 801 bunches showed 146.97 kg).
  var mt = 0, bunches = 0, n = 0, inMonth = {}, abwMt = 0, abwTickets = 0;
  standingRows_('FH_TICKET', estate).forEach(function (t) {
    var d = String((t.trip && dnDate[t.trip]) || t.date);
    if (d.slice(0, 7) !== month) return;
    var tm = Number(t.nett_mt) || 0, tb = Number(t.bunches) || 0;
    mt += tm; n++; inMonth[t.ticket_no] = true;
    if (tb > 0 && tm > 0) { bunches += tb; abwMt += tm; abwTickets++; }
  });
  var blocks = {};
  standingRows_('FH_TICKET_BLOCK', estate).forEach(function (r) {
    if (inMonth[r.ticket_no]) blocks[r.block] = Math.round(((blocks[r.block] || 0) + (Number(r.mt) || 0)) * 1000) / 1000;
  });
  mt = Math.round(mt * 1000) / 1000; abwMt = Math.round(abwMt * 1000) / 1000;
  return { month: month, mt: mt, bunches: bunches, tickets: n, abwMt: abwMt, abwTickets: abwTickets,
           abw: bunches ? Math.round(abwMt * 100000 / bunches) / 100 : 0, blocks: blocks };
}

// Poor mill gradings (keyed by the clerk) the staff has not yet explained on a morning chit.
function gradingAlerts_(estate, now) {
  var since = Utilities.formatDate(new Date(now.getTime() - 21 * 864e5), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  var explained = {};
  standingRows_('FH_ALERT', estate).forEach(function (r) { if (r.kind === 'grading' && r.ref && r.staff_note) explained[r.ref] = true; });
  return standingRows_('FH_GRADING', estate).filter(function (r) { return r.grade_flag && r.date >= since && !explained[r.ticket_no]; })
    .map(function (r) { return { ticket_no: r.ticket_no, date: r.date, flag: r.grade_flag }; });
}

// Mill tickets of the last 30 days with no grading yet, for the clerk.
function ungraded_(estate) {
  var since = Utilities.formatDate(new Date(Date.now() - 30 * 864e5), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  var graded = {};
  standingRows_('FH_GRADING', estate).forEach(function (r) { graded[r.ticket_no] = true; });
  return { ok: true, tickets: standingRows_('FH_TICKET', estate).filter(function (r) { return live_(r) && r.date >= since && !graded[r.ticket_no]; })
    .map(function (r) { return { ticket_no: r.ticket_no, date: r.date, mill: r.mill, nett_mt: Number(r.nett_mt) || 0, do_no: r.do_no }; }) };
}

  // ===== calcBacklog: the same text is in rooms/field/muster.js and server/core.gs =====
  // cut: harvesters' bunches [{date, lot, block, bunches}]
  // col: loader's collection [{date, lot, block, bunches, cleared}]
  // dis: lorry loads [{date, block, bunches, ramp_cleared}]; col and dis may carry keyed_at (or at, HH:mm)
  // Field backlog per lot = cut - collected since the lot was last cleared ("Habis").
  // Count check: when a lot is cleared and the mandor's count and the loader's count
  // since the clearing before differ (last 7 days), or the loader has collected more
  // than was cut. Ramp backlog per block = collected - sent since the ramp was last empty.
  function calcBacklog(cut, col, dis, today) {
    function n(v) { return Number(v) || 0; }
    // Harvest keyed by block only (no lot yet, v1.1) counts as one lot "Blk 03" for that block.
    function asLot(r) { return r.lot ? r : Object.assign({}, r, { lot: r.block ? 'Blk ' + r.block : '' }); }
    cut = cut.map(asLot); col = col.map(asLot);
    function byLot(a, b) { return String(a.lot).localeCompare(String(b.lot), undefined, { numeric: true }); }
    var d = new Date(today + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 7);
    var weekAgo = d.toISOString().slice(0, 10);
    var clears = {};
    col.forEach(function (r) {
      if (!r.lot || r.cleared !== 'Y') return;
      var c = clears[r.lot] = clears[r.lot] || [];
      if (c.indexOf(r.date) < 0) c.push(r.date);
    });
    Object.keys(clears).forEach(function (k) { clears[k].sort(); });
    var lots = {};
    function lotOf(r) { return lots[r.lot] || (lots[r.lot] = { lot: r.lot, block: r.block || '', cut: 0, col: 0, wCut: 0, wCol: 0, since: '' }); }
    function place(r) {
      var c = clears[r.lot] || [], last = c.length ? c[c.length - 1] : '', prev = c.length > 1 ? c[c.length - 2] : '';
      if (!last || r.date > last) return 'open';
      return r.date > prev ? 'window' : 'old';
    }
    cut.forEach(function (r) {
      if (!r.lot) return;
      var x = lotOf(r), p = place(r);
      if (p === 'open') { x.cut += n(r.bunches); if (!x.since || r.date < x.since) x.since = r.date; }
      else if (p === 'window') x.wCut += n(r.bunches);
    });
    col.forEach(function (r) {
      if (!r.lot) return;
      var x = lotOf(r), p = place(r);
      if (p === 'open') x.col += n(r.bunches);
      else if (p === 'window') x.wCol += n(r.bunches);
    });
    var field = [], checks = [];
    Object.keys(lots).forEach(function (k) {
      var x = lots[k], c = clears[k] || [], last = c.length ? c[c.length - 1] : '';
      if (x.cut > x.col) field.push({ lot: x.lot, block: x.block, bunches: x.cut - x.col, since: x.since });
      if (x.col > x.cut) checks.push({ lot: x.lot, block: x.block, mandor: x.cut, loader: x.col, cleared: '' });
      if (last && last >= weekAgo && x.wCut !== x.wCol) checks.push({ lot: x.lot, block: x.block, mandor: x.wCut, loader: x.wCol, cleared: last });
    });
    field.sort(byLot); checks.sort(byLot);
    // The ramp is worked out by day AND time keyed (v1.3), so a lorry that empties the ramp
    // at noon does not hide bunches collected later that day, and an earlier lorry the same
    // day is not taken off twice.
    function when(r) { var t = String(r.keyed_at || r.at || ''); return r.date + ' ' + (/\d\d:\d\d$/.test(t) ? t.slice(-5) : '00:00'); }
    var empty = '';
    dis.forEach(function (r) { if (r.ramp_cleared === 'Y' && when(r) > empty) empty = when(r); });
    var blocks = {}, since = '', inAll = 0, outAll = 0;
    function blk(b) { return blocks[b] || (blocks[b] = { block: b, bunches: 0 }); }
    col.forEach(function (r) {
      if (empty && when(r) <= empty) return;
      inAll += n(r.bunches); blk(r.block || '').bunches += n(r.bunches);
      if (n(r.bunches) && (!since || r.date < since)) since = r.date;
    });
    dis.forEach(function (r) {
      if (!empty || when(r) > empty) { outAll += n(r.bunches); blk(r.block || '').bunches -= n(r.bunches); }
    });
    // A lorry keyed without its block (before v12) cannot be split, so then no block list is shown.
    var rampBlocks = blocks[''] && blocks[''].bunches < 0 ? [] : Object.keys(blocks).map(function (k) { return blocks[k]; })
      .filter(function (b) { return b.block && b.bunches > 0; })
      .sort(function (a, b) { return a.block < b.block ? -1 : 1; });
    var ramp = Math.max(0, inAll - outAll);
    return { field: field, fieldTotal: field.reduce(function (a, x) { return a + x.bunches; }, 0),
             ramp: { bunches: ramp, since: ramp ? since : '', blocks: rampBlocks }, checks: checks };
  }
  // ===== end calcBacklog =====

// Harvesters' bunches (FH_WORK, HA) of the last 45 days not yet on a lorry, for the
// delivery note (the staff ticks the lots) and for a ticket whose lorry has no lots ticked.
// A line leaves when it goes on a lorry (FH_DISPATCH_LOT) or is picked on a ticket (FH_TICKET_HARV, not 'dn').
// Which row now stands for an older row: a correction replaces a row with a new id, so
// anything that pointed at the old id (a lorry's lot line, a ticket) is moved to the newest one.
function newestId_(tabName) {
  var sh = book_().getSheetByName(tabName), next = {};
  if (sh && sh.getLastRow() > 1) {
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var ci = head.indexOf('id'), cr = head.indexOf('replaces');
    if (ci >= 0 && cr >= 0) sh.getRange(2, 1, sh.getLastRow() - 1, Math.max(ci, cr) + 1).getValues()
      .forEach(function (v) { if (v[cr]) next[String(v[cr])] = String(v[ci]); });
  }
  return function (id) { var seen = 0; while (next[id] && seen++ < 50) id = next[id]; return id; };
}

function openHarvest(estate) {
  var cut = Utilities.formatDate(new Date(Date.now() - 45 * 864e5), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  // A line can go on a ticket in parts (part of a lot on one lorry, the rest on the next):
  // what is left is the block's balance and stays open. A harvester's line corrected after it
  // went on a lorry (new id) still counts what went (v1.3).
  var onTicket = {}, newest = newestId_('FH_WORK');
  standingRows_('FH_DISPATCH_LOT', estate).forEach(function (r) { var w = newest(r.work_id); onTicket[w] = (onTicket[w] || 0) + (Number(r.bunches) || 0); });
  standingRows_('FH_TICKET_HARV', estate).forEach(function (r) { if (r.source !== 'dn') { var w = newest(r.work_id); onTicket[w] = (onTicket[w] || 0) + (Number(r.bunches) || 0); } });
  var open = afterClose_(estate);   // v1.130: a line on or before the estate's closed-to date is not open
  var lines = standingRows_('FH_WORK', estate).filter(function (r) {
    if (!live_(r) || !open(r)) return false;
    return r.task_code === HARVEST_CODE && Number(r.bunches) > 0 && r.date >= cut;
  }).map(function (r) { return { id: r.id, date: r.date, lot: r.lot, block: r.block, worker_id: r.worker_id, bunches: Number(r.bunches) - (onTicket[r.id] || 0) }; })
    .filter(function (r) { return r.bunches > 0; });
  return { ok: true, lines: lines };
}

// Lorry loads of the last 21 days that have no mill ticket yet, for the ticket screen.
// One lorry = the FH_DISPATCH rows sharing a trip code (one row per block).
function openTrips(estate) {
  var cut = Utilities.formatDate(new Date(Date.now() - 21 * 864e5), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  var ticketed = {};
  standingRows_('FH_TICKET', estate).forEach(function (r) { if (r.trip) ticketed[r.trip] = true; });
  var trips = {};
  standingRows_('FH_DISPATCH', estate).forEach(function (r) {
    // v1.67: an imported lorry is history, never a line to chase (21 Oct: imported records count in month totals
    // and History, not in backlog, lorry lines or the ungraded list). Without this, loading an estate's old
    // delivery book would put a year of "ticket not keyed" on the clerk.
    if (!r.trip || r.date < cut || ticketed[r.trip] || !(Number(r.bunches) > 0) || !live_(r)) return;
    var x = trips[r.trip] || (trips[r.trip] = { trip: r.trip, date: r.date, lorry: r.lorry, mill: r.mill, dn: r.dn_no || '', driver: r.driver || '', ramp_cleared: r.ramp_cleared || '', blocks: {}, bunches: 0, blockIds: {} });
    x.blocks[r.block] = (x.blocks[r.block] || 0) + Number(r.bunches); x.bunches += Number(r.bunches);
    x.blockIds[r.block] = r.id;     // so a phone can correct this delivery note (new rows replace these)
  });
  // The lots the staff ticked on each delivery note (v19), for the clerk's ticket.
  var lots = {};
  standingRows_('FH_DISPATCH_LOT', estate).forEach(function (r) {
    if (!trips[r.trip]) return;
    (lots[r.trip] = lots[r.trip] || []).push({ id: r.work_id, date: r.date_cut, lot: r.lot, block: r.block, worker_id: r.worker_id, bunches: Number(r.bunches) || 0, row: r.id });
  });
  return { ok: true, trips: Object.keys(trips).map(function (k) { trips[k].lots = lots[k] || []; return trips[k]; }) };
}

// A room's tab, made (or given its new columns) the first time an entry arrives for it,
// so a new screen works without running setupTestCopy by hand. Old rows stay as they are.
function roomTab_(ss, name) {
  var sh = ss.getSheetByName(name);
  var cols = ROOM_TABS[name];
  if (!cols) return sh;
  var want = STANDARD_COLS.concat(cols, ['received_at']);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(want); return sh; }
  if (sh.getLastColumn() < 1) { sh.appendRow(want); return sh; }
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  want.forEach(function (c) { if (head.indexOf(c) < 0) { head.push(c); sh.getRange(1, head.length).setValue(c); } });
  return sh;
}

// Plain values only: text that starts like a formula is kept as text.
function plain(v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  var s = String(v);
  // Also a leading minus that is not a number, a tab, or spaces before one of these.
  if (/^[\s]*[=+@]/.test(s) || /^-(?![\d.])/.test(s) || /^\t/.test(s)) return "'" + s;
  // Lot numbers like 1-5 would be turned into dates by the sheet; keep them as text.
  if (/^\d+-\d+/.test(s) && !/^\d{4}-\d{2}-\d{2}/.test(s)) return "'" + s;
  // A date (2026-10-18) is kept as text too, so the sheet never turns it into a date in
  // another time zone and back a day early.
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return "'" + s;
  // Date and time typed by the phone, kept exactly as sent (used to spot a true resend).
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(s)) return "'" + s;
  // Codes with a leading zero, like block 01, would lose the zero; keep them as text.
  if (/^0\d+$/.test(s)) return "'" + s;
  return s;
}

// ---------------- users and PIN (Owner screen, v1.9) ----------------
// The Owner adds people, makes a new PIN, changes role or estates, switches people off and on,
// and switches off the public test PINs. The office makes each PIN at random and keeps only its
// scrambled form; the PIN goes back to the Owner's phone once. Every change is one line in USERS_LOG.
// Nothing is deleted. Test users (codes T-…) may only make the first real Owner, while none exists.
var USERS_LOG_TAB = 'USERS_LOG';
var USERS_LOG_COLS = ['at', 'by_code', 'by_name', 'action', 'user_code', 'name', 'detail'];
var ROLE_PREFIX = { Owner: 'OWN', HQ: 'HQ', Staff: 'STF', Clerk: 'CLK', Mandor: 'MDR', Store: 'STR', Worker: 'WRK', Manager: 'MGR' };

function isTestCode_(code) { return /^T-/.test(String(code)); }

function readUsers_() {
  var sh = usersBook_().getSheetByName(USERS_TAB);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var n = sh.getLastRow() - 1;
  var rows = n > 0 ? sh.getRange(2, 1, n, head.length).getValues() : [];
  return { sh: sh, head: head, list: rows.map(function (r, i) {
    var u = { row: i + 2 };
    head.forEach(function (c, j) { u[c] = r[j]; });
    u.user_code = String(u.user_code); u.status = String(u.status || '');
    return u;
  }) };
}

function realOwner_(list) {
  return list.some(function (u) { return u.role === 'Owner' && u.status === 'active' && !isTestCode_(u.user_code); });
}

// ---------- phone codes (v1.14) ----------
// The phone code is the ID of a device. The office makes it with the PIN (or with + PERANTI for a second
// device), so two devices never share one. P10 upward; P90 to P99 are kept for Claude's tests.
function phoneOk_(p) { return /^P\d{2,3}$/.test(String(p || '')); }
function phonesOf_(u) { return String(u.phones || '').split(',').map(function (s) { return s.trim(); }).filter(phoneOk_); }
function phoneOwner_(list, p) { return list.find(function (u) { return phonesOf_(u).indexOf(p) >= 0; }) || null; }
function nextPhone_(list) {
  var used = {};
  list.forEach(function (u) { phonesOf_(u).forEach(function (p) { used[p] = true; }); });
  for (var n = 10; n < 1000; n++) {
    if (n >= 90 && n <= 99) continue;
    var p = 'P' + (n < 100 ? ('0' + n).slice(-2) : String(n));
    if (!used[p]) return p;
  }
  throw new Error('no_phone_code');
}
// The USERS tab made before v1.14/1.15 lacks the newer columns: add one at the end of the header.
function userCol_(sh, head, name) {
  var i = head.indexOf(name);
  if (i >= 0) return i + 1;
  head.push(name); sh.getRange(1, head.length).setValue(name);
  return head.length;
}
function phonesCol_(sh, head) { return userCol_(sh, head, 'phones'); }

// ---------- transfers (v1.15) ----------
// A transfer with a start date in the future waits in move_estates / move_date; from that day the
// person's estates are the new ones. Old records keep their own estate.
function todayKL_() { return Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd'); }
function dstr_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  return String(v || '').replace(/^'/, '').slice(0, 10);
}
function splitEst_(v) { return String(v || '').split(',').map(function (s) { return s.trim(); }).filter(String); }
function estatesNow_(u) {
  var md = dstr_(u.move_date), me = splitEst_(u.move_estates);
  if (md && me.length && md <= todayKL_()) return me;
  return splitEst_(u.estates);
}
function moveOut_(u) {
  var md = dstr_(u.move_date), me = splitEst_(u.move_estates);
  return md && me.length && md > todayKL_() ? { estates: me, date: md } : null;
}
// At login: '' when this phone may be used, or the refusal. Test PINs (T-) are not checked.
// A person with no codes yet (made before v1.14) keeps the code their phone already has, if nobody else has it.
function phoneCheck_(user, phone) {
  if (isTestCode_(user.user_code) || isPracticeCode_(user.user_code)) return '';   // practice: any phone
  var p = String(phone || '').toUpperCase();
  if (!phoneOk_(p)) return 'no_phone';
  var mine = phonesOf_(user);
  if (mine.indexOf(p) >= 0) return '';
  var U = readUsers_(), owner = phoneOwner_(U.list, p);
  if (owner && owner.user_code !== String(user.user_code)) return 'phone_not_yours';
  var me = U.list.find(function (u) { return u.user_code === String(user.user_code); });
  if (!me) return 'phone_not_yours';
  var now = phonesOf_(me);
  if (now.indexOf(p) >= 0) { forgetCache_(String(me.key_hash)); return ''; }
  if (now.length) return 'phone_not_yours';
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return 'busy'; }
  try {
    var U2 = readUsers_(), me2 = U2.list.find(function (u) { return u.user_code === String(user.user_code); });
    var o2 = phoneOwner_(U2.list, p);
    if (o2 && o2.user_code !== me2.user_code) return 'phone_not_yours';
    if (phonesOf_(me2).length && phonesOf_(me2).indexOf(p) < 0) return 'phone_not_yours';
    if (phonesOf_(me2).indexOf(p) < 0) {
      U2.sh.getRange(me2.row, phonesCol_(U2.sh, U2.head)).setValue(p);
      logUser_(me2, 'device_kept', me2, p + ' (code in use before v1.14)');
    }
    forgetCache_(String(me2.key_hash));
    return '';
  } finally { lock.releaseLock(); }
}

function usersOut_(list) {
  return list.map(function (u) {
    var at = u.added_at instanceof Date ? Utilities.formatDate(u.added_at, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm') : String(u.added_at || '').replace(/^'/, '');
    return { code: u.user_code, name: String(u.name), role: String(u.role), estates: estatesNow_(u),
             status: u.status, added: at, test: isTestCode_(u.user_code), practice: isPracticeCode_(u.user_code), phones: phonesOf_(u),
             position: String(u.position || '').replace(/^'/, ''), move: moveOut_(u) };
  });
}

// An easy PIN: all one digit, a run up or down, a repeated pair or half, doubled digits (112233).
function weakPin_(pin) {
  return /^(\d)\1{5}$/.test(pin) || '0123456789012'.indexOf(pin) >= 0 || '9876543210987'.indexOf(pin) >= 0 ||
    /^(\d\d)\1\1$/.test(pin) || /^(\d{3})\1$/.test(pin) || /^(\d)\1(\d)\2(\d)\3$/.test(pin);
}
function usedHashes_(list) { var used = {}; list.forEach(function (u) { used[String(u.key_hash)] = true; }); return used; }

// A random 6-digit PIN nobody else has (switched-off people included), and not an easy one.
function newPin_(list) {
  var used = usedHashes_(list);
  for (var tries = 0; tries < 200; tries++) {
    var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + ':' + new Date().getTime() + ':' + tries);
    var num = 0;
    for (var i = 0; i < 6; i++) num = (num * 256 + (bytes[i] & 0xff)) % 1000000;
    var pin = ('000000' + num).slice(-6);
    if (weakPin_(pin) || used[hashKey(pin)]) continue;
    return pin;
  }
  throw new Error('no_pin');
}

function logUser_(by, action, u, detail) {
  var ss = usersBook_();
  var sh = ss.getSheetByName(USERS_LOG_TAB);
  if (!sh) { sh = ss.insertSheet(USERS_LOG_TAB); sh.appendRow(USERS_LOG_COLS); }
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  sh.appendRow([plain(now), plain(by.user_code), plain(by.name), action, plain(u.user_code), plain(u.name), plain(detail || '')]);
}

function forgetCache_(hash) { if (hash) CacheService.getScriptCache().remove('u:' + hash); }

// v1.53 (Yu Chen, 11 Nov 2026): the Owner can see the PINs again on Pengguna & PIN, so he does not have to
// make a new one every time someone forgets. Each PIN made or changed from now on is also kept readable in
// the script's own store (Script Properties), never in a sheet, so a person who can open the sheets cannot read
// them. PINs made before this version were only ever kept scrambled and cannot be shown.
// 1.127: a PIN is never kept readable again. A new PIN removes that person's old stored one.
function keepPin_(code, pin) { try { PropertiesService.getScriptProperties().deleteProperty('pin.' + code); } catch (e) {} }
// 1.127: wipes every PIN stored readable since v1.53, once. Only the scrambled form (key_hash) is kept, as before v1.53.
function wipeStoredPins_() {
  try {
    var P = PropertiesService.getScriptProperties();
    if (P.getProperty('PINS_WIPED')) return 0;
    var all = P.getProperties(), n = 0;
    Object.keys(all).forEach(function (k) { if (k.indexOf('pin.') === 0) { P.deleteProperty(k); n++; } });
    P.setProperty('PINS_WIPED', todayKL_());
    return n;
  } catch (e) { return 0; }
}

function cleanEstates_(v) {
  var list = (Array.isArray(v) ? v : String(v || '').split(',')).map(function (s) { return String(s).trim(); }).filter(String);
  var out = ESTATES.filter(function (e) { return list.indexOf(e) >= 0; });
  return out.length === list.length && out.length ? out : null;
}

// Tukar PIN saya (v1.53, Yu Chen 11 Nov 2026): every real user may choose his own 6-digit PIN, typed twice on
// the phone. Same rules as the Owner's own PIN: not an easy one, not one someone else has (same answer for both,
// so nobody learns another person's PIN). Test PINs cannot be changed. One USERS_LOG line.
function myPin_(user, req) {
  if (isTestCode_(user.user_code)) return { ok: false, error: 'test_user' };
  var mine = String(req.pin || '');
  if (!/^\d{6}$/.test(mine)) return { ok: false, error: 'bad_pin' };
  if (weakPin_(mine)) return { ok: false, error: 'pick_another' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    var U = readUsers_(), t = U.list.find(function (u) { return u.user_code === String(user.user_code); });
    if (!t || t.status !== 'active') return { ok: false, error: 'no_user' };
    var h = hashKey(mine);
    if (h === String(t.key_hash)) return { ok: false, error: 'same_pin' };
    if (usedHashes_(U.list)[h]) return { ok: false, error: 'pick_another' };
    var oldH = String(t.key_hash);
    U.sh.getRange(t.row, U.head.indexOf('key_hash') + 1).setValue(h);
    forgetCache_(oldH);
    keepPin_(t.user_code, mine);
    logUser_(user, 'own_pin_set', t, 'Tukar PIN saya');
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function usersAction_(user, req) {
  // 1.128 (Brief_Senarai_Susun_Semula §5): the User keeper, an HQ login the Owner names, may look after Staff, Kerani,
  // Pengurus and workers' logins, but never an Owner or HQ login, never her own access, and never the test PINs.
  var keeper = user.role === 'HQ' && userKeeper_(user);
  if (user.role !== 'Owner' && !keeper) return { ok: false, error: 'not_allowed' };
  if (keeper) { var kerr = keeperCheck_(user, req); if (kerr) return { ok: false, error: kerr }; }
  // Reading the list needs no lock (faster; v1.9.1).
  if (req.action === 'users') {
    var L = readUsers_().list, tm = isTestCode_(user.user_code), ho = realOwner_(L);
    if (tm && ho) return { ok: false, error: 'test_user' };
    if (!tm) { var wiped = wipeStoredPins_(); if (wiped) logUser_(user, 'pins_wiped', { user_code: '-', name: '-' }, wiped + ' PIN'); }
    return { ok: true, users: usersOut_(L), me: String(user.user_code), firstOwner: tm && !ho };
  }
  // 1.127 (Brief_Senarai_Susun_Semula, signed 13 Dec 2026): LIHAT PIN is removed. No PIN is kept readable; the ones
  // stored since v1.53 are wiped the first time the Owner opens Pengguna & PIN after this version.
  if (req.action === 'userPins') return { ok: false, error: 'removed' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    var U = readUsers_(), list = U.list, sh = U.sh, head = U.head;
    var col = function (name) { return head.indexOf(name) + 1; };
    var me = list.find(function (u) { return u.user_code === String(user.user_code); });
    var testMe = isTestCode_(user.user_code), haveOwner = realOwner_(list);
    var out = function (extra) {
      var fresh = readUsers_().list;
      return Object.assign({ ok: true, users: usersOut_(fresh), me: String(user.user_code), firstOwner: testMe && !realOwner_(fresh) }, extra || {});
    };
    // Test users: only the list and the first real Owner, while there is none.
    if (testMe) {
      if (haveOwner) return { ok: false, error: 'test_user' };
      if (req.action !== 'users' && !(req.action === 'userAdd' && req.role === 'Owner')) return { ok: false, error: 'first_owner_only' };
    }

    if (req.action === 'userAdd') {
      var name = String(req.name || '').replace(/\s+/g, ' ').trim();
      if (name.length < 2 || name.length > 40) return { ok: false, error: 'bad_name' };
      if (ROLES.indexOf(req.role) < 0) return { ok: false, error: 'bad_role' };
      var est = cleanEstates_(req.estates);
      if (!est) return { ok: false, error: 'bad_estates' };
      var pos = String(req.position || '');
      if (pos && POSITIONS.indexOf(pos) < 0) return { ok: false, error: 'bad_position' };
      var prac = !!req.practice;
      if (prac && ['Staff', 'Clerk', 'Manager'].indexOf(req.role) < 0) return { ok: false, error: 'bad_role' };
      // "ALL" means every estate that still stands, so a login made before or after Tekara was retired
      // carries the same code.
      var coversAll = ESTATES_LIVE.every(function (e) { return est.indexOf(e) >= 0; });
      var stem = (prac ? 'L-' : '') + ROLE_PREFIX[req.role] + '-' + (coversAll ? 'ALL' : est[0]) + '-';
      var n = 1, code;
      do { code = stem + ('0' + n).slice(-2); n++; } while (list.some(function (u) { return u.user_code === code; }));
      var pin = newPin_(list), phone = nextPhone_(list);
      phonesCol_(sh, head); userCol_(sh, head, 'position');
      var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
      var row = head.map(function (c) {
        return { user_code: code, name: plain(name), role: req.role, estates: est.join(','), key_hash: hashKey(pin), status: 'active', added_at: plain(now), phones: phone, position: pos }[c];
      }).map(function (v) { return v === undefined ? '' : v; });
      sh.appendRow(row);
      keepPin_(code, pin);
      logUser_(user, 'add', { user_code: code, name: name }, (prac ? 'Latihan · ' : '') + (pos ? pos + ' · ' : '') + req.role + ' · ' + est.join(',') + ' · ' + phone);
      return out({ pin: pin, code: code, name: name, phone: phone });
    }

    var t = list.find(function (u) { return u.user_code === String(req.code || ''); });
    if (req.action !== 'testOff') {
      if (!t) return { ok: false, error: 'no_user' };
      if (isTestCode_(t.user_code)) return { ok: false, error: 'test_user_row' };
    }
    var self = t && me && t.user_code === me.user_code;

    if (req.action === 'userPin') {
      if (t.status !== 'active') return { ok: false, error: 'user_off' };
      var p2 = newPin_(list), old = String(t.key_hash);
      sh.getRange(t.row, col('key_hash')).setValue(hashKey(p2));
      forgetCache_(old);
      keepPin_(t.user_code, p2);
      logUser_(user, 'new_pin', t, self ? 'own PIN' : '');
      return out({ pin: p2, code: t.user_code, name: String(t.name), self: !!self, phones: phonesOf_(t) });
    }
    // The Owner types his own PIN (v1.9.1). Others' PINs stay random.
    if (req.action === 'userMyPin') {
      if (!self) return { ok: false, error: 'not_self' };
      var mine = String(req.pin || '');
      if (!/^\d{6}$/.test(mine)) return { ok: false, error: 'bad_pin' };
      // An easy PIN or one someone else has: the same answer, so nobody learns another person's PIN.
      if (weakPin_(mine)) return { ok: false, error: 'pick_another' };
      var h = hashKey(mine);
      if (h === String(t.key_hash)) return { ok: false, error: 'same_pin' };
      if (usedHashes_(list)[h]) return { ok: false, error: 'pick_another' };
      var oldH = String(t.key_hash);
      sh.getRange(t.row, col('key_hash')).setValue(h);
      forgetCache_(oldH);
      keepPin_(t.user_code, mine);
      logUser_(user, 'own_pin_set', t, '');
      return out({ self: true });
    }
    if (req.action === 'userSet') {
      if (ROLES.indexOf(req.role) < 0) return { ok: false, error: 'bad_role' };
      var e2 = cleanEstates_(req.estates);
      if (!e2) return { ok: false, error: 'bad_estates' };
      if (self && req.role !== 'Owner') return { ok: false, error: 'not_self' };
      var posOld = String(t.position || '').replace(/^'/, ''), posNew = req.position === undefined ? posOld : String(req.position || '');
      if (posNew && POSITIONS.indexOf(posNew) < 0) return { ok: false, error: 'bad_position' };
      var before = (posOld ? posOld + ' · ' : '') + t.role + ' · ' + estatesNow_(t).join(',');
      sh.getRange(t.row, col('role')).setValue(req.role);
      sh.getRange(t.row, col('estates')).setValue(e2.join(','));
      sh.getRange(t.row, userCol_(sh, head, 'position')).setValue(posNew);
      // A change of estates here replaces any transfer still waiting for its start date.
      if (head.indexOf('move_date') >= 0) { sh.getRange(t.row, col('move_date')).setValue(''); sh.getRange(t.row, col('move_estates')).setValue(''); }
      forgetCache_(String(t.key_hash));
      logUser_(user, 'change', t, before + ' → ' + (posNew ? posNew + ' · ' : '') + req.role + ' · ' + e2.join(','));
      return out();
    }
    // PINDAH (v1.15): a transfer to other estate(s) from a start date. Same PIN, phone codes and user code.
    if (req.action === 'userMove') {
      if (t.status !== 'active') return { ok: false, error: 'user_off' };
      var e3 = cleanEstates_(req.estates);
      if (!e3) return { ok: false, error: 'bad_estates' };
      var day = String(req.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false, error: 'bad_date' };
      var pos3 = req.position ? String(req.position) : '';
      if (pos3 && POSITIONS.indexOf(pos3) < 0) return { ok: false, error: 'bad_position' };
      var from = estatesNow_(t).join(',');
      if (day <= todayKL_()) {
        sh.getRange(t.row, col('estates')).setValue(e3.join(','));
        sh.getRange(t.row, userCol_(sh, head, 'move_estates')).setValue('');
        sh.getRange(t.row, userCol_(sh, head, 'move_date')).setValue('');
      } else {
        sh.getRange(t.row, userCol_(sh, head, 'move_estates')).setValue(e3.join(','));
        sh.getRange(t.row, userCol_(sh, head, 'move_date')).setValue(plain(day));
      }
      var posWas = String(t.position || '').replace(/^'/, '');
      if (pos3 && pos3 !== posWas) sh.getRange(t.row, userCol_(sh, head, 'position')).setValue(pos3);
      forgetCache_(String(t.key_hash));
      logUser_(user, 'move', t, from + ' → ' + e3.join(',') + ', mula ' + day + (pos3 && pos3 !== posWas ? ' · ' + (posWas || '-') + ' → ' + pos3 : ''));
      return out();
    }
    // TUKAR NAMA (v1.15): the right spelling. Old records keep the user code, so they stay this person's.
    if (req.action === 'userName') {
      var nm = String(req.name || '').replace(/\s+/g, ' ').trim();
      if (nm.length < 2 || nm.length > 40) return { ok: false, error: 'bad_name' };
      var was = String(t.name).replace(/^'/, '');
      if (nm === was) return { ok: false, error: 'same_name' };
      sh.getRange(t.row, col('name')).setValue(plain(nm));
      forgetCache_(String(t.key_hash));
      logUser_(user, 'name', t, was + ' → ' + nm);
      return out();
    }
    // The last changes for one person, newest first, for the person sheet.
    if (req.action === 'userLog') {
      var lg = usersBook_().getSheetByName(USERS_LOG_TAB);
      var lines = [];
      if (lg && lg.getLastRow() > 1) {
        lg.getRange(2, 1, lg.getLastRow() - 1, USERS_LOG_COLS.length).getValues().forEach(function (r) {
          if (String(r[4]) === t.user_code) lines.push({ at: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm') : String(r[0]).replace(/^'/, ''), by: String(r[2]).replace(/^'/, ''), action: String(r[3]), detail: String(r[6]).replace(/^'/, '') });
        });
      }
      return { ok: true, log: lines.reverse().slice(0, 8) };
    }
    // + PERANTI (v1.14): one more phone code for the same person (a laptop, a second phone). The PIN stays.
    if (req.action === 'userDevice') {
      if (t.status !== 'active') return { ok: false, error: 'user_off' };
      var ph = nextPhone_(list), had = phonesOf_(t);
      sh.getRange(t.row, phonesCol_(sh, head)).setValue(had.concat([ph]).join(','));
      var lab = String(req.label || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (lab) { var nm0 = phoneNames_(t); nm0[ph] = lab; sh.getRange(t.row, userCol_(sh, head, 'phone_names')).setValue(JSON.stringify(nm0)); }
      forgetCache_(String(t.key_hash));
      logUser_(user, 'device', t, ph + (lab ? ' (' + lab + ')' : ''));
      return out({ phone: ph, code: t.user_code, name: String(t.name) });
    }
    // 1.128 BUANG PERANTI: one phone code off a person (a lost phone). Their other codes keep working; the line is logged.
    if (req.action === 'userUnlink') {
      var dv = String(req.device || ''), hadP = phonesOf_(t);
      if (hadP.indexOf(dv) < 0) return { ok: false, error: 'no_phone' };
      sh.getRange(t.row, phonesCol_(sh, head)).setValue(hadP.filter(function (x) { return x !== dv; }).join(','));
      var nmU = phoneNames_(t), labU = nmU[dv] || '';
      if (labU) { delete nmU[dv]; sh.getRange(t.row, userCol_(sh, head, 'phone_names')).setValue(JSON.stringify(nmU)); }
      forgetCache_(String(t.key_hash));
      logUser_(user, 'unlink', t, dv + (labU ? ' (' + labU + ')' : '') + (req.reason ? ' · ' + String(req.reason).slice(0, 60) : ''));
      return out({ unlinked: dv });
    }
    if (req.action === 'userOff') {
      if (self) return { ok: false, error: 'not_self' };
      sh.getRange(t.row, col('status')).setValue('off');
      forgetCache_(String(t.key_hash));
      logUser_(user, 'off', t, String(req.reason || '').slice(0, 80));
      return out();
    }
    if (req.action === 'userOn') {
      sh.getRange(t.row, col('status')).setValue('active');
      forgetCache_(String(t.key_hash));
      logUser_(user, 'on', t, '');
      return out();
    }
    // 1.127: test PINs go off in one place, Suis step 1 (adminSwitch testPins), which checks everyone has logged in.
    if (req.action === 'testOff') return { ok: false, error: 'removed' };
    return { ok: false, error: 'unknown_action' };
  } finally { lock.releaseLock(); }
}

// ---------------- admin, run from the script editor ----------------

/** Run once on the test copy: makes the USERS tab and a CHECK tab for the check page. */
function setupTestCopy() {
  var ss = book_();
  var u = ss.getSheetByName(USERS_TAB) || ss.insertSheet(USERS_TAB);
  if (u.getLastRow() === 0) u.appendRow(USER_COLS);
  var c = ss.getSheetByName('CHECK') || ss.insertSheet('CHECK');
  if (c.getLastRow() === 0) c.appendRow(STANDARD_COLS.concat(['note', 'received_at']));
  Object.keys(ROOM_TABS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) { sh.appendRow(STANDARD_COLS.concat(ROOM_TABS[name], ['received_at'])); return; }
    // A new column added later goes on the end of the header. Old rows stay as they are.
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    STANDARD_COLS.concat(ROOM_TABS[name], ['received_at']).forEach(function (col) {
      if (head.indexOf(col) < 0) { head.push(col); sh.getRange(1, head.length).setValue(col); }
    });
  });
  // Made-up people, same keys as the test copy of the app.
  var people = [
    ['T-OWN', 'Pemilik Ujian',  'Owner',  ESTATES.join(','), '111111'],
    ['T-HQ',  'Ali HQ',         'HQ',     ESTATES.join(','), '222222'],
    ['T-CLK', 'Kerani Sugut',   'Clerk',  'SSGT,PTAN', '333333'],
    ['T-STF', 'Staf Sugut',     'Staff',  'SSGT', '777777'],
    ['T-MDR', 'Mandor Sugut',   'Mandor', 'SSGT', '444444'],
    ['T-STR', 'Stor Meliau',    'Store',  'MELU', '555555'],
    ['T-WRK', 'Pekerja Durian', 'Worker', 'SSGT', '666666'],
    ['T-MGR', 'Pengurus Ujian', 'Manager', 'SSGT,PTAN,TKRS', '888888']
  ];
  people.forEach(function (p) { if (!findUser_(p[0])) addUser(p[0], p[1], p[2], p[3], p[4]); });
}

/** Add a person. Keys must be different for every person. */
function addUser(code, name, role, estates, key) {
  if (ROLES.indexOf(role) < 0) throw new Error('Role must be one of ' + ROLES.join(', '));
  if (!/^\d{6}$/.test(String(key))) throw new Error('Key must be 6 numbers');
  String(estates).split(',').forEach(function (e) {
    if (ESTATES.indexOf(e.trim()) < 0) throw new Error('Unknown estate: ' + e);
  });
  if (findUser(key)) throw new Error('This key is already used. Pick another.');
  var sh = book_().getSheetByName(USERS_TAB);
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  sh.appendRow([code, name, role, estates, hashKey(String(key)), 'active', now]);
}

/** Before the trial: switch off every made-up test key (T-…), so the public test keys open nothing. */
function switchOffTestKeys() {
  ['T-OWN', 'T-HQ', 'T-CLK', 'T-STF', 'T-MDR', 'T-STR', 'T-WRK', 'T-MGR'].forEach(switchOff);
}

/** Switch a person off (lost phone, person left). Their rows stay; they can no longer log in. */
function switchOff(code) {
  var sh = book_().getSheetByName(USERS_TAB);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var codes = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < codes.length; i++) {
    if (codes[i][0] === code) {
      sh.getRange(i + 2, head.indexOf('status') + 1).setValue('off');
      var h = sh.getRange(i + 2, head.indexOf('key_hash') + 1).getValue();
      CacheService.getScriptCache().remove('u:' + h);
    }
  }
}


// ================= Pentadbir · the Owner's admin page (v1.16) =================
// Reads what is already in the office sheet; nothing is copied anywhere else (Rule 3).

function getJson_(k, def) { try { var v = PropertiesService.getScriptProperties().getProperty(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function setJson_(k, v) { PropertiesService.getScriptProperties().setProperty(k, JSON.stringify(v)); }
function phoneNames_(u) { try { var o = JSON.parse(String(u.phone_names || '{}').replace(/^'/, '')); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }

// The trial switches, sent to every phone with the login and each send.
// v1.92 Rupa Baru (Brief_Rupa_Baru, signed 24 Nov 2026): the people the Owner ticked may try the new look.
// v1.111 rupaEstates (Yu Chen, 27 Nov 2026 "sign 1"): estates where everyone has the new look, set by the Owner in Suis.
// v1.112 keraniDn (Brief_Kerani_DN_Meliau, signed 28 Nov 2026): estates where the Kerani keys Ramp & lorry and the DN.
// v1.113 jentera (Handoff_Jentera_Peringkat_1 §1): estates where the Jentera lines are live on the chit and in Kerja (new look
// only). Off: only the Owner sees them, on his own login and in Latihan.
function switches_() { var w = getJson_('SWITCHES', {}); return { testModeOff: !!w.testModeOff, live: w.live || {}, cleanFrom: liveFrom_(), rupaBaru: w.rupaBaru || [], rupaEstates: w.rupaEstates || [], keraniDn: w.keraniDn || [], keraniKerja: w.keraniKerja || [], jentera: w.jentera || [], userKeeper: w.userKeeper || [], svcKeeper: w.svcKeeper || [], svcLiew: w.svcLiew || [], svcAudit: w.svcAudit || [], svcView: w.svcView || [], svcReady: w.svcReady || {}, closedTo: closedToAll_() }; }

// When each phone last reached the office, with its app version and how many records were waiting.
// Written at most every 5 minutes per phone (or when the version or waiting count changes).
function noteSeen_(user, req) {
  var p = String(req.phone || '').toUpperCase();
  if (!/^P\d{2,3}$/.test(p)) return;
  var v = String(req.version || ''), w = req.waiting === undefined ? '' : String(Number(req.waiting) || 0);
  if (isPractice_(user)) {   // practice logins (and Latihan, v1.90) never change the real phone lines
    var ck = 'seenLq:' + user.user_code, mk = p + '|' + v, c0 = CacheService.getScriptCache();
    if (c0.get(ck) === mk) return;
    try { PropertiesService.getScriptProperties().setProperty('seenL:' + user.user_code, JSON.stringify({ phone: p, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), v: v })); c0.put(ck, mk, 300); } catch (e) {}
    return;
  }
  var c = CacheService.getScriptCache(), k = 'seenq:' + p, mark = user.user_code + '|' + v + '|' + w;
  if (c.get(k) === mark) return;
  try {
    PropertiesService.getScriptProperties().setProperty('seen:' + p, JSON.stringify({ u: String(user.user_code), at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), v: v, w: w }));
    c.put(k, mark, 300);
  } catch (e) {}
}

// v1.90: how much Latihan uses the office. Every request today is counted (an estimate, kept in the script cache),
// and practice requests, records and people are counted in one script setting (written only on practice requests).
function countUse_(user, req) {
  try {
    var day = todayKL_(), c = CacheService.getScriptCache(), k = 'reqN:' + day;
    c.put(k, String((Number(c.get(k)) || 0) + 1), 21600);
    if (!PRACTICE_) return;
    var P = PropertiesService.getScriptProperties(), u = {};
    try { u = JSON.parse(P.getProperty('PRAC_USE') || '{}') || {}; } catch (e) { u = {}; }
    if (u.day !== day) u = { day: day, req: 0, rec: 0, who: {} };
    u.req++;
    if (req.action === 'saveBatch') u.rec += (req.items || []).length; else if (req.action === 'save') u.rec++;
    u.who[String(user.user_code)] = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'HH:mm');
    P.setProperty('PRAC_USE', JSON.stringify(u));
  } catch (e) {}
}
function practiceUse_(list) {
  var day = todayKL_(), u = {}, all = 0;
  try { u = JSON.parse(PropertiesService.getScriptProperties().getProperty('PRAC_USE') || '{}') || {}; } catch (e) { u = {}; }
  try { all = Number(CacheService.getScriptCache().get('reqN:' + day)) || 0; } catch (e) {}
  if (u.day !== day) u = { day: day, req: 0, rec: 0, who: {} };
  var names = {}; (list || []).forEach(function (x) { names[x.user_code] = String(x.name).replace(/^'/, ''); });
  return { day: day, req: u.req, rec: u.rec, all: all, who: Object.keys(u.who || {}).map(function (k) { return { code: k, name: names[k] || k, at: u.who[k] }; }) };
}

// A refused save or login is kept for the Owner (tab APP_REFUSED), once per phone, record and error in 6 hours.
var REFUSED_TAB = 'APP_REFUSED', REFUSED_COLS = ['at', 'user_code', 'name', 'phone', 'version', 'action', 'tab', 'error', 'record'];
function logRefused_(user, req, action, tab, error, rec) {
  if (!error || error === 'busy') return;
  try {
    var c = CacheService.getScriptCache(), k = 'ref:' + String(req.phone) + '|' + String(rec || action) + '|' + error;
    if (c.get(k)) return;
    c.put(k, '1', 21600);
    var ss = book_(), sh = ss.getSheetByName(REFUSED_TAB);
    if (!sh) { sh = ss.insertSheet(REFUSED_TAB); sh.appendRow(REFUSED_COLS); }
    sh.appendRow([plain(Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm')), plain(user.user_code), plain(user.name), plain(req.phone || ''),
      plain(req.version || ''), action, plain(tab || ''), plain(error), plain(rec || '')]);
  } catch (e) {}
}

function adminAction_(user, req) {
  var owner = user.role === 'Owner', hq = user.role === 'HQ';
  if (!owner && !hq) return { ok: false, error: 'not_allowed' };
  if (isTestCode_(user.user_code) && realOwner_(readUsers_().list)) return { ok: false, error: 'test_user' };
  if (req.action === 'adminSummary') return adminSummary_(user);
  // 1.128: the User keeper (Penjaga pengguna, an HQ login the Owner names) sees Telefon and names devices.
  if (hq && userKeeper_(user) && req.action === 'adminPhones') return adminPhones_();
  if (hq && userKeeper_(user) && req.action === 'adminPhoneName') return adminPhoneName_(user, req);
  if (!owner) return { ok: false, error: 'not_allowed' };
  if (req.action === 'adminProblemState') return adminProblemState_(user, req);
  if (req.action === 'adminLog') return adminLog_(user, req);
  if (req.action === 'adminPhones') return adminPhones_();
  if (req.action === 'adminProblems') return adminProblems_();
  if (req.action === 'adminSeen') {
    var seen = getJson_('PROBLEMS_SEEN', []);
    (req.ids || []).forEach(function (id) { id = String(id).slice(0, 80); if (id && seen.indexOf(id) < 0) seen.push(id); });
    setJson_('PROBLEMS_SEEN', seen.slice(-150));   // v1.19: a setting holds about 9 KB
    return adminProblems_();
  }
  if (req.action === 'adminPhoneName') return adminPhoneName_(user, req);
  if (req.action === 'adminSwitches') return adminSwitches_();
  if (req.action === 'adminSwitch') return adminSwitch_(user, req);
  return { ok: false, error: 'unknown_action' };
}

// ---- Ringkasan: one card per estate, today and this month ----
function adminSummary_(user) {
  var now = new Date(), today = Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd'), month = today.slice(0, 7);
  var sw = switches_(), live = (sw.live['field-harvest'] || []);
  var used = {};
  readRows_('FH_CHIT', null).standing.forEach(function (r) { if (String(r.date).slice(0, 7) === month) used[r.estate] = true; });
  var cards = user.estates.map(function (e) {
    if (!used[e] && live.indexOf(e) < 0) return { estate: e, used: false };
    var h = history_(e, month), days = h.days, td = days.find(function (d) { return d.date === today; }) || null;
    var c = { estate: e, used: true, live: live.indexOf(e) >= 0, today: today, month: month };
    var chit = td && td.chits.length ? td.chits[td.chits.length - 1] : null;
    c.chitAt = chit ? chit.at : ''; c.chitBy = chit ? chit.by : '';
    c.present = chit ? chit.rows.filter(function (x) { return x.muster === 'H'; }).length : 0;
    c.total = chit ? chit.rows.length : 0;
    c.workDone = !!(td && td.work.length);
    c.bunchesToday = td ? td.harvest : 0;
    var mt = 0, abwN = 0, abwB = 0, noTicket = [], corr = 0, late = 0, chitDays = 0, below = 0, lastWork = null;
    days.forEach(function (d) {
      d.lorries.forEach(function (l) {
        if (l.ticket) { mt += l.ticket.mt; if (l.ticket.abw) { abwN += l.ticket.abw * (l.ticket.bunches || 1); abwB += (l.ticket.bunches || 1); } }
        else noTicket.push({ date: d.date, dn: l.dn, lorry: l.lorry });
      });
      d.tickets.forEach(function (t) { mt += t.mt; });
      if (d.chits.length) {
        chitDays++;
        d.chits.forEach(function (ch) { corr += Math.max(0, (ch.versions || []).length - 1); if (ch.at && ch.at > '09:00') late++; });
      }
      if (d.work.length && (!lastWork || d.date > lastWork.date)) lastWork = d;
    });
    if (lastWork) below = lastWork.work.filter(function (w) { return w.status === 'not_done'; }).length;
    c.mtMonth = Math.round(mt * 100) / 100; c.abw = abwB ? Math.round(abwN / abwB * 10) / 10 : 0;
    c.noTicket = noTicket; c.corrections = corr; c.late = late; c.chitDays = chitDays;
    c.below = below; c.belowDate = lastWork ? lastWork.date : '';
    var b = backlog(e); c.field = b.fieldTotal || 0; c.ramp = (b.ramp && b.ramp.bunches) || 0;
    var al = readRows_('FH_ALERT', e).standing.filter(function (r) { return String(r.date).slice(0, 7) === month && r.kind !== 'absent3' && r.kind !== 'fixask' && r.kind !== 'fixdone' && r.kind !== 'jobask' && r.kind !== 'sunask' && r.kind !== 'answer' && r.kind !== 'manswer' && r.kind !== 'mhelp' && r.kind !== 'mhelpdone'; });
    c.alerts = al.length; c.alertsOpen = al.filter(function (r) { return !String(r.staff_note || '').trim(); }).length;
    return c;
  });
  return { ok: true, at: Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), cards: cards };
}

// ---- Telefon: every device of every real person ----
function adminPhones_() {
  var props = PropertiesService.getScriptProperties().getProperties(), list = readUsers_().list, out = [], practice = [];
  list.forEach(function (u) {
    if (isTestCode_(u.user_code) || u.status !== 'active') return;
    if (isPracticeCode_(u.user_code)) {
      var sl = null; try { sl = props['seenL:' + u.user_code] ? JSON.parse(props['seenL:' + u.user_code]) : null; } catch (e) {}
      practice.push({ code: u.user_code, name: String(u.name).replace(/^'/, ''), role: String(u.role), estates: estatesNow_(u), seen: sl });
      return;
    }
    var names = phoneNames_(u);
    phonesOf_(u).forEach(function (p) {
      var seen = null; try { seen = props['seen:' + p] ? JSON.parse(props['seen:' + p]) : null; } catch (e) {}
      out.push({ phone: p, label: names[p] || '', code: u.user_code, name: String(u.name).replace(/^'/, ''), role: String(u.role),
                 seen: seen && seen.u === u.user_code ? seen : (seen ? { at: seen.at, v: seen.v, w: seen.w, other: seen.u } : null) });
    });
  });
  return { ok: true, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), phones: out, practice: practice, practiceUse: practiceUse_(list), appVersion: MIN_APP_VERSION };
}
function adminPhoneName_(user, req) {
  // The device to name is req.device; req.phone is always the phone that is asking.
  var p = String(req.device || ''), lab = String(req.label || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    var U = readUsers_(), t = phoneOwner_(U.list, p);
    if (!t) return { ok: false, error: 'no_phone' };
    var nm = phoneNames_(t), was = nm[p] || '';
    if (lab) nm[p] = lab; else delete nm[p];
    U.sh.getRange(t.row, userCol_(U.sh, U.head, 'phone_names')).setValue(JSON.stringify(nm));
    logUser_(user, 'device_name', t, p + ': ' + (was || '-') + ' → ' + (lab || '-'));
  } finally { lock.releaseLock(); }
  return adminPhones_();
}

// ---- Masalah: errors from phones and refused saves ----
function adminProblems_() {
  var names = {}; readUsers_().list.forEach(function (u) { names[u.user_code] = String(u.name).replace(/^'/, ''); });
  var seen = getJson_('PROBLEMS_SEEN', []), out = [];
  function t(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm') : String(v || '').replace(/^'/, '').slice(0, 16); }
  readRows_('APP_ERROR', null).all.forEach(function (r) {
    if (String(r.where) === 'test') return;
    out.push({ id: String(r.id), kind: 'error', at: t(r.received_at || r.keyed_at), who: names[r.keyed_by] || String(r.keyed_by || ''), phone: String(r.phone || ''),
      version: String(r.version || ''), where: String(r.where || ''), message: String(r.message || '').slice(0, 200) });
  });
  var sh = book_().getSheetByName(REFUSED_TAB);
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, REFUSED_COLS.length).getValues().forEach(function (r, i) {
    out.push({ id: 'R' + (i + 2), kind: 'refused', at: t(r[0]), who: String(r[2] || r[1]), phone: String(r[3]), version: String(r[4]), where: String(r[5]) + (r[6] ? ' ' + r[6] : ''), message: String(r[7]) });
  });
  // 1.128: a person's own report (Laporkan masalah) is kind "report"; its step (Baru, Dilihat, Dibaiki) comes from PROBLEM_LOG.
  var ps = problemStates_();
  out.forEach(function (x) {
    if (x.kind === 'error' && /^lapor/.test(x.where)) { x.kind = 'report'; x.where = x.where.replace(/^lapor\s*[:·]?\s*/, ''); }
    if (x.kind === 'error' && /^tanya/.test(x.where)) { x.kind = 'tanya'; x.where = x.where.replace(/^tanya\s*[:·]?\s*/, ''); }   // 1.135 Bantuan
    var s1 = ps[x.id];
    x.answer = s1 ? s1.answer || '' : '';
    x.state = s1 ? s1.state : (seen.indexOf(x.id) >= 0 ? 'seen' : '');
    x.fixedIn = s1 && s1.state === 'fixed' ? s1.version : '';
    x.seen = !!x.state;
  });
  out.sort(function (a, b) { return (a.seen ? 1 : 0) - (b.seen ? 1 : 0) || (a.kind === 'report' || a.kind === 'tanya' ? 0 : 1) - (b.kind === 'report' || b.kind === 'tanya' ? 0 : 1) || (a.at < b.at ? 1 : a.at > b.at ? -1 : 0); });
  return { ok: true, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), problems: out.slice(0, 80), fresh: out.filter(function (x) { return !x.seen; }).length };
}

// ---- Suis: the trial switches, in order: test PINs off -> test mode off -> room open for an estate ----
function adminSwitches_() {
  var list = readUsers_().list, props = PropertiesService.getScriptProperties().getProperties(), sw = switches_();
  var testOn = list.filter(function (u) { return isTestCode_(u.user_code) && u.status === 'active'; }).length;
  var people = list.filter(function (u) { return !isTestCode_(u.user_code) && !isPracticeCode_(u.user_code) && u.status === 'active' && /^(Staff|Clerk|Manager)$/.test(String(u.role)); }).map(function (u) {
    var inn = phonesOf_(u).some(function (p) { try { return props['seen:' + p] && JSON.parse(props['seen:' + p]).u === u.user_code; } catch (e) { return false; } });
    return { code: u.user_code, name: String(u.name).replace(/^'/, ''), role: String(u.role), loggedIn: inn };
  });
  var log = [], lg = usersBook_().getSheetByName(USERS_LOG_TAB);
  if (lg && lg.getLastRow() > 1) lg.getRange(2, 1, lg.getLastRow() - 1, USERS_LOG_COLS.length).getValues().forEach(function (r) {
    if (String(r[3]) === 'switch' || String(r[3]) === 'test_off') log.push({ at: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm') : String(r[0]).replace(/^'/, ''), by: String(r[2]), detail: String(r[6]) });
  });
  return { ok: true, testPinsOn: testOn, testModeOff: sw.testModeOff, live: sw.live, rupaBaru: sw.rupaBaru, rupaEstates: sw.rupaEstates, keraniDn: sw.keraniDn, keraniKerja: sw.keraniKerja, jentera: sw.jentera, userKeeper: sw.userKeeper, svcKeeper: sw.svcKeeper, svcLiew: sw.svcLiew, svcAudit: sw.svcAudit, svcView: sw.svcView, people: people, log: log.reverse().slice(0, 10) };
}
function adminSwitch_(user, req) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    var st = adminSwitches_(), w = getJson_('SWITCHES', {}), on = !!req.on, which = String(req.which || ''), detail = '';
    w.live = w.live || {};
    if (which === 'testPins') {
      var U = readUsers_(), col = U.head.indexOf('status') + 1;
      if (!on) {
        if (!st.people.length || st.people.some(function (p) { return !p.loggedIn; })) return { ok: false, error: 'not_ready' };
        U.list.forEach(function (u) { if (isTestCode_(u.user_code) && u.status === 'active') { U.sh.getRange(u.row, col).setValue('off'); forgetCache_(String(u.key_hash)); } });
        detail = 'PIN ujian ditutup';
      } else {
        U.list.forEach(function (u) { if (isTestCode_(u.user_code) && u.status !== 'active') { U.sh.getRange(u.row, col).setValue('active'); forgetCache_(String(u.key_hash)); } });
        detail = 'PIN ujian dibuka semula';
      }
    } else if (which === 'testMode') {
      // 1.127: test mode goes OFF once. Turning it on again cleared every Live switch (w.live = {}) in one tap.
      if (on) return { ok: false, error: 'removed' };
      if (st.testPinsOn) return { ok: false, error: 'order' };
      w.testModeOff = true; detail = 'Mod ujian OFF';
    } else if (which === 'live') {
      // 1.128: several estates in one request (estates: [...]) are all checked first, then all changed: all or none.
      var room = String(req.room || 'field-harvest'), ests = Array.isArray(req.estates) && req.estates.length ? req.estates.map(String) : [String(req.estate || '')];
      if (ests.some(function (e) { return ESTATES.indexOf(e) < 0; })) return { ok: false, error: 'bad_estates' };
      if (on && !w.testModeOff) return { ok: false, error: 'order' };
      // Servis kenderaan goes on at an estate only at 5 of 5 ticks (Brief_Servis_Kenderaan §7).
      if (on && room === 'baru:servis' && ests.some(function (e) { return (w.live[room] || []).indexOf(e) < 0 && svcReady_(e).n < 5; })) return { ok: false, error: 'svc_not_ready' };
      var l = (w.live[room] || []).filter(function (x) { return ests.indexOf(x) < 0; });
      if (on) l = l.concat(ests);
      w.live[room] = l; detail = (on ? 'Dibuka: ' : 'Ditutup: ') + room + ' ' + ests.join(', ');
    } else if (which === 'rupaBaru') {
      // v1.92: the whole tick list at once; only real, active logins (never test or practice codes).
      var act = {}; readUsers_().list.forEach(function (u) { if (u.status === 'active' && !isTestCode_(u.user_code) && !isPracticeCode_(u.user_code)) act[String(u.user_code)] = 1; });
      w.rupaBaru = (req.codes || []).map(String).filter(function (c, i, a) { return act[c] && a.indexOf(c) === i; }).slice(0, 60);
      detail = 'Rupa Baru: ' + (w.rupaBaru.join(', ') || 'tiada');
    } else if (which === 'rupaEstate') {
      // v1.111 (Brief_Meliau_Mula §1): the new look for everyone at one estate, no choice on the phone. Off = the old look.
      var re = String(req.estate || '');
      if (ESTATES.indexOf(re) < 0) return { ok: false, error: 'bad_estates' };
      w.rupaEstates = (w.rupaEstates || []).filter(function (x) { return x !== re; });
      if (on) w.rupaEstates.push(re);
      detail = (on ? 'Rupa Baru untuk semua: ' : 'Rupa lama untuk semua: ') + re;
    } else if (which === 'keraniDn') {
      // v1.112 (Brief_Kerani_DN_Meliau §2): at this estate the Kerani keys Ramp & lorry and the DN; the staff still may.
      var ke = String(req.estate || '');
      if (ESTATES.indexOf(ke) < 0) return { ok: false, error: 'bad_estates' };
      w.keraniDn = (w.keraniDn || []).filter(function (x) { return x !== ke; });
      if (on) w.keraniDn.push(ke);
      detail = (on ? 'Kerani isi DN: ' : 'Staf isi DN: ') + ke;
    } else if (which === 'keraniKerja') {
      // 1.123 (Brief_Kerani_Isi_Kerja_Meliau §5): at this estate the Kerani keys the day's work (Jadual Kerja); the staff still may, and closes.
      var kk = String(req.estate || '');
      if (ESTATES.indexOf(kk) < 0) return { ok: false, error: 'bad_estates' };
      w.keraniKerja = (w.keraniKerja || []).filter(function (x) { return x !== kk; });
      if (on) w.keraniKerja.push(kk);
      detail = (on ? 'Kerani isi Kerja: ' : 'Staf isi Kerja: ') + kk;
    } else if (which === 'userKeeper') {
      // 1.128 (Brief_Senarai_Susun_Semula §5): the Owner names an HQ login as User keeper, or takes it back.
      var kc = String(req.code || ''), kt = readUsers_().list.find(function (u) { return u.user_code === kc; });
      if (!kt || kt.status !== 'active' || String(kt.role) !== 'HQ' || isTestCode_(kc) || isPracticeCode_(kc)) return { ok: false, error: 'bad_keeper' };
      w.userKeeper = (w.userKeeper || []).filter(function (x) { return x !== kc; });
      if (on) w.userKeeper.push(kc);
      detail = (on ? 'Penjaga pengguna: ' : 'Bukan penjaga pengguna lagi: ') + String(kt.name).replace(/^'/, '') + ' (' + kc + ')';
    } else if (which === 'svcKeeper' || which === 'svcLiew' || which === 'svcAudit' || which === 'svcView') {   // svcView (YC Lee 30 Dec 2026): looks only, at his own estates
      // 1.144 (Brief_Servis_Kenderaan §5): the Owner names a login Penjaga kenderaan (keys service, meter, status) or the
      // one who confirms (Liew). Any real, active login; never a test or practice code.
      var sc = String(req.code || ''), su = readUsers_().list.find(function (u) { return u.user_code === sc; });
      if (!su || su.status !== 'active' || isTestCode_(sc) || isPracticeCode_(sc)) return { ok: false, error: 'bad_keeper' };
      // The auditor only looks and marks her own check: she is never also a keeper or the confirmer, nor the other way round.
      if (on && which !== 'svcView' && (which === 'svcAudit' ? (w.svcKeeper || []).concat(w.svcLiew || []) : (w.svcAudit || [])).indexOf(sc) >= 0) return { ok: false, error: 'audit_both' };
      w[which] = (w[which] || []).filter(function (x) { return x !== sc; });
      if (on) w[which].push(sc);
      detail = (which === 'svcView' ? (on ? 'Pemerhati kenderaan: ' : 'Bukan pemerhati kenderaan lagi: ') : which === 'svcAudit' ? (on ? 'Juruaudit servis: ' : 'Bukan juruaudit servis lagi: ') : which === 'svcKeeper' ? (on ? 'Penjaga kenderaan: ' : 'Bukan penjaga kenderaan lagi: ') : (on ? 'Pengesah servis: ' : 'Bukan pengesah servis lagi: ')) + String(su.name).replace(/^'/, '') + ' (' + sc + ')';
    } else if (which === 'svcReady') {
      // Sedia untuk mula? (Brief_Servis_Kenderaan §7): the two ticks only the Owner can give: broken meters accepted as
      // "months only" (meter) and one practice round done (latihan). The other three are counted from the records.
      var rdE = String(req.estate || ''), rdI = String(req.item || '');
      if (ESTATES.indexOf(rdE) < 0) return { ok: false, error: 'bad_estates' };
      if (rdI !== 'meter' && rdI !== 'latihan') return { ok: false, error: 'unknown_switch' };
      w.svcReady = w.svcReady || {}; w.svcReady[rdE] = w.svcReady[rdE] || {};
      if (on) w.svcReady[rdE][rdI] = todayKL_(); else delete w.svcReady[rdE][rdI];
      detail = 'Sedia servis ' + rdE + ': ' + (rdI === 'meter' ? 'meter rosak ikut bulan sahaja' : 'latihan satu pusingan') + (on ? ' ✓' : ' dibuang');
    } else if (which === 'jentera') {
      // v1.113 (Handoff_Jentera_Peringkat_1 §1): the Jentera lines live at this estate (new look only).
      var je = String(req.estate || '');
      if (ESTATES.indexOf(je) < 0) return { ok: false, error: 'bad_estates' };
      w.jentera = (w.jentera || []).filter(function (x) { return x !== je; });
      if (on) w.jentera.push(je);
      detail = (on ? 'Jentera dibuka: ' : 'Jentera ditutup: ') + je;
    } else return { ok: false, error: 'unknown_switch' };
    setJson_('SWITCHES', w);
    logUser_(user, 'switch', { user_code: '-', name: '-' }, detail);
  } finally { lock.releaseLock(); }
  return adminSwitches_();
}


// ================= 1.128 Senarai & Pentadbiran, part 2 (Brief_Senarai_Susun_Semula, signed 13 Dec 2026) =================
// The Lists marks are worked out from records already in the book (Rule 3): nothing new is kept for them.
var LIST_SEEN_DAYS = 7;
function workerLastAtWork_(est) {
  var from = daysAgo_(60), last = {}, chit = '';
  standingRows_('FH_MUSTER', est).forEach(function (r) {
    var d = String(r.date).slice(0, 10);
    if (d < from) return;
    if (d > chit) chit = d;
    if (String(r.muster) === 'H' && (!last[r.worker_id] || d > last[r.worker_id])) last[r.worker_id] = d;
  });
  return { last: last, chit: chit };
}
function listMarksFor_(est) {
  var today = todayKL_(), out = { workers: { notSeen: [], waiting: [], noChit: null }, rates: { missing: [] }, machines: { noDriver: [] }, mills: { waiting: [] } };
  var st = workerStates_(est), lw = workerLastAtWork_(est);
  if (!lw.chit || lw.chit < daysAgo_(LIST_SEEN_DAYS)) out.workers.noChit = { since: lw.chit, days: lw.chit ? dayDiff_(lw.chit, today) : 60 };
  else standingRows_('LIST_PEOPLE', est).forEach(function (r) {
    if (String(r.active).toUpperCase() === 'N') return;
    var w = String(r.worker_id), o = st[w] || {};
    if (!onMuster_(o, today) || o.kind === 'refused') return;
    var ref = lw.last[w] || '';
    if (!ref && o.start && dayDiff_(o.start, today) < LIST_SEEN_DAYS) return;      // a new man, not 7 days yet
    var d = ref ? dayDiff_(ref, today) : 60;
    if (d >= LIST_SEEN_DAYS) out.workers.notSeen.push({ id: w, name: String(r.name), gang: String(r.gang || ''), days: d, last: ref });
  });
  out.workers.notSeen.sort(function (a, b) { return b.days - a.days; });
  Object.keys(st).forEach(function (w) {
    var o = st[w]; if (!o.pending || !o.line) return;
    out.workers.waiting.push({ id: w, name: String(o.line.name), kind: o.kind, days: dayDiff_(String(o.line.keyed_at).slice(0, 10), today) });
  });
  // A job keyed this month with no piece rate for it: the count only (the amounts stay with the Owner and HQ).
  var month = today.slice(0, 7), rated = {}, keyed = {};
  standingRows_('LIST_RATES', est).forEach(function (r) { rated[String(r.task_code)] = 1; });
  standingRows_('FH_WORK', est).forEach(function (r) {
    var c = String(r.task_code || ''), d = String(r.date).slice(0, 10);
    if (!c || d.slice(0, 7) !== month || rated[c] || !live_(r)) return;
    var k = keyed[c] || (keyed[c] = { task: c, n: 0, first: d });
    k.n++; if (d < k.first) k.first = d;
  });
  out.rates.missing = Object.keys(keyed).sort().map(function (c) { return keyed[c]; });
  try {
    (fleet_(est, new Date()) || []).forEach(function (u) {
      var L = u.last;
      if (L && L.date >= daysAgo_(3) && L.st === 'N') out.machines.noDriver.push({ reg: u.reg, kind: FLEET_BM[u.kind] || u.kind, days: L.days, since: L.since });
    });
  } catch (e) {}
  var reqs = {}, ord = [];
  standingRows_('MILL_LOG', est).slice().sort(function (a, b) { return String(a.keyed_at) < String(b.keyed_at) ? -1 : 1; }).forEach(function (r) {
    var k = String(r.kind);
    if (k === 'request') { reqs[r.id] = { name: String(r.name), state: 'request', from: String(r.keyed_at).slice(0, 10) }; ord.push(r.id); return; }
    if (reqs[String(r.ref)]) reqs[String(r.ref)].state = k;
  });
  ord.forEach(function (id) { var q = reqs[id]; if (q.state === 'request' || q.state === 'checked') out.mills.waiting.push({ name: q.name, state: q.state, days: dayDiff_(q.from, today) }); });
  return out;
}
function listMarks_(user, req) {
  var est = String(req.estate || '');
  if (['Owner', 'HQ', 'Clerk', 'Manager'].indexOf(user.role) < 0) return { ok: false, error: 'not_allowed' };
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  var m = listMarksFor_(est);
  m.ok = true; m.estate = est; m.at = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  return m;
}
// Each mark goes to the position that fixes it (Brief §3 rule 1), as one line on that person's Perlu tindakan.
function listTodo_(est, r, add, today) {
  if (['Clerk', 'Manager', 'Owner', 'HQ'].indexOf(r) < 0) return;
  var m = listMarksFor_(est), ws = m.workers.notSeen, wt = m.workers.waiting, rm = m.rates.missing, mw = m.mills.waiting;
  var names = function (a) { return a.slice(0, 4).map(function (x) { return x.name; }).join(', ') + (a.length > 4 ? ' +' + (a.length - 4) : ''); };
  if (r === 'Clerk' && ws.length) add({ id: 'LW:' + est + ':' + ws.length + ':' + ws[0].id, p: 2, ic: 'PK', bm: ws.length + ' pekerja tidak bekerja ' + LIST_SEEN_DAYS + ' hari · paling lama ' + ws[0].days + ' hari',
    en: ws.length + ' workers not at work for ' + LIST_SEEN_DAYS + ' days · oldest ' + ws[0].days + ' days', sub: names(ws) + ' · semak: berhenti, lari atau cuti?', go: '#workers' });
  if (r === 'Manager' && wt.length) { var ow = wt.reduce(function (a, x) { return Math.max(a, x.days); }, 0);
    add({ id: 'LP:' + est + ':' + wt.map(function (x) { return x.id; }).join(','), p: 2, ic: 'PK', bm: wt.length + ' perubahan pekerja menunggu lulus · ' + ow + ' hari',
      en: wt.length + ' worker changes waiting for approval · ' + ow + ' days', sub: names(wt), go: '#workers' }); }
  if (r === 'Owner' && rm.length) add({ id: 'LR:' + est + ':' + rm.map(function (x) { return x.task; }).join(','), p: 2, ic: 'KD', bm: rm.length + ' kerja tiada kadar · ' + est,
    en: rm.length + ' jobs keyed with no rate · ' + est, sub: rm.map(function (x) { return x.task + ' (' + x.n + ' kali sejak ' + shortD_(x.first) + ')'; }).join(', ') + ' · isi di LIST_RATES', go: '' });
  if (r === 'HQ' && mw.length) { var om = mw.reduce(function (a, x) { return Math.max(a, x.days); }, 0);
    add({ id: 'LM:' + est + ':' + mw.length, p: 2, ic: 'KL', bm: mw.length + ' permintaan kilang menunggu · ' + om + ' hari', en: mw.length + ' mill requests waiting · ' + om + ' days',
      sub: mw.map(function (x) { return x.name; }).join(', '), go: '#mills' }); }
}
// The User keeper: an HQ login the Owner names in Pengguna & PIN (switch userKeeper).
function userKeeper_(user) { return String(user.role) === 'HQ' && (switches_().userKeeper || []).indexOf(String(user.user_code)) >= 0 && !isTestCode_(user.user_code); }
var KEEPER_ACTIONS = { users: 1, userAdd: 1, userPin: 1, userDevice: 1, userUnlink: 1, userMove: 1, userName: 1, userOff: 1, userOn: 1, userSet: 1, userLog: 1 };
function keeperCheck_(user, req) {
  var a = String(req.action);
  if (!KEEPER_ACTIONS[a]) return 'not_allowed';
  var top = function (role) { return role === 'Owner' || role === 'HQ'; };
  if ((a === 'userAdd' || a === 'userSet') && (top(String(req.role)) || req.practice)) return 'not_allowed';
  if (a !== 'users' && a !== 'userAdd') {
    var t = readUsers_().list.find(function (u) { return u.user_code === String(req.code || ''); });
    if (!t) return 'no_user';
    if (t.user_code === String(user.user_code) || top(String(t.role))) return 'not_allowed';
  }
  return '';
}
// Problems: the newest step for each problem.
function problemStates_() {
  var out = {}, sh = book_().getSheetByName('PROBLEM_LOG');
  if (!sh || sh.getLastRow() < 2) return out;
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues(), h = v[0];
  var ir = h.indexOf('ref'), is = h.indexOf('state'), iv = h.indexOf('version'), ia = h.indexOf('answer');
  for (var i = 1; i < v.length; i++) {
    var k = String(v[i][ir]), prev = out[k], ans = ia >= 0 ? String(v[i][ia] || '') : '';
    // 1.135: an answer stays with its question when a later step (seen, fixed) is written
    out[k] = { state: String(v[i][is]), version: String(v[i][iv] || ''), answer: ans || (prev ? prev.answer : '') };
  }
  return out;
}
function adminProblemState_(user, req) {
  var state = String(req.state || ''), ver = String(req.fixedIn || '').replace(/[^0-9.]/g, '').slice(0, 12);   // req.version is the app's own version
  // 1.135 Bantuan: "answered" carries the reply to a typed question (Brief_Kenapa_Tak_Boleh_Kunci v1.1 §3A step 3)
  var answer = String(req.answer || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (state !== 'seen' && state !== 'fixed' && state !== 'answered') return { ok: false, error: 'bad_state' };
  if (state === 'fixed' && !ver) return { ok: false, error: 'need_version' };
  if (state === 'answered' && answer.length < 3) return { ok: false, error: 'need_answer' };
  var ids = (req.ids || []).map(function (x) { return String(x).slice(0, 80); }).filter(String).slice(0, 100);
  if (!ids.length) return { ok: false, error: 'nothing' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    var sh = roomTab_(book_(), 'PROBLEM_LOG'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), today = todayKL_();
    ids.forEach(function (id, i) {
      var row = { id: 'PB-' + now.replace(/\D/g, '') + '-' + i + '-' + Math.random().toString(36).slice(2, 6), date: today, company: '', estate: 'SDK', keyed_by: user.user_code,
        keyed_at: now, phone: String(req.phone || ''), status: 'active', replaces: '', received_at: now, ref: id, state: state, version: ver, answer: state === 'answered' ? answer : '' };
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    });
  } finally { lock.releaseLock(); }
  return adminProblems_();
}
// The sender sees his own reports and where each one stands.
function myReports_(user, req) {
  var ps = problemStates_(), out = [];
  readRows_('APP_ERROR', null).all.forEach(function (r) {
    if (String(r.keyed_by) !== String(user.user_code) || !/^(lapor|tanya)/.test(String(r.where))) return;
    var s1 = ps[String(r.id)], tanya = /^tanya/.test(String(r.where));   // 1.135 Bantuan: a typed question and its answer
    out.push({ id: String(r.id), kind: tanya ? 'tanya' : 'lapor', at: String(r.keyed_at || '').slice(0, 16), where: String(r.where).replace(/^(lapor|tanya)\s*[:·]?\s*/, ''), message: String(r.message || '').slice(0, 300),
      state: s1 ? s1.state : '', fixedIn: s1 && s1.state === 'fixed' ? s1.version : '', answer: s1 ? s1.answer || '' : '' });
  });
  out.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  return { ok: true, reports: out.slice(0, 20) };
}
// Rekod perubahan: every change to people's logins, switches, workers and mills, newest first. Read only.
function adminLog_(user, req) {
  var out = [], lg = usersBook_().getSheetByName(USERS_LOG_TAB);
  if (lg && lg.getLastRow() > 1) lg.getRange(2, 1, lg.getLastRow() - 1, USERS_LOG_COLS.length).getValues().forEach(function (r) {
    var a = String(r[3]);
    if (a === 'pins_wrong') return;
    out.push({ at: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm') : String(r[0]).replace(/^'/, ''), by: String(r[2]).replace(/^'/, ''),
      what: a === 'switch' || a === 'test_off' ? 'switch' : 'user', act: a, who: String(r[5]).replace(/^'/, ''), detail: String(r[6]).replace(/^'/, '') });
  });
  var un = {};
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  user.estates.forEach(function (e) {
    try { readRows_('WORKER_LOG', e).standing.forEach(function (r) { out.push({ at: String(r.keyed_at).slice(0, 16), by: un[r.keyed_by] || String(r.keyed_by), what: 'worker', act: String(r.kind), who: String(r.name), detail: e + (r.note ? ' · ' + String(r.note).slice(0, 80) : '') }); }); } catch (x) {}
    try { readRows_('MILL_LOG', e).standing.forEach(function (r) { out.push({ at: String(r.keyed_at).slice(0, 16), by: un[r.keyed_by] || String(r.keyed_by), what: 'mill', act: String(r.kind), who: String(r.name), detail: e + (r.note ? ' · ' + String(r.note).slice(0, 80) : '') }); }); } catch (x) {}
  });
  var what = String(req.what || '');
  if (what) out = out.filter(function (x) { return x.what === what; });
  out.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
  var page = Math.max(0, Number(req.page) || 0);
  return { ok: true, total: out.length, page: page, lines: out.slice(page * 100, page * 100 + 100) };
}

// ================= Clean start for the Sugut trial (v1.18) =================
/** Run ONCE from the script editor, the evening before the trial. Makes "E-Book LIVE sheet" with the
 *  same tabs and columns as the test sheet, and copies only the real things: the real users (no T- test
 *  people), the users log and the shared lists (LIST_...). No test records. The test sheet is kept as it
 *  is. Then the office writes into the new sheet, and records dated before LIVE_FROM are skipped. */
function setupLiveSheet() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SHEET_ID')) throw new Error('The live sheet is already set: ' + props.getProperty('SHEET_ID'));
  var LIVE_FROM = '2026-10-21';
  var src = SpreadsheetApp.openById(SHEET_ID);
  var dst = SpreadsheetApp.create('E-Book LIVE sheet');
  var first = dst.getSheets()[0], copied = {};
  src.getSheets().forEach(function (sh) {
    var name = sh.getName(), lastCol = sh.getLastColumn();
    if (name === 'Sheet1' || lastCol < 1) return;
    var head = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    var t = dst.insertSheet(name);
    t.getRange(1, 1, 1, head.length).setValues([head]);
    var keep = null;
    if (name === USERS_TAB) keep = function (r) { return !isTestCode_(r[0]); };
    else if (name === USERS_LOG_TAB || /^LIST_/.test(name)) keep = function () { return true; };
    var n = 0;
    if (keep && sh.getLastRow() > 1) {
      var rows = sh.getRange(2, 1, sh.getLastRow() - 1, lastCol).getDisplayValues().filter(keep);
      if (rows.length) {
        var rg = t.getRange(2, 1, rows.length, lastCol);
        rg.setNumberFormat('@');                 // kept as text, exactly as shown (dates never turn into dates)
        rg.setValues(rows); n = rows.length;
      }
    }
    copied[name] = n;
  });
  dst.deleteSheet(first);                        // the empty starting tab of the new file
  props.setProperty('SHEET_ID', dst.getId());
  props.setProperty('LIVE_FROM', LIVE_FROM);
  BOOK_ = null;
  logUser_({ user_code: 'SETUP', name: 'setupLiveSheet' }, 'live_sheet', { user_code: '-', name: '-' },
    'Clean sheet from ' + LIVE_FROM + '; copied ' + JSON.stringify(copied) + '; test sheet kept: ' + SHEET_ID);
  Logger.log('E-Book LIVE sheet: ' + dst.getUrl() + ' · copied ' + JSON.stringify(copied));
  return dst.getUrl();
}


// ---------------- v1.25 / v1.28 Pekerja masuk & keluar · worker changes ----------------
// Related parties (Related_Parties.md, 22 Oct 2026): the clerk keys new hire, resigned and absconded, each
// with a reason (absconded: the staff's explanation); the Pengurus approves (LULUS) or rejects (TOLAK, with
// why); after approval HQ (SDK) sees the whole trail and presses SELESAI when its part is done. Only name,
// job, gang, sex, worker code and dates (Rule 8). Nothing is deleted: each step is a new WORKER_LOG line.
// kind: new, resigned, absconded (the change, waiting) · approved, rejected (the Pengurus) · hq_done (HQ)
// · back (a mistake undone). not_absconded is the 1.25 word for rejected.
// v1.30 BETULKAN: fix (a name or sex correction waiting for HQ; name = the new name) · fix_ok / fix_no (HQ's answer,
// ref = the fix line). A fix keyed by HQ or the Owner is fix_ok at once. Worker codes never change.
var WORKER_KINDS = ['new', 'resigned', 'absconded', 'approved', 'rejected', 'not_absconded', 'hq_done', 'back', 'fix', 'fix_ok', 'fix_no'];
function workerRows_(estate) {
  return readRows_('WORKER_LOG', estate).standing.slice().sort(function (a, b) { return String(a.keyed_at) < String(b.keyed_at) ? -1 : String(a.keyed_at) > String(b.keyed_at) ? 1 : 0; });
}
// Where each worker stands now: kind '' (normal), new, resigned, absconded, gone (absconded, approved),
// refused (new hire rejected); pending = waiting for the Pengurus; line = the waiting change.
function workerStates_(estate) {
  var st = {};
  workerRows_(estate).forEach(function (r) {
    var w = String(r.worker_id), k = String(r.kind), o = st[w] || (st[w] = { kind: '', day: '', pending: false, start: '' });
    // v1.109 (Yu Chen, 26 Nov 2026, Meliau clerk's phone: 31 "Menunggu Pengurus" lines): a worker loaded from an old
    // book (keyed_by IMPORT) is history, already decided, so it never waits for the Pengurus (21 Oct rule: imported
    // records count in totals and history, not in lists to act on).
    if (k === 'new' && String(r.keyed_by) === 'IMPORT') { o.kind = ''; o.day = ''; o.pending = false; o.start = String(r.day); return; }
    if (k === 'new' || k === 'resigned' || k === 'absconded') {
      o.kind = k; o.day = String(r.day); o.pending = true; o.line = r; if (k === 'new') o.start = String(r.day);
    } else if (k === 'approved' && o.pending) {
      o.pending = false; o.approved = r;
      if (o.kind === 'absconded') o.kind = 'gone'; else if (o.kind === 'new') o.kind = '';
    } else if ((k === 'rejected' || k === 'not_absconded') && o.pending) {
      o.pending = false; o.kind = o.kind === 'new' ? 'refused' : ''; o.day = '';
    } else if (k === 'back') { o.kind = ''; o.day = ''; o.pending = false; }
  });
  return st;
}
function onMuster_(o, today) {
  if (!o) return true;
  if (o.kind === 'gone' || o.kind === 'refused') return false;
  if (o.kind === 'resigned' && !o.pending && o.day && o.day < today) return false;
  return true;
}
function workerRole_(user, what) {
  var r = user.role;
  if (what === 'see') return ['Owner', 'HQ', 'Clerk', 'Manager'].indexOf(r) >= 0;
  if (what === 'key') return r === 'Clerk' || r === 'Owner';
  if (what === 'approve') return r === 'Manager' || r === 'Owner';
  if (what === 'hq') return r === 'HQ' || r === 'Owner';
  if (what === 'fix') return r === 'Clerk' || r === 'HQ' || r === 'Owner';
  return false;
}
// v1.30: name / sex corrections waiting for HQ, newest last.
function workerFixes_(rows) {
  var open = {}, order = [];
  rows.forEach(function (r) {
    var k = String(r.kind);
    if (k === 'fix') { open[r.id] = r; order.push(r.id); }
    else if (k === 'fix_ok' || k === 'fix_no') delete open[String(r.ref)];
  });
  return order.filter(function (id) { return open[id]; }).map(function (id) { return open[id]; });
}
function workersRead_(user, req) {
  if (!workerRole_(user, 'see')) return { ok: false, error: 'not_allowed' };
  var est = String(req.estate || '');
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  var today = todayKL_(), st = workerStates_(est), gangs = {}, jobs = {};
  var people = standingRows_('LIST_PEOPLE', est).filter(function (r) { return String(r.active).toUpperCase() !== 'N'; }).map(function (r) {
    if (r.gang) gangs[r.gang] = true; if (r.job) jobs[r.job] = true;
    var o = st[r.worker_id] || {};
    return { id: String(r.worker_id), name: String(r.name), job: String(r.job), gang: String(r.gang), sex: String(r.sex),
             state: o.kind || '', day: o.day || '', pending: !!o.pending, start: o.start || '', onMuster: onMuster_(o, today), last: '' };
  });
  // 1.128 Senarai: each worker's last day at work (H on a chit) in the last 60 days, for the full list and its search.
  try { var lw = workerLastAtWork_(est); people.forEach(function (p) { p.last = lw.last[p.id] || ''; }); } catch (e) {}
  var names = {}, un = {};
  people.forEach(function (p) { names[p.id] = p.name; });
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  function who(c) { return un[c] || String(c || ''); }
  function line(r) { return r ? { id: r.id, kind: String(r.kind), day: String(r.day), note: String(r.note || ''), by: who(r.keyed_by), at: String(r.keyed_at).slice(0, 16) } : null; }
  var since = daysAgo_(62), rows = workerRows_(est), done = {}, of = {}, lastK = {};
  rows.forEach(function (r) {
    var k = String(r.kind);
    if (k === 'hq_done') done[String(r.note).split(' ')[0]] = r;
    if (k === 'new' || k === 'resigned' || k === 'absconded') lastK[r.worker_id] = k;
    if (k === 'approved' || k === 'rejected' || k === 'not_absconded') of[r.id] = k === 'not_absconded' ? 'absconded' : (lastK[r.worker_id] || 'absconded');
  });
  var changes = rows.filter(function (r) { return String(r.date) >= since || String(r.keyed_at).slice(0, 10) >= since; }).map(function (r) {
    return { id: r.id, worker: String(r.worker_id), name: names[r.worker_id] || String(r.name), kind: String(r.kind), of: of[r.id] || '', day: String(r.day), note: String(r.note || ''), by: who(r.keyed_by), at: String(r.keyed_at).slice(0, 16), done: !!done[r.id],
             fix: String(r.kind) === 'fix' ? { from: String(r.old_name || ''), to: String(r.name), fromSex: String(r.old_sex || ''), toSex: String(r.new_sex || '') } : null };
  }).reverse().slice(0, 80);
  // The staff's "Mungkin lari?" flags of the last 14 days for workers still on the muster and not already keyed.
  var flags = [], seenF = {}, f14 = daysAgo_(14), lastH = {};
  standingRows_('FH_MUSTER', est).forEach(function (r) { if (r.muster === 'H' && String(r.date) >= f14 && (!lastH[r.worker_id] || r.date > lastH[r.worker_id])) lastH[r.worker_id] = String(r.date); });
  standingRows_('FH_ALERT', est).forEach(function (r) {
    if (String(r.kind) !== 'absent3' || String(r.date) < f14) return;
    var w = String(r.ref), o = st[w];
    if (lastH[w] && lastH[w] > String(r.date)) { delete seenF[w]; return; }      // he came back to work: the flag goes by itself
    if (o && (o.kind === 'absconded' || o.kind === 'gone' || o.kind === 'resigned')) return;
    if (!names[w]) return;
    seenF[w] = { worker: w, name: names[w], date: String(r.date), detail: String(r.detail || ''), by: who(r.keyed_by) };
  });
  Object.keys(seenF).forEach(function (k) { flags.push(seenF[k]); });
  // Waiting for the Pengurus: every kind, with its reason.
  var pending = Object.keys(st).filter(function (w) { return st[w].pending && st[w].line; }).map(function (w) {
    var o = st[w], l = o.line;
    return { worker: w, name: names[w] || String(l.name), kind: o.kind, day: o.day, note: String(l.note || ''), by: who(l.keyed_by), at: String(l.keyed_at).slice(0, 16) };
  });
  // HQ (SDK): every approval not yet marked SELESAI, with the whole trail.
  var hq = [];
  var lastChange = {};
  rows.forEach(function (r) {
    var k = String(r.kind), w = String(r.worker_id);
    if (k === 'new' || k === 'resigned' || k === 'absconded') lastChange[w] = r;
    if (k === 'approved' && !done[r.id] && lastChange[w]) {
      var c = lastChange[w];
      hq.push({ ref: r.id, worker: w, name: names[w] || String(c.name), kind: String(c.kind), day: String(c.day), reason: String(c.note || ''),
        keyed: line(c), approved: line(r) });
    }
  });
  var fixes = workerFixes_(rows).map(function (r) {
    return { ref: r.id, worker: String(r.worker_id), oldName: String(r.old_name || ''), newName: String(r.name), oldSex: String(r.old_sex || ''), newSex: String(r.new_sex || ''),
             note: String(r.note || ''), by: who(r.keyed_by), at: String(r.keyed_at).slice(0, 16) };
  });
  return { ok: true, estate: est, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), people: people, changes: changes,
           flags: flags, pending: pending, hq: hq, fixes: fixes, gangs: Object.keys(gangs).sort(), jobs: Object.keys(jobs).sort(),
           can: { key: workerRole_(user, 'key'), approve: workerRole_(user, 'approve'), hq: workerRole_(user, 'hq'), fix: workerRole_(user, 'fix') } };
}
// A new worker code when the clerk has none yet: estate + B (baru) + yymm + 2 digits, e.g. SSGTB261001.
function newWorkerCode_(est, taken) {
  var ym = todayKL_().slice(2, 7).replace('-', '');
  for (var n = 1; n < 100; n++) { var c = est + 'B' + ym + ('0' + n).slice(-2); if (!taken[c]) return c; }
  throw new Error('no_worker_code');
}
function workersAction_(user, req) {
  var est = String(req.estate || '');
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  var a = String(req.action);
  var need = a === 'workerAnswer' ? 'approve' : a === 'workerDone' || a === 'workerFixAnswer' ? 'hq' : a === 'workerFix' ? 'fix' : 'key';
  if (!workerRole_(user, need)) return { ok: false, error: 'not_allowed' };
  var day = String(req.day || ''), note = String(req.note || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if ((a === 'workerAdd' || a === 'workerLeave') && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return { ok: false, error: 'bad_date' };
  if ((a === 'workerAdd' || a === 'workerLeave') && note.length < 3) return { ok: false, error: 'need_reason' };
  if (a === 'workerAnswer' && !req.ok && note.length < 3) return { ok: false, error: 'need_reason' };
  if (a === 'workerFix' && note.length < 3) return { ok: false, error: 'need_reason' };
  if (a === 'workerFixAnswer' && !req.ok && note.length < 3) return { ok: false, error: 'need_reason' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), today = todayKL_();
    var people = readRows_('LIST_PEOPLE', null).all, taken = {};
    people.forEach(function (r) { taken[String(r.worker_id)] = r; });
    var byId = {};
    standingRows_('LIST_PEOPLE', est).forEach(function (r) { byId[String(r.worker_id)] = r; });
    var est0 = ESTATE_COMPANY[est] || '', seq = 0;
    function put(tab, fields) {
      var sh = roomTab_(ss, tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = Object.assign({ id: 'WK-' + est + '-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6) + (seq++), date: today, company: est0, estate: est,
        keyed_by: user.user_code, keyed_at: now, phone: String(req.phone || ''), status: 'active', replaces: '', received_at: now }, fields);
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
      return row;
    }
    var st = workerStates_(est);
    function reply_(done, extra) { return Object.assign(workersRead_(user, { estate: est }), { done: done }, extra || {}); }
    if (a === 'workerAdd') {
      var name = String(req.name || '').replace(/\s+/g, ' ').trim();
      if (name.length < 2 || name.length > 60) return { ok: false, error: 'bad_name' };
      var sex = String(req.sex || '');
      if (sex !== 'M' && sex !== 'F') return { ok: false, error: 'bad_sex' };
      var gang = String(req.gang || '').trim().slice(0, 40);
      if (!gang) return { ok: false, error: 'bad_gang' };
      var code = String(req.code || '').toUpperCase().replace(/\s+/g, '');
      if (code && !/^[A-Z0-9-]{4,20}$/.test(code)) return { ok: false, error: 'bad_code' };
      if (code && taken[code]) return { ok: false, error: 'code_used' };
      if (!code) code = newWorkerCode_(est, taken);
      put('LIST_PEOPLE', { worker_id: code, name: name, job: String(req.job || gang).slice(0, 40), gang: gang, sex: sex, mandor: '', active: 'Y' });
      put('WORKER_LOG', { worker_id: code, name: name, kind: 'new', day: day, note: note });
      return reply_('new', { code: code, name: name });
    }
    var w = String(req.worker || ''), p = byId[w];
    // v1.30 BETULKAN: the new worker line replaces the old one (nothing deleted); the code stays the same.
    function applyFix(row, newName, newSex) {
      put('LIST_PEOPLE', { worker_id: String(row.worker_id), name: newName, job: String(row.job || ''), gang: String(row.gang || ''), sex: newSex,
        mandor: String(row.mandor || ''), active: String(row.active || 'Y'), replaces: row.id });
    }
    if (a === 'workerFix') {
      if (!p) return { ok: false, error: 'no_worker' };
      var nn = String(req.name || '').replace(/\s+/g, ' ').trim(), ns = String(req.sex || '');
      if (nn.length < 2 || nn.length > 60) return { ok: false, error: 'bad_name' };
      if (ns !== 'M' && ns !== 'F') return { ok: false, error: 'bad_sex' };
      if (nn === String(p.name) && ns === String(p.sex)) return { ok: false, error: 'no_change' };
      if (workerFixes_(workerRows_(est)).some(function (r) { return String(r.worker_id) === w; })) return { ok: false, error: 'already' };
      var fx = put('WORKER_LOG', { worker_id: w, name: nn, kind: 'fix', day: today, note: note, old_name: String(p.name), old_sex: String(p.sex), new_sex: ns });
      if (user.role === 'HQ' || user.role === 'Owner') {          // HQ's own fix needs no second check
        put('WORKER_LOG', { worker_id: w, name: nn, kind: 'fix_ok', day: today, note: '', ref: fx.id, answered_by: user.user_code, answered_at: now });
        applyFix(p, nn, ns);
        return reply_('fix_ok');
      }
      return reply_('fix');
    }
    if (a === 'workerFixAnswer') {
      var fref = String(req.ref || ''), f0 = workerFixes_(workerRows_(est)).find(function (r) { return r.id === fref; });
      if (!f0) return { ok: false, error: 'nothing_waiting' };
      var pw = byId[String(f0.worker_id)];
      if (!pw) return { ok: false, error: 'no_worker' };
      put('WORKER_LOG', { worker_id: String(f0.worker_id), name: String(f0.name), kind: req.ok ? 'fix_ok' : 'fix_no', day: today, note: note, ref: fref, answered_by: user.user_code, answered_at: now });
      if (req.ok) applyFix(pw, String(f0.name), String(f0.new_sex));
      return reply_(req.ok ? 'fix_ok' : 'fix_no');
    }
    if (a === 'workerDone') {
      var ref = String(req.ref || '');
      var appr = workerRows_(est).find(function (r) { return r.id === ref && String(r.kind) === 'approved'; });
      if (!appr) return { ok: false, error: 'nothing_waiting' };
      if (workerRows_(est).some(function (r) { return String(r.kind) === 'hq_done' && String(r.note).split(' ')[0] === ref; })) return { ok: false, error: 'already' };
      put('WORKER_LOG', { worker_id: String(appr.worker_id), name: String(appr.name), kind: 'hq_done', day: today, note: (ref + ' ' + note).trim() });
      return reply_('hq_done');
    }
    if (!p) return { ok: false, error: 'no_worker' };
    var o = st[w] || {};
    if (a === 'workerLeave') {
      var kind = String(req.kind || '');
      if (kind !== 'resigned' && kind !== 'absconded') return { ok: false, error: 'bad_kind' };
      if (o.pending || o.kind === 'gone' || o.kind === 'refused') return { ok: false, error: 'already' };
      if (kind === 'absconded' && day > today) return { ok: false, error: 'bad_date' };
      put('WORKER_LOG', { worker_id: w, name: String(p.name), kind: kind, day: day, note: note });
      return reply_(kind);
    }
    if (a === 'workerAnswer') {
      if (!o.pending) return { ok: false, error: 'nothing_waiting' };
      put('WORKER_LOG', { worker_id: w, name: String(p.name), kind: req.ok ? 'approved' : 'rejected', day: o.day, note: note, answered_by: user.user_code, answered_at: now });
      return reply_(req.ok ? 'approved' : 'rejected');
    }
    if (a === 'workerBack') {
      if (!o.kind && !o.pending) return { ok: false, error: 'nothing_to_undo' };
      put('WORKER_LOG', { worker_id: w, name: String(p.name), kind: 'back', day: today, note: note });
      return reply_('back');
    }
    return { ok: false, error: 'unknown_action' };
  } finally { lock.releaseLock(); }
}

// ---------------- v1.29 Kilang & pusat kumpulan baru · new mill or collecting centre ----------------
// Related parties (Related_Parties.md, 22 Oct 2026): the clerk asks on behalf of the Pengurus; HQ (SDK)
// checks (SEMAK); the Account & Finance Executive approves and opens it (LULUS · BUKA); the Owner can do
// either step. Until it is open, the staff keys the lorry as "Lain-lain". The mills are a shared list in
// the office sheet (LIST_MILLS), not in the app's code. Nothing is deleted: each step is a new MILL_LOG line.
// kind: request · checked · approved (opened) · rejected (at either step).
var FINANCE_POS = 'Account & Finance Executive';
function millRole_(user, what) {
  var r = user.role, fin = String(user.position || '').replace(/^'/, '') === FINANCE_POS;
  if (what === 'see') return ['Owner', 'HQ', 'Clerk', 'Manager', 'Staff'].indexOf(r) >= 0;
  if (what === 'ask') return r === 'Clerk' || r === 'Manager' || r === 'Owner';
  if (what === 'check') return r === 'Owner' || (r === 'HQ' && !fin);
  if (what === 'approve') return r === 'Owner' || (r === 'HQ' && fin);
  return false;
}
function millName_(n) { return String(n || '').replace(/\s+/g, ' ').trim(); }
function millsRead_(user, req) {
  if (!millRole_(user, 'see')) return { ok: false, error: 'not_allowed' };
  var est = String(req.estate || '');
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  var mills = standingRows_('LIST_MILLS', est).filter(function (r) { return String(r.active).toUpperCase() !== 'N'; })
    .map(function (r) { return { name: String(r.name), kind: String(r.kind || ''), location: String(r.location || '') }; });
  var out = { ok: true, estate: est, mills: mills };
  if (user.role === 'Staff') return out;
  var un = {};
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  function who(c) { return un[c] || String(c || ''); }
  var reqs = {}, order = [];
  standingRows_('MILL_LOG', est).slice().sort(function (a, b) { return String(a.keyed_at) < String(b.keyed_at) ? -1 : 1; }).forEach(function (r) {
    var k = String(r.kind), step = { kind: k, by: who(r.keyed_by), at: String(r.keyed_at).slice(0, 16), note: String(r.note || '') };
    if (k === 'request') { reqs[r.id] = { ref: r.id, name: String(r.name), type: String(r.mill_kind || ''), location: String(r.location || ''), note: String(r.note || ''), state: 'request', steps: [step] }; order.push(r.id); return; }
    var q = reqs[String(r.ref)]; if (!q) return;
    q.steps.push(step);
    q.state = k;
  });
  var since = daysAgo_(62);
  out.requests = order.map(function (k) { return reqs[k]; }).filter(function (q) { return q.state === 'request' || q.state === 'checked' || q.steps[q.steps.length - 1].at.slice(0, 10) >= since; }).reverse();
  out.can = { ask: millRole_(user, 'ask'), check: millRole_(user, 'check'), approve: millRole_(user, 'approve') };
  return out;
}
function millsAction_(user, req) {
  var est = String(req.estate || ''), a = String(req.action);
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  var need = a === 'millAsk' ? 'ask' : a === 'millCheck' ? 'check' : a === 'millApprove' ? 'approve' : '';
  if (!need) return { ok: false, error: 'unknown_action' };
  if (!millRole_(user, need)) return { ok: false, error: 'not_allowed' };
  var note = String(req.note || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (a !== 'millAsk' && !req.ok && note.length < 3) return { ok: false, error: 'need_reason' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), today = todayKL_(), seq = 0;
    function put(tab, fields) {
      var sh = roomTab_(ss, tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = Object.assign({ id: 'ML-' + est + '-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6) + (seq++), date: today, company: ESTATE_COMPANY[est] || '', estate: est,
        keyed_by: user.user_code, keyed_at: now, phone: String(req.phone || ''), status: 'active', replaces: '', received_at: now }, fields);
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
      return row;
    }
    function reply_(done) { return Object.assign(millsRead_(user, { estate: est }), { done: done }); }
    var have = {};
    standingRows_('LIST_MILLS', est).forEach(function (r) { have[millName_(r.name).toLowerCase()] = true; });
    var log = standingRows_('MILL_LOG', est);
    if (a === 'millAsk') {
      var name = millName_(req.name);
      if (name.length < 2 || name.length > 50) return { ok: false, error: 'bad_name' };
      var type = String(req.type || '');
      if (type !== 'mill' && type !== 'cc') return { ok: false, error: 'bad_type' };
      if (note.length < 3) return { ok: false, error: 'need_reason' };
      if (have[name.toLowerCase()]) return { ok: false, error: 'already_open' };
      var open = log.filter(function (r) { return String(r.kind) === 'request' && millName_(r.name).toLowerCase() === name.toLowerCase(); })
        .some(function (r) { return !log.some(function (x) { return String(x.ref) === r.id && /^(approved|rejected)$/.test(String(x.kind)); }); });
      if (open) return { ok: false, error: 'already' };
      put('MILL_LOG', { ref: '', name: name, mill_kind: type, location: String(req.location || '').trim().slice(0, 80), kind: 'request', note: note });
      return reply_('request');
    }
    var ref = String(req.ref || ''), q = log.find(function (r) { return r.id === ref && String(r.kind) === 'request'; });
    if (!q) return { ok: false, error: 'nothing_waiting' };
    var steps = log.filter(function (r) { return String(r.ref) === ref; }).sort(function (x, y) { return String(x.keyed_at) < String(y.keyed_at) ? -1 : 1; });
    var last = steps.length ? String(steps[steps.length - 1].kind) : 'request';
    if (a === 'millCheck') {
      if (last !== 'request') return { ok: false, error: 'nothing_waiting' };
      put('MILL_LOG', { ref: ref, name: String(q.name), mill_kind: String(q.mill_kind), location: String(q.location || ''), kind: req.ok ? 'checked' : 'rejected', note: note });
      return reply_(req.ok ? 'checked' : 'rejected');
    }
    // millApprove: only after HQ has checked; the same person does not check and approve (except the Owner).
    if (last !== 'checked') return { ok: false, error: last === 'request' ? 'not_checked' : 'nothing_waiting' };
    if (user.role !== 'Owner' && String(steps[steps.length - 1].keyed_by) === user.user_code) return { ok: false, error: 'same_person' };
    put('MILL_LOG', { ref: ref, name: String(q.name), mill_kind: String(q.mill_kind), location: String(q.location || ''), kind: req.ok ? 'approved' : 'rejected', note: note });
    if (req.ok && !have[millName_(q.name).toLowerCase()]) put('LIST_MILLS', { name: String(q.name), kind: String(q.mill_kind), location: String(q.location || ''), note: 'MILL_LOG ' + ref, active: 'Y' });
    return reply_(req.ok ? 'approved' : 'rejected');
  } finally { lock.releaseLock(); }
}
// Run once per sheet (Owner, from the script editor): puts the mills the app knew in its code into
// LIST_MILLS, so the list lives in the office sheet. A mill already on the list is not added again.
function seedMills() {
  var start = { SSGT: [['Boustead (BOU)', 'mill'], ['Sri Kamusan CC (SKCC)', 'cc'], ['SKPOM', 'mill'], ['Fortuna', 'mill'], ['Sinar C', 'cc']] };
  var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), n = 0;
  ROWS_MEMO_ = null;
  Object.keys(start).forEach(function (est) {
    var have = {};
    standingRows_('LIST_MILLS', est).forEach(function (r) { have[millName_(r.name).toLowerCase()] = true; });
    var sh = roomTab_(ss, 'LIST_MILLS'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    start[est].forEach(function (m, i) {
      if (have[m[0].toLowerCase()]) return;
      var row = { id: 'ML-' + est + '-SEED-' + (i + 1), date: now.slice(0, 10), company: ESTATE_COMPANY[est] || '', estate: est, keyed_by: 'SEED', keyed_at: now, phone: '', status: 'active', replaces: '',
        received_at: now, name: m[0], kind: m[1], location: '', note: 'From the Sugut FFB tonnage file 2026', active: 'Y' };
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); n++;
    });
  });
  Logger.log('seedMills: ' + n + ' added');
  return n;
}

// ---------------- v1.31 Perlu tindakan · the home screen's to-do list ----------------
// Agreed 22 Oct 2026 (Field & Harvest Brief, "B · Perlu tindakan"; Related_Parties.md). One list per person,
// gathered from what is already keyed; nothing new is keyed except the Pengurus's direction on the staff's
// explanation. Each line: { id, p (1 red, 2 amber, 3 blue, 4 green), ic, bm, en, sub, go (screen) }.
// Lines the phone knows better by itself (today's chit, records not sent) are added on the phone.
var ROUND_LATE_DAYS = 15;
var TICKET_BY = '10:00';       // v1.54: the ticket is keyed by 10:00 am the day after the lorry (Yu Chen, 11 Nov 2026)
// The day a lorry's ticket is due: the next day; Saturday's lorry on Monday (the clerk does not work Sunday).
function ticketDue_(d) {
  var p = String(d).slice(0, 10).split('-'), x = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])));
  x.setUTCDate(x.getUTCDate() + (x.getUTCDay() === 6 ? 2 : 1));
  return x.toISOString().slice(0, 10);
}
var LORRY_MT = 8;             // v1.33: a full Sugut lorry (Yu Chen, 22 Oct 2026)
// v1.111 (Brief_Lori_Meliau, Yu Chen 27 Nov 2026 "sign … lorry"): an estate with a lorry of its own (LIST_MACHINES, kind
// lori, serves = that estate) sends it out as routine (Meliau: 2–4 trips a day), so the ramp line never says "panggil
// lori" there and a full load is that lorry's own ("8 TON" in its model). Estates with no lorry serving them (Sugut) and
// lorries with serves empty keep today's lines and 8 t.
function ownLorries_(est) {
  var out = [];
  try {
    machRows_().forEach(function (r) {
      if (!/^lor/i.test(String(r.kind || '')) || String(r.status) === 'disposed' || r.gone) return;
      var sv = String(r.serves || '').toUpperCase().split(/[\s,;\/]+/).filter(String);
      if (r.moved ? !sv.length || r.loc !== est : sv.indexOf(est) < 0) return;   // an estate's own lorry that was moved is the new estate's own
      var m = /([\d.]+)\s*TON/i.exec(String(r.model || '')), mt = m ? Number(m[1]) : LORRY_MT;
      out.push({ reg: String(r.reg_no || ''), mt: mt > 0 ? mt : LORRY_MT });
    });
  } catch (e) {}
  return out;
}        // lists/tasks.js: a lot is ready again after 10 days, late after 15
var EXPLAIN_KINDS = { grading: 1, ramp: 1, field: 1, jobask: 1, sunask: 1 };   // v1.41 sunask: Sunday work outside crop / manuring / CPS, approved by SDK (HQ)   // v1.36 jobask: other work outside the main jobs (LULUS / TOLAK)
function dayAdd_(d, n) { var p = String(d).slice(0, 10).split('-'), x = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n)); return x.toISOString().slice(0, 10); }
function dayDiff_(a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5); }
function shortD_(iso) { return String(iso || '').slice(8, 10) + '/' + String(iso || '').slice(5, 7); }
// v1.40 E · Rancang & sahkan: the leave-day plans of an estate (standing FH_PLAN rows by plan), each with
// whether its day has a chit now (confirmed) and how many people differ from the plan.
var PLAN_STUCK_DAYS = 3, PLAN_SHOW_DAYS = 14;
function plans_(est, withDiff) {
  var by = {}, from = daysAgo_(PLAN_SHOW_DAYS);
  standingRows_('FH_PLAN', est).forEach(function (r) {
    if (String(r.date) < from) return;
    var p = by[r.chit] || (by[r.chit] = { plan: String(r.chit), date: String(r.date), by: String(r.keyed_by), at: String(r.keyed_at), n: 0, rows: [] });
    if (r.muster === 'H') p.n++;
    p.rows.push(r);
  });
  var list = Object.keys(by).map(function (k) { return by[k]; });
  if (!list.length) return [];
  var days = {}; list.forEach(function (p) { days[p.date] = true; });
  var chits = standingRows_('FH_CHIT', est).filter(function (x) { return days[String(x.date)]; }), musters = null;
  list.forEach(function (p) {
    var c = chits.filter(function (x) { return String(x.date) === p.date; })[0];
    p.done = !!c; p.doneAt = c ? String(c.keyed_at) : '';
    if (!c || !withDiff || String(p.doneAt).slice(0, 10) < daysAgo_(2)) return;
    if (!musters) musters = standingRows_('FH_MUSTER', est).filter(function (m) { return days[String(m.date)]; });
    var real = {}; musters.forEach(function (m) { if (String(m.date) === p.date) real[m.worker_id] = m; });
    var diff = 0, seen = {};
    p.rows.forEach(function (r) {
      seen[r.worker_id] = true;
      var m = real[r.worker_id];
      if (!m || m.muster !== r.muster || m.task_code !== r.task_code || String(m.block) !== String(r.block)) diff++;
    });
    Object.keys(real).forEach(function (w) { if (!seen[w] && real[w].muster === 'H') diff++; });
    p.diff = diff;
  });
  return list;
}
function planAsks_(alerts, est) {
  if (!alerts.some(function (a) { return a.kind === 'jobask' && /^PL-/.test(String(a.ref)); })) return alerts;
  var live = {}, newest = {};
  standingRows_('FH_PLAN', est).forEach(function (x) { live[x.chit] = true; });
  // Newest by when the office received it (a change keyed offline can arrive after the Pengurus's answer).
  function when(a) { return String(a.received_at || a.keyed_at || ''); }
  alerts.forEach(function (a) { if (a.kind === 'jobask' && /^PL-/.test(String(a.ref)) && (!newest[a.ref] || when(a) > when(newest[a.ref]))) newest[a.ref] = a; });
  return alerts.filter(function (a) { return !(a.kind === 'jobask' && /^PL-/.test(String(a.ref))) || (live[a.ref] && newest[a.ref] === a); });
}
// v1.94 Membaja (Brief_Membaja_Rupa_Baru, signed 24 Nov 2026; Yu Chen: "dose and variety of fertilizer in the programme
// cannot be change unless aprroval from the owner"). A change asked on the chit (alert kind "doseask") is the Owner's alone
// to answer, LULUS / TOLAK; the Pengurus and HQ are told, and the staff sees the answer. A LULUS carries the new dose to the
// staff's phone (item.dose), where Kerja uses it. The storekeeper (Clerk) sees what to hand out today, and what came back.
function manTodo_(alerts, est, r, un, add, today) {
  alerts.filter(function (a) { return a.kind === 'doseask' && String(a.date) >= daysAgo_(14); }).forEach(function (a) {
    var m = /→ (.+) ([\d.]+) kg$/.exec(String(a.detail || '')), fert = m ? m[1] : '', dose = m ? Number(m[2]) : 0, who = un[a.keyed_by] || '';
    if (!a.direction) {
      if (r === 'Owner') add({ id: 'DA:' + a.id, p: 1, ic: 'BJ', bm: a.detail, en: 'Fertiliser / dose change to approve', sub: shortD_(a.date) + ' · ' + who + ' · sebab: ' + String(a.staff_note).slice(0, 90) + ' · LULUS / TOLAK', go: 'jobok', ref: a.id });
      else if (r === 'Manager' || r === 'HQ' || r === 'Staff') add({ id: 'DW:' + a.id, p: 3, ic: 'BJ', bm: 'Menunggu Pemilik: ' + a.detail, en: 'Waiting for the Owner', sub: shortD_(a.date) + ' · ' + who + ' · sementara itu ikut program', go: '' });
      return;
    }
    if (String(a.keyed_at).slice(0, 10) < daysAgo_(3)) return;
    var ok = /^LULUS/.test(String(a.direction));
    if (r === 'Staff' || r === 'Manager' || r === 'HQ') add({ id: 'DD:' + a.id, p: ok ? 3 : 2, ic: 'BJ', bm: (ok ? 'Diluluskan: ' : 'Ditolak: ') + a.detail, en: ok ? 'Dose change approved' : 'Dose change rejected',
      sub: shortD_(a.date) + ' · ' + a.direction + ' (' + (a.direction_by || 'Pemilik') + ')', go: '', dose: { chit: String(a.ref), block: String(a.block), fert: fert, dose: dose, ok: ok } });
  });
  if (r !== 'Clerk' && r !== 'Owner') return;
  var by = {};
  standingRows_('FH_MATERIAL', est).filter(function (x) { return String(x.date).slice(0, 10) === today; }).forEach(function (x) {
    var k = x.chit + '|' + x.block, o = by[k] = by[k] || { block: x.block, mat: '', bawa: 0, pulang: null, why: '', who: x.keyed_by, at: String(x.keyed_at).slice(11, 16) };
    if (x.kind === 'bawa') { o.bawa += Number(x.bags) || 0; o.mat = o.mat || x.material; }
    if (x.kind === 'pulang') { o.pulang = Number(x.bags) || 0; o.why = x.reason; }
  });
  Object.keys(by).forEach(function (k) {
    var o = by[k]; if (!o.bawa) return;
    add({ id: 'MB:' + k, p: 3, ic: 'ST', bm: 'Bawa dari stor: Membaja Blk ' + o.block + ' · ' + o.bawa + ' beg ' + o.mat, en: 'From the store: manuring Blk ' + o.block + ' · ' + o.bawa + ' bags',
      sub: (un[o.who] || '') + ' · ' + o.at + (o.pulang == null ? ' · pulang: selepas kerja petang' : ' · pulang ' + o.pulang + ' beg' + (o.why ? ' (' + o.why + ')' : '')), go: '' });
  });
}
// v1.95 Tuai & kutip (Brief_Tuai_Kutip_Rupa_Baru, signed by Yu Chen 24 Nov 2026: "Havest bunches and evacuate ffb to
// ramp is separate matter"; "each day need to knw which lot been delivery to ramp which lot no yet"). Read from the job
// lines' lot-by-lot progress keyed in the new look: the harvest (HA) says whether each lot is harvested out, the tractor
// (ITF) whether its fruit reached the ramp ("2-1 siap, 2-2 belum (traktor rosak), 2-3 tidak pergi (tak sempat)").
// Hari ini gets the last work day's lots, at the ramp or still in the block, for every position. A lot not harvested out
// is a line for the staff and the Pengurus (HQ and the Owner see it), red from the second day. Fruit still in the block
// keeps the 11 Nov rule (lines FC, FO, FM, FW), which now names each lot and its reason. Old-look days carry no lots.
function lotProg_(p) {
  var out = {};
  String(p || '').split(', ').forEach(function (x) { var m = /^([\w\-\/]+) (siap|belum|tidak pergi)(?: \((.*)\))?$/.exec(x); if (m) out[m[1]] = { s: m[2], why: m[3] || '' }; });
  return out;
}
function tuaiState_(est) {
  var from = daysAgo_(14), days = {}, open = { HA: {}, COL: {} };
  standingRows_('FH_JOBDAY', est).forEach(function (r) {
    var d = String(r.date).slice(0, 10);
    if (d < from || (r.task_code !== HARVEST_CODE && r.task_code !== 'ITF') || !r.progress) return;
    var lp = lotProg_(r.progress), k = r.task_code === HARVEST_CODE ? 'HA' : 'COL';
    if (!Object.keys(lp).length) return;
    var dd = days[d] = days[d] || { HA: {}, COL: {} };
    Object.keys(lp).forEach(function (l) { dd[k][l] = { s: lp[l].s, why: lp[l].why, block: String(r.block || '') }; });
  });
  var dates = Object.keys(days).sort();
  ['HA', 'COL'].forEach(function (k) {
    dates.forEach(function (d) {
      Object.keys(days[d][k]).forEach(function (l) {
        var x = days[d][k][l], o = open[k][l];
        if (x.s === 'siap') delete open[k][l];
        else open[k][l] = { since: o ? o.since : d, why: x.why, block: x.block };
      });
    });
  });
  return { days: days, last: dates[dates.length - 1] || '', open: open };
}
function tuaiTodo_(est, r, add, today) {
  var t = tuaiState_(est);
  if (!t.last) return;
  var bl = null;
  try { bl = backlog(est); } catch (e) { bl = { field: [], ramp: {}, fieldTotal: 0 }; }
  var fl = {};
  (bl.field || []).forEach(function (x) { fl[String(x.lot)] = (fl[String(x.lot)] || 0) + Number(x.bunches || 0); });
  var d = t.days[t.last], lots = {};
  Object.keys(d.COL).concat(Object.keys(d.HA)).forEach(function (l) { lots[l] = (d.COL[l] || d.HA[l]).block; });
  var parts = Object.keys(lots).sort().map(function (l) {
    var c = d.COL[l], n = fl[l] || 0;
    return 'Blk ' + lots[l] + ' ' + l + (n > 0 ? ': DI BLOK ' + n + ' tandan' + (c && c.s !== 'siap' ? ' (' + c.why + ')' : '') : ': sampai ramp ✓');
  });
  if (parts.length) add({ id: 'TL:' + t.last, p: 4, ic: 'TU', bm: 'Petak ' + shortD_(t.last) + ' · buah di mana', en: 'Lots of ' + shortD_(t.last) + ' · where the fruit is',
    sub: parts.join(' · ') + ' · jumlah: ' + Number((bl.ramp || {}).bunches || 0) + ' tandan di ramp menunggu lori, ' + Number(bl.fieldTotal || 0) + ' di blok', go: '' });
  Object.keys(t.open.HA).sort().forEach(function (l) {
    var x = t.open.HA[l], days = dayDiff_(x.since, today), late = days >= 2;
    var line = { id: 'TH:' + l + ':' + x.since, ic: 'TU', bm: 'Blk ' + x.block + ' petak ' + l + ' belum habis dituai' + (x.why ? ' · ' + x.why : ''), en: 'Block ' + x.block + ' lot ' + l + ' not harvested out',
      sub: 'sejak ' + shortD_(x.since) + (late ? ' · ' + days + ' hari' : '') + ' · masuk chit Menuai sehingga HABIS', go: '' };
    if (r === 'Staff') add(Object.assign({ p: late ? 1 : 2 }, line));
    if (r === 'Manager') add(Object.assign({ p: late ? 1 : 3 }, line, late ? { sub: line.sub + ' · beri arahan kepada Staf' } : {}));
    if (r === 'HQ' || r === 'Owner') add(Object.assign({ p: late ? 2 : 4 }, line));
  });
}
// v1.109: the names on a to-do line follow the estate's own people: its Pengurus ("Encik Samsir" at Sugut and Paitan)
// and its Staf bertugas ("Ferezelly" at Sugut), or the plain position where the estate has none (Meliau stands alone).
function estPeople_(est) {
  var o = { mgr: 'Pengurus', staff: 'Staf bertugas' };
  try {
    readUsers_().list.forEach(function (u) {
      if (String(u.status) !== 'active' || /^[TL]-/.test(String(u.user_code))) return;
      var es = String(u.estates || '').split(','), first = String(u.name).replace(/^'/, '').split(' ')[0];
      if (es.indexOf(est) < 0 || !first) return;
      if (String(u.role) === 'Manager' && o.mgr === 'Pengurus') o.mgr = 'Encik ' + first;
      if (String(u.role) === 'Staff' && o.staff === 'Staf bertugas' && es.length === 1) o.staff = first;
    });
  } catch (e) {}
  return o;
}
function todo_(user, req) {
  CLOSED_MEMO_ = null;   // v1.43: the day locks are read fresh in every call
  var est = String(req.estate || ''), r = user.role, EP_ = estPeople_(est);
  if (['Staff', 'Clerk', 'Manager', 'Owner', 'HQ'].indexOf(r) < 0) return { ok: true, estate: est, items: [] };
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  var today = todayKL_(), yday = daysAgo_(1), items = [];
  function add(o) { items.push(o); }
  var alerts = standingRows_('FH_ALERT', est);
  // v1.40: a leave-day plan's Sunday ask (ref = the plan, PL-…): only its newest line counts, and none once the plan
  // is cancelled. The Pengurus's answer is a new row replacing the ask, so the phone (which knows only the first
  // ask) cannot replace it when the plan changes or is cancelled.
  alerts = planAsks_(alerts, est);
  // Staff explanations (grading, ramp, field) and the Pengurus's direction on them.
  var explained = alerts.filter(function (a) { return EXPLAIN_KINDS[a.kind] && a.staff_note && String(a.date) >= daysAgo_(14); });
  // v1.50.1 (Yu Chen, 4 Nov: "clear whatever problem gone first"): an explanation of fruit left in the field or on the
  // ramp that has no direction yet leaves the lists once that fruit is gone (the lot, or the ramp, has no fruit from
  // before the explanation). Nothing is changed in the sheet; the explanation stays in the record. Grading
  // explanations and other work (LULUS / TOLAK) still wait for the Pengurus.
  var blNow = null;
  function stillOpen(a) {
    if (a.direction || (a.kind !== 'field' && a.kind !== 'ramp')) return true;
    if (!blNow) { try { blNow = backlog(est); } catch (e) { return true; } }
    var ad = String(a.date).slice(0, 10);
    if (a.kind === 'field') return (blNow.field || []).some(function (x) { return String(x.lot) === String(a.lot) && (!x.since || x.since < ad); });
    var rp = blNow.ramp || {};
    return !!Number(rp.bunches) && (!rp.since || rp.since < ad);
  }
  explained = explained.filter(stillOpen);
  function roundLate() {
    var rd = rounds_(est), lots = (rd.lots || {})[HARVEST_CODE] || {}, byB = {};
    Object.keys(lots).forEach(function (l) {
      var d = dayDiff_(lots[l], today);
      var bk = ('0' + l.split('-')[0]).slice(-2);
      if (d > ROUND_LATE_DAYS) (byB[bk] = byB[bk] || []).push({ lot: l, d: d });
    });
    Object.keys(byB).sort().forEach(function (b) {
      var xs = byB[b].sort(function (x, y) { return y.d - x.d; });
      add({ id: 'RL:' + b, p: 2, ic: 'TU', bm: 'Pusingan tuai lewat · Blok ' + b, en: 'Harvest round late · Block ' + b,
        sub: xs.slice(0, 4).map(function (x) { return 'petak ' + x.lot + ' (' + x.d + ' hari)'; }).join(', ') + (xs.length > 4 ? ' +' + (xs.length - 4) : ''), go: '#field-harvest/work' });
    });
  }
  // v1.33 Ramp & lorry (agreed 22 Oct 2026): fruit should leave the ramp within 24 hours; a full Sugut lorry
  // is 8 tonnes. Tonnes on the ramp = bunches × the ABW of the last tickets. The staff calls the lorry when
  // the ramp is full or the fruit is from yesterday; under 8 tonnes, the Pengurus decides; the clerk expects a
  // ticket; the Owner sees fruit 2 days old. Bunches cut but not yet carried to the ramp are asked for too.
  function lastAbw() {
    var t = standingRows_('FH_TICKET', est).filter(function (r) { return Number(r.abw_kg) > 0 && String(r.date) >= daysAgo_(60); })
      .sort(function (a, b) { return String(a.date) < String(b.date) ? 1 : -1; }).slice(0, 10);
    return t.length ? t.reduce(function (a, r) { return a + Number(r.abw_kg); }, 0) / t.length : 0;
  }
  function rampOld() {
    var b = backlog(est), rp = b.ramp || {}, abw = lastAbw();
    var mt = abw ? Math.round(rp.bunches * abw / 100) / 10 : 0, mtTxt = mt ? ' · ~' + mt.toFixed(1) + ' tan' : '';
    var own = ownLorries_(est), fullMt = own.length ? Math.min.apply(null, own.map(function (x) { return x.mt; })) : LORRY_MT;
    var full = mt >= fullMt, old = rp.bunches && rp.since && rp.since < today, days = rp.since ? dayDiff_(rp.since, today) : 0;
    // v1.112 (Brief_Kerani_DN_Meliau): where the Kerani keys the DN, she gets the staff's ramp line and opens Ramp & lorry.
    var kd = (switches_().keraniDn || []).indexOf(est) >= 0;
    var blk = (rp.blocks || []).map(function (x) { return 'Blk ' + x.block + ' ' + x.bunches; }).join(', ');
    // v1.111: an estate with its own lorry: the same rule, no "call the lorry"; the half load is under its own lorry's load.
    if (own.length && rp.bunches && (full || old)) {
      var lr = own.map(function (x) { return x.reg + ' ' + x.mt + ' t'; }).join(' · ');
      if (r === 'Staff' || (r === 'Clerk' && kd)) add({ id: 'RP:' + rp.since, p: 1, ls: old ? dayAdd_(rp.since, 1) : today, ic: 'LR', bm: old ? 'Buah masih di ramp sejak ' + shortD_(rp.since) : 'Buah di ramp' + mtTxt + ' · cukup satu lori',
        en: old ? 'Fruit still on the ramp since ' + shortD_(rp.since) : 'Fruit on the ramp · a lorry load',
        sub: rp.bunches + ' tandan' + mtTxt + (blk ? ' (' + blk + ')' : '') + ' · lori sendiri: ' + lr, go: '#field-harvest/collect' });
      if (r === 'Manager' && old && !full) add({ id: 'RP:' + rp.since, p: 1, ic: 'LR', bm: 'Putuskan: hantar lori separuh penuh?', en: 'Decide: send a half-full lorry?',
        sub: rp.bunches + ' tandan' + mtTxt + ' di ramp sejak ' + shortD_(rp.since) + ' · kurang ' + fullMt + ' tan · beritahu Staf', go: '' });
      if (r === 'Clerk' && !kd) add({ id: 'RP:' + rp.since, p: 4, ic: 'LR', bm: 'Lori dijangka keluar' + mtTxt, en: 'A lorry is expected', sub: rp.bunches + ' tandan di ramp · jangka tiket kilang', go: '' });
    } else if (rp.bunches && (full || old)) {
      if (r === 'Staff' || (r === 'Clerk' && kd)) add({ id: 'RP:' + rp.since, p: 1, ls: old ? dayAdd_(rp.since, 1) : today, ic: 'LR', bm: full ? 'Ramp penuh' + mtTxt + ' · panggil lori' : 'Buah di ramp sejak ' + shortD_(rp.since) + ' · panggil lori sekarang',
        en: full ? 'Ramp full · call the lorry' : 'Fruit on the ramp since ' + shortD_(rp.since) + ' · call the lorry now',
        sub: rp.bunches + ' tandan' + mtTxt + (blk ? ' (' + blk + ')' : '') + (full ? '' : ' · kurang ' + LORRY_MT + ' tan: tanya ' + EP_.mgr), go: '#field-harvest/collect' });
      if (r === 'Manager') add({ id: 'RP:' + rp.since, p: full ? 2 : 1, ic: 'LR', bm: full ? 'Ramp penuh' + mtTxt + ' · Staf panggil lori' : 'Putuskan: hantar lori separuh penuh?',
        en: full ? 'Ramp full · the staff calls the lorry' : 'Decide: send a half-full lorry?',
        sub: rp.bunches + ' tandan' + mtTxt + ' di ramp sejak ' + shortD_(rp.since) + (full ? '' : ' · lebih 24 jam · beritahu Staf'), go: '' });
      if (r === 'Clerk' && !kd) add({ id: 'RP:' + rp.since, p: 4, ic: 'LR', bm: 'Lori dijangka keluar' + mtTxt, en: 'A lorry is expected', sub: rp.bunches + ' tandan di ramp · jangka tiket kilang', go: '' });
    }
    if (r === 'Owner' && rp.bunches && days >= 2) add({ id: 'RO:' + rp.since, p: 1, ic: '!', bm: 'Tersangkut: buah ' + days + ' hari di ramp', en: 'Stuck: fruit ' + days + ' days on the ramp',
      sub: rp.bunches + ' tandan' + mtTxt + ' sejak ' + shortD_(rp.since) + ' · ' + EP_.mgr, go: '' });
    // v1.54 (Yu Chen, 11 Nov 2026): harvested fruit must be at the ramp by the end of the day after harvest, rain
    // or not; Sunday counts (calendar days). Counted by the day of harvest, not the keying time. Day after harvest:
    // the staff's line, with the deadline. Past that: red for the staff and the Pengurus's line by name (he gives
    // the direction). One more day: the Owner. Tonnes are an estimate (bunches × the last tickets' ABW); no RM.
    // Replaces the 6 Nov rule ("older than 2 days or over 4 tan"). Closes only when the fruit is keyed to the ramp.
    var fld = (b.field || []).filter(function (x) { return x.since && x.since < today; });
    if (fld.length) {
      var fsum = function (xs) { return xs.reduce(function (a, x) { return a + Number(x.bunches || 0); }, 0); };
      var ftan = function (n) { var m = abw ? Math.round(n * abw / 100) / 10 : 0; return m ? ' ≈ ' + m.toFixed(1) + ' tan' : ''; };
      // v1.95: a lot the tractor's job left open in the new look is named, with its reason (Brief_Tuai_Kutip_Rupa_Baru)
      var colWhy = {};
      try { var tsn = tuaiState_(est); Object.keys(tsn.open.COL).forEach(function (l) { colWhy[l] = tsn.open.COL[l].why; }); } catch (e) {}
      var fblk = function (xs) { var o = {}, w = {}; xs.forEach(function (x) { var k = x.block || ('0' + String(x.lot).split('-')[0]).slice(-2); o[k] = (o[k] || 0) + Number(x.bunches || 0);
          if (colWhy[String(x.lot)] != null) (w[k] = w[k] || []).push(x.lot + (colWhy[String(x.lot)] ? ' ' + colWhy[String(x.lot)] : '')); });
        return Object.keys(o).sort().map(function (k) { return 'Blk ' + k + ' ' + o[k] + (w[k] ? ' (' + w[k].join(', ') + ')' : ''); }).join(', '); };
      var fdue = fld.filter(function (x) { return x.since === yday; }), flate = fld.filter(function (x) { return x.since < yday; });
      var f1 = flate.map(function (x) { return x.since; }).sort()[0], fdays = f1 ? dayDiff_(f1, today) : 0;
      if (r === 'Staff' && flate.length) add({ id: 'FO:' + f1, p: 1, ls: dayAdd_(f1, 2), ic: '!', bm: 'LEBIH TEMPOH: ' + fsum(flate) + ' tandan' + ftan(fsum(flate)) + ' masih di ladang', en: 'OVERDUE: ' + fsum(flate) + ' bunches' + ftan(fsum(flate)) + ' still in the field',
        sub: 'Dituai ' + shortD_(f1) + ' · ' + fdays + ' hari · ' + fblk(flate) + ' · angkat sekarang · ' + EP_.mgr + ' sudah nampak', go: '#field-harvest/collect' });
      if (r === 'Staff' && fdue.length) add({ id: 'FC:' + yday, p: 1, ic: 'LR', bm: fsum(fdue) + ' tandan' + ftan(fsum(fdue)) + ' dituai semalam · mesti ke ramp hari ini', en: fsum(fdue) + ' bunches' + ftan(fsum(fdue)) + ' harvested yesterday · must reach the ramp today',
        sub: fblk(fdue) + ' · traktor angkat dahulu · tekan di sini → Semua ke ramp', go: '#field-harvest/collect' });
      if (r === 'Manager' && flate.length) add({ id: 'FM:' + f1, p: 1, ic: '!', bm: 'Buah di ladang lebih tempoh · ' + fsum(flate) + ' tandan' + ftan(fsum(flate)), en: 'Fruit in the field past its deadline · ' + fsum(flate) + ' bunches' + ftan(fsum(flate)),
        sub: 'Dituai ' + shortD_(f1) + ' · ' + fdays + ' hari · ' + fblk(flate) + ' · beri arahan kepada Staf', go: '' });
      if (r === 'Owner' && flate.length && fdays >= 3) add({ id: 'FW:' + f1, p: 1, ic: '!', bm: 'Tersangkut: buah ' + fdays + ' hari di ladang', en: 'Stuck: fruit ' + fdays + ' days in the field',
        sub: fsum(flate) + ' tandan' + ftan(fsum(flate)) + ' · dituai ' + shortD_(f1) + ' · ' + fblk(flate) + ' · ' + EP_.staff + ', ' + EP_.mgr, go: '' });
    }
    return b;
  }
  var un = {};
  try { readUsers_().list.forEach(function (x) { un[x.user_code] = String(x.name).replace(/^'/, ''); }); } catch (e) {}
  manTodo_(alerts, est, r, un, add, today);
  try { tuaiTodo_(est, r, add, today); } catch (e) {}   // v1.95 Tuai & kutip
  try { machTodo_(est, r, add, today); } catch (e) {}   // v1.113 Jentera: rosak, tiada pemandu, meter rosak
  try { svcTodo_(est, user, add, today); } catch (e) {}   // Servis kenderaan: late service, long breakdown, Monday's meters
  try { machListTodo_(est, user, add, today); } catch (e) {}   // Senarai jentera: a change to approve, or just approved
  try { meetTodo_(est, user, add, today); } catch (e) {}   // 1.152 Mesyuarat mingguan
  try { listTodo_(est, r, add, today); } catch (e) {}   // 1.128 Senarai: the Lists marks, to the position that fixes them
  var fixes = chitFixes_(est);
  if (r === 'Staff') {
    fixes.forEach(function (x) {
      if (x.done || String(x.ask.date) < fixFrom_()) return;
      var by = un[x.ask.keyed_by] || 'Kerani';
      add({ id: 'FA:' + x.ask.id, p: 1, ls: dayAdd_(String(x.ask.keyed_at || x.ask.date).slice(0, 10), 1), ic: '!', bm: by + ' minta betulkan chit ' + shortD_(x.ask.date), en: by + ' asks you to fix the chit of ' + shortD_(x.ask.date),
        sub: '"' + x.ask.detail + '"', go: 'fix', fix: { chit: String(x.ask.chit), ref: x.ask.id, note: String(x.ask.detail), by: by, date: String(x.ask.date) } });
    });
    var bl = rampOld();
    (bl.grading || []).forEach(function (g) { add({ id: 'GR:' + g.ticket_no, p: 2, ic: 'GR', bm: 'Gred kilang lemah · tiket ' + g.ticket_no, en: 'Poor mill grading · ticket ' + g.ticket_no,
      sub: g.flag + ' · terangkan dalam chit pagi', go: '#field-harvest' }); });
    roundLate();
    alerts.forEach(function (a) {
      if (!a.direction || String(a.keyed_at).slice(0, 10) < daysAgo_(2)) return;
      if (a.kind === 'jobask' || a.kind === 'sunask') { add({ id: 'DR:' + a.id, p: /^TOLAK/.test(a.direction) ? 2 : 4, ic: 'KJ', bm: String(a.detail || '').replace(/^Kerja lain: /, '') + ' · ' + a.direction + ' (' + (a.direction_by || 'Pengurus') + ')', en: 'Other work: ' + a.direction, sub: shortD_(a.date) + ' · sebab: ' + String(a.staff_note || '').slice(0, 80), go: '' }); return; }
      add({ id: 'DR:' + a.id, p: 4, ic: 'AR', bm: 'Arahan ' + (a.direction_by || 'Pengurus') + ': ' + a.direction, en: 'Direction: ' + a.direction, sub: 'Untuk: ' + String(a.detail || '').slice(0, 80), go: '' });
    });
  }
  var plans = [];
  try { if (r !== 'Staff') plans = plans_(est, r === 'Clerk' || r === 'Manager'); } catch (e) {}
  if (r === 'Clerk' || r === 'Manager') {
    // v1.40: a leave day planned by the staff, and the plan confirmed on his return (with how many differ).
    plans.forEach(function (p) {
      var who = un[p.by] || 'Staf';
      if (!p.done && p.date >= today) add({ id: 'PN:' + p.plan, p: 4, ic: 'CH', bm: 'Rancangan ' + shortD_(p.date) + ' · ' + p.n + ' orang (' + who + ' cuti)', en: 'Leave-day plan for ' + shortD_(p.date),
        sub: 'Dirancang ' + shortD_(p.at) + ' ' + String(p.at).slice(11, 16) + ' · disahkan bila staf balik', go: '' });
      if (p.done && String(p.doneAt).slice(0, 10) >= daysAgo_(2)) add({ id: 'PD:' + p.plan, p: 4, ic: 'CH', bm: 'Rancangan ' + shortD_(p.date) + ' disahkan · ' + (p.diff ? p.diff + ' beza' : 'sama'), en: 'Plan for ' + shortD_(p.date) + ' confirmed',
        sub: 'Oleh ' + who + ' ' + shortD_(p.doneAt) + ' ' + String(p.doneAt).slice(11, 16) + (p.diff ? ' · lihat WhatsApp "Beza dari rancangan"' : ''), go: '' });
    });
  }
  if (r === 'Clerk' || r === 'Manager') {
    fixes.forEach(function (x) {
      if (!x.done || String(x.done.keyed_at).slice(0, 10) < daysAgo_(2)) return;
      add({ id: 'FD:' + x.ask.id, p: 4, ic: 'CH', bm: (r === 'Manager' ? 'Makluman: chit ' : 'Chit ') + shortD_(x.ask.date) + ' sudah dibetulkan', en: 'The chit of ' + shortD_(x.ask.date) + ' was fixed',
        sub: 'Diminta ' + (un[x.ask.keyed_by] || '') + ' · oleh ' + (un[x.done.keyed_by] || '') + ' ' + String(x.done.keyed_at).slice(11, 16) + (x.done.detail ? ' · ' + String(x.done.detail).slice(0, 100) : ''), go: '' });
    });
  }
  if (r === 'Clerk') {
    var wk = workersRead_(user, { estate: est });
    (wk.flags || []).forEach(function (f) { add({ id: 'FL:' + f.worker, p: 2, ic: 'PK', bm: f.name + ' – mungkin lari?', en: f.name + ' – maybe absconded?', sub: 'Dari ' + f.by + ' · ' + shortD_(f.date), go: '#workers' }); });
    (wk.pending || []).forEach(function (q) {
      if (dayDiff_(String(q.at).slice(0, 10), today) < 2) return;
      add({ id: 'WT:' + q.worker, p: 2, ic: 'PK', bm: 'Menunggu Pengurus lebih 2 hari: ' + q.name, en: 'Waiting for the manager over 2 days: ' + q.name, sub: 'Dikunci ' + shortD_(q.at) + ' · ingatkan ' + EP_.mgr, go: '#workers' });
    });
    (wk.changes || []).forEach(function (c) {
      if ((c.kind !== 'rejected' && c.kind !== 'not_absconded' && c.kind !== 'fix_no') || String(c.at).slice(0, 10) < daysAgo_(3)) return;
      add({ id: 'RJ:' + c.id, p: 2, ic: 'PK', bm: 'Ditolak: ' + c.name, en: 'Rejected: ' + c.name, sub: 'Sebab: ' + c.note + ' · ' + c.by, go: '#workers' });
    });
    try {
      (millsRead_(user, { estate: est }).requests || []).forEach(function (q) {
        var last = q.steps[q.steps.length - 1];
        if (q.state === 'rejected' && last.at.slice(0, 10) >= daysAgo_(3)) add({ id: 'MR:' + q.ref, p: 2, ic: 'KL', bm: 'Kilang ditolak: ' + q.name, en: 'Mill rejected: ' + q.name, sub: 'Sebab: ' + last.note, go: '#mills' });
      });
    } catch (e) {}
    // v1.36: other work the Pengurus rejected: the clerk settles pay at month end.
    alerts.forEach(function (a) {
      if ((a.kind !== 'jobask' && a.kind !== 'sunask') || !/^TOLAK/.test(String(a.direction || '')) || String(a.keyed_at).slice(0, 10) < daysAgo_(3)) return;
      add({ id: 'JR:' + a.id, p: 2, ic: 'KJ', bm: 'Kerja lain ditolak: ' + String(a.detail || '').replace(/^Kerja lain: /, ''), en: 'Other work rejected', sub: shortD_(a.date) + ' · ' + a.direction + ' · ' + (a.direction_by || '') + ' · selesaikan gaji hujung bulan', go: '' });
    });
    (ungraded_(est).tickets || []).forEach(function (t) { add({ id: 'UG:' + t.ticket_no, p: 3, ic: 'TK', bm: 'Tiket ' + t.ticket_no + ' belum ada gred', en: 'Ticket ' + t.ticket_no + ' has no grading', sub: shortD_(t.date) + ' · ' + t.mill, go: '#field-harvest/ticket' }); });
    rampOld();
    var ck = alerts.filter(function (a) { return a.kind === 'check' && String(a.date) >= yday; });
    if (ck.length) add({ id: 'CK:' + today, p: 1, ic: '!', bm: ck.length + ' amaran "Semak dulu" disimpan juga', en: ck.length + ' "check first" warnings saved anyway',
      sub: ck.slice(0, 2).map(function (a) { return String(a.detail).slice(0, 60); }).join(' · ') + ' · semak dengan Staf', go: '#field-harvest/history' });
  }
  if (r === 'Manager') {
    (workersRead_(user, { estate: est }).pending || []).forEach(function (q) {
      var w = { new: 'Pekerja baru', resigned: 'Berhenti', absconded: 'Lari' }[q.kind] || q.kind;
      add({ id: 'AP:' + q.worker, p: q.kind === 'absconded' ? 1 : 2, ic: 'PK', bm: w + ': ' + q.name, en: 'To approve: ' + q.name, sub: 'Sebab: ' + q.note + ' · LULUS / TOLAK', go: '#workers' });
    });
    explained.forEach(function (a) {
      if (a.direction) return;
      // v1.55.1 (Yu Chen, 12 Nov 2026): Sunday and holiday work outside crop / manuring / CPS is approved by the
      // Pengurus before the day (decided 26 Oct and 5 Nov); SDK (HQ) is told and sees every ask and answer.
      if (a.kind === 'sunask') { add({ id: 'SA:' + a.id, p: 2, ic: 'AH', bm: a.detail, en: 'Sunday work to approve', sub: shortD_(a.date) + ' · ' + (un[a.keyed_by] || '') + ' · ' + String(a.staff_note).slice(0, 90) + ' · LULUS / TOLAK', go: 'jobok', ref: a.id }); return; }
      if (a.kind === 'jobask') { add({ id: 'JA:' + a.id, p: 2, ic: 'KJ', bm: a.detail, en: 'Other work to approve', sub: shortD_(a.date) + ' · ' + (un[a.keyed_by] || '') + ' · sebab: ' + String(a.staff_note).slice(0, 90) + ' · LULUS / TOLAK', go: 'jobok', ref: a.id }); return; }
      add({ id: 'DI:' + a.id, p: 2, ic: 'AR', bm: 'Beri arahan: ' + String(a.detail || '').slice(0, 60), en: 'Give direction on the staff\'s explanation', sub: 'Staf: ' + String(a.staff_note).slice(0, 90), go: 'direct', ref: a.id });
    });
    rampOld();
    roundLate();
  }
  // v1.54 (Yu Chen, 11 Nov 2026): the weighbridge ticket is keyed by 10:00 am on the day after the lorry went
  // (the aim is 8:00; 2 hours allowed while the rule is new). Saturday's lorry is due Monday 10:00. Until then it
  // is the clerk's line; past it, red for the clerk, the Pengurus sees it (the driver's photographs), HQ sees it
  // (Wawa keys when Ria is on leave), and 2 days past the deadline it reaches the Owner.
  if (r === 'Clerk' || r === 'HQ' || r === 'Manager' || r === 'Owner') {
    var hm = String(Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'HH:mm')).slice(-5);
    (openTrips(est).trips || []).forEach(function (t) {
      var d = String(t.date).slice(0, 10);
      if (d >= today) return;
      var due = ticketDue_(d), late = today > due || (today === due && hm >= TICKET_BY), what = 'Lori ' + shortD_(d) + ' · ' + t.mill + ' · ' + t.bunches + ' tandan';
      if (r === 'Clerk') add(late
        ? { id: 'DN:' + t.trip, p: 1, ls: due, ic: '!', bm: 'LEWAT: tiket DN ' + (t.dn || '—') + ' belum dikunci', en: 'LATE: the ticket for DN ' + (t.dn || '—') + ' is not keyed', sub: what + ' · had ' + TICKET_BY + ' pagi ' + shortD_(due) + ' · tiada gambar pemandu? beritahu ' + EP_.mgr, go: '#field-harvest/ticket' }
        : { id: 'DN:' + t.trip, p: 2, ic: 'DN', bm: 'DN ' + (t.dn || '—') + ': kunci tiket sebelum ' + TICKET_BY + ' pagi' + (due > today ? ' ' + shortD_(due) : ''), en: 'DN ' + (t.dn || '—') + ': key the ticket before ' + TICKET_BY + ' am', sub: what, go: '#field-harvest/ticket' });
      if (!late) return;
      if (r === 'HQ') add({ id: 'DN:' + t.trip, p: 2, ic: 'DN', bm: 'Tiket DN ' + (t.dn || '—') + ' lewat · kunci jika kerani bercuti', en: 'The ticket for DN ' + (t.dn || '—') + ' is late · key it if the clerk is on leave', sub: what + ' · had ' + TICKET_BY + ' pagi ' + shortD_(due), go: '#field-harvest/ticket' });
      if (r === 'Manager') add({ id: 'DN:' + t.trip, p: 2, ic: 'DN', bm: 'Tiket DN ' + (t.dn || '—') + ' belum dikunci · semak gambar pemandu', en: 'The ticket for DN ' + (t.dn || '—') + ' is not keyed · check the driver\'s photographs', sub: what + ' · had ' + TICKET_BY + ' pagi ' + shortD_(due), go: '' });
      if (r === 'Owner' && dayDiff_(due, today) >= 2) add({ id: 'DN:' + t.trip, p: 1, ic: '!', bm: 'Tersangkut: tiket DN ' + (t.dn || '—') + ' belum dikunci', en: 'Stuck: the ticket for DN ' + (t.dn || '—') + ' is not keyed', sub: what + ' · ' + dayDiff_(due, today) + ' hari lepas had', go: '#field-harvest/ticket' });
    });
  }
  // 1.140 (Brief_Tiket_Dulu_DN_Kemudian, YC Lee 23 Dec 2026): a ticket the clerk saved before its DN is red at once for
  // the staff (and the clerk where she keys DNs) and the Pengurus; HQ sees it; still missing a day later, the Owner.
  try {
    var kdw = (switches_().keraniDn || []).indexOf(est) >= 0;
    standingRows_('FH_TICKET', est).filter(function (t) { return waitingTicket_(t) && String(t.date) >= daysAgo_(40); }).forEach(function (t) {
      var d = String(t.date).slice(0, 10), days = dayDiff_(d, today), mt = (Number(t.nett_mt) || (Number(t.nett_kg) || 0) / 1000).toFixed(2);
      var what = 'Lori ' + shortD_(d) + ' · tiket ' + t.ticket_no + ' · ' + mt + ' MT sudah di kilang', dn = String(t.do_no).trim();
      if (r === 'Staff' || (r === 'Clerk' && kdw)) add({ id: 'WD:' + t.ticket_no, p: 1, ic: '!', bm: 'DN ' + dn + ' belum diisi', en: 'DN ' + dn + ' not keyed yet',
        sub: what + ' · isi DN supaya tan dibahagi ikut blok', go: '#field-harvest/collect' });
      else if (r === 'Clerk') add({ id: 'WD:' + t.ticket_no, p: 3, ic: 'DN', bm: 'Tiket ' + t.ticket_no + ' menunggu DN ' + dn, en: 'Ticket ' + t.ticket_no + ' waiting for DN ' + dn,
        sub: shortD_(d) + ' · ' + EP_.staff + ' belum isi DN · blok diisi sendiri bila DN masuk', go: '' });
      if (r === 'Manager' || r === 'HQ') add({ id: 'WD:' + t.ticket_no, p: r === 'Manager' ? 1 : 3, ic: 'DN', bm: 'DN ' + dn + ' belum diisi · ' + EP_.staff, en: 'DN ' + dn + ' not keyed yet · ' + EP_.staff,
        sub: what + (days > 0 ? ' · ' + days + ' hari' : ''), go: '' });
      if (r === 'Owner' && days >= 1) add({ id: 'WD:' + t.ticket_no, p: 1, ic: '!', bm: 'Tersangkut: DN ' + dn + ' belum diisi', en: 'Stuck: DN ' + dn + ' not keyed',
        sub: what + ' · ' + days + ' hari · ' + EP_.staff + ' / ' + EP_.mgr, go: '' });
    });
  } catch (e) {}
  // v1.41 (Yu Chen, 26 Oct): Sunday work other than crop, manuring and CPS is approved by SDK (Christy or Wawa,
  // to be named); until they have logins the Owner sees and answers it too.
  // v1.55.1: the Owner can still answer Sunday work himself; SDK (HQ) is told: every ask waiting for the
  // Pengurus, and every answer of the last 3 days, as lines to read (no button).
  if (r === 'Owner') {
    explained.forEach(function (a) {
      if (a.kind !== 'sunask' || a.direction) return;
      add({ id: 'SA:' + a.id, p: 2, ic: 'AH', bm: a.detail, en: 'Sunday work to approve', sub: shortD_(a.date) + ' · ' + (un[a.keyed_by] || '') + ' · ' + String(a.staff_note).slice(0, 90) + ' · LULUS / TOLAK', go: 'jobok', ref: a.id });
    });
  }
  if (r === 'HQ') {
    explained.forEach(function (a) {
      if (a.kind !== 'sunask' || a.direction) return;
      add({ id: 'SI:' + a.id, p: 3, ic: 'AH', bm: 'Menunggu Pengurus: ' + a.detail, en: 'Sunday work waiting for the manager', sub: shortD_(a.date) + ' · ' + (un[a.keyed_by] || '') + ' · ' + String(a.staff_note).slice(0, 90) + ' · untuk makluman SDK', go: '' });
    });
    alerts.forEach(function (a) {
      if (a.kind !== 'sunask' || !a.direction || String(a.keyed_at).slice(0, 10) < daysAgo_(3)) return;
      add({ id: 'SR:' + a.id, p: 4, ic: 'AH', bm: (/^TOLAK/.test(a.direction) ? 'Ditolak' : 'Lulus') + ': ' + a.detail, en: 'Sunday work answered', sub: shortD_(a.date) + ' · ' + a.direction + ' · ' + (a.direction_by || '') + ' · untuk makluman SDK', go: '' });
    });
  }
  if (r === 'Owner' || r === 'HQ') {
    // v1.55.1 (Yu Chen, 12 Nov 2026): SDK's own steps reach SDK (Wawa, Operation Clerk) once she has a login;
    // the Owner keeps seeing them and can still do every step.
    var wo = workersRead_(user, { estate: est });
    (wo.hq || []).forEach(function (q) { add({ id: 'HQ:' + q.ref, p: 2, ic: 'PK', bm: 'SELESAI: ' + q.name + ' (' + ({ new: 'baru', resigned: 'berhenti', absconded: 'lari' }[q.kind] || q.kind) + ')', en: 'SDK done: ' + q.name,
      sub: 'Lulus ' + (q.approved ? q.approved.by + ' ' + shortD_(q.approved.at) : '') + ' · tugas SDK', go: '#workers' }); });
    (wo.fixes || []).forEach(function (x) { add({ id: 'FX:' + x.ref, p: 2, ic: 'PK', bm: 'Betulkan nama: ' + x.oldName, en: 'Name fix: ' + x.oldName, sub: '→ ' + x.newName + ' · dari ' + x.by + ' · BETUL / TOLAK', go: '#workers' }); });
    try {
      (millsRead_(user, { estate: est }).requests || []).forEach(function (q) {
        if (q.state !== 'request' && q.state !== 'checked') return;
        if (r === 'HQ' && !millRole_(user, q.state === 'request' ? 'check' : 'approve')) return;
        add({ id: 'ML:' + q.ref, p: 2, ic: 'KL', bm: 'Kilang baru: ' + q.name, en: 'New mill: ' + q.name, sub: 'Sebab: ' + q.note + ' · ' + (q.state === 'request' ? 'SEMAK' : 'LULUS · BUKA'), go: '#mills' });
      });
    } catch (e) {}
  }
  if (r === 'Owner') {
    (wo.pending || []).forEach(function (q) {
      if (dayDiff_(String(q.at).slice(0, 10), today) < 2) return;
      add({ id: 'ST:' + q.worker, p: 1, ic: '!', bm: 'Tersangkut: ' + q.name + ' menunggu Pengurus', en: 'Stuck: waiting for the manager', sub: 'Sejak ' + shortD_(q.at) + ' (' + dayDiff_(String(q.at).slice(0, 10), today) + ' hari)', go: '#workers' });
    });
    rampOld();
    fixes.forEach(function (x) {
      if (x.done || dayDiff_(String(x.ask.keyed_at).slice(0, 10), today) < 1) return;
      add({ id: 'SF:' + x.ask.id, p: 1, ic: '!', bm: 'Tersangkut: chit ' + shortD_(x.ask.date) + ' belum dibetulkan', en: 'Stuck: a chit fix not done', sub: 'Diminta ' + (un[x.ask.keyed_by] || '') + ' ' + shortD_(x.ask.keyed_at) + ' · "' + String(x.ask.detail).slice(0, 60) + '"', go: '' });
    });
    // v1.40: a leave-day plan not confirmed 3 days after its day.
    plans.forEach(function (p) {
      if (p.done || p.date >= today || dayDiff_(p.date, today) < PLAN_STUCK_DAYS) return;   // plans_ keeps 14 days: the line ends then
      add({ id: 'SP:' + p.plan, p: 1, ic: '!', bm: 'Tersangkut: rancangan ' + shortD_(p.date) + ' belum disahkan', en: 'Stuck: a leave-day plan not confirmed',
        sub: (un[p.by] || 'Staf') + ' · ' + p.n + ' orang dirancang · ' + dayDiff_(p.date, today) + ' hari', go: '' });
    });
    var nd = explained.filter(function (a) { return a.kind !== 'jobask' && a.kind !== 'sunask' && !a.direction && dayDiff_(String(a.keyed_at).slice(0, 10), today) >= 2; });
    var nj = explained.filter(function (a) { return a.kind === 'jobask' && !a.direction && dayDiff_(String(a.keyed_at).slice(0, 10), today) >= 2; });
    if (nj.length) add({ id: 'SJ:' + today, p: 1, ic: '!', bm: 'Tersangkut: ' + nj.length + ' kerja lain belum dilulus Pengurus', en: 'Stuck: other work not approved', sub: nj.slice(0, 2).map(function (a) { return String(a.detail).replace(/^Kerja lain: /, '') + ' ' + shortD_(a.date); }).join(' · ') + ' · lebih 2 hari', go: '' });
    if (nd.length) add({ id: 'SD:' + today, p: 1, ic: '!', bm: 'Tersangkut: ' + nd.length + ' penjelasan Staf belum diberi arahan', en: 'Stuck: staff explanations with no direction', sub: 'Lebih 2 hari · Pengurus', go: '' });
    try {
      var ph = adminPhones_(), late = ph.phones.filter(function (x) { return /^(Staff|Clerk|Manager)$/.test(x.role) && (!x.seen || String(x.seen.at).slice(0, 10) < daysAgo_(2)); });
      if (late.length) add({ id: 'PH:' + today, p: 3, ic: 'TF', bm: late.length + ' telefon tidak hantar lebih 2 hari', en: late.length + ' phones not sent for over 2 days', sub: late.slice(0, 3).map(function (x) { return x.name + ' ' + x.phone; }).join(', '), go: '#admin' });
      var pr = adminProblems_();
      if (pr.fresh) add({ id: 'PE:' + today, p: 3, ic: 'TF', bm: pr.fresh + ' masalah telefon baru', en: pr.fresh + ' new phone problems', sub: 'Lihat Pentadbir · Masalah', go: '#admin' });
    } catch (e) {}
  }
  // v1.43 TUTUP HARI (Brief §4): a day with a chit that is not closed. Deadline = before the next chit, so the staff
  // sees it as soon as the day is past; the Pengurus sees a red line once a later chit exists; the Owner once it is
  // open for 2 days or more. Days before the start date (DAYCLOSE_FROM) and imported days are never asked for.
  try {
    var dcAll = dayCloseRead_(est).days;
    var dcl = dcAll.filter(function (x) { return x.state !== 'closed' && x.date < today; });
    var lastChit = dcAll.map(function (x) { return x.date; }).sort().pop() || '';
    dcl.forEach(function (x) {
      var age = dayDiff_(x.date, today), reop = x.state === 'reopened' || x.state === 'fixing';
      if (r === 'Staff') add({ id: 'TH:' + x.date, p: 1, ls: dayAdd_(x.date, 1), ic: 'TH', bm: (reop ? 'Hari ' + shortD_(x.date) + ' dibuka semula · tutup semula' : 'Hari ' + shortD_(x.date) + ' belum ditutup') + ' · TUTUP HARI',
        en: reop ? 'Day ' + shortD_(x.date) + ' reopened · close it again' : 'Day ' + shortD_(x.date) + ' not closed', sub: (age === 1 ? 'Semalam' : age + ' hari lalu') + ' · semak kerja, ramp, lori, hujan, lalu tekan TUTUP HARI', go: '#field-harvest/close' });
      if (r === 'Manager' && (lastChit > x.date || age >= 1)) add({ id: 'TH:' + x.date, p: age >= 2 ? 1 : 2, ic: 'TH', bm: 'Hari ' + shortD_(x.date) + ' belum ditutup oleh Staf', en: 'Day ' + shortD_(x.date) + ' not closed by the staff',
        sub: (reop ? 'Dibuka semula untuk pembetulan · ' : '') + age + ' hari · chit berikutnya sudah dibuat' + (age >= 2 ? ' · Pemilik diberitahu' : ''), go: '' });
      if (r === 'Owner' && age >= 2) add({ id: 'TO:' + x.date, p: 1, ic: '!', bm: 'Tersangkut: hari ' + shortD_(x.date) + ' belum ditutup (' + age + ' hari)', en: 'Stuck: day ' + shortD_(x.date) + ' not closed', sub: 'Staf belum TUTUP HARI · Pengurus sudah diberitahu', go: '' });
    });
  } catch (e) {}
  // 1.125 (Brief_Jadual_Kerja_Meliau_Tambahan_2): where the clerk keys the work, loose fruit still not keyed 3 days after
  // the day is red for the staff (he keys it from the mandor's book and his keying is the approval) and the Owner's list.
  try {
    if ((r === 'Staff' || r === 'Owner') && (switches_().keraniKerja || []).indexOf(est) >= 0) lfOverdue_(est).forEach(function (x) {
      add({ id: 'LF:' + x.date, p: 1, ls: dayAdd_(x.date, LF_LATE_DAYS + 1), ic: 'TH', bm: 'Buah gugur ' + shortD_(x.date) + ' belum diisi: ' + x.n + ' orang',
        en: 'Loose fruit of ' + shortD_(x.date) + ' not keyed: ' + x.n, sub: 'Lewat ' + LF_LATE_DAYS + ' hari · Staf isi dari buku mandor: Tutup hari → ISI BUAH GUGUR', go: r === 'Staff' ? '#field-harvest/close' : '' });
    });
  } catch (e) {}
  var nowTxt = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  // v1.57 The app asks first (Brief_Amaran 0.7 step 1; Yu Chen, 12 Nov 2026 "ok"). A red line of the staff or the
  // clerk carries the reasons to choose from (ask) and its state: new (Baru, not answered), doing (Dalam tindakan,
  // answered and the promised time not yet past), missed (the promised time is past and the work is still not
  // done). An answer never closes a line: only the real work does, and then the line is simply not here.
  try {
    var ansBy = answers_(alerts);
    if (r === 'Staff' || r === 'Clerk') items.forEach(function (i) {
      var k = String(i.id).split(':')[0];
      if (i.p !== 1 || !ANS_WHY[k] || (r === 'Clerk') !== (k === 'DN')) return;
      i.ask = ANS_WHY[k];
      var a = (ansBy[i.id] || [])[0];
      i.st = !a ? 'new' : String(a.due) > nowTxt ? 'doing' : 'missed';
      if (a) i.ans = { why: String(a.staff_note), due: String(a.due), at: String(a.keyed_at), n: ansBy[i.id].length };
    });
    // The Pengurus. Before a line is his: a promise missed, or the clerk's "the driver has not sent the
    // photographs", shows as MJ (1.57). v1.58 (Brief_Amaran 0.9, Yu Chen 12 Nov "ok"): from 5:00 petang the line
    // itself is his (MG) until the work is done, answered only with his three buttons; his older line for the
    // same thing (RP, TH, DN, FM, MJ) is folded into it.
    if ((r === 'Manager' || r === 'Owner' || r === 'HQ') && !req._sub) {
      var LL = lateLines_(est, alerts);
      if (r === 'Manager') LL.items.forEach(function (l) {
        var staffTxt = (l.role === 'Staff' ? 'Staf' : 'Kerani') + (l.st === 'doing' ? ' jawab: ' + l.ans : l.st === 'missed' ? ' · janji terlepas: ' + l.ans : l.kind === 'CH' ? '' : ' belum jawab');
        if (l.mg) {
          var dup = { }; dup[l.id] = 1; dup['MJ:' + l.id] = 1; if (l.kind === 'FO') dup['FM:' + l.id.slice(3)] = 1;
          // the decision the Pengurus's own ramp line asked for (a half-full lorry, 22 Oct) stays on the folded line
          var oldLine = items.filter(function (i) { return i.id === l.id; })[0], hint = oldLine && /^Putuskan/.test(oldLine.bm) ? oldLine.bm : '';
          items = items.filter(function (i) { return !dup[i.id]; });
          var quiet = l.mst === 'doing' || l.mst === 'help';
          items.push({ id: 'MG:' + l.id, p: quiet ? 3 : 1, ic: quiet ? 'PG' : '!', bm: (quiet ? 'Dalam tindakan anda: ' : 'Kini tanggungjawab anda: ') + l.bm, en: (quiet ? 'In your hands: ' : 'Now yours: ') + (l.en || l.bm),
            sub: [l.who + ' · ' + staffTxt, hint, l.mans ? 'Anda: ' + l.mans : ''].filter(String).join(' · '), go: 'mgr', ref: l.id, mst: l.mst, need: MGR_NEED, days: MGR_DAYS, fix: l.fix });
        } else if (l.st === 'missed' || (l.ans && /gambar/i.test(l.ans)) || l.missedBefore) {
          add({ id: 'MJ:' + l.id, p: 1, ic: '!', bm: (l.st === 'missed' || l.missedBefore ? 'Janji terlepas: ' : 'Perlu Pengurus: ') + l.bm, en: (l.st === 'missed' || l.missedBefore ? 'Promise missed: ' : 'Needs the manager: ') + (l.en || l.bm),
            sub: (l.role === 'Staff' ? 'Staf' : 'Kerani') + ' jawab: ' + l.ans, go: '' });
        }
      });
      // The Owner: the next morning with nothing from the Pengurus, his own date missed, or help a day old at HQ.
      if (r === 'Owner') LL.items.forEach(function (l) {
        if (!l.ow) return;
        var old = { TH: 'TO:', RP: 'RO:', FO: 'FW:', DN: 'DN:' }[l.kind], oid = old ? old + l.id.slice(3) : '';
        items = items.filter(function (i) { return i.id !== oid; });
        items.push({ id: 'OW:' + l.id, p: 1, ic: '!', bm: 'Tersangkut: ' + l.bm, en: 'Stuck: ' + (l.en || l.bm),
          sub: l.who + (l.ans ? ': ' + l.ans : l.kind === 'CH' ? '' : ': belum jawab') + ' · ' + LL.manager + ': ' + (l.mans || 'belum jawab'), go: '' });
      });
      // HQ (and the Owner, who can do every step): the Pengurus's help requests still waiting, while the line is open.
      if (r === 'HQ' || r === 'Owner') LL.items.forEach(function (l) {
        if (l.mst !== 'help') return;
        items.push({ id: 'HP:' + l.helpId, p: 1, ic: 'IP', bm: 'Pengurus minta bantuan: ' + l.helpNeed, en: 'The manager asks for help: ' + l.helpNeed,
          sub: l.bm + ' · "' + l.helpNote + '" · ' + LL.manager + ' ' + shortD_(l.helpAt) + (/^Alat ganti/.test(l.helpNeed) ? ' · untuk Liew' : ''), go: 'help', ref: l.helpId });
      });
    }
  } catch (e) {}
  items.sort(function (a, b) { return a.p - b.p; });
  return { ok: true, estate: est, at: nowTxt, items: items };
}
// v1.57 The reasons a late line can be answered with, per kind of line (kept here, in the office, so a reason is
// added without a new app). Each is [Bahasa Malaysia, English]; the last one, Lain-lain, asks for a few words.
var ANS_WHY = {
  RP: [['Lori belum datang', 'The lorry has not come'], ['Lori rosak', 'The lorry broke down'], ['Jalan rosak / hujan', 'Road damaged / rain'], ['Lori sudah pergi, belum kunci', 'The lorry went, not keyed yet'], ['Lain-lain', 'Other']],
  FO: [['Hujan', 'Rain'], ['Traktor rosak', 'The tractor broke down'], ['Tiada pemandu / pemuat', 'No driver / loader'], ['Jalan rosak', 'Road damaged'], ['Lain-lain', 'Other']],
  TH: [['Belum sempat', 'No time yet'], ['Kerja belum lengkap', 'The work is not complete'], ['Tunggu pembetulan chit', 'Waiting for a chit correction'], ['Tiada line', 'No signal'], ['Lain-lain', 'Other']],
  FA: [['Belum sempat', 'No time yet'], ['Perlu semak buku / kertas dulu', 'Must check the book / paper first'], ['Tiada line', 'No signal'], ['Lain-lain', 'Other']],
  DN: [['Pemandu belum hantar gambar', 'The driver has not sent the photographs'], ['Tiket tidak jelas / salah', 'The ticket is unclear / wrong'], ['Belum sempat', 'No time yet'], ['Tiada line', 'No signal'], ['Lain-lain', 'Other']]
};
// A promise is at most one day (6 Nov): this afternoon, tomorrow morning, tomorrow afternoon.
var ANS_BY = { pm0: [0, '17:00'], am1: [1, '10:00'], pm1: [1, '17:00'] };
function dueTxt_(due) { return shortD_(String(due).slice(0, 10)) + (String(due).slice(11, 16) <= '12:00' ? ' pagi' : ' petang'); }
// The answers that stand, by the line they answer, newest first.
function answers_(alerts) {
  var by = {};
  alerts.forEach(function (a) { if (a.kind === 'answer' && a.ref) (by[a.ref] = by[a.ref] || []).push(a); });
  Object.keys(by).forEach(function (k) { by[k].sort(function (x, y) { return String(x.received_at || x.keyed_at) < String(y.received_at || y.keyed_at) ? 1 : -1; }); });
  return by;
}
// The person answers his own late line: what happened and by when. One new FH_ALERT row, kind "answer"
// (ref = the line, staff_note = the reason, due = the promised time, detail = the line as he saw it). Nothing is
// changed or deleted; a second answer after a missed promise is one more row, and the first stays in the record.
function lateAnswer_(user, req) {
  CLOSED_MEMO_ = null;
  if (user.role !== 'Staff' && user.role !== 'Clerk') return { ok: false, error: 'not_allowed' };
  var est = String(req.estate || ''), ref = String(req.ref || ''), why = String(req.why || '').replace(/\s+/g, ' ').trim().slice(0, 120), by = ANS_BY[String(req.by || '')];
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  if (why.length < 3) return { ok: false, error: 'need_reason' };
  if (!by) return { ok: false, error: 'need_when' };
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var due = (by[0] ? Utilities.formatDate(new Date(Date.now() + 86400000), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd') : now.slice(0, 10)) + ' ' + by[1];
  if (due <= now) return { ok: false, error: 'need_when' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    ROWS_MEMO_ = null;
    var it = (todo_(user, { estate: est }).items || []).filter(function (i) { return i.id === ref && i.ask; })[0];
    if (!it) return { ok: false, error: 'nothing_waiting' };
    if (it.st === 'doing') return { ok: false, error: 'already' };
    var ss = book_(), sh = roomTab_(ss, 'FH_ALERT'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var row = { id: 'AN-' + est + '-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6), date: now.slice(0, 10), company: ESTATE_COMPANY[est] || '', estate: est,
      keyed_by: user.user_code, keyed_at: now, phone: String(req.phone || ''), status: 'active', replaces: '', received_at: now,
      chit: '', kind: 'answer', block: '', lot: '', detail: String(it.bm).slice(0, 200), staff_note: why, direction: '', direction_by: '', ref: ref, due: due };
    sh.appendRow(head.map(function (k) { return plain(row[k] === undefined ? '' : row[k]); }));
    return Object.assign(todo_(user, { estate: est }), { done: 'answer' });
  } finally { lock.releaseLock(); }
}
// v1.56 Susulan harian · the daily follow-up list (Yu Chen, 12 Nov 2026: "I need Wawa help to chasing for report";
// Brief_Amaran 0.7). One read for HQ and the Owner: for each estate where Field & Harvest is open, everything
// that is late today, each line with the name of the person who owns it and how to fix it, plus a four-box
// board (chit, day closed, ticket, fruit out). Wawa sends it to the estate once a day and posts the board to
// the group; nothing is keyed here and nothing is written. No rule is repeated: the lines are the red ones the
// Staff and the Clerk already see on their own Perlu tindakan (todo_), so this list can never disagree with
// what the estate sees. Added here only: today's chit not made, which the phone alone knew until now.
// From 5:00 petang a line still open is the Pengurus's (marked; his three buttons are the next part).
var CHIT_BY = '06:30';         // muster starts 6:00; the chit is late from 6:30 (Brief_Amaran 4, accepted 11 Nov)
var MGR_FROM = '17:00';        // still open at 5:00 petang: the Pengurus's item (Brief_Amaran 0.7)
var LATE_FIX = {
  CH: 'Buka E-Book → Pagi → buat chit hari ini',
  TH: 'Buka E-Book → Kerja → semak, lalu tekan KUNCI HARI',
  FO: 'Angkat buah ke ramp → E-Book → Ramp → SEMUA KE RAMP. Belum boleh? Isi sebab dan bila selesai di Pagi',
  RP: 'Panggil lori hari ini. Kurang 8 tan: tanya Pengurus',
  FA: 'Buka E-Book → Perlu tindakan → betulkan chit itu',
  DN: 'Buka E-Book → Tiket → kunci tiket. Tiada gambar pemandu? Beritahu Pengurus',
  LF: 'Ambil buku mandor → E-Book → Tutup hari → ISI BUAH GUGUR'
};
// The late lines of one estate, each with its owner, his answer, and where it stands with the Pengurus.
// One place, so HQ's list, the Pengurus's lines and the Owner's can never disagree.
var MGR_DAYS = 3;              // the Pengurus may promise at most 3 days ahead (the staff: 1 day)
var MGR_NEED = [['Lori / pengangkutan', 'Lorry / transport'], ['Alat ganti / jentera', 'Spare part / machine'], ['Pekerja', 'Workers'], ['Lain-lain', 'Other']];
function lateLines_(est, alerts) {
  var today = todayKL_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), hm = now.slice(11, 16);
  var dow = new Date(today + 'T00:00:00Z').getUTCDay(), users = [];
  try { users = readUsers_().list.filter(function (u) { return u.status === 'active' && !isTestCode_(u.user_code) && !isPracticeCode_(u.user_code); }); } catch (e) {}
  function who(role) {
    var n = users.filter(function (u) { return String(u.role) === role && estatesNow_(u).indexOf(est) >= 0; }).map(function (u) { return String(u.name).replace(/^'/, ''); });
    return n.length ? n.join(', ') : { Staff: 'Staf bertugas', Clerk: 'Kerani', Manager: 'Pengurus' }[role];
  }
  var items = [], staff = who('Staff'), clerk = who('Clerk'), mgr = who('Manager'), ownL = ownLorries_(est);
  alerts = alerts || standingRows_('FH_ALERT', est);
  var ansBy = answers_(alerts), mBy = {}, doneHelp = {};
  alerts.forEach(function (a) {
    if ((a.kind === 'manswer' || a.kind === 'mhelp') && a.ref) (mBy[a.ref] = mBy[a.ref] || []).push(a);
    if (a.kind === 'mhelpdone' && a.ref) doneHelp[a.ref] = a;
  });
  Object.keys(mBy).forEach(function (k) { mBy[k].sort(function (x, y) { return String(x.received_at || x.keyed_at) < String(y.received_at || y.keyed_at) ? 1 : -1; }); });
  // 1.56.1: say a thing once. The line drops the button name and "panggil lori" (Cara selesai says it); the
  // day-close detail keeps only how old it is; a full ramp says how many full lorries it holds.
  function push(kind, role, i) {
    var bm = String(i.bm || ''), sub = String(i.sub || ''), fix = LATE_FIX[kind] || '';
    if (kind === 'TH') { bm = bm.replace(/ · TUTUP HARI$/, ''); sub = sub.split(' · ')[0]; }
    if (kind === 'RP') {
      bm = bm.replace(/ · panggil lori( sekarang)?$/, '');
      var mt = /~?([\d.]+) tan/.exec(bm + ' ' + sub), n = mt ? Math.floor(Number(mt[1]) / 8) : 0;
      if (ownL.length) fix = 'Hantar lori sendiri hari ini. Lori sudah pergi? Buka E-Book → Ramp → kunci DN';   // v1.111 Brief_Lori_Meliau
      else if (n >= 1) fix = 'Panggil lori hari ini: cukup untuk ' + n + ' lori penuh. Lori sudah pergi? Buka E-Book → Ramp → kunci DN';
    }
    var l = { id: i.id, kind: kind, role: role, who: role === 'Staff' ? staff : clerk, bm: bm, en: i.en || i.bm, sub: sub, fix: fix,
      st: kind === 'CH' ? '' : (i.st || 'new'), ans: i.ans ? i.ans.why + ' · janji ' + dueTxt_(i.ans.due) : '',
      missedBefore: (ansBy[i.id] || []).some(function (a) { return String(a.due) <= now; }) };
    // v1.58 From 5:00 petang of the day it became late, the line is the Pengurus's. On a Sunday only the fruit
    // lines pass to him (fruit spoils); the others wait for Monday.
    var ls = String(i.ls || today);
    if (kind !== 'FO' && kind !== 'RP' && new Date(ls + 'T00:00:00Z').getUTCDay() === 0) ls = dayAdd_(ls, 1);
    l.mgAt = ls + ' ' + MGR_FROM; l.mg = now >= l.mgAt;
    var m = (mBy[i.id] || [])[0];
    l.mst = ''; l.mans = '';
    if (l.mg) {
      if (!m) l.mst = 'new';
      else if (m.kind === 'manswer') { l.mst = String(m.due) > now ? 'doing' : 'missed'; l.mans = (l.mst === 'missed' ? 'janji terlepas · ' : '') + 'akan selesai ' + shortD_(String(m.due).slice(0, 10)) + ' · ' + m.staff_note; }
      else {
        var hd = doneHelp[m.id]; l.helpId = m.id; l.helpNeed = String(m.detail); l.helpNote = String(m.staff_note); l.helpAt = String(m.keyed_at).slice(0, 10);
        l.mst = hd ? 'helped' : 'help';
        l.mans = 'minta bantuan Ibu Pejabat (' + l.helpNeed + ')' + (hd ? ' · Ibu Pejabat: ' + hd.staff_note : ' · menunggu Ibu Pejabat');
      }
      var nextDay = today > l.mgAt.slice(0, 10);
      l.ow = l.mst === 'missed' || ((l.mst === 'new' || l.mst === 'helped') && nextDay) || (l.mst === 'help' && l.helpAt < today);
    }
    items.push(l);
  }
  var fake = function (role) { return { user_code: 'LATE-' + role, role: role, estates: [est] }; };
  var st = [], ck = [];
  try { st = todo_(fake('Staff'), { estate: est, _sub: 1 }).items || []; } catch (e) {}
  try { ck = todo_(fake('Clerk'), { estate: est, _sub: 1 }).items || []; } catch (e) {}
  // today's chit: a working day (Monday to Saturday), past 6:30, and no chit keyed for today
  var hasChit = false, days = [];
  try { days = dayCloseRead_(est).days || []; hasChit = days.some(function (x) { return x.date === today; }); } catch (e) {}
  var chit = dow === 0 ? 'rest' : hasChit ? 'ok' : hm < CHIT_BY ? 'wait' : 'no';
  if (chit === 'no') push('CH', 'Staff', { id: 'CH:' + today, ls: today, bm: 'Chit muster hari ini belum dibuat', en: 'Today\'s muster chit is not made', sub: 'Had ' + CHIT_BY + ' pagi · sekarang ' + hm });
  st.forEach(function (i) { var m = /^(TH|FO|RP|FA|LF):/.exec(String(i.id)); if (m && i.p === 1) push(m[1], 'Staff', i); });
  ck.forEach(function (i) { if (/^DN:/.test(String(i.id)) && i.p === 1) push('DN', 'Clerk', i); });
  // v1.67 (Yu Chen, 16 Nov 2026): is there anything to check at all? Until now the board turned a box green
  // whenever it found no late line, so an estate that had keyed nothing — Paitan on its first morning — showed
  // three green ticks and the board told the group it had closed its day and sent its fruit. No problem found is
  // not the same as work done. A box with nothing behind it now shows a dash instead (late_ below).
  var have = { close: false, ticket: false, fruit: false };
  try { have.close = days.some(function (x) { return x.date < today; }); } catch (e) {}
  try {
    var fortnight = dayAdd_(today, -14);
    have.ticket = standingRows_('FH_DISPATCH', est).some(function (x) { return live_(x) && String(x.date) >= fortnight; });
  } catch (e) {}
  try {
    var b2 = backlog(est), since3 = dayAdd_(today, -3);
    if (b2) have.fruit = !!((b2.ramp && b2.ramp.bunches) || (b2.field || []).length);
    if (!have.fruit) have.fruit = standingRows_('FH_WORK', est).some(function (x) {
      return live_(x) && x.task_code === HARVEST_CODE && String(x.date) >= since3 && Number(x.bunches || 0) > 0; });
  } catch (e) {}
  return { items: items, chit: chit, staff: staff, clerk: clerk, manager: mgr, have: have };
}
function late_(user, req) {
  if (user.role !== 'HQ' && user.role !== 'Owner') return { ok: false, error: 'not_allowed' };
  var live = (switches_().live || {})['field-harvest'] || [], estates = [];
  (user.estates || []).forEach(function (est) {
    if (live.indexOf(est) < 0) return;
    var L = lateLines_(est), items = L.items;
    var has = function (k) { return items.some(function (x) { return x.kind === k; }); };
    estates.push({ estate: est, staff: L.staff, clerk: L.clerk, manager: L.manager, withManager: items.some(function (x) { return x.mg; }),
      // v1.67: a tick means checked and right, a cross means late, a dash means there is nothing to check yet —
      // no past day owes a close, no lorry went, no fruit was harvested. An estate that has keyed nothing shows
      // dashes, so the board never reports work that did not happen.
      board: { chit: L.chit,
        close: has('TH') ? 'no' : (L.have.close ? 'ok' : 'none'),
        ticket: has('DN') ? 'no' : (L.have.ticket ? 'ok' : 'none'),
        fruit: (has('FO') || has('RP')) ? 'no' : (L.have.fruit ? 'ok' : 'none') }, items: items });
  });
  return { ok: true, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), today: todayKL_(), estates: estates };
}
// v1.58 The Pengurus answers a line that is his, with one of three buttons (Brief_Amaran 0.9):
// done — nothing is written: the office looks again, and refuses if the work is not done;
// by   — a date at most MGR_DAYS ahead and a reason: one FH_ALERT row, kind manswer (due = that day 5:00 petang);
// help — what he needs and a few words: one row, kind mhelp (detail = the need, staff_note = his words).
function mgrAnswer_(user, req) {
  CLOSED_MEMO_ = null;
  if (user.role !== 'Manager' && user.role !== 'Owner') return { ok: false, error: 'not_allowed' };
  var est = String(req.estate || ''), ref = String(req.ref || ''), mode = String(req.mode || '');
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    ROWS_MEMO_ = null;
    var l = lateLines_(est).items.filter(function (x) { return x.id === ref; })[0];
    if (mode === 'done') return l ? { ok: false, error: 'not_done', what: l.bm + (l.sub ? ' · ' + l.sub : '') } : Object.assign(todo_(user, { estate: est }), { done: 'done' });
    if (!l || !l.mg) return { ok: false, error: 'nothing_waiting' };
    var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), today = now.slice(0, 10);
    var row = { id: 'MA-' + est + '-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6), date: today, company: ESTATE_COMPANY[est] || '', estate: est,
      keyed_by: user.user_code, keyed_at: now, phone: String(req.phone || ''), status: 'active', replaces: '', received_at: now,
      chit: '', block: '', lot: '', direction: '', direction_by: '', ref: ref, due: '' };
    var why = String(req.why || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (why.length < 3) return { ok: false, error: 'need_reason' };
    if (mode === 'by') {
      var d = String(req.date || '');
      if (!/^\d{4}-\d\d-\d\d$/.test(d) || d <= today || d > dayAdd_(today, MGR_DAYS)) return { ok: false, error: 'need_when' };
      row.kind = 'manswer'; row.detail = l.bm.slice(0, 200); row.staff_note = why; row.due = d + ' ' + MGR_FROM;
    } else if (mode === 'help') {
      var need = (MGR_NEED[Number(req.need)] || [])[0];
      if (!need || req.need === '' || req.need == null) return { ok: false, error: 'need_what' };
      if (l.mst === 'help') return { ok: false, error: 'already' };
      row.kind = 'mhelp'; row.detail = need; row.staff_note = why;
    } else return { ok: false, error: 'bad_entry' };
    var ss = book_(), sh = roomTab_(ss, 'FH_ALERT'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    sh.appendRow(head.map(function (k) { return plain(row[k] === undefined ? '' : row[k]); }));
    return Object.assign(todo_(user, { estate: est }), { done: mode });
  } finally { lock.releaseLock(); }
}
// HQ (or the Owner) has arranged what the Pengurus asked for: one row, kind mhelpdone (ref = the request).
function helpDone_(user, req) {
  CLOSED_MEMO_ = null;
  if (user.role !== 'HQ' && user.role !== 'Owner') return { ok: false, error: 'not_allowed' };
  var est = String(req.estate || ''), ref = String(req.ref || ''), note = String(req.note || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  if (note.length < 3) return { ok: false, error: 'need_reason' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    ROWS_MEMO_ = null;
    var al = standingRows_('FH_ALERT', est), h = al.filter(function (a) { return a.kind === 'mhelp' && a.id === ref; })[0];
    if (!h) return { ok: false, error: 'nothing_waiting' };
    if (al.some(function (a) { return a.kind === 'mhelpdone' && a.ref === ref; })) return { ok: false, error: 'already' };
    var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    var row = { id: 'HD-' + est + '-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6), date: now.slice(0, 10), company: ESTATE_COMPANY[est] || '', estate: est,
      keyed_by: user.user_code, keyed_at: now, phone: String(req.phone || ''), status: 'active', replaces: '', received_at: now,
      chit: '', kind: 'mhelpdone', block: '', lot: '', detail: String(h.detail), staff_note: note, direction: '', direction_by: '', ref: ref, due: '' };
    var ss = book_(), sh = roomTab_(ss, 'FH_ALERT'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    sh.appendRow(head.map(function (k) { return plain(row[k] === undefined ? '' : row[k]); }));
    return Object.assign(todo_(user, { estate: est }), { done: 'help' });
  } finally { lock.releaseLock(); }
}
// The Pengurus (or the Owner) gives direction on a staff explanation: a new alert line replaces the old one.
function todoDirect_(user, req) {
  if (user.role !== 'Manager' && user.role !== 'Owner' && user.role !== 'HQ') return { ok: false, error: 'not_allowed' };
  var est = String(req.estate || ''), id = String(req.ref || ''), dir = String(req.direction || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  if (dir.length < 3) return { ok: false, error: 'need_reason' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    ROWS_MEMO_ = null;
    var a = standingRows_('FH_ALERT', est).find(function (x) { return x.id === id; });
    if (!a || !(EXPLAIN_KINDS[a.kind] || a.kind === 'doseask')) return { ok: false, error: 'nothing_waiting' };
    if (a.kind === 'doseask' && user.role !== 'Owner') return { ok: false, error: 'not_allowed' };   // v1.94: the Owner only
    // v1.55.1: the Pengurus answers Sunday work too (approved before the day, 5 Nov); SDK (HQ) only sees it.
    if (user.role === 'HQ') return { ok: false, error: 'not_allowed' };
    if (a.direction) return { ok: false, error: 'already' };
    var ss = book_(), sh = roomTab_(ss, 'FH_ALERT'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), un = '';
    try { readUsers_().list.forEach(function (u) { if (u.user_code === user.user_code) un = String(u.name).replace(/^'/, ''); }); } catch (e) {}
    var row = Object.assign({}, a, { id: 'AD-' + est + '-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6), keyed_by: user.user_code, keyed_at: now,
      phone: String(req.phone || ''), status: 'active', replaces: a.id, received_at: now, direction: dir, direction_by: un || user.user_code });
    sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    return Object.assign(todo_(user, { estate: est }), { done: 'direction' });
  } finally { lock.releaseLock(); }
}

// v1.32 C · Betulkan chit semalam: the clerk (or the Owner) asks the staff to fix a chit of the last 3 days.
// The ask is an alert line kind "fixask" (ref = the chit, detail = what is wrong); the staff's phone writes
// "fixdone" (ref = the ask) when the corrected chit is saved. The Pengurus is told; nobody approves.
// v1.75, 19 Nov 2026: 3 becomes 5, to match the phone (rooms/field/muster.js FIX_DAYS) and the 5-day work
// window Yu Chen set the same morning. The two numbers must move together: a phone offering BETULKAN on a
// day the office then refuses as too_old is worse than no button, because the staff keys the correction,
// is told it is saved, and it is thrown away at the office.
var FIX_DAYS = 5;
// The window counts TODAY, exactly as the phone counts it (rooms/field/work.js oldestOpen), so 5 means today
// and the 4 days before it: 15 Nov when today is the 19th. Counting daysAgo_(FIX_DAYS) instead made the
// office one day WIDER than the phone, which sounds harmless and is not: the clerk could ask for a fix on a
// day the staff's phone will not open, and he would get a red line he can never clear.
function fixFrom_() { return daysAgo_(FIX_DAYS - 1); }
function chitAsk_(user, req) {
  CLOSED_MEMO_ = null;   // v1.43: the day locks are read fresh in every call
  if (user.role !== 'Clerk' && user.role !== 'Owner') return { ok: false, error: 'not_allowed' };
  var est = String(req.estate || ''), chit = String(req.chit || ''), note = String(req.note || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  if (note.length < 3) return { ok: false, error: 'need_reason' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    ROWS_MEMO_ = null;
    var c = standingRows_('FH_CHIT', est).find(function (r) { return String(r.chit) === chit; });
    if (!c) return { ok: false, error: 'no_chit' };
    if (String(c.date) < fixFrom_()) return { ok: false, error: 'too_old' };
    var al = standingRows_('FH_ALERT', est), done = {};
    al.forEach(function (a) { if (a.kind === 'fixdone') done[String(a.ref)] = true; });
    if (al.some(function (a) { return a.kind === 'fixask' && String(a.ref) === chit && !done[a.id]; })) return { ok: false, error: 'already' };
    var ss = book_(), sh = roomTab_(ss, 'FH_ALERT'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    var row = { id: 'FX-' + est + '-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6), date: String(c.date), company: ESTATE_COMPANY[est] || '', estate: est,
      keyed_by: user.user_code, keyed_at: now, phone: String(req.phone || ''), status: 'active', replaces: '', received_at: now,
      chit: chit, kind: 'fixask', block: '', lot: '', detail: note, staff_note: '', direction: '', direction_by: '', ref: chit };
    sh.appendRow(head.map(function (k) { return plain(row[k] === undefined ? '' : row[k]); }));
    try { reopenDay_(user, est, String(c.date), chit, note); } catch (e) {}   // v1.43: a closed day opens for the fix
    return { ok: true, done: 'fixask', id: row.id };
  } finally { lock.releaseLock(); }
}
function chitFixes_(est) {
  var al = standingRows_('FH_ALERT', est), asks = {}, out = [];
  al.forEach(function (a) { if (a.kind === 'fixask') asks[a.id] = { ask: a, done: null }; });
  al.forEach(function (a) { if (a.kind === 'fixdone' && asks[String(a.ref)]) asks[String(a.ref)].done = a; });
  Object.keys(asks).forEach(function (k) { out.push(asks[k]); });
  return out;
}

// ---------------- v1.26 Rekod: the month's crop in detail, like the estate's Excel ----------------
// Bunches per harvester per day (and per block), every mill ticket, the month's budget, and each month
// of the year (bunches, MT) for the ABW. Names come from the worker list, old harvesters included.
// Read only. Everyone who sees the room's records may ask (staff, clerk, manager, HQ, Owner).
function budgetFor_(estate, month, co) {
  // v1.137 (Brief_Hasil_Ikut_Kawasan): a budget line belongs to one company. With no company asked, the estate's own
  // (its own company, or a line with none): Paitan's 275 MT is Paitan's alone; TKRS (PJSB) and 43 Acres (43AC) have their own.
  var b = null, want = co || ESTATE_COMPANY[estate] || '';
  standingRows_('LIST_BUDGET', estate).forEach(function (r) {
    var c = String(r.company || '');
    if (String(r.month).slice(0, 7) === month && (c === want || (!co && !c))) b = r;
  });
  return b ? { mt: Number(b.budget_mt) || 0, abw: Number(b.abw_kg) || 0, days: Number(b.work_days) || 0, note: String(b.note || '') } : null;
}
// 1.157: the harvester days of an estate loaded as a record (Kawananan). null where there are none, so every other
// estate's answer stays exactly as before.
function recDays_(estate, month, names) {
  var L = standingRows_('REC_HARVDAY', estate).filter(function (r) { return String(r.date).slice(0, 7) === month; });
  if (!L.length) return null;
  var days = [], men = {}, held = { lines: 0, bunches: 0, why: {} };
  L.forEach(function (r) {
    var d = Number(String(r.date).slice(8, 10));
    if (r.kind === 'M') {
      var w = String(r.worker_id), o = men[w] || (men[w] = { id: w, name: (names[w] || {}).name || w, days: {} });
      o.days[d] = String(r.mark); return;
    }
    if (r.kind !== 'D') return;
    var x = { date: String(r.date).slice(0, 10) };
    ['total', 'ha', 'a', 'rd', 'pr', 'ld', 'l', 's', 'ot', 'nm'].forEach(function (k) { x[k] = Number(r[k]) || 0; });
    days.push(x);
    held.lines += Number(r.held) || 0; held.bunches += Number(r.held_bunches) || 0;
    String(r.held_why || '').split(' ').filter(String).forEach(function (s) { var p = s.split(':'), q = held.why[p[0]] || (held.why[p[0]] = [0, 0]); q[0] += Number(p[1]) || 0; q[1] += Number(p[2]) || 0; });
  });
  days.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  return { days: days, held: held, men: Object.keys(men).map(function (k) { return men[k]; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; }) };
}
function crop_(estate, month) {
  var names = {};
  readRows_('LIST_PEOPLE', estate).standing.forEach(function (r) { names[r.worker_id] = { name: String(r.name), old: String(r.active).toUpperCase() === 'N' }; });
  var year = month.slice(0, 4), own = ESTATE_COMPANY[estate] || '', cos = {};
  // v1.137: every harvest line and ticket also carries its area (the company of its land). A harvest line keeps the
  // company it was saved with (the block's piece); a ticket takes its lorry's DN company (the DN rows have the block),
  // else its own. One lorry never mixes areas (YC Lee, 17 Dec 2026).
  var harv = [], tick = [], dn = {};
  standingRows_('FH_WORK', estate).forEach(function (r) {
    if (r.task_code !== HARVEST_CODE) return;
    var d = String(r.date);
    if (d.slice(0, 4) !== year || d.slice(0, 7) > month) return;
    var co = String(r.company || '') || own; cos[co] = true;
    harv.push({ r: r, d: d, co: co });
  });
  standingRows_('FH_DISPATCH', estate).forEach(function (r) { if (r.trip) dn[r.trip] = { dn: r.dn_no, bunches: (dn[r.trip] ? dn[r.trip].bunches : 0) + (Number(r.bunches) || 0), lorry: r.lorry, date: r.date, co: (dn[r.trip] && dn[r.trip].co) || String(r.company || '') }; });
  standingRows_('FH_TICKET', estate).forEach(function (r) {
    var d = String(r.date);
    if (d.slice(0, 4) !== year || d.slice(0, 7) > month) return;
    var co = (dn[r.trip] && dn[r.trip].co) || String(r.company || '') || own; cos[co] = true;
    tick.push({ r: r, d: d, co: co });
  });
  function build(only) {
    var months = {}, byW = {}, byB = {}, imp = false, tickets = [];
    function mo(m) { return months[m] || (months[m] = { month: m, bunches: 0, mt: 0, tickets: 0 }); }
    harv.forEach(function (x) {
      if (only && x.co !== only) return;
      var r = x.r, d = x.d, b = Number(r.bunches) || 0;
      mo(d.slice(0, 7)).bunches += b;
      if (d.slice(0, 7) !== month || !b) return;
      if (!live_(r)) imp = true;
      var day = Number(d.slice(8, 10)), w = String(r.worker_id);
      var o = byW[w] || (byW[w] = { id: w, name: (names[w] || {}).name || w, old: !!(names[w] || {}).old, days: {} });
      o.days[day] = (o.days[day] || 0) + b;
      var bk = String(r.block || '') || '?';
      var ob = byB[bk] || (byB[bk] = { block: bk, days: {} });
      ob.days[day] = (ob.days[day] || 0) + b;
    });
    tick.forEach(function (x) {
      if (only && x.co !== only) return;
      var r = x.r, d = x.d, mt = Number(r.nett_mt) || 0;
      mo(d.slice(0, 7)).mt += mt; mo(d.slice(0, 7)).tickets++;
      if (d.slice(0, 7) !== month) return;
      var t = dn[r.trip] || {}, bun = Number(r.bunches) || t.bunches || 0;
      tickets.push({ no: String(r.ticket_no), date: d, time: String(r.time || ''), mill: String(r.mill || ''), dn: String(r.do_no || t.dn || ''), lorry: String(r.lorry || t.lorry || ''),
        w1: Number(r.first_kg) || 0, w2: Number(r.second_kg) || 0, nett: mt, bunches: bun, abw: bun ? Math.round(mt * 1000 / bun * 100) / 100 : 0,
        rej: (Number(r.rej_ur) || 0) + (Number(r.rej_emp) || 0) + (Number(r.rej_rott) || 0), imp: !live_(r) });
    });
    tickets.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.time < b.time ? -1 : 1; });
    var list = Object.keys(months).sort().map(function (k) { var m = months[k]; m.mt = Math.round(m.mt * 100) / 100; m.abw = m.bunches && m.mt ? Math.round(m.mt * 1000 / m.bunches * 100) / 100 : 0; return m; });
    return { harvesters: Object.keys(byW).map(function (k) { return byW[k]; }).sort(function (a, b) { return a.old === b.old ? (a.name < b.name ? -1 : 1) : a.old ? 1 : -1; }),
      blocks: Object.keys(byB).sort().map(function (k) { return byB[k]; }), tickets: tickets, budget: budgetFor_(estate, month, only || null), months: list, imp: imp };
  }
  // Brief_Tan_Ikut_Ladang v1.0 (signed 29 Dec 2026): every month's target of the year, by the same rule as the month's budget.
  function targets(only) { var o = {}; for (var i = 1; i <= 12; i++) { var k = year + '-' + ('0' + i).slice(-2), b = budgetFor_(estate, k, only || null); if (b && b.mt) o[k] = b.mt; } return o; }
  var all = build(null);
  var out = { ok: true, estate: estate, month: month, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'),
    harvesters: all.harvesters, blocks: all.blocks, tickets: all.tickets, budget: all.budget, months: all.months, imp: all.imp, targets: targets(null) };
  var rec = recDays_(estate, month, names); if (rec) out.rec = rec;   // 1.157
  // v1.137: an estate with more than one area (the Paitan group: SPLT, PJSB = TKRS, 43AC) also gets each area's own crop,
  // in the same shape. Every other estate's answer is exactly as before.
  standingRows_('LIST_BUDGET', estate).forEach(function (r) { if (String(r.month).slice(0, 4) === year && r.company) cos[String(r.company)] = true; });
  var list = Object.keys(cos).filter(String);
  if (list.length > 1) {
    out.areas = {};
    list.sort(function (a, b) { return a === own ? -1 : b === own ? 1 : a < b ? -1 : 1; }).forEach(function (co) { out.areas[co] = build(co); out.areas[co].targets = targets(co); });
  }
  return out;
}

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
  if (tab === 'FL_AUDIT') return (sw.svcAudit || []).indexOf(c) >= 0;
  return tab === 'FL_SVCCHK' || tab === 'FL_REPAIR' ? (sw.svcLiew || []).indexOf(c) >= 0 : (sw.svcKeeper || []).indexOf(c) >= 0;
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
  // A machine that was moved is listed where it stands today, whatever estate its plan was loaded under (Brief_Senarai_Jentera §2.4).
  var M = {}, al = {};
  machRows_().forEach(function (r) { M[r.reg] = r; if (r.was_reg) al[svcReg_(r.was_reg)] = r.reg; });
  var l = readRows_('LIST_SVC', null).standing.filter(function (r) {
    var g = svcReg_(r.reg_no), m = M[al[g] || g];
    if (m && m.gone) return false;
    if (m && m.moved) { r.moved = true; return m.loc === estate; }
    return r.estate === estate;
  });
  return PRACTICE_ ? svcDemo_(estate).concat(l) : l;
}
function svcMonths_(d, n) {
  var p = String(d).slice(0, 10).split('-'), y = Number(p[0]), m = Number(p[1]) - 1 + n, dd = Number(p[2]);
  var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), x = new Date(Date.UTC(y, m, Math.min(dd, last)));
  return x.toISOString().slice(0, 10);
}
function svcDays_(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
function svcAt_(r) { return String(r.date).slice(0, 10) + ' ' + String(r.keyed_at).slice(11, 16); }
// Peringkat baik pulih: from each step, the steps that may follow (the same list as rooms/field/baiki.js). rep = the estate said
// Rosak. trb own mechanic checks, tcn contractor checks, tsk SDK checks, fnd problem found, sam sample from the estate, buy SDK
// is buying, way part on the way, mec / con / sdk who repairs. A step followed by itself is a new promised date.
var RP_NEXT_ = { rep: ['fnd', 'trb', 'tcn', 'tsk'], trb: ['fnd', 'tcn', 'tsk'], tcn: ['fnd', 'tsk'], tsk: ['fnd', 'tcn'], fnd: ['buy', 'sam', 'mec', 'con', 'sdk'],
  sam: ['buy'], buy: ['buy', 'way', 'sdk'], way: ['mec', 'con'], mec: ['mec', 'buy', 'sam', 'trb'], con: ['con', 'buy', 'sam', 'trb'], sdk: ['sdk', 'buy', 'sam', 'trb'] };
// The steps that stand, in the order the office got them: a row that takes back the last one removes it.
function rpStand_(rows) {
  var o = [];
  rows.forEach(function (r) { if (String(r.undo_of || '')) { if (o.length && String(o[o.length - 1].id) === String(r.undo_of)) o.pop(); } else o.push(r); });
  return o;
}
// Latihan: three made-up machines stand broken at three stages, so Liew can try his page at once. Counted back from today.
function rpDemo_() {
  var t = todayKL_(), ago = function (n) { return dayAdd_(t, -n); };
  function st(reg, n, why) { return { d: ago(n), k: ago(n) + ' 06:30', st: 'B', why: why, id: 'DEMO-B-' + reg }; }
  function rp(reg, n, step, note, ready) { return { id: 'DEMO-R-' + reg + '-' + step, date: ago(n), keyed_at: ago(n) + ' 09:00', keyed_by: 'Contoh', bd: 'DEMO-B-' + reg, reg_no: reg, step: step, note: note || '', ready: ready || '', undo_of: '' }; }
  return { sta: { LR9009: [st('LR9009', 6, 'Enjin')], BH8020: [st('BH8020', 12, 'Hidraulik')], GS8050: [st('GS8050', 1, 'Elektrik')] },
    rp: [rp('LR9009', 5, 'trb'), rp('LR9009', 4, 'fnd', 'Pam air bocor'), rp('LR9009', 4, 'buy', '', ago(1)),
      rp('BH8020', 12, 'trb'), rp('BH8020', 10, 'fnd', 'Hos hidraulik pecah'), rp('BH8020', 8, 'sdk', '', dayAdd_(t, 5))] };
}
// Everything the phone needs about one estate's machines: the plan, the last service, the meter, the status, what waits.
function svcUnits_(estate) {
  var today = todayKL_(), un = {}, jen = (switches_().jentera || []).indexOf(estate) >= 0, fl = {};
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  var list = svcList_(estate); if (!list.length) return [];
  var AL = machAlias_(), rg = function (v) { var g = svcReg_(v); return AL[g] || g; }, far = {}, any = false;
  list.forEach(function (L) { var g = rg(L.reg_no); if (L.moved) { far[g] = 1; any = true; } });
  // A moved machine keeps its records of every estate; the others read this estate only, as before.
  function rows(tab) { return any ? readRows_(tab, null).standing.filter(function (r) { return r.estate === estate || far[rg(r.reg_no)]; }) : standingRows_(tab, estate); }
  var demo = list.some(function (r) { return /^DEMO-/.test(String(r.id)); }) ? rpDemo_() : null;
  if (demo) jen = false;   // the made-up machines are on no chit: their status is keyed here
  var flOk = false;
  if (jen) { try { var F0 = fleet_(estate, new Date()); if (F0) { flOk = true; F0.forEach(function (u) { fl[u.reg] = u; }); } } catch (e) {} }
  // Found 1 Jan 2027: the chit holds only the machines that are on it (not a genset or a pickup), and Kerja asks the meter of a
  // backhoe and an excavator only. So each machine says for itself where its status (src) and its meter (msrc) are keyed.
  function onChit(g) { return jen && (!flOk || !!fl[g]); }
  var aud = {}; rows('FL_AUDIT').forEach(function (r) { var o = aud[r.svc_id]; if (!o || String(r.keyed_at) >= o.k) aud[r.svc_id] = { k: String(r.keyed_at), r: String(r.result), note: String(r.note || ''), by: un[r.keyed_by] || String(r.keyed_by), at: String(r.keyed_at).slice(0, 16) }; });
  var chk = {}; rows('FL_SVCCHK').forEach(function (r) { var o = chk[r.svc_id]; if (!o || String(r.keyed_at) >= o.at) chk[r.svc_id] = { r: String(r.result), note: String(r.note || ''), by: un[r.keyed_by] || String(r.keyed_by), at: String(r.keyed_at).slice(0, 16) }; });
  var svc = {}, met = {}, sta = {};
  if (demo) Object.keys(demo.sta).forEach(function (g) { sta[g] = demo.sta[g].slice(); });
  var rpr = {}, fot = {};
  (demo ? demo.rp : []).concat(rows('FL_REPAIR')).forEach(function (r) { (rpr[rg(r.reg_no)] = rpr[rg(r.reg_no)] || []).push(r); });
  if (jen || any) rows('FL_FOTO').forEach(function (r) { if (String(r.kind) === 'rosak') (fot[rg(r.reg_no)] = fot[rg(r.reg_no)] || []).push(r); });   // the chit's own photo of the fault
  rows('FL_SVC').forEach(function (r) { (svc[rg(r.reg_no)] = svc[rg(r.reg_no)] || []).push(r); });
  rows('FL_METER').forEach(function (r) { (met[rg(r.reg_no)] = met[rg(r.reg_no)] || []).push(r); });
  rows('FL_STATUS').forEach(function (r) { if (onChit(rg(r.reg_no)) && !far[rg(r.reg_no)]) return; (sta[rg(r.reg_no)] = sta[rg(r.reg_no)] || []).push({ d: String(r.date).slice(0, 10), k: svcAt_(r), st: String(r.state), why: String(r.why || ''), id: String(r.id), est: r.estate, by: un[r.keyed_by] || String(r.keyed_by) }); });
  if (jen || any) {
    var day = {};
    try { rows('FH_MACHDAY').forEach(function (r) {
      var g = rg(r.reg_no), d = machDay_(r.date); if (!d || d > today || (!jen && !far[g])) return;
      var m = day[g] = day[g] || {}; if (!m[d] || String(r.keyed_at) > m[d].k) m[d] = { d: d, k: String(r.keyed_at), st: String(r.state) === 'W' && !String(r.worker_id || '') ? 'N' : String(r.state), why: String(r.why || ''), by: un[r.keyed_by] || String(r.keyed_by) };
    }); } catch (e) {}
    Object.keys(day).forEach(function (g) { sta[g] = (sta[g] || []).concat(Object.keys(day[g]).sort().map(function (d) { return day[g][d]; })); });
  }
  if (any) standingRows_('FL_MACH', null).forEach(function (r) { var g = rg(r.reg_no); if (String(r.step) === 'ok' && Number(r.meter) > 0 && far[g]) (met[g] = met[g] || []).push({ meter: r.meter, date: String(r.date), moved: true }); });   // the reading on the day it was approved to move
  return list.map(function (L) {
    var reg = rg(L.reg_no), unit = String(L.unit || 'jam') === 'km' ? 'km' : 'jam', ivm = Number(L.iv_meter) || 0, ivmo = Number(L.iv_months) || 0, every = Math.max(1, Number(L.major_every) || 2);
    var u = { est: estate, reg: reg, kind: String(L.kind || ''), model: String(L.model || ''), unit: unit, ivm: ivm, ivmo: ivmo, drv: String(L.driver || ''), src: onChit(reg) ? 'chit' : '', msrc: onChit(reg) && /^(backhoe|excavator|mini)$/.test(String(L.kind || '')) ? 'kerja' : '',
      items: { minor: String(L.items_minor || '').split('|').filter(String), major: String(L.items_major || '').split('|').filter(String) } };
    var all = (svc[reg] || []).slice().sort(function (a, b) { return svcAt_(a) < svcAt_(b) ? -1 : 1; });
    var last = { date: String(L.last_date || '').slice(0, 10), meter: Number(L.last_meter) || 0, type: '' }, since = Number(L.since_major) || 0, bad = String(L.meter_ok || 'Y').toUpperCase() === 'N', open = null, back = null;
    u.svc = all.map(function (r) {
      var c = chk[r.id] || null, o = { id: String(r.id), date: String(r.date).slice(0, 10), type: String(r.type), meter: Number(r.meter) || 0, bad: String(r.meter_bad) === 'Y', items: String(r.items || '').split('|').filter(String),
        by: un[r.keyed_by] || String(r.keyed_by), code: String(r.keyed_by), at: String(r.keyed_at).slice(0, 16), done: String(r.done_by || ''), photos: Number(r.photos) || 0, note: String(r.note || ''), chk: c, aud: aud[r.id] || null };
      if (String(r.estate) !== estate) o.est = String(r.estate);   // keyed at the estate it stood at then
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
    u.week = (met[reg] || []).some(function (r) { return !r.moved && String(r.date).slice(0, 10) >= dayAdd_(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7)); });
    // who read the meter this week, for the one who looks on
    u.wby = ''; if (u.week) { var wk = (met[reg] || []).filter(function (r) { return !r.moved; }).sort(function (a, b) { return svcAt_(a) < svcAt_(b) ? 1 : -1; })[0]; if (wk) u.wby = un[wk.keyed_by] || String(wk.keyed_by); }
    var f = fl[reg];
    if (f) { if (f.meter != null && f.meter >= cur) { cur = f.meter; curAt = f.meterAt || curAt; } if (f.dead) bad = u.bad = true; }
    u.cur = cur; u.curAt = curAt;
    var left = bad || !ivm ? null : last.meter + ivm - cur, dueOn = last.date && ivmo ? svcMonths_(last.date, ivmo) : '', days = dueOn ? svcDays_(today, dueOn) : null;
    u.left = left; u.days = days; u.dueOn = dueOn;
    u.stage = open ? 'wait' : (left !== null && left <= 0) || (days !== null && days <= 0) ? 'due' : (left !== null && left <= SVC_SOON[unit]) || (days !== null && days <= SVC_SOON.days) ? 'soon' : 'none';
    // status: the run it stands in now, and the breakdowns before it
    var ev = (sta[reg] || []).slice().sort(function (a, b) { return a.k < b.k ? -1 : 1; }), runs = [];
    ev.forEach(function (e) { var r = runs[runs.length - 1]; if (r && r.st === e.st) { if (!r.why && e.why) r.why = e.why; r.to = e.d; } else runs.push({ st: e.st, from: e.d, to: e.d, why: e.why, id: e.id, est: e.est, by: e.by }); });
    var now = runs[runs.length - 1];
    u.st = now ? { st: now.st, since: now.from, why: now.why, by: now.by || '', days: svcDays_(now.from, today) + 1 } : { st: '', since: '', why: '', days: 0 };
    u.bd = []; runs.forEach(function (r, i) { if (r.st !== 'B') return; var end = runs[i + 1] ? runs[i + 1].from : ''; u.bd.push({ id: r.id || '', est: r.est && r.est !== estate ? r.est : undefined, from: r.from, to: end, why: r.why, days: end ? Math.max(1, svcDays_(r.from, end)) : svcDays_(r.from, today) + 1 }); });
    u.bd.reverse();
    u.bd.forEach(function (b) {
      b.key = u.src || !b.id ? b.from : b.id;   // a machine moved here brings the breakdowns its old chit wrote: those have no id
      if (u.src || !b.id) (fot[reg] || []).forEach(function (f) { var d = String(f.date).slice(0, 10); if (d >= b.from && (!b.to || d < b.to)) b.id = String(f.ref_id); });
      b.rp = rpStand_((rpr[reg] || []).filter(function (r) {
        var d = String(r.date).slice(0, 10); if (d < b.from) return false;
        return u.src ? !b.to || d < b.to || String(r.bd) === b.key : String(r.bd) === b.key;   // the chit's first day may be corrected later: its steps go by the dates
      })).map(function (r) { return { id: String(r.id), k: String(r.step), d: String(r.date).slice(0, 10), n: String(r.note || ''), r: String(r.ready || '').slice(0, 10), by: un[r.keyed_by] || String(r.keyed_by) }; });
    });
    return u;
  });
}
function servis_(user, estate, all) {
  // In Latihan the made-up machines stand at the estate being looked at only (the same six at every estate would repeat).
  var ests = all && !PRACTICE_ ? user.estates.filter(function (e) { return ESTATES_LIVE.indexOf(e) >= 0; }) : [estate], units = [];
  ests.forEach(function (e) { try { units = units.concat(svcUnits_(e)); } catch (x) {} });
  var sw = switches_(), c = String(user.user_code), own = user.role === 'Owner' || isPractice_(user);
  return { ok: true, estate: estate, all: !!all, today: todayKL_(), at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), units: units,
    jentera: (sw.jentera || []).filter(function (e) { return ests.indexOf(e) >= 0; }), keeper: own || (sw.svcKeeper || []).indexOf(c) >= 0, liew: own || (sw.svcLiew || []).indexOf(c) >= 0, audit: own || (sw.svcAudit || []).indexOf(c) >= 0, rp: 1, soon: SVC_SOON,
    ready: user.role === 'Owner' && !PRACTICE_ ? svcReady_(estate) : null };
}
// ---------------- Servis kenderaan, Part A second half (Brief_Servis_Kenderaan v1.0 §3 lines 3, 7, 8, 9 and §7) ----------------
function svcOnAt_(est) { return PRACTICE_ || ((switches_().live || {})['baru:servis'] || []).indexOf(est) >= 0; }
// Sedia untuk mula? Five ticks for one estate. Three are counted from the records; the Owner gives the other two.
function svcReady_(est) {
  var sw = switches_(), own = (sw.svcReady || {})[est] || {}, units = [], L = {}, need = [], full = 0;
  try { units = svcUnits_(est); } catch (e) {}
  units.forEach(function (u) { L[u.reg] = 1; if (u.last.date && (u.last.meter > 0 || u.bad)) full++; });
  try { machRows_().forEach(function (r) { if (!r.gone && r.loc === est && String(r.on_chit).toUpperCase() === 'Y') need.push(r.reg); }); } catch (e) {}
  var miss = need.filter(function (g) { return !L[g]; }), bad = units.filter(function (u) { return u.bad; }).length, keep = [];
  try { readUsers_().list.forEach(function (x) { if (x.status === 'active' && (sw.svcKeeper || []).indexOf(String(x.user_code)) >= 0 && String(x.estates).split(',').map(function (e) { return e.trim(); }).indexOf(est) >= 0) keep.push(String(x.name).replace(/^'/, '')); }); } catch (e) {}
  var t = [{ k: 'list', ok: units.length > 0 && !miss.length, a: need.length - miss.length, b: need.length, miss: miss.slice(0, 6) },
    { k: 'last', ok: units.length > 0 && full === units.length, a: full, b: units.length },
    { k: 'meter', ok: units.length > 0 && (!bad || !!own.meter), a: bad, own: own.meter || '' },
    { k: 'keeper', ok: keep.length > 0 && (sw.svcLiew || []).length > 0, a: keep.length, names: keep.slice(0, 6) },
    { k: 'latihan', ok: !!own.latihan, own: own.latihan || '' }];
  return { est: est, n: t.filter(function (x) { return x.ok; }).length, ticks: t };
}
// Perlu tindakan: the Owner and the estate's manager hear only of a late service and a breakdown of more than 3 days; the
// keeper gets one line from Monday until every meter of the week is in.
function svcTodo_(est, user, add, today) {
  // The one who confirms (Liew): how many services wait for him, over every estate that is on (YC Lee 31 Dec 2026, "Yes").
  if (user.role !== 'Owner' && (switches_().svcLiew || []).indexOf(String(user.user_code)) >= 0) {
    var wt = [], ests = PRACTICE_ ? [est] : user.estates.filter(function (e) { return ESTATES_LIVE.indexOf(e) >= 0 && svcOnAt_(e); });
    ests.forEach(function (e) { svcUnits_(e).forEach(function (u) { if (u.stage === 'wait') wt.push(u.reg); }); });
    if (wt.length) add({ id: 'SC:' + today, p: 2, ic: 'JT', bm: wt.length + ' servis untuk disahkan', en: wt.length + (wt.length > 1 ? ' services to confirm' : ' service to confirm'), sub: wt.slice(0, 5).join(', ') + (wt.length > 5 ? ' +' + (wt.length - 5) : ''), go: '#fleet/wait' });
  }
  if (!svcOnAt_(est)) return;
  var r = user.role, keeper = (switches_().svcKeeper || []).indexOf(String(user.user_code)) >= 0;
  if (r !== 'Owner' && r !== 'Manager' && !keeper) return;
  var units = svcUnits_(est);
  if (r === 'Owner' || r === 'Manager') {
    var late = units.filter(function (u) { return u.stage === 'due'; });
    if (late.length) add({ id: 'SV:' + est, p: 2, ic: 'JT', bm: late.length + ' servis kenderaan lewat', en: late.length + (late.length > 1 ? ' vehicle services late' : ' vehicle service late'), sub: late.slice(0, 5).map(function (u) { return u.reg; }).join(', ') + (late.length > 5 ? ' +' + (late.length - 5) : ''), go: '#fleet' });
    units.forEach(function (u) {
      if (u.src === 'chit' || u.st.st !== 'B' || u.st.days <= 3) return;   // an estate that keys the machine day has this line already (machTodo_)
      add({ id: 'MO:' + u.reg + ':' + u.st.since, p: 1, ic: '!', bm: 'Tersangkut: ' + u.reg + ' rosak ' + u.st.days + ' hari', en: 'Stuck: ' + u.reg + ' broken ' + u.st.days + ' days', sub: (u.st.why || 'rosak') + ' · sejak ' + shortD_(u.st.since) + ' · ' + est, go: '#fleet' });
    });
  }
  if (keeper) {
    var left = units.filter(function (u) { return u.msrc !== 'kerja' && !u.bad && !u.week; });
    if (left.length) add({ id: 'SM:' + dayAdd_(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7)), p: 3, ic: 'JT', bm: 'Meter kenderaan minggu ini: ' + left.length + ' belum dikunci', en: 'Vehicle meters this week: ' + left.length + ' not keyed yet', sub: left.slice(0, 5).map(function (u) { return u.reg; }).join(', ') + (left.length > 5 ? ' +' + (left.length - 5) : ''), go: '#fleet' });
  }
}
// ---------------- Senarai jentera · machine list: new, move, write off (Brief_Senarai_Jentera v1.0, signed 25 Dec 2026 9:20 pm) ----------------
// One list (LIST_MACHINES). HQ or Liew asks; nothing changes until the Owner taps LULUS; the one who asks never approves.
// On LULUS the office writes the machine's new line, which replaces the old one; the old one stays (Rule 4). Where a machine
// stands is worked out from that one line for any day, so a period move goes back by itself on its end date.
var MACH_EST = ['MELU', 'SSGT', 'PTAN', 'KWNN'];
var MACH_KINDS = { traktor: 'tractor', backhoe: 'backhoe', lori: 'lorry', excavator: 'excavator', pacuan: 'pickup', genset: 'genset' };
var MACH_OFF = ['Dijual', 'Rosak teruk', 'Kemalangan', 'Lain-lain'];
function machHome_(e) { return e === 'TKRS' ? 'PTAN' : String(e || ''); }   // Tangkarason is worked by the Paitan group
function machRows_(day) {
  var d = day || todayKL_(), all = readRows_('LIST_MACHINES', null).all, rep = {};
  all.forEach(function (r) { if (r.replaces) rep[r.replaces] = 1; });
  // a written-off machine (disposed) stays in the book: it is marked gone, and its number is never free again
  return all.filter(function (r) { return !rep[r.id] && (r.status === 'active' || r.status === 'disposed'); }).map(function (r0) {
    var r = Object.assign({}, r0), sv = String(r.serves || '').toUpperCase().split(/[\s,;\/]+/).filter(String), home = machHome_(r.home_estate);
    r.reg = svcReg_(r.reg_no);
    r.moved = !!(r.now_estate || r.home_from);
    r.lent = !!r.now_estate && String(r.now_from) <= d && (!r.now_to || d <= String(r.now_to));
    r.homeNow = r.home_from && d < String(r.home_from) ? machHome_(r.home_prev) : home;
    r.loc = r.lent ? String(r.now_estate) : !r.moved && sv.length === 1 ? machHome_(sv[0]) : r.homeNow;
    r.gone = String(r.status) === 'disposed' || (!!r.off_from && String(r.off_from) <= d);
    r.later = !!(r.now_estate && String(r.now_from) > d) || !!(r.home_from && String(r.home_from) > d) || !!(r.off_from && String(r.off_from) > d);
    return r;
  });
}
function machAlias_() { var o = {}; try { readRows_('LIST_MACHINES', null).standing.forEach(function (r) { if (r.was_reg) o[svcReg_(r.was_reg)] = svcReg_(r.reg_no); }); } catch (e) {} return o; }
function machCan_(user) {
  var sw = switches_(), c = String(user.user_code), P = isPractice_(user), own = user.role === 'Owner', aud = (sw.svcAudit || []).indexOf(c) >= 0, liew = (sw.svcLiew || []).indexOf(c) >= 0;
  return { ask: P || (!own && !aud && (user.role === 'HQ' || liew)), answer: P || own, rule: P || liew, see: P || own || aud || liew || user.role === 'HQ' };
}
function machAsks_() {
  var rows = standingRows_('FL_MACH', null), done = {};
  rows.forEach(function (r) { if (r.step === 'ok' || r.step === 'no') done[r.ref] = r; });
  return { rows: rows, open: rows.filter(function (r) { return r.step === 'ask' && !done[r.id]; }), done: done };
}
function machRead_(user) {
  var can = machCan_(user), today = todayKL_(), un = {}, sv = {}, A = machAsks_(), pend = {};
  if (!can.see) return { ok: false, error: 'not_allowed' };
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  (PRACTICE_ ? [] : ESTATES_LIVE).forEach(function (e) { try { svcUnits_(e).forEach(function (u) { sv[u.reg] = u; }); } catch (x) {} });
  if (PRACTICE_) readRows_('LIST_SVC', null).standing.forEach(function (r) { var m = svcReg_(r.reg_no); sv[m] = { last: { date: String(r.last_date), meter: Number(r.last_meter) }, unit: String(r.unit), ivm: Number(r.iv_meter), ivmo: Number(r.iv_months), every: Number(r.major_every) || 2, items: { minor: String(r.items_minor).split('|').filter(String), major: String(r.items_major).split('|').filter(String) }, open: '' }; });
  A.open.forEach(function (r) { pend[svcReg_(r.reg_no)] = r.id; });
  function rec(r) { return { ref: r.id, change: String(r.change), step: String(r.step), reg: svcReg_(r.reg_no), from: String(r.from_estate || ''), to: String(r.to_estate || ''), d1: String(r.d_from || '').slice(0, 10), d2: String(r.d_to || '').slice(0, 10), kind: String(r.kind || ''), model: String(r.model || ''), co: String(r.owner_co || ''),
    meter: r.meter === '' ? '' : Number(r.meter), reason: String(r.reason || ''), note: String(r.note || ''), by: un[r.keyed_by] || String(r.keyed_by), at: String(r.keyed_at).slice(0, 16) }; }
  var log = A.rows.filter(function (r) { return r.step === 'rule' || r.step === 'plate' || (r.step === 'ask' && A.done[r.id]); }).map(function (r) {
    var o = rec(r), d = A.done[r.id]; o.i = A.rows.indexOf(d || r); if (d) o.ans = { step: String(d.step), by: un[d.keyed_by] || String(d.keyed_by), at: String(d.keyed_at).slice(0, 16), note: String(d.note || '') };
    return o;
  }).sort(function (a, b) { return b.i - a.i; });   // newest answer first: the office only adds rows at the end
  return { ok: true, today: today, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), can: can, ests: MACH_EST, off: MACH_OFF, asks: A.open.map(rec), log: log.slice(0, 120), more: Math.max(0, log.length - 120),
    machines: machRows_(today).map(function (r) {
      var u = sv[r.reg];
      return { reg: r.reg, kind: String(r.kind), model: String(r.model || ''), year: String(r.year || ''), home: r.homeNow, loc: r.loc, co: String(r.owner_co || ''), gone: r.gone, lent: r.loc !== r.homeNow, to: r.lent ? String(r.now_to || '') : '', off: String(r.off_from || ''),
        next: r.later && !r.gone ? { to: r.now_estate && String(r.now_from) > today ? String(r.now_estate) : r.home_from && String(r.home_from) > today ? machHome_(r.home_estate) : '', from: r.now_estate && String(r.now_from) > today ? String(r.now_from) : r.home_from && String(r.home_from) > today ? String(r.home_from) : String(r.off_from) } : null,
        ask: pend[r.reg] || '', was: String(r.was_reg || ''), wait: !!(u && u.open), last: u && u.last.date ? { date: u.last.date, meter: u.last.meter, unit: u.unit } : null, rule: u ? { ivm: u.ivm, ivmo: u.ivmo, every: u.every, unit: u.unit, minor: u.items.minor, major: u.items.major } : null };
    }).sort(function (a, b) { return a.reg < b.reg ? -1 : 1; }) };
}
function machAction_(user, req) {
  var a = String(req.action), can = machCan_(user), today = todayKL_();
  if (!(a === 'machAsk' ? can.ask : a === 'machAnswer' ? can.answer : can.rule)) return { ok: false, error: 'not_allowed' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: 'busy' }; }
  try {
    ROWS_MEMO_ = {};   // under the lock nothing else writes: each tab is read once for the checks
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), seq = 0;
    var M = machRows_(today), A = machAsks_(), txt = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); };
    var one = function (g) { return M.filter(function (m) { return m.reg === g; })[0]; }, isD = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')); };
    function put(tab, est, f) {
      var sh = roomTab_(ss, tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = Object.assign({ id: 'MA-' + now.replace(/\D/g, '') + '-' + Math.random().toString(36).slice(2, 6) + (seq++), date: today, company: ESTATE_COMPANY[est] || '', estate: est, keyed_by: user.user_code, keyed_at: now,
        phone: String(req.phone || ''), status: 'active', replaces: '', received_at: now }, f);
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
      return row;
    }
    // the machine's new line: everything of the old one, then what changes; the old one is replaced, never touched
    function line(m, f, id) { var o = {}; ROOM_TABS.LIST_MACHINES.forEach(function (c) { o[c] = m[c]; }); put('LIST_MACHINES', f.home_estate || m.home_estate || m.estate, Object.assign(o, { id: id, date: m.date, replaces: m.id, status: m.status }, f)); }
    function done(x) { newGen_(); ROWS_MEMO_ = {}; return Object.assign(machRead_(user), { done: x }); }
    function waits(g) { return ESTATES_LIVE.some(function (e) { return svcUnits_(e).some(function (u) { return u.reg === g && !!u.open; }); }); }
    function taken(g) { return M.some(function (m) { return m.reg === g || svcReg_(m.was_reg) === g; }); }
    // the same checks when it is asked and again when it is approved: things may have changed in between
    function check(c, m, x) {
      if (c === 'new') return taken(x.reg) ? 'dup_reg' : '';
      if (!m || m.gone) return 'bad_machine';
      if (m.later) return 'mach_later';
      if (waits(m.reg)) return 'svc_waiting';
      if (c === 'R') return m.loc === m.homeNow ? 'mach_home' : '';
      if (c === 'off') return '';
      return x.to === m.loc ? 'mach_here' : x.to === m.homeNow ? 'mach_back' : '';
    }
    if (a === 'machAsk') {
      var c = String(req.change || ''), x = { reg: svcReg_(req.reg), to: String(req.to || ''), d1: String(req.d1 || ''), d2: '' }, m = one(x.reg);
      if (['new', 'S', 'B', 'T', 'R', 'off'].indexOf(c) < 0) return { ok: false, error: 'bad_entry' };
      if (A.open.some(function (r) { return svcReg_(r.reg_no) === x.reg; })) return { ok: false, error: 'already' };
      if (c === 'R' && m) x.to = m.homeNow;
      if (c === 'new') {
        if (!/^[A-Z0-9-]{3,14}$/.test(x.reg)) return { ok: false, error: 'bad_reg' };
        if (!MACH_KINDS[String(req.kind)]) return { ok: false, error: 'bad_kind' };
        if (req.co !== 'SPLT' && req.co !== 'PJSB') return { ok: false, error: 'bad_co' };
        if (String(req.meter == null ? '' : req.meter) === '' || !(Number(req.meter) >= 0)) return { ok: false, error: 'bad_meter' };
        x.d1 = today;
      } else {
        if (!isD(x.d1) || x.d1 < dayAdd_(today, -31) || x.d1 > dayAdd_(today, 120)) return { ok: false, error: 'bad_date' };
        if (c === 'B') { x.d2 = String(req.d2 || ''); if (!isD(x.d2) || x.d2 < x.d1 || x.d2 < today) return { ok: false, error: 'bad_until' }; }
        if (c === 'off' && MACH_OFF.indexOf(String(req.reason)) < 0) return { ok: false, error: 'need_reason' };
      }
      if (c !== 'off' && c !== 'R' && MACH_EST.indexOf(x.to) < 0) return { ok: false, error: 'bad_estates' };
      var e1 = check(c, m, x); if (e1) return { ok: false, error: e1 };
      put('FL_MACH', c === 'new' ? x.to : m.loc, { step: 'ask', change: c, reg_no: x.reg, from_estate: m ? m.loc : '', to_estate: c === 'off' ? '' : x.to, d_from: x.d1, d_to: x.d2, kind: c === 'new' ? String(req.kind) : String(m.kind), model: c === 'new' ? txt(req.model, 60) : String(m.model || ''),
        owner_co: c === 'new' ? String(req.co) : String(m.owner_co || ''), meter: c === 'new' ? Number(req.meter) : '', reason: c === 'off' ? String(req.reason) : '', note: txt(req.note, 200) });
      return done('ask');
    }
    if (a === 'machAnswer') {
      var q = A.open.filter(function (r) { return r.id === String(req.ref || ''); })[0];
      if (!q) return { ok: false, error: 'nothing_waiting' };
      if (String(q.keyed_by) === String(user.user_code) && !isPractice_(user)) return { ok: false, error: 'same_person' };
      var qc = String(q.change), g = svcReg_(q.reg_no), qm = one(g), cur = '';
      if (req.ok) {
        var y = { reg: g, to: String(q.to_estate || '') }, e2 = check(qc, qm, y); if (e2) return { ok: false, error: e2 };
        var d1 = String(q.d_from).slice(0, 10), nid = 'FLT-' + q.id;
        if (qc !== 'new') ESTATES_LIVE.forEach(function (e) { svcUnits_(e).forEach(function (u) { if (u.reg === g) cur = u.cur; }); });
        if (qc === 'new') {
          var kd = MACH_KINDS[String(q.kind)], like = readRows_('LIST_SVC', null).standing.concat(PRACTICE_ ? svcDemo_(y.to) : []).filter(function (r) { return String(r.kind) === kd; });
          like = like.filter(function (r) { return r.estate === y.to; })[0] || like[0];
          put('LIST_MACHINES', y.to, { id: nid, reg_no: g, kind: String(q.kind), model: String(q.model || ''), year: today.slice(0, 4), home_estate: y.to, owner_co: String(q.owner_co), on_chit: FLEET_KIND[String(q.kind)] ? 'Y' : 'N', note: 'Kenderaan baharu, lulus ' + today });
          if (like) put('LIST_SVC', y.to, { id: 'LS-' + q.id, reg_no: g, kind: kd, model: String(q.model || ''), unit: like.unit, iv_meter: like.iv_meter, iv_months: like.iv_months, major_every: like.major_every, since_major: 0, last_date: today, last_meter: Number(q.meter) || 0, meter_ok: 'Y', items_minor: like.items_minor, items_major: like.items_major, driver: '' });
        } else if (qc === 'off') line(qm, d1 <= today ? { status: 'disposed', off_from: d1 } : { off_from: d1 }, nid);
        else if (qc === 'T') line(qm, { home_estate: y.to, home_prev: qm.homeNow, home_from: d1, now_estate: '', now_from: '', now_to: '' }, nid);
        else if (qc === 'R') line(qm, d1 <= today ? { now_estate: '', now_from: '', now_to: '', home_prev: qm.homeNow, home_from: d1 } : { now_estate: qm.loc, now_from: String(qm.now_from || today), now_to: dayAdd_(d1, -1), home_prev: qm.homeNow, home_from: String(qm.home_from || '2026-01-01') }, nid);
        else line(qm, { home_estate: qm.homeNow, home_prev: '', home_from: '', now_estate: y.to, now_from: d1, now_to: qc === 'B' ? String(q.d_to).slice(0, 10) : '' }, nid);
      }
      put('FL_MACH', q.estate, { ref: q.id, step: req.ok ? 'ok' : 'no', change: qc, reg_no: g, from_estate: q.from_estate, to_estate: q.to_estate, d_from: q.d_from, d_to: q.d_to, kind: q.kind, model: q.model, owner_co: q.owner_co, meter: cur, reason: q.reason, note: txt(req.note, 200) });
      return done(req.ok ? 'ok' : 'no');
    }
    var mr = one(svcReg_(req.reg)); if (!mr || mr.gone) return { ok: false, error: 'bad_machine' };
    if (a === 'machRule') {
      // Liew corrects the service rule of one machine: a new line of its plan; the history and the last service stay as they are.
      var iv = Number(req.ivm), mo = Number(req.ivmo), ev = Number(req.every), L1 = function (v) { return (Array.isArray(v) ? v : []).map(function (t) { return txt(t, 60).replace(/\|/g, '/'); }).filter(String).slice(0, 20).join('|'); }, mi = L1(req.minor), ma = L1(req.major);
      if (!(iv >= 0 && iv <= 100000) || !(mo >= 1 && mo <= 24) || !(ev >= 1 && ev <= 12) || !mi) return { ok: false, error: 'bad_rule' };
      var ALr = machAlias_(), old = readRows_('LIST_SVC', null).standing.filter(function (r) { var z = svcReg_(r.reg_no); return (ALr[z] || z) === mr.reg; })[0], base = {};
      if (old) ROOM_TABS.LIST_SVC.forEach(function (k) { base[k] = old[k]; });
      else base = { reg_no: mr.reg, kind: MACH_KINDS[String(mr.kind)] || String(mr.kind), model: mr.model, unit: /^(lori|pacuan)$/.test(String(mr.kind)) ? 'km' : 'jam', since_major: 0, last_date: today, last_meter: 0, meter_ok: 'Y', driver: '' };
      put('LIST_SVC', old ? old.estate : mr.loc, Object.assign(base, { iv_meter: iv, iv_months: mo, major_every: ev, items_minor: mi, items_major: ma, replaces: old ? old.id : '' }));
      put('FL_MACH', mr.loc, { step: 'rule', change: 'rule', reg_no: mr.reg, from_estate: mr.loc, kind: mr.kind, owner_co: mr.owner_co, note: (old ? old.iv_meter + ' / ' + old.iv_months + ' bulan → ' : '') + iv + ' / ' + mo + ' bulan' });
      return done('rule');
    }
    // machPlate: a temporary number (BARU-01) is replaced once by the real plate; every old record stays joined to it.
    var nw = svcReg_(req.plate);
    if (!/^BARU-/.test(mr.reg) || mr.was_reg) return { ok: false, error: 'plate_done' };
    if (!/^[A-Z0-9-]{3,14}$/.test(nw) || /^BARU-/.test(nw)) return { ok: false, error: 'bad_reg' };
    if (taken(nw) || A.open.some(function (r) { return svcReg_(r.reg_no) === nw; })) return { ok: false, error: 'dup_reg' };
    if (A.open.some(function (r) { return svcReg_(r.reg_no) === mr.reg; })) return { ok: false, error: 'already' };
    line(mr, { reg_no: nw, was_reg: mr.reg }, 'FLT-PL-' + nw);
    put('FL_MACH', mr.loc, { step: 'plate', change: 'plate', reg_no: nw, from_estate: mr.loc, kind: mr.kind, owner_co: mr.owner_co, note: mr.reg + ' → ' + nw });
    return done('plate');
  } finally { ROWS_MEMO_ = null; lock.releaseLock(); }
}
var MACH_WORD_ = { 'new': ['Kenderaan baharu', 'New vehicle'], S: ['Sokongan sementara', 'Lent'], B: ['Agihan bertempoh', 'For a period'], T: ['Pindah tetap', 'Moved for good'], R: ['Pulang ke estet asal', 'Back to its home estate'], off: ['Lupus', 'Write off'] };
// The Owner: each change that waits for him. After his answer, for 3 days: HQ, Liew, and the manager and keeper of both estates.
function machListTodo_(est, user, add, today) {
  var r = user.role, sw = switches_(), c = String(user.user_code), A = machAsks_(), un = {};
  if (!A.rows.length) return;
  function way(q) { return (q.from_estate ? q.from_estate : '') + (q.from_estate && q.to_estate ? ' → ' : '') + (q.to_estate || ''); }
  if (r === 'Owner') {
    try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
    A.open.forEach(function (q) { var w = MACH_WORD_[q.change] || [q.change, q.change]; add({ id: 'MV:' + q.id, p: 1, ic: 'JT', bm: svcReg_(q.reg_no) + ' · ' + w[0] + ' · tunggu LULUS', en: svcReg_(q.reg_no) + ' · ' + w[1] + ' · waits for your approval', sub: way(q) + ' · ' + (un[q.keyed_by] || q.keyed_by) + ' minta ' + shortD_(q.date), go: '#machines' }); });
    return;
  }
  var tell = r === 'HQ' || r === 'Manager' || (sw.svcKeeper || []).indexOf(c) >= 0 || (sw.svcLiew || []).indexOf(c) >= 0;
  if (!tell) return;
  A.rows.forEach(function (q) {
    if ((q.step !== 'ok' && q.step !== 'no') || String(q.date) < dayAdd_(today, -3)) return;
    var all = r === 'HQ' || (sw.svcLiew || []).indexOf(c) >= 0;
    if (!all && (q.step === 'no' || (q.from_estate !== est && q.to_estate !== est))) return;   // a refusal goes to the one who asks only
    var w = MACH_WORD_[q.change] || [q.change, q.change];
    add({ id: 'MA:' + q.id, p: 4, ic: 'JT', bm: svcReg_(q.reg_no) + ' · ' + w[0] + (q.step === 'ok' ? ' · LULUS' : ' · DITOLAK'), en: svcReg_(q.reg_no) + ' · ' + w[1] + (q.step === 'ok' ? ' · approved' : ' · refused'), sub: way(q) + ' · mula ' + shortD_(q.d_from) + (q.d_to ? ' hingga ' + shortD_(q.d_to) : '') + (q.note ? ' · ' + q.note : ''), go: '' });
  });
}
// 1.146 Gambar servis (Brief_Servis_Kenderaan v1.0, section 3 "Photos"; YC Lee 25 Dec 2026, 5:06 pm: "It should keep the
// photo for cross check"). The pictures the keeper takes with a service or a breakdown are kept, so Liew and the auditor can
// look at them. The phone shrinks each one to about 150 KB and sends it after its record. The picture is a file in one Drive
// folder of the script's owner; FL_FOTO holds one row per picture with the file's id. Nobody is given the folder: a picture
// is read back only through E-Book, by a person who may key or confirm services at that estate. Nothing is deleted; the
// same picture sent twice is kept once. Latihan has its own folder, so practice pictures never sit with the real ones.
var FOTO_OK_ = false;
var FOTO_MAX_B64 = 400000;   // about 300 KB of picture; the phone aims at 150 KB
function fotoFolder_() {
  var p = PropertiesService.getScriptProperties(), key = PRACTICE_ ? 'FOTO_FOLDER_L' : 'FOTO_FOLDER', id = p.getProperty(key), f = null;
  if (id) { try { f = DriveApp.getFolderById(id); } catch (e) { f = null; } }
  if (!f) { f = DriveApp.createFolder(PRACTICE_ ? 'E-Book gambar servis (LATIHAN)' : 'E-Book gambar servis'); p.setProperty(key, f.getId()); }
  return f;
}
function fotoSrc_(est, ref) {
  var r = standingRows_('FL_SVC', est).filter(function (x) { return x.id === ref; })[0];
  if (r) return { tab: 'FL_SVC', row: r };
  r = standingRows_('FL_STATUS', est).filter(function (x) { return x.id === ref; })[0];
  if (r) return { tab: 'FL_STATUS', row: r };
  // the photo of a machine the chit calls broken. A chit corrected before its photo was sent still counts, so .all
  r = readRows_('FH_MACHDAY', est).all.filter(function (x) { return x.id === ref && String(x.state) === 'B'; })[0];
  if (r) return { tab: 'FH_MACHDAY', row: r };
  // 1.152: the proof photo of a meeting action (the "done" row), or the photo of the meeting itself (the "start" row)
  r = standingRows_('FH_MEET', est).filter(function (x) { return x.id === ref && (x.kind === 'done' || x.kind === 'start'); })[0];
  return r ? { tab: 'FH_MEET', row: r } : null;
}
function fotoSave_(user, req) {
  var est = String(req.estate || ''), ref = String(req.ref || ''), n = Number(req.n) || 0, data = String(req.data || '');
  if (user.estates.indexOf(est) < 0) return { ok: false, error: 'not_your_estate' };
  var meetF = standingRows_('FH_MEET', est).some(function (x) { return x.id === ref; });   // 1.152: a meeting photo needs no service role
  var src = fotoSrc_(est, ref), chitF = !!src && src.tab === 'FH_MACHDAY';   // the one who keyed that chit sends its photo; checked below
  if (!meetF && !chitF && !svcMay_(user, 'FL_SVC') && !canWrite_(user, 'FH_MACHDAY', { estate: est })) return { ok: false, error: 'not_allowed' };
  if (!ref || n < 1 || n > 3 || data.length < 200 || data.length > FOTO_MAX_B64 || !/^[A-Za-z0-9+\/]+=*$/.test(data)) return { ok: false, error: 'bad_foto' };
  if (!src) return { ok: false, error: 'foto_wait' };            // its record has not arrived yet: the phone tries again
  if (String(src.row.keyed_by) !== String(user.user_code)) return { ok: false, error: 'not_allowed' };
  if (standingRows_('FL_FOTO', est).some(function (x) { return x.ref_id === ref && Number(x.n) === n; })) return { ok: true, dup: true };
  var bytes;
  try { bytes = Utilities.base64Decode(data); } catch (e) { return { ok: false, error: 'bad_foto' }; }
  if (!(bytes.length > 2 && (bytes[0] & 255) === 255 && (bytes[1] & 255) === 216)) return { ok: false, error: 'bad_foto' };   // a JPEG only
  var file;
  try { file = fotoFolder_().createFile(Utilities.newBlob(bytes, 'image/jpeg', est + '-' + (src.tab === 'FH_MEET' ? 'MESYUARAT' : svcReg_(src.row.reg_no)) + '-' + String(src.row.date).slice(0, 10) + '-' + ref + '-' + n + '.jpg')); }
  catch (e) { return { ok: false, error: 'foto_drive' }; }      // Drive not allowed yet, or full: the phone keeps the picture
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var row = { id: 'FO-' + ref + '-' + n, date: String(src.row.date).slice(0, 10), company: String(src.row.company || ''), estate: est, keyed_by: user.user_code,
    keyed_at: /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(req.at || '')) ? String(req.at) : now, phone: String(req.phone || ''), status: 'active', replaces: '',
    ref_id: ref, reg_no: src.tab === 'FH_MEET' ? 'MESYUARAT' : String(src.row.reg_no), n: n, kind: String(req.kind || '').slice(0, 20), file_id: file.getId(), bytes: bytes.length };
  var r;
  FOTO_OK_ = true;
  try { r = saveRow(user, 'FL_FOTO', row); } finally { FOTO_OK_ = false; }
  if (!r || !r.ok) { try { file.setTrashed(true); } catch (e) {} return { ok: false, error: (r && r.error) || 'busy' }; }   // the row did not go in: no file is left without its row
  newGen_();
  return { ok: true, id: row.id };
}
function fotoGet_(user, req) {
  var est = String(req.estate || ''), ref = String(req.ref || '');
  if (user.estates.indexOf(est) < 0) {
    // a machine moved to one of his estates brings its history: he may look at a picture keyed at the estate it came from
    var fs = fotoSrc_(est, ref), fg = fs && fs.row.reg_no ? svcReg_(fs.row.reg_no) : '', fm = fg && machRows_().filter(function (m) { return m.reg === fg || svcReg_(m.was_reg) === fg; })[0];
    if (!fm || !fm.moved || user.estates.indexOf(fm.loc) < 0) return { ok: false, error: 'not_your_estate' };
  }
  if (!standingRows_('FH_MEET', est).some(function (x) { return x.id === ref; }) && !svcMay_(user, 'FL_SVC') && !svcMay_(user, 'FL_SVCCHK') && !svcMay_(user, 'FL_AUDIT')) return { ok: false, error: 'not_allowed' };   // 1.152: anyone at the estate may look at a meeting's photo
  var un = {};
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  var out = [];
  standingRows_('FL_FOTO', est).filter(function (x) { return x.ref_id === ref; }).sort(function (a, b) { return Number(a.n) - Number(b.n); }).forEach(function (x) {
    var d = '';
    try { d = Utilities.base64Encode(DriveApp.getFileById(String(x.file_id)).getBlob().getBytes()); } catch (e) { d = ''; }
    out.push({ n: Number(x.n), kind: String(x.kind || ''), at: String(x.keyed_at).slice(0, 16), by: un[x.keyed_by] || String(x.keyed_by), data: d });
  });
  return { ok: true, ref: ref, fotos: out };
}
function svcErr_(user, tab, row, adding) {
  if (!/^FL_/.test(String(tab))) return '';
  if (tab === 'FL_MACH') return 'not_allowed';   // Senarai jentera: only the office writes it
  if (tab === 'FL_FOTO') return FOTO_OK_ ? '' : 'not_allowed';   // 1.146: only fotoSave_ writes a picture's row, never a phone directly
  var est = String(row.estate), AL = machAlias_(), reg = svcReg_(row.reg_no), today = todayKL_();
  reg = AL[reg] || reg;
  if (standingRows_(tab, est).some(function (r) { return r.id === row.id; })) return '';   // the same row sent again: answered as before
  if (String(row.date) > today) return 'bad_date';
  var u = svcUnits_(est).filter(function (x) { return x.reg === reg; })[0];
  if (!u) return 'bad_machine';
  var mine = (adding || []).filter(function (r) { var g = svcReg_(r.reg_no); return (AL[g] || g) === reg; });
  if (tab === 'FL_AUDIT') {
    var sa = u.svc.filter(function (x) { return x.id === String(row.svc_id); })[0];
    if (!sa || (sa.chk && sa.chk.r === 'back') || (row.result !== 'ok' && row.result !== 'issue')) return 'bad_svc';
    if (sa.code === String(user.user_code) && user.role !== 'Owner' && !isPractice_(user)) return 'svc_same';
    return '';
  }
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
  if (tab === 'FL_REPAIR') {
    var b = u.st.st === 'B' && u.bd[0] && !u.bd[0].to ? u.bd[0] : null;
    if (!b) return 'rp_fixed';                                      // the estate has already keyed it back to work
    if (u.src !== 'chit' && String(row.bd) !== b.key) return 'rp_moved';
    var run = rpStand_(b.rp.concat(mine)), last9 = run[run.length - 1], now9 = last9 ? String(last9.k || last9.step) : 'rep';
    if (String(row.undo_of || '')) return last9 && String(last9.id) === String(row.undo_of) ? '' : 'rp_moved';
    if ((RP_NEXT_[now9] || []).indexOf(String(row.step)) < 0) return 'rp_moved';   // somebody else keyed a step first
    if (row.step === 'fnd' && !String(row.note || '').trim()) return 'need_fault';
    if (String(row.ready || '') && (!/^\d{4}-\d{2}-\d{2}$/.test(String(row.ready)) || String(row.ready) < String(row.date) || ['buy', 'mec', 'con', 'sdk'].indexOf(String(row.step)) < 0)) return 'bad_ready';
    return '';
  }
  if (tab === 'FL_METER' ? u.msrc === 'kerja' : u.src === 'chit') return 'from_kerja';   // this machine's status is keyed in the chit, or its meter in Kerja
  if (tab === 'FL_METER') return u.bad ? 'bad_meter' : Number(row.meter) >= u.cur && Number(row.meter) > 0 ? '' : 'bad_meter';
  if (tab === 'FL_STATUS') {
    if (SVC_STATES.indexOf(String(row.state)) < 0) return 'bad_state';
    if (row.state === 'B' && (SVC_WHY.indexOf(String(row.why)) < 0 || (Number(row.photos) || 0) < 1)) return 'need_why';
    return '';
  }
  return 'bad_svc';
}

// ---------------- 1.147 Borang penyelenggaraan · the group's maintenance forms, filled from Kerja (Brief v1.0, 25 Dec 2026) ----------------
// F2 = Form002 Loose Fruit, F3 = Form003 Maintenance 1, F4 = Form004 Maintenance 2 (manuring, spraying). Machine operators have
// their own log book; general jobs (creche, guard, houses) have no maintenance form.
var FORM_OF_ = (function () {
  var o = { LF: 'F2' };
  ['MAN', 'PF', 'CPS', 'SS', 'BS', 'LS', 'OS', 'VOPS', 'RS'].forEach(function (k) { o[k] = 'F4'; });
  ['SL', 'BUS', 'DEC', 'RP', 'SF', 'CR', 'BU', 'AS', 'AP', 'SP', 'LG/UL', 'PCBC', 'PCB', 'PCR', 'PCT', 'PCTB', 'PCO', 'DTL', 'DCR', 'DCO',
    'RMF', 'RMM', 'GFR', 'GMR', 'RPC', 'CSR', 'CSC', 'CSB', 'RMR', 'CRP', 'RMPS', 'CPSP'].forEach(function (k) { o[k] = 'F3'; });
  return o;
})();
var FORM_CLEAN_FROM = '2027-01-04';   // the clean weeks count from this Monday; before it is practice (YC Lee 25 Dec 2026)
// Who may check: the clerk ticks and signs DISEMAK; the manager approves, or the staff where the clerk keys the work (Meliau).
function formMay_(user, row, kk) {
  if (user.role === 'Owner') return true;
  if (!row) return ['Clerk', 'Manager', 'Staff'].indexOf(user.role) >= 0;
  if (row.kind === 'approved') return user.role === 'Manager' || (user.role === 'Staff' && ((kk || switches_().keraniKerja || []).indexOf(String(row.estate)) >= 0 || (isPractice_(user) && KERANI_KERJA_LATIHAN.indexOf(String(row.estate)) >= 0)));
  return user.role === 'Clerk';
}
function formCheckErr_(user, tab, row) {
  if (tab !== 'FH_FORMCHECK') return '';
  if (String(row.form).slice(0, 2) === 'KU') return kadarCheckErr_(user, row);   // 1.148: the piece rate form keeps its checks here too (Rule 5)
  if (!FORM_OF_[row.form] || !/^\d{4}-\d{2}$/.test(String(row.month)) || String(row.date).slice(0, 7) !== String(row.month)) return 'bad_form';
  if (row.kind === 'tick') return /^(same|diff|none)$/.test(String(row.result)) ? '' : 'bad_form';
  if (row.kind !== 'checked' && row.kind !== 'approved') return 'bad_form';
  var f = forms_(String(row.estate), String(row.month)).forms.filter(function (x) { return x.task === row.form; })[0];
  if (!f) return 'bad_form';
  if (row.kind === 'approved' && !f.checked) return 'bad_form_order';                                             // after the clerk
  if (row.kind === 'approved' && user.role !== 'Owner' && f.checked.code === user.user_code) return 'bad_form_same';   // never one's own check
  return '';
}
function minAt_(r) { var k = String(r.keyed_at).slice(0, 16), c = String(r.received_at).slice(0, 16); return c && c < k ? c : k; }
function forms_(estate, month) {
  var W = readRows_('FH_WORK', estate), names = {}, un = {}, chg = {}, days = {}, F = {};
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  readRows_('LIST_PEOPLE', estate).standing.forEach(function (r) { names[r.worker_id] = String(r.name); });
  // The last time anything in a job's day changed (a correction or a removed line too): an older tick no longer stands.
  W.all.forEach(function (r) {
    if (!FORM_OF_[r.task_code]) return;
    var k = r.task_code + '|' + String(r.date).slice(0, 10), at = String(r.received_at || r.keyed_at).slice(0, 16);
    if (!chg[k] || at > chg[k]) chg[k] = at;
  });
  function n(v) { return Number(v) || 0; }
  W.standing.forEach(function (r) {
    if (!FORM_OF_[r.task_code]) return;
    var d = String(r.date).slice(0, 10), in_ = d.slice(0, 7) === month;
    if (!in_ && d < FORM_CLEAN_FROM) return;
    (days[r.task_code] || (days[r.task_code] = {}))[d] = true;
    if (!in_) return;
    var f = F[r.task_code] || (F[r.task_code] = { task: r.task_code, form: FORM_OF_[r.task_code], w: {} });
    var w = f.w[r.worker_id] || (f.w[r.worker_id] = { id: r.worker_id, name: names[r.worker_id] || String(r.worker_id), days: {} });
    var dd = Number(d.slice(8, 10)), c = w.days[dd] || (w.days[dd] = { u: {}, bags: 0, blk: [], lot: [] }), u = String(r.unit || 'day');
    c.u[u] = Math.round((n(c.u[u]) + n(r.qty)) * 1000) / 1000;
    c.bags += n(r.bags);
    if (r.block && c.blk.indexOf(String(r.block)) < 0) c.blk.push(String(r.block));
    String(r.lot || '').split(/[\s,]+/).forEach(function (l) { if (l && c.lot.indexOf(l) < 0) c.lot.push(l); });
  });
  var tick = {}, sign = {};
  standingRows_('FH_FORMCHECK', estate).forEach(function (r) {
    var at = minAt_(r), o = { r: String(r.result), at: at, by: un[r.keyed_by] || String(r.keyed_by), code: String(r.keyed_by) };
    var m = r.kind === 'tick' ? tick : sign, k = r.kind === 'tick' ? r.form + '|' + String(r.date).slice(0, 10) : r.kind + '|' + r.form + '|' + r.month;
    if (!m[k] || at >= m[k].at) m[k] = o;
  });
  function state(task, d) {
    var k = task + '|' + d, t = tick[k];
    if (!t || (t.r !== 'same' && t.r !== 'diff')) return { r: '' };
    if (t.at < (chg[k] || '')) return { r: '', was: t.r };   // Kerja changed after the tick: check that day again
    return { r: t.r, by: t.by, at: t.at };
  }
  var out = Object.keys(F).sort().map(function (k) {
    var f = F[k], ds = Object.keys(days[k]).filter(function (d) { return d.slice(0, 7) === month; }).sort(), last = '', all = true;
    f.days = {};
    ds.forEach(function (d) { var s = state(k, d); f.days[Number(d.slice(8, 10))] = s; if (s.r !== 'same') all = false; if ((chg[k + '|' + d] || '') > last) last = chg[k + '|' + d]; });
    var c = sign['checked|' + k + '|' + month], a = sign['approved|' + k + '|' + month];
    f.checked = c && all && c.at >= last ? { by: c.by, at: c.at, code: c.code } : null;
    f.approved = f.checked && a && a.at >= c.at ? { by: a.by, at: a.at } : null;
    f.w = Object.keys(f.w).map(function (x) { return f.w[x]; }).sort(function (a, b) { return a.name < b.name ? -1 : 1; });
    return f;
  });
  // Clean weeks, Monday to Sunday: every job with work that week ticked "same" on every day. All the estate's forms together.
  var weeks = [], today = todayKL_();
  for (var a = FORM_CLEAN_FROM; a <= today && weeks.length < 60; a = dayAdd_(a, 7)) {
    var w = { a: a, b: dayAdd_(a, 5), work: 0, same: 0, diff: 0, over: dayAdd_(a, 6) < today };
    Object.keys(days).forEach(function (k) { Object.keys(days[k]).forEach(function (d) { if (d < a || d > dayAdd_(a, 6)) return; w.work++; var r = state(k, d).r; if (r) w[r]++; }); });
    weeks.push(w);
  }
  return { ok: true, estate: estate, month: month, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), forms: out, weeks: weeks, cleanFrom: FORM_CLEAN_FROM };
}

// ---------------- 1.148 Borang kadar upah · the piece rate form, Part A (Brief_Borang_Kadar_Upah v1.0, 25 Dec 2026) ----------------
// One box per work and block, one line per worker: quantity, man-days, rate, amount. Quantity and man-days are added up from
// Kerja (FH_WORK); nothing is keyed again. The rate comes only from the approved lines of LIST_RATES in force on the day of
// the work; no rate, or a rate with no unit, gives no amount ("tiada kadar"), never a guess. Ringgit goes only to the clerk,
// the manager, HQ and the Owner; the staff in charge gets quantity and man-days. Latihan never reads the real rate list: it
// uses made-up rates. Part B (not here): harvest and its incentive, the mandore incentive, asking for a new rate.
var KADAR_SEE_ = { Owner: 1, HQ: 1, Clerk: 1, Manager: 1 };
var KADAR_DEMO_ = { ha: 12, palm: 0.5, bag: 1.5, kg: 0.1, day: 45, mt: 30 };   // Latihan only: invented
// 1.149: on the real list the "band" column is a description on every line ("Loose Fruit", "Decreeping", "Manuring ≥5.0kg"),
// not only on incentive lines (the Owner's first look, 25 Dec 10:53 pm: every box said no rate). So: incentive and allowance
// lines are left out by their words (Part B); every other approved line counts. Where more than one description fits the same
// work and unit with different rates (manuring by fertilizer weight, a rate by phase), nothing is chosen: "many", no amount.
var KADAR_NOT_ = /incentive|insentif|allo\w{0,4}nce|elaun/i;   // the list itself spells one "Alloawance"
function kadarRate_(list, task, unit, date) {
  var u = String(unit).toLowerCase();
  if (PRACTICE_) { var d = task === 'CPS' ? 0 : KADAR_DEMO_[u]; return d ? { rate: d, from: '2026-01-01' } : { why: 'none' }; }
  var by = {}, nounit = false, other = false;
  list.forEach(function (r) {
    if (String(r.task_code) !== task || !String(r.approved_by || '') || KADAR_NOT_.test(String(r.band || ''))) return;
    if (!String(r.pay_unit || '')) { nounit = true; return; }
    if (String(r.pay_unit).toLowerCase() !== u) { other = true; return; }
    var f = String(r.from_date || '').slice(0, 10) || '0000-00-00', rm = Number(r.rate_rm), b = String(r.band || '');
    if (f > date || !(rm > 0)) return;
    if (!by[b] || f >= by[b].from) by[b] = { rate: rm, from: f };   // the newest line of each description
  });
  var ks = Object.keys(by), rates = {};
  ks.forEach(function (k) { rates[by[k].rate] = 1; });
  if (!ks.length) return { why: nounit ? 'unit' : other ? 'other' : 'none' };
  if (Object.keys(rates).length > 1) return { why: 'many' };
  return by[ks[0]];
}
function kadar_(user, estate, month) {
  var see = !!KADAR_SEE_[user.role], names = {}, un = {}, B = {}, chg = {}, lastChg = '';
  try { readUsers_().list.forEach(function (u) { un[u.user_code] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  readRows_('LIST_PEOPLE', estate).standing.forEach(function (r) { names[r.worker_id] = String(r.name); });
  var rates = see && !PRACTICE_ ? standingRows_('LIST_RATES', estate) : [], W = readRows_('FH_WORK', estate);
  function r2(n) { return Math.round(n * 100) / 100; }
  W.all.forEach(function (r) {
    if (String(r.date).slice(0, 7) !== month || !r.task_code) return;
    var k = r.task_code + '|' + String(r.block || ''), at = String(r.received_at || r.keyed_at).slice(0, 16);
    if (!chg[k] || at > chg[k]) chg[k] = at;
  });
  W.standing.forEach(function (r) {
    var d = String(r.date).slice(0, 10), task = String(r.task_code || ''), qty = Number(r.qty) || 0;
    if (d.slice(0, 7) !== month || !task || !qty) return;   // harvest lines carry bunches, not a quantity: Part B
    var k = task + '|' + String(r.block || ''), unit = String(r.unit || 'day');
    var b = B[k] || (B[k] = { k: k, task: task, block: String(r.block || ''), w: {}, rt: {} });
    var wk = r.worker_id + '|' + unit, w = b.w[wk] || (b.w[wk] = { id: String(r.worker_id), name: names[r.worker_id] || String(r.worker_id), unit: unit, qty: 0, d: {}, amt: 0, miss: '', rate: {} });
    w.qty += qty; w.d[d] = 1;
    if (!see) return;
    var x = kadarRate_(rates, task, unit, d);
    if (x.rate) { w.amt += qty * x.rate; w.rate[x.rate] = 1; b.rt[unit + '|' + x.rate + '|' + x.from] = 1; } else w.miss = x.why;
  });
  var tick = {}, sign = {};
  standingRows_('FH_FORMCHECK', estate).forEach(function (r) {
    if (String(r.form).slice(0, 2) !== 'KU' || String(r.month) !== month) return;
    var at = minAt_(r), o = { r: String(r.result), at: at, by: un[r.keyed_by] || String(r.keyed_by), code: String(r.keyed_by) };
    var m = r.kind === 'tick' ? tick : sign, k = r.kind === 'tick' ? String(r.form).slice(3) : String(r.kind);
    if (!m[k] || at >= m[k].at) m[k] = o;
  });
  var all = true, total = 0, missing = 0;
  var boxes = Object.keys(B).sort().map(function (k) {
    var b = B[k], t = tick[k], st = { r: '' }, sum = 0, miss = false;
    if (t && (t.r === 'same' || t.r === 'diff')) st = t.at < (chg[k] || '') ? { r: '', was: t.r } : { r: t.r, by: t.by, at: t.at };
    if (st.r !== 'same') all = false;
    if ((chg[k] || '') > lastChg) lastChg = chg[k];
    var lines = Object.keys(b.w).map(function (x) {
      var w = b.w[x], o = { id: w.id, name: w.name, unit: w.unit, qty: Math.round(w.qty * 1000) / 1000, md: Object.keys(w.d).length };
      if (see) { var rs = Object.keys(w.rate); if (w.miss) { o.miss = w.miss; miss = true; } else { o.rate = rs.length === 1 ? Number(rs[0]) : null; o.amt = r2(w.amt); sum += w.amt; } }
      return o;
    }).sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : a.unit < b.unit ? -1 : 1; });
    var o = { k: k, task: b.task, block: b.block, lines: lines, tick: st };
    if (see) { o.rates = Object.keys(b.rt).sort().map(function (x) { var p = x.split('|'); return { unit: p[0], rate: Number(p[1]), from: p[2] }; }); o.total = r2(sum); o.miss = miss; total += sum; if (miss) missing++; }
    return o;
  });
  var c = sign.checked, a = sign.approved;
  var checked = boxes.length && c && all && c.at >= lastChg ? { by: c.by, at: c.at, code: c.code } : null;
  var out = { ok: true, estate: estate, month: month, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), see: see, demo: !!PRACTICE_, boxes: boxes,
    checked: checked, approved: checked && a && a.at >= c.at ? { by: a.by, at: a.at } : null };
  if (see) { out.total = r2(total); out.missing = missing; }
  return out;
}
function kadarCheckErr_(user, row) {
  if (!/^\d{4}-\d{2}$/.test(String(row.month)) || String(row.date).slice(0, 7) !== String(row.month)) return 'bad_form';
  var a = kadar_({ role: 'Staff' }, String(row.estate), String(row.month));   // the boxes only; no ringgit is worked out for a check
  if (row.kind === 'tick') {
    if (!/^(same|diff|none)$/.test(String(row.result)) || String(row.form).slice(0, 3) !== 'KU|') return 'bad_form';
    return a.boxes.some(function (b) { return b.k === String(row.form).slice(3); }) ? '' : 'bad_form';
  }
  if (row.form !== 'KU' || (row.kind !== 'checked' && row.kind !== 'approved')) return 'bad_form';
  if (row.kind === 'approved') {
    if (user.role !== 'Manager' && user.role !== 'Owner') return 'not_allowed';   // the one who approves must see the amounts
    if (!a.checked) return 'bad_form_order';
    if (user.role !== 'Owner' && a.checked.code === user.user_code) return 'bad_form_same';
  }
  return '';
}

// ---------------- v1.47 Rancangan vs sebenar · plan vs actual (read only) ----------------
// Approved by Yu Chen 27 Oct 2026 (sample "Rekod → PROGRAM"; Brief "Rancangan & Prestasi" §12 step 3). Nothing is keyed.
// One call gives the phone what it needs for the month: the crop budget and tonnes of each month this year, the year's
// maintenance programme (LIST_PROGRAMME) and the hectares done per job, block and month (counted as in rounds_, so the
// lot colours in Tambah kerja and this report agree), the last harvest date of each lot, and the month's daily keying:
// days closed (TUTUP HARI), rain lost (from the closes), work keyed the same day, and the ramp left with no fruit from an
// earlier day. Everyone who sees the room's records may ask (staff, clerk, Pengurus, HQ, Owner).
var AP_OPEN_ = { SSGT: { at: '2026-10-31' } };
var LOT_START_ = { SSGT: { manFrom: '2026-10-31' } };   // v1.49: manuring keyed by lot after this date counts for round 4   // v1.48: count AP palms keyed after this date (balance 362 in Status Ladang 29.10.2026)
// ---------------- 1.152 Mesyuarat mingguan, Part A ----------------
// Brief_Mesyuarat_Mingguan v1.0 (signed 25 Dec 2026) with Brief_Mesyuarat_Mingguan_Tambahan_Prestasi v1.0 (signed 28 Dec 2026).
// The clerk launches and writes; the agenda is built here from what is already keyed; every action has a name and a date;
// the manager confirms; the named person closes an action only with its proof (photo, an E-Book record, or the manager's
// "saya sudah lihat"). Nothing is deleted: the newest row for a thing stands.
var MEET_KINDS_ = { tunda: 1, agenda: 1, arahan: 1, start: 1, promise: 1, act: 1, none: 1, safe: 1, stock: 1, target: 1, end: 1, confirm: 1, back: 1, done: 1, komen: 1 };
var MEET_WRITE_ = { start: 1, promise: 1, act: 1, none: 1, safe: 1, stock: 1, target: 1, end: 1, komen: 1 };   // the clerk's hand (or the stand-in's)
function meetMonday_(d) { var p = String(d).slice(0, 10).split('-'), x = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]))); return dayAdd_(String(d).slice(0, 10), -((x.getUTCDay() + 6) % 7)); }
function meetMay_(user, row) {
  var r = user.role, k = String((row || {}).kind);
  if (r === 'Owner' || isPractice_(user)) return true;   // Latihan: any position tries every hand
  if (k === 'arahan') return false;
  if (k === 'agenda' || k === 'done') return r === 'Staff' || r === 'Clerk' || r === 'Manager' || r === 'HQ';
  if (k === 'confirm' || k === 'back') return r === 'Manager';
  if (MEET_WRITE_[k] || k === 'tunda') return r === 'Clerk' || r === 'Staff';   // Staff: the stand-in, when the clerk cannot join
  return false;
}
function meetMap_(r) {
  return { id: String(r.id), week: dstr_(r.week), kind: String(r.kind), ref: String(r.ref || ''), text: String(r.text || ''), who: String(r.who || ''), due: dstr_(r.due),
    result: String(r.result === 0 ? '0' : r.result || ''), note: String(r.note || ''), by: String(r.keyed_by), at: minAt_(r), date: dstr_(r.date) };
}
// In time order. "adding": the rows of the same batch that are accepted but not in the sheet yet (a phone sends several at once).
function meetRows_(estate, adding) {
  var list = standingRows_('FH_MEET', estate).map(meetMap_).map(function (x, i) { x.n = i; return x; });
  (adding || []).forEach(function (r) { if (String(r.estate) === estate && String(r.status || 'active') === 'active') { var x = meetMap_(r); x.n = list.length; list.push(x); } });
  return list.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : a.n - b.n; });
}
// Where a week's meeting stands, from its rows in time order.
function meetState_(rows, week) {
  var st = { status: 'none', start: null, end: null, confirm: null, back: null, tunda: null };
  rows.forEach(function (r) {
    if (r.week !== week) return;
    if (r.kind === 'tunda') { if (!st.start) { st.tunda = r; st.status = 'postponed'; } }
    else if (r.kind === 'start') { st.start = r; st.status = 'started'; st.end = null; st.confirm = null; }
    else if (r.kind === 'end') { st.end = r; st.status = 'sent'; st.back = null; }
    else if (r.kind === 'back') { st.back = r; st.status = 'back'; }
    else if (r.kind === 'confirm') { st.confirm = r; st.status = 'confirmed'; }
  });
  return st;
}
function meetErr_(user, tab, row, adding) {
  if (tab !== 'FH_MEET') return '';
  var k = String(row.kind), week = dstr_(row.week), est = String(row.estate);
  if (!MEET_KINDS_[k] || !/^\d{4}-\d{2}-\d{2}$/.test(week) || meetMonday_(week) !== week) return 'bad_meet';
  if (k === 'agenda' || k === 'arahan' || k === 'komen') return String(row.text || '').trim() ? '' : 'meet_need';
  var rows = meetRows_(est, adding), st = meetState_(rows, week);
  if (MEET_WRITE_[k] && k !== 'start') {
    if (!st.start) return 'meet_not_started';
    if (st.status === 'sent' || st.status === 'confirmed') return 'meet_sent';
  }
  if (k === 'start' && (st.status === 'sent' || st.status === 'confirmed')) return 'meet_sent';
  if (k === 'tunda') {   // 15 Nov: postponed with a reason and a new date, the Monday after at the latest
    if (st.start) return 'meet_sent';
    var nd = dstr_(row.due);
    if (!String(row.note || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(nd)) return 'meet_need';
    if (nd < week || nd > dayAdd_(week, 7)) return 'meet_tunda';
  }
  if (k === 'end') {   // the office checks the four steps too: a phone cannot send minutes with a hole in them
    var gap = meetGap_(est, week, rows);
    if (gap) return gap;
  }
  if (k === 'act') {
    if (!String(row.ref || '')) return 'bad_meet';
    if (String(row.result) === 'none') return String(row.note || '').trim() ? '' : 'meet_need';
    if (!String(row.text || '').trim() || !String(row.who || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(dstr_(row.due))) return 'meet_need';   // a solution, a name and a date
  }
  if (k === 'promise') {
    if (!/^(done|late)$/.test(String(row.result))) return 'bad_meet';
    // "done" is never the clerk's word alone: the action must already be closed with its proof
    if (String(row.result) === 'done' && !rows.some(function (r) { return r.kind === 'done' && r.ref === String(row.ref); })) return 'meet_proof';
  }
  if (k === 'confirm' || k === 'back') {
    if (st.status !== 'sent') return 'meet_not_sent';
    if (k === 'back' && !String(row.note || '').trim()) return 'meet_need';
  }
  if (k === 'done') {
    var a = rows.filter(function (r) { return r.kind === 'act' && r.id === String(row.ref); })[0];
    if (!a || a.result === 'none') return 'meet_no_act';
    if (meetState_(rows, a.week).status !== 'confirmed') return 'meet_not_confirmed';
    var p = String(row.result);
    if (!/^(foto|rekod|lihat)$/.test(p)) return 'meet_proof';   // no proof, no close
    if (p === 'lihat') { if (!(user.role === 'Manager' || user.role === 'Owner' || isPractice_(user))) return 'meet_proof'; if (!String(row.note || '').trim()) return 'meet_need'; }
    else if (a.who !== String(user.user_code) && user.role !== 'Owner' && !isPractice_(user)) return 'meet_not_yours';
    if (p === 'rekod' && !String(row.note || '').trim()) return 'meet_need';
  }
  return '';
}
// The agenda lines of one week (Monday to Sunday), each with the three weeks before it. Built only from what is keyed.
// Part A has six of the brief's lines; the rest (fruit left overnight, machines, late service, upkeep, harvesters) come next.
function meetLines_(estate, week, today) {
  var W = [-21, -14, -7, 0].map(function (n) { var a = dayAdd_(week, n); return { a: a, b: dayAdd_(a, 6) }; });
  function wk(d) { d = String(d).slice(0, 10); for (var i = 0; i < 4; i++) if (d >= W[i].a && d <= W[i].b) return i; return -1; }
  function r1(n) { return Math.round(n * 10) / 10; }
  var out = [], cur = W[3];
  // 1 Harvest against budget: tonnes of the tickets, by the DN's day.
  var dn = {}, mt = [0, 0, 0, 0], tk = [0, 0, 0, 0];
  standingRows_('FH_DISPATCH', estate).forEach(function (r) { if (r.trip && (!dn[r.trip] || String(r.date) < dn[r.trip])) dn[r.trip] = String(r.date); });
  var tno = {};
  standingRows_('FH_TICKET', estate).forEach(function (t) { var i = wk((t.trip && dn[t.trip]) || t.date); if (i < 0) return; mt[i] += Number(t.nett_mt) || 0; tk[i]++; if (i === 3) tno[t.ticket_no] = 1; });
  mt = mt.map(r1);
  var bud = budgetFor_(estate, week.slice(0, 7)), wb = bud && bud.mt && bud.days ? r1(bud.mt / bud.days * 6) : 0;
  out.push({ k: 'crop', lv: wb && mt[3] < wb ? 'r' : 'i', v: mt[3], bud: wb, tr: mt });
  // 2 Harvesting round: the block harvested longest ago, counted to the end of each week (late after 15 days, the app's rule).
  var hv = {};
  standingRows_('FH_WORK', estate).forEach(function (r) { if (r.task_code !== HARVEST_CODE || !r.block) return; var b = String(r.block); (hv[b] = hv[b] || []).push(String(r.date).slice(0, 10)); });
  var blocks = Object.keys(hv), old = W.map(function (w) {
    var end = w.b > today ? today : w.b, worst = { d: -1, b: '' };
    blocks.forEach(function (b) { var last = ''; hv[b].forEach(function (d) { if (d <= end && d > last) last = d; }); if (!last) return; var n = dayDiff_(last, end); if (n > worst.d) worst = { d: n, b: b }; });
    return worst;
  });
  if (blocks.length) out.push({ k: 'round', lv: old[3].d > 15 ? 'r' : 'i', v: old[3].d, block: old[3].b, tr: old.map(function (x) { return Math.max(0, x.d); }) });
  else out.push({ k: 'round', lv: 'i', nodata: 1, tr: [0, 0, 0, 0] });
  // 3 Fruit quality: tickets the mill graded poorly. No grading on the week's tickets: "tiada data", never a guess.
  var gf = [0, 0, 0, 0], graded = 0;
  standingRows_('FH_GRADING', estate).forEach(function (r) { var i = wk(r.date); if (i < 0) return; if (i === 3 && tno[r.ticket_no]) graded++; if (r.grade_flag) gf[i]++; });
  out.push(tk[3] && !graded && !gf[3] ? { k: 'quality', lv: 'i', nodata: 1, tr: gf } : { k: 'quality', lv: gf[3] ? 'r' : 'i', v: gf[3], of: tk[3], tr: gf });
  // 4 Days not closed: a day with a chit and no TUTUP HARI, before today.
  var chitDay = {}, rain = {}, from = dayCloseFrom_(), cl = dayCloses_(estate), nc = [0, 0, 0, 0], ncd = [];
  standingRows_('FH_CHIT', estate).forEach(function (r) { var d = String(r.date).slice(0, 10); chitDay[d] = 1; var mm = Number(r.rain_mm) || 0; if (mm > (rain[d] || 0)) rain[d] = mm; });
  Object.keys(chitDay).forEach(function (d) { var i = wk(d); if (i < 0 || d >= today || d < from) return; if (!(cl[d] && cl[d].closed)) { nc[i]++; if (i === 3) ncd.push(d); } });
  out.push({ k: 'close', lv: nc[3] ? 'r' : 'i', v: nc[3], days: ncd.sort(), tr: nc });
  // 5 Attendance: present lines over all lines on the chits.
  var pr = [0, 0, 0, 0], al = [0, 0, 0, 0];
  standingRows_('FH_MUSTER', estate).forEach(function (r) { var i = wk(r.date); if (i < 0 || !r.worker_id) return; al[i]++; if (String(r.muster) === 'H') pr[i]++; });
  var pc = pr.map(function (p, i) { return al[i] ? Math.round(p * 100 / al[i]) : 0; });
  out.push(al[3] ? { k: 'attend', lv: 'i', v: pc[3], tr: pc } : { k: 'attend', lv: 'i', nodata: 1, tr: pc });
  // 6 Rain: the gauge reading keyed with the chit.
  var mm = [0, 0, 0, 0], rd = 0;
  Object.keys(rain).forEach(function (d) { var i = wk(d); if (i < 0) return; mm[i] += rain[d]; if (i === 3 && rain[d] > 0) rd++; });
  mm = mm.map(r1);
  out.push({ k: 'rain', lv: 'i', v: mm[3], days: rd, tr: mm });
  // 7 Fruit left overnight: days that ended with fruit of an earlier day in the field or on the ramp (the Program rule).
  // 10 Upkeep against the month's programme, 11 harvesters a day against the need of the crop budget (1.5 MT a man a day).
  var months = {}, left = [0, 0, 0, 0], ld = [], pm = null, planLeft = [];
  W.forEach(function (w) { months[w.a.slice(0, 7)] = 1; months[w.b.slice(0, 7)] = 1; });
  try {
    Object.keys(months).sort().forEach(function (m) {
      var pg = program_(estate, m); if (m === cur.a.slice(0, 7)) pm = pg;
      (pg.days || []).forEach(function (d) { var i = wk(d.date); if (i >= 0 && d.ramp === false) { left[i]++; if (i === 3) ld.push(d.date); } });
    });
    if (Object.keys(chitDay).some(function (d) { return wk(d) >= 0; })) out.push({ k: 'left', lv: left[3] ? 'r' : 'i', v: left[3], days: ld.sort(), tr: left });
  } catch (e) {}
  try {
    if (pm) {
      var m0 = cur.a.slice(0, 7), plan = {}, did = {};
      (pm.programme || []).forEach(function (p) { if (p.month === m0 && p.ha > 0) plan[p.task] = (plan[p.task] || 0) + p.ha; });
      Object.keys(pm.done || {}).forEach(function (k) { var p = k.split('|'); if (p[2] === m0 && plan[p[0]]) did[p[0]] = (did[p[0]] || 0) + pm.done[k]; });
      planLeft = Object.keys(plan).length ? (pm.programme || []).filter(function (p) { return p.month === m0 && p.ha > 0; }).map(function (p) { var d = (pm.done || {})[p.task + '|' + p.block + '|' + m0] || 0; return { task: p.task, block: p.block, ha: Math.round((p.ha - d) * 100) / 100 }; }).filter(function (p) { return p.ha > 0; }).slice(0, 10) : [];
      var worst = null, dim = Number(monthEnd_(m0).slice(8, 10)), end = cur.b.slice(0, 7) > m0 ? dim : Number((cur.b > today ? today : cur.b).slice(8, 10)), exp = Math.round(end * 100 / dim);
      Object.keys(plan).forEach(function (t) { var pc = Math.min(100, Math.round((did[t] || 0) * 100 / plan[t])); if (!worst || pc < worst.v) worst = { task: t, v: pc }; });
      if (worst) out.push({ k: 'upkeep', lv: worst.v < exp - 20 ? 'r' : 'i', v: worst.v, task: worst.task, exp: exp });
      var g = pm.gang && pm.gang[HARVEST_CODE], need = bud && bud.mt && bud.days ? Math.ceil(bud.mt / bud.days / 1.5) : 0;
      if (need && g) out.push({ k: 'need', lv: g < need ? 'r' : 'i', v: Math.round(g * 10) / 10, need: need });
    }
  } catch (e) {}
  // 8 Machines down now, and meters broken a week or more. 9 Vehicle service past its due.
  try {
    var down = [], dead = [];
    (fleet_(estate, new Date()) || []).forEach(function (u) {
      var L = u.last; if (L && L.st === 'B' && L.date >= dayAdd_(today, -3)) down.push({ reg: u.reg, days: L.days, why: String(L.why || '') });
      if (u.dead && u.dead.days >= 7) dead.push({ reg: u.reg, days: u.dead.days });
    });
    if (down.length || dead.length) out.push({ k: 'mach', lv: 'r', v: down.length + dead.length, down: down, dead: dead });
  } catch (e) {}
  try {
    var due = svcUnits_(estate).filter(function (u) { return u.stage === 'due'; }).map(function (u) { return String(u.reg); });
    if (due.length) out.push({ k: 'svc', lv: 'r', v: due.length, regs: due.slice(0, 6) });
  } catch (e) {}
  // the brief's order of seriousness; red lines first
  var ORDER = ['crop', 'round', 'quality', 'left', 'mach', 'svc', 'upkeep', 'need', 'close', 'attend', 'rain'];
  out.sort(function (a, b) { return ORDER.indexOf(a.k) - ORDER.indexOf(b.k); });
  var res = out.filter(function (x) { return x.lv === 'r'; }).concat(out.filter(function (x) { return x.lv !== 'r'; }));
  res.plan = planLeft;   // step 4: what the month's programme still asks for (read, never typed)
  return res;
}
// Latihan: made-up lines when the practice book has fewer than three red lines, so a clerk can practise a whole meeting.
var MEET_DEMO_ = [
  { k: 'crop', lv: 'r', v: 86, bud: 104, tr: [98, 101, 92, 86] }, { k: 'round', lv: 'r', v: 16, block: '03', tr: [11, 12, 14, 16] },
  { k: 'quality', lv: 'r', v: 2, of: 7, tr: [0, 1, 1, 2] }, { k: 'left', lv: 'r', v: 2, days: [], tr: [0, 1, 1, 2] },
  { k: 'mach', lv: 'r', v: 1, down: [{ reg: 'BH 8020', days: 7, why: 'Hidraulik' }], dead: [] }, { k: 'upkeep', lv: 'r', v: 62, task: 'MAN', exp: 90 },
  { k: 'need', lv: 'r', v: 6, need: 8 }, { k: 'close', lv: 'i', v: 0, days: [], tr: [0, 1, 0, 0] }, { k: 'attend', lv: 'i', v: 91, tr: [94, 93, 92, 91] }, { k: 'rain', lv: 'i', v: 132, days: 4, tr: [40, 65, 90, 132] }];
// What is still missing before the minutes may be sent: '' when the four steps are complete.
function meetGap_(estate, week, rows) {
  var o = meetCore_(estate, week, rows, {});
  if (o.promises.some(function (p) { return !p.ans && !p.closed; })) return 'meet_gap1';
  var top = o.lines.filter(function (l) { return l.lv === 'r'; }).slice(0, 5), has = {}, iss = {};
  o.acts.forEach(function (a) { has[a.ref] = a; var m = /^I:([skm]):/.exec(a.ref); if (m) iss[m[1]] = 1; });
  if (top.some(function (l) { return !has['L:' + l.k]; }) || o.safe === '') return 'meet_gap2';
  if (o.agenda.some(function (g) { return !has['G:' + g.id]; }) || o.arahan.some(function (g) { var x = has['O:' + g.id]; return !x || x.none; }) || ['s', 'k', 'm'].some(function (r) { return !iss[r] && !o.none[r]; })) return 'meet_gap3';
  return '';
}
// Late promises climb (brief rule 4): 1 back on the agenda, 2 under the manager's name, 3 to the Owner.
function meetLevel_(n) { return n >= 3 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0; }
var MEET_INPERSON_ = { SSGT: 14 };   // Sugut: the clerk joins in person at least once every 2 weeks (brief rule 2)
function meet_(user, estate, week) {
  var un = {}, names = [];
  try { readUsers_().list.forEach(function (u) {
    var c = String(u.user_code), nm = String(u.name).replace(/^'/, ''); un[c] = nm;
    if (String(u.status) !== 'active') return;
    var es = String(u.estates || '').split(','), role = String(u.role);
    if (/^(Staff|Clerk|Manager)$/.test(role) && es.indexOf(estate) >= 0 || role === 'HQ') names.push({ code: c, name: nm, role: role });   // rule 10: a login at the estate, plus Liew and HQ
  }); } catch (e) {}
  var out = meetCore_(estate, week, meetRows_(estate), un, user);
  out.names = names.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  return out;
}
// The whole state of one week's meeting. "un" = login names; "user" = whose list of actions ("mine"), when asked by a person.
function meetCore_(estate, week, rows, un, user) {
  var today = todayKL_(), st = meetState_(rows, week), me = user ? String(user.user_code) : '';
  function nm(c) { return un[c] || c; }
  // every action ever made, with its meeting's state, its close and how often it was answered "late"
  var acts = {}, lateN = {}, ans = {};
  rows.forEach(function (r) {
    if (r.kind === 'act') acts[r.ref + '|' + r.week] = r;                       // the newest answer to a thing in a week stands
    else if (r.kind === 'promise') { if (r.week === week) ans[r.ref] = r.result; if (r.result === 'late') lateN[r.ref + '|' + r.week] = 1; }
  });
  var list = Object.keys(acts).map(function (k) { return acts[k]; }), done = {};
  rows.forEach(function (r) { if (r.kind === 'done') done[r.ref] = r; });
  var lates = {}; Object.keys(lateN).forEach(function (k) { var id = k.split('|')[0]; lates[id] = (lates[id] || 0) + 1; });
  var conf = {}; function isConf(w) { if (conf[w] === undefined) conf[w] = meetState_(rows, w).status === 'confirmed'; return conf[w]; }
  function actOut(a) { var o = { id: a.id, ref: a.ref, week: a.week, text: a.text, who: a.who, whoName: nm(a.who), due: a.due, by: nm(a.by) }; if (a.result === 'none') { o.none = 1; o.reason = a.note; } else if (a.note) o.issue = a.note; return o; }
  // step 1: promises = confirmed actions of earlier weeks that are still open (or were answered in this meeting)
  var promises = list.filter(function (a) { return a.week < week && a.result !== 'none' && isConf(a.week) && (!done[a.id] || done[a.id].at > (st.start ? st.start.at : '9')); })
    .map(function (a) { var o = actOut(a); o.late = lates[a.id] || 0; if (ans[a.id] === 'late') o.late--; o.ans = ans[a.id] || ''; o.level = meetLevel_(o.late + (o.ans === 'late' ? 1 : 0)); if (done[a.id]) o.closed = 1; return o; })
    .sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
  // own agenda and the Owner's directions: open until a meeting gives them an outcome that is not "held over"
  function openItems(kind) {
    return rows.filter(function (r) { return r.kind === kind && r.week <= week; }).filter(function (r) {
      var p = kind === 'agenda' ? 'G:' : 'O:', settled = list.some(function (a) { return a.ref === p + r.id && a.week < week && !(a.result === 'none' && /^tangguh/i.test(a.note)) && meetState_(rows, a.week).end; });
      return !settled;
    }).map(function (r) {
      var p = kind === 'agenda' ? 'G:' : 'O:', held = list.filter(function (a) { return a.ref === p + r.id && a.week < week && a.result === 'none' && /^tangguh/i.test(a.note); }).length;
      return { id: r.id, text: r.text, by: nm(r.by), code: r.by, at: r.at, held: held };
    });
  }
  var cur = list.filter(function (a) { return a.week === week; }).map(actOut);
  var one = {}; rows.forEach(function (r) { if (r.week === week && /^(safe|stock|target|none)$/.test(r.kind)) one[r.kind === 'none' ? 'none:' + r.ref : r.kind] = r; });
  var inPerson = ''; rows.forEach(function (r) { if (r.kind === 'start' && r.result === 'tempat' && r.week <= week && r.date > inPerson && meetState_(rows, r.week).end) inPerson = r.date; });
  var mine = list.filter(function (a) { return a.who === me && a.result !== 'none' && isConf(a.week); }).map(function (a) { var o = actOut(a); o.late = lates[a.id] || 0; o.level = meetLevel_(o.late); if (done[a.id]) o.done = { kind: done[a.id].result, note: done[a.id].note, at: done[a.id].at, by: nm(done[a.id].by) }; return o; })
    .sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.due < b.due ? -1 : 1); });
  var lines = meetLines_(estate, week, today), demo = false, plan = lines.plan || [];
  if (PRACTICE_ && lines.filter(function (l) { return l.lv === 'r'; }).length < 3) { lines = JSON.parse(JSON.stringify(MEET_DEMO_)); demo = true; }   // too little to practise a meeting on
  var firstHeld = ''; rows.forEach(function (r) { if (r.kind === 'end' && (!firstHeld || r.date < firstHeld)) firstHeld = r.date; });
  var lim = MEET_INPERSON_[estate], base = inPerson || firstHeld, inLate = !!(lim && base && dayDiff_(base, dayAdd_(week, 6)) > lim && !(st.start && st.start.result === 'tempat'));
  var out = { ok: true, estate: estate, week: week, today: today, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), practice: !!PRACTICE_,
    day: dayAdd_(week, 4), due: dayAdd_(week, 5), status: st.status,
    start: st.start ? { at: st.start.at, by: nm(st.start.by), mode: st.start.result, attend: st.start.text, photo: st.start.note } : null,
    end: st.end ? { at: st.end.at, by: nm(st.end.by) } : null, confirm: st.confirm ? { at: st.confirm.at, by: nm(st.confirm.by) } : null, back: st.back ? { at: st.back.at, by: nm(st.back.by), note: st.back.note } : null,
    lastInPerson: inPerson, inPersonLate: inLate, lines: lines, plan: plan, demo: demo, tunda: st.tunda ? { reason: st.tunda.note, date: st.tunda.due, by: nm(st.tunda.by) } : null, missed: !st.end && today > dayAdd_(week, 7), promises: promises, agenda: openItems('agenda'), arahan: openItems('arahan'), acts: cur,
    safe: one.safe ? one.safe.result : '', stock: one.stock ? one.stock.text : '', target: one.target ? Number(one.target.result) || 0 : 0,
    none: { s: !!(one['none:s'] && one['none:s'].result === 'yes'), k: !!(one['none:k'] && one['none:k'].result === 'yes'), m: !!(one['none:m'] && one['none:m'].result === 'yes') },
    mine: user ? mine : [], team: user && (user.role === 'Manager' || user.role === 'Owner' || isPractice_(user)) ? list.filter(function (a) { return a.result !== 'none' && isConf(a.week) && !done[a.id]; }).map(function (a) { var o = actOut(a); o.late = lates[a.id] || 0; o.level = meetLevel_(o.late); return o; }) : [], me: me,
    komen: rows.filter(function (r) { return r.kind === 'komen' && r.week === week; }).map(function (r) { return { text: r.text, by: nm(r.by), at: r.at }; }) };
  return out;
}

// Every estate's meeting of one week, for the Owner and HQ (brief section 3, line 5).
function meetAll_(user, week) {
  if (!(user.role === 'Owner' || user.role === 'HQ' || isPractice_(user))) return { ok: false, error: 'not_allowed' };
  var un = {}; try { readUsers_().list.forEach(function (u) { un[String(u.user_code)] = String(u.name).replace(/^'/, ''); }); } catch (e) {}
  var ests = user.estates.filter(function (e) { return e !== 'SDK' && e !== 'KWNN' && ESTATES_LIVE.indexOf(e) >= 0; });   // Kawananan is not on the E-Book meeting (brief, section 8)
  return { ok: true, week: week, today: todayKL_(), estates: ests.map(function (e) {
    var rows = meetRows_(e), o = meetCore_(e, week, rows, un, null), acts = o.acts.filter(function (a) { return !a.none; });
    var open = {}; rows.forEach(function (r) { if (r.kind === 'act' && r.result !== 'none') open[r.id] = r; else if (r.kind === 'done') delete open[r.ref]; });
    var lateN = {}; rows.forEach(function (r) { if (r.kind === 'promise' && r.result === 'late' && open[r.ref]) lateN[r.ref + '|' + r.week] = r.ref; });
    var cnt = {}; Object.keys(lateN).forEach(function (k) { cnt[lateN[k]] = (cnt[lateN[k]] || 0) + 1; });
    var mins = o.start && o.end ? Math.max(0, Math.round((new Date(o.end.at.replace(' ', 'T') + ':00Z') - new Date(o.start.at.replace(' ', 'T') + ':00Z')) / 60000)) : 0;
    return { estate: e, status: o.status, missed: o.missed, tunda: o.tunda, mode: o.start ? o.start.mode : '', by: o.start ? o.start.by : '', photo: !!(o.start && o.start.photo), mins: mins,
      confirm: o.confirm, lastInPerson: o.lastInPerson, inPersonLate: o.inPersonLate, acts: acts.length, top: acts.slice(0, 4).map(function (a) { return { text: a.text, whoName: a.whoName, due: a.due }; }),
      late: Object.keys(cnt).map(function (id) { var a = open[id]; return { text: a.text, whoName: un[a.who] || a.who, due: a.due, n: cnt[id], level: meetLevel_(cnt[id]) }; }).sort(function (a, b) { return b.n - a.n; }),
      arahan: o.arahan.map(function (g) { return { text: g.text, at: g.at }; }) };
  }) };
}
// Perlu tindakan: the manager's minutes to confirm, each person's actions past their date, the clerk's meeting day.
function meetTodo_(est, user, add, today) {
  var on = isPractice_(user) || user.role === 'Owner' || ((switches_().live || {})['baru:mesyuarat'] || []).indexOf(est) >= 0;
  if (!on) return;
  var rows = meetRows_(est); if (!rows.length && user.role !== 'Clerk') return;
  var week = meetMonday_(today), me = String(user.user_code), go = '#field-harvest/meet';
  [dayAdd_(week, -7), week].forEach(function (w) {
    var st = meetState_(rows, w);
    if (st.status === 'sent' && (user.role === 'Manager' || user.role === 'Owner')) add({ id: 'MT:C:' + w, p: 2, ic: 'MM', bm: 'Sahkan minit mesyuarat · minggu ' + shortD_(w), en: 'Confirm the meeting minutes · week of ' + shortD_(w), sub: 'DISAHKAN atau PULANGKAN', go: go });
    if (st.status === 'back' && (user.role === 'Clerk' || String(st.start.by) === me)) add({ id: 'MT:B:' + w, p: 1, ic: 'MM', bm: 'Minit dipulangkan · betulkan', en: 'The minutes were sent back · correct them', sub: st.back.note, go: go });
  });
  var done = {}, late = {}; rows.forEach(function (r) { if (r.kind === 'done') done[r.ref] = 1; else if (r.kind === 'promise' && r.result === 'late') late[r.ref + '|' + r.week] = r.ref; });
  var cnt = {}; Object.keys(late).forEach(function (k) { cnt[late[k]] = (cnt[late[k]] || 0) + 1; });
  var acts = {}; rows.forEach(function (r) { if (r.kind === 'act') acts[r.ref + '|' + r.week] = r; });
  Object.keys(acts).forEach(function (k) {
    var a = acts[k]; if (a.result === 'none' || done[a.id] || meetState_(rows, a.week).status !== 'confirmed') return;
    var n = cnt[a.id] || 0, over = a.due < today;
    if (a.who === me && (over || a.due === today)) add({ id: 'MT:A:' + a.id, p: over ? 1 : 3, ic: 'MM', bm: 'Tindakan mesyuarat: ' + a.text, en: 'Meeting action: ' + a.text, sub: 'sebelum ' + shortD_(a.due) + ' · tutup dengan bukti' + (n ? ' · lewat ' + n + ' kali' : ''), go: go });
    else if (n >= 2 && user.role === 'Manager') add({ id: 'MT:L:' + a.id, p: 1, ic: 'MM', bm: 'Janji lewat ' + n + ' kali: ' + a.text, en: 'Promise late ' + n + ' times: ' + a.text, sub: (a.who) + ' · sepatutnya ' + shortD_(a.due), go: go });
    if (n >= 3 && user.role === 'Owner') add({ id: 'MT:O:' + a.id, p: 1, ic: '!', bm: 'Janji lewat ' + n + ' kali · ' + est + ': ' + a.text, en: 'Promise late ' + n + ' times · ' + est + ': ' + a.text, sub: 'sepatutnya ' + shortD_(a.due), go: go });
  });
}

function program_(estate, month) {
  CLOSED_MEMO_ = null;
  var year = month.slice(0, 4), today = todayKL_(), r2 = function (v) { return Math.round(v * 100) / 100; };
  var prog = standingRows_('LIST_PROGRAMME', estate).filter(function (r) { return String(r.year) === year; }).map(function (r) {
    return { task: String(r.task_code), block: String(r.block), month: String(r.month).slice(0, 7), round: String(r.round || ''), ha: Number(r.ha) || 0, dose: Number(r.dose) || 0 };
  });
  var done = {};
  standingRows_('FH_JOBDAY', estate).forEach(function (r) {
    var d = String(r.date), m = d.slice(0, 7);
    if (d.slice(0, 4) !== year || m > month || !r.block || !r.task_code) return;
    var ha = /^ha$/i.test(String(r.unit)) ? Number(r.qty) || 0 : Number(r.plan_ha) || 0;
    if (!ha) return;
    var k = r.task_code + '|' + r.block + '|' + m;
    done[k] = r2((done[k] || 0) + ha);
  });
  var crop = {};
  function cm(m) { return crop[m] || (crop[m] = { month: m, budget: 0, days: 0, mt: 0 }); }
  standingRows_('LIST_BUDGET', estate).forEach(function (r) {
    var m = String(r.month).slice(0, 7);
    if (r.company && ESTATE_COMPANY[estate] && String(r.company) !== ESTATE_COMPANY[estate]) return;   // v1.137: another area's budget line
    if (m.slice(0, 4) === year && m <= month) { cm(m).budget = Number(r.budget_mt) || 0; cm(m).days = Number(r.work_days) || 0; }
  });
  standingRows_('FH_TICKET', estate).forEach(function (r) {
    var m = String(r.date).slice(0, 7);
    if (m.slice(0, 4) === year && m <= month) cm(m).mt = r2(cm(m).mt + (Number(r.nett_mt) || 0));
  });
  // The month's days with a chit, up to yesterday (a day still being worked is not judged).
  var last = month < today.slice(0, 7) ? month + '-31' : daysAgo_(1), from = dayCloseFrom_(), cl = dayCloses_(estate), days = {};
  standingRows_('FH_CHIT', estate).forEach(function (r) {
    var d = String(r.date);
    if (live_(r) && d.slice(0, 7) === month && d <= last) days[d] = { date: d, closed: '', same: false, ramp: true };
  });
  var first = {};
  standingRows_('FH_JOBDAY', estate).concat(standingRows_('FH_WORK', estate)).forEach(function (r) {
    var d = String(r.date), at = String(r.keyed_at || '');
    if (days[d] && live_(r) && (!first[d] || at < first[d])) first[d] = at;
  });
  var cut = standingRows_('FH_WORK', estate).filter(function (r) { return r.task_code === HARVEST_CODE && live_(r); });
  var col = standingRows_('FH_COLLECT', estate).filter(live_), dis = standingRows_('FH_DISPATCH', estate).filter(live_);
  var cTo = closedTo_(estate);   // v1.130: after the closed-to date, lines on or before it are not counted at the ramp
  function upTo(list, d) { return list.filter(function (r) { var x = String(r.date); return x <= d && !(cTo && d > cTo && x.slice(0, 10) <= cTo); }); }
  Object.keys(days).forEach(function (d) {
    var o = days[d], c = cl[d];
    if (d >= from) o.closed = c && c.closed ? 'Y' : 'N';
    o.same = !!first[d] && first[d].slice(0, 10) === d;
    var rp = calcBacklog(upTo(cut, d), upTo(col, d), upTo(dis, d), d).ramp;
    o.ramp = !rp.bunches || !rp.since || rp.since >= d;     // at the end of the day, no fruit left from an earlier day
  });
  var rain = [];
  standingRows_('FH_DAYCLOSE', estate).forEach(function (r) {
    var d = String(r.date);
    if (d.slice(0, 7) !== month || r.kind === 'reopen' || !(Number(r.rain_lost) > 0)) return;
    rain.push({ date: d, lost: Number(r.rain_lost) || 0, reason: String(r.rain_reason || ''), jobs: String(r.rain_jobs || '') });
  });
  rain.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  var rl = month === today.slice(0, 7) ? rounds_(estate).lots : null, lots = rl ? (rl[HARVEST_CODE] || {}) : null;
  // v1.49: per-lot state for the 3-level PROGRAM (lot level): last CPS date, manuring round 4 done, last harvest bunches.
  var lotJobs = null;
  if (rl) {
    lotJobs = { CPS: {}, MAN: {}, bunches: {} };
    // SEMAK PETAK (v1.49): the staff's ticks. The newest tick per job and lot wins; done_on empty = "not done",
    // so an untick is just a later row. The daily keying by lot (below) still wins over an older tick.
    // off: lots the staff ticked as NOT done. Kept apart from "never recorded", so the phone does not fall back to the
    // block's figures for a lot the staff has answered for.
    lotJobs.off = { CPS: {}, MAN: {} };
    var tickAt = {};
    standingRows_('LIST_LOTSTART', estate).forEach(function (r) {
      var code = String(r.task_code), lot = String(r.lot), k = code + '|' + lot, at = String(r.keyed_at || r.date || '');
      if (code !== 'CPS' && code !== 'MAN') return;
      if (tickAt[k] && at < tickAt[k]) return;
      tickAt[k] = at;
      var d = String(r.done_on).slice(0, 10);
      if (d) { lotJobs[code][lot] = d; delete lotJobs.off[code][lot]; }
      else { delete lotJobs[code][lot]; lotJobs.off[code][lot] = true; }
    });
    var manFrom = String((LOT_START_[estate] || {}).manFrom || '2026-10-31');   // manuring keyed by lot after this date counts for the round
    Object.keys(rl.CPS || {}).forEach(function (l) { if (!lotJobs.CPS[l] || rl.CPS[l] > lotJobs.CPS[l]) { lotJobs.CPS[l] = rl.CPS[l]; delete lotJobs.off.CPS[l]; } });
    Object.keys(rl.MAN || {}).forEach(function (l) { if (rl.MAN[l] > manFrom && (!lotJobs.MAN[l] || rl.MAN[l] > lotJobs.MAN[l])) lotJobs.MAN[l] = rl.MAN[l]; });
    // bunches the last time each lot was harvested (sum of the harvesters' lines on that day)
    var lastB = {};
    standingRows_('FH_WORK', estate).forEach(function (r) {
      if (r.task_code !== HARVEST_CODE || !live_(r) || !r.lot) return;
      var l = String(r.lot), d = String(r.date), o = lastB[l];
      if (!o || d > o.date) lastB[l] = { date: d, b: Number(r.bunches) || 0 };
      else if (d === o.date) o.b += Number(r.bunches) || 0;
    });
    Object.keys(lastB).forEach(function (l) { lotJobs.bunches[l] = lastB[l].b; });
  }
  // v1.47 (Yu Chen, 28 Oct): people per job a day, the average over the last 7 days the job was worked (chit, present),
  // so the phone can say "6 orang perlu 5–6 hari; tinggal 4 hari kerja → kurang 2 hari".
  var wk = daysAgo_(7), per = {};
  standingRows_('FH_MUSTER', estate).forEach(function (r) {
    var d = String(r.date);
    if (!live_(r) || r.muster !== 'H' || !r.task_code || d < wk || d > today) return;
    var t = per[r.task_code] || (per[r.task_code] = {}), w = t[d] || (t[d] = {});
    w[String(r.worker_id)] = true;
  });
  var gang = {};
  Object.keys(per).forEach(function (code) {
    var ds = Object.keys(per[code]), n = ds.reduce(function (a, d) { return a + Object.keys(per[code][d]).length; }, 0);
    gang[code] = Math.round(n / ds.length * 10) / 10;
  });
  // v1.48 (Yu Chen, 2 Nov): abandoned palms pruned (AP, palms) after a start date, so the phone can count down the balance.
  var apFrom = String((AP_OPEN_[estate] || {}).at || ''), ap = null;
  if (apFrom) {
    ap = { done: 0 };
    standingRows_('FH_JOBDAY', estate).forEach(function (r) {
      var d = String(r.date);
      if (r.task_code === 'AP' && live_(r) && d > apFrom && d <= today) ap.done += Number(r.qty) || 0;
    });
  }
  return { ok: true, estate: estate, month: month, at: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), from: from, ap: ap,
    programme: prog, done: done, crop: Object.keys(crop).sort().map(function (k) { return crop[k]; }), lots: lots, lotJobs: lotJobs,
    days: Object.keys(days).sort().map(function (d) { return days[d]; }), rain: rain, gang: gang };
}

/** v1.47: load Sugut's 2026 field maintenance programme into LIST_PROGRAMME once (run from the script editor, Owner).
 *  From "SPLT.SSGT BUDGET COSTING 2026" (Christy, SDK): sheets "Other Maintenance Programme" and "Manuring Programme";
 *  where the summary sheet differs (CPS Blk 3–4 in May), the detailed sheet is used (Yu Chen, 27 Oct 2026).
 *  Lines already there are not added twice. Returns the number added. */
function seedProgramme2026() {
  // v1.47 (29 Oct): both books — the live sheet for real logins and the TEST sheet for practice logins (Mod Latihan).
  var was = PRACTICE_, n = 0;
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; n += seedProgrammeInto_();
    PRACTICE_ = true; BOOK_ = null; ROWS_MEMO_ = null; n += seedProgrammeInto_();
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('seedProgramme2026: ' + n + ' added (live and practice sheets)');
  return n;
}
/** v1.48 (Yu Chen, 30 Oct 2026): align E-Book with the estate's status report "SPLT.SSGT Current status as at 29.10.2026".
 *  Run once from the script editor (Owner). Nothing is deleted: each change is a new line that replaces the old one.
 *  1. CPS programme 2026 → the revision approved by management in July 2026 (3 rounds, 60–90 days apart):
 *     Blk 01 and 02 Feb, Aug, Nov; Blk 03 Mar, Jul, Oct; Blk 04 Mar, Aug, Nov. Live and practice sheets.
 *  2. Old data (Data lama) in FH_JOBDAY, live sheet only: decreeping (DEC) lines are removed (they copied slashing; the
 *     report has no decreeping), and three manuring lines the report does not count as rounds: Borate in Jan (Blk 01,
 *     Blk 03) and the extra NK-Mix line in Jul (Blk 01, 26.91 Ha). Work keyed on the phones is never touched.
 *  Running it twice changes nothing. Returns what it did. */
function fixFromStatus29Oct() {
  var was = PRACTICE_, out = { programme: 0, removed: 0 };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; out.programme += reviseCps2026_();
    PRACTICE_ = true; BOOK_ = null; ROWS_MEMO_ = null; out.programme += reviseCps2026_();
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var note = 'Bukan pusingan dalam Status Ladang 29.10.2026 (Data lama dibetulkan)';
    standingRows_('FH_JOBDAY', 'SSGT').forEach(function (r) {
      if (String(r.keyed_by) !== IMPORT_BY || String(r.date).slice(0, 4) !== '2026') return;
      var m = String(r.date).slice(0, 7), q = Number(r.qty) || Number(r.plan_ha) || 0, off = false;
      if (r.task_code === 'DEC') off = true;
      if (r.task_code === 'MAN' && m === '2026-01' && (r.block === '01' || r.block === '03')) off = true;
      if (r.task_code === 'MAN' && m === '2026-07' && r.block === '01' && Math.abs(q - 26.91) < 0.005) off = true;
      if (off) { removeLine_('FH_JOBDAY', r, r.task_code === 'DEC' ? 'Salinan tebas (SL); tiada cabut menjalar dalam Status Ladang 29.10.2026' : note); out.removed++; }
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('fixFromStatus29Oct: ' + JSON.stringify(out));
  return out;
}
// v1.97 MULA SEMULA LATIHAN (Brief_Latihan_Satu_Login 1.2 §2b, signed by Yu Chen 24 Nov 2026: "sign reset"). A clean start
// in Latihan. Refused outside Latihan, so it can only ever reach the practice book. Every standing Field & Harvest row
// that THIS person keyed, on his estates, gets a new row marked removed (Rule 4: nothing is erased; other people's
// practice is not touched). The phone then clears its own practice copies.
function latihanReset_(user) {
  if (!PRACTICE_) return { ok: false, error: 'only_in_practice' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, error: 'busy' };
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), n = 0, me = String(user.user_code);
  try {
    ROWS_MEMO_ = null;
    Object.keys(ROOM_TABS).filter(function (tab) { return /^FH_/.test(tab); }).forEach(function (tab) {
      var sh = book_().getSheetByName(tab);
      if (!sh || sh.getLastRow() < 2) return;
      var mine = readRows_(tab, null).standing.filter(function (r) { return String(r.keyed_by) === me && user.estates.indexOf(r.estate) >= 0; });
      if (!mine.length) return;
      var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var out = mine.map(function (r) {
        var row = {}; head.forEach(function (c) { row[c] = r[c] === undefined ? '' : r[c]; });
        row.id = String(r.id) + '-X'; row.replaces = r.id; row.status = 'removed'; row.keyed_at = now; row.received_at = now; row.phone = 'OFFICE';
        if (head.indexOf('note') >= 0) row.note = 'Mula semula Latihan';
        return head.map(function (c) { return plain(row[c]); });
      });
      sh.getRange(sh.getLastRow() + 1, 1, out.length, head.length).setValues(out);
      n += out.length;
    });
  } finally { lock.releaseLock(); ROWS_MEMO_ = null; CLOSED_MEMO_ = null; }
  newGen_();
  return { ok: true, removed: n };
}
function removeLine_(tab, r, why) {
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var sh = roomTab_(book_(), tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var row = {}; head.forEach(function (c) { row[c] = r[c] === undefined ? '' : r[c]; });
  row.id = String(r.id) + '-X'; row.replaces = r.id; row.status = 'removed'; row.keyed_by = 'OWNER-FIX'; row.keyed_at = now; row.received_at = now;
  if (head.indexOf('note') >= 0) row.note = why;
  sh.appendRow(head.map(function (c) { return plain(row[c]); }));
}
function reviseCps2026_() {
  var want = { '01': ['02', '08', '11'], '02': ['02', '08', '11'], '03': ['03', '07', '10'], '04': ['03', '08', '11'] };
  var ha = { '01': 33.20, '02': 33.93, '03': 31.18, '04': 32.34 }, tag = 'Program CPS disemak, lulus pengurusan Jul 2026';
  var cps = standingRows_('LIST_PROGRAMME', 'SSGT').filter(function (r) { return String(r.year) === '2026' && r.task_code === 'CPS'; });
  if (cps.length && cps.every(function (r) { return String(r.note) === tag; })) return 0;   // already revised
  cps.forEach(function (r) { removeLine_('LIST_PROGRAMME', r, 'Diganti: ' + tag); });
  var sh = roomTab_(book_(), 'LIST_PROGRAMME'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], n = 0;
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  Object.keys(want).forEach(function (b) {
    want[b].forEach(function (mm, i) {
      var row = { id: 'PG-SSGT-2026-CPS-' + b + '-' + mm, date: now.slice(0, 10), company: 'SPLT', estate: 'SSGT', keyed_by: 'OWNER-FIX', keyed_at: now, phone: '', status: 'active', replaces: '',
        received_at: now, year: '2026', task_code: 'CPS', block: b, month: '2026-' + mm, round: 'R' + (i + 1), ha: ha[b], dose: '', note: tag };
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); n++;
    });
  });
  return n;
}
/** v1.48 (Yu Chen, 2 Nov 2026): CPS back to the 2026 budget, 4 rounds — Blk 01 and 02 Feb, May, Aug, Nov; Blk 03 and 04
 *  Mar, Jun, Sep, Nov. The July 2026 revision (3 rounds) stays only as a note on each line. Live and practice sheets.
 *  Run once from the script editor (Owner). Nothing is deleted: the revised lines are replaced by new lines.
 *  Running it twice changes nothing. Returns the number of lines added. */
function cpsBackToBudget2026() {
  var was = PRACTICE_, n = 0;
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null; n += cpsBudgetInto_();
    PRACTICE_ = true; BOOK_ = null; ROWS_MEMO_ = null; n += cpsBudgetInto_();
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('cpsBackToBudget2026: ' + n + ' added (live and practice sheets)');
  return n;
}
var CPS_BUDGET_NOTE_ = 'SPLT.SSGT BUDGET COSTING 2026: 4 pusingan (semakan Jul 2026 ke 3 pusingan: nota sahaja)';
function cpsBudgetInto_() {
  var want = { '01': ['02', '05', '08', '11'], '02': ['02', '05', '08', '11'], '03': ['03', '06', '09', '11'], '04': ['03', '06', '09', '11'] };
  var ha = { '01': 33.20, '02': 33.93, '03': 31.18, '04': 32.34 };
  ROWS_MEMO_ = null;
  var cps = standingRows_('LIST_PROGRAMME', 'SSGT').filter(function (r) { return String(r.year) === '2026' && r.task_code === 'CPS'; });
  if (cps.length === 16 && cps.every(function (r) { return String(r.note) === CPS_BUDGET_NOTE_; })) return 0;   // already back on the budget
  cps.forEach(function (r) { removeLine_('LIST_PROGRAMME', r, 'Diganti: CPS ikut bajet 2026, 4 pusingan (Yu Chen, 2 Nov 2026)'); });
  var sh = roomTab_(book_(), 'LIST_PROGRAMME'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], n = 0;
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  Object.keys(want).forEach(function (b) {
    want[b].forEach(function (mm, i) {
      var row = { id: 'PG-SSGT-2026-CPS4-' + b + '-' + mm, date: now.slice(0, 10), company: 'SPLT', estate: 'SSGT', keyed_by: 'OWNER-FIX', keyed_at: now, phone: '', status: 'active', replaces: '',
        received_at: now, year: '2026', task_code: 'CPS', block: b, month: '2026-' + mm, round: 'R' + (i + 1), ha: ha[b], dose: '', note: CPS_BUDGET_NOTE_ };
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); n++;
    });
  });
  return n;
}
/** v1.48 (Yu Chen, 2 Nov 2026): Sugut's plan for Nov–Dec 2026, agreed after the 31 Oct meeting. Run once (Owner).
 *  1. CPS back to the 2026 budget, 4 rounds (cpsBudgetInto_). Live and practice sheets.
 *  2. Manuring: 4 rounds in 2026, not 5. The Oct round 5 lines (NK) are removed. Live and practice.
 *  3. Slashing and decreeping are not advised: only the work that is needed, with approval. The Dec slashing round 2
 *     and all 2026 decreeping lines are removed from the programme. Live and practice.
 *  4. Crop budget Nov 230 MT and Dec 180 MT, 26 working days each, from "SPLT.SSGT SUMMARY BUDGET 2026" (Target 1),
 *     added only where the month is missing. Live and practice.
 *  Nothing is deleted: each removal is a new line. Running it twice changes nothing. Returns what it did. */
function planNovDec2026() {
  var was = PRACTICE_, out = { cps: 0, removed: 0, budget: 0 };
  try {
    [false, true].forEach(function (pr) {
      PRACTICE_ = pr; BOOK_ = null; ROWS_MEMO_ = null;
      out.cps += cpsBudgetInto_();
      ROWS_MEMO_ = null;
      standingRows_('LIST_PROGRAMME', 'SSGT').forEach(function (r) {
        if (String(r.year) !== '2026') return;
        var m = String(r.month).slice(0, 7), why = '';
        if (r.task_code === 'MAN' && m === '2026-10') why = 'Membaja 2026: 4 pusingan sahaja (Yu Chen, 2 Nov 2026)';
        if (r.task_code === 'SL' && m === '2026-12') why = 'Tebas tidak digalakkan: hanya kerja perlu, dengan kelulusan (Yu Chen, 2 Nov 2026)';
        if (r.task_code === 'DEC') why = 'Cabut menjalar tidak digalakkan: hanya kerja perlu, dengan kelulusan (Yu Chen, 2 Nov 2026)';
        if (why) { removeLine_('LIST_PROGRAMME', r, why); out.removed++; }
      });
      ROWS_MEMO_ = null;
      out.budget += budgetInto_('SSGT', { '2026-11': 230, '2026-12': 180 }, 26, 'SPLT.SSGT SUMMARY BUDGET 2026 (Target 1)');
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('planNovDec2026: ' + JSON.stringify(out));
  return out;
}
function budgetInto_(est, want, days, note) {
  var have = {}, n = 0;
  standingRows_('LIST_BUDGET', est).forEach(function (r) { have[String(r.month).slice(0, 7)] = true; });
  var sh = roomTab_(book_(), 'LIST_BUDGET'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  Object.keys(want).forEach(function (m) {
    if (have[m]) return;
    // v1.58: days may be one number for every month, or a month → days map (Paitan's working calendar)
    var wd = days && typeof days === 'object' ? days[m] : days;
    var row = { id: 'BG-' + est + '-' + m, date: now.slice(0, 10), company: ESTATE_COMPANY[est] || '', estate: est, keyed_by: 'OWNER-FIX', keyed_at: now, phone: '', status: 'active', replaces: '',
      received_at: now, month: m, budget_mt: want[m], abw_kg: '', work_days: wd === undefined ? '' : wd, note: note };
    sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); n++;
  });
  return n;
}
/** v1.49 (Yu Chen, 3 Nov 2026): load the lots Ferezelly marked on the printed block maps (5 Nov meeting) into
 *  LIST_LOTSTART, live and practice sheets. Run from the script editor (Owner) with the text below filled in.
 *  One line per group: "CPS 2026-10-14: 1-1 1-2 1-3" (lots sprayed on about that date) or "MAN R4: 3-1 3-2" (lots that
 *  already had manuring round 4). Lots may be separated by spaces or commas. A lot given twice for the same job: the
 *  last line wins. Running it twice adds nothing new. Returns the number of lines added. */
var LOT_START_TEXT_ = [
  // 'CPS 2026-10-14: 1-1 1-2 1-3',
  // 'MAN R4: 3-1 3-2 3-3'
].join('\n');
function seedLotStart() {
  var was = PRACTICE_, n = 0;
  try {
    [false, true].forEach(function (pr) { PRACTICE_ = pr; BOOK_ = null; ROWS_MEMO_ = null; n += lotStartInto_('SSGT', LOT_START_TEXT_); });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('seedLotStart: ' + n + ' added (live and practice sheets)');
  return n;
}
function lotStartInto_(est, text) {
  var have = {}, n = 0, now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  standingRows_('LIST_LOTSTART', est).forEach(function (r) { have[r.task_code + '|' + r.lot] = String(r.done_on).slice(0, 10) + '|' + String(r.round || ''); });
  var sh = roomTab_(book_(), 'LIST_LOTSTART'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  String(text || '').split(/\n/).forEach(function (line) {
    var m = line.match(/^\s*(CPS|MAN)\s*(R\d)?\s*(\d{4}-\d\d-\d\d)?\s*:\s*(.+)$/i);
    if (!m) return;
    var code = m[1].toUpperCase(), round = (m[2] || '').toUpperCase(), d = m[3] || '';
    m[4].split(/[\s,]+/).forEach(function (lot) {
      if (!/^\d+-\d+$/.test(lot)) return;
      if (have[code + '|' + lot] === d + '|' + round) return;
      var row = { id: 'LS-' + est + '-' + code + '-' + lot + '-' + now.replace(/\D/g, '').slice(0, 12), date: now.slice(0, 10), company: ESTATE_COMPANY[est] || '', estate: est, keyed_by: 'OWNER-FIX', keyed_at: now, phone: '',
        status: 'active', replaces: '', received_at: now, task_code: code, block: lot.split('-')[0].padStart(2, '0'), lot: lot, done_on: d, round: round, note: 'Ditanda Ferezelly pada peta blok, mesyuarat 5 Nov 2026' };
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); n++; have[code + '|' + lot] = d + '|' + round;
    });
  });
  return n;
}
/** v1.49 (Yu Chen, 3 Nov 2026): finish the "Data lama" import, which stopped at September 2026.
 *  Christy's status report of 29.10.2026 shows manuring done in October that E-Book never received, because the team
 *  only began keying maintenance by lot on 21 Oct: Blk 02 24.02 Ha, Blk 03 25.69 Ha and Blk 04 15.17 Ha in October,
 *  against 13.09 Ha the staff keyed for Blk 03 (22-23 Oct) and none for Blk 02 or Blk 04. The muster confirms it:
 *  in October the manuring gang was mustered only on Blk 03 (22-23 Oct) and Blk 01 (27-30 Oct), so the rest was done
 *  before E-Book started. Only the difference is added, dated 20 Oct 2026 (the last day before keying began).
 *  Blk 01 is left alone: Christy shows no October manuring there, while the staff keyed 28.87 Ha on 27-30 Oct; the
 *  staff's own record is the better one and her next report will pick it up.
 *  Live sheet only (the practice sheet is for training, not for the estate's history). Run once from the editor.
 *  Running it twice adds nothing. Returns the Ha added per block. */
var OCT_MAN_2026_ = { '02': 24.02, '03': 25.69, '04': 15.17 };
function importOct2026Manuring() {
  var was = PRACTICE_, out = {};
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var est = 'SSGT', have = {};
    standingRows_('FH_JOBDAY', est).forEach(function (r) {
      if (r.task_code !== 'MAN' || String(r.date).slice(0, 7) !== '2026-10') return;
      var ha = /^ha$/i.test(String(r.unit)) ? Number(r.qty) || 0 : Number(r.plan_ha) || 0;
      have[String(r.block)] = Math.round(((have[String(r.block)] || 0) + ha) * 100) / 100;
    });
    var sh = roomTab_(book_(), 'FH_JOBDAY'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    Object.keys(OCT_MAN_2026_).forEach(function (b) {
      var gap = Math.round((OCT_MAN_2026_[b] - (have[b] || 0)) * 100) / 100;
      if (gap < 0.05) { out[b] = 0; return; }
      if (standingRows_('FH_JOBDAY', est).some(function (r) { return String(r.id) === 'IMP-' + est + '-MAN-202610-' + b; })) { out[b] = 0; return; }
      var row = { id: 'IMP-' + est + '-MAN-202610-' + b, date: '2026-10-20', company: ESTATE_COMPANY[est] || '', estate: est, keyed_by: IMPORT_BY, keyed_at: now, phone: '', status: 'active', replaces: '',
        received_at: now, chit: '', task_code: 'MAN', block: b, lots: '', workers: '', qty: gap, unit: 'Ha', bunches: '', plan_ha: '', job_status: 'done', reason: '', flags: '',
        confirmed_by: '', confirmed_at: '', progress: '', bags: '', target: '', dose: '',
        note: 'Data lama: membaja Okt 1-20 ikut Status Ladang 29.10.2026, sebelum kerja dikunci ikut petak' };
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
      out[b] = gap;
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('importOct2026Manuring: ' + JSON.stringify(out));
  return out;
}
/** v1.58 (Yu Chen, 13 Nov 2026: "load it"): load Paitan's 2026 plan, so PROGRAM has something to show at the
 *  Paitan team meeting on 14 Nov. Values only, from "SPLT.PTAN BUDGET COSTING 2026" (Christy): the maintenance
 *  round plan per block and month, and the Target 1 crop budget per month with its own harvest working days.
 *  Run once from the script editor (Owner). Nothing is deleted and running it twice adds nothing new.
 *  Not loaded, the same two gaps as Sugut: road-side frond trimming (Feb, 2,095 chains) has no job code, and the
 *  abandoned-palm programme (2,536 palms planned Jan–Mar, only 107 done) is a palm count, not a round. */
function seedPaitan2026() {
  var was = PRACTICE_, out = { programme: 0, budget: 0 };
  try {
    [false, true].forEach(function (pr) {
      PRACTICE_ = pr; BOOK_ = null; ROWS_MEMO_ = null;
      out.programme += seedPaitanProgrammeInto_();
      ROWS_MEMO_ = null;
      out.budget += budgetInto_('PTAN', PTAN_CROP_2026_, PTAN_HARVEST_DAYS_, 'Target 1: SPLT.PTAN BUDGET COSTING 2026 · hari kerja tuai: 43AC SUMMARY BUDGET 2026 (Working Calendar-Harvesting)');
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('seedPaitan2026: ' + JSON.stringify(out) + ' (live and practice sheets)');
  return out;
}
// Target 1 of the Crop Projection: 2,831 MT for the year. Target 2 (3,074 MT) is not loaded; the 21 Oct rule is
// that the month target comes from Target 1 of the budget only.
var PTAN_CROP_2026_ = { '2026-01': 221, '2026-02': 193, '2026-03': 178, '2026-04': 221, '2026-05': 185, '2026-06': 193,
  '2026-07': 204, '2026-08': 276, '2026-09': 278, '2026-10': 310, '2026-11': 297, '2026-12': 275 };
// The harvest working days, month by month, from the group's own working calendar ("43AC SUMMARY BUDGET 2026",
// sheet "Working Calendar-Harvesting", for PTAN/TKRS/43 Acres, dated 25/10/2025): 313 days a year. That calendar
// counts each month's Sundays, public holidays and off days from the dates themselves, so it is the true one.
// Harvesting works most Sundays (January: only 1 Sunday off), which is why it has more days than the second
// calendar in the same file, "Working Calendar-G&M" (298 a year, every Sunday off), used for maintenance man-days.
// Note for HQ: the Crop Projection sheet inside SPLT.PTAN BUDGET COSTING 2026 works its MT a day on 19–20 days a
// month instead, so the MT a day printed there is too high (November 15.63 instead of 11.0).
var PTAN_HARVEST_DAYS_ = { '2026-01': 27, '2026-02': 23, '2026-03': 25, '2026-04': 26, '2026-05': 26, '2026-06': 26,
  '2026-07': 26, '2026-08': 26, '2026-09': 26, '2026-10': 28, '2026-11': 27, '2026-12': 27 };
function seedPaitanProgrammeInto_() {
  var ha = { '01': 39.97, '02': 36.18, '03': 47.71, '04': 56.64, '9A': 3.64 };
  var A = ['01', '02'], B = ['03', '04', '9A'], ALL = A.concat(B), lines = [];
  function put(task, blocks, months, rounds, dose) {
    blocks.forEach(function (b) { months.forEach(function (m, i) { lines.push([task, b, '2026-' + m, rounds[i], dose ? dose[i] : '']); }); });
  }
  put('CPS', A, ['02', '05', '08', '11'], ['R1', 'R2', 'R3', 'R4']);
  put('CPS', B, ['03', '06', '09', '11'], ['R1', 'R2', 'R3', 'R4']);
  put('SL', A, ['01', '12'], ['R1', 'R2']);
  put('SL', B, ['02', '12'], ['R1', 'R2']);
  put('RP', ALL, ['01', '04', '07', '11'], ['R1', 'R2', 'R3', 'R4']);
  put('LS', ALL, ['03'], ['R1']);                                   // lallang spraying, needs the Pengurus's approval
  put('VOPS', ALL, ['04'], ['R1']);
  put('MAN', A, ['03', '04', '06', '08', '10'], ['Bio-Organic', 'FMP', 'NKB', 'NKB', 'NK'], [5, 2.5, 2.5, 2.5, 2.5]);
  put('MAN', B, ['03', '05', '07', '09', '10'], ['Bio-Organic', 'FMP', 'NKB', 'NKB', 'NK'], [5, 2.5, 2.5, 2.5, 2.5]);
  var est = 'PTAN', ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), n = 0, have = {};
  ROWS_MEMO_ = null;
  standingRows_('LIST_PROGRAMME', est).forEach(function (r) { have[[r.task_code, r.block, String(r.month).slice(0, 7)].join('|')] = true; });
  var sh = roomTab_(ss, 'LIST_PROGRAMME'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  lines.forEach(function (x, i) {
    if (have[[x[0], x[1], x[2]].join('|')]) return;
    var row = { id: 'PG-' + est + '-2026-' + (i + 1), date: now.slice(0, 10), company: ESTATE_COMPANY[est] || '', estate: est, keyed_by: 'SEED', keyed_at: now, phone: '', status: 'active', replaces: '',
      received_at: now, year: '2026', task_code: x[0], block: x[1], month: x[2], round: x[3], ha: ha[x[1]], dose: x[4], note: 'SPLT.PTAN BUDGET COSTING 2026' };
    sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); n++;
  });
  return n;
}
/** v1.59 (Yu Chen, 13 Nov 2026: "load"): load Paitan's 2026 crop history, so the estate's own year is in the book
 *  before Ria keys her first lorry. Two papers of Christy's: the FFB delivery book (TONNAGE_PTAN: 380 lorries,
 *  1,938.66 MT, 2 Jan - 12 Nov) and the FFB bunches book (SPLT.PTAN_FFB_BUNCHES, 11 Nov): each harvester's own
 *  bunch count, day by day.
 *  The lorries and the bunches are in server/ptan-old-2026.gs, which sets PTAN_OLD_ and carries no names: the
 *  drivers are D1.. and the harvesters H1.. there, because real worker names never go on GitHub (standing rule,
 *  19 Oct 2026). The names behind those codes sit in one more file in the office project only,
 *  "ptan-old-names.gs", which sets PTAN_OLD_NAMES_. Without both files this function writes nothing.
 *  Live sheet only, like the Sugut manuring import: the practice sheet is for training, not the estate's history.
 *  Every row is keyed_by IMPORT and noted "Data lama", so it counts in the month total and in Rekod but never in
 *  the ramp backlog, the lorry list or the ungraded tickets (the 21 Oct 2026 rule).
 *  Run once from the editor. Running it twice adds nothing.
 *  What the old books do not hold is left empty, never guessed:
 *   - the block of a harvester's bunches: the bunches book writes the man, the day and the bunches, nothing else
 *   - the bunch count and the ABW of a lorry: the delivery book weighs the load, it does not count bunches
 *   - the block split of 4 lorries written "1/2", "2/3", "3/4" in the book
 *   - May's harvester lines apart from 2-3 May: the rest of that month is blank in the book
 *  Three dates and two ticket numbers are wrong in the book. The month sheet is taken as the true one and the
 *  book's own wording is kept in the note, so nothing is quietly changed. */
var OLD_MILLS_ = { FOR: ['Fortuna', 'mill'], BOU: ['Boustead (BOU)', 'mill'], SKCC: ['Sri Kamusan CC (SKCC)', 'cc'],
  SC: ['Sinar C', 'cc'], SKPOM: ['SKPOM', 'mill'], 'FOR(LKS)': ['Fortuna (LKS)', 'cc'] };
function importPaitan2026() {
  if (typeof PTAN_OLD_ === 'undefined' || !PTAN_OLD_) {
    Logger.log('importPaitan2026: the data file ptan-old-2026.gs is not in this project');
    return { ok: false, error: 'no_data_file' };
  }
  if (typeof PTAN_OLD_NAMES_ === 'undefined' || !PTAN_OLD_NAMES_) {
    Logger.log('importPaitan2026: the name file ptan-old-names.gs is not in this project');
    return { ok: false, error: 'no_name_file' };
  }
  var was = PRACTICE_, out = null;
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    out = importOldCropInto_('PTAN', PTAN_OLD_, PTAN_OLD_NAMES_);
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('importPaitan2026: ' + JSON.stringify(out) + ' (live sheet only)');
  return out;
}
// One lorry line:  MMDD|ticket|mill code|DO|lorry|Dn|first MT|second MT|nett MT|unripe|empty|rotten|block:MT,block:MT|fix
// One harvester line:  Hn|MM|day:bunches,day:bunches,...
// Dn and Hn are looked up in names (PTAN_OLD_NAMES_); an unknown code stops the load before anything is written.
// fix: D<date in the book>, T<ticket number used twice>, B<block as the book writes it>, joined by ';'.
function importOldCropInto_(est, data, names) {
  var out = { mills: 0, tickets: 0, blocks: 0, work: 0, people: 0, same: 0 };
  // Nothing is written until every code has a name.
  var miss = [];
  (data.tickets || []).forEach(function (s) { var c = String(s).split('|')[5]; if (!names[c] && miss.indexOf(c) < 0) miss.push(c); });
  (data.work || []).forEach(function (s) { var c = String(s).split('|')[0]; if (!names[c] && miss.indexOf(c) < 0) miss.push(c); });
  if (miss.length) throw new Error('importOldCropInto_: no name for ' + miss.join(', '));
  var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var co = ESTATE_COMPANY[est] || '', NOTE = 'Data lama: ';
  function tab_(name) {
    var sh = roomTab_(ss, name);
    return { sh: sh, head: sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], rows: [] };
  }
  function add_(t, row) {
    row = Object.assign({ date: now.slice(0, 10), company: co, estate: est, keyed_by: IMPORT_BY, keyed_at: now,
      phone: '', status: 'active', replaces: '', received_at: now }, row);
    t.rows.push(t.head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
  }
  function flush_(t) {
    if (!t.rows.length) return;
    t.sh.getRange(t.sh.getLastRow() + 1, 1, t.rows.length, t.head.length).setValues(t.rows);
  }
  // A number written with a leading zero (ticket 00030321, DO 00050) is kept exactly as the book writes it.
  function txt_(s) { return /^0\d/.test(String(s)) ? "'" + s : String(s); }
  var mt = tab_('LIST_MILLS'), tt = tab_('FH_TICKET'), tb = tab_('FH_TICKET_BLOCK'),
      wt = tab_('FH_WORK'), pt = tab_('LIST_PEOPLE'), wl = tab_('WORKER_LOG');
  // Everything already in the book is read once, before anything is written.
  var haveM = {}, haveT = {}, haveB = {}, haveW = {}, people = {}, taken = {};
  standingRows_('LIST_MILLS', est).forEach(function (r) { haveM[millName_(r.name).toLowerCase()] = true; });
  standingRows_('FH_TICKET', est).forEach(function (r) { haveT[String(r.ticket_no)] = true; });
  standingRows_('FH_TICKET_BLOCK', est).forEach(function (r) { haveB[String(r.ticket_no) + '|' + String(r.block)] = true; });
  standingRows_('FH_WORK', est).forEach(function (r) { haveW[String(r.id)] = true; });
  standingRows_('LIST_PEOPLE', est).forEach(function (r) {
    taken[String(r.worker_id)] = true;
    people[String(r.name).replace(/\s+/g, ' ').trim().toUpperCase()] = String(r.worker_id);
  });
  // ---- the mills and collection centres the old book names ----
  var codes = {};
  (data.tickets || []).forEach(function (s) { codes[String(s).split('|')[2]] = true; });
  Object.keys(codes).sort().forEach(function (c, i) {
    var m = OLD_MILLS_[c];
    if (!m || haveM[m[0].toLowerCase()]) return;
    haveM[m[0].toLowerCase()] = true;
    add_(mt, { id: 'ML-' + est + '-OLD-' + (i + 1), name: m[0], kind: m[1], location: '', active: 'Y',
      note: NOTE + 'buku hantar BTS 2026 (kod dalam buku: ' + c + ')' });
    out.mills++;
  });
  // ---- one row per lorry, and its block split ----
  (data.tickets || []).forEach(function (s) {
    var p = String(s).split('|'), tk = p[1];
    if (haveT[tk]) { out.same++; return; }
    haveT[tk] = true;
    var d = '2026-' + p[0].slice(0, 2) + '-' + p[0].slice(2, 4), m = OLD_MILLS_[p[2]];
    var note = NOTE + 'buku hantar BTS 2026';
    String(p[13] || '').split(';').forEach(function (f) {
      if (f.charAt(0) === 'D') note += '; tarikh dalam buku ' + f.slice(1) + ', diambil ikut helaian bulan';
      if (f.charAt(0) === 'T') note += '; nombor tiket ' + f.slice(1) + ' dipakai dua kali dalam buku, yang kedua ditambah "-2"';
      if (f.charAt(0) === 'B') note += '; petak dalam buku "' + f.slice(1) + '", pecahan tan tiada';
    });
    add_(tt, { id: 'IMP-' + est + '-TK-' + tk, date: d, ticket_no: txt_(tk), trip: '', mill: m ? m[0] : p[2],
      do_no: txt_(p[3]), lorry: p[4], driver: names[p[5]], time: '',
      first_kg: Math.round(Number(p[6]) * 1000), second_kg: Math.round(Number(p[7]) * 1000), deduct_kg: '',
      nett_kg: Math.round(Number(p[8]) * 1000), nett_mt: Number(p[8]), bunches: '', abw_kg: '',
      lorry_bunches: '', mill_bunches: '', rej_ur: Number(p[9]) || '', rej_emp: Number(p[10]) || '',
      rej_rott: Number(p[11]) || '', rej_mt: '', note: note });
    out.tickets++;
    if (!p[12]) return;
    p[12].split(',').forEach(function (x) {
      var b = x.split(':');
      if (haveB[tk + '|' + b[0]]) return;
      haveB[tk + '|' + b[0]] = true;
      add_(tb, { id: 'IMP-' + est + '-TB-' + tk + '-' + b[0], date: d, ticket_no: txt_(tk), block: b[0],
        bunches: '', mt: Number(b[1]) });
      out.blocks++;
    });
  });
  // ---- one row per harvester per day ----
  (data.work || []).forEach(function (s) {
    var p = String(s).split('|'), nm = String(names[p[0]]).replace(/\s+/g, ' ').trim(), code = people[nm.toUpperCase()];
    if (!code) {
      code = newWorkerCode_(est, taken); taken[code] = true; people[nm.toUpperCase()] = code;
      add_(pt, { id: 'WK-' + est + '-OLD-' + code, worker_id: code, name: nm, job: 'Penuai', gang: 'Tuai',
        sex: '', mandor: '', active: 'N' });
      add_(wl, { id: 'WL-' + est + '-OLD-' + code, worker_id: code, name: nm, kind: 'new', day: '2026-01-01',
        note: 'Pekerja lama: nama dari buku BTS 2026. Belum pada muster; HR tanda aktif bila sahkan.' });
      out.people++;
    }
    String(p[2]).split(',').forEach(function (x) {
      var y = x.split(':'), dd = ('0' + y[0]).slice(-2), id = 'IMP-' + est + '-HA-' + code + '-' + p[1] + dd;
      if (haveW[id]) { out.same++; return; }
      haveW[id] = true;
      add_(wt, { id: id, date: '2026-' + p[1] + '-' + dd, chit: '', worker_id: code, task_code: HARVEST_CODE,
        block: '', lot: '', qty: '', unit: '', bunches: Number(y[1]), confirmed_by: '', confirmed_at: '',
        bags: '', machine: '', meter_start: '', meter_end: '', hours: '',
        note: NOTE + 'buku BTS 2026; petak tidak direkod dalam buku lama' });
      out.work++;
    });
  });
  [mt, pt, wl, tt, tb, wt].forEach(flush_);
  ROWS_MEMO_ = null;
  return out;
}
/** v1.60 (Yu Chen, 13 Nov 2026: "check the task done . and import to the apps"): load the maintenance work Paitan
 *  has already done in 2026, block by block and month by month, so PROGRAM shows plan against actual from the day
 *  Paitan starts keying. From Christy's "Work Programme For Payroll" sheet inside SPLT.PTAN Analysis_Payroll.10.
 *  October.261031 (Jan - Oct 2026), checked against the October payroll analysis in the same file, which agrees
 *  line for line. The numbers are in server/ptan-work-2026.gs (PTAN_WORK_2026_); it holds land work only, no names
 *  and no money. Every ringgit in those files stays out of E-Book (Rule 8: pay waits for the pilot).
 *  Live sheet only, like the other old-data loads. Each row is keyed_by IMPORT and noted "Data lama", so it counts
 *  in the rounds and in PROGRAM but never asks anybody to do anything. Nothing is deleted and a second run adds
 *  nothing. Dated the last day of its month, because the sheet gives the month and not the day.
 *  Not loaded, because E-Book has nowhere right to put them: road-side frond trimming (1,593 chains, still no job
 *  code) and "road maintenance (stone)" 40, where the sheet does not say whether that is hectares or lorry loads. */
function importPaitanWork2026() {
  if (typeof PTAN_WORK_2026_ === 'undefined' || !PTAN_WORK_2026_) {
    Logger.log('importPaitanWork2026: the data file ptan-work-2026.gs is not in this project');
    return { ok: false, error: 'no_data_file' };
  }
  var was = PRACTICE_, out = null;
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    out = importWorkInto_('PTAN', PTAN_WORK_2026_, '2026');
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('importPaitanWork2026: ' + JSON.stringify(out) + ' (live sheet only)');
  return out;
}
// One line:  R<row in the source sheet>|block|job code|unit|MM:quantity,...|what the sheet calls it
function importWorkInto_(est, data, year) {
  var out = { work: 0, same: 0 };
  var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  var co = ESTATE_COMPANY[est] || '';
  var sh = roomTab_(ss, 'FH_JOBDAY'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0], rows = [];
  var have = {};
  standingRows_('FH_JOBDAY', est).forEach(function (r) { have[String(r.id)] = true; });
  data.forEach(function (line) {
    var p = String(line).split('|');
    var src = p[0], block = p[1], code = p[2], unit = p[3], note = p[5] || '';
    String(p[4]).split(',').forEach(function (x) {
      var y = x.split(':'), mm = y[0], qty = Number(y[1]);
      if (!(qty > 0)) return;
      var id = 'IMP-' + est + '-WK-' + src + '-' + year + mm;
      if (have[id]) { out.same++; return; }
      have[id] = true;
      var row = { id: id, date: monthEnd_(year + '-' + mm), company: co, estate: est, keyed_by: IMPORT_BY,
        keyed_at: now, phone: '', status: 'active', replaces: '', received_at: now,
        chit: '', task_code: code, block: block, lots: '', workers: '', qty: qty, unit: unit, bunches: '',
        plan_ha: '', job_status: 'done', reason: '', flags: '', confirmed_by: '', confirmed_at: '', progress: '',
        bags: '', target: '', dose: '',
        note: 'Data lama: ' + note + ' \u00b7 sepanjang bulan, ikut Work Programme For Payroll (' + src + ')' };
      rows.push(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
      out.work++;
    });
  });
  if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, head.length).setValues(rows);
  ROWS_MEMO_ = null;
  return out;
}
// The last day of a month written yyyy-MM.
function monthEnd_(ym) {
  var p = String(ym).split('-'), d = new Date(Date.UTC(Number(p[0]), Number(p[1]), 0));
  return p[0] + '-' + p[1] + '-' + ('0' + d.getUTCDate()).slice(-2);
}
function seedProgrammeInto_() {
  var ha = { '01': 33.20, '02': 33.93, '03': 31.18, '04': 32.34 }, A = ['01', '02'], B = ['03', '04'], ALL = A.concat(B), lines = [];
  function put(task, blocks, months, rounds, dose) {
    blocks.forEach(function (b) { months.forEach(function (m, i) { lines.push([task, b, '2026-' + m, rounds[i], dose ? dose[i] : '']); }); });
  }
  put('CPS', A, ['02', '05', '08', '11'], ['R1', 'R2', 'R3', 'R4']);
  put('CPS', B, ['03', '06', '09', '11'], ['R1', 'R2', 'R3', 'R4']);
  put('SL', A, ['01', '12'], ['R1', 'R2']);
  put('SL', B, ['02', '12'], ['R1', 'R2']);
  put('DEC', A, ['01', '12'], ['R1', 'R2']);
  put('DEC', B, ['02', '12'], ['R1', 'R2']);
  put('VOPS', ALL, ['04'], ['R1']);
  put('RP', ALL, ['01', '04', '07', '11'], ['R1', 'R2', 'R3', 'R4']);
  put('MAN', A, ['03', '04', '06', '08', '10'], ['Bio-Organic', 'FMP', 'NKB', 'NKB', 'NK'], [5, 2.5, 2.5, 2.5, 2.5]);
  put('MAN', B, ['03', '05', '07', '09', '10'], ['Bio-Organic', 'FMP', 'NKB', 'NKB', 'NK'], [5, 2.5, 2.5, 2.5, 2.5]);
  var est = 'SSGT', ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), n = 0, have = {};
  ROWS_MEMO_ = null;
  standingRows_('LIST_PROGRAMME', est).forEach(function (r) { have[[r.task_code, r.block, String(r.month).slice(0, 7)].join('|')] = true; });
  var sh = roomTab_(ss, 'LIST_PROGRAMME'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  lines.forEach(function (x, i) {
    if (have[[x[0], x[1], x[2]].join('|')]) return;
    var row = { id: 'PG-' + est + '-2026-' + (i + 1), date: now.slice(0, 10), company: ESTATE_COMPANY[est] || '', estate: est, keyed_by: 'SEED', keyed_at: now, phone: '', status: 'active', replaces: '',
      received_at: now, year: '2026', task_code: x[0], block: x[1], month: x[2], round: x[3], ha: ha[x[1]], dose: x[4], note: 'SPLT.SSGT BUDGET COSTING 2026' };
    sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); n++;
  });
  return n;
}

// ── v1.55 JENTERA on the morning chit ───────────────────────────────────────────────────────────────────────────
// Yu Chen, 11 Nov 2026: "no one aware sugut have no backhole and excavator driver". Nothing new is keyed. Whether
// a machine had somebody on it is already in the day's own records: the morning chit (FH_MUSTER) carries each
// worker's job, and a machine job keeps its machine inside its lots (v1.36). So the card is worked out, not keyed.
// ITF is the farm tractor and ETF the lorry (one worker on that job = one unit in use); LFF is the loader who
// rides the tractor the ITF line already counts, so it is left out or two men would look like two tractors.
// A workshop day (MH, VMC, MT) names the machine too, but that machine is being worked on, not working: it shows
// BENGKEL and does not reset the standing clock. Brief_Jentera.md §4.
var MACH_WORK_BY_TASK = { ITF: 'FARMTRACTOR', ETF: 'LORRY' };
var MACH_SHOP_TASKS = { MH: 1, VMC: 1, MT: 1 };
var MACH_KIND_ID = { traktor: 'FARMTRACTOR', backhoe: 'BACKHOE', excavator: 'EXCAVATOR', lori: 'LORRY', genset: 'GENSET' };
var MACH_KIND_BM = { FARMTRACTOR: 'Traktor ladang', BACKHOE: 'Backhoe', EXCAVATOR: 'Excavator', LORRY: 'Lori', GENSET: 'Genset' };
var MACH_CHAIN = { FARMTRACTOR: 1, LORRY: 1 };      // the FFB chain: fruit stops moving the day one of these stands

function machDay_(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd') : String(v || '').slice(0, 10); }

// Working days from one day to another, Sundays left out: a machine standing on a Sunday is not a gap.
function machDaysSince_(from, to) {
  if (!from || from >= to) return 0;
  var d = new Date(from + 'T00:00:00'), end = new Date(to + 'T00:00:00'), n = 0, guard = 0;
  while (d < end && guard++ < 400) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) n++; }
  return n;
}

// The machine ids a record names: its task's own machine, plus any machine id sitting in its lots.
function machOfRow_(r) {
  var out = [], t = String(r.task_code || '').toUpperCase();
  if (MACH_WORK_BY_TASK[t]) out.push(MACH_WORK_BY_TASK[t]);
  var lots = r.lots === undefined || r.lots === '' ? r.lot : r.lots;
  String(lots === undefined || lots === null ? '' : lots).split(/[\s,]+/).forEach(function (x) {
    var k = String(x || '').toUpperCase();
    if (MACH_KIND_BM[k] && out.indexOf(k) < 0) out.push(k);
  });
  return out;
}

// One line per kind of machine at this estate: who is on it today, and how many working days since anyone was.
// A kind with more than one unit is reported at kind level ("2 unit · 1 ada pemandu"), because ITF and ETF do not
// yet say which unit was used; a kind with exactly one unit is named by its reg no.
function machines_(estate, now) {
  var all = null;
  try { all = machRows_().filter(function (r) { return !r.gone; }).map(function (r) { if (r.moved) r.home_estate = r.loc; return r; }); } catch (e) { return null; }
  if (!all || !all.length) return null;                 // list not loaded yet: no card, rather than a wrong one
  var today = Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd');
  var units = {}, order = [];
  all.forEach(function (r) {
    if (String(r.on_chit).toUpperCase() === 'N') return;
    if (String(r.status) === 'disposed') return;
    var id = MACH_KIND_ID[String(r.kind || '').toLowerCase()];
    if (!id || String(r.home_estate || r.estate || '') !== estate) return;
    if (!units[id]) { units[id] = []; order.push(id); }
    units[id].push({ reg: String(r.reg_no || ''), model: String(r.model || ''), year: String(r.year || ''), co: String(r.owner_co || '') });
  });
  var lastDay = {}, onToday = {}, shopToday = {};
  ['FH_MUSTER', 'FH_JOBDAY', 'FH_WORK'].forEach(function (tab) {
    var rs = null;
    try { rs = standingRows_(tab, estate); } catch (e) { return; }
    rs.forEach(function (r) {
      if (!live_(r)) return;
      var d = machDay_(r.date), shop = !!MACH_SHOP_TASKS[String(r.task_code || '').toUpperCase()];
      if (!d || d > today) return;
      machOfRow_(r).forEach(function (id) {
        if (shop) { if (d === today) shopToday[id] = 1; return; }
        if (!lastDay[id] || d > lastDay[id]) lastDay[id] = d;
        if (d !== today) return;
        if (!onToday[id]) onToday[id] = {};
        // ITF and ETF: one worker on that job = one unit. A machine named in the lots can only have one operator.
        onToday[id][MACH_WORK_BY_TASK[String(r.task_code || '').toUpperCase()] === id ? 'w:' + (r.worker_id || r.id) : 'm:' + id] = 1;
      });
    });
  });
  // A kind worked here but we own none of it: it came from another estate (Sugut uses Paitan's lorry).
  Object.keys(onToday).concat(Object.keys(shopToday)).forEach(function (id) { if (!units[id]) { units[id] = []; order.push(id); } });
  Object.keys(lastDay).forEach(function (id) { if (!units[id] && MACH_CHAIN[id]) { units[id] = []; order.push(id); } });
  var lines = [];
  order.forEach(function (id) {
    var u = units[id] || [], have = u.length, onN = Object.keys(onToday[id] || {}).length, state;
    if (have && onN > have) onN = have;
    if (shopToday[id] && !onN) state = 'bengkel';
    else if (onN > 0 && (have <= 1 || onN >= have)) state = 'jalan';
    else if (onN > 0) state = 'sebahagian';
    else state = 'tiada';
    lines.push({ id: id, kind: MACH_KIND_BM[id] || id, units: have, onToday: onN, state: state,
      days: state === 'jalan' ? 0 : machDaysSince_(lastDay[id] || '', today), since: lastDay[id] || '',
      reg: have === 1 ? u[0].reg : '', model: have === 1 ? u[0].model : '',
      regs: u.map(function (x) { return x.reg; }), fromOther: have === 0, chain: !!MACH_CHAIN[id] });
  });
  lines.sort(function (a, b) { return (b.chain ? 1 : 0) - (a.chain ? 1 : 0) || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0); });
  return { at: today, lines: lines };
}

// ── v1.113 Jentera peringkat 1 (Handoff_Jentera_Peringkat_1, YC Lee 30 Nov 2026 3:57 pm; Brief_Jentera_2 signed 27 Nov) ──
// The phone picks real machines by reg no. A machine is seen by the estates its "serves" names (Melayani: Sugut sees
// Paitan's lorry SJQ6259 once it says SSGT); with serves empty, by its home estate (Paitan also sees the Tangkarason
// tractor). Each unit carries its last machine day (FH_MACHDAY): the state and how many chits in a row it has stood
// so (ROSAK hari 3), its last hour meter (FH_WORK meter_end), a dead meter's day run, a breakdown keyed in Kerja, and
// for a lorry its trips per day counted from the delivery notes (FH_DISPATCH, one trip code = one trip).
var FLEET_KIND = { lori: 'lorry', traktor: 'tractor', backhoe: 'backhoe', excavator: 'excavator' };
var FLEET_BM = { lorry: 'Lori', tractor: 'Traktor', backhoe: 'Backhoe', excavator: 'Excavator' };
var FLEET_ORDER = { lorry: 1, tractor: 2, backhoe: 3, excavator: 4 };
function fleetSees_(r, est) {
  var sv = String(r.serves || '').toUpperCase().split(/[\s,;\/]+/).filter(String);
  if (sv.length) return sv.indexOf(est) >= 0;
  var home = String(r.home_estate || '');
  return home === est || (est === 'PTAN' && home === 'TKRS');
}
function fleetUnits_(est) {
  var out = [], seen = {};
  machRows_().forEach(function (r) {
    var k = FLEET_KIND[String(r.kind || '').toLowerCase()], reg = String(r.reg_no || '').toUpperCase().replace(/\s+/g, '');
    if (!k || !reg || seen[reg] || String(r.on_chit).toUpperCase() === 'N' || String(r.status) === 'disposed' || r.gone || !(r.moved ? r.loc === est : fleetSees_(r, est))) return;
    seen[reg] = 1;
    out.push({ reg: reg, kind: k, model: String(r.model || ''), home: String(r.home_estate || '') });
  });
  out.sort(function (a, b) { return FLEET_ORDER[a.kind] - FLEET_ORDER[b.kind] || (a.reg < b.reg ? -1 : 1); });
  return out;
}
function fleet_(est, now) {
  var units;
  try { units = fleetUnits_(est); } catch (e) { return null; }
  if (!units.length) return [];
  var today = Utilities.formatDate(now || new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd'), by = {};
  units.forEach(function (u) { by[u.reg] = u; });
  var alias = machAlias_();
  function regOf(v) { var g = String(v || '').toUpperCase().replace(/\s+/g, ''); return alias[g] || g; }
  var md = {};
  try {
    standingRows_('FH_MACHDAY', est).forEach(function (r) {
      var g = regOf(r.reg_no), d = machDay_(r.date);
      if (!by[g] || !d || d > today) return;
      var m = md[g] = md[g] || {};
      if (!m[d] || String(r.keyed_at) > String(m[d].keyed_at)) m[d] = r;   // one row a day: the newest chit wins
    });
  } catch (e) {}
  units.forEach(function (u) {
    var m = md[u.reg] || {}, days = Object.keys(m).sort();
    if (!days.length) return;
    var last = m[days[days.length - 1]], st = String(last.state || ''), n = 0;
    for (var i = days.length - 1; i >= 0 && String(m[days[i]].state || '') === st; i--) n++;
    u.last = { date: days[days.length - 1], st: st, why: String(last.why || ''), drv: String(last.worker_id || ''), work: String(last.work || ''),
      block: String(last.block || ''), loader: String(last.loader || ''), days: n, since: days[days.length - n] };
  });
  var wk = {};
  try {
    standingRows_('FH_WORK', est).forEach(function (r) {
      var g = regOf(r.machine), d = machDay_(r.date);
      if (!by[g] || !d || d > today) return;
      (wk[g] = wk[g] || []).push(r);
    });
  } catch (e) {}
  units.forEach(function (u) {
    var rows = (wk[u.reg] || []).sort(function (a, b) { var x = machDay_(a.date) + String(a.keyed_at), y = machDay_(b.date) + String(b.keyed_at); return x < y ? -1 : x > y ? 1 : 0; });
    var dead = {}, live = {};
    rows.forEach(function (r) {
      var d = machDay_(r.date), me = String(r.meter_end == null ? '' : r.meter_end);
      if (String(r.meter_dead) === 'Y') dead[d] = 1;
      else if (me !== '' && isFinite(Number(me))) { u.meter = Number(me); u.meterAt = d; live[d] = 1; }
      if (String(r.broke || '')) u.broke = { date: d, why: String(r.broke) };
    });
    var lastLive = Object.keys(live).sort().pop() || '', dd = Object.keys(dead).filter(function (d) { return d > lastLive; }).sort();
    if (dd.length) u.dead = { days: dd.length, since: dd[0] };
  });
  if (units.some(function (u) { return u.kind === 'lorry'; })) {
    var from = dayAdd_(today, -3), trips = {};
    try {
      standingRows_('FH_DISPATCH', est).forEach(function (r) {
        var g = regOf(r.lorry), d = machDay_(r.date);
        if (!by[g] || !d || d < from || d > today) return;
        var k = g + '|' + d; (trips[k] = trips[k] || {})[String(r.trip || r.dn_no || r.id)] = 1;
      });
    } catch (e) {}
    units.forEach(function (u) {
      if (u.kind !== 'lorry') return;
      u.trips = {};
      Object.keys(trips).forEach(function (k) { var p = k.split('|'); if (p[0] === u.reg) u.trips[p[1]] = Object.keys(trips[k]).length; });
    });
  }
  return units;
}
// Perlu tindakan (Brief_Jentera.md, signed 11 Nov; Handoff_Jentera_Peringkat_1 §2.2–2.3): ROSAK goes to Liew (HQ) and the
// Pengurus the same morning, past 2 days the Pengurus gives a direction, at 4 days the Owner. TIADA PEMANDU: day 3 to the
// Pengurus. Meter rosak: day 7 to Liew. Stand by is no problem: no line. Only machine days of the last 3 days count, so an
// estate that stopped keying does not keep old lines. A breakdown keyed in Kerja today shows before tomorrow's chit.
function machTodo_(est, r, add, today) {
  if (['Manager', 'HQ', 'Owner'].indexOf(r) < 0) return;
  var units = fleet_(est, new Date());
  if (!units || !units.length) return;
  var fresh = daysAgo_(3);
  units.forEach(function (u) {
    var L = u.last, nm = FLEET_BM[u.kind] + ' ' + u.reg;
    if (L && L.date >= fresh && L.st === 'B') {
      var d = L.days, sub = (L.why || 'rosak') + ' · sejak ' + shortD_(L.since) + ' · hari ' + d;
      if (r === 'Manager') add({ id: 'MB:' + u.reg + ':' + L.since, p: d > 2 ? 1 : 2, ic: 'JT', bm: (d > 2 ? 'Beri arahan: ' : '') + nm + ' ROSAK · hari ' + d,
        en: (d > 2 ? 'Give a direction: ' : '') + nm + ' broken · day ' + d, sub: sub + (d > 2 ? ' · lebih 2 hari' : ' · Liew dimaklumkan'), go: '' });
      if (r === 'HQ') add({ id: 'MB:' + u.reg + ':' + L.since, p: 2, ic: 'JT', bm: nm + ' ROSAK · ' + est + ' · hari ' + d, en: nm + ' broken · day ' + d, sub: sub + ' · untuk Liew', go: '' });
      if (r === 'Owner' && d >= 4) add({ id: 'MO:' + u.reg + ':' + L.since, p: 1, ic: '!', bm: 'Tersangkut: ' + nm + ' rosak ' + d + ' hari', en: 'Stuck: ' + nm + ' broken ' + d + ' days', sub: sub + ' · ' + est, go: '' });
    } else if (u.broke && u.broke.date >= daysAgo_(1) && !(L && L.date > u.broke.date) && (r === 'Manager' || r === 'HQ')) {
      add({ id: 'MB:' + u.reg + ':' + u.broke.date, p: 2, ic: 'JT', bm: nm + ' ROSAK hari ini' + (r === 'HQ' ? ' · ' + est : ''), en: nm + ' broke down today',
        sub: u.broke.why + ' · ' + shortD_(u.broke.date) + (r === 'HQ' ? ' · untuk Liew' : ' · Liew dimaklumkan'), go: '' });
    }
    if (L && L.date >= fresh && L.st === 'N' && L.days >= 3 && r === 'Manager') add({ id: 'MN:' + u.reg + ':' + L.since, p: 1, ic: 'JT', bm: nm + ' tiada pemandu · hari ' + L.days,
      en: nm + ' has no driver · day ' + L.days, sub: 'Jentera elok, tiada pemandu sejak ' + shortD_(L.since) + ' · cari pemandu', go: '' });
    if (u.dead && u.dead.days >= 7 && u.dead.since >= daysAgo_(60) && r === 'HQ') add({ id: 'MM:' + u.reg + ':' + u.dead.since, p: 1, ic: 'JT', bm: 'Meter rosak ' + u.dead.days + ' hari · ' + nm + ' · ' + est,
      en: 'Meter broken ' + u.dead.days + ' days · ' + nm, sub: 'Jam dari buku pemandu sejak ' + shortD_(u.dead.since) + ' · untuk Liew: baiki meter', go: '' });
  });
}

// Run once from the editor. The 44 units of "List of vehicles & machineries 28.05.2026.xlsx" (dated 28.05.2026).
// Age is not loaded: the file counts it to 2026 and goes stale, so only the year is kept and the app works out the
// age (Rule Book: no formulas in the sheet). A unit already in the list is left alone, so this is safe to re-run.
var MACHINES_TEXT_ = [
  'SMD6293|pacuan|Toyota Fortuner 2.8 VRZ|2021|SDK|SPLT|N',
  'SS6293P|pacuan|Toyota Fortuner 2.5G AT|2011|SDK|SPLT|N',
  'SML6293|pacuan|Toyota Hilux Double Cab 2.8G AT|2023|SDK|PJSB|N',
  'SMV6293|pacuan|Toyota Hilux Double Cab 2.4G AT|2026|SDK|PJSB|N',
  'SU6293H|pacuan|Toyota Hilux Double Cab 2.4E AT|2022|MELU|SPLT|N',
  'SS2797L|lori|Nissan MK210 6 TON|2008|MELU|SPLT|Y',
  'SS6586X|lori|Hino 500 GH1JMPA 8 TON|2016|MELU|SPLT|Y',
  'SD4721M|backhoe|JCB Backhoe 3DX|2016|MELU|SPLT|Y',
  'SS5209W|traktor|New Holland TD5.90|2014|MELU|SPLT|Y',
  'SAA7001V|traktor|New Holland TS90|2008|MELU|SPLT|Y',
  'SMU4742|traktor|Kubota M9540DT|2025|MELU|SPLT|Y',
  'SAB9398E|excavator|Hitachi ZX120|2010|MELU|SPLT|Y',
  'SS6293V|pacuan|Toyota Hilux Double Cab 2.5G AT|2014|SSGT|SPLT|N',
  'SMQ6237|traktor|Kinta SB100|2025|SSGT|SPLT|Y',
  'SD4867U|traktor|Kinta SB90 904|2022|SSGT|SPLT|Y',
  'SD3894R|backhoe|JCB Backhoe 3DX|2021|SSGT|SPLT|Y',
  'SAA9052R|excavator|Hitachi EX120|2003|SSGT|SPLT|Y',
  'SK6293C|pacuan|Toyota Hilux Double Cab 2.4E AT|2022|PTAN|PJSB|N',
  'SJQ6259|lori|Howo Sinotruck TX371|2026|PTAN|SPLT|Y',
  'SS7825X|traktor|New Holland TD5.90|2016|PTAN|PJSB|Y',
  'SAB5190V|traktor|New Holland TS6110|2013|PTAN|SPLT|Y',
  'SJN8096|traktor|Kubota M9540DT|2025|PTAN|SPLT|Y',
  'SAB946D|traktor|New Holland TS6000|2010|TKRS|PJSB|Y',
  'SD7232M|backhoe|JCB Backhoe 3DX|2017|PTAN|SPLT|Y',
  'SAB2582K|excavator|Hitachi UH045-7|2008|PTAN|SPLT|Y',
  'SJQ6947|excavator|Kubota U50-5S mini|2026|PTAN|SPLT|Y',
  'SMP6293|pacuan|Toyota Hilux Double Cab 2.4E AT|2024|KWNN|PJSB|N',
  'SAC6293C|pacuan|Toyota Hilux Double Cab 2.4G AT|2016|KWNN|PJSB|N',
  'BJS6293|pacuan|Toyota Hilux Double Cab 2.5G AT|2007|KWNN|PJSB|N',
  'SSA4785A|lori|Hino 500 10 TON|2018|KWNN|PJSB|Y',
  'SMB9857|lori|Hino 500 10 TON|2020|KWNN|PJSB|Y',
  'SMG5058|lori|Nissan RJ 10 TON|2022|KWNN|PJSB|Y',
  'SD7231M|backhoe|JCB Backhoe 3DX No.2|2017|KWNN|PJSB|Y',
  'SD9738L|backhoe|JCB Backhoe 3DX No.1|2015|KWNN|PJSB|Y',
  'SAB4299F|excavator|Hitachi ZX120|2007|KWNN|PJSB|Y',
  'SAB2179T|excavator|Hitachi UH045-7|2010|KWNN|PJSB|Y',
  'SM7652|excavator|Hitachi Z48U-5A|2018|KWNN|PJSB|Y',
  'SS5289W|traktor|New Holland TD5.90 No.1|2015|KWNN|PJSB|Y',
  'SS6423X|traktor|New Holland TD5.90 No.2|2015|KWNN|PJSB|Y',
  'SD3807M|traktor|New Holland TD5.90 No.3|2016|KWNN|PJSB|Y',
  'SS714T|traktor|New Holland TS6000 No.4|2012|KWNN|PJSB|Y',
  'SAB5320G|traktor|New Holland TS6000 No.3|2010|KWNN|PJSB|Y',
  'ST5476X|traktor|New Holland TS6110|2016|KWNN|PJSB|Y',
  'SYW6820|traktor|Kubota M9540DT|2022|KWNN|PJSB|Y'
].join('\n');

function seedMachines() {
  var was = PRACTICE_, n = 0;
  try {
    [false, true].forEach(function (pr) { PRACTICE_ = pr; BOOK_ = null; ROWS_MEMO_ = null; n += machinesInto_(MACHINES_TEXT_); });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; }
  Logger.log('seedMachines: ' + n + ' added (live and practice sheets)');
  return n;
}
function machinesInto_(text) {
  var have = {}, n = 0, now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
  readRows_('LIST_MACHINES', null).all.forEach(function (r) { have[String(r.reg_no).toUpperCase()] = 1; });
  var sh = roomTab_(book_(), 'LIST_MACHINES'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  String(text || '').split(/\n/).forEach(function (line) {
    var p = line.split('|');
    if (p.length < 7) return;
    var reg = p[0].trim().toUpperCase();
    if (!reg || have[reg]) return;
    var est = p[4].trim();
    var row = { id: 'FLT-' + est + '-' + reg, date: '2026-05-28', company: ESTATE_COMPANY[est] || '', estate: est, keyed_by: 'SEED', keyed_at: now, phone: '',
      status: 'active', replaces: '', received_at: now, reg_no: reg, kind: p[1].trim(), model: p[2].trim(), year: p[3].trim(),
      home_estate: est, owner_co: p[5].trim(), on_chit: p[6].trim().toUpperCase(), note: 'Senarai kenderaan & jentera 28.05.2026' };
    sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); })); n++; have[reg] = 1;
  });
  return n;
}

/** One-off (Yu Chen, 16 Nov 2026): take TKRS off every login and off the one machine that still names it.
 *  TKRS is a piece of the Paitan group, not an estate (Brief_Data_Induk 2.2, signed 13 Nov). 1.68 removes it
 *  from the estate list, but a login that already carries the code keeps showing it in the estate picker — which
 *  is how it was still being chosen, and how it became a row of its own on the follow-up board. No work record
 *  anywhere carries estate TKRS, so nothing has to be moved; only these seven logins and one tractor.
 *  The tractor SAB946D (New Holland, owned by PJSB) moves to PTAN, so the Paitan team can pick it on the chit —
 *  it could not be picked at all while it sat on an estate nobody keys. Its home piece and owner are unchanged.
 *  Nothing is deleted: the machine's old line is replaced by a new one naming it (Rule 4), and every login
 *  change is a USERS_LOG line. Running it twice does nothing. Returns what it did. */
function dropTkrsEstate16Nov() {
  var was = PRACTICE_, out = { users: [], machine: '', already: false };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    // 1 · the logins
    var sh = ss.getSheetByName(USERS_TAB), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var iEst = head.indexOf('estates'), iCode = head.indexOf('user_code'), iName = head.indexOf('name'), iHash = head.indexOf('key_hash');
    var rows = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), head.length).getValues();
    var log = ss.getSheetByName('USERS_LOG');
    rows.forEach(function (r, i) {
      var list = String(r[iEst] || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (list.indexOf('TKRS') < 0) return;
      var keptL = list.filter(function (x) { return x !== 'TKRS'; });
      // A login with no estate at all cannot open anything, so one is never stripped bare: it is reported
      // instead and left for Yu Chen to give the right estate. No login is TKRS-only today; this is a guard.
      if (!keptL.length) { out.users.push(r[iCode] + ': TIDAK DIUBAH — TKRS sahaja, beri ladang dahulu'); return; }
      var kept = keptL.join(',');
      sh.getRange(i + 2, iEst + 1).setValue(kept);
      try { CacheService.getScriptCache().remove('u:' + r[iHash]); } catch (e) {}
      if (log) log.appendRow([now, 'OWN-ALL-01', 'Yu Chen Lee', 'estates', r[iCode], r[iName],
        'TKRS dibuang: ia petak kumpulan Paitan, bukan ladang. ' + String(r[iEst]) + ' → ' + kept]);
      out.users.push(r[iCode] + ': ' + kept);
    });
    // 2 · the tractor
    var ms = roomTab_(ss, 'LIST_MACHINES'), mh = ms.getRange(1, 1, 1, ms.getLastColumn()).getValues()[0];
    var old = standingRows_('LIST_MACHINES', 'TKRS')[0];
    if (old) {
      var row = {};
      mh.forEach(function (c) { row[c] = old[c] === undefined ? '' : old[c]; });
      row.id = 'FLT-PTAN-' + String(old.reg_no || '').replace(/\W/g, '');
      row.estate = 'PTAN'; row.company = 'PJSB'; row.replaces = old.id; row.status = 'active';
      row.keyed_by = 'OWN-ALL-01'; row.keyed_at = now; row.phone = 'OFFICE'; row.received_at = now;
      row.note = 'Dipindah ke kumpulan Paitan 16/11: TKRS ialah petak, bukan ladang. Petak asal dan pemilik tidak berubah.';
      ms.appendRow(mh.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
      out.machine = row.id;
    }
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; newGen_(); }
  Logger.log('dropTkrsEstate16Nov: ' + JSON.stringify(out));
  return out;
}

/** v1.130: set an estate's closed-to date (yyyy-MM-dd), or clear it with ''. Kept in SWITCHES beside the other
 *  switches, so the phones get it with them. Changes no record. */
function closeMonth(estate, upTo) {
  var est = String(estate || '').toUpperCase(), d = String(upTo || '');
  if (!est || (d && !/^\d{4}-\d{2}-\d{2}$/.test(d))) throw new Error('closeMonth(estate, yyyy-MM-dd)');
  var P = PropertiesService.getScriptProperties(), w = getJson_('SWITCHES', {});
  w.closedTo = w.closedTo || {};
  if (d) w.closedTo[est] = d; else delete w.closedTo[est];
  P.setProperty('SWITCHES', JSON.stringify(w)); newGen_();
  Logger.log('closeMonth: ' + JSON.stringify(w.closedTo));
  return w.closedTo;
}
/** One-off (YC Lee, 15 Dec 2026 11:14 am "ok", Handoff Fix 1 "Close November"): Sugut closed to 30 Nov 2026. */
function closeSugutNov15Dec() { return closeMonth('SSGT', '2026-11-30'); }

/** One-off (YC Lee, 15 Dec 2026 11:14 am "ok", Handoff_Sugut_Nov_Ramp_dan_U50 Fix 2): the Kubota U50 mini excavator
 *  SJQ6947 works at Sugut from early December (Decisions Log 1 Dec, Sugut roads), so it serves SSGT: on Sugut's
 *  JENTERA group and chit, and no longer on Paitan's. Its home estate and owner are unchanged. Live and practice
 *  sheets. Nothing is deleted: a new line names the change and replaces the old one (Rule 4). Running it twice does
 *  nothing. After Sugut Block 1 it goes to Tangkarason and serves goes back to PTAN (YC will say when). */
function u50ToSugut15Dec() {
  var was = PRACTICE_, out = {};
  try {
    [false, true].forEach(function (prac) {
      PRACTICE_ = prac; BOOK_ = null; ROWS_MEMO_ = null;
      var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
      var ms = roomTab_(ss, 'LIST_MACHINES'), mh = ms.getRange(1, 1, 1, ms.getLastColumn()).getValues()[0];
      var old = readRows_('LIST_MACHINES', null).standing.filter(function (r) { return String(r.reg_no || '').toUpperCase().replace(/\s+/g, '') === 'SJQ6947'; })[0];
      var key = prac ? 'practice' : 'live';
      if (!old) { out[key] = 'SJQ6947 not found'; return; }
      if (String(old.serves || '').toUpperCase() === 'SSGT') { out[key] = 'already SSGT'; return; }
      var row = {};
      mh.forEach(function (c) { row[c] = old[c] === undefined ? '' : old[c]; });
      row.id = 'FLT-PTAN-SJQ6947-SSGT-20261215'; row.replaces = old.id; row.status = 'active'; row.serves = 'SSGT';
      row.keyed_by = 'OWN-ALL-01'; row.keyed_at = now; row.phone = 'OFFICE'; row.received_at = now;
      row.note = 'Di Sugut dari awal Disember (jalan Sugut). Melayani SSGT. Rumah PTAN, pemilik tidak berubah.';
      ms.appendRow(mh.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
      out[key] = row.id + ' replaces ' + old.id;
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; newGen_(); }
  Logger.log('u50ToSugut15Dec: ' + JSON.stringify(out));
  return out;
}

// ---------------- v1.68 one-off: Paitan's real jobs and gangs (Ria's answers, 16 Nov 2026) ----------------
// Ria answered Yu Chen's five questions of 30 Oct. Two things only the office can change: the job name and
// the gang. The phone can fix a name or a sex, never these, so they are keyed here.
//   Afran B. Ahmad is the loader. The chit finds a loader by his GANG, so his gang must read "Muat",
//     otherwise the loader box does not offer him (muster.js: /Muat|Load/).
//   "Driver HTC" is not a job: Irwan drives the mini excavator on roads, Randy the JCB backhoe, loading at
//     the ramp and roads. Nuralim drives the farm tractor, field and ramp.
//   Six people had no gang at all, so they fell into "Lain-lain" on the chit. Each now sits in his own gang.
// Nothing is deleted (Rule 4): each change is a new LIST_PEOPLE line that replaces the old one, with the
// same worker code, name, sex and mandor mark, plus one WORKER_LOG line saying what changed and why.
// Run once. Running it again changes nothing.
var PTAN_JOBS_16NOV = [
  { id: 'PTANSC260901', job: 'Loader',                gang: 'Muat · Loading',    why: 'Loader Paitan (jawapan Ria 16/11). Traktor tidak boleh angkut buah tanpa loader.' },
  { id: 'KWNNP171201', job: 'Mini Excavator Driver',  gang: 'Pemandu · Driver',  why: 'Driver Mini Hitachi Kubota UH50, buat jalan (jawapan Ria 16/11). "Driver HTC" bukan kod kerja.' },
  { id: 'PTANSC240704', job: 'Backhoe Driver (JCB)',  gang: 'Pemandu · Driver',  why: 'Driver JCB/Backhoe: muat buah di ramp dan buat jalan (jawapan Ria 16/11).' },
  { id: 'PTANSC260103', job: 'Farm Tractor Driver',   gang: 'Pemandu · Driver',  why: 'Driver traktor ladang, ladang dan ramp (jawapan Ria 16/11).' },
  { id: 'PTANSC260205', job: 'Lorry Driver',          gang: 'Pemandu · Driver',  why: 'Tiada gang: dimasukkan ke gang pemandu (16/11).' },
  { id: 'PTANSC251108', job: 'Mandore',               gang: 'Mandor',            why: 'Mandore: pantau pekerja di ladang (jawapan Ria 16/11).' },
  { id: 'KWNNP171202', job: 'Creche Ayah',            gang: 'Am · General',      why: 'Tiada gang: dimasukkan ke gang am (16/11).' }
];
function fixPaitanJobs16Nov() {
  var was = PRACTICE_, out = { book: '', changed: [], same: [], missing: [] };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), today = todayKL_();
    // Say which book was written, by name. The script project is still called "E-Book TEST script", so the
    // name in the answer is the proof that the real sheet was the one touched, not the old test sheet.
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var ps = roomTab_(ss, 'LIST_PEOPLE'), ph = ps.getRange(1, 1, 1, ps.getLastColumn()).getValues()[0];
    var ws = roomTab_(ss, 'WORKER_LOG'), wh = ws.getRange(1, 1, 1, ws.getLastColumn()).getValues()[0];
    var byId = {};
    standingRows_('LIST_PEOPLE', 'PTAN').forEach(function (r) { byId[String(r.worker_id)] = r; });
    PTAN_JOBS_16NOV.forEach(function (f) {
      var old = byId[f.id];
      if (!old) { out.missing.push(f.id); return; }
      if (String(old.job) === f.job && String(old.gang) === f.gang) { out.same.push(f.id); return; }
      var row = {};
      ph.forEach(function (c) { row[c] = old[c] === undefined ? '' : old[c]; });
      row.id = 'WK-PTAN-' + now.replace(/\D/g, '') + '-' + f.id.slice(-4);
      row.job = f.job; row.gang = f.gang; row.replaces = old.id; row.status = 'active'; row.date = today;
      row.keyed_by = 'OWN-ALL-01'; row.keyed_at = now; row.phone = 'OFFICE'; row.received_at = now;
      ps.appendRow(ph.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
      var lg = {};
      wh.forEach(function (c) { lg[c] = ''; });
      lg.id = 'WL-PTAN-' + now.replace(/\D/g, '') + '-' + f.id.slice(-4);
      lg.date = today; lg.company = 'SPLT'; lg.estate = 'PTAN'; lg.keyed_by = 'OWN-ALL-01'; lg.keyed_at = now;
      lg.phone = 'OFFICE'; lg.status = 'active'; lg.replaces = ''; lg.received_at = now;
      lg.worker_id = f.id; lg.name = String(old.name); lg.kind = 'job'; lg.day = today;
      lg.note = f.why + ' Kerja: ' + (old.job || '(kosong)') + ' → ' + f.job + '. Gang: ' + (old.gang || '(kosong)') + ' → ' + f.gang + '.';
      ws.appendRow(wh.map(function (c) { return plain(lg[c] === undefined ? '' : lg[c]); }));
      out.changed.push(f.id + ': ' + (old.gang || '(kosong)') + ' → ' + f.gang);
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; newGen_(); }
  Logger.log('fixPaitanJobs16Nov: ' + JSON.stringify(out));
  return out;
}

// ---------------- v1.68 one-off: Sugut 6 and 11 Nov (Yu Chen, 16 Nov 2026) ----------------
// Two corrections confirmed by Yu Chen after Samsir's answers.
//   11/11 · Ake B. Kuneng, lot 4-14: 143 tandan is wrong, it is 273. The day's harvest line follows:
//     505 → 635 tandan. About 130 tandan, 2.5 tonnes, of the month's missing crop.
//   6/11 · the harvesters of petak 2-19 and 2-21 were NOT at work: no bunches, tidak hadir.
//     Both were keyed as 1 tandan, which is what the phone forces when a harvester has none — it refuses a
//     zero. Their work lines are removed, their muster mark goes from Hadir to Tak hadir, and the day's
//     harvest line drops to the two lots that were really harvested: 2-20 and 2-22, 2 men, 237 tandan.
// Nothing is deleted (Rule 4): a removal is a new line with status "removed", a change is a new line that
// replaces the old one. The loading and transport lines are left alone — those men did work that day.
// Run once. Running it again changes nothing.
function fixSugut6and11Nov() {
  var was = PRACTICE_, out = { book: '', did: [], same: [] };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    function replaceWith_(tab, r, fields, why) {
      var sh = roomTab_(ss, tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = {}; head.forEach(function (c) { row[c] = r[c] === undefined ? '' : r[c]; });
      Object.keys(fields).forEach(function (k) { row[k] = fields[k]; });
      row.id = String(r.id) + '-F'; row.replaces = r.id; row.status = 'active';
      row.keyed_by = 'OWNER-FIX'; row.keyed_at = now; row.received_at = now;
      if (head.indexOf('note') >= 0) row.note = why;
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    }
    function one_(tab, est, test) { return standingRows_(tab, est).filter(test)[0] || null; }
    var WHY11 = 'Betulkan 11/11: Ake menuai 273 tandan, bukan 143 (jawapan Samsir, sah Yu Chen 16/11).';
    var WHY6 = 'Betulkan 6/11: dua penuai tidak hadir, tiada tandan. "1 tandan" hanya kerana telefon tidak terima kosong (jawapan Samsir, sah Yu Chen 16/11).';

    // 1 · 11/11 Ake, lot 4-14
    var ake = one_('FH_WORK', 'SSGT', function (r) {
      return String(r.date).slice(0, 10) === '2026-11-11' && r.task_code === 'HA' && String(r.lot) === '4-14'; });
    if (!ake) out.same.push('11/11 Ake: tiada baris');
    else if (Number(ake.bunches) === 273) out.same.push('11/11 Ake: sudah 273');
    else { replaceWith_('FH_WORK', ake, { bunches: 273 }, WHY11); out.did.push('11/11 Ake ' + ake.bunches + ' → 273'); }

    // 2 · 11/11 the day's harvest line
    var jd11 = one_('FH_JOBDAY', 'SSGT', function (r) {
      return String(r.date).slice(0, 10) === '2026-11-11' && r.task_code === 'HA'; });
    if (jd11 && Number(jd11.bunches) !== 635) { replaceWith_('FH_JOBDAY', jd11, { bunches: 635 }, WHY11); out.did.push('11/11 hari: tandan ' + jd11.bunches + ' → 635'); }
    else out.same.push('11/11 hari: sudah betul');

    // 3 · 6/11 the two men who were not there
    // The worker code is written out, not read off the work line: the muster still has to be put right even
    // if the work line is already gone, and every muster line of that day carries the whole lot list, so the
    // lot cannot tell the two men apart.
    [{ lot: '2-19', id: 'SSGTSC260701' }, { lot: '2-21', id: 'SSGTSC261002' }].forEach(function (p) {
      var w = one_('FH_WORK', 'SSGT', function (r) {
        return String(r.date).slice(0, 10) === '2026-11-06' && r.task_code === 'HA' && String(r.lot) === p.lot; });
      if (!w) out.same.push('6/11 ' + p.lot + ': baris kerja sudah tiada');
      else { removeLine_('FH_WORK', w, WHY6); out.did.push('6/11 petak ' + p.lot + ': baris kerja dibuang'); }
      // The muster is checked on its own, not only when the work line was there: if a run ever stops between
      // the two, the next run still finishes the job.
      var m = one_('FH_MUSTER', 'SSGT', function (r) {
        return String(r.date).slice(0, 10) === '2026-11-06' && String(r.worker_id) === p.id; });
      if (!m) { out.same.push('6/11 ' + p.lot + ': tiada baris muster'); return; }
      if (String(m.muster) === 'T') { out.same.push('6/11 ' + p.lot + ': muster sudah T'); return; }
      replaceWith_('FH_MUSTER', m, { muster: 'T' }, WHY6);
      out.did.push('6/11 petak ' + p.lot + ': muster ' + m.muster + ' → T (tak hadir)');
    });

    // 4 · 6/11 the day's harvest line: only 2-20 and 2-22 were harvested
    var jd6 = one_('FH_JOBDAY', 'SSGT', function (r) {
      return String(r.date).slice(0, 10) === '2026-11-06' && r.task_code === 'HA'; });
    if (jd6 && Number(jd6.bunches) !== 237) {
      replaceWith_('FH_JOBDAY', jd6, { bunches: 237, workers: 2, lots: '2-20 2-22' }, WHY6);
      out.did.push('6/11 hari: tandan ' + jd6.bunches + ' → 237, 4 orang → 2, petak 2-20 2-22');
    } else out.same.push('6/11 hari: sudah betul');
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; newGen_(); }
  Logger.log('fixSugut6and11Nov: ' + JSON.stringify(out));
  return out;
}

// ---------------- v1.68 one-off: Sugut 7 and 8 Nov, the work that was never keyed ----------------
// 7 Nov is the only day in November where the chit went in and the day's work did not: 15 people marked
// present on the phone that morning, 5 work lines keyed. Samsir and Ferezelly answered for five of the ten
// who were missing, and the chit itself proves the lots, because it carries the whole lot list for each job
// and the answers split it exactly:
//   loose fruit, chit lots 2-9 2-10 2-11 2-12 — Cidam 2-9 (3 bags) and 2-10 (5), Nasrah 2-11 (5) and 2-12 (4)
//   VOP spray,   chit lots 2-15 2-18 2-20     — Nursiani 2-15, Aisah 2-18, Enaylin 2-20, one lot each
// 8 Nov (Sunday): both the loader and the tractor driver worked, so Herman's loading line is added.
// The spray hectares are each lot's own area from the land list, NOT a figure anyone gave — the note on
// every line says so, so nobody later reads them as measured.
// The other five of 7 Nov are deliberately left empty (Yu Chen, 16 Nov): Aco's pruning has no hectares
// anyone can give, and rebuilding the rest from the chit would be guessing. A hole is better than a guess.
// Run once. Running it again changes nothing.
var SSGT_7NOV_CHIT = 'MC-SSGT-P13-20261107-1';
var SSGT_8NOV_CHIT = 'MC-SSGT-P13-20261108-1';
var SSGT_ADD_16NOV = [
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, w: 'SSGTSC260708', t: 'LF',   lot: '2-9',  qty: 3,    u: 'bag', why: 'Buah lerai 7/11: jawapan Samsir 16/11. Petak dari chit pagi itu.' },
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, w: 'SSGTSC260708', t: 'LF',   lot: '2-10', qty: 5,    u: 'bag', why: 'Buah lerai 7/11: jawapan Samsir 16/11. Petak dari chit pagi itu.' },
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, w: 'SSGTSC260709', t: 'LF',   lot: '2-11', qty: 5,    u: 'bag', why: 'Buah lerai 7/11: jawapan Samsir 16/11. Petak dari chit pagi itu.' },
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, w: 'SSGTSC260709', t: 'LF',   lot: '2-12', qty: 4,    u: 'bag', why: 'Buah lerai 7/11: jawapan Samsir 16/11. Petak dari chit pagi itu.' },
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, w: 'SSGTSC260804', t: 'VOPS', lot: '2-15', qty: 2.01, u: 'Ha',  why: 'Racun VOP 7/11: jawapan Samsir 16/11. Hektar dari senarai petak, bukan ukuran di ladang.' },
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, w: 'SSGTSC260702', t: 'VOPS', lot: '2-18', qty: 0.55, u: 'Ha',  why: 'Racun VOP 7/11: jawapan Samsir 16/11. Hektar dari senarai petak, bukan ukuran di ladang.' },
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, w: 'SSGTSC260703', t: 'VOPS', lot: '2-20', qty: 0.6,  u: 'Ha',  why: 'Racun VOP 7/11: jawapan Samsir 16/11. Hektar dari senarai petak, bukan ukuran di ladang.' },
  { d: '2026-11-08', c: SSGT_8NOV_CHIT, w: 'SSGTSC260604', t: 'LFF',  lot: '2-25 2-26', qty: '', u: 'MT', why: 'Ahad 8/11: loader dan pemandu traktor kedua-duanya bekerja (jawapan Samsir 16/11). Muat BTS dibayar dari tiket kilang.' }
];
var SSGT_ADD_DAYS_16NOV = [
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, t: 'LF',   lots: '2-9 2-10 2-11 2-12', qty: 17,   u: 'bag', men: 2 },
  { d: '2026-11-07', c: SSGT_7NOV_CHIT, t: 'VOPS', lots: '2-15 2-18 2-20',     qty: 3.16, u: 'Ha',  men: 3 },
  { d: '2026-11-08', c: SSGT_8NOV_CHIT, t: 'LFF',  lots: '2-25 2-26',          qty: '',   u: 'MT',  men: 1 }
];
function addSugut7and8Nov() {
  var was = PRACTICE_, out = { book: '', added: [], same: [] };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), n = 0;
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    function add_(tab, fields) {
      var sh = roomTab_(ss, tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = {}; head.forEach(function (c) { row[c] = ''; });
      row.id = 'OFC-SSGT-' + now.slice(0, 10).replace(/\D/g, '') + '-A' + (++n);
      row.company = 'SPLT'; row.estate = 'SSGT'; row.keyed_by = 'OWNER-FIX'; row.keyed_at = now;
      row.phone = 'OFFICE'; row.status = 'active'; row.replaces = ''; row.received_at = now;
      row.confirmed_by = 'OWNER-FIX'; row.confirmed_at = now;
      Object.keys(fields).forEach(function (k) { if (head.indexOf(k) >= 0) row[k] = fields[k]; });
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    }
    SSGT_ADD_16NOV.forEach(function (r) {
      var have = standingRows_('FH_WORK', 'SSGT').some(function (x) {
        return String(x.date).slice(0, 10) === r.d && String(x.worker_id) === r.w
          && String(x.task_code) === r.t && String(x.lot) === r.lot; });
      if (have) { out.same.push(r.d.slice(5) + ' ' + r.t + ' ' + r.lot); return; }
      add_('FH_WORK', { date: r.d, chit: r.c, worker_id: r.w, task_code: r.t, block: '02',
        lot: r.lot, qty: r.qty, unit: r.u, note: r.why });
      out.added.push(r.d.slice(5) + ' ' + r.t + ' ' + r.lot + (r.qty === '' ? '' : ' · ' + r.qty + ' ' + r.u));
    });
    SSGT_ADD_DAYS_16NOV.forEach(function (r) {
      var have = standingRows_('FH_JOBDAY', 'SSGT').some(function (x) {
        return String(x.date).slice(0, 10) === r.d && String(x.task_code) === r.t; });
      if (have) { out.same.push('hari ' + r.d.slice(5) + ' ' + r.t); return; }
      add_('FH_JOBDAY', { date: r.d, chit: r.c, task_code: r.t, block: '02', lots: r.lots,
        qty: r.qty, unit: r.u, workers: r.men, job_status: 'done',
        note: 'Baris hari dibuat dari baris kerja yang ditambah 16/11.' });
      out.added.push('hari ' + r.d.slice(5) + ' ' + r.t);
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; newGen_(); }
  Logger.log('addSugut7and8Nov: ' + JSON.stringify(out));
  return out;
}

// ---------------- v1.68 one-off: Sugut 16 Nov, four harvesters who never came ----------------
// Ferezelly, 17 Nov: "Harvester tidak turun kerja. Saya sudah buat chit pagi tetapi harvester tidak turun
// dan saya tidak dapat betulkan semula atau tukar chit tidak hadir, saya hanya letak 1 sahaja."
// Four men were on the morning chit of 16 Nov, did not come to work, and were keyed 1 tandan each because
// the phone would not take a zero and he could not move them to tidak hadir. So E-Book holds four days of
// attendance that never happened, and four bunches that were never harvested. Attendance becomes pay, so
// this is the worst kind of wrong record to leave standing.
//   the harvesters of petak 3-3, 3-4, 3-6 and 3-7 (worker codes below; names stay in the office sheet)
// Their work lines go, their muster mark goes from Hadir to Tak hadir, and the day's harvest line drops to
// the three men who really harvested: 3-1, 3-2 and 3-5, 495 tandan. The job stays "not_done" with
// Ferezelly's own words on it, because that is what happened.
// Nothing is deleted (Rule 4). Run once; running it again changes nothing.
var SSGT_16NOV_AWAY = [
  { id: 'SSGTSC260507', lot: '3-3' },
  { id: 'SSGTSC261001', lot: '3-4' },
  { id: 'SSGTB261101', lot: '3-6' },
  { id: 'SSGTB261102', lot: '3-7' }
];
function fixSugut16Nov() {
  var was = PRACTICE_, out = { book: '', did: [], same: [] };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var WHY = 'Betulkan 16/11: empat penuai tidak turun kerja (jawapan Ferezelly 17/11). "1 tandan" hanya kerana telefon tidak terima kosong dan chit tidak boleh ditukar kepada tidak hadir. Sah Yu Chen 17/11.';
    function replaceWith_(tab, r, fields, why) {
      var sh = roomTab_(ss, tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = {}; head.forEach(function (c) { row[c] = r[c] === undefined ? '' : r[c]; });
      Object.keys(fields).forEach(function (k) { row[k] = fields[k]; });
      row.id = String(r.id) + '-F'; row.replaces = r.id; row.status = 'active';
      row.keyed_by = 'OWNER-FIX'; row.keyed_at = now; row.received_at = now;
      if (head.indexOf('note') >= 0) row.note = why;
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    }
    function one_(tab, test) { return standingRows_(tab, 'SSGT').filter(test)[0] || null; }
    SSGT_16NOV_AWAY.forEach(function (p) {
      var w = one_('FH_WORK', function (r) {
        return String(r.date).slice(0, 10) === '2026-11-16' && r.task_code === 'HA' && String(r.worker_id) === p.id; });
      if (!w) out.same.push(p.lot + ': baris kerja sudah tiada');
      else { removeLine_('FH_WORK', w, WHY); out.did.push('petak ' + p.lot + ': baris kerja 1 tandan dibuang'); }
      var m = one_('FH_MUSTER', function (r) {
        return String(r.date).slice(0, 10) === '2026-11-16' && String(r.worker_id) === p.id; });
      if (!m) { out.same.push(p.lot + ': tiada baris muster'); return; }
      if (String(m.muster) === 'T') { out.same.push(p.lot + ': muster sudah T'); return; }
      replaceWith_('FH_MUSTER', m, { muster: 'T' }, WHY);
      out.did.push('petak ' + p.lot + ': muster ' + m.muster + ' → T (tidak hadir)');
    });
    var jd = one_('FH_JOBDAY', function (r) {
      return String(r.date).slice(0, 10) === '2026-11-16' && r.task_code === 'HA'; });
    if (jd && Number(jd.bunches) !== 495) {
      replaceWith_('FH_JOBDAY', jd, { bunches: 495, workers: 3, lots: '3-1 3-2 3-5' },
        WHY + ' ' + String(jd.note || ''));
      out.did.push('hari 16/11: tandan ' + jd.bunches + ' → 495, 7 orang → 3, petak 3-1 3-2 3-5');
    } else out.same.push('hari 16/11: sudah betul');
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; newGen_(); }
  Logger.log('fixSugut16Nov: ' + JSON.stringify(out));
  return out;
}

// ---------------- v1.71 one-off: Sugut, the two men registered late (12–16 Nov) ----------------
// Two men, a driver (SSGTB261104) and a harvester (SSGTB261105), both started work on 12 November but were
// only keyed into E-Book on the evening of 16 November. So five days of their attendance and their work were
// never on any chit: they are on no muster for 12, 13, 14, 15 or 16 November, and the days cannot close.
// Their names are in the office sheet, not here (19 Oct rule: this repository is public).
// Ferezelly answered for every one of those days on 18 November, and Yu Chen confirmed the blocks and lots:
//   12/11  driver: Scot farm tractor in blok 4.        harvester: did not come.
//   13/11  both did not come.
//   14/11  driver: did not come.                       harvester: 40 tandan, blok 4, petak 4-37.
//   15/11  both did not come.
//   16/11  driver: Scot farm tractor blok 4 +          harvester: 150 tandan, blok 4,
//          loading at the ramp.                                   petak 4-4 and 4-7.
// Yu Chen settled the two open points on 18 Nov:
//  · The driver's tractor is not a second in-field transport tractor. The roads in that part of blok 4 are bad,
//    so in rain a tractor has to escort the farm tractor while it loads. His lots are therefore the lots the
//    farm tractor was loading that day: 12/11 petak 4-16 to 4-22, 16/11 petak 4-41 and 4-42, both read from
//    the standing ITF work line of the same day. Still ITF, because it is the same job being made possible.
//  · The 150 tandan cannot be traced lot by lot, so for the trial they are split by the number of palms
//    ("since this is trial please split according to the numbers of palm"): petak 4-4 has 234 palms and 4-7
//    has 32, so 234/266 of 150 is 132 and 32/266 is 18. That is 0.56 tandan a palm in both, which is the
//    point of splitting this way. It is a split, not a count: the note on each line says so.
// Note 16/11: the harvester was in blok 4 while the rest of the gang was in blok 3, so the day gets a second
// harvest line of its own. That is how a new man on his own petak shows up, and it is kept separate so the
// blok 3 line stays the three men who were there.
// Nothing is deleted (Rule 4): the day lines are replaced by corrected ones that carry the old note.
// 14/11 is already closed. The close stays as the record of what was closed that day; this correction is a
// new record on top of it, and the day's tandan rise from 435 to 475, which widens the cut-against-ticket
// gap for 14/11 rather than narrowing it.
// Run once. Running it again changes nothing.
var SSGT_LATE_TWO = [
  { d: '2026-11-12', w: 'SSGTB261104', n: 'pemandu', m: 'H', t: 'ITF', b: '04', lots: '4-16 4-17 4-18 4-19 4-20 4-21 4-22',
    job: [{ t: 'ITF', b: '04', lot: '4-16 4-17 4-18 4-19 4-20 4-21 4-22', qty: 1, u: 'day',
            why: 'Traktor mengiring traktor ladang semasa muat BTS: jalan di kawasan itu tidak baik, bila hujan traktor ladang perlu diiring. Petak sama seperti traktor ladang hari itu.' }] },
  { d: '2026-11-12', w: 'SSGTB261105', n: 'penuai',  m: 'T', t: 'HA',  b: '' },
  { d: '2026-11-13', w: 'SSGTB261104', n: 'pemandu', m: 'T', t: 'ITF', b: '' },
  { d: '2026-11-13', w: 'SSGTB261105', n: 'penuai',  m: 'T', t: 'HA',  b: '' },
  { d: '2026-11-14', w: 'SSGTB261104', n: 'pemandu', m: 'T', t: 'ITF', b: '' },
  { d: '2026-11-14', w: 'SSGTB261105', n: 'penuai',  m: 'H', t: 'HA',  b: '04', lots: '4-37',
    job: [{ t: 'HA', b: '04', lot: '4-37', bun: 40, why: 'Tuai 14/11, blok 4 petak 4-37.' }] },
  { d: '2026-11-15', w: 'SSGTB261104', n: 'pemandu', m: 'T', t: 'ITF', b: '' },
  { d: '2026-11-15', w: 'SSGTB261105', n: 'penuai',  m: 'T', t: 'HA',  b: '' },
  { d: '2026-11-16', w: 'SSGTB261104', n: 'pemandu', m: 'H', t: 'ITF', b: '04', lots: '4-41 4-42',
    job: [{ t: 'ITF', b: '04', lot: '4-41 4-42', qty: 1, u: 'day',
            why: 'Traktor mengiring traktor ladang semasa muat BTS: jalan di kawasan itu tidak baik, bila hujan traktor ladang perlu diiring. Petak sama seperti traktor ladang hari itu.' },
           { t: 'LFR', b: '04', lot: '', qty: '', u: 'MT', why: 'Muat BTS di ramp. Dibayar dari tiket kilang, jadi kuantiti kosong. Ramp bukan petak.' }] },
  { d: '2026-11-16', w: 'SSGTB261105', n: 'penuai',  m: 'H', t: 'HA',  b: '04', lots: '4-4 4-7',
    job: [{ t: 'HA', b: '04', lot: '4-4', bun: 132, why: 'Tuai 16/11, blok 4. Jumlah sebenar 150 tandan bagi petak 4-4 dan 4-7 bersama; tidak dapat dikesan petak demi petak, jadi dibahagi ikut bilangan pokok (arahan Yu Chen 18/11). 4-4 ada 234 pokok daripada 266, jadi 132. Angka bahagian, bukan kiraan.' },
           { t: 'HA', b: '04', lot: '4-7', bun: 18,  why: 'Tuai 16/11, blok 4. Jumlah sebenar 150 tandan bagi petak 4-4 dan 4-7 bersama; tidak dapat dikesan petak demi petak, jadi dibahagi ikut bilangan pokok (arahan Yu Chen 18/11). 4-7 ada 32 pokok daripada 266, jadi 18. Angka bahagian, bukan kiraan.' }] }
];
// The day lines that change because of the rows above. "fix" replaces the standing line, "add" makes a new one.
var SSGT_LATE_TWO_DAYS = [
  { d: '2026-11-12', t: 'ITF', b: '04', how: 'fix', men: 2, qty: 2,   say: 'pemandu traktor kedua' },
  { d: '2026-11-14', t: 'HA',  b: '04', how: 'fix', men: 4, bun: 475, say: 'penuai 40 tandan' },
  { d: '2026-11-16', t: 'ITF', b: '04', how: 'fix', men: 2, qty: 2,   say: 'pemandu traktor kedua' },
  { d: '2026-11-16', t: 'LFR', b: '04', how: 'add', men: 1, qty: '',  u: 'MT',    lots: '', say: 'muat di ramp' },
  { d: '2026-11-16', t: 'HA',  b: '04', how: 'add', men: 1, bun: 150, u: 'bunch', lots: '4-4 4-7', say: 'penuai blok 4' }
];
function addSugutLateTwo18Nov() {
  var was = PRACTICE_, out = { book: '', did: [], same: [] };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm'), n = 0;
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var WHY = 'Dua pekerja didaftar lewat (mula 12/11, dikunci 16/11). Jawapan Ferezelly 18/11, sah Yu Chen 18/11.';
    function chit_(d) { return 'MC-SSGT-P13-' + d.replace(/\D/g, '') + '-1'; }
    function add_(tab, fields) {
      var sh = roomTab_(ss, tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = {}; head.forEach(function (c) { row[c] = ''; });
      row.id = 'OFC-SSGT-' + now.slice(0, 10).replace(/\D/g, '') + '-L' + (++n);
      row.company = 'SPLT'; row.estate = 'SSGT'; row.keyed_by = 'OWNER-FIX'; row.keyed_at = now;
      row.phone = 'OFFICE'; row.status = 'active'; row.replaces = ''; row.received_at = now;
      row.confirmed_by = 'OWNER-FIX'; row.confirmed_at = now;
      Object.keys(fields).forEach(function (k) { if (head.indexOf(k) >= 0) row[k] = fields[k]; });
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    }
    function replaceWith_(tab, r, fields, why) {
      var sh = roomTab_(ss, tab), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = {}; head.forEach(function (c) { row[c] = r[c] === undefined ? '' : r[c]; });
      Object.keys(fields).forEach(function (k) { row[k] = fields[k]; });
      row.id = String(r.id) + '-L'; row.replaces = r.id; row.status = 'active';
      row.keyed_by = 'OWNER-FIX'; row.keyed_at = now; row.received_at = now;
      if (head.indexOf('note') >= 0) row.note = why;
      sh.appendRow(head.map(function (c) { return plain(row[c] === undefined ? '' : row[c]); }));
    }
    function one_(tab, test) { return standingRows_(tab, 'SSGT').filter(test)[0] || null; }

    // 1 · the muster mark for each man on each day, and his work line where he worked
    SSGT_LATE_TWO.forEach(function (p) {
      var tag = p.n + ' ' + p.d.slice(5);
      var m = one_('FH_MUSTER', function (r) {
        return String(r.date).slice(0, 10) === p.d && String(r.worker_id) === p.w; });
      if (m) out.same.push(tag + ': sudah ada muster ' + m.muster);
      else {
        add_('FH_MUSTER', { date: p.d, chit: chit_(p.d), worker_id: p.w, task_code: p.t,
          block: p.b || '', lots: p.lots || '', muster: p.m, note: WHY });
        out.did.push(tag + ': muster ' + p.m);
      }
      (p.job || []).forEach(function (j) {
        // The lot is part of the test, because the harvester has two lines on 16/11 (petak 4-4 and 4-7).
        var have = one_('FH_WORK', function (r) {
          return String(r.date).slice(0, 10) === p.d && String(r.worker_id) === p.w
            && String(r.task_code) === j.t && String(r.lot) === String(j.lot); });
        if (have) { out.same.push(tag + ' ' + j.t + ': baris kerja sudah ada'); return; }
        add_('FH_WORK', { date: p.d, chit: chit_(p.d), worker_id: p.w, task_code: j.t, block: j.b,
          lot: j.lot, qty: j.qty === undefined ? '' : j.qty, unit: j.u || 'bunch',
          bunches: j.bun === undefined ? '' : j.bun, note: WHY + ' ' + j.why });
        out.did.push(tag + ' ' + j.t + (j.bun ? ' ' + j.bun + ' tandan' : '') + (j.lot ? ' petak ' + j.lot : ''));
      });
    });

    // 2 · the day lines those rows change
    SSGT_LATE_TWO_DAYS.forEach(function (r) {
      var jd = one_('FH_JOBDAY', function (x) {
        return String(x.date).slice(0, 10) === r.d && String(x.task_code) === r.t
          && String(x.block) === r.b && (r.how === 'fix' || String(x.lots) === String(r.lots)); });
      var tag = 'hari ' + r.d.slice(5) + ' ' + r.t + ' blok ' + r.b;
      if (r.how === 'fix') {
        if (!jd) { out.same.push(tag + ': tiada baris hari'); return; }
        if (Number(jd.workers) >= r.men) { out.same.push(tag + ': sudah ' + jd.workers + ' orang'); return; }
        var f = { workers: r.men };
        if (r.bun !== undefined) f.bunches = r.bun;
        if (r.qty !== undefined) f.qty = r.qty;
        replaceWith_('FH_JOBDAY', jd, f, WHY + ' ' + r.say + '. ' + String(jd.note || ''));
        out.did.push(tag + ': ' + jd.workers + ' orang → ' + r.men
          + (r.bun !== undefined ? ', tandan ' + jd.bunches + ' → ' + r.bun : ''));
      } else {
        if (jd) { out.same.push(tag + ': baris hari sudah ada'); return; }
        add_('FH_JOBDAY', { date: r.d, chit: chit_(r.d), task_code: r.t, block: r.b, lots: r.lots,
          qty: r.qty, unit: r.u, bunches: r.bun === undefined ? '' : r.bun, workers: r.men,
          job_status: 'done', note: WHY + ' ' + r.say + '.' });
        out.did.push(tag + ': baris hari baharu (' + r.say + ')');
      }
    });
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; newGen_(); }
  Logger.log('addSugutLateTwo18Nov: ' + JSON.stringify(out));
  return out;
}

// ---------------- v1.71 one-off: Sugut 17 Nov, the rain reading that was the day before's ----------------
// Ferezelly, 18 Nov 2026: "Rainfall 17/11 ialah 35, sy isi 13 sebab saya sangka close kerja 17 E-Book minta
// rainfall tanggal 16." The close card said "Hujan siang ini" — rain today — and he closed 17 November on
// the morning of 18 November, so he read it as asking for the day before and keyed 16 November's 13 mm.
// The reading on a close belongs to the day being closed. 17 November was 35 mm.
// The card is fixed in the same release so this cannot happen again: it now names the day.
// 16 November's own 13 mm is NOT keyed here. That day is still open, and Ferezelly keys its reading when he
// closes it, the same as any other day. We do not put a figure in his close for him.
// Nothing is deleted (Rule 4): the close is replaced by a corrected close carrying its own old note.
// Run once. Running it again changes nothing.
function fixSugutRain17Nov() {
  var was = PRACTICE_, out = { book: '', did: [], same: [] };
  try {
    PRACTICE_ = false; BOOK_ = null; ROWS_MEMO_ = null;
    var ss = book_(), now = Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm');
    try { out.book = ss.getName(); } catch (e) { out.book = '?'; }
    var WHY = 'Betulkan hujan 17/11: 35 mm, bukan 13 mm. Ferezelly 18/11 — dia sangka skrin tutup hari minta hujan 16/11, jadi dia kunci bacaan 16/11. Bacaan pada penutupan adalah hujan hari yang ditutup. Sah Yu Chen 18/11.';
    var c = standingRows_('FH_DAYCLOSE', 'SSGT').filter(function (r) {
      return String(r.date).slice(0, 10) === '2026-11-17' && String(r.kind) === 'close'; })[0] || null;
    if (!c) { out.same.push('17/11: tiada penutupan hari'); }
    else if (Number(c.rain_mm) === 35) { out.same.push('17/11: hujan sudah 35 mm'); }
    else {
      var sh = roomTab_(ss, 'FH_DAYCLOSE'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var row = {}; head.forEach(function (k) { row[k] = c[k] === undefined ? '' : c[k]; });
      row.rain_mm = 35;
      row.id = String(c.id) + '-R'; row.replaces = c.id; row.status = 'active';
      row.keyed_by = 'OWNER-FIX'; row.keyed_at = now; row.received_at = now;
      if (head.indexOf('note') >= 0) row.note = WHY + ' ' + String(c.note || '');
      sh.appendRow(head.map(function (k) { return plain(row[k] === undefined ? '' : row[k]); }));
      out.did.push('17/11: hujan ' + (c.rain_mm === '' ? 'kosong' : c.rain_mm) + ' mm → 35 mm');
    }
  } finally { PRACTICE_ = was; BOOK_ = null; ROWS_MEMO_ = null; newGen_(); }
  Logger.log('fixSugutRain17Nov: ' + JSON.stringify(out));
  return out;
}
