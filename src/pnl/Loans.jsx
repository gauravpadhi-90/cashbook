import { useState } from 'preact/hooks';
import { pnl } from './store.js';
import { LOAN_TYPES, CARD_GST, loanFigures, dueSoon, isClosed, emiFor, gstOf, yearlyCost } from '../lib/loans.js';
import { amountOn } from '../lib/pnl.js';
import { emiSeen } from '../lib/passbook.js';
import { shortDate, monthKey, shiftMonth, monthLabel, isDate } from '../lib/dates.js';
import { Sheet, errorText } from '../app/ui.jsx';
import { rs } from './fmt.js';

// The jacquard unit's loans: what you owe, what to keep aside for the next 30 days, and a card
// for each loan. Tap a card for every EMI or entry, and to add what happened.

const ORDER = ['emi', 'card', 'cc', 'gold', 'hand'];
const num = (v) => Number(String(v == null ? '' : v).replace(/,/g, '').trim());
const unitWord = (u) => (u === 'month' ? '% a month' : '% a year');
// The rate in words; an EMI or card loan shows its rate now, a card loan also its cost with GST.
const rateText = (loan, f) => {
  const now = f && f.rateNow;
  if (loan.type === 'card') {
    const r = now || { rate: Number(loan.rate) || 0, unit: loan.rateUnit };
    const g = gstOf(loan);
    return r.rate + unitWord(r.unit) + ' + ' + g + '% GST = ' + yearlyCost(r.rate, r.unit, g) + '% a year';
  }
  if (loan.type === 'emi' && now) return now.rate + '% a year';
  if (!Number(loan.rate)) return loan.type === 'hand' ? 'No interest' : '';
  return loan.rateUnit === 'month' ? '₹' + loan.rate + ' per ₹100 a month' : loan.rate + '% a year';
};
const DUE_WORDS = { 'Gold loan due': 'due', 'Gold loan overdue': 'overdue' };
const owed = (f) => (f.kind === 'emi' || f.kind === 'cc' ? f.balance : f.toClear);

export function LoansView({ ctx }) {
  const { pd, today } = ctx;
  const [sheet, setSheet] = useState(null);
  const loans = pd.loans;
  const figs = loans.map((l) => loanFigures(l, today));
  const open = [];
  const closed = [];
  loans.forEach((l, i) => (isClosed(l, figs[i]) ? closed : open).push(i));
  const owe = open.reduce((s, i) => s + owed(figs[i]), 0);
  const due = dueSoon(open.map((i) => loans[i]), open.map((i) => figs[i]), today, 30);
  const keep = due.reduce((s, d) => s + d.amount, 0);
  const emiInList = pd.expenses.some((it) => it.heading === 'EMI' && amountOn(it.history, today));
  const tooSmall = open.filter((i) => figs[i].tooSmall).map((i) => loans[i].name);
  const openLoan = sheet && sheet.type === 'loan' ? loans.find((l) => l.id === sheet.id) : null;

  return (
    <div class="page">
      <div class="menubar">
        <span class="menu-title">🏦 Loans</span>
        <span class="grow" />
        {ctx.can('pnl', 'add') && <button class="menu-btn add" aria-label="Add a loan" onClick={() => setSheet({ type: 'add' })}>＋</button>}
      </div>

      {!loans.length && (
        <div class="card">
          <h2>No loans yet</h2>
          <p class="small muted" style="margin-top:-4px">
            Add each loan of the jacquard unit once: EMI loans, CC or OD, gold loans and hand loans. The P&L then shows the month without loans, with their interest, or with interest and principal.
          </p>
          {ctx.can('pnl', 'add') && <button class="btn" onClick={() => setSheet({ type: 'add' })}>＋ Add a loan</button>}
        </div>
      )}

      {loans.length > 0 && (
        <div class="card owecard">
          <div class="plk">You owe</div>
          <div class="plbig">{rs(owe)}</div>
          <div class="plsub">
            Keep aside for the next 30 days: <b>{rs(keep)}</b>
          </div>
          {due.slice(0, 6).map((d, i) => (
            <div class="pl" key={i}>
              <span>
                {shortDate(d.date)} · {d.loan.name}
                <small class={d.what === 'EMI' ? 'muted' : 'out'}> {d.gst ? 'EMI + GST' : DUE_WORDS[d.what] || d.what}</small>
              </span>
              <b>{rs(d.amount)}</b>
            </div>
          ))}
          {due.length > 6 && <div class="small muted">and {due.length - 6} more</div>}
        </div>
      )}

      {(emiInList || tooSmall.length > 0) && (
        <div class="card warns">
          {emiInList && (
            <div class="wline warn">
              <span>⚠️</span>
              <span>The expense list still has EMIs. Delete them in Setup › Expense list, or they count twice.</span>
            </div>
          )}
          {tooSmall.map((n) => (
            <div class="wline warn" key={n}>
              <span>⚠️</span>
              <span>The EMI of {n} is less than its monthly interest, so it never repays. Check the EMI and the rate.</span>
            </div>
          ))}
        </div>
      )}

      {ORDER.map((t) => {
        const idx = open.filter((i) => loans[i].type === t);
        if (!idx.length) return null;
        return (
          <div key={t}>
            <h3 class="h3 lh">{LOAN_TYPES[t]}</h3>
            {idx.map((i) => (
              <LoanCard key={loans[i].id} loan={loans[i]} f={figs[i]} onOpen={() => setSheet({ type: 'loan', id: loans[i].id })} />
            ))}
          </div>
        );
      })}

      {closed.length > 0 && (
        <details class="closedlist">
          <summary>Closed loans ({closed.length})</summary>
          {closed.map((i) => (
            <LoanCard key={loans[i].id} loan={loans[i]} f={figs[i]} onOpen={() => setSheet({ type: 'loan', id: loans[i].id })} />
          ))}
        </details>
      )}

      {loans.length > 0 && (
        <p class="small muted hint">Tap a loan for every EMI or entry, and to add a payment, the bank's outstanding or a change.</p>
      )}

      {sheet && sheet.type === 'add' && <LoanForm ctx={ctx} onClose={() => setSheet(null)} />}
      {openLoan && <LoanDetail key={openLoan.id} ctx={ctx} loan={openLoan} onClose={() => setSheet(null)} />}
    </div>
  );
}

