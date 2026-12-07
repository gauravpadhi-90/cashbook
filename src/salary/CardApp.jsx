import { useEffect, useState } from 'preact/hooks';
import { backend } from '../store/index.js';
import {
  cardIds, masterId, cardTotals, cardGrid, periodOf, periodRange, periodLabel, shiftPeriod, validPin, validMasterPin, KINDS,
} from '../lib/salary.js';
import { todayIST, ddmm } from '../lib/dates.js';
import { rupees } from '../lib/ledger.js';

// The job card page. A worker types his 4-digit PIN and sees his own card: his 15 days as a grid
// (dates down, his machines across, totals), production only, and his total pay once paid.
// The office taps Office and types the 6-digit master PIN to open anyone's card.

const PIN_KEY = 'jobcard-pin';
const MASTER_KEY = 'jobcard-master';
const S = (...r) => ['salary', 'jacquard', ...r];
const ATT = { P: 'Present', H: 'Half day', A: 'Absent' };
const r2 = (n) => Math.round(n * 100) / 100;
const m2 = (v) => (v ? String(r2(v)) : '');

const keep = {
  get(k) {
    try {
      return localStorage.getItem(k) || '';
    } catch (e) {
      return '';
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {
      /* private browsing: just not remembered */
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {
      /* fine */
    }
  },
};

function PinPad({ digits, title, hint, error, onDone, switchLabel, onSwitch }) {
  const [typed, setTyped] = useState('');
  const press = (d) => {
    const next = (typed + d).slice(0, digits);
    setTyped(next);
    if (next.length === digits) {
      setTimeout(() => setTyped(''), 300);
      onDone(next);
    }
  };
  return (
    <div class="center">
      <h2 style="text-align:center;margin-bottom:4px">{title}</h2>
      <p class="muted" style="text-align:center;margin-top:0">{hint}</p>
      <div class="pindots">{Array.from({ length: digits }, (_, i) => <i key={i} class={i < typed.length ? 'on' : ''} />)}</div>
      {error && <p class="err" style="text-align:center">{error}</p>}
      <div class="pinpad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
          k === '' ? <span key={i} /> : (
            <button key={i} onClick={() => (k === '⌫' ? setTyped(typed.slice(0, -1)) : press(k))} aria-label={k === '⌫' ? 'Delete' : k}>{k}</button>
          ),
        )}
      </div>
      {onSwitch && (
        <button class="linkbtn" style="display:block;margin:20px auto 0" onClick={onSwitch}>{switchLabel}</button>
      )}
    </div>
  );
}

// One worker's card: the 15 days as a grid, his totals, and his total pay once paid.
function CardView({ ids, onBack, onLeave, leaveLabel, onMissing }) {
  const [card, setCard] = useState({ ready: false, data: null });
  const [pay, setPay] = useState({ ready: false, data: null });
  const today = todayIST();
  const [period, setPeriod] = useState(periodOf(today));

  useEffect(() => {
    setCard({ ready: false, data: null });
    setPay({ ready: false, data: null });
    const a = backend.watchDoc(S('cards', ids.cardId), setCard);
    const b = backend.watchDoc(S('cardPay', ids.payId), setPay);
    return () => {
      a();
      b();
    };
  }, [ids.cardId, ids.payId]);

  useEffect(() => {
    if (card.ready && !card.data && onMissing) onMissing(card.error);
  }, [card]);

  if (!card.ready || !card.data) return <div class="center muted" style="text-align:center">Opening the job card…</div>;

  const c = card.data;
  const { from, to } = periodRange(period);
  const t = cardTotals(c.days, from, to);
  const g = cardGrid(c.days, from, to, today);
  const p = pay.data && pay.data.periods ? pay.data.periods[period] : null;
  const meterKind = c.kind === 'meter';
  const worked = g.rows.filter((r) => r.total > 0).length;

  return (
    <div class="shell" style="padding-bottom:24px">
      <div class="sb-shim" />
      <div class="top">
        <div class="apptitle">{c.name}</div>
        <div class="top-sub"><span>Job card · {KINDS[c.kind] || ''}</span><span>Jacquard Saree</span></div>
      </div>
      <div class="page">
        <div class="menubar">
          {onBack && <button class="menu-btn" onClick={onBack} aria-label="All workers">‹ All</button>}
          <button class="menu-btn" onClick={() => setPeriod(shiftPeriod(period, -1))} aria-label="Previous 15 days">‹</button>
          <div class="menu-date">{periodLabel(period)}</div>
          <button class="menu-btn" disabled={period >= periodOf(today)} onClick={() => setPeriod(shiftPeriod(period, 1))} aria-label="Next 15 days">›</button>
        </div>

        <div class="card">
          <div class="grid2">
            {meterKind ? (
              <>
                <div><div class="k">Meters</div><div class="v">{t.meters}</div></div>
                <div><div class="k">Days worked</div><div class="v">{worked}</div></div>
              </>
            ) : (
              <>
                <div><div class="k">Present</div><div class="v">{t.present + t.half / 2} days</div></div>
                <div><div class="k">Absent</div><div class="v">{t.absent + t.half / 2} days</div></div>
              </>
            )}
          </div>
          <div class="cardpay">
            {p ? (
              <>
                <div class="row"><span class="grow">Earned for these days</span><b>{rupees(p.gross)}</b></div>
                <div class="small muted">Paid on {ddmm(p.paidOn)}</div>
              </>
            ) : (
              <div class="small muted">Pay for these days is not finalised yet.</div>
            )}
          </div>
        </div>

        <div class="card jcard">
          {meterKind ? (
            g.machines.length ? (
              <div class="jgridwrap">
                <table class="jgrid">
                  <thead>
                    <tr>
                      <th class="dcol">Date</th>
                      {g.machines.map((n) => <th key={n}>{n}</th>)}
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map((r) => (
                      <tr key={r.date} class={r.date === today ? 'today' : ''}>
                        <td class="dcol">{Number(r.date.slice(8))}</td>
                        {g.machines.map((n) => <td key={n}>{m2(r.per[n])}</td>)}
                        <td class="rtot">{m2(r.total)}</td>
                      </tr>
                    ))}
                    <tr class="tot">
                      <td class="dcol">Total</td>
                      {g.machines.map((n) => <td key={n}>{m2(g.totals[n])}</td>)}
                      <td>{m2(g.grand)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div class="empty">Nothing entered for these days yet.</div>
            )
          ) : (
            <table class="jgrid">
              <thead>
                <tr><th class="dcol">Date</th><th>Attendance</th></tr>
              </thead>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.date} class={r.date === today ? 'today' : ''}>
                    <td class="dcol">{Number(r.date.slice(8))}</td>
                    <td class={r.att ? 'at' + r.att : ''}>{ATT[r.att] || ''}</td>
                  </tr>
                ))}
                <tr class="tot">
                  <td class="dcol">Total</td>
                  <td>{t.present} P · {t.half} H · {t.absent} A</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
        <button class="btn alt" onClick={onLeave}>{leaveLabel}</button>
      </div>
    </div>
  );
}

