// The Google Drive script (drive-script/Code.gs) run in Node with stand-ins for Google's services:
// Firebase answers by login and path the way the safety rules would, Drive is kept in memory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { scriptText, validScriptUrl, callScript, fileErrorText } from '../src/lib/files.js';

const CODE = readFileSync(new URL('../drive-script/Code.gs', import.meta.url), 'utf8');
const MANIFEST = JSON.parse(readFileSync(new URL('../drive-script/appsscript.json', import.meta.url), 'utf8'));
const b64url = (s) => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tokenFor = (email) => 'h.' + b64url(JSON.stringify({ email })) + '.sig';
const SUP = tokenFor('sup@example.com');
const SEE = tokenFor('see@example.com');
const NOBODY = tokenFor('nobody@example.com');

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

function world() {
  const docs = {}; // path -> data
  // Who may read what (like the rules): sup and see read beams and reports; nobody reads nothing.
  const canRead = (email, path) => {
    if (path === 'settings/drive') return !!email;
    if (path.startsWith('salary/jacquard/beamReports/')) return true; // get by id: anyone
    if (path.startsWith('salary/jacquard/beams/') || path === 'salary/jacquard/beamReports') return ['sup@example.com', 'see@example.com'].includes(email);
    if (path.startsWith('bank/personal/')) return false;
    return false;
  };
  const sent = [];
  const fetchOne = (url, opts = {}) => {
    if (url.startsWith('https://fcm.googleapis.com/')) {
      const body = JSON.parse(opts.payload);
      sent.push({ url, headers: opts.headers, body });
      const bad = body.message.token.startsWith('gone');
      return resp(bad ? 404 : 200, bad ? '{"error":{"status":"NOT_FOUND","details":[{"errorCode":"UNREGISTERED"}]}}' : '{"name":"x"}');
    }
    const m = url.match(/^https:\/\/firestore\.googleapis\.com\/v1\/projects\/([^/]+)\/databases\/\(default\)\/documents\/([^?]+)/);
    assert.ok(m, 'unexpected url ' + url);
    assert.equal(m[1], 'demo-cashbook');
    const auth = (opts.headers || {}).Authorization || '';
    let email = '';
    if (auth) {
      const t = auth.slice(7);
      if (t === 'expired') return resp(401, '{}');
      email = JSON.parse(Buffer.from(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()).email;
    }
    const path = m[2];
    if (!canRead(email, path)) return resp(403, '{}');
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
          getBlob: () => blob,
          setTrashed: (t) => (file.trashed = t),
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
  const ctx = {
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
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => (cache[k] = v) }) },
    ContentService: { createTextOutput: (text) => ({ text, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'other@gmail.com' }) },
    ScriptApp: { getOAuthToken: () => 'oauth-token' },
  };
  vm.createContext(ctx);
  vm.runInContext(scriptText(CODE, { project: 'demo-cashbook', app: 'https://example.github.io/cashbook/' }), ctx);
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
  return { docs, post, sent, props, filesById, root };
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
  assert.equal(msg.data.title, 'Beam finished?');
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
  assert.match(fileErrorText({ code: 'push-failed 403: PERMISSION_DENIED' }), /Owner of the Firebase project/);
  assert.match(fileErrorText({ code: 'no-drive' }), /Google Drive is not set up/);
});
