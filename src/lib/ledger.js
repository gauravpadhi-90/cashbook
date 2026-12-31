// All money maths for the cashbook. Amounts are kept in paise (whole numbers)
// while calculating, so there are no rounding surprises.

import { addDays, daysBetween, monthDays, weekday } from './dates.js';

export const OTHER_UNIT = { jacquard: 'viscose', viscose: 'jacquard' };

export const UNITS = {
  jacquard: { id: 'jacquard', name: 'Jacquard Saree', short: 'Jacquard' },
  viscose: { id: 'viscose', name: 'Viscose RFD', short: 'Viscose' },
};
export const UNIT_IDS = ['jacquard', 'viscose'];

export const DENOMS = [500, 200, 100, 50, 20, 10];

export const CATEGORIES = {
  in: ['Cash sales', 'Party payment', 'Bank withdrawal', 'Scrap sale', 'Other income'],
  out: ['Salary', 'Wages', 'Tea & food', 'Transport', 'Repairs', 'Electricity', 'Bank deposit', 'Party payment', 'Given to supervisor', 'Other'],
};

// Cash handed to the supervisor (the owner's ask, 31 Dec 2026): it leaves the cash in hand like any
// cash out, but it isn't an expense. What he spends from it is typed from his notebook into the
// supervisor cash book (books/{unit}/supCash), and only those spends count in the P&L.
export const SUP_GIVE = 'Given to supervisor';
export const isSupGive = (e) => !!e && e.type === 'out' && !e.transferId && String(e.category || '').trim().toLowerCase() === SUP_GIVE.toLowerCase();

// Given (cash outs with that category), spent (his spends) and what he should still have, in paise.
export function supCash(entries, spends) {
  let given = 0;
  let spent = 0;
  for (const e of entries || []) if (!e.deleted && isSupGive(e)) given += toPaise(e.amount);
  for (const s of spends || []) if (!s.deleted) spent += toPaise(s.amount);
  return { given, spent, left: given - spent };
}

export function toPaise(rupees) {
  const n = Number(rupees);
  if (!isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function fromPaise(paise) {
  return paise / 100;
}

// "₹1,23,456.50" (Indian digit grouping).
export function rupees(paise, { sign = false } = {}) {
  const neg = paise < 0;
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  let s = String(whole);
  if (s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    s = rest + ',' + last3;
  }
  if (frac) s += '.' + (frac < 10 ? '0' : '') + frac;
  const prefix = neg ? '-' : sign && paise > 0 ? '+' : '';
  return prefix + '₹' + s;
}

function startFor(settings) {
  return settings && settings.startDate ? settings.startDate : '0000-00-00';
}

function openingFor(settings) {
  return settings ? toPaise(settings.openingBalance || 0) : 0;
}

// Money in and out on one date.
export function dayFlow(entries, date) {
  let cashIn = 0;
  let cashOut = 0;
  for (const e of entries) {
    if (e.date !== date) continue;
    if (e.type === 'in') cashIn += toPaise(e.amount);
    else cashOut += toPaise(e.amount);
  }
  return { cashIn, cashOut };
}

// Cash the book says we hold at the END of a date.
export function closingOn(entries, settings, date) {
  const start = startFor(settings);
  let total = openingFor(settings);
  for (const e of entries) {
    if (e.date < start || e.date > date) continue;
    total += (e.type === 'in' ? 1 : -1) * toPaise(e.amount);
  }
  return total;
}

export function openingOn(entries, settings, date) {
  const start = startFor(settings);
  if (date <= start) return openingFor(settings);
  return closingOn(entries, settings, addDays(date, -1));
}

export function hasCashOut(entries, date) {
  return entries.some((e) => e.date === date && e.type === 'out');
}

// Today can be closed once there is a cash expense, or "no expense" is confirmed.
export function canCloseDay(entries, date, noExpense) {
  return hasCashOut(entries, date) || !!noExpense;
}

// counts: { 500: 3, 200: 0, ... }, coins: rupees in coins
export function countTotal(counts, coins = 0) {
  let total = 0;
  for (const d of DENOMS) total += d * Math.max(0, Math.floor(Number((counts || {})[d]) || 0)) * 100;
  return total + Math.max(0, toPaise(coins));
}

// difference > 0: more cash than the book; < 0: cash is short.
export function compareCash(countedPaise, bookPaise) {
  const diff = countedPaise - bookPaise;
  return { diff, state: diff === 0 ? 'match' : diff > 0 ? 'extra' : 'short' };
}

// Status of one date for the habit calendar.
// perfect = counted and matched, diff = counted with a difference,
// missed = not counted and the day is over, pending = today not counted yet.
export function dayStatus(date, days, today, startDate) {
  if (date > today) return 'future';
  if (date < startDate) return 'before';
  const d = days[date];
  if (d && d.countedAt) return d.difference === 0 ? 'perfect' : 'diff';
  return date === today ? 'pending' : 'missed';
}

export function isCounted(days, date) {
  const d = days[date];
  return !!(d && d.countedAt);
}

// current: counted days in a row ending today (or yesterday while today is still open).
// best: the longest run ever.
export function streaks(days, today, startDate) {
  if (!startDate || today < startDate) return { current: 0, best: 0, perfect: 0 };
  let best = 0;
  let run = 0;
  let perfect = 0;
  const total = daysBetween(startDate, today);
  for (let i = 0; i <= total; i++) {
    const date = addDays(startDate, i);
    if (isCounted(days, date)) {
      run += 1;
      if (days[date].difference === 0) perfect += 1;
      if (run > best) best = run;
    } else if (date !== today) {
      run = 0;
    }
  }
  // run now holds the streak ending today, or yesterday if today is not counted yet.
  return { current: run, best, perfect };
}

export function monthStats(days, monthKeyStr, today, startDate) {
  let counted = 0;
  let perfect = 0;
  let missed = 0;
  for (const date of monthDays(monthKeyStr)) {
    const s = dayStatus(date, days, today, startDate);
    if (s === 'perfect') {
      counted += 1;
      perfect += 1;
    } else if (s === 'diff') counted += 1;
    else if (s === 'missed') missed += 1;
  }
  return { counted, perfect, missed };
}

// Calendar cells for a month: leading blanks (Sunday first) then each date.
export function monthGrid(monthKeyStr) {
  const list = monthDays(monthKeyStr);
  const blanks = weekday(list[0]);
  const cells = [];
  for (let i = 0; i < blanks; i++) cells.push(null);
  return cells.concat(list);
}

// The entries still in the book. Deleted ones wait in the bin and count nowhere: not in a balance,
// a list, a total or an Excel.
export function liveEntries(entries) {
  return (entries || []).filter((e) => e && !e.deleted);
}

export function sortEntries(entries) {
  return entries.slice().sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return (a.createdAt || 0) - (b.createdAt || 0);
  });
}

