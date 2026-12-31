// Pages without a bottom tab of their own (at most five tabs): the Salary app's Production tab
// lists the meter reading, beams and challans; the Production link's More lists what didn't fit.
// The pages behind the Salary app's Production tab (and, on the Production link, under More).
export const HUB = [
  { id: 'meter', icon: '⚡', word: 'tabMeter', sub: 'hubMeter' },
  { id: 'beams', icon: '🧵', word: 'tabBeams', sub: 'hubBeams' },
  { id: 'beran', icon: '⏳', word: 'tabBeran', sub: 'hubBeran' },
  { id: 'challan', icon: '🚚', word: 'tabChallan', sub: 'hubChallan' },
  { id: 'designs', icon: '🎨', word: 'tabDesigns', sub: 'hubDesigns' },
];

// One big row for each page, as the bottom tabs would have been.
export function PageRows({ ctx, ids, badges = {} }) {
  const { t } = ctx;
  const rows = HUB.filter((h) => ids.includes(h.id));
  if (!rows.length) return null;
  return (
    <div class="card hub">
      {rows.map((h) => (
        <button key={h.id} class="linkrow hubrow" onClick={() => ctx.goTab(h.id)}>
          <span class="hub-ic">{h.icon}</span>
          <span class="grow">
            <b>{t(h.word)}</b>
            <small>{t(h.sub)}</small>
          </span>
          {badges[h.id] ? <span class="tabbadge hubbadge">{badges[h.id]}</span> : null}
          <span>›</span>
        </button>
      ))}
    </div>
  );
}

