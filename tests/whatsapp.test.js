// The WhatsApp part of the Google script (drive-script/Code.gs, version 46), run in Node with
// stand-ins for Google's services and Meta's WhatsApp Cloud API.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { scriptText } from '../src/lib/files.js';

const CODE = readFileSync(new URL('../drive-script/Code.gs', import.meta.url), 'utf8');

function world() {
  const props = {};
  const triggers = [];
  const meta = []; // calls to Meta
  const state = { fail: false, templates: [] };
  let uuids = 0;
  const resp = (code, o) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(o) });
  const fetch = (url, opts = {}) => {
    if (url.startsWith('https://graph.facebook.com/')) {
      const body = opts.payload ? JSON.parse(opts.payload) : null;
      meta.push({ url, method: opts.method, auth: opts.headers.Authorization, body });
      if (state.fail) return resp(400, { error: { message: 'Template not approved' } });
      if (url.includes('/messages')) return resp(200, { messages: [{ id: 'wamid.' + meta.length }] });
      if (url.includes('/message_templates') && opts.method === 'get') return resp(200, { data: state.templates });
      if (url.includes('/message_templates')) return resp(200, { id: 't1' });
      return resp(200, { verified_name: 'Tashi Creation', display_phone_number: '+91 99999 00000' });
    }
    throw new Error('unexpected url ' + url);
  };
  const ctx = {
    UrlFetchApp: { fetch, fetchAll: (reqs) => reqs.map((r) => fetch(r.url, r)) },
    Utilities: {
      computeDigest: (alg, s) => [...createHash('sha256').update(s).digest()].map((b) => (b > 127 ? b - 256 : b)),
      DigestAlgorithm: { SHA_256: 'sha256' },
      Charset: { UTF_8: 'UTF-8' },
      getUuid: () => 'uuid-' + String(++uuids).padStart(4, '0') + '-0000-0000-000000000000',
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in props ? props[k] : null),
        setProperty: (k, v) => (props[k] = v),
        deleteProperty: (k) => delete props[k],
        getProperties: () => ({ ...props }),
      }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }), getUserLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
    ContentService: { createTextOutput: (text) => ({ text, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    ScriptApp: {
      getOAuthToken: () => 'oauth-token',
      getProjectTriggers: () => triggers.slice(),
      deleteTrigger: (t) => triggers.splice(triggers.indexOf(t), 1),
      newTrigger: (fn) => {
        const t = { fn, getHandlerFunction: () => fn };
        const b = { timeBased: () => b, everyDays: () => b, atHour: (h) => ((t.hour = h), b), inTimezone: () => b, create: () => (triggers.push(t), t) };
        return b;
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(scriptText(CODE, { project: 'demo-cashbook', app: 'https://example.github.io/cashbook/' }), ctx);
  // Firebase stand-ins: only the master passes; the board and machines are kept here.
  const board = { open: [], biram: {}, faults: [], checks: {} };
  const machines = [{ id: 'm5', name: 'M5' }, { id: 'm6', name: 'M6' }];
  ctx.checkMaster = (t) => {
    if (t !== 'MASTER') throw new Error('not-master');
    return 'me@example.com';
  };
  ctx.readBoard = () => board;
  ctx.listDocs = (path) => (path === 'salary/jacquard/machines' ? machines : []);
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).text);
  const hook = (body, key) => ctx.doPost({ parameter: { wa: key }, postData: { contents: JSON.stringify(body) } }).text;
  const said = (from, text, id) => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: '1234567' }, messages: [{ id: id || 'in' + Math.random(), from, type: 'text', text: { body: text } }] } }] }] });
  return { ctx, props, triggers, meta, state, board, post, hook, said };
}

const TOKEN = 'EAAG' + 'x'.repeat(60);

function connected(w) {
  let r = w.post({ action: 'waSetup', token: 'MASTER', phoneId: '1234567', wabaId: '7654321', accessToken: TOKEN });
  assert.equal(r.ok, true);
  r = w.post({ action: 'waPeopleSave', token: 'MASTER', people: [
    { name: 'Gaurav', phone: '98765 43210', lang: 'en', role: 'owner' },
    { name: 'Anand', phone: '+91 91234 56789', lang: 'hi', role: 'supervisor', workerId: 'w-anand' },
    { name: 'Saurab', phone: '9000000001', lang: 'or', role: 'repair', workerId: 'w-saurab' },
  ] });
  assert.equal(r.ok, true);
  return r;
}

test('WhatsApp: only the master sets it up; the token never goes back to the app', () => {
  const w = world();
  assert.equal(w.post({ action: 'waStatus', token: 'SOMEONE' }).error, 'not-master');
  const r = connected(w);
  assert.equal(r.connected, true);
  assert.equal(r.on, false, 'sending starts off');
  assert.ok(!JSON.stringify(r).includes(TOKEN), 'the token is not in the answer');
  assert.equal(w.props['wa:token'], TOKEN);
  assert.equal(r.people[0].phone, '919876543210');
  assert.equal(r.people[1].phone, '919123456789');
  assert.equal(r.people[0].consent, 'waiting');
  assert.equal(w.post({ action: 'waSetup', token: 'MASTER', accessToken: 'short' }).error, 'bad-token');
  assert.equal(w.post({ action: 'waPeopleSave', token: 'MASTER', people: [{ name: 'x', phone: '12', role: 'owner' }] }).error, 'bad-phone');
});

