import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  tidyAreas, toggleRight, makeAccess, accessFrom, rightsSummary, changeKind, sameAreas, validEmail,
  EVERYTHING, SUPERVISOR, PRESETS, AREA_IDS, personName, MASTER_NAME,
} from '../src/lib/access.js';
import { makeAccessStore } from '../src/store/accessActions.js';
import { makeSalaryStore, describeSalaryLog } from '../src/store/salaryActions.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { checked, closeCheck } from './firestore-check.js';
import { boxValue } from '../src/lib/salary.js';

after(() => closeCheck());

test('ticks stay tidy: Add, Edit or Delete bring See; See off takes the rest', () => {
  assert.deepEqual(tidyAreas({ cash_jacquard: ['delete'], nope: ['see'], pnl: ['see', 'see', 'fly'] }), { cash_jacquard: ['see', 'delete'], pnl: ['see'] });
  let a = toggleRight({}, 'bank_viscose', 'edit');
  assert.deepEqual(a, { bank_viscose: ['see', 'edit'] });
  a = toggleRight(a, 'bank_viscose', 'add');
  assert.deepEqual(a.bank_viscose, ['see', 'add', 'edit']);
  a = toggleRight(a, 'bank_viscose', 'edit');
  assert.deepEqual(a.bank_viscose, ['see', 'add']);
  a = toggleRight(a, 'bank_viscose', 'see');
  assert.deepEqual(a, {});
  assert.ok(sameAreas({ pnl: ['edit'] }, { pnl: ['see', 'edit'] }));
  assert.equal(PRESETS.length, 4);
  assert.equal(Object.keys(EVERYTHING).length, AREA_IDS.length);
});

test('a login can only what is ticked; the master everything', () => {
  const a = makeAccess({ areas: { cash_jacquard: ['see', 'add'], sal_sheet: ['see'] } });
  assert.equal(a.can('cash_jacquard'), true);
  assert.equal(a.can('cash_jacquard', 'add'), true);
  assert.equal(a.can('cash_jacquard', 'edit'), false);
  assert.equal(a.can('cash_viscose'), false);
  assert.equal(a.canChange('cash_jacquard'), true);
  assert.equal(a.canChange('sal_sheet'), false);
  assert.equal(a.sees('sal_'), true);
  assert.equal(a.sees('bank_'), false);
  const m = makeAccess({ master: true });
  assert.ok(AREA_IDS.every((id) => m.can(id, 'delete')));
  assert.equal(makeAccess({ ready: false, master: true }).can('pnl'), false);
});

test('who is who, from what a login could read', () => {
  const ok = (data) => ({ ready: true, data });
  const refused = { ready: true, data: null, error: 'permission-denied' };
  const book = ok({ logins: { shared: 'shared@x.app', me: 'me@x.app' } });
  const config = ok({ supervisors: ['sup@x.app'] });
  // The master, by the jacquard book's logins record.
  const me = accessFrom({ email: 'Me@x.app', own: ok(null), book, config });
  assert.equal(me.master, true);
  assert.equal(me.newRules, true);
  // Old rules (the access documents can't be read): the shared login keeps everything...
  const shared = accessFrom({ email: 'shared@x.app', own: refused, book, config });
  assert.equal(shared.master, false);
  assert.equal(shared.legacy, true);
  assert.equal(shared.newRules, false);
  assert.ok(sameAreas(shared.areas, EVERYTHING));
  // ...and a supervisor, who can't read the book, the daily sheet.
  const sup = accessFrom({ email: 'sup@x.app', own: refused, book: refused, config });
  assert.ok(sameAreas(sup.areas, SUPERVISOR));
  assert.equal(sup.can('sal_pay'), false);
  // Saved ticks win over what came before; a removed login opens nothing.
  const ticked = accessFrom({ email: 'shared@x.app', own: ok({ areas: { pnl: ['see'] } }), book, config });
  assert.deepEqual(ticked.areas, { pnl: ['see'] });
  assert.equal(ticked.legacy, false);
  const gone = accessFrom({ email: 'sup@x.app', own: ok({ areas: { sal_sheet: ['see'] }, removed: true }), book: refused, config });
  assert.deepEqual(gone.areas, {});
  // Anyone else: nothing.
  assert.deepEqual(accessFrom({ email: 'new@x.app', own: ok(null), book: refused, config: refused }).areas, {});
});

