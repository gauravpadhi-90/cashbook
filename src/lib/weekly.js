// Reports for the big-screen web app (and anyone who wants them): production by week, each worker's
// month, and the challans not billed yet. Meters only, never money, so a supervisor can see them.
import { addDays, weekday, daysBetween } from './dates.js';
import { datesIn, designOn, meterValue, sortByName } from './salary.js';

const r2 = (n) => Math.round(n * 100) / 100;

// The week (Monday to Sunday) a date falls in.
export function weekOf(ymd) {
  const back = (weekday(ymd) + 6) % 7;
  const from = addDays(ymd, -back);
  return { from, to: addDays(from, 6) };
}

// Production from one date to another (both included), up to today:
// looms: [{ id, name, byDay: [meters per date], total, stops: { reason: days } }]
// dates, dayTotals, total, designs: [{ id, name, meters }], workers: [{ id, name, meters, days }]
export function production({ days, machineList, workerList, designNames = {}, from, to, today }) {
  const last = today && to > today ? today : to;
  const dates = from <= last ? datesIn(from, last) : [];
  const machines = sortByName((machineList || []).filter((m) => m.active !== false));
  const known = new Set(machines.map((m) => m.id));
  const workerById = Object.fromEntries((workerList || []).map((w) => [w.id, w]));
  const looms = {};
  const loom = (id) => {
    if (!looms[id]) {
      const m = (machineList || []).find((x) => x.id === id);
      looms[id] = { id, name: m ? m.name : 'Old loom', byDay: dates.map(() => 0), total: 0, stops: {} };
    }
    return looms[id];
  };
  for (const m of machines) loom(m.id);
  const dayTotals = dates.map(() => 0);
  const designs = {};
  const workers = {};
  dates.forEach((date, i) => {
    const day = (days || {})[date];
    if (!day) return;
    for (const [mid, cells] of Object.entries(day.meters || {})) {
      let sum = 0;
      for (const [w, v] of Object.entries(cells || {})) {
        const m = meterValue(v);
        if (!m) continue;
        sum += m;
        const wk = (workers[w] = workers[w] || { id: w, name: (workerById[w] && workerById[w].name) || 'Worker', meters: 0, dates: new Set() });
        wk.meters = r2(wk.meters + m);
        wk.dates.add(date);
      }
      sum = r2(sum);
      if (!sum) continue;
      if (!known.has(mid) && !looms[mid]) loom(mid);
      const l = looms[mid];
      l.byDay[i] = sum;
      l.total = r2(l.total + sum);
      dayTotals[i] = r2(dayTotals[i] + sum);
      const m = (machineList || []).find((x) => x.id === mid);
      const did = designOn(m, date) || '';
      const d = (designs[did] = designs[did] || { id: did, name: did ? (designNames[did] && designNames[did].name) || 'Design' : 'No design set', meters: 0 });
      d.meters = r2(d.meters + sum);
    }
    for (const [mid, reason] of Object.entries(day.stops || {})) {
      if (!looms[mid] || looms[mid].byDay[i]) continue;
      looms[mid].stops[reason] = (looms[mid].stops[reason] || 0) + 1;
    }
  });
  const loomList = Object.values(looms);
  return {
    from,
    to: last,
    dates,
    looms: loomList,
    dayTotals,
    total: r2(dayTotals.reduce((a, b) => a + b, 0)),
    designs: Object.values(designs).sort((a, b) => b.meters - a.meters),
    workers: Object.values(workers)
      .map((w) => ({ id: w.id, name: w.name, meters: w.meters, days: w.dates.size }))
      .sort((a, b) => b.meters - a.meters),
  };
}

// Change against another total, in percent (null when there is nothing to compare with).
export function change(now, before) {
  if (!before) return null;
  return Math.round(((now - before) / before) * 100);
}

// Each worker's month (or any dates): meters, days on a loom, meters a day, looms, and for fixed
// staff their attendance. Workers who did nothing in the period are left out.
export function scorecard({ days, workerList, machineList, from, to, today }) {
  const last = today && to > today ? today : to;
  const dates = from <= last ? datesIn(from, last) : [];
  const names = Object.fromEntries((machineList || []).map((m) => [m.id, m.name]));
  const rows = {};
  const row = (w) =>
    (rows[w.id] = rows[w.id] || { id: w.id, name: w.name, kind: w.kind, meters: 0, ran: new Set(), looms: {}, P: 0, H: 0, A: 0 });
  const byId = Object.fromEntries((workerList || []).map((w) => [w.id, w]));
  for (const date of dates) {
    const day = (days || {})[date];
    if (!day) continue;
    for (const [mid, cells] of Object.entries(day.meters || {})) {
      for (const [wid, v] of Object.entries(cells || {})) {
        const m = meterValue(v);
        if (!m || !byId[wid]) continue;
        const r = row(byId[wid]);
        r.meters = r2(r.meters + m);
        r.ran.add(date);
        r.looms[mid] = r2((r.looms[mid] || 0) + m);
      }
    }
    for (const [wid, a] of Object.entries(day.attendance || {})) {
      if (!byId[wid] || !['P', 'H', 'A'].includes(a)) continue;
      row(byId[wid])[a] += 1;
    }
  }
  const list = Object.values(rows).map((r) => {
    const ran = r.ran.size;
    const loomList = Object.entries(r.looms)
      .sort((a, b) => b[1] - a[1])
      .map(([id, m]) => ({ id, name: names[id] || 'Old loom', meters: m }));
    return { id: r.id, name: r.name, kind: r.kind, meters: r.meters, days: ran, perDay: ran ? Math.round(r.meters / ran) : 0, looms: loomList, present: r.P, half: r.H, absent: r.A };
  });
  // Loom workers by meters (most first), then the fixed staff by name.
  const weavers = list.filter((r) => r.meters > 0).sort((a, b) => b.meters - a.meters);
  const staff = sortByName(list.filter((r) => !(r.meters > 0)));
  const avg = weavers.length ? Math.round(weavers.reduce((s, r) => s + r.perDay, 0) / weavers.length) : 0;
  return { from, to: last, weavers, staff, avgPerDay: avg };
}

// Challans with no invoice yet, oldest first, with how many days each has waited, and by party.
export function unbilledAgeing(challans, today) {
  const list = (challans || [])
    .filter((c) => !c.deleted && !c.invoice)
    .map((c) => ({ ...c, waited: Math.max(0, daysBetween(c.date, today)) }))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const parties = {};
  for (const c of list) {
    const k = String(c.party || '').trim().toLowerCase();
    const p = (parties[k] = parties[k] || { party: c.party || 'No party', challans: 0, sarees: 0, oldest: c.date, waited: c.waited });
    p.challans += 1;
    p.sarees += Number(c.sarees) || 0;
  }
  return {
    list,
    parties: Object.values(parties).sort((a, b) => b.waited - a.waited),
    over15: list.filter((c) => c.waited > 15).length,
    sarees: list.reduce((s, c) => s + (Number(c.sarees) || 0), 0),
  };
}
