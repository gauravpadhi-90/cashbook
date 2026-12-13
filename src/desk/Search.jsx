// The search in the web app's top bar: type part of a page, worker or loom name and press Enter.
// Ctrl+K or / jumps into it from anywhere on the page.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { searchList } from '../lib/deskHome.js';

const typing = (el) => el && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));

export function SearchBox({ entries, onPick }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const input = useRef(null);
  const results = useMemo(() => searchList(entries, q, 9), [entries, q]);

  useEffect(() => {
    const key = (e) => {
      const k = e.key.toLowerCase();
      if (((e.ctrlKey || e.metaKey) && k === 'k') || (k === '/' && !typing(e.target))) {
        e.preventDefault();
        if (input.current) input.current.focus();
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  const pick = (r) => {
    setQ('');
    setOpen(false);
    setSel(0);
    if (input.current) input.current.blur();
    onPick(r);
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((s) => Math.min(results.length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter') {
      if (results[sel]) pick(results[sel]);
    } else if (e.key === 'Escape') {
      setQ('');
      setOpen(false);
      e.currentTarget.blur();
    }
  };

  return (
    <div class={'search' + (open && q ? ' open' : '')}>
      <span class="s-ic">🔍</span>
      <input
        ref={input}
        value={q}
        placeholder="Search a page, worker, loom, challan or party"
        aria-label="Search"
        onInput={(e) => {
          setQ(e.currentTarget.value);
          setSel(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKey}
      />
      {!q && <kbd>Ctrl K</kbd>}
      {open && q && (
        <div class="sres" role="listbox">
          {!results.length && <div class="sr-none">Nothing found for “{q}”</div>}
          {results.map((r, i) => (
            <button
              key={r.kind + r.id}
              class={'sr' + (i === sel ? ' on' : '')}
              role="option"
              aria-selected={i === sel ? 'true' : 'false'}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(r);
              }}
              onMouseEnter={() => setSel(i)}
            >
              <span class="sr-ic">{r.icon}</span>
              <span class="grow">{r.label}</span>
              <small>{r.sub}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
