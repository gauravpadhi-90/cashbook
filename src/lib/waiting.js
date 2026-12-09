// Files waiting on this phone until Google Drive takes them (no internet, or Drive not set up yet).
// Kept in the browser's own database (IndexedDB), so they survive closing the app.
// An item: { key, kind, path: [...], folders: [...], name, mime, blob, at }

const DB = 'cashbook-waiting';
const STORE = 'files';
const memory = new Map(); // where IndexedDB is missing (tests, private browsing)
const listeners = new Set();

function openDb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'key' });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function run(mode, fn) {
  if (typeof indexedDB === 'undefined') return fn(null);
  let db;
  try {
    db = await openDb();
  } catch (e) {
    return fn(null);
  }
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    let out;
    const req = fn(t.objectStore(STORE));
    if (req && 'onsuccess' in req) req.onsuccess = () => (out = req.result);
    t.oncomplete = () => {
      db.close();
      resolve(out);
    };
    t.onerror = () => {
      db.close();
      reject(t.error);
    };
  });
}

function changed() {
  for (const fn of listeners) {
    try {
      fn();
    } catch (e) {
      // a closed screen
    }
  }
}

export async function waitAdd(item) {
  await run('readwrite', (st) => (st ? st.put(item) : memory.set(item.key, item)));
  changed();
}

export async function waitAll() {
  const list = await run('readonly', (st) => (st ? st.getAll() : null));
  return list || [...memory.values()];
}

export async function waitRemove(key) {
  await run('readwrite', (st) => (st ? st.delete(key) : memory.delete(key)));
  changed();
}

export function onWaitingChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
