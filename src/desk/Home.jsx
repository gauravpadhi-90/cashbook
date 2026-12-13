// Home of the big-screen web app: a control room that fits one 1920×1080 screen without scrolling.
// Top: the day's numbers in one row (meters, looms running, week and month against before, P&L,
// profit a meter, cash, bank, challans not billed). Middle: every loom with its meters, worker and
// design. Right: what needs a look, most urgent first. Bottom: the month against last month and this
// week by day. Each part shows only when this login may see it; a click opens the full screen.
import { useMemo, useState } from 'preact/hooks';
import { addDays, dayShort, shortDate, monthKey, monthLabel } from '../lib/dates.js';
import { stopIcon, STOP_WORDS } from '../lib/today.js';
import { fmtInt, openReports } from '../lib/beams.js';
import { beamForecast } from '../lib/forecast.js';
import { weekOf, production, change, unbilledAgeing } from '../lib/weekly.js';
import { closingOn, isCounted, rupees, UNITS } from '../lib/ledger.js';
import { pnlFor, perMeter } from '../lib/pnl.js';
import { loanFigures, dueSoon, isClosed } from '../lib/loans.js';
import { invoiceSums } from '../lib/invoices.js';
import { loomBoard, monthMeters, monthPace, staleDays } from '../lib/deskHome.js';
import { rs, short, plWord } from '../pnl/fmt.js';

export const LEVEL = {
  due: { word: 'Any time now', tone: 'bad' },
  soon: { word: 'In 3 days', tone: 'bad' },
  week: { word: 'This week', tone: 'warn' },
  ok: { word: 'Later', tone: 'ok' },
  unknown: { word: 'Not known', tone: 'muted' },
};

// The hour in India now (the computer may be set to another time zone).
export const hourIST = () => Number(new Date(Date.now() + 330 * 60000).toISOString().slice(11, 13));
export function hello() {
  const h = hourIST();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);

function Kpi({ icon, label, value, sub, delta, tone = '', onClick }) {
  return (
    <button class={'kpi ' + tone} onClick={onClick} disabled={!onClick}>
      <span class="kpi-label">
        <span class="kpi-ic">{icon}</span>
        {label}
      </span>
      <b class="kpi-value">{value}</b>
      <span class="kpi-sub">
        {delta != null && <span class={'delta ' + (delta >= 0 ? 'up' : 'down')}>{(delta >= 0 ? '▲ ' : '▼ ') + Math.abs(delta) + '%'}</span>}
        {sub}
      </span>
    </button>
  );
}

// A loom's last 7 days as tiny bars.
export function Spark({ values }) {
  const max = Math.max(1, ...values);
  return (
    <span class="spark" aria-hidden="true">
      {values.map((v, i) => (
        <i key={i} class={i === values.length - 1 ? 'last' : ''} style={{ height: Math.max(v ? 8 : 3, (v * 100) / max) + '%' }} />
      ))}
    </span>
  );
}

// This month's P&L so far, its profit a meter, and loan payments late or due this week.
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
    const due = dueSoon(open.map((i) => loans[i]), open.map((i) => figs[i]), today, 7);
    const late = due.filter((d) => d.date < today || /not paid|overdue/i.test(d.what));
    const week = due.filter((d) => !late.includes(d));
    return { month, r, pm, late, week, weekTotal: week.reduce((a, d) => a + d.amount, 0) };
  }, [pnl, today]);
}

function niceStep(top) {
  const raw = Math.max(1, top / 4);
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

// The month's meters added up day by day, against last month's (days 1 to 31 along the bottom).
export function MonthChart({ cur, last, label }) {
  const W = 640;
  const H = 220;
  const L = 46;
  const B = 24;
  const T = 10;
  const R = 14;
  const n = Math.max(cur.dates.length, last.dates.length, 2);
  const top = Math.max(1, ...cur.running, ...last.running);
  const step = niceStep(top);
  const yMax = Math.ceil(top / step) * step;
  const x = (i) => L + ((W - L - R) * i) / (n - 1);
  const y = (v) => T + (H - T - B) * (1 - v / yMax);
  const path = (vals) => vals.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
  const ticks = [];
  for (let v = 0; v <= yMax + 0.5; v += step) ticks.push(v);
  const marks = [1, 5, 10, 15, 20, 25, n].filter((d, i, a) => a.indexOf(d) === i && (d === n || n - d >= 3));
  const end = cur.running.length - 1;
  return (
    <svg class="mchart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} class="grid" />
          <text x={L - 8} y={y(v) + 4} class="ylab">{v >= 1000 ? Math.round(v / 100) / 10 + 'k' : fmtInt(v)}</text>
        </g>
      ))}
      {marks.map((d) => (
        <text key={d} x={x(d - 1)} y={H - 5} class="xlab">{d}</text>
      ))}
      {last.running.length > 0 && <path d={path(last.running)} class="ln last" />}
      {cur.running.length > 0 && <path d={path(cur.running)} class="ln now" />}
      {end >= 0 && <circle cx={x(end)} cy={y(cur.running[end])} r="5" class="dot" />}
    </svg>
  );
}