test('the master is whoever Firebase lets into the personal accounts', () => {
  const ok = (data, fromCache = false) => ({ ready: true, data, fromCache });
  const refused = { ready: true, data: null, error: 'permission-denied' };
  const old = ok({ logins: { shared: 'shared@x.app', me: 'first@x.app' } }); // an older own login on record
  const config = ok({});
  // A new own login that the rules know: master, although the record names an older email.
  assert.equal(accessFrom({ email: 'me@x.app', own: refused, book: old, config, personal: ok(null) }).master, true);
  // Offline the phone's copy answers first: that alone doesn't make a master...
  assert.equal(accessFrom({ email: 'shared@x.app', own: refused, book: old, config, personal: ok(null, true) }).master, false);
  // ...but the record still does, until Firebase says otherwise.
  assert.equal(accessFrom({ email: 'first@x.app', own: refused, book: old, config, personal: ok(null, true) }).master, true);
  assert.equal(accessFrom({ email: 'first@x.app', own: refused, book: old, config, personal: refused }).master, false);
  // The shared login: refused there, so not the master; before the logins page it keeps everything.
  const shared = accessFrom({ email: 'shared@x.app', own: refused, book: old, config, personal: refused });
  assert.equal(shared.master, false);
  assert.equal(shared.legacy, true);
  assert.ok(sameAreas(shared.areas, EVERYTHING));
});

test('in a few words, and what a box change is', () => {
  assert.equal(rightsSummary(EVERYTHING), 'Everything');
  assert.equal(rightsSummary({}), 'Nothing');
  assert.equal(rightsSummary(SUPERVISOR), 'Daily sheet: all · Workers & machines: See · Beams: all · Challans: all');
  assert.equal(changeKind(null, 18), 'add');
  assert.equal(changeKind('', 'P'), 'add');
  assert.equal(changeKind(18, '18+6'), 'edit');
  assert.equal(changeKind(18, null), 'delete');
  assert.equal(changeKind(18, 18), null);
  assert.equal(changeKind(null, null), null);
  const day = { meters: { m1: { w1: 18 } }, incentive: { w2: { machineId: 'm1', meters: 4 } }, attendance: { w3: 'P' }, reading: 1200.5 };
  assert.equal(boxValue(day, { kind: 'm', machineId: 'm1', workerId: 'w1' }), 18);
  assert.equal(boxValue(day, { kind: 'm', machineId: 'm2', workerId: 'w1' }), null);
  assert.equal(boxValue(day, { kind: 'inc', workerId: 'w2' }), 4);
  assert.equal(boxValue(day, { kind: 'att', workerId: 'w3' }), 'P');
  assert.equal(boxValue(day, { kind: 'pwr' }), 1200.5);
  assert.equal(boxValue(null, { kind: 'pwr' }), null);
  assert.ok(validEmail('dad@example.com'));
  assert.ok(!validEmail('dad@example'));
  assert.ok(!validEmail('a/b@example.com'));
});

test('logins store: make, change, remove, and bring in the logins from before', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const acc = makeAccessStore(backend);
  let list = [];
  backend.watchCol(['access'], (s) => (list = s.items));
  let log = [];
  backend.watchCol(['salary', 'jacquard', 'log'], (s) => (log = s.items));
  await backend.commit([{ path: ['salary', 'jacquard'], mode: 'set', data: { unit: 'jacquard', supervisors: ['sup@x.app', 'old@x.app'] } }]);

  const r = await acc.addLogin({ email: ' Helper@X.app ', password: 'secret1', name: 'Helper', areas: { cash_jacquard: ['add'] } }, 'Gaurav');
  assert.equal(r.existed, false);
  let h = list.find((x) => x.id === 'helper@x.app');
  assert.deepEqual(h.areas, { cash_jacquard: ['see', 'add'] });
  assert.equal(h.name, 'Helper');

  await acc.saveLogin({ email: 'helper@x.app', name: 'Helper', areas: { pnl: ['see'] } }, 'Gaurav');
  h = list.find((x) => x.id === 'helper@x.app');
  assert.deepEqual(h.areas, { pnl: ['see'] });

  // The shared login and the supervisors come in once; one already there is left as it is.
  const n = await acc.bringIn({ shared: 'shared@x.app', supervisors: ['sup@x.app', 'helper@x.app'], have: list.map((x) => x.id) }, 'Gaurav');
  assert.equal(n, 2);
  assert.ok(sameAreas(list.find((x) => x.id === 'shared@x.app').areas, EVERYTHING));
  assert.ok(sameAreas(list.find((x) => x.id === 'sup@x.app').areas, SUPERVISOR));
  assert.deepEqual(list.find((x) => x.id === 'helper@x.app').areas, { pnl: ['see'] });
  assert.equal(await acc.bringIn({ shared: 'shared@x.app', supervisors: ['sup@x.app'], have: list.map((x) => x.id) }, 'Gaurav'), 0);

  await acc.removeLogin({ email: 'sup@x.app', name: 'Supervisor' }, ['sup@x.app', 'old@x.app'], 'Gaurav');
  const sup = list.find((x) => x.id === 'sup@x.app');
  assert.equal(sup.removed, true);
  assert.deepEqual(sup.areas, {});
  const cfg = await backend.read(['salary', 'jacquard']);
  assert.deepEqual(cfg.supervisors, ['old@x.app']);

  const words = log.map((it) => describeSalaryLog(it));
  assert.ok(words.includes('Gaurav made the login Helper (helper@x.app)'));
  assert.ok(words.includes('Gaurav changed what Helper may do'));
  assert.ok(words.includes('Gaurav brought 2 logins from before into Logins, with what they could do'));
  assert.ok(words.includes('Gaurav removed the login Supervisor (sup@x.app)'));
});

