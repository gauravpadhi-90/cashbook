// Daily P&L for the jacquard unit, put together from what is already typed elsewhere:
// - the Salary app: meters on each machine, the design on it, wage rates, incentive, staff attendance
// - the DGVCL meter reading the supervisor types each morning on the Salary Sheet
// - the Cashbook: the jacquard unit's cash-outs, by category
// - the P&L app's own settings: prices per meter, the expense list, payments made by bank.
// Money is kept in paise while calculating, like the salary maths; people type rupees.
import { addDays, daysBetween, monthDays, monthKey, shiftMonth, shortDate } from './dates.js';
import { designOn, rateOn, meterValue, datesIn } from './salary.js';
import { toPaise, isSupGive } from './ledger.js';
import { loanFigures, loanDay, dueSoon } from './loans.js';
import { emiSeen } from './passbook.js';
import { passingOn, pasramiPaysOn, fmtInt, beamName } from './beams.js';
import { lastTypedDay, loomGaps } from './today.js';

// The P&L three ways: without any loan amount, with the loans' interest, or with interest and
// principal (the whole EMIs and repayments).
export const LOAN_VIEWS = { none: 'No loans', interest: 'Interest', all: 'Interest + principal' };

export const HEADINGS = ['Fixed salary', 'Daily salary', 'Fixed expenses', 'EMI'];
export const HOW = { month: 'Monthly', day: 'Daily', meter: 'Per meter', year: 'Yearly' };
export const HOW_UNIT = { month: 'a month', day: 'a day', meter: 'per meter', year: 'a year' };
export const HOW_NOTE = {
  month: 'divided by the days in that month',
  day: 'on each day the looms run',
  meter: '× the meters woven that day',
  year: 'divided by the days in that year',
};
// ₹ for each 1.0 the DGVCL reading goes up (from the August 2026 Excel: (next − this) × 200).
export const POWER_RATE = 200;
// A price or amount set "from the start" counts for every day.
export const FROM_START = '2000-01-01';

const r2 = (n) => Math.round(n * 100) / 100;
const shiftMonthKey = (mk, n) => shiftMonth(mk, n);
const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true });

// The amount on a date from a list of changes [{ from, amount }]: the latest change on or before it.
// null when nothing was set yet on that date.
export function amountOn(history, date) {
  let found = null;
  for (const h of history || []) {
    if (h && typeof h.from === 'string' && h.from <= date && (!found || h.from >= found.from)) found = h;
  }
  return found && typeof found.amount === 'number' && isFinite(found.amount) ? found.amount : null;
}

// The list with one more change (a change on the same date is replaced), oldest first.
export function withChange(history, from, amount) {
  const out = (history || []).filter((h) => h && h.from !== from).concat({ from, amount: Number(amount) });
  out.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  return out;
}

// Meters woven in a day on every machine (incentive meters are not production).
export function dayMeters(day) {
  let m = 0;
  for (const cells of Object.values((day && day.meters) || {})) for (const v of Object.values(cells || {})) m += meterValue(v);
  return r2(m);
}

// The first day the Salary app has anything on (the P&L starts there unless another date is set).
export function firstDataDate(days) {
  let first = null;
  for (const [date, day] of Object.entries(days || {})) {
    const any = dayMeters(day) > 0 || Object.keys((day && day.attendance) || {}).length > 0 || typeof (day && day.reading) === 'number';
    if (any && (!first || date < first)) first = date;
  }
  return first;
}

// Cashbook categories that are already counted elsewhere start switched off: pay and upad (the
// Salary app), electricity (the meter reading), rent, EMI and loans (the expense list), and money
// that only moves (bank deposits, party payments, transfers). Everything else counts.
const OFF_BY_DEFAULT = /salary|wage|upad|advance|electric|dgvcl|light bill|bank|deposit|party|rent|\bemi\b|loan|transfer/i;
export function categoryCounts(categories, name) {
  const v = categories && categories[name];
  if (typeof v === 'boolean') return v;
  return !OFF_BY_DEFAULT.test(String(name || ''));
}

const daysInYear = (date) => {
  const y = Number(date.slice(0, 4));
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365;
};

// Electricity units for each day from the DGVCL readings (days[date].reading), by the hour (the
// owner's ask, 22 Dec 2026: the reading is typed at a different time each day). Each reading keeps
// the time it was taken (days[date].checks.readingAt; older readings count as 9 AM). The units
// between two readings are shared out by the hours of each day, a day running from 9 AM to 9 AM
// the next morning, so readings typed at 9 AM give the same units as before. Days after the last
// reading get an estimate (the hourly use of up to 7 days before it) until the next reading comes.
// { date: { units, how: 'reading' | 'spread' | 'estimate' | 'down' | 'none', next? } }
const HOUR_MS = 3600000;
const DAY_FROM = 9; // a day's electricity counts from 9 AM
const windowStart = (date) => Date.parse(date + 'T0' + DAY_FROM + ':00:00+05:30');
const windowOf = (ms) => new Date(ms + 330 * 60000 - DAY_FROM * HOUR_MS).toISOString().slice(0, 10);

