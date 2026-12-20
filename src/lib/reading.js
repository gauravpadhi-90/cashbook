// The DGVCL meter reading: catching a typo with an extra or missing digit. A reading lower than the
// one before is caught where it is typed; this catches one too high: more units a day since the last
// reading than twice the usual.
import { daysBetween } from './dates.js';

// The readings before a date, newest first: [{ date, r }].
function readingsBefore(days, date, n) {
  return Object.entries(days || {})
    .filter(([d, day]) => d < date && day && typeof day.reading === 'number')
    .map(([d, day]) => ({ date: d, r: day.reading }))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, n);
}

// The usual units a day before a date: the middle value of the day-by-day units between the last
// 15 readings (at least 3 of them), or null.
export function usualUnits(days, date) {
  const rs = readingsBefore(days, date, 15);
  const per = [];
  for (let i = 0; i + 1 < rs.length; i++) {
    const gap = daysBetween(rs[i + 1].date, rs[i].date);
    const u = rs[i].r - rs[i + 1].r;
    if (gap > 0 && u >= 0) per.push(u / gap);
  }
  if (per.length < 3) return null;
  per.sort((a, b) => a - b);
  const mid = Math.floor(per.length / 2);
  return per.length % 2 ? per[mid] : (per[mid - 1] + per[mid]) / 2;
}

// A reading typed on a date, against the last one before it: { units, days, perDay, usual, high }.
// high: more than twice the usual units a day. Null when there is nothing to compare with.
export function readingJump(days, date, reading) {
  const prev = readingsBefore(days, date, 1)[0];
  if (!prev || !(reading > prev.r)) return null;
  const gap = Math.max(1, daysBetween(prev.date, date));
  const units = Math.round((reading - prev.r) * 100) / 100;
  const perDay = units / gap;
  const usual = usualUnits(days, date);
  return { prev, units, days: gap, perDay, usual, high: usual != null && usual > 0 && perDay > 2 * usual };
}
