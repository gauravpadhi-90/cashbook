import { useMemo, useState } from 'preact/hooks';
import { searchEntries } from '../lib/ledger.js';
import { Sheet, EntryRow } from './ui.jsx';

export function Search({ ctx, onClose, onOpen }) {
  const [q, setQ] = useState('');
  const hits = useMemo(() => searchEntries(ctx.data.entries, q), [ctx.data.entries, q]);
  return (
    <Sheet title="Search entries" onClose={onClose}>
      <input class="plain" style="width:100%" placeholder="Category, note, name or amount" value={q} onInput={(e) => setQ(e.target.value)} autofocus />
      <div class="card" style="margin-top:12px">
        {!q.trim() && <div class="empty">Type to search every entry of this unit.</div>}
        {q.trim() && hits.length === 0 && <div class="empty">Nothing found.</div>}
        {hits.map((e) => <EntryRow key={e.id} e={e} onOpen={onOpen} showDate />)}
      </div>
    </Sheet>
  );
}
