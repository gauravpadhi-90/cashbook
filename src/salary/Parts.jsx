// Part required (owner's ask, 23 Dec 2026): a worker whose loom still runs but needs a part he can
// change himself asks for it: the loom, a photo of the part, a voice note if he wants. It goes to the
// supervisors, who mark it Ordered (if they want) or straight away Received. It stays on the job
// cards of that loom's workers and the supervisors until 3 days after it was received.
import { useState } from 'preact/hooks';
import { files } from '../store/index.js';
import { Sheet } from '../app/ui.jsx';
import { PhotoPick, VoiceRec, MediaBtns } from './JobHome.jsx';
import { blobToBase64 } from '../lib/files.js';

const STATE = { asked: ['warn', '🕒', 'jpAsked'], ordered: ['', '📦', 'jpOrdered'], received: ['good', '✅', 'jpReceived'] };

const clock = (at) => {
  const d = new Date(Number(at) + 330 * 60000);
  const day = d.toISOString().slice(5, 10).split('-').reverse().join('/');
  let h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  const pm = h >= 12;
  h = h % 12 || 12;
  return day + ' ' + h + ':' + m + (pm ? ' pm' : ' am');
};

export function PartSheet({ t, drive, card, machines, startLoom, onSent, onClose }) {
  const [mid, setMid] = useState(startLoom || (machines.length === 1 ? machines[0].id : ''));
  const [photo, setPhoto] = useState(null);
  const [voice, setVoice] = useState(null);
  const [note, setNote] = useState('');
  const [state, setState] = useState('');
  // A loom from Shift end may not be in his list: show it too.
  const machine = machines.find((m) => m.id === mid);
  const ready = machine && (photo || voice || note.trim());
  async function send() {
    setState('sending');
    try {
      const body = { action: 'partAsk', card, machineId: mid, note: note.trim().slice(0, 200) };
      if (photo) body.photo = await blobToBase64(photo.blob);
      if (voice) {
        body.audio = await blobToBase64(voice.blob);
        body.audioMime = voice.mime;
      }
      await files.jobcard(drive, body);
      setState('sent');
      if (onSent) onSent();
    } catch (e) {
      setState(e && e.code === 'unknown-action' ? t('jcNeedScript') : t('notSent') + (e && e.code ? ' (' + e.code + ')' : ''));
    }
  }
  return (
    <Sheet title={'🔩 ' + t('jpPart')} onClose={onClose}>
      {state === 'sent' ? (
        <>
          <p class="bigdone">✅ {machine.name}</p>
          <p>{t('jpSent')}</p>
          <button class="btn" onClick={onClose}>{t('done')}</button>
        </>
      ) : (
        <>
          <p class="small muted">{t('jpHelp')}</p>
          <p class="stepq">1️⃣ {t('pickLoom')}</p>
          <div class="machinegrid">
            {machines.map((m) => (
              <button key={m.id} class={mid === m.id ? 'on' : ''} onClick={() => setMid(m.id)}>{m.name}</button>
            ))}
          </div>
          <p class="stepq">2️⃣ {t('jpWhat')}</p>
          <div class="stack">
            <PhotoPick t={t} photo={photo} onPhoto={setPhoto} />
            <VoiceRec t={t} voice={voice} onVoice={setVoice} />
            <input class="input" placeholder={t('jcNote')} value={note} maxLength={200} onInput={(e) => setNote(e.target.value)} />
          </div>
          {state && state !== 'sending' && <p class="small out">{state}</p>}
          <button class="btn sendbtn" disabled={!ready || state === 'sending'} onClick={send}>
            {state === 'sending' ? t('sending') : '📤 ' + t('send') + (machine ? ': ' + machine.name : '')}
          </button>
        </>
      )}
    </Sheet>
  );
}

// The parts asked for on his looms (all looms for a supervisor), newest first.
export function PartsList({ t, drive, card, parts, supervisor, onChanged }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  if (!parts || !parts.length) return null;
  async function mark(p, state) {
    setBusy(p.id + state);
    setErr('');
    try {
      await files.jobcard(drive, { action: 'partMark', card, id: p.id, state });
      if (onChanged) onChanged();
    } catch (e) {
      setErr(t('notSent') + (e && e.code ? ' (' + e.code + ')' : ''));
    }
    setBusy('');
  }
  const open = parts.filter((p) => p.state !== 'received').length;
  return (
    <section class="jcsec" id="parts">
      <h3>🔩 {t('jpParts')} {open ? <span class="pill warn">{open}</span> : null}</h3>
      {parts.map((p) => {
        const st = STATE[p.state] || STATE.asked;
        return (
          <div class="jcfault" key={p.id}>
            <div class="jcrow">
              <span class="grow"><b>{p.machineName}</b> · {p.worker}</span>
              <span class="small muted">{clock(p.at)}</span>
              <span class={'pill ' + st[0]}>{st[1] + ' ' + t(st[2])}</span>
            </div>
            {p.note && <p class="small">{p.note}</p>}
            <MediaBtns t={t} drive={drive} card={card} of="part" item={p} />
            {(p.history || []).length > 1 && (
              <p class="small muted">{p.history.slice(1).map((h) => t(STATE[h.what] ? STATE[h.what][2] : 'jpAsked') + ': ' + h.by + ', ' + clock(h.at)).join(' · ')}</p>
            )}
            {supervisor && p.state !== 'received' && (
              <div class="two">
                {p.state === 'asked' && (
                  <button class="btn" disabled={!!busy} onClick={() => mark(p, 'ordered')}>📦 {t('jpMarkOrdered')}</button>
                )}
                <button class="btn good" disabled={!!busy} onClick={() => mark(p, 'received')}>✅ {t('jpMarkReceived')}</button>
              </div>
            )}
          </div>
        );
      })}
      {err && <p class="small out">{err}</p>}
    </section>
  );
}
