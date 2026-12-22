import { useState } from 'preact/hooks';
import { pnlFor, perMeter, withGst as addGst } from '../lib/pnl.js';
import { rupees as rsp } from '../lib/ledger.js';
import { monthKey, shiftMonth, monthLabel, lastDayOfMonth, shortDate, dayShort, ddmmyyyy } from '../lib/dates.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { Menu, MenuItem } from '../app/ui.jsx';
import { rs, short, plWord } from './fmt.js';
import { LoanSwitch, viewWords } from './LoanSwitch.jsx';
import { MachinesPanel } from './Machines.jsx';
import { inDesk } from '../app/desk.js';
import { useBills, useGstRate, storedKind, KIND_KEY, storedGst, GST_KEY } from './data.js';
import { billsFor } from '../lib/invoices.js';
import { useSnapshot } from './snapshot.js';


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
function PnlChart({ rows, month, picked, onPick, today, wide, billed }) {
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
      aria-label={(billed ? 'Challans of each day at the party prices' : 'Profit or loss of each day') + (best ? ', best ' + short(best.result) + ' on day ' + dayNo(best.date) : '') + (worst ? ', worst ' + short(worst.result) + ' on day ' + dayNo(worst.date) : '')}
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
          <title>{shortDate(r.date) + ': ' + (billed ? 'challans' : plWord(r.result).toLowerCase()) + ' ' + rs(Math.abs(r.result))}</title>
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
  // Earning by weaving (meters woven × the design's price) or by bills (every challan of this month at the party prices, billed or not,
  // before GST); the costs are the same both ways.
  const [kind, setKindState] = useState(storedKind);
  const byBills = kind === 'bills';
  const setKind = (k) => {
    setKindState(k);
    setPicked('');
    try {
      localStorage.setItem(KIND_KEY, k);
    } catch (e) {
      /* private mode: just this visit */
    }
  };
  const billData = useBills(byBills);
  // By bills, with GST or without (the tick next to the switch).
  const [withGst, setWithGstState] = useState(storedGst);
  const setWithGst = (v) => {
    setWithGstState(v);
    try {
      localStorage.setItem(GST_KEY, v ? '1' : '0');
    } catch (e) {
      /* private mode: just this visit */
    }
  };
  const hasLoans = ctx.pd.loans.length > 0;
  const r0 = pnlFor(input, month + '-01', lastDayOfMonth(month));
  useSnapshot(month === thisMonth && !!(ctx.canChange && ctx.canChange('pnl')), month, r0, ctx.name);
  // Woven with the GST tick: the earning with GST at the party prices' GST %.
  const wovenGst = !byBills && withGst;
  const gstRate = useGstRate(wovenGst);
  const r = wovenGst && gstRate.rate ? addGst(r0, gstRate.rate) : r0;
  // What each meter woven earned, cost and left this month.
  const pm = perMeter(r.totals, r.order);
  const months = [];
  for (let i = 0; i < 12; i++) {
    const mk = shiftMonth(thisMonth, -i);
    if (lastDayOfMonth(mk) >= start) months.push(mk);
  }
  const firstMonth = monthKey(start);
  const pickedRow = r.days.find((d) => d.date === picked) || null;
  const bl = byBills && billData.ready && !billData.error ? billsFor(billData.invoices, billData.challans, billData.prices, r.from, r.to) : null;
  // The P&L by bills: the sales (with GST or before, by the tick) less the same costs, each loan view too.
  const sales = bl ? (withGst ? bl.totals.total : bl.totals.base) : 0;
  const bt = bl && {
    billed: sales,
    gst: withGst,
    result: sales - r.totals.cost,
    results: Object.fromEntries(['none', 'interest', 'all'].map((k) => [k, sales - (r.totals.earning - r.totals.results[k])])),
  };
  const perDay = bl ? (withGst ? bl.byDateGst : bl.byDate) : {};
  const billBars = Object.keys(perDay).sort().filter((date) => perDay[date] > 0).map((date) => ({ date, result: perDay[date] }));
  const pickedBill = billBars.find((x) => x.date === picked) || null;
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
      if (bl) {
        sheets.push({
          name: 'Bills',
          widths: [12, 12, 26, 9, 14, 12, 14],
          money: [4, 5, 6],
          rows: [
            ['Date', 'Bill no.', 'Party', 'Sarees', 'Before GST', 'GST', 'Total'],
            ...[...bl.bills, ...bl.notBilled].map((x) => [x.date ? ddmmyyyy(x.date) : '', x.billed ? x.no : 'Not billed', x.party, x.sarees, x.base / 100, x.gst / 100, x.total / 100]),
            [b('Total'), '', '', b(bl.totals.sarees), b(bl.totals.base / 100), b(bl.totals.gst / 100), b(bl.totals.total / 100)],
            [],
            ['Costs', '', '', '', r.totals.cost / 100],
            ['Challans of ' + monthLabel(month) + ', billed or not, at the party prices'],
            [b('P&L by bills'), '', '', '', b(bt.result / 100)],
          ],
        });
      }
      shareOrDownload(buildXlsx(sheets), 'P&L ' + monthLabel(month) + (byBills ? ' by bills' : '') + (withGst ? ' with GST' : '') + '.xlsx', XLSX_MIME);
    } catch (e) {
      toast('Could not make the Excel file.');
    }
  }

  return (
    <div class="page monthpage dwide">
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
        <div class="kindsw" role="group" aria-label="Earning worked out from">
          <button class={byBills ? '' : 'on'} aria-pressed={!byBills} onClick={() => setKind('woven')}>Woven</button>
          <button class={byBills ? 'on' : ''} aria-pressed={byBills} onClick={() => setKind('bills')}>Bills</button>
        </div>
        <label class={'gsttick' + (withGst ? ' on' : '')}>
          <input type="checkbox" checked={withGst} onChange={(e) => setWithGst(e.currentTarget.checked)} />
          GST
        </label>
        <span class="grow" />
        <Menu id="more" openId={openId} setOpenId={setOpenId} icon="⋯" align="right" ariaLabel="More">
          <MenuItem onSelect={download}>⬇️ Download Excel ({monthLabel(month)})</MenuItem>
        </Menu>
      </div>

      {byBills && <BillsPart ctx={ctx} month={month} r={r} billData={billData} bl={bl} bt={bt} bars={billBars} picked={picked} pickedBill={pickedBill} setPicked={setPicked} hasLoans={hasLoans} />}

      {!byBills && (
        <div class="seg">
          <button class={part === 'days' ? 'on md' : ''} onClick={() => setPart('days')}>Days</button>
          <button class={part === 'machines' ? 'on md' : ''} onClick={() => setPart('machines')}>Machines</button>
        </div>
      )}

      {!byBills && part === 'machines' && <MachinesPanel key={month} ctx={ctx} month={month} />}

      {!byBills && part === 'days' && <LoanSwitch ctx={ctx} />}

      {wovenGst && gstRate.ready && !gstRate.rate && (
        <div class="card warnbox">
          {gstRate.error ? 'This login can\'t read the GST %, so this is shown without GST.' : 'No GST % is set yet, so this is shown without GST. Set it in Salary › Challan › ⋯ › Party prices.'}
        </div>
      )}

      {!byBills && part === 'days' && !r.days.length && (
        <div class="card empty">
          {r0.waiting && r0.waiting.cost > 0
            ? 'No day of ' + monthLabel(month) + ' has all its meters typed yet (they come 3 days later). Its costs so far, ' + rs(r0.waiting.cost) + ', wait for them.'
            : 'No days to show in ' + monthLabel(month) + '. The P&L starts on ' + shortDate(start) + '.'}
        </div>
      )}

      {!byBills && part === 'days' && r.days.length > 0 && (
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
              {shortDate(r.from)} to {shortDate(r.to)} · {r.totals.meters} m woven{r.totals.gst ? ' · with GST ' + rs(r.totals.gst) : ''}{hasLoans ? ' · ' + viewWords(ctx.loanView) : ''}
            </div>
            {r0.waiting && r0.waiting.cost > 0 && (
              <div class="small muted">
                ⏳ Meters are typed up to {shortDate(r.to)}. The costs of {shortDate(r0.waiting.from)}
                {r0.waiting.to !== r0.waiting.from ? ' to ' + shortDate(r0.waiting.to) : ''}, {rs(r0.waiting.cost)}, wait for their meters (they come 3 days later).
              </div>
            )}
            {(r0.gaps || []).length > 0 && (
              <div class="small warnbox" style="margin-top:6px">
                ⚠️ No meters and no stop reason: {r0.gaps.map((g) => g.name + ' on ' + g.dates.slice(0, 5).map(shortDate).join(', ') + (g.dates.length > 5 ? ' and ' + (g.dates.length - 5) + ' more' : '')).join('; ')}. Their earning is left out until the meters or a stop reason are typed in the sheet.
              </div>
            )}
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

// The P&L by bills: every challan of this month at the party prices, billed or not, whenever its
// bill was made (before GST, as GST isn't income), less the same costs
// as by weaving. The chart shows each day's challans; the list has every bill and what isn't billed yet.
export function BillsPart({ ctx, month, r, billData, bl, bt, bars, picked, pickedBill, setPicked, hasLoans }) {
  const { today } = ctx;
  const thisMonth = monthKey(today);
  if (!billData.ready) return <div class="card empty">Reading the bills…</div>;
  if (billData.error)
    return (
      <div class="card warnbox">
        <b>This login can't read the bills.</b>
        <p class="small" style="margin:6px 0 0">Open the P&L with the master login, or give this login the Invoices tick in Logins.</p>
      </div>
    );
  if (!r.days.length) return <div class="card empty">No days to show in {monthLabel(month)}. The P&L starts on {shortDate(ctx.start)}.</div>;
  const t = bl.totals;
  const per = (v) => rsp(Math.round(v / t.sarees));
  return (
    <>
      <LoanSwitch ctx={ctx} />
      {t.missing > 0 && (
        <div class="card warnbox">
          <p style="margin:0">
            ⚠ {t.missing === 1 ? '1 challan' : t.missing + ' challans'} this month {t.missing === 1 ? 'has' : 'have'} no quality or party price, so the sales are too low. Add the price in Salary › Challan › ⋯ › Party prices.
          </p>
        </div>
      )}
      <div class="mlayout">
        <div class={'card plcard msum ' + (bt.result < 0 ? 'loss' : 'profit')}>
          <div class="plk">
            {plWord(bt.result)} in {monthLabel(month)}
            {month === thisMonth ? ' so far' : ''} · by bills
          </div>
          <div class="plbig">{rs(bt.result)}</div>
          <div class="plsub">
            Sales <b>{rs(bt.billed)}</b> · Costs <b>{rs(r.totals.cost)}</b>
          </div>
          <div class="small muted">
            {t.challans === 1 ? '1 challan' : t.challans + ' challans'} · {t.sarees} sarees · {bt.gst ? 'with GST' : 'before GST'}{hasLoans ? ' · ' + viewWords(ctx.loanView) : ''}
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
                  <b class={bt.results[k] < 0 ? 'out' : 'in'}>{rs(bt.results[k])}</b>
                </button>
              ))}
            </div>
          )}
        </div>

        <div class="card pchartcard mchart">
          <div class="phead">
            {pickedBill ? (
              <span class="grow">
                {dayShort(pickedBill.date)}: challans <b>{rs(pickedBill.result)}</b>
              </span>
            ) : (
              <span class="grow muted">{bars.length ? 'Each day\'s challans at the party prices, ' + (bt.gst ? 'with GST' : 'before GST') + '. Tap a bar.' : 'No challans in ' + monthLabel(month) + (month === thisMonth ? ' yet.' : '.')}</span>
            )}
          </div>
          <PnlChart rows={bars} month={month} picked={picked} onPick={(d) => setPicked(d === picked ? '' : d)} today={today} wide={inDesk} billed />
          <div class="pkey">
            <span><i style={{ background: PROFIT }} />Challans</span>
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

        {t.sarees > 0 && (
          <div class="card mpm">
            <h2>Per saree</h2>
            <p class="small muted" style="margin-top:0">The month's money ÷ {t.sarees} sarees on challans.</p>
            <div class="pl"><span>Sales a saree</span><b>{per(bt.billed)}</b></div>
            <div class="pl"><span>Cost a saree</span><b>{per(r.totals.cost)}</b></div>
            <div class="pl ptotal">
              <span>{bt.result < 0 ? 'Loss a saree' : 'Profit a saree'}</span>
              <b class={bt.result < 0 ? 'out' : 'in'}>{per(Math.abs(bt.result))}</b>
            </div>
          </div>
        )}

        <div class="card ledger-card mdays">
          {bl.bills.length || bl.notBilled.length ? (
            <>
              <table class="ptable btable">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Bill no.</th>
                    <th>Party</th>
                    <th>Sarees</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {[...bl.notBilled, ...bl.bills.slice().reverse()].map((x) => (
                      <tr key={x.id}>
                        <td>{x.date ? shortDate(x.date) : ''}</td>
                        <td>{x.billed ? x.no + (x.part ? ' *' : '') : <span class="muted">Not billed</span>}</td>
                        <td class="bparty">{x.party}</td>
                        <td>{x.sarees}</td>
                        <td>{x.missing ? '⚠ ' : ''}{rs(bt.gst ? x.total : x.base)}</td>
                      </tr>
                    ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3}>Total</td>
                    <td>{t.sarees}</td>
                    <td>{rs(bt.gst ? t.total : t.base)}</td>
                  </tr>
                </tfoot>
              </table>
              <p class="small muted" style="margin:8px 4px 0">Every challan of {monthLabel(month)}, billed or not, at the party prices, {bt.gst ? 'with GST' : 'before GST'} (GST {rs(t.gst)}). Bills newest first.{bl.bills.some((x) => x.part) ? ' * The bill also holds challans of another month; only this month\'s part is here.' : ''}</p>
            </>
          ) : (
            <p class="muted" style="margin:4px">No challans in {monthLabel(month)}{month === thisMonth ? ' yet' : ''}.</p>
          )}
        </div>
      </div>
    </>
  );
}
