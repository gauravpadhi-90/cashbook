// Beam passing for the jacquard unit.
// - A beam quality has a pattern (yarn and ends, e.g. 40 kota 1,800 · Zari 3,200 · 40 kota 2,600)
//   and the colours it comes in. Its ends are the pattern's total.
// - A machine has up to two beams: the Gada beam and the Pattern beam (machines/{id}.beams: the beam
//   quality ids, Gada beam first, '' for none). A passing's slot is 1 for the Gada beam, 2 for the
//   Pattern beam. Each beam quality says which kind it is (type: gada or pattern).
// - A passing: one record per beam passed (beams/{id}): machine, beam number on the machine (slot),
//   the beam quality with its ends and pattern as they were that day, colour, beam no., meters,
//   date, passing worker, card photo, and when it finished.
// - A worker's job card sends a Beam finished report; it counts only once someone checks it.
// - The passing worker is paid per beam, monthly: the charge for each beam's ends, from a date.
// - Most beams are joined to the old beam on the loom (Beam pessing). When there is no beam on the
//   loom to join to, it is Beam pasrami (how: 'pasrami'), done rarely, paid one lump sum per beam
//   (its own rate from a date, kind: 'pasrami' in the same rates list) and with a remark.
// - Since Dec 2026 Beam pasrami is occasional and paid by itself, mostly in cash: one record per
//   machine beam (how: 'pasrami'), and a pasrami payment (pasramiPays/{id}) ticks the machines it
//   pays, with the bill typed by hand, the amount paid, a discount and what is still pending.
//   Pasrami is left out of the monthly pessing pay and of the P&L's per-beam charges; the P&L
//   counts each pasrami payment's paid amount on its date.
import { meterValue, sortByName } from './salary.js';
import { monthKey, addDays } from './dates.js';
import { toPaise } from './ledger.js';

export const fmtInt = (n) => Math.round(Number(n) || 0).toLocaleString('en-IN');

// The two kinds of beam, by slot.
export const BEAM_TYPES = [
  { slot: 1, type: 'gada', name: 'Gada beam' },
  { slot: 2, type: 'pattern', name: 'Pattern beam' },
];
export const TYPE_NAMES = { gada: 'Gada beam', pattern: 'Pattern beam' };

export function beamName(slot) {
  const t = BEAM_TYPES.find((x) => x.slot === Number(slot));
  return t ? t.name : 'Beam ' + slot;
}

export function patternEnds(pattern) {
  let n = 0;
  for (const p of pattern || []) n += Math.round(Number(p && p.ends) || 0);
  return n;
}

export function patternText(pattern) {
  return (pattern || [])
    .filter((p) => p && (p.yarn || p.ends))
    .map((p) => (p.yarn || '?') + ' – ' + fmtInt(p.ends))
    .join(' · ');
}

// Lines typed in the form, kept tidy: a yarn name and a whole number of ends each.
export function cleanPattern(lines) {
  const out = [];
  for (const l of lines || []) {
    const yarn = String((l && l.yarn) || '').trim().slice(0, 40);
    const ends = Math.round(Number(l && l.ends) || 0);
    if (!yarn && !ends) continue;
    out.push({ yarn, ends: Math.max(0, ends) });
  }
  return out;
}

// "red, white / Blue" -> ["Red", "White", "Blue"]
export function cleanColours(text) {
  const out = [];
  for (const raw of String(text || '').split(/[,/\n]+/)) {
    const c = raw.trim().slice(0, 20);
    if (!c) continue;
    const nice = c.charAt(0).toUpperCase() + c.slice(1);
    if (!out.some((x) => x.toLowerCase() === nice.toLowerCase())) out.push(nice);
  }
  return out;
}

