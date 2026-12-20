// The web app's production and money pages (steps 3 and 4): rows worked out here, so the screens
// only draw. Meters as numbers, money in paise. Entry stays on the phone screens: these pages read.
import { addDays, monthDays, monthKey } from './dates.js';
import { meterValue, sortByName, workerPay, advanceBalance, periodRange } from './salary.js';
import { loomMeters, usualMeters, STOP_WORDS, sheetState } from './today.js';
import { powerUnits, dayMeters } from './pnl.js';
import { beamStatus, beamName, passingPay } from './beams.js';
import { beamLeft } from './forecast.js';
import { toPaise } from './ledger.js';

const r2 = (n) => Math.round(n * 100) / 100;
const words = (q) => String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
const hasAll = (text, ws) => ws.every((w) => text.includes(w));

// The dates of a month up to today.
export const monthDates = (month, today) => monthDays(month).filter((d) => d <= today);

// ---- Production grid: every loom by day for a month ----
// rows: [{ id, name, cells: [{ date, m, stop, low }], total, ran, avg, best }], dayTotals, total.
// low: under half the loom's usual day.
export function loomGrid({ days, machineList, month, today }) {
  const dates = monthDates(month, today);
  const list = sortByName((machineList || []).filter((m) => m.active !== false));
  const dayTotals = dates.map(() => 0);
  const rows = list.map((mc) => {
    let total = 0;
    let ran = 0;
    let best = 0;
    const cells = dates.map((date, i) => {
      const day = days[date];
      const m = loomMeters(day, mc.id);
      const stop = m > 0 ? null : ((day && day.stops) || {})[mc.id] || null;
      const usual = m > 0 ? usualMeters(days, mc.id, date) : 0;
      total += m;
      dayTotals[i] += m;
      if (m > 0) ran += 1;
      if (m > best) best = m;
      return { date, m, stop, low: m > 0 && usual > 0 && m < usual / 2 };
    });
    return { id: mc.id, name: mc.name, cells, total: r2(total), ran, avg: ran ? Math.round(total / ran) : 0, best };
  });
  const total = r2(dayTotals.reduce((a, b) => a + b, 0));
  return { dates, rows, dayTotals: dayTotals.map(r2), total };
}

// ---- The same month by worker: loom workers' meters a day, staff's attendance ----
// weavers: [{ id, name, cells: [{ date, m }], total, days }]; staff: [{ id, name, kind, cells: [{ date, mark }], present, half, absent }].
export function workerGrid({ days, workerList, month, today }) {
  const dates = monthDates(month, today);
  const weavers = [];
  const staff = [];
  for (const w of sortByName(workerList || [])) {
    if (w.kind === 'monthly' || w.kind === 'daily') {
      let present = 0;
      let half = 0;
      let absent = 0;
      const cells = dates.map((date) => {
        const mark = (((days[date] || {}).attendance || {})[w.id]) || '';
        if (mark === 'P') present += 1;
        else if (mark === 'H') half += 1;
        else if (mark === 'A') absent += 1;
        return { date, mark };
      });
      if (w.active !== false || present || half || absent) staff.push({ id: w.id, name: w.name, kind: w.kind, cells, present, half, absent });
      continue;
    }
    let total = 0;
    let worked = 0;
    const cells = dates.map((date) => {
      let m = 0;
      for (const cellsOfLoom of Object.values(((days[date] || {}).meters) || {})) m += meterValue((cellsOfLoom || {})[w.id]);
      m = r2(m);
      total += m;
      if (m > 0) worked += 1;
      return { date, m };
    });
    if (w.active !== false || total) weavers.push({ id: w.id, name: w.name, cells, total: r2(total), days: worked });
  }
  return { dates, weavers, staff };
}

