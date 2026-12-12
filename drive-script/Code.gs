// Tashi files: keeps the apps' files (beam card photos, challan photos, bank statements) in this Gmail's Google
// Drive, in a folder called "Tashi files", and sends the Production app's phone notifications. Once a day
// (at the hour the master picks) it checks the day's production and tells the master's phone about
// problems only; on a normal day it sends nothing.
// Paste it from the app (P&L › Setup › Google Drive › Copy script); don't change it by hand.
//
// Every request from the apps carries the person's app login. Before keeping, opening or binning a
// file, the script asks Firebase, with that same login, for the record the file belongs to, so
// Firebase's safety rules decide: a login that may not see the record gets nothing.
//
// For the master login only, it also updates itself and Firebase's safety rules (P&L › Setup). The
// new code and rules come only from the app's own website, never from the phone that asks; the
// rules there carry placeholders, and the two login emails are filled in here.

var PROJECT = '%%PROJECT%%';
var APP = '%%APP%%';
var VERSION = 6;
var ROOT = 'Tashi files';
var MAX_BYTES = 10 * 1024 * 1024;
var BEAM_NAMES = { 1: 'Gada beam', 2: 'Pattern beam' };
// The Google permissions this script has (the same list as appsscript.json). An update that needs
// more can't be done from the app: it is pasted once more by hand, so Google can ask.
var SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/script.external_request',
  'https://www.googleapis.com/auth/firebase.messaging',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/script.projects',
  'https://www.googleapis.com/auth/script.deployments',
  'https://www.googleapis.com/auth/firebase',
  'https://www.googleapis.com/auth/datastore',
  'https://www.googleapis.com/auth/script.scriptapp',
];
var EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})*\.[a-z]{2,24}$/;

// The records a file can belong to.
var PATHS = {
  beam: /^salary\/jacquard\/beams\/[A-Za-z0-9]{8,40}$/,
  challan: /^salary\/jacquard\/challans\/[A-Za-z0-9]{8,40}$/,
  bank: /^bank\/(jacquard|viscose|personal)\/uploads\/[A-Za-z0-9_-]{8,60}$/,
  report: /^salary\/jacquard\/beamReports\/[A-Za-z0-9]{10,40}$/,
};

var ACTIONS = {
  ping: ping,
  put: filePut,
  get: fileGet,
  bin: fileBin,
  register: register,
  unregister: unregister,
  notify: notify,
  cardPhoto: cardPhoto,
  testPush: testPush,
  update: selfUpdate,
  rules: rulesStatus,
  rulesUpdate: rulesUpdate,
  rulesBack: rulesBack,
  alertStatus: alertStatus,
  alertSetup: alertSetup,
  alertTest: alertTest,
};