// Categories seen before, newest usage first, topped up with the defaults.
export function categorySuggestions(entries, type) {
  const seen = [];
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e.transferId || e.fix) continue;
    if (e.type === type && e.category && !seen.includes(e.category)) seen.push(e.category);
  }
  for (const c of CATEGORIES[type]) if (!seen.includes(c)) seen.push(c);
  return seen;
}

export function validateEntry(entry, { startDate, today }) {
  const amount = toPaise(entry.amount);
  if (!(amount > 0)) return 'Enter an amount.';
  if (entry.type !== 'in' && entry.type !== 'out') return 'Choose cash in or cash out.';
  if (!entry.date) return 'Choose a date.';
  if (entry.date > today) return 'The date cannot be in the future.';
  if (startDate && entry.date < startDate) return 'The date is before this cashbook started.';
  if (!String(entry.category || '').trim()) return 'Choose a category.';
  return '';
}

// ---- Typo guards ----

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function upTo99(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
}

function upTo999(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? ONES[h] + ' hundred' : '', r ? upTo99(r) : ''].filter(Boolean).join(' ');
}

// Indian system: crore, lakh, thousand.
function indianWords(n) {
  if (n === 0) return '';
  const parts = [];
  if (n >= 10000000) {
    parts.push(indianWords(Math.floor(n / 10000000)) + ' crore');
    n %= 10000000;
  }
  if (n >= 100000) {
    parts.push(upTo99(Math.floor(n / 100000)) + ' lakh');
    n %= 100000;
  }
  if (n >= 1000) {
    parts.push(upTo99(Math.floor(n / 1000)) + ' thousand');
    n %= 1000;
  }
  if (n) parts.push(upTo999(n));
  return parts.join(' ');
}