// When a reading was taken: the time saved with it, or 9 AM of its date (older readings, or a time
// that isn't on that date).
export function readingTime(day, date) {
  const at = Number(day && day.checks && day.checks.readingAt);
  const from = Date.parse(date + 'T00:00:00+05:30');
  return at >= from && at < from + 24 * HOUR_MS ? at : windowStart(date);
}

export function powerUnits(days, from, to) {
  const reads = Object.keys(days || {})
    .filter((d) => typeof (days[d] || {}).reading === 'number' && isFinite(days[d].reading))
    .map((d) => ({ date: d, r: days[d].reading, t: readingTime(days[d], d) }))
    .sort((x, y) => x.t - y.t);
  const per = {}; // window date -> { units, hrs, how, next }
  const rank = { reading: 1, spread: 2, down: 3 };
  for (let i = 0; i + 1 < reads.length; i++) {
    const a = reads[i];
    const b = reads[i + 1];
    const hours = (b.t - a.t) / HOUR_MS;
    if (!(hours > 0)) continue;
    const diff = b.r - a.r;
    const rate = diff < 0 ? 0 : diff / hours;
    const how = diff < 0 ? 'down' : hours > 36 ? 'spread' : 'reading';
    for (let st = a.t; st < b.t; ) {
      const d = windowOf(st);
      const end = Math.min(windowStart(addDays(d, 1)), b.t);
      const h = (end - st) / HOUR_MS;
      const p = (per[d] = per[d] || { units: 0, hrs: 0, how: 'reading', next: b.date });
      p.units += rate * h;
      p.hrs += h;
      if (rank[how] > rank[p.how]) p.how = how;
      p.next = b.date;
      st = end;
    }
  }
  const lastRead = reads.length ? reads[reads.length - 1] : null;
  const last = lastRead ? lastRead.date : null;
  const lastWin = lastRead ? windowOf(lastRead.t) : null;
  // The hourly use of the 7 days before the last reading (days the meter went down left out).
  let avgDay = null;
  if (lastRead) {
    let u = 0;
    let h = 0;
    for (let k = 0; k <= 7; k++) {
      const p = per[addDays(lastWin, -k)];
      if (p && p.how !== 'down') {
        u += p.units;
        h += p.hrs;
      }
    }
    if (h > 0) avgDay = (u / h) * 24;
  }
  const out = {};
  for (const d of datesIn(from, to)) {
    const p = per[d];
    if (p && p.hrs >= 23.99) out[d] = p.how === 'down' ? { units: 0, how: 'down', next: p.next } : { units: r2(p.units), how: p.how, next: p.next };
    else if (last && d >= lastWin) {
      // After the last reading: what the meter showed so far that day, the rest an estimate.
      const got = p ? p.units : 0;
      const hrs = p ? p.hrs : 0;
      if (avgDay !== null) out[d] = { units: r2(got + (avgDay * (24 - hrs)) / 24), how: 'estimate', last };
      else out[d] = hrs > 0 ? { units: r2(got), how: 'estimate', last } : { units: 0, how: 'none', last };
    } else if (p && p.hrs > 0) {
      // Before the first reading of the day's hours: the hours the readings cover, made up to a day.
      out[d] = p.how === 'down' ? { units: 0, how: 'down', next: p.next } : { units: r2((p.units * 24) / p.hrs), how: 'spread', next: p.next };
    } else out[d] = { units: 0, how: 'none' };
  }
  return out;
}

// The first and last date each worker has attendance marked. Someone whose marks start later than
// everyone else's joined later, so his monthly salary counts from his first marked day; staff who
// left (switched off in the Salary app) count up to their last marked day.
function markRange(days) {
  const first = {};
  const last = {};
  let firstAny = null;
  for (const [date, day] of Object.entries(days || {})) {
    for (const [w, a] of Object.entries((day && day.attendance) || {})) {
      if (a !== 'P' && a !== 'H' && a !== 'A') continue;
      if (!first[w] || date < first[w]) first[w] = date;
      if (!last[w] || date > last[w]) last[w] = date;
      if (!firstAny || date < firstAny) firstAny = date;
    }
  }
  return { first, last, firstAny };
}

// The order the cost headings show in: meter wages, the list's headings (the usual four first),
// electricity, cash expenses, payments by bank.
export function headingOrder(expenses) {
  const extra = new Set();
  for (const it of expenses || []) if (it.heading && !HEADINGS.includes(it.heading)) extra.add(it.heading);
  return HEADINGS.concat([...extra].sort((a, b) => a.localeCompare(b)));
}

