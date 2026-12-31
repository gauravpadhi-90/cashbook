import { useEffect, useMemo, useState } from 'preact/hooks';
import { ReadyLight } from '../app/ReadyLight.jsx';
import { sal, beamStore, files } from './store.js';
import { Loading, Sheet, useToast, useToday, storedName, storeName, NamePicker } from '../app/ui.jsx';
import { Login } from '../app/Login.jsx';
import { prettyDay } from '../lib/dates.js';
import { officeGroups, machinesListId, viewerDocs } from '../lib/salary.js';
import { publicMachines, openReports } from '../lib/beams.js';
import { waitingPasrami, purpleNow } from '../lib/machineBoard.js';
import { boardGroups, boardMachines, noRepairKinds } from '../lib/machineBoard.js';
import { BeamsView, ReportPopup, PUSH_KEY } from './Beams.jsx';
import { BeranView } from './Beran.jsx';
import { SheetView } from './Sheet.jsx';
import { PayView } from './Pay.jsx';
import { UpadView } from './Upad.jsx';
import { ChallanView } from './Challans.jsx';
import { DesignsView } from './Designs.jsx';
import { MoreView } from './More.jsx';
import { useAccess } from '../app/useAccess.js';
import { TodayView } from './Today.jsx';
import { LANGS, words, storedLang, storeLang } from '../lib/i18n.js';
import { hashTab, useHashTab, DeskTab } from '../app/desk.js';
import { HUB, PageRows } from './PageRows.jsx';
import { AppSwitch } from '../app/AppSwitch.jsx';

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

const byId = (items) => {
  const out = {};
  for (const it of items) out[it.id] = it;
  return out;
};

// The salary settings document (design names, machine groups); made once if it isn't there yet.
function useConfig(access) {
  const [cfg, setCfg] = useState({ ready: false, data: null });
  const on = access.ready && (access.sees('sal_') || access.can('pnl'));
  useEffect(() => (on ? sal.watchDoc([], setCfg) : undefined), [on]);
  const change = access.canChange('sal_sheet') || access.canChange('sal_staff') || access.canChange('sal_pay');
  useEffect(() => {
    if (change && cfg.ready && !cfg.error && !cfg.data) sal.ensureConfig().catch(() => {});
  }, [change, cfg.ready, cfg.data]);
  return cfg.data || {};
}

// Tab words come from lib/i18n.js, in the phone's language.
const TAB = {
  today: { id: 'today', icon: '✅', word: 'tabToday' },
  sheet: { id: 'sheet', icon: '📒', word: 'tabSheet' },
  meter: { id: 'meter', icon: '⚡', word: 'tabMeter' },
  beams: { id: 'beams', icon: '🧵', word: 'tabBeams' },
  beran: { id: 'beran', icon: '⏳', word: 'tabBeran' },
  challan: { id: 'challan', icon: '🚚', word: 'tabChallan' },
  designs: { id: 'designs', icon: '🎨', word: 'tabDesigns' },
  pay: { id: 'pay', icon: '💰', word: 'tabPay' },
  upad: { id: 'upad', icon: '💸', word: 'tabUpad' },
  prod: { id: 'prod', icon: '🏭', word: 'production' },
  more: { id: 'more', icon: '⚙️', word: 'tabMore' },
};

function ProductionHub({ ctx, ids, badges }) {
  return (
    <div class="page">
      <PageRows ctx={ctx} ids={ids} badges={badges} />
    </div>
  );
}

// Three big buttons, each language written in its own script.
function LangButtons({ lang, onPick }) {
  return (
    <div class="langs">
      {LANGS.map((l) => (
        <button key={l.id} class={lang === l.id ? 'on' : ''} onClick={() => onPick(l.id)}>{l.name}</button>
      ))}
    </div>
  );
}
// What each login sees follows its ticks (P&L › Setup › Logins): the daily sheet, workers and
// machines, pay. The Production link (whoever signs in) never shows anything about money.

