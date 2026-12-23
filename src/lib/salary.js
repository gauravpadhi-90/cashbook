// Salary maths for the jacquard unit. Money is kept in paise while calculating.
// Pay periods are half months: "YYYY-MM-1" is the 1st to the 15th, "YYYY-MM-2" the 16th to the month's end.
import { powerUnits } from './pnl.js';
import { addDays, lastDayOfMonth, monthDays, shortDate } from './dates.js';
import { toPaise } from './ledger.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n) => (n < 10 ? '0' : '') + n;

export const KINDS = {
  meter: 'Per meter',
  monthly: 'Fixed monthly',
  daily: 'Daily wage',
  beam: 'Per beam (pessing)',
};

export function periodOf(ymd) {
  return ymd.slice(0, 7) + (Number(ymd.slice(8, 10)) <= 15 ? '-1' : '-2');
}

export function periodRange(key) {
  const month = key.slice(0, 7);
  return key.endsWith('-1') ? { from: month + '-01', to: month + '-15' } : { from: month + '-16', to: lastDayOfMonth(month) };
}

export function shiftPeriod(key, n) {
  const y = Number(key.slice(0, 4));
  const m = Number(key.slice(5, 7));
  const half = Number(key.slice(8));
  let i = (y * 12 + (m - 1)) * 2 + (half - 1) + n;
  const h = (i % 2) + 1;
  i = Math.floor(i / 2);
  return Math.floor(i / 12) + '-' + pad((i % 12) + 1) + '-' + h;
}

// "1–15 Dec 2026"
export function periodLabel(key) {
  const r = periodRange(key);
  const m = Number(key.slice(5, 7));
  return Number(r.from.slice(8)) + '–' + Number(r.to.slice(8)) + ' ' + MONTHS[m - 1] + ' ' + key.slice(0, 4);
}

export function datesIn(from, to) {
  const out = [];
  let month = from.slice(0, 7);
  while (month <= to.slice(0, 7)) {
    for (const d of monthDays(month)) if (d >= from && d <= to) out.push(d);
    const y = Number(month.slice(0, 4));
    const mm = Number(month.slice(5, 7));
    month = mm === 12 ? y + 1 + '-01' : y + '-' + pad(mm + 1);
  }
  return out;
}

// The design running on a machine on a date: the latest change on or before that date.
export function designOn(machine, date) {
  let found = null;
  for (const d of (machine && machine.designs) || []) {
    if (d.from <= date && (!found || d.from >= found.from)) found = d;
  }
  return found ? found.designId : null;
}

// Rate in rupees per meter, or null when the machine had no design (or the design has no rate).
export function rateOn(machines, designs, machineId, date) {
  const id = designOn(machines[machineId], date);
  const d = id && designs[id];
  return d && typeof d.rate === 'number' ? d.rate : null;
}

const pay = (meters, rate) => Math.round(Number(meters) * Number(rate) * 100);
const r2 = (n) => Math.round(n * 100) / 100;

// What putting a design on a loom from a date changes, before it is saved: the design it replaces,
// and the meters already typed on that loom from that date (until a later change takes over) with
// their pay at the old and the new rate (paise; without rates, when this login doesn't see pay).
export function designChange({ days, machine, designs = {}, designId, from, today }) {
  const after = { ...machine, designs: ((machine && machine.designs) || []).filter((d) => d.from !== from).concat({ from, designId }) };
  const newRate = designs[designId] && typeof designs[designId].rate === 'number' ? designs[designId].rate : null;
  const out = { oldId: designOn(machine, from), meters: 0, oldPay: 0, newPay: 0, until: '', newRate, oldRates: [] };
  if (!machine || !from || from > today) return out;
  for (const date of datesIn(from, today)) {
    if (designOn(after, date) !== designId) {
      out.until = out.until || date;
      continue;
    }
    const day = (days || {})[date];
    if (!day) continue;
    let m = 0;
    for (const v of Object.values((day.meters || {})[machine.id] || {})) m += meterValue(v);
    for (const inc of Object.values(day.incentive || {})) if (inc && inc.machineId === machine.id) m += meterValue(inc.meters);
    if (!m) continue;
    const oldId = designOn(machine, date);
    const oldRate = oldId && designs[oldId] && typeof designs[oldId].rate === 'number' ? designs[oldId].rate : null;
    if (oldRate != null && !out.oldRates.includes(oldRate)) out.oldRates.push(oldRate);
    out.meters += m;
    if (oldRate != null) out.oldPay += pay(m, oldRate);
    if (newRate != null) out.newPay += pay(m, newRate);
  }
  out.meters = r2(out.meters);
  return out;
}

// Meters as written in the folding book: 18, 18.5, or 18+6 when a taka was cut during the shift.
// Saved as a number, or as the text "18+6"; this gives the meters to count (24).
export function meterValue(v) {
  if (typeof v === 'number') return isFinite(v) && v > 0 ? r2(v) : 0;
  if (typeof v !== 'string' || !v) return 0;
  let sum = 0;
  for (const part of v.split('+')) {
    const n = Number(part);
    if (part !== '' && isFinite(n) && n > 0) sum += n;
  }
  return r2(sum);
}

