// The new hook layout for 960 jacquards (Dec 16, 2026, from the owner's diary pages, tested on the
// loom with ch1 and ch2). Each side of the machine has 12 machine hooks. Left side:
//   1      over-pick (old hook 11, 2 picks on, 2 off)
//   2, 3   empty (kept for a later machine upgrade)
//   11     5-pick signal (old hook 959)
//   12, 60, 36, 84   frame (old hooks 1, 2, 3, 4)
//   24, 72, 48, 96   frame (old hooks 6, 7, 8, 9)
// Right side (owner, Dec 16, 4 PM): frame at left + 864 (876, 924, 900, 948 from old 949-952; 888,
// 936, 912, 960 from old 954-957); over-pick 949, empty 950 and 951, signal 959.
// The 936 design hooks of the old file (old 13 to 948) fill every other hook, in the same order.
// Old hooks 5, 10, 12 and 960 are not used. The right side's frame comes from the old right side
// (old hook + 948). The picks are not changed: only hooks move.
// End of the saree (owner, Dec 17): the same 5-pick signal on hooks 11 and 959 on the last 5 picks.
//
// rows: picks × 120 bytes, hook 1 the highest bit of the first byte, a 1 bit is WHITE (not woven).

const W = 960;
const PER = W / 8;
const RIGHT = 864;
// new position -> old hook, left side (the right side takes old + 948 for the frame).
const FRAME = { 12: 1, 60: 2, 36: 3, 84: 4, 24: 6, 72: 7, 48: 8, 96: 9 };
// [left, right] hooks; the over-pick comes from old hook 11 and the signal from old 959 on both sides.
const OVERPICK = [1, 949];
const SIGNAL = [11, 959];
const EMPTY = [2, 3, 950, 951];
// The signal at the end of the saree: the last END_SIGNAL picks.
export const END_SIGNAL = 5;

// What each hook of the new layout is, 1-based: 'overpick' | 'signal' | 'frame' | 'empty' | 'design'.
export const NEW_960_KIND = (() => {
  const k = new Array(W + 1).fill('design');
  k[0] = '';
  for (const side of [0, RIGHT]) for (const p of Object.keys(FRAME)) k[Number(p) + side] = 'frame';
  for (const h of OVERPICK) k[h] = 'overpick';
  for (const h of SIGNAL) k[h] = 'signal';
  for (const h of EMPTY) k[h] = 'empty';
  return k;
})();

// new hook -> old hook (0 = empty), 1-based.
const SOURCE = (() => {
  const src = new Array(W + 1).fill(0);
  for (const side of [0, RIGHT]) for (const [p, old] of Object.entries(FRAME)) src[Number(p) + side] = side ? old + 948 : old;
  for (const h of OVERPICK) src[h] = 11;
  for (const h of SIGNAL) src[h] = 959;
  let old = 13;
  for (let h = 1; h <= W; h++) if (NEW_960_KIND[h] === 'design') src[h] = old++;
  if (old !== 949) throw new Error('hook layout: ' + (old - 13) + ' design hooks');
  return src;
})();

const woven = (rows, p, h) => !((rows[p * PER + ((h - 1) >> 3)] >> (7 - ((h - 1) & 7))) & 1);
function column(rows, picks, h) {
  const c = new Uint8Array(picks);
  for (let p = 0; p < picks; p++) c[p] = woven(rows, p, h) ? 1 : 0;
  return c;
}
const same = (a, b) => a.every((x, i) => x === b[i]);
const count = (c) => c.reduce((s, x) => s + x, 0);

