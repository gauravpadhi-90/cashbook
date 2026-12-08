// Reads the files banks give for a statement, on the phone, without sending them anywhere:
// old Excel (.xls), Excel (.xlsx), Excel 2003 XML, an HTML table saved as .xls, CSV or other text.
// Each comes back as grids: [{ name, rows: [[cell, ...], ...] }]. A cell is text, a number, or a
// date as 'YYYY-MM-DD' (Excel dates are turned into dates here, using the cell's format).
import { unzipSync, strFromU8 } from 'fflate';

const td = (enc) => new TextDecoder(enc, { fatal: false });

export function bytesToText(b) {
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return td('utf-16le').decode(b.subarray(2));
  if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) return td('utf-16be').decode(b.subarray(2));
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return td('utf-8').decode(b.subarray(3));
  const s = td('utf-8').decode(b);
  // Text that isn't UTF-8 (old Windows files) shows replacement marks: read it as Windows-1252.
  return s.includes('\ufffd') ? td('windows-1252').decode(b) : s;
}

// What kind of file this is, from its first bytes (the name only helps for pictures).
export function sniff(b, name = '') {
  if (b.length >= 4 && b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) return 'xls';
  if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) return 'xlsx';
  if (b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image';
  const head = bytesToText(b.subarray(0, 4096)).replace(/^\s+/, '').slice(0, 4000).toLowerCase();
  if (head.includes('%pdf-')) return 'pdf';
  if (/\.(png|jpe?g|heic|heif|webp|gif)$/i.test(name)) return 'image';
  if (head.startsWith('<')) {
    if (head.includes('urn:schemas-microsoft-com:office:spreadsheet') && /<(ss:)?workbook\b/.test(head)) return 'xml';
    if (/<(html|table|tr|body|div|meta|!doctype)\b/.test(head)) return 'html';
  }
  return 'text';
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function unescapeXml(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    const v = ENT[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}
const tagText = (s) => unescapeXml(String(s).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
const attr = (s, name) => {
  const m = String(s).match(new RegExp('(?:^|\\s)' + name + '\\s*=\\s*("([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i'));
  return m ? m[2] ?? m[3] ?? m[4] : null;
};

// ---- Excel dates ----

const DAY = 86400000;
export function serialToDate(n, date1904 = false) {
  if (!Number.isFinite(n)) return null;
  const base = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const d = new Date(base + Math.floor(n + 1e-7) * DAY);
  return d.toISOString().slice(0, 10);
}

const BUILTIN_DATES = new Set([14, 15, 16, 17, 22, 27, 28, 29, 30, 31, 34, 35, 36, 50, 51, 52, 53, 54, 57, 58]);
export function isDateFormat(id, code) {
  if (BUILTIN_DATES.has(Number(id))) return true;
  if (!code) return false;
  const c = String(code).replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, '').replace(/\\./g, '').replace(/_./g, '');
  return /[dy]/i.test(c);
}

// ---- Old Excel (.xls): a Compound File with a BIFF8 "Workbook" stream ----

const END = 0xfffffffa;

function readCfb(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u16 = (o) => dv.getUint16(o, true);
  const u32 = (o) => (o + 4 <= b.length ? dv.getUint32(o, true) : 0xfffffffe);
  const ss = 1 << u16(30);
  const mss = 1 << u16(32);
  if (ss !== 512 && ss !== 4096) throw new Error('This Excel file is damaged.');
  const nFat = u32(44);
  const firstDir = u32(48);
  const cutoff = u32(56) || 4096;
  const firstMini = u32(60);
  const firstDifat = u32(68);
  const off = (id) => (id + 1) * ss;

  const fatSecs = [];
  for (let i = 0; i < 109 && fatSecs.length < nFat; i++) {
    const v = u32(76 + i * 4);
    if (v < END) fatSecs.push(v);
  }
  for (let d = firstDifat, guard = 0; d < END && fatSecs.length < nFat && guard < 50000; guard++) {
    const o = off(d);
    for (let i = 0; i < ss / 4 - 1 && fatSecs.length < nFat; i++) {
      const v = u32(o + i * 4);
      if (v < END) fatSecs.push(v);
    }
    d = u32(o + ss - 4);
  }
  const per = ss / 4;
  const fat = new Uint32Array(fatSecs.length * per);
  fatSecs.forEach((s, i) => {
    for (let j = 0; j < per; j++) fat[i * per + j] = u32(off(s) + j * 4);
  });
  const chain = (start, table) => {
    const ids = [];
    const seen = new Set();
    for (let s = start; s < END && s < table.length && !seen.has(s); s = table[s]) {
      seen.add(s);
      ids.push(s);
    }
    return ids;
  };
  const readChain = (start, size) => {
    const ids = chain(start, fat);
    const out = new Uint8Array(ids.length * ss);
    ids.forEach((s, i) => out.set(b.subarray(off(s), Math.min(b.length, off(s) + ss)), i * ss));
    return size == null ? out : out.subarray(0, Math.min(size, out.length));
  };

  const dir = readChain(firstDir);
  const ddv = new DataView(dir.buffer, dir.byteOffset, dir.byteLength);
  const entries = [];
  for (let o = 0; o + 128 <= dir.length; o += 128) {
    const type = dir[o + 66];
    if (!type) continue;
    const nl = Math.min(64, ddv.getUint16(o + 64, true));
    let name = '';
    for (let i = 0; i + 1 < nl - 1; i += 2) {
      const c = ddv.getUint16(o + i, true);
      if (!c) break;
      name += String.fromCharCode(c);
    }
    entries.push({ name, type, start: ddv.getUint32(o + 116, true), size: ddv.getUint32(o + 120, true) });
  }
  const root = entries.find((e) => e.type === 5);
  const miniStream = root ? readChain(root.start, root.size) : new Uint8Array(0);
  const miniIds = chain(firstMini, fat);
  const miniFat = new Uint32Array(miniIds.length * per);
  miniIds.forEach((s, i) => {
    for (let j = 0; j < per; j++) miniFat[i * per + j] = u32(off(s) + j * 4);
  });
  const readStream = (e) => {
    if (e.type === 2 && e.size < cutoff) {
      const ids = chain(e.start, miniFat);
      const out = new Uint8Array(ids.length * mss);
      ids.forEach((s, i) => out.set(miniStream.subarray(s * mss, (s + 1) * mss), i * mss));
      return out.subarray(0, Math.min(e.size, out.length));
    }
    return readChain(e.start, e.size);
  };
  return { entries, readStream };
}

// Reads strings that may run on into the next record (Excel's CONTINUE records).
function segReader(segs) {
  let si = 0;
  let p = 0;
  const r = {
    atEnd: () => si >= segs.length,
    roll() {
      while (si < segs.length && p >= segs[si].length) {
        si += 1;
        p = 0;
      }
    },
    byte() {
      r.roll();
      if (si >= segs.length) return 0;
      return segs[si][p++];
    },
    u16: () => r.byte() | (r.byte() << 8),
    u32: () => (r.u16() | (r.u16() << 16)) >>> 0,
    skip(n) {
      while (n > 0 && si < segs.length) {
        const avail = segs[si].length - p;
        if (avail <= 0) {
          si += 1;
          p = 0;
          continue;
        }
        const t = Math.min(n, avail);
        p += t;
        n -= t;
      }
    },
    // cch characters; at a record boundary the next record starts with a byte saying 8 or 16 bit.
    chars(cch, high) {
      let s = '';
      let left = cch;
      while (left > 0) {
        if (si >= segs.length) break;
        if (p >= segs[si].length) {
          si += 1;
          p = 0;
          if (si >= segs.length) break;
          high = segs[si][p++] & 1;
          continue;
        }
        const seg = segs[si];
        if (high) {
          const n = Math.min(left, (seg.length - p) >> 1);
          for (let i = 0; i < n; i++, p += 2) s += String.fromCharCode(seg[p] | (seg[p + 1] << 8));
          left -= n;
          if (!n) p = seg.length;
        } else {
          const n = Math.min(left, seg.length - p);
          for (let i = 0; i < n; i++) s += String.fromCharCode(seg[p++]);
          left -= n;
        }
      }
      return s;
    },
  };
  return r;
}

function uniString(d, o, cchBytes = 2) {
  // XLUnicodeString in one record: cch, flags, characters.
  const dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
  const cch = cchBytes === 1 ? d[o] : dv.getUint16(o, true);
  const flags = d[o + cchBytes];
  let p = o + cchBytes + 1;
  let runs = 0;
  let ext = 0;
  if (flags & 8) {
    runs = dv.getUint16(p, true);
    p += 2;
  }
  if (flags & 4) {
    ext = dv.getUint32(p, true);
    p += 4;
  }
  let s = '';
  if (flags & 1) for (let i = 0; i < cch && p + 1 < d.length; i++, p += 2) s += String.fromCharCode(d[p] | (d[p + 1] << 8));
  else for (let i = 0; i < cch && p < d.length; i++) s += String.fromCharCode(d[p++]);
  return { s, end: p + runs * 4 + ext };
}

function rkValue(rk) {
  let v;
  if (rk & 2) v = rk >> 2;
  else {
    const buf = new DataView(new ArrayBuffer(8));
    buf.setUint32(4, rk & 0xfffffffc, true);
    buf.setUint32(0, 0, true);
    v = buf.getFloat64(0, true);
  }
  return rk & 1 ? v / 100 : v;
}

export function readXls(bytes) {
  const cfb = readCfb(bytes);
  const wbe = cfb.entries.find((e) => e.type === 2 && /^workbook$/i.test(e.name)) || cfb.entries.find((e) => e.type === 2 && /^book$/i.test(e.name));
  if (!wbe) throw new Error('This Excel file has no sheet in it.');
  const biff5 = /^book$/i.test(wbe.name);
  const s = cfb.readStream(wbe);
  const dv = new DataView(s.buffer, s.byteOffset, s.byteLength);
  const recs = [];
  for (let o = 0; o + 4 <= s.length; ) {
    const t = dv.getUint16(o, true);
    const l = dv.getUint16(o + 2, true);
    recs.push({ t, start: o, d: s.subarray(o + 4, Math.min(s.length, o + 4 + l)) });
    o += 4 + l;
  }
  const sst = [];
  const formats = {};
  const xfFmt = [];
  const sheets = [];
  let date1904 = false;
  let i = 0;
  // Workbook globals, up to the first EOF.
  for (; i < recs.length; i++) {
    const { t, d } = recs[i];
    const rd = new DataView(d.buffer, d.byteOffset, d.byteLength);
    if (t === 0x000a) {
      i += 1;
      break;
    }
    if (t === 0x0022 && d.length >= 2) date1904 = rd.getUint16(0, true) === 1;
    else if (t === 0x041e && d.length >= 4) {
      const id = rd.getUint16(0, true);
      formats[id] = biff5 ? String.fromCharCode(...d.subarray(3, 3 + d[2])) : uniString(d, 2).s;
    } else if (t === 0x00e0 && d.length >= 4) xfFmt.push(rd.getUint16(2, true));
    else if (t === 0x0085 && d.length >= 8) {
      const pos = rd.getUint32(0, true);
      const name = biff5 ? String.fromCharCode(...d.subarray(7, 7 + d[6])) : uniString(d, 6, 1).s;
      sheets.push({ pos, name, rows: [] });
    } else if (t === 0x00fc) {
      const segs = [d];
      for (let j = i + 1; j < recs.length && recs[j].t === 0x003c; j++) segs.push(recs[j].d);
      const rr = segReader(segs);
      rr.u32();
      const unique = rr.u32();
      for (let k = 0; k < unique; k++) {
        rr.roll();
        if (rr.atEnd()) break;
        const cch = rr.u16();
        const flags = rr.byte();
        const runs = flags & 8 ? rr.u16() : 0;
        const ext = flags & 4 ? rr.u32() : 0;
        sst.push(rr.chars(cch, flags & 1));
        rr.skip(runs * 4 + ext);
      }
    }
  }
  const isDateXf = (ixfe) => {
    const f = xfFmt[ixfe];
    return f !== undefined && isDateFormat(f, formats[f]);
  };
  const byPos = new Map(sheets.map((sh) => [sh.pos, sh]));
  let cur = null;
  let lastFormula = null;
  for (; i < recs.length; i++) {
    const { t, d, start } = recs[i];
    const rd = new DataView(d.buffer, d.byteOffset, d.byteLength);
    if (t === 0x0809 || t === 0x0409 || t === 0x0209 || t === 0x0009) {
      cur = byPos.get(start) || { name: 'Sheet' + (sheets.length + 1), rows: [] };
      if (!byPos.has(start)) sheets.push(cur);
      continue;
    }
    if (!cur) continue;
    if (t === 0x000a) {
      cur = null;
      continue;
    }
    const put = (r, c, v) => {
      const rows = cur.rows;
      while (rows.length <= r) rows.push([]);
      rows[r][c] = v;
    };
    const num = (r, c, ixfe, v) => put(r, c, isDateXf(ixfe) ? serialToDate(v, date1904) : v);
    if (d.length < 6) continue;
    const r = rd.getUint16(0, true);
    const c = rd.getUint16(2, true);
    if (t === 0x00fd && d.length >= 10) put(r, c, sst[rd.getUint32(6, true)] ?? '');
    else if ((t === 0x0204 || t === 0x00d6) && d.length >= 8) put(r, c, biff5 ? String.fromCharCode(...d.subarray(8, 8 + rd.getUint16(6, true))) : uniString(d, 6).s);
    else if (t === 0x0203 && d.length >= 14) num(r, c, rd.getUint16(4, true), rd.getFloat64(6, true));
    else if (t === 0x027e && d.length >= 10) num(r, c, rd.getUint16(4, true), rkValue(rd.getUint32(6, true)));
    else if (t === 0x00bd) {
      const last = rd.getUint16(d.length - 2, true);
      for (let col = c, p = 4; col <= last && p + 6 <= d.length - 2; col++, p += 6) num(r, col, rd.getUint16(p, true), rkValue(rd.getUint32(p + 2, true)));
    } else if (t === 0x0006 && d.length >= 14) {
      const ixfe = rd.getUint16(4, true);
      if (rd.getUint16(12, true) === 0xffff) {
        lastFormula = d[6] === 0 ? { r, c } : null;
        if (d[6] === 1) put(r, c, d[8] ? 'TRUE' : 'FALSE');
      } else {
        lastFormula = null;
        num(r, c, ixfe, rd.getFloat64(6, true));
      }
    } else if (t === 0x0207 && lastFormula) {
      put(lastFormula.r, lastFormula.c, biff5 ? String.fromCharCode(...d.subarray(2, 2 + rd.getUint16(0, true))) : uniString(d, 0).s);
      lastFormula = null;
    }
  }
  return sheets.map((sh) => ({ name: sh.name, rows: sh.rows.map((row) => Array.from(row, (v) => (v === undefined ? '' : v))) }));
}

// ---- Excel (.xlsx) ----

const colIndex = (ref) => {
  const m = /^([A-Z]+)/.exec(ref || '');
  if (!m) return null;
  let n = 0;
  for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

export function readXlsx(bytes) {
  let files;
  try {
    files = unzipSync(bytes, { filter: (f) => /^xl\/|^_rels\//.test(f.name) });
  } catch (e) {
    throw new Error('This Excel file could not be opened.');
  }
  const txt = (n) => (files[n] ? strFromU8(files[n]) : '');
  const shared = [...txt('xl/sharedStrings.xml').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) =>
    [...m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => unescapeXml(t[1])).join('')
  );
  const styles = txt('xl/styles.xml');
  const numFmts = {};
  for (const m of styles.matchAll(/<numFmt\b([^>]*)\/?>/g)) numFmts[attr(m[1], 'numFmtId')] = unescapeXml(attr(m[1], 'formatCode') || '');
  const xfsBlock = (styles.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/) || [null, ''])[1];
  const xfDate = [...xfsBlock.matchAll(/<xf\b([^>]*?)(\/>|>)/g)].map((m) => {
    const id = Number(attr(m[1], 'numFmtId') || 0);
    return isDateFormat(id, numFmts[id]);
  });
  const wb = txt('xl/workbook.xml');
  const date1904 = /<workbookPr\b[^>]*date1904\s*=\s*"(1|true)"/i.test(wb);
  const rels = {};
  for (const m of txt('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b([^>]*)\/?>/g)) rels[attr(m[1], 'Id')] = attr(m[1], 'Target');
  const list = [...wb.matchAll(/<sheet\b([^>]*)\/?>/g)].map((m) => ({ name: unescapeXml(attr(m[1], 'name') || ''), rid: attr(m[1], 'r:id') }));
  const pathOf = (target) => {
    if (!target) return null;
    const t = target.replace(/^\//, '');
    return t.startsWith('xl/') ? t : 'xl/' + t;
  };
  const sheets = list.length ? list.map((s) => ({ name: s.name, path: pathOf(rels[s.rid]) })) : Object.keys(files).filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).map((p) => ({ name: p, path: p }));
  return sheets
    .filter((s) => s.path && files[s.path])
    .map((s) => {
      const xml = txt(s.path);
      const rows = [];
      let rIdx = -1;
      for (const rm of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
        const rn = Number(attr(rm[1], 'r'));
        rIdx = Number.isFinite(rn) && rn > 0 ? rn - 1 : rIdx + 1;
        const row = [];
        let cIdx = -1;
        for (const cm of (rm[2] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
          const ci = colIndex(attr(cm[1], 'r'));
          cIdx = ci === null ? cIdx + 1 : ci;
          const t = attr(cm[1], 't');
          const sIdx = Number(attr(cm[1], 's') || 0);
          const inner = cm[2] || '';
          const v = (inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/) || [null, null])[1];
          let val = '';
          if (t === 's') val = shared[Number(v)] ?? '';
          else if (t === 'inlineStr') val = [...inner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((x) => unescapeXml(x[1])).join('');
          else if (t === 'str' || t === 'e') val = v == null ? '' : unescapeXml(v);
          else if (t === 'b') val = v === '1' ? 'TRUE' : 'FALSE';
          else if (t === 'd') val = v ? String(v).slice(0, 10) : '';
          else if (v != null && v !== '') {
            const n = Number(v);
            val = Number.isFinite(n) ? (xfDate[sIdx] ? serialToDate(n, date1904) : n) : unescapeXml(v);
          }
          row[cIdx] = val;
        }
        rows[rIdx] = Array.from(row, (x) => (x === undefined ? '' : x));
      }
      return { name: s.name, rows: Array.from(rows, (x) => x || []) };
    });
}

// ---- Excel 2003 XML, HTML tables, CSV ----

export function readXml2003(text) {
  const out = [];
  for (const ws of text.matchAll(/<(?:ss:)?Worksheet\b([^>]*)>([\s\S]*?)<\/(?:ss:)?Worksheet>/gi)) {
    const rows = [];
    for (const rm of ws[2].matchAll(/<(?:ss:)?Row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:ss:)?Row>)/gi)) {
      const idx = Number(attr(rm[1], 'ss:Index'));
      if (Number.isFinite(idx) && idx > 0) while (rows.length < idx - 1) rows.push([]);
      const row = [];
      for (const cm of (rm[2] || '').matchAll(/<(?:ss:)?Cell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:ss:)?Cell>)/gi)) {
        const ci = Number(attr(cm[1], 'ss:Index'));
        if (Number.isFinite(ci) && ci > 0) while (row.length < ci - 1) row.push('');
        const dm = (cm[2] || '').match(/<(?:ss:)?Data\b([^>]*)>([\s\S]*?)<\/(?:ss:)?Data>/i);
        let v = dm ? tagText(dm[2]) : '';
        const type = dm ? attr(dm[1], 'ss:Type') : null;
        if (type === 'Number' && v !== '' && Number.isFinite(Number(v))) v = Number(v);
        else if (type === 'DateTime' && v) v = v.slice(0, 10);
        row.push(v);
      }
      rows.push(row);
    }
    out.push({ name: unescapeXml(attr(ws[1], 'ss:Name') || 'Sheet'), rows });
  }
  return out;
}

// The text around the tables (bank name, account number) comes first, a line per row.
export function readHtml(text) {
  const body = text.replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, ' ');
  const rows = [];
  const pieces = body.split(/(<table\b[\s\S]*?<\/table>)/i);
  for (const part of pieces) {
    if (!/^<table\b/i.test(part)) {
      for (const line of part.split(/<\/?(?:p|div|br|h\d|li|span)\b[^>]*>/i)) {
        const t = tagText(line);
        if (t) rows.push([t]);
      }
      continue;
    }
    for (const tr of part.matchAll(/<tr\b[^>]*>([\s\S]*?)(?=<tr\b|<\/table>|$)/gi)) {
      const cells = [];
      for (const m of tr[1].matchAll(/<t([dh])\b([^>]*)>([\s\S]*?)(?=<t[dh]\b|<\/tr>|$)/gi)) {
        const span = Math.min(30, Math.max(1, Number(attr(m[2], 'colspan')) || 1));
        cells.push(tagText(m[3].replace(/<\/t[dh]>[\s\S]*$/i, '')));
        for (let k = 1; k < span; k++) cells.push('');
      }
      rows.push(cells);
    }
    rows.push([]);
  }
  return [{ name: 'Table', rows }];
}

function splitDelimited(text, delim) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else q = false;
      } else cell += ch;
    } else if (ch === '"' && cell.trim() === '') {
      q = true;
      cell = '';
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

export function readDelimited(text) {
  const sample = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 40);
  let best = ',';
  let bestScore = -1;
  for (const d of [',', '\t', ';', '|']) {
    const counts = sample.map((l) => l.split(d).length - 1).filter((n) => n > 0).sort((a, b) => a - b);
    const score = counts.length ? counts[Math.floor(counts.length / 2)] * counts.length : 0;
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return [{ name: 'Sheet', rows: splitDelimited(text, best) }];
}

// Any statement file except a PDF or a picture → grids.
export function readSheets(bytes, name = '') {
  const kind = sniff(bytes, name);
  if (kind === 'xls') return { kind, sheets: readXls(bytes) };
  if (kind === 'xlsx') return { kind, sheets: readXlsx(bytes) };
  const text = bytesToText(bytes);
  if (kind === 'xml') return { kind, sheets: readXml2003(text) };
  if (kind === 'html') return { kind, sheets: readHtml(text) };
  return { kind: 'text', sheets: readDelimited(text) };
}