test('WhatsApp: Meta\'s webhook check needs the secret address and the verify word', () => {
  const w = world();
  const r = connected(w);
  const get = (q) => w.ctx.doGet({ parameter: q }).text;
  assert.equal(get({ wa: r.hook, 'hub.mode': 'subscribe', 'hub.verify_token': r.verify, 'hub.challenge': '777' }), '777');
  assert.equal(get({ wa: r.hook, 'hub.mode': 'subscribe', 'hub.verify_token': 'wrong', 'hub.challenge': '777' }), 'no');
  assert.notEqual(get({ wa: 'not-the-secret', 'hub.mode': 'subscribe', 'hub.verify_token': r.verify, 'hub.challenge': '777' }), '777');
  // A post to the wrong secret changes nothing.
  assert.equal(w.hook(w.said('919876543210', 'Hi'), 'not-the-secret'), 'no');
  assert.equal(JSON.parse(w.props['wa:people'])[0].consent, 'waiting');
});

test('WhatsApp: Hi is their yes (with a thank-you), STOP takes them off, a message seen twice counts once', () => {
  const w = world();
  const r = connected(w);
  w.hook(w.said('919876543210', 'Hi', 'a1'), r.hook);
  let ps = JSON.parse(w.props['wa:people']);
  assert.equal(ps[0].consent, 'yes');
  assert.ok(ps[0].lastIn > 0);
  const thanks = w.meta.filter((m) => m.url.endsWith('/messages'));
  assert.equal(thanks.length, 1, 'thank-you goes even while sending is off');
  assert.equal(thanks[0].body.type, 'text');
  assert.match(thanks[0].body.text.body, /Send STOP/);
  w.hook(w.said('919876543210', 'Hi', 'a1'), r.hook); // Meta sent it again
  assert.equal(w.meta.filter((m) => m.url.endsWith('/messages')).length, 1);
  w.hook(w.said('919123456789', 'STOP', 'a2'), r.hook);
  ps = JSON.parse(w.props['wa:people']);
  assert.equal(ps[1].consent, 'stop');
  // An unknown number gets one line a day, nothing about the factory.
  w.hook(w.said('911111111111', 'status', 'a3'), r.hook);
  w.hook(w.said('911111111111', 'status', 'a4'), r.hook);
  const toUnknown = w.meta.filter((m) => m.body && m.body.to === '911111111111');
  assert.equal(toUnknown.length, 0, 'sending is off, so not even that line');
});

test('WhatsApp: nothing is sent until sending is on AND that feature is approved', () => {
  const w = world();
  const r = connected(w);
  w.hook(w.said('919876543210', 'Hi', 'bdaaaaaaaaaa1'), r.hook);
  w.hook(w.said('919123456789', 'haan', 'bdaaaaaaaaaa2'), r.hook);
  w.hook(w.said('919000000001', 'ok', 'bdaaaaaaaaaa3'), r.hook);
  const before = w.meta.length;
  const t0 = Date.now() - 12 * 60 * 1000;
  w.board.open = [{ id: 'bd1', machineId: 'm5', machineName: 'M5', type: 'jac', typeName: 'Jacquard', state: 'open', at: t0, reporter: 'Ramesh', reporterId: 'w-ramesh', urgent: true }];
  const ps = () => ({ byId: { 'w-saurab': { id: 'w-saurab', types: ['jac'], backup: [], supervisor: false }, 'w-anand': { id: 'w-anand', types: [], backup: [], supervisor: true } }, setup: { types: [{ id: 'jac', people: ['w-saurab'] }] } });
  assert.equal(w.ctx.waBreakdowns(Date.now(), w.board, ps), 0);
  assert.equal(w.post({ action: 'waApprove', token: 'MASTER', feature: 'breakdown', on: true }).approved.breakdown.by, 'me@example.com');
  assert.equal(w.ctx.waBreakdowns(Date.now(), w.board, ps), 0, 'approved but sending still off');
  assert.equal(w.meta.length, before);
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  assert.equal(w.ctx.waBreakdowns(Date.now(), w.board, ps), 1, 'the repair person, not yet the supervisor');
  const m = w.meta.at(-1);
  assert.equal(m.body.to, '919000000001');
  // Saurab wrote in the last 24 hours, so plain text in Odia (Meta has no Odia templates).
  assert.equal(m.body.type, 'text');
  assert.match(m.body.text.body, /ଲୁମ୍ M5/);
  assert.equal(w.ctx.waBreakdowns(Date.now(), w.board, ps), 0, 'once only');
  // 30 minutes: the supervisors too.
  w.board.open[0].at = Date.now() - 31 * 60 * 1000;
  delete w.props['wa:bd'];
  w.ctx.waBreakdowns(Date.now(), w.board, ps);
  assert.ok(w.meta.some((x) => x.body && x.body.to === '919123456789'));
});

