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
  const acct = await bank.addAccount('jacquard', { name: 'TMB Sunrise Weaves', bank: 'TMB', last4: '2345', kind: 'bank' }, 'Gaurav');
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
