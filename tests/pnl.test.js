import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  amountOn, withChange, dayMeters, firstDataDate, categoryCounts, powerUnits, readingTime, pnlFor, pnlDay, machinesFor,
  headingOrder, expenseList, FROM_START, POWER_RATE, profitRanking,
} from '../src/lib/pnl.js';
import { readingUse, dayChanges } from '../src/lib/salary.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makePnlStore } from '../src/store/pnlActions.js';
import { makeSalaryStore, describeSalaryLog, cellChange } from '../src/store/salaryActions.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

test('amounts from a date', () => {
  const h = withChange(withChange([], '2026-12-01', 61), '2026-12-05', 65);
  assert.deepEqual(h, [{ from: '2026-12-01', amount: 61 }, { from: '2026-12-05', amount: 65 }]);
  assert.equal(amountOn(h, '2026-11-30'), null);
  assert.equal(amountOn(h, '2026-12-04'), 61);
  assert.equal(amountOn(h, '2026-12-05'), 65);
  assert.equal(amountOn(withChange(h, '2026-12-05', 70), '2026-12-09'), 70); // same date replaced
  assert.equal(withChange(h, '2026-12-05', 70).length, 2);
  assert.equal(amountOn([{ from: FROM_START, amount: 40 }], '2026-01-01'), 40);
  assert.equal(amountOn(null, '2026-12-01'), null);
});

test('cashbook categories: what is counted elsewhere starts switched off', () => {
  for (const c of ['Salary', 'Wages', 'Advance (upad)', 'Electricity', 'Bank deposit', 'Party payment', 'Rent', 'EMI', 'Loan', 'Transfer to Viscose RFD']) {
    assert.equal(categoryCounts({}, c), false, c);
  }
  for (const c of ['Tea & food', 'Transport', 'Repairs', 'Other', 'Cash short', 'Diesel', 'Premium']) assert.equal(categoryCounts({}, c), true, c);
  assert.equal(categoryCounts({ Repairs: false, Rent: true }, 'Repairs'), false);
  assert.equal(categoryCounts({ Repairs: false, Rent: true }, 'Rent'), true);
});

test('electricity units from the morning readings: next − this, gaps spread, then an estimate', () => {
  const days = { '2026-12-02': { reading: 100 }, '2026-12-03': { reading: 109.4 }, '2026-12-05': { reading: 120 } };
  const p = powerUnits(days, '2026-12-01', '2026-12-07');
  assert.deepEqual(p['2026-12-01'], { units: 0, how: 'none' });
  assert.equal(p['2026-12-02'].units, 9.4);
  assert.equal(p['2026-12-02'].how, 'reading');
  assert.equal(p['2026-12-03'].units, 5.3);
  assert.equal(p['2026-12-03'].how, 'spread');
  assert.equal(p['2026-12-04'].how, 'spread');
  assert.equal(p['2026-12-05'].how, 'estimate');
  assert.equal(p['2026-12-05'].units, 6.67); // (9.4 + 5.3 + 5.3) / 3
  assert.equal(p['2026-12-07'].how, 'estimate');
  const down = powerUnits({ '2026-12-01': { reading: 50 }, '2026-12-02': { reading: 40 } }, '2026-12-01', '2026-12-01');
  assert.equal(down['2026-12-01'].how, 'down');
  assert.equal(down['2026-12-01'].units, 0);
  const one = powerUnits({ '2026-12-01': { reading: 50 } }, '2026-12-01', '2026-12-02');
  assert.equal(one['2026-12-01'].how, 'none'); // waits for the next reading
  assert.deepEqual(powerUnits({}, '2026-12-01', '2026-12-01')['2026-12-01'], { units: 0, how: 'none' });
  assert.deepEqual(readingUse(days, '2026-12'), { '2026-12-02': 9.4 });
});

