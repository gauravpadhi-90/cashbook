// The big-screen web app (/desk/) shows each phone app inside its own page, with ?desk=1 in the
// address. There the web app's menu does the job of the phone app's title and bottom tabs, so this
// marks the page (html.desk in app.css) and keeps the tab in step with the web app's menu:
// - the address's #tab picks the tab, also when the menu changes it later;
// - when the person moves to another tab inside the page, the web app hears which one.
import { useEffect } from 'preact/hooks';

export const inDesk = typeof location !== 'undefined' && new URLSearchParams(location.search).has('desk');
if (inDesk && typeof document !== 'undefined') document.documentElement.classList.add('desk');

export const hashTab = () => (typeof location !== 'undefined' ? decodeURIComponent(location.hash.slice(1)) : '');

// Calls pick(tab) whenever the address's #tab changes (a notification's link, or the web app's menu).
export function useHashTab(pick) {
  useEffect(() => {
    const go = () => hashTab() && pick(hashTab());
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
}

// Inside the web app: keep #tab in the address and tell the web app which tab shows.
export function useDeskTab(tab) {
  useEffect(() => {
    if (!inDesk || !tab) return;
    if (hashTab() !== tab) history.replaceState(null, '', '#' + tab);
    try {
      parent.postMessage({ deskTab: tab }, location.origin);
    } catch (e) {
      /* not inside the web app: nothing to tell */
    }
  }, [tab]);
}

// The same as a piece of the page, for apps that work out their tab after an early return.
export function DeskTab({ tab }) {
  useDeskTab(tab);
  return null;
}
