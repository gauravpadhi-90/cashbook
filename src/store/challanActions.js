// Delivery challans (salary/jacquard/challans): the few details the supervisor types from each
// handwritten challan sent for job work, and its photo in Google Drive. Nothing about money.
// { no, date, party, sarees (the total), lines: [{ design, name, sarees }] (by quality: the Salary app's
//   designs), email, by, at, photo: { state, id, size, email, at }, editedBy, editedAt, invoice: { id, no, date } }
// Invoices (salary/jacquard/invoices, the Invoices tick): the bill the accountant makes in Vyapar,
// given to every challan on it. { no, date, party, vyapar (its total in rupees, or null), by, at }
// Party prices (salary/jacquard/billing/prices, set by the master only): a price per saree for each
// quality and party, from a date: { gst, parties: { key: { name, designs: { designId: [{ from, price }] } } } }
import { NOW, DEL } from './now.js';

export function makeChallanStore(backend) {
  const S = (...r) => ['salary', 'jacquard', ...r];
  const log = (data) => ({ path: S('log', backend.newId()), mode: 'set', data: { ...data, at: NOW } });

  return {
    mode: backend.mode,

    // Returns the new id at once (its photo waits under it) and done, when Firebase has it.
    addChallan({ no, date, party, sarees, lines, email, by }) {
      const id = backend.newId();
      const data = { no, date, party, sarees, email, by, at: NOW };
      if (lines && lines.length) data.lines = lines;
      const done = backend.commit([
        { path: S('challans', id), mode: 'create', data },
        log({ action: 'challan-add', no, party, sarees, lines: linesWords(lines), date, by }),
      ]);
      return { id, done };
    },

    editChallan(challan, { no, date, party, sarees, lines }, by) {
      const data = { no, date, party, sarees, editedBy: by, editedAt: NOW };
      if (lines && lines.length) data.lines = lines;
      return backend.commit([
        { path: S('challans', challan.id), mode: 'update', data },
        log({ action: 'challan-edit', no, party, sarees, lines: linesWords(lines), date, by }),
      ]);
    },

    deleteChallan(challan, by) {
      return backend.commit([
        { path: S('challans', challan.id), mode: 'delete' },
        log({ action: 'challan-delete', no: challan.no, party: challan.party, sarees: challan.sarees, date: challan.date, by }),
      ]);
    },

    // Before a photo goes to Google Drive the challan is marked "sending" by this login: the Drive
    // script then knows the login may change this challan.
    photoSending(id, email) {
      return backend.commit([{ path: S('challans', id), mode: 'update', data: { photo: { state: 'sending', email, at: NOW } } }]);
    },
    photoKept(id, { id: fileId, size }, email) {
      return backend.commit([{ path: S('challans', id), mode: 'update', data: { photo: { state: 'kept', id: fileId, size: size || 0, email, at: NOW } } }]);
    },

    // ---- Invoices: one bill, many challans; all of it is saved together or not at all ----

    // Returns the new invoice's id at once and done, when Firebase has it.
    saveInvoice({ no, date, party, vyapar, challans, by }) {
      const id = backend.newId();
      const ref = { id, no, date };
      const writes = [{ path: S('invoices', id), mode: 'create', data: { no, date, party, vyapar: vyapar == null ? null : vyapar, by, at: NOW } }];
      for (const c of challans) writes.push({ path: S('challans', c.id), mode: 'update', data: { invoice: ref } });
      writes.push(log({ action: 'invoice-add', no, date, party, challans: nos(challans), sarees: sarees(challans), by }));
      return { id, done: backend.commit(writes) };
    },

    // A new no. or date goes on every challan of the invoice too.
    editInvoice(invoice, { no, date, vyapar }, challans, by) {
      const writes = [{ path: S('invoices', invoice.id), mode: 'update', data: { no, date, vyapar: vyapar == null ? null : vyapar, editedBy: by, editedAt: NOW } }];
      if (no !== invoice.no || date !== invoice.date) {
        for (const c of challans) writes.push({ path: S('challans', c.id), mode: 'update', data: { invoice: { id: invoice.id, no, date } } });
      }
      writes.push(log({ action: 'invoice-edit', no, date, party: invoice.party, vyapar: vyapar == null ? null : vyapar, by }));
      return backend.commit(writes);
    },

    addToInvoice(invoice, challans, by) {
      const writes = [{ path: S('invoices', invoice.id), mode: 'update', data: { editedBy: by, editedAt: NOW } }];
      for (const c of challans) writes.push({ path: S('challans', c.id), mode: 'update', data: { invoice: { id: invoice.id, no: invoice.no, date: invoice.date } } });
      writes.push(log({ action: 'invoice-more', no: invoice.no, party: invoice.party, challans: nos(challans), by }));
      return backend.commit(writes);
    },

    // Taking the last challan off an invoice deletes the invoice.
    removeFromInvoice(invoice, challan, left, by) {
      const writes = [{ path: S('challans', challan.id), mode: 'update', data: { invoice: DEL } }];
      if (left > 0) {
        writes.push({ path: S('invoices', invoice.id), mode: 'update', data: { editedBy: by, editedAt: NOW } });
        writes.push(log({ action: 'invoice-less', no: invoice.no, party: invoice.party, challans: challan.no, by }));
      } else {
        writes.push({ path: S('invoices', invoice.id), mode: 'delete' });
        writes.push(log({ action: 'invoice-delete', no: invoice.no, party: invoice.party, challans: challan.no, by }));
      }
      return backend.commit(writes);
    },

    deleteInvoice(invoice, challans, by) {
      const writes = [{ path: S('invoices', invoice.id), mode: 'delete' }];
      for (const c of challans) writes.push({ path: S('challans', c.id), mode: 'update', data: { invoice: DEL } });
      writes.push(log({ action: 'invoice-delete', no: invoice.no, party: invoice.party, challans: nos(challans), by }));
      return backend.commit(writes);
    },

    // The master only: the whole price list (with the GST %) and a line for the history.
    savePrices({ gst, parties }, change, by) {
      return backend.commit([
        { path: S('billing', 'prices'), mode: 'set', data: { gst: Number(gst) || 0, parties: parties || {}, by, at: NOW } },
        log({ action: 'prices', change, by }),
      ]);
    },
  };
}

const nos = (challans) => challans.map((c) => c.no).join(', ');
const linesWords = (lines) => (lines || []).map((l) => l.name + ' ' + l.sarees).join(', ');
const sarees = (challans) => challans.reduce((n, c) => n + (Number(c.sarees) || 0), 0);
