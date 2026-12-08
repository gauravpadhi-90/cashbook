import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonths, emiSchedule, emiFigures, emiFor, ccFigures, simpleFigures, loanFigures, loanDay, dueSoon, loanList, isClosed, yearlyRate,
  gstOf, yearlyCost,
} from '../src/lib/loans.js';
import { pnlDay, pnlFor, FROM_START } from '../src/lib/pnl.js';
import { createLocalBackend } from '../src/store/backend-local.js';
import { makePnlStore } from '../src/store/pnlActions.js';
import { describeSalaryLog } from '../src/store/salaryActions.js';
import { checked, closeCheck } from './firestore-check.js';

after(() => closeCheck());

const TODAY = '2026-12-08';
const hdfc = {
  id: 'l-1',
  kind: 'loan',
  type: 'emi',
  name: 'HDFC machine',
  balance: 100000,
  asOf: '2026-11-20',
  rate: 12,
  emi: 10000,
  next: '2026-12-05',
  events: {
    o1: { type: 'outstanding', date: '2026-12-08', amount: 91500, into: 'last' },
    p1: { type: 'part', date: '2027-01-20', amount: 20000 },
    r1: { type: 'rate', date: '2027-02-01', rate: 10, emi: 9000 },
  },
};

test('months and EMIs', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2026-12-31', 2), '2027-02-28');
  assert.equal(addMonths('2026-12-05', 13), '2028-01-05');
  assert.equal(emiFor(100000, 12, 12), 8885);
  assert.equal(emiFor(60000, 0, 12), 5000);
  assert.equal(emiFor(0, 12, 12), 0);
});

test('EMI loan: auto-debit, interest and principal, the bank outstanding into last month, part payment and a rate change', () => {
  const s = emiSchedule(hdfc, TODAY);
  const first = s.rows[0];
  assert.deepEqual([first.date, first.kind, first.interest, first.principal, first.balance, first.future], ['2026-12-05', 'emi', 100000, 900000, 9100000, false]);
  const adj = s.rows[1];
  assert.deepEqual([adj.kind, adj.interest, adj.month, adj.balance], ['adjust', 50000, '2026-11', 9150000]); // ₹500 more than the app worked out
  assert.equal(s.rows[2].interest, 91500); // from the bank's figure on
  assert.equal(s.rows[3].kind, 'part');
  assert.equal(s.rows[3].balance, 6241500);
  assert.equal(s.rows[5].interest, 52013); // 10% from February
  assert.equal(s.rows[5].amount, 900000); // the new EMI
  const last = s.rows[s.rows.length - 1];
  assert.deepEqual([last.date, last.amount, last.balance], ['2027-09-05', 156405, 0]);
  const f = emiFigures(hdfc, TODAY);
  assert.equal(f.balance, 9150000);
  assert.equal(f.next.date, '2027-01-05');
  assert.equal(f.emisLeft, 9);
  assert.equal(f.end, '2027-09-05');
  assert.equal(f.interest['2026-11'], 50000);
  assert.equal(f.interest['2026-12'], 100000);
  assert.equal(f.principal['2026-12'], 900000);
  assert.deepEqual(f.principalOn, { '2027-01-20': 2000000 });
  // into this month instead
  const thisMonth = emiFigures({ ...hdfc, events: { o1: { ...hdfc.events.o1, into: 'this' } } }, TODAY);
  assert.equal(thisMonth.interest['2026-12'], 150000);
  assert.equal(thisMonth.interest['2026-11'], undefined);
});

