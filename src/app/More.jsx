import { useEffect, useMemo, useState } from 'preact/hooks';
import { store } from '../store/index.js';
import { UNITS, toPaise, fromPaise, rupees } from '../lib/ledger.js';
import { prettyDate, stampIST, shortDate } from '../lib/dates.js';
import { describeLog } from '../lib/history.js';
import { categoryLists, withCategory, setActive } from '../lib/categories.js';
import { APP_URL } from '../config.js';
import { Sheet, NamePicker, run } from './ui.jsx';
import { OwnLoginCard } from './OwnLogin.jsx';

function SettingsForm({ ctx, initial, submitText, first }) {
  const { unit, today, toast, name } = ctx;
  const [opening, setOpening] = useState(initial ? String(initial.openingBalance) : '');
  const [start, setStart] = useState(initial ? initial.startDate : today);

  function save(e) {
    e.preventDefault();
    const amount = Number(opening === '' ? 0 : opening);
    if (!isFinite(amount) || amount < 0) return toast('Enter the opening cash as a number.');
    if (!start || start > today) return toast('Choose a start date that is not in the future.');
    run(store.saveSettings(unit, { openingBalance: fromPaise(toPaise(amount)), startDate: start }, name), toast, first ? '' : 'Saved.');
  }

  return (
    <form class="card" onSubmit={save}>
      <label class="f">Cash in hand at the start of that day (₹)
        <input type="number" inputMode="decimal" step="0.01" min="0" value={opening} onInput={(e) => setOpening(e.target.value)} placeholder="0" />
      </label>
      <label class="f">Cashbook starts on
        <input type="date" value={start} max={today} onInput={(e) => setStart(e.target.value)} />
      </label>
      {!first && <p class="small muted">Changing these changes every closing balance. Daily counts already saved stay as they were.</p>}
      <button class="btn">{submitText}</button>
    </form>
  );
}

export function Setup({ ctx }) {
  return (
    <div class="page">
      <h2>Set up {UNITS[ctx.unit].name}</h2>
      <p class="muted">Enter the cash you hold now and the date the book starts. You can change it later in More.</p>
      <SettingsForm ctx={ctx} initial={null} submitText="Start this cashbook" first />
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
              onClick={() => save(setActive(lists, type, c.name, !c.active))}
            >
              <i />
            </button>
          </div>
        ))}
      </div>
      <div class="row" style="gap:8px">
        <input class="grow plain" placeholder={'New ' + (type === 'in' ? 'cash in' : 'cash out') + ' category'} value={text} onInput={(e) => setText(e.target.value)} maxLength={40} />
        <button class="btn small" disabled={!text.trim()} onClick={add}>Add</button>
      </div>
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
            <button class="btn small alt" onClick={() => run(store.restoreEntry(unit, e, name), toast, 'Restored.')}>Restore</button>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

export function More({ ctx }) {
  const { unit, data, name, setName } = ctx;
  const [sheet, setSheet] = useState('');
  const [changing, setChanging] = useState(false);

  return (
    <div class="page">
      <div class="card">
        <h2>This phone</h2>
        <p class="muted" style="margin-top:-4px">Entries from this phone are marked <b>{name}</b>.</p>
        {changing ? (
          <NamePicker current={name} onPick={(n) => { setName(n); setChanging(false); }} />
        ) : (
          <button class="btn small alt" onClick={() => setChanging(true)}>Change name</button>
        )}
      </div>

      <div class="card">
        <button class="linkrow" onClick={() => setSheet('categories')}>🏷️ Categories <span>›</span></button>
        <button class="linkrow" onClick={() => setSheet('history')}>🕘 Change history <span>›</span></button>
        <button class="linkrow" onClick={() => setSheet('bin')}>🗑️ Bin ({data.binned.length}) <span>›</span></button>
      </div>

      <OwnLoginCard ctx={ctx} />

      <h2>{UNITS[unit].name} settings</h2>
      <SettingsForm ctx={ctx} initial={data.settings} submitText="Save settings" />
      <p class="small muted" style="margin-top:-4px">Started on {prettyDate(data.settings.startDate)}.</p>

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