// A machine's beams that are set: [{ slot, type, name, qualityId, quality }] (Gada beam first).
export function machineBeams(machine, qualities) {
  const ids = (machine && machine.beams) || [];
  const out = [];
  ids.forEach((qid, i) => {
    if (!qid) return;
    const t = BEAM_TYPES[i] || { slot: i + 1, type: '', name: 'Beam ' + (i + 1) };
    out.push({ slot: t.slot, type: t.type, name: t.name, qualityId: qid, quality: (qualities || {})[qid] || null });
  });
  return out;
}

export function hasBeams(machine) {
  return ((machine && machine.beams) || []).some(Boolean);
}

// The machines (and which of their beams) that use a beam quality: [{ machine, name }].
export function machinesUsing(machineList, qualityId) {
  const out = [];
  for (const m of machineList || []) {
    ((m && m.beams) || []).forEach((qid, i) => {
      if (qid && qid === qualityId) out.push({ machine: m, name: beamName(i + 1) });
    });
  }
  return out;
}

// The beam qualities a machine's Gada or Pattern row can choose (its own kind, or not yet set).
export function qualitiesFor(qualityList, type, keepId) {
  return (qualityList || []).filter((q) => (q.active !== false && (!q.type || q.type === type)) || q.id === keepId);
}

// Older passings first.
export function byWhen(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return (a.at || 0) - (b.at || 0);
}

// The beam on each slot of a machine now: its latest passing.
export function currentBeams(beams, machineId) {
  const out = {};
  for (const b of beams || []) {
    if (b.machineId !== machineId) continue;
    const c = out[b.slot];
    if (!c || byWhen(c, b) < 0) out[b.slot] = b;
  }
  return out;
}

// Meters woven on a machine from one date to another (both included), from the day sheets.
export function metersOn(days, machineId, from, to) {
  let m = 0;
  for (const [date, day] of Object.entries(days || {})) {
    if (date < from || (to && date > to)) continue;
    const cells = ((day && day.meters) || {})[machineId];
    if (!cells) continue;
    for (const v of Object.values(cells)) m += meterValue(v);
  }
  return Math.round(m * 100) / 100;
}

// One loom's meters on one day from some of its workers only.
function workersOn(days, machineId, date, workers) {
  const cells = ((((days || {})[date] || {}).meters) || {})[machineId] || {};
  let m = 0;
  for (const w of workers || []) m += meterValue(cells[w]);
  return m;
}

// The meters a beam wove, from the day it was put on up to `to`. A beam change marked on the Sheet's
// keypad (31 Dec 2026) splits that day: beam.cut.workers are the workers whose meters were still on
// the old beam (left out of this one), and the old beam's finished.workers the same list (the only
// meters it gets that day).
export function beamMeters(days, beam, to) {
  let m;
  const fin = beam.finished && beam.finished.date && (!to || beam.finished.date <= to) ? beam.finished : null;
  if (fin && Array.isArray(fin.workers) && fin.date >= beam.date) {
    m = (fin.date > beam.date ? metersOn(days, beam.machineId, beam.date, addDays(fin.date, -1)) : 0) + workersOn(days, beam.machineId, fin.date, fin.workers);
  } else m = metersOn(days, beam.machineId, beam.date, to);
  const cut = beam.cut && Array.isArray(beam.cut.workers) ? beam.cut.workers : null;
  if (cut && (!to || beam.date <= to)) m -= workersOn(days, beam.machineId, beam.date, cut);
  return Math.round(Math.max(0, m) * 100) / 100;
}

// Where a beam stands: running (meters woven since it was passed) or finished.
export function beamStatus(beam, days, today) {
  if (!beam) return { state: 'none' };
  if (beam.finished && beam.finished.date) {
    return { state: 'finished', on: beam.finished.date, meters: beamMeters(days, beam, beam.finished.date) };
  }
  return { state: 'running', meters: beamMeters(days, beam, today) };
}

// How a beam was put on the loom: joined to the old beam (pessing) or started fresh (pasrami).
export const HOWS = [
  { id: 'pessing', name: 'Beam pessing' },
  { id: 'pasrami', name: 'Beam pasrami' },
];
export const isPasrami = (b) => !!b && b.how === 'pasrami';
export const howName = (b) => (isPasrami(b) ? 'Beam pasrami' : 'Beam pessing');

