import { useEffect, useMemo, useState } from 'preact/hooks';
import { store } from '../store/index.js';
import { UNITS, UNIT_IDS, isCounted } from '../lib/ledger.js';
import { prettyDay } from '../lib/dates.js';
import { Loading, useToast, useToday, storedName, storeName, NamePicker } from './ui.jsx';
import { Login } from './Login.jsx';
import { Book } from './Book.jsx';
import { Close } from './Close.jsx';
import { Habit } from './Habit.jsx';
import { Report } from './Report.jsx';
import { More, Setup } from './More.jsx';
import { Bank } from './Bank.jsx';

const LAST_KEY = 'cashbook-last-unit';

function lastUnit() {
  try {
    const u = localStorage.getItem(LAST_KEY);
    return UNIT_IDS.includes(u) ? u : 'jacquard';
  } catch (e) {
    return 'jacquard';
  }
}

function useUnitData(unit) {
  const [data, setData] = useState({ ready: false, settings: null, entries: [], days: {} });
  useEffect(() => {
    setData({ ready: false, settings: null, entries: [], days: {} });
    return store.watchBook(unit, setData);
  }, [unit]);
  // Entries in the bin don't count anywhere, but stay restorable.
  return useMemo(
    () => ({ ...data, entries: data.entries.filter((e) => !e.deleted), binned: data.entries.filter((e) => e.deleted) }),
    [data]
  );
}

function NoAccess({ code }) {
  const rules = String(code).includes('permission');
  return (
    <div class="page">
      <div class="card">
        <h2>Can't open the cashbook</h2>
        <p class="muted" style="margin-top:0">
          {rules
            ? 'The database refused access. The safety rules in Firebase (Firestore › Rules) are not set for this login yet.'
            : 'The database could not be reached. Check the internet and open the app again.'}
        </p>
        <button class="btn alt" onClick={() => store.signOut()}>Sign out</button>
      </div>
    </div>
  );
}

function NameGate({ onPick }) {
  return (
    <div class="center">
      <h2 style="text-align:center">Who is using this phone?</h2>
      <p class="muted" style="text-align:center;margin-top:0">Every entry from this phone will show this name.</p>
      <NamePicker current="" onPick={onPick} />
    </div>
  );
}

const TABS = [
  { id: 'book', icon: '📒', label: 'Book' },
  { id: 'bank', icon: '🏦', label: 'Bank' },
  { id: 'close', icon: '🧮', label: 'Count' },
  { id: 'habit', icon: '🔥', label: 'Habit' },
  { id: 'report', icon: '📊', label: 'Report' },
  { id: 'more', icon: '⚙️', label: 'More' },
];

function Main({ user }) {
  const [unit, setUnit] = useState(lastUnit());
  const [tab, setTab] = useState('book');
  const [name, setName] = useState(storedName());
  const data = useUnitData(unit);
  const today = useToday();
  const [toastEl, toast] = useToast();

  // Theme follows the unit; remember the unit for next time.
  useEffect(() => {
    document.documentElement.dataset.unit = unit;
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', unit === 'viscose' ? '#0f766e' : '#7b1e3a');
    try {
      localStorage.setItem(LAST_KEY, unit);
    } catch (e) {
      /* private mode: fine */
    }
  }, [unit]);

  const pickName = (n) => {
    storeName(n);
    setName(n);
  };

  if (!name) return <NameGate onPick={pickName} />;

  const settings = data.settings;
  const needsCount = data.ready && settings && !isCounted(data.days, today);
  const ctx = { unit, data, today, toast, name, setName: pickName, user };

  let body;
  if (data.error) body = <NoAccess code={data.error} />;
  else if (!data.ready) body = <Loading />;
  else if (!settings) body = <Setup ctx={ctx} />;
  else if (tab === 'book') body = <Book ctx={ctx} />;
  else if (tab === 'bank') body = <Bank ctx={ctx} />;
  else if (tab === 'close') body = <Close ctx={ctx} />;
  else if (tab === 'habit') body = <Habit ctx={ctx} />;
  else if (tab === 'report') body = <Report ctx={ctx} />;
  else body = <More ctx={ctx} />;

  return (
    <div class="shell">
      <div class="sb-shim" />
      <div class="top">
        <div class="units">
          {UNIT_IDS.map((id) => (
            <button key={id} class={unit === id ? 'on' : ''} onClick={() => { setUnit(id); setTab('book'); }}>
              {UNITS[id].name}
            </button>
          ))}
        </div>
        <div class="top-sub">
          <span>{prettyDay(today)}</span>
          <span>{store.mode === 'local' ? 'Trial: saved on this phone only' : name}</span>
        </div>
      </div>
      {body}
      {settings && !data.error && (
        <div class="tabs">
          {TABS.map((t) => (
            <button key={t.id} class={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              <span class="ic">{t.icon}</span>
              {t.label}
              {t.id === 'close' && needsCount && <span class="dot" />}
            </button>
          ))}
        </div>
      )}
      {toastEl}
    </div>
  );
}

export function App() {
  const [user, setUser] = useState(undefined);
  useEffect(() => store.onAuth(setUser), []);
  if (user === undefined) return <Loading />;
  if (user === null) return <Login />;
  return <Main user={user} />;
}
