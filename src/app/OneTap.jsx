import { useEffect, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { RULES, rulesText, rulesEmails } from './rules.js';
import { rulesHash, fileErrorText } from '../lib/files.js';

// One-tap updates for the master login: the Google script updates itself, and puts this app's
// safety rules in Firebase (the script checks it is the master asking, and takes the code and rules
// only from the app's own website).

// The Google script's link (settings/drive).
export function useDriveUrl() {
  const [st, setSt] = useState({ ready: false, data: null });
  useEffect(() => files.watchSettings(setSt), []);
  return (st.data && st.data.url) || '';
}

// The script's version and whether Firebase's rules are this app's: asked once in 5 minutes.
let last = null;
export function forgetGoogleStatus() {
  last = null;
}
async function googleStatus(url, { me, shared }, fresh) {
  const own = await rulesHash(rulesText(shared, me));
  const key = url + '|' + own;
  if (!fresh && last && last.key === key && Date.now() - last.at < 5 * 60 * 1000) return last.value;
  let value;
  try {
    const r = await files.rules(url);
    value = { version: r.version || 0, rules: r.hash === own ? 'same' : 'old', back: !!r.back };
  } catch (e) {
    value = { version: e.version || 0, rules: 'unknown', code: e.code || '', error: fileErrorText(e) };
  }
  last = { key, at: Date.now(), value };
  return value;
}

// For the master with the script set up: { on, url, emails, st, refresh }. st: null while asking.
// again: a value that changes when it should look again (the last answer is reused for 5 minutes,
// and every update forgets it).
export function useGoogleStatus(ctx, logins, again) {
  const url = useDriveUrl();
  const on = !!(ctx.access && ctx.access.master) && !!(url || files.trial);
  const emails = rulesEmails(ctx, logins);
  const [st, setSt] = useState(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) return undefined;
    let live = true;
    googleStatus(url, emails, n > 0).then((v) => live && setSt(v));
    return () => {
      live = false;
    };
  }, [on, url, emails.me, emails.shared, n, again]);
  return { on, url, emails, st, refresh: () => setN((x) => x + 1) };
}

// Update safety rules (and Put back the old rules), above the copy-and-paste steps.
export function RulesOneTap({ ctx, g }) {
  const [busy, setBusy] = useState('');
  const [armed, setArmed] = useState(false);
  const { st, emails } = g;
  async function update() {
    setBusy('update');
    try {
      const r = await files.rulesUpdate(g.url, { me: emails.me, shared: emails.shared, want: await rulesHash(RULES), hash: await rulesHash(rulesText(emails.shared, emails.me)) });
      forgetGoogleStatus();
      ctx.toast(r.same ? 'The rules in Firebase were already up to date.' : 'Safety rules updated. They work within a minute.');
    } catch (e) {
      ctx.toast(fileErrorText(e));
    }
    setBusy('');
    g.refresh();
  }
  async function back() {
    if (!armed) return setArmed(true);
    setArmed(false);
    setBusy('back');
    try {
      await files.rulesBack(g.url);
      forgetGoogleStatus();
      ctx.toast('The old rules are back. They work within a minute.');
    } catch (e) {
      ctx.toast(fileErrorText(e));
    }
    setBusy('');
    g.refresh();
  }
  return (
    <div class="onetap">
      {!st && <p class="small muted">Checking the rules in Firebase…</p>}
      {st && st.rules === 'same' && <p class="small">✓ The safety rules in Firebase are this app's.</p>}
      {st && st.rules === 'old' && <p class="small out">The safety rules in Firebase are older than this app.</p>}
      {st && st.rules === 'unknown' && (
        <p class="small muted">{st.code === 'unknown-action' ? 'To update them in one tap, first update the Google script (P&L › Setup › Google Drive).' : st.error}</p>
      )}
      {st && st.rules === 'old' && !emails.shared && <p class="small out">Set the shared login's email first (P&L › Setup › Logins).</p>}
      {st && st.rules === 'old' && emails.shared && (
        <button class="btn" disabled={!!busy} onClick={update}>{busy === 'update' ? 'Updating…' : 'Update safety rules'}</button>
      )}
      {st && st.back && (
        <button class="linkbtn" disabled={!!busy} onClick={back}>{busy === 'back' ? 'Putting back…' : armed ? 'Tap again to put back the old rules' : 'Put back the old rules'}</button>
      )}
    </div>
  );
}
