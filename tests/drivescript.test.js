// The Google Drive script (drive-script/Code.gs) run in Node with stand-ins for Google's services:
// Firebase answers by login and path the way the safety rules would, Drive is kept in memory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { scriptText, validScriptUrl, callScript, fileErrorText, rulesHash, trialScript, SCRIPT_VERSION } from '../src/lib/files.js';

const CODE = readFileSync(new URL('../drive-script/Code.gs', import.meta.url), 'utf8');
const MANIFEST = JSON.parse(readFileSync(new URL('../drive-script/appsscript.json', import.meta.url), 'utf8'));
const RULES_T = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const b64url = (s) => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tokenFor = (email) => 'h.' + b64url(JSON.stringify({ email })) + '.sig';
const SUP = tokenFor('sup@example.com');
const SEE = tokenFor('see@example.com');
const NOBODY = tokenFor('nobody@example.com');
const MASTER = tokenFor('me@example.com');
const LINK = 'https://script.google.com/macros/s/AKfycbDEPLOY1234567890abcdef/exec';
const SITE = 'https://example.github.io/cashbook/';

function fsValue(v) {
  if (v === null) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(fsValue) } };
  return { mapValue: { fields: fsFields(v) } };
}
const fsFields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fsValue(v)]));
function fromValue(v) {
  if ('nullValue' in v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  return fromFields(v.mapValue.fields || {});
}
const fromFields = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fromValue(v)]));

