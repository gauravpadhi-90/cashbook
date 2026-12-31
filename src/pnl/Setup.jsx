import { useEffect, useState } from 'preact/hooks';
import { pnl, sal } from './store.js';
import {
  amountOn, headingOrder, firstDataDate, categoryCounts, HOW, HOW_UNIT, HOW_NOTE, POWER_RATE, FROM_START,
} from '../lib/pnl.js';
import { sortByName } from '../lib/salary.js';
import { categoryLists } from '../lib/categories.js';
import { SUP_GIVE } from '../lib/ledger.js';
import { allCats } from '../lib/statement.js';
import { bankCatOn } from '../lib/passbook.js';
import { describeSalaryLog } from '../store/salaryActions.js';
import { shortDate, stampIST, isDate, addDays, daysBetween } from '../lib/dates.js';
import { Sheet, NamePicker, errorText } from '../app/ui.jsx';
import { LoginsSheet } from './Logins.jsx';
import { DriveSheet } from './Drive.jsx';
import { RulesSheet } from './Rules.jsx';
import { AlertSheet } from './Alert.jsx';
import { BackupSheet } from './Backup.jsx';
import { WhatsAppSheet } from './WhatsApp.jsx';
import { useLogins } from '../app/OwnLogin.jsx';
import { useGoogleStatus } from '../app/OneTap.jsx';
import { SCRIPT_VERSION } from '../lib/files.js';

// The P&L's settings, set once and changed rarely: prices, the expense list, electricity,
// which cashbook categories count, and the start date.

const money = (rs) => '₹' + Number(rs || 0).toLocaleString('en-IN');
const fromText = (from) => (!from || from <= FROM_START ? 'from the start' : 'from ' + shortDate(from));
// A list started from an old file (not empty) asks once to be checked.
const fromFile = (s) => !!s.listStart && s.listStart !== 'empty';
const historyText = (h, unit) => h.map((x) => (x.amount === 0 ? 'stopped ' + fromText(x.from) : money(x.amount) + (unit ? ' ' + unit : '') + ' ' + fromText(x.from))).join(' · ');