// Checks that a design has the old 960 layout (as ch1 and ch2 have it). Returns { ok, problems },
// each problem a sentence a person reads.
export function checkOld960(design) {
  const problems = [];
  if (!design || design.raw || design.width !== W) return { ok: false, problems: ['Only a 960 jacquard BMP can be changed to the new hook layout.'] };
  const { rows, picks } = design;
  const col = (h) => column(rows, picks, h);
  const c = {};
  for (const h of [1, 2, 3, 4, 6, 7, 8, 9, 11, 949, 950, 951, 952, 954, 955, 956, 957, 959]) c[h] = col(h);
  if (!count(c[2]) && !count(c[3])) return { ok: false, problems: ['Hooks 2 and 3 are empty, so this file looks already changed to the new layout.'] };
  {
    if (!(same(c[1], c[2]) && same(c[1], c[3]) && same(c[1], c[4]))) problems.push('Old hooks 1 to 4 should weave the same frame, and they don’t.');
    if (!(same(c[6], c[7]) && same(c[6], c[8]) && same(c[6], c[9]))) problems.push('Old hooks 6 to 9 should weave the same frame, and they don’t.');
    if (!(same(c[949], c[950]) && same(c[949], c[951]) && same(c[949], c[952]))) problems.push('Old hooks 949 to 952 should weave the same frame, and they don’t.');
    if (!(same(c[954], c[955]) && same(c[954], c[956]) && same(c[954], c[957]))) problems.push('Old hooks 954 to 957 should weave the same frame, and they don’t.');
  }
  if (!count(c[11])) problems.push('Old hook 11 (the over-pick) is empty.');
  const sig = count(c[959]);
  if (!sig || sig > picks * 0.02) problems.push('Old hook 959 doesn’t look like the 5-pick signal.');
  return { ok: !problems.length, problems };
}

// The same design with its hooks moved to the new layout: same picks, a 960 jacquard BMP, with the
// 5-pick signal added on the last picks (the end of the saree).
export function toNew960(design) {
  const { rows, picks } = design;
  const out = new Uint8Array(picks * PER).fill(0xff); // all white
  for (let h = 1; h <= W; h++) {
    const old = SOURCE[h];
    if (!old) continue;
    const ob = (old - 1) >> 3;
    const om = 1 << (7 - ((old - 1) & 7));
    const nb = (h - 1) >> 3;
    const nm = 1 << (7 - ((h - 1) & 7));
    for (let p = 0; p < picks; p++) if (!(rows[p * PER + ob] & om)) out[p * PER + nb] &= ~nm;
  }
  for (const h of SIGNAL) {
    const nb = (h - 1) >> 3;
    const nm = 1 << (7 - ((h - 1) & 7));
    for (let p = Math.max(0, picks - END_SIGNAL); p < picks; p++) out[p * PER + nb] &= ~nm;
  }
  return { picks, rows: out, width: W, jacquard: 960 };
}

// Colours for the preview of a new-layout file: woven / not woven for each kind of machine hook.
export const LAYOUT_COLOURS = {
  frame: [[220, 30, 30], [250, 200, 200]],
  overpick: [[30, 90, 230], [190, 210, 250]],
  signal: [[20, 150, 60], [190, 235, 200]],
  empty: [[245, 200, 0], [255, 240, 170]],
};

// hookColours for previewPixels: the machine hooks of the new layout in their colours.
export function newLayoutColours() {
  const out = new Array(W).fill(null);
  for (let h = 1; h <= W; h++) if (LAYOUT_COLOURS[NEW_960_KIND[h]]) out[h - 1] = LAYOUT_COLOURS[NEW_960_KIND[h]];
  return out;
}
export const NEW_LAYOUT = 'new960';

// Whether a 960 BMP already has the new layout: hooks 2, 3, 950 and 951 empty, and the over-pick
// (1, 949) and the signal (11, 959) used. Used to mark an uploaded file; the person can change it.
export function looksNew960(design) {
  if (!design || design.raw || design.width !== W) return false;
  const { rows, picks } = design;
  const n = (h) => count(column(rows, picks, h));
  if (EMPTY.some((h) => n(h))) return false;
  const sig = n(SIGNAL[0]);
  return n(OVERPICK[0]) > 0 && sig > 0 && sig <= picks * 0.02 + END_SIGNAL;
}
