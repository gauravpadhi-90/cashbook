// Tashi Creation on a big screen (/desk/), made for a 1920×1080 screen: a folding menu on the left
// (it shrinks to icons), a top bar with search (Ctrl+K: any page, worker, loom, challan, bill or
// party), a control-room Home, wide pages for production (grid, electricity, beams), sales and
// money (salary, cash book, bank) with filters, Print and Excel, side panels for one loom, worker,
// challan, bill, party, month or pay, and the phone screens for typing (menu › Entry) opened inside
// the page.
// Same sign-in, same data and the same ticks as the phone apps (P&L › Setup › Logins): a login sees
// only the parts it may see. The phone screens are the phone apps themselves, shown with ?desk=1
// (src/app/desk.js), so nothing is built twice and every change there shows here too.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sal } from '../salary/store.js';
import { store, backend } from '../store/index.js';
import { makeBankStore } from '../store/bankActions.js';
import { Loading, useToday, storedName } from '../app/ui.jsx';
import { Login } from '../app/Login.jsx';
import { useAccess } from '../app/useAccess.js';
import { dayShort } from '../lib/dates.js';
import { liveEntries } from '../lib/ledger.js';
import { searchEntries } from '../lib/deskHome.js';
import { openReports } from '../lib/beams.js';
import { HomeView, hello } from './Home.jsx';
import { SidePanel } from './Panel.jsx';
import { SearchBox } from './Search.jsx';
import { WeekReport, WorkersReport, BeamsReport, UnbilledReport } from './Reports.jsx';
import { ChallanList, BillsPage, PartiesPage, PnlYear, salesPanel } from './Sales.jsx';
import { GridPage, PowerPage, BeamPage } from './Work.jsx';
import { SalaryPage, CashBookPage, BankPage } from './Money.jsx';
import { RepairsPage } from './Repairs.jsx';
import { ReadyLight } from '../app/ReadyLight.jsx';
import { usePnlInput, storedView } from '../pnl/data.js';

