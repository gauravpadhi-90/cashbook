// When will each running beam finish? From the day sheets: the meters on the beam (typed when it
// was passed), the meters woven since, and the loom's usual day.
// - left: beam meters − woven meters (the fabric meters on the sheet; the beam's yarn shrinks a little
//   in weaving, so this is a guide, never exact).
// - perDay: the loom's usual day (its average over the days it ran in the last two weeks); when it ran
//   fewer than 3 days, the average of the days it ran since this beam was passed.
// - level: 'due' (no meters left, should be off any time), 'soon' (3 days or less), 'week' (7 or
//   less), 'ok', or 'unknown' (no beam meters, or the loom hasn't run yet).
// - guessDays / guessed: days since the beam was passed (up to yesterday) whose meters aren't typed
//   yet. Each counts as the loom's usual day, so a sheet typed late doesn't make the beam look fuller.
//   A day with a stop reason counts as zero; a day nothing was typed for any loom, with typed days
//   after it, is a holiday and counts as zero too. Typed meters replace the guess.
// - usable: every beam weaves about 15% less cloth than its beam meters (the shortage), so the
//   forecast counts 85% of the beam: a 1000 m beam is 850 m. The beam's typed meters stay as typed.
import { addDays } from './dates.js';
import { currentBeams, metersOn, machineBeams } from './beams.js';
import { loomMeters, usualMeters, lastTypedDay } from './today.js';
import { sortByName } from './salary.js';

const typedAny = (day) => !!day && Object.keys(day.meters || {}).some((mid) => loomMeters(day, mid) > 0);

// The days after `from` and before `today` whose meters for this loom aren't typed yet.
export const SHORTAGE = 0.15;

export function untypedDays(days, machineId, from, today) {
  const all = days || {};
  const last = lastTypedDay(all, addDays(today, -1));
  const out = [];
  let d = addDays(from, 1);
  for (let i = 0; i < 200 && d < today; i++, d = addDays(d, 1)) {
    const day = all[d];
    if (loomMeters(day, machineId) > 0) continue;
    if (day && day.stops && day.stops[machineId]) continue;
    if (typedAny(day) || !last || d > last) out.push(d);
  }
  return out;
}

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
  const guessDays = perDay && beam.date ? untypedDays(days, beam.machineId, beam.date, today).length : 0;
  const guessed = guessDays * perDay;
  const g = { guessDays, guessed, usable: Math.round(total * (1 - SHORTAGE)) };
  if (!total) return { woven, total, left: null, perDay, daysLeft: null, finish: '', level: 'unknown', ...g };
  const usable = g.usable;
  const left = Math.max(0, Math.round(usable - woven - guessed));
  if (left === 0) return { woven, total, left, perDay, daysLeft: 0, finish: today, level: 'due', ...g };
  if (!perDay) return { woven, total, left, perDay, daysLeft: null, finish: '', level: 'unknown', ...g };
  const daysLeft = Math.ceil(left / perDay);
  const level = daysLeft <= 3 ? 'soon' : daysLeft <= 7 ? 'week' : 'ok';
  return { woven, total, left, perDay, daysLeft, finish: addDays(today, daysLeft), level, ...g };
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
      out.push({ beamId: b.id, machineId: m.id, machineName: m.name, slot: s.slot, name: s.name, beamNo: b.beamNo || '', quality: b.qualityName || (s.quality && s.quality.name) || '', ...beamLeft({ beam: b, days, today }) });
    }
  }
  return out.sort((a, b) => ORDER[a.level] - ORDER[b.level] || (a.daysLeft ?? 999) - (b.daysLeft ?? 999) || a.machineName.localeCompare(b.machineName, 'en', { numeric: true }));
}

// Short words for one beam's forecast, e.g. "about 3 days left (by Mon 15 Dec)".
export function forecastText(f, dayName = (d) => d) {
  if (f.level === 'due') return 'beran any time';
  if (f.level === 'unknown') return f.total ? 'not enough days on the sheet yet' : 'beam meters not typed';
  const when = f.daysLeft === 1 ? 'about 1 day left' : 'about ' + f.daysLeft + ' days left';
  return when + ' (by ' + dayName(f.finish) + ')';
}
