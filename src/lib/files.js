// Files kept in the other Gmail's Google Drive (beam card photos, bank statements), through the
// small Google script set up in P&L › Setup › Google Drive (drive-script/Code.gs). Every call
// carries this login's Firebase token; the script asks Firebase with it whether the login may see
// or change the record the file belongs to.

export const SCRIPT_VERSION = 1;

// The script's text with this app's Firebase project and address filled in.
export function scriptText(code, { project, app }) {
  return String(code).replace(/%%PROJECT%%/g, project).replace(/%%APP%%/g, app);
}

export function validScriptUrl(url) {
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(String(url || '').trim());
}

// A plain-text body keeps the request "simple", so the browser sends it without asking first.
export async function callScript(url, body, fetchFn = fetch) {
  let res;
  try {
    res = await fetchFn(url, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' });
  } catch (e) {
    throw codeError('offline');
  }
  let j = null;
  try {
    j = await res.json();
  } catch (e) {
    throw codeError(res.status === 404 ? 'script-missing' : 'script-not-web-app');
  }
  if (!j || !j.ok) throw codeError((j && j.error) || 'script-error');
  return j;
}

export function codeError(code) {
  const e = new Error(code);
  e.code = code;
  return e;
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => reject(codeError('file-unreadable'));
    r.readAsDataURL(blob);
  });
}

export function base64ToBlob(b64, mime) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime || 'application/octet-stream' });
}

export function sizeText(bytes) {
  const b = Number(bytes) || 0;
  if (b >= 1024 * 1024 * 1024) return (b / 1024 / 1024 / 1024).toFixed(1) + ' GB';
  if (b >= 1024 * 1024) return (b / 1024 / 1024).toFixed(1) + ' MB';
  return Math.max(1, Math.round(b / 1024)) + ' KB';
}

// Words for what went wrong, for the person using the phone.
export function fileErrorText(e) {
  const code = String((e && (e.code || e.message)) || '');
  if (code === 'no-drive') return 'Google Drive is not set up yet (P&L › Setup › Google Drive).';
  if (code === 'offline') return 'No internet. It will be tried again.';
  if (code === 'login-expired') return 'Sign in again, then try again.';
  if (code === 'not-allowed') return "This login isn't allowed to do that.";
  if (code === 'not-found' || code === 'not-ours') return 'That file is not in Google Drive.';
  if (code === 'too-late') return 'That took too long. Try again.';
  if (code === 'bad-size') return 'That file is too big (10 MB at most).';
  if (code === 'script-missing') return 'The Google Drive link is wrong. Paste it again in P&L › Setup › Google Drive.';
  if (code === 'script-not-web-app') return 'The script is not shared as a web app for Anyone. Deploy it again.';
  if (code === 'unknown-action') return 'The Google script is old. Copy it again from P&L › Setup › Google Drive.';
  if (code === 'no-phone') return 'Turn on notifications on this phone first.';
  if (code.startsWith('push-failed')) {
    if (/403|PERMISSION/.test(code)) return 'Google refused the notification: make the other Gmail an Owner of the Firebase project, then try again.';
    return 'The notification could not be sent: ' + code.slice(12, 120);
  }
  if (code === 'push-unsupported') return "This phone or browser can't get notifications. On an iPhone, add the Production app to the Home Screen first.";
  if (code === 'push-denied') return 'Notifications are blocked for this app in the phone settings.';
  if (code.startsWith('firebase-')) return 'Firebase did not answer (' + code + '). Try again.';
  return 'Something went wrong (' + code.slice(0, 80) + ').';
}

// ---- Trial mode: a pretend Google Drive in this browser (used by the browser tests) ----

const TRIAL_KEY = 'cashbook-trial-drive';
function trialFiles() {
  try {
    return JSON.parse(localStorage.getItem(TRIAL_KEY)) || {};
  } catch (e) {
    return {};
  }
}
function trialKeep(files) {
  try {
    localStorage.setItem(TRIAL_KEY, JSON.stringify(files));
  } catch (e) {
    // full: the trial just forgets
  }
}
export async function trialScript(body) {
  const files = trialFiles();
  if (body.action === 'ping') return { ok: true, version: SCRIPT_VERSION, email: 'trial@gmail.com', used: JSON.stringify(files).length, limit: 15 * 1024 * 1024 * 1024 };
  if (body.action === 'put') {
    const id = 'trial' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    files[id] = { path: body.path, name: body.name, mime: body.mime, data: body.data };
    trialKeep(files);
    return { ok: true, id, size: Math.round((String(body.data).length * 3) / 4) };
  }
  if (body.action === 'get') {
    const f = files[body.id];
    if (!f || f.path !== body.path) throw codeError('not-found');
    return { ok: true, name: f.name, mime: f.mime, data: f.data };
  }
  if (body.action === 'bin') {
    delete files[body.id];
    trialKeep(files);
    return { ok: true, binned: true };
  }
  return { ok: true, sent: 0 };
}
