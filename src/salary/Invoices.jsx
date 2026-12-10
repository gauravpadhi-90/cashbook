import { useEffect, useState } from 'preact/hooks';
import { challanStore } from './store.js';
import {
  invoiceSums, vyaparCheck, challanPaise, unbilled, challansOf, partiesToBill, sameInvoiceNo, checkInvoice, parseVyapar,
  priceParties, withPrice, gstRate,
} from '../lib/invoices.js';
import { sameParty } from '../lib/challans.js';
import { fmtInt } from '../lib/beams.js';
import { rupees } from '../lib/ledger.js';
import { shortDate } from '../lib/dates.js';
import { NOT_ALLOWED } from '../lib/access.js';
import { Sheet, run } from '../app/ui.jsx';

// Invoices on the delivery challans (Salary app › Challan, the Invoices tick; never on the Production
// link). The accountant makes each bill in Vyapar from the challans, then gives its invoice no. and
// date to every challan on it. The app works out each invoice's amount from the party prices (More ›
// Party prices, set by the master) to check against the Vyapar total.

const plural = (n, one, many) => fmtInt(n) + ' ' + (n === 1 ? one : many);
const amt = (p) => (p == null ? '–' : rupees(p).replace('₹', ''));
const pct = (n) => String(Math.round(Number(n) * 100) / 100);

// The amount before GST, GST and total of some challans, and the check against the Vyapar total.
function Sums({ sums, vyapar, party }) {
  const chk = vyaparCheck(vyapar, sums);
  const noPrice = [...new Set(sums.missing.map((c) => shortDate(c.date)))];
  return (
    <div class="card sums">
      <div class="pl"><span>Before GST</span><b>{noPrice.length ? '–' : rupees(sums.base)}</b></div>
      <div class="pl"><span>GST {pct(sums.rate)}%</span><b>{noPrice.length ? '–' : rupees(sums.gst)}</b></div>
      <div class="pl total"><span>Total</span><b>{noPrice.length ? '–' : rupees(sums.total)}</b></div>
      {noPrice.length > 0 && (
        <div class="warn small" style="margin:8px 0 0">No price for {party || 'this party'} on {noPrice.join(', ')}. The owner sets it in More › Party prices.</div>
      )}
      {chk.state === 'match' && <div class="okline">✓ Matches the Vyapar total{chk.diff ? ' (round-off ' + rupees(Math.abs(chk.diff)) + ')' : ''}</div>}
      {chk.state === 'differs' && (
        <div class="warn" style="margin:8px 0 0">⚠ Differs by {rupees(Math.abs(chk.diff))}: Vyapar's total is {chk.diff > 0 ? 'more' : 'less'} than the challans'.</div>
      )}
    </div>
  );
}