// ---- Electricity: units a day from the morning readings, against the meters woven ----
// rows: [{ date, reading, units, how, meters, per100 }] (per100: units for 100 meters woven).
// With the machine list, per100 is only worked out for days whose sheet is complete (meters come 3
// days late: a day not typed yet would make it look huge), and the month's per100 from those days.
export function powerMonth({ days, machineList = null, month, today }) {
  const dates = monthDates(month, today);
  if (!dates.length) return { rows: [], units: 0, meters: 0, per100: null, readings: 0, estimated: 0 };
  const pu = powerUnits(days, dates[0], dates[dates.length - 1]);
  let units = 0;
  let meters = 0;
  let readings = 0;
  let estimated = 0;
  let doneUnits = 0;
  let doneMeters = 0;
  const rows = dates.map((date) => {
    const day = days[date] || {};
    const p = pu[date] || { units: 0, how: 'none' };
    const m = dayMeters(day);
    units += p.units;
    meters += m;
    if (typeof day.reading === 'number') readings += 1;
    if (p.how === 'estimate') estimated += 1;
    const typed = !machineList || sheetState(days, machineList, date, today).state === 'complete';
    if (typed && m > 0) {
      doneUnits += p.units;
      doneMeters += m;
    }
    return { date, reading: typeof day.reading === 'number' ? day.reading : null, units: p.units, how: p.how, meters: m, per100: typed && m > 0 && p.units ? r2((p.units * 100) / m) : null };
  });
  return { rows, units: r2(units), meters: r2(meters), per100: doneMeters > 0 ? r2((doneUnits * 100) / doneMeters) : null, readings, estimated };
}

// ---- Beams: every beam passed, with its state ----
// state: 'all' | 'running' | 'beran'; month: '' or a month key (passed that month).
export function beamTable({ beams, days, today, workerList, machineList, state = 'running', machine = '', month = '', q = '' }) {
  const ws = words(q);
  const names = Object.fromEntries((workerList || []).map((w) => [w.id, w.name]));
  const looms = Object.fromEntries((machineList || []).map((m) => [m.id, m.name]));
  // Only the newest beam on each loom and slot can be running; an older one left unmarked was replaced.
  const newest = {};
  for (const b of beams || []) {
    const k = b.machineId + '|' + b.slot;
    if (!newest[k] || b.date > newest[k].date || (b.date === newest[k].date && (b.at || 0) > (newest[k].at || 0))) newest[k] = b;
  }
  return (beams || [])
    .filter((b) => b && !b.deleted)
    .map((b) => {
      const st = beamStatus(b, days, today);
      const replaced = st.state === 'running' && newest[b.machineId + '|' + b.slot] !== b;
      const running = st.state === 'running' && !replaced;
      const f = running ? beamLeft({ beam: b, days, today }) : null;
      const length = Math.round(Number(b.meters) || 0);
      return {
        id: b.id,
        date: b.date,
        machineId: b.machineId,
        loom: looms[b.machineId] || b.machineName || '',
        slot: beamName(b.slot),
        quality: b.qualityName || '',
        ends: b.ends || null,
        beamNo: b.beamNo || '',
        colour: b.colour || '',
        length,
        woven: Math.round(st.meters || 0),
        pct: length ? Math.min(100, Math.round(((st.meters || 0) * 100) / length)) : null,
        passer: names[b.passerId] || b.passerName || '',
        pasrami: b.how === 'pasrami',
        remark: b.remark || '',
        running,
        beranOn: st.state === 'finished' ? st.on : '',
        days: Math.max(0, Math.round((Date.parse(st.state === 'finished' ? st.on : today) - Date.parse(b.date)) / 86400000)),
        left: f ? f.left : null,
        daysLeft: f ? f.daysLeft : null,
        finish: f ? f.finish : '',
        level: f ? f.level : st.state === 'finished' ? 'done' : 'replaced',
      };
    })
    .filter((r) => (state === 'running' ? r.running : state === 'beran' ? !!r.beranOn : true))
    .filter((r) => !machine || r.machineId === machine)
    .filter((r) => !month || monthKey(r.date) === month || (r.beranOn && monthKey(r.beranOn) === month))
    .filter((r) => !ws.length || hasAll((r.loom + ' ' + r.quality + ' ' + r.beamNo + ' ' + r.passer + ' ' + r.colour).toLowerCase(), ws))
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.loom.localeCompare(b.loom, 'en', { numeric: true })));
}

