// Bill files on their way to Google Drive. A file waits on the phone first (lib/waiting.js), so a
// bill added with no internet isn't lost, and goes up when it can.
import { backend, files } from '../store/index.js';
import { makeBillStore } from '../store/billActions.js';
import { waitAdd, waitAll, waitRemove } from '../lib/waiting.js';
import { shrinkPhoto } from '../lib/photo.js';
import { billFolders, billName } from '../lib/bills.js';

export const billStore = makeBillStore(backend);
export const MAX_BILL = 10 * 1024 * 1024;
export const kindOf = (where) => (where === 'bank' ? 'bankBill' : 'bill');

// What the person picked, ready to keep: a photo made smaller, or the PDF as it is.
export async function readBill(file) {
  const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  if (pdf) {
    if (file.size > MAX_BILL) throw Object.assign(new Error('bad-size'), { code: 'bad-size' });
    return { blob: file.slice(0, file.size, 'application/pdf'), mime: 'application/pdf', name: file.name || 'Bill.pdf' };
  }
  return { blob: await shrinkPhoto(file), mime: 'image/jpeg', name: file.name || 'Photo' };
}

// Saves a picked bill: its record, then the file on this phone, then up to Google Drive.
// bill: { for, date, amount (paise), what, supplier, no }.
export async function saveBill(ctx, { where = 'books', unit, bill, picked }) {
  const name = billName({ date: bill.date || ctx.today, what: bill.supplier || bill.what, amount: bill.amount, mime: picked.mime });
  const { id, done } = billStore.add(where, unit, { for: bill.for, supplier: bill.supplier, no: bill.no, date: bill.date, amount: (bill.amount || 0) / 100, name }, { by: ctx.name, email: ctx.access.email, what: name });
  const key = 'bill:' + id;
  await waitAdd({ key, kind: 'bill', where, unit, id, folders: billFolders(unit, bill.date || ctx.today), name, mime: picked.mime, blob: picked.blob, at: Date.now() });
  done.then(
    () => flushBills(ctx),
    () => waitRemove(key)
  );
  return done;
}

let flushing = null;
export function flushBills(ctx) {
  if (flushing) return flushing;
  const email = ctx.access.email;
  flushing = (async () => {
    let sent = 0;
    let error = null;
    for (const it of (await waitAll()).filter((x) => x.kind === 'bill')) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        error = { code: 'offline' };
        break;
      }
      const path = billStore.path(it.where, it.unit, it.id);
      try {
        await billStore.sending(path, email);
        const r = await files.put(ctx.drive, { kind: kindOf(it.where), path, folders: it.folders, name: it.name, mime: it.mime, blob: it.blob });
        await billStore.kept(path, { ...r, mime: it.mime }, email);
        await waitRemove(it.key);
        sent += 1;
      } catch (e) {
        const code = String((e && (e.code || e.message)) || '');
        // The record is gone (the bill was taken away): the file has nowhere to go.
        if (code === 'not-found' || code.includes('No document to update')) await waitRemove(it.key);
        error = e;
        // Nothing more can go up now; the files stay on the phone.
        if (['no-drive', 'offline', 'login-expired', 'script-missing', 'script-not-web-app', 'bad-path'].includes(code)) break;
      }
    }
    return { sent, error };
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export const waitingBillFiles = async () => (await waitAll()).filter((x) => x.kind === 'bill');

// The bill's file: still on this phone, or from Google Drive.
export async function getBill(ctx, where, unit, bill) {
  const here = (await waitingBillFiles()).find((x) => x.id === bill.id);
  if (here) return { name: here.name, blob: here.blob };
  const f = bill.file || {};
  if (f.state !== 'kept' || !f.id) throw Object.assign(new Error('bill-other-phone'), { code: 'bill-other-phone' });
  const r = await files.open(ctx.drive, { kind: kindOf(where), path: billStore.path(where, unit, bill.id), id: f.id, size: f.size });
  return { name: bill.name || r.name, blob: r.blob };
}

// Takes a bill away: its record first, then its file (to Google Drive's bin).
export async function removeBill(ctx, where, unit, bill, what) {
  await billStore.remove(where, unit, bill, { by: ctx.name, what });
  await waitRemove('bill:' + bill.id);
  const f = bill.file || {};
  if (f.state === 'kept' && f.id) await files.bin(ctx.drive, { kind: kindOf(where), path: billStore.path(where, unit, bill.id), id: f.id }).catch(() => {});
}