test('electricity by the hour: readings at different times are shared out by the hours of each day (9 AM to 9 AM)', () => {
  const at = (d, hm) => Date.parse(d + 'T' + hm + ':00+05:30');
  // Read at 9 AM, then 9 PM (12 hours, 60 units), then 9 AM (12 hours, 60 units): 5 an hour.
  const days = {
    '2026-12-01': { reading: 1000, checks: { readingAt: at('2026-12-01', '09:00') } },
    '2026-12-02': { reading: 1060, checks: { readingAt: at('2026-12-01', '21:00') } }, // a time not on its date: 9 AM
    '2026-12-03': { reading: 1200, checks: { readingAt: at('2026-12-03', '21:00') } },
  };
  const p = powerUnits(days, '2026-12-01', '2026-12-03');
  // 1 Dec 9 AM to 2 Dec 9 AM: 60 units. 2 Dec 9 AM to 3 Dec 9 PM is 36 hours, 140 units: 93.33 for the 2nd.
  assert.equal(p['2026-12-01'].units, 60);
  assert.equal(p['2026-12-02'].units, 93.33);
  assert.equal(p['2026-12-02'].how, 'reading');
  // The 3rd: 12 hours read (46.67), the other 12 an estimate at the week's hourly use.
  assert.equal(p['2026-12-03'].how, 'estimate');
  assert.ok(p['2026-12-03'].units > 46.67);
  assert.equal(readingTime(days['2026-12-02'], '2026-12-02'), at('2026-12-02', '09:00'));
});

// A small month: two looms running, one idle, one switched off (the sold Rapier).
const input = {
  startDate: '2026-12-01',
  today: '2026-12-05',
  machines: {
    m1: { name: 'M1', designs: [{ from: '2026-11-20', designId: 'd1' }] },
    m2: { name: 'M2', designs: [{ from: '2026-11-20', designId: 'd2' }] },
    m3: { name: 'M3', designs: [{ from: '2026-11-20', designId: 'd1' }] },
    r9: { name: 'R9', active: false, designs: [] },
  },
  designs: { d1: { name: 'Butta', rate: 19 }, d2: { name: 'Pallu', rate: 24 } },
  prices: { d1: [{ from: FROM_START, amount: 40 }], d2: [{ from: '2026-12-01', amount: 61 }, { from: '2026-12-05', amount: 65 }] },
  workers: [
    { id: 'w1', name: 'Shanker', kind: 'meter' },
    { id: 'w2', name: 'Gautam', kind: 'meter' },
    { id: 's1', name: 'Ramesh', kind: 'monthly' },
    { id: 's2', name: 'Old master', kind: 'monthly', active: false },
    { id: 'h1', name: 'Helper', kind: 'daily' },
  ],
  workerPay: { w1: { amount: 0 }, w2: { amount: 0 }, s1: { amount: 25000 }, s2: { amount: 9300 }, h1: { amount: 500 }, _master: { pin: '482915' } },
  days: {
    '2026-12-02': {
      meters: { m1: { w1: 20, w2: '18+6' }, m2: { w1: 10 } },
      incentive: { w2: { machineId: 'm2', meters: 5, reason: 'Beam change' } },
      attendance: { s1: 'P', h1: 'H', s2: 'P' },
      reading: 100,
    },
    '2026-12-03': { meters: { m1: { w1: 10 } }, attendance: { s2: 'A' }, reading: 109.4 },
    '2026-12-05': { reading: 120 },
  },
  expenses: [
    { id: 'e1', name: 'Rent', heading: 'Fixed expenses', how: 'month', history: [{ from: FROM_START, amount: 31000 }] },
    { id: 'e2', name: 'Tea', heading: 'Fixed expenses', how: 'day', history: [{ from: '2026-12-01', amount: 100 }] },
    { id: 'e3', name: 'Sizing', heading: 'Fixed expenses', how: 'meter', history: [{ from: '2026-12-01', amount: 0.5 }] },
    { id: 'e4', name: 'Insurance', heading: 'Insurance', how: 'year', history: [{ from: '2026-12-01', amount: 36500 }] },
    { id: 'e5', name: 'Loom loan', heading: 'EMI', how: 'month', history: [{ from: '2026-12-01', amount: 15500 }, { from: '2026-12-03', amount: 0 }] },
  ],
  entries: [
    { date: '2026-12-02', type: 'out', amount: 150, category: 'Tea & food' },
    { date: '2026-12-02', type: 'out', amount: 2000, category: 'Wages' },
    { date: '2026-12-02', type: 'out', amount: 300, category: 'Repairs' },
    { date: '2026-12-02', type: 'in', amount: 999, category: 'Cash sales' },
    { date: '2026-12-02', type: 'out', amount: 5000, category: 'Transfer to Viscose RFD', transferId: 't1' },
    { date: '2026-12-02', type: 'out', amount: 70, category: 'Transport', deleted: true },
    { date: '2026-12-02', type: 'out', amount: 50, category: 'Tea & food' },
  ],
  bank: [{ id: 'b-1', date: '2026-12-02', name: 'Loom repair', amount: 1200 }],
  categories: { Repairs: false },
  powerRates: [],
};