export function SetupView({ ctx }) {
  const { pd, data, start, today, name, setName, access } = ctx;
  const [sheet, setSheet] = useState(ctx.startSheet || '');
  useEffect(() => {
    // Opened from a link to the logins: the link is used once.
    if (ctx.startSheet && typeof history !== 'undefined') history.replaceState(null, '', location.pathname + location.search);
  }, []);
  const [changing, setChanging] = useState(false);
  const designs = data.designList.filter((d) => d.active !== false);
  const priced = designs.filter((d) => amountOn(pd.prices[d.id], today) !== null).length;
  const s = pd.settings;
  const listBadge = !s.listStart && !pd.expenses.length ? 'Start it' : fromFile(s) && !s.listChecked ? 'Check it' : pd.expenses.length + ' items';
  const rate = amountOn(s.power, today);
  const close = () => setSheet('');

  return (
    <div class="page">
      <div class="card">
        <button class="linkrow" onClick={() => setSheet('prices')}>
          🏷️ Prices per meter <span class={priced < designs.length ? 'needs' : ''}>{priced}/{designs.length} set ›</span>
        </button>
        <button class="linkrow" onClick={() => setSheet('expenses')}>
          🧾 Expense list <span class={/Start|Check/.test(listBadge) ? 'needs' : ''}>{listBadge} ›</span>
        </button>
        <button class="linkrow" onClick={() => setSheet('power')}>
          ⚡ Electricity <span>reading × ₹{rate === null ? POWER_RATE : rate} ›</span>
        </button>
        <button class="linkrow" onClick={() => setSheet('cats')}>
          📒 Cashbook categories <span>›</span>
        </button>
        <button class="linkrow" onClick={() => setSheet('bankcats')}>
          🏦 Bank categories <span>›</span>
        </button>
        <button class="linkrow" onClick={() => setSheet('start')}>
          📅 P&L starts on <span>{shortDate(start)} ›</span>
        </button>
        <button class="linkrow" onClick={() => setSheet('history')}>
          🕘 Change history <span>›</span>
        </button>
      </div>

      {(access.master || access.legacy) && (
        <div class="card">
          <button class="linkrow" onClick={() => setSheet('logins')}>
            🔐 Logins <span>who may see, add, edit or delete ›</span>
          </button>
          {access.master && <GoogleRows ctx={ctx} open={setSheet} again={sheet} />}
        </div>
      )}

      {access.person ? (
        <div class="card">
          <h2>Your name</h2>
          <p class="muted" style="margin-top:-4px">What you save is marked <b>{name}</b>, the name of your login. {access.master ? 'You can change it in P&L › Setup › Logins.' : 'The owner can change it in P&L › Setup › Logins.'}</p>
        </div>
      ) : (
        <div class="card">
          <h2>This phone</h2>
          <p class="muted" style="margin-top:-4px">Changes from this phone are marked <b>{name}</b>.</p>
          {changing ? (
            <NamePicker current={name} onPick={(n) => (setName(n), setChanging(false))} />
          ) : (
            <button class="btn small alt" onClick={() => setChanging(true)}>Change name</button>
          )}
        </div>
      )}

      {access.sees('sal_') && <a class="btn alt linkbtnblock" href="../salary/">Open the Salary app</a>}
      {(access.sees('cash_') || access.sees('bank_')) && <a class="btn alt linkbtnblock" href="../">Open the Cashbook</a>}
      {pnl.mode === 'firebase' && <button class="btn alt" onClick={() => pnl.signOut()}>Sign out</button>}
      {pnl.mode === 'local' && <p class="small muted">Trial mode: data stays in this browser only.</p>}

      {sheet === 'prices' && <PricesSheet ctx={ctx} onClose={close} />}
      {sheet === 'expenses' && <ExpensesSheet ctx={ctx} onClose={close} />}
      {sheet === 'power' && <PowerSheet ctx={ctx} onClose={close} />}
      {sheet === 'cats' && <CategoriesSheet ctx={ctx} onClose={close} />}
      {sheet === 'bankcats' && <BankCatsSheet ctx={ctx} onClose={close} />}
      {sheet === 'start' && <StartSheet ctx={ctx} onClose={close} />}
      {sheet === 'history' && <HistorySheet onClose={close} />}
      {sheet === 'logins' && <LoginsSheet ctx={ctx} onClose={close} />}
      {sheet === 'drive' && <DriveSheet ctx={ctx} onClose={close} />}
      {sheet === 'rules' && <RulesSheet ctx={ctx} onClose={close} />}
      {sheet === 'alert' && <AlertSheet ctx={ctx} onClose={close} />}
      {sheet === 'backup' && <BackupSheet ctx={ctx} onClose={close} />}
      {sheet === 'whatsapp' && <WhatsAppSheet ctx={ctx} onClose={close} />}
    </div>
  );
}

// ---- Prices ----

function PricesSheet({ ctx, onClose }) {
  const { data, pd, today } = ctx;
  const [edit, setEdit] = useState(null);
  if (edit) return <PriceForm ctx={ctx} design={edit} onBack={() => setEdit(null)} onClose={onClose} />;
  const on = sortByName(data.designList.filter((d) => d.active !== false));
  const off = sortByName(data.designList.filter((d) => d.active === false));
  const row = (d) => {
    const cur = amountOn(pd.prices[d.id], today);
    return (
      <button key={d.id} onClick={() => setEdit(d)}>
        <span class="grow">
          {d.name}
          <br />
          <small>wage ₹{d.rate}/m</small>
        </span>
        {cur === null ? <b class="out">Set price</b> : <b>₹{cur}/m</b>}
      </button>
    );
  };
  return (
    <Sheet title="Prices per meter" onClose={onClose}>
      <p class="small muted" style="margin-top:0">What you earn for each meter woven of a design. Earning = meters × price.</p>
      <div class="dlist">{on.map(row)}</div>
      {!on.length && <div class="empty">No designs yet. Add them in the Salary app › More › Designs and rates.</div>}
      {off.length > 0 && (
        <>
          <h3 class="h3" style="margin-top:14px">Switched-off designs</h3>
          <div class="dlist">{off.map(row)}</div>
        </>
      )}
    </Sheet>
  );
}

