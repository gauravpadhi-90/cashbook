// Pay day in the Salary app: which half Pay opens on and when a half may be paid, what is still
// missing before paying (meters not typed yet, staff attendance not marked), the upad cut it starts
// with, and the cash notes needed to hand out every pay exactly.
import { periodOf, periodRange, shiftPeriod, datesIn, meterValue } from './salary.js';
import { sheetState } from './today.js';
import { shortDate } from './dates.js';

// A half can be paid once it is over: from the day after its last day.
export const halfOver = (period, today) => periodRange(period).to < today;

// The half Pay opens on: the last finished one while anyone in it is unpaid, else the running one.
// unpaidIn(period) -> true when someone in that half has pay due and isn't paid.
export function openingHalf(today, unpaidIn) {
  const last = shiftPeriod(periodOf(today), -1);
  return unpaidIn(last) ? last : periodOf(today);
}

// Days of the half, up to today, whose meters aren't all typed (meters come days late), oldest first.
export function halfNotTyped(days, machines, period, today) {
  const { from, to } = periodRange(period);
  return datesIn(from, to < today ? to : today).filter((d) => sheetState(days, machines, d, today).state !== 'complete');
}

const ran = (day) => Object.values((day && day.meters) || {}).some((cells) => Object.values(cells || {}).some((v) => meterValue(v) > 0));

// Days of the half (up to today) when the looms ran and attendance was taken (someone else is
// marked) but this staff member has no mark. A day nobody is marked (a staff day off, say) doesn't
// count, unless he has no mark at all in the half: then every day the looms ran counts.
export function unmarkedDays(days, workerId, period, today) {
  const { from, to } = periodRange(period);
  const dates = datesIn(from, to < today ? to : today);
  const att = (d) => (days[d] || {}).attendance || {};
  const hasAny = dates.some((d) => att(d)[workerId]);
  return dates.filter((d) => ran(days[d]) && !att(d)[workerId] && (!hasAny || Object.keys(att(d)).some((k) => k !== workerId && att(d)[k])));
}

// "3, 7, 8 Dec" (or "30 Nov, 1 Dec" across months).
export function dayList(dates) {
  const out = [];
  dates.forEach((d, i) => {
    const next = dates[i + 1];
    out.push(next && next.slice(0, 7) === d.slice(0, 7) ? String(Number(d.slice(8))) : shortDate(d));
  });
  return out.join(', ');
}

// The upad cut Pay starts with (paise): his usual cut each pay when one is set, never more than he
// still owes or earned this half; without one, all he owes up to what he earned (as before).
export function startCut({ gross, balance, usual = 0 }) {
  const max = Math.max(0, Math.min(gross, balance));
  return usual > 0 ? Math.min(max, usual) : max;
}

// Notes to hand out each pay exactly (paise amounts, rounded to rupees): biggest notes first, per pay.
export const NOTES = [500, 200, 100, 50, 20, 10];
export function cashNotes(amounts) {
  const count = Object.fromEntries(NOTES.map((n) => [n, 0]));
  let coins = 0;
  for (const p of amounts) {
    let r = Math.round((Number(p) || 0) / 100);
    for (const n of NOTES) {
      const k = Math.floor(r / n);
      count[n] += k;
      r -= k * n;
    }
    coins += r;
  }
  return { count, coins };
}

// "246 × ₹500 · 3 × ₹200 · ₹14 in coins"
export function notesWords({ count, coins }) {
  const parts = NOTES.filter((n) => count[n] > 0).map((n) => count[n] + ' × ₹' + n);
  if (coins > 0) parts.push('₹' + coins + ' in coins');
  return parts.join(' · ');
}
