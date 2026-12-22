import { DesignChangeNote } from './DesignChange.jsx';
// The design library (Production app › Designs, and the web app's Designs page): one full saree
// file per design with its versions, voice notes and remarks; which design runs on which loom;
// sending a design to looms (their workers get a notification); test files kept on looms.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { sal, designStore, files } from './store.js';
import { Sheet, PhotoViewer, errorText, run } from '../app/ui.jsx';
import { fileErrorText } from '../lib/files.js';
import { shrinkPhoto } from '../lib/photo.js';
import { shareOrDownload } from '../lib/share.js';
import { shortDate, dateOfMs, timeIST } from '../lib/dates.js';
import { designOn } from '../lib/salary.js';
import { readDesign, writeBmp, writeEp, summarize, previewPixels, loomName, loomFileError, FEEDER_COLOURS, kindOf, JACQUARDS } from '../lib/loomfile.js';
import { STATUSES, STATUS_BY_ID, cleanNo, searchDesigns, versionsOf, nextVersion, loomDesigns, isOld, runHistory, feedersList, istDay, pendriveAs } from '../lib/designs.js';
import { checkOld960, toNew960, newLayoutColours, looksNew960, NEW_LAYOUT, END_SIGNAL } from '../lib/hookLayout.js';
import { VoiceRec, Voice } from './JobHome.jsx';

const MAX_FILE = 25 * 1024 * 1024;
const P = (...r) => ['salary', 'jacquard', ...r];
// The phone's language: the English words are the keys (lib/i18n.js SCREEN_WORDS).
const fill = (k, v) => (v ? Object.entries(v).reduce((s, [a, b]) => s.split('{' + a + '}').join(String(b)), k) : k);
const trOf = (ctx) => (ctx && ctx.t) || fill;
const count = (tr, n, one, many) => tr(n === 1 ? one : many, { n });
const when = (at) => (at ? shortDate(dateOfMs(at)) + ', ' + timeIST(at) : '');
const byName = (a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true });

// What the screen needs, with words a person reads.
function useLooms(ctx) {
  return useMemo(() => Object.values(ctx.data.machines || {}).filter((m) => m.active !== false && m.name).sort(byName), [ctx.data.machines]);
}

// The jacquard a version, a design's latest or a loom is for (a record without one is 1408).
const jacqOf = (x) => (x && x.jacquard) || 1408;
// What can be made from a version: 1408 files go both ways; a 960 or 1056 BMP stays a BMP, and their
// EP is kept as it is (no picture, no BMP from it).
const canBmp = (v) => v.kind === 'bmp' || jacqOf(v) === 1408;
const canEp = (v) => v.kind === 'ep' || jacqOf(v) === 1408;
// What can go to looms: an EP (or a 1408 BMP, made EP on the worker's phone), or a 960 BMP, which
// the 960 loom reads from the pendrive as a black and white BMP.
const canSend = (v) => canEp(v) || (v.kind === 'bmp' && jacqOf(v) === 960);
// A loom with no size set counts as 1408, as all looms did before.
const loomJacq = (m) => (m && m.jacquard) || 1408;
// A 960 file goes only to a 960 loom with the same hook layout (the loom's "New hook layout" tick).
const isNew = (v) => v && v.layout === NEW_LAYOUT;
// And the loom's pendrive file (EP or BMP) must be one this version can give.
const fitsAs = (m, v) => (pendriveAs(m) === 'bmp' ? canBmp(v) : canEp(v));
const fitsLoom = (m, v) => loomJacq(m) === jacqOf(v) && (jacqOf(v) !== 960 || !!m.newLayout === isNew(v)) && fitsAs(m, v);
// Why a loom can't be ticked for this version.
function unfitText(m, v, tr = fill) {
  const vj = jacqOf(v);
  if (loomJacq(m) !== vj) return m.jacquard ? tr('{n} jacquard', { n: m.jacquard }) + ' · ' : tr('Jacquard size not set (Salary › More › Machines)') + ' · ';
  if (vj === 960 && !!m.newLayout !== isNew(v)) return tr(m.newLayout ? 'New hook layout' : 'Old hook layout') + ' · ';
  return tr('Takes {kind} from the pendrive', { kind: pendriveAs(m).toUpperCase() }) + ' · ';
}

function Feeders({ text, tr = fill }) {
  const list = feedersList(text);
  if (!list.length) return <span class="small muted">{tr('No feeder')}</span>;
  return (
    <span class="feeders">
      {list.map((f) => (
        <span key={f} class="feeder" style={'background:' + (FEEDER_COLOURS[f] || '#888')}>{f}</span>
      ))}
    </span>
  );
}

function StatusPill({ status, tr = fill }) {
  const s = STATUS_BY_ID[status || 'new'] || STATUSES[0];
  return <span class={'pill ' + (s.id === 'running' ? 'good' : s.id === 'retired' ? '' : 'warn')}>{s.icon} {tr(s.name)}</span>;
}

// ---- The preview: the design's picks drawn as the loom weaves them ----

function Preview({ design, layout, tr = fill }) {
  const ref = useRef(null);
  const info = useMemo(() => previewPixels(design, { maxRows: 1600, hookColours: layout === NEW_LAYOUT ? newLayoutColours() : null }), [design, layout]);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = info.w;
    c.height = info.h;
    const g = c.getContext('2d');
    g.putImageData(new ImageData(info.px, info.w, info.h), 0, 0);
  }, [info]);
  return (
    <div class="dpreview">
      <canvas ref={ref} />
      {info.every > 1 && <p class="small muted">{tr('Every {n}th pick shown (the file has {picks} picks).', { n: info.every, picks: design.picks })}</p>}
      {layout === NEW_LAYOUT && <LayoutKey tr={tr} />}
    </div>
  );
}

function LayoutKey({ tr = fill }) {
  const dot = (c) => <span style={'display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 3px 0 8px;background:' + c} />;
  return (
    <p class="small muted">
      {dot('#dc1e1e')}{tr('Frame')} {dot('#1e5ae6')}{tr('Over-pick')} {dot('#14963c')}{tr('Signal')} {dot('#f5c800')}{tr('Empty')} (2, 3)
    </p>
  );
}

// ---- Opening a version's file from Google Drive ----

async function openVersion(ctx, v) {
  const f = await files.open(ctx.drive, { kind: 'designFile', path: P('designFiles', v.id), id: v.file.id, size: v.file.size });
  return new Uint8Array(await f.blob.arrayBuffer());
}

