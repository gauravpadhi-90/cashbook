// Everything the app can change, written once for both backends.
// Every change also writes a line to the unit's change history (books/<unit>/log).
import { NOW, DEL } from './now.js';
import { todayIST } from '../lib/dates.js';
import { UNITS, OTHER_UNIT } from '../lib/ledger.js';
import { entrySummary } from '../lib/history.js';

// The linked entry in the other unit's book, as far as this unit knows it.
function twinOf(unit, entry) {
  const type = entry.type === 'in' ? 'out' : 'in';
  const category = entry.type === 'out' ? 'Transfer from ' + UNITS[unit].name : 'Transfer to ' + UNITS[unit].name;
  return { ...entry, id: entry.twinId, type, category };
}

function fail(code) {
  const e = new Error(code);
  e.code = code;
  return Promise.reject(e);
}

export function makeStore(backend) {
  const P = (unit, ...rest) => ['books', unit, ...rest];
  const log = (unit, item) => ({ path: P(unit, 'log', backend.newId()), mode: 'set', data: { ...item, at: NOW } });
  const photoWrites = (unit, id, photo, by) => {
    if (photo === undefined) return [];
    if (photo === null) return [{ path: P(unit, 'photos', id), mode: 'delete' }];
    return [{ path: P(unit, 'photos', id), mode: 'set', data: { data: photo, by, at: NOW } }];
  };
  const photoWord = (entry, photo) => {
    if (photo === undefined) return '';
    if (photo === null) return entry.photo ? 'photo removed' : '';
    return entry.photo ? 'photo changed' : 'photo added';
  };

  return {
    mode: backend.mode,
    onAuth: backend.onAuth,
    signIn: backend.signIn,
    signOut: backend.signOut,
    watchBook: backend.watchBook,
    watchLog: backend.watchLog,

    async getPhoto(unit, id) {
      const d = await backend.read(P(unit, 'photos', id));
      return d ? d.data : null;
    },

    async readSettings(unit) {
      const d = await backend.read(P(unit));
      return d && d.settings ? d.settings : null;
    },

    // draft: { date, type, amount, category, note }; photo: data URL or null.
    // id: given when the caller needs it at once (a bill saved with the entry).
    newId: () => backend.newId(),
    addEntry(unit, draft, by, photo = null, id = backend.newId()) {
      const data = { ...draft, by, createdAt: Date.now(), addedAt: NOW };
      if (photo) data.photo = true;
      return backend
        .commit([
          { path: P(unit, 'entries', id), mode: 'set', data },
          ...(photo ? photoWrites(unit, id, photo, by) : []),
          log(unit, { action: 'add', entryId: id, after: entrySummary(data), by, ...(photo ? { photo: 'with bill photo' } : {}) }),
        ])
        .then(() => id);
    },

    // photo: undefined = unchanged, null = remove, data URL = new photo.
    // reason: why a day already counted is changed (kept in the history).
    updateEntry(unit, entry, patch, by, photo, reason = '') {
      const data = { ...patch, editedBy: by, editedAt: NOW };
      if (photo !== undefined) data.photo = !!photo;
      const item = { action: 'edit', entryId: entry.id, before: entrySummary(entry), after: entrySummary({ ...entry, ...patch }), by };
      const word = photoWord(entry, photo);
      if (word) item.photo = word;
      if (reason) item.reason = reason;
      return backend.commit([
        { path: P(unit, 'entries', entry.id), mode: 'update', data },
        ...photoWrites(unit, entry.id, photo, by),
        log(unit, item),
      ]);
    },

    // Cash moved between the units: one entry in each book, linked to each other.
    addTransfer(unit, { direction, date, amount, note }, by, photo = null) {
      const other = OTHER_UNIT[unit];
      const fromUnit = direction === 'to' ? unit : other;
      const toUnit = direction === 'to' ? other : unit;
      const outId = backend.newId();
      const inId = backend.newId();
      const transferId = backend.newId();
      const base = { date, amount, note, by, createdAt: Date.now(), addedAt: NOW, transferId };
      const outEntry = { ...base, type: 'out', category: 'Transfer to ' + UNITS[toUnit].name, twinUnit: toUnit, twinId: inId };
      const inEntry = { ...base, type: 'in', category: 'Transfer from ' + UNITS[fromUnit].name, twinUnit: fromUnit, twinId: outId };
      const mineId = unit === fromUnit ? outId : inId;
      if (photo) (unit === fromUnit ? outEntry : inEntry).photo = true;
      return backend.commit([
        { path: P(fromUnit, 'entries', outId), mode: 'set', data: outEntry },
        { path: P(toUnit, 'entries', inId), mode: 'set', data: inEntry },
        ...(photo ? photoWrites(unit, mineId, photo, by) : []),
        log(fromUnit, { action: 'add', entryId: outId, after: entrySummary(outEntry), by }),
        log(toUnit, { action: 'add', entryId: inId, after: entrySummary(inEntry), by }),
      ]);
    },

    // Amount, date and note change in both books together.
    updateTransfer(unit, entry, patch, by, photo, reason = '') {
      const shared = { amount: patch.amount, date: patch.date, note: patch.note, editedBy: by, editedAt: NOW };
      const mine = { ...shared };
      if (photo !== undefined) mine.photo = !!photo;
      const twin = twinOf(unit, entry);
      const mineItem = { action: 'edit', entryId: entry.id, before: entrySummary(entry), after: entrySummary({ ...entry, ...patch }), by };
      const word = photoWord(entry, photo);
      if (word) mineItem.photo = word;
      if (reason) mineItem.reason = reason;
      return backend.commit([
        { path: P(unit, 'entries', entry.id), mode: 'update', data: mine },
        { path: P(entry.twinUnit, 'entries', entry.twinId), mode: 'update', data: shared },
        ...photoWrites(unit, entry.id, photo, by),
        log(unit, mineItem),
        log(entry.twinUnit, { action: 'edit', entryId: entry.twinId, before: entrySummary(twin), after: entrySummary({ ...twin, ...patch, category: twin.category }), by, ...(reason ? { reason } : {}) }),
      ]);
    },

    // Entries are never wiped: they go to the bin and can be restored.
    binEntry(unit, entry, by, reason = '') {
      const data = { deleted: true, deletedBy: by, deletedAt: NOW };
      const why = reason ? { reason } : {};
      const writes = [
        { path: P(unit, 'entries', entry.id), mode: 'update', data },
        log(unit, { action: 'delete', entryId: entry.id, before: entrySummary(entry), by, ...why }),
      ];
      if (entry.transferId) {
        writes.push({ path: P(entry.twinUnit, 'entries', entry.twinId), mode: 'update', data });
        writes.push(log(entry.twinUnit, { action: 'delete', entryId: entry.twinId, before: entrySummary(twinOf(unit, entry)), by, ...why }));
      }
      return backend.commit(writes);
    },

    // The supervisor's cash book: what he spent from the cash given to him, typed from his notebook.
    // draft: { date, amount, category, note }.
    watchSupCash(unit, cb) {
      return backend.watchCol(P(unit, 'supCash'), cb);
    },
    addSupSpend(unit, draft, by, id = backend.newId()) {
      const data = { date: draft.date, amount: Number(draft.amount), category: String(draft.category || '').trim().slice(0, 40), note: String(draft.note || '').trim().slice(0, 200), deleted: false, by, addedAt: NOW };
      return backend.commit([
        { path: P(unit, 'supCash', id), mode: 'set', data },
        log(unit, { action: 'sup-spend', after: data.date + ' · ₹' + data.amount + ' · ' + data.category + (data.note ? ' · ' + data.note : ''), by }),
      ]).then(() => id);
    },
    binSupSpend(unit, spend, by) {
      return backend.commit([
        { path: P(unit, 'supCash', spend.id), mode: 'update', data: { deleted: true, deletedBy: by, deletedAt: NOW } },
        log(unit, { action: 'sup-spend-delete', before: spend.date + ' · ₹' + spend.amount + ' · ' + (spend.category || ''), by }),
      ]);
    },

    restoreEntry(unit, entry, by) {
      const data = { deleted: false, restoredBy: by, restoredAt: NOW };
      const writes = [
        { path: P(unit, 'entries', entry.id), mode: 'update', data },
        log(unit, { action: 'restore', entryId: entry.id, after: entrySummary(entry), by }),
      ];
      if (entry.transferId) {
        writes.push({ path: P(entry.twinUnit, 'entries', entry.twinId), mode: 'update', data });
        writes.push(log(entry.twinUnit, { action: 'restore', entryId: entry.twinId, after: entrySummary(twinOf(unit, entry)), by }));
      }
      return backend.commit(writes);
    },

    // Saves a unit's whole category list, with one history line for what changed.
    saveCategories(unit, categories, by, change) {
      if (!change) return Promise.resolve();
      return backend.commit([
        { path: P(unit), mode: 'merge', data: { categories } },
        log(unit, { action: 'category', ...change, by }),
      ]);
    },

    // A month the owner has checked: locked, its entries can then be changed by the owner only
    // (the safety rules hold this too). month: 'YYYY-MM'.
    lockMonth(unit, month, by) {
      return backend.commit([
        { path: P(unit), mode: 'merge', data: { locks: { [month]: { by, at: NOW } } } },
        log(unit, { action: 'lock', month, by }),
      ]);
    },

    unlockMonth(unit, month, by) {
      return backend.commit([
        { path: P(unit), mode: 'merge', data: { locks: { [month]: DEL } } },
        log(unit, { action: 'unlock', month, by }),
      ]);
    },

    // The owner's checks on new entries: { billPhotoOver } (rupees; a cash-out above it asks for a bill photo).
    saveChecks(unit, checks, by) {
      return backend.commit([
        { path: P(unit), mode: 'merge', data: { checks } },
        log(unit, { action: 'checks', after: checks, by }),
      ]);
    },

    saveSettings(unit, settings, by) {
      return backend.commit([
        { path: P(unit), mode: 'merge', data: { settings } },
        log(unit, { action: 'settings', after: settings, by }),
      ]);
    },

    // The daily count: only today, only once.
    saveClose(unit, date, day, by) {
      if (date !== todayIST()) return fail('not-today');
      return backend.commit([
        { path: P(unit, 'days', date), mode: 'create', data: { ...day, by, countedAt: NOW } },
        log(unit, { action: 'count', date, counted: day.counted, expected: day.expected, difference: day.difference, by }),
      ]);
    },

    // Balances the book with the counted cash: a "Cash short" or "Cash extra" entry on that day,
    // and the reason kept with the count (the count itself stays locked).
    fixDifference(unit, date, gap, reason, by) {
      if (!gap) return Promise.resolve();
      const id = backend.newId();
      const entry = {
        date,
        type: gap < 0 ? 'out' : 'in',
        amount: Math.abs(gap) / 100,
        category: gap < 0 ? 'Cash short' : 'Cash extra',
        note: reason,
        by,
        createdAt: Date.now(),
        addedAt: NOW,
        fix: date,
      };
      return backend.commit([
        { path: P(unit, 'entries', id), mode: 'set', data: entry },
        { path: P(unit, 'days', date), mode: 'update', data: { reason, fixEntryId: id, fixedBy: by, fixedAt: NOW } },
        log(unit, { action: 'fix', date, entryId: id, after: entrySummary(entry), reason, by }),
      ]);
    },
  };
}
