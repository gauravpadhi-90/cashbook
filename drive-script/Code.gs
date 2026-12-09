// Tashi files: keeps the apps' files (beam card photos, bank statements) in this Gmail's Google
// Drive, in a folder called "Tashi files", and sends the Production app's phone notifications.
// Paste it from the app (P&L › Setup › Google Drive › Copy script); don't change it by hand.
//
// Every request from the apps carries the person's app login. Before keeping, opening or binning a
// file, the script asks Firebase, with that same login, for the record the file belongs to, so
// Firebase's safety rules decide: a login that may not see the record gets nothing.

var PROJECT = '%%PROJECT%%';
var APP = '%%APP%%';
var VERSION = 2;
var ROOT = 'Tashi files';
var MAX_BYTES = 10 * 1024 * 1024;
var BEAM_NAMES = { 1: 'Gada beam', 2: 'Pattern beam' };

// The records a file can belong to.
var PATHS = {
  beam: /^salary\/jacquard\/beams\/[A-Za-z0-9]{8,40}$/,
  bank: /^bank\/(jacquard|viscose|personal)\/uploads\/[A-Za-z0-9_-]{8,60}$/,
};

var ACTIONS = {
  ping: ping,
  put: filePut,
  get: fileGet,
  bin: fileBin,
  register: register,
  unregister: unregister,
  notify: notify,
  testPush: testPush,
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

// A beam keeps its card photo in "photo", a bank upload its statement file in "drive".
function fileRef(doc, kind) {
  return (doc && (kind === 'beam' ? doc.photo : doc.drive)) || {};
}

// ---- Files ----

function ping(req) {
  readDoc('settings/drive', req.token); // any real app login may read it
  return { email: Session.getEffectiveUser().getEmail(), used: DriveApp.getStorageUsed(), limit: DriveApp.getStorageLimit() };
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
  var doc = readDoc(req.path, req.token);
  if (!doc || fileRef(doc, req.kind).id !== req.id) throw new Error('not-found');
  var file = ourFile(req.id, req.path);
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

function shortHash(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); })
    .join('')
    .slice(0, 32);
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
  var slots = (rep.slots || []).map(function (s) { return BEAM_NAMES[s] || 'Beam ' + s; }).join(' & ');
  var body = (rep.machineName || 'A machine') + (slots ? ' · ' + slots : '') + ', sent by ' + (rep.worker || 'a worker') + '. Tap to check.';
  return send(phones(), 'Beam finished?', body, 'beam-' + id);
}

function testPush(req) {
  checkBeams(req.token);
  var email = tokenEmail(req.token);
  var mine = phones().filter(function (p) { return p.email === email; });
  if (!mine.length) throw new Error('no-phone');
  return send(mine, 'Test notification', 'Beam finished reports will come like this.', 'test');
}

function send(list, title, body, tag) {
  if (!list.length) return { sent: 0 };
  var auth = ScriptApp.getOAuthToken();
  var link = APP + 'production/#beams';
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
