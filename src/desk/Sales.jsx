// The web app's sales pages, made wide for a big screen: every challan, every bill, every party,
// and the P&L month by month. Each has filters, headings that sort, a totals row, Print and Excel,
// and a click on a row opens its details in the side panel.
// Money (amounts, bills, prices) shows only to a login ticked for Invoices; the P&L only to P&L.
import { useMemo, useState } from 'preact/hooks';
import { dayShort, shortDate, monthKey, monthLabel, daysBetween } from '../lib/dates.js';
import { fmtInt } from '../lib/beams.js';
import { rs, short } from '../pnl/fmt.js';
import { periodOf, monthsSince, challanRows, billRows, partyRows, partyPrices, pnlMonths, sumRows, invoiceSums, challansOf, partyLedger } from '../lib/deskSales.js';
import { backend } from '../store/index.js';
import { makeBankStore } from '../store/bankActions.js';
import { run } from '../app/ui.jsx';
import { priceOn, partyKey } from '../lib/invoices.js';
import { challanSheets, billSheets, partySheets, pnlYearSheets } from '../lib/deskSheets.js';
import { DataTable, PageBar, PeriodPick, Pick, Seg, Find, Chips, excel } from './Table.jsx';

const firstDate = (list) => (list || []).reduce((m, x) => (x && x.date && (!m || x.date < m) ? x.date : m), '');
const periodWord = (pick) => (pick === 'all' ? 'all time' : monthLabel(pick));
const days = (n) => n + (n === 1 ? ' day' : ' days');
// Rupees and paise for an amount a meter: "₹12.94", "-₹4.00".
const perM = (paise) => (paise < 0 ? '-' : '') + '₹' + (Math.abs(paise) / 100).toFixed(2);

function Wait({ data }) {
  if (data.error) return <div class="card empty">The data could not be read ({String(data.error)}). Check the safety rules in P&L › Setup.</div>;
  return <div class="card empty">Loading…</div>;
}

// The parties to pick from: everyone on a challan or a bill, A to Z.
function partyOptions(challans, invoices) {
  const map = new Map();
  for (const x of [...(challans || []), ...(invoices || [])]) if (x && x.party) map.set(partyKey(x.party), x.party);
  return [['', 'All parties'], ...[...map.values()].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })).map((p) => [p, p])];
}

// ---------------------------------------------------------------- Challans ----------------------
export function ChallanList({ ctx }) {
  const { data, today, openPanel, can } = ctx;
  const prices = ctx.prices && ctx.prices.data;
  const money = !!prices;
  const months = useMemo(() => monthsSince(firstDate(data.challans), today), [data.challans, today]);
  const [pick, setPick] = useState(monthKey(today));
  const [party, setParty] = useState('');
  const [state, setState] = useState('all');
  const [q, setQ] = useState('');
  const rows = useMemo(() => challanRows({ challans: data.challans, prices, today, period: periodOf(pick), party, state, q }), [data.challans, prices, today, pick, party, state, q]);
  if (!data.ready) return <Wait data={data} />;
  const t = sumRows(rows, ['sarees', 'amount']);
  const notBilled = rows.filter((r) => !r.billed);
  const old = notBilled.filter((r) => r.waited > 15).length;
  const missing = rows.filter((r) => r.missing).length;
  const title = 'Challans · ' + periodWord(pick) + (party ? ' · ' + party : '');
  const open = (r) => openPanel(salesPanel('challan', r.id, r.no));
  const cols = [
    { key: 'date', label: 'Date', sort: (r) => r.date, cell: (r) => dayShort(r.date) },
    { key: 'no', label: 'Challan', sort: (r) => r.no, cell: (r) => <b>{r.no}</b> },
    { key: 'party', label: 'Party', sort: (r) => r.party, cell: (r) => r.party },
    { key: 'qualities', label: 'Qualities', cell: (r) => <span class="muted qcell" title={r.qualities}>{r.qualities || "—"}</span> },
    { key: 'sarees', label: 'Sarees', r: true, sort: (r) => r.sarees, cell: (r) => fmtInt(r.sarees) },
    money && { key: 'amount', label: 'Amount', r: true, sort: (r) => r.amount, cell: (r) => (r.missing ? <span class="tag warn">No price</span> : rs(r.amount)) },
    { key: 'bill', label: 'Bill', sort: (r) => r.billNo, cell: (r) => (r.billed ? <span class="tag ok">{r.billNo || 'Billed'}</span> : <span class={'tag ' + (r.waited > 15 ? 'bad' : 'muted')}>Not billed · {days(r.waited)}</span>) },
  ].filter(Boolean);
  return (
    <>
      <PageBar onExcel={() => excel(challanSheets(rows, title, money), title)}>
        <PeriodPick value={pick} months={months} onChange={setPick} />
        <Pick value={party} options={partyOptions(data.challans, data.invoices)} onChange={setParty} label="Party" />
        <Seg value={state} options={[['all', 'All'], ['not', 'Not billed'], ['billed', 'Billed']]} onChange={setState} />
        <Find value={q} onChange={setQ} placeholder="Challan no., party, quality…" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Challans', value: fmtInt(rows.length) },
          { label: 'Sarees', value: fmtInt(t.sarees) },
          money && { label: 'Worth at party prices', value: rs(t.amount) + (missing ? ' +' : ''), tone: missing ? 'warn' : '' },
          { label: 'Not billed', value: fmtInt(notBilled.length), tone: notBilled.length ? 'warn' : 'good' },
          { label: 'Waiting over 15 days', value: fmtInt(old), tone: old ? 'bad' : 'good' },
          money && missing > 0 && { label: 'Without a party price', value: fmtInt(missing), tone: 'warn' },
        ]}
      />
      <div class="card wide">
        <DataTable
          cols={cols}
          rows={rows}
          onRow={open}
          rowClass={(r) => (!r.billed && r.waited > 15 ? 'late' : '')}
          foot={{ date: 'Total', no: rows.length + ' challans', sarees: fmtInt(t.sarees), amount: money ? rs(t.amount) : null }}
        />
      </div>
      {can('challan') && (
        <p class="muted noprint">
          To add or change a challan, open <button class="linkbtn" onClick={() => ctx.go('challan')}>Challan entry ›</button>
        </p>
      )}
    </>
  );
}