// What was typed on the pad, ready to save: null (empty box), a number, or "18+6".
export function parseMeters(text) {
  const s = String(text == null ? '' : text).replace(/\s+/g, '').replace(/[+.]+$/, '');
  if (!s) return { ok: true, value: null, total: 0 };
  if (!/^\d+(\.\d{1,2})?(\+\d+(\.\d{1,2})?)*$/.test(s)) return { ok: false };
  const parts = s.split('+').map(Number).filter((n) => n > 0).map((n) => String(r2(n)));
  if (!parts.length) return { ok: true, value: null, total: 0 };
  const value = parts.length === 1 ? Number(parts[0]) : parts.join('+');
  return { ok: true, value, total: meterValue(value) };
}

// How a saved box shows on the sheet: "24", "18+6", or "".
export function meterText(v) {
  if (typeof v === 'number') return v > 0 ? String(r2(v)) : '';
  return typeof v === 'string' ? v : '';
}

const num = meterValue;

// One worker's pay for a period.
// worker: { id, kind }, amount: monthly salary or daily wage in rupees (fixed-pay staff)
// days: { date: { meters: { machineId: { workerId: m } }, incentive: { workerId: { machineId, meters, reason } }, attendance: { workerId: 'P'|'H'|'A' } } }
// beamPay (a per-beam passing worker): his month's beams at their charges (lib/beams.js passingPay),
// given for the second half of the month only: he is paid once a month.
export function workerPay({ worker, amount = 0, days, machines, designs, period, cutAbsent = true, beamPay = null }) {
  const { from, to } = periodRange(period);
  const r = {
    meters: 0,
    meterPay: 0,
    incMeters: 0,
    incPay: 0,
    lines: [],
    missing: [],
    present: 0,
    half: 0,
    absent: 0,
    base: 0,
    absentCut: 0,
    gross: 0,
  };
  for (const date of datesIn(from, to)) {
    const day = days[date];
    if (!day) continue;
    if (worker.kind === 'meter') {
      for (const [machineId, cells] of Object.entries(day.meters || {})) {
        const m = num((cells || {})[worker.id]);
        if (!m) continue;
        const rate = rateOn(machines, designs, machineId, date);
        r.meters += m;
        if (rate === null) r.missing.push({ date, machineId, meters: m });
        else {
          const p = pay(m, rate);
          r.meterPay += p;
          r.lines.push({ date, machineId, meters: m, rate, pay: p });
        }
      }
      const inc = (day.incentive || {})[worker.id];
      if (inc && num(inc.meters)) {
        const m = num(inc.meters);
        const rate = rateOn(machines, designs, inc.machineId, date);
        r.incMeters += m;
        if (rate === null) r.missing.push({ date, machineId: inc.machineId, meters: m, incentive: true });
        else {
          const p = pay(m, rate);
          r.incPay += p;
          r.lines.push({ date, machineId: inc.machineId, meters: m, rate, pay: p, incentive: true, reason: inc.reason || '' });
        }
      }
    } else {
      const a = (day.attendance || {})[worker.id];
      if (a === 'P') r.present += 1;
      else if (a === 'H') r.half += 1;
      else if (a === 'A') r.absent += 1;
    }
  }
  r.meters = Math.round(r.meters * 100) / 100;
  r.incMeters = Math.round(r.incMeters * 100) / 100;
  if (worker.kind === 'beam') {
    r.monthly = true;
    r.beams = beamPay ? beamPay.count : 0;
    r.beamPay = beamPay ? beamPay.amount : 0;
    r.beamLines = beamPay ? beamPay.lines : [];
    r.beamMissing = beamPay ? beamPay.missing : [];
    r.gross = r.beamPay;
  } else if (worker.kind === 'meter') {
    r.gross = r.meterPay + r.incPay;
  } else if (worker.kind === 'daily') {
    r.base = Math.round(toPaise(amount) * (r.present + r.half / 2));
    r.gross = r.base;
  } else {
    r.base = Math.round(toPaise(amount) / 2);
    const absentDays = r.absent + r.half / 2;
    r.absentCut = cutAbsent ? Math.min(r.base, Math.round((toPaise(amount) / 30) * absentDays)) : 0;
    r.gross = r.base - r.absentCut;
  }
  return r;
}

// Advance (upad) still to be recovered from a worker: all advances minus what pays have cut.
export function advanceBalance(advances, pays, workerId) {
  let given = 0;
  let cut = 0;
  for (const a of advances) if (a.workerId === workerId && !a.deleted) given += toPaise(a.amount);
  for (const p of pays) if (p.workerId === workerId) cut += p.advanceCut || 0;
  return given - cut;
}

