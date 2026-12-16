// The design library: one full saree file per design (BMP or EP, as it came from Texcelle), its
// versions, and which design runs on which loom. Pure helpers for the office screen, the job card
// and the Google script's twin code.
//
// Firebase (salary/jacquard/...):
// - designLib/{id}: { no, kind: 'design' | 'test', name, quality (pay design id), party, border,
//   colours, status, machines (test files: the looms they stay on), latest: { id, n, kind, name,
//   picks, hooks, feeders, at }, photo: { state, id, size, email, at } (the woven saree), by, at,
//   editedBy, editedAt }
// - designFiles/{id}: one version: { designId, n, kind: 'bmp' | 'ep', name, size, picks, hooks,
//   repeat, feeders ('1,3,5'), remarks, file: { state, id, size, email, at }, audio: { state, id,
//   size, email, at, mime }, by, at }
// - designJobs/{id}: a design sent to a loom: { designId, designNo, versionId, n, machineId,
//   machineName, state: 'sent' | 'checking' | 'loaded' | 'cancelled', email, by, at, loadedAt,
//   loadedBy, loadedById, photo: { id, size, mime }, approvedBy, approvedAt, redoBy, redoAt,
//   checkEmail, cancelledBy, cancelledAt }. checking: the worker sent the photo; the supervisor (or
//   the office) approves it (loaded) or asks to load it again (sent).
import { meterValue } from './salary.js';
import { loomName } from './loomfile.js';

export const STATUSES = [
  { id: 'new', icon: '🆕', name: 'New' },
  { id: 'sample', icon: '🧪', name: 'Sample' },
  { id: 'approved', icon: '👍', name: 'Approved' },
  { id: 'running', icon: '🏭', name: 'Running' },
  { id: 'retired', icon: '📦', name: 'Retired' },
];
export const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s]));

const IST = 330 * 60000;
export const istDay = (at) => new Date((at || 0) + IST).toISOString().slice(0, 10);

const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

// Design no. as the office types it: trimmed, at most 30 characters.
export function cleanNo(no) {
  return String(no || '').replace(/\s+/g, ' ').trim().slice(0, 30);
}

// The file's name on the pendrive: the design no. in loom form (8 capitals and digits) + .EP
export function pendriveName(no) {
  return loomName(no) + '.EP';
}

// The design search: any word of q in the no., name, quality, party, border, colours or remarks.
// filters: { status, kind, quality, party }.
export function searchDesigns(list, q, filters = {}, qualityNames = {}) {
  const words = norm(q).split(' ').filter(Boolean);
  return (list || [])
    .filter((d) => {
      if (filters.kind && (d.kind || 'design') !== filters.kind) return false;
      if (filters.status && (d.status || 'new') !== filters.status) return false;
      if (filters.quality && d.quality !== filters.quality) return false;
      if (filters.party && norm(d.party) !== norm(filters.party)) return false;
      if (!words.length) return true;
      const q2 = qualityNames[d.quality];
      const hay = norm([d.no, d.name, q2 && q2.name, d.party, d.border, d.colours, d.remarks].join(' '));
      return words.every((w) => hay.includes(w));
    })
    .sort(byNo);
}

export function byNo(a, b) {
  return String(a.no).localeCompare(String(b.no), 'en', { numeric: true });
}

// A design's versions, newest first.
export function versionsOf(files, designId) {
  return (files || []).filter((f) => f.designId === designId).sort((a, b) => b.n - a.n);
}

// The next version number for a design.
export function nextVersion(files, designId) {
  return versionsOf(files, designId).reduce((n, f) => Math.max(n, f.n || 0), 0) + 1;
}

// What each loom has, from the jobs: { machineId: { current, pending } }. current: the job loaded
// last; pending: a job sent and not yet loaded (the newest).
// A job still on the worker's job card: sent (to load) or checking (photo sent, not approved yet).
export const isWaiting = (j) => !!j && (j.state === 'sent' || j.state === 'checking');

// The file a loom takes from the pendrive: EP or BMP, picked for each loom; a 960 loom takes BMP until then.
export function pendriveAs(m) {
  if (m && (m.pendriveAs === 'bmp' || m.pendriveAs === 'ep')) return m.pendriveAs;
  return m && Number(m.jacquard) === 960 ? 'bmp' : 'ep';
}

