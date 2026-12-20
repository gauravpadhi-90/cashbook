// What was typed in the day sheet, from the change history (salary/jacquard/log, action 'day'):
// for the office's "Sheet entries" card. Each history line holds the sheet date and its changes,
// like "M1 · Shanker – → 24" (a meter box), "attendance · Ravi – → P", "incentive · ...".
import { dateOfMs } from './dates.js';

const LINE = /^(.*) · (.*) (\S+) → (\S+)$/;

// logs: history records ({ action, date, changes, by, at }). Returns
// { last: { by, at } | null, days: [{ day, people: [{ by, boxes, looms, dates, att, last }] }] },
// newest day first. A box counts once on a day however often it was changed; a meter box cleared
// counts as removed, not typed.
export function sheetEntries(logs) {
  const days = {};
  let last = null;
  const sorted = (logs || []).filter((l) => l && l.action === 'day' && l.date && l.at).sort((a, b) => a.at - b.at);
  for (const l of sorted) {
    const day = dateOfMs(Number(l.at));
    const by = String(l.by || 'Someone');
    const d = days[day] || (days[day] = {});
    const p = d[by] || (d[by] = { by, boxes: new Set(), att: new Set(), removed: new Set(), last: 0 });
    let any = false;
    for (const c of l.changes || []) {
      const m = LINE.exec(String(c));
      if (!m) continue;
      const key = l.date + '|' + m[1] + '|' + m[2];
      if (m[1] === 'attendance') {
        if (m[4] !== '–') p.att.add(key);
        any = true;
        continue;
      }
      if (m[1] === 'incentive') continue;
      any = true;
      if (m[4] === '–') {
        p.boxes.delete(key);
        p.removed.add(key);
        continue;
      }
      p.removed.delete(key);
      p.boxes.add(key);
    }
    if (any) {
      p.last = Math.max(p.last, Number(l.at));
      if (!last || Number(l.at) > last.at) last = { by, at: Number(l.at) };
    }
  }
  const out = Object.keys(days)
    .sort()
    .reverse()
    .map((day) => ({
      day,
      people: Object.values(days[day])
        .map((p) => {
          const keys = [...p.boxes].map((k) => k.split('|'));
          return {
            by: p.by,
            boxes: keys.length,
            looms: new Set(keys.map((k) => k[1])).size,
            dates: [...new Set(keys.map((k) => k[0]))].sort(),
            att: p.att.size,
            removed: p.removed.size,
            last: p.last,
          };
        })
        .filter((p) => p.boxes || p.att || p.removed)
        .sort((a, b) => b.last - a.last),
    }))
    .filter((d) => d.people.length);
  return { last, days: out };
}