// Meters per machine for each date of a month, without incentive meters (the factory's production).
export function productionMonth(days, monthKeyStr, today, machineIds) {
  const dates = monthDays(monthKeyStr).filter((d) => d <= today);
  const totals = {};
  let grand = 0;
  const rows = dates.map((date) => {
    const per = {};
    let total = 0;
    const meters = (days[date] && days[date].meters) || {};
    for (const id of machineIds) {
      let m = 0;
      for (const v of Object.values(meters[id] || {})) m += num(v);
      m = Math.round(m * 100) / 100;
      per[id] = m;
      total += m;
      totals[id] = Math.round(((totals[id] || 0) + m) * 100) / 100;
    }
    total = Math.round(total * 100) / 100;
    grand += total;
    return { date, per, total };
  });
  return { rows, totals, grand: Math.round(grand * 100) / 100 };
}

// One machine's month, laid out like the folding book: workers across, dates down.
export function machineMonth(days, machineId, monthKeyStr, today) {
  const dates = monthDays(monthKeyStr).filter((d) => d <= today);
  const workers = [];
  const totals = {};
  let grand = 0;
  const rows = dates.map((date) => {
    const cells = ((days[date] && days[date].meters) || {})[machineId] || {};
    let total = 0;
    const out = {};
    for (const [w, v] of Object.entries(cells)) {
      const m = num(v);
      if (!m) continue;
      if (!workers.includes(w)) workers.push(w);
      out[w] = m;
      total += m;
      totals[w] = Math.round(((totals[w] || 0) + m) * 100) / 100;
    }
    total = Math.round(total * 100) / 100;
    grand += total;
    return { date, cells: out, total };
  });
  return { workers, rows, totals, grand: Math.round(grand * 100) / 100 };
}

// ---- The sheet: one page per machine, like the folding register ----

// The columns of one machine's page for a month: the workers who ran it this month, and the regular
// workers carried over from before (3 or more days on it in the 31 days before the month, or else
// whoever ran it last). Ordered by the first day each one ran it, so the regular workers come first
// and badli after. incentive: workers with incentive meters for this machine this month.
export function sheetColumns(days, machineId, monthKeyStr, names = {}) {
  const from = monthKeyStr + '-01';
  const to = lastDayOfMonth(monthKeyStr);
  const winFrom = addDays(from, -31);
  const first = {};
  const before = {};
  const inMonth = new Set();
  const incFirst = {};
  const incReason = {};
  let lastBefore = null;
  for (const date of Object.keys(days).filter((d) => d >= winFrom && d <= to).sort()) {
    const day = days[date] || {};
    const ran = [];
    for (const [w, v] of Object.entries((day.meters || {})[machineId] || {})) {
      if (!num(v)) continue;
      ran.push(w);
      if (!(w in first)) first[w] = date;
      if (date < from) before[w] = (before[w] || 0) + 1;
      else inMonth.add(w);
    }
    if (date < from && ran.length) lastBefore = ran;
    if (date >= from) {
      for (const [w, inc] of Object.entries(day.incentive || {})) {
        if (!inc || inc.machineId !== machineId || !num(inc.meters)) continue;
        if (!(w in incFirst)) incFirst[w] = date;
        incReason[w] = inc.reason || '';
      }
    }
  }
  let regular = Object.keys(before).filter((w) => before[w] >= 3);
  if (!regular.length && lastBefore) regular = lastBefore;
  const byFirst = (dates) => (a, b) => {
    if (dates[a] !== dates[b]) return dates[a] < dates[b] ? -1 : 1;
    return String(names[a] || a).localeCompare(String(names[b] || b), 'en', { numeric: true });
  };
  const workers = [...new Set([...regular, ...inMonth])].sort(byFirst(first));
  const incentive = Object.keys(incFirst).sort(byFirst(incFirst)).map((id) => ({ id, reason: incReason[id] }));
  return { workers, incentive };
}

// Each column's meters for 1–15 (h1, inc1) and for the 16th to the month's end (h2, inc2).
export function sheetTotals(days, machineId, monthKeyStr) {
  const t = { h1: {}, h2: {}, inc1: {}, inc2: {} };
  const add = (o, k, v) => {
    if (v) o[k] = r2((o[k] || 0) + v);
  };
  for (const date of monthDays(monthKeyStr)) {
    const day = days[date];
    if (!day) continue;
    const h = Number(date.slice(8)) <= 15 ? 1 : 2;
    for (const [w, v] of Object.entries((day.meters || {})[machineId] || {})) add(t['h' + h], w, num(v));
    for (const [w, inc] of Object.entries(day.incentive || {})) {
      if (inc && inc.machineId === machineId) add(t['inc' + h], w, num(inc.meters));
    }
  }
  return t;
}

