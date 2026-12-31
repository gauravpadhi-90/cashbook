// The Beam beran tab: every beam on the running looms, the one that comes off soonest first.
// The forecast (src/lib/forecast.js): 85% of the beam's meters (the 15% shortage), less the meters
// typed since pessing and the loom's usual day for each day not typed yet, ÷ the loom's usual day.
import { useMemo } from 'preact/hooks';
import { beamForecast } from '../lib/forecast.js';
import { fmtInt } from '../lib/beams.js';
import { dayShort } from '../lib/dates.js';

const LEVEL = { due: 'bad', soon: 'bad', week: 'warn', ok: 'good', unknown: '' };

export function BeranView({ ctx }) {
  const { data, today, t } = ctx;
  const list = useMemo(
    () => beamForecast({ beams: data.beams, days: data.days, machineList: data.machineList, beamQualities: data.beamQualities, today }),
    [data.beams, data.days, data.machineList, data.beamQualities, today],
  );
  const words = (f) =>
    f.level === 'due' ? t('jrDue') : f.level === 'unknown' ? (f.total ? t('jrUnknown') : t('jrNoMeters')) : t('jrDaysLeft', { n: f.daysLeft, d: dayShort(f.finish) });
  return (
    <div class="page">
      <div class="card">
        <h3 style="margin:0 0 4px">⏳ {t('jrBeams')}</h3>
        <p class="small muted" style="margin:0 0 6px">{t('berHelp')}</p>
        {ctx.beamsRefused && <div class="warn">{t('Firebase refused the beams: its safety rules are older than the app. The master taps Update safety rules in P&L › Setup.')}</div>}
        {!list.length && <p class="small muted">{t('jrNone')}</p>}
        {list.map((f) => (
          <div class="jcrow" key={f.beamId + ':' + f.slot}>
            <span class="grow">
              <b>{f.machineName}</b> · {f.name}
              {f.beamNo ? ' #' + f.beamNo : ''}
              <div class="small muted">
                {f.left !== null ? t('jrLeft', { m: fmtInt(f.left) }) : ''}
                {f.left !== null && f.perDay ? ' · ' : ''}
                {f.perDay ? t('berPerDay', { m: fmtInt(f.perDay) }) : ''}
              </div>
              {f.guessDays > 0 && <div class="small" style="color:#9a6200">{t('berGuess', { n: f.guessDays, m: fmtInt(f.guessed) })}</div>}
            </span>
            <span class={'pill ' + LEVEL[f.level]}>{words(f)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
