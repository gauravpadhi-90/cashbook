import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import {
  amountInWords, lowestBalance, gapNow, searchEntries, monthReport, categorySuggestions, closingOn,
  liveEntries,
} from '../src/lib/ledger.js';
import { timeIST, stampIST, ddmmyyyy, todayIST } from '../src/lib/dates.js';
import { describeLog, changes } from '../src/lib/history.js';
import { buildXlsx, colName } from '../src/lib/xlsx.js';
import { reportSheets, reportWorkbook } from '../src/lib/report.js';
import { after } from 'node:test';
import { createLocalBackend } from '../src/store/backend-local.js';
import { checked, checkWrites, closeCheck } from './firestore-check.js';

after(() => closeCheck());
import { makeStore } from '../src/store/actions.js';

// The Excel checks open the file with Python's openpyxl, when it is installed.
const HAS_READER = (() => {
  try {
    execFileSync('python3', ['-I', '-c', 'import openpyxl']);
    return true;
  } catch (e) {
    return false;
  }
})();
const needsReader = { skip: HAS_READER ? false : 'openpyxl is not installed' };

test('amount in words (Indian system)', () => {
  assert.equal(amountInWords(5000000), 'Fifty thousand rupees');
  assert.equal(amountInWords(1234567800), 'One crore twenty-three lakh forty-five thousand six hundred seventy-eight rupees');
  assert.equal(amountInWords(100), 'One rupee');
  assert.equal(amountInWords(120050), 'One thousand two hundred rupees and fifty paise');
  assert.equal(amountInWords(50), 'Fifty paise');
  assert.equal(amountInWords(0), 'Zero rupees');
  assert.equal(amountInWords(1000000000000), 'One thousand crore rupees');
});

test('India time display', () => {
  const ms = Date.UTC(2026, 11, 7, 15, 12); // 20:42 IST
  assert.equal(timeIST(ms), '8:42 pm');
  assert.equal(stampIST(ms), '7 Dec, 8:42 pm');
  assert.equal(timeIST(Date.UTC(2026, 11, 7, 18, 35)), '12:05 am');
  assert.equal(ddmmyyyy('2026-12-07'), '07-12-2026');
});

const settings = { openingBalance: 1000, startDate: '2026-12-01' };
const entries = [
  { id: 'a', date: '2026-12-01', type: 'out', amount: 600, category: 'Wages', note: 'Ramesh', by: 'Dad', createdAt: 1 },
  { id: 'b', date: '2026-12-02', type: 'out', amount: 600, category: 'Tea & food', by: 'Gaurav', createdAt: 2 },
  { id: 'c', date: '2026-12-03', type: 'in', amount: 500, category: 'Cash sales', by: 'Gaurav', createdAt: 3 },
  { id: 'd', date: '2026-12-03', type: 'out', amount: 50, category: 'Transfer to Viscose RFD', transferId: 't', createdAt: 4 },
];

test('lowest balance finds the day the cash goes below zero', () => {
  const low = lowestBalance(entries, settings, '2026-12-01', '2026-12-05');
  assert.deepEqual(low, { date: '2026-12-02', balance: -20000 });
  assert.equal(lowestBalance(entries, settings, '2026-12-04', '2026-12-05').balance, 25000);
});

test('gap now follows later edits', () => {
  const rec = { countedAt: 1, counted: 30000, expected: 40000, difference: -10000 };
  assert.equal(gapNow(entries, settings, '2026-12-01', rec), 30000 - 40000);
  const withMissing = entries.concat({ id: 'e', date: '2026-12-01', type: 'out', amount: 100, category: 'x' });
  assert.equal(gapNow(withMissing, settings, '2026-12-01', rec), 0);
  assert.equal(gapNow(entries, settings, '2026-12-01', null), 0);
});

test('search by words, name and amount, newest first', () => {
  assert.deepEqual(searchEntries(entries, 'ramesh').map((e) => e.id), ['a']);
  assert.deepEqual(searchEntries(entries, '600').map((e) => e.id), ['b', 'a']);
  assert.deepEqual(searchEntries(entries, '₹600').map((e) => e.id), ['b', 'a']);
  assert.deepEqual(searchEntries(entries, 'gaurav').map((e) => e.id), ['c', 'b']);
  assert.deepEqual(searchEntries(entries, '  '), []);
});