// Challans with a tick each (all at once from the top), and the ticked total at the bottom.
function PickTable({ rows, ticks, setTicks, prices }) {
  const ticked = rows.filter((c) => ticks[c.id]);
  const sums = invoiceSums(ticked, prices);
  const all = rows.length > 0 && ticked.length === rows.length;
  const flip = (id) => setTicks({ ...ticks, [id]: !ticks[id] });
  return (
    <table class="ctable pick">
      <thead>
        <tr>
          <th class="tick"><input type="checkbox" checked={all} aria-label="Tick all" onChange={(e) => setTicks(Object.fromEntries(rows.map((c) => [c.id, e.target.checked])))} /></th>
          <th>No.</th><th>Date</th><th class="num">Sarees</th><th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((c) => (
          <tr key={c.id} class={ticks[c.id] ? 'on' : ''} onClick={() => flip(c.id)}>
            <td class="tick"><input type="checkbox" checked={!!ticks[c.id]} aria-label={'Challan ' + c.no} onClick={(e) => e.stopPropagation()} onChange={() => flip(c.id)} /></td>
            <td class="no">{c.no}</td>
            <td class="dt">{shortDate(c.date)}</td>
            <td class="num">{fmtInt(c.sarees)}</td>
            <td class="num">{amt(challanPaise(c, prices))}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr><td colSpan={3}>Ticked: {ticked.length}</td><td class="num">{fmtInt(sums.sarees)}</td><td class="num">{sums.missing.length ? '–' : amt(sums.base)}</td></tr>
      </tfoot>
    </table>
  );
}

// ---- To bill: challans with no invoice yet (every month), above the Challan table ----

export function ToBill({ ctx, onNew, onOpen }) {
  const rows = unbilled(ctx.data.challans);
  const sarees = rows.reduce((n, c) => n + (Number(c.sarees) || 0), 0);
  return (
    <div class="card tablecard">
      <div class="row" style="justify-content:space-between;padding:8px 2px 2px">
        <h3 class="h3" style="margin:0">To bill</h3>
        {ctx.can('sal_bill', 'add') && rows.length > 0 && <button class="btn small" onClick={onNew}>＋ New invoice</button>}
      </div>
      {!rows.length && <div class="empty">Every challan has an invoice.</div>}
      {rows.length > 0 && (
        <table class="ctable">
          <thead><tr><th>No.</th><th>Date</th><th>Party</th><th class="num">Sarees</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} tabIndex={0} onClick={() => onOpen(c.id)} onKeyDown={(e) => e.key === 'Enter' && onOpen(c.id)}>
                <td class="no">{c.no}</td>
                <td class="dt">{shortDate(c.date)}</td>
                <td>{c.party}</td>
                <td class="num">{fmtInt(c.sarees)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td colSpan={3}>Total</td><td class="num">{fmtInt(sarees)}</td></tr></tfoot>
        </table>
      )}
    </div>
  );
}

// ---- A new invoice: one bill, many challans of one party ----

export function InvoiceForm({ ctx, onClose }) {
  const { data, today, toast, name } = ctx;
  const parties = partiesToBill(data.challans);
  const [no, setNo] = useState('');
  const [date, setDate] = useState(today);
  const [party, setParty] = useState(parties.length === 1 ? parties[0].party : '');
  const [vyapar, setVyapar] = useState('');
  const rows = party ? unbilled(data.challans).filter((c) => sameParty(c.party, party)) : [];
  const [ticks, setTicks] = useState(() => Object.fromEntries(rows.map((c) => [c.id, true])));
  // Choosing a party ticks all its challans: one bill usually takes them all.
  useEffect(() => setTicks(Object.fromEntries(rows.map((c) => [c.id, true]))), [party]);
  const ticked = rows.filter((c) => ticks[c.id]);
  const dup = sameInvoiceNo(data.invoiceList, no);

  function save() {
    const chk = checkInvoice({ no, date, party, ticked, today, vyapar });
    if (chk.error) return toast(chk.error);
    if (!ctx.can('sal_bill', 'add')) return toast(NOT_ALLOWED.add);
    const { done } = challanStore.saveInvoice({ ...chk.data, challans: ticked, by: name });
    run(done, toast, 'Invoice ' + chk.data.no + ' saved on ' + plural(ticked.length, 'challan', 'challans') + '.');
    onClose();
  }

  return (
    <Sheet title="New invoice" onClose={onClose}>
      <div class="grid2">
        <label class="f">Invoice no.
          <input value={no} onInput={(e) => setNo(e.target.value)} />
        </label>
        <label class="f">Invoice date
          <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {dup && <div class="warn small">Invoice {dup.no} is already saved ({shortDate(dup.date)}, {dup.party}).</div>}
      <div class="f" style="margin-bottom:6px">Party</div>
      {!parties.length && <div class="card empty">Every challan has an invoice.</div>}
      <div class="chips wrap">
        {parties.map((p) => (
          <button key={p.party} class={sameParty(party, p.party) ? 'on' : ''} onClick={() => setParty(p.party)}>{p.party} · {p.count}</button>
        ))}
      </div>
      {party && (
        <>
          <div class="card tablecard"><PickTable rows={rows} ticks={ticks} setTicks={setTicks} prices={data.prices} /></div>
          <Sums sums={invoiceSums(ticked, data.prices)} vyapar={parseVyapar(vyapar)} party={party} />
          <label class="f">Vyapar total (₹)
            <input inputMode="decimal" placeholder="The total on the Vyapar bill" value={vyapar} onInput={(e) => setVyapar(e.target.value)} />
          </label>
        </>
      )}
      <button class="btn" style="margin-top:8px" disabled={!party || !ticked.length} onClick={save}>{dup ? 'Save anyway (same invoice no.)' : 'Save invoice'}</button>
    </Sheet>
  );
}

// ---- One invoice: its challans, change, add, take off, delete ----

export function InvoiceSheet({ ctx, id, onClose }) {
  const { data, today, toast, name } = ctx;
  const inv = data.invoices[id];
  const canEdit = ctx.can('sal_bill', 'edit');
  const canAdd = ctx.can('sal_bill', 'add');
  const canDel = ctx.can('sal_bill', 'delete');
  const [mode, setMode] = useState(''); // '' | 'change' | 'add'
  const [armed, setArmed] = useState(''); // a challan's id, or 'delete'
  const [form, setForm] = useState({ no: '', date: '' });
  const [vy, setVy] = useState(inv && inv.vyapar != null ? String(inv.vyapar) : '');
  const [ticks, setTicks] = useState({});
  if (!inv) {
    return (
      <Sheet title="Invoice" onClose={onClose}>
        <p class="muted">This invoice is not there any more.</p>
      </Sheet>
    );
  }
  const list = challansOf(inv.id, data.challans);
  const sums = invoiceSums(list, data.prices);
  const typed = parseVyapar(vy);
  const vyChanged = typed !== undefined && typed !== (inv.vyapar == null ? null : inv.vyapar);
  const more = unbilled(data.challans).filter((c) => sameParty(c.party, inv.party));
  const dup = mode === 'change' ? sameInvoiceNo(data.invoiceList, form.no, inv.id) : null;

  function saveVyapar() {
    if (typed === undefined) return toast('Type the Vyapar total as a number, or leave it empty.');
    run(challanStore.editInvoice(inv, { no: inv.no, date: inv.date, vyapar: typed }, list, name), toast, 'Vyapar total saved.');
  }
  function saveChange() {
    const chk = checkInvoice({ no: form.no, date: form.date, party: inv.party, today, vyapar: inv.vyapar });
    if (chk.error) return toast(chk.error);
    run(challanStore.editInvoice(inv, { no: chk.data.no, date: chk.data.date, vyapar: inv.vyapar }, list, name), toast, 'Invoice ' + chk.data.no + ' saved.');
    setMode('');
  }
  function addPicked() {
    const picked = more.filter((c) => ticks[c.id]);
    if (!picked.length) return toast('Tick the challans to add.');
    run(challanStore.addToInvoice(inv, picked, name), toast, 'Added ' + plural(picked.length, 'challan', 'challans') + ' to invoice ' + inv.no + '.');
    setMode('');
    setTicks({});
  }
  function takeOff(c) {
    if (armed !== c.id) return setArmed(c.id);
    setArmed('');
    const left = list.length - 1;
    run(challanStore.removeFromInvoice(inv, c, left, name), toast, left ? 'Challan ' + c.no + ' taken off invoice ' + inv.no + '.' : 'Invoice ' + inv.no + ' deleted: it had no challan left.');
    if (!left) onClose();
  }
  function remove() {
    if (armed !== 'delete') return setArmed('delete');
    run(challanStore.deleteInvoice(inv, list, name), toast, 'Invoice ' + inv.no + ' deleted. Its challans are back in To bill.');
    onClose();
  }

  return (
    <Sheet title={'Invoice ' + inv.no} onClose={onClose}>
      <p class="small muted" style="margin:-6px 0 10px">{shortDate(inv.date)} · {inv.party}{inv.by ? ' · made by ' + inv.by : ''}</p>
      <div class="card tablecard">
        <table class="ctable">
          <thead><tr><th>No.</th><th>Date</th><th class="num">Sarees</th><th class="num">Amount</th>{canEdit && <th class="offc" aria-label="Take off" />}</tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} class="still">
                <td class="no">{c.no}</td>
                <td class="dt">{shortDate(c.date)}</td>
                <td class="num">{fmtInt(c.sarees)}</td>
                <td class="num">{amt(challanPaise(c, data.prices))}</td>
                {canEdit && (
                  <td class="offc">
                    <button class={'xbtn' + (armed === c.id ? ' armed' : '')} aria-label={'Take challan ' + c.no + ' off this invoice'} onClick={() => takeOff(c)}>{armed === c.id ? 'Off?' : '✕'}</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td colSpan={2}>Total</td><td class="num">{fmtInt(sums.sarees)}</td><td class="num">{sums.missing.length ? '–' : amt(sums.base)}</td>{canEdit && <td />}</tr>
          </tfoot>
        </table>
      </div>
      <Sums sums={sums} vyapar={typed === undefined ? null : typed} party={inv.party} />
      <label class="f">Vyapar total (₹)
        <input inputMode="decimal" disabled={!canEdit} placeholder="The total on the Vyapar bill" value={vy} onInput={(e) => setVy(e.target.value)} />
      </label>
      {canEdit && vyChanged && <button class="btn small" style="margin:-4px 0 12px" onClick={saveVyapar}>Save the Vyapar total</button>}

      {mode === 'change' && (
        <div class="card">
          <div class="grid2">
            <label class="f">Invoice no.<input value={form.no} onInput={(e) => setForm({ ...form, no: e.target.value })} /></label>
            <label class="f">Invoice date<input type="date" value={form.date} max={today} onInput={(e) => setForm({ ...form, date: e.target.value })} /></label>
          </div>
          {dup && <div class="warn small">Invoice {dup.no} is already saved ({shortDate(dup.date)}, {dup.party}).</div>}
          <div class="row" style="gap:8px">
            <button class="btn" onClick={saveChange}>Save</button>
            <button class="btn alt" onClick={() => setMode('')}>Cancel</button>
          </div>
        </div>
      )}
      {mode === 'add' && (
        <div class="card tablecard">
          <p class="small muted" style="margin:8px 2px">{inv.party}'s challans with no invoice. Tick the ones on this bill.</p>
          <PickTable rows={more} ticks={ticks} setTicks={setTicks} prices={data.prices} />
          <div class="row" style="gap:8px;margin:10px 0 8px">
            <button class="btn" onClick={addPicked}>Add to invoice {inv.no}</button>
            <button class="btn alt" onClick={() => setMode('')}>Cancel</button>
          </div>
        </div>
      )}
      {mode === '' && (
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:12px">
          {canEdit && <button class="btn alt small" onClick={() => { setForm({ no: inv.no, date: inv.date }); setMode('change'); }}>Change no. / date</button>}
          {canAdd && more.length > 0 && <button class="btn alt small" onClick={() => { setTicks({}); setMode('add'); }}>＋ Add challans</button>}
        </div>
      )}
      {canDel && mode === '' && (
        <button class="btn alt danger" onClick={remove}>{armed === 'delete' ? 'Tap again to delete invoice ' + inv.no : 'Delete invoice'}</button>
      )}
    </Sheet>
  );
}

// ---- Party prices (More, and the Challan tab's ⋯): the master sets, the Invoices tick sees ----

export function PartyPricesSheet({ ctx, onClose }) {
  const { data, today, toast, name, access } = ctx;
  const canSet = access.master;
  const parties = priceParties(data.prices, data.challans);
  const [gst, setGst] = useState(String(gstRate(data.prices)));
  const [form, setForm] = useState({});
  const val = (key) => form[key] || { price: '', from: today };
  const saved = (parts) => ({ gst: gstRate(data.prices), parties: { ...((data.prices && data.prices.parties) || {}), ...parts } });

  function saveGst() {
    const g = Number(gst);
    if (!(g >= 0 && g <= 50) || String(gst).trim() === '') return toast('Type the GST % (for example 5).');
    run(challanStore.savePrices({ ...saved({}), gst: g }, 'GST to ' + pct(g) + '%', name), toast, 'GST saved.');
  }
  function savePrice(p) {
    const f = val(p.key);
    if (!(Number(f.price) > 0)) return toast('Type the price per saree.');
    if (!f.from) return toast('Choose the date it starts from.');
    const entry = { name: p.name, prices: withPrice(p.prices, f.from, f.price) };
    run(
      challanStore.savePrices(saved({ [p.key]: entry }), p.name + ': ' + rupees(Math.round(Number(f.price) * 100)) + ' per saree from ' + f.from, name),
      toast,
      'Price saved.'
    );
    setForm({ ...form, [p.key]: { price: '', from: today } });
  }

  return (
    <Sheet title="Party prices" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">The price per saree for each party. Each invoice's amount is worked out from it, to check against the Vyapar total. A new price counts from its date; challans before it keep the old one.{canSet ? '' : ' Only the owner changes prices.'}</p>
      <div class="card">
        <div class="pl"><span>GST on the invoices</span><b>{pct(gstRate(data.prices))}%</b></div>
        {canSet && (
          <div class="row" style="gap:8px;margin-top:6px">
            <input class="grow" inputMode="decimal" aria-label="GST %" value={gst} onInput={(e) => setGst(e.target.value)} />
            <button class="btn small" onClick={saveGst}>Save GST</button>
          </div>
        )}
      </div>
      {!parties.length && <div class="card empty">No parties yet: they come from the challans.</div>}
      {parties.map((p) => {
        const f = val(p.key);
        return (
          <div class="card" key={p.key}>
            <b>{p.name}</b>
            {!p.prices.length && <p class="small out" style="margin:6px 0">No price yet.</p>}
            {p.prices.map((r) => (
              <div class="pl small" key={r.from}><span>From {shortDate(r.from)}</span><b>{rupees(Math.round(Number(r.price) * 100))} per saree</b></div>
            ))}
            {canSet && (
              <>
                <div class="grid2" style="margin-top:8px">
                  <label class="f">Price per saree (₹)
                    <input type="number" inputMode="decimal" min="0" value={f.price} onInput={(e) => setForm({ ...form, [p.key]: { ...f, price: e.target.value } })} />
                  </label>
                  <label class="f">From
                    <input type="date" value={f.from} onInput={(e) => setForm({ ...form, [p.key]: { ...f, from: e.target.value } })} />
                  </label>
                </div>
                <button class="btn small" onClick={() => savePrice(p)}>Save the price</button>
              </>
            )}
          </div>
        );
      })}
    </Sheet>
  );
}
