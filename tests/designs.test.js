// The design library: search, which design is on which loom, run history, the store's writes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchDesigns, loomDesigns, loomsRunning, isOld, runHistory, hisLoomNames, pendriveName, nextVersion, versionsOf, istDay, feedersList } from '../src/lib/designs.js';
import { AREAS } from '../src/lib/access.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeDesignStore } from '../src/store/designActions.js';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem: () => {}, removeItem: () => {} };

// Made-up designs and parties.
const LIB = [
  { id: 'a', no: 'D-102', name: 'Peacock', quality: 'q1', party: 'Sunrise', border: 'Temple', colours: 'red gold', status: 'running' },
  { id: 'b', no: 'D-99', name: 'Butta', quality: 'q2', party: 'Moonlight', status: 'sample' },
  { id: 'c', no: 'T-1', kind: 'test', name: 'Test', status: 'new' },
];

test('search by no., name, quality, party, border and colour; filters', () => {
  const q = { q1: { name: 'Silk 80' } };
  assert.deepEqual(searchDesigns(LIB, '', {}, q).map((d) => d.no), ['D-99', 'D-102', 'T-1']);
  assert.deepEqual(searchDesigns(LIB, 'temple gold', {}, q).map((d) => d.id), ['a']);
  assert.deepEqual(searchDesigns(LIB, 'silk', {}, q).map((d) => d.id), ['a']);
  assert.deepEqual(searchDesigns(LIB, '', { status: 'sample' }).map((d) => d.id), ['b']);
  assert.deepEqual(searchDesigns(LIB, '', { kind: 'test' }).map((d) => d.id), ['c']);
  assert.deepEqual(searchDesigns(LIB, '', { party: 'sunrise ' }).map((d) => d.id), ['a']);
});

const JOBS = [
  { id: 'j1', designId: 'b', versionId: 'v1', n: 1, machineId: 'm1', machineName: 'M1', state: 'loaded', at: 100, loadedAt: Date.parse('2026-12-01T05:00:00Z') },
  { id: 'j2', designId: 'a', versionId: 'v2', n: 1, machineId: 'm1', machineName: 'M1', state: 'loaded', at: 200, loadedAt: Date.parse('2026-12-05T05:00:00Z') },
  { id: 'j3', designId: 'a', versionId: 'v3', n: 2, machineId: 'm2', machineName: 'M2', state: 'sent', at: Date.parse('2026-12-06T05:00:00Z') },
  { id: 'j4', designId: 'a', versionId: 'v2', n: 1, machineId: 'm3', machineName: 'M3', state: 'cancelled', at: 300 },
];

test('which design is on each loom, and which waits', () => {
  const by = loomDesigns(JOBS);
  assert.equal(by.m1.current.id, 'j2');
  assert.equal(by.m1.pending, null);
  assert.equal(by.m2.current, null);
  assert.equal(by.m2.pending.id, 'j3');
  assert.equal(by.m3.current, null);
  assert.deepEqual(loomsRunning(JOBS, 'a'), ['m1']);
  assert.equal(isOld(by.m1.current, { latest: { id: 'v3', n: 2 } }), true);
  assert.equal(isOld(by.m1.current, { latest: { id: 'v2', n: 1 } }), false);
});

test('run history: meters from the sheet while the design was on, repairs on that loom', () => {
  const days = {
    '2026-12-02': { meters: { m1: { w1: 20 } } },
    '2026-12-05': { meters: { m1: { w1: '10+5' } } },
    '2026-12-06': { meters: { m1: { w1: 22, w2: 3 } } },
  };
  const breakdowns = [{ machineId: 'm1', at: Date.parse('2026-12-06T08:00:00Z') }, { machineId: 'm1', at: Date.parse('2026-12-02T08:00:00Z') }];
  const a = runHistory({ jobs: JOBS, designId: 'a', days, breakdowns, today: '2026-12-07' });
  assert.equal(a.length, 1);
  assert.equal(a[0].machineName, 'M1');
  assert.equal(a[0].running, true);
  assert.equal(a[0].from, '2026-12-05');
  assert.equal(a[0].meters, 40);
  assert.equal(a[0].days, 2);
  assert.equal(a[0].repairs, 1);
  const b = runHistory({ jobs: JOBS, designId: 'b', days, breakdowns, today: '2026-12-07' });
  assert.equal(b[0].running, false);
  assert.equal(b[0].to, '2026-12-05');
  assert.equal(b[0].meters, 20); // the 5th counts for the design that came on that day
  assert.equal(b[0].repairs, 1);
});

