// Files kept in the other Gmail's Google Drive (beam card and challan photos, bank statements), through the
// small Google script set up in P&L › Setup › Google Drive (drive-script/Code.gs). Every call
// carries this login's Firebase token; the script asks Firebase with it whether the login may see
// or change the record the file belongs to.

import { dlStart, fileBytes } from './dlProgress.js';

export const SCRIPT_VERSION = 54;

// The script's text with this app's Firebase project and address filled in.
export function scriptText(code, { project, app }) {
  return String(code).replace(/%%PROJECT%%/g, project).replace(/%%APP%%/g, app);
}

export function validScriptUrl(url) {
  return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}\/exec$/.test(String(url || '').trim());
}

// A plain-text body keeps the request "simple", so the browser sends it without asking first.
// progress: { icon, size } for a photo, voice note or file coming back: a bar shows how much has come.
export async function callScript(url, body, fetchFn = fetch, progress = null) {
  // A photo, voice note or file going up: an upload bar with its size, then Sent or Not sent.
  const text = JSON.stringify(body);
  if (text.length > UP_FROM) return upload(url, text, body, fetchFn);
  const bar = progress ? dlStart(progress.icon, progress.size) : null;
  try {
    let res;
    try {
      res = await fetchFn(url, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' });
    } catch (e) {
      throw codeError('offline');
    }
    let j = null;
    try {
      j = bar && res.body && res.body.getReader ? JSON.parse(await readWithProgress(res, bar)) : await res.json();
    } catch (e) {
      throw codeError(res.status === 404 ? 'script-missing' : 'script-not-web-app');
    }
    return answer(j);
  } finally {
    if (bar) bar.end();
  }
}

const UP_FROM = 30000; // letters: a body this big carries a photo, voice note or file

const upIcon = (b) => (b.audio && !b.photo ? '🎙️' : /bank|designFile|file/.test(String(b.kind || '')) ? '📄' : '📷');

// The browser can't tell how much of a request has gone up without asking Google first (which
// the script doesn't answer), so the bar shows the size and moves until the script answers.
async function upload(url, text, body, fetchFn) {
  const bar = dlStart(upIcon(body), Math.round(text.length * 0.75), true);
  let ok = false;
  try {
    let res;
    try {
      res = await fetchFn(url, { method: 'POST', body: text, redirect: 'follow' });
    } catch (e) {
      throw codeError('offline');
    }
    let j = null;
    try {
      j = await res.json();
    } catch (e) {
      throw codeError(res.status === 404 ? 'script-missing' : 'script-not-web-app');
    }
    const out = answer(j);
    ok = true;
    return out;
  } finally {
    bar.end(ok);
  }
}

// Reads the answer bit by bit, telling the bar how much of the file has come.
async function readWithProgress(res, bar) {
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let text = '';
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length;
    text += dec.decode(value, { stream: true });
    bar.update(fileBytes(got));
  }
  return text + dec.decode();
}

function answer(j) {
  if (!j || !j.ok) {
    const e = codeError((j && j.error) || 'script-error');
    e.version = (j && j.version) || 0; // an old script still says which version it is
    throw e;
  }
  return j;
}

