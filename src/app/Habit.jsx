import { useState } from 'preact/hooks';
import { streaks, monthStats, monthGrid, dayStatus, rupees, closingOn, compareCash } from '../lib/ledger.js';
import { dayNumber, monthKey, shiftMonth, monthLabel, prettyDay, timeIST } from '../lib/dates.js';
import { Result, Denoms, FixCard } from './Close.jsx';

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function Detail({ ctx, date, status }) {
  const { data } = ctx;
  const rec = data.days[date];
  if (rec && rec.countedAt) {
    const cmp = compareCash(rec.counted, rec.expected);
    const now = closingOn(data.entries, data.settings, date);
    return (
      <div>
        <div class="card">
          <b>{prettyDay(date)}</b>
          <div class="small muted">Counted at {timeIST(rec.countedAt)}{rec.by ? ' by ' + rec.by : ''}</div>
          <div style="margin-top:10px"><Result counted={rec.counted} expected={rec.expected} diff={cmp.diff} state={cmp.state} /></div>
          <Denoms record={rec} />
          {rec.noExpense && <p class="small muted">No cash expense that day (confirmed).</p>}
          {rec.expected !== now && <p class="small muted">Entries changed after the count. The book now shows {rupees(now)}.</p>}
        </div>
        <FixCard ctx={ctx} date={date} record={rec} />
      </div>
    );
  }
  return (
    <div class="card">
      <b>{prettyDay(date)}</b>
      <p class="small muted" style="margin-bottom:0">
        {status === 'pending' ? "Not counted yet. Count today's cash in the Count tab."
          : status === 'missed' ? 'Missed. A day can only be counted live, on the same day.'
          : status === 'future' ? 'This day has not come yet.'
          : 'This was before the cashbook started.'}
      </p>
    </div>
  );
}

export function Habit({ ctx }) {
  const { data, today } = ctx;
  const { days, settings } = data;
  const [month, setMonth] = useState(monthKey(today));
  const [pick, setPick] = useState(null);
  const s = streaks(days, today, settings.startDate);
  const m = monthStats(days, month, today, settings.startDate);
  const cells = monthGrid(month);
  const canNext = month < monthKey(today);
  const canPrev = month > monthKey(settings.startDate);

  return (
    <div class="page">
      <h2>Daily cash match habit</h2>
      <div class="stats">
        <div class="stat"><div class="n">{s.current} 🔥</div><div class="l">Current streak</div></div>
        <div class="stat"><div class="n">{s.best}</div><div class="l">Best streak</div></div>
        <div class="stat"><div class="n">{s.perfect}</div><div class="l">Perfect matches</div></div>
      </div>

      <div class="card">
        <div class="datebar">
          <button disabled={!canPrev} onClick={() => { setMonth(shiftMonth(month, -1)); setPick(null); }}>‹</button>
          <div class="mid">{monthLabel(month)}</div>
          <button disabled={!canNext} onClick={() => { setMonth(shiftMonth(month, 1)); setPick(null); }}>›</button>
        </div>
        <div class="cal">
          {WEEK.map((w, i) => <div class="h" key={'h' + i}>{w}</div>)}
          {cells.map((date, i) => {
            if (!date) return <div class="blank" key={'b' + i} />;
            const st = dayStatus(date, days, today, settings.startDate);
            return (
              <button key={date} class={st + (date === today ? ' today' : '')} onClick={() => setPick(date)}>
                {dayNumber(date)}
              </button>
            );
          })}
        </div>
        <div class="legend">
          <span><i style="background:var(--good)" />Matched</span>
          <span><i style="background:var(--warn)" />Counted, difference</span>
          <span><i style="background:#f6c6cb" />Missed</span>
          <span><i style="border:2px solid var(--accent)" />Open today</span>
        </div>
        <p class="small muted" style="margin-bottom:0">This month: {m.counted} counted, {m.perfect} matched, {m.missed} missed.</p>
      </div>

      {pick && <Detail ctx={ctx} date={pick} status={dayStatus(pick, days, today, settings.startDate)} />}
    </div>
  );
}
