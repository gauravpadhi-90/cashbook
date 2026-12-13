// Tashi Creation on a big screen (/desk/): a menu on the left with every part of the business, a
// Home page, wide reports with Print and Excel, and every phone screen opened inside the page.
// Same sign-in, same data and the same ticks as the phone apps (P&L › Setup › Logins): a login sees
// only the parts it may see. The phone screens are the phone apps themselves, shown with ?desk=1
// (src/app/desk.js), so nothing is built twice and every change there shows here too.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sal } from '../salary/store.js';
import { store } from '../store/index.js';
import { Loading, useToday, storedName } from '../app/ui.jsx';
import { Login } from '../app/Login.jsx';
import { useAccess } from '../app/useAccess.js';
import { prettyDay } from '../lib/dates.js';
import { openReports } from '../lib/beams.js';
import { HomeView } from './Home.jsx';
import { WeekReport, WorkersReport, BeamsReport, UnbilledReport } from './Reports.jsx';
import { usePnlInput, storedView } from '../pnl/data.js';

const BASE = import.meta.env.BASE_URL;
const STUCK_MS = 10000;
// Menu headings the person left open, kept on this computer.
const OPEN_KEY = 'desk-open-groups';
function storedOpen() {
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY)) || {};
  } catch (e) {
    return {};
  }
}
const seesCash = (a) => a.can('cash_jacquard') || a.can('cash_viscose');
const seesBank = (a) => a.master || a.can('bank_jacquard') || a.can('bank_viscose');

// The menu. page: which phone app shows it, tab: its tab there. view: a page of the web app itself.
// need: whether this login may see it.
export const MENU = [
  { group: '', items: [{ id: 'home', icon: '🏠', label: 'Home', view: 'home', need: () => true }] },
  {
    group: 'Production',
    items: [
      { id: 'today', icon: '✅', label: 'Today', page: 'production', tab: 'today', need: (a) => a.can('sal_sheet') },
      { id: 'sheet', icon: '📒', label: 'Daily sheet', page: 'production', tab: 'sheet', need: (a) => a.can('sal_sheet') },
      { id: 'meter', icon: '⚡', label: 'Meter reading', page: 'production', tab: 'meter', need: (a) => a.can('sal_sheet') },
      { id: 'beams', icon: '🧵', label: 'Beams', page: 'production', tab: 'beams', need: (a) => a.can('sal_beam') },
      { id: 'challan', icon: '🚚', label: 'Challans', page: (a) => (a.can('sal_bill') ? 'salary' : 'production'), tab: 'challan', need: (a) => a.can('sal_challan') || a.can('sal_bill') },
    ],
  },
  {
    group: 'Reports',
    items: [
      { id: 'cards', icon: '🪪', label: 'Job cards', page: 'card', tab: 'office', need: (a) => a.sees('sal_') },
      { id: 'r-week', icon: '📈', label: 'Weekly production', view: 'week', need: (a) => a.can('sal_sheet') },
      { id: 'r-workers', icon: '🏅', label: 'Worker scorecard', view: 'workers', need: (a) => a.can('sal_sheet') },
      { id: 'r-beams', icon: '⏳', label: 'Beam beran soon', view: 'beamsoon', need: (a) => a.can('sal_beam') },
      { id: 'r-unbilled', icon: '🧾', label: 'Challans not billed', view: 'unbilled', need: (a) => a.can('sal_bill') },
    ],
  },
  {
    group: 'People',
    items: [
      { id: 'pay', icon: '💰', label: 'Salary pay', page: 'salary', tab: 'pay', need: (a) => a.can('sal_pay') },
      { id: 'upad', icon: '💸', label: 'Upad', page: 'salary', tab: 'upad', need: (a) => a.can('sal_pay') },
    ],
  },
  {
    group: 'Money',
    items: [
      { id: 'book', icon: '📒', label: 'Cash book', page: 'cash', tab: 'book', need: seesCash },
      { id: 'close', icon: '🧮', label: 'Cash count', page: 'cash', tab: 'close', need: seesCash },
      { id: 'creport', icon: '📊', label: 'Cash report', page: 'cash', tab: 'report', need: seesCash },
      { id: 'habit', icon: '🔥', label: 'Habit', page: 'cash', tab: 'habit', need: seesCash },
      { id: 'bank', icon: '🏦', label: 'Bank', page: 'cash', tab: 'bank', need: seesBank },
    ],
  },
  {
    group: 'Business',
    items: [
      { id: 'pmonth', icon: '📊', label: 'P&L by month', page: 'pnl', tab: 'month', need: (a) => a.can('pnl') },
      { id: 'loans', icon: '🏦', label: 'Loans', page: 'pnl', tab: 'loans', need: (a) => a.can('pnl') },
      { id: 'links', icon: '🔗', label: 'Links', page: 'pnl', tab: 'links', need: (a) => a.can('pnl') },
    ],
  },
  {
    group: 'Setup',
    items: [
      { id: 'smore', icon: '⚙️', label: 'Workers & machines', page: (a) => (a.can('sal_pay') ? 'salary' : 'production'), tab: 'more', need: (a) => a.sees('sal_') },
      { id: 'cmore', icon: '⚙️', label: 'Cash book setup', page: 'cash', tab: 'more', need: (a) => seesCash(a) || seesBank(a) },
      { id: 'psetup', icon: '🛠️', label: 'P&L setup & logins', page: 'pnl', tab: 'setup', need: (a) => a.can('pnl') },
    ],
  },
];

