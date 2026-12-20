// Logins and what each may do. The master login (your own) may do everything; every other login
// gets, per area, the rights ticked in P&L › Setup › Logins: See, Add, Edit, Delete.
// Firebase's safety rules (firestore.rules) check the same rights on every read and write; the
// apps only hide what a login can't use.

export const RIGHTS = ['see', 'add', 'edit', 'delete'];
export const RIGHT_NAMES = { see: 'See', add: 'Add', edit: 'Edit', delete: 'Delete' };
const CHANGES = ['add', 'edit', 'delete'];

export const AREAS = [
  { id: 'cash_jacquard', name: 'Cashbook · Jacquard', short: 'Cashbook J', what: 'Entries, cash counts, categories, the bin' },
  { id: 'cash_viscose', name: 'Cashbook · Viscose', short: 'Cashbook V', what: 'Entries, cash counts, categories, the bin' },
  { id: 'bank_jacquard', name: 'Bank · Jacquard', short: 'Bank J', what: 'Statements, names, categories, accounts' },
  { id: 'bank_viscose', name: 'Bank · Viscose', short: 'Bank V', what: 'Statements, names, categories, accounts' },
  { id: 'sal_sheet', name: 'Salary · daily sheet', short: 'Daily sheet', what: 'Meters, attendance, meter reading, machine designs; the Production link' },
  { id: 'sal_staff', name: 'Salary · workers & machines', short: 'Workers & machines', what: 'Workers, machines, machine groups: no money' },
  { id: 'sal_beam', name: 'Salary · beams', short: 'Beams', what: 'Beam pessing, card photos, checking Beam beran reports: no money' },
  { id: 'sal_challan', name: 'Salary · challans', short: 'Challans', what: 'Delivery challans for job work, with their photos: no money' },
  { id: 'sal_bill', name: 'Salary · invoices', short: 'Invoices', what: 'Invoice no. and date on the challans, with the party prices and amounts, checked against Vyapar. Seeing it also shows the challans; only the master sets prices' },
  { id: 'sal_pay', name: 'Salary · pay', short: 'Salary pay', what: 'Salaries, PINs, design rates, pessing charges, pay, upad' },
  { id: 'sal_design', name: 'Salary · designs', short: 'Designs', what: 'The design library: saree design files, versions, voice notes, sending a design to looms. Seeing it also shows the machines' },
  { id: 'pnl', name: 'P&L & loans', short: 'P&L', what: 'P&L, loans, links, the P&L setup. Seeing it also reads the jacquard cashbook, passbook and salaries it is worked out from' },
];
export const AREA_IDS = AREAS.map((a) => a.id);
export const AREA_BY_ID = Object.fromEntries(AREAS.map((a) => [a.id, a]));

// Ticks kept tidy: only known areas and rights, in order; Add, Edit or Delete bring See with them.
export function tidyAreas(areas) {
  const out = {};
  for (const id of AREA_IDS) {
    const got = new Set(Array.isArray(areas && areas[id]) ? areas[id] : []);
    if (CHANGES.some((r) => got.has(r))) got.add('see');
    const list = RIGHTS.filter((r) => got.has(r));
    if (list.length) out[id] = list;
  }
  return out;
}

export const EVERYTHING = Object.fromEntries(AREA_IDS.map((id) => [id, [...RIGHTS]]));
// What a supervisor could do before logins had ticks: the daily sheet, and see the workers and machines.
// Beams and challans came later; supervisors pass beams, check Beam finished reports and enter the
// delivery challans too.
export const SUPERVISOR = { sal_sheet: [...RIGHTS], sal_staff: ['see'], sal_beam: [...RIGHTS], sal_challan: [...RIGHTS] };

export const PRESETS = [
  { id: 'all', name: 'Everything', areas: EVERYTHING },
  { id: 'supervisor', name: 'Supervisor', areas: SUPERVISOR },
  { id: 'see', name: 'See only', areas: Object.fromEntries(AREA_IDS.map((id) => [id, ['see']])) },
  { id: 'none', name: 'Nothing', areas: {} },
];

// One tick switched: See off takes the others with it; Add, Edit or Delete on brings See.
export function toggleRight(areas, area, right) {
  const cur = new Set((areas && areas[area]) || []);
  if (cur.has(right)) {
    if (right === 'see') cur.clear();
    else cur.delete(right);
  } else {
    cur.add(right);
    if (right !== 'see') cur.add('see');
  }
  const next = { ...(areas || {}), [area]: RIGHTS.filter((r) => cur.has(r)) };
  if (!next[area].length) delete next[area];
  return next;
}

export const sameAreas = (a, b) => JSON.stringify(tidyAreas(a)) === JSON.stringify(tidyAreas(b));