test('transfers and fixes are not offered as categories', () => {
  const list = categorySuggestions(entries.concat({ type: 'out', category: 'Cash short', fix: 'x' }), 'out');
  assert.ok(!list.includes('Transfer to Viscose RFD'));
  assert.ok(!list.includes('Cash short'));
});

test('monthly report totals, categories and days', () => {
  const days = { '2026-12-03': { countedAt: 1, counted: 25000, difference: 0 } };
  const r = monthReport(entries, settings, days, '2026-12', '2026-12-04');
  assert.equal(r.opening, 100000);
  assert.equal(r.cashIn, 50000);
  assert.equal(r.cashOut, 125000);
  assert.equal(r.closing, 25000);
  assert.equal(r.closing, closingOn(entries, settings, '2026-12-04'));
  assert.equal(r.catsOut[0].total, 60000);
  assert.equal(r.daily.length, 4);
  assert.equal(r.daily[2].status, 'perfect');
  assert.equal(r.daily[3].status, 'pending');
  assert.equal(r.daily[1].closing, -20000);
  assert.equal(monthReport(entries, settings, days, '2026-11', '2026-12-04').empty, true);
});

test('history sentences', () => {
  const before = { date: '2026-12-02', type: 'out', amount: 600, category: 'Tea & food', note: '' };
  const after = { ...before, amount: 500, note: 'two days' };
  assert.deepEqual(changes(before, after), ['₹600 → ₹500', 'note "" → "two days"']);
  assert.equal(describeLog({ action: 'edit', before, after, by: 'Dad', photo: 'photo added' }),
    'Dad edited Tea & food (2 Dec): ₹600 → ₹500, note "" → "two days", photo added');
  assert.equal(describeLog({ action: 'count', date: '2026-12-02', counted: 25000, difference: -500, by: 'Gaurav' }),
    'Gaurav counted ₹250 for 2 Dec: short ₹5');
  assert.match(describeLog({ action: 'delete', before, by: 'Gaurav' }), /moved to the bin: cash out ₹600 · Tea & food \(2 Dec\)/);
  assert.match(describeLog({ action: 'fix', date: '2026-12-02', after: { ...before, category: 'Cash short', amount: 5 }, reason: 'labour', by: 'Dad' }), /balanced 2 Dec .* reason: labour/);
});

test('Excel file opens in a real spreadsheet reader', needsReader, () => {
  assert.equal(colName(0), 'A');
  assert.equal(colName(25), 'Z');
  assert.equal(colName(26), 'AA');
  const days = { '2026-12-03': { countedAt: 1, counted: 25000, difference: 0 } };
  const r = monthReport(entries.map((e) => ({ ...e, addedAt: Date.UTC(2026, 11, 3, 6, 0) })), settings, days, '2026-12', '2026-12-04');
  const bytes = reportWorkbook(r, 'Jacquard Saree', 'Dec 2026');
  writeFileSync('/tmp/cashbook-test.xlsx', bytes);
  const out = execFileSync('python3', ['-I', '-c', `
import openpyxl, json
wb = openpyxl.load_workbook('/tmp/cashbook-test.xlsx')
s, e, d = wb['Summary'], wb['Entries'], wb['Daily']
print(json.dumps({
  'sheets': wb.sheetnames,
  'unit': s['B1'].value, 'closing': s['B7'].value, 'closingBold': s['A7'].font.b,
  'fmt': s['B4'].number_format,
  'e1': [c.value for c in e[2]],
  'rows': d.max_row, 'd4': [c.value for c in d[4]],
}))
`]).toString();
  const x = JSON.parse(out);
  assert.deepEqual(x.sheets, ['Summary', 'Entries', 'Daily']);
  assert.equal(x.unit, 'Jacquard Saree');
  assert.equal(x.closing, 250);
  assert.equal(x.closingBold, true);
  assert.equal(x.fmt, '#,##0.00');
  assert.deepEqual(x.e1, ['01-12-2026', '11:30 am', 'Wages', 'Ramesh', null, 600, 'Dad', null, null]);
  assert.equal(x.rows, 5);
  assert.deepEqual(x.d4, ['03-12-2026', -200, 500, 50, 250, 250, 0, 'Matched', null]);
  assert.equal(reportSheets(r, 'x', 'y').length, 3);
});

