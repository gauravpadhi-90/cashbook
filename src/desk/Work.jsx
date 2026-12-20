// The web app's production pages, made wide for a big screen: the month as a grid of every loom
// (or every worker) by day, electricity against meters, and every beam with how much is left.
// These pages read; typing stays on the phone screens (Daily sheet, Meter reading, Beam pessing),
// opened from the button on each page. Meters only, never money.
import { useMemo, useState } from 'preact/hooks';
import { dayShort, shortDate, monthKey, monthLabel, weekday } from '../lib/dates.js';
import { fmtInt } from '../lib/beams.js';
import { STOP_WORDS, stopIcon, sheetState } from '../lib/today.js';
import { monthsSince } from '../lib/deskSales.js';
import { loomGrid, workerGrid, powerMonth, beamTable } from '../lib/deskWork.js';
import { gridSheets, powerSheets, beamSheets } from '../lib/deskSheets.js';
import { DataTable, PageBar, PeriodPick, Pick, Seg, Find, Chips, excel } from './Table.jsx';
import { LEVEL } from './Home.jsx';

const firstDay = (days) => Object.keys(days || {}).sort()[0] || '';
const dd = (d) => Number(d.slice(8));
const sunday = (d) => weekday(d) === 0;

export function Wait({ data }) {
  if (data.error) return <div class="card empty">The data could not be read ({String(data.error)}). Check the safety rules in P&L › Setup.</div>;
  return <div class="card empty">Loading…</div>;
}

export function Entry({ ctx, id, label }) {
  return ctx.can(id) ? (
    <button class="btn small alt" onClick={() => ctx.go(id)}>
      ✏️ {label}
    </button>
  ) : null;
}

