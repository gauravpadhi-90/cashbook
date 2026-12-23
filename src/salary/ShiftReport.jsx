// The daily Shift end report: one row per loom with the day and the night shift's Shift end, a
// count of sent and missed, and a 7-day view. The same screen in the Production app (Today) and on
// the supervisor's job card (Reports); each worker gets My Shift end on his job card.
import { useMemo, useState } from 'preact/hooks';
import { shiftDay, shiftWeek, myShifts } from '../lib/shiftReport.js';
import { addDays, dayShort, timeIST, monthKey, shiftMonth, monthLabel } from '../lib/dates.js';

const STATE_ICON = { running: '✅', ok: '✅', stopped: '⛔', beran: '🧵', problem: '🔧' };

function Cell({ t, c }) {
  if (c.kind === 'sent') {
    return (
      <td class="srok">
        {c.worker} {STATE_ICON[c.state] || ''}
        <small>{timeIST(c.at)}</small>
      </td>
    );
  }
  if (c.kind === 'miss') {
    return (
      <td class="srbad">
        {t('srMissed')}
        <small>{c.who.join(', ')}</small>
      </td>
    );
  }
  if (c.kind === 'wait') return <td class="muted">{t('srNotYet')}</td>;
  return <td class="muted">–</td>;
}

export function ShiftReport({ t, entries, days, names, machines, today }) {
  const [date, setDate] = useState(today);
  const [view, setView] = useState('day');
  const now = Date.now();
  const args = { entries, days, names, machines, date, now };
  const r = useMemo(() => shiftDay(args), [entries, days, names, machines, date]);
  const w = useMemo(() => (view === 'week' ? shiftWeek(args) : null), [entries, days, names, machines, date, view]);
  return (
    <div class="shiftrep">
      <div class="row srnav">
        <button class="btn alt small" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}>◀</button>
        <b class="grow">{dayShort(date)}</b>
        <button class="btn alt small" aria-label="Next day" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}>▶</button>
      </div>
      <div class="chips">
        <button class={view === 'day' ? 'on' : ''} onClick={() => setView('day')}>{t('srDayTab')}</button>
        <button class={view === 'week' ? 'on' : ''} onClick={() => setView('week')}>{t('srWeekTab')}</button>
      </div>
      {view === 'day' ? (
        <>
          <div class="srsum">
            <div><b class="good">{r.sent}</b>{t('srSent')}</div>
            <div><b class="bad">{r.missed}</b>{t('srMissed')}</div>
            <div><b class="muted">{r.off}</b>{t('srNotRunning')}</div>
          </div>
          <div class="tscroll">
            <table class="ctable srtable">
              <thead>
                <tr><th>{t('srLoom')}</th><th>{t('srDayEnd')}</th><th>{t('srNightEnd')}</th></tr>
              </thead>
              <tbody>
                {r.rows.map((x) =>
                  x.off ? (
                    <tr key={x.id} class="sroff">
                      <td class="no">{x.name}</td>
                      <td colSpan={2} class="muted">{t('srNotRunning')}</td>
                    </tr>
                  ) : (
                    <tr key={x.id} class={x.day.kind === 'miss' || x.night.kind === 'miss' ? 'srmiss' : ''}>
                      <td class="no">{x.name}</td>
                      <Cell t={t} c={x.day} />
                      <Cell t={t} c={x.night} />
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div class="srweek" style={{ gridTemplateColumns: '3em repeat(7, minmax(0, 1fr))' }}>
            <span />
            {w.dates.map((d) => <span key={d} class="muted">{d.slice(8)}</span>)}
            {w.rows.map((x) => [
              <b key={x.id}>{x.name}</b>,
              ...x.cells.map((c, i) => (
                <span key={x.id + i} class={c.off ? 'srw-off' : c.miss === 0 ? (c.wait ? 'srw-wait' : 'srw-g') : c.n > 0 ? 'srw-h' : 'srw-r'}>
                  {c.off ? '–' : c.n}
                </span>
              )),
            ])}
          </div>
          <div class="srkey small muted">
            <span><span class="srw-g">2</span> {t('srKeyBoth')}</span>
            <span><span class="srw-h">1</span> {t('srKeyOne')}</span>
            <span><span class="srw-r">0</span> {t('srKeyNone')}</span>
          </div>
        </>
      )}
      <p class="small muted">{t('srHelp')}</p>
    </div>
  );
}

// His own days: sends from the Google script, looms from his job card's days.
export function MyShifts({ t, sends, cardDays, today, name }) {
  const [month, setMonth] = useState(monthKey(today));
  const r = useMemo(() => myShifts({ sends, cardDays, month, today }), [sends, cardDays, month, today]);
  return (
    <div class="shiftrep">
      <div class="row srnav">
        <button class="btn alt small" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>◀</button>
        <b class="grow">{name ? name + ' · ' : ''}{monthLabel(month)}</b>
        <button class="btn alt small" aria-label="Next month" disabled={month >= monthKey(today)} onClick={() => setMonth(shiftMonth(month, 1))}>▶</button>
      </div>
      <div class="srsum">
        <div><b class="good">{r.sent}</b>{t('srSent')}</div>
        <div><b class="bad">{r.missed}</b>{t('srMissed')}</div>
        <div><b class="muted">{r.off}</b>{t('srOff')}</div>
      </div>
      <table class="ctable srtable">
        <thead>
          <tr><th>{t('srDate')}</th><th>{t('srLoom')}</th><th>{t('jcShiftEnd')}</th></tr>
        </thead>
        <tbody>
          {r.rows.map((x) => (
            <tr key={x.date} class={x.kind === 'miss' ? 'srmiss' : ''}>
              <td class="dt">{dayShort(x.date)}</td>
              <td>{x.looms.length ? x.looms.join(', ') : '–'}</td>
              {x.kind === 'sent' ? (
                <td class="srok">{t('srSent')}<small>{timeIST(x.at)}</small></td>
              ) : x.kind === 'miss' ? (
                <td class="srbad">{t('srMissed')}</td>
              ) : x.kind === 'wait' ? (
                <td class="muted">{t('srNotYet')}</td>
              ) : (
                <td class="muted">{t('srOff')}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
