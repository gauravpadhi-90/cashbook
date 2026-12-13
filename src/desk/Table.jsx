// The web app's wide tables: a bar of filters with Print and Excel, and a table whose headings sort
// it (click again to turn the order round), with a totals row and a row click for the side panel.
import { useState } from 'preact/hooks';
import { monthLabel, shiftMonth } from '../lib/dates.js';
import { sortRows } from '../lib/deskSales.js';
import { buildXlsx, XLSX_MIME } from '../lib/xlsx.js';
import { shareOrDownload } from '../lib/share.js';

export const excel = (sheets, name) => shareOrDownload(buildXlsx(sheets), name.replace(/[\\/:*?"<>|]+/g, ' ') + '.xlsx', XLSX_MIME);

// cols: [{ key, label, r (right-aligned), sort: (row) => value, cell: (row) => text or JSX }]
export function DataTable({ cols, rows, initial, onRow, foot, rowClass, empty = 'Nothing to show for these filters.' }) {
  const [sort, setSort] = useState(initial || { key: '', dir: 1 });
  const col = cols.find((c) => c.key === sort.key);
  const shown = col && col.sort ? sortRows(rows, col.sort, sort.dir) : rows;
  const flip = (c) => c.sort && setSort((s) => (s.key === c.key ? { key: c.key, dir: -s.dir } : { key: c.key, dir: c.r ? -1 : 1 }));
  return (
    <div class="wtable">
      <table class="dtable">
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c.key} class={(c.r ? '' : 'l') + (c.sort ? ' sortable' : '') + (sort.key === c.key ? ' sorted' : '')} onClick={() => flip(c)} title={c.sort ? 'Sort by ' + c.label : undefined}>
                {c.label}
                {sort.key === c.key && <span class="sarrow">{sort.dir > 0 ? ' ▲' : ' ▼'}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id || r.key || r.month} class={(onRow ? 'click ' : '') + (rowClass ? rowClass(r) : '')} onClick={onRow ? () => onRow(r) : undefined}>
              {cols.map((c) => (
                <td key={c.key} class={c.r ? '' : 'l'}>
                  {c.cell(r)}
                </td>
              ))}
            </tr>
          ))}
          {!shown.length && (
            <tr>
              <td class="l empty" colSpan={cols.length}>
                {empty}
              </td>
            </tr>
          )}
        </tbody>
        {foot && shown.length > 0 && (
          <tfoot>
            <tr>
              {cols.map((c) => (
                <td key={c.key} class={c.r ? '' : 'l'}>
                  {foot[c.key] != null ? foot[c.key] : ''}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

// The bar over a page: its filters on the left, Print and Excel on the right.
export function PageBar({ children, onExcel }) {
  return (
    <div class="pagebar noprint">
      {children}
      <span class="grow" />
      <button class="btn small alt" onClick={() => window.print()}>🖨️ Print</button>
      {onExcel && <button class="btn small" onClick={onExcel}>⬇️ Excel</button>}
    </div>
  );
}

// ‹ month › with a list of months and "All time".
export function PeriodPick({ value, months, onChange, allLabel = 'All time' }) {
  const i = months.indexOf(value);
  return (
    <div class="ppick">
      <button class="menu-btn" disabled={value === 'all' || i >= months.length - 1} onClick={() => onChange(months[i + 1])} aria-label="Month before">‹</button>
      <select value={value} onChange={(e) => onChange(e.currentTarget.value)} aria-label="Period">
        {months.map((m) => (
          <option key={m} value={m}>{monthLabel(m)}</option>
        ))}
        {allLabel && <option value="all">{allLabel}</option>}
      </select>
      <button class="menu-btn" disabled={value === 'all' || i <= 0} onClick={() => onChange(months[i - 1])} aria-label="Month after">›</button>
    </div>
  );
}

export function Pick({ value, options, onChange, label }) {
  return (
    <select class="fpick" value={value} onChange={(e) => onChange(e.currentTarget.value)} aria-label={label}>
      {options.map(([v, text]) => (
        <option key={v} value={v}>{text}</option>
      ))}
    </select>
  );
}

export function Seg({ value, options, onChange }) {
  return (
    <div class="seg small-seg">
      {options.map(([v, text]) => (
        <button key={v} class={value === v ? 'on' : ''} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

export function Find({ value, onChange, placeholder }) {
  return <input class="ffind" type="search" value={value} placeholder={placeholder} onInput={(e) => onChange(e.currentTarget.value)} />;
}

// Small number cards over a table.
export function Chips({ items }) {
  return (
    <div class="chips">
      {items.filter(Boolean).map((c) => (
        <div class={'chip ' + (c.tone || '')} key={c.label}>
          <small>{c.label}</small>
          <b>{c.value}</b>
        </div>
      ))}
    </div>
  );
}

export const prevMonth = (m) => shiftMonth(m, -1);
