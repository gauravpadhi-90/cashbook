import { useEffect, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { firebaseConfig } from '../config.js';
import code from '../../drive-script/Code.gs?raw';
import manifest from '../../drive-script/appsscript.json?raw';
import { scriptText, validScriptUrl, fileErrorText, sizeText, SCRIPT_VERSION } from '../lib/files.js';
import { Sheet, errorText } from '../app/ui.jsx';
import { forgetGoogleStatus } from '../app/OneTap.jsx';

const USER_SETTINGS = 'https://script.google.com/home/usersettings';

// P&L › Setup › Google Drive (the master only): sets up the small Google script in the other Gmail
// that keeps beam card photos and statement files in its Google Drive and sends the Production
// app's notifications.
export function DriveSheet({ ctx, onClose }) {
  const { toast, name } = ctx;
  const [st, setSt] = useState({ ready: false, data: null });
  useEffect(() => files.watchSettings(setSt), []);
  const saved = (st.data && st.data.url) || '';
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (st.ready) setUrl((u) => u || saved); // a link already typed or pasted stays
  }, [st.ready, saved]);
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
  const [updating, setUpdating] = useState(false);
  // Opened with the script set up: check it at once, so an update shows without a tap.
  useEffect(() => {
    if (st.ready && saved && !check && !busy) test(saved);
  }, [st.ready, saved]);
  const app = location.origin + import.meta.env.BASE_URL;
  const project = (firebaseConfig && firebaseConfig.projectId) || 'trial';

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text);
      toast(what + ' copied. Paste it in the script editor.');
    } catch (e) {
      toast('Could not copy here. Try on a computer.');
    }
  }
  async function test(u) {
    setBusy(true);
    try {
      setCheck(await files.ping(u));
    } catch (e) {
      setCheck({ error: fileErrorText(e) });
    }
    setBusy(false);
  }
  async function save() {
    const u = url.trim();
    if (!validScriptUrl(u)) return toast('Paste the Web app link: it starts with https://script.google.com/macros/s/ and ends with /exec.');
    setBusy(true);
    try {
      await files.saveUrl(u, name);
      toast('Saved.');
    } catch (e) {
      setBusy(false);
      return toast(errorText(e));
    }
    await test(u);
  }

  // Update script: the script takes its new code from the app's website (the master only).
  async function update() {
    setUpdating(true);
    try {
      const r = await files.update(saved);
      toast(r.same ? 'The script is already up to date.' : 'Script updated.');
      forgetGoogleStatus();
      // Google takes a while to switch to the new version: ask again for up to about 30 seconds,
      // so the Update button doesn't show again for a script that is already updated.
      for (let i = 0; i < 6; i++) {
        await new Promise((ok) => setTimeout(ok, 5000));
        await test(saved);
        let v = 0;
        try {
          v = (await files.ping(saved)).version || 0;
        } catch (e) {
          v = 0;
        }
        if (v >= SCRIPT_VERSION) break;
      }
    } catch (e) {
      setCheck({ ...check, updateError: fileErrorText(e) });
    }
    setUpdating(false);
  }

  const old = check && !check.error && (check.version || 0) < SCRIPT_VERSION;
  const copyButtons = (
    <div class="row" style="gap:8px;margin:6px 0">
      <button class="btn small alt" onClick={() => copy(scriptText(code, { project, app }), 'The script')}>Copy script</button>
      <button class="btn small alt" onClick={() => copy(manifest, 'The settings')}>Copy settings</button>
    </div>
  );
  return (
    <Sheet title="Google Drive" onClose={onClose}>
      <p class="small" style="margin-top:-6px">Beam card photos and bank statement files are kept in your other Gmail's Google Drive, in a folder called <b>Tashi files</b>, through a small Google script in that Gmail. It also sends the Production app's Beam finished notifications.</p>

      <div class="card">
        <h3 class="h3">Now</h3>
        {!saved && <p class="small out">Not set up yet.</p>}
        {saved && (
          <>
            <p class="small" style="word-break:break-all;margin:0 0 8px">Linked: {saved}</p>
            <button class="btn small alt" disabled={busy} onClick={() => test(saved)}>{busy ? 'Checking…' : 'Check it works'}</button>
          </>
        )}
        {check && check.error && <div class="warn" style="margin:10px 0 0">{check.error}</div>}
        {check && !check.error && (
          <p class="small" style="margin:10px 0 0">
            ✓ Working. It keeps files in <b>{check.email}</b>'s Drive: {sizeText(check.used)} of {sizeText(check.limit)} used (shared with that Gmail's mail and Photos).
          </p>
        )}
        {check && !check.error && check.timer && <TimerLine timer={check.timer} />}
        {old && check.canUpdate && (
          <div class="warn" style="margin:10px 0 0">
            A newer script is ready.
            <button class="btn" style="margin-top:8px" disabled={updating || busy} onClick={update}>{updating ? 'Updating…' : 'Update script'}</button>
            {check.updateError && <p class="small" style="margin:8px 0 0">{check.updateError}</p>}
          </div>
        )}
        {old && !check.canUpdate && (
          <div class="warn" style="margin:10px 0 0">
            The script in Google is older than the app. Update it once by hand, on a computer; after that, updates take one tap here.
            <ol class="small steps" style="margin-top:8px">
              <li>
                In the other Gmail, open <a href={USER_SETTINGS} target="_blank" rel="noopener">script.google.com/home/usersettings</a> and turn on <b>Google Apps Script API</b>.
              </li>
              <li>
                Open your script. Paste the script over <b>Code.gs</b> and the settings over <b>appsscript.json</b>, then Save (💾).
                {copyButtons}
              </li>
              <li>Deploy › Manage deployments › ✏️ › Version: <b>New version</b> › Deploy, and allow the new permissions. If Google doesn't ask, tap Run ▶ once and allow.</li>
            </ol>
          </div>
        )}
      </div>

      <div class="card">
        <h3 class="h3">Set it up once (easiest on a computer)</h3>
        <ol class="small steps">
          <li>Sign in to the other Gmail and open <b>script.google.com</b> › New project.</li>
          <li>
            Open <a href={USER_SETTINGS} target="_blank" rel="noopener">script.google.com/home/usersettings</a> and turn on <b>Google Apps Script API</b>, so the script can update itself later.
          </li>
          <li>
            In <b>Code.gs</b>, select everything and paste the script over it.
            <button class="btn small alt" style="display:block;margin-top:6px" onClick={() => copy(scriptText(code, { project, app }), 'The script')}>Copy script</button>
          </li>
          <li>
            ⚙️ Project Settings › tick <b>Show "appsscript.json" manifest file in editor</b>. Back in the editor, open <b>appsscript.json</b>, select everything and paste the settings over it.
            <button class="btn small alt" style="display:block;margin-top:6px" onClick={() => copy(manifest, 'The settings')}>Copy settings</button>
          </li>
          <li>Save (💾). Then <b>Deploy › New deployment</b> › ⚙️ Select type › <b>Web app</b>. Execute as: <b>Me</b>. Who has access: <b>Anyone</b>. Deploy.</li>
          <li>Google asks to allow access: choose the other Gmail. It warns because the script is your own and not checked by Google: tap <b>Advanced › Go to … (unsafe) › Allow</b>.</li>
          <li>Copy the <b>Web app</b> link it shows and paste it below, then Save.</li>
          <li>For phone notifications: in the Firebase console › ⚙️ Project settings › <b>Users and permissions</b> › Add member: the other Gmail as <b>Owner</b>. Accept the invite in that Gmail.</li>
        </ol>
        <label class="f">Web app link
          <input value={url} onInput={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" />
        </label>
        <button class="btn" disabled={busy} onClick={save}>Save and check</button>
        <p class="small muted" style="margin-bottom:0">Later updates: tap <b>Update script</b> when it shows here. Only when an update needs a new Google permission, the app says so: then paste the script and settings again and deploy a new version (Deploy › Manage deployments › ✏️ › Version: New version › Deploy). The link stays the same.</p>
      </div>
    </Sheet>
  );
}

