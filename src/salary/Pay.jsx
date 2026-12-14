import { useMemo, useState } from 'preact/hooks';
import { sal } from './store.js';
import { workerPay, advanceBalance, periodOf, periodLabel, shiftPeriod, sortByName, KINDS, payRows, beamPayRows } from '../lib/salary.js';
import { passingPay, fmtInt, beamName } from '../lib/beams.js';
import { monthLabel } from '../lib/dates.js';
import { rupees, toPaise } from '../lib/ledger.js';
import { ddmm, ddmmyyyy, shortDate } from '../lib/dates.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { NOT_ALLOWED } from '../lib/access.js';
import { Menu, MenuItem, run } from '../app/ui.jsx';
import { inDesk } from '../app/desk.js';

const r100 = (p) => Math.round(p) / 100;

export function PayView({ ctx }) {
  const { data, today, toast, name } = ctx;
  const [period, setPeriod] = useState(periodOf(today));
  const [cuts, setCuts] = useState({});
  const [noCut, setNoCut] = useState({});
  const [armed, setArmed] = useState('');
  const [open, setOpen] = useState('');
  // The web app's wide screen: the workers listed on the left, the one picked shown on the right.
  const [pick, setPick] = useState('');
  const [openId, setOpenId] = useState('');
  const menus = { openId, setOpenId };
  const mnames = {};
  for (const m of data.machineList) mnames[m.id] = m.name;

  const rows = useMemo(
    () =>
      sortByName(data.workerList)
        .map((w) => {
          const info = data.workerPay[w.id] || {};
          // A passing worker is paid once a month, with the month's second half.
          const beamPay = w.kind === 'beam' && period.endsWith('-2') ? passingPay(data.beams, ctx.beamRates, w.id, period.slice(0, 7)) : null;
          const calc = workerPay({ worker: w, amount: info.amount || 0, days: data.days, machines: data.machines, designs: data.designs, period, cutAbsent: !noCut[w.id], beamPay });
          const paid = data.pays.find((p) => p.period === period && p.workerId === w.id) || null;
          const balance = advanceBalance(data.advances, data.pays, w.id);
          return { w, info, calc, paid, balance };
        })
        .filter((r) => r.w.active !== false || r.paid || r.calc.gross > 0),
    [data, period, noCut]
  );

  const cutFor = (r) => {
    const max = Math.max(0, Math.min(r.calc.gross, r.balance));
    if (cuts[r.w.id] === undefined) return max;
    return Math.max(0, Math.min(toPaise(cuts[r.w.id]), r.calc.gross));
  };

  let toPay = 0;
  let paidSum = 0;
  let paidCount = 0;
  for (const r of rows) {
    if (r.paid) {
      paidSum += r.paid.net;
      paidCount += 1;
    } else toPay += Math.max(0, r.calc.gross - cutFor(r));
  }

  // Paying needs Add on Salary pay; a cash pay also writes the jacquard cashbook, so Add there too.
  // Undoing needs Delete (and Delete in the cashbook for a cash pay).
  const mayPay = (mode) => ctx.can('sal_pay', 'add') && (mode !== 'cash' || ctx.can('cash_jacquard', 'add'));
  const mayUndo = (p) => ctx.can('sal_pay', 'delete') && (!p.cashEntryId || ctx.can('cash_jacquard', 'delete'));
  function pay(r, mode) {
    if (!mayPay(mode)) return toast(mode === 'cash' && ctx.can('sal_pay', 'add') ? "A cash pay also goes in the cashbook, and this login can't add there." : NOT_ALLOWED.add);
    const key = r.w.id + ':' + mode;
    if (armed !== key) return setArmed(key);
    setArmed('');
    run(sal.payWorker({ period, worker: r.w, payInfo: r.info, calc: r.calc, advanceCut: cutFor(r), mode, by: name }), toast, 'Paid ' + r.w.name + '.');
  }

  function undo(r) {
    if (!mayUndo(r.paid)) return toast(NOT_ALLOWED.delete);
    const key = r.w.id + ':undo';
    if (armed !== key) return setArmed(key);
    setArmed('');
    run(sal.undoPay(r.paid, r.info, name), toast, 'Pay undone.');
  }

  function download() {
    try {
      const head = ['Worker', 'Type', 'Meters', 'Meter pay', 'Incentive meters', 'Incentive pay', 'Fixed / daily pay', 'Absent cut', 'Earned', 'Upad cut', 'Net', 'Paid'];
      const body = rows.map((r) => {
        const c = r.paid || r.calc;
        const cut = r.paid ? r.paid.advanceCut : cutFor(r);
        return [
          r.w.name,
          KINDS[r.w.kind] || r.w.kind,
          c.meters || null,
          c.meterPay ? r100(c.meterPay) : null,
          c.incMeters || null,
          c.incPay ? r100(c.incPay) : null,
          c.base ? r100(c.base) : null,
          c.absentCut ? r100(c.absentCut) : null,
          r100(c.gross),
          cut ? r100(cut) : null,
          r100(Math.max(0, c.gross - cut)),
          r.paid ? (r.paid.mode === 'cash' ? 'Cash ' : 'Bank ') + ddmmyyyy(r.paid.paidOn) : '',
        ];
      });
      const sheet = { name: 'Pay', widths: [18, 13, 9, 12, 10, 12, 12, 11, 12, 11, 12, 16], money: [3, 5, 6, 7, 8, 9, 10], rows: [head, ...body] };
      shareOrDownload(buildXlsx([sheet]), 'Salary ' + periodLabel(period).replace('–', ' to ') + '.xlsx', XLSX_MIME);
    } catch (e) {
      toast('Could not make the Excel file.');
    }
  }

  return (
    <div class="page paypage dwide">
      <div class="menubar">
        <button class="menu-btn" onClick={() => setPeriod(shiftPeriod(period, -1))} aria-label="Previous 15 days">‹</button>
        <div class="menu-date">{periodLabel(period)}</div>
        <button class="menu-btn" disabled={period >= periodOf(today)} onClick={() => setPeriod(shiftPeriod(period, 1))} aria-label="Next 15 days">›</button>
        <Menu id="more" {...menus} icon="⋯" align="right" ariaLabel="More">
          <MenuItem onSelect={download}>⬇️ Download Excel</MenuItem>
        </Menu>
      </div>

      <div class="card">
        <div class="grid2">
          <div><div class="k">Still to pay</div><div class="v">{rupees(toPay)}</div></div>
          <div><div class="k">Paid ({paidCount})</div><div class="v in">{rupees(paidSum)}</div></div>
        </div>
      </div>

      {!rows.length && <div class="card empty">No workers yet. Add them in More › Workers.</div>}

      <div class={inDesk && rows.length ? 'dsplit paysplit' : undefined}>
      {inDesk && rows.length > 0 && (
        <div class="dleft card paylist">
          {rows.map((r) => {
            const net = r.paid ? r.paid.net : Math.max(0, r.calc.gross - cutFor(r));
            const on = r.w.id === (pick || rows[0].w.id);
            return (
              <button key={r.w.id} class={'plrow' + (on ? ' on' : '') + (r.paid ? ' paid' : '')} onClick={() => { setPick(r.w.id); setArmed(''); }}>
                <span class="grow">
                  <b>{r.w.name}</b>
                  <small>{KINDS[r.w.kind]}</small>
                </span>
                <span class="plamt">
                  {rupees(net)}
                  <small>{r.paid ? '✓ Paid' : net > 0 ? 'To pay' : ''}</small>
                </span>
              </button>
            );
          })}
        </div>
      )}
      <div class={inDesk && rows.length ? 'dright' : undefined}>
      {(inDesk ? rows.filter((r) => r.w.id === (pick || (rows[0] && rows[0].w.id))) : rows).map((r) => {
        const { w, calc, paid } = r;
        const cut = cutFor(r);
        const net = Math.max(0, calc.gross - cut);
        const changed = paid && paid.gross !== calc.gross;
        return (
          <div class={'card paycard' + (paid ? ' paid' : '')} key={w.id}>
            <div class="row">
              <div class="grow">
                <b>{w.name}</b>
                <div class="small muted">{KINDS[w.kind]}{w.active === false ? ' · inactive' : ''}</div>
              </div>
              <div class="right">
                <div class="small muted">{paid ? 'Paid' : 'Net'}</div>
                <div class="netamt">{rupees(paid ? paid.net : net)}</div>
              </div>
            </div>

            <div class="paylines">
              {w.kind === 'meter' && (
                <>
                  <div class="pl"><span>Meters {calc.meters}</span><b>{rupees(calc.meterPay)}</b></div>
                  {calc.incMeters > 0 && <div class="pl"><span>Incentive {calc.incMeters} m</span><b>{rupees(calc.incPay)}</b></div>}
                </>
              )}
              {w.kind === 'beam' && (
                period.endsWith('-2') ? (
                  <div class="pl"><span>Beam pessing and pasrami: {calc.beams} beam{calc.beams === 1 ? '' : 's'} in {monthLabel(period.slice(0, 7))}</span><b>{rupees(calc.beamPay)}</b></div>
                ) : (
                  <div class="pl small muted"><span>Paid once a month, with the 16th to the month's end.</span></div>
                )
              )}
              {w.kind === 'daily' && (
                <div class="pl"><span>{calc.present + calc.half / 2} day{calc.present + calc.half / 2 === 1 ? '' : 's'} × {rupees(toPaise(r.info.amount || 0))}</span><b>{rupees(calc.base)}</b></div>
              )}
              {w.kind === 'monthly' && (
                <>
                  <div class="pl"><span>Half month of {rupees(toPaise(r.info.amount || 0))}</span><b>{rupees(calc.base)}</b></div>
                  {(calc.absent > 0 || calc.half > 0) && (
                    <label class="pl cutline">
                      <span>
                        <input type="checkbox" checked={!noCut[w.id]} disabled={!!paid} onChange={(e) => setNoCut({ ...noCut, [w.id]: !e.target.checked })} />{' '}
                        Cut {calc.absent + calc.half / 2} absent day{calc.absent + calc.half / 2 === 1 ? '' : 's'}
                      </span>
                      <b class="out">{calc.absentCut ? '−' + rupees(calc.absentCut) : rupees(0)}</b>
                    </label>
                  )}
                </>
              )}
              {!paid && r.balance > 0 && (
                <div class="pl">
                  <span>Upad due {rupees(r.balance)} · cut</span>
                  <input class="cutin" type="number" inputMode="decimal" min="0" step="1" value={cuts[w.id] === undefined ? r100(cut) : cuts[w.id]} onInput={(e) => setCuts({ ...cuts, [w.id]: e.target.value })} aria-label={'Upad cut for ' + w.name} />
                </div>
              )}
              {paid && paid.advanceCut > 0 && <div class="pl"><span>Upad cut</span><b class="out">−{rupees(paid.advanceCut)}</b></div>}
            </div>

            {calc.missing.length > 0 && (
              <div class="warn" style="margin:8px 0 0">
                ⚠️ {calc.missing.map((x) => x.meters + ' m on ' + (mnames[x.machineId] || '?') + ' (' + shortDate(x.date) + ')').join(', ')} have no design rate. Set the design in More › Machines.
              </div>
            )}

            {(calc.beamMissing || []).length > 0 && (
              <div class="warn" style="margin:8px 0 0">
                ⚠️ {calc.beamMissing.some((b) => b.how !== 'pasrami') ? 'No pessing charge for ' + [...new Set(calc.beamMissing.filter((b) => b.how !== 'pasrami').map((b) => fmtInt(b.ends)))].join(', ') + ' ends. ' : ''}{calc.beamMissing.some((b) => b.how === 'pasrami') ? 'No Beam pasrami lump sum set. ' : ''}Set it in More › Pessing and pasrami charges.
              </div>
            )}

            {(calc.lines.length > 0 || (calc.beamLines || []).length > 0) && (
              <button class="linkbtn" onClick={() => setOpen(open === w.id ? '' : w.id)}>{open === w.id ? 'Hide details' : 'Details'}</button>
            )}
            {open === w.id && (calc.beamLines || []).length > 0 && <BeamTable lines={calc.beamLines} />}
            {open === w.id && calc.lines.length > 0 && <MeterTable lines={calc.lines} names={mnames} />}

            {paid ? (
              <div class="paidline">
                <span>✓ Paid {paid.mode === 'cash' ? 'in cash' : 'by bank'} on {shortDate(paid.paidOn)}{paid.paidBy ? ' by ' + paid.paidBy : ''}</span>
                {mayUndo(r.paid) && <button class="btn small alt" onClick={() => undo(r)}>{armed === w.id + ':undo' ? 'Tap again to undo' : 'Undo'}</button>}
              </div>
            ) : (
              <div class="row" style="gap:8px;margin-top:10px">
                {mayPay('cash') && <button class="btn" disabled={calc.gross <= 0} onClick={() => pay(r, 'cash')}>{armed === w.id + ':cash' ? 'Tap again: ' + rupees(net) + ' cash' : 'Pay in cash'}</button>}
                {mayPay('bank') && <button class="btn alt" disabled={calc.gross <= 0} onClick={() => pay(r, 'bank')}>{armed === w.id + ':bank' ? 'Tap again: bank' : 'Pay by bank'}</button>}
              </div>
            )}
            {changed && <p class="small out" style="margin:8px 0 0">Meters or rates changed after paying (now {rupees(calc.gross)} earned). Undo and pay again to correct it.</p>}
          </div>
        );
      })}
      </div>
      </div>
      <p class="small muted">Cash pays go into the jacquard cashbook as a Wages (or Salary) entry.</p>
    </div>
  );
}

