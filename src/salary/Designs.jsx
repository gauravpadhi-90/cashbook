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
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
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
function unfitText(m, v) {
  const vj = jacqOf(v);
  if (loomJacq(m) !== vj) return m.jacquard ? m.jacquard + ' jacquard · ' : 'Jacquard size not set (Salary › More › Machines) · ';
  if (vj === 960 && !!m.newLayout !== isNew(v)) return m.newLayout ? 'New hook layout · ' : 'Old hook layout · ';
  return 'Takes ' + pendriveAs(m).toUpperCase() + ' from the pendrive · ';
}

function Feeders({ text }) {
  const list = feedersList(text);
  if (!list.length) return <span class="small muted">No feeder</span>;
  return (
    <span class="feeders">
      {list.map((f) => (
        <span key={f} class="feeder" style={'background:' + (FEEDER_COLOURS[f] || '#888')}>{f}</span>
      ))}
    </span>
  );
}

function StatusPill({ status }) {
  const s = STATUS_BY_ID[status || 'new'] || STATUSES[0];
  return <span class={'pill ' + (s.id === 'running' ? 'good' : s.id === 'retired' ? '' : 'warn')}>{s.icon} {s.name}</span>;
}

// ---- The preview: the design's picks drawn as the loom weaves them ----

function Preview({ design, layout }) {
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
      {info.every > 1 && <p class="small muted">Every {info.every}th pick shown (the file has {design.picks} picks).</p>}
      {layout === NEW_LAYOUT && <LayoutKey />}
    </div>
  );
}

function LayoutKey() {
  const dot = (c) => <span style={'display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 3px 0 8px;background:' + c} />;
  return (
    <p class="small muted">
      {dot('#dc1e1e')}Frame {dot('#1e5ae6')}Over-pick {dot('#14963c')}Signal {dot('#f5c800')}Empty (2, 3)
    </p>
  );
}

// ---- Opening a version's file from Google Drive ----

