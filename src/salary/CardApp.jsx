import { inDesk } from '../app/desk.js';
import { ReadyLight } from '../app/ReadyLight.jsx';
import { useEffect, useState } from 'preact/hooks';
import { backend, files } from '../store/index.js';
import { makeBeamStore } from '../store/beamActions.js';
import {
  cardIds, masterId, viewerId, idsOk, cardTotals, cardGrid, periodOf, periodRange, periodLabel, shiftPeriod, validPin, validMasterPin, KINDS,
  officeRange, shiftOffice, officeLabel, officeDays, officeMachines, machineGrid, groupGrid, groupsGrid, dailyTotals, monthCompare,
} from '../lib/salary.js';
import { todayIST, ddmm, shortDate, dateOfMs, timeIST } from '../lib/dates.js';
import { rupees } from '../lib/ledger.js';
import { Menu, MenuItem, Sheet } from '../app/ui.jsx';
import { machinesListId } from '../lib/salary.js';
import { publicSlots, beamName, slotsText } from '../lib/beams.js';
import { shrinkPhoto } from '../lib/photo.js';
import { LANGS, storedLang, storeLang, words } from '../lib/i18n.js';
import { JobHome, rememberBeam } from './JobHome.jsx';
import { setPreview } from '../lib/previewGate.js';
import { MachineBoard } from './MachineBoard.jsx';

// The job card page. A worker types his 4-digit PIN and sees his own card: his 15 days as a grid
// (dates down, his machines across, totals), production only, and his total pay once paid.
// The office taps Office and types the 6-digit master PIN: four views of every card put together
// (workers, machines, machine groups, daily total with a chart), for 15 days or a whole month.

const PIN_KEY = 'jobcard-pin';
const MASTER_KEY = 'jobcard-master';
// The addresses the Google script gave for the PIN (so the PIN goes to the script only once).
const IDS_KEY = 'jobcard-ids';
const OFFICE_KEY = 'jobcard-office';
const S = (...r) => ['salary', 'jacquard', ...r];
const beamStore = makeBeamStore(backend);
const ATT = { P: 'Present', H: 'Half day', A: 'Absent' };
const r2 = (n) => Math.round(n * 100) / 100;
const m2 = (v) => (v ? String(r2(v)) : '');
const dayNo = (date) => Number(date.slice(8));

const keep = {
  get(k) {
    try {
      return localStorage.getItem(k) || '';
    } catch (e) {
      return '';
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {
      /* private browsing: just not remembered */
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {
      /* fine */
    }
  },
};

function savedIds(key, pin, master) {
  try {
    const x = JSON.parse(keep.get(key) || 'null');
    return x && x.pin === pin && idsOk(x, master) ? x : null;
  } catch (e) {
    return null;
  }
}

// The addresses for a PIN. The Google script (version 31) works them out, as only it and the office
// know the secret once the job cards are made safe, and it counts wrong PINs. When the script can't
// answer (none, an older one, no internet) they are worked out here as before: once the cards are
// safe those addresses hold nothing, so this only keeps the job card opening as it always did.
async function askIds(drive, body) {
  try {
    const r = await files.jobcard(drive, { action: 'cardOpen', ...body });
    if (idsOk(r, !!body.master)) return r;
  } catch (e) {
    const code = String((e && e.code) || '');
    if (code === 'wrong-pin' || code.startsWith('pin-wait-')) throw e;
  }
  if (body.master) return { officeId: await masterId(body.master) };
  return { ...(await cardIds(body.pin)), viewerId: await viewerId(body.pin) };
}

function openError(e, master) {
  const code = String((e && e.code) || '');
  const wait = code.match(/^pin-wait-(\d+)$/);
  if (wait) return 'Too many wrong PINs were typed on the job cards. Try again after ' + timeIST(Number(wait[1])) + '.';
  return master ? 'Wrong master PIN. Try again.' : 'Wrong PIN. Try again.';
}

function useDoc(path) {
  const key = path ? path.join('/') : '';
  const [st, setSt] = useState({ ready: false, data: null });
  useEffect(() => {
    setSt({ ready: false, data: null });
    return path ? backend.watchDoc(path, setSt) : undefined;
  }, [key]);
  return st;
}

function PinPad({ digits, title, hint, error, onDone, switchLabel, onSwitch }) {
  const [typed, setTyped] = useState('');
  const press = (d) => {
    const next = (typed + d).slice(0, digits);
    setTyped(next);
    if (next.length === digits) {
      setTimeout(() => setTyped(''), 300);
      onDone(next);
    }
  };
  return (
    <div class="center">
      <h2 style="text-align:center;margin-bottom:4px">{title}</h2>
      <p class="muted" style="text-align:center;margin-top:0">{hint}</p>
      <div class="pindots">{Array.from({ length: digits }, (_, i) => <i key={i} class={i < typed.length ? 'on' : ''} />)}</div>
      {error && <p class="err" style="text-align:center">{error}</p>}
      <div class="pinpad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
          k === '' ? <span key={i} /> : (
            <button key={i} onClick={() => (k === '⌫' ? setTyped(typed.slice(0, -1)) : press(k))} aria-label={k === '⌫' ? 'Delete' : k}>{k}</button>
          ),
        )}
      </div>
      {onSwitch && (
        <button class="linkbtn" style="display:block;margin:20px auto 0" onClick={onSwitch}>{switchLabel}</button>
      )}
    </div>
  );
}

// ---- One worker's card (his own page, and the office's Workers view) ----

function PayLines({ pay, halves }) {
  const periods = (pay && pay.periods) || {};
  const many = halves.length > 1;
  return (
    <div class="cardpay">
      {halves.map((h) => {
        const p = periods[h];
        const label = many ? periodLabel(h) : 'Earned for these days';
        return p ? (
          <div key={h}>
            <div class="row"><span class="grow">{label}</span><b>{rupees(p.gross)}</b></div>
            <div class="small muted">Paid on {ddmm(p.paidOn)}</div>
          </div>
        ) : (
          <div class="small muted" key={h}>{many ? label + ': not finalised yet.' : 'Pay for these days is not finalised yet.'}</div>
        );
      })}
    </div>
  );
}