test('WhatsApp: outside the 24 hours an approved template goes, Hindi for Odia readers', () => {
  const w = world();
  const r = connected(w);
  w.hook(w.said('919000000001', 'Hi', 'c1'), r.hook);
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'beran', on: true });
  const ps = JSON.parse(w.props['wa:people']);
  ps[2].lastIn = Date.now() - 30 * 3600 * 1000;
  ps[2].role = 'office';
  w.props['wa:people'] = JSON.stringify(ps);
  assert.equal(w.ctx.waBeran({ machineName: 'M6', slots: [1], worker: 'Ram\nesh' }, 'r1'), 1);
  const m = w.meta.at(-1);
  assert.equal(m.body.type, 'template');
  assert.equal(m.body.template.name, 'tashi_beam_beran');
  assert.equal(m.body.template.language.code, 'hi');
  assert.deepEqual(m.body.template.components[0].parameters.map((p) => p.text), ['M6', 'Gada beam', 'Ram esh']);
  // Taken back: nothing more.
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'beran', on: false });
  assert.equal(w.ctx.waBeran({ machineName: 'M6', slots: [1], worker: 'x' }, 'r2'), 0);
});

test('WhatsApp: the owner asks status or a loom and gets the answer at once', () => {
  const w = world();
  const r = connected(w);
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'ask', on: true });
  w.hook(w.said('919876543210', 'Hi', 'd1'), r.hook);
  w.board.open = [{ id: 'bd1', machineId: 'm5', machineName: 'M5', typeName: 'Jacquard', state: 'open', at: Date.now(), urgent: true }];
  w.board.biram = { m6: { at: Date.now() } };
  w.hook(w.said('919876543210', 'status', 'd2'), r.hook);
  let m = w.meta.at(-1);
  assert.match(m.body.text.body, /Breakdowns open: 1/);
  assert.match(m.body.text.body, /M6 since/);
  w.hook(w.said('919876543210', 'm5', 'd3'), r.hook);
  m = w.meta.at(-1);
  assert.match(m.body.text.body, /M5:\nBreakdown: Jacquard/);
  // A repair person asking gets no factory answers.
  w.hook(w.said('919000000001', 'Hi', 'd4'), r.hook);
  const n = w.meta.length;
  w.hook(w.said('919000000001', 'status', 'd5'), r.hook);
  assert.equal(w.meta.length, n);
});

test('WhatsApp: delivered and read come back on the log; 200 a day at most', () => {
  const w = world();
  const r = connected(w);
  w.hook(w.said('919876543210', 'Hi', 'e1'), r.hook);
  const id = w.meta.at(-1) && JSON.parse(w.props['wa:log'])[0].msg;
  assert.ok(id);
  w.hook({ entry: [{ changes: [{ value: { statuses: [{ id, status: 'read' }] } }] }] }, r.hook);
  assert.equal(JSON.parse(w.props['wa:log'])[0].status, 'read');
  w.props['wa:count'] = JSON.stringify({ date: w.ctx.istDate(0), n: 200 });
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'beran', on: true });
  const ps = JSON.parse(w.props['wa:people']);
  ps[0].role = 'office';
  w.props['wa:people'] = JSON.stringify(ps);
  assert.equal(w.ctx.waBeran({ machineName: 'M6', slots: [1], worker: 'x' }, 'r'), 0);
});

test('WhatsApp: templates go to Meta for approval only when the master asks; the 8 PM timer follows the ticks', () => {
  const w = world();
  connected(w);
  const n = w.meta.length;
  let t = w.post({ action: 'waTemplates', token: 'MASTER' });
  assert.equal(w.meta.length, n + 1, 'only a read');
  t = w.post({ action: 'waTemplates', token: 'MASTER', submit: true });
  assert.equal(t.made.length, 22, '11 templates (2 with a photo, 2 with a video) × English and Hindi');
  assert.equal(t.made.filter((m) => !m.ok).length, 8, 'photo and video ones need the sample (none in this test)');
  // Ones Meta already has are not sent again (version 44).
  const w2 = world();
  connected(w2);
  w2.state.templates = [{ name: 'tashi_breakdown_v2', language: 'en', status: 'APPROVED' }, { name: 'tashi_daily_report', language: 'en', status: 'APPROVED' }];
  assert.equal(w2.post({ action: 'waTemplates', token: 'MASTER', submit: true }).made.length, 20);
  assert.ok(w.meta.some((m) => m.body && m.body.name === 'tashi_daily_report' && m.body.category === 'UTILITY'));
  const sent = w.meta.filter((m) => m.method === 'post' && m.url.includes('message_templates'));
  assert.ok(sent.every((m) => m.body.category === 'UTILITY'));
  const btn = sent.find((m) => m.body.name === 'tashi_breakdown_btn_v2' && m.body.language === 'hi');
  assert.deepEqual(btn.body.components[1].buttons.map((b) => b.text), ['ठीक हो गया', 'पार्ट चाहिए', 'मेरा नहीं']);
  assert.ok(sent.every((m) => !/\{\{\d\}\}$/.test(m.body.components[0].text.trim()) && !/^\{\{/.test(m.body.components[0].text)), 'no template starts or ends with a blank');
  assert.equal(w.triggers.length, 0);
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'daily', on: true });
  assert.equal(w.triggers.filter((x) => x.fn === 'waDaily').length, 1);
  assert.equal(w.triggers[0].hour, 20);
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'daily', on: false });
  assert.equal(w.triggers.length, 0);
});