function doGet() {
  return reply({ ok: true, version: VERSION });
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (x) {
    return reply({ ok: false, error: 'bad-request', version: VERSION });
  }
  var fn = ACTIONS[req.action];
  if (!fn) return reply({ ok: false, error: 'unknown-action', version: VERSION });
  try {
    var out = fn(req) || {};
    out.ok = true;
    out.version = VERSION;
    return reply(out);
  } catch (x) {
    return reply({ ok: false, error: String((x && x.message) || x), version: VERSION });
  }
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---- Firebase, asked with the person's own login ----

function docUrl(path) {
  return 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/' + path;
}

// The record, or null if there is none. Throws when the login may not see it.
function readDoc(path, token) {
  var opts = { muteHttpExceptions: true };
  if (token) opts.headers = { Authorization: 'Bearer ' + token };
  var r = UrlFetchApp.fetch(docUrl(path), opts);
  var code = r.getResponseCode();
  if (code === 200) return decodeFields(JSON.parse(r.getContentText()).fields || {});
  if (code === 404) return null;
  if (code === 401) throw new Error('login-expired');
  if (code === 403) throw new Error('not-allowed');
  throw new Error('firebase-' + code);
}

function decodeValue(v) {
  if (v == null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('nullValue' in v) return null;
  if ('mapValue' in v) return decodeFields(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decodeValue);
  return null;
}

function decodeFields(f) {
  var o = {};
  for (var k in f) o[k] = decodeValue(f[k]);
  return o;
}

// The email inside the login token. Read only after Firebase has accepted the token.
function tokenEmail(token) {
  var part = String(token || '').split('.')[1] || '';
  while (part.length % 4) part += '=';
  var json = Utilities.newBlob(Utilities.base64DecodeWebSafe(part)).getDataAsString();
  return String(JSON.parse(json).email || '').toLowerCase();
}

function checkPath(kind, path) {
  var re = PATHS[kind];
  if (!re || !re.test(String(path || ''))) throw new Error('bad-path');
}

// A beam keeps its card photo in "photo", a delivery challan its challan photo in "photo", a bank
// upload its statement file in "drive".
function fileRef(doc, kind) {
  return (doc && (kind === 'beam' || kind === 'challan' || kind === 'report' ? doc.photo : doc.drive)) || {};
}

// A beam passed from a worker's Beam passed report keeps the report's photo: the file was made for
// the report, so it is checked against the report (which must still point to that same file).
function photoOwner(doc, kind, path, id, token) {
  var ref = fileRef(doc, kind);
  if (kind !== 'beam' || !ref.report) return path;
  var rp = 'salary/jacquard/beamReports/' + String(ref.report);
  checkPath('report', rp);
  var rep = readDoc(rp, token);
  if (!rep || fileRef(rep, 'report').id !== id) throw new Error('not-found');
  return rp;
}

// ---- Files ----

function ping(req) {
  readDoc('settings/drive', req.token); // any real app login may read it
  return { email: Session.getEffectiveUser().getEmail(), used: DriveApp.getStorageUsed(), limit: DriveApp.getStorageLimit(), canUpdate: true };
}

function filePut(req) {
  checkPath(req.kind, req.path);
  var doc = readDoc(req.path, req.token);
  if (!doc) throw new Error('not-found');
  var ref = fileRef(doc, req.kind);
  // The app first marks the record "sending" with this login; only a login allowed to change the
  // record can do that, so a login that may only see it can't add files.
  if (ref.state !== 'sending' || String(ref.email || '').toLowerCase() !== tokenEmail(req.token)) throw new Error('not-allowed');
  if (!(ref.at > Date.now() - 24 * 3600 * 1000)) throw new Error('too-late');
  var bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length || bytes.length > MAX_BYTES) throw new Error('bad-size');
  var file = folderFor(req.folders).createFile(Utilities.newBlob(bytes, cleanMime(req.mime), cleanName(req.name) || 'file'));
  file.setDescription('tashi:' + req.path);
  return { id: file.getId(), size: bytes.length };
}

function fileGet(req) {
  checkPath(req.kind, req.path);
  // A report can be read by its id without a login, so its photo needs the Beams tick too.
  if (req.kind === 'report') checkBeams(req.token);
  var doc = readDoc(req.path, req.token);
  if (!doc || fileRef(doc, req.kind).id !== req.id) throw new Error('not-found');
  var file = ourFile(req.id, photoOwner(doc, req.kind, req.path, req.id, req.token));
  var blob = file.getBlob();
  return { name: file.getName(), mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// To the bin: only a file whose record is gone, or no longer points to it (a new photo).
function fileBin(req) {
  checkPath(req.kind, req.path);
  var doc = readDoc(req.path, req.token);
  if (doc && fileRef(doc, req.kind).id === req.id) throw new Error('in-use');
  ourFile(req.id, req.path).setTrashed(true);
  return { binned: true };
}

// Only files this script made for that record.
function ourFile(id, path) {
  var file;
  try {
    file = DriveApp.getFileById(String(id));
  } catch (x) {
    throw new Error('not-found');
  }
  if (file.getDescription() !== 'tashi:' + path) throw new Error('not-ours');
  return file;
}

function folderFor(parts) {
  var names = [ROOT].concat((parts || []).map(cleanName).filter(function (n) { return n; })).slice(0, 5);
  var props = PropertiesService.getScriptProperties();
  var key = 'f:' + names.join('/');
  var id = props.getProperty(key);
  if (id) {
    try {
      var f = DriveApp.getFolderById(id);
      if (!f.isTrashed()) return f;
    } catch (x) {
      // gone: made again below
    }
  }
  var folder = DriveApp.getRootFolder();
  for (var i = 0; i < names.length; i++) {
    var it = folder.getFoldersByName(names[i]);
    folder = it.hasNext() ? it.next() : folder.createFolder(names[i]);
  }
  props.setProperty(key, folder.getId());
  return folder;
}

function cleanName(s) {
  return String(s || '').replace(/[\\/:*?"<>|#\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

function cleanMime(m) {
  m = String(m || '');
  return /^[a-z]+\/[a-z0-9.+-]+$/i.test(m) ? m : 'application/octet-stream';
}

// ---- Phone notifications (beam finished) ----

// Only a login that may see the beams (the Beams tick) may get the notifications.
function checkBeams(token) {
  var r = UrlFetchApp.fetch(docUrl('salary/jacquard/beamReports') + '?pageSize=1', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  var code = r.getResponseCode();
  if (code === 401) throw new Error('login-expired');
  if (code !== 200) throw new Error('not-allowed');
}

function hex(bytes) {
  return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function shortHash(s) {
  return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)).slice(0, 32);
}

function register(req) {
  checkBeams(req.token);
  var fcm = String(req.fcm || '');
  if (fcm.length < 20 || fcm.length > 500) throw new Error('bad-token');
  var v = { fcm: fcm, email: tokenEmail(req.token), name: cleanName(req.name), at: Date.now() };
  PropertiesService.getScriptProperties().setProperty('p:' + shortHash(fcm), JSON.stringify(v));
  return { registered: true };
}

function unregister(req) {
  checkBeams(req.token);
  PropertiesService.getScriptProperties().deleteProperty('p:' + shortHash(String(req.fcm || '')));
  return { removed: true };
}

function phones() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = [];
  for (var k in all) {
    if (k.indexOf('p:') !== 0) continue;
    try {
      var v = JSON.parse(all[k]);
      v.key = k;
      out.push(v);
    } catch (x) {
      // skip a broken entry
    }
  }
  return out;
}

// A worker's job card sent a Beam finished report: tell every phone that gets notifications.
// Anyone may call it, so it only ever sends one notification for a new report of the last 30 minutes.
function notify(req) {
  var id = String(req.report || '');
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) throw new Error('bad-report');
  var cache = CacheService.getScriptCache();
  if (cache.get('n:' + id)) return { sent: 0, already: true };
  var rep = readDoc('salary/jacquard/beamReports/' + id, null);
  if (!rep || rep.state !== 'new') throw new Error('not-found');
  if (!(rep.at > Date.now() - 30 * 60 * 1000)) throw new Error('too-late');
  cache.put('n:' + id, '1', 21600);
  if (rep.kind === 'pass') {
    return send(phones(), 'Beam passed?', (rep.machineName || 'A machine') + ', sent by ' + (rep.worker || 'a worker') + ' with a photo. Tap to check.', 'beam-' + id);
  }
  var slots = (rep.slots || []).map(function (s) { return BEAM_NAMES[s] || 'Beam ' + s; }).join(' & ');
  var body = (rep.machineName || 'A machine') + (slots ? ' · ' + slots : '') + ', sent by ' + (rep.worker || 'a worker') + '. Tap to check.';
  return send(phones(), 'Beam finished?', body, 'beam-' + id);
}

// A worker's job card (no login) sends the photo of a Beam passed report: the beam cart at its loom.
// Anyone may call it, so it takes one photo, once, for a new Beam passed report of the last two hours
// that has none yet. The file is made for that report, so only a login that may see the report can
// open it. The job card then writes the file's id on the report.
var CARD_PHOTO_BYTES = 1024 * 1024;
function cardPhoto(req) {
  var id = String(req.report || '');
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) throw new Error('bad-report');
  var path = 'salary/jacquard/beamReports/' + id;
  var cache = CacheService.getScriptCache();
  if (cache.get('p:' + id)) throw new Error('already');
  var rep = readDoc(path, null);
  if (!rep || rep.state !== 'new' || rep.kind !== 'pass') throw new Error('not-found');
  if (rep.photo) throw new Error('already');
  if (!(rep.at > Date.now() - 2 * 3600 * 1000)) throw new Error('too-late');
  var bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length || bytes.length > CARD_PHOTO_BYTES) throw new Error('bad-size');
  var name = istDate(0) + ' ' + cleanName(rep.machineName || 'Loom') + ' passed by ' + cleanName(rep.worker || 'worker') + '.jpg';
  var file = folderFor(['Beam carts', rep.machineName || 'Loom']).createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
  file.setDescription('tashi:' + path);
  cache.put('p:' + id, '1', 21600);
  return { id: file.getId(), size: bytes.length };
}

function testPush(req) {
  checkBeams(req.token);
  var email = tokenEmail(req.token);
  var mine = phones().filter(function (p) { return p.email === email; });
  if (!mine.length) throw new Error('no-phone');
  return send(mine, 'Test notification', 'Beam finished reports will come like this.', 'test');
}

function send(list, title, body, tag, page) {
  if (!list.length) return { sent: 0 };
  var auth = ScriptApp.getOAuthToken();
  var link = APP + 'production/#' + (page || 'beams');
  var reqs = list.map(function (p) {
    return {
      url: 'https://fcm.googleapis.com/v1/projects/' + PROJECT + '/messages:send',
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + auth, 'x-goog-user-project': PROJECT },
      payload: JSON.stringify({ message: { token: p.fcm, data: { title: title, body: body, tag: tag, link: link }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } } }),
    };
  });
  var res = UrlFetchApp.fetchAll(reqs);
  var props = PropertiesService.getScriptProperties();
  var sent = 0;
  var errors = [];
  res.forEach(function (r, i) {
    var code = r.getResponseCode();
    if (code === 200) {
      sent++;
      return;
    }
    var text = r.getContentText();
    if (code === 404 || /UNREGISTERED/.test(text)) props.deleteProperty(list[i].key);
    errors.push(code + ': ' + text.slice(0, 300));
  });
  if (!sent && errors.length) throw new Error('push-failed ' + errors[0]);
  return { sent: sent, failed: errors.length };
}

