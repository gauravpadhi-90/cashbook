// When will each running beam finish? From the day sheets: the meters on the beam (typed when it
// was passed), the meters woven since, and the loom's usual day.
// - left: beam meters − woven meters (the fabric meters on the sheet; the beam's yarn shrinks a little
//   in weaving, so this is a guide, never exact).
// - perDay: the loom's usual day (its average over the days it ran in the last two weeks); when it ran
//   fewer than 3 days, the average of the days it ran since this beam was passed.
// - level: 'due' (no meters left, should be off any time), 'soon' (3 days or less), 'week' (7 or
//   less), 'ok', or 'unknown' (no beam meters, or the loom hasn't run yet).
import { addDays } from './dates.js';
import { currentBeams, metersOn, machineBeams } from './beams.js';
import { loomMeters, usualMeters } from './today.js';
import { sortByName } from './salary.js';

export function beamLeft({ beam, days, today }) {
  const woven = metersOn(days, beam.machineId, beam.date, today);
  const total = Math.round(Number(beam.meters) || 0);
  let perDay = usualMeters(days, beam.machineId, addDays(today, 1));
  if (!perDay) {
    let sum = 0;
    let ran = 0;
    for (const [date, day] of Object.entries(days || {})) {
      if (date < beam.date || date > today) continue;
      const m = loomMeters(day, beam.machineId);
      if (m > 0) {
        sum += m;
        ran += 1;
      }
    }
    perDay = ran ? Math.round(sum / ran) : 0;
  }
  if (!total) return { woven, total, left: null, perDay, daysLeft: null, finish: '', level: 'unknown' };
  const left = Math.max(0, Math.round(total - woven));
  if (left === 0) return { woven, total, left, perDay, daysLeft: 0, finish: today, level: 'due' };
  if (!perDay) return { woven, total, left, perDay, daysLeft: null, finish: '', level: 'unknown' };
  const daysLeft = Math.ceil(left / perDay);
  const level = daysLeft <= 3 ? 'soon' : daysLeft <= 7 ? 'week' : 'ok';
  return { woven, total, left, perDay, daysLeft, finish: addDays(today, daysLeft), level };
}

const ORDER = { due: 0, soon: 1, week: 2, ok: 3, unknown: 4 };

// Every running beam on the active looms, soonest first:
// [{ machineId, machineName, slot, name, beamNo, ...beamLeft }]
export function beamForecast({ beams, days, machineList, beamQualities, today }) {
  const out = [];
  for (const m of sortByName((machineList || []).filter((x) => x.active !== false))) {
    const cur = currentBeams(beams, m.id);
    for (const s of machineBeams(m, beamQualities)) {
      const b = cur[s.slot];
      if (!b || (b.finished && b.finished.date)) continue;
      out.push({ beamId: b.id, machineId: m.id, machineName: m.name, slot: s.slot, name: s.name, beamNo: b.beamNo || '', ...beamLeft({ beam: b, days, today }) });
    }
  }
  return out.sort((a, b) => ORDER[a.level] - ORDER[b.level] || (a.daysLeft ?? 999) - (b.daysLeft ?? 999) || a.machineName.localeCompare(b.machineName, 'en', { numeric: true }));
}

// Short words for one beam's forecast, e.g. "about 3 days left (by Mon 15 Dec)".
export function forecastText(f, dayName = (d) => d) {
  if (f.level === 'due') return 'should finish any time';
  if (f.level === 'unknown') return f.total ? 'not enough days on the sheet yet' : 'beam meters not typed';
  const when = f.daysLeft === 1 ? 'about 1 day left' : 'about ' + f.daysLeft + ' days left';
  return when + ' (by ' + dayName(f.finish) + ')';
}
