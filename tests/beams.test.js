import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  patternEnds, patternText, cleanPattern, cleanColours, machineBeams, currentBeams, metersOn, beamStatus, beamCharge,
  endsInUse, ratesFor, withRate, pasramiRates, withPasramiRate, pasramiCharge, chargeOf, passingPay, passingOn, openReports, monthPassings, publicMachines, checkPassing, beamRows,
  beamName, slotsText, hasBeams, machinesUsing, qualitiesFor, publicSlots,
  unpaidPasrami, pendingPasramiPays, pasramiSums, checkPasramiPay, pasramiPaysOn,
} from '../src/lib/beams.js';
import { workerPay, KINDS } from '../src/lib/salary.js';
import { pnlDay, machinesFor } from '../src/lib/pnl.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeBeamStore } from '../src/store/beamActions.js';
import { makeSalaryStore } from '../src/store/salaryActions.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

// Made-up beam qualities, machines and workers (never real business figures).
const KZ = { id: 'kz', name: 'Kota zari', type: 'gada', pattern: [{ yarn: '40 kota', ends: 1800 }, { yarn: 'Zari', ends: 3200 }, { yarn: '40 kota', ends: 2600 }], colours: ['Red', 'White', 'Blue'] };
const BD = { id: 'bd', name: 'Border', type: 'pattern', pattern: [{ yarn: '40 viscose', ends: 1200 }], colours: [] };
const Q = { kz: KZ, bd: BD };
const M3 = { id: 'm3', name: 'M3', active: true, beams: ['kz', 'bd'] };

test('patterns: ends, words, tidy lines and colours', () => {
  assert.equal(patternEnds(KZ.pattern), 7600);
  assert.equal(patternText(KZ.pattern), '40 kota – 1,800 · Zari – 3,200 · 40 kota – 2,600');
  assert.deepEqual(cleanPattern([{ yarn: ' Zari ', ends: '3200.4' }, { yarn: '', ends: '' }, { yarn: 'x', ends: '-5' }]), [{ yarn: 'Zari', ends: 3200 }, { yarn: 'x', ends: 0 }]);
  assert.deepEqual(cleanColours('red, white / Blue,red'), ['Red', 'White', 'Blue']);
  assert.deepEqual(machineBeams(M3, Q).map((s) => [s.slot, s.quality.name]), [[1, 'Kota zari'], [2, 'Border']]);
  assert.deepEqual(machineBeams({ id: 'm9' }, Q), []);
  // Gada beam is the first, Pattern beam the second; '' = none.
  assert.deepEqual(machineBeams(M3, Q).map((s) => s.name), ['Gada beam', 'Pattern beam']);
  const onlyPattern = { id: 'm5', name: 'M5', beams: ['', 'bd'] };
  assert.deepEqual(machineBeams(onlyPattern, Q).map((s) => [s.slot, s.type, s.name]), [[2, 'pattern', 'Pattern beam']]);
  assert.equal(hasBeams(onlyPattern), true);
  assert.equal(hasBeams({ beams: ['', ''] }), false);
  assert.equal(beamName(1), 'Gada beam');
  assert.equal(beamName(2), 'Pattern beam');
  assert.equal(slotsText([1, 2]), 'Gada beam & Pattern beam');
  assert.deepEqual(machinesUsing([M3, onlyPattern], 'bd').map((u) => [u.machine.name, u.name]), [['M3', 'Pattern beam'], ['M5', 'Pattern beam']]);
  assert.deepEqual(machinesUsing([M3], 'zz'), []);
  const untyped = { id: 'u1', name: 'Old', pattern: [] };
  const off = { id: 'o1', name: 'Gone', type: 'gada', active: false };
  assert.deepEqual(qualitiesFor([KZ, BD, untyped, off], 'gada').map((q) => q.id), ['kz', 'u1']);
  assert.deepEqual(qualitiesFor([KZ, BD, untyped, off], 'pattern', 'o1').map((q) => q.id), ['bd', 'u1', 'o1']);
  assert.deepEqual(publicSlots({ slots: [2] }), [2]);
  assert.deepEqual(publicSlots({ beams: 2 }), [1, 2]);
});