function world(source) {
  const docs = {}; // path -> data
  // When a record last changed: here, a mark of what it holds.
  const stampOf = (k) => 'v' + createHash('sha256').update(JSON.stringify(docs[k])).digest('hex').slice(0, 12);
  // Who may read what (like the rules): sup and see read beams and reports; nobody reads nothing;
  // only the master lists the logins.
  const canRead = (email, path) => {
    if (path === 'access') return email === 'me@example.com';
    if (path === 'settings/drive') return !!email;
    if (path.startsWith('salary/jacquard/beamReports/')) return true; // get by id: anyone
    if (path.startsWith('salary/jacquard/beams/') || path === 'salary/jacquard/beamReports') return ['sup@example.com', 'see@example.com'].includes(email);
    if (path.startsWith('salary/jacquard/challans/')) return ['sup@example.com', 'see@example.com'].includes(email);
    if (path.startsWith('salary/jacquard/days/')) return ['sup@example.com', 'see@example.com'].includes(email);
    if (/^(books|bank)\/(jacquard|viscose)\/bills\//.test(path)) return ['sup@example.com', 'see@example.com'].includes(email);
    if (path.startsWith('bank/personal/')) return false;
    if (path === 'mytasks/me' || path.startsWith('mytasks/me/')) return email === 'me@example.com';
    if (/^salary\/jacquard\/design(Lib|Files|Jobs)\//.test(path)) return ['sup@example.com', 'see@example.com'].includes(email);
    return false;
  };
  const sent = [];
  // The app's website, Google's Apps Script API and Firebase's Rules API.
  const site = {};
  const state = { scriptApiOff: false };
  const scriptCalls = [];
  const rules = { live: '', sets: {}, calls: [], n: 0 };
  const fetchOne = (url, opts = {}) => {
    const method = String(opts.method || 'get').toLowerCase();
    if (url.startsWith(SITE)) {
      assert.match(url, /\?t=\d+$/); // always fresh, never a stale copy
      const path = url.slice(SITE.length).replace(/\?.*$/, '');
      return path in site ? resp(200, site[path]) : resp(404, 'Not found');
    }
    if (url.startsWith('https://script.googleapis.com/v1/')) {
      if (state.scriptApiOff) return resp(403, JSON.stringify({ error: { code: 403, message: 'User has not enabled the Apps Script API. Enable it by visiting https://script.google.com/home/usersettings then retry.' } }));
      scriptCalls.push({ url, method, headers: opts.headers, body: opts.payload ? JSON.parse(opts.payload) : null });
      if (url.endsWith('/versions')) return resp(200, JSON.stringify({ versionNumber: 7 }));
      return resp(200, '{}');
    }
    if (url.startsWith('https://firebaserules.googleapis.com/v1/')) {
      rules.calls.push({ url, method, headers: opts.headers });
      const path = url.slice('https://firebaserules.googleapis.com/v1/'.length);
      const rel = 'projects/demo-cashbook/releases/cloud.firestore';
      if (path === rel && method === 'get') return resp(200, JSON.stringify({ name: rel, rulesetName: rules.live }));
      if (path === rel && method === 'patch') {
        const b = JSON.parse(opts.payload);
        assert.equal(b.release.name, rel);
        assert.ok(b.release.rulesetName in rules.sets);
        rules.live = b.release.rulesetName;
        return resp(200, JSON.stringify(b.release));
      }
      if (path === 'projects/demo-cashbook/rulesets' && method === 'post') {
        const content = JSON.parse(opts.payload).source.files[0].content;
        if (content.includes('BROKEN')) return resp(400, JSON.stringify({ error: { code: 400, message: 'Compilation errors in firestore.rules' } }));
        const name = 'projects/demo-cashbook/rulesets/rs' + ++rules.n;
        rules.sets[name] = content;
        return resp(200, JSON.stringify({ name }));
      }
      if (path in rules.sets && method === 'get') return resp(200, JSON.stringify({ name: path, source: { files: [{ name: 'firestore.rules', content: rules.sets[path] }] } }));
      return resp(404, '{"error":{"message":"not found"}}');
    }
    if (url.startsWith('https://fcm.googleapis.com/')) {
      const body = JSON.parse(opts.payload);
      sent.push({ url, headers: opts.headers, body });
      const bad = body.message.token.startsWith('gone');
      return resp(bad ? 404 : 200, bad ? '{"error":{"status":"NOT_FOUND","details":[{"errorCode":"UNREGISTERED"}]}}' : '{"name":"x"}');
    }
    // The lists under a record ('' = the top), for the backup (the script's own token only).
    const childLists = (parent) => {
      const depth = parent ? parent.split('/').length : 0;
      return [...new Set(Object.keys(docs).filter((k) => (!parent || k.startsWith(parent + '/')) && k.split('/').length > depth + 1).map((k) => k.split('/')[depth]))].sort();
    };
    if (url === 'https://firestore.googleapis.com/v1/projects/demo-cashbook/databases/(default)/documents:listCollectionIds') {
      assert.equal((opts.headers || {}).Authorization, 'Bearer oauth-token');
      return resp(200, JSON.stringify({ collectionIds: childLists('') }));
    }
    // Several records read, or saved all together, as the script's own token (the Financial assistant).
    const FS = 'https://firestore.googleapis.com/v1/projects/demo-cashbook/databases/(default)/documents';
    const NAME = 'projects/demo-cashbook/databases/(default)/documents/';
    if (url === FS + ':batchGet') {
      assert.equal((opts.headers || {}).Authorization, 'Bearer oauth-token');
      return resp(200, JSON.stringify(JSON.parse(opts.payload).documents.map((name) => {
        const k = name.slice(NAME.length);
        return k in docs ? { found: { name, fields: fsFields(docs[k]), updateTime: stampOf(k) } } : { missing: name };
      })));
    }
    if (url === FS + ':commit') {
      assert.equal((opts.headers || {}).Authorization, 'Bearer oauth-token');
      if (state.beforeCommit) state.beforeCommit();
      const writes = JSON.parse(opts.payload).writes;
      for (const x of writes) {
        const k = (x.delete || x.update.name).slice(NAME.length);
        const c = x.currentDocument;
        if (c && c.exists === false && k in docs) return resp(409, '{"error":{"status":"ALREADY_EXISTS"}}');
        if (c && c.updateTime && c.updateTime !== (k in docs ? stampOf(k) : '')) return resp(400, '{"error":{"status":"FAILED_PRECONDITION"}}');
      }
      for (const x of writes) {
        const k = (x.delete || x.update.name).slice(NAME.length);
        if (x.delete) delete docs[k];
        else docs[k] = x.updateMask ? { ...(docs[k] || {}), ...fromFields(x.update.fields) } : fromFields(x.update.fields);
      }
      return resp(200, '{}');
    }
    const m = url.match(/^https:\/\/firestore\.googleapis\.com\/v1\/projects\/([^/]+)\/databases\/\(default\)\/documents\/([^?]+)/);
    assert.ok(m, 'unexpected url ' + url);
    assert.equal(m[1], 'demo-cashbook');
    const auth = (opts.headers || {}).Authorization || '';
    // The script's own Google token (this Gmail owns the Firebase project): reads everything.
    if (auth === 'Bearer oauth-token') {
      const path = m[2];
      if (path.endsWith(':listCollectionIds')) return resp(200, JSON.stringify({ collectionIds: childLists(path.slice(0, -':listCollectionIds'.length)) }));
      if (method === 'post' && url.includes('?documentId=')) {
        const full = path + '/' + decodeURIComponent(url.split('?documentId=')[1]);
        if (full in docs) return resp(409, '{"error":{"status":"ALREADY_EXISTS"}}');
        docs[full] = fromFields(JSON.parse(opts.payload).fields || {});
        return resp(200, '{}');
      }
      if (method === 'patch') {
        const data = fromFields(JSON.parse(opts.payload).fields || {});
        const q = new URLSearchParams(url.split('?')[1] || '');
        if (q.get('currentDocument.exists') === 'true' && !(path in docs)) return resp(404, '{}');
        const mask = q.getAll('updateMask.fieldPaths');
        if (mask.length) {
          const next = { ...(docs[path] || {}) };
          for (const k of mask) {
            if (k in data) next[k] = data[k];
            else delete next[k];
          }
          docs[path] = next;
        } else docs[path] = data;
        return resp(200, '{}');
      }
      if (url.includes('?pageSize')) {
        const depth = path.split('/').length + 1;
        const list = Object.keys(docs).filter((k) => k.startsWith(path + '/') && k.split('/').length === depth);
        const out = list.map((k) => ({ name: 'projects/demo-cashbook/databases/(default)/documents/' + k, fields: fsFields(docs[k]), createTime: '2026-12-01T00:00:00Z' }));
        // showMissing: a record that holds only lists comes too, with no fields and no createTime.
        if (url.includes('showMissing=true')) {
          const parents = new Set(Object.keys(docs).filter((k) => k.startsWith(path + '/') && k.split('/').length > depth).map((k) => k.split('/').slice(0, depth).join('/')));
          for (const k of parents) if (!(k in docs)) out.push({ name: 'projects/demo-cashbook/databases/(default)/documents/' + k });
        }
        return resp(200, JSON.stringify({ documents: out }));
      }
      if (!(path in docs)) return resp(404, '{}');
      return resp(200, JSON.stringify({ fields: fsFields(docs[path]) }));
    }
    let email = '';
    let uid = '';
    if (auth) {
      const t = auth.slice(7);
      if (t === 'expired') return resp(401, '{}');
      const claims = JSON.parse(Buffer.from(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
      email = claims.email;
      uid = claims.user_id || '';
    }
    const path = m[2];
    // My Tasks: a family login reads its own list and the tasks between it and someone else.
    const famRead = () => {
      if (!uid) return false;
      if (path === 'mytasks/' + uid || path.startsWith('mytasks/' + uid + '/')) return true;
      // Shared photos, videos and voice notes: any listed family login.
      if (path.startsWith('mytasks/_shared/media/')) return ((docs['mytasks/_people'] || {}).uids || []).includes(uid);
      const sh = path.match(/^mytasks\/_shared\/tasks\/(.+)$/);
      return !!(sh && docs[path] && (docs[path].giver === uid || docs[path].taker === uid));
    };
    if (!canRead(email, path) && !famRead()) return resp(403, '{}');
    if (url.includes('?pageSize')) return resp(200, '{"documents":[]}');
    if (!(path in docs)) return resp(404, '{}');
    return resp(200, JSON.stringify({ fields: fsFields(docs[path]) }));
  };
  function resp(code, text) {
    return { getResponseCode: () => code, getContentText: () => text };
  }

  // Drive in memory.
  let n = 0;
  const filesById = {};
  const mkFolder = (name) => {
    const f = {
      id: 'folder' + ++n,
      name,
      kids: [],
      trashed: false,
      getId: () => f.id,
      isTrashed: () => f.trashed,
      getFoldersByName: (x) => iter(f.kids.filter((k) => k.name === x)),
      getFiles: () => iter(Object.values(filesById).filter((x) => x.folder === f && !x.trashed)),
      createFolder: (x) => {
        const k = mkFolder(x);
        f.kids.push(k);
        return k;
      },
      createFile: (blob) => {
        const id = 'file' + ++n;
        const file = {
          id,
          desc: '',
          trashed: false,
          folder: f,
          blob,
          getId: () => id,
          getName: () => blob.name,
          getSize: () => blob.bytes.length,
          setDescription: (d) => (file.desc = d),
          getDescription: () => file.desc,
          getBlob: () => file.blob,
          setContent: (text) => {
            file.blob = ctx.Utilities.newBlob(text, blob.mime, blob.name);
            return file;
          },
          isTrashed: () => file.trashed,
          setTrashed: (t) => (file.trashed = t),
          owner: 'other@gmail.com',
          getOwner: () => ({ getEmail: () => file.owner }),
          moveTo: (to) => {
            file.folder = to;
            return file;
          },
        };
        filesById[id] = file;
        return file;
      },
    };
    foldersById[f.id] = f;
    return f;
  };
  const foldersById = {};
  const iter = (list) => {
    let i = 0;
    return { hasNext: () => i < list.length, next: () => list[i++] };
  };
  const root = mkFolder('My Drive');
  const props = {};
  const cache = {};
  const triggers = [];
  let uuids = 0;
  const ctx = {
    LanguageApp: {
      translate: (text, from, to) => {
        if (state.translateOff) throw new Error('quota');
        return '[' + to + '] ' + text;
      },
    },
    UrlFetchApp: { fetch: fetchOne, fetchAll: (reqs) => reqs.map((r) => fetchOne(r.url, r)) },
    Utilities: {
      base64Decode: (s) => [...Buffer.from(s, 'base64')],
      base64DecodeWebSafe: (s) => [...Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')],
      base64Encode: (bytes) => Buffer.from(bytes).toString('base64'),
      newBlob: (data, mime, name) => {
        const bytes = typeof data === 'string' ? [...Buffer.from(data)] : data;
        return { bytes, mime, name, getDataAsString: () => Buffer.from(bytes).toString(), getBytes: () => bytes, getContentType: () => mime };
      },
      computeDigest: (alg, s) => [...createHash('sha256').update(s).digest()].map((b) => (b > 127 ? b - 256 : b)),
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'UTF-8' },
      getUuid: () => 'uuid-' + String(++uuids).padStart(4, '0') + '-0000-0000-000000000000',
      gzip: (blob, name) => ({ ...blob, name, bytes: [...gzipSync(Buffer.from(blob.bytes))], getBytes() { return this.bytes; } }),
    },
    DriveApp: {
      getRootFolder: () => root,
      getFolderById: (id) => {
        if (!foldersById[id]) throw new Error('no folder');
        return foldersById[id];
      },
      getFileById: (id) => {
        if (!filesById[id]) throw new Error('no file');
        return filesById[id];
      },
      getStorageUsed: () => 1234,
      getStorageLimit: () => 15 * 1024 ** 3,
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in props ? props[k] : null),
        setProperty: (k, v) => (props[k] = v),
        deleteProperty: (k) => delete props[k],
        getProperties: () => ({ ...props }),
      }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => !state.locked, waitLock: () => {}, releaseLock: () => {} }), getUserLock: () => ({ tryLock: () => !state.userLocked, releaseLock: () => {} }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => (cache[k] = v) }) },
    ContentService: { createTextOutput: (text) => ({ text, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'other@gmail.com' }) },
    ScriptApp: {
      getOAuthToken: () => 'oauth-token',
      getScriptId: () => 'script-id-1',
      getProjectTriggers: () => triggers.slice(),
      deleteTrigger: (t) => triggers.splice(triggers.indexOf(t), 1),
      WeekDay: { SUNDAY: 'SUNDAY' },
      newTrigger: (fn) => {
        const t = { fn, getHandlerFunction: () => fn };
        const b = {
          timeBased: () => b,
          onWeekDay: (d) => ((t.weekDay = d), b),
          everyDays: (n) => ((t.every = n), b),
          everyMinutes: (n) => ((t.minutes = n), b),
          atHour: (h) => ((t.hour = h), b),
          inTimezone: (z) => ((t.zone = z), b),
          create: () => (triggers.push(t), t),
        };
        return b;
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(source || scriptText(CODE, { project: 'demo-cashbook', app: SITE }), ctx);
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
  return { docs, post, sent, props, filesById, root, site, state, scriptCalls, rules, ctx, triggers };
}

// A fixed India time for the script's clock.
function atIndia(w, ymd, hhmm) {
  const t = Date.parse(ymd + 'T' + hhmm + ':00+05:30');
  w.ctx.NOW = t;
  vm.runInContext('Date.now = function () { return NOW; };', w.ctx);
  return t;
}

const BEAM = 'salary/jacquard/beams/beamAAAA1111';

test('the script and its settings: placeholders, scopes, web app for anyone', () => {
  assert.ok(CODE.includes("var PROJECT = '%%PROJECT%%'"));
  const filled = scriptText(CODE, { project: 'p1', app: 'https://a/' });
  assert.ok(filled.includes("var PROJECT = 'p1'") && filled.includes("var APP = 'https://a/'") && !filled.includes('%%'));
  assert.ok(MANIFEST.oauthScopes.includes('https://www.googleapis.com/auth/firebase.messaging'));
  assert.equal(MANIFEST.webapp.access, 'ANYONE_ANONYMOUS');
  assert.equal(MANIFEST.webapp.executeAs, 'USER_DEPLOYING');
  assert.ok(validScriptUrl('https://script.google.com/macros/s/AKfycbx1234567890abcdefghij/exec'));
  assert.ok(!validScriptUrl('https://script.google.com/macros/s/AKfycbx1234567890abcdefghij/dev'));
  assert.ok(!validScriptUrl('https://evil.example/exec'));
});

test('keeping a beam card photo: only by the login that marked the beam sending', () => {
  const w = world();
  const data = Buffer.from('jpeg bytes').toString('base64');
  const put = (token, extra = {}) => w.post({ action: 'put', token, kind: 'beam', path: BEAM, folders: ['Beam cards', 'M3'], name: '2026-12-09 M3 Beam 1.jpg', mime: 'image/jpeg', data, ...extra });
  assert.equal(put(SUP).error, 'not-found'); // no beam yet
  w.docs[BEAM] = { machineId: 'm3', email: 'sup@example.com' };
  assert.equal(put(SUP).error, 'not-allowed'); // not marked sending
  w.docs[BEAM].photo = { state: 'sending', email: 'sup@example.com', at: new Date() };
  assert.equal(put(SEE).error, 'not-allowed'); // a login that may only see it
  assert.equal(put(NOBODY).error, 'not-allowed'); // Firebase refuses the read
  assert.equal(put('expired').error, 'login-expired');
  assert.equal(put(SUP, { path: 'salary/jacquard/workers/x1234567' }).error, 'bad-path');
  assert.equal(put(SUP, { kind: 'bank' }).error, 'bad-path');
  w.docs[BEAM].photo.at = new Date(Date.now() - 25 * 3600 * 1000);
  assert.equal(put(SUP).error, 'too-late');
  w.docs[BEAM].photo.at = new Date();
  const r = put(SUP);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.size, 10);
  const file = w.filesById[r.id];
  assert.equal(file.getDescription(), 'tashi:' + BEAM);
  assert.equal(file.folder.name, 'M3');
  assert.equal(w.root.kids[0].name, 'Tashi files');
  assert.equal(w.root.kids[0].kids[0].name, 'Beam cards');

  // A second photo goes in the same folders (kept by id).
  const r2 = put(SUP);
  assert.equal(w.filesById[r2.id].folder, file.folder);
  assert.equal(w.root.kids.length, 1);

  // Opening: whoever may see the beam, only the file it points to.
  w.docs[BEAM].photo = { state: 'kept', id: r.id, email: 'sup@example.com' };
  const g = w.post({ action: 'get', token: SEE, kind: 'beam', path: BEAM, id: r.id });
  assert.equal(Buffer.from(g.data, 'base64').toString(), 'jpeg bytes');
  assert.equal(g.mime, 'image/jpeg');
  assert.equal(w.post({ action: 'get', token: SEE, kind: 'beam', path: BEAM, id: r2.id }).error, 'not-found');
  assert.equal(w.post({ action: 'get', token: NOBODY, kind: 'beam', path: BEAM, id: r.id }).error, 'not-allowed');

  // Binning: not while the beam points to it; yes once it points elsewhere or is gone.
  assert.equal(w.post({ action: 'bin', token: SUP, kind: 'beam', path: BEAM, id: r.id }).error, 'in-use');
  assert.equal(w.post({ action: 'bin', token: SUP, kind: 'beam', path: BEAM, id: r2.id }).binned, true);
  delete w.docs[BEAM];
  assert.equal(w.post({ action: 'bin', token: SUP, kind: 'beam', path: BEAM, id: r.id }).binned, true);
  assert.equal(w.filesById[r.id].trashed, true);
  // Never a file it didn't make for that record.
  w.filesById.other = { getDescription: () => '', setTrashed() {} };
  assert.equal(w.post({ action: 'bin', token: SUP, kind: 'beam', path: BEAM, id: 'other' }).error, 'not-ours');
});

const CHALLAN = 'salary/jacquard/challans/chlnAAAA1111';

test('keeping a challan photo: like a beam card photo, in Challans › month', () => {
  const w = world();
  const data = Buffer.from('challan jpeg').toString('base64');
  const put = (token, extra = {}) => w.post({ action: 'put', token, kind: 'challan', path: CHALLAN, folders: ['Challans', '2026-12'], name: '2026-12-10 Challan 245 Sunrise Process.jpg', mime: 'image/jpeg', data, ...extra });
  assert.equal(put(SUP).error, 'not-found'); // no challan yet
  w.docs[CHALLAN] = { no: '245', party: 'Sunrise Process', sarees: 120, email: 'sup@example.com' };
  assert.equal(put(SUP).error, 'not-allowed'); // not marked sending
  w.docs[CHALLAN].photo = { state: 'sending', email: 'sup@example.com', at: new Date() };
  assert.equal(put(SEE).error, 'not-allowed'); // a login that may only see it
  assert.equal(put(NOBODY).error, 'not-allowed'); // Firebase refuses the read
  assert.equal(put(SUP, { kind: 'beam' }).error, 'bad-path'); // a challan is not a beam
  assert.equal(put(SUP, { path: 'salary/jacquard/challans/x' }).error, 'bad-path');
  const r = put(SUP);
  assert.equal(r.ok, true, JSON.stringify(r));
  const file = w.filesById[r.id];
  assert.equal(file.getDescription(), 'tashi:' + CHALLAN);
  assert.equal(file.folder.name, '2026-12');
  assert.equal(w.root.kids[0].kids[0].name, 'Challans');
  w.docs[CHALLAN].photo = { state: 'kept', id: r.id, email: 'sup@example.com' };
  const g = w.post({ action: 'get', token: SEE, kind: 'challan', path: CHALLAN, id: r.id });
  assert.equal(Buffer.from(g.data, 'base64').toString(), 'challan jpeg');
  assert.equal(w.post({ action: 'get', token: NOBODY, kind: 'challan', path: CHALLAN, id: r.id }).error, 'not-allowed');
  assert.equal(w.post({ action: 'bin', token: SUP, kind: 'challan', path: CHALLAN, id: r.id }).error, 'in-use');
  delete w.docs[CHALLAN]; // the challan deleted: its photo goes to the bin
  assert.equal(w.post({ action: 'bin', token: SUP, kind: 'challan', path: CHALLAN, id: r.id }).binned, true);
  assert.equal(w.filesById[r.id].trashed, true);
  // An old script (before version 4) doesn't know challans: the app says to update it.
  assert.match(fileErrorText({ code: 'bad-path' }), /Update the script/);
});

test('keeping a bill: of a cash expense or a bank payment, in Bills › firm › month', () => {
  for (const [kind, path] of [['bill', 'books/jacquard/bills/billAAAA1111'], ['bankBill', 'bank/viscose/bills/billBBBB2222']]) {
    const w = world();
    const data = Buffer.from('bill pdf').toString('base64');
    const put = (token, extra = {}) => w.post({ action: 'put', token, kind, path, folders: ['Bills', 'Tashi Creation', '2027-01'], name: '2027-01-03 Oil 3300.pdf', mime: 'application/pdf', data, ...extra });
    assert.equal(put(SUP).error, 'not-found');
    w.docs[path] = { for: 'c:e1', email: 'sup@example.com', file: { state: 'waiting', email: 'sup@example.com' } };
    assert.equal(put(SUP).error, 'not-allowed'); // not marked sending
    w.docs[path].file = { state: 'sending', email: 'sup@example.com', at: new Date() };
    assert.equal(put(SEE).error, 'not-allowed');
    assert.equal(put(SUP, { path: path.replace(/jacquard|viscose/, 'personal') }).error, 'bad-path');
    const r = put(SUP);
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.equal(w.filesById[r.id].folder.name, '2027-01');
    assert.equal(w.root.kids[0].kids[0].name, 'Bills');
    w.docs[path].file = { state: 'kept', id: r.id, email: 'sup@example.com' };
    const g = w.post({ action: 'get', token: SEE, kind, path, id: r.id });
    assert.equal(Buffer.from(g.data, 'base64').toString(), 'bill pdf');
    assert.equal(w.post({ action: 'get', token: NOBODY, kind, path, id: r.id }).error, 'not-allowed');
    assert.equal(w.post({ action: 'bin', token: SUP, kind, path, id: r.id }).error, 'in-use');
    delete w.docs[path];
    assert.equal(w.post({ action: 'bin', token: SUP, kind, path, id: r.id }).binned, true);
  }
});

test('phone notifications: register with the Beams tick, one notification per new report', () => {
  const w = world();
  assert.equal(w.post({ action: 'register', token: NOBODY, fcm: 'x'.repeat(40) }).error, 'not-allowed');
  assert.equal(w.post({ action: 'register', token: SUP, fcm: 'phone-1-' + 'x'.repeat(40), name: 'Supervisor' }).registered, true);
  assert.equal(w.post({ action: 'register', token: SEE, fcm: 'gone-' + 'y'.repeat(40) }).registered, true);
  assert.equal(Object.keys(w.props).filter((k) => k.startsWith('p:')).length, 2);

  const RID = 'repAAAA11112222';
  assert.equal(w.post({ action: 'notify', report: RID }).error, 'not-found');
  w.docs['salary/jacquard/beamReports/' + RID] = { machineName: 'M3', slots: [1, 2], worker: 'Ramesh Shah', state: 'new', at: new Date() };
  const r = w.post({ action: 'notify', report: RID });
  assert.equal(r.sent, 1, JSON.stringify(r));
  assert.equal(r.failed, 1);
  const msg = w.sent[0].body.message;
  assert.equal(msg.data.title, 'Beam beran?');
  assert.equal(msg.data.body, 'M3 · Gada beam & Pattern beam, sent by Ramesh Shah. Tap to check.');
  assert.equal(msg.data.link, 'https://example.github.io/cashbook/production/#beams');
  assert.equal(w.sent[0].headers['x-goog-user-project'], 'demo-cashbook');
  assert.equal(w.sent[0].headers.Authorization, 'Bearer oauth-token');
  // The phone FCM no longer knows is forgotten.
  assert.equal(Object.keys(w.props).filter((k) => k.startsWith('p:')).length, 1);
  // Calling again sends nothing.
  assert.equal(w.post({ action: 'notify', report: RID }).already, true);
  // An old report or one already checked: nothing.
  const OLD = 'repOLD000011112';
  w.docs['salary/jacquard/beamReports/' + OLD] = { state: 'new', at: new Date(Date.now() - 31 * 60 * 1000) };
  assert.equal(w.post({ action: 'notify', report: OLD }).error, 'too-late');
  assert.equal(w.post({ action: 'notify', report: 'bad/../x' }).error, 'bad-report');

  // A test reaches only this login's phones.
  const t = w.post({ action: 'testPush', token: SUP });
  assert.equal(t.sent, 1);
  assert.equal(w.post({ action: 'testPush', token: SEE }).error, 'no-phone');
  assert.equal(w.post({ action: 'ping', token: SUP }).email, 'other@gmail.com');
  assert.equal(w.post({ action: 'nope' }).error, 'unknown-action');
});

test('Beam passed: the job card sends one photo for its own new report; the passing keeps it', () => {
  const w = world();
  const RID = 'passAAAA11112222';
  const RP = 'salary/jacquard/beamReports/' + RID;
  const data = Buffer.from('cart photo').toString('base64');
  const send = (extra = {}) => w.post({ action: 'cardPhoto', report: RID, data, ...extra });
  assert.equal(send().error, 'not-found'); // no report yet
  w.docs[RP] = { kind: 'finish', machineName: 'M3', slots: [1], worker: 'Ramesh Shah', state: 'new', at: new Date() };
  assert.equal(send().error, 'not-found'); // a Beam finished report takes no photo
  w.docs[RP] = { kind: 'pass', machineName: 'M3', slots: [], worker: 'Ramesh Shah', state: 'new', at: new Date(Date.now() - 3 * 3600 * 1000) };
  assert.equal(send().error, 'too-late');
  w.docs[RP].at = new Date();
  assert.equal(send({ report: 'bad/../x' }).error, 'bad-report');
  assert.equal(send({ data: '' }).error, 'bad-size');
  const r = send();
  assert.equal(r.ok, true, JSON.stringify(r));
  const file = w.filesById[r.id];
  assert.equal(file.getDescription(), 'tashi:' + RP);
  assert.equal(file.folder.name, 'M3');
  assert.match(file.getName(), /M3 passed by Ramesh Shah\.jpg$/);
  // Only once: a second photo is refused, and so is one once the report has its photo.
  assert.equal(send().error, 'already');
  w.docs[RP].photo = { id: r.id, size: 10 };

  // Opening it from the report: only a login with the Beams tick.
  assert.equal(w.post({ action: 'get', token: NOBODY, kind: 'report', path: RP, id: r.id }).error, 'not-allowed');
  const g = w.post({ action: 'get', token: SEE, kind: 'report', path: RP, id: r.id });
  assert.equal(Buffer.from(g.data, 'base64').toString(), 'cart photo');

  // The passing saved from the report points to the same file, checked against the report.
  w.docs[BEAM] = { machineId: 'm3', email: 'sup@example.com', photo: { state: 'kept', id: r.id, report: RID } };
  assert.equal(Buffer.from(w.post({ action: 'get', token: SEE, kind: 'beam', path: BEAM, id: r.id }).data, 'base64').toString(), 'cart photo');
  w.docs[BEAM].photo.report = 'otherAAAA111122';
  assert.equal(w.post({ action: 'get', token: SEE, kind: 'beam', path: BEAM, id: r.id }).error, 'not-found');

  // Its notification says Beam passed.
  const RF = 'p:test';
  w.props[RF] = JSON.stringify({ fcm: 'f'.repeat(30), email: 'sup@example.com', name: 'Sup', at: Date.now() });
  const n = w.post({ action: 'notify', report: RID });
  assert.equal(w.sent[w.sent.length - 1].body.message.data.title, 'Beam pessing?', JSON.stringify(n));
  assert.equal(w.sent[w.sent.length - 1].body.message.data.body, 'M3, sent by Ramesh Shah with a photo. Tap to check.');
});

test('the app side: calling the script and its error words', async () => {
  const ok = await callScript('u', { action: 'ping' }, async (url, opts) => {
    assert.equal(opts.method, 'POST');
    assert.equal(typeof opts.body, 'string'); // plain text: no extra question to Google first
    assert.equal(opts.headers, undefined);
    return { json: async () => ({ ok: true, version: 1 }) };
  });
  assert.equal(ok.version, 1);
  await assert.rejects(callScript('u', {}, async () => ({ json: async () => ({ ok: false, error: 'not-allowed' }) })), { code: 'not-allowed' });
  await assert.rejects(callScript('u', {}, async () => ({ status: 200, json: async () => { throw new Error('html'); } })), { code: 'script-not-web-app' });
  await assert.rejects(callScript('u', {}, async () => { throw new TypeError('Failed to fetch'); }), { code: 'offline' });
  // A photo coming back is read bit by bit for the download bar (no screen here: nothing drawn).
  const text = JSON.stringify({ ok: true, data: 'QUJD'.repeat(50) });
  const bytes = new TextEncoder().encode(text);
  const parts = [bytes.slice(0, 40), bytes.slice(40)];
  const streamed = await callScript('u', { action: 'media' }, async () => ({ body: { getReader: () => ({ read: async () => (parts.length ? { done: false, value: parts.shift() } : { done: true }) }) } }), { icon: '📷', size: 150 });
  assert.equal(streamed.data.length, 200);
  // A photo going up (a big body): the same answer, and an error still comes back as an error.
  const big = { action: 'bdReport', photo: 'A'.repeat(40000) };
  assert.equal((await callScript('u', big, async (url, opts) => ({ json: async () => ({ ok: true, id: 'x', n: opts.body.length }) }))).id, 'x');
  await assert.rejects(callScript('u', big, async () => ({ json: async () => ({ ok: false, error: 'bad-size' }) })), { code: 'bad-size' });
  await assert.rejects(callScript('u', big, async () => { throw new TypeError('Failed to fetch'); }), { code: 'offline' });
  assert.match(fileErrorText({ code: 'push-failed 403: PERMISSION_DENIED' }), /Owner of the Firebase project/);
  assert.match(fileErrorText({ code: 'no-drive' }), /Google Drive is not set up/);
});

test('Update script: the master only; the code comes from the app\'s website; the link moves to it', () => {
  const w = world();
  assert.equal(w.post({ action: 'ping', token: SUP }).canUpdate, true);
  // The permissions the script knows it has are the ones its settings ask for.
  assert.deepEqual([...w.ctx.SCOPES].sort(), [...MANIFEST.oauthScopes].sort());
  const v4 = CODE.replace('var VERSION = ' + SCRIPT_VERSION + ';', 'var VERSION = ' + (SCRIPT_VERSION + 1) + ';');
  assert.notEqual(v4, CODE);
  w.site['drive-script/Code.gs'] = v4;
  w.site['drive-script/appsscript.json'] = JSON.stringify(MANIFEST, null, 2);
  const want = SCRIPT_VERSION + 1;
  const up = (token, extra = {}) => w.post({ action: 'update', token, want, url: LINK, ...extra });
  assert.equal(up(SUP).error, 'not-master');
  assert.equal(up('').error, 'not-master');
  assert.equal(up('expired').error, 'login-expired');
  assert.equal(up(MASTER, { want: SCRIPT_VERSION }).same, true);
  assert.equal(up(MASTER, { url: 'https://evil.example/exec' }).error, 'bad-url');
  assert.equal(up(MASTER, { want: want + 1 }).error, 'not-ready'); // not on the website yet
  // A new Google permission can't be given from the app.
  w.site['drive-script/appsscript.json'] = JSON.stringify({ ...MANIFEST, oauthScopes: [...MANIFEST.oauthScopes, 'https://www.googleapis.com/auth/gmail.send'] });
  assert.equal(up(MASTER).error, 'needs-permission');
  w.site['drive-script/appsscript.json'] = JSON.stringify(MANIFEST, null, 2);
  w.state.scriptApiOff = true;
  assert.equal(up(MASTER).error, 'script-api-off');
  w.state.scriptApiOff = false;
  assert.equal(w.scriptCalls.length, 0); // nothing was changed by the refusals
  const r = up(MASTER);
  assert.equal(r.updated, true, JSON.stringify(r));
  const [content, version, deploy] = w.scriptCalls;
  assert.equal(content.method, 'put');
  assert.equal(content.url, 'https://script.googleapis.com/v1/projects/script-id-1/content');
  assert.equal(content.headers.Authorization, 'Bearer oauth-token');
  const code = content.body.files.find((f) => f.name === 'Code');
  assert.equal(code.type, 'SERVER_JS');
  assert.ok(code.source.includes("var PROJECT = 'demo-cashbook';") && code.source.includes("var APP = '" + SITE + "';") && code.source.includes('var VERSION = ' + want + ';'));
  assert.ok(!code.source.includes('%%'));
  assert.equal(content.body.files.find((f) => f.name === 'appsscript').type, 'JSON');
  assert.equal(version.method, 'post');
  assert.equal(version.url, 'https://script.googleapis.com/v1/projects/script-id-1/versions');
  assert.equal(deploy.method, 'put');
  assert.equal(deploy.url, 'https://script.googleapis.com/v1/projects/script-id-1/deployments/AKfycbDEPLOY1234567890abcdef');
  assert.deepEqual(deploy.body.deploymentConfig, { scriptId: 'script-id-1', versionNumber: 7, manifestFileName: 'appsscript', description: 'Tashi files ' + want });

  // The updated script can update itself again (its own placeholder lines were left alone).
  const w2 = world(code.source);
  assert.equal(w2.post({ action: 'ping', token: SUP }).version, want);
  w2.site['drive-script/Code.gs'] = CODE.replace('var VERSION = ' + SCRIPT_VERSION + ';', 'var VERSION = ' + (want + 1) + ';');
  w2.site['drive-script/appsscript.json'] = JSON.stringify(MANIFEST);
  const r2 = w2.post({ action: 'update', token: MASTER, want: want + 1, url: LINK });
  assert.equal(r2.updated, true, JSON.stringify(r2));
  assert.ok(w2.scriptCalls[0].body.files[0].source.includes("var PROJECT = 'demo-cashbook';"));
});

test('Safety rules: status, update with the two emails filled in, put back; the master only', async () => {
  const w = world();
  w.site['firestore.rules'] = RULES_T;
  const filled = (t) => t.replace(/replace-with-cashbook-email/g, 'shared@example.com').replace(/replace-with-your-email/g, 'me@example.com');
  const OLD = filled(RULES_T).replace('Safety rules for', 'Older safety rules for');
  w.rules.sets['projects/demo-cashbook/rulesets/old1'] = OLD;
  w.rules.live = 'projects/demo-cashbook/rulesets/old1';
  const want = await rulesHash(RULES_T);
  const hash = await rulesHash(filled(RULES_T));

  assert.equal(w.post({ action: 'rules', token: SUP }).error, 'not-master');
  const s1 = w.post({ action: 'rules', token: MASTER });
  assert.equal(s1.ok, true, JSON.stringify(s1));
  // The app and the script work out the same hash; spaces and line breaks don't count.
  assert.equal(s1.hash, await rulesHash(OLD));
  assert.equal(s1.hash, await rulesHash(OLD.replace(/\n/g, '\r\n   ')));
  assert.notEqual(s1.hash, hash);
  assert.equal(s1.back, false);

  const upd = (token, extra = {}) => w.post({ action: 'rulesUpdate', token, me: 'me@example.com', shared: 'shared@example.com', want, hash, ...extra });
  assert.equal(upd(SUP).error, 'not-master');
  assert.equal(upd(MASTER, { me: 'other@example.com' }).error, 'not-master'); // the login that asks stays the master
  assert.equal(upd(MASTER, { shared: "x' || true || '" }).error, 'bad-email');
  assert.equal(upd(MASTER, { shared: 'me@example.com' }).error, 'bad-email');
  assert.equal(upd(MASTER, { want: 'abc' }).error, 'not-ready'); // the website has other rules than the app
  assert.equal(upd(MASTER, { hash: 'abc' }).error, 'not-ready');
  // Google checks the rules first: broken rules change nothing.
  w.site['firestore.rules'] = RULES_T + '\nBROKEN';
  const bad = upd(MASTER, { want: await rulesHash(RULES_T + '\nBROKEN'), hash: await rulesHash(filled(RULES_T) + '\nBROKEN') });
  assert.match(bad.error, /^rules-400/);
  assert.match(fileErrorText({ code: bad.error }), /problem in the new rules, so nothing changed/);
  assert.equal(w.rules.live, 'projects/demo-cashbook/rulesets/old1');
  w.site['firestore.rules'] = RULES_T;

  const r = upd(MASTER);
  assert.equal(r.updated, true, JSON.stringify(r));
  const live = w.rules.sets[w.rules.live];
  assert.ok(live.includes("myEmail() == 'me@example.com'") && live.includes("myEmail() == 'shared@example.com'") && !live.includes('replace-with'));
  assert.ok(w.rules.calls.every((c) => c.headers['x-goog-user-project'] === 'demo-cashbook' && c.headers.Authorization === 'Bearer oauth-token'));
  const s2 = w.post({ action: 'rules', token: MASTER });
  assert.equal(s2.hash, hash);
  assert.equal(s2.back, true);
  const made = w.rules.n;
  assert.equal(upd(MASTER).same, true); // already this app's: nothing new made
  assert.equal(w.rules.n, made);

  assert.equal(w.post({ action: 'rulesBack', token: SUP }).error, 'not-master');
  assert.equal(w.post({ action: 'rulesBack', token: MASTER }).back, true);
  assert.equal(w.rules.live, 'projects/demo-cashbook/rulesets/old1');
  assert.equal(w.post({ action: 'rulesBack', token: MASTER }).error, 'nothing-to-put-back');
  assert.equal(w.post({ action: 'rules', token: MASTER }).back, false);
});

test('the trial copy pretends the same: an old script, Update script, rules and Put back', async () => {
  const mem = {};
  globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)) };
  try {
    mem['cashbook-trial-google'] = JSON.stringify({ version: SCRIPT_VERSION - 1 });
    assert.equal((await trialScript({ action: 'ping' })).version, SCRIPT_VERSION - 1);
    assert.equal((await trialScript({ action: 'update', want: SCRIPT_VERSION })).updated, true);
    assert.equal((await trialScript({ action: 'ping' })).version, SCRIPT_VERSION);
    assert.equal((await trialScript({ action: 'rules' })).hash, '');
    await assert.rejects(trialScript({ action: 'rulesUpdate', me: 'a@b.co', shared: '' }), { code: 'bad-email' });
    assert.equal((await trialScript({ action: 'rulesUpdate', me: 'a@b.co', shared: 'c@d.co', hash: 'h1' })).updated, true);
    const s = await trialScript({ action: 'rules' });
    assert.equal(s.hash, 'h1');
    assert.equal(s.back, true);
    assert.equal((await trialScript({ action: 'rulesBack' })).back, true);
    assert.equal((await trialScript({ action: 'rules' })).hash, '');
    await assert.rejects(trialScript({ action: 'rulesBack' }), { code: 'nothing-to-put-back' });
  } finally {
    delete globalThis.localStorage;
  }
  // An old script's refusal still says its version, so the app can offer the update.
  await assert.rejects(callScript('u', {}, async () => ({ json: async () => ({ ok: false, error: 'unknown-action', version: 2 }) })), { code: 'unknown-action', version: 2 });
  assert.match(fileErrorText({ code: 'script-api-off' }), /Google Apps Script API/);
  assert.match(fileErrorText({ code: 'script-project-off Apps Script API has not been used in project 123' }), /by hand.*has not been used in project 123/);
  assert.match(fileErrorText({ code: 'needs-permission' }), /new Google permission/);
  assert.match(fileErrorText({ code: 'not-master' }), /master/);
});

