import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readSheets, sniff, serialToDate } from '../src/lib/sheetread.js';
import {
  parseDate, parseAmount, readGrids, findInfo, pdfToGrid, pdfText, withIds, normText, matchName, rowView, inDateOrder, chainBreaks, catType, allCats,
} from '../src/lib/statement.js';

const fx = (n) => new Uint8Array(readFileSync(new URL('./fixtures/' + n, import.meta.url)));
const read = (n) => readGrids(readSheets(fx(n), n).sheets);

test('dates and amounts as banks write them', () => {
  for (const [v, want] of [
    ['01/12/2026', '2026-12-01'], ['1-12-26', '2026-12-01'], ['01.12.2026 10:22:11', '2026-12-01'], ['01 Dec 2026', '2026-12-01'],
    ['01-DEC-26', '2026-12-01'], ['2026-12-01', '2026-12-01'], ['Dec 01, 2026', '2026-12-01'], ['1st Dec 2026', '2026-12-01'],
    [46357, '2026-12-01'], ['31/02/2026', null], ['Balance', null], ['', null],
  ]) assert.equal(parseDate(v), want, String(v));
  assert.deepEqual(parseAmount('1,23,456.78'), { p: 12345678, side: null });
  assert.deepEqual(parseAmount('1,234.00 Cr'), { p: 123400, side: 'cr' });
  assert.deepEqual(parseAmount('Dr 50.5'), { p: 5050, side: 'dr' });
  assert.deepEqual(parseAmount('(500.00)'), { p: -50000, side: null });
  assert.deepEqual(parseAmount('500.00-'), { p: -50000, side: null });
  assert.deepEqual(parseAmount('₹ 1,000'), { p: 100000, side: null });
  assert.equal(parseAmount('-'), null);
  assert.equal(parseAmount('NEFT'), null);
  assert.equal(serialToDate(46357), '2026-12-01');
});

test('TMB old Excel: spread-out columns, newest first, long remarks, a wrapped remark', () => {
  assert.equal(sniff(fx('tmb.xls')), 'xls');
  const s = read('tmb.xls');
  assert.equal(s.rows.length, 240);
  assert.equal(s.info.bank, 'TMB');
  assert.equal(s.info.last4, '2345');
  assert.equal(s.info.card, false);
  assert.deepEqual(s.breaks, []); // every balance follows from the one before
  assert.equal(s.from, '2026-11-01');
  assert.equal(s.to, '2026-11-30');
  assert.equal(s.rows[0].text.startsWith('UPI/CR/400000000000/DGVCL'), true);
  assert.equal(s.opening, 25000000);
  const wrapped = s.rows.find((r) => r.text.includes('RAMESH TRA DERS') && r.text.includes('LONG NARRATION TEXT 236'));
  assert.ok(wrapped, 'the remark split over two rows is joined back');
  assert.equal(s.rows.every((r, i) => !i || s.rows[i - 1].date <= r.date), true);
});

test('HDFC Excel (.xlsx) with real dates, newest first; CSV; HTML saved as .xls', () => {
  const h = read('hdfc.xlsx');
  assert.equal(h.rows.length, 12);
  assert.equal(h.info.bank, 'HDFC');
  assert.equal(h.info.last4, '6789');
  assert.deepEqual([h.from, h.to], ['2026-12-01', '2026-12-12']);
  assert.deepEqual(h.breaks, []);
  assert.deepEqual(h.rows[0], { date: '2026-12-01', text: 'NEFT CR-ICIC0001234-ANIL PATEL', dr: 0, cr: 200000, bal: 1200000, ref: '0000000000' });
  const c = read('sbi.csv');
  assert.equal(c.info.bank, 'SBI');
  assert.equal(c.info.last4, '7890');
  assert.deepEqual(c.rows.map((r) => [r.date, r.dr, r.cr, r.bal]), [['2026-12-01', 0, 10000000, 15000000], ['2026-12-02', 1234050, 0, 13765950], ['2026-12-02', 1770, 0, 13764180]]);
  const x = read('html.xls');
  assert.equal(sniff(fx('html.xls')), 'html');
  assert.equal(x.info.bank, 'Bank of Baroda');
  assert.deepEqual(x.rows.map((r) => [r.text, r.dr, r.cr]), [['TO CASH', 500000, 0], ['BY NEFT & RTGS', 0, 1000000]]);
});

// PDFs are read with pdf.js, as on the phone.
const require = createRequire(import.meta.url);
async function pdfPages(bytes, password) {
  const pdf = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdf.GlobalWorkerOptions.workerSrc = pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
  const task = pdf.getDocument({ data: bytes.slice(), password, isEvalSupported: false, disableFontFace: true, verbosity: 0 });
  const doc = await task.promise.catch(async (e) => {
    await task.destroy();
    throw e;
  });
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const tc = await (await doc.getPage(i)).getTextContent();
    pages.push(tc.items.filter((it) => typeof it.str === 'string').map((it) => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || 8 })));
  }
  await task.destroy();
  return pages;
}

