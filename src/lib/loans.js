// The jacquard unit's loans, for the P&L app's Loans tab and its P&L.
// Money is kept in paise while calculating; people type rupees.
//
// Four kinds:
// - EMI loan: started from the balance on a date (the loan amount for a new loan), the yearly
//   rate, the EMI and the next EMI date. The bank auto-debits, so every EMI up to today counts as
//   paid, unless marked not paid (bounce). Each EMI is split into interest (balance × rate ÷ 12)
//   and principal. Part payments, rate changes and the bank's outstanding (the difference goes
//   into this or last month's interest) are added from a date.
// - Credit card loan: an EMI loan billed on the card (rate a month or a year). The card adds GST
//   (18%) on each EMI's interest: it is paid with the EMI and counts with the interest.
// - CC / OD: typed by hand: the amount used from a date, and each month's interest.
// - Gold loan and hand loan: interest by the day on what is still owed (simple interest);
//   payments (principal and interest) and more money taken are added as they happen.
import { addDays, daysBetween, monthKey, shiftMonth, lastDayOfMonth, monthDays } from './dates.js';
import { toPaise } from './ledger.js';

export const LOAN_TYPES = { emi: 'EMI loan', card: 'Credit card loan', cc: 'CC / OD', gold: 'Gold loan', hand: 'Hand loan' };
export const CARD_GST = 18;

// The GST % on a loan's interest: only credit card loans have it (18% unless typed otherwise).
export function gstOf(loan) {
  if (!loan || loan.type !== 'card') return 0;
  const g = loan.gst;
  return g === undefined || g === null || g === '' ? CARD_GST : Number(g) || 0;
}

// What a rate costs in a year, GST included, to one decimal (1.25% a month + 18% GST = 17.7%).
export function yearlyCost(rate, unit, gst = 0) {
  const year = (Number(rate) || 0) * (unit === 'month' ? 12 : 1);
  return Math.round(year * (1 + (Number(gst) || 0) / 100) * 10) / 10;
}
const MAX_EMIS = 600;

const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true });
const eventsOf = (loan) =>
  Object.entries((loan && loan.events) || {})
    .map(([id, e]) => ({ id, ...e }))
    .filter((e) => e && e.type);

// The same day of the month n months later (the 31st becomes the month's last day).
export function addMonths(date, n) {
  const day = Number(date.slice(8));
  const mk = shiftMonth(date.slice(0, 7), n);
  const last = Number(lastDayOfMonth(mk).slice(8));
  return mk + '-' + String(Math.min(day, last)).padStart(2, '0');
}

// ---- EMI loans ----

// Order of things on the same date: a rate change first, then the EMI, a late payment, a part
// payment, and last the bank's outstanding (read after that day's EMI).
const ORDER = { rate: 0, late: 2, part: 3, outstanding: 4 };

// Every EMI and change of an EMI loan (or credit card loan) in date order, the past as it happened
// and the future as planned. rows: { date, kind: 'emi' | 'bounce' | 'late' | 'part' | 'adjust' |
// 'rate', amount (the EMI, without GST), interest, gst, principal, balance, future, month? }
export function emiSchedule(loan, today) {
  const start = loan.asOf || '0000-00-00';
  const events = eventsOf(loan)
    .filter((e) => e.date && e.date >= start && e.type in ORDER)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : ORDER[a.type] - ORDER[b.type]));
  const bounced = new Set(eventsOf(loan).filter((e) => e.type === 'bounce').map((e) => e.date));
  const lateFor = new Set(events.filter((e) => e.type === 'late').map((e) => e.emi));
  // Rates are kept as typed; the maths uses % a year (a credit card loan may be typed a month).
  const yearOf = (r, unit) => (Number(r) || 0) * ((unit || loan.rateUnit) === 'month' ? 12 : 1);
  const g = gstOf(loan);
  const gstOn = (interest) => (g && interest > 0 ? Math.round((interest * g) / 100) : 0);
  let balance = toPaise(loan.balance);
  let rate = yearOf(loan.rate);
  let emi = toPaise(loan.emi);
  const left = Number(loan.left) > 0 ? Math.round(Number(loan.left)) : null;
  const rows = [];
  let tooSmall = false;
  let k = 0;
  let ei = 0;
  const pay = (date, kind, extra) => {
    const interest = Math.round((balance * rate) / 1200);
    let principal = emi - interest;
    if (principal <= 0) tooSmall = true;
    principal = Math.max(0, Math.min(principal, balance));
    balance -= principal;
    rows.push({ date, kind, amount: interest + principal, interest, gst: gstOn(interest), principal, balance, future: date > today, ...extra });
  };
  for (;;) {
    const more = balance > 0 && (left === null || k < left) && k < MAX_EMIS && loan.next;
    const emiDate = more ? addMonths(loan.next, k) : null;
    const e = events[ei];
    if (e && (!emiDate || e.date < emiDate || (e.date === emiDate && ORDER[e.type] < 1))) {
      ei += 1;
      if (e.type === 'rate') {
        rate = yearOf(e.rate, e.unit);
        if (Number(e.emi) > 0) emi = toPaise(e.emi);
        rows.push({ date: e.date, kind: 'rate', rate: Number(e.rate) || 0, unit: e.unit || loan.rateUnit || 'year', emi, balance, future: e.date > today });
      } else if (e.type === 'late') {
        if (balance > 0) pay(e.date, 'late', { for: e.emi });
      } else if (e.type === 'part') {
        const p = Math.min(balance, toPaise(e.amount));
        balance -= p;
        rows.push({ date: e.date, kind: 'part', amount: p, interest: 0, principal: p, balance, future: e.date > today, id: e.id });
      } else if (e.type === 'outstanding') {
        const was = balance;
        balance = toPaise(e.amount);
        const month = e.into === 'last' ? shiftMonth(monthKey(e.date), -1) : monthKey(e.date);
        rows.push({ date: e.date, kind: 'adjust', amount: 0, interest: balance - was, principal: 0, was, balance, month, future: e.date > today, id: e.id });
      }
      continue;
    }
    if (!emiDate) break;
    k += 1;
    if (emiDate <= today && bounced.has(emiDate)) {
      rows.push({ date: emiDate, kind: 'bounce', amount: emi, interest: 0, principal: 0, balance, future: false, paid: lateFor.has(emiDate) });
      continue;
    }
    // The last of the EMIs left clears what is still owed.
    if (left !== null && k === left && balance > 0) {
      const interest = Math.round((balance * rate) / 1200);
      const principal = balance;
      balance = 0;
      rows.push({ date: emiDate, kind: 'emi', amount: interest + principal, interest, gst: gstOn(interest), principal, balance, future: emiDate > today });
      continue;
    }
    pay(emiDate, 'emi');
  }
  return { rows, tooSmall: tooSmall && balance > 0 };
}

