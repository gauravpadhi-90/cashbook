import { DesignChangeNote } from './DesignChange.jsx';
import { readingJump } from '../lib/reading.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sal, beamStore } from './store.js';
import { currentBeams, machineBeams, hasBeams } from '../lib/beams.js';
import { cellChange } from '../store/salaryActions.js';
import { monthKey, shiftMonth, monthLabel, monthDays, shortDate, ddmmyyyy } from '../lib/dates.js';
import {
  sortByName, sheetColumns, sheetTotals, attendanceTotals, presentText, designMarks, designOn,
  parseMeters, meterText, meterValue, productionMonth, readingUse,
} from '../lib/salary.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';
import { Menu, MenuItem, MenuSep, Sheet, errorText } from '../app/ui.jsx';
import { changeKind, NOT_ALLOWED } from '../lib/access.js';
import { boxValue } from '../lib/salary.js';
import { inDesk } from '../app/desk.js';

// The salary sheet, laid out like the folding register: one page per machine, dates down the side
// (1–15, total, 16 to the month's end, total), the machine's workers across the top.
// Also a Staff attendance page and an All machines production page.
// mode="meter" (the Meter tab): only the Meter reading page, where the DGVCL reading is typed each
// morning for the P&L app's electricity.

const PAGE_KEY = 'salary-sheet-page';
const HIDE_KEY = 'salary-sheet-hidden';
const ATT = { P: 'Present', H: 'Half day', A: 'Absent' };
const fmtUnits = (n) => (Math.round(Number(n) * 10) / 10).toLocaleString('en-IN');
const r2 = (n) => Math.round(n * 100) / 100;
// One box of one date: where it waits while it uploads.
const boxKey = (date, box) => date + '|' + box.kind + '|' + (box.kind === 'att' || box.kind === 'pwr' ? '' : box.machineId) + '|' + (box.workerId || '');
const boxOf = (col, onMachine) => {
  if (col.kind === 'pwr') return { kind: 'pwr' };
  if (col.kind === 'att') return { kind: 'att', workerId: col.workerId };
  return { kind: col.kind, machineId: onMachine, workerId: col.workerId };
};
const READING = { key: 'r', kind: 'pwr', label: 'DGVCL reading' };
// "16:45" on a date (IST) and back.
const clockMs = (date, clock) => (/^\d{2}:\d{2}$/.test(clock || '') ? Date.parse(date + 'T' + clock + ':00+05:30') : 0);
const msClock = (ms) => new Date(ms + 330 * 60000).toISOString().slice(11, 16);
const m2 = (v) => (v ? String(r2(v)) : '');

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}
function keep(key, v) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch (e) {
    // private browsing: the choice just isn't remembered
  }
}

