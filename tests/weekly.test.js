import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beamLeft, beamForecast, forecastText } from '../src/lib/forecast.js';
import { weekOf, production, change, scorecard, unbilledAgeing } from '../src/lib/weekly.js';
import { perMeter } from '../src/lib/pnl.js';

// Made-up looms, workers and meters (never real business figures).
const M1 = { id: 'm1', name: 'M1', active: true, beams: ['kz'], designs: [{ designId: 'd1', from: '2026-11-01' }] };
const M2 = { id: 'm2', name: 'M2', active: true, beams: ['kz'], designs: [{ designId: 'd2', from: '2026-11-01' }] };
const OFF = { id: 'm9', name: 'M9', active: false, beams: ['kz'] };
const Q = { kz: { id: 'kz', name: 'Kota zari', type: 'gada', pattern: [] } };
const W = [{ id: 'w1', name: 'Ramesh', kind: 'meter' }, { id: 'w2', name: 'Suresh', kind: 'meter' }, { id: 's1', name: 'Anil', kind: 'monthly' }];

function sheet(from, n, perDay) {
  const days = {};
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10);
    days[d] = { meters: { m1: { w1: perDay } } };
  }
  return days;
}

test('beam forecast: meters left over the loom\'s usual day', () => {
  const days = sheet('2026-12-01', 10, 50); // 1 to 10 Dec, 50 m a day: 500 woven
  const beam = { id: 'b1', machineId: 'm1', slot: 1, date: '2026-12-01', meters: 1000 };
  const f = beamLeft({ beam, days, today: '2026-12-10' });
  assert.equal(f.woven, 500);
  assert.equal(f.usable, 850); // 15% shortage: a 1000 m beam weaves about 850 m
  assert.equal(f.left, 350);
  assert.equal(f.perDay, 50);
  assert.equal(f.guessDays, 0);
  assert.equal(f.daysLeft, 7);
  assert.equal(f.finish, '2026-12-17');
  assert.equal(f.level, 'week');
  assert.equal(forecastText(f), 'about 7 days left (by 2026-12-17)');
});

test('beam forecast: days not typed yet count as the loom\'s usual day', () => {
  // Typed 1 to 7 Dec at 50 m; 8 and 9 Dec not typed yet; today the 10th.
  const days = sheet('2026-12-01', 7, 50);
  const beam = { machineId: 'm1', date: '2026-12-01', meters: 1000 };
  const f = beamLeft({ beam, days, today: '2026-12-10' });
  assert.equal(f.woven, 350);
  assert.equal(f.guessDays, 2);
  assert.equal(f.guessed, 100);
  assert.equal(f.left, 400); // 850 − 350 − 100
  // A stop reason on the 8th counts as zero; the 9th is still a guess.
  days['2026-12-08'] = { meters: {}, stops: { m1: 'repair' } };
  assert.equal(beamLeft({ beam, days, today: '2026-12-10' }).guessDays, 1);
  // Another loom typed on the 9th but not this one: still a guess. A day nothing was typed, with typed
  // days after it, is a holiday.
  days['2026-12-09'] = { meters: { m2: { w2: 30 } } };
  assert.equal(beamLeft({ beam, days, today: '2026-12-10' }).guessDays, 1);
  delete days['2026-12-05'];
  assert.equal(beamLeft({ beam, days, today: '2026-12-10' }).guessDays, 1);
  // When the meters are typed, they replace the guess.
  days['2026-12-09'].meters.m1 = { w1: 60 };
  const typed = beamLeft({ beam, days, today: '2026-12-10' });
  assert.equal(typed.guessDays, 0);
  assert.equal(typed.left, 850 - 300 - 60);
});

test('beam forecast: levels, few days, no meters typed', () => {
  const days = sheet('2026-12-08', 3, 40);
  const soon = beamLeft({ beam: { machineId: 'm1', date: '2026-12-08', meters: 200 }, days, today: '2026-12-10' });
  assert.equal(soon.perDay, 40);
  assert.equal(soon.left, 50); // 85% of 200 m − 120 m
  assert.equal(soon.level, 'soon');
  const due = beamLeft({ beam: { machineId: 'm1', date: '2026-12-08', meters: 100 }, days, today: '2026-12-10' });
  assert.equal(due.level, 'due');
  assert.equal(forecastText(due), 'beran any time');
  const none = beamLeft({ beam: { machineId: 'm1', date: '2026-12-08' }, days, today: '2026-12-10' });
  assert.equal(none.level, 'unknown');
  assert.equal(forecastText(none), 'beam meters not typed');
  // Two days on the sheet since it was passed: their average is used.
  const two = beamLeft({ beam: { machineId: 'm1', date: '2026-12-09', meters: 500 }, days: sheet('2026-12-09', 2, 30), today: '2026-12-10' });
  assert.equal(two.perDay, 30);
  const idle = beamLeft({ beam: { machineId: 'm2', date: '2026-12-09', meters: 500 }, days, today: '2026-12-10' });
  assert.equal(idle.level, 'unknown');
  assert.equal(forecastText(idle), 'not enough days on the sheet yet');
});