const beams = [
  { id: 'a', machineId: 'm3', slot: 1, ends: 7600, date: '2026-11-02', at: 1, passerId: 'w1', machineName: 'M3' },
  { id: 'b', machineId: 'm3', slot: 1, ends: 7600, date: '2026-12-02', at: 5, passerId: 'w1', machineName: 'M3' },
  { id: 'c', machineId: 'm3', slot: 2, ends: 1200, date: '2026-12-02', at: 6, passerId: 'w1', machineName: 'M3', finished: { date: '2026-12-05' } },
  { id: 'd', machineId: 'm4', slot: 1, ends: 9000, date: '2026-12-03', at: 7, passerId: 'w2', machineName: 'M4' },
];
const days = {
  '2026-12-01': { meters: { m3: { w9: 10 } } },
  '2026-12-02': { meters: { m3: { w9: 12, w8: '18+6' } } },
  '2026-12-05': { meters: { m3: { w9: 20 } } },
  '2026-12-07': { meters: { m3: { w9: 30 }, m4: { w9: 5 } } },
};

test('the beam on each slot now, meters woven since, finished', () => {
  const cur = currentBeams(beams, 'm3');
  assert.equal(cur[1].id, 'b');
  assert.equal(cur[2].id, 'c');
  assert.equal(metersOn(days, 'm3', '2026-12-02', '2026-12-07'), 86);
  assert.deepEqual(beamStatus(cur[1], days, '2026-12-09'), { state: 'running', meters: 86 });
  assert.deepEqual(beamStatus(cur[2], days, '2026-12-09'), { state: 'finished', on: '2026-12-05', meters: 56 });
  assert.deepEqual(beamStatus(null, days, '2026-12-09'), { state: 'none' });
});

test('passing charges by ends and date, the monthly pay and the P&L day', () => {
  let rates = withRate([], 7600, '2026-11-01', 1000);
  rates = withRate(rates, 7600, '2026-12-01', 1200);
  rates = withRate(rates, 7600, '2026-12-01', 1250); // same date: replaced
  rates = withRate(rates, 1200, '2026-01-01', 300);
  assert.equal(ratesFor(rates, 7600).length, 2);
  assert.equal(beamCharge(rates, 7600, '2026-11-20'), 100000);
  assert.equal(beamCharge(rates, 7600, '2026-12-02'), 125000);
  assert.equal(beamCharge(rates, 7600, '2026-10-31'), null);
  assert.equal(beamCharge(rates, 9000, '2026-12-03'), null);

  const pay = passingPay(beams, rates, 'w1', '2026-12');
  assert.equal(pay.count, 2);
  assert.equal(pay.amount, 125000 + 30000);
  assert.equal(pay.missing.length, 0);
  const p2 = passingPay(beams, rates, 'w2', '2026-12');
  assert.equal(p2.count, 1);
  assert.equal(p2.amount, 0);
  assert.equal(p2.missing[0].id, 'd');

  const on = passingOn(beams, rates, '2026-12-02');
  assert.equal(on.items.length, 2);
  assert.equal(passingOn(beams, rates, '2026-12-03').missing.length, 1);

  // The passing worker is paid once a month, with the second half.
  assert.equal(KINDS.beam, 'Per beam (pessing)');
  const w = { id: 'w1', kind: 'beam', name: 'Suresh Patel' };
  const first = workerPay({ worker: w, days, machines: {}, designs: {}, period: '2026-12-1', beamPay: null });
  assert.equal(first.gross, 0);
  assert.equal(first.monthly, true);
  const second = workerPay({ worker: w, days, machines: {}, designs: {}, period: '2026-12-2', beamPay: pay });
  assert.equal(second.gross, 155000);
  assert.equal(second.beams, 2);

  // The P&L counts the charge on the passing date, and on that loom.
  const input = { startDate: '2026-12-01', today: '2026-12-09', days, machines: { m3: M3, m4: { id: 'm4', name: 'M4', beams: ['x'] } }, designs: {}, workers: [], workerPay: {}, beams, beamRates: rates };
  const d = pnlDay(input, '2026-12-02');
  const g = d.groups.find((x) => x.label === 'Beam pessing');
  assert.equal(g.total, 155000);
  assert.equal(g.items[0].name, 'M3 · Gada beam');
  const d3 = pnlDay(input, '2026-12-03');
  assert.ok(d3.warnings.some((x) => /No pessing charge for 9,000 ends/.test(x.text)));
  const mf = machinesFor(input, '2026-12-01', '2026-12-09');
  const m3 = mf.rows.find((r) => r.machineId === 'm3');
  assert.equal(m3.passing, 155000);
  assert.equal(m3.left, m3.earning - m3.wages);
});