const isPasramiRate = (r) => !!r && r.kind === 'pasrami';

// Charge for one beam, in paise: the charge for its ends that applies on its date. rates: [{ ends, from, amount }]
export function beamCharge(rates, ends, date) {
  let best = null;
  for (const r of rates || []) {
    if (isPasramiRate(r)) continue;
    if (Math.round(Number(r.ends)) !== Math.round(Number(ends)) || !r.from || r.from > date) continue;
    if (!best || r.from > best.from) best = r;
  }
  return best ? toPaise(best.amount) : null;
}

// The Beam pasrami lump sum (per beam) on a date, in paise, or null.
export function pasramiCharge(rates, date) {
  let best = null;
  for (const r of rates || []) {
    if (!isPasramiRate(r) || !r.from || r.from > date) continue;
    if (!best || r.from > best.from) best = r;
  }
  return best ? toPaise(best.amount) : null;
}

// What one passing pays: the pasrami lump sum or the pessing charge for its ends.
export function chargeOf(rates, b) {
  return isPasrami(b) ? pasramiCharge(rates, b.date) : beamCharge(rates, b.ends, b.date);
}

// The Beam pasrami rates, newest first.
export function pasramiRates(rates) {
  return (rates || []).filter(isPasramiRate).sort((a, b) => (a.from < b.from ? 1 : -1));
}

// The rates list with the Beam pasrami lump sum set (or replaced) from a date.
export function withPasramiRate(rates, from, amount) {
  const rest = (rates || []).filter((r) => !(isPasramiRate(r) && r.from === from));
  return rest.concat({ kind: 'pasrami', from, amount: Number(amount) });
}

// Every ends count the beam qualities use (for the charges list), with the qualities using it.
export function endsInUse(qualityList) {
  const map = {};
  for (const q of qualityList || []) {
    if (q.active === false) continue;
    const n = patternEnds(q.pattern);
    if (!n) continue;
    (map[n] = map[n] || []).push(q.name);
  }
  return Object.keys(map)
    .map(Number)
    .sort((a, b) => b - a)
    .map((ends) => ({ ends, names: map[ends] }));
}

// One ends count's charges from a date, newest first.
export function ratesFor(rates, ends) {
  return (rates || []).filter((r) => !isPasramiRate(r) && Math.round(Number(r.ends)) === Math.round(Number(ends))).sort((a, b) => (a.from < b.from ? 1 : -1));
}

// The rates list with one charge set (or replaced) for an ends count from a date.
export function withRate(rates, ends, from, amount) {
  const rest = (rates || []).filter((r) => isPasramiRate(r) || !(Math.round(Number(r.ends)) === Math.round(Number(ends)) && r.from === from));
  return rest.concat({ ends: Math.round(Number(ends)), from, amount: Number(amount) }).sort((a, b) => (a.ends || 0) - (b.ends || 0) || (a.from < b.from ? -1 : 1));
}

// The passing worker's pay for a month (YYYY-MM): every beam he passed, at its charge.
export function passingPay(beams, rates, workerId, month) {
  const lines = [];
  const missing = [];
  let amount = 0;
  for (const b of beams || []) {
    if (isPasrami(b) || b.passerId !== workerId || monthKey(b.date) !== month) continue;
    const charge = chargeOf(rates, b);
    if (charge === null) missing.push(b);
    else amount += charge;
    lines.push({ ...b, charge });
  }
  lines.sort(byWhen);
  return { count: lines.length, amount, lines, missing };
}

// Passing charges of one date (for the P&L), and the beams with no charge set.
export function passingOn(beams, rates, date) {
  const items = [];
  const missing = [];
  for (const b of beams || []) {
    if (b.date !== date || isPasrami(b)) continue;
    const charge = chargeOf(rates, b);
    if (charge === null) missing.push(b);
    else items.push({ beam: b, amount: charge });
  }
  return { items, missing };
}

