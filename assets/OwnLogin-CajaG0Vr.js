import{Gt as e,Kt as t,Lt as n,O as r,Rt as i,S as a,Wt as o,_ as s,b as c,ft as l,gt as u,u as d,v as f,x as p,y as m}from"./ui-CtTwLcLh.js";var h=e=>String(e||``).trim().toLowerCase();function g(e,t=[]){let n={in:[],out:[]};for(let i of[`in`,`out`]){let a=new Set,o=(e,t)=>{let r=String(e||``).trim();r&&!a.has(h(r))&&(a.add(h(r)),n[i].push({name:r,active:t}))};e&&Array.isArray(e[i])?e[i].forEach(e=>o(e.name,e.active!==!1)):r[i].forEach(e=>o(e,!0));for(let e of t)e.type===i&&!e.transferId&&!e.fix&&e.category&&o(e.category,!0)}return n}function _(e,t){return e[t].filter(e=>e.active).map(e=>e.name)}var v=e=>({in:e.in.map(e=>({...e})),out:e.out.map(e=>({...e}))});function y(e,t,n){let r=String(n||``).trim().slice(0,40),i=v(e),a=i[t].find(e=>h(e.name)===h(r));return a?a.active?{lists:i,name:a.name,change:null}:(a.active=!0,{lists:i,name:a.name,change:{type:t,name:a.name,change:`on`}}):(i[t].push({name:r,active:!0}),{lists:i,name:r,change:{type:t,name:r,change:`added`}})}function b(e,t,n,r){let i=v(e),a=i[t].find(e=>e.name===n);return!a||a.active===r?{lists:i,change:null}:(a.active=r,{lists:i,change:{type:t,name:n,change:r?`on`:`off`}})}var x=[`jacquard`,`viscose`,`personal`],S={jacquard:`Jacquard Saree`,viscose:`Viscose RFD`,personal:`Personal & trading`},C={bank:`Bank account`,od:`OD / CC account`,card:`Credit card`},w=(e,t)=>e+`_`+t;function T(e){let t=(e,...t)=>[`bank`,e,...t],r=(n,r)=>({path:t(n,`log`,e.newId()),mode:`set`,data:{...r,at:i}}),a=t=>e.commit(t);async function o(n,r,i){for(let a=0,o=i;a<24;a++,o=u(o,-1)){let i=await e.read(t(n,`months`,w(r,o))),a=i&&i.rows?Object.values(i.rows):[];if(a.length){let e=a.sort((e,t)=>e.date<t.date?-1:e.date>t.date?1:(e.seq||0)-(t.seq||0)).pop();return{date:e.date,bal:e.bal==null?null:e.bal}}}return null}return{mode:e.mode,newId:()=>e.newId(),watchGroup:(n,r)=>e.watchDoc(t(n),r),watchMonth:(n,r,i,a)=>e.watchDoc(t(n,`months`,w(r,i)),a),readMonth:(n,r,i)=>e.read(t(n,`months`,w(r,i))),watchUploads:(n,r)=>e.watchCol(t(n,`uploads`),r),addAccount(n,i,o){let s=`a`+e.newId().slice(0,12);return a([{path:t(n),mode:`merge`,data:{accounts:{[s]:{...i,order:Date.now()}}}},r(n,{action:`bank-account-add`,name:i.name,by:o})]).then(()=>s)},editAccount(e,i,o,s){let c={};for(let[e,t]of Object.entries(o))c[e]=t===``&&e===`loan`?n:t;return a([{path:t(e),mode:`merge`,data:{accounts:{[i]:c}}},r(e,{action:`bank-account-edit`,name:o.name||i,by:s})])},saveUpload(n,{acct:o,file:s,kind:c,rows:u,skipped:d,from:f,to:p,bill:m,last:h,keep:g},_){let v=e.newId(),y={};u.forEach((e,t)=>{let n=l(e.date),r={date:e.date,text:e.text||``,dr:e.dr||0,cr:e.cr||0,seq:e.seq??t,up:v};e.bal!=null&&(r.bal=e.bal),e.vdate&&(r.vdate=e.vdate),e.ref&&(r.ref=e.ref),(y[n]=y[n]||{})[e.id]=r});let b=Object.entries(y).map(([e,r])=>({path:t(n,`months`,w(o,e)),mode:`merge`,data:{acct:o,month:e,rows:r}})),x={};for(let[e,t]of Object.entries(y))x[e]=Object.keys(t);let S={acct:o,file:String(s||``).slice(0,120),kind:c||`statement`,from:f,to:p,added:u.length,skipped:d||0,ids:x,by:_,at:i};m&&(S.bill=m),g&&(S.drive={state:`waiting`,email:g.email}),b.push({path:t(n,`uploads`,v),mode:`set`,data:S});let C={};return h&&(C.last=h),m&&(C.bill=m),Object.keys(C).length&&b.push({path:t(n),mode:`merge`,data:{accounts:{[o]:C}}}),b.push(r(n,{action:`bank-upload`,acct:o,file:S.file,added:u.length,skipped:S.skipped,from:f,to:p,by:_})),a(b).then(()=>v)},keepFile(n,{acct:o,file:s,email:c,today:l},u){let d=e.newId(),f={acct:o,file:String(s||``).slice(0,120),kind:`file`,from:l,to:l,added:0,skipped:0,ids:{},by:u,at:i,drive:{state:`waiting`,email:c}};return{id:d,done:a([{path:t(n,`uploads`,d),mode:`set`,data:f},r(n,{action:`bank-keep-file`,acct:o,file:f.file,by:u})])}},removeFile(e,n,i){return a([{path:t(e,`uploads`,n.id),mode:`delete`},r(e,{action:`bank-file-remove`,acct:n.acct,file:n.file,by:i})])},driveSending(e,n,r){return a([{path:t(e,`uploads`,n),mode:`update`,data:{drive:{state:`sending`,email:r,at:i}}}])},driveKept(e,n,{id:r,size:o},s){return a([{path:t(e,`uploads`,n),mode:`update`,data:{drive:{state:`kept`,id:r,size:o||0,email:s,at:i}}}])},async undoUpload(e,i,s,c){let u=[];for(let[r,a]of Object.entries(i.ids||{})){let o={};a.forEach(e=>o[e]=n),u.push({path:t(e,`months`,w(i.acct,r)),mode:`merge`,data:{rows:o}})}if(u.push({path:t(e,`uploads`,i.id),mode:`delete`}),u.push(r(e,{action:`bank-upload-undo`,acct:i.acct,file:i.file,added:i.added,by:c})),await a(u),s&&s.last&&s.last.date>=i.from){let r=await o(e,i.acct,l(s.last.date));await a([{path:t(e),mode:`merge`,data:{accounts:{[i.acct]:{last:r||n}}}}])}},setName(e,i,o,s){return a([{path:t(e),mode:`merge`,data:{names:{[i]:o||n}}},r(e,{action:`bank-name`,key:i,party:o||``,by:s})])},setParty(e,i,o,s){let c={};for(let[e,t]of Object.entries(o))c[e]=t===``||t==null?n:t;return a([{path:t(e),mode:`merge`,data:{parties:{[i]:c}}},r(e,{action:`bank-party`,party:i,...Object.fromEntries(Object.entries(o).map(([e,t])=>[e,t||``])),by:s})])},setRow(e,i,o,s,c,u){let d={};for(let[e,t]of Object.entries(c))d[e]=t===``||t==null?n:t;return a([{path:t(e,`months`,w(i,l(o))),mode:`merge`,data:{rows:{[s]:d}}},r(e,{action:`bank-row`,acct:i,date:o,...Object.fromEntries(Object.entries(c).map(([e,t])=>[e,t||``])),by:u})])},addCategory(e,n,i,o){return a([{path:t(e),mode:`merge`,data:{cats:{[n]:{type:i}}}},r(e,{action:`bank-cat`,name:n,type:i,by:o})])},importNames(e,n,i){return a([{path:t(e),mode:`merge`,data:{names:n}},r(e,{action:`bank-import-names`,count:Object.keys(n).length,by:i})])}}}var E=`rules_version = '2';
// Safety rules for the Cashbook, Salary, Production, Job card and P&L apps.
// Who may do what:
// - Your own login (its email goes below as replace-with-your-email) is the master: it sees and
//   changes everything, and only it opens Logins (access/) and the personal and trading bank
//   accounts (bank/personal).
// - Every other login gets, per area, the rights the master ticks in P&L › Setup › Logins: see, add,
//   edit, delete. They are kept in access/{email}; these rules read them on every request.
//   Areas: cash_jacquard, cash_viscose (Cashbook); bank_jacquard, bank_viscose (Bank tab);
//   sal_sheet (daily sheet, Production link); sal_staff (workers, machines, machine groups);
//   sal_beam (beam passing, beam card photos, checking Beam finished reports); sal_challan
//   (delivery challans for job work and their photos); sal_bill (invoices on the challans, with
//   the party prices and amounts: seeing it also reads the challans; only the master sets prices);
//   sal_pay (salaries, PINs, design rates, passing charges, pay, upad); pnl (P&L and loans: seeing
//   it also reads the jacquard cashbook, passbook and salaries it is worked out from).
// - A login whose rights the master hasn't saved yet keeps what it had before the logins page: the
//   shared cashbook login (its email goes below as replace-with-cashbook-email) everything except
//   Logins and the personal accounts; supervisors listed on salary/jacquard the daily sheet, beams
//   and challans, and they see the workers and machines.
// Also: entries are never wiped, only moved to the bin; a day's cash count only on that India date,
// locked afterwards (only the reason for a difference can be added); the opening cash and start date
// are set once and never changed; change histories only grow; bill photos stay small; job cards
// are read with a PIN, without signing in, and can send a Beam finished report that someone with
// the Beams tick checks. Files in Google Drive go through a Google script that asks these rules,
// with the person's own login, before it keeps, opens or bins a file.
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() {
      return request.auth != null && 'email' in request.auth.token;
    }
    function myEmail() {
      return request.auth.token.email.lower();
    }
    function isMe() {
      return signedIn() && myEmail() == 'replace-with-your-email';
    }
    function isShared() {
      return signedIn() && myEmail() == 'replace-with-cashbook-email';
    }
    function accessPath() {
      return /databases/$(database)/documents/access/$(myEmail());
    }
    function salaryPath() {
      return /databases/$(database)/documents/salary/jacquard;
    }
    function oldSupervisor() {
      return exists(salaryPath()) && myEmail() in get(salaryPath()).data.get('supervisors', []);
    }
    function oldRights(area) {
      return isShared()
        ? ['see', 'add', 'edit', 'delete']
        : ((area == 'sal_sheet' || area == 'sal_beam' || area == 'sal_challan') && oldSupervisor()
          ? ['see', 'add', 'edit', 'delete']
          : (area == 'sal_staff' && oldSupervisor() ? ['see'] : []));
    }
    // A login's rights in an area: from its access document once the master has saved it.
    function rights(area) {
      return exists(accessPath()) ? get(accessPath()).data.get('areas', {}).get(area, []) : oldRights(area);
    }
    function can(area, right) {
      return isMe() || (signedIn() && right in rights(area));
    }
    function canChange(area) {
      return isMe() || (signedIn() && rights(area).hasAny(['add', 'edit', 'delete']));
    }
    function changed() {
      return request.resource.data.diff(resource.data).affectedKeys();
    }

    // ---- Logins: only the master ----
    match /access/{email} {
      allow read: if isMe() || (signedIn() && myEmail() == email);
      allow write: if isMe();
    }

    // ---- Settings shared by the apps (the Google Drive script's link): every login reads, the master sets ----
    match /settings/{id} {
      allow read: if signedIn();
      allow write: if isMe();
    }

    // ---- Cashbook ----
    function okUnit(unit) {
      return unit in ['jacquard', 'viscose'];
    }
    function cash(unit) {
      return 'cash_' + unit;
    }
    // The P&L is worked out from the jacquard cashbook: whoever sees the P&L reads it too.
    function readBook(unit) {
      return okUnit(unit) && (can(cash(unit), 'see') || (unit == 'jacquard' && can('pnl', 'see')));
    }
    function two(n) {
      return (n < 10 ? '0' : '') + string(n);
    }
    function todayIST() {
      let t = request.time + duration.value(330, 'm');
      return string(t.year()) + '-' + two(t.month()) + '-' + two(t.day());
    }
    function validEntry(d) {
      return d.type in ['in', 'out']
        && d.amount is number
        && d.amount > 0
        && d.date is string
        && d.date.size() == 10;
    }
    // The book's own document: the opening cash and start date are set once and never changed;
    // categories need Edit; the logins record (which email is the master) only the master, or the
    // shared login while there is no master yet.
    function bookChangeOk(unit) {
      let ch = changed();
      return (!ch.hasAny(['settings']) || (resource.data.get('settings', null) == null && can(cash(unit), 'add')))
        && (isMe() || (ch.hasOnly(['settings', 'categories', 'logins'])
          && (!ch.hasAny(['categories']) || can(cash(unit), 'edit'))
          && (!ch.hasAny(['logins']) || (isShared() && resource.data.get('logins', {}).get('me', '') == ''))));
    }
    // Moving an entry to the bin or back needs Delete, and changes nothing else.
    function binChange() {
      return request.resource.data.get('deleted', false) != resource.data.get('deleted', false);
    }
    function binOnly() {
      return changed().hasOnly(['deleted', 'deletedBy', 'deletedAt', 'restoredBy', 'restoredAt']);
    }
    match /books/{unit} {
      allow read: if readBook(unit);
      allow create: if okUnit(unit) && can(cash(unit), 'add')
        && request.resource.data.keys().hasOnly(['settings', 'categories']);
      allow update: if okUnit(unit) && bookChangeOk(unit);
      allow delete: if false;
      match /entries/{entry} {
        allow read: if readBook(unit);
        allow create: if okUnit(unit) && can(cash(unit), 'add')
          && validEntry(request.resource.data)
          && request.resource.data.addedAt == request.time
          && request.resource.data.get('deleted', false) == false;
        allow update: if okUnit(unit)
          && validEntry(request.resource.data)
          && request.resource.data.addedAt == resource.data.addedAt
          && (binChange() ? (binOnly() && can(cash(unit), 'delete')) : can(cash(unit), 'edit'));
        allow delete: if false;
      }
      match /days/{day} {
        allow read: if readBook(unit);
        allow create: if okUnit(unit) && can(cash(unit), 'add')
          && day == todayIST()
          && request.resource.data.countedAt == request.time;
        allow update: if okUnit(unit) && can(cash(unit), 'add')
          && changed().hasOnly(['reason', 'fixEntryId', 'fixedBy', 'fixedAt']);
        allow delete: if false;
      }
      match /log/{item} {
        allow read: if okUnit(unit) && can(cash(unit), 'see');
        allow create: if okUnit(unit) && canChange(cash(unit)) && request.resource.data.at == request.time;
        allow update, delete: if false;
      }
      match /photos/{photo} {
        allow read: if okUnit(unit) && can(cash(unit), 'see');
        allow create, update: if okUnit(unit) && (can(cash(unit), 'add') || can(cash(unit), 'edit'))
          && request.resource.data.data is string
          && request.resource.data.data.size() < 900000;
        allow delete: if okUnit(unit) && can(cash(unit), 'edit');
      }
    }

    // ---- Bank passbook (Cashbook › Bank) ----
    // jacquard and viscose by their ticks (whoever sees the P&L also reads the jacquard passbook);
    // personal and trading: the master only.
    function readBank(group) {
      return (group == 'personal' && isMe())
        || (group in ['jacquard', 'viscose'] && (can('bank_' + group, 'see') || (group == 'jacquard' && can('pnl', 'see'))));
    }
    function bankCan(group, right) {
      return (group == 'personal' && isMe()) || (group in ['jacquard', 'viscose'] && can('bank_' + group, right));
    }
    function bankChange(group) {
      return (group == 'personal' && isMe()) || (group in ['jacquard', 'viscose'] && canChange('bank_' + group));
    }
    match /bank/{group} {
      allow read: if readBank(group);
      allow create, update: if bankChange(group);
      allow delete: if false;
      match /months/{id} {
        allow read: if readBank(group);
        allow create, update: if bankChange(group);
        allow delete: if false;
      }
      match /uploads/{id} {
        allow read: if readBank(group);
        allow create: if bankCan(group, 'add');
        // Only where its statement file is kept (Google Drive) changes, by the login sending it.
        allow update: if bankCan(group, 'add') && changed().hasOnly(['drive'])
          && request.resource.data.drive.email == myEmail();
        allow delete: if bankCan(group, 'delete');
      }
      match /log/{item} {
        allow read: if readBank(group);
        allow create: if bankChange(group) && request.resource.data.at == request.time;
        allow update, delete: if false;
      }
    }

    // ---- Salary, Production, Job card and P&L (salary/jacquard) ----
    function salSee() {
      return can('sal_sheet', 'see') || can('sal_staff', 'see') || can('sal_beam', 'see') || can('sal_challan', 'see')
        || can('sal_bill', 'see') || can('sal_pay', 'see');
    }
    function salChange() {
      return canChange('sal_sheet') || canChange('sal_staff') || canChange('sal_pay');
    }
    function pnlSee() {
      return can('pnl', 'see');
    }
    function onlyChanged(keys) {
      return changed().hasOnly(keys);
    }
    // The salary settings: design names (pay), machine groups (workers and machines), the old
    // supervisors list (master only).
    function configChangeOk() {
      let ch = changed();
      return isMe() || (ch.hasOnly(['unit', 'designNames', 'machineGroups'])
        && (!ch.hasAny(['unit']) || salChange())
        && (!ch.hasAny(['designNames']) || canChange('sal_pay'))
        && (!ch.hasAny(['machineGroups']) || canChange('sal_staff')));
    }
    // A passing: one record per beam, saved by the login itself, at the server's time.
    function validBeam(d) {
      return d.keys().hasOnly(['machineId', 'machineName', 'slot', 'qualityId', 'qualityName', 'ends', 'pattern',
          'colour', 'beamNo', 'meters', 'date', 'passerId', 'passerName', 'email', 'by', 'at', 'photo'])
        && d.machineId is string && d.slot is int && d.slot >= 1 && d.slot <= 9
        && d.ends is int && d.meters is number && d.date is string && d.date.size() == 10
        && d.email == myEmail() && d.at == request.time
        && (!('photo' in d) || reportPhoto(d.photo));
    }
    // A passing saved from a worker's Beam passed report keeps that report's photo.
    function reportPhoto(p) {
      return p is map && p.keys().hasOnly(['state', 'id', 'size', 'email', 'at', 'report'])
        && p.state == 'kept' && p.report is string && p.id is string
        && get(/databases/$(database)/documents/salary/jacquard/beamReports/$(p.report)).data.get('photo', {}).get('id', '') == p.id;
    }
    function cardPath(card) {
      return /databases/$(database)/documents/salary/jacquard/cards/$(card);
    }
    function validReport(d) {
      return d.keys().hasOnly(['machineId', 'machineName', 'slots', 'card', 'worker', 'state', 'at', 'kind'])
        && d.card is string && d.card.size() == 64
        && d.worker is string && d.worker.size() > 0
        && d.machineId is string && d.machineName is string
        && d.slots is list && d.slots.size() <= 9
        && (d.get('kind', 'finish') == 'pass' ? d.slots.size() == 0 : (d.get('kind', 'finish') == 'finish' && d.slots.size() >= 1))
        && d.state == 'new' && d.at == request.time
        && exists(cardPath(d.card)) && get(cardPath(d.card)).data.get('name', '') == d.worker;
    }
    // A delivery challan for job work: the few details typed from the handwritten challan, its sarees
    // by quality in lines (sarees is their total).
    function validChallan(d) {
      return d.keys().hasOnly(['no', 'date', 'party', 'sarees', 'lines', 'email', 'by', 'at', 'photo', 'editedBy', 'editedAt', 'invoice'])
        && d.no is string && d.no.size() > 0 && d.no.size() <= 20
        && d.date is string && d.date.size() == 10
        && d.party is string && d.party.size() > 0 && d.party.size() <= 60
        && d.sarees is int && d.sarees > 0 && d.sarees <= 100000
        && (d.get('lines', null) == null || (d.lines is list && d.lines.size() >= 1 && d.lines.size() <= 20))
        && d.email is string && d.by is string;
    }
    // Invoices on the challans (the Invoices tick). Each challan on an invoice carries its id, no. and
    // date; the invoice it names must be there once the save is done.
    function invoicePath(id) {
      return /databases/$(database)/documents/salary/jacquard/invoices/$(id);
    }
    function validInvoiceRef(v) {
      return v is map && v.keys().hasOnly(['id', 'no', 'date'])
        && v.id is string && v.id.size() > 0 && v.id.size() <= 40
        && v.no is string && v.no.size() > 0 && v.no.size() <= 30
        && v.date is string && v.date.size() == 10
        && existsAfter(invoicePath(v.id));
    }
    // Putting a challan on an invoice needs Add; moving it to a new no. or date, Edit; taking it off,
    // Edit or Delete. Nothing else on the challan changes with it.
    function invoiceChangeOk() {
      let before = resource.data.get('invoice', null);
      let after = request.resource.data.get('invoice', null);
      return onlyChanged(['invoice'])
        && ((before == null && after != null && can('sal_bill', 'add') && validInvoiceRef(after))
          || (before != null && after != null && can('sal_bill', 'edit') && validInvoiceRef(after))
          || (before != null && after == null && (can('sal_bill', 'edit') || can('sal_bill', 'delete'))));
    }
    function validInvoice(d) {
      return d.keys().hasOnly(['no', 'date', 'party', 'vyapar', 'by', 'at', 'editedBy', 'editedAt'])
        && d.no is string && d.no.size() > 0 && d.no.size() <= 30
        && d.date is string && d.date.size() == 10
        && d.party is string && d.party.size() > 0 && d.party.size() <= 60
        && (d.get('vyapar', null) == null || (d.vyapar is number && d.vyapar > 0))
        && d.by is string;
    }
    match /salary/{unit} {
      allow read: if unit == 'jacquard' && (salSee() || pnlSee());
      allow create: if unit == 'jacquard' && (isMe() || (salChange()
        && request.resource.data.keys().hasOnly(['unit', 'designNames', 'machineGroups'])));
      allow update: if unit == 'jacquard' && configChangeOk();
      allow delete: if false;
      match /workers/{id} {
        allow read: if salSee() || pnlSee();
        allow create: if can('sal_staff', 'add');
        // A new job card PIN moves his card: the pay side changes only the card's id.
        allow update: if can('sal_staff', 'edit')
          || (can('sal_staff', 'delete') && onlyChanged(['active']))
          || (canChange('sal_pay') && onlyChanged(['cardId']));
        allow delete: if can('sal_staff', 'delete');
      }
      match /machines/{id} {
        allow read: if salSee() || pnlSee();
        allow create: if can('sal_staff', 'add');
        // The design a machine runs from a date is set on the daily sheet.
        allow update: if can('sal_staff', 'edit')
          || ((can('sal_sheet', 'edit') || can('sal_sheet', 'delete')) && onlyChanged(['designs']))
          || (can('sal_staff', 'delete') && onlyChanged(['active']));
        allow delete: if can('sal_staff', 'delete');
      }
      match /days/{day} {
        allow read: if salSee() || pnlSee();
        allow create, update: if canChange('sal_sheet')
          && day.size() == 10
          && request.resource.data.keys().hasOnly(['meters', 'incentive', 'attendance', 'reading', 'stops', 'checks', 'updatedBy', 'updatedAt'])
          && (!('stops' in request.resource.data) || request.resource.data.stops is map)
          && (!('checks' in request.resource.data) || request.resource.data.checks is map)
          && request.resource.data.updatedAt == request.time;
        allow delete: if false;
      }
      match /cards/{card} {
        allow get: if card.size() == 64;
        allow list: if false;
        allow create, update: if salChange();
        allow delete: if canChange('sal_pay') || can('sal_staff', 'delete');
      }
      match /cardPay/{card} {
        allow get: if card.size() == 64;
        allow list: if false;
        allow write: if canChange('sal_pay');
      }
      match /log/{item} {
        allow read: if can('sal_pay', 'see') || pnlSee();
        allow create: if (salChange() || canChange('sal_beam') || canChange('sal_challan') || canChange('sal_bill')
            || canChange('pnl'))
          && request.resource.data.at == request.time;
        allow update, delete: if false;
      }
      match /workerPay/{id} {
        allow read: if can('sal_pay', 'see') || pnlSee();
        allow create: if can('sal_pay', 'add') || can('sal_pay', 'edit');
        allow update: if can('sal_pay', 'edit');
        allow delete: if can('sal_pay', 'delete');
      }
      match /designs/{id} {
        allow read: if can('sal_pay', 'see') || pnlSee();
        allow create: if can('sal_pay', 'add');
        allow update: if can('sal_pay', 'edit');
        allow delete: if false;
      }
      match /advances/{id} {
        allow read: if can('sal_pay', 'see');
        allow create: if can('sal_pay', 'add');
        // Removing an upad marks it deleted.
        allow update: if can('sal_pay', 'delete');
        allow delete: if false;
      }
      match /pays/{id} {
        allow read: if can('sal_pay', 'see');
        allow create, update: if can('sal_pay', 'add');
        allow delete: if can('sal_pay', 'delete');
      }
      match /pnl/{id} {
        allow read: if pnlSee();
        allow create, update: if canChange('pnl');
        allow delete: if can('pnl', 'delete');
      }
      // Beam qualities (pattern and colours) and each machine's beams: workers & machines.
      match /beamQualities/{id} {
        allow read: if salSee() || pnlSee();
        allow create: if can('sal_staff', 'add');
        allow update: if can('sal_staff', 'edit') || (can('sal_staff', 'delete') && onlyChanged(['active']));
        allow delete: if false;
      }
      // One record per beam passed. Its card photo (in Google Drive) can be added by whoever passed
      // it; changing anything else, or marking it finished, needs Edit.
      match /beams/{id} {
        allow read: if salSee() || pnlSee();
        allow create: if can('sal_beam', 'add') && validBeam(request.resource.data);
        allow update: if can('sal_beam', 'edit')
          || (can('sal_beam', 'add') && resource.data.email == myEmail() && onlyChanged(['photo']));
        allow delete: if can('sal_beam', 'delete');
      }
      // A Beam passed report's photo: the job card (no login) writes the Drive file's id once, within
      // two hours. The Drive script only opens a file it made for this very report.
      function cardPhoto() {
        return resource.data.get('kind', '') == 'pass' && resource.data.state == 'new'
          && !('photo' in resource.data) && onlyChanged(['photo'])
          && request.resource.data.photo is map && request.resource.data.photo.keys().hasOnly(['id', 'size'])
          && request.resource.data.photo.id is string && request.resource.data.photo.id.size() > 0
          && request.resource.data.photo.id.size() < 100 && request.resource.data.photo.size is int
          && request.time < resource.data.at + duration.value(2, 'h');
      }
      // Beam finished reports from the job cards (no login): his card must exist and the name must be
      // his. The Drive script reads one by its id to send the notification; checking needs Edit.
      match /beamReports/{id} {
        allow get: if true;
        allow list: if can('sal_beam', 'see');
        allow create: if validReport(request.resource.data);
        allow update: if (can('sal_beam', 'edit') && resource.data.state == 'new'
            && onlyChanged(['state', 'checkedBy', 'checkedAt', 'beamIds'])
            && request.resource.data.state in ['yes', 'no'])
          || cardPhoto();
        allow delete: if false;
      }
      // Delivery challans (job work), each with a photo of the handwritten challan in Google Drive:
      // added by the login itself at the server's time; whoever added one can add its photo;
      // changing anything else needs Edit (who added it, and when, never change). A challan on an
      // invoice is locked: it can't be changed or deleted until it is taken off the invoice.
      match /challans/{id} {
        allow read: if can('sal_challan', 'see') || can('sal_bill', 'see');
        allow create: if can('sal_challan', 'add') && validChallan(request.resource.data)
          && !request.resource.data.keys().hasAny(['photo', 'editedBy', 'editedAt', 'invoice'])
          && request.resource.data.email == myEmail() && request.resource.data.at == request.time;
        allow update: if (can('sal_challan', 'edit') && resource.data.get('invoice', null) == null
            && validChallan(request.resource.data) && !changed().hasAny(['email', 'by', 'at', 'invoice']))
          || ((can('sal_challan', 'edit') || (can('sal_challan', 'add') && resource.data.email == myEmail()))
            && onlyChanged(['photo']))
          || invoiceChangeOk();
        allow delete: if can('sal_challan', 'delete') && resource.data.get('invoice', null) == null;
      }
      // Invoices: who made it, and when, never change. Only logins with the Invoices tick read them.
      match /invoices/{id} {
        allow read: if can('sal_bill', 'see');
        allow create: if can('sal_bill', 'add') && validInvoice(request.resource.data)
          && !request.resource.data.keys().hasAny(['editedBy', 'editedAt']) && request.resource.data.at == request.time;
        allow update: if can('sal_bill', 'edit') && validInvoice(request.resource.data)
          && !changed().hasAny(['by', 'at', 'party']);
        allow delete: if can('sal_bill', 'delete');
      }
      // The party prices (a price per saree for each party, from a date) and the GST %: the master
      // sets them; logins with the Invoices tick read them.
      match /billing/{doc} {
        allow read: if can('sal_bill', 'see');
        allow write: if isMe() && doc == 'prices'
          && request.resource.data.keys().hasOnly(['gst', 'parties', 'by', 'at'])
          && request.resource.data.gst is number && request.resource.data.gst >= 0 && request.resource.data.gst <= 50
          && request.resource.data.parties is map;
      }
    }
  }
}
`;function D(e,t){return E.replace(/replace-with-cashbook-email/g,(e||`replace-with-cashbook-email`).toLowerCase()).replace(/replace-with-your-email/g,(t||`replace-with-your-email`).toLowerCase())}function O(e,t){let n=e.user&&e.user.email?e.user.email.toLowerCase():``,r=e.access&&e.access.master&&n||t&&t.me||``;return{me:r,shared:t&&t.shared||(n&&n!==r?n:``)}}function k(){let[t,n]=o({ready:!1,data:null});return e(()=>m.watchSettings(n),[]),t.data&&t.data.url||``}var A=null;function j(){A=null}async function M(e,{me:t,shared:n},r){let i=await a(D(n,t)),o=e+`|`+i;if(!r&&A&&A.key===o&&Date.now()-A.at<3e5)return A.value;let s;try{let t=await m.rules(e);s={version:t.version||0,rules:t.hash===i?`same`:`old`,back:!!t.back}}catch(e){s={version:e.version||0,rules:`unknown`,code:e.code||``,error:p(e)}}return A={key:o,at:Date.now(),value:s},s}function N(t,n,r){let i=k(),a=!!(t.access&&t.access.master)&&!!(i||m.trial),s=O(t,n),[c,l]=o(null),[u,d]=o(0);return e(()=>{if(!a)return;let e=!0;return M(i,s,u>0).then(t=>e&&l(t)),()=>{e=!1}},[a,i,s.me,s.shared,u,r]),{on:a,url:i,emails:s,st:c,refresh:()=>d(e=>e+1)}}function P({ctx:e,g:t}){let[n,r]=o(``),[i,c]=o(!1),{st:l,emails:u}=t;async function d(){r(`update`);try{let n=await m.rulesUpdate(t.url,{me:u.me,shared:u.shared,want:await a(E),hash:await a(D(u.shared,u.me))});j(),e.toast(n.same?`The rules in Firebase were already up to date.`:`Safety rules updated. They work within a minute.`)}catch(t){e.toast(p(t))}r(``),t.refresh()}async function f(){if(!i)return c(!0);c(!1),r(`back`);try{await m.rulesBack(t.url),j(),e.toast(`The old rules are back. They work within a minute.`)}catch(t){e.toast(p(t))}r(``),t.refresh()}return s(`div`,{class:`onetap`,children:[!l&&s(`p`,{class:`small muted`,children:`Checking the rules in Firebase…`}),l&&l.rules===`same`&&s(`p`,{class:`small`,children:`✓ The safety rules in Firebase are this app's.`}),l&&l.rules===`old`&&s(`p`,{class:`small out`,children:`The safety rules in Firebase are older than this app.`}),l&&l.rules===`unknown`&&s(`p`,{class:`small muted`,children:l.code===`unknown-action`?`To update them in one tap, first update the Google script (P&L › Setup › Google Drive).`:l.error}),l&&l.rules===`old`&&!u.shared&&s(`p`,{class:`small out`,children:`Set the shared login's email first (P&L › Setup › Logins).`}),l&&l.rules===`old`&&u.shared&&s(`button`,{class:`btn`,disabled:!!n,onClick:d,children:n===`update`?`Updating…`:`Update safety rules`}),l&&l.back&&s(`button`,{class:`linkbtn`,disabled:!!n,onClick:f,children:n===`back`?`Putting back…`:i?`Tap again to put back the old rules`:`Put back the old rules`})]})}var F=`https://console.firebase.google.com/project/cashbook-8ca4d/firestore`;function I(){let[t,n]=o({ready:!1,logins:null});return e(()=>f.watchDoc([`books`,`jacquard`],e=>n({ready:!0,logins:e.data&&e.data.logins||null})),[]),t}function L(e,t){navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(e).then(()=>t(`Copied. Now paste it in Firebase.`),()=>t(`Could not copy: hold the text below to copy it.`)):t(`Could not copy: hold the text below to copy it.`)}function R({ctx:e,logins:t,why:n}){let{me:r,shared:i}=O(e,t),a=D(i,r),c=N(e,t),[l,u]=o(!1),[d,f]=o(!1);return s(`div`,{class:`rules`,children:[n&&s(`p`,{style:`margin-top:0`,children:n}),c.on&&s(P,{ctx:e,g:c}),c.on&&!d&&s(`button`,{class:`linkbtn`,onClick:()=>f(!0),children:`Or copy and paste them yourself`}),(!c.on||d)&&s(z,{ctx:e,text:a,shared:i,show:l,setShow:u})]})}function z({ctx:e,text:n,shared:r,show:i,setShow:a}){return s(t,{children:[s(`ol`,{class:`steps`,children:[s(`li`,{children:[`Tap `,s(`b`,{children:`Copy the new rules`}),`.`]}),s(`li`,{children:[`Open `,s(`a`,{href:F,target:`_blank`,rel:`noopener`,children:`Firebase › Firestore Database`}),` and tap `,s(`b`,{children:`Rules`}),`.`]}),s(`li`,{children:[`Select all the old rules, paste, and tap `,s(`b`,{children:`Publish`}),`.`]})]}),!r&&s(`p`,{class:`small out`,children:`Put the shared cashbook login's email where the rules say replace-with-cashbook-email.`}),s(`button`,{class:`btn`,onClick:()=>L(n,e.toast),children:`Copy the new rules`}),s(`button`,{class:`linkbtn`,onClick:()=>a(!i),children:i?`Hide the rules`:`Show the rules`}),i&&s(`textarea`,{class:`rulestext`,readOnly:!0,value:n,rows:10})]})}function B({ctx:e}){let{ready:n,logins:r}=I(),[i,a]=o(``),[l,u]=o(``),[p,m]=o(!1),[h,g]=o(!1);if(c.mode===`local`||!n)return null;let _=e.user&&e.user.email?e.user.email.toLowerCase():``,v=r&&r.me;async function y(t){t.preventDefault();let n=i.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(n))return e.toast(`Type an email, like name@example.com.`);if(l.length<6)return e.toast(`The password needs at least 6 letters or numbers.`);if(n===_)return e.toast(`That is the shared login. Choose another email.`);m(!0);try{await f.createLogin(n,l)}catch(t){let n=String(t&&t.code||t);if(!n.includes(`email-already-in-use`))return m(!1),e.toast(n.includes(`weak-password`)?`Choose a longer password.`:d(t))}try{await f.commit([{path:[`books`,`jacquard`],mode:`merge`,data:{logins:{shared:_,me:n}}}]),g(!0),u(``)}catch(t){e.toast(d(t))}m(!1)}return s(`div`,{class:`card`,children:[s(`h2`,{children:`Your own login`}),v?s(t,{children:[s(`p`,{class:`small`,style:`margin-top:-4px`,children:[s(`b`,{children:v}),` · `,_===v?`this phone uses it ✓`:`this phone uses the shared login`]}),(h||_!==v)&&s(R,{ctx:e,logins:r,why:h?`Made. Now let Firebase know: until the new rules are published, your login opens nothing.`:`If the rules are not published yet, do it once:`}),_!==v&&s(t,{children:[s(`p`,{class:`small muted`,children:[`Then sign out here and sign in with `,v,` on your phone only.`]}),s(`button`,{class:`btn alt`,onClick:()=>c.signOut(),children:`Sign out to use my login`})]})]}):s(`form`,{onSubmit:y,children:[s(`p`,{class:`small muted`,style:`margin-top:-4px`,children:`A login just for you. It opens everything the shared login does, and it is the only one that opens your personal and trading bank accounts. Dad's phone keeps the shared login.`}),s(`label`,{class:`f`,children:[`Email`,s(`input`,{type:`email`,value:i,autocapitalize:`off`,autocomplete:`username`,placeholder:`name@example.com`,onInput:e=>a(e.target.value)}),s(`small`,{children:`Any email works; it is only your login name.`})]}),s(`label`,{class:`f`,children:[`Password`,s(`input`,{type:`password`,value:l,autocomplete:`new-password`,onInput:e=>u(e.target.value)})]}),s(`button`,{class:`btn`,disabled:p,children:p?`Making it…`:`Make my login`})]})]})}export{k as a,S as c,_ as d,g as f,j as i,C as l,y as m,R as n,N as o,b as p,I as r,x as s,B as t,T as u};