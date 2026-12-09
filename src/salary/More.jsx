import { useEffect, useState } from 'preact/hooks';
import { sal } from './store.js';
import { KINDS, sortByName, designOn, newPin, validPin, newMasterPin, validMasterPin, cardIndex, officeGroups } from '../lib/salary.js';
import { describeSalaryLog } from '../store/salaryActions.js';
import { rupees, toPaise } from '../lib/ledger.js';
import { shortDate, stampIST } from '../lib/dates.js';
import { Sheet, NamePicker, run, errorText } from '../app/ui.jsx';

function WorkerForm({ ctx, worker, onClose }) {
  const { data, toast, name } = ctx;
  const old = worker || null;
  // What this login may change: his name, kind and whether he still works here (workers & machines),
  // his salary and job card PIN (pay). Switching a worker off also needs only Delete.
  const staffEdit = old ? ctx.can('sal_staff', 'edit') : ctx.can('sal_staff', 'add');
  const canOff = staffEdit || (old && ctx.can('sal_staff', 'delete'));
  const seesPay = ctx.can('sal_pay');
  const payEdit = seesPay && (old ? ctx.can('sal_pay', 'edit') : ctx.can('sal_pay', 'add') || ctx.can('sal_pay', 'edit'));
  const oldPay = old ? data.workerPay[old.id] || null : null;
  const usedPins = Object.entries(data.workerPay).filter(([id]) => id !== '_master' && (!old || id !== old.id)).map(([, p]) => p.pin);
  const [wname, setWname] = useState(old ? old.name : '');
  const [kind, setKind] = useState(old ? old.kind : 'meter');
  const [amount, setAmount] = useState(oldPay && oldPay.amount ? String(oldPay.amount) : '');
  const [pin, setPin] = useState(oldPay && oldPay.pin ? oldPay.pin : payEdit ? newPin(usedPins) || '' : '');
  const [active, setActive] = useState(old ? old.active !== false : true);
  const [busy, setBusy] = useState(false);
  const any = staffEdit || payEdit || canOff;

  async function save() {
    const n = wname.trim();
    if (!n) return toast('Enter the name.');
    if (payEdit) {
      if (kind !== 'meter' && !(Number(amount) > 0)) return toast(kind === 'monthly' ? 'Enter the monthly salary.' : 'Enter the daily wage.');
      if (!validPin(pin)) return toast('The PIN must be 4 digits.');
      if (usedPins.includes(pin)) return toast('Another worker has this PIN.');
    }
    const mnames = {};
    for (const m of data.machineList) mnames[m.id] = m.name;
    setBusy(true);
    try {
      await sal.saveWorker({
        worker: { id: old ? old.id : undefined, name: n, kind, active },
        pay: { amount: kind === 'meter' ? 0 : Number(amount), pin },
        parts: { staff: staffEdit || canOff, pay: payEdit },
        old,
        oldPay,
        days: data.days,
        machineNames: mnames,
        pays: data.pays,
        by: name,
        office: data.workerPay._master
          ? { id: data.workerPay._master.listId, others: cardIndex(data.workerList.filter((w) => !old || w.id !== old.id), data.workerPay) }
          : null,
      });
      toast(old ? 'Saved.' : 'Worker added.');
      onClose();
    } catch (e) {
      toast(errorText(e));
      setBusy(false);
    }
  }

  return (
    <Sheet title={!any ? (old ? old.name : 'Worker') : old ? 'Edit worker' : 'New worker'} onClose={onClose}>
      <fieldset class="plainset" disabled={!staffEdit}>
        <label class="f">Name
          <input value={wname} onInput={(e) => setWname(e.target.value)} />
        </label>
        <div class="seg">
          {Object.entries(KINDS).map(([k, label]) => (
            <button key={k} class={kind === k ? 'on md' : ''} onClick={() => setKind(k)}>{label}</button>
          ))}
        </div>
      </fieldset>
      {seesPay && (
        <fieldset class="plainset" disabled={!payEdit}>
          {kind !== 'meter' && (
            <label class="f">{kind === 'monthly' ? 'Monthly salary (₹)' : 'Daily wage (₹)'}
              <input type="number" inputMode="decimal" min="0" step="1" value={amount} onInput={(e) => setAmount(e.target.value)} />
            </label>
          )}
          {kind === 'meter' && <p class="small muted" style="margin-top:-4px">Paid per meter at the rate of the design on the machine.</p>}
          <label class="f">Job card PIN (4 digits)
            <div class="row" style="gap:8px;margin-top:4px">
              <input class="plain grow" inputMode="numeric" maxLength={4} value={pin} onInput={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
              <button class="btn small alt" onClick={() => setPin(newPin(usedPins) || '')}>New PIN</button>
            </div>
          </label>
          <p class="small muted" style="margin-top:-6px">He types this PIN to see his own job card. Changing it moves his card to the new PIN.</p>
        </fieldset>
      )}
      {!seesPay && !old && <p class="small muted">His salary and job card PIN are set by a login that may change pay.</p>}
      {old && (
        <label class="row" style="gap:10px;margin-bottom:12px">
          <input type="checkbox" checked={active} disabled={!canOff} onChange={(e) => setActive(e.target.checked)} /> Still working here
        </label>
      )}
      {any ? <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button> : <p class="small muted">This login can see the workers but not change them.</p>}
    </Sheet>
  );
}

// The office's master PIN: opens every worker's job card on the job card page.
function MasterPinCard({ ctx }) {
  const { data, toast, name } = ctx;
  const master = data.workerPay._master || null;
  const [edit, setEdit] = useState(false);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);

  async function save() {
    if (!validMasterPin(pin)) return toast('Use 6 digits that are not easy to guess.');
    if (master && master.pin === pin) return setEdit(false);
    setBusy(true);
    try {
      await sal.setMasterPin({ pin, old: master, index: cardIndex(data.workerList, data.workerPay), groups: officeGroups((data.config || {}).machineGroups, data.machines) }, name);
      toast('Master PIN saved.');
      setEdit(false);
    } catch (e) {
      toast(errorText(e));
    }
    setBusy(false);
  }
  function remove() {
    if (!sure) return setSure(true);
    setSure(false);
    run(sal.removeMasterPin(master, name), toast, 'Master PIN removed.');
  }

  return (
    <div class="card">
      <div class="row">
        <b class="grow">Office master PIN</b>
        {master ? <b class="masterpin">{master.pin}</b> : <span class="small muted">Not set</span>}
      </div>
      <p class="small muted" style="margin:6px 0 10px">Opens every worker's job card and his total pay. On the job card page tap Office and type it. Keep it to yourself.</p>
      {!edit ? (
        <div class="row" style="gap:8px">
          {ctx.can('sal_pay', 'edit') && <button class="btn small alt" onClick={() => { setPin(newMasterPin()); setEdit(true); setSure(false); }}>{master ? 'Change' : 'Set master PIN'}</button>}
          {master && ctx.can('sal_pay', 'delete') && <button class="btn small alt" onClick={remove}>{sure ? 'Tap again to remove' : 'Remove'}</button>}
        </div>
      ) : (
        <div>
          <div class="row" style="gap:8px">
            <input class="plain grow" inputMode="numeric" maxLength={6} value={pin} aria-label="Master PIN" onInput={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} />
            <button class="btn small alt" onClick={() => setPin(newMasterPin())}>New PIN</button>
          </div>
          <div class="row" style="gap:8px;margin-top:8px">
            <button class="btn small" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
            <button class="btn small alt" onClick={() => setEdit(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function WorkersSheet({ ctx, onClose }) {
  const { data } = ctx;
  const [form, setForm] = useState(null);
  const list = sortByName(data.workerList);
  return (
    <Sheet title="Workers" onClose={onClose}>
      {ctx.can('sal_pay') && <MasterPinCard ctx={ctx} />}
      {ctx.can('sal_staff', 'add') && <button class="btn" style="margin-bottom:12px" onClick={() => setForm({})}>+ Add worker</button>}
      <div class="card">
        {!list.length && <div class="empty">No workers yet.</div>}
        {list.map((w) => {
          const p = data.workerPay[w.id] || {};
          return (
            <button class="entry" key={w.id} onClick={() => setForm({ worker: w })}>
              <div class="grow">
                <div class="cat">{w.name}{w.active === false ? ' (left)' : ''}</div>
                <div class="meta">{KINDS[w.kind]}{w.kind !== 'meter' && p.amount ? ' · ' + rupees(toPaise(p.amount)) + (w.kind === 'monthly' ? '/month' : '/day') : ''}</div>
              </div>
              {ctx.can('sal_pay') && <div class="small muted">PIN {p.pin || '—'}</div>}
            </button>
          );
        })}
      </div>
      {form && <WorkerForm ctx={ctx} worker={form.worker} onClose={() => setForm(null)} />}
    </Sheet>
  );
}

function DesignsSheet({ ctx, onClose }) {
  const { data, toast, name } = ctx;
  const [edit, setEdit] = useState(null);
  const [dname, setDname] = useState('');
  const [rate, setRate] = useState('');
  const [active, setActive] = useState(true);
  const list = sortByName(data.designList);
  const open = (d) => {
    setEdit(d || {});
    setDname(d ? d.name : '');
    setRate(d ? String(d.rate) : '');
    setActive(d ? d.active !== false : true);
  };
  const may = edit && (edit.id ? ctx.can('sal_pay', 'edit') : ctx.can('sal_pay', 'add'));
  function save() {
    if (!dname.trim()) return toast('Enter the design name.');
    if (!(Number(rate) > 0)) return toast('Enter the rate per meter.');
    run(sal.saveDesign({ id: edit.id, name: dname.trim(), rate: Number(rate), active }, name, !edit.id), toast, 'Saved.');
    setEdit(null);
  }
  return (
    <Sheet title="Designs and rates" onClose={onClose}>
      {ctx.can('sal_pay', 'add') && <button class="btn" style="margin-bottom:12px" onClick={() => open(null)}>+ Add design</button>}
      <div class="card">
        {!list.length && <div class="empty">No designs yet.</div>}
        {list.map((d) => (
          <button class="entry" key={d.id} onClick={() => open(d)}>
            <div class="grow"><div class="cat">{d.name}{d.active === false ? ' (not used)' : ''}</div></div>
            <div class="amt">₹{d.rate}/m</div>
          </button>
        ))}
      </div>
      {edit && (
        <Sheet title={!may ? edit.name || 'Design' : edit.id ? 'Edit design' : 'New design'} onClose={() => setEdit(null)}>
          <fieldset class="plainset" disabled={!may}>
            <label class="f">Design name
              <input value={dname} onInput={(e) => setDname(e.target.value)} />
            </label>
            <label class="f">Rate per meter (₹)
              <input type="number" inputMode="decimal" min="0" step="0.01" value={rate} onInput={(e) => setRate(e.target.value)} />
            </label>
            {edit.id && <p class="small muted" style="margin-top:-6px">A new rate also changes pay for days not yet paid.</p>}
            {edit.id && (
              <label class="row" style="gap:10px;margin-bottom:12px">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> In use
              </label>
            )}
          </fieldset>
          {may ? <button class="btn" onClick={save}>Save</button> : <p class="small muted">This login can see the designs but not change them.</p>}
        </Sheet>
      )}
    </Sheet>
  );
}

// Design names, with their rates when this login sees pay (otherwise the names kept for the sheet).
function designInfo(ctx) {
  const { data } = ctx;
  if (ctx.can('sal_pay')) return data.designs;
  const out = {};
  for (const [id, d] of Object.entries(ctx.designNames || {})) out[id] = { id, name: d.name, active: d.active };
  return out;
}
const designWords = (d) => (d ? d.name + (d.rate != null ? ' · ₹' + d.rate + '/m' : '') : '');

function MachineForm({ ctx, machine, onClose }) {
  const { today, toast, name } = ctx;
  const info = designInfo(ctx);
  const edit = machine ? ctx.can('sal_staff', 'edit') : ctx.can('sal_staff', 'add');
  const canOff = edit || (machine && ctx.can('sal_staff', 'delete'));
  // The design from a date is also set on the daily sheet.
  const canDesign = ctx.can('sal_staff', 'edit') || ctx.can('sal_sheet', 'edit');
  const [mname, setMname] = useState(machine ? machine.name : '');
  const [active, setActive] = useState(machine ? machine.active !== false : true);
  const [designId, setDesignId] = useState('');
  const [from, setFrom] = useState(today);
  const designs = sortByName(Object.values(info).filter((d) => d.active !== false));
  const current = machine ? designOn(machine, today) : null;

  function saveMachine() {
    if (!mname.trim()) return toast('Enter the machine name or number.');
    run(sal.saveMachine({ id: machine ? machine.id : undefined, name: mname.trim(), active, designs: machine ? machine.designs || [] : [] }, name, !machine), toast, 'Saved.');
    onClose();
  }
  function setDesign() {
    if (!designId) return toast('Choose a design.');
    if (!from || from > today) return toast('Choose a date that is not in the future.');
    run(sal.setMachineDesign(machine, designId, from, info[designId].name, name), toast, 'Design set.');
    setDesignId('');
  }

  return (
    <Sheet title={machine ? machine.name : 'New machine'} onClose={onClose}>
      <fieldset class="plainset" disabled={!edit}>
        <label class="f">Machine name or number
          <input value={mname} onInput={(e) => setMname(e.target.value)} placeholder="M1" />
        </label>
      </fieldset>
      {machine && (
        <label class="row" style="gap:10px;margin-bottom:12px">
          <input type="checkbox" checked={active} disabled={!canOff} onChange={(e) => setActive(e.target.checked)} /> Running
        </label>
      )}
      {(edit || canOff) && <button class="btn" onClick={saveMachine}>Save</button>}

      {machine && (
        <div class="card" style="margin-top:14px">
          <h3 class="h3">Design on this machine</h3>
          <p class="small muted" style="margin:-4px 0 8px">Now: <b>{current && info[current] ? designWords(info[current]) : 'none set'}</b></p>
          {canDesign && (
            <>
              <label class="f">New design
                <select value={designId} onChange={(e) => setDesignId(e.target.value)}>
                  <option value="">Choose a design</option>
                  {designs.map((d) => <option key={d.id} value={d.id}>{designWords(d)}</option>)}
                </select>
              </label>
              <label class="f">From date
                <input type="date" value={from} max={today} onInput={(e) => setFrom(e.target.value)} />
              </label>
              <button class="btn alt" onClick={setDesign}>Set design from this date</button>
            </>
          )}
          {(machine.designs || []).length > 0 && (
            <div style="margin-top:10px">
              {(machine.designs || []).slice().reverse().map((d) => (
                <div class="pl small" key={d.from}><span>From {shortDate(d.from)}</span><b>{info[d.designId] ? info[d.designId].name : '?'}</b></div>
              ))}
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

function MachinesSheet({ ctx, onClose }) {
  const { data, today } = ctx;
  const [form, setForm] = useState(null);
  const [group, setGroup] = useState(null);
  const groups = [...((data.config && data.config.machineGroups) || [])].sort((a, b) => String(a.name).localeCompare(String(b.name), 'en', { numeric: true }));
  const list = sortByName(data.machineList);
  const info = designInfo(ctx);
  const groupsEdit = ctx.can('sal_staff', 'edit') || ctx.can('sal_staff', 'add');
  return (
    <Sheet title="Machines" onClose={onClose}>
      {ctx.can('sal_staff', 'add') && <button class="btn" style="margin-bottom:12px" onClick={() => setForm({})}>+ Add machine</button>}
      <div class="card">
        {!list.length && <div class="empty">No machines yet.</div>}
        {list.map((m) => {
          const d = designOn(m, today);
          return (
            <button class="entry" key={m.id} onClick={() => setForm({ machine: m })}>
              <div class="grow">
                <div class="cat">{m.name}{m.active === false ? ' (stopped)' : ''}</div>
                <div class="meta">{d && info[d] ? designWords(info[d]) : 'No design set'}</div>
              </div>
              <span class="muted">›</span>
            </button>
          );
        })}
      </div>
      <h3 class="h3" style="margin-top:18px">Machine groups</h3>
      <p class="small muted" style="margin:-4px 0 8px">For the office view of the job card page. For example Line 1 = M1 to M4.</p>
      <div class="card">
        {!groups.length && <div class="empty">No groups yet.</div>}
        {groups.map((g) => (
          <button class="entry" key={g.id} disabled={!groupsEdit && !ctx.can('sal_staff', 'delete')} onClick={() => setGroup(g)}>
            <div class="grow">
              <div class="cat">{g.name}</div>
              <div class="meta">{groupMachineNames(g, data.machines) || 'No machines'}</div>
            </div>
            {(groupsEdit || ctx.can('sal_staff', 'delete')) && <span class="muted">›</span>}
          </button>
        ))}
      </div>
      {ctx.can('sal_staff', 'add') && <button class="btn alt" onClick={() => setGroup({})}>+ New group</button>}
      {form && <MachineForm ctx={ctx} machine={form.machine && data.machines[form.machine.id]} onClose={() => setForm(null)} />}
      {group && <GroupForm ctx={ctx} group={group} onClose={() => setGroup(null)} />}
    </Sheet>
  );
}

const groupMachineNames = (g, machines) =>
  sortByName((g.machineIds || []).map((id) => machines[id]).filter(Boolean)).map((m) => m.name).join(', ');

// One machine group: its name and the machines in it.
function GroupForm({ ctx, group, onClose }) {
  const { data, toast, name } = ctx;
  const all = (data.config && data.config.machineGroups) || [];
  const isNew = !group.id;
  const [title, setTitle] = useState(group.name || '');
  const [picked, setPicked] = useState(() => new Set(group.machineIds || []));
  const [sure, setSure] = useState(false);
  const list = sortByName(data.machineList.filter((m) => m.active !== false || picked.has(m.id)));
  const toggle = (id) => {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };
  function save() {
    const n = title.trim();
    if (!n) return toast('Give the group a name.');
    if (!picked.size) return toast('Pick at least one machine.');
    if (all.some((g) => g.id !== group.id && g.name.toLowerCase() === n.toLowerCase())) return toast('There is already a group with that name.');
    const g = { id: group.id || 'g' + Date.now().toString(36), name: n, machineIds: [...picked] };
    const next = isNew ? all.concat(g) : all.map((x) => (x.id === g.id ? g : x));
    const change = (isNew ? 'added machine group ' : 'changed machine group ') + n + ' (' + groupMachineNames(g, data.machines) + ')';
    run(sal.saveMachineGroups(next, name, change), toast, isNew ? 'Group added.' : 'Saved.');
    onClose();
  }
  function remove() {
    if (!sure) return setSure(true);
    run(sal.saveMachineGroups(all.filter((x) => x.id !== group.id), name, 'removed machine group ' + group.name), toast, 'Group removed.');
    onClose();
  }
  return (
    <Sheet title={isNew ? 'New machine group' : group.name} onClose={onClose}>
      <label class="f">
        Name
        <input value={title} placeholder="Line 1" onInput={(e) => setTitle(e.target.value)} />
      </label>
      <div class="small muted" style="margin:4px 0 8px">Machines in this group</div>
      <div class="pickgrid">
        {list.map((m) => (
          <button key={m.id} class={picked.has(m.id) ? 'on' : ''} onClick={() => toggle(m.id)}>{m.name}</button>
        ))}
      </div>
      {!list.length && <div class="empty">Add machines first.</div>}
      {(isNew ? ctx.can('sal_staff', 'add') : ctx.can('sal_staff', 'edit')) && <button class="btn" style="margin-top:14px" onClick={save}>Save</button>}
      {!isNew && ctx.can('sal_staff', 'delete') && (
        <button class="btn alt" style="margin-top:8px" onClick={remove}>{sure ? 'Tap again to remove the group' : 'Remove group'}</button>
      )}
    </Sheet>
  );
}

function HistorySheet({ onClose }) {
  const [st, setSt] = useState({ ready: false, items: [] });
  useEffect(() => sal.watchCol(['log'], setSt), []);
  const items = st.items.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 200);
  return (
    <Sheet title="Change history" onClose={onClose}>
      <div class="card">
        {!st.ready && <div class="empty">Loading…</div>}
        {st.ready && !items.length && <div class="empty">No changes yet.</div>}
        {items.map((it) => (
          <div class="hist" key={it.id}>
            <div class="small muted">{it.at ? stampIST(it.at) : ''}</div>
            <div>{describeSalaryLog(it)}</div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

function cardLink() {
  return new URL('card/', location.href.split('?')[0].replace(/[^/]*$/, '')).href;
}

export function MoreView({ ctx }) {
  const { name, setName, toast, access, production } = ctx;
  const seesStaff = !production && (ctx.can('sal_staff') || ctx.can('sal_pay'));
  const [sheet, setSheet] = useState('');
  const [changing, setChanging] = useState(false);
  const link = cardLink();

  async function shareLink() {
    try {
      if (navigator.share) await navigator.share({ title: 'Job card', text: 'Open your job card with your PIN: ' + link, url: link });
      else {
        await navigator.clipboard.writeText(link);
        toast('Link copied.');
      }
    } catch (e) {
      /* cancelled */
    }
  }

  return (
    <div class="page">
      <div class="card">
        <h2>This phone</h2>
        <p class="muted" style="margin-top:-4px">Changes from this phone are marked <b>{name}</b>.</p>
        {changing ? <NamePicker current={name} onPick={(n) => { setName(n); setChanging(false); }} /> : <button class="btn small alt" onClick={() => setChanging(true)}>Change name</button>}
      </div>

      {!production && (seesStaff || ctx.can('pnl') || access.master) && (
        <div class="card">
          {seesStaff && <button class="linkrow" onClick={() => setSheet('workers')}>👷 {ctx.can('sal_pay') ? 'Workers and PINs' : 'Workers'} <span>›</span></button>}
          {ctx.can('sal_pay') && <button class="linkrow" onClick={() => setSheet('designs')}>🧵 Designs and rates <span>›</span></button>}
          {ctx.can('sal_staff') && <button class="linkrow" onClick={() => setSheet('machines')}>⚙️ Machines and their designs <span>›</span></button>}
          {access.master && <a class="linkrow" href="../pnl/#logins">🔐 Logins (in the P&L app) <span>›</span></a>}
          {(ctx.can('sal_pay') || ctx.can('pnl')) && <button class="linkrow" onClick={() => setSheet('history')}>🕘 Change history <span>›</span></button>}
        </div>
      )}

      {seesStaff && (
      <div class="card">
        <h2>Workers' job card</h2>
        <p class="small muted" style="margin:-4px 0 8px">Every worker opens this one link and types his own 4-digit PIN to see his meters and pay.</p>
        <p class="small" style="word-break:break-all;margin:0 0 10px"><b>{link}</b></p>
        <button class="btn alt" onClick={shareLink}>Share the link</button>
      </div>
      )}

      {!production && ctx.can('pnl') && <a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-bottom:12px" href="../pnl/">Open the P&L</a>}
      {!production && (access.sees('cash_') || access.sees('bank_')) && <a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin-bottom:12px" href="../">Open the cashbook</a>}
      {sal.mode === 'firebase' && <button class="btn alt" onClick={() => sal.signOut()}>Sign out</button>}
      {sal.mode === 'local' && <p class="small muted">Trial mode: data stays in this browser only.</p>}

      {sheet === 'workers' && <WorkersSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'designs' && <DesignsSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'machines' && <MachinesSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'history' && <HistorySheet onClose={() => setSheet('')} />}
    </div>
  );
}