// ---- Updates from the app (the master login only) ----

// Only the master may list the logins (access/), so Firebase's answer tells the master apart.
function checkMaster(token) {
  if (!token) throw new Error('not-master');
  var r = UrlFetchApp.fetch(docUrl('access') + '?pageSize=1', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  var code = r.getResponseCode();
  if (code === 401) throw new Error('login-expired');
  if (code !== 200) throw new Error('not-master');
  return tokenEmail(token);
}

// A file from the app's own website (published with the app), never from the caller.
function fromApp(path) {
  var r = UrlFetchApp.fetch(APP + path + '?t=' + Date.now(), { muteHttpExceptions: true, followRedirects: true });
  if (r.getResponseCode() !== 200) throw new Error('not-ready');
  return r.getContentText('UTF-8');
}

function shortError(text) {
  try {
    var j = JSON.parse(text);
    return String((j.error && j.error.message) || text).slice(0, 200);
  } catch (x) {
    return String(text).slice(0, 200);
  }
}

function apiResult(r, api) {
  var code = r.getResponseCode();
  var text = r.getContentText();
  if (code >= 200 && code < 300) return text ? JSON.parse(text) : {};
  if (/has not enabled the Apps Script API/i.test(text)) throw new Error('script-api-off');
  if (/SERVICE_DISABLED|has not been used in project|it is disabled/i.test(text)) throw new Error(api + '-api-off');
  if (code === 401 || code === 403) throw new Error(api + '-refused ' + shortError(text));
  throw new Error(api + '-' + code + ' ' + shortError(text));
}

function googleApi(api, method, url, body) {
  var opts = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  // Firebase's Rules API is counted on the Firebase project (this Gmail is an Owner of it).
  if (api === 'rules') opts.headers['x-goog-user-project'] = PROJECT;
  if (body) {
    opts.contentType = 'application/json';
    opts.payload = JSON.stringify(body);
  }
  return apiResult(UrlFetchApp.fetch(url, opts), api);
}

// Update script: the new code and settings from the app's website, put in this script, then the
// web app link moves to that version (the link stays the same).
function selfUpdate(req) {
  checkMaster(req.token);
  var want = Number(req.want) || 0;
  if (want <= VERSION) return { same: true };
  var m = String(req.url || '').match(/^https:\/\/script\.google\.com\/macros\/s\/([A-Za-z0-9_-]{20,})\/exec$/);
  if (!m) throw new Error('bad-url');
  var code = fromApp('drive-script/Code.gs');
  var v = code.match(/var VERSION = (\d+);/);
  // The placeholders are spelled in pieces here, so filling them in doesn't touch these lines.
  var project = '%' + '%PROJECT%' + '%';
  var app = '%' + '%APP%' + '%';
  if (!v || Number(v[1]) !== want || code.indexOf("'" + project + "'") < 0 || code.indexOf("'" + app + "'") < 0) throw new Error('not-ready');
  var settings = fromApp('drive-script/appsscript.json');
  var extra = (JSON.parse(settings).oauthScopes || []).filter(function (s) { return SCOPES.indexOf(s) < 0; });
  if (extra.length) throw new Error('needs-permission');
  var source = code.split(project).join(PROJECT).split(app).join(APP);
  var base = 'https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId();
  googleApi('script', 'put', base + '/content', {
    files: [
      { name: 'Code', type: 'SERVER_JS', source: source },
      { name: 'appsscript', type: 'JSON', source: settings },
    ],
  });
  var made = googleApi('script', 'post', base + '/versions', { description: 'Tashi files ' + want });
  googleApi('script', 'put', base + '/deployments/' + m[1], {
    deploymentConfig: { scriptId: ScriptApp.getScriptId(), versionNumber: made.versionNumber, manifestFileName: 'appsscript', description: 'Tashi files ' + want },
  });
  return { updated: true, to: want };
}

// The rules compared by their words: spaces and line breaks don't count.
function rulesHash(text) {
  var plain = String(text || '').replace(/\s+/g, ' ').trim();
  return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, plain, Utilities.Charset.UTF_8)).slice(0, 32);
}

