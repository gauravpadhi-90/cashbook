import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { looms, usualMeters, todayJobs, dayProblems, stopPatch, checkPatch, STOP_IDS, attendanceStaff, SHEET_LAG, sheetDueUpTo, expectedLooms, sheetState, lastCompleteDay, lateDays } from '../src/lib/today.js';
import { LANGS, words, WORD_KEYS, HAS_WORD, validLang } from '../src/lib/i18n.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeSalaryStore, describeSalaryLog } from '../src/store/salaryActions.js';
import { checked, closeCheck } from './firestore-check.js';
import { DEL } from '../src/store/now.js';

after(() => closeCheck());

const machineList = [
  { id: 'm1', name: 'M1' },
  { id: 'm2', name: 'M2' },
  { id: 'm3', name: 'M3' },
  { id: 'm9', name: 'M9', active: false },
];
const workerList = [
  { id: 'w1', name: 'Shanker', kind: 'meter' },
  { id: 's1', name: 'Ravi', kind: 'monthly' },
  { id: 's2', name: 'Mohan', kind: 'daily' },
  { id: 's3', name: 'Old', kind: 'daily', active: false },
];
// Ten ordinary days before the 11th: M1 and M2 make 20 m a day, M3 makes 30.
const days = {};
for (let d = 1; d <= 10; d++) {
  const ymd = '2026-12-' + String(d).padStart(2, '0');
  days[ymd] = { meters: { m1: { w1: 20 }, m2: { w1: '12+8' }, m3: { w1: 30 } } };
}

test('looms: meters, stop reasons, usual and low', () => {
  days['2026-12-11'] = { meters: { m1: { w1: 8 }, m3: { w1: 29 } }, stops: { m2: 'repair', m1: 'power' } };
  const ls = looms(days, machineList, '2026-12-11');
  assert.deepEqual(ls.map((l) => l.id), ['m1', 'm2', 'm3']); // the stopped machine M9 is left out
  assert.equal(usualMeters(days, 'm2', '2026-12-11'), 20); // "12+8" counts as 20
  assert.deepEqual(ls[0], { id: 'm1', name: 'M1', meters: 8, stop: null, usual: 20, low: true }); // a reason on a loom that ran is ignored
  assert.equal(ls[1].stop, 'repair');
  assert.equal(ls[2].low, false);
  // Too few days to know the usual: never low.
  assert.equal(usualMeters({ '2026-12-10': { meters: { m1: { w1: 20 } } } }, 'm1', '2026-12-11'), 0);
});

test('the Today checklist ticks itself from the day', () => {
  const date = '2026-12-12';
  const d = { [date]: { meters: { m1: { w1: 20 } } }, ...days };
  let jobs = todayJobs({ days: d, date, machineList, workerList, beamReports: [{ state: 'new' }, { state: 'yes' }], challans: [], seesBeams: true, seesChallans: true });
  const by = (id) => jobs.find((j) => j.id === id);
  assert.deepEqual(jobs.map((j) => j.id), ['reading', 'meters', 'attendance', 'beams', 'design', 'challan']);
  assert.equal(by('reading').done, false);
  assert.deepEqual(by('meters').of, { done: 1, all: 3 });
  assert.deepEqual(by('attendance').of, { done: 0, all: 2 });
  assert.equal(by('beams').n, 1);
  assert.equal(by('design').manual, true);

  d[date] = {
    reading: 1234,
    meters: { m1: { w1: 20 }, m3: { w1: 30 } },
    stops: { m2: 'beam' },
    attendance: { s1: 'P', s2: 'A' },
    checks: { challan: true },
  };
  const ml = machineList.map((m) => (m.id === 'm3' ? { ...m, designs: [{ from: date, designId: 'x' }] } : m));
  jobs = todayJobs({ days: d, date, machineList: ml, workerList, beamReports: [], challans: [], seesBeams: true, seesChallans: true });
  assert.ok(jobs.every((j) => j.done), JSON.stringify(jobs));
  assert.equal(jobs.find((j) => j.id === 'design').auto, true); // a design put on a loom that day ticks it

  // Without the Beams and Challans ticks those jobs are not shown.
  jobs = todayJobs({ days: d, date, machineList, workerList, beamReports: [], challans: [] });
  assert.deepEqual(jobs.map((j) => j.id), ['reading', 'meters', 'attendance', 'design']);
  assert.deepEqual(attendanceStaff(workerList).map((w) => w.id), ['s2', 's1']); // sorted by name
});