function Main({ user, production }) {
  const access = useAccess(user);
  const config = useConfig(access);
  const seesPay = !production && access.can('sal_pay');
  // owner: this login sees money here (rates, salaries, pay, upad).
  const owner = seesPay;
  const on = access.ready && access.sees('sal_');
  const workers = useCol('workers', on);
  const machines = useCol('machines', on);
  const days = useCol('days', on);
  const workerPay = useCol('workerPay', seesPay);
  const designs = useCol('designs', seesPay);
  const advances = useCol('advances', seesPay);
  const pays = useCol('pays', seesPay);
  const pasramiPays = useCol('pasramiPays', seesPay);
  // Beams: the passings for whoever passes or pays them; the beam qualities for every salary login.
  const seesBeams = access.can('sal_beam');
  const beams = useCol('beams', on && (seesBeams || seesPay));
  const beamQualities = useCol('beamQualities', on);
  const beamReports = useCol('beamReports', on && seesBeams);
  // Delivery challans: for logins with the Challans tick. Their invoices, the party prices and the
  // amounts (the Invoices tick) only ever show in the Salary app, never on the Production link.
  const billing = !production && access.can('sal_bill');
  const seesChallans = access.can('sal_challan') || billing;
  const challans = useCol('challans', on && seesChallans);
  const invoices = useCol('invoices', on && billing);
  // The design library: on the Production link only (the Salary app keeps its seven tabs).
  const seesDesigns = production && access.can('sal_design');
  const designLib = useCol('designLib', on && seesDesigns);
  const designFiles = useCol('designFiles', on && seesDesigns);
  const designJobs = useCol('designJobs', on && seesDesigns);
  const [prices, setPrices] = useState({ ready: false, data: null });
  useEffect(() => {
    if (!(on && billing)) {
      setPrices({ ready: true, data: null });
      return undefined;
    }
    return sal.watchDoc(['billing', 'prices'], setPrices);
  }, [on, billing]);
  const [drive, setDrive] = useState({ ready: false, data: null });
  useEffect(() => (on ? files.watchSettings(setDrive) : undefined), [on]);
  const driveUrl = (drive.data && drive.data.url) || '';
  // No tab picked yet: the first one (Today for the supervisor, the Sheet for the owner).
  // The address's #tab picks the tab: a notification opens the app at #beams (or #today, the evening
  // check), and the big-screen web app at any tab. Followed even when the app was already open.
  const [tab, setTab] = useState(hashTab);
  useHashTab(setTab);
  // A person's own login names what it saves (P&L › Setup › Logins); only the shared login asks
  // each phone who is using it.
  const [phoneName, setPhoneName] = useState(storedName());
  const name = access.person || phoneName;
  const [lang, setLang] = useState(storedLang());
  const [langOpen, setLangOpen] = useState(false);
  const t = useMemo(() => words(lang), [lang]);
  const pickLang = (id) => {
    storeLang(id);
    setLang(id);
    setLangOpen(false);
  };
  const today = useToday();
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
      advances: advances.items,
      pays: pays.items,
      pasramiPays: pasramiPays.items,
      pasramiRefused: !!pasramiPays.error,
      config,
      beams: beams.items,
      beamQualities: byId(beamQualities.items),
      beamQualityList: beamQualities.items,
      beamReports: beamReports.items,
      challans: challans.items,
      invoices: byId(invoices.items),
      invoiceList: invoices.items,
      prices: prices.data || { gst: 0, parties: {} },
    };
  }, [workers, machines, days, workerPay, designs, advances, pays, pasramiPays, config, beams, beamQualities, beamReports, challans, invoices, prices]);

  // Design names without rates, for the sheet. The owner reads the designs; the supervisor reads the
  // copy of their names kept in the salary settings (the owner's app keeps that copy up to date).
  const designNames = useMemo(() => {
    if (!owner) return config.designNames || {};
    const out = {};
    for (const d of designs.items) out[d.id] = { name: d.name, active: d.active !== false };
    return out;
  }, [owner, designs, config]);
  useEffect(() => {
    if (!owner || !access.canChange('sal_pay') || !designs.ready || !designs.items.length) return;
    const saved = config.designNames || {};
    const stale = designs.items.some((d) => !saved[d.id] || saved[d.id].name !== d.name || saved[d.id].active !== (d.active !== false));
    if (stale) sal.syncDesignNames(designs.items).catch(() => {});
  }, [owner, designs, config]);

  // The office view of the job card page shows machine groups by name: keep its copy up to date.
  useEffect(() => {
    if (!owner || !access.can('sal_pay', 'edit') || !workerPay.ready || !machines.ready) return;
    const master = data.workerPay._master;
    if (!master || !master.listId) return;
    const groups = officeGroups(config.machineGroups, data.machines);
    if (master.groupsSig !== JSON.stringify(groups)) sal.syncOfficeGroups(master, groups).catch(() => {});
  }, [owner, data]);

  // A week after the job cards were made safe, the notes at their old addresses go.
  useEffect(() => {
    if (!access.master || !access.can('sal_pay', 'edit') || !workerPay.ready) return;
    const s = data.workerPay._secret;
    if (s && (s.notes || []).length && Date.now() > (Number(s.until) || 0)) sal.clearMovedNotes(s).catch(() => {});
  }, [data]);

  // Workers allowed to open other job cards: keep their lists up to date (new workers, PINs, names).
  useEffect(() => {
    if (!owner || !access.can('sal_pay', 'edit') || !workerPay.ready || !workers.ready) return undefined;
    const v = data.workerPay._viewers;
    if (!v || !v.list) return undefined;
    let live = true;
    viewerDocs(v.list, data.workerList, data.workerPay).then(({ sig }) => {
      if (live && sig !== v.sig) sal.saveViewers({ viewers: v.list, old: v, workerList: data.workerList, workerPay: data.workerPay }, null).catch(() => {});
    });
    return () => {
      live = false;
    };
  }, [owner, data]);

  // The machine list every job card reads for Beam finished (and where to send its notification):
  // kept up to date by any login that may change the salary data.
  const [listId, setListId] = useState('');
  useEffect(() => {
    machinesListId().then(setListId);
  }, []);
  const mayList = access.canChange('sal_sheet') || access.canChange('sal_staff') || access.canChange('sal_pay');
  const [pubList, setPubList] = useState({ ready: false, data: null });
  useEffect(() => (listId && on && mayList ? sal.watchDoc(['cards', listId], setPubList) : undefined), [listId, on, mayList]);
  // Who repairs what: the board warns the office about a repair kind with nobody picked.
  const [repairs, setRepairs] = useState({ ready: false, data: null });
  useEffect(() => (on && mayList ? sal.watchDoc(['repairs', 'setup'], setRepairs) : undefined), [on, mayList]);
  useEffect(() => {
    if (!mayList || !listId || !pubList.ready || pubList.error || !machines.ready || !drive.ready || !repairs.ready) return;
    const want = publicMachines(machines.items);
    const have = pubList.data || {};
    // The machine status board: every working loom and the machine groups.
    const board = { groups: boardGroups(config.machineGroups, machines.items), all: boardMachines(machines.items) };
    board.noRepair = repairs.error ? (pubList.data || {}).noRepair || [] : noRepairKinds(repairs.data);
    // New looms stay grey until their first Beam pasrami (worked out only where the beams can be read).
    board.grey = beams.ready && !beams.error && (seesBeams || seesPay) ? waitingPasrami(machines.items, beams.items) : have.grey || [];
    // Purple (Beam beran) right away, from the beams and the job card reports this login reads live.
    const readsBeams = seesBeams && beams.ready && !beams.error && beamReports.ready && !beamReports.error;
    const purple = readsBeams ? purpleNow(beams.items, beamReports.items, Date.now()) : null;
    const samePurple = (p) => JSON.stringify(Object.keys(p || {}).sort().map((k) => [k, p[k].at, p[k].slots]));
    if (purple && (!have.biram || samePurple(have.biram) !== samePurple(purple))) {
      board.biram = purple;
      board.biramAt = Date.now();
    } else if (have.biram) {
      board.biram = have.biram;
      board.biramAt = have.biramAt || 0;
    }
    // Firebase may hand the list back with its fields in another order, so compare the values only.
    const same = (list) => JSON.stringify((list || []).map((m) => [m.id, m.name, m.slots || null, m.beams]));
    const sameBoard = (b) => JSON.stringify([(b.groups || []).map((g) => [g.name, g.ids]), (b.all || []).map((m) => [m.id, m.name]), b.noRepair || [], b.grey || []]);
    if (same(have.machines) !== same(want) || (have.drive || '') !== driveUrl || sameBoard(have) !== sameBoard(board) || board.biramAt !== have.biramAt) {
      beamStore.syncMachinesList(listId, want, driveUrl, board).catch(() => {});
    }
  }, [mayList, listId, pubList, machines, drive, config, repairs, beams, beamReports]);

  // A phone that turned notifications on keeps its address up to date with the Drive script.
  useEffect(() => {
    if (!seesBeams || !driveUrl || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    let saved = '';
    try {
      saved = JSON.parse(localStorage.getItem(PUSH_KEY)) || '';
    } catch (e) {
      saved = '';
    }
    if (!saved) return;
    files
      .pushToken()
      .then((t) => {
        if (t === saved) return null;
        return files.register(driveUrl, t, name).then(() => localStorage.setItem(PUSH_KEY, JSON.stringify(t)));
      })
      .catch(() => {});
  }, [seesBeams, driveUrl]);

  const pickName = (n) => {
    storeName(n);
    setPhoneName(n);
  };

  if (!access.ready) return <Loading />;
  if (!on) {
    return (
      <div class="center">
        <h2 style="text-align:center">🚫 {t('noAccess')}</h2>
        <p class="muted" style="text-align:center">{t('noAccessNote')}</p>
        <LangButtons lang={lang} onPick={pickLang} />
        <button class="btn alt" onClick={() => sal.signOut()}>{t('signOut')}</button>
      </div>
    );
  }
  if (!name) {
    return (
      <div class="center">
        <LangButtons lang={lang} onPick={pickLang} />
        <h2 style="text-align:center">🙋 {t('whoPhone')}</h2>
        <p class="muted" style="text-align:center;margin-top:0">{t('whoPhoneNote')}</p>
        <NamePicker current="" onPick={pickName} />
      </div>
    );
  }

  const cols = [workers, machines, days, workerPay, designs, advances, pays];
  const beamCols = [beams, beamQualities, beamReports];
  const designCols = [designLib, designFiles, designJobs];
  const ready = cols.concat(beamCols, designCols, [challans, invoices, prices]).every((c) => c.ready);
  const designData = { lib: designLib.items, files: designFiles.items, jobs: designJobs.items, error: designCols.some((c) => c.error) };
  // Until the new safety rules are pasted the beams (or the challans) can't be read: the rest still works.
  const err = cols.find((c) => c.error);
  const beamsRefused = beamCols.some((c) => c.error);
  const challansRefused = !!challans.error;
  const billingRefused = billing && !!(invoices.error || prices.error);
  const beamRates = ((data.workerPay._beamRates || {}).rates) || [];
  const ctx = { access, can: access.can, canChange: access.canChange, owner, production, data, today, toast, name, setName: pickName, designNames, drive: driveUrl, beamRates, beamsRefused, challansRefused, billing, billingRefused, designData, t, lang, goTab: setTab, moreIds: [], badges: {} };
  const seesSheet = access.can('sal_sheet');
  const toCheck = access.can('sal_beam', 'edit') ? openReports(beamReports.items).length : 0;
  // Every page this login may open (a notification's link or the web app's menu can open any), and
  // five or six tabs at the bottom. Today (the daily checklist) is for whoever fills the sheet
  // without seeing money: the supervisor. The Salary app: Sheet, Pay, Upad, Production (meter
  // reading, beams, challans) and More. The Production link: Today, Sheet, Beams, Beran, Challan and More (six);
  // the meter reading opens from Today's first row, and Designs (and anything else) from More.
  const pages = { today: seesSheet && !seesPay, sheet: seesSheet, meter: seesSheet, beams: seesBeams, beran: seesBeams, challan: seesChallans, designs: seesDesigns, pay: seesPay, upad: seesPay, more: true };
  const hubIds = HUB.map((h) => h.id).filter((id) => pages[id]);
  let tabs;
  if (seesPay) {
    pages.prod = hubIds.length > 0;
    tabs = [pages.sheet && TAB.sheet, TAB.pay, TAB.upad, pages.prod && { ...TAB.prod, badge: toCheck }, TAB.more].filter(Boolean);
  } else {
    tabs = [pages.today && TAB.today, pages.sheet && TAB.sheet, pages.beams && { ...TAB.beams, badge: toCheck }, pages.beran && TAB.beran, pages.challan && TAB.challan, pages.designs && TAB.designs, pages.meter && TAB.meter].filter(Boolean).slice(0, 5).concat(TAB.more);
  }
  const inBar = (id) => tabs.some((x) => x.id === id);
  // Pages without a tab of their own: Production's (Salary app) or More's (Production link).
  const moreIds = seesPay ? [] : hubIds.filter((id) => !inBar(id));
  const current = pages[tab] ? tab : tabs[0].id;
  const lit = inBar(current) ? current : seesPay && hubIds.includes(current) ? 'prod' : current === 'meter' && inBar('today') ? 'today' : 'more';

  ctx.moreIds = moreIds;
  ctx.badges = { beams: toCheck };
  let body;
  if (err) body = <div class="page"><div class="card">{"Can't open the salary data"} ({String(err.error)}).</div></div>;
  else if (!ready) body = <Loading />;
  else if (current === 'today') body = <TodayView ctx={ctx} />;
  else if (current === 'sheet') body = <SheetView key="sheet" ctx={ctx} />;
  else if (current === 'meter') body = <SheetView key="meter" ctx={ctx} mode="meter" />;
  else if (current === 'beams') body = <BeamsView ctx={ctx} />;
  else if (current === 'beran') body = <BeranView ctx={ctx} />;
  else if (current === 'challan') body = <ChallanView ctx={ctx} />;
  else if (current === 'designs') body = <DesignsView ctx={ctx} />;
  else if (current === 'pay') body = <PayView ctx={ctx} />;
  else if (current === 'upad') body = <UpadView ctx={ctx} />;
  else if (current === 'prod') body = <ProductionHub ctx={ctx} ids={hubIds} badges={ctx.badges} />;
  else body = <MoreView ctx={ctx} />;

  return (
    <div class="shell">
      <div class="sb-shim" />
      <div class={'top' + (current === 'sheet' || current === 'meter' ? ' gone' : '')}>
        <div class="apptitle">{t('appName')} · {t(owner ? 'salary' : 'production')}</div>
        <div class="top-sub">
          <span>{prettyDay(today)}</span>
          <button class="langbtn" onClick={() => setLangOpen(true)} aria-label={t('language')}>🌐 {LANGS.find((l) => l.id === lang).name}</button>
          {production && sal.mode !== 'local' && <ReadyLight t={t} />}
          <AppSwitch access={access} here={production ? 'production' : 'salary'} local={sal.mode === 'local'} />
          <span>{sal.mode === 'local' ? 'Trial' : name}</span>
        </div>
      </div>
      {body}
      <div class="tabs btnbar">
        {tabs.map((tb) => (
          <button key={tb.id} class={lit === tb.id ? 'on' : ''} onClick={() => setTab(tb.id)}>
            <span class="ic">{tb.icon}</span>
            {t(tb.word)}
            {tb.badge ? <span class="tabbadge">{tb.badge}</span> : null}
          </button>
        ))}
      </div>
      {ready && !err && <ReportPopup ctx={ctx} />}
      <DeskTab tab={current} />
      {langOpen && (
        <Sheet title={'🌐 ' + t('language')} onClose={() => setLangOpen(false)}>
          <LangButtons lang={lang} onPick={pickLang} />
        </Sheet>
      )}
      {toastEl}
    </div>
  );
}

// production: the supervisor's own link (/production/), always without anything about money.
export function App({ production = false }) {
  const [user, setUser] = useState(undefined);
  useEffect(() => sal.onAuth(setUser), []);
  if (user === undefined) return <Loading />;
  if (user === null) {
    if (production) return <Login title="Production" icon="production/icon-192.png" />;
    return (
      <div>
        <Login />
        <p class="small muted" style="text-align:center;margin-top:-10px">Workers: open your job card at the link the office gave you.</p>
      </div>
    );
  }
  return <Main user={user} production={production} />;
}
