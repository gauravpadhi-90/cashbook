// The web app's wide sales pages (Challans, Bills, Parties) and the P&L month by month: rows worked
// out here, so the screens only draw. Money in paise.
import { daysBetween, monthKey, lastDayOfMonth, shiftMonth } from './dates.js';
import { cleanParty, byBook } from './challans.js';
import { partyKey, challanPaise, invoiceSums, vyaparCheck, challansOf, priceOn, priceParties, gstRate } from './invoices.js';
import { pnlFor, perMeter } from './pnl.js';
import { rowView, catType } from './statement.js';
import { toPaise } from './ledger.js';

const inPeriod = (date, p) => !p || (date >= p.from && date <= p.to);
const words = (q) => String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
const hasAll = (text, ws) => ws.every((w) => text.includes(w));

// A period from a pick: a month key ('2026-12') or 'all' (null: every date).
export function periodOf(pick) {
  if (!pick || pick === 'all') return null;
  return { from: pick + '-01', to: lastDayOfMonth(pick) };
}

// The months to pick from: the newest of today's month and the first challan's, newest first.
export function monthsSince(firstDate, today) {
  const out = [];
  const end = monthKey(today);
  const start = firstDate ? monthKey(firstDate) : end;
  for (let m = end; m >= start && out.length < 60; m = shiftMonth(m, -1)) out.push(m);
  return out;
}

// Sort rows by a key (text compares as words with numbers, empty last), up or down.
export function sortRows(rows, get, dir = 1) {
  return [...rows].sort((a, b) => {
    const x = get(a);
    const y = get(b);
    const ex = x == null || x === '';
    const ey = y == null || y === '';
    if (ex || ey) return ex === ey ? 0 : ex ? 1 : -1;
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
    return String(x).localeCompare(String(y), 'en', { numeric: true, sensitivity: 'base' }) * dir;
  });
}

// Every challan in the period: [{ id, date, no, party, sarees, qualities, amount, billed, billNo,
// billDate, invoiceId, waited, missing }]. state: 'all' | 'billed' | 'not'. amount null without price
// (or without the prices: a login with no Invoices tick sees no money).
export function challanRows({ challans, prices, today, period, party = '', state = 'all', q = '' }) {
  const ws = words(q);
  const pk = party ? partyKey(party) : '';
  return (challans || [])
    .filter((c) => c && !c.deleted && inPeriod(c.date, period))
    .filter((c) => !pk || partyKey(c.party) === pk)
    .filter((c) => (state === 'billed' ? !!c.invoice : state === 'not' ? !c.invoice : true))
    .map((c) => {
      const amount = prices ? challanPaise(c, prices) : null;
      return {
        id: c.id,
        date: c.date,
        no: c.no || '',
        party: cleanParty(c.party) || 'No party',
        sarees: Number(c.sarees) || 0,
        qualities: (c.lines || []).map((l) => l.name + ' ' + l.sarees).join(', '),
        amount,
        billed: !!c.invoice,
        billNo: c.invoice ? c.invoice.no || '' : '',
        billDate: c.invoice ? c.invoice.date || '' : '',
        invoiceId: c.invoice ? c.invoice.id : '',
        waited: c.invoice ? null : Math.max(0, daysBetween(c.date, today)),
        missing: !!prices && amount == null,
      };
    })
    .filter((r) => !ws.length || hasAll((r.no + ' ' + r.party + ' ' + r.billNo + ' ' + r.qualities).toLowerCase(), ws))
    .sort((a, b) => byBook(b, a));
}

