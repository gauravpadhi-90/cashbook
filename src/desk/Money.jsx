// The web app's money pages, made wide for a big screen: every worker's pay for a half month, the
// cash book with a running balance, and the bank statements of the business accounts.
// These pages read; paying, upad, cash entries and statement uploads stay on the phone screens,
// opened from the ✏️ buttons. Personal bank accounts never show here.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { shortDate, monthKey, monthLabel, shiftMonth, monthDays } from '../lib/dates.js';
import { fmtInt } from '../lib/beams.js';
import { rs } from '../pnl/fmt.js';
import { rupees, ledgerList, UNITS } from '../lib/ledger.js';
import { listSheets } from '../lib/report.js';
import { periodOf, periodRange, periodLabel, shiftPeriod } from '../lib/salary.js';
import { rowView } from '../lib/statement.js';
import { monthsSince } from '../lib/deskSales.js';
import { payTable, payByLoom, upadIn, cashByCategory, findCash, bankAccounts, bankRows } from '../lib/deskWork.js';
import { paySheets, bankSheets } from '../lib/deskSheets.js';
import { backend } from '../store/index.js';
import { makeBankStore } from '../store/bankActions.js';
import { DataTable, PageBar, PeriodPick, Pick, Seg, Find, Chips, excel } from './Table.jsx';
import { Wait, Entry } from './Work.jsx';

const KIND_WORD = { meter: 'Per meter', monthly: 'Monthly', daily: 'Daily wage', beam: 'Per beam' };
const exact = (p) => rupees(Math.round(p || 0));
const balText = (b) => (b == null ? '—' : exact(Math.abs(b)) + (b < 0 ? ' Dr' : ''));
const sum = (rows, f) => rows.reduce((s, r) => s + (f(r) || 0), 0);
const monthEnd = (m, today) => {
  const last = monthDays(m).slice(-1)[0];
  return last > today ? today : last;
};