// ---- Details as tables (sorted by date, then machine; totals at the bottom) ----

const num = (v) => (Number(v) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const amt = (paise) => rupees(paise).replace('₹', '');

// Each date shows once, on the first row of its day (rowSpan); rows inside a day get a dashed line.
function byDay(rows) {
  return rows.map((r, i) => {
    const first = i === 0 || rows[i - 1].date !== r.date;
    let span = 1;
    if (first) while (i + span < rows.length && rows[i + span].date === r.date) span++;
    const last = i === rows.length - 1 || rows[i + 1].date !== r.date;
    return { r, span: first ? span : 0, last };
  });
}

function MeterTable({ lines, names }) {
  const t = payRows(lines, names);
  return (
    <div class="details tabled">
      <table class="ctable paytable">
        <thead><tr><th>Date</th><th>Machine</th><th class="num">Meters</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
        <tbody>
          {byDay(t.rows).map(({ r: l, span, last }, i) => (
            <tr key={i} class={'still' + (last ? '' : ' cont')}>
              {span > 0 && <td class="dt" rowSpan={span}>{ddmm(l.date)}</td>}
              <td>{l.machine}{l.incentive && <span class="inc">incentive</span>}</td>
              <td class="num">{num(l.meters)}</td>
              <td class="num">{num(l.rate)}</td>
              <td class="num">{amt(l.pay)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={2}>Total</td><td class="num">{num(t.meters)}</td><td /><td class="num">{amt(t.pay)}</td></tr></tfoot>
      </table>
    </div>
  );
}

function BeamTable({ lines }) {
  const t = beamPayRows(lines);
  return (
    <div class="details tabled">
      <table class="ctable paytable">
        <thead><tr><th>Date</th><th>Machine</th><th>Beam</th><th class="num">Ends</th><th class="num">Charge</th></tr></thead>
        <tbody>
          {byDay(t.rows).map(({ r: b, span, last }) => (
            <tr key={b.id} class={'still' + (last ? '' : ' cont')}>
              {span > 0 && <td class="dt" rowSpan={span}>{ddmm(b.date)}</td>}
              <td>{b.machineName}</td>
              <td>{beamName(b.slot).replace(/ beam$/, '')}{b.how === 'pasrami' ? ' · pasrami' : ''}</td>
              <td class="num">{fmtInt(b.ends)}</td>
              <td class="num">{b.charge == null ? '—' : amt(b.charge)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={3}>Total · {t.rows.length} beam{t.rows.length === 1 ? '' : 's'}</td><td /><td class="num">{amt(t.charge)}</td></tr></tfoot>
      </table>
    </div>
  );
}
