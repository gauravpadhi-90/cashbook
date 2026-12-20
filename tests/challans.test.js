import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanNo, cleanParty, sameParty, byNewest, byBook, sameNo, nextChallanNo, partyNames, monthChallans, checkChallan,
  photoFolders, photoName, linesText, tableLines, designChoices, closeParty,
} from '../src/lib/challans.js';
import { describeSalaryLog } from '../src/store/salaryActions.js';
import { AREAS, SUPERVISOR, EVERYTHING } from '../src/lib/access.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeChallanStore } from '../src/store/challanActions.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

// Made-up challans and process houses (never real business names or figures).
const C = [
  { id: 'a', no: '0244', date: '2026-12-02', party: 'Sunrise Process', sarees: 120, at: 100 },
  { id: 'b', no: '0245', date: '2026-12-05', party: 'Moonlight Dyeing', sarees: 80, at: 200 },
  { id: 'c', no: '0246', date: '2026-12-05', party: 'sunrise  process', sarees: 60, at: 300 },
  { id: 'd', no: '0243', date: '2026-11-28', party: 'Sunrise Process', sarees: 100, at: 50 },
];

test('challan no.: tidy, the same no. found, the next no. filled in', () => {
  assert.equal(cleanNo('  24 5 '), '24 5');
  assert.equal(cleanParty('  Sunrise   Process '), 'Sunrise Process');
  assert.equal(sameNo(C, ' 0245 ').id, 'b');
  assert.equal(sameNo(C, '245').id, 'b'); // leading zeros don't count
  assert.equal(sameNo([{ id: 'x', no: 'A-012' }], 'a - 12').id, 'x');
  assert.equal(sameNo(C, '2450'), null);
  assert.equal(sameNo(C, '0245', 'b'), null); // itself, while changing it
  assert.equal(sameNo(C, ''), null);
  assert.equal(sameNo(C, '999'), null);
  // The last saved challan's number + 1, keeping the zeros.
  assert.equal(nextChallanNo(C), '0247');
  assert.equal(nextChallanNo([]), '');
  assert.equal(nextChallanNo([{ no: 'Book 2', at: 1 }]), 'Book 3');
  assert.equal(nextChallanNo([{ no: 'A-9', at: 1 }, { no: 'A-12', at: 2 }, { no: 'B-40', at: 0 }]), 'A-13');
  assert.equal(nextChallanNo([{ no: 'no number', at: 5 }, { no: '17', at: 1 }]), '18');
  // One saved a moment ago (no server time yet) is the newest.
  assert.equal(nextChallanNo([{ no: 'X-5', at: 10 }, { no: '300' }]), '301');
  // Entered out of order: still the highest + 1.
  assert.equal(nextChallanNo([{ no: '120', at: 2 }, { no: '118', at: 3 }]), '121');
});

test('parties: earlier names once, newest first, in their latest spelling', () => {
  assert.deepEqual(partyNames(C), ['sunrise process', 'Moonlight Dyeing']);
  assert.ok(sameParty('Sunrise Process', ' sunrise process'));
  assert.ok(!sameParty('', ''));
});

test('a month: in challan-book order (oldest first), the total and each party (most sarees first)', () => {
  const m = monthChallans(C, '2026-12');
  assert.deepEqual(m.items.map((c) => c.id), ['a', 'b', 'c']);
  // The same date: by challan no. (numbers by value), then by when saved.
  const same = [{ id: 'x', no: '1000', date: '2026-12-05', at: 1 }, { id: 'y', no: '245', date: '2026-12-05', at: 2 }, { id: 'z', no: '245', date: '2026-12-05', at: 0 }];
  assert.deepEqual(monthChallans(same, '2026-12').items.map((c) => c.id), ['z', 'y', 'x']);
  assert.ok(byBook(C[0], C[1]) < 0);
  assert.equal(m.total, 260);
  assert.equal(m.count, 3);
  assert.deepEqual(m.parties.map((p) => [p.party, p.sarees, p.count]), [['sunrise process', 180, 2], ['Moonlight Dyeing', 80, 1]]);
  const nov = monthChallans(C, '2026-11');
  assert.equal(nov.total, 100);
  assert.deepEqual(monthChallans([], '2026-12'), { items: [], total: 0, count: 0, parties: [] });
  assert.ok(byNewest(C[0], C[1]) > 0);
});

