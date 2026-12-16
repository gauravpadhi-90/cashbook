// The design library (salary/jacquard/designLib, designFiles, designJobs): see src/lib/designs.js
// for what each record holds. Files (the saree file, its voice note, the woven saree's photo) go to
// Google Drive through the Google script, after the record is marked "sending" by this login.
import { NOW, DEL } from './now.js';

export function makeDesignStore(backend) {
  const S = (...r) => ['salary', 'jacquard', ...r];
  const log = (data) => ({ path: S('log', backend.newId()), mode: 'set', data: { ...data, at: NOW } });

  return {
    mode: backend.mode,

    // A new design (or test file). Returns its id at once and done when Firebase has it.
    addDesign({ no, kind, name, quality, party, border, colours, status, machines }, by) {
      const id = backend.newId();
      const data = { no, kind: kind || 'design', name: name || '', quality: quality || '', party: party || '', border: border || '', colours: colours || '', status: status || 'new', machines: machines || [], by, at: NOW };
      const done = backend.commit([
        { path: S('designLib', id), mode: 'create', data },
        log({ action: kind === 'test' ? 'test-file-add' : 'design-add', no, by }),
      ]);
      return { id, done };
    },

    editDesign(design, { no, name, quality, party, border, colours, status, machines }, by) {
      return backend.commit([
        { path: S('designLib', design.id), mode: 'update', data: { no, name: name || '', quality: quality || '', party: party || '', border: border || '', colours: colours || '', status: status || 'new', machines: machines || [], editedBy: by, editedAt: NOW } },
        log({ action: 'design-edit', no, status, by }),
      ]);
    },

    setStatus(design, status, by) {
      return backend.commit([
        { path: S('designLib', design.id), mode: 'update', data: { status, editedBy: by, editedAt: NOW } },
        log({ action: 'design-status', no: design.no, status, by }),
      ]);
    },

    // Deletes the design with its versions (their files go to the Drive bin from the screen).
    deleteDesign(design, versions, by) {
      const writes = [{ path: S('designLib', design.id), mode: 'delete' }];
      for (const v of versions) writes.push({ path: S('designFiles', v.id), mode: 'delete' });
      writes.push(log({ action: 'design-delete', no: design.no, by }));
      return backend.commit(writes);
    },

    // A new version: its record first (the file is marked sending with it), the file after.
    // summary: what was read from the file. Returns the id at once and done.
    // jacquard: 960 | 1056 | 1408; kept only when it isn't 1408 (a version without it is 1408).
    // layout: 'new960' for a 960 file changed to the new hook layout (src/lib/hookLayout.js).
    addVersion(design, { n, kind, name, size, summary, remarks, email, jacquard, layout }, by) {
      const id = backend.newId();
      const data = {
        designId: design.id,
        n,
        kind,
        name,
        size: size || 0,
        picks: summary.picks,
        hooks: summary.hooks,
        repeat: summary.repeat,
        feeders: (summary.feeders || []).join(','),
        remarks: remarks || '',
        ...(jacquard && jacquard !== 1408 ? { jacquard } : {}),
        ...(layout ? { layout } : {}),
        file: { state: 'sending', email, at: NOW },
        by,
        at: NOW,
      };
      const done = backend.commit([
        { path: S('designFiles', id), mode: 'create', data },
        log({ action: 'design-version', no: design.no, n, file: name, by }),
      ]);
      return { id, done };
    },
    // The file is in Drive: the version is ready, and the design shows it as its latest.
    versionKept(design, version, { id: fileId, size }, email) {
      const latest = { id: version.id, n: version.n, kind: version.kind, name: version.name, picks: version.picks, hooks: version.hooks, feeders: version.feeders, at: NOW };
      if (version.jacquard && version.jacquard !== 1408) latest.jacquard = version.jacquard;
      if (version.layout) latest.layout = version.layout;
      const writes = [{ path: S('designFiles', version.id), mode: 'update', data: { file: { state: 'kept', id: fileId, size: size || 0, email, at: NOW } } }];
      if (!design.latest || (design.latest.n || 0) <= version.n) writes.push({ path: S('designLib', design.id), mode: 'update', data: { latest } });
      return backend.commit(writes);
    },
    // A version whose file never went: gone again (the design keeps its last good version).
    dropVersion(version) {
      return backend.commit([{ path: S('designFiles', version.id), mode: 'delete' }]);
    },

    editRemarks(version, remarks, no, by) {
      return backend.commit([
        { path: S('designFiles', version.id), mode: 'update', data: { remarks } },
        log({ action: 'design-remarks', no, n: version.n, by }),
      ]);
    },

    // Voice note of a version, and the woven saree's photo of a design.
    audioSending(versionId, email) {
      return backend.commit([{ path: S('designFiles', versionId), mode: 'update', data: { audio: { state: 'sending', email, at: NOW } } }]);
    },
    audioKept(versionId, { id, size }, mime, email) {
      return backend.commit([{ path: S('designFiles', versionId), mode: 'update', data: { audio: { state: 'kept', id, size: size || 0, mime: mime || '', email, at: NOW } } }]);
    },
    audioRemove(versionId) {
      return backend.commit([{ path: S('designFiles', versionId), mode: 'update', data: { audio: DEL } }]);
    },
    photoSending(designId, email) {
      return backend.commit([{ path: S('designLib', designId), mode: 'update', data: { photo: { state: 'sending', email, at: NOW } } }]);
    },
    photoKept(designId, { id, size }, email) {
      return backend.commit([{ path: S('designLib', designId), mode: 'update', data: { photo: { state: 'kept', id, size: size || 0, email, at: NOW } } }]);
    },

    // Sends a version to looms: one job per loom. A job still waiting on that loom is replaced.
    // Returns the new jobs' ids at once and done.
    assign(design, version, machines, waiting, email, by) {
      const writes = [];
      const ids = [];
      for (const m of machines) {
        const id = backend.newId();
        ids.push(id);
        writes.push({
          path: S('designJobs', id),
          mode: 'create',
          data: { designId: design.id, designNo: design.no, versionId: version.id, n: version.n, machineId: m.id, machineName: m.name, state: 'sent', email, by, at: NOW },
        });
        for (const old of waiting.filter((j) => j.machineId === m.id && (j.state === 'sent' || j.state === 'checking'))) {
          writes.push({ path: S('designJobs', old.id), mode: 'update', data: { state: 'cancelled', cancelledBy: by, cancelledAt: NOW } });
        }
      }
      writes.push(log({ action: 'design-assign', no: design.no, n: version.n, looms: machines.map((m) => m.name).join(', '), by }));
      return { ids, done: backend.commit(writes) };
    },

    // The worker's photo checked in the office: ok approves it (the design is on the loom), else
    // the worker loads it again.
    checkJob(job, ok, email, by) {
      const data = ok ? { state: 'loaded', approvedBy: by, approvedAt: NOW, checkEmail: email } : { state: 'sent', redoBy: by, redoAt: NOW, checkEmail: email };
      return backend.commit([
        { path: S('designJobs', job.id), mode: 'update', data },
        log({ action: ok ? 'design-approve' : 'design-redo', no: job.designNo, loom: job.machineName, by }),
      ]);
    },

    cancelJob(job, by) {
      return backend.commit([
        { path: S('designJobs', job.id), mode: 'update', data: { state: 'cancelled', cancelledBy: by, cancelledAt: NOW } },
        log({ action: 'design-cancel', no: job.designNo, loom: job.machineName, by }),
      ]);
    },
  };
}