function ChallanPanel({ id, ctx }) {
  const { data, go, can } = ctx;
  const prices = ctx.prices && ctx.prices.data;
  const c = (data.challans || []).find((x) => x.id === id);
  if (!c) return <p class="muted">This challan is not on the list any more.</p>;
  const lines = (c.lines || []).map((l) => {
    const price = prices ? priceOn(prices, c.party, l.design, c.date) : null;
    return { ...l, price, paise: price == null ? null : Math.round(price * 100) * (Number(l.sarees) || 0) };
  });
  const total = lines.every((l) => l.paise != null) ? lines.reduce((s, l) => s + l.paise, 0) : null;
  return (
    <>
      <div class="pstats">
        <div class="pstat"><small>Date</small><b>{dayShort(c.date)}</b></div>
        <div class="pstat"><small>Party</small><b>{c.party || '—'}</b></div>
        <div class="pstat"><small>Sarees</small><b>{fmtInt(c.sarees)}</b></div>
        {prices && <div class="pstat"><small>Amount</small><b>{total == null ? 'No price' : rs(total)}</b></div>}
      </div>
      <h3>Qualities</h3>
      {!lines.length && <p class="muted">No qualities on this challan.</p>}
      {lines.map((l, i) => (
        <div class="prow" key={i}>
          <b class="grow">{l.name}</b>
          <span>{fmtInt(l.sarees)} sarees</span>
          {prices && <small class="muted">{l.price == null ? 'no price' : '× ₹' + l.price + ' = ' + rs(l.paise)}</small>}
        </div>
      ))}
      <h3>Bill</h3>
      <p class="pline">{c.invoice ? '🧾 Bill ' + (c.invoice.no || '') + ' of ' + dayShort(c.invoice.date) : '⏳ Not billed yet'}</p>
      {c.by && <p class="pline muted">Added by {c.by}</p>}
      <div class="pacts">
        {can('challan') && <button class="btn small" onClick={() => go('challan')}>🚚 Challan entry</button>}
        {c.invoice && can('bills') && <button class="btn small alt" onClick={() => ctx.openPanel(billPanel(c.invoice.id, c.invoice.no))}>🧾 Open the bill</button>}
      </div>
    </>
  );
}