test('the form is checked in the order it is filled in; sarees by quality, the total added up', () => {
  const names = { d1: { name: 'Butta' }, d2: { name: 'Pallu' } };
  const lines = [{ design: 'd1', sarees: '30' }, { design: 'd2', sarees: 21 }, { design: '', sarees: '' }];
  const ok = { no: ' 245 ', date: '2026-12-10', party: ' Sunrise  Process ', lines, today: '2026-12-10', names };
  assert.deepEqual(checkChallan(ok), {
    data: { no: '245', date: '2026-12-10', party: 'Sunrise Process', sarees: 51, lines: [{ design: 'd1', name: 'Butta', sarees: 30 }, { design: 'd2', name: 'Pallu', sarees: 21 }] },
  });
  assert.equal(checkChallan({ ...ok, no: ' ' }).error, 'Type the challan no.');
  assert.equal(checkChallan({ ...ok, date: '' }).error, 'Choose the date.');
  assert.equal(checkChallan({ ...ok, date: '2026-12-11' }).error, 'Choose a date that is not in the future.');
  assert.equal(checkChallan({ ...ok, party: '' }).error, 'Type the party name.');
  assert.equal(checkChallan({ ...ok, lines: [{ design: '', sarees: '' }] }).error, 'Add the sarees for at least one quality.');
  assert.equal(checkChallan({ ...ok, lines: [{ design: '', sarees: '5' }] }).error, 'Choose the quality on each line.');
  assert.equal(checkChallan({ ...ok, lines: [{ design: 'd1', sarees: '12.5' }] }).error, 'Type the sarees on each line (a whole number).');
  assert.equal(checkChallan({ ...ok, lines: [{ design: 'd1', sarees: '0' }] }).error, 'Type the sarees on each line (a whole number).');
  assert.equal(checkChallan({ ...ok, lines: [{ design: 'd1', sarees: '3' }, { design: 'd1', sarees: '4' }] }).error, 'Butta is on two lines: put its sarees on one line.');
  assert.equal(checkChallan({ ...ok, lines: [{ design: 'd1', sarees: '200000' }] }).error, 'That is too many sarees for one challan.');
  // A design no longer in the list keeps the name it was saved with.
  assert.equal(checkChallan({ ...ok, lines: [{ design: 'old', name: 'Old border', sarees: 4 }] }).data.lines[0].name, 'Old border');
});

test('quality lines in a few words, in the table, and the qualities to choose', () => {
  const c = { sarees: 51, lines: [{ design: 'd1', name: 'Butta', sarees: 30 }, { design: 'd2', name: 'Pallu', sarees: 21 }] };
  assert.equal(linesText(c), 'Butta 30 · Pallu 21');
  assert.deepEqual(tableLines(c), c.lines);
  assert.deepEqual(tableLines({ sarees: 40 }), [{ design: '', name: '', sarees: 40 }]); // saved before qualities
  const names = { d2: { name: 'Pallu', active: true }, d1: { name: 'Butta', active: true }, d3: { name: 'Old', active: false } };
  assert.deepEqual(designChoices(names).map((d) => d.name), ['Butta', 'Pallu']);
  assert.deepEqual(designChoices(names, ['d3']).map((d) => d.name), ['Butta', 'Old', 'Pallu']);
});

test('the photo in Google Drive: Challans › month, named by date, no. and party', () => {
  const c = { no: '245', date: '2026-12-10', party: 'Sunrise/Process' };
  assert.deepEqual(photoFolders(c), ['Challans', '2026-12']);
  assert.equal(photoName(c), '2026-12-10 Challan 245 Sunrise Process.jpg');
});

test('the Challans tick: in Logins, in the Supervisor setting and in Everything', () => {
  const a = AREAS.find((x) => x.id === 'sal_challan');
  assert.equal(a.short, 'Challans');
  assert.ok(/no money/.test(a.what));
  assert.deepEqual(SUPERVISOR.sal_challan, ['see', 'add', 'edit', 'delete']);
  assert.deepEqual(EVERYTHING.sal_challan, ['see', 'add', 'edit', 'delete']);
  // It sits right after Beams.
  assert.equal(AREAS[AREAS.findIndex((x) => x.id === 'sal_beam') + 1].id, 'sal_challan');
});

