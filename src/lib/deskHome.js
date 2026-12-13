// The web app's control room (Home) and its side panels: worked out from the day sheets, so the
// screen itself only draws. Meters only, never money.
import { addDays, monthDays, daysBetween } from './dates.js';
import { looms, loomMeters } from './today.js';
import { designOn, meterValue, sortByName } from './salary.js';

const r2 = (n) => Math.round(n * 100) / 100;
const designName = (designNames, id) => (id ? (designNames[id] && designNames[id].name) || 'Design' : '');

// Every loom on a date, for the board: its meters, state, usual, stop reason, the workers who wove
// on it that day, the design running, and its meters over the 7 days up to that date.
// state: 'run' | 'low' (under half its usual) | 'stop' (a reason given) | 'none' (nothing filled).
export function loomBoard({ days, machineList, workerList, designNames = {}, date }) {
  const names = Object.fromEntries((workerList || []).map((w) => [w.id, w.name || 'Worker']));
  const byId = Object.fromEntries((machineList || []).map((m) => [m.id, m]));
  const day = (days || {})[date] || {};
  return looms(days || {}, machineList, date).map((l) => {
    const cells = (day.meters || {})[l.id] || {};
    const workers = Object.entries(cells)
      .filter(([, v]) => meterValue(v) > 0)
      .map(([w, v]) => ({ id: w, name: names[w] || 'Worker', meters: r2(meterValue(v)) }))
      .sort((a, b) => b.meters - a.meters);
    const spark = [];
    for (let i = 6; i >= 0; i--) spark.push(loomMeters((days || {})[addDays(date, -i)], l.id));
    return {
      ...l,
      state: l.meters > 0 ? (l.low ? 'low' : 'run') : l.stop ? 'stop' : 'none',
      workers,
      design: designName(designNames, designOn(byId[l.id], date)),
      spark,
    };
  });
}

// Meters of every loom on each day of a month, up to today: { dates, daily, running, total }.
// running is the month's total up to each day (the line on Home's chart).
export function monthMeters(days, month, today) {
  const dates = monthDays(month);
  const daily = [];
  const running = [];
  let total = 0;
  for (const d of dates) {
    if (today && d > today) break;
    const day = (days || {})[d];
    let sum = 0;
    // Every loom on the sheet, also one taken off since (its meters were woven).
    for (const mid of Object.keys((day && day.meters) || {})) sum += loomMeters(day, mid);
    sum = r2(sum);
    total = r2(total + sum);
    daily.push(sum);
    running.push(total);
  }
  return { dates, daily, running, total };
}

// The month's likely total at this pace: meters so far over the days gone, times the days in the
// month. null early in the month (fewer than 3 days) or before anything is woven.
export function monthPace(cur, today) {
  const gone = cur.daily.length;
  if (gone < 3 || !cur.total) return null;
  return Math.round((cur.total / gone) * cur.dates.length);
}

// One worker over the days from..to: meters each day (all looms), the looms worked on, and totals.
export function workerDays({ days, machineList, workerId, from, to }) {
  const names = Object.fromEntries((machineList || []).map((m) => [m.id, m.name]));
  const list = [];
  const looms = {};
  let total = 0;
  let worked = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const day = (days || {})[d] || {};
    let sum = 0;
    for (const [mid, cells] of Object.entries(day.meters || {})) {
      const m = meterValue((cells || {})[workerId]);
      if (!m) continue;
      sum += m;
      looms[mid] = looms[mid] || { id: mid, name: names[mid] || 'Old loom', meters: 0, days: 0 };
      looms[mid].meters = r2(looms[mid].meters + m);
      looms[mid].days += 1;
    }
    sum = r2(sum);
    if (sum) worked += 1;
    total = r2(total + sum);
    list.push({ date: d, meters: sum });
  }
  return { days: list, total, worked, looms: Object.values(looms).sort((a, b) => b.meters - a.meters) };
}

// One loom over the days from..to: meters, workers and the stop reason each day.
export function loomDays({ days, workerList, designNames = {}, machine, from, to }) {
  const names = Object.fromEntries((workerList || []).map((w) => [w.id, w.name || 'Worker']));
  const list = [];
  let total = 0;
  let ran = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const day = (days || {})[d] || {};
    const cells = (day.meters || {})[machine.id] || {};
    const meters = loomMeters(day, machine.id);
    const workers = Object.entries(cells)
      .filter(([, v]) => meterValue(v) > 0)
      .map(([w]) => names[w] || 'Worker');
    if (meters > 0) ran += 1;
    total = r2(total + meters);
    list.push({ date: d, meters, workers, stop: meters > 0 ? null : (day.stops || {})[machine.id] || null, design: designName(designNames, designOn(machine, d)) });
  }
  return { days: list, total, ran };
}

// Search: pages, workers and looms whose name holds every typed word (start of a word first).
// entries: [{ kind, id, label, sub }] → the best `limit` of them.
export function searchList(entries, query, limit = 8) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const scored = [];
  for (const e of entries) {
    const hay = (e.label + ' ' + (e.sub || '')).toLowerCase();
    if (!words.every((w) => hay.includes(w))) continue;
    const label = e.label.toLowerCase();
    let score = 0;
    for (const w of words) {
      if (label.startsWith(w)) score += 3;
      else if (label.includes(' ' + w)) score += 2;
      else if (label.includes(w)) score += 1;
    }
    scored.push({ e, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.e.label.localeCompare(b.e.label, 'en', { numeric: true }))
    .slice(0, limit)
    .map((x) => x.e);
}

// The entries search looks through: the menu's pages, then workers and looms when this login sees
// the daily sheet.
// sales (optional): { challans, invoices, bills } — challans by number (and party), bills by number
// and each party, for a login that sees the sales pages (bills and parties need the Invoices tick).
export function searchEntries({ items, groups = {}, workerList, machineList, seesSheet, sales }) {
  const out = items.map((it) => ({ kind: 'page', id: it.id, label: it.label, sub: groups[it.id] || '', icon: it.icon }));
  if (seesSheet) {
    for (const w of sortByName((workerList || []).filter((x) => x.active !== false))) out.push({ kind: 'worker', id: w.id, label: w.name || 'Worker', sub: 'Worker', icon: '👤' });
    for (const m of sortByName((machineList || []).filter((x) => x.active !== false))) out.push({ kind: 'loom', id: m.id, label: m.name, sub: 'Loom', icon: '🧵' });
  }
  if (sales) {
    const parties = new Map();
    for (const c of sales.challans || []) {
      if (!c || c.deleted) continue;
      out.push({ kind: 'challan', id: c.id, label: 'Challan ' + (c.no || ''), name: c.no || '', sub: (c.party || '') + ' · ' + (c.date || ''), icon: '🚚' });
      if (sales.bills && c.party) parties.set(String(c.party).trim().toLowerCase(), String(c.party).trim());
    }
    if (sales.bills) {
      for (const i of sales.invoices || []) {
        if (!i) continue;
        out.push({ kind: 'bill', id: i.id, label: 'Bill ' + (i.no || ''), name: i.no || '', sub: (i.party || '') + ' · ' + (i.date || ''), icon: '🧾' });
        if (i.party) parties.set(String(i.party).trim().toLowerCase(), String(i.party).trim());
      }
      for (const [k, name] of [...parties].sort((a, b) => a[0].localeCompare(b[0]))) out.push({ kind: 'party', id: k, label: name, name, sub: 'Party', icon: '🤝' });
    }
  }
  return out;
}

// How old a bank statement is, in days (null when there is none).
export const staleDays = (date, today) => (date ? Math.max(0, daysBetween(date, today)) : null);

