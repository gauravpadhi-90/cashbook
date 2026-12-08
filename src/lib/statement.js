// Bank and credit card statements: finds the table of transactions in a file's grids, reads each
// row, the account (or card) number, a card bill's summary, puts the rows in date order, checks the
// running balance, and gives each row an id so the same row is never saved twice.
// Money is in paise; dates are 'YYYY-MM-DD'.
import { serialToDate } from './sheetread.js';

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n) => String(n).padStart(2, '0');

function ymd(y, m, d) {
  if (!(y >= 1990 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCMonth() !== m - 1) return null;
  return y + '-' + pad(m) + '-' + pad(d);
}
const fullYear = (s) => {
  const n = Number(s);
  return s.length <= 2 ? 2000 + n : n;
};

// '01/12/2026', '01-12-26', '01.12.2026', '01 Dec 2026', '01-DEC-26', '2026-12-01', 'Dec 01, 2026',
// an Excel day number, with or without a time after it. Indian order: day first.
export function parseDate(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return v > 25000 && v < 80000 ? serialToDate(v) : null;
  const s = String(v).trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/);
  if (m) return ymd(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?!\d)/);
  if (m) return ymd(fullYear(m[3]), +m[2], +m[1]);
  m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?[-/. ]?([A-Za-z]{3,9})[-/., ']*(\d{4}|\d{2})(?!\d)/);
  if (m && MON[m[2].slice(0, 3).toLowerCase()]) return ymd(fullYear(m[3]), MON[m[2].slice(0, 3).toLowerCase()], +m[1]);
  m = s.match(/^([A-Za-z]{3,9})[-. ]+(\d{1,2}),?[-. ]+(\d{4}|\d{2})(?!\d)/);
  if (m && MON[m[1].slice(0, 3).toLowerCase()]) return ymd(fullYear(m[3]), MON[m[1].slice(0, 3).toLowerCase()], +m[2]);
  return null;
}

