import { useState } from 'preact/hooks';
import { store } from '../store/index.js';
import { DENOMS, rupees, toPaise, fromPaise, closingOn, countTotal, compareCash, hasCashOut, canCloseDay, gapNow, streaks } from '../lib/ledger.js';
import { prettyDay, stampIST, timeIST } from '../lib/dates.js';
import { run } from './ui.jsx';

const SAYING = {
  match: () => ({ big: 'Cash matches ✓', small: 'Exactly equal to the book.' }),
  short: (d) => ({ big: rupees(-d) + ' short', small: 'You have less cash than the book says.' }),
  extra: (d) => ({ big: rupees(d) + ' extra', small: 'You have more cash than the book says.' }),
};

export function Result({ counted, expected, diff, state }) {
  const say = SAYING[state](diff);
  return (
    <div class={'result ' + state}>
      <div class="big">{say.big}</div>
      <div class="small">{say.small}</div>
      <div class="small" style="margin-top:6px;color:var(--ink)">Cash counted {rupees(counted)} · Book {rupees(expected)}</div>
    </div>
  );
}

export function Denoms({ record }) {
  return (
    <div>
      {DENOMS.filter((d) => (record.counts || {})[d]).map((d) => (
        <div class="denom" key={d}><div class="note">₹{d}</div><div>× {record.counts[d]}</div><div class="line">{rupees(d * record.counts[d] * 100)}</div></div>
      ))}
      {record.coins > 0 && <div class="denom"><div class="note">Coins</div><div></div><div class="line">{rupees(toPaise(record.coins))}</div></div>}
    </div>
  );
}

// After a count: explains a difference and balances the book with one entry.
export function FixCard({ ctx, date, record }) {
  const { unit, data, toast, name } = ctx;
  const [reason, setReason] = useState('');
  const gap = gapNow(data.entries, data.settings, date, record);
  if (gap !== 0 && !ctx.can('add')) return null;
  if (gap === 0) {
    if (record.difference === 0) return null;
    return (
      <div class="card fixed">
        ✓ The book now matches the counted cash.
        {record.reason && <div class="small muted" style="margin-top:4px">Reason: {record.reason}{record.fixedBy ? ' (' + record.fixedBy + (record.fixedAt ? ', ' + stampIST(record.fixedAt) : '') + ')' : ''}</div>}
      </div>
    );
  }
  const short = gap < 0;
  const label = (short ? 'Cash short ' : 'Cash extra ') + rupees(Math.abs(gap));
  return (
    <div class="card gate">
      <b>{short ? 'Cash is short by ' + rupees(-gap) : 'Cash is extra by ' + rupees(gap)} against the book</b>
      <p class="small muted" style="margin:4px 0 10px">
        If you find the missing entry, add it in the Book. If not, write the reason and balance the book with one entry, so tomorrow starts clean.
      </p>
      <label class="f">Reason
        <input value={reason} onInput={(e) => setReason(e.target.value)} placeholder={short ? 'e.g. paid labour, not written' : 'e.g. sale not written'} />
      </label>
      <button class="btn" disabled={!reason.trim()} onClick={() => run(store.fixDifference(unit, date, gap, reason.trim(), name), toast, 'Book balanced.')}>
        Add “{label}” entry
      </button>
      {record.reason && <p class="small muted">Earlier reason: {record.reason}</p>}
    </div>
  );
}

// The counting habit (days counted in a row, the month's calendar) opens from the Count tab: the
// bottom bar keeps five tabs.
function HabitRow({ ctx }) {
  const { data, today } = ctx;
  if (!ctx.goTab || !data.settings) return null;
  const inRow = streaks(data.days, today, data.settings.startDate).current;
  return (
    <button class="card linkrow" onClick={() => ctx.goTab('habit')}>
      <span>🔥 Counting habit{inRow ? ' · ' + inRow + (inRow === 1 ? ' day' : ' days') + ' in a row' : ''}</span>
      <span>›</span>
    </button>
  );
}