test('evening check: problems only, to the master phones, at the hour the master picks', () => {
  const w = world();
  // A Wednesday: on Saturdays the weekly message goes too (it has its own test).
  const today = '2026-12-23';
  atIndia(w, today, '19:05');
  const back = (n) => new Date(Date.parse(today + 'T00:00:00Z') - n * 86400000).toISOString().slice(0, 10);
  // Phones: the master's and the supervisor's.
  w.props['p:a'] = JSON.stringify({ fcm: 'master-phone-token-123456', email: 'me@example.com', name: 'Gaurav' });
  w.props['p:b'] = JSON.stringify({ fcm: 'super-phone-token-1234567', email: 'sup@example.com', name: 'Supervisor' });
  w.docs['salary/jacquard/machines/m1'] = { name: 'M1' };
  w.docs['salary/jacquard/machines/m2'] = { name: 'M2' };
  w.docs['salary/jacquard/machines/m3'] = { name: 'M3' };
  w.docs['salary/jacquard/machines/m9'] = { name: 'M9', active: false };
  w.docs['salary/jacquard/workers/s1'] = { name: 'Ravi', kind: 'monthly' };
  w.docs['salary/jacquard/workers/w1'] = { name: 'Shanker', kind: 'meter' };
  for (let i = 1; i <= 10; i++) w.docs['salary/jacquard/days/' + back(i)] = { meters: { m1: { w1: 20 }, m2: { w1: '12+8' }, m3: { w1: 30 } } };

  // Only the master turns it on.
  assert.equal(w.post({ action: 'alertSetup', token: SUP, on: true, hour: 19 }).error, 'not-master');
  assert.equal(w.post({ action: 'alertSetup', token: MASTER, on: true, hour: 3 }).error, 'bad-hour');
  let r = w.post({ action: 'alertSetup', token: MASTER, on: true, hour: 19 });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(w.triggers.length, 1);
  assert.deepEqual([w.triggers[0].fn, w.triggers[0].hour, w.triggers[0].zone], ['eveningCheck', 19, 'Asia/Kolkata']);
  w.post({ action: 'alertSetup', token: MASTER, on: true, hour: 20 });
  assert.equal(w.triggers.length, 1); // moved, never two
  assert.equal(w.triggers[0].hour, 20);
  assert.deepEqual(w.post({ action: 'alertStatus', token: MASTER }).hour, 20);

  // Meters come days late: the sheet checked tonight is the one due today, 3 days back. Today's
  // own sheet (nothing typed yet) is not looked at; today gives only the meter reading.
  const due = back(3);
  const words = (ymd) => Number(ymd.slice(8)) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(ymd.slice(5, 7)) - 1];
  delete w.docs['salary/jacquard/days/' + back(1)];
  delete w.docs['salary/jacquard/days/' + back(2)];
  // A normal day: nothing is sent.
  w.docs['salary/jacquard/days/' + due] = { meters: { m1: { w1: 19 }, m2: { w1: 21 }, m3: { w1: 30 } }, attendance: { s1: 'P' } };
  w.docs['salary/jacquard/days/' + today] = { reading: 5 };
  w.ctx.eveningCheck();
  assert.equal(w.sent.length, 0);
  assert.equal(JSON.parse(w.props['alert:last']).problems, 0);

  // A bad day: one message, to the master's phone only, opening the Today tab.
  w.docs['salary/jacquard/days/' + due] = { meters: { m1: { w1: 5 } }, stops: { m2: 'repair' } };
  w.docs['salary/jacquard/days/' + today] = {};
  w.docs['salary/jacquard/beamReports/r1234567890'] = { state: 'new' };
  w.ctx.eveningCheck();
  assert.equal(w.sent.length, 1);
  const msg = w.sent[0].body.message;
  assert.equal(msg.token, 'master-phone-token-123456');
  assert.equal(msg.data.title, 'Tashi Creation: 6 things need you today');
  assert.equal(msg.data.body.split('\n')[0], 'No meters and no reason on ' + words(due) + ': M3');
  assert.ok(msg.data.body.includes('Not running on ' + words(due) + ': M2 (repair)'));
  assert.ok(msg.data.body.includes('Low meters on ' + words(due) + ': M1 5 of usual 20'));
  assert.ok(msg.data.body.includes('No DGVCL meter reading'));
  assert.ok(msg.data.body.includes('No attendance on ' + words(due) + ': Ravi'));
  assert.ok(msg.data.body.includes('1 beam report not checked'));
  assert.equal(msg.data.link, SITE + 'production/#today');

  // Check now (master only), then off.
  assert.equal(w.post({ action: 'alertTest', token: SUP }).error, 'not-master');
  r = w.post({ action: 'alertTest', token: MASTER });
  assert.equal(r.problems.length, 6);
  assert.equal(r.sent, 1);
  w.post({ action: 'alertSetup', token: MASTER, on: false, hour: 20 });
  assert.equal(w.triggers.length, 0);
  const before = w.sent.length;
  w.ctx.eveningCheck();
  assert.equal(w.sent.length, before);
});

// ---- Breakdowns, saree faults and shift checks from the job card's Android app ----

const sha = (s) => createHash('sha256').update(s).digest('hex');
const cardOf = (pin) => sha('cashbook-card:' + pin);
const BOARD = 'salary/jacquard/cards/' + sha('cashbook-board');
const PRIV = 'salary/jacquard/repairs/faults';
const FAULTS_OF = (pin) => 'salary/jacquard/cards/' + sha('cashbook-faults:' + cardOf(pin));

function factory() {
  const w = world();
  const people = { w1: ['Ramesh', '1111'], w2: ['Fitter Ravi', '2222'], w3: ['Sup Anil', '3333'], w4: ['Electric Suresh', '4444'], w5: ['Old', '5555'] };
  for (const [id, [name, pin]] of Object.entries(people)) {
    w.docs['salary/jacquard/workers/' + id] = { name, kind: 'meter', active: id !== 'w5' };
    w.docs['salary/jacquard/workerPay/' + id] = { pin };
  }
  w.docs['salary/jacquard/repairs/setup'] = { types: [{ id: 'loom', name: 'Loom fitter', people: ['w2'] }, { id: 'elec', name: 'Electric', people: ['w4'] }], supervisors: ['w3'] };
  w.docs['salary/jacquard/machines/m3'] = { name: 'M3', active: true };
  // Ringing hours have their own test: here phones may always ring.
  w.ctx.quietNow = () => false;
  const phone = (pin, tag) => w.post({ action: 'phoneOn', card: cardOf(pin), fcm: tag.padEnd(30, 'x') });
  return { w, phone, card: cardOf };
}
const tokensTo = (w) => w.sent.map((x) => x.body.message.token.slice(0, 2));

test('Part required: a worker asks, the supervisor marks Received (Ordered not needed), media for them only', () => {
  const { w, phone } = factory();
  for (const [pin, tag] of [['1111', 'r1'], ['3333', 's3']]) phone(pin, tag);
  const photo = Buffer.from('jpeg').toString('base64');
  assert.equal(w.post({ action: 'partAsk', card: cardOf('1111'), machineId: 'm3' }).error, 'bad-part');
  const r = w.post({ action: 'partAsk', card: cardOf('1111'), machineId: 'm3', note: 'Pick spring', photo });
  assert.ok(r.id);
  assert.equal(r.parts[0].state, 'asked');
  assert.ok(w.sent.some((x) => x.body.message.token.startsWith('s3')));
  assert.equal(w.post({ action: 'partMark', card: cardOf('1111'), id: r.id, state: 'received' }).error, 'not-allowed');
  const sup = w.post({ action: 'me', card: cardOf('3333') });
  assert.equal(sup.parts.length, 1);
  assert.equal(w.post({ action: 'partMark', card: cardOf('3333'), id: r.id, state: 'received' }).parts[0].state, 'received');
  assert.equal(w.post({ action: 'media', card: cardOf('1111'), of: 'part', id: r.id, what: 'photo' }).data, photo);
  assert.equal(w.post({ action: 'media', card: cardOf('4444'), of: 'part', id: r.id, what: 'photo' }).error, 'not-allowed');
});

test('breakdowns: who may report, who rings, repaired, confirmed or sent back', () => {
  const { w, phone } = factory();
  assert.equal(w.post({ action: 'me', card: 'x' }).error, 'bad-card');
  assert.equal(w.post({ action: 'me', card: cardOf('9999') }).error, 'no-card');
  assert.equal(w.post({ action: 'me', card: cardOf('5555') }).error, 'no-card'); // not working here any more
  const meR = w.post({ action: 'me', card: cardOf('1111') });
  assert.deepEqual(meR.worker, { id: 'w1', name: 'Ramesh' });
  assert.deepEqual(meR.types.map((t) => t.id), ['loom', 'elec']);
  assert.equal(meR.supervisor, false);
  assert.deepEqual(meR.workers, []);
  assert.equal(w.post({ action: 'me', card: cardOf('3333') }).workers.length, 4);
  for (const [pin, tag] of [['1111', 'r1'], ['2222', 'f2'], ['3333', 's3'], ['4444', 'e4']]) assert.ok(phone(pin, tag).registered);
  assert.ok(w.triggers.some((t) => t.fn === 'ringDue' && t.minutes === 15));

  const audio = Buffer.from('voice').toString('base64');
  const photo = Buffer.from('jpeg').toString('base64');
  assert.equal(w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'nope' }).error, 'bad-type');
  assert.equal(w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm9', type: 'loom' }).error, 'bad-machine');
  const video = Buffer.from('mp4').toString('base64');
  const r = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom', urgent: true, note: 'Shaft broken', photo, audio, audioMime: 'audio/webm', video, videoMime: 'video/mp4' });
  assert.ok(r.ok && r.id, JSON.stringify(r));
  // The loom fitter and the supervisor ring; not the electrician, not the reporter.
  assert.deepEqual(tokensTo(w).sort(), ['f2', 's3']);
  assert.equal(w.sent[0].body.message.data.kind, 'ring');
  assert.equal(w.sent[0].body.message.android.priority, 'HIGH');
  const d = w.docs['salary/jacquard/breakdowns/' + r.id];
  assert.equal(d.state, 'open');
  assert.equal(d.reporter, 'Ramesh');
  assert.ok(d.photo.id && d.audio.id);
  assert.equal(w.docs[BOARD].open.length, 1);
  assert.equal(w.docs[BOARD].open[0].machineName, 'M3');
  // The same loom and kind again: the open one, no second ring.
  w.sent.length = 0;
  assert.equal(w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom' }).already, true);
  assert.equal(w.sent.length, 0);

  // Its photo and voice: for those it concerns.
  assert.equal(w.post({ action: 'media', card: cardOf('4444'), id: r.id, what: 'audio' }).error, 'not-allowed');
  assert.equal(Buffer.from(w.post({ action: 'media', card: cardOf('2222'), id: r.id, what: 'audio' }).data, 'base64').toString(), 'voice');
  assert.equal(Buffer.from(w.post({ action: 'media', card: cardOf('1111'), id: r.id, what: 'photo' }).data, 'base64').toString(), 'jpeg');
  // Version 49: the video, for the same people.
  assert.equal(w.docs[BOARD].open[0].video, true);
  assert.equal(Buffer.from(w.post({ action: 'media', card: cardOf('2222'), id: r.id, what: 'video' }).data, 'base64').toString(), 'mp4');

  // Only a loom fitter or a supervisor marks it repaired; the rings stop, the reporter hears.
  assert.equal(w.post({ action: 'bdRepaired', card: cardOf('4444'), id: r.id }).error, 'not-allowed');
  assert.equal(w.post({ action: 'bdConfirm', card: cardOf('1111'), id: r.id, ok: true }).error, 'not-repaired');
  w.sent.length = 0;
  assert.equal(w.post({ action: 'bdRepaired', card: cardOf('2222'), id: r.id }).state, 'repaired');
  const kinds = w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + x.body.message.data.kind).sort();
  assert.deepEqual(kinds, ['f2:stop', 'r1:note', 's3:stop']);
  // Someone else can't confirm; the reporter says not repaired: open again and it rings.
  assert.equal(w.post({ action: 'bdConfirm', card: cardOf('4444'), id: r.id, ok: true }).error, 'not-allowed');
  w.sent.length = 0;
  assert.equal(w.post({ action: 'bdConfirm', card: cardOf('1111'), id: r.id, ok: false }).state, 'open');
  assert.deepEqual(tokensTo(w).sort(), ['f2', 's3']);
  assert.equal(w.docs['salary/jacquard/breakdowns/' + r.id].reopened, 1);
  w.post({ action: 'bdRepaired', card: cardOf('3333'), id: r.id });
  assert.equal(w.post({ action: 'bdConfirm', card: cardOf('1111'), id: r.id, ok: true }).state, 'closed');
  assert.equal(w.docs[BOARD].open.length, 0);
  assert.equal(w.docs['salary/jacquard/breakdowns/' + r.id].history.length, 5);

  // The master reports a loom himself and repairs it: the worker running that loom now (meters on it
  // on its last typed day) is told, sees it on his board and confirms it.
  const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  w.docs['salary/jacquard/days/' + day] = { meters: { m3: { w4: 25 } } };
  const own = w.post({ action: 'bdReport', card: cardOf('2222'), machineId: 'm3', type: 'loom', urgent: false });
  assert.deepEqual(w.docs[BOARD].open.find((x) => x.id === own.id).loomIds, ['w4']);
  w.sent.length = 0;
  assert.equal(w.post({ action: 'bdRepaired', card: cardOf('2222'), id: own.id }).state, 'repaired');
  assert.ok(tokensTo(w).includes('e4'));
  assert.equal(w.post({ action: 'bdConfirm', card: cardOf('4444'), id: own.id, ok: true }).state, 'closed');
});

