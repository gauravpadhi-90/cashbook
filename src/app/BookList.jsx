import { useMemo, useState } from 'preact/hooks';
import { UNITS, ledgerList, rupees, toPaise } from '../lib/ledger.js';
import { monthKey, shiftMonth, lastDayOfMonth, ddmm, ddmmyyyy, prettyDate, shortDate, timeIST } from '../lib/dates.js';
import { listWorkbook } from '../lib/report.js';
import { XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { useLongPress, Menu, MenuItem, MenuSep, MenuNote, Sheet } from './ui.jsx';

const num = (paise) => rupees(paise).replace('₹', '');
const PAGE = 300;
const TIP_KEY = 'cashbook-hold-tip-seen';

function tipSeen() {
  try {
    return localStorage.getItem(TIP_KEY) === '1';
  } catch (e) {
    return false;
  }
}

function periodFor(kind, today, custom) {
  if (kind === 'last') {
    const k = shiftMonth(monthKey(today), -1);
    return { from: k + '-01', to: lastDayOfMonth(k) };
  }
  if (kind === 'custom') return custom;
  return { from: monthKey(today) + '-01', to: today };
}

function CustomDates({ initial, min, max, onPick, onClose }) {
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const bad = !from || !to || from > to;
  return (
    <Sheet title="Custom dates" onClose={onClose}>
      <label class="f">From
        <input type="date" value={from} min={min} max={max} onInput={(e) => setFrom(e.target.value)} />
      </label>
      <label class="f">To
        <input type="date" value={to} min={min} max={max} onInput={(e) => setTo(e.target.value)} />
      </label>
      {bad && <p class="small muted">Choose a From date on or before the To date.</p>}
      <button class="btn" disabled={bad} onClick={() => onPick({ from, to })}>Show these dates</button>
    </Sheet>
  );
}

// The cash book as an accounting register: newest entry first, balance after every entry.
export function BookList({ ctx, menus, viewMenu, addBtn, onEdit, onSearch }) {
  const { unit, data, today, toast } = ctx;
  const [kind, setKind] = useState('this');
  const [custom, setCustom] = useState({ from: monthKey(today) + '-01', to: today });
  const [asking, setAsking] = useState(false);
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [tip, setTip] = useState(!tipSeen());

  const period = periodFor(kind, today, custom);
  const to = period.to > today ? today : period.to;
  const list = useMemo(
    () => ledgerList(data.entries, data.settings, { from: period.from, to, type, category }),
    [data.entries, data.settings, period.from, to, type, category]
  );
  const filtered = type !== 'all' || !!category;
  const cats = category && !list.categories.includes(category) ? list.categories.concat(category) : list.categories;

  const hideTip = () => {
    setTip(false);
    try {
      localStorage.setItem(TIP_KEY, '1');
    } catch (e) {
      /* private mode: fine */
    }
  };
  const hold = useLongPress((e) => {
    hideTip();
    onEdit(e);
  });

  const periodLabel = kind === 'this' ? 'This month' : kind === 'last' ? 'Last month' : shortDate(list.from) + '–' + shortDate(list.to);
  const typeWord = type === 'in' ? 'In' : type === 'out' ? 'Out' : '';
  const filterLabel = [typeWord, category].filter(Boolean).join(' · ') || 'Filter';

  function pickPeriod(k) {
    setKind(k);
    setLimit(PAGE);
  }

  function download() {
    try {
      const label = prettyDate(list.from) + ' to ' + prettyDate(list.to) + (filtered ? ' (filtered)' : '');
      const bytes = listWorkbook(list, UNITS[unit].name, label);
      shareOrDownload(bytes, 'Cashbook ' + UNITS[unit].short + ' ' + ddmmyyyy(list.from) + ' to ' + ddmmyyyy(list.to) + '.xlsx', XLSX_MIME);
    } catch (e) {
      toast('Could not make the Excel file.');
    }
  }

  return (
    <div>
      <div class="menubar">
        {viewMenu}
        <Menu id="period" {...menus} label={periodLabel} ariaLabel="Period">
          <MenuItem checked={kind === 'this'} onSelect={() => pickPeriod('this')}>This month</MenuItem>
          <MenuItem checked={kind === 'last'} onSelect={() => pickPeriod('last')}>Last month</MenuItem>
          <MenuItem checked={kind === 'custom'} onSelect={() => setAsking(true)}>Custom dates…</MenuItem>
        </Menu>
        <Menu id="filter" {...menus} label={filterLabel} highlight={filtered} ariaLabel="Filter">
          <MenuItem checked={type === 'all'} onSelect={() => setType('all')}>All entries</MenuItem>
          <MenuItem checked={type === 'in'} onSelect={() => setType('in')}>Cash in only</MenuItem>
          <MenuItem checked={type === 'out'} onSelect={() => setType('out')}>Cash out only</MenuItem>
          <MenuSep />
          <MenuItem checked={!category} onSelect={() => setCategory('')}>All categories</MenuItem>
          {cats.map((c) => (
            <MenuItem key={c} checked={category === c} onSelect={() => setCategory(c)}>{c}</MenuItem>
          ))}
        </Menu>
        <Menu id="more" {...menus} icon="⋯" align="right" ariaLabel="More">
          <MenuItem onSelect={download}>⬇️ Download Excel</MenuItem>
          <MenuItem onSelect={onSearch}>🔍 Search entries</MenuItem>
          <MenuSep />
          {!list.empty && (
            <>
              <MenuNote label={'Opening · ' + ddmm(list.from)} value={rupees(list.opening)} />
              <MenuNote label={filtered ? 'Cash in (shown)' : 'Cash in'} value={rupees(list.totalIn)} cls="in" />
              <MenuNote label={filtered ? 'Cash out (shown)' : 'Cash out'} value={rupees(list.totalOut)} cls="out" />
              <MenuNote label={'Closing · ' + ddmm(list.to)} value={rupees(list.closing)} cls={list.closing < 0 ? 'out' : ''} />
              <MenuSep />
            </>
          )}
          <MenuNote label="Hold an entry to edit it." />
        </Menu>
        {addBtn}
      </div>

      {tip && (
        <div class="tip">
          <span>Hold an entry to edit it.</span>
          <button class="btn small alt" onClick={hideTip}>OK</button>
        </div>
      )}

      {list.empty ? (
        <div class="card empty">This period is before the cashbook started.</div>
      ) : (
        <table class="ledger">
          <thead>
            <tr><th>Date</th><th>Particulars</th><th>In</th><th>Out</th><th>Balance</th></tr>
          </thead>
          <tbody>
            <tr class="bal"><td>{ddmm(list.to)}</td><td>Closing balance</td><td></td><td></td><td class={list.closing < 0 ? 'neg' : ''}>{num(list.closing)}</td></tr>
            {list.rows.slice(0, limit).map(({ entry: e, balance }) => (
              <tr key={e.id} class="hold" {...hold(e)}>
                <td>{ddmm(e.date)}</td>
                <td>
                  <div class="part">{e.transferId ? '⇄ ' : ''}{e.category}{e.photo || e.hasBill ? ' 📎' : ''}</div>
                  {e.note && <div class="sub">{e.note}</div>}
                  <div class="sub">{timeIST(e.addedAt || e.createdAt)}{e.by ? ' · ' + e.by : ''}{e.editedAt ? ' · edited' : ''}</div>
                </td>
                <td class="in">{e.type === 'in' ? num(toPaise(e.amount)) : ''}</td>
                <td class="out">{e.type === 'out' ? num(toPaise(e.amount)) : ''}</td>
                <td class={balance < 0 ? 'neg' : ''}>{num(balance)}</td>
              </tr>
            ))}
            {list.rows.length > limit && (
              <tr><td colSpan={5} style="text-align:center"><button class="btn small alt" onClick={() => setLimit(limit + PAGE)}>Show older entries</button></td></tr>
            )}
            {list.rows.length === 0 && <tr><td colSpan={5} class="none">No entries in this period.</td></tr>}
            <tr class="bal"><td>{ddmm(list.from)}</td><td>Opening balance</td><td></td><td></td><td>{num(list.opening)}</td></tr>
            <tr class="tot"><td></td><td>Total{filtered ? ' (shown)' : ''}</td><td class="in">{num(list.totalIn)}</td><td class="out">{num(list.totalOut)}</td><td></td></tr>
          </tbody>
        </table>
      )}

      {asking && (
        <CustomDates
          initial={custom}
          min={data.settings.startDate}
          max={today}
          onClose={() => setAsking(false)}
          onPick={(r) => {
            setCustom(r);
            setKind('custom');
            setLimit(PAGE);
            setAsking(false);
          }}
        />
      )}
    </div>
  );
}
