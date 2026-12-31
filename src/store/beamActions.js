// Everything beam passing can change (salary/jacquard): beam qualities, each machine's beams,
// passings (one record per beam passed), beam finished reports from the job cards, the passing
// charges (pay side) and the machine list the job cards read.
import { guardSend } from '../lib/previewGate.js';
import { NOW, DEL } from './now.js';
import { patternEnds, slotsText, beamName, beranReportId, overlappingSlotSets } from '../lib/beams.js';
import { todayIST, addDays } from '../lib/dates.js';

// The open Beam beran requests for a loom that share a beam with the ones getting pessing.
export function oldBeranReports(reports, machineId, slots) {
  const want = new Set((slots || []).map(Number));
  const now = Date.now();
  return (reports || []).filter(
    (r) => r && r.state === 'new' && r.kind !== 'pass' && r.machineId === machineId && !(Number(r.at) > now) && (r.slots || []).some((x) => want.has(Number(x))),
  );
}

export function makeBeamStore(backend) {
  const S = (...r) => ['salary', 'jacquard', ...r];
  const log = (data) => ({ path: S('log', backend.newId()), mode: 'set', data: { ...data, at: NOW } });

  return {
    mode: backend.mode,

    // type: 'gada' or 'pattern' (which beam of a machine it can be).
    // machines: machines whose beams change with it: [{ id, name, beams, on }] (beams: the new
    // beam quality ids, with this quality's own id put in by makeBeams; on: put on or taken off).
    saveQuality({ id, name, type, pattern, colours, machines }, by) {
      const qid = id || backend.newId();
      const writes = [
        { path: S('beamQualities', qid), mode: 'set', data: { name, type: type || '', pattern, colours, active: true } },
        log({ action: id ? 'beamq-edit' : 'beamq-add', name, ends: patternEnds(pattern), by }),
      ];
      for (const m of machines || []) {
        writes.push({ path: S('machines', m.id), mode: 'update', data: { beams: m.makeBeams(qid) } });
        writes.push(log({ action: 'machine-beams', name: m.name, beams: (m.on ? 'put on: ' : 'taken off: ') + name, by }));
      }
      return backend.commit(writes);
    },

    // Deleted: kept but hidden (old passings have their own copy). Only when no machine uses it.
    deleteQuality(quality, by) {
      return backend.commit([
        { path: S('beamQualities', quality.id), mode: 'update', data: { active: false } },
        log({ action: 'beamq-delete', name: quality.name, by }),
      ]);
    },

    // beams: beam quality ids, Beam 1 first. names: the same as words for the history.
    setMachineBeams(machine, beams, names, by) {
      return backend.commit([
        { path: S('machines', machine.id), mode: 'update', data: { beams } },
        log({ action: 'machine-beams', name: machine.name, beams: names.join(', ') || 'none', by }),
      ]);
    },

    // A passing: one record per beam ticked. items: [{ slot, quality, colour, beamNo, meters }]
    // The beam quality's ends and pattern are copied, so later changes don't alter old passings.
    // Returns the new ids at once (photos wait under them) and done, when Firebase has it.
    // report: a worker's Beam passed report this passing answers. Its photo becomes each beam's
    // photo, and the report is marked checked (Yes) in the same save.
    // beranReports: the open Beam beran requests (from the job card) still waiting for this loom;
    // those sent before now for a beam that gets pessing here are closed with it (the owner's choice,
    // 22 Dec 2026), so the office isn't asked about the old beam after the new one is on.
    // cut: { workers } from the Sheet's Beam pessing key: those workers' meters that day were still on
    // the old beam. finishOld: { beam, workers }: the old beam is marked beran that day too (needs Edit).
    savePassing({ machine, date, passer, items, email, by, report, how, remark, beranReports, cut, finishOld }) {
      const pasrami = how === 'pasrami';
      const ids = [];
      const writes = [];
      for (const i of items) {
        const id = backend.newId();
        ids.push({ slot: i.slot, id });
        writes.push({
          path: S('beams', id),
          mode: 'create',
          data: {
            machineId: machine.id,
            machineName: machine.name,
            slot: i.slot,
            qualityId: i.quality.id,
            qualityName: i.quality.name,
            ends: patternEnds(i.quality.pattern),
            pattern: i.quality.pattern || [],
            colour: i.colour || '',
            beamNo: String(i.beamNo || '').trim(),
            meters: Number(i.meters) || 0,
            date,
            passerId: passer ? passer.id : '',
            passerName: passer ? passer.name : '',
            ...(pasrami ? { how: 'pasrami', remark: String(remark || '').trim().slice(0, 200) } : {}),
            ...(cut && Array.isArray(cut.workers) ? { cut: { workers: cut.workers.slice(0, 20).map(String) } } : {}),
            email,
            by,
            at: NOW,
            ...(report && report.photo && report.photo.id
              ? { photo: { state: 'kept', id: report.photo.id, size: report.photo.size || 0, email, at: NOW, report: report.id } }
              : {}),
          },
        });
      }
      if (report) {
        writes.push({ path: S('beamReports', report.id), mode: 'update', data: { state: 'yes', checkedBy: by, checkedAt: NOW, beamIds: ids.map((x) => x.id) } });
      }
      if (finishOld && finishOld.beam && !(finishOld.beam.finished && finishOld.beam.finished.date)) {
        writes.push({ path: S('beams', finishOld.beam.id), mode: 'update', data: { finished: { date, by, at: NOW, reportId: '', sentBy: '', workers: (finishOld.workers || []).slice(0, 20).map(String) } } });
      }
      if (!pasrami) {
        for (const r of oldBeranReports(beranReports, machine.id, items.map((i) => i.slot))) {
          if (report && r.id === report.id) continue;
          writes.push({ path: S('beamReports', r.id), mode: 'update', data: { state: 'yes', checkedBy: by, checkedAt: NOW, beamIds: [] } });
        }
      }
      writes.push(log({ action: pasrami ? 'beam-pasrami' : 'beam-pass', name: machine.name, beams: slotsText(items.map((i) => i.slot)), date, by }));
      return { ids, done: backend.commit(writes) };
    },

    // Beam pasrami: one beam quality put on the ticked machines (no beam to join to). One record per
    // machine, on the slot that quality's kind takes. machines: [{ machine, slot }]. Not paid monthly:
    // a pasrami payment ticks it later. Returns the new ids at once (the photo waits under the first).
    savePasrami({ quality, machines, date, passer, remark, email, by }) {
      const ids = [];
      const writes = [];
      for (const { machine, slot, beamNo, meters } of machines) {
        const id = backend.newId();
        ids.push({ machineId: machine.id, id });
        writes.push({
          path: S('beams', id),
          mode: 'create',
          data: {
            machineId: machine.id,
            machineName: machine.name,
            slot,
            qualityId: quality.id,
            qualityName: quality.name,
            ends: patternEnds(quality.pattern),
            pattern: quality.pattern || [],
            colour: '',
            beamNo: String(beamNo || '').trim().slice(0, 30),
            meters: Number(meters) > 0 ? Number(meters) : 0,
            date,
            passerId: passer ? passer.id : '',
            passerName: passer ? passer.name : '',
            how: 'pasrami',
            remark: String(remark || '').trim().slice(0, 200),
            email,
            by,
            at: NOW,
          },
        });
      }
      writes.push(log({ action: 'beam-pasrami', name: machines.map((m) => m.machine.name).join(', '), beams: quality.name, date, by }));
      return { ids, done: backend.commit(writes) };
    },

    // changes: beam no., meters, colour, date, passing worker.
    editBeam(beam, changes, by) {
      return backend.commit([
        { path: S('beams', beam.id), mode: 'update', data: changes },
        log({ action: 'beam-edit', name: beam.machineName, beams: beamName(beam.slot), date: beam.date, by }),
      ]);
    },

    deleteBeam(beam, by) {
      return backend.commit([
        { path: S('beams', beam.id), mode: 'delete' },
        log({ action: 'beam-delete', name: beam.machineName, beams: beamName(beam.slot), date: beam.date, by }),
      ]);
    },

    // Before a photo goes to Google Drive the beam is marked "sending" by this login: the Drive
    // script then knows the login may change this beam.
    photoSending(beamId, email) {
      return backend.commit([{ path: S('beams', beamId), mode: 'update', data: { photo: { state: 'sending', email, at: NOW } } }]);
    },
    photoKept(beamId, { id, size }, email) {
      return backend.commit([{ path: S('beams', beamId), mode: 'update', data: { photo: { state: 'kept', id, size: size || 0, email, at: NOW } } }]);
    },

    // Beams marked finished: by the supervisor, or by saying Yes to a worker's report.
    finishBeams(beams, { date, report, by }) {
      const writes = beams.map((b) => ({
        path: S('beams', b.id),
        mode: 'update',
        data: { finished: { date, by, at: NOW, reportId: report ? report.id : '', sentBy: report ? report.worker || '' : '' } },
      }));
      if (report) {
        writes.push({ path: S('beamReports', report.id), mode: 'update', data: { state: 'yes', checkedBy: by, checkedAt: NOW, beamIds: beams.map((b) => b.id) } });
      }
      const first = beams[0] || {};
      writes.push(log({ action: 'beam-finish', name: first.machineName || (report && report.machineName) || '', beams: slotsText(beams.map((b) => b.slot)), date, by }));
      return backend.commit(writes);
    },

    unfinishBeam(beam, by) {
      return backend.commit([
        { path: S('beams', beam.id), mode: 'update', data: { finished: DEL } },
        log({ action: 'beam-unfinish', name: beam.machineName, beams: beamName(beam.slot), date: beam.date, by }),
      ]);
    },

    rejectReport(report, by) {
      return backend.commit([{ path: S('beamReports', report.id), mode: 'update', data: { state: 'no', checkedBy: by, checkedAt: NOW, beamIds: [] } }]);
    },

    // From a worker's job card (no login): card = his card's id, worker = the name on it.
    // Beam beran, from a worker's job card. Only one report per beam: if one for the same beam is
    // still waiting for the office (sent in the last 7 days), or was sent today and answered Yes,
    // nothing new goes and the worker is told who sent it and when (error code 'already-sent').
    async sendReport({ card, worker, machine, slots, allSlots, today = todayIST() }) {
      const no = guardSend();
      if (no) throw no;
      const already = (r) => {
        const e = new Error('already-sent');
        e.code = 'already-sent';
        e.report = { worker: String(r.worker || ''), at: r.at, slots: r.slots || [], state: r.state };
        return e;
      };
      const sets = overlappingSlotSets(allSlots && allSlots.length ? allSlots : slots, slots);
      const keys = [];
      const TRIES = 4; // today's tries: a new one only after the office said Not yet to the one before
      for (let i = 0; i < 7; i++) for (const set of sets) for (let n = 0; n < (i ? 1 : TRIES); n++) keys.push({ date: addDays(today, -i), set, n });
      const found = await Promise.all(
        keys.map(async (k) => {
          try {
            return { k, r: await backend.read(S('beamReports', await beranReportId(machine.id, k.date, k.set, k.n))) };
          } catch (e) {
            return { k, r: null }; // no internet for the check: the address itself still stops a same-day copy
          }
        }),
      );
      const waiting = found.find((x) => x.r && (x.r.state === 'new' || (x.r.state === 'yes' && x.k.date === today)));
      if (waiting) throw already(waiting.r);
      const mine = [...slots].map(Number).sort((a, b) => a - b).join('-');
      let n = 0;
      while (n < TRIES - 1 && found.some((x) => x.r && x.k.date === today && x.k.n === n && x.k.set.join('-') === mine)) n += 1;
      const id = await beranReportId(machine.id, today, slots, n);
      const data = { machineId: machine.id, machineName: machine.name, slots, card, worker, state: 'new', at: NOW };
      try {
        await backend.commit([{ path: S('beamReports', id), mode: 'create', data }]);
      } catch (e) {
        if (e && e.code === 'preview') throw e;
        let r = null;
        try {
          r = await backend.read(S('beamReports', id));
        } catch (e2) {
          r = null;
        }
        if (r && r.state !== 'no') throw already(r);
        throw e;
      }
      return id;
    },

    // Beam passed, from a worker's job card (no login): only the loom; the photo follows.
    async sendPassReport({ card, worker, machine }) {
      const no = guardSend();
      if (no) throw no;
      const id = backend.newId();
      await backend.commit([
        {
          path: S('beamReports', id),
          mode: 'create',
          data: { kind: 'pass', machineId: machine.id, machineName: machine.name, slots: [], card, worker, state: 'new', at: NOW },
        },
      ]);
      return id;
    },

    // The job card writes the Drive file's id on its Beam passed report, once.
    reportPhoto(reportId, { id, size }) {
      const no = guardSend();
      if (no) return Promise.reject(no);
      return backend.commit([{ path: S('beamReports', reportId), mode: 'update', data: { photo: { id, size: size || 0 } } }]);
    },

    // The passing charges (pay side): [{ ends, from, amount }].
    saveRates(rates, change, by) {
      return backend.commit([
        { path: S('workerPay', '_beamRates'), mode: 'set', data: { rates } },
        log({ action: 'beam-rates', change, by }),
      ]);
    },

    // The machine list the job cards read for Beam finished, and where to send its notification.
    // board: { groups, all, noRepair, grey, biram, biramAt } for the machine status board (names,
    // machine ids, repair kinds with nobody picked, new looms waiting for pasrami, Beam beran looms).
    syncMachinesList(listId, machines, drive, board) {
      const extra = board ? { groups: board.groups || [], all: board.all || [], noRepair: board.noRepair || [], grey: board.grey || [] } : {};
      if (board && board.biram) {
        extra.biram = board.biram;
        extra.biramAt = board.biramAt || 0;
      }
      return backend.commit([{ path: S('cards', listId), mode: 'set', data: { machinesList: true, machines, drive: drive || '', ...extra } }]);
    },
  };
}