const group = (d, label) => d.groups.find((g) => g.label === label);

test('a working day: earning from meters × price, every cost under its heading', () => {
  const d = pnlDay(input, '2026-12-02');
  assert.equal(d.meters, 54);
  assert.equal(d.earning, 237000); // 44 m × ₹40 + 10 m × ₹61
  assert.deepEqual(d.earnLines.map((x) => [x.name, x.meters, x.price, x.amount]), [['M1', 44, 40, 176000], ['M2', 10, 61, 61000]]);
  assert.deepEqual(d.groups.map((g) => g.label), ['Meter wages', 'Fixed salary', 'Daily salary', 'Fixed expenses', 'EMI', 'Insurance', 'Electricity', 'Cash expenses', 'Paid by bank']);
  const wages = group(d, 'Meter wages');
  assert.deepEqual(wages.items.map((x) => [x.name, x.amount]), [['Gautam', 45600], ['Shanker', 62000], ['Incentive · Gautam', 12000]]);
  assert.equal(wages.total, 119600);
  assert.deepEqual(group(d, 'Fixed salary').items.map((x) => [x.name, x.amount, x.salary]), [['Old master', 30000, true], ['Ramesh', 80645, true]]);
  assert.deepEqual(group(d, 'Daily salary').items.map((x) => [x.name, x.amount]), [['Helper', 25000]]); // half day
  assert.deepEqual(group(d, 'Fixed expenses').items.map((x) => [x.name, x.amount]), [['Rent', 100000], ['Tea', 10000], ['Sizing', 2700]]);
  assert.equal(group(d, 'EMI').total, 50000);
  assert.equal(group(d, 'Insurance').total, 10000);
  assert.equal(group(d, 'Electricity').total, 188000); // 9.4 × ₹200
  assert.equal(d.power.rate, POWER_RATE);
  assert.deepEqual(group(d, 'Cash expenses').items.map((x) => [x.name, x.amount, x.note]), [['Tea & food', 20000, '2 entries']]);
  assert.equal(group(d, 'Paid by bank').total, 120000);
  assert.equal(d.cost, 755945);
  assert.equal(d.result, 237000 - 755945);
  assert.deepEqual(d.warnings.map((w) => w.text), ['No meters for M3. Stopped, or not entered yet?']);
});

