import { beamLeft } from '../lib/forecast.js';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { beamStore, files, sal } from './store.js';
import {
  machineBeams, currentBeams, beamStatus, patternText, patternEnds, fmtInt, openReports, monthPassings, slotsText,
  checkPassing, beamRows, beamName, hasBeams, isPasrami, unpaidPasrami, pendingPasramiPays, pasramiSums, checkPasramiPay,
} from '../lib/beams.js';
import { sortByName } from '../lib/salary.js';
import { rupees, toPaise } from '../lib/ledger.js';
import { monthKey, shiftMonth, monthLabel, shortDate, timeIST, dateOfMs, dayShort } from '../lib/dates.js';
import { shrinkPhoto } from '../lib/photo.js';
import { waitAdd, waitAll, waitRemove, onWaitingChange } from '../lib/waiting.js';
import { fileErrorText } from '../lib/files.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { NOT_ALLOWED } from '../lib/access.js';
import { Sheet, Menu, MenuItem, MenuSep, PhotoViewer, run, errorText } from '../app/ui.jsx';
import { inDesk } from '../app/desk.js';
import { useNarrow } from '../app/narrow.js';
import { sortRows, nextSort } from '../lib/tableSort.js';

// The Beams tab (Production and Salary apps): each machine's beams and where they stand, Beam
// finished reports to check, passings with their beam card photos, and each month's list.

const BEAM_PATH = (id) => ['salary', 'jacquard', 'beams', id];
const PASSER_KEY = 'beam-passer';
const LATER_KEY = 'beam-reports-later';
export const PUSH_KEY = 'beam-push-token';

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}
function keep(key, v) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch (e) {
    // private browsing: just not remembered
  }
}

// ---- Photos waiting on this phone, sent to Google Drive when it can ----