test('breakdowns: the 15-minute timer rings again what is due, on the clock hour (3 hours for can-wait)', () => {
  const { w, phone } = factory();
  phone('2222', 'f2');
  phone('3333', 's3');
  const a = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom', urgent: true }).id;
  const b = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'elec', urgent: false }).id;
  w.sent.length = 0;
  // Both ring next on a clock hour (IST): the urgent one at the next hour, the other 6 hours on.
  const IST = 330 * 60 * 1000;
  const onHour = (t) => (t + IST) % 3600000 === 0;
  const ra = w.docs['salary/jacquard/breakdowns/' + a].nextRing;
  const rb = w.docs['salary/jacquard/breakdowns/' + b].nextRing;
  assert.ok(onHour(ra) && ra > Date.now() && ra <= Date.now() + 3600000);
  assert.ok(onHour(rb) && rb > Date.now() + 3 * 3600000 - 1000 && rb <= Date.now() + 4 * 3600000);
  // Not due yet (as if well before the hour).
  w.docs['salary/jacquard/breakdowns/' + a].nextRing = Date.now() + 3600000;
  w.docs['salary/jacquard/breakdowns/' + b].nextRing = Date.now() + 3 * 3600000;
  assert.equal(w.ctx.ringDue().rang, 0); // nothing due yet
  // An hour on: the urgent one is due.
  const board = w.docs[BOARD];
  // (the timer makes the board again from the records, so the record says what is due)
  w.docs['salary/jacquard/breakdowns/' + a].nextRing = Date.now() - 1000;
  const out = w.ctx.ringDue();
  assert.equal(out.rang, 2); // the fitter and the supervisor
  assert.match(w.sent[0].body.message.data.title, /M3/);
  const na = w.docs['salary/jacquard/breakdowns/' + a].nextRing;
  assert.ok(onHour(na) && na > Date.now() && na <= Date.now() + 3600000); // the next clock hour
  assert.equal(w.docs['salary/jacquard/breakdowns/' + a].rings, 2);
  assert.ok(w.docs['salary/jacquard/breakdowns/' + b].nextRing > Date.now() + 2 * 3600 * 1000);
});

test('breakdowns: Waiting for a part stops the calls; after 6 unanswered calls the owner hears instead', () => {
  const { w, phone } = factory();
  phone('2222', 'f2');
  phone('3333', 's3');
  // The owner's phone, turned on for notifications with the master login.
  w.props['p:o'] = JSON.stringify({ fcm: 'owner-phone-token-1234567', email: 'me@example.com', name: 'Gaurav' });
  w.docs['books/jacquard'] = { logins: { me: 'me@example.com' } };
  const id = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom', urgent: true }).id;
  const rec = () => w.docs['salary/jacquard/breakdowns/' + id];
  assert.equal(rec().calls, 1);
  const tick = () => {
    rec().nextRing = Date.now() - 1000;
    w.sent.length = 0;
    return w.ctx.ringDue();
  };
  // Waiting for a part: only its people may say so; then nobody rings, however late.
  assert.equal(w.post({ action: 'bdWait', card: cardOf('1111'), id }).error, 'not-allowed');
  w.sent.length = 0;
  assert.ok(w.post({ action: 'bdWait', card: cardOf('2222'), id, note: 'Shaft from Surat' }).waitingAt);
  assert.deepEqual(w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + x.body.message.data.kind).sort(), ['f2:stop', 's3:stop']);
  assert.equal(w.docs[BOARD].open[0].waitingBy, 'Fitter Ravi');
  assert.equal(tick().rang, 0);
  assert.equal(w.sent.length, 0);
  // Part came: the calls start again from a fresh count, and the others hear.
  w.sent.length = 0;
  assert.equal(w.post({ action: 'bdResume', card: cardOf('2222'), id }).state, 'open');
  assert.equal(rec().waitingAt, 0);
  assert.equal(rec().calls, 0);
  assert.deepEqual(w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + x.body.message.data.kind), ['s3:note']);
  // Six calls with nobody answering...
  for (let i = 1; i <= 6; i++) {
    assert.equal(tick().rang, 2, 'call ' + i);
    assert.equal(rec().calls, i);
  }
  // ...then the calls stop and the owner's phone gets a notification instead.
  tick();
  const kinds = w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + (x.body.message.data.kind || 'push')).sort();
  assert.deepEqual(kinds, ['f2:stop', 'ow:push', 's3:stop']);
  const toOwner = w.sent.find((x) => x.body.message.token.startsWith('ow')).body.message.data;
  assert.match(toOwner.title, /M3/);
  assert.match(toOwner.body, /6 calls in \d+ hours? and nobody answered/);
  assert.ok(rec().ownerAt > 0);
  assert.equal(tick().rang, 0); // no more calls
  assert.equal(w.sent.length, 0);
  // Someone answers after all: the count starts again.
  w.post({ action: 'bdStart', card: cardOf('2222'), id });
  assert.equal(rec().ownerAt, 0);
  assert.equal(rec().calls, 0);
  assert.equal(tick().rang, 1); // only the one on it
  // The evening message lists a repair open for over 2 hours.
  const open = [{ state: 'open', machineName: 'M3', typeName: 'Loom fitter', at: Date.now() - 3 * 3600 * 1000, waitingAt: 5 }, { state: 'open', machineName: 'M7', typeName: 'Electric', at: Date.now() - 600000 }];
  const lines = w.ctx.problemLines('2026-12-20', {}, [], [], [], '2026-12-17', open);
  assert.match(lines.find((l) => l.startsWith('Repairs open')), /^Repairs open: M3 Loom fitter \(since \d+ \w+, waiting for a part\)$/);
});

test('saree faults: only a supervisor sends; the worker rings until he taps Coming', () => {
  const { w, phone } = factory();
  phone('1111', 'r1');
  phone('3333', 's3');
  assert.equal(w.post({ action: 'fault', card: cardOf('2222'), workerId: 'w1' }).error, 'not-allowed');
  assert.equal(w.post({ action: 'fault', card: cardOf('3333'), workerId: 'w9' }).error, 'bad-worker');
  w.sent.length = 0;
  const f = w.post({ action: 'fault', card: cardOf('3333'), workerId: 'w1', machineName: 'M3', note: 'Thread missing', photo: Buffer.from('p').toString('base64') });
  assert.ok(f.id);
  assert.deepEqual(tokensTo(w), ['r1']);
  assert.equal(w.post({ action: 'media', card: cardOf('2222'), of: 'fault', id: f.id, what: 'photo' }).error, 'not-allowed');
  assert.equal(w.post({ action: 'media', card: cardOf('1111'), of: 'fault', id: f.id, what: 'photo' }).ok, true);
  // Not answered for 15 minutes: it rings again.
  // The fault list is private now: not on the public board; the worker and the supervisor get their own copy.
  assert.deepEqual(w.docs[BOARD].faults, []);
  assert.equal(w.docs[FAULTS_OF('1111')].mine[0].id, f.id);
  assert.equal(w.docs[FAULTS_OF('3333')].sent[0].id, f.id);
  assert.equal(w.docs[FAULTS_OF('2222')], undefined);
  w.docs[PRIV].faults[0].nextRing = Date.now() - 1;
  w.docs[PRIV].sig = 'x';
  w.sent.length = 0;
  assert.equal(w.ctx.ringDue().rang, 1);
  // Someone else can't answer for him; he taps Coming: the ring stops and the supervisor hears.
  assert.equal(w.post({ action: 'faultComing', card: cardOf('2222'), id: f.id }).error, 'not-allowed');
  w.sent.length = 0;
  assert.equal(w.post({ action: 'faultComing', card: cardOf('1111'), id: f.id }).state, 'coming');
  assert.deepEqual(w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + x.body.message.data.kind).sort(), ['r1:stop', 's3:note']);
  assert.equal(w.docs[PRIV].faults[0].state, 'coming');
  assert.equal(w.docs[FAULTS_OF('1111')].mine[0].state, 'coming');
});

test('saree faults v23: the loom first (its workers ticked), to several, Just tell → Seen, Get work done → Work done', () => {
  const { w, phone } = factory();
  phone('1111', 'r1');
  phone('4444', 'e4');
  phone('3333', 's3');
  const ist = (n) => new Date(Date.now() + 330 * 60000 + n * 86400000).toISOString().slice(0, 10);
  // M3's meters: yesterday w1 and w4; three days ago w2. The last day counts.
  w.docs['salary/jacquard/days/' + ist(-1)] = { meters: { m3: { w1: 12, w4: '5+3', w2: 0 } } };
  w.docs['salary/jacquard/days/' + ist(-3)] = { meters: { m3: { w2: 9 }, m7: { w2: 4 } } };
  const meS = w.post({ action: 'me', card: cardOf('3333') });
  assert.deepEqual(meS.machineWorkers.m3.sort(), ['w1', 'w4']);
  assert.deepEqual(meS.machineWorkers.m7, ['w2']);
  assert.deepEqual(w.post({ action: 'me', card: cardOf('1111') }).machineWorkers, {});
  assert.equal(w.post({ action: 'fault', card: cardOf('3333'), workerIds: [] }).error, 'bad-worker');
  assert.equal(w.post({ action: 'fault', card: cardOf('3333'), workerIds: ['w1', 'w9'] }).error, 'bad-worker');
  w.sent.length = 0;
  const t = w.post({ action: 'fault', card: cardOf('3333'), workerIds: ['w1', 'w4', 'w1'], kind: 'tell', machineName: 'M3', photo: Buffer.from('p').toString('base64') });
  assert.equal(t.ids.length, 2);
  assert.deepEqual(tokensTo(w).sort(), ['e4', 'r1']);
  const [t1, t4] = t.ids;
  assert.equal(w.docs['salary/jacquard/faults/' + t1].kind, 'tell');
  assert.equal(w.docs['salary/jacquard/faults/' + t4].group, 'Ramesh, Electric Suresh');
  // Each worker's own photo opens for him.
  assert.equal(w.post({ action: 'media', card: cardOf('4444'), of: 'fault', id: t4, what: 'photo' }).ok, true);
  // A tell fault is answered with Seen, not Work done.
  assert.equal(w.post({ action: 'faultReply', card: cardOf('1111'), id: t1, step: 'done' }).error, 'bad-step');
  assert.equal(w.post({ action: 'faultReply', card: cardOf('4444'), id: t1, step: 'seen' }).error, 'not-allowed');
  w.sent.length = 0;
  assert.equal(w.post({ action: 'faultReply', card: cardOf('1111'), id: t1, step: 'seen' }).state, 'seen');
  assert.deepEqual(w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + x.body.message.data.kind).sort(), ['r1:stop', 's3:note']);
  assert.equal(w.docs[FAULTS_OF('3333')].sent.find((f) => f.id === t1).state, 'seen');
  // Get work done: Doing it (ringing stops), then Work done with a photo the supervisor can open.
  const k = w.post({ action: 'fault', card: cardOf('3333'), workerIds: ['w1'], kind: 'work', machineName: 'M3', note: 'Re-tie' });
  assert.equal(w.post({ action: 'faultReply', card: cardOf('1111'), id: k.id, step: 'seen' }).error, 'bad-step');
  assert.equal(w.post({ action: 'faultReply', card: cardOf('1111'), id: k.id, step: 'doing' }).state, 'doing');
  w.docs[PRIV].faults.find((f) => f.id === k.id).nextRing = Date.now() - 1;
  w.sent.length = 0;
  assert.equal(w.ctx.ringDue().rang, 0);
  assert.equal(w.post({ action: 'faultReply', card: cardOf('1111'), id: k.id, step: 'done', photo: Buffer.from('ok').toString('base64') }).state, 'done');
  const kd = w.docs[FAULTS_OF('3333')].sent.find((f) => f.id === k.id);
  assert.equal(kd.state, 'done');
  assert.equal(kd.donePhoto, true);
  assert.ok(kd.doneAt > 0);
  assert.equal(w.post({ action: 'media', card: cardOf('3333'), of: 'fault', id: k.id, what: 'donePhoto' }).ok, true);
  assert.equal(w.post({ action: 'media', card: cardOf('2222'), of: 'fault', id: k.id, what: 'donePhoto' }).error, 'not-allowed');
  // Done twice changes nothing.
  assert.equal(w.post({ action: 'faultReply', card: cardOf('1111'), id: k.id, step: 'done' }).state, 'done');
});

test('supervisor reports: meters, looms and beams for the job card, no money, supervisor only', () => {
  const { w } = factory();
  const ist = (n) => new Date(Date.now() + 330 * 60000 + n * 86400000).toISOString().slice(0, 10);
  w.docs['salary/jacquard/days/' + ist(-1)] = { meters: { m3: { w1: 12 } }, stops: {}, reading: 1234, rate: 99 };
  w.docs['salary/jacquard/days/' + ist(-200)] = { meters: { m3: { w1: 5 } } };
  w.docs['salary/jacquard/beams/b1'] = { machineId: 'm3', slot: 1, date: ist(-100), meters: 900, beamNo: '7', amount: 5000 };
  w.docs['salary/jacquard'] = { designNames: { d1: { name: 'Rose', rate: 40 } } };
  w.docs['salary/jacquard/machines/m3'] = { name: 'M3', active: true, beams: ['q1'], designs: [{ from: ist(-5), designId: 'd1', rate: 40 }] };
  assert.equal(w.post({ action: 'supReports', card: cardOf('1111') }).error, 'not-allowed');
  const r = w.post({ action: 'supReports', card: cardOf('3333') });
  assert.equal(r.today, ist(0));
  // Back to the running beam's day (100 days), not the 200-day-old sheet.
  assert.equal(r.from, ist(-100));
  assert.deepEqual(Object.keys(r.days), [ist(-1)]);
  assert.deepEqual(r.days[ist(-1)], { meters: { m3: { w1: 12 } }, stops: {} });
  assert.equal(r.beams[0].amount, undefined);
  assert.equal(r.beams[0].meters, 900);
  assert.deepEqual(r.designNames, { d1: { name: 'Rose' } });
  assert.deepEqual(r.machines.find((m) => m.id === 'm3').designs, [{ from: ist(-5), designId: 'd1' }]);
  assert.ok(!JSON.stringify(r).includes('5000'));
});

test('shift checks: each loom Working or Not working (Beam beran, Machine problem), kept by day and worker', () => {
  const { w } = factory();
  assert.equal(w.post({ action: 'shiftCheck', card: cardOf('1111'), shift: 'start', items: {} }).error, 'no-looms');
  assert.ok(w.post({ action: 'shiftCheck', card: cardOf('1111'), shift: 'start', items: { m3: 'ok', m4: 'bad', m5: 'beran', m6: 'problem', '../x': 'ok' } }).saved);
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  const rec = w.docs['salary/jacquard/shiftChecks/' + today + '_w1_start'];
  assert.deepEqual(rec.items, { m3: 'running', m4: 'stopped', m5: 'beran', m6: 'problem' });
  assert.equal(w.docs[BOARD].checks.w1.date, today);
  assert.ok(w.docs[BOARD].checks.w1.start > 0);
});

test('Shift end: why a problem is still open goes into its ticket history, with a voice note the loom workers can play', () => {
  const { w } = factory();
  const day = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  w.docs['salary/jacquard/days/' + day] = { meters: { m3: { w1: 20, w4: 25 } } };
  const r = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom', urgent: false, photo: Buffer.from('jpeg').toString('base64') });
  // The partner on the loom (not the reporter) opens the photo now.
  assert.equal(Buffer.from(w.post({ action: 'media', card: cardOf('4444'), id: r.id, what: 'photo' }).data, 'base64').toString(), 'jpeg');
  assert.ok(w.post({ action: 'shiftCheck', card: cardOf('4444'), shift: 'end', items: { m3: 'stopped', m4: 'ok' }, why: { m3: { kind: 'master', audio: Buffer.from('why').toString('base64') }, m4: { kind: 'same' }, m9: { kind: 'same' } } }).saved);
  const d = w.docs['salary/jacquard/breakdowns/' + r.id];
  const h = d.history[d.history.length - 1];
  assert.equal(h.what, 'shift end');
  assert.equal(h.kind, 'master');
  assert.equal(h.by, 'Electric Suresh');
  assert.equal(h.voice, 0);
  const rec = w.docs['salary/jacquard/shiftChecks/' + day + '_w4_end'];
  assert.deepEqual(rec.why, { m3: 'master', m4: 'same' });
  const tk = w.docs['salary/jacquard/cards/' + sha('cashbook-tickets')].list.find((x) => x.id === r.id);
  assert.equal(tk.history[tk.history.length - 1].kind, 'master');
  assert.equal(tk.history[tk.history.length - 1].voice, 0);
  assert.equal(Buffer.from(w.post({ action: 'media', card: cardOf('1111'), id: r.id, what: 'shiftVoice', n: 0 }).data, 'base64').toString(), 'why');
  // A bad kind is left out.
  w.post({ action: 'shiftCheck', card: cardOf('1111'), shift: 'end', items: { m3: 'stopped' }, why: { m3: { kind: 'x' } } });
  assert.equal(w.docs['salary/jacquard/breakdowns/' + r.id].history.length, d.history.length);
});

test('a machine board written by an old copy of the script is put right, with the last Shift ends kept', () => {
  const { w } = factory();
  assert.ok(w.post({ action: 'shiftCheck', card: cardOf('1111'), shift: 'end', items: { m3: 'ok' } }).saved);
  const good = w.docs[BOARD];
  assert.equal(good.handover.m3.worker, 'Ramesh');
  // The old copy writes the board its way: no version, no Shift ends, no purple looms.
  w.docs[BOARD] = { board: true, at: Date.now(), open: good.open, faults: [], checks: {}, types: good.types };
  assert.ok(w.post({ action: 'boardFix', card: cardOf('4444') }).fixed);
  assert.ok(w.docs[BOARD].ver >= 39);
  assert.equal(w.docs[BOARD].handover.m3.worker, 'Ramesh');
  assert.ok(w.docs[BOARD].checks.w1.end > 0);
  assert.ok(w.post({ action: 'boardFix', card: cardOf('4444') }).same);
});

test('web app Machine repairs: office logins list the parts and mark them Received', () => {
  const { w } = factory();
  const photo = Buffer.from('jpeg').toString('base64');
  const r = w.post({ action: 'partAsk', card: cardOf('1111'), machineId: 'm3', photo });
  assert.equal(w.post({ action: 'officeParts', token: NOBODY }).error, 'not-allowed');
  assert.equal(w.post({ action: 'officeParts', token: SEE }).parts.length, 1);
  assert.equal(w.post({ action: 'officePartMark', token: SEE, id: r.id, state: 'received' }).parts[0].state, 'received');
  assert.equal(w.post({ action: 'officePartMedia', token: SEE, id: r.id, what: 'photo' }).data, photo);
});

