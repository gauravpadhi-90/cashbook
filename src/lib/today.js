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

// Staff who need attendance on a date: the active fixed-pay staff (monthly and daily wage).
export function attendanceStaff(workerList) {
  return sortByName((workerList || []).filter((w) => w.active !== false && (w.kind === 'monthly' || w.kind === 'daily')));
}

// The checklist for a date. Each job: { id, icon, done, of: { done, all } or n, manual, tab }.
// seesBeams / seesChallans: whether this login has those parts (jobs it can't do are left out).
export function todayJobs({ days, date, machineList, workerList, beamReports, challans, seesBeams = false, seesChallans = false }) {
  const day = days[date] || {};
  const checks = day.checks || {};
  const jobs = [];

  jobs.push({ id: 'reading', icon: '⚡', done: typeof day.reading === 'number', tab: 'meter' });

  const ls = looms(days, machineList, date);
  const answered = ls.filter((l) => l.meters > 0 || l.stop).length;
  jobs.push({ id: 'meters', icon: '📒', done: ls.length > 0 && answered === ls.length, of: { done: answered, all: ls.length }, tab: 'sheet' });

  const staff = attendanceStaff(workerList);
  if (staff.length) {
    const att = day.attendance || {};
    const marked = staff.filter((w) => att[w.id]).length;
    jobs.push({ id: 'attendance', icon: '🙋', done: marked === staff.length, of: { done: marked, all: staff.length }, tab: 'sheet' });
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
