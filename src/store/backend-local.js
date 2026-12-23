// Trial backend: keeps everything in this browser. Same shape as the Firebase backend.
import { NOW, DEL } from './now.js';

const KEY = 'cashbook-local-v2';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {
    return {};
  }
}

const copy = (v) => JSON.parse(JSON.stringify(v));

export function createLocalBackend() {
  let docs = load();
  const bookWatchers = {};
  const logWatchers = {};
  let seq = 0;

  // NOW -> the time, DEL -> left out (nested maps too, as Firebase does).
  const resolve = (data) => {
    const out = {};
    for (const [k, v] of Object.entries(data)) {
      if (v === DEL) continue;
      out[k] = v === NOW ? Date.now() : isMap(v) ? resolve(v) : v;
    }
    return out;
  };
  const isMap = (v) => v && typeof v === 'object' && !Array.isArray(v) && v !== NOW && v !== DEL;
  // Like Firestore's merge: nested maps merge, DEL removes a key, other values replace.
  const deepMerge = (target, patch) => {
    const out = { ...(target || {}) };
    for (const [k, v] of Object.entries(patch)) {
      if (v === DEL) delete out[k];
      else if (v === NOW) out[k] = Date.now();
      else if (isMap(v)) out[k] = deepMerge(isMap(out[k]) ? out[k] : {}, v);
      else out[k] = v;
    }
    return out;
  };
  const generic = new Set();

  function bookState(unit) {
    const pre = 'books/' + unit + '/';
    const entries = [];
    const days = {};
    for (const [k, v] of Object.entries(docs)) {
      if (k.startsWith(pre + 'entries/')) entries.push({ id: k.slice(pre.length + 8), ...copy(v) });
      else if (k.startsWith(pre + 'days/')) days[k.slice(pre.length + 5)] = copy(v);
    }
    const book = docs['books/' + unit];
    return {
      ready: true,
      settings: book && book.settings ? copy(book.settings) : null,
      categories: book && book.categories ? copy(book.categories) : null,
      locks: book && book.locks ? copy(book.locks) : {},
      checks: book && book.checks ? copy(book.checks) : null,
      entries,
      days,
    };
  }

  function logState(unit) {
    const pre = 'books/' + unit + '/log/';
    const items = Object.entries(docs)
      .filter(([k]) => k.startsWith(pre))
      .map(([k, v]) => ({ id: k.slice(pre.length), ...copy(v) }))
      .sort((a, b) => b.at - a.at)
      .slice(0, 200);
    return { ready: true, items };
  }

  function emit(units) {
    try {
      localStorage.setItem(KEY, JSON.stringify(docs));
    } catch (e) {
      /* storage full or blocked: keep working in memory */
    }
    for (const u of units) {
      for (const cb of bookWatchers[u] || []) cb(bookState(u));
      for (const cb of logWatchers[u] || []) cb(logState(u));
    }
    for (const g of generic) g();
  }

  function colState(path) {
    const pre = path.join('/') + '/';
    const items = [];
    for (const [k, v] of Object.entries(docs)) {
      if (k.startsWith(pre) && !k.slice(pre.length).includes('/')) items.push({ id: k.slice(pre.length), ...copy(v) });
    }
    return { ready: true, items };
  }

  return {
    mode: 'local',
    onAuth(cb) {
      cb({ local: true });
      return () => {};
    },
    async signIn() {},
    async signOut() {},
    newId() {
      seq += 1;
      return Date.now().toString(36) + seq.toString(36) + Math.random().toString(36).slice(2, 7);
    },
    async commit(writes) {
      // Trial mode only: a slow or failing connection can be tried out (used by the browser tests).
      const test = (k) => {
        try {
          return globalThis.localStorage ? globalThis.localStorage.getItem(k) : null;
        } catch (e) {
          return null;
        }
      };
      const delay = Number(test('cashbook-test-delay')) || 0;
      if (delay) await new Promise((r) => setTimeout(r, delay));
      if (test('cashbook-test-fail')) {
        const err = new Error('permission-denied');
        err.code = 'permission-denied';
        throw err;
      }
      // Refuse what Firebase refuses, so the trial and the tests catch it: a list inside a list.
      // Fields left undefined are skipped, as the Firebase backend is set to do.
      const clean = (v, inList) => {
        if (Array.isArray(v)) {
          if (inList) {
            const err = new Error('invalid-argument: Nested arrays are not supported');
            err.code = 'invalid-argument';
            throw err;
          }
          return v.map((x) => clean(x, true));
        }
        if (v && typeof v === 'object' && v !== NOW && v !== DEL) {
          const out = {};
          for (const [k, x] of Object.entries(v)) if (x !== undefined) out[k] = clean(x, false);
          return out;
        }
        return v;
      };
      writes = writes.map((w) => (w.data ? { ...w, data: clean(w.data, false) } : w));
      for (const w of writes) {
        if (w.mode === 'create' && docs[w.path.join('/')]) {
          const err = new Error('already-counted');
          err.code = 'already-counted';
          throw err;
        }
      }
      const touched = new Set();
      for (const w of writes) {
        const key = w.path.join('/');
        touched.add(w.path[1]);
        if (w.mode === 'delete') delete docs[key];
        else if (w.mode === 'update') {
          const cur = { ...(docs[key] || {}) };
          for (const [k, v] of Object.entries(w.data)) if (v === DEL) delete cur[k];
          docs[key] = { ...cur, ...resolve(w.data) };
        }
        else if (w.mode === 'merge') docs[key] = deepMerge(docs[key], w.data);
        else docs[key] = resolve(w.data);
      }
      emit(touched);
    },
    watchBook(unit, cb) {
      (bookWatchers[unit] = bookWatchers[unit] || new Set()).add(cb);
      cb(bookState(unit));
      return () => bookWatchers[unit].delete(cb);
    },
    watchLog(unit, cb) {
      (logWatchers[unit] = logWatchers[unit] || new Set()).add(cb);
      cb(logState(unit));
      return () => logWatchers[unit].delete(cb);
    },
    watchCol(path, cb) {
      const run = () => cb(colState(path));
      generic.add(run);
      run();
      return () => generic.delete(run);
    },
    watchDoc(path, cb) {
      const run = () => {
        const d = docs[path.join('/')];
        cb({ ready: true, data: d ? copy(d) : null });
      };
      generic.add(run);
      run();
      return () => generic.delete(run);
    },
    async createLogin() {},
    async idToken() {
      return 'trial';
    },
    async pushToken() {
      return 'trial-phone-' + Math.random().toString(36).slice(2, 10);
    },
    async since(path, field, min, max = 1000) {
      const pre = path.join('/') + '/';
      return Object.keys(docs)
        .filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes('/'))
        .map((k) => ({ id: k.slice(pre.length), ...copy(docs[k]) }))
        .filter((d) => d[field] != null && String(d[field]) >= String(min))
        .slice(0, max);
    },
    async recent(path, sinceMs, max = 1000) {
      const pre = path.join('/') + '/';
      return Object.keys(docs)
        .filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes('/'))
        .map((k) => ({ id: k.slice(pre.length), ...copy(docs[k]) }))
        .filter((d) => (Number(d.at) || 0) >= sinceMs)
        .sort((a, b) => (b.at || 0) - (a.at || 0))
        .slice(0, max);
    },
    async read(path) {
      const d = docs[path.join('/')];
      return d ? copy(d) : null;
    },
    // For tests.
    _reset() {
      docs = {};
    },
  };
}