// Every bill dated in the period: [{ id, no, date, party, challans, sarees, base, gst, total,
// vyapar, check: 'match' | 'differs' | 'no-price' | '', diff, missing }].
export function billRows({ invoices, challans, prices, period, party = '', q = '' }) {
  const ws = words(q);
  const pk = party ? partyKey(party) : '';
  return (invoices || [])
    .filter((i) => i && inPeriod(i.date, period))
    .filter((i) => !pk || partyKey(i.party) === pk)
    .map((i) => {
      const cs = challansOf(i.id, challans);
      const s = invoiceSums(cs, prices || {});
      const chk = vyaparCheck(i.vyapar, s);
      return {
        id: i.id,
        no: i.no || '',
        date: i.date || '',
        party: cleanParty(i.party) || 'No party',
        challans: cs.length,
        challanNos: cs.map((c) => c.no).join(', '),
        sarees: s.sarees,
        base: s.base,
        gst: s.gst,
        total: s.total,
        vyapar: i.vyapar == null || i.vyapar === '' ? null : Number(i.vyapar),
        check: chk.state,
        diff: chk.diff || 0,
        missing: s.missing.length,
      };
    })
    .filter((r) => !ws.length || hasAll((r.no + ' ' + r.party + ' ' + r.challanNos).toLowerCase(), ws))
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : String(b.no).localeCompare(String(a.no), 'en', { numeric: true })));
}

// Each party in the period: challans, sarees and their worth, what is billed and not, the oldest
// challan waiting (in days, any date), its last bill, and its price for each quality today.
export function partyRows({ challans, invoices, prices, today, period, q = '' }) {
  const ws = words(q);
  const map = new Map();
  const get = (name) => {
    const k = partyKey(name);
    if (!map.has(k)) map.set(k, { key: k, party: cleanParty(name) || 'No party', challans: 0, sarees: 0, amount: 0, billedAmount: 0, notBilled: 0, notBilledAmount: 0, missing: 0, waiting: 0, oldest: null, bills: 0, lastBill: '' });
    return map.get(k);
  };
  for (const c of challans || []) {
    if (!c || c.deleted) continue;
    const r = get(c.party);
    if (!c.invoice) {
      r.waiting += 1;
      const w = Math.max(0, daysBetween(c.date, today));
      if (r.oldest == null || w > r.oldest) r.oldest = w;
    }
    if (!inPeriod(c.date, period)) continue;
    const p = prices ? challanPaise(c, prices) : null;
    r.challans += 1;
    r.sarees += Number(c.sarees) || 0;
    if (p == null) r.missing += prices ? 1 : 0;
    else r.amount += p;
    if (c.invoice) r.billedAmount += p || 0;
    else {
      r.notBilled += 1;
      r.notBilledAmount += p || 0;
    }
  }
  for (const i of invoices || []) {
    if (!i) continue;
    const r = get(i.party);
    if (inPeriod(i.date, period)) r.bills += 1;
    if (i.date > r.lastBill) r.lastBill = i.date;
  }
  return [...map.values()]
    .filter((r) => r.challans || r.waiting || r.bills)
    .filter((r) => !ws.length || hasAll(r.party.toLowerCase(), ws))
    .sort((a, b) => b.amount - a.amount || b.sarees - a.sarees || a.party.localeCompare(b.party, 'en', { sensitivity: 'base' }));
}

// One party's prices today, by quality: [{ name, price }] (only qualities with a price).
export function partyPrices(prices, party, designNames, today) {
  const p = prices && prices.parties && prices.parties[partyKey(party)];
  if (!p) return [];
  return Object.keys(p.designs || {})
    .map((id) => ({ id, name: (designNames[id] && designNames[id].name) || 'Quality', price: priceOn(prices, party, id, today) }))
    .filter((r) => r.price != null)
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}

// Totals of a list of rows for the given number keys.
export function sumRows(rows, keys) {
  const t = {};
  for (const k of keys) t[k] = rows.reduce((s, r) => s + (Number(r[k]) || 0), 0);
  return t;
}

