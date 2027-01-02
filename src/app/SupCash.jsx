// The supervisor's cash book (the owner's ask, 31 Dec 2026). Cash handed to the supervisor is a cash
// out with the category "Given to supervisor": it leaves the cash in hand but is not an expense.
// What he spends from it is typed here from his notebook; only those spends count in the P&L.
// His balance: given − spent. Old cash outs become "Given to supervisor" only when ticked here.
import { useMemo, useState } from 'preact/hooks';
import { store } from '../store/index.js';
import { rupees, toPaise, supCash, isSupGive, SUP_GIVE } from '../lib/ledger.js';
import { categoryLists, activeNames } from '../lib/categories.js';
import { madeBySalary, isLocked, wantsBillPhoto, billLimit } from '../lib/cashchecks.js';
import { supFor, BILLS_FROM } from '../lib/bills.js';
import { addDays, shortDate } from '../lib/dates.js';
import { Sheet, run, errorText } from './ui.jsx';
import { EntryForm } from './EntryForm.jsx';
import { useSupSpends } from './supSpends.js';
import { BillBox, BillPick } from './Bills.jsx';
import { billStore, saveBill } from './billFiles.js';

// What the cash book doesn't need here: money that only moves, and pay made in the Salary app.
const NOT_SPEND = /bank|deposit|transfer|party|salary|wage|upad|advance/i;

// The line on the Book page: what the supervisor should still have. Tap to open his cash book.
export function SupCashCard({ ctx }) {
  const sp = useSupSpends(ctx.unit);
  const s = supCash(ctx.data.entries, sp.items);
  if (!s.given && !s.spent) {
    return (
      <button class="card" style="display:flex;width:100%;align-items:center;gap:8px;text-align:left;font-size:16px;font-weight:600;color:var(--ink)" onClick={() => ctx.goTab('sup')}>
        <span style="flex:1">👷 Supervisor cash book</span>
        <span>›</span>
      </button>
    );
  }
  return (
    <button class="card" style="display:flex;width:100%;align-items:center;gap:8px;text-align:left;font-size:16px;font-weight:600;color:var(--ink)" onClick={() => ctx.goTab('sup')}>
      <span style="flex:1">👷 With the supervisor <b class={s.left < 0 ? 'neg' : ''}>{rupees(s.left)}</b></span>
      <span>›</span>
    </button>
  );
}

