import { useMemo, useState } from 'preact/hooks';
import { store } from '../store/index.js';
import { UNITS, monthReport, rupees } from '../lib/ledger.js';
import { monthKey, shiftMonth, monthLabel, shortDate, dateOfMs } from '../lib/dates.js';
import { canLockMonth } from '../lib/cashchecks.js';
import { run } from './ui.jsx';
import { reportWorkbook } from '../lib/report.js';
import { XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';

const MARK = { perfect: '✓', diff: '≠', missed: '✗', pending: '…' };

// A month the owner has checked: locked, so only the owner can add, change or delete its entries.
function LockCard({ ctx, month }) {
  const { unit, data, today, toast, name } = ctx;
  const [sure, setSure] = useState(false);
  const master = !!(ctx.access && ctx.access.master);
  const lock = (data.locks || {})[month];
  const label = monthLabel(month);
  if (lock) {
    return (
      <div class="card">
        <h2>🔒 {label} is locked</h2>
        <p class="small muted" style="margin-top:-4px">
          Locked{lock.by ? ' by ' + lock.by : ''}{lock.at ? ' on ' + shortDate(dateOfMs(lock.at)) : ''}. {master ? 'Only you can add, change or delete its entries now.' : 'Only the owner can change its entries now.'}
        </p>
        {master && (
          <button class="btn small alt" onClick={() => { setSure(false); run(store.unlockMonth(unit, month, name), toast, label + ' unlocked.'); }}>Unlock</button>
        )}
      </div>
    );
  }
  if (!master || !canLockMonth(month, today)) return null;
  return (
    <div class="card">
      <h2>🔒 Lock {label}</h2>
      <p class="small muted" style="margin-top:-4px">Once you have checked this month, lock it. Then only you can add, change or delete its entries, so its report stays the same.</p>
      <button class="btn small" onClick={() => {
        if (!sure) return setSure(true);
        setSure(false);
        run(store.lockMonth(unit, month, name), toast, label + ' locked.');
        return undefined;
      }}>{sure ? 'Tap again to lock ' + label : 'Lock ' + label}</button>
    </div>
  );
}

function Cats({ title, list, total, cls }) {
  if (!list.length) return null;
  return (
    <div class="card">
      <h2>{title}</h2>
      {list.map((c) => (
        <div class="catrow" key={c.category}>
          <div class="row">
            <div class="grow">{c.category} <span class="small muted">· {c.count}</span></div>
            <b class={cls}>{rupees(c.total)}</b>
          </div>
          <div class="bar"><i class={cls} style={{ width: Math.max(2, Math.round((c.total / (total || 1)) * 100)) + '%' }} /></div>
        </div>
      ))}
    </div>
  );
}

export function Report({ ctx }) {
  const { unit, data, today, toast } = ctx;
  const [month, setMonth] = useState(monthKey(today));
  const r = useMemo(() => monthReport(data.entries, data.settings, data.days, month, today), [data, month, today]);
  const canNext = month < monthKey(today);
  const canPrev = month > monthKey(data.settings.startDate);

  function download() {
    try {
      const bytes = reportWorkbook(r, UNITS[unit].name, monthLabel(month));
      shareOrDownload(bytes, 'Cashbook ' + UNITS[unit].short + ' ' + monthLabel(month) + '.xlsx', XLSX_MIME);
    } catch (e) {
      toast('Could not make the Excel file.');
    }
  }

  return (
    <div class="page">
      <div class="datebar">
        <button disabled={!canPrev} onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
        <div class="mid">{monthLabel(month)}</div>
        <button disabled={!canNext} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
      </div>

      <button class="card rowcard" onClick={() => ctx.goTab('bills')}>
        <span class="grow">🧾 Bills for expenses</span>
        <span>›</span>
      </button>

      {r.empty ? (
        <div class="card empty">No days of this month are in the cashbook.</div>
      ) : (
        <>
          <div class="card">
            <div class="grid2">
              <div><div class="k">Opening</div><div class="v">{rupees(r.opening)}</div></div>
              <div><div class="k">Closing</div><div class="v">{rupees(r.closing)}</div></div>
              <div><div class="k">Cash in</div><div class="v in">{rupees(r.cashIn)}</div></div>
              <div><div class="k">Cash out</div><div class="v out">{rupees(r.cashOut)}</div></div>
            </div>
            <button class="btn" style="margin-top:12px" onClick={download}>⬇️ Download Excel</button>
          </div>

          <Cats title="Where the cash went" list={r.catsOut} total={r.cashOut} cls="out" />
          <Cats title="Where the cash came from" list={r.catsIn} total={r.cashIn} cls="in" />

          <div class="card">
            <h2>Day by day</h2>
            <table class="days">
              <thead><tr><th>Date</th><th>In</th><th>Out</th><th>Closing</th><th>Count</th></tr></thead>
              <tbody>
                {r.daily.slice().reverse().map((d) => (
                  <tr key={d.date}>
                    <td>{shortDate(d.date)}</td>
                    <td class="in">{d.cashIn ? rupees(d.cashIn) : ''}</td>
                    <td class="out">{d.cashOut ? rupees(d.cashOut) : ''}</td>
                    <td>{rupees(d.closing)}</td>
                    <td class={'mk ' + d.status}>{MARK[d.status] || ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p class="small muted" style="margin-bottom:0">Count: ✓ matched · ≠ difference · ✗ missed</p>
          </div>
          <LockCard key={month} ctx={ctx} month={month} />
        </>
      )}
    </div>
  );
}
