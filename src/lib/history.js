// Words for the change history.
import { rupees, toPaise } from './ledger.js';
import { shortDate, monthLabel } from './dates.js';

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
  // Why a day already counted was changed.
  const why = item.reason && item.action !== 'fix' ? ' · reason: ' + item.reason : '';
  switch (item.action) {
    case 'add':
      return who + ' added ' + what(item.after) + (item.photo ? ' · ' + item.photo : '');
    case 'edit': {
      const c = changes(item.before, item.after);
      if (item.photo) c.push(item.photo);
      return who + ' edited ' + item.before.category + ' (' + shortDate(item.before.date) + ')' + (c.length ? ': ' + c.join(', ') : '') + why;
    }
    case 'delete':
      return who + ' moved to the bin: ' + what(item.before) + why;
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
    case 'bill-add':
      return who + ' added a bill' + (item.what ? ': ' + item.what : '');
    case 'bill-none':
      return who + ' marked "No bill"' + (item.what ? ': ' + item.what : '');
    case 'bill-join':
      return who + ' put a waiting bill on its payment' + (item.what ? ': ' + item.what : '');
    case 'bill-remove':
      return who + ' took away ' + (item.none ? 'a "No bill" mark' : 'a bill') + (item.what ? ': ' + item.what : '');
    case 'lock':
      return who + ' locked ' + monthLabel(item.month) + ': only the owner can change its entries now';
    case 'unlock':
      return who + ' unlocked ' + monthLabel(item.month);
    case 'checks':
      return who + ' set the bill photo check: cash out over ' + rupees(toPaise((item.after && item.after.billPhotoOver) || 0)) + ' asks for a photo';
    default:
      return who + ' made a change';
  }
}
