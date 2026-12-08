// Everything the P&L app can change. Kept under salary/jacquard/pnl in the cashbook's Firebase,
// where only the owner login can read or write. Every change also writes a line to the salary
// app's change history.
//   pnl/settings   { startDate, power: [{ from, amount }], categories: { name: true|false },
//                    listStart: 'august'|'empty', listChecked }
//   pnl/prices     { designs: { designId: [{ from, amount }] } }   ₹ earned per meter of a design
//   pnl/expenses   { items: { id: { name, heading, how, history: [{ from, amount }], order } } }
//   pnl/b-<id>     { kind: 'bank', date, name, amount, note, by, at }   a payment made by bank
import { NOW, DEL } from './now.js';
import { withChange, AUGUST_LIST } from '../lib/pnl.js';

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

    // Starts the expense list: from the August Excel (without the Rapier's items), or empty.
    startList(source, from, by) {
      const items = {};
      const writes = [];
      if (source === 'august') {
        AUGUST_LIST.forEach((x, i) => {
          items[backend.newId()] = { name: x.name, heading: x.heading, how: x.how, history: [{ from, amount: x.amount }], order: Date.now() + i };
        });
        writes.push({ path: P('expenses'), mode: 'merge', data: { items } });
      }
      writes.push({ path: P('settings'), mode: 'merge', data: { listStart: source, listChecked: false } });
      writes.push(log({ action: 'pnl-list-start', source, count: Object.keys(items).length, by }));
      return commit(writes);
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

    setStartDate(date, by) {
      return commit([{ path: P('settings'), mode: 'merge', data: { startDate: date } }, log({ action: 'pnl-start', date, by })]);
    },
  };
}