test('special characters in Excel text are kept safe', needsReader, () => {
  const bytes = buildXlsx([{ name: 'A/B:C', rows: [['Note'], ['Tea & <snacks> "ok"']] }]);
  writeFileSync('/tmp/cashbook-esc.xlsx', bytes);
  const out = execFileSync('python3', ['-I', '-c', "import openpyxl; wb=openpyxl.load_workbook('/tmp/cashbook-esc.xlsx'); ws=wb.worksheets[0]; print(ws.title + '|' + ws['A2'].value)"]).toString().trim();
  assert.equal(out, 'A B C|Tea & <snacks> "ok"');
});

// ---- The actions, run against the trial backend ----

function setup() {
  const backend = checked(createLocalBackend());
  backend._reset();
  const store = makeStore(backend);
  const books = {};
  const logs = {};
  for (const u of ['jacquard', 'viscose']) {
    store.watchBook(u, (s) => (books[u] = s));
    store.watchLog(u, (s) => (logs[u] = s.items));
  }
  return { store, books, logs };
}

test('add, edit, bin and restore keep a history', async () => {
  const { store, books, logs } = setup();
  const today = todayIST();
  await store.saveSettings('jacquard', { openingBalance: 1000, startDate: today }, 'Gaurav');
  const id = await store.addEntry('jacquard', { date: today, type: 'out', amount: 120, category: 'Tea & food', note: '' }, 'Gaurav');
  let e = books.jacquard.entries.find((x) => x.id === id);
  assert.equal(e.by, 'Gaurav');
  assert.equal(typeof e.addedAt, 'number');
  await store.updateEntry('jacquard', e, { date: today, type: 'out', amount: 100, category: 'Tea & food', note: 'fixed' }, 'Dad');
  e = books.jacquard.entries.find((x) => x.id === id);
  assert.equal(e.amount, 100);
  assert.equal(e.editedBy, 'Dad');
  await store.binEntry('jacquard', e, 'Dad');
  assert.equal(books.jacquard.entries.find((x) => x.id === id).deleted, true);
  await store.restoreEntry('jacquard', books.jacquard.entries.find((x) => x.id === id), 'Gaurav');
  assert.equal(books.jacquard.entries.find((x) => x.id === id).deleted, false);
  assert.deepEqual(logs.jacquard.map((l) => l.action).sort(), ['add', 'delete', 'edit', 'restore', 'settings']);
});

test('photos are added, read back and removed with the entry', async () => {
  const { store, books } = setup();
  const today = todayIST();
  const id = await store.addEntry('viscose', { date: today, type: 'out', amount: 50, category: 'Repairs', note: '' }, 'Dad', 'data:image/jpeg;base64,AAA');
  assert.equal(books.viscose.entries[0].photo, true);
  assert.equal(await store.getPhoto('viscose', id), 'data:image/jpeg;base64,AAA');
  await store.updateEntry('viscose', books.viscose.entries[0], { amount: 50 }, 'Dad', null);
  assert.equal(books.viscose.entries[0].photo, false);
  assert.equal(await store.getPhoto('viscose', id), null);
});

test('a transfer shows in both books and changes together', async () => {
  const { store, books, logs } = setup();
  const today = todayIST();
  await store.addTransfer('jacquard', { direction: 'to', date: today, amount: 2000, note: 'for wages' }, 'Gaurav');
  const out = books.jacquard.entries[0];
  const inn = books.viscose.entries[0];
  assert.equal(out.type, 'out');
  assert.equal(out.category, 'Transfer to Viscose RFD');
  assert.equal(inn.type, 'in');
  assert.equal(inn.category, 'Transfer from Jacquard Saree');
  assert.equal(out.twinId, inn.id);
  assert.equal(inn.twinId, out.id);
  await store.updateTransfer('viscose', inn, { amount: 1500, date: today, note: 'less' }, 'Dad');
  assert.equal(books.jacquard.entries[0].amount, 1500);
  assert.equal(books.viscose.entries[0].amount, 1500);
  const twinLog = logs.jacquard.find((l) => l.action === 'edit');
  assert.equal(twinLog.before.category, 'Transfer to Viscose RFD');
  await store.binEntry('jacquard', books.jacquard.entries[0], 'Gaurav');
  assert.equal(books.jacquard.entries[0].deleted, true);
  assert.equal(books.viscose.entries[0].deleted, true);
  await store.addTransfer('jacquard', { direction: 'from', date: today, amount: 300, note: '' }, 'Gaurav');
  const back = books.jacquard.entries.find((e) => !e.deleted);
  assert.equal(back.type, 'in');
  assert.equal(back.category, 'Transfer from Viscose RFD');
});

