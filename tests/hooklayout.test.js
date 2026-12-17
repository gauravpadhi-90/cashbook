// The 960 new hook layout (src/lib/hookLayout.js). The real files ch1 and ch2 were changed with the
// same map and woven on the loom on Dec 16, 2026; here a small made-up file checks the map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkOld960, toNew960, looksNew960, NEW_960_KIND, newLayoutColours } from '../src/lib/hookLayout.js';
import { writeBmp, readBmp } from '../src/lib/loomfile.js';

const PER = 120;
const on = (rows, p, h) => { rows[p * PER + ((h - 1) >> 3)] &= ~(1 << (7 - ((h - 1) & 7))); };
const woven = (d, p, h) => !((d.rows[p * PER + ((h - 1) >> 3)] >> (7 - ((h - 1) & 7))) & 1);

// An old-layout file: frame 1-4 and 6-9 (and 949-952, 954-957) every other pick, over-pick on 11,
// signal on 959 for 5 picks, and design hook h woven on pick (h mod 400).
function oldFile(picks = 400) {
  const rows = new Uint8Array(picks * PER).fill(0xff);
  for (let p = 0; p < picks; p++) {
    if (p % 2 === 0) for (const h of [1, 2, 3, 4, 949, 950, 951, 952]) on(rows, p, h);
    if (p % 2 === 1) for (const h of [6, 7, 8, 9, 954, 955, 956, 957]) on(rows, p, h);
    if (p % 4 < 2) on(rows, p, 11);
    if (p >= 100 && p < 105) on(rows, p, 959);
  }
  for (let h = 13; h <= 948; h++) on(rows, h % picks, h);
  return { picks, rows, width: 960, jacquard: 960 };
}

test('the new layout has 12 machine hooks a side and 936 design hooks', () => {
  const kinds = NEW_960_KIND.slice(1);
  assert.equal(kinds.filter((k) => k === 'design').length, 936);
  assert.equal(kinds.filter((k) => k === 'frame').length, 16);
  assert.deepEqual([1, 2, 3, 11, 12, 876, 948, 949, 950, 951, 959, 960].map((h) => NEW_960_KIND[h]), ['overpick', 'empty', 'empty', 'signal', 'frame', 'frame', 'frame', 'overpick', 'empty', 'empty', 'signal', 'frame']);
  assert.deepEqual([865, 866, 867, 875, 952, 958].map((h) => NEW_960_KIND[h]), ['design', 'design', 'design', 'design', 'design', 'design']);
  assert.equal(newLayoutColours().filter(Boolean).length, 24);
});

test('an old file is changed: hooks move, picks stay', () => {
  const d = oldFile();
  assert.deepEqual(checkOld960(d), { ok: true, problems: [] });
  const n = toNew960(d);
  assert.equal(n.picks, d.picks);
  for (let p = 0; p < 10; p++) {
    assert.equal(woven(n, p, 1), woven(d, p, 11)); // over-pick
    assert.equal(woven(n, p, 949), woven(d, p, 11));
    assert.equal(woven(n, p, 12), woven(d, p, 1)); // frame 1
    assert.equal(woven(n, p, 24), woven(d, p, 6)); // frame 6
    assert.equal(woven(n, p, 876), woven(d, p, 949)); // right frame 1
    assert.equal(woven(n, p, 2), false);
  }
  assert.ok(woven(n, 100, 11) && woven(n, 104, 959) && !woven(n, 105, 11)); // signal
  // The end of the saree: the same signal on the last 5 picks, and not before them.
  for (let p = d.picks - 5; p < d.picks; p++) assert.ok(woven(n, p, 11) && woven(n, p, 959));
  assert.ok(!woven(n, d.picks - 6, 11) && !woven(n, d.picks - 6, 959));
  // The first design hook is old 13 at new 4; the last is old 948 at new 958 (959 signal, 960 frame).
  assert.ok(woven(n, 13, 4) && woven(n, 948 % 400, 958) && NEW_960_KIND[960] === 'frame');
  // Saved and read back as a BMP, it is the same.
  assert.deepEqual(readBmp(writeBmp(n)).rows, n.rows);
  assert.ok(looksNew960(n));
  assert.ok(!looksNew960(d));
});

test('a file already changed, or not an old 960 file, is refused', () => {
  const n = toNew960(oldFile());
  assert.equal(checkOld960(n).ok, false);
  assert.match(checkOld960(n).problems[0], /already changed/);
  assert.equal(checkOld960({ picks: 1, rows: new Uint8Array(180), width: 1440 }).ok, false);
  const bad = oldFile();
  on(bad.rows, 1, 2); // hooks 1-4 no longer the same
  assert.equal(checkOld960(bad).ok, false);
});

test('a 960 BMP is written black and white, as the 960 loom reads it', () => {
  const b = writeBmp(toNew960(oldFile(8)));
  assert.deepEqual([...b.slice(54, 62)], [0, 0, 0, 0, 255, 255, 255, 0]);
  assert.equal(new DataView(b.buffer).getInt32(18, true), 960);
  assert.equal(new DataView(b.buffer).getUint16(28, true), 1); // 1 bit a pixel
});