const BASE = import.meta.env.BASE_URL;
const STUCK_MS = 10000;
// Menu headings the person left open, kept on this computer.
const OPEN_KEY = 'desk-open-groups';
// The menu shrunk to icons only, kept on this computer.
const RAIL_KEY = 'desk-rail';
function storedOpen() {
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY)) || {};
  } catch (e) {
    return {};
  }
}
function keep(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    /* private browsing: kept for this visit */
  }
}
const bankStore = makeBankStore(backend);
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
      { id: 'grid', icon: '🗓️', label: 'Production grid', view: 'grid', need: (a) => a.can('sal_sheet') },
      { id: 'power', icon: '⚡', label: 'Electricity', view: 'power', need: (a) => a.can('sal_sheet') },
      { id: 'beamlist', icon: '🧵', label: 'Beams', view: 'beamlist', need: (a) => a.can('sal_beam') },
      { id: 'repairs', icon: '🔧', label: 'Machine repairs', view: 'repairs', need: (a) => a.sees('sal_') },
      { id: 'cards', icon: '🪪', label: 'Job cards', page: 'card', tab: 'office', need: (a) => a.sees('sal_') },
    ],
  },
  {
    group: 'Entry',
    items: [
      { id: 'sheet', icon: '📒', label: 'Daily sheet', page: 'production', tab: 'sheet', need: (a) => a.can('sal_sheet') },
      { id: 'meter', icon: '🔌', label: 'Meter reading', page: 'production', tab: 'meter', need: (a) => a.can('sal_sheet') },
      // A login with the pay tick gets the Salary app's Beams: pessing and Beam pasrami, and ₹ Pasrami
      // payments in its ⋯ menu (owner, 31 Dec 2026); others the Production one (pessing only).
      { id: 'beams', icon: '🪢', label: 'Beam pessing / pasrami', page: (a) => (a.can('sal_pay') ? 'salary' : 'production'), tab: 'beams', need: (a) => a.can('sal_beam') },
      { id: 'designs', icon: '🎨', label: 'Designs', page: 'production', tab: 'designs', need: (a) => a.can('sal_design') },
      { id: 'challan', icon: '🚚', label: 'Challan entry', page: (a) => (a.can('sal_bill') ? 'salary' : 'production'), tab: 'challan', need: (a) => a.can('sal_challan') || a.can('sal_bill') },
      { id: 'pay', icon: '💰', label: 'Pay salary', page: 'salary', tab: 'pay', need: (a) => a.can('sal_pay') },
      { id: 'upad', icon: '💸', label: 'Advance', page: 'salary', tab: 'upad', need: (a) => a.can('sal_pay') },
      { id: 'book', icon: '✍️', label: 'Cash entry', page: 'cash', tab: 'book', need: seesCash },
      { id: 'close', icon: '🧮', label: 'Cash count', page: 'cash', tab: 'close', need: seesCash },
      { id: 'bank', icon: '📤', label: 'Bank upload', page: 'cash', tab: 'bank', need: seesBank },
    ],
  },
  {
    group: 'Sales',
    items: [
      { id: 'clist', icon: '📋', label: 'Challan list', view: 'clist', need: (a) => a.can('sal_challan') || a.can('sal_bill') },
      { id: 'bills', icon: '🧾', label: 'Bills', view: 'bills', need: (a) => a.can('sal_bill') },
      { id: 'parties', icon: '🤝', label: 'Parties', view: 'parties', need: (a) => a.can('sal_bill') },
      { id: 'r-unbilled', icon: '⏳', label: 'Challans not billed', view: 'unbilled', need: (a) => a.can('sal_bill') },
    ],
  },
  {
    group: 'Reports',
    items: [
      { id: 'r-week', icon: '📈', label: 'Weekly production', view: 'week', need: (a) => a.can('sal_sheet') },
      { id: 'r-workers', icon: '🏅', label: 'Worker scorecard', view: 'workers', need: (a) => a.can('sal_sheet') },
      { id: 'r-beams', icon: '⏳', label: 'Beam beran soon', view: 'beamsoon', need: (a) => a.can('sal_beam') },
    ],
  },
  {
    group: 'Money',
    items: [
      { id: 'salary', icon: '💰', label: 'Salary', view: 'salary', need: (a) => a.can('sal_pay') },
      { id: 'cashbook', icon: '📒', label: 'Cash book', view: 'cashbook', need: seesCash },
      { id: 'banks', icon: '🏦', label: 'Bank', view: 'banks', need: seesBank },
      { id: 'creport', icon: '📊', label: 'Cash report', page: 'cash', tab: 'report', need: seesCash },
      { id: 'billcopies', icon: '🧾', label: 'Bills for expenses', page: 'cash', tab: 'bills', need: seesCash },
      { id: 'habit', icon: '🔥', label: 'Habit', page: 'cash', tab: 'habit', need: seesCash },
    ],
  },
  {
    group: 'Business',
    items: [
      { id: 'pyear', icon: '📈', label: 'P&L month by month', view: 'pyear', need: (a) => a.can('pnl') },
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

// On a phone the web app's own pages (Home's Needs a look, the tables) show here, and a phone screen
// opens as its own app (the phone screens are already made for it), not inside this page.
const onPhone = () => typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches;
const phoneUrl = (page, tab) => BASE + PAGES[page] + (sal.mode === 'local' ? location.search : '') + '#' + tab;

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

// The business bank accounts' latest statement balances (Home's bank number); never personal.
function useBank(access) {
  const [st, setSt] = useState({});
  const groups = access.ready ? ['jacquard', 'viscose'].filter((g) => access.can('bank_' + g)) : [];
  useEffect(() => {
    const offs = groups.map((g) => bankStore.watchGroup(g, (s) => setSt((x) => ({ ...x, [g]: s }))));
    return () => offs.forEach((f) => f());
  }, [groups.join()]);
  return useMemo(() => groups.filter((g) => st[g] && st[g].data && !st[g].error).map((g) => ({ group: g, accounts: st[g].data.accounts || {}, doc: st[g].data })), [st, groups.join()]);
}

// The party prices (what a challan not billed yet is worth), for a login that makes bills.
function usePrices(on) {
  const [st, setSt] = useState({ ready: !on, data: null });
  useEffect(() => (on ? sal.watchDoc(['billing', 'prices'], setSt) : setSt({ ready: true, data: null })), [on]);
  return st;
}

// A unit's cash book for the web app's pages. Entries deleted to the bin are left out here, once,
// so no page counts them (the phone app does the same).
function useBook(unit, on) {
  const [st, setSt] = useState({ ready: !on, settings: null, entries: [], days: {} });
  useEffect(() => (on ? store.watchBook(unit, (s) => setSt({ ...s, entries: liveEntries(s.entries) })) : setSt({ ready: true, settings: null, entries: [], days: {} })), [on]);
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
  const invoices = useCol('invoices', on && billing);
  const designs = useCol('designs', on && seesPay);
  const workerPay = useCol('workerPay', on && seesPay);
  const advances = useCol('advances', on && seesPay);
  const pays = useCol('pays', on && seesPay);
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
    const cols = [workers, machines, days, beams, beamQualities, beamReports, challans, invoices, designs, workerPay, advances, pays];
    const payMap = byId(workerPay.items);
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
      invoices: invoices.items,
      designNames,
      designs: byId(designs.items),
      machines: byId(machines.items),
      workerPay: payMap,
      beamRates: (payMap._beamRates && payMap._beamRates.rates) || [],
      advances: advances.items,
      pays: pays.items,
      cash: { jacquard: cashJ, viscose: cashV },
    };
  }, [workers, machines, days, beams, beamQualities, beamReports, challans, invoices, designs, workerPay, advances, pays, config, cashJ, cashV, seesPay]);
}

