// Machine repairs on the big screen: what is broken now, every repair with how long it took, saree
// faults sent to workers, and today's shift checks. The job cards (and their Android app) report
// them through the Google script; here they are only read. Photos and voice messages open from
// Google Drive.
import { useEffect, useMemo, useState } from 'preact/hooks';
import { sal, files } from '../salary/store.js';
import { useDriveUrl } from '../app/OneTap.jsx';
import { monthKey, monthLabel, todayIST } from '../lib/dates.js';
import { monthsSince } from '../lib/deskSales.js';
import { DataTable, PageBar, PeriodPick, Pick, Seg, Chips, excel } from './Table.jsx';

// given: the list already read (the supervisor's reports get it from the Google script).
function useCol(name, given) {
  const [st, setSt] = useState({ ready: false, items: [] });
  useEffect(() => (given ? undefined : sal.watchCol([name], setSt)), [!!given]);
  return given ? { ready: true, items: given } : st;
}

const IST = { timeZone: 'Asia/Kolkata' };
const dayOf = (at) => (at ? new Date(at).toLocaleDateString('en-CA', IST) : '');
const when = (at) => (at ? new Date(at).toLocaleString('en-IN', { ...IST, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—');
function hours(ms) {
  if (!(ms > 0)) return '—';
  const h = ms / 3600000;
  if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min';
  if (h < 48) return (Math.round(h * 10) / 10) + ' h';
  return Math.round(h / 24) + ' days';
}
const STATE = {
  open: ['bad', 'Not repaired'],
  repaired: ['warn', 'Repaired: worker to check'],
  closed: ['ok', 'Done'],
};
const FSTATE = { calling: ['warn', 'Ringing'], coming: ['ok', 'Coming'], missed: ['bad', 'Did not answer'], seen: ['ok', 'Seen'], doing: ['warn', 'Doing the work'], done: ['ok', 'Work done'] };

function MediaLinks({ url, of, item, openMedia }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  async function open(what) {
    setBusy(what);
    setErr('');
    try {
      const kind = of + (what === 'audio' ? 'Audio' : '');
      const ref = what === 'audio' ? item.audio : item.photo;
      const f = openMedia ? await openMedia(of, item, what) : await files.open(url, { kind, path: ['salary', 'jacquard', of === 'breakdown' ? 'breakdowns' : 'faults', item.id], id: ref.id });
      window.open(URL.createObjectURL(f.blob), '_blank');
    } catch (e) {
      setErr('⚠️');
    }
    setBusy('');
  }
  return (
    <span class="nowrap" onClick={(e) => e.stopPropagation()}>
      {item.photo && item.photo.id && <button class="btn small alt" disabled={busy} onClick={() => open('photo')}>{busy === 'photo' ? '…' : '📷'}</button>}{' '}
      {item.audio && item.audio.id && <button class="btn small alt" disabled={busy} onClick={() => open('audio')}>{busy === 'audio' ? '…' : '▶ Voice'}</button>}
      {err}
    </span>
  );
}

export function RepairsPage({ ctx }) {
  const { today } = ctx;
  const url = useDriveUrl();
  const given = ctx.repairData || null;
  const bds = useCol('breakdowns', given && given.repairs);
  const faults = useCol('faults', given && given.faults);
  const checks = useCol('shiftChecks', given && given.checks);
  const openMedia = ctx.openMedia;
  const [tab, setTab] = useState('open');
  const [month, setMonth] = useState(monthKey(today || todayIST()));
  const [loom, setLoom] = useState('');

  const list = useMemo(
    () => bds.items.map((b) => ({ ...b, took: (b.repairedAt || 0) - (b.at || 0), day: dayOf(b.at) })).sort((a, b) => b.at - a.at),
    [bds.items],
  );
  const months = useMemo(() => monthsSince(list.reduce((m, b) => (!m || (b.day && b.day < m) ? b.day : m), '') || today, today), [list, today]);
  const looms = [['', 'All looms'], ...[...new Set(list.map((b) => b.machineName))].sort((a, b) => String(a).localeCompare(String(b), 'en', { numeric: true })).map((n) => [n, n])];

  const ready = bds.ready && faults.ready && checks.ready;
  const err = bds.error || faults.error || checks.error;
  if (err) return <div class="card empty">The repairs could not be read ({String(err)}). Tap Update safety rules in P&L › Setup.</div>;
  if (!ready) return <div class="card empty">Loading…</div>;

  const open = list.filter((b) => b.state !== 'closed');
  const inMonth = list.filter((b) => (month === 'all' || monthKey(b.day) === month) && (!loom || b.machineName === loom));
  const fixed = inMonth.filter((b) => b.repairedAt);
  const avg = fixed.length ? fixed.reduce((t, b) => t + b.took, 0) / fixed.length : 0;
  const stoppedNow = open.filter((b) => b.state === 'open' && b.urgent).length;

  const bdCols = [
    { key: 'at', label: 'Reported', sort: (r) => r.at, cell: (r) => when(r.at) },
    { key: 'loom', label: 'Loom', sort: (r) => r.machineName, cell: (r) => <b>{r.machineName}</b> },
    { key: 'type', label: 'Repair', sort: (r) => r.typeName, cell: (r) => r.typeName },
    { key: 'urgent', label: 'Loom', sort: (r) => (r.urgent ? 0 : 1), cell: (r) => (r.urgent ? <span class="lvl bad">Stopped</span> : <span class="lvl muted">Running</span>) },
    { key: 'by', label: 'Reported by', sort: (r) => r.reporter, cell: (r) => r.reporter },
    { key: 'note', label: 'Note', cell: (r) => r.note || '' },
    { key: 'media', label: 'Photo / voice', cell: (r) => <MediaLinks url={url} of="breakdown" item={r} openMedia={openMedia} /> },
    { key: 'state', label: 'State', sort: (r) => r.state, cell: (r) => <span class={'lvl ' + (STATE[r.state] || STATE.open)[0]}>{(STATE[r.state] || STATE.open)[1]}</span> },
    { key: 'fixer', label: 'Repaired by', sort: (r) => r.repairedBy || '', cell: (r) => r.repairedBy || '—' },
    { key: 'took', label: 'Took', r: true, sort: (r) => r.took, cell: (r) => (r.repairedAt ? hours(r.took) : hours(Date.now() - r.at) + ' so far') },
    { key: 'rings', label: 'Calls', r: true, sort: (r) => r.rings || 0, cell: (r) => r.rings || 0 },
    { key: 'back', label: 'Sent back', r: true, sort: (r) => r.reopened || 0, cell: (r) => r.reopened || '' },
  ];
  const fCols = [
    { key: 'at', label: 'Sent', sort: (r) => r.at, cell: (r) => when(r.at) },
    { key: 'worker', label: 'Worker', sort: (r) => r.worker, cell: (r) => <b>{r.worker}</b> },
    { key: 'loom', label: 'Loom', sort: (r) => r.machineName, cell: (r) => r.machineName || '—' },
    { key: 'by', label: 'Sent by', sort: (r) => r.by, cell: (r) => r.by },
    { key: 'note', label: 'Note', cell: (r) => r.note || '' },
    { key: 'media', label: 'Photo / voice', cell: (r) => <MediaLinks url={url} of="fault" item={r} openMedia={openMedia} /> },
    { key: 'state', label: 'Answer', sort: (r) => r.state, cell: (r) => <span class={'lvl ' + (FSTATE[r.state] || FSTATE.calling)[0]}>{(FSTATE[r.state] || FSTATE.calling)[1]}</span> },
    { key: 'came', label: 'Answered in', r: true, sort: (r) => (r.comingAt || 0) - r.at, cell: (r) => (r.comingAt ? hours(r.comingAt - r.at) : '—') },
  ];
  const day = today || todayIST();
  const todays = {};
  for (const c of checks.items.filter((x) => x.date === day)) {
    const k = c.workerId;
    todays[k] = todays[k] || { worker: c.worker, problems: 0 };
    todays[k][c.shift] = c.at;
    todays[k].problems += Object.values(c.items || {}).filter((v) => v === 'problem').length;
  }
  const checkRows = Object.entries(todays).map(([id, r]) => ({ id, ...r }));
  const cCols = [
    { key: 'worker', label: 'Worker', sort: (r) => r.worker, cell: (r) => <b>{r.worker}</b> },
    { key: 'start', label: 'Shift start', sort: (r) => r.start || 0, cell: (r) => (r.start ? when(r.start) : <span class="lvl warn">Not done</span>) },
    { key: 'end', label: 'Shift end', sort: (r) => r.end || 0, cell: (r) => (r.end ? when(r.end) : <span class="lvl warn">Not done</span>) },
    { key: 'problems', label: 'Looms with a problem', r: true, sort: (r) => r.problems, cell: (r) => (r.problems ? <span class="lvl bad">{r.problems}</span> : '0') },
  ];
  const fRows = faults.items.filter((f) => month === 'all' || monthKey(dayOf(f.at)) === month).sort((a, b) => b.at - a.at);
  const title = tab === 'open' ? 'Repairs not done' : tab === 'all' ? 'Repairs · ' + (month === 'all' ? 'all time' : monthLabel(month)) : tab === 'faults' ? 'Saree faults' : 'Shift checks today';
  const sheetRows = (tab === 'faults' ? fRows : tab === 'checks' ? checkRows : tab === 'open' ? open : inMonth).map((r) => ({ ...r }));
  return (
    <>
      <PageBar
        onExcel={() =>
          excel(
            [{ name: title.slice(0, 30), rows: [[title], [], tab === 'checks' ? ['Worker', 'Shift start', 'Shift end', 'Looms with a problem'] : tab === 'faults' ? ['Sent', 'Worker', 'Loom', 'Sent by', 'Note', 'Answer'] : ['Reported', 'Loom', 'Repair', 'Loom state', 'Reported by', 'Note', 'State', 'Repaired by', 'Took'], ...sheetRows.map((r) => (tab === 'checks' ? [r.worker, r.start ? when(r.start) : '', r.end ? when(r.end) : '', r.problems] : tab === 'faults' ? [when(r.at), r.worker, r.machineName || '', r.by, r.note || '', (FSTATE[r.state] || [])[1] || r.state] : [when(r.at), r.machineName, r.typeName, r.urgent ? 'Stopped' : 'Running', r.reporter, r.note || '', (STATE[r.state] || [])[1] || r.state, r.repairedBy || '', r.repairedAt ? hours(r.took) : '']))] }],
            title,
          )
        }
      >
        <Seg value={tab} options={[['open', 'Not done (' + open.length + ')'], ['all', 'All repairs'], ['faults', 'Saree faults'], ['checks', 'Shift checks today']]} onChange={setTab} />
        {(tab === 'all' || tab === 'faults') && <PeriodPick value={month} months={months} onChange={setMonth} allLabel="All time" />}
        {tab === 'all' && <Pick value={loom} options={looms} onChange={setLoom} label="Loom" />}
      </PageBar>
      <h2 class="printonly">Tashi Creation · {title}</h2>
      <Chips
        items={[
          { label: 'Not repaired now', value: open.filter((b) => b.state === 'open').length, tone: open.length ? 'bad' : 'good' },
          { label: 'Looms stopped now', value: stoppedNow, tone: stoppedNow ? 'bad' : 'good' },
          { label: 'Repairs in ' + (month === 'all' ? 'all time' : monthLabel(month)), value: inMonth.length },
          { label: 'Average time to repair', value: hours(avg) },
          { label: 'Shift checks today', value: checkRows.filter((r) => r.start).length + ' start · ' + checkRows.filter((r) => r.end).length + ' end' },
        ]}
      />
      {tab === 'open' && <DataTable cols={bdCols} rows={open} initial={{ key: 'at', dir: 1 }} empty="Nothing is broken. Every repair is done." />}
      {tab === 'all' && <DataTable cols={bdCols} rows={inMonth} initial={{ key: 'at', dir: -1 }} empty="No repairs reported in this month." />}
      {tab === 'faults' && <DataTable cols={fCols} rows={fRows} initial={{ key: 'at', dir: -1 }} empty="No saree faults sent in this month." />}
      {tab === 'checks' && <DataTable cols={cCols} rows={checkRows} initial={{ key: 'worker', dir: 1 }} empty="No shift checks yet today." />}
      <p class="small muted noprint" style="margin-top:10px">Workers report from their job card. Who gets the call for each kind of repair, and the supervisors, are set in Workers & machines › More › Repairs and supervisors.</p>
    </>
  );
}