test('days without meters, a stopped EMI, staff who left, and electricity spread and estimated', () => {
  // Every day up to today (all: true), whatever was typed: the day-by-day sums themselves.
  const r = pnlFor(input, '2026-12-01', '2026-12-31', { all: true });
  assert.equal(r.from, '2026-12-01');
  assert.equal(r.to, '2026-12-05'); // up to today
  const [d1, , d3, d4, d5] = r.days;
  assert.equal(d1.cost, 270645); // Ramesh, Old master, rent, EMI, insurance; no reading yet
  assert.ok(d1.warnings.some((w) => w.text.startsWith('No meters entered')));
  assert.ok(d1.warnings.some((w) => w.text.startsWith('No meter reading')));
  assert.equal(d3.earning, 40000);
  assert.equal(group(d3, 'EMI'), undefined); // stopped from the 3rd
  assert.deepEqual(group(d3, 'Fixed salary').items.map((x) => x.name), ['Ramesh']); // Old master absent
  assert.equal(group(d3, 'Electricity').total, 106000); // (120 − 109.4) / 2 × ₹200
  assert.equal(group(d3, 'Electricity').how, 'spread');
  assert.equal(d3.cost, 326145);
  assert.ok(d3.warnings[0].text.startsWith('No meters for M2, M3'));
  assert.deepEqual(group(d4, 'Fixed salary').items.map((x) => x.name), ['Ramesh']); // Old master left after his last day
  assert.equal(d4.cost, 296645);
  assert.equal(group(d5, 'Electricity').total, 133400); // estimate: 6.67 × ₹200
  assert.ok(d5.warnings.some((w) => w.text.includes('estimate until the next morning')));
  assert.equal(r.totals.earning, 277000);
  assert.equal(r.totals.cost, 1973425);
  assert.equal(r.totals.result, 277000 - 1973425);
  assert.equal(d5.running, r.totals.result);
  assert.equal(r.totals.meters, 64);
  assert.equal(r.totals.groups['Meter wages'], 119600 + 19000);
  assert.deepEqual(r.order, ['Meter wages', 'Fixed salary', 'Daily salary', 'Fixed expenses', 'EMI', 'Insurance', 'Electricity', 'Cash expenses', 'Paid by bank']);
  assert.equal(pnlFor({ ...input, startDate: '2026-12-10' }, '2026-12-01', '2026-12-31', { all: true }).days.length, 0); // before the start
});

test('missing prices and wage rates are reported, not guessed', () => {
  const d = pnlDay({ ...input, prices: {}, designs: { d1: { name: 'Butta' }, d2: { name: 'Pallu', rate: 24 } } }, '2026-12-02');
  assert.equal(d.earning, 0);
  assert.ok(d.warnings.some((w) => w.text.startsWith('No price for Butta (M1)')));
  assert.ok(d.warnings.some((w) => w.text.startsWith('No price for Pallu (M2)')));
  assert.ok(d.warnings.some((w) => w.text.startsWith('No wage rate for Butta (M1)')));
  assert.deepEqual(group(d, 'Meter wages').items.map((x) => x.name), ['Shanker', 'Incentive · Gautam']); // only M2's meters have a rate
});

test('machines: earning minus meter wages, idle looms shown, sold looms left out', () => {
  const m = machinesFor(input, '2026-12-01', '2026-12-31');
  assert.deepEqual(m.rows.map((r) => [r.name, r.meters, r.earning, r.wages, r.left]), [
    ['M1', 54, 216000, 102600, 113400],
    ['M2', 10, 61000, 36000, 25000],
    ['M3', 0, 0, 0, 0],
  ]);
  assert.deepEqual(m.totals, { meters: 64, earning: 277000, wages: 138600, left: 138400 });
});

test('small helpers', () => {
  assert.equal(dayMeters(input.days['2026-12-02']), 54);
  assert.equal(firstDataDate(input.days), '2026-12-02');
  assert.equal(firstDataDate({}), null);
  assert.deepEqual(headingOrder([{ heading: 'Repairs' }, { heading: 'EMI' }, { heading: 'Insurance' }]), ['Fixed salary', 'Daily salary', 'Fixed expenses', 'EMI', 'Insurance', 'Repairs']);
  assert.deepEqual(expenseList({ items: { b: { name: 'B', order: 2 }, a: { name: 'A', order: 1 } } }).map((x) => x.id), ['a', 'b']);
});

