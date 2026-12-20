import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  periodOf, periodRange, shiftPeriod, periodLabel, designOn, workerPay, advanceBalance, productionMonth, machineMonth,
  lastAssignments, dayChanges, cardDay, buildCardDays, cardTotals, cardIds, newPin, validPin, datesIn,
  meterValue, parseMeters, meterText, sheetColumns, sheetTotals, attendanceTotals, presentText, designMarks,
  cardGrid, masterId, validMasterPin, newMasterPin, cardIndex, pinSecret, pinAnswer, idsOk, viewerId, viewerDocs, faultsId, tasksId,
  officeRange, shiftOffice, officeLabel, officeDays, officeMachines, machineGrid, groupGrid, groupsGrid, dailyTotals, officeGroups, monthCompare,
 payRows, beamPayRows } from '../src/lib/salary.js';
import { after } from 'node:test';
import { createLocalBackend } from '../src/store/backend-local.js';
import { checked, checkWrites, closeCheck } from './firestore-check.js';

after(() => closeCheck());
import { makeSalaryStore, describeSalaryLog, cellChange } from '../src/store/salaryActions.js';
import { todayIST } from '../src/lib/dates.js';

test('half-month pay periods', () => {
  assert.equal(periodOf('2026-12-15'), '2026-12-1');
  assert.equal(periodOf('2026-12-16'), '2026-12-2');
  assert.deepEqual(periodRange('2026-02-2'), { from: '2026-02-16', to: '2026-02-28' });
  assert.equal(shiftPeriod('2026-12-2', 1), '2027-01-1');
  assert.equal(shiftPeriod('2026-01-1', -1), '2025-12-2');
  assert.equal(shiftPeriod('2026-06-1', 3), '2026-07-2');
  assert.equal(periodLabel('2026-12-2'), '16–31 Dec 2026');
  assert.equal(datesIn('2026-11-29', '2026-12-02').join(','), '2026-11-29,2026-11-30,2026-12-01,2026-12-02');
});

const machines = {
  m1: { name: 'M1', designs: [{ from: '2026-12-01', designId: 'd1' }, { from: '2026-12-10', designId: 'd2' }] },
  m2: { name: 'M2', designs: [{ from: '2026-12-01', designId: 'd1' }] },
  m3: { name: 'M3', designs: [] },
};
const designs = { d1: { name: 'Butta', rate: 2.5 }, d2: { name: 'Pallu heavy', rate: 3 } };
const days = {
  '2026-12-09': { meters: { m1: { w1: 10, w2: 8 }, m2: { w1: 12.5 } }, attendance: { h1: 'P', s1: 'A' } },
  '2026-12-10': { meters: { m1: { w1: 10 }, m3: { w1: 4 } }, incentive: { w2: { machineId: 'm2', meters: 6, reason: 'M5 stopped' } }, attendance: { h1: 'H', s1: 'P' } },
  '2026-12-16': { meters: { m1: { w1: 99 } } },
};

test('design on a machine follows the date of each change', () => {
  assert.equal(designOn(machines.m1, '2026-12-09'), 'd1');
  assert.equal(designOn(machines.m1, '2026-12-10'), 'd2');
  assert.equal(designOn(machines.m1, '2026-11-30'), null);
});

test('meter pay uses the design rate per machine and day; incentive at the design rate', () => {
  const r = workerPay({ worker: { id: 'w1', kind: 'meter' }, days, machines, designs, period: '2026-12-1' });
  assert.equal(r.meters, 36.5);
  assert.equal(r.meterPay, Math.round(10 * 2.5 * 100) + Math.round(12.5 * 2.5 * 100) + Math.round(10 * 3 * 100));
  assert.equal(r.missing.length, 1); // M3 has no design
  const w2 = workerPay({ worker: { id: 'w2', kind: 'meter' }, days, machines, designs, period: '2026-12-1' });
  assert.equal(w2.incMeters, 6);
  assert.equal(w2.incPay, 1500);
  assert.equal(w2.gross, 2000 + 1500);
});

test('daily wage counts present and half days; monthly pay can cut absent days', () => {
  const d = workerPay({ worker: { id: 'h1', kind: 'daily' }, amount: 500, days, machines, designs, period: '2026-12-1' });
  assert.equal(d.present, 1);
  assert.equal(d.half, 1);
  assert.equal(d.gross, 75000);
  const m = workerPay({ worker: { id: 's1', kind: 'monthly' }, amount: 15000, days, machines, designs, period: '2026-12-1', cutAbsent: true });
  assert.equal(m.base, 750000);
  assert.equal(m.absentCut, 50000);
  assert.equal(m.gross, 700000);
  const m2 = workerPay({ worker: { id: 's1', kind: 'monthly' }, amount: 15000, days, machines, designs, period: '2026-12-1', cutAbsent: false });
  assert.equal(m2.gross, 750000);
});

test('advance balance: given minus cut', () => {
  const adv = [{ workerId: 'w1', amount: 1000 }, { workerId: 'w1', amount: 500 }, { workerId: 'w1', amount: 999, deleted: true }, { workerId: 'w2', amount: 300 }];
  const pays = [{ workerId: 'w1', advanceCut: 60000 }];
  assert.equal(advanceBalance(adv, pays, 'w1'), 90000);
  assert.equal(advanceBalance(adv, pays, 'w2'), 30000);
});

test('production per machine leaves out incentive meters; machine month like the book', () => {
  const p = productionMonth(days, '2026-12', '2026-12-10', ['m1', 'm2', 'm3']);
  assert.equal(p.rows.length, 10);
  assert.deepEqual(p.rows[9].per, { m1: 10, m2: 0, m3: 4 });
  assert.equal(p.totals.m2, 12.5);
  assert.equal(p.grand, 44.5);
  const g = machineMonth(days, 'm1', '2026-12', '2026-12-10');
  assert.deepEqual(g.workers, ['w1', 'w2']);
  assert.equal(g.rows[8].total, 18);
  assert.deepEqual(g.totals, { w1: 20, w2: 8 });
});