// Dates down, columns across, a total for each day and each column.
function Grid({ cols, head, rows, totals, grand, today, totalLabel = 'Total' }) {
  return (
    <div class="jgridwrap">
      <table class="jgrid">
        <thead>
          <tr>
            <th class="dcol">Date</th>
            {cols.map((k) => <th key={k}>{head(k)}</th>)}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.date} class={r.date === today ? 'today' : ''}>
              <td class="dcol">{dayNo(r.date)}</td>
              {cols.map((k) => <td key={k}>{m2(r.per[k])}</td>)}
              <td class="rtot">{m2(r.total)}</td>
            </tr>
          ))}
          <tr class="tot">
            <td class="dcol">{totalLabel}</td>
            {cols.map((k) => <td key={k}>{m2(totals[k])}</td>)}
            <td>{m2(grand)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function CardBody({ c, pay, from, to, halves, today }) {
  const t = cardTotals(c.days, from, to);
  const g = cardGrid(c.days, from, to, today);
  const meterKind = c.kind === 'meter';
  const worked = g.rows.filter((r) => r.total > 0).length;
  return (
    <>
      <div class="card">
        <div class="grid2">
          {meterKind ? (
            <>
              <div><div class="k">Meters</div><div class="v">{t.meters}</div></div>
              <div><div class="k">Days worked</div><div class="v">{worked}</div></div>
            </>
          ) : (
            <>
              <div><div class="k">Present</div><div class="v">{t.present + t.half / 2} days</div></div>
              <div><div class="k">Absent</div><div class="v">{t.absent + t.half / 2} days</div></div>
            </>
          )}
        </div>
        <PayLines pay={pay} halves={halves} />
      </div>
      <div class="card jcard">
        {meterKind ? (
          g.machines.length ? (
            <Grid cols={g.machines} head={(n) => n} rows={g.rows} totals={g.totals} grand={g.grand} today={today} />
          ) : (
            <div class="empty">Nothing entered for these days yet.</div>
          )
        ) : (
          <table class="jgrid">
            <thead>
              <tr><th class="dcol">Date</th><th>Attendance</th></tr>
            </thead>
            <tbody>
              {g.rows.map((r) => (
                <tr key={r.date} class={r.date === today ? 'today' : ''}>
                  <td class="dcol">{dayNo(r.date)}</td>
                  <td class={r.att ? 'at' + r.att : ''}>{ATT[r.att] || ''}</td>
                </tr>
              ))}
              <tr class="tot">
                <td class="dcol">Total</td>
                <td>{t.present} P · {t.half} H · {t.absent} A</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

// The looms on the job card: the machine list the job cards read (and the Drive script's link).
function useLooms() {
  const [listId, setListId] = useState('');
  useEffect(() => {
    machinesListId().then(setListId);
  }, []);
  const list = useDoc(listId ? S('cards', listId) : null);
  return { ready: list.ready, machines: (list.data && list.data.machines) || [], drive: list.data && list.data.drive };
}

function LoomGrid({ machines, mid, onPick }) {
  return (
    <div class="machinegrid">
      {machines.map((m) => (
        <button key={m.id} class={mid === m.id ? 'on' : ''} onClick={() => onPick(m)}>{m.name}</button>
      ))}
    </div>
  );
}

// Beam finished: any worker can report any loom. It only counts once the supervisor checks it in
// the Production app (a popup there, and a phone notification).
function BeamFinished({ ids, workerName, t, onClose }) {
  const looms = useLooms();
  const machines = looms.machines;
  const [mid, setMid] = useState('');
  const [ticks, setTicks] = useState({});
  const [state, setState] = useState(''); // '' | 'sending' | 'sent' | error text
  const machine = machines.find((m) => m.id === mid) || null;
  const slots = machine ? publicSlots(machine) : [];
  // A machine with one beam: that one. With both: the worker taps which finished.
  const pickMachine = (m) => {
    setMid(m.id);
    const s = publicSlots(m);
    setTicks(s.length === 1 ? { [s[0]]: true } : {});
    setState('');
  };
  const chosen = Object.keys(ticks).filter((k) => ticks[k]).map(Number).sort((a, b) => a - b);
  function send() {
    if (!chosen.length) return setState(t('pickBeam'));
    setState('sending');
    beamStore
      .sendReport({ card: ids.cardId, worker: workerName, machine, slots: chosen, allSlots: slots })
      .then((id) => {
        setState('sent');
        rememberBeam(id);
        files.notify(looms.drive, id).catch(() => {});
      })
      .catch((e) => {
        if (e && e.code === 'already-sent') {
          const r = e.report || {};
          const when = r.at ? shortDate(dateOfMs(Number(r.at))) + ', ' + timeIST(Number(r.at)) : '';
          return setState(t(r.state === 'yes' ? 'beranDone' : 'beranAlready', { name: r.worker || '?', when, beams: slotsText(r.slots) }));
        }
        setState(e && e.code === 'preview' ? t('jcPreviewOnly') : t('notSent'));
      });
  }
  return (
    <Sheet title={'🧵 ' + t('beamFinished')} onClose={onClose}>
      {state === 'sent' ? (
        <>
          <p class="bigdone">✅ {machine ? machine.name + ' (' + slotsText(chosen) + ')' : ''}</p>
          <p>{t('sentCheck')}</p>
          <button class="btn" onClick={onClose}>{t('done')}</button>
        </>
      ) : !looms.ready ? (
        <p class="muted">{t('opening')}</p>
      ) : !machines.length ? (
        <p>{t('noLooms')}</p>
      ) : (
        <>
          <p class="stepq">1️⃣ {t('pickLoom')}</p>
          <LoomGrid machines={machines} mid={mid} onPick={pickMachine} />
          {machine && slots.length > 1 && (
            <>
              <p class="stepq">2️⃣ {t('pickBeam')}</p>
              <div class="machinegrid beamgrid">
                {slots.map((n) => (
                  <button key={n} class={ticks[n] ? 'on' : ''} onClick={() => setTicks({ ...ticks, [n]: !ticks[n] })}>{beamName(n)}</button>
                ))}
              </div>
            </>
          )}
          {state && state !== 'sending' && <p class="small out">{state}</p>}
          <button class="btn" style="margin-top:12px" disabled={!machine || !chosen.length || state === 'sending'} onClick={send}>
            {state === 'sending' ? t('sending') : '📤 ' + t('send') + (machine && chosen.length ? ': ' + machine.name + ' ' + slotsText(chosen) : '')}
          </button>
        </>
      )}
    </Sheet>
  );
}

// Beam passed: the worker taps the loom and takes one photo of the beam cart at it. The supervisor
// checks the photo in the Production app and types the beam number and meters there.
function BeamPassed({ ids, workerName, t, onClose }) {
  const looms = useLooms();
  const machines = looms.machines;
  const [mid, setMid] = useState('');
  const [photo, setPhoto] = useState(null); // { blob, url }
  const [reportId, setReportId] = useState(''); // made once; a failed photo is sent again for it
  const [state, setState] = useState(''); // '' | 'sending' | 'sent' | error text
  const machine = machines.find((m) => m.id === mid) || null;

  async function pick(file) {
    if (!file || (photo && photo.sent)) return;
    try {
      const blob = await shrinkPhoto(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      setState('');
    } catch (e) {
      setState(t('notSent'));
    }
  }

  async function send() {
    if (!machine || !photo) return;
    setState('sending');
    try {
      let id = reportId;
      if (!id) {
        id = await beamStore.sendPassReport({ card: ids.cardId, worker: workerName, machine });
        setReportId(id);
        rememberBeam(id);
      }
      let r = photo.sent;
      if (!r) {
        r = await files.cardPhoto(looms.drive, id, photo.blob);
        setPhoto((p) => ({ ...p, sent: r }));
      }
      await beamStore.reportPhoto(id, r);
      setState('sent');
      files.notify(looms.drive, id).catch(() => {});
    } catch (e) {
      setState(e && e.code === 'preview' ? t('jcPreviewOnly') : t('notSent'));
    }
  }

  return (
    <Sheet title={'🛞 ' + t('beamPassed')} onClose={onClose}>
      {state === 'sent' ? (
        <>
          <p class="bigdone">✅ {machine ? machine.name : ''}</p>
          {photo && <img class="cartphoto" src={photo.url} alt="" />}
          <p>{t('sentCheck')}</p>
          <button class="btn" onClick={onClose}>{t('done')}</button>
        </>
      ) : !looms.ready ? (
        <p class="muted">{t('opening')}</p>
      ) : !machines.length ? (
        <p>{t('noLooms')}</p>
      ) : (
        <>
          <p class="stepq">1️⃣ {t('pickLoom')}</p>
          {reportId && machine ? (
            <div class="machinegrid"><button class="on" disabled>{machine.name}</button></div>
          ) : (
            <LoomGrid machines={machines} mid={mid} onPick={(m) => { setMid(m.id); setState(''); }} />
          )}
          {machine && (
            <>
              <p class="stepq">2️⃣ 📷</p>
              {photo && <img class="cartphoto" src={photo.url} alt="" />}
              {!(photo && photo.sent) && (
                <label class={'btn' + (photo ? ' alt' : '')} style="display:block;text-align:center">
                  📷 {photo ? t('retake') : t('cartPhoto')}
                  <input type="file" accept="image/*" capture="environment" style="display:none" onChange={(e) => pick(e.target.files && e.target.files[0])} />
                </label>
              )}
            </>
          )}
          {state && state !== 'sending' && <p class="small out">{state}</p>}
          {machine && photo && (
            <button class="btn" style="margin-top:12px" disabled={state === 'sending'} onClick={send}>
              {state === 'sending' ? t('sending') : '📤 ' + t('send') + ': ' + machine.name}
            </button>
          )}
        </>
      )}
    </Sheet>
  );
}

function WorkerCard({ ids, onLeave, onMissing, viewer }) {
  const card = useDoc(S('cards', ids.cardId));
  const pay = useDoc(ids.payId ? S('cardPay', ids.payId) : null);
  const others = useDoc(viewer ? S('cards', viewer) : null); // the office lets him open other cards
  const [as, setAs] = useState(null); // open as this worker
  const today = todayIST();
  const [period, setPeriod] = useState(periodOf(today));
  const [beam, setBeam] = useState(''); // '' | 'finished' | 'passed'
  const [view, setView] = useState('home'); // home | card
  const looms = useLooms();
  const [lang, setLang] = useState(storedLang);
  const t = words(lang);
  const pickLang = (id) => {
    storeLang(id);
    setLang(id);
  };
  // moved: the job cards were made safe and this address only holds a note.
  useEffect(() => {
    if (card.ready && (!card.data || card.data.moved) && onMissing) onMissing(card.error, !!(card.data && card.data.moved));
  }, [card]);
  if (!card.ready || !card.data || card.data.moved) return <div class="center muted" style="text-align:center">Opening the job card…</div>;
  const may = others.data && others.data.viewer ? others.data : null;
  if (as) return <AsWorker worker={as} canSend={!!may && may.mode === 'send'} onBack={() => setAs(null)} />;
  const c = card.data;
  const { from, to } = periodRange(period);
  return (
    <div class="shell" style="padding-bottom:24px">
      <div class="sb-shim" />
      <div class="top">
        <div class="apptitle">{c.name}</div>
        <div class="top-sub"><span>Job card · {KINDS[c.kind] || ''}</span><ReadyLight t={t} /><span>Tashi Creation</span></div>
      </div>
      <div class="page">
        <div class="langs">
          {LANGS.map((l) => (
            <button key={l.id} class={lang === l.id ? 'on' : ''} onClick={() => pickLang(l.id)}>{l.name}</button>
          ))}
        </div>
        {view === 'home' ? (
          <>
            {may && (may.workers || []).length > 0 && (
              <button class="btn alt" style="margin:0 0 10px" onClick={() => setView('others')}>👀 {t('jcOthers')}</button>
            )}
            <JobHome t={t} ids={ids} c={c} looms={looms} onBeam={setBeam} onMyCard={() => setView('card')} onLeave={onLeave} />
          </>
        ) : view === 'others' && may ? (
          <>
            <button class="btn alt backhome" onClick={() => setView('home')}>‹ {t('jcHome')}</button>
            <h3 class="h3" style="margin:8px 0">👀 {t('jcOthers')}</h3>
            <div class="card">
              {(may.workers || []).map((w) => (
                <button class="linkrow" key={w.cardId} onClick={() => setAs(w)}>
                  {w.name}
                  <span>👁 ›</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
        <button class="btn alt backhome" onClick={() => setView('home')}>‹ {t('jcHome')}</button>
        <div class="menubar">
          <button class="menu-btn" onClick={() => setPeriod(shiftPeriod(period, -1))} aria-label="Previous 15 days">‹</button>
          <div class="menu-date">{periodLabel(period)}</div>
          <button class="menu-btn" disabled={period >= periodOf(today)} onClick={() => setPeriod(shiftPeriod(period, 1))} aria-label="Next 15 days">›</button>
        </div>
        <CardBody c={c} pay={pay.data} from={from} to={to} halves={[period]} today={today} />
        <button class="btn alt" onClick={() => setView('home')}>‹ {t('jcHome')}</button>
          </>
        )}
      </div>
      {beam === 'finished' && <BeamFinished ids={ids} workerName={c.name} t={t} onClose={() => setBeam('')} />}
      {beam === 'passed' && <BeamPassed ids={ids} workerName={c.name} t={t} onClose={() => setBeam('')} />}
    </div>
  );
}

// Open as a worker: his own job card screen, as he sees it on his phone. A preview by default
// (nothing is sent, his phone is never set to ring here). canSend: a switch to send for him.
function AsWorker({ worker, canSend, onBack }) {
  const [send, setSend] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const t = words(storedLang());
  setPreview({ send, name: worker.name }); // before his card's screen runs
  useEffect(() => () => setPreview(null), []);
  useEffect(() => {
    const on = () => setBlocked(true);
    window.addEventListener('jc-preview-blocked', on);
    return () => window.removeEventListener('jc-preview-blocked', on);
  }, []);
  const name = worker.name;
  const flip = () => {
    if (send) return setSend(false);
    if (window.confirm(t('jcSendSure', { name }))) {
      setBlocked(false);
      setSend(true);
    }
  };
  const ids = { cardId: worker.cardId, payId: worker.payId };
  return (
    <div class="asview">
      <div class={'asworker ' + (send ? 'live' : 'look')} role="status">
        <div class="row" style="gap:8px;align-items:center">
          <button class="btn small alt" onClick={onBack}>‹ {t('jcBack')}</button>
          <b class="grow">{send ? '🔴 ' + t('jcAsSend', { name }) : '👁 ' + t('jcAsLook', { name })}</b>
        </div>
        {canSend && (
          <button class={'btn small' + (send ? ' alt' : ' warn')} style="margin-top:6px;width:100%" onClick={flip}>
            {send ? t('jcSendOff') : '📤 ' + t('jcSendOn', { name })}
          </button>
        )}
        {blocked && !send && <div class="small" style="margin-top:6px">⚠️ {canSend ? t('jcAsBlocked', { name }) : t('jcPreviewOnly')}</div>}
      </div>
      <WorkerCard key={worker.cardId} ids={ids} onLeave={onBack} />
    </div>
  );
}

// A drop-down with ‹ › on each side, to step to the previous or next machine or group.
function Stepper({ label, items, value, onChange }) {
  const i = items.indexOf(value);
  return (
    <div class="pickstep">
      <div class="small muted">{label}</div>
      <div class="pickrow">
        <button class="menu-btn" disabled={i <= 0} onClick={() => onChange(items[i - 1])} aria-label={'Previous ' + label.toLowerCase()}>‹</button>
        <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
          {items.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <button class="menu-btn" disabled={i < 0 || i >= items.length - 1} onClick={() => onChange(items[i + 1])} aria-label={'Next ' + label.toLowerCase()}>›</button>
      </div>
    </div>
  );
}

// ---- The daily chart: meters woven each day by all machines (one series, so no legend) ----

const BAR = '#a3324f'; // jacquard maroon one step lighter than the theme, checked for contrast on white
const BAR_ON = '#7b1e3a'; // the bar picked

function niceTop(max) {
  if (max <= 0) return 10;
  const p = Math.pow(10, Math.floor(Math.log10(max)));
  for (const s of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (s * p >= max) return s * p;
  return 10 * p;
}

function DailyChart({ rows, max, picked, onPick, today }) {
  const W = 340;
  const H = 190;
  const left = 34;
  const right = 6;
  const top = 18;
  const bottom = 22;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const yTop = niceTop(max);
  const ticks = [0, yTop / 2, yTop];
  const band = plotW / Math.max(1, rows.length);
  const barW = Math.max(3, Math.min(24, band - 2));
  const y = (v) => top + plotH - (v / yTop) * plotH;
  const many = rows.length > 16;
  const showDay = (i, d) => !many || d === 1 || d % 5 === 0 || i === rows.length - 1;
  const maxRow = rows.reduce((a, r) => (r.total > (a ? a.total : 0) ? r : a), null);
  const fmt = (v) => (v >= 10000 ? r2(v / 1000) + 'K' : String(r2(v)));
  // 4px rounded top, square at the baseline
  const bar = (x, v) => {
    const h = y(0) - y(v);
    if (h <= 0) return '';
    const rr = Math.min(4, h, barW / 2);
    const yt = y(v);
    return `M${x},${y(0)}V${yt + rr}Q${x},${yt} ${x + rr},${yt}H${x + barW - rr}Q${x + barW},${yt} ${x + barW},${yt + rr}V${y(0)}Z`;
  };
  return (
    <svg
      class="dchart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={'Meters woven each day' + (maxRow ? ', highest ' + fmt(maxRow.total) + ' m on day ' + dayNo(maxRow.date) : '')}
    >
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} class="dgrid" />
          <text x={left - 6} y={y(t) + 4} class="dtick" text-anchor="end">{fmt(t)}</text>
        </g>
      ))}
      {rows.map((r, i) => {
        const x = left + i * band + (band - barW) / 2;
        return (
          <g key={r.date}>
            {r.total > 0 && <path d={bar(x, r.total)} fill={picked === r.date ? BAR_ON : BAR} />}
            {showDay(i, dayNo(r.date)) && (
              <text x={x + barW / 2} y={H - 6} class={'dtick' + (r.date === today ? ' dtoday' : '')} text-anchor="middle">{dayNo(r.date)}</text>
            )}
          </g>
        );
      })}
      {maxRow && maxRow.total > 0 && (
        <text x={left + rows.indexOf(maxRow) * band + band / 2} y={y(maxRow.total) - 5} class="dval" text-anchor="middle">{fmt(maxRow.total)}</text>
      )}
      {rows.map((r, i) => (
        <rect
          key={'hit' + r.date}
          class="dhit"
          x={left + i * band}
          y={top}
          width={band}
          height={plotH + bottom}
          onClick={() => onPick(r.date)}
          onMouseEnter={() => onPick(r.date)}
        >
          <title>{shortDate(r.date) + ': ' + (r.total ? fmt(r.total) + ' m' : 'nothing')}</title>
        </rect>
      ))}
    </svg>
  );
}

// ---- The office home: the month's meters as a line, against the month before ----

const PREV = '#b9aeb1'; // last month: a quiet grey line
const mfmt = (v) => Number(r2(v || 0)).toLocaleString('en-IN');
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (key) => MONTH_NAMES[Number(key.slice(5, 7)) - 1];

function LineChart({ cmp, picked, onPick, today }) {
  const W = inDesk ? 900 : 340;
  const H = inDesk ? 200 : 190;
  const left = 38;
  const right = 8;
  const top = 18;
  const bottom = 22;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const slots = cmp.days;
  const band = plotW / slots;
  const max = Math.max(0, ...cmp.rows.map((r) => r.total), ...cmp.prevRows.map((r) => r.total));
  const yTop = niceTop(max);
  const ticks = [0, yTop / 2, yTop];
  const x = (n) => left + (n - 0.5) * band;
  const y = (v) => top + plotH - (v / yTop) * plotH;
  const fmt = (v) => (v >= 10000 ? r2(v / 1000) + 'K' : String(r2(v)));
  const line = (rows) => rows.filter((r) => dayNo(r.date) <= slots).map((r, i) => (i ? 'L' : 'M') + x(dayNo(r.date)).toFixed(1) + ',' + y(r.total).toFixed(1)).join('');
  const todayNo = today.slice(0, 7) === cmp.rows[0]?.date.slice(0, 7) ? dayNo(today) : 0;
  // Day labels: 1, today, the last day, then every 5th; never one next to another.
  const axis = [];
  for (const n of [1, todayNo, slots, ...Array.from({ length: Math.floor(slots / 5) }, (_, i) => (i + 1) * 5)]) {
    if (n && !axis.some((m) => Math.abs(m - n) <= 1)) axis.push(n);
  }
  const pickRow = cmp.rows.find((r) => r.date === picked);
  return (
    <svg class="dchart lchart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={'Meters woven each day of ' + monthName(cmp.rows[0]?.date || today) + ', with last month in grey'}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} class="dgrid" />
          <text x={left - 6} y={y(t) + 4} class="dtick" text-anchor="end">{fmt(t)}</text>
        </g>
      ))}
      {cmp.prevRows.length > 0 && <path d={line(cmp.prevRows)} fill="none" stroke={PREV} stroke-width="2" stroke-dasharray="4 3" stroke-linejoin="round" />}
      {cmp.rows.length > 0 && <path d={line(cmp.rows)} fill="none" stroke={BAR} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />}
      {cmp.rows.map((r) => (
        <circle key={r.date} cx={x(dayNo(r.date))} cy={y(r.total)} r={r.date === picked ? 4.5 : 2.5} fill={r.date === picked ? BAR_ON : BAR} />
      ))}
      {pickRow && <line x1={x(dayNo(pickRow.date))} x2={x(dayNo(pickRow.date))} y1={top} y2={top + plotH} class="dgrid" stroke-dasharray="3 3" />}
      {axis.map((n) => (
        <text key={'d' + n} x={x(n)} y={H - 6} class={'dtick' + (n === todayNo ? ' dtoday' : '')} text-anchor="middle">{n}</text>
      ))}
      {cmp.rows.map((r) => (
        <rect key={'hit' + r.date} class="dhit" x={x(dayNo(r.date)) - band / 2} y={top} width={band} height={plotH + bottom} onClick={() => onPick(r.date)} onMouseEnter={() => onPick(r.date)}>
          <title>{shortDate(r.date) + ': ' + (r.total ? fmt(r.total) + ' m' : 'nothing')}</title>
        </rect>
      ))}
    </svg>
  );
}

const HOME_VIEWS = [
  ['workers', '👷', 'Workers'],
  ['machines', '⚙️', 'Machines'],
  ['allMachines', '🏭', 'All machines'],
  ['groups', '🗂️', 'Machine groups'],
  ['allGroups', '📚', 'All groups'],
  ['daily', '📊', 'Daily total'],
];

export function OfficeHome({ od, mkey, today, onOpen }) {
  const [picked, setPicked] = useState('');
  const cmp = monthCompare(od, mkey, today);
  const running = today.slice(0, 7) === mkey;
  const span = (key, to) => '1–' + Number(to.slice(8)) + ' ' + monthName(key).slice(0, 3);
  const pickRow = cmp.rows.find((r) => r.date === picked);
  const prevSame = pickRow ? cmp.prevRows.find((r) => dayNo(r.date) === dayNo(pickRow.date)) : null;
  const up = cmp.pct !== null && cmp.pct >= 0;
  return (
    <>
      <div class="card ohtotal">
        <div class="k">{running ? 'Meters woven till ' + (cmp.upTo && cmp.upTo < today ? shortDate(cmp.upTo) + ' (typed so far)' : 'today') : 'Meters woven in ' + monthName(mkey)}</div>
        <div class="ohrow">
          <div class="ohbig">{mfmt(cmp.total)} m</div>
          {cmp.pct !== null ? (
            <div class={'ohpct ' + (up ? 'up' : 'down')}>
              {up ? '▲' : '▼'} {Math.abs(cmp.pct)}%
            </div>
          ) : null}
        </div>
        <div class="small muted">
          {cmp.upTo ? span(mkey, cmp.upTo) : 'No days yet'}
          {cmp.pct !== null
            ? ' · ' + (up ? 'more' : 'less') + ' than ' + span(cmp.prevKey, cmp.prevTo) + ' (' + mfmt(cmp.prevTotal) + ' m)'
            : ' · nothing woven in ' + monthName(cmp.prevKey) + ' to compare'}
        </div>
      </div>
      <div class="card dcard">
        <div class="dhead">
          <b>Meters woven each day</b>
          {pickRow ? (
            <span class="muted">{shortDate(pickRow.date)}: <b class="dpick">{mfmt(pickRow.total)} m</b>{prevSame ? ' · ' + monthName(cmp.prevKey).slice(0, 3) + ' ' + mfmt(prevSame.total) : ''}</span>
          ) : (
            <span class="small muted">Tap a day</span>
          )}
        </div>
        <LineChart cmp={cmp} picked={picked} onPick={setPicked} today={today} />
        <div class="lkey">
          <span><i style={{ background: BAR }} />{monthName(mkey)}</span>
          <span><i class="dash" style={{ borderColor: PREV }} />{monthName(cmp.prevKey)}</span>
        </div>
      </div>
      <div class="ohviews">
        {HOME_VIEWS.map(([k, icon, label]) => (
          <button key={k} class="ohview" onClick={() => onOpen(k)}>
            <span class="ic">{icon}</span>
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

// ---- The office: every card put together ----

const VIEWS = {
  home: 'Home',
  workers: 'Workers',
  machines: 'Machines',
  allMachines: 'All machines',
  groups: 'Machine groups',
  allGroups: 'All groups',
  daily: 'Daily total',
};

function Office({ list, officeId, onLock }) {
  const today = todayIST();
  const workers = list.workers || [];
  const groups = list.groups || [];
  const [view, setView] = useState('home');
  const [key, setKey] = useState(periodOf(today));
  const [openId, setOpenId] = useState('');
  const [worker, setWorker] = useState(null);
  const [machine, setMachine] = useState('');
  const [group, setGroup] = useState('');
  const [picked, setPicked] = useState('');
  const [cards, setCards] = useState({});
  const [asWorker, setAsWorker] = useState(null); // open as this worker (his own screen)

  // Every worker's card, kept live.
  const cardKey = workers.map((w) => w.cardId).join(',');
  useEffect(() => {
    setCards({});
    const offs = workers.map((w) =>
      backend.watchDoc(S('cards', w.cardId), (st) => {
        if (st.ready) setCards((all) => ({ ...all, [w.cardId]: st.data }));
      }),
    );
    return () => offs.forEach((off) => off());
  }, [cardKey]);
  const pay = useDoc(worker ? S('cardPay', worker.payId) : null);

  const month = /^\d{4}-\d{2}$/.test(key);
  const { from, to, halves } = officeRange(key);
  const nowKey = month ? today.slice(0, 7) : periodOf(today);
  const names = {};
  for (const w of workers) names[w.cardId] = w.name;
  const od = officeDays(cards);
  const machines = officeMachines(od, groups);
  const m = machines.includes(machine) ? machine : machines[0] || '';
  const grp = groups.find((g) => g.name === group) || groups[0] || null;
  const loaded = Object.keys(cards).length;

  const setKind = (toMonth) => {
    if (toMonth === month) return;
    if (toMonth) setKey(key.slice(0, 7));
    else setKey(key === today.slice(0, 7) ? periodOf(today) : key + '-1');
  };

  // The home works by whole months: a 15-day period shows its month there.
  const mkey = key.slice(0, 7);
  const openView = (k) => {
    setView(k);
    setWorker(null);
    setKey(mkey);
  };

  if (asWorker) return <AsWorker worker={asWorker} canSend onBack={() => setAsWorker(null)} />;
  let body;
  if (view === 'home') {
    body = (
      <>
        <MachineBoard warn office={officeId} />
        <OfficeHome od={od} mkey={mkey} today={today} onOpen={openView} />
      </>
    );
  } else if (view === 'workers') {
    if (worker) {
      const c = cards[worker.cardId];
      body = (
        <>
          <button class="linkbtn" style="margin:0 0 8px" onClick={() => setWorker(null)}>‹ All workers</button>
          <h3 class="h3" style="margin:0 0 8px">{worker.name} <span class="small muted">· {KINDS[worker.kind] || ''}</span></h3>
          <button class="btn" style="margin:0 0 10px" onClick={() => setAsWorker(worker)}>👁 Open as {worker.name}</button>
          {c ? <CardBody c={c} pay={pay.data} from={from} to={to} halves={halves} today={today} /> : <div class="card empty">Opening the job card…</div>}
        </>
      );
    } else {
      const sorted = [...workers].sort((a, b) =>
        a.active === b.active ? String(a.name).localeCompare(String(b.name), 'en', { numeric: true }) : a.active ? -1 : 1,
      );
      body = (
        <div class="card">
          {!sorted.length && <div class="empty">No workers yet.</div>}
          {sorted.map((w) => (
            <button class="linkrow" key={w.cardId} onClick={() => setWorker(w)}>
              {w.name}{w.active ? '' : ' (left)'}
              <span>{KINDS[w.kind] || ''} ›</span>
            </button>
          ))}
        </div>
      );
    }
  } else if (view === 'machines') {
    const g = m ? machineGrid(od, m, from, to, today, names) : null;
    body = (
      <>
        {machines.length > 0 && <Stepper label="Machine" items={machines} value={m} onChange={setMachine} />}
        <div class="card jcard">
          {!m ? (
            <div class="empty">Nothing entered yet.</div>
          ) : g.cols.length ? (
            <Grid cols={g.cols} head={(k) => names[k] || '?'} rows={g.rows} totals={g.totals} grand={g.grand} today={today} />
          ) : (
            <div class="empty">Nothing entered on {m} in these days.</div>
          )}
        </div>
      </>
    );
  } else if (view === 'allMachines') {
    const g = groupGrid(od, machines, from, to, today);
    body = (
      <div class="card jcard">
        {machines.length ? (
          <Grid cols={g.cols} head={(n) => n} rows={g.rows} totals={g.totals} grand={g.grand} today={today} />
        ) : (
          <div class="empty">Nothing entered yet.</div>
        )}
      </div>
    );
  } else if (view === 'allGroups') {
    const g = groupsGrid(od, groups, from, to, today);
    body = (
      <div class="card jcard">
        {groups.length ? (
          <Grid cols={g.cols} head={(n) => n} rows={g.rows} totals={g.totals} grand={g.grand} today={today} />
        ) : (
          <div class="empty">No machine groups yet. Make them in the salary app: More › Machines and their designs › Machine groups.</div>
        )}
      </div>
    );
  } else if (view === 'groups') {
    if (!grp) {
      body = <div class="card empty">No machine groups yet. Make them in the salary app: More › Machines and their designs › Machine groups.</div>;
    } else {
      const g = groupGrid(od, grp.machines, from, to, today);
      body = (
        <>
          <Stepper label="Group" items={groups.map((x) => x.name)} value={grp.name} onChange={setGroup} />
          <div class="card jcard">
            {grp.machines.length ? (
              <Grid cols={g.cols} head={(n) => n} rows={g.rows} totals={g.totals} grand={g.grand} today={today} totalLabel="Group" />
            ) : (
              <div class="empty">This group has no machines.</div>
            )}
          </div>
        </>
      );
    }
  } else {
    const d = dailyTotals(od, from, to, today);
    const pick = d.rows.find((r) => r.date === picked) || d.rows.find((r) => r.date === today) || d.rows[d.rows.length - 1];
    body = (
      <>
        <div class="card">
          <div class="grid2">
            <div><div class="k">Total</div><div class="v">{m2(d.grand) || 0} m</div></div>
            <div><div class="k">Average a day worked</div><div class="v">{m2(d.average) || 0} m</div></div>
          </div>
        </div>
        <div class="card dcard">
          <div class="dhead">
            <b>Meters woven each day</b>
            {pick && <span class="muted">{shortDate(pick.date)}: <b class="dpick">{m2(pick.total) || 0} m</b></span>}
          </div>
          {d.rows.length ? (
            <DailyChart rows={d.rows} max={d.max} picked={pick && pick.date} onPick={setPicked} today={today} />
          ) : (
            <div class="empty">No days yet.</div>
          )}
        </div>
        <div class="card jcard">
          <table class="jgrid">
            <thead>
              <tr><th class="dcol">Date</th><th>Meters</th></tr>
            </thead>
            <tbody>
              {d.rows.map((r) => (
                <tr key={r.date} class={(r.date === today ? 'today' : '') + (pick && r.date === pick.date ? ' picked' : '')} onClick={() => setPicked(r.date)}>
                  <td class="dcol">{dayNo(r.date)}</td>
                  <td class="rtot">{m2(r.total)}</td>
                </tr>
              ))}
              <tr class="tot">
                <td class="dcol">Total</td>
                <td>{m2(d.grand)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </>
    );
  }

  return (
    <div class="shell" style="padding-bottom:24px">
      <div class="sb-shim" />
      <div class="top">
        <div class="apptitle">Job cards</div>
        <div class="top-sub"><span>Office · {workers.length} workers</span><ReadyLight /><span>Tashi Creation</span></div>
      </div>
      <div class="page">
        <div class="menubar">
          <Menu id="view" openId={openId} setOpenId={setOpenId} label={VIEWS[view]} ariaLabel="View">
            {Object.entries(VIEWS).map(([k, label]) => (
              <MenuItem key={k} checked={view === k} onSelect={() => setView(k)}>{label}</MenuItem>
            ))}
          </Menu>
          <span class="grow" />
          {view === 'home' ? (
            <>
              <button class="menu-btn" onClick={() => setKey(shiftOffice(mkey, -1))} aria-label="Previous month">‹</button>
              <span class="menu-btn ohmonth">{officeLabel(mkey)}</span>
              <button class="menu-btn" disabled={mkey >= today.slice(0, 7)} onClick={() => setKey(shiftOffice(mkey, 1))} aria-label="Next month">›</button>
            </>
          ) : (
            <>
              <button class="menu-btn" onClick={() => setKey(shiftOffice(key, -1))} aria-label={month ? 'Previous month' : 'Previous 15 days'}>‹</button>
              <Menu id="period" openId={openId} setOpenId={setOpenId} label={officeLabel(key, true)} align="right" ariaLabel="Period">
                <MenuItem checked={!month} onSelect={() => setKind(false)}>15 days</MenuItem>
                <MenuItem checked={month} onSelect={() => setKind(true)}>Whole month</MenuItem>
              </Menu>
              <button class="menu-btn" disabled={key >= nowKey} onClick={() => setKey(shiftOffice(key, 1))} aria-label={month ? 'Next month' : 'Next 15 days'}>›</button>
            </>
          )}
        </div>
        {view !== 'home' && !(view === 'workers' && worker) && (
          <button class="btn small alt ohback" onClick={() => setView('home')}>‹ Home</button>
        )}
        {loaded < workers.length && view !== 'workers' && (
          <div class="small muted" style="margin:0 0 8px">Opening the cards ({loaded} of {workers.length})…</div>
        )}
        {body}
        {view !== 'home' && !(view === 'workers' && !worker) && (
          <p class="small muted" style="margin:4px 2px 14px">Production only: incentive meters are not counted, and a box typed 18+6 counts as 24.</p>
        )}
        <button class="btn alt" onClick={onLock}>Lock: forget the master PIN on this phone</button>
      </div>
    </div>
  );
}

export function CardApp() {
  // In the office's web app the page opens on Office (the master PIN pad).
  const [mode, setMode] = useState(() => (keep.get(MASTER_KEY) || inDesk ? 'office' : 'worker'));
  const [pin, setPin] = useState(() => keep.get(PIN_KEY));
  const [ids, setIds] = useState(null);
  const [master, setMaster] = useState(() => keep.get(MASTER_KEY));
  const [officeId, setOfficeId] = useState(null);
  const [error, setError] = useState('');
  const office = useDoc(officeId ? S('cards', officeId) : null);
  const looms = useLooms(); // where the Google script is
  // fresh: the addresses came from asking just now. A saved address that is gone (the cards were made
  // safe, or moved again) is asked once more with the saved PIN; prev keeps it from asking twice.
  const [card, setCard] = useState({ ask: 0, fresh: false, prev: '' });
  const [desk, setDesk] = useState({ ask: 0, fresh: false, prev: '' });

  useEffect(() => {
    document.documentElement.dataset.unit = 'jacquard';
  }, []);

  const forgetPin = () => {
    keep.del(PIN_KEY);
    keep.del(IDS_KEY);
    setPin('');
    setCard({ ask: 0, fresh: false, prev: '' });
  };
  const forgetMaster = () => {
    keep.del(MASTER_KEY);
    keep.del(OFFICE_KEY);
    setMaster('');
    setDesk({ ask: 0, fresh: false, prev: '' });
  };
  const lock = () => {
    forgetMaster();
    setMode('worker');
  };

  useEffect(() => {
    setIds(null);
    if (!validPin(pin) || !looms.ready) return undefined;
    const saved = savedIds(IDS_KEY, pin);
    if (saved) {
      setIds(saved);
      return undefined;
    }
    let live = true;
    askIds(looms.drive, { pin }).then(
      (r) => {
        if (!live) return;
        const x = { pin, cardId: r.cardId, payId: r.payId, viewerId: r.viewerId };
        keep.set(IDS_KEY, JSON.stringify(x));
        setCard((c) => ({ ...c, fresh: true }));
        setIds(x);
      },
      (e) => {
        if (!live) return;
        setError(openError(e));
        forgetPin();
      }
    );
    return () => {
      live = false;
    };
  }, [pin, looms.ready, card.ask]);

  useEffect(() => {
    setOfficeId(null);
    if (!validMasterPin(master) || !looms.ready) return undefined;
    const saved = savedIds(OFFICE_KEY, master, true);
    if (saved) {
      setOfficeId(saved.officeId);
      return undefined;
    }
    let live = true;
    askIds(looms.drive, { master }).then(
      (r) => {
        if (!live) return;
        keep.set(OFFICE_KEY, JSON.stringify({ pin: master, officeId: r.officeId }));
        setDesk((d) => ({ ...d, fresh: true }));
        setOfficeId(r.officeId);
      },
      (e) => {
        if (!live) return;
        setError(openError(e, true));
        forgetMaster();
      }
    );
    return () => {
      live = false;
    };
  }, [master, looms.ready, desk.ask]);

  useEffect(() => {
    if (officeId && office.ready && !(office.data && office.data.office)) {
      if (!office.error && !desk.fresh && desk.prev !== officeId) {
        keep.del(OFFICE_KEY);
        setDesk((d) => ({ ask: d.ask + 1, fresh: false, prev: officeId }));
        return;
      }
      setError(office.error ? 'Could not open the list. Check the internet.' : 'Wrong master PIN. Try again.');
      forgetMaster();
    }
  }, [office]);

  if (mode === 'office') {
    if (!validMasterPin(master)) {
      return (
        <PinPad
          key="office"
          digits={6}
          title="Office"
          hint="Type the 6-digit master PIN"
          error={error}
          onDone={(p) => {
            setError('');
            keep.set(MASTER_KEY, p);
            setMaster(p);
          }}
          switchLabel="I'm a worker: use my PIN"
          onSwitch={() => {
            setError('');
            setMode('worker');
          }}
        />
      );
    }
    if (!office.ready || !(office.data && office.data.office)) return <div class="center muted" style="text-align:center">Opening the list…</div>;
    return <Office list={office.data} officeId={officeId} onLock={lock} />;
  }

  if (!validPin(pin)) {
    return (
      <PinPad
        key="worker"
        digits={4}
        title="Job card"
        hint="Type your 4-digit PIN"
        error={error}
        onDone={(p) => {
          setError('');
          keep.set(PIN_KEY, p);
          setPin(p);
        }}
        switchLabel="Office"
        onSwitch={() => {
          setError('');
          setMode('office');
        }}
      />
    );
  }
  if (!ids) return <div class="center muted" style="text-align:center">Opening your job card…</div>;
  return (
    <WorkerCard
      key={ids.cardId}
      ids={ids}
      viewer={ids.viewerId}
      onLeave={forgetPin}
      onMissing={(err, moved) => {
        if (!err && (moved || !card.fresh) && card.prev !== ids.cardId) {
          keep.del(IDS_KEY);
          setCard((c) => ({ ask: c.ask + 1, fresh: false, prev: ids.cardId }));
          return;
        }
        setError(err ? 'Could not open the job card. Check the internet.' : 'Wrong PIN. Try again.');
        forgetPin();
      }}
    />
  );
}