test('beam forecast list: running beams on active looms, soonest first', () => {
  const days = sheet('2026-12-01', 10, 50);
  for (const d of Object.values(days)) d.meters.m2 = { w2: 100 };
  const beams = [
    { id: 'a', machineId: 'm1', slot: 1, date: '2026-12-01', meters: 2000 },
    { id: 'b', machineId: 'm2', slot: 1, date: '2026-12-01', meters: 1300 },
    { id: 'old', machineId: 'm2', slot: 1, date: '2026-11-01', meters: 900, finished: { date: '2026-11-30' } },
    { id: 'c', machineId: 'm9', slot: 1, date: '2026-12-01', meters: 600 },
  ];
  const list = beamForecast({ beams, days, machineList: [M1, M2, OFF], beamQualities: Q, today: '2026-12-10' });
  assert.deepEqual(list.map((f) => f.beamId), ['b', 'a']);
  assert.equal(list[0].level, 'soon');
  assert.equal(list[0].machineName, 'M2');
});

test('weeks start on Monday', () => {
  assert.deepEqual(weekOf('2026-12-12'), { from: '2026-12-07', to: '2026-12-13' }); // a Saturday
  assert.deepEqual(weekOf('2026-12-07'), { from: '2026-12-07', to: '2026-12-13' });
  assert.deepEqual(weekOf('2026-12-13'), { from: '2026-12-07', to: '2026-12-13' }); // Sunday
});

test('production by loom, day, design and worker', () => {
  const days = {
    '2026-12-07': { meters: { m1: { w1: 40, w2: '18+6' }, m2: { w2: 30 } } },
    '2026-12-08': { meters: { m1: { w1: 50 } }, stops: { m2: 'beam' } },
  };
  const p = production({ days, machineList: [M1, M2, OFF], workerList: W, designNames: { d1: { name: 'Rose' } }, from: '2026-12-07', to: '2026-12-13', today: '2026-12-08' });
  assert.deepEqual(p.dates, ['2026-12-07', '2026-12-08']);
  assert.deepEqual(p.looms.map((l) => [l.name, l.byDay, l.total]), [['M1', [64, 50], 114], ['M2', [30, 0], 30]]);
  assert.deepEqual(p.looms[1].stops, { beam: 1 });
  assert.deepEqual(p.dayTotals, [94, 50]);
  assert.equal(p.total, 144);
  assert.deepEqual(p.designs.map((d) => [d.name, d.meters]), [['Rose', 114], ['Design', 30]]);
  assert.deepEqual(p.workers.map((w) => [w.name, w.meters, w.days]), [['Ramesh', 90, 2], ['Suresh', 54, 1]]);
  assert.equal(change(144, 120), 20);
  assert.equal(change(144, 0), null);
});

test('worker scorecard: meters, days, meters a day, attendance', () => {
  const days = {
    '2026-12-01': { meters: { m1: { w1: 40 }, m2: { w2: 20 } }, attendance: { s1: 'P' } },
    '2026-12-02': { meters: { m1: { w1: 60 } }, attendance: { s1: 'H' } },
    '2026-12-03': { attendance: { s1: 'A' } },
  };
  const s = scorecard({ days, workerList: W, machineList: [M1, M2], from: '2026-12-01', to: '2026-12-31', today: '2026-12-03' });
  assert.deepEqual(s.weavers.map((r) => [r.name, r.meters, r.days, r.perDay, r.looms[0].name]), [['Ramesh', 100, 2, 50, 'M1'], ['Suresh', 20, 1, 20, 'M2']]);
  assert.deepEqual(s.staff.map((r) => [r.name, r.present, r.half, r.absent]), [['Anil', 1, 1, 1]]);
  assert.equal(s.avgPerDay, 35);
});