test('evening problems: nothing on a normal day', () => {
  const date = '2026-12-11';
  const ok = { ...days, [date]: { reading: 5, meters: { m1: { w1: 19 }, m2: { w1: 21 }, m3: { w1: 30 } }, attendance: { s1: 'P', s2: 'P' } } };
  assert.deepEqual(dayProblems({ days: ok, date, machineList, workerList, beamReports: [] }), []);
  const bad = { ...days, [date]: { meters: { m1: { w1: 5 } }, stops: { m2: 'repair' } } };
  const p = dayProblems({ days: bad, date, machineList, workerList, beamReports: [{ state: 'new' }] });
  assert.deepEqual(p.map((x) => x.kind), ['nometers', 'stopped', 'low', 'reading', 'attendance', 'beams']);
  assert.equal(p[0].text, 'No meters and no reason: M3');
  assert.equal(p[1].text, 'Not running: M2 (repair)');
  assert.equal(p[2].text, 'Low meters: M1 5 of usual 20');
});

test('stop reasons and ticks are saved on the day with a history line', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const s = makeSalaryStore(backend);
  const col = {};
  for (const c of ['days', 'log']) s.watchCol([c], (st) => (col[c] = st.items));
  await s.saveDayMark({ date: '2026-12-11', patch: stopPatch('m2', 'repair', DEL), change: 'M2 not running: Repair', by: 'Supervisor' });
  await s.saveDayMark({ date: '2026-12-11', patch: checkPatch('design', true, DEL), change: 'no design change', by: 'Supervisor' });
  let day = col.days.find((d) => d.id === '2026-12-11');
  assert.deepEqual(day.stops, { m2: 'repair' });
  assert.deepEqual(day.checks, { design: true });
  await s.saveDayMark({ date: '2026-12-11', patch: stopPatch('m2', null, DEL), change: 'M2 reason cleared', by: 'Supervisor' });
  day = col.days.find((d) => d.id === '2026-12-11');
  assert.equal((day.stops || {}).m2, undefined);
  const line = col.log.find((l) => l.action === 'day-mark');
  assert.match(describeSalaryLog(line), /^Supervisor marked 2026-12-11: /);
  assert.ok(STOP_IDS.includes('repair'));
});

test('Hindi and Odia have every word, with the numbers filled in', () => {
  for (const { id } of LANGS) for (const k of WORD_KEYS) assert.ok(HAS_WORD(id, k), id + ' is missing ' + k);
  for (const k of STOP_IDS) assert.ok(WORD_KEYS.includes('stop_' + k), 'no words for stop reason ' + k);
  assert.equal(words('en')('jobMetersHelp', { done: 3, all: 12 }), '3 of 12 looms');
  assert.equal(words('hi')('leftCount', { n: 2 }), '2 बाकी');
  assert.equal(validLang('xx'), 'en');
  assert.equal(words('or')('nope'), 'nope');
});

test('a day\'s sheet is due 3 days later: not due yet, complete, or late', () => {
  assert.equal(SHEET_LAG, 3);
  assert.equal(sheetDueUpTo('2026-12-20'), '2026-12-17');
  const list = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'n', name: 'New' }, { id: 'x', name: 'Off', active: false }];
  const days = {};
  // A and B ran from 1 to 14 Dec; the new loom never ran; the switched-off one ran once.
  for (let d = 1; d <= 14; d++) days['2026-12-' + String(d).padStart(2, '0')] = { meters: { a: { w1: 20 }, b: { w2: '18+6' } } };
  days['2026-12-03'].meters.x = { w3: 5 };
  days['2026-12-15'] = { meters: { a: { w1: 20 } } }; // B missing: late
  days['2026-12-16'] = { meters: { a: { w1: 20 } }, stops: { b: 'repair' } }; // B stopped, with its reason: complete
  // 17 Dec: nothing typed (late). 18 to 20 Dec: not due yet.
  const today = '2026-12-20';
  assert.deepEqual(expectedLooms(days, list, '2026-12-15').map((m) => m.id), ['a', 'b']);
  assert.deepEqual(expectedLooms(days, { a: { name: 'A' }, n: { name: 'New' } }, '2026-12-15').map((m) => m.id), ['a']); // a map works too
  assert.equal(sheetState(days, list, '2026-12-14', today).state, 'complete');
  assert.deepEqual(sheetState(days, list, '2026-12-15', today), { state: 'late', missing: [list[1]] });
  assert.equal(sheetState(days, list, '2026-12-16', today).state, 'complete');
  assert.equal(sheetState(days, list, '2026-12-17', today).state, 'late');
  for (const d of ['2026-12-18', '2026-12-19', '2026-12-20']) assert.equal(sheetState(days, list, d, today).state, 'notdue');
  assert.equal(lastCompleteDay(days, list, today), '2026-12-16');
  assert.deepEqual(lateDays(days, list, today).map((l) => [l.date, l.missing.map((m) => m.id).join(','), l.none]), [
    ['2026-12-15', 'b', false],
    ['2026-12-17', 'a,b', true],
  ]);
  // Before any loom has run there is nothing to expect: no late days.
  assert.deepEqual(lateDays({}, list, today), []);
  assert.equal(lastCompleteDay({}, list, today), '2026-12-17');
});