test('his looms, the pendrive name, versions', () => {
  const names = hisLoomNames({ '2026-12-01': { m: [['M1', 20]] }, '2026-12-14': { m: [['M2', 20], { n: 'M3' }] } }, '2026-12-16');
  assert.deepEqual([...names].sort(), ['M2', 'M3']);
  assert.equal(pendriveName('D-102 pallu'), 'D102PALL.EP');
  const files = [{ id: 'x', designId: 'a', n: 1 }, { id: 'y', designId: 'a', n: 3 }, { id: 'z', designId: 'b', n: 7 }];
  assert.equal(nextVersion(files, 'a'), 4);
  assert.equal(nextVersion(files, 'c'), 1);
  assert.deepEqual(versionsOf(files, 'a').map((f) => f.id), ['y', 'x']);
  assert.equal(istDay(Date.parse('2026-12-05T20:00:00Z')), '2026-12-06');
  assert.deepEqual(feedersList('1,3,9,x'), [1, 3]);
  assert.ok(AREAS.some((a) => a.id === 'sal_design'));
});

test('the store: a design, a version marked sending then kept, a job sent and cancelled', async () => {
  const backend = createLocalBackend();
  const ds = makeDesignStore(backend);
  const { id, done } = ds.addDesign({ no: 'D-1', party: 'Sunrise' }, 'Office');
  await done;
  const S = (...r) => ['salary', 'jacquard', ...r];
  const read = (path) => new Promise((res) => { const off = backend.watchDoc(path, (st) => { if (st.ready) { res(st.data); setTimeout(() => off && off(), 0); } }); });
  const d = await read(S('designLib', id));
  assert.equal(d.status, 'new');
  assert.equal(d.kind, 'design');
  const v = ds.addVersion({ id, no: 'D-1' }, { n: 1, kind: 'ep', name: 'D1.EP', size: 9, summary: { picks: 10, hooks: 1400, repeat: 10, feeders: [1, 3] }, remarks: 'first', email: 'a@x' }, 'Office');
  await v.done;
  const ver = await read(S('designFiles', v.id));
  assert.equal(ver.file.state, 'sending');
  assert.equal(ver.feeders, '1,3');
  await ds.versionKept({ id, no: 'D-1' }, { ...ver, id: v.id }, { id: 'drive1', size: 9 }, 'a@x');
  assert.equal((await read(S('designLib', id))).latest.id, v.id);
  assert.equal((await read(S('designFiles', v.id))).file.state, 'kept');
  const old = { id: 'old1', machineId: 'm1', state: 'sent' };
  const job = ds.assign({ id, no: 'D-1' }, { id: v.id, n: 1 }, [{ id: 'm1', name: 'M1' }], [old], 'a@x', 'Office');
  await job.done;
  assert.equal(job.ids.length, 1);
  const j = await read(S('designJobs', job.ids[0]));
  assert.equal(j.state, 'sent');
  assert.equal(j.machineName, 'M1');
  assert.equal((await read(S('designJobs', 'old1'))).state, 'cancelled');
});

test('a loom waits on a design until the supervisor approves the photo; the pendrive file per loom', async () => {
  const { loomDesigns, pendriveAs } = await import('../src/lib/designs.js');
  const jobs = [
    { id: 'a', machineId: 'm1', state: 'loaded', at: 1, loadedAt: 2 },
    { id: 'b', machineId: 'm1', state: 'checking', at: 3, loadedAt: 4 },
  ];
  const by = loomDesigns(jobs);
  assert.equal(by.m1.current.id, 'a');
  assert.equal(by.m1.pending.id, 'b');
  assert.equal(pendriveAs({ jacquard: 960 }), 'bmp');
  assert.equal(pendriveAs({ jacquard: 1408 }), 'ep');
  assert.equal(pendriveAs({ jacquard: 960, pendriveAs: 'ep' }), 'ep');
  assert.equal(pendriveAs({}), 'ep');
});