// A side panel for one challan, bill or party: from a row here, or from the search.
export function salesPanel(kind, id, label) {
  if (kind === 'challan') return { kind, id, title: '🚚 Challan ' + (label || ''), render: (c) => <ChallanPanel id={id} ctx={c} /> };
  if (kind === 'bill') return billPanel(id, label);
  return { kind: 'party', id, title: '🤝 ' + label, render: (c) => <PartyPanel party={label} ctx={c} /> };
}

// ---------------------------------------------------------------- Bills -------------------------
const CHECK = {
  match: ['ok', '✓ Matches'],
  differs: ['bad', '⚠ Differs'],
  'no-price': ['warn', 'Price missing'],
  '': ['muted', 'Not typed'],
};

const billPanel = (id, no) => ({ kind: 'bill', id, title: '🧾 Bill ' + (no || ''), render: (c) => <BillPanel id={id} ctx={c} /> });

export function BillsPage({ ctx }) {
  const { data, today, openPanel } = ctx;
  const prices = (ctx.prices && ctx.prices.data) || null;
  const months = useMemo(() => monthsSince(firstDate(data.invoices), today), [data.invoices, today]);
  const [pick, setPick] = useState(monthKey(today));
  const [party, setParty] = useState('');
  const [q, setQ] = useState('');
  const rows = useMemo(() => billRows({ invoices: data.invoices, challans: data.challans, prices, period: periodOf(pick), party, q }), [data.invoices, data.challans, prices, pick, party, q]);
  if (!data.ready) return <Wait data={data} />;
  const t = sumRows(rows, ['sarees', 'base', 'gst', 'total', 'challans']);
  const differs = rows.filter((r) => r.check === 'differs').length;
  const notTyped = rows.filter((r) => r.check === '').length;
  const title = 'Bills · ' + periodWord(pick) + (party ? ' · ' + party : '');
  const cols = [
    { key: 'date', label: 'Date', sort: (r) => r.date, cell: (r) => dayShort(r.date) },
    { key: 'no', label: 'Bill no.', sort: (r) => r.no, cell: (r) => <b>{r.no}</b> },
    { key: 'party', label: 'Party', sort: (r) => r.party, cell: (r) => r.party },
    { key: 'challans', label: 'Challans', sort: (r) => r.challans, cell: (r) => <span class="muted qcell" title={r.challanNos}>{r.challanNos || "—"}</span> },
    { key: 'sarees', label: 'Sarees', r: true, sort: (r) => r.sarees, cell: (r) => fmtInt(r.sarees) },
    { key: 'base', label: 'Before GST', r: true, sort: (r) => r.base, cell: (r) => rs(r.base) },
    { key: 'gst', label: 'GST', r: true, sort: (r) => r.gst, cell: (r) => rs(r.gst) },
    { key: 'total', label: 'Total', r: true, sort: (r) => r.total, cell: (r) => <b>{rs(r.total)}</b> },
    { key: 'vyapar', label: 'Vyapar', r: true, sort: (r) => r.vyapar, cell: (r) => (r.vyapar == null ? '—' : rs(r.vyapar * 100)) },
    {
      key: 'check',
      label: 'Check',
      sort: (r) => r.check,
      cell: (r) => <span class={'tag ' + CHECK[r.check][0]}>{CHECK[r.check][1] + (r.check === 'differs' ? ' ' + rs(r.diff) : '')}</span>,
    },
  ];
  return (
    <>
      <PageBar onExcel={() => excel(billSheets(rows, title), title)}>
        <PeriodPick value={pick} months={months} onChange={setPick} />
        <Pick value={party} options={partyOptions(data.challans, data.invoices)} onChange={setParty} label="Party" />
        <Find value={q} onChange={setQ} placeholder="Bill no., party, challan…" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Bills', value: fmtInt(rows.length) },
          { label: 'Sarees', value: fmtInt(t.sarees) },
          { label: 'Before GST', value: rs(t.base) },
          { label: 'Total with GST', value: rs(t.total) },
          { label: 'Vyapar total differs', value: fmtInt(differs), tone: differs ? 'bad' : 'good' },
          notTyped > 0 && { label: 'Vyapar total not typed', value: fmtInt(notTyped), tone: 'warn' },
        ]}
      />
      <div class="card wide">
        <DataTable
          cols={cols}
          rows={rows}
          onRow={(r) => openPanel(billPanel(r.id, r.no))}
          rowClass={(r) => (r.check === 'differs' ? 'late' : '')}
          foot={{ date: 'Total', no: rows.length + ' bills', sarees: fmtInt(t.sarees), base: rs(t.base), gst: rs(t.gst), total: rs(t.total) }}
          empty="No bills for these filters."
        />
      </div>
      <p class="muted noprint">
        Bills are made in the phone app's Challans tab. <button class="linkbtn" onClick={() => ctx.go('challan')}>Challan entry ›</button>
      </p>
    </>
  );
}

