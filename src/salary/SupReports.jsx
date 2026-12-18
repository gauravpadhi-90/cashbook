// The supervisor's reports on his job card: the office's meter reports (weekly production, worker
// scorecard, beams finishing soon), made for a phone. The Google script sends the meters, looms and
// beams (never money); the reports are worked out here with the web app's own code.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { Sheet } from '../app/ui.jsx';
import { addDays, dayShort, shortDate, monthKey, shiftMonth, monthLabel, lastDayOfMonth } from '../lib/dates.js';
import { fmtInt } from '../lib/beams.js';
import { stopIcon } from '../lib/today.js';
import { beamForecast } from '../lib/forecast.js';
import { weekOf, production, change, scorecard } from '../lib/weekly.js';

const KINDS = [
  ['week', '📈', 'jrWeek'],
  ['workers', '🏅', 'jrWorkers'],
  ['beams', '⏳', 'jrBeams'],
];

function Change({ t, now, before, label }) {
  const c = change(now, before);
  if (c === null) return null;
  return <span class={'pill ' + (c >= 0 ? 'good' : 'bad')}>{(c >= 0 ? '▲ ' : '▼ ') + Math.abs(c) + '%' + (label ? ' ' + t(label) : '')}</span>;
}

function Nav({ label, onBack, onNext, backOff, nextOff }) {
  return (
    <div class="row jrnav">
      <button class="btn alt small" disabled={backOff} onClick={onBack}>‹</button>
      <b class="grow" style="text-align:center">{label}</b>
      <button class="btn alt small" disabled={nextOff} onClick={onNext}>›</button>
    </div>
  );
}