// Reports still to be checked, oldest first.
export function openReports(reports) {
  return (reports || []).filter((r) => r.state === 'new').sort((a, b) => (a.at || 0) - (b.at || 0));
}

// A month's passings, newest first.
export function monthPassings(beams, month) {
  return (beams || []).filter((b) => monthKey(b.date) === month).sort((a, b) => byWhen(b, a));
}

// What the job card shows for Beam finished: running machines that have beams, and which beams.
export function publicMachines(machineList) {
  return sortByName((machineList || []).filter((m) => m.active !== false && hasBeams(m))).map((m) => {
    const slots = [];
    (m.beams || []).forEach((qid, i) => qid && slots.push(i + 1));
    return { id: m.id, name: m.name, slots, beams: slots.length };
  });
}

// The beams of a machine in the job card's list (older lists only had how many).
export function publicSlots(m) {
  if (m && Array.isArray(m.slots)) return m.slots;
  return Array.from({ length: (m && m.beams) || 0 }, (_, i) => i + 1);
}

export function slotsText(slots) {
  return (slots || []).map(beamName).join(' & ');
}

// For a new passing: which beams to tick (all, since they are mostly passed the same day).
export function defaultTicks(slots) {
  const out = {};
  for (const s of slots) out[s.slot] = true;
  return out;
}

// Checks a passing form before saving: { ok } or { error }.
export function checkPassing({ machine, date, today, items }) {
  if (!machine) return { error: 'Choose the machine.' };
  if (!date || date > today) return { error: 'Choose a date that is not in the future.' };
  const ticked = (items || []).filter((i) => i.on);
  if (!ticked.length) return { error: 'Tick at least one beam.' };
  for (const i of ticked) {
    const n = 'the ' + beamName(i.slot);
    const vars = { beam: beamName(i.slot) };
    if (!i.quality) return { error: 'The ' + beamName(i.slot) + ' has no beam quality. Set the machine\'s beams in More › Machines.', say: "The {beam} has no beam quality. Set the machine's beams in More › Machines.", vars };
    if (!String(i.beamNo || '').trim()) return { error: 'Type the beam no. of ' + n + '.', say: 'Type the beam no. of the {beam}.', vars };
    if (!(Number(i.meters) > 0)) return { error: 'Type the meters of ' + n + '.', say: 'Type the meters of the {beam}.', vars };
    if ((i.quality.colours || []).length && !i.colour) return { error: 'Choose the colour of ' + n + '.', say: 'Choose the colour of the {beam}.', vars };
  }
  return { ok: true };
}

// Excel rows for a month's passings. withPay: the charge column (only for logins that see pay).
export function beamRows(list, { days, today, workers, rates, withPay }) {
  const head = ['Date', 'Machine', 'Beam', 'Pessing or pasrami', 'Beam quality', 'Ends', 'Pattern', 'Colour', 'Beam no.', 'Meters', 'Done by', 'Remark', 'Beran on', 'Meters woven'];
  if (withPay) head.push('Charge');
  const rows = [head];
  for (const b of list) {
    const st = beamStatus(b, days, today);
    const row = [
      b.date,
      b.machineName || '',
      beamName(b.slot),
      isPasrami(b) ? 'Pasrami' : 'Pessing',
      b.qualityName || '',
      b.ends || null,
      patternText(b.pattern),
      b.colour || '',
      b.beamNo || '',
      b.meters || null,
      (workers[b.passerId] && workers[b.passerId].name) || b.passerName || '',
      b.remark || '',
      st.state === 'finished' ? st.on : '',
      st.meters || null,
    ];
    if (withPay) {
      // Pasrami is paid by its own payment (bill typed by hand), not by a charge.
      const c = isPasrami(b) ? null : chargeOf(rates, b);
      row.push(c === null ? '' : c / 100);
    }
    rows.push(row);
  }
  return rows;
}

