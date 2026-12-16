// The machine status board: every loom by its machine group, coloured by its breakdowns.
// green (running), red (stopped: an urgent breakdown not repaired), yellow (a repair is waiting but
// the loom still runs). Read from the public board the Google script keeps (open breakdowns).

// Open breakdowns of one loom (closed ones are gone from the board already).
export function openOn(open, machineId) {
  return (open || []).filter((b) => b && b.machineId === machineId && b.state !== 'closed');
}

// 'stopped' | 'biram' | 'waiting' | 'running'; repaired = fixed, the worker still to check it.
// biram: Beam beran sent and its Beam pessing not yet (purple). biram map: { machineId: { at, worker } }.
export function machineStatus(open, machineId, biram, grey) {
  const list = openOn(open, machineId);
  const notFixed = list.filter((b) => b.state === 'open');
  const beam = (biram && biram[machineId]) || null;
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