// Staff attendance counts for 1–15 (h1) and the 16th to the month's end (h2): { workerId: { P, H, A } }
export function attendanceTotals(days, monthKeyStr) {
  const t = { h1: {}, h2: {} };
  for (const date of monthDays(monthKeyStr)) {
    const day = days[date];
    if (!day) continue;
    const h = Number(date.slice(8)) <= 15 ? 'h1' : 'h2';
    for (const [w, a] of Object.entries(day.attendance || {})) {
      if (a !== 'P' && a !== 'H' && a !== 'A') continue;
      t[h][w] = t[h][w] || { P: 0, H: 0, A: 0 };
      t[h][w][a] += 1;
    }
  }
  return t;
}

// Days present, counting a half day as ½: "12½"
export function presentText(c) {
  const P = (c && c.P) || 0;
  const H = (c && c.H) || 0;
  const whole = P + Math.floor(H / 2);
  const half = H % 2 === 1;
  if (!whole && !half) return '';
  return (whole ? String(whole) : '') + (half ? '½' : '');
}

// Where the Design column shows a name on a machine's page: the 1st of the month and each date the
// design changes. { date: { designId, set } }, set = a change was made on exactly that date.
export function designMarks(machine, monthKeyStr) {
  const out = {};
  let prev;
  for (const date of monthDays(monthKeyStr)) {
    const id = designOn(machine, date);
    const set = ((machine && machine.designs) || []).some((d) => d.from === date);
    if (date.endsWith('-01') || id !== prev || set) out[date] = { designId: id, set };
    prev = id;
  }
  return out;
}

// Which workers ran which machine on the closest earlier day that has entries (to prefill a new day).
export function lastAssignments(days, date) {
  const earlier = Object.keys(days).filter((d) => d < date).sort();
  for (let i = earlier.length - 1; i >= 0; i--) {
    const meters = days[earlier[i]].meters || {};
    const out = {};
    let any = false;
    for (const [machineId, cells] of Object.entries(meters)) {
      const ws = Object.keys(cells || {});
      if (ws.length) {
        out[machineId] = ws;
        any = true;
      }
    }
    if (any) return out;
  }
  return {};
}

// What changed in a day sheet, for the history: ["M1 · Shanker 12 → 13", ...]
export function dayChanges(before, after, names) {
  const n = (id) => (names[id] || '?');
  const out = [];
  const b = (before && before.meters) || {};
  const a = (after && after.meters) || {};
  for (const m of new Set([...Object.keys(b), ...Object.keys(a)])) {
    for (const w of new Set([...Object.keys(b[m] || {}), ...Object.keys(a[m] || {})])) {
      const x = (b[m] || {})[w];
      const y = (a[m] || {})[w];
      if (x !== y) out.push(n(m) + ' · ' + n(w) + ' ' + (x === undefined ? '–' : x) + ' → ' + (y === undefined ? '–' : y));
    }
  }
  const bi = (before && before.incentive) || {};
  const ai = (after && after.incentive) || {};
  for (const w of new Set([...Object.keys(bi), ...Object.keys(ai)])) {
    const x = bi[w] ? bi[w].meters : undefined;
    const y = ai[w] ? ai[w].meters : undefined;
    if (x !== y || (bi[w] && ai[w] && (bi[w].machineId !== ai[w].machineId || bi[w].reason !== ai[w].reason))) {
      out.push('incentive · ' + n(w) + ' ' + (x === undefined ? '–' : x) + ' → ' + (y === undefined ? '–' : y));
    }
  }
  const ba = (before && before.attendance) || {};
  const aa = (after && after.attendance) || {};
  for (const w of new Set([...Object.keys(ba), ...Object.keys(aa)])) {
    if (ba[w] !== aa[w]) out.push('attendance · ' + n(w) + ' ' + (ba[w] || '–') + ' → ' + (aa[w] || '–'));
  }
  const br = before && typeof before.reading === 'number' ? before.reading : undefined;
  const ar = after && typeof after.reading === 'number' ? after.reading : undefined;
  if (br !== ar) out.push('DGVCL reading ' + (br === undefined ? '–' : br) + ' → ' + (ar === undefined ? '–' : ar));
  return out;
}

// The meter used each day on the reading page: the units of that day (9 AM to 9 AM), shared out
// by the hour between the readings around it (22 Dec 2026). { date: units } for days the readings
// cover; a lower next reading gives a negative number.
export function readingUse(days, monthKeyStr) {
  const out = {};
  const ds = monthDays(monthKeyStr);
  const pu = powerUnits(days, ds[0], ds[ds.length - 1]);
  for (const date of ds) {
    const p = pu[date];
    if (p && p.how === 'reading') out[date] = p.units;
    else if (p && p.how === 'down') {
      const a = days[date] && days[date].reading;
      const next = days[addDays(date, 1)];
      const b = next && next.reading;
      if (typeof a === 'number' && typeof b === 'number') out[date] = r2(b - a);
    }
  }
  return out;
}

export function sortByName(list) {
  return list.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true }));
}

export function dayTitle(ymd) {
  return shortDate(ymd);
}