async function openVersion(ctx, v) {
  const f = await files.open(ctx.drive, { kind: 'designFile', path: P('designFiles', v.id), id: v.file.id });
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
  const qualities = Object.entries(ctx.designNames || {}).filter(([id, q]) => q.active !== false || id === quality).map(([id, q]) => ({ id, name: q.name })).sort(byName);
  const dup = ctx.designData.lib.find((x) => x.id !== d.id && cleanNo(x.no).toLowerCase() === cleanNo(no).toLowerCase() && cleanNo(no));

  function save() {
    const clean = cleanNo(no);
    if (!clean) return ctx.toast(test ? 'Give the test file a name or number.' : 'Type the design no.');
    if (dup) return ctx.toast(clean + ' is already in the library.');
    if (test && !machines.length) return ctx.toast('Tick the looms this test file stays on.');
    const fields = { no: clean, kind: k, name: name.trim(), quality, party: party.trim(), border: border.trim(), colours: colours.trim(), status: test ? 'new' : status, machines: test ? machines : [] };
    if (design) {
      run(designStore.editDesign(design, fields, ctx.name), ctx.toast, 'Saved.');
      onClose();
    } else {
      const r = designStore.addDesign(fields, ctx.name);
      r.done.catch((e) => ctx.toast(errorText(e)));
      onSaved(r.id);
    }
  }
  const toggle = (id) => setMachines(machines.includes(id) ? machines.filter((x) => x !== id) : machines.concat(id));

  return (
    <Sheet title={design ? 'Change ' + d.no : test ? 'New test file' : 'New design'} onClose={onClose}>
      <label class="f">{test ? 'Test file name or no.' : 'Design no.'}
        <input value={no} onInput={(e) => setNo(e.target.value)} />
      </label>
      {dup && <div class="warn small">{dup.no} is already in the library.</div>}
      <label class="f">{test ? 'What it tests' : 'Design name'} <span class="muted">(if any)</span>
        <input value={name} onInput={(e) => setName(e.target.value)} />
      </label>
      {!test && (
        <>
          <label class="f">Quality
            <select value={quality} onChange={(e) => setQuality(e.target.value)}>
              <option value="">Not set</option>
              {qualities.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
            </select>
          </label>
          <label class="f">Party
            <input value={party} onInput={(e) => setParty(e.target.value)} />
          </label>
          <label class="f">Border type
            <input value={border} onInput={(e) => setBorder(e.target.value)} />
          </label>
          <label class="f">Colours
            <input value={colours} placeholder="e.g. red, gold" onInput={(e) => setColours(e.target.value)} />
          </label>
          <div class="f" style="margin-bottom:6px">Status</div>
          <div class="chips wrap">
            {STATUSES.map((s) => <button key={s.id} class={status === s.id ? 'on' : ''} onClick={() => setStatus(s.id)}>{s.icon} {s.name}</button>)}
          </div>
        </>
      )}
      {test && (
        <>
          <div class="f" style="margin-bottom:6px">Looms it stays on</div>
          <div class="chips wrap">
            {looms.map((m) => <button key={m.id} class={machines.includes(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}>{m.name}</button>)}
          </div>
        </>
      )}
      <button class="btn" style="margin-top:12px" onClick={save}>{design ? 'Save' : test ? 'Save, then add its file' : 'Save, then add the saree file'}</button>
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

  async function pick(f) {
    setErr('');
    setFile(null);
    setJacq(0);
    setNewLayout(false);
    if (!f) return;
    if (f.size > MAX_FILE) return setErr('That file is bigger than 25 MB.');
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
    if (!jacq) return setErr('Pick the jacquard this EP is for.');
    setBusy(true);
    let id;
    try {
      id = await saveVersionFile(ctx, design, { n, kind: file.kind, name: file.name, bytes: file.bytes, summary: file.summary, remarks: remarks.trim(), jacquard: jacq, layout: jacq === 960 && newLayout ? NEW_LAYOUT : '' });
    } catch (e) {
      setBusy(false);
      return setErr('Not saved: ' + (e && e.code ? fileErrorText(e) : errorText(e)));
    }
    ctx.toast('Version ' + n + ' saved.');
    onClose();
    if (voice) saveVoice(ctx, design, id, voice).catch((e) => ctx.toast('The voice note did not go: ' + fileErrorText(e)));
  }

  const s = file && file.summary;
  return (
    <Sheet title={'Version ' + n + ' of ' + design.no} onClose={busy ? null : onClose}>
      <p class="small muted">The full saree file from Texcelle: a BMP (960, 1056 or 1440 wide for the 1408 jacquard) or the EP file.</p>
      <label class="btn alt" style="display:block;text-align:center">
        📁 {file ? 'Pick another file' : 'Pick the file'}
        <input type="file" accept=".bmp,.ep,.EP,image/bmp" style="display:none" onChange={(e) => { pick(e.target.files && e.target.files[0]); e.target.value = ''; }} />
      </label>
      {err && <div class="warn small" style="margin-top:10px">{err}</div>}
      {s && (
        <div class="card" style="margin-top:12px">
          <div class="pl"><span>File</span><b>{file.name}</b></div>
          <div class="pl"><span>Picks</span><b>{s.picks}</b></div>
          {s.raw ? (
            <>
              <div class="f" style="margin-top:8px">Jacquard</div>
              <div class="chips">
                {JACQUARDS.map((j) => <button key={j} class={jacq === j ? 'on' : ''} onClick={() => { setJacq(j); setErr(''); }}>{j}</button>)}
              </div>
              <p class="small muted">This EP is kept and copied to the pendrive as it is. There's no picture of it here.</p>
            </>
          ) : (
            <>
              <div class="pl"><span>Jacquard</span><b>{jacq}</b></div>
              <div class="pl"><span>Hooks used</span><b>{s.hooks ? s.firstHook + ' to ' + s.lastHook : 'None'}</b></div>
              <div class="pl"><span>Repeat</span><b>{s.repeat ? s.repeat + ' picks' : 'No repeat'}</b></div>
              {jacq === 1408 && <div class="pl"><span>Feeders</span><Feeders text={s.feeders.join(',')} /></div>}
              {jacq === 960 && <p class="small muted">The 960 loom takes this BMP from the pendrive, black and white.</p>}
              {jacq === 1056 && <p class="small muted">The loom takes EP. Until the EP for {jacq} jacquards can be made here, upload the EP file too, as the next version, to send it to looms.</p>}
              <Preview design={file.design} layout={jacq === 960 && newLayout ? NEW_LAYOUT : ''} />
            </>
          )}
          {jacq === 960 && (
            <label class="loomtick">
              <input type="checkbox" checked={newLayout} onChange={(e) => setNewLayout(e.target.checked)} />
              <span class="grow">New hook layout file <span class="small muted">(goes only to looms ticked for the new layout)</span></span>
            </label>
          )}
        </div>
      )}
      <label class="f" style="margin-top:12px">Remarks <span class="muted">(what changed, for the workers)</span>
        <textarea rows="3" value={remarks} onInput={(e) => setRemarks(e.target.value)} />
      </label>
      <div class="f" style="margin-bottom:6px">Voice note <span class="muted">(if you want)</span></div>
      <VoiceRec t={ctx.t} voice={voice} onVoice={setVoice} />
      <button class="btn" style="margin-top:14px" disabled={!file || busy} onClick={save}>{busy ? 'Saving…' : 'Save version ' + n}</button>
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
  const [remarks, setRemarks] = useState('Changed to the new hook layout from v' + v.n + '.');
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
      return ctx.toast('Not saved: ' + (e && e.code ? fileErrorText(e) : errorText(e)));
    }
    ctx.toast('Version ' + n + ' saved with the new hook layout.');
    onClose();
  }

  return (
    <Sheet title={'New hook layout: ' + design.no + ' v' + v.n} onClose={st.step === 'saving' ? null : onClose}>
      <p class="small muted">The hooks move to the new 960 layout, and the 5-pick signal is added at the end of the saree. The picks stay as they are. v{v.n} is kept, and the changed file is saved as v{n}.</p>
      {st.step === 'reading' && <p class="small">⏳ Opening and checking the file…</p>}
      {st.step === 'bad' && (
        <div class="warn small">
          <b>This file can't be changed.</b>
          {st.problems.map((p) => <div key={p}>• {p}</div>)}
        </div>
      )}
      {(st.step === 'ready' || st.step === 'saving') && (
        <>
          <div class="card">
            <div class="pl"><span>Picks</span><b>{st.out.picks}</b></div>
            <div class="pl"><span>Over-pick</span><b>hooks 1 and 949</b></div>
            <div class="pl"><span>Signal</span><b>hooks 11 and 959</b></div>
            <div class="pl"><span>End signal</span><b>last {END_SIGNAL} picks, hooks 11 and 959</b></div>
            <div class="pl"><span>Empty</span><b>2, 3, 950, 951</b></div>
          </div>
          <Preview design={st.out} layout={NEW_LAYOUT} />
          <label class="f" style="margin-top:12px">Remarks
            <textarea rows="2" value={remarks} onInput={(e) => setRemarks(e.target.value)} />
          </label>
          <button class="btn" style="margin-top:12px" disabled={st.step === 'saving'} onClick={save}>{st.step === 'saving' ? 'Saving…' : 'Save as version ' + n}</button>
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
      const f = await files.open(ctx.drive, { kind: 'designAudio', path: P('designFiles', v.id), id: v.audio.id });
      let mime = v.audio.mime || f.blob.type || 'audio/webm';
      if (!/^audio\//.test(mime)) mime = 'audio/webm';
      setAudio(URL.createObjectURL(base64Blob(f.blob, mime)));
    });
  const addVoice = () =>
    doIt('voice', async () => {
      await saveVoice(ctx, design, v.id, voice);
      setVoice(null);
      ctx.toast('Voice note saved.');
    });

  return (
    <div class={'vrow' + (latest ? ' latest' : '')}>
      <div class="vhead">
        <b>v{v.n}</b>
        {latest && <span class="pill good">Latest</span>}
        <span class="grow small muted">{v.name}</span>
      </div>
      <div class="small">
        {jacqOf(v)} jacquard · {v.picks} picks · {v.kind === 'ep' ? 'EP' : 'BMP'}{isNew(v) && <> · <b>New hook layout</b></>}{jacqOf(v) === 1408 && <> · <Feeders text={v.feeders} /></>}
      </div>
      <div class="small muted">{v.by} · {when(v.at)}</div>
      {!ready && <p class="small warn" style="margin:6px 0">{v.file && v.file.state === 'sending' ? '⏳ The file is still going to Google Drive.' : 'No file.'}</p>}
      {editRemarks === null ? (
        v.remarks ? <p class="vremarks">💬 {v.remarks}</p> : null
      ) : (
        <div>
          <textarea rows="3" value={editRemarks} onInput={(e) => setEditRemarks(e.target.value)} />
          <button class="btn small" onClick={() => { run(designStore.editRemarks(v, editRemarks.trim(), design.no, ctx.name), ctx.toast, 'Remarks saved.'); setEditRemarks(null); }}>Save remarks</button>
        </div>
      )}
      {audio && <Voice t={ctx.t} src={audio} autoplay />}
      <div class="chips wrap vbtns">
        {ready && canBmp(v) && <button disabled={!!busy} onClick={showPreview}>{busy === 'preview' ? '…' : '👁️ Preview'}</button>}
        {ready && canBmp(v) && <button disabled={!!busy} onClick={() => doIt('bmp', () => exportVersion(ctx, design, v, 'bmp'))}>{busy === 'bmp' ? '…' : '⬇️ BMP'}</button>}
        {ready && canEp(v) && <button disabled={!!busy} onClick={() => doIt('ep', () => exportVersion(ctx, design, v, 'ep'))}>{busy === 'ep' ? '…' : '⬇️ EP'}</button>}
        {v.audio && v.audio.state === 'kept' && !audio && <button disabled={!!busy} onClick={play}>{busy === 'audio' ? '…' : '▶ Voice note'}</button>}
        {canEdit && editRemarks === null && <button onClick={() => setEditRemarks(v.remarks || '')}>✏️ Remarks</button>}
        {ready && canSend(v) && design.kind !== 'test' && ctx.can('sal_design', 'add') && <button class="on" onClick={() => onSend(v)}>📤 Send to looms</button>}
        {ready && v.kind === 'bmp' && jacqOf(v) === 960 && !isNew(v) && canAdd && <button onClick={() => setConvert(true)}>🔀 New hook layout</button>}
      </div>
      {convert && <ConvertSheet ctx={ctx} design={design} v={v} onClose={() => setConvert(false)} />}
      {canAdd && !(v.audio && v.audio.state) && (
        <details class="small">
          <summary>🎤 Add a voice note</summary>
          <VoiceRec t={ctx.t} voice={voice} onVoice={setVoice} />
          {voice && <button class="btn small" disabled={busy === 'voice'} onClick={addVoice}>{busy === 'voice' ? 'Saving…' : 'Save the voice note'}</button>}
        </details>
      )}
      {preview && (
        <Sheet title={design.no + ' v' + v.n} onClose={() => setPreview(null)}>
          <Preview design={preview} layout={v.layout} />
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
      ctx.toast('Sent to ' + plural(machines.length, 'loom', 'looms') + '. ' + (x.rang ? plural(x.rang, 'phone', 'phones') + ' told.' : 'No worker phone to tell yet.'));
    } catch (e) {
      ctx.toast('Sent, but the notification did not go: ' + fileErrorText(e));
    }
  }

  return (
    <Sheet title={'Send ' + design.no + ' v' + version.n} onClose={busy ? null : onClose}>
      <p class="small muted">Tick the looms. Their workers get a notification to download it to the pendrive, load it and send a photo, which the supervisor approves. This is a {vj} jacquard file, so only {vj} looms can be ticked.{vj === 960 && (isNew(version) ? ' It has the new hook layout, so only looms ticked for the new layout.' : ' It has the old hook layout, so only looms not ticked for the new layout.')}</p>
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
              {!fits && unfitText(m, version)}
              {cur ? (libById[cur.designId] ? libById[cur.designId].no : cur.designNo) + ' v' + cur.n : 'No design yet'}
              {on ? ' · already on it' : ''}
              {x.pending ? ' · ⏳ ' + x.pending.designNo + ' v' + x.pending.n + ' waiting (will be replaced)' : ''}
            </span>
          </label>
        );
      })}
      <button class="btn" style="margin-top:12px" disabled={!ticked || busy} onClick={send}>
        {busy ? 'Sending…' : ticked ? 'Send to ' + plural(ticked, 'loom', 'looms') : 'Tick the looms'}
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
  if (!rows.length) return <p class="small muted">Not woven on a loom yet.</p>;
  return (
    <table class="ctable">
      <thead><tr><th>Loom</th><th>From</th><th class="num">Meters</th><th class="num">Repairs</th><th class="num">Faults</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.job.id}>
            <td>{r.machineName} <span class="small muted">v{r.n}</span></td>
            <td class="small">{shortDate(r.from)}{r.running ? ' · now' : ' to ' + shortDate(r.to)}</td>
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
  const onLooms = looms.filter((m) => now[m.id] && now[m.id].current && now[m.id].current.designId === d.id);
  const waiting = looms.filter((m) => now[m.id] && now[m.id].pending && now[m.id].pending.designId === d.id);
  const loomName2 = (mid) => (looms.find((m) => m.id === mid) || {}).name || '?';

  async function openPhoto() {
    setOpening(true);
    try {
      const f = await files.open(ctx.drive, { kind: 'designPhoto', path: P('designLib', d.id), id: d.photo.id });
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
      ctx.toast('Photo saved.');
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
        ctx.toast(d.no + ' deleted.');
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
        {d.name && <div class="pl"><span>{test ? 'Tests' : 'Name'}</span><b>{d.name}</b></div>}
        {!test && <div class="pl"><span>Quality</span><b>{quality ? quality.name : <span class="muted">Not set</span>}</b></div>}
        {d.party && <div class="pl"><span>Party</span><b>{d.party}</b></div>}
        {d.border && <div class="pl"><span>Border</span><b>{d.border}</b></div>}
        {d.colours && <div class="pl"><span>Colours</span><b>{d.colours}</b></div>}
        {!test && <div class="pl"><span>Status</span><StatusPill status={d.status} /></div>}
        {test && <div class="pl"><span>On looms</span><b>{(d.machines || []).map(loomName2).join(', ')}</b></div>}
        {latest && <div class="pl"><span>Latest file</span><b>v{latest.n} · {latest.picks} picks</b></div>}
        {latest && <div class="pl"><span>Jacquard</span><b>{jacqOf(latest)}{isNew(latest) ? ' · new hook layout' : ''}</b></div>}
        {latest && jacqOf(latest) === 1408 && <div class="pl"><span>Feeders</span><Feeders text={latest.feeders} /></div>}
        <div class="small muted" style="margin-top:6px">Added by {d.by} · {when(d.at)}</div>
        {canEdit && <button class="btn alt small" style="margin-top:10px" onClick={() => onEdit(d)}>Change details</button>}
      </div>

      {!test && canEdit && (
        <div class="chips wrap">
          {STATUSES.map((s) => (
            <button key={s.id} class={(d.status || 'new') === s.id ? 'on' : ''} onClick={() => run(designStore.setStatus(d, s.id, ctx.name), ctx.toast)}>{s.icon} {s.name}</button>
          ))}
        </div>
      )}

      {!test && (
        <div class="card">
          <h3 class="h3">On the looms</h3>
          {!onLooms.length && !waiting.length && <p class="small muted">Not on a loom now.</p>}
          {onLooms.map((m) => {
            const j = now[m.id].current;
            return <div class="pl" key={m.id}><span>{m.name}</span><b>v{j.n}{isOld(j, d) ? ' ⚠️ old version' : ''}</b></div>;
          })}
          {waiting.map((m) => <div class="pl" key={'w' + m.id}><span>{m.name}</span><b class="small">⏳ v{now[m.id].pending.n} waiting to load</b></div>)}
        </div>
      )}

      <div class="card">
        <h3 class="h3">{test ? 'The file' : 'Woven saree and the file'}</h3>
        <div class="dside">
          {!test && (
            <div>
              {photo ? <img class="dphoto" src={photo} alt="Woven saree" onClick={() => setBig(true)} /> : null}
              {!photo && d.photo && d.photo.state === 'kept' && <button class="btn alt small" disabled={opening} onClick={openPhoto}>📷 Saree photo</button>}
              {!photo && !(d.photo && d.photo.state === 'kept') && <p class="small muted">No saree photo yet.</p>}
              {canAdd && (
                <label class="btn alt small" style="display:block;text-align:center;margin-top:6px">
                  📷 {d.photo ? 'New photo' : 'Add photo'}
                  <input type="file" accept="image/*" style="display:none" onChange={(e) => { newPhoto(e.target.files && e.target.files[0]); e.target.value = ''; }} />
                </label>
              )}
            </div>
          )}
          <div>
            {preview ? <Preview design={preview} layout={latest && latest.layout} /> : latest && !canBmp(latest) ? <p class="small muted">This EP has no picture here.</p> : latest ? <button class="btn alt small" disabled={opening} onClick={loadPreview}>👁️ Preview the file</button> : <p class="small muted">No file yet.</p>}
          </div>
        </div>
      </div>

      <div class="card">
        <h3 class="h3">Versions {versions.length ? <span class="small muted">({versions.length})</span> : null}</h3>
        {!versions.length && <p class="small muted">No file yet. Add the full saree file.</p>}
        {shown.map((v) => (
          <VersionRow key={v.id} ctx={ctx} design={d} v={v} latest={v.id === latestId} onSend={setSend} />
        ))}
        {versions.length > 3 && !showAll && <button class="linkbtn" onClick={() => setShowAll(true)}>Show all {versions.length} versions</button>}
        {canAdd && <button class="btn" style="margin-top:10px" onClick={() => setUpload(true)}>＋ {versions.length ? 'Add a changed file (new version)' : 'Add the file'}</button>}
      </div>

      {!test && (
        <div class="card">
          <h3 class="h3">Run history</h3>
          <RunHistory ctx={ctx} design={d} />
        </div>
      )}

      {ctx.can('sal_design', 'delete') && (
        <button class="btn alt danger" style="margin-top:4px" onClick={remove}>{armed ? 'Tap again to delete ' + d.no + ' and its files' : 'Delete ' + (test ? 'this test file' : 'this design')}</button>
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

  async function openLoaded(j) {
    try {
      const f = await files.open(ctx.drive, { kind: 'designJob', path: P('designJobs', j.id), id: j.photo.id });
      setView(URL.createObjectURL(f.blob));
    } catch (e) {
      ctx.toast(fileErrorText(e));
    }
  }
  function cancel(j) {
    run(designStore.cancelJob(j, ctx.name), ctx.toast, 'Sending ' + j.designNo + ' to ' + j.machineName + ' cancelled.');
  }
  async function check(j, ok) {
    try {
      await designStore.checkJob(j, ok, ctx.access.email, ctx.name);
    } catch (e) {
      return ctx.toast(errorText(e));
    }
    const said = ok ? j.designNo + ' approved on ' + j.machineName + '.' : j.machineName + ' asked to load ' + j.designNo + ' again.';
    try {
      await files.designChecked(ctx.drive, j.id);
      ctx.toast(said);
    } catch (e) {
      ctx.toast(said + ' The phones were not told: ' + fileErrorText(e));
    }
  }
  function setQuality(m, d, j) {
    const from = istDay(j.loadedAt);
    const machine = ctx.data.machines[m.id];
    const qname = (designs[d.quality] || {}).name || '';
    run(sal.setMachineDesign(machine, d.quality, from, qname, ctx.name), ctx.toast, qname + ' on ' + m.name + ' from ' + shortDate(from) + '.');
  }

  const sent = looms.filter((m) => now[m.id] && now[m.id].pending).length;
  return (
    <>
      <p class="small muted" style="margin:0 0 10px">{plural(looms.length, 'loom', 'looms')}{sent ? ' · ' + sent + ' waiting to load' : ''}</p>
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
              <span class="small muted">{m.jacquard ? m.jacquard + ' jacquard' : ''}{m.newLayout ? ' · new hook layout' : ''} · {pendriveAs(m).toUpperCase()}</span>
              <span class="grow" />
              {cur ? (
                <button class="linkbtn" onClick={() => d && onOpen(d.id)}>
                  🎨 {d ? d.no : cur.designNo} v{cur.n}{d && isOld(cur, d) ? ' ⚠️' : ''} ›
                </button>
              ) : (
                <span class="small muted">No design yet</span>
              )}
            </div>
            {cur && (
              <div class="small muted">
                Loaded {when(cur.loadedAt)} by {cur.loadedBy}
                {cur.photo && cur.photo.id && <> · <button class="linkbtn" style="padding:0" onClick={() => openLoaded(cur)}>📷 photo</button></>}
              </div>
            )}
            {d && isOld(cur, d) && <p class="small warn" style="margin:6px 0">Older than the latest v{d.latest.n}.</p>}
            {wrongQ && (askQ !== m.id ? (
              <button class="linkbtn" style="padding:4px 0" onClick={() => setAskQ(m.id)}>
                Sheet quality: {(designs[sheetQ] || {}).name || 'not set'}. Set {designs[d.quality].name} from {shortDate(istDay(cur.loadedAt))} ›
              </button>
            ) : (
              <div>
                <DesignChangeNote ctx={ctx} machine={ctx.data.machines[m.id]} designId={d.quality} from={istDay(cur.loadedAt)} />
                <div class="row" style="gap:8px">
                  <button class="btn small" onClick={() => { setAskQ(''); setQuality(m, d, cur); }}>Set it</button>
                  <button class="btn small alt" onClick={() => setAskQ('')}>Back</button>
                </div>
              </div>
            ))}
            {pend && (
              <div class="pendrow">
                {pend.state === 'checking' ? (
                  <span class="grow small">
                    📷 {pend.designNo} v{pend.n} loaded {when(pend.loadedAt)} by {pend.loadedBy}, waiting for the supervisor
                    {pend.photo && pend.photo.id && <> · <button class="linkbtn" style="padding:0" onClick={() => openLoaded(pend)}>see photo</button></>}
                  </span>
                ) : (
                  <span class="grow small">⏳ {pend.designNo} v{pend.n} sent {when(pend.at)}, not loaded yet{pend.redoBy ? ' (' + pend.redoBy + ' asked to load it again)' : ''}</span>
                )}
                {ctx.can('sal_design', 'add') && <button class="xbtn" aria-label="Cancel sending" onClick={() => cancel(pend)}>✕</button>}
              </div>
            )}
            {pend && pend.state === 'checking' && ctx.can('sal_design', 'edit') && (
              <div class="mediarow" style="margin-top:6px">
                <button class="btn" onClick={() => check(pend, true)}>✅ Approve</button>
                <button class="btn alt" onClick={() => check(pend, false)}>↩️ Load again</button>
              </div>
            )}
            {mt.length > 0 && <div class="small muted">🧪 Test files: {mt.map((t) => t.no).join(', ')}</div>}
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
  const loomName2 = (mid) => (looms.find((m) => m.id === mid) || {}).name || '?';
  return (
    <>
      {ctx.can('sal_design', 'add') && <button class="btn" style="margin-bottom:12px" onClick={onNew}>＋ {test ? 'New test file' : 'New design'}</button>}
      <input class="search" type="search" placeholder={test ? 'Search test files' : 'Search: design no., quality, party, border, colour'} value={q} onInput={(e) => setQ(e.target.value)} />
      {!test && (
        <div class="chips wrap" style="margin-top:8px">
          <button class={!status ? 'on' : ''} onClick={() => setStatus('')}>All</button>
          {STATUSES.map((s) => <button key={s.id} class={status === s.id ? 'on' : ''} onClick={() => setStatus(s.id)}>{s.icon} {s.name}</button>)}
        </div>
      )}
      {!list.length && <p class="small muted">{q || status ? 'Nothing matches.' : test ? 'No test files yet.' : 'No designs yet.'}</p>}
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
                    ? 'Looms: ' + (d.machines || []).map(loomName2).join(', ')
                    : [qn && qn.name, d.party, d.latest ? 'v' + d.latest.n : 'no file yet', n ? '🏭 ' + plural(n, 'loom', 'looms') : ''].filter(Boolean).join(' · ')}
                </span>
              </span>
              {!test && <StatusPill status={d.status} />}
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
  if (ctx.designData.error) {
    return (
      <div class="page">
        <div class="card">The design library can't be read yet. The owner taps Update safety rules in P&amp;L › Setup.</div>
      </div>
    );
  }
  return (
    <div class="page">
      <div class="seg">
        {[['looms', '🏭 Looms'], ['designs', '🎨 Designs'], ['tests', '🧪 Test files']].map(([id, label]) => (
          <button key={id} class={part === id ? 'on md' : ''} onClick={() => setPart(id)}>{label}</button>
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