test("the supervisors' My Tasks show in the Production app's Today, and Done there closes them", () => {
  const { w } = factory();
  w.docs['mytasks/me/tasks/taskSSSS11112222'] = { title: 'Check weft stock', note: '', owner: 'w:w3', status: 'open', repeat: null, deletedAt: 0, createdAt: 5, media: [] };
  w.docs['mytasks/me/tasks/taskWWWW11112222'] = { title: 'Clean loom 3', note: '', owner: 'w:w1', status: 'open', repeat: null, deletedAt: 0, createdAt: 6, media: [] };
  const r = w.post({ action: 'supTasks', token: SEE });
  assert.deepEqual(r.tasks.map((x) => [x.id, x.worker, x.state]), [['taskSSSS11112222', 'Sup Anil', 'open']]);
  assert.equal(w.post({ action: 'supTasks', token: NOBODY }).error, 'not-allowed');
  assert.equal(w.post({ action: 'supTaskDone', token: SEE, id: 'taskWWWW11112222' }).error, 'not-yours');
  assert.ok(w.post({ action: 'supTaskDone', token: SEE, id: 'taskSSSS11112222' }).done);
  assert.equal(w.docs['mytasks/me/tasks/taskSSSS11112222'].status, 'done');
  assert.equal(w.post({ action: 'supTasks', token: SEE }).tasks[0].state, 'done');
});

test('Shift end report: each Shift end goes into the 12-day log and the worker\'s own list', () => {
  const { w } = factory();
  assert.ok(w.post({ action: 'shiftCheck', card: cardOf('1111'), shift: 'end', items: { m3: 'running' } }).saved);
  const log = w.docs['salary/jacquard/repairs/shiftLog'];
  assert.equal(log.list.length, 1);
  assert.equal(log.list[0].worker, 'Ramesh');
  const mine = w.docs['salary/jacquard/cards/' + sha('cashbook-shifts:' + cardOf('1111'))];
  assert.deepEqual(mine.sends[0].mids, ['m3']);
  const r = w.post({ action: 'supReports', card: cardOf('3333') });
  assert.equal(r.shiftLog.length, 1);
});

test('a breakdown photo or voice opens in the office apps by the safety rules', () => {
  const { w } = factory();
  const r = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom', audio: Buffer.from('v').toString('base64') });
  const path = 'salary/jacquard/breakdowns/' + r.id;
  const id = w.docs[path].audio.id;
  // NOBODY can't read the record, so gets nothing.
  assert.equal(w.post({ action: 'get', token: NOBODY, kind: 'breakdownAudio', path, id }).error, 'not-allowed');
});

test('Beam beran puts the loom on the board in purple until Beam pessing', () => {
  const { w } = factory();
  w.docs['salary/jacquard/beamReports/rep1aaaaaaaa'] = { machineId: 'm3', machineName: 'M3', slots: [1], worker: 'Ramesh', state: 'new', at: Date.now() };
  w.post({ action: 'notify', report: 'rep1aaaaaaaa' });
  assert.equal(w.docs[BOARD].biram.m3.worker, 'Ramesh');
  w.docs['salary/jacquard/beamReports/rep2aaaaaaaa'] = { kind: 'pass', machineId: 'm3', machineName: 'M3', slots: [], worker: 'Ramesh', state: 'new', at: Date.now() };
  w.post({ action: 'notify', report: 'rep2aaaaaaaa' });
  assert.equal(w.docs[BOARD].biram.m3, undefined);
});

test('the hourly check finds Beam beran sent before the script knew', () => {
  const { w } = factory();
  const now = Date.now();
  w.docs['salary/jacquard/beamReports/old1aaaaaaaa'] = { machineId: 'm3', machineName: 'M3', slots: [1], worker: 'Anand', state: 'yes', at: now - 3600000 };
  w.docs['salary/jacquard/beamReports/old2aaaaaaaa'] = { machineId: 'm4', machineName: 'M4', slots: [1], worker: 'Anand', state: 'new', at: now - 7200000 };
  w.docs['salary/jacquard/beamReports/old3aaaaaaaa'] = { kind: 'pass', machineId: 'm4', machineName: 'M4', slots: [], worker: 'Anand', state: 'new', at: now - 3600000 };
  w.docs['salary/jacquard/beamReports/old4aaaaaaaa'] = { machineId: 'm5', machineName: 'M5', slots: [1], worker: 'Anand', state: 'no', at: now - 3600000 };
  w.ctx.ringDue();
  assert.deepEqual(Object.keys(w.docs[BOARD].biram), ['m3']);
});

test('a beam marked beran in the office is purple too, until its Beam pessing', () => {
  const { w } = factory();
  const now = Date.now();
  // m2: beran marked in the Beams tab, no pessing after it. m6: a newer beam joined since. m7: the worker sent Beam pessing.
  w.docs['salary/jacquard/beams/b1'] = { machineId: 'm2', slot: 1, date: '2026-12-01', at: 1, finished: { date: '2026-12-15', by: 'Anand', at: now - 3600000 } };
  w.docs['salary/jacquard/beams/b2'] = { machineId: 'm6', slot: 1, date: '2026-12-01', at: 1, finished: { date: '2026-12-10', by: 'Anand', at: now - 9000000 } };
  w.docs['salary/jacquard/beams/b3'] = { machineId: 'm6', slot: 1, date: '2026-12-11', at: 2 };
  w.docs['salary/jacquard/beams/b4'] = { machineId: 'm7', slot: 2, date: '2026-12-01', at: 1, finished: { date: '2026-12-15', by: 'Anand', at: now - 7200000 } };
  w.docs['salary/jacquard/beamReports/p7aaaaaaaaaa'] = { kind: 'pass', machineId: 'm7', machineName: 'M7', slots: [], worker: 'Mitu', state: 'new', at: now - 3600000 };
  w.ctx.ringDue();
  assert.deepEqual(Object.keys(w.docs[BOARD].biram), ['m2']);
  assert.equal(w.docs[BOARD].biram.m2.worker, 'Anand');
});

test('a Shift end report is the next worker\'s shift start on that loom', () => {
  const { w } = factory();
  assert.ok(w.post({ action: 'shiftCheck', card: cardOf('1111'), shift: 'end', items: { m3: 'ok', m4: 'bad' } }).saved);
  const h = w.docs[BOARD].handover;
  assert.equal(h.m3.worker, 'Ramesh');
  assert.equal(h.m3.state, 'running');
  assert.equal(h.m4.state, 'stopped');
});

test('designs: the office sends one to a loom, its workers copy it and send a photo when loaded', () => {
  const { w, phone } = factory();
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  w.docs['salary/jacquard/machines/m4'] = { name: 'M4', active: true };
  w.docs['salary/jacquard/days/' + today] = { meters: { m3: { w1: 20 }, m4: { w4: 0 } } };
  w.docs['salary/jacquard/cards/' + cardOf('1111')] = { name: 'Ramesh', days: { [today]: { m: [['M3', 20]] } } };
  for (const [pin, tag] of [['1111', 'r1'], ['2222', 'f2'], ['3333', 's3'], ['4444', 'e4']]) phone(pin, tag);

  // The saree file: kept for its version once the office marked it sending (bigger than a photo may be).
  const V = 'salary/jacquard/designFiles/verAAAA1111';
  w.docs['salary/jacquard/designLib/libAAAA1111'] = { no: 'D-102', kind: 'design', latest: { id: 'verAAAA1111', n: 2 } };
  w.docs[V] = { designId: 'libAAAA1111', n: 2, kind: 'ep', name: 'D102.EP', remarks: 'New border', file: { state: 'sending', email: 'sup@example.com', at: Date.now() } };
  const ep = Buffer.from('EPDATA').toString('base64');
  assert.equal(w.post({ action: 'put', token: NOBODY, kind: 'designFile', path: V, data: ep, name: 'D102.EP' }).error, 'not-allowed');
  const put = w.post({ action: 'put', token: SUP, kind: 'designFile', path: V, folders: ['Designs', 'D-102'], data: ep, name: 'D102.EP', mime: 'application/octet-stream' });
  assert.ok(put.ok && put.id, JSON.stringify(put));
  w.docs[V].file = { state: 'kept', id: put.id, size: put.size, email: 'sup@example.com', at: Date.now() };
  assert.equal(Buffer.from(w.post({ action: 'get', token: SEE, kind: 'designFile', path: V, id: put.id }).data, 'base64').toString(), 'EPDATA');

  // The job: only the login that made it (just now) can ring for it.
  const J = 'salary/jacquard/designJobs/jobAAAA1111';
  w.docs[J] = { designId: 'libAAAA1111', designNo: 'D-102', versionId: 'verAAAA1111', n: 2, machineId: 'm3', machineName: 'M3', state: 'sent', email: 'sup@example.com', by: 'Office', at: Date.now() };
  w.sent.length = 0;
  assert.equal(w.post({ action: 'designAssign', token: SEE, ids: ['jobAAAA1111'] }).error, 'not-allowed');
  assert.equal(w.post({ action: 'designAssign', token: NOBODY, ids: ['jobAAAA1111'] }).error, 'not-allowed');
  const a = w.post({ action: 'designAssign', token: SUP, ids: ['jobAAAA1111'] });
  assert.equal(a.rang, 2, JSON.stringify(a));
  assert.deepEqual(tokensTo(w).sort(), ['r1', 's3']); // the loom's worker and the supervisor
  assert.equal(w.sent[0].body.message.data.page, 'designs');
  assert.equal(w.sent[0].body.message.data.title, '🎨 New design for M3');

  // His job card: his loom, the design waiting, with its remarks.
  let d = w.post({ action: 'designs', card: cardOf('1111') });
  assert.deepEqual(d.looms.map((l) => l.name), ['M3']);
  assert.equal(d.looms[0].pending.designNo, 'D-102');
  assert.equal(d.looms[0].pending.version.remarks, 'New border');
  assert.equal(d.looms[0].pending.version.ready, true);
  assert.equal(w.post({ action: 'designs', card: cardOf('2222') }).looms.length, 0);
  assert.equal(w.post({ action: 'designs', card: cardOf('3333') }).looms.length, 2); // the supervisor: every loom

  // The file: for his loom's workers and the supervisors only.
  assert.equal(Buffer.from(w.post({ action: 'designGet', card: cardOf('1111'), versionId: 'verAAAA1111' }).data, 'base64').toString(), 'EPDATA');
  assert.equal(w.post({ action: 'designGet', card: cardOf('2222'), versionId: 'verAAAA1111' }).error, 'not-allowed');
  assert.ok(w.post({ action: 'designGet', card: cardOf('3333'), versionId: 'verAAAA1111' }).data);

  // The pendrive file: a loom with no choice takes EP (960: BMP); the office's choice wins.
  assert.equal(d.looms[0].as, 'ep');

  // Loaded: a photo is needed; the ringing stops; the supervisor is rung to check the photo.
  assert.equal(w.post({ action: 'designLoaded', card: cardOf('2222'), id: 'jobAAAA1111', photo: 'eA==' }).error, 'not-allowed');
  assert.equal(w.post({ action: 'designLoaded', card: cardOf('1111'), id: 'jobAAAA1111' }).error, 'no-photo');
  w.sent.length = 0;
  assert.equal(w.post({ action: 'designLoaded', card: cardOf('1111'), id: 'jobAAAA1111', photo: Buffer.from('jpeg').toString('base64') }).state, 'checking');
  let kinds = w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + x.body.message.data.kind).sort();
  assert.deepEqual(kinds, ['s3:ring', 's3:stop']);
  assert.equal(w.docs[J].state, 'checking');
  assert.equal(w.docs[J].loadedBy, 'Ramesh');
  assert.ok(w.docs[J].photo.id);
  assert.equal(Buffer.from(w.post({ action: 'get', token: SEE, kind: 'designJob', path: J, id: w.docs[J].photo.id }).data, 'base64').toString(), 'jpeg');
  // The design box stays on his card until the supervisor approves.
  d = w.post({ action: 'designs', card: cardOf('1111') });
  assert.equal(d.looms[0].pending.state, 'checking');
  assert.equal(d.looms[0].current, null);
  assert.equal(w.post({ action: 'designLoaded', card: cardOf('1111'), id: 'jobAAAA1111', photo: 'eA==' }).already, true);

  // Only a supervisor sees the photo and answers.
  assert.equal(w.post({ action: 'designJobPhoto', card: cardOf('1111'), id: 'jobAAAA1111' }).error, 'not-allowed');
  assert.equal(Buffer.from(w.post({ action: 'designJobPhoto', card: cardOf('3333'), id: 'jobAAAA1111' }).data, 'base64').toString(), 'jpeg');
  assert.equal(w.post({ action: 'designCheck', card: cardOf('1111'), id: 'jobAAAA1111', ok: true }).error, 'not-allowed');
  // Load it again: the worker is rung again, the box stays, with who asked.
  w.sent.length = 0;
  assert.equal(w.post({ action: 'designCheck', card: cardOf('3333'), id: 'jobAAAA1111', ok: false }).state, 'sent');
  kinds = w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + x.body.message.data.kind).sort();
  assert.deepEqual(kinds, ['r1:ring']);
  d = w.post({ action: 'designs', card: cardOf('1111') });
  assert.equal(d.looms[0].pending.state, 'sent');
  assert.ok(d.looms[0].pending.redoBy);
  // Loaded again and approved: the box goes, the worker hears.
  assert.equal(w.post({ action: 'designLoaded', card: cardOf('1111'), id: 'jobAAAA1111', photo: Buffer.from('jpeg').toString('base64') }).state, 'checking');
  w.sent.length = 0;
  assert.equal(w.post({ action: 'designCheck', card: cardOf('3333'), id: 'jobAAAA1111', ok: true }).state, 'loaded');
  kinds = w.sent.map((x) => x.body.message.token.slice(0, 2) + ':' + x.body.message.data.kind).sort();
  assert.deepEqual(kinds, ['r1:note']);
  assert.equal(w.docs[J].state, 'loaded');
  assert.ok(w.docs[J].approvedBy);
  d = w.post({ action: 'designs', card: cardOf('1111') });
  assert.equal(d.looms[0].current.designNo, 'D-102');
  assert.equal(d.looms[0].current.loadedBy, 'Ramesh');
  assert.equal(d.looms[0].pending, null);
  assert.equal(w.post({ action: 'designLoaded', card: cardOf('1111'), id: 'jobAAAA1111', photo: 'eA==' }).already, true);
  w.docs['salary/jacquard/machines/m3'].pendriveAs = 'bmp';
  assert.equal(w.post({ action: 'designs', card: cardOf('1111') }).looms[0].as, 'bmp');

  // A test file kept on M3: always there for its workers, any time.
  w.docs['salary/jacquard/designLib/tstAAAA1111'] = { no: 'T-1', kind: 'test', machines: ['m3'], latest: { id: 'verBBBB2222', n: 1 } };
  const T = 'salary/jacquard/designFiles/verBBBB2222';
  w.docs[T] = { designId: 'tstAAAA1111', n: 1, kind: 'bmp', name: 'T1.BMP', file: { state: 'sending', email: 'sup@example.com', at: Date.now() } };
  const tp = w.post({ action: 'put', token: SUP, kind: 'designFile', path: T, data: Buffer.from('BM').toString('base64'), name: 'T1.BMP' });
  w.docs[T].file = { state: 'kept', id: tp.id };
  d = w.post({ action: 'designs', card: cardOf('1111') });
  assert.deepEqual(d.tests.map((t) => t.no), ['T-1']);
  assert.equal(d.tests[0].version.kind, 'bmp');
  assert.equal(Buffer.from(w.post({ action: 'designGet', card: cardOf('1111'), versionId: 'verBBBB2222' }).data, 'base64').toString(), 'BM');
  assert.equal(w.post({ action: 'designGet', card: cardOf('4444'), versionId: 'verBBBB2222' }).error, 'not-allowed');
});

const TICKETS = 'salary/jacquard/cards/' + sha('cashbook-tickets');

test('tickets: each problem is numbered and keeps its history, approved or not', () => {
  const { w } = factory();
  // A breakdown from before tickets, with no number yet.
  w.docs['salary/jacquard/breakdowns/oldoldoldold1'] = { machineId: 'm3', machineName: 'M3', type: 'loom', typeName: 'Loom fitter', state: 'closed', at: Date.now() - 86400000, closedAt: Date.now() - 80000000, reporterId: 'w1', reporter: 'Ramesh', history: [{ at: 1, what: 'reported', by: 'Ramesh' }] };
  const r = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom', urgent: true, note: 'Shaft' });
  assert.equal(w.docs['salary/jacquard/breakdowns/oldoldoldold1'].no, 1);
  assert.equal(w.docs['salary/jacquard/breakdowns/' + r.id].no, 2);
  assert.equal(w.docs[BOARD].open[0].no, 2);
  const r2 = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'elec' });
  assert.equal(w.docs['salary/jacquard/breakdowns/' + r2.id].no, 3);
  assert.equal(w.docs[TICKETS].list.find((t) => t.id === r.id).history[0].what, 'reported');

  // Repaired; the supervisor (not the reporter) approves it: the ticket says who.
  w.post({ action: 'bdRepaired', card: cardOf('2222'), id: r.id });
  assert.equal(w.post({ action: 'bdConfirm', card: cardOf('3333'), id: r.id, ok: true }).state, 'closed');
  const t = w.docs[TICKETS].list.find((x) => x.id === r.id);
  assert.equal(t.state, 'closed');
  assert.deepEqual(t.history.map((h) => h.what + ':' + h.by), ['reported:Ramesh', 'repaired:Fitter Ravi', 'confirmed:Sup Anil']);
  assert.ok(t.closedAt > 0);
  assert.equal(w.docs[BOARD].open.length, 1);
  // The timer numbers the old one into the list too.
  w.ctx.ringDue();
  assert.deepEqual(w.docs[TICKETS].list.map((x) => x.no).sort(), [1, 2, 3]);
});

