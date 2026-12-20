import { test } from 'node:test';
import assert from 'node:assert/strict';
import { usualUnits, readingJump } from '../src/lib/reading.js';
import { designChange } from '../src/lib/salary.js';

test('a meter reading with more than twice the usual units a day is caught', () => {
  const days = {};
  let r = 45000;
  for (let d = 1; d <= 18; d++) {
    r += d === 6 ? 30 : 15; // one heavy day doesn't move the middle value
    days['2026-12-' + String(d).padStart(2, '0')] = { reading: r };
  }
  delete days['2026-12-10']; // a day not typed: the next one counts its two days
  assert.equal(usualUnits(days, '2026-12-19'), 15);
  assert.equal(usualUnits({ '2026-12-01': { reading: 5 }, '2026-12-02': { reading: 9 } }, '2026-12-03'), null); // too few
  const last = days['2026-12-18'].reading;
  assert.equal(readingJump(days, '2026-12-19', last + 16).high, false);
  const j = readingJump(days, '2026-12-19', last * 10); // an extra digit
  assert.equal(j.high, true);
  assert.equal(j.prev.date, '2026-12-18');
  // Two days since the last reading: 50 units is 25 a day, under twice 15.
  assert.equal(readingJump(days, '2026-12-20', last + 50).high, false);
  assert.equal(readingJump(days, '2026-12-20', last + 70).high, true);
  assert.equal(readingJump(days, '2026-12-19', last - 5), null); // lower: caught elsewhere
  assert.equal(readingJump({}, '2026-12-19', 100), null);
});

test('a design change shows the meters it changes and their pay at both rates', () => {
  const designs = { a: { name: 'Bridal', rate: 3.6 }, b: { name: 'Butta', rate: 2.4 }, c: { name: 'Plain', rate: 2 } };
  const machine = { id: 'm3', name: 'M3', designs: [{ from: '2026-12-01', designId: 'a' }, { from: '2026-12-18', designId: 'c' }] };
  const days = {
    '2026-12-09': { meters: { m3: { w1: 50 } } },
    '2026-12-10': { meters: { m3: { w1: 20, w2: '10+5' } }, incentive: { w3: { machineId: 'm3', meters: 5 } } },
    '2026-12-12': { meters: { m3: { w1: 30 }, m4: { w1: 99 } } },
    '2026-12-18': { meters: { m3: { w1: 40 } } }, // the next change takes over
  };
  const ch = designChange({ days, machine, designs, designId: 'b', from: '2026-12-10', today: '2026-12-20' });
  assert.equal(ch.oldId, 'a');
  assert.equal(ch.until, '2026-12-18');
  assert.equal(ch.meters, 70);
  assert.equal(ch.oldPay, 25200); // 70 m × ₹3.60
  assert.equal(ch.newPay, 16800); // 70 m × ₹2.40
  assert.deepEqual(ch.oldRates, [3.6]);
  // Without pay: meters only.
  const names = designChange({ days, machine, designId: 'b', from: '2026-12-10', today: '2026-12-20' });
  assert.equal(names.meters, 70);
  assert.equal(names.newPay, 0);
  assert.equal(names.newRate, null);
});
