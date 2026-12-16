// The machine status board: machine groups on the left, their looms on the right. Green: running.
// Red: stopped (an urgent breakdown not repaired). Yellow: a repair is waiting but the loom runs.
// Tap a loom to see its breakdowns: what, who sent it, how long it has been waiting.
// Used in the job card (Office, the repair people and supervisors) and the office web app.
import { useEffect, useState } from 'preact/hooks';
import { backend } from '../store/index.js';
import { machinesListId } from '../lib/salary.js';
import { machineStatus, boardRows, pendingFor, rowsFor } from '../lib/machineBoard.js';
import { words } from '../lib/i18n.js';
import { Sheet } from '../app/ui.jsx';
import { useBoard, MediaBtns } from './JobHome.jsx';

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
export function MachineBoard({ t, card, names, onProblem, warn }) {
  const w = t || words('en');
  const list = useMachineList();
  const board = useBoard();
  const now = useNow();
  const [pick, setPick] = useState(null);
  if (!list.ready || !board.ready) return <section class="jcsec mboard"><h3>🏭 {w('jcBoard')}</h3><p class="muted small">…</p></section>;
  const rows = rowsFor(boardRows(list.groups, list.all, w('jcOtherLooms')), names);
  const count = { running: 0, waiting: 0, stopped: 0, biram: 0, grey: 0 };
  const st = {};
  for (const r of rows) for (const m of r.machines) {
    st[m.id] = machineStatus(board.open, m.id, board.biram, list.grey, list.app);
    count[st[m.id].state]++;
  }
  const picked = pick && st[pick.id];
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
                      <button key={m.id} class={'mbm ' + cls} onClick={() => setPick(m)} aria-label={m.name + ': ' + w(word)}>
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
          {picked.list.map((b) => (
            <div class={'repair' + (b.state === 'open' && b.urgent ? ' urgent' : '')} key={b.id}>
              <div class="row">
                <b class="grow">{b.state === 'open' ? (b.urgent ? '🚨 ' : '🕒 ') : '✔ '}{b.typeName}</b>
                <span class={'pill ' + (b.state === 'repaired' ? 'good' : b.urgent ? 'bad' : 'warn')}>
                  {b.state === 'repaired' ? w('jcCheckConfirm') : b.urgent ? w('jcStopped') : w('jcCanWait')}
                </span>
              </div>
              <div class="small"><b>{w('jcPendingFor', { t: pendingFor(b.at, now) })}</b> · {w('jcSince', { t: clock(b.at) })}</div>
              <div class="small">{w('jcSentBy', { name: b.reporter })}{b.note ? ': ' + b.note : ''}</div>
              {b.state === 'open' && b.startedAt > 0 && <div class="small">🔧 {w('jcOnItSince', { name: b.startedBy || '?', time: pendingFor(b.startedAt, now) })}</div>}
              {b.state === 'open' && b.stage === 'master' && b.passWhy && b.passWhy !== 'took' && <div class="small">🧑‍🔧 {w(b.passWhy === 'late' ? 'jcPassedLate' : 'jcPassedAsked')}</div>}
              {b.state === 'repaired' && <div class="small">🔧 {w('jcRepairedByAt', { name: b.repairedBy || '?', t: clock(b.repairedAt) })}</div>}
              {card ? (
                <MediaBtns t={w} drive={list.drive} card={card} of="breakdown" item={b} />
              ) : (b.photo || b.audio) ? (
                <div class="small muted">{b.photo ? '📷 ' : ''}{b.audio ? '🎙️ ' : ''}{w('jcMediaInRepairs')}</div>
              ) : null}
            </div>
          ))}
          {(() => {
            const h = board.handover[pick.id];
            return (
              <div class="jcrow">
                <span class="grow">🌙 {w('jcLastShiftEnd')}{h ? <span class="small muted"> · {h.worker} · {clock(h.at)}</span> : null}</span>
                {h ? (
                  <span class={'pill ' + (h.state === 'ok' ? 'good' : 'bad')}>{h.state === 'ok' ? '✅ ' + w('jcOk') : '⚠️ ' + w('jcProblem')}</span>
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
