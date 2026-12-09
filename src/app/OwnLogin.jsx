import { useEffect, useState } from 'preact/hooks';
import { backend, store } from '../store/index.js';
import { rulesText, rulesEmails } from './rules.js';
import { useGoogleStatus, RulesOneTap } from './OneTap.jsx';
import { errorText } from './ui.jsx';

// Your own login: it can do everything the shared cashbook login can, and only it opens the personal
// and trading bank accounts. Dad's phone keeps the shared login. The Firebase rules carry both emails;
// the app fills them in, so the rules can be copied and pasted as they are.

const FIRESTORE = 'https://console.firebase.google.com/project/cashbook-8ca4d/firestore';

// Both emails: kept on the jacquard book when your own login is made (owner only).
export function useLogins() {
  const [state, setState] = useState({ ready: false, logins: null });
  useEffect(() => backend.watchDoc(['books', 'jacquard'], (s) => setState({ ready: true, logins: (s.data && s.data.logins) || null })), []);
  return state;
}

function copyText(text, toast) {
  const done = () => toast('Copied. Now paste it in Firebase.');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast('Could not copy: hold the text below to copy it.'));
  else toast('Could not copy: hold the text below to copy it.');
}

// The rules, with the steps. For the master with the Google script set up: one tap (Update safety
// rules); copy and paste stay as the other way. The master's own email goes in as yours, even when
// the logins record still holds an older one.
export function RulesSteps({ ctx, logins, why }) {
  const { me, shared } = rulesEmails(ctx, logins);
  const text = rulesText(shared, me);
  const g = useGoogleStatus(ctx, logins);
  const [show, setShow] = useState(false);
  const [byHand, setByHand] = useState(false);
  return (
    <div class="rules">
      {why && <p style="margin-top:0">{why}</p>}
      {g.on && <RulesOneTap ctx={ctx} g={g} />}
      {g.on && !byHand && (
        <button class="linkbtn" onClick={() => setByHand(true)}>
          Or copy and paste them yourself
        </button>
      )}
      {(!g.on || byHand) && <RulesByHand ctx={ctx} text={text} shared={shared} show={show} setShow={setShow} />}
    </div>
  );
}

function RulesByHand({ ctx, text, shared, show, setShow }) {
  return (
    <>
      <ol class="steps">
        <li>Tap <b>Copy the new rules</b>.</li>
        <li>
          Open <a href={FIRESTORE} target="_blank" rel="noopener">Firebase › Firestore Database</a> and tap <b>Rules</b>.
        </li>
        <li>Select all the old rules, paste, and tap <b>Publish</b>.</li>
      </ol>
      {!shared && <p class="small out">Put the shared cashbook login's email where the rules say replace-with-cashbook-email.</p>}
      <button class="btn" onClick={() => copyText(text, ctx.toast)}>Copy the new rules</button>
      <button class="linkbtn" onClick={() => setShow(!show)}>{show ? 'Hide the rules' : 'Show the rules'}</button>
      {show && <textarea class="rulestext" readOnly value={text} rows={10} />}
    </>
  );
}

export function OwnLoginCard({ ctx }) {
  const { ready, logins } = useLogins();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  if (store.mode === 'local') return null;
  if (!ready) return null;
  const mine = ctx.user && ctx.user.email ? ctx.user.email.toLowerCase() : '';
  const me = logins && logins.me;

  async function make(e) {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return ctx.toast('Type an email, like name@example.com.');
    if (pass.length < 6) return ctx.toast('The password needs at least 6 letters or numbers.');
    if (em === mine) return ctx.toast('That is the shared login. Choose another email.');
    setBusy(true);
    try {
      await backend.createLogin(em, pass);
    } catch (err) {
      const c = String((err && err.code) || err);
      if (!c.includes('email-already-in-use')) {
        setBusy(false);
        return ctx.toast(c.includes('weak-password') ? 'Choose a longer password.' : errorText(err));
      }
    }
    try {
      await backend.commit([{ path: ['books', 'jacquard'], mode: 'merge', data: { logins: { shared: mine, me: em } } }]);
      setMade(true);
      setPass('');
    } catch (err) {
      ctx.toast(errorText(err));
    }
    setBusy(false);
  }

  return (
    <div class="card">
      <h2>Your own login</h2>
      {!me ? (
        <form onSubmit={make}>
          <p class="small muted" style="margin-top:-4px">
            A login just for you. It opens everything the shared login does, and it is the only one that opens your personal and trading bank accounts. Dad's phone keeps the shared login.
          </p>
          <label class="f">
            Email
            <input type="email" value={email} autocapitalize="off" autocomplete="username" placeholder="name@example.com" onInput={(e) => setEmail(e.target.value)} />
            <small>Any email works; it is only your login name.</small>
          </label>
          <label class="f">
            Password
            <input type="password" value={pass} autocomplete="new-password" onInput={(e) => setPass(e.target.value)} />
          </label>
          <button class="btn" disabled={busy}>{busy ? 'Making it…' : 'Make my login'}</button>
        </form>
      ) : (
        <>
          <p class="small" style="margin-top:-4px">
            <b>{me}</b> · {mine === me ? 'this phone uses it ✓' : 'this phone uses the shared login'}
          </p>
          {(made || mine !== me) && (
            <RulesSteps
              ctx={ctx}
              logins={logins}
              why={made ? 'Made. Now let Firebase know: until the new rules are published, your login opens nothing.' : 'If the rules are not published yet, do it once:'}
            />
          )}
          {mine !== me && (
            <>
              <p class="small muted">Then sign out here and sign in with {me} on your phone only.</p>
              <button class="btn alt" onClick={() => store.signOut()}>Sign out to use my login</button>
            </>
          )}
        </>
      )}
    </div>
  );
}