test('new day is prefilled with the last workers per machine', () => {
  assert.deepEqual(lastAssignments(days, '2026-12-11'), { m1: ['w1'], m3: ['w1'] });
  assert.deepEqual(lastAssignments(days, '2026-12-01'), {});
});

test('day changes for the history', () => {
  const names = { m1: 'M1', w1: 'Shanker', w2: 'Gautam' };
  const before = { meters: { m1: { w1: 12 } } };
  const after = { meters: { m1: { w1: 13, w2: 7 } }, attendance: { w2: 'P' } };
  assert.deepEqual(dayChanges(before, after, names), ['M1 · Shanker 12 → 13', 'M1 · Gautam – → 7', 'attendance · Gautam – → P']);
  assert.deepEqual(dayChanges(after, after, names), []);
});

test('job card days and totals', () => {
  const names = { m1: 'M1', m2: 'M2', m3: 'M3' };
  assert.deepEqual(cardDay(days['2026-12-09'], 'w1', names), { m: [{ n: 'M1', v: 10 }, { n: 'M2', v: 12.5 }], att: null });
  assert.equal(cardDay(days['2026-12-10'], 'w2', names), null); // incentive meters are not on the job card
  assert.equal(cardDay(days['2026-12-16'], 'w2', names), null);
  const card = buildCardDays(days, 'w1', names);
  assert.deepEqual(Object.keys(card).sort(), ['2026-12-09', '2026-12-10', '2026-12-16']);
  assert.deepEqual(cardTotals(card, '2026-12-01', '2026-12-15'), { meters: 36.5, inc: 0, present: 0, half: 0, absent: 0 });
});

test('PINs: card ids come from the PIN; new PINs are unique', async () => {
  const a = await cardIds('4821');
  const b = await cardIds('4821');
  assert.equal(a.cardId, b.cardId);
  assert.equal(a.cardId.length, 64);
  assert.notEqual(a.cardId, a.payId);
  const used = [];
  for (let i = 0; i < 50; i++) used.push(newPin(used));
  assert.equal(new Set(used).size, 50);
  assert.ok(used.every(validPin));
  assert.ok(!validPin('12a4') && !validPin('123'));
});