function prepare(input) {
  const workers = input.workers || [];
  const workerById = {};
  for (const w of workers) workerById[w.id] = w;
  const cash = {};
  for (const e of input.entries || []) {
    if (e.type !== 'out' || e.deleted || e.transferId || !e.date || isSupGive(e)) continue;
    (cash[e.date] = cash[e.date] || []).push(e);
  }
  // Cash given to the supervisor isn't an expense; what he spent from it is.
  for (const sp of input.supSpends || []) {
    if (sp.deleted || !sp.date || !(Number(sp.amount) > 0)) continue;
    (cash[sp.date] = cash[sp.date] || []).push({ ...sp, type: 'out' });
  }
  const bank = {};
  for (const b of input.bank || []) if (b && b.date) (bank[b.date] = bank[b.date] || []).push(b);
  const loans = input.loans || [];
  return {
    loans,
    loanFigs: loans.map((l) => loanFigures(l, input.today || '9999-12-31')),
    workerById,
    cash,
    bank,
    marks: markRange(input.days),
    headings: headingOrder(input.expenses),
    activeMachines: Object.entries(input.machines || {})
      .filter(([, m]) => m && m.active !== false)
      .map(([id, m]) => ({ id, name: m.name })),
  };
}

const machineName = (machines, id) => (machines[id] && machines[id].name) || '?';
const designName = (designs, id) => (id && designs[id] ? designs[id].name : null);

