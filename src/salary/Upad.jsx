import { useState } from 'preact/hooks';
import { sal } from './store.js';
import { advanceBalance, sortByName } from '../lib/salary.js';
import { rupees, toPaise, amountInWords } from '../lib/ledger.js';
import { shortDate } from '../lib/dates.js';
import { run } from '../app/ui.jsx';

export function UpadView({ ctx }) {
  const { data, today, toast, name } = ctx;
  const workers = sortByName(data.workerList.filter((w) => w.active !== false));
  const [wid, setWid] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [mode, setMode] = useState('cash');
  const [armed, setArmed] = useState('');

  const paise = toPaise(amount);

  // Giving upad needs Add on Salary pay (and on the cashbook for cash upad); removing it Delete.
  const mayGive = ctx.can('sal_pay', 'add') && (mode !== 'cash' || ctx.can('cash_jacquard', 'add'));
  const mayRemove = (a) => ctx.can('sal_pay', 'delete') && (!a.cashEntryId || ctx.can('cash_jacquard', 'delete'));
  function give() {
    if (!mayGive) return toast(ctx.can('sal_pay', 'add') ? "Cash advance also goes in the cashbook, and this login can't add there. Choose Bank / UPI." : "This login can't add here.");
    const worker = data.workers[wid];
    if (!worker) return toast('Choose a worker.');
    if (!(paise > 0)) return toast('Enter the amount.');
    if (!date || date > today) return toast('Choose a date that is not in the future.');
    run(sal.addAdvance({ worker, date, amount: paise / 100, note: note.trim(), mode }, name), toast, 'Advance saved.');
    setAmount('');
    setNote('');
  }

  function remove(a) {
    const key = 'rm:' + a.id;
    if (armed !== key) return setArmed(key);
    setArmed('');
    run(sal.removeAdvance(a, name), toast, 'Advance removed.');
  }

  const balances = sortByName(data.workerList)
    .map((w) => ({ w, bal: advanceBalance(data.advances, data.pays, w.id) }))
    .filter((x) => x.bal !== 0);
  const recent = data.advances
    .filter((a) => !a.deleted)
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : (b.at || 0) - (a.at || 0)))
    .slice(0, 60);

  return (
    <div class="page upadpage dwide">
      {ctx.can('sal_pay', 'add') && (
      <div class="card">
        <h2>Give advance</h2>
        <label class="f">Worker
          <select value={wid} onChange={(e) => setWid(e.target.value)}>
            <option value="" disabled>Choose a worker</option>
            {workers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </label>
        <label class="f">Amount (₹)
          <input type="number" inputMode="decimal" min="0" step="1" value={amount} onInput={(e) => setAmount(e.target.value)} />
        </label>
        {paise > 0 && <div class="words">{amountInWords(paise)}</div>}
        <label class="f">Date
          <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
        </label>
        <label class="f">Note (optional)
          <input value={note} onInput={(e) => setNote(e.target.value)} />
        </label>
        <div class="seg">
          <button class={mode === 'cash' ? 'on md' : ''} onClick={() => setMode('cash')}>Cash</button>
          <button class={mode === 'bank' ? 'on md' : ''} onClick={() => setMode('bank')}>Bank / UPI</button>
        </div>
        <p class="small muted" style="margin-top:-4px">{mode === 'cash' ? 'Cash advance also goes into the jacquard cashbook.' : 'Bank advance is not added to the cashbook.'}</p>
        <button class="btn" onClick={give}>Save advance</button>
      </div>
      )}

      <div class="card">
        <h2>Advance still to cut</h2>
        {!balances.length && <div class="empty">Nobody owes any advance.</div>}
        {balances.map(({ w, bal }) => (
          <div class="pl" key={w.id}><span>{w.name}</span><b class={bal > 0 ? 'out' : ''}>{rupees(bal)}</b></div>
        ))}
      </div>

      <div class="card">
        <h2>Recent advance</h2>
        {!recent.length && <div class="empty">No advance given yet.</div>}
        {recent.map((a) => (
          <div class="entry" key={a.id}>
            <div class="grow">
              <div class="cat">{a.name}</div>
              <div class="meta">{shortDate(a.date)} · {a.mode === 'cash' ? 'cash' : 'bank'}{a.note ? ' · ' + a.note : ''}{a.by ? ' · ' + a.by : ''}</div>
            </div>
            <div class="amt out">{rupees(toPaise(a.amount))}</div>
            {mayRemove(a) && <button class="btn small alt" style="margin-left:8px" onClick={() => remove(a)}>{armed === 'rm:' + a.id ? 'Sure?' : 'Remove'}</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
