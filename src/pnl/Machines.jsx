import { useState } from 'preact/hooks';
import { machinesFor } from '../lib/pnl.js';
import { monthKey, shiftMonth, monthLabel, lastDayOfMonth, shortDate } from '../lib/dates.js';
import { Menu, MenuItem } from '../app/ui.jsx';
import { rs } from './fmt.js';

// Each loom's earning minus its meter wages: which loom pays for itself before the salaries,
// rent, electricity and the other costs.
export function MachinesView({ ctx }) {
  const { input, today, start, goTab } = ctx;
  const thisMonth = monthKey(today);
  const [month, setMonth] = useState(thisMonth);
  const [half, setHalf] = useState(Number(today.slice(8)) <= 15 ? '1' : '2');
  const [openId, setOpenId] = useState('');
  const last = lastDayOfMonth(month);
  const from = half === '2' ? month + '-16' : month + '-01';
  const to = half === '1' ? month + '-15' : last;
  const m = machinesFor(input, from, to);
  const firstMonth = monthKey(start);
  const months = [];
  for (let i = 0; i < 12; i++) {
    const mk = shiftMonth(thisMonth, -i);
    if (mk >= firstMonth) months.push(mk);
  }
  const anyMissing = m.rows.some((r) => r.noPrice || r.noRate);
  const empty = m.from > m.to;

  return (
    <div class="page">
      <div class="menubar">
        <button class="menu-btn" disabled={month <= firstMonth} onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>
        <Menu id="month" openId={openId} setOpenId={setOpenId} label={monthLabel(month)} ariaLabel="Month">
          {months.map((mk) => (
            <MenuItem key={mk} checked={mk === month} onSelect={() => setMonth(mk)}>
              {monthLabel(mk)}
              {mk === thisMonth ? ' (this month)' : ''}
            </MenuItem>
          ))}
        </Menu>
        <button class="menu-btn" disabled={month >= thisMonth} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month">›</button>
      </div>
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
            {shortDate(m.from)} to {shortDate(m.to)}. Left = earning minus the meter wages (incentive included) on that loom, before salaries, rent, electricity and other costs. The Day and Month tabs have the full P&L.
          </p>
          {anyMissing && (
            <button class="linkbtn" onClick={() => goTab('setup')}>
              ⚠️ Some meters have no price or no wage rate. Set the prices in Setup ›
            </button>
          )}
        </div>
      )}
    </div>
  );
}
