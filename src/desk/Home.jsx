// Home of the big-screen web app: the day at a glance. Big numbers first, then today's checklist,
// the beams finishing soon, every loom, and the week so far. Each part shows only when this login
// may see it; a tap opens the full screen.
import { useMemo, useState } from 'preact/hooks';
import { addDays, dayShort, shortDate } from '../lib/dates.js';
import { todayJobs, looms, stopIcon, STOP_WORDS } from '../lib/today.js';
import { openReports, fmtInt } from '../lib/beams.js';
import { beamForecast, forecastText } from '../lib/forecast.js';
import { weekOf, production, change, unbilledAgeing } from '../lib/weekly.js';
import { closingOn, isCounted, rupees, UNITS } from '../lib/ledger.js';
import { words, storedLang } from '../lib/i18n.js';

const JOB_WORD = { reading: 'jobReading', meters: 'jobMeters', attendance: 'jobAttendance', beams: 'jobBeams', design: 'jobDesign', challan: 'jobChallan' };
// Where a checklist job opens in the web app's menu.
const JOB_ITEM = { meter: 'meter', sheet: 'sheet', beams: 'beams', more: 'smore', challan: 'challan' };
export const LEVEL = {
  due: { word: 'Any time now', tone: 'bad' },
  soon: { word: 'In 3 days', tone: 'bad' },
  week: { word: 'This week', tone: 'warn' },
  ok: { word: 'Later', tone: 'ok' },
  unknown: { word: 'Not known', tone: 'muted' },
};

function Tile({ icon, label, value, sub, tone = '', onClick }) {
  return (
    <button class={'dtile ' + tone} onClick={onClick} disabled={!onClick}>
      <span class="dt-ic">{icon}</span>
      <span class="dt-label">{label}</span>
      <b class="dt-value">{value}</b>
      {sub && <small class="dt-sub">{sub}</small>}
    </button>
  );
}

// "2 stopped · 3 not filled yet", or "All running".
function loomSub(list) {
  if (!list.length) return 'No looms added yet';
  const stopped = list.filter((l) => !(l.meters > 0) && l.stop).length;
  const empty = list.filter((l) => !(l.meters > 0) && !l.stop).length;
  if (!stopped && !empty) return 'All running';
  return [stopped && stopped + ' stopped', empty && empty + ' not filled yet'].filter(Boolean).join(' · ');
}