// What an EMI loan comes to: balance today, the next EMI, EMIs left, the end date, EMIs not paid,
// the rate now, and the interest (and GST) and principal of each month (EMIs are counted in the
// month they fall in).
export function emiFigures(loan, today) {
  const { rows, tooSmall } = emiSchedule(loan, today);
  let balance = toPaise(loan.balance);
  for (const r of rows) if (r.date <= today) balance = r.balance;
  const futureEmis = rows.filter((r) => r.kind === 'emi' && r.future);
  const interest = {};
  const gst = {};
  const principal = {};
  const principalOn = {};
  const add = (o, k, v) => {
    if (v) o[k] = (o[k] || 0) + v;
  };
  for (const r of rows) {
    if (r.kind === 'emi' || r.kind === 'late') {
      add(interest, monthKey(r.date), r.interest);
      add(gst, monthKey(r.date), r.gst);
      add(principal, monthKey(r.date), r.principal);
    } else if (r.kind === 'adjust') add(interest, r.month, r.interest);
    else if (r.kind === 'part') add(principalOn, r.date, r.principal);
  }
  const lastEmi = rows.filter((r) => r.kind === 'emi').slice(-1)[0];
  const lastRate = rows.filter((r) => r.kind === 'rate' && r.date <= today).slice(-1)[0];
  return {
    balance,
    next: futureEmis[0] || null,
    emisLeft: futureEmis.length,
    end: lastEmi ? lastEmi.date : null,
    overdue: rows.filter((r) => r.kind === 'bounce' && !r.paid),
    interest,
    gst,
    principal,
    principalOn,
    rateNow: lastRate ? { rate: lastRate.rate, unit: lastRate.unit } : { rate: Number(loan.rate) || 0, unit: loan.rateUnit || 'year' },
    rows,
    tooSmall,
  };
}

