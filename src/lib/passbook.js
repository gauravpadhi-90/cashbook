// The jacquard passbook in the P&L: bank payments by category, a linked OD account's amount used and
// interest, and which EMIs the bank shows as paid. Money in paise unless named rupees.
import { rowView, catType } from './statement.js';
import { addDays, monthKey, shiftMonth } from './dates.js';

// Bank categories that count as a P&L cost unless switched: money out, except what is counted
// elsewhere (salary and wages in the Salary app, electricity from the meter, rent and fixed costs in
// the expense list, loans in the Loans tab) or isn't a cost here (purchases, tax, personal).
const OFF = new Set(['Purchase', 'Salary', 'Wages', 'Electricity', 'Rent', 'Loan EMI', 'Loan interest', 'Tax & GST', 'Personal']);
export function bankCatOn(cat, bankCats = {}, custom = {}) {
  if (!cat || catType(cat, custom) !== 'out') return false;
  if (bankCats && cat in bankCats) return !!bankCats[cat];
  return !OFF.has(cat);
}

// rows: [{ ...row, acct }] of jacquard accounts. → { items: P&L bank items, uncategorised: { date: n } }
export function passbookCosts(g, rows, bankCats = {}) {
  const items = [];
  const uncategorised = {};
  for (const r of rows) {
    const v = rowView(r, g);
    if (!v.cat) {
      if (r.dr > 0) uncategorised[r.date] = (uncategorised[r.date] || 0) + 1;
      continue;
    }
    if (!bankCatOn(v.cat, bankCats, g.cats)) continue;
    const amount = (r.dr || 0) - (r.cr || 0);
    if (!amount) continue;
    items.push({
      id: 'pb-' + r.id,
      date: r.date,
      name: v.party || r.text.slice(0, 40) || 'Bank payment',
      amount: amount / 100,
      note: v.cat + (v.guessed ? ' (guess)' : '') + ' · passbook',
      source: 'passbook',
    });
  }
  return { items, uncategorised };
}

// An interest debit in the first five days of a month is for the month before.
export const interestMonth = (date) => (Number(date.slice(8)) <= 5 ? shiftMonth(monthKey(date), -1) : monthKey(date));

// A CC/OD loan linked to an OD account: the amount used from its last statement, and each month's
// interest from its rows in the Loan interest category. Months typed by hand stay as typed.
export function odEvents(loan, g, rowsByAcct) {
  const out = {};
  const accounts = (g && g.accounts) || {};
  const typed = new Set(Object.values(loan.events || {}).filter((e) => e.type === 'interest').map((e) => e.month));
  for (const [id, a] of Object.entries(accounts)) {
    if (a.loan !== loan.id) continue;
    if (a.last && a.last.bal != null) out['bank-used-' + id] = { type: 'used', date: a.last.date, amount: Math.max(0, -a.last.bal) / 100, auto: true };
    const months = {};
    for (const r of rowsByAcct[id] || []) {
      if (!(r.dr > 0) || rowView(r, g).cat !== 'Loan interest') continue;
      const m = interestMonth(r.date);
      months[m] = (months[m] || 0) + r.dr;
    }
    for (const [m, p] of Object.entries(months)) if (!typed.has(m)) out['bank-int-' + id + '-' + m] = { type: 'interest', month: m, amount: p / 100, auto: true };
  }
  return out;
}

// Payments the bank shows for each loan: rows whose party is linked to that loan. → { loanId: [{ date, amount }] }
export function loanPayments(g, rows) {
  const out = {};
  const parties = (g && g.parties) || {};
  for (const r of rows) {
    if (!(r.dr > 0)) continue;
    const v = rowView(r, g);
    const loan = v.party && parties[v.party] && parties[v.party].loan;
    if (loan) (out[loan] = out[loan] || []).push({ date: r.date, amount: r.dr });
  }
  return out;
}

// Was this EMI paid, as the bank shows it? Within 3 days before to 7 days after, ±₹1.
export function emiSeen(pays, date, amount) {
  return (pays || []).some((p) => p.date >= addDays(date, -3) && p.date <= addDays(date, 7) && Math.abs(p.amount - amount) <= 100);
}