function hello() {
  const h = Number(new Date(Date.now() + 330 * 60000).toISOString().slice(11, 13));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function HomeView({ ctx }) {
  const { data, today, go, can, access } = ctx;
  const t = useMemo(() => words(storedLang()), []);
  const yesterday = addDays(today, -1);
  const [loomDay, setLoomDay] = useState('');
  const seesSheet = can('sheet');
  const seesBeams = can('beams');
  const seesBill = can('r-unbilled');

  const loomList = useMemo(() => (seesSheet ? looms(data.days, data.machineList, today) : []), [data, today]);
  const ranToday = loomList.filter((l) => l.meters > 0).length;
  // Early in the day nothing is on the sheet yet: the looms show yesterday until today's first meters.
  const day = loomDay || (ranToday ? today : yesterday);
  const dayLooms = useMemo(() => (day === today ? loomList : seesSheet ? looms(data.days, data.machineList, day) : []), [day, loomList, data]);

  const jobs = useMemo(
    () =>
      seesSheet
        ? todayJobs({ days: data.days, date: today, machineList: data.machineList, workerList: data.workerList, beamReports: data.beamReports, challans: data.challans, seesBeams, seesChallans: can('challan') })
        : [],
    [data, today],
  );
  const forecast = useMemo(() => (seesBeams ? beamForecast({ beams: data.beams, days: data.days, machineList: data.machineList, beamQualities: data.beamQualities, today }) : []), [data, today]);
  const soon = forecast.filter((f) => f.level === 'due' || f.level === 'soon');
  const toCheck = seesBeams ? openReports(data.beamReports).length : 0;
  const unbilled = useMemo(() => (seesBill ? unbilledAgeing(data.challans, today) : null), [data, today]);

  const week = weekOf(today);
  const thisWeek = useMemo(() => (seesSheet ? production({ ...data, from: week.from, to: week.to, today }) : null), [data, today]);
  // The same days of last week, to compare like with like.
  const lastWeek = useMemo(() => (seesSheet ? production({ ...data, from: addDays(week.from, -7), to: addDays(today, -7), today }) : null), [data, today]);
  const fullLast = useMemo(() => (seesSheet ? production({ ...data, from: addDays(week.from, -7), to: addDays(week.to, -7), today }) : null), [data, today]);

  const cash = ['jacquard', 'viscose']
    .filter((u) => access.can('cash_' + u))
    .map((u) => {
      const b = data.cash[u];
      if (!b || !b.ready || b.error || !b.settings) return null;
      const entries = (b.entries || []).filter((e) => !e.deleted);
      return { unit: u, name: UNITS[u].name, amount: closingOn(entries, b.settings, today), counted: isCounted(b.days || {}, today) };
    })
    .filter(Boolean);

  const metersYday = useMemo(() => (seesSheet ? looms(data.days, data.machineList, yesterday).reduce((s, l) => s + l.meters, 0) : 0), [data, yesterday]);

  if (!data.ready && access.sees('sal_')) return <div class="card empty">Loading the factory's data…</div>;

  const left = jobs.filter((j) => !j.done).length;
  const metersToday = loomList.reduce((s, l) => s + l.meters, 0);
  const wk = thisWeek && lastWeek ? change(thisWeek.total, lastWeek.total) : null;
  const maxDay = thisWeek && fullLast ? Math.max(1, ...thisWeek.dayTotals, ...fullLast.dayTotals) : 1;

  return (
    <div class="home">
      <p class="hello">
        {hello()}. {seesSheet ? (left ? left + ' of today’s ' + jobs.length + ' jobs are still open.' : 'Today’s jobs are all done.') : ''}
      </p>

      <div class="dtiles">
        {seesSheet && <Tile icon="📏" label="Meters today" value={fmtInt(metersToday)} sub={'Yesterday ' + fmtInt(metersYday) + ' m'} onClick={() => go('sheet')} />}
        {seesSheet && (
          <Tile icon="🧵" label="Looms running today" value={ranToday + ' / ' + loomList.length} sub={loomSub(loomList)} tone={!loomList.length ? '' : ranToday < loomList.length ? 'warn' : 'good'} onClick={() => go('sheet')} />
        )}
        {seesSheet && thisWeek && (
          <Tile icon="📈" label="This week so far" value={fmtInt(thisWeek.total) + ' m'} sub={wk === null ? 'Nothing to compare with yet' : (wk >= 0 ? '▲ ' : '▼ ') + Math.abs(wk) + '% against last week'} tone={wk === null ? '' : wk >= 0 ? 'good' : 'bad'} onClick={() => go('r-week')} />
        )}
        {seesBeams && <Tile icon="📸" label="Beam reports to check" value={toCheck} sub={toCheck ? 'Waiting for the supervisor' : 'None waiting'} tone={toCheck ? 'warn' : 'good'} onClick={() => go('beams')} />}
        {seesBeams && <Tile icon="⏳" label="Beams finishing in 3 days" value={soon.length} sub={soon.length ? 'Get the next beams ready' : 'None soon'} tone={soon.length ? 'bad' : 'good'} onClick={() => go('r-beams')} />}
        {unbilled && (
          <Tile icon="🧾" label="Challans not billed" value={unbilled.list.length} sub={unbilled.over15 ? unbilled.over15 + ' waiting more than 15 days' : fmtInt(unbilled.sarees) + ' sarees'} tone={unbilled.over15 ? 'bad' : ''} onClick={() => go('r-unbilled')} />
        )}
        {cash.map((c) => (
          <Tile key={c.unit} icon="💵" label={'Cash in hand · ' + c.name} value={rupees(c.amount)} sub={c.counted ? 'Counted today ✅' : 'Not counted today'} tone={c.counted ? '' : 'warn'} onClick={() => go('book')} />
        ))}
      </div>

      <div class="dgrid">
        {seesSheet && (
          <div class="card">
            <div class="chead">
              <h2>✅ Today's jobs</h2>
              <button class="linkbtn" onClick={() => go('today')}>Open ›</button>
            </div>
            <div class="bar today-bar"><i class="in" style={{ width: (jobs.length ? ((jobs.length - left) * 100) / jobs.length : 0) + '%' }} /></div>
            {jobs.map((j) => (
              <button key={j.id} class={'drow' + (j.done ? ' done' : '')} onClick={() => go(JOB_ITEM[j.tab] || 'today')}>
                <span class="dr-ic">{j.icon}</span>
                <span class="grow">
                  <b>{t(JOB_WORD[j.id])}</b>
                  {j.of && <small> · {j.of.done} of {j.of.all}</small>}
                  {typeof j.n === 'number' && j.n > 0 && <small> · {j.n} waiting</small>}
                </span>
                <span>{j.done ? '✅' : '⭕'}</span>
              </button>
            ))}
          </div>
        )}

        {seesBeams && (
          <div class="card">
            <div class="chead">
              <h2>⏳ Beams finishing next</h2>
              <button class="linkbtn" onClick={() => go('r-beams')}>All beams ›</button>
            </div>
            {!forecast.length && <div class="empty">No running beams yet. They show once passings are saved in Beams.</div>}
            {forecast.slice(0, 7).map((f) => (
              <div class="drow" key={f.beamId}>
                <span class={'lvl ' + LEVEL[f.level].tone}>{LEVEL[f.level].word}</span>
                <span class="grow">
                  <b>{f.machineName}</b> · {f.name}
                  {f.beamNo ? ' No. ' + f.beamNo : ''}
                  <small class="muted"> · {forecastText(f, dayShort)}</small>
                </span>
                {f.left !== null && <span class="small">{fmtInt(f.left)} m left</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {seesSheet && (
        <div class="card">
          <div class="chead">
            <h2>🧵 Looms · {dayShort(day)}</h2>
            <div class="seg small-seg">
              <button class={day === yesterday ? 'on' : ''} onClick={() => setLoomDay(yesterday)}>Yesterday</button>
              <button class={day === today ? 'on' : ''} onClick={() => setLoomDay(today)}>Today</button>
            </div>
          </div>
          {!dayLooms.length && <div class="empty">No looms yet. Add them in Workers & machines.</div>}
          <div class="looms">
            {dayLooms.map((l) => {
              const state = l.meters > 0 ? (l.low ? 'low' : 'run') : l.stop ? 'stop' : 'none';
              return (
                <button key={l.id} class={'loom ' + state} onClick={() => go('sheet')}>
                  <b>{l.name}</b>
                  <span class="lm">{l.meters > 0 ? fmtInt(l.meters) + ' m' : l.stop ? stopIcon(l.stop) : '—'}</span>
                  <small>
                    {state === 'run' && (l.usual ? 'usual ' + fmtInt(l.usual) : 'running')}
                    {state === 'low' && 'low · usual ' + fmtInt(l.usual)}
                    {state === 'stop' && STOP_WORDS[l.stop]}
                    {state === 'none' && 'not filled'}
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {seesSheet && thisWeek && fullLast && (
        <div class="card">
          <div class="chead">
            <h2>📈 Meters by day · this week and last week</h2>
            <button class="linkbtn" onClick={() => go('r-week')}>Weekly report ›</button>
          </div>
          <div class="wbars">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const date = addDays(week.from, i);
              const now = thisWeek.dayTotals[i] || 0;
              const before = fullLast.dayTotals[i] || 0;
              return (
                <div class="wbar" key={date}>
                  <div class="wb-cols">
                    <i class="last" style={{ height: (before * 100) / maxDay + '%' }} title={'Last week: ' + fmtInt(before) + ' m'} />
                    <i class={'now' + (date > today ? ' future' : '')} style={{ height: (now * 100) / maxDay + '%' }} title={'This week: ' + fmtInt(now) + ' m'} />
                  </div>
                  <small>{dayShort(date).slice(0, 3)}</small>
                  <small class="muted">{date <= today ? fmtInt(now) : ''}</small>
                </div>
              );
            })}
          </div>
          <div class="pkey">
            <span><i class="now" />This week</span>
            <span><i class="last" />Last week</span>
          </div>
          <p class="small muted" style="margin:6px 0 0">
            {shortDate(week.from)} to {shortDate(week.to)}. Last week in all: {fmtInt(fullLast.total)} m.
          </p>
        </div>
      )}

      {!seesSheet && !seesBeams && !cash.length && <div class="card empty">Pick a part from the menu on the left.</div>}
    </div>
  );
}
