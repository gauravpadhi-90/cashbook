// The monthly report as an Excel workbook: Summary, Entries and Daily sheets.
import { buildXlsx } from './xlsx.js';
import { ddmmyyyy, timeIST } from './dates.js';
import { toPaise } from './ledger.js';

const r = (paise) => Math.round(paise) / 100;
const STATUS = { perfect: 'Matched', diff: 'Difference', missed: 'Missed', pending: 'Not counted yet', before: '', future: '' };

export function reportSheets(report, unitName, monthName) {
  const summary = [
    ['Cashbook', unitName],
    ['Month', monthName],
    [],
    ['Opening cash', r(report.opening)],
    ['Cash in', r(report.cashIn)],
    ['Cash out', r(report.cashOut)],
    [{ v: 'Closing cash', bold: true }, { v: r(report.closing), bold: true }],
    [],
    [{ v: 'Cash in by category', bold: true }, { v: 'Amount', bold: true }, { v: 'Entries', bold: true }],
    ...report.catsIn.map((c) => [c.category, r(c.total), c.count]),
    [],
    [{ v: 'Cash out by category', bold: true }, { v: 'Amount', bold: true }, { v: 'Entries', bold: true }],
    ...report.catsOut.map((c) => [c.category, r(c.total), c.count]),
  ];
  const entries = [
    ['Date', 'Time added', 'Category', 'Note', 'Cash in', 'Cash out', 'Added by', 'Edited by', 'Bill photo'],
    ...report.entries.map((e) => [
      ddmmyyyy(e.date),
      e.addedAt ? timeIST(e.addedAt) : '',
      e.category,
      e.note || '',
      e.type === 'in' ? r(toPaise(e.amount)) : null,
      e.type === 'out' ? r(toPaise(e.amount)) : null,
      e.by || '',
      e.editedBy || '',
      e.photo || e.hasBill ? 'Yes' : '',
    ]),
  ];
  const daily = [
    ['Date', 'Opening', 'Cash in', 'Cash out', 'Closing', 'Cash counted', 'Difference', 'Count', 'Reason'],
    ...report.daily.map((d) => [
      ddmmyyyy(d.date),
      r(d.opening),
      r(d.cashIn),
      r(d.cashOut),
      r(d.closing),
      d.counted === null ? null : r(d.counted),
      d.difference === null ? null : r(d.difference),
      STATUS[d.status] || '',
      d.reason,
    ]),
  ];
  return [
    { name: 'Summary', widths: [24, 16, 10], money: [1], rows: summary },
    { name: 'Entries', widths: [12, 11, 22, 30, 14, 14, 12, 12, 10], money: [4, 5], rows: entries },
    { name: 'Daily', widths: [12, 14, 14, 14, 14, 14, 12, 16, 30], money: [1, 2, 3, 4, 5, 6], rows: daily },
  ];
}

export function reportWorkbook(report, unitName, monthName) {
  return buildXlsx(reportSheets(report, unitName, monthName));
}

// The list view as an Excel sheet, in the same order as on the screen (newest first).
export function listSheets(list, unitName, periodLabel) {
  const rows = [
    ['Cashbook', unitName],
    ['Period', periodLabel],
    [],
    [{ v: 'Date', bold: true }, { v: 'Time added', bold: true }, { v: 'Particulars', bold: true }, { v: 'Note', bold: true },
      { v: 'Cash in', bold: true }, { v: 'Cash out', bold: true }, { v: 'Balance', bold: true }, { v: 'Added by', bold: true }],
    [{ v: 'Closing balance', bold: true }, '', '', '', null, null, { v: r(list.closing), bold: true }],
    ...list.rows.map(({ entry: e, balance }) => [
      ddmmyyyy(e.date),
      e.addedAt ? timeIST(e.addedAt) : '',
      e.category,
      e.note || '',
      e.type === 'in' ? r(toPaise(e.amount)) : null,
      e.type === 'out' ? r(toPaise(e.amount)) : null,
      r(balance),
      e.by || '',
    ]),
    [{ v: 'Opening balance', bold: true }, '', '', '', null, null, { v: r(list.opening), bold: true }],
    [],
    [{ v: 'Total', bold: true }, '', '', '', { v: r(list.totalIn), bold: true }, { v: r(list.totalOut), bold: true }],
  ];
  return [{ name: 'Cash book', widths: [12, 11, 24, 30, 14, 14, 15, 12], money: [4, 5, 6], rows }];
}

export function listWorkbook(list, unitName, periodLabel) {
  return buildXlsx(listSheets(list, unitName, periodLabel));
}