test('reports, month lists, the job card machine list, the form check, Excel', () => {
  const reps = [
    { id: 'r2', state: 'new', at: 20 },
    { id: 'r1', state: 'new', at: 10 },
    { id: 'r0', state: 'yes', at: 5 },
  ];
  assert.deepEqual(openReports(reps).map((r) => r.id), ['r1', 'r2']);
  assert.deepEqual(monthPassings(beams, '2026-12').map((b) => b.id), ['d', 'c', 'b']);
  assert.deepEqual(publicMachines([M3, { id: 'm1', name: 'M1', beams: [] }, { id: 'm2', name: 'M2', active: false, beams: ['kz'] }, { id: 'm5', name: 'M5', beams: ['', 'bd'] }]), [
    { id: 'm3', name: 'M3', slots: [1, 2], beams: 2 },
    { id: 'm5', name: 'M5', slots: [2], beams: 1 },
  ]);
  assert.deepEqual(endsInUse([KZ, BD, { name: 'Off', active: false, pattern: [{ yarn: 'a', ends: 5 }] }]), [{ ends: 7600, names: ['Kota zari'] }, { ends: 1200, names: ['Border'] }]);

  const base = { machine: M3, date: '2026-12-09', today: '2026-12-09' };
  const item = (o) => ({ slot: 1, on: true, quality: KZ, beamNo: '245', meters: '1200', colour: 'Red', ...o });
  assert.ok(checkPassing({ ...base, items: [item()] }).ok);
  assert.match(checkPassing({ ...base, items: [item({ on: false })] }).error, /Tick at least one/);
  assert.match(checkPassing({ ...base, items: [item({ beamNo: ' ' })] }).error, /beam no/);
  assert.match(checkPassing({ ...base, items: [item({ meters: '' })] }).error, /meters/);
  assert.match(checkPassing({ ...base, items: [item({ colour: '' })] }).error, /colour/);
  assert.ok(checkPassing({ ...base, items: [item({ quality: BD, colour: '' })] }).ok);
  assert.match(checkPassing({ ...base, date: '2026-12-10', items: [item()] }).error, /future/);

  const rows = beamRows([{ ...beams[1], qualityName: 'Kota zari', pattern: KZ.pattern, colour: 'Red', beamNo: '245', meters: 1200 }], { days, today: '2026-12-09', workers: { w1: { name: 'Suresh Patel' } }, rates: withRate([], 7600, '2026-12-01', 1200), withPay: true });
  assert.equal(rows[0].length, 15);
  assert.deepEqual(rows[1].slice(0, 4), ['2026-12-02', 'M3', 'Gada beam', 'Pessing']);
  assert.equal(rows[1][10], 'Suresh Patel');
  assert.equal(rows[1][14], 1200);
});

