// Category lists per unit: { in: [{ name, active }], out: [...] }, kept on the unit's book.
// Off (inactive) categories stay in the list, but are not offered in the drop-down.
import { CATEGORIES, SUP_GIVE } from './ledger.js';

const key = (s) => String(s || '').trim().toLowerCase();

// The lists to show: the saved ones (or the usual starting ones), plus any category already
// used by an entry, so every old entry's category can still be managed.
export function categoryLists(saved, entries = []) {
  const lists = { in: [], out: [] };
  for (const type of ['in', 'out']) {
    const seen = new Set();
    const add = (name, active) => {
      const n = String(name || '').trim();
      if (!n || seen.has(key(n))) return;
      seen.add(key(n));
      lists[type].push({ name: n, active });
    };
    if (saved && Array.isArray(saved[type])) saved[type].forEach((c) => add(c.name, c.active !== false));
    else CATEGORIES[type].forEach((c) => add(c, true));
    for (const e of entries) {
      if (e.type === type && !e.transferId && !e.fix && e.category) add(e.category, true);
    }
  }
  // Cash given to the supervisor is always offered (his cash book counts from it).
  if (!lists.out.some((c) => key(c.name) === key(SUP_GIVE))) lists.out.push({ name: SUP_GIVE, active: true });
  return lists;
}

export function activeNames(lists, type) {
  return lists[type].filter((c) => c.active).map((c) => c.name);
}

const copyLists = (lists) => ({ in: lists.in.map((c) => ({ ...c })), out: lists.out.map((c) => ({ ...c })) });

// Adds a category (or switches an existing one back on). change is null when nothing changed.
export function withCategory(lists, type, rawName) {
  const name = String(rawName || '').trim().slice(0, 40);
  const next = copyLists(lists);
  const found = next[type].find((c) => key(c.name) === key(name));
  if (found) {
    if (found.active) return { lists: next, name: found.name, change: null };
    found.active = true;
    return { lists: next, name: found.name, change: { type, name: found.name, change: 'on' } };
  }
  next[type].push({ name, active: true });
  return { lists: next, name, change: { type, name, change: 'added' } };
}

export function setActive(lists, type, name, active) {
  const next = copyLists(lists);
  const found = next[type].find((c) => c.name === name);
  if (!found || found.active === active) return { lists: next, change: null };
  found.active = active;
  return { lists: next, change: { type, name, change: active ? 'on' : 'off' } };
}
