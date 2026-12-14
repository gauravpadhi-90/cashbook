import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setPreview, previewOn, guardSend } from '../src/lib/previewGate.js';
import { makeFileStore } from '../src/store/fileActions.js';
import { makeBeamStore } from '../src/store/beamActions.js';

// A backend that fails the test if anything is written or sent.
const noWrites = {
  mode: 'cloud',
  newId: () => 'x1',
  commit: () => assert.fail('nothing should be written in a preview'),
  idToken: async () => 'tok',
};

test('open as a worker: a preview sends nothing, his phone is never set to ring', async () => {
  const files = makeFileStore(noWrites);
  const beams = makeBeamStore(noWrites);
  setPreview({ send: false, name: 'Ram' });
  try {
    assert.equal(previewOn(), true);
    assert.equal(guardSend().code, 'preview');
    for (const action of ['bdReport', 'shiftCheck', 'fault', 'bdRepaired', 'bdConfirm', 'faultComing']) {
      await assert.rejects(files.jobcard('https://x', { action, card: 'c' }), { code: 'preview' });
    }
    assert.deepEqual(await files.jobcard('https://x', { action: 'phoneOn', card: 'c', fcm: 't' }), { skipped: true });
    assert.deepEqual(await files.notify('https://x', 'r'), { sent: 0 });
    await assert.rejects(files.cardPhoto('https://x', 'r', null), { code: 'preview' });
    await assert.rejects(beams.sendReport({ card: 'c', worker: 'Ram', machine: { id: 'm', name: 'M1' }, slots: [1] }), { code: 'preview' });
    await assert.rejects(beams.sendPassReport({ card: 'c', worker: 'Ram', machine: { id: 'm', name: 'M1' } }), { code: 'preview' });
    await assert.rejects(beams.reportPhoto('r', { id: 'p', size: 1 }), { code: 'preview' });
  } finally {
    setPreview(null);
  }
});

test('open as a worker with Send on: sends go out, but still no ringing on this phone', async () => {
  setPreview({ send: true, name: 'Ram' });
  try {
    assert.equal(guardSend(), null);
    const files = makeFileStore(noWrites);
    assert.deepEqual(await files.jobcard('https://x', { action: 'phoneOn', card: 'c', fcm: 't' }), { skipped: true });
  } finally {
    setPreview(null);
  }
  assert.equal(previewOn(), false);
  assert.equal(guardSend(), null);
});

test('who may open other job cards: a list per allowed worker, production only, himself left out', async () => {
  const { viewerDocs, viewerId } = await import('../src/lib/salary.js');
  const workerList = [
    { id: 'a', name: 'Ram', kind: 'meter', cardId: 'ca' },
    { id: 'b', name: 'Shyam', kind: 'meter', cardId: 'cb' },
    { id: 'c', name: 'Gone', kind: 'meter', cardId: 'cc', active: false },
    { id: 'd', name: 'NoPin', kind: 'meter' },
  ];
  const workerPay = { a: { pin: '1234', payId: 'pa' }, b: { pin: '5678', payId: 'pb' }, c: { pin: '1111', payId: 'pc' }, _master: { pin: '987654' } };
  const { docs, sig } = await viewerDocs({ a: 'look', c: 'send', d: 'send', b: 'bad' }, workerList, workerPay);
  const id = await viewerId('1234');
  assert.deepEqual(Object.keys(docs), [id]);
  assert.deepEqual(docs[id], { viewer: true, mode: 'look', workers: [{ name: 'Shyam', kind: 'meter', cardId: 'cb' }] });
  assert.ok(!JSON.stringify(docs).includes('pb'), 'no pay ids in the list');
  const again = await viewerDocs({ a: 'look' }, workerList, workerPay);
  assert.equal(again.sig, sig);
});
