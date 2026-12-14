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