export function SupCashView({ ctx }) {
  const { unit, data, today, toast, name } = ctx;
  const sp = useSupSpends(unit);
  const s = supCash(data.entries, sp.items);
  const [giving, setGiving] = useState(false);
  const [spending, setSpending] = useState(false);
  const [ticking, setTicking] = useState(false);
  const [open, setOpen] = useState(null);

  // Given and spent together, newest first.
  const rows = useMemo(() => {
    const out = [];
    for (const e of data.entries) if (!e.deleted && isSupGive(e)) out.push({ kind: 'give', id: e.id, date: e.date, amount: toPaise(e.amount), what: e.note || 'Cash given', entry: e });
    for (const x of sp.items) if (!x.deleted) out.push({ kind: 'spend', id: x.id, date: x.date, amount: toPaise(x.amount), what: x.category + (x.note ? ' · ' + x.note : ''), spend: x });
    return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [data.entries, sp.items]);

  return (
    <div class="page">
      <div class="card">
        <div class="closing">
          <div class="small muted">👷 With the supervisor</div>
          <div class={'big' + (s.left < 0 ? ' neg' : '')}>{rupees(s.left)}</div>
        </div>
        <div class="sum">
          <div><div class="k">Given</div><div class="v in">{rupees(s.given)}</div></div>
          <div><div class="k">Spent</div><div class="v out">{rupees(s.spent)}</div></div>
        </div>
        <p class="small muted" style="margin:8px 0 0">Cash you give him leaves your cash, but it is not an expense. Only what he spent counts in the P&L.</p>
      </div>
      {sp.error && <div class="warn">Firebase refused the supervisor cash book: its safety rules are older than the app. The master taps Update safety rules in P&L › Setup.</div>}

      {ctx.can('add') && (
        <div class="grid2" style="margin-bottom:12px">
          <button class="btn" style="min-height:56px" onClick={() => setGiving(true)}>💵 Give cash</button>
          <button class="btn alt" style="min-height:56px" onClick={() => setSpending(true)}>🧾 He spent</button>
        </div>
      )}

      <div class="card">
        {!rows.length && <p class="small muted" style="margin:0">Nothing yet. Give cash, then type what he spent from his notebook.</p>}
        {rows.map((r) => (
          <div class="jline" key={r.kind + r.id} style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)" onClick={() => setOpen(r)}>
            <span style="font-size:20px">{r.kind === 'give' ? '💵' : '🧾'}</span>
            <span class="grow" style="flex:1;min-width:0">
              <div>{r.what}</div>
              <div class="small muted">{shortDate(r.date)} · {r.kind === 'give' ? 'Given' : 'Spent'}</div>
            </span>
            <b class={r.kind === 'give' ? 'in' : 'out'}>{r.kind === 'give' ? '+' : '−'}{rupees(r.amount)}</b>
          </div>
        ))}
      </div>

      {ctx.can('edit') && (
        <button class="linkbtn" style="margin:4px 0 12px" onClick={() => setTicking(true)}>☑ Old cash outs that were given to the supervisor</button>
      )}

      {giving && <EntryForm ctx={ctx} date={today} preset={{ sup: true }} onClose={() => setGiving(false)} />}
      {spending && <SpendForm ctx={ctx} onClose={() => setSpending(false)} />}
      {ticking && <TickOld ctx={ctx} onClose={() => setTicking(false)} />}
      {open && open.kind === 'give' && <EntryForm ctx={ctx} entry={open.entry} date={open.entry.date} onClose={() => setOpen(null)} />}
      {open && open.kind === 'spend' && (
        <Sheet title="🧾 What he spent" onClose={() => setOpen(null)}>
          <p style="margin-top:0"><b>{rupees(open.amount)}</b> · {open.spend.category}</p>
          <p class="small muted">{shortDate(open.date)}{open.spend.note ? ' · ' + open.spend.note : ''}{open.spend.by ? ' · typed by ' + open.spend.by : ''}</p>
          {open.date >= BILLS_FROM && (
            <BillBox ctx={ctx} x={{ key: supFor(open.id), where: 'books', date: open.date, amount: open.amount, what: open.spend.category, note: open.spend.note }} />
          )}
          {ctx.can('delete') && (
            <button
              class="btn danger"
              onClick={() => {
                run(store.binSupSpend(unit, open.spend, name), toast, 'Removed.');
                setOpen(null);
              }}
            >
              Remove this spend
            </button>
          )}
        </Sheet>
      )}
    </div>
  );
}