test('WhatsApp: every feature has English, Hindi and Odia words with the same blanks', () => {
  const w = world();
  for (const f of w.ctx.WA_FEATURES) {
    const blanks = (s) => (s.match(/\{\{\d\}\}/g) || []).sort().join();
    assert.equal(blanks(f.words.hi), blanks(f.words.en), f.id);
    assert.equal(blanks(f.words.or), blanks(f.words.en), f.id);
    assert.equal((f.words.en.match(/\{\{\d\}\}/g) || []).length, f.example.length, f.id);
  }
});

test('WhatsApp: the 8 PM summary to the owner (full list inside the 24 hours), meters only to supervisors on Saturday', () => {
  const w = world();
  const r = connected(w);
  w.hook(w.said('919876543210', 'Hi', 'f1'), r.hook);
  w.hook(w.said('919123456789', 'Hi', 'f2'), r.hook);
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'daily', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'weekly', on: true });
  w.ctx.factoryNow = () => ({ days: {}, machines: [{ id: 'm5', name: 'M5' }], workers: [] });
  w.ctx.dayProblems = () => ['M7 no meters'];
  w.ctx.weekLines = () => ['Loss for December: ₹1,000'];
  w.ctx.istDate = () => '2026-12-26'; // a Saturday
  const out = w.ctx.waDaily();
  assert.equal(out.daily, 1);
  assert.equal(out.weekly, 1);
  const toOwner = w.meta.filter((m) => m.body && m.body.to === '919876543210').at(-1);
  assert.match(toOwner.body.text.body, /M7 no meters/);
  assert.match(toOwner.body.text.body, /This week/);
  const toSup = w.meta.filter((m) => m.body && m.body.to === '919123456789').at(-1);
  assert.doesNotMatch(toSup.body.text.body, /₹|Loss|Profit/, 'no money to the supervisor');
});

test('WhatsApp: register the number with a 6-digit PIN and link the account; a yes in person counts, a STOP stays', () => {
  const w = world();
  const r = connected(w);
  assert.equal(w.post({ action: 'waRegister', token: 'MASTER', pin: '12345' }).error, 'wa-bad-pin');
  const g = w.post({ action: 'waRegister', token: 'MASTER', pin: '123456' });
  assert.equal(g.regError, '');
  assert.ok(g.registered > 0);
  const calls = w.meta.slice(-2);
  assert.match(calls[0].url, /1234567\/register$/);
  assert.deepEqual(calls[0].body, { messaging_product: 'whatsapp', pin: '123456' });
  assert.match(calls[1].url, /7654321\/subscribed_apps$/);
  // Anand sends STOP; a tick "yes in person" doesn't undo it. Saurab's yes in person counts.
  w.hook(w.said('919123456789', 'STOP', 'g1'), r.hook);
  const list = g.people.map((p) => ({ ...p, inPerson: p.role !== 'owner' }));
  const after = w.post({ action: 'waPeopleSave', token: 'MASTER', people: list });
  const by = Object.fromEntries(after.people.map((p) => [p.name, p]));
  assert.equal(by.Anand.consent, 'stop');
  assert.equal(by.Saurab.consent, 'yes');
  assert.equal(by.Saurab.consentHow, 'in person');
  assert.equal(by.Gaurav.consent, 'waiting');
  // Untick it: back to waiting.
  const back = w.post({ action: 'waPeopleSave', token: 'MASTER', people: after.people.map((p) => ({ ...p, inPerson: false })) });
  assert.equal(back.people.find((p) => p.name === 'Saurab').consent, 'waiting');
});

// Breakdowns kept here for the masters' taps (version 34).
function workshop(w) {
  const docs = {};
  const rings = [];
  const files = [];
  w.ctx.people = () => ({
    byId: {
      'w-saurab': { id: 'w-saurab', name: 'Saurab', types: ['jac'], backup: [], supervisor: false },
      'w-anand': { id: 'w-anand', name: 'Anand', types: [], backup: [], supervisor: true },
      'w-ramesh': { id: 'w-ramesh', name: 'Ramesh', types: [], backup: [], supervisor: false },
    },
    setup: { types: [{ id: 'jac', name: 'Jacquard', people: ['w-saurab'], backup: [] }], supervisors: ['w-anand'] },
  });
  w.ctx.ownRead = (path) => (docs[path] ? JSON.parse(JSON.stringify(docs[path])) : null);
  w.ctx.ownWrite = (path, d) => (docs[path] = JSON.parse(JSON.stringify(d)));
  w.ctx.writeBoard = (b) => {
    w.board.open = b.open;
  };
  w.ctx.saveTicket = () => {};
  w.ctx.ring = (ids, kind, id, title, body) => rings.push({ ids, kind, id, title, body });
  w.ctx.folderFor = () => ({ createFile: (blob) => (files.push(blob), { getId: () => 'drive-' + files.length, setDescription: () => {} }) });
  w.ctx.Utilities.newBlob = (bytes, mime, name) => ({ bytes, mime, name, getContentType: () => mime });
  const add = (id, at) => {
    const d = { machineId: 'm5', machineName: 'M5', type: 'jac', typeName: 'Jacquard', urgent: true, reporterId: 'w-ramesh', reporter: 'Ramesh', state: 'open', at, stage: 'first', history: [] };
    docs['salary/jacquard/breakdowns/' + id] = d;
    w.board.open.push({ id, ...d });
  };
  const fetch0 = w.ctx.UrlFetchApp.fetch;
  w.ctx.UrlFetchApp = {
    ...w.ctx.UrlFetchApp,
    fetch: (url, opts = {}) => {
      if (url === 'https://graph.facebook.com/v24.0/MEDIA9') return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ url: 'https://lookaside.fbsbx.com/x', mime_type: 'image/jpeg' }) };
      if (url === 'https://lookaside.fbsbx.com/x') return { getResponseCode: () => 200, getContent: () => [1, 2, 3] };
      if (url.endsWith('/media')) return (w.meta.push({ url, method: 'post', body: null }), { getResponseCode: () => 200, getContentText: () => JSON.stringify({ id: 'UP1' }) });
      return fetch0(url, opts);
    },
  };
  return { docs, rings, files, add };
}