function Main({ user }) {
  const access = useAccess(user);
  const data = useDeskData(access);
  const today = useToday();
  // The P&L, for Home's money tiles: read only for a login ticked for P&L & loans.
  const pnl = usePnlInput(access.ready && access.can('pnl'), today, storedView());
  const bank = useBank(access);
  const prices = usePrices(access.ready && access.can('sal_bill'));
  // The menu as icons only (more room for the page), and the side panel for a loom or a worker.
  const [rail, setRail] = useState(() => {
    try {
      return localStorage.getItem(RAIL_KEY) === '1';
    } catch (e) {
      return false;
    }
  });
  const flipRail = () =>
    setRail((r) => {
      keep(RAIL_KEY, r ? '0' : '1');
      return !r;
    });
  const [panel, setPanel] = useState(null);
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
      keep(OPEN_KEY, JSON.stringify(next));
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
    if (it.page && onPhone()) {
      location.href = phoneUrl(pageOf(it, access), it.tab);
      return;
    }
    setCurrent(id);
    setMenuOpen(false);
    setPanel(null);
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

  // The cashbook's unit switch lives in the top bar: the cashbook page says which units it has and
  // which shows; a tap here tells it to change.
  const [cashUnit, setCashUnit] = useState({ unit: '', units: [] });
  useEffect(() => {
    const hear = (e) => {
      if (e.origin !== location.origin || !e.data || typeof e.data.deskUnit !== 'string') return;
      if (!frames.current.cash || frames.current.cash.contentWindow !== e.source) return;
      setCashUnit({ unit: e.data.deskUnit, units: Array.isArray(e.data.deskUnits) ? e.data.deskUnits : [] });
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, []);
  const tellCash = (u) => {
    const f = frames.current.cash;
    if (f && f.contentWindow) f.contentWindow.postMessage({ setUnit: u }, location.origin);
  };

  // A phone page asks for another page of the web app (the cash entry form's "Open Pay", say).
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    const hear = (e) => {
      if (e.origin !== location.origin || !e.data || typeof e.data.deskGo !== 'string') return;
      goRef.current(e.data.deskGo);
    };
    addEventListener('message', hear);
    return () => removeEventListener('message', hear);
  }, []);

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

  const name = sal.mode === 'local' ? 'Trial' : access.person || storedName() || user.email || '';
  const first = name.includes('@') ? '' : name.split(' ')[0];
  const ctx = { access, data, today, go, pnl, bank, prices, name, openPanel: setPanel, can: (id) => items.some((x) => x.id === id) };
  const shownPage = item.page ? pageOf(item, access) : '';
  const groupOpen = (g) => rail || !g.group || !!openGroups[g.group] || g.items.some((it) => it.id === item.id);
  const toCheck = openReports(data.beamReports).length;
  const groupOf = Object.fromEntries(visible.flatMap((g) => g.items.map((it) => [it.id, g.group])));
  const sales = ctx.can('clist') ? { challans: data.challans, invoices: data.invoices, bills: ctx.can('bills') } : null;
  const entries = searchEntries({ items, groups: groupOf, workerList: data.workerList, machineList: data.machineList, seesSheet: ctx.can('sheet'), sales });
  const pick = (r) => {
    if (r.kind === 'page') go(r.id);
    else if (r.kind === 'loom' || r.kind === 'worker') setPanel({ kind: r.kind, id: r.id });
    else setPanel(salesPanel(r.kind, r.id, r.kind === 'party' ? r.label : r.name));
  };

  let body = null;
  if (item.view === 'home') body = <HomeView ctx={ctx} />;
  else if (item.view === 'week') body = <WeekReport ctx={ctx} />;
  else if (item.view === 'workers') body = <WorkersReport ctx={ctx} />;
  else if (item.view === 'beamsoon') body = <BeamsReport ctx={ctx} />;
  else if (item.view === 'unbilled') body = <UnbilledReport ctx={ctx} />;
  else if (item.view === 'clist') body = <ChallanList ctx={ctx} />;
  else if (item.view === 'bills') body = <BillsPage ctx={ctx} />;
  else if (item.view === 'parties') body = <PartiesPage ctx={ctx} />;
  else if (item.view === 'pyear') body = <PnlYear ctx={ctx} />;
  else if (item.view === 'grid') body = <GridPage ctx={ctx} />;
  else if (item.view === 'power') body = <PowerPage ctx={ctx} />;
  else if (item.view === 'beamlist') body = <BeamPage ctx={ctx} />;
  else if (item.view === 'repairs') body = <RepairsPage ctx={ctx} />;
  else if (item.view === 'salary') body = <SalaryPage ctx={ctx} />;
  else if (item.view === 'cashbook') body = <CashBookPage ctx={ctx} />;
  else if (item.view === 'banks') body = <BankPage ctx={ctx} />;

  return (
    <div class={'desk-app' + (menuOpen ? ' menu-open' : '') + (rail ? ' rail' : '')}>
      <aside class="side">
        <div class="brand">
          <img src={BASE + 'icon-192.png'} alt="" />
          <div class="brand-txt">
            <b>Tashi Creation</b>
            <small>Office</small>
          </div>
        </div>
        <nav>
          {visible.map((g) => (
            <div class="sgroup" key={g.group || 'main'}>
              {g.group && !rail && (
                <button class={'sglabel' + (g.items.some((it) => it.id === item.id) ? ' here' : '')} onClick={() => flipGroup(g.group)} aria-expanded={groupOpen(g) ? 'true' : 'false'}>
                  <span class="grow">{g.group}</span>
                  <span class="scaret">{groupOpen(g) ? '▾' : '▸'}</span>
                </button>
              )}
              {g.group && rail && <hr class="srule" />}
              {groupOpen(g) &&
                g.items.map((it) => (
                  <button key={it.id} class={'sitem' + (it.id === item.id ? ' on' : '')} onClick={() => go(it.id)} title={rail ? it.label : undefined}>
                    <span class="sic">{it.icon}</span>
                    <span class="slabel grow">{it.label}</span>
                    {(it.id === 'beams' || it.id === 'beamlist') && toCheck > 0 && <span class="sbadge">{toCheck}</span>}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <button class="sfold" onClick={flipRail} title={rail ? 'Show the menu' : 'Shrink the menu to icons'}>
          <span class="sic">{rail ? '»' : '«'}</span>
          <span class="slabel">Shrink menu</span>
        </button>
      </aside>
      <div class="scrimside" onClick={() => setMenuOpen(false)} />
      <main class="deskmain">
        <header class="topbar">
          <button class="menubtn" onClick={() => setMenuOpen(true)} aria-label="Menu">☰</button>
          <div class="tb-title">
            {item.view === 'home' ? (
              <h1>{hello() + (first ? ', ' + first : '')}</h1>
            ) : (
              <h1>
                {groupOf[item.id] && <span class="crumb">{groupOf[item.id]} ›</span>}
                <span class="sic">{item.icon}</span> {item.label}
              </h1>
            )}
          </div>
          {shownPage === 'cash' && cashUnit.units.length > 1 && (
            <div class="tb-units" role="group" aria-label="Unit">
              {cashUnit.units.map((u) => (
                <button key={u} class={'u-' + u + (cashUnit.unit === u ? ' on' : '')} onClick={() => tellCash(u)}>{u === 'viscose' ? 'Viscose' : 'Jacquard'}</button>
              ))}
            </div>
          )}
          <SearchBox entries={entries} onPick={pick} />
          <div class="tb-right">
            <ReadyLight />
            <span class="tb-date">📅 {dayShort(today)}</span>
            <span class="tb-user" title={user.email || ''}>
              <span class="avatar">{(first || name || '?').slice(0, 1).toUpperCase()}</span>
              <span class="tb-name">{name}</span>
            </span>
            <button class="tb-out" onClick={() => sal.signOut()}>Sign out</button>
          </div>
        </header>
        {body && <div class={'deskpage' + (item.view === 'home' ? ' home' : '')}>{body}</div>}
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
      {panel && <SidePanel key={panel.kind + panel.id} panel={panel} ctx={ctx} onClose={() => setPanel(null)} />}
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
