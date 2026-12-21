import { useEffect, useMemo, useState } from 'preact/hooks';
import { sal } from './store.js';
import { workerPay, advanceBalance, periodOf, periodLabel, periodRange, shiftPeriod, sortByName, KINDS, payRows, beamPayRows } from '../lib/salary.js';
import { halfOver, openingHalf, halfNotTyped, unmarkedDays, dayList, startCut, cashNotes, notesWords } from '../lib/payday.js';
import { lastCompleteDay } from '../lib/today.js';
import { passingPay, fmtInt, beamName } from '../lib/beams.js';
import { monthLabel } from '../lib/dates.js';
import { rupees, toPaise } from '../lib/ledger.js';
import { addDays, ddmm, ddmmyyyy, shortDate } from '../lib/dates.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { NOT_ALLOWED } from '../lib/access.js';
import { Menu, MenuItem, run } from '../app/ui.jsx';
import { inDesk } from '../app/desk.js';

const r100 = (p) => Math.round(p) / 100;

const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

export function PayView({ ctx }) {
  const { data, today, toast, name } = ctx;
  const [cuts, setCuts] = useState({});
  const [noCut, setNoCut] = useState({});
  const [armed, setArmed] = useState('');
  const [open, setOpen] = useState('');
  // The web app's wide screen: the workers listed on the left, the one picked shown on the right.
  const [pick, setPick] = useState('');
  const [openId, setOpenId] = useState('');
  const [askAll, setAskAll] = useState(false);
  const [paying, setPaying] = useState(false);
  const [printing, setPrinting] = useState(false);
  const menus = { openId, setOpenId };
  const mnames = {};
  for (const m of data.machineList) mnames[m.id] = m.name;

  // A half's rows: each worker's pay worked out, his pay if made, his upad still due, and (staff)
  // the days the looms ran with no attendance marked for him.
  const rowsFor = (p, nc = {}) =>
    sortByName(data.workerList)
      .map((w) => {
        const info = data.workerPay[w.id] || {};
        // A passing worker is paid once a month, with the month's second half.
        const beamPay = w.kind === 'beam' && p.endsWith('-2') ? passingPay(data.beams, ctx.beamRates, w.id, p.slice(0, 7)) : null;
        const calc = workerPay({ worker: w, amount: info.amount || 0, days: data.days, machines: data.machines, designs: data.designs, period: p, cutAbsent: !nc[w.id], beamPay });
        const paid = data.pays.find((x) => x.period === p && x.workerId === w.id) || null;
        const balance = advanceBalance(data.advances, data.pays, w.id);
        const unmarked = w.kind === 'monthly' || w.kind === 'daily' ? unmarkedDays(data.days, w.id, p, today) : [];
        return { w, info, calc, paid, balance, unmarked };
      })
      .filter((r) => r.w.active !== false || r.paid || r.calc.gross > 0);

  // Pay opens on the last finished half while anyone in it is unpaid, else on the running one.
  const [period, setPeriod] = useState(() => openingHalf(today, (p) => rowsFor(p).some((r) => !r.paid && r.calc.gross > 0)));
  const rows = useMemo(() => rowsFor(period, noCut), [data, period, noCut]);
  const { to } = periodRange(period);
  // A half is paid once it is over; a worker switched off (he left) can be paid before.
  const ended = halfOver(period, today);
  const mayPayNow = (r) => ended || r.w.active === false;
  const payFrom = shortDate(addDays(to, 1));
  // Days of a finished half whose meters aren't all typed yet: meter workers would be paid short.
  const notTyped = useMemo(() => (ended ? halfNotTyped(data.days, data.machineList, period, today) : []), [data.days, data.machineList, period, today, ended]);

  const cutFor = (r) => {
    if (cuts[r.w.id] === undefined) return startCut({ gross: r.calc.gross, balance: r.balance, usual: toPaise(r.info.upadCut || 0) });
    return Math.max(0, Math.min(toPaise(cuts[r.w.id]), r.calc.gross, Math.max(0, r.balance)));
  };
  const netOf = (r) => Math.max(0, r.calc.gross - cutFor(r));

  let toPay = 0;
  let paidSum = 0;
  let paidCount = 0;
  for (const r of rows) {
    if (r.paid) {
      paidSum += r.paid.net;
      paidCount += 1;
    } else toPay += netOf(r);
  }

  // Pay day: who can be paid together, and who is left for a look first (and why).
  const problem = (r) => {
    if (r.calc.missing.length) return 'no design rate for ' + Math.round(r.calc.missing.reduce((s, x) => s + x.meters, 0)) + ' m';
    if ((r.calc.beamMissing || []).length) return 'no pessing charge for some beams';
    if (r.unmarked.length) return 'no attendance on ' + plural(r.unmarked.length, 'day');
    if (netOf(r) <= 0) return '₹0 to pay';
    return '';
  };
  const due = rows.filter((r) => !r.paid && r.calc.gross > 0);
  const ready = due.filter((r) => mayPayNow(r) && !problem(r));
  const leftOut = due.filter((r) => mayPayNow(r) && problem(r));
  const readySum = ready.reduce((s, r) => s + netOf(r), 0);
  const notes = notesWords(cashNotes(ready.map(netOf)));
  const lastHalf = shiftPeriod(period, -1);
  const lastCash = data.pays.filter((x) => x.period === lastHalf && x.mode === 'cash').reduce((s, x) => s + (x.net || 0), 0);
  const typedTo = useMemo(() => (ended ? '' : lastCompleteDay(data.days, data.machineList, today)), [data.days, data.machineList, today, ended]);

  // Paying needs Add on Salary pay; a cash pay also writes the jacquard cashbook, so Add there too.
  // Undoing needs Delete (and Delete in the cashbook for a cash pay).
  const mayPay = (mode) => ctx.can('sal_pay', 'add') && (mode !== 'cash' || ctx.can('cash_jacquard', 'add'));
  const mayUndo = (p) => ctx.can('sal_pay', 'delete') && (!p.cashEntryId || ctx.can('cash_jacquard', 'delete'));
  function pay(r, mode) {
    if (!mayPay(mode)) return toast(mode === 'cash' && ctx.can('sal_pay', 'add') ? "A cash pay also goes in the cashbook, and this login can't add there." : NOT_ALLOWED.add);
    if (!mayPayNow(r)) return toast('This half runs till ' + shortDate(to) + ': pay from ' + payFrom + '.');
    const key = r.w.id + ':' + mode;
    if (armed !== key) return setArmed(key);
    setArmed('');
    run(sal.payWorker({ period, worker: r.w, payInfo: r.info, calc: r.calc, advanceCut: cutFor(r), mode, by: name }), toast, 'Paid ' + r.w.name + '.');
    return undefined;
  }

  function payAll() {
    if (!mayPay('cash')) return toast(NOT_ALLOWED.add);
    if (!ready.length) return undefined;
    const items = ready.map((r) => ({ worker: r.w, payInfo: r.info, calc: r.calc, advanceCut: cutFor(r) }));
    setPaying(true);
    run(sal.payWorkers({ period, items, mode: 'cash', by: name }), toast, 'Paid ' + plural(items.length, 'worker') + ' ' + rupees(readySum) + ' in cash.').then(() => {
      setPaying(false);
      setAskAll(false);
    });
    return undefined;
  }

  function undo(r) {
    if (!mayUndo(r.paid)) return toast(NOT_ALLOWED.delete);
    const key = r.w.id + ':undo';
    if (armed !== key) return setArmed(key);
    setArmed('');
    run(sal.undoPay(r.paid, r.info, name), toast, 'Pay undone.');
    return undefined;
  }

  // The list to sign: printed by itself (the page shows only it while printing).
  useEffect(() => {
    if (!printing) return undefined;
    const t = setTimeout(() => {
      window.print();
      setPrinting(false);
    }, 80);
    return () => clearTimeout(t);
  }, [printing]);

  function download() {
    try {
      const head = ['Worker', 'Type', 'Meters', 'Meter pay', 'Incentive meters', 'Incentive pay', 'Fixed / daily pay', 'Absent cut', 'Earned', 'Advance cut', 'Net', 'Paid'];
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

  if (printing) return <SignList period={period} rows={rows.filter((r) => r.paid || r.calc.gross > 0)} cutFor={cutFor} />;

  return (
    <div class="page paypage dwide">
      <div class="menubar">
        <button class="menu-btn" onClick={() => { setPeriod(shiftPeriod(period, -1)); setAskAll(false); }} aria-label="Previous 15 days">‹</button>
        <div class="menu-date">{periodLabel(period)}</div>
        <button class="menu-btn" disabled={period >= periodOf(today)} onClick={() => { setPeriod(shiftPeriod(period, 1)); setAskAll(false); }} aria-label="Next 15 days">›</button>
        <Menu id="more" {...menus} icon="⋯" align="right" ariaLabel="More">
          <MenuItem onSelect={download}>⬇️ Download Excel</MenuItem>
          <MenuItem onSelect={() => setPrinting(true)}>🖨️ List to sign</MenuItem>
        </Menu>
      </div>

      <div class="card">
        <div class="grid2">
          <div><div class="k">{ended ? 'Still to pay' : 'Earned so far'}</div><div class="v">{rupees(toPay)}</div></div>
          <div><div class="k">Paid ({paidCount})</div><div class="v in">{rupees(paidSum)}</div></div>
        </div>
      </div>

      {rows.length > 0 && !ended && (
        <div class="card payday">
          <h2>💵 Pay day from {payFrom}</h2>
          <p class="small" style="margin:-4px 0 6px">
            This half runs till {shortDate(to)}, so it can be paid from {payFrom}. So far about <b>{rupees(toPay)}</b> for {plural(due.length, 'worker')}{typedTo ? ', with meters typed up to ' + shortDate(typedTo) : ''}: meters come later, so it will be more.
          </p>
          {lastCash > 0 && <p class="small muted" style="margin:0">Last half ({periodLabel(lastHalf)}): {rupees(lastCash)} paid in cash.</p>}
          <p class="small muted" style="margin:6px 0 0">A worker who left can be paid now: switch him off in More › Workers.</p>
        </div>
      )}

      {rows.length > 0 && ended && (due.length > 0 || paidCount > 0) && (
        <div class="card payday">
          {due.length === 0 ? (
            <>
              <h2>✓ Everyone is paid for {periodLabel(period)}</h2>
              <button class="btn small alt" onClick={() => setPrinting(true)}>🖨️ List to sign</button>
            </>
          ) : (
            <>
              <h2>💵 Pay day · {periodLabel(period)}</h2>
              {ready.length > 0 && (
                <>
                  <div class="paycash">{rupees(readySum)} <span>in cash for {plural(ready.length, 'worker')}</span></div>
                  <p class="small" style="margin:2px 0 8px">Notes: {notes}</p>
                </>
              )}
              {notTyped.length > 0 && (
                <div class="warn" style="margin:0 0 8px">⏳ Meters for {dayList(notTyped)} aren't all typed yet (they come 3 days later). Meter workers paid now get less than they earned.</div>
              )}
              {leftOut.length > 0 && (
                <p class="small" style="margin:0 0 8px">
                  Not in Pay all, check first: {leftOut.map((r) => r.w.name + ' (' + problem(r) + ')').join(', ')}.
                </p>
              )}
              {askAll ? (
                <div class="askbox">
                  <p>Pay {plural(ready.length, 'worker')} <b>{rupees(readySum)}</b> in cash? Count the cash first: {notes}.</p>
                  <button class="btn" disabled={paying} onClick={payAll}>{paying ? 'Paying…' : 'Yes, pay all'}</button>
                  <button class="btn alt" style="margin-top:8px" disabled={paying} onClick={() => setAskAll(false)}>Go back</button>
                </div>
              ) : (
                <div class="row" style="gap:8px">
                  {mayPay('cash') && ready.length > 0 && <button class="btn" onClick={() => setAskAll(true)}>Pay all in cash</button>}
                  <button class="btn alt" onClick={() => setPrinting(true)}>🖨️ List to sign</button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {!rows.length && <div class="card empty">No workers yet. Add them in More › Workers.</div>}

      <div class={inDesk && rows.length ? 'dsplit paysplit' : undefined}>
      {inDesk && rows.length > 0 && (
        <div class="dleft card paylist">
          {rows.map((r) => {
            const net = r.paid ? r.paid.net : netOf(r);
            const on = r.w.id === (pick || rows[0].w.id);
            return (
              <button key={r.w.id} class={'plrow' + (on ? ' on' : '') + (r.paid ? ' paid' : '')} onClick={() => { setPick(r.w.id); setArmed(''); }}>
                <span class="grow">
                  <b>{r.w.name}</b>
                  <small>{KINDS[r.w.kind]}</small>
                </span>
                <span class={'plamt' + (!r.paid && net === 0 && r.calc.gross > 0 ? ' zero' : '')}>
                  {rupees(net)}
                  <small>{r.paid ? '✓ Paid' : net > 0 ? 'To pay' : r.calc.gross > 0 ? 'Nothing left' : ''}</small>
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
        const net = netOf(r);
        const zero = !paid && net === 0 && calc.gross > 0;
        const changed = paid && paid.gross !== calc.gross;
        const usual = toPaise(r.info.upadCut || 0);
        return (
          <div class={'card paycard' + (paid ? ' paid' : '')} key={w.id}>
            <div class="row">
              <div class="grow">
                <b>{w.name}</b>
                <div class="small muted">{KINDS[w.kind]}{w.active === false ? ' · inactive' : ''}</div>
              </div>
              <div class="right">
                <div class="small muted">{paid ? 'Paid' : 'Net'}</div>
                <div class={'netamt' + (zero ? ' zero' : '')}>{rupees(paid ? paid.net : net)}</div>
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
                  <div class="pl"><span>Beam pessing: {calc.beams} beam{calc.beams === 1 ? '' : 's'} in {monthLabel(period.slice(0, 7))}</span><b>{rupees(calc.beamPay)}</b></div>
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
                  <span>Advance due {rupees(r.balance)} · cut{usual > 0 ? ' (usual ' + rupees(usual) + ')' : ''}</span>
                  <input class="cutin" type="number" inputMode="decimal" min="0" step="1" value={cuts[w.id] === undefined ? r100(cut) : cuts[w.id]} onInput={(e) => setCuts({ ...cuts, [w.id]: e.target.value })} aria-label={'Advance cut for ' + w.name} />
                </div>
              )}
              {paid && paid.advanceCut > 0 && <div class="pl"><span>Advance cut</span><b class="out">−{rupees(paid.advanceCut)}</b></div>}
            </div>

            {zero && (
              <p class="small out" style="margin:6px 0 0">
                ₹0 to pay: all he earned goes to his advance. Lower the cut above{usual > 0 ? '' : ', or set his usual cut in More › Workers'} if he needs cash.
              </p>
            )}

            {!paid && r.unmarked.length > 0 && (
              <div class="warn" style="margin:8px 0 0">
                ⚠️ No attendance marked on {plural(r.unmarked.length, 'day')} the looms ran ({dayList(r.unmarked)}): {w.kind === 'monthly' ? 'he is paid for them as present' : "they aren't paid"}. Mark them on the daily sheet first.
              </div>
            )}

            {calc.missing.length > 0 && (
              <div class="warn" style="margin:8px 0 0">
                ⚠️ {calc.missing.map((x) => x.meters + ' m on ' + (mnames[x.machineId] || '?') + ' (' + shortDate(x.date) + ')').join(', ')} have no design rate. Set the design in More › Machines.
              </div>
            )}

            {(calc.beamMissing || []).length > 0 && (
              <div class="warn" style="margin:8px 0 0">
                ⚠️ No pessing charge for {[...new Set(calc.beamMissing.map((b) => fmtInt(b.ends)))].join(', ')} ends. Set it in More › Pessing charges.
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
            ) : !mayPayNow(r) ? (
              <p class="small muted" style="margin:10px 0 0">Pay from {payFrom}, when this half is over.</p>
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

// The list to sign on pay day: every worker of the half with his pay, and a box to sign.
function SignList({ period, rows, cutFor }) {
  const work = (r) => {
    const c = r.paid || r.calc;
    if (r.w.kind === 'meter') return fmtInt(Math.round((c.meters || 0) + (c.incMeters || 0))) + ' m';
    if (r.w.kind === 'beam') return (c.beams || 0) + ' beams';
    if (r.w.kind === 'daily') return (r.calc.present + r.calc.half / 2) + ' days';
    return 'Half month';
  };
  let total = 0;
  const lines = rows.map((r, i) => {
    const gross = r.paid ? r.paid.gross : r.calc.gross;
    const cut = r.paid ? r.paid.advanceCut || 0 : cutFor(r);
    const net = r.paid ? r.paid.net : Math.max(0, gross - cut);
    total += net;
    return { i: i + 1, r, gross, cut, net };
  });
  return (
    <div class="signlist">
      <h2>Tashi Creation · Salary {periodLabel(period)}</h2>
      <table>
        <thead><tr><th>No.</th><th>Worker</th><th>Work</th><th class="num">Earned</th><th class="num">Advance cut</th><th class="num">Net</th><th>Paid</th><th class="sign">Signature</th></tr></thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.r.w.id}>
              <td>{l.i}</td>
              <td>{l.r.w.name}</td>
              <td>{work(l.r)}</td>
              <td class="num">{amt(l.gross)}</td>
              <td class="num">{l.cut ? amt(l.cut) : ''}</td>
              <td class="num"><b>{amt(l.net)}</b></td>
              <td>{l.r.paid ? (l.r.paid.mode === 'cash' ? 'Cash' : 'Bank') + ' ' + ddmm(l.r.paid.paidOn) : ''}</td>
              <td class="sign" />
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={5}>Total · {lines.length} workers</td><td class="num"><b>{amt(total)}</b></td><td colSpan={2} /></tr></tfoot>
      </table>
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