// ---- Salary: every worker's pay for a half month (as Salary pay works it out), with what was paid ----
// rows: [{ id, name, kind, meters, incMeters, earned, base, absentCut, present, half, absent, upad,
// paid: { net, cut, mode, on } | null, toPay, missing, lines }]
export function payTable({ workerList, workerPay: info = {}, days, machines, designs, period, pays = [], advances = [], beams = [], beamRates = [] }) {
  const rows = [];
  for (const w of sortByName(workerList || [])) {
    const i = info[w.id] || {};
    const beamPay = w.kind === 'beam' && period.endsWith('-2') ? passingPay(beams, beamRates, w.id, period.slice(0, 7)) : null;
    const c = workerPay({ worker: w, amount: i.amount || 0, days, machines, designs, period, beamPay });
    const p = pays.find((x) => x.period === period && x.workerId === w.id) || null;
    const upad = advanceBalance(advances, pays, w.id);
    if (w.active === false && !p && !(c.gross > 0)) continue;
    const earned = p ? p.gross : c.gross;
    const cut = p ? p.advanceCut || 0 : Math.max(0, Math.min(c.gross, upad));
    rows.push({
      id: w.id,
      name: w.name,
      kind: w.kind,
      meters: c.meters,
      incMeters: c.incMeters,
      meterPay: c.meterPay,
      incPay: c.incPay,
      base: c.base,
      absentCut: c.absentCut,
      present: c.present,
      half: c.half,
      absent: c.absent,
      beams: c.beams || 0,
      earned,
      upad,
      cut,
      paid: p ? { net: p.net, cut: p.advanceCut || 0, mode: p.mode, on: p.paidOn || '' } : null,
      toPay: p ? 0 : Math.max(0, c.gross - cut),
      missing: c.missing.length,
      lines: c.lines,
    });
  }
  return rows;
}

// One worker's pay lines added up by loom: [{ machineId, meters, pay, days }].
export function payByLoom(lines) {
  const map = new Map();
  for (const l of lines || []) {
    const r = map.get(l.machineId) || { machineId: l.machineId, meters: 0, pay: 0, dates: new Set() };
    r.meters += l.meters;
    r.pay += l.pay;
    r.dates.add(l.date);
    map.set(l.machineId, r);
  }
  return [...map.values()].map((r) => ({ machineId: r.machineId, meters: r2(r.meters), pay: r.pay, days: r.dates.size })).sort((a, b) => b.meters - a.meters);
}

// The upad (advances) given in a period: [{ id, date, workerId, amount (paise), note }] newest first.
export function upadIn(advances, from, to) {
  return (advances || [])
    .filter((a) => a && !a.deleted && a.date >= from && a.date <= to)
    .map((a) => ({ id: a.id, date: a.date, workerId: a.workerId, amount: toPaise(a.amount), note: a.note || '' }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export const halfOf = (period) => periodRange(period);

// ---- Cash book: the money in and out by category for the rows shown ----
// rows: ledgerList rows ([{ entry, balance }]); returns { in: [{ category, total, count }], out: [...] }.
export function cashByCategory(rows) {
  const cats = { in: new Map(), out: new Map() };
  for (const { entry: e } of rows || []) {
    const m = cats[e.type === 'in' ? 'in' : 'out'];
    const c = m.get(e.category) || { category: e.category || 'Other', total: 0, count: 0 };
    c.total += toPaise(e.amount);
    c.count += 1;
    m.set(e.category, c);
  }
  const list = (m) => [...m.values()].sort((a, b) => b.total - a.total);
  return { in: list(cats.in), out: list(cats.out) };
}

// Search inside ledger rows (note, category, amount, who).
export function findCash(rows, q) {
  const ws = words(q);
  if (!ws.length) return rows;
  return rows.filter(({ entry: e }) => hasAll([e.category, e.note, e.by, String(e.amount)].join(' ').toLowerCase(), ws));
}

// ---- Bank: every account of the business groups with its latest statement balance ----
// groups: [{ group, accounts }] (useBank); rows: [{ group, id, name, bank, last4, kind, bal, date, stale }].
export function bankAccounts(groups, today) {
  const rows = [];
  for (const g of groups || []) {
    for (const [id, a] of Object.entries(g.accounts || {})) {
      if (!a || a.deleted) continue;
      const date = (a.last && a.last.date) || '';
      rows.push({
        group: g.group,
        id,
        name: a.name || 'Account',
        bank: a.bank || '',
        last4: a.last4 || '',
        kind: a.kind || 'bank',
        bal: a.last && a.last.bal != null ? a.last.bal : null,
        date,
        stale: date ? Math.max(0, Math.round((Date.parse(today) - Date.parse(date)) / 86400000)) : null,
      });
    }
  }
  const order = { bank: 0, od: 1, card: 2 };
  return rows.sort((a, b) => (a.group !== b.group ? (a.group < b.group ? -1 : 1) : order[a.kind] - order[b.kind] || a.name.localeCompare(b.name)));
}

// A month of one account's statement rows with the money in and out, newest first, with search.
export function bankRows(rows, q) {
  const ws = words(q);
  return (rows || [])
    .filter((r) => !ws.length || hasAll([r.text, r.party, r.cat, String(Math.round((r.dr || r.cr || 0) / 100))].join(' ').toLowerCase(), ws))
    .slice()
    .reverse();
}

export { STOP_WORDS, addDays };