// The EMI that would repay a balance in n months at a yearly rate (for the add-loan form).
export function emiFor(balanceRupees, ratePerYear, months) {
  const p = Number(balanceRupees);
  const n = Math.round(Number(months));
  const r = Number(ratePerYear) / 1200;
  if (!(p > 0) || !(n > 0)) return 0;
  if (!r) return Math.round(p / n);
  return Math.round((p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
}

// ---- CC / OD: typed by hand ----

export function ccFigures(loan, today) {
  const ev = eventsOf(loan);
  const used = ev.filter((e) => e.type === 'used' && e.date && e.date <= today).sort((a, b) => (a.date < b.date ? -1 : 1));
  const interest = {};
  for (const e of ev) if (e.type === 'interest' && e.month) interest[e.month] = (interest[e.month] || 0) + toPaise(e.amount);
  const last = used.slice(-1)[0];
  return { balance: last ? toPaise(last.amount) : 0, usedOn: last ? last.date : null, limit: toPaise(loan.limit), interest, principal: {}, principalOn: {} };
}

// ---- Gold loans and hand loans: interest by the day on what is still owed ----

// Yearly rate in %: hand loans may be in "₹ per ₹100 a month".
export const yearlyRate = (loan) => (loan.rateUnit === 'month' ? Number(loan.rate) * 12 : Number(loan.rate)) || 0;

export function simpleFigures(loan, today, upTo = today) {
  const ev = eventsOf(loan).filter((e) => e.date);
  const changes = {};
  for (const e of ev) {
    if (e.type === 'more') changes[e.date] = (changes[e.date] || 0) + toPaise(e.amount);
    if (e.type === 'pay') changes[e.date] = (changes[e.date] || 0) - toPaise(e.principal || 0);
  }
  const from = loan.date;
  const rate = yearlyRate(loan);
  const daily = {};
  const principalOn = {};
  for (const e of ev) if (e.type === 'pay' && Number(e.principal) > 0) principalOn[e.date] = (principalOn[e.date] || 0) + toPaise(e.principal);
  let balance = toPaise(loan.amount);
  let accrued = 0;
  if (from) {
    // Each day's interest is on what was owed at the start of that day.
    const end = upTo > today ? upTo : today;
    for (let d = from, i = 0; d <= end && i < 20000; d = addDays(d, 1), i += 1) {
      const owed = Math.max(0, balance);
      const di = Math.round((owed * rate) / 36500);
      if (di) daily[d] = di;
      if (d <= today) accrued += di;
      if (changes[d]) balance += changes[d];
    }
  }
  let paidInterest = 0;
  let principalPaid = 0;
  let taken = toPaise(loan.amount);
  for (const e of ev) {
    if (e.date > today) continue;
    if (e.type === 'pay') {
      paidInterest += toPaise(e.interest || 0);
      principalPaid += toPaise(e.principal || 0);
    }
    if (e.type === 'more') taken += toPaise(e.amount);
  }
  const owed = Math.max(0, taken - principalPaid);
  const interestDue = Math.max(0, accrued - paidInterest);
  return { balance: owed, interestDue, accrued, paidInterest, toClear: owed + interestDue, daily, principalOn, interest: {}, principal: {} };
}

// ---- All loans together ----

export function loanFigures(loan, today, upTo = today) {
  if (loan.type === 'emi' || loan.type === 'card') return { ...emiFigures(loan, today), kind: 'emi' };
  if (loan.type === 'cc') return { ...ccFigures(loan, today), kind: 'cc' };
  return { ...simpleFigures(loan, today, upTo), kind: loan.type };
}

// The loans kept in Firestore (pnl/l-<id> documents) as a list, in the order they were added.
export function loanList(items) {
  return (items || []).filter((x) => x && x.kind === 'loan' && !x.removed).sort((a, b) => (a.order || 0) - (b.order || 0) || byName(a, b));
}

// One day's loan interest and principal, loan by loan, for the P&L. Monthly amounts (EMI
// interest and principal, CC/OD interest) are spread over the days of their month; gold and hand
// loan interest counts by the day; part payments and repayments count on the day they are made.
// A credit card loan's GST is its own line next to its interest.
export function loanDay(loans, figures, date) {
  const dim = monthDays(monthKey(date)).length;
  const mk = monthKey(date);
  const interest = [];
  const principal = [];
  loans.forEach((loan, i) => {
    const f = figures[i];
    if (!f || (loan.closed && date > loan.closed)) return;
    let int = 0;
    let tax = 0;
    let pri = 0;
    if (f.kind === 'emi' || f.kind === 'cc') {
      int = Math.round((f.interest[mk] || 0) / dim);
      tax = f.gst ? Math.round((f.gst[mk] || 0) / dim) : 0;
      pri = Math.round((f.principal[mk] || 0) / dim) + (f.principalOn[date] || 0);
    } else {
      int = (f.daily && f.daily[date]) || 0;
      pri = f.principalOn[date] || 0;
    }
    if (int) interest.push({ name: loan.name, amount: int, note: LOAN_TYPES[loan.type] || '' });
    if (tax) interest.push({ name: loan.name + ' · GST', amount: tax, note: 'GST ' + gstOf(loan) + '% on its interest' });
    if (pri) principal.push({ name: loan.name, amount: pri, note: LOAN_TYPES[loan.type] || '' });
  });
  return { interest, principal };
}

// What to keep aside: EMIs in the next `days` days (with a card loan's GST; and EMIs not paid), and
// gold loans due by then.
export function dueSoon(loans, figures, today, days = 30) {
  const until = addDays(today, days);
  const out = [];
  loans.forEach((loan, i) => {
    const f = figures[i];
    if (!f) return;
    if (f.kind === 'emi') {
      for (const r of f.overdue) out.push({ loan, date: r.date, amount: r.amount, what: 'EMI not paid' });
      for (const r of f.rows) if (r.kind === 'emi' && r.date > today && r.date <= until) out.push({ loan, date: r.date, amount: r.amount + (r.gst || 0), gst: r.gst || 0, what: 'EMI' });
    } else if (f.kind === 'gold' && loan.due && loan.due <= until && f.toClear > 0) {
      out.push({ loan, date: loan.due, amount: f.toClear, what: loan.due < today ? 'Gold loan overdue' : 'Gold loan due' });
    }
  });
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}

// A loan that is fully repaid (shown at the bottom, not counted in what you owe).
export function isClosed(loan, f) {
  if (loan.closed) return true;
  if (f.kind === 'emi') return f.balance <= 0 && !f.overdue.length;
  if (f.kind === 'cc') return false;
  return f.toClear <= 0;
}

export function daysTo(today, date) {
  return daysBetween(today, date);
}
