import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeBankStore } from '../src/store/bankActions.js';
import { withIds, rowView } from '../src/lib/statement.js';
import { matchCash } from '../src/lib/bankmatch.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

test('bank store: an account, an upload over two months, names, a party, a row, undo', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const bank = makeBankStore(backend);
  const acct = await bank.addAccount('jacquard', { name: 'TMB Current', bank: 'TMB', last4: '2345', kind: 'bank' }, 'Gaurav');
  const rows = withIds(acct, [
    { date: '2026-11-30', text: 'UPI/DR/1234567/DGVCL', dr: 50000, cr: 0, bal: 950000, seq: 0 },
    { date: '2026-12-01', text: 'NEFT KRISHNA YARN', dr: 0, cr: 100000, bal: 1050000, seq: 1 },
  ]);
  const up = await bank.saveUpload('jacquard', { acct, file: 'nov.xls', rows, skipped: 0, from: '2026-11-30', to: '2026-12-01', last: { date: '2026-12-01', bal: 1050000 } }, 'Gaurav');
  const nov = await bank.readMonth('jacquard', acct, '2026-11');
  const dec = await bank.readMonth('jacquard', acct, '2026-12');
  assert.equal(Object.keys(nov.rows).length, 1);
  assert.equal(Object.keys(dec.rows).length, 1);
  assert.equal(Object.values(dec.rows)[0].up, up);
  let g = await backend.read(['bank', 'jacquard']);
  assert.deepEqual(g.accounts[acct].last, { date: '2026-12-01', bal: 1050000 });
  // a name, a party's category (names with dots and slashes are fine as keys), one row's own category
  await bank.setName('jacquard', 'DGVCL', 'D.G.V.C.L / Surat', 'Gaurav');
  await bank.setParty('jacquard', 'D.G.V.C.L / Surat', { cat: 'Electricity' }, 'Gaurav');
  g = await backend.read(['bank', 'jacquard']);
  const novRow = { id: Object.keys(nov.rows)[0], ...Object.values(nov.rows)[0] };
  assert.deepEqual(rowView(novRow, g), { party: 'D.G.V.C.L / Surat', key: 'DGVCL', norm: 'UPI DR DGVCL', cat: 'Electricity', guessed: false });
  await bank.setRow('jacquard', acct, novRow.date, novRow.id, { cat: 'Repairs' }, 'Gaurav');
  const nov2 = await bank.readMonth('jacquard', acct, '2026-11');
  assert.equal(nov2.rows[novRow.id].cat, 'Repairs');
  await bank.setRow('jacquard', acct, novRow.date, novRow.id, { cat: '' }, 'Gaurav');
  assert.equal((await bank.readMonth('jacquard', acct, '2026-11')).rows[novRow.id].cat, undefined);
  await bank.importNames('jacquard', { 'KRISHNA YARN': 'Krishna Yarn' }, 'Gaurav');
  await bank.addCategory('jacquard', 'Yarn', 'out', 'Gaurav');
  g = await backend.read(['bank', 'jacquard']);
  assert.equal(g.names['KRISHNA YARN'], 'Krishna Yarn');
  assert.deepEqual(g.cats, { Yarn: { type: 'out' } });
  // undo: the rows go, the account's last row goes with them
  const upload = { id: up, ...(await backend.read(['bank', 'jacquard', 'uploads', up])) };
  await bank.undoUpload('jacquard', upload, g.accounts[acct], 'Gaurav');
  assert.deepEqual((await bank.readMonth('jacquard', acct, '2026-12')).rows, {});
  assert.equal(await backend.read(['bank', 'jacquard', 'uploads', up]), null);
  assert.equal((await backend.read(['bank', 'jacquard'])).accounts[acct].last, undefined);
});

test('cash withdrawals and deposits matched with the cash book', () => {
  const rows = [
    { id: 'a', date: '2026-12-02', dr: 50100, cr: 0, cat: 'Cash withdrawal' },
    { id: 'b', date: '2026-12-03', dr: 50200, cr: 0, cat: 'Cash withdrawal' },
    { id: 'c', date: '2026-12-05', dr: 0, cr: 2000000, cat: 'Cash deposit' },
    { id: 'd', date: '2026-12-05', dr: 999, cr: 0, cat: 'Electricity' },
  ];
  const entries = [
    { id: 'e1', type: 'in', amount: 501, date: '2026-12-03', category: 'Bank withdrawal' },
    { id: 'e2', type: 'out', amount: 20000, date: '2026-12-04', category: 'Bank deposit' },
    { id: 'e3', type: 'in', amount: 502, date: '2026-12-09', category: 'Bank withdrawal' }, // too late
  ];
  const m = matchCash(rows, entries);
  assert.equal(m.a.id, 'e1');
  assert.equal(m.b, null);
  assert.equal(m.c.id, 'e2');
  assert.equal('d' in m, false);
});

import { passbookCosts, bankCatOn, odEvents, loanPayments, emiSeen, interestMonth } from '../src/lib/passbook.js';