function oneDay(input, prep, date, pw) {
  const machines = input.machines || {};
  const designs = input.designs || {};
  const day = (input.days || {})[date] || {};
  const warnings = [];

  // Production, earning and meter wages, machine by machine.
  const earnLines = [];
  const wageItems = {};
  const incItems = [];
  const noPrice = {};
  const noRate = {};
  const ran = new Set();
  let meters = 0;
  let earning = 0;
  for (const [mid, cells] of Object.entries(day.meters || {})) {
    let m = 0;
    for (const v of Object.values(cells || {})) m += meterValue(v);
    m = r2(m);
    if (!m) continue;
    ran.add(mid);
    meters += m;
    const did = designOn(machines[mid], date);
    const dname = designName(designs, did);
    const mname = machineName(machines, mid);
    const price = did ? amountOn((input.prices || {})[did], date) : null;
    const amount = price === null ? 0 : Math.round(m * price * 100);
    if (price === null) (noPrice[dname || 'No design'] = noPrice[dname || 'No design'] || []).push(mname);
    earning += amount;
    earnLines.push({ machineId: mid, name: mname, design: dname, meters: m, price, amount });

    const rate = rateOn(machines, designs, mid, date);
    for (const [w, v] of Object.entries(cells || {})) {
      const wm = meterValue(v);
      const worker = prep.workerById[w];
      if (!wm || !worker || worker.kind !== 'meter') continue; // paid like the Pay tab: per-meter workers only
      if (rate === null) {
        (noRate[dname || 'No design'] = noRate[dname || 'No design'] || []).push(mname);
        continue;
      }
      const it = (wageItems[w] = wageItems[w] || { name: worker.name, meters: 0, amount: 0 });
      it.meters = r2(it.meters + wm);
      it.amount += Math.round(wm * rate * 100);
    }
  }
  meters = r2(meters);
  earnLines.sort(byName);
  for (const [w, inc] of Object.entries(day.incentive || {})) {
    const worker = prep.workerById[w];
    const im = inc ? meterValue(inc.meters) : 0;
    if (!im || !worker || worker.kind !== 'meter') continue;
    const rate = rateOn(machines, designs, inc.machineId, date);
    if (rate === null) {
      const dn = designName(designs, designOn(machines[inc.machineId], date));
      (noRate[dn || 'No design'] = noRate[dn || 'No design'] || []).push(machineName(machines, inc.machineId));
      continue;
    }
    incItems.push({ name: 'Incentive · ' + worker.name, amount: Math.round(im * rate * 100), note: im + ' m on ' + machineName(machines, inc.machineId) + (inc.reason ? ' · ' + inc.reason : '') });
  }

  const groups = [];
  const wageList = Object.values(wageItems)
    .sort(byName)
    .map((x) => ({ name: x.name, amount: x.amount, note: x.meters + ' m' }))
    .concat(incItems);
  if (wageList.length) groups.push({ key: 'wages', label: 'Meter wages', items: wageList });

  // Beam pessing: the charge of every beam joined this day (the passing worker is paid monthly).
  const passing = passingOn(input.beams, input.beamRates, date);
  if (passing.items.length) {
    groups.push({
      key: 'passing',
      label: 'Beam pessing',
      items: passing.items.map(({ beam, amount }) => ({ name: beam.machineName + ' · ' + beamName(beam.slot), amount, note: fmtInt(beam.ends) + ' ends' + (beam.passerName ? ' · ' + beam.passerName : '') })),
    });
  }
  if (passing.missing.length) {
    warnings.push({ level: 'warn', text: 'No pessing charge for ' + [...new Set(passing.missing.map((b) => fmtInt(b.ends)))].join(', ') + ' ends in the Salary app (More › Pessing charges): that pessing is missing.' });
  }
  // Beam pasrami: occasional, paid by itself. What was paid that day counts (the bill is typed by hand).
  const pasrami = pasramiPaysOn(input.pasramiPays, date);
  if (pasrami.length) {
    groups.push({
      key: 'pasrami',
      label: 'Beam pasrami',
      items: pasrami.map(({ pay, amount }) => ({ name: (pay.machines || []).join(', ') || 'Earlier pending', amount, note: (pay.mode === 'bank' ? 'Bank' : 'Cash') + (pay.remark ? ' · ' + pay.remark : '') })),
    });
  }

  // Staff from the Salary app, and the expense list, under their headings.
  const dim = monthDays(monthKey(date)).length;
  const under = {};
  const put = (heading, item) => (under[heading] = under[heading] || []).push(item);
  for (const w of input.workers || []) {
    if (w.kind !== 'monthly' && w.kind !== 'daily') continue;
    const amt = Number(((input.workerPay || {})[w.id] || {}).amount) || 0;
    if (!amt) continue;
    const a = ((day.attendance || {})[w.id]) || null;
    if (w.kind === 'daily') {
      const f = a === 'P' ? 1 : a === 'H' ? 0.5 : 0;
      if (f) put('Daily salary', { name: w.name, amount: Math.round(toPaise(amt) * f), note: (f === 1 ? '' : 'half day · ') + 'Salary app', salary: true });
    } else {
      const { first, last, firstAny } = prep.marks;
      if (first[w.id] && first[w.id] > firstAny && date < first[w.id]) continue;
      if (w.active === false && !(last[w.id] && date <= last[w.id])) continue;
      const f = a === 'A' ? 0 : a === 'H' ? 0.5 : 1;
      if (f) put('Fixed salary', { name: w.name, amount: Math.round((toPaise(amt) / dim) * f), note: (f === 1 ? '' : 'half day · ') + 'Salary app', salary: true });
    }
  }
  for (const it of input.expenses || []) {
    const amt = amountOn(it.history, date);
    if (!amt) continue;
    let a = 0;
    let note = '';
    if (it.how === 'day') a = meters > 0 ? toPaise(amt) : 0;
    else if (it.how === 'meter') {
      a = Math.round(meters * amt * 100);
      note = meters + ' m × ₹' + amt;
    } else if (it.how === 'year') a = Math.round(toPaise(amt) / daysInYear(date));
    else a = Math.round(toPaise(amt) / dim);
    if (a) put(it.heading || 'Fixed expenses', { id: it.id, name: it.name, amount: a, note });
  }
  for (const h of prep.headings) {
    if (!under[h]) continue;
    const salaryFirst = under[h].filter((x) => x.salary).sort(byName).concat(under[h].filter((x) => !x.salary));
    groups.push({ key: 'h:' + h, label: h, items: salaryFirst });
  }

  // Electricity from the meter reading.
  const pu = pw[date] || { units: 0, how: 'none' };
  const set = amountOn(input.powerRates, date);
  const prate = set === null ? POWER_RATE : set;
  const pAmount = Math.round(pu.units * prate * 100);
  const how = { reading: 'from the readings', spread: 'spread over days without a reading', estimate: 'estimate until the next reading', down: 'reading went down', none: 'no reading yet' }[pu.how];
  groups.push({
    key: 'power',
    label: 'Electricity',
    items: [{ name: 'DGVCL', amount: pAmount, note: (pu.units ? r2(pu.units) + ' × ₹' + prate + ' · ' : '') + how }],
    how: pu.how,
  });

  // Cash expenses from the jacquard cashbook, by category.
  const cats = {};
  for (const e of prep.cash[date] || []) {
    if (!categoryCounts(input.categories, e.category)) continue;
    const c = (cats[e.category] = cats[e.category] || { name: e.category, amount: 0, n: 0 });
    c.amount += toPaise(e.amount);
    c.n += 1;
  }
  const cashList = Object.values(cats)
    .sort(byName)
    .map((c) => ({ name: c.name, amount: c.amount, note: c.n > 1 ? c.n + ' entries' : '' }));
  if (cashList.length) groups.push({ key: 'cash', label: 'Cash expenses', items: cashList });

  // Payments made by bank, typed in the P&L app.
  const bankList = (prep.bank[date] || [])
    .map((b) => ({ id: b.id, name: b.name || 'Bank payment', amount: toPaise(b.amount), note: b.note || '' }))
    .sort(byName);
  if (bankList.length) groups.push({ key: 'bank', label: 'Paid by bank', items: bankList });

  for (const g of groups) g.total = g.items.reduce((s, x) => s + x.amount, 0);
  const baseCost = groups.reduce((s, g) => s + g.total, 0);

  // Loans: their interest, and their principal (the rest of each EMI, and repayments).
  const view = input.loanView || 'interest';
  const ld = loanDay(prep.loans, prep.loanFigs, date);
  const sum = (list) => list.reduce((s, x) => s + x.amount, 0);
  const loan = { interest: sum(ld.interest), principal: sum(ld.principal) };
  if (view !== 'none' && ld.interest.length) groups.push({ key: 'loanint', label: 'Loan interest', items: ld.interest, total: loan.interest });
  if (view === 'all' && ld.principal.length) groups.push({ key: 'loanprin', label: 'Loan principal', items: ld.principal, total: loan.principal });
  const results = { none: earning - baseCost, interest: earning - baseCost - loan.interest, all: earning - baseCost - loan.interest - loan.principal };
  const cost = baseCost + (view !== 'none' ? loan.interest : 0) + (view === 'all' ? loan.principal : 0);

  // What may make the day's number wrong.
  if (!meters) warnings.push({ level: 'info', text: 'No meters entered for this day. If the looms ran, fill the Salary Sheet.' });
  else {
    const idle = prep.activeMachines.filter((m) => !ran.has(m.id)).map((m) => m.name).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (idle.length) warnings.push({ level: 'info', text: 'No meters for ' + idle.join(', ') + '. Stopped, or not entered yet?' });
  }
  for (const [d, ms] of Object.entries(noPrice)) {
    warnings.push({ level: 'warn', text: (d === 'No design' ? 'No design set on ' + ms.join(', ') : 'No price for ' + d + ' (' + ms.join(', ') + ')') + ': those meters earn nothing here. Set it in Setup › Prices.' });
  }
  for (const [d, ms] of Object.entries(noRate)) {
    warnings.push({ level: 'warn', text: (d === 'No design' ? 'No design set on ' + [...new Set(ms)].join(', ') : 'No wage rate for ' + d + ' (' + [...new Set(ms)].join(', ') + ')') + ' in the Salary app: those wages are missing.' });
  }
  if (pu.how === 'none') warnings.push({ level: 'warn', text: 'No meter reading for this day yet, so electricity isn’t counted.' });
  else if (pu.how === 'estimate') {
    const gap = daysBetween(pu.last, date);
    warnings.push({
      level: gap > 2 ? 'warn' : 'info',
      text: gap > 2 ? 'No meter reading since ' + pu.last + ': electricity is an estimate.' : 'Electricity is an estimate until the next morning’s reading.',
    });
  } else if (pu.how === 'down') warnings.push({ level: 'warn', text: 'The meter reading on ' + pu.next + ' is lower than the one before it. Check it in the Salary app’s Meter tab.' });

  // Passbook payments with no category yet (they can't count until they have one).
  const uncat = input.bankUncat && input.bankUncat[date];
  if (uncat) warnings.push({ level: 'info', text: uncat + (uncat === 1 ? ' bank payment' : ' bank payments') + ' on this day ' + (uncat === 1 ? 'has' : 'have') + ' no category yet: set it in Cashbook › Bank.' });

  // EMIs the passbook doesn't show as paid (loans whose party is linked in Cashbook › Bank).
  if (prep.loans.length && date === input.today && input.loanLinked && input.bankUpTo) {
    prep.loans.forEach((l, i) => {
      if (!input.loanLinked.has(l.id) || (l.closed && l.closed < date)) return;
      const f = prep.loanFigs[i];
      for (const r of f.rows || []) {
        if (r.kind !== 'emi' || r.date > addDays(date, -3) || r.date < addDays(date, -40) || addDays(r.date, 3) > input.bankUpTo) continue;
        if (!emiSeen((input.loanPaid || {})[l.id], r.date, r.amount + (r.gst || 0))) {
          warnings.push({ level: 'warn', text: 'EMI of ' + shortDate(r.date) + ' not seen in the bank: ' + l.name + ' ₹' + Math.round((r.amount + (r.gst || 0)) / 100).toLocaleString('en-IN') + '. If it bounced, mark it not paid in the Loans tab.' });
        }
      }
    });
  }

  // Loan reminders, on today's page.
  if (prep.loans.length && date === input.today) {
    for (const d of dueSoon(prep.loans, prep.loanFigs, date, 15)) {
      const days = Math.round((Date.parse(d.date) - Date.parse(date)) / 86400000);
      const rs = '₹' + Math.round(d.amount / 100).toLocaleString('en-IN');
      if (d.what === 'EMI not paid') warnings.push({ level: 'warn', text: 'EMI of ' + shortDate(d.date) + ' not paid: ' + d.loan.name + ' ' + rs + '. Mark it paid in the Loans tab once it is.' });
      else if (d.what === 'EMI' && days <= 3) warnings.push({ level: 'info', text: 'EMI ' + (days === 0 ? 'today' : days === 1 ? 'tomorrow' : 'in ' + days + ' days') + ': ' + d.loan.name + ' ' + rs + (d.gst ? ' with GST' : '') + ' on ' + shortDate(d.date) + '. Keep it in the bank.' });
      else if (d.what !== 'EMI') warnings.push({ level: 'warn', text: d.loan.name + ': gold loan ' + (d.date < date ? 'was due on ' : 'due on ') + shortDate(d.date) + '. ' + rs + ' to release it.' });
    }
    if ((input.expenses || []).some((it) => it.heading === 'EMI' && amountOn(it.history, date))) {
      warnings.push({ level: 'warn', text: 'The expense list still has EMIs. Delete them in Setup: the Loans tab counts the loans now.' });
    }
    if (view !== 'none') {
      const last = shiftMonthKey(monthKey(date), -1);
      prep.loans.forEach((l, i) => {
        if (l.type === 'cc' && !(prep.loanFigs[i].interest[last] > 0) && (!l.asOf || l.asOf <= last + '-31')) {
          warnings.push({ level: 'info', text: 'No interest typed for ' + l.name + ' for last month. Add it in the Loans tab.' });
        }
      });
    }
  }

  return { date, meters, earning, earnLines, groups, cost, result: earning - cost, results, loan, power: { units: pu.units, how: pu.how, rate: prate }, warnings };
}