test('P&L store: prices, the expense list, bank payments and settings, each with a history line', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const p = makePnlStore(backend);
  let docs = {};
  backend.watchCol(['salary', 'jacquard', 'pnl'], (st) => {
    docs = {};
    for (const it of st.items) docs[it.id] = it;
  });
  let log = [];
  backend.watchCol(['salary', 'jacquard', 'log'], (st) => (log = st.items));

  await p.setPrice({ designId: 'd1', designName: 'Butta', history: [], from: FROM_START, amount: 40 }, 'Gaurav');
  await p.setPrice({ designId: 'd1', designName: 'Butta', history: docs.prices.designs.d1, from: '2026-12-10', amount: 42 }, 'Gaurav');
  assert.deepEqual(docs.prices.designs.d1, [{ from: FROM_START, amount: 40 }, { from: '2026-12-10', amount: 42 }]);

  const id = await p.addExpense({ name: 'Rent', heading: 'Fixed expenses', how: 'month', amount: 30000, from: '2026-12-01' }, 'Gaurav');
  let item = expenseList(docs.expenses).find((x) => x.id === id);
  assert.deepEqual(item.history, [{ from: '2026-12-01', amount: 30000 }]);
  await p.changeAmount(item, { from: '2027-01-01', amount: 50000 }, 'Gaurav');
  await p.editExpense({ id }, { name: 'Shed rent', heading: 'Fixed expenses', how: 'month' }, 'Gaurav');
  item = expenseList(docs.expenses).find((x) => x.id === id);
  assert.equal(item.name, 'Shed rent');
  assert.equal(item.history.length, 2); // the edit keeps the amounts
  await p.changeAmount(item, { from: '2027-02-01', amount: 0 }, 'Gaurav');
  await p.removeExpense(item, 'Gaurav');
  assert.equal(expenseList(docs.expenses).length, 0);

  await p.startList('Gaurav');
  assert.equal(expenseList(docs.expenses).length, 0);
  assert.equal(docs.settings.listStart, 'empty');
  assert.equal(docs.settings.listChecked, false);
  await p.markListChecked('Gaurav');
  assert.equal(docs.settings.listChecked, true);

  await p.addBank({ date: '2026-12-08', name: 'Loom repair', amount: 1200, note: 'UPI' }, 'Gaurav');
  const bank = Object.values(docs).find((x) => x.kind === 'bank');
  assert.ok(bank.id.startsWith('b-'));
  assert.equal(bank.amount, 1200);
  await p.removeBank(bank, 'Gaurav');
  assert.equal(Object.values(docs).filter((x) => x.kind === 'bank').length, 0);

  await p.setPowerRate([], FROM_START, 200, 'Gaurav');
  await p.setCategory('Repairs', false, 'Gaurav');
  await p.setCategory('Tea & food', true, 'Gaurav');
  await p.setStartDate('2026-12-07', 'Gaurav');
  assert.deepEqual(docs.settings.power, [{ from: FROM_START, amount: 200 }]);
  assert.deepEqual(docs.settings.categories, { Repairs: false, 'Tea & food': true });
  assert.equal(docs.settings.startDate, '2026-12-07');

  const words = log.map((it) => describeSalaryLog(it));
  assert.equal(log.length, 15);
  assert.ok(words.every((w) => !w.endsWith('made a change')), words.join('\n'));
  assert.ok(words.includes('Gaurav set the P&L price of Butta to ₹42/m from 2026-12-10'));
  assert.ok(words.includes('Gaurav started the P&L expense list empty'));
  // A list started earlier from the old Excel still reads well in the history.
  assert.equal(describeSalaryLog({ action: 'pnl-list-start', source: 'august', count: 10, by: 'Gaurav' }), 'Gaurav started the P&L expense list from the old Excel (10 items)');
  assert.ok(words.includes('Gaurav stopped Shed rent from 2027-02-01'));
});