function LoanCard({ loan, f, onOpen }) {
  let main = rs(owed(f));
  let sub = '';
  if (f.kind === 'emi') sub = f.next ? 'Next EMI ' + rs(f.next.amount) + (f.next.gst ? ' + GST ' + rs(f.next.gst) : '') + ' on ' + shortDate(f.next.date) + ' · ' + f.emisLeft + ' left' : 'No EMIs left';
  else if (f.kind === 'cc') {
    main = rs(f.balance) + ' used';
    sub = (f.limit ? 'of ' + rs(f.limit) + ' limit · ' : '') + (f.usedOn ? 'as of ' + shortDate(f.usedOn) : 'amount used not typed yet');
  } else if (f.kind === 'gold') sub = 'to release' + (loan.due ? ' · due ' + shortDate(loan.due) : '') + (loan.grams ? ' · ' + loan.grams + ' g' : '');
  else sub = (f.interestDue ? 'with ' + rs(f.interestDue) + ' interest · ' : '') + 'since ' + shortDate(loan.date);
  return (
    <button class="loancard" onClick={onOpen}>
      <div class="lc-top">
        <b class="grow">{loan.name}</b>
        <span class="small muted">{loan.lender}</span>
      </div>
      <div class="lc-main">{main}</div>
      <div class="small muted">{sub}</div>
      <div class="lc-foot small">
        <span class="muted">{rateText(loan, f)}</span>
        {f.kind === 'emi' && f.overdue.length > 0 && <span class="chip bad">EMI not paid</span>}
        {loan.closed && <span class="chip">Closed {shortDate(loan.closed)}</span>}
      </div>
    </button>
  );
}

// ---- Adding or changing a loan ----

const FIELDS = {
  emi: ['name', 'lender', 'balance', 'asOf', 'rate', 'emi', 'next', 'left'],
  card: ['name', 'lender', 'balance', 'asOf', 'rate', 'rateUnit', 'emi', 'next', 'left', 'gst'],
  cc: ['name', 'lender', 'limit', 'rate'],
  gold: ['name', 'lender', 'amount', 'rate', 'date', 'due', 'grams'],
  hand: ['name', 'lender', 'amount', 'rate', 'rateUnit', 'date'],
};
const NUMS = new Set(['balance', 'rate', 'emi', 'left', 'limit', 'amount', 'grams', 'gst']);