// Export: the file as it is when the kind matches, else converted here on the phone.
async function exportVersion(ctx, design, v, to) {
  const bytes = await openVersion(ctx, v);
  const base = loomName(design.no);
  if (to === v.kind) return shareOrDownload(bytes, base + (to === 'ep' ? '.EP' : '.bmp'), to === 'ep' ? 'application/octet-stream' : 'image/bmp');
  const d = readDesign(bytes, v.name);
  if (to === 'ep') return shareOrDownload(writeEp(d, base), base + '.EP', 'application/octet-stream');
  return shareOrDownload(writeBmp(d), base + '.bmp', 'image/bmp');
}

// ---- New design or test file, and changing one ----

function DesignForm({ ctx, design, kind, looms, onSaved, onClose }) {
  const d = design || {};
  const [no, setNo] = useState(d.no || '');
  const [name, setName] = useState(d.name || '');
  const [quality, setQuality] = useState(d.quality || '');
  const [party, setParty] = useState(d.party || '');
  const [border, setBorder] = useState(d.border || '');
  const [colours, setColours] = useState(d.colours || '');
  const [status, setStatus] = useState(d.status || 'new');
  const [machines, setMachines] = useState(d.machines || []);
  const k = d.kind || kind;
  const test = k === 'test';
  const tr = trOf(ctx);
  const qualities = Object.entries(ctx.designNames || {}).filter(([id, q]) => q.active !== false || id === quality).map(([id, q]) => ({ id, name: q.name })).sort(byName);
  const dup = ctx.designData.lib.find((x) => x.id !== d.id && cleanNo(x.no).toLowerCase() === cleanNo(no).toLowerCase() && cleanNo(no));

  function save() {
    const clean = cleanNo(no);
    if (!clean) return ctx.toast(tr(test ? 'Give the test file a name or number.' : 'Type the design no.'));
    if (dup) return ctx.toast(tr('{no} is already in the library.', { no: clean }));
    if (test && !machines.length) return ctx.toast(tr('Tick the looms this test file stays on.'));
    const fields = { no: clean, kind: k, name: name.trim(), quality, party: party.trim(), border: border.trim(), colours: colours.trim(), status: test ? 'new' : status, machines: test ? machines : [] };
    if (design) {
      run(designStore.editDesign(design, fields, ctx.name), ctx.toast, tr('Saved.'));
      onClose();
    } else {
      const r = designStore.addDesign(fields, ctx.name);
      r.done.catch((e) => ctx.toast(errorText(e)));
      onSaved(r.id);
    }
  }
  const toggle = (id) => setMachines(machines.includes(id) ? machines.filter((x) => x !== id) : machines.concat(id));

  return (
    <Sheet title={design ? tr('Change {no}', { no: d.no }) : tr(test ? 'New test file' : 'New design')} onClose={onClose}>
      <label class="f">{tr(test ? 'Test file name or no.' : 'Design no.')}
        <input value={no} onInput={(e) => setNo(e.target.value)} />
      </label>
      {dup && <div class="warn small">{tr('{no} is already in the library.', { no: dup.no })}</div>}
      <label class="f">{tr(test ? 'What it tests' : 'Design name')} <span class="muted">({tr('if any')})</span>
        <input value={name} onInput={(e) => setName(e.target.value)} />
      </label>
      {!test && (
        <>
          <label class="f">{tr('Quality')}
            <select value={quality} onChange={(e) => setQuality(e.target.value)}>
              <option value="">{tr('Not set')}</option>
              {qualities.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
            </select>
          </label>
          <label class="f">{tr('Party')}
            <input value={party} onInput={(e) => setParty(e.target.value)} />
          </label>
          <label class="f">{tr('Border type')}
            <input value={border} onInput={(e) => setBorder(e.target.value)} />
          </label>
          <label class="f">{tr('Colours')}
            <input value={colours} placeholder={tr('e.g. red, gold')} onInput={(e) => setColours(e.target.value)} />
          </label>
          <div class="f" style="margin-bottom:6px">{tr('Status')}</div>
          <div class="chips wrap">
            {STATUSES.map((s) => <button key={s.id} class={status === s.id ? 'on' : ''} onClick={() => setStatus(s.id)}>{s.icon} {tr(s.name)}</button>)}
          </div>
        </>
      )}
      {test && (
        <>
          <div class="f" style="margin-bottom:6px">{tr('Looms it stays on')}</div>
          <div class="chips wrap">
            {looms.map((m) => <button key={m.id} class={machines.includes(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}>{m.name}</button>)}
          </div>
        </>
      )}
      <button class="btn" style="margin-top:12px" onClick={save}>{tr(design ? 'Save' : test ? 'Save, then add its file' : 'Save, then add the saree file')}</button>
    </Sheet>
  );
}

// ---- A new version: the file is read here first, so a wrong file never goes up ----

function VersionUpload({ ctx, design, onClose }) {
  const [file, setFile] = useState(null); // { name, kind, bytes, design, summary }
  const [jacq, setJacq] = useState(0); // the jacquard; picked here only for an EP that doesn't say
  const [newLayout, setNewLayout] = useState(false); // a 960 file with the new hook layout
  const [err, setErr] = useState('');
  const [remarks, setRemarks] = useState('');
  const [voice, setVoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const n = nextVersion(ctx.designData.files, design.id);
  const tr = trOf(ctx);

  async function pick(f) {
    setErr('');
    setFile(null);
    setJacq(0);
    setNewLayout(false);
    if (!f) return;
    if (f.size > MAX_FILE) return setErr(tr('That file is bigger than 25 MB.'));
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const kind = kindOf(bytes, f.name);
      const d = readDesign(bytes, f.name);
      setFile({ name: f.name, kind, bytes, design: d, summary: summarize(d) });
      setJacq(d.raw ? d.jacquard || 0 : d.jacquard || 1408);
      setNewLayout(looksNew960(d));
    } catch (e) {
      setErr(loomFileError(e));
    }
  }

  async function save() {
    if (!file || busy) return;
    if (!jacq) return setErr(tr('Pick the jacquard this EP is for.'));
    setBusy(true);
    let id;
    try {
      id = await saveVersionFile(ctx, design, { n, kind: file.kind, name: file.name, bytes: file.bytes, summary: file.summary, remarks: remarks.trim(), jacquard: jacq, layout: jacq === 960 && newLayout ? NEW_LAYOUT : '' });
    } catch (e) {
      setBusy(false);
      return setErr(tr('Not saved:') + ' ' + (e && e.code ? fileErrorText(e) : errorText(e)));
    }
    ctx.toast(tr('Version {n} saved.', { n }));
    onClose();
    if (voice) saveVoice(ctx, design, id, voice).catch((e) => ctx.toast(tr('The voice note did not go:') + ' ' + fileErrorText(e)));
  }

  const s = file && file.summary;
  return (
    <Sheet title={tr('Version {n} of {no}', { n, no: design.no })} onClose={busy ? null : onClose}>
      <p class="small muted">{tr('The full saree file from Texcelle: a BMP (960, 1056 or 1440 wide for the 1408 jacquard) or the EP file.')}</p>
      <label class="btn alt" style="display:block;text-align:center">
        📁 {tr(file ? 'Pick another file' : 'Pick the file')}
        <input type="file" accept=".bmp,.ep,.EP,image/bmp" style="display:none" onChange={(e) => { pick(e.target.files && e.target.files[0]); e.target.value = ''; }} />
      </label>
      {err && <div class="warn small" style="margin-top:10px">{err}</div>}
      {s && (
        <div class="card" style="margin-top:12px">
          <div class="pl"><span>{tr('File')}</span><b>{file.name}</b></div>
          <div class="pl"><span>{tr('Picks')}</span><b>{s.picks}</b></div>
          {s.raw ? (
            <>
              <div class="f" style="margin-top:8px">{tr('Jacquard')}</div>
              <div class="chips">
                {JACQUARDS.map((j) => <button key={j} class={jacq === j ? 'on' : ''} onClick={() => { setJacq(j); setErr(''); }}>{j}</button>)}
              </div>
              <p class="small muted">{tr("This EP is kept and copied to the pendrive as it is. There's no picture of it here.")}</p>
            </>
          ) : (
            <>
              <div class="pl"><span>{tr('Jacquard')}</span><b>{jacq}</b></div>
              <div class="pl"><span>{tr('Hooks used')}</span><b>{s.hooks ? tr('{a} to {b}', { a: s.firstHook, b: s.lastHook }) : tr('None')}</b></div>
              <div class="pl"><span>{tr('Repeat')}</span><b>{s.repeat ? tr('{n} picks', { n: s.repeat }) : tr('No repeat')}</b></div>
              {jacq === 1408 && <div class="pl"><span>{tr('Feeders')}</span><Feeders text={s.feeders.join(',')} tr={tr} /></div>}
              {jacq === 960 && <p class="small muted">{tr('The 960 loom takes this BMP from the pendrive, black and white.')}</p>}
              {jacq === 1056 && <p class="small muted">{tr('The loom takes EP. Until the EP for {n} jacquards can be made here, upload the EP file too, as the next version, to send it to looms.', { n: jacq })}</p>}
              <Preview design={file.design} layout={jacq === 960 && newLayout ? NEW_LAYOUT : ''} tr={tr} />
            </>
          )}
          {jacq === 960 && (
            <label class="loomtick">
              <input type="checkbox" checked={newLayout} onChange={(e) => setNewLayout(e.target.checked)} />
              <span class="grow">{tr('New hook layout file')} <span class="small muted">({tr('goes only to looms ticked for the new layout')})</span></span>
            </label>
          )}
        </div>
      )}
      <label class="f" style="margin-top:12px">{tr('Remarks')} <span class="muted">({tr('what changed, for the workers')})</span>
        <textarea rows="3" value={remarks} onInput={(e) => setRemarks(e.target.value)} />
      </label>
      <div class="f" style="margin-bottom:6px">{tr('Voice note')} <span class="muted">({tr('if you want')})</span></div>
      <VoiceRec t={ctx.t} voice={voice} onVoice={setVoice} />
      <button class="btn" style="margin-top:14px" disabled={!file || busy} onClick={save}>{busy ? tr('Saving…') : tr('Save version {n}', { n })}</button>
    </Sheet>
  );
}

// Saves a new version: the record, then its file to Google Drive. Returns the version's id; on a
// failure the half-made version is taken out and the error is thrown.
async function saveVersionFile(ctx, design, { n, kind, name, bytes, summary: s, remarks, jacquard, layout }) {
  const email = ctx.access.email;
  const r = designStore.addVersion(design, { n, kind, name, size: bytes.length, summary: s, remarks, email, jacquard, layout }, ctx.name);
  const version = { id: r.id, n, kind, name, picks: s.picks, hooks: s.hooks, feeders: s.feeders.join(','), jacquard, ...(layout ? { layout } : {}) };
  try {
    await r.done;
    const kept = await files.put(ctx.drive, {
      kind: 'designFile',
      path: P('designFiles', r.id),
      folders: ['Designs', loomName(design.no)],
      name: cleanNo(design.no) + ' v' + n + (kind === 'ep' ? '.EP' : '.bmp'),
      mime: kind === 'ep' ? 'application/octet-stream' : 'image/bmp',
      blob: new Blob([bytes]),
    });
    await designStore.versionKept(design, version, kept, email);
  } catch (e) {
    designStore.dropVersion(version).catch(() => {});
    throw e;
  }
  return r.id;
}

// ---- Changing a 960 file to the new hook layout: a new version, the old one stays ----

function ConvertSheet({ ctx, design, v, onClose }) {
  const [st, setSt] = useState({ step: 'reading' }); // reading | bad | ready | saving
  const tr = trOf(ctx);
  const [remarks, setRemarks] = useState(() => tr('Changed to the new hook layout from v{n}.', { n: v.n }));
  const n = nextVersion(ctx.designData.files, design.id);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const d = readDesign(await openVersion(ctx, v), v.name);
        const check = checkOld960(d);
        if (!check.ok) return live && setSt({ step: 'bad', problems: check.problems });
        const out = toNew960(d);
        const bytes = writeBmp(out);
        live && setSt({ step: 'ready', out, bytes, summary: summarize(out) });
      } catch (e) {
        live && setSt({ step: 'bad', problems: [e && e.code ? fileErrorText(e) : e && e.name === 'LoomFileError' ? loomFileError(e) : errorText(e)] });
      }
    })();
    return () => { live = false; };
  }, [v.id]);

  async function save() {
    if (st.step !== 'ready') return;
    const ready = st;
    setSt({ ...ready, step: 'saving' });
    try {
      await saveVersionFile(ctx, design, { n, kind: 'bmp', name: cleanNo(design.no) + ' v' + n + ' new layout.bmp', bytes: ready.bytes, summary: ready.summary, remarks: remarks.trim(), jacquard: 960, layout: NEW_LAYOUT });
    } catch (e) {
      setSt(ready);
      return ctx.toast(tr('Not saved:') + ' ' + (e && e.code ? fileErrorText(e) : errorText(e)));
    }
    ctx.toast(tr('Version {n} saved with the new hook layout.', { n }));
    onClose();
  }

  return (
    <Sheet title={tr('New hook layout') + ': ' + design.no + ' v' + v.n} onClose={st.step === 'saving' ? null : onClose}>
      <p class="small muted">{tr('The hooks move to the new 960 layout, and the 5-pick signal is added at the end of the saree. The picks stay as they are. v{old} is kept, and the changed file is saved as v{n}.', { old: v.n, n })}</p>
      {st.step === 'reading' && <p class="small">⏳ {tr('Opening and checking the file…')}</p>}
      {st.step === 'bad' && (
        <div class="warn small">
          <b>{tr("This file can't be changed.")}</b>
          {st.problems.map((p) => <div key={p}>• {p}</div>)}
        </div>
      )}
      {(st.step === 'ready' || st.step === 'saving') && (
        <>
          <div class="card">
            <div class="pl"><span>{tr('Picks')}</span><b>{st.out.picks}</b></div>
            <div class="pl"><span>{tr('Over-pick')}</span><b>{tr('hooks {a} and {b}', { a: 1, b: 949 })}</b></div>
            <div class="pl"><span>{tr('Signal')}</span><b>{tr('hooks {a} and {b}', { a: 11, b: 959 })}</b></div>
            <div class="pl"><span>{tr('End signal')}</span><b>{tr('last {n} picks, hooks 11 and 959', { n: END_SIGNAL })}</b></div>
            <div class="pl"><span>{tr('Empty')}</span><b>2, 3, 950, 951</b></div>
          </div>
          <Preview design={st.out} layout={NEW_LAYOUT} tr={tr} />
          <label class="f" style="margin-top:12px">{tr('Remarks')}
            <textarea rows="2" value={remarks} onInput={(e) => setRemarks(e.target.value)} />
          </label>
          <button class="btn" style="margin-top:12px" disabled={st.step === 'saving'} onClick={save}>{st.step === 'saving' ? tr('Saving…') : tr('Save as version {n}', { n })}</button>
        </>
      )}
    </Sheet>
  );
}

