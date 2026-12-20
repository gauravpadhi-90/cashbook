import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  salaryKind, madeBySalary, topCategories, recentTwin, isLocked, monthOf, canLockMonth, billLimit, wantsBillPhoto, wantsNote,
  DEFAULT_BILL_LIMIT,
} from '../src/lib/cashchecks.js';
import { describeLog } from '../src/lib/history.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeStore } from '../src/store/actions.js';
import { makeSalaryStore } from '../src/store/salaryActions.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

test('salary and upad categories: jacquard cash-outs only, in any of their names', () => {
  for (const c of ['Advance', 'advance', 'Advance (upad)', 'Upad', ' UPAD ']) assert.equal(salaryKind('jacquard', 'out', c), 'upad', c);
  for (const c of ['Salary', 'Wages']) assert.equal(salaryKind('jacquard', 'out', c), 'pay', c);
  assert.equal(salaryKind('viscose', 'out', 'Salary'), '');
  assert.equal(salaryKind('jacquard', 'in', 'Advance'), '');
  assert.equal(salaryKind('jacquard', 'out', 'Advance paid back'), '');
  assert.equal(salaryKind('jacquard', 'out', 'Tea & food'), '');
  assert.equal(madeBySalary({ salaryPay: '2026-12-1_w1' }), 'pay');
  assert.equal(madeBySalary({ advanceId: 'a1' }), 'upad');
  assert.equal(madeBySalary({ pasramiPay: 'p1' }), 'pasrami');
  assert.equal(madeBySalary({ category: 'Advance' }), '');
  assert.equal(madeBySalary(null), '');
});

test('the most used categories of the last 90 days, topped up and shown in list order', () => {
  const options = ['Salary', 'Tea & food', 'Transport', 'Repairs', 'Electricity', 'Other', 'Diesel'];
  const e = (date, category, x = {}) => ({ date, type: 'out', amount: 10, category, ...x });
  const entries = [
    e('2026-12-19', 'Diesel'), e('2026-12-18', 'Diesel'), e('2026-12-17', 'Diesel'),
    e('2026-12-18', 'Tea & food'), e('2026-12-17', 'tea & food'),
    e('2026-12-16', 'Repairs'),
    e('2026-12-16', 'Repairs', { deleted: true }), e('2026-12-16', 'Repairs', { deleted: true }),
    e('2026-12-16', 'Transport', { transferId: 't' }), e('2026-12-16', 'Transport', { fix: '2026-12-16' }),
    e('2026-08-01', 'Other'), e('2026-08-01', 'Other'), e('2026-08-01', 'Other'), e('2026-08-01', 'Other'), // too old
    { date: '2026-12-16', type: 'in', amount: 5, category: 'Electricity' }, // cash in
  ];
  // Diesel, Tea & food and Repairs were used; Salary, Transport and Electricity top them up; Other
  // (used, but only long ago) is left out.
  assert.deepEqual(topCategories(entries, 'out', options, '2026-12-20'), ['Salary', 'Tea & food', 'Transport', 'Repairs', 'Electricity', 'Diesel']);
  assert.deepEqual(topCategories(entries, 'out', options, '2026-12-20', 2), ['Tea & food', 'Diesel']);
  assert.deepEqual(topCategories([], 'out', options, '2026-12-20', 3), ['Salary', 'Tea & food', 'Transport']);
  assert.deepEqual(topCategories(entries, 'out', ['Diesel'], '2026-12-20'), ['Diesel']);
});

test('the same entry saved again within 15 minutes is found', () => {
  const now = Date.UTC(2026, 11, 20, 3, 0); // 8:30 am India time
  const entries = [
    { id: 'a', date: '2026-12-20', type: 'out', amount: 500, category: 'Tea & food', createdAt: now - 5 * 60000, by: 'Dad' },
    { id: 'b', date: '2026-12-20', type: 'out', amount: 500, category: 'Tea & food', createdAt: now - 30 * 60000 },
    { id: 'c', date: '2026-12-20', type: 'out', amount: 500, category: 'Transfer to Viscose RFD', transferId: 't', createdAt: now - 60000 },
    { id: 'd', date: '2026-12-20', type: 'out', amount: 900, category: 'Repairs', createdAt: now - 60000, deleted: true },
  ];
  const d = (x) => ({ date: '2026-12-20', type: 'out', amount: 500, category: 'Tea & food', ...x });
  assert.equal(recentTwin(entries, d(), now).id, 'a');
  assert.equal(recentTwin(entries, d({ category: 'tea & food' }), now).id, 'a');
  assert.equal(recentTwin(entries, d({ amount: 501 }), now), null);
  assert.equal(recentTwin(entries, d({ type: 'in' }), now), null);
  assert.equal(recentTwin(entries, d({ date: '2026-12-19' }), now), null);
  assert.equal(recentTwin(entries, d(), now + 11 * 60000), null); // 16 minutes later
  assert.equal(recentTwin(entries, d({ category: 'Transfer to Viscose RFD', transfer: true }), now).id, 'c');
  assert.equal(recentTwin(entries, d({ category: 'Transfer from Viscose RFD', transfer: true }), now), null);
  assert.equal(recentTwin(entries, d({ amount: 900, category: 'Repairs' }), now), null); // in the bin
});