// The P&L of every day from `from` to `to` (only days from the start date up to today), with a
// running total, and the totals of the period by heading.
// The P&L runs to the newest day with meters typed (the owner's choice, 22 Dec 2026). The costs of
// the days after it wait for their meters (`waiting`), instead of showing as a loss; looms with no
// meters and no stop reason on a counted day are named in `gaps`. all: true takes every day up to today (a single day's page).
export function pnlFor(input, from, to, { all = false } = {}) {
  const start = input.startDate || from;
  const f = from < start ? start : from;
  const t0 = input.today && to > input.today ? input.today : to;
  // Only recent periods can reach past the last complete day (older months are long typed).
  const typed = !all && input.today && t0 > addDays(input.today, -70) ? lastTypedDay(input.days, input.today) : '';
  const t = typed && t0 > typed ? typed : t0;
  const totals = { meters: 0, earning: 0, cost: 0, result: 0, groups: {}, results: { none: 0, interest: 0, all: 0 }, loan: { interest: 0, principal: 0 } };
  const prep = f <= t0 ? prepare(input) : null;
  // The days after the last complete one, up to today: only their costs, shown apart.
  let waiting = null;
  if (prep && t < t0) {
    const wf = addDays(t, 1) > f ? addDays(t, 1) : f;
    const pwW = powerUnits(input.days, wf, t0);
    let cost = 0;
    for (const date of datesIn(wf, t0)) cost += oneDay(input, prep, date, pwW).cost;
    waiting = { from: wf, to: t0, cost };
  }
  const gaps = typed && f <= t ? loomGaps(input.days, input.machines, f, t) : [];
  if (f > t) return { from: f, to: t, days: [], totals, order: [], waiting, gaps };
  const pw = powerUnits(input.days, f, t);
  let running = 0;
  const order = [];
  const days = datesIn(f, t).map((date) => {
    const d = oneDay(input, prep, date, pw);
    running += d.result;
    d.running = running;
    totals.meters = r2(totals.meters + d.meters);
    totals.earning += d.earning;
    totals.cost += d.cost;
    for (const k of ['none', 'interest', 'all']) totals.results[k] += d.results[k];
    totals.loan.interest += d.loan.interest;
    totals.loan.principal += d.loan.principal;
    for (const g of d.groups) {
      if (!(g.label in totals.groups)) order.push(g.label);
      totals.groups[g.label] = (totals.groups[g.label] || 0) + g.total;
    }
    return d;
  });
  totals.result = totals.earning - totals.cost;
  const rank = (label) => {
    if (label === 'Meter wages') return -2;
    if (label === 'Beam pessing and pasrami') return -1;
    const i = prep.headings.indexOf(label);
    if (i >= 0) return i;
    return { Electricity: 100, 'Cash expenses': 101, 'Paid by bank': 102, 'Loan interest': 103, 'Loan principal': 104 }[label] || 50;
  };
  order.sort((a, b) => rank(a) - rank(b));
  return { from: f, to: t, days, totals, order, waiting, gaps };
}

