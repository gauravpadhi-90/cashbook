// The bank passbook (Cashbook › Bank). Rows come only from uploaded statements and card bills.
//
//   bank/{group}       group: jacquard | viscose | personal (personal: only your own login can read it)
//     accounts { id: { name, bank, last4, kind: 'bank' | 'od' | 'card', order, last: { date, bal },
//                      bill: { total, min, due, date }, loan } }
//     names    { matchText: party }         a remark's steady text → its party, remembered
//     parties  { party: { cat, loan } }       a party's category (and the loan its EMIs belong to)
//     cats     { name: { type } }             your own categories (type: out | in | move)
//   bank/{group}/months/{acct}_{YYYY-MM}  { acct, month, rows: { id: { date, vdate, text, ref, dr, cr,
//                                           bal, seq, up, party, cat } } }   (money in paise)
//   bank/{group}/uploads/{id}             { acct, file, kind, from, to, added, skipped, ids: { month: [id] },
//                                           bill, at, by, drive: { state, id, size, email, at } }
//     (kind 'file': a file kept without reading rows; drive: where the file is kept in Google Drive:
//      waiting on the phone, sending, or kept with its Drive id)
//   bank/{group}/log/{id}                 { action, ..., by, at }
import { NOW, DEL } from './now.js';
import { monthKey, shiftMonth } from '../lib/dates.js';

export const GROUPS = ['jacquard', 'viscose', 'personal'];
export const GROUP_NAMES = { jacquard: 'Jacquard Saree', viscose: 'Viscose RFD', personal: 'Personal & trading' };
export const KINDS = { bank: 'Bank account', od: 'OD / CC account', card: 'Credit card' };

export const monthDocId = (acct, month) => acct + '_' + month;

