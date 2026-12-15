import { test } from 'node:test';
import assert from 'node:assert/strict';
import { machineStatus, boardRows, pendingFor, boardGroups, boardMachines } from '../src/lib/machineBoard.js';

test('machine status: red when stopped, yellow when a repair waits, green otherwise', () => {
  const open = [
    { id: '1', machineId: 'a', state: 'open', urgent: true },
    { id: '2', machineId: 'b', state: 'open', urgent: false },
    { id: '3', machineId: 'c', state: 'repaired', urgent: true },
    { id: '4', machineId: 'a', state: 'open', urgent: false },
  ];
  assert.equal(machineStatus(open, 'a').state, 'stopped');
  assert.equal(machineStatus(open, 'a').list.length, 2);
  assert.equal(machineStatus(open, 'b').state, 'waiting');
  const c = machineStatus(open, 'c');
  assert.equal(c.state, 'running');
  assert.equal(c.repaired, true);
  assert.equal(machineStatus(open, 'd').state, 'running');
  assert.equal(machineStatus(undefined, 'd').state, 'running');
});

test('board rows: groups in order, looms sorted by number, the rest under Other', () => {
  const machines = boardMachines([
    { id: 'a', name: 'M10' }, { id: 'b', name: 'M2' }, { id: 'c', name: 'M1' }, { id: 'd', name: 'M3', active: false }, { id: 'e', name: 'M5' },
  ]);
  const groups = boardGroups([{ name: 'Line 1', machineIds: ['a', 'b', 'c', 'd'] }, { name: '' }], [
    { id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd', active: false }, { id: 'e' },
  ]);
  assert.deepEqual(groups, [{ name: 'Line 1', ids: ['a', 'b', 'c'] }]);
  const rows = boardRows(groups, machines, 'Other');
  assert.deepEqual(rows.map((r) => [r.name, r.machines.map((m) => m.name)]), [['Line 1', ['M1', 'M2', 'M10']], ['Other', ['M5']]]);
  assert.deepEqual(boardRows([], machines).map((r) => r.name), ['']);
});

test('pending time in plain words', () => {
  const now = Date.UTC(2026, 11, 14, 12, 0);
  assert.equal(pendingFor(now - 45 * 60000, now), '45 min');
  assert.equal(pendingFor(now - 135 * 60000, now), '2 h 15 min');
  assert.equal(pendingFor(now - 2 * 3600000, now), '2 h');
  assert.equal(pendingFor(now - 28 * 3600000, now), '1 day 4 h');
});

// The repair script's helper/master rules, read from Code.gs and run on sample people.
import { readFileSync } from 'node:fs';
test('repairers: helper first, master once passed', () => {
  const src = readFileSync(new URL('../drive-script/Code.gs', import.meta.url), 'utf8');
  const grab = (name) => src.slice(src.indexOf('function ' + name + '('), src.indexOf('\n}\n', src.indexOf('function ' + name + '(')) + 3);
  const fns = new Function(grab('typeOf') + grab('repairers') + grab('hasBackup') + grab('backupPeople') + grab('mayRepair') + 'return {repairers, backupPeople, mayRepair};')();
  const ps = {
    setup: { types: [{ id: 'jac', backup: ['m'] }, { id: 'loom' }] },
    byId: {
      h: { id: 'h', types: ['jac'], backup: [], supervisor: false },
      m: { id: 'm', types: ['loom'], backup: ['jac'], supervisor: false },
      s: { id: 's', types: [], backup: [], supervisor: true },
    },
  };
  assert.deepEqual(fns.repairers(ps, 'jac', '', 'first').sort(), ['h', 's']);
  assert.deepEqual(fns.repairers(ps, 'jac', '', 'master').sort(), ['m', 's']);
  assert.deepEqual(fns.repairers(ps, 'loom', '', 'first').sort(), ['m', 's']);
  assert.deepEqual(fns.backupPeople(ps, 'jac', ''), ['m']);
  assert.equal(fns.mayRepair(ps.byId.h, 'loom'), false);
  assert.equal(fns.mayRepair(ps.byId.m, 'jac'), true);
});

test('phones ring only 8:30 AM to 8:30 PM India time', () => {
  const src = readFileSync(new URL('../drive-script/Code.gs', import.meta.url), 'utf8');
  const grab = (name) => src.slice(src.indexOf('function ' + name + '('), src.indexOf('\n}\n', src.indexOf('function ' + name + '(')) + 3);
  const f = new Function('var HOUR = 3600000; var RING_FROM = 510; var RING_TO = 1230; var IST_OFF = 330 * 60000;' + grab('quietNow') + grab('nextMorning') + 'return {quietNow, nextMorning};')();
  const ist = (h, m) => Date.UTC(2026, 11, 14, h, m) - 330 * 60000;
  assert.equal(f.quietNow(ist(8, 29)), true);
  assert.equal(f.quietNow(ist(8, 30)), false);
  assert.equal(f.quietNow(ist(20, 29)), false);
  assert.equal(f.quietNow(ist(20, 30)), true);
  assert.equal(f.nextMorning(ist(23, 0)), ist(8, 30) + 86400000);
  assert.equal(f.nextMorning(ist(2, 0)), ist(8, 30));
});

test('beam beran shows purple; a worker sees only his groups', async () => {
  const { machineStatus, rowsFor } = await import('../src/lib/machineBoard.js');
  assert.equal(machineStatus([], 'a', { a: { at: 1 } }).state, 'biram');
  assert.equal(machineStatus([{ machineId: 'a', state: 'open', urgent: true }], 'a', { a: { at: 1 } }).state, 'stopped');
  assert.equal(machineStatus([{ machineId: 'a', state: 'open', urgent: false }], 'a', {}).state, 'waiting');
  const rows = [
    { name: 'G1', machines: [{ id: '1', name: 'L1' }, { id: '2', name: 'L2' }] },
    { name: 'G2', machines: [{ id: '3', name: 'L3' }] },
    { name: '', machines: [{ id: '4', name: 'L4' }, { id: '5', name: 'L5' }] },
  ];
  const out = rowsFor(rows, new Set(['L2', 'L5']));
  assert.deepEqual(out.map((r) => [r.name, r.machines.map((m) => m.name)]), [['G1', ['L1', 'L2']], ['', ['L5']]]);
  assert.equal(rowsFor(rows, null), rows);
});

test('noRepairKinds lists repair kinds with nobody picked', async () => {
  const { noRepairKinds } = await import('../src/lib/machineBoard.js');
  assert.deepEqual(noRepairKinds({ types: [{ name: 'Mechanical', people: [] }, { name: 'Jacquard', people: ['a'] }, { name: 'Electric' }] }), ['Mechanical', 'Electric']);
  assert.deepEqual(noRepairKinds(null), []);
});
