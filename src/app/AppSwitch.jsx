// Every app's header has a switch to the other apps this login opens, and to the web app's Home
// (Needs a look: what needs you from every app, laid out for the phone too). Not inside the web
// app, whose menu does this.
import { useState } from 'preact/hooks';
import { Sheet } from './ui.jsx';
import { inDesk } from './desk.js';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/';

// The apps a login opens: { id, icon, name, sub, path }.
export function appList(access) {
  const office = access.master || access.can('pnl') || access.can('sal_pay') || access.sees('cash_') || access.sees('bank_');
  const production = access.can('sal_sheet') || access.can('sal_beam') || access.can('sal_challan') || access.can('sal_design');
  return [
    office && { id: 'desk', icon: '🏠', name: 'Needs a look', sub: 'What needs you, from every app', path: 'desk/' },
    (access.sees('cash_') || access.sees('bank_')) && { id: 'cash', icon: '📒', name: 'Cashbook', sub: 'Cash entries, count and bank', path: '' },
    access.can('sal_pay') && { id: 'salary', icon: '💰', name: 'Salary', sub: 'Sheet, pay, advance, beams, challans', path: 'salary/' },
    production && { id: 'production', icon: '🏭', name: 'Production', sub: "Today's checklist, sheet, beams, challans", path: 'production/' },
    access.can('pnl') && { id: 'pnl', icon: '📊', name: 'P&L', sub: 'Profit and loss, loans, setup', path: 'pnl/' },
  ].filter(Boolean);
}

// Turned off (owner, 23 Dec 2026: "I don't want it"): each app opens from its own icon.
const SHOW_SWITCH = false;

export function AppSwitch({ access, here, local }) {
  const [open, setOpen] = useState(false);
  if (!SHOW_SWITCH || inDesk || !access || !access.ready) return null;
  const apps = appList(access).filter((a) => a.id !== here);
  if (!apps.length) return null;
  // The trial copy keeps its ?as= / ?role= so the other app opens as the same trial login.
  const tail = local && typeof location !== 'undefined' ? location.search : '';
  return (
    <>
      <button class="appsbtn" onClick={() => setOpen(true)} aria-label="Open another app">⇄ Apps</button>
      {open && (
        <Sheet title="Open another app" onClose={() => setOpen(false)}>
          <div class="card applist">
            {apps.map((a) => (
              <a key={a.id} class="linkrow approw" href={BASE + a.path + tail}>
                <span class="app-ic">{a.icon}</span>
                <span class="grow">
                  <b>{a.name}</b>
                  <small>{a.sub}</small>
                </span>
                <span>›</span>
              </a>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}
