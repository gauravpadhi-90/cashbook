import { MachineBoard } from './MachineBoard.jsx';
import { MyShifts } from './ShiftReport.jsx';
import { PartSheet, PartsList } from './Parts.jsx';
import { setPart } from '../lib/readyState.js';
import { SupReports } from './SupReports.jsx';
import { previewOn } from '../lib/previewGate.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { backend, files } from '../store/index.js';
import { Sheet, PhotoViewer } from '../app/ui.jsx';
import { boardId, faultsId, tasksId, shiftsId } from '../lib/salary.js';
import { storedLang } from '../lib/i18n.js';
import { shrinkPhoto } from '../lib/photo.js';
import { blobToBase64, base64ToBlob } from '../lib/files.js';
import { todayIST } from '../lib/dates.js';
import { shareOrDownload } from '../lib/share.js';
import { readDesign, writeEp, writeBmp, loomName, jacquardOf, FEEDER_COLOURS, LoomFileError } from '../lib/loomfile.js';
import { pendriveName, feedersList } from '../lib/designs.js';
import { TaskMedia } from './TaskMedia.jsx';

// The job card's home page: the looms and beam reports of this worker, his repairs and saree
// faults, and the shift check. Everything that rings goes through the Google script, which checks
// the card; the page watches the public repairs board for what is open.

const S = (...r) => ['salary', 'jacquard', ...r];
const BEAMS_KEY = 'jobcard-beams';
const FCM_KEY = 'jobcard-fcm';
const MAX_SECONDS = 60;
export const APP_LINK = 'https://github.com/gauravpadhi-90/cashbook/releases/latest/download/tashi-jobcard.apk';

const store = {
  get(k) {
    try {
      return localStorage.getItem(k) || '';
    } catch (e) {
      return '';
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {
      /* not remembered */
    }
  },
};

// The ringing Android app shows this page and adds window.TashiApp.
export const inApp = typeof window !== 'undefined' && !!window.TashiApp;

function clock(at) {
  if (!at) return '';
  const d = new Date(at);
  const opts = { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' };
  const day = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const time = d.toLocaleTimeString('en-IN', opts);
  if (day === todayIST()) return time;
  return d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }) + ' ' + time;
}

function useWatch(path) {
  const key = path ? path.join('/') : '';
  const [st, setSt] = useState({ ready: false, data: null });
  useEffect(() => {
    setSt({ ready: false, data: null });
    return path ? backend.watchDoc(path, setSt) : undefined;
  }, [key]);
  return st;
}

export function useBoard() {
  const [id, setId] = useState('');
  useEffect(() => {
    boardId().then(setId);
  }, []);
  const b = useWatch(id ? S('cards', id) : null);
  const d = b.data || {};
  // old: written by an old copy of the Google script (no version on it), which leaves things out.
  return { ready: b.ready, open: d.open || [], faults: d.faults || [], checks: d.checks || {}, types: d.types || [], biram: d.biram || {}, handover: d.handover || {}, old: !!(d.board && !d.ver), at: d.at || 0 };
}

// His own Shift ends (My Shift end), kept by the Google script (version 43).
function MyShiftSheet({ t, card, c, name, onClose }) {
  const [id, setId] = useState('');
  useEffect(() => {
    if (card) shiftsId(card).then(setId);
  }, [card]);
  const f = useWatch(id ? S('cards', id) : null);
  return (
    <Sheet title={'🌙 ' + t('srMy')} onClose={onClose}>
      {!f.ready ? <p class="muted small">…</p> : <MyShifts t={t} sends={(f.data && f.data.sends) || []} cardDays={(c && c.days) || {}} today={todayIST()} name={name} />}
    </Sheet>
  );
}

// This card's own saree faults (sent to him, or sent by him as supervisor).
function useMyFaults(card) {
  const [id, setId] = useState('');
  useEffect(() => {
    if (card) faultsId(card).then(setId);
  }, [card]);
  const f = useWatch(id ? S('cards', id) : null);
  const d = f.data || {};
  return { mine: d.mine || [], sent: d.sent || [] };
}

// The tasks the master gave this worker in My Tasks, already put into Hindi and Odia.
function useMyTasks(card) {
  const [id, setId] = useState('');
  useEffect(() => {
    if (card) tasksId(card).then(setId);
  }, [card]);
  const f = useWatch(id ? S('cards', id) : null);
  return (f.data && f.data.tasks) || [];
}

const dueText = (ymd) => {
  if (!ymd) return '';
  const d = new Date(ymd + 'T00:00:00Z');
  return d.toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' });
};

// Each task in the worker's language (the English under it, small), its voice note, and Done (a
// photo with it if he likes). Done closes it in the master's My Tasks too.
function StaffTasks({ t, drive, card }) {
  const tasks = useMyTasks(card);
  const lang = storedLang();
  const [doing, setDoing] = useState('');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [voice, setVoice] = useState({});
  const openL = tasks.filter((x) => x.state === 'open');
  const doneL = tasks.filter((x) => x.state === 'done' && x.doneAt > Date.now() - 12 * 3600000);
  if (!openL.length && !doneL.length) return null;
  const textOf = (x) => (lang !== 'en' && x[lang]) || x.en;
  async function listen(x) {
    setBusy('v' + x.id);
    setErr('');
    try {
      const r = await files.jobcard(drive, { action: 'staffTaskVoice', card, id: x.id }, 0, false, x.state === 'open');
      setVoice((v) => ({ ...v, [x.id]: URL.createObjectURL(base64ToBlob(r.data, r.mime)) }));
    } catch (e) {
      setErr(errText(t, e));
    }
    setBusy('');
  }
  async function send(x) {
    setBusy(x.id);
    setErr('');
    try {
      const body = { action: 'staffTaskDone', card, id: x.id };
      if (photo) body.photo = await blobToBase64(photo.blob);
      await files.jobcard(drive, body);
      setDoing('');
      setPhoto(null);
    } catch (e) {
      setErr(errText(t, e));
    }
    setBusy('');
  }
  return (
    <section class="jcsec" id="tasks">
      <h3>📋 {t('jtTitle')} {openL.length ? <span class="pill warn">{openL.length}</span> : null}</h3>
      {openL.map((x) => (
        <div class="alertbox" key={x.id}>
          <p style="white-space:pre-line;font-size:1.1em"><b>{textOf(x)}</b></p>
          {lang !== 'en' && textOf(x) !== x.en && <p class="small muted" style="white-space:pre-line">{t('jtEnglish')}: {x.en}</p>}
          {x.due && <p class="small">📅 {t('jtDue', { d: dueText(x.due) })}</p>}
          {x.media && x.media.length ? (
            <TaskMedia t={t} kinds={x.media} VoiceEl={Voice} load={(n, kind, quiet) => files.jobcard(drive, { action: 'staffTaskMedia', card, id: x.id, n, what: kind === 'voice' ? 'voice' : '' }, 0, quiet, x.state === 'open')} />
          ) : x.voice && (voice[x.id] ? <Voice t={t} src={voice[x.id]} autoplay /> : (
            <button class="btn alt" disabled={busy === 'v' + x.id} onClick={() => listen(x)}>▶️ {t('jtListen')}</button>
          ))}
          {doing === x.id ? (
            <>
              <p class="small">{t('jtPhotoQ')}</p>
              <PhotoPick t={t} photo={photo} onPhoto={setPhoto} />
              <div class="two">
                <button class="btn big" disabled={busy === x.id} onClick={() => send(x)}>✅ {t('jtSend')}</button>
                <button class="btn alt" disabled={busy === x.id} onClick={() => { setDoing(''); setPhoto(null); }}>{t('jtBack')}</button>
              </div>
            </>
          ) : (
            <button class="btn big" onClick={() => { setDoing(x.id); setPhoto(null); }}>✅ {t('jtDone')}</button>
          )}
        </div>
      ))}
      {doneL.map((x) => (
        <div class="jcrow" key={x.id}>
          <span class="grow">{textOf(x).split('\n')[0]}</span>
          <span class="pill good">✅ {t('jtFinished')}</span>
        </div>
      ))}
      {err && <p class="small out">{err}</p>}
    </section>
  );
}

