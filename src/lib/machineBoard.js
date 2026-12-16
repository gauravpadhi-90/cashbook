// The machine status board: every loom by its machine group, coloured by its breakdowns.
// green (running), red (stopped: an urgent breakdown not repaired), yellow (a repair is waiting but
// the loom still runs). Read from the public board the Google script keeps (open breakdowns).

// Open breakdowns of one loom (closed ones are gone from the board already).
export function openOn(open, machineId) {
  return (open || []).filter((b) => b && b.machineId === machineId && b.state !== 'closed');
}

// 'stopped' | 'biram' | 'waiting' | 'running'; repaired = fixed, the worker still to check it.
// biram: Beam beran sent and its Beam pessing not yet (purple). biram map: { machineId: { at, worker } }.
export function machineStatus(open, machineId, biram, grey, app) {
  const list = openOn(open, machineId);
  const notFixed = list.filter((b) => b.state === 'open');
  const beam = app && app.biram ? purpleOn(app.biram, app.biramAt, biram, machineId) : (biram && biram[machineId]) || null;
  const state = notFixed.some((b) => b.urgent) ? 'stopped' : beam ? 'biram' : notFixed.length ? 'waiting' : grey && grey.includes(machineId) ? 'grey' : 'running';
  return { state, list, repaired: list.some((b) => b.state === 'repaired'), beam };
}

// A worker sees only the groups of the looms he works on (a loom in no group: only that loom).
export function rowsFor(rows, names) {
  if (!names) return rows;
  const out = [];
  for (const r of rows) {
    const his = r.machines.filter((m) => names.has(m.name));
    if (!his.length) continue;
    out.push(r.name ? r : { ...r, machines: his });
  }
  return out;
}

const byNum = (a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true });

// groups: [{ name, ids: [machine id] }]; machines: [{ id, name }] (the working looms).
// Rows: [{ name, machines: [{ id, name }] }], each group in its order, then any loom in no group.
export function boardRows(groups, machines, otherName = 'Other') {
  const byId = {};
  for (const m of machines || []) byId[m.id] = m;
  const used = new Set();
  const rows = [];
  for (const g of groups || []) {
    if (!g || !g.name) continue;
    const ms = (g.ids || []).map((id) => byId[id]).filter(Boolean).sort(byNum);
    ms.forEach((m) => used.add(m.id));
    if (ms.length) rows.push({ name: g.name, machines: ms });
  }
  const rest = (machines || []).filter((m) => !used.has(m.id)).sort(byNum);
  if (rest.length) rows.push({ name: rows.length ? otherName : '', machines: rest });
  return rows;
}

// How long a breakdown has been waiting: "45 min", "2 h 15 min", "3 days 4 h".
export function pendingFor(at, now = Date.now()) {
  const min = Math.max(0, Math.floor((now - (at || now)) / 60000));
  if (min < 60) return Math.max(1, min) + ' min';
  const h = Math.floor(min / 60);
  if (h < 24) return h + ' h' + (min % 60 ? ' ' + (min % 60) + ' min' : '');
  const d = Math.floor(h / 24);
  return d + (d === 1 ? ' day' : ' days') + (h % 24 ? ' ' + (h % 24) + ' h' : '');
}

// What the public machine list keeps for the board: groups by machine id, every working loom.
export function boardGroups(machineGroups, machineList) {
  const live = new Set((machineList || []).filter((m) => m.active !== false).map((m) => m.id));
  return (machineGroups || [])
    .filter((g) => g && g.name)
    .map((g) => ({ name: g.name, ids: (g.machineIds || []).filter((id) => live.has(id)) }));
}
export function boardMachines(machineList) {
  return (machineList || []).filter((m) => m.active !== false && m.name).map((m) => ({ id: m.id, name: m.name })).sort(byNum);
}

// Repair kinds with no repair person picked (a breakdown of that kind rings only the supervisors).
export function noRepairKinds(setup) {
  return ((setup && setup.types) || [])
    .filter((t) => t && t.name && !(t.people || []).length)
    .map((t) => String(t.name));
}

// The new looms (machine no. 9 to 20) show grey on the board until their first Beam pasrami is saved.
export const GREY_FROM = 9;
export const GREY_TO = 20;
export function waitingPasrami(machines, beams) {
  const has = new Set((beams || []).filter((b) => b.how === 'pasrami').map((b) => b.machineId));
  return (machines || [])
    .filter((m) => {
      const n = Number(String(m.name || '').trim());
      return Number.isInteger(n) && n >= GREY_FROM && n <= GREY_TO && !has.has(m.id);
    })
    .map((m) => m.id)
    .sort();
}

const istDay = (t) => new Date(t + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const ms = (v) => (typeof v === 'number' ? v : v && typeof v.toMillis === 'function' ? v.toMillis() : v && v.seconds ? v.seconds * 1000 : 0);

// Which looms show purple (Beam beran) now, worked out by the Salary app from the beams and the
// job card reports, the same way the Google script does: a loom whose newest report of the last
// 7 days is Beam beran, or whose current beam is marked beran in the office with no Beam pessing
// sent after it. Beam pessing clears it. { machineId: { at, worker, slots } }
export function purpleNow(beams, reports, now) {
  const since = now - 7 * 24 * 3600 * 1000;
  const latest = {};
  for (const r of reports || []) {
    const at = ms(r.at);
    if (!r.machineId || !(at > since) || r.state === 'no') continue;
    if (!latest[r.machineId] || at > latest[r.machineId].at) latest[r.machineId] = { ...r, at };
  }
  // A Beam pessing (or pasrami) saved in the office after a worker's Beam beran clears it too.
  const out = {};
  for (const mid in latest) {
    const r = latest[mid];
    if (r.kind === 'pass') continue;
    const saved = (beams || []).some((x) => x.machineId === mid && (ms(x.at) > r.at || (x.date && x.date > istDay(r.at))));
    if (!saved) out[mid] = { at: r.at, worker: String(r.worker || ''), slots: r.slots || [] };
  }
  const cur = {};
  for (const x of beams || []) {
    if (!x.machineId) continue;
    const k = x.machineId + ':' + x.slot;
    const c = cur[k];
    if (!c || x.date > c.date || (x.date === c.date && ms(x.at) > ms(c.at))) cur[k] = x;
  }
  for (const k in cur) {
    const b = cur[k];
    if (!b.finished || !b.finished.date || out[b.machineId]) continue;
    const finAt = ms(b.finished.at) || Date.parse(b.finished.date + 'T00:00:00+05:30') || 0;
    const lr = latest[b.machineId];
    if (lr && lr.kind === 'pass' && lr.at > finAt) continue;
    out[b.machineId] = { at: finAt, worker: String(b.finished.sentBy || b.finished.by || ''), slots: [b.slot] };
  }
  return out;
}

// The board's purple: the app's own list (kept up to date each time the Salary app is open) and,
// for a Beam beran a worker sent after that list was made, the Google script's.
export function purpleOn(appList, appAt, scriptList, machineId) {
  const a = appList && appList[machineId];
  if (a) return a;
  const s = scriptList && scriptList[machineId];
  if (s && !(appAt > (s.at || 0))) return s;
  return null;
}