let flushing = null;
export function flushPhotos(ctx) {
  if (flushing) return flushing;
  flushing = (async () => {
    const list = (await waitAll()).filter((x) => x.kind === 'beam');
    let sent = 0;
    let error = null;
    for (const it of list) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        error = { code: 'offline' };
        break;
      }
      try {
        await beamStore.photoSending(it.beamId, ctx.access.email);
        const r = await files.put(ctx.drive, { kind: 'beam', path: BEAM_PATH(it.beamId), folders: it.folders, name: it.name, mime: it.mime, blob: it.blob });
        await beamStore.photoKept(it.beamId, r, ctx.access.email);
        if (it.oldId) files.bin(ctx.drive, { kind: 'beam', path: BEAM_PATH(it.beamId), id: it.oldId }).catch(() => {});
        await waitRemove(it.key);
        sent += 1;
      } catch (e) {
        const code = String((e && (e.code || e.message)) || '');
        // The passing was deleted, or this login may not change it: the photo can never go.
        if (code === 'not-found' || code.includes('permission')) await waitRemove(it.key);
        error = e;
        if (['no-drive', 'offline', 'login-expired', 'script-missing', 'script-not-web-app'].includes(code)) break;
      }
    }
    return { sent, error };
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

function useWaiting() {
  const [ids, setIds] = useState([]);
  useEffect(() => {
    let alive = true;
    const read = () => waitAll().then((l) => alive && setIds(l.filter((x) => x.kind === 'beam').map((x) => x.beamId)));
    read();
    const off = onWaitingChange(read);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return ids;
}

const photoName = (machine, date, slot, beamNo) => date + ' ' + machine.name + ' ' + beamName(slot) + (beamNo ? ' No ' + beamNo : '') + '.jpg';

async function queuePhoto({ beamId, machineName, date, slot, beamNo, blob, oldId }) {
  await waitAdd({
    key: 'beam:' + beamId,
    kind: 'beam',
    beamId,
    folders: ['Beam cards', machineName],
    name: photoName({ name: machineName }, date, slot, beamNo),
    mime: 'image/jpeg',
    blob,
    oldId: oldId || '',
    at: Date.now(),
  });
}

function afterSave(ctx, done, okText) {
  done
    .then(() => flushPhotos(ctx))
    .then((r) => ctx.toast(r && r.error ? okText + ' ' + ctx.t('The photo waits on this phone:') + ' ' + fileErrorText(r.error) : okText))
    .catch((e) => ctx.toast(errorText(e)));
}

// ---- Beam reports from the job cards: Beam finished, and Beam passed (with a photo) ----

const REPORT_PATH = (id) => ['salary', 'jacquard', 'beamReports', id];

// The photo a worker sent with Beam passed (the beam cart at its loom).
function useReportPhoto(ctx, r) {
  const [url, setUrl] = useState('');
  const id = r && r.photo && r.photo.id;
  useEffect(() => {
    if (!id || !(ctx.drive || files.trial)) return undefined;
    let alive = true;
    let made = '';
    files
      .open(ctx.drive, { kind: 'report', path: REPORT_PATH(r.id), id })
      .then((f) => {
        made = URL.createObjectURL(f.blob);
        if (alive) setUrl(made);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id, ctx.drive]);
  return url;
}

function ReportCard({ ctx, r, onPass }) {
  const { data, toast, name, t } = ctx;
  const pass = r.kind === 'pass';
  const photo = useReportPhoto(ctx, pass ? r : null);
  const [view, setView] = useState(false);
  function yes() {
    const cur = currentBeams(data.beams, r.machineId);
    const list = (r.slots || []).map((s) => cur[s]).filter((b) => b && !(b.finished && b.finished.date));
    const date = r.at ? dateOfMs(r.at) : ctx.today;
    run(beamStore.finishBeams(list, { date, report: r, by: name }), toast, t(list.length ? 'Marked beran.' : 'Checked. No running beam was saved for that loom.'));
  }
  const sent = t('Sent by {name}', { name: r.worker }) + (r.at ? ' · ' + shortDate(dateOfMs(r.at)) + ', ' + timeIST(r.at) : '');
  if (pass) {
    return (
      <div class="report">
        {photo ? (
          <button class="linkbtn" style="padding:0" onClick={() => setView(true)} aria-label="Open the photo"><img class="rphoto" src={photo} alt="Beam cart" /></button>
        ) : (
          <div class="rphoto" style="display:flex;align-items:center;justify-content:center;font-size:26px">{r.photo ? '⏳' : '🚫'}</div>
        )}
        <div class="grow">
          <b>🛞 {r.machineName} · {t('Beam pessing')}</b>
          <div class="small muted">{sent}{r.photo ? '' : ' · ' + t('no photo came')}</div>
          <div class="row" style="gap:6px;margin-top:6px">
            <button class="btn small" onClick={() => onPass(r)}>{t('Yes: type beam no. and meters')}</button>
            <button class="btn small alt" onClick={() => run(beamStore.rejectReport(r, name), toast, t('Kept as no pessing.'))}>{t('Not right')}</button>
          </div>
        </div>
        {view && photo && <PhotoViewer src={photo} onClose={() => setView(false)} />}
      </div>
    );
  }
  return (
    <div class="report">
      <div class="grow">
        <b>🧵 {r.machineName} · {t('{beams} beran', { beams: slotsText(r.slots) })}</b>
        <div class="small muted">{sent}</div>
      </div>
      <div class="row" style="gap:6px">
        <button class="btn small" onClick={yes}>{t('Yes, beran')}</button>
        <button class="btn small alt" onClick={() => run(beamStore.rejectReport(r, name), toast, t('Kept as not beran.'))}>{t('Not yet')}</button>
      </div>
    </div>
  );
}

// Pops up over any tab when a worker sends a beam report (for logins that check them).
export function ReportPopup({ ctx }) {
  const [later, setLater] = useState(() => load(LATER_KEY, []));
  const [passing, setPassing] = useState(null);
  if (!ctx.can('sal_beam', 'edit')) return null;
  if (passing) return <PassingForm ctx={ctx} machineId={passing.machineId} report={passing} onClose={() => setPassing(null)} />;
  const show = openReports(ctx.data.beamReports).filter((r) => !later.includes(r.id));
  if (!show.length) return null;
  const close = () => {
    const next = later.concat(show.map((r) => r.id)).slice(-200);
    keep(LATER_KEY, next);
    setLater(next);
  };
  return (
    <Sheet title={ctx.t('Beam reports to check')} onClose={close}>
      <p class="small muted" style="margin-top:-6px">{ctx.t('Check the loom, then tap. Only Yes saves it.')}</p>
      {show.map((r) => <ReportCard key={r.id} ctx={ctx} r={r} onPass={setPassing} />)}
      <button class="btn alt" style="margin-top:8px" onClick={close}>{ctx.t('Later (they stay on the Beams tab)')}</button>
    </Sheet>
  );
}

// ---- A new passing ----

// report: a worker's Beam passed report being checked. Its loom, day and worker are filled in, and
// its photo is kept on the passing (no beam card photo needed).
export function PassingForm({ ctx, machineId, report, onClose, inline }) {
  // In the web app the form sits on the page (inline) and only a checked report shows a ×.
  const sheetClose = inline && !report ? null : onClose;
  const { data, today, toast, name, t } = ctx;
  const machines = sortByName(data.machineList.filter((m) => m.active !== false && hasBeams(m)));
  const passers = sortByName(data.workerList.filter((w) => w.kind === 'beam' && w.active !== false));
  // No loom is picked for you: the machine first, then which beam (unless one is waiting for pessing).
  const [mid, setMid] = useState(machineId || (report && report.machineId) || '');
  const [date, setDate] = useState(report && report.at ? dateOfMs(report.at) : today);
  const fromReport = report ? passers.find((p) => String(p.name || '').trim().toLowerCase() === String(report.worker || '').trim().toLowerCase()) : null;
  const reportPhoto = useReportPhoto(ctx, report && report.photo ? report : null);
  const [passerId, setPasserId] = useState(() => {
    if (fromReport) return fromReport.id;
    const last = load(PASSER_KEY, '');
    return passers.some((p) => p.id === last) ? last : passers.length === 1 ? passers[0].id : '';
  });
  const machine = data.machines[mid] || null;
  const slots = machineBeams(machine, data.beamQualities);
  // Beams marked beran (the office said Yes to the worker's Beam beran) and not yet given pessing:
  // only those show, ticked. With none, the person picks which beam had pessing.
  const cur = mid ? currentBeams(data.beams, mid) : {};
  const waitingSlots = slots.filter((s) => { const b = cur[s.slot]; return b && b.finished && b.finished.date; }).map((s) => s.slot);
  const fresh = () => {
    const o = {};
    for (const s of slots) o[s.slot] = { on: waitingSlots.includes(s.slot), beamNo: '', meters: '', colour: '', blob: null, url: '' };
    return o;
  };
  const [items, setItems] = useState(fresh);
  const [showAll, setShowAll] = useState(false);
  const chooser = !waitingSlots.length || showAll;
  const [busy, setBusy] = useState(false);
  // Beam pessing (joined to the old beam) or Beam pasrami (no beam on the loom to join to: rare,
  // paid a lump sum, with a remark).
  // Only the Salary app, with the pay tick, can record a pasrami (not Production, not the job card).
  const pasramiOk = !ctx.production && ctx.can('sal_pay', 'add');
  const [how, setHow] = useState('pessing');
  useEffect(() => {
    setItems(fresh());
    setShowAll(false);
  }, [mid, waitingSlots.join(',')]);
  const set = (slot, patch) => setItems((x) => ({ ...x, [slot]: { ...x[slot], ...patch } }));

  async function pick(slot, file) {
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      set(slot, { blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      toast(errorText(e));
    }
  }

  async function save() {
    const list = slots.map((s) => ({ slot: s.slot, quality: s.quality ? { id: s.qualityId, ...s.quality } : null, ...(items[s.slot] || {}) }));
    const chk = checkPassing({ machine, date, today, items: list });
    if (chk.error) return toast(t(chk.say || chk.error, chk.vars));
    if (passers.length && !passerId) return toast(t('Choose who did the pessing.'));
    setBusy(true);
    try {
      const ticked = list.filter((i) => i.on);
      const { ids, done } = beamStore.savePassing({ machine, date, passer: data.workers[passerId] || null, items: ticked, email: ctx.access.email, by: name, report, beranReports: data.beamReports });
      for (const { slot, id } of ids) {
        const it = items[slot];
        if (it.blob) await queuePhoto({ beamId: id, machineName: machine.name, date, slot, beamNo: it.beamNo, blob: it.blob });
      }
      if (passerId && !report) keep(PASSER_KEY, passerId);
      onClose();
      afterSave(ctx, done, t('Pessing saved: {loom}, {beams}.', { loom: machine.name, beams: slotsText(ticked.map((i) => i.slot)) }));
    } catch (e) {
      setBusy(false);
      toast(errorText(e));
    }
  }

  if (!machines.length) {
    return (
      <Sheet title={t('New pessing')} onClose={sheetClose} inline={inline}>
        <p>{t("No machine has its beams set yet. Set each machine's beams in the Salary app › More › Machines.")}</p>
      </Sheet>
    );
  }

  return (
    <Sheet title={report ? '🛞 ' + t('Beam pessing') + ' · ' + report.machineName : pasramiOk ? 'New pessing or pasrami' : t('New pessing')} onClose={sheetClose} inline={inline}>
      {report && (
        <>
          {reportPhoto ? <CardPic src={reportPhoto} alt="Beam cart" /> : report.photo ? <div class="cardpic wait">⏳</div> : null}
          <p class="small" style="margin:6px 0 10px">{t('Sent by {name}', { name: report.worker })}. {t('Check the photo, untick a beam that had no pessing, then type the beam no. and meters.')}</p>
        </>
      )}
      {pasramiOk && (
        <>
          <div class="seg jc" style="margin-bottom:10px">
            <button class={how === 'pessing' ? 'on' : ''} onClick={() => setHow('pessing')}>Beam pessing</button>
            <button class={how === 'pasrami' ? 'on' : ''} onClick={() => setHow('pasrami')}>Beam pasrami</button>
          </div>
          <p class="small muted" style="margin:-4px 0 10px">{how === 'pasrami'
            ? 'Pasrami: no beam on the loom to join to (or the old one was taken off). Paid now and then, with the bill you type, in ₹ Pasrami payments.'
            : 'Pessing: the new beam is joined to the beam already on the loom.'}</p>
        </>
      )}
      {how === 'pasrami' ? <PasramiFields ctx={ctx} passers={passers} onDone={onClose} /> : <>
      <div class="grid2">
        <label class="f">{t('Machine')}
          <select value={mid} onChange={(e) => setMid(e.target.value)}>
            <option value="">{t('Choose machine')}</option>
            {machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <label class="f">{t('Date')}
          <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {passers.length > 0 ? (
        <label class="f">{t('Passed by')}
          <select value={passerId} onChange={(e) => setPasserId(e.target.value)}>
            <option value="">{t('Choose')}</option>
            {passers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </label>
      ) : (
        <p class="small muted">{t('No pessing worker yet: add him in the Salary app › More › Workers as "Per beam (pessing)".')}</p>
      )}
      {!mid && <p class="small muted">{t('Choose the machine first.')}</p>}
      {mid && !slots.length && <p class="small muted">{t('This machine has no beams set.')}</p>}
      {mid && waitingSlots.length > 0 && !showAll && (
        <p class="small" style="margin:6px 0">🧵 {t('Beam beran on this machine: {beams}. Type its beam no. and meters.', { beams: slotsText(waitingSlots) })}</p>
      )}
      {mid && chooser && slots.length > 0 && (
        <>
          <div class="k" style="margin:8px 0 4px">{t('Which beam had pessing?')}</div>
          <div class="machinegrid beamgrid" style="margin-bottom:8px">
            {slots.map((s) => {
              const it = items[s.slot] || {};
              return (
                <button key={s.slot} class={it.on ? 'on' : ''} onClick={() => set(s.slot, { on: !it.on })}>
                  {s.name}{waitingSlots.includes(s.slot) ? ' 🧵' : ''}
                </button>
              );
            })}
          </div>
        </>
      )}
      {slots.filter((s) => (items[s.slot] || {}).on).map((s) => {
        const it = items[s.slot] || {};
        const q = s.quality;
        return (
          <div class="card beamform" key={s.slot}>
            <div class="row" style="gap:10px">
              <span class="grow"><b>{s.name}</b> · {q ? q.name + ' · ' + t('{n} ends', { n: fmtInt(patternEnds(q.pattern)) }) : t('no beam quality')}</span>
              {chooser && <button class="linkbtn" onClick={() => set(s.slot, { on: false })} aria-label={'Remove ' + s.name}>✕</button>}
            </div>
            {q && <div class="small muted" style="margin:4px 0 8px">{patternText(q.pattern)}</div>}
            {it.on && q && (
              <>
                <div class="grid2">
                  <label class="f">{t('Beam no.')}
                    <input value={it.beamNo} onInput={(e) => set(s.slot, { beamNo: e.target.value })} />
                  </label>
                  <label class="f">{t('Meters')}
                    <input type="number" inputMode="decimal" min="0" value={it.meters} onInput={(e) => set(s.slot, { meters: e.target.value })} />
                  </label>
                </div>
                {(q.colours || []).length > 0 && (
                  <div class="chips">
                    {q.colours.map((c) => (
                      <button key={c} class={it.colour === c ? 'on' : ''} onClick={() => set(s.slot, { colour: c })}>{c}</button>
                    ))}
                  </div>
                )}
                {!(report && report.photo) && <div class="photo-row">
                  {it.url && <img class="thumb" src={it.url} alt={s.name + ' card'} />}
                  <label class="btn alt small" style="flex:1;text-align:center">
                    📷 {t(it.blob ? 'Take again' : 'Photo of the beam card')}
                    <input type="file" accept="image/*" capture="environment" style="display:none" onChange={(e) => pick(s.slot, e.target.files && e.target.files[0])} />
                  </label>
                </div>}
              </>
            )}
          </div>
        );
      })}
      {mid && !chooser && slots.length > waitingSlots.length && (
        <button class="linkbtn" style="margin:2px 0 10px" onClick={() => setShowAll(true)}>＋ {t('Pessing on another beam of this machine too')}</button>
      )}
      {mid && <button class="btn" disabled={busy || !slots.some((s) => (items[s.slot] || {}).on)} onClick={save}>{t('Save pessing')}</button>}
      </>}
    </Sheet>
  );
}

// ---- Beam pasrami: one beam quality put on the looms that use it (no beam to join to) ----

// Pick the beam quality, tick its looms, then the date, who did it, a remark and the beam card
// photo. Not paid monthly: the bill is typed later in ₹ Pasrami payments.
function PasramiFields({ ctx, passers, onDone }) {
  const { data, today, toast, name } = ctx;
  const qualities = sortByName((data.beamQualityList || []).filter((q) => q.active !== false));
  const looms = sortByName(data.machineList.filter((m) => m.active !== false));
  const [qid, setQid] = useState('');
  const [ticks, setTicks] = useState({});
  // Each ticked machine's beam no. and meters (from its beam card), both optional.
  const [nos, setNos] = useState({});
  const [mts, setMts] = useState({});
  const [date, setDate] = useState(today);
  const [passerId, setPasserId] = useState('');
  const [remark, setRemark] = useState('');
  const [photo, setPhoto] = useState({ blob: null, url: '' });
  const [busy, setBusy] = useState(false);
  const quality = qid ? data.beamQualities[qid] : null;
  // Each loom (and which of its beams) that uses this quality.
  const rows = [];
  for (const m of looms) {
    ((m && m.beams) || []).forEach((x, i) => {
      if (x && x === qid) rows.push({ key: m.id + ':' + (i + 1), machine: m, slot: i + 1 });
    });
  }
  const ticked = rows.filter((r) => ticks[r.key]);
  const all = rows.length > 0 && ticked.length === rows.length;

  async function pick(file) {
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      toast(errorText(e));
    }
  }

  async function save() {
    if (!quality) return toast('Choose the beam quality.');
    if (!ticked.length) return toast('Tick the machines that got this beam.');
    if (!date || date > today) return toast('Choose a date that is not in the future.');
    setBusy(true);
    try {
      const { ids, done } = beamStore.savePasrami({
        quality: { id: qid, ...quality },
        machines: ticked.map((r) => ({ machine: r.machine, slot: r.slot, beamNo: nos[r.key] || '', meters: Number(mts[r.key]) || 0 })),
        date,
        passer: data.workers[passerId] || null,
        remark,
        email: ctx.access.email,
        by: name,
      });
      if (photo.blob) {
        for (const { machineId, id } of ids) {
          const r = ticked.find((x) => x.machine.id === machineId);
          await queuePhoto({ beamId: id, machineName: r.machine.name, date, slot: r.slot, beamNo: 'pasrami', blob: photo.blob });
        }
      }
      onDone();
      afterSave(ctx, done, 'Pasrami saved: ' + ticked.map((r) => r.machine.name).join(', ') + '.');
    } catch (e) {
      setBusy(false);
      toast(errorText(e));
    }
  }

  return (
    <>
      <label class="f">Beam quality
        <select value={qid} onChange={(e) => { setQid(e.target.value); setTicks({}); setNos({}); setMts({}); }}>
          <option value="">Choose</option>
          {qualities.map((q) => <option key={q.id} value={q.id}>{q.name}{q.type ? ' · ' + (q.type === 'gada' ? 'Gada' : 'Pattern') : ''}</option>)}
        </select>
      </label>
      {quality && (
        <div class="card">
          <div class="row" style="justify-content:space-between;align-items:center">
            <b>Machines with this beam</b>
            {rows.length > 1 && <button class="linkbtn" onClick={() => setTicks(all ? {} : Object.fromEntries(rows.map((r) => [r.key, true])))}>{all ? 'Untick all' : 'Tick all'}</button>}
          </div>
          {!rows.length && <p class="small muted">No machine has this beam quality. Set it in More › Beam qualities.</p>}
          <div class="qmachines">
            {rows.map((r) => (
              <label class="qm" key={r.key}>
                <input type="checkbox" checked={!!ticks[r.key]} onChange={(e) => setTicks({ ...ticks, [r.key]: e.target.checked })} />
                <span>{r.machine.name}{rows.some((x) => x.machine.id === r.machine.id && x.slot !== r.slot) ? ' · ' + beamName(r.slot) : ''}</span>
              </label>
            ))}
          </div>
          {ticked.length > 0 && (
            <div class="pasbeams">
              <p class="small muted" style="margin:8px 0 4px">Beam no. and meters from each beam card (can be added later with Change details).</p>
              {ticked.map((r) => (
                <div class="pasbeam" key={r.key}>
                  <b>{r.machine.name}{rows.some((x) => x.machine.id === r.machine.id && x.slot !== r.slot) ? ' · ' + beamName(r.slot) : ''}</b>
                  <input placeholder="Beam no." value={nos[r.key] || ''} maxLength={30} onInput={(e) => setNos({ ...nos, [r.key]: e.target.value })} />
                  <input placeholder="Meters" type="number" inputMode="decimal" value={mts[r.key] || ''} onInput={(e) => setMts({ ...mts, [r.key]: e.target.value })} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div class="grid2">
        <label class="f">Date of pasrami
          <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
        </label>
        <label class="f">Done by (if any)
          <select value={passerId} onChange={(e) => setPasserId(e.target.value)}>
            <option value="">Nobody chosen</option>
            {passers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </label>
      </div>
      <label class="f">Remark
        <input value={remark} maxLength={200} placeholder="e.g. loom was empty after repair" onInput={(e) => setRemark(e.target.value)} />
      </label>
      <div class="photo-row">
        {photo.url && <img class="thumb" src={photo.url} alt="Beam card" />}
        <label class="btn alt small" style="flex:1;text-align:center">
          📷 {photo.blob ? 'Take again' : 'Photo of the beam card'}
          <input type="file" accept="image/*" capture="environment" style="display:none" onChange={(e) => pick(e.target.files && e.target.files[0])} />
        </label>
      </div>
      <button class="btn" disabled={busy} onClick={save}>Save pasrami{ticked.length ? ' (' + ticked.length + ' machine' + (ticked.length === 1 ? '' : 's') + ')' : ''}</button>
    </>
  );
}

// ---- Beam pasrami payments: occasional, mostly cash, the bill typed by hand ----

const inr = (n) => rupees(toPaise(n));

function PasramiPaySheet({ ctx, onClose }) {
  const { data, today, toast, name } = ctx;
  const pays = data.pasramiPays || [];
  const unpaid = unpaidPasrami(data.beams, pays);
  const pendings = pendingPasramiPays(pays);
  const [ticks, setTicks] = useState({});
  const [settle, setSettle] = useState({});
  const [bill, setBill] = useState('');
  const [paid, setPaid] = useState('');
  const [discount, setDiscount] = useState('');
  const [remark, setRemark] = useState('');
  const [date, setDate] = useState(today);
  const [mode, setMode] = useState('cash');
  const [busy, setBusy] = useState(false);
  const [armed, setArmed] = useState('');
  const beams = unpaid.filter((b) => ticks[b.id]);
  const settles = pendings.filter((p) => settle[p.id]);
  const earlier = settles.reduce((n, p) => n + (Number(p.pending) || 0), 0);
  const sums = pasramiSums({ bill, earlier, paid, discount });
  const mayPay = ctx.can('sal_pay', 'add') && (mode !== 'cash' || ctx.can('cash_jacquard', 'add'));
  const mayDelete = (p) => ctx.can('sal_pay', 'delete') && (!p.cashEntryId || ctx.can('cash_jacquard', 'delete'));
  const settledBy = {};
  for (const p of pays) for (const id of p.settles || []) settledBy[id] = p;
  const history = pays.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.at || 0) - (a.at || 0)));
  const allTicked = unpaid.length > 0 && beams.length === unpaid.length;

  function save() {
    if (!mayPay) return toast(mode === 'cash' && ctx.can('sal_pay', 'add') ? "A cash payment also goes in the cashbook, and this login can't add there." : NOT_ALLOWED.add);
    const err = checkPasramiPay({ beamIds: beams.map((b) => b.id), settles: settles.map((p) => p.id), bill: bill || 0, paid: paid || 0, discount: discount || 0, earlier, date, today });
    if (err) return toast(err);
    setBusy(true);
    sal
      .savePasramiPay({ date, beams, settles: settles.map((p) => p.id), bill: Number(bill) || 0, paid: sums.paid, discount: sums.discount, pending: sums.pending, mode, remark, email: ctx.access.email }, name)
      .then(() => {
        toast('Pasrami payment saved' + (mode === 'cash' && sums.paid > 0 ? ' (and in the cashbook)' : '') + '.');
        setTicks({});
        setSettle({});
        setBill('');
        setPaid('');
        setDiscount('');
        setRemark('');
        setBusy(false);
      })
      .catch((e) => {
        setBusy(false);
        toast(errorText(e));
      });
  }

  function remove(p) {
    if (settledBy[p.id]) return toast('A later payment cleared its pending. Delete that one first.');
    if (!mayDelete(p)) return toast(NOT_ALLOWED.delete);
    if (armed !== p.id) return setArmed(p.id);
    setArmed('');
    run(sal.deletePasramiPay(p, name), toast, 'Payment deleted.');
  }

  return (
    <Sheet title="₹ Beam pasrami payments" onClose={onClose}>
      {data.pasramiRefused && <div class="warn">Firebase refused the pasrami payments: the new safety rules are not in yet. Open the P&L app › Setup and tap Update safety rules.</div>}
      <div class="card">
        <div class="row" style="justify-content:space-between;align-items:center">
          <b>1. Machines to pay for</b>
          {unpaid.length > 1 && <button class="linkbtn" onClick={() => setTicks(allTicked ? {} : Object.fromEntries(unpaid.map((b) => [b.id, true])))}>{allTicked ? 'Untick all' : 'Tick all'}</button>}
        </div>
        {!unpaid.length && <p class="small muted">Every pasrami is paid. Save a new one with ＋ New pessing › Beam pasrami.</p>}
        {unpaid.map((b) => (
          <label class="row pasrow" key={b.id}>
            <input type="checkbox" checked={!!ticks[b.id]} onChange={(e) => setTicks({ ...ticks, [b.id]: e.target.checked })} />
            <span class="grow"><b>{b.machineName}</b> · {b.qualityName}{b.beamNo ? ' · No. ' + b.beamNo : ''}{b.meters > 0 ? ' · ' + fmtInt(b.meters) + ' m' : ''}<span class="small muted"> · {shortDate(b.date)}{b.remark ? ' · ' + b.remark : ''}</span></span>
          </label>
        ))}
        {pendings.length > 0 && (
          <>
            <div style="margin-top:10px"><b>Earlier pending</b></div>
            {pendings.map((p) => (
              <label class="row pasrow" key={p.id}>
                <input type="checkbox" checked={!!settle[p.id]} onChange={(e) => setSettle({ ...settle, [p.id]: e.target.checked })} />
                <span class="grow"><b>{inr(p.pending)}</b> pending · {(p.machines || []).join(', ') || 'earlier pending'}<span class="small muted"> · {shortDate(p.date)}</span></span>
              </label>
            ))}
          </>
        )}
      </div>

      <div class="card">
        <b>2. Bill and payment</b>
        <div class="grid2" style="margin-top:6px">
          <label class="f">Total bill for these machines (₹)
            <input type="number" inputMode="decimal" min="0" value={bill} onInput={(e) => setBill(e.target.value)} />
          </label>
          <label class="f">Amount paid (₹)
            <input type="number" inputMode="decimal" min="0" value={paid} onInput={(e) => setPaid(e.target.value)} />
          </label>
          <label class="f">Discount (₹)
            <input type="number" inputMode="decimal" min="0" value={discount} onInput={(e) => setDiscount(e.target.value)} />
          </label>
          <label class="f">Payment date
            <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <div class="paysum">
          {earlier > 0 && <div class="pl"><span>Bill</span><b>{inr(bill || 0)}</b></div>}
          {earlier > 0 && <div class="pl"><span>Earlier pending</span><b>{inr(earlier)}</b></div>}
          <div class="pl"><span>Total</span><b>{inr(sums.due)}</b></div>
          <div class="pl"><span>Paid</span><b>{inr(sums.paid)}</b></div>
          {sums.discount > 0 && <div class="pl"><span>Discount</span><b>{inr(sums.discount)}</b></div>}
          <div class={'pl big' + (sums.pending < 0 ? ' out' : '')}><span>Pending</span><b>{inr(sums.pending)}</b></div>
        </div>
        <label class="f">Remark
          <input value={remark} maxLength={200} placeholder="e.g. paid to Ramesh" onInput={(e) => setRemark(e.target.value)} />
        </label>
        <div class="seg jc" style="margin:8px 0">
          <button class={mode === 'cash' ? 'on' : ''} onClick={() => setMode('cash')}>Cash</button>
          <button class={mode === 'bank' ? 'on' : ''} onClick={() => setMode('bank')}>Bank / UPI</button>
        </div>
        <p class="small muted" style="margin-top:-2px">{mode === 'cash' ? 'Cash also goes into the jacquard cashbook.' : 'Bank is not added to the cashbook.'}</p>
        <button class="btn" disabled={busy} onClick={save}>Save payment</button>
      </div>

      <h3 class="h3" style="margin-top:14px">Payments</h3>
      {!history.length && <div class="card empty">No pasrami payment yet.</div>}
      {history.map((p) => (
        <div class="card small" key={p.id}>
          <div class="row" style="justify-content:space-between"><b>{shortDate(p.date)} · {(p.machines || []).join(', ') || 'Earlier pending'}</b><span>{p.mode === 'bank' ? 'Bank' : 'Cash'}</span></div>
          <div>Bill {inr(p.bill)} · Paid {inr(p.paid)}{p.discount ? ' · Discount ' + inr(p.discount) : ''} · Pending {inr(p.pending)}{settledBy[p.id] ? ' (cleared ' + shortDate(settledBy[p.id].date) + ')' : ''}</div>
          {p.remark && <div class="muted">{p.remark}</div>}
          <div class="muted">By {p.by}</div>
          {mayDelete(p) && <button class="linkbtn danger" onClick={() => remove(p)}>{armed === p.id ? 'Tap again to delete' : 'Delete'}</button>}
        </div>
      ))}
    </Sheet>
  );
}

// ---- The supervisor marks beams finished ----

function FinishForm({ ctx, machine, onClose }) {
  const { data, today, toast, name, t } = ctx;
  const cur = currentBeams(data.beams, machine.id);
  const running = Object.values(cur).filter((b) => !(b.finished && b.finished.date)).sort((a, b) => a.slot - b.slot);
  const [on, setOn] = useState(() => Object.fromEntries(running.map((b) => [b.id, true])));
  const [date, setDate] = useState(today);
  function save() {
    const list = running.filter((b) => on[b.id]);
    if (!list.length) return toast(t('Tick the beam that is beran.'));
    if (!date || date > today) return toast(t('Choose a date that is not in the future.'));
    run(beamStore.finishBeams(list, { date, by: name }), toast, t('Marked beran.'));
    onClose();
  }
  return (
    <Sheet title={t('Beam beran') + ' · ' + machine.name} onClose={onClose}>
      {!running.length && <p>{t('No running beam saved on this machine.')}</p>}
      {running.map((b) => (
        <label class="row" style="gap:10px;margin-bottom:10px" key={b.id}>
          <input type="checkbox" checked={!!on[b.id]} onChange={(e) => setOn({ ...on, [b.id]: e.target.checked })} />
          <span>{beamName(b.slot)} · {isPasrami(b) ? b.qualityName + (b.beamNo ? ' · ' + t('No.') + ' ' + b.beamNo : '') + ' · pasrami' : t('No.') + ' ' + b.beamNo + ' · ' + t('pessing')} {shortDate(b.date)}</span>
        </label>
      ))}
      {running.length > 0 && (
        <>
          <label class="f">{t('Beran on')}
            <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
          </label>
          <button class="btn" onClick={save}>{t('Mark beran')}</button>
        </>
      )}
    </Sheet>
  );
}

// ---- One beam passed: details, photo, change, finished, delete ----

function BeamDetail({ ctx, beamId, waiting, onClose, onPass, onFinish }) {
  const { data, today, toast, name, t } = ctx;
  const beam = data.beams.find((b) => b.id === beamId);
  const canEdit = ctx.can('sal_beam', 'edit');
  const mine = beam && beam.email === ctx.access.email && ctx.can('sal_beam', 'add');
  const passers = sortByName(data.workerList.filter((w) => w.kind === 'beam' && (w.active !== false || (beam && w.id === beam.passerId))));
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [armed, setArmed] = useState('');
  const [view, setView] = useState('');
  const [opening, setOpening] = useState(false);
  useEffect(() => () => view && URL.revokeObjectURL(view), [view]);
  if (!beam) return null;
  const paidBy = isPasrami(beam) ? (data.pasramiPays || []).find((p) => (p.beamIds || []).includes(beam.id)) || null : null;
  const st = beamStatus(beam, data.days, today);
  const q = data.beamQualities[beam.qualityId];
  const colours = (q && q.colours) || (beam.colour ? [beam.colour] : []);
  const photo = beam.photo || {};
  const isWaiting = waiting.includes(beam.id);
  // The beam now on its loom and slot: what is left on it, and the loom's next pessing or beran.
  const current = (currentBeams(data.beams, beam.machineId)[beam.slot] || {}).id === beam.id;
  const left = current && st.state === 'running' ? beamLeft({ beam, days: data.days, today }) : null;
  const machine = data.machineList.find((m) => m.id === beam.machineId) || null;

  async function openPhoto() {
    setOpening(true);
    try {
      const f = await files.open(ctx.drive, { kind: 'beam', path: BEAM_PATH(beam.id), id: photo.id, size: photo.size });
      setView(URL.createObjectURL(f.blob));
    } catch (e) {
      toast(fileErrorText(e));
    }
    setOpening(false);
  }
  async function newPhoto(file) {
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      await queuePhoto({ beamId: beam.id, machineName: beam.machineName, date: beam.date, slot: beam.slot, beamNo: beam.beamNo, blob, oldId: photo.state === 'kept' && !photo.report ? photo.id : '' });
      afterSave(ctx, Promise.resolve(), t('Photo saved.'));
    } catch (e) {
      toast(errorText(e));
    }
  }
  function startEdit() {
    setForm({ beamNo: beam.beamNo || '', meters: String(beam.meters || ''), colour: beam.colour || '', date: beam.date, passerId: beam.passerId || '', how: isPasrami(beam) ? 'pasrami' : 'pessing', remark: beam.remark || '' });
    setEditing(true);
    // The beam card stays in view while the beam no. and meters are typed.
    if (photo.state === 'kept' && !view && !opening) openPhoto();
  }
  function saveEdit() {
    const pas = form.how === 'pasrami';
    if (!pas && !String(form.beamNo).trim()) return toast(t('Type the beam no.'));
    if (!pas && !(Number(form.meters) > 0)) return toast(t('Type the meters.'));
    if (!form.date || form.date > today) return toast(t('Choose a date that is not in the future.'));
    const p = data.workers[form.passerId];
    run(
      beamStore.editBeam(beam, { beamNo: String(form.beamNo).trim(), meters: Number(form.meters) || 0, colour: form.colour, date: form.date, passerId: form.passerId, passerName: p ? p.name : '', ...(!ctx.production && ctx.can('sal_pay', 'edit') ? { how: form.how, remark: form.how === 'pasrami' ? String(form.remark).trim().slice(0, 200) : '' } : {}) }, name),
      toast,
      t('Saved.')
    );
    setEditing(false);
  }
  function remove() {
    if (!ctx.can('sal_beam', 'delete')) return toast(t(NOT_ALLOWED.delete));
    if (paidBy) return toast('This pasrami is in a payment. Delete that payment first (₹ Pasrami payments).');
    if (armed !== 'del') return setArmed('del');
    const id = photo.state === 'kept' ? photo.id : '';
    beamStore
      .deleteBeam(beam, name)
      .then(() => {
        toast(t(isPasrami(beam) ? 'Pasrami deleted.' : 'Pessing deleted.'));
        if (id) files.bin(ctx.drive, { kind: 'beam', path: BEAM_PATH(beam.id), id }).catch(() => {});
      })
      .catch((e) => toast(errorText(e)));
    waitRemove('beam:' + beam.id).catch(() => {});
    onClose();
  }

  return (
    <Sheet title={beam.machineName + ' · ' + beamName(beam.slot)} onClose={onClose}>
      {!editing && <div class="card">
        <div class="pl"><span>{t('Beam quality')}</span><b>{beam.qualityName} · {t('{n} ends', { n: fmtInt(beam.ends) })}</b></div>
        <div class="small muted" style="margin:2px 0 8px">{patternText(beam.pattern)}</div>
        {beam.beamNo && <div class="pl"><span>{t('Beam no.')}</span><b>{beam.beamNo}</b></div>}
        {beam.meters > 0 && <div class="pl"><span>{t('Meters')}</span><b>{fmtInt(beam.meters)}</b></div>}
        {beam.colour && <div class="pl"><span>{t('Colour')}</span><b>{beam.colour}</b></div>}
        <div class="pl"><span>{isPasrami(beam) ? 'Pasrami' : t('Pessing')}</span><b>{shortDate(beam.date)}{beam.passerName ? ' · ' + beam.passerName : ''}</b></div>
        {isPasrami(beam) && <div class="pl"><span>Remark</span><b>{beam.remark || '—'}</b></div>}
        {isPasrami(beam) && ctx.can('sal_pay') && !ctx.production && <div class="pl"><span>Payment</span><b>{paidBy ? 'Paid ' + shortDate(paidBy.date) : 'Not paid yet'}</b></div>}
        <div class="pl"><span>{t(st.state === 'finished' ? 'Beran' : 'Woven since')}</span><b>{st.state === 'finished' ? shortDate(st.on) + ' · ' + t('{n} m woven', { n: fmtInt(st.meters) }) : fmtInt(st.meters) + ' m'}</b></div>
        {left && left.left !== null && <div class="pl"><span>{t('Left')}</span><b>{fmtInt(left.left)} m{left.daysLeft !== null ? ' · ' + t('beran in ~{n} days', { n: left.daysLeft }) : ''}</b></div>}
        {beam.finished && beam.finished.sentBy && <div class="small muted">{t('Reported by {name}, checked by {by}', { name: beam.finished.sentBy, by: beam.finished.by })}</div>}
        <div class="small muted" style="margin-top:6px">{t('Saved by {name}', { name: beam.by })}{beam.at ? ' · ' + shortDate(dateOfMs(beam.at)) + ', ' + timeIST(beam.at) : ''}</div>
      </div>}

      {!editing && current && machine && ((onPass && !ctx.beamsRefused) || (onFinish && st.state === 'running')) && (
        <div class="row" style="gap:8px;margin:-4px 0 12px">
          {onPass && <button class="btn small alt" onClick={() => onPass(beam.machineId)}>＋ {t('Pessing on {loom}', { loom: machine.name })}</button>}
          {onFinish && st.state === 'running' && <button class="btn small alt" onClick={() => onFinish(machine)}>{t('Mark beran')}</button>}
        </div>
      )}

      <div class="card">
        <h3 class="h3">{t('Beam card photo')}</h3>
        {view && <CardPic src={view} alt="Beam card" t={t} />}
        {photo.state === 'kept' && !isWaiting && !view && <button class="btn alt" disabled={opening} onClick={openPhoto}>{opening ? t('Opening…') : '📷 ' + t('Open the photo')}</button>}
        {isWaiting && <p class="small">⏳ {t('The photo is waiting on this phone and goes to Google Drive when it can.')}</p>}
        {!isWaiting && photo.state === 'sending' && <p class="small muted">{t('The photo is on its way from another phone.')}</p>}
        {!isWaiting && !photo.state && <p class="small muted">{t('No photo yet.')}</p>}
        {(canEdit || mine) && (
          <label class="btn alt small" style="display:block;text-align:center;margin-top:8px">
            📷 {t(photo.state ? 'Take a new photo' : 'Add the photo')}
            <input type="file" accept="image/*" capture="environment" style="display:none" onChange={(e) => newPhoto(e.target.files && e.target.files[0])} />
          </label>
        )}
      </div>

      {canEdit && !editing && (
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn alt small" onClick={startEdit}>{t('Change details')}</button>
          {st.state === 'finished' ? (
            <button class="btn alt small" onClick={() => run(beamStore.unfinishBeam(beam, name), toast, t('Marked as running again.'))}>{t('Not beran')}</button>
          ) : null}
        </div>
      )}
      {editing && form && (
        <div class="card">
          <div class="grid2">
            <label class="f">{t('Beam no.')}<input value={form.beamNo} onInput={(e) => setForm({ ...form, beamNo: e.target.value })} /></label>
            <label class="f">{t('Meters')}<input type="number" inputMode="decimal" value={form.meters} onInput={(e) => setForm({ ...form, meters: e.target.value })} /></label>
          </div>
          {colours.length > 0 && (
            <div class="chips">
              {colours.map((c) => <button key={c} class={form.colour === c ? 'on' : ''} onClick={() => setForm({ ...form, colour: c })}>{c}</button>)}
            </div>
          )}
          {!ctx.production && ctx.can('sal_pay', 'edit') && <div class="seg jc" style="margin:8px 0">
            <button class={form.how !== 'pasrami' ? 'on' : ''} onClick={() => setForm({ ...form, how: 'pessing' })}>Beam pessing</button>
            <button class={form.how === 'pasrami' ? 'on' : ''} onClick={() => setForm({ ...form, how: 'pasrami' })}>Beam pasrami</button>
          </div>}
          {form.how === 'pasrami' && !ctx.production && ctx.can('sal_pay', 'edit') && <label class="f">Remark<input value={form.remark} maxLength={200} onInput={(e) => setForm({ ...form, remark: e.target.value })} /></label>}
          <label class="f">{t('Date')}<input type="date" value={form.date} max={today} onInput={(e) => setForm({ ...form, date: e.target.value })} /></label>
          {passers.length > 0 && (
            <label class="f">{t('Passed by')}
              <select value={form.passerId} onChange={(e) => setForm({ ...form, passerId: e.target.value })}>
                <option value="">{t('Nobody chosen')}</option>
                {passers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </label>
          )}
          <div class="row" style="gap:8px">
            <button class="btn" onClick={saveEdit}>{t('Save')}</button>
            <button class="btn alt" onClick={() => setEditing(false)}>{t('Cancel')}</button>
          </div>
        </div>
      )}
      {ctx.can('sal_beam', 'delete') && (
        <button class="btn alt danger" style="margin-top:12px" onClick={remove}>{isPasrami(beam) ? (armed === 'del' ? 'Tap again to delete this pasrami' : 'Delete this pasrami') : t(armed === 'del' ? 'Tap again to delete this pessing' : 'Delete this pessing')}</button>
      )}
    </Sheet>
  );
}

// A beam card photo inside the form: the whole card fits in a third of the screen, so the boxes
// to type in stay right under it. Tap to see it bigger, tap again for small.
function CardPic({ src, alt, t = (x) => x }) {
  const [big, setBig] = useState(false);
  return (
    <button class={'cardpic' + (big ? ' big' : '')} onClick={() => setBig(!big)} aria-label={big ? 'Make the photo smaller' : 'Make the photo bigger'}>
      <img src={src} alt={alt} />
      <span class="small muted">🔍 {t(big ? 'Tap to make it smaller' : 'Tap to zoom')}</span>
    </button>
  );
}

// ---- Notifications on this phone ----

function NotifySheet({ ctx, onClose }) {
  const { toast, name, t: tr } = ctx;
  const [token, setToken] = useState(() => load(PUSH_KEY, ''));
  const [busy, setBusy] = useState(false);
  const blocked = typeof Notification !== 'undefined' && Notification.permission === 'denied';
  async function turnOn() {
    setBusy(true);
    try {
      const t = await files.pushToken();
      await files.register(ctx.drive, t, name);
      keep(PUSH_KEY, t);
      setToken(t);
      toast(tr('Notifications are on for this phone.'));
    } catch (e) {
      toast(fileErrorText(e));
    }
    setBusy(false);
  }
  async function test() {
    setBusy(true);
    try {
      const r = await files.testPush(ctx.drive);
      toast(tr(r.sent ? 'Sent. It should arrive in a few seconds.' : 'Nothing was sent.'));
    } catch (e) {
      toast(fileErrorText(e));
    }
    setBusy(false);
  }
  return (
    <Sheet title={tr('Notifications')} onClose={onClose}>
      <p class="small">{tr('When a worker sends Beam beran from his job card, this phone gets a notification, even with the app closed. The popup in the app and the red count on Beams show it too.')}</p>
      <p class="small muted">{tr('On an iPhone it works only when the Production app is added to the Home Screen (Share › Add to Home Screen) and opened from there.')}</p>
      {!ctx.drive && !files.trial && <div class="warn">{tr('Google Drive is not set up yet: the master sets it up in P&L › Setup › Google Drive.')}</div>}
      {blocked && <div class="warn">{tr("Notifications are blocked for this app. Allow them in the phone's settings, then try again.")}</div>}
      <p><b>{tr('This phone:')}</b> {tr(token ? 'on' : 'off')}</p>
      <div class="row" style="gap:8px">
        <button class="btn" disabled={busy} onClick={turnOn}>{tr(token ? 'Turn on again' : 'Turn on for this phone')}</button>
        {token && <button class="btn alt" disabled={busy} onClick={test}>{tr('Send a test')}</button>}
      </div>
    </Sheet>
  );
}

// ---- The tab ----

// When a running beam should finish, from its meters and the loom's usual day (see lib/forecast.js).
// Where a beam on a loom stands, as a chip: beran any time, in ~N days, running, beran on a date.
function BeamChip({ b, st, f, t }) {
  if (!b) return <span class="muted">{t('No beam yet')}</span>;
  if (st.state === 'finished') return <span class="chip warn">{t('Beran {date}', { date: shortDate(st.on) })}</span>;
  if (!f) return null;
  if (f.level === 'due') return <span class="chip bad">{t('Beran any time')}</span>;
  if (f.level === 'soon' || f.level === 'week') return <span class={'chip ' + (f.level === 'soon' ? 'bad' : 'warn')}>{t(f.daysLeft === 1 ? 'Beran in ~1 day' : 'Beran in ~{n} days', { n: f.daysLeft })}</span>;
  return <span class="chip ok">{t('Running')}</span>;
}

// A heading that sorts its table when tapped: ▲ low to high, ▼ high to low.
function SortTh({ k, label, sort, onSort, num, cls }) {
  const on = sort.key === k;
  return (
    <th class={(num ? 'num ' : '') + (cls || '') + ' sortth'} aria-sort={on ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
      <button class="sortbtn" onClick={() => onSort(k)}>{label}<span class="sortarrow" aria-hidden="true">{on ? (sort.dir > 0 ? ' ▲' : ' ▼') : ' ↕'}</span></button>
    </th>
  );
}

// The value a column sorts by. Status: beran first, then the fewest days left.
function beamVal(r, key) {
  if (key === 'machine') return r.m.name;
  if (key === 'beam') return r.s.name;
  if (!r.b) return null;
  if (key === 'quality') return r.b.qualityName || (r.s.quality && r.s.quality.name) || null;
  if (key === 'beamNo') return r.b.beamNo || null;
  if (key === 'meters') return r.b.meters > 0 ? r.b.meters : null;
  if (key === 'woven') return r.st.meters;
  if (key === 'left') return r.f && r.f.left !== null ? r.f.left : null;
  if (key === 'date') return r.b.date || null;
  if (key === 'type') return isPasrami(r.b) ? 'Pasrami' : 'Pessing';
  if (key === 'status') return r.st.state === 'finished' ? -1 : r.f ? (r.f.level === 'due' ? 0 : r.f.daysLeft || 999) : null;
  return null;
}

function passVal(b, key) {
  if (key === 'date') return b.date || null;
  if (key === 'machine') return b.machineName || null;
  if (key === 'beam') return beamName(b.slot);
  if (key === 'beamNo') return b.beamNo || null;
  if (key === 'quality') return b.qualityName || null;
  if (key === 'colour') return b.colour || null;
  if (key === 'meters') return b.meters > 0 ? b.meters : null;
  if (key === 'passer') return b.passerName || null;
  if (key === 'beran') return (b.finished && b.finished.date) || null;
  return null;
}

export function BeamsView({ ctx }) {
  const { data, today, toast, t } = ctx;
  const canAdd = ctx.can('sal_beam', 'add');
  const canEdit = ctx.can('sal_beam', 'edit');
  const [month, setMonth] = useState(monthKey(today));
  const [form, setForm] = useState(null);
  const [detail, setDetail] = useState('');
  const [finish, setFinish] = useState(null);
  const [notify, setNotify] = useState(false);
  const [pasPay, setPasPay] = useState(false);
  const [openId, setOpenId] = useState('');
  const [fresh, setFresh] = useState(0);
  // Tap a heading to sort (22 Dec 2026). By machine the beams of a loom stay together.
  const [sortB, setSortB] = useState({ key: 'machine', dir: 1 });
  const [sortP, setSortP] = useState({ key: '', dir: 1 });
  const onSortB = (k) => setSortB((c) => nextSort(c, k));
  const onSortP = (k) => setSortP((c) => nextSort(c, k));
  const menus = { openId, setOpenId };
  const waiting = useWaiting();
  // On a phone the tables keep the columns that matter (loom, beam, meters left, beran); a tap opens the rest.
  const narrow = useNarrow();
  // Web app: the pessing form stays open on the left, the looms and the month list on the right.
  const side = inDesk && canAdd;
  const formKey = (form ? (form.machineId || '') + (form.report ? form.report.id : '') : 'new') + fresh;

  const machines = sortByName(data.machineList.filter((m) => m.active !== false));
  const withBeams = machines.filter(hasBeams);
  const without = machines.filter((m) => !hasBeams(m));
  const reports = openReports(data.beamReports);
  const list0 = useMemo(() => monthPassings(data.beams, month), [data.beams, month]);
  const list = sortP.key ? sortRows(list0, sortP.key, sortP.dir, passVal) : list0;
  // Every beam slot of every loom with beams, as table rows.
  const beamRowsNow = useMemo(
    () =>
      withBeams.flatMap((m) => {
        const cur = currentBeams(data.beams, m.id);
        const slots = machineBeams(m, data.beamQualities);
        const anyRunning = Object.values(cur).some((b) => !(b.finished && b.finished.date));
        return slots.map((s, i) => {
          const b = cur[s.slot];
          const st = beamStatus(b, data.days, today);
          const f = b && st.state === 'running' ? beamLeft({ beam: b, days: data.days, today }) : null;
          return { key: m.id + ':' + s.slot, m, s, i, span: slots.length, anyRunning, b, st, f };
        });
      }),
    [data.beams, data.days, data.beamQualities, data.machineList, today],
  );
  const grouped = sortB.key === 'machine';
  // By machine: whole looms in order (high to low turns the looms round, beams stay in slot order).
  const shownRows = grouped
    ? sortRows(withBeams, 'machine', sortB.dir, (m) => m.name).flatMap((m) => beamRowsNow.filter((r) => r.m.id === m.id))
    : sortRows(beamRowsNow, sortB.key, sortB.dir, beamVal);
  // Beam pasrami payments: the Salary app with the pay tick (not the Production link).
  const seesPasPay = !ctx.production && ctx.can('sal_pay');
  const pasUnpaid = seesPasPay ? unpaidPasrami(data.beams, data.pasramiPays) : [];
  const pasPending = seesPasPay ? pendingPasramiPays(data.pasramiPays).reduce((n, p) => n + (Number(p.pending) || 0), 0) : 0;

  useEffect(() => {
    if (waiting.length && (ctx.drive || files.trial)) flushPhotos(ctx);
  }, [ctx.drive, waiting.length]);

  function sendNow() {
    flushPhotos(ctx).then((r) => toast(r.error ? fileErrorText(r.error) : r.sent ? t('Photos sent: {n}.', { n: r.sent }) : t('Nothing to send.')));
  }

  function download() {
    try {
      const rows = beamRows(list, { days: data.days, today, workers: data.workers, rates: ctx.beamRates, withPay: ctx.owner });
      const sheet = { name: 'Beams', widths: [11, 12, 6, 16, 8, 40, 9, 10, 9, 14, 12, 12, 10], money: ctx.owner ? [12] : [], rows };
      shareOrDownload(buildXlsx([sheet]), 'Beams ' + monthLabel(month) + '.xlsx', XLSX_MIME);
    } catch (e) {
      toast(t('Could not make the Excel file.'));
    }
  }

  return (
    <div class={'page' + (side ? ' dwide dsplit beamsdesk' : '')}>
      {side && (
        <div class="dleft">
          <PassingForm key={formKey} ctx={ctx} inline machineId={form && form.machineId} report={form && form.report} onClose={() => { setForm(null); setFresh((n) => n + 1); }} />
        </div>
      )}
      <div class={side ? 'dright' : undefined}>
      <div class="menubar">
        <div class="menu-date" style="flex:1">{t('tabBeams')}</div>
        <Menu id="more" {...menus} icon="⋯" align="right" ariaLabel="More">
          <MenuItem onSelect={() => setNotify(true)}>🔔 {t('Notifications on this phone')}</MenuItem>
          {seesPasPay && <MenuItem onSelect={() => setPasPay(true)}>₹ Pasrami payments</MenuItem>}
          {waiting.length > 0 && <MenuItem onSelect={sendNow}>⏳ {t('Send the waiting photos ({n})', { n: waiting.length })}</MenuItem>}
          <MenuSep />
          <MenuItem onSelect={download}>⬇️ {t('Excel of {month}', { month: monthLabel(month) })}</MenuItem>
        </Menu>
      </div>

      {ctx.beamsRefused && (
        <div class="warn">{t('Firebase refused the beams: its safety rules are older than the app. The master taps Update safety rules in P&L › Setup.')}</div>
      )}
      {canAdd && !side && <button class="btn" style="margin-bottom:12px" onClick={() => setForm({})}>＋ {t('New pessing')}</button>}

      {seesPasPay && (pasUnpaid.length > 0 || pasPending > 0) && (
        <button class="card linkrow pascard" onClick={() => setPasPay(true)}>
          <span>₹ Beam pasrami: {pasUnpaid.length > 0 ? pasUnpaid.length + ' machine' + (pasUnpaid.length === 1 ? '' : 's') + ' not paid' : ''}{pasUnpaid.length > 0 && pasPending > 0 ? ' · ' : ''}{pasPending > 0 ? inr(pasPending) + ' pending' : ''}</span>
          <span>›</span>
        </button>
      )}

      {waiting.length > 0 && (
        <div class="card small">⏳ {t('Beam card photos waiting on this phone for Google Drive: {n}.', { n: waiting.length })} <button class="linkbtn" onClick={sendNow}>{t('Send now')}</button></div>
      )}

      {reports.length > 0 && (
        <div class="card">
          <h3 class="h3">{t('Beam reports to check')} ({reports.length})</h3>
          {canEdit ? reports.map((r) => <ReportCard key={r.id} ctx={ctx} r={r} onPass={(x) => setForm({ machineId: x.machineId, report: x })} />) : reports.map((r) => (
            <div class="small" key={r.id}>{r.kind === 'pass' ? '🛞 ' + r.machineName + ' · ' + t('Beam pessing') : '🧵 ' + r.machineName + ' · ' + t('{beams} beran', { beams: slotsText(r.slots) })} · {t('Sent by {name}', { name: r.worker })}</div>
          ))}
        </div>
      )}

      {!withBeams.length && (
        <div class="card empty">{t('No machine has its beams set yet. In the Salary app: More › Beam qualities, then More › Machines.')}</div>
      )}
      {withBeams.length > 0 && narrow && (
        <div class="card tablecard">
          <table class="ctable btable bnarrow xl">
            <thead>
              <tr>
                <SortTh k="machine" label={t('Loom')} sort={sortB} onSort={onSortB} />
                <SortTh k="beam" label={t('Beam')} sort={sortB} onSort={onSortB} />
                <SortTh k="left" label={t('Left')} sort={sortB} onSort={onSortB} num />
                <SortTh k="status" label={t('Beran')} sort={sortB} onSort={onSortB} />
              </tr>
            </thead>
            <tbody>
              {shownRows.map(({ key, m, s, i, span, b, st, f }) => {
                const mark = b ? (waiting.includes(b.id) ? ' ⏳' : '') : '';
                // A tap opens the beam; a slot with no beam yet opens a new pessing on that loom.
                const open = () => (b ? setDetail(b.id) : canAdd && setForm({ machineId: m.id }));
                return (
                  <tr key={key} class={(grouped && i < span - 1 ? 'cont' : '') + (b ? '' : ' nob')} tabIndex={0} onClick={open} onKeyDown={(e) => e.key === 'Enter' && open()}>
                    {(!grouped || i === 0) && <td class="no" rowSpan={grouped ? span : 1}>{m.name}</td>}
                    <td>{s.name.replace(' beam', '')}{mark}</td>
                    <td class="num">{f && f.left !== null ? fmtInt(f.left) : '–'}</td>
                    <td class="st"><BeamChip b={b} st={st} f={f} t={t} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p class="small muted" style="margin:6px 4px 0">{t(canAdd || canEdit ? 'Tap a beam for its quality, beam no., meters and photo, a new pessing or beran.' : 'Tap a beam for its quality, beam no., meters and photo.')}</p>
        </div>
      )}
      {withBeams.length > 0 && !narrow && (
        <div class="card tablecard tscroll">
          <table class="ctable btable xl">
            <thead>
              <tr>
                <SortTh k="machine" label={t('Machine')} sort={sortB} onSort={onSortB} />
                <SortTh k="beam" label={t('Beam')} sort={sortB} onSort={onSortB} />
                <SortTh k="quality" label={t('Quality')} sort={sortB} onSort={onSortB} />
                <SortTh k="beamNo" label={t('Beam no.')} sort={sortB} onSort={onSortB} />
                <SortTh k="meters" label={t('Meters')} sort={sortB} onSort={onSortB} num />
                <SortTh k="woven" label={t('Woven')} sort={sortB} onSort={onSortB} num />
                <SortTh k="left" label={t('Left')} sort={sortB} onSort={onSortB} num />
                <SortTh k="date" label={t('Date')} sort={sortB} onSort={onSortB} />
                <SortTh k="type" label={t('Type')} sort={sortB} onSort={onSortB} />
                <SortTh k="status" label={t('Status')} sort={sortB} onSort={onSortB} />
                {(canAdd || canEdit) && <th aria-label="Actions"></th>}
              </tr>
            </thead>
            <tbody>
              {shownRows.map(({ key, m, s, i, span, anyRunning, b, st, f }) => {
                const mark = b ? (waiting.includes(b.id) ? ' ⏳' : b.photo && b.photo.state === 'kept' ? ' 📷' : '') : '';
                const open = () => b && setDetail(b.id);
                const first = !grouped || i === 0;
                return (
                  <tr key={key} class={(grouped && i < span - 1 ? 'cont' : '') + (b ? '' : ' nob')} tabIndex={b ? 0 : -1} onClick={open} onKeyDown={(e) => e.key === 'Enter' && open()}>
                    {first && <td class="no" rowSpan={grouped ? span : 1}>{m.name}</td>}
                    <td>{s.name.replace(' beam', '')}</td>
                    <td>{b ? b.qualityName || (s.quality && s.quality.name) || '–' : s.quality ? s.quality.name : '–'}</td>
                    <td>{b && b.beamNo ? b.beamNo : '–'}</td>
                    <td class="num">{b && b.meters > 0 ? fmtInt(b.meters) : '–'}</td>
                    <td class="num">{b ? fmtInt(st.meters) : '–'}</td>
                    <td class="num">{f && f.left !== null ? fmtInt(f.left) : '–'}</td>
                    <td class="dt">{b ? shortDate(b.date) : '–'}</td>
                    <td>{b ? (isPasrami(b) ? 'Pasrami' : t('Pessing')) : '–'}</td>
                    <td class="st">
                      <BeamChip b={b} st={st} f={f} t={t} />
                      {mark}
                    </td>
                    {(canAdd || canEdit) && first && (
                      <td class="act" rowSpan={grouped ? span : 1} onClick={(e) => e.stopPropagation()}>
                        {canAdd && <button class="btn small alt" onClick={() => setForm({ machineId: m.id })}>＋ {t('Pessing')}</button>}
                        {canEdit && anyRunning && <button class="linkbtn" onClick={() => setFinish(m)}>{t('Mark beran')}</button>}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {without.length > 0 && <p class="small muted">{t('No beams set for {looms}.', { looms: without.map((m) => m.name).join(', ') })}</p>}

      <div class="menubar" style="margin-top:8px">
        <button class="menu-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>
        <div class="menu-date">{t('Pessing')} · {monthLabel(month)}</div>
        <button class="menu-btn" disabled={month >= monthKey(today)} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month">›</button>
      </div>
      <div class="card tablecard tscroll">
        {!list.length && <div class="empty">{t('No pessing in {month}.', { month: monthLabel(month) })}</div>}
        {list.length > 0 && (
          <table class={'ctable btable' + (narrow ? ' bnarrow' : '')}>
            <thead>
              {narrow ? (
                <tr>
                  <SortTh k="date" label={t('Date')} sort={sortP} onSort={onSortP} />
                  <SortTh k="machine" label={t('Loom')} sort={sortP} onSort={onSortP} />
                  <SortTh k="beam" label={t('Beam')} sort={sortP} onSort={onSortP} />
                  <SortTh k="meters" label={t('Meters')} sort={sortP} onSort={onSortP} num />
                  <th class="ph" aria-label="Photo">📷</th>
                </tr>
              ) : (
                <tr>
                  <SortTh k="date" label={t('Date')} sort={sortP} onSort={onSortP} />
                  <SortTh k="machine" label={t('Machine')} sort={sortP} onSort={onSortP} />
                  <SortTh k="beam" label={t('Beam')} sort={sortP} onSort={onSortP} />
                  <SortTh k="beamNo" label={t('Beam no.')} sort={sortP} onSort={onSortP} />
                  <SortTh k="quality" label={t('Quality')} sort={sortP} onSort={onSortP} />
                  <SortTh k="colour" label={t('Colour')} sort={sortP} onSort={onSortP} />
                  <SortTh k="meters" label={t('Meters')} sort={sortP} onSort={onSortP} num />
                  <SortTh k="passer" label={t('Passer')} sort={sortP} onSort={onSortP} />
                  <SortTh k="beran" label={t('Beran')} sort={sortP} onSort={onSortP} />
                  <th class="ph" aria-label="Photo">📷</th>
                </tr>
              )}
            </thead>
            <tbody>
              {list.map((b) => (
                <tr key={b.id} tabIndex={0} onClick={() => setDetail(b.id)} onKeyDown={(e) => e.key === 'Enter' && setDetail(b.id)}>
                  <td class="dt">{shortDate(b.date)}</td>
                  <td class="no">{b.machineName}</td>
                  <td>{beamName(b.slot).replace(' beam', '')}{isPasrami(b) ? ' · Pasrami' : ''}{narrow && b.finished && b.finished.date ? <div class="small muted">{t('Beran {date}', { date: shortDate(b.finished.date) })}</div> : null}</td>
                  {!narrow && <td>{b.beamNo || '–'}</td>}
                  {!narrow && <td>{b.qualityName || '–'}</td>}
                  {!narrow && <td>{b.colour || '–'}</td>}
                  <td class="num">{b.meters > 0 ? fmtInt(b.meters) : '–'}</td>
                  {!narrow && <td>{b.passerName || '–'}</td>}
                  {!narrow && <td class="dt">{b.finished && b.finished.date ? shortDate(b.finished.date) : '–'}</td>}
                  <td class="ph">{waiting.includes(b.id) ? '⏳' : b.photo && b.photo.state === 'kept' ? '📷' : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      </div>
      {form && !side && <PassingForm ctx={ctx} machineId={form.machineId} report={form.report} onClose={() => setForm(null)} />}
      {detail && <BeamDetail ctx={ctx} beamId={detail} waiting={waiting} onClose={() => setDetail('')} onPass={canAdd ? (mid) => { setDetail(''); setForm({ machineId: mid }); } : null} onFinish={canEdit ? (m) => { setDetail(''); setFinish(m); } : null} />}
      {finish && <FinishForm ctx={ctx} machine={finish} onClose={() => setFinish(null)} />}
      {notify && <NotifySheet ctx={ctx} onClose={() => setNotify(false)} />}
      {pasPay && <PasramiPaySheet ctx={ctx} onClose={() => setPasPay(false)} />}
    </div>
  );
}
