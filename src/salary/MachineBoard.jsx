// The machine status board: machine groups on the left, their looms on the right. Green: running.
// Red: stopped (an urgent breakdown not repaired). Yellow: a repair is waiting but the loom runs.
// Tap a loom to see its breakdowns: what, who sent it, how long it has been waiting.
// Used in the job card (Office, the repair people and supervisors) and the office web app.
import { useEffect, useState } from 'preact/hooks';
import { backend, files } from '../store/index.js';
import { base64ToBlob } from '../lib/files.js';
import { useDriveUrl } from '../app/OneTap.jsx';
import { machinesListId, ticketsId } from '../lib/salary.js';
import { machineStatus, boardRows, pendingFor, rowsFor } from '../lib/machineBoard.js';
import { words } from '../lib/i18n.js';
import { Sheet } from '../app/ui.jsx';
import { useBoard, MediaBtns } from './JobHome.jsx';
import { Voice } from './Voice.jsx';

const S = (...r) => ['salary', 'jacquard', ...r];
const LOOK = {
  running: ['good', '🟢', 'jcRunning'],
  waiting: ['warn', '🟡', 'jcWaitingRepair'],
  stopped: ['bad', '🔴', 'jcStopped'],
  biram: ['beam', '🟣', 'beamFinished'],
  grey: ['off', '⚪', 'jcNoPasrami'],
};

