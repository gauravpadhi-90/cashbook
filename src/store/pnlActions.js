// Everything the P&L app can change. Kept under salary/jacquard/pnl in the cashbook's Firebase,
// where only the owner login can read or write. Every change also writes a line to the salary
// app's change history.
//   pnl/settings   { startDate, power: [{ from, amount }], categories: { name: true|false },
//                    listStart: 'empty' or the old file it came from, listChecked }
//   pnl/prices     { designs: { designId: [{ from, amount }] } }   ₹ earned per meter of a design
//   pnl/expenses   { items: { id: { name, heading, how, history: [{ from, amount }], order } } }
//   pnl/b-<id>     { kind: 'bank', date, name, amount, note, by, at }   a payment made by bank
//   pnl/l-<id>     { kind: 'loan', type: 'emi'|'cc'|'gold'|'hand', name, lender, ...its figures,
//                    events: { id: { type, date, ... } }, order, closed?, removed? }   a loan (src/lib/loans.js)
//   settings.links { id: { name, url, order } }   your own links on the Links tab
import { NOW, DEL } from './now.js';
import { withChange } from '../lib/pnl.js';

export function makePnlStore(backend) {
  const S = (...rest) => ['salary', 'jacquard', ...rest];
  const P = (id) => S('pnl', id);
  const log = (item) => ({ path: S('log', backend.newId()), mode: 'set', data: { ...item, at: NOW } });
  const commit = (writes) => backend.commit(writes);

  return {
    mode: backend.mode,
    onAuth: backend.onAuth,
    signOut: backend.signOut,
    watchPnl: (cb) => backend.watchCol(S('pnl'), cb),

    // This month's profit or loss as the P&L last worked it out (paise), for the Saturday summary
    // the Google script sends: the script can't work the P&L out itself. No history line: it is
    // saved by the app, not changed by anyone.
    saveSnapshot({ month, from, to, meters, earning, cost, result }, by) {
      return commit([{ path: P('snapshot'), mode: 'set', data: { month, from, to, meters, earning, cost, result, by: by || '', at: NOW } }]);
    },

    // The price per meter of a design from a date (a change on the same date is replaced).
    setPrice({ designId, designName, history, from, amount }, by) {
      return commit([
        { path: P('prices'), mode: 'merge', data: { designs: { [designId]: withChange(history, from, amount) } } },
        log({ action: 'pnl-price', name: designName, amount: Number(amount), from, by }),
      ]);
    },

    // A new item of the expense list. item: { name, heading, how }, its first amount from a date.
    addExpense({ name, heading, how, amount, from }, by) {
      const id = backend.newId();
      const item = { name, heading, how, history: withChange([], from, amount), order: Date.now() };
      return commit([
        { path: P('expenses'), mode: 'merge', data: { items: { [id]: item } } },
        log({ action: 'pnl-expense-add', name, heading, how, amount: Number(amount), from, by }),
      ]).then(() => id);
    },

    // Name, heading or how often changed (the amounts stay as they are).
    editExpense(item, { name, heading, how }, by) {
      return commit([
        { path: P('expenses'), mode: 'merge', data: { items: { [item.id]: { name, heading, how } } } },
        log({ action: 'pnl-expense-edit', name, heading, how, by }),
      ]);
    },

    // A new amount from a date: the days before keep the old amount. Amount 0 stops the item.
    changeAmount(item, { from, amount }, by) {
      const stop = Number(amount) === 0;
      return commit([
        { path: P('expenses'), mode: 'merge', data: { items: { [item.id]: { history: withChange(item.history, from, amount) } } } },
        log(stop ? { action: 'pnl-expense-stop', name: item.name, from, by } : { action: 'pnl-expense-amount', name: item.name, how: item.how, amount: Number(amount), from, by }),
      ]);
    },

    // Takes an item off the list for every day, also the past (for something added by mistake).
    removeExpense(item, by) {
      return commit([
        { path: P('expenses'), mode: 'merge', data: { items: { [item.id]: DEL } } },
        log({ action: 'pnl-expense-remove', name: item.name, by }),
      ]);
    },

    // Starts an empty expense list; the items are then added one by one.
    startList(by) {
      return commit([
        { path: P('settings'), mode: 'merge', data: { listStart: 'empty', listChecked: false } },
        log({ action: 'pnl-list-start', source: 'empty', count: 0, by }),
      ]);
    },

    markListChecked(by) {
      return commit([
        { path: P('settings'), mode: 'merge', data: { listChecked: true, listCheckedBy: by, listCheckedAt: NOW } },
        log({ action: 'pnl-list-checked', by }),
      ]);
    },

    addBank({ date, name, amount, note }, by) {
      const id = 'b-' + backend.newId();
      return commit([
        { path: P(id), mode: 'set', data: { kind: 'bank', date, name, amount: Number(amount), note: note || '', by, at: NOW } },
        log({ action: 'pnl-bank-add', name, amount: Number(amount), date, by }),
      ]);
    },

    removeBank(b, by) {
      return commit([{ path: P(b.id), mode: 'delete' }, log({ action: 'pnl-bank-remove', name: b.name, amount: b.amount, date: b.date, by })]);
    },

    // ₹ for each 1 the DGVCL reading goes up, from a date.
    setPowerRate(history, from, amount, by) {
      return commit([
        { path: P('settings'), mode: 'merge', data: { power: withChange(history, from, amount) } },
        log({ action: 'pnl-power', amount: Number(amount), from, by }),
      ]);
    },

    // Whether a cashbook category counts as a P&L expense.
    setCategory(name, on, by) {
      return commit([
        { path: P('settings'), mode: 'merge', data: { categories: { [name]: !!on } } },
        log({ action: 'pnl-category', name, on: !!on, by }),
      ]);
    },

    // Which passbook (Cashbook › Bank) categories count as a P&L cost.
    setBankCat(name, on, by) {
      return commit([
        { path: P('settings'), mode: 'merge', data: { bankCats: { [name]: !!on } } },
        log({ action: 'pnl-bank-category', name, on: !!on, by }),
      ]);
    },

    setStartDate(date, by) {
      return commit([{ path: P('settings'), mode: 'merge', data: { startDate: date } }, log({ action: 'pnl-start', date, by })]);
    },

    // ---- Loans ----
    addLoan(fields, by) {
      const id = 'l-' + backend.newId();
      return commit([
        { path: P(id), mode: 'set', data: { ...fields, kind: 'loan', events: {}, order: Date.now(), by, at: NOW } },
        log({ action: 'pnl-loan-add', name: fields.name, type: fields.type, by }),
      ]).then(() => id);
    },

    editLoan(loan, fields, by) {
      return commit([
        { path: P(loan.id), mode: 'merge', data: fields },
        log({ action: 'pnl-loan-edit', name: fields.name || loan.name, by }),
      ]);
    },

    // An EMI bounce or late payment, part payment, rate change, the bank's outstanding, the amount
    // used or a month's interest (CC/OD), a payment or more money taken (gold and hand loans).
    addLoanEvent(loan, event, by) {
      const eid = backend.newId();
      return commit([
        { path: P(loan.id), mode: 'merge', data: { events: { [eid]: { ...event, by } } } },
        log({ action: 'pnl-loan-event', name: loan.name, event, by }),
      ]);
    },

    removeLoanEvent(loan, eid, by) {
      const event = ((loan.events || {})[eid]) || {};
      return commit([
        { path: P(loan.id), mode: 'merge', data: { events: { [eid]: DEL } } },
        log({ action: 'pnl-loan-event-remove', name: loan.name, event, by }),
      ]);
    },

    closeLoan(loan, date, by) {
      return commit([{ path: P(loan.id), mode: 'merge', data: { closed: date } }, log({ action: 'pnl-loan-close', name: loan.name, date, by })]);
    },

    reopenLoan(loan, by) {
      return commit([{ path: P(loan.id), mode: 'merge', data: { closed: DEL } }, log({ action: 'pnl-loan-reopen', name: loan.name, by })]);
    },

    // Taken off the Loans tab and the P&L (kept, marked removed, so the history stays readable).
    removeLoan(loan, by) {
      return commit([{ path: P(loan.id), mode: 'merge', data: { removed: true } }, log({ action: 'pnl-loan-remove', name: loan.name, by })]);
    },

    // ---- Your own links on the Links tab ----
    addLink({ name, url }, by) {
      const id = backend.newId();
      let u = String(url || '').trim();
      if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'http://' + u;
      return commit([
        { path: P('settings'), mode: 'merge', data: { links: { [id]: { name: String(name).trim(), url: u, order: Date.now() } } } },
        log({ action: 'pnl-link-add', name: String(name).trim(), by }),
      ]);
    },

    removeLink(link, by) {
      return commit([{ path: P('settings'), mode: 'merge', data: { links: { [link.id]: DEL } } }, log({ action: 'pnl-link-remove', name: link.name, by })]);
    },
  };
}