test('locked months, the bill photo check and a note for Other', () => {
  const locks = { '2026-11': { by: 'Gaurav', at: 1 } };
  assert.equal(monthOf('2026-11-30'), '2026-11');
  assert.equal(isLocked(locks, '2026-11-30'), true);
  assert.equal(isLocked(locks, '2026-12-01'), false);
  assert.equal(isLocked({}, '2026-11-30'), false);
  assert.equal(isLocked(undefined, '2026-11-30'), false);
  assert.equal(canLockMonth('2026-11', '2026-12-20'), true);
  assert.equal(canLockMonth('2026-12', '2026-12-20'), false);

  assert.equal(billLimit(null), DEFAULT_BILL_LIMIT);
  assert.equal(billLimit({ billPhotoOver: 5000 }), 5000);
  assert.equal(billLimit({ billPhotoOver: 0 }), DEFAULT_BILL_LIMIT);
  const w = (x) => wantsBillPhoto({ type: 'out', category: 'Repairs', amount: 2500, transfer: false, hasPhoto: false, limit: 2000, ...x });
  assert.equal(w(), true);
  assert.equal(w({ amount: 2000 }), false); // over, not equal
  assert.equal(w({ hasPhoto: true }), false);
  assert.equal(w({ type: 'in' }), false);
  assert.equal(w({ transfer: true }), false);
  for (const c of ['Bank deposit', 'Salary', 'Wages', 'Advance', 'Advance (upad)', 'Cash short']) assert.equal(w({ category: c }), false, c);

  assert.equal(wantsNote('Other', ''), true);
  assert.equal(wantsNote('Other income', '  '), true);
  assert.equal(wantsNote('others', ''), true);
  assert.equal(wantsNote('Other', 'gate lock'), false);
  assert.equal(wantsNote('Tea & food', ''), false);
});

test('a counted day changed with a reason, locked months and the bill photo amount are kept in the history', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const store = makeStore(backend);
  let book = null;
  let log = [];
  store.watchBook('jacquard', (s) => (book = s));
  store.watchLog('jacquard', (s) => (log = s.items));
  await store.saveSettings('jacquard', { openingBalance: 1000, startDate: '2026-11-01' }, 'Gaurav');
  const id = await store.addEntry('jacquard', { date: '2026-11-10', type: 'out', amount: 50, category: 'Tea & food', note: '' }, 'Dad');
  let e = book.entries.find((x) => x.id === id);

  await store.updateEntry('jacquard', e, { date: '2026-11-10', type: 'out', amount: 500, category: 'Tea & food', note: '' }, 'Dad', undefined, 'typed 50 for 500');
  let item = log.find((x) => x.action === 'edit');
  assert.equal(item.reason, 'typed 50 for 500');
  assert.match(describeLog(item), /₹50 → ₹500.*reason: typed 50 for 500$/);
  e = book.entries.find((x) => x.id === id);
  await store.binEntry('jacquard', e, 'Dad', 'paid twice');
  item = log.find((x) => x.action === 'delete');
  assert.match(describeLog(item), /moved to the bin: cash out ₹500 · Tea & food \(10 Nov\) · reason: paid twice$/);
  // No reason: no reason in the history.
  await store.restoreEntry('jacquard', e, 'Dad');
  await store.updateEntry('jacquard', book.entries.find((x) => x.id === id), { date: '2026-11-10', type: 'out', amount: 400, category: 'Tea & food', note: '' }, 'Dad');
  assert.equal(log.filter((x) => x.action === 'edit').find((x) => x.after.amount === 400).reason, undefined);

  await store.lockMonth('jacquard', '2026-11', 'Gaurav');
  assert.equal(book.locks['2026-11'].by, 'Gaurav');
  assert.equal(typeof book.locks['2026-11'].at, 'number');
  assert.equal(describeLog(log.find((x) => x.action === 'lock')), 'Gaurav locked Nov 2026: only the owner can change its entries now');
  await store.unlockMonth('jacquard', '2026-11', 'Gaurav');
  assert.deepEqual(book.locks, {});
  assert.equal(describeLog(log.find((x) => x.action === 'unlock')), 'Gaurav unlocked Nov 2026');

  await store.saveChecks('jacquard', { billPhotoOver: 3000 }, 'Gaurav');
  assert.equal(book.checks.billPhotoOver, 3000);
  assert.equal(describeLog(log.find((x) => x.action === 'checks')), 'Gaurav set the bill photo check: cash out over ₹3,000 asks for a photo');
});

test('an upad given from the cashbook keeps its category and knows its upad', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  let book = null;
  backend.watchBook('jacquard', (st) => (book = st));
  let advances = [];
  s.watchCol(['advances'], (st) => (advances = st.items));
  const aid = await s.addAdvance({ worker: { id: 'w1', name: 'Shanker' }, date: '2026-12-20', amount: 500, note: 'medicine', mode: 'cash', category: 'Advance' }, 'Gaurav');
  const cash = book.entries.find((x) => x.advanceId === aid);
  assert.equal(cash.category, 'Advance');
  assert.equal(cash.note, 'Shanker · medicine');
  assert.equal(madeBySalary(cash), 'upad');
  const adv = advances.find((a) => a.id === aid);
  assert.equal(adv.category, 'Advance');
  assert.equal(adv.cashEntryId, cash.id);
  // From the Salary app itself: its own category, as before.
  const bid = await s.addAdvance({ worker: { id: 'w1', name: 'Shanker' }, date: '2026-12-20', amount: 200, note: '', mode: 'cash' }, 'Gaurav');
  assert.equal(book.entries.find((x) => x.advanceId === bid).category, 'Advance (upad)');
  // Removing it bins the cash entry too.
  await s.removeAdvance(adv, 'Gaurav');
  assert.equal(book.entries.find((x) => x.id === cash.id).deleted, true);
});
