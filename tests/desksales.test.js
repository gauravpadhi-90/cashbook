import { test } from 'node:test';
import assert from 'node:assert/strict';
import { periodOf, monthsSince, sortRows, challanRows, billRows, partyRows, partyPrices, sumRows, pnlMonths, partyLedger } from '../src/lib/deskSales.js';

// Made-up parties, prices and challans (never real business figures).
const prices = { gst: 5, parties: { 'amit-tex': { name: 'Amit tex', designs: { d1: [{ from: '2026-11-01', price: 200 }] } } } };
const challans = [
  { id: 'c1', no: '10', date: '2026-11-25', party: 'Amit tex', sarees: 10, lines: [{ design: 'd1', name: 'Kota', sarees: 10 }], invoice: { id: 'i1', no: '164', date: '2026-12-02' } },
  { id: 'c2', no: '11', date: '2026-12-03', party: 'Amit Tex', sarees: 5, lines: [{ design: 'd1', name: 'Kota', sarees: 5 }], invoice: { id: 'i1', no: '164', date: '2026-12-02' } },
  { id: 'c3', no: '12', date: '2026-12-05', party: 'Ravi', sarees: 4, lines: [{ design: 'd1', name: 'Kota', sarees: 4 }] },
  { id: 'c4', no: '13', date: '2026-12-06', party: 'Amit tex', sarees: 2 },
];
const invoices = [{ id: 'i1', no: '164', date: '2026-12-02', party: 'Amit tex', vyapar: 3150 }];

test('periods and months', () => {
  assert.equal(periodOf('all'), null);
  assert.deepEqual(periodOf('2026-02'), { from: '2026-02-01', to: '2026-02-28' });
  assert.deepEqual(monthsSince('2026-10-04', '2026-12-13'), ['2026-12', '2026-11', '2026-10']);
  assert.deepEqual(sortRows([{ a: 'L10' }, { a: '' }, { a: 'L2' }], (r) => r.a).map((r) => r.a), ['L2', 'L10', '']);
  assert.deepEqual(sortRows([{ a: 3 }, { a: 10 }], (r) => r.a, -1).map((r) => r.a), [10, 3]);
});

test('challan rows: period, party, state, amounts and search', () => {
  const dec = periodOf('2026-12');
  const all = challanRows({ challans, prices, today: '2026-12-13', period: dec });
  assert.deepEqual(all.map((r) => r.no), ['13', '12', '11']);
  assert.equal(all[2].amount, 100000);
  assert.equal(all[1].amount, null);
  assert.equal(all[1].missing, true);
  assert.equal(all[1].waited, 8);
  assert.equal(all[0].missing, true);
  assert.deepEqual(challanRows({ challans, prices, today: '2026-12-13', period: dec, state: 'billed' }).map((r) => r.billNo), ['164']);
  assert.deepEqual(challanRows({ challans, prices, today: '2026-12-13', period: null, party: 'AMIT TEX' }).map((r) => r.no), ['13', '11', '10']);
  assert.deepEqual(challanRows({ challans, prices, today: '2026-12-13', period: null, q: 'ravi' }).map((r) => r.no), ['12']);
  const noMoney = challanRows({ challans, prices: null, today: '2026-12-13', period: dec });
  assert.equal(noMoney[2].amount, null);
  assert.equal(noMoney[2].missing, false);
});

test('bill rows check the Vyapar total', () => {
  const b = billRows({ invoices, challans, prices, period: periodOf('2026-12') });
  assert.equal(b.length, 1);
  assert.equal(b[0].challans, 2);
  assert.equal(b[0].base, 300000);
  assert.equal(b[0].total, 315000);
  assert.equal(b[0].check, 'match');
  assert.equal(billRows({ invoices, challans, prices, period: periodOf('2026-11') }).length, 0);
});