test('Beam pasrami: its own lump sum per beam from a date, with a remark', () => {
  let rates = withRate([], 7600, '2026-12-01', 1200);
  rates = withPasramiRate(rates, '2026-11-01', 2000);
  rates = withPasramiRate(rates, '2026-12-05', 2500);
  rates = withPasramiRate(rates, '2026-12-05', 2600); // same date: replaced
  rates = withRate(rates, 7600, '2026-12-01', 1300); // pessing changes keep the pasrami rates
  assert.equal(pasramiRates(rates).length, 2);
  assert.equal(ratesFor(rates, 7600).length, 1);
  assert.equal(beamCharge(rates, 7600, '2026-12-06'), 130000);
  assert.equal(pasramiCharge(rates, '2026-12-04'), 200000);
  assert.equal(pasramiCharge(rates, '2026-12-06'), 260000);
  assert.equal(pasramiCharge(rates, '2026-10-01'), null);
  const pas = { id: 'p', machineId: 'm3', slot: 1, ends: 7600, date: '2026-12-06', passerId: 'w1', how: 'pasrami', remark: 'Loom empty after repair' };
  assert.equal(chargeOf(rates, pas), 260000);
  assert.equal(chargeOf(rates, { ...pas, how: undefined }), 130000);
  // Since the pasrami payments, pasrami is not in the monthly pessing pay (paid by itself).
  const pay = passingPay([pas, { ...pas, id: 'q', how: undefined }], rates, 'w1', '2026-12');
  assert.equal(pay.amount, 130000);
  assert.equal(pay.count, 1);
  assert.equal(passingPay([pas], withRate([], 7600, '2026-12-01', 1200), 'w1', '2026-12').missing.length, 0);
  assert.equal(passingOn([pas], rates, '2026-12-06').items.length, 0);
  const rows = beamRows([{ ...pas, machineName: 'M3', qualityName: 'Kota zari', meters: 1200 }], { days, today: '2026-12-09', workers: {}, rates, withPay: true });
  assert.equal(rows[1][3], 'Pasrami');
  assert.equal(rows[1][11], 'Loom empty after repair');
  assert.equal(rows[1][14], '');
});

