import { useState } from 'preact/hooks';
import { profitRanking } from '../lib/pnl.js';
import { lastDayOfMonth, shortDate } from '../lib/dates.js';
import { rs } from './fmt.js';

const fmtM = (n) => Math.round(Number(n) || 0).toLocaleString('en-IN');
// Paise a meter as rupees with paise: "₹14.50", "−₹3.20".
const perM = (paise) => (paise < 0 ? '−₹' : '₹') + (Math.abs(paise) / 100).toFixed(2);

// Which looms and designs make money: each one's earning, its meter wages and a share of every other
// cost by its meters, ranked by profit a meter after all costs; and the break-even, the meters a day
// the unit needs to stop losing money. Shown in the Month tab (Days | Machines).
export function MachinesPanel({ ctx, month }) {
  const { input, start, goTab } = ctx;
  const [half, setHalf] = useState('m');
  const [by, setBy] = useState('machine');
  const last = lastDayOfMonth(month);
  const from = half === '2' ? month + '-16' : month + '-01';
  const to = half === '1' ? month + '-15' : last;
  const m = profitRanking(input, from, to, by);
  const anyMissing = m.rows.some((r) => r.noPrice || r.noRate);
  const empty = m.from > m.to || !m.rows.length;
  const be = m.breakEven;

  return (
    <>
      <div class="seg">
        <button class={half === '1' ? 'on md' : ''} onClick={() => setHalf('1')}>1–15</button>
        <button class={half === '2' ? 'on md' : ''} onClick={() => setHalf('2')}>16–{Number(last.slice(8))}</button>
        <button class={half === 'm' ? 'on md' : ''} onClick={() => setHalf('m')}>Month</button>
      </div>
      <div class="seg">
        <button class={by === 'machine' ? 'on md' : ''} onClick={() => setBy('machine')}>Looms</button>
        <button class={by === 'design' ? 'on md' : ''} onClick={() => setBy('design')}>Designs</button>
      </div>

      {empty ? (
        <div class="card empty">Nothing woven to show for these days{m.from > m.to ? '. The P&L starts on ' + shortDate(start) : ''}.</div>
      ) : (
        <>
          {be && (
            <div class={'card breakeven ' + (be.need != null && be.perDay >= be.need ? 'ok' : 'low')}>
              {be.need != null ? (
                <>
                  <div class="be-big">
                    Break-even <b>{fmtM(be.need)} m a day</b> · woven <b>{fmtM(be.perDay)} m a day</b>
                  </div>
                  <p class="small" style="margin:4px 0 0">
                    {be.perDay >= be.need ? 'Above it: the unit makes money at this pace.' : 'Below it: the unit loses money at this pace.'} After wages and electricity each meter leaves {perM(be.margin)}; the other costs come to {rs(be.fixedPerDay)} a day.
                  </p>
                </>
              ) : (
                <div class="be-big">After wages and electricity nothing is left a meter, so no pace covers the costs.</div>
              )}
            </div>
          )}
          <div class="card ledger-card">
            <table class="ptable mtable">
              <thead>
                <tr>
                  <th>{by === 'design' ? 'Design' : 'Loom'}</th>
                  <th>Meters</th>
                  <th>Earning</th>
                  <th>Wages</th>
                  <th>Profit</th>
                  <th>a meter</th>
                </tr>
              </thead>
              <tbody>
                {m.rows.map((r) => (
                  <tr key={r.key}>
                    <td>
                      {r.name}
                      {(r.noPrice > 0 || r.noRate > 0) && <span title="Price or wage rate missing"> ⚠️</span>}
                    </td>
                    <td>{fmtM(r.meters)}</td>
                    <td>{rs(r.earning)}</td>
                    <td>{rs(r.wages)}</td>
                    <td class={r.profit < 0 ? 'out' : r.profit > 0 ? 'in' : ''}>{rs(r.profit)}</td>
                    <td class={r.perMeter < 0 ? 'out' : r.perMeter > 0 ? 'in' : ''}>{perM(r.perMeter)}</td>
                  </tr>
                ))}
                <tr class="tot">
                  <td>Total</td>
                  <td>{fmtM(m.totals.meters)}</td>
                  <td>{rs(m.totals.earning)}</td>
                  <td>{rs(m.totals.wages)}</td>
                  <td class={m.totals.profit < 0 ? 'out' : 'in'}>{rs(m.totals.profit)}</td>
                  <td>{m.totals.meters ? perM(m.totals.profit / m.totals.meters) : ''}</td>
                </tr>
              </tbody>
            </table>
            <p class="small muted" style="margin:8px 4px 0">
              {shortDate(m.from)} to {shortDate(m.to)}, best a meter first. Wages: meter wages with incentive{by === 'machine' ? ', and Beam pessing on that loom' : ''}. Profit: earning minus wages and a share of every other cost by meters ({rs(m.totals.other)} in all: salaries, rent, electricity, cash, bank{input.loanView === 'none' ? '' : ', loans'}).
            </p>
            {anyMissing && (
              <button class="linkbtn" onClick={() => goTab('setup')}>
                ⚠️ Some meters have no price or no wage rate. Set the prices in Setup ›
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
}