test('WhatsApp: masters answer a breakdown with buttons; no app means at once; Need a part takes a photo', () => {
  const w = world();
  connected(w);
  const ps = JSON.parse(w.props['wa:people']);
  ps.forEach((p) => (p.consent = 'yes'));
  ps[2].noApp = true;
  w.props['wa:people'] = JSON.stringify(ps);
  const k = workshop(w);
  const now = Date.now();
  k.add('bdaaaaaaaaaa1', now - 60000);
  // Nothing goes until the feature is ticked.
  assert.equal(w.ctx.waBreakdowns(now, w.board, w.ctx.people), 0);
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'repairs', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'part', on: true });
  const n0 = w.meta.length;
  assert.equal(w.ctx.waBreakdowns(now, w.board, w.ctx.people), 1, 'no app: the master hears after 1 minute');
  const out = w.meta.slice(n0).find((m) => m.url.includes('/messages'));
  assert.equal(out.body.template.name, 'tashi_breakdown_btn');
  assert.equal(out.body.template.language.code, 'hi', 'Odia gets the Hindi template');
  assert.deepEqual(out.body.template.components.slice(1).map((c) => c.parameters[0].payload), ['bd:bdaaaaaaaaaa1:done', 'bd:bdaaaaaaaaaa1:part', 'bd:bdaaaaaaaaaa1:pass']);
  assert.equal(w.ctx.waBreakdowns(now + 1000, w.board, w.ctx.people), 0, 'once only');
  const tapOf = (payload, id) => ({ entry: [{ changes: [{ value: { messages: [{ id, from: '919000000001', type: 'button', button: { text: 'x', payload } }] } }] }] });
  // Repaired: one tap.
  w.hook(tapOf('bd:bdaaaaaaaaaa1:done', 't1'), JSON.parse(w.props['wa:cfg']).hook);
  assert.equal(w.props['wa:hookError'] || '', '');
  assert.equal(k.docs['salary/jacquard/breakdowns/bdaaaaaaaaaa1'].state, 'repaired');
  assert.equal(k.docs['salary/jacquard/breakdowns/bdaaaaaaaaaa1'].repairedBy, 'Saurab');
  const thanks = w.meta[w.meta.length - 1];
  assert.equal(thanks.body.type, 'text');
  assert.ok(thanks.body.text.body.includes('M5'));
  // Need a part: waits for the photo; the photo makes it wait for the part and goes to the supervisor.
  k.add('bdaaaaaaaaaa2', now);
  w.hook(tapOf('bd:bdaaaaaaaaaa2:part', 't2'), JSON.parse(w.props['wa:cfg']).hook);
  assert.equal(k.docs['salary/jacquard/breakdowns/bdaaaaaaaaaa2'].waitingAt || 0, 0, 'not waiting until the photo comes');
  const img = { entry: [{ changes: [{ value: { messages: [{ id: 'p1', from: '919000000001', type: 'image', image: { id: 'MEDIA9' } }] } }] }] };
  w.hook(img, JSON.parse(w.props['wa:cfg']).hook);
  const d2 = k.docs['salary/jacquard/breakdowns/bdaaaaaaaaaa2'];
  assert.ok(d2.waitingAt > 0);
  assert.equal(d2.partPhoto.id, 'drive-1');
  assert.ok(w.meta.some((m) => m.url.endsWith('/media')), 'the photo went to Meta once');
  const toSup = w.meta.filter((m) => m.body && m.body.to === '919123456789').pop();
  assert.equal(toSup.body.template.name, 'tashi_part', 'outside the day: the part message');
  // Not mine, with no back-up master: the supervisor hears.
  k.add('bdaaaaaaaaaa3', now);
  w.hook(tapOf('bd:bdaaaaaaaaaa3:pass', 't3'), JSON.parse(w.props['wa:cfg']).hook);
  assert.ok(k.docs['salary/jacquard/breakdowns/bdaaaaaaaaaa3'].history.some((h) => h.what.startsWith('not mine')));
  // A closed one says so.
  w.hook(tapOf('bd:bdaaaaaaaaaa1:done', 't4'), JSON.parse(w.props['wa:cfg']).hook);
  assert.ok(w.meta[w.meta.length - 1].body.text.body.includes('M5'));
});

