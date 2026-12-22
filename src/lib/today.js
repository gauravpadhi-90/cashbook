// The supervisor's daily checklist (the Today tab) and the looms that did not run.
// Most jobs tick themselves from what was saved that day; two (design change, challans) can also be
// ticked by hand as "no change" / "none today", kept in the day's `checks`.
// A loom with no meters gets a stop reason, kept in the day's `stops`: { machineId: reason }.
import { meterValue, sortByName } from './salary.js';
import { openReports } from './beams.js';
import { addDays } from './dates.js';

// Why a loom did not run. The icons carry the meaning for staff who read little.
export const STOPS = [
  { id: 'beam', icon: '🧵' },
  { id: 'repair', icon: '🔧' },
  { id: 'worker', icon: '🙅' },
  { id: 'design', icon: '🎨' },
  { id: 'power', icon: '⚡' },
  { id: 'yarn', icon: '🧶' },
  { id: 'other', icon: '❓' },
];
export const STOP_IDS = STOPS.map((s) => s.id);
// The reasons in plain English, for the owner's evening message (the Google script has the same list).
export const STOP_WORDS = { beam: 'no beam', repair: 'repair', worker: 'no worker', design: 'design change', power: 'no power', yarn: 'no yarn', other: 'other reason' };
export const stopIcon = (id) => (STOPS.find((s) => s.id === id) || { icon: '❓' }).icon;

// The manual ticks: 'design' (no design change today) and 'challan' (no challan today).
export const CHECKS = ['design', 'challan'];

// A loom's meters on one day (every worker on it, "18+6" counted as 24).
export function loomMeters(day, machineId) {
  let sum = 0;
  for (const v of Object.values(((day && day.meters) || {})[machineId] || {})) sum += meterValue(v);
  return Math.round(sum * 100) / 100;
}

// Its usual day: the average of the days it ran in the 14 days before this date (at least 3 such days).
export function usualMeters(days, machineId, date) {
  const runs = [];
  for (let i = 1; i <= 14; i++) {
    const m = loomMeters(days[addDays(date, -i)], machineId);
    if (m > 0) runs.push(m);
  }
  if (runs.length < 3) return 0;
  return Math.round(runs.reduce((a, b) => a + b, 0) / runs.length);
}

// Every running loom on a date: its meters, the stop reason given, its usual meters, and whether
// it made less than half its usual. Looms are the active machines.
export function looms(days, machineList, date) {
  const day = days[date] || {};
  const stops = day.stops || {};
  return sortByName((machineList || []).filter((m) => m.active !== false)).map((m) => {
    const meters = loomMeters(day, m.id);
    const usual = usualMeters(days, m.id, date);
    return {
      id: m.id,
      name: m.name,
      meters,
      stop: meters > 0 ? null : stops[m.id] || null,
      usual,
      low: meters > 0 && usual > 0 && meters < usual / 2,
    };
  });
}

// ---- When a day's sheet is due ----
// Meters reach the apps days after the cloth is woven (at least 2 days, the owner said on 20 Dec
// 2026; he chose 3 days here). So a day's sheet is due SHEET_LAG days later: today and the 2 days
// before it are "not due yet" and never count as zero, under half or a loss. A due day is complete
// when every loom that ran in the 14 days before it has meters or a stop reason; otherwise its
// meters are late. (A brand-new loom that never ran, or one standing for over 14 days, isn't expected.)
export const SHEET_LAG = 3;
export const sheetDueUpTo = (today) => addDays(today, -SHEET_LAG);

const machineArray = (machines) =>
  Array.isArray(machines) ? machines : Object.entries(machines || {}).map(([id, m]) => ({ id, ...m }));

// The looms a date's sheet should have: the active ones that ran on any of the 14 days before it.
export function expectedLooms(days, machines, date) {
  return machineArray(machines).filter((m) => {
    if (!m || m.active === false) return false;
    for (let i = 1; i <= 14; i++) if (loomMeters((days || {})[addDays(date, -i)], m.id) > 0) return true;
    return false;
  });
}

// One date's sheet: { state: 'notdue' | 'complete' | 'late', missing: [expected looms with no
// meters and no stop reason] }.
export function sheetState(days, machines, date, today) {
  if (date > sheetDueUpTo(today)) return { state: 'notdue', missing: [] };
  const day = (days || {})[date] || {};
  const stops = day.stops || {};
  const missing = expectedLooms(days, machines, date).filter((m) => !(loomMeters(day, m.id) > 0) && !stops[m.id]);
  return { state: missing.length ? 'late' : 'complete', missing };
}

// The newest complete date, on or before the newest due one (looking back up to 62 days), or ''.
export function lastCompleteDay(days, machines, today) {
  let d = sheetDueUpTo(today);
  for (let i = 0; i < 62; i++, d = addDays(d, -1)) if (sheetState(days, machines, d, today).state === 'complete') return d;
  return '';
}

// The newest date, up to today, with any meters typed (looking back up to 62 days), or ''. The P&L
// counts up to it (the owner chose on 22 Dec 2026 not to wait for every loom).
export function lastTypedDay(days, today) {
  let d = today;
  for (let i = 0; i < 62; i++, d = addDays(d, -1)) {
    const day = (days || {})[d];
    if (day && Object.keys(day.meters || {}).some((mid) => loomMeters(day, mid) > 0)) return d;
  }
  return '';
}

