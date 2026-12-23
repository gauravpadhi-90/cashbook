// A voice note player (owner's yes, 23 Dec 2026): a big play button and a bar across the whole
// width that moves as it plays, with the time played and the time left under it; drag the bar to
// jump. The phone's own player left the bar very short. Phones record WebM without a length, and
// some Android phones then show 0:00 and will not play it: asking for a far-off time makes the
// player work the length out first.
import { useEffect, useRef, useState } from 'preact/hooks';

const clock = (s) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return m + ':' + String(r).padStart(2, '0');
};

export function Voice({ t, src, autoplay }) {
  const [bad, setBad] = useState(false);
  const [len, setLen] = useState(0);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const a = ref.current;
    if (!a) return undefined;
    setBad(false);
    setAt(0);
    setLen(0);
    let fixing = false;
    const known = () => isFinite(a.duration) && a.duration > 0;
    const meta = () => {
      if (!known()) {
        fixing = true;
        a.currentTime = 1e7;
      } else {
        setLen(a.duration);
        if (autoplay) a.play().catch(() => {});
      }
    };
    const time = () => {
      if (fixing) {
        fixing = false;
        if (known()) setLen(a.duration);
        a.currentTime = 0;
        if (autoplay) a.play().catch(() => {});
        return;
      }
      if (known()) setLen(a.duration);
      setAt(a.currentTime);
    };
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    const end = () => {
      setPlaying(false);
      setAt(0);
      a.currentTime = 0;
    };
    const fail = () => setBad(true);
    a.addEventListener('loadedmetadata', meta);
    a.addEventListener('durationchange', time);
    a.addEventListener('timeupdate', time);
    a.addEventListener('play', on);
    a.addEventListener('pause', off);
    a.addEventListener('ended', end);
    a.addEventListener('error', fail);
    return () => {
      a.pause();
      a.removeEventListener('loadedmetadata', meta);
      a.removeEventListener('durationchange', time);
      a.removeEventListener('timeupdate', time);
      a.removeEventListener('play', on);
      a.removeEventListener('pause', off);
      a.removeEventListener('ended', end);
      a.removeEventListener('error', fail);
    };
  }, [src]);
  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setBad(true));
    else a.pause();
  };
  const seek = (e) => {
    const a = ref.current;
    const v = Number(e.currentTarget.value);
    if (a && len) {
      a.currentTime = v;
      setAt(v);
    }
  };
  const pct = len ? Math.min(100, (at / len) * 100) : 0;
  return (
    <>
      <div class="vplayer">
        <audio ref={ref} preload="auto" src={src} />
        <button type="button" class="vplay" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>{playing ? '⏸' : '▶'}</button>
        <div class="vbar">
          <input type="range" min="0" max={len || 1} step="0.1" value={at} onInput={seek} disabled={!len} style={'--p:' + pct + '%'} aria-label="Voice note" />
          <div class="vtimes">
            <span>{clock(at)}</span>
            <span>-{clock(len - at)}</span>
          </div>
        </div>
      </div>
      {bad && <p class="small out">⚠️ {t('jcVoiceNoPlay')}</p>}
    </>
  );
}
