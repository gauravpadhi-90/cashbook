// Delivery challans for job work (Production app › Challan). The challan itself stays handwritten:
// the supervisor types its challan no., date, party name and its sarees by quality (the Salary app's
// designs; one or more lines, the total adds itself up), and keeps a photo of it. Nothing about money.
// A challan: { no, date, party, sarees (the total), lines: [{ design, name, sarees }] }; challans
// saved before qualities came have no lines.

const squash = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const key = (s) => squash(s).toLowerCase();

export const cleanNo = (s) => squash(s).slice(0, 20);
export const cleanParty = (s) => squash(s).slice(0, 60);
export const sameParty = (a, b) => !!key(a) && key(a) === key(b);

// A name close to one already used (a typo, a missing letter, the words in another order, M/s or
// Pvt Ltd added): "Did you mean …?". Returns the closest existing name, or ''.
const plainWords = (s) => key(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !/^(m\/?s|ms|pvt|ltd|private|limited|and|the|co|company)$/.test(w));
function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
export function closeParty(name, names) {
  const typed = plainWords(name);
  if (!typed.length || (names || []).some((n) => sameParty(n, name))) return '';
  const flat = typed.join('');
  const sorted = [...typed].sort().join(' ');
  let best = '';
  let bestD = 99;
  for (const n of names || []) {
    const w = plainWords(n);
    if (!w.length) continue;
    if ([...w].sort().join(' ') === sorted) return n; // the same words in another order, or with M/s
    const d = editDistance(flat, w.join(''));
    const allowed = flat.length < 5 ? 1 : flat.length < 12 ? 2 : 3;
    if (d <= allowed && d < bestD) {
      best = n;
      bestD = d;
    }
  }
  return best;
}

// A challan saved a moment ago has no server time yet: it counts as the newest.
const time = (c) => (c && c.at != null ? c.at : Infinity);

// Newest first: by date, then by when it was saved.
export function byNewest(a, b) {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  const d = time(b) - time(a);
  return Number.isNaN(d) ? 0 : d;
}

// Challan nos. compared without case, spaces or leading zeros (0245 = 245, A-012 = a-12).
const noKey = (s) => key(s).replace(/\s+/g, '').replace(/\d+/g, (d) => d.replace(/^0+(?=\d)/, ''));

// Challan-book order: by date, then challan no. (245 before 1000), then when it was saved.
export function byBook(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const n = String(a.no || '').localeCompare(String(b.no || ''), 'en', { numeric: true, sensitivity: 'base' });
  if (n) return n;
  const d = time(a) - time(b);
  return Number.isNaN(d) ? 0 : d;
}

// Another challan with the same no., or null.
export function sameNo(list, no, exceptId = '') {
  const k = noKey(no);
  if (!k) return null;
  return (list || []).find((c) => c.id !== exceptId && noKey(c.no) === k) || null;
}

// The next challan no.: the last saved challan's letters (if any) with the highest number after them,
// plus one, keeping leading zeros (0245 → 0246, A-12 → A-13). '' when no challan ends in a number.
export function nextChallanNo(list) {
  const split = (no) => {
    const m = squash(no).match(/^(.*?)(\d+)$/);
    return m ? { pre: m[1], num: m[2] } : null;
  };
  const items = (list || []).filter((c) => split(c.no));
  if (!items.length) return '';
  const last = items.reduce((a, b) => (time(b) > time(a) ? b : a));
  const pre = split(last.no).pre;
  let best = null;
  for (const c of items) {
    const s = split(c.no);
    if (s.pre.toLowerCase() !== pre.toLowerCase()) continue;
    if (!best || Number(s.num) > Number(best.num)) best = s;
  }
  return pre + String(Number(best.num) + 1).padStart(best.num.length, '0');
}

// Earlier party names, most recent first, each once (in its latest spelling).
export function partyNames(list) {
  const seen = new Map();
  for (const c of [...(list || [])].sort(byNewest)) {
    const k = key(c.party);
    if (k && !seen.has(k)) seen.set(k, cleanParty(c.party));
  }
  return [...seen.values()];
}