// Where each phone app lives.
const PAGES = { cash: '', production: 'production/', salary: 'salary/', pnl: 'pnl/', card: 'salary/card/' };

// The phone app's address inside the web app. Trial mode keeps its ?as= / ?role= so the screens
// open as the same trial login.
export function pageUrl(page, tab, search = '') {
  const q = new URLSearchParams(search);
  q.set('desk', '1');
  return BASE + PAGES[page] + '?' + q.toString() + '#' + tab;
}

const pageOf = (item, access) => (typeof item.page === 'function' ? item.page(access) : item.page);

function useCol(name, on) {
  const [st, setSt] = useState({ ready: !on, items: [] });
  useEffect(() => {
    if (!on) {
      setSt({ ready: true, items: [] });
      return undefined;
    }
    setSt({ ready: false, items: [] });
    return sal.watchCol([name], setSt);
  }, [on]);
  return st;
}

function useBook(unit, on) {
  const [st, setSt] = useState({ ready: !on, settings: null, entries: [], days: {} });
  useEffect(() => (on ? store.watchBook(unit, setSt) : setSt({ ready: true, settings: null, entries: [], days: {} })), [on]);
  return st;
}

const byId = (items) => Object.fromEntries(items.map((it) => [it.id, it]));

// What Home and the reports read: only what this login may see.
function useDeskData(access) {
  const on = access.ready && access.sees('sal_');
  const seesPay = access.ready && access.can('sal_pay');
  const seesBeams = access.ready && access.can('sal_beam');
  const billing = access.ready && access.can('sal_bill');
  const seesChallans = access.ready && (access.can('sal_challan') || billing);
  const workers = useCol('workers', on);
  const machines = useCol('machines', on);
  const days = useCol('days', on);
  const beams = useCol('beams', on && (seesBeams || seesPay));
  const beamQualities = useCol('beamQualities', on);
  const beamReports = useCol('beamReports', on && seesBeams);
  const challans = useCol('challans', on && seesChallans);
  const designs = useCol('designs', on && seesPay);
  const [config, setConfig] = useState({ ready: !on, data: null });
  useEffect(() => (on ? sal.watchDoc([], setConfig) : undefined), [on]);
  const cashJ = useBook('jacquard', access.ready && access.can('cash_jacquard'));
  const cashV = useBook('viscose', access.ready && access.can('cash_viscose'));
  return useMemo(() => {
    const dayMap = {};
    for (const d of days.items) dayMap[d.id] = d;
    // Design names: the owner reads the designs; others the copy kept in the salary settings.
    const designNames = seesPay
      ? Object.fromEntries(designs.items.map((d) => [d.id, { name: d.name }]))
      : (config.data && config.data.designNames) || {};
    const cols = [workers, machines, days, beams, beamQualities, beamReports, challans, designs];
    return {
      ready: cols.every((c) => c.ready) && config.ready,
      error: cols.concat([config]).map((c) => c.error).find(Boolean) || '',
      workerList: workers.items,
      machineList: machines.items,
      days: dayMap,
      beams: beams.items,
      beamQualities: byId(beamQualities.items),
      beamReports: beamReports.items,
      challans: challans.items,
      designNames,
      cash: { jacquard: cashJ, viscose: cashV },
    };
  }, [workers, machines, days, beams, beamQualities, beamReports, challans, designs, config, cashJ, cashV, seesPay]);
}

