import { useEffect, useMemo, useState } from 'preact/hooks';
import { store } from '../store/index.js';
import { UNITS, toPaise, fromPaise, rupees } from '../lib/ledger.js';
import { prettyDate, stampIST, shortDate } from '../lib/dates.js';
import { describeLog } from '../lib/history.js';
import { categoryLists, withCategory, setActive } from '../lib/categories.js';
import { billLimit } from '../lib/cashchecks.js';
import { APP_URL } from '../config.js';
import { Sheet, NamePicker, run } from './ui.jsx';

// The opening cash and the start date: set once, when a book starts. They can't be changed after
// (the safety rules lock them), so every closing balance stays as it was.
function SettingsForm({ ctx }) {
  const { unit, today, toast, name } = ctx;
  const [opening, setOpening] = useState('');
  const [start, setStart] = useState(today);
  const [armed, setArmed] = useState(false);

  function save(e) {
    e.preventDefault();
    const amount = Number(opening === '' ? 0 : opening);
    if (!isFinite(amount) || amount < 0) return toast('Enter the opening cash as a number.');
    if (!start || start > today) return toast('Choose a start date that is not in the future.');
    if (!armed) return setArmed(true);
    run(store.saveSettings(unit, { openingBalance: fromPaise(toPaise(amount)), startDate: start }, name), toast, '');
  }

  return (
    <form class="card" onSubmit={save}>
      <label class="f">Cash in hand at the start of that day (₹)
        <input type="number" inputMode="decimal" step="0.01" min="0" value={opening} onInput={(e) => { setOpening(e.target.value); setArmed(false); }} placeholder="0" />
      </label>
      <label class="f">Cashbook starts on
        <input type="date" value={start} max={today} onInput={(e) => { setStart(e.target.value); setArmed(false); }} />
      </label>
      <p class="small muted">These can't be changed later.</p>
      <button class="btn">{armed ? 'Tap again to start the book' : 'Start this cashbook'}</button>
    </form>
  );
}

export function Setup({ ctx }) {
  if (!ctx.can('add')) {
    return (
      <div class="page">
        <h2>{UNITS[ctx.unit].name}</h2>
        <div class="card"><p class="muted" style="margin:0">This cashbook isn't started yet. A login that may add to it starts it with the opening cash.</p></div>
      </div>
    );
  }
  return (
    <div class="page">
      <h2>Set up {UNITS[ctx.unit].name}</h2>
      <p class="muted">Enter the cash you hold now and the date the book starts.</p>
      <SettingsForm ctx={ctx} />
    </div>
  );
}