var RULES_API = 'https://firebaserules.googleapis.com/v1/';

function releasePath() {
  return 'projects/' + PROJECT + '/releases/cloud.firestore';
}

// The rules Firebase uses now.
function liveRules() {
  var rel = googleApi('rules', 'get', RULES_API + releasePath());
  var name = String(rel.rulesetName || '');
  if (!/^projects\/[^/]+\/rulesets\/[A-Za-z0-9-]+$/.test(name)) throw new Error('rules-unknown');
  var set = googleApi('rules', 'get', RULES_API + name);
  var files = (set.source && set.source.files) || [];
  return { name: name, text: files.map(function (f) { return f.content || ''; }).join('\n') };
}

function release(name) {
  googleApi('rules', 'patch', RULES_API + releasePath(), { release: { name: releasePath(), rulesetName: name } });
}

// Whether the rules in Firebase are the app's (the app compares the words' hash with its own).
function rulesStatus(req) {
  checkMaster(req.token);
  var live = liveRules();
  var props = PropertiesService.getScriptProperties();
  return { hash: rulesHash(live.text), back: !!props.getProperty('rules:prev') && props.getProperty('rules:mine') === live.name };
}

// Update safety rules: the rules from the app's website with the two login emails filled in.
// Google checks them before they go live; the rules they replace are kept for Put back.
function rulesUpdate(req) {
  var caller = checkMaster(req.token);
  var me = String(req.me || '').toLowerCase();
  var shared = String(req.shared || '').toLowerCase();
  if (me !== caller) throw new Error('not-master'); // the login that asks stays the master
  if (!EMAIL.test(me) || !EMAIL.test(shared) || shared === me) throw new Error('bad-email');
  var template = fromApp('firestore.rules');
  if (rulesHash(template) !== String(req.want || '')) throw new Error('not-ready');
  if (template.indexOf("'replace-with-your-email'") < 0 || template.indexOf("'replace-with-cashbook-email'") < 0) throw new Error('not-ready');
  var text = template.replace(/replace-with-cashbook-email/g, shared).replace(/replace-with-your-email/g, me);
  if (rulesHash(text) !== String(req.hash || '')) throw new Error('not-ready');
  var live = liveRules();
  if (rulesHash(live.text) === rulesHash(text)) return { same: true };
  var made = googleApi('rules', 'post', RULES_API + 'projects/' + PROJECT + '/rulesets', { source: { files: [{ name: 'firestore.rules', content: text }] } });
  release(made.name);
  var props = PropertiesService.getScriptProperties();
  props.setProperty('rules:prev', live.name);
  props.setProperty('rules:mine', made.name);
  return { updated: true };
}