// ---------------------------------------------------------------- Production grid --------------
export function GridPage({ ctx }) {
  const { data, today, openPanel } = ctx;
  const months = useMemo(() => monthsSince(firstDay(data.days), today), [data.days, today]);
  const [month, setMonth] = useState(monthKey(today));
  const [by, setBy] = useState('looms');
  const g = useMemo(() => loomGrid({ days: data.days, machineList: data.machineList, month, today }), [data.days, data.machineList, month, today]);
  const wg = useMemo(() => workerGrid({ days: data.days, workerList: data.workerList, month, today }), [data.days, data.workerList, month, today]);
  // A day's sheet is due 3 days later: days not due yet, or late, are grey and never "under half".
  const states = useMemo(() => Object.fromEntries(g.dates.map((d) => [d, d > today ? 'future' : sheetState(data.days, data.machineList, d, today).state])), [g.dates, data.days, data.machineList, today]);
  if (!data.ready) return <Wait data={data} />;
  const title = 'Production ' + monthLabel(month);
  const done = g.dates.map((d, i) => (states[d] === 'complete' && g.dayTotals[i] > 0 ? g.dayTotals[i] : null)).filter((t) => t != null);
  const ranDays = done.length;
  const doneTotal = done.reduce((a, t) => a + t, 0);
  const stops = g.rows.reduce((s, r) => s + r.cells.filter((c) => c.stop).length, 0);
  const best = g.rows.reduce((b, r) => (!b || r.total > b.total ? r : b), null);
  const loomRows = g.rows.map((r) => r.ran).filter(Boolean);
  const head = (
    <tr>
      <th class="l gsticky">{by === 'looms' ? 'Loom' : 'Worker'}</th>
      {g.dates.map((d) => (
        <th key={d} class={'gday' + (sunday(d) ? ' sun' : '') + (d === today ? ' now' : '') + (states[d] === 'notdue' ? ' notdue' : states[d] === 'late' ? ' late' : '')} title={dayShort(d) + (states[d] === 'notdue' ? ': not due yet (meters come 3 days later)' : states[d] === 'late' ? ': meters late' : '')}>
          {dd(d)}
        </th>
      ))}
      <th>Total</th>
      <th>{by === 'looms' ? 'Days ran' : 'Days'}</th>
      {by === 'looms' && <th>A day</th>}
    </tr>
  );
  return (
    <>
      <PageBar onExcel={() => excel(gridSheets(g, wg, 'Tashi Creation · ' + title), title)}>
        <PeriodPick value={month} months={months} onChange={setMonth} allLabel="" />
        <Seg value={by} options={[['looms', '🧵 Looms'], ['workers', '👤 Workers']]} onChange={setBy} />
        <Entry ctx={ctx} id="sheet" label="Daily sheet" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Meters in ' + monthLabel(month), value: fmtInt(g.total) },
          { label: 'Meters a day', value: ranDays ? fmtInt(doneTotal / ranDays) : '—' },
          { label: 'Looms that ran', value: loomRows.length + ' of ' + g.rows.length },
          { label: 'Days a loom was stopped', value: fmtInt(stops), tone: stops ? 'warn' : 'good' },
          best && best.total > 0 && { label: 'Best loom', value: best.name + ' · ' + fmtInt(best.total) + ' m' },
        ]}
      />
      <div class="card wide">
        <div class="gwrap">
          <table class="dtable grid">
            <thead>{head}</thead>
            <tbody>
              {by === 'looms' &&
                g.rows.map((r) => (
                  <tr key={r.id}>
                    <td class="l gsticky">
                      <button class="linkbtn" onClick={() => openPanel({ kind: 'loom', id: r.id })}>{r.name}</button>
                    </td>
                    {r.cells.map((c) => (
                      <td key={c.date} class={'gc' + (c.stop ? ' stop' : c.low && states[c.date] === 'complete' ? ' low' : !c.m ? ' zero' : '') + (sunday(c.date) ? ' sun' : '') + (!c.stop && (states[c.date] === 'notdue' || states[c.date] === 'late') ? ' wait' : '')} title={dayShort(c.date) + ': ' + (c.m ? fmtInt(c.m) + ' m' : c.stop ? STOP_WORDS[c.stop] : 'nothing')}>
                        {c.m ? fmtInt(c.m) : c.stop ? stopIcon(c.stop) : '·'}
                      </td>
                    ))}
                    <td><b>{fmtInt(r.total)}</b></td>
                    <td>{r.ran}</td>
                    <td>{r.avg ? fmtInt(r.avg) : '—'}</td>
                  </tr>
                ))}
              {by === 'workers' &&
                wg.weavers.map((w) => (
                  <tr key={w.id}>
                    <td class="l gsticky">
                      <button class="linkbtn" onClick={() => openPanel({ kind: 'worker', id: w.id })}>{w.name}</button>
                    </td>
                    {w.cells.map((c) => (
                      <td key={c.date} class={'gc' + (!c.m ? ' zero' : '') + (sunday(c.date) ? ' sun' : '')}>
                        {c.m ? fmtInt(c.m) : '·'}
                      </td>
                    ))}
                    <td><b>{fmtInt(w.total)}</b></td>
                    <td>{w.days}</td>
                  </tr>
                ))}
            </tbody>
            {by === 'looms' && (
              <tfoot>
                <tr>
                  <td class="l gsticky">Total</td>
                  {g.dayTotals.map((t, i) => (
                    <td key={g.dates[i]} class="gc">{t ? fmtInt(t) : ''}</td>
                  ))}
                  <td>{fmtInt(g.total)}</td>
                  <td />
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        <p class="glegend muted">
          <span class="gkey low" /> under half the loom's usual day <span class="gkey stop" /> stopped (the icon says why) <span class="gkey sun" /> Sunday <span class="gkey wait" /> not final yet: meters come 3 days later (a late day's date is underlined) · click a name for its last 14 days
        </p>
      </div>
      {by === 'workers' && wg.staff.length > 0 && (
        <div class="card wide">
          <h2>Staff attendance</h2>
          <div class="gwrap">
            <table class="dtable grid">
              <thead>
                <tr>
                  <th class="l gsticky">Staff</th>
                  {wg.dates.map((d) => (
                    <th key={d} class={'gday' + (sunday(d) ? ' sun' : '')}>{dd(d)}</th>
                  ))}
                  <th>Present</th>
                  <th>Half</th>
                  <th>Absent</th>
                </tr>
              </thead>
              <tbody>
                {wg.staff.map((s) => (
                  <tr key={s.id}>
                    <td class="l gsticky">{s.name}</td>
                    {s.cells.map((c) => (
                      <td key={c.date} class={'gc att ' + (c.mark || 'none') + (sunday(c.date) ? ' sun' : '')}>{c.mark || '·'}</td>
                    ))}
                    <td>{s.present}</td>
                    <td>{s.half}</td>
                    <td class={s.absent ? 'out' : ''}>{s.absent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------- Electricity -------------------
const HOW = { reading: '', spread: 'spread', estimate: 'estimate', down: 'reading went down', none: '' };

export function PowerPage({ ctx }) {
  const { data, today } = ctx;
  const months = useMemo(() => monthsSince(firstDay(data.days), today), [data.days, today]);
  const [month, setMonth] = useState(monthKey(today));
  const p = useMemo(() => powerMonth({ days: data.days, machineList: data.machineList, month, today }), [data.days, data.machineList, month, today]);
  if (!data.ready) return <Wait data={data} />;
  const title = 'Electricity ' + monthLabel(month);
  const max = Math.max(1, ...p.rows.map((r) => r.units));
  const cols = [
    { key: 'date', label: 'Date', sort: (r) => r.date, cell: (r) => dayShort(r.date) },
    { key: 'reading', label: 'Morning reading', r: true, sort: (r) => r.reading, cell: (r) => (r.reading == null ? <span class="muted">not typed</span> : r.reading) },
    { key: 'units', label: 'Units', r: true, sort: (r) => r.units, cell: (r) => (r.units ? <b>{r.units}</b> : '—') },
    { key: 'how', label: 'How', cell: (r) => (HOW[r.how] ? <span class={'tag ' + (r.how === 'down' ? 'bad' : 'muted')}>{HOW[r.how]}</span> : '') },
    { key: 'meters', label: 'Meters', r: true, sort: (r) => r.meters, cell: (r) => (r.meters ? fmtInt(r.meters) : '—') },
    { key: 'per100', label: 'Units a 100 m', r: true, sort: (r) => r.per100, cell: (r) => (r.per100 == null ? '—' : r.per100) },
  ];
  return (
    <>
      <PageBar onExcel={() => excel(powerSheets(p, 'Tashi Creation · ' + title), title)}>
        <PeriodPick value={month} months={months} onChange={setMonth} allLabel="" />
        <Entry ctx={ctx} id="meter" label="Meter reading" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Units used', value: fmtInt(p.units) },
          { label: 'Meters woven', value: fmtInt(p.meters) },
          { label: 'Units a 100 meters', value: p.per100 == null ? '—' : p.per100 },
          { label: 'Readings typed', value: p.readings + ' of ' + p.rows.length + ' days', tone: p.readings < p.rows.length - 1 ? 'warn' : 'good' },
          p.estimated > 0 && { label: 'Days estimated', value: p.estimated, tone: 'warn' },
        ]}
      />
      <div class="card wide">
        <h2>Units each day</h2>
        <div class="ubars">
          {p.rows.map((r) => (
            <div class={'ub' + (r.how === 'estimate' ? ' est' : '')} key={r.date} title={dayShort(r.date) + ': ' + r.units + ' units' + (HOW[r.how] ? ' (' + HOW[r.how] + ')' : '')}>
              <small class="ub-v">{r.units ? Math.round(r.units) : ''}</small>
              <i style={{ height: Math.round((r.units * 130) / max) + 'px' }} />
              <small>{dd(r.date)}</small>
            </div>
          ))}
        </div>
      </div>
      <div class="card wide">
        <DataTable cols={cols} rows={[...p.rows].reverse()} foot={{ date: 'Total', units: fmtInt(p.units), meters: fmtInt(p.meters), per100: p.per100 == null ? '' : p.per100 }} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Beams ------------------------
const STATE_TAG = { done: ['muted', 'Beran'], replaced: ['muted', 'Replaced'] };

export function BeamPage({ ctx }) {
  const { data, today, openPanel } = ctx;
  const months = useMemo(() => monthsSince((data.beams || []).reduce((m, b) => (!m || b.date < m ? b.date : m), ''), today), [data.beams, today]);
  const [state, setState] = useState('running');
  const [machine, setMachine] = useState('');
  const [month, setMonth] = useState('all');
  const [q, setQ] = useState('');
  const rows = useMemo(
    () => beamTable({ beams: data.beams, days: data.days, today, workerList: data.workerList, machineList: data.machineList, state, machine, month: month === 'all' ? '' : month, q }),
    [data.beams, data.days, today, data.workerList, data.machineList, state, machine, month, q],
  );
  const all = useMemo(() => beamTable({ beams: data.beams, days: data.days, today, workerList: data.workerList, machineList: data.machineList, state: 'all' }), [data.beams, data.days, today, data.workerList, data.machineList]);
  if (!data.ready) return <Wait data={data} />;
  const now = monthKey(today);
  const onLooms = all.filter((r) => r.running);
  const soon = onLooms.filter((r) => r.level === 'due' || r.level === 'soon').length;
  const passed = all.filter((r) => monthKey(r.date) === now).length;
  const beran = all.filter((r) => r.beranOn && monthKey(r.beranOn) === now).length;
  const looms = [['', 'All looms'], ...[...data.machineList].sort((a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true })).map((m) => [m.id, m.name])];
  const title = 'Beams · ' + (state === 'running' ? 'on the looms' : state === 'beran' ? 'beran' : 'all') + (month !== 'all' ? ' · ' + monthLabel(month) : '');
  const cols = [
    { key: 'date', label: 'Pessing', sort: (r) => r.date, cell: (r) => shortDate(r.date) },
    { key: 'loom', label: 'Loom', sort: (r) => r.loom, cell: (r) => <b>{r.loom}</b> },
    { key: 'slot', label: 'Beam', sort: (r) => r.slot, cell: (r) => r.slot },
    { key: 'quality', label: 'Quality', sort: (r) => r.quality, cell: (r) => r.quality || '—' },
    { key: 'beamNo', label: 'Beam no.', sort: (r) => r.beamNo, cell: (r) => r.beamNo || '—' },
    { key: 'length', label: 'Beam m', r: true, sort: (r) => r.length, cell: (r) => (r.length ? fmtInt(r.length) : '—') },
    { key: 'woven', label: 'Woven m', r: true, sort: (r) => r.woven, cell: (r) => fmtInt(r.woven) },
    {
      key: 'pct',
      label: 'Used',
      sort: (r) => r.pct,
      cell: (r) =>
        r.pct == null ? (
          <span class="muted">—</span>
        ) : (
          <span class="used">
            <span class="hbar"><i style={{ width: r.pct + '%' }} /></span>
            {r.pct}%
          </span>
        ),
    },
    {
      key: 'left',
      label: 'Beran',
      sort: (r) => (r.running ? r.daysLeft ?? 999 : r.beranOn ? -1 : -2),
      cell: (r) =>
        r.running ? (
          <span class={'lvl ' + LEVEL[r.level].tone} title={r.left != null ? fmtInt(r.left) + ' m left' : ''}>
            {r.level === 'due' ? 'Any time now' : r.daysLeft != null ? 'In ' + r.daysLeft + (r.daysLeft === 1 ? ' day' : ' days') + ' · ' + shortDate(r.finish) : LEVEL[r.level].word}
          </span>
        ) : r.beranOn ? (
          <span class="lvl muted">{shortDate(r.beranOn)} · {r.days} days</span>
        ) : (
          <span class={'lvl ' + STATE_TAG.replaced[0]}>{STATE_TAG.replaced[1]}</span>
        ),
    },
    { key: 'passer', label: 'Pessing by', sort: (r) => r.passer, cell: (r) => (r.pasrami ? <span title={r.remark}>{r.passer || '—'} · <b>Pasrami</b></span> : r.passer || '—') },
  ];
  return (
    <>
      <PageBar onExcel={() => excel(beamSheets(rows, 'Tashi Creation · ' + title), title)}>
        <Seg value={state} options={[['running', 'On the looms'], ['beran', 'Beran'], ['all', 'All']]} onChange={setState} />
        <Pick value={machine} options={looms} onChange={setMachine} label="Loom" />
        <PeriodPick value={month} months={months} onChange={setMonth} allLabel="Any month" />
        <Find value={q} onChange={setQ} placeholder="Quality, beam no., worker…" />
        <Entry ctx={ctx} id="beams" label="Beam pessing" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Beams on the looms', value: fmtInt(onLooms.length) },
          { label: 'Beran within 3 days', value: fmtInt(soon), tone: soon ? 'bad' : 'good' },
          { label: 'Pessing in ' + monthLabel(now), value: fmtInt(passed) },
          { label: 'Beran in ' + monthLabel(now), value: fmtInt(beran) },
        ]}
      />
      <div class="card wide">
        <DataTable
          cols={cols}
          rows={rows}
          onRow={(r) => openPanel({ kind: 'loom', id: r.machineId })}
          rowClass={(r) => (r.running && (r.level === 'due' || r.level === 'soon') ? 'late' : '')}
          empty="No beams for these filters."
        />
      </div>
      <p class="muted noprint">Days left come from the beam meters typed at pessing and the loom's usual day, so they are a guide, not exact.</p>
    </>
  );
}
