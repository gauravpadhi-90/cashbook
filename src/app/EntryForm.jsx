import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { store } from '../store/index.js';
import {
  UNITS, OTHER_UNIT, rupees, toPaise, fromPaise, validateEntry, amountInWords, lowestBalance, isCounted, SUP_GIVE, isSupGive,
} from '../lib/ledger.js';
import { categoryLists, activeNames, withCategory } from '../lib/categories.js';
import { addDays, dayShort, monthLabel, shortDate, stampIST, timeIST } from '../lib/dates.js';
import {
  salaryKind, madeBySalary, topCategories, recentTwin, isLocked, monthOf, billLimit, wantsBillPhoto, wantsNote,
} from '../lib/cashchecks.js';
import { compressPhoto } from '../lib/photo.js';
import { cashFor, waitingFor, cashNeedsBill, BILLS_FROM } from '../lib/bills.js';
import { Sheet, PhotoViewer, run, errorText } from './ui.jsx';
import { BillBox, BillPick } from './Bills.jsx';
import { billStore, saveBill } from './billFiles.js';
import { salaryStore, openPay } from './salaryLink.js';

const MADE_BY = {
  pay: 'a salary paid in the Salary app (Pay)',
  upad: 'an advance given in the Salary app (Advance)',
  pasrami: 'a beam pasrami payment in the Salary app',
};

