import { useEffect, useMemo, useState } from 'preact/hooks';
import { pnl, sal, backend, bankStore } from './store.js';
import { Loading, useToast, useToday, storedName, storeName, NamePicker } from '../app/ui.jsx';
import { Login } from '../app/Login.jsx';
import { prettyDay, monthKey, shiftMonth } from '../lib/dates.js';
import { passbookCosts, odEvents, loanPayments } from '../lib/passbook.js';
import { expenseList, firstDataDate, LOAN_VIEWS } from '../lib/pnl.js';
import { loanList } from '../lib/loans.js';
import { DayView } from './Day.jsx';
import { MonthView } from './Month.jsx';
import { LoansView } from './Loans.jsx';
import { LinksView } from './Links.jsx';
import { SetupView } from './Setup.jsx';
import { hashTab, useHashTab, DeskTab } from '../app/desk.js';
import { useAccess } from '../app/useAccess.js';
import { RulesSteps } from '../app/OwnLogin.jsx';

// The P&L app for the jacquard unit: for logins ticked for P&L & loans (P&L › Setup › Logins).
// Everything it shows is worked out from the Salary app, the Cashbook and its own settings;
// nobody types anything here day to day. The master login also manages the logins here.

function useCol(name, on) {
  const [st, setSt] = useState({ ready: !on, items: [] });
  useEffect(() => (on ? sal.watchCol([name], setSt) : undefined), [on]);
  return st;
}

const byId = (items) => {
  const out = {};
  for (const it of items) out[it.id] = it;
  return out;
};

// The salary settings document (design names, machine groups, the old supervisors list).
function useConfig(on) {
  const [cfg, setCfg] = useState({ ready: false, data: null });
  useEffect(() => (on ? sal.watchDoc([], setCfg) : undefined), [on]);
  return cfg.data || {};
}

