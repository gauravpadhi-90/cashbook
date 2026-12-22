import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortRows, nextSort } from '../src/lib/tableSort.js';

test('table sort: numbers and loom names in number order, empty cells last, tap again turns it round', () => {
  const rows = [{ m: '10', left: 300 }, { m: '9', left: null }, { m: '2', left: 1200 }, { m: '11', left: 50 }];
  const v = (r, k) => r[k];
  assert.deepEqual(sortRows(rows, 'm', 1, v).map((r) => r.m), ['2', '9', '10', '11']);
  assert.deepEqual(sortRows(rows, 'm', -1, v).map((r) => r.m), ['11', '10', '9', '2']);
  assert.deepEqual(sortRows(rows, 'left', 1, v).map((r) => r.m), ['11', '10', '2', '9']);
  assert.deepEqual(sortRows(rows, 'left', -1, v).map((r) => r.m), ['2', '10', '11', '9']);
  assert.deepEqual(nextSort({ key: 'm', dir: 1 }, 'm'), { key: 'm', dir: -1 });
  assert.deepEqual(nextSort({ key: 'm', dir: -1 }, 'left'), { key: 'left', dir: 1 });
});
