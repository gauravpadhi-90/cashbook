// Everything the salary app can change. Data lives under salary/jacquard in the cashbook's Firebase.
// Pays and advances given in cash also go into the jacquard cashbook, so the daily cash count still matches.
import { NOW, DEL } from './now.js';
import { todayIST } from '../lib/dates.js';
import { entrySummary } from '../lib/history.js';
import { cardDay, workersInDay, buildCardDays, cardIds, masterId, viewerDocs, dayChanges, periodLabel, sortByName, pinSecret, newSecret, validPin, faultsId, tasksId, cardIndex } from '../lib/salary.js';
import { HOW, HOW_UNIT, FROM_START } from '../lib/pnl.js';
import { LOAN_TYPES } from '../lib/loans.js';

const UNIT = 'jacquard';
// Shown as the name on an old job card address (made safe): a phone still on the old page reads it.
export const MOVED_NOTE = '🔄 Close the app and open it again · ऐप बंद करके फिर खोलें · ଆପ୍ ବନ୍ଦ କରି ପୁଣି ଖୋଲନ୍ତୁ';

// One box of a date's sheet changed: the whole day after the change, and the patch that writes only that box.
// box: { kind: 'm', machineId, workerId } meters · { kind: 'inc', machineId, workerId, reason } incentive ·
//      { kind: 'att', workerId } attendance. value: meters (18 or "18+6"), 'P' | 'H' | 'A', or null to empty it.
export function cellChange(before, box, value) {
  const b = before || {};
  const after = JSON.parse(JSON.stringify({ meters: b.meters || {}, incentive: b.incentive || {}, attendance: b.attendance || {} }));
  if (typeof b.reading === 'number') after.reading = b.reading;
  // { kind: 'pwr' }: the DGVCL meter reading typed that morning (for the P&L app's electricity).
  // box.at: when it was read (22 Dec 2026), kept as checks.readingAt so the units go by the hour.
  if (box.kind === 'pwr') {
    if (value == null) delete after.reading;
    else after.reading = value;
    const patch = { reading: value == null ? DEL : value };
    if (value == null) patch.checks = { readingAt: DEL };
    else if (box.at > 0) patch.checks = { readingAt: box.at };
    return { after, patch };
  }
  const w = box.workerId;
  if (box.kind === 'm') {
    const cells = (after.meters[box.machineId] = after.meters[box.machineId] || {});
    if (value == null) delete cells[w];
    else cells[w] = value;
    return { after, patch: { meters: { [box.machineId]: { [w]: value == null ? DEL : value } } } };
  }
  if (box.kind === 'inc') {
    if (value == null) {
      delete after.incentive[w];
      return { after, patch: { incentive: { [w]: DEL } } };
    }
    const inc = { machineId: box.machineId, meters: value, reason: String(box.reason || '').trim() };
    after.incentive[w] = inc;
    return { after, patch: { incentive: { [w]: inc } } };
  }
  if (value == null) delete after.attendance[w];
  else after.attendance[w] = value;
  return { after, patch: { attendance: { [w]: value == null ? DEL : value } } };
}