test('WhatsApp: a plain test text to a person who said Hi; a test of a message Meta hasn\'t approved says so plainly', () => {
  const w = world();
  const r = connected(w);
  const anand = r.people[1];
  assert.equal(w.post({ action: 'waHello', token: 'SOMEONE', person: anand.id }).error, 'not-master');
  assert.equal(w.post({ action: 'waHello', token: 'MASTER', person: anand.id }).why, 'no-yes-from-them');
  w.hook(w.said('919123456789', 'Hi', 'hlaaaaaaaaaa1'), r.hook);
  const h = w.post({ action: 'waHello', token: 'MASTER', person: anand.id });
  assert.equal(h.sent, true);
  assert.equal(h.to, 'Anand');
  const m = w.meta.at(-1);
  assert.equal(m.body.to, '919123456789');
  assert.equal(m.body.type, 'text');
  assert.match(m.body.text.body, /Test from Tashi Creation/);
  // Owner said Hi in person (no message in the last 24 hours), our template not approved by Meta yet.
  w.post({ action: 'waPeopleSave', token: 'MASTER', people: r.people.map((p, i) => (i === 0 ? { ...p, inPerson: true } : p)) });
  w.props['wa:token'] = TOKEN;
  w.state.fail = true;
  const realFetch = w.ctx.UrlFetchApp.fetch;
  w.ctx.UrlFetchApp.fetch = (url, opts) => (url.includes('/messages') ? { getResponseCode: () => 404, getContentText: () => JSON.stringify({ error: { message: '(#132001) Template name does not exist in the translation' } }) } : realFetch(url, opts));
  const t = w.post({ action: 'waTest', token: 'MASTER', feature: 'breakdown' });
  assert.equal(t.why, 'waiting-meta', JSON.stringify(t));
  assert.equal(w.ctx.waMetaWhy('Some other problem'), 'Some other problem');
});

test('WhatsApp: the worker\'s breakdown photo goes on top inside the 24 hours; outside them the text template goes (version 44)', () => {
  const w = world();
  const r = connected(w);
  const ps = JSON.parse(w.props['wa:people']);
  ps.forEach((p) => (p.consent = 'yes'));
  ps[2].noApp = true;
  w.props['wa:people'] = JSON.stringify(ps);
  const k = workshop(w);
  w.ctx.ourFile = (id) => ({ getBlob: () => ({ getContentType: () => 'image/jpeg', id }) });
  const now = Date.now();
  k.add('bdphotoaaaaa1', now - 60000);
  k.docs['salary/jacquard/breakdowns/bdphotoaaaaa1'].photo = { id: 'drive-photo', size: 10 };
  w.board.open[w.board.open.length - 1].photo = true;
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'repairs', on: true });
  // Outside the 24 hours: the approved text template, no photo upload.
  let n0 = w.meta.length;
  assert.equal(w.ctx.waBreakdowns(now, w.board, w.ctx.people), 1);
  let sent = w.meta.slice(n0);
  assert.equal(sent.find((m) => m.url.includes('/messages')).body.type, 'template');
  assert.ok(!sent.some((m) => m.url.endsWith('/media')), 'no upload when nobody can see it');
  // Inside the 24 hours (the master wrote): the buttons come with the photo on top.
  delete w.props['wa:bd'];
  w.hook(w.said('919000000001', 'ok', 'bdphotoaaaaa9'), r.hook);
  n0 = w.meta.length;
  assert.equal(w.ctx.waBreakdowns(now, w.board, w.ctx.people), 1);
  sent = w.meta.slice(n0);
  const m = sent.find((x) => x.url.includes('/messages') && x.body.type === 'interactive');
  assert.ok(m, 'interactive message');
  assert.deepEqual(m.body.interactive.header, { type: 'image', image: { id: 'UP1' } });
  assert.equal(sent.filter((x) => x.url.endsWith('/media')).length, 1, 'the photo went to Meta once');
  // A breakdown with no photo: buttons with no picture.
  delete w.props['wa:bd'];
  k.add('bdnophotoaaa1', now - 60000);
  w.board.open = w.board.open.filter((s) => s.id === 'bdnophotoaaa1');
  n0 = w.meta.length;
  w.ctx.waBreakdowns(now, w.board, w.ctx.people);
  const m2 = w.meta.slice(n0).find((x) => x.url.includes('/messages'));
  assert.equal(m2.body.type, 'interactive');
  assert.equal(m2.body.interactive.header, undefined);
});

