import { useEffect, useMemo, useState } from 'preact/hooks';
import { store } from '../store/index.js';
import { UNITS, UNIT_IDS, isCounted } from '../lib/ledger.js';
import { prettyDay } from '../lib/dates.js';
import { Loading, useToast, useToday, storedName, storeName, NamePicker } from './ui.jsx';
import { Login } from './Login.jsx';
import { Book } from './Book.jsx';
import { Close } from './Close.jsx';
import { Habit } from './Habit.jsx';
import { SupCashView } from './SupCash.jsx';
import { Report } from './Report.jsx';
import { BillsView, useBills } from './Bills.jsx';
import { More, Setup } from './More.jsx';
import { Bank } from './Bank.jsx';
import { useAccess } from './useAccess.js';
import { hashTab, useHashTab, DeskTab, inDesk } from './desk.js';
import { AppSwitch } from './AppSwitch.jsx';

const LAST_KEY = 'cashbook-last-unit';

function lastUnit(units) {
  try {
    const u = localStorage.getItem(LAST_KEY);
    return units.includes(u) ? u : units[0];
  } catch (e) {
    return units[0];
  }
}

// on: false when this login can't see the unit's book (only its bank, say): nothing is read.
function useUnitData(unit, on) {
  const [data, setData] = useState({ ready: false, settings: null, entries: [], days: {} });
  useEffect(() => {
    setData({ ready: false, settings: null, entries: [], days: {} });
    if (!on) {
      setData({ ready: true, settings: null, entries: [], days: {}, off: true });
      return undefined;
    }
    return store.watchBook(unit, setData);
  }, [unit, on]);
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
  { id: 'book', icon: '📒', label: 'Book', book: true },
  { id: 'bank', icon: '🏦', label: 'Bank' },
  { id: 'close', icon: '🧮', label: 'Count', book: true },
  { id: 'report', icon: '📊', label: 'Report', book: true },
  { id: 'more', icon: '⚙️', label: 'More' },
];
// Five tabs at the bottom: the counting habit opens from Count (and from the web app's menu).
const HABIT = { id: 'habit', book: true, under: 'close' };
// The supervisor's cash book opens from the Book page.
const SUP = { id: 'sup', book: true, under: 'book' };
// The month's bills open from Report (and from the web app's menu).
const BILLS = { id: 'bills', book: true, under: 'report' };

// A login the master hasn't ticked anything in the cashbook for.
function NothingHere() {
  return (
    <div class="center">
      <h2 style="text-align:center">Nothing to open here</h2>
      <p class="muted" style="text-align:center;margin-top:0">This login can't see any cashbook or bank account. The master login ticks what each login may do in the P&L app › Setup › Logins.</p>
      <button class="btn alt" onClick={() => store.signOut()}>Sign out</button>
    </div>
  );
}

function Main({ user }) {
  const access = useAccess(user);
  if (!access.ready) return <Loading />;
  // A unit shows when this login may see its book or its bank account.
  const units = UNIT_IDS.filter((u) => access.can('cash_' + u) || access.can('bank_' + u));
  if (!units.length) return <NothingHere />;
  return <Books key={units.join(',')} user={user} access={access} units={units} />;
}