test('EMI loan: a bounced EMI stays due until it is marked paid; the last of the EMIs left clears the balance', () => {
  const bike = { type: 'emi', name: 'Bike', balance: 50000, asOf: '2026-10-01', rate: 0, emi: 5000, next: '2026-10-10', left: 10, events: { b1: { type: 'bounce', date: '2026-11-10' } } };
  let f = emiFigures(bike, TODAY);
  assert.equal(f.balance, 4500000);
  assert.deepEqual(f.overdue.map((r) => r.date), ['2026-11-10']);
  assert.equal(f.end, '2027-07-10');
  assert.equal(f.rows.slice(-1)[0].amount, 1000000); // the missed EMI comes at the end if never paid
  f = emiFigures({ ...bike, events: { ...bike.events, l1: { type: 'late', date: '2026-11-15', emi: '2026-11-10' } } }, TODAY);
  assert.equal(f.balance, 4000000);
  assert.equal(f.overdue.length, 0);
  assert.equal(f.rows.slice(-1)[0].amount, 500000);
  // an EMI smaller than the month's interest never repays: flagged
  assert.equal(emiFigures({ type: 'emi', balance: 100000, asOf: '2026-12-01', rate: 24, emi: 1000, next: '2026-12-10' }, TODAY).tooSmall, true);
});

test('CC / OD typed by hand; gold and hand loans by the day', () => {
  const cc = { type: 'cc', name: 'TMB OD', limit: 500000, rate: 11, events: { u1: { type: 'used', date: '2026-12-01', amount: 320000 }, u2: { type: 'used', date: '2026-12-06', amount: 350000 }, i1: { type: 'interest', month: '2026-11', amount: 3100 } } };
  const c = ccFigures(cc, TODAY);
  assert.deepEqual([c.balance, c.usedOn, c.limit, c.interest['2026-11']], [35000000, '2026-12-06', 50000000, 310000]);
  const gold = { type: 'gold', name: 'Gold', amount: 100000, rate: 9.125, date: '2026-12-01', due: '2027-12-01', grams: 20, events: { x: { type: 'pay', date: '2026-12-05', principal: 10000, interest: 50 } } };
  const g = simpleFigures(gold, TODAY);
  assert.equal(g.daily['2026-12-05'], 2500); // ₹25 a day on ₹1 lakh
  assert.equal(g.daily['2026-12-06'], 2250); // after ₹10,000 repaid
  assert.deepEqual([g.balance, g.accrued, g.interestDue, g.toClear], [9000000, 19250, 14250, 9014250]);
  const hand = { type: 'hand', name: 'Uncle', amount: 50000, rate: 1, rateUnit: 'month', date: '2026-12-01', events: { m: { type: 'more', date: '2026-12-03', amount: 10000 } } };
  assert.equal(yearlyRate(hand), 12);
  const h = simpleFigures(hand, TODAY);
  assert.deepEqual([h.daily['2026-12-03'], h.daily['2026-12-04'], h.balance], [1644, 1973, 6000000]);
  assert.equal(simpleFigures({ ...hand, rate: 0 }, TODAY).accrued, 0);
});

test('loan interest and principal of one day; what is due soon; closed loans', () => {
  const cc = { type: 'cc', name: 'TMB OD', events: { i1: { type: 'interest', month: '2026-11', amount: 3100 } } };
  const gold = { type: 'gold', name: 'Gold', amount: 100000, rate: 9.125, date: '2026-12-01', due: '2026-12-20', events: {} };
  const loans = [hdfc, cc, gold];
  const figs = loans.map((l) => loanFigures(l, TODAY));
  const d = loanDay(loans, figs, '2026-12-02');
  assert.deepEqual(d.interest.map((x) => [x.name, x.amount]), [['HDFC machine', 3226], ['Gold', 2500]]); // ₹1,000 ÷ 31 days
  assert.deepEqual(d.principal.map((x) => [x.name, x.amount]), [['HDFC machine', 29032]]);
  assert.deepEqual(loanDay(loans, figs, '2026-11-25').interest.map((x) => [x.name, x.amount]), [['HDFC machine', 1667], ['TMB OD', 10333]]);
  const due = dueSoon(loans, figs, TODAY, 30);
  assert.deepEqual(due.map((x) => [x.loan.name, x.date, x.what]), [['Gold', '2026-12-20', 'Gold loan due'], ['HDFC machine', '2027-01-05', 'EMI']]);
  assert.equal(isClosed({}, { kind: 'emi', balance: 0, overdue: [] }), true);
  assert.equal(isClosed({}, figs[0]), false);
  assert.deepEqual(loanList([{ kind: 'loan', name: 'B', order: 2 }, { kind: 'bank' }, { kind: 'loan', name: 'A', order: 1 }, { kind: 'loan', name: 'C', removed: true }]).map((x) => x.name), ['A', 'B']);
});

