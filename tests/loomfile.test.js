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
