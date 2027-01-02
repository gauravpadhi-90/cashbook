import { useEffect, useMemo, useState } from 'preact/hooks';
import { backend, store, files } from '../store/index.js';
import { MAX_FILE, queueBankFile, flushBankFiles, waitingBankIds, getBankFile, binBankFile } from './bankFiles.js';
import { fileErrorText } from '../lib/files.js';
import { onWaitingChange } from '../lib/waiting.js';
import { todayIST } from '../lib/dates.js';
import { GROUPS, GROUP_NAMES, KINDS } from '../store/bankActions.js';
import { bank } from './bankStore.js';
import { BillBox } from './Bills.jsx';
import { bankFor, bankNeedsBill, BILLS_FROM } from '../lib/bills.js';
import { readSheets, sniff } from '../lib/sheetread.js';
import { readGrids, findInfo, pdfToGrid, pdfText, withIds, rowView, allCats, CAT_WORDS, normText, matchName, chainBreaks } from '../lib/statement.js';
import { matchCash } from '../lib/bankmatch.js';
import { monthKey, shiftMonth, monthLabel, prettyDate, dateOfMs, timeIST } from '../lib/dates.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { Sheet, Loading, errorText, Menu, MenuItem, MenuSep } from './ui.jsx';
import { RulesSteps, useLogins } from './OwnLogin.jsx';
import './bank.css';

// Cashbook › Bank: every bank account and credit card, filled only from uploaded statements and
// card bills (Excel, CSV or PDF, also with a password). Each row gets a party (named once,
// remembered after) and a category, and can be changed later.

export { bank };

// The Google Drive script's link (statement files are kept in the other Gmail's Drive).
function useDriveUrl() {
  const [url, setUrl] = useState('');
  useEffect(() => files.watchSettings((st) => setUrl((st.data && st.data.url) || '')), []);
  return url;
}

