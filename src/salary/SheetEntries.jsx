// "Sheet entries": who typed how much in the day sheet, day by day, and when the last entry was
// made, from the change history. For the office (the history can be read with the Pay or P&L
// tick); for a login that can't read it, nothing shows. Read once when the screen opens.
import { useEffect, useState } from 'preact/hooks';
import { sal } from './store.js';
import { sheetEntries } from '../lib/sheetLog.js';
import { addDays, dayShort, shortDate, timeIST, dateOfMs } from '../lib/dates.js';

const DAYS_BACK = 14;
const SHOW_DAYS = 7;

function sheetDates(dates) {
  if (!dates.length) return '–';
  if (dates.length === 1) return shortDate(dates[0]);
  return shortDate(dates[0]) + ' to ' + shortDate(dates[dates.length - 1]);
}

export function SheetEntries({ today, desk }) {
  const [st, setSt] = useState({ ready: false, r: null, error: false });
  // On the phone it is one line; the table opens on a tap (22 Dec 2026: the table took half the screen).
  const [open, setOpen] = useState(!!desk);
  useEffect(() => {
    let live = true;
    const since = Date.parse(addDays(today, -DAYS_BACK) + 'T00:00:00+05:30');
    sal
      .recentLog(since)
      .then((logs) => live && setSt({ ready: true, r: sheetEntries(logs), error: false }))
      .catch(() => live && setSt({ ready: true, r: null, error: true }));
    return () => {
      live = false;
    };
  }, [today]);
  if (!st.ready || st.error || !st.r) return null;
  const { last, days } = st.r;
  const when = (ms) => {
    const d = dateOfMs(ms);
    return (d === today ? 'today' : d === addDays(today, -1) ? 'yesterday' : dayShort(d)) + ', ' + timeIST(ms);
  };
  const rows = days.slice(0, SHOW_DAYS);
  if (!open) {
    return (
      <button class="card sheetline" onClick={() => setOpen(true)} aria-expanded="false">
        <span class="grow">📒 {last ? <>Sheet entries: last by <b>{last.by}</b>, {when(last.at)}</> : 'No meters typed in the sheet in the last ' + DAYS_BACK + ' days.'}</span>
        {rows.length > 0 && <span class="small sheetmore">{SHOW_DAYS} days ▾</span>}
      </button>
    );
  }
  return (
    <div class={desk ? 'panel cr-sheet sheetent' : 'card sheetent'}>
      <div class="row" style="align-items:baseline;gap:8px">
        <h3 class="h3 grow" style="margin:0">📒 Sheet entries</h3>
        {desk ? <span class="small muted">last {DAYS_BACK} days</span> : <button class="linkbtn small" onClick={() => setOpen(false)}>Hide ▴</button>}
      </div>
      <p class="small" style="margin:4px 0 8px">
        {last ? <>Last entry: <b>{last.by}</b>, {when(last.at)}</> : 'No meters typed in the sheet in the last ' + DAYS_BACK + ' days.'}
      </p>
      {rows.length > 0 && (
        <div class="tscroll">
          <table class="ctable btable sheettable">
            <thead>
              <tr><th>Typed on</th><th>By</th><th class="num">Meter boxes</th><th class="num">Looms</th><th>For sheet of</th><th class="num">Attendance</th><th>Last at</th></tr>
            </thead>
            <tbody>
              {rows.flatMap((d) =>
                d.people.map((p, i) => (
                  <tr key={d.day + p.by} class={i < d.people.length - 1 ? 'cont' : ''}>
                    {i === 0 && <td class="dt" rowSpan={d.people.length}>{d.day === today ? 'Today' : dayShort(d.day)}</td>}
                    <td class="no">{p.by}</td>
                    <td class="num">{p.boxes || '–'}{p.removed ? <span class="small muted"> (−{p.removed})</span> : ''}</td>
                    <td class="num">{p.looms || '–'}</td>
                    <td>{sheetDates(p.dates)}</td>
                    <td class="num">{p.att || '–'}</td>
                    <td class="dt">{timeIST(p.last)}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