function clock(at) {
  if (!at) return '';
  return new Date(at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

// The public machine list: every working loom and the machine groups (kept by the Salary app).
function useMachineList() {
  const [id, setId] = useState('');
  const [st, setSt] = useState({ ready: false, data: null });
  useEffect(() => {
    machinesListId().then(setId);
  }, []);
  useEffect(() => (id ? backend.watchDoc(S('cards', id), setSt) : undefined), [id]);
  const d = st.data || {};
  return { ready: st.ready, groups: d.groups || [], all: d.all || d.machines || [], drive: d.drive, noRepair: d.noRepair || [], grey: d.grey || [], app: d.biram ? { biram: d.biram, biramAt: d.biramAt || 0 } : null };
}

// The repair tickets of the last 30 days with their history (kept by the Google script), read
// only while a loom's sheet is open.
function useTickets(on) {
  const [id, setId] = useState('');
  const [st, setSt] = useState({ ready: false, data: null });
  useEffect(() => {
    if (on && !id) ticketsId().then(setId);
  }, [on]);
  useEffect(() => (on && id ? backend.watchDoc(S('cards', id), setSt) : undefined), [on, id]);
  return { ready: st.ready, list: (st.data && st.data.list) || [] };
}

const STEP = {
  reported: 'jhReported',
  started: 'jhStarted',
  'passed to master': 'jhPassed',
  'passed: nobody started': 'jhPassedLate',
  repaired: 'jhRepaired',
  confirmed: 'jhConfirmed',
  'not repaired': 'jhNotRepaired',
  'shift end': 'jhShiftEnd',
};

// Who approved the repair (the last "working" answer), or ''.
export function approvedBy(t) {
  const h = (t && t.history) || [];
  for (let i = h.length - 1; i >= 0; i--) if (h[i].what === 'confirmed') return h[i].by || '?';
  return '';
}

// A ticket's history, shown when its line is opened. A Shift end answer shows in the worker's words
// (Same problem, Master didn't come...) with its voice note.
function History({ w, t, drive, card, office }) {
  if (!t || !(t.history || []).length) return null;
  return (
    <div class="thist">
      <b class="small">📜 {w('jcHistory')}</b>
      <ol class="small">
        {t.history.map((h, i) => (
          <li key={i}>
            <span class="muted">{clock(h.at)}</span> · <b>{STEP[h.what] ? w(STEP[h.what]) : h.what}</b>
            {h.by && h.by !== 'timer' ? ' · ' + h.by : ''}
            {h.kind ? ': ' + w('jcWhy_' + h.kind) : h.note ? ': ' + h.note : ''}
            {typeof h.voice === 'number' && (card || office) ? <ShiftVoice w={w} drive={drive} card={card} office={office} id={t.id} n={h.voice} /> : typeof h.voice === 'number' ? ' 🎙️' : null}
          </li>
        ))}
      </ol>
    </div>
  );
}

// The voice note a worker spoke at Shift end, fetched through the script when tapped.
function ShiftVoice({ w, drive, card, office, id, n }) {
  const [v, setV] = useState('');
  async function open() {
    setV('loading');
    try {
      const body = { action: 'media', of: 'breakdown', id, what: 'shiftVoice', n };
      const r = await files.jobcard(drive, office ? { ...body, office } : { ...body, card });
      let mime = String(r.mime || '');
      if (!/^audio\//.test(mime)) mime = /mp4|m4a|aac/.test(mime) ? 'audio/mp4' : /ogg/.test(mime) ? 'audio/ogg' : 'audio/webm';
      setV(URL.createObjectURL(base64ToBlob(r.data, mime)));
    } catch (e) {
      setV('error');
    }
  }
  if (v && v !== 'loading' && v !== 'error') return <Voice t={w} src={v} autoplay />;
  return (
    <button class="chipbtn" disabled={v === 'loading'} onClick={open}>{v === 'loading' ? '…' : (v === 'error' ? '⚠️ ' : '') + '▶ ' + w('jcPlay')}</button>
  );
}

// The office web app (logged in): a breakdown's photo and voice open from Google Drive with the
// login, as on the Repairs page.
function DeskMedia({ w, item }) {
  const url = useDriveUrl();
  const [shown, setShown] = useState({});
  async function open(what) {
    setShown((s) => ({ ...s, [what]: 'loading' }));
    try {
      // The board keeps only whether there is a photo or voice; the record has the file's id.
      let ref = item[what];
      if (!(ref && ref.id)) {
        const d = await backend.read(['salary', 'jacquard', 'breakdowns', item.id]);
        ref = d && d[what];
      }
      if (!(ref && ref.id)) throw new Error('no-file');
      const f = await files.open(url, { kind: what === 'audio' ? 'breakdownAudio' : what === 'video' ? 'breakdownVideo' : 'breakdown', path: ['salary', 'jacquard', 'breakdowns', item.id], id: ref.id, size: ref.size, hold: item.state !== 'closed' });
      setShown((s) => ({ ...s, [what]: URL.createObjectURL(f.blob) }));
    } catch (e) {
      setShown((s) => ({ ...s, [what]: 'error' }));
    }
  }
  const has = (what) => {
    const ref = item[what];
    return !!(ref && (ref === true || ref.id));
  };
  if (!has('photo') && !has('audio') && !has('video')) return null;
  const done = (v) => v && v !== 'loading' && v !== 'error';
  const btn = (what, label) =>
    done(shown[what]) ? null : (
      <button class="chipbtn" disabled={shown[what] === 'loading'} onClick={() => open(what)}>
        {shown[what] === 'loading' ? '…' : shown[what] === 'error' ? '⚠️ ' + label : label}
      </button>
    );
  return (
    <div class="media">
      <div class="chips">
        {has('photo') && btn('photo', '📷')}
        {has('audio') && btn('audio', '▶ ' + w('jcPlay'))}
        {has('video') && btn('video', '🎥 ' + w('jcWatch'))}
      </div>
      {done(shown.video) && <video class="cartphoto" src={shown.video} controls playsInline autoplay />}
      {done(shown.photo) && <img class="cartphoto" src={shown.photo} alt="" />}
      {done(shown.audio) && <Voice t={w} src={shown.audio} autoplay />}
    </div>
  );
}

// Ticks every minute, so "pending" times stay right.
function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(iv);
  }, []);
  return now;
}

