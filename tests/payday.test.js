import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { halfOver, openingHalf, halfNotTyped, unmarkedDays, dayList, startCut, cashNotes, notesWords } from '../src/lib/payday.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeSalaryStore } from '../src/store/salaryActions.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

test('a half is paid once it is over; Pay opens on the last one while someone in it is unpaid', () => {
  assert.equal(halfOver('2026-12-1', '2026-12-15'), false); // its last day
  assert.equal(halfOver('2026-12-1', '2026-12-16'), true);
  assert.equal(halfOver('2026-12-2', '2026-12-31'), false);
  assert.equal(halfOver('2026-12-2', '2027-01-01'), true);
  assert.equal(halfOver('2026-11-2', '2026-12-01'), true);
  const asked = [];
  assert.equal(openingHalf('2026-12-20', (p) => (asked.push(p), true)), '2026-12-1');
  assert.deepEqual(asked, ['2026-12-1']);
  assert.equal(openingHalf('2026-12-20', () => false), '2026-12-2');
  assert.equal(openingHalf('2026-12-05', (p) => p === '2026-11-2'), '2026-11-2');
});

test('days of a half not typed yet, and staff with no attendance on days the looms ran', () => {
  const list = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
  const days = {};
  for (let d = 16; d <= 30; d++) days['2026-11-' + d] = { meters: { a: { w1: 20 }, b: { w2: 18 } } };
  for (let d = 1; d <= 13; d++) days['2026-12-' + String(d).padStart(2, '0')] = { meters: { a: { w1: 20 }, b: { w2: 18 } }, attendance: { s1: 'P', s2: 'P' } };
  days['2026-12-14'] = { meters: { a: { w1: 20 } }, attendance: { s2: 'P' } }; // b missing, s1 not marked
  days['2026-12-05'].attendance = { s2: 'H' }; // s1 not marked
  days['2026-12-06'] = { meters: {}, attendance: {} }; // looms didn't run: no mark needed
  days['2026-12-13'].attendance = {}; // nobody marked (a staff day off): not counted
  // 15 Dec: nothing typed yet.
  assert.deepEqual(halfNotTyped(days, list, '2026-12-1', '2026-12-20'), ['2026-12-06', '2026-12-14', '2026-12-15']);
  assert.deepEqual(halfNotTyped(days, list, '2026-11-2', '2026-12-20'), []);
  assert.deepEqual(unmarkedDays(days, 's1', '2026-12-1', '2026-12-20'), ['2026-12-05', '2026-12-14']);
  // Never marked in the half: every day the looms ran (not 6 Dec).
  assert.equal(unmarkedDays(days, 's9', '2026-12-1', '2026-12-20').length, 13);
  // Only up to today in a running half.
  assert.deepEqual(unmarkedDays(days, 's1', '2026-12-1', '2026-12-10'), ['2026-12-05']);
  assert.equal(dayList(['2026-12-05', '2026-12-14']), '5, 14 Dec');
  assert.equal(dayList(['2026-11-30', '2026-12-01', '2026-12-02']), '30 Nov, 1, 2 Dec');
  assert.equal(dayList([]), '');
});

test('the upad cut starts at his usual cut, never above what he owes or earned', () => {
  assert.equal(startCut({ gross: 300000, balance: 500000 }), 300000); // no usual cut: all he can
  assert.equal(startCut({ gross: 300000, balance: 500000, usual: 100000 }), 100000);
  assert.equal(startCut({ gross: 300000, balance: 50000, usual: 100000 }), 50000); // owes less
  assert.equal(startCut({ gross: 40000, balance: 500000, usual: 100000 }), 40000); // earned less
  assert.equal(startCut({ gross: 300000, balance: 0, usual: 100000 }), 0);
  assert.equal(startCut({ gross: 300000, balance: -5000 }), 0);
});

test('cash notes to hand out every pay exactly', () => {
  const n = cashNotes([287550, 120000, 4990]); // ₹2,875.50 → ₹2,876 · ₹1,200 · ₹49.90 → ₹50
  assert.deepEqual(n.count, { 500: 7, 200: 2, 100: 1, 50: 2, 20: 1, 10: 0 });
  assert.equal(n.coins, 6);
  assert.equal(notesWords(n), '7 × ₹500 · 2 × ₹200 · 1 × ₹100 · 2 × ₹50 · 1 × ₹20 · ₹6 in coins');
  assert.equal(notesWords(cashNotes([])), '');
});

test('pay all: every worker paid together, each in the cashbook; his usual upad cut is kept', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  let book = null;
  backend.watchBook('jacquard', (st) => (book = st));
  const col = {};
  for (const c of ['pays', 'workerPay', 'cardPay']) s.watchCol([c], (st) => (col[c] = st.items));
  const id = await s.saveWorker({ worker: { name: 'Shanker', kind: 'meter' }, pay: { amount: 0, pin: '4821', upadCut: 500 }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  assert.equal(col.workerPay.find((p) => p.id === id).upadCut, 500);
  const id2 = await s.saveWorker({ worker: { name: 'Ravi', kind: 'monthly' }, pay: { amount: 12000, pin: '7310' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  assert.equal(col.workerPay.find((p) => p.id === id2).upadCut, 0);
  const info = (wid) => col.workerPay.find((p) => p.id === wid);
  const calc = (gross) => ({ meters: 100, incMeters: 0, meterPay: gross, incPay: 0, base: 0, absentCut: 0, gross });
  await s.payWorkers({
    period: '2026-12-1',
    mode: 'cash',
    by: 'Gaurav',
    items: [
      { worker: { id, name: 'Shanker', kind: 'meter' }, payInfo: info(id), calc: calc(250000), advanceCut: 50000 },
      { worker: { id: id2, name: 'Ravi', kind: 'monthly' }, payInfo: info(id2), calc: calc(600000), advanceCut: 0 },
    ],
  });
  assert.deepEqual(col.pays.map((p) => [p.name, p.net, p.mode]).sort(), [['Ravi', 600000, 'cash'], ['Shanker', 200000, 'cash']]);
  const cash = book.entries.filter((e) => e.salaryPay);
  assert.deepEqual(cash.map((e) => [e.category, e.amount]).sort(), [['Salary', 6000], ['Wages', 2000]]);
  assert.equal(col.cardPay.length, 2);
});