// The P&L three ways.
const base = {
  startDate: '2026-12-01',
  today: TODAY,
  machines: { m1: { name: 'F1', designs: [{ from: '2026-11-01', designId: 'd1' }] } },
  designs: { d1: { name: 'Butta', rate: 19 } },
  prices: { d1: [{ from: FROM_START, amount: 40 }] },
  workers: [{ id: 'w1', name: 'Shanker', kind: 'meter' }],
  workerPay: {},
  days: { '2026-12-02': { meters: { m1: { w1: 31 } }, reading: 100 }, '2026-12-03': { reading: 110 } },
  expenses: [{ id: 'e1', name: 'Rent', heading: 'Fixed expenses', how: 'month', history: [{ from: FROM_START, amount: 31000 }] }],
  entries: [],
  bank: [],
  categories: {},
  powerRates: [],
  loans: [hdfc],
};

test('P&L without loans, with interest, and with interest and principal', () => {
  const none = pnlDay({ ...base, loanView: 'none' }, '2026-12-02');
  const int = pnlDay({ ...base, loanView: 'interest' }, '2026-12-02');
  const all = pnlDay({ ...base, loanView: 'all' }, '2026-12-02');
  // earning 31 m × ₹40 = ₹1,240; wages ₹589; rent ₹1,000; electricity 10 × ₹200 = ₹2,000
  assert.equal(none.result, 124000 - 58900 - 100000 - 200000);
  assert.equal(int.result, none.result - 3226);
  assert.equal(all.result, none.result - 3226 - 29032);
  assert.deepEqual(none.results, int.results); // every view carries all three
  assert.deepEqual(none.results, { none: none.result, interest: int.result, all: all.result });
  assert.equal(none.groups.some((g) => g.key === 'loanint'), false);
  assert.deepEqual(int.groups.filter((g) => g.key.startsWith('loan')).map((g) => g.label), ['Loan interest']);
  assert.deepEqual(all.groups.filter((g) => g.key.startsWith('loan')).map((g) => [g.label, g.total]), [['Loan interest', 3226], ['Loan principal', 29032]]);
  const month = pnlFor({ ...base, loanView: 'all' }, '2026-12-01', '2026-12-31');
  assert.deepEqual(month.order.slice(-2), ['Loan interest', 'Loan principal']);
  assert.equal(month.totals.results.all, month.totals.result);
  assert.equal(month.totals.results.none - month.totals.results.interest, month.totals.loan.interest);
});

