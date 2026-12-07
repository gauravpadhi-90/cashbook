// Dates are plain "YYYY-MM-DD" text in India time (IST, UTC+5:30).

const IST_MIN = 330;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n) => (n < 10 ? '0' : '') + n;

function parse(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fmt(date) {
  return date.getUTCFullYear() + '-' + pad(date.getUTCMonth() + 1) + '-' + pad(date.getUTCDate());
}

export function todayIST(now = Date.now()) {
  return fmt(new Date(now + IST_MIN * 60000));
}

export function addDays(ymd, n) {
  const d = parse(ymd);
  d.setUTCDate(d.getUTCDate() + n);
  return fmt(d);
}

export function daysBetween(a, b) {
  return Math.round((parse(b) - parse(a)) / 86400000);
}

export function isDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && fmt(parse(s)) === s;
}

export function weekday(ymd) {
  return parse(ymd).getUTCDay();
}

export function dayNumber(ymd) {
  return parse(ymd).getUTCDate();
}

export function monthKey(ymd) {
  return ymd.slice(0, 7);
}

export function shiftMonth(key, n) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1);
}

export function monthDays(key) {
  const [y, m] = key.split('-').map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out = [];
  for (let i = 1; i <= count; i++) out.push(key + '-' + pad(i));
  return out;
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return MONTHS[m - 1] + ' ' + y;
}

export function prettyDate(ymd) {
  const d = parse(ymd);
  return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}

export function prettyDay(ymd) {
  return DAYS[weekday(ymd)] + ', ' + prettyDate(ymd);
}

// Times are shown in India time, whatever the phone's own time zone.
export function dateOfMs(ms) {
  return fmt(new Date(ms + IST_MIN * 60000));
}

export function timeIST(ms) {
  const d = new Date(ms + IST_MIN * 60000);
  let h = d.getUTCHours();
  const ap = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  return h + ':' + pad(d.getUTCMinutes()) + ' ' + ap;
}

export function shortDate(ymd) {
  const d = parse(ymd);
  return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
}

// "7 Dec, 8:42 pm"
export function stampIST(ms) {
  return shortDate(dateOfMs(ms)) + ', ' + timeIST(ms);
}

// "07-12-2026", the way dates are written in India.
export function ddmmyyyy(ymd) {
  const [y, m, d] = ymd.split('-');
  return d + '-' + m + '-' + y;
}

// "07/12": day and month, for narrow columns.
export function ddmm(ymd) {
  return ymd.slice(8, 10) + '/' + ymd.slice(5, 7);
}

export function lastDayOfMonth(key) {
  const days = monthDays(key);
  return days[days.length - 1];
}

// "Mon 7 Dec"
export function dayShort(ymd) {
  return DAYS[weekday(ymd)] + ' ' + shortDate(ymd);
}
