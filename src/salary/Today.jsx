// The supervisor's daily checklist: one big row per job, each ticking itself from what was saved
// that day, then the looms that made much less than usual. (No "Looms with no meters" card: meters
// are typed every 1 or 2 days, his choice, 18 Dec.) Words come in the phone's language; icons and numbers carry the meaning.
import { useMemo, useState } from 'preact/hooks';
import { sal } from './store.js';
import { errorText } from '../app/ui.jsx';
import { addDays, prettyDay, shortDate } from '../lib/dates.js';
import { todayJobs, looms, checkPatch, sheetDueUpTo } from '../lib/today.js';
import { DEL } from '../store/now.js';
import { SheetEntries } from './SheetEntries.jsx';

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
  const [busy, setBusy] = useState(false);
  const mayMark = ctx.canChange('sal_sheet');
  const seesBeams = ctx.can('sal_beam');
  const seesChallans = ctx.can('sal_challan') || ctx.billing;

  // Meters come days late: the sheet due on this date is the one 3 days before it.
  const sheetDate = sheetDueUpTo(date);
  const jobs = useMemo(
    () => todayJobs({ days: data.days, date, sheetDate, machineList: data.machineList, workerList: data.workerList, beamReports: data.beamReports, challans: data.challans, seesBeams, seesChallans }),
    [data, date, sheetDate, seesBeams, seesChallans],
  );
  const ls = useMemo(() => looms(data.days, data.machineList, sheetDate), [data, sheetDate]);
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
  const setCheck = (id, on) => mark(checkPatch(id, on, DEL), (on ? '' : 'undo ') + (id === 'design' ? 'no design change' : 'no challan'));

  return (
    <div class="page today">
      <SheetEntries today={today} />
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
                <small>{j.date ? shortDate(j.date) + ' · ' : ''}{jobHelp(j, t)}</small>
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

      {low.length > 0 && (
        <div class="card">
          <h2>📉 {t('lowMeters')} · {shortDate(sheetDate)}</h2>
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

    </div>
  );
}
