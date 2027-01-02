import { useEffect, useState, useRef } from 'preact/hooks';
import { todayIST, timeIST, shortDate } from '../lib/dates.js';
import { rupees, toPaise } from '../lib/ledger.js';

export function Loading({ text = 'Loading…' }) {
  return <div class="center muted" style="text-align:center">{text}</div>;
}

// inline: the same form drawn in the page (the web app's wide screens), not as a pop-up.
export function Sheet({ title, onClose, children, inline, onKeyDown }) {
  if (inline) {
    return (
      <div class="sheet inline" onKeyDown={onKeyDown}>
        <h2>
          <span>{title}</span>
          {onClose && <button class="x" onClick={onClose} aria-label="Close">×</button>}
        </h2>
        {children}
      </div>
    );
  }
  return (
    <div class="scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet">
        <h2>
          <span>{title}</span>
          <button class="x" onClick={onClose} aria-label="Close">×</button>
        </h2>
        {children}
      </div>
    </div>
  );
}

export function PhotoViewer({ src, onClose }) {
  return (
    <div class="viewer" onClick={onClose}>
      <img src={src} alt="Bill photo" />
      <button class="x viewer-x" aria-label="Close">×</button>
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState('');
  const timer = useRef(0);
  const show = (m) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(''), 3500);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return [msg ? <div class="toast">{msg}</div> : null, show];
}

// Today's India date; updates by itself when midnight passes.
export function useToday() {
  const [today, setToday] = useState(todayIST());
  useEffect(() => {
    const t = setInterval(() => setToday(todayIST()), 20000);
    return () => clearInterval(t);
  }, []);
  return today;
}

export function errorText(e) {
  const code = String((e && (e.code || e.message)) || '');
  if (code === 'not-today') return 'The count only works on the same day.';
  if (code === 'already-counted') return 'Today is already counted.';
  if (code.includes('photo-too-big')) return 'That photo is too big. Try another one.';
  if (code.includes('photo-unreadable')) return 'Could not open that photo.';
  if (code.includes('permission')) return 'Not saved: the database refused it. Check the safety rules.';
  return 'Could not save. Try again.';
}

// Changes show at once; if the database refuses one later, a message says so.
export function run(promise, toast, okText) {
  return Promise.resolve(promise)
    .then(() => okText && toast(okText))
    .catch((e) => toast(errorText(e)));
}

// The name of the person using this phone (one shared login, so each phone says who it is).
const NAME_KEY = 'cashbook-name';
export function storedName() {
  try {
    return localStorage.getItem(NAME_KEY) || '';
  } catch (e) {
    return '';
  }
}
export function storeName(n) {
  try {
    localStorage.setItem(NAME_KEY, n);
  } catch (e) {
    /* private mode: kept for this visit only */
  }
}

export function NamePicker({ current, onPick }) {
  const [other, setOther] = useState('');
  const pick = (n) => n.trim() && onPick(n.trim());
  return (
    <div>
      <div class="row" style="gap:8px;margin-bottom:10px">
        {['Gaurav', 'Dad'].map((n) => (
          <button key={n} class={'btn ' + (current === n ? '' : 'alt')} onClick={() => pick(n)}>{n}</button>
        ))}
      </div>
      <div class="row" style="gap:8px">
        <input class="grow plain" placeholder="Other name" value={other} onInput={(e) => setOther(e.target.value)} />
        <button class="btn small" disabled={!other.trim()} onClick={() => pick(other)}>Use</button>
      </div>
    </div>
  );
}

export function EntryRow({ e, onOpen, showDate }) {
  const when = e.addedAt || e.createdAt;
  return (
    <button class="entry" onClick={() => onOpen(e)}>
      <div class="grow">
        <div class="cat">
          {e.transferId ? '⇄ ' : ''}
          {e.category}
          {e.photo || e.hasBill ? ' 📎' : ''}
        </div>
        {e.note && <div class="small muted">{e.note}</div>}
        <div class="meta">
          {showDate ? shortDate(e.date) + ' · ' : ''}
          {when ? timeIST(when) : ''}
          {e.by ? ' · ' + e.by : ''}
          {e.editedAt ? ' · edited' : ''}
        </div>
      </div>
      <div class={'amt ' + e.type}>
        {e.type === 'in' ? '+' : '−'}
        {rupees(toPaise(e.amount))}
      </div>
    </button>
  );
}

// Hold (about half a second) to act; a normal tap or a scroll does nothing.
export function useLongPress(onLong, ms = 500) {
  const timer = useRef(0);
  const start = useRef(null);
  const fired = useRef(false);
  const clear = () => {
    clearTimeout(timer.current);
    timer.current = 0;
  };
  const begin = (x, y, payload) => {
    clear();
    fired.current = false;
    start.current = { x, y };
    timer.current = setTimeout(() => {
      timer.current = 0;
      fired.current = true;
      onLong(payload);
    }, ms);
  };
  const move = (x, y) => {
    if (start.current && (Math.abs(x - start.current.x) > 10 || Math.abs(y - start.current.y) > 10)) clear();
  };
  return (payload) => ({
    onTouchStart: (e) => begin(e.touches[0].clientX, e.touches[0].clientY, payload),
    onTouchMove: (e) => move(e.touches[0].clientX, e.touches[0].clientY),
    onTouchEnd: (e) => {
      clear();
      if (fired.current && e.cancelable) e.preventDefault();
    },
    onTouchCancel: clear,
    onMouseDown: (e) => e.button === 0 && begin(e.clientX, e.clientY, payload),
    onMouseMove: (e) => move(e.clientX, e.clientY),
    onMouseUp: clear,
    onMouseLeave: clear,
    onContextMenu: (e) => e.preventDefault(),
  });
}

// A menu bar menu, like File in desktop software: tap it and a list opens below.
// Only one menu is open at a time (openId / setOpenId are shared by the bar).
export function Menu({ id, openId, setOpenId, label, icon, highlight, align, ariaLabel, children }) {
  const open = openId === id;
  return (
    <div class="menu">
      <button
        class={'menu-btn' + (highlight ? ' hi' : '') + (open ? ' open' : '')}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpenId(open ? '' : id)}
      >
        {icon && <span aria-hidden="true">{icon}</span>}
        {label && <span class="lbl">{label}</span>}
        {label && <span class="caret" aria-hidden="true">▾</span>}
      </button>
      {open && (
        <>
          <div class="menu-scrim" onClick={() => setOpenId('')} />
          <div
            class={'menu-list' + (align === 'right' ? ' right' : '')}
            role="menu"
            onClick={(e) => {
              if (e.target.closest && e.target.closest('.menu-item')) setOpenId('');
            }}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
}

export function MenuItem({ checked, onSelect, children }) {
  return (
    <button class="menu-item" role="menuitem" onClick={onSelect}>
      <span class="chk" aria-hidden="true">{checked ? '✓' : ''}</span>
      <span class="grow">{children}</span>
    </button>
  );
}

export function MenuSep() {
  return <div class="menu-sep" />;
}

export function MenuNote({ label, value, cls }) {
  return (
    <div class="menu-note">
      <span>{label}</span>
      {value !== undefined && <b class={cls || ''}>{value}</b>}
    </div>
  );
}