// Who this card is to the repairs: his name and id, the repair kinds he does, supervisor or not.
// The last answer is kept on the phone, so the job card shows its whole screen at once when opened
// and quietly brings it up to date from the script (owner's yes, 23 Dec 2026).
const ME_KEY = 'jc-me:';
function savedMe(card) {
  try {
    const x = JSON.parse(localStorage.getItem(ME_KEY + card) || 'null');
    return x && typeof x === 'object' && !x.error ? x : null;
  } catch (e) {
    return null;
  }
}
function saveMe(card, r) {
  try {
    if (r && !r.error) localStorage.setItem(ME_KEY + card, JSON.stringify(r));
  } catch (e) {
    // a full phone only means the next open waits for the script again
  }
}

export function useMe(drive, card) {
  const [me, setMe] = useState(() => {
    const old = card ? savedMe(card) : null;
    return old ? { ready: true, ...old } : { ready: false };
  });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!drive || !card) return undefined;
    let live = true;
    const old = savedMe(card);
    if (old) setMe({ ready: true, ...old });
    setPart('script', false); // the Ready light waits for the script's fresh answer
    files
      .jobcard(drive, { action: 'me', card })
      .then((r) => {
        saveMe(card, r);
        if (live) setMe({ ready: true, ...r });
        setPart('script', true);
      })
      .catch((e) => {
        setPart('script', false);
        if (live && !old) setMe({ ready: true, error: e.code || 'error' });
      });
    return () => {
      live = false;
    };
  }, [drive, card, tries]);
  return { ...me, retry: () => setTries(tries + 1) };
}

// In the Android app: tell the script which phone rings for this card.
export function useRingPhone(drive, card, me) {
  useEffect(() => {
    if (!inApp || !drive || !card || !me.worker || previewOn()) return undefined;
    const send = (tok) => {
      // The phone's language goes too, so a task from the office rings in it.
      const lang = storedLang();
      const key = FCM_KEY + ':' + card + ':' + lang;
      if (!tok || store.get(key) === tok) return;
      files
        .jobcard(drive, { action: 'phoneOn', card, fcm: tok, lang })
        .then(() => store.set(key, tok))
        .catch(() => {});
    };
    try {
      send(window.TashiApp.token());
    } catch (e) {
      /* the app has no token yet */
    }
    const on = (e) => send(e.detail);
    window.addEventListener('tashitoken', on);
    return () => window.removeEventListener('tashitoken', on);
  }, [drive, card, me.worker && me.worker.id, storedLang()]);
}

export function rememberBeam(id) {
  const list = store.get(BEAMS_KEY).split(',').filter(Boolean).filter((x) => x !== id);
  list.unshift(id);
  store.set(BEAMS_KEY, list.slice(0, 6).join(','));
}

// ---- Photo and voice ----

export function PhotoPick({ t, photo, onPhoto }) {
  async function pick(file) {
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      onPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      onPhoto(null);
    }
  }
  return (
    <>
      {photo && <img class="cartphoto" src={photo.url} alt="" />}
      <div class="mediarow">
        <label class={'btn' + (photo ? ' alt' : '')}>
          📷 {photo ? t('retake') : t('jcPhoto')}
          <input type="file" accept="image/*" capture="environment" style="display:none" onChange={(e) => { pick(e.target.files && e.target.files[0]); e.target.value = ''; }} />
        </label>
        {photo ? (
          <button class="btn bad" onClick={() => onPhoto(null)}>🗑️ {t('jcDeletePhoto')}</button>
        ) : (
          <label class="btn alt">
            🖼️ {t('jcGallery')}
            <input type="file" accept="image/*" style="display:none" onChange={(e) => { pick(e.target.files && e.target.files[0]); e.target.value = ''; }} />
          </label>
        )}
      </div>
    </>
  );
}

// A short breakdown video (23 Dec 2026): the phone's camera records it (the Job card app limits it
// to 20 seconds); sent as it is, up to 12 MB.
export const VIDEO_MAX = 12 * 1024 * 1024;
export function VideoPick({ t, video, onVideo }) {
  const [err, setErr] = useState('');
  function pick(file) {
    setErr('');
    if (!file) return;
    if (file.size > VIDEO_MAX) {
      setErr(t('jcVideoBig'));
      return;
    }
    onVideo({ blob: file, mime: /^video\//.test(file.type) ? file.type : 'video/mp4', url: URL.createObjectURL(file) });
  }
  return (
    <>
      {video && <video class="cartphoto" src={video.url} controls playsInline />}
      <div class="mediarow">
        <label class={'btn' + (video ? ' alt' : '')}>
          🎥 {t('jcVideo')}
          <input type="file" accept="video/*" capture="environment" style="display:none" onChange={(e) => { pick(e.target.files && e.target.files[0]); e.target.value = ''; }} />
        </label>
        {video && <button class="btn bad" onClick={() => onVideo(null)}>🗑️ {t('jcDeleteVideo')}</button>}
      </div>
      {err && <p class="small out">⚠️ {err}</p>}
    </>
  );
}

// The voice note player (its own file since 23 Dec 2026).
export { Voice } from './Voice.jsx';
import { Voice } from './Voice.jsx';

export function VoiceRec({ t, voice, onVoice }) {
  const [rec, setRec] = useState(null); // { mr, stream, start }
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState('');
  const timer = useRef(null);
  const live = useRef(null);
  // Leaving the page stops the microphone.
  useEffect(
    () => () => {
      clearInterval(timer.current);
      const mr = live.current;
      if (mr && mr.state !== 'inactive') {
        mr.onstop = null;
        try {
          mr.stop();
          mr.stream.getTracks().forEach((x) => x.stop());
        } catch (e) {
          /* already stopped */
        }
      }
    },
    [],
  );
  async function start() {
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      const parts = [];
      mr.ondataavailable = (e) => e.data && e.data.size && parts.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((x) => x.stop());
        const type = (mr.mimeType || mime || 'audio/webm').split(';')[0];
        const blob = new Blob(parts, { type });
        if (blob.size) onVoice({ blob, url: URL.createObjectURL(blob), mime: type });
        setRec(null);
      };
      live.current = mr;
      mr.start();
      const begun = Date.now();
      setSecs(0);
      timer.current = setInterval(() => {
        const s = Math.round((Date.now() - begun) / 1000);
        setSecs(s);
        if (s >= MAX_SECONDS) {
          clearInterval(timer.current);
          if (mr.state !== 'inactive') mr.stop();
        }
      }, 500);
      setRec({ mr, stream });
    } catch (e) {
      setErr('🎤 ✖');
    }
  }
  function stop() {
    clearInterval(timer.current);
    if (rec && rec.mr.state !== 'inactive') rec.mr.stop();
  }
  if (rec) {
    return (
      <button class="btn rec" onClick={stop}>
        ⏹ {t('jcStopRec')} · {t('jcRecording', { s: secs })}
      </button>
    );
  }
  return (
    <>
      {voice && <Voice t={t} src={voice.url} />}
      <div class="mediarow">
        <button class={'btn' + (voice ? ' alt' : '')} onClick={start}>🎤 {voice ? t('jcVoiceAgain') : t('jcVoice')}</button>
        {voice && <button class="btn bad" onClick={() => onVoice(null)}>🗑️ {t('jcDeleteVoice')}</button>}
      </div>
      {err && <p class="small out">{err}</p>}
    </>
  );
}

