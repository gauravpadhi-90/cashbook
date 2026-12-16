// Loom design files: BMP and EP read and written the same way as the BMP Shifter's Python (the
// fixtures in tests/fixtures/loom* are made by make_loom_fixtures.py with its own code).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBmp, writeBmp, readEp, writeEp, readDesign, kindOf, summarize, feederOf, loomName, epDetails, previewPixels, repeatOf, PER_PICK } from '../src/lib/loomfile.js';

const fx = (n) => new Uint8Array(readFileSync(new URL('./fixtures/' + n, import.meta.url)));
const bmp = fx('loom.bmp');
const bmp8 = fx('loom8.bmp');
const ep = fx('loom.ep');

test('knows a BMP from an EP', () => {
  assert.equal(kindOf(bmp), 'bmp');
  assert.equal(kindOf(ep, 'x.ep'), 'ep');
  assert.equal(kindOf(ep), 'ep');
  assert.equal(kindOf(new Uint8Array(10)), '');
});

test('BMP to EP is byte for byte what the Python writes', () => {
  const d = readBmp(bmp);
  assert.equal(d.picks, 37);
  assert.deepEqual(writeEp(d, 'd1024'), ep);
});

test('EP read and written back is the same file', () => {
  const d = readEp(ep);
  assert.equal(d.name, 'D1024');
  assert.deepEqual(writeEp(d, d.name), ep);
});

test('EP to BMP is byte for byte what the Python writes', () => {
  assert.deepEqual(writeBmp(readEp(ep)), bmp);
});

test('an 8-bit BMP reads as the same design', () => {
  assert.deepEqual(readBmp(bmp8).rows, readBmp(bmp).rows);
});

test('a 1-bit BMP whose palette has white first is turned over', () => {
  const flipped = bmp.slice();
  flipped.set([255, 255, 255, 0, 0, 0, 0, 0], 54);
  const off = 62;
  const stride = 180;
  for (let i = off; i < off + 37 * stride; i++) flipped[i] ^= 0xff;
  assert.deepEqual(readBmp(flipped).rows, readBmp(bmp).rows);
});

test('a BMP of the wrong width says so', () => {
  const bad = bmp.slice();
  new DataView(bad.buffer).setInt32(18, 1200, true);
  assert.throws(() => readBmp(bad), (e) => e.code === 'bmp-width' && e.detail === 1200);
});

test('feeders, picks and hooks', () => {
  const d = readDesign(ep, 'D1024.EP');
  assert.equal(d.kind, 'ep');
  const s = summarize(d);
  assert.equal(s.picks, 37);
  assert.deepEqual(s.feeders, [1, 3, 5]);
  assert.equal(s.feederPicks[0], 1);
  assert.equal(s.feederPicks[1] + s.feederPicks[3] + s.feederPicks[5], 36);
  assert.equal(feederOf(d.rows, 0), 1);
  assert.equal(feederOf(d.rows, 1), 3);
  assert.equal(s.firstHook, 1);
  assert.ok(s.lastHook >= 1290 && s.lastHook < 1300);
});

test('the repeat of a design made of one block', () => {
  const block = readEp(ep);
  const rows = new Uint8Array(block.rows.length * 3);
  for (let i = 0; i < 3; i++) rows.set(block.rows, i * block.rows.length);
  assert.equal(repeatOf(rows, 111), 37);
  assert.equal(repeatOf(block.rows, 37), 37);
});

test('the loom name is 8 capitals and digits', () => {
  assert.equal(loomName('d-102/4 pallu'), 'D1024PAL');
  assert.equal(loomName(''), 'DESIGN');
  assert.equal(epDetails(writeEp(readEp(ep), 'new 5')).name, 'NEW5');
});

test('a preview picture of every n-th pick', () => {
  const d = readEp(ep);
  const p = previewPixels(d, { maxRows: 10, step: 4 });
  assert.equal(p.every, 4);
  assert.equal(p.h, 10);
  assert.equal(p.w, 360);
  assert.equal(p.px.length, 360 * 10 * 4);
  assert.equal(PER_PICK, 180);
});

// ---- The 960 and 1056 jacquards ----

function bmpOf(width, picks, fill) {
  const stride = Math.floor((width + 31) / 32) * 4;
  const off = 62;
  const out = new Uint8Array(off + stride * picks);
  const dv = new DataView(out.buffer);
  out[0] = 0x42;
  out[1] = 0x4d;
  dv.setUint32(2, out.length, true);
  dv.setUint32(10, off, true);
  dv.setUint32(14, 40, true);
  dv.setInt32(18, width, true);
  dv.setInt32(22, picks, true);
  dv.setUint16(26, 1, true);
  dv.setUint16(28, 1, true);
  out.set([0, 0, 0, 0, 255, 255, 255, 0], 54);
  for (let p = 0; p < picks; p++) for (let k = 0; k < width / 8; k++) out[off + p * stride + k] = fill(p, k);
  return out;
}

test('a 960 and a 1056 BMP read as their jacquard, with no feeders', () => {
  for (const w of [960, 1056]) {
    // hook 13 woven on every pick, hook w woven on pick 3 only
    const b = bmpOf(w, 6, (p, k) => (k === 1 ? 0xf7 : k === w / 8 - 1 && p === 2 ? 0xfe : 0xff));
    const d = readDesign(b, 'x.bmp');
    assert.equal(d.width, w);
    assert.equal(d.jacquard, w);
    assert.equal(d.rows.length, 6 * (w / 8));
    const s = summarize(d);
    assert.equal(s.jacquard, w);
    assert.deepEqual(s.feeders, []);
    assert.equal(s.firstHook, 13);
    assert.equal(s.lastHook, w);
    assert.equal(s.picks, 6);
    const back = readDesign(writeBmp(d), 'y.bmp');
    assert.deepEqual(back.rows, d.rows);
    assert.equal(back.width, w);
    assert.equal(previewPixels(d, { step: 4 }).w, w / 4);
    assert.throws(() => writeEp(d, 'X'), (e) => e.code === 'no-ep' && e.detail === w);
  }
});

test('a 1440 BMP is the 1408 jacquard', () => {
  const d = readDesign(readFileSync(new URL('./fixtures/loom.bmp', import.meta.url)), 'loom.bmp');
  assert.equal(d.jacquard, 1408);
  assert.equal(summarize(d).jacquard, 1408);
});

test('an EP that is not for 1408 hooks is kept as it is', () => {
  const ep = new Uint8Array(2 * 4096 + 1024);
  ep[0] = 2;
  ep[3] = 50; // 50 picks
  ep.set([68, 49, 50], 6);
  ep[32] = 960 & 0xff;
  ep[33] = 960 >> 8;
  assert.equal(kindOf(ep, 'D12'), 'ep');
  const d = readDesign(ep, 'D12');
  assert.equal(d.raw, true);
  assert.equal(d.picks, 50);
  assert.equal(d.jacquard, 960);
  assert.equal(d.rows, null);
  const s = summarize(d);
  assert.equal(s.raw, true);
  assert.equal(s.picks, 50);
  // an EP whose header doesn't say: picked on upload
  ep[32] = 0;
  ep[33] = 0;
  const e = readDesign(ep, 'D12.EP');
  assert.equal(e.raw, true);
  assert.equal(e.jacquard, 0);
});
