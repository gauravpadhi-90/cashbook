import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { store } from '../store/index.js';
import {
  UNITS, OTHER_UNIT, rupees, toPaise, fromPaise, validateEntry, amountInWords, lowestBalance,
} from '../lib/ledger.js';
import { categoryLists, activeNames, withCategory } from '../lib/categories.js';
import { shortDate, stampIST } from '../lib/dates.js';
import { compressPhoto } from '../lib/photo.js';
import { Sheet, PhotoViewer, run, errorText } from './ui.jsx';

export function EntryForm({ ctx, entry, date, onClose, inline }) {
  const { unit, data, today, toast, name } = ctx;
  const { entries, settings } = data;
  const editing = !!entry;
  const other = OTHER_UNIT[unit];
  // A transfer is written in both books, so it needs the right in both.
  const both = (right) => ctx.can(right) && (!(entry && entry.transferId) || ctx.can(right, 'cash_' + entry.twinUnit));
  const readOnly = editing && !both('edit');
  const canBin = editing && both('delete');
  const canTransfer = ctx.can('add', 'cash_' + other);
  const [kind, setKind] = useState(editing ? (entry.transferId ? 'transfer' : entry.type) : 'out');
  const [direction, setDirection] = useState('to');
  const [amount, setAmount] = useState(editing ? String(entry.amount) : '');
  const [category, setCategory] = useState(editing ? entry.category : '');
  const [note, setNote] = useState(editing ? entry.note || '' : '');
  const [when, setWhen] = useState(editing ? entry.date : date);
  const [photo, setPhoto] = useState({ data: null, changed: false, loading: !!(editing && entry.photo) });
  const [viewer, setViewer] = useState(false);
  const [sure, setSure] = useState(false);
  const [otherStart, setOtherStart] = useState(undefined); // undefined: not read yet; null: not set up; '': unknown
  const [adding, setAdding] = useState(false);
  const [newCat, setNewCat] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    if (!(editing && entry.photo)) return undefined;
    let alive = true;
    store
      .getPhoto(unit, entry.id)
      .then((d) => alive && setPhoto({ data: d, changed: false, loading: false }))
      .catch(() => alive && setPhoto({ data: null, changed: false, loading: false }));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (kind !== 'transfer' || otherStart !== undefined) return;
    store
      .readSettings(other)
      .then((s) => setOtherStart(s ? s.startDate : null))
      .catch(() => setOtherStart(''));
  }, [kind]);

  const type = kind === 'transfer' ? (editing ? entry.type : direction === 'to' ? 'out' : 'in') : kind;
  const paise = toPaise(amount);
  const catType = kind === 'in' ? 'in' : 'out';
  const lists = useMemo(() => categoryLists(data.categories, entries), [data.categories, entries]);
  const options = activeNames(lists, catType);
  // An old entry may have a category that is now switched off: keep it selectable for that entry.
  const offCurrent = category && !options.includes(category) ? category : '';

  // Switching between cash in and cash out: the category must come from the right list.
  useEffect(() => {
    if (category && !lists[catType].some((c) => c.name === category)) setCategory('');
    setAdding(false);
  }, [catType]);

  function pickCategory(v) {
    if (v === '__new') {
      setAdding(true);
      setNewCat('');
    } else {
      setAdding(false);
      setCategory(v);
    }
  }

  function addCategory() {
    if (!newCat.trim()) return;
    const res = withCategory(lists, catType, newCat);
    if (res.change) run(store.saveCategories(unit, res.lists, name, res.change), toast);
    setCategory(res.name);
    setAdding(false);
  }

  // Typo guard: would this entry make the cash in the book go below zero?
  const low = useMemo(() => {
    if (!(paise > 0) || !when || when > today) return null;
    const draft = { date: when, type, amount: fromPaise(paise) };
    const list = editing ? entries.map((e) => (e.id === entry.id ? { ...e, ...draft } : e)) : entries.concat({ id: '__new', ...draft });
    const from = editing && entry.date < when ? entry.date : when;
    return lowestBalance(list, settings, from, today);
  }, [entries, settings, when, type, paise, today]);

  function reset() {
    setAmount('');
    setNote('');
    setPhoto({ data: null, changed: false, loading: false });
    toast('Saved. Add the next one.');
  }

  function save(another) {
    const amt = fromPaise(paise);
    if (kind === 'transfer') {
      const problem = validateEntry({ type, amount: amt, date: when, category: 'Transfer' }, { startDate: settings.startDate, today });
      if (problem) return toast(problem);
      if (!editing && otherStart === null) return toast('Set up ' + UNITS[other].name + ' first.');
      if (otherStart && when < otherStart) return toast('The date is before ' + UNITS[other].name + "'s cashbook started.");
      const p = editing
        ? store.updateTransfer(unit, entry, { amount: amt, date: when, note: note.trim() }, name, photo.changed ? photo.data : undefined)
        : store.addTransfer(unit, { direction, date: when, amount: amt, note: note.trim() }, name, photo.data || null);
      run(p, toast);
    } else {
      const draft = { type: kind, amount: amt, category: category.trim(), note: note.trim(), date: when };
      const problem = validateEntry(draft, { startDate: settings.startDate, today });
      if (problem) return toast(problem);
      const p = editing
        ? store.updateEntry(unit, entry, draft, name, photo.changed ? photo.data : undefined)
        : store.addEntry(unit, draft, name, photo.data || null);
      run(p, toast);
    }
    if (another) reset();
    else onClose();
  }

  function bin() {
    if (!sure) return setSure(true);
    run(store.binEntry(unit, entry, name), toast, 'Moved to the bin. Restore it from More › Bin.');
    onClose();
  }

  async function pickPhoto(ev) {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    setPhoto((p) => ({ ...p, loading: true }));
    try {
      const d = await compressPhoto(file);
      setPhoto({ data: d, changed: true, loading: false });
    } catch (e) {
      setPhoto((p) => ({ ...p, loading: false }));
      toast(errorText(e));
    }
  }

  return (
    <Sheet
      title={readOnly ? 'Entry' : editing ? 'Edit entry' : 'New entry'}
      onClose={inline && !editing ? null : onClose}
      inline={inline}
      onKeyDown={(e) => {
        // On the web app's wide screen, Enter in a box saves (a new entry stays open for the next one).
        if (e.key === 'Enter' && !readOnly && !photo.loading && e.target.tagName === 'INPUT' && e.target.type !== 'file') {
          e.preventDefault();
          save(!editing);
        }
      }}
    >
      {!editing && (
        <div class="seg">
          <button class={kind === 'in' ? 'on in' : ''} onClick={() => setKind('in')}>Cash in</button>
          <button class={kind === 'out' ? 'on out' : ''} onClick={() => setKind('out')}>Cash out</button>
          {canTransfer && <button class={kind === 'transfer' ? 'on tr' : ''} onClick={() => setKind('transfer')}>Transfer</button>}
        </div>
      )}
      {readOnly && <p class="small muted" style="margin-top:-6px">This login can see entries but not change them.</p>}
      <fieldset class="plainset" disabled={readOnly}>
      {editing && kind !== 'transfer' && (
        <div class="seg">
          <button class={kind === 'in' ? 'on in' : ''} onClick={() => setKind('in')}>Cash in</button>
          <button class={kind === 'out' ? 'on out' : ''} onClick={() => setKind('out')}>Cash out</button>
        </div>
      )}
      {kind === 'transfer' && !editing && (
        <div class="seg">
          <button class={direction === 'to' ? 'on tr' : ''} onClick={() => setDirection('to')}>To {UNITS[other].short}</button>
          <button class={direction === 'from' ? 'on tr' : ''} onClick={() => setDirection('from')}>From {UNITS[other].short}</button>
        </div>
      )}
      {kind === 'transfer' && (
        <p class="small muted" style="margin-top:-4px">
          {editing ? '⇄ ' + entry.category + '. ' : ''}A transfer shows in both books; changes and deletes apply to both.
          {otherStart === null && !editing ? ' ' + UNITS[other].name + ' is not set up yet.' : ''}
        </p>
      )}

      <label class="f">Amount (₹)
        <input type="number" inputMode="decimal" step="0.01" min="0" value={amount} onInput={(e) => setAmount(e.target.value)} autofocus={!editing} />
      </label>
      {paise > 0 && <div class="words">{amountInWords(paise)}</div>}
      {low && low.balance < 0 && (
        <div class="warn">
          ⚠️ The cash in the book would go below zero on {shortDate(low.date)} ({rupees(low.balance)}). Check the amount, or add the missing cash in.
        </div>
      )}

      {kind !== 'transfer' && (
        <label class="f">Category
          <select value={adding ? '__new' : category} onChange={(e) => pickCategory(e.target.value)}>
            <option value="" disabled>Choose a category</option>
            {options.map((c) => <option key={c} value={c}>{c}</option>)}
            {offCurrent && <option value={offCurrent}>{offCurrent} (switched off)</option>}
            {ctx.can('edit') && <option value="__new">+ New category…</option>}
          </select>
        </label>
      )}
      {kind !== 'transfer' && adding && (
        <div class="row" style="gap:8px;margin:-4px 0 12px">
          <input class="grow plain" placeholder={'New ' + (catType === 'in' ? 'cash in' : 'cash out') + ' category'} value={newCat} onInput={(e) => setNewCat(e.target.value)} maxLength={40} autofocus />
          <button class="btn small" disabled={!newCat.trim()} onClick={addCategory}>Add</button>
          <button class="btn small alt" onClick={() => setAdding(false)}>Cancel</button>
        </div>
      )}
      <label class="f">Note (optional)
        <input value={note} onInput={(e) => setNote(e.target.value)} />
      </label>
      <label class="f">Date
        <input type="date" value={when} min={settings.startDate} max={today} onInput={(e) => setWhen(e.target.value)} />
      </label>

      </fieldset>
      <div class="photo-row">
        {photo.loading ? (
          <span class="small muted">Loading photo…</span>
        ) : photo.data ? (
          <>
            <img class="thumb" src={photo.data} alt="Bill" onClick={() => setViewer(true)} />
            {!readOnly && <button class="btn small alt" onClick={() => setPhoto({ data: null, changed: true, loading: false })}>Remove photo</button>}
          </>
        ) : readOnly ? null : (
          <button class="btn small alt" onClick={() => fileRef.current && fileRef.current.click()}>📷 Add bill photo</button>
        )}
        <input ref={fileRef} type="file" accept="image/*" style="display:none" onChange={pickPhoto} />
      </div>

      {editing && (
        <p class="small muted">
          Added {stampIST(entry.addedAt || entry.createdAt)}{entry.by ? ' by ' + entry.by : ''}
          {entry.editedAt ? ' · edited ' + stampIST(entry.editedAt) + (entry.editedBy ? ' by ' + entry.editedBy : '') : ''}
        </p>
      )}

      {!readOnly && <button class="btn" disabled={photo.loading} onClick={() => save(false)}>{editing ? 'Save changes' : 'Save'}</button>}
      {!editing && <button class="btn alt" style="margin-top:8px" disabled={photo.loading} onClick={() => save(true)}>Save and add another</button>}
      {canBin && (
        <button class="btn danger" style="margin-top:8px" onClick={bin}>
          {sure ? 'Tap again to move it to the bin' : entry.transferId ? 'Delete (both books)' : 'Delete'}
        </button>
      )}
      {viewer && photo.data && <PhotoViewer src={photo.data} onClose={() => setViewer(false)} />}
    </Sheet>
  );
}