test('WhatsApp: the worker\'s voice note goes as a playable Ogg voice message inside the 24 hours; a master who writes later gets the photo and voice he missed (version 46)', () => {
  const w = world();
  const r = connected(w);
  const ps = JSON.parse(w.props['wa:people']);
  ps.forEach((p) => (p.consent = 'yes'));
  ps[2].noApp = true;
  w.props['wa:people'] = JSON.stringify(ps);
  const k = workshop(w);
  const tone = [...readFileSync(new URL('./fixtures/tone.webm', import.meta.url))].map((b) => (b > 127 ? b - 256 : b));
  const uploads = [];
  w.ctx.ourFile = (id) => ({ getBlob: () => (id === 'drive-voice' ? { getContentType: () => 'audio/webm', getBytes: () => tone } : { getContentType: () => 'image/jpeg', getBytes: () => [1] }) });
  w.ctx.Utilities.newBlob = (bytes, mime, name) => ({ bytes, mime, name, getContentType: () => mime });
  const up0 = w.ctx.waUpload;
  w.ctx.waUpload = (blob) => (uploads.push(blob), blob.getContentType() === 'audio/ogg' ? 'AUD1' : 'IMG1');
  const now = Date.now();
  k.add('bdvoiceaaaaa1', now - 60000);
  k.docs['salary/jacquard/breakdowns/bdvoiceaaaaa1'].photo = { id: 'drive-photo' };
  k.docs['salary/jacquard/breakdowns/bdvoiceaaaaa1'].audio = { id: 'drive-voice', mime: 'audio/webm' };
  Object.assign(w.board.open[w.board.open.length - 1], { photo: true, audio: true });
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'repairs', on: true });
  // Outside the 24 hours: only the text template, nothing uploaded.
  w.ctx.waBreakdowns(now, w.board, w.ctx.people);
  assert.equal(uploads.length, 0);
  // The master writes: the photo and the voice note he missed follow.
  let n0 = w.meta.length;
  w.hook(w.said('919000000001', 'ok', 'bdvoiceaaaaa8'), r.hook);
  let sent = w.meta.slice(n0).filter((m) => m.url.includes('/messages')).map((m) => m.body);
  assert.ok(sent.some((b) => b.type === 'image' && b.image.id === 'IMG1'), 'photo');
  assert.ok(sent.some((b) => b.type === 'audio' && b.audio.id === 'AUD1'), 'voice note');
  const ogg = uploads.find((b) => b.getContentType() === 'audio/ogg');
  assert.ok(ogg, 'voice note made into Ogg');
  const bytes = ogg.bytes.map((b) => b & 255);
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), 'OggS');
  assert.equal(String.fromCharCode(...bytes.slice(28, 36)), 'OpusHead');
  // Only once.
  n0 = w.meta.length;
  w.hook(w.said('919000000001', 'ok', 'bdvoiceaaaaa9'), r.hook);
  assert.ok(!w.meta.slice(n0).some((m) => m.body && m.body.type === 'audio'));
  // A new breakdown while inside the 24 hours: buttons with the photo, then the voice note.
  delete w.props['wa:bd'];
  n0 = w.meta.length;
  w.ctx.waBreakdowns(now, w.board, w.ctx.people);
  sent = w.meta.slice(n0).filter((m) => m.url.includes('/messages')).map((m) => m.body);
  assert.equal(sent[0].type, 'interactive');
  assert.equal(sent[1].type, 'audio');
  w.ctx.waUpload = up0;
});

test('WhatsApp: WebM to Ogg keeps every Opus packet and the length', () => {
  const w = world();
  const u = [...readFileSync(new URL('./fixtures/tone.webm', import.meta.url))];
  const o = w.ctx.webmToOgg(u);
  let pages = 0;
  for (let i = 0; i < o.length - 4; i++) if (o[i] === 0x4f && o[i + 1] === 0x67 && o[i + 2] === 0x67 && o[i + 3] === 0x53) pages++;
  assert.ok(pages > 100, 'one page per packet');
  // The last page's granule is about 3 seconds at 48 kHz.
  let last = 0;
  for (let i = 0; i < o.length - 4; i++) if (o[i] === 0x4f && o[i + 1] === 0x67 && o[i + 2] === 0x67 && o[i + 3] === 0x53) last = i;
  const g = o[last + 6] + o[last + 7] * 256 + o[last + 8] * 65536;
  assert.ok(Math.abs(g - 3 * 48000) < 2000, 'about 3 s: ' + g);
});

test('WhatsApp: a test goes to the person picked, with a real past breakdown and test buttons (version 47)', () => {
  const w = world();
  const r = connected(w);
  const ps = JSON.parse(w.props['wa:people']);
  ps.forEach((p) => (p.consent = 'yes'));
  w.props['wa:people'] = JSON.stringify(ps);
  workshop(w);
  w.ctx.listDocs = (path) => (path === 'salary/jacquard/breakdowns' ? [{ id: 'old1aaaaaaaaa', at: Date.now() - 86400000, machineName: 'M7', typeName: 'Jacquard', reporter: 'Vishnu' }] : []);
  const n0 = w.meta.length;
  const t = w.post({ action: 'waTest', token: 'MASTER', feature: 'repairs', person: r.people[2].id });
  assert.equal(t.sent, true);
  assert.equal(t.to, 'Saurab');
  const m = w.meta.slice(n0).find((x) => x.url.includes('/messages')).body;
  assert.equal(m.to, '919000000001');
  assert.equal(m.template.components[0].parameters[0].text, 'M7');
  assert.equal(m.template.components[1].parameters[0].payload, 'bd:TEST:done');
  assert.equal(w.post({ action: 'waTest', token: 'MASTER', feature: 'breakdown', person: 'nobody' }).error, 'wa-no-owner');
});

