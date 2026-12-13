// Excel sheets for the web app's reports and its sales pages (money in rupees, from paise).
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
      name: 'Beam beran soon',
      widths: [12, 14, 10, 12, 12, 12, 12, 12, 16, 22],
      rows: [
        [B(title)],
        [],
        [B('Loom'), B('Beam'), B('Beam no.'), B('Beam meters'), B('Woven'), B('Left'), B('A day'), B('Days left'), B('Beran by'), B('When')],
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

// ---- Sales pages (money columns in rupees) ----
const R = (p) => (p == null ? '' : p / 100);

export function challanSheets(rows, title, money) {
  const head = ['Date', 'Challan', 'Party', 'Sarees', 'Qualities', ...(money ? ['Amount'] : []), 'Bill no.', 'Bill date', 'Days waiting'].map(B);
  const body = rows.map((r) => [shortDate(r.date), r.no, r.party, r.sarees, r.qualities, ...(money ? [r.missing ? 'No price' : R(r.amount)] : []), r.billNo, r.billDate ? shortDate(r.billDate) : '', r.billed ? '' : r.waited]);
  const sarees = rows.reduce((s, r) => s + r.sarees, 0);
  const amount = rows.reduce((s, r) => s + (r.amount || 0), 0);
  const total = [B('Total'), B(rows.length + ' challans'), '', B(sarees), '', ...(money ? [B(R(amount))] : []), '', '', ''];
  return [{ name: 'Challans', widths: [11, 10, 26, 9, 40, ...(money ? [14] : []), 12, 11, 12], money: money ? [5] : [], rows: [[B(title)], [], head, ...body, total] }];
}

export function billSheets(rows, title) {
  const head = ['Date', 'Bill no.', 'Party', 'Challans', 'Sarees', 'Before GST', 'GST', 'Total', 'Vyapar total', 'Check'].map(B);
  const word = { match: 'Matches', differs: 'Differs', 'no-price': 'Price missing', '': 'Not typed' };
  const body = rows.map((r) => [shortDate(r.date), r.no, r.party, r.challanNos, r.sarees, R(r.base), R(r.gst), R(r.total), r.vyapar == null ? '' : r.vyapar, word[r.check] + (r.check === 'differs' ? ' by ' + Math.round(r.diff / 100) : '')]);
  const t = (k) => rows.reduce((s, r) => s + (r[k] || 0), 0);
  const total = [B('Total'), B(rows.length + ' bills'), '', '', B(t('sarees')), B(R(t('base'))), B(R(t('gst'))), B(R(t('total'))), '', ''];
  return [{ name: 'Bills', widths: [11, 11, 26, 22, 9, 14, 12, 14, 14, 16], money: [5, 6, 7, 8], rows: [[B(title)], [], head, ...body, total] }];
}

export function partySheets(rows, title, money) {
  const head = ['Party', 'Challans', 'Sarees', ...(money ? ['Worth', 'Billed', 'Not billed'] : []), 'Waiting now', 'Oldest waiting (days)', 'Bills', 'Last bill'].map(B);
  const body = rows.map((r) => [r.party, r.challans, r.sarees, ...(money ? [R(r.amount), R(r.billedAmount), R(r.notBilledAmount)] : []), r.waiting, r.oldest == null ? '' : r.oldest, r.bills, r.lastBill ? shortDate(r.lastBill) : '']);
  return [{ name: 'Parties', widths: [28, 10, 9, ...(money ? [14, 14, 14] : []), 12, 12, 8, 11], money: money ? [3, 4, 5] : [], rows: [[B(title)], [], head, ...body] }];
}

// months: pnlMonths() rows; withBills: the "challans at party prices" columns too.
export function pnlYearSheets(months, title, withBills, monthName) {
  const head = ['Month', 'Days', 'Meters', 'Earning', 'Costs', 'Profit', 'Profit a meter', ...(withBills ? ['Challans at party prices', 'Profit by bills'] : [])].map(B);
  const body = months.map((m) => [monthName(m.month) + (m.part ? ' (so far)' : ''), m.days, m.totals.meters, R(m.totals.earning), R(m.totals.cost), R(m.totals.result), m.perMeter ? R(m.perMeter.result) : '', ...(withBills ? [m.billed ? R(m.billed.base) : '', m.billed ? R(m.billed.result) : ''] : [])]);
  const t = (f) => months.reduce((s, m) => s + (f(m) || 0), 0);
  const meters = t((m) => m.totals.meters);
  const profit = t((m) => m.totals.result);
  const total = [B('Total'), B(t((m) => m.days)), B(meters), B(R(t((m) => m.totals.earning))), B(R(t((m) => m.totals.cost))), B(R(profit)), B(meters ? R(Math.round(profit / meters)) : ''), ...(withBills ? [B(R(t((m) => m.billed && m.billed.base))), B(R(t((m) => m.billed && m.billed.result)))] : [])];
  return [{ name: 'P&L by month', widths: [18, 7, 11, 14, 14, 14, 13, ...(withBills ? [18, 15] : [])], money: [3, 4, 5, 6, 7, 8], rows: [[B(title)], [], head, ...body, total] }];
}
