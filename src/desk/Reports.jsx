// The web app's reports: wide tables made for a big screen, each with Print and Excel.
// Meters and counts only, never money, so they follow the same ticks as the daily sheet and beams.
import { useMemo, useState } from 'preact/hooks';
import { addDays, dayShort, shortDate, monthKey, shiftMonth, monthLabel, lastDayOfMonth } from '../lib/dates.js';
import { fmtInt } from '../lib/beams.js';
import { STOP_WORDS, stopIcon } from '../lib/today.js';
import { beamForecast, forecastText } from '../lib/forecast.js';
import { weekOf, production, change, scorecard, unbilledAgeing } from '../lib/weekly.js';
import { productionSheets, scorecardSheets, forecastSheets, unbilledSheets } from '../lib/deskSheets.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { LEVEL } from './Home.jsx';

// The bar over every report: the period, ‹ › to move it, Print and Excel.
function ReportBar({ label, onBack, onNext, nextOff, onExcel }) {
  return (
    <div class="rbar noprint">
      {onBack && <button class="menu-btn" onClick={onBack} aria-label="Before">‹</button>}
      <b class="rb-label">{label}</b>
      {onNext && <button class="menu-btn" onClick={onNext} disabled={nextOff} aria-label="After">›</button>}
      <span class="grow" />
      <button class="btn small alt" onClick={() => window.print()}>🖨️ Print</button>
      <button class="btn small" onClick={onExcel}>⬇️ Excel</button>
    </div>
  );
}