test('a worker saved by a login without pay ticks keeps his pay and PIN; pay alone moves only his card', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  const id = await s.saveWorker({ worker: { name: 'Shanker', kind: 'monthly' }, pay: { amount: 9000, pin: '4821' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  const w0 = await backend.read(['salary', 'jacquard', 'workers', id]);
  const p0 = await backend.read(['salary', 'jacquard', 'workerPay', id]);

  // Workers & machines only: the name changes, his pay and PIN don't, his job card gets the new name.
  await s.saveWorker({ worker: { id, name: 'Shankar', kind: 'monthly', active: true }, pay: { amount: 1, pin: '0000' }, parts: { staff: true, pay: false }, old: { id, ...w0 }, oldPay: null, by: 'Helper' });
  const w1 = await backend.read(['salary', 'jacquard', 'workers', id]);
  assert.equal(w1.name, 'Shankar');
  assert.equal(w1.cardId, w0.cardId);
  assert.deepEqual(await backend.read(['salary', 'jacquard', 'workerPay', id]), p0);
  assert.equal((await backend.read(['salary', 'jacquard', 'cards', w0.cardId])).name, 'Shankar');

  // Pay only: a new PIN moves his card; his name and kind stay as they are.
  await s.saveWorker({ worker: { id, name: 'Ignored', kind: 'daily', active: true }, pay: { amount: 9500, pin: '7310' }, parts: { staff: false, pay: true }, old: { id, ...w1 }, oldPay: p0, by: 'Accounts', days: {}, machineNames: {}, pays: [] });
  const w2 = await backend.read(['salary', 'jacquard', 'workers', id]);
  assert.equal(w2.name, 'Shankar');
  assert.equal(w2.kind, 'monthly');
  assert.notEqual(w2.cardId, w0.cardId);
  assert.equal((await backend.read(['salary', 'jacquard', 'workerPay', id])).amount, 9500);
  assert.equal(await backend.read(['salary', 'jacquard', 'cards', w0.cardId]), null);
});

test('a person\'s own login names what it saves; only the shared login asks the phone', () => {
  const logins = { me: 'gp@trader.com', shared: 'shop@x.com' };
  const doc = (data) => ({ ready: true, data });
  const master = makeAccess({ master: true, email: 'gp@trader.com' });
  // The master: their own name from the logins record, Gaurav until it is set.
  assert.equal(personName({ access: master, email: 'gp@trader.com', own: doc(null), logins }), MASTER_NAME);
  assert.equal(personName({ access: master, email: 'gp@trader.com', own: doc(null), logins: { ...logins, meName: ' Gaurav Padhi ' } }), 'Gaurav Padhi');
  // Another person's login: the name given in Logins.
  const dad = makeAccess({ areas: { cash_viscose: ['see', 'add'] }, email: 'dad@x.com' });
  assert.equal(personName({ access: dad, email: 'Dad@x.com', own: doc({ name: 'Dad', areas: {} }), logins }), 'Dad');
  // The shared login, used by several people, has no name of its own, even with a Logins entry.
  const shop = makeAccess({ areas: EVERYTHING, email: 'shop@x.com' });
  assert.equal(personName({ access: shop, email: 'shop@x.com', own: doc({ name: 'Shared login', areas: EVERYTHING }), logins }), '');
  // A removed login, a login with no Logins entry yet, a refused read, or access still loading: none.
  assert.equal(personName({ access: dad, email: 'dad@x.com', own: doc({ name: 'Dad', removed: true }), logins }), '');
  assert.equal(personName({ access: dad, email: 'dad@x.com', own: doc(null), logins }), '');
  assert.equal(personName({ access: dad, email: 'dad@x.com', own: { ready: true, error: 'permission-denied' }, logins }), '');
  assert.equal(personName({ access: makeAccess({ ready: false }), email: 'dad@x.com', own: doc({ name: 'Dad' }), logins }), '');
});

test('the master\'s own name is saved with the logins record, keeping its capitals', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const acc = makeAccessStore(backend);
  await acc.recordLogins({ me: 'GP@Trader.com', shared: 'shop@x.com' });
  await acc.setMasterName('  Gaurav  ');
  let book = await backend.read(['books', 'jacquard']);
  assert.deepEqual(book.logins, { me: 'gp@trader.com', shared: 'shop@x.com', meName: 'Gaurav' });
  // Recording the logins again keeps the name.
  await acc.recordLogins({ me: 'gp@trader.com' });
  book = await backend.read(['books', 'jacquard']);
  assert.equal(book.logins.meName, 'Gaurav');
});