test('tickets: a Repaired that a save lost comes back on the board; busy phones wait their turn', () => {
  const { w } = factory();
  const r = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom', urgent: true });
  w.post({ action: 'bdRepaired', card: cardOf('2222'), id: r.id });
  // An older copy of the board saved over it (as two phones at once did before).
  w.docs[BOARD].open[0].state = 'open';
  w.ctx.ringDue();
  assert.equal(w.docs[BOARD].open[0].state, 'repaired');
  assert.equal(w.post({ action: 'bdConfirm', card: cardOf('1111'), id: r.id, ok: true }).state, 'closed');
  // While another change is saving, the next one waits; if it waits too long it says busy.
  w.state.locked = true;
  assert.equal(w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom' }).error, 'busy');
  assert.ok(w.post({ action: 'me', card: cardOf('1111') }).ok);
});

test('the Office screen (master PIN) opens a breakdown photo and voice; a wrong address gets nothing', () => {
  const { w } = factory();
  const office = sha('office-demo');
  w.docs['salary/jacquard/cards/' + office] = { office: true };
  w.docs['salary/jacquard/cards/' + sha('not-office')] = { days: {} };
  const r = w.post({ action: 'bdReport', card: cardOf('1111'), machineId: 'm3', type: 'loom', audio: Buffer.from('voice').toString('base64') });
  assert.equal(Buffer.from(w.post({ action: 'media', office, id: r.id, what: 'audio' }).data, 'base64').toString(), 'voice');
  assert.equal(w.post({ action: 'media', office: sha('not-office'), id: r.id, what: 'audio' }).error, 'not-allowed');
  assert.equal(w.post({ action: 'media', office: 'x', id: r.id, what: 'audio' }).error, 'not-allowed');
});

test('my tasks: the master turns on a phone; due alerts go once, to those phones only', () => {
  const w = world();
  const SUPT = tokenFor('sup@example.com');
  assert.equal(w.post({ action: 'taskPhoneOn', token: SUPT, fcm: 'x'.repeat(40) }).error, 'not-family');
  assert.equal(w.post({ action: 'taskPhoneOn', token: MASTER, fcm: 'short' }).error, 'bad-token');
  assert.equal(w.post({ action: 'taskAlertTest', token: MASTER }).sent, 0);
  assert.equal(w.post({ action: 'taskPhoneOn', token: MASTER, fcm: 'mt' + 'a'.repeat(40) }).registered, true);
  assert.ok(w.triggers.some((t) => t.fn === 'ringDue' && t.minutes === 15));
  // A Production phone ('p:') gets none of these.
  w.props['p:other'] = JSON.stringify({ fcm: 'pp' + 'b'.repeat(40), email: 'sup@example.com' });
  w.sent.length = 0;
  assert.equal(w.post({ action: 'taskAlertTest', token: MASTER }).sent, 1);
  assert.deepEqual(w.sent.map((x) => x.body.message.token.slice(0, 2)), ['mt']);
  const now = Date.now();
  w.docs['mytasks/me/plan/alerts'] = {
    app: 'https://cashbook-8ca4d.web.app/',
    list: [
      { id: 'top-1', at: now - 60000, title: 'Your top 3 today', body: 'A · B' },
      { id: 'old', at: now - 3 * 3600 * 1000, title: 'Too old', body: '' },
      { id: 'later', at: now + 3600 * 1000, title: 'Later', body: '' },
    ],
  };
  w.sent.length = 0;
  try {
    w.ctx.ringDue();
  } catch (e) {}
  assert.deepEqual(w.sent.map((x) => x.body.message.data.title), ['Your top 3 today']);
  assert.equal(w.sent[0].body.message.data.link, 'https://cashbook-8ca4d.web.app/');
  assert.equal(w.props.taskError, undefined);
  // The next run doesn't send it again.
  w.sent.length = 0;
  try {
    w.ctx.ringDue();
  } catch (e) {}
  assert.equal(w.sent.length, 0);
  // A link to anywhere else is left out.
  w.docs['mytasks/me/plan/alerts'] = { app: 'https://evil.example/', list: [{ id: 'x2', at: now - 1000, title: 'T', body: '' }] };
  try {
    w.ctx.ringDue();
  } catch (e) {}
  assert.equal(w.sent[0].body.message.data.link, undefined);
  // Off: no more alerts to that phone.
  assert.equal(w.post({ action: 'taskPhoneOff', token: MASTER, fcm: 'mt' + 'a'.repeat(40) }).removed, true);
  assert.equal(w.post({ action: 'taskAlertTest', token: MASTER }).sent, 0);
});

test('my tasks inbox: a file from this Gmail adds one task, once; nothing is changed or deleted', () => {
  const w = world();
  const tashi = w.root.createFolder('Tashi files');
  const inbox = tashi.createFolder('My Tasks inbox');
  const put = (name, text) => inbox.createFile(w.ctx.Utilities.newBlob(text, 'application/json', name));
  const a = put('a.json', JSON.stringify({ title: '  Pay  electricity bill ', due: '2026-12-20', area: 'factory', owner: 'me', amount: 4500, note: 'DGVCL' }));
  const b = put('b.json', JSON.stringify({ title: 'Call Dad', area: 'nowhere', owner: 'boss', due: 'tomorrow' }));
  const bad = put('bad.json', 'not json');
  const empty = put('empty.json', JSON.stringify({ note: 'no title' }));
  const theirs = put('theirs.json', JSON.stringify({ title: 'From someone else' }));
  theirs.owner = 'stranger@gmail.com';
  // A task already there with the same id is never changed.
  w.ctx.ringDue();
  const tasks = Object.entries(w.docs).filter(([k]) => k.startsWith('mytasks/me/tasks/'));
  assert.equal(tasks.length, 2);
  const byTitle = Object.fromEntries(tasks.map(([k, v]) => [v.title, { k, ...v }]));
  const t1 = byTitle['Pay electricity bill'];
  assert.equal(t1.due, '2026-12-20');
  assert.equal(t1.bill, true);
  assert.equal(t1.amount, 4500);
  assert.equal(t1.from, 'claude');
  assert.equal(t1.status, 'open');
  assert.equal(t1.deletedAt, 0);
  assert.match(t1.createdYmd, /^\d{4}-\d{2}-\d{2}$/);
  const t2 = byTitle['Call Dad'];
  assert.equal(t2.area, 'factory');
  assert.equal(t2.owner, 'me');
  assert.equal(t2.due, '');
  assert.equal(t2.bill, false);
  assert.equal(w.props.inboxError, undefined);
  // Files moved, none deleted; someone else's file left alone and unread.
  assert.equal(a.folder.name, 'Added');
  assert.equal(b.folder.name, 'Added');
  assert.equal(bad.folder.name, 'Not added');
  assert.equal(empty.folder.name, 'Not added');
  assert.equal(theirs.folder, inbox);
  assert.ok([a, b, bad, empty, theirs].every((f) => !f.trashed));
  // He edits the task in the app; the same file put back adds nothing and changes nothing.
  w.docs[t1.k].title = 'Edited by Gaurav';
  a.folder = inbox;
  w.ctx.ringDue();
  assert.equal(w.docs[t1.k].title, 'Edited by Gaurav');
  assert.equal(Object.keys(w.docs).filter((k) => k.startsWith('mytasks/me/tasks/')).length, 2);
});

// ---- Financial assistant ----

function finWorld() {
  const w = world();
  const tashi = w.root.createFolder('Tashi files');
  const inbox = tashi.createFolder('Financial assistant inbox');
  const put = (name, body) => inbox.createFile(w.ctx.Utilities.newBlob(typeof body === 'string' ? body : JSON.stringify(body), 'application/json', name));
  const copy = () => {
    const f = Object.values(w.filesById).find((x) => x.blob.name === 'Financial assistant copy.json' && !x.trashed);
    return f ? JSON.parse(f.blob.getDataAsString()) : null;
  };
  return { w, inbox, put, copy };
}

test('financial assistant: a file is saved whole, keeps what was ticked, and Claude gets a fresh copy', () => {
  const { w, inbox, put, copy } = finWorld();
  w.docs['finance/me/due/d1'] = { title: 'GSTR-1', date: '2027-01-11', st: { t: 'done', g: 'open' } };
  w.docs['finance/me/work/w1'] = { title: 'Old', group: 'doing' };
  const f = put('1.json', {
    ops: [
      { op: 'merge', path: 'due/d1', data: { note: 'New note', st: { g: 'na' } } },
      { op: 'merge', path: 'days/2027-01-02', data: { date: '2027-01-02', entries: { e1: { text: 'One', kind: 'done' } } } },
      { op: 'merge', path: 'days/2027-01-02', data: { entries: { e2: { text: 'Two', amount: 1.5, list: ['a', 2] } } } },
      { op: 'add', path: 'asks/a1', data: { title: 'Ask', done: false } },
      { op: 'delete', path: 'work/w1' },
      { op: 'delete', path: 'work/never' },
    ],
  });
  w.ctx.ringDue();
  assert.equal(w.props.finError, undefined);
  assert.deepEqual(w.docs['finance/me/due/d1'], { title: 'GSTR-1', date: '2027-01-11', note: 'New note', st: { t: 'done', g: 'na' } });
  assert.deepEqual(w.docs['finance/me/days/2027-01-02'].entries, { e1: { text: 'One', kind: 'done' }, e2: { text: 'Two', amount: 1.5, list: ['a', 2] } });
  assert.ok(!('finance/me/work/w1' in w.docs));
  assert.equal(f.folder.name, 'Added');
  assert.ok(w.docs['finance/me'].changedAt > 0);
  assert.deepEqual(Object.keys(copy().docs).sort(), ['asks/a1', 'days/2027-01-02', 'due/d1']);
  assert.equal(copy().docs['due/d1'].st.t, 'done');
  // Nothing new: the copy is left alone. He ticks in the app: the same file gets the change.
  const before = Object.values(w.filesById).find((x) => x.blob.name === 'Financial assistant copy.json');
  const same = before.blob;
  w.ctx.ringDue();
  assert.equal(before.blob, same);
  w.docs['finance/me/asks/a1'].done = true;
  w.docs['finance/me'].changedAt += 5;
  w.ctx.ringDue();
  assert.equal(copy().docs['asks/a1'].done, true);
  assert.equal(Object.values(w.filesById).filter((x) => x.blob.name === 'Financial assistant copy.json').length, 1);
  // add never changes what is there; a field can be taken out; set replaces.
  put('2.json', { ops: [{ op: 'add', path: 'asks/a1', data: { title: 'Again', done: false } }, { op: 'merge', path: 'due/d1', data: { note: { __delete__: true } } }, { op: 'set', path: 'goals/g1', data: { title: 'G' } }] });
  w.ctx.ringDue();
  assert.equal(w.docs['finance/me/asks/a1'].title, 'Ask');
  assert.ok(!('note' in w.docs['finance/me/due/d1']));
  assert.deepEqual(w.docs['finance/me/goals/g1'], { title: 'G' });
  assert.equal([...Object.values(w.filesById)].filter((x) => x.folder === inbox).length, 0);
});

test('financial assistant: files that reach elsewhere, are broken or are a stranger\'s are never saved', () => {
  const { w, inbox, put, copy } = finWorld();
  w.docs['finance/me'] = { changedAt: 7 };
  const keep = JSON.stringify(w.docs);
  const bad = [
    put('a.json', 'not json'),
    put('b.json', { ops: [] }),
    put('c.json', { ops: [{ op: 'set', path: 'asks/ok1', data: { title: 'x' } }, { op: 'set', path: '../mytasks/me', data: {} }] }),
    put('d.json', { ops: [{ op: 'set', path: 'plan/alerts', data: {} }] }),
    put('e.json', { ops: [{ op: 'set', path: 'asks/a/b/c', data: {} }] }),
    put('f.json', { ops: [{ op: 'pay', path: 'asks/a1', data: {} }] }),
    put('g.json', { ops: [{ op: 'merge', path: 'asks/a1' }] }),
    put('h.json', { ops: [{ op: 'set', path: 'constructor/a1', data: {} }] }),
  ];
  const theirs = put('i.json', { ops: [{ op: 'set', path: 'asks/a1', data: { title: 'stranger' } }] });
  theirs.owner = 'stranger@gmail.com';
  w.ctx.ringDue();
  assert.equal(JSON.stringify(w.docs['finance/me']), '{"changedAt":7}');
  assert.equal(Object.keys(w.docs).filter((k) => k.startsWith('finance/')).length, Object.keys(JSON.parse(keep)).length);
  assert.ok(bad.every((f) => f.folder.name === 'Not added' && !f.trashed));
  assert.equal(theirs.folder, inbox);
  assert.equal(copy().notAdded.length, 5);
  assert.match(copy().notAdded[4].why, /bad path/);
});

test('financial assistant: a tick made at the same moment is not lost; the file is tried again', () => {
  const { w, inbox, put } = finWorld();
  w.docs['finance/me/asks/a1'] = { title: 'Ask', done: false };
  const f = put('1.json', { ops: [{ op: 'merge', path: 'asks/a1', data: { note: 'n' } }, { op: 'set', path: 'asks/a2', data: { title: 'B' } }] });
  w.state.beforeCommit = () => {
    w.docs['finance/me/asks/a1'].done = true;
    w.state.beforeCommit = null;
  };
  w.ctx.ringDue();
  assert.match(w.props.finError, /firebase-400/);
  assert.equal(f.folder, inbox);
  assert.ok(!('finance/me/asks/a2' in w.docs)); // all or nothing
  w.ctx.ringDue();
  assert.equal(w.props.finError, undefined);
  assert.deepEqual(w.docs['finance/me/asks/a1'], { title: 'Ask', done: true, note: 'n' });
  assert.equal(f.folder.name, 'Added');
  // One that Firebase keeps refusing is put aside in the end, so later files are not held up.
  const g = put('2.json', { ops: [{ op: 'merge', path: 'asks/a1', data: { x: 1 } }] });
  let n = 0;
  w.state.beforeCommit = () => (w.docs['finance/me/asks/a1'].n = ++n);
  for (let i = 0; i < 8; i++) w.ctx.ringDue();
  assert.equal(g.folder.name, 'Not added');
  w.state.beforeCommit = null;
  const h = put('3.json', { ops: [{ op: 'merge', path: 'asks/a1', data: { x: 2 } }] });
  w.ctx.ringDue();
  assert.equal(h.folder.name, 'Added');
  assert.equal(w.docs['finance/me/asks/a1'].x, 2);
  assert.deepEqual(Object.keys(w.props).filter((k) => k.startsWith('fin:try:')), []);
});

test('financial assistant alerts: once a day from 10 AM, open dates only, master only', () => {
  const { w } = finWorld();
  const fin = () => w.sent.filter((x) => /^fin-/.test(x.body.message.data.tag));
  w.docs['finance/me/due/a'] = { title: 'Professional tax', date: '2027-01-15', st: { t: 'open', g: 'done' } };
  w.docs['finance/me/due/b'] = { title: 'Welfare fund', date: '2027-01-15', st: { t: 'open', g: 'open' } };
  w.docs['finance/me/due/c'] = { title: 'Ticked', date: '2027-01-15', st: { t: 'done', g: 'na' } };
  w.docs['finance/me/due/d'] = { title: 'GSTR-1', date: '2027-01-15', bell: false, st: { t: 'open', g: 'open' } };
  w.docs['finance/me/due/e'] = { title: 'Later', date: '2027-01-20', st: { t: 'open' } };
  w.docs['finance/me/mistakes/m'] = { title: 'Bill 1', kind: 'fix', by: '2027-01-14', done: false };
  w.docs['finance/me/mistakes/n'] = { title: 'Bill 2', kind: 'check', by: '2027-01-14', done: false };
  assert.equal(w.post({ action: 'finPhoneOn', token: SUP, fcm: 'x'.repeat(40) }).error, 'not-master');
  assert.equal(w.post({ action: 'finAlertTest', token: SUP }).error, 'not-master');
  assert.equal(w.post({ action: 'finAlertTest', token: MASTER }).sent, 0);
  atIndia(w, '2027-01-14', '10:05');
  w.ctx.ringDue();
  assert.equal(fin().length, 0); // no phone turned on yet
  const P = 'phone' + 'x'.repeat(40);
  assert.equal(w.post({ action: 'finPhoneOn', token: MASTER, fcm: P }).registered, true);
  atIndia(w, '2027-01-14', '09:50');
  w.ctx.ringDue();
  assert.equal(fin().length, 0);
  atIndia(w, '2027-01-14', '10:05');
  w.ctx.ringDue();
  w.ctx.ringDue();
  assert.deepEqual(fin().map((x) => [x.body.message.token, x.body.message.data.title, x.body.message.data.body]), [
    [P, 'Today: Fix in Vyapar: Bill 1', 'Open the app to see it and tick it.'],
    [P, 'Tomorrow: 2 things due', 'Professional tax, Welfare fund'],
  ]);
  atIndia(w, '2027-01-16', '11:00');
  w.ctx.ringDue();
  assert.equal(fin().length, 2);
  // My Tasks phones are another list, and the test goes only to this app's phones.
  w.post({ action: 'taskPhoneOn', token: MASTER, fcm: 'mt' + 'a'.repeat(40) });
  assert.equal(w.post({ action: 'finAlertTest', token: MASTER }).sent, 1);
  assert.equal(w.post({ action: 'finPhoneOff', token: MASTER, fcm: P }).removed, true);
  assert.equal(w.post({ action: 'finAlertTest', token: MASTER }).sent, 0);
});

const TASKS_OF = (pin) => 'salary/jacquard/cards/' + sha('cashbook-tasks:' + cardOf(pin));

test('my tasks to staff: translated, sounded once, done from the job card closes it in My Tasks', () => {
  const { w, phone } = factory();
  assert.equal(phone('1111', 'r1').registered, true);
  w.post({ action: 'phoneOn', card: cardOf('2222'), fcm: 'f2'.padEnd(30, 'x'), lang: 'or' });
  w.post({ action: 'taskPhoneOn', token: MASTER, fcm: 'mt' + 'a'.repeat(40) });
  // Only the master gets the staff list.
  assert.equal(w.post({ action: 'staffList', token: SUP }).error, 'not-master');
  const list = w.post({ action: 'staffList', token: MASTER }).staff;
  assert.deepEqual(list.map((x) => [x.id, x.phone]), [['w4', false], ['w2', true], ['w1', true], ['w3', false]]);
  // A task for Ramesh (w1), with a voice note; one for Ravi (w2), whose phone is in Odia.
  w.docs['mytasks/me/media/voice1234567'] = { kind: 'voice', data: 'data:audio/mp4;base64,' + Buffer.from('hello').toString('base64'), at: 1 };
  w.docs['mytasks/me/tasks/taskAAAA11112222'] = { title: 'Clean loom 3', note: 'Before lunch', owner: 'w:w1', status: 'open', repeat: null, deletedAt: 0, due: '2026-12-19', createdAt: 5, media: [{ id: 'voice1234567', kind: 'voice' }], timer: { start: 0, mins: 0 } };
  w.docs['mytasks/me/tasks/taskBBBB11112222'] = { title: 'Fix motor', note: '', owner: 'w:w2', status: 'open', repeat: null, deletedAt: 0, createdAt: 6, media: [] };
  w.docs['mytasks/me/tasks/taskCCCC11112222'] = { title: 'My own', owner: 'me', status: 'open', createdAt: 7 };
  w.sent.length = 0;
  assert.equal(w.post({ action: 'staffSync', token: MASTER }).sent, 2);
  const byToken = Object.fromEntries(w.sent.map((x) => [x.body.message.token.slice(0, 2), x.body.message.data]));
  assert.equal(byToken.r1.title, '📋 New task'); // Ramesh's phone has no language yet: English
  assert.equal(byToken.r1.kind, 'note');
  assert.equal(byToken.f2.title, '📋 ନୂଆ କାମ');
  assert.equal(byToken.f2.body, '[or] Fix motor');
  const t1 = w.docs['mytasks/me/tasks/taskAAAA11112222'];
  assert.equal(t1.staff.hi, '[hi] Clean loom 3\nBefore lunch');
  assert.equal(t1.title, 'Clean loom 3'); // the rest of the task is untouched
  const mine = w.docs[TASKS_OF('1111')];
  assert.deepEqual(mine.tasks.map((x) => [x.id, x.state, x.voice, x.hi]), [['taskAAAA11112222', 'open', true, '[hi] Clean loom 3\nBefore lunch']]);
  assert.equal(w.docs[TASKS_OF('2222')].tasks.length, 1);
  // Sent once: the next run sounds nothing.
  w.sent.length = 0;
  w.ctx.ringDue();
  assert.equal(w.sent.length, 0);
  assert.equal(w.props.staffError, undefined);
  // Chase: his phone sounds again.
  assert.equal(w.post({ action: 'staffChase', token: SUP, id: 'taskAAAA11112222' }).error, 'not-master');
  assert.equal(w.post({ action: 'staffChase', token: MASTER, id: 'taskAAAA11112222' }).sent, 1);
  assert.equal(w.sent[0].body.message.data.title, '⏰ Reminder');
  // The voice note: only to that worker.
  assert.equal(w.post({ action: 'staffTaskVoice', card: cardOf('2222'), id: 'taskAAAA11112222' }).error, 'not-yours');
  const v = w.post({ action: 'staffTaskVoice', card: cardOf('1111'), id: 'taskAAAA11112222' });
  assert.equal(v.mime, 'audio/mp4');
  assert.equal(Buffer.from(v.data, 'base64').toString(), 'hello');
  // Done, with a photo: closed in My Tasks, the photo kept with it, the master's phone told.
  assert.equal(w.post({ action: 'staffTaskDone', card: cardOf('2222'), id: 'taskAAAA11112222' }).error, 'not-yours');
  assert.equal(w.post({ action: 'staffTaskDone', card: cardOf('1111'), id: 'taskAAAA11112222', photo: '<script>' }).error, 'bad-photo');
  w.sent.length = 0;
  assert.equal(w.post({ action: 'staffTaskDone', card: cardOf('1111'), id: 'taskAAAA11112222', photo: Buffer.from('jpeg').toString('base64') }).done, true);
  const after = w.docs['mytasks/me/tasks/taskAAAA11112222'];
  assert.equal(after.status, 'done');
  assert.equal(after.staff.doneBy, 'w1');
  assert.equal(after.media.length, 2);
  assert.match(w.docs['mytasks/me/media/' + after.media[1].id].data, /^data:image\/jpeg;base64,/);
  assert.deepEqual(w.sent.map((x) => x.body.message.data.title), ['✅ Ramesh did it 📷']);
  assert.equal(w.docs[TASKS_OF('1111')].tasks[0].state, 'done');
  // Given back to the master: it leaves Ravi's list.
  w.docs['mytasks/me/tasks/taskBBBB11112222'].owner = 'me';
  w.ctx.ringDue();
  assert.equal(w.docs[TASKS_OF('2222')].tasks.length, 0);
  // Translate down: the English still goes.
  w.state.translateOff = true;
  w.docs['mytasks/me/tasks/taskDDDD11112222'] = { title: 'Sweep', owner: 'w:w2', status: 'open', createdAt: 9 };
  w.ctx.ringDue();
  assert.equal(w.docs['mytasks/me/tasks/taskDDDD11112222'].staff.hi, 'Sweep');
});

test('my tasks photos, videos and voice notes: kept and opened only for whom they belong to', () => {
  const { w } = factory();
  const famToken = (uid) => 'h.' + b64url(JSON.stringify({ email: uid + '@example.com', user_id: uid })) + '.sig';
  const DAD = famToken('dadUid123456');
  const WIFE = famToken('wifeUid12345');
  const STRANGER = famToken('strangerUid1');
  w.docs['mytasks/_people'] = { master: { uid: 'masterUid123', name: 'Gaurav' }, people: [{ uid: 'dadUid123456', name: 'Dad' }, { uid: 'wifeUid12345', name: 'Wife' }], uids: ['masterUid123', 'dadUid123456', 'wifeUid12345'] };
  const clip = Buffer.from('mp4 video bytes').toString('base64');
  // Only My Tasks logins send a video, only a video, and not too big.
  assert.equal(w.post({ action: 'taskVideoPut', token: STRANGER, mime: 'video/mp4', data: clip }).error, 'not-family');
  assert.equal(w.post({ action: 'taskVideoPut', token: MASTER, mime: 'text/html', data: clip }).error, 'bad-type');
  assert.equal(w.post({ action: 'taskVideoPut', token: MASTER, mime: 'video/mp4', data: '' }).error, 'bad-size');
  const up = w.post({ action: 'taskVideoPut', token: MASTER, mime: 'video/mp4;codecs=avc1', data: clip });
  assert.ok(up.id);
  assert.equal(w.filesById[up.id].desc, 'tashi:mytasks/me');
  assert.equal(w.filesById[up.id].folder.name, 'Videos');
  // Opened through its media record: the master's own; Dad can't read the master's record.
  w.docs['mytasks/me/media/videoAAAA1111'] = { kind: 'video', drive: up.id, mime: 'video/mp4', at: 1 };
  const got = w.post({ action: 'taskVideoGet', token: MASTER, mid: 'videoAAAA1111', id: up.id });
  assert.equal(Buffer.from(got.data, 'base64').toString(), 'mp4 video bytes');
  assert.equal(w.post({ action: 'taskVideoGet', token: MASTER, mid: 'videoAAAA1111', id: 'file999' }).error, 'not-found');
  assert.equal(w.post({ action: 'taskVideoGet', token: DAD, mid: 'videoAAAA1111', id: up.id }).error, 'not-found');
  // On a task given to Dad: the shared copy of the record opens it for him.
  w.docs['mytasks/_shared/media/videoAAAA1111'] = { kind: 'video', drive: up.id, mime: 'video/mp4', at: 1 };
  assert.equal(Buffer.from(w.post({ action: 'taskVideoGet', token: DAD, mid: 'videoAAAA1111', id: up.id, shared: true }).data, 'base64').toString(), 'mp4 video bytes');
  assert.equal(w.post({ action: 'taskVideoGet', token: STRANGER, mid: 'videoAAAA1111', id: up.id, shared: true }).error, 'not-family');
  // The bin: not while a record keeps it, and only the one who sent it.
  assert.equal(w.post({ action: 'taskVideoBin', token: MASTER, mid: 'videoAAAA1111', id: up.id }).error, 'in-use');
  delete w.docs['mytasks/me/media/videoAAAA1111'];
  delete w.docs['mytasks/_shared/media/videoAAAA1111'];
  assert.equal(w.post({ action: 'taskVideoBin', token: WIFE, mid: 'videoAAAA1111', id: up.id }).error, 'not-ours');
  assert.equal(w.post({ action: 'taskVideoBin', token: MASTER, mid: 'videoAAAA1111', id: up.id }).binned, true);
  assert.equal(w.filesById[up.id].trashed, true);

  // A task for the supervisor (w3) with a photo, a video and a voice note.
  const v2 = w.post({ action: 'taskVideoPut', token: MASTER, mime: 'video/mp4', data: clip }).id;
  w.docs['mytasks/me/media/photoAAAA1111'] = { kind: 'photo', data: 'data:image/jpeg;base64,' + Buffer.from('jpeg').toString('base64'), at: 1 };
  w.docs['mytasks/me/media/videoBBBB1111'] = { kind: 'video', drive: v2, mime: 'video/mp4', at: 1 };
  w.docs['mytasks/me/media/voiceAAAA1111'] = { kind: 'voice', data: 'data:audio/mp4;base64,' + Buffer.from('hello').toString('base64'), at: 1 };
  const media = [{ id: 'photoAAAA1111', kind: 'photo' }, { id: 'videoBBBB1111', kind: 'video', drive: v2 }, { id: 'voiceAAAA1111', kind: 'voice' }];
  w.docs['mytasks/me/tasks/taskSSSS11112222'] = { title: 'Check weft stock', note: '', owner: 'w:w3', status: 'open', repeat: null, deletedAt: 0, createdAt: 5, media };
  w.docs['mytasks/me/tasks/taskWWWW11112222'] = { title: 'Clean loom 3', note: '', owner: 'w:w1', status: 'open', repeat: null, deletedAt: 0, createdAt: 6, media };
  // The Production app's Today lists the kinds, and opens each for a login that sees the day sheets.
  assert.deepEqual(w.post({ action: 'supTasks', token: SEE }).tasks[0].media, ['photo', 'video', 'voice']);
  const sp = w.post({ action: 'supTaskMedia', token: SEE, id: 'taskSSSS11112222', n: 0 });
  assert.deepEqual([sp.kind, sp.mime, Buffer.from(sp.data, 'base64').toString()], ['photo', 'image/jpeg', 'jpeg']);
  assert.equal(Buffer.from(w.post({ action: 'supTaskMedia', token: SEE, id: 'taskSSSS11112222', n: 1 }).data, 'base64').toString(), 'mp4 video bytes');
  assert.equal(w.post({ action: 'supTaskMedia', token: SEE, id: 'taskSSSS11112222', n: 2 }).kind, 'voice');
  assert.equal(w.post({ action: 'supTaskMedia', token: SEE, id: 'taskSSSS11112222', n: 3 }).error, 'not-found');
  assert.equal(w.post({ action: 'supTaskMedia', token: NOBODY, id: 'taskSSSS11112222', n: 0 }).error, 'not-allowed');
  assert.equal(w.post({ action: 'supTaskMedia', token: SEE, id: 'taskWWWW11112222', n: 0 }).error, 'not-yours');
  // The job card: the worker's own tasks only, the kinds in his list.
  w.ctx.ringDue();
  assert.deepEqual(w.docs[TASKS_OF('1111')].tasks[0].media, ['photo', 'video', 'voice']);
  assert.equal(w.post({ action: 'staffTaskMedia', card: cardOf('1111'), id: 'taskWWWW11112222', n: 1 }).kind, 'video');
  assert.equal(w.post({ action: 'staffTaskMedia', card: cardOf('1111'), id: 'taskSSSS11112222', n: 0 }).error, 'not-yours');
  // A video kept for someone else's list is never sent from the master's task.
  const dadClip = w.post({ action: 'taskVideoPut', token: DAD, mime: 'video/mp4', data: clip }).id;
  w.docs['mytasks/me/media/videoBBBB1111'].drive = dadClip;
  assert.equal(w.post({ action: 'staffTaskMedia', card: cardOf('1111'), id: 'taskWWWW11112222', n: 1 }).error, 'not-found');
});

test('my tasks family: each login has its own alerts; a shared task tells the other person', () => {
  const w = world();
  const famToken = (uid) => 'h.' + b64url(JSON.stringify({ email: uid + '@example.com', user_id: uid })) + '.sig';
  const DAD = famToken('dadUid123456');
  const WIFE = famToken('wifeUid12345');
  const STRANGER = famToken('strangerUid1');
  w.docs['mytasks/_people'] = { master: { uid: 'masterUid123', name: 'Gaurav' }, people: [{ uid: 'dadUid123456', name: 'Dad' }, { uid: 'wifeUid12345', name: 'Wife' }], uids: ['masterUid123', 'dadUid123456', 'wifeUid12345'] };
  assert.equal(w.post({ action: 'taskPhoneOn', token: STRANGER, fcm: 'zz' + 'a'.repeat(40) }).error, 'not-family');
  assert.equal(w.post({ action: 'taskPhoneOn', token: DAD, fcm: 'dd' + 'a'.repeat(40) }).registered, true);
  assert.equal(w.post({ action: 'taskPhoneOn', token: MASTER, fcm: 'mm' + 'a'.repeat(40) }).registered, true);
  w.sent.length = 0;
  assert.equal(w.post({ action: 'taskAlertTest', token: DAD }).sent, 1);
  assert.deepEqual(tokensTo(w), ['dd']);
  // Dad's alerts come from his own plan, to his phone only.
  const now = Date.now();
  w.docs['mytasks/dadUid123456/plan/alerts'] = { app: 'https://cashbook-8ca4d.web.app/', list: [{ id: 'top-1', at: now - 1000, title: 'Dad top 3', body: '' }] };
  w.docs['mytasks/me/plan/alerts'] = { app: 'https://cashbook-8ca4d.web.app/', list: [{ id: 'top-1', at: now - 1000, title: 'Gaurav top 3', body: '' }] };
  w.sent.length = 0;
  w.ctx.ringDue();
  assert.deepEqual(w.sent.map((x) => [x.body.message.token.slice(0, 2), x.body.message.data.title]).sort(), [['dd', 'Dad top 3'], ['mm', 'Gaurav top 3']]);
  // A task the master gave Dad.
  w.docs['mytasks/_shared/tasks/shTask1234567'] = { giver: 'masterUid123', taker: 'dadUid123456', title: 'Pay electricity' };
  w.sent.length = 0;
  assert.equal(w.post({ action: 'sharedNotify', token: WIFE, id: 'shTask1234567', what: 'new' }).error, 'not-allowed');
  assert.equal(w.post({ action: 'sharedNotify', token: DAD, id: 'shTask1234567', what: 'bad' }).error, 'bad-request');
  assert.equal(w.post({ action: 'sharedNotify', token: DAD, id: 'shTask1234567', what: 'done' }).sent, 1);
  assert.deepEqual(w.sent.map((x) => [x.body.message.token.slice(0, 2), x.body.message.data.title, x.body.message.data.body]), [['mm', '✅ Dad did it', 'Pay electricity']]);
  // Not twice within a minute.
  assert.equal(w.post({ action: 'sharedNotify', token: DAD, id: 'shTask1234567', what: 'done' }).sent, 0);
});

// ---- The reminders in the evening message and the Saturday summary ----

test('evening reminders (cash count, beams, Monday bank statements) and the Saturday summary', async () => {
  const { workerPay, advanceBalance } = await import('../src/lib/salary.js');
  const { startCut } = await import('../src/lib/payday.js');
  const w = world();
  w.props['p:a'] = JSON.stringify({ fcm: 'master-phone-token-123456', email: 'me@example.com', name: 'Gaurav' });
  w.props.alert = JSON.stringify({ on: true, hour: 19, email: 'me@example.com' });
  const sat = '2026-12-19'; // a Saturday; the sheet due today is 16 Dec (meters come 3 days late)
  const day = (n) => '2026-12-' + String(n).padStart(2, '0');
  const machines = {
    m1: { name: 'M1', beams: ['q1'], designs: [{ from: '2026-11-01', designId: 'd1' }] },
    m2: { name: 'M2', designs: [{ from: '2026-11-01', designId: 'd2' }] },
  };
  for (const [id, m] of Object.entries(machines)) w.docs['salary/jacquard/machines/' + id] = m;
  const designs = { d1: { name: 'Butta', rate: 19 }, d2: { name: 'Pallu', rate: 24 } };
  for (const [id, d] of Object.entries(designs)) w.docs['salary/jacquard/designs/' + id] = d;
  const workers = [
    { id: 'w1', name: 'Shanker', kind: 'meter' },
    { id: 'w2', name: 'Gautam', kind: 'meter' },
    { id: 's1', name: 'Ravi', kind: 'monthly' },
    { id: 'h1', name: 'Helper', kind: 'daily' },
    { id: 'b1', name: 'Passer', kind: 'beam' },
    { id: 'x1', name: 'Left', kind: 'monthly', active: false },
  ];
  for (const x of workers) w.docs['salary/jacquard/workers/' + x.id] = { name: x.name, kind: x.kind, ...(x.active === false ? { active: false } : {}) };
  const pay = { w1: { upadCut: 500 }, s1: { amount: 30000 }, h1: { amount: 500 }, x1: { amount: 9000 } };
  for (const [id, p] of Object.entries(pay)) w.docs['salary/jacquard/workerPay/' + id] = p;
  w.docs['salary/jacquard/workerPay/_beamRates'] = { rates: [{ ends: 4000, from: '2026-01-01', amount: 900 }] };
  const days = {};
  for (let n = 1; n <= 16; n++) {
    const d = { meters: { m1: { w1: 20, w2: 0 }, m2: { w1: n >= 3 && n <= 9 ? 10 : '10+5' } }, attendance: {} };
    if (n <= 14) d.attendance.s1 = 'P';
    if (n === 15) d.attendance.s1 = 'A';
    if (n <= 10) d.attendance.h1 = 'P';
    if (n === 11) d.attendance.h1 = 'H';
    if (n === 5) d.incentive = { w1: { machineId: 'm1', meters: 5, reason: 'Beam change' } };
    days[day(n)] = d;
    w.docs['salary/jacquard/days/' + day(n)] = d;
  }
  const pays = [{ period: '2026-12-1', workerId: 'w2', net: 100, advanceCut: 0 }];
  w.docs['salary/jacquard/pays/p1'] = pays[0];
  const advances = [{ workerId: 'w1', amount: 2000 }, { workerId: 'h1', amount: 1000 }, { workerId: 'h1', amount: 700, deleted: true }];
  advances.forEach((a, i) => (w.docs['salary/jacquard/advances/a' + i] = a));
  // Beams: M1's Gada beam (353 m, 300 m after the 15% shortage, put on 5 Dec): 240 m typed to 16 Dec and
  // 17-18 Dec not typed yet (2 days at 20 m), so 20 m left at 20 m a day; an older one is replaced.
  w.docs['salary/jacquard/beams/bm0'] = { machineId: 'm1', slot: 1, date: '2026-11-20', meters: 900, at: 1, passerId: 'b1', ends: 4000 };
  w.docs['salary/jacquard/beams/bm1'] = { machineId: 'm1', slot: 1, date: day(5), meters: 353, at: 2, passerId: 'b1', ends: 4000 };
  // The cash books: Jacquard counted on 17 Dec (in use), Viscose never counted.
  w.docs['books/jacquard'] = { settings: { startDate: '2026-12-01', openingBalance: 1000 } };
  w.docs['books/jacquard/days/2026-12-17'] = { countedAt: 1765960000000, difference: 0 };
  w.docs['books/jacquard/entries/e1'] = { date: day(2), type: 'in', amount: 500 };
  w.docs['books/jacquard/entries/e2'] = { date: day(5), type: 'out', amount: 300 };
  w.docs['books/jacquard/entries/e3'] = { date: day(6), type: 'out', amount: 200, deleted: true };
  w.docs['books/jacquard/entries/e4'] = { date: day(20), type: 'in', amount: 100 };
  w.docs['books/viscose'] = { settings: { startDate: '2026-11-01', openingBalance: 2300 } };
  w.docs['bank/jacquard'] = { accounts: { a1: { name: 'SBI', kind: 'bank', last: { date: day(10), bal: 5000 } }, c1: { name: 'Card', kind: 'card', last: { date: '2026-11-01', bal: 1 } } } };
  w.docs['bank/viscose'] = { accounts: { a2: { name: 'HDFC OD', kind: 'od', last: { date: day(18), bal: 0 } } } };
  w.docs['salary/jacquard/pnl/snapshot'] = { month: '2026-12', from: day(1), to: day(16), meters: 560, earning: 2500000, cost: 3734000, result: -1234000 };

  // The evening lines: cash not counted (Jacquard only: Viscose isn't counted at all), and the beam.
  const lines = w.ctx.dayProblems(sat);
  assert.ok(lines.includes('Cash not counted yet today: Jacquard'), lines.join('\n'));
  assert.ok(lines.includes('Beams beran within 3 days: M1 Gada beam (1 day)'), lines.join('\n'));
  assert.ok(!lines.some((l) => l.startsWith('Bank statements'))); // Mondays only
  w.docs['books/jacquard/days/2026-12-19'] = { countedAt: 1766130000000, difference: 0 };
  assert.ok(!w.ctx.dayProblems(sat).some((l) => l.startsWith('Cash not counted')));
  const mon = w.ctx.dayProblems('2026-12-21');
  assert.ok(mon.includes('Bank statements over a week old: SBI to 10 Dec'), mon.join('\n')); // the card and a new one left out
  assert.ok(mon.includes('Cash not counted yet today: Jacquard'));
  // A beam with no meters given, or finished, says nothing.
  w.docs['salary/jacquard/beams/bm1'] = { ...w.docs['salary/jacquard/beams/bm1'], finished: { date: day(16) } };
  assert.ok(!w.ctx.dayProblems(sat).some((l) => l.startsWith('Beams')));
  w.docs['salary/jacquard/beams/bm1'] = { machineId: 'm1', slot: 1, date: day(5), meters: 0, at: 2 };
  assert.ok(!w.ctx.dayProblems(sat).some((l) => l.startsWith('Beams')));

  // The Saturday summary.
  const week = w.ctx.weekLines(sat, w.ctx.factoryNow());
  assert.equal(week[0], 'Meters 10–16 Dec: 245 m (week before 210 m, ▲17%)');
  assert.equal(week[1], 'Loss for December to 16 Dec: ₹12,340 (earning ₹25,000, costs ₹37,340)');
  assert.equal(week[2], 'Cash in hand: Jacquard ₹1,200, Viscose ₹2,300');
  // Pay: the Pay tab's own sums for 1–15 Dec, less the upad cut it starts with; a worker with days
  // with no attendance (Helper: 12–15 Dec; Left: none at all) is named, to check first.
  const { unmarkedDays } = await import('../src/lib/payday.js');
  const byId = Object.fromEntries(workers.map((x) => [x.id, x]));
  let expected = 0;
  const ready = [];
  const check = [];
  for (const x of workers) {
    if (pays.some((p) => p.period === '2026-12-1' && p.workerId === x.id)) continue;
    const info = pay[x.id] || {};
    const calc = workerPay({ worker: byId[x.id], amount: info.amount || 0, days, machines, designs, period: '2026-12-1' });
    if (calc.gross <= 0) continue;
    const net = calc.gross - startCut({ gross: calc.gross, balance: advanceBalance(advances, pays, x.id), usual: Math.round((info.upadCut || 0) * 100) });
    const unmarked = x.kind === 'monthly' || x.kind === 'daily' ? unmarkedDays(days, x.id, '2026-12-1', sat) : [];
    if (calc.missing.length || unmarked.length || net <= 0) check.push(x.name);
    else {
      expected += net;
      ready.push(x.name);
    }
  }
  assert.equal(expected, 2385500); // Shanker 9,855 (upad cut 500) and Ravi 14,000 (one day absent)
  assert.deepEqual(ready, ['Shanker', 'Ravi']);
  assert.deepEqual(check, ['Helper', 'Left']);
  assert.equal(week[3], 'Pay for 1–15 Dec: ₹23,855 to give, 2 workers; check 2 in Pay first: Helper, Left');
  // The second half: the passer is paid with it (his Beam pessing at its charge); meters still to come.
  w.docs['salary/jacquard/beams/bm2'] = { machineId: 'm2', slot: 1, date: day(17), meters: 300, at: 3, passerId: 'b1', ends: 4000 };
  const jan = w.ctx.payDue('2027-01-02', w.ctx.factoryNow());
  assert.match(jan, /^Pay for 16–31 Dec: (₹[\d,]+ to give, \d workers?; )?check \d in Pay first: [A-Za-z, ]+ \(meters of its last days still to come\)$/);
  const febOff = w.ctx.payDue('2026-12-19', { ...w.ctx.factoryNow(), workers: [] });
  assert.equal(febOff, 'Pay for 1–15 Dec: all given');
  // No snapshot yet: a line saying how to get it.
  delete w.docs['salary/jacquard/pnl/snapshot'];
  assert.equal(w.ctx.weekLines(sat, w.ctx.factoryNow())[1], 'Profit or loss: open the P&L once and it comes here');

  // On a Saturday the evening check sends the summary too, even when nothing is wrong.
  w.ctx.istDate = () => sat;
  w.ctx.eveningCheck();
  const titles = w.sent.map((s) => s.body.message.data.title);
  assert.equal(titles[0], 'Tashi Creation: your week');
  assert.match(titles[1], /^Tashi Creation: \d+ things? needs? you today$/);
  assert.equal(w.sent[0].body.message.data.tag, 'week-' + sat);
  // Send the Saturday summary now (the master only), any day.
  assert.equal(w.post({ action: 'weekTest', token: SUP }).error, 'not-master');
  const r = w.post({ action: 'weekTest', token: MASTER });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.sent, 1);
  assert.equal(r.lines[0], 'Meters 10–16 Dec: 245 m (week before 210 m, ▲17%)');
});

