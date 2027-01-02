// Soft copies of bills: the button on an expense (BillBox), the picker in the forms (BillPick), and
// the month's list (Report › Bills), which opens on the expenses nobody has answered yet.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { bank } from './bankStore.js';
import { rupees, toPaise, UNITS } from '../lib/ledger.js';
import { monthKey, shiftMonth, monthLabel, prettyDate, shortDate } from '../lib/dates.js';
import { rowView } from '../lib/statement.js';
import { billLimit } from '../lib/cashchecks.js';
import { BILLS_FROM, expensesOf, countStates, waitingBills, waitingFor, billsByFor, isBankFor } from '../lib/bills.js';
import { fileErrorText } from '../lib/files.js';
import { shareOrDownload } from '../lib/share.js';
import { onWaitingChange } from '../lib/waiting.js';
import { billStore, readBill, saveBill, flushBills, waitingBillFiles, getBill, removeBill } from './billFiles.js';
import { useSupSpends } from './supSpends.js';
import { Sheet, PhotoViewer, run, errorText } from './ui.jsx';

const errText = (e) => {
  const code = String((e && (e.code || e.message)) || '');
  if (code === 'bill-other-phone') return 'This bill is still on the phone that added it. Open the app there with internet, then try again.';
  if (code.includes('permission') || code.includes('photo')) return errorText(e);
  return fileErrorText(e);
};

// The unit's bills (and its bank payments' bills, for a login that sees the bank), the Drive link, and
// the files still waiting on this phone. ok: false until Firebase has the rules for them.
export function useBills(unit, { book, bankToo, access, name, today }) {
  const [books, setBooks] = useState({ ready: false, items: [] });
  const [banks, setBanks] = useState({ ready: false, items: [] });
  const [drive, setDrive] = useState('');
  const [here, setHere] = useState([]);
  useEffect(() => {
    setBooks({ ready: false, items: [] });
    return book ? billStore.watch('books', unit, setBooks) : undefined;
  }, [unit, book]);
  useEffect(() => {
    setBanks({ ready: false, items: [] });
    return bankToo ? billStore.watch('bank', unit, setBanks) : undefined;
  }, [unit, bankToo]);
  useEffect(() => (book || bankToo ? files.watchSettings((s) => setDrive((s.data && s.data.url) || '')) : undefined), [book, bankToo]);
  useEffect(() => {
    let alive = true;
    const read = () => waitingBillFiles().then((l) => alive && setHere(l.map((x) => x.id)));
    read();
    const off = onWaitingChange(read);
    return () => {
      alive = false;
      off();
    };
  }, []);
  // Files that waited (no internet, or the script wasn't updated yet) go up by themselves.
  useEffect(() => {
    if (here.length && (drive || files.trial) && access.ready) flushBills({ access, drive, name, today });
  }, [drive, here.length, access.email]);
  return useMemo(() => {
    const mine = books.items.map((b) => ({ ...b, where: 'books' }));
    const theirs = banks.items.map((b) => ({ ...b, where: 'bank' }));
    return {
      ok: books.ready && !books.error,
      bankOk: banks.ready && !banks.error,
      refused: !!(books.error || banks.error),
      books: mine,
      all: mine.concat(theirs),
      byFor: billsByFor(mine.concat(theirs)),
      here,
      drive,
    };
  }, [books, banks, here, drive]);
}

const what = (x) => [x.what, rupees(x.amount), x.date ? shortDate(x.date) : ''].filter(Boolean).join(' · ');

// ---- In a form: pick a photo or PDF before the expense is saved ----

