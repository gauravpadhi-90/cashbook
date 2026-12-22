// Statement files (and other files kept with an account) in the other Gmail's Google Drive.
// A file waits on the phone first (lib/waiting.js) and goes up when it can.
import { files } from '../store/index.js';
import { waitAdd, waitAll, waitRemove } from '../lib/waiting.js';

export const MAX_FILE = 10 * 1024 * 1024;
const UPLOAD_PATH = (group, id) => ['bank', group, 'uploads', id];

export function mimeOf(name) {
  const n = String(name || '').toLowerCase();
  if (n.endsWith('.pdf')) return 'application/pdf';
  if (n.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (n.endsWith('.xls')) return 'application/vnd.ms-excel';
  if (n.endsWith('.csv')) return 'text/csv';
  if (n.endsWith('.jpg') || n.endsWith('.jpeg')) return 'image/jpeg';
  if (n.endsWith('.png')) return 'image/png';
  if (n.endsWith('.htm') || n.endsWith('.html')) return 'text/html';
  return 'application/octet-stream';
}

export async function queueBankFile({ group, upId, groupName, accountName, name, bytes }) {
  await waitAdd({
    key: 'bank:' + upId,
    kind: 'bank',
    group,
    upId,
    folders: ['Statements', groupName, accountName || 'Account'],
    name,
    mime: mimeOf(name),
    blob: new Blob([bytes], { type: mimeOf(name) }),
    at: Date.now(),
  });
}

let flushing = null;
// bank: the bank store; email: this login's email; url: the Drive script's link.
export function flushBankFiles({ bank, email, url }) {
  if (flushing) return flushing;
  flushing = (async () => {
    const list = (await waitAll()).filter((x) => x.kind === 'bank');
    let sent = 0;
    let error = null;
    for (const it of list) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        error = { code: 'offline' };
        break;
      }
      try {
        await bank.driveSending(it.group, it.upId, email);
        const r = await files.put(url, { kind: 'bank', path: UPLOAD_PATH(it.group, it.upId), folders: it.folders, name: it.name, mime: it.mime, blob: it.blob });
        await bank.driveKept(it.group, it.upId, r, email);
        await waitRemove(it.key);
        sent += 1;
      } catch (e) {
        const code = String((e && (e.code || e.message)) || '');
        if (code === 'not-found' || code.includes('permission')) await waitRemove(it.key);
        error = e;
        if (['no-drive', 'offline', 'login-expired', 'script-missing', 'script-not-web-app'].includes(code)) break;
      }
    }
    return { sent, error };
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export async function waitingBankIds() {
  return (await waitAll()).filter((x) => x.kind === 'bank').map((x) => x.upId);
}

// The kept file, as a file the phone can open or share.
export async function getBankFile(url, group, upload) {
  const f = await files.open(url, { kind: 'bank', path: UPLOAD_PATH(group, upload.id), id: upload.drive.id, size: upload.drive.size });
  return { name: upload.file || f.name, mime: f.blob.type, bytes: new Uint8Array(await f.blob.arrayBuffer()) };
}

export function binBankFile(url, group, upload) {
  if (!upload.drive || upload.drive.state !== 'kept' || !upload.drive.id) return Promise.resolve();
  return files.bin(url, { kind: 'bank', path: UPLOAD_PATH(group, upload.id), id: upload.drive.id }).catch(() => {});
}
