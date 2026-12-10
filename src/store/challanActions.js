// Delivery challans (salary/jacquard/challans): the few details the supervisor types from each
// handwritten challan sent for job work, and its photo in Google Drive. Nothing about money.
// { no, date, party, sarees, email, by, at, photo: { state, id, size, email, at }, editedBy, editedAt }
import { NOW } from './now.js';

export function makeChallanStore(backend) {
  const S = (...r) => ['salary', 'jacquard', ...r];
  const log = (data) => ({ path: S('log', backend.newId()), mode: 'set', data: { ...data, at: NOW } });

  return {
    mode: backend.mode,

    // Returns the new id at once (its photo waits under it) and done, when Firebase has it.
    addChallan({ no, date, party, sarees, email, by }) {
      const id = backend.newId();
      const done = backend.commit([
        { path: S('challans', id), mode: 'create', data: { no, date, party, sarees, email, by, at: NOW } },
        log({ action: 'challan-add', no, party, sarees, date, by }),
      ]);
      return { id, done };
    },

    editChallan(challan, { no, date, party, sarees }, by) {
      return backend.commit([
        { path: S('challans', challan.id), mode: 'update', data: { no, date, party, sarees, editedBy: by, editedAt: NOW } },
        log({ action: 'challan-edit', no, party, sarees, date, by }),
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
  };
}
