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