test('WhatsApp: breakdown messages end with the facts; the photo versions go to Meta with a sample photo; the first version goes until the new one is approved (version 48)', () => {
  const w = world();
  connected(w);
  const f0 = w.ctx.UrlFetchApp.fetch;
  const up = [];
  w.ctx.UrlFetchApp.fetch = (url, opts = {}) => {
    if (url === 'https://graph.facebook.com/v24.0/app') return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ id: 'APP1' }) };
    if (url.endsWith('icon-512.png') || url.endsWith('wa-sample.mp4')) return { getResponseCode: () => 200, getContent: () => [1, 2, 3] };
    if (url.includes('/APP1/uploads')) return (up.push(url), { getResponseCode: () => 200, getContentText: () => JSON.stringify({ id: 'upload:1' }) });
    if (url.endsWith('/upload:1')) return (up.push(opts.headers.Authorization), { getResponseCode: () => 200, getContentText: () => JSON.stringify({ h: 'HANDLE1' }) });
    return f0(url, opts);
  };
  const t = w.post({ action: 'waTemplates', token: 'MASTER', submit: true });
  assert.equal(t.made.filter((m) => m.ok).length, 22);
  const vid = w.meta.find((m) => m.body && m.body.name === 'tashi_breakdown_video' && m.body.language === 'hi').body;
  assert.deepEqual(vid.components[0], { type: 'HEADER', format: 'VIDEO', example: { header_handle: ['HANDLE1'] } });
  const photo = w.meta.find((m) => m.body && m.body.name === 'tashi_breakdown_btn_photo' && m.body.language === 'en').body;
  assert.deepEqual(photo.components[0], { type: 'HEADER', format: 'IMAGE', example: { header_handle: ['HANDLE1'] } });
  assert.equal(photo.components[1].text, 'Loom {{1}}: {{2}} breakdown. {{3}} reported it at {{4}} on the Job card app.');
  assert.equal(photo.components[2].type, 'BUTTONS');
  assert.equal(up.length, 4, 'the sample photo and the sample video went up once each');
  // Until Meta approves the new ones, the first version goes.
  const ps = JSON.parse(w.props['wa:people']);
  ps.forEach((p) => (p.consent = 'yes'));
  w.props['wa:people'] = JSON.stringify(ps);
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'breakdown', on: true });
  const p0 = JSON.parse(w.props['wa:people'])[0];
  let r = w.ctx.waDeliver(p0, 'breakdown', ['M5', 'Jacquard', 'Ramesh', '10:40 AM'], null, {});
  assert.equal(w.meta.filter((m) => m.url.includes('/messages')).at(-1).body.template.name, 'tashi_breakdown');
  // Approved: the new one, and the photo one when there is a photo.
  w.state.templates = [{ name: 'tashi_breakdown_v2', language: 'en', status: 'APPROVED' }, { name: 'tashi_breakdown_photo', language: 'en', status: 'APPROVED' }];
  delete w.props['wa:tpl'];
  w.ctx.waDeliver(p0, 'breakdown', ['M5', 'Jacquard', 'Ramesh', '10:40 AM'], null, {});
  assert.equal(w.meta.filter((m) => m.url.includes('/messages')).at(-1).body.template.name, 'tashi_breakdown_v2');
  w.ctx.waDeliver(p0, 'breakdown', ['M5', 'Jacquard', 'Ramesh', '10:40 AM'], null, { imageId: 'IMG9' });
  const last = w.meta.filter((m) => m.url.includes('/messages')).at(-1).body.template;
  assert.equal(last.name, 'tashi_breakdown_photo');
  assert.deepEqual(last.components[0], { type: 'header', parameters: [{ type: 'image', image: { id: 'IMG9' } }] });
});

test('WhatsApp: a breakdown video goes on top once Meta approves the video version; the photo then follows as its own message (version 49)', () => {
  const w = world();
  connected(w);
  const ps = JSON.parse(w.props['wa:people']);
  ps.forEach((p) => (p.consent = 'yes'));
  w.props['wa:people'] = JSON.stringify(ps);
  w.post({ action: 'waSetup', token: 'MASTER', on: true });
  w.post({ action: 'waApprove', token: 'MASTER', feature: 'breakdown', on: true });
  w.state.templates = [{ name: 'tashi_breakdown_video', language: 'en', status: 'APPROVED' }, { name: 'tashi_breakdown_v2', language: 'en', status: 'APPROVED' }];
  const p0 = JSON.parse(w.props['wa:people'])[0];
  const r = w.ctx.waDeliver(p0, 'breakdown', ['M5', 'Jacquard', 'Ramesh', '10:40 AM'], null, { videoId: 'VID1', imageId: 'IMG1' });
  const last = w.meta.filter((m) => m.url.includes('/messages')).at(-1).body.template;
  assert.equal(last.name, 'tashi_breakdown_video');
  assert.deepEqual(last.components[0], { type: 'header', parameters: [{ type: 'video', video: { id: 'VID1' } }] });
  assert.equal(r.top, 'video');
  // Inside the 24 hours: a video message with the words under it.
  const r2 = w.ctx.waDeliver({ ...p0, lastIn: Date.now() }, 'breakdown', ['M5', 'Jacquard', 'Ramesh', '10:40 AM'], null, { videoId: 'VID1' });
  const m2 = w.meta.filter((m) => m.url.includes('/messages')).at(-1).body;
  assert.equal(m2.type, 'video');
  assert.equal(r2.top, 'video');
  // What's left follows: the photo, not the video again.
  const mark = { top: { [p0.id]: 'video' }, img: 'IMG1', vid: 'VID1', aud: '' };
  const n = w.meta.length;
  w.ctx.waBdMediaDone({ ...p0, lastIn: Date.now() }, { id: 'X', photo: true, video: true, machineName: 'M5', typeName: 'Jacquard' }, mark, 'breakdown', false);
  const after = w.meta.slice(n).filter((m) => m.url.includes('/messages')).map((m) => m.body.type);
  assert.deepEqual(after, ['image']);
});
