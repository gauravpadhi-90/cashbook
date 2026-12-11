import { useState } from 'preact/hooks';
import { store } from '../store/index.js';

function nice(e) {
  const c = (e && e.code) || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Email or password is wrong.';
  if (c.includes('too-many')) return 'Too many tries. Wait a few minutes.';
  if (c.includes('network')) return 'No internet connection.';
  return 'Could not sign in.';
}

export function Login({ title = 'Tashi Creation', icon = 'icon-192.png' } = {}) {
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function go(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await store.signIn(email.trim(), pass);
    } catch (x) {
      setErr(nice(x));
    }
    setBusy(false);
  }

  return (
    <form class="center" onSubmit={go}>
      <img class="logo" src={import.meta.env.BASE_URL + icon} alt="" />
      <h2 style="text-align:center">{title}</h2>
      <label class="f">Email
        <input type="email" value={email} onInput={(e) => setEmail(e.target.value)} autocomplete="username" required />
      </label>
      <label class="f">Password
        <input type="password" value={pass} onInput={(e) => setPass(e.target.value)} autocomplete="current-password" required />
      </label>
      {err && <p class="err">{err}</p>}
      <button class="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}
