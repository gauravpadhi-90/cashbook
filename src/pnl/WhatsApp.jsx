import { useEffect, useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { fileErrorText } from '../lib/files.js';
import { Sheet } from '../app/ui.jsx';
import { useDriveUrl } from '../app/OneTap.jsx';
import { sortByName } from '../lib/salary.js';

// P&L › Setup › WhatsApp (the master only). The factory's own number on Meta's WhatsApp Cloud API,
// run by the Google script (drive-script/Code.gs, version 36). Nothing is sent until: the number is
// connected, sending is turned on, and that one feature is ticked "I approve". Each person gets
// messages only after they send "Hi" to the number; STOP takes them off. Meta's access token goes to
// the script once and stays there: the app never gets it back.

const ROLES = [
  ['owner', 'Owner'],
  ['supervisor', 'Supervisor'],
  ['repair', 'Repair person'],
  ['office', 'Office'],
  ['warper', 'Warper (outside)'],
];
const LANGS = [
  ['en', 'English'],
  ['hi', 'हिंदी'],
  ['or', 'ଓଡ଼ିଆ'],
];
const roleName = (r) => (ROLES.find((x) => x[0] === r) || [r, r])[1];
const langName = (l) => (LANGS.find((x) => x[0] === l) || [l, l])[1];
const fill = (text, ex) => String(text || '').replace(/\{\{(\d)\}\}/g, (m, n) => (ex && ex[n - 1] !== undefined ? ex[n - 1] : m));
const when = (ms) => (ms ? new Date(ms).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');
const WHY = {
  'sending-off': 'Sending is off',
  'not-approved': 'Not approved yet',
  'not-connected': 'Number not connected',
  'no-yes-from-them': 'They haven’t sent Hi yet',
  'daily-limit': '200 messages today already',
  'needs-their-message-first': 'This one answers only after they write',
  'waiting-meta': 'Meta hasn’t approved this message yet. Try again once step 3 shows ✅',
  'needs-hi-24h': 'Meta lets this test go only if that phone sent a WhatsApp to the factory number in the last 24 hours. Send Hi from it, then try again',
};

export function WhatsAppSheet({ ctx, onClose }) {
  const { toast, data } = ctx;
  const url = useDriveUrl();
  const [st, setSt] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const [tpl, setTpl] = useState(null);
  const [part, setPart] = useState('');
  const ready = !!(url || files.trial);

  const ask = async (action, extra, label) => {
    setBusy(label || action);
    try {
      const r = await files.wa(url, action, extra);
      if (r.features) setSt(r);
      setBusy('');
      return r;
    } catch (e) {
      toast(fileErrorText(e));
      setBusy('');
      return null;
    }
  };

  useEffect(() => {
    if (!ready) return;
    files
      .wa(url, 'waStatus')
      .then(setSt)
      .catch((e) => setErr(fileErrorText(e)));
  }, [ready, url]);

  async function loadTemplates(submit) {
    const r = await ask('waTemplates', { submit: !!submit }, submit ? 'submit' : 'tpl');
    if (!r) return;
    setTpl(r);
    if (submit) {
      const bad = (r.made || []).filter((x) => !x.ok);
      toast(bad.length ? bad.length + ' not sent: ' + bad[0].err : 'Sent to Meta. Approval usually takes minutes to a day.');
    } else if (r.error) toast('Meta said: ' + r.error);
  }

  if (!ready) {
    return (
      <Sheet title="💬 WhatsApp" onClose={onClose}>
        <div class="warn">Set up Google Drive first (Setup › Google Drive).</div>
      </Sheet>
    );
  }
  if (err || !st) {
    return (
      <Sheet title="💬 WhatsApp" onClose={onClose}>
        {err ? <div class="warn">{err}</div> : <p class="small muted">Asking the Google script…</p>}
      </Sheet>
    );
  }

  const people = st.people || [];
  const said = people.filter((p) => p.consent === 'yes').length;
  const features = st.features || [];
  const approved = features.filter((f) => st.approved && st.approved[f.id]).length;
  const tplList = (tpl && tpl.templates) || [];
  const tplNeeded = features.filter((f) => f.template).length * 2;
  const tplOk = tplList.filter((t) => t.status === 'APPROVED' && features.some((f) => f.template === t.name)).length;
  const heard = (st.log || []).some((l) => l.feature === 'in');
  const checks = [
    [st.connected, '1. Number connected to the app', st.connected ? 'Done' : 'Step 1 below'],
    [heard, '2. Meta sends replies here (webhook)', heard ? 'A message came in' : 'Paste the link in Meta, then send Hi'],
    [people.length > 0 && said === people.length, '3. People added and said Hi', people.length ? said + ' of ' + people.length + ' said Hi' : 'Step 2 below'],
    [tpl ? tplOk >= tplNeeded : false, '4. Messages approved by Meta', tpl ? tplOk + ' of ' + tplNeeded : 'Step 3 below'],
    [approved === features.length, '5. You approve each feature', approved + ' of ' + features.length],
    [st.on, '6. Sending turned on', st.on ? 'On' : 'Off'],
  ];

  return (
    <Sheet title="💬 WhatsApp" onClose={onClose}>
      <div class="card">
        <div class="row">
          <b class="grow">{st.on ? '✅ Sending is on' : '⏸️ Sending is off'}</b>
          <span class="small muted">{st.today} of {st.cap} today</span>
        </div>
        <p class="small muted">Nothing goes out until a feature below is ticked “I approve” and sending is on. Each person gets messages only after they send Hi.</p>
        {st.on ? (
          <button class="btn alt" disabled={!!busy} onClick={() => ask('waSetup', { on: false }, 'onoff').then((r) => r && toast('WhatsApp sending is off.'))}>
            Turn sending off
          </button>
        ) : (
          <button class="btn" disabled={!!busy || !st.connected} onClick={() => ask('waSetup', { on: true }, 'onoff').then((r) => r && toast('WhatsApp sending is on, for the features you approved.'))}>
            Turn sending on
          </button>
        )}
      </div>

      <h2>Before WhatsApp works</h2>
      <div class="card">
        {checks.map(([ok, label, note]) => (
          <div class="row" key={label} style="padding:4px 0">
            <span style="width:28px">{ok ? '✅' : '⬜'}</span>
            <span class="grow">{label}</span>
            <span class="small muted">{note}</span>
          </div>
        ))}
      </div>

      <Step n="1" title="Connect the number" open={part === 'connect' || !st.connected} onToggle={() => setPart(part === 'connect' ? '' : 'connect')} done={st.connected}>
        <Connect st={st} url={url} busy={busy} ask={ask} toast={toast} />
      </Step>

      <Step n="2" title={'People (' + said + ' of ' + people.length + ' said Hi)'} open={part === 'people'} onToggle={() => setPart(part === 'people' ? '' : 'people')} done={people.length > 0 && said === people.length}>
        <People st={st} busy={busy} ask={ask} workers={sortByName((data.workerList || []).filter((w) => w.active !== false))} />
      </Step>

      <Step n="3" title="Messages approved by Meta" open={part === 'tpl'} onToggle={() => { setPart(part === 'tpl' ? '' : 'tpl'); if (!tpl && st.wabaId && st.connected) loadTemplates(false); }} done={tpl ? tplOk >= tplNeeded : false}>
        <p class="small muted">Meta checks each message before it can go to someone who hasn't written in the last 24 hours. Send them once; Meta answers in minutes to a day. Odia isn't offered by Meta, so Odia readers get the Hindi one then (and Odia inside the 24 hours).</p>
        <button class="btn" disabled={!!busy || !st.connected || !st.wabaId} onClick={() => loadTemplates(true)}>
          {busy === 'submit' ? 'Sending…' : 'Send the messages to Meta for approval'}
        </button>
        <button class="btn alt" style="margin-top:8px" disabled={!!busy || !st.connected || !st.wabaId} onClick={() => loadTemplates(false)}>
          {busy === 'tpl' ? 'Asking Meta…' : 'Check with Meta now'}
        </button>
        {tplList.length > 0 && (
          <table class="small" style="margin-top:8px;width:100%">
            <thead>
              <tr><th align="left">Message</th><th align="left">Language</th><th align="left">Meta</th></tr>
            </thead>
            <tbody>
              {tplList.map((t) => (
                <tr key={t.name + t.lang}>
                  <td>{(features.find((f) => f.template === t.name) || {}).name || t.name}</td>
                  <td>{t.lang === 'hi' ? 'Hindi' : t.lang === 'en' ? 'English' : t.lang}</td>
                  <td>{t.status === 'APPROVED' ? '✅ Approved' : t.status === 'REJECTED' ? '❌ Refused ' + (t.why || '') : '⏳ ' + String(t.status || '').toLowerCase()}{t.category ? <span class="muted" style="font-size:10px"> {t.category.toLowerCase()}</span> : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Step>

      <Hello people={people} busy={busy} ask={ask} toast={toast} connected={st.connected} />

      <h2>Your checklist: approve each feature</h2>
      <p class="small muted" style="margin-top:-6px">Read the message, send yourself a test, then tick. Untick any time to stop that one.</p>
      {features.map((f) => (
        <Feature key={f.id} f={f} st={st} busy={busy} ask={ask} toast={toast} tplList={tplList} />
      ))}

      <h2>Last messages</h2>
      <div class="card">
        {(st.log || []).length === 0 && <p class="small muted">None yet.</p>}
        {(st.log || []).slice(0, 20).map((l, i) => (
          <div key={i} class="row small" style="padding:3px 0">
            <span class="grow">{l.feature === 'in' ? '⬅️ From ' + l.to : '➡️ ' + (l.feature === 'hello' ? 'Test' : (features.find((f) => f.id === l.feature) || {}).name || l.feature) + ' to ' + l.to}{l.test ? ' (test)' : ''}</span>
            <span class="muted">{l.status}{l.err ? ': ' + l.err : ''} · {when(l.at)}</span>
          </div>
        ))}
        {st.hookError && <p class="small warn">Last problem with a message coming in: {st.hookError}</p>}
      </div>
    </Sheet>
  );
}

// A plain test text works before our own messages are approved, to anyone who wrote to the number in
// the last 24 hours (Meta's Hello World works only from its test numbers, so it isn't used).
function Hello({ people, busy, ask, toast, connected }) {
  const ok = people.filter((p) => p.consent === 'yes' && p.id);
  const [to, setTo] = useState('');
  const pick = to || ((ok.find((p) => p.role === 'owner') || ok[0] || {}).id || '');
  async function send() {
    const r = await ask('waHello', { person: pick }, 'hello');
    if (!r) return;
    toast(r.sent ? 'Test sent to ' + r.to + '.' : 'Not sent: ' + (WHY[r.why] || r.why));
  }
  return (
    <div class="card">
      <b>Test the number</b>
      <p class="small muted" style="margin:4px 0 6px">Sends “Test from Tashi Creation”. It works before Meta approves your messages, but only to a phone that sent a WhatsApp to the factory number in the last 24 hours: send Hi from it first.</p>
      {ok.length === 0 ? (
        <p class="small muted">Nobody on the list has sent Hi yet.</p>
      ) : (
        <>
          <select value={pick} onChange={(e) => setTo(e.target.value)} disabled={!!busy}>
            {ok.map((p) => (
              <option key={p.id} value={p.id}>{p.name} · {p.phone}</option>
            ))}
          </select>
          <button class="btn small alt" style="margin-top:8px" disabled={!!busy || !connected || !pick} onClick={send}>
            {busy === 'hello' ? 'Sending…' : 'Send a test'}
          </button>
        </>
      )}
    </div>
  );
}

function Step({ n, title, open, onToggle, done, children }) {
  return (
    <div class="card">
      <button class="linkrow" onClick={onToggle}>
        {done ? '✅' : n + '.'} {title} <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && <div style="margin-top:8px">{children}</div>}
    </div>
  );
}

function Copy({ label, text, toast }) {
  return (
    <div style="margin:6px 0">
      <div class="small muted">{label}</div>
      <div class="row">
        <code class="grow small" style="word-break:break-all">{text}</code>
        <button
          class="btn small alt"
          onClick={() => {
            try {
              navigator.clipboard.writeText(text);
              toast('Copied.');
            } catch (e) {
              toast('Copy it by hand.');
            }
          }}
        >
          Copy
        </button>
      </div>
    </div>
  );
}

function Connect({ st, url, busy, ask, toast }) {
  const [phoneId, setPhoneId] = useState(st.phoneId || '');
  const [wabaId, setWabaId] = useState(st.wabaId || '');
  const [tok, setTok] = useState('');
  async function save() {
    const r = await ask('waSetup', { phoneId: phoneId.trim(), wabaId: wabaId.trim(), ...(tok.trim() ? { accessToken: tok.trim() } : {}) }, 'connect');
    if (!r) return;
    setTok('');
    toast(r.check && !/^Meta said/.test(r.check) ? 'Connected: ' + r.check : r.check || 'Saved.');
  }
  return (
    <>
      <p class="small muted">From Meta's WhatsApp Manager (API Setup page): the Phone number ID, the WhatsApp Business Account ID, and the System User's access token.</p>
      <label class="small">Phone number ID</label>
      <input inputMode="numeric" value={phoneId} onInput={(e) => setPhoneId(e.target.value)} placeholder="e.g. 1234567890123" />
      <label class="small">WhatsApp Business Account ID</label>
      <input inputMode="numeric" value={wabaId} onInput={(e) => setWabaId(e.target.value)} placeholder="e.g. 9876543210987" />
      <label class="small">Access token {st.hasToken ? '(saved; type only to change it)' : ''}</label>
      <input type="password" autoComplete="off" value={tok} onInput={(e) => setTok(e.target.value)} placeholder={st.hasToken ? '••••••••' : 'Paste the token here'} />
      <button class="btn" disabled={!!busy || !phoneId.trim() || (!st.hasToken && !tok.trim())} onClick={save}>
        {busy === 'connect' ? 'Checking with Meta…' : 'Save and check'}
      </button>
      {st.connected && <Register st={st} busy={busy} ask={ask} toast={toast} />}
      <p class="small muted" style="margin-top:10px">Then in Meta › WhatsApp › Configuration › Webhook, paste these two and subscribe to <b>messages</b>:</p>
      <Copy label="Callback URL" text={(url || 'https://script.google.com/…/exec') + '?wa=' + st.hook} toast={toast} />
      <Copy label="Verify token" text={st.verify} toast={toast} />
      <p class="small muted">Keep the callback URL private: it is the key that lets Meta pass messages to the app.</p>
    </>
  );
}

function Register({ st, busy, ask, toast }) {
  const [pin, setPin] = useState('');
  async function go() {
    const r = await ask('waRegister', { pin }, 'register');
    if (!r) return;
    setPin('');
    if (r.regError) toast('Meta said: ' + r.regError);
    else toast(r.subError ? 'Registered. Linking messages: ' + r.subError : 'Registered: the number is ready, and messages will come to the app.');
  }
  return (
    <div style="margin-top:10px">
      <b class="small">{st.registered ? '✅ Number registered for the app' : 'Register the number for the app'}</b>
      <p class="small muted" style="margin:4px 0">Pick a 6-digit PIN and write it down somewhere safe: Meta asks for it to move or delete the number. {st.registered ? 'Register again only if Meta says the number is not registered.' : ''}</p>
      <div class="row">
        <input class="grow" inputMode="numeric" maxLength={6} value={pin} onInput={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit PIN" />
        <button class="btn small" disabled={!!busy || pin.length !== 6} onClick={go}>{busy === 'register' ? 'Registering…' : 'Register'}</button>
      </div>
    </div>
  );
}

function People({ st, busy, ask, workers }) {
  const [list, setList] = useState(() => (st.people || []).map((p) => ({ ...p })));
  const [editing, setEditing] = useState(-1); // which person's name, number and language are being changed
  const setAt = (i, patch) => setList(list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const [add, setAdd] = useState({ name: '', phone: '', role: 'repair', lang: 'en', workerId: '', inPerson: false, noApp: false });
  const dirty = JSON.stringify(list.map(strip)) !== JSON.stringify((st.people || []).map(strip));
  function strip(p) {
    return { name: p.name, phone: p.phone, role: p.role, lang: p.lang, workerId: p.workerId || '', inPerson: p.inPerson === undefined ? p.consentHow === 'in person' : !!p.inPerson, noApp: p.role === 'repair' && !!p.noApp };
  }
  async function save() {
    const r = await ask('waPeopleSave', { people: list.map(strip) }, 'people');
    if (r) {
      setEditing(-1);
      setList(r.people.map((p) => ({ ...p })));
    }
  }
  const consentWord = (p) => (p.consent === 'stop' ? '⛔ sent STOP' : p.inPerson || (p.inPerson === undefined && p.consentHow === 'in person') ? '✅ said yes in person' : p.consent === 'yes' ? '✅ said Hi' : '⏳ waiting for Hi');
  return (
    <>
      <p class="small muted">Each person sends “Hi” from their own WhatsApp to the factory number once. That is their yes; until then nothing goes to them. STOP takes them off. If someone told you yes in person (Meta allows that), tick “yes in person” instead.</p>
      {list.map((p, i) => (
        <div key={p.id || i} class="row small" style="padding:4px 0;border-bottom:1px solid #eee;flex-wrap:wrap">
          <span class="grow">
            <b>{p.name}</b> · {roleName(p.role)} · {langName(p.lang)}
            <br />
            <span class="muted">+{p.phone} · {p.consent ? consentWord(p) : 'new'}</span>
            {p.role === 'repair' && (
              <label class="small" style="display:block">
                <input type="checkbox" checked={!!p.noApp} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, noApp: e.target.checked } : x)))} /> No Job card app: breakdowns reach him at once
              </label>
            )}
          </span>
          {p.consent !== 'yes' || p.consentHow === 'in person' || p.inPerson ? (
            <label class="small" style="white-space:nowrap">
              <input type="checkbox" checked={p.inPerson === undefined ? p.consentHow === 'in person' : !!p.inPerson} disabled={p.consent === 'stop'} onChange={(e) => setList(list.map((x, j) => (j === i ? { ...x, inPerson: e.target.checked } : x)))} /> yes in person
            </label>
          ) : null}
          <button class="btn small alt" disabled={!!busy} onClick={() => (editing === i ? (dirty ? save() : setEditing(-1)) : setEditing(i))}>{editing === i ? (dirty ? (busy === 'people' ? 'Saving…' : 'Save') : 'Done') : 'Edit'}</button>
          <button class="btn small alt" onClick={() => { setEditing(-1); setList(list.filter((_, j) => j !== i)); }}>Remove</button>
          {editing === i && (
            <div style="flex-basis:100%;padding:6px 0">
              <input value={p.name} onInput={(e) => setAt(i, { name: e.target.value })} placeholder="Name" />
              <input inputMode="tel" value={p.phone} onInput={(e) => setAt(i, { phone: e.target.value })} placeholder="WhatsApp mobile, 10 digits" />
              <div class="chips">
                {LANGS.map(([k, v]) => (
                  <button key={k} class={p.lang === k ? 'on' : ''} onClick={() => setAt(i, { lang: k })}>{v}</button>
                ))}
              </div>
              <p class="small muted" style="margin:4px 0 0">A new number has to send Hi once again. A new name or language keeps their Hi. Tap Save to keep the change.</p>
            </div>
          )}
        </div>
      ))}
      <h3 style="margin-bottom:4px">Add a person</h3>
      <input value={add.name} onInput={(e) => setAdd({ ...add, name: e.target.value })} placeholder="Name" />
      <input inputMode="tel" value={add.phone} onInput={(e) => setAdd({ ...add, phone: e.target.value })} placeholder="WhatsApp mobile, 10 digits" />
      <div class="chips" style="flex-wrap:wrap">
        {ROLES.map(([k, v]) => (
          <button key={k} class={add.role === k ? 'on' : ''} onClick={() => setAdd({ ...add, role: k })}>{v}</button>
        ))}
      </div>
      <div class="chips">
        {LANGS.map(([k, v]) => (
          <button key={k} class={add.lang === k ? 'on' : ''} onClick={() => setAdd({ ...add, lang: k })}>{v}</button>
        ))}
      </div>
      {(add.role === 'repair' || add.role === 'supervisor') && (
        <select value={add.workerId} onChange={(e) => setAdd({ ...add, workerId: e.target.value, name: add.name || (workers.find((w) => w.id === e.target.value) || {}).name || '' })}>
          <option value="">Which worker is this? (for breakdowns)</option>
          {workers.map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
      )}
      <label class="row small" style="gap:8px;margin:6px 0">
        <input type="checkbox" checked={add.inPerson} onChange={(e) => setAdd({ ...add, inPerson: e.target.checked })} /> They told me yes in person
      </label>
      {add.role === 'repair' && (
        <label class="row small" style="gap:8px;margin:6px 0">
          <input type="checkbox" checked={add.noApp} onChange={(e) => setAdd({ ...add, noApp: e.target.checked })} /> No Job card app: breakdowns reach him on WhatsApp at once
        </label>
      )}
      <button
        class="btn alt"
        disabled={!add.name.trim() || add.phone.replace(/\D/g, '').length < 10 || (add.role === 'repair' && !add.workerId)}
        onClick={() => {
          setList(list.concat([{ ...add, name: add.name.trim() }]));
          setAdd({ name: '', phone: '', role: add.role, lang: add.lang, workerId: '', inPerson: false, noApp: false });
        }}
      >
        Add to the list
      </button>
      {add.role === 'repair' && !add.workerId && <p class="small muted">Pick which worker this is, so breakdowns of his kind reach him.</p>}
      <button class="btn" style="margin-top:8px" disabled={!!busy || !dirty} onClick={save}>
        {busy === 'people' ? 'Saving…' : dirty ? 'Save the list' : 'List saved'}
      </button>
    </>
  );
}

function Feature({ f, st, busy, ask, toast, tplList }) {
  const [lang, setLang] = useState('en');
  const ok = !!(st.approved && st.approved[f.id]);
  const meta = f.template ? tplList.filter((t) => t.name === f.template) : [];
  const said = (st.people || []).filter((p) => p.consent === 'yes' && p.id);
  const [to, setTo] = useState('');
  const pick = to || ((said.find((p) => p.role === 'owner') || said[0] || {}).id || '');
  async function test() {
    const r = await ask('waTest', { feature: f.id, person: pick }, 'test-' + f.id);
    if (!r) return;
    toast(r.sent ? 'Test sent to ' + (r.to || 'WhatsApp') + (r.lang ? ' in ' + langName(r.lang) : '') + '.' : 'Not sent: ' + (WHY[r.why] || r.why));
  }
  return (
    <div class="card">
      <div class="row">
        <b class="grow">{f.name}</b>
        <span class="small muted">{f.who}</span>
      </div>
      <p class="small" style="margin:6px 0">{f.what}</p>
      <div class="chips">
        {LANGS.map(([k, v]) => (
          <button key={k} class={lang === k ? 'on' : ''} onClick={() => setLang(k)}>{v}</button>
        ))}
      </div>
      <div class="small" style="background:#e7f7e2;border-radius:8px;padding:8px;margin:6px 0;white-space:pre-wrap">{fill((f.words || {})[lang] || (f.words || {}).en, f.example)}</div>
      <p class="small muted" style="margin:4px 0">
        {f.template
          ? meta.length
            ? 'Meta: ' + meta.map((t) => (t.lang === 'hi' ? 'Hindi ' : 'English ') + (t.status === 'APPROVED' ? '✅' : t.status === 'REJECTED' ? '❌' : '⏳')).join(', ') + (meta[0].category ? ' · ' + meta[0].category.toLowerCase() : '')
            : 'Needs Meta’s approval (step 3) for people who haven’t written in 24 hours.'
          : 'Free: it only answers, so no Meta approval needed.'}
      </p>
      <div class="row" style="gap:6px">
        <button class="btn small alt" disabled={!!busy || !st.connected || !pick} onClick={test}>
          {busy === 'test-' + f.id ? 'Sending…' : 'Send a test to'}
        </button>
        <select class="small" value={pick} disabled={!!busy || !said.length} onChange={(e) => setTo(e.target.value)} style="max-width:50%">
          {said.length === 0 && <option value="">Nobody has sent Hi yet</option>}
          {said.map((p) => (
            <option key={p.id} value={p.id}>{p.name} · {langName(p.lang)}</option>
          ))}
        </select>
      </div>
      {f.id === 'warper' && <WarperDays st={st} busy={busy} ask={ask} toast={toast} />}
      <label class="row" style="margin-top:8px;gap:8px">
        <input type="checkbox" checked={ok} disabled={!!busy} onChange={(e) => ask('waApprove', { feature: f.id, on: e.target.checked }, 'ok-' + f.id).then((r) => r && toast(e.target.checked ? f.name + ' approved.' : f.name + ' stopped.'))} />
        <b>{ok ? 'Approved: this one may send' : 'I approve this feature'}</b>
      </label>
      {ok && st.approved[f.id].at && <p class="small muted" style="margin:2px 0 0">Approved {new Date(st.approved[f.id].at).toLocaleDateString('en-IN')}.</p>}
    </div>
  );
}

// The warper's days limit: a beam with fewer days left than this is told to him (5 to start).
function WarperDays({ st, busy, ask, toast }) {
  const [days, setDays] = useState(String(st.warperDays || 5));
  const save = () => {
    const n = Math.round(Number(days));
    if (!(n >= 1 && n <= 30)) return toast('Type a number of days from 1 to 30.');
    ask('waSetup', { warperDays: n }, 'warper-days').then((r) => r && toast('The warper is told when a beam has fewer than ' + n + ' days left.'));
  };
  return (
    <div class="row" style="gap:8px;margin-top:8px;align-items:center">
      <span class="small">Tell him when a beam has fewer than</span>
      <input type="number" inputMode="numeric" min="1" max="30" value={days} style="width:64px" onInput={(e) => setDays(e.target.value)} />
      <span class="small">days left</span>
      <button class="btn small alt" disabled={!!busy} onClick={save}>{busy === 'warper-days' ? 'Saving…' : 'Save'}</button>
    </div>
  );
}