export function pnlDay(input, date) {
  return pnlFor(input, date, date, { all: true }).days[0] || null;
}

// Each machine's earning minus its meter wages for a period: which loom pays for itself before
// salaries, rent, electricity and the other costs. Active machines show even with nothing woven.
export function machinesFor(input, from, to) {
  const start = input.startDate || from;
  const f = from < start ? start : from;
  const t = input.today && to > input.today ? input.today : to;
  const machines = input.machines || {};
  const designs = input.designs || {};
  const prep = prepare(input);
  const rows = {};
  const row = (mid) =>
    (rows[mid] = rows[mid] || { machineId: mid, name: machineName(machines, mid), meters: 0, earning: 0, wages: 0, noPrice: 0, noRate: 0 });
  for (const m of prep.activeMachines) row(m.id);
  if (f <= t) {
    for (const date of datesIn(f, t)) {
      const day = (input.days || {})[date];
      if (!day) continue;
      for (const [mid, cells] of Object.entries(day.meters || {})) {
        let m = 0;
        for (const v of Object.values(cells || {})) m += meterValue(v);
        m = r2(m);
        if (!m) continue;
        const r = row(mid);
        r.meters = r2(r.meters + m);
        const did = designOn(machines[mid], date);
        const price = did ? amountOn((input.prices || {})[did], date) : null;
        if (price === null) r.noPrice = r2(r.noPrice + m);
        else r.earning += Math.round(m * price * 100);
        const rate = rateOn(machines, designs, mid, date);
        for (const [w, v] of Object.entries(cells || {})) {
          const worker = prep.workerById[w];
          const wm = meterValue(v);
          if (!wm || !worker || worker.kind !== 'meter') continue;
          if (rate === null) r.noRate = r2(r.noRate + wm);
          else r.wages += Math.round(wm * rate * 100);
        }
      }
      for (const [w, inc] of Object.entries(day.incentive || {})) {
        const worker = prep.workerById[w];
        const im = inc ? meterValue(inc.meters) : 0;
        if (!im || !worker || worker.kind !== 'meter') continue;
        const r = row(inc.machineId);
        const rate = rateOn(machines, designs, inc.machineId, date);
        if (rate === null) r.noRate = r2(r.noRate + im);
        else r.wages += Math.round(im * rate * 100);
      }
      // Beam passing on this loom that day counts with its wages.
      for (const { beam, amount } of passingOn(input.beams, input.beamRates, date).items) {
        const r = row(beam.machineId);
        r.wages += amount;
        r.passing = (r.passing || 0) + amount;
      }
    }
  }
  // Beam pasrami payments in these dates: split evenly over the looms each one paid for.
  if (f <= t) {
    const loomOf = {};
    for (const b of input.beams || []) loomOf[b.id] = b.machineId;
    for (const pay of input.pasramiPays || []) {
      if (pay.date < f || pay.date > t || !(Number(pay.paid) > 0)) continue;
      const amount = toPaise(pay.paid);
      const ids = [...new Set((pay.beamIds || []).map((id) => loomOf[id]).filter(Boolean))];
      ids.forEach((mid, i) => {
        const each = Math.floor(amount / ids.length);
        const share = i === ids.length - 1 ? amount - each * (ids.length - 1) : each;
        const r = row(mid);
        r.wages += share;
        r.passing = (r.passing || 0) + share;
      });
    }
  }
  const list = Object.values(rows)
    .map((r) => ({ ...r, left: r.earning - r.wages }))
    .sort(byName);
  const totals = list.reduce(
    (s, r) => ({ meters: r2(s.meters + r.meters), earning: s.earning + r.earning, wages: s.wages + r.wages, left: s.left + r.left }),
    { meters: 0, earning: 0, wages: 0, left: 0 },
  );
  return { from: f, to: t, rows: list, totals };
}