export function SheetView({ ctx, mode }) {
  const { data, today, toast, name, owner } = ctx;
  // The phone's language (the English words are the keys; lib/i18n.js SCREEN_WORDS).
  const tr = ctx.t || ((k, v) => (v ? Object.entries(v).reduce((s, [a, b]) => s.split('{' + a + '}').join(String(b)), k) : k));
  const attWord = (k) => tr(ATT[k]);
  const meterOnly = mode === 'meter';
  const designNames = ctx.designNames || {};
  const thisMonth = monthKey(today);

  const names = useMemo(() => {
    const o = {};
    for (const w of data.workerList) o[w.id] = w.name;
    return o;
  }, [data.workerList]);
  const mnames = useMemo(() => {
    const o = {};
    for (const m of data.machineList) o[m.id] = m.name;
    return o;
  }, [data.machineList]);
  const machineList = useMemo(() => sortByName(data.machineList.filter((m) => m.active !== false)), [data.machineList]);
  const meterWorkers = sortByName(data.workerList.filter((w) => w.active !== false && w.kind === 'meter'));

  const [month, setMonth] = useState(thisMonth);

  // Boxes typed but not yet confirmed by Firebase. They show at once and count in the totals;
  // a box leaves this list when Firebase confirms it (or refuses it: then it goes back).
  const [pending, setPending] = useState({}); // boxKey → { date, box, value, seq }
  const seq = useRef(0);
  const days = useMemo(() => {
    const list = Object.values(pending).sort((a, b) => a.seq - b.seq);
    if (!list.length) return data.days;
    const out = { ...data.days };
    for (const p of list) out[p.date] = cellChange(out[p.date] || null, p.box, p.value).after;
    return out;
  }, [data.days, pending]);
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  const [flash, setFlash] = useState(''); // 'saved' | 'error', shown for a moment
  const flashTimer = useRef(0);
  const showFlash = (f) => {
    clearTimeout(flashTimer.current);
    setFlash(f);
    flashTimer.current = setTimeout(() => setFlash(''), f === 'error' ? 6000 : 2500);
  };
  useEffect(() => {
    const on = () => setOnline(navigator.onLine !== false);
    addEventListener('online', on);
    addEventListener('offline', on);
    return () => {
      removeEventListener('online', on);
      removeEventListener('offline', on);
      clearTimeout(flashTimer.current);
    };
  }, []);
  const waiting = Object.keys(pending).length;
  const syncText = waiting
    ? online
      ? tr('Saving {n}…', { n: waiting })
      : tr('Offline · {n} waiting', { n: waiting })
    : flash === 'saved'
      ? tr('Saved ✓')
      : flash === 'error'
        ? tr('Not saved')
        : '';
  const syncCls = waiting ? (online ? 'saving' : 'offline') : flash;

  const att = useMemo(() => attendanceTotals(days, month), [days, month]);
  const staff = sortByName(data.workerList.filter((w) => w.kind !== 'meter' && (w.active !== false || att.h1[w.id] || att.h2[w.id])));
  const pages = meterOnly ? ['power'] : machineList.map((m) => 'm:' + m.id).concat(staff.length ? ['staff'] : [], ['prod']);

  const [pageWanted, setPageWanted] = useState(() => (meterOnly ? 'power' : load(PAGE_KEY, '')));
  const page = pages.includes(pageWanted) ? pageWanted : pages[0];
  const mid = page.startsWith('m:') ? page.slice(2) : null;
  const machine = mid ? data.machines[mid] : null;
  const pageName = (pg) => (pg === 'staff' ? tr('Staff') : pg === 'prod' ? tr('All machines') : pg === 'power' ? tr('Meter reading') : mnames[pg.slice(2)] || tr('Machine'));

  const [openId, setOpenId] = useState('');
  const menus = { openId, setOpenId };
  const [sel, setSel] = useState(null); // { date, key }
  const [buf, setBuf] = useState('');
  // The time the DGVCL meter was read (22 Dec 2026): kept with the reading, so the units go by the hour.
  const [readClock, setReadClock] = useState('');
  const [fresh, setFresh] = useState(true); // nothing typed yet: the next number replaces the box
  const [sheet, setSheet] = useState(null);
  const [beamMeters, setBeamMeters] = useState('');
  const [beamSlot, setBeamSlot] = useState(0);
  const [beamBusy, setBeamBusy] = useState(false);
  const [extra, setExtra] = useState({}); // columns added on this phone that have no entries yet
  const [hidden, setHidden] = useState(() => load(HIDE_KEY, {}));
  const [incW, setIncW] = useState('');
  const [incReason, setIncReason] = useState('');
  const [reasonDraft, setReasonDraft] = useState('');
  const [jump, setJump] = useState(0);
  const [tabsH, setTabsH] = useState(64);
  const [padH, setPadH] = useState(300);
  const scroller = useRef(null);
  const padRef = useRef(null);

  const rawOf = (date, onMachine, col) => {
    const day = days[date];
    if (!day) return undefined;
    if (col.kind === 'm') return ((day.meters || {})[onMachine] || {})[col.workerId];
    if (col.kind === 'inc') {
      const inc = (day.incentive || {})[col.workerId];
      return inc && inc.machineId === onMachine ? inc.meters : undefined;
    }
    if (col.kind === 'pwr') return day.reading;
    return (day.attendance || {})[col.workerId];
  };
  // The latest reading before a date (to catch a typo: a reading lower than the one before it).
  const savedReadAt = (date) => Number(days[date] && days[date].checks && days[date].checks.readingAt) || 0;
  const readingBefore = (date) => {
    let found = null;
    for (const [d, day] of Object.entries(days)) {
      if (d < date && day && typeof day.reading === 'number' && (!found || d > found.date)) found = { date: d, r: day.reading };
    }
    return found;
  };

  // The columns of any page: workers who ran the machine (and its regular workers), added columns,
  // then incentive columns. Staff page: one column per fixed-pay worker.
  function colsFor(pg) {
    if (pg === 'staff') return staff.map((w) => ({ key: 'a:' + w.id, kind: 'att', workerId: w.id, label: w.name }));
    if (pg === 'power') return [READING];
    if (!pg.startsWith('m:')) return [];
    const onMachine = pg.slice(2);
    const pm = onMachine + '|' + month;
    const sc = sheetColumns(days, onMachine, month, names);
    const t = sheetTotals(days, onMachine, month);
    const hid = new Set(hidden[pm] || []);
    const added = extra[pm] || [];
    const out = [];
    const seen = new Set();
    const push = (c) => {
      if (!seen.has(c.key)) {
        seen.add(c.key);
        out.push(c);
      }
    };
    for (const w of sc.workers) {
      const used = (t.h1[w] || 0) + (t.h2[w] || 0) > 0;
      if (used || !hid.has('m:' + w)) push({ key: 'm:' + w, kind: 'm', workerId: w, label: names[w] || '?' });
    }
    for (const c of added) if (c.kind === 'm') push({ key: 'm:' + c.workerId, kind: 'm', workerId: c.workerId, label: names[c.workerId] || '?' });
    for (const i of sc.incentive) push({ key: 'i:' + i.id, kind: 'inc', workerId: i.id, label: names[i.id] || '?', reason: i.reason });
    for (const c of added) if (c.kind === 'inc') push({ key: 'i:' + c.workerId, kind: 'inc', workerId: c.workerId, label: names[c.workerId] || '?', reason: c.reason });
    return out;
  }

  const cols = colsFor(page);
  const selCol = sel ? cols.find((c) => c.key === sel.key) : null;
  const tot = useMemo(() => (mid ? sheetTotals(days, mid, month) : null), [days, mid, month]);
  const use = useMemo(() => (page === 'power' ? readingUse(days, month) : {}), [days, month, page]);
  const marks = useMemo(() => (machine ? designMarks(machine, month) : {}), [machine, month]);
  const dname = (id) => (id && designNames[id] ? designNames[id].name : '');
  const lastDay = Number(monthDays(month).slice(-1)[0].slice(8));

  // ---- saving one box ----
  // The box shows the new value at once; Firebase saves it in the background.
  function saveBox(date, col, value, onMachine, at) {
    const before = days[date] || null; // includes boxes still uploading
    if (col.kind === 'inc' && value != null) {
      const other = before && before.incentive && before.incentive[col.workerId];
      if (other && other.machineId && other.machineId !== onMachine) {
        toast(tr('{name} already has incentive meters on {loom} on {date}.', { name: col.label, loom: mnames[other.machineId] || tr('another machine'), date: shortDate(date) }));
        return;
      }
    }
    const box = boxOf(col, onMachine);
    if (col.kind === 'inc') box.reason = col.reason;
    if (col.kind === 'pwr' && at) box.at = at;
    // Filling an empty box needs Add, changing a filled one Edit, emptying it Delete.
    const kind = changeKind(boxValue(before, box), value);
    if (kind && !ctx.can('sal_sheet', kind)) {
      toast(tr(NOT_ALLOWED[kind]));
      return;
    }
    const change = cellChange(before, box, value);
    const key = boxKey(date, box);
    const n = ++seq.current;
    setPending((p) => ({ ...p, [key]: { date, box, value, seq: n } }));
    const done = (err) => {
      setPending((p) => {
        if (!p[key] || p[key].seq !== n) return p;
        const rest = { ...p };
        delete rest[key];
        return rest;
      });
      if (err) {
        console.error('Sheet box not saved', err);
        showFlash('error');
        toast(errorText(err));
      } else showFlash('saved');
    };
    // Any error, even one before the save is sent, ends as "Not saved" with a message.
    Promise.resolve()
      .then(() => sal.saveCells({ items: [{ date, before, ...change }], workers: data.workers, machineNames: mnames, workerNames: names, by: name }))
      .then(() => done(null), done);
  }

  // Saves what was typed in the open box. False when it isn't a number the sheet can take.
  function commit() {
    if (!sel || !selCol || selCol.kind === 'att' || fresh) return true;
    if (selCol.kind === 'pwr') {
      const r = parseMeters(buf);
      if (!r.ok || buf.includes('+')) {
        toast(tr('Check the reading: {value}', { value: buf }));
        return false;
      }
      const at = clockMs(sel.date, readClock);
      if (meterText(rawOf(sel.date, null, selCol)) !== meterText(r.value)) saveBox(sel.date, selCol, r.value, null, at);
      else if (r.value != null && at && at !== savedReadAt(sel.date)) {
        // Only the time changed.
        sal.saveDayMark({ date: sel.date, patch: { checks: { readingAt: at } }, change: 'DGVCL reading time ' + readClock, by: name }).catch((e) => toast(errorText(e)));
      }
      return true;
    }
    const p = parseMeters(buf);
    if (!p.ok) {
      toast(tr('Check the meters: {value}', { value: buf }));
      return false;
    }
    if (meterText(rawOf(sel.date, mid, selCol)) !== meterText(p.value)) saveBox(sel.date, selCol, p.value, mid);
    return true;
  }
  const commitRef = useRef(commit);
  commitRef.current = commit;
  useEffect(() => () => commitRef.current(), []);

  function openCell(date, key, pg = page) {
    const col = colsFor(pg).find((c) => c.key === key);
    if (!col) return;
    setSel({ date, key });
    setBuf(col.kind === 'att' ? '' : meterText(rawOf(date, pg.startsWith('m:') ? pg.slice(2) : null, col)));
    if (col.kind === 'pwr') setReadClock(msClock(savedReadAt(date) || (date === today ? Date.now() : Date.parse(date + 'T09:00:00+05:30'))));
    setFresh(true);
  }
  const close = () => setSel(null);

  // ---- the Beam pessing key (the owner's ask, 31 Dec 2026) ----
  // On a machine's page, in a worker's box: that box and the boxes before it that day are the last
  // meters on the old beam; the ones after it go to the new beam. It saves the new beam's pessing (only
  // its meters asked; the office adds the beam no. and photo later) and marks the old beam beran.
  const beamsOk = !!(ctx.can && ctx.can('sal_beam', 'add')) && !ctx.beamsRefused && !!machine && hasBeams(machine) && !!data.beams;
  const canBeamKey = beamsOk && !!selCol && selCol.kind === 'm';
  const meterCols = cols.filter((c) => c.kind === 'm');
  // The beam changes marked on this page: date → { old: Set of worker ids }.
  const changes = useMemo(() => {
    const out = {};
    if (!mid) return out;
    for (const b of data.beams || []) {
      if (b.machineId !== mid || !b.date) continue;
      const o = (out[b.date] = out[b.date] || { pess: true, old: null, gada: false });
      if (b.cut && Array.isArray(b.cut.workers)) {
        o.old = new Set([...(o.old || []), ...b.cut.workers]);
        if (Number(b.slot) === 1) o.gada = true; // the Gada beam is slot 1, the Pattern beam slot 2
      }
    }
    return out;
  }, [data.beams, mid]);
  function openBeam() {
    if (!canBeamKey || !commit()) return;
    const i = meterCols.findIndex((c) => c.key === sel.key);
    setBeamMeters('');
    setSheet({ type: 'beam', date: sel.date, old: meterCols.slice(0, i + 1).map((c) => c.workerId), next: meterCols.slice(i + 1).map((c) => c.workerId) });
  }
  function done() {
    if (commit()) close();
  }

  function setPage(pg) {
    setPageWanted(pg);
    if (!meterOnly) keep(PAGE_KEY, pg);
  }
  function goPage(pg) {
    if (!commit()) return;
    close();
    setPage(pg);
  }
  function goMonth(mk) {
    if (!commit()) return;
    close();
    setMonth(mk);
    setJump((j) => j + 1);
  }
  const pageIndex = pages.indexOf(page);
  const nextMachine = () => {
    for (let i = pageIndex + 1; i < pages.length; i++) if (pages[i].startsWith('m:')) return pages[i];
    return null;
  };

  const editable = monthDays(month).filter((d) => d <= today);
  function move(dir) {
    if (!sel || !commit()) return;
    if (dir === 'down') {
      const i = editable.indexOf(sel.date);
      if (i >= 0 && i < editable.length - 1) openCell(editable[i + 1], sel.key);
      else close();
      return;
    }
    const i = cols.findIndex((c) => c.key === sel.key);
    if (i >= 0 && i < cols.length - 1) return openCell(sel.date, cols[i + 1].key);
    const np = mid ? nextMachine() : null;
    if (np) {
      const next = colsFor(np);
      setPage(np);
      if (next.length) return openCell(sel.date, next[0].key, np);
    }
    close();
  }

  function tapCell(date, col) {
    if (!ctx.canChange('sal_sheet')) return toast(tr('This login can see the sheet but not change it.'));
    if (date > today) return toast(tr("That date hasn't come yet."));
    if (sel && sel.date === date && sel.key === col.key) return;
    if (!commit()) return;
    openCell(date, col.key);
  }

  // Number pad: the first number replaces the box, + adds a second taka, ⌫ edits.
  function press(k) {
    const isReading = selCol && selCol.kind === 'pwr';
    let b = buf;
    if (k === 'clear') b = '';
    else if (k === 'back') b = buf.slice(0, -1);
    else if (k === '+') {
      if (isReading || !b || /[+.]$/.test(b)) return;
      b += '+';
    } else {
      if (fresh) b = '';
      const part = b.split('+').pop();
      if (k === '.') {
        if (part.includes('.')) return;
        b += part === '' ? '0.' : '.';
      } else {
        const [whole, frac] = part.split('.');
        if (frac !== undefined ? frac.length >= 2 : whole.length >= (isReading ? 7 : 3)) return;
        if (part === '0') b = b.slice(0, -1);
        b += k;
      }
    }
    setBuf(b);
    setFresh(false);
  }

  // Attendance: P, H or A saves at once and moves to the next person.
  function mark(v) {
    if (!sel || !selCol) return;
    if ((rawOf(sel.date, null, selCol) || null) !== v) saveBox(sel.date, selCol, v, null);
    const i = cols.findIndex((c) => c.key === sel.key);
    if (v && i >= 0 && i < cols.length - 1) openCell(sel.date, cols[i + 1].key);
  }

  // A keyboard (the web app on a computer, or one plugged into a phone) works like the number pad: numbers, + and . type,
  // Backspace deletes, Enter or ↓ goes down, Tab or → goes right (on to the next loom), ↑ and ←
  // go back, Esc closes the box; on the staff page P, H and A mark.
  function back(dir) {
    if (!sel || !commit()) return;
    if (dir === 'up') {
      const i = editable.indexOf(sel.date);
      if (i > 0) openCell(editable[i - 1], sel.key);
      return;
    }
    const i = cols.findIndex((c) => c.key === sel.key);
    if (i > 0) openCell(sel.date, cols[i - 1].key);
  }
  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (!sel || !selCol || e.ctrlKey || e.metaKey || e.altKey || sheet) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    const k = e.key;
    let used = true;
    if (k === 'Enter' || k === 'ArrowDown') move('down');
    else if ((k === 'Tab' && !e.shiftKey) || k === 'ArrowRight') move('right');
    else if (k === 'Tab' || k === 'ArrowLeft') back('left');
    else if (k === 'ArrowUp') back('up');
    else if (k === 'Escape') done();
    else if (selCol.kind === 'att') {
      const v = k.toUpperCase();
      if (v === 'P' || v === 'H' || v === 'A') mark(v);
      else if (k === 'Backspace' || k === 'Delete') mark(null);
      else used = false;
    } else if ((k === 'b' || k === 'B') && canBeamKey) openBeam();
    else if (/^[0-9]$/.test(k) || k === '.' || k === '+') press(k);
    else if (k === 'Backspace') press('back');
    else if (k === 'Delete') press('clear');
    else used = false;
    if (used) e.preventDefault();
  };
  // On phones too, for a keyboard plugged in by OTG (23 Dec 2026): the sheet has no typing box of
  // its own, so the keys come here.
  useEffect(() => {
    const h = (e) => keyRef.current && keyRef.current(e);
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }, []);

  // ---- columns and designs ----
  const pm = mid + '|' + month;
  function addColumn(col) {
    setExtra((x) => ({ ...x, [pm]: (x[pm] || []).filter((c) => !(c.kind === col.kind && c.workerId === col.workerId)).concat(col) }));
    if (col.kind === 'm' && (hidden[pm] || []).includes('m:' + col.workerId)) {
      const h = { ...hidden, [pm]: hidden[pm].filter((k) => k !== 'm:' + col.workerId) };
      setHidden(h);
      keep(HIDE_KEY, h);
    }
    setSheet(null);
    const date = month === thisMonth ? today : editable[0];
    if (date) {
      setSel({ date, key: (col.kind === 'inc' ? 'i:' : 'm:') + col.workerId });
      setBuf('');
      setFresh(true);
    }
  }
  function removeColumn(col) {
    setExtra((x) => ({ ...x, [pm]: (x[pm] || []).filter((c) => !(c.kind === col.kind && c.workerId === col.workerId)) }));
    if (col.kind === 'm') {
      const h = { ...hidden, [pm]: [...new Set([...(hidden[pm] || []), col.key])] };
      setHidden(h);
      keep(HIDE_KEY, h);
    }
    if (sel && sel.key === col.key) close();
    setSheet(null);
  }
  function saveReason(col) {
    if (!ctx.can('sal_sheet', 'edit')) return toast(tr(NOT_ALLOWED.edit));
    const reason = reasonDraft.trim();
    setExtra((x) => ({ ...x, [pm]: (x[pm] || []).map((c) => (c.kind === 'inc' && c.workerId === col.workerId ? { ...c, reason } : c)) }));
    const items = [];
    for (const date of monthDays(month)) {
      const before = days[date];
      const inc = before && (before.incentive || {})[col.workerId];
      if (!inc || inc.machineId !== mid) continue;
      items.push({ date, before, ...cellChange(before, { kind: 'inc', machineId: mid, workerId: col.workerId, reason }, inc.meters) });
    }
    setSheet(null);
    if (!items.length) return;
    Promise.resolve()
      .then(() => sal.saveCells({ items, workers: data.workers, machineNames: mnames, workerNames: names, by: name }))
      .then(() => toast(tr('Reason saved.')))
      .catch((e) => toast(errorText(e)));
  }
  function openDesign(date) {
    if (!ctx.can('sal_sheet', 'edit') && !ctx.can('sal_sheet', 'delete')) return toast(tr('This login can see the designs but not change them.'));
    if (!commit()) return;
    close();
    setSheet({ type: 'design', date });
  }
  function chooseDesign(date, id) {
    setSheet(null);
    if (designOn(machine, date) === id) return; // already running that design
    if (!ctx.can('sal_sheet', 'edit')) return toast(tr(NOT_ALLOWED.edit));
    sal
      .setMachineDesign(machine, id, date, dname(id), name)
      .then(() => toast(tr('{design} on {loom} from {date}.', { design: dname(id), loom: machine.name, date: shortDate(date) })))
      .catch((e) => toast(errorText(e)));
  }
  function removeDesign(date) {
    setSheet(null);
    if (!ctx.can('sal_sheet', 'delete')) return toast(tr(NOT_ALLOWED.delete));
    sal
      .removeMachineDesign(machine, date, name)
      .then(() => toast(tr('Design change on {date} removed.', { date: shortDate(date) })))
      .catch((e) => toast(errorText(e)));
  }

  // ---- Excel: the whole month, one sheet per page ----
  function download() {
    if (meterOnly) return downloadReadings();
    try {
      const used = new Set();
      const uniq = (n) => {
        let s = String(n).slice(0, 28);
        let i = 2;
        while (used.has(s.toLowerCase())) s = String(n).slice(0, 26) + ' ' + i++;
        used.add(s.toLowerCase());
        return s;
      };
      const dates = monthDays(month).filter((d) => d <= today);
      const sheets = [];
      const prod = productionMonth(days, month, today, machineList.map((m) => m.id));
      sheets.push({
        name: uniq('Production'),
        widths: [12].concat(machineList.map(() => 10), [12]),
        rows: [
          ['Date'].concat(machineList.map((m) => m.name), ['Total']),
          ...prod.rows.map((r) => [ddmmyyyy(r.date)].concat(machineList.map((m) => r.per[m.id] || null), [r.total || null])),
          [{ v: 'Total', bold: true }].concat(machineList.map((m) => ({ v: prod.totals[m.id] || 0, bold: true })), [{ v: prod.grand, bold: true }]),
        ],
      });
      for (const m of machineList) {
        const cs = colsFor('m:' + m.id);
        const mk = designMarks(m, month);
        const t = sheetTotals(days, m.id, month);
        const totalRow = (h) => [{ v: h === 1 ? 'Total 1–15' : 'Total 16–' + lastDay, bold: true }, '']
          .concat(cs.map((c) => ({ v: (c.kind === 'inc' ? t['inc' + h] : t['h' + h])[c.workerId] || 0, bold: true })));
        const rows = [['Date', 'Design'].concat(cs.map((c) => (c.kind === 'inc' ? 'Incentive · ' : '') + c.label))];
        for (const d of dates) {
          rows.push([ddmmyyyy(d), mk[d] ? dname(mk[d].designId) : ''].concat(cs.map((c) => meterValue(rawOf(d, m.id, c)) || null)));
          if (d.endsWith('-15')) rows.push(totalRow(1));
        }
        if (dates.length > 15) rows.push(totalRow(2));
        sheets.push({ name: uniq(m.name), widths: [12, 14].concat(cs.map(() => 12)), rows });
      }
      if (staff.length) {
        const rows = [['Date'].concat(staff.map((w) => w.name))];
        const totalRow = (h) => [{ v: h === 1 ? 'Days 1–15' : 'Days 16–' + lastDay, bold: true }]
          .concat(staff.map((w) => ({ v: presentText(att['h' + h][w.id]) + ((att['h' + h][w.id] || {}).A ? ' (A ' + att['h' + h][w.id].A + ')' : ''), bold: true })));
        for (const d of dates) {
          rows.push([ddmmyyyy(d)].concat(staff.map((w) => ((days[d] || {}).attendance || {})[w.id] || '')));
          if (d.endsWith('-15')) rows.push(totalRow(1));
        }
        if (dates.length > 15) rows.push(totalRow(2));
        sheets.push({ name: uniq('Staff'), widths: [12].concat(staff.map(() => 12)), rows });
      }
      const uses = readingUse(days, month);
      if (dates.some((d) => typeof (days[d] || {}).reading === 'number')) {
        sheets.push({
          name: uniq('Meter reading'),
          widths: [12, 16, 10],
          rows: [['Date', 'DGVCL reading', 'Used'], ...dates.map((d) => [ddmmyyyy(d), typeof (days[d] || {}).reading === 'number' ? days[d].reading : null, uses[d] === undefined ? null : uses[d]])],
        });
      }
      shareOrDownload(buildXlsx(sheets), (owner ? 'Salary sheet ' : 'Production sheet ') + monthLabel(month) + '.xlsx', XLSX_MIME);
    } catch (e) {
      toast(tr('Could not make the Excel file.'));
    }
  }
  function downloadReadings() {
    try {
      const dates = monthDays(month).filter((d) => d <= today);
      const uses = readingUse(days, month);
      const rows = [['Date', 'DGVCL reading', 'Used'], ...dates.map((d) => [ddmmyyyy(d), typeof (days[d] || {}).reading === 'number' ? days[d].reading : null, uses[d] === undefined ? null : uses[d]])];
      shareOrDownload(buildXlsx([{ name: 'Meter reading', widths: [12, 16, 10], rows }]), 'Meter reading ' + monthLabel(month) + '.xlsx', XLSX_MIME);
    } catch (e) {
      toast(tr('Could not make the Excel file.'));
    }
  }

  // ---- layout: the sheet fills the screen between the menu bar and the tabs (or the number pad) ----
  useLayoutEffect(() => {
    const measure = () => {
      const t = document.querySelector('.tabs');
      setTabsH(t ? t.offsetHeight : 0);
    };
    measure();
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, []);
  useLayoutEffect(() => {
    if (sel && padRef.current && padRef.current.offsetHeight !== padH) setPadH(padRef.current.offsetHeight);
  });

  function reveal(cell) {
    const el = scroller.current;
    if (!el || !cell) return;
    const head = el.querySelector('thead');
    const first = el.querySelector('th');
    const top = head ? head.offsetHeight : 0;
    const left = first ? first.offsetWidth : 0;
    const box = el.getBoundingClientRect();
    const r = cell.getBoundingClientRect();
    if (r.top < box.top + top) el.scrollTop -= box.top + top - r.top;
    else if (r.bottom > box.bottom) el.scrollTop += r.bottom - box.bottom;
    if (r.left < box.left + left) el.scrollLeft -= box.left + left - r.left;
    else if (r.right > box.right) el.scrollLeft += r.right - box.right;
  }
  // A new page or month opens at today's row.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = 0;
    el.scrollLeft = 0;
    if (month !== thisMonth) return;
    const row = el.querySelector('tr[data-date="' + today + '"]');
    if (row) el.scrollTop = Math.max(0, row.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientHeight / 2);
  }, [page, month, jump]);
  // The open box stays in view above the number pad.
  useLayoutEffect(() => {
    if (sel && scroller.current) reveal(scroller.current.querySelector('td[data-cell="' + sel.date + '|' + sel.key + '"]'));
  }, [sel && sel.date, sel && sel.key, padH, page]);

  // ---- drawing ----
  const months = [];
  for (let i = 0; i < 12; i++) months.push(shiftMonth(thisMonth, -i));

  function cellTd(date, col, future) {
    const raw = rawOf(date, mid, col);
    const isSel = sel && sel.date === date && sel.key === col.key;
    let text = col.kind === 'att' ? raw || '' : meterText(raw);
    if (isSel && col.kind !== 'att' && !fresh) text = buf;
    let cls = 'cell';
    if (col.kind === 'inc') cls += ' inc';
    if (col.kind === 'att' && raw) cls += ' at' + raw;
    if (isSel) cls += ' sel';
    // The day of a beam change: the old beam's boxes get a light green border, the new beam's dark green.
    // The day of a beam change: each box gets a three-sided border like a bracket (the owner's ask,
    // 31 Dec 2026): the old beam's boxes a light [, the new beam's a dark ]; green for the Pattern
    // beam, blue for the Gada beam.
    const ch = mid && col.kind === 'm' ? changes[date] : null;
    if (ch && ch.old) cls += (ch.old.has(col.workerId) ? ' oldb' : ' newb') + (ch.gada ? ' gada' : '');
    if (pending[boxKey(date, boxOf(col, mid))]) cls += ' up'; // still uploading
    return (
      <td key={col.key} class={cls} data-cell={date + '|' + col.key} onClick={() => !future && tapCell(date, col)}>
        {text}
      </td>
    );
  }

  function totalRow(h) {
    const label = h === 1 ? '1–15' : '16–' + lastDay;
    return (
      <tr class="tot" key={'tot' + h}>
        <td class="dcol">{label}</td>
        {mid && <td class="qcol">{tr('Total')}</td>}
        {cols.map((c) => {
          if (c.kind === 'pwr') return <td key={c.key} />;
          if (c.kind === 'att') {
            const t = att['h' + h][c.workerId];
            return (
              <td key={c.key}>
                {presentText(t)}
                {t && t.A ? <small class="out"> A{t.A}</small> : null}
              </td>
            );
          }
          const v = c.kind === 'inc' ? tot['inc' + h][c.workerId] : tot['h' + h][c.workerId];
          return <td key={c.key} class={c.kind === 'inc' ? 'inc' : ''}>{m2(v)}</td>;
        })}
        {page === 'power' && <td class="usedc">{m2(Object.entries(use).filter(([d]) => (Number(d.slice(8)) <= 15 ? 1 : 2) === h).reduce((a, [, v]) => a + v, 0))}</td>}
        {mid && <td class="addc" />}
      </tr>
    );
  }

  let body;
  if (page === 'prod') {
    const prod = productionMonth(days, month, today, machineList.map((m) => m.id));
    const half = (h) => {
      const per = {};
      let all = 0;
      for (const r of prod.rows) {
        if ((Number(r.date.slice(8)) <= 15 ? 1 : 2) !== h) continue;
        for (const m of machineList) per[m.id] = r2((per[m.id] || 0) + (r.per[m.id] || 0));
        all = r2(all + r.total);
      }
      return (
        <tr class="tot" key={'tot' + h}>
          <td class="dcol">{h === 1 ? '1–15' : '16–' + lastDay}</td>
          {machineList.map((m) => <td key={m.id}>{m2(per[m.id])}</td>)}
          <td>{m2(all)}</td>
        </tr>
      );
    };
    const rows = [];
    for (const r of prod.rows) {
      rows.push(
        <tr key={r.date} data-date={r.date} class={r.date === today ? 'today' : ''}>
          <td class="dcol">{Number(r.date.slice(8))}</td>
          {machineList.map((m) => <td key={m.id}>{m2(r.per[m.id])}</td>)}
          <td class="rtot">{m2(r.total)}</td>
        </tr>,
      );
      if (r.date.endsWith('-15')) rows.push(half(1));
    }
    if (prod.rows.length > 15) rows.push(half(2));
    body = (
      <>
        <table class="sgrid">
          <thead>
            <tr>
              <th class="dcol">{tr('Date')}</th>
              {machineList.map((m) => (
                <th key={m.id} onClick={() => goPage('m:' + m.id)}>{m.name}</th>
              ))}
              <th>{tr('Total')}</th>
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
        <p class="sheethint">{tr('Meters woven on each machine. Incentive meters are not included. Tap a machine to open its page.')}</p>
      </>
    );
  } else {
    const rows = [];
    for (const date of monthDays(month)) {
      const future = date > today;
      const mk = mid ? marks[date] : null;
      rows.push(
        <tr key={date} data-date={date} class={(future ? 'future' : '') + (date === today ? ' today' : '')}>
          <td class="dcol">{Number(date.slice(8))}{mid && changes[date] ? <small class="pessmark">🧵</small> : null}</td>
          {mid && (
            <td class={'qcol' + (mk ? ' mark' : '') + (mk && !mk.designId ? ' none' : '')} onClick={() => openDesign(date)}>
              {mk ? dname(mk.designId) || (mk.designId ? '?' : tr('No design')) : ''}
            </td>
          )}
          {cols.map((c) => cellTd(date, c, future))}
          {page === 'power' && <td class={'usedc' + (use[date] < 0 ? ' neg' : '')}>{use[date] === undefined ? '' : use[date] < 0 ? use[date] + ' !' : m2(use[date]) || '0'}</td>}
          {mid && <td class="addc" />}
        </tr>,
      );
      if (date.endsWith('-15')) rows.push(totalRow(1));
    }
    rows.push(totalRow(2));
    body = (
      <>
        {mid && !cols.length && <div class="sheetnote">{tr("No workers on this page yet. Tap ＋ Add to put this machine's workers here.")}</div>}
        <table class="sgrid">
          <thead>
            <tr>
              <th class="dcol">{tr('Date')}</th>
              {mid && <th class="qcol">{tr('Design')}</th>}
              {cols.map((c) => (
                <th
                  key={c.key}
                  class={c.kind === 'inc' ? 'inc' : ''}
                  onClick={() => {
                    if (c.kind === 'att' || c.kind === 'pwr' || !commit()) return;
                    close();
                    setReasonDraft(c.reason || '');
                    setSheet({ type: 'col', key: c.key });
                  }}
                >
                  {c.kind === 'inc' && (
                    <>
                      <small>{tr('Incentive')}</small>
                      <br />
                    </>
                  )}
                  {c.kind === 'pwr' ? tr(c.label) : c.label}
                </th>
              ))}
              {page === 'power' && <th class="usedc">{tr('Used')}</th>}
              {mid && (
                <th
                  class="addc"
                  aria-label="Add a worker or incentive column"
                  onClick={() => {
                    if (!commit()) return;
                    close();
                    setIncW('');
                    setIncReason('');
                    setSheet({ type: 'add' });
                  }}
                >
                  ＋ {tr('Add')}
                </th>
              )}
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
        <p class="sheethint">
          {tr(page === 'staff'
            ? 'Tap a box, then P, H or A. Totals show days present (a half day counts ½) and days absent.'
            : page === 'power'
              ? 'Type the DGVCL meter reading under that day’s date, with the time it was read (🕒). Used is that day’s units from 9 AM to 9 AM, shared out by the hour between the readings. The P&L app works out the electricity from it.'
              : 'Tap a box to type meters. When a taka was cut in the shift, type it like the book: 18+6. Tap a design box to change the design from that date. Tap a name for its totals.')}
        </p>
      </>
    );
  }

  // ---- bottom sheets ----
  let sheetEl = null;
  if (sheet && sheet.type === 'design' && machine && sheet.pick) {
    const date = sheet.date;
    sheetEl = (
      <Sheet title={tr('Design on {loom}', { loom: machine.name })} onClose={() => setSheet(null)}>
        <DesignChangeNote ctx={ctx} machine={machine} designId={sheet.pick} from={date} />
        <button class="btn" onClick={() => chooseDesign(date, sheet.pick)}>{tr('Set it')}</button>
        <button class="btn alt" style="margin-top:8px" onClick={() => setSheet({ type: 'design', date })}>{tr('Back')}</button>
      </Sheet>
    );
  } else if (sheet && sheet.type === 'design' && machine) {
    const date = sheet.date;
    const cur = designOn(machine, date);
    const setHere = (machine.designs || []).some((d) => d.from === date);
    const list = Object.entries(designNames)
      .filter(([id, d]) => d.active !== false || id === cur)
      .sort((a, b) => String(a[1].name).localeCompare(String(b[1].name), 'en', { numeric: true }));
    sheetEl = (
      <Sheet title={tr('Design on {loom}', { loom: machine.name })} onClose={() => setSheet(null)}>
        <p class="small muted" style="margin-top:0">{tr('From {date}. The days after keep this design until it is changed again.', { date: shortDate(date) })}</p>
        <div class="dlist">
          {list.map(([id, d]) => (
            <button key={id} class={id === cur ? 'on' : ''} onClick={() => (id === cur ? setSheet(null) : setSheet({ type: 'design', date, pick: id }))}>
              <span class="grow">{d.name}</span>
              {owner && data.designs[id] && <small>₹{data.designs[id].rate}/m</small>}
              {id === cur && <b>✓</b>}
            </button>
          ))}
        </div>
        {!list.length && <div class="empty">{tr('No designs yet.')} {tr(owner ? 'Add them in More › Designs and rates.' : 'Ask the office to add them.')}</div>}
        {setHere && (
          <button class="linkbtn out" onClick={() => removeDesign(date)}>
            {tr('Remove the change on {date}', { date: shortDate(date) })}
          </button>
        )}
      </Sheet>
    );
  } else if (sheet && sheet.type === 'beam' && machine) {
    const slots = machineBeams(machine, data.beamQualities);
    const cur = currentBeams(data.beams, machine.id);
    // The beam that comes off: one marked beran waiting for pessing first, else the first slot.
    const waitSlot = slots.find((x) => cur[x.slot] && cur[x.slot].finished && cur[x.slot].finished.date);
    const slot = slots.find((x) => x.slot === beamSlot) || waitSlot || slots[0];
    const old = slot ? cur[slot.slot] : null;
    const dayCells = (((days[sheet.date] || {}).meters) || {})[machine.id] || {};
    const sum = (ids) => ids.reduce((n, w) => n + meterValue(dayCells[w]), 0);
    const nm = (ids) => ids.map((w) => names[w] || '?').join(', ');
    const save = async () => {
      const m = Number(beamMeters);
      if (!slot || !slot.quality) return toast(tr("This machine's beams are not set. Set them in More › Machines."));
      if (!(m > 0)) return toast(tr('Type the meters of the new beam.'));
      setBeamBusy(true);
      try {
        const { done: saved } = beamStore.savePassing({
          machine, date: sheet.date, passer: null,
          items: [{ slot: slot.slot, quality: { id: slot.qualityId, ...slot.quality }, meters: m, beamNo: '', colour: '' }],
          email: ctx.access.email, by: name, beranReports: data.beamReports,
          cut: { workers: sheet.old },
          finishOld: old && ctx.can('sal_beam', 'edit') ? { beam: old, workers: sheet.old } : null,
        });
        await saved;
        setSheet(null);
        setBeamBusy(false);
        toast(tr('Beam pessing saved: {loom}, {date}.', { loom: machine.name, date: shortDate(sheet.date) }));
      } catch (e) {
        setBeamBusy(false);
        toast(errorText(e));
      }
    };
    sheetEl = (
      <Sheet title={'🧵 ' + tr('Beam pessing') + ' · ' + machine.name + ' · ' + shortDate(sheet.date)} onClose={() => setSheet(null)}>
        <div class="pessplit">
          <div class="oldb"><b>{tr('Old beam')}</b><span>{nm(sheet.old) || '–'}</span><span>{m2(sum(sheet.old)) || 0} m</span></div>
          <div class="newb"><b>{tr('New beam')}</b><span>{sheet.next.length ? nm(sheet.next) : tr('From the next day')}</span></div>
        </div>
        {slots.length > 1 && (
          <div class="chips" style="margin:10px 0;flex-wrap:wrap">
            {slots.map((x) => (
              <button key={x.slot} class={slot && slot.slot === x.slot ? 'on' : ''} onClick={() => setBeamSlot(x.slot)}>{x.name}</button>
            ))}
          </div>
        )}
        <label class="f">{tr('New beam meters')}
          <input type="number" inputMode="decimal" min="0" value={beamMeters} style="font-size:26px;height:54px;text-align:center" onInput={(e) => setBeamMeters(e.target.value)} />
        </label>
        <p class="small muted">{tr('The office adds the beam no. and photo later, in Beams.')}</p>
        <button class="btn" disabled={beamBusy} onClick={save}>{tr('Save beam pessing')}</button>
      </Sheet>
    );
  } else if (sheet && sheet.type === 'col' && mid) {
    const c = cols.find((x) => x.key === sheet.key);
    if (c) {
      const t1 = (c.kind === 'inc' ? tot.inc1 : tot.h1)[c.workerId] || 0;
      const t2 = (c.kind === 'inc' ? tot.inc2 : tot.h2)[c.workerId] || 0;
      sheetEl = (
        <Sheet title={(c.kind === 'inc' ? tr('Incentive') + ' · ' : '') + c.label} onClose={() => setSheet(null)}>
          <p class="small muted" style="margin-top:0">{tr('On {loom} in {month}', { loom: machine ? machine.name : tr('this machine'), month: monthLabel(month) })}</p>
          <div class="pl"><span>1–15</span><b>{m2(t1) || 0} m</b></div>
          <div class="pl"><span>16–{lastDay}</span><b>{m2(t2) || 0} m</b></div>
          {c.kind === 'inc' && (
            <div style="margin-top:12px">
              <label class="f">
                {tr('Reason')}
                <input value={reasonDraft} placeholder={tr('Beam change')} onInput={(e) => setReasonDraft(e.target.value)} />
              </label>
              <button class="btn alt" onClick={() => saveReason(c)}>{tr('Save reason')}</button>
            </div>
          )}
          {t1 + t2 > 0 ? (
            <p class="small muted">{tr('This column has meters this month, so it stays. To remove it, empty its boxes first.')}</p>
          ) : (
            <button class="btn alt" style="margin-top:12px" onClick={() => removeColumn(c)}>{tr('Remove this column')}</button>
          )}
        </Sheet>
      );
    }
  } else if (sheet && sheet.type === 'add' && machine) {
    const onPage = new Set(cols.map((c) => c.key));
    const free = meterWorkers.filter((w) => !onPage.has('m:' + w.id));
    const incFree = meterWorkers.filter((w) => !onPage.has('i:' + w.id));
    sheetEl = (
      <Sheet title={tr('Add to {loom}', { loom: machine.name })} onClose={() => setSheet(null)}>
        <h3 class="h3">{tr('Worker')}</h3>
        <p class="small muted" style="margin:-4px 0 8px">{tr('A regular worker of this machine, or a badli covering for someone.')}</p>
        <div class="pickgrid">
          {free.map((w) => (
            <button key={w.id} onClick={() => addColumn({ kind: 'm', workerId: w.id })}>{w.name}</button>
          ))}
        </div>
        {!free.length && (
          <p class="small muted">
            {tr(meterWorkers.length ? 'Every per-meter worker is already on this page.' : owner ? 'Add per-meter workers in More › Workers first.' : 'No per-meter workers yet. Ask the office to add them.')}
          </p>
        )}
        <h3 class="h3" style="margin-top:18px">{tr('Incentive meters')}</h3>
        <p class="small muted" style="margin:-4px 0 8px">
          {tr('For a worker while this machine stood stopped.')}{owner ? " Paid at this machine's design rate." : ''} {tr('Not counted in production.')}
        </p>
        <label class="f">
          {tr('Worker')}
          <select value={incW} onChange={(e) => setIncW(e.target.value)}>
            <option value="">{tr('Choose a worker')}</option>
            {incFree.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </label>
        <label class="f">
          {tr('Reason')}
          <input value={incReason} placeholder={tr('Beam change')} onInput={(e) => setIncReason(e.target.value)} />
        </label>
        <button
          class="btn alt"
          onClick={() => {
            if (!incW) return toast(tr('Choose the worker.'));
            addColumn({ kind: 'inc', workerId: incW, reason: incReason.trim() });
          }}
        >
          {tr('Add incentive column')}
        </button>
      </Sheet>
    );
  }

  // ---- number pad ----
  let pad = null;
  if (sel && selCol) {
    const i = cols.findIndex((c) => c.key === sel.key);
    const last = i === cols.length - 1;
    const where = shortDate(sel.date) + (mid && machine ? ' · ' + machine.name : '');
    if (selCol.kind === 'pwr') {
      const shown = fresh ? meterText(rawOf(sel.date, null, selCol)) : buf;
      const p = parseMeters(shown);
      const prev = readingBefore(sel.date);
      const low = p.ok && p.total > 0 && prev && p.total < prev.r;
      // Too high: more than twice the usual units a day since the last reading (an extra digit?).
      const jump = !low && p.ok && p.total > 0 ? readingJump(days, sel.date, p.total) : null;
      pad = (
        <div class="numpad" ref={padRef}>
          <div class="padinfo">
            <div class="padwho">
              <b>{tr('DGVCL reading')}</b> · {shortDate(sel.date)}{' '}
              <label class="padtime">🕒 <input type="time" value={readClock} aria-label={tr('Time of the reading')} onInput={(e) => setReadClock(e.target.value)} /></label>
              <br />
              <span class={'sync ' + syncCls}>{syncText}</span>
            </div>
            <div class={'padval' + (fresh ? ' fresh' : '')}>{shown || '—'}</div>
          </div>
          {low && <div class="padwarn">{tr('Lower than the reading on {date} ({reading}). Check it.', { date: shortDate(prev.date), reading: prev.r })}</div>}
          {jump && jump.high && (
            <div class="padwarn">
              {tr('{units} units since {date} ({reading}):', { units: fmtUnits(jump.units), date: shortDate(jump.prev.date), reading: jump.prev.r })} {jump.days > 1 ? tr('{n} a day,', { n: fmtUnits(jump.perDay) }) + ' ' : ''}{tr('more than twice the usual {n} a day. Check the digits.', { n: fmtUnits(jump.usual) })}
            </div>
          )}
          {!low && !(jump && jump.high) && prev && p.ok && p.total > 0 && <div class="padnote">{tr('Used since {date}: {n}', { date: shortDate(prev.date), n: r2(p.total - prev.r) })}</div>}
          <div class="padkeys">
            {['7', '8', '9'].map((k) => <button key={k} onClick={() => press(k)}>{k}</button>)}
            <button class="op" aria-label="Delete" onClick={() => press('back')}>⌫</button>
            {['4', '5', '6'].map((k) => <button key={k} onClick={() => press(k)}>{k}</button>)}
            <button class="op" onClick={() => press('.')}>.</button>
            {['1', '2', '3'].map((k) => <button key={k} onClick={() => press(k)}>{k}</button>)}
            <button class="sm" onClick={() => press('clear')}>{tr('Clear')}</button>
            <button onClick={() => press('0')}>0</button>
            <button class="go" onClick={() => move('down')}>{tr('Next')} ↓</button>
            <button class="sm" onClick={done}>{tr('Done')}</button>
          </div>
        </div>
      );
    } else if (selCol.kind === 'att') {
      const cur = rawOf(sel.date, null, selCol);
      pad = (
        <div class="numpad" ref={padRef}>
          <div class="padinfo">
            <div class="padwho">
              <b>{selCol.label}</b> · {where}
              <br />
              <span class={'sync ' + syncCls}>{syncText}</span>
            </div>
            <div class={'padval at' + (cur || '')}>{cur ? attWord(cur) : '—'}</div>
          </div>
          <div class="padkeys">
            {['P', 'H', 'A'].map((k) => (
              <button key={k} class={'ak ' + k + (cur === k ? ' on' : '')} onClick={() => mark(k)}>
                {k}
                <small>{k === 'H' ? tr('Half') : attWord(k)}</small>
              </button>
            ))}
            <button class="sm" onClick={() => mark(null)}>{tr('Clear')}</button>
            <button class="sm" onClick={done}>{tr('Done')}</button>
            <button class="go" onClick={() => move('down')}>{tr('Next')} ↓</button>
            <button class="sm" onClick={() => move('right')} disabled={last}>{tr('Next')} →</button>
          </div>
        </div>
      );
    } else {
      const p = parseMeters(fresh ? meterText(rawOf(sel.date, mid, selCol)) : buf);
      const shown = fresh ? meterText(rawOf(sel.date, mid, selCol)) : buf;
      const np = last ? nextMachine() : null;
      pad = (
        <div class="numpad" ref={padRef}>
          <div class="padinfo">
            <div class="padwho">
              <b>{selCol.kind === 'inc' ? tr('Incentive') + ' · ' : ''}{selCol.label}</b> · {where}
              <br />
              <span class={'sync ' + syncCls}>{syncText}</span>
            </div>
            <div class={'padval' + (fresh ? ' fresh' : '')}>
              {shown || '—'}
              {p.ok && shown.includes('+') ? <small> = {r2(p.total)} m</small> : shown ? <small> m</small> : null}
            </div>
          </div>
          {p.ok && p.total > 60 && <div class="padwarn">{tr("That's a lot for one shift. Check it, or use + for two takas.")}</div>}
          <div class="padkeys">
            {['7', '8', '9'].map((k) => <button key={k} onClick={() => press(k)}>{k}</button>)}
            <button class="op" aria-label="Delete" onClick={() => press('back')}>⌫</button>
            {['4', '5', '6'].map((k) => <button key={k} onClick={() => press(k)}>{k}</button>)}
            <button class="op" onClick={() => press('+')}>+</button>
            {['1', '2', '3'].map((k) => <button key={k} onClick={() => press(k)}>{k}</button>)}
            <button class="op" onClick={() => press('.')}>.</button>
            <button class="sm" onClick={() => press('clear')}>{tr('Clear')}</button>
            <button onClick={() => press('0')}>0</button>
            <button class="go" onClick={() => move('down')}>{tr('Next')} ↓</button>
            <button class="sm" onClick={done}>{tr('Done')}</button>
            {canBeamKey && <button class="sm beamk" onClick={openBeam}>🧵 {tr('Beam pessing')}</button>}
            <button class={'go ' + (canBeamKey ? 'half' : 'wide')} onClick={() => move('right')}>
              {!last ? tr('Next worker') + ' →' : np ? tr('Next machine') + ' · ' + pageName(np) + ' →' : tr('Done') + ' ✓'}
            </button>
          </div>
        </div>
      );
    }
  }

  return (
    <>
      <div class="sheetpage" style={{ bottom: (sel && selCol ? padH : tabsH) + 'px' }}>
        <div class="menubar">
          {meterOnly && <span class="menu-title">⚡ {tr('Meter reading')}</span>}
          {!meterOnly && <button class="menu-btn" disabled={pageIndex <= 0} onClick={() => goPage(pages[pageIndex - 1])} aria-label="Previous page">‹</button>}
          {!meterOnly && <Menu id="page" {...menus} label={pageName(page)} ariaLabel="Page">
            {machineList.map((m) => (
              <MenuItem key={m.id} checked={page === 'm:' + m.id} onSelect={() => goPage('m:' + m.id)}>{m.name}</MenuItem>
            ))}
            {machineList.length > 0 && <MenuSep />}
            {staff.length > 0 && <MenuItem checked={page === 'staff'} onSelect={() => goPage('staff')}>{tr('Staff attendance')}</MenuItem>}
            <MenuItem checked={page === 'prod'} onSelect={() => goPage('prod')}>{tr('All machines (production)')}</MenuItem>
          </Menu>}
          {!meterOnly && <button class="menu-btn" disabled={pageIndex >= pages.length - 1} onClick={() => goPage(pages[pageIndex + 1])} aria-label="Next page">›</button>}
          <span class={'grow sync ' + syncCls} role="status">{syncText}</span>
          <Menu id="month" {...menus} label={monthLabel(month)} align="right" ariaLabel="Month">
            {months.map((mk) => (
              <MenuItem key={mk} checked={mk === month} onSelect={() => goMonth(mk)}>
                {monthLabel(mk)}{mk === thisMonth ? ' (' + tr('this month') + ')' : ''}
              </MenuItem>
            ))}
          </Menu>
          <Menu id="more" {...menus} icon="⋯" align="right" ariaLabel="More">
            <MenuItem onSelect={() => goMonth(thisMonth)}>📅 {tr('Go to today')}</MenuItem>
            <MenuItem onSelect={download}>⬇️ {tr('Download Excel ({month})', { month: monthLabel(month) })}</MenuItem>
            <MenuSep />
            <div class="menu-note">{tr(meterOnly ? 'Type the reading at any time and set the time it was read: the units are shared out by the hour.' : 'Type 18+6 when a taka was cut in the shift: it counts 24 m.')}</div>
          </Menu>
        </div>
        {inDesk && (
          <div class="dpages">
            {!meterOnly &&
              pages.map((pg) => (
                <button key={pg} class={pg === page ? 'on' : ''} onClick={() => goPage(pg)}>
                  {pg === 'staff' ? '👥 Staff' : pg === 'prod' ? '📊 All' : pageName(pg)}
                </button>
              ))}
            <span class="dkeys">⌨️ Click a box and type{selCol && selCol.kind === 'att' ? ' P, H or A' : ''} · Enter ↓ · Tab → {meterOnly ? '' : '(goes on to the next loom) '}· Esc closes</span>
          </div>
        )}
        <div class="sheetscroll" ref={scroller}>
          {body}
        </div>
      </div>
      {pad}
      {sheetEl}
    </>
  );
}