function Main({ user }) {
  const access = useAccess(user);
  const data = useDeskData(access);
  const today = useToday();
  // The P&L, for Home's money tiles: read only for a login ticked for P&L & loans.
  const pnl = usePnlInput(access.ready && access.can('pnl'), today, storedView());
  const [current, setCurrent] = useState(() => (typeof location !== 'undefined' && location.hash.slice(1)) || 'home');
  // Phone apps opened so far stay open (hidden), so moving between them is instant and nothing is
  // read twice from the database.
  const [opened, setOpened] = useState({});
  const frames = useRef({});
  const [menuOpen, setMenuOpen] = useState(false);
  // Each menu heading folds: closed until tapped, remembered on this computer. The heading of the
  // screen that shows stays open.
  const [openGroups, setOpenGroups] = useState(storedOpen);
  const flipGroup = (g) =>
    setOpenGroups((o) => {
      const next = { ...o, [g]: !o[g] };
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      } catch (e) {
        /* private browsing: kept for this visit */
      }
      return next;
    });

  const visible = useMemo(
    () => (access.ready ? MENU.map((g) => ({ ...g, items: g.items.filter((it) => it.need(access)) })).filter((g) => g.items.length) : []),
    [access],
  );
  const items = visible.flatMap((g) => g.items);
  const item = items.find((it) => it.id === current) || items[0];

  // Open an item: a page of the web app, or a phone app at its tab.
  function go(id) {
    const it = items.find((x) => x.id === id);
    if (!it) return;
    setCurrent(id);
    setMenuOpen(false);
    history.replaceState(null, '', '#' + id);
    if (it.page) {
      const page = pageOf(it, access);
      const f = frames.current[page];
      if (opened[page] && f && f.contentWindow) f.contentWindow.location.hash = it.tab;
      else setOpened((o) => ({ ...o, [page]: it.tab }));
    }
  }
  useEffect(() => {
    if (item && item.page && !opened[pageOf(item, access)]) setOpened((o) => ({ ...o, [pageOf(item, access)]: item.tab }));
  }, [item && item.id, access.ready]);

  // A phone screen that hasn't drawn anything after 10 seconds (a white page): show a note asking to
  // restart the app. It goes away by itself if the screen opens after all.
  const shownNow = item && item.page ? pageOf(item, access) : '';
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    setStuck(false);
    if (!shownNow) return undefined;
    const start = Date.now();
    const timer = setInterval(() => {
      let drawn = true;
      try {
        const f = frames.current[shownNow];
        const doc = f && f.contentDocument;
        const app = doc && doc.getElementById('app');
        drawn = !!(app && app.childElementCount > 0);
      } catch (e) {
        drawn = true; // can't look inside: don't warn
      }
      if (drawn) setStuck(false);
      else if (Date.now() - start > STUCK_MS) setStuck(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [shownNow]);

  // A phone app moved to another tab by itself (Today's checklist opens the sheet, say): follow it.
  useEffect(() => {
    const hear = (e) => {
      if (e.origin !== location.origin || !e.data || !e.data.deskTab) return;
      const page = Object.keys(frames.current).find((p) => frames.current[p] && frames.current[p].contentWindow === e.source);
      if (!page) return;
      setCurrent((cur) => {
        const now = items.find((x) => x.id === cur);
        if (now && now.page && pageOf(now, access) === page && now.tab === e.data.deskTab) return cur;
        if (!now || !now.page || pageOf(now, access) !== page) return cur;
        const next = items.find((x) => x.page && pageOf(x, access) === page && x.tab === e.data.deskTab);
        if (!next) return cur;
        history.replaceState(null, '', '#' + next.id);
        return next.id;
      });
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, [items.map((x) => x.id).join(), access]);

  if (!access.ready) return <Loading />;
  if (!items.length || !item) {
    return (
      <div class="center">
        <h2 style="text-align:center">🚫 Nothing to show</h2>
        <p class="muted" style="text-align:center">This login has no parts ticked yet. The owner ticks them in P&L › Setup › Logins.</p>
        <button class="btn alt" onClick={() => sal.signOut()}>Sign out</button>
      </div>
    );
  }

  const name = sal.mode === 'local' ? 'Trial' : storedName() || user.email || '';
  const ctx = { access, data, today, go, pnl, can: (id) => items.some((x) => x.id === id) };
  const shownPage = item.page ? pageOf(item, access) : '';
  const groupOpen = (g) => !g.group || !!openGroups[g.group] || g.items.some((it) => it.id === item.id);
  const toCheck = openReports(data.beamReports).length;

  let body = null;
  if (item.view === 'home') body = <HomeView ctx={ctx} />;
  else if (item.view === 'week') body = <WeekReport ctx={ctx} />;
  else if (item.view === 'workers') body = <WorkersReport ctx={ctx} />;
  else if (item.view === 'beamsoon') body = <BeamsReport ctx={ctx} />;
  else if (item.view === 'unbilled') body = <UnbilledReport ctx={ctx} />;

  return (
    <div class={'desk-app' + (menuOpen ? ' menu-open' : '')}>
      <aside class="side">
        <div class="brand">
          <img src={BASE + 'icon-192.png'} alt="" />
          <div>
            <b>Tashi Creation</b>
            <small>{prettyDay(today)}</small>
          </div>
        </div>
        <nav>
          {visible.map((g) => (
            <div class="sgroup" key={g.group || 'main'}>
              {g.group && (
                <button class={'sglabel' + (g.items.some((it) => it.id === item.id) ? ' here' : '')} onClick={() => flipGroup(g.group)} aria-expanded={groupOpen(g) ? 'true' : 'false'}>
                  <span class="grow">{g.group}</span>
                  <span class="scaret">{groupOpen(g) ? '▾' : '▸'}</span>
                </button>
              )}
              {groupOpen(g) && g.items.map((it) => (
                <button key={it.id} class={'sitem' + (it.id === item.id ? ' on' : '')} onClick={() => go(it.id)}>
                  <span class="sic">{it.icon}</span>
                  <span class="grow">{it.label}</span>
                  {it.id === 'beams' && toCheck > 0 && <span class="sbadge">{toCheck}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div class="sfoot">
          <span class="small">{name}</span>
          <button class="linkbtn" onClick={() => sal.signOut()}>Sign out</button>
        </div>
      </aside>
      <div class="scrimside" onClick={() => setMenuOpen(false)} />
      <main class="deskmain">
        <div class="deskbar">
          <button class="menubtn" onClick={() => setMenuOpen(true)} aria-label="Menu">☰</button>
          <h1>
            <span class="sic">{item.icon}</span> {item.label}
          </h1>
        </div>
        {body && <div class="deskpage">{body}</div>}
        {stuck && (
          <div class="deskstuck">
            <div class="card">
              <h2>Not opening?</h2>
              <p>Close the app fully and open it again. Also check that the app isn't open in another tab or window.</p>
              <button class="btn" onClick={() => location.reload()}>Reload</button>
            </div>
          </div>
        )}
        {Object.entries(opened).map(([page, tab]) => (
          <iframe
            key={page}
            class={'deskframe' + (page === shownPage ? '' : ' hidden')}
            title={item.label}
            src={pageUrl(page, tab, sal.mode === 'local' ? location.search : '')}
            ref={(el) => {
              frames.current[page] = el;
            }}
          />
        ))}
      </main>
    </div>
  );
}

export function App() {
  const [user, setUser] = useState(undefined);
  useEffect(() => sal.onAuth(setUser), []);
  if (user === undefined) return <Loading />;
  if (user === null) return <Login title="Tashi Creation · Web" />;
  return <Main user={user} />;
}