function PriceForm({ ctx, design, onBack, onClose }) {
  const { pd, today, toast, name } = ctx;
  const history = pd.prices[design.id] || [];
  const cur = amountOn(history, today);
  const [amount, setAmount] = useState(cur === null ? '' : String(cur));
  const [from, setFrom] = useState(history.length ? today : FROM_START);
  const [busy, setBusy] = useState(false);
  // The first price of a design is an Add; a new price from a date is an Edit.
  const may = history.length ? ctx.can('pnl', 'edit') : ctx.can('pnl', 'add') || ctx.can('pnl', 'edit');
  async function save() {
    if (!(Number(amount) > 0)) return toast('Enter the price.');
    if (history.length && !isDate(from)) return toast('Choose the date it starts.');
    setBusy(true);
    try {
      await pnl.setPrice({ designId: design.id, designName: design.name, history, from: history.length ? from : FROM_START, amount: Number(amount) }, name);
      toast('Price saved.');
      onBack();
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }
  return (
    <Sheet title={'Price · ' + design.name} onClose={onClose}>
      <p class="small muted" style="margin-top:0">The workers' wage for this design is ₹{design.rate} a meter (Salary app).</p>
      <label class="f">Price ₹ per meter
        <input type="number" inputMode="decimal" value={amount} onInput={(e) => setAmount(e.target.value)} />
      </label>
      {history.length ? (
        <label class="f">From
          <input type="date" value={from} onInput={(e) => setFrom(e.target.value)} />
          <small>Days before keep the old price.</small>
        </label>
      ) : (
        <p class="small muted">The first price counts for every day.</p>
      )}
      {history.length > 0 && <p class="small muted">So far: {historyText(history, '/m')}</p>}
      {may ? <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button> : <p class="small muted">This login can see the prices but not change them.</p>}
      <button class="linkbtn" onClick={onBack}>‹ Back to the prices</button>
    </Sheet>
  );
}

// ---- Expense list ----

function ExpensesSheet({ ctx, onClose }) {
  const { pd, data, today, toast, name } = ctx;
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  if (edit) return <ExpenseForm ctx={ctx} item={edit === 'new' ? null : edit} onBack={() => setEdit(null)} onClose={onClose} />;
  const s = pd.settings;
  const items = pd.expenses;
  const started = !!s.listStart || items.length > 0;
  const pay = (w) => Number((data.workerPay[w.id] || {}).amount) || 0;
  const staff = sortByName(data.workerList.filter((w) => w.active !== false && (w.kind === 'monthly' || w.kind === 'daily') && pay(w) > 0));
  const run = (p, ok) => {
    setBusy(true);
    Promise.resolve(p)
      .then(() => toast(ok))
      .catch((e) => toast(errorText(e)))
      .then(() => setBusy(false));
  };

  if (!started) {
    return (
      <Sheet title="Expense list" onClose={onClose}>
        <p style="margin-top:0">Your regular costs: fixed salaries, daily salaries, rent, EMIs and the rest. Each one counts on every day, worked out from how often it's paid.</p>
        {ctx.can('pnl', 'add') ? (
          <button class="btn" disabled={busy} onClick={() => run(pnl.startList(name), 'List started.')}>Start the list</button>
        ) : (
          <p class="small muted">Not started yet.</p>
        )}
      </Sheet>
    );
  }

  return (
    <Sheet title="Expense list" onClose={onClose}>
      {fromFile(s) && !s.listChecked && (
        <div class="checkcard">
          <b>Check this list</b>
          <p>It was started from your old Excel. Check each amount, remove anyone who is also in the Salary app (they're counted from there), and add your EMIs. Then tap List checked.</p>
          {ctx.can('pnl', 'edit') && <button class="btn small" disabled={busy} onClick={() => run(pnl.markListChecked(name), 'Marked as checked.')}>List checked</button>}
        </div>
      )}
      {headingOrder(items).map((h) => {
        const fromSalary = staff.filter((w) => (h === 'Fixed salary' && w.kind === 'monthly') || (h === 'Daily salary' && w.kind === 'daily'));
        const mine = items.filter((it) => (it.heading || 'Fixed expenses') === h);
        if (!fromSalary.length && !mine.length) return null;
        return (
          <div class="card hcard" key={h}>
            <h3 class="h3">{h}</h3>
            {fromSalary.map((w) => (
              <div class="xrow" key={w.id}>
                <span class="grow">
                  {w.name}
                  <small>Salary app · counted from there</small>
                </span>
                <b>{money(pay(w))} {w.kind === 'monthly' ? 'a month' : 'a day'}</b>
              </div>
            ))}
            {mine.map((it) => {
              const cur = amountOn(it.history, today);
              const stopped = cur === 0;
              return (
                <button class={'xrow' + (stopped ? ' stopped' : '')} key={it.id} onClick={() => setEdit(it)}>
                  <span class="grow">
                    {it.name}
                    <small>{HOW[it.how] || 'Monthly'}{stopped ? ' · stopped' : ''}</small>
                  </span>
                  <b>{cur === null ? fromText((it.history[0] || {}).from) : stopped ? '—' : money(cur) + ' ' + HOW_UNIT[it.how]}</b>
                  <i class="caret">›</i>
                </button>
              );
            })}
          </div>
        );
      })}
      {!items.length && !staff.length && <div class="empty">Nothing on the list yet.</div>}
      {ctx.can('pnl', 'add') && <button class="btn" onClick={() => setEdit('new')}>＋ Add an expense</button>}
      <p class="small muted">Monthly amounts are divided by the days in the month, daily ones count on the days the looms run, per-meter ones are × the meters woven, and yearly ones are divided by the days in the year. EMIs count in full, as money going out.</p>
    </Sheet>
  );
}

function ExpenseForm({ ctx, item, onBack, onClose }) {
  const { pd, today, start, toast, name } = ctx;
  const isNew = !item;
  const headings = headingOrder(pd.expenses);
  const cur = item ? amountOn(item.history, today) : null;
  const [nm, setNm] = useState(item ? item.name : '');
  const [heading, setHeading] = useState(item ? item.heading || 'Fixed expenses' : 'Fixed expenses');
  const [newHeading, setNewHeading] = useState('');
  const [how, setHow] = useState(item ? item.how || 'month' : 'month');
  const [amount, setAmount] = useState(item && cur ? String(cur) : '');
  const [from, setFrom] = useState(isNew ? start : today);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const h = heading === '__new' ? newHeading.trim() : heading;
  const may = isNew ? ctx.can('pnl', 'add') : ctx.can('pnl', 'edit');

  async function act(fn, ok) {
    setBusy(true);
    try {
      await fn();
      toast(ok);
      onBack();
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }
  function save() {
    const a = Number(amount);
    if (!nm.trim()) return toast('Enter the name.');
    if (!h) return toast('Enter the heading.');
    if (!isDate(from)) return toast('Choose the date it counts from.');
    if (isNew) {
      if (!(a > 0)) return toast('Enter the amount.');
      return act(() => pnl.addExpense({ name: nm.trim(), heading: h, how, amount: a, from }, name), 'Added.');
    }
    const edited = nm.trim() !== item.name || h !== (item.heading || 'Fixed expenses') || how !== (item.how || 'month');
    const newAmount = amount !== '' && a !== cur;
    if (newAmount && !(a > 0)) return toast('Enter the amount, or use Stop.');
    if (!edited && !newAmount) return onBack();
    return act(async () => {
      if (edited) await pnl.editExpense(item, { name: nm.trim(), heading: h, how }, name);
      if (newAmount) await pnl.changeAmount(item, { from, amount: a }, name);
    }, 'Saved.');
  }

  return (
    <Sheet title={isNew ? 'New expense' : item.name} onClose={onClose}>
      <fieldset class="plainset" disabled={!may}>
      <label class="f">Name
        <input value={nm} placeholder="Loom loan EMI" onInput={(e) => setNm(e.target.value)} maxLength={50} />
      </label>
      <label class="f">Heading
        <select value={heading} onChange={(e) => setHeading(e.target.value)}>
          {headings.map((x) => (
            <option key={x} value={x}>{x}</option>
          ))}
          <option value="__new">New heading…</option>
        </select>
      </label>
      {heading === '__new' && (
        <label class="f">New heading
          <input value={newHeading} placeholder="Repairs" onInput={(e) => setNewHeading(e.target.value)} maxLength={30} />
        </label>
      )}
      <div class="small muted" style="margin-bottom:4px">How often it's paid</div>
      <div class="seg seg4">
        {Object.entries(HOW).map(([k, label]) => (
          <button key={k} class={how === k ? 'on md' : ''} onClick={() => setHow(k)}>{label}</button>
        ))}
      </div>
      <p class="small muted" style="margin:-4px 0 10px">Counts {HOW_NOTE[how]}.</p>
      <label class="f">Amount ₹ {HOW_UNIT[how]}
        <input type="number" inputMode="decimal" value={amount} onInput={(e) => setAmount(e.target.value)} />
      </label>
      <label class="f">{isNew ? 'Counts from' : 'New amount from'}
        <input type="date" value={from} onInput={(e) => setFrom(e.target.value)} />
        {!isNew && <small>Days before keep the old amount.</small>}
      </label>
      {!isNew && item.history.length > 0 && <p class="small muted">So far: {historyText(item.history, HOW_UNIT[item.how])}</p>}
      </fieldset>
      {may ? <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : isNew ? 'Add' : 'Save'}</button> : <p class="small muted">This login can see the list but not change it.</p>}
      {may && !isNew && cur !== 0 && (
        <button class="btn alt" style="margin-top:8px" disabled={busy || !isDate(from)} onClick={() => act(() => pnl.changeAmount(item, { from, amount: 0 }, name), 'Stopped from ' + shortDate(from) + '.')}>
          Stop from {isDate(from) ? shortDate(from) : 'a date'}
        </button>
      )}
      {!isNew && !sure && ctx.can('pnl', 'delete') && (
        <button class="linkbtn out" onClick={() => setSure(true)}>Delete from every day, also the past</button>
      )}
      {!isNew && sure && (
        <div class="checkcard" style="margin-top:10px">
          <p style="margin-top:0">This takes {item.name} off every day, also the days already counted. To end it from a date instead, use Stop.</p>
          <button class="btn danger" disabled={busy} onClick={() => act(() => pnl.removeExpense(item, name), 'Deleted.')}>Delete {item.name}</button>
        </div>
      )}
      <button class="linkbtn" style="display:block" onClick={onBack}>‹ Back to the list</button>
    </Sheet>
  );
}

// ---- Electricity ----

function PowerSheet({ ctx, onClose }) {
  const { pd, data, today, toast, name } = ctx;
  const hist = pd.settings.power || [];
  const cur = amountOn(hist, today);
  const [amount, setAmount] = useState(String(cur === null ? POWER_RATE : cur));
  const [from, setFrom] = useState(today);
  const [busy, setBusy] = useState(false);
  const reads = Object.keys(data.days)
    .filter((d) => typeof data.days[d].reading === 'number')
    .sort();
  const rows = reads
    .map((d, i) => ({ date: d, r: data.days[d].reading, used: i + 1 < reads.length ? Math.round((data.days[reads[i + 1]].reading - data.days[d].reading) * 100) / 100 : null, next: reads[i + 1] }))
    .reverse()
    .slice(0, 10);
  async function save() {
    if (!(Number(amount) > 0)) return toast('Enter the amount.');
    setBusy(true);
    try {
      await pnl.setPowerRate(hist, hist.length ? from : FROM_START, Number(amount), name);
      toast('Saved.');
      onClose();
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }
  return (
    <Sheet title="Electricity" onClose={onClose}>
      <fieldset class="plainset" disabled={!(hist.length ? ctx.can('pnl', 'edit') : ctx.canChange('pnl'))}>
      <p class="small muted" style="margin-top:0">
        Each day: (next morning's DGVCL reading − this morning's) × ₹{cur === null ? POWER_RATE : cur}, like your old Excel. The supervisor types the reading every morning in the Meter tab of his Production app (the Salary app has the same tab).
      </p>
      <label class="f">₹ for each 1 the reading goes up
        <input type="number" inputMode="decimal" value={amount} onInput={(e) => setAmount(e.target.value)} />
      </label>
      {hist.length > 0 && (
        <label class="f">From
          <input type="date" value={from} onInput={(e) => setFrom(e.target.value)} />
          <small>Days before keep the old amount. So far: {historyText(hist)}</small>
        </label>
      )}
      <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </fieldset>
      <h3 class="h3" style="margin-top:16px">Latest readings</h3>
      <div class="card">
        {!rows.length && <div class="empty">No readings yet.</div>}
        {rows.map((x) => (
          <div class="pl" key={x.date}>
            <span>{shortDate(x.date)} · {x.r}</span>
            <b class={x.used !== null && x.used < 0 ? 'out' : ''}>
              {x.used === null ? 'waiting for the next' : x.used < 0 ? 'went down: check it' : x.used + ' used' + (x.next && x.next !== addDays(x.date, 1) ? ' (over ' + daysBetween(x.date, x.next) + ' days)' : '')}
            </b>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

// ---- Passbook (Cashbook › Bank) categories ----

function BankCatsSheet({ ctx, onClose }) {
  const { pd, toast, name } = ctx;
  const g = (pd.passbook && pd.passbook.g) || {};
  const list = allCats(g.cats).out;
  const on = pd.settings.bankCats || {};
  return (
    <Sheet title="Bank categories" onClose={onClose}>
      <p class="small muted" style="margin-top:0">
        The jacquard bank accounts' and cards' payments (Cashbook › Bank) that count as a P&L cost, by their category. Salary, wages, electricity, rent and loans are off because the Salary app, the meter reading, the expense list and the Loans tab count them; purchases, tax and personal are off too. Money in and moves (cash, own accounts, trading, card payments) never count.
      </p>
      <div class="card">
        {list.map((c) => {
          const yes = bankCatOn(c, on, g.cats);
          return (
            <div class="catline" key={c}>
              <span class={'grow' + (yes ? '' : ' off')}>{c}</span>
              <button class={'toggle' + (yes ? ' on' : '')} disabled={!ctx.can('pnl', 'edit')} aria-label={(yes ? 'Stop counting ' : 'Count ') + c} onClick={() => pnl.setBankCat(c, !yes, name).catch((e) => toast(errorText(e)))}>
                <i />
              </button>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

// ---- Cashbook categories ----

function CategoriesSheet({ ctx, onClose }) {
  const { book, pd, toast, name } = ctx;
  const entries = book.entries || [];
  const names = new Set(categoryLists(book.categories, entries).out.map((c) => c.name));
  for (const e of entries) if (e.type === 'out' && !e.transferId && e.category) names.add(e.category);
  for (const sp of book.supSpends || []) if (!sp.deleted && sp.category) names.add(sp.category);
  // Cash given to the supervisor never counts: only what he spent from it (typed in his cash book).
  for (const n of [...names]) if (n.trim().toLowerCase() === SUP_GIVE.toLowerCase()) names.delete(n);
  const list = [...names].sort((a, b) => a.localeCompare(b));
  const cats = pd.settings.categories || {};
  return (
    <Sheet title="Cashbook categories" onClose={onClose}>
      <p class="small muted" style="margin-top:0">The jacquard unit's cash-outs that count as a P&L expense. Wages, Salary and Advance are off because the Salary app counts them; electricity, rent and EMIs are off because the meter reading and the expense list count them. Transfers to Viscose and cash given to the supervisor never count; what the supervisor spent (his cash book) counts by its category.</p>
      <div class="card">
        {list.map((c) => {
          const on = categoryCounts(cats, c);
          return (
            <div class="catline" key={c}>
              <span class={'grow' + (on ? '' : ' off')}>{c}</span>
              <button
                class={'toggle' + (on ? ' on' : '')}
                disabled={!ctx.can('pnl', 'edit')}
                aria-label={(on ? 'Stop counting ' : 'Count ') + c}
                onClick={() => pnl.setCategory(c, !on, name).catch((e) => toast(errorText(e)))}
              >
                <i />
              </button>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

// ---- Start date ----

function StartSheet({ ctx, onClose }) {
  const { start, data, today, toast, name } = ctx;
  const [date, setDate] = useState(start);
  const first = firstDataDate(data.days);
  return (
    <Sheet title="P&L starts on" onClose={onClose}>
      <p class="small muted" style="margin-top:0">Days before this aren't counted.{first ? ' The Salary app has entries from ' + shortDate(first) + '.' : ''}</p>
      <fieldset class="plainset" disabled={!ctx.can('pnl', 'edit')}>
      <label class="f">Start date
        <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
      </label>
      <button
        class="btn"
        onClick={() => {
          if (!isDate(date) || date > today) return toast('Choose a date up to today.');
          pnl
            .setStartDate(date, name)
            .then(() => toast('Saved.'))
            .catch((e) => toast(errorText(e)));
          onClose();
        }}
      >
        Save
      </button>
      </fieldset>
    </Sheet>
  );
}

// ---- History ----

function HistorySheet({ onClose }) {
  const [st, setSt] = useState({ ready: false, items: [] });
  useEffect(() => sal.watchCol(['log'], setSt), []);
  const items = st.items
    .filter((it) => /^(pnl|login)-/.test(String(it.action || '')) || (it.action === 'day' && (it.changes || []).some((c) => c.startsWith('DGVCL reading'))))
    .sort((a, b) => (b.at || 0) - (a.at || 0))
    .slice(0, 150);
  return (
    <Sheet title="P&L change history" onClose={onClose}>
      <p class="small muted" style="margin-top:0">Prices, the expense list, bank payments, loans, settings, logins and meter readings. The Salary app's More › Change history has these too.</p>
      <div class="card">
        {!st.ready && <div class="empty">Loading…</div>}
        {st.ready && !items.length && <div class="empty">No changes yet.</div>}
        {items.map((it) => (
          <div class="hist" key={it.id}>
            <div class="small muted">{it.at ? stampIST(it.at) : ''}</div>
            <div>{describeSalaryLog(it)}</div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

// The master's rows for the safety rules and the Google script, each saying when it needs an update.
function GoogleRows({ ctx, open, again }) {
  const { logins } = useLogins();
  const g = useGoogleStatus(ctx, logins, again);
  const st = g.st;
  const scriptOld = !!st && st.version > 0 && st.version < SCRIPT_VERSION;
  const rulesWord = !g.on || !st ? '›' : st.rules === 'same' ? 'up to date ›' : st.rules === 'old' ? 'Update ›' : '›';
  return (
    <>
      <button class="linkrow" onClick={() => open('rules')}>
        🛡️ Safety rules <span class={st && st.rules === 'old' ? 'needs' : ''}>{rulesWord}</span>
      </button>
      <button class="linkrow" onClick={() => open('drive')}>
        ☁️ Google Drive <span class={scriptOld ? 'needs' : ''}>{scriptOld ? 'Update the script ›' : 'photos, statement files, notifications ›'}</span>
      </button>
      <button class="linkrow" onClick={() => open('alert')}>
        🌙 Evening check <span>problems only, to your phone ›</span>
      </button>
      <button class="linkrow" onClick={() => open('backup')}>
        💾 Weekly backup <span>a copy of everything in Google Drive ›</span>
      </button>
      <button class="linkrow" onClick={() => open('whatsapp')}>
        💬 WhatsApp <span>the factory number, each feature off until you approve it ›</span>
      </button>
    </>
  );
}
