// Home of the big-screen web app, for the office: money first (cash in hand, this month's P&L so far,
// profit a meter, loan payments coming up, challans not billed), then production (meters today, this
// week and this month against before, every loom, and the week by day). The supervisor's own jobs
// live in his phone app, not here. Each part shows only when this login may see it; a tap opens the
// full screen.
import { useMemo, useState } from 'preact/hooks';
import { addDays, dayShort, shortDate, monthKey, monthLabel } from '../lib/dates.js';
import { looms, stopIcon, STOP_WORDS } from '../lib/today.js';
import { fmtInt } from '../lib/beams.js';
import { weekOf, production, change, unbilledAgeing } from '../lib/weekly.js';
import { closingOn, isCounted, rupees, UNITS } from '../lib/ledger.js';
import { pnlFor, perMeter } from '../lib/pnl.js';
import { loanFigures, dueSoon, isClosed } from '../lib/loans.js';
import { rs, plWord } from '../pnl/fmt.js';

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

// This month's P&L so far, its profit a meter, and loan payments in the next 30 days.
function useMoney(pnl, today) {
  return useMemo(() => {
    if (!pnl || !pnl.ready) return null;
    if (pnl.err || pnl.pd.error) return { error: true };
    const month = monthKey(today);
    const r = pnlFor(pnl.input, month + '-01', today);
    const pm = perMeter(r.totals, r.order);
    const loans = pnl.pd.loans || [];
    const figs = loans.map((l) => loanFigures(l, today));
    const open = [];
    loans.forEach((l, i) => !isClosed(l, figs[i]) && open.push(i));
    const due = dueSoon(open.map((i) => loans[i]), open.map((i) => figs[i]), today, 30);
    return { month, r, pm, due, dueTotal: due.reduce((a, d) => a + d.amount, 0), late: due.filter((d) => d.date < today || /not paid|overdue/.test(d.what)).length };
  }, [pnl, today]);
}

