import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loomBoard, monthMeters, monthPace, workerDays, loomDays, searchList, searchEntries, staleDays } from '../src/lib/deskHome.js';

const machineList = [
  { id: 'm1', name: 'L1', designs: [{ from: '2026-12-01', designId: 'd1' }] },
  { id: 'm2', name: 'L2' },
  { id: 'm3', name: 'L3', active: false },
];
const workerList = [
  { id: 'w1', name: 'Ramesh' },
  { id: 'w2', name: 'Suresh' },
];
const designNames = { d1: { name: 'Peacock' } };
const days = {
  '2026-12-01': { meters: { m1: { w1: 40 }, m2: { w2: 30 } } },
  '2026-12-02': { meters: { m1: { w1: 42 } }, stops: { m2: 'repair' } },
  '2026-12-03': { meters: { m1: { w1: '18+6', w2: 20 }, m2: { w2: 32 } } },
};

test('loom board: workers, design, state and 7 days', () => {
  const b = loomBoard({ days, machineList, workerList, designNames, date: '2026-12-03' });
  assert.equal(b.length, 2);
  assert.equal(b[0].meters, 44);
  assert.deepEqual(b[0].workers.map((w) => w.name), ['Ramesh', 'Suresh']);
  assert.equal(b[0].design, 'Peacock');
  assert.equal(b[0].state, 'run');
  assert.deepEqual(b[0].spark.slice(-3), [40, 42, 44]);
  const d2 = loomBoard({ days, machineList, workerList, designNames, date: '2026-12-02' });
  assert.equal(d2[1].state, 'stop');
  assert.equal(d2[1].design, '');
});

test('month meters, running total and pace', () => {
  const m = monthMeters(days, '2026-12', '2026-12-03');
  assert.deepEqual(m.daily, [70, 42, 76]);
  assert.deepEqual(m.running, [70, 112, 188]);
  assert.equal(m.dates.length, 31);
  assert.equal(monthPace(m, '2026-12-03'), Math.round((188 / 3) * 31));
  assert.equal(monthPace(monthMeters(days, '2026-12', '2026-12-02'), '2026-12-02'), null);
});

test('one worker and one loom over days', () => {
  const w = workerDays({ days, machineList, workerId: 'w2', from: '2026-12-01', to: '2026-12-03' });
  assert.equal(w.total, 82);
  assert.equal(w.worked, 2);
  assert.deepEqual(w.looms.map((l) => l.name), ['L2', 'L1']);
  const l = loomDays({ days, workerList, designNames, machine: machineList[1], from: '2026-12-01', to: '2026-12-03' });
  assert.equal(l.ran, 2);
  assert.equal(l.days[1].stop, 'repair');
  assert.deepEqual(l.days[2].workers, ['Suresh']);
});

test('search finds pages, workers and looms', () => {
  const items = [
    { id: 'sheet', label: 'Daily sheet', icon: '📒' },
    { id: 'pmonth', label: 'P&L by month', icon: '📊' },
  ];
  const all = searchEntries({ items, workerList, machineList, seesSheet: true });
  assert.equal(all.length, 2 + 2 + 2);
  assert.deepEqual(searchList(all, 'sur').map((e) => e.label), ['Suresh']);
  assert.deepEqual(searchList(all, 'sheet').map((e) => e.id), ['sheet']);
  assert.deepEqual(searchList(all, 'l2').map((e) => e.kind), ['loom']);
  assert.equal(searchList(all, '').length, 0);
  assert.equal(searchEntries({ items, workerList, machineList, seesSheet: false }).length, 2);
  assert.equal(staleDays('2026-12-01', '2026-12-13'), 12);
  assert.equal(staleDays('', '2026-12-13'), null);
});
