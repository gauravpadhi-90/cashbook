// Files in the other Gmail's Google Drive, through its small Google script (src/lib/files.js).
// The script's link is kept in settings/drive (only the master sets it).
import { NOW } from './now.js';
import { guardSend, previewOn } from '../lib/previewGate.js';
import { callScript, trialScript, codeError, blobToBase64, base64ToBlob, SCRIPT_VERSION } from '../lib/files.js';
import { pinAnswer } from '../lib/salary.js';
import { kept, soon } from '../lib/mediaKeep.js';

// File kinds that are photos or voice notes (kept on the phone for 7 days once opened).
const KEEP_KINDS = ['breakdown', 'breakdownAudio', 'beam', 'challan', 'designAudio', 'designPhoto', 'designJob'];

const mediaKey = (body) => [body.action, body.card || body.office || '', body.of || '', body.id || '', body.what || '', body.n == null ? '' : body.n, body.versionId || ''].join('|');

export function makeFileStore(backend) {
  const trial = backend.mode === 'local';
  const call = (url, body, progress) => {
    if (trial) return trialScript(body);
    if (!url) return Promise.reject(codeError('no-drive'));
    return callScript(url, body, fetch, progress);
  };
  // What a file is, for the download bar (22 Dec 2026).
  const iconOf = (kind, what) => (/video/i.test(String(kind || '') + String(what || '')) ? '🎥' : /audio|voice/i.test(String(kind || '') + String(what || '')) ? '🎙️' : /bank|designFile|file/.test(String(kind || '') + String(what || '')) ? '📄' : '📷');
  const token = () => backend.idToken();

  return {
    trial,
    watchSettings(cb) {
      return backend.watchDoc(['settings', 'drive'], cb);
    },
    saveUrl(url, by) {
      return backend.commit([{ path: ['settings', 'drive'], mode: 'set', data: { url, by, at: NOW } }]);
    },
    async ping(url) {
      return call(url, { action: 'ping', token: await token() });
    },
    // path: the record's path as a list, e.g. ['salary', 'jacquard', 'beams', id].
    async put(url, { kind, path, folders, name, mime, blob }) {
      const data = await blobToBase64(blob);
      const r = await call(url, { action: 'put', token: await token(), kind, path: path.join('/'), folders, name, mime, data });
      return { id: r.id, size: r.size };
    },
    // size: the file's bytes when the record has them, so the download bar shows how much is left.
    // hold: the breakdown is still open, so its photo and voice stay on the phone until it is closed.
    async open(url, { kind, path, id, size, hold }) {
      const get = async () => call(url, { action: 'get', token: await token(), kind, path: path.join('/'), id }, { icon: iconOf(kind), size });
      // Photos and voice notes are kept on the phone for 7 days; bank papers and design files are not.
      const r = KEEP_KINDS.includes(kind) ? await kept(['get', kind, path.join('/'), id].join('|'), get, hold) : await get();
      return { name: r.name, blob: base64ToBlob(r.data, r.mime) };
    },
    async bin(url, { kind, path, id }) {
      return call(url, { action: 'bin', token: await token(), kind, path: path.join('/'), id });
    },
    pushToken: () => backend.pushToken(),
    async register(url, fcm, name) {
      return call(url, { action: 'register', token: await token(), fcm, name });
    },
    // The supervisors' My Tasks for the Production app's Today (a login that may see the day sheets).
    async supTasks(url) {
      return call(url, { action: 'supTasks', token: await token() });
    },
    // A photo, video or voice note on one of those tasks (script version 42).
    // quiet: fetched ahead in the background (a voice note), with no download bar.
    // The supervisors' tasks shown are open ones, so their media stay until done.
    async supTaskMedia(url, id, n, kind, quiet) {
      const get = async () => call(url, { action: 'supTaskMedia', token: await token(), id, n }, quiet ? null : { icon: kind === 'voice' ? '🎙️' : kind === 'video' ? '🎬' : '📷', size: 0 });
      const key = ['supTaskMedia', id, n].join('|');
      if (quiet) return kind === 'voice' && !trial && url ? soon(key, get, true) : undefined;
      return kind === 'video' ? get() : kept(key, get, true);
    },
    // Part required, for the web app's Machine repairs (script version 50).
    async officeParts(url) {
      return call(url, { action: 'officeParts', token: await token() });
    },
    async officePartMark(url, id, state) {
      const no = guardSend();
      if (no) throw no;
      return call(url, { action: 'officePartMark', token: await token(), id, state });
    },
    async officePartMedia(url, id, what, size, hold) {
      const get = async () => call(url, { action: 'officePartMedia', token: await token(), id, what }, { icon: iconOf('', what), size: size || 0 });
      return kept(['officePartMedia', id, what].join('|'), get, hold);
    },
    async supTaskDone(url, id) {
      return call(url, { action: 'supTaskDone', token: await token(), id });
    },
    async testPush(url) {
      return call(url, { action: 'testPush', token: await token() });
    },
    // The master only (the script checks): Update script, and the safety rules in Firebase.
    async update(url) {
      return call(url, { action: 'update', token: await token(), want: SCRIPT_VERSION, url });
    },
    async rules(url) {
      return call(url, { action: 'rules', token: await token() });
    },
    // me, shared: the two login emails; want: the hash of the app's rules as on its website;
    // hash: of the rules with the emails filled in.
    async rulesUpdate(url, { me, shared, want, hash }) {
      return call(url, { action: 'rulesUpdate', token: await token(), me, shared, want, hash });
    },
    async rulesBack(url) {
      return call(url, { action: 'rulesBack', token: await token() });
    },
    // The evening check (the master only): its settings, turning it on or off, and a check right now.
    // WhatsApp (the master only; the script checks). The access token goes to the script once and
    // stays there.
    async wa(url, action, extra = {}) {
      return call(url, { action, token: await token(), ...extra });
    },
    async alertStatus(url) {
      return call(url, { action: 'alertStatus', token: await token() });
    },
    async alertSetup(url, { on, hour }) {
      return call(url, { action: 'alertSetup', token: await token(), on, hour });
    },
    async alertTest(url) {
      return call(url, { action: 'alertTest', token: await token() });
    },
    async weekTest(url) {
      return call(url, { action: 'weekTest', token: await token() });
    },
    async backupStatus(url) {
      return call(url, { action: 'backupStatus', token: await token() });
    },
    async backupSetup(url, { on }) {
      return call(url, { action: 'backupSetup', token: await token(), on });
    },
    async backupNow(url) {
      return call(url, { action: 'backupNow', token: await token() });
    },
    // A design was just sent to looms (by this login): the script tells the looms' workers.
    async designAssign(url, ids) {
      if (trial) return { rang: 0 };
      const no = guardSend();
      if (no) throw no;
      return call(url, { action: 'designAssign', token: await token(), ids });
    },
    // The office just approved a loom's design photo (or asked to load it again): the phones hear.
    async designChecked(url, id) {
      if (trial) return { ok: true };
      const no = guardSend();
      if (no) throw no;
      return call(url, { action: 'designChecked', token: await token(), id });
    },
    // From the job card, without a login: the script checks the report itself.
    notify(url, report) {
      if (guardSend()) return Promise.resolve({ sent: 0 });
      if (trial || !url) return Promise.resolve({ sent: 0 });
      return callScript(url, { action: 'notify', report });
    },
    // The job card's repairs, saree faults and shift checks (the script checks the card itself).
    // size: for a photo or voice note, its bytes when known (the download bar).
    // quiet: a voice note fetched ahead in the background, with no download bar.
    // hold: the breakdown or task is still open (its photo and voice stay until it is closed).
    jobcard(url, body, size, quiet, hold) {
      if (quiet) {
        if (trial || !url || !body || !['media', 'staffTaskMedia', 'designGet'].includes(body.action)) return undefined;
        return soon(mediaKey(body), () => callScript(url, body, fetch, null), hold);
      }
      // Open as a worker: reading is fine, his phone is never set to ring, sends only when allowed.
      if (body && body.action === 'phoneOn' && previewOn()) return Promise.resolve({ skipped: true });
      const reads = ['me', 'media', 'repairReport', 'designs', 'designGet', 'designJobPhoto', 'cardOpen', 'staffTaskMedia'];
      if (!body || !reads.includes(body.action)) {
        const no = guardSend();
        if (no) return Promise.reject(no);
      }
      // The trial copy answers a PIN from its own pay settings, as the script does.
      if (trial && body.action === 'cardOpen') {
        return backend.recent(['salary', 'jacquard', 'workerPay'], 0, 1000).then((list) => pinAnswer(list, body)).then((r) => (r ? { ok: true, ...r } : Promise.reject(codeError('wrong-pin'))));
      }
      if (!url) return Promise.reject(codeError(trial ? 'trial' : 'no-drive'));
      const media = ['media', 'staffTaskVoice', 'staffTaskMedia', 'designGet', 'designJobPhoto'].includes(body.action);
      const get = () => callScript(url, body, fetch, media ? { icon: iconOf(body.action, body.what), size } : null);
      // A photo or voice note opened once is kept on the phone for 7 days (not design files or videos).
      const keep = media && body.what !== 'video' && !(body.action === 'designGet' && body.what !== 'audio');
      if (!keep) return get();
      return kept(mediaKey(body), get, hold);
    },
    // The photo of a Beam passed report, from the job card without a login.
    async cardPhoto(url, report, blob) {
      const no = guardSend();
      if (no) throw no;
      const data = await blobToBase64(blob);
      const r = await call(url, { action: 'cardPhoto', report, data });
      return { id: r.id, size: r.size };
    },
  };
}