// Put back the old rules: the ones the last update replaced, while that update is still the live one.
function rulesBack(req) {
  checkMaster(req.token);
  var props = PropertiesService.getScriptProperties();
  var prev = props.getProperty('rules:prev');
  if (!prev || props.getProperty('rules:mine') !== liveRules().name) throw new Error('nothing-to-put-back');
  release(prev);
  props.deleteProperty('rules:prev');
  props.deleteProperty('rules:mine');
  return { back: true };
}

// ---- The evening check (the master's phone, problems only) ----
// Reads the day as this Gmail (an Owner of the Firebase project), so it needs no app login. Settings
// in the script's properties: alert = { on, hour, email } (email: the master's, whose phones get it).

var ALERT_FN = 'eveningCheck';
var ALERT_HOURS = [17, 18, 19, 20, 21, 22];
var LOOK_BACK = 14;
var STOP_WORDS = { beam: 'no beam', repair: 'repair', worker: 'no worker', design: 'design change', power: 'no power', yarn: 'no yarn', other: 'other reason' };

function alertSettings() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty('alert') || '{}') || {};
  } catch (x) {
    return {};
  }
}

function alertLast() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty('alert:last') || 'null');
  } catch (x) {
    return null;
  }
}

function alertStatus(req) {
  checkMaster(req.token);
  var a = alertSettings();
  return { on: !!a.on, hour: a.hour || 19, last: alertLast() };
}

