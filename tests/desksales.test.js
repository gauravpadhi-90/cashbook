import { test } from 'node:test';
import assert from 'node:assert/strict';
import { periodOf, monthsSince, sortRows, challanRows, billRows, partyRows, partyPrices, sumRows, pnlMonths } from '../src/lib/deskSales.js';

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
