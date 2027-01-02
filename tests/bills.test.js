// Soft copies of bills: which expenses can have one, what each shows, bills that wait for their
// payment, and the records. Made-up names only.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeBillStore } from '../src/store/billActions.js';
import { makeStore } from '../src/store/actions.js';
import { checked, closeCheck } from './firestore-check.js';
import { cashNeedsBill, bankNeedsBill, expensesOf, countStates, waitingFor, waitingBills, billFolders, billName, cashFor, supFor, bankFor } from '../src/lib/bills.js';

after(() => closeCheck());
const WHO = { by: 'Helper', email: 'helper@test.app', what: 'Tea' };

test('which expenses can have a bill', () => {
  const e = { id: 'x', type: 'out', amount: 100, date: '2027-01-02', category: 'Repairs' };
  assert.equal(cashNeedsBill(e), true);
  assert.equal(cashNeedsBill({ ...e, type: 'in' }), false);
  assert.equal(cashNeedsBill({ ...e, deleted: true }), false);
  assert.equal(cashNeedsBill({ ...e, transferId: 't' }), false);
  assert.equal(cashNeedsBill({ ...e, category: 'Salary' }), false);
  assert.equal(cashNeedsBill({ ...e, category: 'Advance' }), false);
  assert.equal(bankNeedsBill('Yarn'), true);
  assert.equal(bankNeedsBill(''), true); // not sorted yet
  assert.equal(bankNeedsBill('Salary'), false);
  assert.equal(bankNeedsBill('Loan EMI'), false);
});

test('the month: bill, no bill, small and still to answer', () => {
  const entries = [
    { id: 'big1', type: 'out', amount: 5000, date: '2027-01-02', category: 'Repairs' },
    { id: 'big2', type: 'out', amount: 6000, date: '2027-01-03', category: 'Repairs' },
    { id: 'small', type: 'out', amount: 200, date: '2027-01-03', category: 'Tea' },
    { id: 'old', type: 'out', amount: 9000, date: '2026-12-30', category: 'Repairs' },
    { id: 'photo', type: 'out', amount: 7000, date: '2027-01-03', category: 'Repairs', photo: 'p1' },
  ];
  const spends = [{ id: 'sp1', amount: 3000, date: '2027-01-02', category: 'Parts' }, { id: 'sp2', amount: 3000, date: '2027-01-02', category: 'Parts', deleted: true }];
  const banks = [{ acct: 'a1', name: 'Bank', rows: [
    { r: { id: 'r1', date: '2027-01-02', dr: 1200000, cr: 0 }, v: { party: 'Yarn Shop', cat: 'Yarn' } },
    { r: { id: 'r2', date: '2027-01-02', dr: 900000, cr: 0 }, v: { party: 'Worker', cat: 'Salary' } },
    { r: { id: 'r3', date: '2027-01-02', dr: 0, cr: 900000 }, v: { party: 'Buyer', cat: 'Sales' } },
  ] }];
  const bills = [{ id: 'b1', for: cashFor('big1'), file: { state: 'kept' } }, { id: 'b2', for: supFor('sp1'), none: true, why: 'Old shop' }, { id: 'b3', for: '', file: {} }];
  const rows = expensesOf({ month: '2027-01', entries, spends, banks, bills });
  const by = Object.fromEntries(rows.map((r) => [r.key, r.state]));
  assert.deepEqual(by, { [cashFor('big1')]: 'bill', [cashFor('big2')]: 'open', [cashFor('small')]: 'small', [cashFor('photo')]: 'bill', [supFor('sp1')]: 'none', [bankFor('a1', 'r1')]: 'open' });
  assert.deepEqual(countStates(rows), { bill: 2, none: 1, small: 1, open: 2 });
  assert.equal(expensesOf({ month: '2026-12', entries }).length, 0); // from January 2027 on
});

test('a bill that came first: offered for a payment of the same amount, near its date', () => {
  const bills = [
    { id: 'far', for: '', amount: 3300, date: '2026-08-01' },
    { id: 'near', for: '', amount: 3300, date: '2027-01-02' },
    { id: 'mid', for: '', amount: 3300, date: '2026-12-10' },
    { id: 'other', for: '', amount: 3301, date: '2027-01-02' },
    { id: 'used', for: 'c:x', amount: 3300, date: '2027-01-02' },
  ];
  assert.deepEqual(waitingFor(bills, { amount: 330000, date: '2027-01-05' }).map((b) => b.id), ['near', 'mid']);
  assert.deepEqual(waitingFor(bills, { amount: 0, date: '2027-01-05' }), []);
  assert.equal(waitingBills(bills).length, 4);
});

test('folders and names in Google Drive', () => {
  assert.deepEqual(billFolders('jacquard', '2027-01-03'), ['Bills', 'Tashi Creation', '2027-01']);
  assert.deepEqual(billFolders('viscose', '2027-02-03'), ['Bills', 'Gaurav Textile', '2027-02']);
  assert.equal(billName({ date: '2027-01-03', what: 'Oil / grease', amount: 330000, mime: 'application/pdf' }), '2027-01-03 Oil grease 3300.pdf');
});

test('the records: add, no bill, join, remove, and their lines in the history', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeBillStore(backend);
  const list = (where) => {
    let out;
    s.watch(where, 'jacquard', (st) => (out = st.items))();
    return out;
  };
  const b = s.add('books', 'jacquard', { supplier: 'Yarn Shop', date: '2027-01-02', amount: 3300, name: 'bill.pdf' }, WHO);
  await b.done;
  assert.equal(list('books')[0].for, '');
  await s.sending(s.path('books', 'jacquard', b.id), WHO.email);
  await s.kept(s.path('books', 'jacquard', b.id), { id: 'file1', size: 10, mime: 'application/pdf' }, WHO.email);
  assert.equal(list('books')[0].file.state, 'kept');
  await s.join('jacquard', { id: b.id }, cashFor('e1'), WHO);
  assert.equal(list('books')[0].for, 'c:e1');
  await s.addNone('bank', 'jacquard', { key: bankFor('a1', 'r1'), why: 'Cash shop' }, WHO);
  const none = list('bank')[0];
  assert.equal(none.none, true);
  assert.equal(none.file, undefined);
  await s.remove('bank', 'jacquard', none, WHO);
  assert.equal(list('bank').length, 0);
  const log = await backend.recent(['books', 'jacquard', 'log'], 0);
  assert.deepEqual(log.map((l) => l.action).sort(), ['bill-add', 'bill-join']);
});

test('a cash entry and a supervisor spend give their id at once, for the bill', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const store = makeStore(backend);
  const id = store.newId();
  assert.ok(id.length >= 8);
  await store.addEntry('jacquard', { type: 'out', amount: 50, date: '2027-01-02', category: 'Tea' }, 'x', null, id);
  let book;
  store.watchBook('jacquard', (b) => (book = b))();
  assert.equal(book.entries[0].id, id);
  const sid = await store.addSupSpend('jacquard', { date: '2027-01-02', amount: 50, category: 'Tea', note: '' }, 'x');
  assert.ok(sid);
});
