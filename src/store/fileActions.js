// Files in the other Gmail's Google Drive, through its small Google script (src/lib/files.js).
// The script's link is kept in settings/drive (only the master sets it).
import { NOW } from './now.js';
import { callScript, trialScript, codeError, blobToBase64, base64ToBlob } from '../lib/files.js';

export function makeFileStore(backend) {
  const trial = backend.mode === 'local';
  const call = (url, body) => {
    if (trial) return trialScript(body);
    if (!url) return Promise.reject(codeError('no-drive'));
    return callScript(url, body);
  };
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
    async open(url, { kind, path, id }) {
      const r = await call(url, { action: 'get', token: await token(), kind, path: path.join('/'), id });
      return { name: r.name, blob: base64ToBlob(r.data, r.mime) };
    },
    async bin(url, { kind, path, id }) {
      return call(url, { action: 'bin', token: await token(), kind, path: path.join('/'), id });
    },
    pushToken: () => backend.pushToken(),
    async register(url, fcm, name) {
      return call(url, { action: 'register', token: await token(), fcm, name });
    },
    async testPush(url) {
      return call(url, { action: 'testPush', token: await token() });
    },
    // From the job card, without a login: the script checks the report itself.
    notify(url, report) {
      if (trial || !url) return Promise.resolve({ sent: 0 });
      return callScript(url, { action: 'notify', report });
    },
  };
}
