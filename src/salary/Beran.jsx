// The Beam beran tab, as a grid like the Sheet (the owner's ask, 31 Dec 2026). Order:
// 1. looms with a beam slot and no beam on it (beran, waiting for pessing), grey;
// 2. beams past their forecast (no meters left by the forecast) but still running, red;
// 3. the rest, soonest beran first.
// The forecast (src/lib/forecast.js): 85% of the beam's meters (the 15% shortage), less the meters
// typed since pessing and the loom's usual day for each day not typed yet, ÷ the loom's usual day.
import { useMemo } from 'preact/hooks';
import { beamForecast } from '../lib/forecast.js';
import { fmtInt, currentBeams, machineBeams, hasBeams } from '../lib/beams.js';
import { sortByName } from '../lib/salary.js';
import { dayShort, shortDate } from '../lib/dates.js';

const ROW = { due: 'late', soon: 'soon', week: 'week', ok: '', unknown: '' };

export function BeranView({ ctx }) {
  const { data, today, t } = ctx;
  const empty = useMemo(() => {
    const out = [];
    for (const m of sortByName(data.machineList.filter((x) => x.active !== false && hasBeams(x)))) {
      const cur = currentBeams(data.beams, m.id);
      for (const s of machineBeams(m, data.beamQualities)) {
        const b = cur[s.slot];
        if (b && !(b.finished && b.finished.date)) continue;
        out.push({ key: m.id + ':' + s.slot, loom: m.name, beam: s.name, quality: s.quality ? s.quality.name : '', since: b && b.finished ? b.finished.date : '' });
      }
    }
    return out;
  }, [data.machineList, data.beams, data.beamQualities]);
  const list = useMemo(
    () => beamForecast({ beams: data.beams, days: data.days, machineList: data.machineList, beamQualities: data.beamQualities, today }),
    [data.beams, data.days, data.machineList, data.beamQualities, today],
  );
  const short = (name) => String(name || '').replace(' beam', '');

  return (
    <div class="page">
      <div class="card tablecard">
        <h3 style="margin:0 0 4px">⏳ {t('jrBeams')}</h3>
        <p class="small muted" style="margin:0 0 8px">{t('berHelp')}</p>
        {ctx.beamsRefused && <div class="warn">{t('Firebase refused the beams: its safety rules are older than the app. The master taps Update safety rules in P&L › Setup.')}</div>}
        <table class="xl">
          <thead>
            <tr>
              <th>{t('Loom')}</th>
              <th>{t('Beam')}</th>
              <th class="num">{t('Left')}</th>
              <th class="num">{t('berDays')}</th>
              <th>{t('berOn')}</th>
            </tr>
          </thead>
          <tbody>
            {empty.map((r) => (
              <tr key={r.key} class="nobeam">
                <td><b>{r.loom}</b></td>
                <td>{short(r.beam)}{r.quality && <small>{r.quality}</small>}</td>
                <td colSpan={3} class="c">{r.since ? t('berWaitPess', { d: shortDate(r.since) }) : t('berNoBeam')}</td>
              </tr>
            ))}
            {list.map((f) => (
              <tr key={f.beamId + ':' + f.slot} class={ROW[f.level]}>
                <td><b>{f.machineName}</b></td>
                <td>{short(f.name)}{f.quality && <small>{f.quality}</small>}</td>
                <td class={'num' + (f.guessDays > 0 && f.level !== 'due' ? ' guess' : '')}>
                  {f.left === null ? '–' : fmtInt(f.left)}
                  {f.guessDays > 0 && <small>{t('berGuessShort', { n: f.guessDays })}</small>}
                </td>
                <td class="num">{f.level === 'due' ? '0' : f.daysLeft === null ? '–' : f.daysLeft}</td>
                <td>{f.level === 'due' ? t('berPast') : f.level === 'unknown' ? (f.total ? t('jrUnknown') : t('jrNoMeters')) : dayShort(f.finish)}</td>
              </tr>
            ))}
            {!empty.length && !list.length && (
              <tr>
                <td colSpan={5} class="c">{t('jrNone')}</td>
              </tr>
            )}
          </tbody>
        </table>
        <p class="small muted" style="margin:8px 2px 0">{t('berKey')}</p>
      </div>
    </div>
  );
}
