import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shiftDay, shiftWeek, myShifts, shiftOf } from '../src/lib/shiftReport.js';

const at = (d, hm) => Date.parse(d + 'T' + hm + ':00+05:30');
const machines = [{ id: 'm10', name: '10' }, { id: 'm2', name: '2' }, { id: 'm7', name: '7' }, { id: 'mx', name: 'X', active: false }];
const names = { w1: 'Vishnu', w2: 'Saurav', w3: 'Mitu' };
const days = {
  '2026-12-21': { meters: { m10: { w1: 30, w2: 28 }, m2: { w3: 20 } } },
  '2026-12-22': { stops: { m7: 'beam' } },
};

test('Shift end report: day shift 7 AM to 7 PM, night shift 7 PM to 7 AM; missed names who should send', () => {
  assert.deepEqual(shiftOf(at('2026-12-23', '08:05')), { date: '2026-12-22', slot: 'night' });
  const entries = [
    { worker: 'Vishnu', workerId: 'w1', at: at('2026-12-22', '20:05'), items: { m10: 'running' } },
    { worker: 'Saurav', workerId: 'w2', at: at('2026-12-23', '08:10'), items: { m10: 'stopped' } },
    { worker: 'Mitu', workerId: 'w3', at: at('2026-12-22', '09:00'), items: { m2: 'running' } }, // the night before
  ];
  const r = shiftDay({ entries, days, names, machines, date: '2026-12-22', now: at('2026-12-23', '12:00') });
  assert.deepEqual(r.rows.map((x) => x.name), ['2', '7', '10']);
  const m10 = r.rows.find((x) => x.id === 'm10');
  assert.equal(m10.day.worker, 'Vishnu');
  assert.equal(m10.night.worker, 'Saurav');
  const m2 = r.rows.find((x) => x.id === 'm2');
  assert.equal(m2.day.kind, 'miss');
  assert.deepEqual(m2.day.who, ['Mitu']);
  assert.equal(r.rows.find((x) => x.id === 'm7').off, true); // never ran and stopped: not counted
  assert.deepEqual([r.sent, r.missed, r.off], [2, 2, 1]);
  // Today, before the times are due: not yet, not missed.
  const early = shiftDay({ entries, days, names, machines, date: '2026-12-22', now: at('2026-12-22', '15:00') });
  assert.equal(early.rows.find((x) => x.id === 'm2').day.kind, 'wait');
  // After 7 PM the day shift's Shift end is missed; a send at 12:30 PM still ends the night before.
  const late = shiftDay({ entries, days, names, machines, date: '2026-12-22', now: at('2026-12-22', '19:30') });
  assert.equal(late.rows.find((x) => x.id === 'm2').day.kind, 'miss');
  assert.deepEqual(shiftOf(at('2026-12-23', '12:30')), { date: '2026-12-22', slot: 'night' });
  assert.deepEqual(shiftOf(at('2026-12-23', '18:45')), { date: '2026-12-23', slot: 'day' });
  const w = shiftWeek({ entries, days, names, machines, date: '2026-12-22', now: at('2026-12-23', '12:00') });
  assert.equal(w.dates.length, 7);
  assert.equal(w.rows.find((x) => x.id === 'm10').cells[6].n, 2);
});

test('My Shift end: sent, missed or off for each day of the month, newest first', () => {
  const cardDays = { '2026-12-20': { m: [{ n: '10', v: 30 }] }, '2026-12-21': { m: [['10', 30]] }, '2026-12-22': { m: [{ n: '10', v: 25 }] } };
  const sends = [{ at: at('2026-12-21', '20:00') }, { at: at('2026-12-23', '08:00') }];
  const r = myShifts({ sends, cardDays, month: '2026-12', today: '2026-12-23', now: at('2026-12-23', '12:00') });
  assert.deepEqual(r.rows.slice(0, 4).map((x) => [x.date, x.kind]), [['2026-12-23', 'off'], ['2026-12-22', 'sent'], ['2026-12-21', 'sent'], ['2026-12-20', 'miss']]);
  assert.deepEqual(r.rows[1].looms, ['10']);
  assert.equal(r.missed, 1);
});