test('credit card bill PDF with a password: the bill and its rows', async () => {
  await assert.rejects(pdfPages(fx('card.pdf')), (e) => e.name === 'PasswordException' && e.code === 1);
  await assert.rejects(pdfPages(fx('card.pdf'), 'wrong'), (e) => e.name === 'PasswordException' && e.code === 2);
  const pages = await pdfPages(fx('card.pdf'), 'test1234');
  const s = readGrids([{ name: 'PDF', rows: pdfToGrid(pages) }]);
  const info = { ...s.info, ...findInfo(pdfText(pages)) };
  assert.equal(info.card, true);
  assert.equal(info.bank, 'HDFC');
  assert.equal(info.last4, '1234');
  assert.deepEqual(info.bill, { total: 1234500, min: 62000, due: '2027-01-04', date: '2026-12-15' });
  assert.deepEqual(s.rows.map((r) => [r.date, r.text, r.dr, r.cr]), [
    ['2026-11-17', 'AMAZON PAY INDIA', 129900, 0], ['2026-11-20', 'PAYMENT RECEIVED - THANK YOU', 0, 800000],
    ['2026-11-25', 'HDFC INSTA LOAN EMI 3/24', 500000, 0], ['2026-11-25', 'INTEREST ON EMI', 125000, 0], ['2026-11-25', 'IGST ON INTEREST', 22500, 0],
    ['2026-12-02', 'SWIGGY BANGALORE', 41050, 0], ['2026-12-02', 'SWIGGY BANGALORE', 41050, 0],
  ]);
  const ids = withIds('card1', s.rows).map((r) => r.id);
  assert.equal(new Set(ids).size, 7); // two equal Swiggy rows on one day stay two rows
  assert.deepEqual(withIds('card1', s.rows).map((r) => r.id), ids); // and the same again next time
});

test('OD account PDF: two-line header, Dr balances, wrapped remark, two pages', async () => {
  const pages = await pdfPages(fx('od.pdf'));
  const s = readGrids([{ name: 'PDF', rows: pdfToGrid(pages) }]);
  assert.equal(s.info.bank, 'TMB');
  assert.equal(s.info.last4, '7788');
  assert.deepEqual(s.rows.map((r) => [r.date, r.text, r.dr, r.cr, r.bal]), [
    ['2026-12-01', 'INT ON OD NOV 2026', 234500, 0, -20234500],
    ['2026-12-02', 'NEFT TO RAMESH TRADERS FOR YAR N PURCHASE', 5000000, 0, -25234500], // wrapped mid-word
    ['2026-12-03', 'BY CLG CHQ 123456 KRISHNA', 0, 7500000, -17734500],
    ['2026-12-05', 'SMS CHGS', 1770, 0, -17736270],
    ['2026-12-06', 'CASH DEPOSIT SELF', 0, 2000000, -15736270],
  ]);
  assert.deepEqual(s.breaks, []);
  assert.equal(s.opening, -20000000);
});

test('the same statement as Excel or PDF gives the same row ids; order by balance', () => {
  const rows = [{ date: '2026-12-01', text: 'A B', dr: 100, cr: 0, bal: 900 }];
  assert.equal(withIds('a', rows)[0].id, withIds('a', [{ ...rows[0], text: 'A   B wrapped differently' }])[0].id);
  // a day's rows listed the other way round
  const day = [
    { date: '2026-12-02', text: 'x', dr: 0, cr: 50, bal: 1150 },
    { date: '2026-12-02', text: 'y', dr: 100, cr: 0, bal: 1100 },
    { date: '2026-12-01', text: 'z', dr: 0, cr: 200, bal: 1200 },
  ];
  const fixed = inDateOrder(day);
  assert.deepEqual(fixed.map((r) => r.text), ['z', 'y', 'x']);
  assert.deepEqual(chainBreaks(fixed), []);
});

test('names remembered by the steady part of a remark; categories; guesses', () => {
  assert.equal(normText('UPI/DR/412345678901/DGVCL/SBIN0001234/dgvclpay@sbi/Payment'), 'UPI DR DGVCL SBIN DGVCLPAY SBI PAYMENT');
  const names = { 'DGVCL': 'DGVCL', 'UPI DR DGVCL SBIN DGVCLPAY SBI PAYMENT': 'DGVCL bill', 'KRISHNA YARN': 'Krishna Yarn' };
  assert.deepEqual(matchName(names, 'UPI DR DGVCL SBIN DGVCLPAY SBI PAYMENT'), { party: 'DGVCL bill', key: 'UPI DR DGVCL SBIN DGVCLPAY SBI PAYMENT' });
  assert.deepEqual(matchName(names, 'NEFT DGVCL REFUND'), { party: 'DGVCL', key: 'DGVCL' });
  assert.equal(matchName(names, 'DGVCLX'), null); // whole words only
  assert.deepEqual(matchName({ 'RAMESH TRADERS': 'Ramesh' }, 'NEFT TO RAMESH TRA DERS FOR YAR'), { party: 'Ramesh', key: 'RAMESH TRADERS' }); // wrapped mid-word
  assert.equal(matchName({ SBI: 'SBI' }, 'NEFT SBIN SBIX'), null); // short names only as whole words
  const group = { names, parties: { 'Krishna Yarn': { cat: 'Purchase' } } };
  assert.deepEqual(rowView({ text: 'BY TRANSFER-NEFT KRISHNA YARN', dr: 0, cr: 5 }, group), { party: 'Krishna Yarn', key: 'KRISHNA YARN', norm: 'BY TRANSFER NEFT KRISHNA YARN', cat: 'Purchase', guessed: false });
  assert.deepEqual(rowView({ text: 'ATM CASH WDL 4375', dr: 500, cr: 0 }, group).cat, 'Cash withdrawal');
  assert.equal(rowView({ text: 'ATM CASH WDL 4375', dr: 500, cr: 0 }, group).guessed, true);
  assert.equal(rowView({ text: 'ATM CASH WDL', dr: 500, cr: 0, cat: 'Personal' }, group).cat, 'Personal');
  assert.equal(catType('Trading'), 'move');
  assert.equal(catType('Yarn', { Yarn: { type: 'out' } }), 'out');
  assert.equal(allCats({ Yarn: { type: 'out' } }).out.includes('Yarn'), true);
});
