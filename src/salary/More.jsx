import { DesignChangeNote } from './DesignChange.jsx';
import { PageRows } from './PageRows.jsx';
import { useEffect, useState } from 'preact/hooks';
import { sal, beamStore, files } from './store.js';
import { patternEnds, patternText, cleanPattern, cleanColours, fmtInt, endsInUse, ratesFor, withRate, BEAM_TYPES, TYPE_NAMES, qualitiesFor, machinesUsing } from '../lib/beams.js';
import { KINDS, sortByName, designOn, newPin, validPin, newMasterPin, validMasterPin, cardIndex, officeGroups, VIEW_MODES, pinSecret } from '../lib/salary.js';
import { SCRIPT_VERSION } from '../lib/files.js';
import { describeSalaryLog } from '../store/salaryActions.js';
import { rupees, toPaise } from '../lib/ledger.js';
import { shortDate, stampIST } from '../lib/dates.js';
import { Sheet, NamePicker, run, errorText } from '../app/ui.jsx';
import { PartyPricesSheet } from './Invoices.jsx';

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
  // His usual upad cut each pay (₹): Pay starts his cut there instead of all he owes.
  const [upadCut, setUpadCut] = useState(oldPay && oldPay.upadCut ? String(oldPay.upadCut) : '');
  const [pin, setPin] = useState(oldPay && oldPay.pin ? oldPay.pin : payEdit ? newPin(usedPins) || '' : '');
  const [active, setActive] = useState(old ? old.active !== false : true);
  const [busy, setBusy] = useState(false);
  const any = staffEdit || payEdit || canOff;

  async function save() {
    const n = wname.trim();
    if (!n) return toast('Enter the name.');
    if (payEdit) {
      if (kind !== 'meter' && kind !== 'beam' && !(Number(amount) > 0)) return toast(kind === 'monthly' ? 'Enter the monthly salary.' : 'Enter the daily wage.');
      if (!validPin(pin)) return toast('The PIN must be 4 digits.');
      if (usedPins.includes(pin)) return toast('Another worker has this PIN.');
    }
    const mnames = {};
    for (const m of data.machineList) mnames[m.id] = m.name;
    setBusy(true);
    try {
      await sal.saveWorker({
        worker: { id: old ? old.id : undefined, name: n, kind, active },
        pay: { amount: kind === 'meter' || kind === 'beam' ? 0 : Number(amount), pin, upadCut: Number(upadCut) || 0 },
        parts: { staff: staffEdit || canOff, pay: payEdit },
        old,
        oldPay,
        days: data.days,
        machineNames: mnames,
        pays: data.pays,
        by: name,
        secret: pinSecret(data.workerPay),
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
            <button key={k} class={kind === k ? 'on md' : ''} onClick={() => setKind(k)}>{k === 'beam' ? 'Per beam' : label}</button>
          ))}
        </div>
      </fieldset>
      {seesPay && (
        <fieldset class="plainset" disabled={!payEdit}>
          {kind !== 'meter' && kind !== 'beam' && (
            <label class="f">{kind === 'monthly' ? 'Monthly salary (₹)' : 'Daily wage (₹)'}
              <input type="number" inputMode="decimal" min="0" step="1" value={amount} onInput={(e) => setAmount(e.target.value)} />
            </label>
          )}
          {kind === 'meter' && <p class="small muted" style="margin-top:-4px">Paid per meter at the rate of the design on the machine.</p>}
          {kind === 'beam' && <p class="small muted" style="margin-top:-4px">Beam pessing and pasrami: paid once a month for every beam pessing he did, at the charge for its ends (More › Pessing charges). Beam pasrami is paid by itself on the Beams tab.</p>}
          <label class="f">Job card PIN (4 digits)
            <div class="row" style="gap:8px;margin-top:4px">
              <input class="plain grow" inputMode="numeric" maxLength={4} value={pin} onInput={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
              <button class="btn small alt" onClick={() => setPin(newPin(usedPins) || '')}>New PIN</button>
            </div>
          </label>
          <p class="small muted" style="margin-top:-6px">He types this PIN to see his own job card. Changing it moves his card to the new PIN.</p>
          <label class="f">Advance cut each pay (₹)
            <input type="number" inputMode="numeric" min="0" step="1" value={upadCut} placeholder="Empty: all he owes" onInput={(e) => setUpadCut(e.target.value)} />
          </label>
          <p class="small muted" style="margin-top:-6px">When he has advance to pay back, Pay takes this much from each pay (never more than he owes or earned). You can still change it on pay day.</p>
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
      await sal.setMasterPin({ pin, old: master, index: cardIndex(data.workerList, data.workerPay), groups: officeGroups((data.config || {}).machineGroups, data.machines), secret: pinSecret(data.workerPay) }, name);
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

// Safe job cards (the owner, once): until then a job card's address comes from its 4-digit PIN
// alone, which anyone who has the app's code could try one by one. Safe: the addresses also use a
// secret only the office and the Google script know, and the job card asks the script, which
// counts wrong PINs. Workers keep their PINs.
function SafeCardsCard({ ctx }) {
  const { data, toast, name } = ctx;
  const s = data.workerPay._secret || null;
  const safe = !!pinSecret(data.workerPay);
  const [ver, setVer] = useState(null); // the Google script's version (null: still asking)
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (safe || !ctx.drive) return;
    files.ping(ctx.drive).then((r) => setVer(Number(r.version) || 0), (e) => setVer(Number(e && e.version) || 0));
  }, [safe, ctx.drive]);
  const count = data.workerList.filter((w) => validPin((data.workerPay[w.id] || {}).pin)).length;
  async function go() {
    if (!sure) return setSure(true);
    setSure(false);
    setBusy(true);
    try {
      const r = await sal.makeCardsSafe({ workerList: data.workerList, workerPay: data.workerPay, by: name });
      toast('Done: ' + r.cards + ' job cards are safe. Workers keep their PINs.');
    } catch (e) {
      const c = String((e && (e.code || e.message)) || '');
      toast(c === 'too-many' ? 'Too many workers to move in one go. Ask for help.' : errorText(e));
    }
    setBusy(false);
  }
  const since = s && s.at ? shortDate(new Date(Number(s.at) + 330 * 60000).toISOString().slice(0, 10)) : '';
  return (
    <div class="card">
      <div class="row">
        <b class="grow">🔒 Safe job cards</b>
        {safe ? <span class="chip ok">On{since ? ' since ' + since : ''}</span> : <span class="small muted">Off</span>}
      </div>
      {safe ? (
        <p class="small muted" style="margin:6px 0 0">A job card opens through the Google script, which counts wrong PINs: after 10 in an hour, new PINs wait until the hour is over and your phone is told. Phones that remember their PIN keep opening. Workers kept their PINs.</p>
      ) : (
        <>
          <p class="small muted" style="margin:6px 0 10px">Now a job card's address comes from its 4-digit PIN alone, so someone who has the app's code could try all 10,000 PINs and read every card and pay. Safe: the addresses also use a secret that only the office and the Google script know, and wrong PINs are counted. Workers keep their PINs; their phones find the card again by themselves.</p>
          {!ctx.drive ? (
            <p class="small" style="margin:0">Set up Google Drive first: P&L › Setup › Google Drive.</p>
          ) : ver === null ? (
            <p class="small muted" style="margin:0">Checking the Google script…</p>
          ) : ver < SCRIPT_VERSION ? (
            <p class="small" style="margin:0">Update the Google script first: P&L › Setup › Google Drive › Update script{ver ? ' (it is version ' + ver + ')' : ''}.</p>
          ) : (
            <button class="btn" disabled={busy || !count} onClick={go}>
              {busy ? 'Moving the job cards…' : sure ? 'Tap again: move ' + count + ' job cards' : 'Make job cards safe'}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// Who may open other workers' job cards with his own PIN. Look only: a preview, nothing is sent.
// Look and send: he can also send for that worker. They see production, never pay.
function ViewersCard({ ctx }) {
  const { data, toast, name } = ctx;
  const saved = data.workerPay._viewers || null;
  const [list, setList] = useState(() => ({ ...((saved && saved.list) || {}) }));
  const [busy, setBusy] = useState(false);
  const workers = sortByName(data.workerList.filter((w) => w.active !== false));
  const same = JSON.stringify(list) === JSON.stringify((saved && saved.list) || {});
  const pick = (id, mode) => setList((l) => {
    const n = { ...l };
    if (mode) n[id] = mode;
    else delete n[id];
    return n;
  });
  async function save() {
    setBusy(true);
    try {
      await sal.saveViewers({ viewers: list, old: saved, workerList: data.workerList, workerPay: data.workerPay }, name);
      toast('Saved. They see it next time they open the job card.');
    } catch (e) {
      toast(errorText(e));
    }
    setBusy(false);
  }
  return (
    <div class="card">
      <b>Who can open other job cards</b>
      <p class="small muted" style="margin:6px 0 10px">
        They open it with their own PIN: a button "Other workers' job cards" shows on their job card. They see production, not pay.
        Look only: nothing they press is sent. Look and send: they can also send for that worker.
      </p>
      {!workers.length && <div class="empty">No workers yet.</div>}
      {workers.map((w) => {
        const p = data.workerPay[w.id] || {};
        const noPin = !validPin(p.pin);
        return (
          <div class="row" key={w.id} style="gap:8px;margin:0 0 6px">
            <span class="grow">{w.name}{noPin ? ' ⚠️' : ''}</span>
            <select value={list[w.id] || ''} disabled={noPin} aria-label={'Other job cards for ' + w.name} onChange={(e) => pick(w.id, e.target.value)}>
              <option value="">Off</option>
              {Object.entries(VIEW_MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        );
      })}
      <p class="small muted" style="margin:4px 0 8px">⚠️ means no PIN yet.</p>
      <button class="btn small" disabled={busy || same} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
    </div>
  );
}

function WorkersSheet({ ctx, onClose }) {
  const { data } = ctx;
  const [form, setForm] = useState(null);
  const list = sortByName(data.workerList);
  return (
    <Sheet title="Workers" onClose={onClose}>
      {ctx.access.master && ctx.can('sal_pay', 'edit') && <SafeCardsCard ctx={ctx} />}
      {ctx.can('sal_pay') && <MasterPinCard ctx={ctx} />}
      {ctx.can('sal_pay', 'edit') && <ViewersCard ctx={ctx} />}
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
  const [jacquard, setJacquard] = useState((machine && machine.jacquard) || 0);
  const [newLayout, setNewLayout] = useState(!!(machine && machine.newLayout));
  const [as, setAs] = useState((machine && machine.pendriveAs) || '');
  const asNow = as || (jacquard === 960 ? 'bmp' : 'ep');
  const [designId, setDesignId] = useState('');
  const [from, setFrom] = useState(today);
  const designs = sortByName(Object.values(info).filter((d) => d.active !== false));
  const current = machine ? designOn(machine, today) : null;

  function saveMachine() {
    if (!mname.trim()) return toast('Enter the machine name or number.');
    run(sal.saveMachine({ id: machine ? machine.id : undefined, name: mname.trim(), active, jacquard, newLayout, pendriveAs: asNow, designs: machine ? machine.designs || [] : [], beams: machine ? machine.beams || [] : [] }, name, !machine), toast, 'Saved.');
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
        <div class="f">Jacquard size <span class="muted">(a design goes only to a loom of its size)</span></div>
        <div class="chips" style="margin-bottom:12px">
          {[960, 1056, 1408].map((j) => <button key={j} class={jacquard === j ? 'on' : ''} onClick={() => setJacquard(j)}>{j}</button>)}
        </div>
        {jacquard === 960 && (
          <label class="row" style="gap:10px;margin-bottom:12px">
            <input type="checkbox" checked={newLayout} onChange={(e) => setNewLayout(e.target.checked)} /> New hook layout
            <span class="small muted">(this loom takes files changed to the new layout)</span>
          </label>
        )}
        <div class="f">File for the pendrive <span class="muted">(the worker's Download saves this one)</span></div>
        <div class="chips" style="margin-bottom:12px">
          <button class={asNow === 'ep' ? 'on' : ''} onClick={() => setAs('ep')}>EP</button>
          <button class={asNow === 'bmp' ? 'on' : ''} onClick={() => setAs('bmp')}>BMP</button>
        </div>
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
              {designId && from && from <= today && <DesignChangeNote ctx={ctx} machine={machine} designId={designId} from={from} />}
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
      {machine && <MachineBeams ctx={ctx} machine={machine} />}
    </Sheet>
  );
}

// A machine's two beams, the Gada beam and the Pattern beam, each with its beam quality or none
// (its ends come from the beam quality).
function MachineBeams({ ctx, machine }) {
  const { data, toast, name } = ctx;
  const canEdit = ctx.can('sal_staff', 'edit');
  const saved = machine.beams || [];
  const [list, setList] = useState(() => BEAM_TYPES.map((t) => saved[t.slot - 1] || ''));
  const tidy = (l) => {
    const out = l.slice();
    while (out.length && !out[out.length - 1]) out.pop();
    return out;
  };
  const changed = JSON.stringify(tidy(list)) !== JSON.stringify(tidy(saved));
  const anyQuality = (data.beamQualityList || []).some((q) => q.active !== false);
  function save() {
    const beams = tidy(list);
    const names = BEAM_TYPES.filter((t) => beams[t.slot - 1]).map((t) => t.name + ': ' + (data.beamQualities[beams[t.slot - 1]] || { name: '?' }).name);
    run(beamStore.setMachineBeams(machine, beams, names, name), toast, 'Beams saved.');
  }
  return (
    <div class="card" style="margin-top:14px">
      <h3 class="h3">Beams on this machine</h3>
      <p class="small muted" style="margin:-4px 0 8px">The beam quality of its Gada beam and its Pattern beam. Change them only after a major change to the loom.</p>
      {!anyQuality && <p class="small">First add the beam qualities in More › Beam qualities.</p>}
      {BEAM_TYPES.map((t) => {
        const qid = list[t.slot - 1];
        const q = data.beamQualities[qid];
        const choices = sortByName(qualitiesFor(data.beamQualityList, t.type, qid));
        return (
          <label class="f" key={t.slot}>{t.name}{q ? ' · ' + fmtInt(patternEnds(q.pattern)) + ' ends' : ''}
            <select value={qid} disabled={!canEdit} onChange={(e) => setList(list.map((x, j) => (j === t.slot - 1 ? e.target.value : x)))}>
              <option value="">None</option>
              {choices.map((x) => <option key={x.id} value={x.id}>{x.name} · {fmtInt(patternEnds(x.pattern))} ends{patternText(x.pattern) ? ' · ' + patternText(x.pattern) : ''}{x.type ? '' : ' (choose its beam)'}</option>)}
            </select>
            {q && patternText(q.pattern) && <span class="small muted" style="display:block;margin-top:4px;font-weight:normal">Pattern: {patternText(q.pattern)}</span>}
          </label>
        );
      })}
      {canEdit && changed && <button class="btn" onClick={save}>Save beams</button>}
    </div>
  );
}

// Beam qualities: each beam's pattern (yarn and ends) and the colours it comes in.
function BeamQualityForm({ ctx, quality, onClose }) {
  const { data, toast, name } = ctx;
  const edit = quality ? ctx.can('sal_staff', 'edit') : ctx.can('sal_staff', 'add');
  const canDelete = quality && (ctx.can('sal_staff', 'edit') || ctx.can('sal_staff', 'delete'));
  const [qname, setQname] = useState(quality ? quality.name : '');
  const [type, setType] = useState(quality ? quality.type || '' : '');
  const [armed, setArmed] = useState(false);
  const [lines, setLines] = useState(() =>
    quality && (quality.pattern || []).length
      ? quality.pattern.map((p) => ({ yarn: p.yarn || '', ends: String(p.ends || '') }))
      : [{ yarn: '', ends: '' }, { yarn: '', ends: '' }, { yarn: '', ends: '' }]
  );
  const [colours, setColours] = useState(quality ? (quality.colours || []).join(', ') : '');
  // The machines that carry this beam: ticked here, saved with it (on its Gada or Pattern beam).
  const mayMachines = ctx.can('sal_staff', 'edit');
  const allMachines = sortByName((data.machineList || []).filter((m) => m.active !== false));
  const slotOf = (ty) => (BEAM_TYPES.find((t) => t.type === ty) || {}).slot || 0;
  const [picked, setPicked] = useState(() => {
    const sl = quality ? slotOf(quality.type) : 0;
    return new Set(sl ? allMachines.filter((m) => (m.beams || [])[sl - 1] === quality.id).map((m) => m.id) : []);
  });
  const togglePick = (id) => {
    const next = new Set(picked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };
  function machineChanges(slot) {
    const out = [];
    if (!mayMachines || !slot) return out;
    for (const m of allMachines) {
      const cur = (m.beams || [])[slot - 1] || '';
      const has = !!quality && cur === quality.id;
      const want = picked.has(m.id);
      if (has === want) continue;
      const makeBeams = (qid) => {
        const b = BEAM_TYPES.map((t) => (m.beams || [])[t.slot - 1] || '');
        b[slot - 1] = want ? qid : '';
        while (b.length && !b[b.length - 1]) b.pop();
        return b;
      };
      out.push({ id: m.id, name: m.name, on: want, makeBeams });
    }
    return out;
  }
  const pattern = cleanPattern(lines);
  const usedOn = quality ? machinesUsing(sortByName(data.machineList), quality.id).map((u) => u.machine.name + ' (' + u.name + ')') : [];
  const setLine = (i, patch) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  function save() {
    if (!type) return toast('Choose the beam: Gada beam or Pattern beam.');
    if (!qname.trim()) return toast('Enter a name for the beam quality.');
    if (!pattern.length || pattern.some((p) => !p.yarn || !p.ends)) return toast('Each pattern line needs the yarn and its ends.');
    if (quality && quality.type && type !== quality.type && usedOn.length) return toast('It is on ' + usedOn.join(', ') + ': take it off first to change its beam.');
    const machines = machineChanges(slotOf(type));
    run(beamStore.saveQuality({ id: quality ? quality.id : undefined, name: qname.trim(), type, pattern, colours: cleanColours(colours), machines }, name), toast, machines.length ? 'Saved, with ' + machines.length + (machines.length === 1 ? ' machine changed.' : ' machines changed.') : 'Saved.');
    onClose();
  }
  function remove() {
    if (usedOn.length) return toast('It is on ' + usedOn.join(', ') + ': take it off first.');
    if (!armed) return setArmed(true);
    run(beamStore.deleteQuality(quality, name), toast, 'Deleted.');
    onClose();
  }
  return (
    <Sheet title={quality ? quality.name : 'New beam quality'} onClose={onClose}>
      <fieldset class="plainset" disabled={!edit}>
        <label class="f">Beam
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Choose</option>
            {BEAM_TYPES.map((t) => <option key={t.type} value={t.type}>{t.name}</option>)}
          </select>
        </label>
        <label class="f">Name
          <input value={qname} onInput={(e) => setQname(e.target.value)} placeholder="Kota zari" />
        </label>
        <h3 class="h3">Pattern</h3>
        {lines.map((l, i) => (
          <div class="patline" key={i}>
            <label class="f" style="margin:0">{i === 0 ? 'Yarn' : ''}
              <input value={l.yarn} onInput={(e) => setLine(i, { yarn: e.target.value })} placeholder={i === 1 ? 'Zari' : '30 kota'} />
            </label>
            <label class="f" style="margin:0">{i === 0 ? 'Ends' : ''}
              <input type="number" inputMode="numeric" min="0" value={l.ends} onInput={(e) => setLine(i, { ends: e.target.value })} />
            </label>
            <button class="x" aria-label="Remove this line" onClick={() => setLines(lines.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <button class="btn small alt" onClick={() => setLines(lines.concat({ yarn: '', ends: '' }))}>+ Add a line</button>
        <p><b>Total: {fmtInt(patternEnds(pattern))} ends</b></p>
        <label class="f">Colours it comes in
          <input value={colours} onInput={(e) => setColours(e.target.value)} placeholder="Red, White, Blue" />
        </label>
      </fieldset>
      {mayMachines && (
        <div class="card" style="margin:12px 0">
          <h3 class="h3">Machines with this beam</h3>
          {!type ? (
            <p class="small muted">Choose the beam first (Gada or Pattern), then tick its machines.</p>
          ) : (
            <>
              <p class="small muted" style="margin:-4px 0 8px">Tick the machines that get this {TYPE_NAMES[type]}. It takes the place of the beam quality they have now.</p>
              <div class="mediarow" style="margin-bottom:8px">
                <button class="btn small alt" onClick={() => setPicked(new Set(allMachines.map((m) => m.id)))}>Tick all</button>
                <button class="btn small alt" onClick={() => setPicked(new Set())}>Untick all</button>
              </div>
              {!allMachines.length && <p class="small muted">No machines yet (More › Machines).</p>}
              <div class="qmachines">
                {allMachines.map((m) => {
                  const cur = (m.beams || [])[slotOf(type) - 1];
                  const other = cur && (!quality || cur !== quality.id) ? data.beamQualities[cur] : null;
                  return (
                    <label key={m.id} class={'qm' + (picked.has(m.id) ? ' on' : '')}>
                      <input type="checkbox" checked={picked.has(m.id)} onChange={() => togglePick(m.id)} />
                      <b>{m.name}</b>
                      {other && <span class="small muted">{picked.has(m.id) ? 'was ' : 'now '}{other.name}</span>}
                    </label>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
      {usedOn.length > 0 && <p class="small muted">On {usedOn.join(', ')}. A change here applies to new pessing; old pessing keeps its pattern.</p>}
      {edit && <button class="btn" onClick={save}>Save</button>}
      {canDelete && (
        usedOn.length ? (
          <p class="small muted" style="margin-top:12px">To delete it, first take it off {usedOn.join(', ')}.</p>
        ) : (
          <button class="btn alt danger" style="margin-top:12px" onClick={remove}>{armed ? 'Tap again to delete this beam quality' : 'Delete this beam quality'}</button>
        )
      )}
    </Sheet>
  );
}

function BeamQualitiesSheet({ ctx, onClose }) {
  const list = sortByName((ctx.data.beamQualityList || []).filter((q) => q.active !== false));
  const [form, setForm] = useState(null);
  return (
    <Sheet title="Beam qualities" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">Each beam's pattern and colours. Then give each machine its beams in More › Machines.</p>
      {ctx.can('sal_staff', 'add') && <button class="btn" style="margin-bottom:12px" onClick={() => setForm({})}>+ New beam quality</button>}
      <div class="card">
        {!list.length && <div class="empty">No beam qualities yet.</div>}
        {list.map((q) => (
          <button class="entry" key={q.id} onClick={() => setForm({ quality: q })}>
            <div class="grow">
              <div class="cat">{q.type ? TYPE_NAMES[q.type] : 'Beam not chosen'} · {q.name} · {fmtInt(patternEnds(q.pattern))} ends</div>
              <div class="meta">{patternText(q.pattern)}{(q.colours || []).length ? ' · ' + q.colours.join(', ') : ''}</div>
            </div>
            <span class="muted">›</span>
          </button>
        ))}
      </div>
      {form && <BeamQualityForm ctx={ctx} quality={form.quality && ctx.data.beamQualities[form.quality.id]} onClose={() => setForm(null)} />}
    </Sheet>
  );
}

// The passing charge per beam, by its ends, from a date (pay side).
function PassingChargesSheet({ ctx, onClose }) {
  const { today, toast, name } = ctx;
  const rates = ctx.beamRates || [];
  const canEdit = ctx.can('sal_pay', 'edit') || ctx.can('sal_pay', 'add');
  const used = endsInUse(ctx.data.beamQualityList);
  const known = new Set(used.map((u) => u.ends));
  const extra = [...new Set(rates.filter((r) => r.kind !== 'pasrami').map((r) => Math.round(Number(r.ends))))].filter((n) => !known.has(n)).map((ends) => ({ ends, names: [] }));
  const [form, setForm] = useState({});
  const val = (ends) => form[ends] || { amount: '', from: today };
  function save(ends) {
    const f = val(ends);
    if (!(Number(f.amount) > 0)) return toast('Enter the charge per beam.');
    if (!f.from) return toast('Choose the date it starts from.');
    const change = fmtInt(ends) + ' ends: ₹' + Number(f.amount).toLocaleString('en-IN') + ' per beam from ' + f.from;
    run(beamStore.saveRates(withRate(rates, ends, f.from, Number(f.amount)), change, name), toast, 'Saved.');
    setForm({ ...form, [ends]: { amount: '', from: today } });
  }
  return (
    <Sheet title="Pessing charges" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">The charge per beam pessing, by its ends. The worker's monthly pay adds them up, and the P&L counts them as a cost.</p>
      <div class="card small">Beam pasrami has no fixed charge: it is paid now and then, with the bill you type, on the Beams tab › ₹ Pasrami payments.</div>
      <h3 class="h3" style="margin-top:14px">Beam pessing, by ends</h3>
      {!used.length && !extra.length && <div class="card empty">Add beam qualities first (More › Beam qualities).</div>}
      {used.concat(extra).map(({ ends, names }) => {
        const list = ratesFor(rates, ends);
        const f = val(ends);
        return (
          <div class="card" key={ends}>
            <b>{fmtInt(ends)} ends</b>
            {names.length > 0 && <div class="small muted">{names.join(', ')}</div>}
            {!list.length && <p class="small out" style="margin:6px 0">No charge set yet.</p>}
            {list.map((r) => (
              <div class="pl small" key={r.from}><span>From {shortDate(r.from)}</span><b>{rupees(toPaise(r.amount))} per beam</b></div>
            ))}
            {canEdit && (
              <div class="grid2" style="margin-top:8px">
                <label class="f">Charge per beam (₹)
                  <input type="number" inputMode="decimal" min="0" value={f.amount} onInput={(e) => setForm({ ...form, [ends]: { ...f, amount: e.target.value } })} />
                </label>
                <label class="f">From
                  <input type="date" value={f.from} onInput={(e) => setForm({ ...form, [ends]: { ...f, from: e.target.value } })} />
                </label>
              </div>
            )}
            {canEdit && <button class="btn small" onClick={() => save(ends)}>Save the charge</button>}
          </div>
        );
      })}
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

// Repairs: each kind of repair with the workers who fix it, and the supervisors. When a worker
// reports a machine problem from his job card, that kind's people and the supervisors ring.
const REPAIR_IDEAS = ['Mechanical', 'Electrical', 'Jacquard', 'Harness', 'Other'];

function RepairsSheet({ ctx, onClose }) {
  const { data, toast, name } = ctx;
  const may = ctx.can('sal_pay', 'add') || ctx.can('sal_pay', 'edit');
  const [setup, setSetup] = useState(null);
  const [types, setTypes] = useState([]);
  const [sups, setSups] = useState([]);
  const [open, setOpen] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => sal.watchDoc(['repairs', 'setup'], (st) => {
    if (!st.ready) return;
    const d = st.data || {};
    setSetup(d);
    setTypes((d.types || []).map((t) => ({ ...t, people: t.people || [], backup: t.backup || [] })));
    setSups(d.supervisors || []);
  }), []);
  const workers = sortByName(data.workerList.filter((w) => w.active !== false));
  const withPin = (id) => !!(data.workerPay[id] && data.workerPay[id].pin);
  const nameOf = (id) => (data.workerList.find((w) => w.id === id) || {}).name || '?';
  const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : list.concat([id]));
  const setType = (i, patch) => setTypes(types.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  function addType(n) {
    if (types.length >= 20) return;
    const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    setTypes(types.concat([{ id, name: n || '', people: [], backup: [] }]));
    setOpen(id);
  }
  async function save() {
    const clean = types.map((t) => ({ id: t.id, name: String(t.name || '').trim().slice(0, 30), people: t.people.slice(0, 20), backup: (t.backup || []).filter((id) => !t.people.includes(id)).slice(0, 20) })).filter((t) => t.name);
    if (!clean.length) return toast('Add at least one kind of repair with a name.');
    setBusy(true);
    try {
      await sal.saveRepairs({ types: clean, supervisors: sups.slice(0, 20) }, name);
      toast('Saved. Job cards use it now.');
      onClose();
    } catch (e) {
      toast(errorText(e));
    }
    setBusy(false);
  }
  const Picker = ({ list, onPick }) => (
    <div class="chips wrap">
      {workers.map((w) => (
        <button key={w.id} class={list.includes(w.id) ? 'on' : ''} disabled={!may} onClick={() => onPick(w.id)}>
          {w.name}{withPin(w.id) ? '' : ' ⚠️'}
        </button>
      ))}
    </div>
  );
  return (
    <Sheet title="Repairs and supervisors" onClose={onClose}>
      <p class="small muted" style="margin-top:-6px">When a worker reports a machine problem on his job card, the people of that repair kind and the supervisors get a ringing call in the Tashi Job Card app. It rings again on every clock hour (loom stopped) or every 3 hours on the hour (can wait), all open machines together, until it is repaired. Phones ring only from 8:30 AM to 8:30 PM; at night they get a quiet notification, and jobs still open ring at 8:30 AM. ⚠️ = no job card PIN yet, so he can't get calls.</p>
      {!setup ? <p class="muted">Opening…</p> : (
        <>
          <div class="card">
            <b>👔 Supervisors</b>
            <p class="small muted" style="margin:4px 0 8px">They hear about every repair, and can send a saree fault to a worker.</p>
            <Picker list={sups} onPick={(id) => setSups(toggle(sups, id))} />
          </div>
          {types.map((t, i) => (
            <div class="card" key={t.id}>
              <div class="row" style="gap:8px">
                <input class="plain grow" placeholder="Kind of repair, e.g. Electrical" value={t.name} disabled={!may} maxLength={30} onInput={(e) => setType(i, { name: e.target.value })} />
                {may && <button class="btn small alt" onClick={() => setTypes(types.filter((_, j) => j !== i))}>Remove</button>}
              </div>
              <button class="linkrow" onClick={() => setOpen(open === t.id ? '' : t.id)}>
                🔧 {t.people.length ? t.people.map(nameOf).join(', ') : 'Nobody yet: tap to pick who repairs it'} <span>{open === t.id ? '⌃' : '›'}</span>
              </button>
              {open === t.id && <Picker list={t.people} onPick={(id) => setType(i, { people: toggle(t.people, id), backup: (t.backup || []).filter((x) => x !== id) })} />}
              <button class="linkrow" onClick={() => setOpen(open === 'b' + t.id ? '' : 'b' + t.id)}>
                🧑‍🔧 {(t.backup || []).length ? 'Back-up: ' + t.backup.map(nameOf).join(', ') : 'Back-up (main master): none. Tap to pick'} <span>{open === 'b' + t.id ? '⌃' : '›'}</span>
              </button>
              {open === 'b' + t.id && (
                <>
                  <p class="small muted" style="margin:4px 0 8px">Pick a back-up only if the first person is a helper. The helper's phone rings first. The back-up gets a quiet note, and his phone rings if the helper taps Need master, or nobody taps I'm on it in 30 minutes (loom stopped) or 3 hours (can wait). He also sees the helper's jobs and a weekly report.</p>
                  <Picker list={t.backup || []} onPick={(id) => setType(i, { backup: toggle(t.backup || [], id), people: t.people.filter((x) => x !== id) })} />
                </>
              )}
            </div>
          ))}
          {may && (
            <div class="card">
              <b>+ Add a kind of repair</b>
              <div class="chips wrap" style="margin-top:8px">
                {REPAIR_IDEAS.filter((n) => !types.some((t) => t.name === n)).map((n) => <button key={n} onClick={() => addType(n)}>+ {n}</button>)}
                <button onClick={() => addType('')}>+ Other name</button>
              </div>
            </div>
          )}
          {may && <button class="btn" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>}
        </>
      )}
    </Sheet>
  );
}

function cardLink() {
  return new URL('card/', location.href.split('?')[0].replace(/[^/]*$/, '')).href;
}

export function MoreView({ ctx }) {
  const { name, setName, toast, access, production } = ctx;
  // The Production link's words in the phone's language (lib/i18n.js SCREEN_WORDS).
  const tr = ctx.t || ((k, v) => (v ? Object.entries(v).reduce((s, [a, b]) => s.split('{' + a + '}').join(String(b)), k) : k));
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
      {ctx.moreIds && ctx.moreIds.length > 0 && <PageRows ctx={ctx} ids={ctx.moreIds} badges={ctx.badges} />}
      {access.person ? (
        <div class="card">
          <h2>{tr('Your name')}</h2>
          <p class="muted" style="margin-top:-4px">{tr('What you save is marked {name}, the name of your login.', { name })} {tr(access.master ? 'You can change it in P&L › Setup › Logins.' : 'The owner can change it in P&L › Setup › Logins.')}</p>
        </div>
      ) : (
        <div class="card">
          <h2>{tr('This phone')}</h2>
          <p class="muted" style="margin-top:-4px">{tr('Changes from this phone are marked {name}.', { name })}</p>
          {changing ? <NamePicker current={name} onPick={(n) => { setName(n); setChanging(false); }} /> : <button class="btn small alt" onClick={() => setChanging(true)}>{tr('Change name')}</button>}
        </div>
      )}

      {!production && (seesStaff || ctx.can('pnl') || ctx.can('sal_bill') || access.master) && (
        <div class="card">
          {seesStaff && <button class="linkrow" onClick={() => setSheet('workers')}>👷 {ctx.can('sal_pay') ? 'Workers and PINs' : 'Workers'} <span>›</span></button>}
          {ctx.can('sal_pay') && <button class="linkrow" onClick={() => setSheet('designs')}>🧵 Designs and rates <span>›</span></button>}
          {ctx.can('sal_staff') && <button class="linkrow" onClick={() => setSheet('machines')}>⚙️ Machines, their designs and beams <span>›</span></button>}
          {ctx.can('sal_staff') && <button class="linkrow" onClick={() => setSheet('beamq')}>🧶 Beam qualities <span>›</span></button>}
          {ctx.can('sal_pay') && <button class="linkrow" onClick={() => setSheet('charges')}>₹ Pessing charges <span>›</span></button>}
          {ctx.can('sal_pay') && <button class="linkrow" onClick={() => setSheet('repairs')}>🔧 Repairs and supervisors <span>›</span></button>}
          {(access.master || ctx.can('sal_bill')) && <button class="linkrow" onClick={() => setSheet('prices')}>🏷️ Party prices (challan invoices) <span>›</span></button>}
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
      {sal.mode === 'firebase' && <button class="btn alt" onClick={() => sal.signOut()}>{tr('signOut')}</button>}
      {sal.mode === 'local' && <p class="small muted">{tr('Trial mode: data stays in this browser only.')}</p>}

      {sheet === 'workers' && <WorkersSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'designs' && <DesignsSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'machines' && <MachinesSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'beamq' && <BeamQualitiesSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'charges' && <PassingChargesSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'repairs' && <RepairsSheet ctx={ctx} onClose={() => setSheet('')} />}
      {sheet === 'history' && <HistorySheet onClose={() => setSheet('')} />}
      {sheet === 'prices' && <PartyPricesSheet ctx={ctx} onClose={() => setSheet('')} />}
    </div>
  );
}
