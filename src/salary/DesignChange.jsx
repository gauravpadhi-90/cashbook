import { useMemo } from 'preact/hooks';
import { designChange } from '../lib/salary.js';
import { rupees } from '../lib/ledger.js';
import { shortDate } from '../lib/dates.js';

const m2 = (n) => (Math.round(Number(n) * 100) / 100).toLocaleString('en-IN');

// Before a design goes on a loom: what it replaces, and what it does to the meters already typed
// from that date (their pay, for a login that sees pay; the names only otherwise).
export function DesignChangeNote({ ctx, machine, designId, from }) {
  const { data, today } = ctx;
  const t = ctx.t || ((k, v) => (v ? Object.entries(v).reduce((s, [a, b]) => s.split('{' + a + '}').join(String(b)), k) : k));
  const seesPay = ctx.can('sal_pay');
  const nameOf = (id) => {
    const d = (seesPay ? data.designs[id] : null) || (ctx.designNames || {})[id] || data.designs[id];
    return (d && d.name) || '?';
  };
  const ch = useMemo(
    () => designChange({ days: data.days, machine, designs: seesPay ? data.designs : {}, designId, from, today }),
    [data.days, machine, designId, from, today, seesPay]
  );
  if (!machine || !designId || !from) return null;
  const rate = (r) => rupees(Math.round(r * 100)) + ' a meter';
  return (
    <div class="dchange">
      <b>{t('{loom} from {date}: {design}', { loom: machine.name, date: shortDate(from), design: nameOf(designId) })}</b>
      {ch.oldId && ch.oldId !== designId ? ' ' + t('instead of {design}', { design: nameOf(ch.oldId) }) : ''}
      {ch.until ? ', ' + t('until {date} (the next change)', { date: shortDate(ch.until) }) : ''}.
      {seesPay && ch.newRate != null && (
        <> Pay {rate(ch.newRate)}{ch.oldRates.length ? ' (was ' + ch.oldRates.map(rate).join(', ') + ')' : ''}.</>
      )}
      <div class="small" style="margin-top:4px">
        {ch.meters > 0
          ? seesPay
            ? m2(ch.meters) + ' m already typed from that day: pay ' + rupees(ch.oldPay) + ' → ' + rupees(ch.newPay) + ', and the P&L earning changes with it.'
            : t('{n} m already typed from that day will count as {design}.', { n: m2(ch.meters), design: nameOf(designId) })
          : t('No meters typed on it from that day yet.')}
      </div>
    </div>
  );
}
