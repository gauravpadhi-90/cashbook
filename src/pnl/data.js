// The P&L's data, read the same way by the P&L app and by the big-screen web app's Home:
// the salary collections, the P&L's own settings, the jacquard passbook and cash book, put together
// into the input that src/lib/pnl.js works from.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { pnl, sal, backend, bankStore } from './store.js';
import { monthKey, shiftMonth } from '../lib/dates.js';
import { passbookCosts, odEvents, loanPayments } from '../lib/passbook.js';
import { expenseList, firstDataDate, LOAN_VIEWS } from '../lib/pnl.js';
import { loanList } from '../lib/loans.js';

export function useCol(name, on) {
  const [st, setSt] = useState({ ready: !on, items: [] });
  useEffect(() => (on ? sal.watchCol([name], setSt) : undefined), [on]);
  return st;
}

export const byId = (items) => {
  const out = {};
  for (const it of items) out[it.id] = it;
  return out;
};

// The salary settings document (design names, machine groups, the old supervisors list).
function useConfig(on) {
  const [cfg, setCfg] = useState({ ready: false, data: null });
  useEffect(() => (on ? sal.watchDoc([], setCfg) : undefined), [on]);
  return cfg.data || {};
}

// The P&L's own settings, prices, expense list and bank payments (salary/jacquard/pnl).
function usePnlData(on) {
  const [st, setSt] = useState({ ready: !on, items: [] });
  useEffect(() => (on ? pnl.watchPnl(setSt) : undefined), [on]);
  return useMemo(() => {
    const docs = {};
    const bank = [];
    for (const it of st.items) {
      if (it.kind === 'bank') bank.push(it);
      else if (it.kind !== 'loan') docs[it.id] = it;
    }
    const settings = docs.settings || {};
    const links = Object.entries(settings.links || {})
      .map(([id, l]) => ({ id, ...l }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return {
      ready: st.ready,
      error: st.error,
      settings,
      prices: (docs.prices && docs.prices.designs) || {},
      expenses: expenseList(docs.expenses),
      bank,
      loans: loanList(st.items),
      links,
    };
  }, [st]);
}

// The jacquard passbook (Cashbook › Bank): its accounts, names and categories, and every month's rows
// from the P&L's start to now. Before the new Firebase rules are published it is simply empty.
function usePassbook(on, from, to) {
  const [g, setG] = useState({ data: null });
  const [months, setMonths] = useState({});
  useEffect(() => (on ? bankStore.watchGroup('jacquard', setG) : undefined), [on]);
  const accts = Object.keys((g.data && g.data.accounts) || {}).sort().join(',');
  useEffect(() => {
    if (!on || !accts) return undefined;
    const list = [];
    for (let m = from, i = 0; m <= to && i < 36; m = shiftMonth(m, 1), i++) list.push(m);
    const offs = [];
    for (const a of accts.split(',')) {
      for (const m of list) {
        offs.push(
          bankStore.watchMonth('jacquard', a, m, (s) =>
            setMonths((x) => ({ ...x, [a + '_' + m]: s.data && s.data.rows ? Object.entries(s.data.rows).map(([id, r]) => ({ id, acct: a, ...r })) : [] }))
          )
        );
      }
    }
    return () => offs.forEach((f) => f());
  }, [on, accts, from, to]);
  return useMemo(() => {
    const rowsByAcct = {};
    for (const [k, rows] of Object.entries(months)) {
      const a = k.slice(0, k.lastIndexOf('_'));
      (rowsByAcct[a] = rowsByAcct[a] || []).push(...rows);
    }
    const accounts = (g.data && g.data.accounts) || {};
    const upTo = Object.values(accounts)
      .filter((a) => a.kind !== 'card' && a.last && a.last.date)
      .map((a) => a.last.date)
      .sort()
      .pop() || null;
    return { g: g.data || {}, rowsByAcct, rows: Object.values(rowsByAcct).flat(), upTo, from: from + '-01' };
  }, [g, months, from]);
}

function useBook(on) {
  const [st, setSt] = useState({ ready: !on, entries: [], categories: null });
  // The supervisor's spends (his cash book): until the safety rules allow it, read as none.
  const [sup, setSup] = useState([]);
  useEffect(() => (on ? backend.watchBook('jacquard', setSt) : undefined), [on]);
  useEffect(() => (on ? backend.watchCol(['books', 'jacquard', 'supCash'], (s) => setSup(s.error ? [] : s.items)) : undefined), [on]);
  return useMemo(() => ({ ...st, supSpends: sup }), [st, sup]);
}

// The P&L three ways (No loans · Interest · Interest + principal), remembered on this device.
export const VIEW_KEY = 'pnl-loan-view';
export function storedView() {
  try {
    const v = localStorage.getItem(VIEW_KEY);
    return v in LOAN_VIEWS ? v : 'interest';
  } catch (e) {
    return 'interest';
  }
}

// Everything the P&L needs, read only when on (a login ticked for P&L & loans).
export function usePnlInput(on, today, loanView) {
  const config = useConfig(on);
  const workers = useCol('workers', on);
  const machines = useCol('machines', on);
  const days = useCol('days', on);
  const workerPay = useCol('workerPay', on);
  const designs = useCol('designs', on);
  const beams = useCol('beams', on);
  const pasramiPays = useCol('pasramiPays', on);
  const pd0 = usePnlData(on);
  const book = useBook(on);
  const pbFrom = monthKey(pd0.settings.startDate || shiftMonth(monthKey(today), -5) + '-01');
  const passbook = usePassbook(on, pbFrom, monthKey(today));
  const pd = useMemo(() => {
    const { items, uncategorised } = passbookCosts(passbook.g, passbook.rows, pd0.settings.bankCats || {});
    const loans = pd0.loans.map((l) => (l.type === 'cc' ? { ...l, events: { ...(l.events || {}), ...odEvents(l, passbook.g, passbook.rowsByAcct) } } : l));
    const linked = new Set(Object.values(passbook.g.parties || {}).map((p) => p && p.loan).filter(Boolean));
    return { ...pd0, bank: [...pd0.bank, ...items], bankUncat: uncategorised, loans, loanPaid: loanPayments(passbook.g, passbook.rows), loanLinked: linked, bankUpTo: passbook.upTo, passbook };
  }, [pd0, passbook]);

  const data = useMemo(() => {
    const dayMap = {};
    for (const d of days.items) dayMap[d.id] = d;
    return {
      workers: byId(workers.items),
      workerList: workers.items,
      machines: byId(machines.items),
      machineList: machines.items,
      days: dayMap,
      workerPay: byId(workerPay.items),
      designs: byId(designs.items),
      designList: designs.items,
      config,
    };
  }, [workers, machines, days, workerPay, designs, config]);

  const start = pd.settings.startDate || firstDataDate(data.days) || today;
  const input = useMemo(
    () => ({
      startDate: start,
      today,
      days: data.days,
      machines: data.machines,
      designs: data.designs,
      workers: data.workerList,
      workerPay: data.workerPay,
      beams: beams.items,
      pasramiPays: pasramiPays.items,
      beamRates: ((data.workerPay._beamRates || {}).rates) || [],
      prices: pd.prices,
      expenses: pd.expenses,
      bank: pd.bank,
      bankUncat: pd.bankUncat,
      loanPaid: pd.loanPaid,
      loanLinked: pd.loanLinked,
      bankUpTo: pd.bankUpTo,
      powerRates: pd.settings.power || [],
      categories: pd.settings.categories || {},
      entries: book.entries || [],
      supSpends: book.supSpends || [],
      loans: pd.loans,
      loanView,
    }),
    [start, today, data, pd, book, loanView, beams, pasramiPays],
  );

  const cols = [workers, machines, days, workerPay, designs];
  // Beams come later than the rest: until the new safety rules are pasted they can't be read, and
  // the P&L simply shows no passing.
  const ready = cols.every((c) => c.ready) && beams.ready && pd.ready && book.ready;
  const err = cols.find((c) => c.error) || (book.error ? { error: book.error } : null);
  return { data, pd, book, input, start, ready, err };
}

// The bills, their challans and the party prices, for the P&L by bills; read only when on (the
// Bills side is open). A login without the Invoices tick can't read them: error is then set.
export function useBills(on) {
  const invoices = useCol('invoices', on);
  const challans = useCol('challans', on);
  const [prices, setPrices] = useState({ ready: !on, data: null });
  useEffect(() => (on ? sal.watchDoc(['billing', 'prices'], setPrices) : undefined), [on]);
  return {
    ready: invoices.ready && challans.ready && prices.ready,
    error: invoices.error || challans.error || prices.error || '',
    invoices: invoices.items,
    challans: challans.items,
    prices: prices.data || {},
  };
}

// P&L by month: by weaving (meters woven × the design's price) or by bills, remembered on this device.
export const KIND_KEY = 'pnl-month-kind';
export function storedKind() {
  try {
    return localStorage.getItem(KIND_KEY) === 'bills' ? 'bills' : 'woven';
  } catch (e) {
    return 'woven';
  }
}

// P&L by bills with GST or without, remembered on this device (without GST at first).
export const GST_KEY = 'pnl-bills-gst';
export function storedGst() {
  try {
    return localStorage.getItem(GST_KEY) === '1';
  } catch (e) {
    return false;
  }
}

// The GST % from the party prices (Salary › Challan › Party prices), read only when on.
export function useGstRate(on) {
  const [st, setSt] = useState({ ready: !on, data: null });
  useEffect(() => (on ? sal.watchDoc(['billing', 'prices'], setSt) : undefined), [on]);
  const g = Number(st.data && st.data.gst);
  return { ready: st.ready, error: st.error || '', rate: Number.isFinite(g) && g > 0 ? g : 0 };
}
