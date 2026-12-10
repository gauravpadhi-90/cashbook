// Invoices on delivery challans (Salary app › Challan; the Invoices tick). The accountant makes each
// bill in Vyapar from the challans, then gives its invoice no. and date to every challan on it (one
// bill, many challans). The party prices (a price per saree for each party, from a date) and the GST %
// let the app work out each invoice's amount, to check against the Vyapar total.
// Money is kept in paise while calculating. Nothing here is shown in the Production app.
import { toPaise } from './ledger.js';
import { byBook, cleanParty } from './challans.js';

const squash = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const noKey = (s) => squash(s).toLowerCase().replace(/\s+/g, '');

export const cleanInvoiceNo = (s) => squash(s).slice(0, 30);

// A party's key in the price list: its name in small letters, with anything between words as a dash.
export function partyKey(name) {
  return squash(name).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'party';
}

// ---- Party prices: { gst, parties: { key: { name, prices: [{ from, price }] } } } ----

// The party's price per saree on a date: the latest price from that date or before; null when none.
export function priceOn(prices, party, date) {
  const p = prices && prices.parties && prices.parties[partyKey(party)];
  let found = null;
  for (const r of (p && p.prices) || []) {
    if (r.from <= date && (!found || r.from >= found.from)) found = r;
  }
  return found ? Number(found.price) : null;
}

// A price list with a new price from a date (one already from that date is replaced), oldest first.
export function withPrice(list, from, price) {
  return (list || [])
    .filter((r) => r.from !== from)
    .concat({ from, price: Math.round(Number(price) * 100) / 100 })
    .sort((a, b) => (a.from < b.from ? -1 : 1));
}

export function gstRate(prices) {
  const g = Number(prices && prices.gst);
  return Number.isFinite(g) && g >= 0 ? g : 0;
}

// Every party, from the price list and from the challans, by name.
export function priceParties(prices, challans) {
  const map = new Map();
  for (const [key, p] of Object.entries((prices && prices.parties) || {})) map.set(key, { key, name: p.name || key, prices: p.prices || [] });
  for (const c of challans || []) {
    const key = partyKey(c.party);
    if (!map.has(key)) map.set(key, { key, name: cleanParty(c.party), prices: [] });
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

// ---- Amounts ----

// One challan's amount in paise (its sarees × the party's price on its date), or null with no price.
export function challanPaise(c, prices) {
  const price = priceOn(prices, c.party, c.date);
  return price == null ? null : toPaise(price) * (Number(c.sarees) || 0);
}

// Challans added up: sarees, amount before GST, GST and total (paise), and the challans with no price.
export function invoiceSums(challans, prices) {
  const rate = gstRate(prices);
  let sarees = 0;
  let base = 0;
  const missing = [];
  for (const c of challans || []) {
    sarees += Number(c.sarees) || 0;
    const p = challanPaise(c, prices);
    if (p == null) missing.push(c);
    else base += p;
  }
  const gst = Math.round((base * rate) / 100);
  return { sarees, base, gst, total: base + gst, rate, missing };
}

// The Vyapar total typed by the accountant against the app's total: 'match' within ₹1 (round-off),
// 'differs' (diff in paise, Vyapar minus app), 'no-price' while a challan has no price, '' with nothing typed.
export function vyaparCheck(vyapar, sums) {
  if (vyapar == null || vyapar === '' || !Number.isFinite(Number(vyapar))) return { state: '' };
  if (sums.missing.length) return { state: 'no-price' };
  const diff = toPaise(vyapar) - sums.total;
  return { state: Math.abs(diff) <= 100 ? 'match' : 'differs', diff };
}

// ---- Invoices: invoices/{id} { no, date, party, vyapar, by, at }; each challan on it has invoice: { id, no, date } ----

// Challans with no invoice yet, in challan-book order.
export const unbilled = (challans) => (challans || []).filter((c) => !c.invoice).sort(byBook);

// The challans on an invoice, in challan-book order.
export const challansOf = (invoiceId, challans) => (challans || []).filter((c) => c.invoice && c.invoice.id === invoiceId).sort(byBook);

// Parties with challans to bill: [{ party, count, sarees }], by name.
export function partiesToBill(challans) {
  const map = new Map();
  for (const c of unbilled(challans)) {
    const key = partyKey(c.party);
    const p = map.get(key) || { party: cleanParty(c.party), count: 0, sarees: 0 };
    p.count += 1;
    p.sarees += Number(c.sarees) || 0;
    map.set(key, p);
  }
  return [...map.values()].sort((a, b) => a.party.localeCompare(b.party, 'en', { sensitivity: 'base' }));
}

// Another invoice with the same no. (case and spaces don't count), or null.
export function sameInvoiceNo(invoices, no, exceptId = '') {
  const k = noKey(no);
  if (!k) return null;
  return (invoices || []).find((i) => i.id !== exceptId && noKey(i.no) === k) || null;
}

// The invoice form, checked in the order it is filled in: { error } or { data: { no, date, party, vyapar } }.
// vyapar: the Vyapar total in rupees, or null when not typed yet.
export function checkInvoice({ no, date, party, ticked, today, vyapar }) {
  const n = cleanInvoiceNo(no);
  if (!n) return { error: 'Type the invoice no.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return { error: 'Choose the invoice date.' };
  if (today && date > today) return { error: 'Choose an invoice date that is not in the future.' };
  if (!cleanParty(party)) return { error: 'Choose the party.' };
  if (ticked != null && !ticked.length) return { error: 'Tick the challans on this invoice.' };
  const v = parseVyapar(vyapar);
  if (v === undefined) return { error: 'Type the Vyapar total as a number, or leave it empty.' };
  return { data: { no: n, date, party: cleanParty(party), vyapar: v } };
}

// The Vyapar total box: null when empty, the rupees (2 decimals) when a number, undefined when not.
export function parseVyapar(v) {
  const s = String(v == null ? '' : v).replace(/[₹,\s]/g, '');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : undefined;
}

// The mark beside an invoice in the challan table: ✓ when its Vyapar total matches, ⚠ when it
// doesn't or a challan on it has no price, '' when no Vyapar total is typed yet.
export function invoiceMark(invoice, challans, prices) {
  if (!invoice) return '';
  const chk = vyaparCheck(invoice.vyapar, invoiceSums(challansOf(invoice.id, challans), prices));
  if (chk.state === 'match') return '✓';
  return chk.state ? '⚠' : '';
}