test('salary actions: day sheet updates job cards; pay in cash goes into the cashbook', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  const today = todayIST();
  const col = {};
  for (const c of ['workers', 'workerPay', 'cards', 'cardPay', 'pays', 'advances', 'log']) s.watchCol([c], (st) => (col[c] = st.items));
  const book = {};
  backend.watchBook('jacquard', (st) => (book.j = st));

  const id = await s.saveWorker({ worker: { name: 'Shanker', kind: 'meter' }, pay: { amount: 0, pin: '4821' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  const w = col.workers.find((x) => x.id === id);
  const ids = await cardIds('4821');
  assert.equal(w.cardId, ids.cardId);
  assert.equal(col.workerPay[0].pin, '4821');

  const after = { meters: { m1: { [id]: 13 } } };
  await s.saveDay({ date: today, before: {}, after, workers: { [id]: w }, machineNames: { m1: 'M1' }, workerNames: { [id]: 'Shanker' }, by: 'Supervisor' });
  let card = col.cards.find((c) => c.id === ids.cardId);
  assert.deepEqual(card.days[today], { m: [{ n: 'M1', v: 13 }], att: null });
  await s.saveDay({ date: today, before: after, after: { meters: {} }, workers: { [id]: w }, machineNames: { m1: 'M1' }, workerNames: { [id]: 'Shanker' }, by: 'Supervisor' });
  card = col.cards.find((c) => c.id === ids.cardId);
  assert.equal(card.days[today], undefined); // removed from his card
  assert.equal(await s.saveDay({ date: today, before: { meters: {} }, after: { meters: {} }, workers: {}, machineNames: {}, workerNames: {}, by: 'x' }), false);

  await s.addAdvance({ worker: { id, name: 'Shanker' }, date: today, amount: 500, note: '', mode: 'cash' }, 'Gaurav');
  assert.equal(book.j.entries.find((e) => e.category === 'Advance (upad)').amount, 500);

  const calc = { meters: 100, incMeters: 0, meterPay: 250000, incPay: 0, base: 0, absentCut: 0, gross: 250000 };
  await s.payWorker({ period: today.slice(0, 7) + '-1', worker: { id, name: 'Shanker', kind: 'meter' }, payInfo: col.workerPay[0], calc, advanceCut: 50000, mode: 'cash', by: 'Gaurav' });
  const pay = col.pays[0];
  assert.equal(pay.net, 200000);
  const wages = book.j.entries.find((e) => e.category === 'Wages');
  assert.equal(wages.amount, 2000);
  assert.equal(pay.cashEntryId, wages.id);
  const cp = col.cardPay.find((c) => c.id === ids.payId);
  assert.equal(cp.periods[pay.period].gross, 250000);

  await s.undoPay(pay, col.workerPay[0], 'Gaurav');
  assert.equal(col.pays.length, 0);
  assert.equal(book.j.entries.find((e) => e.id === wages.id).deleted, true);
  assert.equal(col.cardPay.find((c) => c.id === ids.payId).periods[pay.period], undefined);

  // A new PIN moves the job card
  const old = col.workers.find((x) => x.id === id);
  await s.saveWorker({ worker: { ...old, name: 'Shanker' }, pay: { amount: 0, pin: '7310' }, old, oldPay: col.workerPay[0], by: 'Gaurav', days: { [today]: after }, machineNames: { m1: 'M1' }, pays: [] });
  const moved = await cardIds('7310');
  assert.ok(col.cards.some((c) => c.id === moved.cardId && c.days[today]));
  assert.ok(!col.cards.some((c) => c.id === ids.cardId));
  assert.ok(col.log.some((l) => describeSalaryLog(l).includes('paid Shanker')));
});

test('meters typed like the book: 18+6 counts 24 and keeps its parts', () => {
  assert.deepEqual(parseMeters('18+6'), { ok: true, value: '18+6', total: 24 });
  assert.deepEqual(parseMeters('18'), { ok: true, value: 18, total: 18 });
  assert.equal(parseMeters('18.50').value, 18.5);
  assert.equal(parseMeters('18+').value, 18); // a + left at the end is dropped
  assert.equal(parseMeters('21.5+4.25').total, 25.75);
  assert.equal(parseMeters('').value, null);
  assert.equal(parseMeters('0').value, null);
  assert.equal(parseMeters('18++6').ok, false);
  assert.equal(parseMeters('1.234').ok, false);
  assert.equal(meterValue('18+6'), 24);
  assert.equal(meterValue(22), 22);
  assert.equal(meterValue('abc'), 0);
  assert.equal(meterText(24), '24');
  assert.equal(meterText('18+6'), '18+6');
  assert.equal(meterText(undefined), '');
});

test('18+6 is paid, counted in production and shown on the job card as 24 meters', () => {
  const d = { '2026-12-01': { meters: { m1: { w1: '18+6', w2: 21 } } } };
  const r = workerPay({ worker: { id: 'w1', kind: 'meter' }, days: d, machines, designs, period: '2026-12-1' });
  assert.equal(r.meters, 24);
  assert.equal(r.gross, 6000); // 24 m × ₹2.50
  assert.equal(productionMonth(d, '2026-12', '2026-12-31', ['m1']).totals.m1, 45);
  assert.equal(machineMonth(d, 'm1', '2026-12', '2026-12-31').totals.w1, 24);
  assert.deepEqual(cardDay(d['2026-12-01'], 'w1', { m1: 'M1' }).m, [{ n: 'M1', v: 24 }]); // the card shows the total only
  assert.deepEqual(cardDay(d['2026-12-01'], 'w2', { m1: 'M1' }).m, [{ n: 'M1', v: 21 }]);
});

test('machine page columns: regular workers carried over first, then badli; incentive columns', () => {
  const d = {};
  for (const day of ['20', '21', '22', '23', '24']) d['2026-11-' + day] = { meters: { m5: { mitu: 18, aman: 20 } } };
  d['2026-11-25'] = { meters: { m5: { ravi: 12, aman: 19 } } }; // one day of badli last month
  d['2026-12-03'] = { meters: { m5: { mitu: '18+6', kishan: 22 } } }; // kishan covers for aman
  d['2026-12-08'] = { meters: {}, incentive: { mitu: { machineId: 'm5', meters: 10, reason: 'beam change' }, aman: { machineId: 'm6', meters: 8, reason: '' } } };
  const names = { mitu: 'Mitu', aman: 'Aman', ravi: 'Ravi', kishan: 'Kishan' };
  const cols = sheetColumns(d, 'm5', '2026-12', names);
  assert.deepEqual(cols.workers, ['aman', 'mitu', 'kishan']); // same first day: by name; ravi not carried over
  assert.deepEqual(cols.incentive, [{ id: 'mitu', reason: 'beam change' }]);
  // With only a little history, whoever ran it last is carried over
  assert.deepEqual(sheetColumns({ '2026-11-30': { meters: { m5: { ravi: 12 } } } }, 'm5', '2026-12').workers, ['ravi']);
  assert.deepEqual(sheetColumns({}, 'm5', '2026-12').workers, []);

  const t = sheetTotals({ ...d, '2026-12-16': { meters: { m5: { mitu: '15+9' } } } }, 'm5', '2026-12');
  assert.deepEqual(t.h1, { mitu: 24, kishan: 22 });
  assert.deepEqual(t.h2, { mitu: 24 });
  assert.deepEqual(t.inc1, { mitu: 10 });
});

test('staff attendance totals and the design column', () => {
  const d = {
    '2026-12-01': { attendance: { s1: 'P', s2: 'A' } },
    '2026-12-02': { attendance: { s1: 'H', s2: 'P' } },
    '2026-12-16': { attendance: { s1: 'P' } },
  };
  const t = attendanceTotals(d, '2026-12');
  assert.deepEqual(t.h1.s1, { P: 1, H: 1, A: 0 });
  assert.deepEqual(t.h2.s1, { P: 1, H: 0, A: 0 });
  assert.equal(presentText(t.h1.s1), '1½');
  assert.equal(presentText({ P: 3, H: 2 }), '4');
  assert.equal(presentText({ H: 1 }), '½');
  assert.equal(presentText({}), '');

  const m = { designs: [{ from: '2026-11-20', designId: 'd1' }, { from: '2026-12-11', designId: 'd2' }] };
  assert.deepEqual(designMarks(m, '2026-12'), { '2026-12-01': { designId: 'd1', set: false }, '2026-12-11': { designId: 'd2', set: true } });
  assert.deepEqual(designMarks({ designs: [] }, '2026-12'), { '2026-12-01': { designId: null, set: false } });
});

test('sheet boxes: only the changed box is written, job cards follow, emptying a box removes it', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  const col = {};
  for (const c of ['workers', 'cards', 'days', 'log']) s.watchCol([c], (st) => (col[c] = st.items));
  const id1 = await s.saveWorker({ worker: { name: 'Mitu', kind: 'meter' }, pay: { amount: 0, pin: '5521' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  const id2 = await s.saveWorker({ worker: { name: 'Aman', kind: 'meter' }, pay: { amount: 0, pin: '6632' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  const workers = {};
  for (const w of col.workers) workers[w.id] = w;
  const env = { workers, machineNames: { m5: 'M5' }, workerNames: { [id1]: 'Mitu', [id2]: 'Aman' }, by: 'Supervisor' };
  const day = () => col.days.find((x) => x.id === '2026-12-01');
  const card = (pin) => cardIds(pin).then((ids) => col.cards.find((c) => c.id === ids.cardId));

  const a = cellChange(null, { kind: 'm', machineId: 'm5', workerId: id1 }, '18+6');
  assert.equal(await s.saveCells({ ...env, items: [{ date: '2026-12-01', before: null, ...a }] }), 1);
  assert.equal(day().meters.m5[id1], '18+6');
  assert.deepEqual((await card('5521')).days['2026-12-01'].m, [{ n: 'M5', v: 24 }]);

  // A second phone fills Aman's box from an older copy of the day: Mitu's box stays.
  const b = cellChange(null, { kind: 'm', machineId: 'm5', workerId: id2 }, 21);
  await s.saveCells({ ...env, items: [{ date: '2026-12-01', before: null, ...b }] });
  assert.deepEqual(day().meters.m5, { [id1]: '18+6', [id2]: 21 });

  // Incentive and attendance boxes
  const c = cellChange(day(), { kind: 'inc', machineId: 'm5', workerId: id2, reason: ' beam change ' }, 6);
  assert.deepEqual(c.patch, { incentive: { [id2]: { machineId: 'm5', meters: 6, reason: 'beam change' } } });
  await s.saveCells({ ...env, items: [{ date: '2026-12-01', before: day(), ...c }] });
  assert.deepEqual((await card('6632')).days['2026-12-01'], { m: [{ n: 'M5', v: 21 }], att: null }); // no incentive on the card
  const att = cellChange(day(), { kind: 'att', workerId: 'h1' }, 'P');
  assert.deepEqual(att.after.attendance, { h1: 'P' });

  // Same value again: nothing to save
  const same = cellChange(day(), { kind: 'm', machineId: 'm5', workerId: id1 }, '18+6');
  assert.equal(await s.saveCells({ ...env, items: [{ date: '2026-12-01', before: day(), ...same }] }), 0);

  // Emptying Mitu's box takes it off the day and off his job card
  const e = cellChange(day(), { kind: 'm', machineId: 'm5', workerId: id1 }, null);
  await s.saveCells({ ...env, items: [{ date: '2026-12-01', before: day(), ...e }] });
  assert.deepEqual(day().meters.m5, { [id2]: 21 });
  assert.equal((await card('5521')).days['2026-12-01'], undefined);
  assert.ok(col.log.some((l) => describeSalaryLog(l).includes('M5 · Mitu 18+6 → –')));
});

test('design names for the supervisor and removing a design change', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  let cfg = null;
  s.watchDoc([], (st) => (cfg = st.data));
  const col = {};
  for (const c of ['designs', 'machines', 'log']) s.watchCol([c], (st) => (col[c] = st.items));
  await s.saveDesign({ name: 'Butta', rate: 2.5 }, 'Gaurav', true);
  const did = col.designs[0].id;
  assert.deepEqual(cfg.designNames[did], { name: 'Butta', active: true });
  await s.syncDesignNames([{ id: 'old', name: 'Pallu', active: false }]);
  assert.deepEqual(cfg.designNames.old, { name: 'Pallu', active: false });
  assert.ok(cfg.designNames[did]); // merge keeps the others

  await s.saveMachine({ name: 'M5', designs: [{ from: '2026-12-01', designId: did }, { from: '2026-12-11', designId: 'old' }] }, 'Gaurav', true);
  const m = col.machines[0];
  await s.removeMachineDesign(m, '2026-12-11', 'Supervisor');
  assert.deepEqual(col.machines[0].designs, [{ from: '2026-12-01', designId: did }]);
  assert.ok(col.log.some((l) => describeSalaryLog(l) === 'Supervisor removed the design change on M5 from 2026-12-11'));
});

test('iPhones and Macs (Safari engine) use long polling for Firebase; other browsers do not', async () => {
  const { needsLongPolling } = await import('../src/store/backend-firebase.js');
  assert.equal(needsLongPolling({ vendor: 'Apple Computer, Inc.' }), true); // Safari, and Chrome on iPhone
  assert.equal(needsLongPolling({ vendor: 'Google Inc.' }), false); // Chrome on Android or a computer
  assert.equal(needsLongPolling({ vendor: '' }), false); // Firefox
  assert.equal(needsLongPolling(null), false);
});

test('trial backend can act slow or refuse, for the browser tests', async () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  try {
    const backend = createLocalBackend();
    backend._reset();
    store.set('cashbook-test-delay', '30');
    const t0 = Date.now();
    await backend.commit([{ path: ['salary', 'jacquard', 'days', '2026-12-01'], mode: 'merge', data: { meters: { m1: { w1: 5 } } } }]);
    assert.ok(Date.now() - t0 >= 25);
    store.set('cashbook-test-fail', '1');
    await assert.rejects(backend.commit([{ path: ['salary', 'jacquard', 'days', '2026-12-02'], mode: 'merge', data: {} }]), /permission/);
  } finally {
    delete globalThis.localStorage;
  }
});

test('Firebase refuses a list inside a list: the old job card shape fails, the new one passes', () => {
  const at = ['salary', 'jacquard', 'cards', 'x'.repeat(64)];
  assert.throws(() => checkWrites([{ path: at, mode: 'merge', data: { days: { '2026-12-07': { m: [['M1', 24, '18+6']], inc: null, att: null } } } }]), /Nested arrays/);
  const day = { meters: { m1: { w1: '18+6' } }, incentive: { w1: { machineId: 'm2', meters: 6, reason: 'beam' } }, attendance: {} };
  checkWrites([{ path: at, mode: 'merge', data: { days: { '2026-12-07': cardDay(day, 'w1', { m1: 'M1', m2: 'M2' }) } } }]);
  // and the trial backend refuses it too, so the browser tests catch it
  const local = createLocalBackend();
  local._reset();
  return assert.rejects(local.commit([{ path: at, mode: 'set', data: { m: [['M1', 1]] } }]), /Nested arrays/);
});

test('job card grid: dates down, machines across, production totals only', () => {
  const cardDays = {
    '2026-12-01': { m: [{ n: 'M1', v: 24 }, { n: 'M2', v: 20 }], att: null },
    '2026-12-02': { m: [{ n: 'M2', v: 21 }, { n: 'M10', v: 19 }], att: null },
    // saved in the earlier shape: the 18+6 parts and the incentive are left off the grid
    '2026-12-03': { m: [['M1', 18, '12+6']], inc: ['M5', 6, 'beam change'], att: null },
    '2026-12-20': { m: [{ n: 'M1', v: 30 }], att: null },
  };
  const g = cardGrid(cardDays, '2026-12-01', '2026-12-15', '2026-12-04');
  assert.deepEqual(g.machines, ['M1', 'M2', 'M10']);
  assert.deepEqual(g.rows.map((r) => r.date), ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']); // up to today
  assert.deepEqual(g.rows[0], { date: '2026-12-01', per: { M1: 24, M2: 20 }, total: 44, att: null });
  assert.deepEqual(g.rows[2].per, { M1: 18 });
  assert.deepEqual(g.totals, { M1: 42, M2: 41, M10: 19 });
  assert.equal(g.grand, 102);
  const staff = cardGrid({ '2026-12-02': { m: [], att: 'A' } }, '2026-12-01', '2026-12-15', '2026-12-02');
  assert.deepEqual(staff.rows.map((r) => r.att), [null, 'A']);
});

test('office master PIN: 6 digits, its own place, a list of every card', async () => {
  assert.equal(validMasterPin('482915'), true);
  assert.equal(validMasterPin('123456'), false);
  assert.equal(validMasterPin('4829'), false);
  assert.ok(validMasterPin(newMasterPin()));
  const id = await masterId('482915');
  assert.equal(id.length, 64);
  assert.notEqual(id, (await cardIds('4829')).cardId);
  const workers = [
    { id: 'b', name: 'Ravi', kind: 'meter', cardId: 'c-b' },
    { id: 'a', name: 'Aman', kind: 'monthly', cardId: 'c-a', active: false },
    { id: 'x', name: 'No PIN yet', kind: 'meter' },
  ];
  assert.deepEqual(cardIndex(workers, { a: { payId: 'p-a' }, b: { payId: 'p-b' }, _master: { pin: '482915' } }), [
    { name: 'Aman', kind: 'monthly', active: false, cardId: 'c-a', payId: 'p-a' },
    { name: 'Ravi', kind: 'meter', active: true, cardId: 'c-b', payId: 'p-b' },
  ]);
});

test('master PIN in the store: set, change, new workers join the list, remove', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  const col = {};
  for (const c of ['workers', 'workerPay', 'cards', 'log']) s.watchCol([c], (st) => (col[c] = st.items));
  const pinsOf = () => {
    const o = {};
    for (const p of col.workerPay) o[p.id] = p;
    return o;
  };
  await s.saveWorker({ worker: { name: 'Mitu', kind: 'meter' }, pay: { amount: 0, pin: '5521' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  const id1 = await s.setMasterPin({ pin: '482915', old: null, index: cardIndex(col.workers, pinsOf()) }, 'Gaurav');
  const master = pinsOf()._master;
  assert.deepEqual({ pin: master.pin, listId: master.listId }, { pin: '482915', listId: id1 });
  let list = col.cards.find((c) => c.id === id1);
  assert.deepEqual(list.workers.map((w) => w.name), ['Mitu']);
  assert.equal(list.office, true);

  // A new worker joins the office list
  await s.saveWorker({
    worker: { name: 'Aman', kind: 'meter' }, pay: { amount: 0, pin: '6632' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [],
    office: { id: master.listId, others: cardIndex(col.workers, pinsOf()) },
  });
  list = col.cards.find((c) => c.id === id1);
  assert.deepEqual(list.workers.map((w) => w.name), ['Aman', 'Mitu']);
  const aman = list.workers.find((w) => w.name === 'Aman');
  assert.equal(aman.cardId, (await cardIds('6632')).cardId);
  assert.equal(aman.payId, (await cardIds('6632')).payId);

  // A new master PIN moves the list; the old one is gone
  const id2 = await s.setMasterPin({ pin: '730264', old: pinsOf()._master, index: cardIndex(col.workers, pinsOf()) }, 'Gaurav');
  assert.ok(col.cards.some((c) => c.id === id2 && c.workers.length === 2));
  assert.ok(!col.cards.some((c) => c.id === id1));
  await s.removeMasterPin(pinsOf()._master, 'Gaurav');
  assert.ok(!col.cards.some((c) => c.id === id2));
  assert.equal(pinsOf()._master, undefined);
  const words = col.log.map(describeSalaryLog).join(' | ');
  assert.ok(words.includes('set the office master PIN') && words.includes('changed the office master PIN') && words.includes('removed the office master PIN'));
  assert.ok(!words.includes('482915') && !words.includes('730264')); // the PIN never goes into the history
});

test('office views: every card put together by machine, group and day', () => {
  const cards = {
    cMitu: { name: 'Mitu', days: { '2026-12-01': { m: [{ n: 'M1', v: 24 }, { n: 'M2', v: 20 }], att: null }, '2026-12-02': { m: [{ n: 'M1', v: 18 }], att: null } } },
    cAman: { name: 'Aman', days: { '2026-12-01': { m: [{ n: 'M1', v: 21 }], att: null }, '2026-12-16': { m: [{ n: 'M3', v: 30 }], att: null } } },
    cOld: { name: 'Ravi', days: { '2026-12-02': { m: [['M2', 15, '10+5']], inc: ['M9', 6, 'beam'], att: null } } }, // older shape
    cStaff: { name: 'Suresh', days: { '2026-12-01': { m: [], att: 'P' } } },
  };
  const od = officeDays(cards);
  assert.deepEqual(od['2026-12-01'], { M1: { cMitu: 24, cAman: 21 }, M2: { cMitu: 20 } });
  assert.deepEqual(od['2026-12-02'], { M1: { cMitu: 18 }, M2: { cOld: 15 } }); // no incentive (M9)
  const groups = [{ name: 'Line 1', machines: ['M1', 'M2', 'M4'] }];
  assert.deepEqual(officeMachines(od, groups), ['M1', 'M2', 'M3', 'M4']);

  const names = { cMitu: 'Mitu', cAman: 'Aman', cOld: 'Ravi' };
  const mg = machineGrid(od, 'M1', '2026-12-01', '2026-12-15', '2026-12-03', names);
  assert.deepEqual(mg.cols, ['cAman', 'cMitu']); // by name
  assert.deepEqual(mg.rows.map((r) => r.total), [45, 18, 0]);
  assert.deepEqual(mg.totals, { cMitu: 42, cAman: 21 });
  assert.equal(mg.grand, 63);

  const gg = groupGrid(od, groups[0].machines, '2026-12-01', '2026-12-15', '2026-12-03');
  assert.deepEqual(gg.cols, ['M1', 'M2', 'M4']);
  assert.deepEqual(gg.rows[0], { date: '2026-12-01', per: { M1: 45, M2: 20 }, total: 65 });
  assert.deepEqual(gg.totals, { M1: 63, M2: 35 });
  assert.equal(gg.grand, 98);

  // Every group side by side: a machine in two groups counts once in the day's total
  const two = [{ name: 'A', machines: ['M1', 'M2'] }, { name: 'B', machines: ['M2', 'M3'] }, { name: '' }];
  const ag = groupsGrid(od, two, '2026-12-01', '2026-12-15', '2026-12-03');
  assert.deepEqual(ag.cols, ['A', 'B']);
  assert.deepEqual(ag.rows[0], { date: '2026-12-01', per: { A: 65, B: 20 }, total: 65 });
  assert.deepEqual(ag.rows[2], { date: '2026-12-03', per: {}, total: 0 });
  assert.deepEqual(ag.totals, { A: 98, B: 35 });
  assert.equal(ag.grand, 98);
  assert.equal(groupsGrid(od, [], '2026-12-01', '2026-12-15', '2026-12-03').grand, 0);

  const month = officeRange('2026-12');
  const dt = dailyTotals(od, month.from, month.to, '2026-12-20');
  assert.equal(dt.rows.length, 20);
  assert.deepEqual(dt.rows.slice(0, 2).map((r) => r.total), [65, 33]);
  assert.equal(dt.rows[15].total, 30);
  assert.equal(dt.grand, 128);
  assert.equal(dt.max, 65);
  assert.equal(dt.worked, 3);
  assert.equal(dt.average, 42.67);

  assert.deepEqual(officeRange('2026-12-2'), { from: '2026-12-16', to: '2026-12-31', halves: ['2026-12-2'] });
  assert.deepEqual(month.halves, ['2026-12-1', '2026-12-2']);
  assert.equal(shiftOffice('2026-12', 1), '2027-01');
  assert.equal(shiftOffice('2026-12-1', -1), '2026-11-2');
  assert.equal(officeLabel('2026-12'), 'Dec 2026');
  assert.equal(officeLabel('2026-12-2', true), '16–31 Dec');

  const machinesById = { a: { name: 'M2' }, b: { name: 'M10' }, c: { name: 'M1' } };
  assert.deepEqual(officeGroups([{ id: 'g1', name: 'Line 1', machineIds: ['b', 'a', 'c', 'gone'] }, { id: 'g2', name: '' }], machinesById), [
    { name: 'Line 1', machines: ['M1', 'M2', 'M10'] },
  ]);
});

test('machine groups: saved in the settings, copied by name to the office list, kept when workers change', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  let cfg = null;
  s.watchDoc([], (st) => (cfg = st.data));
  const col = {};
  for (const c of ['workers', 'workerPay', 'machines', 'cards', 'log']) s.watchCol([c], (st) => (col[c] = st.items));
  const byIdOf = (items) => Object.fromEntries(items.map((x) => [x.id, x]));
  await s.saveMachine({ name: 'M1', designs: [] }, 'Gaurav', true);
  await s.saveMachine({ name: 'M2', designs: [] }, 'Gaurav', true);
  const [m1, m2] = [...col.machines].sort((a, b) => a.name.localeCompare(b.name));
  const groups = [{ id: 'g1', name: 'Line 1', machineIds: [m2.id, m1.id] }];
  await s.saveMachineGroups(groups, 'Gaurav', 'added machine group Line 1 (M1, M2)');
  assert.deepEqual(cfg.machineGroups, groups);
  assert.ok(col.log.some((l) => describeSalaryLog(l) === 'Gaurav added machine group Line 1 (M1, M2)'));

  await s.saveWorker({ worker: { name: 'Mitu', kind: 'meter' }, pay: { amount: 0, pin: '5521' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  const og = officeGroups(cfg.machineGroups, byIdOf(col.machines));
  const listId = await s.setMasterPin({ pin: '482915', old: null, index: cardIndex(col.workers, byIdOf(col.workerPay)), groups: og }, 'Gaurav');
  const list = () => col.cards.find((c) => c.id === listId);
  assert.deepEqual(list().groups, [{ name: 'Line 1', machines: ['M1', 'M2'] }]);
  const master = () => byIdOf(col.workerPay)._master;
  assert.equal(master().groupsSig, JSON.stringify(og));

  // A worker saved later keeps the groups in the office list
  await s.saveWorker({
    worker: { name: 'Aman', kind: 'meter' }, pay: { amount: 0, pin: '6632' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [],
    office: { id: listId, others: cardIndex(col.workers, byIdOf(col.workerPay)) },
  });
  assert.deepEqual(list().workers.map((w) => w.name), ['Aman', 'Mitu']);
  assert.deepEqual(list().groups, [{ name: 'Line 1', machines: ['M1', 'M2'] }]);

  // Renaming a group: the owner's app copies the new names across
  const renamed = officeGroups([{ id: 'g1', name: 'Front line', machineIds: [m1.id] }], byIdOf(col.machines));
  await s.syncOfficeGroups(master(), renamed);
  assert.deepEqual(list().groups, [{ name: 'Front line', machines: ['M1'] }]);
  assert.equal(master().groupsSig, JSON.stringify(renamed));
  assert.equal(master().pin, '482915'); // the PIN stays
});

test('pay details as a table: by date, then machine (2 before 10), incentive after; totals', () => {
  const names = { m6: '6', m5: '5', m10: '10', m2: '2' };
  const lines = [
    { date: '2026-11-03', machineId: 'm6', meters: 21, rate: 19, pay: 39900 },
    { date: '2026-11-02', machineId: 'm6', meters: 20, rate: 19, pay: 38000 },
    { date: '2026-11-02', machineId: 'm10', meters: 16.5, rate: 19, pay: 31350 },
    { date: '2026-11-02', machineId: 'm5', meters: 4, rate: 19, pay: 7600, incentive: true },
    { date: '2026-11-02', machineId: 'm5', meters: 16, rate: 19, pay: 30400 },
    { date: '2026-11-02', machineId: 'm2', meters: 22, rate: 19, pay: 41800 },
    { date: '2026-11-02', machineId: 'gone', meters: 1, rate: 19, pay: 1900 },
  ];
  const t = payRows(lines, names);
  assert.deepEqual(t.rows.map((r) => r.date.slice(8) + ' ' + r.machine + (r.incentive ? ' inc' : '')), ['02 2', '02 5', '02 5 inc', '02 6', '02 10', '02 ?', '03 6']);
  assert.equal(t.meters, 100.5);
  assert.equal(t.pay, 190950);
  assert.deepEqual(payRows([], names), { rows: [], meters: 0, pay: 0 });
  const b = beamPayRows([
    { id: 'x', date: '2026-11-05', machineName: 'M10', slot: 1, ends: 7600, charge: 120000 },
    { id: 'y', date: '2026-11-05', machineName: 'M2', slot: 2, ends: 1200, charge: null },
    { id: 'z', date: '2026-11-03', machineName: 'M9', slot: 1, ends: 7600, charge: 120000 },
  ]);
  assert.deepEqual(b.rows.map((r) => r.id), ['z', 'y', 'x']);
  assert.deepEqual([b.charge, b.unknown], [240000, 1]);
});

test('office home: a running month against the same days of the month before', () => {
  // od: { [date]: { [machine]: { [cardId]: meters } } }
  const od = {
    '2026-11-02': { M1: { a: 50 } },
    '2026-11-10': { M1: { a: 50 } },
    '2026-11-20': { M1: { a: 300 } }, // after the 13th: not compared while December runs
    '2026-12-03': { M1: { a: 60 }, M2: { b: 60 } },
  };
  // Meters come days late: on the 13th the newest day typed is the 3rd, so December runs to the 3rd
  // and is compared with 1–3 Nov (the days after it are not drawn, or compared, as nothing woven).
  const c = monthCompare(od, '2026-12', '2026-12-13');
  assert.equal(c.days, 31);
  assert.equal(c.rows.length, 3);
  assert.equal(c.upTo, '2026-12-03');
  assert.equal(c.total, 120);
  assert.equal(c.prevTotal, 50);
  assert.equal(c.prevTo, '2026-11-03');
  assert.equal(c.pct, 140);
  assert.equal(c.prevRows.length, 30);
  // Typed up to the 13th: 1–13 Dec against 1–13 Nov.
  const c13 = monthCompare({ ...od, '2026-12-13': { M1: { a: 0.5 } } }, '2026-12', '2026-12-13');
  assert.equal(c13.rows.length, 13);
  assert.equal(c13.prevTotal, 100);
  assert.equal(c13.prevTo, '2026-11-13');
  // Nothing typed yet this month: nothing to compare.
  assert.equal(monthCompare({ '2026-11-02': { M1: { a: 50 } } }, '2026-12', '2026-12-13').pct, null);
  // A past month: whole month against the whole month before.
  const n = monthCompare(od, '2026-11', '2026-12-13');
  assert.equal(n.total, 400);
  assert.equal(n.rows.length, 30);
  assert.equal(n.prevTotal, 0);
  assert.equal(n.pct, null);
  // 31 March against a 28-day February.
  const m = monthCompare({ '2027-03-31': { M1: { a: 10 } } }, '2027-03', '2027-03-31');
  assert.equal(m.prevTo, '2027-02-28');
});

test('safe job cards: a secret in the addresses; every card, pay, fault, task and list moves; notes stay at the old ones', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  const col = {};
  for (const c of ['workers', 'workerPay', 'cards', 'cardPay', 'log']) s.watchCol([c], (st) => (col[c] = st.items));
  const pinsOf = () => Object.fromEntries(col.workerPay.map((p) => [p.id, p]));
  const day = { '2026-12-10': { meters: { m1: { w1: 12 } }, attendance: {} } };
  await s.saveWorker({ worker: { id: 'w1', name: 'Mitu', kind: 'meter' }, pay: { amount: 0, pin: '5521' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  await s.saveWorker({ worker: { id: 'w2', name: 'Aman', kind: 'meter' }, pay: { amount: 0, pin: '6632' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  await s.saveWorker({ worker: { id: 'w3', name: 'Left', kind: 'meter', active: false }, pay: { amount: 0, pin: '7743' }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  await s.saveWorker({ worker: { id: 'w4', name: 'No PIN', kind: 'monthly' }, pay: { amount: 9000, pin: '' }, parts: { staff: true, pay: false }, by: 'Gaurav', days: {}, machineNames: {}, pays: [] });
  const old = { w1: await cardIds('5521'), w2: await cardIds('6632'), w3: await cardIds('7743') };
  // What the job card and the script keep at addresses worked out from the card: faults and tasks.
  await backend.commit([
    { path: ['salary', 'jacquard', 'cards', old.w1.cardId], mode: 'merge', data: { days: { '2026-12-10': { m: [{ n: 'M1', v: 12 }] } } } },
    { path: ['salary', 'jacquard', 'cardPay', old.w1.payId], mode: 'merge', data: { periods: { '2026-12-1': { gross: 420000 } } } },
    { path: ['salary', 'jacquard', 'cards', await faultsId(old.w1.cardId)], mode: 'set', data: { faultsDoc: true, mine: [{ id: 'f1' }] } },
    { path: ['salary', 'jacquard', 'cards', await tasksId(old.w2.cardId)], mode: 'set', data: { tasksDoc: true, tasks: [{ id: 't1', text: 'Oil the loom' }] } },
  ]);
  const listId = await s.setMasterPin({ pin: '482915', old: null, index: cardIndex(col.workers, pinsOf()), groups: [{ name: 'Line 1', machines: ['M1'] }] }, 'Gaurav');
  await s.saveViewers({ viewers: { w2: 'look' }, old: null, workerList: col.workers, workerPay: pinsOf() }, 'Gaurav');
  const oldViewer = await viewerId('6632');
  assert.ok(col.cards.some((c) => c.id === oldViewer));
  assert.equal(pinSecret(pinsOf()), '');
  const before = await pinAnswer(col.workerPay, { pin: '5521' });
  assert.deepEqual([before.cardId, before.safe], [old.w1.cardId, false]);

  const r = await s.makeCardsSafe({ workerList: col.workers, workerPay: pinsOf(), by: 'Gaurav' });
  assert.equal(r.cards, 3);
  const pays = pinsOf();
  const secret = pinSecret(pays);
  assert.match(secret, /^[0-9a-f]{64}$/);
  assert.deepEqual(pays._secret.notes.sort(), [old.w1.cardId, old.w2.cardId, old.w3.cardId].sort());
  const now = { w1: await cardIds('5521', secret), w2: await cardIds('6632', secret), w3: await cardIds('7743', secret) };
  for (const id of ['w1', 'w2', 'w3']) {
    assert.notEqual(now[id].cardId, old[id].cardId);
    assert.equal(col.workers.find((w) => w.id === id).cardId, now[id].cardId);
    assert.equal(pays[id].payId, now[id].payId);
    assert.equal(pays[id].pin, (id === 'w1' ? '5521' : id === 'w2' ? '6632' : '7743')); // PINs stay
  }
  const card = (id) => col.cards.find((c) => c.id === id);
  // The card moved with what it held; the old address only says to open the app again.
  assert.deepEqual(card(now.w1.cardId).days, { '2026-12-10': { m: [{ n: 'M1', v: 12 }] } });
  assert.equal(card(now.w1.cardId).name, 'Mitu');
  const note = card(old.w1.cardId);
  assert.deepEqual([note.moved, note.days, note.kind], [true, {}, '']);
  assert.match(note.name, /open it again/);
  assert.ok(!('periods' in note));
  // Pay cards moved; nothing is left at the old pay address.
  assert.equal(col.cardPay.find((c) => c.id === now.w1.payId).periods['2026-12-1'].gross, 420000);
  assert.ok(!col.cardPay.some((c) => c.id === old.w1.payId));
  // Saree faults and tasks follow the card.
  assert.deepEqual(card(await faultsId(now.w1.cardId)).mine, [{ id: 'f1' }]);
  assert.ok(!card(await faultsId(old.w1.cardId)));
  assert.equal(card(await tasksId(now.w2.cardId)).tasks[0].text, 'Oil the loom');
  assert.ok(!card(await tasksId(old.w2.cardId)));
  // The office list moved, with the new addresses and its groups.
  assert.ok(!card(listId));
  const newList = card(pays._master.listId);
  assert.equal(pays._master.listId, await masterId('482915', secret));
  assert.deepEqual(newList.groups, [{ name: 'Line 1', machines: ['M1'] }]);
  assert.deepEqual(newList.workers.map((w) => [w.name, w.cardId, w.payId]), [['Aman', now.w2.cardId, now.w2.payId], ['Left', now.w3.cardId, now.w3.payId], ['Mitu', now.w1.cardId, now.w1.payId]]);
  // Who may open other cards: the list moved too, and the app's check finds it up to date.
  const newViewer = await viewerId('6632', secret);
  assert.ok(!card(oldViewer));
  assert.deepEqual(card(newViewer).workers.map((w) => w.cardId), [now.w1.cardId]);
  assert.deepEqual(pays._viewers.ids, [newViewer]);
  assert.equal((await viewerDocs(pays._viewers.list, col.workers, pays)).sig, pays._viewers.sig);
  // What the script now answers (the trial copy answers the same).
  const after = await pinAnswer(col.workerPay, { pin: '5521' });
  assert.deepEqual([after.cardId, after.payId, after.viewerId, after.safe], [now.w1.cardId, now.w1.payId, await viewerId('5521', secret), true]);
  assert.equal((await pinAnswer(col.workerPay, { master: '482915' })).officeId, pays._master.listId);
  assert.equal(await pinAnswer(col.workerPay, { pin: '9999' }), null);
  assert.equal(await pinAnswer(col.workerPay, { master: '5521' }), null);
  assert.ok(idsOk(after) && !idsOk({ cardId: after.cardId }) && idsOk({ officeId: after.cardId }, true));
  // Once is enough.
  await assert.rejects(s.makeCardsSafe({ workerList: col.workers, workerPay: pays, by: 'Gaurav' }), /already-safe/);
  // A PIN changed later moves the card to an address with the secret.
  await s.saveWorker({
    worker: { id: 'w1', name: 'Mitu', kind: 'meter' }, pay: { amount: 0, pin: '5599' }, old: col.workers.find((w) => w.id === 'w1'), oldPay: pays.w1,
    by: 'Gaurav', days: {}, machineNames: {}, pays: [], secret,
  });
  assert.equal(col.workers.find((w) => w.id === 'w1').cardId, (await cardIds('5599', secret)).cardId);
  // The history says it happened, without the secret.
  const words = col.log.map(describeSalaryLog).join(' | ');
  assert.ok(words.includes('made the job cards safe (3 job cards moved to new addresses)'));
  assert.ok(!JSON.stringify(col.log).includes(secret));
  // A week on, the notes go.
  await s.clearMovedNotes(pinsOf()._secret);
  assert.ok(!card(old.w1.cardId) && !card(old.w2.cardId));
  assert.deepEqual(pinsOf()._secret.notes, []);
  assert.equal(pinSecret(pinsOf()), secret);
});
