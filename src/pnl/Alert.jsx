import { useEffect, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { fileErrorText } from '../lib/files.js';
import { Sheet } from '../app/ui.jsx';
import { useDriveUrl } from '../app/OneTap.jsx';
import { shortDate } from '../lib/dates.js';

const HOURS = [17, 18, 19, 20, 21, 22];
const hourText = (h) => (h > 12 ? h - 12 : h) + ' pm';

// P&L › Setup › Evening check (the master only): once a day, at the hour picked here, the Google
// script looks at the day's production and sends your phone a notification only when something is
// wrong (a loom with no meters and no reason, low meters, no meter reading, missing attendance,
// beam reports not checked, cash not counted, beams near beran; on Mondays bank statements over a
// week old). On a normal day nothing comes. On Saturdays a second message sums up the week.
export function AlertSheet({ ctx, onClose }) {
  const { toast } = ctx;
  const url = useDriveUrl();
  const [st, setSt] = useState(null);
  const [err, setErr] = useState('');
  const [hour, setHour] = useState(19);
  const [busy, setBusy] = useState('');
  const ready = !!(url || files.trial);

  useEffect(() => {
    if (!ready) return;
    files
      .alertStatus(url)
      .then((r) => {
        setSt(r);
        setHour(r.hour || 19);
      })
      .catch((e) => setErr(fileErrorText(e)));
  }, [ready, url]);

  async function save(on) {
    setBusy(on ? 'on' : 'off');
    try {
      const r = await files.alertSetup(url, { on, hour });
      setSt(r);
      toast(on ? 'Evening check is on, every day around ' + hourText(hour) + '.' : 'Evening check is off.');
    } catch (e) {
      toast(fileErrorText(e));
    }
    setBusy('');
  }
  async function week() {
    setBusy('week');
    try {
      const r = await files.weekTest(url);
      toast(r.sent ? 'Sent the week’s summary to your phone.' : 'The summary: ' + (r.lines || []).join(' · '));
    } catch (e) {
      toast(fileErrorText(e));
    }
    setBusy('');
  }
  async function test() {
    setBusy('test');
    try {
      const r = await files.alertTest(url);
      toast(r.problems && r.problems.length ? 'Sent: ' + r.problems.length + ' things for today.' : 'Sent: nothing needs you today.');
    } catch (e) {
      toast(fileErrorText(e));
    }
    setBusy('');
  }

  return (
    <Sheet title="🌙 Evening check" onClose={onClose}>
      <p class="muted" style="margin-top:0">
        Every evening your phone gets one message with what went wrong in the day: looms with no meters and no reason, looms not running and why, low meters, no meter reading, missing attendance, beam reports not checked, cash not counted yet, beams beran within 3 days, and on Mondays bank statements over a week old. On a normal day nothing comes.
      </p>
      <p class="muted">
        On Saturdays a second message sums up the week: meters against the week before, the month's profit or loss (as the P&L last worked it out), cash in hand and the pay still to give.
      </p>
      {!ready && <div class="warn">Set up Google Drive first (Setup › Google Drive).</div>}
      {ready && err && <div class="warn">{err}</div>}
      {ready && !err && !st && <p class="small muted">Asking the Google script…</p>}
      {st && (
        <>
          <div class="card">
            <div class="row">
              <b class="grow">{st.on ? '✅ On, around ' + hourText(st.hour) : '⏸️ Off'}</b>
            </div>
            {st.last && (
              <p class="small muted" style="margin-bottom:0">
                Last check {shortDate(st.last.date)}: {st.last.problems ? st.last.problems + ' problems, sent to ' + st.last.sent + ' phone' + (st.last.sent === 1 ? '' : 's') : 'all fine, nothing sent'}.
              </p>
            )}
          </div>
          <h2>When</h2>
          <p class="small muted" style="margin-top:-6px">Pick a time after the supervisor finishes the day's entries.</p>
          <div class="chips">
            {HOURS.map((h) => (
              <button key={h} class={hour === h ? 'on' : ''} onClick={() => setHour(h)}>{hourText(h)}</button>
            ))}
          </div>
          <button class="btn" disabled={!!busy} onClick={() => save(true)}>{st.on ? 'Save the time' : 'Turn on'}</button>
          <button class="btn alt" style="margin-top:8px" disabled={!!busy} onClick={test}>Check today now</button>
          <button class="btn alt" style="margin-top:8px" disabled={!!busy} onClick={week}>Send the Saturday summary now</button>
          {st.on && (
            <button class="btn alt" style="margin-top:8px" disabled={!!busy} onClick={() => save(false)}>Turn off</button>
          )}
          <p class="small muted">It comes to the phones where you turned on notifications with your own login (Production › Beams › ⋯ › 🔔 Notifications on this phone).</p>
        </>
      )}
    </Sheet>
  );
}
