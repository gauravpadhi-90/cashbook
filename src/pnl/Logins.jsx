import { useEffect, useRef, useState } from 'preact/hooks';
import { backend } from './store.js';
import { makeAccessStore } from '../store/accessActions.js';
import { AREAS, RIGHTS, RIGHT_NAMES, PRESETS, toggleRight, tidyAreas, rightsSummary, sameAreas, validEmail, MASTER_NAME } from '../lib/access.js';
import { Sheet, errorText } from '../app/ui.jsx';
import { RulesSteps, OwnLoginCard } from '../app/OwnLogin.jsx';

// P&L › Setup › Logins (the master login only): make logins and tick, for each area, what each may
// do: See, Add, Edit, Delete. Firebase's safety rules check the same ticks on every request.

const acc = makeAccessStore(backend);
const byName = (a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id));

export function LoginsSheet({ ctx, onClose }) {
  const { access, toast, name } = ctx;
  const [st, setSt] = useState({ ready: false, items: [] });
  const [form, setForm] = useState(null); // null | 'new' | a login
  const [rules, setRules] = useState(false);
  const [sharedDraft, setSharedDraft] = useState('');
  const [myName, setMyName] = useState(null); // null: not changing; text: the name being typed
  const brought = useRef('');
  const logins = access.logins || {};
  useEffect(() => acc.watchAll(setSt), []);

  // Firebase has just shown this login is the master: keep the record right (the rules copied from
  // the apps are filled in from it), also when it still held an older email.
  useEffect(() => {
    if (access.master && access.email && access.email !== 'trial' && logins.me !== access.email) acc.recordLogins({ me: access.email }).catch(() => {});
  }, [access.master, access.email, logins.me]);

  // The logins made before ticks (the shared login and the supervisors) come in with exactly what they
  // could do, as soon as Firebase has the new rules (and again when the shared login's email is given).
  const before = [logins.shared || '', ...(access.supervisors || [])].join(',');
  useEffect(() => {
    if (!access.master || !st.ready || st.error || brought.current === before) return;
    brought.current = before;
    acc
      .bringIn({ shared: logins.shared, supervisors: access.supervisors, have: st.items.map((x) => x.id) }, name)
      .then((n) => n && toast(n + (n === 1 ? ' login' : ' logins') + ' from before came in with what they could do.'))
      .catch((e) => toast(errorText(e)));
  }, [st.ready, st.error, before]);

  if (!access.master) {
    // No master yet: make your own login. Otherwise this is another login (the shared one, say).
    return (
      <Sheet title="Logins" onClose={onClose}>
        {!logins.me ? (
          <>
            <p class="small muted" style="margin-top:-6px">Logins are managed by the master login: your own. Make it first:</p>
            <OwnLoginCard ctx={ctx} />
          </>
        ) : (
          <div class="card">
            <p style="margin-top:0">Logins open only with your own login, the master. This app is signed in as <b>{access.email || 'another login'}</b>.</p>
            <p class="small muted" style="margin-bottom:0">Tap Sign out at the bottom of Setup, then sign in here with your own email and password.</p>
          </div>
        )}
      </Sheet>
    );
  }

  // Your own name on what you save, from any phone or computer (other logins have theirs below).
  async function saveMyName() {
    const n = String(myName || '').trim();
    if (!n) return toast('Type your name, as it should show on your entries.');
    try {
      await acc.setMasterName(n);
      setMyName(null);
      toast('Saved. Your entries are marked ' + n + '.');
    } catch (x) {
      toast(errorText(x));
    }
  }

  async function saveShared() {
    const e = sharedDraft.trim().toLowerCase();
    if (!validEmail(e)) return toast('Type the email the shared login uses.');
    if (e === access.email) return toast('That is your own login. Type the email Dad’s phone signs in with.');
    try {
      await acc.recordLogins({ me: access.email, shared: e });
      setSharedDraft('');
      toast('Saved.');
    } catch (x) {
      toast(errorText(x));
    }
  }

  const mine = access.email;
  const list = st.items.filter((x) => x.id !== mine);
  const active = list.filter((x) => !x.removed).sort(byName);
  const removed = list.filter((x) => x.removed).sort(byName);
  const refused = st.ready && st.error;

  return (
    <Sheet title="Logins" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">Each login sees and changes only what is ticked for it, in every app. Firebase checks the same ticks, so nothing else is reachable.</p>
      <div class="card lcard">
        <div class="lrow">
          <span class="grow">
            <b>You · master</b>
            <small>{mine}</small>
            <small>Everything, the logins, and the personal and trading accounts</small>
            <small>Your entries are marked <b>{logins.meName || MASTER_NAME}</b></small>
          </span>
          {myName === null && <button class="btn small alt" onClick={() => setMyName(logins.meName || MASTER_NAME)}>Change name</button>}
        </div>
        {myName !== null && (
          <div class="row" style="gap:8px;padding:0 0 12px">
            <input class="grow plain" maxLength={40} value={myName} onInput={(e) => setMyName(e.target.value)} aria-label="Your name" autofocus />
            <button class="btn small" onClick={saveMyName}>Save</button>
            <button class="btn small alt" onClick={() => setMyName(null)}>Cancel</button>
          </div>
        )}
      </div>

      {!logins.shared && (
        <div class="card">
          <h2>The shared login</h2>
          <p class="small muted" style="margin-top:-4px">Which email does Dad's phone sign in with? It brings that login in here, and goes into the safety rules.</p>
          <div class="row" style="gap:8px">
            <input class="grow plain" type="email" autocapitalize="off" placeholder="name@example.com" value={sharedDraft} onInput={(e) => setSharedDraft(e.target.value)} />
            <button class="btn small" onClick={saveShared}>Save</button>
          </div>
        </div>
      )}

      {refused && (
        <div class="card">
          <h2>One step in Firebase first</h2>
          <RulesSteps ctx={ctx} logins={logins} why="Logins need the new safety rules. Paste them once in Firebase, then open this page again: the shared login and the supervisors come in with what they can do today." />
        </div>
      )}

      {!refused && (
        <>
          <div class="card lcard">
            {!st.ready && <div class="empty">Loading…</div>}
            {st.ready && !active.length && <div class="empty">No other logins yet.</div>}
            {active.map((it) => (
              <button class="lrow" key={it.id} onClick={() => setForm(it)}>
                <span class="grow">
                  <b>{it.name || it.id}</b>
                  <small>{it.id}</small>
                  <small>{rightsSummary(it.areas)}</small>
                </span>
                <i class="caret">›</i>
              </button>
            ))}
          </div>
          <button class="btn" onClick={() => setForm('new')}>＋ New login</button>
          {removed.length > 0 && (
            <details class="removed">
              <summary class="small muted">Removed logins ({removed.length})</summary>
              <div class="card lcard">
                {removed.map((it) => (
                  <button class="lrow" key={it.id} onClick={() => setForm(it)}>
                    <span class="grow">
                      <b>{it.name || it.id}</b>
                      <small>{it.id} · opens nothing</small>
                    </span>
                    <i class="caret">›</i>
                  </button>
                ))}
              </div>
            </details>
          )}
        </>
      )}

      <p class="small muted">A login's password can't be changed here. To change it, remove the login and make a new one with another email.</p>
      <button class="linkbtn" onClick={() => setRules(!rules)}>{rules ? 'Hide the safety rules' : 'Safety rules in Firebase'}</button>
      {rules && <RulesSteps ctx={ctx} logins={logins} why="Paste these again only if a new version of the apps asks for it." />}

      {form && <LoginForm ctx={ctx} item={form === 'new' ? null : form} taken={list.map((x) => x.id).concat(mine)} onClose={() => setForm(null)} />}
    </Sheet>
  );
}