function Week({ t, d }) {
  const today = d.today;
  const [from, setFrom] = useState(weekOf(today).from);
  const to = addDays(from, 6);
  const base = { days: d.days, machineList: d.machines, workerList: d.workers, designNames: d.designNames, today };
  const p = useMemo(() => production({ ...base, from, to }), [d, from]);
  const running = to > today;
  const before = useMemo(() => production({ ...base, from: addDays(from, -7), to: running ? addDays(p.to, -7) : addDays(from, -1) }), [d, from]);
  const prev = Object.fromEntries(before.looms.map((l) => [l.id, l.total]));
  const looms = p.looms.filter((l) => l.total > 0 || Object.keys(l.stops).length);
  return (
    <>
      <Nav label={shortDate(from) + ' – ' + shortDate(to)} onBack={() => setFrom(addDays(from, -7))} onNext={() => setFrom(addDays(from, 7))}
        backOff={addDays(from, -7) < d.from} nextOff={addDays(from, 7) > today} />
      <div class="jrbig">
        <b>{fmtInt(p.total)} m</b>
        <span class="small muted">{p.dates.length ? fmtInt(p.total / p.dates.length) + ' ' + t('jrPerDay') : ''}</span>
        <Change t={t} now={p.total} before={before.total} label={running ? 'jrVsSame' : 'jrVsLast'} />
      </div>
      <h4 class="jcsub">{t('jrByLoom')}</h4>
      {!looms.length && <p class="small muted">{t('jrNone')}</p>}
      <table class="mini">
        <tbody>
          {looms.map((l) => (
            <tr key={l.id}>
              <td><b>{l.name}</b> {Object.entries(l.stops).map(([r, n]) => stopIcon(r) + (n > 1 ? '×' + n : '')).join(' ')}</td>
              <td>{fmtInt(l.total)} m</td>
              <td><Change t={t} now={l.total} before={prev[l.id]} label="" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <h4 class="jcsub">{t('jrByWorker')}</h4>
      {!p.workers.length && <p class="small muted">{t('jrNone')}</p>}
      <table class="mini">
        <tbody>
          {p.workers.map((w) => (
            <tr key={w.id}><td><b>{w.name}</b></td><td>{fmtInt(w.meters)} m</td><td>{t('jrDays', { n: w.days })}</td></tr>
          ))}
        </tbody>
      </table>
      {p.designs.length > 0 && <h4 class="jcsub">{t('jrByDesign')}</h4>}
      <table class="mini">
        <tbody>
          {p.designs.map((x) => (
            <tr key={x.id}><td>{x.name}</td><td>{fmtInt(x.meters)} m</td><td>{p.total ? Math.round((x.meters * 100) / p.total) + '%' : ''}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Workers({ t, d }) {
  const [month, setMonth] = useState(monthKey(d.today));
  const s = useMemo(() => scorecard({ days: d.days, workerList: d.workers, machineList: d.machines, from: month + '-01', to: lastDayOfMonth(month), today: d.today }), [d, month]);
  return (
    <>
      <Nav label={monthLabel(month)} onBack={() => setMonth(shiftMonth(month, -1))} onNext={() => setMonth(shiftMonth(month, 1))}
        backOff={lastDayOfMonth(shiftMonth(month, -1)) < d.from} nextOff={month >= monthKey(d.today)} />
      <p class="small muted">{t('jrAvg', { m: fmtInt(s.avgPerDay) })}</p>
      {!s.weavers.length && <p class="small muted">{t('jrNone')}</p>}
      <table class="mini">
        <tbody>
          {s.weavers.map((w, i) => (
            <tr key={w.id}>
              <td>{i + 1}. <b>{w.name}</b><div class="small muted">{w.looms.slice(0, 3).map((l) => l.name).join(', ')}</div></td>
              <td>{fmtInt(w.meters)} m</td>
              <td>{t('jrDays', { n: w.days })}</td>
              <td class={w.perDay < s.avgPerDay * 0.8 ? 'warn' : ''}>{fmtInt(w.perDay)} {t('jrPerDay')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const LEVEL = { due: 'bad', soon: 'bad', week: 'warn', ok: 'good', unknown: '' };

function Beams({ t, d }) {
  const list = useMemo(() => beamForecast({ beams: d.beams, days: d.days, machineList: d.machines, beamQualities: {}, today: d.today }), [d]);
  const words = (f) =>
    f.level === 'due' ? t('jrDue') : f.level === 'unknown' ? (f.total ? t('jrUnknown') : t('jrNoMeters')) : t('jrDaysLeft', { n: f.daysLeft, d: dayShort(f.finish) });
  return (
    <>
      <p class="small muted">{t('jrBeamsHelp')}</p>
      {!list.length && <p class="small muted">{t('jrNone')}</p>}
      {list.map((f) => (
        <div class="jcrow" key={f.beamId + f.slot}>
          <span class="grow">
            <b>{f.machineName}</b> · {f.name}{f.beamNo ? ' #' + f.beamNo : ''}
            <div class="small muted">{f.left !== null ? t('jrLeft', { m: fmtInt(f.left) }) : ''}</div>
          </span>
          <span class={'pill ' + LEVEL[f.level]}>{words(f)}</span>
        </div>
      ))}
    </>
  );
}

export function SupReports({ t, drive, card, onClose }) {
  const [kind, setKind] = useState('week');
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    files
      .jobcard(drive, { action: 'supReports', card })
      .then(setD)
      .catch((e) => setErr(e && e.code === 'unknown-action' ? t('jcNeedScript') : t('notSent') + (e && e.code ? ' (' + e.code + ')' : '')));
  }, []);
  return (
    <Sheet title={'📊 ' + t('jrReports')} onClose={onClose}>
      <div class="chips">
        {KINDS.map(([k, ic, label]) => (
          <button key={k} class={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{ic} {t(label)}</button>
        ))}
      </div>
      {err && <p class="small out">⚠️ {err}</p>}
      {!d && !err && <p class="small muted">…</p>}
      {d && (
        <div class="hreport jreport">
          {kind === 'week' && <Week t={t} d={d} />}
          {kind === 'workers' && <Workers t={t} d={d} />}
          {kind === 'beams' && <Beams t={t} d={d} />}
          <p class="small muted">{t('jrMetersHelp')}</p>
        </div>
      )}
    </Sheet>
  );
}