const excel = (sheets, name) => shareOrDownload(buildXlsx(sheets), name.replace(/[\\/:*?"<>|]+/g, ' ') + '.xlsx', XLSX_MIME);

function Change({ now, before }) {
  const c = change(now, before);
  if (c === null) return <span class="muted">—</span>;
  return <span class={c >= 0 ? 'in' : 'out'}>{(c >= 0 ? '▲ ' : '▼ ') + Math.abs(c) + '%'}</span>;
}

function NoData({ data }) {
  if (data.error) return <div class="card empty">The data could not be read ({String(data.error)}). Check the safety rules in P&L › Setup.</div>;
  return <div class="card empty">Loading…</div>;
}

// ---- Weekly production: every loom by day, by design and by worker, against the week before ----
export function WeekReport({ ctx }) {
  const { data, today } = ctx;
  const [from, setFrom] = useState(weekOf(today).from);
  const to = addDays(from, 6);
  const p = useMemo(() => production({ ...data, from, to, today }), [data, from, today]);
  const before = useMemo(() => production({ ...data, from: addDays(from, -7), to: addDays(from, -1), today }), [data, from, today]);
  // This week against the same days last week while it is still running.
  const sameDays = useMemo(() => production({ ...data, from: addDays(from, -7), to: addDays(p.to, -7), today }), [data, from, p.to]);
  if (!data.ready) return <NoData data={data} />;
  const running = to > today;
  const title = 'Production ' + shortDate(from) + ' to ' + shortDate(to);
  const prevLoom = Object.fromEntries((running ? sameDays : before).looms.map((l) => [l.id, l.total]));
  const best = p.looms.reduce((b, l) => (l.total > (b ? b.total : 0) ? l : b), null);
  const stopped = p.looms.filter((l) => Object.keys(l.stops).length);

  return (
    <>
      <ReportBar
        label={shortDate(from) + ' – ' + shortDate(to)}
        onBack={() => setFrom(addDays(from, -7))}
        onNext={() => setFrom(addDays(from, 7))}
        nextOff={addDays(from, 7) > today}
        onExcel={() => excel(productionSheets(p, title), title)}
      />
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <div class="dtiles">
        <div class="dtile"><span class="dt-label">Meters this week{running ? ' so far' : ''}</span><b class="dt-value">{fmtInt(p.total)}</b><small class="dt-sub"><Change now={p.total} before={running ? sameDays.total : before.total} /> against {running ? 'the same days last week' : 'last week'}</small></div>
        <div class="dtile"><span class="dt-label">Meters a day</span><b class="dt-value">{p.dates.length ? fmtInt(p.total / p.dates.length) : 0}</b><small class="dt-sub">over {p.dates.length} days</small></div>
        <div class="dtile"><span class="dt-label">Best loom</span><b class="dt-value">{best ? best.name : '—'}</b><small class="dt-sub">{best ? fmtInt(best.total) + ' m' : ''}</small></div>
        <div class="dtile"><span class="dt-label">Looms that stopped</span><b class="dt-value">{stopped.length}</b><small class="dt-sub">{stopped.length ? 'see the last column' : 'none this week'}</small></div>
      </div>

      <div class="card wide">
        <h2>Meters by loom and day</h2>
        <div class="tscroll">
          <table class="dtable">
            <thead>
              <tr>
                <th class="l">Loom</th>
                {p.dates.map((d) => <th key={d}>{dayShort(d)}</th>)}
                <th>Total</th>
                <th>{running ? 'Same days last week' : 'Last week'}</th>
                <th class="l">Stopped</th>
              </tr>
            </thead>
            <tbody>
              {p.looms.map((l) => (
                <tr key={l.id}>
                  <td class="l"><b>{l.name}</b></td>
                  {l.byDay.map((m, i) => <td key={i} class={m ? '' : 'zero'}>{m ? fmtInt(m) : '–'}</td>)}
                  <td><b>{fmtInt(l.total)}</b></td>
                  <td><Change now={l.total} before={prevLoom[l.id]} /></td>
                  <td class="l small">{Object.entries(l.stops).map(([r, n]) => stopIcon(r) + ' ' + STOP_WORDS[r] + (n > 1 ? ' ×' + n : '')).join(' · ')}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td class="l">Total</td>
                {p.dayTotals.map((m, i) => <td key={i}>{fmtInt(m)}</td>)}
                <td>{fmtInt(p.total)}</td>
                <td><Change now={p.total} before={running ? sameDays.total : before.total} /></td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
        {!p.dates.length && <div class="empty">This week hasn't started yet.</div>}
      </div>

      <div class="dgrid">
        <div class="card">
          <h2>By design</h2>
          <table class="dtable">
            <thead><tr><th class="l">Design</th><th>Meters</th><th>Share</th></tr></thead>
            <tbody>
              {p.designs.map((d) => (
                <tr key={d.id}>
                  <td class="l">{d.name}</td>
                  <td>{fmtInt(d.meters)}</td>
                  <td>{p.total ? Math.round((d.meters * 100) / p.total) + '%' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!p.designs.length && <div class="empty">No meters this week.</div>}
        </div>
        <div class="card">
          <h2>By worker</h2>
          <table class="dtable">
            <thead><tr><th class="l">Worker</th><th>Meters</th><th>Days</th></tr></thead>
            <tbody>
              {p.workers.map((w) => (
                <tr key={w.id}>
                  <td class="l">{w.name}</td>
                  <td>{fmtInt(w.meters)}</td>
                  <td>{w.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!p.workers.length && <div class="empty">No meters this week.</div>}
        </div>
      </div>
    </>
  );
}

// ---- Worker scorecard: each loom worker's month, best first, and the staff's attendance ----
export function WorkersReport({ ctx }) {
  const { data, today } = ctx;
  const [month, setMonth] = useState(monthKey(today));
  const s = useMemo(() => scorecard({ ...data, from: month + '-01', to: lastDayOfMonth(month), today }), [data, month, today]);
  if (!data.ready) return <NoData data={data} />;
  const title = 'Worker scorecard ' + monthLabel(month);
  const top = s.weavers.length ? s.weavers[0].meters : 1;
  return (
    <>
      <ReportBar
        label={monthLabel(month)}
        onBack={() => setMonth(shiftMonth(month, -1))}
        onNext={() => setMonth(shiftMonth(month, 1))}
        nextOff={month >= monthKey(today)}
        onExcel={() => excel(scorecardSheets(s, title), title)}
      />
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <div class="card wide">
        <h2>Loom workers</h2>
        <p class="small muted" style="margin-top:0">Meters from the daily sheet. Meters a day counts only the days each one ran a loom. Average: {fmtInt(s.avgPerDay)} m a day.</p>
        <div class="tscroll">
          <table class="dtable">
            <thead>
              <tr>
                <th>#</th>
                <th class="l">Worker</th>
                <th class="l barcol">Meters</th>
                <th>Days</th>
                <th>Meters a day</th>
                <th class="l">Looms</th>
              </tr>
            </thead>
            <tbody>
              {s.weavers.map((r, i) => (
                <tr key={r.id}>
                  <td>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td>
                  <td class="l"><b>{r.name}</b></td>
                  <td class="l barcol">
                    <span class="hbar"><i style={{ width: (r.meters * 100) / top + '%' }} /></span> {fmtInt(r.meters)}
                  </td>
                  <td>{r.days}</td>
                  <td>
                    <span class={s.avgPerDay && r.perDay < s.avgPerDay * 0.8 ? 'out' : s.avgPerDay && r.perDay > s.avgPerDay * 1.1 ? 'in' : ''}>{fmtInt(r.perDay)}</span>
                  </td>
                  <td class="l small">{r.looms.slice(0, 3).map((l) => l.name).join(', ')}{r.looms.length > 3 ? ' +' + (r.looms.length - 3) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!s.weavers.length && <div class="empty">No meters on the sheet in {monthLabel(month)}.</div>}
        <p class="small muted">Green: well above the average a day. Red: well below it, worth a word.</p>
      </div>
      {s.staff.length > 0 && (
        <div class="card">
          <h2>Staff attendance</h2>
          <table class="dtable">
            <thead><tr><th class="l">Staff</th><th>Present</th><th>Half day</th><th>Absent</th></tr></thead>
            <tbody>
              {s.staff.map((r) => (
                <tr key={r.id}>
                  <td class="l">{r.name}</td>
                  <td>{r.present}</td>
                  <td>{r.half}</td>
                  <td class={r.absent ? 'out' : ''}>{r.absent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---- Beams finishing: every running beam, soonest first ----
export function BeamsReport({ ctx }) {
  const { data, today, go } = ctx;
  const list = useMemo(() => beamForecast({ beams: data.beams, days: data.days, machineList: data.machineList, beamQualities: data.beamQualities, today }), [data, today]);
  if (!data.ready) return <NoData data={data} />;
  const title = 'Beams finishing ' + shortDate(today);
  const words = (f) => forecastText(f, dayShort);
  return (
    <>
      <ReportBar label={'As of ' + dayShort(today)} onExcel={() => excel(forecastSheets(list, title, words), title)} />
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <div class="card wide">
        <p class="small muted" style="margin-top:0">
          Meters left = the beam's meters (typed at passing) − the meters woven on that loom since. Days left = meters left ÷ the loom's usual day. A guide: yarn shrinks a little in weaving.
        </p>
        <div class="tscroll">
          <table class="dtable">
            <thead>
              <tr>
                <th class="l">When</th>
                <th class="l">Loom</th>
                <th class="l">Beam</th>
                <th>Beam no.</th>
                <th>Beam meters</th>
                <th>Woven</th>
                <th>Left</th>
                <th>A day</th>
                <th>Days left</th>
                <th class="l">Finish by</th>
              </tr>
            </thead>
            <tbody>
              {list.map((f) => (
                <tr key={f.beamId}>
                  <td class="l"><span class={'lvl ' + LEVEL[f.level].tone}>{LEVEL[f.level].word}</span></td>
                  <td class="l"><b>{f.machineName}</b></td>
                  <td class="l">{f.name}</td>
                  <td>{f.beamNo || '–'}</td>
                  <td>{f.total ? fmtInt(f.total) : <span class="muted">not typed</span>}</td>
                  <td>{fmtInt(f.woven)}</td>
                  <td><b>{f.left === null ? '–' : fmtInt(f.left)}</b></td>
                  <td>{f.perDay ? fmtInt(f.perDay) : '–'}</td>
                  <td>{f.daysLeft === null ? '–' : f.daysLeft}</td>
                  <td class="l">{f.finish ? dayShort(f.finish) : f.level === 'unknown' ? words(f) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length && (
          <div class="empty">
            No running beams. They show once passings are saved. <button class="linkbtn" onClick={() => go('beams')}>Open Beams ›</button>
          </div>
        )}
      </div>
    </>
  );
}

// ---- Challans not billed: oldest first, and by party ----
export function UnbilledReport({ ctx }) {
  const { data, today, go } = ctx;
  const u = useMemo(() => unbilledAgeing(data.challans, today), [data, today]);
  if (!data.ready) return <NoData data={data} />;
  const title = 'Challans not billed ' + shortDate(today);
  return (
    <>
      <ReportBar label={'As of ' + dayShort(today)} onExcel={() => excel(unbilledSheets(u, title), title)} />
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <div class="dtiles">
        <div class="dtile"><span class="dt-label">Challans not billed</span><b class="dt-value">{u.list.length}</b><small class="dt-sub">{fmtInt(u.sarees)} sarees</small></div>
        <div class={'dtile' + (u.over15 ? ' bad' : '')}><span class="dt-label">Waiting more than 15 days</span><b class="dt-value">{u.over15}</b><small class="dt-sub">bill these first</small></div>
        <div class="dtile"><span class="dt-label">Parties to bill</span><b class="dt-value">{u.parties.length}</b></div>
      </div>
      <div class="dgrid">
        <div class="card">
          <h2>By party</h2>
          <table class="dtable">
            <thead><tr><th class="l">Party</th><th>Challans</th><th>Sarees</th><th>Oldest</th></tr></thead>
            <tbody>
              {u.parties.map((p) => (
                <tr key={p.party}>
                  <td class="l"><b>{p.party}</b></td>
                  <td>{p.challans}</td>
                  <td>{fmtInt(p.sarees)}</td>
                  <td class={p.waited > 15 ? 'out' : ''}>{p.waited} days</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!u.parties.length && <div class="empty">Every challan is billed. 🎉</div>}
        </div>
        <div class="card">
          <div class="chead">
            <h2>Every challan, oldest first</h2>
            <button class="linkbtn noprint" onClick={() => go('challan')}>Open Challans ›</button>
          </div>
          <table class="dtable">
            <thead><tr><th class="l">Challan</th><th class="l">Date</th><th class="l">Party</th><th>Sarees</th><th>Days</th></tr></thead>
            <tbody>
              {u.list.map((c) => (
                <tr key={c.id}>
                  <td class="l">{c.no}</td>
                  <td class="l">{shortDate(c.date)}</td>
                  <td class="l">{c.party}</td>
                  <td>{fmtInt(c.sarees)}</td>
                  <td class={c.waited > 15 ? 'out' : ''}>{c.waited}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