test('beam store: passing, photo, finished from a report, not finished, job card report', async () => {
  const backend = checked(createLocalBackend());
  const b = makeBeamStore(backend);
  await b.saveQuality({ name: 'Kota zari', type: 'gada', pattern: KZ.pattern, colours: KZ.colours }, 'Office');
  await b.saveQuality({ id: 'q9', name: 'Made by mistake', type: 'pattern', pattern: BD.pattern, colours: [] }, 'Office');
  assert.equal((await backend.read(['salary', 'jacquard', 'beamQualities', 'q9'])).type, 'pattern');
  await b.deleteQuality({ id: 'q9', name: 'Made by mistake' }, 'Office');
  const gone = await backend.read(['salary', 'jacquard', 'beamQualities', 'q9']);
  assert.equal(gone.active, false);
  assert.equal(gone.name, 'Made by mistake');
  const { ids, done } = b.savePassing({
    machine: M3,
    date: '2026-12-09',
    passer: { id: 'w1', name: 'Suresh Patel' },
    items: [
      { slot: 1, quality: KZ, colour: 'Red', beamNo: ' 245 ', meters: '1200' },
      { slot: 2, quality: BD, colour: '', beamNo: '12', meters: 900 },
    ],
    email: 'sup@example.com',
    by: 'Supervisor',
  });
  assert.equal(ids.length, 2);
  await done;
  const one = await backend.read(['salary', 'jacquard', 'beams', ids[0].id]);
  assert.equal(one.ends, 7600);
  assert.equal(one.beamNo, '245');
  assert.equal(one.meters, 1200);
  assert.equal(one.pattern.length, 3);
  assert.equal(one.email, 'sup@example.com');
  assert.equal(typeof one.at, 'number');

  await b.photoSending(ids[0].id, 'sup@example.com');
  let p = (await backend.read(['salary', 'jacquard', 'beams', ids[0].id])).photo;
  assert.equal(p.state, 'sending');
  assert.equal(typeof p.at, 'number');
  await b.photoKept(ids[0].id, { id: 'drive1', size: 250000 }, 'sup@example.com');
  p = (await backend.read(['salary', 'jacquard', 'beams', ids[0].id])).photo;
  assert.deepEqual([p.state, p.id, p.size], ['kept', 'drive1', 250000]);

  const rid = await b.sendReport({ card: 'c'.repeat(64), worker: 'Ramesh Shah', machine: M3, slots: [1, 2] });
  const rep = await backend.read(['salary', 'jacquard', 'beamReports', rid]);
  assert.equal(rep.state, 'new');
  const docs = ids.map((x) => ({ id: x.id, slot: x.slot, machineName: 'M3' }));
  await b.finishBeams(docs, { date: '2026-12-09', report: { id: rid, ...rep }, by: 'Supervisor' });
  const f = await backend.read(['salary', 'jacquard', 'beams', ids[1].id]);
  assert.equal(f.finished.date, '2026-12-09');
  assert.equal(f.finished.sentBy, 'Ramesh Shah');
  const rep2 = await backend.read(['salary', 'jacquard', 'beamReports', rid]);
  assert.equal(rep2.state, 'yes');
  assert.deepEqual(rep2.beamIds, ids.map((x) => x.id));

  // Beam passed from the job card: only the loom, then the photo once; Yes saves the passing with it.
  const pid = await b.sendPassReport({ card: 'c'.repeat(64), worker: 'Ramesh Shah', machine: M3 });
  let pr = await backend.read(['salary', 'jacquard', 'beamReports', pid]);
  assert.deepEqual([pr.kind, pr.slots.length, pr.state, pr.machineName], ['pass', 0, 'new', 'M3']);
  await b.reportPhoto(pid, { id: 'drive9', size: 200000 });
  pr = { id: pid, ...(await backend.read(['salary', 'jacquard', 'beamReports', pid])) };
  assert.deepEqual(pr.photo, { id: 'drive9', size: 200000 });
  const passed = b.savePassing({
    machine: M3,
    date: '2026-12-10',
    passer: { id: 'w1', name: 'Ramesh Shah' },
    items: [{ slot: 1, quality: KZ, colour: 'Red', beamNo: '300', meters: 1100 }],
    email: 'sup@example.com',
    by: 'Supervisor',
    report: pr,
  });
  await passed.done;
  const nb = await backend.read(['salary', 'jacquard', 'beams', passed.ids[0].id]);
  assert.deepEqual([nb.photo.state, nb.photo.id, nb.photo.report, nb.passerName], ['kept', 'drive9', pid, 'Ramesh Shah']);
  const pr2 = await backend.read(['salary', 'jacquard', 'beamReports', pid]);
  assert.equal(pr2.state, 'yes');
  assert.deepEqual(pr2.beamIds, [passed.ids[0].id]);

  await b.unfinishBeam({ id: ids[1].id, slot: 2, machineName: 'M3', date: '2026-12-09' }, 'Supervisor');
  assert.equal((await backend.read(['salary', 'jacquard', 'beams', ids[1].id])).finished, undefined);

  await b.saveRates(withRate([], 7600, '2026-12-01', 1200), '7,600 ends: ₹1,200', 'Office');
  assert.equal((await backend.read(['salary', 'jacquard', 'workerPay', '_beamRates'])).rates[0].amount, 1200);
  await b.syncMachinesList('L'.repeat(64), [{ id: 'm3', name: 'M3', beams: 2 }], 'https://script.google.com/macros/s/x/exec');
  assert.equal((await backend.read(['salary', 'jacquard', 'cards', 'L'.repeat(64)])).machines[0].beams, 2);
});