test('count: today only, once; a difference can be balanced', async () => {
  const { store, books, logs } = setup();
  const today = todayIST();
  await store.saveSettings('jacquard', { openingBalance: 1000, startDate: today }, 'Gaurav');
  await assert.rejects(store.saveClose('jacquard', '2020-01-01', {}, 'Gaurav'), /not-today/);
  const day = { date: today, counts: { 500: 1 }, coins: 0, counted: 50000, expected: 100000, difference: -50000, noExpense: true };
  await store.saveClose('jacquard', today, day, 'Gaurav');
  await assert.rejects(store.saveClose('jacquard', today, day, 'Gaurav'), /already-counted/);
  const rec = books.jacquard.days[today];
  assert.equal(rec.by, 'Gaurav');
  const gap = gapNow(books.jacquard.entries, books.jacquard.settings, today, rec);
  assert.equal(gap, -50000);
  await store.fixDifference('jacquard', today, gap, 'paid labour, not written', 'Gaurav');
  const fix = books.jacquard.entries[0];
  assert.equal(fix.category, 'Cash short');
  assert.equal(fix.type, 'out');
  assert.equal(fix.amount, 500);
  assert.equal(books.jacquard.days[today].reason, 'paid labour, not written');
  assert.equal(books.jacquard.days[today].counted, 50000); // the count itself is unchanged
  assert.equal(gapNow(books.jacquard.entries, books.jacquard.settings, today, books.jacquard.days[today]), 0);
  assert.ok(logs.jacquard.some((l) => l.action === 'fix') && logs.jacquard.some((l) => l.action === 'count'));
});

// ---- Category lists ----
import { categoryLists, activeNames, withCategory, setActive } from '../src/lib/categories.js';

test('category lists start with the usual ones plus categories already used', () => {
  const used = [{ type: 'out', category: 'Diesel' }, { type: 'out', category: 'wages' }, { type: 'out', category: 'Transfer to X', transferId: 't' }];
  const l = categoryLists(null, used);
  assert.ok(l.out.some((c) => c.name === 'Diesel' && c.active));
  assert.equal(l.out.filter((c) => c.name.toLowerCase() === 'wages').length, 1); // no duplicate in another case
  assert.ok(!l.out.some((c) => c.name.startsWith('Transfer')));
  assert.ok(l.in.some((c) => c.name === 'Cash sales'));
});

test('saved lists keep their order and switched-off categories', () => {
  const saved = { in: [{ name: 'Cash sales', active: true }], out: [{ name: 'Tea & food', active: false }, { name: 'Wages', active: true }] };
  const l = categoryLists(saved, [{ type: 'out', category: 'Tea & food' }]);
  // Given to supervisor is always offered (the supervisor cash book counts from it).
  assert.deepEqual(l.out.map((c) => c.name), ['Tea & food', 'Wages', 'Given to supervisor']);
  assert.deepEqual(activeNames(l, 'out'), ['Wages', 'Given to supervisor']);
  assert.deepEqual(l.in.map((c) => c.name), ['Cash sales']);
});

test('add and switch categories on and off', () => {
  const l = categoryLists({ in: [], out: [{ name: 'Wages', active: true }, { name: 'Tea & food', active: false }] });
  let r = withCategory(l, 'out', '  Diesel ');
  assert.deepEqual(r.change, { type: 'out', name: 'Diesel', change: 'added' });
  assert.deepEqual(activeNames(r.lists, 'out'), ['Wages', 'Given to supervisor', 'Diesel']);
  assert.equal(activeNames(l, 'out').length, 2); // the original list is not changed
  r = withCategory(l, 'out', 'tea & FOOD');
  assert.deepEqual(r.change, { type: 'out', name: 'Tea & food', change: 'on' });
  assert.equal(withCategory(l, 'out', 'wages').change, null);
  r = setActive(l, 'out', 'Wages', false);
  assert.deepEqual(r.change, { type: 'out', name: 'Wages', change: 'off' });
  assert.deepEqual(activeNames(r.lists, 'out'), ['Given to supervisor']);
  assert.equal(setActive(l, 'out', 'Wages', true).change, null);
  assert.equal(describeLog({ action: 'category', type: 'out', name: 'Diesel', change: 'added', by: 'Dad' }), 'Dad added the category Diesel (cash out)');
  assert.equal(describeLog({ action: 'category', type: 'in', name: 'Scrap sale', change: 'off', by: 'Gaurav' }), 'Gaurav switched off the category Scrap sale (cash in)');
});