// A month's challans in challan-book order (oldest first), with the month's total and each party's
// (most sarees first). A party typed in other capitals or spacing counts as the same party, shown in
// its latest spelling.
export function monthChallans(list, month) {
  const items = (list || []).filter((c) => String(c.date || '').slice(0, 7) === month);
  const map = new Map();
  let total = 0;
  for (const c of [...items].sort(byNewest)) {
    const n = Number(c.sarees) || 0;
    total += n;
    const k = key(c.party);
    const p = map.get(k) || { party: cleanParty(c.party), sarees: 0, count: 0 };
    p.sarees += n;
    p.count += 1;
    map.set(k, p);
  }
  const parties = [...map.values()].sort((a, b) => b.sarees - a.sarees || a.party.localeCompare(b.party));
  return { items: items.sort(byBook), total, count: items.length, parties };
}

// The form, checked in the order it is filled in: { error } or
// { data: { no, date, party, sarees, lines: [{ design, name, sarees }] } }. Empty lines are left out.
// names: the design names { id: { name } } (a line keeps the name as well as the design's id).
export function checkChallan({ no, date, party, lines, today, names = {} }) {
  const n = cleanNo(no);
  if (!n) return { error: 'Type the challan no.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return { error: 'Choose the date.' };
  if (today && date > today) return { error: 'Choose a date that is not in the future.' };
  const p = cleanParty(party);
  if (!p) return { error: 'Type the party name.' };
  const filled = (lines || []).filter((l) => l && (l.design || String(l.sarees == null ? '' : l.sarees).trim()));
  if (!filled.length) return { error: 'Add the sarees for at least one quality.' };
  const out = [];
  for (const l of filled) {
    if (!l.design) return { error: 'Choose the quality on each line.' };
    const s = Number(String(l.sarees == null ? '' : l.sarees).trim() || NaN);
    if (!Number.isInteger(s) || s <= 0) return { error: 'Type the sarees on each line (a whole number).' };
    const name = cleanParty((names[l.design] && names[l.design].name) || l.name || '');
    if (out.some((o) => o.design === l.design)) return { error: (name || 'A quality') + ' is on two lines: put its sarees on one line.', say: '{name} is on two lines: put its sarees on one line.', vars: { name: name || 'A quality' } };
    out.push({ design: l.design, name, sarees: s });
  }
  if (out.length > 20) return { error: 'One challan can have 20 qualities at most.' };
  const total = out.reduce((t, l) => t + l.sarees, 0);
  if (total > 100000) return { error: 'That is too many sarees for one challan.' };
  return { data: { no: n, date, party: p, sarees: total, lines: out } };
}

// A challan's qualities in a few words: "Butta 30 · Pallu 21" ('' for one saved before qualities).
export const linesText = (c) => ((c && c.lines) || []).map((l) => l.name + ' ' + Number(l.sarees || 0).toLocaleString('en-IN')).join(' · ');

// The quality lines a table shows for a challan: its lines, or one line with its total and no quality.
export const tableLines = (c) => (c && c.lines && c.lines.length ? c.lines : [{ design: '', name: '', sarees: c ? c.sarees : 0 }]);

// The qualities to choose from: the active designs by name, plus any already on this challan.
export function designChoices(names, keep = []) {
  return Object.entries(names || {})
    .filter(([id, d]) => d && (d.active !== false || keep.includes(id)))
    .map(([id, d]) => ({ id, name: d.name }))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true, sensitivity: 'base' }));
}

// Where its photo goes in Google Drive: Tashi files › Challans › 2026-12, named by date, no. and party.
export const photoFolders = (c) => ['Challans', String(c.date || '').slice(0, 7)];
export const photoName = (c) => squash((c.date || '') + ' Challan ' + cleanNo(c.no) + ' ' + cleanParty(c.party)).replace(/[\\/:*?"<>|]+/g, ' ') + '.jpg';
