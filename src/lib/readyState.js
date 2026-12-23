// The Ready light (owner's yes, 23 Dec 2026): each part of an app says whether it is up to date —
// the data from Firebase, the job card's answer from the Google script — and the light at the top
// turns green only when all of them are.
const parts = new Map(); // name -> true (up to date) | false (still coming)
const subs = new Set();

function tell() {
  const all = summary();
  subs.forEach((f) => f(all));
}

export function setPart(name, ok) {
  if (parts.get(name) === !!ok) return;
  parts.set(name, !!ok);
  tell();
}

export function dropPart(name) {
  if (parts.delete(name)) tell();
}

// { ready: every part up to date, waiting: how many are still coming }
export function summary() {
  let waiting = 0;
  parts.forEach((ok) => {
    if (!ok) waiting++;
  });
  return { ready: waiting === 0, waiting };
}

export function onReady(f) {
  subs.add(f);
  f(summary());
  return () => subs.delete(f);
}

// Firebase listeners: each is 'still coming' until Firebase itself has answered (not only the
// phone's saved copy). A listener that ends or fails no longer holds the light back.
let seq = 0;
export function trackListener() {
  const name = 'fb' + ++seq;
  setPart(name, false);
  return {
    seen(fromCache) {
      setPart(name, !fromCache);
    },
    done() {
      dropPart(name);
    },
  };
}

// The app's own files: is the page the phone shows the newest one on the website? Compares the
// names of its script files (they change with each version) with a fresh copy of the page.
export function scriptNames(html) {
  return [...String(html).matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g)].map((m) => m[1].split('/').pop()).sort().join(',');
}
