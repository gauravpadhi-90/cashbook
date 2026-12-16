// Jacquard loom design files: a monochrome BMP (the picture of the saree) and the EP file the loom's
// controller reads from the pendrive. Both hold the same thing: one row of hooks for every pick.
// Here a design is { picks, rows, width, jacquard } where rows is one Uint8Array of
// picks × width/8 bytes, pick 1 first; in each row hook 1 is the highest bit of the first byte and a
// 1 bit is WHITE (not woven), a 0 bit is woven.
//
// Three jacquards: 1408 (a 1440-wide BMP: 1408 hooks + 32 control hooks, selectors 1-8, and the EP
// below), 1056 and 960 (BMPs as wide as the jacquard). Only the 1408 EP layout is known, so a 960
// or 1056 EP is kept as it is (raw: picks from its header, no picture) and a 960 or 1056 BMP can't
// be turned into an EP yet. A design without width is a 1408 one (1440 wide).
//
// Written from the BMP Shifter's Python (bmp_shifter.py and bmp_ep.py), whose EP was checked byte
// for byte against Texcelle: an EP read here and written back comes out the same file.

export const HOOKS = 1440;
export const PER_PICK = HOOKS / 8; // 180 bytes
const HEADER = 80;
const BLOCK = 4096;
export const FEEDERS = 8;

// BMP width -> jacquard, and back.
export const JACQUARDS = [960, 1056, 1408];
const WIDTH_JACQUARD = { 960: 960, 1056: 1056, 1440: 1408 };
export const widthOf = (jacquard) => (Number(jacquard) === 1408 || !jacquard ? HOOKS : Number(jacquard));
export const jacquardOf = (design) => (design && design.jacquard) || WIDTH_JACQUARD[(design && design.width) || HOOKS] || 1408;
// Only the 1408 jacquard has weft selectors (hooks 1-8) and a known EP.
export const hasFeeders = (design) => jacquardOf(design) === 1408;
const perPick = (design) => ((design && design.width) || HOOKS) / 8;

// One clear colour for each weft feeder (the selector hooks 1-8), as in the BMP Shifter.
export const FEEDER_COLOURS = {
  1: '#E6B800',
  2: '#FF7F00',
  3: '#00A0E9',
  4: '#7FD13B',
  5: '#138A3F',
  6: '#E91E8C',
  7: '#1F3FD8',
  8: '#E02020',
  0: '#808080',
};

export class LoomFileError extends Error {
  constructor(code, detail) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

const REV = new Uint8Array(256);
const INVREV = new Uint8Array(256);
for (let b = 0; b < 256; b++) {
  let r = 0;
  for (let k = 0; k < 8; k++) if (b & (1 << k)) r |= 1 << (7 - k);
  REV[b] = r;
}
for (let b = 0; b < 256; b++) INVREV[b] = REV[b ^ 0xff];

const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u24 = (d, o) => d[o] | (d[o + 1] << 8) | (d[o + 2] << 16);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const i32 = (d, o) => d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24);

function bytesOf(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new LoomFileError('bad-file');
}

// 'bmp' | 'ep' | '' from the first bytes (and the name, for an EP).
export function kindOf(input, name = '') {
  const d = bytesOf(input);
  if (d.length > 2 && d[0] === 0x42 && d[1] === 0x4d) return 'bmp';
  if (d.length >= HEADER) {
    const picks = u24(d, 3);
    if (picks > 0 && d.length >= HEADER + picks * PER_PICK && u16(d, 32) === 1408) return 'ep';
    if (/\.ep$/i.test(name) && picks > 0) return 'ep';
    const h = u16(d, 32);
    if ((h === 960 || h === 1056) && picks > 0 && u24(d, 0) > 0 && u24(d, 0) * BLOCK <= d.length) return 'ep';
  }
  return '';
}

// ---- BMP ----