test('Beam pasrami payments: tick machines, bill typed by hand, paid, discount, pending carried over', async () => {
  const b1 = { id: 'b1', machineId: 'm3', machineName: 'M3', slot: 1, date: '2026-12-10', how: 'pasrami', qualityName: 'Kota zari' };
  const b2 = { ...b1, id: 'b2', machineId: 'm4', machineName: 'M4' };
  const b3 = { ...b1, id: 'b3', how: undefined };
  const p1 = { id: 'p1', date: '2026-12-12', beamIds: ['b1'], machines: ['M3'], bill: 3000, paid: 2000, discount: 200, pending: 800, mode: 'cash', settles: [] };
  assert.deepEqual(unpaidPasrami([b1, b2, b3], [p1]).map((b) => b.id), ['b2']);
  assert.deepEqual(pendingPasramiPays([p1]).map((p) => p.id), ['p1']);
  const p2 = { id: 'p2', date: '2026-12-14', beamIds: ['b2'], machines: ['M4'], bill: 2500, paid: 3300, discount: 0, pending: 0, mode: 'cash', settles: ['p1'] };
  assert.equal(pendingPasramiPays([p1, p2]).length, 0);
  assert.deepEqual(pasramiSums({ bill: 2500, earlier: 800, paid: 3000, discount: 100 }), { due: 3300, paid: 3000, discount: 100, pending: 200 });
  const ok = { beamIds: ['b2'], settles: [], bill: 2500, paid: 2500, discount: 0, earlier: 0, date: '2026-12-14', today: '2026-12-15' };
  assert.equal(checkPasramiPay(ok), '');
  assert.match(checkPasramiPay({ ...ok, beamIds: [] }), /Tick the machines/);
  assert.match(checkPasramiPay({ ...ok, bill: 0 }), /total bill/);
  assert.match(checkPasramiPay({ ...ok, paid: 3000 }), /more than the bill/);
  assert.match(checkPasramiPay({ ...ok, date: '2026-12-16' }), /payment date/);
  assert.equal(checkPasramiPay({ ...ok, beamIds: [], settles: ['p1'], bill: 0, earlier: 800, paid: 800 }), '');
  assert.deepEqual(pasramiPaysOn([p1, p2], '2026-12-12').map((x) => x.amount), [200000]);

  // The P&L counts what was paid on the payment date, and splits it over the looms it paid for.
  const input = { startDate: '2026-12-01', today: '2026-12-15', days: {}, machines: { m3: M3, m4: { id: 'm4', name: 'M4', beams: ['x'] } }, designs: {}, workers: [], workerPay: {}, beams: [b1, b2], beamRates: [], pasramiPays: [p1, p2] };
  const g = pnlDay(input, '2026-12-12').groups.find((x) => x.label === 'Beam pasrami');
  assert.equal(g.total, 200000);
  assert.equal(g.items[0].name, 'M3');
  const mf = machinesFor(input, '2026-12-01', '2026-12-15');
  assert.equal(mf.rows.find((r) => r.machineId === 'm3').passing, 200000);
  assert.equal(mf.rows.find((r) => r.machineId === 'm4').passing, 330000);

  // The stores: pasrami saved per machine; a cash payment goes in the cashbook and is binned on delete.
  const backend = checked(createLocalBackend());
  const bs = makeBeamStore(backend);
  const { ids, done } = bs.savePasrami({ quality: KZ, machines: [{ machine: M3, slot: 1 }, { machine: { id: 'm4', name: 'M4' }, slot: 1, beamNo: ' 512 ', meters: '1450' }], date: '2026-12-10', passer: null, remark: 'Empty looms', email: 'o@x.in', by: 'Office' });
  await done;
  assert.equal(ids.length, 2);
  const saved = await backend.read(['salary', 'jacquard', 'beams', ids[0].id]);
  assert.equal(saved.how, 'pasrami');
  assert.equal(saved.meters, 0);
  assert.equal(saved.remark, 'Empty looms');
  const saved2 = await backend.read(['salary', 'jacquard', 'beams', ids[1].id]);
  assert.equal(saved2.beamNo, '512');
  assert.equal(saved2.meters, 1450);
  const ss = makeSalaryStore(backend);
  await ss.savePasramiPay({ date: '2026-12-12', beams: [{ id: ids[0].id, machineName: 'M3' }, { id: ids[1].id, machineName: 'M4' }], settles: [], bill: 5000, paid: 4500, discount: 500, pending: 0, mode: 'cash', remark: '', email: 'o@x.in' }, 'Office');
  const pays = await new Promise((res) => backend.watchCol(['salary', 'jacquard', 'pasramiPays'], (st) => st.ready && res(st.items)));
  assert.equal(pays.length, 1);
  assert.deepEqual(pays[0].machines, ['M3', 'M4']);
  const entry = await backend.read(['books', 'jacquard', 'entries', pays[0].cashEntryId]);
  assert.equal(entry.amount, 4500);
  assert.equal(entry.category, 'Wages');
  await ss.deletePasramiPay(pays[0], 'Office');
  assert.equal((await backend.read(['books', 'jacquard', 'entries', pays[0].cashEntryId])).deleted, true);
});