// The safety rules compared by their words (spaces and line breaks don't count), the same way the
// script does, so the app can tell whether Firebase has its rules.
export async function rulesHash(text) {
  const plain = new TextEncoder().encode(String(text || '').replace(/\s+/g, ' ').trim());
  const buf = await crypto.subtle.digest('SHA-256', plain);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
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
  if (code === 'wa-not-connected') return 'Connect the WhatsApp number first (step 1).';
  if (code === 'wa-no-account-id') return 'Type the WhatsApp account ID in step 1 first.';
  if (code === 'wa-no-owner') return 'Add yourself in step 2 with the role Owner first.';
  if (code === 'wa-owner-no-hi') return 'Send "Hi" from your own WhatsApp to the factory number first, so it may write to you.';
  if (code === 'bad-phone') return 'A mobile number is wrong: type 10 digits, or the number with its country code.';
  if (code === 'same-phone-twice') return 'The same mobile number is in the list twice.';
  if (code === 'wa-bad-pin') return 'The two-step PIN is 6 digits.';
  if (code === 'bad-token') return 'That access token looks wrong. Copy it again from Meta.';
  if (code === 'bad-phone-id' || code === 'bad-account-id') return 'The IDs from Meta are numbers only. Copy them again.';
  if (code === 'offline') return 'No internet. It will be tried again.';
  if (code === 'login-expired') return 'Sign in again, then try again.';
  if (code === 'not-allowed') return "This login isn't allowed to do that.";
  if (code === 'not-found' || code === 'not-ours') return 'That file is not in Google Drive.';
  if (code === 'too-late') return 'That took too long. Try again.';
  if (code === 'bad-size') return 'That file is too big (10 MB at most).';
  if (code === 'script-missing') return 'The Google Drive link is wrong. Paste it again in P&L › Setup › Google Drive.';
  if (code === 'script-not-web-app') return 'The script is not shared as a web app for Anyone. Deploy it again.';
  if (code === 'unknown-action') return 'The Google script is old. Copy it again from P&L › Setup › Google Drive.';
  if (code === 'bad-path') return 'The Google script is older than the app. The master taps Update the script in P&L › Setup.';
  if (code === 'no-phone') return 'Turn on notifications on this phone first.';
  if (code === 'bad-hour') return 'Pick an hour from 5 to 10 pm.';
  if (code === 'not-master') return 'Only your own (master) login can do this.';
  if (code === 'not-ready') return "The app and its website don't match yet. Close and reopen the app, or try again in a few minutes.";
  if (code === 'needs-permission') return 'This update needs a new Google permission. Paste the script and settings once more on a computer (P&L › Setup › Google Drive).';
  if (code === 'script-api-off') return 'Turn on Google Apps Script API in the other Gmail (script.google.com/home/usersettings), then try again.';
  if (code.startsWith('script-project-off')) return "Google says the Apps Script API is off for this script's own Google Cloud project, so it can't update itself. Update it by hand this time (Copy script, paste, Deploy › New version). Google said: " + code.slice(19, 220);
  if (code.startsWith('rules-project-off')) return "Google says the Firebase Rules API is off for this script's Google Cloud project. Google said: " + code.slice(18, 220);
  if (code === 'rules-api-off') return 'Firebase Rules API is turned off for your Firebase project in Google Cloud. Turn it on, then try again.';
  if (code === 'bad-email') return "Set the shared login's email first (P&L › Setup › Logins).";
  if (code === 'bad-url') return 'The Google Drive link is wrong. Paste it again in P&L › Setup › Google Drive.';
  if (code === 'nothing-to-put-back') return 'There are no older rules to put back.';
  if (code.startsWith('rules-400')) return 'Google found a problem in the new rules, so nothing changed: ' + code.slice(10, 160);
  if (code.startsWith('rules-refused')) return 'Google refused (' + code.slice(14, 140) + '). The other Gmail must be an Owner of the Firebase project.';
  if (code.startsWith('script-refused')) return 'Google refused the update (' + code.slice(15, 140) + ').';
  if (/^(rules|script)-\d{3}/.test(code)) return 'Google said: ' + code.slice(0, 160);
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
const TRIAL_GOOGLE = 'cashbook-trial-google';
function trialGoogle() {
  try {
    return JSON.parse(localStorage.getItem(TRIAL_GOOGLE)) || {};
  } catch (e) {
    return {};
  }
}
// The trial copy has no Google script; its WhatsApp page shows the features by name only.
const TRIAL_WA_FEATURES = [
  { id: 'breakdown', name: 'Breakdown backup', who: 'Repair people, then supervisors', what: 'Trial copy: the real list comes from the Google script.', template: 'tashi_breakdown', example: [], words: { en: '' } },
];

export async function trialScript(body) {
  const files = trialFiles();
  const g = trialGoogle();
  const version = g.version || SCRIPT_VERSION;
  const keep = (out) => {
    try {
      localStorage.setItem(TRIAL_GOOGLE, JSON.stringify(g));
    } catch (e) {
      // the trial just forgets
    }
    return { ok: true, version: g.version || SCRIPT_VERSION, ...out };
  };
  if (body.action === 'ping') return { ok: true, version, canUpdate: g.canUpdate !== false, email: 'trial@gmail.com', used: JSON.stringify(files).length, limit: 15 * 1024 * 1024 * 1024 };
  if (body.action === 'update') {
    if (!(body.want > version)) return keep({ same: true });
    g.version = body.want;
    return keep({ updated: true, to: body.want });
  }
  if (body.action === 'rules') return keep({ hash: g.rules || '', back: !!g.prev });
  if (body.action === 'rulesUpdate') {
    if (!body.shared || body.shared === body.me) throw codeError('bad-email');
    if (g.rules === body.hash) return keep({ same: true });
    g.prev = g.rules || 'none';
    g.rules = body.hash;
    return keep({ updated: true });
  }
  if (body.action === 'rulesBack') {
    if (!g.prev) throw codeError('nothing-to-put-back');
    g.rules = g.prev === 'none' ? '' : g.prev;
    delete g.prev;
    return keep({ back: true });
  }
  if (String(body.action).startsWith('wa')) {
    if (body.action === 'waTemplates') return keep({ templates: [], made: [], error: '' });
    if (body.action === 'waTest') throw codeError('wa-not-connected');
    const wa = g.wa || (g.wa = { on: false, approved: {}, people: [], phoneId: '', wabaId: '', hasToken: false });
    if (body.action === 'waSetup') {
      if (body.phoneId !== undefined) wa.phoneId = body.phoneId;
      if (body.wabaId !== undefined) wa.wabaId = body.wabaId;
      if (body.accessToken) wa.hasToken = true;
      if (body.warperDays !== undefined) wa.warperDays = Number(body.warperDays) || 5;
      if (body.on !== undefined) {
        if (body.on && !(wa.hasToken && wa.phoneId)) throw codeError('wa-not-connected');
        wa.on = !!body.on;
      }
    }
    if (body.action === 'waApprove') {
      if (body.on) wa.approved[body.feature] = { at: Date.now(), by: 'trial' };
      else delete wa.approved[body.feature];
    }
    if (body.action === 'waPeopleSave') wa.people = (body.people || []).map((x, i) => ({ ...x, id: x.id || 'p' + i, consent: 'waiting' }));
    return keep({ ...wa, connected: !!(wa.hasToken && wa.phoneId), hook: 'trial', verify: 'trial', features: TRIAL_WA_FEATURES, log: [], today: 0, cap: 200 });
  }
  if (body.action === 'alertStatus') return keep({ on: !!(g.alert && g.alert.on), hour: (g.alert && g.alert.hour) || 19, last: null });
  if (body.action === 'alertSetup') {
    g.alert = { on: !!body.on, hour: Number(body.hour) || 19 };
    return keep({ ...g.alert, last: null });
  }
  if (body.action === 'alertTest') return keep({ problems: [], sent: 0 });
  if (body.action === 'weekTest') return keep({ lines: ['Meters: the trial has no Google script'], sent: 0 });
  if (body.action === 'backupStatus') return keep({ on: !!g.backupOn, last: g.backupLast || null });
  if (body.action === 'backupSetup') {
    g.backupOn = !!body.on;
    return keep({ on: g.backupOn, last: g.backupLast || null });
  }
  if (body.action === 'backupNow') {
    g.backupLast = { date: new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10), at: Date.now(), count: 0, size: 1, kept: 1, name: 'Backup (trial).json.gz' };
    return keep({ on: !!g.backupOn, last: g.backupLast });
  }
  if (body.action === 'cardPhoto') {
    const id = 'trial' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    files[id] = { path: 'salary/jacquard/beamReports/' + body.report, name: 'Beam cart.jpg', mime: 'image/jpeg', data: body.data };
    trialKeep(files);
    return { ok: true, id, size: Math.round((String(body.data).length * 3) / 4) };
  }
  if (body.action === 'put') {
    const id = 'trial' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    files[id] = { path: body.path, name: body.name, mime: body.mime, data: body.data };
    trialKeep(files);
    return { ok: true, id, size: Math.round((String(body.data).length * 3) / 4) };
  }
  if (body.action === 'get') {
    const f = files[body.id];
    if (!f || (f.path !== body.path && !String(f.path).startsWith('salary/jacquard/beamReports/'))) throw codeError('not-found');
    return { ok: true, name: f.name, mime: f.mime, data: f.data };
  }
  if (body.action === 'bin') {
    delete files[body.id];
    trialKeep(files);
    return { ok: true, binned: true };
  }
  return { ok: true, sent: 0 };
}