// A 1-bit or 8-bit uncompressed BMP, 960, 1056 or 1440 wide. Rows in stored order (pick 1 first), as the BMP
// Shifter reads them. The white palette colour is "not woven"; every other colour is woven.
export function readBmp(input) {
  const d = bytesOf(input);
  if (d.length < 54 || d[0] !== 0x42 || d[1] !== 0x4d) throw new LoomFileError('not-bmp');
  const off = u32(d, 10);
  const width = i32(d, 18);
  const height = Math.abs(i32(d, 22));
  const bpp = u16(d, 28);
  const comp = u32(d, 30);
  if (comp !== 0) throw new LoomFileError('bmp-compressed');
  if (!WIDTH_JACQUARD[width]) throw new LoomFileError('bmp-width', width);
  const PER_PICK = width / 8;
  if (!height) throw new LoomFileError('bmp-empty');
  const pal = 14 + u32(d, 14);
  const whiteIndex = () => {
    for (let i = 0; i < Math.floor((off - pal) / 4); i++) {
      const b = d[pal + i * 4];
      const g = d[pal + i * 4 + 1];
      const r = d[pal + i * 4 + 2];
      if (r === 255 && g === 255 && b === 255) return i;
    }
    return 1;
  };
  const rows = new Uint8Array(height * PER_PICK);
  if (bpp === 1) {
    const stride = Math.floor((width + 31) / 32) * 4;
    if (d.length < off + stride * height) throw new LoomFileError('bmp-short');
    // Palette 1 white (Texcelle and the BMP Shifter): the bits as they are. Palette 0 white: turned over.
    const flip = whiteIndex() === 0 ? 0xff : 0;
    for (let i = 0; i < height; i++) {
      const s = off + i * stride;
      for (let k = 0; k < PER_PICK; k++) rows[i * PER_PICK + k] = d[s + k] ^ flip;
    }
  } else if (bpp === 8) {
    const white = whiteIndex();
    const stride = Math.floor((width + 3) / 4) * 4;
    if (d.length < off + stride * (height - 1) + width) throw new LoomFileError('bmp-short');
    for (let i = 0; i < height; i++) {
      const s = off + i * stride;
      for (let k = 0; k < PER_PICK; k++) {
        let v = 0;
        for (let j = 0; j < 8; j++) v = (v << 1) | (d[s + k * 8 + j] === white ? 1 : 0);
        rows[i * PER_PICK + k] = v;
      }
    }
  } else {
    throw new LoomFileError('bmp-bits', bpp);
  }
  return { picks: height, rows, width, jacquard: WIDTH_JACQUARD[width] };
}

// A 1-bit monochrome BMP in pick order: palette 0 = woven (red), 1 = white, as the BMP Shifter writes.
// A 960 file is written black and white at 4323 pixels a metre, as the owner's files that the 960
// loom reads from the pendrive (Dec 16, 2026).
export function writeBmp(design) {
  const h = design.picks;
  const w = design.width || HOOKS;
  const mono = w === 960;
  const PER_PICK = w / 8;
  const stride = Math.floor((w + 31) / 32) * 4;
  const off = 14 + 40 + 8;
  const size = off + stride * h;
  const out = new Uint8Array(size);
  const dv = new DataView(out.buffer);
  out[0] = 0x42;
  out[1] = 0x4d;
  dv.setUint32(2, size, true);
  dv.setUint32(10, off, true);
  dv.setUint32(14, 40, true);
  dv.setInt32(18, w, true);
  dv.setInt32(22, h, true);
  dv.setUint16(26, 1, true);
  dv.setUint16(28, 1, true);
  dv.setUint32(30, 0, true);
  dv.setUint32(34, stride * h, true);
  dv.setInt32(38, mono ? 4323 : 3780, true);
  dv.setInt32(42, mono ? 4323 : 3780, true);
  dv.setUint32(46, 2, true);
  dv.setUint32(50, mono ? 2 : 0, true);
  out.set(mono ? [0, 0, 0, 0, 255, 255, 255, 0] : [0, 0, 255, 0, 255, 255, 255, 0], off - 8);
  for (let i = 0; i < h; i++) out.set(design.rows.subarray(i * PER_PICK, (i + 1) * PER_PICK), off + i * stride);
  return out;
}

// ---- EP ----

// Eight characters, capital letters and digits, as the loom wants the name.
export function loomName(text, fallback = 'DESIGN') {
  const n = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return (n || fallback).slice(0, 8);
}

export function epDetails(input) {
  const d = bytesOf(input);
  if (d.length < HEADER) throw new LoomFileError('ep-short');
  const picks = u24(d, 3);
  if (picks <= 0) throw new LoomFileError('not-ep');
  let name = '';
  for (let i = 6; i < 14; i++) name += String.fromCharCode(d[i]).replace(/[^ -~]/g, '');
  const hooks = u16(d, 32);
  if (hooks === 1408 && d.length < HEADER + picks * PER_PICK) throw new LoomFileError('ep-short');
  // Read in full only when it is a 1408 EP that holds all its picks; any other EP is kept as it is.
  const full = hooks === 1408 && d.length >= HEADER + picks * PER_PICK;
  return { name: name.trim(), picks, hooks, bytes: d.length, full, jacquard: full ? 1408 : hooks === 960 || hooks === 1056 ? hooks : 0 };
}