test('credit card loan: the rate a month, 18% GST on each EMI’s interest', () => {
  const card = { type: 'card', name: 'HDFC card loan', balance: 100000, asOf: '2026-11-20', rate: 1.25, rateUnit: 'month', emi: 5000, next: '2026-12-10', left: 24, gst: 18, events: {} };
  const f = loanFigures(card, '2026-12-15');
  assert.equal(f.kind, 'emi');
  const first = f.rows.find((r) => r.kind === 'emi');
  // 1.25% a month of ₹1,00,000 = ₹1,250 interest, ₹225 GST; the EMI repays ₹3,750
  assert.deepEqual([first.interest, first.gst, first.principal, first.balance, first.amount], [125000, 22500, 375000, 9625000, 500000]);
  assert.equal(f.next.date, '2027-01-10');
  assert.equal(f.next.gst, Math.round(f.next.interest * 0.18));
  assert.deepEqual([f.interest['2026-12'], f.gst['2026-12']], [125000, 22500]);
  assert.deepEqual(f.rateNow, { rate: 1.25, unit: 'month' });
  // The P&L: the GST is its own line next to the interest
  const day = loanDay([card], [f], '2026-12-15');
  assert.deepEqual(day.interest.map((x) => [x.name, x.amount]), [['HDFC card loan', Math.round(125000 / 31)], ['HDFC card loan · GST', Math.round(22500 / 31)]]);
  assert.deepEqual(day.principal.map((x) => x.amount), [Math.round(375000 / 31)]);
  // Keep aside: the EMI with its GST
  const due = dueSoon([card], [f], '2026-12-15', 30);
  assert.deepEqual(due.map((x) => [x.date, x.amount, x.gst, x.what]), [['2027-01-10', f.next.amount + f.next.gst, f.next.gst, 'EMI']]);
  // A rate change typed a month: 1% a month from 20 Dec
  const changed = loanFigures({ ...card, events: { r: { type: 'rate', date: '2026-12-20', rate: 1, unit: 'month' } } }, '2026-12-25');
  const jan = changed.rows.find((r) => r.kind === 'emi' && r.date === '2027-01-10');
  assert.deepEqual([jan.interest, jan.gst], [96250, 17325]);
  assert.deepEqual(changed.rateNow, { rate: 1, unit: 'month' });
  // The same loan typed as 15% a year comes to the same
  assert.equal(loanFigures({ ...card, rate: 15, rateUnit: 'year' }, '2026-12-15').rows[0].interest, 125000);
  // What it costs in a year with GST; GST only on card loans; 18% unless typed
  assert.equal(yearlyCost(1.25, 'month', 18), 17.7);
  assert.equal(yearlyCost(15, 'year', 18), 17.7);
  assert.equal(yearlyCost(11, 'year'), 11);
  assert.equal(gstOf({ ...card, gst: undefined }), 18);
  assert.equal(gstOf({ ...card, gst: 0 }), 0);
  assert.equal(gstOf({ ...card, type: 'emi' }), 0);
  assert.equal(emiFigures({ ...card, type: 'emi', rate: 15, rateUnit: undefined }, '2026-12-15').rows[0].gst, 0);
  // EMI with a month rate: work it out as a year
  assert.equal(emiFor(100000, 1.25 * 12, 24), emiFor(100000, 15, 24));
});

test('P&L with a credit card loan: its GST counts with the interest', () => {
  const card = { id: 'l-9', kind: 'loan', type: 'card', name: 'Card loan', balance: 31000, asOf: '2026-11-25', rate: 12, rateUnit: 'year', emi: 3100, next: '2026-12-01', events: {} };
  const none = pnlDay({ ...base, loans: [card], loanView: 'none' }, '2026-12-02');
  const int = pnlDay({ ...base, loans: [card], loanView: 'interest' }, '2026-12-02');
  // 1% of ₹31,000 = ₹310 interest in December (₹10 a day) + 18% GST (₹55.80, ₹1.80 a day)
  assert.equal(none.result - int.result, 1000 + 180);
  const g = int.groups.find((x) => x.key === 'loanint');
  assert.deepEqual(g.items.map((x) => [x.name, x.amount]), [['Card loan', 1000], ['Card loan · GST', 180]]);
  assert.equal(describeSalaryLog({ action: 'pnl-loan-event', name: 'Card loan', event: { type: 'rate', date: '2026-12-20', rate: 1, unit: 'month' }, by: 'Gaurav' }), 'Gaurav changed the rate of Card loan to 1% a month from 2026-12-20');
  assert.equal(describeSalaryLog({ action: 'pnl-loan-add', name: 'Card loan', type: 'card', by: 'Gaurav' }), 'Gaurav added the loan Card loan (Credit card loan)');
});

