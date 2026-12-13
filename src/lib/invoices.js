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

// ---- Party prices: { gst, parties: { key: { name, designs: { designId: [{ from, price }] } } } } ----
// A saree's price goes by its quality (a Salary app design) and the party: different parties can
// have different prices for the same quality, each from a date.

// A party's price list for one quality, oldest first.
export function priceList(prices, party, design) {
  const p = prices && prices.parties && prices.parties[partyKey(party)];
  const list = (p && p.designs && p.designs[design]) || [];
  return [...list].sort((a, b) => (a.from < b.from ? -1 : 1));
}

// The price per saree of a quality for a party on a date: the latest price from that date or
// before; null when none.
export function priceOn(prices, party, design, date) {
  let found = null;
  for (const r of priceList(prices, party, design)) if (r.from <= date) found = r;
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

// Every party, from the price list and from the challans, by name: [{ key, name }].
export function priceParties(prices, challans) {
  const map = new Map();
  for (const [key, p] of Object.entries((prices && prices.parties) || {})) map.set(key, { key, name: p.name || key });
  for (const c of challans || []) {
    const key = partyKey(c.party);
    if (!map.has(key)) map.set(key, { key, name: cleanParty(c.party) });
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

// The qualities for the price table: the active designs, plus any stopped one that has a price, by name.
export function priceQualities(names, prices) {
  const priced = new Set();
  for (const p of Object.values((prices && prices.parties) || {})) for (const id of Object.keys(p.designs || {})) priced.add(id);
  return Object.entries(names || {})
    .filter(([id, d]) => d && (d.active !== false || priced.has(id)))
    .map(([id, d]) => ({ id, name: d.name }))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true, sensitivity: 'base' }));
}

// ---- Amounts ----

// One challan's amount in paise (each quality's sarees × the party's price for it on the challan's
// date), or null when it has no quality yet or a quality has no price.
export function challanPaise(c, prices) {
  if (!(c && c.lines && c.lines.length)) return null;
  let total = 0;
  for (const l of c.lines) {
    const price = priceOn(prices, c.party, l.design, c.date);
    if (price == null) return null;
    total += toPaise(price) * (Number(l.sarees) || 0);
  }
  return total;
}

// Challans added up: sarees, amount before GST, GST and total (paise); what is missing
// ([{ challan, reason: 'no-quality' | 'no-price', names }]); and the amount by quality and price
// ([{ design, name, price, sarees, paise }], price and paise null with no price), to check against
// the lines of the Vyapar bill.
export function invoiceSums(challans, prices) {
  const rate = gstRate(prices);
  let sarees = 0;
  let base = 0;
  const missing = [];
  const rows = new Map();
  const add = (design, name, price, n) => {
    const k = design + '|' + (price == null ? '' : price);
    const r = rows.get(k) || { design, name, price, sarees: 0, paise: price == null ? null : 0 };
    r.sarees += n;
    if (price != null) r.paise += toPaise(price) * n;
    rows.set(k, r);
  };
  for (const c of challans || []) {
    sarees += Number(c.sarees) || 0;
    if (!(c.lines && c.lines.length)) {
      missing.push({ challan: c, reason: 'no-quality', names: [] });
      add('', 'No quality', null, Number(c.sarees) || 0);
      continue;
    }
    const noPrice = [];
    for (const l of c.lines) {
      const n = Number(l.sarees) || 0;
      const price = priceOn(prices, c.party, l.design, c.date);
      if (price == null) noPrice.push(l.name);
      else base += toPaise(price) * n;
      add(l.design, l.name, price, n);
    }
    if (noPrice.length) missing.push({ challan: c, reason: 'no-price', names: noPrice });
  }
  const gst = Math.round((base * rate) / 100);
  const byQuality = [...rows.values()].sort((a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true, sensitivity: 'base' }) || (a.price || 0) - (b.price || 0));
  return { sarees, base, gst, total: base + gst, rate, missing, byQuality };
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

// ---- The P&L by bills (P&L app › P&L by month › Bills) ----

// What this month's work bills for: every challan dated from `from` to `to`, billed or not, at the
// party prices, whenever its bill was made (last month's challans on a bill made this month stay in
// last month). Rows: one for each bill (only its challans of these days; part when it also holds
// challans of other days) and, for challans not on a bill yet, one for each party (no: ''). Each
// row: sarees, amounts (before GST, GST, total, in paise), how many challans have no quality or price.
// byDate: the amount by challan date, before GST; byDateGst: the same with GST.
export function billsFor(invoices, challans, prices, from, to) {
  const invById = {};
  for (const i of invoices || []) if (i) invById[i.id] = i;
  const groups = new Map();
  const all = new Map();
  for (const c of challans || []) {
    if (!c) continue;
    const billed = !!(c.invoice && c.invoice.id);
    if (billed) all.set(c.invoice.id, (all.get(c.invoice.id) || 0) + 1);
    if (!(c.date >= from && c.date <= to)) continue;
    const key = billed ? 'b:' + c.invoice.id : 'p:' + partyKey(c.party);
    const list = groups.get(key) || [];
    list.push(c);
    groups.set(key, list);
  }
  const byDate = {};
  const byDateGst = {};
  const rate = gstRate(prices);
  const rows = [...groups.entries()].map(([key, cs]) => {
    const s = invoiceSums(cs, prices);
    for (const c of cs) {
      const p = challanPaise(c, prices);
      if (p) {
        byDate[c.date] = (byDate[c.date] || 0) + p;
        byDateGst[c.date] = (byDateGst[c.date] || 0) + p + Math.round((p * rate) / 100);
      }
    }
    const sums = { challans: cs.length, sarees: s.sarees, base: s.base, gst: s.gst, total: s.total, missing: s.missing.length };
    if (key.startsWith('p:')) return { id: key, no: '', date: '', party: cleanParty(cs[0].party), billed: false, part: false, ...sums };
    const id = key.slice(2);
    const inv = invById[id] || { ...cs[0].invoice, party: cs[0].party };
    return { id, no: inv.no, date: inv.date, party: inv.party || cs[0].party, billed: true, part: all.get(id) > cs.length, ...sums };
  });
  const bills = rows
    .filter((r) => r.billed)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : String(a.no).localeCompare(String(b.no), 'en', { numeric: true })));
  const notBilled = rows.filter((r) => !r.billed).sort((a, b) => a.party.localeCompare(b.party, 'en', { sensitivity: 'base' }));
  const totals = { count: bills.length, challans: 0, sarees: 0, base: 0, gst: 0, total: 0, missing: 0, notBilled: 0 };
  for (const r of rows) {
    totals.challans += r.challans;
    totals.sarees += r.sarees;
    totals.base += r.base;
    totals.gst += r.gst;
    totals.total += r.total;
    totals.missing += r.missing;
    if (!r.billed) totals.notBilled += r.base;
  }
  return { bills, notBilled, byDate, byDateGst, totals };
}