// The script's 15-minute timer rings repairs and keeps the machine board up to date.
function TimerLine({ timer }) {
  if (timer.error) return <div class="warn" style="margin:10px 0 0">The repairs timer could not be checked: {timer.error}</div>;
  const mins = timer.lastRun ? Math.round((Date.now() - timer.lastRun) / 60000) : -1;
  if (timer.made || mins < 0) return <div class="warn" style="margin:10px 0 0">The repairs timer was off. It is on now: tap Check it works again in 20 minutes.</div>;
  if (mins > 30) return <div class="warn" style="margin:10px 0 0">The repairs timer last ran {mins} minutes ago. It should run every 15 minutes.</div>;
  // Version 39: the script notices a machine board written by an old copy of it and puts it right.
  const old = timer.oldCopyAt > Date.now() - 7 * 24 * 3600000;
  return (
    <>
    {old && (
      <div class="warn" style="margin:10px 0 0">
        ⚠️ An old copy of this Google script wrote the machine board on {new Date(timer.oldCopyAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}. This script put it right. To stop it for good: on a computer, open script.google.com › My Projects, open the older copy, tap Triggers (the clock) and delete its triggers.
      </div>
    )}
    <p class="small" style="margin:6px 0 0">
      ✓ Repairs timer ran {mins < 1 ? 'just now' : mins + ' min ago'}.{timer.biramError ? ' Purple board problem: ' + timer.biramError : ''}{timer.repairError ? ' Tickets problem: ' + timer.repairError : ''}
    </p>
    </>
  );
}