test('category lists are saved per unit with a history line', async () => {
  const { store, books, logs } = setup();
  const l = categoryLists(null, []);
  const r = setActive(l, 'out', 'Electricity', false);
  await store.saveCategories('jacquard', r.lists, 'Gaurav', r.change);
  assert.equal(books.jacquard.categories.out.find((c) => c.name === 'Electricity').active, false);
  assert.equal(books.viscose.categories, null);
  assert.equal(logs.jacquard[0].action, 'category');
  await store.saveCategories('jacquard', r.lists, 'Gaurav', null); // nothing changed: nothing written
  assert.equal(logs.jacquard.length, 1);
});

// ---- Two-sided cash book ----

const cbSettings = { openingBalance: 1000, startDate: '2026-12-01' };
const cbEntries = [
  { id: 'a', date: '2026-12-01', type: 'in', amount: 500, category: 'Cash sales', addedAt: 10 },
  { id: 'b', date: '2026-12-01', type: 'out', amount: 200, category: 'Wages', addedAt: 20 },
  { id: 'c', date: '2026-12-01', type: 'out', amount: 50, category: 'Tea & food', addedAt: 30 },
  { id: 'd', date: '2026-12-03', type: 'in', amount: 100, category: 'Scrap sale', addedAt: 40 },
  { id: 'e', date: '2026-11-30', type: 'in', amount: 9999, category: 'Old', addedAt: 1 },
];





// ---- Accounting list (one list: In, Out, Balance; newest first) ----
import { ledgerList } from '../src/lib/ledger.js';
import { listSheets, listWorkbook } from '../src/lib/report.js';
import { ddmm, lastDayOfMonth } from '../src/lib/dates.js';

const lsSettings = { openingBalance: 1000, startDate: '2026-12-01' };
const lsEntries = [
  { id: 'a', date: '2026-12-01', type: 'in', amount: 500, category: 'Cash sales', createdAt: 1 },
  { id: 'b', date: '2026-12-01', type: 'out', amount: 200, category: 'Wages', createdAt: 2 },
  { id: 'c', date: '2026-12-02', type: 'out', amount: 100, category: 'Tea & food', createdAt: 3 },
  { id: 'd', date: '2026-12-03', type: 'in', amount: 50, category: 'Scrap sale', createdAt: 4 },
  { id: 'old', date: '2026-11-30', type: 'in', amount: 9999, category: 'x', createdAt: 0 },
];

test('register: newest first, balance after every entry', () => {
  const l = ledgerList(lsEntries, lsSettings, { from: '2026-12-01', to: '2026-12-03' });
  assert.deepEqual(l.rows.map((r) => r.entry.id), ['d', 'c', 'b', 'a']);
  assert.deepEqual(l.rows.map((r) => r.balance), [125000, 120000, 130000, 150000]);
  assert.equal(l.opening, 100000);
  assert.equal(l.closing, 125000);
  assert.equal(l.totalIn, 55000);
  assert.equal(l.totalOut, 30000);
});

test('register: a later start keeps the real opening balance', () => {
  const l = ledgerList(lsEntries, lsSettings, { from: '2026-12-02', to: '2026-12-02' });
  assert.equal(l.opening, 130000);
  assert.deepEqual(l.rows.map((r) => r.entry.id), ['c']);
  assert.equal(l.closing, 120000);
  assert.equal(ledgerList(lsEntries, lsSettings, { from: '2026-11-01', to: '2026-11-30' }).empty, true);
  assert.equal(ledgerList(lsEntries, lsSettings, { from: '2026-11-15', to: '2026-12-01' }).from, '2026-12-01');
});