test('salary sheet: the DGVCL reading box is saved on its own and shows in the history', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  const c = cellChange({ meters: { m1: { w1: 12 } } }, { kind: 'pwr' }, 13148.8);
  assert.deepEqual(c.patch, { reading: 13148.8 });
  assert.equal(c.after.reading, 13148.8);
  assert.deepEqual(c.after.meters, { m1: { w1: 12 } });
  // another box keeps the reading in the day it gives back
  assert.equal(cellChange(c.after, { kind: 'm', machineId: 'm1', workerId: 'w1' }, 13).after.reading, 13148.8);
  assert.deepEqual(dayChanges({}, c.after, { m1: 'M1', w1: 'Shanker' }), ['M1 · Shanker – → 12', 'DGVCL reading – → 13148.8']);

  let days = [];
  s.watchCol(['days'], (st) => (days = st.items));
  let log = [];
  s.watchCol(['log'], (st) => (log = st.items));
  await s.saveCells({ items: [{ date: '2026-12-08', before: null, ...cellChange(null, { kind: 'pwr' }, 13148.8) }], workers: {}, machineNames: {}, workerNames: {}, by: 'Supervisor' });
  assert.equal(days.find((d) => d.id === '2026-12-08').reading, 13148.8);
  assert.equal(describeSalaryLog(log[0]), 'Supervisor saved 2026-12-08: DGVCL reading – → 13148.8');
  const before = days.find((d) => d.id === '2026-12-08');
  await s.saveCells({ items: [{ date: '2026-12-08', before, ...cellChange(before, { kind: 'pwr' }, null) }], workers: {}, machineNames: {}, workerNames: {}, by: 'Supervisor' });
  assert.equal(days.find((d) => d.id === '2026-12-08').reading, undefined);
});

test('the P&L with GST: the earning grows by the GST %, the costs stay', async () => {
  const { withGst } = await import('../src/lib/pnl.js');
  const r = {
    from: '2026-12-01', to: '2026-12-02', order: [],
    days: [
      { date: '2026-12-01', earning: 100000, cost: 30000, result: 70000, results: { none: 80000, interest: 70000, all: 60000 }, running: 70000 },
      { date: '2026-12-02', earning: 0, cost: 30000, result: -30000, results: { none: -20000, interest: -30000, all: -40000 }, running: 40000 },
    ],
    totals: { earning: 100000, cost: 60000, result: 40000, results: { none: 60000, interest: 40000, all: 20000 }, meters: 10 },
  };
  const x = withGst(r, 5);
  assert.equal(x.days[0].earning, 105000);
  assert.equal(x.days[0].result, 75000);
  assert.equal(x.days[1].running, 45000);
  assert.equal(x.totals.earning, 105000);
  assert.equal(x.totals.cost, 60000);
  assert.equal(x.totals.gst, 5000);
  assert.equal(x.totals.results.all, 25000);
  assert.equal(r.totals.earning, 100000);
});

test('the P&L runs to the newest day with meters typed; the costs after it wait; looms missing are named', () => {
  // Today is 5 Dec. 3 Dec has meters for M1 only, so the P&L counts up to 3 Dec and names M2
  // (it ran on 2 Dec, but has no meters and no stop reason on 3 Dec).
  const r = pnlFor(input, '2026-12-01', '2026-12-31');
  assert.equal(r.to, '2026-12-03');
  assert.equal(r.days.length, 3);
  assert.deepEqual(r.gaps.map((g) => [g.name, g.dates]), [['M2', ['2026-12-03']]]);
  const every = pnlFor(input, '2026-12-01', '2026-12-31', { all: true });
  const after = every.days.filter((d) => d.date > '2026-12-03');
  assert.deepEqual(r.waiting, { from: '2026-12-04', to: '2026-12-05', cost: after.reduce((a, d) => a + d.cost, 0) });
  assert.equal(r.totals.cost + r.waiting.cost, every.totals.cost);
  // A stop reason for M2 on 3 Dec takes it off the list.
  const stopped = { ...input, days: { ...input.days, '2026-12-03': { ...input.days['2026-12-03'], stops: { m2: 'beam' } } } };
  assert.equal(pnlFor(stopped, '2026-12-01', '2026-12-31').gaps.length, 0);
  // A single day's page still shows a day with nothing typed.
  assert.equal(pnlDay(input, '2026-12-04').date, '2026-12-04');
  // A month long past is not cut.
  assert.equal(pnlFor({ ...input, today: '2027-03-01' }, '2026-12-01', '2026-12-31').to, '2026-12-31');
});