export function makeBankStore(backend) {
  const G = (group, ...rest) => ['bank', group, ...rest];
  const log = (group, item) => ({ path: G(group, 'log', backend.newId()), mode: 'set', data: { ...item, at: NOW } });
  const commit = (writes) => backend.commit(writes);

  // The latest row left in an account (after an upload is undone), looking back up to two years.
  async function lastRow(group, acct, fromMonth) {
    for (let i = 0, m = fromMonth; i < 24; i++, m = shiftMonth(m, -1)) {
      const doc = await backend.read(G(group, 'months', monthDocId(acct, m)));
      const rows = doc && doc.rows ? Object.values(doc.rows) : [];
      if (rows.length) {
        const last = rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.seq || 0) - (b.seq || 0))).pop();
        return { date: last.date, bal: last.bal == null ? null : last.bal };
      }
    }
    return null;
  }

  return {
    mode: backend.mode,
    newId: () => backend.newId(),
    watchGroup: (group, cb) => backend.watchDoc(G(group), cb),
    watchMonth: (group, acct, month, cb) => backend.watchDoc(G(group, 'months', monthDocId(acct, month)), cb),
    readMonth: (group, acct, month) => backend.read(G(group, 'months', monthDocId(acct, month))),
    watchUploads: (group, cb) => backend.watchCol(G(group, 'uploads'), cb),

    addAccount(group, fields, by) {
      const id = 'a' + backend.newId().slice(0, 12);
      return commit([
        { path: G(group), mode: 'merge', data: { accounts: { [id]: { ...fields, order: Date.now() } } } },
        log(group, { action: 'bank-account-add', name: fields.name, by }),
      ]).then(() => id);
    },
    editAccount(group, id, fields, by) {
      const data = {};
      for (const [k, v] of Object.entries(fields)) data[k] = v === '' && k === 'loan' ? DEL : v;
      return commit([{ path: G(group), mode: 'merge', data: { accounts: { [id]: data } } }, log(group, { action: 'bank-account-edit', name: fields.name || id, by })]);
    },

    // rows: the new rows (with ids), in date order. Already-saved rows are left as they are.
    // keep: { email } to keep the file itself in Google Drive (it waits on the phone first).
    saveUpload(group, { acct, file, kind, rows, skipped, from, to, bill, last, keep }, by) {
      const upId = backend.newId();
      const byMonth = {};
      rows.forEach((r, i) => {
        const m = monthKey(r.date);
        const row = { date: r.date, text: r.text || '', dr: r.dr || 0, cr: r.cr || 0, seq: r.seq ?? i, up: upId };
        if (r.bal != null) row.bal = r.bal;
        if (r.vdate) row.vdate = r.vdate;
        if (r.ref) row.ref = r.ref;
        (byMonth[m] = byMonth[m] || {})[r.id] = row;
      });
      const writes = Object.entries(byMonth).map(([m, map]) => ({ path: G(group, 'months', monthDocId(acct, m)), mode: 'merge', data: { acct, month: m, rows: map } }));
      const ids = {};
      for (const [m, map] of Object.entries(byMonth)) ids[m] = Object.keys(map);
      const up = { acct, file: String(file || '').slice(0, 120), kind: kind || 'statement', from, to, added: rows.length, skipped: skipped || 0, ids, by, at: NOW };
      if (bill) up.bill = bill;
      if (keep) up.drive = { state: 'waiting', email: keep.email };
      writes.push({ path: G(group, 'uploads', upId), mode: 'set', data: up });
      const acc = {};
      if (last) acc.last = last;
      if (bill) acc.bill = bill;
      if (Object.keys(acc).length) writes.push({ path: G(group), mode: 'merge', data: { accounts: { [acct]: acc } } });
      writes.push(log(group, { action: 'bank-upload', acct, file: up.file, added: rows.length, skipped: up.skipped, from, to, by }));
      return commit(writes).then(() => upId);
    },

    // A file kept with an account without reading rows (a contract note, a ledger, a loan letter).
    keepFile(group, { acct, file, email, today }, by) {
      const upId = backend.newId();
      const up = { acct, file: String(file || '').slice(0, 120), kind: 'file', from: today, to: today, added: 0, skipped: 0, ids: {}, by, at: NOW, drive: { state: 'waiting', email } };
      return { id: upId, done: commit([{ path: G(group, 'uploads', upId), mode: 'set', data: up }, log(group, { action: 'bank-keep-file', acct, file: up.file, by })]) };
    },
    removeFile(group, upload, by) {
      return commit([
        { path: G(group, 'uploads', upload.id), mode: 'delete' },
        log(group, { action: 'bank-file-remove', acct: upload.acct, file: upload.file, by }),
      ]);
    },
    driveSending(group, upId, email) {
      return commit([{ path: G(group, 'uploads', upId), mode: 'update', data: { drive: { state: 'sending', email, at: NOW } } }]);
    },
    driveKept(group, upId, { id, size }, email) {
      return commit([{ path: G(group, 'uploads', upId), mode: 'update', data: { drive: { state: 'kept', id, size: size || 0, email, at: NOW } } }]);
    },

    // Takes back the rows an upload added (rows it found already saved stay).
    async undoUpload(group, upload, account, by) {
      const writes = [];
      for (const [m, list] of Object.entries(upload.ids || {})) {
        const del = {};
        list.forEach((id) => (del[id] = DEL));
        writes.push({ path: G(group, 'months', monthDocId(upload.acct, m)), mode: 'merge', data: { rows: del } });
      }
      writes.push({ path: G(group, 'uploads', upload.id), mode: 'delete' });
      writes.push(log(group, { action: 'bank-upload-undo', acct: upload.acct, file: upload.file, added: upload.added, by }));
      await commit(writes);
      // The account's last row may have come from this upload.
      if (account && account.last && account.last.date >= upload.from) {
        const last = await lastRow(group, upload.acct, monthKey(account.last.date));
        await commit([{ path: G(group), mode: 'merge', data: { accounts: { [upload.acct]: { last: last || DEL } } } }]);
      }
    },

    // A remark's steady text → party (empty party forgets it).
    setName(group, key, party, by) {
      return commit([
        { path: G(group), mode: 'merge', data: { names: { [key]: party ? party : DEL } } },
        log(group, { action: 'bank-name', key, party: party || '', by }),
      ]);
    },
    setParty(group, party, fields, by) {
      const data = {};
      for (const [k, v] of Object.entries(fields)) data[k] = v === '' || v == null ? DEL : v;
      return commit([
        { path: G(group), mode: 'merge', data: { parties: { [party]: data } } },
        log(group, { action: 'bank-party', party, ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v || ''])), by }),
      ]);
    },
    // One row's own party or category ('' goes back to the remembered one).
    setRow(group, acct, date, id, fields, by) {
      const data = {};
      for (const [k, v] of Object.entries(fields)) data[k] = v === '' || v == null ? DEL : v;
      return commit([
        { path: G(group, 'months', monthDocId(acct, monthKey(date))), mode: 'merge', data: { rows: { [id]: data } } },
        log(group, { action: 'bank-row', acct, date, ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v || ''])), by }),
      ]);
    },
    addCategory(group, name, type, by) {
      return commit([{ path: G(group), mode: 'merge', data: { cats: { [name]: { type } } } }, log(group, { action: 'bank-cat', name, type, by })]);
    },
    // Names from the old software (name_mapping.json): { matchText: party }.
    importNames(group, map, by) {
      return commit([{ path: G(group), mode: 'merge', data: { names: map } }, log(group, { action: 'bank-import-names', count: Object.keys(map).length, by })]);
    },
  };
}