// ---------------------------------------------------------------- Salary ------------------------
export function SalaryPage({ ctx }) {
  const { data, today, openPanel } = ctx;
  const now = periodOf(today);
  const [period, setPeriod] = useState(now);
  const [kind, setKind] = useState('');
  const [show, setShow] = useState('all');
  const [q, setQ] = useState('');
  const all = useMemo(
    () =>
      data.ready
        ? payTable({
            workerList: data.workerList,
            workerPay: data.workerPay,
            days: data.days,
            machines: data.machines,
            designs: data.designs,
            period,
            pays: data.pays,
            advances: data.advances,
            beams: data.beams,
            beamRates: data.beamRates,
          })
        : [],
    [data, period],
  );
  if (!data.ready) return <Wait data={data} />;
  const words = q.trim().toLowerCase();
  const rows = all.filter(
    (r) => (!kind || r.kind === kind) && (show === 'all' || (show === 'paid' ? !!r.paid : !r.paid)) && (!words || r.name.toLowerCase().includes(words)),
  );
  const title = 'Salary ' + periodLabel(period);
  const paidRows = all.filter((r) => r.paid);
  const upadLeft = sum(all, (r) => Math.max(0, r.upad));
  const missing = all.filter((r) => r.missing).length;
  const cols = [
    { key: 'name', label: 'Worker', sort: (r) => r.name, cell: (r) => <b>{r.name}</b> },
    { key: 'kind', label: 'Type', sort: (r) => r.kind, cell: (r) => KIND_WORD[r.kind] || r.kind },
    {
      key: 'work',
      label: 'Meters / days',
      r: true,
      sort: (r) => (r.kind === 'meter' ? r.meters + r.incMeters : r.kind === 'beam' ? r.beams : r.present + r.half / 2),
      cell: (r) =>
        r.kind === 'meter'
          ? fmtInt(r.meters + r.incMeters) + ' m'
          : r.kind === 'beam'
            ? r.beams + (r.beams === 1 ? ' beam' : ' beams')
            : r.present + r.half / 2 + ' days' + (r.absent ? ' · ' + r.absent + ' absent' : ''),
    },
    { key: 'earned', label: 'Earned', r: true, sort: (r) => r.earned, cell: (r) => rs(r.earned) },
    { key: 'upad', label: 'Advance left', r: true, sort: (r) => r.upad, cell: (r) => (r.upad > 0 ? rs(r.upad) : '—') },
    { key: 'cut', label: 'Advance cut', r: true, sort: (r) => (r.paid ? r.paid.cut : r.cut), cell: (r) => ((r.paid ? r.paid.cut : r.cut) ? rs(r.paid ? r.paid.cut : r.cut) : '—') },
    {
      key: 'pay',
      label: 'Paid / to pay',
      r: true,
      sort: (r) => (r.paid ? -1 : r.toPay),
      cell: (r) =>
        r.paid ? (
          <span class="tag ok">Paid {rs(r.paid.net)}</span>
        ) : r.toPay ? (
          <span class="tag warn">To pay {rs(r.toPay)}</span>
        ) : (
          <span class="muted">Nothing</span>
        ),
    },
    {
      key: 'on',
      label: 'Paid on',
      sort: (r) => (r.paid ? r.paid.on : ''),
      cell: (r) => (r.paid ? (r.paid.mode === 'cash' ? '💵 ' : '🏦 ') + (r.paid.on ? shortDate(r.paid.on) : '') : r.missing ? <span class="tag bad">Rate missing</span> : ''),
    },
  ];
  return (
    <>
      <PageBar onExcel={() => excel(paySheets(rows, 'Tashi Creation · ' + title), title)}>
        <div class="ppick">
          <button class="menu-btn" onClick={() => setPeriod(shiftPeriod(period, -1))} aria-label="Half month before">‹</button>
          <b class="plabel">{periodLabel(period)}</b>
          <button class="menu-btn" disabled={period >= now} onClick={() => setPeriod(shiftPeriod(period, 1))} aria-label="Half month after">›</button>
        </div>
        <Seg value={show} options={[['all', 'All'], ['topay', 'To pay'], ['paid', 'Paid']]} onChange={setShow} />
        <Pick value={kind} options={[['', 'All types'], ...Object.entries(KIND_WORD)]} onChange={setKind} label="Type" />
        <Find value={q} onChange={setQ} placeholder="Worker…" />
        <Entry ctx={ctx} id="pay" label="Pay salary" />
        <Entry ctx={ctx} id="upad" label="Give advance" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Earned this half month', value: rs(sum(all, (r) => r.earned)) },
          { label: 'Paid to ' + paidRows.length + (paidRows.length === 1 ? ' worker' : ' workers'), value: rs(sum(paidRows, (r) => r.paid.net)), tone: 'good' },
          { label: 'Still to pay', value: rs(sum(all, (r) => r.toPay)), tone: sum(all, (r) => r.toPay) ? 'warn' : 'good' },
          { label: 'Advance still to recover', value: rs(upadLeft), tone: upadLeft ? 'warn' : '' },
          missing ? { label: 'Workers with a rate missing', value: fmtInt(missing), tone: 'bad' } : null,
        ]}
      />
      <div class="card wide">
        <DataTable
          cols={cols}
          rows={rows}
          onRow={(r) => openPanel(payPanel(r, period))}
          rowClass={(r) => (r.missing ? 'late' : '')}
          foot={{ name: 'Total', earned: rs(sum(rows, (r) => r.earned)), upad: rs(sum(rows, (r) => Math.max(0, r.upad))), pay: 'To pay ' + rs(sum(rows, (r) => r.toPay)) }}
          empty="No workers for these filters."
        />
      </div>
      <p class="muted noprint">Tap a worker for their pay loom by loom and the advance they took. Pay is worked out the same way as Salary pay on the phone.</p>
    </>
  );
}

export function payPanel(row, period) {
  return { kind: 'pay', id: row.id + period, title: row.name + ' · ' + periodLabel(period), render: (ctx) => <PayPanel row={row} period={period} ctx={ctx} /> };
}