async function saveVoice(ctx, design, versionId, voice) {
  const email = ctx.access.email;
  await designStore.audioSending(versionId, email);
  try {
    const ext = /mp4/.test(voice.mime) ? '.m4a' : /ogg/.test(voice.mime) ? '.ogg' : '.webm';
    const kept = await files.put(ctx.drive, { kind: 'designAudio', path: P('designFiles', versionId), folders: ['Designs', loomName(design.no)], name: cleanNo(design.no) + ' voice' + ext, mime: voice.mime, blob: voice.blob });
    await designStore.audioKept(versionId, kept, voice.mime, email);
  } catch (e) {
    designStore.audioRemove(versionId).catch(() => {});
    throw e;
  }
}

// ---- One version in the design's history ----

function VersionRow({ ctx, design, v, latest, onSend }) {
  const canEdit = ctx.can('sal_design', 'edit');
  const canAdd = ctx.can('sal_design', 'add');
  const [busy, setBusy] = useState('');
  const [preview, setPreview] = useState(null);
  const [audio, setAudio] = useState('');
  const [editRemarks, setEditRemarks] = useState(null);
  const [voice, setVoice] = useState(null);
  const [convert, setConvert] = useState(false);
  const tr = trOf(ctx);
  const ready = v.file && v.file.state === 'kept';
  useEffect(() => () => audio && URL.revokeObjectURL(audio), [audio]);

  async function doIt(key, fn) {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      ctx.toast(e && e.code ? fileErrorText(e) : e && e.name === 'LoomFileError' ? loomFileError(e) : errorText(e));
    }
    setBusy('');
  }
  const showPreview = () => doIt('preview', async () => setPreview(readDesign(await openVersion(ctx, v), v.name)));
  const play = () =>
    doIt('audio', async () => {
      const f = await files.open(ctx.drive, { kind: 'designAudio', path: P('designFiles', v.id), id: v.audio.id, size: v.audio.size });
      let mime = v.audio.mime || f.blob.type || 'audio/webm';
      if (!/^audio\//.test(mime)) mime = 'audio/webm';
      setAudio(URL.createObjectURL(base64Blob(f.blob, mime)));
    });
  const addVoice = () =>
    doIt('voice', async () => {
      await saveVoice(ctx, design, v.id, voice);
      setVoice(null);
      ctx.toast(tr('Voice note saved.'));
    });

  return (
    <div class={'vrow' + (latest ? ' latest' : '')}>
      <div class="vhead">
        <b>v{v.n}</b>
        {latest && <span class="pill good">{tr('Latest')}</span>}
        <span class="grow small muted">{v.name}</span>
      </div>
      <div class="small">
        {tr('{n} jacquard', { n: jacqOf(v) })} · {tr('{n} picks', { n: v.picks })} · {v.kind === 'ep' ? 'EP' : 'BMP'}{isNew(v) && <> · <b>{tr('New hook layout')}</b></>}{jacqOf(v) === 1408 && <> · <Feeders text={v.feeders} tr={tr} /></>}
      </div>
      <div class="small muted">{v.by} · {when(v.at)}</div>
      {!ready && <p class="small warn" style="margin:6px 0">{v.file && v.file.state === 'sending' ? '⏳ ' + tr('The file is still going to Google Drive.') : tr('No file.')}</p>}
      {editRemarks === null ? (
        v.remarks ? <p class="vremarks">💬 {v.remarks}</p> : null
      ) : (
        <div>
          <textarea rows="3" value={editRemarks} onInput={(e) => setEditRemarks(e.target.value)} />
          <button class="btn small" onClick={() => { run(designStore.editRemarks(v, editRemarks.trim(), design.no, ctx.name), ctx.toast, tr('Remarks saved.')); setEditRemarks(null); }}>{tr('Save remarks')}</button>
        </div>
      )}
      {audio && <Voice t={ctx.t} src={audio} autoplay />}
      <div class="chips wrap vbtns">
        {ready && canBmp(v) && <button disabled={!!busy} onClick={showPreview}>{busy === 'preview' ? '…' : '👁️ ' + tr('Preview')}</button>}
        {ready && canBmp(v) && <button disabled={!!busy} onClick={() => doIt('bmp', () => exportVersion(ctx, design, v, 'bmp'))}>{busy === 'bmp' ? '…' : '⬇️ BMP'}</button>}
        {ready && canEp(v) && <button disabled={!!busy} onClick={() => doIt('ep', () => exportVersion(ctx, design, v, 'ep'))}>{busy === 'ep' ? '…' : '⬇️ EP'}</button>}
        {v.audio && v.audio.state === 'kept' && !audio && <button disabled={!!busy} onClick={play}>{busy === 'audio' ? '…' : '▶ ' + tr('Voice note')}</button>}
        {canEdit && editRemarks === null && <button onClick={() => setEditRemarks(v.remarks || '')}>✏️ {tr('Remarks')}</button>}
        {ready && canSend(v) && design.kind !== 'test' && ctx.can('sal_design', 'add') && <button class="on" onClick={() => onSend(v)}>📤 {tr('Send to looms')}</button>}
        {ready && v.kind === 'bmp' && jacqOf(v) === 960 && !isNew(v) && canAdd && <button onClick={() => setConvert(true)}>🔀 {tr('New hook layout')}</button>}
      </div>
      {convert && <ConvertSheet ctx={ctx} design={design} v={v} onClose={() => setConvert(false)} />}
      {canAdd && !(v.audio && v.audio.state) && (
        <details class="small">
          <summary>🎤 {tr('Add a voice note')}</summary>
          <VoiceRec t={ctx.t} voice={voice} onVoice={setVoice} />
          {voice && <button class="btn small" disabled={busy === 'voice'} onClick={addVoice}>{busy === 'voice' ? tr('Saving…') : tr('Save the voice note')}</button>}
        </details>
      )}
      {preview && (
        <Sheet title={design.no + ' v' + v.n} onClose={() => setPreview(null)}>
          <Preview design={preview} layout={v.layout} tr={tr} />
        </Sheet>
      )}
    </div>
  );
}

