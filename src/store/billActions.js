// Soft copies of bills: the records (see src/lib/bills.js). where: 'books' (cash expenses, the
// supervisor's spending and bills waiting for their payment) or 'bank' (bank and card payments).
// Every change also writes a line to that place's change history.
import { NOW } from './now.js';

const text = (v, n) => String(v || '').trim().slice(0, n);

export function makeBillStore(backend) {
  const P = (where, unit, ...rest) => [where, unit, ...rest];
  const log = (where, unit, item) => ({ path: P(where, unit, 'log', backend.newId()), mode: 'set', data: { ...item, at: NOW } });

  return {
    path: (where, unit, id) => P(where, unit, 'bills', id),
    watch: (where, unit, cb) => backend.watchCol(P(where, unit, 'bills'), cb),

    // A bill file: it waits on the phone first, then goes to Google Drive. Returns its id at once
    // (the file waits under it) and done, when Firebase has the record.
    // bill: { for, supplier, no, date, amount (rupees), name }; what: a few words for the history.
    add(where, unit, bill, { by, email, what }) {
      const id = backend.newId();
      const data = { for: bill.for || '', name: text(bill.name, 120), file: { state: 'waiting', email }, by, email, at: NOW };
      if (bill.supplier) data.supplier = text(bill.supplier, 80);
      if (bill.no) data.no = text(bill.no, 40);
      if (bill.date) data.date = bill.date;
      if (bill.amount > 0) data.amount = Number(bill.amount);
      return { id, done: backend.commit([{ path: P(where, unit, 'bills', id), mode: 'create', data }, log(where, unit, { action: 'bill-add', what: text(what, 120), by })]) };
    },

    // "No bill" with a few words on what the expense was for.
    addNone(where, unit, { key, why }, { by, email, what }) {
      const id = backend.newId();
      return backend.commit([
        { path: P(where, unit, 'bills', id), mode: 'create', data: { for: key, none: true, why: text(why, 200), by, email, at: NOW } },
        log(where, unit, { action: 'bill-none', what: text(what, 120), by }),
      ]);
    },

    // A bill that waited goes on its payment (in the unit's book, where waiting bills are kept).
    join(unit, bill, key, { by, what }) {
      return backend.commit([
        { path: P('books', unit, 'bills', bill.id), mode: 'update', data: { for: key, joinedBy: by, joinedAt: NOW } },
        log('books', unit, { action: 'bill-join', what: text(what, 120), by }),
      ]);
    },

    remove(where, unit, bill, { by, what }) {
      return backend.commit([
        { path: P(where, unit, 'bills', bill.id), mode: 'delete' },
        log(where, unit, { action: 'bill-remove', none: !!bill.none, what: text(what, 120), by }),
      ]);
    },

    // Before a file goes up its record is marked "sending" by this login: the Drive script then knows
    // the login may add it.
    sending: (path, email) => backend.commit([{ path, mode: 'update', data: { file: { state: 'sending', email, at: NOW } } }]),
    kept: (path, { id, size, mime }, email) => backend.commit([{ path, mode: 'update', data: { file: { state: 'kept', id, size: size || 0, mime, email, at: NOW } } }]),
  };
}