// Upload ids whose file still waits on this phone.
function useWaitingBank() {
  const [ids, setIds] = useState([]);
  useEffect(() => {
    let alive = true;
    const read = () => waitingBankIds().then((l) => alive && setIds(l));
    read();
    const off = onWaitingChange(read);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return ids;
}

const sendFiles = (ctx, url) => flushBankFiles({ bank, email: ctx.access.email, url });

// Gets a kept file from Google Drive and hands it to the phone (open, share or save).
async function giveFile(ctx, url, group, upload) {
  try {
    ctx.toast('Getting the file from Google Drive…');
    const f = await getBankFile(url, group, upload);
    await shareOrDownload(f.bytes, f.name, f.mime);
  } catch (e) {
    ctx.toast(fileErrorText(e));
  }
}

const PW_KEY = 'cashbook-pdf-passwords';
const savedPasswords = () => {
  try {
    const v = JSON.parse(localStorage.getItem(PW_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch (e) {
    return [];
  }
};
const savePassword = (p) => {
  try {
    const list = savedPasswords().filter((x) => x !== p);
    localStorage.setItem(PW_KEY, JSON.stringify([p, ...list].slice(0, 20)));
  } catch (e) {
    /* private mode: not kept */
  }
};

export const money = (p) => {
  const a = Math.abs(p || 0) / 100;
  return '₹' + a.toLocaleString('en-IN', { minimumFractionDigits: Math.round(a * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 });
};
const balText = (b) => (b == null ? '' : money(b) + (b < 0 ? ' Dr' : ''));
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.seq || 0) - (b.seq || 0));
const docRows = (doc) => (doc && doc.rows ? Object.entries(doc.rows).map(([id, r]) => ({ id, ...r })).sort(byDate) : []);
const DAY_MON = (d) => [Number(d.slice(8)), ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(d.slice(5, 7)) - 1]];

// The three groups' books. Personal and trading stays out of reach on a phone with the shared login.
function useGroups() {
  const [st, setSt] = useState({});
  useEffect(() => {
    const offs = GROUPS.map((g) =>
      bank.watchGroup(g, (s) => {
        let v = s;
        if (g === 'personal' && store.mode === 'local' && localStorage.getItem('cashbook-test-shared')) v = { ready: true, data: null, error: 'permission-denied' };
        setSt((x) => ({ ...x, [g]: v }));
      })
    );
    return () => offs.forEach((f) => f());
  }, []);
  return st;
}

function useMonthRows(group, acct, month) {
  const [st, setSt] = useState({ ready: false, rows: [] });
  useEffect(() => {
    setSt({ ready: false, rows: [] });
    return bank.watchMonth(group, acct, month, (s) => setSt({ ready: true, rows: docRows(s.data), error: s.error }));
  }, [group, acct, month]);
  return st;
}

// The P&L app's loans (jacquard), to link a party's EMIs or an OD account to them.
function usePnlLoans(on) {
  const [list, setList] = useState([]);
  useEffect(() => {
    if (!on) return undefined;
    return backend.watchCol(['salary', 'jacquard', 'pnl'], (s) =>
      setList((s.items || []).filter((x) => x.kind === 'loan' && !x.removed).sort((a, b) => (a.order || 0) - (b.order || 0)))
    );
  }, [on]);
  return list;
}

const accountsOf = (g) =>
  Object.entries((g && g.accounts) || {})
    .map(([id, a]) => ({ id, ...a }))
    .sort((a, b) => (a.order || 0) - (b.order || 0));

// What this login may do with a group's passbook (see, add, edit, delete). Personal and trading is
// the master login's alone.
export const bankCan = (ctx, group, right = 'see') => (group === 'personal' ? !!ctx.access.master : ctx.access.can('bank_' + group, right));

export function Bank({ ctx }) {
  const groups = useGroups();
  const driveUrl = useDriveUrl();
  const waitingFiles = useWaitingBank();
  useEffect(() => {
    if (waitingFiles.length && (driveUrl || files.trial)) sendFiles(ctx, driveUrl);
  }, [driveUrl, waitingFiles.length]);
  const [view, setView] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [menu, setMenu] = useState('');
  const logins = useLogins();
  const order = [ctx.unit, ctx.unit === 'jacquard' ? 'viscose' : 'jacquard', 'personal'].filter((g) => bankCan(ctx, g));
  if (order.some((g) => !groups[g] || !groups[g].ready)) return <Loading />;
  // Refused although this login should see it: the safety rules in Firebase are older than the app.
  const refused = order.filter((g) => g !== 'personal' && groups[g].error);
  if (refused.length && refused.length === order.filter((g) => g !== 'personal').length && (ctx.access.master || ctx.access.legacy)) {
    return (
      <div class="page">
        <div class="card">
          <h2>One step in Firebase first</h2>
          <RulesSteps ctx={ctx} logins={logins.logins} why="The Bank tab needs the new safety rules. Paste them once in Firebase:" />
        </div>
      </div>
    );
  }
  const visible = order.filter((g) => !groups[g].error);
  const gd = (g) => (groups[g] && groups[g].data) || {};
  const canUpload = visible.some((g) => bankCan(ctx, g, 'add'));

  if (view) {
    const account = gd(view.group).accounts && gd(view.group).accounts[view.acct];
    if (account) {
      return (
        <AccountView
          key={view.group + view.acct}
          ctx={ctx}
          group={view.group}
          acct={view.acct}
          account={{ id: view.acct, ...account }}
          g={gd(view.group)}
          openNames={view.names}
          startMonth={view.month}
          visible={visible}
          gd={gd}
          onBack={() => setView(null)}
        />
      );
    }
  }
  const any = visible.some((g) => accountsOf(gd(g)).length);
  return (
    <div class="page bankhome dwide">
      <div class="menubar">
        <span class="menu-title">🏦 Bank</span>
        <span class="grow" />
        <Menu id="more" openId={menu} setOpenId={setMenu} icon="⋯" ariaLabel="More" align="right">
          <MenuItem onSelect={() => setSheet({ type: 'uploads' })}>📄 Statements and uploads</MenuItem>
          {visible.some((g) => bankCan(ctx, g, 'edit')) && <MenuItem onSelect={() => setSheet({ type: 'import' })}>Bring names from the old software</MenuItem>}
          <MenuItem onSelect={() => setSheet({ type: 'cats' })}>Categories</MenuItem>
          {canUpload && <MenuSep />}
          {canUpload && <MenuItem onSelect={() => setSheet({ type: 'pw' })}>PDF passwords on this phone</MenuItem>}
        </Menu>
        {canUpload && <button class="menu-btn add" aria-label="Upload a statement" onClick={() => setSheet({ type: 'upload' })}>＋</button>}
      </div>

      {!any && (
        <div class="card">
          <h2>No statements yet</h2>
          <p class="small muted" style="margin-top:-4px">
            Upload a bank statement or a credit card bill: Excel, CSV or PDF, also with a password. Nothing is typed by hand; every row comes from a statement. The app finds the account, skips rows it already has and checks the balance.
          </p>
          {canUpload && <button class="btn" onClick={() => setSheet({ type: 'upload' })}>＋ Upload a statement or card bill</button>}
        </div>
      )}

      {visible.map((g) => {
        const list = accountsOf(gd(g));
        if (!list.length && any) return null;
        return (
          <section key={g}>
            <h3 class="h3 lh">{GROUP_NAMES[g]}</h3>
            {list.map((a) => (
              <AccountCard key={a.id} a={a} onOpen={() => setView({ group: g, acct: a.id })} />
            ))}
            {!list.length && <p class="small muted" style="margin:0 4px 10px">No accounts yet.</p>}
          </section>
        );
      })}
      {any && canUpload && (
        <button class="btn alt" onClick={() => setSheet({ type: 'upload' })}>
          ＋ Upload a statement or card bill
        </button>
      )}

      {sheet && sheet.type === 'upload' && (
        <UploadSheet ctx={ctx} visible={visible.filter((g) => bankCan(ctx, g, 'add'))} gd={gd} onClose={() => setSheet(null)} onOpen={(v) => { setSheet(null); setView(v); }} />
      )}
      {sheet && sheet.type === 'uploads' && <UploadsSheet ctx={ctx} visible={visible} gd={gd} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'import' && <ImportNamesSheet ctx={ctx} visible={visible.filter((g) => bankCan(ctx, g, 'edit'))} gd={gd} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'cats' && <CategoriesSheet ctx={ctx} visible={visible} gd={gd} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'pw' && <PasswordsSheet ctx={ctx} onClose={() => setSheet(null)} />}
    </div>
  );
}

function AccountCard({ a, onOpen }) {
  const last = a.last || {};
  let main = last.bal != null ? balText(last.bal) : '—';
  let sub = last.date ? 'Statement up to ' + prettyDate(last.date) : 'No statement yet';
  if (a.kind === 'card') {
    main = a.bill && a.bill.total != null ? money(a.bill.total) : '—';
    sub = a.bill && a.bill.due ? 'Bill due ' + prettyDate(a.bill.due) + (a.bill.min ? ' · minimum ' + money(a.bill.min) : '') : sub;
  }
  return (
    <button class="acard" onClick={onOpen}>
      <div class="ac-top">
        <b class="grow">{a.name}</b>
        <span class="small muted">
          {a.bank} {a.last4 ? '••' + a.last4 : ''}
        </span>
      </div>
      <div class={'ac-bal' + (last.bal < 0 && a.kind !== 'card' ? ' neg' : '')}>{main}</div>
      <div class="small muted">
        {KINDS[a.kind] || 'Bank account'} · {sub}
      </div>
    </button>
  );
}

// ---- One account's passbook ----

const FILTERS = [
  ['all', 'All'],
  ['in', 'In'],
  ['out', 'Out'],
  ['name', 'To name'],
  ['cat', 'No category'],
];

function AccountView({ ctx, group, acct, account, g, openNames, startMonth, visible, gd, onBack }) {
  const [month, setMonth] = useState(startMonth || monthKey((account.last && account.last.date) || ctx.today));
  const m = useMonthRows(group, acct, month);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [sheet, setSheet] = useState(openNames ? { type: 'names' } : null);
  const [menu, setMenu] = useState('');
  const views = useMemo(() => m.rows.map((r) => ({ r, v: rowView(r, g) })), [m.rows, g]);
  const add = bankCan(ctx, group, 'add');
  const edit = bankCan(ctx, group, 'edit');
  // Matching with the cash book only when this login can see that book.
  const withCash = group === ctx.unit && ctx.can('see');
  const cash = useMemo(
    () => (withCash ? matchCash(views.map(({ r, v }) => ({ id: r.id, date: r.date, dr: r.dr, cr: r.cr, cat: v.cat })), ctx.data.entries, [account.bank]) : {}),
    [views, withCash, ctx.data.entries, account.bank]
  );
  const needle = q.trim().toLowerCase();
  const shown = views.filter(({ r, v }) => {
    if (filter === 'in' && !r.cr) return false;
    if (filter === 'out' && !r.dr) return false;
    if (filter === 'name' && v.party) return false;
    if (filter === 'cat' && v.cat && !v.guessed) return false;
    if (!needle) return true;
    return (r.text + ' ' + v.party + ' ' + v.cat + ' ' + (r.dr || r.cr) / 100).toLowerCase().includes(needle);
  });
  const inSum = m.rows.reduce((s, r) => s + (r.cr || 0), 0);
  const outSum = m.rows.reduce((s, r) => s + (r.dr || 0), 0);
  const first = m.rows[0];
  const lastR = m.rows[m.rows.length - 1];
  const opening = first && first.bal != null ? first.bal - first.cr + first.dr : null;
  const breaks = chainBreaks(m.rows).length;
  const toName = views.filter((x) => !x.v.party).length;
  const isCard = account.kind === 'card';
  const open = sheet && sheet.type === 'row' ? views.find((x) => x.r.id === sheet.id) : null;

  return (
    <div class="page bankpage dwide">
      <div class="menubar">
        <button class="menu-btn" onClick={onBack} aria-label="Back to accounts">‹</button>
        <span class="menu-title grow ellip">{account.name}</span>
        <Menu id="acc" openId={menu} setOpenId={setMenu} icon="⋯" ariaLabel="More" align="right">
          <MenuItem onSelect={() => downloadMonths(ctx, account, group, [month], m.rows, g)}>Download {monthLabel(month)} (Excel)</MenuItem>
          <MenuItem onSelect={() => downloadAll(ctx, account, group, g)}>Download every month (Excel)</MenuItem>
          <MenuSep />
          <MenuItem onSelect={() => setSheet({ type: 'uploads' })}>📄 Statements and uploads</MenuItem>
          {add && <MenuItem onSelect={() => setSheet({ type: 'keep' })}>＋ Keep a file (contract note, ledger…)</MenuItem>}
          {edit && <MenuItem onSelect={() => setSheet({ type: 'edit' })}>Change account details</MenuItem>}
        </Menu>
        {add && <button class="menu-btn add" aria-label="Upload a statement" onClick={() => setSheet({ type: 'upload' })}>＋</button>}
      </div>

      <div class="monthbar">
        <button class="menu-btn" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
        <b class="grow center-t">{monthLabel(month)}</b>
        <button class="menu-btn" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
      </div>

      <div class="card sumcard">
        <div class="grid4">
          {!isCard && (
            <div>
              <div class="k">Opening</div>
              <div class="v">{opening != null ? balText(opening) : '—'}</div>
            </div>
          )}
          <div>
            <div class="k">{isCard ? 'Payments' : 'In'}</div>
            <div class="v in">{money(inSum)}</div>
          </div>
          <div>
            <div class="k">{isCard ? 'Spent' : 'Out'}</div>
            <div class="v out">{money(outSum)}</div>
          </div>
          {!isCard && (
            <div>
              <div class="k">Closing</div>
              <div class="v">{lastR && lastR.bal != null ? balText(lastR.bal) : '—'}</div>
            </div>
          )}
        </div>
        {isCard && account.bill && (
          <p class="small" style="margin:8px 0 0">
            Last bill: <b>{money(account.bill.total || 0)}</b>
            {account.bill.due ? ' due ' + prettyDate(account.bill.due) : ''}
            {account.bill.min ? ' · minimum ' + money(account.bill.min) : ''}
          </p>
        )}
        {m.rows.length > 0 && !isCard && (
          <p class={'small ' + (breaks ? 'out' : 'in')} style="margin:8px 0 0">
            {breaks ? '⚠️ ' + breaks + (breaks === 1 ? ' row doesn’t' : ' rows don’t') + ' add up with the balance.' : 'Every balance adds up ✓'}
          </p>
        )}
      </div>

      {toName > 0 && edit && (
        <button class="btn" onClick={() => setSheet({ type: 'names' })}>
          Name {toName} {toName === 1 ? 'row' : 'rows'} with new remarks
        </button>
      )}

      <div class="chips fchips">
        {FILTERS.map(([k, l]) => (
          <button key={k} class={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>
            {l}
          </button>
        ))}
      </div>
      <input class="search" type="search" placeholder="Search this month" value={q} onInput={(e) => setQ(e.target.value)} />

      <div class="card rows">
        {!m.ready && <div class="empty">Loading…</div>}
        {m.ready && !m.rows.length && <div class="empty">No rows in {monthLabel(month)}.{add ? ' Upload its statement with ＋.' : ''}</div>}
        {m.ready && m.rows.length > 0 && !shown.length && <div class="empty">Nothing matches.</div>}
        {shown.map(({ r, v }) => (
          <BankRow key={r.id} r={r} v={v} cash={cash[r.id]} card={isCard} onOpen={() => setSheet({ type: 'row', id: r.id })} />
        ))}
      </div>

      {open && <RowSheet ctx={ctx} group={group} acct={acct} g={g} row={open.r} view={open.v} cash={cash[open.r.id]} monthRows={m.rows} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'names' && <NamesSheet ctx={ctx} group={group} acct={acct} g={g} views={views} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'uploads' && <UploadsSheet ctx={ctx} visible={[group]} gd={gd} acct={acct} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'keep' && <KeepFileSheet ctx={ctx} group={group} acct={acct} account={account} onClose={() => setSheet(null)} />}
      {sheet && sheet.type === 'edit' && (
        <Sheet title="Account details" onClose={() => setSheet(null)}>
          <AccountForm ctx={ctx} visible={visible} group={group} initial={account} onSaved={() => setSheet(null)} />
        </Sheet>
      )}
      {sheet && sheet.type === 'upload' && (
        <UploadSheet
          ctx={ctx}
          visible={visible.filter((g) => bankCan(ctx, g, 'add'))}
          gd={gd}
          onClose={() => setSheet(null)}
          onOpen={(v) => {
            setSheet(null);
            if (v.acct !== acct) return ctx.toast('Saved. Open that account from the list of accounts.');
            if (v.month) setMonth(v.month);
            if (v.names) setSheet({ type: 'names' });
          }}
        />
      )}
    </div>
  );
}

function BankRow({ r, v, cash, card, onOpen }) {
  const [d, mon] = DAY_MON(r.date);
  const isIn = r.cr > 0;
  return (
    <button class="brow" onClick={onOpen}>
      <span class="bd">
        {d}
        <small>{mon}</small>
      </span>
      <span class="grow bmain">
        <span class={'bp' + (v.party ? '' : ' raw')}>{v.party || <i>{r.text || '(no remarks)'}</i>}</span>
        <span class="bm">
          {v.cat ? <span class={'chip' + (v.guessed ? ' guess' : '')}>{v.cat + (v.guessed ? '?' : '')}</span> : <span class="chip warn">No category</span>}
          {cash !== undefined && (cash ? <span class="chip ok">In cash book ✓</span> : <span class="chip bad">Not in cash book</span>)}
        </span>
        {v.party && <span class="bt">{r.text}</span>}
      </span>
      <span class="ba">
        <b class={isIn ? 'in' : 'out'}>
          {isIn ? '+' : '−'}
          {money(isIn ? r.cr : r.dr)}
        </b>
        {!card && <small>{balText(r.bal)}</small>}
      </span>
    </button>
  );
}

// ---- A row: its remarks, party and category ----

function RowSheet({ ctx, group, acct, g, row, view, cash, monthRows, onClose }) {
  const [naming, setNaming] = useState(false);
  const edit = bankCan(ctx, group, 'edit');
  const loans = usePnlLoans(edit && group === 'jacquard' && !!view.party && ctx.access.can('pnl'));
  const loanOf = view.party && g.parties && g.parties[view.party] ? g.parties[view.party].loan || '' : '';
  const [scope, setScope] = useState(row.cat || !view.party ? 'row' : 'party');
  const isIn = row.cr > 0;
  const act = (p, ok) =>
    p.then(
      () => ctx.toast(ok),
      (e) => ctx.toast(errorText(e))
    );
  function pickCat(cat) {
    if (scope === 'party' && view.party) {
      const w = [bank.setParty(group, view.party, { cat })];
      if (row.cat) w.push(bank.setRow(group, acct, row.date, row.id, { cat: '' }));
      act(Promise.all(w), 'Saved for every row of ' + view.party + '.');
    } else act(bank.setRow(group, acct, row.date, row.id, { cat }), 'Saved for this row.');
  }
  if (naming) {
    return (
      <Sheet title={view.party ? 'Change the name' : 'Name this remark'} onClose={onClose}>
        <NameForm ctx={ctx} group={group} acct={acct} g={g} row={row} view={view} rows={monthRows} onDone={() => setNaming(false)} />
      </Sheet>
    );
  }
  return (
    <Sheet title={view.party || 'Not named yet'} onClose={onClose}>
      <p class="big-amt">
        <b class={isIn ? 'in' : 'out'}>
          {isIn ? '+' : '−'}
          {money(isIn ? row.cr : row.dr)}
        </b>
        <span class="small muted"> {prettyDate(row.date)}</span>
      </p>
      <div class="remarks">{row.text || '(no remarks)'}</div>
      <p class="small muted" style="margin-top:-4px">
        {row.bal != null ? 'Balance after: ' + balText(row.bal) : ''}
        {row.vdate ? ' · value date ' + prettyDate(row.vdate) : ''}
        {row.ref ? ' · ref ' + row.ref : ''}
      </p>
      {row.up && <StatementOf ctx={ctx} group={group} upId={row.up} />}
      {cash !== undefined && (
        <p class={'small ' + (cash ? 'in' : 'out')}>
          {cash ? '✓ In the cash book on ' + prettyDate(cash.date) + ' (' + cash.category + ')' : '⚠️ No matching ' + (isIn ? 'Bank deposit' : 'Bank withdrawal') + ' entry in the cash book.'}
        </p>
      )}

      {!isIn && group !== 'personal' && row.date >= BILLS_FROM && bankNeedsBill(view.cat, g.cats) && (group === ctx.unit ? (
        <BillBox ctx={ctx} x={{ key: bankFor(acct, row.id), where: 'bank', date: row.date, amount: row.dr, what: view.party || view.cat || 'Bank payment', note: view.party && view.cat ? view.cat : row.text || '' }} />
      ) : (
        <p class="small muted">To add its bill, switch to {GROUP_NAMES[group]} at the top first.</p>
      ))}

      <h3 class="h3">Party</h3>
      <div class="partyline">
        <span class="grow">
          {view.party ? <b>{view.party}</b> : <span class="muted">Not named yet</span>}
          {view.party && !row.party && view.key && <small class="muted"> · from “{view.key}”</small>}
          {row.party && <small class="muted"> · this row only</small>}
        </span>
        {edit && (
          <button class="btn small alt" onClick={() => setNaming(true)}>
            {view.party ? 'Change' : 'Name it'}
          </button>
        )}
      </div>

      <h3 class="h3">Category</h3>
      {!edit && <p style="margin-top:0">{view.cat ? view.cat + (view.guessed ? ' (a guess)' : '') : <span class="muted">No category</span>}</p>}
      {edit && view.party && (
        <div class="seg">
          <button class={scope === 'party' ? 'on md' : ''} onClick={() => setScope('party')}>All of {view.party.length > 16 ? view.party.slice(0, 15) + '…' : view.party}</button>
          <button class={scope === 'row' ? 'on md' : ''} onClick={() => setScope('row')}>Only this row</button>
        </div>
      )}
      {edit && <CatChips ctx={ctx} group={group} g={g} value={view.cat} guessed={view.guessed} side={isIn ? 'in' : 'out'} onPick={pickCat} />}
      {edit && row.cat && (
        <button class="linkbtn" onClick={() => act(bank.setRow(group, acct, row.date, row.id, { cat: '' }), 'This row follows its party again.')}>
          Use the party’s category for this row
        </button>
      )}
      {edit && group === 'jacquard' && view.party && loans.length > 0 && (
        <label class="f" style="margin-top:12px">
          Loan these payments belong to
          <select value={loanOf} onChange={(e) => act(bank.setParty(group, view.party, { loan: e.target.value }, ctx.name), e.target.value ? 'Linked: the Loans tab now checks its EMIs against the bank.' : 'Not linked.')}>
            <option value="">Not a loan</option>
            {loans.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <small>For EMIs: the P&L’s Loans tab shows each EMI as seen in the bank, or warns when one isn’t.</small>
        </label>
      )}
    </Sheet>
  );
}

function CatChips({ ctx, group, g, value, guessed, side, onPick, readOnly }) {
  const cats = allCats(g.cats);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState(side === 'in' ? 'in' : 'out');
  const order = side === 'in' ? ['in', 'move', 'out'] : ['out', 'move', 'in'];
  async function add() {
    const n = name.trim().slice(0, 30);
    if (!n) return ctx.toast('Type a name for the category.');
    try {
      await bank.addCategory(group, n, type, ctx.name);
      setAdding(false);
      setName('');
      onPick(n);
    } catch (e) {
      ctx.toast(errorText(e));
    }
  }
  return (
    <div>
      {order.map((t) => (
        <div key={t}>
          <div class="small muted catlabel">{CAT_WORDS[t]}</div>
          <div class="cats-pick">
            {cats[t].map((c) => (
              <button key={c} class={value === c ? (guessed ? 'guess' : 'on') : ''} onClick={() => onPick(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      ))}
      {readOnly ? null : !adding ? (
        <button class="linkbtn" onClick={() => setAdding(true)}>
          ＋ New category
        </button>
      ) : (
        <div class="checkcard">
          <label class="f">
            New category
            <input value={name} maxLength={30} onInput={(e) => setName(e.target.value)} />
          </label>
          <div class="seg">
            {['out', 'in', 'move'].map((t) => (
              <button key={t} class={type === t ? 'on md' : ''} onClick={() => setType(t)}>
                {t === 'out' ? 'Money out' : t === 'in' ? 'Money in' : 'A move'}
              </button>
            ))}
          </div>
          <button class="btn" onClick={add}>
            Add and use it
          </button>
        </div>
      )}
    </div>
  );
}

// Naming: the remark's steady words → a party, for every row that has them (or this row only).
function NameForm({ ctx, group, acct, g, row, view, rows, onDone }) {
  const [party, setParty] = useState(view.party || '');
  const [key, setKey] = useState(view.key || view.norm || normText(row.text));
  const [only, setOnly] = useState(!!row.party);
  const [cat, setCat] = useState('');
  const [busy, setBusy] = useState(false);
  const parties = useMemo(() => [...new Set([...Object.keys(g.parties || {}), ...Object.values(g.names || {})])].sort((a, b) => a.localeCompare(b)), [g]);
  const k = normText(key);
  const count = k ? (rows || []).filter((r) => matchName({ [k]: 1 }, normText(r.text))).length : 0;
  const hasCat = party && g.parties && g.parties[party.trim()] && g.parties[party.trim()].cat;
  async function save() {
    const p = party.trim().slice(0, 60);
    if (!p) return ctx.toast('Type the party’s name.');
    if (!only && !k) return ctx.toast('Keep a few words of the remark to match.');
    setBusy(true);
    try {
      if (only) await bank.setRow(group, acct, row.date, row.id, { party: p });
      else {
        await bank.setName(group, k, p, ctx.name);
        if (row.party) await bank.setRow(group, acct, row.date, row.id, { party: '' });
      }
      if (cat && !hasCat) await bank.setParty(group, p, { cat }, ctx.name);
      ctx.toast('Named ' + p + '.');
      onDone();
    } catch (e) {
      ctx.toast(errorText(e));
      setBusy(false);
    }
  }
  const cats = allCats(g.cats);
  return (
    <div>
      <div class="remarks">{row.text}</div>
      <label class="f">
        Party
        <input list="bank-parties" value={party} maxLength={60} placeholder="Krishna Yarn" onInput={(e) => setParty(e.target.value)} />
        <datalist id="bank-parties">
          {parties.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
      </label>
      <div class="seg">
        <button class={!only ? 'on md' : ''} onClick={() => setOnly(false)}>
          Every row like this
        </button>
        <button class={only ? 'on md' : ''} onClick={() => setOnly(true)}>
          Only this row
        </button>
      </div>
      {!only && (
        <label class="f">
          Remark words to match
          <input value={key} autocapitalize="characters" onInput={(e) => setKey(e.target.value)} />
          <small>
            Rows with these words in their remarks get this name, now and in later statements. Keep the steady part, like the name or UPI ID; reference numbers are left out by themselves.
            {rows && rows.length ? ' Matches ' + count + ' of ' + rows.length + ' rows this month.' : ''}
          </small>
        </label>
      )}
      {party.trim() && !hasCat && (
        <label class="f">
          Category for {party.trim()} (optional)
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Choose later</option>
            {['out', 'in', 'move'].map((t) => (
              <optgroup key={t} label={CAT_WORDS[t]}>
                {cats[t].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      <button class="btn" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : 'Save the name'}
      </button>
      <button class="linkbtn" style="display:block" onClick={onDone}>
        ‹ Back
      </button>
    </div>
  );
}

// Every remark without a name this month, most common first.
function NamesSheet({ ctx, group, acct, g, views, onClose }) {
  const [open, setOpen] = useState(null);
  const groups = {};
  for (const { r, v } of views) {
    if (v.party) continue;
    const k = v.norm || r.text;
    const x = (groups[k] = groups[k] || { key: k, count: 0, total: 0, row: r, view: v });
    x.count += 1;
    x.total += r.dr || r.cr;
  }
  const list = Object.values(groups).sort((a, b) => b.count - a.count || b.total - a.total);
  const cur = open && groups[open];
  if (cur) {
    return (
      <Sheet title="Name this remark" onClose={onClose}>
        <NameForm ctx={ctx} group={group} acct={acct} g={g} row={cur.row} view={cur.view} rows={views.map((x) => x.r)} onDone={() => setOpen(null)} />
      </Sheet>
    );
  }
  return (
    <Sheet title="Name new remarks" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">Name each once; later statements get the name by themselves.</p>
      {!list.length && <div class="empty">Every row this month has a name ✓</div>}
      {list.map((x) => (
        <button key={x.key} class="namerow" onClick={() => setOpen(x.key)}>
          <span class="grow">
            <span class="nr-t">{x.row.text}</span>
            <span class="small muted">
              {x.count} {x.count === 1 ? 'row' : 'rows'} · {money(x.total)}
            </span>
          </span>
          <span class="muted">›</span>
        </button>
      ))}
    </Sheet>
  );
}

// ---- Upload ----

function UploadSheet({ ctx, visible, gd, onClose, onOpen }) {
  const driveUrl = useDriveUrl();
  const [step, setStep] = useState('pick');
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null);
  const [pw, setPw] = useState('');
  const [remember, setRemember] = useState(true);
  const [pwWrong, setPwWrong] = useState(false);
  const [target, setTarget] = useState(null);
  const [check, setCheck] = useState(null);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);

  const all = visible.flatMap((g) => accountsOf(gd(g)).map((a) => ({ ...a, group: g })));

  async function pick(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setErr('');
    setStep('reading');
    const bytes = new Uint8Array(await f.arrayBuffer());
    setFile({ name: f.name, bytes });
    const kind = sniff(bytes, f.name);
    if (kind === 'image') {
      setErr('Screenshots can’t be read yet. Download the statement as Excel, CSV or PDF from net banking and upload that.');
      return setStep('error');
    }
    if (kind === 'pdf') return openPdf(bytes, f.name, null);
    try {
      const { sheets } = readSheets(bytes, f.name);
      const s = readGrids(sheets);
      if (!s) throw new Error('none');
      found(s);
    } catch (x) {
      setErr('Couldn’t find the transactions in this file. Send it to Claude so its layout can be added.');
      setStep('error');
    }
  }

  async function openPdf(bytes, name, typed) {
    setStep('reading');
    const { readPdfPages } = await import('../lib/pdfread.js');
    const tries = typed != null ? [typed] : ['', ...savedPasswords()];
    for (const p of tries) {
      try {
        const pages = await readPdfPages(bytes, p);
        if (typed && remember) savePassword(typed);
        const s = readGrids([{ name: 'PDF', rows: pdfToGrid(pages) }]);
        if (!s) {
          setErr('Couldn’t find the transactions in this PDF. Send it to Claude so its layout can be added.');
          return setStep('error');
        }
        const whole = findInfo(pdfText(pages));
        const own = Object.fromEntries(Object.entries(s.info).filter(([, v]) => v != null && v !== '' && v !== false));
        s.info = { ...whole, ...own, card: !!(s.info.card || whole.card), bill: whole.bill || s.info.bill };
        return found(s);
      } catch (x) {
        if (x && (x.code === 'needs-password' || x.code === 'wrong-password')) continue;
        setErr('This PDF could not be opened. Is it a statement downloaded from the bank?');
        return setStep('error');
      }
    }
    setPwWrong(typed != null);
    setStep('password');
  }

  function found(s) {
    setParsed(s);
    const same = all.filter((a) => s.info.last4 && a.last4 === s.info.last4);
    if (same.length === 1) chooseAccount({ group: same[0].group, acct: same[0].id, account: same[0] }, s);
    else setStep('account');
  }

  async function chooseAccount(t, s = parsed) {
    setTarget(t);
    setStep('checking');
    try {
      setCheck(await checkUpload(t, s, gd(t.group)));
      setStep('check');
    } catch (x) {
      setErr(errorText(x));
      setStep('error');
    }
  }

  async function save() {
    setStep('saving');
    const s = parsed;
    const a = target.account || {};
    const last = !a.last || s.to >= a.last.date ? { date: s.to, ...(s.closing != null ? { bal: s.closing } : {}) } : null;
    const bill = s.info.card && s.info.bill ? s.info.bill : null;
    try {
      const keep = file.bytes && file.bytes.length <= MAX_FILE ? { email: ctx.access.email } : null;
      const upId = await bank.saveUpload(target.group, { acct: target.acct, file: file.name, kind: s.info.card ? 'card' : 'statement', rows: check.fresh, skipped: check.skipped, from: s.from, to: s.to, bill, last, keep }, ctx.name);
      if (keep) {
        await queueBankFile({ group: target.group, upId, groupName: GROUP_NAMES[target.group], accountName: (target.account || {}).name, name: file.name, bytes: file.bytes });
        sendFiles(ctx, driveUrl).then((r) => r.error && ctx.toast('The statement file waits on this phone: ' + fileErrorText(r.error)));
      }
      const g = gd(target.group);
      const unnamed = check.fresh.filter((r) => !rowView(r, g).party).length;
      setDone({ added: check.fresh.length, skipped: check.skipped, unnamed, kept: !!keep });
      setStep('done');
    } catch (x) {
      setErr(errorText(x));
      setStep('error');
    }
  }

  const s = parsed;
  return (
    <Sheet title="Upload a statement" onClose={onClose}>
      {step === 'pick' && (
        <>
          <p class="small muted" style="margin-top:-4px">
            A bank statement or a credit card bill from net banking or the bank’s app: Excel (.xls, .xlsx), CSV or PDF. A PDF with a password asks for it once; it can be remembered on this phone.
          </p>
          <label class="btn filebtn">
            Choose the file
            <input type="file" accept=".xls,.xlsx,.csv,.txt,.pdf,.xml,.htm,.html,application/pdf" onChange={pick} />
          </label>
        </>
      )}
      {(step === 'reading' || step === 'checking' || step === 'saving') && <Loading text={step === 'saving' ? 'Saving…' : step === 'checking' ? 'Checking against what’s saved…' : 'Reading the file…'} />}
      {step === 'error' && (
        <>
          <p class="out">{err}</p>
          <button class="btn alt" onClick={() => setStep('pick')}>
            Choose another file
          </button>
        </>
      )}
      {step === 'password' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pw) openPdf(file.bytes, file.name, pw);
          }}
        >
          <p style="margin-top:0">
            <b>{file.name}</b> has a password.
          </p>
          {pwWrong && <p class="small out">That password didn’t open it. Try again.</p>}
          <label class="f">
            PDF password
            <input type="password" value={pw} autocapitalize="off" autocomplete="off" onInput={(e) => setPw(e.target.value)} />
            <small>Banks often use your date of birth, or part of your name and phone number; the bank’s email says which.</small>
          </label>
          <label class="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember it on this phone (tried by itself next time; never sent anywhere)
          </label>
          <button class="btn">Open the PDF</button>
        </form>
      )}
      {step === 'account' && s && (
        <AccountPick ctx={ctx} s={s} all={all} visible={visible} onPick={chooseAccount} />
      )}
      {step === 'check' && s && check && (
        <>
          <p style="margin-top:0">
            <b>{target.account.name}</b>
            <span class="small muted">
              {' '}
              · {prettyDate(s.from)} – {prettyDate(s.to)} · {s.rows.length} rows
            </span>
          </p>
          <div class="checks">
            <Line ok>{check.fresh.length} new {check.fresh.length === 1 ? 'row' : 'rows'}{check.skipped ? ' · ' + check.skipped + ' already saved' : ''}</Line>
            {s.hasBal ? (
              s.breaks.length ? <Line bad>{s.breaks.length} {s.breaks.length === 1 ? 'row doesn’t' : 'rows don’t'} add up with the balance: the file may not have been read right.</Line> : <Line ok>Every balance adds up</Line>
            ) : (
              <Line>No running balance in this file{s.info.card ? ' (card bills don’t have one)' : ''}.</Line>
            )}
            {check.gap === 0 && <Line ok>Carries on from the last saved row ({prettyDate(check.prev.date)})</Line>}
            {check.gap != null && check.gap !== 0 && (
              <Line bad>
                {money(check.gap)} different from the last saved balance on {prettyDate(check.prev.date)}: some rows may be missing in between.
              </Line>
            )}
            {check.first && <Line>First statement of this account.</Line>}
            {s.info.card && s.info.bill && (
              <Line>
                Bill: {s.info.bill.total != null ? money(s.info.bill.total) : '—'}
                {s.info.bill.due ? ' due ' + prettyDate(s.info.bill.due) : ''}
                {s.info.bill.min ? ' · minimum ' + money(s.info.bill.min) : ''}
              </Line>
            )}
            {check.fresh.length > 0 && <Line>{check.named} named from before · {check.fresh.length - check.named} to name after saving</Line>}
          </div>
          {check.fresh.length ? (
            <button class="btn" onClick={save}>
              {s.breaks.length ? 'Save anyway' : 'Save ' + check.fresh.length + (check.fresh.length === 1 ? ' row' : ' rows')}
            </button>
          ) : (
            <button class="btn alt" onClick={onClose}>
              Nothing new: close
            </button>
          )}
          <button class="linkbtn" onClick={() => setStep('account')}>
            It’s another account
          </button>
        </>
      )}
      {step === 'done' && done && (
        <>
          <p style="margin-top:0">
            Saved <b>{done.added}</b> new {done.added === 1 ? 'row' : 'rows'} to {target.account.name}.{done.skipped ? ' ' + done.skipped + ' were already there.' : ''}
          </p>
          <p class="small muted" style="margin-top:-6px">
            {done.kept ? '📄 The statement file itself is kept in Google Drive (Statements and uploads).' : 'The file is bigger than 10 MB, so only its rows are kept.'}
          </p>
          {done.unnamed > 0 ? (
            <button class="btn" onClick={() => onOpen({ group: target.group, acct: target.acct, month: monthKey(s.to), names: true })}>
              Name the new remarks
            </button>
          ) : (
            <button class="btn" onClick={() => onOpen({ group: target.group, acct: target.acct, month: monthKey(s.to) })}>
              Open the passbook
            </button>
          )}
          <button class="btn alt" style="margin-top:8px" onClick={() => setStep('pick')}>
            Upload another
          </button>
        </>
      )}
    </Sheet>
  );
}

const Line = ({ ok, bad, children }) => (
  <div class={'chk-line' + (ok ? ' ok' : bad ? ' bad' : '')}>
    <span>{ok ? '✓' : bad ? '⚠️' : '•'}</span>
    <span>{children}</span>
  </div>
);

// Compares the file with what's saved: new rows, rows already there, and whether the balance carries
// on from the last saved row before the file's first date.
async function checkUpload(t, s, g) {
  const months = [];
  for (let m = shiftMonth(monthKey(s.from), -1); m <= monthKey(s.to); m = shiftMonth(m, 1)) months.push(m);
  const docs = await Promise.all(months.map((m) => bank.readMonth(t.group, t.acct, m)));
  const saved = docs.flatMap(docRows);
  const have = new Set(saved.map((r) => r.id));
  const rows = withIds(t.acct, s.rows.map((r, i) => ({ ...r, seq: i })));
  const fresh = rows.filter((r) => !have.has(r.id));
  const before = saved.filter((r) => r.date < s.from);
  const prev = before.length ? before[before.length - 1] : null;
  const gap = prev && prev.bal != null && s.opening != null ? s.opening - prev.bal : null;
  const named = fresh.filter((r) => rowView(r, g).party).length;
  return { fresh, skipped: rows.length - fresh.length, prev, gap, first: !saved.length && !(t.account && t.account.last), named };
}

function AccountPick({ ctx, s, all, visible, onPick }) {
  const [adding, setAdding] = useState(!all.length);
  const guessKind = s.info.card ? 'card' : s.rows.some((r) => r.bal != null && r.bal < 0) ? 'od' : 'bank';
  const initial = {
    name: (s.info.bank ? s.info.bank + ' ' : '') + (guessKind === 'card' ? 'card' : guessKind === 'od' ? 'OD' : 'account') + (s.info.last4 ? ' ' + s.info.last4 : ''),
    bank: s.info.bank || '',
    last4: s.info.last4 || '',
    kind: guessKind,
  };
  return (
    <>
      <p style="margin-top:0">
        Which account is this?
        <span class="small muted">
          {' '}
          {s.info.bank || 'Bank'} {s.info.last4 ? '••' + s.info.last4 : ''} · {prettyDate(s.from)} – {prettyDate(s.to)}
        </span>
      </p>
      {!adding && (
        <>
          {all.map((a) => (
            <button key={a.group + a.id} class="namerow" onClick={() => onPick({ group: a.group, acct: a.id, account: a })}>
              <span class="grow">
                <b>{a.name}</b>
                <span class="small muted">
                  {' '}
                  {GROUP_NAMES[a.group]} · {a.bank} {a.last4 ? '••' + a.last4 : ''}
                </span>
              </span>
              <span class="muted">›</span>
            </button>
          ))}
          <button class="btn alt" style="margin-top:10px" onClick={() => setAdding(true)}>
            ＋ A new account
          </button>
        </>
      )}
      {adding && (
        <AccountForm
          ctx={ctx}
          visible={visible}
          group={ctx.unit}
          initial={initial}
          onSaved={(t) => onPick(t)}
          onCancel={all.length ? () => setAdding(false) : null}
        />
      )}
    </>
  );
}

function AccountForm({ ctx, visible, group, initial, onSaved, onCancel }) {
  const editing = !!(initial && initial.id);
  const [f, setF] = useState({ name: '', bank: '', last4: '', kind: 'bank', loan: '', ...(initial || {}) });
  const loans = usePnlLoans(editing && group === 'jacquard').filter((l) => l.type === 'cc');
  const [grp, setGrp] = useState(group || visible[0]);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  async function save() {
    const name = String(f.name || '').trim().slice(0, 40);
    if (!name) return ctx.toast('Give the account a name, like SBI Current.');
    const last4 = String(f.last4 || '').replace(/\D/g, '').slice(-4);
    const fields = { name, bank: String(f.bank || '').trim().slice(0, 30), last4, kind: f.kind };
    if (editing && group === 'jacquard' && f.kind === 'od') fields.loan = f.loan || '';
    setBusy(true);
    try {
      if (editing) {
        await bank.editAccount(group, initial.id, fields, ctx.name);
        ctx.toast('Saved.');
        onSaved({ group, acct: initial.id, account: { ...initial, ...fields } });
      } else {
        const id = await bank.addAccount(grp, fields, ctx.name);
        onSaved({ group: grp, acct: id, account: { id, ...fields } });
      }
    } catch (e) {
      ctx.toast(errorText(e));
      setBusy(false);
    }
  }
  return (
    <div>
      <label class="f">
        Name
        <input value={f.name} maxLength={40} onInput={set('name')} placeholder="SBI Current" />
      </label>
      <label class="f">
        Bank
        <input value={f.bank} maxLength={30} onInput={set('bank')} placeholder="TMB" />
      </label>
      <label class="f">
        Last 4 digits of the account or card number
        <input value={f.last4} inputMode="numeric" maxLength={4} onInput={set('last4')} />
        <small>The app uses them to know this account in the next statement.</small>
      </label>
      <div class="seg seg3">
        {Object.entries(KINDS).map(([k, l]) => (
          <button key={k} class={f.kind === k ? 'on md' : ''} onClick={() => setF((x) => ({ ...x, kind: k }))}>
            {l}
          </button>
        ))}
      </div>
      {editing && group === 'jacquard' && f.kind === 'od' && loans.length > 0 && (
        <label class="f">
          Its CC / OD loan in the P&L
          <select value={f.loan || ''} onChange={(e) => setF((x) => ({ ...x, loan: e.target.value }))}>
            <option value="">Not linked</option>
            {loans.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
          <small>Linked, the Loans tab takes the amount used from the last statement and each month’s interest from its Loan interest rows: no typing.</small>
        </label>
      )}
      {!editing && (
        <>
          <div class="small muted" style="margin-bottom:4px">Whose account</div>
          <div class="seg seg3">
            {visible.map((g) => (
              <button key={g} class={grp === g ? 'on md' : ''} onClick={() => setGrp(g)}>
                {GROUP_NAMES[g]}
              </button>
            ))}
          </div>
        </>
      )}
      <button class="btn" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : editing ? 'Save' : 'Add the account'}
      </button>
      {onCancel && (
        <button class="linkbtn" style="display:block" onClick={onCancel}>
          ‹ Back
        </button>
      )}
    </div>
  );
}

// The statement a passbook row came from, with its file when it is kept in Google Drive.
function StatementOf({ ctx, group, upId }) {
  const driveUrl = useDriveUrl();
  const [up, setUp] = useState(null);
  useEffect(() => backend.watchDoc(['bank', group, 'uploads', upId], (st) => setUp(st.data ? { id: upId, ...st.data } : null)), [group, upId]);
  if (!up) return null;
  const kept = up.drive && up.drive.state === 'kept';
  return (
    <div class="partyline small" style="margin-bottom:10px">
      <span class="grow muted">From {up.file || 'a statement'}</span>
      {kept ? (
        <button class="btn small alt" onClick={() => giveFile(ctx, driveUrl, group, up)}>📄 Get the statement</button>
      ) : (
        <span class="muted">{up.drive ? 'file on its way' : 'file not kept'}</span>
      )}
    </div>
  );
}

// ＋ Keep a file: a contract note, broker ledger, P&L statement or loan letter kept with the account,
// without reading rows from it.
function KeepFileSheet({ ctx, group, acct, account, onClose }) {
  const driveUrl = useDriveUrl();
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);
  async function pick(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (f.size > MAX_FILE) return ctx.toast('That file is bigger than 10 MB.');
    setPicked({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
  }
  async function keep() {
    setBusy(true);
    try {
      const { id, done } = bank.keepFile(group, { acct, file: picked.name, email: ctx.access.email, today: todayIST() }, ctx.name);
      await queueBankFile({ group, upId: id, groupName: GROUP_NAMES[group], accountName: account.name, name: picked.name, bytes: picked.bytes });
      onClose();
      await done;
      const r = await sendFiles(ctx, driveUrl);
      ctx.toast(r.error ? 'Kept on this phone for now: ' + fileErrorText(r.error) : 'Kept in Google Drive.');
    } catch (e) {
      setBusy(false);
      ctx.toast(errorText(e));
    }
  }
  return (
    <Sheet title={'Keep a file · ' + account.name} onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">For papers that aren't statements: broker contract notes, ledgers, P&L statements, loan letters. The file is kept in Google Drive with this account; no rows are read from it.</p>
      <label class="btn filebtn alt">
        {picked ? picked.name : 'Choose the file'}
        <input type="file" onChange={pick} />
      </label>
      {picked && <button class="btn" disabled={busy} style="margin-top:10px" onClick={keep}>Keep it</button>}
    </Sheet>
  );
}

// ---- Uploads (and undo), old names, categories, PDF passwords ----

function UploadsSheet({ ctx, visible, gd, acct, onClose }) {
  const [lists, setLists] = useState({});
  const [sure, setSure] = useState('');
  const driveUrl = useDriveUrl();
  const waiting = useWaitingBank();
  useEffect(() => {
    const offs = visible.map((g) => bank.watchUploads(g, (s) => setLists((x) => ({ ...x, [g]: s.items || [] }))));
    return () => offs.forEach((f) => f());
  }, [visible.join(',')]);
  const items = visible
    .flatMap((g) => (lists[g] || []).map((u) => ({ ...u, group: g })))
    .filter((u) => !acct || u.acct === acct)
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  async function undo(u) {
    if (sure !== u.id) return setSure(u.id);
    setSure('');
    const account = gd(u.group).accounts && gd(u.group).accounts[u.acct];
    try {
      if (u.kind === 'file') {
        await bank.removeFile(u.group, u, ctx.name);
        ctx.toast('Removed.');
      } else {
        await bank.undoUpload(u.group, u, account, ctx.name);
        ctx.toast('Taken back: ' + u.added + ' rows.');
      }
      binBankFile(driveUrl, u.group, u);
    } catch (e) {
      ctx.toast(errorText(e));
    }
  }
  return (
    <Sheet title="Statements and uploads" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">📄 gets the file itself from Google Drive, to open, share or save. Statements uploaded before files were kept: upload them again to keep the file (no rows are doubled).</p>
      {visible.some((g) => bankCan(ctx, g, 'delete')) && (
        <p class="small muted">Undo takes back the rows an upload added (for example, a statement put on the wrong account), and bins its file. Rows it found already saved stay.</p>
      )}
      {!items.length && <div class="empty">No uploads yet.</div>}
      {items.map((u) => {
        const a = (gd(u.group).accounts || {})[u.acct] || {};
        return (
          <div class="uprow" key={u.id}>
            <div class="grow">
              <b>{a.name || 'Account'}</b>
              <div class="small muted">
                {u.kind === 'file' ? 'Kept file, ' + prettyDate(u.from) : prettyDate(u.from) + ' – ' + prettyDate(u.to) + ' · ' + u.added + ' new' + (u.skipped ? ', ' + u.skipped + ' already there' : '')}
              </div>
              <div class="small muted">
                {u.file} · {u.by}
                {u.at ? ', ' + prettyDate(dateOfMs(u.at)) + ' ' + timeIST(u.at) : ''}
              </div>
            </div>
            {u.drive && u.drive.state === 'kept' && (
              <button class="btn small alt" aria-label={'Get the file ' + u.file} onClick={() => giveFile(ctx, driveUrl, u.group, u)}>📄</button>
            )}
            {u.drive && u.drive.state !== 'kept' && <span class="small muted" title="The file is on its way to Google Drive">{waiting.includes(u.id) ? '⏳' : '…'}</span>}
            {(u.added > 0 || u.kind === 'file') && bankCan(ctx, u.group, 'delete') && (
              <button class={'btn small ' + (sure === u.id ? 'danger' : 'alt')} onClick={() => undo(u)}>
                {sure === u.id ? (u.kind === 'file' ? 'Remove?' : 'Undo?') : u.kind === 'file' ? 'Remove' : 'Undo'}
              </button>
            )}
          </div>
        );
      })}
    </Sheet>
  );
}

// name_mapping.json from the old Vyapar software: { "bank remark": "Party", ... }.
function ImportNamesSheet({ ctx, visible, gd, onClose }) {
  const [map, setMap] = useState(null);
  const [grp, setGrp] = useState(visible[0]);
  const [err, setErr] = useState('');
  async function pick(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setErr('');
    try {
      const data = JSON.parse(await f.text());
      const flat = findMapping(data);
      const out = {};
      for (const [remark, party] of Object.entries(flat)) {
        const k = normText(remark);
        const p = String(party || '').trim().slice(0, 60);
        if (k && p && !out[k]) out[k] = p;
      }
      if (!Object.keys(out).length) throw new Error('empty');
      setMap(out);
    } catch (x) {
      setErr('This file has no remark → name list in it. Choose name_mapping.json from the old software’s folder.');
    }
  }
  const have = (gd(grp).names) || {};
  const fresh = map ? Object.keys(map).filter((k) => !have[k]).length : 0;
  async function save() {
    try {
      const add = {};
      for (const [k, p] of Object.entries(map)) if (!have[k]) add[k] = p;
      await bank.importNames(grp, add, ctx.name);
      ctx.toast('Brought ' + Object.keys(add).length + ' names in.');
      onClose();
    } catch (e) {
      ctx.toast(errorText(e));
    }
  }
  return (
    <Sheet title="Names from the old software" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">Choose name_mapping.json from the old software’s folder (E:\vyapaar automation). Its remarks and names come in, so most rows are named from day one.</p>
      {!map && (
        <label class="btn filebtn">
          Choose name_mapping.json
          <input type="file" accept=".json,application/json" onChange={pick} />
        </label>
      )}
      {err && <p class="small out">{err}</p>}
      {map && (
        <>
          <p>
            <b>{Object.keys(map).length}</b> names found · {fresh} new for {GROUP_NAMES[grp]}
          </p>
          <div class="seg seg3">
            {visible.map((g) => (
              <button key={g} class={grp === g ? 'on md' : ''} onClick={() => setGrp(g)}>
                {GROUP_NAMES[g]}
              </button>
            ))}
          </div>
          <button class="btn" disabled={!fresh} onClick={save}>
            Bring {fresh} names in
          </button>
        </>
      )}
    </Sheet>
  );
}

// The biggest { text: text } list in the file (the old software kept one per account).
export function findMapping(data) {
  let best = {};
  const walk = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 4) return;
    if (Array.isArray(v)) {
      const fromList = {};
      for (const x of v) {
        if (x && typeof x === 'object' && !Array.isArray(x)) {
          const remark = x.remark || x.remarks || x.Remarks || x.text;
          const name = x.name || x.party || x.Name || x.assigned_name;
          if (typeof remark === 'string' && typeof name === 'string') fromList[remark] = name;
        }
      }
      if (Object.keys(fromList).length > Object.keys(best).length) best = fromList;
      v.forEach((x) => walk(x, depth + 1));
      return;
    }
    const strings = Object.entries(v).filter(([, x]) => typeof x === 'string');
    if (strings.length > Object.keys(best).length && strings.length >= Object.keys(v).length / 2) best = Object.fromEntries(strings);
    Object.values(v).forEach((x) => walk(x, depth + 1));
  };
  walk(data, 0);
  return best;
}

function CategoriesSheet({ ctx, visible, gd, onClose }) {
  const [grp, setGrp] = useState(visible[0]);
  return (
    <Sheet title="Categories" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">Money out and money in are expenses and income; moves (cash, your own accounts, trading, card payments) are neither. Tap a row in a passbook to set its category.</p>
      <div class="seg seg3">
        {visible.map((g) => (
          <button key={g} class={grp === g ? 'on md' : ''} onClick={() => setGrp(g)}>
            {GROUP_NAMES[g]}
          </button>
        ))}
      </div>
      <CatChips ctx={ctx} group={grp} g={gd(grp)} value="" side="out" onPick={() => {}} readOnly={!bankCan(ctx, grp, 'edit')} />
    </Sheet>
  );
}

function PasswordsSheet({ ctx, onClose }) {
  const [n, setN] = useState(savedPasswords().length);
  return (
    <Sheet title="PDF passwords" onClose={onClose}>
      <p style="margin-top:0">
        {n ? n + (n === 1 ? ' password is' : ' passwords are') + ' remembered on this phone.' : 'No passwords are remembered on this phone.'}
      </p>
      <p class="small muted">They are tried by themselves when a PDF has a password. They stay on this phone and are never sent anywhere.</p>
      {n > 0 && (
        <button
          class="btn danger"
          onClick={() => {
            try {
              localStorage.removeItem(PW_KEY);
            } catch (e) {
              /* nothing to forget */
            }
            setN(0);
            ctx.toast('Forgotten.');
          }}
        >
          Forget them
        </button>
      )}
    </Sheet>
  );
}

// ---- Excel ----

async function downloadMonths(ctx, account, group, months, rows, g) {
  const head = ['Date', 'Value date', 'Remarks', 'Ref', 'Party', 'Category', 'Debit', 'Credit', 'Balance'];
  const body = rows.map((r) => {
    const v = rowView(r, g);
    return [r.date, r.vdate || '', r.text, r.ref || '', v.party, v.cat + (v.guessed ? ' (guess)' : ''), r.dr ? r.dr / 100 : '', r.cr ? r.cr / 100 : '', r.bal != null ? r.bal / 100 : ''];
  });
  const bytes = buildXlsx([{ name: account.name, widths: [11, 11, 60, 14, 24, 18, 13, 13, 14], money: [6, 7, 8], rows: [head.map((h) => ({ v: h, bold: true })), ...body] }]);
  const label = months.length === 1 ? monthLabel(months[0]) : 'all months';
  await shareOrDownload(bytes, account.name.replace(/[^A-Za-z0-9 _.-]/g, '') + ' ' + label + '.xlsx', XLSX_MIME);
  void group;
  void ctx;
}

async function downloadAll(ctx, account, group, g) {
  ctx.toast('Gathering the months…');
  const end = monthKey((account.last && account.last.date) || ctx.today);
  const rows = [];
  let empty = 0;
  for (let i = 0, m = end; i < 36 && empty < 4; i++, m = shiftMonth(m, -1)) {
    const doc = await bank.readMonth(group, account.id, m);
    const list = docRows(doc);
    if (list.length) {
      rows.unshift(...list);
      empty = 0;
    } else empty += 1;
  }
  if (!rows.length) return ctx.toast('No rows yet.');
  await downloadMonths(ctx, account, group, ['all'], rows, g);
}