// The photo or voice of a breakdown or a fault, fetched through the script when tapped.
// office: the Office screen's record address (master PIN), in place of a card.
export function MediaBtns({ t, drive, card, office, of, item, photoWhat = 'photo' }) {
  const [shown, setShown] = useState({}); // what -> url | 'loading' | 'error'
  const [why, setWhy] = useState('');
  // The voice note starts coming in the background as soon as the breakdown shows (owner's yes,
  // 23 Dec 2026), so it is usually ready by the time he taps play.
  // Still open (not solved): its photo and voice stay on the phone until it is closed.
  const hold = !['closed', 'done', 'confirmed', 'yes', 'no', 'received'].includes(String(item.state || ''));
  useEffect(() => {
    if (item.audio && drive && (card || office)) files.jobcard(drive, office ? { action: 'media', office, of, id: item.id, what: 'audio' } : { action: 'media', card, of, id: item.id, what: 'audio' }, 0, true, hold);
  }, [item.id, !!item.audio, drive, card, office]);
  async function open(what) {
    setShown((s) => ({ ...s, [what]: 'loading' }));
    setWhy('');
    try {
      const r = await files.jobcard(drive, office ? { action: 'media', office, of, id: item.id, what } : { action: 'media', card, of, id: item.id, what }, item.sizes && item.sizes[what], false, hold);
      // Drive may call a voice note video/webm or give no type: a voice note is audio.
      let mime = String(r.mime || '');
      if (what === 'video' && !/^video\//.test(mime)) mime = 'video/mp4';
      if (what === 'audio' && !/^audio\//.test(mime)) mime = /mp4|m4a|aac/.test(mime) ? 'audio/mp4' : /ogg/.test(mime) ? 'audio/ogg' : 'audio/webm';
      const url = URL.createObjectURL(base64ToBlob(r.data, mime));
      setShown((s) => ({ ...s, [what]: url }));
    } catch (e) {
      setShown((s) => ({ ...s, [what]: 'error' }));
      setWhy(e && e.code === 'not-allowed' ? t('jcMediaNotAllowed') : e && e.code === 'preview' ? t('jcPreviewOnly') : t('jcMediaFailed') + (e && e.code ? ' (' + e.code + ')' : ''));
    }
  }
  if (!item.photo && !item.audio && !item.video) return null;
  const btn = (what, label) => {
    const v = shown[what];
    if (v && v !== 'loading' && v !== 'error') return null;
    return (
      <button class="chipbtn" disabled={v === 'loading'} onClick={() => open(what)}>
        {v === 'loading' ? '…' : v === 'error' ? '⚠️ ' + label : label}
      </button>
    );
  };
  return (
    <div class="media">
      <div class="chips">
        {item.photo && btn(photoWhat, '📷')}
        {item.audio && btn('audio', '▶ ' + t('jcPlay'))}
        {item.video && btn('video', '🎥 ' + t('jcWatch'))}
      </div>
      {shown.video && !['loading', 'error'].includes(shown.video) && <video class="cartphoto" src={shown.video} controls playsInline autoplay />}
      {shown[photoWhat] && !['loading', 'error'].includes(shown[photoWhat]) && <img class="cartphoto" src={shown[photoWhat]} alt="" />}
      {shown.audio && !['loading', 'error'].includes(shown.audio) && <Voice t={t} src={shown.audio} autoplay />}
      {why && <p class="small out">⚠️ {why}</p>}
    </div>
  );
}

async function mediaFields(photo, voice, video) {
  const out = {};
  if (video) {
    out.video = await blobToBase64(video.blob);
    out.videoMime = video.mime;
  }
  if (photo) out.photo = await blobToBase64(photo.blob);
  if (voice) {
    out.audio = await blobToBase64(voice.blob);
    out.audioMime = voice.mime;
  }
  return out;
}

const errText = (t, e) => (e && e.code === 'preview' ? t('jcPreviewOnly') : e && e.code === 'unknown-action' ? t('jcNeedScript') : e && e.code === 'offline' ? t('notSent') : t('notSent') + (e && e.code ? ' (' + e.code + ')' : ''));

// ---- Machine problem ----

export function ProblemSheet({ t, drive, card, me, machines, startLoom, onClose }) {
  const [mid, setMid] = useState(startLoom || '');
  const [type, setType] = useState(me.types && me.types.length === 1 ? me.types[0].id : '');
  const [urgent, setUrgent] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [voice, setVoice] = useState(null);
  const [video, setVideo] = useState(null);
  const [note, setNote] = useState('');
  const [state, setState] = useState('');
  const machine = machines.find((m) => m.id === mid);
  const ready = machine && type && urgent !== null;
  async function send() {
    setState('sending');
    try {
      const body = { action: 'bdReport', card, machineId: mid, type, urgent, note: note.trim().slice(0, 200), ...(await mediaFields(photo, voice, video)) };
      await files.jobcard(drive, body);
      setState('sent');
    } catch (e) {
      setState(errText(t, e));
    }
  }
  return (
    <Sheet title={'🔧 ' + t('jcMachineProblem')} onClose={onClose}>
      {state === 'sent' ? (
        <>
          <p class="bigdone">✅ {machine.name}</p>
          <p>{t('jcReported')}</p>
          <button class="btn" onClick={onClose}>{t('done')}</button>
        </>
      ) : !(me.types || []).length ? (
        <p>{t('jcNoRepairKinds')}</p>
      ) : (
        <>
          <p class="stepq">1️⃣ {t('pickLoom')}</p>
          <div class="machinegrid">
            {machines.map((m) => (
              <button key={m.id} class={mid === m.id ? 'on' : ''} onClick={() => setMid(m.id)}>{m.name}</button>
            ))}
          </div>
          <p class="stepq">2️⃣ {t('jcWhatKind')}</p>
          <div class="kindgrid">
            {me.types.map((k) => (
              <button key={k.id} class={type === k.id ? 'on' : ''} onClick={() => setType(k.id)}>{k.name}</button>
            ))}
          </div>
          <p class="stepq">3️⃣ {t('jcHowBad')}</p>
          <div class="urgentgrid">
            <button class={'bad' + (urgent === true ? ' on' : '')} onClick={() => setUrgent(true)}>
              <b>🚨 {t('jcUrgent')}</b>
              <small>{t('jcUrgentNote')}</small>
            </button>
            <button class={urgent === false ? 'on' : ''} onClick={() => setUrgent(false)}>
              <b>🕒 {t('jcCanWait')}</b>
              <small>{t('jcCanWaitNote')}</small>
            </button>
          </div>
          <p class="stepq">4️⃣ 📷 🎤 🎥</p>
          <div class="stack">
            <PhotoPick t={t} photo={photo} onPhoto={setPhoto} />
            <VoiceRec t={t} voice={voice} onVoice={setVoice} />
            <VideoPick t={t} video={video} onVideo={setVideo} />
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

// ---- Shift check ----

// Each loom: OK or Not OK (his words, Dec 21); Beam beran and Machine problem only on a loom that has one open.
const SHIFT_ST = { running: ['ok', '✅', 'jcStWorking'], stopped: ['no', '⛔', 'jcStNotWorking'], beran: ['no', '🧵', 'beamFinished'], problem: ['no', '🔧', 'jcMachineProblem'] };

// openParts: looms with a Part required still not received; onPart(loom): ask for a spare part.
export function ShiftSheet({ t, drive, card, looms, done, onClose, onProblem, onPart, openBd = {}, biram = {}, openParts = {} }) {
  // Only Shift end: it is also the next worker's shift start.
  const shift = 'end';
  const [marks, setMarks] = useState({});
  // A loom marked Not OK or Machine problem, or with a problem still open: why it is still not
  // solved today, one tap (the owner's ask, 22 Dec 2026), and a voice note if he wants.
  const [why, setWhy] = useState({});
  const [voices, setVoices] = useState({});
  const [state, setState] = useState('');
  const needWhy = (m) => !!marks[m.id] && (marks[m.id] === 'stopped' || marks[m.id] === 'problem' || !!openBd[m.id]);
  const all = looms.every((m) => marks[m.id] && (!needWhy(m) || why[m.id]));
  // Not working with no breakdown open yet, or a new problem: he can report it now.
  const problems = looms.filter((m) => (marks[m.id] === 'stopped' && !openBd[m.id]) || (needWhy(m) && why[m.id] === 'new'));
  async function save() {
    setState('sending');
    try {
      const w = {};
      for (const m of looms) if (needWhy(m) && why[m.id]) w[m.id] = { kind: why[m.id], ...(await mediaFields(null, voices[m.id])) };
      await files.jobcard(drive, { action: 'shiftCheck', card, shift, items: marks, why: w });
      setState('sent');
    } catch (e) {
      setState(errText(t, e));
    }
  }
  return (
    <Sheet title={'✅ ' + t('jcShiftCheck')} onClose={onClose}>
      {state === 'sent' ? (
        <>
          <p class="bigdone">✅ {t('jcCheckSaved')}</p>
          {problems.map((m) => (
            <button key={m.id} class="btn bad" style="margin-bottom:8px" onClick={() => onProblem(m.id)}>🔧 {m.name}: {t('jcProblemNow')}</button>
          ))}
          {onPart && looms.filter((m) => needWhy(m) && why[m.id] === 'spare').map((m) => (
            <button key={'p' + m.id} class="btn warn" style="margin-bottom:8px" onClick={() => onPart(m.id)}>🔩 {m.name}: {t('jpPart')}</button>
          ))}
          <button class="btn alt" onClick={onClose}>{t('done')}</button>
        </>
      ) : !looms.length ? (
        <p>{t('jcNoMyLooms')}</p>
      ) : (
        <>
          <h3>🌙 {t('jcShiftEnd')}</h3>
          <p class="small muted">{t('jcEndIsStart')}</p>
          <p class="stepq">{t('jcCheckLooms')}</p>
          {looms.map((m) => (
            <div key={m.id}>
              <div class="checkrow">
                <b class="grow">{m.name}</b>
                {['running', 'stopped'].concat(biram[m.id] ? ['beran'] : [], openBd[m.id] ? ['problem'] : []).map((k) => (
                  <button key={k} class={SHIFT_ST[k][0] + (marks[m.id] === k ? ' on' : '')} onClick={() => setMarks({ ...marks, [m.id]: k })}>
                    {SHIFT_ST[k][1]} {t(SHIFT_ST[k][2])}
                  </button>
                ))}
              </div>
              {needWhy(m) && (
                <div class="whybox">
                  {openBd[m.id] && openBd[m.id].typeName && <div class="small muted">{t('jcOpenSince', { t: clock(openBd[m.id].at), what: openBd[m.id].typeName })}</div>}
                  <p class="stepq">❓ {t('jcWhyToday')}</p>
                  <div class="kindgrid">
                    {/* Same problem and Master didn't come only on a loom with an open ticket; Part not here only
                        when a part was asked for on it, else Spare part required (owner, 23 Dec 2026). */}
                    {(openBd[m.id] ? ['same', 'master'] : []).concat(openParts[m.id] ? ['part'] : ['spare'], ['new']).map((k) => (
                      <button key={k} class={why[m.id] === k ? 'on' : ''} onClick={() => setWhy({ ...why, [m.id]: k })}>{t('jcWhy_' + k)}</button>
                    ))}
                  </div>
                  <div class="stack">
                    <span class="small muted">🎤 {t('jcVoiceIfYouWant')}</span>
                    <VoiceRec t={t} voice={voices[m.id] || null} onVoice={(v) => setVoices((x) => ({ ...x, [m.id]: v }))} />
                  </div>
                </div>
              )}
            </div>
          ))}
          {state && state !== 'sending' && <p class="small out">{state}</p>}
          <button class="btn sendbtn" disabled={!all || state === 'sending'} onClick={save}>
            {state === 'sending' ? t('sending') : '💾 ' + t('jcSave')}
          </button>
        </>
      )}
    </Sheet>
  );
}

// ---- Saree fault (supervisor) ----

const FAULT_STATE = {
  calling: ['warn', '🔔', 'jcCallingState'],
  missed: ['bad', '✖', 'jcMissedState'],
  coming: ['good', '🏃', 'jcComingState'],
  seen: ['good', '👀', 'jcSeenState'],
  doing: ['warn', '🔧', 'jcDoingState'],
  done: ['good', '✅', 'jcDoneState'],
};

export function FaultSheet({ t, drive, card, me, machines, onClose }) {
  const [mid, setMid] = useState('');
  const [wids, setWids] = useState([]);
  const [more, setMore] = useState(false); // the other workers shown too
  const [kind, setKind] = useState('');
  const [photo, setPhoto] = useState(null);
  const [voice, setVoice] = useState(null);
  const [note, setNote] = useState('');
  const [state, setState] = useState('');
  const all = (me.workers || []).filter((w) => w.id !== me.worker.id);
  const machine = machines.find((m) => m.id === mid);
  // The loom's workers on the last day its meters were typed; none: all workers.
  const onLoom = mid ? ((me.machineWorkers || {})[mid] || []).filter((id) => all.some((w) => w.id === id)) : [];
  const shown = !mid ? [] : onLoom.length && !more ? all.filter((w) => onLoom.includes(w.id)) : all;
  const names = all.filter((w) => wids.includes(w.id)).map((w) => w.name).join(', ');
  const pickLoom = (id) => {
    setMid(id);
    setMore(false);
    setWids(((me.machineWorkers || {})[id] || []).filter((x) => all.some((w) => w.id === x)).slice(0, 4));
  };
  const toggle = (id) => setWids((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < 4 ? l.concat([id]) : l));
  async function send() {
    setState('sending');
    try {
      await files.jobcard(drive, { action: 'fault', card, workerIds: wids, kind, machineName: machine ? machine.name : '', note: note.trim().slice(0, 200), ...(await mediaFields(photo, voice)) });
      setState('sent');
    } catch (e) {
      setState(errText(t, e));
    }
  }
  return (
    <Sheet title={'🧵 ' + t('jcSareeFault')} onClose={onClose}>
      {state === 'sent' ? (
        <>
          <p class="bigdone">✅ {t('jcFaultSent', { name: names })}</p>
          <button class="btn" onClick={onClose}>{t('done')}</button>
        </>
      ) : (
        <>
          <p class="stepq">1️⃣ {t('pickLoom')}</p>
          <div class="machinegrid">
            {machines.map((m) => (
              <button key={m.id} class={mid === m.id ? 'on' : ''} onClick={() => pickLoom(m.id)}>{m.name}</button>
            ))}
          </div>
          {mid && (
            <>
              <p class="stepq">2️⃣ {onLoom.length ? t('jcLoomWorkers') : t('jcPickWorker')}</p>
              <div class="kindgrid">
                {shown.map((w) => (
                  <button key={w.id} class={wids.includes(w.id) ? 'on' : ''} onClick={() => toggle(w.id)}>{wids.includes(w.id) ? '✔️ ' : ''}{w.name}</button>
                ))}
              </div>
              {onLoom.length > 0 && !more && all.length > onLoom.length && (
                <button class="btn alt small" onClick={() => setMore(true)}>➕ {t('jcOtherWorker')}</button>
              )}
              <p class="stepq">3️⃣ {t('jcFaultKindQ')}</p>
              <div class="two">
                <button class={'btn' + (kind === 'tell' ? '' : ' alt')} onClick={() => setKind('tell')}>👀 {t('jcKindTell')}</button>
                <button class={'btn' + (kind === 'work' ? '' : ' alt')} onClick={() => setKind('work')}>🔧 {t('jcKindWork')}</button>
              </div>
              <p class="stepq">4️⃣ 📷 🎤</p>
              <div class="stack">
                <PhotoPick t={t} photo={photo} onPhoto={setPhoto} />
                <VoiceRec t={t} voice={voice} onVoice={setVoice} />
                <input class="input" placeholder={t('jcNote')} value={note} maxLength={200} onInput={(e) => setNote(e.target.value)} />
              </div>
            </>
          )}
          {state && state !== 'sending' && <p class="small out">{state}</p>}
          <button class="btn sendbtn" disabled={!wids.length || !kind || (!photo && !voice && !note.trim()) || state === 'sending'} onClick={send}>
            {state === 'sending' ? t('sending') : '📤 ' + t('send') + (names ? ': ' + names : '')}
          </button>
        </>
      )}
    </Sheet>
  );
}

// A new saree fault on the worker's home: 'tell' → Seen; 'work' → Doing it, then Work done (a photo
// if he likes); an old one (no kind) → I'm coming.
function FaultAlert({ t, drive, card, f, busy, act }) {
  const [photo, setPhoto] = useState(null);
  const [ending, setEnding] = useState(false);
  const reply = async (step) => act(f.id, { action: 'faultReply', id: f.id, step, ...(step === 'done' && photo ? { photo: await blobToBase64(photo.blob) } : {}) });
  return (
    <section class="alertbox bad">
      <h3>{f.kind === 'work' ? '🔧' : '🧵'} {t('jcFaultFor', { name: f.by })}</h3>
      {f.kind && <p><span class="pill warn">{f.kind === 'work' ? '🔧 ' + t('jcKindWork') : '👀 ' + t('jcKindTell')}</span></p>}
      {(f.machineName || f.note) && <p>{[f.machineName, f.note].filter(Boolean).join(': ')}</p>}
      <p class="small">{t('jcSince', { t: clock(f.at) })}</p>
      <MediaBtns t={t} drive={drive} card={card} of="fault" item={f} />
      {!f.kind && <button class="btn big" disabled={busy} onClick={() => act(f.id, { action: 'faultComing', id: f.id })}>🏃 {t('jcComing')}</button>}
      {f.kind === 'tell' && <button class="btn big" disabled={busy} onClick={() => reply('seen')}>👀 {t('jcSeen')}</button>}
      {f.kind === 'work' && !ending && (
        <div class="two">
          {f.state !== 'doing' && <button class="btn alt" disabled={busy} onClick={() => reply('doing')}>👍 {t('jcDoing')}</button>}
          <button class="btn" disabled={busy} onClick={() => setEnding(true)}>✅ {t('jcWorkDone')}</button>
        </div>
      )}
      {f.kind === 'work' && ending && (
        <div class="stack">
          <p class="small">📷 {t('jcDonePhoto')}</p>
          <PhotoPick t={t} photo={photo} onPhoto={setPhoto} />
          <button class="btn big" disabled={busy} onClick={() => reply('done')}>✅ {t('jcWorkDone')}</button>
        </div>
      )}
    </section>
  );
}

// ---- Home sections ----

function BeamReports({ t }) {
  const ids = store.get(BEAMS_KEY).split(',').filter(Boolean).slice(0, 4);
  if (!ids.length) return null;
  return (
    <section class="jcsec">
      <h3>🧵 {t('jcBeamReports')}</h3>
      {ids.map((id) => <BeamRow key={id} id={id} t={t} />)}
    </section>
  );
}

function BeamRow({ id, t }) {
  const r = useWatch(S('beamReports', id));
  if (!r.ready || !r.data) return null;
  const d = r.data;
  const st = d.state === 'yes' ? ['good', '✅ ' + t('jcBeamOk')] : d.state === 'no' ? ['bad', '✖ ' + t('jcBeamNo')] : ['warn', '⏳ ' + t('jcBeamWaiting')];
  return (
    <div class="jcrow">
      <span class="grow"><b>{d.machineName}</b> {d.kind === 'pass' ? '🛞 ' + t('beamPassed') : '🧵 ' + t('beamFinished')}</span>
      <span class={'pill ' + st[0]}>{st[1]}</span>
    </div>
  );
}

const mins = (ms) => {
  const m = Math.max(0, Math.round(ms / 60000));
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
};

// One open repair: who is on it and since when, and the buttons this person may use.
function RepairJob({ t, b, me, myId, drive, card, busy, act, canPass, watching }) {
  const now = Date.now();
  const mineNow = b.startedById && b.startedById === myId;
  const passed = (b.stage || 'first') === 'master';
  return (
    <div class={'repair' + (b.urgent ? ' urgent' : '') + (watching ? ' watch' : '')}>
      <div class="row">
        <b class="grow">{b.urgent ? '🚨 ' : '🕒 '}{b.machineName} · {b.typeName}</b>
        <span class="small muted">{t('jcSince', { t: clock(b.at) })}</span>
      </div>
      <div class="small">{t('jcSentBy', { name: b.reporter })}{b.note ? ': ' + b.note : ''}</div>
      {passed && b.passWhy && b.passWhy !== 'took' && (
        <div class="small"><span class="pill bad">{b.passWhy === 'late' ? '⏱️ ' + t('jcPassedLate') : '🙋 ' + t('jcPassedAsked')}</span></div>
      )}
      <div class="small">
        {b.waitingAt
          ? <span class="pill warn">⏸ {t('jcWaitingSince', { time: mins(now - b.waitingAt), name: b.waitingBy || '' })}</span>
          : b.startedAt
            ? <span class="pill good">🔧 {t('jcOnItSince', { name: mineNow ? t('jcYou') : b.startedBy, time: mins(now - b.startedAt) })}</span>
            : <span class="pill warn">⌛ {t('jcNobodyYet', { time: mins(now - (passed && b.passedAt ? b.passedAt : b.at)) })}</span>}
      </div>
      {b.ownerAt > 0 && !b.waitingAt && <div class="small"><span class="pill bad">📞 {t('jcOwnerTold')}</span></div>}
      <MediaBtns t={t} drive={drive} card={card} of="breakdown" item={b} />
      {b.partPhoto && <MediaBtns t={t} drive={drive} card={card} of="breakdown" item={{ id: b.id, photo: true }} photoWhat="partPhoto" />}
      {b.waitingAt && !watching ? (
        <div class="two">
          <button class="btn" disabled={busy} onClick={() => act(b.id, { action: 'bdResume', id: b.id })}>🔩 {t('jcPartCame')}</button>
          <button class="btn good" disabled={busy} onClick={() => act(b.id, { action: 'bdRepaired', id: b.id })}>🔧 {t('jcRepaired')}</button>
        </div>
      ) : watching ? (
        <button class="btn" disabled={busy} onClick={() => act(b.id, { action: 'bdStart', id: b.id })}>🙋 {t('jcIllDoIt')}</button>
      ) : (
        <div class="two">
          {!mineNow && <button class="btn" disabled={busy} onClick={() => act(b.id, { action: 'bdStart', id: b.id })}>🙋 {t('jcOnIt')}</button>}
          <button class="btn good" disabled={busy} onClick={() => act(b.id, { action: 'bdRepaired', id: b.id })}>🔧 {t('jcRepaired')}</button>
          {canPass && (
            <button class="btn bad" disabled={busy} onClick={() => window.confirm(t('jcNeedMasterSure')) && act(b.id, { action: 'bdPass', id: b.id })}>🆘 {t('jcNeedMaster')}</button>
          )}
          <button class="btn alt" disabled={busy} onClick={() => window.confirm(t('jcWaitPartSure')) && act(b.id, { action: 'bdWait', id: b.id })}>⏸ {t('jcWaitPart')}</button>
        </div>
      )}
    </div>
  );
}

const fmtMin = (m) => (m == null ? '–' : m < 60 ? m + ' min' : (m / 60).toFixed(1) + ' h');

// How each repair person worked in the last 7 days.
function HelperReport({ t, r, onClose }) {
  return (
    <div class="hreport">
      <div class="row"><b class="grow">📊 {t('jcHelperReport')} · {t('jcLastDays', { n: r.days })}</b><button class="linkbtn" onClick={onClose}>✕</button></div>
      {!r.people.length && <p class="small muted">{t('jcNoJobsYet')}</p>}
      {r.people.length > 0 && (
        <table class="mini">
          <thead>
            <tr><th>{t('jcWho')}</th><th>{t('jcDone')}</th><th>{t('jcToStart')}</th><th>{t('jcToRepair')}</th><th>{t('jcToMaster')}</th><th>{t('jcLate')}</th><th>{t('jcReopened')}</th></tr>
          </thead>
          <tbody>
            {r.people.map((p) => (
              <tr key={p.name}>
                <td><b>{p.name}</b>{p.open ? <span class="small muted"> · {p.open} {t('jcOpenNow')}</span> : null}</td>
                <td>{p.done}</td>
                <td>{fmtMin(p.startMin)}</td>
                <td>{fmtMin(p.fixMin)}</td>
                <td class={p.asked ? 'warn' : ''}>{p.asked}</td>
                <td class={p.late ? 'bad' : ''}>{p.late}</td>
                <td class={p.reopened ? 'bad' : ''}>{p.reopened}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p class="small muted">{t('jcReportHelp')}</p>
    </div>
  );
}

export function JobHome({ t, ids, c, looms, onBeam, onMyCard, onLeave }) {
  const drive = looms.drive;
  const board = useBoard();
  const me = useMe(drive, ids.cardId);
  // The board was written the old way: ask the script to put it right now (version 39).
  useEffect(() => {
    if (board.ready && board.old && drive && ids.cardId) files.jobcard(drive, { action: 'boardFix', card: ids.cardId }).catch(() => {});
  }, [board.ready, board.old, board.at, drive, ids.cardId]);
  useRingPhone(drive, ids.cardId, me);
  const [sheet, setSheet] = useState(''); // problem | shift | fault
  const [startLoom, setStartLoom] = useState('');
  const [busy, setBusy] = useState({});
  const [err, setErr] = useState('');
  const myId = me.worker && me.worker.id;
  const machines = looms.machines;

  // His looms: what he wove on in the last 10 days, else every loom.
  const since = new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10);
  const names = new Set();
  for (const [date, day] of Object.entries(c.days || {})) {
    if (date < since) continue;
    for (const x of (day && day.m) || []) names.add(Array.isArray(x) ? x[0] : x.n);
  }
  const mine = machines.filter((m) => names.has(m.name));
  const myLooms = mine.length ? mine : [];
  const problemOn = (id) => { setStartLoom(id); setSheet('problem'); };

  // First people (the helper) see their kind's jobs until passed on; back-up people (the main
  // master) see passed jobs to do, and watch the helper's jobs; supervisors see everything.
  const mineT = me.mine || [];
  const backT = me.backup || [];
  const withBackup = new Set((me.types || []).filter((x) => x.backup).map((x) => x.id));
  const stageOf = (b) => b.stage || 'first';
  const isTodo = (b) => {
    if (!me.worker || b.state !== 'open') return false;
    if (me.supervisor) return true;
    if (b.startedById === myId) return true;
    if (mineT.includes(b.type)) return stageOf(b) === 'first' || !withBackup.has(b.type);
    if (backT.includes(b.type)) return stageOf(b) === 'master';
    return false;
  };
  const byAge = (a, b) => (b.urgent - a.urgent) || a.at - b.at;
  const todo = board.open.filter(isTodo).sort(byAge);
  const watch = board.open
    .filter((b) => me.worker && !me.supervisor && b.state === 'open' && backT.includes(b.type) && stageOf(b) === 'first' && b.startedById !== myId)
    .sort(byAge);
  const [report, setReport] = useState(null);
  async function loadReport() {
    setReport({ loading: true });
    try {
      setReport(await files.jobcard(drive, { card: ids.cardId, action: 'repairReport', days: 7 }));
    } catch (e) {
      setReport({ error: errText(t, e) });
    }
  }
  // His own breakdowns, and those on a loom he runs now (his partner's, or the master's own).
  const mineToSay = (b) => myId && (b.reporterId === myId || (b.partnerIds || []).includes(myId) || (b.loomIds || []).includes(myId));
  const toConfirm = board.open.filter((b) => b.state === 'repaired' && mineToSay(b));
  // A breakdown he reported that nobody marked repaired yet: he can say it works now, or that it still doesn't.
  const myOpen = board.open.filter((b) => b.state === 'open' && mineToSay(b));
  const [told, setTold] = useState({});
  // Saree faults: his own record (older scripts kept them on the board).
  const own = useMyFaults(ids.cardId);
  const mineF = own.mine.concat(board.faults.filter((f) => f.workerId === myId && !own.mine.some((x) => x.id === f.id)));
  const sentF = own.sent.concat(board.faults.filter((f) => f.byId === myId && !own.sent.some((x) => x.id === f.id)));
  const myFaults = mineF.filter((f) => f.state === 'calling' || f.state === 'missed' || f.state === 'doing');
  // Sent in the last 12 hours, and work not done yet (the board keeps a day).
  const sentFaults = me.supervisor ? sentF.filter((f) => f.at > Date.now() - 12 * 3600000 || (f.kind === 'work' && f.state !== 'done')) : [];
  const today = todayIST();
  const check = (myId && board.checks[myId] && board.checks[myId].date === today && board.checks[myId]) || {};

  async function act(key, body) {
    setBusy((b) => ({ ...b, [key]: true }));
    setErr('');
    let ok = true;
    try {
      await files.jobcard(drive, { card: ids.cardId, ...body });
    } catch (e) {
      ok = false;
      setErr(errText(t, e));
    }
    setBusy((b) => ({ ...b, [key]: false }));
    return ok;
  }

  // A repaired ticket approved (or sent back) from the machine board: its reporter or a supervisor.
  const confirmOnBoard = (b, ok) => act(b.id, { action: 'bdConfirm', id: b.id, ok });

  useEffect(() => {
    if (location.hash === '#repairs') {
      const el = document.getElementById('repairs');
      if (el) el.scrollIntoView();
    }
  }, [todo.length]);

  const canRepairs = !!(me.worker && (me.supervisor || mineT.length || backT.length));
  const canReport = !!(me.worker && (me.supervisor || backT.length));

  return (
    <>
      {myFaults.map((f) => <FaultAlert key={f.id} t={t} drive={drive} card={ids.cardId} f={f} busy={busy[f.id]} act={act} />)}
      {toConfirm.map((b) => (
        <section class="alertbox good" key={b.id}>
          <h3>✅ {t('jcRepairedQ', { loom: b.machineName, name: b.repairedBy })}</h3>
          <p class="small">{b.typeName}</p>
          <MediaBtns t={t} drive={drive} card={ids.cardId} of="breakdown" item={b} />
          <div class="two">
            <button class="btn" disabled={busy[b.id]} onClick={() => act(b.id, { action: 'bdConfirm', id: b.id, ok: true })}>👍 {t('jcStWorking')}</button>
            <button class="btn bad" disabled={busy[b.id]} onClick={() => act(b.id, { action: 'bdConfirm', id: b.id, ok: false })}>👎 {t('jcStNotWorking')}</button>
          </div>
        </section>
      ))}
      {myOpen.map((b) => (
        <section class="alertbox" key={b.id}>
          <h3>🔧 {t('jcMyOpenQ', { loom: b.machineName, name: b.reporterId === myId ? t('jcYou').toLowerCase() : b.reporter })}</h3>
          <p class="small">{b.typeName}{told[b.id] ? ' · ' + t('jcToldAgain') : ''}</p>
          <MediaBtns t={t} drive={drive} card={ids.cardId} of="breakdown" item={b} />
          <div class="two">
            <button class="btn good" disabled={busy[b.id]} onClick={() => act(b.id, { action: 'bdWorking', id: b.id })}>👍 {t('jcWorkingNow')}</button>
            <button class="btn bad" disabled={busy[b.id] || told[b.id]} onClick={() => act(b.id, { action: 'bdNotWorking', id: b.id }).then((ok) => ok && setTold((x) => ({ ...x, [b.id]: true })))}>👎 {t('jcStillNot')}</button>
          </div>
        </section>
      ))}
      {err && <p class="small out">{err}</p>}

      <StaffTasks t={t} drive={drive} card={ids.cardId} />

      <div class="jcbtns">
        <button class="btn bad" onClick={() => { setStartLoom(''); setSheet('problem'); }} disabled={!me.ready}>
          <span class="bi">🔧</span>{t('jcMachineProblem')}
        </button>
        <button class="btn" onClick={() => setSheet('shift')} disabled={!me.ready}>
          <span class="bi">✅</span>{t('jcShiftCheck')}
        </button>
        <button class="btn" onClick={() => { setStartLoom(''); setSheet('part'); }} disabled={!me.ready || !!me.error}>
          <span class="bi">🔩</span>{t('jpPart')}
        </button>
        <button class="btn" onClick={() => onBeam('finished')}><span class="bi">🧵</span>{t('beamFinished')}</button>
        <button class="btn" onClick={() => onBeam('passed')}><span class="bi">🛞</span>{t('beamPassed')}</button>
        {me.supervisor && (
          <button class="btn warn wide" onClick={() => setSheet('fault')}><span class="bi">🧵</span>{t('jcSareeFault')}</button>
        )}
        {me.supervisor && (
          <button class="btn wide" onClick={() => setSheet('reports')}><span class="bi">📊</span>{t('jrReports')}</button>
        )}
      </div>
      {me.ready && me.error && me.error !== 'no-card' && (
        <p class="small muted">⚠️ {t('notSent')} <button class="linkbtn" onClick={me.retry}>↻</button></p>
      )}

      {canRepairs ? (
        <MachineBoard t={t} card={ids.cardId} onProblem={me.ready ? problemOn : undefined} me={{ id: myId, supervisor: !!me.supervisor }} onConfirm={confirmOnBoard} />
      ) : me.worker && names.size > 0 ? (
        <MachineBoard t={t} names={names} card={ids.cardId} onProblem={me.ready ? problemOn : undefined} me={{ id: myId, supervisor: !!me.supervisor }} onConfirm={confirmOnBoard} />
      ) : me.worker ? (
        <section class="jcsec"><p class="muted small">{t('jcNoMyLooms')}</p></section>
      ) : null}

      <button class={'jcrow shiftline ' + (check.end ? 'good' : 'warn')} onClick={() => setSheet('shift')} disabled={!me.ready}>
        <span class="grow">🌙 {t('jcShiftEnd')}</span>
        <span class={'pill ' + (check.end ? 'good' : 'warn')}>{check.end ? '✅ ' + t('jcCheckDone', { t: clock(check.end) }) : t('jcNotDone')}</span>
      </button>

      {canRepairs && (
        <section class="jcsec" id="repairs">
          <h3>🛠️ {t('jcRepairsToDo')} {todo.length ? <span class="pill bad">{todo.length}</span> : null}</h3>
          {!todo.length && <p class="muted small">✅</p>}
          {todo.map((b) => (
            <RepairJob key={b.id} t={t} b={b} me={me} myId={myId} drive={drive} card={ids.cardId} busy={busy[b.id]} act={act}
              canPass={withBackup.has(b.type) && mineT.includes(b.type) && stageOf(b) === 'first'} />
          ))}
          {watch.length > 0 && <h4 class="jcsub">👀 {t('jcHelperJobs')}</h4>}
          {watch.map((b) => (
            <RepairJob key={b.id} t={t} b={b} me={me} myId={myId} drive={drive} card={ids.cardId} busy={busy[b.id]} act={act} watching />
          ))}
          {canReport && (
            <div class="jcreport">
              {!report && <button class="btn" onClick={loadReport}>📊 {t('jcHelperReport')}</button>}
              {report && report.loading && <p class="small muted">…</p>}
              {report && report.error && <p class="small out">{report.error}</p>}
              {report && report.people && <HelperReport t={t} r={report} onClose={() => setReport(null)} />}
            </div>
          )}
        </section>
      )}

      {sentFaults.length > 0 && (
        <section class="jcsec">
          <h3>🧵 {t('jcFaultsSent')}</h3>
          {sentFaults.map((f) => {
            const st = FAULT_STATE[f.state] || FAULT_STATE.calling;
            return (
              <div class="jcfault" key={f.id}>
                <div class="jcrow">
                  <span class="grow"><b>{f.worker}</b> {f.machineName} {f.kind === 'work' ? '🔧' : f.kind === 'tell' ? '👀' : ''}</span>
                  <span class="small muted">{clock(f.at)}</span>
                  <span class={'pill ' + st[0]}>{st[1] + ' ' + t(st[2])}</span>
                </div>
                {f.donePhoto && <MediaBtns t={t} drive={drive} card={ids.cardId} of="fault" item={{ id: f.id, photo: true }} photoWhat="donePhoto" />}
              </div>
            );
          })}
        </section>
      )}

      <PartsList t={t} drive={drive} card={ids.cardId} parts={me.parts} supervisor={!!me.supervisor} onChanged={me.retry} />

      {me.worker && <JobDesigns t={t} drive={drive} card={ids.cardId} />}

      <BeamReports t={t} />

      <button class="btn mycard" onClick={onMyCard}>📋 {t('jcMyCard')}</button>
      {me.worker && <button class="btn alt mycard" onClick={() => setSheet('myshift')}>🌙 {t('srMy')}</button>}
      {!previewOn() && <button class="btn alt" onClick={onLeave}>Not you? Use another PIN</button>}

      {sheet === 'problem' && (
        <ProblemSheet t={t} drive={drive} card={ids.cardId} me={me} machines={machines} startLoom={startLoom} onClose={() => setSheet('')} />
      )}
      {sheet === 'shift' && (
        <ShiftSheet
          t={t}
          drive={drive}
          card={ids.cardId}
          looms={myLooms.length ? myLooms : machines}
          openBd={Object.fromEntries(board.open.filter((b) => b.state === 'open').map((b) => [b.machineId, b]))}
          biram={board.biram || {}}
          done={check}
          onClose={() => setSheet('')}
          onProblem={(id) => { setStartLoom(id); setSheet('problem'); }}
          onPart={(id) => { setStartLoom(id); setSheet('part'); }}
          openParts={Object.fromEntries((me.parts || []).filter((p) => p.state !== 'received').map((p) => [p.machineId, true]))}
        />
      )}
      {sheet === 'part' && (
        <PartSheet t={t} drive={drive} card={ids.cardId} machines={me.supervisor || !myLooms.length ? machines : myLooms} startLoom={startLoom} onSent={me.retry} onClose={() => setSheet('')} />
      )}
      {sheet === 'myshift' && <MyShiftSheet t={t} card={ids.cardId} c={c} name={me.worker && me.worker.name} onClose={() => setSheet('')} />}
      {sheet === 'reports' && <SupReports t={t} drive={drive} card={ids.cardId} onClose={() => setSheet('')} />}
      {sheet === 'fault' && <FaultSheet t={t} drive={drive} card={ids.cardId} me={me} machines={machines} onClose={() => setSheet('')} />}
    </>
  );
}

// ---- Designs on his looms: a design the office sent (copy it to the pendrive, load it, photo,
// done), the design running on each loom, and the test files kept on his looms ----

function bytesOf(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// The loom's file for the pendrive, as the office picked for the loom (as: 'ep' or 'bmp'), named
// after the design no. (8 letters at most). A 960 BMP goes as a black and white BMP.
async function loomFile(drive, card, versionId, no, as) {
  const r = await files.jobcard(drive, { card, action: 'designGet', versionId, what: 'file' });
  const bytes = bytesOf(r.data);
  const base = loomName(no);
  const bmp = () => {
    if (r.kind === 'bmp') {
      const d = readDesign(bytes, r.name);
      return { name: base + '.bmp', bytes: jacquardOf(d) === 960 ? writeBmp(d) : bytes, mime: 'image/bmp' };
    }
    const d = readDesign(bytes, r.name);
    if (d.raw) throw new LoomFileError('no-bmp'); // a 960 or 1056 EP: no BMP can be made from it here
    return { name: base + '.bmp', bytes: writeBmp(d), mime: 'image/bmp' };
  };
  const ep = () => {
    if (r.kind === 'ep') return { name: pendriveName(no), bytes, mime: 'application/octet-stream' };
    return { name: pendriveName(no), bytes: writeEp(readDesign(bytes, r.name), base), mime: 'application/octet-stream' };
  };
  if (as === 'bmp') return bmp();
  if (as === 'ep') return ep();
  // An older script gives no as: a 960 BMP stays a BMP, the rest go as EP.
  if (r.kind === 'bmp' && jacquardOf(readDesign(bytes, r.name)) === 960) return bmp();
  return ep();
}

// The app writes the file on the pendrive and answers with the page's tashipendrive event.
function toPendrive(name, bytes) {
  return new Promise((resolve) => {
    const done = (e) => {
      window.removeEventListener('tashipendrive', done);
      resolve((e && e.detail) || { ok: false, error: 'write' });
    };
    window.addEventListener('tashipendrive', done);
    blobToBase64(new Blob([bytes])).then((b64) => window.TashiApp.pendrive(name, b64), () => done(null));
  });
}
const canPendrive = () => inApp && typeof window.TashiApp.pendrive === 'function';

// One button: the loom's file straight onto the pendrive (in the job card app), or downloaded.
function CopyBtns({ t, drive, card, versionId, no, ready, as }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }
  async function go() {
    setBusy(true);
    setMsg(null);
    try {
      const f = await loomFile(drive, card, versionId, no, as);
      if (canPendrive()) {
        const r = await toPendrive(f.name, f.bytes);
        if (r.ok) setMsg({ ok: true, text: t('jdCopied', { name: f.name }) });
        else if (r.error !== 'cancelled') setMsg({ ok: false, text: r.error === 'phone' ? t('jdPhoneMemory') : t('jdCopyFailed') });
      } else {
        await shareOrDownload(f.bytes, f.name, f.mime);
      }
    } catch (e) {
      setMsg({ ok: false, text: e && e.code === 'not-found' ? t('jdNotReady') : e && e.name === 'LoomFileError' ? t('jdCopyFailed') : errText(t, e) });
    }
    setBusy(false);
  }
  if (!ready) return <p class="small muted">⏳ {t('jdNotReady')}</p>;
  return (
    <>
      <button class="btn big" disabled={busy} onClick={go}>⬇️ {busy ? '…' : t('jdDownload')}</button>
      {canPendrive() && !msg && <p class="small muted">{t('jdPickPendrive')}</p>}
      {inApp && !canPendrive() && <p class="small muted">{t('jdUpdateApp')}</p>}
      {msg && <p class={'small ' + (msg.ok ? 'good' : 'out')}>{msg.ok ? '✅ ' : '⚠️ '}{msg.text}</p>}
    </>
  );
}

function FeederDots({ t, text }) {
  const list = feedersList(text);
  if (!list.length) return null;
  return (
    <span class="small">
      {t('jdFeeders')}:{' '}
      <span class="feeders">
        {list.map((f) => <span key={f} class="feeder" style={'background:' + (FEEDER_COLOURS[f] || '#888')}>{f}</span>)}
      </span>
    </span>
  );
}

function VoiceBtn({ t, drive, card, versionId }) {
  const [src, setSrc] = useState('');
  const [state, setState] = useState('');
  async function play() {
    setState('loading');
    try {
      const r = await files.jobcard(drive, { card, action: 'designGet', versionId, what: 'audio' });
      let mime = String(r.mime || '');
      if (!/^audio\//.test(mime)) mime = /mp4|m4a|aac/.test(mime) ? 'audio/mp4' : /ogg/.test(mime) ? 'audio/ogg' : 'audio/webm';
      setSrc(URL.createObjectURL(base64ToBlob(r.data, mime)));
      setState('');
    } catch (e) {
      setState('error');
    }
  }
  if (src) return <Voice t={t} src={src} autoplay />;
  return (
    <button class="chipbtn" disabled={state === 'loading'} onClick={play}>
      {state === 'loading' ? '…' : (state === 'error' ? '⚠️ ' : '▶ ') + t('jdVoice')}
    </button>
  );
}

function PendingDesign({ t, drive, card, loom, job, onDone }) {
  const v = job.version || {};
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function done() {
    if (!photo) return setErr(t('jdNeedPhoto'));
    setBusy(true);
    setErr('');
    try {
      const data = await blobToBase64(photo.blob);
      await files.jobcard(drive, { card, action: 'designLoaded', id: job.id, photo: data });
      onDone(t('jdLoadedThanks'));
    } catch (e) {
      setErr(errText(t, e));
      setBusy(false);
    }
  }
  if (job.state === 'checking') {
    return (
      <section class="alertbox warn designjob">
        <h3>🎨 {t('jdNew', { loom: loom.name })}</h3>
        <p><b>{job.designNo}</b> v{job.n}</p>
        <p class="good">📷 {t('jdWaitSup')}</p>
      </section>
    );
  }
  return (
    <section class="alertbox warn designjob">
      <h3>🎨 {t('jdNew', { loom: loom.name })}</h3>
      {job.redoBy && <p class="out">↩️ {t('jdRedo', { name: job.redoBy })}</p>}
      <p><b>{job.designNo}</b> v{job.n}{v.picks ? ' · ' + t('jdPicks', { n: v.picks }) : ''}</p>
      <FeederDots t={t} text={v.feeders} />
      {v.remarks && <p class="vremarks">💬 {t('jdRemarks')}: {v.remarks}</p>}
      {v.audio && <VoiceBtn t={t} drive={drive} card={card} versionId={v.id} />}
      <p class="jdstep">{t('jdStep1')}</p>
      <CopyBtns t={t} drive={drive} card={card} versionId={v.id} no={job.designNo} ready={v.ready} as={loom.as} />
      <p class="jdstep">{t('jdStep2')}</p>
      <p class="jdstep">{t('jdStep3')}</p>
      <PhotoPick t={t} photo={photo} onPhoto={setPhoto} />
      {err && <p class="small out">⚠️ {err}</p>}
      <button class="btn big" disabled={busy} onClick={done}>✅ {busy ? '…' : t('jdDone')}</button>
    </section>
  );
}

// The supervisor: the worker's photo of the loom's screen, approve it (the design box goes) or ask
// for it to be loaded again.
function CheckDesign({ t, drive, card, loom, job, onDone }) {
  const [src, setSrc] = useState('');
  const [big, setBig] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    let url = '';
    files.jobcard(drive, { card, action: 'designJobPhoto', id: job.id }).then(
      (r) => { url = URL.createObjectURL(base64ToBlob(r.data, r.mime || 'image/jpeg')); setSrc(url); },
      () => {},
    );
    return () => url && URL.revokeObjectURL(url);
  }, [job.id]);
  async function answer(ok) {
    setBusy(true);
    setErr('');
    try {
      await files.jobcard(drive, { card, action: 'designCheck', id: job.id, ok });
      onDone(ok ? t('jdApproved') : t('jdAskedAgain'));
    } catch (e) {
      setErr(errText(t, e));
      setBusy(false);
    }
  }
  return (
    <section class="alertbox warn designjob">
      <h3>📷 {t('jdCheckTitle', { loom: loom.name })}</h3>
      <p><b>{job.designNo}</b> v{job.n} · {t('jdCheckBy', { name: job.loadedBy })}</p>
      {src ? <img src={src} class="jdphoto" style="max-width:100%;border-radius:8px" alt="" onClick={() => setBig(true)} /> : <p class="small muted">…</p>}
      {err && <p class="small out">⚠️ {err}</p>}
      <div class="mediarow">
        <button class="btn" disabled={busy} onClick={() => answer(true)}>✅ {t('jdApprove')}</button>
        <button class="btn alt" disabled={busy} onClick={() => answer(false)}>↩️ {t('jdLoadAgain')}</button>
      </div>
      {big && <PhotoViewer src={src} onClose={() => setBig(false)} />}
    </section>
  );
}

export function JobDesigns({ t, drive, card }) {
  const [st, setSt] = useState({ loading: true });
  const [note, setNote] = useState('');
  async function load() {
    try {
      const r = await files.jobcard(drive, { card, action: 'designs' });
      setSt({ looms: r.looms || [], tests: r.tests || [], supervisor: !!r.supervisor });
    } catch (e) {
      // An older script, or no Drive: the job card works as before.
      setSt({ hidden: e && (e.code === 'unknown-action' || e.code === 'no-drive' || e.code === 'trial' || e.code === 'no-card'), error: errText(t, e) });
    }
  }
  useEffect(() => {
    if (drive && card) load();
  }, [drive, card]);
  useEffect(() => {
    if (location.hash === '#designs' && st.looms) {
      const el = document.getElementById('designs');
      if (el) el.scrollIntoView();
    }
  }, [st.looms]);
  if (st.hidden || st.loading) return null;
  if (st.error) return <section class="jcsec" id="designs"><h3>🎨 {t('jdTitle')}</h3><p class="small out">{st.error} <button class="linkbtn" onClick={load}>↻</button></p></section>;
  const looms = st.looms;
  const pending = looms.filter((l) => l.pending);
  const withDesign = looms.filter((l) => l.current);
  if (!looms.length && !st.tests.length) return null;
  return (
    <div id="designs">
      {pending.map((l) =>
        st.supervisor && l.pending.state === 'checking' ? (
          <CheckDesign key={l.pending.id} t={t} drive={drive} card={card} loom={l} job={l.pending} onDone={(x) => { setNote(x); load(); }} />
        ) : (
          <PendingDesign key={l.pending.id} t={t} drive={drive} card={card} loom={l} job={l.pending} onDone={(x) => { setNote(x); load(); }} />
        ),
      )}
      {note && <p class="small good">✅ {note}</p>}
      <section class="jcsec">
        <h3>🎨 {t('jdTitle')} <button class="linkbtn" onClick={load} aria-label="Refresh">↻</button></h3>
        {!withDesign.length && <p class="muted small">{t('jdNothing')}</p>}
        {withDesign.map((l) => (
          <div class="jcrow" key={l.id}>
            <span class="grow"><b>{l.name}</b> {l.current.designNo} v{l.current.n}</span>
            {l.current.latestN > l.current.n && <span class="pill warn">{t('jdNewer', { n: l.current.latestN })}</span>}
          </div>
        ))}
        {st.tests.length > 0 && <h4 class="jcsub">🧪 {t('jdTests')}</h4>}
        {st.tests.map((x) => (
          <div class="jdtest" key={x.id}>
            <p><b>{x.no}</b>{x.name ? ' · ' + x.name : ''}</p>
            {x.version && x.version.remarks && <p class="vremarks">💬 {x.version.remarks}</p>}
            {x.version && x.version.audio && <VoiceBtn t={t} drive={drive} card={card} versionId={x.version.id} />}
            <CopyBtns t={t} drive={drive} card={card} versionId={x.version && x.version.id} no={x.no} ready={x.version && x.version.ready} as={(looms.find((l) => x.machines.includes(l.id)) || {}).as} />
          </div>
        ))}
      </section>
    </div>
  );
}
