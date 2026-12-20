// This month's P&L, saved when it changes for the Saturday summary on the master's phone (the Google
// script reads salary/jacquard/pnl/snapshot: it can't work the P&L out itself). Saved by a login
// that may change the P&L, from the web app's Home and the P&L's month page, once per change.
import { useEffect } from 'preact/hooks';
import { pnl } from './store.js';

const KEY = 'cashbook-pnl-snapshot';
let last = '';
try {
  last = localStorage.getItem(KEY) || '';
} catch (e) {
  /* private mode: once a visit */
}

export function useSnapshot(on, month, r, by) {
  const t = r && r.totals;
  const key = on && t && r.from <= r.to ? [month, r.from, r.to, t.meters, t.earning, t.cost, t.result].join('|') : '';
  useEffect(() => {
    if (!key || key === last) return;
    last = key;
    pnl
      .saveSnapshot({ month, from: r.from, to: r.to, meters: t.meters, earning: t.earning, cost: t.cost, result: t.result }, by)
      .then(() => {
        try {
          localStorage.setItem(KEY, key);
        } catch (e) {
          /* fine */
        }
      })
      .catch(() => {
        last = '';
      });
  }, [key]);
}