export function makeSalaryStore(backend) {
  const S = (...rest) => ['salary', UNIT, ...rest];
  const B = (...rest) => ['books', UNIT, ...rest];
  const log = (item) => ({ path: S('log', backend.newId()), mode: 'set', data: { ...item, at: NOW } });

  // A cash-out entry in the jacquard cashbook (with its own history line there).
  function cashEntry(draft, by) {
    const id = backend.newId();
    const data = { ...draft, type: 'out', by, createdAt: Date.now(), addedAt: NOW };
    return {
      id,
      writes: [
        { path: B('entries', id), mode: 'set', data },
        { path: B('log', backend.newId()), mode: 'set', data: { action: 'add', entryId: id, after: entrySummary(data), by, at: NOW } },
      ],
    };
  }
  function binCashEntry(entryId, summary, by) {
    return [
      { path: B('entries', entryId), mode: 'update', data: { deleted: true, deletedBy: by, deletedAt: NOW } },
      { path: B('log', backend.newId()), mode: 'set', data: { action: 'delete', entryId, before: summary, by, at: NOW } },
    ];
  }

  // The writes of one worker's pay for a period (a cash pay also writes the jacquard cashbook).
  function payWrites({ period, worker, payInfo, calc, advanceCut, mode, by }) {
    const net = Math.max(0, calc.gross - advanceCut);
    const pid = period + '_' + worker.id;
    const today = todayIST();
    const record = {
      period,
      workerId: worker.id,
      name: worker.name,
      kind: worker.kind,
      meters: calc.meters,
      incMeters: calc.incMeters,
      meterPay: calc.meterPay,
      incPay: calc.incPay,
      base: calc.base,
      absentCut: calc.absentCut,
      ...(worker.kind === 'beam' ? { beams: calc.beams || 0, beamPay: calc.beamPay || 0 } : {}),
      gross: calc.gross,
      advanceCut,
      net,
      mode,
      paidOn: today,
      paidBy: by,
      paidAt: NOW,
    };
    const writes = [];
    if (mode === 'cash' && net > 0) {
      const c = cashEntry({ date: today, amount: net / 100, category: worker.kind === 'monthly' ? 'Salary' : 'Wages', note: worker.name + ' · ' + (worker.kind === 'beam' ? 'Beam pessing ' + (calc.beams || 0) + ' · ' : '') + periodLabel(period), salaryPay: pid }, by);
      record.cashEntryId = c.id;
      writes.push(...c.writes);
    }
    writes.push({ path: S('pays', pid), mode: 'set', data: record });
    if (payInfo && payInfo.payId) {
      writes.push({
        path: S('cardPay', payInfo.payId),
        mode: 'merge',
        data: { name: worker.name, periods: { [period]: { meters: calc.meters, gross: calc.gross, paidOn: today, mode, kind: worker.kind } } },
      });
    }
    writes.push(log({ action: 'pay', period, name: worker.name, gross: calc.gross, advanceCut, net, mode, by }));
    return writes;
  }


  return {
    mode: backend.mode,
    onAuth: backend.onAuth,
    signIn: backend.signIn,
    signOut: backend.signOut,
    watchCol: (path, cb) => backend.watchCol(S(...path), cb),
    watchDoc: (path, cb) => backend.watchDoc(S(...path), cb),
    readDoc: (path) => backend.read(S(...path)),
    // The change history since a time (newest first), read once: for the sheet entries card.
    recentLog: (sinceMs) => backend.recent(S('log'), sinceMs, 1500),
    // The Shift end checks saved by the Google script from a date on (the Shift end report).
    shiftChecksSince: (date) => backend.since(S('shiftChecks'), 'date', date, 2000),

    // The unit's salary settings document (holds the supervisors' emails).
    ensureConfig() {
      return backend.commit([{ path: S(), mode: 'merge', data: { unit: UNIT } }]);
    },

    // worker: { id?, name, kind, active }; pay: { amount, pin }; old: previous worker + pay (when editing)
    // office: { id, others } when a master PIN is set: the office list is rewritten with this worker in it.
    // parts: what this login may change (P&L › Setup › Logins): staff (name, kind, still working) needs
    // Salary · workers & machines; pay (salary and PIN, so also his job card) needs Salary · pay.
    // secret: the job cards' secret once they are made safe (pinSecret of the pay settings).
    async saveWorker({ worker, pay, old, oldPay, days, machineNames, pays, by, office, secret = '', parts = { staff: true, pay: true } }) {
      const id = worker.id || backend.newId();
      if (!parts.pay) {
        // Name, kind and still working only. His job card (if he has one) gets the new name.
        const cardId = old && old.cardId;
        const writes = [{ path: S('workers', id), mode: old ? 'merge' : 'set', data: { name: worker.name, kind: worker.kind, active: worker.active !== false } }];
        if (cardId) writes.push({ path: S('cards', cardId), mode: 'merge', data: { name: worker.name, kind: worker.kind } });
        writes.push(log({ action: old ? 'worker-edit' : 'worker-add', name: worker.name, kind: worker.kind, by }));
        await backend.commit(writes);
        return id;
      }
      if (!parts.staff && old) worker = { ...worker, name: old.name, kind: old.kind, active: old.active !== false };
      const { cardId, payId } = await cardIds(pay.pin, secret);
      const writes = [
        parts.staff || !old
          ? { path: S('workers', id), mode: 'set', data: { name: worker.name, kind: worker.kind, active: worker.active !== false, cardId } }
          : { path: S('workers', id), mode: 'merge', data: { cardId } },
        { path: S('workerPay', id), mode: 'set', data: { amount: Number(pay.amount) || 0, pin: pay.pin, payId, upadCut: Math.max(0, Math.round(Number(pay.upadCut) || 0)) } },
      ];
      if (!parts.staff && old && old.cardId === cardId) writes.shift(); // same PIN: his worker record stays as it is
      const pinChanged = !oldPay || oldPay.pin !== pay.pin;
      if (pinChanged) {
        // Job card moves to the new PIN: rebuilt from the day sheets and the pays.
        const periods = {};
        for (const p of pays || []) {
          if (p.workerId === id) periods[p.period] = { meters: p.meters || 0, gross: p.gross, paidOn: p.paidOn, mode: p.mode, kind: p.kind };
        }
        writes.push({ path: S('cards', cardId), mode: 'set', data: { name: worker.name, kind: worker.kind, days: buildCardDays(days || {}, id, machineNames || {}) } });
        writes.push({ path: S('cardPay', payId), mode: 'set', data: { name: worker.name, periods } });
        if (old && old.cardId && old.cardId !== cardId) writes.push({ path: S('cards', old.cardId), mode: 'delete' });
        if (oldPay && oldPay.payId && oldPay.payId !== payId) writes.push({ path: S('cardPay', oldPay.payId), mode: 'delete' });
      } else {
        writes.push({ path: S('cards', cardId), mode: 'merge', data: { name: worker.name, kind: worker.kind } });
        writes.push({ path: S('cardPay', payId), mode: 'merge', data: { name: worker.name } });
      }
      if (office && office.id) {
        const me = { name: worker.name, kind: worker.kind, active: worker.active !== false, cardId, payId };
        const list = sortByName((office.others || []).filter((x) => x.cardId !== cardId).concat(me));
        writes.push({ path: S('cards', office.id), mode: 'merge', data: { office: true, workers: list } }); // keeps the groups
      }
      writes.push(log({ action: old ? 'worker-edit' : 'worker-add', name: worker.name, kind: worker.kind, by }));
      await backend.commit(writes);
      return id;
    },

    saveDesign({ id, name, rate, active }, by, isNew) {
      const did = id || backend.newId();
      return backend.commit([
        { path: S('designs', did), mode: 'set', data: { name, rate: Number(rate), active: active !== false } },
        // The name (not the rate) also goes where the supervisor can read it.
        { path: S(), mode: 'merge', data: { designNames: { [did]: { name, active: active !== false } } } },
        log({ action: isNew ? 'design-add' : 'design-edit', name, rate: Number(rate), by }),
      ]);
    },

    // jacquard: 960 | 1056 | 1408 (0 = not set). An existing machine keeps its other fields.
    // newLayout: a 960 loom changed to the new hook layout (src/lib/hookLayout.js).
    saveMachine({ id, name, active, designs, beams, jacquard, newLayout, pendriveAs }, by, isNew) {
      const mid = id || backend.newId();
      const j = {
        ...(jacquard ? { jacquard, newLayout: jacquard === 960 && !!newLayout } : {}),
        ...(pendriveAs === 'ep' || pendriveAs === 'bmp' ? { pendriveAs } : {}),
      };
      const write = isNew || !id
        ? { path: S('machines', mid), mode: 'set', data: { name, active: active !== false, designs: designs || [], beams: beams || [], ...j } }
        : { path: S('machines', mid), mode: 'update', data: { name, active: active !== false, ...j } };
      return backend.commit([
        write,
        log({ action: isNew ? 'machine-add' : 'machine-edit', name, by }),
      ]);
    },

    // Puts a design on a machine from a date (replacing a change on the same date).
    setMachineDesign(machine, designId, from, designName, by) {
      const designs = (machine.designs || []).filter((d) => d.from !== from).concat({ from, designId });
      designs.sort((a, b) => (a.from < b.from ? -1 : 1));
      return backend.commit([
        { path: S('machines', machine.id), mode: 'update', data: { designs } },
        log({ action: 'machine-design', name: machine.name, design: designName, from, by }),
      ]);
    },

    // The day sheet: meters per machine and worker, incentive meters, attendance.
    // Also updates the job card of every worker whose day changed.
    saveDay({ date, before, after, workers, machineNames, workerNames, by }) {
      const changes = dayChanges(before, after, { ...machineNames, ...workerNames });
      if (!changes.length) return Promise.resolve(false);
      const writes = [
        {
          path: S('days', date),
          mode: 'set',
          data: {
            meters: after.meters || {},
            incentive: after.incentive || {},
            attendance: after.attendance || {},
            ...(typeof after.reading === 'number' ? { reading: after.reading } : {}),
            updatedBy: by,
            updatedAt: NOW,
          },
        },
      ];
      const ids = new Set([...workersInDay(before), ...workersInDay(after)]);
      for (const w of ids) {
        const worker = workers[w];
        if (!worker || !worker.cardId) continue;
        const c = cardDay(after, w, machineNames);
        writes.push({ path: S('cards', worker.cardId), mode: 'merge', data: { days: { [date]: c ? { ...c, inc: DEL } : DEL } } });
      }
      writes.push(log({ action: 'day', date, changes, by }));
      return backend.commit(writes).then(() => true);
    },

    // The sheet: each item is one box of one date. Only that box is written (merge), so two phones
    // filling different boxes never overwrite each other. Updates the job card of the worker whose
    // day changed, and writes one history line per date. Returns how many dates changed.
    // items: [{ date, before: saved day or null, after: the whole day after the change, patch }]
    saveCells({ items, workers, machineNames, workerNames, by }) {
      const writes = [];
      const cards = {};
      let changed = 0;
      for (const { date, before, after, patch } of items) {
        const changes = dayChanges(before || {}, after, { ...machineNames, ...workerNames });
        if (!changes.length) continue;
        changed += 1;
        writes.push({ path: S('days', date), mode: 'merge', data: { ...patch, updatedBy: by, updatedAt: NOW } });
        for (const w of new Set([...workersInDay(before), ...workersInDay(after)])) {
          const worker = workers[w];
          if (!worker || !worker.cardId) continue;
          const was = cardDay(before, w, machineNames);
          const now = cardDay(after, w, machineNames);
          if (JSON.stringify(was) === JSON.stringify(now)) continue;
          cards[worker.cardId] = cards[worker.cardId] || {};
          cards[worker.cardId][date] = now ? { ...now, inc: DEL } : DEL; // incentive is not on the card
        }
        writes.push(log({ action: 'day', date, changes, by }));
      }
      for (const [cardId, ds] of Object.entries(cards)) writes.push({ path: S('cards', cardId), mode: 'merge', data: { days: ds } });
      if (!changed) return Promise.resolve(0);
      return backend.commit(writes).then(() => changed);
    },

    // The Today checklist: a loom's stop reason or a manual tick on a date (merge, so it never touches
    // the meters). patch: from lib/today.js stopPatch / checkPatch. change: words for the history.
    saveDayMark({ date, patch, change, by }) {
      return backend.commit([
        { path: S('days', date), mode: 'merge', data: { ...patch, updatedBy: by, updatedAt: NOW } },
        log({ action: 'day-mark', date, change, by }),
      ]);
    },

    // Takes away the design change made on a date (the design before it carries on).
    removeMachineDesign(machine, from, by) {
      const designs = (machine.designs || []).filter((d) => d.from !== from);
      return backend.commit([
        { path: S('machines', machine.id), mode: 'update', data: { designs } },
        log({ action: 'machine-design-remove', name: machine.name, from, by }),
      ]);
    },

    // Design names (without rates) for the supervisor's sheet, kept in the unit's settings document.
    syncDesignNames(designList) {
      const designNames = {};
      for (const d of designList) designNames[d.id] = { name: d.name, active: d.active !== false };
      return backend.commit([{ path: S(), mode: 'merge', data: { designNames } }]);
    },

    // The office's master PIN: kept with the pay settings (owner only); the list of every worker's
    // card is stored where only that PIN finds it. The PIN itself never goes into the history.
    async setMasterPin({ pin, old, index, groups, secret = '' }, by) {
      const id = await masterId(pin, secret);
      const g = groups || [];
      const writes = [
        { path: S('workerPay', '_master'), mode: 'set', data: { pin, listId: id, groupsSig: JSON.stringify(g) } },
        { path: S('cards', id), mode: 'set', data: { office: true, workers: index || [], groups: g } },
      ];
      if (old && old.listId && old.listId !== id) writes.push({ path: S('cards', old.listId), mode: 'delete' });
      writes.push(log({ action: old ? 'master-change' : 'master-set', by }));
      await backend.commit(writes);
      return id;
    },

    // Who may open other workers' job cards (viewers: { workerId: 'look' | 'send' }). Their lists are
    // rewritten; lists no longer needed are deleted. by: null when only bringing the lists up to date.
    async saveViewers({ viewers, old, workerList, workerPay }, by) {
      const { docs, sig } = await viewerDocs(viewers, workerList, workerPay);
      const ids = Object.keys(docs);
      const writes = ids.map((id) => ({ path: S('cards', id), mode: 'set', data: docs[id] }));
      for (const id of (old && old.ids) || []) if (!docs[id]) writes.push({ path: S('cards', id), mode: 'delete' });
      writes.push({ path: S('workerPay', '_viewers'), mode: 'set', data: { list: viewers || {}, ids, sig } });
      if (by) writes.push(log({ action: 'viewers', change: ids.length + ' may open other job cards', by }));
      await backend.commit(writes);
    },

    // Make job cards safe (Salary › More › Workers, the owner, once the Google script is version 31):
    // every job card, pay card, saree-fault and task record moves to addresses that also use a new
    // secret, and so do the office list and the lists of who may open other cards. Copies come first
    // (nothing changes for anyone if this stops half way), then one save switches every worker over,
    // then the old records go. Each old card keeps a note for a week (moved: no pay, no days), so a
    // phone still showing the old page says to close the app and open it again.
    async makeCardsSafe({ workerList, workerPay, by }) {
      if (pinSecret(workerPay)) throw Object.assign(new Error('already-safe'), { code: 'already-safe' });
      const secret = newSecret();
      const fresh = { ...workerPay, _secret: { key: secret } };
      const list = [];
      const copies = [];
      const gone = [];
      const notes = [];
      const people = workerList.filter((w) => workerPay[w.id] && validPin(workerPay[w.id].pin));
      const plan = await Promise.all(people.map(async (w) => {
        const p = workerPay[w.id];
        const was = await cardIds(p.pin);
        const now = await cardIds(p.pin, secret);
        const from = { card: w.cardId || was.cardId, pay: p.payId || was.payId };
        const [card, payCard, faults, tasks] = await Promise.all([
          backend.read(S('cards', from.card)),
          backend.read(S('cardPay', from.pay)),
          backend.read(S('cards', await faultsId(from.card))),
          backend.read(S('cards', await tasksId(from.card))),
        ]);
        return { w, p, from, now, card, payCard, faults, tasks, faultsTo: await faultsId(now.cardId), tasksTo: await tasksId(now.cardId), faultsFrom: await faultsId(from.card), tasksFrom: await tasksId(from.card) };
      }));
      for (const x of plan) {
        fresh[x.w.id] = { ...x.p, payId: x.now.payId };
        list.push({ ...x.w, cardId: x.now.cardId });
        if (x.card) {
          copies.push({ path: S('cards', x.now.cardId), mode: 'set', data: x.card });
          notes.push(x.from.card);
        }
        if (x.payCard) {
          copies.push({ path: S('cardPay', x.now.payId), mode: 'set', data: x.payCard });
          gone.push(S('cardPay', x.from.pay));
        }
        if (x.faults) {
          copies.push({ path: S('cards', x.faultsTo), mode: 'set', data: x.faults });
          gone.push(S('cards', x.faultsFrom));
        }
        if (x.tasks) {
          copies.push({ path: S('cards', x.tasksTo), mode: 'set', data: x.tasks });
          gone.push(S('cards', x.tasksFrom));
        }
      }
      for (const w of workerList) if (!list.some((x) => x.id === w.id)) list.push(w);
      // The switch: the secret, each worker's new addresses, the office list and who may open others.
      const sw = [
        { path: S('workerPay', '_secret'), mode: 'set', data: { key: secret, at: NOW, by, notes, until: Date.now() + 7 * 86400000 } },
      ];
      for (const x of plan) {
        sw.push({ path: S('workers', x.w.id), mode: 'merge', data: { cardId: x.now.cardId } });
        sw.push({ path: S('workerPay', x.w.id), mode: 'merge', data: { payId: x.now.payId } });
      }
      const m = workerPay._master;
      if (m && m.listId && m.pin) {
        const oldList = await backend.read(S('cards', m.listId));
        const id = await masterId(m.pin, secret);
        sw.push({ path: S('cards', id), mode: 'set', data: { office: true, workers: cardIndex(list, fresh), groups: (oldList && oldList.groups) || [] } });
        sw.push({ path: S('workerPay', '_master'), mode: 'merge', data: { listId: id } });
        if (id !== m.listId) gone.push(S('cards', m.listId));
      }
      const v = workerPay._viewers;
      if (v && v.list) {
        const { docs, sig } = await viewerDocs(v.list, list, fresh);
        for (const [id, data] of Object.entries(docs)) sw.push({ path: S('cards', id), mode: 'set', data });
        for (const id of v.ids || []) if (!docs[id]) gone.push(S('cards', id));
        sw.push({ path: S('workerPay', '_viewers'), mode: 'set', data: { list: v.list, ids: Object.keys(docs), sig } });
      }
      const note = (id) => ({ path: S('cards', id), mode: 'set', data: { name: MOVED_NOTE, kind: '', days: {}, moved: true } });
      sw.push(log({ action: 'cards-safe', change: plan.length + ' job cards', by }));
      if (sw.length + notes.length > 450) throw Object.assign(new Error('too-many'), { code: 'too-many' });
      for (const id of notes) sw.push(note(id));
      const chunks = (ws) => {
        const out = [];
        for (let i = 0; i < ws.length; i += 400) out.push(ws.slice(i, i + 400));
        return out;
      };
      for (const c of chunks(copies)) await backend.commit(c);
      await backend.commit(sw);
      for (const c of chunks(gone.map((path) => ({ path, mode: 'delete' })))) await backend.commit(c);
      return { cards: plan.length };
    },

    // A week after the job cards were made safe, the notes at the old card addresses go.
    clearMovedNotes(secretDoc) {
      const writes = (secretDoc.notes || []).map((id) => ({ path: S('cards', id), mode: 'delete' }));
      writes.push({ path: S('workerPay', '_secret'), mode: 'merge', data: { notes: [] } });
      return backend.commit(writes);
    },

    removeMasterPin(old, by) {
      const writes = [{ path: S('workerPay', '_master'), mode: 'delete' }];
      if (old && old.listId) writes.push({ path: S('cards', old.listId), mode: 'delete' });
      writes.push(log({ action: 'master-remove', by }));
      return backend.commit(writes);
    },

    // Machine groups for the office views of the job card page, kept in the salary settings:
    // [{ id, name, machineIds }]. change: a line for the history ("added group Line 1 (M1, M2)").
    // Who repairs what, and who the supervisors are (read by the Google script for the job cards).
    saveRepairs({ types, supervisors }, by) {
      return backend.commit([
        { path: S('repairs', 'setup'), mode: 'set', data: { types, supervisors, by, at: NOW } },
        log({ action: 'repairs', change: types.length + ' repair kinds, ' + supervisors.length + ' supervisors', by }),
      ]);
    },

    saveMachineGroups(groups, by, change) {
      return backend.commit([{ path: S(), mode: 'merge', data: { machineGroups: groups } }, log({ action: 'groups', change, by })]);
    },

    // The office list gets the groups by machine name. groupsSig remembers what was written last.
    syncOfficeGroups(master, groups) {
      return backend.commit([
        { path: S('cards', master.listId), mode: 'merge', data: { groups } },
        { path: S('workerPay', '_master'), mode: 'merge', data: { groupsSig: JSON.stringify(groups) } },
      ]);
    },

    // Finalises one worker's pay for a period. Cash pays also go into the jacquard cashbook.
    payWorker(args) {
      return backend.commit(payWrites(args));
    },

    // Pay day: several workers paid together (Pay all in cash), all or none. items: [{ worker,
    // payInfo, calc, advanceCut }]. Big lists go in parts of 80 workers (a save holds 500 writes).
    async payWorkers({ period, items, mode, by }) {
      for (let i = 0; i < items.length; i += 80) {
        const writes = [];
        for (const it of items.slice(i, i + 80)) writes.push(...payWrites({ ...it, period, mode, by }));
        await backend.commit(writes);
      }
    },

    undoPay(pay, payInfo, by) {
      const writes = [{ path: S('pays', pay.id), mode: 'delete' }];
      if (pay.cashEntryId) {
        writes.push(...binCashEntry(pay.cashEntryId, { date: pay.paidOn, type: 'out', amount: pay.net / 100, category: pay.kind === 'monthly' ? 'Salary' : 'Wages', note: pay.name + ' · ' + periodLabel(pay.period) }, by));
      }
      if (payInfo && payInfo.payId) writes.push({ path: S('cardPay', payInfo.payId), mode: 'merge', data: { periods: { [pay.period]: DEL } } });
      writes.push(log({ action: 'unpay', period: pay.period, name: pay.name, net: pay.net, by }));
      return backend.commit(writes);
    },

    // A Beam pasrami payment: the ticked pasrami beams, the bill typed by hand, paid, discount and
    // what is still pending (earlier pending it settles counts in). Cash also goes in the cashbook
    // (as Wages, so the P&L doesn't count it twice: it counts the payment itself).
    savePasramiPay({ date, beams, settles, bill, paid, discount, pending, mode, remark, email }, by) {
      const id = backend.newId();
      const machines = [...new Set(beams.map((b) => b.machineName))];
      const record = {
        date,
        beamIds: beams.map((b) => b.id),
        machines,
        bill: Number(bill) || 0,
        paid: Number(paid) || 0,
        discount: Number(discount) || 0,
        pending: Number(pending) || 0,
        mode,
        remark: String(remark || '').trim().slice(0, 200),
        settles: settles || [],
        email,
        by,
        at: NOW,
      };
      const writes = [];
      if (mode === 'cash' && record.paid > 0) {
        const c = cashEntry({ date, amount: record.paid, category: 'Wages', note: 'Beam pasrami' + (machines.length ? ' · ' + machines.join(', ') : ' · earlier pending') + (record.remark ? ' · ' + record.remark : ''), pasramiPay: id }, by);
        record.cashEntryId = c.id;
        writes.push(...c.writes);
      }
      writes.push({ path: S('pasramiPays', id), mode: 'create', data: record });
      writes.push(log({ action: 'pasrami-pay', name: machines.join(', ') || 'earlier pending', amount: record.paid, mode, date, by }));
      return backend.commit(writes);
    },

    deletePasramiPay(pay, by) {
      const writes = [{ path: S('pasramiPays', pay.id), mode: 'delete' }];
      if (pay.cashEntryId) {
        writes.push(...binCashEntry(pay.cashEntryId, { date: pay.date, type: 'out', amount: pay.paid, category: 'Wages', note: 'Beam pasrami · ' + (pay.machines || []).join(', ') }, by));
      }
      writes.push(log({ action: 'pasrami-unpay', name: (pay.machines || []).join(', ') || 'earlier pending', amount: pay.paid, by }));
      return backend.commit(writes);
    },

    // An advance (upad). Given in cash, it also goes into the jacquard cashbook, under the category
    // picked there (the cashbook's own "Advance", say) or "Advance (upad)"; the cash entry knows its
    // upad (advanceId), so it is changed in the Salary app only. Returns the upad's id.
    addAdvance({ worker, date, amount, note, mode, category }, by) {
      const id = backend.newId();
      const cat = String(category || '').trim() || 'Advance';
      const record = { workerId: worker.id, name: worker.name, date, amount: Number(amount), note: note || '', mode, by, at: NOW };
      const writes = [];
      if (mode === 'cash') {
        const c = cashEntry({ date, amount: Number(amount), category: cat, note: worker.name + (note ? ' · ' + note : ''), advanceId: id }, by);
        record.cashEntryId = c.id;
        record.category = cat;
        writes.push(...c.writes);
      }
      writes.push({ path: S('advances', id), mode: 'set', data: record });
      writes.push(log({ action: 'advance', name: worker.name, amount: Number(amount), mode, date, by }));
      return backend.commit(writes).then(() => id);
    },

    removeAdvance(adv, by) {
      const writes = [{ path: S('advances', adv.id), mode: 'update', data: { deleted: true, deletedBy: by, deletedAt: NOW } }];
      if (adv.cashEntryId) {
        writes.push(...binCashEntry(adv.cashEntryId, { date: adv.date, type: 'out', amount: adv.amount, category: adv.category || 'Advance', note: adv.name }, by));
      }
      writes.push(log({ action: 'advance-remove', name: adv.name, amount: adv.amount, by }));
      return backend.commit(writes);
    },

    // Makes the supervisor's login and lets it into the salary app. If the email already has a login,
    // it is just let in (its own password stays). Returns { existed }.
    async addSupervisor(email, password, current, by) {
      const e = String(email || '').trim().toLowerCase();
      let existed = false;
      try {
        await backend.createLogin(e, password);
      } catch (err) {
        if (!String((err && err.code) || '').includes('email-already-in-use')) throw err;
        existed = true;
      }
      const list = Array.from(new Set([...(current || []), e]));
      await backend.commit([{ path: S(), mode: 'merge', data: { supervisors: list } }, log({ action: 'supervisor-add', email: e, by })]);
      return { existed };
    },

    removeSupervisor(email, current, by) {
      const list = (current || []).filter((x) => x !== email);
      return backend.commit([{ path: S(), mode: 'merge', data: { supervisors: list } }, log({ action: 'supervisor-remove', email, by })]);
    },
  };
}

