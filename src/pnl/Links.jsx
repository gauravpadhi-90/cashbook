import { useState } from 'preact/hooks';
import { pnl } from './store.js';
import { Sheet, errorText } from '../app/ui.jsx';

// Every link of the jacquard unit in one place: the apps (open, share), your lists, Firebase,
// and links you add yourself (like the Zari Watch page on the factory PC).

const LISTS = [
  { icon: '✅', name: 'Build list', url: 'https://claude.ai/code/artifact/d2dddabd-38a0-42be-b511-d42fd9752e23', note: 'What we built, and what is still to build.' },
  { icon: '⚠️', name: 'Precaution list', url: 'https://claude.ai/code/artifact/fb71d71e-af2a-42c1-a267-f98b1e7e41cb', note: 'Risks to keep in mind, and ideas not built.' },
];
const FIREBASE = {
  icon: '🔥',
  name: 'Firebase',
  url: 'https://console.firebase.google.com/project/cashbook-8ca4d/firestore',
  note: 'The database behind the apps (project cashbook-8ca4d). The safety rules are under Rules.',
};

function LinkCard({ l, toast, onRemove }) {
  const [sure, setSure] = useState(false);
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: l.name, url: l.url });
      else copy();
    } catch (e) {
      /* closed without sharing */
    }
  }
  function copy() {
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(l.url))
      .then(() => toast('Link copied.'))
      .catch(() => toast('Could not copy. Hold the address to copy it.'));
  }
  return (
    <div class="linkcard">
      <div class="lk-top">
        <span class="lk-ic" aria-hidden="true">{l.icon || '🔗'}</span>
        <div class="grow">
          <b>{l.name}</b>
          {l.note && <div class="small muted">{l.note}</div>}
        </div>
      </div>
      <div class="lk-url">{l.url}</div>
      <div class="lk-btns">
        <a class="btn small" href={l.url} target="_blank" rel="noopener">Open</a>
        {l.share && <button class="btn small alt" onClick={share}>Share</button>}
        <button class="btn small alt" onClick={copy}>Copy</button>
        {onRemove && (
          <button class={'btn small ' + (sure ? 'danger' : 'alt')} onClick={() => (sure ? onRemove() : setSure(true))}>
            {sure ? 'Remove?' : 'Remove'}
          </button>
        )}
      </div>
    </div>
  );
}

export function LinksView({ ctx }) {
  const { pd, toast, name } = ctx;
  const [adding, setAdding] = useState(false);
  // The apps' own addresses, from where this app is (the live site, or a trial copy).
  const base = location.origin + import.meta.env.BASE_URL;
  const apps = [
    { icon: '🖥️', name: 'Tashi Creation · Web', url: base + 'desk/', note: 'Everything in one place on a computer or big screen: Home, reports with Print and Excel, and every app.', share: true },
    { icon: '📒', name: 'Tashi Creation · Cashbook', url: base, note: 'Daily cash of both units. You and Dad.' },
    { icon: '💰', name: 'Salary', url: base + 'salary/', note: 'Sheet, Meter, Pay and Advance. Owner login.' },
    { icon: '🧵', name: 'Production', url: base + 'production/', note: "The supervisor's app: meters, attendance, designs and the meter reading. Nothing about money.", share: true },
    { icon: '🪪', name: 'Job card', url: base + 'salary/card/', note: 'For the workers: each opens his own card with his PIN.', share: true },
    { icon: '📲', name: 'Ringing app (Android)', url: 'https://github.com/gauravpadhi-90/cashbook/releases/latest/download/tashi-jobcard.apk', note: 'Tashi Job Card for the master and helper: their phone rings for repairs. Tap Open on an Android phone to download it.', share: true },
    { icon: '📊', name: 'P&L', url: base + 'pnl/', note: 'This app. Owner login.' },
    { icon: '✅', name: 'My Tasks', url: 'https://cashbook-8ca4d.web.app', note: 'Your own task app, with the family logins.', share: true },
  ];
  return (
    <div class="page">
      <div class="menubar">
        <span class="menu-title">🔗 Links</span>
        <span class="grow" />
        <button class="menu-btn add" aria-label="Add a link" onClick={() => setAdding(true)}>＋</button>
      </div>

      <h3 class="h3 lh">Jacquard apps</h3>
      {apps.map((l) => <LinkCard key={l.name} l={l} toast={toast} />)}

      <h3 class="h3 lh">Your lists</h3>
      {LISTS.map((l) => <LinkCard key={l.name} l={l} toast={toast} />)}

      <h3 class="h3 lh">Behind the apps</h3>
      <LinkCard l={FIREBASE} toast={toast} />

      <h3 class="h3 lh">Your own links</h3>
      {pd.links.map((l) => (
        <LinkCard
          key={l.id}
          l={l}
          toast={toast}
          onRemove={!ctx.can('pnl', 'delete') ? null : () =>
            pnl
              .removeLink(l, name)
              .then(() => toast('Removed.'))
              .catch((e) => toast(errorText(e)))
          }
        />
      ))}
      {!pd.links.length && <p class="small muted" style="margin:0 4px 10px">Add any other link, like the Zari Watch page on the factory PC.</p>}
      {ctx.can('pnl', 'add') && <button class="btn alt" onClick={() => setAdding(true)}>＋ Add a link</button>}

      {adding && <AddLink ctx={ctx} onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddLink({ ctx, onClose }) {
  const { toast, name } = ctx;
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!label.trim()) return toast('Write a name for the link.');
    if (!url.trim() || /\s/.test(url.trim())) return toast('Type the address, like 192.168.1.5:8080.');
    setBusy(true);
    try {
      await pnl.addLink({ name: label.trim(), url: url.trim() }, name);
      toast('Link added.');
      onClose();
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }
  return (
    <Sheet title="Add a link" onClose={onClose}>
      <label class="f">Name
        <input value={label} placeholder="Zari Watch" maxLength={40} onInput={(e) => setLabel(e.target.value)} />
      </label>
      <label class="f">Address
        <input value={url} placeholder="192.168.1.5:8080" autocapitalize="off" autocorrect="off" spellcheck={false} inputMode="url" onInput={(e) => setUrl(e.target.value)} />
        <small>A page on the factory PC opens only on the factory WiFi.</small>
      </label>
      <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Add'}</button>
    </Sheet>
  );
}