function PayPanel({ row, period, ctx }) {
  const { data } = ctx;
  const looms = payByLoom(row.lines);
  const name = (id) => (data.machines[id] && data.machines[id].name) || 'Loom';
  const { from, to } = periodRange(period);
  const upad = upadIn(data.advances, from, to).filter((a) => a.workerId === row.id);
  return (
    <>
      <div class="prow"><span class="grow">Type</span><b>{KIND_WORD[row.kind] || row.kind}</b></div>
      {row.kind === 'meter' && <div class="prow"><span class="grow">Meters (with incentive)</span><b>{fmtInt(row.meters)} + {fmtInt(row.incMeters)} m</b></div>}
      {(row.kind === 'monthly' || row.kind === 'daily') && (
        <div class="prow"><span class="grow">Present · half · absent</span><b>{row.present} · {row.half} · {row.absent}</b></div>
      )}
      {row.absentCut > 0 && <div class="prow"><span class="grow">Cut for absent days</span><b>-{rs(row.absentCut)}</b></div>}
      <div class="prow"><span class="grow">Earned</span><b>{rs(row.earned)}</b></div>
      <div class="prow"><span class="grow">Advance cut</span><b>-{rs(row.paid ? row.paid.cut : row.cut)}</b></div>
      <div class="prow"><b class="grow">{row.paid ? 'Paid' : 'To pay'}</b><b>{rs(row.paid ? row.paid.net : row.toPay)}</b></div>
      {row.paid && <p class="muted">Paid by {row.paid.mode === 'cash' ? 'cash' : 'bank'}{row.paid.on ? ' on ' + shortDate(row.paid.on) : ''}.</p>}
      {row.missing > 0 && <p class="tag bad">Some looms have no rate for a design, so part of the meters isn't paid yet.</p>}
      {looms.length > 0 && (
        <>
          <h3>Loom by loom</h3>
          {looms.map((l) => (
            <div class="prow" key={l.machineId}>
              <span class="grow">{name(l.machineId)} · {l.days} {l.days === 1 ? 'day' : 'days'}</span>
              <span>{fmtInt(l.meters)} m</span>
              <b class="pv">{rs(l.pay)}</b>
            </div>
          ))}
        </>
      )}
      <h3>Advance in this half month</h3>
      {!upad.length && <p class="muted">None given.</p>}
      {upad.map((a) => (
        <div class="prow" key={a.id}>
          <span class="grow">{shortDate(a.date)}{a.note ? ' · ' + a.note : ''}</span>
          <b>{rs(a.amount)}</b>
        </div>
      ))}
      <div class="prow"><span class="grow">Advance left to recover (all time)</span><b>{rs(Math.max(0, row.upad))}</b></div>
    </>
  );
}

// ---------------------------------------------------------------- Cash book ---------------------
export function CashBookPage({ ctx }) {
  const { data, today, access } = ctx;
  const units = ['jacquard', 'viscose'].filter((u) => access.can('cash_' + u));
  const [unit, setUnit] = useState(units[0] || 'jacquard');
  const [month, setMonth] = useState(monthKey(today));
  const [type, setType] = useState('all');
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const book = data.cash[unit] || { ready: false };
  const start = (book.settings && book.settings.startDate) || (book.entries || []).reduce((m, e) => (!m || e.date < m ? e.date : m), '');
  const months = useMemo(() => monthsSince(start, today), [start, today]);
  const list = useMemo(() => {
    if (!book.ready) return null;
    const from = month === 'all' ? '0000-00-00' : month + '-01';
    const to = month === 'all' ? today : monthEnd(month, today);
    return ledgerList(book.entries || [], book.settings, { from, to, type, category: cat });
  }, [book, month, today, type, cat]);
  if (!book.ready || !list) return <Wait data={{ error: book.error }} />;
  const rows = findCash(list.rows, q);
  const tin = sum(rows, ({ entry: e }) => (e.type === 'in' ? Math.round(Number(e.amount) * 100) : 0));
  const tout = sum(rows, ({ entry: e }) => (e.type === 'out' ? Math.round(Number(e.amount) * 100) : 0));
  const cats = cashByCategory(rows);
  const unitName = (UNITS[unit] || {}).name || unit;
  const period = month === 'all' ? 'All time' : monthLabel(month);
  const title = 'Cash book ' + unitName + ' · ' + period;
  const max = Math.max(1, ...cats.out.map((c) => c.total), ...cats.in.map((c) => c.total));
  const cols = [
    { key: 'date', label: 'Date', sort: (r) => r.entry.date + (r.entry.addedAt || ''), cell: (r) => shortDate(r.entry.date) },
    { key: 'cat', label: 'Particulars', sort: (r) => r.entry.category, cell: (r) => <b>{r.entry.category}</b> },
    { key: 'note', label: 'Note', sort: (r) => r.entry.note || '', cell: (r) => r.entry.note || '' },
    { key: 'in', label: 'Cash in', r: true, sort: (r) => (r.entry.type === 'in' ? Number(r.entry.amount) : -1), cell: (r) => (r.entry.type === 'in' ? <span class="cin">{exact(Math.round(Number(r.entry.amount) * 100))}</span> : '') },
    { key: 'out', label: 'Cash out', r: true, sort: (r) => (r.entry.type === 'out' ? Number(r.entry.amount) : -1), cell: (r) => (r.entry.type === 'out' ? <span class="cout">{exact(Math.round(Number(r.entry.amount) * 100))}</span> : '') },
    { key: 'bal', label: 'Balance', r: true, sort: (r) => r.balance, cell: (r) => exact(r.balance) },
    { key: 'by', label: 'Added by', sort: (r) => r.entry.by || '', cell: (r) => r.entry.by || '' },
  ];
  const bars = (items, tone) =>
    items.slice(0, 8).map((c) => (
      <div class="hrow" key={tone + c.category}>
        <span class="hr-name">{c.category}</span>
        <span class={'hr-bar ' + tone}><i style={{ width: (c.total * 100) / max + '%' }} /></span>
        <b class="hr-v">{rs(c.total)}</b>
      </div>
    ));
  return (
    <>
      <PageBar onExcel={() => excel(listSheets(list, unitName, period), title)}>
        {units.length > 1 && <Seg value={unit} options={units.map((u) => [u, UNITS[u].short])} onChange={(u) => { setUnit(u); setCat(''); }} />}
        <PeriodPick value={month} months={months} onChange={setMonth} />
        <Seg value={type} options={[['all', 'All'], ['in', 'Cash in'], ['out', 'Cash out']]} onChange={(t) => { setType(t); setCat(''); }} />
        <Pick value={cat} options={[['', 'All particulars'], ...list.categories.map((c) => [c, c])]} onChange={setCat} label="Particulars" />
        <Find value={q} onChange={setQ} placeholder="Note, amount, name…" />
        <Entry ctx={ctx} id="book" label="Add entry" />
        <Entry ctx={ctx} id="close" label="Cash count" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Opening balance', value: exact(list.opening) },
          { label: 'Cash in', value: exact(tin), tone: 'good' },
          { label: 'Cash out', value: exact(tout), tone: 'bad' },
          { label: 'Closing balance', value: exact(list.closing), tone: list.closing < 0 ? 'bad' : '' },
          { label: 'Entries', value: fmtInt(rows.length) },
        ]}
      />
      <div class="sgrid">
        <div class="card wide">
          <DataTable cols={cols} rows={rows} foot={{ date: 'Total', in: exact(tin), out: exact(tout), bal: exact(list.closing) }} empty="No cash entries for these filters." />
        </div>
        <div class="card">
          <h2>Where the cash went</h2>
          {!cats.out.length && <p class="muted">No cash out.</p>}
          {bars(cats.out, 'out')}
          <h2 class="mt">Where it came from</h2>
          {!cats.in.length && <p class="muted">No cash in.</p>}
          {bars(cats.in, 'in')}
        </div>
      </div>
      <p class="muted noprint">The balance column is the cash in hand after each entry, newest on top.</p>
    </>
  );
}