// The office: every worker with a job card, to open anyone's card.
function OfficeList({ workers, onOpen, onLock }) {
  const list = [...workers].sort((a, b) =>
    a.active === b.active ? String(a.name).localeCompare(String(b.name), 'en', { numeric: true }) : a.active ? -1 : 1,
  );
  return (
    <div class="shell" style="padding-bottom:24px">
      <div class="sb-shim" />
      <div class="top">
        <div class="apptitle">Job cards</div>
        <div class="top-sub"><span>Office · every worker</span><span>Jacquard Saree</span></div>
      </div>
      <div class="page">
        <div class="card">
          {!list.length && <div class="empty">No workers yet.</div>}
          {list.map((w) => (
            <button class="linkrow" key={w.cardId} onClick={() => onOpen(w)}>
              {w.name}{w.active ? '' : ' (left)'}
              <span>{KINDS[w.kind] || ''} ›</span>
            </button>
          ))}
        </div>
        <button class="btn alt" onClick={onLock}>Lock: forget the master PIN on this phone</button>
      </div>
    </div>
  );
}

export function CardApp() {
  const [mode, setMode] = useState(() => (keep.get(MASTER_KEY) ? 'office' : 'worker'));
  const [pin, setPin] = useState(() => keep.get(PIN_KEY));
  const [ids, setIds] = useState(null);
  const [master, setMaster] = useState(() => keep.get(MASTER_KEY));
  const [officeId, setOfficeId] = useState(null);
  const [office, setOffice] = useState({ ready: false, data: null });
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.documentElement.dataset.unit = 'jacquard';
  }, []);

  useEffect(() => {
    setIds(null);
    if (validPin(pin)) cardIds(pin).then(setIds);
  }, [pin]);

  useEffect(() => {
    setOfficeId(null);
    if (validMasterPin(master)) masterId(master).then(setOfficeId);
  }, [master]);

  useEffect(() => {
    if (!officeId) return undefined;
    setOffice({ ready: false, data: null });
    return backend.watchDoc(S('cards', officeId), setOffice);
  }, [officeId]);

  const forgetPin = () => {
    keep.del(PIN_KEY);
    setPin('');
  };
  const lock = () => {
    keep.del(MASTER_KEY);
    setMaster('');
    setOpen(null);
    setMode('worker');
  };

  useEffect(() => {
    if (officeId && office.ready && !(office.data && office.data.office)) {
      setError(office.error ? 'Could not open the list. Check the internet.' : 'Wrong master PIN. Try again.');
      keep.del(MASTER_KEY);
      setMaster('');
    }
  }, [office]);

  if (mode === 'office') {
    if (!validMasterPin(master)) {
      return (
        <PinPad
          key="office"
          digits={6}
          title="Office"
          hint="Type the 6-digit master PIN"
          error={error}
          onDone={(p) => {
            setError('');
            keep.set(MASTER_KEY, p);
            setMaster(p);
          }}
          switchLabel="I'm a worker: use my PIN"
          onSwitch={() => {
            setError('');
            setMode('worker');
          }}
        />
      );
    }
    if (!office.ready || !(office.data && office.data.office)) return <div class="center muted" style="text-align:center">Opening the list…</div>;
    if (open) {
      return (
        <CardView
          key={open.cardId}
          ids={open}
          onBack={() => setOpen(null)}
          leaveLabel="Back to every worker"
          onLeave={() => setOpen(null)}
          onMissing={() => setOpen(null)}
        />
      );
    }
    return <OfficeList workers={office.data.workers || []} onOpen={setOpen} onLock={lock} />;
  }

  if (!validPin(pin)) {
    return (
      <PinPad
        key="worker"
        digits={4}
        title="Job card"
        hint="Type your 4-digit PIN"
        error={error}
        onDone={(p) => {
          setError('');
          keep.set(PIN_KEY, p);
          setPin(p);
        }}
        switchLabel="Office"
        onSwitch={() => {
          setError('');
          setMode('office');
        }}
      />
    );
  }
  if (!ids) return <div class="center muted" style="text-align:center">Opening your job card…</div>;
  return (
    <CardView
      key={ids.cardId}
      ids={ids}
      leaveLabel="Not you? Use another PIN"
      onLeave={forgetPin}
      onMissing={(err) => {
        setError(err ? 'Could not open the job card. Check the internet.' : 'Wrong PIN. Try again.');
        forgetPin();
      }}
    />
  );
}