test('which loom and which design makes money, and the meters a day to break even', () => {
  // Without the 3 Dec meters, the P&L runs to 2 Dec.
  const inp = { ...input, days: { ...input.days, '2026-12-03': { ...input.days['2026-12-03'], meters: {} } } };
  // 1–2 Dec (the last complete day): M1 wove 44 m of Butta, M2 10 m of Pallu.
  const r = profitRanking(inp, '2026-12-01', '2026-12-31');
  assert.equal(r.to, '2026-12-02');
  assert.deepEqual(r.rows.map((x) => [x.name, x.meters, x.earning, x.wages]), [['M2', 10, 61000, 36000], ['M1', 44, 176000, 83600]]);
  const all = pnlFor(inp, '2026-12-01', '2026-12-31');
  assert.equal(r.totals.wages, 119600); // the P&L's meter wages, incentive included
  assert.equal(r.totals.other, all.totals.cost - 119600);
  assert.equal(r.totals.profit, all.totals.result);
  assert.equal(r.rows.reduce((s, x) => s + x.profit, 0), all.totals.result);
  assert.equal(r.rows[0].other, Math.round((10 * r.totals.other) / 54));
  assert.ok(r.rows[0].perMeter > r.rows[1].perMeter);
  assert.equal(r.breakEven.days, 2);
  assert.equal(r.breakEven.perDay, 27);
  assert.equal(r.breakEven.need, null); // each meter loses money even before the fixed costs
  const d = profitRanking(inp, '2026-12-01', '2026-12-31', 'design');
  assert.deepEqual(d.rows.map((x) => x.name), ['Pallu', 'Butta']);
  // Better prices: each meter leaves money after wages and electricity, so there is a break-even.
  const rich = profitRanking({ ...inp, prices: { d1: [{ from: FROM_START, amount: 400 }], d2: [{ from: FROM_START, amount: 600 }] } }, '2026-12-01', '2026-12-31');
  const fixed = all.totals.cost - 119600 - all.totals.groups.Electricity;
  const margin = (2360000 - 119600 - all.totals.groups.Electricity) / 54;
  assert.equal(rich.breakEven.margin, Math.round(margin));
  assert.equal(rich.breakEven.fixedPerDay, Math.round(fixed / 2));
  assert.equal(rich.breakEven.need, Math.round(fixed / 2 / margin));
  assert.equal(profitRanking(inp, '2026-12-20', '2026-12-31').rows.length, 0); // nothing due yet
});

test('supervisor cash: cash given to him is not an expense, what he spent is', () => {
  const plain = pnlDay(input, '2026-12-02');
  const more = {
    ...input,
    entries: [...input.entries, { id: 'g1', type: 'out', date: '2026-12-02', amount: 5000, category: 'Given to supervisor' }],
    supSpends: [
      { id: 's1', date: '2026-12-02', amount: 300, category: 'Transport', note: 'auto' },
      { id: 's2', date: '2026-12-02', amount: 999, category: 'Transport', deleted: true },
    ],
  };
  const d = pnlDay(more, '2026-12-02');
  assert.deepEqual(group(d, 'Cash expenses').items.map((x) => [x.name, x.amount]), [['Tea & food', 20000], ['Transport', 30000]]);
  assert.equal(d.cost, plain.cost + 30000);
});