// Turns the evening check on (at an hour from 5 to 10 pm) or off. One daily trigger at most.
function alertSetup(req) {
  var email = checkMaster(req.token);
  var on = !!req.on;
  var hour = Number(req.hour) || 19;
  if (ALERT_HOURS.indexOf(hour) < 0) throw new Error('bad-hour');
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === ALERT_FN) ScriptApp.deleteTrigger(t);
  });
  if (on) ScriptApp.newTrigger(ALERT_FN).timeBased().everyDays(1).atHour(hour).inTimezone('Asia/Kolkata').create();
  PropertiesService.getScriptProperties().setProperty('alert', JSON.stringify({ on: on, hour: hour, email: email }));
  return { on: on, hour: hour, last: alertLast() };
}

// The master taps Check now: today's problems are sent to the master's phones, or a line that all is fine.
function alertTest(req) {
  var email = checkMaster(req.token);
  var date = istDate(0);
  var problems = dayProblems(date);
  var mine = phones().filter(function (p) { return p.email === email; });
  if (!mine.length) throw new Error('no-phone');
  var r = send(mine, alertTitle(problems), problems.length ? problems.join('\n') : 'Nothing needs you today.', 'evening-' + date, 'today');
  return { problems: problems, sent: r.sent };
}

// Run by the daily trigger.
function eveningCheck() {
  var a = alertSettings();
  if (!a.on || !a.email) return;
  var date = istDate(0);
  var problems = dayProblems(date);
  var sent = 0;
  if (problems.length) {
    var mine = phones().filter(function (p) { return p.email === a.email; });
    sent = send(mine, alertTitle(problems), problems.join('\n'), 'evening-' + date, 'today').sent;
  }
  PropertiesService.getScriptProperties().setProperty('alert:last', JSON.stringify({ date: date, problems: problems.length, sent: sent, at: Date.now() }));
}

function alertTitle(problems) {
  if (!problems.length) return 'Tashi Creation: all fine today';
  return 'Tashi Creation: ' + problems.length + (problems.length > 1 ? ' things need' : ' thing needs') + ' you today';
}