// One login: its name, (new) its email and password, and its ticks.
function LoginForm({ ctx, item, taken, onClose }) {
  const { access, toast, name } = ctx;
  const isNew = !item;
  const [nm, setNm] = useState(item ? item.name || '' : '');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [areas, setAreas] = useState(() => (item && !item.removed ? tidyAreas(item.areas) : {}));
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);

  async function save() {
    const n = nm.trim();
    if (!n) return toast('Give the login a name, like Dad or Supervisor.');
    setBusy(true);
    try {
      if (isNew) {
        const e = email.trim().toLowerCase();
        if (!validEmail(e)) throw Object.assign(new Error('Type an email, like name@example.com. It is only the login name.'), { code: 'form' });
        if (taken.includes(e)) throw Object.assign(new Error('That email already is a login: tap it in the list.'), { code: 'form' });
        if (pass.length < 6) throw Object.assign(new Error('The password needs at least 6 letters or numbers.'), { code: 'form' });
        const r = await acc.addLogin({ email: e, password: pass, name: n, areas }, name);
        toast(r.existed ? 'This email already had a login: it keeps its own password, with these ticks.' : 'Login made.');
      } else {
        await acc.saveLogin({ email: item.id, name: n, areas }, name);
        toast(item.removed ? 'Login back, with these ticks.' : 'Saved.');
      }
      onClose();
    } catch (e) {
      const c = String((e && e.code) || '');
      toast(c === 'form' ? e.message : c.includes('weak-password') ? 'Choose a longer password.' : c.includes('invalid-email') ? 'That email is not valid.' : errorText(e));
      setBusy(false);
    }
  }

  async function remove() {
    if (!sure) return setSure(true);
    setBusy(true);
    try {
      await acc.removeLogin({ email: item.id, name: item.name }, access.supervisors, name);
      toast('Removed: it opens nothing now.');
      onClose();
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }

  const changed = isNew || nm.trim() !== (item.name || '') || item.removed || !sameAreas(areas, item.areas);
  return (
    <Sheet title={isNew ? 'New login' : item.name || item.id} onClose={onClose}>
      <label class="f">
        Name
        <input value={nm} maxLength={40} placeholder="Dad, Supervisor, Accountant" onInput={(e) => setNm(e.target.value)} />
      </label>
      {isNew ? (
        <>
          <label class="f">
            Email
            <input type="email" value={email} autocapitalize="off" autocomplete="off" placeholder="name@example.com" onInput={(e) => setEmail(e.target.value)} />
            <small>Any email works; it is only the login name.</small>
          </label>
          <label class="f">
            Password
            <input type="text" value={pass} autocomplete="off" onInput={(e) => setPass(e.target.value)} />
            <small>At least 6 letters or numbers. Write it down for him.</small>
          </label>
        </>
      ) : (
        <p class="small muted" style="margin-top:-4px">{item.id}{item.removed ? ' · removed: it opens nothing until you save ticks again' : ''}</p>
      )}

      <div class="small muted" style="margin:6px 0 4px">Start from</div>
      <div class="chips presets">
        {PRESETS.map((p) => (
          <button key={p.id} class={sameAreas(areas, p.areas) ? 'on' : ''} onClick={() => setAreas(tidyAreas(p.areas))}>
            {p.name}
          </button>
        ))}
      </div>

      <div class="rgrid" aria-label="What this login may do">
        <div class="rg-row rg-head" aria-hidden="true">
          <span />
          {RIGHTS.map((r) => (
            <span key={r}>{RIGHT_NAMES[r]}</span>
          ))}
        </div>
        {AREAS.map((a) => (
          <div class="rg-row" key={a.id}>
            <span class="rg-name">
              <b>{a.name}</b>
              <small>{a.what}</small>
            </span>
            {RIGHTS.map((r) => {
              const on = (areas[a.id] || []).includes(r);
              return (
                <button key={r} class={'tick' + (on ? ' on' : '')} aria-pressed={on} aria-label={a.name + ': ' + RIGHT_NAMES[r]} onClick={() => setAreas(toggleRight(areas, a.id, r))}>
                  {on ? '✓' : ''}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p class="small muted">Add, Edit or Delete also tick See. The personal and trading accounts and this Logins page stay yours only.</p>

      <button class="btn" disabled={busy || !changed} onClick={save}>
        {busy ? 'Saving…' : isNew ? 'Make the login' : item.removed ? 'Give it these ticks' : 'Save'}
      </button>
      {!isNew && !item.removed && (
        <button class={'btn ' + (sure ? 'danger' : 'alt')} style="margin-top:8px" disabled={busy} onClick={remove}>
          {sure ? 'Tap again: it will open nothing' : 'Remove this login'}
        </button>
      )}
    </Sheet>
  );
}
