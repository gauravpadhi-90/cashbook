import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  partyKey, priceOn, priceList, priceQualities, withPrice, gstRate, priceParties, challanPaise, invoiceSums, vyaparCheck, unbilled, challansOf,
  partiesToBill, sameInvoiceNo, checkInvoice, parseVyapar, invoiceMark, cleanInvoiceNo,
} from '../src/lib/invoices.js';
import { describeSalaryLog } from '../src/store/salaryActions.js';
import { AREAS, SUPERVISOR, EVERYTHING } from '../src/lib/access.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeChallanStore } from '../src/store/challanActions.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

// Made-up parties, qualities, prices and challans (never real business names or figures).
// d1 = Butta, d2 = Pallu. The same quality has a different price for each party.
const PRICES = {
  gst: 5,
  parties: {
    'sunrise-process': { name: 'Sunrise Process', designs: { d1: [{ from: '2026-12-06', price: 95 }, { from: '2026-12-01', price: 90 }], d2: [{ from: '2026-12-01', price: 120 }] } },
    'moonlight-dyeing': { name: 'Moonlight Dyeing', designs: { d1: [{ from: '2026-12-01', price: 72.5 }] } },
  },
};
const B = (n) => ({ design: 'd1', name: 'Butta', sarees: n });
const L = (n) => ({ design: 'd2', name: 'Pallu', sarees: n });
const C = [
  { id: 'a', no: '176', date: '2026-12-03', party: 'Sunrise Process', sarees: 51, lines: [B(30), L(21)], at: 1 },
  { id: 'b', no: '177', date: '2026-12-05', party: 'sunrise process', sarees: 87, lines: [B(87)], at: 2 },
  { id: 'c', no: '178', date: '2026-12-06', party: 'Sunrise Process', sarees: 41, lines: [B(41)], at: 3 },
  { id: 'd', no: '179', date: '2026-11-28', party: 'Sunrise Process', sarees: 10, at: 0 }, // saved before qualities
  { id: 'e', no: '180', date: '2026-12-07', party: 'Moonlight Dyeing', sarees: 3, lines: [B(3)], at: 4, invoice: { id: 'i1', no: 'TC/12', date: '2026-12-08' } },
];

test('party prices: by party and quality (capitals and spaces don\'t count) and by date', () => {
  assert.equal(partyKey('  Sunrise   PROCESS '), 'sunrise-process');
  assert.equal(partyKey('Shree Ram & Sons, Surat'), 'shree-ram-sons-surat');
  assert.equal(partyKey('સુરત ટેક્સ'), 'સુરત-ટેક્સ');
  assert.equal(priceOn(PRICES, 'sunrise process', 'd1', '2026-12-05'), 90);
  assert.equal(priceOn(PRICES, 'Sunrise Process', 'd1', '2026-12-06'), 95); // the new price counts from its date
  assert.equal(priceOn(PRICES, 'Moonlight Dyeing', 'd1', '2026-12-06'), 72.5); // the same quality, another party
  assert.equal(priceOn(PRICES, 'Moonlight Dyeing', 'd2', '2026-12-06'), null);
  assert.equal(priceOn(PRICES, 'Sunrise Process', 'd1', '2026-11-30'), null); // before the first price
  assert.equal(priceOn(null, 'Sunrise Process', 'd1', '2026-12-05'), null);
  assert.deepEqual(priceList(PRICES, 'Sunrise Process', 'd1').map((r) => r.from), ['2026-12-01', '2026-12-06']);
  assert.deepEqual(withPrice([{ from: '2026-12-06', price: 95 }], '2026-12-01', '89.999'), [{ from: '2026-12-01', price: 90 }, { from: '2026-12-06', price: 95 }]);
  assert.deepEqual(withPrice([{ from: '2026-12-06', price: 95 }], '2026-12-06', 96), [{ from: '2026-12-06', price: 96 }]);
  assert.equal(gstRate(PRICES), 5);
  assert.equal(gstRate({}), 0);
  assert.deepEqual(priceParties(PRICES, C).map((p) => [p.key, p.name]), [['moonlight-dyeing', 'Moonlight Dyeing'], ['sunrise-process', 'Sunrise Process']]);
  assert.deepEqual(priceParties({}, [{ party: 'New House' }]).map((p) => p.key), ['new-house']);
  const names = { d2: { name: 'Pallu', active: true }, d1: { name: 'Butta', active: false }, d9: { name: 'Zari', active: false } };
  assert.deepEqual(priceQualities(names, PRICES).map((q) => q.name), ['Butta', 'Pallu']); // a stopped design with a price stays
});