test('timers: a new version of the script makes every timer again, once, with the same times', () => {
  const w = world();
  const want = Number(CODE.match(/var VERSION = (\d+);/)[1]);
  const old = (fn, more) => w.triggers.push({ fn, getHandlerFunction: () => fn, oldVersion: true, ...more });
  old('ringDue', { minutes: 15 });
  old('eveningCheck', { hour: 20 });
  old('weeklyBackup', { hour: 2 });
  old('waDaily', { hour: 20 });
  old('someoneElse');
  w.props.alert = JSON.stringify({ on: true, hour: 20 });
  w.props.timersVer = String(want - 1);

  // Another request holds the lock: nothing changes, and the old timers stay.
  w.state.userLocked = true;
  assert.equal(w.post({ action: 'ping', token: SUP }).ok, true);
  assert.equal(w.triggers.filter((t) => t.oldVersion).length, 5);
  w.state.userLocked = false;

  const r = w.post({ action: 'ping', token: SUP });
  assert.equal(r.timer.made, false);
  assert.equal(r.timer.error, undefined);
  assert.deepEqual(w.triggers.filter((t) => t.oldVersion).map((t) => t.fn), ['someoneElse']);
  const now = Object.fromEntries(w.triggers.filter((t) => !t.oldVersion).map((t) => [t.fn, t]));
  assert.equal(w.triggers.length, 5);
  assert.equal(now.ringDue.minutes, 15);
  assert.equal(now.eveningCheck.hour, 20);
  assert.equal(now.weeklyBackup.weekDay, 'SUNDAY');
  assert.equal(now.waDaily.hour, 20);
  assert.equal(w.props.timersVer, String(want));

  // Once only.
  const was = w.triggers.slice();
  w.post({ action: 'ping', token: SUP });
  assert.deepEqual(w.triggers, was);

  // A timer that was off stays off; only the 15-minute one is always there.
  const w2 = world();
  w2.post({ action: 'ping', token: SUP });
  assert.deepEqual(w2.triggers.map((t) => t.fn), ['ringDue']);
});