const base64Blob = (blob, mime) => (blob.type === mime ? blob : new Blob([blob], { type: mime }));

// ---- Sending a version to looms ----

function SendSheet({ ctx, design, version, looms, onClose }) {
  const now = useMemo(() => loomDesigns(ctx.designData.jobs), [ctx.designData.jobs]);
  const libById = useMemo(() => Object.fromEntries(ctx.designData.lib.map((d) => [d.id, d])), [ctx.designData.lib]);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const toggle = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : picked.concat(id));
  const vj = jacqOf(version);
  const tr = trOf(ctx);

  const ticked = looms.filter((m) => picked.includes(m.id) && fitsLoom(m, version)).length;

  async function send() {
    if (!ticked || busy) return;
    setBusy(true);
    const machines = looms.filter((m) => picked.includes(m.id) && fitsLoom(m, version));
    const r = designStore.assign(design, version, machines, ctx.designData.jobs, ctx.access.email, ctx.name);
    try {
      await r.done;
    } catch (e) {
      setBusy(false);
      return ctx.toast(errorText(e));
    }
    onClose();
    try {
      const x = await files.designAssign(ctx.drive, r.ids);
      ctx.toast(tr('Sent to {looms}.', { looms: count(tr, machines.length, '{n} loom', '{n} looms') }) + ' ' + (x.rang ? tr('Phones told: {n}.', { n: x.rang }) : tr('No worker phone to tell yet.')));
    } catch (e) {
      ctx.toast(tr('Sent, but the notification did not go:') + ' ' + fileErrorText(e));
    }
  }

  return (
    <Sheet title={tr('Send {no}', { no: design.no + ' v' + version.n })} onClose={busy ? null : onClose}>
      <p class="small muted">{tr('Tick the looms. Their workers get a notification to download it to the pendrive, load it and send a photo, which the supervisor approves. This is a {n} jacquard file, so only {n} looms can be ticked.', { n: vj })}{vj === 960 && ' ' + tr(isNew(version) ? 'It has the new hook layout, so only looms ticked for the new layout.' : 'It has the old hook layout, so only looms not ticked for the new layout.')}</p>
      {looms.map((m) => {
        const x = now[m.id] || {};
        const cur = x.current;
        const on = cur && cur.designId === design.id && cur.versionId === version.id;
        const fits = fitsLoom(m, version);
        return (
          <label class={'loomtick' + (fits ? '' : ' muted')} key={m.id}>
            <input type="checkbox" disabled={!fits} checked={fits && picked.includes(m.id)} onChange={() => toggle(m.id)} />
            <b>{m.name}</b>
            <span class="grow small muted">
              {!fits && unfitText(m, version, tr)}
              {cur ? (libById[cur.designId] ? libById[cur.designId].no : cur.designNo) + ' v' + cur.n : tr('No design yet')}
              {on ? ' · ' + tr('already on it') : ''}
              {x.pending ? ' · ⏳ ' + tr('{design} waiting (will be replaced)', { design: x.pending.designNo + ' v' + x.pending.n }) : ''}
            </span>
          </label>
        );
      })}
      <button class="btn" style="margin-top:12px" disabled={!ticked || busy} onClick={send}>
        {busy ? tr('Sending…') : ticked ? tr('Send to {looms}', { looms: count(tr, ticked, '{n} loom', '{n} looms') }) : tr('Tick the looms')}
      </button>
    </Sheet>
  );
}

