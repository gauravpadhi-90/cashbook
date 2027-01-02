// Soft copies of bills (the owner's ask, 3 Jan 2027): a photo or PDF of the bill on each expense, or
// "No bill" with a word on what it was for. An expense with no bill is fine: it is saved as usual and
// never asked about again.
//
// A record per bill, next to the expense it belongs to:
//   books/{unit}/bills/{id}   bills of cash expenses and of what the supervisor spent, and bills that
//                             wait for their payment (for: '')
//   bank/{unit}/bills/{id}    bills of bank and card payments
//   { for, none, why, supplier, no, date, amount, name, file: { state, id, size, mime, email, at }, by, email, at }
// for: which expense: 'c:<cash entry>', 's:<supervisor spend>' or 'b:<account>:<row>'.
// The file itself is in Google Drive › Tashi files › Bills › unit › month.
import { toPaise, isSupGive } from './ledger.js';
import { catType } from './statement.js';
import { billLimit, noBillCategory } from './cashchecks.js';
import { daysBetween, monthKey } from './dates.js';

// Bills are kept from January 2027 on: nobody has to look for older ones.
export const BILLS_FROM = '2027-01-01';

export const cashFor = (id) => 'c:' + id;
export const supFor = (id) => 's:' + id;
export const bankFor = (acct, id) => 'b:' + acct + ':' + id;
export const isBankFor = (k) => String(k || '').startsWith('b:');

// Bank payments that never have a shop bill: pay, charges, loans, tax, his own money; and money that
// only moves (cash withdrawal, own accounts, card payments).
const NO_BILL_BANK = new Set(['Salary', 'Wages', 'Bank charges', 'Tax & GST', 'Loan EMI', 'Loan interest', 'Personal']);
export function bankNeedsBill(cat, cats) {
  if (!cat) return true;
  return !NO_BILL_BANK.has(cat) && catType(cat, cats) !== 'move';
}

// A cash entry that is an expense a bill could belong to.
export function cashNeedsBill(e) {
  return !!e && e.type === 'out' && !e.deleted && !e.transferId && !e.fix && !e.salaryPay && !e.advanceId && !isSupGive(e) && !noBillCategory(e.category);
}

// Bills by the expense they belong to: { key: { files: [bill], none: bill | null } }.
export function billsByFor(bills) {
  const out = {};
  for (const b of bills || []) {
    if (!b || !b.for) continue;
    const x = (out[b.for] = out[b.for] || { files: [], none: null });
    if (b.none) x.none = b;
    else x.files.push(b);
  }
  return out;
}

// What an expense shows: 'bill' (a file or an older photo is there), 'none' (marked No bill), 'small'
// (at or under the limit: nobody is asked) or 'open' (no answer yet).
export function billState({ key, amount, photo }, byFor, limit) {
  const x = byFor[key];
  if (photo || (x && x.files.length)) return 'bill';
  if (x && x.none) return 'none';
  return amount <= toPaise(limit) ? 'small' : 'open';
}

// Every expense of a month that could have a bill, newest first.
// banks: [{ acct, name, cats, rows: [{ r, v }] }] (v: the row's party and category, rowView).
export function expensesOf({ month, entries = [], spends = [], banks = [], bills = [], checks }) {
  const limit = billLimit(checks);
  const byFor = billsByFor(bills);
  const rows = [];
  const inMonth = (d) => typeof d === 'string' && monthKey(d) === month && d >= BILLS_FROM;
  for (const e of entries) {
    if (!inMonth(e.date) || !cashNeedsBill(e)) continue;
    rows.push({ key: cashFor(e.id), src: 'cash', date: e.date, amount: toPaise(e.amount), what: e.category || 'Cash out', note: e.note || '', photo: !!e.photo, entry: e });
  }
  for (const s of spends) {
    if (!inMonth(s.date) || s.deleted || noBillCategory(s.category)) continue;
    rows.push({ key: supFor(s.id), src: 'sup', date: s.date, amount: toPaise(s.amount), what: s.category || 'Spent', note: s.note || '' });
  }
  for (const b of banks) {
    for (const { r, v } of b.rows || []) {
      if (!(r.dr > 0) || !inMonth(r.date) || !bankNeedsBill(v.cat, b.cats)) continue;
      rows.push({ key: bankFor(b.acct, r.id), src: 'bank', date: r.date, amount: r.dr, what: v.party || v.cat || 'Bank payment', note: v.party && v.cat ? v.cat : r.text || '', account: b.name });
    }
  }
  for (const r of rows) {
    r.state = billState(r, byFor, limit);
    r.bills = byFor[r.key] || { files: [], none: null };
  }
  return rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.amount - a.amount));
}

export function countStates(rows) {
  const c = { bill: 0, none: 0, small: 0, open: 0 };
  for (const r of rows) c[r.state] += 1;
  return c;
}

// Bills that came before their payment.
export const waitingBills = (bills) => (bills || []).filter((b) => b && !b.for && !b.none).sort((a, b) => ((a.date || '') < (b.date || '') ? -1 : 1));

// Waiting bills an expense may be the payment of: the same amount, paid from 7 days before the bill's
// date to 120 days after it. The nearest date first. It is only asked, never joined by itself.
export function waitingFor(bills, { amount, date }) {
  if (!(amount > 0) || !date) return [];
  return waitingBills(bills)
    .map((b) => ({ b, gap: b.date ? daysBetween(b.date, date) : 0 }))
    .filter(({ b, gap }) => toPaise(b.amount) === amount && gap >= -7 && gap <= 120)
    .sort((x, y) => Math.abs(x.gap) - Math.abs(y.gap))
    .map((x) => x.b);
}

// Where the file goes in Google Drive, and its name there: "2027-01-03 Milgin 3300.jpg".
export const UNIT_FOLDER = { jacquard: 'Tashi Creation', viscose: 'Gaurav Textile' };
export const billFolders = (unit, date) => ['Bills', UNIT_FOLDER[unit] || unit, monthKey(date)];
export function billName({ date, what, amount, mime }) {
  const ext = mime === 'application/pdf' ? '.pdf' : '.jpg';
  const word = String(what || 'Bill').replace(/[\\/:*?"<>|#]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  return [date, word, amount ? String(amount / 100) : ''].filter(Boolean).join(' ') + ext;
}
