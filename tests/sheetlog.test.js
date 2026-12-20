import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sheetEntries } from '../src/lib/sheetLog.js';

const at = (ymd, hh, mm) => Date.parse(ymd + 'T' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':00+05:30');

test('sheet entries: boxes typed per day and person, from the change history', () => {
  const logs = [
    { action: 'day', date: '2026-12-15', by: 'Anand', at: at('2026-12-18', 10, 0), changes: ['M1 · Ramesh – → 24', 'M2 · Ramesh – → 18+6', 'attendance · Ravi – → P'] },
    { action: 'day', date: '2026-12-16', by: 'Anand', at: at('2026-12-18', 10, 5), changes: ['M1 · Ramesh – → 22', 'M1 · Ramesh 22 → 23'] },
    { action: 'day', date: '2026-12-16', by: 'Anand', at: at('2026-12-18', 11, 0), changes: ['M3 · Suresh – → 30', 'M3 · Suresh 30 → –'] },
    { action: 'day', date: '2026-12-17', by: 'Gaurav', at: at('2026-12-20', 9, 30), changes: ['M4 · Suresh – → 20', 'incentive · Suresh – → 5'] },
    { action: 'add', at: at('2026-12-20', 9, 31) },
    { action: 'day', date: '2026-12-17', by: 'Gaurav', at: at('2026-12-20', 9, 40), changes: ['DGVCL reading – → 1000'] },
  ];
  const r = sheetEntries(logs);
  assert.deepEqual(r.last, { by: 'Gaurav', at: at('2026-12-20', 9, 30) });
  assert.deepEqual(r.days.map((d) => d.day), ['2026-12-20', '2026-12-18']);
  const a = r.days[1].people[0];
  assert.deepEqual([a.by, a.boxes, a.looms, a.dates, a.att, a.removed], ['Anand', 3, 2, ['2026-12-15', '2026-12-16'], 1, 1]);
  const g = r.days[0].people[0];
  assert.deepEqual([g.by, g.boxes, g.looms], ['Gaurav', 1, 1]);
});
