// Words for the change history.
import { rupees, toPaise } from './ledger.js';
import { shortDate } from './dates.js';

// What is kept about an entry in the history (never the photo itself).
export function entrySummary(e) {
  return { date: e.date, type: e.type, amount: e.amount, category: e.category, note: e.note || '' };
}

const kind = (t) => (t === 'in' ? 'cash in' : 'cash out');
const money = (s) => rupees(toPaise(s.amount));
const what = (s) => kind(s.type) + ' ' + money(s) + ' · ' + s.category + ' (' + shortDate(s.date) + ')';

export function changes(before, after) {
  const out = [];
  if (before.amount !== after.amount) out.push(money(before) + ' → ' + money(after));
  if (before.type !== after.type) out.push(kind(before.type) + ' → ' + kind(after.type));
  if (before.category !== after.category) out.push(before.category + ' → ' + after.category);
  if (before.date !== after.date) out.push(shortDate(before.date) + ' → ' + shortDate(after.date));
  if ((before.note || '') !== (after.note || '')) out.push('note "' + (before.note || '') + '" → "' + (after.note || '') + '"');
  return out;
}

export function describeLog(item) {
  const who = item.by || 'Someone';
  switch (item.action) {
    case 'add':
      return who + ' added ' + what(item.after) + (item.photo ? ' · ' + item.photo : '');
    case 'edit': {
      const c = changes(item.before, item.after);
      if (item.photo) c.push(item.photo);
      return who + ' edited ' + item.before.category + ' (' + shortDate(item.before.date) + ')' + (c.length ? ': ' + c.join(', ') : '');
    }
    case 'delete':
      return who + ' moved to the bin: ' + what(item.before);
    case 'restore':
      return who + ' restored ' + what(item.after);
    case 'count': {
      const d = item.difference;
      const result = d === 0 ? 'matched' : d < 0 ? 'short ' + rupees(-d) : 'extra ' + rupees(d);
      return who + ' counted ' + rupees(item.counted) + ' for ' + shortDate(item.date) + ': ' + result;
    }
    case 'fix':
      return who + ' balanced ' + shortDate(item.date) + ' with ' + what(item.after) + (item.reason ? ' · reason: ' + item.reason : '');
    case 'category': {
      const verb = item.change === 'added' ? 'added the category' : item.change === 'off' ? 'switched off the category' : 'switched on the category';
      return who + ' ' + verb + ' ' + item.name + ' (' + kind(item.type) + ')';
    }
    case 'settings':
      return who + ' set the opening cash to ' + rupees(toPaise(item.after.openingBalance)) + ' from ' + shortDate(item.after.startDate);
    default:
      return who + ' made a change';
  }
}