const money = (rs) => '₹' + Number(rs || 0).toLocaleString('en-IN');
const fromWords = (from) => (!from || from <= FROM_START ? ' from the start' : ' from ' + from);

// What a loan entry was, in words (for the history).
function loanEventWords(e, name) {
  switch (e.type) {
    case 'outstanding':
      return 'updated the outstanding of ' + name + ' to ' + money(e.amount) + ' on ' + e.date + ' (difference into ' + (e.into === 'last' ? 'last' : 'this') + ' month’s interest)';
    case 'part':
      return 'added a part payment of ' + money(e.amount) + ' to ' + name + ' on ' + e.date;
    case 'rate':
      return 'changed the rate of ' + name + ' to ' + e.rate + (e.unit === 'month' ? '% a month' : '%') + ' from ' + e.date + (e.emi ? ' (EMI ' + money(e.emi) + ')' : '');
    case 'bounce':
      return 'marked the EMI of ' + e.date + ' of ' + name + ' as not paid';
    case 'late':
      return 'marked the EMI of ' + e.emi + ' of ' + name + ' as paid on ' + e.date;
    case 'used':
      return 'typed ' + name + ' used ' + money(e.amount) + ' on ' + e.date;
    case 'interest':
      return 'typed the interest of ' + name + ' for ' + e.month + ': ' + money(e.amount);
    case 'pay':
      return 'added a payment to ' + name + ' on ' + e.date + ': ' + money(e.principal || 0) + ' principal, ' + money(e.interest || 0) + ' interest';
    case 'more':
      return 'added ' + money(e.amount) + ' more taken on ' + name + ' on ' + e.date;
    default:
      return 'changed ' + name;
  }
}

