import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loomGrid, workerGrid, powerMonth, beamTable, payTable, payByLoom, upadIn, cashByCategory, findCash, bankAccounts, bankRows } from '../src/lib/deskWork.js';

// Made-up looms, workers and figures (never real business data).
const machineList = [
  { id: 'm2', name: 'L2', designs: [{ from: '2026-11-01', designId: 'd1' }] },
  { id: 'm1', name: 'L1', designs: [{ from: '2026-11-01', designId: 'd1' }] },
  { id: 'm9', name: 'Old', active: false, designs: [] },
];
const workerList = [
  { id: 'w1', name: 'Asha', kind: 'meter' },
  { id: 'w2', name: 'Bala', kind: 'meter' },
  { id: 's1', name: 'Chandu', kind: 'monthly' },
  { id: 'x1', name: 'Gone', kind: 'meter', active: false },
];
const days = {
  '2026-12-01': { meters: { m1: { w1: 40 }, m2: { w2: '30+5' } }, attendance: { s1: 'P' }, reading: 100 },
  '2026-12-02': { meters: { m1: { w1: 42 } }, stops: { m2: 'repair' }, attendance: { s1: 'H' }, reading: 110 },
  '2026-12-03': { meters: { m1: { w1: 10, w2: 30 }, m2: { w2: 36 } }, attendance: { s1: 'A' }, reading: 130 },
};

test('production grid: looms by day, stops and totals', () => {
  const g = loomGrid({ days, machineList, month: '2026-12', today: '2026-12-03' });
  assert.deepEqual(g.dates, ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.deepEqual(g.rows.map((r) => r.name), ['L1', 'L2']);
  assert.deepEqual(g.rows[0].cells.map((c) => c.m), [40, 42, 40]);
  assert.equal(g.rows[1].cells[1].stop, 'repair');
  assert.equal(g.rows[1].total, 71);
  assert.equal(g.rows[1].ran, 2);
  assert.deepEqual(g.dayTotals, [75, 42, 76]);
  assert.equal(g.total, 193);
});

test('worker grid: weavers meters a day, staff attendance', () => {
  const g = workerGrid({ days, workerList, month: '2026-12', today: '2026-12-03' });
  assert.deepEqual(g.weavers.map((w) => w.name), ['Asha', 'Bala']);
  assert.equal(g.weavers[1].total, 101);
  assert.equal(g.weavers[1].days, 2);
  assert.deepEqual(g.staff[0].cells.map((c) => c.mark), ['P', 'H', 'A']);
  assert.equal(g.staff[0].present, 1);
});

test('electricity: units from the readings against the meters', () => {
  const p = powerMonth({ days, month: '2026-12', today: '2026-12-03' });
  assert.equal(p.rows[0].units, 10);
  assert.equal(p.rows[0].how, 'reading');
  assert.equal(p.rows[0].per100, 13.33);
  assert.equal(p.rows[1].units, 20);
  assert.equal(p.rows[2].how, 'estimate');
  assert.equal(p.readings, 3);
});

test('beams: running, beran and replaced', () => {
  const beams = [
    { id: 'b1', machineId: 'm1', slot: 1, date: '2026-12-01', meters: 200, qualityName: 'Gada', at: 1 },
    { id: 'b0', machineId: 'm1', slot: 1, date: '2026-11-20', meters: 100, qualityName: 'Gada', at: 1 },
    { id: 'b2', machineId: 'm2', slot: 1, date: '2026-11-25', meters: 300, finished: { date: '2026-12-02' } },
  ];
  const run = beamTable({ beams, days, today: '2026-12-03', workerList, machineList, state: 'running' });
  assert.deepEqual(run.map((r) => r.id), ['b1']);
  assert.equal(run[0].woven, 122);
  assert.equal(run[0].left, 48); // 85% of 200 m (the shortage) − 122 m woven
  assert.equal(run[0].pct, 61);
  const all = beamTable({ beams, days, today: '2026-12-03', workerList, machineList, state: 'all' });
  assert.equal(all.find((r) => r.id === 'b0').level, 'replaced');
  assert.equal(beamTable({ beams, days, today: '2026-12-03', workerList, machineList, state: 'beran' })[0].beranOn, '2026-12-02');
});

test('salary table: earned, upad cut and what was paid', () => {
  const machines = Object.fromEntries(machineList.map((m) => [m.id, m]));
  const designs = { d1: { name: 'Butta', rate: [{ from: '2026-01-01', amount: 2 }] } };
  const rows = payTable({
    workerList,
    workerPay: { s1: { amount: 15000 } },
    days,
    machines,
    designs,
    period: '2026-12-1',
    pays: [{ period: '2026-12-1', workerId: 'w2', gross: 20000, advanceCut: 5000, net: 15000, mode: 'cash', paidOn: '2026-12-16' }],
    advances: [{ workerId: 'w1', amount: 50 }, { workerId: 'w2', amount: 100 }],
  });
  assert.deepEqual(rows.map((r) => r.name), ['Asha', 'Bala', 'Chandu']);
  const asha = rows[0];
  assert.equal(asha.meters, 92);
  assert.equal(asha.upad, 5000);
  assert.equal(asha.paid, null);
  assert.equal(asha.toPay, Math.max(0, asha.earned - asha.cut));
  assert.equal(rows[1].paid.net, 15000);
  assert.equal(rows[1].toPay, 0);
  assert.equal(rows[1].upad, 5000);
  assert.equal(rows[2].absent, 1);
  assert.deepEqual(payByLoom([{ machineId: 'm1', date: 'a', meters: 2, pay: 10 }, { machineId: 'm1', date: 'b', meters: 3, pay: 15 }]), [{ machineId: 'm1', meters: 5, pay: 25, days: 2 }]);
  assert.deepEqual(upadIn([{ id: 'u', date: '2026-12-02', workerId: 'w1', amount: 50 }, { id: 'v', date: '2026-11-02', amount: 9 }], '2026-12-01', '2026-12-15').map((u) => u.amount), [5000]);
});

test('cash book: by category and search', () => {
  const rows = [
    { entry: { type: 'out', category: 'Tea', amount: 50, note: 'morning' }, balance: 0 },
    { entry: { type: 'out', category: 'Tea', amount: 30, note: '' }, balance: 0 },
    { entry: { type: 'in', category: 'Bank withdraw', amount: 1000, note: 'HDFC' }, balance: 0 },
  ];
  const c = cashByCategory(rows);
  assert.deepEqual(c.out, [{ category: 'Tea', total: 8000, count: 2 }]);
  assert.equal(c.in[0].total, 100000);
  assert.equal(findCash(rows, 'hdfc').length, 1);
  assert.equal(findCash(rows, '').length, 3);
});

test('bank: accounts with their latest balance, rows newest first', () => {
  const a = bankAccounts([{ group: 'jacquard', accounts: { c: { name: 'Card', kind: 'card' }, o: { name: 'OD', kind: 'od', last: { date: '2026-12-01', bal: -500 } }, b: { name: 'Current', kind: 'bank', last: { date: '2026-12-03', bal: 900 } } } }], '2026-12-05');
  assert.deepEqual(a.map((x) => x.name), ['Current', 'OD', 'Card']);
  assert.equal(a[0].stale, 2);
  assert.equal(a[2].bal, null);
  assert.deepEqual(bankRows([{ text: 'NEFT A' }, { text: 'UPI B' }], '').map((r) => r.text), ['UPI B', 'NEFT A']);
  assert.equal(bankRows([{ text: 'NEFT A' }, { text: 'UPI B' }], 'upi').length, 1);
});
