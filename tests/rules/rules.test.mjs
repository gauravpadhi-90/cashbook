// The safety rules (firestore.rules), checked in the Firestore emulator. Made-up emails only.
// Run by .github/workflows/rules.yml: firebase emulators:exec ... "node --test rules.test.mjs"
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, serverTimestamp, deleteField, Timestamp, writeBatch } from 'firebase/firestore';

const ME = 'master@test.app';
const SHARED = 'shared@test.app';
const SUP = 'sup@test.app';
const RULES = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
  .replace(/replace-with-your-email/g, ME)
  .replace(/replace-with-cashbook-email/g, SHARED);
const ALL = ['see', 'add', 'edit', 'delete'];
const CARD = 'c'.repeat(64);

let env;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-cashbook', firestore: { rules: RULES, host: '127.0.0.1', port: 8085 } });
});
after(async () => {
  if (env) await env.cleanup();
});

const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => {
    await setDoc(doc(db, 'books/jacquard'), { settings: { openingBalance: 100, startDate: '2026-12-01' }, logins: { shared: SHARED, me: ME } });
    await setDoc(doc(db, 'books/viscose'), { settings: { openingBalance: 50, startDate: '2026-12-01' } });
    await setDoc(doc(db, 'books/jacquard/entries/e1'), { type: 'out', amount: 10, date: '2026-12-02', category: 'Tea', addedAt: Timestamp.fromMillis(1000) });
    await setDoc(doc(db, 'books/jacquard/entries/e2'), { type: 'out', amount: 20, date: '2026-12-02', category: 'Tea', addedAt: Timestamp.fromMillis(1000), deleted: true });
    await setDoc(doc(db, 'salary/jacquard'), { unit: 'jacquard', supervisors: [SUP], designNames: {} });
    await setDoc(doc(db, 'salary/jacquard/workers/w1'), { name: 'A', kind: 'meter', active: true, cardId: CARD });
    await setDoc(doc(db, 'salary/jacquard/machines/m1'), { name: 'M1', active: true, designs: [] });
    await setDoc(doc(db, 'salary/jacquard/days/2026-12-02'), { meters: {}, incentive: {}, attendance: {}, updatedBy: 'x', updatedAt: Timestamp.fromMillis(1000) });
    await setDoc(doc(db, 'salary/jacquard/workerPay/w1'), { amount: 0, pin: '1234' });
    await setDoc(doc(db, 'salary/jacquard/designs/d1'), { name: 'Butta', rate: 2 });
    await setDoc(doc(db, 'salary/jacquard/pnl/settings'), { startDate: '2026-12-01' });
    await setDoc(doc(db, 'salary/jacquard/pnl/b-1'), { kind: 'bank', amount: 5 });
    await setDoc(doc(db, 'salary/jacquard/cards/' + CARD), { name: 'A', days: {} });
    await setDoc(doc(db, 'bank/jacquard'), { accounts: { a1: { name: 'Current', kind: 'bank' } } });
    await setDoc(doc(db, 'bank/viscose'), { accounts: {} });
    await setDoc(doc(db, 'bank/personal'), { accounts: {} });
    await setDoc(doc(db, 'bank/jacquard/uploads/u1'), { acct: 'a1' });
  });
});

const as = (email) => env.authenticatedContext(email.replace(/\W/g, '_'), { email }).firestore();
const nobody = () => env.unauthenticatedContext().firestore();
const give = (email, areas, extra = {}) => seed((db) => setDoc(doc(db, 'access/' + email), { email, name: 'x', areas, ...extra }));
const entry = (x = {}) => ({ type: 'out', amount: 5, date: '2026-12-03', category: 'Tea', addedAt: serverTimestamp(), ...x });
const todayIST = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
const bin = (db, id = 'e1') => updateDoc(doc(db, 'books/jacquard/entries/' + id), { deleted: true, deletedBy: 'x', deletedAt: serverTimestamp() });
const log = (db, path) => setDoc(doc(db, path + '/log/' + Math.random().toString(36).slice(2)), { action: 'x', at: serverTimestamp() });

test('master: everything, logins and the personal accounts; the opening cash stays locked', async () => {
  const db = as(ME);
  await assertSucceeds(getDoc(doc(db, 'bank/personal')));
  await assertSucceeds(setDoc(doc(db, 'access/helper@test.app'), { email: 'helper@test.app', areas: { cash_jacquard: ['see'] } }));
  await assertSucceeds(getDocs(collection(db, 'access')));
  await assertSucceeds(setDoc(doc(db, 'books/jacquard/entries/n1'), entry()));
  await assertSucceeds(bin(db));
  await assertSucceeds(updateDoc(doc(db, 'salary/jacquard'), { supervisors: [] }));
  await assertSucceeds(updateDoc(doc(db, 'books/jacquard'), { logins: { shared: SHARED, me: ME } }));
  await assertFails(updateDoc(doc(db, 'books/jacquard'), { settings: { openingBalance: 1, startDate: '2026-12-01' } }));
  await assertSucceeds(deleteDoc(doc(db, 'salary/jacquard/pnl/b-1')));
});

test('shared login before its ticks are saved: everything as before, but not Logins or personal', async () => {
  const db = as(SHARED);
  await assertSucceeds(getDoc(doc(db, 'books/viscose')));
  await assertSucceeds(setDoc(doc(db, 'books/jacquard/entries/n1'), entry()));
  await assertSucceeds(updateDoc(doc(db, 'books/jacquard/entries/e1'), { amount: 11 }));
  await assertSucceeds(bin(db));
  await assertSucceeds(updateDoc(doc(db, 'books/jacquard'), { categories: { out: [] } }));
  await assertSucceeds(getDoc(doc(db, 'salary/jacquard/workerPay/w1')));
  await assertSucceeds(getDoc(doc(db, 'access/' + SHARED)));
  await assertFails(getDoc(doc(db, 'access/' + SUP)));
  await assertFails(setDoc(doc(db, 'access/' + SHARED), { areas: {} }));
  await assertFails(getDoc(doc(db, 'bank/personal')));
  await assertFails(updateDoc(doc(db, 'books/jacquard'), { logins: { shared: SHARED, me: 'x@test.app' } }));
  await assertFails(updateDoc(doc(db, 'books/jacquard'), { settings: { openingBalance: 1, startDate: '2026-12-01' } }));
  await assertFails(updateDoc(doc(db, 'salary/jacquard'), { supervisors: [] }));
});