// Words for the salary history (the P&L app's changes are kept there too).
export function describeSalaryLog(it) {
  const who = it.by || 'Someone';
  const r = (p) => '₹' + Math.round(p / 100).toLocaleString('en-IN');
  switch (it.action) {
    case 'day':
      return who + ' saved ' + it.date + ': ' + (it.changes || []).join(', ');
    case 'day-mark':
      return who + ' marked ' + it.date + ': ' + (it.change || '');
    case 'pay':
      return who + ' paid ' + it.name + ' for ' + periodLabel(it.period) + ': ' + r(it.net) + ' (' + it.mode + (it.advanceCut ? ', advance cut ' + r(it.advanceCut) : '') + ')';
    case 'unpay':
      return who + ' undid the pay of ' + it.name + ' for ' + periodLabel(it.period);
    case 'advance':
      return who + ' gave advance ₹' + it.amount.toLocaleString('en-IN') + ' to ' + it.name + ' (' + it.mode + ')';
    case 'advance-remove':
      return who + ' removed advance ₹' + it.amount.toLocaleString('en-IN') + ' of ' + it.name;
    case 'worker-add':
      return who + ' added worker ' + it.name;
    case 'worker-edit':
      return who + ' changed worker ' + it.name;
    case 'design-add':
    case 'design-edit':
      return who + (it.action === 'design-add' ? ' added design ' : ' changed design ') + it.name + ' (₹' + it.rate + '/m)';
    case 'machine-add':
      return who + ' added machine ' + it.name;
    case 'machine-edit':
      return who + ' changed machine ' + it.name;
    case 'machine-design':
      return who + ' put design ' + it.design + ' on ' + it.name + ' from ' + it.from;
    case 'beamq-add':
    case 'beamq-edit':
      return who + (it.action === 'beamq-add' ? ' added beam quality ' : ' changed beam quality ') + it.name + ' (' + Number(it.ends || 0).toLocaleString('en-IN') + ' ends)';
    case 'beamq-delete':
      return who + ' deleted beam quality ' + it.name;
    case 'machine-beams':
      return who + ' set the beams of ' + it.name + ': ' + it.beams;
    case 'pasrami-pay':
      return who + ' paid ₹' + Number(it.amount || 0).toLocaleString('en-IN') + ' pasrami for ' + it.name + ' (' + (it.mode === 'bank' ? 'bank' : 'cash') + ', ' + it.date + ')';
    case 'pasrami-unpay':
      return who + ' deleted a pasrami payment for ' + it.name;
    case 'beam-pasrami':
      return who + ' saved a pasrami on ' + it.name + ' (' + it.beams + ', ' + it.date + ')';
    case 'beam-pass':
      return who + ' saved a pessing on ' + it.name + ' (' + it.beams + ', ' + it.date + ')';
    case 'beam-edit':
      return who + ' changed the pessing of ' + it.name + ' ' + it.beams + ' (' + it.date + ')';
    case 'beam-delete':
      return who + ' deleted the pessing of ' + it.name + ' ' + it.beams + ' (' + it.date + ')';
    case 'beam-finish':
      return who + ' marked ' + it.name + ' ' + it.beams + ' beran on ' + it.date;
    case 'beam-unfinish':
      return who + ' marked ' + it.name + ' ' + it.beams + ' as running again';
    case 'beam-rates':
      return who + ' set the pessing charge: ' + (it.change || '');
    case 'challan-add':
      return who + ' added challan ' + it.no + ': ' + Number(it.sarees || 0).toLocaleString('en-IN') + ' sarees' + (it.lines ? ' (' + it.lines + ')' : '') + ' to ' + it.party + ' (' + it.date + ')';
    case 'challan-edit':
      return who + ' changed challan ' + it.no + ' (' + it.party + ', ' + Number(it.sarees || 0).toLocaleString('en-IN') + ' sarees' + (it.lines ? ': ' + it.lines : '') + ', ' + it.date + ')';
    case 'challan-delete':
      return who + ' deleted challan ' + it.no + ' (' + it.party + ', ' + Number(it.sarees || 0).toLocaleString('en-IN') + ' sarees, ' + it.date + ')';
    case 'invoice-add':
      return who + ' made invoice ' + it.no + ' (' + it.date + ', ' + it.party + ') on challans ' + it.challans + ': ' + Number(it.sarees || 0).toLocaleString('en-IN') + ' sarees';
    case 'invoice-edit':
      return who + ' changed invoice ' + it.no + ' (' + it.date + ', ' + it.party + ')' + (it.vyapar != null ? ', Vyapar total ₹' + Number(it.vyapar).toLocaleString('en-IN') : '');
    case 'invoice-more':
      return who + ' added challans ' + it.challans + ' to invoice ' + it.no + ' (' + it.party + ')';
    case 'invoice-less':
      return who + ' took challan ' + it.challans + ' off invoice ' + it.no + ' (' + it.party + ')';
    case 'invoice-delete':
      return who + ' deleted invoice ' + it.no + ' (' + it.party + '; challans ' + it.challans + ')';
    case 'prices':
      return who + ' set ' + (it.change || 'the party prices');
    case 'groups':
      return who + ' ' + (it.change || 'changed the machine groups');
    case 'master-set':
      return who + ' set the office master PIN';
    case 'cards-safe':
      return who + ' made the job cards safe (' + (it.change || '') + ' moved to new addresses)';
    case 'master-change':
      return who + ' changed the office master PIN';
    case 'viewers':
      return who + ' set who may open other job cards (' + (it.change || '') + ')';
    case 'master-remove':
      return who + ' removed the office master PIN';
    case 'machine-design-remove':
      return who + ' removed the design change on ' + it.name + ' from ' + it.from;
    case 'supervisor-add':
      return who + ' added supervisor login ' + it.email;
    case 'supervisor-remove':
      return who + ' removed supervisor login ' + it.email;
    case 'pnl-price':
      return who + ' set the P&L price of ' + it.name + ' to ₹' + it.amount + '/m' + fromWords(it.from);
    case 'pnl-expense-add':
      return who + ' added ' + it.name + ' to the P&L list (' + it.heading + ', ' + money(it.amount) + ' ' + (HOW_UNIT[it.how] || '') + fromWords(it.from) + ')';
    case 'pnl-expense-edit':
      return who + ' changed ' + it.name + ' in the P&L list (' + it.heading + ', ' + (HOW[it.how] || '').toLowerCase() + ')';
    case 'pnl-expense-amount':
      return who + ' changed ' + it.name + ' to ' + money(it.amount) + ' ' + (HOW_UNIT[it.how] || '') + fromWords(it.from);
    case 'pnl-expense-stop':
      return who + ' stopped ' + it.name + fromWords(it.from);
    case 'pnl-expense-remove':
      return who + ' removed ' + it.name + ' from the P&L list';
    case 'pnl-list-start':
      return who + ' started the P&L expense list ' + (it.source === 'empty' ? 'empty' : 'from the old Excel (' + it.count + ' items)');
    case 'login-add':
      return who + ' made the login ' + (it.name ? it.name + ' (' + it.email + ')' : it.email);
    case 'login-rights':
      return who + ' changed what ' + (it.name || it.email) + ' may do';
    case 'login-remove':
      return who + ' removed the login ' + (it.name ? it.name + ' (' + it.email + ')' : it.email);
    case 'login-bring':
      return who + ' brought ' + it.count + (it.count === 1 ? ' login' : ' logins') + ' from before into Logins, with what they could do';
    case 'pnl-list-checked':
      return who + ' marked the P&L expense list as checked';
    case 'pnl-bank-add':
      return who + ' added a bank payment: ' + it.name + ' ' + money(it.amount) + ' on ' + it.date;
    case 'pnl-bank-remove':
      return who + ' removed the bank payment ' + it.name + ' ' + money(it.amount) + ' on ' + it.date;
    case 'pnl-power':
      return who + ' set electricity to ₹' + it.amount + ' for each 1 of the meter reading' + fromWords(it.from);
    case 'pnl-category':
      return who + (it.on ? ' counted' : ' stopped counting') + ' the cashbook category ' + it.name + ' in the P&L';
    case 'pnl-start':
      return who + ' set the P&L to start on ' + it.date;
    case 'pnl-bank-category':
      return who + (it.on ? ' counted' : ' stopped counting') + ' the passbook category ' + it.name + ' in the P&L';
    case 'pnl-loan-add':
      return who + ' added the loan ' + it.name + ' (' + (LOAN_TYPES[it.type] || 'loan') + ')';
    case 'pnl-loan-edit':
      return who + ' changed the loan ' + it.name;
    case 'pnl-loan-event':
      return who + ' ' + loanEventWords(it.event || {}, it.name);
    case 'pnl-loan-event-remove':
      return who + ' removed an entry of ' + it.name + ' (' + loanEventWords(it.event || {}, it.name) + ')';
    case 'pnl-loan-close':
      return who + ' closed the loan ' + it.name + ' on ' + it.date;
    case 'pnl-loan-reopen':
      return who + ' opened the loan ' + it.name + ' again';
    case 'pnl-loan-remove':
      return who + ' removed the loan ' + it.name;
    case 'pnl-link-add':
      return who + ' added the link ' + it.name;
    case 'pnl-link-remove':
      return who + ' removed the link ' + it.name;
    default:
      return who + ' made a change';
  }
}