// Looms or designs (by: 'machine' | 'design') ranked by profit a meter after all costs, for the
// P&L's days (up to the last complete day, as the P&L itself): each one's earning and meter wages
// (a loom also its Beam pessing and pasrami), and a share of every other cost by its meters. And the
// break-even: the meters a day the unit needs to cover all its costs, against what it wove.
export function profitRanking(input, from, to, by = 'machine') {
  const p = pnlFor(input, from, to);
  const out = { from: p.from, to: p.to, rows: [], totals: null, breakEven: null };
  if (p.from > p.to) return out;
  const machines = input.machines || {};
  const designs = input.designs || {};
  const prep = prepare(input);
  const rows = {};
  const keyOf = (mid, date) => (by === 'design' ? designOn(machines[mid], date) || '-' : mid);
  const nameOf = (k) => (by === 'design' ? (k === '-' ? 'No design' : designName(designs, k) || '?') : machineName(machines, k));
  const row = (k) => (rows[k] = rows[k] || { key: k, name: nameOf(k), meters: 0, earning: 0, wages: 0, noPrice: 0, noRate: 0 });
  for (const date of datesIn(p.from, p.to)) {
    const day = (input.days || {})[date];
    if (!day) continue;
    for (const [mid, cells] of Object.entries(day.meters || {})) {
      let m = 0;
      for (const v of Object.values(cells || {})) m += meterValue(v);
      m = r2(m);
      if (!m) continue;
      const r = row(keyOf(mid, date));
      r.meters = r2(r.meters + m);
      const did = designOn(machines[mid], date);
      const price = did ? amountOn((input.prices || {})[did], date) : null;
      if (price === null) r.noPrice = r2(r.noPrice + m);
      else r.earning += Math.round(m * price * 100);
      const rate = rateOn(machines, designs, mid, date);
      for (const [w, v] of Object.entries(cells || {})) {
        const worker = prep.workerById[w];
        const wm = meterValue(v);
        if (!wm || !worker || worker.kind !== 'meter') continue;
        if (rate === null) r.noRate = r2(r.noRate + wm);
        else r.wages += Math.round(wm * rate * 100);
      }
    }
    for (const [w, inc] of Object.entries(day.incentive || {})) {
      const worker = prep.workerById[w];
      const im = inc ? meterValue(inc.meters) : 0;
      if (!im || !worker || worker.kind !== 'meter' || !inc.machineId) continue;
      const r = row(keyOf(inc.machineId, date));
      const rate = rateOn(machines, designs, inc.machineId, date);
      if (rate === null) r.noRate = r2(r.noRate + im);
      else r.wages += Math.round(im * rate * 100);
    }
  }
  // A loom also carries its Beam pessing and pasrami (as the Machines table does); for designs they
  // are shared like the other costs.
  if (by === 'machine') {
    const loom = machinesFor(input, p.from, p.to);
    for (const r of loom.rows) if (r.passing && rows[r.machineId]) rows[r.machineId].wages += r.passing;
  }
  const list = Object.values(rows).filter((r) => r.meters > 0);
  const meters = r2(list.reduce((s, r) => s + r.meters, 0));
  const earning = list.reduce((s, r) => s + r.earning, 0);
  const wages = list.reduce((s, r) => s + r.wages, 0);
  // Every other cost of these days, as the P&L counts it (with the loan view picked there).
  const other = Math.max(0, p.totals.cost - wages);
  const perMeter = meters > 0 ? other / meters : 0;
  out.rows = list
    .map((r) => {
      const share = Math.round(r.meters * perMeter);
      const profit = r.earning - r.wages - share;
      return { ...r, other: share, profit, perMeter: Math.round((profit / r.meters) * 100) / 100 };
    })
    .sort((a, b) => b.perMeter - a.perMeter || b.meters - a.meters);
  out.totals = { meters, earning, wages, other, profit: earning - wages - other };
  // Break-even: what is left a meter after the wages and electricity (they grow with the meters)
  // has to cover the rest of the costs, which come every day.
  const days = daysBetween(p.from, p.to) + 1;
  const power = p.totals.groups.Electricity || 0;
  const margin = meters > 0 ? (earning - wages - power) / meters : 0;
  const fixed = Math.max(0, p.totals.cost - wages - power);
  out.breakEven = {
    days,
    meters: meters,
    perDay: Math.round(meters / days),
    fixedPerDay: Math.round(fixed / days),
    margin: Math.round(margin),
    need: margin > 0 ? Math.round(fixed / days / margin) : null,
  };
  return out;
}