export function loomDesigns(jobs) {
  const out = {};
  for (const j of jobs || []) {
    if (!j || !j.machineId) continue;
    const m = out[j.machineId] || (out[j.machineId] = { current: null, pending: null });
    if (j.state === 'loaded' && (!m.current || (j.loadedAt || 0) > (m.current.loadedAt || 0))) m.current = j;
    if (isWaiting(j) && (!m.pending || (j.at || 0) > (m.pending.at || 0))) m.pending = j;
  }
  for (const id of Object.keys(out)) {
    const m = out[id];
    // A job sent before the one loaded since is no longer waiting.
    if (m.pending && m.current && (m.current.loadedAt || 0) > (m.pending.at || 0)) m.pending = null;
  }
  return out;
}

// The looms a design is on now (loaded last there).
export function loomsRunning(jobs, designId) {
  const by = loomDesigns(jobs);
  return Object.keys(by).filter((id) => by[id].current && by[id].current.designId === designId);
}

// A loom running an older version than the design's latest.
export function isOld(job, design) {
  return !!(job && design && design.latest && design.latest.id && job.versionId !== design.latest.id && (job.n || 0) < (design.latest.n || 0));
}

function loomMeters(day, machineId) {
  const cells = ((day && day.meters) || {})[machineId] || {};
  let sum = 0;
  for (const v of Object.values(cells)) sum += meterValue(v);
  return Math.round(sum * 100) / 100;
}

// Run history of a design: one line per time it was loaded on a loom, from that day until the next
// design was loaded there (or today). meters from the daily sheet; repairs: breakdowns reported on
// that loom in that time; faults: saree faults.
export function runHistory({ jobs, designId, days, breakdowns = [], faults = [], today }) {
  const loaded = (jobs || []).filter((j) => j.state === 'loaded');
  const out = [];
  for (const j of loaded) {
    if (j.designId !== designId) continue;
    const start = j.loadedAt || j.at || 0;
    const next = loaded
      .filter((x) => x.machineId === j.machineId && (x.loadedAt || 0) > start)
      .sort((a, b) => a.loadedAt - b.loadedAt)[0];
    const end = next ? next.loadedAt : 0;
    const from = istDay(start);
    const to = end ? istDay(end) : today;
    let meters = 0;
    let dayCount = 0;
    for (const [date, day] of Object.entries(days || {})) {
      if (date < from || date > to) continue;
      // The day it changed: only counted for the design that came on that day.
      if (end && date === to && to !== from) continue;
      const m = loomMeters(day, j.machineId);
      if (m > 0) dayCount++;
      meters += m;
    }
    const inRun = (x) => x.machineId === j.machineId && (x.at || 0) >= start && (!end || (x.at || 0) < end);
    out.push({
      job: j,
      machineId: j.machineId,
      machineName: j.machineName,
      n: j.n,
      from,
      to: end ? to : '',
      running: !end,
      meters: Math.round(meters * 100) / 100,
      days: dayCount,
      repairs: breakdowns.filter(inRun).length,
      faults: faults.filter(inRun).length,
    });
  }
  return out.sort((a, b) => (b.job.loadedAt || 0) - (a.job.loadedAt || 0));
}

// A worker's looms: those he wove on in the last 10 days (from his job card's days).
export function hisLoomNames(cardDays, today) {
  const since = new Date(Date.parse(today + 'T00:00:00Z') - 10 * 86400000).toISOString().slice(0, 10);
  const names = new Set();
  for (const [date, day] of Object.entries(cardDays || {})) {
    if (date < since) continue;
    for (const x of (day && day.m) || []) names.add(Array.isArray(x) ? x[0] : x && x.n);
  }
  names.delete(undefined);
  return names;
}

// Feeders as kept on a version: '1,3,5' <-> [1, 3, 5].
export const feedersText = (list) => (list || []).join(',');
export const feedersList = (text) =>
  String(text || '')
    .split(',')
    .map(Number)
    .filter((n) => n >= 1 && n <= 8);