test('supervisor before his ticks are saved: the daily sheet, nothing about money', async () => {
  const db = as(SUP);
  await assertSucceeds(getDoc(doc(db, 'salary/jacquard')));
  await assertSucceeds(getDocs(collection(db, 'salary/jacquard/workers')));
  await assertSucceeds(getDocs(collection(db, 'salary/jacquard/machines')));
  await assertSucceeds(setDoc(doc(db, 'salary/jacquard/days/2026-12-03'), { meters: { m1: { w1: 18 } }, updatedBy: 'S', updatedAt: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(doc(db, 'salary/jacquard/days/2026-12-04'), { meters: {}, rate: 2, updatedAt: serverTimestamp() }));
  // The Today checklist: a loom's stop reason and the manual ticks go on the day too.
  await assertSucceeds(setDoc(doc(db, 'salary/jacquard/days/2026-12-03'), { stops: { m2: 'repair' }, checks: { design: true }, updatedBy: 'S', updatedAt: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(doc(db, 'salary/jacquard/days/2026-12-05'), { stops: 'repair', updatedBy: 'S', updatedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db, 'salary/jacquard/machines/m1'), { designs: [{ from: '2026-12-03', designId: 'd1' }] }));
  await assertFails(updateDoc(doc(db, 'salary/jacquard/machines/m1'), { name: 'M2' }));
  await assertFails(updateDoc(doc(db, 'salary/jacquard/workers/w1'), { name: 'B' }));
  await assertSucceeds(setDoc(doc(db, 'salary/jacquard/cards/' + CARD), { days: { '2026-12-03': { m: 18 } } }, { merge: true }));
  await assertSucceeds(log(db, 'salary/jacquard'));
  await assertFails(getDocs(collection(db, 'salary/jacquard/log')));
  await assertFails(getDoc(doc(db, 'salary/jacquard/workerPay/w1')));
  await assertFails(getDoc(doc(db, 'salary/jacquard/designs/d1')));
  await assertFails(getDoc(doc(db, 'salary/jacquard/pnl/settings')));
  await assertFails(getDoc(doc(db, 'books/jacquard')));
  await assertFails(setDoc(doc(db, 'salary/jacquard/cardPay/' + CARD), { periods: {} }));
});

test('saved ticks replace what a login had before', async () => {
  await give(SHARED, { cash_jacquard: ['see'] });
  const db = as(SHARED);
  await assertSucceeds(getDoc(doc(db, 'books/jacquard/entries/e1')));
  await assertFails(setDoc(doc(db, 'books/jacquard/entries/n1'), entry()));
  await assertFails(getDoc(doc(db, 'books/viscose')));
  await give(SUP, {}, { removed: true });
  await assertFails(setDoc(doc(as(SUP), 'salary/jacquard/days/2026-12-03'), { meters: {}, updatedAt: serverTimestamp() }, { merge: true }));
  await assertFails(getDoc(doc(as(SUP), 'salary/jacquard')));
});

test('cashbook: Add, Edit and Delete each allow only their own change', async () => {
  await give('add@test.app', { cash_jacquard: ['see', 'add'] });
  const a = as('add@test.app');
  await assertSucceeds(setDoc(doc(a, 'books/jacquard/entries/n1'), entry()));
  await assertFails(setDoc(doc(a, 'books/jacquard/entries/n2'), entry({ deleted: true })));
  await assertFails(updateDoc(doc(a, 'books/jacquard/entries/e1'), { amount: 11 }));
  await assertFails(bin(a));
  await assertSucceeds(log(a, 'books/jacquard'));
  await assertFails(getDocs(collection(a, 'books/viscose/entries')));
  await assertFails(updateDoc(doc(a, 'books/jacquard'), { categories: { out: [] } }));
  await assertSucceeds(setDoc(doc(a, 'books/jacquard/days/' + todayIST()), { counted: 100, countedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(a, 'books/jacquard/days/2026-12-01'), { counted: 100, countedAt: serverTimestamp() }));

  await give('edit@test.app', { cash_jacquard: ['see', 'edit'] });
  const e = as('edit@test.app');
  await assertSucceeds(updateDoc(doc(e, 'books/jacquard/entries/e1'), { amount: 11, editedBy: 'x' }));
  await assertFails(updateDoc(doc(e, 'books/jacquard/entries/e1'), { addedAt: Timestamp.fromMillis(5) }));
  await assertFails(bin(e));
  await assertFails(setDoc(doc(e, 'books/jacquard/entries/n1'), entry()));
  await assertSucceeds(updateDoc(doc(e, 'books/jacquard'), { categories: { out: [] } }));

  await give('del@test.app', { cash_jacquard: ['see', 'delete'] });
  const d = as('del@test.app');
  await assertSucceeds(bin(d));
  await assertSucceeds(updateDoc(doc(d, 'books/jacquard/entries/e2'), { deleted: false, restoredBy: 'x', restoredAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(d, 'books/jacquard/entries/e1'), { amount: 1 }));
  await assertFails(updateDoc(doc(d, 'books/jacquard/entries/e1'), { deleted: true, amount: 1 }));
  await assertFails(deleteDoc(doc(d, 'books/jacquard/entries/e1')));
});

test('cashbook: a locked month is changed by the master only; only the master locks', async () => {
  // e1 is on 2 Dec; December gets locked.
  await give('all@test.app', { cash_jacquard: ALL });
  const a = as('all@test.app');
  await assertFails(updateDoc(doc(a, 'books/jacquard'), { locks: { '2026-12': { by: 'x' } } }));
  await assertSucceeds(updateDoc(doc(as(ME), 'books/jacquard'), { locks: { '2026-12': { by: 'Gaurav', at: serverTimestamp() } } }));
  await assertFails(setDoc(doc(a, 'books/jacquard/entries/n1'), entry()));
  await assertFails(updateDoc(doc(a, 'books/jacquard/entries/e1'), { amount: 11, editedBy: 'x' }));
  await assertFails(updateDoc(doc(a, 'books/jacquard/entries/e1'), { date: '2027-01-02', editedBy: 'x' }));
  await assertFails(bin(a));
  // Another month stays open, but an entry can't be moved into the locked one.
  await assertSucceeds(setDoc(doc(a, 'books/jacquard/entries/n2'), entry({ date: '2027-01-02' })));
  await assertFails(updateDoc(doc(a, 'books/jacquard/entries/n2'), { date: '2026-12-30', editedBy: 'x' }));
  // The master still can; and unlocking opens it again.
  await assertSucceeds(updateDoc(doc(as(ME), 'books/jacquard/entries/e1'), { amount: 12, editedBy: 'm' }));
  await assertSucceeds(setDoc(doc(as(ME), 'books/jacquard/entries/n3'), entry()));
  await assertSucceeds(setDoc(doc(as(ME), 'books/jacquard'), { locks: { '2026-12': deleteField() } }, { merge: true }));
  await assertSucceeds(updateDoc(doc(a, 'books/jacquard/entries/e1'), { amount: 13, editedBy: 'x' }));
});

test('cashbook: the opening cash and start date are set once', async () => {
  await seed((db) => setDoc(doc(db, 'books/viscose'), { categories: { out: [] } }));
  await give('add@test.app', { cash_viscose: ['see', 'add'] });
  const a = as('add@test.app');
  await assertSucceeds(setDoc(doc(a, 'books/viscose'), { settings: { openingBalance: 5, startDate: '2026-12-01' } }, { merge: true }));
  await assertFails(setDoc(doc(a, 'books/viscose'), { settings: { openingBalance: 6, startDate: '2026-12-01' } }, { merge: true }));
  await assertFails(updateDoc(doc(as(ME), 'books/viscose'), { settings: { openingBalance: 6, startDate: '2026-12-01' } }));
});

test('bank: ticks per group; uploads need Add, undoing one needs Delete; personal is the master’s', async () => {
  await give('bank@test.app', { bank_jacquard: ['see', 'add'] });
  const b = as('bank@test.app');
  await assertSucceeds(getDoc(doc(b, 'bank/jacquard')));
  await assertSucceeds(setDoc(doc(b, 'bank/jacquard/uploads/u2'), { acct: 'a1' }));
  await assertSucceeds(setDoc(doc(b, 'bank/jacquard/months/a1_2026-12'), { rows: { r1: { dr: 5 } } }, { merge: true }));
  await assertFails(deleteDoc(doc(b, 'bank/jacquard/uploads/u1')));
  await assertFails(getDoc(doc(b, 'bank/viscose')));
  await assertFails(getDoc(doc(b, 'bank/personal')));
  await give('bank@test.app', { bank_jacquard: ['see', 'delete'] });
  await assertSucceeds(deleteDoc(doc(as('bank@test.app'), 'bank/jacquard/uploads/u1')));
  await give('look@test.app', { bank_viscose: ['see'] });
  await assertFails(setDoc(doc(as('look@test.app'), 'bank/viscose'), { names: { x: 'y' } }, { merge: true }));
});

test('bills: added by the login itself, a waiting bill joined once, others’ removed with Delete; bank bills by the bank ticks', async () => {
  const H = 'help@test.app';
  const bill = (x = {}) => ({ for: 'c:e1', name: 'bill.pdf', file: { state: 'waiting', email: H }, by: 'x', email: H, at: serverTimestamp(), ...x });
  const none = (x = {}) => ({ for: 'c:e1', none: true, why: 'Tea stall', by: 'x', email: H, at: serverTimestamp(), ...x });
  await give(H, { cash_jacquard: ['see', 'add'] });
  const db = as(H);
  const at = (id, where = 'books/jacquard') => doc(db, where + '/bills/' + id);
  await assertSucceeds(setDoc(at('b1'), bill()));
  await assertSucceeds(setDoc(at('b2'), bill({ for: '', supplier: 'Shop', no: '12', date: '2027-01-02', amount: 3300 })));
  await assertSucceeds(setDoc(at('b3'), none()));
  await assertFails(setDoc(at('b4'), none({ for: '' }))); // "No bill" is always of an expense
  await assertFails(setDoc(at('b4'), none({ file: { state: 'kept', email: H } })));
  await assertFails(setDoc(at('b4'), bill({ email: 'other@test.app' })));
  await assertFails(setDoc(at('b4'), bill({ file: { state: 'waiting', email: 'other@test.app' } })));
  await assertFails(setDoc(at('b4'), bill({ extra: 1 })));
  await assertFails(setDoc(at('b4', 'books/viscose'), bill()));
  await assertFails(setDoc(at('b4', 'bank/jacquard'), bill({ for: 'b:a1:r1' })));
  await assertSucceeds(updateDoc(at('b1'), { file: { state: 'sending', email: H, at: serverTimestamp() } }));
  await assertFails(updateDoc(at('b1'), { file: { state: 'kept', id: 'f', email: 'other@test.app' } }));
  await assertFails(updateDoc(at('b1'), { amount: 5 }));
  await assertFails(updateDoc(at('b1'), { for: 'c:e2' })); // it has its expense already
  await assertSucceeds(updateDoc(at('b2'), { for: 'c:e2', joinedBy: 'x', joinedAt: serverTimestamp() }));
  await seed((s) => setDoc(doc(s, 'books/jacquard/bills/o1'), { for: 'c:e1', email: 'other@test.app', file: { state: 'kept', id: 'f' } }));
  await assertSucceeds(getDocs(collection(db, 'books/jacquard/bills')));
  await assertFails(deleteDoc(at('o1')));
  await assertSucceeds(deleteDoc(at('b1')));
  await give(H, { cash_jacquard: ['see', 'delete'] });
  await assertSucceeds(deleteDoc(doc(as(H), 'books/jacquard/bills/o1')));
  // A login that may only see
  await give('look@test.app', { cash_jacquard: ['see'] });
  const look = as('look@test.app');
  await assertSucceeds(getDoc(doc(look, 'books/jacquard/bills/b2')));
  await assertFails(setDoc(doc(look, 'books/jacquard/bills/b9'), none({ email: 'look@test.app' })));
  await assertFails(deleteDoc(doc(look, 'books/jacquard/bills/b2')));
  await assertFails(getDoc(doc(nobody(), 'books/jacquard/bills/b2')));
  // Bank payments: the bank ticks; the personal accounts have no bills
  await give(H, { bank_viscose: ['see', 'add'] });
  const b = as(H);
  await assertSucceeds(setDoc(doc(b, 'bank/viscose/bills/b1'), bill({ for: 'b:a1:r1' })));
  await assertFails(setDoc(doc(b, 'bank/jacquard/bills/b1'), bill({ for: 'b:a1:r1' })));
  await assertFails(getDoc(doc(b, 'books/viscose/bills/b1')));
  await assertSucceeds(deleteDoc(doc(b, 'bank/viscose/bills/b1')));
  await assertFails(setDoc(doc(as(ME), 'bank/personal/bills/b1'), bill({ email: ME, file: { state: 'waiting', email: ME } })));
});

test('P&L: seeing it reads what it is worked out from; changing needs its ticks', async () => {
  await give('pnl@test.app', { pnl: ['see'] });
  const p = as('pnl@test.app');
  await assertSucceeds(getDoc(doc(p, 'salary/jacquard/pnl/settings')));
  await assertSucceeds(getDoc(doc(p, 'salary/jacquard/workerPay/w1')));
  await assertSucceeds(getDoc(doc(p, 'salary/jacquard/designs/d1')));
  await assertSucceeds(getDocs(collection(p, 'salary/jacquard/days')));
  await assertSucceeds(getDocs(collection(p, 'books/jacquard/entries')));
  await assertSucceeds(getDoc(doc(p, 'bank/jacquard')));
  await assertSucceeds(getDocs(collection(p, 'salary/jacquard/log')));
  await assertFails(getDoc(doc(p, 'books/viscose')));
  await assertFails(getDocs(collection(p, 'books/jacquard/log')));
  await assertFails(setDoc(doc(p, 'salary/jacquard/pnl/settings'), { startDate: '2026-12-02' }, { merge: true }));
  await give('pnl@test.app', { pnl: ['see', 'add', 'edit'] });
  await assertSucceeds(setDoc(doc(as('pnl@test.app'), 'salary/jacquard/pnl/l-1'), { kind: 'loan', events: {} }));
  await assertSucceeds(log(as('pnl@test.app'), 'salary/jacquard'));
  await assertFails(deleteDoc(doc(as('pnl@test.app'), 'salary/jacquard/pnl/b-1')));
  await give('pnl@test.app', { pnl: ['see', 'delete'] });
  await assertSucceeds(deleteDoc(doc(as('pnl@test.app'), 'salary/jacquard/pnl/b-1')));
});

test('salary: workers and machines, pay, and the settings document', async () => {
  await give('staff@test.app', { sal_staff: ['see', 'edit'] });
  const s = as('staff@test.app');
  await assertSucceeds(updateDoc(doc(s, 'salary/jacquard/workers/w1'), { name: 'B' }));
  await assertSucceeds(updateDoc(doc(s, 'salary/jacquard/machines/m1'), { name: 'M2' }));
  await assertFails(setDoc(doc(s, 'salary/jacquard/workers/w2'), { name: 'C' }));
  await assertFails(getDoc(doc(s, 'salary/jacquard/workerPay/w1')));
  await assertSucceeds(updateDoc(doc(s, 'salary/jacquard'), { machineGroups: [] }));
  await assertFails(updateDoc(doc(s, 'salary/jacquard'), { designNames: { d1: { name: 'X' } } }));
  await assertSucceeds(log(s, 'salary/jacquard'));
  await assertFails(getDocs(collection(s, 'salary/jacquard/log')));

  await give('off@test.app', { sal_staff: ['see', 'delete'] });
  const o = as('off@test.app');
  await assertSucceeds(updateDoc(doc(o, 'salary/jacquard/workers/w1'), { active: false }));
  await assertFails(updateDoc(doc(o, 'salary/jacquard/workers/w1'), { active: false, name: 'Z' }));

  await give('pay@test.app', { sal_pay: ['see', 'add', 'edit'] });
  const p = as('pay@test.app');
  await assertSucceeds(updateDoc(doc(p, 'salary/jacquard/workerPay/w1'), { amount: 9000 }));
  // A new job card PIN moves his card: pay may change the card's id, nothing else of the worker.
  await assertSucceeds(updateDoc(doc(p, 'salary/jacquard/workers/w1'), { cardId: 'd'.repeat(64) }));
  await assertFails(updateDoc(doc(p, 'salary/jacquard/workers/w1'), { name: 'Z' }));
  await assertSucceeds(updateDoc(doc(p, 'salary/jacquard'), { designNames: { d1: { name: 'X', active: true } } }));
  await assertSucceeds(setDoc(doc(p, 'salary/jacquard/advances/a1'), { amount: 100 }));
  await assertFails(updateDoc(doc(p, 'salary/jacquard/advances/a1'), { deleted: true }));
  await assertSucceeds(setDoc(doc(p, 'salary/jacquard/cardPay/' + CARD), { periods: {} }, { merge: true }));
  await assertFails(updateDoc(doc(p, 'salary/jacquard'), { supervisors: ['x@test.app'] }));
  await assertSucceeds(getDocs(collection(p, 'salary/jacquard/log')));

  await give('sheet@test.app', { sal_sheet: ['see', 'add'] });
  const sh = as('sheet@test.app');
  await assertSucceeds(setDoc(doc(sh, 'salary/jacquard/days/2026-12-03'), { attendance: { w1: 'P' }, updatedBy: 'S', updatedAt: serverTimestamp() }, { merge: true }));
  await assertFails(updateDoc(doc(sh, 'salary/jacquard/machines/m1'), { designs: [] }));
  await assertFails(getDoc(doc(sh, 'salary/jacquard/designs/d1')));
});

test('nobody signed in: only a job card by its PIN', async () => {
  const db = nobody();
  await assertSucceeds(getDoc(doc(db, 'salary/jacquard/cards/' + CARD)));
  await assertFails(getDocs(collection(db, 'salary/jacquard/cards')));
  await assertFails(getDoc(doc(db, 'books/jacquard')));
  await assertFails(getDoc(doc(db, 'salary/jacquard')));
  await assertFails(getDoc(doc(db, 'access/' + ME)));
});

test('a cash pay from the salary app writes both books in one go', async () => {
  await give('payonly@test.app', { sal_pay: ALL });
  const db = as('payonly@test.app');
  const batch = writeBatch(db);
  batch.set(doc(db, 'salary/jacquard/pays/p1'), { net: 100 });
  batch.set(doc(db, 'books/jacquard/entries/n9'), entry());
  await assertFails(batch.commit());
  await give('payonly@test.app', { sal_pay: ALL, cash_jacquard: ['see', 'add'] });
  const ok = writeBatch(db);
  ok.set(doc(db, 'salary/jacquard/pays/p1'), { net: 100 });
  ok.set(doc(db, 'books/jacquard/entries/n9'), entry());
  await assertSucceeds(ok.commit());
  await assertSucceeds(updateDoc(doc(db, 'salary/jacquard/workerPay/w1'), { pin: deleteField() }));
});

// ---- Beams (passing, Beam finished reports), the Drive link, statement files ----

const beam = (email, x = {}) => ({
  machineId: 'm1', machineName: 'M1', slot: 1, qualityId: 'q1', qualityName: 'Kota zari', ends: 7600,
  pattern: [{ yarn: '40 kota', ends: 1800 }], colour: 'Red', beamNo: '245', meters: 1200, date: '2026-12-09',
  passerId: 'w1', passerName: 'A', email, by: 'x', at: serverTimestamp(), ...x,
});
const report = (x = {}) => ({ machineId: 'm1', machineName: 'M1', slots: [1], card: CARD, worker: 'A', state: 'new', at: serverTimestamp(), ...x });

test('beams: the Beams tick passes and checks; the passer adds only his photo; old supervisors keep it', async () => {
  const PASS = 'passer@test.app';
  await give(PASS, { sal_beam: ['see', 'add'] });
  const p = as(PASS);
  await assertSucceeds(getDocs(collection(p, 'salary/jacquard/machines')));
  await assertSucceeds(setDoc(doc(p, 'salary/jacquard/beams/b1'), beam(PASS)));
  await assertFails(setDoc(doc(p, 'salary/jacquard/beams/b2'), beam('other@test.app')));
  await assertFails(setDoc(doc(p, 'salary/jacquard/beams/b3'), beam(PASS, { ends: 7600.5 })));
  await assertFails(setDoc(doc(p, 'salary/jacquard/beams/b4'), beam(PASS, { extra: 1 })));
  // Beam pasrami: only a login with the Salary pay tick (not Production).
  await assertFails(setDoc(doc(p, 'salary/jacquard/beams/b5'), beam(PASS, { how: 'pasrami', remark: 'Loom empty' })));
  await assertSucceeds(setDoc(doc(p, 'salary/jacquard/beams/b8'), beam(PASS, { how: 'pessing' })));
  const PAYB = 'paybeam@test.app';
  await give(PAYB, { sal_beam: ['see', 'add', 'edit'], sal_pay: ['see', 'add', 'edit'] });
  const pb = as(PAYB);
  await assertSucceeds(setDoc(doc(pb, 'salary/jacquard/beams/b5'), beam(PAYB, { how: 'pasrami', remark: 'Loom empty' })));
  await assertFails(setDoc(doc(pb, 'salary/jacquard/beams/b6'), beam(PAYB, { how: 'other' })));
  await assertFails(setDoc(doc(pb, 'salary/jacquard/beams/b7'), beam(PAYB, { how: 'pasrami', remark: 'x'.repeat(201) })));
  await assertSucceeds(updateDoc(doc(pb, 'salary/jacquard/beams/b8'), { how: 'pasrami', remark: 'Old beam taken off' }));
  // Pasrami payments: the pay tick adds, nobody changes one, the beams-only login can't read them.
  const ppay = (email, x = {}) => ({ date: '2026-12-12', beamIds: ['b5'], machines: ['M1'], bill: 3000, paid: 2500, discount: 500, pending: 0, mode: 'cash', remark: '', settles: [], email, by: 'x', at: serverTimestamp(), ...x });
  await assertSucceeds(setDoc(doc(pb, 'salary/jacquard/pasramiPays/x1'), ppay(PAYB)));
  await assertFails(setDoc(doc(pb, 'salary/jacquard/pasramiPays/x2'), ppay(PAYB, { pending: -1 })));
  await assertFails(setDoc(doc(pb, 'salary/jacquard/pasramiPays/x3'), ppay(PAYB, { mode: 'upi' })));
  await assertFails(setDoc(doc(pb, 'salary/jacquard/pasramiPays/x4'), ppay(PAYB, { beamIds: [], settles: [] })));
  await assertFails(setDoc(doc(pb, 'salary/jacquard/pasramiPays/x5'), ppay(PAYB, { extra: 1 })));
  await assertFails(updateDoc(doc(pb, 'salary/jacquard/pasramiPays/x1'), { paid: 1 }));
  await assertFails(deleteDoc(doc(pb, 'salary/jacquard/pasramiPays/x1')));
  await assertFails(setDoc(doc(p, 'salary/jacquard/pasramiPays/x6'), ppay(PASS)));
  await assertFails(getDoc(doc(p, 'salary/jacquard/pasramiPays/x1')));
  await assertSucceeds(getDoc(doc(pb, 'salary/jacquard/pasramiPays/x1')));
  await assertFails(updateDoc(doc(as(SUP), 'salary/jacquard/beams/b8'), { how: 'pessing', remark: '' }));
  await assertSucceeds(updateDoc(doc(as(SUP), 'salary/jacquard/beams/b8'), { meters: 1000 }));
  await assertSucceeds(updateDoc(doc(p, 'salary/jacquard/beams/b1'), { photo: { state: 'sending', email: PASS, at: serverTimestamp() } }));
  await assertFails(updateDoc(doc(p, 'salary/jacquard/beams/b1'), { meters: 1 }));
  await assertFails(updateDoc(doc(p, 'salary/jacquard/beams/b1'), { finished: { date: '2026-12-10' } }));
  await assertFails(deleteDoc(doc(p, 'salary/jacquard/beams/b1')));
  await assertSucceeds(log(p, 'salary/jacquard'));
  // No pay: no rates, pays or the passing charges.
  await assertFails(getDoc(doc(p, 'salary/jacquard/workerPay/_beamRates')));
  await assertFails(getDoc(doc(p, 'salary/jacquard/pays/x')));

  // An old supervisor (listed before the ticks) checks: finished, details, delete.
  const s = as(SUP);
  await assertSucceeds(updateDoc(doc(s, 'salary/jacquard/beams/b1'), { finished: { date: '2026-12-10', by: 'x' } }));
  await assertSucceeds(updateDoc(doc(s, 'salary/jacquard/beams/b1'), { meters: 1100 }));
  await assertSucceeds(deleteDoc(doc(s, 'salary/jacquard/beams/b1')));

  // Beam qualities and machine beams: workers & machines only.
  await assertFails(setDoc(doc(p, 'salary/jacquard/beamQualities/q1'), { name: 'x', pattern: [], colours: [], active: true }));
  await assertFails(updateDoc(doc(p, 'salary/jacquard/machines/m1'), { beams: ['q1'] }));
  await give('staff@test.app', { sal_staff: ALL });
  const st = as('staff@test.app');
  await assertSucceeds(setDoc(doc(st, 'salary/jacquard/beamQualities/q1'), { name: 'x', pattern: [{ yarn: 'a', ends: 1 }], colours: ['Red'], active: true }));
  await assertSucceeds(updateDoc(doc(st, 'salary/jacquard/machines/m1'), { beams: ['q1'] }));
  await assertFails(setDoc(doc(st, 'salary/jacquard/beams/b9'), beam('staff@test.app')));

  // Passing charges: pay only.
  await give('pay@test.app', { sal_pay: ALL });
  await assertSucceeds(setDoc(doc(as('pay@test.app'), 'salary/jacquard/workerPay/_beamRates'), { rates: [{ ends: 7600, from: '2026-12-01', amount: 1200 }] }));
});

test('Beam finished reports from job cards: no login, his own card and name; checking needs Edit', async () => {
  const n = nobody();
  await assertSucceeds(setDoc(doc(n, 'salary/jacquard/beamReports/r1'), report()));
  await assertFails(setDoc(doc(n, 'salary/jacquard/beamReports/r2'), report({ worker: 'Someone else' })));
  await assertFails(setDoc(doc(n, 'salary/jacquard/beamReports/r3'), report({ card: 'd'.repeat(64) })));
  await assertFails(setDoc(doc(n, 'salary/jacquard/beamReports/r4'), report({ state: 'yes' })));
  await assertFails(setDoc(doc(n, 'salary/jacquard/beamReports/r5'), report({ slots: [] })));
  await assertSucceeds(getDoc(doc(n, 'salary/jacquard/beamReports/r1'))); // the Drive script reads it by id
  await assertFails(getDocs(collection(n, 'salary/jacquard/beamReports')));
  await assertFails(updateDoc(doc(n, 'salary/jacquard/beamReports/r1'), { state: 'yes' }));

  const see = 'see@test.app';
  await give(see, { sal_beam: ['see'] });
  await assertSucceeds(getDocs(collection(as(see), 'salary/jacquard/beamReports')));
  await assertFails(updateDoc(doc(as(see), 'salary/jacquard/beamReports/r1'), { state: 'yes', checkedBy: 'x', checkedAt: serverTimestamp(), beamIds: [] }));
  const s = as(SUP);
  await assertFails(updateDoc(doc(s, 'salary/jacquard/beamReports/r1'), { state: 'maybe' }));
  await assertSucceeds(updateDoc(doc(s, 'salary/jacquard/beamReports/r1'), { state: 'yes', checkedBy: 'x', checkedAt: serverTimestamp(), beamIds: [] }));
  await assertFails(updateDoc(doc(s, 'salary/jacquard/beamReports/r1'), { state: 'no' })); // checked once
  await assertFails(deleteDoc(doc(s, 'salary/jacquard/beamReports/r1')));

  // Beam passed: no beam chosen; the job card adds the photo's id once; the passing keeps it.
  await assertFails(setDoc(doc(n, 'salary/jacquard/beamReports/p0'), report({ kind: 'pass' })));
  await assertFails(setDoc(doc(n, 'salary/jacquard/beamReports/p0'), report({ kind: 'other', slots: [] })));
  await assertSucceeds(setDoc(doc(n, 'salary/jacquard/beamReports/p1'), report({ kind: 'pass', slots: [] })));
  await assertFails(updateDoc(doc(n, 'salary/jacquard/beamReports/p1'), { photo: { id: 'file1', size: 'big' } }));
  await assertFails(updateDoc(doc(n, 'salary/jacquard/beamReports/p1'), { photo: { id: 'file1', size: 9 }, state: 'yes' }));
  await assertSucceeds(updateDoc(doc(n, 'salary/jacquard/beamReports/p1'), { photo: { id: 'file1', size: 9 } }));
  await assertFails(updateDoc(doc(n, 'salary/jacquard/beamReports/p1'), { photo: { id: 'file2', size: 9 } })); // once
  await assertFails(updateDoc(doc(n, 'salary/jacquard/beamReports/r1'), { photo: { id: 'file3', size: 9 } })); // not a Beam passed report
  const kept = (id, rep) => ({ photo: { state: 'kept', id, size: 9, email: SUP, at: serverTimestamp(), report: rep } });
  await assertFails(setDoc(doc(s, 'salary/jacquard/beams/bp2'), beam(SUP, kept('file9', 'p1'))));
  await assertSucceeds(setDoc(doc(s, 'salary/jacquard/beams/bp1'), beam(SUP, kept('file1', 'p1'))));
  await assertSucceeds(updateDoc(doc(s, 'salary/jacquard/beamReports/p1'), { state: 'yes', checkedBy: 'x', checkedAt: serverTimestamp(), beamIds: ['bp1'] }));
});

test('challans: the Challans tick; the adder adds only his photo; nothing about money; old supervisors keep it', async () => {
  const P = 'salary/jacquard/challans/';
  const ch = (x = {}) => ({ no: '245', date: '2026-12-10', party: 'Sunrise Process', sarees: 120, email: SUP, by: 'Supervisor', at: serverTimestamp(), ...x });
  // A supervisor from before the ticks (listed on salary/jacquard) keeps challans.
  const s = as(SUP);
  await assertSucceeds(setDoc(doc(s, P + 'c1'), ch()));
  await assertSucceeds(getDocs(collection(s, 'salary/jacquard/challans')));
  await assertFails(setDoc(doc(s, P + 'c2'), ch({ email: 'other@test.app' }))); // as someone else
  await assertFails(setDoc(doc(s, P + 'c3'), ch({ sarees: 0 })));
  await assertFails(setDoc(doc(s, P + 'c4'), ch({ sarees: 12.5 })));
  await assertFails(setDoc(doc(s, P + 'c5'), ch({ no: '' })));
  await assertFails(setDoc(doc(s, P + 'c6'), ch({ rate: 50 }))); // nothing about money
  await assertFails(setDoc(doc(s, P + 'c7'), ch({ photo: { state: 'kept', id: 'x' } })));
  await assertFails(setDoc(doc(s, P + 'c8'), ch({ at: Timestamp.fromMillis(1000) }))); // the server's time only
  // Sarees by quality: one line or more (20 at most).
  await assertSucceeds(setDoc(doc(s, P + 'c20'), ch({ lines: [{ design: 'd1', name: 'Butta', sarees: 70 }, { design: 'd2', name: 'Pallu', sarees: 50 }] })));
  await assertFails(setDoc(doc(s, P + 'c21'), ch({ lines: [] })));
  await assertFails(setDoc(doc(s, P + 'c22'), ch({ lines: 'Butta 120' })));
  await assertSucceeds(updateDoc(doc(s, P + 'c20'), { sarees: 110, lines: [{ design: 'd1', name: 'Butta', sarees: 110 }] }));

  // Add only: his challans and their photos, nothing else; the day sheet's names, never pay.
  const adder = 'adder@test.app';
  await give(adder, { sal_challan: ['see', 'add'] });
  const a = as(adder);
  await assertSucceeds(setDoc(doc(a, P + 'c9'), ch({ email: adder })));
  await assertSucceeds(log(a, 'salary/jacquard'));
  await assertSucceeds(updateDoc(doc(a, P + 'c9'), { photo: { state: 'sending', email: adder, at: serverTimestamp() } }));
  await assertFails(updateDoc(doc(a, P + 'c9'), { sarees: 130 }));
  await assertFails(updateDoc(doc(a, P + 'c1'), { photo: { state: 'sending', email: adder } })); // not his
  await assertFails(deleteDoc(doc(a, P + 'c9')));
  await assertSucceeds(getDoc(doc(a, 'salary/jacquard/workers/w1')));
  await assertFails(getDoc(doc(a, 'salary/jacquard/workerPay/w1')));

  // See only: reads, nothing else.
  const see = 'see@test.app';
  await give(see, { sal_challan: ['see'] });
  await assertSucceeds(getDocs(collection(as(see), 'salary/jacquard/challans')));
  await assertFails(setDoc(doc(as(see), P + 'c10'), ch({ email: see })));

  // Edit changes the details, never who added it or when; Delete deletes.
  const ed = 'editor@test.app';
  await give(ed, { sal_challan: ['see', 'edit', 'delete'] });
  const e = as(ed);
  await assertSucceeds(updateDoc(doc(e, P + 'c1'), { sarees: 110, party: 'Moonlight Dyeing', editedBy: 'Office', editedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(e, P + 'c1'), { email: ed }));
  await assertFails(updateDoc(doc(e, P + 'c1'), { sarees: -1 }));
  await assertFails(updateDoc(doc(e, P + 'c1'), { amount: 5000 }));
  await assertSucceeds(deleteDoc(doc(e, P + 'c1')));

  // No Challans tick, or not signed in: nothing.
  await give('other@test.app', { sal_sheet: ['see'] });
  await assertFails(getDocs(collection(as('other@test.app'), 'salary/jacquard/challans')));
  await assertFails(getDoc(doc(nobody(), P + 'c9')));
});

test('invoices: the Invoices tick; many challans on one invoice in one save; a challan on an invoice is locked; prices by the master', async () => {
  const P = 'salary/jacquard/';
  const ch = (x = {}) => ({ no: '245', date: '2026-12-10', party: 'Sunrise Process', sarees: 120, email: SUP, by: 'Supervisor', at: serverTimestamp(), ...x });
  const s = as(SUP);
  for (let i = 1; i <= 14; i++) await assertSucceeds(setDoc(doc(s, P + 'challans/k' + i), ch({ no: String(200 + i) })));
  await assertFails(setDoc(doc(s, P + 'challans/k99'), ch({ invoice: { id: 'i1', no: 'X', date: '2026-12-10' } }))); // never at the start

  // The accountant: the Invoices tick only. He reads the challans, not pay, and can't add challans.
  const acc = 'acc@test.app';
  await give(acc, { sal_bill: ['see', 'add', 'edit', 'delete'] });
  const a = as(acc);
  await assertSucceeds(getDocs(collection(a, P + 'challans')));
  await assertFails(getDoc(doc(a, P + 'workerPay/w1')));
  await assertFails(setDoc(doc(a, P + 'challans/x1'), ch({ email: acc })));

  // One invoice on 12 challans, saved together.
  const inv = (x = {}) => ({ no: 'TC/14', date: '2026-12-10', party: 'Sunrise Process', vyapar: 13041, by: 'Accountant', at: serverTimestamp(), ...x });
  const ref = { id: 'i1', no: 'TC/14', date: '2026-12-10' };
  const batch = writeBatch(a);
  batch.set(doc(a, P + 'invoices/i1'), inv());
  for (let i = 1; i <= 12; i++) batch.update(doc(a, P + 'challans/k' + i), { invoice: ref });
  batch.set(doc(a, P + 'log/l1'), { action: 'invoice-add', at: serverTimestamp() });
  await assertSucceeds(batch.commit());
  await assertFails(updateDoc(doc(a, P + 'challans/k13'), { invoice: { id: 'nope', no: 'X', date: '2026-12-10' } })); // no such invoice
  await assertFails(setDoc(doc(a, P + 'invoices/i2'), inv({ vyapar: -5 })));
  await assertFails(setDoc(doc(a, P + 'invoices/i3'), inv({ rate: 90 })));

  // The supervisor: a challan on an invoice can't be changed or deleted (its photo still can);
  // he doesn't see invoices or prices.
  await assertFails(updateDoc(doc(s, P + 'challans/k1'), { sarees: 130 }));
  await assertFails(deleteDoc(doc(s, P + 'challans/k1')));
  await assertFails(updateDoc(doc(s, P + 'challans/k1'), { invoice: deleteField() }));
  await assertSucceeds(updateDoc(doc(s, P + 'challans/k1'), { photo: { state: 'sending', email: SUP, at: serverTimestamp() } }));
  await assertSucceeds(updateDoc(doc(s, P + 'challans/k13'), { sarees: 130 })); // not on an invoice
  await assertFails(getDocs(collection(s, P + 'invoices')));
  await assertFails(getDoc(doc(s, P + 'billing/prices')));

  // The accountant changes an invoice and takes a challan off; nothing else on a challan.
  await assertSucceeds(updateDoc(doc(a, P + 'invoices/i1'), { vyapar: 13050, editedBy: 'Accountant', editedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(a, P + 'invoices/i1'), { by: 'Someone' }));
  await assertFails(updateDoc(doc(a, P + 'invoices/i1'), { vyapar: -1 }));
  await assertSucceeds(updateDoc(doc(a, P + 'challans/k12'), { invoice: deleteField() }));
  await assertFails(updateDoc(doc(a, P + 'challans/k11'), { sarees: 1 }));
  await assertFails(updateDoc(doc(a, P + 'challans/k11'), { invoice: ref, sarees: 1 }));

  // Add only: puts challans on an invoice; can't change, take off or delete.
  const adder = 'billadd@test.app';
  await give(adder, { sal_bill: ['see', 'add'] });
  const b = as(adder);
  await assertSucceeds(updateDoc(doc(b, P + 'challans/k12'), { invoice: ref }));
  await assertFails(updateDoc(doc(b, P + 'invoices/i1'), { vyapar: 1 }));
  await assertFails(updateDoc(doc(b, P + 'challans/k12'), { invoice: deleteField() }));
  await assertFails(deleteDoc(doc(b, P + 'invoices/i1')));

  // Prices: the master sets them; the Invoices tick reads them.
  const prices = { gst: 5, parties: { 'sunrise-process': { name: 'Sunrise Process', prices: [{ from: '2026-12-01', price: 90 }] } }, by: 'Owner', at: serverTimestamp() };
  await assertFails(setDoc(doc(a, P + 'billing/prices'), prices));
  await assertSucceeds(setDoc(doc(as(ME), P + 'billing/prices'), prices));
  await assertFails(setDoc(doc(as(ME), P + 'billing/prices'), { ...prices, gst: 80 }));
  await assertSucceeds(getDoc(doc(a, P + 'billing/prices')));

  // Deleting the invoice takes it off all its challans together; they unlock.
  const del = writeBatch(a);
  del.delete(doc(a, P + 'invoices/i1'));
  for (let i = 1; i <= 12; i++) del.update(doc(a, P + 'challans/k' + i), { invoice: deleteField() });
  await assertSucceeds(del.commit());
  await assertSucceeds(updateDoc(doc(s, P + 'challans/k1'), { sarees: 130 }));
});

test('the Drive link: every login reads it, only the master sets it; statement files by the sender', async () => {
  await assertSucceeds(setDoc(doc(as(ME), 'settings/drive'), { url: 'https://script.google.com/macros/s/x/exec' }));
  await assertSucceeds(getDoc(doc(as(SUP), 'settings/drive')));
  await assertFails(getDoc(doc(nobody(), 'settings/drive')));
  await assertFails(setDoc(doc(as(SHARED), 'settings/drive'), { url: 'x' }));

  await give('bank@test.app', { bank_jacquard: ['see', 'add'] });
  const b = as('bank@test.app');
  await assertSucceeds(updateDoc(doc(b, 'bank/jacquard/uploads/u1'), { drive: { state: 'sending', email: 'bank@test.app', at: serverTimestamp() } }));
  await assertFails(updateDoc(doc(b, 'bank/jacquard/uploads/u1'), { drive: { state: 'sending', email: 'other@test.app' } }));
  await assertFails(updateDoc(doc(b, 'bank/jacquard/uploads/u1'), { acct: 'a2' }));
  await give('look@test.app', { bank_jacquard: ['see'] });
  await assertFails(updateDoc(doc(as('look@test.app'), 'bank/jacquard/uploads/u1'), { drive: { state: 'sending', email: 'look@test.app' } }));
});

test('breakdowns, faults and shift checks: the script writes them, the office reads them; repairs setup with the pay tick', async () => {
  await seed((db) => setDoc(doc(db, 'salary/jacquard/breakdowns/b1'), { state: 'open' }));
  const n = nobody();
  await assertFails(getDoc(doc(n, 'salary/jacquard/breakdowns/b1')));
  await assertFails(setDoc(doc(n, 'salary/jacquard/breakdowns/b2'), { state: 'open' }));
  const see = 'see2@test.app';
  await give(see, { sal_sheet: ['see'] });
  await assertSucceeds(getDoc(doc(as(see), 'salary/jacquard/breakdowns/b1')));
  await assertSucceeds(getDocs(collection(as(see), 'salary/jacquard/faults')));
  await assertSucceeds(getDocs(collection(as(see), 'salary/jacquard/shiftChecks')));
  await assertFails(setDoc(doc(as(see), 'salary/jacquard/faults/f1'), { state: 'calling' }));
  await assertFails(setDoc(doc(as(ME), 'salary/jacquard/breakdowns/b3'), { state: 'open' }));
  const setup = { types: [{ id: 'loom', name: 'Loom fitter', people: ['w2'] }], supervisors: ['w3'], by: 'x', at: serverTimestamp() };
  await assertFails(setDoc(doc(as(see), 'salary/jacquard/repairs/setup'), setup));
  await assertSucceeds(setDoc(doc(as(ME), 'salary/jacquard/repairs/setup'), setup));
  await assertFails(setDoc(doc(as(ME), 'salary/jacquard/repairs/other'), setup));
  await assertFails(setDoc(doc(as(ME), 'salary/jacquard/repairs/setup'), { ...setup, extra: 1 }));
  await assertSucceeds(getDoc(doc(as(see), 'salary/jacquard/repairs/setup')));
});

test('design library: the Designs tick; files after their record; jobs only sent or cancelled', async () => {
  const L = 'salary/jacquard/designLib/';
  const F = 'salary/jacquard/designFiles/';
  const J = 'salary/jacquard/designJobs/';
  const VIEW = 'view@test.app';
  const ADD = 'add@test.app';
  await give(VIEW, { sal_design: ['see'] });
  await give(ADD, { sal_design: ['see', 'add'] });
  const design = (x = {}) => ({ no: 'D-102', kind: 'design', name: '', quality: '', party: 'Ram', border: '', colours: '', status: 'new', machines: [], by: 'x', at: serverTimestamp(), ...x });
  const version = (email, x = {}) => ({ designId: 'L1', n: 1, kind: 'ep', name: 'D102.EP', size: 9, picks: 100, hooks: 1400, repeat: 100, feeders: '1,3', remarks: '', file: { state: 'sending', email, at: serverTimestamp() }, by: 'x', at: serverTimestamp(), ...x });

  // Nobody without the tick; see only reads.
  await assertFails(getDoc(doc(as(SUP), L + 'L1')));
  await assertFails(setDoc(doc(as(VIEW), L + 'L1'), design()));
  const add = as(ADD);
  await assertFails(setDoc(doc(add, L + 'L1'), design({ status: 'great' })));
  await assertFails(setDoc(doc(add, L + 'L1'), design({ latest: { id: 'x' } })));
  await assertSucceeds(setDoc(doc(add, L + 'L1'), design()));
  await assertSucceeds(getDoc(doc(as(VIEW), L + 'L1')));
  // The design's details need Edit; its latest version and photo, Add.
  await assertFails(updateDoc(doc(add, L + 'L1'), { status: 'approved', editedBy: 'x', editedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(as(ME), L + 'L1'), { status: 'approved', editedBy: 'x', editedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(add, L + 'L1'), { photo: { state: 'sending', email: ADD, at: serverTimestamp() } }));
  await assertFails(updateDoc(doc(add, L + 'L1'), { photo: { state: 'sending', email: ME, at: serverTimestamp() } }));

  // A version: its file marked sending by this login; the design must be there.
  await assertFails(setDoc(doc(add, F + 'V1'), version(ME)));
  await assertFails(setDoc(doc(add, F + 'V1'), version(ADD, { designId: 'nope' })));
  await assertSucceeds(setDoc(doc(add, F + 'V1'), version(ADD)));
  // A 960 or 1056 jacquard file says so; no other size.
  await assertFails(setDoc(doc(add, F + 'V9'), version(ADD, { jacquard: 1200 })));
  await assertSucceeds(setDoc(doc(add, F + 'V9'), version(ADD, { jacquard: 960 })));
  // A 960 file changed to the new hook layout says so; only 'new960', only on a 960 file.
  await assertSucceeds(setDoc(doc(add, F + 'V8'), version(ADD, { jacquard: 960, layout: 'new960' })));
  await assertFails(setDoc(doc(add, F + 'V7'), version(ADD, { layout: 'new960' })));
  await assertFails(setDoc(doc(add, F + 'V7'), version(ADD, { jacquard: 960, layout: 'other' })));
  await assertSucceeds(updateDoc(doc(add, F + 'V1'), { file: { state: 'kept', id: 'drive1', size: 9, email: ADD, at: serverTimestamp() } }));
  await assertSucceeds(updateDoc(doc(add, F + 'V1'), { audio: { state: 'sending', email: ADD, at: serverTimestamp() } }));
  await assertFails(updateDoc(doc(add, F + 'V1'), { picks: 5 }));
  await assertFails(updateDoc(doc(add, F + 'V1'), { remarks: 'new' }));
  await assertSucceeds(updateDoc(doc(add, L + 'L1'), { latest: { id: 'V1', n: 1 } }));
  await assertFails(deleteDoc(doc(add, F + 'V1'))); // its file went: only Delete takes it away

  // A job: sent by this login, for a version of that design; then only cancelled.
  const job = (x = {}) => ({ designId: 'L1', designNo: 'D-102', versionId: 'V1', n: 1, machineId: 'm1', machineName: 'M1', state: 'sent', email: ADD, by: 'x', at: serverTimestamp(), ...x });
  await assertFails(setDoc(doc(add, J + 'J1'), job({ state: 'loaded' })));
  await assertFails(setDoc(doc(add, J + 'J1'), job({ email: ME })));
  await assertFails(setDoc(doc(add, J + 'J1'), job({ designId: 'L2' })));
  await assertFails(setDoc(doc(as(VIEW), J + 'J1'), job({ email: VIEW })));
  await assertSucceeds(setDoc(doc(add, J + 'J1'), job()));
  await assertFails(updateDoc(doc(add, J + 'J1'), { state: 'loaded' }));
  await assertSucceeds(updateDoc(doc(add, J + 'J1'), { state: 'cancelled', cancelledBy: 'x', cancelledAt: serverTimestamp() }));

  // The worker's photo (checking): a login with Edit approves it or asks to load it again; Add only cancels.
  const EDIT = 'edit@test.app';
  await give(EDIT, { sal_design: ['see', 'add', 'edit'] });
  const ed = as(EDIT);
  await seed((db) => setDoc(doc(db, J + 'J2'), job({ state: 'checking', loadedBy: 'Ramesh' })));
  await seed((db) => setDoc(doc(db, J + 'J3'), job({ state: 'checking', loadedBy: 'Ramesh' })));
  await assertFails(updateDoc(doc(add, J + 'J2'), { state: 'loaded', approvedBy: 'x', approvedAt: serverTimestamp(), checkEmail: ADD }));
  await assertFails(updateDoc(doc(ed, J + 'J2'), { state: 'loaded', approvedBy: 'x', approvedAt: serverTimestamp(), checkEmail: ADD }));
  await assertFails(updateDoc(doc(ed, J + 'J2'), { state: 'loaded', approvedBy: 'x', approvedAt: serverTimestamp(), checkEmail: EDIT, loadedBy: 'me' }));
  await assertSucceeds(updateDoc(doc(ed, J + 'J2'), { state: 'loaded', approvedBy: 'x', approvedAt: serverTimestamp(), checkEmail: EDIT }));
  await assertFails(updateDoc(doc(ed, J + 'J2'), { state: 'sent', redoBy: 'x', redoAt: serverTimestamp(), checkEmail: EDIT })); // already loaded
  await assertFails(updateDoc(doc(ed, J + 'J3'), { state: 'sent', approvedBy: 'x', approvedAt: serverTimestamp(), checkEmail: EDIT }));
  await assertSucceeds(updateDoc(doc(ed, J + 'J3'), { state: 'sent', redoBy: 'x', redoAt: serverTimestamp(), checkEmail: EDIT }));
  await seed((db) => setDoc(doc(db, J + 'J4'), job({ state: 'checking' })));
  await assertSucceeds(updateDoc(doc(add, J + 'J4'), { state: 'cancelled', cancelledBy: 'x', cancelledAt: serverTimestamp() }));
  await assertFails(deleteDoc(doc(as(ME), J + 'J1')));
  await assertFails(deleteDoc(doc(add, L + 'L1')));
  await assertSucceeds(deleteDoc(doc(as(ME), L + 'L1')));
  // The Designs tick also opens the machines, for sending a design to a loom.
  await assertSucceeds(getDoc(doc(as(VIEW), 'salary/jacquard/machines/m1')));
});

test('financial assistant: only the master login opens it', async () => {
  await assertSucceeds(setDoc(doc(as(ME), 'finance/me'), { changedAt: 1 }));
  await assertSucceeds(setDoc(doc(as(ME), 'finance/me/due/d1'), { title: 'GSTR-1' }));
  await assertSucceeds(getDocs(collection(as(ME), 'finance/me/due')));
  await assertSucceeds(deleteDoc(doc(as(ME), 'finance/me/due/d1')));
  await seed((db) => setDoc(doc(db, 'finance/me/due/d2'), { title: 'x' }));
  await give('helper@test.app', { cash_jacquard: ALL, pnl: ALL });
  for (const db of [as(SUP), as(SHARED), as('helper@test.app'), nobody()]) {
    await assertFails(getDoc(doc(db, 'finance/me')));
    await assertFails(getDoc(doc(db, 'finance/me/due/d2')));
    await assertFails(getDocs(collection(db, 'finance/me/due')));
    await assertFails(setDoc(doc(db, 'finance/me/due/d3'), { title: 'x' }));
    await assertFails(deleteDoc(doc(db, 'finance/me/due/d2')));
  }
  await assertFails(getDoc(doc(as(ME), 'finance/other')));
});

test('my tasks: only the master login reads or writes it', async () => {
  const OTHER = 'all@test.app';
  await give(OTHER, { sal_design: ALL, sal_bill: ALL });
  await assertSucceeds(setDoc(doc(as(ME), 'mytasks/me'), { alertsOn: true }));
  await assertSucceeds(setDoc(doc(as(ME), 'mytasks/me/tasks/t1'), { title: 'Call supplier' }));
  await assertSucceeds(setDoc(doc(as(ME), 'mytasks/me/plan/alerts'), { list: [] }));
  await assertSucceeds(getDocs(collection(as(ME), 'mytasks/me/tasks')));
  await assertSucceeds(deleteDoc(doc(as(ME), 'mytasks/me/tasks/t1')));
  for (const db of [as(SHARED), as(SUP), as(OTHER), nobody()]) {
    await assertFails(getDoc(doc(db, 'mytasks/me')));
    await assertFails(getDocs(collection(db, 'mytasks/me/tasks')));
    await assertFails(setDoc(doc(db, 'mytasks/me/tasks/t2'), { title: 'x' }));
  }
});

test('my tasks family: own lists, and shared tasks only between the two', async () => {
  const DAD = 'dad@test.app';
  const WIFE = 'wife@test.app';
  const STRANGER = 'stranger@test.app';
  const uid = (e) => e.replace(/\W/g, '_');
  const M = uid(ME);
  // Before the master adds the family, a family login opens nothing.
  await assertFails(getDoc(doc(as(DAD), 'mytasks/' + uid(DAD))));
  await assertFails(setDoc(doc(as(DAD), 'mytasks/_people'), { uids: [uid(DAD)] }));
  await assertSucceeds(setDoc(doc(as(ME), 'mytasks/_people'), { master: { uid: M, name: 'G' }, people: [{ uid: uid(DAD), name: 'Dad' }, { uid: uid(WIFE), name: 'Wife' }], uids: [M, uid(DAD), uid(WIFE)] }));
  await assertSucceeds(getDoc(doc(as(DAD), 'mytasks/_people')));
  await assertFails(getDoc(doc(as(STRANGER), 'mytasks/_people')));
  await assertFails(setDoc(doc(as(DAD), 'mytasks/_people'), { uids: [uid(DAD), uid(STRANGER)] }));
  // Each has a list of their own.
  await assertSucceeds(setDoc(doc(as(DAD), 'mytasks/' + uid(DAD)), { name: 'Dad' }));
  await assertSucceeds(setDoc(doc(as(DAD), 'mytasks/' + uid(DAD) + '/tasks/t1'), { title: 'Walk' }));
  await assertSucceeds(getDocs(collection(as(DAD), 'mytasks/' + uid(DAD) + '/tasks')));
  await assertFails(getDocs(collection(as(WIFE), 'mytasks/' + uid(DAD) + '/tasks')));
  await assertFails(getDocs(collection(as(ME), 'mytasks/' + uid(DAD) + '/tasks')));
  await assertFails(getDocs(collection(as(DAD), 'mytasks/me/tasks')));
  await assertFails(setDoc(doc(as(STRANGER), 'mytasks/' + uid(STRANGER) + '/tasks/t1'), { title: 'x' }));
  // The master gives Dad a task: only those two see it.
  const T = 'mytasks/_shared/tasks/shAAAA1111BBBB';
  await assertFails(setDoc(doc(as(ME), T), { giver: uid(DAD), taker: M, title: 'x' })); // not in his name
  await assertFails(setDoc(doc(as(ME), T), { giver: M, taker: uid(STRANGER), title: 'x' })); // not family
  await assertFails(setDoc(doc(as(ME), 'mytasks/_shared/tasks/bad'), { giver: M, taker: uid(DAD), title: 'x' }));
  await assertSucceeds(setDoc(doc(as(ME), T), { giver: M, taker: uid(DAD), title: 'Pay electricity' }));
  await assertSucceeds(getDoc(doc(as(DAD), T)));
  await assertFails(getDoc(doc(as(WIFE), T)));
  const { query, where } = await import('firebase/firestore');
  await assertSucceeds(getDocs(query(collection(as(DAD), 'mytasks/_shared/tasks'), where('taker', '==', uid(DAD)))));
  await assertFails(getDocs(collection(as(DAD), 'mytasks/_shared/tasks')));
  // Dad ticks it done; he can't hand it to someone else, the master can.
  await assertSucceeds(updateDoc(doc(as(DAD), T), { status: 'done' }));
  await assertFails(updateDoc(doc(as(DAD), T), { taker: uid(WIFE) }));
  await assertFails(updateDoc(doc(as(WIFE), T), { status: 'open' }));
  await assertSucceeds(updateDoc(doc(as(ME), T), { taker: uid(WIFE) }));
  await assertFails(getDoc(doc(as(DAD), T)));
  await assertSucceeds(deleteDoc(doc(as(WIFE), T)));
  // Photos on shared tasks: family only.
  await assertSucceeds(setDoc(doc(as(WIFE), 'mytasks/_shared/media/med1234567890'), { kind: 'photo', data: 'x' }));
  await assertSucceeds(getDoc(doc(as(DAD), 'mytasks/_shared/media/med1234567890')));
  await assertFails(getDoc(doc(as(STRANGER), 'mytasks/_shared/media/med1234567890')));
});