function HistorySheet({ ctx, onClose }) {
  const [state, setState] = useState({ ready: false, items: [] });
  useEffect(() => store.watchLog(ctx.unit, setState), [ctx.unit]);
  return (
    <Sheet title="Change history" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">Every add, edit, delete, count and fix in {UNITS[ctx.unit].name}, newest first. It cannot be changed.</p>
      <div class="card">
        {!state.ready && <div class="empty">Loading…</div>}
        {state.error && <div class="empty">Could not load the history.</div>}
        {state.ready && !state.error && state.items.length === 0 && <div class="empty">No changes yet.</div>}
        {state.items.map((it) => (
          <div class="hist" key={it.id}>
            <div class="small muted">{it.at ? stampIST(it.at) : ''}</div>
            <div>{describeLog(it)}</div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

function CategoriesSheet({ ctx, onClose }) {
  const { unit, data, toast, name } = ctx;
  const edit = ctx.can('edit');
  const [type, setType] = useState('out');
  const [text, setText] = useState('');
  const lists = useMemo(() => categoryLists(data.categories, data.entries), [data.categories, data.entries]);
  const save = (res, ok) => res.change && run(store.saveCategories(unit, res.lists, name, res.change), toast, ok);

  function add() {
    if (!text.trim()) return;
    const res = withCategory(lists, type, text);
    if (!res.change) toast('Already in the list.');
    else save(res, res.change.change === 'on' ? 'Switched on again.' : 'Added.');
    setText('');
  }

  return (
    <Sheet title={'Categories · ' + UNITS[unit].short} onClose={onClose}>
      <div class="seg">
        <button class={type === 'out' ? 'on out' : ''} onClick={() => setType('out')}>Cash out</button>
        <button class={type === 'in' ? 'on in' : ''} onClick={() => setType('in')}>Cash in</button>
      </div>
      <p class="small muted" style="margin-top:-4px">Switched-off categories don't show in the drop-down. Old entries keep theirs.</p>
      <div class="card">
        {lists[type].map((c) => (
          <div class="catline" key={c.name}>
            <span class={'grow' + (c.active ? '' : ' off')}>{c.name}</span>
            <button
              class={'toggle' + (c.active ? ' on' : '')}
              aria-label={(c.active ? 'Switch off ' : 'Switch on ') + c.name}
              disabled={!edit}
              onClick={() => save(setActive(lists, type, c.name, !c.active))}
            >
              <i />
            </button>
          </div>
        ))}
      </div>
      {edit ? (
        <div class="row" style="gap:8px">
          <input class="grow plain" placeholder={'New ' + (type === 'in' ? 'cash in' : 'cash out') + ' category'} value={text} onInput={(e) => setText(e.target.value)} maxLength={40} />
          <button class="btn small" disabled={!text.trim()} onClick={add}>Add</button>
        </div>
      ) : (
        <p class="small muted">This login can see the categories but not change them.</p>
      )}
    </Sheet>
  );
}

function BinSheet({ ctx, onClose }) {
  const { unit, data, toast, name } = ctx;
  const list = data.binned.slice().sort((a, b) => (b.deletedAt || 0) - (a.deletedAt || 0));
  return (
    <Sheet title="Bin" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">Deleted entries stay here. Restore puts an entry back in the book.</p>
      <div class="card">
        {list.length === 0 && <div class="empty">The bin is empty.</div>}
        {list.map((e) => (
          <div class="entry" key={e.id}>
            <div class="grow">
              <div class="cat">{e.transferId ? '⇄ ' : ''}{e.category}</div>
              <div class="meta">
                {shortDate(e.date)} · {e.type === 'in' ? '+' : '−'}{rupees(toPaise(e.amount))}
                {e.deletedAt ? ' · deleted ' + stampIST(e.deletedAt) : ''}{e.deletedBy ? ' by ' + e.deletedBy : ''}
              </div>
            </div>
            {ctx.can('delete') && (!e.transferId || ctx.can('delete', 'cash_' + e.twinUnit)) && (
              <button class="btn small alt" onClick={() => run(store.restoreEntry(unit, e, name), toast, 'Restored.')}>Restore</button>
            )}
          </div>
        ))}
      </div>
    </Sheet>
  );
}

// The owner's check on new cash-outs: over this amount with no bill photo, the form asks for one.
function ChecksCard({ ctx }) {
  const { unit, data, toast, name } = ctx;
  const limit = billLimit(data.checks);
  const [val, setVal] = useState(String(limit));
  const n = Math.round(Number(val));
  const ok = n > 0 && n !== limit;
  return (
    <div class="card">
      <h2>Bills</h2>
      <p class="small muted" style="margin-top:-4px">An expense over this amount asks once for its bill: add it, or save it as "No bill". Smaller ones are never asked about. Salary, advance and transfers don't ask.</p>
      <div class="row" style="gap:8px;align-items:flex-end">
        <label class="f grow" style="margin:0">Over (₹)
          <input type="number" inputMode="numeric" min="1" value={val} onInput={(e) => setVal(e.target.value)} />
        </label>
        <button class="btn small" disabled={!ok} onClick={() => run(store.saveChecks(unit, { ...(data.checks || {}), billPhotoOver: n }, name), toast, 'Saved.')}>Save</button>
      </div>
    </div>
  );
}

export function More({ ctx }) {
  const { unit, data, name, setName, access } = ctx;
  const [sheet, setSheet] = useState('');
  const [changing, setChanging] = useState(false);

  return (
    <div class="page">
      {access.person ? (
        <div class="card">
          <h2>Your name</h2>
          <p class="muted" style="margin-top:-4px">What you save is marked <b>{name}</b>, the name of your login. {access.master ? 'You can change it in P&L › Setup › Logins.' : 'The owner can change it in P&L › Setup › Logins.'}</p>
        </div>
      ) : (
        <div class="card">
          <h2>This phone</h2>
          <p class="muted" style="margin-top:-4px">Entries from this phone are marked <b>{name}</b>.</p>
          {changing ? (
            <NamePicker current={name} onPick={(n) => { setName(n); setChanging(false); }} />
          ) : (
            <button class="btn small alt" onClick={() => setChanging(true)}>Change name</button>
          )}
        </div>
      )}

      {ctx.can('see') && data.settings && (
        <div class="card">
          <button class="linkrow" onClick={() => setSheet('categories')}>🏷️ Categories <span>›</span></button>
          <button class="linkrow" onClick={() => setSheet('history')}>🕘 Change history <span>›</span></button>
          <button class="linkrow" onClick={() => setSheet('bin')}>🗑️ Bin ({data.binned.length}) <span>›</span></button>
          <p class="small muted" style="margin:8px 0 0">
            {UNITS[unit].name} started on {prettyDate(data.settings.startDate)} with {rupees(toPaise(data.settings.openingBalance))} cash.
          </p>
        </div>
      )}

      {access.master && data.settings && <ChecksCard ctx={ctx} />}

      <div class="card">
        <h2>Put it on the iPhone</h2>
        <p class="small muted" style="margin:0">
          Open <b>{APP_URL.replace('https://', '')}</b> in Safari, tap the Share button, then <b>Add to Home Screen</b>. It opens full screen like an app.
        </p>
      </div>

      {store.mode === 'firebase' && <button class="btn alt" onClick={() => store.signOut()}>Sign out</button>}
      {store.mode === 'local' && <p class="small muted">Trial mode: entries stay in this browser only.</p>}

      {sheet === 'history' && <HistorySheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'bin' && <BinSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'categories' && <CategoriesSheet ctx={ctx} onClose={() => setSheet('')} />}
    </div>
  );
}