function Books({ user, access, units }) {
  const [unit, setUnit] = useState(() => lastUnit(units));
  const seesBook = access.can('cash_' + unit);
  // The address's #tab (the big-screen web app's menu) picks the tab; otherwise the book.
  const [tab, setTab] = useState(() => hashTab() || (seesBook ? 'book' : 'bank'));
  useHashTab(setTab);
  // A person's own login names its entries (P&L › Setup › Logins); only the shared login, used by
  // several people, asks each phone who is using it.
  const [phoneName, setPhoneName] = useState(storedName());
  const name = access.person || phoneName;
  const book = useUnitData(unit, seesBook);
  const today = useToday();
  const bills = useBills(unit, { book: seesBook, bankToo: access.can('bank_' + unit), access, name, today });
  // An entry with a bill shows the same 📎 as one with an older photo.
  const data = useMemo(() => {
    const has = new Set(bills.books.filter((b) => !b.none && b.for.startsWith('c:')).map((b) => b.for.slice(2)));
    return has.size ? { ...book, entries: book.entries.map((e) => (has.has(e.id) ? { ...e, hasBill: true } : e)) } : book;
  }, [book, bills.books]);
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
    setPhoneName(n);
  };

  // Inside the web app the unit switch is in the web app's top bar: this page says which units it
  // has and which shows, and hears a change (the tab stays when the new unit has it).
  useEffect(() => {
    if (!inDesk) return;
    try {
      parent.postMessage({ deskUnit: unit, deskUnits: units }, location.origin);
    } catch (e) {
      /* not inside the web app */
    }
  }, [unit, units.join()]);
  useEffect(() => {
    if (!inDesk) return undefined;
    const hear = (e) => {
      if (e.origin !== location.origin || !e.data || !units.includes(e.data.setUnit)) return;
      const id = e.data.setUnit;
      setUnit(id);
      setTab((cur) => (cur === 'bank' ? (access.can('bank_' + id) ? 'bank' : 'book') : access.can('cash_' + id) ? cur : 'bank'));
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, [units.join()]);

  if (!name) return <NameGate onPick={pickName} />;

  const settings = data.settings;
  const needsCount = data.ready && settings && !isCounted(data.days, today) && access.can('cash_' + unit, 'add');
  const can = (right = 'see', area = 'cash_' + unit) => access.can(area, right);
  const ctx = { unit, data, today, toast, name, setName: pickName, user, access, can, goTab: setTab, bills, drive: bills.drive };
  // The bank tab shows when any bank account (or, for the master, the personal ones) can be seen.
  const seesBank = access.master || access.can('bank_jacquard') || access.can('bank_viscose');
  const tabs = TABS.filter((t) => (t.book ? seesBook : t.id === 'bank' ? seesBank : true));
  const pages = seesBook ? tabs.concat(HABIT, SUP, BILLS) : tabs;
  const current = pages.some((t) => t.id === tab) ? tab : tabs[0].id;
  const lit = current === 'habit' ? HABIT.under : current === 'sup' ? SUP.under : current === 'bills' ? BILLS.under : current;

  let body;
  if (data.error) body = <NoAccess code={data.error} />;
  else if (!data.ready) body = <Loading />;
  else if (seesBook && !settings) body = <Setup ctx={ctx} />;
  else if (current === 'book') body = <Book ctx={ctx} />;
  else if (current === 'bank') body = <Bank ctx={ctx} />;
  else if (current === 'close') body = <Close ctx={ctx} />;
  else if (current === 'habit') body = <Habit ctx={ctx} />;
  else if (current === 'sup') body = <SupCashView ctx={ctx} />;
  else if (current === 'bills') body = <BillsView key={unit} ctx={ctx} />;
  else if (current === 'report') body = <Report ctx={ctx} />;
  else body = <More ctx={ctx} />;

  return (
    <div class="shell">
      <div class="sb-shim" />
      <div class="top">
        <div class="units">
          {units.map((id) => (
            <button key={id} class={unit === id ? 'on' : ''} onClick={() => { setUnit(id); setTab(access.can('cash_' + id) ? 'book' : 'bank'); }}>
              {UNITS[id].name}
            </button>
          ))}
        </div>
        <div class="top-sub">
          <span>{prettyDay(today)}</span>
          <AppSwitch access={access} here="cash" local={store.mode === 'local'} />
          <span>{store.mode === 'local' ? 'Trial: saved on this phone only' : name}</span>
        </div>
      </div>
      {body}
      {(settings || !seesBook) && !data.error && (
        <div class="tabs">
          {tabs.map((t) => (
            <button key={t.id} class={lit === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              <span class="ic">{t.icon}</span>
              {t.label}
              {t.id === 'close' && needsCount && <span class="dot" />}
            </button>
          ))}
        </div>
      )}
      <DeskTab tab={current} />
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
