// Photos and voice notes opened once are kept on the phone for 7 days (owner's yes, 23 Dec 2026), so
// playing a voice note again (also after changing tabs) needs no new download from Google Drive.
// They are kept in the browser's own file store (Cache Storage), never sent anywhere. Videos and
// anything over 3 MB are not kept.
const STORE = 'cashbook-media';
export const KEEP_DAYS = 7;
const MAX = 3 * 1024 * 1024; // letters of the file's base64 text
const DAY = 24 * 3600 * 1000;

const ok = () => typeof caches !== 'undefined' && caches && typeof caches.open === 'function';
const addr = (key) => 'https://kept.media/' + encodeURIComponent(key);

// Worth keeping: what the script sent back (a { mime, data } answer), not a video, not too big.
export function keepable(r) {
  return !!r && typeof r.data === 'string' && r.data.length <= MAX && !/^video\//i.test(String(r.mime || '')) && r.kind !== 'video';
}

export function fresh(at, now = Date.now()) {
  return Number(at) > 0 && now - Number(at) < KEEP_DAYS * DAY;
}

// One download per file at a time: a tap while it is already coming waits for that same download.
const coming = new Map();

// The kept answer for a key, or what load() gives (then kept). A failing store never stops loading.
export function kept(key, load) {
  if (coming.has(key)) return coming.get(key);
  const p = keptNow(key, load).finally(() => coming.delete(key));
  coming.set(key, p);
  return p;
}

// Voice notes fetched ahead, before anyone taps play (owner's yes, 23 Dec 2026): one after another
// in the background, at most 12 waiting, with no download bar. Mistakes are ignored: the tap tries again.
const queue = [];
let running = false;
export function soon(key, load) {
  if (coming.has(key) || queue.some((q) => q.key === key) || queue.length >= 12) return;
  queue.push({ key, load });
  if (!running) next();
}
function next() {
  const q = queue.shift();
  if (!q) {
    running = false;
    return;
  }
  running = true;
  kept(q.key, q.load)
    .catch(() => {})
    .then(next);
}

async function keptNow(key, load) {
  let c = null;
  if (ok()) {
    try {
      c = await caches.open(STORE);
      const hit = await c.match(addr(key));
      if (hit) {
        const at = Number(hit.headers.get('x-at'));
        if (fresh(at)) return await hit.json();
        await c.delete(addr(key));
      }
    } catch (e) {
      c = null;
    }
  }
  const r = await load();
  if (c && keepable(r)) {
    c.put(addr(key), new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json', 'x-at': String(Date.now()) } }))
      .then(() => tidy(c))
      .catch(() => {});
  }
  return r;
}

// Clear what is older than 7 days.
async function tidy(c) {
  const keys = await c.keys();
  for (const k of keys) {
    const hit = await c.match(k);
    if (!hit || !fresh(Number(hit.headers.get('x-at')))) await c.delete(k);
  }
}