// '1,23,456.78', '1,234.00 Cr', '(500.00)', '-500', '500.00-', '₹ 1,000', 1000 → { p: paise, side }.
export function parseAmount(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? { p: Math.round(v * 100), side: null } : null;
  let s = String(v).trim();
  if (!s || /^[-–—.]+$/.test(s)) return null;
  let side = null;
  const sm = s.match(/\s*\b(cr|dr)\b\.?\s*$/i) || s.match(/^\s*(cr|dr)\b\.?\s*/i);
  if (sm) {
    side = sm[1].toLowerCase();
    s = s.replace(sm[0], ' ');
  }
  s = s.replace(/rs\.?|inr|₹|`/gi, '').replace(/[\s,]/g, '');
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  if (s.startsWith('-')) {
    neg = !neg;
    s = s.slice(1);
  } else if (s.endsWith('-')) {
    neg = !neg;
    s = s.slice(0, -1);
  }
  if (s.startsWith('+')) s = s.slice(1);
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const p = Math.round(parseFloat(s) * 100);
  return { p: neg ? -p : p, side };
}

const clean = (v) => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim());
const headText = (v) => clean(v).toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^a-z/ ]+/g, ' ').replace(/\s+/g, ' ').trim();

const H = {
  vdate: /^value\s*(date|dt)$/,
  date: /^(txn|tran|trans|transaction|posting|post|book|booking|entry)?\s*(date|dt)$|^date\s*of\s*transaction$|^transaction\s*date\s*time$/,
  drcr: /^(dr\s*\/\s*cr|cr\s*\/\s*dr|debit\s*\/\s*credit|credit\s*\/\s*debit|txn\s*type|transaction\s*type|type|d\s*\/\s*c|c\s*\/\s*d|dr\s*cr|cr\s*dr)$/,
  bal: /balance/,
  dr: /debit|withdraw|^dr\b|^dr\s*amount|paid\s*out|^amount\s*dr/,
  cr: /credit|deposit|^cr\b|^cr\s*amount|paid\s*in|^amount\s*cr/,
  amt: /^(txn\s*|transaction\s*|tran\s*)?(amount|amt)\b/,
  text: /narration|description|particular|remark|detail|^transaction$|merchant|payee|^txn\s*details/,
  ref: /chq|cheque|^ref|reference|instrument|utr/,
};

// The header row of the transactions table: a date column and either debit + credit columns or
// one amount column. Returns { row, cols } or null.
export function findTable(rows) {
  for (let r = 0; r < Math.min(rows.length, 400); r++) {
    const row = rows[r] || [];
    const cols = {};
    row.forEach((cell, c) => {
      const h = headText(cell);
      if (!h || h.length > 40) return;
      const set = (k) => {
        if (cols[k] == null) cols[k] = c;
      };
      if (H.vdate.test(h)) set('vdate');
      else if (H.date.test(h)) set('date');
      else if (H.drcr.test(h)) set('drcr');
      else if (H.bal.test(h)) set('bal');
      else if (H.dr.test(h)) set('dr');
      else if (H.cr.test(h)) set('cr');
      else if (H.amt.test(h)) set('amt');
      else if (H.text.test(h)) set('text');
      else if (H.ref.test(h)) set('ref');
    });
    if (cols.date == null && cols.vdate != null) {
      cols.date = cols.vdate;
      delete cols.vdate;
    }
    if (cols.date != null && ((cols.dr != null && cols.cr != null) || cols.amt != null)) {
      if (cols.text == null) cols.text = guessTextCol(rows, r, cols);
      return { row: r, cols };
    }
  }
  return null;
}

function guessTextCol(rows, start, cols) {
  const used = new Set(Object.values(cols));
  const len = {};
  for (let r = start + 1; r < Math.min(rows.length, start + 60); r++) {
    (rows[r] || []).forEach((v, c) => {
      if (!used.has(c) && typeof v === 'string' && !parseDate(v) && !parseAmount(v)) len[c] = (len[c] || 0) + v.length;
    });
  }
  const best = Object.entries(len).sort((a, b) => b[1] - a[1])[0];
  return best ? Number(best[0]) : null;
}

const NOISE = /^(page\s*\d|statement|continued|generated|this is a computer|computer generated|closing balance|opening balance|total|grand total|\*\*|end of|carried forward|brought forward|b\/f|c\/f|abbreviation|legend)/i;

// The rows of the table. Narration lines wrapped onto the next row are joined back on. A
// "Balance brought forward" line (a date and a balance, no money moving) gives the opening balance.
export function extractRows(rows, table, { card = false } = {}) {
  const { cols } = table;
  const out = [];
  let last = null;
  let opening = null;
  const cell = (row, k) => (cols[k] != null ? row[cols[k]] : null);
  for (let r = table.row + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const date = parseDate(cell(row, 'date'));
    const text = clean(cell(row, 'text'));
    if (!date) {
      const money = ['dr', 'cr', 'amt', 'bal'].some((k) => cols[k] != null && parseAmount(cell(row, k)));
      if (last && text && !money && !NOISE.test(text) && !findTable([row])) last.text = (last.text + ' ' + text).trim();
      else if (!last && !money && /opening|brought forward|b\/f/i.test(row.join(' '))) {
        const b = parseAmount(cell(row, 'bal'));
        if (b) opening = signed(b);
      }
      continue;
    }
    let dr = 0;
    let cr = 0;
    if (cols.dr != null || cols.cr != null) {
      const d = parseAmount(cell(row, 'dr'));
      const c = parseAmount(cell(row, 'cr'));
      if (d) d.p < 0 ? (cr += -d.p) : (dr += d.p);
      if (c) c.p < 0 ? (dr += -c.p) : (cr += c.p);
    } else {
      const a = parseAmount(cell(row, 'amt'));
      if (a) {
        const t = clean(cell(row, 'drcr')).toLowerCase();
        let side = /^(cr|c$|credit)/.test(t) ? 'cr' : /^(dr|d$|debit)/.test(t) ? 'dr' : a.side;
        if (!side) side = a.p < 0 ? (card ? 'cr' : 'dr') : card ? 'dr' : 'cr';
        if (side === 'cr') cr = Math.abs(a.p);
        else dr = Math.abs(a.p);
      }
    }
    const b = parseAmount(cell(row, 'bal'));
    const bal = b ? signed(b) : null;
    if (!dr && !cr) {
      if (!out.length && bal != null && /opening|brought|b\/f|balance/i.test(text || row.join(' '))) opening = bal;
      continue;
    }
    last = { date, text, dr, cr, bal };
    const vd = parseDate(cell(row, 'vdate'));
    if (vd && vd !== date) last.vdate = vd;
    const ref = clean(cell(row, 'ref'));
    if (ref && ref !== '0') last.ref = ref;
    out.push(last);
  }
  return { rows: out, opening };
}

// A balance marked Dr (an overdraft) is below zero.
const signed = (a) => (a.side === 'dr' ? -Math.abs(a.p) : a.p);

// How many rows don't follow from the one before (balance before + credit − debit ≠ balance).
export function chainBreaks(rows) {
  const bad = [];
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1].bal;
    const b = rows[i].bal;
    if (a == null || b == null) continue;
    if (a + rows[i].cr - rows[i].dr !== b) bad.push(i);
  }
  return bad;
}

// Oldest first. Banks list newest first or oldest first, and some list a day's rows the other way
// round; the running balance shows which order is right.
export function inDateOrder(rows) {
  if (rows.length < 2) return rows.slice();
  let list = rows.slice();
  if (list[0].date > list[list.length - 1].date) list.reverse();
  const hasBal = list.some((r) => r.bal != null);
  if (!hasBal) return stableByDate(list);
  const sorted = stableByDate(list);
  const flipped = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j < sorted.length && sorted[j].date === sorted[i].date) j++;
    flipped.push(...sorted.slice(i, j).reverse());
    i = j;
  }
  return chainBreaks(flipped).length < chainBreaks(sorted).length ? flipped : sorted;
}
const stableByDate = (list) => list.map((r, i) => [r, i]).sort((a, b) => (a[0].date < b[0].date ? -1 : a[0].date > b[0].date ? 1 : a[1] - b[1])).map((x) => x[0]);

// ---- The account, and a card bill's summary ----

const BANKS = [
  [/tamilnad\s*mercantile|\btmb\b/i, 'TMB'],
  [/sbi\s*card/i, 'SBI Card'],
  [/state\s*bank\s*of\s*india|\bsbi\b/i, 'SBI'],
  [/hdfc/i, 'HDFC'],
  [/icici/i, 'ICICI'],
  [/axis/i, 'Axis'],
  [/kotak/i, 'Kotak'],
  [/bank\s*of\s*baroda|\bbob\b/i, 'Bank of Baroda'],
  [/punjab\s*national|\bpnb\b/i, 'PNB'],
  [/union\s*bank/i, 'Union Bank'],
  [/canara/i, 'Canara'],
  [/idfc/i, 'IDFC First'],
  [/yes\s*bank/i, 'Yes Bank'],
  [/indusind/i, 'IndusInd'],
  [/\bau\s*small/i, 'AU'],
  [/federal\s*bank/i, 'Federal'],
  [/\brbl\b/i, 'RBL'],
  [/american\s*express|\bamex\b/i, 'Amex'],
  [/onecard/i, 'OneCard'],
  [/bank\s*of\s*india/i, 'Bank of India'],
  [/indian\s*bank/i, 'Indian Bank'],
  [/cosmos/i, 'Cosmos'],
  [/varachha/i, 'Varachha'],
  [/surat\s*people|\bspcb\b/i, "Surat People's"],
];

const moneyAfter = (text, label) => {
  const m = text.match(new RegExp('(?:' + label + ')[^0-9\\n]{0,60}?([0-9][0-9,]*\\.\\d{2})(\\s*(?:cr|dr)\\b)?', 'i'));
  if (!m) return null;
  const a = parseAmount(m[1] + (m[2] || ''));
  return a ? signed(a) : null;
};
const dateAfter = (text, label) => {
  const m = text.match(new RegExp('(?:' + label + ')[^0-9a-z\\n]{0,30}?(\\d{1,2}(?:st|nd|rd|th)?[-/. ]+(?:\\d{1,2}|[a-z]{3,9})[-/., ]+\\d{2,4}|\\d{4}-\\d{2}-\\d{2}|[a-z]{3,9}\\s+\\d{1,2},?\\s+\\d{4})', 'i'));
  return m ? parseDate(m[1]) : null;
};

// From the lines above the table (or the whole PDF's text): bank, account or card number (last
// four digits), whether it is a credit card bill, and the bill's total, minimum and due date.
export function findInfo(text) {
  const t = String(text || '');
  const info = {};
  for (const [re, name] of BANKS) {
    if (re.test(t)) {
      info.bank = name;
      break;
    }
  }
  const num = t.match(/(?:a\/?c(?:count)?\s*(?:no|number|num)?\.?|account\s*#|card\s*(?:no|number)\.?|card\s*ending(?:\s*in)?)\s*[:\-]?\s*([0-9xX*•]+(?:[ .\-][0-9xX*•]+){0,6})/i);
  const digits = num ? num[1].replace(/\D/g, '') : '';
  if (digits.length >= 4) info.last4 = digits.slice(-4);
  info.card = /credit\s*card|card\s*(?:no|number|ending)|total\s*(?:amount\s*)?dues?|minimum\s*(?:amount\s*)?due/i.test(t);
  if (info.card) {
    const bill = {};
    const total = moneyAfter(t, 'total\\s*(?:amount\\s*)?dues?|total\\s*outstanding|amount\\s*payable');
    const min = moneyAfter(t, 'min(?:imum)?\\.?\\s*(?:amount\\s*)?due|minimum\\s*payment');
    const due = dateAfter(t, '(?:payment\\s*)?due\\s*(?:date|by|on)');
    const date = dateAfter(t, 'statement\\s*date|bill(?:ing)?\\s*date|statement\\s*generation\\s*date');
    if (total != null) bill.total = Math.abs(total);
    if (min != null) bill.min = Math.abs(min);
    if (due) bill.due = due;
    if (date) bill.date = date;
    if (Object.keys(bill).length) info.bill = bill;
  }
  const period = t.match(/(?:period|from)\s*[:\-]?\s*(\d{1,2}[-/. ](?:\d{1,2}|[a-z]{3,9})[-/. ]\d{2,4})\s*(?:to|-|–)\s*(\d{1,2}[-/. ](?:\d{1,2}|[a-z]{3,9})[-/. ]\d{2,4})/i);
  if (period) {
    const a = parseDate(period[1]);
    const b = parseDate(period[2]);
    if (a && b) info.period = { from: a, to: b };
  }
  return info;
}

// Everything in a file's grids: the first sheet with a transactions table wins.
export function readGrids(sheets) {
  for (const sh of sheets) {
    const table = findTable(sh.rows);
    if (!table) continue;
    const above = sh.rows.slice(0, table.row).map((r) => r.filter((x) => x !== '').join(' ')).join('\n');
    const below = sh.rows.slice(table.row + 1).filter((r) => !parseDate(r[table.cols.date])).map((r) => r.filter((x) => x !== '').join(' ')).join('\n');
    const info = findInfo(above + '\n' + below);
    const { rows, opening } = extractRows(sh.rows, table, { card: info.card });
    if (!rows.length) continue;
    return finish(rows, opening, info);
  }
  return null;
}

export function finish(rows, opening, info) {
  const list = inDateOrder(rows);
  const breaks = chainBreaks(list);
  const first = list[0];
  const open = opening != null ? opening : first.bal != null ? first.bal - first.cr + first.dr : null;
  return {
    rows: list,
    info,
    from: list[0].date,
    to: list[list.length - 1].date,
    opening: open,
    closing: list[list.length - 1].bal != null ? list[list.length - 1].bal : null,
    breaks,
    hasBal: list.some((r) => r.bal != null),
  };
}

// ---- PDF pages → grid ----

// pages: [[{ str, x, y, w }]] (y grows upwards, as in PDFs). Lines are rebuilt from the words'
// heights; the header line sets the columns, each word goes to the column it sits under.
export function pdfToGrid(pages) {
  const out = [];
  let cols = null;
  for (const items of pages) {
    const lines = toLines(items);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // A header may sit on one line, or on two ("Withdrawal" over "Amount").
      let head = headerOf(line);
      if (!head && i + 1 < lines.length) {
        head = headerOf(joinLines(line, lines[i + 1]));
        if (head) i += 1;
      }
      if (head) {
        cols = head;
        out.push(cols.map((c) => c.label));
        continue;
      }
      if (!cols) {
        out.push([line.map((w) => w.str).join(' ')]);
        continue;
      }
      const row = cols.map(() => '');
      for (const w of line) {
        const k = columnOf(cols, w);
        row[k] = row[k] ? row[k] + ' ' + w.str : w.str;
      }
      out.push(row);
    }
  }
  return out;
}

// The words of the whole PDF as lines of text (for the account number and a bill's summary).
export function pdfText(pages) {
  return pages.map((items) => toLines(items).map((l) => l.map((w) => w.str).join('   ')).join('\n')).join('\n');
}

// Two header lines as one: words one above the other become one label.
function joinLines(a, b) {
  const out = a.map((w) => ({ ...w }));
  for (const w of b) {
    const over = out.find((o) => Math.min(o.x + o.w, w.x + w.w) - Math.max(o.x, w.x) > 0);
    if (over) {
      over.str += ' ' + w.str;
      const x1 = Math.max(over.x + over.w, w.x + w.w);
      over.x = Math.min(over.x, w.x);
      over.w = x1 - over.x;
    } else out.push({ ...w });
  }
  return out.sort((p, q) => p.x - q.x);
}

function toLines(items) {
  const words = items.filter((w) => w.str && w.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];
  for (const w of words) {
    const line = lines.length ? lines[lines.length - 1] : null;
    if (line && Math.abs(line.y - w.y) <= Math.max(2, (w.h || 8) * 0.4)) line.words.push(w);
    else lines.push({ y: w.y, words: [w] });
  }
  return lines.map((l) => mergeWords(l.words.sort((a, b) => a.x - b.x)));
}

// Words a space apart are one cell; a wide gap starts the next cell.
function mergeWords(words) {
  const out = [];
  for (const w of words) {
    const prev = out[out.length - 1];
    const gap = prev ? w.x - (prev.x + prev.w) : Infinity;
    if (prev && gap < Math.max(4, (w.h || 8) * 0.6)) {
      prev.str += (gap > 0.8 ? ' ' : '') + w.str;
      prev.w = w.x + w.w - prev.x;
    } else out.push({ str: w.str, x: w.x, w: w.w || w.str.length * 4, h: w.h });
  }
  return out;
}

function headerOf(line) {
  const t = findTable([line.map((w) => w.str)]);
  if (!t) return null;
  return line.map((w) => ({ label: w.str, x0: w.x, x1: w.x + w.w }));
}

function columnOf(cols, w) {
  const mid = w.x + w.w / 2;
  let best = 0;
  let bestD = Infinity;
  cols.forEach((c, i) => {
    const overlap = Math.min(c.x1, w.x + w.w) - Math.max(c.x0, w.x);
    const d = overlap > 0 ? -overlap : Math.min(Math.abs(mid - (c.x0 + c.x1) / 2), Math.abs(w.x - c.x0), Math.abs(w.x + w.w - c.x1));
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

// ---- Ids, names and categories ----

// cyrb53: a short, steady hash for row ids.
function hash(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export const compactText = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// A row's id. With a running balance, the date, money and balance are enough (the same statement as
// Excel or PDF gives the same ids); without one (card bills), the remark text and how many times the
// same row came before it on that day.
export function withIds(acct, rows) {
  const seen = {};
  return rows.map((r) => {
    let key;
    if (r.bal != null) key = [acct, r.date, r.dr, r.cr, 'b' + r.bal].join('|');
    else {
      const base = [acct, r.date, r.dr, r.cr, 't' + compactText(r.text)].join('|');
      seen[base] = (seen[base] || 0) + 1;
      key = base + '#' + seen[base];
    }
    return { ...r, id: 'r' + hash(key) };
  });
}

// Remark text for matching names: capitals, no punctuation, no reference numbers (3+ digits).
export function normText(t) {
  return String(t || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .split(' ')
    .map((w) => w.replace(/\d{3,}/g, ''))
    .filter((w) => w.length > 1 && !/^\d+$/.test(w))
    .join(' ');
}

// The longest remembered text found in the remark wins: { party, key } or null.
export function matchName(names, norm) {
  if (!names || !norm) return null;
  const s = ' ' + norm + ' ';
  let best = null;
  for (const k of Object.keys(names)) {
    if ((!best || k.length > best.length) && k && s.includes(' ' + k + ' ')) best = k;
  }
  // A remark wrapped onto two lines in the middle of a word ("RAMESH TRA DERS") still matches a
  // long enough name, ignoring spaces.
  if (!best) {
    const flat = norm.replace(/ /g, '');
    for (const k of Object.keys(names)) {
      const kf = k.replace(/ /g, '');
      if (kf.length >= 8 && (!best || k.length > best.length) && flat.includes(kf)) best = k;
    }
  }
  return best ? { party: names[best], key: best } : null;
}

// Categories: money out, money in, and moves (not income or expense).
export const DEFAULT_CATS = {
  out: ['Purchase', 'Salary', 'Wages', 'Electricity', 'Rent', 'Repairs', 'Transport', 'Bank charges', 'Tax & GST', 'Loan EMI', 'Loan interest', 'Office & phone', 'Personal', 'Other expense'],
  in: ['Sale receipt', 'Other income', 'Interest received', 'Loan taken', 'Refund'],
  move: ['Cash withdrawal', 'Cash deposit', 'Own accounts', 'Jacquard ↔ Viscose', 'Card payment', 'Trading'],
};
export const CAT_WORDS = { out: 'Money out', in: 'Money in', move: 'Moves (not income or expense)' };

export function allCats(custom = {}) {
  const lists = { out: [...DEFAULT_CATS.out], in: [...DEFAULT_CATS.in], move: [...DEFAULT_CATS.move] };
  for (const [name, c] of Object.entries(custom || {})) {
    const type = c && lists[c.type] ? c.type : 'out';
    if (!Object.values(lists).some((l) => l.includes(name))) lists[type].push(name);
  }
  return lists;
}
export function catType(name, custom = {}) {
  const lists = allCats(custom);
  for (const t of ['out', 'in', 'move']) if (lists[t].includes(name)) return t;
  return null;
}

// Plain guesses for rows nobody has named yet (shown as a guess until you confirm or change it).
const AUTO = [
  [/\bATM\b|CASH\s*W(?:D|DL|DR|ITHDRAW)|\bCWDR\b|\bSELF\b|CASH\s*PAID/i, 'Cash withdrawal', 'dr'],
  [/CASH\s*DEP|BY\s*CASH|\bCDM\b|CASH\s*RECEIVED/i, 'Cash deposit', 'cr'],
  [/\bINT(?:EREST)?\.?\s*(?:PD|PAID|CREDIT|CR|ON\s*SB)\b|CREDIT\s*INTEREST|\bSB\s*INT/i, 'Interest received', 'cr'],
  [/CHRG|CHARGES?\b|\bCHGS?\b|SMS\s*ALERT|MIN\s*BAL|ANNUAL\s*FEE|\bAMC\b|LATE\s*FEE|FINANCE\s*CHARGE/i, 'Bank charges', 'dr'],
  [/\bEMI\b/i, 'Loan EMI', 'dr'],
  [/\bINT(?:EREST)?\.?\b[\s\S]*\b(?:OD|CC|LOAN)\b|\b(?:OD|CC)\s*INT|\bINTEREST\s*(?:DEBIT|DR|CHARGED)|\bINT\.?\s*(?:DEBIT|DR|COLL|CHG)/i, 'Loan interest', 'dr'],
];
export function autoCat(row) {
  for (const [re, cat, side] of AUTO) {
    if (re.test(row.text || '') && (side === 'dr' ? row.dr > 0 : row.cr > 0)) return cat;
  }
  return null;
}

// What a row shows: its party (your name for it, or the remembered one) and category (the row's
// own, else the party's, else a guess).
export function rowView(row, group) {
  const g = group || {};
  const norm = normText(row.text);
  const m = matchName(g.names, norm);
  const party = row.party || (m && m.party) || '';
  const pcat = party && g.parties && g.parties[party] ? g.parties[party].cat : '';
  const cat = row.cat || pcat || '';
  const guess = cat ? '' : autoCat(row) || '';
  return { party, key: m ? m.key : '', norm, cat: cat || guess, guessed: !cat && !!guess };
}