// preset: { category } for a new entry (the supervisor cash book's Give cash).
export function EntryForm({ ctx, entry, date, onClose, inline, preset }) {
  const { unit, data, today, toast, name } = ctx;
  const { entries, settings, days } = data;
  const locks = data.locks || {};
  const master = !!(ctx.access && ctx.access.master);
  const editing = !!entry;
  const other = OTHER_UNIT[unit];
  const short = UNITS[unit].short;
  // A transfer is written in both books, so it needs the right in both.
  const both = (right) => ctx.can(right) && (!(entry && entry.transferId) || ctx.can(right, 'cash_' + entry.twinUnit));
  // Made by the Salary app (a pay, an upad): changed there only, so the two never differ.
  const madeBy = madeBySalary(entry);
  // A month the owner checked and locked: only the owner changes it.
  const lockedOld = editing && !master && isLocked(locks, entry.date);
  const readOnly = editing && (!both('edit') || !!madeBy || lockedOld);
  const canBin = editing && both('delete') && !madeBy && !lockedOld;
  const canTransfer = ctx.can('add', 'cash_' + other);
  const [kind, setKind] = useState(editing ? (entry.transferId ? 'transfer' : entry.type) : 'out');
  // Cash handed to the supervisor: a cash out inside this book, to his cash book (not an expense).
  const [sup, setSup] = useState(editing ? isSupGive(entry) : !!(preset && preset.sup));
  const [direction, setDirection] = useState('to');
  const [amount, setAmount] = useState(editing ? String(entry.amount) : '');
  const [category, setCategory] = useState(editing ? entry.category : preset && preset.sup ? SUP_GIVE : '');
  const [note, setNote] = useState(editing ? entry.note || '' : '');
  const [when, setWhen] = useState(editing ? entry.date : date);
  const [photo, setPhoto] = useState({ data: null, changed: false, loading: !!(editing && entry.photo) });
  // The bill picked for a new cash out (a photo or PDF, kept in Google Drive), a waiting bill it pays,
  // and the words for "No bill".
  const [picked, setPicked] = useState(null);
  const [joined, setJoined] = useState('');
  const [why, setWhy] = useState('');
  const [viewer, setViewer] = useState(false);
  const [sure, setSure] = useState(false);
  const [otherStart, setOtherStart] = useState(undefined); // undefined: not read yet; null: not set up; '': unknown
  const [adding, setAdding] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [moreCats, setMoreCats] = useState(false);
  const [picking, setPicking] = useState(false);
  const [reason, setReason] = useState('');
  const [workerId, setWorkerId] = useState('');
  const [workers, setWorkers] = useState(null); // null: not read
  // A question to answer before saving ({ key, text, another }), and the ones already answered.
  const [ask, setAsk] = useState(null);
  const [okd, setOkd] = useState([]);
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

  const pickKind = (k) => {
    if (k === 'sup') {
      setKind('out');
      setSup(true);
      setCategory(SUP_GIVE);
      return;
    }
    if (sup && category === SUP_GIVE) setCategory('');
    setSup(false);
    setKind(k);
  };
  const type = kind === 'transfer' ? (editing ? entry.type : direction === 'to' ? 'out' : 'in') : kind;
  const paise = toPaise(amount);
  const catType = kind === 'in' ? 'in' : 'out';
  const lists = useMemo(() => categoryLists(data.categories, entries), [data.categories, entries]);
  const options = activeNames(lists, catType);
  // An old entry may have a category that is now switched off: keep it selectable for that entry.
  const offCurrent = category && !options.includes(category) ? category : '';
  // The most used categories as big buttons; the rest under More….
  const top = useMemo(() => topCategories(entries, catType, options, today), [entries, catType, options.join('|'), today]);
  const showSelect = moreCats || adding || (!!category && !top.includes(category));

  // Salary and upad belong in the Salary app (jacquard): upad given from here goes there, pay is
  // made there (its Pay tab puts the cash entry here by itself).
  const salKind = editing || kind === 'transfer' ? '' : salaryKind(unit, kind, category);
  const mayUpad = salKind === 'upad' && !!(ctx.access && ctx.access.can('sal_pay', 'add'));
  const mayPay = !!(ctx.access && ctx.access.can('sal_pay', 'see'));

  useEffect(() => {
    if (!mayUpad || workers) return undefined;
    let alive = true;
    let un = null;
    salaryStore().then((s) => {
      if (!alive) return;
      un = s.watchCol(['workers'], (st) => {
        if (!alive) return;
        const list = (st.items || []).filter((w) => w.active !== false && w.name);
        setWorkers(list.sort((a, b) => a.name.localeCompare(b.name)));
      });
    });
    return () => {
      alive = false;
      if (un) un();
    };
  }, [mayUpad]);

  // Switching between cash in and cash out: the category must come from the right list.
  useEffect(() => {
    if (category && !lists[catType].some((c) => c.name === category)) setCategory('');
    setAdding(false);
  }, [catType]);

  // A changed box takes back an answered question: it is asked again if it still applies.
  useEffect(() => {
    setAsk(null);
    setOkd([]);
  }, [kind, direction, amount, category, note, when, photo.data, picked, joined, workerId, reason]);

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

  const yesterday = addDays(today, -1);
  const lockWord = (d) => '🔒 ' + monthLabel(monthOf(d)) + ' is locked: only the owner can add or change its entries.';
  const lockedNew = !master && isLocked(locks, when);
  // Changing a day whose cash was already counted needs a reason (kept in the history).
  const countedEdit = editing && (isCounted(days, entry.date) || isCounted(days, when));
  const dirty = editing && (
    toPaise(entry.amount) !== paise || (entry.category || '') !== category || (entry.note || '') !== note
    || entry.date !== when || (!entry.transferId && entry.type !== kind) || photo.changed
  );
  const transferCategory = type === 'out' ? 'Transfer to ' + UNITS[other].name : 'Transfer from ' + UNITS[other].name;

  // Bills as files are for cash outs that can have one, from January 2027, once Firebase has their
  // rules; until then (and for cash in and transfers) the small photo is kept with the entry as before.
  const billable = !!(ctx.bills && ctx.bills.ok) && kind === 'out' && !sup && when >= BILLS_FROM && cashNeedsBill({ type: 'out', category: category || 'x' });
  const later = useMemo(() => (billable && !editing && !picked ? waitingFor(ctx.bills.books, { amount: paise, date: when }) : []), [billable, editing, picked, ctx.bills, paise, when]);
  const joinBill = later.find((b) => b.id === joined) || null;

  function reset() {
    setPicked(null);
    setJoined('');
    setWhy('');
    setAmount('');
    setNote('');
    setWorkerId('');
    setPhoto({ data: null, changed: false, loading: false });
    setAsk(null);
    setOkd([]);
    toast('Saved. Add the next one.');
  }

  // The questions this entry raises, in order: [key, text]. Each is asked once; "Yes, save" goes on.
  function questions(amt) {
    const qs = [];
    if (editing) return qs;
    if (salKind === 'pay') qs.push(['pay', 'Saved only here, the Salary app will still show him unpaid. Pay salary in Salary › Pay: it works out his pay, takes out his advance and puts the cash entry here by itself. Save it here anyway?']);
    if (salKind === 'upad' && !mayUpad) qs.push(['upad', "This login can't give advance in the Salary app, so this won't be taken out of his pay. Ask the owner to give it in Salary › Advance. Save it here anyway?"]);
    if (isCounted(days, when)) qs.push(['counted', dayShort(when) + "'s cash was already counted. This entry will make the count stop matching. Save anyway?"]);
    const twin = recentTwin(entries, { date: when, type, amount: amt, category: kind === 'transfer' ? transferCategory : category.trim(), transfer: kind === 'transfer' }, Date.now());
    if (twin) qs.push(['twin', 'Already saved at ' + timeIST(twin.createdAt) + (twin.by ? ' by ' + twin.by : '') + ': ' + rupees(toPaise(twin.amount)) + ' · ' + (twin.category || '') + '. Save it again?']);
    if (wantsBillPhoto({ type, category: category.trim(), amount: amt, transfer: kind === 'transfer', hasPhoto: !!photo.data || (billable && !!(picked || joinBill)), limit: billLimit(data.checks) })) {
      qs.push(['photo', billable ? 'No bill for ' + rupees(toPaise(amt)) + '. Add it with 📷, or save it as "No bill" with a few words on what it was for.' : 'No bill photo for ' + rupees(toPaise(amt)) + '. Add one with 📷 below, or save without it?']);
    }
    return qs;
  }

  function save(another) {
    const amt = fromPaise(paise);
    if (editing && !dirty) return onClose();
    const draft = kind === 'transfer'
      ? { type, amount: amt, date: when, category: 'Transfer' }
      : { type: kind, amount: amt, category: category.trim(), note: note.trim(), date: when };
    const problem = validateEntry(draft, { startDate: settings.startDate, today });
    if (problem) return toast(problem);
    if (lockedNew) return toast(lockWord(when));
    if (kind === 'transfer') {
      if (!editing && otherStart === null) return toast('Set up ' + UNITS[other].name + ' first.');
      if (otherStart && when < otherStart) return toast('The date is before ' + UNITS[other].name + "'s cashbook started.");
    } else if (!editing && wantsNote(category, note)) {
      return toast('Write in the note what this ' + category.trim() + ' was for.');
    }
    if (countedEdit && !reason.trim()) return toast('Write why this counted day is changed.');
    const worker = mayUpad && workers ? workers.find((w) => w.id === workerId) : null;
    if (mayUpad && !worker) return toast('Choose the worker who took the advance.');

    // Questions: the first not answered yet is shown; "Yes, save" answers it and goes on.
    const answered = new Set(okd);
    if (ask && ask.key === 'photo' && billable && !why.trim()) return toast('Write what it was for.');
    if (ask) answered.add(ask.key);
    const next = questions(amt).find(([k]) => !answered.has(k));
    if (next) {
      setOkd([...answered]);
      if (next[0] === 'photo') setWhy(note.trim() || category.trim());
      setAsk({ key: next[0], text: next[1], another });
      return undefined;
    }

    const newId = store.newId();
    let p;
    let okText;
    if (mayUpad) {
      p = salaryStore().then((s) => s.addAdvance({ worker, date: when, amount: amt, note: note.trim(), mode: 'cash', category: category.trim() }, name));
      okText = another ? '' : 'Saved as ' + worker.name + "'s advance in the Salary app too.";
    } else if (kind === 'transfer') {
      p = editing
        ? store.updateTransfer(unit, entry, { amount: amt, date: when, note: note.trim() }, name, photo.changed ? photo.data : undefined, reason.trim())
        : store.addTransfer(unit, { direction, date: when, amount: amt, note: note.trim() }, name, photo.data || null);
    } else {
      p = editing
        ? store.updateEntry(unit, entry, draft, name, photo.changed ? photo.data : undefined, reason.trim())
        : store.addEntry(unit, draft, name, photo.data || null, newId);
      if (!editing && billable) {
        const who = { by: name, email: ctx.access.email, what: draft.category + ' · ' + rupees(paise) + ' · ' + shortDate(when) };
        const key = cashFor(newId);
        if (picked) run(saveBill(ctx, { unit, bill: { for: key, date: when, amount: paise, what: draft.category }, picked }), toast);
        else if (joinBill) run(billStore.join(unit, joinBill, key, who), toast);
        else if (answered.has('photo')) run(billStore.addNone('books', unit, { key, why }, who), toast);
      }
    }
    run(p, toast, okText);
    if (another) reset();
    else onClose();
    return undefined;
  }

  function bin() {
    if (countedEdit && !reason.trim()) return toast('Write why this counted day is changed.');
    if (!sure) return setSure(true);
    run(store.binEntry(unit, entry, name, reason.trim()), toast, 'Moved to the bin. Restore it from More › Bin.');
    onClose();
    return undefined;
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

  const pickDay = (d) => {
    setPicking(false);
    setWhen(d);
  };
  const datePicked = picking || (when !== today && when !== yesterday);

  return (
    <Sheet
      title={(sup ? '👷 Cash to the supervisor' : readOnly ? 'Entry' : editing ? 'Edit entry' : 'New entry') + ' · ' + short}
      onClose={inline && !editing ? null : onClose}
      inline={inline}
      onKeyDown={(e) => {
        // On the web app's wide screen, Enter in a box saves (a new entry stays open for the next one).
        if (e.key === 'Enter' && !readOnly && !photo.loading && e.target.tagName === 'INPUT' && e.target.type !== 'file') {
          e.preventDefault();
          save(ask ? ask.another : !editing);
        }
      }}
    >
      {!editing && (
        <div class="seg">
          <button class={kind === 'in' ? 'on in' : ''} onClick={() => pickKind('in')}>Cash in</button>
          <button class={kind === 'out' && !sup ? 'on out' : ''} onClick={() => pickKind('out')}>Cash out</button>
          <button class={sup ? 'on tr' : ''} onClick={() => pickKind('sup')}>👷 Supervisor</button>
          {canTransfer && <button class={kind === 'transfer' ? 'on tr' : ''} onClick={() => pickKind('transfer')}>⇄ {UNITS[other].short}</button>}
        </div>
      )}
      {madeBy && <p class="small muted" style="margin-top:-6px">This is {MADE_BY[madeBy]}. Change or remove it there, so both stay the same.</p>}
      {!madeBy && lockedOld && <p class="small muted" style="margin-top:-6px">{lockWord(entry.date)}</p>}
      {!madeBy && !lockedOld && readOnly && <p class="small muted" style="margin-top:-6px">This login can see entries but not change them.</p>}
      <fieldset class="plainset" disabled={readOnly}>
      {editing && kind !== 'transfer' && (
        <div class="seg">
          <button class={kind === 'in' ? 'on in' : ''} onClick={() => pickKind('in')}>Cash in</button>
          <button class={kind === 'out' && !sup ? 'on out' : ''} onClick={() => pickKind('out')}>Cash out</button>
          <button class={sup ? 'on tr' : ''} onClick={() => pickKind('sup')}>👷 Supervisor</button>
        </div>
      )}
      {sup && (
        <p class="small" style="margin-top:-4px">💵 {short} cash in hand → 👷 the supervisor's cash book. It leaves your cash, but it is not an expense: only what he spends counts.</p>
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

      {kind !== 'transfer' && !sup && (
        <div class="f">
          <span>Category</span>
          {top.length > 0 && (
            <div class="catgrid">
              {top.map((c) => (
                <button key={c} type="button" class={'catbtn' + (category === c ? ' on' : '')} onClick={() => { setMoreCats(false); pickCategory(c); }}>{c}</button>
              ))}
              {!showSelect && <button type="button" class="catbtn more" onClick={() => setMoreCats(true)}>More…</button>}
            </div>
          )}
          {(showSelect || top.length === 0) && (
            <select value={adding ? '__new' : category} onChange={(e) => pickCategory(e.target.value)} aria-label="All categories">
              <option value="" disabled>{top.length ? 'Another category' : 'Choose a category'}</option>
              {options.map((c) => <option key={c} value={c}>{c}</option>)}
              {offCurrent && <option value={offCurrent}>{offCurrent} (switched off)</option>}
              {ctx.can('edit') && <option value="__new">+ New category…</option>}
            </select>
          )}
        </div>
      )}
      {kind !== 'transfer' && !sup && adding && (
        <div class="row" style="gap:8px;margin:-4px 0 12px">
          <input class="grow plain" placeholder={'New ' + (catType === 'in' ? 'cash in' : 'cash out') + ' category'} value={newCat} onInput={(e) => setNewCat(e.target.value)} maxLength={40} autofocus />
          <button class="btn small" disabled={!newCat.trim()} onClick={addCategory}>Add</button>
          <button class="btn small alt" onClick={() => setAdding(false)}>Cancel</button>
        </div>
      )}

      {salKind === 'upad' && mayUpad && (
        <div class="salbox">
          <label class="f">Worker who took the advance
            <select value={workerId} onChange={(e) => setWorkerId(e.target.value)}>
              <option value="" disabled>{workers ? 'Choose the worker' : 'Loading workers…'}</option>
              {(workers || []).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </label>
          <p class="small" style="margin:-6px 0 0">It is saved as his advance in the Salary app too, so it is taken out of his pay.</p>
        </div>
      )}
      {salKind === 'upad' && !mayUpad && (
        <div class="salbox">
          <p class="small" style="margin:0">Advance is given in Salary › Advance, so it is taken out of his pay. This login can't do that: ask the owner.</p>
        </div>
      )}
      {salKind === 'pay' && (
        <div class="salbox">
          <p class="small" style="margin:0 0 8px">Pay salary in Salary › Pay: it works out his pay, takes out his advance and puts the cash entry here by itself. Saved here, the Salary app still shows him unpaid.</p>
          {mayPay && <button type="button" class="btn small" onClick={openPay}>Open Pay</button>}
        </div>
      )}

      <label class="f">Note{kind !== 'transfer' && wantsNote(category, '') ? ' (what was it for?)' : ' (optional)'}
        <input value={note} onInput={(e) => setNote(e.target.value)} />
      </label>

      <div class="f">
        <span>Date</span>
        <div class="seg dates">
          <button type="button" class={!datePicked && when === today ? 'on' : ''} onClick={() => pickDay(today)}>Today</button>
          <button type="button" class={!datePicked && when === yesterday ? 'on' : ''} disabled={yesterday < settings.startDate} onClick={() => pickDay(yesterday)}>Yesterday</button>
          <button type="button" class={datePicked ? 'on' : ''} onClick={() => setPicking(true)}>Pick a date</button>
        </div>
        {datePicked && (
          <input type="date" value={when} min={settings.startDate} max={today} onInput={(e) => setWhen(e.target.value)} aria-label="Date" />
        )}
      </div>
      {!editing && when && when !== today && (
        <div class="dayline">This goes on <b>{dayShort(when)}</b>, not today.</div>
      )}
      {lockedNew && <div class="warn">{lockWord(when)}</div>}
      {master && isLocked(locks, when) && <p class="small muted" style="margin:-4px 0 10px">🔒 {monthLabel(monthOf(when))} is locked. You can still change it as the owner.</p>}
      </fieldset>
      {countedEdit && (!readOnly || canBin) && (
        <label class="f">Why change this day? Its cash was already counted.
          <input value={reason} onInput={(e) => setReason(e.target.value)} maxLength={200} placeholder="For example: typed ₹50 instead of ₹500" />
        </label>
      )}
      {!editing && billable && !photo.data && <BillPick picked={picked} setPicked={setPicked} toast={toast} />}
      {!editing && later.map((b) => (
        <label class="billjoin" key={b.id}>
          <input type="checkbox" checked={joined === b.id} onChange={(e) => setJoined(e.target.checked ? b.id : '')} />
          <span>This pays the waiting bill from {b.supplier || 'a supplier'}{b.date ? ' of ' + shortDate(b.date) : ''}</span>
        </label>
      ))}
      {editing && ctx.bills && ctx.bills.ok && entry.date >= BILLS_FROM && cashNeedsBill(entry) && (
        <BillBox ctx={ctx} x={{ key: cashFor(entry.id), where: 'books', date: entry.date, amount: toPaise(entry.amount), what: entry.category, note: entry.note, photo: !!entry.photo }} />
      )}
      {(!billable || photo.data || (editing && entry.photo)) && <div class="photo-row">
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
      </div>}

      {editing && (
        <p class="small muted">
          Added {stampIST(entry.addedAt || entry.createdAt)}{entry.by ? ' by ' + entry.by : ''}
          {entry.editedAt ? ' · edited ' + stampIST(entry.editedAt) + (entry.editedBy ? ' by ' + entry.editedBy : '') : ''}
        </p>
      )}

      {ask && !readOnly ? (
        <div class="askbox">
          <p>{ask.text}</p>
          {billable && ask.key === 'photo' && (
            <label class="f">What was it for?
              <input value={why} maxLength={200} onInput={(e) => setWhy(e.target.value)} />
            </label>
          )}
          <button class="btn" disabled={photo.loading || (billable && ask.key === 'photo' && !why.trim())} onClick={() => save(ask.another)}>{billable && ask.key === 'photo' ? 'Save as "No bill"' : 'Yes, save'}</button>
          <button class="btn alt" style="margin-top:8px" onClick={() => setAsk(null)}>Go back</button>
        </div>
      ) : (
        <>
          {!readOnly && <button class="btn" disabled={photo.loading || lockedNew} onClick={() => save(false)}>{editing ? 'Save changes' : 'Save in ' + short}</button>}
          {!editing && <button class="btn alt" style="margin-top:8px" disabled={photo.loading || lockedNew} onClick={() => save(true)}>Save and add another</button>}
        </>
      )}
      {canBin && !ask && (
        <button class="btn danger" style="margin-top:8px" onClick={bin}>
          {sure ? 'Tap again to move it to the bin' : entry.transferId ? 'Delete (both books)' : 'Delete'}
        </button>
      )}
      {viewer && photo.data && <PhotoViewer src={photo.data} onClose={() => setViewer(false)} />}
    </Sheet>
  );
}