// One spend from his notebook: date, amount, what for (big buttons), a note.
function SpendForm({ ctx, onClose }) {
  const { unit, data, today, toast, name } = ctx;
  const [date, setDate] = useState(today);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState(null);
  const [asked, setAsked] = useState(false); // a bigger spend with no bill: Save is tapped twice
  const withBills = ctx.bills.ok && date >= BILLS_FROM;
  const cats = useMemo(() => activeNames(categoryLists(data.categories, data.entries), 'out').filter((c) => !NOT_SPEND.test(c) && c.toLowerCase() !== SUP_GIVE.toLowerCase()), [data.categories, data.entries]);

  async function save() {
    if (!(Number(amount) > 0)) return toast('Type the amount he spent.');
    if (!category) return toast('Choose what he spent it on.');
    if (!date || date > today) return toast('Choose a date that is not in the future.');
    const wants = withBills && wantsBillPhoto({ type: 'out', category, amount: Number(amount), hasPhoto: !!picked, limit: billLimit(data.checks) });
    if (wants && !note.trim()) return toast('No bill added. Write in Note what it was for, or add the bill.');
    if (wants && !asked) {
      setAsked(true);
      return toast('No bill added. Tap Save again to save it as "No bill".');
    }
    setBusy(true);
    try {
      const id = store.newId();
      const saved = store.addSupSpend(unit, { date, amount: Math.round(Number(amount) * 100) / 100, category, note }, name, id);
      const who = { by: name, email: ctx.access.email, what: category + ' · ' + rupees(toPaise(amount)) };
      if (withBills && picked) run(saveBill(ctx, { unit, bill: { for: supFor(id), date, amount: toPaise(amount), what: category }, picked }), toast);
      else if (wants) run(billStore.addNone('books', unit, { key: supFor(id), why: note }, who), toast);
      await saved;
      toast('Saved: ' + rupees(toPaise(amount)) + ' · ' + category);
      onClose();
    } catch (e) {
      setBusy(false);
      toast(errorText(e));
    }
  }

  return (
    <Sheet title="🧾 What he spent" onClose={onClose}>
      <p class="small muted" style="margin-top:0">Type it from the supervisor's notebook. It counts as an expense; your cash in hand doesn't change.</p>
      <label class="f">Amount (₹)
        <input type="number" inputMode="decimal" min="0" value={amount} style="font-size:24px;height:52px;text-align:center" onInput={(e) => setAmount(e.target.value)} />
      </label>
      <div class="k" style="margin:8px 0 4px">Spent on</div>
      <div class="chips" style="margin-bottom:8px;flex-wrap:wrap">
        {cats.map((c) => (
          <button key={c} style="flex:1 0 30%" class={category === c ? 'on' : ''} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>
      <div class="grid2">
        <label class="f">Date
          <input type="date" value={date} max={today} min={addDays(today, -62)} onInput={(e) => setDate(e.target.value)} />
        </label>
        <label class="f">Note
          <input value={note} maxLength={200} onInput={(e) => setNote(e.target.value)} />
        </label>
      </div>
      {withBills && <BillPick picked={picked} setPicked={(p) => { setPicked(p); setAsked(false); }} toast={toast} />}
      <button class="btn" disabled={busy} onClick={save}>{asked && !picked ? 'Save as "No bill"' : 'Save'}</button>
    </Sheet>
  );
}

// Old cash outs (the last 4 months) that were really cash given to the supervisor: tick and move
// them to "Given to supervisor". Nothing changes until ticked. Pay from the Salary app, transfers and
// locked months (but for the master) are left out.
function TickOld({ ctx, onClose }) {
  const { unit, data, today, toast, name } = ctx;
  const master = !!(ctx.access && ctx.access.master);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState({});
  const [busy, setBusy] = useState(false);
  const from = addDays(today, -120);
  const list = useMemo(() => {
    const words = q.trim().toLowerCase();
    return data.entries
      .filter((e) => !e.deleted && e.type === 'out' && !e.transferId && !e.fix && !isSupGive(e) && !madeBySalary(e) && e.date >= from)
      .filter((e) => master || !isLocked(data.locks || {}, e.date))
      .filter((e) => !words || (String(e.category || '') + ' ' + String(e.note || '')).toLowerCase().includes(words))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [data.entries, q, from]);
  const ids = Object.keys(picked).filter((k) => picked[k]);

  async function move() {
    setBusy(true);
    try {
      for (const id of ids) {
        const e = data.entries.find((x) => x.id === id);
        if (e) await store.updateEntry(unit, e, { category: SUP_GIVE }, name, undefined, 'Cash given to the supervisor, moved to his cash book');
      }
      toast(ids.length + (ids.length === 1 ? ' entry' : ' entries') + ' moved to the supervisor cash book.');
      onClose();
    } catch (e) {
      setBusy(false);
      toast(errorText(e));
    }
  }

  return (
    <Sheet title="☑ Cash given to the supervisor" onClose={onClose}>
      <p class="small muted" style="margin-top:0">Tick the old cash outs that were cash handed to the supervisor. They become "Given to supervisor": still out of your cash, but no longer an expense. Nothing changes until you press Move.</p>
      <input placeholder="Search category or note" value={q} onInput={(e) => setQ(e.target.value)} style="width:100%;margin-bottom:8px" />
      <div class="card" style="max-height:50vh;overflow:auto">
        {!list.length && <p class="small muted" style="margin:0">No cash outs found.</p>}
        {list.map((e) => (
          <label key={e.id} style="display:flex;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)">
            <input type="checkbox" checked={!!picked[e.id]} onChange={(ev) => setPicked({ ...picked, [e.id]: ev.target.checked })} />
            <span style="flex:1;min-width:0">
              <div>{e.category}{e.note ? ' · ' + e.note : ''}</div>
              <div class="small muted">{shortDate(e.date)}</div>
            </span>
            <b class="out">{rupees(toPaise(e.amount))}</b>
          </label>
        ))}
      </div>
      <button class="btn" disabled={busy || !ids.length} onClick={move}>Move {ids.length || ''} to the supervisor cash book</button>
    </Sheet>
  );
}
