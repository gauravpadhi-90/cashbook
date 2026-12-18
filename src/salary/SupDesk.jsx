// The supervisor's reports, opened from his job card (📊 Reports): the office web app's own report
// screens in the same layout, fed by the Google script (supReports) instead of the database. Meters,
// beams, attendance, electricity and repairs only: no money, salary, P&L, bills or parties.
// The job card puts { card, drive } in sessionStorage before it opens this page in a frame.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { base64ToBlob } from '../lib/files.js';
import { storedLang, words } from '../lib/i18n.js';
import { HomeView } from '../desk/Home.jsx';
import { WeekReport, WorkersReport, BeamsReport } from '../desk/Reports.jsx';
import { GridPage, PowerPage, BeamPage } from '../desk/Work.jsx';
import { RepairsPage } from '../desk/Repairs.jsx';
import { SidePanel } from '../desk/Panel.jsx';
import { SUP_KEY } from './SupReports.jsx';

export const SUP_TABS = [
  ['home', '🏠', 'jrHome'],
  ['week', '📈', 'jrWeek'],
  ['workers', '🏅', 'jrWorkers'],
  ['beamsoon', '⏳', 'jrBeams'],
  ['grid', '🗓️', 'jrGrid'],
  ['power', '⚡', 'jrPower'],
  ['beamlist', '🧵', 'jrBeamList'],
  ['repairs', '🔧', 'jrRepairs'],
];

// The office menu's ids these screens link to, and the tab each one opens here.
const GO = { home: 'home', sheet: 'grid', grid: 'grid', 'r-week': 'week', 'r-workers': 'workers', 'r-beams': 'beamsoon', beams: 'beamlist', beamlist: 'beamlist', power: 'power', repairs: 'repairs' };
const CAN = new Set(Object.keys(GO));

const byId = (items) => Object.fromEntries((items || []).map((it) => [it.id, it]));

// What the office reports read, built from the script's answer. Money parts stay empty.
export function supData(d) {
  return {
    ready: true,
    error: '',
    workerList: d.workers || [],
    machineList: d.machines || [],
    machines: byId(d.machines),
    days: d.days || {},
    beams: d.beams || [],
    beamQualities: d.beamQualities || {},
    beamReports: [],
    challans: [],
    invoices: [],
    designNames: d.designNames || {},
    designs: {},
    workerPay: {},
    beamRates: [],
    advances: [],
    pays: [],
    cash: {},
  };
}

function readCtx() {
  try {
    return JSON.parse(sessionStorage.getItem(SUP_KEY) || 'null');
  } catch (e) {
    return null;
  }
}

export function SupDesk() {
  const t = words(storedLang());
  const own = useMemo(readCtx, []);
  const [tab, setTab] = useState('week');
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [panel, setPanel] = useState(null);
  useEffect(() => {
    if (!own || !own.card || !own.drive) return setErr(t('notSent'));
    files
      .jobcard(own.drive, { action: 'supReports', card: own.card })
      .then(setD)
      .catch((e) => setErr(e && e.code === 'unknown-action' ? t('jcNeedScript') : t('notSent') + (e && e.code ? ' (' + e.code + ')' : '')));
  }, []);
  const data = useMemo(() => (d ? supData(d) : null), [d]);

  const go = (id) => {
    if (GO[id]) {
      setPanel(null);
      setTab(GO[id]);
      window.scrollTo(0, 0);
    }
  };
  const ctx = data && {
    access: { ready: true, master: false, email: '', can: () => false, sees: () => false },
    data,
    today: d.today,
    go,
    can: (id) => CAN.has(id),
    readOnly: true,
    openPanel: setPanel,
    pnl: null,
    bank: [],
    prices: null,
    repairData: { repairs: d.repairs || [], faults: d.faults || [], checks: d.checks || [] },
    openMedia: async (of, item, what) => {
      const r = await files.jobcard(own.drive, { action: 'media', card: own.card, of, id: item.id, what });
      return { blob: base64ToBlob(r.data, r.mime || (what === 'audio' ? 'audio/webm' : 'image/jpeg')) };
    },
  };

  return (
    <div class="desk-app sdesk">
      <div class="sdtabs noprint">
        {SUP_TABS.map(([k, ic, label]) => (
          <button key={k} class={tab === k ? 'on' : ''} onClick={() => { setPanel(null); setTab(k); }}>
            {ic} {t(label)}
          </button>
        ))}
      </div>
      <div class={'deskpage' + (tab === 'home' ? ' home' : '')}>
        {err && <div class="card empty">⚠️ {err}</div>}
        {!err && !ctx && <div class="card empty">…</div>}
        {ctx && tab === 'home' && <HomeView ctx={ctx} />}
        {ctx && tab === 'week' && <WeekReport ctx={ctx} />}
        {ctx && tab === 'workers' && <WorkersReport ctx={ctx} />}
        {ctx && tab === 'beamsoon' && <BeamsReport ctx={ctx} />}
        {ctx && tab === 'grid' && <GridPage ctx={ctx} />}
        {ctx && tab === 'power' && <PowerPage ctx={ctx} />}
        {ctx && tab === 'beamlist' && <BeamPage ctx={ctx} />}
        {ctx && tab === 'repairs' && <RepairsPage ctx={ctx} />}
        {ctx && <p class="small muted noprint" style="margin-top:14px">{t('jrOfficeNote')}</p>}
      </div>
      {ctx && panel && <SidePanel key={panel.kind + panel.id} panel={panel} ctx={ctx} onClose={() => setPanel(null)} />}
    </div>
  );
}