test('challans not billed: oldest first, by party', () => {
  const ch = [
    { id: '1', no: '10', date: '2026-11-20', party: 'Shree Fab', sarees: 40 },
    { id: '2', no: '11', date: '2026-12-05', party: 'shree fab', sarees: 20 },
    { id: '3', no: '12', date: '2026-12-01', party: 'Om Sarees', sarees: 10, invoice: { id: 'i', no: '5' } },
    { id: '4', no: '13', date: '2026-12-02', party: 'Om Sarees', sarees: 10, deleted: true },
  ];
  const u = unbilledAgeing(ch, '2026-12-10');
  assert.deepEqual(u.list.map((c) => [c.no, c.waited]), [['10', 20], ['11', 5]]);
  assert.deepEqual(u.parties.map((p) => [p.party, p.challans, p.sarees, p.waited]), [['Shree Fab', 2, 60, 20]]);
  assert.equal(u.over15, 1);
  assert.equal(u.sarees, 60);
});

test('P&L per meter woven', () => {
  const t = { meters: 200, earning: 400000, cost: 300000, groups: { Rent: 100000, 'Meter wages': 200000 } };
  assert.deepEqual(perMeter(t, ['Meter wages', 'Rent']), {
    meters: 200, earning: 2000, cost: 1500, result: 500,
    headings: [{ label: 'Meter wages', amount: 1000 }, { label: 'Rent', amount: 500 }],
  });
  assert.equal(perMeter({ meters: 0 }), null);
});

test('report sheets for Excel', async () => {
  const { productionSheets, unbilledSheets, scorecardSheets, forecastSheets } = await import('../src/lib/deskSheets.js');
  const { buildXlsx } = await import('../src/lib/xlsx.js');
  const days = { '2026-12-07': { meters: { m1: { w1: 40 } }, stops: { m2: 'repair' } } };
  const p = production({ days, machineList: [M1, M2], workerList: W, from: '2026-12-07', to: '2026-12-13', today: '2026-12-07' });
  const ps = productionSheets(p, 'Week');
  assert.deepEqual(ps[0].rows[3], ['M1', 40, 40, '']);
  assert.deepEqual(ps[0].rows[4], ['M2', 0, 0, 'repair 1']);
  const u = unbilledSheets(unbilledAgeing([{ no: '1', date: '2026-12-01', party: 'A', sarees: 5 }], '2026-12-07'), 'Bills');
  assert.deepEqual(u[0].rows[3], ['1', '1 Dec', 'A', 5, 6]);
  const s = scorecardSheets(scorecard({ days, workerList: W, machineList: [M1], from: '2026-12-01', to: '2026-12-31', today: '2026-12-07' }), 'Dec');
  assert.deepEqual(s[0].rows[3], [1, 'Ramesh', 40, 1, 40, 'M1 40']);
  const f = forecastSheets([{ machineName: 'M1', name: 'Gada beam', beamNo: '7', total: 800, woven: 500, left: 300, perDay: 50, daysLeft: 6, finish: '2026-12-16' }], 'Beams', () => 'soon');
  assert.deepEqual(f[0].rows[3], ['M1', 'Gada beam', '7', 800, 500, 300, 50, 6, '16 Dec', 'soon']);
  for (const sheets of [ps, u, s, f]) assert.ok(buildXlsx(sheets).length > 500);
});

test('beam change on the Sheet keypad: that day splits between the old and the new beam', async () => {
  const { beamMeters, beamStatus } = await import('../src/lib/beams.js');
  const days = {
    '2026-12-01': { meters: { m1: { w1: 40, w2: 40 } } },
    '2026-12-02': { meters: { m1: { w1: 30, w2: 25 } } }, // w1 on the old beam, w2 on the new
    '2026-12-03': { meters: { m1: { w1: 40, w2: 40 } } },
  };
  const old = { machineId: 'm1', date: '2026-12-01', meters: 500, finished: { date: '2026-12-02', workers: ['w1'] } };
  const fresh = { machineId: 'm1', date: '2026-12-02', meters: 1000, cut: { workers: ['w1'] } };
  assert.equal(beamStatus(old, days, '2026-12-03').meters, 110); // 80 + 30
  assert.equal(beamMeters(days, fresh, '2026-12-03'), 105); // 25 + 80
  assert.equal(beamLeft({ beam: fresh, days, today: '2026-12-03' }).woven, 105);
});