// ---- Pay details as a table (Pay tab › Details) ----

// A worker's meter lines by date, then machine (by name, 2 before 10), plain meters before incentive,
// with the totals. names: { machineId: name }. pay is in paise.
export function payRows(lines, names) {
  const nm = (id) => String((names && names[id]) || '?');
  const rows = (lines || [])
    .map((l) => ({ ...l, machine: nm(l.machineId) }))
    .sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      const unknown = (a.machine === '?') - (b.machine === '?'); // a machine no longer there goes last
      return unknown || a.machine.localeCompare(b.machine, 'en', { numeric: true }) || (a.incentive ? 1 : 0) - (b.incentive ? 1 : 0);
    });
  const meters = Math.round(rows.reduce((t, r) => t + (Number(r.meters) || 0), 0) * 100) / 100;
  const pay = rows.reduce((t, r) => t + (Number(r.pay) || 0), 0);
  return { rows, meters, pay };
}

// A passing worker's beams by date, then machine, then beam, with the total of the charges known.
export function beamPayRows(lines) {
  const rows = [...(lines || [])].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return String(a.machineName || '').localeCompare(String(b.machineName || ''), 'en', { numeric: true }) || (a.slot || 0) - (b.slot || 0);
  });
  const charge = rows.reduce((t, r) => t + (r.charge == null ? 0 : Number(r.charge) || 0), 0);
  return { rows, charge, unknown: rows.filter((r) => r.charge == null).length };
}

// ---- Job cards (what a worker sees with his PIN) ----

// One day of a worker's job card, or null when he has nothing that day. Only what he wove, as
// totals: meters per machine (a box typed 18+6 shows as 24), and attendance for fixed-pay staff.
// Incentive meters are left off the card. Firebase stores no list inside a list, so each machine
// is a small map: { m: [{ n: machine name, v: meters }], att: 'P'|'H'|'A'|null }
export function cardDay(day, workerId, machineNames) {
  const m = [];
  for (const [machineId, cells] of Object.entries((day && day.meters) || {})) {
    const v = num((cells || {})[workerId]);
    if (v) m.push({ n: machineNames[machineId] || '?', v });
  }
  m.sort((a, b) => String(a.n).localeCompare(String(b.n), 'en', { numeric: true }));
  const att = ((day && day.attendance) || {})[workerId] || null;
  if (!m.length && !att) return null;
  return { m, att };
}

// A job card day's machine lines and incentive, read the same way whatever shape they were saved in.
export function cardLines(c) {
  const m = ((c && c.m) || []).map((x) => (Array.isArray(x) ? { n: x[0], v: x[1], t: x[2] } : x));
  const i = c && c.inc;
  const inc = !i ? null : Array.isArray(i) ? { n: i[0], v: i[1], r: i[2] || '' } : i;
  return { m, inc };
}

export function workersInDay(day) {
  const ids = new Set();
  for (const cells of Object.values((day && day.meters) || {})) for (const w of Object.keys(cells || {})) ids.add(w);
  for (const w of Object.keys((day && day.incentive) || {})) ids.add(w);
  for (const w of Object.keys((day && day.attendance) || {})) ids.add(w);
  return ids;
}

// The whole job card, rebuilt from every day (used when a PIN changes).
export function buildCardDays(days, workerId, machineNames) {
  const out = {};
  for (const [date, day] of Object.entries(days)) {
    const c = cardDay(day, workerId, machineNames);
    if (c) out[date] = c;
  }
  return out;
}

// A job card day's totals.
export function cardTotals(cardDays, from, to) {
  let meters = 0;
  let inc = 0;
  let present = 0;
  let half = 0;
  let absent = 0;
  for (const [date, c] of Object.entries(cardDays || {})) {
    if (date < from || date > to) continue;
    const lines = cardLines(c);
    for (const x of lines.m) meters += Number(x.v) || 0;
    if (lines.inc) inc += Number(lines.inc.v) || 0;
    if (c.att === 'P') present += 1;
    else if (c.att === 'H') half += 1;
    else if (c.att === 'A') absent += 1;
  }
  return { meters: Math.round(meters * 100) / 100, inc: Math.round(inc * 100) / 100, present, half, absent };
}

// A job card's 15 days laid out as a grid: dates down (up to today), his machines across, a total
// for each day and each machine. Production only: incentive meters are not on the card.
export function cardGrid(cardDays, from, to, today) {
  const dates = datesIn(from, to < today ? to : today);
  const cols = new Set();
  const rows = dates.map((date) => {
    const per = {};
    let total = 0;
    for (const x of cardLines((cardDays || {})[date]).m) {
      const v = Number(x.v) || 0;
      if (!v) continue;
      cols.add(x.n);
      per[x.n] = r2((per[x.n] || 0) + v);
      total += v;
    }
    return { date, per, total: r2(total), att: ((cardDays || {})[date] || {}).att || null };
  });
  const machines = [...cols].sort((a, b) => String(a).localeCompare(String(b), 'en', { numeric: true }));
  const totals = {};
  let grand = 0;
  for (const r of rows) {
    for (const [n, v] of Object.entries(r.per)) totals[n] = r2((totals[n] || 0) + v);
    grand += r.total;
  }
  return { machines, rows, totals, grand: r2(grand) };
}