test('amounts: each quality\'s sarees × its price for that party on the date; by quality; what is missing', () => {
  assert.equal(challanPaise(C[0], PRICES), 30 * 9000 + 21 * 12000);
  assert.equal(challanPaise(C[2], PRICES), 41 * 9500);
  assert.equal(challanPaise(C[3], PRICES), null); // no quality
  assert.equal(challanPaise({ ...C[4], lines: [L(3)] }, PRICES), null); // no price for Pallu at Moonlight
  const s = invoiceSums([C[0], C[1]], PRICES);
  assert.deepEqual([s.sarees, s.base, s.gst, s.total, s.rate, s.missing.length], [138, 1305000, 65250, 1370250, 5, 0]);
  assert.deepEqual(s.byQuality.map((r) => [r.name, r.price, r.sarees, r.paise]), [['Butta', 90, 117, 1053000], ['Pallu', 120, 21, 252000]]);
  // Two prices for one quality in one invoice: a row each.
  const t = invoiceSums([C[1], C[2]], PRICES);
  assert.deepEqual(t.byQuality.map((r) => [r.name, r.price, r.sarees]), [['Butta', 90, 87], ['Butta', 95, 41]]);
  // Paise round once, on the GST.
  const odd = invoiceSums([{ party: 'Moonlight Dyeing', date: '2026-12-07', sarees: 3, lines: [B(3)] }], PRICES);
  assert.deepEqual([odd.base, odd.gst, odd.total], [21750, 1088, 22838]);
  const miss = invoiceSums([C[0], C[3], { ...C[4], lines: [L(3)], invoice: null }], PRICES);
  assert.deepEqual(miss.missing.map((m) => [m.challan.no, m.reason, m.names]), [['179', 'no-quality', []], ['180', 'no-price', ['Pallu']]]);
  assert.deepEqual(miss.byQuality.map((r) => [r.name, r.price, r.sarees, r.paise]), [['Butta', 90, 30, 270000], ['No quality', null, 10, null], ['Pallu', null, 3, null], ['Pallu', 120, 21, 252000]]);
});

test('the Vyapar total: matches within ₹1 (round-off), or differs; nothing typed, nothing said', () => {
  const s = invoiceSums([C[0], C[1]], PRICES); // ₹13,702.50
  assert.deepEqual(vyaparCheck(13702.5, s), { state: 'match', diff: 0 });
  assert.deepEqual(vyaparCheck(13703, s), { state: 'match', diff: 50 });
  assert.deepEqual(vyaparCheck(13710, s), { state: 'differs', diff: 750 });
  assert.deepEqual(vyaparCheck(null, s), { state: '' });
  assert.deepEqual(vyaparCheck(13041, invoiceSums([C[3]], PRICES)), { state: 'no-price' });
  assert.equal(parseVyapar('₹13,041.50'), 13041.5);
  assert.equal(parseVyapar(' '), null);
  assert.equal(parseVyapar('abc'), undefined);
  assert.equal(parseVyapar('-5'), undefined);
  assert.equal(parseVyapar(13041.456), 13041.46);
});

test('to bill, an invoice\'s challans, parties to bill, the same invoice no.', () => {
  assert.deepEqual(unbilled(C).map((c) => c.id), ['d', 'a', 'b', 'c']); // challan-book order
  assert.deepEqual(challansOf('i1', C).map((c) => c.id), ['e']);
  assert.deepEqual(partiesToBill(C), [{ party: 'Sunrise Process', count: 4, sarees: 189 }]);
  const INV = [{ id: 'i1', no: 'TC/12', date: '2026-12-08', party: 'Moonlight Dyeing' }];
  assert.equal(sameInvoiceNo(INV, ' tc/12 ').id, 'i1');
  assert.equal(sameInvoiceNo(INV, 'TC/12', 'i1'), null);
  assert.equal(sameInvoiceNo(INV, 'TC/13'), null);
  assert.equal(cleanInvoiceNo('  TC / 12  '), 'TC / 12');
});

test('the invoice form is checked in the order it is filled in', () => {
  const ok = { no: ' TC/14 ', date: '2026-12-10', party: 'Sunrise Process', ticked: [C[0]], today: '2026-12-10', vyapar: '' };
  assert.deepEqual(checkInvoice(ok), { data: { no: 'TC/14', date: '2026-12-10', party: 'Sunrise Process', vyapar: null } });
  assert.equal(checkInvoice({ ...ok, vyapar: '13,041' }).data.vyapar, 13041);
  assert.equal(checkInvoice({ ...ok, no: '' }).error, 'Type the invoice no.');
  assert.equal(checkInvoice({ ...ok, date: '' }).error, 'Choose the invoice date.');
  assert.equal(checkInvoice({ ...ok, date: '2026-12-11' }).error, 'Choose an invoice date that is not in the future.');
  assert.equal(checkInvoice({ ...ok, party: '' }).error, 'Choose the party.');
  assert.equal(checkInvoice({ ...ok, ticked: [] }).error, 'Tick the challans on this invoice.');
  assert.equal(checkInvoice({ ...ok, vyapar: 'x' }).error, 'Type the Vyapar total as a number, or leave it empty.');
});

