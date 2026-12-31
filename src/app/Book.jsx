import { useMemo, useState } from 'preact/hooks';
import { rupees, dayFlow, closingOn, openingOn, sortEntries, isCounted } from '../lib/ledger.js';
import { addDays, dayShort, shortDate } from '../lib/dates.js';
import { EntryRow, Menu, MenuItem } from './ui.jsx';
import { EntryForm } from './EntryForm.jsx';
import { Search } from './Search.jsx';
import { BookList } from './BookList.jsx';
import { inDesk } from './desk.js';
import { SupCashCard } from './SupCash.jsx';

export function Book({ ctx }) {
  const { data, today } = ctx;
  const { entries, settings, days } = data;
  const [date, setDate] = useState(today);
  const [form, setForm] = useState(null); // null | {} (new) | { entry }
  const [searching, setSearching] = useState(false);
  const [view, setView] = useState('day');
  const [openId, setOpenId] = useState('');
  // The web app's wide screen: the entry form stays open on the left (a new one after each save).
  const [fresh, setFresh] = useState(0);
  const side = inDesk && view === 'day';

  const list = useMemo(() => sortEntries(entries.filter((e) => e.date === date)), [entries, date]);
  const flow = dayFlow(entries, date);
  const opening = openingOn(entries, settings, date);
  const closing = closingOn(entries, settings, date);
  const counted = isCounted(days, date);
  const recorded = days[date];
  const changed = counted && recorded.expected !== closing;
  const atStart = date <= settings.startDate;

  const menus = { openId, setOpenId };
  const viewMenu = (
    <Menu id="view" {...menus} label={view === 'list' ? 'List' : 'Day'} ariaLabel="View">
      <MenuItem checked={view === 'day'} onSelect={() => setView('day')}>Day view</MenuItem>
      <MenuItem checked={view === 'list'} onSelect={() => setView('list')}>List view</MenuItem>
    </Menu>
  );
  const addBtn = ctx.can('add') ? (
    <button class="menu-btn add" aria-label="Add entry" onClick={() => { setOpenId(''); setForm({}); }}>＋</button>
  ) : null;
  const sheets = (
    <>
      {searching && (
        <Search
          ctx={ctx}
          onClose={() => setSearching(false)}
          onOpen={(e) => {
            setSearching(false);
            setForm({ entry: e });
          }}
        />
      )}
      {form && !side && (
        <EntryForm
          key={form.entry ? form.entry.id : 'new'}
          ctx={ctx}
          entry={form.entry}
          date={form.entry ? form.entry.date : view === 'list' ? today : date}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );

  if (view === 'list') {
    return (
      <div class="page">
        <BookList ctx={ctx} menus={menus} viewMenu={viewMenu} addBtn={addBtn} onEdit={(e) => setForm({ entry: e })} onSearch={() => setSearching(true)} />
        {sheets}
      </div>
    );
  }

  const formSide = side ? (
    <div class="dleft">
      {form && form.entry ? (
        <EntryForm key={form.entry.id} ctx={ctx} entry={form.entry} date={form.entry.date} inline onClose={() => setForm(null)} />
      ) : ctx.can('add') ? (
        <EntryForm key={'new' + fresh + date} ctx={ctx} date={date} inline onClose={() => setFresh(fresh + 1)} />
      ) : (
        <div class="card muted">This login can see the book but can't add entries.</div>
      )}
    </div>
  ) : null;

  return (
    <div class={'page' + (side ? ' dwide dsplit' : '')}>
      {formSide}
      <div class={side ? 'dright' : undefined}>
      <div class="menubar">
        {viewMenu}
        <button class="menu-btn" disabled={atStart} onClick={() => setDate(addDays(date, -1))} aria-label="Previous day">‹</button>
        <div class="menu-date">{date === today ? 'Today, ' + shortDate(date) : dayShort(date)}</div>
        <button class="menu-btn" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} aria-label="Next day">›</button>
        <Menu id="more" {...menus} icon="⋯" align="right" ariaLabel="More">
          <MenuItem onSelect={() => setSearching(true)}>🔍 Search entries</MenuItem>
          {date !== today && <MenuItem onSelect={() => setDate(today)}>📅 Go to today</MenuItem>}
        </Menu>
        {!side && addBtn}
      </div>

      <div class="card">
        <div class="closing">
          <div class="small muted">Closing balance</div>
          <div class={'big' + (closing < 0 ? ' neg' : '')}>{rupees(closing)}</div>
          <div style="margin-top:6px">
            {counted ? (
              <span class={'chip ' + (recorded.difference === 0 ? 'ok' : 'warn')}>
                Counted ✓ {recorded.difference === 0 ? 'matched' : 'difference ' + rupees(recorded.difference, { sign: true })}
              </span>
            ) : (
              <span class="chip bad">{date === today ? 'Not counted yet' : 'Not counted'}</span>
            )}
            {changed && <div class="small muted" style="margin-top:6px">Entries changed after the count (it showed {rupees(recorded.expected)}).</div>}
          </div>
        </div>
        <div class="sum">
          <div><div class="k">Opening</div><div class="v">{rupees(opening)}</div></div>
          <div><div class="k">Cash in</div><div class="v in">{rupees(flow.cashIn)}</div></div>
          <div><div class="k">Cash out</div><div class="v out">{rupees(flow.cashOut)}</div></div>
        </div>
      </div>

      {closing < 0 && <div class="warn">⚠️ The book shows less than zero cash. A cash-in entry may be missing.</div>}

      <div class="card">
        {list.length === 0 && <div class="empty">No entries on this day.</div>}
        {list.map((e) => <EntryRow key={e.id} e={e} onOpen={(x) => setForm({ entry: x })} />)}
        {recorded && recorded.noExpense && <div class="small muted" style="padding-top:8px">No cash expense that day (confirmed).</div>}
      </div>
      <SupCashCard ctx={ctx} />
      </div>

      {sheets}
    </div>
  );
}