// The P&L's own settings, prices, expense list and bank payments (salary/jacquard/pnl).
function usePnlData(on) {
  const [st, setSt] = useState({ ready: !on, items: [] });
  useEffect(() => (on ? pnl.watchPnl(setSt) : undefined), [on]);
  return useMemo(() => {
    const docs = {};
    const bank = [];
    for (const it of st.items) {
      if (it.kind === 'bank') bank.push(it);
      else if (it.kind !== 'loan') docs[it.id] = it;
    }
    const settings = docs.settings || {};
    const links = Object.entries(settings.links || {})
      .map(([id, l]) => ({ id, ...l }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return {
      ready: st.ready,
      error: st.error,
      settings,
      prices: (docs.prices && docs.prices.designs) || {},
      expenses: expenseList(docs.expenses),
      bank,
      loans: loanList(st.items),
      links,
    };
  }, [st]);
}

// The jacquard passbook (Cashbook › Bank): its accounts, names and categories, and every month's rows
// from the P&L's start to now. Before the new Firebase rules are published it is simply empty.
function usePassbook(on, from, to) {
  const [g, setG] = useState({ data: null });
  const [months, setMonths] = useState({});
  useEffect(() => (on ? bankStore.watchGroup('jacquard', setG) : undefined), [on]);
  const accts = Object.keys((g.data && g.data.accounts) || {}).sort().join(',');
  useEffect(() => {
    if (!on || !accts) return undefined;
    const list = [];
    for (let m = from, i = 0; m <= to && i < 36; m = shiftMonth(m, 1), i++) list.push(m);
    const offs = [];
    for (const a of accts.split(',')) {
      for (const m of list) {
        offs.push(
          bankStore.watchMonth('jacquard', a, m, (s) =>
            setMonths((x) => ({ ...x, [a + '_' + m]: s.data && s.data.rows ? Object.entries(s.data.rows).map(([id, r]) => ({ id, acct: a, ...r })) : [] }))
          )
        );
      }
    }
    return () => offs.forEach((f) => f());
  }, [on, accts, from, to]);
  return useMemo(() => {
    const rowsByAcct = {};
    for (const [k, rows] of Object.entries(months)) {
      const a = k.slice(0, k.lastIndexOf('_'));
      (rowsByAcct[a] = rowsByAcct[a] || []).push(...rows);
    }
    const accounts = (g.data && g.data.accounts) || {};
    const upTo = Object.values(accounts)
      .filter((a) => a.kind !== 'card' && a.last && a.last.date)
      .map((a) => a.last.date)
      .sort()
      .pop() || null;
    return { g: g.data || {}, rowsByAcct, rows: Object.values(rowsByAcct).flat(), upTo };
  }, [g, months]);
}

function useBook(on) {
  const [st, setSt] = useState({ ready: !on, entries: [], categories: null });
  useEffect(() => (on ? backend.watchBook('jacquard', setSt) : undefined), [on]);
  return st;
}

const TABS = [
  { id: 'day', icon: '📅', label: 'Day' },
  { id: 'month', icon: '📊', label: 'Month' },
  { id: 'loans', icon: '🏦', label: 'Loans' },
  { id: 'links', icon: '🔗', label: 'Links' },
  { id: 'setup', icon: '🛠️', label: 'Setup' },
];

// The P&L three ways (No loans · Interest · Interest + principal), remembered on this phone.
const VIEW_KEY = 'pnl-loan-view';
function storedView() {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return v in LOAN_VIEWS ? v : 'interest';
  } catch (e) {
    return 'interest';
  }
}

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
  const config = useConfig(owner);
  const workers = useCol('workers', owner);
  const machines = useCol('machines', owner);
  const days = useCol('days', owner);
  const workerPay = useCol('workerPay', owner);
  const designs = useCol('designs', owner);
  const beams = useCol('beams', owner);
  const pd0 = usePnlData(owner);
  const book = useBook(owner);
  // #logins or #drive open Setup at that page; any other tab's #id (the big-screen web app's menu) that tab.
  const tabOf = (h) => (['logins', 'drive'].includes(h) ? 'setup' : TABS.some((t) => t.id === h) ? h : '');
  const [tab, setTab] = useState(() => tabOf(hashTab()) || 'day');
  useHashTab((h) => tabOf(h) && setTab(tabOf(h)));
  const [name, setName] = useState(storedName());
  const today = useToday();
  const pbFrom = monthKey(pd0.settings.startDate || shiftMonth(monthKey(today), -5) + '-01');
  const passbook = usePassbook(owner, pbFrom, monthKey(today));
  const pd = useMemo(() => {
    const { items, uncategorised } = passbookCosts(passbook.g, passbook.rows, pd0.settings.bankCats || {});
    const loans = pd0.loans.map((l) => (l.type === 'cc' ? { ...l, events: { ...(l.events || {}), ...odEvents(l, passbook.g, passbook.rowsByAcct) } } : l));
    const linked = new Set(Object.values(passbook.g.parties || {}).map((p) => p && p.loan).filter(Boolean));
    return { ...pd0, bank: [...pd0.bank, ...items], bankUncat: uncategorised, loans, loanPaid: loanPayments(passbook.g, passbook.rows), loanLinked: linked, bankUpTo: passbook.upTo, passbook };
  }, [pd0, passbook]);
  const [date, setDate] = useState(today);
  const [loanView, setView] = useState(storedView);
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

  const data = useMemo(() => {
    const dayMap = {};
    for (const d of days.items) dayMap[d.id] = d;
    return {
      workers: byId(workers.items),
      workerList: workers.items,
      machines: byId(machines.items),
      machineList: machines.items,
      days: dayMap,
      workerPay: byId(workerPay.items),
      designs: byId(designs.items),
      designList: designs.items,
      config,
    };
  }, [workers, machines, days, workerPay, designs, config]);

  const start = pd.settings.startDate || firstDataDate(data.days) || today;
  const input = useMemo(
    () => ({
      startDate: start,
      today,
      days: data.days,
      machines: data.machines,
      designs: data.designs,
      workers: data.workerList,
      workerPay: data.workerPay,
      beams: beams.items,
      beamRates: ((data.workerPay._beamRates || {}).rates) || [],
      prices: pd.prices,
      expenses: pd.expenses,
      bank: pd.bank,
      bankUncat: pd.bankUncat,
      loanPaid: pd.loanPaid,
      loanLinked: pd.loanLinked,
      bankUpTo: pd.bankUpTo,
      powerRates: pd.settings.power || [],
      categories: pd.settings.categories || {},
      entries: book.entries || [],
      loans: pd.loans,
      loanView,
    }),
    [start, today, data, pd, book, loanView, beams],
  );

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
        <NamePicker current="" onPick={(n) => (storeName(n), setName(n))} />
      </div>
    );
  }

  const cols = [workers, machines, days, workerPay, designs];
  // Beams come later than the rest: until the new safety rules are pasted they can't be read, and
  // the P&L simply shows no passing.
  const ready = cols.every((c) => c.ready) && beams.ready && pd.ready && book.ready;
  const err = cols.find((c) => c.error) || (book.error ? { error: book.error } : null);
  const pick = (d) => {
    setDate(d);
    setTab('day');
  };
  const ctx = {
    data, pd, book, input, today, start, toast, name, setName: (n) => (storeName(n), setName(n)), date, setDate, pick, goTab: setTab, loanView, setLoanView,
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
          <span>{pnl.mode === 'local' ? 'Trial' : name}</span>
        </div>
      </div>
      {body}
      <div class="tabs">
        {TABS.map((t) => (
          <button key={t.id} class={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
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