export function readEp(input) {
  const d = bytesOf(input);
  const info = epDetails(d);
  if (!info.full) return { picks: info.picks, rows: null, raw: true, name: info.name, jacquard: info.jacquard };
  const n = info.picks;
  const rows = new Uint8Array(n * PER_PICK);
  const b = new Uint8Array(PER_PICK);
  for (let p = 0; p < n; p++) {
    const here = HEADER + p * PER_PICK;
    b.set(d.subarray(here, here + 134), 42);
    // A pick's other 46 bytes travel in the record before it; the first pick's are in the header.
    const t = p === 0 ? 34 : here - PER_PICK + 134;
    b.set(d.subarray(t, t + 4), 176);
    b.set(d.subarray(t + 4, t + 46), 0);
    for (let k = 0; k < PER_PICK; k++) rows[p * PER_PICK + k] = INVREV[b[k]];
  }
  return { picks: n, rows, name: info.name, width: HOOKS, jacquard: 1408 };
}

// The EP exactly as Texcelle writes it.
export function writeEp(design, name) {
  const n = design.picks;
  if (!n) throw new LoomFileError('bmp-empty');
  if (!design.rows || perPick(design) !== PER_PICK) throw new LoomFileError('no-ep', jacquardOf(design));
  const B = new Uint8Array(n * PER_PICK);
  for (let i = 0; i < B.length; i++) B[i] = INVREV[design.rows[i]];
  const row = (p) => B.subarray(p * PER_PICK, (p + 1) * PER_PICK);
  const end = HEADER + n * PER_PICK;
  const K = Math.ceil(end / BLOCK);
  const out = new Uint8Array(K * BLOCK + 1024);
  out.fill(0xff, 0, K * BLOCK + 2);
  out.fill(0, 0, HEADER);
  out[0] = K & 0xff;
  out[1] = (K >> 8) & 0xff;
  out[2] = (K >> 16) & 0xff;
  out[3] = n & 0xff;
  out[4] = (n >> 8) & 0xff;
  out[5] = (n >> 16) & 0xff;
  const nm = loomName(name).padEnd(8, ' ');
  for (let i = 0; i < 8; i++) out[6 + i] = nm.charCodeAt(i);
  out[14] = 0;
  out[15] = 4;
  out[31] = 0x0a;
  out[32] = 1408 & 0xff;
  out[33] = 1408 >> 8;
  const putTail = (b, at) => {
    out.set(b.subarray(176, 180), at);
    out.set(b.subarray(0, 42), at + 4);
  };
  putTail(row(0), 34);
  for (let p = 0; p < n; p++) {
    const at = HEADER + p * PER_PICK;
    out.set(row(p).subarray(42, 176), at);
    if (p < n - 1) putTail(row(p + 1), at + 134);
    // the last pick's tail stays 46 × 0xFF
  }
  // after the blocks: FF FF and 1022 zeros (already zero)
  return out;
}

// ---- What a design holds ----

// Reads a BMP or an EP. kind: 'bmp' | 'ep'.
export function readDesign(input, name = '') {
  const kind = kindOf(input, name);
  if (kind === 'bmp') return { kind, ...readBmp(input) };
  if (kind === 'ep') return { kind, ...readEp(input) };
  throw new LoomFileError('unknown-file');
}

// Which feeder (selector hook 1-8) is woven on pick p, 0 = none.
export function feederOf(rows, p, per = PER_PICK) {
  const sel = rows[p * per];
  for (let f = 1; f <= FEEDERS; f++) if (!((sel >> (8 - f)) & 1)) return f;
  return 0;
}

// The first and last woven hook (1-1440) over the whole design, and the hooks between them.
function hookSpan(rows, picks, PER_PICK = 180) {
  let first = PER_PICK * 8 + 1;
  let last = 0;
  for (let k = 0; k < PER_PICK; k++) {
    let any = 0;
    for (let p = 0; p < picks; p++) any |= ~rows[p * PER_PICK + k] & 0xff;
    if (!any) continue;
    for (let j = 0; j < 8; j++) {
      if (any & (0x80 >> j)) {
        const h = k * 8 + j + 1;
        if (h < first) first = h;
        if (h > last) last = h;
      }
    }
  }
  return last ? { first, last } : null;
}