// ---------------------------------------------------------------- Bank --------------------------
const bankStore = makeBankStore(backend);
const GROUP_WORD = { jacquard: 'Jacquard', viscose: 'Viscose' };
const KIND_BANK = { bank: 'Bank', od: 'OD / loan', card: 'Card' };

export function BankPage({ ctx }) {
  const { today, bank } = ctx;
  const accts = useMemo(() => bankAccounts(bank, today), [bank, today]);
  const [sel, setSel] = useState('');
  const cur = accts.find((a) => a.group + ':' + a.id === sel) || accts[0] || null;
  const [month, setMonth] = useState('');
  const shownMonth = month || (cur && cur.date ? monthKey(cur.date) : monthKey(today));
  const [q, setQ] = useState('');
  const [st, setSt] = useState({ ready: false, data: null });
  const key = cur ? cur.group + ':' + cur.id + ':' + shownMonth : '';
  useEffect(() => {
    if (!cur) return undefined;
    setSt({ ready: false, data: null });
    return bankStore.watchMonth(cur.group, cur.id, shownMonth, setSt);
  }, [key]);
  const groupDoc = cur ? ((bank.find((g) => g.group === cur.group) || {}).doc || null) : null;
  const all = useMemo(() => {
    const raw = (st.data && st.data.rows) || {};
    return Object.entries(raw)
      .map(([id, r]) => ({ id, ...r }))
      .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : (a.seq || 0) - (b.seq || 0)))
      .map((r) => ({ ...r, view: rowView(r, groupDoc) }));
  }, [st, groupDoc]);
  if (!accts.length) return <div class="card empty">No business bank account yet. Add one in the phone app's Bank screen.</div>;
  const rows = bankRows(all, q);
  const din = sum(rows, (r) => r.cr);
  const dout = sum(rows, (r) => r.dr);
  const closing = all.length ? all[all.length - 1].bal : null;
  const months = monthsSince(shiftMonth(monthKey(today), -35) + '-01', today);
  const name = cur.name + (cur.last4 ? ' ••' + cur.last4 : '');
  const title = name + ' · ' + monthLabel(shownMonth);
  const pickAcct = (a) => {
    setSel(a.group + ':' + a.id);
    setMonth('');
    setQ('');
  };
  const acols = [
    { key: 'name', label: 'Account', sort: (a) => a.name, cell: (a) => <b>{a.name}{a.last4 ? ' ••' + a.last4 : ''}</b> },
    { key: 'bank', label: 'Bank', sort: (a) => a.bank, cell: (a) => a.bank || '—' },
    { key: 'group', label: 'Unit', sort: (a) => a.group, cell: (a) => GROUP_WORD[a.group] || a.group },
    { key: 'kind', label: 'Type', sort: (a) => a.kind, cell: (a) => KIND_BANK[a.kind] || a.kind },
    { key: 'bal', label: 'Balance', r: true, sort: (a) => a.bal, cell: (a) => <span class={a.bal < 0 ? 'cout' : ''}>{balText(a.bal)}</span> },
    {
      key: 'date',
      label: 'Statement up to',
      sort: (a) => a.date,
      cell: (a) =>
        !a.date ? <span class="tag muted">No statement</span> : <span class={'tag ' + (a.stale > 7 ? 'warn' : 'ok')}>{shortDate(a.date)}{a.stale > 7 ? ' · ' + a.stale + ' days old' : ''}</span>,
    },
  ];
  const cols = [
    { key: 'date', label: 'Date', sort: (r) => r.date + String(r.seq || 0).padStart(6, '0'), cell: (r) => shortDate(r.date) },
    { key: 'text', label: 'Remark', sort: (r) => r.text, cell: (r) => <span class="btext">{r.text}</span> },
    { key: 'party', label: 'Party', sort: (r) => r.view.party, cell: (r) => r.view.party || '' },
    { key: 'cat', label: 'Category', sort: (r) => r.view.cat, cell: (r) => (r.view.cat ? <span class={'tag' + (r.view.guessed ? ' muted' : '')}>{r.view.cat}</span> : '') },
    { key: 'dr', label: 'Money out', r: true, sort: (r) => r.dr || 0, cell: (r) => (r.dr ? <span class="cout">{exact(r.dr)}</span> : '') },
    { key: 'cr', label: 'Money in', r: true, sort: (r) => r.cr || 0, cell: (r) => (r.cr ? <span class="cin">{exact(r.cr)}</span> : '') },
    { key: 'bal', label: 'Balance', r: true, sort: (r) => r.bal, cell: (r) => balText(r.bal) },
  ];
  return (
    <>
      <PageBar onExcel={() => excel(bankSheets(rows.slice().reverse(), 'Tashi Creation · ' + title), title)}>
        <Pick value={cur.group + ':' + cur.id} options={accts.map((a) => [a.group + ':' + a.id, a.name + (a.last4 ? ' ••' + a.last4 : '') + ' · ' + (GROUP_WORD[a.group] || a.group)])} onChange={(v) => pickAcct(accts.find((a) => a.group + ':' + a.id === v))} label="Account" />
        <PeriodPick value={shownMonth} months={months} onChange={setMonth} allLabel="" />
        <Find value={q} onChange={setQ} placeholder="Remark, party, amount…" />
        <Entry ctx={ctx} id="bank" label="Upload statement" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <div class="card wide noprint">
        <DataTable cols={acols} rows={accts} onRow={pickAcct} rowClass={(a) => (a === cur ? 'sel' : '')} />
      </div>
      <Chips
        items={[
          { label: name + ' · money in', value: exact(din), tone: 'good' },
          { label: 'Money out', value: exact(dout), tone: 'bad' },
          { label: 'Balance at month end', value: balText(closing) },
          { label: 'Entries', value: fmtInt(rows.length) },
        ]}
      />
      <div class="card wide">
        {st.error ? (
          <p class="muted">The statement could not be read ({String(st.error)}).</p>
        ) : !st.ready ? (
          <p class="muted">Loading the statement…</p>
        ) : (
          <DataTable cols={cols} rows={rows} foot={{ date: 'Total', dr: exact(dout), cr: exact(din) }} empty={'No statement rows for ' + monthLabel(shownMonth) + '. Upload the statement in the phone app.'} />
        )}
      </div>
      <p class="muted noprint">Grey categories are the app's guess; set them in the phone app's Bank screen.</p>
    </>
  );
}
