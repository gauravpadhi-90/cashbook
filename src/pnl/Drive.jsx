import { useEffect, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { firebaseConfig } from '../config.js';
import code from '../../drive-script/Code.gs?raw';
import manifest from '../../drive-script/appsscript.json?raw';
import { scriptText, validScriptUrl, fileErrorText, sizeText, SCRIPT_VERSION } from '../lib/files.js';
import { Sheet, errorText } from '../app/ui.jsx';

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
    if (st.ready) setUrl(saved);
  }, [st.ready, saved]);
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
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

  const old = check && !check.error && (check.version || 0) < SCRIPT_VERSION;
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
        {old && <div class="warn" style="margin:10px 0 0">The script in Google is older than the app. Copy it again (step 2) and deploy a new version (last step).</div>}
      </div>

      <div class="card">
        <h3 class="h3">Set it up once (easiest on a computer)</h3>
        <ol class="small steps">
          <li>Sign in to the other Gmail and open <b>script.google.com</b> › New project.</li>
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
        <p class="small muted" style="margin-bottom:0">When the app asks for a new script later: copy it again, paste it over Code.gs, then Deploy › Manage deployments › ✏️ › Version: New version › Deploy. The link stays the same.</p>
      </div>
    </Sheet>
  );
}