test('party rows and prices', () => {
  const p = partyRows({ challans, invoices, prices, today: '2026-12-13', period: periodOf('2026-12') });
  assert.deepEqual(p.map((r) => r.party), ['Amit tex', 'Ravi']);
  const amit = p[0];
  assert.equal(amit.challans, 2);
  assert.equal(amit.amount, 100000);
  assert.equal(amit.missing, 1);
  assert.equal(amit.waiting, 1);
  assert.equal(amit.oldest, 7);
  assert.equal(amit.lastBill, '2026-12-02');
  assert.deepEqual(partyPrices(prices, 'Amit tex', { d1: { name: 'Kota' } }, '2026-12-13'), [{ id: 'd1', name: 'Kota', price: 200 }]);
  assert.deepEqual(sumRows(p, ['sarees']), { sarees: 11 });
});

test('P&L month by month: each month from the start, newest first, with the challans at party prices', () => {
  const input = {
    startDate: '2026-11-01',
    today: '2026-12-05',
    machines: { m1: { name: 'M1', designs: [{ from: '2026-10-01', designId: 'd1' }] } },
    designs: { d1: { name: 'Butta', rate: 19 } },
    prices: { d1: [{ from: '2000-01-01', amount: 40 }] },
    workers: [{ id: 'w1', name: 'Shanker', kind: 'meter' }],
    workerPay: { w1: { amount: 0 } },
    days: { '2026-11-10': { meters: { m1: { w1: 100 } } }, '2026-12-02': { meters: { m1: { w1: 50 } } } },
    expenses: [],
    entries: [],
    bank: [],
    categories: {},
    powerRates: [],
  };
  const challans = [
    { id: 'a', date: '2026-12-02', party: 'Amit tex', sarees: 2, lines: [{ design: 'q1', name: 'Q1', sarees: 2 }] },
    { id: 'b', date: '2026-12-03', party: 'Ravi', sarees: 1, lines: [{ design: 'q1', name: 'Q1', sarees: 1 }] },
  ];
  const prices = { gst: 5, parties: { 'amit-tex': { name: 'Amit tex', designs: { q1: [{ from: '2026-01-01', price: 500 }] } } } };
  const ms = pnlMonths(input, { challans, prices });
  assert.deepEqual(ms.map((m) => m.month), ['2026-12', '2026-11']);
  assert.equal(ms[0].part, true);
  assert.equal(ms[1].part, false);
  assert.equal(ms[0].totals.meters, 50);
  assert.equal(ms[1].totals.meters, 100);
  assert.equal(ms[0].totals.earning, 50 * 40 * 100);
  assert.equal(ms[0].billed.base, 100000);
  assert.equal(ms[0].billed.gst, 5000);
  assert.equal(ms[0].billed.missing, 1);
  assert.equal(ms[0].billed.result, 100000 - ms[0].totals.cost);
  assert.equal(ms[1].billed.base, 0);
  assert.equal(pnlMonths(input, {})[0].billed, null);
});

test('the sales pages make their Excel files', async () => {
  const { challanSheets, billSheets, partySheets } = await import('../src/lib/deskSheets.js');
  const { buildXlsx } = await import('../src/lib/xlsx.js');
  const cr = challanRows({ challans, prices, today: '2026-12-13', period: null });
  const c = challanSheets(cr, 'Challans', true);
  assert.equal(c[0].rows.length, 3 + cr.length + 1);
  assert.equal(c[0].rows[3 + cr.findIndex((r) => r.id === 'c3')][5], 'No price');
  const b = billSheets(billRows({ invoices, challans, prices, period: null }), 'Bills');
  assert.equal(b[0].rows[3][7], 3150);
  const p = partySheets(partyRows({ challans, invoices, prices, today: '2026-12-13', period: null }), 'Parties', true);
  for (const s of [c, b, p]) assert.ok(buildXlsx(s).length > 100);
});

