// The daily Shift end report (the owner's yes to the layout, 23 Dec 2026): for each loom, the day
// shift's Shift end (7 AM to 7 PM; sent from 1 PM on the date) and the night shift's (7 PM to 7 AM;
// sent before 1 PM the next day), who sent it and when; a missed one shows who should have sent it. The same report is
// worked out in the Production app (from the shift checks) and on the supervisor's job card (from
// what the Google script sends); each worker sees his own days on his job card.
import { addDays } from './dates.js';
import { meterValue } from './salary.js';

const ist = (ms) => new Date(Number(ms) + 330 * 60000);
// The owner, 23 Dec 2026: the shifts are "from 7 to 7" (7 AM to 7 PM and 7 PM to 7 AM).
const DAY_DUE = 'T19:00:00+05:30'; // the day shift's Shift end is due by 7 PM
const NIGHT_DUE = 'T07:00:00+05:30'; // the night shift's by 7 AM the next morning
const SPLIT_HOUR = 13; // halfway between the two shift ends

// The work date and shift of a Shift end sent at a time: before 1 PM it ends the night before.
export function shiftOf(at) {
  const t = ist(at);
  const d = t.toISOString().slice(0, 10);
  return t.getUTCHours() < SPLIT_HOUR ? { date: addDays(d, -1), slot: 'night' } : { date: d, slot: 'day' };
}

function slotsOn(entries, date) {
  const out = {};
  for (const e of entries || []) {
    if (!e || !(e.at > 0) || (e.shift && e.shift !== 'end')) continue;
    const s = shiftOf(e.at);
    if (s.date !== date) continue;
    for (const [mid, st] of Object.entries(e.items || {})) {
      const o = (out[mid] = out[mid] || {});
      if (!o[s.slot] || o[s.slot].at < e.at) o[s.slot] = { worker: e.worker || '?', workerId: e.workerId || '', at: e.at, state: st };
    }
  }
  return out;
}

const metersOf = (days, d, mid) => ((days[d] && days[d].meters) || {})[mid] || null;

// The workers on a loom: those with meters on it on its last typed day up to the date (10 days back).
export function loomWorkersOn(days, mid, date, names) {
  for (let k = 0; k <= 10; k++) {
    const cells = metersOf(days, addDays(date, -k), mid);
    if (!cells) continue;
    const ids = Object.keys(cells).filter((w) => meterValue(cells[w]) > 0);
    if (ids.length) return ids.map((w) => (names && names[w]) || '?');
  }
  return [];
}

function ranBefore(days, mid, date) {
  for (let k = 0; k <= 14; k++) {
    const cells = metersOf(days, addDays(date, -k), mid);
    if (cells && Object.values(cells).some((v) => meterValue(v) > 0)) return true;
  }
  return false;
}

const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true });

// One date: { rows: [{ id, name, off, day, night }], sent, missed, off }. A cell is { kind: 'sent',
// worker, at, state } | { kind: 'miss', who: [names] } | { kind: 'wait' } (not due yet) | { kind: 'off' }.
export function shiftDay({ entries, days = {}, names = {}, machines = [], date, now = Date.now() }) {
  const slots = slotsOn(entries, date);
  const stops = (days[date] && days[date].stops) || {};
  const due = { day: Date.parse(date + DAY_DUE), night: Date.parse(addDays(date, 1) + NIGHT_DUE) };
  let sent = 0;
  let missed = 0;
  let off = 0;
  const rows = machines
    .filter((m) => m && m.active !== false)
    .slice()
    .sort(byName)
    .map((m) => {
      const s = slots[m.id] || {};
      const running = !!(s.day || s.night) || (ranBefore(days, m.id, date) && !stops[m.id]);
      const who = loomWorkersOn(days, m.id, date, names);
      const cell = (slot, other) => {
        if (s[slot]) {
          sent++;
          return { kind: 'sent', ...s[slot] };
        }
        if (!running) return { kind: 'off' };
        if (now < due[slot]) return { kind: 'wait' };
        missed++;
        return { kind: 'miss', who: who.filter((n) => !other || n !== other.worker) };
      };
      const row = { id: m.id, name: m.name, off: !running, stop: stops[m.id] || '', day: cell('day', s.night), night: cell('night', s.day) };
      if (row.off) off++;
      return row;
    });
  return { date, rows, sent, missed, off };
}

// The 7 days up to a date: { dates, rows: [{ id, name, cells: [{ n, miss, wait, off }] }] }.
export function shiftWeek(args) {
  const dates = [];
  for (let k = 6; k >= 0; k--) dates.push(addDays(args.date, -k));
  const per = dates.map((d) => shiftDay({ ...args, date: d }));
  const rows = (per[0] ? per[0].rows : []).map((r, i) => ({
    id: r.id,
    name: r.name,
    cells: per.map((p) => {
      const x = p.rows[i];
      const cs = [x.day, x.night];
      return { n: cs.filter((c) => c.kind === 'sent').length, miss: cs.filter((c) => c.kind === 'miss').length, wait: cs.some((c) => c.kind === 'wait'), off: x.off };
    }),
  }));
  return { dates, rows };
}

// A worker's own Shift ends in a month. sends: [{ at, mids }]; cardDays: his job card's days
// ({ date: { m: [{ n, v }] } }). Rows, newest first: { date, looms, kind: 'sent' | 'miss' | 'wait' | 'off', at }.
export function myShifts({ sends = [], cardDays = {}, month, today, now = Date.now() }) {
  const sentOn = {};
  for (const s of sends) {
    if (!(s && s.at > 0)) continue;
    const { date } = shiftOf(s.at);
    if (!sentOn[date] || sentOn[date] < s.at) sentOn[date] = s.at;
  }
  const rows = [];
  let sent = 0;
  let missed = 0;
  let off = 0;
  for (let n = 31; n >= 1; n--) {
    const date = month + '-' + String(n).padStart(2, '0');
    if (date.slice(0, 7) !== month || isNaN(Date.parse(date)) || addDays(date, 0) !== date || date > today) continue;
    const c = cardDays[date];
    const looms = ((c && c.m) || []).map((x) => (Array.isArray(x) ? x[0] : x.n)).filter(Boolean);
    let kind;
    if (sentOn[date]) {
      kind = 'sent';
      sent++;
    } else if (!looms.length) {
      kind = 'off';
      off++;
    } else if (now < Date.parse(addDays(date, 1) + NIGHT_DUE)) kind = 'wait';
    else {
      kind = 'miss';
      missed++;
    }
    rows.push({ date, looms, kind, at: sentOn[date] || 0 });
  }
  return { rows, sent, missed, off };
}