// 5000050 paise -> "Fifty thousand rupees and fifty paise"
export function amountInWords(paise) {
  const abs = Math.round(Math.abs(paise));
  const r = Math.floor(abs / 100);
  const p = abs % 100;
  let s = r ? indianWords(r) + (r === 1 ? ' rupee' : ' rupees') : '';
  if (p) s += (s ? ' and ' : '') + upTo99(p) + ' paise';
  if (!s) s = 'zero rupees';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// The lowest closing balance from a date up to today (to warn about a balance below zero).
export function lowestBalance(entries, settings, fromDate, today) {
  const start = startFor(settings);
  const from = fromDate < start ? start : fromDate;
  if (from > today) return null;
  let bal = openingOn(entries, settings, from);
  const flows = {};
  for (const e of entries) {
    if (e.date < from || e.date > today) continue;
    flows[e.date] = (flows[e.date] || 0) + (e.type === 'in' ? 1 : -1) * toPaise(e.amount);
  }
  let low = null;
  for (let d = from; d <= today; d = addDays(d, 1)) {
    bal += flows[d] || 0;
    if (low === null || bal < low.balance) low = { date: d, balance: bal };
  }
  return low;
}

// How far the counted cash of a day is from the book now (after any later edits).
// Negative: cash is short; positive: extra cash.
export function gapNow(entries, settings, date, record) {
  if (!record || !record.countedAt) return 0;
  return record.counted - closingOn(entries, settings, date);
}

// ---- Search ----

export function searchEntries(entries, query, limit = 100) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const num = q.replace(/[₹,\s]/g, '');
  const want = /^\d+(\.\d+)?$/.test(num) ? toPaise(num) : null;
  const hits = entries.filter((e) => {
    if (want !== null && toPaise(e.amount) === want) return true;
    return [e.category, e.note, e.by].join(' ').toLowerCase().includes(q);
  });
  hits.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.createdAt || 0) - (a.createdAt || 0)));
  return hits.slice(0, limit);
}

// ---- Monthly report ----

export function monthReport(entries, settings, days, monthKeyStr, today) {
  const start = startFor(settings);
  const dates = monthDays(monthKeyStr).filter((d) => d >= start && d <= today);
  const inMonth = sortEntries(entries.filter((e) => e.date.slice(0, 7) === monthKeyStr && e.date >= start && e.date <= today));
  const cats = { in: {}, out: {} };
  const flow = {};
  let cashIn = 0;
  let cashOut = 0;
  for (const e of inMonth) {
    const p = toPaise(e.amount);
    const f = (flow[e.date] = flow[e.date] || { cashIn: 0, cashOut: 0 });
    if (e.type === 'in') {
      cashIn += p;
      f.cashIn += p;
    } else {
      cashOut += p;
      f.cashOut += p;
    }
    const c = (cats[e.type][e.category] = cats[e.type][e.category] || { category: e.category, total: 0, count: 0 });
    c.total += p;
    c.count += 1;
  }
  const byTotal = (o) => Object.values(o).sort((a, b) => b.total - a.total);
  const opening = dates.length ? openingOn(entries, settings, dates[0]) : 0;
  let bal = opening;
  const daily = dates.map((date) => {
    const f = flow[date] || { cashIn: 0, cashOut: 0 };
    const open = bal;
    bal += f.cashIn - f.cashOut;
    const rec = days[date];
    const counted = !!(rec && rec.countedAt);
    return {
      date,
      opening: open,
      cashIn: f.cashIn,
      cashOut: f.cashOut,
      closing: bal,
      counted: counted ? rec.counted : null,
      difference: counted ? rec.difference : null,
      reason: (rec && rec.reason) || '',
      status: dayStatus(date, days, today, start),
    };
  });
  return {
    month: monthKeyStr,
    empty: dates.length === 0,
    opening,
    cashIn,
    cashOut,
    closing: bal,
    catsIn: byTotal(cats.in),
    catsOut: byTotal(cats.out),
    daily,
    entries: inMonth,
  };
}

// ---- Accounting list (cash book register) ----

// Entries of a period with the cash balance after each one, newest first.
// Filters (type, category) hide rows, but every balance stays the true cash balance.
export function ledgerList(entries, settings, { from, to, type = 'all', category = '' }) {
  const start = startFor(settings);
  const f = from < start ? start : from;
  const opening = openingOn(entries, settings, f);
  const inRange = sortEntries(entries.filter((e) => e.date >= f && e.date <= to && e.date >= start));
  let bal = opening;
  let totalIn = 0;
  let totalOut = 0;
  const rows = [];
  const categories = new Set();
  for (const e of inRange) {
    const p = toPaise(e.amount);
    bal += e.type === 'in' ? p : -p;
    if (type !== 'all' && e.type !== type) continue;
    categories.add(e.category);
    if (category && e.category !== category) continue;
    rows.push({ entry: e, balance: bal });
    if (e.type === 'in') totalIn += p;
    else totalOut += p;
  }
  return {
    from: f,
    to,
    empty: f > to,
    opening,
    closing: bal,
    totalIn,
    totalOut,
    rows: rows.reverse(),
    categories: [...categories].sort((a, b) => a.localeCompare(b)),
  };
}
