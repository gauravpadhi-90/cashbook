// The Ready light at the top of the Production app and the Job card (owner's yes, 23 Dec 2026):
// orange while the app's newest version or its data are still coming, green "Ready" once the page
// is the newest one on the website and Firebase (and, on the job card, the Google script) have
// answered. A newer version on the website shows "New version" until tapped (it reloads).
import { useEffect, useState } from 'preact/hooks';
import { onReady, scriptNames } from '../lib/readyState.js';
import { words, storedLang } from '../lib/i18n.js';

const mine = () =>
  [...document.querySelectorAll('script[type="module"][src]')]
    .map((s) => s.getAttribute('src').split('/').pop())
    .sort()
    .join(',');

export function ReadyLight({ t }) {
  const w = t || words(storedLang());
  const [parts, setParts] = useState({ ready: false, waiting: 0 });
  const [ver, setVer] = useState('checking'); // checking | newest | newer | unknown
  const [online, setOnline] = useState(typeof navigator === 'undefined' || navigator.onLine !== false);
  useEffect(() => onReady(setParts), []);
  useEffect(() => {
    let live = true;
    const check = () => {
      if (document.visibilityState === 'hidden') return;
      fetch(location.pathname + '?v=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error('page'))))
        .then((html) => {
          const there = scriptNames(html);
          if (live) setVer(!there || there === mine() ? 'newest' : 'newer');
        })
        .catch(() => live && setVer((v) => (v === 'checking' ? 'unknown' : v)));
    };
    check();
    const every = setInterval(check, 5 * 60 * 1000);
    const vis = () => document.visibilityState === 'visible' && check();
    const on = () => {
      setOnline(true);
      check();
    };
    const off = () => setOnline(false);
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      live = false;
      clearInterval(every);
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  let kind = 'wait';
  let text = w('rdLoading');
  if (!online) {
    kind = 'off';
    text = w('rdOffline');
  } else if (ver === 'newer') {
    kind = 'new';
    text = w('rdNew');
  } else if (parts.ready && ver !== 'checking') {
    kind = 'ok';
    text = w('rdReady');
  }
  return (
    <button type="button" class={'readylight rl-' + kind} onClick={() => kind === 'new' && location.reload()} aria-live="polite">
      <span class="rl-dot" />
      {text}
    </button>
  );
}
