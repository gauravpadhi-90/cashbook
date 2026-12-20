import { useEffect, useState } from 'preact/hooks';
import { pnl, sal } from './store.js';
import { Loading, useToast, useToday, storedName, storeName, NamePicker } from '../app/ui.jsx';
import { Login } from '../app/Login.jsx';
import { prettyDay } from '../lib/dates.js';
import { usePnlInput, storedView, VIEW_KEY } from './data.js';
import { DayView } from './Day.jsx';
import { MonthView } from './Month.jsx';
import { LoansView } from './Loans.jsx';
import { LinksView } from './Links.jsx';
import { SetupView } from './Setup.jsx';
import { hashTab, useHashTab, DeskTab } from '../app/desk.js';
import { useAccess } from '../app/useAccess.js';
import { RulesSteps } from '../app/OwnLogin.jsx';
import { AppSwitch } from '../app/AppSwitch.jsx';

// The P&L app for the jacquard unit: for logins ticked for P&L & loans (P&L › Setup › Logins).
// Everything it shows is worked out from the Salary app, the Cashbook and its own settings;
// nobody types anything here day to day. The master login also manages the logins here.

const TABS = [
  { id: 'month', icon: '📊', label: 'Month' },
  { id: 'loans', icon: '🏦', label: 'Loans' },
  { id: 'links', icon: '🔗', label: 'Links' },
  { id: 'setup', icon: '🛠️', label: 'Setup' },
];

// Shown when Firebase refuses the P&L's own data although this login may see it: the safety rules
// in Firebase are older than the app.
function RulesNeeded({ ctx, code }) {
  return (
    <div class="page">
      <div class="card">
        <h2>One step in Firebase first</h2>
        <p class="small muted" style="margin-top:-4px">Firebase refused the P&L's data ({code}).</p>
        {ctx.access.master || ctx.access.legacy ? (
          <RulesSteps ctx={ctx} logins={ctx.access.logins} why="Paste the new safety rules once in Firebase, then reopen this app." />
        ) : (
          <p class="small muted">Ask the master login to check the safety rules in Firebase.</p>
        )}
      </div>
    </div>
  );
}

// P&L › Setup › Logins opens straight from a link (the Salary app's More has one).
// A link straight to a Setup page the master opens: #logins or #drive.
const startPage = () => (typeof location !== 'undefined' && ['#logins', '#drive'].includes(location.hash) ? location.hash.slice(1) : '');

function Main({ user }) {
  const access = useAccess(user);
  const owner = access.ready && access.can('pnl');
  // #logins or #drive open Setup at that page; any other tab's #id (the big-screen web app's menu) that tab.
  // The day's P&L has no tab of its own: it opens from a date in the month (and #day still opens it).
  const tabOf = (h) => (['logins', 'drive'].includes(h) ? 'setup' : h === 'day' || TABS.some((t) => t.id === h) ? h : '');
  const [tab, setTab] = useState(() => tabOf(hashTab()) || 'month');
  useHashTab((h) => tabOf(h) && setTab(tabOf(h)));
  // A person's own login names what it saves (Setup › Logins); only the shared login asks.
  const [phoneName, setPhoneName] = useState(storedName());
  const name = access.person || phoneName;
  const today = useToday();
  const [loanView, setView] = useState(storedView);
  const { data, pd, book, input, start, ready, err } = usePnlInput(owner, today, loanView);
  const [date, setDate] = useState(today);
  const setLoanView = (v) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch (e) {
      /* private browsing: kept for this visit */
    }
  };
  const [toastEl, toast] = useToast();

  useEffect(() => {
    document.documentElement.dataset.unit = 'jacquard';
  }, []);

  if (!access.ready) return <Loading />;
  if (!owner) {
    return (
      <div class="center">
        <h2 style="text-align:center">No access</h2>
        <p class="muted" style="text-align:center">This login can't open the P&L. The master login ticks what each login may do here, in Setup › Logins.</p>
        <button class="btn alt" onClick={() => sal.signOut()}>Sign out</button>
      </div>
    );
  }
  if (!name) {
    return (
      <div class="center">
        <h2 style="text-align:center">Who is using this phone?</h2>
        <p class="muted" style="text-align:center;margin-top:0">Every change from this phone will show this name.</p>
        <NamePicker current="" onPick={(n) => (storeName(n), setPhoneName(n))} />
      </div>
    );
  }

  const pick = (d) => {
    setDate(d);
    setTab('day');
    // Open the day at its top, so the back button shows (the month page may be scrolled down).
    window.scrollTo(0, 0);
  };
  const ctx = {
    data, pd, book, input, today, start, toast, name, setName: (n) => (storeName(n), setPhoneName(n)), date, setDate, pick, goTab: setTab, loanView, setLoanView,
    access, can: access.can, canChange: access.canChange, user, startSheet: access.master ? startPage() : '',
  };

  let body;
  if (pd.error) body = <RulesNeeded ctx={ctx} code={String(pd.error)} />;
  else if (err) body = <div class="page"><div class="card">Can't open the salary or cashbook data ({String(err.error)}).</div></div>;
  else if (!ready) body = <Loading />;
  else if (tab === 'day') body = <DayView ctx={ctx} />;
  else if (tab === 'month') body = <MonthView ctx={ctx} />;
  else if (tab === 'loans') body = <LoansView ctx={ctx} />;
  else if (tab === 'links') body = <LinksView ctx={ctx} />;
  else body = <SetupView ctx={ctx} />;

  return (
    <div class="shell">
      <div class="sb-shim" />
      <div class="top">
        <div class="apptitle">Tashi Creation · P&L</div>
        <div class="top-sub">
          <span>{prettyDay(today)}</span>
          <AppSwitch access={access} here="pnl" local={pnl.mode === 'local'} />
          <span>{pnl.mode === 'local' ? 'Trial' : name}</span>
        </div>
      </div>
      {body}
      <div class="tabs">
        {TABS.map((t) => (
          <button key={t.id} class={tab === t.id || (tab === 'day' && t.id === 'month') ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span class="ic">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
      <DeskTab tab={tab} />
      {toastEl}
    </div>
  );
}

export function App() {
  const [user, setUser] = useState(undefined);
  useEffect(() => sal.onAuth(setUser), []);
  if (user === undefined) return <Loading />;
  if (user === null) return <Login />;
  return <Main user={user} />;
}