// ---- Office views on the job card page (master PIN only), built from every worker's card ----
// Production only, like the cards: no incentive, and a box typed 18+6 counts as 24.

const byNum = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true });
const isMonth = (key) => /^\d{4}-\d{2}$/.test(key);

// The office period: 15 days like pay ('2026-12-1', '2026-12-2') or a whole month ('2026-12').
export function officeRange(key) {
  if (isMonth(key)) return { from: key + '-01', to: lastDayOfMonth(key), halves: [key + '-1', key + '-2'] };
  const r = periodRange(key);
  return { from: r.from, to: r.to, halves: [key] };
}

export function shiftOffice(key, n) {
  if (!isMonth(key)) return shiftPeriod(key, n);
  let i = Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1 + n;
  return Math.floor(i / 12) + '-' + pad((i % 12) + 1);
}

// short: for the menu bar, 15 days without the year ("1–15 Dec").
export function officeLabel(key, short = false) {
  if (isMonth(key)) return MONTHS[Number(key.slice(5, 7)) - 1] + ' ' + key.slice(0, 4);
  return short ? periodLabel(key).replace(/ \d{4}$/, '') : periodLabel(key);
}

// Every worker's card put together: { [date]: { [machine name]: { [cardId]: meters } } }
export function officeDays(cards) {
  const out = {};
  for (const [cardId, c] of Object.entries(cards || {})) {
    for (const [date, day] of Object.entries((c && c.days) || {})) {
      for (const x of cardLines(day).m) {
        const v = Number(x.v) || 0;
        if (!v) continue;
        const d = (out[date] = out[date] || {});
        const cell = (d[x.n] = d[x.n] || {});
        cell[cardId] = r2((cell[cardId] || 0) + v);
      }
    }
  }
  return out;
}

// Every machine name seen on the cards or in a group, in order.
export function officeMachines(od, groups = []) {
  const names = new Set();
  for (const day of Object.values(od || {})) for (const n of Object.keys(day)) names.add(n);
  for (const g of groups) for (const n of g.machines || []) names.add(n);
  return [...names].sort(byNum);
}

function addUp(rows) {
  const totals = {};
  let grand = 0;
  for (const r of rows) {
    for (const [k, v] of Object.entries(r.per)) totals[k] = r2((totals[k] || 0) + v);
    grand += r.total;
  }
  return { totals, grand: r2(grand) };
}

// One machine: dates down (up to today), the workers who ran it across (card ids, ordered by name).
export function machineGrid(od, machine, from, to, today, names = {}) {
  const seen = new Set();
  const rows = datesIn(from, to < today ? to : today).map((date) => {
    const per = { ...(((od || {})[date] || {})[machine] || {}) };
    for (const k of Object.keys(per)) seen.add(k);
    return { date, per, total: r2(Object.values(per).reduce((a, b) => a + b, 0)) };
  });
  const cols = [...seen].sort((a, b) => byNum(names[a] || a, names[b] || b));
  return { cols, rows, ...addUp(rows) };
}

// A group of machines: dates down, its machines across, every worker's meters added up.
export function groupGrid(od, machines, from, to, today) {
  const rows = datesIn(from, to < today ? to : today).map((date) => {
    const per = {};
    let total = 0;
    for (const m of machines) {
      const v = r2(Object.values((((od || {})[date] || {})[m]) || {}).reduce((a, b) => a + b, 0));
      if (v) {
        per[m] = v;
        total += v;
      }
    }
    return { date, per, total: r2(total) };
  });
  return { cols: [...machines], rows, ...addUp(rows) };
}

// Every machine group side by side: dates down, each group's meters across.
// The total counts each machine once, even if it sits in two groups.
export function groupsGrid(od, groups, from, to, today) {
  const list = (groups || []).filter((g) => g && g.name);
  const all = [...new Set(list.flatMap((g) => g.machines || []))];
  const sumOf = (day, m) => r2(Object.values((day || {})[m] || {}).reduce((a, b) => a + b, 0));
  const rows = datesIn(from, to < today ? to : today).map((date) => {
    const day = (od || {})[date] || {};
    const per = {};
    for (const g of list) {
      const v = r2((g.machines || []).reduce((a, m) => a + sumOf(day, m), 0));
      if (v) per[g.name] = v;
    }
    return { date, per, total: r2(all.reduce((a, m) => a + sumOf(day, m), 0)) };
  });
  const out = addUp(rows);
  return { cols: list.map((g) => g.name), rows, totals: out.totals, grand: out.grand };
}