function BillPanel({ id, ctx }) {
  const { data } = ctx;
  const prices = (ctx.prices && ctx.prices.data) || {};
  const inv = (data.invoices || []).find((x) => x.id === id);
  const cs = useMemo(() => challansOf(id, data.challans), [id, data.challans]);
  const s = useMemo(() => invoiceSums(cs, prices), [cs, prices]);
  if (!inv) return <p class="muted">This bill is not on the list any more.</p>;
  const row = billRows({ invoices: [inv], challans: data.challans, prices, period: null })[0];
  return (
    <>
      <div class="pstats">
        <div class="pstat"><small>Date</small><b>{dayShort(inv.date)}</b></div>
        <div class="pstat"><small>Party</small><b>{inv.party || '—'}</b></div>
        <div class="pstat"><small>Total</small><b>{rs(s.total)}</b></div>
        <div class="pstat"><small>Vyapar</small><b>{row.vyapar == null ? '—' : rs(row.vyapar * 100)}</b></div>
      </div>
      <p class={'pline ' + (row.check === 'differs' ? 'out' : '')}>
        {row.check === 'match' && '✓ The Vyapar total matches the app.'}
        {row.check === 'differs' && '⚠ The Vyapar total differs from the app by ' + rs(row.diff) + '. Check the lines below against the Vyapar bill.'}
        {row.check === 'no-price' && 'A challan on this bill has no party price, so the app can\'t check it.'}
        {row.check === '' && 'The Vyapar total is not typed yet.'}
      </p>
      <h3>By quality</h3>
      {s.byQuality.map((l, i) => (
        <div class="prow" key={i}>
          <b class="grow">{l.name}</b>
          <span>{fmtInt(l.sarees)} × {l.price == null ? 'no price' : '₹' + l.price}</span>
          <small class="muted">{l.paise == null ? '' : rs(l.paise)}</small>
        </div>
      ))}
      <div class="prow"><span class="grow">Before GST</span><b>{rs(s.base)}</b></div>
      <div class="prow"><span class="grow">GST {s.rate}%</span><b>{rs(s.gst)}</b></div>
      <div class="prow"><b class="grow">Total</b><b>{rs(s.total)}</b></div>
      <h3>Challans on it</h3>
      {cs.map((c) => (
        <div class="prow" key={c.id}>
          <b class="grow">{c.no}</b>
          <span>{shortDate(c.date)}</span>
          <small class="muted">{fmtInt(c.sarees)} sarees</small>
        </div>
      ))}
    </>
  );
}

// ---------------------------------------------------------------- Parties -----------------------
const bankStore = makeBankStore(backend);

// What each party owes: the bills against the money from it in the jacquard bank (read with the P&L,
// so only a login that sees the P&L gets it; null otherwise).
function useLedger(ctx, prices) {
  const pb = ctx.pnl && ctx.pnl.pd && ctx.pnl.pd.passbook;
  const { data } = ctx;
  return useMemo(() => (pb && data.ready ? partyLedger({ invoices: data.invoices, challans: data.challans, prices, passbook: pb, from: pb.from }) : null), [pb, data, prices]);
}

const owedTag = (r, today) => {
  if (!r || !r.billed) return '—';
  if (r.owes <= 0) return <span class="tag ok">{r.owes < 0 ? rs(-r.owes) + ' extra' : 'Paid'}</span>;
  const d = r.since ? daysBetween(r.since, today) : 0;
  return <span class={'tag ' + (d > 45 ? 'bad' : d > 20 ? 'warn' : '')}>{rs(r.owes)}</span>;
};

