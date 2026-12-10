// Delivery challans for job work (Production app › Challan). The challan itself stays handwritten:
// the supervisor types its challan no., date, party name and total sarees, and keeps a photo of it.
// Nothing about money.

const squash = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const key = (s) => squash(s).toLowerCase();

export const cleanNo = (s) => squash(s).slice(0, 20);
export const cleanParty = (s) => squash(s).slice(0, 60);
export const sameParty = (a, b) => !!key(a) && key(a) === key(b);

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

// The form, checked in the order it is filled in: { error } or { data: { no, date, party, sarees } }.
export function checkChallan({ no, date, party, sarees, today }) {
  const n = cleanNo(no);
  if (!n) return { error: 'Type the challan no.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return { error: 'Choose the date.' };
  if (today && date > today) return { error: 'Choose a date that is not in the future.' };
  const p = cleanParty(party);
  if (!p) return { error: 'Type the party name.' };
  const s = Number(String(sarees == null ? '' : sarees).trim() || NaN);
  if (!Number.isInteger(s) || s <= 0) return { error: 'Type the total sarees (a whole number).' };
  if (s > 100000) return { error: 'That is too many sarees for one challan.' };
  return { data: { no: n, date, party: p, sarees: s } };
}

// Where its photo goes in Google Drive: Tashi files › Challans › 2026-12, named by date, no. and party.
export const photoFolders = (c) => ['Challans', String(c.date || '').slice(0, 7)];
export const photoName = (c) => squash((c.date || '') + ' Challan ' + cleanNo(c.no) + ' ' + cleanParty(c.party)).replace(/[\\/:*?"<>|]+/g, ' ') + '.jpg';
