// Checks on a cash entry before it is saved, so the common mistakes are caught on the spot:
// a date that isn't today, the same entry saved twice, a month already checked and locked,
// "Other" with no word on what it was, a big cash-out with no bill photo, and salary or upad
// typed in the cashbook instead of the Salary app (which then shows the worker unpaid).
import { addDays } from './dates.js';

// Upad (advance) and salary categories, in any of the names they go by.
export const UPAD_CAT = /^\s*(advance|advances|upad|advance \(upad\))\s*$/i;
export const PAY_CAT = /^\s*(salary|wages)\s*$/i;
// "Other" needs a note saying what it was.
export const OTHER_CAT = /^\s*others?(\s+income)?\s*$/i;
// Cash-outs that have no shop bill: bank, transfers, pay and upad, a count's short or extra.
const NO_BILL_CAT = /bank|deposit|withdraw|transfer|salary|wage|upad|advance|cash short|cash extra|supervisor/i; // cash handed to the supervisor has no bill

export const noBillCategory = (category) => NO_BILL_CAT.test(category || '');

export const DEFAULT_BILL_LIMIT = 2000;
export const TWIN_MINUTES = 15;

const key = (s) => String(s || '').trim().toLowerCase();

// The Salary app's pays and upad live in the jacquard book only.
export const salaryUnit = (unit) => unit === 'jacquard';

// The category kinds the entry form treats differently: 'upad', 'pay' or ''.
export function salaryKind(unit, type, category) {
  if (!salaryUnit(unit) || type !== 'out') return '';
  if (UPAD_CAT.test(category || '')) return 'upad';
  if (PAY_CAT.test(category || '')) return 'pay';
  return '';
}

// An entry the Salary app made (a pay, an upad or a beam pasrami payment): changed only there,
// so the two never differ.
export function madeBySalary(e) {
  if (!e) return '';
  if (e.salaryPay) return 'pay';
  if (e.advanceId) return 'upad';
  if (e.pasramiPay) return 'pasrami';
  return '';
}

// The categories used most in the last 90 days (of the ones that can be picked), topped up in list
// order when fewer were used. They are shown in the list's own order, so a button stays in its
// place when the counts change.
export function topCategories(entries, type, options, today, n = 6) {
  const from = addDays(today, -90);
  const count = new Map();
  for (const e of entries || []) {
    if (e.deleted || e.transferId || e.fix || e.type !== type || !e.category || e.date < from) continue;
    count.set(key(e.category), (count.get(key(e.category)) || 0) + 1);
  }
  const used = options
    .map((name, i) => ({ name, i, n: count.get(key(name)) || 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i);
  return used.slice(0, n).sort((a, b) => a.i - b.i).map((x) => x.name);
}

// The same entry saved a few minutes ago (two taps, or typed again after "Save and add another"):
// the same day, cash in or out, amount and category. Transfers compare their direction.
// Returns the newest such entry, or null.
export function recentTwin(entries, draft, nowMs, minutes = TWIN_MINUTES) {
  const since = nowMs - minutes * 60000;
  let best = null;
  for (const e of entries || []) {
    if (e.deleted || e.date !== draft.date || e.type !== draft.type || Number(e.amount) !== Number(draft.amount)) continue;
    if (draft.transfer ? !e.transferId || e.category !== draft.category : e.transferId || key(e.category) !== key(draft.category)) continue;
    const at = Number(e.createdAt) || 0;
    if (at < since || at > nowMs + 60000) continue;
    if (!best || at > best.createdAt) best = e;
  }
  return best;
}

// Months the owner has checked and locked: { 'YYYY-MM': { by, at } } on the book.
export const monthOf = (date) => String(date || '').slice(0, 7);
export function isLocked(locks, date) {
  return !!(date && locks && locks[monthOf(date)]);
}

// A month can be locked once it is over.
export const canLockMonth = (month, today) => month < monthOf(today);

export function billLimit(checks) {
  const n = Number(checks && checks.billPhotoOver);
  return n > 0 ? n : DEFAULT_BILL_LIMIT;
}

// A cash-out over the limit, with no bill photo, for something that normally has a bill.
export function wantsBillPhoto({ type, category, amount, transfer, hasPhoto, limit }) {
  if (transfer || hasPhoto || type !== 'out') return false;
  if (NO_BILL_CAT.test(category || '')) return false;
  return Number(amount) > limit;
}

export function wantsNote(category, note) {
  return OTHER_CAT.test(category || '') && !String(note || '').trim();
}
