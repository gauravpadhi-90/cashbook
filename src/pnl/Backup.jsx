import { useEffect, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { fileErrorText } from '../lib/files.js';
import { Sheet } from '../app/ui.jsx';
import { useDriveUrl } from '../app/OneTap.jsx';
import { shortDate, timeIST } from '../lib/dates.js';

const sizeWords = (n) => (n >= 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

// P&L › Setup › Weekly backup (the master only): every Sunday at 2 am the Google script saves a copy
// of all the apps' data (Cashbook, bank, Salary and Production, P&L, My Tasks) as one file in
// Google Drive › Tashi files › Backups, keeping the newest 8. Back up now makes one at once.
export function BackupSheet({ ctx, onClose }) {
  const { toast } = ctx;
  const url = useDriveUrl();
  const [st, setSt] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const ready = !!(url || files.trial);

  useEffect(() => {
    if (!ready) return;
    files
      .backupStatus(url)
      .then(setSt)
      .catch((e) => setErr(fileErrorText(e)));
  }, [ready, url]);

  async function turn(on) {
    setBusy(on ? 'on' : 'off');
    try {
      setSt(await files.backupSetup(url, { on }));
      toast(on ? 'Weekly backup is on: every Sunday at 2 am.' : 'Weekly backup is off.');
    } catch (e) {
      toast(fileErrorText(e));
    }
    setBusy('');
  }
  async function now() {
    setBusy('now');
    try {
      const r = await files.backupNow(url);
      setSt(r);
      toast(r.last && !r.last.error ? 'Backed up: ' + r.last.count + ' records.' : 'The backup did not finish.');
    } catch (e) {
      toast(fileErrorText(e));
    }
    setBusy('');
  }

  const last = st && st.last;
  return (
    <Sheet title="💾 Weekly backup" onClose={busy === 'now' ? null : onClose}>
      <p class="muted" style="margin-top:0">
        Firebase keeps the only copy of your apps' data. Every Sunday at 2 am the Google script saves a copy of all of it (cashbooks, bank, salary and production, P&L, My Tasks) as one file in Google Drive › Tashi files › Backups. The newest 8 stay; older ones go to Drive's bin.
      </p>
      {!ready && <div class="warn">Set up Google Drive first (Setup › Google Drive).</div>}
      {ready && err && <div class="warn">{err}</div>}
      {ready && !err && !st && <p class="small muted">Asking the Google script…</p>}
      {st && (
        <>
          <div class="card">
            <b>{st.on ? '✅ On, every Sunday at 2 am' : '⏸️ Off'}</b>
            {last && !last.error && (
              <p class="small muted" style="margin-bottom:0">
                Last backup {shortDate(last.date)}, {timeIST(last.at)}: {last.count} records, {sizeWords(last.size)}{last.kept ? ', ' + last.kept + ' kept in Drive' : ''}.
              </p>
            )}
            {last && last.error && <p class="small out" style="margin-bottom:0">The last backup ({shortDate(last.date)}) failed: {last.error}</p>}
            {!last && <p class="small muted" style="margin-bottom:0">No backup yet.</p>}
          </div>
          {!st.on && <button class="btn" disabled={!!busy} onClick={() => turn(true)}>Turn on</button>}
          <button class="btn alt" style="margin-top:8px" disabled={!!busy} onClick={now}>{busy === 'now' ? 'Backing up… (up to a minute)' : 'Back up now'}</button>
          {st.on && <button class="btn alt" style="margin-top:8px" disabled={!!busy} onClick={() => turn(false)}>Turn off</button>}
          <p class="small muted">The file is the records exactly as Firebase keeps them, so they can be put back if ever needed.</p>
        </>
      )}
    </Sheet>
  );
}
