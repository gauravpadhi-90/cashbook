import { useEffect, useMemo, useState } from 'preact/hooks';
import { sal } from './store.js';
import { Loading, useToast, useToday, storedName, storeName, NamePicker } from '../app/ui.jsx';
import { Login } from '../app/Login.jsx';
import { prettyDay } from '../lib/dates.js';
import { officeGroups } from '../lib/salary.js';
import { SheetView } from './Sheet.jsx';
import { PayView } from './Pay.jsx';
import { UpadView } from './Upad.jsx';
import { MoreView } from './More.jsx';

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

function useRole(user) {
  const [cfg, setCfg] = useState({ ready: false, data: null });
  useEffect(() => sal.watchDoc([], setCfg), []);
  let role = 'loading';
  if (sal.mode === 'local') role = new URLSearchParams(location.search).get('role') === 'supervisor' ? 'supervisor' : 'owner';
  else if (cfg.error) role = 'none';
  else if (cfg.ready) {
    const email = String((user && user.email) || '').toLowerCase();
    role = cfg.data && (cfg.data.supervisors || []).includes(email) ? 'supervisor' : 'owner';
  }
  useEffect(() => {
    if (role === 'owner' && cfg.ready && !cfg.data) sal.ensureConfig().catch(() => {});
  }, [role, cfg.ready, cfg.data]);
  return { role, config: cfg.data || {} };
}

const TAB = {
  sheet: { id: 'sheet', icon: '📒', label: 'Sheet' },
  meter: { id: 'meter', icon: '⚡', label: 'Meter' },
  pay: { id: 'pay', icon: '💰', label: 'Pay' },
  upad: { id: 'upad', icon: '💸', label: 'Upad' },
  more: { id: 'more', icon: '⚙️', label: 'More' },
};
const OWNER_TABS = [TAB.sheet, TAB.meter, TAB.pay, TAB.upad, TAB.more];
// The supervisor (and the Production link, whoever signs in) sees nothing about money:
// meters, incentive meters, attendance, designs and the meter reading only.
const SUPERVISOR_TABS = [TAB.sheet, TAB.meter, TAB.more];

function Main({ user, production }) {
  const { role, config } = useRole(user);
  const owner = role === 'owner' && !production;
  const on = role === 'owner' || role === 'supervisor';
  const workers = useCol('workers', on);
  const machines = useCol('machines', on);
  const days = useCol('days', on);
  const workerPay = useCol('workerPay', owner);
  const designs = useCol('designs', owner);
  const advances = useCol('advances', owner);
  const pays = useCol('pays', owner);
  const [tab, setTab] = useState('sheet');
  const [name, setName] = useState(storedName());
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
      config,
    };
  }, [workers, machines, days, workerPay, designs, advances, pays, config]);

  // Design names without rates, for the sheet. The owner reads the designs; the supervisor reads the
  // copy of their names kept in the salary settings (the owner's app keeps that copy up to date).
  const designNames = useMemo(() => {
    if (!owner) return config.designNames || {};
    const out = {};
    for (const d of designs.items) out[d.id] = { name: d.name, active: d.active !== false };
    return out;
  }, [owner, designs, config]);
  useEffect(() => {
    if (!owner || !designs.ready || !designs.items.length) return;
    const saved = config.designNames || {};
    const stale = designs.items.some((d) => !saved[d.id] || saved[d.id].name !== d.name || saved[d.id].active !== (d.active !== false));
    if (stale) sal.syncDesignNames(designs.items).catch(() => {});
  }, [owner, designs, config]);

  // The office view of the job card page shows machine groups by name: keep its copy up to date.
  useEffect(() => {
    if (!owner || !workerPay.ready || !machines.ready) return;
    const master = data.workerPay._master;
    if (!master || !master.listId) return;
    const groups = officeGroups(config.machineGroups, data.machines);
    if (master.groupsSig !== JSON.stringify(groups)) sal.syncOfficeGroups(master, groups).catch(() => {});
  }, [owner, data]);

  const pickName = (n) => {
    storeName(n);
    setName(n);
  };

  if (role === 'loading') return <Loading />;
  if (role === 'none') {
    return (
      <div class="center">
        <h2 style="text-align:center">No access</h2>
        <p class="muted" style="text-align:center">This login can't open this app. Ask the owner to add you as a supervisor.</p>
        <button class="btn alt" onClick={() => sal.signOut()}>Sign out</button>
      </div>
    );
  }
  if (!name) {
    return (
      <div class="center">
        <h2 style="text-align:center">Who is using this phone?</h2>
        <p class="muted" style="text-align:center;margin-top:0">Every change from this phone will show this name.</p>
        <NamePicker current="" onPick={pickName} />
      </div>
    );
  }

  const ready = [workers, machines, days, workerPay, designs, advances, pays].every((c) => c.ready);
  const err = [workers, machines, days, workerPay, designs, advances, pays].find((c) => c.error);
  const ctx = { role, owner, data, today, toast, name, setName: pickName, designNames };
  const tabs = owner ? OWNER_TABS : SUPERVISOR_TABS;

  let body;
  if (err) body = <div class="page"><div class="card">{owner ? "Can't open the salary data. The safety rules in Firebase may need the salary part" : "Can't open the data"} ({String(err.error)}).</div></div>;
  else if (!ready) body = <Loading />;
  else if (tab === 'sheet') body = <SheetView key="sheet" ctx={ctx} />;
  else if (tab === 'meter') body = <SheetView key="meter" ctx={ctx} mode="meter" />;
  else if (tab === 'pay' && owner) body = <PayView ctx={ctx} />;
  else if (tab === 'upad' && owner) body = <UpadView ctx={ctx} />;
  else body = <MoreView ctx={ctx} />;

  return (
    <div class="shell">
      <div class="sb-shim" />
      <div class={'top' + (tab === 'sheet' || tab === 'meter' ? ' gone' : '')}>
        <div class="apptitle">{owner ? 'Salary' : 'Production'} · Jacquard Saree</div>
        <div class="top-sub">
          <span>{prettyDay(today)}</span>
          <span>{sal.mode === 'local' ? 'Trial' : name}{!owner && role === 'supervisor' ? ' · supervisor' : ''}</span>
        </div>
      </div>
      {body}
      <div class="tabs">
        {tabs.map((t) => (
          <button key={t.id} class={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span class="ic">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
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
