// Excel sheets for the web app's reports (meters and counts only, no money).
import { dayShort, shortDate } from './dates.js';
import { STOP_WORDS } from './today.js';

const B = (v) => ({ v, bold: true });
const stopsText = (stops) =>
  Object.entries(stops || {})
    .map(([r, n]) => (STOP_WORDS[r] || r) + ' ' + n)
    .join(', ');

export function productionSheets(p, title) {
  const head = [B('Loom'), ...p.dates.map((d) => B(dayShort(d))), B('Total'), B('Stopped days')];
  const looms = p.looms.map((l) => [l.name, ...l.byDay, l.total, stopsText(l.stops)]);
  const total = [B('Total'), ...p.dayTotals.map(B), B(p.total), ''];
  return [
    { name: 'By loom', widths: [14, ...p.dates.map(() => 11), 11, 26], rows: [[B(title)], [], head, ...looms, total] },
    { name: 'By design', widths: [28, 12], rows: [[B('Design'), B('Meters')], ...p.designs.map((d) => [d.name, d.meters]), [B('Total'), B(p.total)]] },
    { name: 'By worker', widths: [24, 12, 12], rows: [[B('Worker'), B('Meters'), B('Days')], ...p.workers.map((w) => [w.name, w.meters, w.days])] },
  ];
}

export function scorecardSheets(s, title) {
  return [
    {
      name: 'Loom workers',
      widths: [6, 24, 12, 10, 14, 30],
      rows: [
        [B(title)],
        [],
        [B('Rank'), B('Worker'), B('Meters'), B('Days'), B('Meters a day'), B('Looms')],
        ...s.weavers.map((r, i) => [i + 1, r.name, r.meters, r.days, r.perDay, r.looms.map((l) => l.name + ' ' + l.meters).join(', ')]),
      ],
    },
    {
      name: 'Staff attendance',
      widths: [24, 10, 10, 10],
      rows: [[B('Staff'), B('Present'), B('Half day'), B('Absent')], ...s.staff.map((r) => [r.name, r.present, r.half, r.absent])],
    },
  ];
}

export function forecastSheets(list, title, words) {
  return [
    {
      name: 'Beams finishing',
      widths: [12, 14, 10, 12, 12, 12, 12, 12, 16, 22],
      rows: [
        [B(title)],
        [],
        [B('Loom'), B('Beam'), B('Beam no.'), B('Beam meters'), B('Woven'), B('Left'), B('A day'), B('Days left'), B('Finish by'), B('When')],
        ...list.map((f) => [f.machineName, f.name, f.beamNo, f.total || '', f.woven, f.left ?? '', f.perDay || '', f.daysLeft ?? '', f.finish ? shortDate(f.finish) : '', words(f)]),
      ],
    },
  ];
}

export function unbilledSheets(u, title) {
  return [
    {
      name: 'Not billed',
      widths: [12, 12, 30, 10, 12],
      rows: [
        [B(title)],
        [],
        [B('Challan no.'), B('Date'), B('Party'), B('Sarees'), B('Days waiting')],
        ...u.list.map((c) => [c.no, shortDate(c.date), c.party, Number(c.sarees) || 0, c.waited]),
        [B('Total'), '', '', B(u.sarees), ''],
      ],
    },
    {
      name: 'By party',
      widths: [30, 10, 10, 12, 14],
      rows: [[B('Party'), B('Challans'), B('Sarees'), B('Oldest'), B('Days waiting')], ...u.parties.map((p) => [p.party, p.challans, p.sarees, shortDate(p.oldest), p.waited])],
    },
  ];
}