export function HomeView({ ctx }) {
  const { data, today, go, can, access, pnl, openPanel, prices, bank } = ctx;
  const yesterday = addDays(today, -1);
  const [loomDay, setLoomDay] = useState('');
  const seesSheet = can('sheet');
  const seesBill = can('r-unbilled');
  const seesPnl = can('pmonth');

  const boardToday = useMemo(() => (seesSheet ? loomBoard({ ...data, date: today }) : []), [data, today]);
  const ranToday = boardToday.filter((l) => l.meters > 0).length;
  // Early in the day nothing is on the sheet yet: the board shows yesterday until today's first meters.
  const day = loomDay || (ranToday ? today : yesterday);
  const boardYday = useMemo(() => (seesSheet ? loomBoard({ ...data, date: yesterday }) : []), [data, yesterday]);
  const board = day === today ? boardToday : boardYday;

  const week = weekOf(today);
  const thisWeek = useMemo(() => (seesSheet ? production({ ...data, from: week.from, to: week.to, today }) : null), [data, today]);
  const sameDaysLastWeek = useMemo(() => (seesSheet ? production({ ...data, from: addDays(week.from, -7), to: addDays(today, -7), today }) : null), [data, today]);
  const fullLast = useMemo(() => (seesSheet ? production({ ...data, from: addDays(week.from, -7), to: addDays(week.to, -7), today }) : null), [data, today]);
  const month = monthKey(today);
  const lastEnd = addDays(month + '-01', -1);
  const lastMonth = monthKey(lastEnd);
  const cur = useMemo(() => monthMeters(seesSheet ? data.days : {}, month, today), [data, today]);
  const last = useMemo(() => monthMeters(seesSheet ? data.days : {}, lastMonth, lastEnd), [data, today]);

  const unbilled = useMemo(() => (seesBill ? unbilledAgeing(data.challans, today) : null), [data, today]);
  const unbilledSums = useMemo(() => (unbilled && prices && prices.ready && !prices.error ? invoiceSums(unbilled.list, prices.data || {}) : null), [unbilled, prices]);
  const forecast = useMemo(
    () => (can('r-beams') ? beamForecast({ beams: data.beams, days: data.days, machineList: data.machineList, beamQualities: data.beamQualities, today }) : []),
    [data, today],
  );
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

  // Bank: the latest statement balance of each business account (credit cards left out).
  const accounts = (bank || []).flatMap((g) =>
    Object.entries(g.accounts || {})
      .map(([id, a]) => ({ id, group: g.group, ...a }))
      .filter((a) => a.kind !== 'card' && a.last && a.last.bal != null && a.last.date),
  );

  if (!data.ready && access.sees('sal_')) {
    if (data.error) return <div class="panel empty">The data could not be read ({String(data.error)}). Check the safety rules in P&L › Setup.</div>;
    return <div class="panel empty">Loading the factory's data…</div>;
  }

  // ---- The numbers along the top ----
  const kpis = [];
  if (seesSheet) {
    const mToday = boardToday.reduce((s, l) => s + l.meters, 0);
    const mYday = boardYday.reduce((s, l) => s + l.meters, 0);
    kpis.push(<Kpi key="mt" icon="📏" label="Meters today" value={fmtInt(mToday)} sub={'Yesterday ' + fmtInt(mYday) + ' m'} onClick={() => go('sheet')} />);
    const stopped = boardToday.filter((l) => l.state === 'stop').length;
    kpis.push(
      <Kpi
        key="lr"
        icon="🧵"
        label="Looms running"
        value={ranToday + ' / ' + boardToday.length}
        sub={!boardToday.length ? 'No looms yet' : ranToday === boardToday.length ? 'All running' : stopped ? stopped + ' stopped' : 'Not all filled yet'}
        tone={!boardToday.length ? '' : ranToday === boardToday.length ? 'good' : stopped ? 'bad' : 'warn'}
        onClick={() => go('sheet')}
      />,
    );
    const wk = change(thisWeek.total, sameDaysLastWeek.total);
    kpis.push(<Kpi key="wk" icon="📈" label="This week" value={fmtInt(thisWeek.total) + ' m'} delta={wk} sub={wk == null ? 'Nothing to compare yet' : ' vs last week'} onClick={() => go('r-week')} />);
    const sameDay = last.running[Math.min(cur.running.length, last.running.length) - 1] || 0;
    const mo = change(cur.total, sameDay);
    kpis.push(<Kpi key="mo" icon="🗓️" label={monthLabel(month) + ' so far'} value={fmtInt(cur.total) + ' m'} delta={mo} sub={mo == null ? 'Nothing to compare yet' : ' vs same days'} onClick={() => go('r-week')} />);
  }
  if (seesPnl) {
    if (!money) kpis.push(<Kpi key="pl" icon="📊" label="P&L this month" value="…" sub="Working it out" />);
    else if (money.error) kpis.push(<Kpi key="pl" icon="📊" label="P&L this month" value="—" sub="Open P&L by month" tone="warn" onClick={() => go('pmonth')} />);
    else {
      const t = money.r.totals;
      kpis.push(<Kpi key="pl" icon="📊" label={plWord(t.result) + ' this month'} value={rs(t.result)} sub={'Earning ' + short(t.earning) + ' · Costs ' + short(t.cost)} tone={t.result < 0 ? 'bad' : 'good'} onClick={() => go('pmonth')} />);
      kpis.push(
        <Kpi
          key="pm"
          icon="⚖️"
          label={money.pm && money.pm.result < 0 ? 'Loss a meter' : 'Profit a meter'}
          value={money.pm ? rs(Math.abs(money.pm.result)) : '—'}
          sub={money.pm ? 'Earn ' + rs(money.pm.earning) + ' · Cost ' + rs(money.pm.cost) : 'Nothing woven yet'}
          tone={!money.pm ? '' : money.pm.result < 0 ? 'bad' : 'good'}
          onClick={() => go('pmonth')}
        />,
      );
    }
  }
  if (cash.length) {
    const total = cash.reduce((s, c) => s + c.amount, 0);
    const notCounted = cash.filter((c) => !c.counted);
    kpis.push(
      <Kpi
        key="cash"
        icon="💵"
        label="Cash in hand"
        value={rupees(total)}
        sub={cash.length > 1 ? cash.map((c) => c.name + ' ' + short(c.amount)).join(' · ') : notCounted.length ? 'Not counted today' : 'Counted today ✅'}
        tone={notCounted.length ? 'warn' : ''}
        onClick={() => go('cashbook')}
      />,
    );
  }
  if (accounts.length) {
    const inBank = accounts.filter((a) => a.kind !== 'od').reduce((s, a) => s + a.last.bal, 0);
    const od = accounts.filter((a) => a.kind === 'od');
    const oldest = accounts.reduce((m, a) => (a.last.date < m ? a.last.date : m), accounts[0].last.date);
    kpis.push(
      <Kpi
        key="bank"
        icon="🏦"
        label="In the bank"
        value={short(inBank)}
        sub={(od.length ? 'OD ' + short(od.reduce((s, a) => s + a.last.bal, 0)) + ' · ' : '') + 'to ' + shortDate(oldest)}
        onClick={() => go('banks')}
      />,
    );
  }
  if (unbilled) {
    kpis.push(
      <Kpi
        key="ub"
        icon="🧾"
        label="Not billed yet"
        value={unbilledSums && unbilledSums.total ? short(unbilledSums.total) + (unbilledSums.missing.length ? '+' : '') : plural(unbilled.list.length, 'challan')}
        sub={plural(unbilled.list.length, 'challan') + ' · ' + fmtInt(unbilled.sarees) + ' sarees'}
        tone={unbilled.over15 ? 'bad' : unbilled.list.length ? 'warn' : 'good'}
        onClick={() => go('r-unbilled')}
      />,
    );
  }

  // ---- What needs a look, most urgent first ----
  const alerts = [];
  const add = (a) => alerts.push(a);
  if (can('beams')) {
    const n = openReports(data.beamReports).length;
    if (n) add({ tone: 'bad', icon: '🧵', title: plural(n, 'beam report') + ' to check', sub: 'Sent from the floor', go: 'beams' });
  }
  const dueBeams = forecast.filter((f) => f.level === 'due' || f.level === 'soon');
  if (dueBeams.length) {
    add({
      tone: dueBeams.some((f) => f.level === 'due') ? 'bad' : 'warn',
      icon: '⏳',
      title: plural(dueBeams.length, 'beam') + ' beran within 3 days',
      sub: dueBeams.slice(0, 4).map((f) => f.machineName + ' ' + f.name + (f.level === 'due' ? ' (now)' : ' (' + f.daysLeft + 'd)')).join(' · '),
      go: 'r-beams',
    });
  }
  if (seesSheet) {
    const stops = boardToday.filter((l) => l.state === 'stop');
    if (stops.length) add({ tone: 'bad', icon: '⛔', title: plural(stops.length, 'loom') + ' stopped today', sub: stops.map((l) => l.name + ' ' + STOP_WORDS[l.stop]).join(' · '), go: 'sheet' });
    const low = boardToday.filter((l) => l.state === 'low');
    if (low.length) add({ tone: 'warn', icon: '🐢', title: plural(low.length, 'loom') + ' under half the usual', sub: low.map((l) => l.name + ' ' + fmtInt(l.meters) + ' of ' + fmtInt(l.usual) + ' m').join(' · '), go: 'sheet' });
    const empty = boardToday.filter((l) => l.state === 'none');
    if (empty.length && ranToday && hourIST() >= 12) add({ tone: 'muted', icon: '✏️', title: plural(empty.length, 'loom') + ' not filled today', sub: empty.map((l) => l.name).join(', '), go: 'sheet' });
  }
  if (unbilled && unbilled.over15) {
    const p = unbilled.parties.filter((x) => x.waited > 15);
    add({ tone: 'bad', icon: '🧾', title: plural(unbilled.over15, 'challan') + ' waiting over 15 days', sub: p.slice(0, 3).map((x) => x.party + ' ' + x.waited + 'd').join(' · '), go: 'r-unbilled' });
  }
  if (unbilledSums && unbilledSums.missing.length) {
    const n = unbilledSums.missing.length;
    add({ tone: 'warn', icon: '🏷️', title: plural(n, 'challan') + ' without a party price', sub: 'Add the price before billing', go: 'challan' });
  }
  if (money && !money.error) {
    if (money.late.length) add({ tone: 'bad', icon: '🏦', title: plural(money.late.length, 'loan payment') + ' late', sub: money.late.slice(0, 2).map((d) => d.loan.name + ' ' + rs(d.amount)).join(' · '), go: 'loans' });
    if (money.week.length) add({ tone: 'warn', icon: '📅', title: 'Loan payments this week · ' + rs(money.weekTotal), sub: money.week.slice(0, 3).map((d) => d.loan.name + ' on ' + shortDate(d.date)).join(' · '), go: 'loans' });
  }
  if (hourIST() >= 18) {
    for (const c of cash.filter((x) => !x.counted)) add({ tone: 'warn', icon: '🧮', title: 'Cash not counted today', sub: c.name + ' · the book says ' + rupees(c.amount), go: 'close' });
  }
  const stale = accounts.filter((a) => staleDays(a.last.date, today) > 7);
  if (stale.length) add({ tone: 'muted', icon: '📄', title: (stale.length === 1 ? 'Bank statement' : 'Bank statements') + ' over a week old', sub: stale.slice(0, 3).map((a) => a.name + ' to ' + shortDate(a.last.date)).join(' · '), go: 'bank' });
  const order = { bad: 0, warn: 1, muted: 2 };
  alerts.sort((a, b) => order[a.tone] - order[b.tone]);

  const pace = monthPace(cur, today);
  const maxDay = thisWeek && fullLast ? Math.max(1, ...thisWeek.dayTotals, ...fullLast.dayTotals) : 1;

  return (
    <div class={'cr' + (seesSheet ? '' : ' nosheet')}>
      {kpis.length > 0 && <div class="cr-kpis">{kpis}</div>}

      {seesSheet && (
        <section class="panel cr-looms">
          <div class="phead">
            <h2>Looms · {dayShort(day)}</h2>
            <span class="pkeys">
              <span><i class="k run" />Running</span>
              <span><i class="k low" />Under half</span>
              <span><i class="k stop" />Stopped</span>
              <span><i class="k none" />Not filled</span>
            </span>
            <div class="seg small-seg">
              <button class={day === yesterday ? 'on' : ''} onClick={() => setLoomDay(yesterday)}>Yesterday</button>
              <button class={day === today ? 'on' : ''} onClick={() => setLoomDay(today)}>Today</button>
            </div>
          </div>
          {!board.length && <div class="empty">No looms yet. Add them in Workers & machines.</div>}
          <div class="lboard">
            {board.map((l) => (
              <button key={l.id} class={'lc ' + l.state} onClick={() => openPanel({ kind: 'loom', id: l.id })} title={'Open ' + l.name}>
                <span class="lc-top">
                  <b>{l.name}</b>
                  <Spark values={l.spark} />
                </span>
                <span class="lc-m">
                  {l.meters > 0 ? fmtInt(l.meters) : l.stop ? stopIcon(l.stop) : '—'}
                  {l.meters > 0 && <small> m</small>}
                </span>
                <span class="lc-sub">
                  {l.state === 'run' && (l.usual ? 'Usual ' + fmtInt(l.usual) + ' m' : 'Running')}
                  {l.state === 'low' && 'Low · usual ' + fmtInt(l.usual) + ' m'}
                  {l.state === 'stop' && STOP_WORDS[l.stop]}
                  {l.state === 'none' && 'Not filled'}
                </span>
                <span class="lc-who">👤 {l.workers.length ? l.workers[0].name + (l.workers.length > 1 ? ' +' + (l.workers.length - 1) : '') : '—'}</span>
                <span class="lc-des">🎨 {l.design || 'No design set'}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <aside class="panel cr-alerts">
        <div class="phead">
          <h2>Needs a look</h2>
          {alerts.length > 0 && <span class="count">{alerts.length}</span>}
        </div>
        {!alerts.length && (
          <div class="allclear">
            <span>✅</span>
            <b>All clear</b>
            <small>Nothing needs you right now.</small>
          </div>
        )}
        <div class="alist">
          {alerts.map((a, i) => (
            <button key={i} class={'alert ' + a.tone} onClick={() => go(a.go)}>
              <span class="a-ic">{a.icon}</span>
              <span class="a-txt">
                <b>{a.title}</b>
                {a.sub && <small>{a.sub}</small>}
              </span>
              <span class="a-go">›</span>
            </button>
          ))}
        </div>
      </aside>

      {seesSheet && (
        <section class="panel cr-month">
          <div class="phead">
            <h2>{monthLabel(month)} against {monthLabel(lastMonth)}</h2>
            <span class="small muted">{(pace ? 'At this pace about ' + fmtInt(pace) + ' m · ' : '') + monthLabel(lastMonth) + ' made ' + fmtInt(last.total) + ' m'}</span>
          </div>
          <div class="chartbox">
            <MonthChart cur={cur} last={last} label={'Meters woven in ' + monthLabel(month) + ' against ' + monthLabel(lastMonth)} />
          </div>
          <div class="pkey">
            <span><i class="now" />{monthLabel(month)}, added up day by day</span>
            <span><i class="last" />{monthLabel(lastMonth)}</span>
          </div>
        </section>
      )}

      {seesSheet && thisWeek && fullLast && (
        <section class="panel cr-week">
          <div class="phead">
            <h2>This week by day</h2>
            <button class="linkbtn" onClick={() => go('r-week')}>Weekly report ›</button>
          </div>
          <div class="wbars">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const date = addDays(week.from, i);
              const now = thisWeek.dayTotals[i] || 0;
              const before = fullLast.dayTotals[i] || 0;
              return (
                <div class={'wbar' + (date === today ? ' today' : '')} key={date}>
                  <small class="wb-v">{date <= today ? fmtInt(now) : ''}</small>
                  <div class="wb-cols">
                    <i class="last" style={{ height: (before * 100) / maxDay + '%' }} title={'Last week: ' + fmtInt(before) + ' m'} />
                    <i class={'now' + (date > today ? ' future' : '')} style={{ height: (now * 100) / maxDay + '%' }} title={'This week: ' + fmtInt(now) + ' m'} />
                  </div>
                  <small>{dayShort(date).slice(0, 3)}</small>
                </div>
              );
            })}
          </div>
          <div class="pkey">
            <span><i class="now" />This week</span>
            <span><i class="last" />Last week ({fmtInt(fullLast.total)} m in all)</span>
          </div>
        </section>
      )}

      {!seesSheet && !kpis.length && !alerts.length && <div class="panel empty">Pick a part from the menu on the left.</div>}
    </div>
  );
}
