// The photos, videos and voice notes the owner put on a My Tasks task (script version 42): one
// button each, in the worker's language; tapped, it comes through the script and shows in place.
import { useEffect, useState } from 'preact/hooks';
import { base64ToBlob } from '../lib/files.js';
import { PhotoViewer } from '../app/ui.jsx';
import { Voice } from './Voice.jsx';

const ICON = { photo: '📷', video: '🎬', voice: '▶️' };
const WORD = { photo: 'jtPhoto', video: 'jtVideo', voice: 'jtListen' };

// kinds: ['photo', 'video', 'voice', …] in the task's order; load(n, kind) answers { mime, data }.
// VoiceEl: the job card's voice player (it fixes Android's 0:00 length); a plain player otherwise.
export function TaskMedia({ t, kinds, load, VoiceEl }) {
  const [got, setGot] = useState({});
  const [big, setBig] = useState('');
  // Voice notes start coming in the background when the task shows (owner's yes, 23 Dec 2026).
  const sig = (kinds || []).join(',');
  useEffect(() => {
    (kinds || []).forEach((k, n) => {
      if (k === 'voice') load(n, k, true);
    });
  }, [sig]);
  if (!kinds || !kinds.length) return null;
  async function show(n) {
    const kind = kinds[n];
    setGot((g) => ({ ...g, [n]: 'loading' }));
    try {
      const r = await load(n, kind);
      // Drive may call a voice note video/…: a voice note is audio.
      const mime = kind === 'voice' ? String(r.mime || 'audio/mp4').replace(/^video\//, 'audio/') : r.mime || (kind === 'video' ? 'video/mp4' : 'image/jpeg');
      setGot((g) => ({ ...g, [n]: URL.createObjectURL(base64ToBlob(r.data, mime)) }));
    } catch (e) {
      setGot((g) => ({ ...g, [n]: 'error' }));
    }
  }
  const total = {};
  kinds.forEach((k) => (total[k] = (total[k] || 0) + 1));
  const seen = {};
  return (
    <div class="taskmedia" style="display:flex;flex-direction:column;gap:8px;margin:8px 0">
      {kinds.map((k, n) => {
        seen[k] = (seen[k] || 0) + 1;
        const s = got[n];
        if (s && s !== 'loading' && s !== 'error') {
          if (k === 'photo') return <img key={n} src={s} alt="" style="max-width:100%;max-height:60vh;border-radius:8px;object-fit:contain" onClick={() => setBig(s)} />;
          if (k === 'video') return <video key={n} src={s} controls playsInline autoPlay style="width:100%;max-height:60vh;border-radius:8px;background:#000" />;
          return VoiceEl ? <VoiceEl key={n} t={t} src={s} autoplay /> : <Voice key={n} t={t} src={s} autoplay />;
        }
        const num = total[k] > 1 ? ' ' + seen[k] : '';
        return (
          <button key={n} class="btn alt" disabled={s === 'loading'} onClick={() => show(n)}>
            {s === 'loading' ? '…' : (s === 'error' ? '⚠️ ' : ICON[k] + ' ') + t(WORD[k]) + num}
          </button>
        );
      })}
      {big && <PhotoViewer src={big} onClose={() => setBig('')} />}
    </div>
  );
}
