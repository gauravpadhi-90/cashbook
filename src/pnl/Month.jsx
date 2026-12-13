import { useState } from 'preact/hooks';
import { pnlFor, perMeter } from '../lib/pnl.js';
import { rupees as rsp } from '../lib/ledger.js';
import { monthKey, shiftMonth, monthLabel, lastDayOfMonth, shortDate, dayShort, ddmmyyyy } from '../lib/dates.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { Menu, MenuItem } from '../app/ui.jsx';
import { rs, short, plWord } from './fmt.js';
import { LoanSwitch, viewWords } from './LoanSwitch.jsx';
import { MachinesPanel } from './Machines.jsx';
import { inDesk } from '../app/desk.js';

// Profit bars blue, loss bars red: a diverging pair that colour-blind readers can still tell
// apart (green and red can't be), and each bar also sits on its own side of the zero line.
const PROFIT = '#2a78d6';
const LOSS = '#c62f3b';

// A clean step for the axis: 1, 2 or 5 × 10ⁿ rupees.
function niceStep(range) {
  if (range <= 0) return 1000;
  const raw = range / 3;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

// Each day's profit or loss as a bar from the zero line. Tap a bar to read it; the table below
// has every number.
// In the web app the chart is a short strip across the screen (wide), so the rest fits beside it.
// The x axis always runs from day 1 to the month's last day; days still to come stay empty.
function PnlChart({ rows, month, picked, onPick, today, wide }) {
  const W = wide ? 900 : 340;
  const H = wide ? 130 : 170;
  const left = 46;
  const right = 6;
  const top = 18;
  const bottom = 22;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const vals = rows.map((r) => r.result / 100);
  const hi = Math.max(0, ...vals);
  const lo = Math.min(0, ...vals);
  const step = niceStep(hi - lo);
  const yMax = Math.max(step, Math.ceil(hi / step) * step);
  const yMin = Math.min(0, Math.floor(lo / step) * step);
  const y = (v) => top + ((yMax - v) / (yMax - yMin || 1)) * plotH;
  const ticks = [];
  for (let t = yMin; t <= yMax + 1e-9; t += step) ticks.push(t);
  const slots = Number(lastDayOfMonth(month).slice(8)) || 31;
  const band = plotW / slots;
  const barW = Math.max(3, Math.min(24, band - 2));
  const dayNo = (d) => Number(d.slice(8));
  const slotX = (d) => left + (dayNo(d) - 1) * band;
  const todayNo = monthKey(today) === month ? dayNo(today) : 0;
  // Day labels: 1, today, the last day, then every 5th; a label next to one already shown is left
  // out, so two numbers never sit on top of each other (a 31-day month shows 31, not 30).
  const axisDays = [];
  for (const n of [1, todayNo, slots, ...Array.from({ length: Math.floor(slots / 5) }, (_, i) => (i + 1) * 5)]) {
    if (n && !axisDays.some((m) => Math.abs(m - n) <= 1)) axisDays.push(n);
  }
  axisDays.sort((a, b) => a - b);
  const best = rows.reduce((a, r) => (r.result > 0 && (!a || r.result > a.result) ? r : a), null);
  const worst = rows.reduce((a, r) => (r.result < 0 && (!a || r.result < a.result) ? r : a), null);
  const tick = (v) => (v === 0 ? '0' : short(v * 100).replace('₹', ''));
  // 4px rounded at the bar's far end, square on the zero line.
  const bar = (x, v) => {
    const y0 = y(0);
    const y1 = y(v);
    const h = Math.abs(y1 - y0);
    if (h < 0.5) return '';
    const r = Math.min(4, h, barW / 2);
    if (v > 0) return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + barW - r}Q${x + barW},${y1} ${x + barW},${y1 + r}V${y0}Z`;
    return `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + barW - r}Q${x + barW},${y1} ${x + barW},${y1 - r}V${y0}Z`;
  };
  const label = (r) => {
    const x = slotX(r.date) + band / 2;
    const v = r.result / 100;
    const yy = v >= 0 ? y(v) - 5 : y(v) + 13;
    return <text x={Math.min(W - right - 14, Math.max(left + 14, x))} y={yy} class="pval" text-anchor="middle">{short(r.result)}</text>;
  };
  return (
    <svg
      class="pchart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={'Profit or loss of each day' + (best ? ', best ' + short(best.result) + ' on day ' + dayNo(best.date) : '') + (worst ? ', worst ' + short(worst.result) + ' on day ' + dayNo(worst.date) : '')}
    >
      {ticks.map((t) => (
        <g key={t}>
          <line x1={left} x2={W - right} y1={y(t)} y2={y(t)} class={t === 0 ? 'pzero' : 'pgrid'} />
          <text x={left - 6} y={y(t) + 4} class="ptick" text-anchor="end">{tick(t)}</text>
        </g>
      ))}
      {rows.map((r) => {
        const d = bar(slotX(r.date) + (band - barW) / 2, r.result / 100);
        return d && <path key={r.date} d={d} fill={r.result < 0 ? LOSS : PROFIT} opacity={picked && picked !== r.date ? 0.45 : 1} />;
      })}
      {axisDays.map((n) => (
        <text key={'d' + n} x={left + (n - 0.5) * band} y={H - 6} class={'ptick' + (n === todayNo ? ' ptoday' : '')} text-anchor="middle">{n}</text>
      ))}
      {best && label(best)}
      {worst && label(worst)}
      {rows.map((r) => (
        <rect key={'hit' + r.date} class="phit" x={slotX(r.date)} y={top} width={band} height={plotH + bottom} onClick={() => onPick(r.date)}>
          <title>{shortDate(r.date) + ': ' + plWord(r.result).toLowerCase() + ' ' + rs(Math.abs(r.result))}</title>
        </rect>
      ))}
    </svg>
  );
}

export function MonthView({ ctx }) {
  const { input, today, start, pick, toast } = ctx;
  const thisMonth = monthKey(today);
  // Back from a day: the month of that day.
  const [month, setMonth] = useState(() => {
    const m = ctx.date ? monthKey(ctx.date) : thisMonth;
    return m > thisMonth ? thisMonth : m;
  });
  const [openId, setOpenId] = useState('');
  const [picked, setPicked] = useState('');
  const [part, setPart] = useState('days');
  const hasLoans = ctx.pd.loans.length > 0;
  const r = pnlFor(input, month + '-01', lastDayOfMonth(month));
  // What each meter woven earned, cost and left this month.
  const pm = perMeter(r.totals, r.order);
  const months = [];
  for (let i = 0; i < 12; i++) {
    const mk = shiftMonth(thisMonth, -i);
    if (lastDayOfMonth(mk) >= start) months.push(mk);
  }
  const firstMonth = monthKey(start);
  const pickedRow = r.days.find((d) => d.date === picked) || null;
  const choose = (mk) => {
    setMonth(mk);
    setPicked('');
  };

  function download() {
    try {
      // Every cost heading but the loans', then the loans' interest and principal, and the P&L
      // three ways, whichever way the screen shows.
      const heads = r.order.filter((h) => h !== 'Loan interest' && h !== 'Loan principal');
      const money = [];
      for (let i = 2; i < 9 + heads.length; i++) money.push(i);
      const days = r.days.map((d) => {
        const by = {};
        for (const g of d.groups) by[g.label] = g.total;
        const base = d.earning - d.results.none;
        return [ddmmyyyy(d.date), d.meters || null, d.earning / 100, ...heads.map((h) => (by[h] ? by[h] / 100 : null)), base / 100, d.loan.interest / 100 || null, d.loan.principal / 100 || null, d.results.none / 100, d.results.interest / 100, d.results.all / 100];
      });
      const t = r.totals;
      const b = (v) => ({ v, bold: true });
      const sheets = [
        {
          name: 'Days',
          widths: [12, 9, 12, ...heads.map(() => 14), 13, 12, 13, 14, 14, 16],
          money,
          rows: [
            ['Date', 'Meters', 'Earning', ...heads, 'Costs without loans', 'Loan interest', 'Loan principal', 'P&L without loans', 'P&L after interest', 'P&L after interest + principal'],
            ...days,
            [b('Total'), b(t.meters), b(t.earning / 100), ...heads.map((h) => b((t.groups[h] || 0) / 100)), b((t.earning - t.results.none) / 100), b(t.loan.interest / 100), b(t.loan.principal / 100), b(t.results.none / 100), b(t.results.interest / 100), b(t.results.all / 100)],
          ],
        },
        {
          name: 'Costs',
          widths: [30, 14],
          money: [1],
          rows: [
            ['Heading', 'Amount'],
            ...heads.map((h) => [h, (t.groups[h] || 0) / 100]),
            [b('Costs without loans'), b((t.earning - t.results.none) / 100)],
            ['Loan interest', t.loan.interest / 100],
            ['Loan principal', t.loan.principal / 100],
            [],
            ['Earning', t.earning / 100],
            [b('P&L without loans'), b(t.results.none / 100)],
            [b('P&L after interest'), b(t.results.interest / 100)],
            [b('P&L after interest + principal'), b(t.results.all / 100)],
          ],
        },
      ];
      shareOrDownload(buildXlsx(sheets), 'P&L ' + monthLabel(month) + '.xlsx', XLSX_MIME);
    } catch (e) {
      toast('Could not make the Excel file.');
    }
  }

  return (
    <div class="page">
      <div class="menubar">
        <button class="menu-btn" disabled={month <= firstMonth} onClick={() => choose(shiftMonth(month, -1))} aria-label="Previous month">‹</button>
        <Menu id="month" openId={openId} setOpenId={setOpenId} label={monthLabel(month)} ariaLabel="Month">
          {months.map((mk) => (
            <MenuItem key={mk} checked={mk === month} onSelect={() => choose(mk)}>
              {monthLabel(mk)}
              {mk === thisMonth ? ' (this month)' : ''}
            </MenuItem>
          ))}
        </Menu>
        <button class="menu-btn" disabled={month >= thisMonth} onClick={() => choose(shiftMonth(month, 1))} aria-label="Next month">›</button>
        <span class="grow" />
        <Menu id="more" openId={openId} setOpenId={setOpenId} icon="⋯" align="right" ariaLabel="More">
          <MenuItem onSelect={download}>⬇️ Download Excel ({monthLabel(month)})</MenuItem>
        </Menu>
      </div>

      <div class="seg">
        <button class={part === 'days' ? 'on md' : ''} onClick={() => setPart('days')}>Days</button>
        <button class={part === 'machines' ? 'on md' : ''} onClick={() => setPart('machines')}>Machines</button>
      </div>

      {part === 'machines' && <MachinesPanel key={month} ctx={ctx} month={month} />}

      {part === 'days' && <LoanSwitch ctx={ctx} />}

      {part === 'days' && !r.days.length && <div class="card empty">No days to show in {monthLabel(month)}. The P&L starts on {shortDate(start)}.</div>}

      {part === 'days' && r.days.length > 0 && (
        <>
          <div class="mlayout">
          <div class={'card plcard msum ' + (r.totals.result < 0 ? 'loss' : 'profit')}>
            <div class="plk">
              {plWord(r.totals.result)} in {monthLabel(month)}
              {month === thisMonth ? ' so far' : ''}
            </div>
            <div class="plbig">{rs(r.totals.result)}</div>
            <div class="plsub">
              Earning <b>{rs(r.totals.earning)}</b> · Costs <b>{rs(r.totals.cost)}</b>
            </div>
            <div class="small muted">
              {shortDate(r.from)} to {shortDate(r.to)} · {r.totals.meters} m woven{hasLoans ? ' · ' + viewWords(ctx.loanView) : ''}
            </div>
            {hasLoans && (
              <div class="three">
                {[
                  ['none', 'Without loans'],
                  ['interest', 'After interest'],
                  ['all', 'After interest + principal'],
                ].map(([k, label]) => (
                  <button key={k} class={'tw' + (ctx.loanView === k ? ' on' : '')} onClick={() => ctx.setLoanView(k)}>
                    <span>{label}</span>
                    <b class={r.totals.results[k] < 0 ? 'out' : 'in'}>{rs(r.totals.results[k])}</b>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div class="card pchartcard mchart">
            <div class="phead">
              {pickedRow ? (
                <>
                  <span class="grow">
                    {dayShort(pickedRow.date)}: {plWord(pickedRow.result).toLowerCase()} <b>{rs(Math.abs(pickedRow.result))}</b>
                  </span>
                  <button class="linkbtn" onClick={() => pick(pickedRow.date)}>Open day ›</button>
                </>
              ) : (
                <span class="grow muted">Each day's profit or loss. Tap a bar.</span>
              )}
            </div>
            <PnlChart rows={r.days} month={monthKey(r.from)} picked={picked} onPick={(d) => setPicked(d === picked ? '' : d)} today={today} wide={inDesk} />
            <div class="pkey">
              <span><i style={{ background: PROFIT }} />Profit</span>
              <span><i style={{ background: LOSS }} />Loss</span>
            </div>
          </div>

          <div class="card mcosts">
            <h2>Costs by heading</h2>
            {r.order.map((h) => (
              <div class="pl" key={h}>
                <span>{h}</span>
                <b>{rs(r.totals.groups[h])}</b>
              </div>
            ))}
            <div class="pl ptotal">
              <span>Total costs</span>
              <b>{rs(r.totals.cost)}</b>
            </div>
          </div>

          {pm && (
            <div class="card mpm">
              <h2>Per meter woven</h2>
              <p class="small muted" style="margin-top:0">The month's money ÷ {pm.meters} m woven.</p>
              <div class="pl"><span>Earning a meter</span><b>{rsp(pm.earning)}</b></div>
              {pm.headings.map((h) => (
                <div class="pl small" key={h.label}>
                  <span class="muted">· {h.label}</span>
                  <span>{rsp(h.amount)}</span>
                </div>
              ))}
              <div class="pl"><span>Cost a meter</span><b>{rsp(pm.cost)}</b></div>
              <div class="pl ptotal">
                <span>{pm.result < 0 ? 'Loss a meter' : 'Profit a meter'}</span>
                <b class={pm.result < 0 ? 'out' : 'in'}>{rsp(Math.abs(pm.result))}</b>
              </div>
            </div>
          )}

          <div class="card ledger-card mdays">
            <table class="ptable">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Earning</th>
                  <th>Costs</th>
                  <th>P&L</th>
                  <th>So far</th>
                </tr>
              </thead>
              <tbody>
                {r.days
                  .slice()
                  .reverse()
                  .map((d) => (
                    <tr key={d.date} class={d.date === today ? 'today' : ''} onClick={() => pick(d.date)}>
                      <td>{Number(d.date.slice(8))}</td>
                      <td>{rs(d.earning)}</td>
                      <td>{rs(d.cost)}</td>
                      <td class={d.result < 0 ? 'out' : 'in'}>{rs(d.result)}</td>
                      <td class={d.running < 0 ? 'out' : 'in'}>{rs(d.running)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p class="small muted" style="margin:8px 4px 0">Newest first. Tap a day to see its details.</p>
          </div>
          </div>
        </>
      )}
    </div>
  );
}