test('the mark in the Challan table: ✓ matches, ⚠ differs or a price is missing, nothing before the Vyapar total', () => {
  const list = [{ ...C[0], invoice: { id: 'v' } }, { ...C[1], invoice: { id: 'v' } }];
  assert.equal(invoiceMark({ id: 'v', vyapar: 13702.5 }, list, PRICES), '✓');
  assert.equal(invoiceMark({ id: 'v', vyapar: 13100 }, list, PRICES), '⚠');
  assert.equal(invoiceMark({ id: 'v', vyapar: null }, list, PRICES), '');
  assert.equal(invoiceMark({ id: 'v', vyapar: 13702.5 }, list, { gst: 5, parties: {} }), '⚠');
  assert.equal(invoiceMark(undefined, list, PRICES), '');
});

test('the Invoices tick: after Challans, in Everything, not for the supervisor', () => {
  const i = AREAS.findIndex((a) => a.id === 'sal_bill');
  assert.equal(AREAS[i - 1].id, 'sal_challan');
  assert.equal(AREAS[i].short, 'Invoices');
  assert.equal(SUPERVISOR.sal_bill, undefined);
  assert.deepEqual(EVERYTHING.sal_bill, ['see', 'add', 'edit', 'delete']);
});

test('invoice store: one bill on many challans, change, add, take off, delete; the prices', async () => {
  const backend = checked(createLocalBackend());
  const s = makeChallanStore(backend);
  const S = (...r) => ['salary', 'jacquard', ...r];
  const ids = [];
  for (const [no, date, sarees] of [['176', '2026-12-03', 51], ['177', '2026-12-05', 87], ['178', '2026-12-06', 41]]) {
    const { id, done } = s.addChallan({ no, date, party: 'Sunrise Process', sarees, lines: [B(sarees)], email: 'sup@example.com', by: 'Supervisor' });
    await done;
    ids.push(id);
  }
  const read = (id) => backend.read(S('challans', id)).then((c) => ({ id, ...c }));
  const [a, b, c] = await Promise.all(ids.map(read));

  const { id, done } = s.saveInvoice({ no: 'TC/14', date: '2026-12-08', party: 'Sunrise Process', vyapar: 13041, challans: [a, b], by: 'Accountant' });
  await done;
  const inv = { id, ...(await backend.read(S('invoices', id))) };
  assert.deepEqual([inv.no, inv.date, inv.party, inv.vyapar, inv.by], ['TC/14', '2026-12-08', 'Sunrise Process', 13041, 'Accountant']);
  assert.deepEqual((await read(a.id)).invoice, { id, no: 'TC/14', date: '2026-12-08' });
  assert.deepEqual((await read(b.id)).invoice, { id, no: 'TC/14', date: '2026-12-08' });
  assert.equal((await read(c.id)).invoice, undefined);
  assert.equal((await read(a.id)).sarees, 51); // nothing else on the challan changes

  // A new no. and date go on every challan of it; only the Vyapar total changes nothing on them.
  await s.editInvoice(inv, { no: 'TC/15', date: '2026-12-09', vyapar: null }, [a, b], 'Accountant');
  assert.deepEqual((await read(b.id)).invoice, { id, no: 'TC/15', date: '2026-12-09' });
  const inv2 = { id, ...(await backend.read(S('invoices', id))) };
  assert.deepEqual([inv2.no, inv2.vyapar, inv2.editedBy, inv2.by], ['TC/15', null, 'Accountant', 'Accountant']);

  await s.addToInvoice(inv2, [c], 'Accountant');
  assert.deepEqual((await read(c.id)).invoice, { id, no: 'TC/15', date: '2026-12-09' });

  await s.removeFromInvoice(inv2, a, 2, 'Accountant');
  assert.equal((await read(a.id)).invoice, undefined);
  assert.ok(await backend.read(S('invoices', id)));

  await s.deleteInvoice(inv2, [b, c], 'Accountant');
  assert.equal(await backend.read(S('invoices', id)), null);
  assert.equal((await read(b.id)).invoice, undefined);
  assert.equal((await read(c.id)).invoice, undefined);

  // Taking the last challan off deletes the invoice.
  const two = s.saveInvoice({ no: 'TC/16', date: '2026-12-10', party: 'Sunrise Process', vyapar: null, challans: [a], by: 'Accountant' });
  await two.done;
  await s.removeFromInvoice({ id: two.id, no: 'TC/16', party: 'Sunrise Process' }, a, 0, 'Accountant');
  assert.equal(await backend.read(S('invoices', two.id)), null);

  await s.savePrices({ gst: 5, parties: PRICES.parties }, 'Sunrise Process · Butta: ₹95 per saree from 2026-12-06', 'Owner');
  const pr = await backend.read(S('billing', 'prices'));
  assert.equal(pr.gst, 5);
  assert.equal(pr.parties['sunrise-process'].designs.d1.length, 2);
  assert.equal(priceOn(pr, 'Sunrise Process', 'd2', '2026-12-10'), 120);

  const words = [
    describeSalaryLog({ action: 'invoice-add', no: 'TC/14', date: '2026-12-08', party: 'Sunrise Process', challans: '176, 177', sarees: 138, by: 'Accountant' }),
    describeSalaryLog({ action: 'invoice-edit', no: 'TC/15', date: '2026-12-09', party: 'Sunrise Process', vyapar: 13041, by: 'Accountant' }),
    describeSalaryLog({ action: 'invoice-more', no: 'TC/15', party: 'Sunrise Process', challans: '178', by: 'Accountant' }),
    describeSalaryLog({ action: 'invoice-less', no: 'TC/15', party: 'Sunrise Process', challans: '176', by: 'Accountant' }),
    describeSalaryLog({ action: 'invoice-delete', no: 'TC/15', party: 'Sunrise Process', challans: '177, 178', by: 'Accountant' }),
    describeSalaryLog({ action: 'prices', change: 'GST to 5%', by: 'Owner' }),
  ];
  assert.deepEqual(words, [
    'Accountant made invoice TC/14 (2026-12-08, Sunrise Process) on challans 176, 177: 138 sarees',
    'Accountant changed invoice TC/15 (2026-12-09, Sunrise Process), Vyapar total ₹13,041',
    'Accountant added challans 178 to invoice TC/15 (Sunrise Process)',
    'Accountant took challan 176 off invoice TC/15 (Sunrise Process)',
    'Accountant deleted invoice TC/15 (Sunrise Process; challans 177, 178)',
    'Owner set GST to 5%',
  ]);
});