export function Close({ ctx }) {
  const { unit, data, today, toast, name } = ctx;
  const { entries, settings, days } = data;
  const done = days[today] && days[today].countedAt ? days[today] : null;
  const [counts, setCounts] = useState({});
  const [coins, setCoins] = useState('');
  const [noExpense, setNoExpense] = useState(false);
  const [armed, setArmed] = useState(false);

  const expected = closingOn(entries, settings, today);

  if (done) {
    const cmp = compareCash(done.counted, done.expected);
    return (
      <div class="page">
        <h2>Today is counted ✓</h2>
        <p class="muted small" style="margin-top:-6px">
          {prettyDay(today)} · counted at {timeIST(done.countedAt)}{done.by ? ' by ' + done.by : ''} · the count is locked.
        </p>
        <Result counted={done.counted} expected={done.expected} diff={cmp.diff} state={cmp.state} />
        <FixCard ctx={ctx} date={today} record={done} />
        <div class="card"><Denoms record={done} /></div>
        {done.expected !== expected && <p class="small muted">Entries changed after the count. The book now shows {rupees(expected)}.</p>}
        <HabitRow ctx={ctx} />
      </div>
    );
  }

  if (!ctx.can('add')) {
    return (
      <div class="page">
        <h2>Today's count</h2>
        <div class="card"><p class="muted" style="margin:0">Not counted yet. This login can see the book but can't count the cash.</p></div>
        <HabitRow ctx={ctx} />
      </div>
    );
  }

  const hasOut = hasCashOut(entries, today);
  const ready = canCloseDay(entries, today, noExpense);
  const counted = countTotal(counts, coins);
  const cmp = compareCash(counted, expected);
  const anyCount = counted > 0;

  const setCount = (d, v) => {
    const n = Math.max(0, Math.floor(Number(v) || 0));
    setCounts({ ...counts, [d]: n });
    setArmed(false);
  };

  function save() {
    if (!armed) return setArmed(true);
    const clean = {};
    for (const d of DENOMS) if (counts[d]) clean[d] = counts[d];
    run(
      store.saveClose(unit, today, {
        date: today,
        counts: clean,
        coins: fromPaise(toPaise(coins)),
        counted,
        expected,
        difference: cmp.diff,
        noExpense: !hasOut,
      }, name),
      toast,
      'Today is counted.'
    );
    setArmed(false);
  }

  return (
    <div class="page closepage dwide">
      <h2>Count today's cash</h2>
      <p class="muted small" style="margin-top:-6px">{prettyDay(today)} · only today can be counted, and it cannot be changed after saving.</p>

      <div class="card">
        <div class="closing" style="border:0;margin:0;padding:0">
          <div class="small muted">Book says you have</div>
          <div class="big">{rupees(expected)}</div>
        </div>
      </div>

      {!hasOut && (
        <div class="card gate">
          <b>No cash expense today yet</b>
          <p class="small muted" style="margin:4px 0 10px">Add today's expenses in the Book tab, or confirm there were none.</p>
          <button class={'btn ' + (noExpense ? '' : 'alt')} onClick={() => { setNoExpense(!noExpense); setArmed(false); }}>
            {noExpense ? '✓ No expense today' : 'Confirm: no expense today'}
          </button>
        </div>
      )}

      <div class="card c-notes">
        {DENOMS.map((d) => (
          <div class="denom" key={d}>
            <div class="note">₹{d}</div>
            <div class="stepper">
              <button onClick={() => setCount(d, (counts[d] || 0) - 1)} aria-label={'less ' + d}>−</button>
              <input type="number" inputMode="numeric" min="0" value={counts[d] || ''} placeholder="0" onInput={(e) => setCount(d, e.target.value)} />
              <button onClick={() => setCount(d, (counts[d] || 0) + 1)} aria-label={'more ' + d}>+</button>
            </div>
            <div class="line">{rupees(d * (counts[d] || 0) * 100)}</div>
          </div>
        ))}
        <div class="denom">
          <div class="note">Coins</div>
          <div class="stepper">
            <input style="width:120px" type="number" inputMode="decimal" min="0" step="0.5" value={coins} placeholder="₹ total" onInput={(e) => { setCoins(e.target.value); setArmed(false); }} />
          </div>
          <div class="line">{rupees(Math.max(0, toPaise(coins)))}</div>
        </div>
      </div>

      {anyCount && <Result counted={counted} expected={expected} diff={cmp.diff} state={cmp.state} />}

      <button class="btn" disabled={!ready || !anyCount} onClick={save}>
        {armed ? 'Tap again to save. It cannot be changed' : "Save today's count"}
      </button>
      {!ready && <p class="small muted" style="text-align:center">Confirm "no expense today" or add an expense first.</p>}
      {ready && !anyCount && <p class="small muted" style="text-align:center">Enter your notes and coins to count.</p>}
      <HabitRow ctx={ctx} />
    </div>
  );
}