test('timers: Google refusing a new timer leaves the old one, says so, and is tried again', () => {
  const w = world();
  w.triggers.push({ fn: 'ringDue', getHandlerFunction: () => 'ringDue', oldVersion: true });
  const make = w.ctx.ScriptApp.newTrigger;
  w.ctx.ScriptApp.newTrigger = () => {
    throw new Error('too many triggers');
  };
  const r = w.post({ action: 'ping', token: SUP });
  assert.equal(r.ok, true);
  assert.match(r.timer.error, /too many triggers/);
  assert.equal(w.triggers.length, 1);
  w.ctx.ScriptApp.newTrigger = make;
  const again = w.post({ action: 'ping', token: SUP });
  assert.equal(again.timer.error, undefined);
  assert.equal(w.triggers.length, 1);
  assert.equal(w.triggers[0].oldVersion, undefined);
});

test('weekly backup: every record of every app, one file in Drive, the newest 8 kept; the master only', () => {
  const w = world();
  w.props['p:a'] = JSON.stringify({ fcm: 'master-phone-token-123456', email: 'me@example.com', name: 'Gaurav' });
  w.docs['books/jacquard'] = { settings: { startDate: '2026-12-01', openingBalance: 1000 } };
  w.docs['books/jacquard/entries/e1'] = { date: '2026-12-02', type: 'in', amount: 500.5, at: new Date('2026-12-02T05:00:00Z') };
  w.docs['bank/jacquard/months/sbi_2026-12'] = { rows: { r1: { date: '2026-12-03', cr: 100 } } }; // bank/jacquard itself holds only lists
  w.docs['salary/jacquard/workers/w1'] = { name: 'Shanker', kind: 'meter' };
  w.docs['mytasks/u1/tasks/t1'] = { text: 'Pay the rent' };
  w.docs['mytasks/u1/tasks/t1/notes/n1'] = { text: 'deep' }; // My Tasks keeps lists inside lists
  w.docs['settings/drive'] = { url: 'x' };
  // Only the master.
  assert.equal(w.post({ action: 'backupNow', token: SUP }).error, 'not-master');
  let r = w.post({ action: 'backupStatus', token: MASTER });
  assert.deepEqual([r.ok, r.on, r.last], [true, false, null]);
  r = w.post({ action: 'backupSetup', token: MASTER, on: true });
  assert.equal(r.on, true);
  const t = w.triggers.filter((x) => x.fn === 'weeklyBackup');
  assert.equal(t.length, 1);
  assert.deepEqual([t[0].weekDay, t[0].hour, t[0].zone], ['SUNDAY', 2, 'Asia/Kolkata']);
  w.post({ action: 'backupSetup', token: MASTER, on: true });
  assert.equal(w.triggers.filter((x) => x.fn === 'weeklyBackup').length, 1); // never two
  // Back up now: one gzipped file in Tashi files › Backups with every record, fields as Firebase keeps them.
  r = w.post({ action: 'backupNow', token: MASTER });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.last.count, 7);
  const files = Object.values(w.filesById).filter((f) => f.desc === 'tashi:backup');
  assert.equal(files.length, 1);
  assert.match(files[0].getName(), /^Backup \d{4}-\d{2}-\d{2} \d{4}\.json\.gz$/);
  assert.equal(files[0].folder.name, 'Backups');
  const data = JSON.parse(gunzipSync(Buffer.from(files[0].blob.bytes)).toString());
  assert.equal(data.app, 'Tashi Creation');
  assert.deepEqual(Object.keys(data.docs).sort(), ['bank/jacquard/months/sbi_2026-12', 'books/jacquard', 'books/jacquard/entries/e1', 'mytasks/u1/tasks/t1', 'mytasks/u1/tasks/t1/notes/n1', 'salary/jacquard/workers/w1', 'settings/drive']);
  assert.deepEqual(data.docs['books/jacquard/entries/e1'].amount, { doubleValue: 500.5 });
  assert.ok('timestampValue' in data.docs['books/jacquard/entries/e1'].at);
  // The newest 8 stay: older backups this script made go to the bin; other files are never touched.
  const folder = files[0].folder;
  const other = folder.createFile({ name: 'My own file.pdf', bytes: [1] });
  for (let i = 1; i <= 9; i++) {
    const f = folder.createFile({ name: 'Backup 2026-11-' + String(i).padStart(2, '0') + ' 0200.json.gz', bytes: [1] });
    f.setDescription('tashi:backup');
  }
  r = w.post({ action: 'backupNow', token: MASTER });
  const kept = Object.values(w.filesById).filter((f) => f.desc === 'tashi:backup' && !f.trashed).map((f) => f.getName()).sort();
  assert.equal(kept.length, 8);
  assert.ok(!kept.includes('Backup 2026-11-01 0200.json.gz'));
  assert.ok(kept.includes('Backup 2026-11-09 0200.json.gz'));
  assert.equal(other.trashed, false);
  assert.equal(r.last.kept, 8);
  // A failed weekly run is kept and tells the master's phones.
  w.props.alert = JSON.stringify({ on: true, hour: 19, email: 'me@example.com' });
  const before = w.sent.length;
  w.docs['books/jacquard/entries/e2'] = { date: '2026-12-02' };
  w.ctx.Utilities.gzip = () => { throw new Error('quota'); };
  w.ctx.weeklyBackup();
  assert.match(JSON.parse(w.props['backup:last']).error, /quota/);
  assert.equal(w.sent.length, before + 1);
  assert.equal(w.sent[w.sent.length - 1].body.message.data.title, 'Tashi Creation: the weekly backup failed');
  // Off.
  r = w.post({ action: 'backupSetup', token: MASTER, on: false });
  assert.equal(r.on, false);
  assert.equal(w.triggers.filter((x) => x.fn === 'weeklyBackup').length, 0);
});

test('cardOpen: the PIN gives its addresses; wrong PINs are counted, 10 in an hour stop new PINs and tell the owner', () => {
  const { w } = factory();
  w.docs['salary/jacquard/workerPay/_master'] = { pin: '482913', listId: sha('cashbook-master:482913') };
  w.props['p:a'] = JSON.stringify({ fcm: 'master-phone-token-123456', email: 'me@example.com', name: 'Gaurav' });
  w.props.alert = JSON.stringify({ on: true, hour: 19, email: 'me@example.com' });
  // Before the cards are made safe: the same addresses as worked out from the PIN.
  let r = w.post({ action: 'cardOpen', pin: '1111' });
  assert.deepEqual([r.ok, r.cardId, r.payId, r.viewerId, r.safe], [true, cardOf('1111'), sha('cashbook-pay:1111'), sha('cashbook-viewer:1111'), false]);
  assert.equal(w.post({ action: 'cardOpen', pin: '5555' }).cardId, cardOf('5555')); // left: his card still opens
  r = w.post({ action: 'cardOpen', master: '482913' });
  assert.deepEqual([r.officeId, r.safe], [sha('cashbook-master:482913'), false]);
  assert.equal(w.post({ action: 'cardOpen', pin: '12a4' }).error, 'bad-pin'); // not counted
  assert.equal(w.post({ action: 'cardOpen', master: '482913', pin: '1111' }).officeId, sha('cashbook-master:482913'));
  // The master PIN is not a worker's, and a worker's PIN is not the master's.
  assert.equal(w.post({ action: 'cardOpen', master: '111111' }).error, 'wrong-pin');
  const before = w.sent.length;
  for (let i = 0; i < 8; i++) assert.equal(w.post({ action: 'cardOpen', pin: String(6000 + i) }).error, 'wrong-pin');
  assert.equal(w.sent.length, before);
  assert.equal(w.post({ action: 'cardOpen', pin: '6009' }).error, 'wrong-pin'); // the 10th
  assert.equal(w.sent.length, before + 1);
  assert.equal(w.sent[before].body.message.data.title, 'Tashi Creation: wrong job card PINs');
  assert.match(w.sent[before].body.message.data.body, /^10 wrong PINs were typed on the job cards within an hour\. New PINs are not checked until \d{1,2}:\d\d [ap]m\./);
  // Now even a right PIN waits (the PIN is not checked), and the owner is not told again.
  r = w.post({ action: 'cardOpen', pin: '1111' });
  assert.match(r.error, /^pin-wait-\d+$/);
  const until = Number(r.error.slice(9));
  assert.ok(until > Date.now() && until <= Date.now() + 3600000);
  assert.match(w.post({ action: 'cardOpen', pin: '7777' }).error, /^pin-wait-/);
  assert.equal(w.sent.length, before + 1);
  // An hour later the count starts again.
  const st = JSON.parse(w.props['pin:wrong']);
  w.props['pin:wrong'] = JSON.stringify({ ...st, since: st.since - 3600001 });
  assert.equal(w.post({ action: 'cardOpen', pin: '1111' }).cardId, cardOf('1111'));
  assert.equal(w.post({ action: 'cardOpen', pin: '7777' }).error, 'wrong-pin');
  assert.equal(JSON.parse(w.props['pin:wrong']).n, 1);
});

test('safe job cards: with the secret the addresses change, and only they work for the job card', () => {
  const { w } = factory();
  const secret = 'ab'.repeat(32);
  w.docs['salary/jacquard/workerPay/_secret'] = { key: secret, notes: [] };
  w.docs['salary/jacquard/workerPay/_master'] = { pin: '482913', listId: 'x' };
  const safeCard = (pin) => sha('cashbook-card:' + secret + ':' + pin);
  let r = w.post({ action: 'cardOpen', pin: '1111' });
  assert.deepEqual([r.cardId, r.payId, r.viewerId, r.safe], [safeCard('1111'), sha('cashbook-pay:' + secret + ':1111'), sha('cashbook-viewer:' + secret + ':1111'), true]);
  assert.equal(w.post({ action: 'cardOpen', master: '482913' }).officeId, sha('cashbook-master:' + secret + ':482913'));
  // The script knows the worker by the new address only.
  assert.deepEqual(w.post({ action: 'me', card: safeCard('1111') }).worker, { id: 'w1', name: 'Ramesh' });
  assert.equal(w.post({ action: 'me', card: cardOf('1111') }).error, 'no-card');
  // His saree faults record follows the new address.
  assert.ok(w.post({ action: 'phoneOn', card: safeCard('1111'), fcm: 'r1'.padEnd(30, 'x') }).registered);
  // A broken secret counts as none.
  w.docs['salary/jacquard/workerPay/_secret'] = { key: 'short' };
  assert.equal(w.post({ action: 'cardOpen', pin: '1111' }).cardId, cardOf('1111'));
});

test('warper: beams under the days limit, by quality, each told once', () => {
  const w = world();
  const day = (n) => '2026-12-' + String(n).padStart(2, '0');
  w.docs['salary/jacquard/machines/m1'] = { name: 'M1', beams: ['q1', 'q2'] };
  w.docs['salary/jacquard/machines/m2'] = { name: 'M2', beams: ['q1'] };
  w.docs['salary/jacquard/machines/m3'] = { name: 'M3', beams: ['q1'], active: false };
  for (let n = 1; n <= 10; n++) w.docs['salary/jacquard/days/' + day(n)] = { meters: { m1: { a: 50 }, m2: { a: 50 }, m3: { a: 50 } } };
  // 85% of the beam less the meters since: M1 front 600 m → 510 − 500 = 10 m (1 day); M1 back
  // 1000 m → 850 − 500 = 350 m (7 days); M2 700 m → 595 − 500 = 95 m (2 days).
  w.docs['salary/jacquard/beams/b1'] = { machineId: 'm1', slot: 1, date: day(1), meters: 600, qualityName: 'Kota zari' };
  w.docs['salary/jacquard/beams/b2'] = { machineId: 'm1', slot: 2, date: day(1), meters: 1000, qualityName: 'Banarasi' };
  w.docs['salary/jacquard/beams/b3'] = { machineId: 'm2', slot: 1, date: day(1), meters: 700, qualityName: 'Kota zari' };
  w.docs['salary/jacquard/beams/b4'] = { machineId: 'm3', slot: 1, date: day(1), meters: 600, qualityName: 'Kota zari' };
  const f = w.ctx.factoryNow();
  const list = JSON.parse(JSON.stringify(w.ctx.beamsNeeded(day(10), f.days, f.machines, 5)));
  assert.deepEqual(list.map((b) => [b.id, b.daysLeft]), [['b1', 1], ['b3', 2]]);
  assert.deepEqual(Array.from(w.ctx.warperWords(list)), ['Kota zari: 2 beams in 1 day']);
  assert.deepEqual(JSON.parse(JSON.stringify(w.ctx.beamsNeeded(day(10), f.days, f.machines, 8).map((b) => b.id))), ['b1', 'b3', 'b2']);
  assert.ok(w.ctx.WA_FEATURES.some((x) => x.id === 'warper' && x.template === 'tashi_beams_needed'));
});