test('new looms 9 to 20 stay grey until their first Beam pasrami', async () => {
  const { waitingPasrami, machineStatus } = await import('../src/lib/machineBoard.js');
  const machines = [{ id: 'a', name: '8' }, { id: 'b', name: '9' }, { id: 'c', name: '12' }, { id: 'd', name: '20' }, { id: 'e', name: '21' }, { id: 'f', name: 'Old' }];
  const beams = [{ machineId: 'c', how: 'pasrami' }, { machineId: 'b', how: 'pessing' }];
  const grey = waitingPasrami(machines, beams);
  assert.deepEqual(grey, ['b', 'd']);
  assert.equal(machineStatus([], 'b', {}, grey).state, 'grey');
  assert.equal(machineStatus([], 'c', {}, grey).state, 'running');
  assert.equal(machineStatus([{ machineId: 'b', state: 'open', urgent: true }], 'b', {}, grey).state, 'stopped');
});

test('purple comes from the app right away: office beran, worker beran, and pessing clears it', async () => {
  const { purpleNow, purpleOn } = await import('../src/lib/machineBoard.js');
  const now = Date.parse('2026-12-16T05:00:00Z');
  const beams = [
    { machineId: 'm2', slot: 1, date: '2026-12-01', at: 1, finished: { date: '2026-12-15', at: now - 3600e3, by: 'Office' } },
    { machineId: 'm3', slot: 1, date: '2026-12-01', at: 1, finished: { date: '2026-12-14' } },
    { machineId: 'm3', slot: 1, date: '2026-12-15', at: 2 },
  ];
  const reports = [
    { machineId: 'm5', kind: 'finish', at: now - 600e3, worker: 'Mitu', slots: [1], state: 'new' },
    { machineId: 'm6', kind: 'finish', at: now - 900e3, state: 'new' },
    { machineId: 'm6', kind: 'pass', at: now - 300e3, state: 'new' },
    { machineId: 'm7', kind: 'finish', at: now - 300e3, state: 'no' },
  ];
  const p = purpleNow(beams, reports, now);
  assert.deepEqual(Object.keys(p).sort(), ['m2', 'm5']);
  assert.equal(p.m5.worker, 'Mitu');
  // A worker's beran sent after the app's list still shows from the script; an older one does not.
  assert.ok(purpleOn(p, now, { m9: { at: now + 1000 } }, 'm9'));
  assert.equal(purpleOn(p, now, { m9: { at: now - 1000 } }, 'm9'), null);
  assert.ok(purpleOn(p, now, {}, 'm2'));
});