test('the P&L by bills: every challan of the month at the party prices, billed or not; last month\'s work on a bill made now does not count', async () => {
  const { billsFor } = await import('../src/lib/invoices.js');
  const prices = { gst: 5, parties: { sunrise: { name: 'Sunrise', designs: { d1: [{ from: '2026-01-01', price: 100 }] } } } };
  const invoices = [
    { id: 'i1', no: 'TC/2', date: '2026-12-05', party: 'Sunrise' },
    { id: 'i2', no: 'TC/1', date: '2026-12-05', party: 'Sunrise' },
    { id: 'i4', no: 'TC/4', date: '2026-12-09', party: 'Sunrise' },
  ];
  const challans = [
    { id: 'c1', no: 1, date: '2026-12-01', party: 'Sunrise', sarees: 10, lines: [{ design: 'd1', name: 'Q1', sarees: 10 }], invoice: { id: 'i1' } },
    { id: 'c2', no: 2, date: '2026-12-02', party: 'Sunrise', sarees: 5, lines: [{ design: 'd1', name: 'Q1', sarees: 5 }], invoice: { id: 'i2' } },
    { id: 'c3', no: 3, date: '2026-12-03', party: 'Sunrise', sarees: 4, lines: [{ design: 'd9', name: 'Q9', sarees: 4 }], invoice: { id: 'i4' } },
    // November's work on a bill made in December: not December's.
    { id: 'c4', no: 4, date: '2026-11-29', party: 'Sunrise', sarees: 70, lines: [{ design: 'd1', name: 'Q1', sarees: 70 }], invoice: { id: 'i1' } },
    // Not billed yet: still December's.
    { id: 'c5', no: 5, date: '2026-12-04', party: 'Sunrise', sarees: 9, lines: [{ design: 'd1', name: 'Q1', sarees: 9 }] },
  ];
  const r = billsFor(invoices, challans, prices, '2026-12-01', '2026-12-31');
  assert.deepEqual(r.bills.map((b) => b.no), ['TC/1', 'TC/2', 'TC/4']);
  const tc2 = r.bills.find((b) => b.no === 'TC/2');
  assert.equal(tc2.base, 100000);
  assert.equal(tc2.gst, 5000);
  assert.equal(tc2.part, true);
  assert.equal(r.notBilled.length, 1);
  assert.equal(r.notBilled[0].base, 90000);
  assert.equal(r.byDate['2026-12-04'], 90000);
  assert.equal(r.byDateGst['2026-12-04'], 94500);
  assert.equal(r.totals.total, 252000);
  assert.equal(r.totals.base, 240000);
  assert.equal(r.totals.notBilled, 90000);
  assert.equal(r.totals.sarees, 28);
  assert.equal(r.totals.challans, 4);
  assert.equal(r.totals.missing, 1);
  assert.equal(billsFor(invoices, challans, prices, '2026-11-01', '2026-11-30').totals.base, 700000);
});
