import { Sheet } from '../app/ui.jsx';
import { RulesSteps, useLogins } from '../app/OwnLogin.jsx';

// P&L › Setup › Safety rules (the master only): whether Firebase has this app's rules, and one tap
// to update them or put the old ones back; copy and paste stay as the other way.
export function RulesSheet({ ctx, onClose }) {
  const { logins } = useLogins();
  return (
    <Sheet title="Safety rules" onClose={onClose}>
      <p class="small" style="margin-top:-6px">
        Firebase checks every read and change against these rules: who may see or change what. Your personal and trading accounts open only with your own login.
      </p>
      <div class="card">
        <RulesSteps ctx={ctx} logins={logins} />
      </div>
    </Sheet>
  );
}