export function BillPick({ picked, setPicked, toast, label = '📷 Add the bill (photo or PDF)' }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const url = useMemo(() => (picked && picked.mime !== 'application/pdf' ? URL.createObjectURL(picked.blob) : ''), [picked]);
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);
  const [view, setView] = useState(false);
  async function pick(ev) {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      setPicked(await readBill(file));
    } catch (e) {
      toast(errText(e));
    }
    setBusy(false);
  }
  return (
    <div class="photo-row">
      {busy ? (
        <span class="small muted">Getting the bill ready…</span>
      ) : picked ? (
        <>
          {url ? <img class="thumb" src={url} alt="Bill" onClick={() => setView(true)} /> : <span class="small">📄 {picked.name}</span>}
          <button type="button" class="btn small alt" onClick={() => setPicked(null)}>Remove</button>
        </>
      ) : (
        <button type="button" class="btn small alt" onClick={() => ref.current && ref.current.click()}>{label}</button>
      )}
      <input ref={ref} type="file" accept="image/*,application/pdf,.pdf" style="display:none" onChange={pick} />
      {view && url && <PhotoViewer src={url} onClose={() => setView(false)} />}
    </div>
  );
}

// ---- On a saved expense ----

// x: { key, where: 'books' | 'bank', amount (paise), date, what, note, photo }. Changes save at once.
export function BillBox({ ctx, x, title = true }) {
  const { bills, toast, name, unit } = ctx;
  const area = (x.where === 'bank' ? 'bank_' : 'cash_') + unit;
  const mayAdd = ctx.access.can(area, 'add');
  const ref = useRef(null);
  const [busy, setBusy] = useState('');
  const [none, setNone] = useState(null); // the words for "No bill", while asked
  const [viewer, setViewer] = useState('');
  const mine = bills.byFor[x.key] || { files: [], none: null };
  const waiting = mine.files.length || !ctx.access.can('cash_' + unit, 'add') ? [] : waitingFor(bills.books, x);
  const who = { by: name, email: ctx.access.email, what: what(x) };
  if (!(x.where === 'bank' ? bills.bankOk : bills.ok)) return null;

  async function pick(ev) {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    setBusy('add');
    try {
      const picked = await readBill(file);
      const old = mine.none;
      run(saveBill(ctx, { where: x.where, unit, bill: { for: x.key, date: x.date, amount: x.amount, what: x.what }, picked }).then(() => old && billStore.remove(old.where, unit, old, who)), toast);
      toast('Bill added.');
    } catch (e) {
      toast(errText(e));
    }
    setBusy('');
  }
  async function open(b) {
    setBusy(b.id);
    try {
      const f = await getBill(ctx, b.where, unit, b);
      if (/^image\//.test(f.blob.type)) setViewer(URL.createObjectURL(f.blob));
      else await shareOrDownload(new Uint8Array(await f.blob.arrayBuffer()), f.name, f.blob.type || 'application/pdf');
    } catch (e) {
      toast(errText(e));
    }
    setBusy('');
  }
  const mayRemove = (b) => ctx.access.can((b.where === 'bank' ? 'bank_' : 'cash_') + unit, 'delete') || (b.email === ctx.access.email && ctx.access.can((b.where === 'bank' ? 'bank_' : 'cash_') + unit, 'add'));

  return (
    <div class="billbox" onKeyDown={(e) => e.stopPropagation()}>
      {title && <h3 class="h3">Bill</h3>}
      {x.photo && !mine.files.length && <p class="small" style="margin:0 0 8px">📎 This entry has a bill photo.</p>}
      {mine.files.map((b) => (
        <div class="billline" key={b.id}>
          <span class="grow">
            {b.supplier || b.name || 'Bill'}
            {bills.here.includes(b.id) ? <small class="muted"> · ⏳ on this phone, goes to Google Drive when it can</small> : b.file && b.file.state !== 'kept' ? <small class="muted"> · ⏳ on its way from another phone</small> : null}
          </span>
          <button type="button" class="btn small alt" disabled={!!busy} onClick={() => open(b)}>{busy === b.id ? 'Opening…' : 'Open'}</button>
          {mayRemove(b) && <RemoveButton onRemove={() => run(removeBill(ctx, b.where, unit, b, what(x)), toast, 'Bill taken away.')} />}
        </div>
      ))}
      {mine.none && !mine.files.length && (
        <div class="billline">
          <span class="grow">No bill{mine.none.why ? <small class="muted"> · {mine.none.why}</small> : null}</span>
          {mayRemove(mine.none) && <button type="button" class="btn small alt" onClick={() => run(billStore.remove(mine.none.where, unit, mine.none, who), toast)}>Undo</button>}
        </div>
      )}
      {mayAdd && waiting.map((b) => (
        <div class="askbox" key={b.id}>
          <p>Is this the payment of the bill from {b.supplier || 'a supplier'}{b.date ? ' of ' + prettyDate(b.date) : ''}, {rupees(toPaise(b.amount))}?</p>
          <button type="button" class="btn small" onClick={() => run(billStore.join(unit, b, x.key, who), toast, 'Joined.')}>Yes, join them</button>
        </div>
      ))}
      {mayAdd && none === null && (
        <div class="billbtns">
          <button type="button" class="btn small" disabled={!!busy} onClick={() => ref.current && ref.current.click()}>{busy === 'add' ? 'Adding…' : mine.files.length || x.photo ? '📷 Add another page' : '📷 Add the bill'}</button>
          {!mine.files.length && !mine.none && !x.photo && <button type="button" class="btn small alt" onClick={() => setNone(x.note || x.what || '')}>No bill</button>}
        </div>
      )}
      {none !== null && (
        <div class="askbox">
          <label class="f">What was it for?
            <input value={none} maxLength={200} onInput={(e) => setNone(e.target.value)} />
          </label>
          <button type="button" class="btn small" disabled={!none.trim()} onClick={() => { run(billStore.addNone(x.where, unit, { key: x.key, why: none }, who), toast, 'Marked "No bill".'); setNone(null); }}>Save as "No bill"</button>
          <button type="button" class="btn small alt" style="margin-left:8px" onClick={() => setNone(null)}>Go back</button>
        </div>
      )}
      <input ref={ref} type="file" accept="image/*,application/pdf,.pdf" style="display:none" onChange={pick} />
      {viewer && <PhotoViewer src={viewer} onClose={() => { URL.revokeObjectURL(viewer); setViewer(''); }} />}
    </div>
  );
}

function RemoveButton({ onRemove }) {
  const [sure, setSure] = useState(false);
  return <button type="button" class="btn small alt" onClick={() => (sure ? onRemove() : setSure(true))}>{sure ? 'Sure?' : 'Remove'}</button>;
}

// ---- The month's list ----

// The month's rows of every business bank account and card of the unit.
function useMonthBanks(unit, month, on) {
  const [group, setGroup] = useState({ ready: !on, data: null });
  const [rows, setRows] = useState({});
  useEffect(() => {
    setGroup({ ready: !on, data: null });
    return on ? bank.watchGroup(unit, setGroup) : undefined;
  }, [unit, on]);
  const accounts = (group.data && group.data.accounts) || {};
  const ids = Object.keys(accounts).sort().join(',');
  useEffect(() => {
    setRows({});
    if (!on || !ids) return undefined;
    const offs = ids.split(',').map((id) => bank.watchMonth(unit, id, month, (s) => setRows((r) => ({ ...r, [id]: (s.data && s.data.rows) || {} }))));
    return () => offs.forEach((f) => f());
  }, [unit, month, on, ids]);
  return useMemo(() => {
    const list = ids ? ids.split(',') : [];
    return {
      ready: group.ready && list.every((id) => rows[id]),
      none: on && group.ready && list.every((id) => rows[id] && !Object.keys(rows[id]).length),
      banks: list.map((id) => ({
        acct: id,
        name: accounts[id].name,
        cats: group.data.cats,
        rows: Object.entries(rows[id] || {}).map(([rid, r]) => ({ r: { id: rid, ...r }, v: rowView(r, group.data) })),
      })),
    };
  }, [group, rows, ids, on]);
}

const MARK = { bill: '📎', none: '–', small: '·', open: '?' };
const SRC = { cash: 'Cash', sup: 'Supervisor', bank: 'Bank' };

export function BillsView({ ctx }) {
  const { unit, data, today, bills, toast } = ctx;
  const first = monthKey(BILLS_FROM);
  const now = monthKey(today);
  const [month, setMonth] = useState(now < first ? first : now);
  const [show, setShow] = useState('open');
  const [openKey, setOpenKey] = useState('');
  const [adding, setAdding] = useState(false);
  const spends = useSupSpends(unit);
  const seesBank = ctx.access.can('bank_' + unit);
  const mb = useMonthBanks(unit, month, seesBank);
  const all = useMemo(
    () => expensesOf({ month, entries: data.entries, spends: spends.items, banks: mb.banks, bills: bills.all, checks: data.checks }),
    [month, data.entries, data.checks, spends.items, mb.banks, bills.all]
  );
  const c = countStates(all);
  const rows = show === 'open' ? all.filter((r) => r.state === 'open') : show === 'bill' ? all.filter((r) => r.state === 'bill') : all;
  const waiting = waitingBills(bills.books);
  const cur = all.find((r) => r.key === openKey);
  const limit = rupees(toPaise(billLimit(data.checks)));

  if (bills.refused && !bills.ok) {
    return (
      <div class="page">
        <div class="card">
          <h2>One step first</h2>
          <p class="muted" style="margin:0">Bills need the new safety rules. The owner opens the P&L app › Setup and taps Update safety rules, then Google Drive › Update script. Then open this app again.</p>
        </div>
      </div>
    );
  }

  return (
    <div class="page">
      <div class="datebar">
        <button disabled={month <= first} aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
        <div class="mid">{monthLabel(month)}</div>
        <button disabled={month >= now} aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
      </div>

      <div class="card">
        <h2>🧾 Bills · {UNITS[unit].short}</h2>
        <div class="grid2">
          <div><div class="k">To answer</div><div class={'v' + (c.open ? ' out' : '')}>{c.open}</div></div>
          <div><div class="k">With a bill</div><div class="v in">{c.bill}</div></div>
          <div><div class="k">No bill</div><div class="v">{c.none}</div></div>
          <div><div class="k">Small, not asked</div><div class="v">{c.small}</div></div>
        </div>
        <p class="small muted" style="margin:8px 0 0">Expenses of {limit} or less are never asked about. An expense with no bill is fine: open it and tap No bill.</p>
      </div>

      {bills.here.length > 0 && (
        <div class="card small">
          ⏳ {bills.here.length} {bills.here.length === 1 ? 'bill waits' : 'bills wait'} on this phone for Google Drive.{' '}
          <button class="linkbtn" onClick={() => flushBills(ctx).then((r) => toast(r.error ? errText(r.error) : 'Sent.'))}>Send now</button>
        </div>
      )}

      <div class="seg">
        <button class={show === 'open' ? 'on md' : ''} onClick={() => setShow('open')}>To answer</button>
        <button class={show === 'bill' ? 'on md' : ''} onClick={() => setShow('bill')}>With a bill</button>
        <button class={show === 'all' ? 'on md' : ''} onClick={() => setShow('all')}>All</button>
      </div>

      <div class="card">
        {(!spends.ready || !mb.ready) && <div class="empty">Loading…</div>}
        {spends.ready && mb.ready && !rows.length && <div class="empty">{show === 'open' ? 'Nothing to answer in ' + monthLabel(month) + '.' : 'Nothing here in ' + monthLabel(month) + '.'}</div>}
        {rows.map((r) => (
          <button class="entry" key={r.key} onClick={() => setOpenKey(r.key)}>
            <div class="grow">
              <div class="cat">{MARK[r.state]} {r.what}</div>
              {r.note && <div class="small muted">{r.note}</div>}
              <div class="meta">{shortDate(r.date)} · {r.account || SRC[r.src]}</div>
            </div>
            <div class="amt out">{rupees(r.amount)}</div>
          </button>
        ))}
      </div>
      {seesBank && mb.none && <p class="small muted">No bank statement of {monthLabel(month)} is in the app yet, so its bank payments don't show here.</p>}
      {seesBank && !mb.ready ? null : !seesBank && <p class="small muted">This login can't see the bank, so only cash expenses show here.</p>}

      <div class="card">
        <h2>Bills waiting for their payment</h2>
        {!waiting.length && <p class="small muted" style="margin:0 0 8px">None. Got a bill you will pay later? Add it here. When a payment of the same amount comes, the app asks if it is the same one.</p>}
        {waiting.map((b) => <WaitingLine key={b.id} ctx={ctx} b={b} />)}
        {ctx.can('add') && <button class="btn small" style="margin-top:8px" onClick={() => setAdding(true)}>＋ Add a bill to pay later</button>}
      </div>

      {cur && (
        <Sheet title={cur.what} onClose={() => setOpenKey('')}>
          <p class="big-amt"><b class="out">{rupees(cur.amount)}</b> <span class="small muted">{prettyDate(cur.date)} · {cur.account || SRC[cur.src]}</span></p>
          {cur.note && <p class="small muted" style="margin-top:-4px">{cur.note}</p>}
          <BillBox ctx={ctx} x={{ ...cur, where: isBankFor(cur.key) ? 'bank' : 'books' }} title={false} />
        </Sheet>
      )}
      {adding && <LaterForm ctx={ctx} onClose={() => setAdding(false)} />}
    </div>
  );
}

function WaitingLine({ ctx, b }) {
  const [viewer, setViewer] = useState('');
  const { unit, toast } = ctx;
  const mayRemove = ctx.can('delete') || (b.email === ctx.access.email && ctx.can('add'));
  async function open() {
    try {
      const f = await getBill(ctx, 'books', unit, b);
      if (/^image\//.test(f.blob.type)) setViewer(URL.createObjectURL(f.blob));
      else await shareOrDownload(new Uint8Array(await f.blob.arrayBuffer()), f.name, f.blob.type || 'application/pdf');
    } catch (e) {
      toast(errText(e));
    }
  }
  return (
    <div class="billline">
      <span class="grow">
        {b.supplier || 'Bill'} · <b>{rupees(toPaise(b.amount))}</b>
        <small class="muted">{b.date ? ' · ' + prettyDate(b.date) : ''}{b.no ? ' · no. ' + b.no : ''}</small>
      </span>
      <button class="btn small alt" onClick={open}>Open</button>
      {mayRemove && <RemoveButton onRemove={() => run(removeBill(ctx, 'books', unit, b, (b.supplier || 'Bill') + ' · ' + rupees(toPaise(b.amount))), toast, 'Bill taken away.')} />}
      {viewer && <PhotoViewer src={viewer} onClose={() => { URL.revokeObjectURL(viewer); setViewer(''); }} />}
    </div>
  );
}

// A bill that came before its payment: who it is from, its date and amount, and the file.
function LaterForm({ ctx, onClose }) {
  const { unit, today, toast } = ctx;
  const [supplier, setSupplier] = useState('');
  const [no, setNo] = useState('');
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState('');
  const [picked, setPicked] = useState(null);
  function save() {
    if (!picked) return toast('Add the photo or PDF of the bill.');
    if (!supplier.trim()) return toast('Write who the bill is from.');
    if (!(toPaise(amount) > 0)) return toast('Type the amount on the bill.');
    if (!date || date > today) return toast('Choose the date on the bill.');
    run(saveBill(ctx, { unit, bill: { for: '', supplier: supplier.trim(), no: no.trim(), date, amount: toPaise(amount) }, picked }), toast);
    toast('Saved. It waits for its payment.');
    return onClose();
  }
  return (
    <Sheet title="Bill to pay later" onClose={onClose}>
      <BillPick picked={picked} setPicked={setPicked} toast={toast} />
      <label class="f">From (supplier)
        <input value={supplier} maxLength={80} onInput={(e) => setSupplier(e.target.value)} />
      </label>
      <label class="f">Total on the bill (₹)
        <input type="number" inputMode="decimal" min="0" step="0.01" value={amount} onInput={(e) => setAmount(e.target.value)} />
      </label>
      <div class="grid2">
        <label class="f">Bill date
          <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
        </label>
        <label class="f">Bill no. (optional)
          <input value={no} maxLength={40} onInput={(e) => setNo(e.target.value)} />
        </label>
      </div>
      <button class="btn" onClick={save}>Save</button>
    </Sheet>
  );
}
