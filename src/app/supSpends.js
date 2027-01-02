import { useEffect, useState } from 'preact/hooks';
import { store } from '../store/index.js';

// What the supervisor spent from the cash given to him (books/{unit}/supCash).
export function useSupSpends(unit, on = true) {
  const [st, setSt] = useState({ ready: false, items: [] });
  useEffect(() => (on ? store.watchSupCash(unit, (s) => setSt({ ready: true, items: s.error ? [] : s.items, error: s.error })) : undefined), [unit, on]);
  return st;
}
