// Bank rows ↔ cash book entries. A cash withdrawal from the bank is a "Bank withdrawal" cash-in in
// the cash book (same amount, the same day or up to 3 days later); a cash deposit into the bank is a
// "Bank deposit" cash-out (the same day or up to 3 days before). Each entry matches one row.
import { addDays, daysBetween } from './dates.js';
import { toPaise } from './ledger.js';

export const isBankIn = (e) => e.type === 'in' && !e.deleted && /bank|withdraw/i.test(e.category || '');
export const isBankOut = (e) => e.type === 'out' && !e.deleted && /bank|deposit/i.test(e.category || '');

// rows: [{ id, date, dr, cr, cat }] with each row's category. → { rowId: entry | null }
export function matchCash(rows, entries) {
  const used = new Set();
  const out = {};
  const sorted = rows.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const r of sorted) {
    let ok;
    let from;
    let to;
    if (r.cat === 'Cash withdrawal' && r.dr > 0) {
      ok = (e) => isBankIn(e) && toPaise(e.amount) === r.dr;
      from = addDays(r.date, -1);
      to = addDays(r.date, 3);
    } else if (r.cat === 'Cash deposit' && r.cr > 0) {
      ok = (e) => isBankOut(e) && toPaise(e.amount) === r.cr;
      from = addDays(r.date, -3);
      to = addDays(r.date, 1);
    } else continue;
    let best = null;
    let bestD = Infinity;
    for (const e of entries || []) {
      if (used.has(e.id) || e.date < from || e.date > to || !ok(e)) continue;
      const d = Math.abs(daysBetween(r.date, e.date));
      if (d < bestD) {
        best = e;
        bestD = d;
      }
    }
    if (best) used.add(best.id);
    out[r.id] = best;
  }
  return out;
}
