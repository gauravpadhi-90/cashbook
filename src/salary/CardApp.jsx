import { useEffect, useState } from 'preact/hooks';
import { backend } from '../store/index.js';
import { cardIds, cardTotals, cardLines, periodOf, periodRange, periodLabel, shiftPeriod, validPin, KINDS } from '../lib/salary.js';
import { todayIST, ddmm } from '../lib/dates.js';
import { rupees } from '../lib/ledger.js';

const PIN_KEY = 'jobcard-pin';
const S = (...r) => ['salary', 'jacquard', ...r];
const ATT = { P: 'Present', H: 'Half day', A: 'Absent' };

function savedPin() {
  try {
    return localStorage.getItem(PIN_KEY) || '';
  } catch (e) {
    return '';
  }
}

function PinPad({ onDone, error }) {
  const [typed, setTyped] = useState('');
  const press = (d) => {
    const next = (typed + d).slice(0, 4);
    setTyped(next);
    if (next.length === 4) {
      setTimeout(() => setTyped(''), 300);
      onDone(next);
    }
  };
  return (
    <div class="center">
      <h2 style="text-align:center;margin-bottom:4px">Job card</h2>
      <p class="muted" style="text-align:center;margin-top:0">Type your 4-digit PIN</p>
      <div class="pindots">{[0, 1, 2, 3].map((i) => <i key={i} class={i < typed.length ? 'on' : ''} />)}</div>
      {error && <p class="err" style="text-align:center">{error}</p>}
      <div class="pinpad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) =>
          k === '' ? <span key={i} /> : (
            <button key={i} onClick={() => (k === '⌫' ? setTyped(typed.slice(0, -1)) : press(k))} aria-label={k === '⌫' ? 'Delete' : k}>{k}</button>
          )
        )}
      </div>
    </div>
  );
}

export function CardApp() {
  const [pin, setPin] = useState(savedPin());
  const [ids, setIds] = useState(null);
  const [card, setCard] = useState({ ready: false, data: null });
  const [pay, setPay] = useState({ ready: false, data: null });
  const [error, setError] = useState('');
  const today = todayIST();
  const [period, setPeriod] = useState(periodOf(today));

  useEffect(() => {
    document.documentElement.dataset.unit = 'jacquard';
  }, []);

  useEffect(() => {
    setCard({ ready: false, data: null });
    setPay({ ready: false, data: null });
    if (validPin(pin)) cardIds(pin).then(setIds);
    else setIds(null);
  }, [pin]);

  useEffect(() => {
    if (!ids) return undefined;
    const a = backend.watchDoc(S('cards', ids.cardId), setCard);
    const b = backend.watchDoc(S('cardPay', ids.payId), setPay);
    return () => {
      a();
      b();
    };
  }, [ids]);

  const forget = () => {
    try {
      localStorage.removeItem(PIN_KEY);
    } catch (e) {
      /* fine */
    }
    setPin('');
  };

  useEffect(() => {
    if (ids && card.ready && !card.data) {
      setError(card.error ? 'Could not open the job card. Check the internet.' : 'Wrong PIN. Try again.');
      forget();
    }
  }, [card]);

  if (!validPin(pin)) {
    return (
      <PinPad
        error={error}
        onDone={(p) => {
          setError('');
          try {
            localStorage.setItem(PIN_KEY, p);
          } catch (e) {
            /* fine */
          }
          setPin(p);
        }}
      />
    );
  }
  if (!card.ready || !card.data) return <div class="center muted" style="text-align:center">Opening your job card…</div>;

  const c = card.data;
  const { from, to } = periodRange(period);
  const days = Object.entries(c.days || {})
    .filter(([d]) => d >= from && d <= to)
    .sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const t = cardTotals(c.days, from, to);
  const p = pay.data && pay.data.periods ? pay.data.periods[period] : null;
  const meterKind = c.kind === 'meter';

  return (
    <div class="shell" style="padding-bottom:24px">
      <div class="sb-shim" />
      <div class="top">
        <div class="apptitle">{c.name}</div>
        <div class="top-sub"><span>Job card · {KINDS[c.kind] || ''}</span><span>Jacquard Saree</span></div>
      </div>
      <div class="page">
        <div class="menubar">
          <button class="menu-btn" onClick={() => setPeriod(shiftPeriod(period, -1))} aria-label="Previous 15 days">‹</button>
          <div class="menu-date">{periodLabel(period)}</div>
          <button class="menu-btn" disabled={period >= periodOf(today)} onClick={() => setPeriod(shiftPeriod(period, 1))} aria-label="Next 15 days">›</button>
        </div>

        <div class="card">
          <div class="grid2">
            {meterKind ? (
              <>
                <div><div class="k">Meters</div><div class="v">{t.meters}</div></div>
                <div><div class="k">Incentive meters</div><div class="v">{t.inc}</div></div>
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

        <div class="card">
          {!days.length && <div class="empty">Nothing entered for these days yet.</div>}
          {days.map(([date, d]) => {
            const ln = cardLines(d);
            return (
              <div class="jrow" key={date}>
                <div class="jdate">{ddmm(date)}</div>
                <div class="grow">
                  {ln.m.map((x, i) => (
                    <div class="pl" key={i}><span>{x.n}</span><b>{x.t ? x.t + ' = ' : ''}{x.v} m</b></div>
                  ))}
                  {ln.inc && (
                    <div class="pl inc"><span>Incentive · {ln.inc.n}{ln.inc.r ? ' · ' + ln.inc.r : ''}</span><b>{ln.inc.v} m</b></div>
                  )}
                  {d.att && <div class="pl"><span>Attendance</span><b class={d.att === 'A' ? 'out' : 'in'}>{ATT[d.att]}</b></div>}
                </div>
              </div>
            );
          })}
        </div>
        <button class="btn alt" onClick={forget}>Not you? Use another PIN</button>
      </div>
    </div>
  );
}
