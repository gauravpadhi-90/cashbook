import { useState } from 'preact/hooks';
import { machinesFor } from '../lib/pnl.js';
import { monthKey, lastDayOfMonth, shortDate } from '../lib/dates.js';
import { rs } from './fmt.js';

// Each loom's earning minus its meter wages: which loom pays for itself before the salaries,
// rent, electricity, loans and the other costs. Shown in the Month tab (Days | Machines).
export function MachinesPanel({ ctx, month }) {
  const { input, today, start, goTab } = ctx;
  const thisMonth = monthKey(today);
  const [half, setHalf] = useState(month === thisMonth ? (Number(today.slice(8)) <= 15 ? '1' : '2') : 'm');
  const last = lastDayOfMonth(month);
  const from = half === '2' ? month + '-16' : month + '-01';
  const to = half === '1' ? month + '-15' : last;
  const m = machinesFor(input, from, to);
  const anyMissing = m.rows.some((r) => r.noPrice || r.noRate);
  const empty = m.from > m.to;

  return (
    <>
      <div class="seg">
        <button class={half === '1' ? 'on md' : ''} onClick={() => setHalf('1')}>1–15</button>
        <button class={half === '2' ? 'on md' : ''} onClick={() => setHalf('2')}>16–{Number(last.slice(8))}</button>
        <button class={half === 'm' ? 'on md' : ''} onClick={() => setHalf('m')}>Month</button>
      </div>

      {empty ? (
        <div class="card empty">Nothing to show for these days. The P&L starts on {shortDate(start)}.</div>
      ) : (
        <div class="card ledger-card">
          <table class="ptable mtable">
            <thead>
              <tr>
                <th>Loom</th>
                <th>Meters</th>
                <th>Earning</th>
                <th>Wages</th>
                <th>Left</th>
              </tr>
            </thead>
            <tbody>
              {m.rows.map((r) => (
                <tr key={r.machineId}>
                  <td>
                    {r.name}
                    {(r.noPrice > 0 || r.noRate > 0) && <span title="Price or wage rate missing"> ⚠️</span>}
                  </td>
                  <td>{r.meters || '–'}</td>
                  <td>{rs(r.earning)}</td>
                  <td>{rs(r.wages)}</td>
                  <td class={r.left < 0 ? 'out' : r.left > 0 ? 'in' : ''}>{rs(r.left)}</td>
                </tr>
              ))}
              <tr class="tot">
                <td>Total</td>
                <td>{m.totals.meters}</td>
                <td>{rs(m.totals.earning)}</td>
                <td>{rs(m.totals.wages)}</td>
                <td class={m.totals.left < 0 ? 'out' : 'in'}>{rs(m.totals.left)}</td>
              </tr>
            </tbody>
          </table>
          <p class="small muted" style="margin:8px 4px 0">
            {shortDate(m.from)} to {shortDate(m.to)}. Left = earning minus the meter wages (incentive included) and beam passing on that loom, before salaries, rent, electricity, loans and other costs.
          </p>
          {anyMissing && (
            <button class="linkbtn" onClick={() => goTab('setup')}>
              ⚠️ Some meters have no price or no wage rate. Set the prices in Setup ›
            </button>
          )}
        </div>
      )}
    </>
  );
}