// ---- Breakdowns and faults for the run history (read only when a design is open) ----

function useOptionalCol(name) {
  const [st, setSt] = useState({ ready: false, items: [] });
  useEffect(() => sal.watchCol([name], setSt), []);
  return st.error ? [] : st.items;
}

function RunHistory({ ctx, design }) {
  const breakdowns = useOptionalCol('breakdowns');
  const faults = useOptionalCol('faults');
  const rows = useMemo(
    () => runHistory({ jobs: ctx.designData.jobs, designId: design.id, days: ctx.data.days || {}, breakdowns, faults, today: ctx.today }),
    [ctx.designData.jobs, design.id, ctx.data.days, breakdowns, faults, ctx.today],
  );
  const tr = trOf(ctx);
  if (!rows.length) return <p class="small muted">{tr('Not woven on a loom yet.')}</p>;
  return (
    <table class="ctable">
      <thead><tr><th>{tr('Loom')}</th><th>{tr('From')}</th><th class="num">{tr('Meters')}</th><th class="num">{tr('Repairs')}</th><th class="num">{tr('Faults')}</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.job.id}>
            <td>{r.machineName} <span class="small muted">v{r.n}</span></td>
            <td class="small">{shortDate(r.from)}{r.running ? ' · ' + tr('now') : ' → ' + shortDate(r.to)}</td>
            <td class="num">{r.meters}</td>
            <td class="num">{r.repairs}</td>
            <td class="num">{r.faults}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---- One design ----

function DesignDetail({ ctx, id, looms, onEdit, onClose }) {
  const d = ctx.designData.lib.find((x) => x.id === id);
  const [upload, setUpload] = useState(false);
  const [send, setSend] = useState(null);
  const [photo, setPhoto] = useState('');
  const [opening, setOpening] = useState(false);
  const [armed, setArmed] = useState(false);
  const [preview, setPreview] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [big, setBig] = useState(false);
  useEffect(() => () => photo && URL.revokeObjectURL(photo), [photo]);
  const versions = useMemo(() => versionsOf(ctx.designData.files, id), [ctx.designData.files, id]);
  const now = useMemo(() => loomDesigns(ctx.designData.jobs), [ctx.designData.jobs]);
  if (!d) return null;
  const test = d.kind === 'test';
  const canEdit = ctx.can('sal_design', 'edit');
  const canAdd = ctx.can('sal_design', 'add');
  const latestId = d.latest && d.latest.id;
  const latest = versions.find((v) => v.id === latestId);
  const quality = (ctx.designNames || {})[d.quality];
  const tr = trOf(ctx);
  const onLooms = looms.filter((m) => now[m.id] && now[m.id].current && now[m.id].current.designId === d.id);
  const waiting = looms.filter((m) => now[m.id] && now[m.id].pending && now[m.id].pending.designId === d.id);
  const loomName2 = (mid) => (looms.find((m) => m.id === mid) || {}).name || '?';

  async function openPhoto() {
    setOpening(true);
    try {
      const f = await files.open(ctx.drive, { kind: 'designPhoto', path: P('designLib', d.id), id: d.photo.id, size: d.photo.size });
      setPhoto(URL.createObjectURL(f.blob));
    } catch (e) {
      ctx.toast(fileErrorText(e));
    }
    setOpening(false);
  }
  async function newPhoto(file) {
    if (!file) return;
    const email = ctx.access.email;
    try {
      const blob = await shrinkPhoto(file);
      await designStore.photoSending(d.id, email);
      const kept = await files.put(ctx.drive, { kind: 'designPhoto', path: P('designLib', d.id), folders: ['Designs', loomName(d.no)], name: cleanNo(d.no) + ' saree.jpg', mime: 'image/jpeg', blob });
      await designStore.photoKept(d.id, kept, email);
      ctx.toast(tr('Photo saved.'));
    } catch (e) {
      ctx.toast(e && e.code ? fileErrorText(e) : errorText(e));
    }
  }
  async function loadPreview() {
    if (!latest) return;
    setOpening(true);
    try {
      setPreview(readDesign(await openVersion(ctx, latest), latest.name));
    } catch (e) {
      ctx.toast(e && e.code ? fileErrorText(e) : loomFileError(e));
    }
    setOpening(false);
  }
  function remove() {
    if (!armed) return setArmed(true);
    const kept = versions.filter((v) => v.file && v.file.state === 'kept');
    designStore
      .deleteDesign(d, versions, ctx.name)
      .then(() => {
        ctx.toast(tr('{no} deleted.', { no: d.no }));
        for (const v of kept) {
          files.bin(ctx.drive, { kind: 'designFile', path: P('designFiles', v.id), id: v.file.id }).catch(() => {});
          if (v.audio && v.audio.id) files.bin(ctx.drive, { kind: 'designAudio', path: P('designFiles', v.id), id: v.audio.id }).catch(() => {});
        }
        if (d.photo && d.photo.id) files.bin(ctx.drive, { kind: 'designPhoto', path: P('designLib', d.id), id: d.photo.id }).catch(() => {});
      })
      .catch((e) => ctx.toast(errorText(e)));
    onClose();
  }
  const shown = showAll ? versions : versions.slice(0, 3);

  return (
    <Sheet title={(test ? '🧪 ' : '🎨 ') + d.no} onClose={onClose}>
      <div class="card">
        {d.name && <div class="pl"><span>{tr(test ? 'Tests' : 'Name')}</span><b>{d.name}</b></div>}
        {!test && <div class="pl"><span>{tr('Quality')}</span><b>{quality ? quality.name : <span class="muted">{tr('Not set')}</span>}</b></div>}
        {d.party && <div class="pl"><span>{tr('Party')}</span><b>{d.party}</b></div>}
        {d.border && <div class="pl"><span>{tr('Border')}</span><b>{d.border}</b></div>}
        {d.colours && <div class="pl"><span>{tr('Colours')}</span><b>{d.colours}</b></div>}
        {!test && <div class="pl"><span>{tr('Status')}</span><StatusPill status={d.status} tr={tr} /></div>}
        {test && <div class="pl"><span>{tr('On looms')}</span><b>{(d.machines || []).map(loomName2).join(', ')}</b></div>}
        {latest && <div class="pl"><span>{tr('Latest file')}</span><b>v{latest.n} · {tr('{n} picks', { n: latest.picks })}</b></div>}
        {latest && <div class="pl"><span>{tr('Jacquard')}</span><b>{jacqOf(latest)}{isNew(latest) ? ' · ' + tr('new hook layout') : ''}</b></div>}
        {latest && jacqOf(latest) === 1408 && <div class="pl"><span>{tr('Feeders')}</span><Feeders text={latest.feeders} tr={tr} /></div>}
        <div class="small muted" style="margin-top:6px">{tr('Added by {name}', { name: d.by })} · {when(d.at)}</div>
        {canEdit && <button class="btn alt small" style="margin-top:10px" onClick={() => onEdit(d)}>{tr('Change details')}</button>}
      </div>

      {!test && canEdit && (
        <div class="chips wrap">
          {STATUSES.map((s) => (
            <button key={s.id} class={(d.status || 'new') === s.id ? 'on' : ''} onClick={() => run(designStore.setStatus(d, s.id, ctx.name), ctx.toast)}>{s.icon} {tr(s.name)}</button>
          ))}
        </div>
      )}

      {!test && (
        <div class="card">
          <h3 class="h3">{tr('On the looms')}</h3>
          {!onLooms.length && !waiting.length && <p class="small muted">{tr('Not on a loom now.')}</p>}
          {onLooms.map((m) => {
            const j = now[m.id].current;
            return <div class="pl" key={m.id}><span>{m.name}</span><b>v{j.n}{isOld(j, d) ? ' ⚠️ ' + tr('old version') : ''}</b></div>;
          })}
          {waiting.map((m) => <div class="pl" key={'w' + m.id}><span>{m.name}</span><b class="small">⏳ {tr('v{n} waiting to load', { n: now[m.id].pending.n })}</b></div>)}
        </div>
      )}

      <div class="card">
        <h3 class="h3">{tr(test ? 'The file' : 'Woven saree and the file')}</h3>
        <div class="dside">
          {!test && (
            <div>
              {photo ? <img class="dphoto" src={photo} alt="Woven saree" onClick={() => setBig(true)} /> : null}
              {!photo && d.photo && d.photo.state === 'kept' && <button class="btn alt small" disabled={opening} onClick={openPhoto}>📷 {tr('Saree photo')}</button>}
              {!photo && !(d.photo && d.photo.state === 'kept') && <p class="small muted">{tr('No saree photo yet.')}</p>}
              {canAdd && (
                <label class="btn alt small" style="display:block;text-align:center;margin-top:6px">
                  📷 {tr(d.photo ? 'New photo' : 'Add photo')}
                  <input type="file" accept="image/*" style="display:none" onChange={(e) => { newPhoto(e.target.files && e.target.files[0]); e.target.value = ''; }} />
                </label>
              )}
            </div>
          )}
          <div>
            {preview ? <Preview design={preview} layout={latest && latest.layout} tr={tr} /> : latest && !canBmp(latest) ? <p class="small muted">{tr('This EP has no picture here.')}</p> : latest ? <button class="btn alt small" disabled={opening} onClick={loadPreview}>👁️ {tr('Preview the file')}</button> : <p class="small muted">{tr('No file yet.')}</p>}
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="h3">{tr('Versions')} {versions.length ? <span class="small muted">({versions.length})</span> : null}</h3>
        {!versions.length && <p class="small muted">{tr('No file yet. Add the full saree file.')}</p>}
        {shown.map((v) => (
          <VersionRow key={v.id} ctx={ctx} design={d} v={v} latest={v.id === latestId} onSend={setSend} />
        ))}
        {versions.length > 3 && !showAll && <button class="linkbtn" onClick={() => setShowAll(true)}>{tr('Show all {n} versions', { n: versions.length })}</button>}
        {canAdd && <button class="btn" style="margin-top:10px" onClick={() => setUpload(true)}>＋ {tr(versions.length ? 'Add a changed file (new version)' : 'Add the file')}</button>}
      </div>

      {!test && (
        <div class="card">
          <h3 class="h3">{tr('Run history')}</h3>
          <RunHistory ctx={ctx} design={d} />
        </div>
      )}

      {ctx.can('sal_design', 'delete') && (
        <button class="btn alt danger" style="margin-top:4px" onClick={remove}>{armed ? tr('Tap again to delete {no} and its files', { no: d.no }) : tr(test ? 'Delete this test file' : 'Delete this design')}</button>
      )}

      {upload && <VersionUpload ctx={ctx} design={d} onClose={() => setUpload(false)} />}
      {send && <SendSheet ctx={ctx} design={d} version={send} looms={looms} onClose={() => setSend(null)} />}
      {big && <PhotoViewer src={photo} onClose={() => setBig(false)} />}
    </Sheet>
  );
}

// ---- The board: which design runs on which loom ----

function LoomBoard({ ctx, looms, onOpen }) {
  const now = useMemo(() => loomDesigns(ctx.designData.jobs), [ctx.designData.jobs]);
  const libById = useMemo(() => Object.fromEntries(ctx.designData.lib.map((d) => [d.id, d])), [ctx.designData.lib]);
  const tests = ctx.designData.lib.filter((d) => d.kind === 'test');
  const [view, setView] = useState('');
  // A loom whose sheet quality is about to be set: its change shows first.
  const [askQ, setAskQ] = useState('');
  useEffect(() => () => view && URL.revokeObjectURL(view), [view]);
  const canSheet = ctx.can('sal_sheet', 'edit');
  const designs = ctx.designNames || {};
  const tr = trOf(ctx);

  async function openLoaded(j) {
    try {
      const f = await files.open(ctx.drive, { kind: 'designJob', path: P('designJobs', j.id), id: j.photo.id, size: j.photo.size });
      setView(URL.createObjectURL(f.blob));
    } catch (e) {
      ctx.toast(fileErrorText(e));
    }
  }
  function cancel(j) {
    run(designStore.cancelJob(j, ctx.name), ctx.toast, tr('Sending {design} to {loom} cancelled.', { design: j.designNo, loom: j.machineName }));
  }
  async function check(j, ok) {
    try {
      await designStore.checkJob(j, ok, ctx.access.email, ctx.name);
    } catch (e) {
      return ctx.toast(errorText(e));
    }
    const said = ok ? tr('{design} approved on {loom}.', { design: j.designNo, loom: j.machineName }) : tr('{loom} asked to load {design} again.', { design: j.designNo, loom: j.machineName });
    try {
      await files.designChecked(ctx.drive, j.id);
      ctx.toast(said);
    } catch (e) {
      ctx.toast(said + ' ' + tr('The phones were not told:') + ' ' + fileErrorText(e));
    }
  }
  function setQuality(m, d, j) {
    const from = istDay(j.loadedAt);
    const machine = ctx.data.machines[m.id];
    const qname = (designs[d.quality] || {}).name || '';
    run(sal.setMachineDesign(machine, d.quality, from, qname, ctx.name), ctx.toast, tr('{design} on {loom} from {date}.', { design: qname, loom: m.name, date: shortDate(from) }));
  }

  const sent = looms.filter((m) => now[m.id] && now[m.id].pending).length;
  return (
    <>
      <p class="small muted" style="margin:0 0 10px">{count(tr, looms.length, '{n} loom', '{n} looms')}{sent ? ' · ' + tr('{n} waiting to load', { n: sent }) : ''}</p>
      {looms.map((m) => {
        const x = now[m.id] || {};
        const cur = x.current;
        const d = cur && libById[cur.designId];
        const pend = x.pending;
        const mt = tests.filter((t) => (t.machines || []).includes(m.id));
        const sheetQ = designOn(ctx.data.machines[m.id], ctx.today);
        const wrongQ = canSheet && d && d.quality && sheetQ !== d.quality && designs[d.quality];
        return (
          <div class="card loomcard" key={m.id}>
            <div class="vhead">
              <b class="loomname">{m.name}</b>
              <span class="small muted">{m.jacquard ? tr('{n} jacquard', { n: m.jacquard }) : ''}{m.newLayout ? ' · ' + tr('new hook layout') : ''} · {pendriveAs(m).toUpperCase()}</span>
              <span class="grow" />
              {cur ? (
                <button class="linkbtn" onClick={() => d && onOpen(d.id)}>
                  🎨 {d ? d.no : cur.designNo} v{cur.n}{d && isOld(cur, d) ? ' ⚠️' : ''} ›
                </button>
              ) : (
                <span class="small muted">{tr('No design yet')}</span>
              )}
            </div>
            {cur && (
              <div class="small muted">
                {tr('Loaded {when} by {name}', { when: when(cur.loadedAt), name: cur.loadedBy })}
                {cur.photo && cur.photo.id && <> · <button class="linkbtn" style="padding:0" onClick={() => openLoaded(cur)}>📷 {tr('photo')}</button></>}
              </div>
            )}
            {d && isOld(cur, d) && <p class="small warn" style="margin:6px 0">{tr('Older than the latest v{n}.', { n: d.latest.n })}</p>}
            {wrongQ && (askQ !== m.id ? (
              <button class="linkbtn" style="padding:4px 0" onClick={() => setAskQ(m.id)}>
                {tr('Sheet quality: {now}. Set {design} from {date}', { now: (designs[sheetQ] || {}).name || tr('not set'), design: designs[d.quality].name, date: shortDate(istDay(cur.loadedAt)) })} ›
              </button>
            ) : (
              <div>
                <DesignChangeNote ctx={ctx} machine={ctx.data.machines[m.id]} designId={d.quality} from={istDay(cur.loadedAt)} />
                <div class="row" style="gap:8px">
                  <button class="btn small" onClick={() => { setAskQ(''); setQuality(m, d, cur); }}>{tr('Set it')}</button>
                  <button class="btn small alt" onClick={() => setAskQ('')}>{tr('Back')}</button>
                </div>
              </div>
            ))}
            {pend && (
              <div class="pendrow">
                {pend.state === 'checking' ? (
                  <span class="grow small">
                    📷 {tr('{design} loaded {when} by {name}, waiting for the supervisor', { design: pend.designNo + ' v' + pend.n, when: when(pend.loadedAt), name: pend.loadedBy })}
                    {pend.photo && pend.photo.id && <> · <button class="linkbtn" style="padding:0" onClick={() => openLoaded(pend)}>{tr('see photo')}</button></>}
                  </span>
                ) : (
                  <span class="grow small">⏳ {tr('{design} sent {when}, not loaded yet', { design: pend.designNo + ' v' + pend.n, when: when(pend.at) })}{pend.redoBy ? ' (' + tr('{name} asked to load it again', { name: pend.redoBy }) + ')' : ''}</span>
                )}
                {ctx.can('sal_design', 'add') && <button class="xbtn" aria-label="Cancel sending" onClick={() => cancel(pend)}>✕</button>}
              </div>
            )}
            {pend && pend.state === 'checking' && ctx.can('sal_design', 'edit') && (
              <div class="mediarow" style="margin-top:6px">
                <button class="btn" onClick={() => check(pend, true)}>✅ {tr('Approve')}</button>
                <button class="btn alt" onClick={() => check(pend, false)}>↩️ {tr('Load again')}</button>
              </div>
            )}
            {mt.length > 0 && <div class="small muted">🧪 {tr('Test files')}: {mt.map((x) => x.no).join(', ')}</div>}
          </div>
        );
      })}
      {view && <PhotoViewer src={view} onClose={() => setView('')} />}
    </>
  );
}

// ---- The list of designs (or test files) with the search ----

function DesignList({ ctx, kind, looms, onOpen, onNew }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const now = useMemo(() => loomDesigns(ctx.designData.jobs), [ctx.designData.jobs]);
  const list = useMemo(() => searchDesigns(ctx.designData.lib, q, { kind, status }, ctx.designNames || {}), [ctx.designData.lib, q, kind, status, ctx.designNames]);
  const running = (id) => looms.filter((m) => now[m.id] && now[m.id].current && now[m.id].current.designId === id).length;
  const test = kind === 'test';
  const tr = trOf(ctx);
  const loomName2 = (mid) => (looms.find((m) => m.id === mid) || {}).name || '?';
  return (
    <>
      {ctx.can('sal_design', 'add') && <button class="btn" style="margin-bottom:12px" onClick={onNew}>＋ {tr(test ? 'New test file' : 'New design')}</button>}
      <input class="search" type="search" placeholder={tr(test ? 'Search test files' : 'Search: design no., quality, party, border, colour')} value={q} onInput={(e) => setQ(e.target.value)} />
      {!test && (
        <div class="chips wrap" style="margin-top:8px">
          <button class={!status ? 'on' : ''} onClick={() => setStatus('')}>{tr('All')}</button>
          {STATUSES.map((s) => <button key={s.id} class={status === s.id ? 'on' : ''} onClick={() => setStatus(s.id)}>{s.icon} {tr(s.name)}</button>)}
        </div>
      )}
      {!list.length && <p class="small muted">{tr(q || status ? 'Nothing matches.' : test ? 'No test files yet.' : 'No designs yet.')}</p>}
      <div class="card" style={list.length ? '' : 'display:none'}>
        {list.map((d) => {
          const n = running(d.id);
          const qn = (ctx.designNames || {})[d.quality];
          return (
            <button class="linkrow drow" key={d.id} onClick={() => onOpen(d.id)}>
              <span class="dcol">
                <b>{d.no}</b>{d.name ? <span class="muted"> · {d.name}</span> : null}
                <span class="small muted">
                  {test
                    ? tr('Looms') + ': ' + (d.machines || []).map(loomName2).join(', ')
                    : [qn && qn.name, d.party, d.latest ? 'v' + d.latest.n : tr('no file yet'), n ? '🏭 ' + count(tr, n, '{n} loom', '{n} looms') : ''].filter(Boolean).join(' · ')}
                </span>
              </span>
              {!test && <StatusPill status={d.status} tr={tr} />}
            </button>
          );
        })}
      </div>
    </>
  );
}

// ---- The tab ----

export function DesignsView({ ctx }) {
  const looms = useLooms(ctx);
  const [part, setPart] = useState('looms');
  const [open, setOpen] = useState('');
  const [form, setForm] = useState(null); // { design } or { kind }
  const tr = trOf(ctx);
  if (ctx.designData.error) {
    return (
      <div class="page">
        <div class="card">{tr("The design library can't be read yet. The owner taps Update safety rules in P&L › Setup.")}</div>
      </div>
    );
  }
  return (
    <div class="page">
      <div class="seg">
        {[['looms', '🏭', 'Looms'], ['designs', '🎨', 'Designs'], ['tests', '🧪', 'Test files']].map(([id, icon, label]) => (
          <button key={id} class={part === id ? 'on md' : ''} onClick={() => setPart(id)}>{icon} {tr(label)}</button>
        ))}
      </div>
      {part === 'looms' && <LoomBoard ctx={ctx} looms={looms} onOpen={setOpen} />}
      {part === 'designs' && <DesignList ctx={ctx} kind="design" looms={looms} onOpen={setOpen} onNew={() => setForm({ kind: 'design' })} />}
      {part === 'tests' && <DesignList ctx={ctx} kind="test" looms={looms} onOpen={setOpen} onNew={() => setForm({ kind: 'test' })} />}
      {open && <DesignDetail ctx={ctx} id={open} looms={looms} onEdit={(d) => setForm({ design: d })} onClose={() => setOpen('')} />}
      {form && (
        <DesignForm
          ctx={ctx}
          design={form.design}
          kind={form.kind}
          looms={looms}
          onSaved={(id) => { setForm(null); setOpen(id); }}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}