// "2026-12-11" in India, n days from today.
function istDate(n) {
  var d = new Date(Date.now() + (330 + n * 1440) * 60000);
  return d.toISOString().slice(0, 10);
}

function addDay(ymd, n) {
  var d = new Date(ymd + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Every record in a list (e.g. salary/jacquard/machines), read as this Gmail.
function listDocs(path) {
  var out = [];
  var next = '';
  for (var guard = 0; guard < 20; guard++) {
    var url = docUrl(path) + '?pageSize=300' + (next ? '&pageToken=' + encodeURIComponent(next) : '');
    var r = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('firebase-' + r.getResponseCode());
    var j = JSON.parse(r.getContentText() || '{}');
    (j.documents || []).forEach(function (d) {
      var o = decodeFields(d.fields || {});
      o.id = String(d.name).split('/').pop();
      out.push(o);
    });
    next = j.nextPageToken || '';
    if (!next) break;
  }
  return out;
}

function meterValue(v) {
  if (typeof v === 'number') return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
  if (typeof v !== 'string' || !v) return 0;
  var sum = 0;
  v.split('+').forEach(function (part) {
    var n = Number(part);
    if (part !== '' && isFinite(n) && n > 0) sum += n;
  });
  return Math.round(sum * 100) / 100;
}

function loomMeters(day, machineId) {
  var cells = ((day && day.meters) || {})[machineId] || {};
  var sum = 0;
  for (var w in cells) sum += meterValue(cells[w]);
  return Math.round(sum * 100) / 100;
}

function byName(a, b) {
  return String(a.name).localeCompare(String(b.name), 'en', { numeric: true });
}

// The same checks as the app's Today tab (src/lib/today.js dayProblems), in plain English lines.
function dayProblems(date) {
  var days = {};
  for (var i = 0; i <= LOOK_BACK; i++) {
    var ymd = addDay(date, -i);
    days[ymd] = readDoc('salary/jacquard/days/' + ymd, ScriptApp.getOAuthToken()) || {};
  }
  var machines = listDocs('salary/jacquard/machines').filter(function (m) { return m.active !== false; }).sort(byName);
  var workers = listDocs('salary/jacquard/workers');
  var reports = listDocs('salary/jacquard/beamReports');
  return problemLines(date, days, machines, workers, reports);
}

function problemLines(date, days, machines, workers, reports) {
  var day = days[date] || {};
  var stops = day.stops || {};
  var out = [];
  var silent = [];
  var stopped = [];
  var low = [];
  machines.forEach(function (m) {
    var meters = loomMeters(day, m.id);
    if (meters > 0) {
      var runs = [];
      for (var i = 1; i <= LOOK_BACK; i++) {
        var x = loomMeters(days[addDay(date, -i)], m.id);
        if (x > 0) runs.push(x);
      }
      if (runs.length >= 3) {
        var usual = Math.round(runs.reduce(function (a, b) { return a + b; }, 0) / runs.length);
        if (meters < usual / 2) low.push(m.name + ' ' + meters + ' of usual ' + usual);
      }
    } else if (stops[m.id]) stopped.push(m.name + ' (' + (STOP_WORDS[stops[m.id]] || stops[m.id]) + ')');
    else silent.push(m.name);
  });
  if (silent.length) out.push('No meters and no reason: ' + silent.join(', '));
  if (stopped.length) out.push('Not running: ' + stopped.join(', '));
  if (low.length) out.push('Low meters: ' + low.join(', '));
  if (typeof day.reading !== 'number') out.push('No DGVCL meter reading');
  var att = day.attendance || {};
  var missing = workers
    .filter(function (w) { return w.active !== false && (w.kind === 'monthly' || w.kind === 'daily') && !att[w.id]; })
    .sort(byName)
    .map(function (w) { return w.name; });
  if (missing.length) out.push('No attendance: ' + missing.join(', '));
  var waiting = reports.filter(function (r) { return r.state === 'new'; }).length;
  if (waiting) out.push(waiting + ' beam report' + (waiting > 1 ? 's' : '') + ' not checked');
  return out;
}
