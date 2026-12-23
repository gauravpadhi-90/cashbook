// Backend on Google Firebase: Firestore for the data, email + password sign-in.
// One shared account is used by everyone who may open the cashbook.
// Works offline: changes show at once and reach Firebase when the phone is online.

import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  doc,
  collection,
  getDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  where,
  getDocs,
  Timestamp,
  writeBatch,
  serverTimestamp,
  deleteField,
} from 'firebase/firestore';
import { NOW, DEL } from './now.js';
import { trackListener } from '../lib/readyState.js';

// Firestore times -> plain milliseconds.
function plain(data) {
  const out = {};
  for (const [k, v] of Object.entries(data)) out[k] = v && typeof v.toMillis === 'function' ? v.toMillis() : v;
  return out;
}

// NOW -> server time, DEL -> remove the field; nested maps are converted too.
export const withNow = (data) => {
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === NOW) out[k] = serverTimestamp();
    else if (v === DEL) out[k] = deleteField();
    else if (v && typeof v === 'object' && !Array.isArray(v)) out[k] = withNow(v);
    else out[k] = v;
  }
  return out;
};

// Safari on iPhones and Macs (and every iPhone browser, which runs on Safari's engine underneath)
// can hold Firebase's replies for up to 30 seconds (firebase-js-sdk issue 9789, Safari 26.4 and
// later). Long polling avoids that; other browsers keep the default connection.
export function needsLongPolling(nav = typeof navigator !== 'undefined' ? navigator : null) {
  return !!nav && /Apple/.test(nav.vendor || '');
}