// Looms that ran in the 14 days before but have no meters and no stop reason, on each date from
// `from` to `to`: [{ id, name, dates: [...] }], by loom.
export function loomGaps(days, machines, from, to) {
  const by = {};
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const day = (days || {})[d] || {};
    const stops = day.stops || {};
    for (const m of expectedLooms(days, machines, d)) {
      if (loomMeters(day, m.id) > 0 || stops[m.id]) continue;
      (by[m.id] = by[m.id] || { id: m.id, name: m.name, dates: [] }).dates.push(d);
    }
  }
  return Object.values(by).sort((a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true }));
}

// The due days of the last `back` days whose meters are late, oldest first:
// [{ date, missing: [looms], none: true when nothing at all is typed that day }].
export function lateDays(days, machines, today, back = 14) {
  const out = [];
  const due = sheetDueUpTo(today);
  for (let i = back - 1; i >= 0; i--) {
    const date = addDays(due, -i);
    const s = sheetState(days, machines, date, today);
    if (s.state !== 'late') continue;
    const day = (days || {})[date] || {};
    const typed = Object.keys(day.meters || {}).some((mid) => loomMeters(day, mid) > 0);
    out.push({ date, missing: s.missing, none: !typed });
  }
  return out;
}

// Staff who need attendance on a date: the active fixed-pay staff (monthly and daily wage).
export function attendanceStaff(workerList) {
  return sortByName((workerList || []).filter((w) => w.active !== false && (w.kind === 'monthly' || w.kind === 'daily')));
}

// The checklist for a date. Each job: { id, icon, done, of: { done, all } or n, manual, tab, date? }.
// seesBeams / seesChallans: whether this login has those parts (jobs it can't do are left out).
// sheetDate: the day whose sheet (meters and attendance) is due on that date, 3 days before it,
// since meters come days late; the meter reading, beams, designs and challans stay on the date.
// The meters job asks for the looms that ran in the 14 days before (a new loom that never ran, or
// one standing for long, doesn't need a reason every day).
export function todayJobs({ days, date, sheetDate = date, machineList, workerList, beamReports, challans, seesBeams = false, seesChallans = false }) {
  const day = days[date] || {};
  const sheet = days[sheetDate] || {};
  const checks = day.checks || {};
  const jobs = [];

  jobs.push({ id: 'reading', icon: '⚡', done: typeof day.reading === 'number', tab: 'meter' });

  const want = expectedLooms(days, machineList, sheetDate);
  const stops = sheet.stops || {};
  const answered = want.filter((m) => loomMeters(sheet, m.id) > 0 || stops[m.id]).length;
  jobs.push({ id: 'meters', icon: '📒', date: sheetDate, done: answered === want.length, of: { done: answered, all: want.length }, tab: 'sheet' });

  const staff = attendanceStaff(workerList);
  if (staff.length) {
    const att = sheet.attendance || {};
    const marked = staff.filter((w) => att[w.id]).length;
    jobs.push({ id: 'attendance', icon: '🙋', date: sheetDate, done: marked === staff.length, of: { done: marked, all: staff.length }, tab: 'sheet' });
  }

  if (seesBeams) {
    const waiting = openReports(beamReports).length;
    jobs.push({ id: 'beams', icon: '🧵', done: waiting === 0, n: waiting, tab: 'beams' });
  }

  const changed = (machineList || []).some((m) => m.active !== false && (m.designs || []).some((d) => d.from === date));
  jobs.push({ id: 'design', icon: '🎨', done: changed || !!checks.design, manual: !changed, auto: changed, tab: 'more' });

  if (seesChallans) {
    const written = (challans || []).some((c) => c.date === date && !c.deleted);
    jobs.push({ id: 'challan', icon: '🚚', done: written || !!checks.challan, manual: !written, auto: written, tab: 'challan' });
  }
  return jobs;
}

// The day's patch for a stop reason (reason null clears it) or a manual tick (value false clears it).
export function stopPatch(machineId, reason, DEL) {
  return { stops: { [machineId]: reason == null ? DEL : reason } };
}
export function checkPatch(id, value, DEL) {
  return { checks: { [id]: value ? true : DEL } };
}

// The problems of a day, for the owner's evening message. Empty on a normal day.
// Each: { kind, text } in plain English.
export function dayProblems({ days, date, machineList, workerList, beamReports }) {
  const day = days[date] || {};
  const out = [];
  const ls = looms(days, machineList, date);
  const silent = ls.filter((l) => !(l.meters > 0) && !l.stop);
  if (silent.length) out.push({ kind: 'nometers', text: 'No meters and no reason: ' + silent.map((l) => l.name).join(', ') });
  const stopped = ls.filter((l) => l.stop);
  if (stopped.length) out.push({ kind: 'stopped', text: 'Not running: ' + stopped.map((l) => l.name + ' (' + (STOP_WORDS[l.stop] || l.stop) + ')').join(', ') });
  const low = ls.filter((l) => l.low);
  if (low.length) out.push({ kind: 'low', text: 'Low meters: ' + low.map((l) => l.name + ' ' + l.meters + ' of usual ' + l.usual).join(', ') });
  if (typeof day.reading !== 'number') out.push({ kind: 'reading', text: 'No DGVCL meter reading' });
  const staff = attendanceStaff(workerList);
  const att = day.attendance || {};
  const missing = staff.filter((w) => !att[w.id]);
  if (missing.length) out.push({ kind: 'attendance', text: 'No attendance: ' + missing.map((w) => w.name).join(', ') });
  const waiting = openReports(beamReports).length;
  if (waiting) out.push({ kind: 'beams', text: waiting + ' beam report' + (waiting > 1 ? 's' : '') + ' not checked' });
  return out;
}
