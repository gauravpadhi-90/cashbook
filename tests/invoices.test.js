import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  partyKey, priceOn, withPrice, gstRate, priceParties, challanPaise, invoiceSums, vyaparCheck, unbilled, challansOf,
  partiesToBill, sameInvoiceNo, checkInvoice, parseVyapar, invoiceMark, cleanInvoiceNo,
} from '../src/lib/invoices.js';
import { describeSalaryLog } from '../src/store/salaryActions.js';
import { AREAS, SUPERVISOR, EVERYTHING } from '../src/lib/access.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makeChallanStore } from '../src/store/challanActions.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

// Made-up parties, prices and challans (never real business names or figures).
const PRICES = {
  gst: 5,
  parties: {
    'sunrise-process': { name: 'Sunrise Process', prices: [{ from: '2026-12-06', price: 95 }, { from: '2026-12-01', price: 90 }] },
    'moonlight-dyeing': { name: 'Moonlight Dyeing', prices: [{ from: '2026-12-01', price: 72.5 }] },
  },
};
const C = [
  { id: 'a', no: '176', date: '2026-12-03', party: 'Sunrise Process', sarees: 51, at: 1 },
  { id: 'b', no: '177', date: '2026-12-05', party: 'sunrise process', sarees: 87, at: 2 },
  { id: 'c', no: '178', date: '2026-12-06', party: 'Sunrise Process', sarees: 41, at: 3 },
  { id: 'd', no: '179', date: '2026-11-28', party: 'Sunrise Process', sarees: 10, at: 0 },
  { id: 'e', no: '180', date: '2026-12-07', party: 'Moonlight Dyeing', sarees: 3, at: 4, invoice: { id: 'i1', no: 'TC/12', date: '2026-12-08' } },
];

test('party prices: by party (capitals and spaces don\'t count) and by date', () => {
  assert.equal(partyKey('  Sunrise   PROCESS '), 'sunrise-process');
  assert.equal(partyKey('Shree Ram & Sons, Surat'), 'shree-ram-sons-surat');
  assert.equal(partyKey('સુરત ટેક્સ'), 'સુરત-ટેક્સ');
  assert.equal(priceOn(PRICES, 'sunrise process', '2026-12-05'), 90);
  assert.equal(priceOn(PRICES, 'Sunrise Process', '2026-12-06'), 95); // the new price counts from its date
  assert.equal(priceOn(PRICES, 'Sunrise Process', '2026-11-30'), null); // before the first price
  assert.equal(priceOn(PRICES, 'Someone Else', '2026-12-05'), null);
  assert.equal(priceOn(null, 'Sunrise Process', '2026-12-05'), null);
  assert.deepEqual(withPrice([{ from: '2026-12-06', price: 95 }], '2026-12-01', '89.999'), [{ from: '2026-12-01', price: 90 }, { from: '2026-12-06', price: 95 }]);
  assert.deepEqual(withPrice([{ from: '2026-12-06', price: 95 }], '2026-12-06', 96), [{ from: '2026-12-06', price: 96 }]);
  assert.equal(gstRate(PRICES), 5);
  assert.equal(gstRate({}), 0);
  assert.deepEqual(priceParties(PRICES, C).map((p) => [p.key, p.name, p.prices.length]), [['moonlight-dyeing', 'Moonlight Dyeing', 1], ['sunrise-process', 'Sunrise Process', 2]]);
  assert.deepEqual(priceParties({}, [{ party: 'New House' }]).map((p) => [p.key, p.prices.length]), [['new-house', 0]]);
});

test('amounts: sarees × the price on the challan\'s date, GST, total; a missing price is shown', () => {
  assert.equal(challanPaise(C[0], PRICES), 51 * 9000);
  assert.equal(challanPaise(C[2], PRICES), 41 * 9500);
  assert.equal(challanPaise(C[3], PRICES), null);
  const s = invoiceSums([C[0], C[1]], PRICES);
  assert.deepEqual([s.sarees, s.base, s.gst, s.total, s.rate, s.missing.length], [138, 1242000, 62100, 1304100, 5, 0]);
  // Paise round once, on the GST.
  const odd = invoiceSums([{ party: 'Moonlight Dyeing', date: '2026-12-07', sarees: 3 }], PRICES);
  assert.deepEqual([odd.base, odd.gst, odd.total], [21750, 1088, 22838]);
  const miss = invoiceSums([C[0], C[3]], PRICES);
  assert.deepEqual(miss.missing.map((c) => c.id), ['d']);
});

test('the Vyapar total: matches within ₹1 (round-off), or differs; nothing typed, nothing said', () => {
  const s = invoiceSums([C[0], C[1]], PRICES); // ₹13,041
  assert.deepEqual(vyaparCheck(13041, s), { state: 'match', diff: 0 });
  assert.deepEqual(vyaparCheck(13040.6, s), { state: 'match', diff: -40 });
  assert.deepEqual(vyaparCheck(13050, s), { state: 'differs', diff: 900 });
  assert.deepEqual(vyaparCheck(12000, s), { state: 'differs', diff: -104100 });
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
  assert.equal(invoiceMark({ id: 'v', vyapar: 13041 }, list, PRICES), '✓');
  assert.equal(invoiceMark({ id: 'v', vyapar: 13100 }, list, PRICES), '⚠');
  assert.equal(invoiceMark({ id: 'v', vyapar: null }, list, PRICES), '');
  assert.equal(invoiceMark({ id: 'v', vyapar: 13041 }, list, { gst: 5, parties: {} }), '⚠');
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
    const { id, done } = s.addChallan({ no, date, party: 'Sunrise Process', sarees, email: 'sup@example.com', by: 'Supervisor' });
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

  await s.savePrices({ gst: 5, parties: PRICES.parties }, 'Sunrise Process: ₹95 per saree from 2026-12-06', 'Owner');
  const pr = await backend.read(S('billing', 'prices'));
  assert.equal(pr.gst, 5);
  assert.equal(pr.parties['sunrise-process'].prices.length, 2);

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