function LoanForm({ ctx, loan, onClose, onBack }) {
  const { today, toast, name } = ctx;
  const isNew = !loan;
  const [type, setType] = useState(loan ? loan.type : 'emi');
  const [f, setF] = useState(() => {
    const out = { name: '', lender: '', balance: '', asOf: today, rate: '', emi: '', next: '', left: '', limit: '', amount: '', date: today, due: '', grams: '', rateUnit: 'month', gst: String(CARD_GST) };
    if (loan) for (const k of Object.keys(out)) if (loan[k] != null) out[k] = String(loan[k]);
    return out;
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const field = (k, label, props = {}) => (
    <label class="f">
      {label}
      <input value={f[k]} onInput={set(k)} {...props} />
    </label>
  );
  const money = { type: 'number', inputMode: 'decimal' };

  function check() {
    if (!f.name.trim()) return 'Enter a name for the loan.';
    if (type === 'emi' || type === 'card') {
      if (!(num(f.balance) > 0)) return 'Enter the balance now (for a new loan, the loan amount).';
      if (!isDate(f.asOf)) return 'Choose the date of that balance.';
      if (!(num(f.rate) >= 0) || f.rate === '') return 'Enter the interest rate.';
      if (!(num(f.emi) > 0)) return 'Enter the EMI.';
      if (!isDate(f.next) || f.next < f.asOf) return 'Choose the next EMI date (after the balance date).';
      if (f.left !== '' && !(num(f.left) > 0)) return 'EMIs left must be a number, or leave it empty.';
      if (type === 'card' && (f.gst === '' || !(num(f.gst) >= 0) || num(f.gst) > 50)) return 'Check the GST % (18 on card loans).';
    } else if (type === 'cc') {
      if (f.limit !== '' && !(num(f.limit) >= 0)) return 'Check the limit.';
    } else {
      if (!(num(f.amount) > 0)) return 'Enter the amount taken.';
      if (f.rate !== '' && !(num(f.rate) >= 0)) return 'Check the interest.';
      if (!isDate(f.date)) return 'Choose the date taken.';
      if (type === 'gold' && f.due && !isDate(f.due)) return 'Check the due date.';
    }
    return '';
  }

  async function save() {
    const err = check();
    if (err) return toast(err);
    const fields = { type };
    for (const k of FIELDS[type]) {
      if (k === 'rateUnit') fields.rateUnit = f.rateUnit;
      else if (NUMS.has(k)) {
        if (f[k] !== '') fields[k] = num(f[k]);
      } else if (f[k]) fields[k] = String(f[k]).trim();
    }
    if (type === 'gold' || type === 'hand') if (fields.rate === undefined) fields.rate = 0;
    setBusy(true);
    try {
      if (isNew) await pnl.addLoan(fields, name);
      else await pnl.editLoan(loan, fields, name);
      toast(isNew ? 'Loan added.' : 'Saved.');
      (onBack || onClose)();
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }

  const placeholder = { emi: 'HDFC loom loan', card: 'HDFC card loan', cc: 'TMB OD', gold: 'Gold loan', hand: 'Uncle' }[type];
  // A card loan's rate as % a year, and a hint when the number looks like the other unit.
  const yearRate = num(f.rate) * (type === 'card' && f.rateUnit === 'month' ? 12 : 1);
  const rateHint =
    type !== 'card' || !(num(f.rate) > 0)
      ? ''
      : f.rateUnit === 'year' && num(f.rate) < 4
        ? 'That looks like a rate a month. If the statement says a month, tap % a month.'
        : f.rateUnit === 'month' && num(f.rate) > 4
          ? 'That looks like a rate a year. If the statement says a year, tap % a year.'
          : '';
  return (
    <Sheet title={isNew ? 'Add a loan' : 'Opening details · ' + loan.name} onClose={onClose}>
      {isNew && (
        <div class="seg segwrap">
          {ORDER.map((t) => (
            <button key={t} class={type === t ? 'on md' : ''} onClick={() => setType(t)}>{LOAN_TYPES[t]}</button>
          ))}
        </div>
      )}
      {field('name', 'Name', { placeholder, maxLength: 40 })}
      {field('lender', type === 'hand' ? 'From whom' : type === 'card' ? 'Card (bank)' : 'Bank or company', { maxLength: 40 })}
      {(type === 'emi' || type === 'card') && (
        <>
          <p class="small muted" style="margin:-4px 0 10px">
            {type === 'card'
              ? "From the card statement or the bank app: the loan's balance (without GST) and its date. For a new loan, the balance is the loan amount and its date the day you got it."
              : 'From the bank app or the loan statement. For a new loan, the balance is the loan amount and its date the day you got it.'}
          </p>
          {field('balance', 'Balance now ₹', money)}
          {field('asOf', 'Balance as of', { type: 'date', max: today })}
          {type === 'card' && (
            <div class="seg">
              <button class={f.rateUnit === 'month' ? 'on md' : ''} onClick={() => setF((x) => ({ ...x, rateUnit: 'month' }))}>% a month</button>
              <button class={f.rateUnit === 'year' ? 'on md' : ''} onClick={() => setF((x) => ({ ...x, rateUnit: 'year' }))}>% a year</button>
            </div>
          )}
          {field('rate', type === 'card' ? 'Interest ' + unitWord(f.rateUnit) : 'Interest % a year', money)}
          {rateHint && <p class="small out" style="margin:-6px 0 10px">{rateHint}</p>}
          {field('emi', type === 'card' ? 'EMI ₹ (without GST)' : 'EMI ₹', money)}
          {field('next', type === 'card' ? 'Next EMI due date (on the card bill)' : 'Next EMI date', { type: 'date' })}
          {field('left', 'EMIs left (optional)', { type: 'number', inputMode: 'numeric' })}
          {!f.emi && num(f.balance) > 0 && num(f.left) > 0 && f.rate !== '' && (
            <button class="linkbtn" onClick={() => setF((x) => ({ ...x, emi: String(emiFor(num(f.balance), yearRate, num(f.left))) }))}>
              Work out the EMI from the balance, rate and EMIs left
            </button>
          )}
          {type === 'card' && field('gst', 'GST on the interest %', money)}
          <p class="small muted">
            {type === 'card'
              ? 'The card bill adds this GST to each EMI’s interest. The app adds it too, keeps it aside with the EMI and counts it with the interest. Pay the full card bill each month: a part payment brings card interest the app doesn’t count.'
              : 'The bank takes each EMI on its date, so the app counts it as paid by itself. If one bounces, mark it not paid.'}
          </p>
        </>
      )}
      {type === 'cc' && (
        <>
          {field('limit', 'Limit ₹', money)}
          {field('rate', 'Interest % a year (for reference)', money)}
          <p class="small muted">You type the amount used and each month's interest from the bank statement, in the loan's page.</p>
        </>
      )}
      {(type === 'gold' || type === 'hand') && (
        <>
          {field('amount', 'Amount taken ₹', money)}
          {field('date', 'Date taken', { type: 'date', max: today })}
          {type === 'hand' && (
            <div class="seg">
              <button class={f.rateUnit === 'month' ? 'on md' : ''} onClick={() => setF((x) => ({ ...x, rateUnit: 'month' }))}>₹ per ₹100 a month</button>
              <button class={f.rateUnit === 'year' ? 'on md' : ''} onClick={() => setF((x) => ({ ...x, rateUnit: 'year' }))}>% a year</button>
            </div>
          )}
          {field('rate', type === 'hand' ? (f.rateUnit === 'month' ? 'Interest ₹ per ₹100 a month (0 if none)' : 'Interest % a year (0 if none)') : 'Interest % a year', money)}
          {type === 'gold' && field('due', 'Due date', { type: 'date' })}
          {type === 'gold' && field('grams', 'Gold (grams)', money)}
        </>
      )}
      <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : isNew ? 'Add the loan' : 'Save'}</button>
      {onBack && <button class="linkbtn" style="display:block" onClick={onBack}>‹ Back</button>}
    </Sheet>
  );
}

// ---- One loan: its numbers, what happened, and adding to it ----

const EVENT_WORDS = {
  outstanding: 'Bank outstanding',
  part: 'Part payment',
  rate: 'Rate change',
  bounce: 'EMI not paid',
  late: 'Paid late',
  used: 'Amount used',
  interest: "Month's interest",
  pay: 'Payment',
  more: 'Took more',
};

function LoanDetail({ ctx, loan, onClose }) {
  const { today, toast, name } = ctx;
  // New entries (a payment, a rate change…) are Adds; the loan's own details are Edits; taking an
  // entry or the loan away is a Delete.
  const mayAdd = ctx.can('pnl', 'add');
  const mayEdit = ctx.can('pnl', 'edit');
  const mayDelete = ctx.can('pnl', 'delete');
  const f = loanFigures(loan, today);
  const [form, setForm] = useState(null);
  const [sure, setSure] = useState('');
  const [all, setAll] = useState(false);

  if (form === 'edit') return <LoanForm ctx={ctx} loan={loan} onClose={onClose} onBack={() => setForm(null)} />;
  if (form) return <EventForm ctx={ctx} loan={loan} f={f} kind={form} onClose={onClose} onBack={() => setForm(null)} />;

  const events = Object.entries(loan.events || {}).map(([id, e]) => ({ id, ...e }));
  // Past EMIs of a loan linked in Cashbook › Bank: does the passbook show them paid?
  const linked = ctx.pd.loanLinked && ctx.pd.loanLinked.has(loan.id);
  const bankTick = (r) => {
    if (!linked || r.kind !== 'emi' || r.future || !ctx.pd.bankUpTo || r.date > ctx.pd.bankUpTo) return null;
    return emiSeen((ctx.pd.loanPaid || {})[loan.id], r.date, r.amount + (r.gst || 0)) ? <small class="in">✓ seen in the bank</small> : <small class="out">⚠️ not seen in the bank</small>;
  };
  const eventFor = (type, date) => events.find((e) => e.type === type && e.date === date);
  const remove = (eid) => {
    if (sure !== eid) return setSure(eid);
    setSure('');
    pnl
      .removeLoanEvent(loan, eid, name)
      .then(() => toast('Removed.'))
      .catch((e) => toast(errorText(e)));
  };
  const x = (eid) =>
    eid && mayDelete ? (
      <button class={'x mini' + (sure === eid ? ' sure' : '')} aria-label="Remove this entry" onClick={() => remove(eid)}>
        {sure === eid ? 'Remove?' : '×'}
      </button>
    ) : null;

  let numbers;
  let actions;
  let list;
  if (f.kind === 'emi') {
    const rateNow = f.rows.filter((r) => r.kind === 'rate' && r.date <= today).slice(-1)[0];
    numbers = (
      <div class="grid2 lnums">
        <div><div class="k">Balance today</div><div class="v">{rs(f.balance)}</div></div>
        <div><div class="k">Next EMI</div><div class="v">{f.next ? rs(f.next.amount) : '—'}</div><div class="small muted">{f.next ? (f.next.gst ? '+ GST ' + rs(f.next.gst) + ' · ' : '') + shortDate(f.next.date) : ''}</div></div>
        <div><div class="k">EMIs left</div><div class="v">{f.emisLeft}</div><div class="small muted">{f.end ? 'last ' + shortDate(f.end) + ' ' + f.end.slice(0, 4) : ''}</div></div>
        <div><div class="k">Rate · EMI</div><div class="v small2">{f.rateNow.rate + (f.rateNow.unit === 'month' ? '% a month' : '%') + ' · ' + rs(rateNow ? rateNow.emi : Math.round(num(loan.emi) * 100))}</div></div>
      </div>
    );
    actions = mayAdd && (
      <div class="actgrid">
        <button class="btn small" onClick={() => setForm('outstanding')}>Update outstanding</button>
        <button class="btn small alt" onClick={() => setForm('part')}>Part payment</button>
        <button class="btn small alt" onClick={() => setForm('rate')}>Rate change</button>
        <button class="btn small alt" onClick={() => setForm('bounce')}>An EMI not paid</button>
      </div>
    );
    const past = f.rows.filter((r) => !r.future).reverse();
    const future = f.rows.filter((r) => r.future);
    const row = (r, i) => {
      let what;
      let note = null;
      let eid = null;
      let extra = null;
      if (r.kind === 'emi') what = (r.future ? 'EMI' : 'EMI ✓') + ' · interest ' + rs(r.interest) + (r.gst ? ' + GST ' + rs(r.gst) : '') + ' · principal ' + rs(r.principal);
      else if (r.kind === 'bounce') {
        what = 'EMI not paid';
        const b = eventFor('bounce', r.date);
        eid = b && b.id;
        if (!r.paid && mayAdd) extra = <button class="linkbtn" onClick={() => setForm('late:' + r.date)}>Mark paid</button>;
        else what += ' · paid later';
      } else if (r.kind === 'late') {
        what = 'Paid late (EMI of ' + shortDate(r.for) + ') · interest ' + rs(r.interest) + (r.gst ? ' + GST ' + rs(r.gst) : '');
        const e = events.find((ev) => ev.type === 'late' && ev.date === r.date && ev.emi === r.for);
        eid = e && e.id;
      } else if (r.kind === 'part') {
        what = 'Part payment';
        eid = r.id;
      } else if (r.kind === 'adjust') {
        what = 'Bank outstanding';
        note = (r.interest >= 0 ? '+' : '') + rs(r.interest) + ' into ' + monthLabel(r.month) + ' interest';
        eid = r.id;
      } else if (r.kind === 'rate') {
        what = 'Rate ' + r.rate + (r.unit === 'month' ? '% a month' : '%') + ' · EMI ' + rs(r.emi);
        const e = eventFor('rate', r.date);
        eid = e && e.id;
      }
      const amount = r.kind === 'adjust' ? rs(r.balance) : r.kind === 'rate' ? '' : rs(r.amount + (r.gst || 0));
      return (
        <div class={'evrow' + (r.future ? ' fut' : '') + (r.kind === 'bounce' && !r.paid ? ' bad' : '')} key={i}>
          <span class="evd">{shortDate(r.date)}</span>
          <span class="grow">
            {what}
            {note ? <small>{note}</small> : r.kind !== 'rate' && <small>left {rs(r.balance)}</small>}
            {extra}
            {bankTick(r)}
          </span>
          <b>{amount}</b>
          {x(eid)}
        </div>
      );
    };
    list = (
      <>
        <h3 class="h3" style="margin-top:14px">Coming</h3>
        <div class="card evcard">
          {!future.length && <div class="empty">No EMIs left.</div>}
          {(all ? future : future.slice(0, 6)).map(row)}
          {!all && future.length > 6 && <button class="linkbtn" onClick={() => setAll(true)}>Show all {future.length}</button>}
        </div>
        <h3 class="h3">Done</h3>
        <div class="card evcard">
          {!past.length && <div class="empty">Nothing yet. The first EMI is on {shortDate(loan.next)}.</div>}
          {past.map(row)}
        </div>
      </>
    );
  } else if (f.kind === 'cc') {
    const months = Object.keys(f.interest).sort().reverse().slice(0, 3);
    numbers = (
      <div class="grid2 lnums">
        <div><div class="k">Used</div><div class="v">{rs(f.balance)}</div><div class="small muted">{f.usedOn ? 'as of ' + shortDate(f.usedOn) : 'not typed yet'}</div></div>
        <div><div class="k">Limit · free</div><div class="v small2">{f.limit ? rs(f.limit) + ' · ' + rs(Math.max(0, f.limit - f.balance)) : '—'}</div></div>
        {months.map((m) => (
          <div key={m}><div class="k">Interest {monthLabel(m)}</div><div class="v small2">{rs(f.interest[m])}</div></div>
        ))}
      </div>
    );
    actions = mayAdd && (
      <div class="actgrid">
        <button class="btn small" onClick={() => setForm('used')}>Amount used</button>
        <button class="btn small alt" onClick={() => setForm('interest')}>Month's interest</button>
      </div>
    );
    list = <EntryList events={events.filter((e) => e.type === 'used' || e.type === 'interest')} x={x} />;
  } else {
    numbers = (
      <div class="grid2 lnums">
        <div><div class="k">Still owed</div><div class="v">{rs(f.balance)}</div></div>
        <div><div class="k">{loan.type === 'gold' ? 'To release' : 'To clear'}</div><div class="v">{rs(f.toClear)}</div><div class="small muted">{loan.type === 'gold' && loan.due ? 'due ' + shortDate(loan.due) : ''}</div></div>
        <div><div class="k">Interest so far</div><div class="v small2">{rs(f.accrued)}</div><div class="small muted">paid {rs(f.paidInterest)}</div></div>
        <div><div class="k">Interest due</div><div class="v small2">{rs(f.interestDue)}</div><div class="small muted">{rateText(loan)}</div></div>
      </div>
    );
    actions = mayAdd && (
      <div class="actgrid">
        <button class="btn small" onClick={() => setForm('pay')}>Payment</button>
        <button class="btn small alt" onClick={() => setForm('more')}>Took more</button>
      </div>
    );
    list = <EntryList events={events.filter((e) => e.type === 'pay' || e.type === 'more')} x={x} />;
  }

  return (
    <Sheet title={loan.name} onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">
        {LOAN_TYPES[loan.type]}
        {loan.lender ? ' · ' + loan.lender : ''}
        {rateText(loan, f) ? ' · ' + rateText(loan, f) : ''}
      </p>
      {mayEdit && (
        <button class="btn small alt editdetails" onClick={() => setForm('edit')}>
          ✏️ Edit opening details
        </button>
      )}
      {numbers}
      {actions}
      {list}
      {mayEdit && (
        <div class="actgrid" style="margin-top:12px">
          {loan.closed ? (
            <button class="btn small alt" onClick={() => pnl.reopenLoan(loan, name).then(() => toast('Open again.')).catch((e) => toast(errorText(e)))}>Open again</button>
          ) : (
            <button class="btn small alt" onClick={() => setForm('close')}>Close the loan</button>
          )}
        </div>
      )}
      {!mayDelete ? null : sure !== 'loan' ? (
        <button class="linkbtn out" onClick={() => setSure('loan')}>Remove this loan</button>
      ) : (
        <div class="checkcard" style="margin-top:10px">
          <p style="margin-top:0">This takes {loan.name} off the Loans tab and out of the P&L, also for past days. To end it from a date instead, use Close the loan.</p>
          <button
            class="btn danger"
            onClick={() => {
              pnl
                .removeLoan(loan, name)
                .then(() => toast('Removed.'))
                .catch((e) => toast(errorText(e)));
              onClose();
            }}
          >
            Remove {loan.name}
          </button>
        </div>
      )}
    </Sheet>
  );
}

function EntryList({ events, x }) {
  const sorted = events.slice().sort((a, b) => ((a.date || a.month) < (b.date || b.month) ? 1 : -1));
  return (
    <>
      <h3 class="h3" style="margin-top:14px">Entries</h3>
      <div class="card evcard">
        {!sorted.length && <div class="empty">Nothing typed yet.</div>}
        {sorted.map((e) => (
          <div class="evrow" key={e.id}>
            <span class="evd">{e.month ? monthLabel(e.month).slice(0, 3) : shortDate(e.date)}</span>
            <span class="grow">
              {EVENT_WORDS[e.type]}
              {e.auto && <small>from the passbook (Cashbook › Bank)</small>}
              {e.type === 'pay' && <small>principal ₹{Number(e.principal || 0).toLocaleString('en-IN')} · interest ₹{Number(e.interest || 0).toLocaleString('en-IN')}</small>}
            </span>
            <b>₹{Number(e.type === 'pay' ? (Number(e.principal) || 0) + (Number(e.interest) || 0) : e.amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</b>
            {!e.auto && x(e.id)}
          </div>
        ))}
      </div>
    </>
  );
}

// Adding what happened to a loan.
function EventForm({ ctx, loan, f, kind, onClose, onBack }) {
  const { today, toast, name } = ctx;
  const late = kind.startsWith('late:') ? kind.slice(5) : null;
  const k = late ? 'late' : kind;
  const pastEmis = f.rows ? f.rows.filter((r) => r.kind === 'emi' && !r.future).slice(-6).reverse() : [];
  const lastMonth = shiftMonth(monthKey(today), -1);
  const [v, setV] = useState({ amount: '', date: today, into: 'this', rate: '', emi: '', principal: '', interest: '', month: lastMonth, which: pastEmis[0] ? pastEmis[0].date : '' });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setV((x) => ({ ...x, [key]: e.target.value }));
  const money = { type: 'number', inputMode: 'decimal' };
  const input = (key, label, props = {}) => (
    <label class="f">
      {label}
      <input value={v[key]} onInput={set(key)} {...props} />
    </label>
  );

  // Update outstanding: what the app has on that date, and where the difference goes.
  let preview = null;
  if (k === 'outstanding' && isDate(v.date)) {
    let had = Math.round(num(loan.balance) * 100);
    for (const r of f.rows) if (r.date <= v.date) had = r.balance;
    const diff = Math.round(num(v.amount) * 100) - had;
    const month = v.into === 'last' ? shiftMonth(monthKey(v.date), -1) : monthKey(v.date);
    preview =
      v.amount === '' ? (
        <p class="small muted">The app has {rs(had)} on that date.</p>
      ) : (
        <div class="tip">
          <span>
            The app has {rs(had)} on that date. Difference {diff >= 0 ? '+' : ''}
            {rs(diff)} goes into {monthLabel(month)} interest.
            {diff < 0 ? ' If you made a part payment, add it as a part payment instead.' : ''}
          </span>
        </div>
      );
  }

  function event() {
    const d = v.date;
    if (k !== 'interest' && k !== 'bounce' && (!isDate(d) || d > today)) return 'Choose a date up to today.';
    switch (k) {
      case 'outstanding':
        return num(v.amount) >= 0 && v.amount !== '' ? { type: 'outstanding', date: d, amount: num(v.amount), into: v.into } : 'Enter the outstanding from the bank.';
      case 'part':
        return num(v.amount) > 0 ? { type: 'part', date: d, amount: num(v.amount) } : 'Enter the amount paid.';
      case 'rate':
        if (!(num(v.rate) >= 0) || v.rate === '') return 'Enter the new rate.';
        return {
          type: 'rate',
          date: d,
          rate: num(v.rate),
          ...(loan.type === 'card' && loan.rateUnit === 'month' ? { unit: 'month' } : {}),
          ...(v.emi !== '' ? { emi: num(v.emi) } : {}),
        };
      case 'bounce':
        return v.which ? { type: 'bounce', date: v.which } : 'Choose the EMI.';
      case 'late':
        return { type: 'late', date: d, emi: late };
      case 'used':
        return num(v.amount) >= 0 && v.amount !== '' ? { type: 'used', date: d, amount: num(v.amount) } : 'Enter the amount used.';
      case 'interest':
        return num(v.amount) >= 0 && v.amount !== '' ? { type: 'interest', month: v.month, amount: num(v.amount) } : "Enter the month's interest.";
      case 'pay':
        return num(v.principal || 0) + num(v.interest || 0) > 0 ? { type: 'pay', date: d, principal: num(v.principal || 0), interest: num(v.interest || 0) } : 'Enter the principal or the interest paid.';
      case 'more':
        return num(v.amount) > 0 ? { type: 'more', date: d, amount: num(v.amount) } : 'Enter the amount.';
      default:
        return 'Unknown entry.';
    }
  }

  async function save() {
    if (k === 'close') {
      if (!isDate(v.date)) return toast('Choose the date.');
      setBusy(true);
      try {
        await pnl.closeLoan(loan, v.date, name);
        toast('Closed.');
        onClose();
      } catch (e) {
        toast(errorText(e));
        setBusy(false);
      }
      return;
    }
    const e = event();
    if (typeof e === 'string') return toast(e);
    setBusy(true);
    try {
      await pnl.addLoanEvent(loan, e, name);
      toast('Saved.');
      onBack();
    } catch (err) {
      toast(errorText(err));
      setBusy(false);
    }
  }

  const months = [];
  for (let i = 0; i < 12; i++) months.push(shiftMonth(monthKey(today), -i));
  const title = k === 'close' ? 'Close ' + loan.name : (EVENT_WORDS[k] || '') + ' · ' + loan.name;
  return (
    <Sheet title={title} onClose={onClose}>
      {k === 'outstanding' && (
        <>
          <p class="small muted" style="margin-top:0">The balance on the bank's statement or app. The app carries on from it.</p>
          {input('amount', 'Outstanding from the bank ₹', money)}
          {input('date', 'As of', { type: 'date', max: today })}
          <div class="small muted" style="margin-bottom:4px">The difference goes into</div>
          <div class="seg">
            <button class={v.into === 'this' ? 'on md' : ''} onClick={() => setV((x) => ({ ...x, into: 'this' }))}>This month's interest</button>
            <button class={v.into === 'last' ? 'on md' : ''} onClick={() => setV((x) => ({ ...x, into: 'last' }))}>Last month's interest</button>
          </div>
          {preview}
        </>
      )}
      {k === 'part' && (
        <>
          <p class="small muted" style="margin-top:0">Money paid on top of the EMIs. It cuts the balance; the EMIs stay the same and end sooner.</p>
          {input('amount', 'Amount ₹', money)}
          {input('date', 'Paid on', { type: 'date', max: today })}
        </>
      )}
      {k === 'rate' && (
        <>
          {input('rate', 'New interest ' + (loan.type === 'card' && loan.rateUnit === 'month' ? '% a month' : '% a year'), money)}
          {input('date', 'From', { type: 'date' })}
          {input('emi', 'New EMI ₹ (leave empty if it stays the same)', money)}
        </>
      )}
      {k === 'bounce' && (
        <>
          <p class="small muted" style="margin-top:0">An EMI the bank couldn't take. It stays due until you mark it paid.</p>
          <label class="f">
            Which EMI
            <select value={v.which} onChange={set('which')}>
              {pastEmis.map((r) => (
                <option key={r.date} value={r.date}>{shortDate(r.date)} · {rs(r.amount)}</option>
              ))}
            </select>
          </label>
          {!pastEmis.length && <p class="small muted">No EMI has been due yet.</p>}
        </>
      )}
      {k === 'late' && (
        <>
          <p class="small muted" style="margin-top:0">The EMI of {shortDate(late)}, paid later.</p>
          {input('date', 'Paid on', { type: 'date', max: today })}
        </>
      )}
      {k === 'used' && (
        <>
          <p class="small muted" style="margin-top:0">The amount used from the bank statement or app.</p>
          {input('amount', 'Amount used ₹', money)}
          {input('date', 'As of', { type: 'date', max: today })}
        </>
      )}
      {k === 'interest' && (
        <>
          <p class="small muted" style="margin-top:0">The interest the bank charged for a month, from the statement.</p>
          <label class="f">
            Month
            <select value={v.month} onChange={set('month')}>
              {months.map((m) => (
                <option key={m} value={m}>{monthLabel(m)}</option>
              ))}
            </select>
          </label>
          {input('amount', 'Interest ₹', money)}
        </>
      )}
      {k === 'pay' && (
        <>
          {input('principal', 'Principal repaid ₹', money)}
          {input('interest', 'Interest paid ₹', money)}
          {input('date', 'Paid on', { type: 'date', max: today })}
        </>
      )}
      {k === 'more' && (
        <>
          {input('amount', 'More taken ₹', money)}
          {input('date', 'On', { type: 'date', max: today })}
        </>
      )}
      {k === 'close' && (
        <>
          <p class="small muted" style="margin-top:0">A closed loan moves to Closed loans and stops counting in the P&L after this date.</p>
          {input('date', 'Closed on', { type: 'date', max: today })}
        </>
      )}
      <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      <button class="linkbtn" style="display:block" onClick={onBack}>‹ Back to {loan.name}</button>
    </Sheet>
  );
}