export function PartiesPage({ ctx }) {
  const { data, today, openPanel } = ctx;
  const prices = (ctx.prices && ctx.prices.data) || null;
  const months = useMemo(() => monthsSince(firstDate(data.challans), today), [data.challans, today]);
  const [pick, setPick] = useState(monthKey(today));
  const [q, setQ] = useState('');
  const rows = useMemo(() => partyRows({ challans: data.challans, invoices: data.invoices, prices, today, period: periodOf(pick), q }), [data, prices, today, pick, q]);
  const ledger = useLedger(ctx, prices);
  const led = (r) => (ledger && ledger.byKey[r.key]) || null;
  if (!data.ready) return <Wait data={data} />;
  const t = sumRows(rows, ['challans', 'sarees', 'amount', 'billedAmount', 'notBilledAmount', 'waiting', 'bills']);
  const title = 'Parties · ' + periodWord(pick);
  const top = rows.filter((r) => r.amount > 0).slice(0, 8);
  const max = Math.max(1, ...top.map((r) => r.amount));
  const cols = [
    { key: 'party', label: 'Party', sort: (r) => r.party, cell: (r) => <b>{r.party}</b> },
    { key: 'challans', label: 'Challans', r: true, sort: (r) => r.challans, cell: (r) => fmtInt(r.challans) },
    { key: 'sarees', label: 'Sarees', r: true, sort: (r) => r.sarees, cell: (r) => fmtInt(r.sarees) },
    { key: 'amount', label: 'Worth', r: true, sort: (r) => r.amount, cell: (r) => (r.missing && !r.amount ? <span class="tag warn">No price</span> : rs(r.amount) + (r.missing ? ' +' : '')) },
    { key: 'billedAmount', label: 'Billed', r: true, sort: (r) => r.billedAmount, cell: (r) => rs(r.billedAmount) },
    { key: 'notBilledAmount', label: 'Not billed', r: true, sort: (r) => r.notBilledAmount, cell: (r) => (r.notBilled ? rs(r.notBilledAmount) : '—') },
    { key: 'waiting', label: 'Waiting now', r: true, sort: (r) => r.waiting, cell: (r) => (r.waiting ? <span class={'tag ' + (r.oldest > 15 ? 'bad' : 'warn')}>{r.waiting} · oldest {days(r.oldest)}</span> : <span class="tag ok">None</span>) },
    { key: 'lastBill', label: 'Last bill', sort: (r) => r.lastBill, cell: (r) => (r.lastBill ? shortDate(r.lastBill) : '—') },
    ledger && { key: 'received', label: 'Received (bank)', r: true, sort: (r) => (led(r) ? led(r).received : 0), cell: (r) => (led(r) && led(r).received ? rs(led(r).received) : '—') },
    ledger && { key: 'owes', label: 'Owes now', r: true, sort: (r) => (led(r) ? led(r).owes : 0), cell: (r) => owedTag(led(r), today) },
    ledger && { key: 'since', label: 'Oldest unpaid bill', sort: (r) => (led(r) && led(r).owes > 0 ? led(r).since : ''), cell: (r) => (led(r) && led(r).owes > 0 && led(r).since ? shortDate(led(r).since) + ' · ' + days(daysBetween(led(r).since, today)) : '—') },
  ].filter(Boolean);
  const owesAll = ledger ? Object.values(ledger.byKey).reduce((s, r) => s + Math.max(0, r.owes), 0) : 0;
  return (
    <>
      <PageBar onExcel={() => excel(partySheets(rows, title, true), title)}>
        <PeriodPick value={pick} months={months} onChange={setPick} />
        <Find value={q} onChange={setQ} placeholder="Party…" />
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Parties', value: fmtInt(rows.filter((r) => r.challans).length) },
          { label: 'Sarees', value: fmtInt(t.sarees) },
          { label: 'Worth at party prices', value: rs(t.amount) },
          { label: 'Not billed in ' + periodWord(pick), value: rs(t.notBilledAmount), tone: t.notBilledAmount ? 'warn' : 'good' },
          { label: 'Challans waiting now (any month)', value: fmtInt(t.waiting), tone: t.waiting ? 'warn' : 'good' },
          ledger && { label: 'Parties owe you now', value: rs(owesAll), tone: owesAll ? 'warn' : 'good' },
        ].filter(Boolean)}
      />
      {ledger && (
        <p class="small muted noprint" style="margin:-4px 0 10px">
          Owes now = bills from {ledger.from ? shortDate(ledger.from) : 'the start'} (the Vyapar total when typed, else the challans at party prices with GST) minus that party's money in the jacquard bank (Cashbook › Bank) after its first bill. Bills are paid oldest first. Cash payments aren't counted.
        </p>
      )}
      {ledger && ledger.unlinked.length > 0 && <Unlinked ctx={ctx} ledger={ledger} rows={rows} />}
      <div class="sgrid">
        <div class="card wide">
          <DataTable cols={cols} rows={rows} onRow={(r) => openPanel(salesPanel('party', r.key, r.party))} foot={{ party: 'Total', challans: fmtInt(t.challans), sarees: fmtInt(t.sarees), amount: rs(t.amount), billedAmount: rs(t.billedAmount), notBilledAmount: rs(t.notBilledAmount), waiting: fmtInt(t.waiting), ...(ledger ? { received: rs(rows.reduce((a, r) => a + (led(r) ? led(r).received : 0), 0)), owes: rs(rows.reduce((a, r) => a + (led(r) ? led(r).owes : 0), 0)) } : {}) }} />
        </div>
        <div class="card">
          <h2>Biggest parties</h2>
          {!top.length && <p class="muted">No amounts for {periodWord(pick)}.</p>}
          {top.map((r) => (
            <div class="hrow" key={r.key}>
              <span class="hr-name">{r.party}</span>
              <span class="hr-bar"><i style={{ width: (r.amount * 100) / max + '%' }} /></span>
              <b class="hr-v">{short(r.amount)}</b>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// Money in from a bank name that is on no bill: link it to a party once, and its money counts there.
function Unlinked({ ctx, ledger, rows }) {
  const { access } = ctx;
  const mayLink = !!(access && (access.master || access.can('bank_jacquard', 'edit')));
  const parties = [...new Set([...Object.values(ledger.byKey).map((r) => r.party), ...rows.map((r) => r.party)])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  const [msg, setMsg] = useState('');
  const link = (name, party) => run(bankStore.setParty('jacquard', name, { bill: party }, ctx.name || ''), setMsg, name + ' now counts for ' + party + '.');
  return (
    <div class="card" style="margin-bottom:12px">
      <h2>Money in from names on no bill</h2>
      {msg && <p class="small in" style="margin-top:-4px">{msg}</p>}
      <p class="small muted" style="margin-top:-4px">The bank names these, but no bill has that party name. If one is a party's payment under another name, link it once.</p>
      {ledger.unlinked.slice(0, 12).map((u) => (
        <div class="prow" key={u.name}>
          <span class="grow"><b>{u.name}</b> <small class="muted">{u.count} · last {shortDate(u.last)}</small></span>
          <b style="margin-right:10px">{rs(u.amount)}</b>
          {mayLink && (
            <select aria-label={'Link ' + u.name} value="" onChange={(e) => e.target.value && link(u.name, e.target.value)}>
              <option value="">Link to a party…</option>
              {parties.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          )}
        </div>
      ))}
    </div>
  );
}

function PartyPanel({ party, ctx }) {
  const { data, today, go, can } = ctx;
  const prices = (ctx.prices && ctx.prices.data) || null;
  const list = partyPrices(prices, party, data.designNames || {}, today);
  const k = partyKey(party);
  const waiting = challanRows({ challans: data.challans, prices, today, period: null, party, state: 'not' });
  const bills = (data.invoices || []).filter((i) => partyKey(i.party) === k).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
  const ledger = useLedger(ctx, prices);
  const led = ledger ? ledger.byKey[k] : null;
  return (
    <>
      <h3>Prices today</h3>
      {!list.length && <p class="muted">No party prices set yet. Set them in the phone app's Challans › Prices.</p>}
      {list.map((p) => (
        <div class="prow" key={p.id}>
          <span class="grow">{p.name}</span>
          <b>₹{p.price}</b>
        </div>
      ))}
      {led && led.billed > 0 && (
        <>
          <h3>Owes now</h3>
          <div class="prow">
            <span class="grow">Bills {rs(led.billed)} · received {rs(led.received)}</span>
            <b class={led.owes > 0 ? 'out' : 'in'}>{led.owes > 0 ? rs(led.owes) : led.owes < 0 ? rs(-led.owes) + ' extra' : 'Paid'}</b>
          </div>
          {led.owes > 0 && led.since && <p class="small muted" style="margin:2px 0 6px">Oldest bill not paid in full: {shortDate(led.since)} ({days(daysBetween(led.since, today))}).</p>}
          {led.partial > 0 && <p class="small muted" style="margin:2px 0 6px">{led.partial} bill{led.partial > 1 ? 's have' : ' has'} no Vyapar total and a challan without a price: the bills count for less than they are.</p>}
          {led.payments.slice(0, 5).map((p, i) => (
            <div class="prow" key={i}>
              <span class="grow">{shortDate(p.date)} <small class="muted">{p.name}</small></span>
              <b class="in">{rs(p.amount)}</b>
            </div>
          ))}
        </>
      )}
      <h3>Waiting for a bill ({waiting.length})</h3>
      {!waiting.length && <p class="muted">Everything is billed. 🎉</p>}
      {waiting.map((r) => (
        <div class="prow" key={r.id}>
          <b class="grow">{r.no}</b>
          <span>{shortDate(r.date)}</span>
          <small class={r.waited > 15 ? 'out' : 'muted'}>{days(r.waited)}</small>
        </div>
      ))}
      <h3>Last bills</h3>
      {!bills.length && <p class="muted">No bills yet.</p>}
      {bills.map((b) => (
        <div class="prow" key={b.id}>
          <b class="grow">{b.no}</b>
          <span>{shortDate(b.date)}</span>
        </div>
      ))}
      <div class="pacts">
        {can('clist') && <button class="btn small" onClick={() => go('clist')}>🚚 Challan list</button>}
        {can('challan') && <button class="btn small alt" onClick={() => go('challan')}>🧾 Make a bill</button>}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- P&L month by month -----------
export function PnlYear({ ctx }) {
  const { data, pnl, openPanel, go, can } = ctx;
  const prices = (ctx.prices && ctx.prices.data) || null;
  const withBills = !!prices;
  const months = useMemo(
    () => (pnl && pnl.ready ? pnlMonths(pnl.input, { challans: withBills ? data.challans : null, invoices: data.invoices, prices }) : []),
    [pnl && pnl.input, pnl && pnl.ready, data.challans, prices],
  );
  if (!pnl || !pnl.ready) return <Wait data={{ error: pnl && pnl.err ? pnl.err.error : '' }} />;
  const sum = (f) => months.reduce((s, m) => s + (f(m) || 0), 0);
  const meters = sum((m) => m.totals.meters);
  const profit = sum((m) => m.totals.result);
  const earning = sum((m) => m.totals.earning);
  const cost = sum((m) => m.totals.cost);
  const done = months.filter((m) => !m.part);
  const best = done.reduce((b, m) => (!b || m.totals.result > b.totals.result ? m : b), null);
  const title = 'P&L month by month';
  const maxAbs = Math.max(1, ...months.map((m) => Math.abs(m.totals.result)));
  const cols = [
    { key: 'month', label: 'Month', sort: (m) => m.month, cell: (m) => <b>{monthLabel(m.month)}{m.part ? <small class="muted">{m.days ? ' to ' + shortDate(m.to) : ' so far'}</small> : ''}</b> },
    { key: 'meters', label: 'Meters', r: true, sort: (m) => m.totals.meters, cell: (m) => fmtInt(m.totals.meters) },
    { key: 'earning', label: 'Earning', r: true, sort: (m) => m.totals.earning, cell: (m) => rs(m.totals.earning) },
    { key: 'cost', label: 'Costs', r: true, sort: (m) => m.totals.cost, cell: (m) => rs(m.totals.cost) },
    { key: 'result', label: 'Profit', r: true, sort: (m) => m.totals.result, cell: (m) => <b class={m.totals.result < 0 ? 'out' : 'in'}>{rs(m.totals.result)}</b> },
    { key: 'pm', label: 'Profit a meter', r: true, sort: (m) => (m.perMeter ? m.perMeter.result : null), cell: (m) => (m.perMeter ? perM(m.perMeter.result) : '—') },
    withBills && { key: 'bbase', label: 'Challans at party prices', r: true, sort: (m) => m.billed && m.billed.base, cell: (m) => (m.billed ? rs(m.billed.base) + (m.billed.missing ? ' +' : '') : '—') },
    withBills && { key: 'bres', label: 'Profit by bills', r: true, sort: (m) => m.billed && m.billed.result, cell: (m) => (m.billed ? <span class={m.billed.result < 0 ? 'out' : 'in'}>{rs(m.billed.result)}</span> : '—') },
  ].filter(Boolean);
  return (
    <>
      <PageBar onExcel={() => excel(pnlYearSheets(months, 'Tashi Creation · ' + title, withBills, monthLabel), title)}>
        <b class="rb-label">Every month since {monthLabel(monthKey(pnl.input.startDate))}</b>
        {can('pmonth') && <button class="btn small alt" onClick={() => go('pmonth')}>📊 P&L by month (days)</button>}
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Meters', value: fmtInt(meters) },
          { label: 'Earning', value: short(earning) },
          { label: 'Costs', value: short(cost) },
          { label: profit < 0 ? 'Loss' : 'Profit', value: short(profit), tone: profit < 0 ? 'bad' : 'good' },
          { label: 'Profit a meter', value: meters ? perM(profit / meters) : '—' },
          best && { label: 'Best month', value: monthLabel(best.month) + ' · ' + short(best.totals.result) },
        ]}
      />
      <div class="card wide">
        <h2>Profit each month</h2>
        <div class="pyc">
          {[...months].reverse().map((m) => (
            <div class={'pyc-col' + (m.part ? ' part' : '')} key={m.month} title={monthLabel(m.month) + ': ' + rs(m.totals.result)}>
              <div class="pyc-up">{m.totals.result >= 0 && <i class="pos" style={{ height: (m.totals.result * 100) / maxAbs + '%' }} />}</div>
              <div class="pyc-down">{m.totals.result < 0 && <i class="neg" style={{ height: (-m.totals.result * 100) / maxAbs + '%' }} />}</div>
              <small class="pyc-v">{short(m.totals.result)}</small>
              <small>{monthLabel(m.month).slice(0, 3) + ' ' + m.month.slice(2, 4)}</small>
            </div>
          ))}
        </div>
      </div>
      <div class="card wide">
        <DataTable
          cols={cols}
          rows={months}
          onRow={(m) => openPanel({ kind: 'month', id: m.month, title: '📊 ' + monthLabel(m.month), render: (c) => <MonthPanel m={m} ctx={c} /> })}
          foot={{ month: 'Total', meters: fmtInt(meters), earning: rs(earning), cost: rs(cost), result: rs(profit), pm: meters ? perM(profit / meters) : '' }}
        />
      </div>
    </>
  );
}

function MonthPanel({ m, ctx }) {
  const { go, can } = ctx;
  const t = m.totals;
  const heads = m.order.filter((h) => t.groups[h]).sort((a, b) => t.groups[b] - t.groups[a]);
  const max = Math.max(1, ...heads.map((h) => t.groups[h]));
  return (
    <>
      <div class="pstats">
        <div class="pstat"><small>Meters</small><b>{fmtInt(t.meters)}</b></div>
        <div class="pstat"><small>Earning</small><b>{short(t.earning)}</b></div>
        <div class="pstat"><small>Costs</small><b>{short(t.cost)}</b></div>
        <div class="pstat"><small>{t.result < 0 ? 'Loss' : 'Profit'}</small><b class={t.result < 0 ? 'out' : 'in'}>{short(t.result)}</b></div>
      </div>
      <h3>Costs by heading</h3>
      {heads.map((h) => (
        <div class="hrow" key={h}>
          <span class="hr-name">{h}</span>
          <span class="hr-bar"><i style={{ width: (t.groups[h] * 100) / max + '%' }} /></span>
          <b class="hr-v">{rs(t.groups[h])}</b>
        </div>
      ))}
      {m.perMeter && (
        <>
          <h3>A meter</h3>
          <div class="prow"><span class="grow">Earning</span><b>{perM(m.perMeter.earning)}</b></div>
          <div class="prow"><span class="grow">Costs</span><b>{perM(m.perMeter.cost)}</b></div>
          <div class="prow"><b class="grow">Profit</b><b>{perM(m.perMeter.result)}</b></div>
        </>
      )}
      {m.billed && (
        <>
          <h3>By bills</h3>
          <div class="prow"><span class="grow">Challans at party prices</span><b>{rs(m.billed.base)}</b></div>
          <div class="prow"><span class="grow">Profit by bills</span><b>{rs(m.billed.result)}</b></div>
          {m.billed.missing > 0 && <p class="pline muted">{m.billed.missing} challans have no party price, so this is lower than it should be.</p>}
        </>
      )}
      <div class="pacts">{can('pmonth') && <button class="btn small" onClick={() => go('pmonth')}>📊 Open P&L by month</button>}</div>
    </>
  );
}
