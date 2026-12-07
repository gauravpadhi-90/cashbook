import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayIST, addDays, daysBetween, monthDays, shiftMonth, isDate } from '../src/lib/dates.js';
import {
  rupees, toPaise, closingOn, openingOn, dayFlow, canCloseDay, countTotal, compareCash,
  dayStatus, streaks, monthStats, monthGrid, categorySuggestions, validateEntry,
} from '../src/lib/ledger.js';

const settings = { openingBalance: 10000, startDate: '2026-12-01' };
const entries = [
  { id: 'a', date: '2026-12-01', type: 'in', amount: 5000, category: 'Cash sales', createdAt: 1 },
  { id: 'b', date: '2026-12-01', type: 'out', amount: 1200.5, category: 'Tea & food', createdAt: 2 },
  { id: 'c', date: '2026-12-02', type: 'out', amount: 300, category: 'Transport', createdAt: 3 },
  { id: 'd', date: '2026-11-30', type: 'in', amount: 99999, category: 'Old', createdAt: 0 },
];

test('India date rolls over at 18:30 UTC', () => {
  assert.equal(todayIST(Date.UTC(2026, 11, 7, 18, 29)), '2026-12-07');
  assert.equal(todayIST(Date.UTC(2026, 11, 7, 18, 30)), '2026-12-08');
});

test('date helpers', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-12-01', '2026-12-07'), 6);
  assert.equal(monthDays('2026-02').length, 28);
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.ok(isDate('2026-12-07'));
  assert.ok(!isDate('2026-13-07'));
});

test('rupees uses Indian grouping', () => {
  assert.equal(rupees(0), '₹0');
  assert.equal(rupees(12345600), '₹1,23,456');
  assert.equal(rupees(100050), '₹1,000.50');
  assert.equal(rupees(-25000), '-₹250');
  assert.equal(rupees(500, { sign: true }), '+₹5');
});

test('paise avoid float errors', () => {
  assert.equal(toPaise(0.1 + 0.2), 30);
  assert.equal(toPaise('1200.50'), 120050);
});

test('closing balance ignores entries before the start date', () => {
  assert.equal(closingOn(entries, settings, '2026-12-01'), 1000000 + 500000 - 120050);
  assert.equal(closingOn(entries, settings, '2026-12-02'), 1000000 + 500000 - 120050 - 30000);
  assert.equal(openingOn(entries, settings, '2026-12-02'), closingOn(entries, settings, '2026-12-01'));
  assert.equal(openingOn(entries, settings, '2026-12-01'), 1000000);
});

test('a late entry changes later closing balances', () => {
  const late = entries.concat({ id: 'e', date: '2026-12-01', type: 'out', amount: 100, category: 'x', createdAt: 9 });
  assert.equal(closingOn(late, settings, '2026-12-02'), closingOn(entries, settings, '2026-12-02') - 10000);
  assert.deepEqual(dayFlow(entries, '2026-12-01'), { cashIn: 500000, cashOut: 120050 });
});

test('no-expense rule', () => {
  assert.equal(canCloseDay(entries, '2026-12-01', false), true); // has cash out
  assert.equal(canCloseDay([], '2026-12-03', false), false);
  assert.equal(canCloseDay([], '2026-12-03', true), true);
  assert.equal(canCloseDay([{ date: '2026-12-03', type: 'in' }], '2026-12-03', false), false);
});

test('currency count and difference', () => {
  const total = countTotal({ 500: 2, 200: 1, 100: 3, 50: 0, 20: 4, 10: 5 }, 37.5);
  assert.equal(total, (1000 + 200 + 300 + 80 + 50) * 100 + 3750);
  assert.deepEqual(compareCash(1000, 1000), { diff: 0, state: 'match' });
  assert.deepEqual(compareCash(900, 1000), { diff: -100, state: 'short' });
  assert.deepEqual(compareCash(1100, 1000), { diff: 100, state: 'extra' });
  assert.equal(countTotal({ 500: -3, 200: 1.9 }), 20000); // bad input is cleaned
});

const days = {
  '2026-12-01': { countedAt: 1, difference: 0 },
  '2026-12-02': { countedAt: 1, difference: -5000 },
  '2026-12-03': { countedAt: 1, difference: 0 },
  // 12-04 missed
  '2026-12-05': { countedAt: 1, difference: 0 },
  '2026-12-06': { countedAt: 1, difference: 0 },
};

test('day status', () => {
  const s = (d, today = '2026-12-07') => dayStatus(d, days, today, '2026-12-01');
  assert.equal(s('2026-12-01'), 'perfect');
  assert.equal(s('2026-12-02'), 'diff');
  assert.equal(s('2026-12-04'), 'missed');
  assert.equal(s('2026-12-07'), 'pending');
  assert.equal(s('2026-12-08'), 'future');
  assert.equal(s('2026-11-30'), 'before');
});

test('streaks: open today keeps yesterday streak alive', () => {
  assert.deepEqual(streaks(days, '2026-12-07', '2026-12-01'), { current: 2, best: 3, perfect: 4 });
  const counted = { ...days, '2026-12-07': { countedAt: 1, difference: 0 } };
  assert.equal(streaks(counted, '2026-12-07', '2026-12-01').current, 3);
  assert.equal(streaks(days, '2026-12-08', '2026-12-01').current, 0); // 12-07 was missed
});

test('month stats and grid', () => {
  assert.deepEqual(monthStats(days, '2026-12', '2026-12-07', '2026-12-01'), { counted: 5, perfect: 4, missed: 1 });
  const grid = monthGrid('2026-12'); // 1 Dec 2026 is a Tuesday
  assert.equal(grid.slice(0, 3).filter((c) => c === null).length, 2);
  assert.equal(grid[2], '2026-12-01');
});

test('category suggestions put recent ones first', () => {
  const list = categorySuggestions(entries, 'out');
  assert.equal(list[0], 'Transport');
  assert.ok(list.includes('Salary'));
  assert.equal(new Set(list).size, list.length);
});

test('entry validation', () => {
  const ok = { type: 'out', amount: 10, date: '2026-12-02', category: 'Tea' };
  const ctx = { startDate: '2026-12-01', today: '2026-12-07' };
  assert.equal(validateEntry(ok, ctx), '');
  assert.match(validateEntry({ ...ok, amount: 0 }, ctx), /amount/i);
  assert.match(validateEntry({ ...ok, date: '2026-12-09' }, ctx), /future/i);
  assert.match(validateEntry({ ...ok, date: '2026-11-01' }, ctx), /started/i);
  assert.match(validateEntry({ ...ok, category: ' ' }, ctx), /category/i);
});