test('what each party owes: bills against its bank money, oldest bill first', () => {
  // Two Amit tex bills (the Vyapar total, then one worked out from its challan), one Ravi bill.
  const ch = [
    ...challans,
    { id: 'c5', no: '14', date: '2026-12-08', party: 'Amit tex', sarees: 3, lines: [{ design: 'd1', name: 'Kota', sarees: 3 }], invoice: { id: 'i2', no: '170', date: '2026-12-09' } },
    { id: 'c6', no: '15', date: '2026-12-08', party: 'Ravi', sarees: 1, lines: [{ design: 'd9', name: 'New', sarees: 1 }], invoice: { id: 'i3', no: '171', date: '2026-12-10' } },
  ];
  const inv = [...invoices, { id: 'i2', no: '170', date: '2026-12-09', party: 'Amit Tex' }, { id: 'i3', no: '171', date: '2026-12-10', party: 'Ravi' }, { id: 'i0', no: '90', date: '2026-07-20', party: 'Amit tex', vyapar: 9999 }];
  const g = {
    names: {},
    parties: { 'AMIT TEXTILES': { cat: 'Sale receipt', bill: 'Amit tex' }, 'Old buyer': { cat: 'Sale receipt' } },
  };
  const rows = [
    { date: '2026-12-01', cr: 50000, party: 'Amit tex' }, // before its first bill here: an older bill
    { date: '2026-12-05', cr: 220000, party: 'Amit tex' },
    { date: '2026-12-12', cr: 100000, party: 'AMIT TEXTILES' }, // linked bank name
    { date: '2026-12-12', cr: 40000, party: 'Amit tex', cat: 'Loan taken' }, // not a payment
    { date: '2026-12-13', cr: 70000, party: 'Amit tex', cat: 'Own accounts' }, // a move
    { date: '2026-12-13', dr: 5000, party: 'Amit tex' }, // money out
    { date: '2026-12-14', cr: 30000, party: 'Old buyer' },
    { date: '2026-12-15', cr: 12000, party: 'Old buyer' },
    { date: '2026-12-15', cr: 900, party: 'Bank', cat: 'Interest received' },
  ];
  const l = partyLedger({ invoices: inv, challans: ch, prices, passbook: { g, rows }, from: '2026-08-01' });
  const amit = l.byKey['amit-tex'];
  assert.equal(amit.billed, 315000 + 63000); // ₹3,150 typed; 3 × ₹200 + 5% GST
  assert.equal(amit.received, 320000);
  assert.equal(amit.owes, 58000);
  assert.equal(amit.since, '2026-12-09'); // the first bill is paid, the second not in full
  assert.equal(amit.lastPaid, '2026-12-12');
  assert.deepEqual(amit.payments.map((p) => [p.date, p.name]), [['2026-12-12', 'AMIT TEXTILES'], ['2026-12-05', 'Amit tex']]);
  assert.equal(amit.bills.length, 2); // the July bill is before the bank rows start
  const ravi = l.byKey.ravi;
  assert.equal(ravi.billed, 0); // its one challan has no price, and no Vyapar total typed
  assert.equal(ravi.partial, 1);
  assert.equal(ravi.since, '');
  assert.deepEqual(l.unlinked, [{ name: 'Old buyer', amount: 42000, count: 2, last: '2026-12-15' }]);
  // Paid more than billed
  const over = partyLedger({ invoices, challans, prices, passbook: { g: {}, rows: [{ date: '2026-12-03', cr: 400000, party: 'Amit tex' }] } });
  assert.equal(over.byKey['amit-tex'].owes, -85000);
  assert.equal(over.byKey['amit-tex'].since, '');
  // No bank rows: everything billed is owed, from the oldest bill
  const none = partyLedger({ invoices, challans, prices, passbook: { g: {}, rows: [] } });
  assert.equal(none.byKey['amit-tex'].owes, 315000);
  assert.equal(none.byKey['amit-tex'].since, '2026-12-02');
});