// A login's rights as the apps use them. can(area, right): right is see (default), add, edit or delete.
export function makeAccess({ ready = true, master = false, areas = {}, legacy = false, newRules = false, email = '' } = {}) {
  const tidy = master ? EVERYTHING : tidyAreas(areas);
  const can = (area, right = 'see') => !!ready && (master || (tidy[area] || []).includes(right));
  const canChange = (area) => CHANGES.some((r) => can(area, r));
  return {
    ready,
    master,
    legacy,
    newRules,
    email,
    areas: tidy,
    can,
    canChange,
    // Any area whose id starts with this (cash_, bank_, sal_) can be seen.
    sees: (prefix) => AREA_IDS.some((id) => id.startsWith(prefix) && can(id)),
  };
}

// Before a login's ticks are saved (or before the new safety rules are published) the rules give it
// what it had before: the shared cashbook login everything, a supervisor the daily sheet.
export function legacyAreas({ ownerReadable, supervisor }) {
  if (ownerReadable) return EVERYTHING;
  if (supervisor) return SUPERVISOR;
  return {};
}

// A login's access, worked out from what it could read: its own access document, the jacquard book
// (its logins record names the master; only owners could read it before the logins page) and the
// salary settings (the old supervisors list). Each is { ready, data, error } as watchDoc gives it.
// personal: the personal and trading passbook (bank/personal), which Firebase's rules open only to the
// master. A login Firebase lets in there is the master, whatever email the logins record holds (it
// may be an older one); a login Firebase refuses there is not, even if the record names it.
export function accessFrom({ email, own, book, config, personal }) {
  const me = String(email || '').toLowerCase();
  const logins = book && !book.error && book.data ? book.data.logins : null;
  const opensPersonal = !!(personal && personal.ready && !personal.error && !personal.fromCache);
  const refusedPersonal = !!(personal && personal.error);
  const recorded = !!(me && logins && logins.me && String(logins.me).toLowerCase() === me);
  const master = opensPersonal || (recorded && !refusedPersonal);
  // The old rules refuse to read the access documents at all; the new ones let a login read its own.
  const newRules = !!(own && own.ready && !own.error);
  if (master) return makeAccess({ master: true, newRules, email: me });
  if (own && own.data) return makeAccess({ areas: own.data.removed ? {} : own.data.areas, newRules, email: me });
  const supervisors = (config && !config.error && config.data && config.data.supervisors) || [];
  const areas = legacyAreas({ ownerReadable: !!(book && book.ready && !book.error), supervisor: supervisors.includes(me) });
  return makeAccess({ areas, legacy: true, newRules, email: me });
}

// In a few words, for the list of logins.
export function rightsSummary(areas) {
  const t = tidyAreas(areas);
  const ids = Object.keys(t);
  if (!ids.length) return 'Nothing';
  if (sameAreas(t, EVERYTHING)) return 'Everything';
  return ids.map((id) => AREA_BY_ID[id].short + ': ' + (t[id].length === RIGHTS.length ? 'all' : t[id].map((r) => RIGHT_NAMES[r]).join(', '))).join(' · ');
}

// What changing one box does: fill an empty one (add), change a filled one (edit) or empty it (delete).
export function changeKind(before, after) {
  const empty = (v) => v == null || v === '';
  if (empty(before) && empty(after)) return null;
  if (empty(before)) return 'add';
  if (empty(after)) return 'delete';
  return JSON.stringify(before) === JSON.stringify(after) ? null : 'edit';
}

// The name a login writes on what it saves (the "by" on every entry and history line). A person's
// own login has one: the name given in P&L › Setup › Logins, and for the master their own name, set
// on the same page (Gaurav until it is changed). The shared login, used by several people, has none,
// so each phone still says who is using it. own: the login's access document as watchDoc gives it.
export const MASTER_NAME = 'Gaurav';
export function personName({ access, email, own, logins }) {
  if (!access || !access.ready) return '';
  const me = String(email || '').trim().toLowerCase();
  if (!me) return '';
  if (logins && logins.shared && String(logins.shared).trim().toLowerCase() === me) return '';
  if (access.master) return String((logins && logins.meName) || MASTER_NAME).trim().slice(0, 40);
  const d = own && own.ready && !own.error ? own.data : null;
  return d && !d.removed ? String(d.name || '').trim().slice(0, 40) : '';
}

// The words a login sees when it may not do something.
export const NOT_ALLOWED = {
  add: "This login can't add here.",
  edit: "This login can't change what is saved here.",
  delete: "This login can't delete here.",
};

export const validEmail = (e) => /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(String(e || '').trim());