// The P&L of every month from the start date to today, newest first: meters, earning, costs, the
// result (before loan interest, with it, with the principal too: as P&L by month shows), per meter,
// costs by heading, and (with the prices) what that month's challans bill for at the party prices.
export function pnlMonths(input, { challans, invoices, prices } = {}) {
  const out = [];
  const start = monthKey(input.startDate || input.today);
  const rate = prices ? gstRate(prices) : 0;
  for (let m = monthKey(input.today); m >= start && out.length < 36; m = shiftMonth(m, -1)) {
    const from = m + '-01';
    const to = lastDayOfMonth(m);
    const r = pnlFor(input, from, to);
    const pm = perMeter(r.totals, r.order);
    let billed = null;
    if (prices && challans) {
      let base = 0;
      let missing = 0;
      for (const c of challans) {
        if (!c || c.deleted || c.date < from || c.date > to) continue;
        const p = challanPaise(c, prices);
        if (p == null) missing += 1;
        else base += p;
      }
      billed = { base, gst: Math.round((base * rate) / 100), missing, result: base - r.totals.cost };
    }
    out.push({ month: m, days: r.days.length, totals: r.totals, order: r.order, perMeter: pm, billed, part: m === monthKey(input.today), to: r.to, waiting: r.waiting });
  }
  return out;
}

export { priceParties, invoiceSums, vyaparCheck, challansOf };

// What each party owes: its bills (the Vyapar total when typed, else its challans at the party prices
// with GST) against the money from it in the jacquard bank: a credit whose passbook party has the
// same name, or a bank name linked to it (bank parties { name: { bill: party } }). The bank rows
// start at `from` (the P&L's first month), so bills before it are left out, and a party's money
// counts from its first bill here (money before that paid older, paper bills). Bills are paid
// oldest first: `since` is the date of the oldest bill not paid in full. Money in from a bank name
// on no bill is listed, to link. Paise.
// → { byKey: { key: { party, billed, received, owes, since, lastPaid, bills, payments, partial } },
//     unlinked: [{ name, amount, count, last }], from }
const NOT_PAYMENT = ['Loan taken', 'Interest received'];
export function partyLedger({ invoices, challans, prices, passbook, from = '' }) {
  const g = (passbook && passbook.g) || {};
  const byKey = {};
  const get = (k, name) => (byKey[k] = byKey[k] || { key: k, party: cleanParty(name), start: '', billed: 0, received: 0, owes: 0, since: '', lastPaid: '', bills: [], payments: [], partial: 0 });
  for (const i of invoices || []) {
    if (!i || !i.date || (from && i.date < from)) continue;
    const s = invoiceSums(challansOf(i.id, challans), prices || {});
    const typed = i.vyapar == null || i.vyapar === '' || !Number.isFinite(Number(i.vyapar)) ? null : toPaise(i.vyapar);
    const amount = typed != null ? typed : s.total;
    const r = get(partyKey(i.party), i.party);
    r.billed += amount;
    if (typed == null && s.missing.length) r.partial += 1;
    if (!r.start || i.date < r.start) r.start = i.date;
    r.bills.push({ id: i.id, no: i.no || '', date: i.date, amount });
  }
  const unlinked = new Map();
  for (const row of (passbook && passbook.rows) || []) {
    if (!(row.cr > 0) || !row.date || (from && row.date < from)) continue;
    const v = rowView(row, g);
    if (!v.party || catType(v.cat, g.cats) === 'move' || NOT_PAYMENT.includes(v.cat)) continue;
    const link = g.parties && g.parties[v.party] && g.parties[v.party].bill;
    const r = byKey[partyKey(link || v.party)];
    if (r) {
      if (row.date < r.start) continue;
      r.received += row.cr;
      r.payments.push({ date: row.date, amount: row.cr, name: v.party });
      if (row.date > r.lastPaid) r.lastPaid = row.date;
    } else if (!v.cat || v.cat === 'Sale receipt') {
      const u = unlinked.get(v.party) || { name: v.party, amount: 0, count: 0, last: '' };
      u.amount += row.cr;
      u.count += 1;
      if (row.date > u.last) u.last = row.date;
      unlinked.set(v.party, u);
    }
  }
  for (const r of Object.values(byKey)) {
    r.owes = r.billed - r.received;
    r.bills.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    r.payments.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    let paid = r.received;
    for (const b of r.bills) {
      if (paid >= b.amount) {
        paid -= b.amount;
        continue;
      }
      r.since = b.date;
      break;
    }
  }
  return { byKey, unlinked: [...unlinked.values()].sort((a, b) => b.amount - a.amount), from };
}