test('register filters hide rows but keep true balances', () => {
  const out = ledgerList(lsEntries, lsSettings, { from: '2026-12-01', to: '2026-12-03', type: 'out' });
  assert.deepEqual(out.rows.map((r) => [r.entry.id, r.balance]), [['c', 120000], ['b', 130000]]);
  assert.equal(out.totalIn, 0);
  assert.equal(out.totalOut, 30000);
  assert.equal(out.closing, 125000);
  assert.deepEqual(out.categories, ['Tea & food', 'Wages']);
  const wages = ledgerList(lsEntries, lsSettings, { from: '2026-12-01', to: '2026-12-03', category: 'Wages' });
  assert.deepEqual(wages.rows.map((r) => r.entry.id), ['b']);
  assert.ok(wages.categories.includes('Cash sales'));
});

test('date helpers for the register', () => {
  assert.equal(ddmm('2026-12-07'), '07/12');
  assert.equal(lastDayOfMonth('2026-02'), '2026-02-28');
  assert.equal(lastDayOfMonth('2028-02'), '2028-02-29');
});

test('register Excel: same order as the screen, with balances', needsReader, () => {
  const l = ledgerList(lsEntries, lsSettings, { from: '2026-12-01', to: '2026-12-03' });
  assert.equal(listSheets(l, 'Jacquard Saree', 'x')[0].name, 'Cash book');
  writeFileSync('/tmp/cashbook-list.xlsx', listWorkbook(l, 'Jacquard Saree', '1 Dec 2026 to 3 Dec 2026'));
  const out = execFileSync('python3', ['-I', '-c', `
import openpyxl, json
ws = openpyxl.load_workbook('/tmp/cashbook-list.xlsx')['Cash book']
rows = [[c.value for c in r] for r in ws.iter_rows()]
print(json.dumps(rows))
`]).toString();
  const rows = JSON.parse(out);
  assert.deepEqual(rows[3].slice(0, 7), ['Date', 'Time added', 'Particulars', 'Note', 'Cash in', 'Cash out', 'Balance']);
  assert.deepEqual([rows[4][0], rows[4][6]], ['Closing balance', 1250]);
  assert.deepEqual([rows[5][0], rows[5][2], rows[5][4], rows[5][6]], ['03-12-2026', 'Scrap sale', 50, 1250]);
  assert.deepEqual([rows[8][0], rows[8][2], rows[8][4], rows[8][6]], ['01-12-2026', 'Cash sales', 500, 1500]);
  assert.deepEqual([rows[9][0], rows[9][6]], ['Opening balance', 1000]);
  assert.deepEqual([rows[11][0], rows[11][4], rows[11][5]], ['Total', 550, 300]);
});

test('entries deleted to the bin count nowhere (the web app\'s Cash book page counted them)', () => {
  const book = [
    { id: 'a', date: '2026-12-01', type: 'in', amount: 1000, category: 'Bank withdrawal', createdAt: 1 },
    { id: 'b', date: '2026-12-02', type: 'out', amount: 300, category: 'Repairs', createdAt: 2 },
    { id: 'c', date: '2026-12-02', type: 'out', amount: 900, category: 'Repairs', createdAt: 3, deleted: true },
  ];
  const settings = { openingBalance: 0, startDate: '2026-12-01' };
  assert.deepEqual(liveEntries(book).map((e) => e.id), ['a', 'b']);
  assert.deepEqual(liveEntries(undefined), []);
  const list = ledgerList(liveEntries(book), settings, { from: '2026-12-01', to: '2026-12-31' });
  assert.equal(list.closing, 70000);
  assert.equal(list.rows.length, 2);
  // What the page showed before: the deleted entry in the list and the balance.
  assert.equal(ledgerList(book, settings, { from: '2026-12-01', to: '2026-12-31' }).closing, -20000);
});

test('supervisor cash: given minus spent', async () => {
  const { supCash, isSupGive } = await import('../src/lib/ledger.js');
  const entries = [
    { type: 'out', amount: 2000, category: 'Given to supervisor' },
    { type: 'out', amount: 500, category: 'given to Supervisor ' },
    { type: 'out', amount: 900, category: 'Given to supervisor', deleted: true },
    { type: 'out', amount: 100, category: 'Tea & food' },
  ];
  const s = supCash(entries, [{ amount: 300 }, { amount: 50.5 }, { amount: 10, deleted: true }]);
  assert.deepEqual(s, { given: 250000, spent: 35050, left: 214950 });
  assert.equal(isSupGive({ type: 'out', category: 'Given to supervisor', transferId: 't' }), false);
});