// ---- Beam pasrami payments ----

const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// The beam ids a payment pays, mapped to that payment's id.
export function pasramiPaidMap(pays) {
  const out = {};
  for (const p of pays || []) for (const id of p.beamIds || []) out[id] = p.id;
  return out;
}

// Pasrami beams no payment has ticked yet, newest first.
export function unpaidPasrami(beams, pays) {
  const paid = pasramiPaidMap(pays);
  return (beams || []).filter((b) => isPasrami(b) && !paid[b.id]).sort((a, b) => byWhen(b, a));
}

// Payments with money still pending that no later payment has settled, oldest first.
export function pendingPasramiPays(pays) {
  const settled = new Set();
  for (const p of pays || []) for (const id of p.settles || []) settled.add(id);
  return (pays || []).filter((p) => (Number(p.pending) || 0) > 0 && !settled.has(p.id)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.at || 0) - (b.at || 0)));
}

// A payment's sums, in rupees: due = the bill + the earlier pending it settles; pending = due − paid − discount.
export function pasramiSums({ bill, earlier, paid, discount }) {
  const due = r2((Number(bill) || 0) + (Number(earlier) || 0));
  const p = r2(paid);
  const d = r2(discount);
  return { due, paid: p, discount: d, pending: r2(due - p - d) };
}

// The checks before a payment is saved. Returns an error text or ''.
export function checkPasramiPay({ beamIds, settles, bill, paid, discount, earlier, date, today }) {
  if (!(beamIds || []).length && !(settles || []).length) return 'Tick the machines this payment is for.';
  if (!date || date > today) return 'Choose the payment date (not after today).';
  for (const [n, v] of [['Total bill', bill], ['Amount paid', paid], ['Discount', discount]]) {
    if (!(Number(v) >= 0) || !Number.isFinite(Number(v || 0))) return n + ' must be a number, 0 or more.';
  }
  if ((beamIds || []).length && !(Number(bill) > 0)) return 'Type the total bill for these machines.';
  const s = pasramiSums({ bill, earlier, paid, discount });
  if (s.pending < 0) return 'Paid and discount are more than the bill.';
  if (!(s.paid > 0) && !(s.discount > 0) && !(beamIds || []).length) return 'Type the amount paid.';
  return '';
}

// Pasrami payments of one date (for the P&L): each with its paid amount in paise.
export function pasramiPaysOn(pays, date) {
  return (pays || []).filter((p) => p.date === date && (Number(p.paid) || 0) > 0).map((p) => ({ pay: p, amount: toPaise(p.paid) }));
}

// One Beam beran report per beam: the report's address comes from the loom, the day (IST) and the
// beams, so a second phone (or a second tap) on the same day lands on the same address and is
// turned away. n: the day's next try after the office answered Not yet. Letters and digits only, 32 long (the Google script checks report ids that way).
export async function beranReportId(machineId, date, slots, n = 0) {
  const key = 'beran|' + machineId + '|' + date + '|' + [...slots].map(Number).sort((a, b) => a - b).join('-') + (n ? '|' + n : '');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return 'f' + Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 31);
}

// The beam groups a waiting report could have been sent for: every group of the loom's beams that
// shares a beam with the chosen ones (a loom has 1 to 3 beams; more than 4, only the chosen group).
export function overlappingSlotSets(allSlots, chosen) {
  const all = [...new Set((allSlots || []).map(Number))].sort((a, b) => a - b);
  const want = new Set((chosen || []).map(Number));
  if (all.length > 4 || !all.length) return [[...want].sort((a, b) => a - b)];
  const out = [];
  for (let mask = 1; mask < 1 << all.length; mask++) {
    const set = all.filter((_, i) => mask & (1 << i));
    if (set.some((x) => want.has(x))) out.push(set);
  }
  return out;
}
