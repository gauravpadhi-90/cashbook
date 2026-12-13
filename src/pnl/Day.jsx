import { useState } from 'preact/hooks';
import { pnl } from './store.js';
import { pnlDay } from '../lib/pnl.js';
import { addDays, shortDate, dayShort, isDate } from '../lib/dates.js';
import { Menu, MenuItem, Sheet, errorText } from '../app/ui.jsx';
import { rs, plWord } from './fmt.js';
import { LoanSwitch, viewWords } from './LoanSwitch.jsx';

// One day's profit or loss: the result first, then what may make it wrong, then the earning and
// every cost under its heading (tap a heading to see what's in it).
export function DayView({ ctx }) {
  const { input, today, start, date, setDate, pd, goTab } = ctx;
  const [openId, setOpenId] = useState('');
  const [open, setOpen] = useState({});
  const [sheet, setSheet] = useState(null);
  const toggle = (k) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const d = date >= start && date <= today ? pnlDay(input, date) : null;
  // Today isn't over: say so, so a loss in the morning isn't read as the day's result.
  const notes = d ? (date === today ? [{ level: 'info', text: 'Today isn’t over yet: the costs are for the whole day, the meters only as far as they’re typed in.' }] : []).concat(d.warnings) : [];
  const listNote = !pd.settings.listStart && !pd.expenses.length
    ? 'Start your expense list in Setup: rent, fixed salaries, EMIs and the rest.'
    : pd.settings.listStart && pd.settings.listStart !== 'empty' && !pd.settings.listChecked
      ? 'Check your expense list in Setup: it was started from your old Excel.'
      : '';

  return (
    <div class="page">
      {/* The back button and the day row stay together on top, so nothing covers the button. */}
      <div class="daybar">
      <button class="btn small backmonth" onClick={() => goTab('month')}>‹ Back to P&L by month</button>
      <div class="menubar">
        <button class="menu-btn" disabled={date <= start} onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">‹</button>
        <label class="menu-date datepick">
          {date === today ? 'Today · ' : ''}
          {dayShort(date)} ▾
          <input type="date" value={date} min={start} max={today} onChange={(e) => isDate(e.target.value) && setDate(e.target.value)} aria-label="Choose a day" />
        </label>
        <button class="menu-btn" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} aria-label="Next day">›</button>
        <Menu id="more" openId={openId} setOpenId={setOpenId} icon="⋯" align="right" ariaLabel="More">
          <MenuItem onSelect={() => setDate(today)}>📅 Go to today</MenuItem>
          {ctx.can('pnl', 'add') && <MenuItem onSelect={() => setSheet({ type: 'bank' })}>🏦 Add a payment made by bank</MenuItem>}
        </Menu>
      </div>
      </div>

      <LoanSwitch ctx={ctx} />

      {!d && (
        <div class="card">
          <p style="margin:0">The P&L starts on <b>{shortDate(start)}</b>. Earlier days aren't counted.</p>
          <button class="linkbtn" onClick={() => goTab('setup')}>Change the start date in Setup ›</button>
        </div>
      )}

      {d && (
        <>
          <div class={'card plcard ' + (d.result < 0 ? 'loss' : 'profit')}>
            <div class="plk">{plWord(d.result)} {date === today ? 'today so far' : 'on ' + shortDate(date)}</div>
            <div class="plbig">{rs(d.result)}</div>
            <div class="plsub">
              Earning <b>{rs(d.earning)}</b> · Costs <b>{rs(d.cost)}</b>
            </div>
            <div class="small muted">
              {d.meters ? d.meters + ' m woven' : 'Nothing woven'}
              {pd.loans.length ? ' · ' + viewWords(ctx.loanView) : ''}
            </div>
          </div>

          {listNote && (
            <button class="tip tipbtn" onClick={() => goTab('setup')}>
              <span>{listNote}</span>
              <b>›</b>
            </button>
          )}

          {notes.length > 0 && (
            <div class="card warns">
              {notes.map((w, i) => (
                <div key={i} class={'wline ' + w.level}>
                  <span aria-hidden="true">{w.level === 'warn' ? '⚠️' : 'ℹ️'}</span>
                  <span>{w.text}</span>
                </div>
              ))}
            </div>
          )}

          <div class="card">
            <button class="hrow" onClick={() => toggle('earn')} aria-expanded={!!open.earn}>
              <b class="grow">Earning</b>
              <b class="in">{rs(d.earning)}</b>
              <i class="caret">{open.earn ? '▴' : '▾'}</i>
            </button>
            {open.earn && (
              <div class="items">
                {!d.earnLines.length && <div class="small muted">Nothing woven.</div>}
                {d.earnLines.map((l) => (
                  <div class="pline" key={l.machineId}>
                    <span class="grow">
                      {l.name}
                      {l.design ? ' · ' + l.design : ''}
                      <small>{l.meters} m × {l.price === null ? 'no price' : '₹' + l.price}</small>
                    </span>
                    <b>{l.price === null ? '—' : rs(l.amount)}</b>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div class="card">
            <div class="hrow static">
              <b class="grow">Costs</b>
              <b class="out">{rs(d.cost)}</b>
            </div>
            {d.groups.map((g) => (
              <div key={g.key} class="grp">
                <button class="hrow" onClick={() => toggle(g.key)} aria-expanded={!!open[g.key]}>
                  <span class="grow">{g.label}</span>
                  <span class="amt">{rs(g.total)}</span>
                  <i class="caret">{open[g.key] ? '▴' : '▾'}</i>
                </button>
                {open[g.key] && (
                  <div class="items">
                    {g.items.map((it, i) => (
                      <div class="pline" key={i}>
                        <span class="grow">
                          {it.name}
                          {it.note && <small>{it.note}</small>}
                        </span>
                        <b>{rs(it.amount)}</b>
                        {g.key === 'bank' && it.id && !String(it.id).startsWith('pb-') && ctx.can('pnl', 'delete') && (
                          <button class="x mini" aria-label={'Remove ' + it.name} onClick={() => setSheet({ type: 'unbank', id: it.id })}>×</button>
                        )}
                      </div>
                    ))}
                    {g.key === 'bank' && ctx.can('pnl', 'add') && (
                      <button class="linkbtn" onClick={() => setSheet({ type: 'bank' })}>＋ Add a payment made by bank</button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          <p class="small muted hint">Tap a heading to see what's in it. Bank payments come from the passbook (Cashbook › Bank) by their category; switch categories on or off in Setup › Bank categories.</p>
        </>
      )}

      {sheet && sheet.type === 'bank' && <BankForm ctx={ctx} date={date <= today ? date : today} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'unbank' && <RemoveBank ctx={ctx} id={sheet.id} onClose={() => setSheet(null)} />}
    </div>
  );
}

function BankForm({ ctx, date, onClose }) {
  const { toast, name, today, start } = ctx;
  const [day, setDay] = useState(date);
  const [what, setWhat] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!what.trim()) return toast('Write what it was for.');
    if (!(Number(amount) > 0)) return toast('Enter the amount.');
    if (!isDate(day) || day > today) return toast('Choose a date up to today.');
    setBusy(true);
    try {
      await pnl.addBank({ date: day, name: what.trim(), amount: Number(amount), note: note.trim() }, name);
      toast('Added.');
      onClose();
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }
  return (
    <Sheet title="Payment made by bank" onClose={onClose}>
      <p class="small muted" style="margin-top:0">A cost of the jacquard unit paid by bank or UPI, so it isn't in the Cashbook. It counts on its date.</p>
      <label class="f">What for
        <input value={what} placeholder="Loom repair" onInput={(e) => setWhat(e.target.value)} maxLength={60} />
      </label>
      <label class="f">Amount ₹
        <input type="number" inputMode="decimal" value={amount} onInput={(e) => setAmount(e.target.value)} />
      </label>
      <label class="f">Date
        <input type="date" value={day} min={start} max={today} onInput={(e) => setDay(e.target.value)} />
      </label>
      <label class="f">Note (optional)
        <input value={note} placeholder="UPI to Patel Engineering" onInput={(e) => setNote(e.target.value)} maxLength={80} />
      </label>
      <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Add'}</button>
    </Sheet>
  );
}

function RemoveBank({ ctx, id, onClose }) {
  const { pd, toast, name } = ctx;
  const b = pd.bank.find((x) => x.id === id);
  if (!b) return null;
  return (
    <Sheet title="Remove this payment?" onClose={onClose}>
      <p style="margin-top:0">
        {b.name} · {rs(Math.round(Number(b.amount) * 100))} on {shortDate(b.date)}
      </p>
      <button
        class="btn danger"
        onClick={() => {
          pnl
            .removeBank(b, name)
            .then(() => toast('Removed.'))
            .catch((e) => toast(errorText(e)));
          onClose();
        }}
      >
        Remove
      </button>
    </Sheet>
  );
}
