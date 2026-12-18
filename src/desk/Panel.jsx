// The web app's side panel: opens over the right of the screen for one loom or one worker (from a
// loom on Home, or from the search), with its last 14 days, so a question gets answered without
// leaving the page. Meters only, never money. The sales pages open their own panels here too
// (a challan, a bill, a party, a month): those bring a title and what to draw.
import { useEffect, useMemo } from 'preact/hooks';
import { addDays, dayShort, shortDate, monthKey, monthLabel } from '../lib/dates.js';
import { fmtInt } from '../lib/beams.js';
import { STOP_WORDS, stopIcon, usualMeters } from '../lib/today.js';
import { beamForecast, forecastText } from '../lib/forecast.js';
import { loomDays, workerDays } from '../lib/deskHome.js';
import { LEVEL } from './Home.jsx';

const KINDS = { meter: 'Paid by meters', monthly: 'Monthly pay', daily: 'Daily wage' };

function Bars({ list }) {
  const max = Math.max(1, ...list.map((d) => d.meters));
  return (
    <div class="pbars">
      {list.map((d) => (
        <div class="pb" key={d.date} title={dayShort(d.date) + ': ' + (d.meters ? fmtInt(d.meters) + ' m' : d.stop ? STOP_WORDS[d.stop] : 'nothing')}>
          <small class="pb-v">{d.meters ? fmtInt(d.meters) : d.stop ? stopIcon(d.stop) : ''}</small>
          <i style={{ height: (d.meters * 100) / max + '%' }} />
          <small>{Number(d.date.slice(8))}</small>
        </div>
      ))}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div class="pstat">
      <small>{label}</small>
      <b>{value}</b>
    </div>
  );
}

function LoomPanel({ id, ctx }) {
  const { data, today, go, can } = ctx;
  const machine = data.machineList.find((m) => m.id === id);
  const from = addDays(today, -13);
  const l = useMemo(() => (machine ? loomDays({ ...data, machine, from, to: today }) : null), [data, machine, today]);
  const beams = useMemo(
    () => (machine && can('r-beams') ? beamForecast({ beams: data.beams, days: data.days, machineList: [machine], beamQualities: data.beamQualities, today }) : []),
    [data, machine, today],
  );
  if (!machine || !l) return <p class="muted">This loom is not on the list any more.</p>;
  const now = l.days[l.days.length - 1];
  const who = {};
  for (const d of l.days) for (const w of d.workers) who[w] = (who[w] || 0) + 1;
  const stops = l.days.filter((d) => d.stop);
  return (
    <>
      <div class="pstats">
        <Stat label="Today" value={now.meters ? fmtInt(now.meters) + ' m' : now.stop ? STOP_WORDS[now.stop] : '—'} />
        <Stat label="Usual day" value={fmtInt(usualMeters(data.days, id, addDays(today, 1))) + ' m'} />
        <Stat label="Last 14 days" value={fmtInt(l.total) + ' m'} />
        <Stat label="Days it ran" value={l.ran + ' of 14'} />
      </div>
      <h3>Meters each day</h3>
      <Bars list={l.days} />
      <h3>Now</h3>
      <p class="pline">🎨 {now.design || 'No design set'}</p>
      <p class="pline">👤 {Object.keys(who).length ? Object.entries(who).sort((a, b) => b[1] - a[1]).map(([n, c]) => n + ' (' + c + ' days)').join(', ') : 'Nobody in the last 14 days'}</p>
      {stops.length > 0 && (
        <p class="pline">⛔ Stopped {stops.length} {stops.length === 1 ? 'day' : 'days'}: {stops.map((d) => shortDate(d.date) + ' ' + STOP_WORDS[d.stop]).join(', ')}</p>
      )}
      {beams.length > 0 && (
        <>
          <h3>Beams on it</h3>
          {beams.map((f) => (
            <div class="prow" key={f.beamId}>
              <span class={'lvl ' + LEVEL[f.level].tone}>{LEVEL[f.level].word}</span>
              <span class="grow">
                {f.name}
                {f.beamNo ? ' · no. ' + f.beamNo : ''}
                <small class="muted"> · {forecastText(f, dayShort)}</small>
              </span>
            </div>
          ))}
        </>
      )}
      <div class="pacts">
        {!ctx.readOnly && <button class="btn small" onClick={() => go('sheet')}>📒 Daily sheet</button>}
        {can('beams') && <button class="btn small alt" onClick={() => go('beams')}>🧵 Beams</button>}
      </div>
    </>
  );
}

function WorkerPanel({ id, ctx }) {
  const { data, today, go, can } = ctx;
  const worker = data.workerList.find((w) => w.id === id);
  const month = monthKey(today);
  const m = useMemo(() => workerDays({ ...data, workerId: id, from: month + '-01', to: today }), [data, id, today]);
  const last14 = useMemo(() => workerDays({ ...data, workerId: id, from: addDays(today, -13), to: today }), [data, id, today]);
  if (!worker) return <p class="muted">This worker is not on the list any more.</p>;
  const now = last14.days[last14.days.length - 1];
  return (
    <>
      <p class="muted" style="margin-top:0">{KINDS[worker.kind] || 'Worker'}</p>
      <div class="pstats">
        <Stat label="Today" value={now.meters ? fmtInt(now.meters) + ' m' : '—'} />
        <Stat label={monthLabel(month)} value={fmtInt(m.total) + ' m'} />
        <Stat label="Days worked" value={m.worked} />
        <Stat label="A day" value={m.worked ? fmtInt(m.total / m.worked) + ' m' : '—'} />
      </div>
      <h3>Meters each day · last 14 days</h3>
      <Bars list={last14.days} />
      <h3>Looms in {monthLabel(month)}</h3>
      {!m.looms.length && <p class="muted">No meters this month yet.</p>}
      {m.looms.map((l) => (
        <div class="prow" key={l.id}>
          <b class="grow">{l.name}</b>
          <span>{fmtInt(l.meters)} m</span>
          <small class="muted">{l.days} {l.days === 1 ? 'day' : 'days'}</small>
        </div>
      ))}
      <div class="pacts">
        {!ctx.readOnly && <button class="btn small" onClick={() => go('sheet')}>📒 Daily sheet</button>}
        {can('cards') && <button class="btn small alt" onClick={() => go('cards')}>🪪 Job cards</button>}
        {can('r-workers') && <button class="btn small alt" onClick={() => go('r-workers')}>🏅 Scorecard</button>}
      </div>
    </>
  );
}

export function SidePanel({ panel, ctx, onClose }) {
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  const { data } = ctx;
  const title = panel.title
    ? panel.title
    : panel.kind === 'loom'
      ? '🧵 ' + ((data.machineList.find((m) => m.id === panel.id) || {}).name || 'Loom')
      : '👤 ' + ((data.workerList.find((w) => w.id === panel.id) || {}).name || 'Worker');
  return (
    <>
      <div class="pscrim" onClick={onClose} />
      <aside class="spanel" role="dialog" aria-label={title}>
        <div class="sp-head">
          <h2>{title}</h2>
          <button class="sp-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div class="sp-body">{panel.render ? panel.render(ctx) : panel.kind === 'loom' ? <LoomPanel id={panel.id} ctx={ctx} /> : <WorkerPanel id={panel.id} ctx={ctx} />}</div>
      </aside>
    </>
  );
}
