// Photos and voice notes opened once are kept on the phone for 7 days (owner's yes, 23 Dec 2026), so
// playing a voice note again (also after changing tabs) needs no new download from Google Drive.
// Those of a breakdown not yet solved or a task not yet done stay until it is closed (his words:
// "if a query is not solved or if a task is not completed, it will stay"), then 7 more days;
// at most 60 days in all.
// They are kept in the browser's own file store (Cache Storage), never sent anywhere. Videos and
// anything over 3 MB are not kept.
const STORE = 'cashbook-media';
export const KEEP_DAYS = 7;
const MAX = 3 * 1024 * 1024; // letters of the file's base64 text
const DAY = 24 * 3600 * 1000;
export const HOLD_DAYS = 60;

const ok = () => typeof caches !== 'undefined' && caches && typeof caches.open === 'function';
const addr = (key) => 'https://kept.media/' + encodeURIComponent(key);

// Worth keeping: what the script sent back (a { mime, data } answer), not a video, not too big.
export function keepable(r) {
  return !!r && typeof r.data === 'string' && r.data.length <= MAX && !/^video\//i.test(String(r.mime || '')) && r.kind !== 'video';
}

export function fresh(at, now = Date.now(), held = false) {
  return Number(at) > 0 && now - Number(at) < (held ? HOLD_DAYS : KEEP_DAYS) * DAY;
}
const heldOf = (hit) => hit.headers.get('x-hold') === '1';
const store = (c, key, r, hold) =>
  c.put(addr(key), new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json', 'x-at': String(Date.now()), 'x-hold': hold ? '1' : '0' } }));

// One download per file at a time: a tap while it is already coming waits for that same download.
const coming = new Map();

// The kept answer for a key, or what load() gives (then kept). A failing store never stops loading.
// hold: the breakdown or task is still open, so keep it until it is closed.
export function kept(key, load, hold) {
  if (coming.has(key)) return coming.get(key);
  const p = keptNow(key, load, hold).finally(() => coming.delete(key));
  coming.set(key, p);
  return p;
}

// Voice notes fetched ahead, before anyone taps play (owner's yes, 23 Dec 2026): one after another
// in the background, at most 12 waiting, with no download bar. Mistakes are ignored: the tap tries again.
const queue = [];
let running = false;
export function soon(key, load, hold) {
  if (coming.has(key) || queue.some((q) => q.key === key) || queue.length >= 12) return;
  queue.push({ key, load, hold });
  if (!running) next();
}
function next() {
  const q = queue.shift();
  if (!q) {
    running = false;
    return;
  }
  running = true;
  kept(q.key, q.load, q.hold)
    .catch(() => {})
    .then(next);
}

async function keptNow(key, load, hold) {
  let c = null;
  if (ok()) {
    try {
      c = await caches.open(STORE);
      const hit = await c.match(addr(key));
      if (hit) {
        const at = Number(hit.headers.get('x-at'));
        const was = heldOf(hit);
        if (fresh(at, Date.now(), was)) {
          const r = await hit.json();
          // Now closed: its 7 days start today. Still open: the 60 days start again.
          if (was !== !!hold || hold) store(c, key, r, hold).catch(() => {});
          return r;
        }
        await c.delete(addr(key));
      }
    } catch (e) {
      c = null;
    }
  }
  const r = await load();
  if (c && keepable(r)) store(c, key, r, hold).then(() => tidy(c)).catch(() => {});
  return r;
}

// Clear what is past its days.
async function tidy(c) {
  const keys = await c.keys();
  for (const k of keys) {
    const hit = await c.match(k);
    if (!hit || !fresh(Number(hit.headers.get('x-at')), Date.now(), heldOf(hit))) await c.delete(k);
  }
}