test('the passbook in the P&L: costs by category, OD interest and amount used, EMIs seen in the bank', () => {
  const g = {
    names: { REPAIR: 'Mistry', DGVCL: 'DGVCL', 'HDFC LOAN': 'HDFC loan', SWIGGY: 'Swiggy' },
    parties: { Mistry: { cat: 'Repairs' }, DGVCL: { cat: 'Electricity' }, 'HDFC loan': { cat: 'Loan EMI', loan: 'l-1' }, Swiggy: { cat: 'Personal' } },
    accounts: { od1: { kind: 'od', loan: 'l-od', last: { date: '2026-12-06', bal: -15736270 } } },
  };
  const rows = [
    { id: 'a', date: '2026-12-02', text: 'UPI REPAIR WORK', dr: 120000, cr: 0 },
    { id: 'b', date: '2026-12-02', text: 'UPI DGVCL', dr: 900000, cr: 0 },
    { id: 'c', date: '2026-12-03', text: 'NACH HDFC LOAN', dr: 1309500, cr: 0 },
    { id: 'd', date: '2026-12-03', text: 'UPI SOMEONE NEW', dr: 5000, cr: 0 },
    { id: 'e', date: '2026-12-04', text: 'SMS CHGS', dr: 1770, cr: 0 },
    { id: 'f', date: '2026-12-04', text: 'REPAIR REFUND', dr: 0, cr: 20000 },
    { id: 'g', date: '2026-12-05', text: 'SWIGGY', dr: 41050, cr: 0 },
  ];
  const { items, uncategorised } = passbookCosts(g, rows, {});
  assert.deepEqual(items.map((x) => [x.date, x.name, x.amount, x.note]), [
    ['2026-12-02', 'Mistry', 1200, 'Repairs · passbook'],
    ['2026-12-04', 'SMS CHGS', 17.7, 'Bank charges (guess) · passbook'],
    ['2026-12-04', 'Mistry', -200, 'Repairs · passbook'],
  ]);
  assert.deepEqual(uncategorised, { '2026-12-03': 1 });
  assert.equal(passbookCosts(g, rows, { Repairs: false }).items.length, 1);
  assert.equal(bankCatOn('Purchase'), false);
  assert.equal(bankCatOn('Purchase', { Purchase: true }), true);
  assert.equal(bankCatOn('Yarn', {}, { Yarn: { type: 'out' } }), true);
  assert.equal(bankCatOn('Trading'), false);
  // OD: amount used from the last statement, interest by month (the 1st's debit is for the month before)
  assert.equal(interestMonth('2026-12-01'), '2026-11');
  assert.equal(interestMonth('2026-12-31'), '2026-12');
  const odRows = { od1: [{ id: 'i', date: '2026-12-01', text: 'INT ON OD NOV 2026', dr: 234500, cr: 0 }, { id: 'j', date: '2026-12-02', text: 'NEFT', dr: 5000, cr: 0 }] };
  assert.deepEqual(odEvents({ id: 'l-od', events: {} }, g, odRows), {
    'bank-used-od1': { type: 'used', date: '2026-12-06', amount: 157362.7, auto: true },
    'bank-int-od1-2026-11': { type: 'interest', month: '2026-11', amount: 2345, auto: true },
  });
  assert.deepEqual(Object.keys(odEvents({ id: 'l-od', events: { t: { type: 'interest', month: '2026-11', amount: 2000 } } }, g, odRows)), ['bank-used-od1']);
  // EMIs the bank shows
  const pays = loanPayments(g, rows);
  assert.deepEqual(pays, { 'l-1': [{ date: '2026-12-03', amount: 1309500 }] });
  assert.equal(emiSeen(pays['l-1'], '2026-12-05', 1309500), true);
  assert.equal(emiSeen(pays['l-1'], '2026-11-05', 1309500), false);
});

test('a cash entry named after the bank (TMB) matches that bank\'s cash withdrawal and deposit', () => {
  const rows = [
    { id: 'w', date: '2026-12-17', dr: 1000000, cr: 0, cat: 'Cash withdrawal' },
    { id: 'd', date: '2026-12-18', dr: 0, cr: 500000, cat: 'Cash deposit' },
  ];
  const entries = [
    { id: 'e1', type: 'in', amount: 10000, date: '2026-12-17', category: 'TMB' },
    { id: 'e2', type: 'out', amount: 5000, date: '2026-12-18', category: 'tmb deposit cash' },
    { id: 'e3', type: 'in', amount: 10000, date: '2026-12-17', category: 'TMBX' },
  ];
  const m = matchCash(rows, entries, ['TMB']);
  assert.equal(m.w.id, 'e1');
  assert.equal(m.d.id, 'e2');
  // Without the bank's name, "TMB" is not a bank move (as before); a longer word is never the bank.
  assert.equal(matchCash(rows, entries).w, null);
  assert.equal(matchCash(rows, [entries[2]], ['TMB']).w, null);
  // A deleted entry never matches.
  assert.equal(matchCash(rows, [{ ...entries[0], deleted: true }], ['TMB']).w, null);
  // An empty or one-letter bank name adds nothing.
  assert.equal(matchCash(rows, [{ ...entries[0], category: 'T' }], ['T', '']).w, null);
});