// The smallest repeat (in picks) that the whole design is made of; the picks when it never repeats.
export function repeatOf(rows, picks, PER_PICK = 180) {
  const same = (a, b) => {
    for (let k = 0; k < PER_PICK; k++) if (rows[a * PER_PICK + k] !== rows[b * PER_PICK + k]) return false;
    return true;
  };
  for (let r = 1; r <= picks / 2; r++) {
    if (picks % r) continue;
    let ok = true;
    for (let p = r; p < picks && ok; p++) ok = same(p, p - r);
    if (ok) return r;
  }
  return picks;
}

// What the app shows of a design file: picks, hooks used, repeat, the feeders used with their picks.
export function summarize(design) {
  const { picks, rows } = design;
  const jacquard = jacquardOf(design);
  if (!rows) return { picks, hooks: 0, firstHook: 0, lastHook: 0, repeat: 0, feeders: [], feederPicks: {}, jacquard, raw: true };
  const per = perPick(design);
  const count = {};
  const feeds = hasFeeders(design);
  for (let p = 0; p < picks; p++) {
    const f = feeds ? feederOf(rows, p, per) : 0;
    count[f] = (count[f] || 0) + 1;
  }
  const feeders = Object.keys(count)
    .map(Number)
    .filter((f) => f > 0)
    .sort((a, b) => a - b);
  const span = hookSpan(rows, picks, per);
  return {
    picks,
    hooks: span ? span.last - span.first + 1 : 0,
    firstHook: span ? span.first : 0,
    lastHook: span ? span.last : 0,
    repeat: repeatOf(rows, picks, per),
    feeders, // e.g. [1, 3, 5]
    feederPicks: count, // { 1: 1200, 3: 800, 0: 4 }
    jacquard,
  };
}

// For a small picture: every n-th pick, so a long saree fits. Returns { w, h, px } where px is RGBA
// (Uint8ClampedArray). colour: woven hooks in their feeder's colour, else black. White = not woven.
// hookColours: for some hooks (index hook - 1) a pair [woven, not woven] of [r, g, b], e.g. the
// machine hooks of the 960 new layout.
export function previewPixels(design, { maxRows = 1600, colour = true, step = 1, hookColours = null } = {}) {
  const { picks, rows } = design;
  const PER_PICK = perPick(design);
  const feeds = colour && hasFeeders(design);
  const every = Math.max(1, Math.ceil(picks / maxRows));
  const h = Math.ceil(picks / every);
  const w = Math.ceil((PER_PICK * 8) / step);
  const px = new Uint8ClampedArray(w * h * 4);
  const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const cols = {};
  for (const f of Object.keys(FEEDER_COLOURS)) cols[f] = hex(FEEDER_COLOURS[f]);
  for (let y = 0; y < h; y++) {
    const p = y * every;
    const c = feeds ? cols[feederOf(rows, p, PER_PICK)] : [0, 0, 0];
    for (let x = 0; x < w; x++) {
      const hook = x * step;
      const woven = !((rows[p * PER_PICK + (hook >> 3)] >> (7 - (hook & 7))) & 1);
      const i = (y * w + x) * 4;
      const hc = hookColours && hookColours[hook];
      if (hc) {
        const c2 = hc[woven ? 0 : 1];
        px[i] = c2[0];
        px[i + 1] = c2[1];
        px[i + 2] = c2[2];
      } else if (woven) {
        px[i] = c[0];
        px[i + 1] = c[1];
        px[i + 2] = c[2];
      } else {
        px[i] = px[i + 1] = px[i + 2] = 255;
      }
      px[i + 3] = 255;
    }
  }
  return { w, h, px, every };
}

// The words for a file that can't be read.
export function loomFileError(e) {
  const code = (e && e.code) || '';
  const d = e && e.detail;
  if (code === 'bmp-width') return `The BMP is ${d} hooks wide. It must be 960, 1056 or 1440 (the 1408 jacquard).`;
  if (code === 'no-ep') return `An EP can't be made from a ${d} jacquard BMP yet. Upload the EP file for this design.`;
  if (code === 'bmp-compressed') return 'The BMP is compressed. Save it uncompressed.';
  if (code === 'bmp-bits') return `The BMP has ${d} bits per pixel. Save it as monochrome (1 bit) or 256 colours (8 bit).`;
  if (code === 'bmp-short' || code === 'ep-short') return 'The file is cut short.';
  if (code === 'not-ep') return "This doesn't look like an EP file.";
  return 'Pick a full saree BMP (960, 1056 or 1440 hooks wide) or an EP file.';
}