test('loan reminders on today’s page', () => {
  const soon = { type: 'emi', name: 'Car', balance: 300000, asOf: '2026-11-01', rate: 9, emi: 9000, next: '2026-12-10', events: {} };
  const bounced = { type: 'emi', name: 'Bike', balance: 50000, asOf: '2026-10-01', rate: 0, emi: 5000, next: '2026-10-10', events: { b: { type: 'bounce', date: '2026-11-10' } } };
  const cc = { type: 'cc', name: 'TMB OD', asOf: '2026-10-01', events: {} };
  const withEmi = [...base.expenses, { id: 'e2', name: 'Loom EMI', heading: 'EMI', how: 'month', history: [{ from: FROM_START, amount: 9000 }] }];
  const d = pnlDay({ ...base, days: { ...base.days, [TODAY]: { reading: 120 } }, loans: [soon, bounced, cc], expenses: withEmi }, TODAY);
  const t = d.warnings.map((w) => w.text);
  assert.ok(t.some((x) => x.startsWith('EMI in 2 days: Car ₹9,000 on 10 Dec')), t.join('\n'));
  assert.ok(t.some((x) => x.startsWith('EMI of 10 Nov not paid: Bike ₹5,000')));
  assert.ok(t.some((x) => x.startsWith('The expense list still has EMIs')));
  assert.ok(t.some((x) => x.startsWith('No interest typed for TMB OD for last month')));
  assert.equal(pnlDay({ ...base, loans: [soon] }, '2026-12-02').warnings.some((w) => w.text.startsWith('EMI')), false); // only on today's page
});

test('P&L store: loans, their entries and your own links, each with a history line', async () => {
  const backend = checked(createLocalBackend());
  backend._reset();
  const p = makePnlStore(backend);
  let docs = {};
  backend.watchCol(['salary', 'jacquard', 'pnl'], (st) => {
    docs = {};
    for (const it of st.items) docs[it.id] = it;
  });
  let log = [];
  backend.watchCol(['salary', 'jacquard', 'log'], (st) => (log = st.items));
  const id = await p.addLoan({ type: 'emi', name: 'HDFC machine', lender: 'HDFC', balance: 100000, asOf: '2026-11-20', rate: 12, emi: 10000, next: '2026-12-05' }, 'Gaurav');
  assert.ok(id.startsWith('l-'));
  assert.equal(docs[id].kind, 'loan');
  await p.addLoanEvent(docs[id], { type: 'outstanding', date: TODAY, amount: 91500, into: 'last' }, 'Gaurav');
  await p.addLoanEvent(docs[id], { type: 'part', date: '2027-01-20', amount: 20000 }, 'Gaurav');
  const evs = Object.values(docs[id].events);
  assert.equal(evs.length, 2);
  const f = emiFigures(docs[id], TODAY);
  assert.equal(f.balance, 9150000);
  const partId = Object.entries(docs[id].events).find(([, e]) => e.type === 'part')[0];
  await p.removeLoanEvent(docs[id], partId, 'Gaurav');
  assert.equal(Object.keys(docs[id].events).length, 1);
  await p.editLoan(docs[id], { name: 'HDFC loom loan', rate: 12 }, 'Gaurav');
  assert.equal(docs[id].name, 'HDFC loom loan');
  await p.addLoanEvent(docs[id], { type: 'bounce', date: '2026-12-05' }, 'Gaurav');
  await p.closeLoan(docs[id], TODAY, 'Gaurav');
  assert.equal(docs[id].closed, TODAY);
  await p.removeLoan(docs[id], 'Gaurav');
  assert.equal(docs[id].removed, true);

  await p.addLink({ name: 'Zari Watch', url: '192.168.1.5:8080' }, 'Gaurav');
  const links = docs.settings.links;
  const lid = Object.keys(links)[0];
  assert.equal(links[lid].url, 'http://192.168.1.5:8080');
  await p.removeLink({ id: lid, name: 'Zari Watch' }, 'Gaurav');
  assert.deepEqual(docs.settings.links, {});

  const words = log.map((it) => describeSalaryLog(it));
  assert.ok(words.every((w) => !w.endsWith('made a change')), words.join('\n'));
  assert.ok(words.includes('Gaurav added the loan HDFC machine (EMI loan)'));
  assert.ok(words.includes('Gaurav updated the outstanding of HDFC machine to ₹91,500 on 2026-12-08 (difference into last month’s interest)'));
  assert.ok(words.includes('Gaurav added the link Zari Watch'));
});
