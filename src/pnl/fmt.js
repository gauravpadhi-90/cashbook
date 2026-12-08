import { rupees } from '../lib/ledger.js';

// Whole rupees for the P&L screens: "₹12,480", "-₹4,215".
export const rs = (paise) => rupees(Math.round((paise || 0) / 100) * 100);

export const plWord = (result) => (result < 0 ? 'Loss' : 'Profit');

// "₹1.2L", "₹48K", "-₹6K": short amounts for chart labels.
export function short(paise) {
  const v = Math.round((paise || 0) / 100);
  const a = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (a >= 100000) return sign + '₹' + Math.round(a / 10000) / 10 + 'L';
  if (a >= 1000) return sign + '₹' + Math.round(a / 100) / 10 + 'K';
  return sign + '₹' + a;
}
