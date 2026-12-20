import { useEffect, useMemo, useState } from 'preact/hooks';
import { challanStore, files } from './store.js';
import {
  nextChallanNo, sameNo, sameParty, partyNames, closeParty, monthChallans, checkChallan, photoFolders, photoName, tableLines, designChoices,
} from '../lib/challans.js';
import { fmtInt } from '../lib/beams.js';
import { monthKey, shiftMonth, monthLabel, shortDate, timeIST, dateOfMs } from '../lib/dates.js';
import { shrinkPhoto } from '../lib/photo.js';
import { waitAdd, waitAll, waitRemove, onWaitingChange } from '../lib/waiting.js';
import { fileErrorText } from '../lib/files.js';
import { NOT_ALLOWED } from '../lib/access.js';
import { Sheet, Menu, MenuItem, PhotoViewer, run, errorText } from '../app/ui.jsx';
import { inDesk } from '../app/desk.js';
import { invoiceMark } from '../lib/invoices.js';
import { ToBill, InvoiceForm, InvoiceSheet, PartyPricesSheet } from './Invoices.jsx';

// An invoice no. like TC/26-27/311 may wrap after a / on a phone (TC/26-27/ · 311), never mid-number.
const breakAfterSlash = (no) => String(no || '').replace(/\//g, '/\u200b');

// The Challan tab (Production and Salary apps, the Challans tick): delivery challans for job work.
// The challan stays handwritten; the supervisor types its challan no., date, party name and total
// sarees, and takes a photo of it (kept in Google Drive). Each month's challans with the sarees sent
// to each party. Nothing about money here; in the Salary app the Invoices tick adds the invoices
// (Invoices.jsx): an Invoice column, To bill, and a lock on challans that are on an invoice.

const CHALLAN_PATH = (id) => ['salary', 'jacquard', 'challans', id];
const plural = (n, one, many) => fmtInt(n) + ' ' + (n === 1 ? one : many);

// ---- Photos waiting on this phone, sent to Google Drive when it can ----

let flushing = null;
export function flushChallanPhotos(ctx) {
  if (flushing) return flushing;
  flushing = (async () => {
    const list = (await waitAll()).filter((x) => x.kind === 'challan');
    let sent = 0;
    let error = null;
    for (const it of list) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        error = { code: 'offline' };
        break;
      }
      try {
        await challanStore.photoSending(it.challanId, ctx.access.email);
        const r = await files.put(ctx.drive, { kind: 'challan', path: CHALLAN_PATH(it.challanId), folders: it.folders, name: it.name, mime: it.mime, blob: it.blob });
        await challanStore.photoKept(it.challanId, r, ctx.access.email);
        if (it.oldId) files.bin(ctx.drive, { kind: 'challan', path: CHALLAN_PATH(it.challanId), id: it.oldId }).catch(() => {});
        await waitRemove(it.key);
        sent += 1;
      } catch (e) {
        const code = String((e && (e.code || e.message)) || '');
        // The challan was deleted, or this login may not change it: the photo can never go.
        if (code === 'not-found' || code.includes('permission')) await waitRemove(it.key);
        error = e;
        if (['no-drive', 'offline', 'login-expired', 'script-missing', 'script-not-web-app', 'bad-path'].includes(code)) break;
      }
    }
    return { sent, error };
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

function useWaiting() {
  const [ids, setIds] = useState([]);
  useEffect(() => {
    let alive = true;
    const read = () => waitAll().then((l) => alive && setIds(l.filter((x) => x.kind === 'challan').map((x) => x.challanId)));
    read();
    const off = onWaitingChange(read);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return ids;
}

async function queuePhoto({ id, challan, blob, oldId }) {
  await waitAdd({
    key: 'challan:' + id,
    kind: 'challan',
    challanId: id,
    folders: photoFolders(challan),
    name: photoName(challan),
    mime: 'image/jpeg',
    blob,
    oldId: oldId || '',
    at: Date.now(),
  });
}

function afterSave(ctx, done, okText) {
  done
    .then(() => flushChallanPhotos(ctx))
    .then((r) => ctx.toast(r && r.error ? okText + ' The photo waits on this phone: ' + fileErrorText(r.error) : okText))
    .catch((e) => ctx.toast(errorText(e)));
}

// ---- A new challan, or changing one ----

function ChallanForm({ ctx, challan, onClose, inline }) {
  const { data, today, toast, name } = ctx;
  const list = data.challans;
  const editing = !!challan;
  const [no, setNo] = useState(() => (editing ? challan.no : nextChallanNo(list)));
  const [date, setDate] = useState(editing ? challan.date : today);
  const [party, setParty] = useState(editing ? challan.party : '');
  const blank = () => ({ design: '', name: '', sarees: '' });
  const [lines, setLines] = useState(() => (editing && challan.lines && challan.lines.length ? challan.lines.map((l) => ({ ...l, sarees: String(l.sarees) })) : [blank()]));
  const choices = designChoices(ctx.designNames, lines.map((l) => l.design));
  const setLine = (i, patch) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const total = lines.reduce((t, l) => t + (Number(l.sarees) > 0 ? Math.round(Number(l.sarees)) : 0), 0);
  const [photo, setPhoto] = useState({ blob: null, url: '' });
  const [busy, setBusy] = useState(false);
  const parties = useMemo(() => partyNames(list), [list]);
  // A new name close to one already used: "Did you mean …?"
  const close = useMemo(() => (party.trim().length >= 3 ? closeParty(party, parties) : ''), [party, parties]);
  const dup = sameNo(list, no, editing ? challan.id : '');
  useEffect(() => () => photo.url && URL.revokeObjectURL(photo.url), [photo.url]);

  async function pick(file) {
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      toast(errorText(e));
    }
  }

  async function save() {
    const chk = checkChallan({ no, date, party, lines, today, names: ctx.designNames });
    if (chk.error) return toast(chk.error);
    const d = chk.data;
    if (editing) {
      if (!ctx.can('sal_challan', 'edit')) return toast(NOT_ALLOWED.edit);
      run(challanStore.editChallan(challan, d, name), toast, 'Challan ' + d.no + ' saved.');
      onClose();
      return;
    }
    if (!ctx.can('sal_challan', 'add')) return toast(NOT_ALLOWED.add);
    setBusy(true);
    try {
      const { id, done } = challanStore.addChallan({ ...d, email: ctx.access.email, by: name });
      if (photo.blob) await queuePhoto({ id, challan: d, blob: photo.blob });
      onClose();
      afterSave(ctx, done, 'Challan ' + d.no + ' saved: ' + plural(d.sarees, 'saree', 'sarees') + ' to ' + d.party + '.');
    } catch (e) {
      setBusy(false);
      toast(errorText(e));
    }
  }

  const label = editing ? 'Save' : dup ? 'Save anyway' : photo.blob ? 'Save challan' : 'Save without photo';
  return (
    <Sheet title={editing ? 'Change challan ' + challan.no : 'New challan'} onClose={inline && !editing ? null : onClose} inline={inline}>
      <label class="f">Challan no.
        <input value={no} inputMode={/^\d*$/.test(no) ? 'numeric' : 'text'} onInput={(e) => setNo(e.target.value)} />
      </label>
      {dup && <div class="warn small">No. {dup.no} is already entered: {shortDate(dup.date)}, {dup.party}, {plural(Number(dup.sarees) || 0, 'saree', 'sarees')}.</div>}
      <label class="f">Date
        <input type="date" value={date} max={today} onInput={(e) => setDate(e.target.value)} />
      </label>
      <label class="f">Party name
        <input value={party} placeholder={parties.length ? 'Tap one below, or type a new one' : 'The process house'} onInput={(e) => setParty(e.target.value)} />
      </label>
      {close && (
        <div class="warn small" style="margin:-4px 0 10px">
          Did you mean <button class="linkbtn" style="padding:0;font-weight:700" onClick={() => setParty(close)}>{close}</button>? A new spelling becomes a new party, with no prices.
        </div>
      )}
      {parties.length > 0 && (
        <div class="chips wrap" style="margin:-4px 0 12px">
          {parties.slice(0, 8).map((p) => (
            <button key={p} class={sameParty(party, p) ? 'on' : ''} onClick={() => setParty(p)}>{p}</button>
          ))}
        </div>
      )}
      <div class="f" style="margin-bottom:6px">Sarees by quality</div>
      {!choices.length && <div class="warn small">No qualities yet: the owner adds the designs in the Salary app › More › Designs and rates.</div>}
      {editing && !(challan.lines && challan.lines.length) && (
        <p class="small muted" style="margin:-2px 0 8px">Saved before qualities, with {plural(Number(challan.sarees) || 0, 'saree', 'sarees')} in total. Add its qualities.</p>
      )}
      <div class="card tablecard">
        <table class="ctable lines">
          <thead><tr><th>Quality</th><th class="num">Sarees</th><th class="offc" aria-label="Remove" /></tr></thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i} class="still">
                <td>
                  <select value={l.design} aria-label={'Quality ' + (i + 1)} onChange={(e) => setLine(i, { design: e.target.value, name: (ctx.designNames[e.target.value] || {}).name || '' })}>
                    <option value="">Choose</option>
                    {choices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </td>
                <td class="num">
                  <input type="number" inputMode="numeric" min="1" step="1" aria-label={'Sarees ' + (i + 1)} value={l.sarees} onInput={(e) => setLine(i, { sarees: e.target.value })} />
                </td>
                <td class="offc">
                  {lines.length > 1 && <button class="xbtn" aria-label="Remove this line" onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button>}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><td>Total</td><td class="num">{fmtInt(total)}</td><td /></tr></tfoot>
        </table>
        {lines.length < 20 && <button class="linkbtn" style="margin:0 4px 8px" onClick={() => setLines(lines.concat(blank()))}>＋ Add quality</button>}
      </div>
      {!editing && (
        <div class="photo-row">
          {photo.url && <img class="thumb" src={photo.url} alt="Challan photo" />}
          <label class="btn alt small" style="flex:1;text-align:center">
            📷 {photo.blob ? 'Take again' : 'Photo of the challan'}
            <input type="file" accept="image/*" capture="environment" style="display:none" onChange={(e) => pick(e.target.files && e.target.files[0])} />
          </label>
        </div>
      )}
      <button class="btn" style="margin-top:12px" disabled={busy} onClick={save}>{label}</button>
    </Sheet>
  );
}

// ---- One challan: details, photo, change, delete ----

function ChallanDetail({ ctx, id, waiting, onEdit, onInvoice, onClose }) {
  const { data, toast, name } = ctx;
  const c = data.challans.find((x) => x.id === id);
  const canEdit = ctx.can('sal_challan', 'edit');
  const mine = c && c.email === ctx.access.email && ctx.can('sal_challan', 'add');
  const [armed, setArmed] = useState(false);
  const [view, setView] = useState('');
  const [opening, setOpening] = useState(false);
  useEffect(() => () => view && URL.revokeObjectURL(view), [view]);
  if (!c) return null;
  const photo = c.photo || {};
  const isWaiting = waiting.includes(c.id);

  async function openPhoto() {
    setOpening(true);
    try {
      const f = await files.open(ctx.drive, { kind: 'challan', path: CHALLAN_PATH(c.id), id: photo.id });
      setView(URL.createObjectURL(f.blob));
    } catch (e) {
      toast(fileErrorText(e));
    }
    setOpening(false);
  }
  async function newPhoto(file) {
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      await queuePhoto({ id: c.id, challan: c, blob, oldId: photo.state === 'kept' ? photo.id : '' });
      afterSave(ctx, Promise.resolve(), 'Photo saved.');
    } catch (e) {
      toast(errorText(e));
    }
  }
  function remove() {
    if (!ctx.can('sal_challan', 'delete')) return toast(NOT_ALLOWED.delete);
    if (c.invoice) return toast('This challan is on an invoice: take it off the invoice first.');
    if (!armed) return setArmed(true);
    const fileId = photo.state === 'kept' ? photo.id : '';
    challanStore
      .deleteChallan(c, name)
      .then(() => {
        toast('Challan ' + c.no + ' deleted.');
        if (fileId) files.bin(ctx.drive, { kind: 'challan', path: CHALLAN_PATH(c.id), id: fileId }).catch(() => {});
      })
      .catch((e) => toast(errorText(e)));
    waitRemove('challan:' + c.id).catch(() => {});
    onClose();
  }

  return (
    <Sheet title={'Challan ' + c.no} onClose={onClose}>
      <div class="card">
        <div class="pl"><span>Challan no.</span><b>{c.no}</b></div>
        <div class="pl"><span>Date</span><b>{shortDate(c.date)}</b></div>
        <div class="pl"><span>Party</span><b>{c.party}</b></div>
        {(c.lines || []).map((l) => (
          <div class="pl" key={l.design}><span>{l.name}</span><b>{fmtInt(l.sarees)}</b></div>
        ))}
        {!(c.lines && c.lines.length) && <div class="pl"><span>Quality</span><b class="muted">Not given</b></div>}
        <div class="pl"><span>Total sarees</span><b>{fmtInt(c.sarees)}</b></div>
        {c.invoice && ctx.billing && (
          <div class="pl"><span>Invoice</span><button class="linkbtn" style="padding:0" onClick={() => onInvoice(c.invoice.id)}>{c.invoice.no} · {shortDate(c.invoice.date)} ›</button></div>
        )}
        {c.invoice && !ctx.billing && <div class="pl"><span>Bill</span><b>🔒 On a bill</b></div>}
        <div class="small muted" style="margin-top:6px">
          Saved by {c.by}{c.at ? ' · ' + shortDate(dateOfMs(c.at)) + ', ' + timeIST(c.at) : ''}{c.editedBy ? ' · changed by ' + c.editedBy : ''}
        </div>
      </div>

      <div class="card">
        <h3 class="h3">Challan photo</h3>
        {photo.state === 'kept' && !isWaiting && <button class="btn alt" disabled={opening} onClick={openPhoto}>{opening ? 'Opening…' : '📷 Open the photo'}</button>}
        {isWaiting && <p class="small">⏳ The photo is waiting on this phone and goes to Google Drive when it can.</p>}
        {!isWaiting && photo.state === 'sending' && <p class="small muted">The photo is on its way from another phone.</p>}
        {!isWaiting && !photo.state && <p class="small muted">No photo yet.</p>}
        {(canEdit || mine) && (
          <label class="btn alt small" style="display:block;text-align:center;margin-top:8px">
            📷 {photo.state || isWaiting ? 'Take a new photo' : 'Add the photo'}
            <input type="file" accept="image/*" capture="environment" style="display:none" onChange={(e) => newPhoto(e.target.files && e.target.files[0])} />
          </label>
        )}
      </div>

      {c.invoice && (canEdit || ctx.can('sal_challan', 'delete')) && (
        <p class="lock">🔒 This challan is on {ctx.billing ? 'invoice ' + c.invoice.no : 'a bill'}, so it can't be changed or deleted. {ctx.billing ? 'Take it off the invoice first.' : 'Ask the office to take it off the bill first.'}</p>
      )}
      {canEdit && !c.invoice && <button class="btn alt small" onClick={() => onEdit(c)}>Change details</button>}
      {ctx.can('sal_challan', 'delete') && !c.invoice && (
        <button class="btn alt danger" style="margin-top:12px" onClick={remove}>{armed ? 'Tap again to delete this challan' : 'Delete this challan'}</button>
      )}
      {view && <PhotoViewer src={view} onClose={() => setView('')} />}
    </Sheet>
  );
}

// ---- The tab ----

export function ChallanView({ ctx }) {
  const { data, today, toast } = ctx;
  const canAdd = ctx.can('sal_challan', 'add');
  const [month, setMonth] = useState(monthKey(today));
  const [form, setForm] = useState(null);
  const [detail, setDetail] = useState('');
  const [openId, setOpenId] = useState('');
  const [newInvoice, setNewInvoice] = useState(false);
  const [invoiceId, setInvoiceId] = useState('');
  const [prices, setPrices] = useState(false);
  const waiting = useWaiting();
  const m = useMemo(() => monthChallans(data.challans, month), [data.challans, month]);
  const billing = ctx.billing && !ctx.billingRefused;
  // Web app: the challan form stays open on the left, this month's challans on the right.
  const side = inDesk && canAdd && !ctx.challansRefused;
  const [fresh, setFresh] = useState(0);

  useEffect(() => {
    if (waiting.length && (ctx.drive || files.trial)) flushChallanPhotos(ctx);
  }, [ctx.drive, waiting.length]);

  function sendNow() {
    flushChallanPhotos(ctx).then((r) => toast(r.error ? fileErrorText(r.error) : r.sent ? 'Sent ' + plural(r.sent, 'photo', 'photos') + '.' : 'Nothing to send.'));
  }

  return (
    <div class={'page' + (side ? ' dwide dsplit' : '')}>
      {side && (
        <div class="dleft">
          <ChallanForm key={(form && form.challan ? form.challan.id : 'new') + fresh} ctx={ctx} inline challan={(form && form.challan) || null} onClose={() => { setForm(null); setFresh((n) => n + 1); }} />
        </div>
      )}
      <div class={side ? 'dright' : undefined}>
      <div class="menubar">
        <div class="menu-date" style="flex:1">Delivery challans</div>
        {(waiting.length > 0 || billing) && (
          <Menu id="more" openId={openId} setOpenId={setOpenId} icon="⋯" align="right" ariaLabel="More">
            {waiting.length > 0 && <MenuItem onSelect={sendNow}>⏳ Send the {plural(waiting.length, 'waiting photo', 'waiting photos')}</MenuItem>}
            {billing && <MenuItem onSelect={() => setPrices(true)}>🏷️ Party prices</MenuItem>}
          </Menu>
        )}
      </div>

      {ctx.challansRefused && (
        <div class="warn">Firebase refused the challans: its safety rules are older than the app. The master taps Update safety rules in P&L › Setup.</div>
      )}
      {canAdd && !ctx.challansRefused && !side && <button class="btn" style="margin-bottom:12px" onClick={() => setForm({})}>＋ New challan</button>}

      {waiting.length > 0 && (
        <div class="card small">⏳ {waiting.length === 1 ? '1 challan photo is' : waiting.length + ' challan photos are'} waiting on this phone for Google Drive. <button class="linkbtn" onClick={sendNow}>Send now</button></div>
      )}

      {ctx.billing && ctx.billingRefused && (
        <div class="warn">Firebase refused the invoices: its safety rules are older than the app. The master taps Update safety rules in P&L › Setup.</div>
      )}
      {billing && !ctx.challansRefused && <ToBill ctx={ctx} onNew={() => setNewInvoice(true)} onOpen={setDetail} />}

      <div class="menubar">
        <button class="menu-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">‹</button>
        <div class="menu-date">Challans · {monthLabel(month)}</div>
        <button class="menu-btn" disabled={month >= monthKey(today)} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month">›</button>
      </div>
      <div class="card">
        {!m.count && <div class="empty">No challans in {monthLabel(month)}.</div>}
        {m.count > 0 && (
          <>
            <div class="pl"><span>{plural(m.count, 'challan', 'challans')}</span><b>{plural(m.total, 'saree', 'sarees')}</b></div>
            {m.parties.map((p) => (
              <div class="pl small" key={p.party}><span>{p.party} · {plural(p.count, 'challan', 'challans')}</span><b>{fmtInt(p.sarees)}</b></div>
            ))}
          </>
        )}
      </div>
      {m.count > 0 && (
        <div class="card tablecard">
          <table class={'ctable mlist' + (billing ? ' dense' : '')}>
            <thead>
              <tr><th>No.</th><th>Date</th><th>Party</th><th class="c">Quality</th><th class="c">Sarees</th>{billing && <th class="c">Invoice</th>}<th class="ph" aria-label="Photo">📷</th></tr>
            </thead>
            <tbody>
              {m.items.flatMap((c) => {
                const st = (c.photo && c.photo.state) || '';
                const mark = waiting.includes(c.id) || st === 'sending' ? '⏳' : st === 'kept' ? '📷' : '–';
                const ls = tableLines(c);
                const span = ls.length;
                return ls.map((l, i) => (
                  <tr key={c.id + ':' + i} class={(i < span - 1 ? 'cont' : '') + (i > 0 ? ' next' : '')} tabIndex={i === 0 ? 0 : -1} onClick={() => setDetail(c.id)} onKeyDown={(e) => e.key === 'Enter' && setDetail(c.id)}>
                    {i === 0 && <td class="no" rowSpan={span}>{c.no}</td>}
                    {i === 0 && <td class="dt" rowSpan={span}>{shortDate(c.date)}</td>}
                    {i === 0 && <td rowSpan={span}>{c.party}</td>}
                    <td class="ln q">{l.name || '–'}</td>
                    <td class="ln num">{fmtInt(l.sarees)}</td>
                    {billing && i === 0 && (
                      <td class="inv" rowSpan={span}>
                        {c.invoice ? (
                          <button class="invcell" aria-label={'Invoice ' + c.invoice.no} onClick={(e) => { e.stopPropagation(); setInvoiceId(c.invoice.id); }}>
                            <b>{breakAfterSlash(c.invoice.no)}</b> {invoiceMark(data.invoices[c.invoice.id], data.challans, data.prices)}
                            <div class="idt">{shortDate(c.invoice.date)}</div>
                          </button>
                        ) : <span class="nobill" aria-label="No invoice">✕</span>}
                      </td>
                    )}
                    {i === 0 && <td class="ph" rowSpan={span} aria-label={mark === '📷' ? 'Photo kept' : mark === '⏳' ? 'Photo on its way' : 'No photo'}>{mark}</td>}
                  </tr>
                ));
              })}
            </tbody>
            <tfoot>
              <tr><td colSpan={4}>Total</td><td class="num">{fmtInt(m.total)}</td>{billing && <td />}<td /></tr>
            </tfoot>
          </table>
        </div>
      )}

      </div>
      {form && !side && <ChallanForm ctx={ctx} challan={form.challan || null} onClose={() => setForm(null)} />}
      {detail && (
        <ChallanDetail
          ctx={ctx}
          id={detail}
          waiting={waiting}
          onEdit={(c) => {
            setDetail('');
            setForm({ challan: c });
          }}
          onInvoice={(iid) => {
            setDetail('');
            setInvoiceId(iid);
          }}
          onClose={() => setDetail('')}
        />
      )}
      {newInvoice && <InvoiceForm ctx={ctx} onClose={() => setNewInvoice(false)} />}
      {invoiceId && <InvoiceSheet key={invoiceId} ctx={ctx} id={invoiceId} onClose={() => setInvoiceId('')} />}
      {prices && <PartyPricesSheet ctx={ctx} onClose={() => setPrices(false)} />}
    </div>
  );
}
