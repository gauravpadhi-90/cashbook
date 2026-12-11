// The supervisor's daily checklist: one big row per job, each ticking itself from what was saved
// that day, then the looms with no meters (tap one and pick why it did not run) and the looms that
// made much less than usual. Words come in the phone's language; icons and numbers carry the meaning.
import { useMemo, useState } from 'preact/hooks';
import { sal } from './store.js';
import { Sheet, errorText } from '../app/ui.jsx';
import { addDays, prettyDay } from '../lib/dates.js';
import { todayJobs, looms, STOPS, stopIcon, stopPatch, checkPatch } from '../lib/today.js';
import { DEL } from '../store/now.js';

const TITLE = { reading: 'jobReading', meters: 'jobMeters', attendance: 'jobAttendance', beams: 'jobBeams', design: 'jobDesign', challan: 'jobChallan' };

function jobHelp(job, t) {
  if (job.id === 'reading') return t('jobReadingHelp');
  if (job.id === 'meters') return t('jobMetersHelp', job.of);
  if (job.id === 'attendance') return t('jobAttendanceHelp', job.of);
  if (job.id === 'beams') return job.n ? t('jobBeamsHelp', { n: job.n }) : t('jobBeamsNone');
  if (job.id === 'design') return job.auto ? t('changedDone') : job.done ? t('noChange') : t('jobDesignHelp');
  return job.auto ? t('writtenDone') : job.done ? t('none') : t('jobChallanHelp');
}

export function TodayView({ ctx }) {
  const { data, today, t, toast, name } = ctx;
  const [date, setDate] = useState(today);
  const [pick, setPick] = useState(null); // the loom whose stop reason is being chosen
  const [busy, setBusy] = useState(false);
  const mayMark = ctx.canChange('sal_sheet');
  const seesBeams = ctx.can('sal_beam');
  const seesChallans = ctx.can('sal_challan') || ctx.billing;

  const jobs = useMemo(
    () => todayJobs({ days: data.days, date, machineList: data.machineList, workerList: data.workerList, beamReports: data.beamReports, challans: data.challans, seesBeams, seesChallans }),
    [data, date, seesBeams, seesChallans],
  );
  const ls = useMemo(() => looms(data.days, data.machineList, date), [data, date]);
  const idle = ls.filter((l) => !(l.meters > 0));
  const low = ls.filter((l) => l.low);
  const left = jobs.filter((j) => !j.done).length;
  const doneCount = jobs.length - left;

  const mark = (patch, change) => {
    if (!mayMark) return toast(t('noAccess'));
    setBusy(true);
    return sal
      .saveDayMark({ date, patch, change, by: name })
      .then(() => toast(t('saved')))
      .catch((e) => toast(errorText(e)))
      .finally(() => setBusy(false));
  };
  const setStop = (loom, reason) => {
    setPick(null);
    mark(stopPatch(loom.id, reason, DEL), reason ? loom.name + ' not running: ' + reason : loom.name + ' reason cleared');
  };
  const setCheck = (id, on) => mark(checkPatch(id, on, DEL), (on ? '' : 'undo ') + (id === 'design' ? 'no design change' : 'no challan'));

  return (
    <div class="page today">
      <div class="chips">
        <button class={date === addDays(today, -1) ? 'on' : ''} onClick={() => setDate(addDays(today, -1))}>{t('yesterday')}</button>
        <button class={date === today ? 'on' : ''} onClick={() => setDate(today)}>{t('today')}</button>
      </div>

      <div class={'card today-head' + (left ? '' : ' all')}>
        <div class="row">
          <div class="grow">
            <div class="today-title">{t('todayWork')}</div>
            <div class="muted small">{prettyDay(date)}</div>
          </div>
          <div class="today-count">{left ? doneCount + '/' + jobs.length : '✅'}</div>
        </div>
        <div class="bar today-bar"><i class="in" style={{ width: (jobs.length ? (doneCount * 100) / jobs.length : 0) + '%' }} /></div>
        <div class="today-left">{left ? t('leftCount', { n: left }) : t('allDone')}</div>
      </div>

      <div class="card jobs">
        {jobs.map((j) => (
          <div key={j.id} class={'job' + (j.done ? ' done' : '')}>
            <button class="job-main" onClick={() => j.tab && ctx.goTab(j.tab)}>
              <span class="job-ic">{j.icon}</span>
              <span class="grow">
                <b>{t(TITLE[j.id])}</b>
                <small>{jobHelp(j, t)}</small>
              </span>
              <span class="job-tick" aria-label={j.done ? t('done') : t('notDone')}>{j.done ? '✅' : '⭕'}</span>
            </button>
            {j.manual && mayMark && (
              <div class="job-acts">
                {j.done ? (
                  <button class="btn alt small" disabled={busy} onClick={() => setCheck(j.id, false)}>↩️ {t('undo')}</button>
                ) : (
                  <button class="btn small" disabled={busy} onClick={() => setCheck(j.id, true)}>✔️ {j.id === 'design' ? t('noChange') : t('none')}</button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div class="card">
        <h2>🛑 {t('loomsStopped')}</h2>
        {idle.length ? (
          <>
            <p class="muted small" style="margin-top:0">{t('loomsStoppedHelp')}</p>
            <div class="loom-grid">
              {idle.map((l) => (
                <button key={l.id} class={'loom' + (l.stop ? ' given' : '')} disabled={!mayMark} onClick={() => setPick(l)}>
                  <b>{l.name}</b>
                  <span class="loom-ic">{l.stop ? stopIcon(l.stop) : '❔'}</span>
                  <small>{l.stop ? t('stop_' + l.stop) : '—'}</small>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div class="empty">✅ {t('allLoomsRan')}</div>
        )}
      </div>

      {low.length > 0 && (
        <div class="card">
          <h2>📉 {t('lowMeters')}</h2>
          <p class="muted small" style="margin-top:0">{t('lowMetersHelp')}</p>
          {low.map((l) => (
            <div key={l.id} class="low-row">
              <b>{l.name}</b>
              <span class="grow" />
              <span class="chip warn">{l.meters} m</span>
              <span class="muted small">{t('usual', { m: l.usual })}</span>
            </div>
          ))}
        </div>
      )}

      {pick && (
        <Sheet title={t('whyStopped', { loom: pick.name })} onClose={() => setPick(null)}>
          <div class="reason-grid">
            {STOPS.map((s) => (
              <button key={s.id} class={'reason' + (pick.stop === s.id ? ' on' : '')} onClick={() => setStop(pick, s.id)}>
                <span class="reason-ic">{s.icon}</span>
                {t('stop_' + s.id)}
              </button>
            ))}
          </div>
          {pick.stop && (
            <button class="btn alt" style="margin-top:12px" onClick={() => setStop(pick, null)}>🗑️ {t('clear')}</button>
          )}
        </Sheet>
      )}
    </div>
  );
}