test('a pessing saved in the office after a worker sent Beam beran clears the purple', async () => {
  const { purpleNow } = await import('../src/lib/machineBoard.js');
  const now = Date.parse('2026-12-16T05:00:00Z');
  const rep = { machineId: 'm8', kind: 'finish', at: Date.parse('2026-12-11T09:31:00Z'), worker: 'Mitu', state: 'new' };
  assert.ok(purpleNow([{ machineId: 'm8', slot: 1, date: '2026-12-01', at: 1 }], [rep], now).m8);
  assert.equal(purpleNow([{ machineId: 'm8', slot: 1, date: '2026-12-12', at: 1 }], [rep], now).m8, undefined);
  assert.equal(purpleNow([{ machineId: 'm8', slot: 1, date: '2026-12-11', at: Date.parse('2026-12-11T12:00:00Z') }], [rep], now).m8, undefined);
});

test('beam beran from the job card: one report per beam until the office answers', async () => {
  const backend = checked(createLocalBackend());
  const b = makeBeamStore(backend);
  const M7 = { id: 'm7', name: 'M7', active: true, beams: ['kz', 'bd'] };
  const card = 'c'.repeat(64);
  const today = '2026-12-20';
  const id1 = await b.sendReport({ card, worker: 'Ramesh Shah', machine: M7, slots: [1], allSlots: [1, 2], today });
  assert.match(id1, /^[A-Za-z0-9]{32}$/);
  // A second worker, the same beam: turned away with who sent it.
  await assert.rejects(b.sendReport({ card, worker: 'Suresh Patel', machine: M7, slots: [1], allSlots: [1, 2], today }), (e) => e.code === 'already-sent' && e.report.worker === 'Ramesh Shah');
  // Both beams, or the next day: still turned away (the first is still waiting).
  await assert.rejects(b.sendReport({ card, worker: 'Suresh Patel', machine: M7, slots: [1, 2], allSlots: [1, 2], today }), { code: 'already-sent' });
  await assert.rejects(b.sendReport({ card, worker: 'Suresh Patel', machine: M7, slots: [1], allSlots: [1, 2], today: '2026-12-21' }), { code: 'already-sent' });
  // The other beam alone is fine.
  await b.sendReport({ card, worker: 'Suresh Patel', machine: M7, slots: [2], allSlots: [1, 2], today });
  // The office says Not yet: the worker may send again the same day.
  const r1 = await backend.read(['salary', 'jacquard', 'beamReports', id1]);
  await b.rejectReport({ id: id1, ...r1 }, 'Supervisor');
  const id2 = await b.sendReport({ card, worker: 'Ramesh Shah', machine: M7, slots: [1], allSlots: [1, 2], today });
  assert.notEqual(id2, id1);
  await assert.rejects(b.sendReport({ card, worker: 'Ramesh Shah', machine: M7, slots: [1], allSlots: [1, 2], today }), { code: 'already-sent' });
});

test('a Beam pessing closes the open beran request for that beam (and leaves the other beam alone)', async () => {
  const backend = checked(createLocalBackend());
  const b = makeBeamStore(backend);
  const card = 'c'.repeat(64);
  const M8 = { id: 'm8', name: 'M8', active: true, beams: ['kz', 'bd'] };
  const r1 = await b.sendReport({ card, worker: 'Ramesh Shah', machine: M8, slots: [1], allSlots: [1, 2], today: '2026-12-22' });
  const r2 = await b.sendReport({ card, worker: 'Ramesh Shah', machine: M8, slots: [2], allSlots: [1, 2], today: '2026-12-22' });
  const read = async (id) => ({ id, ...(await backend.read(['salary', 'jacquard', 'beamReports', id])) });
  const reports = [await read(r1), await read(r2)];
  const { done } = b.savePassing({
    machine: M8, date: '2026-12-22', passer: null, items: [{ slot: 1, quality: KZ, colour: '', beamNo: '9', meters: 1000 }],
    email: 'sup@example.com', by: 'Supervisor', beranReports: reports,
  });
  await done;
  const a = await read(r1);
  assert.deepEqual([a.state, a.checkedBy, a.beamIds], ['yes', 'Supervisor', []]);
  assert.equal((await read(r2)).state, 'new');
});