test('challan store: add, photo, change, delete, with the history', async () => {
  const backend = checked(createLocalBackend());
  const s = makeChallanStore(backend);
  const lines = [{ design: 'd1', name: 'Butta', sarees: 70 }, { design: 'd2', name: 'Pallu', sarees: 50 }];
  const { id, done } = s.addChallan({ no: '245', date: '2026-12-10', party: 'Sunrise Process', sarees: 120, lines, email: 'sup@example.com', by: 'Supervisor' });
  assert.ok(id);
  await done;
  const one = await backend.read(['salary', 'jacquard', 'challans', id]);
  assert.deepEqual([one.no, one.date, one.party, one.sarees, one.email, one.by], ['245', '2026-12-10', 'Sunrise Process', 120, 'sup@example.com', 'Supervisor']);
  assert.deepEqual(one.lines, lines);
  assert.equal(typeof one.at, 'number');
  assert.equal(one.photo, undefined);

  await s.photoSending(id, 'sup@example.com');
  let p = (await backend.read(['salary', 'jacquard', 'challans', id])).photo;
  assert.equal(p.state, 'sending');
  await s.photoKept(id, { id: 'drive9', size: 210000 }, 'sup@example.com');
  p = (await backend.read(['salary', 'jacquard', 'challans', id])).photo;
  assert.deepEqual([p.state, p.id, p.size, p.email], ['kept', 'drive9', 210000, 'sup@example.com']);

  await s.editChallan({ id, ...one }, { no: '245', date: '2026-12-09', party: 'Moonlight Dyeing', sarees: 110, lines: [{ design: 'd1', name: 'Butta', sarees: 110 }] }, 'Office');
  const two = await backend.read(['salary', 'jacquard', 'challans', id]);
  assert.deepEqual([two.date, two.party, two.sarees, two.editedBy, two.email, two.by], ['2026-12-09', 'Moonlight Dyeing', 110, 'Office', 'sup@example.com', 'Supervisor']);
  assert.equal(two.photo.id, 'drive9'); // the photo stays
  assert.deepEqual(two.lines, [{ design: 'd1', name: 'Butta', sarees: 110 }]);

  await s.deleteChallan({ id, ...two }, 'Office');
  assert.equal(await backend.read(['salary', 'jacquard', 'challans', id]), null);

  const words = [
    describeSalaryLog({ action: 'challan-add', no: '245', party: 'Sunrise Process', sarees: 1200, lines: 'Butta 700, Pallu 500', date: '2026-12-10', by: 'Supervisor' }),
    describeSalaryLog({ action: 'challan-edit', no: '245', party: 'Moonlight Dyeing', sarees: 110, lines: 'Butta 110', date: '2026-12-09', by: 'Office' }),
    describeSalaryLog({ action: 'challan-delete', no: '245', party: 'Moonlight Dyeing', sarees: 110, date: '2026-12-09', by: 'Office' }),
  ];
  assert.deepEqual(words, [
    'Supervisor added challan 245: 1,200 sarees (Butta 700, Pallu 500) to Sunrise Process (2026-12-10)',
    'Office changed challan 245 (Moonlight Dyeing, 110 sarees: Butta 110, 2026-12-09)',
    'Office deleted challan 245 (Moonlight Dyeing, 110 sarees, 2026-12-09)',
  ]);
});

test('a party name close to one already used is caught before it becomes a new party', () => {
  const names = ['Ramesh Traders', 'Shree Ganesh Process', 'M/s Laxmi Dyeing', 'Amit tex'];
  assert.equal(closeParty('Ramesh Tradres', names), 'Ramesh Traders'); // a typo
  assert.equal(closeParty('Traders Ramesh', names), 'Ramesh Traders'); // the words swapped
  assert.equal(closeParty('Shri Ganesh Process', names), 'Shree Ganesh Process');
  assert.equal(closeParty('Laxmi Dyeing Pvt Ltd', names), 'M/s Laxmi Dyeing'); // M/s, Pvt, Ltd don't count
  assert.equal(closeParty('ramesh traders', names), ''); // the same party: nothing to ask
  assert.equal(closeParty('Mahadev Prints', names), ''); // really new
  assert.equal(closeParty('Amit', names), ''); // short names need to be nearly the same
  assert.equal(closeParty('Amot tex', names), 'Amit tex');
  assert.equal(closeParty('', names), '');
});