// The expense list kept in Firestore ({ items: { id: item } }) as a list in the order it was added.
export function expenseList(doc) {
  return Object.entries((doc && doc.items) || {})
    .map(([id, it]) => ({ id, ...it }))
    .sort((a, b) => (a.order || 0) - (b.order || 0) || byName(a, b));
}

// The month's money per meter woven, in paise: what each meter earned, what it cost (all costs, and
// each heading), and what it left. null when nothing was woven.
export function perMeter(totals, order = []) {
  const m = Number(totals && totals.meters) || 0;
  if (!(m > 0)) return null;
  const per = (p) => Math.round((Number(p) || 0) / m);
  return {
    meters: m,
    earning: per(totals.earning),
    cost: per(totals.cost),
    result: per(totals.earning - totals.cost),
    headings: order.map((h) => ({ label: h, amount: per(totals.groups[h]) })),
  };
}

// The P&L with GST on the earning (P&L by month › the GST tick on the Woven side): each day's
// earning grows by the GST %, and so do its result, its three loan results and the running total;
// the costs stay the same.
export function withGst(r, rate) {
  const g = (paise) => Math.round((paise * (Number(rate) || 0)) / 100);
  let running = 0;
  const days = r.days.map((d) => {
    const extra = g(d.earning);
    const results = { none: d.results.none + extra, interest: d.results.interest + extra, all: d.results.all + extra };
    const result = d.result + extra;
    running += result;
    return { ...d, earning: d.earning + extra, gst: extra, result, results, running };
  });
  const gst = days.reduce((s, d) => s + d.gst, 0);
  const t = r.totals;
  const totals = { ...t, earning: t.earning + gst, gst, result: t.result + gst, results: { none: t.results.none + gst, interest: t.results.interest + gst, all: t.results.all + gst } };
  return { ...r, days, totals };
}
