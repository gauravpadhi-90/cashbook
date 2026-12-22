// Tap a column heading to sort a table by it; tap again to turn the order round (the owner's ask,
// 22 Dec 2026, for the Beams tables). Numbers sort as numbers and names like "9" and "10" in
// number order; an empty cell ('–', null) always goes last.
const empty = (v) => v === null || v === undefined || v === '' || v === '–' || (typeof v === 'number' && Number.isNaN(v));

export function compareVals(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), 'en', { numeric: true, sensitivity: 'base' });
}

// rows: any list; value(row, key): the cell's value to sort by; dir: 1 (low to high) or -1.
export function sortRows(rows, key, dir, value) {
  return rows
    .map((r, i) => ({ r, i, v: value(r, key) }))
    .sort((x, y) => {
      const ex = empty(x.v);
      const ey = empty(y.v);
      if (ex || ey) return ex === ey ? x.i - y.i : ex ? 1 : -1;
      return compareVals(x.v, y.v) * dir || x.i - y.i;
    })
    .map((x) => x.r);
}

// The next sort after a tap on a heading: a new column starts low to high, the same one turns round.
export function nextSort(cur, key) {
  return cur && cur.key === key ? { key, dir: -cur.dir } : { key, dir: 1 };
}