// All machines added up for each day, for the daily chart.
export function dailyTotals(od, from, to, today) {
  const rows = datesIn(from, to < today ? to : today).map((date) => {
    let total = 0;
    for (const cell of Object.values((od || {})[date] || {})) for (const v of Object.values(cell)) total += v;
    return { date, total: r2(total) };
  });
  const grand = r2(rows.reduce((a, r) => a + r.total, 0));
  const worked = rows.filter((r) => r.total > 0).length;
  return { rows, grand, max: rows.reduce((a, r) => Math.max(a, r.total), 0), average: worked ? r2(grand / worked) : 0, worked };
}

// The machine groups as the office page needs them: machine names, not ids.
export function officeGroups(machineGroups, machinesById) {
  return (machineGroups || [])
    .filter((g) => g && g.name)
    .map((g) => ({
      name: g.name,
      machines: (g.machineIds || []).map((id) => machinesById[id] && machinesById[id].name).filter(Boolean).sort(byNum),
    }));
}

async function sha256hex(text) {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Where a worker's job card lives: worked out from his PIN, so the PIN itself is never stored there.
// A 4-digit PIN alone is easy to try one by one, so once the job cards are made safe (Salary ›
// More › Workers) the addresses also use a secret: kept with the PINs (workerPay/_secret), read
// only by the office and the Google script. The job card then sends the PIN to the script, which
// counts wrong PINs, and gets its addresses back (cardOpen below).
const salt = (secret) => (secret ? secret + ':' : '');
export async function cardIds(pin, secret = '') {
  return { cardId: await sha256hex('cashbook-card:' + salt(secret) + pin), payId: await sha256hex('cashbook-pay:' + salt(secret) + pin) };
}

// The secret in the pay settings ('' until the job cards are made safe).
export function pinSecret(workerPayMap) {
  const s = workerPayMap && workerPayMap._secret;
  return s && /^[0-9a-f]{64}$/.test(String(s.key || '')) ? s.key : '';
}

export function newSecret() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

// What the Google script answers the job card for a PIN (the trial copy answers the same way here):
// payDocs are the pay settings, each { id, pin, ... }. A worker's PIN: his addresses; the master
// PIN (6 digits): the office list's. null: no such PIN.
export async function pinAnswer(payDocs, { pin, master }) {
  const list = payDocs || [];
  const s = list.find((p) => p.id === '_secret');
  const secret = s && /^[0-9a-f]{64}$/.test(String(s.key || '')) ? s.key : '';
  if (master) {
    const m = list.find((p) => p.id === '_master');
    return m && m.pin === String(master) ? { officeId: await masterId(master, secret), safe: !!secret } : null;
  }
  const w = list.find((p) => p.id[0] !== '_' && p.pin === String(pin));
  if (!w) return null;
  return { ...(await cardIds(pin, secret)), viewerId: await viewerId(pin, secret), safe: !!secret };
}

// The job card's own copy of what the script gave it, so the PIN goes to the script only once.
export function idsOk(x, master) {
  const ok = (v) => /^[0-9a-f]{64}$/.test(String(v || ''));
  return !!x && (master ? ok(x.officeId) : ok(x.cardId) && ok(x.payId) && ok(x.viewerId));
}

// The list of machines the job card shows for Beam finished (names and how many beams, nothing
// else): stored like a card, at an address every job card can work out.
export function machinesListId() {
  return sha256hex('cashbook-machines');
}

// The repairs board: open breakdowns, saree faults and today's shift checks, written by the Google
// script and read live by every job card (it holds names and looms, nothing worked out from a PIN).
export function boardId() {
  return sha256hex('cashbook-board');
}

// The repair tickets of the last 30 days, each with its history, kept by the Google script.
export function ticketsId() {
  return sha256hex('cashbook-tickets');
}

// A worker's own saree faults (and the ones a supervisor sent), kept by the Google script.
// A worker's own Shift ends (kept by the Google script for My Shift end on his job card).
export function shiftsId(cardId) {
  return sha256hex('cashbook-shifts:' + cardId);
}

export function faultsId(cardId) {
  return sha256hex('cashbook-faults:' + cardId);
}

// A worker's tasks from the master's My Tasks (in his language), kept by the Google script.
export function tasksId(cardId) {
  return sha256hex('cashbook-tasks:' + cardId);
}

// The office's master PIN (6 digits) opens a list of every worker's card. The list is stored where
// only that PIN finds it, like a worker's card.
export async function masterId(pin, secret = '') {
  return sha256hex('cashbook-master:' + salt(secret) + pin);
}

const WEAK6 = new Set(['000000', '111111', '222222', '333333', '444444', '555555', '666666', '777777', '888888', '999999', '123456', '654321', '121212', '112233']);
export function validMasterPin(pin) {
  return /^\d{6}$/.test(String(pin || '')) && !WEAK6.has(String(pin));
}

export function newMasterPin() {
  for (let i = 0; i < 100; i++) {
    const p = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
    if (validMasterPin(p)) return p;
  }
  return '';
}

// The office list: every worker with a job card, by name. workerPay holds each worker's payId.
export function cardIndex(workerList, workerPayMap) {
  return sortByName(workerList.filter((w) => w.cardId && workerPayMap[w.id] && workerPayMap[w.id].payId)).map((w) => ({
    name: w.name,
    kind: w.kind,
    active: w.active !== false,
    cardId: w.cardId,
    payId: workerPayMap[w.id].payId,
  }));
}

// Who may open other workers' job cards with his own PIN (the office chooses, Salary › More ›
// Workers). Each gets a list stored like a card, at an address only his PIN works out: the working
// workers' names and card ids (production only: no pay ids), himself left out.
export const VIEW_MODES = { look: 'Look only', send: 'Look and send' };
export function viewerId(pin, secret = '') {
  return sha256hex('cashbook-viewer:' + salt(secret) + pin);
}
export function viewerIndex(workerList, workerPayMap, selfId) {
  return sortByName(workerList.filter((w) => w.id !== selfId && w.active !== false && w.cardId && workerPayMap[w.id] && workerPayMap[w.id].payId)).map((w) => ({
    name: w.name,
    kind: w.kind,
    cardId: w.cardId,
  }));
}
// viewers: { workerId: 'look' | 'send' } -> the lists to write: { docs: { id: data }, sig }.
export async function viewerDocs(viewers, workerList, workerPayMap) {
  const docs = {};
  for (const [wid, mode] of Object.entries(viewers || {})) {
    const pin = workerPayMap[wid] && workerPayMap[wid].pin;
    const w = workerList.find((x) => x.id === wid);
    if (!VIEW_MODES[mode] || !w || w.active === false || !validPin(pin)) continue;
    docs[await viewerId(pin, pinSecret(workerPayMap))] = { viewer: true, mode, workers: viewerIndex(workerList, workerPayMap, wid) };
  }
  const sig = JSON.stringify(Object.keys(docs).sort().map((id) => [id, docs[id]]));
  return { docs, sig };
}

export function validPin(pin) {
  return /^\d{4}$/.test(String(pin || ''));
}

// A random 4-digit PIN not used by anyone else (and not an obvious one).
export function newPin(used) {
  const taken = new Set(used || []);
  const weak = new Set(['0000', '1111', '1234', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999', '4321', '1212']);
  for (let i = 0; i < 1000; i++) {
    const p = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    if (!taken.has(p) && !weak.has(p)) return p;
  }
  return null;
}

// The value a box of the day sheet holds (null when empty), to tell filling a box (Add) from
// changing it (Edit) or emptying it (Delete). box: { kind: 'm' | 'inc' | 'att' | 'pwr', machineId, workerId }
export function boxValue(day, box) {
  if (!day) return null;
  if (box.kind === 'pwr') return typeof day.reading === 'number' ? day.reading : null;
  if (box.kind === 'm') return ((day.meters || {})[box.machineId] || {})[box.workerId] ?? null;
  if (box.kind === 'inc') {
    const i = (day.incentive || {})[box.workerId];
    return i ? i.meters : null;
  }
  return (day.attendance || {})[box.workerId] ?? null;
}

// The office home: one month's meters woven up to today, against the month before.
// A running month is compared with the same days of the month before (1–13 Dec with 1–13 Nov),
// so a half month isn't measured against a whole one; a past month with the whole month before.
export function monthCompare(od, key, today) {
  const last = lastDayOfMonth(key);
  const days = Number(last.slice(8));
  const all = dailyTotals(od, key + '-01', last, today);
  const pk = shiftOffice(key, -1);
  const plast = lastDayOfMonth(pk);
  const running = today >= key + '-01' && today <= last;
  // Meters come days late (a day's sheet is due 3 days later), so a running month goes to the
  // newest day with meters: the days after it are not drawn, or compared, as nothing woven.
  const newest = running ? all.rows.reduce((m, r) => (r.total > 0 && r.date > m ? r.date : m), '') : '';
  const cur = running ? { ...all, rows: all.rows.filter((r) => newest && r.date <= newest) } : all;
  const upTo = running ? Math.min(newest ? Number(newest.slice(8)) : 0, Number(plast.slice(8))) : Number(plast.slice(8));
  const prevTo = pk + '-' + pad(upTo);
  const prevAll = dailyTotals(od, pk + '-01', plast, today);
  const prevTotal = r2(prevAll.rows.filter((r) => r.date <= prevTo).reduce((a, r) => a + r.total, 0));
  const pct = prevTotal > 0 ? Math.round(((cur.grand - prevTotal) / prevTotal) * 1000) / 10 : null;
  return {
    days,
    rows: cur.rows,
    total: cur.grand,
    upTo: cur.rows.length ? cur.rows[cur.rows.length - 1].date : '',
    prevKey: pk,
    prevRows: prevAll.rows,
    prevTotal,
    prevTo,
    pct,
  };
}
