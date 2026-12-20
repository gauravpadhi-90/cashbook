// Logins and their rights (P&L › Setup › Logins). Only the master login may change them.
//   access/{email}  { email, name, areas: { area: ['see', 'add', 'edit', 'delete'] }, removed?, by, at }
// Firebase's safety rules read a login's document on every request. A removed login keeps its
// document with no rights, so nothing it had before the logins page comes back.
// Every change also writes a line to the salary history (the P&L's change history).
import { NOW } from './now.js';
import { tidyAreas, EVERYTHING, SUPERVISOR } from '../lib/access.js';

export function makeAccessStore(backend) {
  const A = (email) => ['access', String(email).trim().toLowerCase()];
  const slog = (item) => ({ path: ['salary', 'jacquard', 'log', backend.newId()], mode: 'set', data: { ...item, at: NOW } });
  const docOf = ({ email, name, areas }, by, extra = {}) => ({
    email: String(email).trim().toLowerCase(),
    name: String(name || '').trim().slice(0, 40),
    areas: tidyAreas(areas),
    by,
    at: NOW,
    ...extra,
  });

  return {
    watchOwn: (email, cb) => backend.watchDoc(A(email || '-'), cb),
    watchAll: (cb) => backend.watchCol(['access'], cb),

    // A new login: its Firebase account (an email that already has one keeps its own password) and
    // its ticks. Returns { existed }.
    async addLogin({ email, password, name, areas }, by) {
      const e = String(email).trim().toLowerCase();
      let existed = false;
      try {
        await backend.createLogin(e, password);
      } catch (err) {
        if (!String((err && err.code) || '').includes('email-already-in-use')) throw err;
        existed = true;
      }
      await backend.commit([
        { path: A(e), mode: 'set', data: docOf({ email: e, name, areas }, by) },
        slog({ action: 'login-add', email: e, name, by }),
      ]);
      return { existed };
    },

    saveLogin({ email, name, areas }, by) {
      return backend.commit([
        { path: A(email), mode: 'set', data: docOf({ email, name, areas }, by) },
        slog({ action: 'login-rights', email: String(email).toLowerCase(), name, by }),
      ]);
    },

    // Takes every right away at once (its Firebase account stays, but opens nothing).
    // supervisors: the old list on the salary settings; the login leaves it too.
    removeLogin({ email, name }, supervisors, by) {
      const e = String(email).toLowerCase();
      const writes = [{ path: A(e), mode: 'set', data: docOf({ email: e, name, areas: {} }, by, { removed: true }) }];
      if ((supervisors || []).includes(e)) writes.push({ path: ['salary', 'jacquard'], mode: 'merge', data: { supervisors: supervisors.filter((x) => x !== e) } });
      writes.push(slog({ action: 'login-remove', email: e, name, by }));
      return backend.commit(writes);
    },

    // Which email is the master (yours) and which the shared login (Dad's phone), kept on the jacquard
    // book: the rules copied from the apps are filled in from it.
    // Your own name (the master's), written on what you save from any phone or computer. Kept with the
    // logins record; unlike the emails it keeps its capitals.
    setMasterName(name) {
      const n = String(name || '').trim().slice(0, 40);
      return backend.commit([{ path: ['books', 'jacquard'], mode: 'merge', data: { logins: { meName: n } } }]);
    },

    recordLogins(fields) {
      const logins = {};
      for (const [k, v] of Object.entries(fields)) if (v) logins[k] = String(v).trim().toLowerCase();
      return backend.commit([{ path: ['books', 'jacquard'], mode: 'merge', data: { logins } }]);
    },

    // The logins made before the logins page (the shared login and the supervisors) come in with
    // exactly what they could do. have: emails that already have a document. Returns how many came in.
    async bringIn({ shared, supervisors, have }, by) {
      const known = new Set((have || []).map((x) => String(x).toLowerCase()));
      const writes = [];
      const add = (email, name, areas) => {
        const e = String(email || '').trim().toLowerCase();
        if (!e || known.has(e)) return;
        known.add(e);
        writes.push({ path: A(e), mode: 'set', data: docOf({ email: e, name, areas }, by, { from: 'before' }) });
      };
      add(shared, 'Shared login', EVERYTHING);
      for (const s of supervisors || []) add(s, 'Supervisor', SUPERVISOR);
      if (!writes.length) return 0;
      writes.push(slog({ action: 'login-bring', count: writes.length, by }));
      await backend.commit(writes);
      return writes.length - 1;
    },
  };
}