export function createFirebaseBackend(config) {
  const app = initializeApp(config);
  // A field left undefined is skipped instead of making the whole save fail.
  const net = { ignoreUndefinedProperties: true, ...(needsLongPolling() ? { experimentalForceLongPolling: true } : {}) };
  let db;
  try {
    db = initializeFirestore(app, { ...net, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    db = initializeFirestore(app, { ...net, localCache: memoryLocalCache() });
  }
  const auth = getAuth(app);
  const est = { serverTimestamps: 'estimate' };

  return {
    mode: 'firebase',
    onAuth(cb) {
      return onAuthStateChanged(auth, (u) => cb(u ? { email: u.email } : null));
    },
    signIn(email, password) {
      return signInWithEmailAndPassword(auth, email, password);
    },
    signOut() {
      return signOut(auth);
    },
    newId() {
      return doc(collection(db, 'ids')).id;
    },
    // async: data Firebase refuses (for example a list inside a list) comes back as a failed save
    // the screen can report, never as an error that stops the screen halfway.
    async commit(writes) {
      const batch = writeBatch(db);
      for (const w of writes) {
        const ref = doc(db, ...w.path);
        if (w.mode === 'delete') batch.delete(ref);
        else if (w.mode === 'update') batch.update(ref, withNow(w.data));
        else if (w.mode === 'merge') batch.set(ref, withNow(w.data), { merge: true });
        else batch.set(ref, withNow(w.data)); // 'set' and 'create' (the safety rules refuse a second create)
      }
      return batch.commit();
    },
    watchBook(unit, cb) {
      const state = { ready: false, settings: null, categories: null, locks: {}, checks: null, entries: [], days: {} };
      const got = { settings: false, entries: false, days: false };
      const push = () => {
        state.ready = got.settings && got.entries && got.days;
        cb({ ...state });
      };
      // A refused read (for example, safety rules not published yet) is shown, not left loading.
      const fail = (err) => {
        state.error = (err && err.code) || 'error';
        got.settings = got.entries = got.days = true;
        push();
      };
      const un = [
        onSnapshot(doc(db, 'books', unit), (snap) => {
          state.settings = snap.exists() ? snap.data().settings || null : null;
          state.categories = snap.exists() ? snap.data().categories || null : null;
          const locks = snap.exists() ? snap.data(est).locks || {} : {};
          state.locks = Object.fromEntries(Object.entries(locks).map(([m, v]) => [m, plain(v || {})]));
          state.checks = snap.exists() ? snap.data().checks || null : null;
          got.settings = true;
          push();
        }, fail),
        onSnapshot(collection(db, 'books', unit, 'entries'), (snap) => {
          state.entries = snap.docs.map((d) => ({ id: d.id, ...plain(d.data(est)) }));
          got.entries = true;
          push();
        }, fail),
        onSnapshot(collection(db, 'books', unit, 'days'), (snap) => {
          const days = {};
          snap.docs.forEach((d) => {
            const v = plain(d.data(est));
            days[d.id] = { ...v, countedAt: v.countedAt || Date.now() };
          });
          state.days = days;
          got.days = true;
          push();
        }, fail),
      ];
      return () => un.forEach((f) => f());
    },
    // A list's records saved since a time (by their 'at'), newest first: read once.
    // Documents whose field is at least a value (a date like '2026-12-14'), up to max.
    async since(path, field, min, max = 1000) {
      const q = query(collection(db, ...path), where(field, '>=', min), orderBy(field, 'desc'), limit(max));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...plain(d.data(est)) }));
    },
    async recent(path, sinceMs, max = 1000) {
      const q = query(collection(db, ...path), where('at', '>=', Timestamp.fromMillis(sinceMs)), orderBy('at', 'desc'), limit(max));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...plain(d.data(est)) }));
    },
    watchLog(unit, cb) {
      const q = query(collection(db, 'books', unit, 'log'), orderBy('at', 'desc'), limit(200));
      return onSnapshot(
        q,
        (snap) => cb({ ready: true, items: snap.docs.map((d) => ({ id: d.id, ...plain(d.data(est)) })) }),
        (err) => cb({ ready: true, items: [], error: (err && err.code) || 'error' })
      );
    },
    // Each listener also tells the Ready light whether Firebase itself has answered yet.
    watchCol(path, cb) {
      const tr = trackListener();
      let had = false;
      const un = onSnapshot(
        collection(db, ...path),
        { includeMetadataChanges: true },
        (snap) => {
          tr.seen(snap.metadata.fromCache);
          // A change of only "from the phone / from Firebase" needs no new list.
          if (had && !snap.docChanges().length) return;
          had = true;
          cb({ ready: true, items: snap.docs.map((d) => ({ id: d.id, ...plain(d.data(est)) })) });
        },
        (err) => {
          tr.done();
          cb({ ready: true, items: [], error: (err && err.code) || 'error' });
        }
      );
      return () => {
        tr.done();
        un();
      };
    },
    // fromCache: true until Firebase itself has answered (offline, the phone's copy answers first).
    // opts.server: also tell when Firebase's own answer arrives (it may not change the data).
    watchDoc(path, cb, opts = {}) {
      const tr = trackListener();
      let last = null;
      const un = onSnapshot(
        doc(db, ...path),
        { includeMetadataChanges: true },
        (snap) => {
          tr.seen(snap.metadata.fromCache);
          // Without opts.server, a change of only "from the phone / from Firebase" is not passed on.
          const key = (snap.exists() ? 1 : 0) + ':' + (opts.server ? snap.metadata.fromCache : '');
          const data = snap.exists() ? plain(snap.data(est)) : null;
          const sig = key + JSON.stringify(data);
          if (sig === last) return;
          last = sig;
          cb({ ready: true, data, fromCache: snap.metadata.fromCache });
        },
        (err) => {
          tr.done();
          cb({ ready: true, data: null, error: (err && err.code) || 'error' });
        }
      );
      return () => {
        tr.done();
        un();
      };
    },
    // Makes a new email + password login without signing the current person out.
    async createLogin(email, password) {
      const second = initializeApp(config, 'second-' + Date.now());
      try {
        const a = getAuth(second);
        await createUserWithEmailAndPassword(a, email, password);
        await signOut(a);
      } finally {
        await deleteApp(second);
      }
    },
    async read(path) {
      const snap = await getDoc(doc(db, ...path));
      return snap.exists() ? plain(snap.data(est)) : null;
    },
    // This login's token, for the Google Drive script (it asks Firebase with it what the login may do).
    async idToken() {
      const u = auth.currentUser;
      if (!u) throw codeError('login-expired');
      return u.getIdToken();
    },
    // This phone's address for notifications (asks the person to allow them first).
    async pushToken() {
      const m = await import('firebase/messaging');
      if (typeof Notification === 'undefined' || !('serviceWorker' in navigator) || !(await m.isSupported())) throw codeError('push-unsupported');
      const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (perm !== 'granted') throw codeError('push-denied');
      const reg = await navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js');
      await navigator.serviceWorker.ready;
      return m.getToken(m.getMessaging(app), { serviceWorkerRegistration: reg });
    },
  };
}

function codeError(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}