export function HomeView({ ctx }) {
  const { data, today, go, can, access, pnl } = ctx;
  const yesterday = addDays(today, -1);
  const [loomDay, setLoomDay] = useState('');
  const seesSheet = can('sheet');
  const seesBill = can('r-unbilled');
  const seesPnl = can('pmonth');

  const loomList = useMemo(() => (seesSheet ? looms(data.days, data.machineList, today) : []), [data, today]);
  const ranToday = loomList.filter((l) => l.meters > 0).length;
  // Early in the day nothing is on the sheet yet: the looms show yesterday until today's first meters.
  const day = loomDay || (ranToday ? today : yesterday);
  const dayLooms = useMemo(() => (day === today ? loomList : seesSheet ? looms(data.days, data.machineList, day) : []), [day, loomList, data]);
  const unbilled = useMemo(() => (seesBill ? unbilledAgeing(data.challans, today) : null), [data, today]);

  const week = weekOf(today);
  const thisWeek = useMemo(() => (seesSheet ? production({ ...data, from: week.from, to: week.to, today }) : null), [data, today]);
  // The same days of last week, to compare like with like.
  const lastWeek = useMemo(() => (seesSheet ? production({ ...data, from: addDays(week.from, -7), to: addDays(today, -7), today }) : null), [data, today]);
  const fullLast = useMemo(() => (seesSheet ? production({ ...data, from: addDays(week.from, -7), to: addDays(week.to, -7), today }) : null), [data, today]);
  // This month so far, and the same days of last month (cut at last month's end).
  const month = monthKey(today);
  const lastMonth = monthKey(addDays(month + '-01', -1));
  const dayNo = Number(today.slice(8, 10));
  const lastEnd = addDays(month + '-01', -1);
  const sameDay = lastMonth + '-' + String(Math.min(dayNo, Number(lastEnd.slice(8, 10)))).padStart(2, '0');
  const thisMonth = useMemo(() => (seesSheet ? production({ ...data, from: month + '-01', to: today, today }) : null), [data, today]);
  const lastMonthSoFar = useMemo(() => (seesSheet ? production({ ...data, from: lastMonth + '-01', to: sameDay, today }) : null), [data, today]);

  const money = useMoney(seesPnl ? pnl : null, today);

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

  const metersToday = loomList.reduce((s, l) => s + l.meters, 0);
  const wk = thisWeek && lastWeek ? change(thisWeek.total, lastWeek.total) : null;
  const mo = thisMonth && lastMonthSoFar ? change(thisMonth.total, lastMonthSoFar.total) : null;
  const maxDay = thisWeek && fullLast ? Math.max(1, ...thisWeek.dayTotals, ...fullLast.dayTotals) : 1;
  const showMoney = cash.length || seesPnl || unbilled;
  const pnlWaiting = seesPnl && !money;
  const pnlError = money && money.error;

  return (
    <div class="home">
      <p class="hello">{hello()}. Here is the business today.</p>

      {showMoney && (
        <>
          <h2 class="dsec">💰 Money</h2>
          <div class="dtiles">
            {cash.map((c) => (
              <Tile key={c.unit} icon="💵" label={'Cash in hand · ' + c.name} value={rupees(c.amount)} sub={c.counted ? 'Counted today ✅' : 'Not counted today'} tone={c.counted ? '' : 'warn'} onClick={() => go('book')} />
            ))}
            {pnlWaiting && <Tile icon="📊" label={'P&L · ' + monthLabel(month)} value="…" sub="Working it out" />}
            {pnlError && <Tile icon="📊" label={'P&L · ' + monthLabel(month)} value="—" sub="Could not read the P&L here. Open P&L by month." tone="warn" onClick={() => go('pmonth')} />}
            {money && !pnlError && (
              <Tile
                icon="📊"
                label={plWord(money.r.totals.result) + ' so far · ' + monthLabel(month)}
                value={rs(money.r.totals.result)}
                sub={'Earning ' + rs(money.r.totals.earning) + ' · Costs ' + rs(money.r.totals.cost)}
                tone={money.r.totals.result < 0 ? 'bad' : 'good'}
                onClick={() => go('pmonth')}
              />
            )}
            {money && !pnlError && (
              <Tile
                icon="📏"
                label={money.pm && money.pm.result < 0 ? 'Loss a meter' : 'Profit a meter'}
                value={money.pm ? rs(Math.abs(money.pm.result)) : '—'}
                sub={money.pm ? 'Earning ' + rs(money.pm.earning) + ' · Cost ' + rs(money.pm.cost) + ' a meter' : 'Nothing woven this month yet'}
                tone={!money.pm ? '' : money.pm.result < 0 ? 'bad' : 'good'}
                onClick={() => go('pmonth')}
              />
            )}
            {money && !pnlError && (
              <Tile
                icon="🏦"
                label="Loan payments · next 30 days"
                value={money.due.length ? rs(money.dueTotal) : 'None'}
                sub={money.due.length ? money.due.length + ' payment' + (money.due.length === 1 ? '' : 's') + (money.late ? ' · ' + money.late + ' late' : ' · first on ' + shortDate(money.due[0].date)) : 'Nothing due'}
                tone={money.late ? 'bad' : money.due.length ? 'warn' : 'good'}
                onClick={() => go('loans')}
              />
            )}
            {unbilled && (
              <Tile icon="🧾" label="Challans not billed" value={unbilled.list.length} sub={unbilled.over15 ? unbilled.over15 + ' waiting more than 15 days' : fmtInt(unbilled.sarees) + ' sarees'} tone={unbilled.over15 ? 'bad' : ''} onClick={() => go('r-unbilled')} />
            )}
          </div>
        </>
      )}

      {seesSheet && (
        <>
          <h2 class="dsec">🏭 Production</h2>
          <div class="dtiles">
            <Tile icon="📏" label="Meters today" value={fmtInt(metersToday)} sub={'Yesterday ' + fmtInt(metersYday) + ' m'} onClick={() => go('sheet')} />
            <Tile icon="🧵" label="Looms running today" value={ranToday + ' / ' + loomList.length} sub={loomSub(loomList)} tone={!loomList.length ? '' : ranToday < loomList.length ? 'warn' : 'good'} onClick={() => go('sheet')} />
            {thisWeek && (
              <Tile icon="📈" label="This week so far" value={fmtInt(thisWeek.total) + ' m'} sub={wk === null ? 'Nothing to compare with yet' : (wk >= 0 ? '▲ ' : '▼ ') + Math.abs(wk) + '% against last week'} tone={wk === null ? '' : wk >= 0 ? 'good' : 'bad'} onClick={() => go('r-week')} />
            )}
            {thisMonth && (
              <Tile icon="🗓️" label={monthLabel(month) + ' so far'} value={fmtInt(thisMonth.total) + ' m'} sub={mo === null ? 'Nothing to compare with yet' : (mo >= 0 ? '▲ ' : '▼ ') + Math.abs(mo) + '% against the same days last month'} tone={mo === null ? '' : mo >= 0 ? 'good' : 'bad'} onClick={() => go('r-week')} />
            )}
          </div>
        </>
      )}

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

      {!seesSheet && !showMoney && <div class="card empty">Pick a part from the menu on the left.</div>}
    </div>
  );
}