// t: the job card's words (English when not given). card: the job card's id, to open photos and
// voice messages (only where a card is open).
// onProblem(machineId): where given, the loom's sheet has a Report a problem button (workers).
// warn: the office's board, which says when a repair kind has nobody picked.
// me: the job card's worker ({ id, supervisor }); onConfirm(ticket, ok): where given, a repaired
// ticket has Yes, working / Not repaired for its reporter and the supervisors.
export function MachineBoard({ t, card, office, desk, names, onProblem, warn, me, onConfirm }) {
  const w = t || words('en');
  const list = useMachineList();
  const board = useBoard();
  const now = useNow();
  const [pick, setPick] = useState(null);
  const [exp, setExp] = useState(null); // the ticket line opened, or null (the default one)
  const [showClosed, setShowClosed] = useState(false);
  const tickets = useTickets(!!pick);
  const choose = (m) => { setPick(m); setExp(null); setShowClosed(false); };
  if (!list.ready || !board.ready) return <section class="jcsec mboard"><h3>🏭 {w('jcBoard')}</h3><p class="muted small">…</p></section>;
  const rows = rowsFor(boardRows(list.groups, list.all, w('jcOtherLooms')), names);
  const count = { running: 0, waiting: 0, stopped: 0, biram: 0, grey: 0 };
  const st = {};
  for (const r of rows) for (const m of r.machines) {
    st[m.id] = machineStatus(board.open, m.id, board.biram, list.grey, list.app);
    count[st[m.id].state]++;
  }
  const picked = pick && st[pick.id];
  const ticketOf = (id) => tickets.list.find((x) => x.id === id);
  const closed = pick ? tickets.list.filter((x) => x.machineId === pick.id && x.state === 'closed').sort((a, b) => (b.closedAt || b.at) - (a.closedAt || a.at)) : [];
  const mayConfirm = (b) => onConfirm && me && (me.supervisor || b.reporterId === me.id || (b.partnerIds || []).includes(me.id) || (b.loomIds || []).includes(me.id));
  return (
    <section class="jcsec mboard">
      <h3>🏭 {w('jcBoard')}</h3>
      {warn && list.noRepair.length > 0 && (
        <div class="alertbox bad">
          <b>⚠️ No repair person picked for: {list.noRepair.join(', ')}</b>
          <p class="small">A breakdown of this kind rings only the supervisors. Pick someone in Salary › More › Repairs and supervisors.</p>
        </div>
      )}
      <div class="mblegend small">
        <span>🟢 {w('jcRunning')} {count.running}</span>
        <span>🟡 {w('jcWaitingRepair')} {count.waiting}</span>
        <span>🔴 {w('jcStopped')} {count.stopped}</span>
        <span>🟣 {w('beamFinished')} {count.biram}</span>
        {count.grey > 0 && <span>⚪ {w('jcNoPasrami')} {count.grey}</span>}
      </div>
      {!rows.length && <p class="muted small">{w('jcNoLooms')}</p>}
      {onProblem && rows.length > 0 && <p class="muted small">👆 {w('jcTapLoom')}</p>}
      <table class="mbtable">
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th>
              <td>
                <div class="mbcells">
                  {r.machines.map((m) => {
                    const s = st[m.id];
                    const [cls, icon, word] = LOOK[s.state];
                    return (
                      <button key={m.id} class={'mbm ' + cls} onClick={() => choose(m)} aria-label={m.name + ': ' + w(word)}>
                        <b>{m.name}</b>
                        <span>{icon}{s.repaired ? ' ✔' : ''}</span>
                      </button>
                    );
                  })}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {picked && (
        <Sheet title={'🧵 ' + pick.name + ' · ' + LOOK[picked.state][1] + ' ' + w(LOOK[picked.state][2])} onClose={() => setPick(null)}>
          {picked.beam && (
            <div class="repair beamwait">
              <b>🟣 {w('beamFinished')}</b>
              <div class="small"><b>{w('jcPendingFor', { t: pendingFor(picked.beam.at, now) })}</b> · {w('jcSince', { t: clock(picked.beam.at) })}</div>
              {picked.beam.worker && <div class="small">{w('jcSentBy', { name: picked.beam.worker })}</div>}
            </div>
          )}
          {picked.state === 'grey' && <p>⚪ {w('jcNoPasramiLong')}</p>}
          {!picked.list.length && !picked.beam && picked.state !== 'grey' && <p>✅ {w('jcNoRepair')}</p>}
          {(() => {
            // One short line per problem; the opened one shows its details, photo, voice and history.
            // Opened at first: the one he has to check, else the only one.
            const def = (picked.list.find((b) => b.state === 'repaired' && mayConfirm(b)) || (picked.list.length === 1 ? picked.list[0] : {})).id;
            const openId = exp === null ? def : exp;
            return picked.list.map((b) => {
              const on = openId === b.id;
              return (
                <div class={'repair tline' + (b.state === 'open' && b.urgent ? ' urgent' : '')} key={b.id}>
                  <button class="tlinebtn" aria-expanded={on} onClick={() => setExp(on ? '' : b.id)}>
                    <b class="grow">{b.state === 'open' ? (b.urgent ? '🚨 ' : '🕒 ') : '✔ '}{b.typeName} · {pendingFor(b.at, now)}</b>
                    <span class={'pill ' + (b.state === 'repaired' ? 'good' : b.urgent ? 'bad' : 'warn')}>
                      {b.state === 'repaired' ? w('jcCheckConfirm') : b.urgent ? w('jcStopped') : w('jcCanWait')}
                    </span>
                    <span aria-hidden="true">{on ? '▴' : '▾'}</span>
                  </button>
                  {on && (
                    <div class="tbody">
                      <div class="small">{b.no ? '#' + b.no + ' · ' : ''}{w('jcSince', { t: clock(b.at) })} · {w('jcSentBy', { name: b.reporter })}{b.note ? ': ' + b.note : ''}</div>
                      {b.state === 'open' && b.startedAt > 0 && <div class="small">🔧 {w('jcOnItSince', { name: b.startedBy || '?', time: pendingFor(b.startedAt, now) })}</div>}
                      {b.state === 'open' && b.stage === 'master' && b.passWhy && b.passWhy !== 'took' && <div class="small">🧑‍🔧 {w(b.passWhy === 'late' ? 'jcPassedLate' : 'jcPassedAsked')}</div>}
                      {b.state === 'repaired' && <div class="small">🔧 {w('jcRepairedByAt', { name: b.repairedBy || '?', t: clock(b.repairedAt) })}</div>}
                      {card || office ? (
                        <MediaBtns t={w} drive={list.drive} card={card} office={office} of="breakdown" item={b} />
                      ) : desk ? (
                        <DeskMedia w={w} item={b} />
                      ) : (b.photo || b.audio) ? (
                        <div class="small muted">{b.photo ? '📷 ' : ''}{b.audio ? '🎙️ ' : ''}{w('jcMediaInRepairs')}</div>
                      ) : null}
                      <History w={w} t={ticketOf(b.id)} drive={list.drive} card={card} office={office} />
                      {b.state === 'repaired' && mayConfirm(b) && (
                        <div class="two">
                          <button class="btn" onClick={() => onConfirm(b, true)}>👍 {w('jcStWorking')}</button>
                          <button class="btn bad" onClick={() => onConfirm(b, false)}>👎 {w('jcStNotWorking')}</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            });
          })()}
          {tickets.ready && closed.length > 0 && (
            <div class="tclosed">
              <button class="tlinebtn closedbtn" aria-expanded={showClosed} onClick={() => setShowClosed(!showClosed)}>
                <b class="grow">🎫 {w('jcClosedN', { n: closed.length })}</b>
                <span aria-hidden="true">{showClosed ? '▴' : '▾'}</span>
              </button>
              {showClosed && closed.map((x) => {
                const by = approvedBy(x);
                const on = exp === x.id;
                return (
                  <div class="repair done tline" key={x.id}>
                    <button class="tlinebtn" aria-expanded={on} onClick={() => setExp(on ? '' : x.id)}>
                      <b class="grow">✔ {x.typeName} · {clock(x.closedAt || x.at)}</b>
                      <span aria-hidden="true">{on ? '▴' : '▾'}</span>
                    </button>
                    {on && (
                      <div class="tbody">
                        <div class="small">{x.no ? '#' + x.no + ' · ' : ''}{w('jcSentBy', { name: x.reporter })}{x.note ? ': ' + x.note : ''}</div>
                        {x.repairedBy && <div class="small">🔧 {w('jhRepaired')} · {x.repairedBy}</div>}
                        <div class="small">{by ? '✅ ' + w('jcApprovedBy', { name: by }) : '⚠️ ' + w('jcNotApproved')}</div>
                        {card || office ? <MediaBtns t={w} drive={list.drive} card={card} office={office} of="breakdown" item={x} /> : desk ? <DeskMedia w={w} item={x} /> : null}
                        <History w={w} t={x} drive={list.drive} card={card} office={office} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {(() => {
            const h = board.handover[pick.id];
            return (
              <div class="jcrow">
                <span class="grow">🌙 {w('jcLastShiftEnd')}{h ? <span class="small muted"> · {h.worker} · {clock(h.at)}</span> : null}</span>
                {h ? (
                  <span class={'pill ' + (h.state === 'ok' || h.state === 'running' ? 'good' : 'bad')}>
                    {h.state === 'ok' || h.state === 'running' ? '✅ ' + w('jcStWorking') : h.state === 'beran' ? '🧵 ' + w('beamFinished') : h.state === 'problem' ? '🔧 ' + w('jcMachineProblem') : h.state === 'stopped' ? '⛔ ' + w('jcStNotWorking') : '⚠️ ' + w('jcProblem')}
                  </span>
                ) : (
                  <span class="pill warn">{w('jcNoHandover')}</span>
                )}
              </div>
            );
          })()}
          {onProblem && (
            <button class="btn bad big" onClick={() => { const id = pick.id; setPick(null); onProblem(id); }}>🔧 {w('jcMachineProblem')}</button>
          )}
          <button class="btn alt" onClick={() => setPick(null)}>{w('done')}</button>
        </Sheet>
      )}
    </section>
  );
}
