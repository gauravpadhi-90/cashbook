import{Bt as e,C as t,Gt as n,Ht as r,Kt as i,Lt as a,Rt as o,T as s,Vt as c,Wt as l,X as u,_ as d,_t as f,at as p,ct as m,f as h,ft as g,g as _,gt as v,h as y,ht as b,i as x,l as S,lt as C,n as w,nt as T,ot as E,p as D,pt as O,qt as k,r as A,s as j,u as M,ut as N,v as P,vt as F,w as I,x as L,y as R}from"./ui-CtTwLcLh.js";import{gt as z}from"./beams-eQRrSOUd.js";import{A as B,C as ee,D as V,E as te,O as ne,S as re,T as ie,_ as ae,a as H,b as oe,c as se,d as ce,f as le,g as ue,h as de,i as fe,j as pe,k as me,l as U,m as he,n as ge,o as _e,p as ve,r as ye,s as be,u as xe,v as W,w as Se,x as Ce,y as we}from"./salaryActions-DljWKrN2.js";import{a as Te,f as Ee,i as De,n as G,o as Oe,r as ke,t as Ae,u as je}from"./OwnLogin-CajaG0Vr.js";import{A as Me,M as Ne,a as Pe,c as Fe,d as Ie,f as Le,g as Re,j as ze,k as Be,m as Ve,n as He,o as Ue,p as We,r as Ge,s as Ke,t as qe,u as Je}from"./useAccess-By5mj9b_.js";import{n as Ye,r as Xe,t as Ze}from"./desk-C5SjDYC8.js";function Qe(e){let t=(...e)=>[`salary`,`jacquard`,...e],n=e=>t(`pnl`,e),r=n=>({path:t(`log`,e.newId()),mode:`set`,data:{...n,at:o}}),i=t=>e.commit(t);return{mode:e.mode,onAuth:e.onAuth,signOut:e.signOut,watchPnl:n=>e.watchCol(t(`pnl`),n),setPrice({designId:e,designName:t,history:a,from:o,amount:s},c){return i([{path:n(`prices`),mode:`merge`,data:{designs:{[e]:W(a,o,s)}}},r({action:`pnl-price`,name:t,amount:Number(s),from:o,by:c})])},addExpense({name:t,heading:a,how:o,amount:s,from:c},l){let u=e.newId(),d={name:t,heading:a,how:o,history:W([],c,s),order:Date.now()};return i([{path:n(`expenses`),mode:`merge`,data:{items:{[u]:d}}},r({action:`pnl-expense-add`,name:t,heading:a,how:o,amount:Number(s),from:c,by:l})]).then(()=>u)},editExpense(e,{name:t,heading:a,how:o},s){return i([{path:n(`expenses`),mode:`merge`,data:{items:{[e.id]:{name:t,heading:a,how:o}}}},r({action:`pnl-expense-edit`,name:t,heading:a,how:o,by:s})])},changeAmount(e,{from:t,amount:a},o){let s=Number(a)===0;return i([{path:n(`expenses`),mode:`merge`,data:{items:{[e.id]:{history:W(e.history,t,a)}}}},r(s?{action:`pnl-expense-stop`,name:e.name,from:t,by:o}:{action:`pnl-expense-amount`,name:e.name,how:e.how,amount:Number(a),from:t,by:o})])},removeExpense(e,t){return i([{path:n(`expenses`),mode:`merge`,data:{items:{[e.id]:a}}},r({action:`pnl-expense-remove`,name:e.name,by:t})])},startList(e){return i([{path:n(`settings`),mode:`merge`,data:{listStart:`empty`,listChecked:!1}},r({action:`pnl-list-start`,source:`empty`,count:0,by:e})])},markListChecked(e){return i([{path:n(`settings`),mode:`merge`,data:{listChecked:!0,listCheckedBy:e,listCheckedAt:o}},r({action:`pnl-list-checked`,by:e})])},addBank({date:t,name:a,amount:s,note:c},l){let u=`b-`+e.newId();return i([{path:n(u),mode:`set`,data:{kind:`bank`,date:t,name:a,amount:Number(s),note:c||``,by:l,at:o}},r({action:`pnl-bank-add`,name:a,amount:Number(s),date:t,by:l})])},removeBank(e,t){return i([{path:n(e.id),mode:`delete`},r({action:`pnl-bank-remove`,name:e.name,amount:e.amount,date:e.date,by:t})])},setPowerRate(e,t,a,o){return i([{path:n(`settings`),mode:`merge`,data:{power:W(e,t,a)}},r({action:`pnl-power`,amount:Number(a),from:t,by:o})])},setCategory(e,t,a){return i([{path:n(`settings`),mode:`merge`,data:{categories:{[e]:!!t}}},r({action:`pnl-category`,name:e,on:!!t,by:a})])},setBankCat(e,t,a){return i([{path:n(`settings`),mode:`merge`,data:{bankCats:{[e]:!!t}}},r({action:`pnl-bank-category`,name:e,on:!!t,by:a})])},setStartDate(e,t){return i([{path:n(`settings`),mode:`merge`,data:{startDate:e}},r({action:`pnl-start`,date:e,by:t})])},addLoan(t,a){let s=`l-`+e.newId();return i([{path:n(s),mode:`set`,data:{...t,kind:`loan`,events:{},order:Date.now(),by:a,at:o}},r({action:`pnl-loan-add`,name:t.name,type:t.type,by:a})]).then(()=>s)},editLoan(e,t,a){return i([{path:n(e.id),mode:`merge`,data:t},r({action:`pnl-loan-edit`,name:t.name||e.name,by:a})])},addLoanEvent(t,a,o){let s=e.newId();return i([{path:n(t.id),mode:`merge`,data:{events:{[s]:{...a,by:o}}}},r({action:`pnl-loan-event`,name:t.name,event:a,by:o})])},removeLoanEvent(e,t,o){let s=(e.events||{})[t]||{};return i([{path:n(e.id),mode:`merge`,data:{events:{[t]:a}}},r({action:`pnl-loan-event-remove`,name:e.name,event:s,by:o})])},closeLoan(e,t,a){return i([{path:n(e.id),mode:`merge`,data:{closed:t}},r({action:`pnl-loan-close`,name:e.name,date:t,by:a})])},reopenLoan(e,t){return i([{path:n(e.id),mode:`merge`,data:{closed:a}},r({action:`pnl-loan-reopen`,name:e.name,by:t})])},removeLoan(e,t){return i([{path:n(e.id),mode:`merge`,data:{removed:!0}},r({action:`pnl-loan-remove`,name:e.name,by:t})])},addLink({name:t,url:a},o){let s=e.newId(),c=String(a||``).trim();return/^[a-z][a-z0-9+.-]*:/i.test(c)||(c=`http://`+c),i([{path:n(`settings`),mode:`merge`,data:{links:{[s]:{name:String(t).trim(),url:c,order:Date.now()}}}},r({action:`pnl-link-add`,name:String(t).trim(),by:o})])},removeLink(e,t){return i([{path:n(`settings`),mode:`merge`,data:{links:{[e.id]:a}}},r({action:`pnl-link-remove`,name:e.name,by:t})])}}}var K=Qe(P),q=ye(P),$e=je(P),J=e=>u(Math.round((e||0)/100)*100),Y=e=>e<0?`Loss`:`Profit`;function X(e){let t=Math.round((e||0)/100),n=Math.abs(t),r=t<0?`-`:``;return n>=1e5?r+`₹`+Math.round(n/1e4)/10+`L`:n>=1e3?r+`₹`+Math.round(n/100)/10+`K`:r+`₹`+n}function et({ctx:e}){return e.pd.loans.length?d(`div`,{class:`seg seg3 loanseg`,role:`group`,"aria-label":`Loans in the P&L`,children:Object.entries(se).map(([t,n])=>d(`button`,{class:e.loanView===t?`on md`:``,onClick:()=>e.setLoanView(t),children:n},t))}):null}var tt=e=>({none:`without loans`,interest:`with loan interest`,all:`with loan interest and principal`})[e]||``;function nt({ctx:e}){let{input:t,today:n,start:r,date:a,setDate:o,pd:s,goTab:c}=e,[u,m]=l(``),[h,g]=l({}),[_,v]=l(null),y=e=>g(t=>({...t,[e]:!t[e]})),b=a>=r&&a<=n?ue(t,a):null,S=b?(a===n?[{level:`info`,text:`Today isn’t over yet: the costs are for the whole day, the meters only as far as they’re typed in.`}]:[]).concat(b.warnings):[],w=!s.settings.listStart&&!s.expenses.length?`Start your expense list in Setup: rent, fixed salaries, EMIs and the rest.`:s.settings.listStart&&s.settings.listStart!==`empty`&&!s.settings.listChecked?`Check your expense list in Setup: it was started from your old Excel.`:``;return d(`div`,{class:`page`,children:[d(`div`,{class:`menubar`,children:[d(`button`,{class:`menu-btn`,disabled:a<=r,onClick:()=>o(T(a,-1)),"aria-label":`Previous day`,children:`‹`}),d(`label`,{class:`menu-date datepick`,children:[a===n?`Today · `:``,p(a),` ▾`,d(`input`,{type:`date`,value:a,min:r,max:n,onChange:e=>C(e.target.value)&&o(e.target.value),"aria-label":`Choose a day`})]}),d(`button`,{class:`menu-btn`,disabled:a>=n,onClick:()=>o(T(a,1)),"aria-label":`Next day`,children:`›`}),d(A,{id:`more`,openId:u,setOpenId:m,icon:`⋯`,align:`right`,ariaLabel:`More`,children:[d(x,{onSelect:()=>o(n),children:`📅 Go to today`}),e.can(`pnl`,`add`)&&d(x,{onSelect:()=>v({type:`bank`}),children:`🏦 Add a payment made by bank`})]})]}),d(et,{ctx:e}),!b&&d(`div`,{class:`card`,children:[d(`p`,{style:`margin:0`,children:[`The P&L starts on `,d(`b`,{children:f(r)}),`. Earlier days aren't counted.`]}),d(`button`,{class:`linkbtn`,onClick:()=>c(`setup`),children:`Change the start date in Setup ›`})]}),b&&d(i,{children:[d(`div`,{class:`card plcard `+(b.result<0?`loss`:`profit`),children:[d(`div`,{class:`plk`,children:[Y(b.result),` `,a===n?`today so far`:`on `+f(a)]}),d(`div`,{class:`plbig`,children:J(b.result)}),d(`div`,{class:`plsub`,children:[`Earning `,d(`b`,{children:J(b.earning)}),` · Costs `,d(`b`,{children:J(b.cost)})]}),d(`div`,{class:`small muted`,children:[b.meters?b.meters+` m woven`:`Nothing woven`,s.loans.length?` · `+tt(e.loanView):``]})]}),w&&d(`button`,{class:`tip tipbtn`,onClick:()=>c(`setup`),children:[d(`span`,{children:w}),d(`b`,{children:`›`})]}),S.length>0&&d(`div`,{class:`card warns`,children:S.map((e,t)=>d(`div`,{class:`wline `+e.level,children:[d(`span`,{"aria-hidden":`true`,children:e.level===`warn`?`⚠️`:`ℹ️`}),d(`span`,{children:e.text})]},t))}),d(`div`,{class:`card`,children:[d(`button`,{class:`hrow`,onClick:()=>y(`earn`),"aria-expanded":!!h.earn,children:[d(`b`,{class:`grow`,children:`Earning`}),d(`b`,{class:`in`,children:J(b.earning)}),d(`i`,{class:`caret`,children:h.earn?`▴`:`▾`})]}),h.earn&&d(`div`,{class:`items`,children:[!b.earnLines.length&&d(`div`,{class:`small muted`,children:`Nothing woven.`}),b.earnLines.map(e=>d(`div`,{class:`pline`,children:[d(`span`,{class:`grow`,children:[e.name,e.design?` · `+e.design:``,d(`small`,{children:[e.meters,` m × `,e.price===null?`no price`:`₹`+e.price]})]}),d(`b`,{children:e.price===null?`—`:J(e.amount)})]},e.machineId))]})]}),d(`div`,{class:`card`,children:[d(`div`,{class:`hrow static`,children:[d(`b`,{class:`grow`,children:`Costs`}),d(`b`,{class:`out`,children:J(b.cost)})]}),b.groups.map(t=>d(`div`,{class:`grp`,children:[d(`button`,{class:`hrow`,onClick:()=>y(t.key),"aria-expanded":!!h[t.key],children:[d(`span`,{class:`grow`,children:t.label}),d(`span`,{class:`amt`,children:J(t.total)}),d(`i`,{class:`caret`,children:h[t.key]?`▴`:`▾`})]}),h[t.key]&&d(`div`,{class:`items`,children:[t.items.map((n,r)=>d(`div`,{class:`pline`,children:[d(`span`,{class:`grow`,children:[n.name,n.note&&d(`small`,{children:n.note})]}),d(`b`,{children:J(n.amount)}),t.key===`bank`&&n.id&&!String(n.id).startsWith(`pb-`)&&e.can(`pnl`,`delete`)&&d(`button`,{class:`x mini`,"aria-label":`Remove `+n.name,onClick:()=>v({type:`unbank`,id:n.id}),children:`×`})]},r)),t.key===`bank`&&e.can(`pnl`,`add`)&&d(`button`,{class:`linkbtn`,onClick:()=>v({type:`bank`}),children:`＋ Add a payment made by bank`})]})]},t.key))]}),d(`p`,{class:`small muted hint`,children:`Tap a heading to see what's in it. Bank payments come from the passbook (Cashbook › Bank) by their category; switch categories on or off in Setup › Bank categories.`})]}),_&&_.type===`bank`&&d(rt,{ctx:e,date:a<=n?a:n,onClose:()=>v(null)}),_&&_.type===`unbank`&&d(it,{ctx:e,id:_.id,onClose:()=>v(null)})]})}function rt({ctx:e,date:t,onClose:n}){let{toast:r,name:i,today:a,start:o}=e,[s,c]=l(t),[u,f]=l(``),[p,m]=l(``),[h,g]=l(``),[_,v]=l(!1);async function y(){if(!u.trim())return r(`Write what it was for.`);if(!(Number(p)>0))return r(`Enter the amount.`);if(!C(s)||s>a)return r(`Choose a date up to today.`);v(!0);try{await K.addBank({date:s,name:u.trim(),amount:Number(p),note:h.trim()},i),r(`Added.`),n()}catch(e){r(M(e)),v(!1)}}return d(S,{title:`Payment made by bank`,onClose:n,children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`A cost of the jacquard unit paid by bank or UPI, so it isn't in the Cashbook. It counts on its date.`}),d(`label`,{class:`f`,children:[`What for`,d(`input`,{value:u,placeholder:`Loom repair`,onInput:e=>f(e.target.value),maxLength:60})]}),d(`label`,{class:`f`,children:[`Amount ₹`,d(`input`,{type:`number`,inputMode:`decimal`,value:p,onInput:e=>m(e.target.value)})]}),d(`label`,{class:`f`,children:[`Date`,d(`input`,{type:`date`,value:s,min:o,max:a,onInput:e=>c(e.target.value)})]}),d(`label`,{class:`f`,children:[`Note (optional)`,d(`input`,{value:h,placeholder:`UPI to Patel Engineering`,onInput:e=>g(e.target.value),maxLength:80})]}),d(`button`,{class:`btn`,disabled:_,onClick:y,children:_?`Saving…`:`Add`})]})}function it({ctx:e,id:t,onClose:n}){let{pd:r,toast:i,name:a}=e,o=r.bank.find(e=>e.id===t);return o?d(S,{title:`Remove this payment?`,onClose:n,children:[d(`p`,{style:`margin-top:0`,children:[o.name,` · `,J(Math.round(Number(o.amount)*100)),` on `,f(o.date)]}),d(`button`,{class:`btn danger`,onClick:()=>{K.removeBank(o,a).then(()=>i(`Removed.`)).catch(e=>i(M(e))),n()},children:`Remove`})]}):null}function at({ctx:e,month:t}){let{input:n,today:r,start:a,goTab:o}=e,s=g(r),[c,u]=l(t===s?Number(r.slice(8))<=15?`1`:`2`:`m`),p=N(t),m=c===`2`?t+`-16`:t+`-01`,h=c===`1`?t+`-15`:p,_=he(n,m,h),v=_.rows.some(e=>e.noPrice||e.noRate),y=_.from>_.to;return d(i,{children:[d(`div`,{class:`seg`,children:[d(`button`,{class:c===`1`?`on md`:``,onClick:()=>u(`1`),children:`1–15`}),d(`button`,{class:c===`2`?`on md`:``,onClick:()=>u(`2`),children:[`16–`,Number(p.slice(8))]}),d(`button`,{class:c===`m`?`on md`:``,onClick:()=>u(`m`),children:`Month`})]}),y?d(`div`,{class:`card empty`,children:[`Nothing to show for these days. The P&L starts on `,f(a),`.`]}):d(`div`,{class:`card ledger-card`,children:[d(`table`,{class:`ptable mtable`,children:[d(`thead`,{children:d(`tr`,{children:[d(`th`,{children:`Loom`}),d(`th`,{children:`Meters`}),d(`th`,{children:`Earning`}),d(`th`,{children:`Wages`}),d(`th`,{children:`Left`})]})}),d(`tbody`,{children:[_.rows.map(e=>d(`tr`,{children:[d(`td`,{children:[e.name,(e.noPrice>0||e.noRate>0)&&d(`span`,{title:`Price or wage rate missing`,children:` ⚠️`})]}),d(`td`,{children:e.meters||`–`}),d(`td`,{children:J(e.earning)}),d(`td`,{children:J(e.wages)}),d(`td`,{class:e.left<0?`out`:e.left>0?`in`:``,children:J(e.left)})]},e.machineId)),d(`tr`,{class:`tot`,children:[d(`td`,{children:`Total`}),d(`td`,{children:_.totals.meters}),d(`td`,{children:J(_.totals.earning)}),d(`td`,{children:J(_.totals.wages)}),d(`td`,{class:_.totals.left<0?`out`:`in`,children:J(_.totals.left)})]})]})]}),d(`p`,{class:`small muted`,style:`margin:8px 4px 0`,children:[f(_.from),` to `,f(_.to),`. Left = earning minus the meter wages (incentive included) and beam passing on that loom, before salaries, rent, electricity, loans and other costs.`]}),v&&d(`button`,{class:`linkbtn`,onClick:()=>o(`setup`),children:`⚠️ Some meters have no price or no wage rate. Set the prices in Setup ›`})]})]})}var ot=`#2a78d6`,st=`#c62f3b`;function ct(e){if(e<=0)return 1e3;let t=e/3,n=10**Math.floor(Math.log10(t)),r=t/n;return(r<=1?1:r<=2?2:r<=5?5:10)*n}function lt({rows:e,picked:t,onPick:n,today:r}){let i=e.map(e=>e.result/100),a=Math.max(0,...i),o=Math.min(0,...i),s=ct(a-o),c=Math.max(s,Math.ceil(a/s)*s),l=Math.min(0,Math.floor(o/s)*s),u=e=>18+(c-e)/(c-l||1)*170,p=[];for(let e=l;e<=c+1e-9;e+=s)p.push(e);let m=288/Math.max(1,e.length),h=Math.max(3,Math.min(24,m-2)),g=e.length>16,_=e=>Number(e.slice(8)),v=(t,n)=>!g||n===1||n%5==0||t===e.length-1,y=e.reduce((e,t)=>t.result>0&&(!e||t.result>e.result)?t:e,null),b=e.reduce((e,t)=>t.result<0&&(!e||t.result<e.result)?t:e,null),x=e=>e===0?`0`:X(e*100).replace(`₹`,``),S=(e,t)=>{let n=u(0),r=u(t),i=Math.abs(r-n);if(i<.5)return``;let a=Math.min(4,i,h/2);return t>0?`M${e},${n}V${r+a}Q${e},${r} ${e+a},${r}H${e+h-a}Q${e+h},${r} ${e+h},${r+a}V${n}Z`:`M${e},${n}V${r-a}Q${e},${r} ${e+a},${r}H${e+h-a}Q${e+h},${r} ${e+h},${r-a}V${n}Z`},C=t=>{let n=46+e.indexOf(t)*m+m/2,r=t.result/100,i=r>=0?u(r)-5:u(r)+13;return d(`text`,{x:Math.min(320,Math.max(60,n)),y:i,class:`pval`,"text-anchor":`middle`,children:X(t.result)})};return d(`svg`,{class:`pchart`,viewBox:`0 0 340 210`,role:`img`,"aria-label":`Profit or loss of each day`+(y?`, best `+X(y.result)+` on day `+_(y.date):``)+(b?`, worst `+X(b.result)+` on day `+_(b.date):``),children:[p.map(e=>d(`g`,{children:[d(`line`,{x1:46,x2:334,y1:u(e),y2:u(e),class:e===0?`pzero`:`pgrid`}),d(`text`,{x:40,y:u(e)+4,class:`ptick`,"text-anchor":`end`,children:x(e)})]},e)),e.map((e,n)=>{let i=46+n*m+(m-h)/2,a=S(i,e.result/100);return d(`g`,{children:[a&&d(`path`,{d:a,fill:e.result<0?st:ot,opacity:t&&t!==e.date?.45:1}),v(n,_(e.date))&&d(`text`,{x:i+h/2,y:204,class:`ptick`+(e.date===r?` ptoday`:``),"text-anchor":`middle`,children:_(e.date)})]},e.date)}),y&&C(y),b&&C(b),e.map((e,t)=>d(`rect`,{class:`phit`,x:46+t*m,y:18,width:m,height:192,onClick:()=>n(e.date),children:d(`title`,{children:f(e.date)+`: `+Y(e.result).toLowerCase()+` `+J(Math.abs(e.result))})},`hit`+e.date))]})}function ut({ctx:e}){let{input:t,today:n,start:r,pick:a,toast:o}=e,s=g(n),[c,h]=l(s),[_,y]=l(``),[b,S]=l(``),[C,w]=l(`days`),T=e.pd.loans.length>0,E=ae(t,c+`-01`,N(c)),D=de(E.totals,E.order),k=[];for(let e=0;e<12;e++){let t=v(s,-e);N(t)>=r&&k.push(t)}let j=g(r),M=E.days.find(e=>e.date===b)||null,P=e=>{h(e),S(``)};function F(){try{let e=E.order.filter(e=>e!==`Loan interest`&&e!==`Loan principal`),t=[];for(let n=2;n<9+e.length;n++)t.push(n);let n=E.days.map(t=>{let n={};for(let e of t.groups)n[e.label]=e.total;let r=t.earning-t.results.none;return[m(t.date),t.meters||null,t.earning/100,...e.map(e=>n[e]?n[e]/100:null),r/100,t.loan.interest/100||null,t.loan.principal/100||null,t.results.none/100,t.results.interest/100,t.results.all/100]}),r=E.totals,i=e=>({v:e,bold:!0}),a=[{name:`Days`,widths:[12,9,12,...e.map(()=>14),13,12,13,14,14,16],money:t,rows:[[`Date`,`Meters`,`Earning`,...e,`Costs without loans`,`Loan interest`,`Loan principal`,`P&L without loans`,`P&L after interest`,`P&L after interest + principal`],...n,[i(`Total`),i(r.meters),i(r.earning/100),...e.map(e=>i((r.groups[e]||0)/100)),i((r.earning-r.results.none)/100),i(r.loan.interest/100),i(r.loan.principal/100),i(r.results.none/100),i(r.results.interest/100),i(r.results.all/100)]]},{name:`Costs`,widths:[30,14],money:[1],rows:[[`Heading`,`Amount`],...e.map(e=>[e,(r.groups[e]||0)/100]),[i(`Costs without loans`),i((r.earning-r.results.none)/100)],[`Loan interest`,r.loan.interest/100],[`Loan principal`,r.loan.principal/100],[],[`Earning`,r.earning/100],[i(`P&L without loans`),i(r.results.none/100)],[i(`P&L after interest`),i(r.results.interest/100)],[i(`P&L after interest + principal`),i(r.results.all/100)]]}];Be(ze(a),`P&L `+O(c)+`.xlsx`,Me)}catch{o(`Could not make the Excel file.`)}}return d(`div`,{class:`page`,children:[d(`div`,{class:`menubar`,children:[d(`button`,{class:`menu-btn`,disabled:c<=j,onClick:()=>P(v(c,-1)),"aria-label":`Previous month`,children:`‹`}),d(A,{id:`month`,openId:_,setOpenId:y,label:O(c),ariaLabel:`Month`,children:k.map(e=>d(x,{checked:e===c,onSelect:()=>P(e),children:[O(e),e===s?` (this month)`:``]},e))}),d(`button`,{class:`menu-btn`,disabled:c>=s,onClick:()=>P(v(c,1)),"aria-label":`Next month`,children:`›`}),d(`span`,{class:`grow`}),d(A,{id:`more`,openId:_,setOpenId:y,icon:`⋯`,align:`right`,ariaLabel:`More`,children:d(x,{onSelect:F,children:[`⬇️ Download Excel (`,O(c),`)`]})})]}),d(`div`,{class:`seg`,children:[d(`button`,{class:C===`days`?`on md`:``,onClick:()=>w(`days`),children:`Days`}),d(`button`,{class:C===`machines`?`on md`:``,onClick:()=>w(`machines`),children:`Machines`})]}),C===`machines`&&d(at,{ctx:e,month:c},c),C===`days`&&d(et,{ctx:e}),C===`days`&&!E.days.length&&d(`div`,{class:`card empty`,children:[`No days to show in `,O(c),`. The P&L starts on `,f(r),`.`]}),C===`days`&&E.days.length>0&&d(i,{children:[d(`div`,{class:`card plcard `+(E.totals.result<0?`loss`:`profit`),children:[d(`div`,{class:`plk`,children:[Y(E.totals.result),` in `,O(c),c===s?` so far`:``]}),d(`div`,{class:`plbig`,children:J(E.totals.result)}),d(`div`,{class:`plsub`,children:[`Earning `,d(`b`,{children:J(E.totals.earning)}),` · Costs `,d(`b`,{children:J(E.totals.cost)})]}),d(`div`,{class:`small muted`,children:[f(E.from),` to `,f(E.to),` · `,E.totals.meters,` m woven`,T?` · `+tt(e.loanView):``]}),T&&d(`div`,{class:`three`,children:[[`none`,`Without loans`],[`interest`,`After interest`],[`all`,`After interest + principal`]].map(([t,n])=>d(`button`,{class:`tw`+(e.loanView===t?` on`:``),onClick:()=>e.setLoanView(t),children:[d(`span`,{children:n}),d(`b`,{class:E.totals.results[t]<0?`out`:`in`,children:J(E.totals.results[t])})]},t))})]}),d(`div`,{class:`card pchartcard`,children:[d(`div`,{class:`phead`,children:M?d(i,{children:[d(`span`,{class:`grow`,children:[p(M.date),`: `,Y(M.result).toLowerCase(),` `,d(`b`,{children:J(Math.abs(M.result))})]}),d(`button`,{class:`linkbtn`,onClick:()=>a(M.date),children:`Open day ›`})]}):d(`span`,{class:`grow muted`,children:`Each day's profit or loss. Tap a bar.`})}),d(lt,{rows:E.days,picked:b,onPick:e=>S(e===b?``:e),today:n}),d(`div`,{class:`pkey`,children:[d(`span`,{children:[d(`i`,{style:{background:ot}}),`Profit`]}),d(`span`,{children:[d(`i`,{style:{background:st}}),`Loss`]})]})]}),d(`div`,{class:`card`,children:[d(`h2`,{children:`Costs by heading`}),E.order.map(e=>d(`div`,{class:`pl`,children:[d(`span`,{children:e}),d(`b`,{children:J(E.totals.groups[e])})]},e)),d(`div`,{class:`pl ptotal`,children:[d(`span`,{children:`Total costs`}),d(`b`,{children:J(E.totals.cost)})]})]}),D&&d(`div`,{class:`card`,children:[d(`h2`,{children:`Per meter woven`}),d(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The month's money ÷ `,D.meters,` m woven.`]}),d(`div`,{class:`pl`,children:[d(`span`,{children:`Earning a meter`}),d(`b`,{children:u(D.earning)})]}),D.headings.map(e=>d(`div`,{class:`pl small`,children:[d(`span`,{class:`muted`,children:[`· `,e.label]}),d(`span`,{children:u(e.amount)})]},e.label)),d(`div`,{class:`pl`,children:[d(`span`,{children:`Cost a meter`}),d(`b`,{children:u(D.cost)})]}),d(`div`,{class:`pl ptotal`,children:[d(`span`,{children:D.result<0?`Loss a meter`:`Profit a meter`}),d(`b`,{class:D.result<0?`out`:`in`,children:u(Math.abs(D.result))})]})]}),d(`div`,{class:`card ledger-card`,children:[d(`table`,{class:`ptable`,children:[d(`thead`,{children:d(`tr`,{children:[d(`th`,{children:`Date`}),d(`th`,{children:`Earning`}),d(`th`,{children:`Costs`}),d(`th`,{children:`P&L`}),d(`th`,{children:`So far`})]})}),d(`tbody`,{children:E.days.slice().reverse().map(e=>d(`tr`,{class:e.date===n?`today`:``,onClick:()=>a(e.date),children:[d(`td`,{children:Number(e.date.slice(8))}),d(`td`,{children:J(e.earning)}),d(`td`,{children:J(e.cost)}),d(`td`,{class:e.result<0?`out`:`in`,children:J(e.result)}),d(`td`,{class:e.running<0?`out`:`in`,children:J(e.running)})]},e.date))})]}),d(`p`,{class:`small muted`,style:`margin:8px 4px 0`,children:`Newest first. Tap a day to see its details.`})]})]})]})}var dt=[`emi`,`card`,`cc`,`gold`,`hand`],Z=e=>Number(String(e??``).replace(/,/g,``).trim()),ft=e=>e===`month`?`% a month`:`% a year`,pt=(e,t)=>{let n=t&&t.rateNow;if(e.type===`card`){let t=n||{rate:Number(e.rate)||0,unit:e.rateUnit},r=V(e);return t.rate+ft(t.unit)+` + `+r+`% GST = `+pe(t.rate,t.unit,r)+`% a year`}return e.type===`emi`&&n?n.rate+`% a year`:Number(e.rate)?e.rateUnit===`month`?`₹`+e.rate+` per ₹100 a month`:e.rate+`% a year`:e.type===`hand`?`No interest`:``},mt={"Gold loan due":`due`,"Gold loan overdue":`overdue`},ht=e=>e.kind===`emi`||e.kind===`cc`?e.balance:e.toClear;function gt({ctx:e}){let{pd:t,today:n}=e,[r,i]=l(null),a=t.loans,o=a.map(e=>me(e,n)),s=[],c=[];a.forEach((e,t)=>(ne(e,o[t])?c:s).push(t));let u=s.reduce((e,t)=>e+ht(o[t]),0),p=ie(s.map(e=>a[e]),s.map(e=>o[e]),n,30),m=p.reduce((e,t)=>e+t.amount,0),h=t.expenses.some(e=>e.heading===`EMI`&&U(e.history,n)),g=s.filter(e=>o[e].tooSmall).map(e=>a[e].name),_=r&&r.type===`loan`?a.find(e=>e.id===r.id):null;return d(`div`,{class:`page`,children:[d(`div`,{class:`menubar`,children:[d(`span`,{class:`menu-title`,children:`🏦 Loans`}),d(`span`,{class:`grow`}),e.can(`pnl`,`add`)&&d(`button`,{class:`menu-btn add`,"aria-label":`Add a loan`,onClick:()=>i({type:`add`}),children:`＋`})]}),!a.length&&d(`div`,{class:`card`,children:[d(`h2`,{children:`No loans yet`}),d(`p`,{class:`small muted`,style:`margin-top:-4px`,children:`Add each loan of the jacquard unit once: EMI loans, CC or OD, gold loans and hand loans. The P&L then shows the month without loans, with their interest, or with interest and principal.`}),e.can(`pnl`,`add`)&&d(`button`,{class:`btn`,onClick:()=>i({type:`add`}),children:`＋ Add a loan`})]}),a.length>0&&d(`div`,{class:`card owecard`,children:[d(`div`,{class:`plk`,children:`You owe`}),d(`div`,{class:`plbig`,children:J(u)}),d(`div`,{class:`plsub`,children:[`Keep aside for the next 30 days: `,d(`b`,{children:J(m)})]}),p.slice(0,6).map((e,t)=>d(`div`,{class:`pl`,children:[d(`span`,{children:[f(e.date),` · `,e.loan.name,d(`small`,{class:e.what===`EMI`?`muted`:`out`,children:[` `,e.gst?`EMI + GST`:mt[e.what]||e.what]})]}),d(`b`,{children:J(e.amount)})]},t)),p.length>6&&d(`div`,{class:`small muted`,children:[`and `,p.length-6,` more`]})]}),(h||g.length>0)&&d(`div`,{class:`card warns`,children:[h&&d(`div`,{class:`wline warn`,children:[d(`span`,{children:`⚠️`}),d(`span`,{children:`The expense list still has EMIs. Delete them in Setup › Expense list, or they count twice.`})]}),g.map(e=>d(`div`,{class:`wline warn`,children:[d(`span`,{children:`⚠️`}),d(`span`,{children:[`The EMI of `,e,` is less than its monthly interest, so it never repays. Check the EMI and the rate.`]})]},e))]}),dt.map(e=>{let t=s.filter(t=>a[t].type===e);return t.length?d(`div`,{children:[d(`h3`,{class:`h3 lh`,children:Se[e]}),t.map(e=>d(_t,{loan:a[e],f:o[e],onOpen:()=>i({type:`loan`,id:a[e].id})},a[e].id))]},e):null}),c.length>0&&d(`details`,{class:`closedlist`,children:[d(`summary`,{children:[`Closed loans (`,c.length,`)`]}),c.map(e=>d(_t,{loan:a[e],f:o[e],onOpen:()=>i({type:`loan`,id:a[e].id})},a[e].id))]}),a.length>0&&d(`p`,{class:`small muted hint`,children:`Tap a loan for every EMI or entry, and to add a payment, the bank's outstanding or a change.`}),r&&r.type===`add`&&d(bt,{ctx:e,onClose:()=>i(null)}),_&&d(St,{ctx:e,loan:_,onClose:()=>i(null)},_.id)]})}function _t({loan:e,f:t,onOpen:n}){let r=J(ht(t)),i=``;return t.kind===`emi`?i=t.next?`Next EMI `+J(t.next.amount)+(t.next.gst?` + GST `+J(t.next.gst):``)+` on `+f(t.next.date)+` · `+t.emisLeft+` left`:`No EMIs left`:t.kind===`cc`?(r=J(t.balance)+` used`,i=(t.limit?`of `+J(t.limit)+` limit · `:``)+(t.usedOn?`as of `+f(t.usedOn):`amount used not typed yet`)):i=t.kind===`gold`?`to release`+(e.due?` · due `+f(e.due):``)+(e.grams?` · `+e.grams+` g`:``):(t.interestDue?`with `+J(t.interestDue)+` interest · `:``)+`since `+f(e.date),d(`button`,{class:`loancard`,onClick:n,children:[d(`div`,{class:`lc-top`,children:[d(`b`,{class:`grow`,children:e.name}),d(`span`,{class:`small muted`,children:e.lender})]}),d(`div`,{class:`lc-main`,children:r}),d(`div`,{class:`small muted`,children:i}),d(`div`,{class:`lc-foot small`,children:[d(`span`,{class:`muted`,children:pt(e,t)}),t.kind===`emi`&&t.overdue.length>0&&d(`span`,{class:`chip bad`,children:`EMI not paid`}),e.closed&&d(`span`,{class:`chip`,children:[`Closed `,f(e.closed)]})]})]})}var vt={emi:[`name`,`lender`,`balance`,`asOf`,`rate`,`emi`,`next`,`left`],card:[`name`,`lender`,`balance`,`asOf`,`rate`,`rateUnit`,`emi`,`next`,`left`,`gst`],cc:[`name`,`lender`,`limit`,`rate`],gold:[`name`,`lender`,`amount`,`rate`,`date`,`due`,`grams`],hand:[`name`,`lender`,`amount`,`rate`,`rateUnit`,`date`]},yt=new Set([`balance`,`rate`,`emi`,`left`,`limit`,`amount`,`grams`,`gst`]);function bt({ctx:e,loan:t,onClose:n,onBack:r}){let{today:a,toast:o,name:s}=e,c=!t,[u,f]=l(t?t.type:`emi`),[p,m]=l(()=>{let e={name:``,lender:``,balance:``,asOf:a,rate:``,emi:``,next:``,left:``,limit:``,amount:``,date:a,due:``,grams:``,rateUnit:`month`,gst:`18`};if(t)for(let n of Object.keys(e))t[n]!=null&&(e[n]=String(t[n]));return e}),[h,g]=l(!1),_=e=>t=>m(n=>({...n,[e]:t.target.value})),v=(e,t,n={})=>d(`label`,{class:`f`,children:[t,d(`input`,{value:p[e],onInput:_(e),...n})]}),y={type:`number`,inputMode:`decimal`};function b(){if(!p.name.trim())return`Enter a name for the loan.`;if(u===`emi`||u===`card`){if(!(Z(p.balance)>0))return`Enter the balance now (for a new loan, the loan amount).`;if(!C(p.asOf))return`Choose the date of that balance.`;if(!(Z(p.rate)>=0)||p.rate===``)return`Enter the interest rate.`;if(!(Z(p.emi)>0))return`Enter the EMI.`;if(!C(p.next)||p.next<p.asOf)return`Choose the next EMI date (after the balance date).`;if(p.left!==``&&!(Z(p.left)>0))return`EMIs left must be a number, or leave it empty.`;if(u===`card`&&(p.gst===``||!(Z(p.gst)>=0)||Z(p.gst)>50))return`Check the GST % (18 on card loans).`}else if(u===`cc`){if(p.limit!==``&&!(Z(p.limit)>=0))return`Check the limit.`}else{if(!(Z(p.amount)>0))return`Enter the amount taken.`;if(p.rate!==``&&!(Z(p.rate)>=0))return`Check the interest.`;if(!C(p.date))return`Choose the date taken.`;if(u===`gold`&&p.due&&!C(p.due))return`Check the due date.`}return``}async function x(){let e=b();if(e)return o(e);let i={type:u};for(let e of vt[u])e===`rateUnit`?i.rateUnit=p.rateUnit:yt.has(e)?p[e]!==``&&(i[e]=Z(p[e])):p[e]&&(i[e]=String(p[e]).trim());(u===`gold`||u===`hand`)&&i.rate===void 0&&(i.rate=0),g(!0);try{c?await K.addLoan(i,s):await K.editLoan(t,i,s),o(c?`Loan added.`:`Saved.`),(r||n)()}catch(e){o(M(e)),g(!1)}}let w={emi:`HDFC loom loan`,card:`HDFC card loan`,cc:`TMB OD`,gold:`Gold loan`,hand:`Uncle`}[u],T=Z(p.rate)*(u===`card`&&p.rateUnit===`month`?12:1),E=u!==`card`||!(Z(p.rate)>0)?``:p.rateUnit===`year`&&Z(p.rate)<4?`That looks like a rate a month. If the statement says a month, tap % a month.`:p.rateUnit===`month`&&Z(p.rate)>4?`That looks like a rate a year. If the statement says a year, tap % a year.`:``;return d(S,{title:c?`Add a loan`:`Opening details · `+t.name,onClose:n,children:[c&&d(`div`,{class:`seg segwrap`,children:dt.map(e=>d(`button`,{class:u===e?`on md`:``,onClick:()=>f(e),children:Se[e]},e))}),v(`name`,`Name`,{placeholder:w,maxLength:40}),v(`lender`,u===`hand`?`From whom`:u===`card`?`Card (bank)`:`Bank or company`,{maxLength:40}),(u===`emi`||u===`card`)&&d(i,{children:[d(`p`,{class:`small muted`,style:`margin:-4px 0 10px`,children:u===`card`?`From the card statement or the bank app: the loan's balance (without GST) and its date. For a new loan, the balance is the loan amount and its date the day you got it.`:`From the bank app or the loan statement. For a new loan, the balance is the loan amount and its date the day you got it.`}),v(`balance`,`Balance now ₹`,y),v(`asOf`,`Balance as of`,{type:`date`,max:a}),u===`card`&&d(`div`,{class:`seg`,children:[d(`button`,{class:p.rateUnit===`month`?`on md`:``,onClick:()=>m(e=>({...e,rateUnit:`month`})),children:`% a month`}),d(`button`,{class:p.rateUnit===`year`?`on md`:``,onClick:()=>m(e=>({...e,rateUnit:`year`})),children:`% a year`})]}),v(`rate`,u===`card`?`Interest `+ft(p.rateUnit):`Interest % a year`,y),E&&d(`p`,{class:`small out`,style:`margin:-6px 0 10px`,children:E}),v(`emi`,u===`card`?`EMI ₹ (without GST)`:`EMI ₹`,y),v(`next`,u===`card`?`Next EMI due date (on the card bill)`:`Next EMI date`,{type:`date`}),v(`left`,`EMIs left (optional)`,{type:`number`,inputMode:`numeric`}),!p.emi&&Z(p.balance)>0&&Z(p.left)>0&&p.rate!==``&&d(`button`,{class:`linkbtn`,onClick:()=>m(e=>({...e,emi:String(te(Z(p.balance),T,Z(p.left)))})),children:`Work out the EMI from the balance, rate and EMIs left`}),u===`card`&&v(`gst`,`GST on the interest %`,y),d(`p`,{class:`small muted`,children:u===`card`?`The card bill adds this GST to each EMI’s interest. The app adds it too, keeps it aside with the EMI and counts it with the interest. Pay the full card bill each month: a part payment brings card interest the app doesn’t count.`:`The bank takes each EMI on its date, so the app counts it as paid by itself. If one bounces, mark it not paid.`})]}),u===`cc`&&d(i,{children:[v(`limit`,`Limit ₹`,y),v(`rate`,`Interest % a year (for reference)`,y),d(`p`,{class:`small muted`,children:`You type the amount used and each month's interest from the bank statement, in the loan's page.`})]}),(u===`gold`||u===`hand`)&&d(i,{children:[v(`amount`,`Amount taken ₹`,y),v(`date`,`Date taken`,{type:`date`,max:a}),u===`hand`&&d(`div`,{class:`seg`,children:[d(`button`,{class:p.rateUnit===`month`?`on md`:``,onClick:()=>m(e=>({...e,rateUnit:`month`})),children:`₹ per ₹100 a month`}),d(`button`,{class:p.rateUnit===`year`?`on md`:``,onClick:()=>m(e=>({...e,rateUnit:`year`})),children:`% a year`})]}),v(`rate`,u===`hand`?p.rateUnit===`month`?`Interest ₹ per ₹100 a month (0 if none)`:`Interest % a year (0 if none)`:`Interest % a year`,y),u===`gold`&&v(`due`,`Due date`,{type:`date`}),u===`gold`&&v(`grams`,`Gold (grams)`,y)]}),d(`button`,{class:`btn`,disabled:h,onClick:x,children:h?`Saving…`:c?`Add the loan`:`Save`}),r&&d(`button`,{class:`linkbtn`,style:`display:block`,onClick:r,children:`‹ Back`})]})}var xt={outstanding:`Bank outstanding`,part:`Part payment`,rate:`Rate change`,bounce:`EMI not paid`,late:`Paid late`,used:`Amount used`,interest:`Month's interest`,pay:`Payment`,more:`Took more`};function St({ctx:e,loan:t,onClose:n}){let{today:r,toast:a,name:o}=e,s=e.can(`pnl`,`add`),c=e.can(`pnl`,`edit`),u=e.can(`pnl`,`delete`),p=me(t,r),[m,h]=l(null),[g,_]=l(``),[v,y]=l(!1);if(m===`edit`)return d(bt,{ctx:e,loan:t,onClose:n,onBack:()=>h(null)});if(m)return d(wt,{ctx:e,loan:t,f:p,kind:m,onClose:n,onBack:()=>h(null)});let b=Object.entries(t.events||{}).map(([e,t])=>({id:e,...t})),x=e.pd.loanLinked&&e.pd.loanLinked.has(t.id),C=n=>!x||n.kind!==`emi`||n.future||!e.pd.bankUpTo||n.date>e.pd.bankUpTo?null:oe((e.pd.loanPaid||{})[t.id],n.date,n.amount+(n.gst||0))?d(`small`,{class:`in`,children:`✓ seen in the bank`}):d(`small`,{class:`out`,children:`⚠️ not seen in the bank`}),w=(e,t)=>b.find(n=>n.type===e&&n.date===t),T=e=>{if(g!==e)return _(e);_(``),K.removeLoanEvent(t,e,o).then(()=>a(`Removed.`)).catch(e=>a(M(e)))},E=e=>e&&u?d(`button`,{class:`x mini`+(g===e?` sure`:``),"aria-label":`Remove this entry`,onClick:()=>T(e),children:g===e?`Remove?`:`×`}):null,D,k,A;if(p.kind===`emi`){let e=p.rows.filter(e=>e.kind===`rate`&&e.date<=r).slice(-1)[0];D=d(`div`,{class:`grid2 lnums`,children:[d(`div`,{children:[d(`div`,{class:`k`,children:`Balance today`}),d(`div`,{class:`v`,children:J(p.balance)})]}),d(`div`,{children:[d(`div`,{class:`k`,children:`Next EMI`}),d(`div`,{class:`v`,children:p.next?J(p.next.amount):`—`}),d(`div`,{class:`small muted`,children:p.next?(p.next.gst?`+ GST `+J(p.next.gst)+` · `:``)+f(p.next.date):``})]}),d(`div`,{children:[d(`div`,{class:`k`,children:`EMIs left`}),d(`div`,{class:`v`,children:p.emisLeft}),d(`div`,{class:`small muted`,children:p.end?`last `+f(p.end)+` `+p.end.slice(0,4):``})]}),d(`div`,{children:[d(`div`,{class:`k`,children:`Rate · EMI`}),d(`div`,{class:`v small2`,children:p.rateNow.rate+(p.rateNow.unit===`month`?`% a month`:`%`)+` · `+J(e?e.emi:Math.round(Z(t.emi)*100))})]})]}),k=s&&d(`div`,{class:`actgrid`,children:[d(`button`,{class:`btn small`,onClick:()=>h(`outstanding`),children:`Update outstanding`}),d(`button`,{class:`btn small alt`,onClick:()=>h(`part`),children:`Part payment`}),d(`button`,{class:`btn small alt`,onClick:()=>h(`rate`),children:`Rate change`}),d(`button`,{class:`btn small alt`,onClick:()=>h(`bounce`),children:`An EMI not paid`})]});let n=p.rows.filter(e=>!e.future).reverse(),a=p.rows.filter(e=>e.future),o=(e,t)=>{let n,r=null,i=null,a=null;if(e.kind===`emi`)n=(e.future?`EMI`:`EMI ✓`)+` · interest `+J(e.interest)+(e.gst?` + GST `+J(e.gst):``)+` · principal `+J(e.principal);else if(e.kind===`bounce`){n=`EMI not paid`;let t=w(`bounce`,e.date);i=t&&t.id,!e.paid&&s?a=d(`button`,{class:`linkbtn`,onClick:()=>h(`late:`+e.date),children:`Mark paid`}):n+=` · paid later`}else if(e.kind===`late`){n=`Paid late (EMI of `+f(e.for)+`) · interest `+J(e.interest)+(e.gst?` + GST `+J(e.gst):``);let t=b.find(t=>t.type===`late`&&t.date===e.date&&t.emi===e.for);i=t&&t.id}else if(e.kind===`part`)n=`Part payment`,i=e.id;else if(e.kind===`adjust`)n=`Bank outstanding`,r=(e.interest>=0?`+`:``)+J(e.interest)+` into `+O(e.month)+` interest`,i=e.id;else if(e.kind===`rate`){n=`Rate `+e.rate+(e.unit===`month`?`% a month`:`%`)+` · EMI `+J(e.emi);let t=w(`rate`,e.date);i=t&&t.id}let o=e.kind===`adjust`?J(e.balance):e.kind===`rate`?``:J(e.amount+(e.gst||0));return d(`div`,{class:`evrow`+(e.future?` fut`:``)+(e.kind===`bounce`&&!e.paid?` bad`:``),children:[d(`span`,{class:`evd`,children:f(e.date)}),d(`span`,{class:`grow`,children:[n,r?d(`small`,{children:r}):e.kind!==`rate`&&d(`small`,{children:[`left `,J(e.balance)]}),a,C(e)]}),d(`b`,{children:o}),E(i)]},t)};A=d(i,{children:[d(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Coming`}),d(`div`,{class:`card evcard`,children:[!a.length&&d(`div`,{class:`empty`,children:`No EMIs left.`}),(v?a:a.slice(0,6)).map(o),!v&&a.length>6&&d(`button`,{class:`linkbtn`,onClick:()=>y(!0),children:[`Show all `,a.length]})]}),d(`h3`,{class:`h3`,children:`Done`}),d(`div`,{class:`card evcard`,children:[!n.length&&d(`div`,{class:`empty`,children:[`Nothing yet. The first EMI is on `,f(t.next),`.`]}),n.map(o)]})]})}else if(p.kind===`cc`){let e=Object.keys(p.interest).sort().reverse().slice(0,3);D=d(`div`,{class:`grid2 lnums`,children:[d(`div`,{children:[d(`div`,{class:`k`,children:`Used`}),d(`div`,{class:`v`,children:J(p.balance)}),d(`div`,{class:`small muted`,children:p.usedOn?`as of `+f(p.usedOn):`not typed yet`})]}),d(`div`,{children:[d(`div`,{class:`k`,children:`Limit · free`}),d(`div`,{class:`v small2`,children:p.limit?J(p.limit)+` · `+J(Math.max(0,p.limit-p.balance)):`—`})]}),e.map(e=>d(`div`,{children:[d(`div`,{class:`k`,children:[`Interest `,O(e)]}),d(`div`,{class:`v small2`,children:J(p.interest[e])})]},e))]}),k=s&&d(`div`,{class:`actgrid`,children:[d(`button`,{class:`btn small`,onClick:()=>h(`used`),children:`Amount used`}),d(`button`,{class:`btn small alt`,onClick:()=>h(`interest`),children:`Month's interest`})]}),A=d(Ct,{events:b.filter(e=>e.type===`used`||e.type===`interest`),x:E})}else D=d(`div`,{class:`grid2 lnums`,children:[d(`div`,{children:[d(`div`,{class:`k`,children:`Still owed`}),d(`div`,{class:`v`,children:J(p.balance)})]}),d(`div`,{children:[d(`div`,{class:`k`,children:t.type===`gold`?`To release`:`To clear`}),d(`div`,{class:`v`,children:J(p.toClear)}),d(`div`,{class:`small muted`,children:t.type===`gold`&&t.due?`due `+f(t.due):``})]}),d(`div`,{children:[d(`div`,{class:`k`,children:`Interest so far`}),d(`div`,{class:`v small2`,children:J(p.accrued)}),d(`div`,{class:`small muted`,children:[`paid `,J(p.paidInterest)]})]}),d(`div`,{children:[d(`div`,{class:`k`,children:`Interest due`}),d(`div`,{class:`v small2`,children:J(p.interestDue)}),d(`div`,{class:`small muted`,children:pt(t)})]})]}),k=s&&d(`div`,{class:`actgrid`,children:[d(`button`,{class:`btn small`,onClick:()=>h(`pay`),children:`Payment`}),d(`button`,{class:`btn small alt`,onClick:()=>h(`more`),children:`Took more`})]}),A=d(Ct,{events:b.filter(e=>e.type===`pay`||e.type===`more`),x:E});return d(S,{title:t.name,onClose:n,children:[d(`p`,{class:`small muted`,style:`margin-top:-6px`,children:[Se[t.type],t.lender?` · `+t.lender:``,pt(t,p)?` · `+pt(t,p):``]}),c&&d(`button`,{class:`btn small alt editdetails`,onClick:()=>h(`edit`),children:`✏️ Edit opening details`}),D,k,A,c&&d(`div`,{class:`actgrid`,style:`margin-top:12px`,children:t.closed?d(`button`,{class:`btn small alt`,onClick:()=>K.reopenLoan(t,o).then(()=>a(`Open again.`)).catch(e=>a(M(e))),children:`Open again`}):d(`button`,{class:`btn small alt`,onClick:()=>h(`close`),children:`Close the loan`})}),u?g===`loan`?d(`div`,{class:`checkcard`,style:`margin-top:10px`,children:[d(`p`,{style:`margin-top:0`,children:[`This takes `,t.name,` off the Loans tab and out of the P&L, also for past days. To end it from a date instead, use Close the loan.`]}),d(`button`,{class:`btn danger`,onClick:()=>{K.removeLoan(t,o).then(()=>a(`Removed.`)).catch(e=>a(M(e))),n()},children:[`Remove `,t.name]})]}):d(`button`,{class:`linkbtn out`,onClick:()=>_(`loan`),children:`Remove this loan`}):null]})}function Ct({events:e,x:t}){let n=e.slice().sort((e,t)=>(e.date||e.month)<(t.date||t.month)?1:-1);return d(i,{children:[d(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Entries`}),d(`div`,{class:`card evcard`,children:[!n.length&&d(`div`,{class:`empty`,children:`Nothing typed yet.`}),n.map(e=>d(`div`,{class:`evrow`,children:[d(`span`,{class:`evd`,children:e.month?O(e.month).slice(0,3):f(e.date)}),d(`span`,{class:`grow`,children:[xt[e.type],e.auto&&d(`small`,{children:`from the passbook (Cashbook › Bank)`}),e.type===`pay`&&d(`small`,{children:[`principal ₹`,Number(e.principal||0).toLocaleString(`en-IN`),` · interest ₹`,Number(e.interest||0).toLocaleString(`en-IN`)]})]}),d(`b`,{children:[`₹`,Number(e.type===`pay`?(Number(e.principal)||0)+(Number(e.interest)||0):e.amount).toLocaleString(`en-IN`,{maximumFractionDigits:2})]}),!e.auto&&t(e.id)]},e.id))]})]})}function wt({ctx:e,loan:t,f:n,kind:r,onClose:a,onBack:o}){let{today:s,toast:c,name:u}=e,p=r.startsWith(`late:`)?r.slice(5):null,m=p?`late`:r,h=n.rows?n.rows.filter(e=>e.kind===`emi`&&!e.future).slice(-6).reverse():[],_=v(g(s),-1),[y,b]=l({amount:``,date:s,into:`this`,rate:``,emi:``,principal:``,interest:``,month:_,which:h[0]?h[0].date:``}),[x,w]=l(!1),T=e=>t=>b(n=>({...n,[e]:t.target.value})),E={type:`number`,inputMode:`decimal`},D=(e,t,n={})=>d(`label`,{class:`f`,children:[t,d(`input`,{value:y[e],onInput:T(e),...n})]}),k=null;if(m===`outstanding`&&C(y.date)){let e=Math.round(Z(t.balance)*100);for(let t of n.rows)t.date<=y.date&&(e=t.balance);let r=Math.round(Z(y.amount)*100)-e,i=y.into===`last`?v(g(y.date),-1):g(y.date);k=y.amount===``?d(`p`,{class:`small muted`,children:[`The app has `,J(e),` on that date.`]}):d(`div`,{class:`tip`,children:d(`span`,{children:[`The app has `,J(e),` on that date. Difference `,r>=0?`+`:``,J(r),` goes into `,O(i),` interest.`,r<0?` If you made a part payment, add it as a part payment instead.`:``]})})}function A(){let e=y.date;if(m!==`interest`&&m!==`bounce`&&(!C(e)||e>s))return`Choose a date up to today.`;switch(m){case`outstanding`:return Z(y.amount)>=0&&y.amount!==``?{type:`outstanding`,date:e,amount:Z(y.amount),into:y.into}:`Enter the outstanding from the bank.`;case`part`:return Z(y.amount)>0?{type:`part`,date:e,amount:Z(y.amount)}:`Enter the amount paid.`;case`rate`:return!(Z(y.rate)>=0)||y.rate===``?`Enter the new rate.`:{type:`rate`,date:e,rate:Z(y.rate),...t.type===`card`&&t.rateUnit===`month`?{unit:`month`}:{},...y.emi===``?{}:{emi:Z(y.emi)}};case`bounce`:return y.which?{type:`bounce`,date:y.which}:`Choose the EMI.`;case`late`:return{type:`late`,date:e,emi:p};case`used`:return Z(y.amount)>=0&&y.amount!==``?{type:`used`,date:e,amount:Z(y.amount)}:`Enter the amount used.`;case`interest`:return Z(y.amount)>=0&&y.amount!==``?{type:`interest`,month:y.month,amount:Z(y.amount)}:`Enter the month's interest.`;case`pay`:return Z(y.principal||0)+Z(y.interest||0)>0?{type:`pay`,date:e,principal:Z(y.principal||0),interest:Z(y.interest||0)}:`Enter the principal or the interest paid.`;case`more`:return Z(y.amount)>0?{type:`more`,date:e,amount:Z(y.amount)}:`Enter the amount.`;default:return`Unknown entry.`}}async function j(){if(m===`close`){if(!C(y.date))return c(`Choose the date.`);w(!0);try{await K.closeLoan(t,y.date,u),c(`Closed.`),a()}catch(e){c(M(e)),w(!1)}return}let e=A();if(typeof e==`string`)return c(e);w(!0);try{await K.addLoanEvent(t,e,u),c(`Saved.`),o()}catch(e){c(M(e)),w(!1)}}let N=[];for(let e=0;e<12;e++)N.push(v(g(s),-e));let P=m===`close`?`Close `+t.name:(xt[m]||``)+` · `+t.name;return d(S,{title:P,onClose:a,children:[m===`outstanding`&&d(i,{children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`The balance on the bank's statement or app. The app carries on from it.`}),D(`amount`,`Outstanding from the bank ₹`,E),D(`date`,`As of`,{type:`date`,max:s}),d(`div`,{class:`small muted`,style:`margin-bottom:4px`,children:`The difference goes into`}),d(`div`,{class:`seg`,children:[d(`button`,{class:y.into===`this`?`on md`:``,onClick:()=>b(e=>({...e,into:`this`})),children:`This month's interest`}),d(`button`,{class:y.into===`last`?`on md`:``,onClick:()=>b(e=>({...e,into:`last`})),children:`Last month's interest`})]}),k]}),m===`part`&&d(i,{children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`Money paid on top of the EMIs. It cuts the balance; the EMIs stay the same and end sooner.`}),D(`amount`,`Amount ₹`,E),D(`date`,`Paid on`,{type:`date`,max:s})]}),m===`rate`&&d(i,{children:[D(`rate`,`New interest `+(t.type===`card`&&t.rateUnit===`month`?`% a month`:`% a year`),E),D(`date`,`From`,{type:`date`}),D(`emi`,`New EMI ₹ (leave empty if it stays the same)`,E)]}),m===`bounce`&&d(i,{children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`An EMI the bank couldn't take. It stays due until you mark it paid.`}),d(`label`,{class:`f`,children:[`Which EMI`,d(`select`,{value:y.which,onChange:T(`which`),children:h.map(e=>d(`option`,{value:e.date,children:[f(e.date),` · `,J(e.amount)]},e.date))})]}),!h.length&&d(`p`,{class:`small muted`,children:`No EMI has been due yet.`})]}),m===`late`&&d(i,{children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The EMI of `,f(p),`, paid later.`]}),D(`date`,`Paid on`,{type:`date`,max:s})]}),m===`used`&&d(i,{children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`The amount used from the bank statement or app.`}),D(`amount`,`Amount used ₹`,E),D(`date`,`As of`,{type:`date`,max:s})]}),m===`interest`&&d(i,{children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`The interest the bank charged for a month, from the statement.`}),d(`label`,{class:`f`,children:[`Month`,d(`select`,{value:y.month,onChange:T(`month`),children:N.map(e=>d(`option`,{value:e,children:O(e)},e))})]}),D(`amount`,`Interest ₹`,E)]}),m===`pay`&&d(i,{children:[D(`principal`,`Principal repaid ₹`,E),D(`interest`,`Interest paid ₹`,E),D(`date`,`Paid on`,{type:`date`,max:s})]}),m===`more`&&d(i,{children:[D(`amount`,`More taken ₹`,E),D(`date`,`On`,{type:`date`,max:s})]}),m===`close`&&d(i,{children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`A closed loan moves to Closed loans and stops counting in the P&L after this date.`}),D(`date`,`Closed on`,{type:`date`,max:s})]}),d(`button`,{class:`btn`,disabled:x,onClick:j,children:x?`Saving…`:`Save`}),d(`button`,{class:`linkbtn`,style:`display:block`,onClick:o,children:[`‹ Back to `,t.name]})]})}var Tt=[{icon:`✅`,name:`Build list`,url:`https://claude.ai/code/artifact/d2dddabd-38a0-42be-b511-d42fd9752e23`,note:`What we built, and what is still to build.`},{icon:`⚠️`,name:`Precaution list`,url:`https://claude.ai/code/artifact/fb71d71e-af2a-42c1-a267-f98b1e7e41cb`,note:`Risks to keep in mind, and ideas not built.`}],Et={icon:`🔥`,name:`Firebase`,url:`https://console.firebase.google.com/project/cashbook-8ca4d/firestore`,note:`The database behind the apps (project cashbook-8ca4d). The safety rules are under Rules.`};function Dt({l:e,toast:t,onRemove:n}){let[r,i]=l(!1);async function a(){try{navigator.share?await navigator.share({title:e.name,url:e.url}):o()}catch{}}function o(){Promise.resolve().then(()=>navigator.clipboard.writeText(e.url)).then(()=>t(`Link copied.`)).catch(()=>t(`Could not copy. Hold the address to copy it.`))}return d(`div`,{class:`linkcard`,children:[d(`div`,{class:`lk-top`,children:[d(`span`,{class:`lk-ic`,"aria-hidden":`true`,children:e.icon||`🔗`}),d(`div`,{class:`grow`,children:[d(`b`,{children:e.name}),e.note&&d(`div`,{class:`small muted`,children:e.note})]})]}),d(`div`,{class:`lk-url`,children:e.url}),d(`div`,{class:`lk-btns`,children:[d(`a`,{class:`btn small`,href:e.url,target:`_blank`,rel:`noopener`,children:`Open`}),e.share&&d(`button`,{class:`btn small alt`,onClick:a,children:`Share`}),d(`button`,{class:`btn small alt`,onClick:o,children:`Copy`}),n&&d(`button`,{class:`btn small `+(r?`danger`:`alt`),onClick:()=>r?n():i(!0),children:r?`Remove?`:`Remove`})]})]})}function Ot({ctx:e}){let{pd:t,toast:n,name:r}=e,[i,a]=l(!1),o=location.origin+`/cashbook/`,s=[{icon:`🖥️`,name:`Tashi Creation · Web`,url:o+`desk/`,note:`Everything in one place on a computer or big screen: Home, reports with Print and Excel, and every app.`,share:!0},{icon:`📒`,name:`Tashi Creation · Cashbook`,url:o,note:`Daily cash of both units. You and Dad.`},{icon:`💰`,name:`Salary`,url:o+`salary/`,note:`Sheet, Meter, Pay and Upad. Owner login.`},{icon:`🧵`,name:`Production`,url:o+`production/`,note:`The supervisor's app: meters, attendance, designs and the meter reading. Nothing about money.`,share:!0},{icon:`🪪`,name:`Job card`,url:o+`salary/card/`,note:`For the workers: each opens his own card with his PIN.`,share:!0},{icon:`📊`,name:`P&L`,url:o+`pnl/`,note:`This app. Owner login.`}];return d(`div`,{class:`page`,children:[d(`div`,{class:`menubar`,children:[d(`span`,{class:`menu-title`,children:`🔗 Links`}),d(`span`,{class:`grow`}),d(`button`,{class:`menu-btn add`,"aria-label":`Add a link`,onClick:()=>a(!0),children:`＋`})]}),d(`h3`,{class:`h3 lh`,children:`Jacquard apps`}),s.map(e=>d(Dt,{l:e,toast:n},e.name)),d(`h3`,{class:`h3 lh`,children:`Your lists`}),Tt.map(e=>d(Dt,{l:e,toast:n},e.name)),d(`h3`,{class:`h3 lh`,children:`Behind the apps`}),d(Dt,{l:Et,toast:n}),d(`h3`,{class:`h3 lh`,children:`Your own links`}),t.links.map(t=>d(Dt,{l:t,toast:n,onRemove:e.can(`pnl`,`delete`)?()=>K.removeLink(t,r).then(()=>n(`Removed.`)).catch(e=>n(M(e))):null},t.id)),!t.links.length&&d(`p`,{class:`small muted`,style:`margin:0 4px 10px`,children:`Add any other link, like the Zari Watch page on the factory PC.`}),e.can(`pnl`,`add`)&&d(`button`,{class:`btn alt`,onClick:()=>a(!0),children:`＋ Add a link`}),i&&d(kt,{ctx:e,onClose:()=>a(!1)})]})}function kt({ctx:e,onClose:t}){let{toast:n,name:r}=e,[i,a]=l(``),[o,s]=l(``),[c,u]=l(!1);async function f(){if(!i.trim())return n(`Write a name for the link.`);if(!o.trim()||/\s/.test(o.trim()))return n(`Type the address, like 192.168.1.5:8080.`);u(!0);try{await K.addLink({name:i.trim(),url:o.trim()},r),n(`Link added.`),t()}catch(e){n(M(e)),u(!1)}}return d(S,{title:`Add a link`,onClose:t,children:[d(`label`,{class:`f`,children:[`Name`,d(`input`,{value:i,placeholder:`Zari Watch`,maxLength:40,onInput:e=>a(e.target.value)})]}),d(`label`,{class:`f`,children:[`Address`,d(`input`,{value:o,placeholder:`192.168.1.5:8080`,autocapitalize:`off`,autocorrect:`off`,spellcheck:!1,inputMode:`url`,onInput:e=>s(e.target.value)}),d(`small`,{children:`A page on the factory PC opens only on the factory WiFi.`})]}),d(`button`,{class:`btn`,disabled:c,onClick:f,children:c?`Saving…`:`Add`})]})}function At(e){let t=e=>[`access`,String(e).trim().toLowerCase()],n=t=>({path:[`salary`,`jacquard`,`log`,e.newId()],mode:`set`,data:{...t,at:o}}),r=({email:e,name:t,areas:n},r,i={})=>({email:String(e).trim().toLowerCase(),name:String(t||``).trim().slice(0,40),areas:Le(n),by:r,at:o,...i});return{watchOwn:(n,r)=>e.watchDoc(t(n||`-`),r),watchAll:t=>e.watchCol([`access`],t),async addLogin({email:i,password:a,name:o,areas:s},c){let l=String(i).trim().toLowerCase(),u=!1;try{await e.createLogin(l,a)}catch(e){if(!String(e&&e.code||``).includes(`email-already-in-use`))throw e;u=!0}return await e.commit([{path:t(l),mode:`set`,data:r({email:l,name:o,areas:s},c)},n({action:`login-add`,email:l,name:o,by:c})]),{existed:u}},saveLogin({email:i,name:a,areas:o},s){return e.commit([{path:t(i),mode:`set`,data:r({email:i,name:a,areas:o},s)},n({action:`login-rights`,email:String(i).toLowerCase(),name:a,by:s})])},removeLogin({email:i,name:a},o,s){let c=String(i).toLowerCase(),l=[{path:t(c),mode:`set`,data:r({email:c,name:a,areas:{}},s,{removed:!0})}];return(o||[]).includes(c)&&l.push({path:[`salary`,`jacquard`],mode:`merge`,data:{supervisors:o.filter(e=>e!==c)}}),l.push(n({action:`login-remove`,email:c,name:a,by:s})),e.commit(l)},recordLogins(t){let n={};for(let[e,r]of Object.entries(t))r&&(n[e]=String(r).trim().toLowerCase());return e.commit([{path:[`books`,`jacquard`],mode:`merge`,data:{logins:n}}])},async bringIn({shared:i,supervisors:a,have:o},s){let c=new Set((o||[]).map(e=>String(e).toLowerCase())),l=[],u=(e,n,i)=>{let a=String(e||``).trim().toLowerCase();a&&!c.has(a)&&(c.add(a),l.push({path:t(a),mode:`set`,data:r({email:a,name:n,areas:i},s,{from:`before`})}))};u(i,`Shared login`,Ge);for(let e of a||[])u(e,`Supervisor`,Fe);return l.length?(l.push(n({action:`login-bring`,count:l.length,by:s})),await e.commit(l),l.length-1):0}}}var Q=At(P),jt=(e,t)=>String(e.name||e.id).localeCompare(String(t.name||t.id));function Mt({ctx:e,onClose:t}){let{access:a,toast:o,name:s}=e,[c,u]=l({ready:!1,items:[]}),[f,p]=l(null),[m,h]=l(!1),[g,_]=l(``),v=r(``),y=a.logins||{};n(()=>Q.watchAll(u),[]),n(()=>{a.master&&a.email&&a.email!==`trial`&&y.me!==a.email&&Q.recordLogins({me:a.email}).catch(()=>{})},[a.master,a.email,y.me]);let b=[y.shared||``,...a.supervisors||[]].join(`,`);if(n(()=>{a.master&&c.ready&&!c.error&&v.current!==b&&(v.current=b,Q.bringIn({shared:y.shared,supervisors:a.supervisors,have:c.items.map(e=>e.id)},s).then(e=>e&&o(e+(e===1?` login`:` logins`)+` from before came in with what they could do.`)).catch(e=>o(M(e))))},[c.ready,c.error,b]),!a.master)return d(S,{title:`Logins`,onClose:t,children:y.me?d(`div`,{class:`card`,children:[d(`p`,{style:`margin-top:0`,children:[`Logins open only with your own login, the master. This app is signed in as `,d(`b`,{children:a.email||`another login`}),`.`]}),d(`p`,{class:`small muted`,style:`margin-bottom:0`,children:`Tap Sign out at the bottom of Setup, then sign in here with your own email and password.`})]}):d(i,{children:[d(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Logins are managed by the master login: your own. Make it first:`}),d(Ae,{ctx:e})]})});async function x(){let e=g.trim().toLowerCase();if(!Ve(e))return o(`Type the email the shared login uses.`);if(e===a.email)return o(`That is your own login. Type the email Dad’s phone signs in with.`);try{await Q.recordLogins({me:a.email,shared:e}),_(``),o(`Saved.`)}catch(e){o(M(e))}}let C=a.email,w=c.items.filter(e=>e.id!==C),T=w.filter(e=>!e.removed).sort(jt),E=w.filter(e=>e.removed).sort(jt),D=c.ready&&c.error;return d(S,{title:`Logins`,onClose:t,children:[d(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Each login sees and changes only what is ticked for it, in every app. Firebase checks the same ticks, so nothing else is reachable.`}),d(`div`,{class:`card lcard`,children:d(`div`,{class:`lrow`,children:d(`span`,{class:`grow`,children:[d(`b`,{children:`You · master`}),d(`small`,{children:C}),d(`small`,{children:`Everything, the logins, and the personal and trading accounts`})]})})}),!y.shared&&d(`div`,{class:`card`,children:[d(`h2`,{children:`The shared login`}),d(`p`,{class:`small muted`,style:`margin-top:-4px`,children:`Which email does Dad's phone sign in with? It brings that login in here, and goes into the safety rules.`}),d(`div`,{class:`row`,style:`gap:8px`,children:[d(`input`,{class:`grow plain`,type:`email`,autocapitalize:`off`,placeholder:`name@example.com`,value:g,onInput:e=>_(e.target.value)}),d(`button`,{class:`btn small`,onClick:x,children:`Save`})]})]}),D&&d(`div`,{class:`card`,children:[d(`h2`,{children:`One step in Firebase first`}),d(G,{ctx:e,logins:y,why:`Logins need the new safety rules. Paste them once in Firebase, then open this page again: the shared login and the supervisors come in with what they can do today.`})]}),!D&&d(i,{children:[d(`div`,{class:`card lcard`,children:[!c.ready&&d(`div`,{class:`empty`,children:`Loading…`}),c.ready&&!T.length&&d(`div`,{class:`empty`,children:`No other logins yet.`}),T.map(e=>d(`button`,{class:`lrow`,onClick:()=>p(e),children:[d(`span`,{class:`grow`,children:[d(`b`,{children:e.name||e.id}),d(`small`,{children:e.id}),d(`small`,{children:Je(e.areas)})]}),d(`i`,{class:`caret`,children:`›`})]},e.id))]}),d(`button`,{class:`btn`,onClick:()=>p(`new`),children:`＋ New login`}),E.length>0&&d(`details`,{class:`removed`,children:[d(`summary`,{class:`small muted`,children:[`Removed logins (`,E.length,`)`]}),d(`div`,{class:`card lcard`,children:E.map(e=>d(`button`,{class:`lrow`,onClick:()=>p(e),children:[d(`span`,{class:`grow`,children:[d(`b`,{children:e.name||e.id}),d(`small`,{children:[e.id,` · opens nothing`]})]}),d(`i`,{class:`caret`,children:`›`})]},e.id))})]})]}),d(`p`,{class:`small muted`,children:`A login's password can't be changed here. To change it, remove the login and make a new one with another email.`}),d(`button`,{class:`linkbtn`,onClick:()=>h(!m),children:m?`Hide the safety rules`:`Safety rules in Firebase`}),m&&d(G,{ctx:e,logins:y,why:`Paste these again only if a new version of the apps asks for it.`}),f&&d(Nt,{ctx:e,item:f===`new`?null:f,taken:w.map(e=>e.id).concat(C),onClose:()=>p(null)})]})}function Nt({ctx:e,item:t,taken:n,onClose:r}){let{access:a,toast:o,name:s}=e,c=!t,[u,f]=l(t&&t.name||``),[p,m]=l(``),[h,g]=l(``),[_,v]=l(()=>t&&!t.removed?Le(t.areas):{}),[y,b]=l(!1),[x,C]=l(!1);async function w(){let e=u.trim();if(!e)return o(`Give the login a name, like Dad or Supervisor.`);b(!0);try{if(c){let t=p.trim().toLowerCase();if(!Ve(t))throw Object.assign(Error(`Type an email, like name@example.com. It is only the login name.`),{code:`form`});if(n.includes(t))throw Object.assign(Error(`That email already is a login: tap it in the list.`),{code:`form`});if(h.length<6)throw Object.assign(Error(`The password needs at least 6 letters or numbers.`),{code:`form`});let r=await Q.addLogin({email:t,password:h,name:e,areas:_},s);o(r.existed?`This email already had a login: it keeps its own password, with these ticks.`:`Login made.`)}else await Q.saveLogin({email:t.id,name:e,areas:_},s),o(t.removed?`Login back, with these ticks.`:`Saved.`);r()}catch(e){let t=String(e&&e.code||``);o(t===`form`?e.message:t.includes(`weak-password`)?`Choose a longer password.`:t.includes(`invalid-email`)?`That email is not valid.`:M(e)),b(!1)}}async function T(){if(!x)return C(!0);b(!0);try{await Q.removeLogin({email:t.id,name:t.name},a.supervisors,s),o(`Removed: it opens nothing now.`),r()}catch(e){o(M(e)),b(!1)}}let E=c||u.trim()!==(t.name||``)||t.removed||!Ie(_,t.areas);return d(S,{title:c?`New login`:t.name||t.id,onClose:r,children:[d(`label`,{class:`f`,children:[`Name`,d(`input`,{value:u,maxLength:40,placeholder:`Dad, Supervisor, Accountant`,onInput:e=>f(e.target.value)})]}),c?d(i,{children:[d(`label`,{class:`f`,children:[`Email`,d(`input`,{type:`email`,value:p,autocapitalize:`off`,autocomplete:`off`,placeholder:`name@example.com`,onInput:e=>m(e.target.value)}),d(`small`,{children:`Any email works; it is only the login name.`})]}),d(`label`,{class:`f`,children:[`Password`,d(`input`,{type:`text`,value:h,autocomplete:`off`,onInput:e=>g(e.target.value)}),d(`small`,{children:`At least 6 letters or numbers. Write it down for him.`})]})]}):d(`p`,{class:`small muted`,style:`margin-top:-4px`,children:[t.id,t.removed?` · removed: it opens nothing until you save ticks again`:``]}),d(`div`,{class:`small muted`,style:`margin:6px 0 4px`,children:`Start from`}),d(`div`,{class:`chips presets`,children:Pe.map(e=>d(`button`,{class:Ie(_,e.areas)?`on`:``,onClick:()=>v(Le(e.areas)),children:e.name},e.id))}),d(`div`,{class:`rgrid`,"aria-label":`What this login may do`,children:[d(`div`,{class:`rg-row rg-head`,"aria-hidden":`true`,children:[d(`span`,{}),Ue.map(e=>d(`span`,{children:Ke[e]},e))]}),He.map(e=>d(`div`,{class:`rg-row`,children:[d(`span`,{class:`rg-name`,children:[d(`b`,{children:e.name}),d(`small`,{children:e.what})]}),Ue.map(t=>{let n=(_[e.id]||[]).includes(t);return d(`button`,{class:`tick`+(n?` on`:``),"aria-pressed":n,"aria-label":e.name+`: `+Ke[t],onClick:()=>v(We(_,e.id,t)),children:n?`✓`:``},t)})]},e.id))]}),d(`p`,{class:`small muted`,children:`Add, Edit or Delete also tick See. The personal and trading accounts and this Logins page stay yours only.`}),d(`button`,{class:`btn`,disabled:y||!E,onClick:w,children:y?`Saving…`:c?`Make the login`:t.removed?`Give it these ticks`:`Save`}),!c&&!t.removed&&d(`button`,{class:`btn `+(x?`danger`:`alt`),style:`margin-top:8px`,disabled:y,onClick:T,children:x?`Tap again: it will open nothing`:`Remove this login`})]})}var Pt=`// Tashi files: keeps the apps' files (beam card photos, challan photos, bank statements) in this Gmail's Google
// Drive, in a folder called "Tashi files", and sends the Production app's phone notifications. Once a day
// (at the hour the master picks) it checks the day's production and tells the master's phone about
// problems only; on a normal day it sends nothing.
// Paste it from the app (P&L › Setup › Google Drive › Copy script); don't change it by hand.
//
// Every request from the apps carries the person's app login. Before keeping, opening or binning a
// file, the script asks Firebase, with that same login, for the record the file belongs to, so
// Firebase's safety rules decide: a login that may not see the record gets nothing.
//
// For the master login only, it also updates itself and Firebase's safety rules (P&L › Setup). The
// new code and rules come only from the app's own website, never from the phone that asks; the
// rules there carry placeholders, and the two login emails are filled in here.

var PROJECT = '%%PROJECT%%';
var APP = '%%APP%%';
var VERSION = 6;
var ROOT = 'Tashi files';
var MAX_BYTES = 10 * 1024 * 1024;
var BEAM_NAMES = { 1: 'Gada beam', 2: 'Pattern beam' };
// The Google permissions this script has (the same list as appsscript.json). An update that needs
// more can't be done from the app: it is pasted once more by hand, so Google can ask.
var SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/script.external_request',
  'https://www.googleapis.com/auth/firebase.messaging',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/script.projects',
  'https://www.googleapis.com/auth/script.deployments',
  'https://www.googleapis.com/auth/firebase',
  'https://www.googleapis.com/auth/datastore',
  'https://www.googleapis.com/auth/script.scriptapp',
];
var EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(\\.[a-z0-9-]{1,63})*\\.[a-z]{2,24}$/;

// The records a file can belong to.
var PATHS = {
  beam: /^salary\\/jacquard\\/beams\\/[A-Za-z0-9]{8,40}$/,
  challan: /^salary\\/jacquard\\/challans\\/[A-Za-z0-9]{8,40}$/,
  bank: /^bank\\/(jacquard|viscose|personal)\\/uploads\\/[A-Za-z0-9_-]{8,60}$/,
  report: /^salary\\/jacquard\\/beamReports\\/[A-Za-z0-9]{10,40}$/,
};

var ACTIONS = {
  ping: ping,
  put: filePut,
  get: fileGet,
  bin: fileBin,
  register: register,
  unregister: unregister,
  notify: notify,
  cardPhoto: cardPhoto,
  testPush: testPush,
  update: selfUpdate,
  rules: rulesStatus,
  rulesUpdate: rulesUpdate,
  rulesBack: rulesBack,
  alertStatus: alertStatus,
  alertSetup: alertSetup,
  alertTest: alertTest,
};

function doGet() {
  return reply({ ok: true, version: VERSION });
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (x) {
    return reply({ ok: false, error: 'bad-request', version: VERSION });
  }
  var fn = ACTIONS[req.action];
  if (!fn) return reply({ ok: false, error: 'unknown-action', version: VERSION });
  try {
    var out = fn(req) || {};
    out.ok = true;
    out.version = VERSION;
    return reply(out);
  } catch (x) {
    return reply({ ok: false, error: String((x && x.message) || x), version: VERSION });
  }
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---- Firebase, asked with the person's own login ----

function docUrl(path) {
  return 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents/' + path;
}

// The record, or null if there is none. Throws when the login may not see it.
function readDoc(path, token) {
  var opts = { muteHttpExceptions: true };
  if (token) opts.headers = { Authorization: 'Bearer ' + token };
  var r = UrlFetchApp.fetch(docUrl(path), opts);
  var code = r.getResponseCode();
  if (code === 200) return decodeFields(JSON.parse(r.getContentText()).fields || {});
  if (code === 404) return null;
  if (code === 401) throw new Error('login-expired');
  if (code === 403) throw new Error('not-allowed');
  throw new Error('firebase-' + code);
}

function decodeValue(v) {
  if (v == null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('nullValue' in v) return null;
  if ('mapValue' in v) return decodeFields(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decodeValue);
  return null;
}

function decodeFields(f) {
  var o = {};
  for (var k in f) o[k] = decodeValue(f[k]);
  return o;
}

// The email inside the login token. Read only after Firebase has accepted the token.
function tokenEmail(token) {
  var part = String(token || '').split('.')[1] || '';
  while (part.length % 4) part += '=';
  var json = Utilities.newBlob(Utilities.base64DecodeWebSafe(part)).getDataAsString();
  return String(JSON.parse(json).email || '').toLowerCase();
}

function checkPath(kind, path) {
  var re = PATHS[kind];
  if (!re || !re.test(String(path || ''))) throw new Error('bad-path');
}

// A beam keeps its card photo in "photo", a delivery challan its challan photo in "photo", a bank
// upload its statement file in "drive".
function fileRef(doc, kind) {
  return (doc && (kind === 'beam' || kind === 'challan' || kind === 'report' ? doc.photo : doc.drive)) || {};
}

// A beam passed from a worker's Beam passed report keeps the report's photo: the file was made for
// the report, so it is checked against the report (which must still point to that same file).
function photoOwner(doc, kind, path, id, token) {
  var ref = fileRef(doc, kind);
  if (kind !== 'beam' || !ref.report) return path;
  var rp = 'salary/jacquard/beamReports/' + String(ref.report);
  checkPath('report', rp);
  var rep = readDoc(rp, token);
  if (!rep || fileRef(rep, 'report').id !== id) throw new Error('not-found');
  return rp;
}

// ---- Files ----

function ping(req) {
  readDoc('settings/drive', req.token); // any real app login may read it
  return { email: Session.getEffectiveUser().getEmail(), used: DriveApp.getStorageUsed(), limit: DriveApp.getStorageLimit(), canUpdate: true };
}

function filePut(req) {
  checkPath(req.kind, req.path);
  var doc = readDoc(req.path, req.token);
  if (!doc) throw new Error('not-found');
  var ref = fileRef(doc, req.kind);
  // The app first marks the record "sending" with this login; only a login allowed to change the
  // record can do that, so a login that may only see it can't add files.
  if (ref.state !== 'sending' || String(ref.email || '').toLowerCase() !== tokenEmail(req.token)) throw new Error('not-allowed');
  if (!(ref.at > Date.now() - 24 * 3600 * 1000)) throw new Error('too-late');
  var bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length || bytes.length > MAX_BYTES) throw new Error('bad-size');
  var file = folderFor(req.folders).createFile(Utilities.newBlob(bytes, cleanMime(req.mime), cleanName(req.name) || 'file'));
  file.setDescription('tashi:' + req.path);
  return { id: file.getId(), size: bytes.length };
}

function fileGet(req) {
  checkPath(req.kind, req.path);
  // A report can be read by its id without a login, so its photo needs the Beams tick too.
  if (req.kind === 'report') checkBeams(req.token);
  var doc = readDoc(req.path, req.token);
  if (!doc || fileRef(doc, req.kind).id !== req.id) throw new Error('not-found');
  var file = ourFile(req.id, photoOwner(doc, req.kind, req.path, req.id, req.token));
  var blob = file.getBlob();
  return { name: file.getName(), mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// To the bin: only a file whose record is gone, or no longer points to it (a new photo).
function fileBin(req) {
  checkPath(req.kind, req.path);
  var doc = readDoc(req.path, req.token);
  if (doc && fileRef(doc, req.kind).id === req.id) throw new Error('in-use');
  ourFile(req.id, req.path).setTrashed(true);
  return { binned: true };
}

// Only files this script made for that record.
function ourFile(id, path) {
  var file;
  try {
    file = DriveApp.getFileById(String(id));
  } catch (x) {
    throw new Error('not-found');
  }
  if (file.getDescription() !== 'tashi:' + path) throw new Error('not-ours');
  return file;
}

function folderFor(parts) {
  var names = [ROOT].concat((parts || []).map(cleanName).filter(function (n) { return n; })).slice(0, 5);
  var props = PropertiesService.getScriptProperties();
  var key = 'f:' + names.join('/');
  var id = props.getProperty(key);
  if (id) {
    try {
      var f = DriveApp.getFolderById(id);
      if (!f.isTrashed()) return f;
    } catch (x) {
      // gone: made again below
    }
  }
  var folder = DriveApp.getRootFolder();
  for (var i = 0; i < names.length; i++) {
    var it = folder.getFoldersByName(names[i]);
    folder = it.hasNext() ? it.next() : folder.createFolder(names[i]);
  }
  props.setProperty(key, folder.getId());
  return folder;
}

function cleanName(s) {
  return String(s || '').replace(/[\\\\/:*?"<>|#\\u0000-\\u001f]/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, 80);
}

function cleanMime(m) {
  m = String(m || '');
  return /^[a-z]+\\/[a-z0-9.+-]+$/i.test(m) ? m : 'application/octet-stream';
}

// ---- Phone notifications (beam finished) ----

// Only a login that may see the beams (the Beams tick) may get the notifications.
function checkBeams(token) {
  var r = UrlFetchApp.fetch(docUrl('salary/jacquard/beamReports') + '?pageSize=1', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  var code = r.getResponseCode();
  if (code === 401) throw new Error('login-expired');
  if (code !== 200) throw new Error('not-allowed');
}

function hex(bytes) {
  return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function shortHash(s) {
  return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)).slice(0, 32);
}

function register(req) {
  checkBeams(req.token);
  var fcm = String(req.fcm || '');
  if (fcm.length < 20 || fcm.length > 500) throw new Error('bad-token');
  var v = { fcm: fcm, email: tokenEmail(req.token), name: cleanName(req.name), at: Date.now() };
  PropertiesService.getScriptProperties().setProperty('p:' + shortHash(fcm), JSON.stringify(v));
  return { registered: true };
}

function unregister(req) {
  checkBeams(req.token);
  PropertiesService.getScriptProperties().deleteProperty('p:' + shortHash(String(req.fcm || '')));
  return { removed: true };
}

function phones() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = [];
  for (var k in all) {
    if (k.indexOf('p:') !== 0) continue;
    try {
      var v = JSON.parse(all[k]);
      v.key = k;
      out.push(v);
    } catch (x) {
      // skip a broken entry
    }
  }
  return out;
}

// A worker's job card sent a Beam finished report: tell every phone that gets notifications.
// Anyone may call it, so it only ever sends one notification for a new report of the last 30 minutes.
function notify(req) {
  var id = String(req.report || '');
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) throw new Error('bad-report');
  var cache = CacheService.getScriptCache();
  if (cache.get('n:' + id)) return { sent: 0, already: true };
  var rep = readDoc('salary/jacquard/beamReports/' + id, null);
  if (!rep || rep.state !== 'new') throw new Error('not-found');
  if (!(rep.at > Date.now() - 30 * 60 * 1000)) throw new Error('too-late');
  cache.put('n:' + id, '1', 21600);
  if (rep.kind === 'pass') {
    return send(phones(), 'Beam passed?', (rep.machineName || 'A machine') + ', sent by ' + (rep.worker || 'a worker') + ' with a photo. Tap to check.', 'beam-' + id);
  }
  var slots = (rep.slots || []).map(function (s) { return BEAM_NAMES[s] || 'Beam ' + s; }).join(' & ');
  var body = (rep.machineName || 'A machine') + (slots ? ' · ' + slots : '') + ', sent by ' + (rep.worker || 'a worker') + '. Tap to check.';
  return send(phones(), 'Beam finished?', body, 'beam-' + id);
}

// A worker's job card (no login) sends the photo of a Beam passed report: the beam cart at its loom.
// Anyone may call it, so it takes one photo, once, for a new Beam passed report of the last two hours
// that has none yet. The file is made for that report, so only a login that may see the report can
// open it. The job card then writes the file's id on the report.
var CARD_PHOTO_BYTES = 1024 * 1024;
function cardPhoto(req) {
  var id = String(req.report || '');
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) throw new Error('bad-report');
  var path = 'salary/jacquard/beamReports/' + id;
  var cache = CacheService.getScriptCache();
  if (cache.get('p:' + id)) throw new Error('already');
  var rep = readDoc(path, null);
  if (!rep || rep.state !== 'new' || rep.kind !== 'pass') throw new Error('not-found');
  if (rep.photo) throw new Error('already');
  if (!(rep.at > Date.now() - 2 * 3600 * 1000)) throw new Error('too-late');
  var bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length || bytes.length > CARD_PHOTO_BYTES) throw new Error('bad-size');
  var name = istDate(0) + ' ' + cleanName(rep.machineName || 'Loom') + ' passed by ' + cleanName(rep.worker || 'worker') + '.jpg';
  var file = folderFor(['Beam carts', rep.machineName || 'Loom']).createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
  file.setDescription('tashi:' + path);
  cache.put('p:' + id, '1', 21600);
  return { id: file.getId(), size: bytes.length };
}

function testPush(req) {
  checkBeams(req.token);
  var email = tokenEmail(req.token);
  var mine = phones().filter(function (p) { return p.email === email; });
  if (!mine.length) throw new Error('no-phone');
  return send(mine, 'Test notification', 'Beam finished reports will come like this.', 'test');
}

function send(list, title, body, tag, page) {
  if (!list.length) return { sent: 0 };
  var auth = ScriptApp.getOAuthToken();
  var link = APP + 'production/#' + (page || 'beams');
  var reqs = list.map(function (p) {
    return {
      url: 'https://fcm.googleapis.com/v1/projects/' + PROJECT + '/messages:send',
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + auth, 'x-goog-user-project': PROJECT },
      payload: JSON.stringify({ message: { token: p.fcm, data: { title: title, body: body, tag: tag, link: link }, webpush: { headers: { Urgency: 'high', TTL: '86400' } } } }),
    };
  });
  var res = UrlFetchApp.fetchAll(reqs);
  var props = PropertiesService.getScriptProperties();
  var sent = 0;
  var errors = [];
  res.forEach(function (r, i) {
    var code = r.getResponseCode();
    if (code === 200) {
      sent++;
      return;
    }
    var text = r.getContentText();
    if (code === 404 || /UNREGISTERED/.test(text)) props.deleteProperty(list[i].key);
    errors.push(code + ': ' + text.slice(0, 300));
  });
  if (!sent && errors.length) throw new Error('push-failed ' + errors[0]);
  return { sent: sent, failed: errors.length };
}

// ---- Updates from the app (the master login only) ----

// Only the master may list the logins (access/), so Firebase's answer tells the master apart.
function checkMaster(token) {
  if (!token) throw new Error('not-master');
  var r = UrlFetchApp.fetch(docUrl('access') + '?pageSize=1', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  var code = r.getResponseCode();
  if (code === 401) throw new Error('login-expired');
  if (code !== 200) throw new Error('not-master');
  return tokenEmail(token);
}

// A file from the app's own website (published with the app), never from the caller.
function fromApp(path) {
  var r = UrlFetchApp.fetch(APP + path + '?t=' + Date.now(), { muteHttpExceptions: true, followRedirects: true });
  if (r.getResponseCode() !== 200) throw new Error('not-ready');
  return r.getContentText('UTF-8');
}

function shortError(text) {
  try {
    var j = JSON.parse(text);
    return String((j.error && j.error.message) || text).slice(0, 200);
  } catch (x) {
    return String(text).slice(0, 200);
  }
}

function apiResult(r, api) {
  var code = r.getResponseCode();
  var text = r.getContentText();
  if (code >= 200 && code < 300) return text ? JSON.parse(text) : {};
  if (/has not enabled the Apps Script API/i.test(text)) throw new Error('script-api-off');
  if (/SERVICE_DISABLED|has not been used in project|it is disabled/i.test(text)) throw new Error(api + '-api-off');
  if (code === 401 || code === 403) throw new Error(api + '-refused ' + shortError(text));
  throw new Error(api + '-' + code + ' ' + shortError(text));
}

function googleApi(api, method, url, body) {
  var opts = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  // Firebase's Rules API is counted on the Firebase project (this Gmail is an Owner of it).
  if (api === 'rules') opts.headers['x-goog-user-project'] = PROJECT;
  if (body) {
    opts.contentType = 'application/json';
    opts.payload = JSON.stringify(body);
  }
  return apiResult(UrlFetchApp.fetch(url, opts), api);
}

// Update script: the new code and settings from the app's website, put in this script, then the
// web app link moves to that version (the link stays the same).
function selfUpdate(req) {
  checkMaster(req.token);
  var want = Number(req.want) || 0;
  if (want <= VERSION) return { same: true };
  var m = String(req.url || '').match(/^https:\\/\\/script\\.google\\.com\\/macros\\/s\\/([A-Za-z0-9_-]{20,})\\/exec$/);
  if (!m) throw new Error('bad-url');
  var code = fromApp('drive-script/Code.gs');
  var v = code.match(/var VERSION = (\\d+);/);
  // The placeholders are spelled in pieces here, so filling them in doesn't touch these lines.
  var project = '%' + '%PROJECT%' + '%';
  var app = '%' + '%APP%' + '%';
  if (!v || Number(v[1]) !== want || code.indexOf("'" + project + "'") < 0 || code.indexOf("'" + app + "'") < 0) throw new Error('not-ready');
  var settings = fromApp('drive-script/appsscript.json');
  var extra = (JSON.parse(settings).oauthScopes || []).filter(function (s) { return SCOPES.indexOf(s) < 0; });
  if (extra.length) throw new Error('needs-permission');
  var source = code.split(project).join(PROJECT).split(app).join(APP);
  var base = 'https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId();
  googleApi('script', 'put', base + '/content', {
    files: [
      { name: 'Code', type: 'SERVER_JS', source: source },
      { name: 'appsscript', type: 'JSON', source: settings },
    ],
  });
  var made = googleApi('script', 'post', base + '/versions', { description: 'Tashi files ' + want });
  googleApi('script', 'put', base + '/deployments/' + m[1], {
    deploymentConfig: { scriptId: ScriptApp.getScriptId(), versionNumber: made.versionNumber, manifestFileName: 'appsscript', description: 'Tashi files ' + want },
  });
  return { updated: true, to: want };
}

// The rules compared by their words: spaces and line breaks don't count.
function rulesHash(text) {
  var plain = String(text || '').replace(/\\s+/g, ' ').trim();
  return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, plain, Utilities.Charset.UTF_8)).slice(0, 32);
}

var RULES_API = 'https://firebaserules.googleapis.com/v1/';

function releasePath() {
  return 'projects/' + PROJECT + '/releases/cloud.firestore';
}

// The rules Firebase uses now.
function liveRules() {
  var rel = googleApi('rules', 'get', RULES_API + releasePath());
  var name = String(rel.rulesetName || '');
  if (!/^projects\\/[^/]+\\/rulesets\\/[A-Za-z0-9-]+$/.test(name)) throw new Error('rules-unknown');
  var set = googleApi('rules', 'get', RULES_API + name);
  var files = (set.source && set.source.files) || [];
  return { name: name, text: files.map(function (f) { return f.content || ''; }).join('\\n') };
}

function release(name) {
  googleApi('rules', 'patch', RULES_API + releasePath(), { release: { name: releasePath(), rulesetName: name } });
}

// Whether the rules in Firebase are the app's (the app compares the words' hash with its own).
function rulesStatus(req) {
  checkMaster(req.token);
  var live = liveRules();
  var props = PropertiesService.getScriptProperties();
  return { hash: rulesHash(live.text), back: !!props.getProperty('rules:prev') && props.getProperty('rules:mine') === live.name };
}

// Update safety rules: the rules from the app's website with the two login emails filled in.
// Google checks them before they go live; the rules they replace are kept for Put back.
function rulesUpdate(req) {
  var caller = checkMaster(req.token);
  var me = String(req.me || '').toLowerCase();
  var shared = String(req.shared || '').toLowerCase();
  if (me !== caller) throw new Error('not-master'); // the login that asks stays the master
  if (!EMAIL.test(me) || !EMAIL.test(shared) || shared === me) throw new Error('bad-email');
  var template = fromApp('firestore.rules');
  if (rulesHash(template) !== String(req.want || '')) throw new Error('not-ready');
  if (template.indexOf("'replace-with-your-email'") < 0 || template.indexOf("'replace-with-cashbook-email'") < 0) throw new Error('not-ready');
  var text = template.replace(/replace-with-cashbook-email/g, shared).replace(/replace-with-your-email/g, me);
  if (rulesHash(text) !== String(req.hash || '')) throw new Error('not-ready');
  var live = liveRules();
  if (rulesHash(live.text) === rulesHash(text)) return { same: true };
  var made = googleApi('rules', 'post', RULES_API + 'projects/' + PROJECT + '/rulesets', { source: { files: [{ name: 'firestore.rules', content: text }] } });
  release(made.name);
  var props = PropertiesService.getScriptProperties();
  props.setProperty('rules:prev', live.name);
  props.setProperty('rules:mine', made.name);
  return { updated: true };
}

// Put back the old rules: the ones the last update replaced, while that update is still the live one.
function rulesBack(req) {
  checkMaster(req.token);
  var props = PropertiesService.getScriptProperties();
  var prev = props.getProperty('rules:prev');
  if (!prev || props.getProperty('rules:mine') !== liveRules().name) throw new Error('nothing-to-put-back');
  release(prev);
  props.deleteProperty('rules:prev');
  props.deleteProperty('rules:mine');
  return { back: true };
}

// ---- The evening check (the master's phone, problems only) ----
// Reads the day as this Gmail (an Owner of the Firebase project), so it needs no app login. Settings
// in the script's properties: alert = { on, hour, email } (email: the master's, whose phones get it).

var ALERT_FN = 'eveningCheck';
var ALERT_HOURS = [17, 18, 19, 20, 21, 22];
var LOOK_BACK = 14;
var STOP_WORDS = { beam: 'no beam', repair: 'repair', worker: 'no worker', design: 'design change', power: 'no power', yarn: 'no yarn', other: 'other reason' };

function alertSettings() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty('alert') || '{}') || {};
  } catch (x) {
    return {};
  }
}

function alertLast() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty('alert:last') || 'null');
  } catch (x) {
    return null;
  }
}

function alertStatus(req) {
  checkMaster(req.token);
  var a = alertSettings();
  return { on: !!a.on, hour: a.hour || 19, last: alertLast() };
}

// Turns the evening check on (at an hour from 5 to 10 pm) or off. One daily trigger at most.
function alertSetup(req) {
  var email = checkMaster(req.token);
  var on = !!req.on;
  var hour = Number(req.hour) || 19;
  if (ALERT_HOURS.indexOf(hour) < 0) throw new Error('bad-hour');
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === ALERT_FN) ScriptApp.deleteTrigger(t);
  });
  if (on) ScriptApp.newTrigger(ALERT_FN).timeBased().everyDays(1).atHour(hour).inTimezone('Asia/Kolkata').create();
  PropertiesService.getScriptProperties().setProperty('alert', JSON.stringify({ on: on, hour: hour, email: email }));
  return { on: on, hour: hour, last: alertLast() };
}

// The master taps Check now: today's problems are sent to the master's phones, or a line that all is fine.
function alertTest(req) {
  var email = checkMaster(req.token);
  var date = istDate(0);
  var problems = dayProblems(date);
  var mine = phones().filter(function (p) { return p.email === email; });
  if (!mine.length) throw new Error('no-phone');
  var r = send(mine, alertTitle(problems), problems.length ? problems.join('\\n') : 'Nothing needs you today.', 'evening-' + date, 'today');
  return { problems: problems, sent: r.sent };
}

// Run by the daily trigger.
function eveningCheck() {
  var a = alertSettings();
  if (!a.on || !a.email) return;
  var date = istDate(0);
  var problems = dayProblems(date);
  var sent = 0;
  if (problems.length) {
    var mine = phones().filter(function (p) { return p.email === a.email; });
    sent = send(mine, alertTitle(problems), problems.join('\\n'), 'evening-' + date, 'today').sent;
  }
  PropertiesService.getScriptProperties().setProperty('alert:last', JSON.stringify({ date: date, problems: problems.length, sent: sent, at: Date.now() }));
}

function alertTitle(problems) {
  if (!problems.length) return 'Tashi Creation: all fine today';
  return 'Tashi Creation: ' + problems.length + (problems.length > 1 ? ' things need' : ' thing needs') + ' you today';
}

// "2026-12-11" in India, n days from today.
function istDate(n) {
  var d = new Date(Date.now() + (330 + n * 1440) * 60000);
  return d.toISOString().slice(0, 10);
}

function addDay(ymd, n) {
  var d = new Date(ymd + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Every record in a list (e.g. salary/jacquard/machines), read as this Gmail.
function listDocs(path) {
  var out = [];
  var next = '';
  for (var guard = 0; guard < 20; guard++) {
    var url = docUrl(path) + '?pageSize=300' + (next ? '&pageToken=' + encodeURIComponent(next) : '');
    var r = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('firebase-' + r.getResponseCode());
    var j = JSON.parse(r.getContentText() || '{}');
    (j.documents || []).forEach(function (d) {
      var o = decodeFields(d.fields || {});
      o.id = String(d.name).split('/').pop();
      out.push(o);
    });
    next = j.nextPageToken || '';
    if (!next) break;
  }
  return out;
}

function meterValue(v) {
  if (typeof v === 'number') return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
  if (typeof v !== 'string' || !v) return 0;
  var sum = 0;
  v.split('+').forEach(function (part) {
    var n = Number(part);
    if (part !== '' && isFinite(n) && n > 0) sum += n;
  });
  return Math.round(sum * 100) / 100;
}

function loomMeters(day, machineId) {
  var cells = ((day && day.meters) || {})[machineId] || {};
  var sum = 0;
  for (var w in cells) sum += meterValue(cells[w]);
  return Math.round(sum * 100) / 100;
}

function byName(a, b) {
  return String(a.name).localeCompare(String(b.name), 'en', { numeric: true });
}

// The same checks as the app's Today tab (src/lib/today.js dayProblems), in plain English lines.
function dayProblems(date) {
  var days = {};
  for (var i = 0; i <= LOOK_BACK; i++) {
    var ymd = addDay(date, -i);
    days[ymd] = readDoc('salary/jacquard/days/' + ymd, ScriptApp.getOAuthToken()) || {};
  }
  var machines = listDocs('salary/jacquard/machines').filter(function (m) { return m.active !== false; }).sort(byName);
  var workers = listDocs('salary/jacquard/workers');
  var reports = listDocs('salary/jacquard/beamReports');
  return problemLines(date, days, machines, workers, reports);
}

function problemLines(date, days, machines, workers, reports) {
  var day = days[date] || {};
  var stops = day.stops || {};
  var out = [];
  var silent = [];
  var stopped = [];
  var low = [];
  machines.forEach(function (m) {
    var meters = loomMeters(day, m.id);
    if (meters > 0) {
      var runs = [];
      for (var i = 1; i <= LOOK_BACK; i++) {
        var x = loomMeters(days[addDay(date, -i)], m.id);
        if (x > 0) runs.push(x);
      }
      if (runs.length >= 3) {
        var usual = Math.round(runs.reduce(function (a, b) { return a + b; }, 0) / runs.length);
        if (meters < usual / 2) low.push(m.name + ' ' + meters + ' of usual ' + usual);
      }
    } else if (stops[m.id]) stopped.push(m.name + ' (' + (STOP_WORDS[stops[m.id]] || stops[m.id]) + ')');
    else silent.push(m.name);
  });
  if (silent.length) out.push('No meters and no reason: ' + silent.join(', '));
  if (stopped.length) out.push('Not running: ' + stopped.join(', '));
  if (low.length) out.push('Low meters: ' + low.join(', '));
  if (typeof day.reading !== 'number') out.push('No DGVCL meter reading');
  var att = day.attendance || {};
  var missing = workers
    .filter(function (w) { return w.active !== false && (w.kind === 'monthly' || w.kind === 'daily') && !att[w.id]; })
    .sort(byName)
    .map(function (w) { return w.name; });
  if (missing.length) out.push('No attendance: ' + missing.join(', '));
  var waiting = reports.filter(function (r) { return r.state === 'new'; }).length;
  if (waiting) out.push(waiting + ' beam report' + (waiting > 1 ? 's' : '') + ' not checked');
  return out;
}
`,Ft=`{
  "timeZone": "Asia/Kolkata",
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8",
  "oauthScopes": [
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/firebase.messaging",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/script.projects",
    "https://www.googleapis.com/auth/script.deployments",
    "https://www.googleapis.com/auth/firebase",
    "https://www.googleapis.com/auth/datastore",
    "https://www.googleapis.com/auth/script.scriptapp"
  ],
  "webapp": {
    "executeAs": "USER_DEPLOYING",
    "access": "ANYONE_ANONYMOUS"
  }
}
`,It=`https://script.google.com/home/usersettings`;function Lt({ctx:r,onClose:a}){let{toast:o,name:c}=r,[u,f]=l({ready:!1,data:null});n(()=>R.watchSettings(f),[]);let p=u.data&&u.data.url||``,[m,h]=l(``);n(()=>{u.ready&&h(e=>e||p)},[u.ready,p]);let[g,_]=l(null),[v,y]=l(!1),[b,x]=l(!1);n(()=>{u.ready&&p&&!g&&!v&&E(p)},[u.ready,p]);let C=location.origin+`/cashbook/`,w=e&&e.projectId||`trial`;async function T(e,t){try{await navigator.clipboard.writeText(e),o(t+` copied. Paste it in the script editor.`)}catch{o(`Could not copy here. Try on a computer.`)}}async function E(e){y(!0);try{_(await R.ping(e))}catch(e){_({error:L(e)})}y(!1)}async function D(){let e=m.trim();if(!s(e))return o(`Paste the Web app link: it starts with https://script.google.com/macros/s/ and ends with /exec.`);y(!0);try{await R.saveUrl(e,c),o(`Saved.`)}catch(e){return y(!1),o(M(e))}await E(e)}async function O(){x(!0);try{let e=await R.update(p);o(e.same?`The script is already up to date.`:`Script updated.`),De(),await new Promise(e=>setTimeout(e,2e3)),await E(p)}catch(e){_({...g,updateError:L(e)})}x(!1)}let k=g&&!g.error&&(g.version||0)<6,A=d(`div`,{class:`row`,style:`gap:8px;margin:6px 0`,children:[d(`button`,{class:`btn small alt`,onClick:()=>T(t(Pt,{project:w,app:C}),`The script`),children:`Copy script`}),d(`button`,{class:`btn small alt`,onClick:()=>T(Ft,`The settings`),children:`Copy settings`})]});return d(S,{title:`Google Drive`,onClose:a,children:[d(`p`,{class:`small`,style:`margin-top:-6px`,children:[`Beam card photos and bank statement files are kept in your other Gmail's Google Drive, in a folder called `,d(`b`,{children:`Tashi files`}),`, through a small Google script in that Gmail. It also sends the Production app's Beam finished notifications.`]}),d(`div`,{class:`card`,children:[d(`h3`,{class:`h3`,children:`Now`}),!p&&d(`p`,{class:`small out`,children:`Not set up yet.`}),p&&d(i,{children:[d(`p`,{class:`small`,style:`word-break:break-all;margin:0 0 8px`,children:[`Linked: `,p]}),d(`button`,{class:`btn small alt`,disabled:v,onClick:()=>E(p),children:v?`Checking…`:`Check it works`})]}),g&&g.error&&d(`div`,{class:`warn`,style:`margin:10px 0 0`,children:g.error}),g&&!g.error&&d(`p`,{class:`small`,style:`margin:10px 0 0`,children:[`✓ Working. It keeps files in `,d(`b`,{children:g.email}),`'s Drive: `,I(g.used),` of `,I(g.limit),` used (shared with that Gmail's mail and Photos).`]}),k&&g.canUpdate&&d(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`A newer script is ready.`,d(`button`,{class:`btn`,style:`margin-top:8px`,disabled:b||v,onClick:O,children:b?`Updating…`:`Update script`}),g.updateError&&d(`p`,{class:`small`,style:`margin:8px 0 0`,children:g.updateError})]}),k&&!g.canUpdate&&d(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`The script in Google is older than the app. Update it once by hand, on a computer; after that, updates take one tap here.`,d(`ol`,{class:`small steps`,style:`margin-top:8px`,children:[d(`li`,{children:[`In the other Gmail, open `,d(`a`,{href:It,target:`_blank`,rel:`noopener`,children:`script.google.com/home/usersettings`}),` and turn on `,d(`b`,{children:`Google Apps Script API`}),`.`]}),d(`li`,{children:[`Open your script. Paste the script over `,d(`b`,{children:`Code.gs`}),` and the settings over `,d(`b`,{children:`appsscript.json`}),`, then Save (💾).`,A]}),d(`li`,{children:[`Deploy › Manage deployments › ✏️ › Version: `,d(`b`,{children:`New version`}),` › Deploy, and allow the new permissions. If Google doesn't ask, tap Run ▶ once and allow.`]})]})]})]}),d(`div`,{class:`card`,children:[d(`h3`,{class:`h3`,children:`Set it up once (easiest on a computer)`}),d(`ol`,{class:`small steps`,children:[d(`li`,{children:[`Sign in to the other Gmail and open `,d(`b`,{children:`script.google.com`}),` › New project.`]}),d(`li`,{children:[`Open `,d(`a`,{href:It,target:`_blank`,rel:`noopener`,children:`script.google.com/home/usersettings`}),` and turn on `,d(`b`,{children:`Google Apps Script API`}),`, so the script can update itself later.`]}),d(`li`,{children:[`In `,d(`b`,{children:`Code.gs`}),`, select everything and paste the script over it.`,d(`button`,{class:`btn small alt`,style:`display:block;margin-top:6px`,onClick:()=>T(t(Pt,{project:w,app:C}),`The script`),children:`Copy script`})]}),d(`li`,{children:[`⚙️ Project Settings › tick `,d(`b`,{children:`Show "appsscript.json" manifest file in editor`}),`. Back in the editor, open `,d(`b`,{children:`appsscript.json`}),`, select everything and paste the settings over it.`,d(`button`,{class:`btn small alt`,style:`display:block;margin-top:6px`,onClick:()=>T(Ft,`The settings`),children:`Copy settings`})]}),d(`li`,{children:[`Save (💾). Then `,d(`b`,{children:`Deploy › New deployment`}),` › ⚙️ Select type › `,d(`b`,{children:`Web app`}),`. Execute as: `,d(`b`,{children:`Me`}),`. Who has access: `,d(`b`,{children:`Anyone`}),`. Deploy.`]}),d(`li`,{children:[`Google asks to allow access: choose the other Gmail. It warns because the script is your own and not checked by Google: tap `,d(`b`,{children:`Advanced › Go to … (unsafe) › Allow`}),`.`]}),d(`li`,{children:[`Copy the `,d(`b`,{children:`Web app`}),` link it shows and paste it below, then Save.`]}),d(`li`,{children:[`For phone notifications: in the Firebase console › ⚙️ Project settings › `,d(`b`,{children:`Users and permissions`}),` › Add member: the other Gmail as `,d(`b`,{children:`Owner`}),`. Accept the invite in that Gmail.`]})]}),d(`label`,{class:`f`,children:[`Web app link`,d(`input`,{value:m,onInput:e=>h(e.target.value),placeholder:`https://script.google.com/macros/s/…/exec`})]}),d(`button`,{class:`btn`,disabled:v,onClick:D,children:`Save and check`}),d(`p`,{class:`small muted`,style:`margin-bottom:0`,children:[`Later updates: tap `,d(`b`,{children:`Update script`}),` when it shows here. Only when an update needs a new Google permission, the app says so: then paste the script and settings again and deploy a new version (Deploy › Manage deployments › ✏️ › Version: New version › Deploy). The link stays the same.`]})]})]})}function Rt({ctx:e,onClose:t}){let{logins:n}=ke();return d(S,{title:`Safety rules`,onClose:t,children:[d(`p`,{class:`small`,style:`margin-top:-6px`,children:`Firebase checks every read and change against these rules: who may see or change what. Your personal and trading accounts open only with your own login.`}),d(`div`,{class:`card`,children:d(G,{ctx:e,logins:n})})]})}var zt=[17,18,19,20,21,22],Bt=e=>(e>12?e-12:e)+` pm`;function Vt({ctx:e,onClose:t}){let{toast:r}=e,a=Te(),[o,s]=l(null),[c,u]=l(``),[p,m]=l(19),[h,g]=l(``),_=!!(a||R.trial);n(()=>{_&&R.alertStatus(a).then(e=>{s(e),m(e.hour||19)}).catch(e=>u(L(e)))},[_,a]);async function v(e){g(e?`on`:`off`);try{let t=await R.alertSetup(a,{on:e,hour:p});s(t),r(e?`Evening check is on, every day around `+Bt(p)+`.`:`Evening check is off.`)}catch(e){r(L(e))}g(``)}async function y(){g(`test`);try{let e=await R.alertTest(a);r(e.problems&&e.problems.length?`Sent: `+e.problems.length+` things for today.`:`Sent: nothing needs you today.`)}catch(e){r(L(e))}g(``)}return d(S,{title:`🌙 Evening check`,onClose:t,children:[d(`p`,{class:`muted`,style:`margin-top:0`,children:`Every evening your phone gets one message with what went wrong in the day: looms with no meters and no reason, looms not running and why, low meters, no meter reading, missing attendance, beam reports not checked. On a normal day nothing comes.`}),!_&&d(`div`,{class:`warn`,children:`Set up Google Drive first (Setup › Google Drive).`}),_&&c&&d(`div`,{class:`warn`,children:c}),_&&!c&&!o&&d(`p`,{class:`small muted`,children:`Asking the Google script…`}),o&&d(i,{children:[d(`div`,{class:`card`,children:[d(`div`,{class:`row`,children:d(`b`,{class:`grow`,children:o.on?`✅ On, around `+Bt(o.hour):`⏸️ Off`})}),o.last&&d(`p`,{class:`small muted`,style:`margin-bottom:0`,children:[`Last check `,f(o.last.date),`: `,o.last.problems?o.last.problems+` problems, sent to `+o.last.sent+` phone`+(o.last.sent===1?``:`s`):`all fine, nothing sent`,`.`]})]}),d(`h2`,{children:`When`}),d(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Pick a time after the supervisor finishes the day's entries.`}),d(`div`,{class:`chips`,children:zt.map(e=>d(`button`,{class:p===e?`on`:``,onClick:()=>m(e),children:Bt(e)},e))}),d(`button`,{class:`btn`,disabled:!!h,onClick:()=>v(!0),children:o.on?`Save the time`:`Turn on`}),d(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!h,onClick:y,children:`Check today now`}),o.on&&d(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!h,onClick:()=>v(!1),children:`Turn off`}),d(`p`,{class:`small muted`,children:`It comes to the phones where you turned on notifications with your own login (Production › Beams › ⋯ › 🔔 Notifications on this phone).`})]})]})}var Ht=e=>`₹`+Number(e||0).toLocaleString(`en-IN`),Ut=e=>!e||e<=`2000-01-01`?`from the start`:`from `+f(e),Wt=e=>!!e.listStart&&e.listStart!==`empty`,Gt=(e,t)=>e.map(e=>e.amount===0?`stopped `+Ut(e.from):Ht(e.amount)+(t?` `+t:``)+` `+Ut(e.from)).join(` · `);function Kt({ctx:e}){let{pd:t,data:r,start:i,today:a,name:o,setName:s,access:c}=e,[u,p]=l(e.startSheet||``);n(()=>{e.startSheet&&typeof history<`u`&&history.replaceState(null,``,location.pathname+location.search)},[]);let[m,h]=l(!1),g=r.designList.filter(e=>e.active!==!1),_=g.filter(e=>U(t.prices[e.id],a)!==null).length,v=t.settings,y=!v.listStart&&!t.expenses.length?`Start it`:Wt(v)&&!v.listChecked?`Check it`:t.expenses.length+` items`,b=U(v.power,a),x=()=>p(``);return d(`div`,{class:`page`,children:[d(`div`,{class:`card`,children:[d(`button`,{class:`linkrow`,onClick:()=>p(`prices`),children:[`🏷️ Prices per meter `,d(`span`,{class:_<g.length?`needs`:``,children:[_,`/`,g.length,` set ›`]})]}),d(`button`,{class:`linkrow`,onClick:()=>p(`expenses`),children:[`🧾 Expense list `,d(`span`,{class:/Start|Check/.test(y)?`needs`:``,children:[y,` ›`]})]}),d(`button`,{class:`linkrow`,onClick:()=>p(`power`),children:[`⚡ Electricity `,d(`span`,{children:[`reading × ₹`,b===null?200:b,` ›`]})]}),d(`button`,{class:`linkrow`,onClick:()=>p(`cats`),children:[`📒 Cashbook categories `,d(`span`,{children:`›`})]}),d(`button`,{class:`linkrow`,onClick:()=>p(`bankcats`),children:[`🏦 Bank categories `,d(`span`,{children:`›`})]}),d(`button`,{class:`linkrow`,onClick:()=>p(`start`),children:[`📅 P&L starts on `,d(`span`,{children:[f(i),` ›`]})]}),d(`button`,{class:`linkrow`,onClick:()=>p(`history`),children:[`🕘 Change history `,d(`span`,{children:`›`})]})]}),(c.master||c.legacy)&&d(`div`,{class:`card`,children:[d(`button`,{class:`linkrow`,onClick:()=>p(`logins`),children:[`🔐 Logins `,d(`span`,{children:`who may see, add, edit or delete ›`})]}),c.master&&d(nn,{ctx:e,open:p,again:u})]}),d(`div`,{class:`card`,children:[d(`h2`,{children:`This phone`}),d(`p`,{class:`muted`,style:`margin-top:-4px`,children:[`Changes from this phone are marked `,d(`b`,{children:o}),`.`]}),m?d(j,{current:o,onPick:e=>(s(e),h(!1))}):d(`button`,{class:`btn small alt`,onClick:()=>h(!0),children:`Change name`})]}),c.sees(`sal_`)&&d(`a`,{class:`btn alt linkbtnblock`,href:`../salary/`,children:`Open the Salary app`}),(c.sees(`cash_`)||c.sees(`bank_`))&&d(`a`,{class:`btn alt linkbtnblock`,href:`../`,children:`Open the Cashbook`}),K.mode===`firebase`&&d(`button`,{class:`btn alt`,onClick:()=>K.signOut(),children:`Sign out`}),K.mode===`local`&&d(`p`,{class:`small muted`,children:`Trial mode: data stays in this browser only.`}),u===`prices`&&d(qt,{ctx:e,onClose:x}),u===`expenses`&&d(Yt,{ctx:e,onClose:x}),u===`power`&&d(Zt,{ctx:e,onClose:x}),u===`cats`&&d($t,{ctx:e,onClose:x}),u===`bankcats`&&d(Qt,{ctx:e,onClose:x}),u===`start`&&d(en,{ctx:e,onClose:x}),u===`history`&&d(tn,{onClose:x}),u===`logins`&&d(Mt,{ctx:e,onClose:x}),u===`drive`&&d(Lt,{ctx:e,onClose:x}),u===`rules`&&d(Rt,{ctx:e,onClose:x}),u===`alert`&&d(Vt,{ctx:e,onClose:x})]})}function qt({ctx:e,onClose:t}){let{data:n,pd:r,today:a}=e,[o,s]=l(null);if(o)return d(Jt,{ctx:e,design:o,onBack:()=>s(null),onClose:t});let c=z(n.designList.filter(e=>e.active!==!1)),u=z(n.designList.filter(e=>e.active===!1)),f=e=>{let t=U(r.prices[e.id],a);return d(`button`,{onClick:()=>s(e),children:[d(`span`,{class:`grow`,children:[e.name,d(`br`,{}),d(`small`,{children:[`wage ₹`,e.rate,`/m`]})]}),t===null?d(`b`,{class:`out`,children:`Set price`}):d(`b`,{children:[`₹`,t,`/m`]})]},e.id)};return d(S,{title:`Prices per meter`,onClose:t,children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`What you earn for each meter woven of a design. Earning = meters × price.`}),d(`div`,{class:`dlist`,children:c.map(f)}),!c.length&&d(`div`,{class:`empty`,children:`No designs yet. Add them in the Salary app › More › Designs and rates.`}),u.length>0&&d(i,{children:[d(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Switched-off designs`}),d(`div`,{class:`dlist`,children:u.map(f)})]})]})}function Jt({ctx:e,design:t,onBack:n,onClose:r}){let{pd:i,today:a,toast:o,name:s}=e,c=i.prices[t.id]||[],u=U(c,a),[f,p]=l(u===null?``:String(u)),[m,h]=l(c.length?a:fe),[g,_]=l(!1),v=c.length?e.can(`pnl`,`edit`):e.can(`pnl`,`add`)||e.can(`pnl`,`edit`);async function y(){if(!(Number(f)>0))return o(`Enter the price.`);if(c.length&&!C(m))return o(`Choose the date it starts.`);_(!0);try{await K.setPrice({designId:t.id,designName:t.name,history:c,from:c.length?m:fe,amount:Number(f)},s),o(`Price saved.`),n()}catch(e){o(M(e)),_(!1)}}return d(S,{title:`Price · `+t.name,onClose:r,children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The workers' wage for this design is ₹`,t.rate,` a meter (Salary app).`]}),d(`label`,{class:`f`,children:[`Price ₹ per meter`,d(`input`,{type:`number`,inputMode:`decimal`,value:f,onInput:e=>p(e.target.value)})]}),c.length?d(`label`,{class:`f`,children:[`From`,d(`input`,{type:`date`,value:m,onInput:e=>h(e.target.value)}),d(`small`,{children:`Days before keep the old price.`})]}):d(`p`,{class:`small muted`,children:`The first price counts for every day.`}),c.length>0&&d(`p`,{class:`small muted`,children:[`So far: `,Gt(c,`/m`)]}),v?d(`button`,{class:`btn`,disabled:g,onClick:y,children:g?`Saving…`:`Save`}):d(`p`,{class:`small muted`,children:`This login can see the prices but not change them.`}),d(`button`,{class:`linkbtn`,onClick:n,children:`‹ Back to the prices`})]})}function Yt({ctx:e,onClose:t}){let{pd:n,data:r,today:i,toast:a,name:o}=e,[s,c]=l(null),[u,f]=l(!1);if(s)return d(Xt,{ctx:e,item:s===`new`?null:s,onBack:()=>c(null),onClose:t});let p=n.settings,m=n.expenses,h=!!p.listStart||m.length>0,g=e=>Number((r.workerPay[e.id]||{}).amount)||0,_=z(r.workerList.filter(e=>e.active!==!1&&(e.kind===`monthly`||e.kind===`daily`)&&g(e)>0)),v=(e,t)=>{f(!0),Promise.resolve(e).then(()=>a(t)).catch(e=>a(M(e))).then(()=>f(!1))};return h?d(S,{title:`Expense list`,onClose:t,children:[Wt(p)&&!p.listChecked&&d(`div`,{class:`checkcard`,children:[d(`b`,{children:`Check this list`}),d(`p`,{children:`It was started from your old Excel. Check each amount, remove anyone who is also in the Salary app (they're counted from there), and add your EMIs. Then tap List checked.`}),e.can(`pnl`,`edit`)&&d(`button`,{class:`btn small`,disabled:u,onClick:()=>v(K.markListChecked(o),`Marked as checked.`),children:`List checked`})]}),ve(m).map(e=>{let t=_.filter(t=>e===`Fixed salary`&&t.kind===`monthly`||e===`Daily salary`&&t.kind===`daily`),n=m.filter(t=>(t.heading||`Fixed expenses`)===e);return!t.length&&!n.length?null:d(`div`,{class:`card hcard`,children:[d(`h3`,{class:`h3`,children:e}),t.map(e=>d(`div`,{class:`xrow`,children:[d(`span`,{class:`grow`,children:[e.name,d(`small`,{children:`Salary app · counted from there`})]}),d(`b`,{children:[Ht(g(e)),` `,e.kind===`monthly`?`a month`:`a day`]})]},e.id)),n.map(e=>{let t=U(e.history,i),n=t===0;return d(`button`,{class:`xrow`+(n?` stopped`:``),onClick:()=>c(e),children:[d(`span`,{class:`grow`,children:[e.name,d(`small`,{children:[H[e.how]||`Monthly`,n?` · stopped`:``]})]}),d(`b`,{children:t===null?Ut((e.history[0]||{}).from):n?`—`:Ht(t)+` `+be[e.how]}),d(`i`,{class:`caret`,children:`›`})]},e.id)})]},e)}),!m.length&&!_.length&&d(`div`,{class:`empty`,children:`Nothing on the list yet.`}),e.can(`pnl`,`add`)&&d(`button`,{class:`btn`,onClick:()=>c(`new`),children:`＋ Add an expense`}),d(`p`,{class:`small muted`,children:`Monthly amounts are divided by the days in the month, daily ones count on the days the looms run, per-meter ones are × the meters woven, and yearly ones are divided by the days in the year. EMIs count in full, as money going out.`})]}):d(S,{title:`Expense list`,onClose:t,children:[d(`p`,{style:`margin-top:0`,children:`Your regular costs: fixed salaries, daily salaries, rent, EMIs and the rest. Each one counts on every day, worked out from how often it's paid.`}),e.can(`pnl`,`add`)?d(`button`,{class:`btn`,disabled:u,onClick:()=>v(K.startList(o),`List started.`),children:`Start the list`}):d(`p`,{class:`small muted`,children:`Not started yet.`})]})}function Xt({ctx:e,item:t,onBack:n,onClose:r}){let{pd:i,today:a,start:o,toast:s,name:c}=e,u=!t,p=ve(i.expenses),m=t?U(t.history,a):null,[h,g]=l(t?t.name:``),[_,v]=l(t&&t.heading||`Fixed expenses`),[y,b]=l(``),[x,w]=l(t&&t.how||`month`),[T,E]=l(t&&m?String(m):``),[D,O]=l(u?o:a),[k,A]=l(!1),[j,N]=l(!1),P=_===`__new`?y.trim():_,F=u?e.can(`pnl`,`add`):e.can(`pnl`,`edit`);async function I(e,t){N(!0);try{await e(),s(t),n()}catch(e){s(M(e)),N(!1)}}function L(){let e=Number(T);if(!h.trim())return s(`Enter the name.`);if(!P)return s(`Enter the heading.`);if(!C(D))return s(`Choose the date it counts from.`);if(u)return e>0?I(()=>K.addExpense({name:h.trim(),heading:P,how:x,amount:e,from:D},c),`Added.`):s(`Enter the amount.`);let r=h.trim()!==t.name||P!==(t.heading||`Fixed expenses`)||x!==(t.how||`month`),i=T!==``&&e!==m;return i&&!(e>0)?s(`Enter the amount, or use Stop.`):!r&&!i?n():I(async()=>{r&&await K.editExpense(t,{name:h.trim(),heading:P,how:x},c),i&&await K.changeAmount(t,{from:D,amount:e},c)},`Saved.`)}return d(S,{title:u?`New expense`:t.name,onClose:r,children:[d(`fieldset`,{class:`plainset`,disabled:!F,children:[d(`label`,{class:`f`,children:[`Name`,d(`input`,{value:h,placeholder:`Loom loan EMI`,onInput:e=>g(e.target.value),maxLength:50})]}),d(`label`,{class:`f`,children:[`Heading`,d(`select`,{value:_,onChange:e=>v(e.target.value),children:[p.map(e=>d(`option`,{value:e,children:e},e)),d(`option`,{value:`__new`,children:`New heading…`})]})]}),_===`__new`&&d(`label`,{class:`f`,children:[`New heading`,d(`input`,{value:y,placeholder:`Repairs`,onInput:e=>b(e.target.value),maxLength:30})]}),d(`div`,{class:`small muted`,style:`margin-bottom:4px`,children:`How often it's paid`}),d(`div`,{class:`seg seg4`,children:Object.entries(H).map(([e,t])=>d(`button`,{class:x===e?`on md`:``,onClick:()=>w(e),children:t},e))}),d(`p`,{class:`small muted`,style:`margin:-4px 0 10px`,children:[`Counts `,_e[x],`.`]}),d(`label`,{class:`f`,children:[`Amount ₹ `,be[x],d(`input`,{type:`number`,inputMode:`decimal`,value:T,onInput:e=>E(e.target.value)})]}),d(`label`,{class:`f`,children:[u?`Counts from`:`New amount from`,d(`input`,{type:`date`,value:D,onInput:e=>O(e.target.value)}),!u&&d(`small`,{children:`Days before keep the old amount.`})]}),!u&&t.history.length>0&&d(`p`,{class:`small muted`,children:[`So far: `,Gt(t.history,be[t.how])]})]}),F?d(`button`,{class:`btn`,disabled:j,onClick:L,children:j?`Saving…`:u?`Add`:`Save`}):d(`p`,{class:`small muted`,children:`This login can see the list but not change it.`}),F&&!u&&m!==0&&d(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:j||!C(D),onClick:()=>I(()=>K.changeAmount(t,{from:D,amount:0},c),`Stopped from `+f(D)+`.`),children:[`Stop from `,C(D)?f(D):`a date`]}),!u&&!k&&e.can(`pnl`,`delete`)&&d(`button`,{class:`linkbtn out`,onClick:()=>A(!0),children:`Delete from every day, also the past`}),!u&&k&&d(`div`,{class:`checkcard`,style:`margin-top:10px`,children:[d(`p`,{style:`margin-top:0`,children:[`This takes `,t.name,` off every day, also the days already counted. To end it from a date instead, use Stop.`]}),d(`button`,{class:`btn danger`,disabled:j,onClick:()=>I(()=>K.removeExpense(t,c),`Deleted.`),children:[`Delete `,t.name]})]}),d(`button`,{class:`linkbtn`,style:`display:block`,onClick:n,children:`‹ Back to the list`})]})}function Zt({ctx:e,onClose:t}){let{pd:n,data:r,today:i,toast:a,name:o}=e,s=n.settings.power||[],c=U(s,i),[u,p]=l(String(c===null?200:c)),[m,h]=l(i),[g,_]=l(!1),v=Object.keys(r.days).filter(e=>typeof r.days[e].reading==`number`).sort(),y=v.map((e,t)=>({date:e,r:r.days[e].reading,used:t+1<v.length?Math.round((r.days[v[t+1]].reading-r.days[e].reading)*100)/100:null,next:v[t+1]})).reverse().slice(0,10);async function b(){if(!(Number(u)>0))return a(`Enter the amount.`);_(!0);try{await K.setPowerRate(s,s.length?m:fe,Number(u),o),a(`Saved.`),t()}catch(e){a(M(e)),_(!1)}}return d(S,{title:`Electricity`,onClose:t,children:[d(`fieldset`,{class:`plainset`,disabled:!(s.length?e.can(`pnl`,`edit`):e.canChange(`pnl`)),children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:[`Each day: (next morning's DGVCL reading − this morning's) × ₹`,c===null?200:c,`, like your old Excel. The supervisor types the reading every morning in the Meter tab of his Production app (the Salary app has the same tab).`]}),d(`label`,{class:`f`,children:[`₹ for each 1 the reading goes up`,d(`input`,{type:`number`,inputMode:`decimal`,value:u,onInput:e=>p(e.target.value)})]}),s.length>0&&d(`label`,{class:`f`,children:[`From`,d(`input`,{type:`date`,value:m,onInput:e=>h(e.target.value)}),d(`small`,{children:[`Days before keep the old amount. So far: `,Gt(s)]})]}),d(`button`,{class:`btn`,disabled:g,onClick:b,children:g?`Saving…`:`Save`})]}),d(`h3`,{class:`h3`,style:`margin-top:16px`,children:`Latest readings`}),d(`div`,{class:`card`,children:[!y.length&&d(`div`,{class:`empty`,children:`No readings yet.`}),y.map(e=>d(`div`,{class:`pl`,children:[d(`span`,{children:[f(e.date),` · `,e.r]}),d(`b`,{class:e.used!==null&&e.used<0?`out`:``,children:e.used===null?`waiting for the next`:e.used<0?`went down: check it`:e.used+` used`+(e.next&&e.next!==T(e.date,1)?` (over `+E(e.date,e.next)+` days)`:``)})]},e.date))]})]})}function Qt({ctx:e,onClose:t}){let{pd:n,toast:r,name:i}=e,a=n.passbook&&n.passbook.g||{},o=Re(a.cats).out,s=n.settings.bankCats||{};return d(S,{title:`Bank categories`,onClose:t,children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`The jacquard bank accounts' and cards' payments (Cashbook › Bank) that count as a P&L cost, by their category. Salary, wages, electricity, rent and loans are off because the Salary app, the meter reading, the expense list and the Loans tab count them; purchases, tax and personal are off too. Money in and moves (cash, own accounts, trading, card payments) never count.`}),d(`div`,{class:`card`,children:o.map(t=>{let n=we(t,s,a.cats);return d(`div`,{class:`catline`,children:[d(`span`,{class:`grow`+(n?``:` off`),children:t}),d(`button`,{class:`toggle`+(n?` on`:``),disabled:!e.can(`pnl`,`edit`),"aria-label":(n?`Stop counting `:`Count `)+t,onClick:()=>K.setBankCat(t,!n,i).catch(e=>r(M(e))),children:d(`i`,{})})]},t)})})]})}function $t({ctx:e,onClose:t}){let{book:n,pd:r,toast:i,name:a}=e,o=n.entries||[],s=new Set(Ee(n.categories,o).out.map(e=>e.name));for(let e of o)e.type===`out`&&!e.transferId&&e.category&&s.add(e.category);let c=[...s].sort((e,t)=>e.localeCompare(t)),l=r.settings.categories||{};return d(S,{title:`Cashbook categories`,onClose:t,children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`The jacquard unit's cash-outs that count as a P&L expense. Wages, Salary and Upad are off because the Salary app counts them; electricity, rent and EMIs are off because the meter reading and the expense list count them. Transfers to Viscose never count.`}),d(`div`,{class:`card`,children:c.map(t=>{let n=xe(l,t);return d(`div`,{class:`catline`,children:[d(`span`,{class:`grow`+(n?``:` off`),children:t}),d(`button`,{class:`toggle`+(n?` on`:``),disabled:!e.can(`pnl`,`edit`),"aria-label":(n?`Stop counting `:`Count `)+t,onClick:()=>K.setCategory(t,!n,a).catch(e=>i(M(e))),children:d(`i`,{})})]},t)})})]})}function en({ctx:e,onClose:t}){let{start:n,data:r,today:i,toast:a,name:o}=e,[s,c]=l(n),u=le(r.days);return d(S,{title:`P&L starts on`,onClose:t,children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:[`Days before this aren't counted.`,u?` The Salary app has entries from `+f(u)+`.`:``]}),d(`fieldset`,{class:`plainset`,disabled:!e.can(`pnl`,`edit`),children:[d(`label`,{class:`f`,children:[`Start date`,d(`input`,{type:`date`,value:s,max:i,onInput:e=>c(e.target.value)})]}),d(`button`,{class:`btn`,onClick:()=>{if(!C(s)||s>i)return a(`Choose a date up to today.`);K.setStartDate(s,o).then(()=>a(`Saved.`)).catch(e=>a(M(e))),t()},children:`Save`})]})]})}function tn({onClose:e}){let[t,r]=l({ready:!1,items:[]});n(()=>q.watchCol([`log`],r),[]);let i=t.items.filter(e=>/^(pnl|login)-/.test(String(e.action||``))||e.action===`day`&&(e.changes||[]).some(e=>e.startsWith(`DGVCL reading`))).sort((e,t)=>(t.at||0)-(e.at||0)).slice(0,150);return d(S,{title:`P&L change history`,onClose:e,children:[d(`p`,{class:`small muted`,style:`margin-top:0`,children:`Prices, the expense list, bank payments, loans, settings, logins and meter readings. The Salary app's More › Change history has these too.`}),d(`div`,{class:`card`,children:[!t.ready&&d(`div`,{class:`empty`,children:`Loading…`}),t.ready&&!i.length&&d(`div`,{class:`empty`,children:`No changes yet.`}),i.map(e=>d(`div`,{class:`hist`,children:[d(`div`,{class:`small muted`,children:e.at?F(e.at):``}),d(`div`,{children:ge(e)})]},e.id))]})]})}function nn({ctx:e,open:t,again:n}){let{logins:r}=ke(),a=Oe(e,r,n),o=a.st,s=!!o&&o.version>0&&o.version<6,c=!a.on||!o?`›`:o.rules===`same`?`up to date ›`:o.rules===`old`?`Update ›`:`›`;return d(i,{children:[d(`button`,{class:`linkrow`,onClick:()=>t(`rules`),children:[`🛡️ Safety rules `,d(`span`,{class:o&&o.rules===`old`?`needs`:``,children:c})]}),d(`button`,{class:`linkrow`,onClick:()=>t(`drive`),children:[`☁️ Google Drive `,d(`span`,{class:s?`needs`:``,children:s?`Update the script ›`:`photos, statement files, notifications ›`})]}),d(`button`,{class:`linkrow`,onClick:()=>t(`alert`),children:[`🌙 Evening check `,d(`span`,{children:`problems only, to your phone ›`})]})]})}function $(e,t){let[r,i]=l({ready:!t,items:[]});return n(()=>t?q.watchCol([e],i):void 0,[t]),r}var rn=e=>{let t={};for(let n of e)t[n.id]=n;return t};function an(e){let[t,r]=l({ready:!1,data:null});return n(()=>e?q.watchDoc([],r):void 0,[e]),t.data||{}}function on(e){let[t,r]=l({ready:!e,items:[]});return n(()=>e?K.watchPnl(r):void 0,[e]),c(()=>{let e={},n=[];for(let r of t.items)r.kind===`bank`?n.push(r):r.kind!==`loan`&&(e[r.id]=r);let r=e.settings||{},i=Object.entries(r.links||{}).map(([e,t])=>({id:e,...t})).sort((e,t)=>(e.order||0)-(t.order||0));return{ready:t.ready,error:t.error,settings:r,prices:e.prices&&e.prices.designs||{},expenses:ce(e.expenses),bank:n,loans:B(t.items),links:i}},[t])}function sn(e,t,r){let[i,a]=l({data:null}),[o,s]=l({});n(()=>e?$e.watchGroup(`jacquard`,a):void 0,[e]);let u=Object.keys(i.data&&i.data.accounts||{}).sort().join(`,`);return n(()=>{if(!e||!u)return;let n=[];for(let e=t,i=0;e<=r&&i<36;e=v(e,1),i++)n.push(e);let i=[];for(let e of u.split(`,`))for(let t of n)i.push($e.watchMonth(`jacquard`,e,t,n=>s(r=>({...r,[e+`_`+t]:n.data&&n.data.rows?Object.entries(n.data.rows).map(([t,n])=>({id:t,acct:e,...n})):[]}))));return()=>i.forEach(e=>e())},[e,u,t,r]),c(()=>{let e={};for(let[t,n]of Object.entries(o)){let r=t.slice(0,t.lastIndexOf(`_`));(e[r]=e[r]||[]).push(...n)}let t=i.data&&i.data.accounts||{},n=Object.values(t).filter(e=>e.kind!==`card`&&e.last&&e.last.date).map(e=>e.last.date).sort().pop()||null;return{g:i.data||{},rowsByAcct:e,rows:Object.values(e).flat(),upTo:n}},[i,o])}function cn(e){let[t,r]=l({ready:!e,entries:[],categories:null});return n(()=>e?P.watchBook(`jacquard`,r):void 0,[e]),t}var ln=[{id:`day`,icon:`📅`,label:`Day`},{id:`month`,icon:`📊`,label:`Month`},{id:`loans`,icon:`🏦`,label:`Loans`},{id:`links`,icon:`🔗`,label:`Links`},{id:`setup`,icon:`🛠️`,label:`Setup`}],un=`pnl-loan-view`;function dn(){try{let e=localStorage.getItem(un);return e in se?e:`interest`}catch{return`interest`}}function fn({ctx:e,code:t}){return d(`div`,{class:`page`,children:d(`div`,{class:`card`,children:[d(`h2`,{children:`One step in Firebase first`}),d(`p`,{class:`small muted`,style:`margin-top:-4px`,children:[`Firebase refused the P&L's data (`,t,`).`]}),e.access.master||e.access.legacy?d(G,{ctx:e,logins:e.access.logins,why:`Paste the new safety rules once in Firebase, then reopen this app.`}):d(`p`,{class:`small muted`,children:`Ask the master login to check the safety rules in Firebase.`})]})})}var pn=()=>typeof location<`u`&&[`#logins`,`#drive`].includes(location.hash)?location.hash.slice(1):``;function mn({user:e}){let t=qe(e),r=t.ready&&t.can(`pnl`),i=an(r),a=$(`workers`,r),o=$(`machines`,r),s=$(`days`,r),u=$(`workerPay`,r),f=$(`designs`,r),p=$(`beams`,r),m=on(r),x=cn(r),S=e=>[`logins`,`drive`].includes(e)?`setup`:ln.some(t=>t.id===e)?e:``,[C,T]=l(()=>S(Ye())||`day`);Xe(e=>S(e)&&T(S(e)));let[E,O]=l(D()),k=_(),A=sn(r,g(m.settings.startDate||v(g(k),-5)+`-01`),g(k)),M=c(()=>{let{items:e,uncategorised:t}=ee(A.g,A.rows,m.settings.bankCats||{}),n=m.loans.map(e=>e.type===`cc`?{...e,events:{...e.events||{},...re(e,A.g,A.rowsByAcct)}}:e),r=new Set(Object.values(A.g.parties||{}).map(e=>e&&e.loan).filter(Boolean));return{...m,bank:[...m.bank,...e],bankUncat:t,loans:n,loanPaid:Ce(A.g,A.rows),loanLinked:r,bankUpTo:A.upTo,passbook:A}},[m,A]),[N,P]=l(k),[F,I]=l(dn),L=e=>{I(e);try{localStorage.setItem(un,e)}catch{}},[R,z]=y();n(()=>{document.documentElement.dataset.unit=`jacquard`},[]);let B=c(()=>{let e={};for(let t of s.items)e[t.id]=t;return{workers:rn(a.items),workerList:a.items,machines:rn(o.items),machineList:o.items,days:e,workerPay:rn(u.items),designs:rn(f.items),designList:f.items,config:i}},[a,o,s,u,f,i]),V=M.settings.startDate||le(B.days)||k,te=c(()=>({startDate:V,today:k,days:B.days,machines:B.machines,designs:B.designs,workers:B.workerList,workerPay:B.workerPay,beams:p.items,beamRates:(B.workerPay._beamRates||{}).rates||[],prices:M.prices,expenses:M.expenses,bank:M.bank,bankUncat:M.bankUncat,loanPaid:M.loanPaid,loanLinked:M.loanLinked,bankUpTo:M.bankUpTo,powerRates:M.settings.power||[],categories:M.settings.categories||{},entries:x.entries||[],loans:M.loans,loanView:F}),[V,k,B,M,x,F,p]);if(!t.ready)return d(w,{});if(!r)return d(`div`,{class:`center`,children:[d(`h2`,{style:`text-align:center`,children:`No access`}),d(`p`,{class:`muted`,style:`text-align:center`,children:`This login can't open the P&L. The master login ticks what each login may do here, in Setup › Logins.`}),d(`button`,{class:`btn alt`,onClick:()=>q.signOut(),children:`Sign out`})]});if(!E)return d(`div`,{class:`center`,children:[d(`h2`,{style:`text-align:center`,children:`Who is using this phone?`}),d(`p`,{class:`muted`,style:`text-align:center;margin-top:0`,children:`Every change from this phone will show this name.`}),d(j,{current:``,onPick:e=>(h(e),O(e))})]});let ne=[a,o,s,u,f],ie=ne.every(e=>e.ready)&&p.ready&&M.ready&&x.ready,ae=ne.find(e=>e.error)||(x.error?{error:x.error}:null),H={data:B,pd:M,book:x,input:te,today:k,start:V,toast:z,name:E,setName:e=>(h(e),O(e)),date:N,setDate:P,pick:e=>{P(e),T(`day`)},goTab:T,loanView:F,setLoanView:L,access:t,can:t.can,canChange:t.canChange,user:e,startSheet:t.master?pn():``},oe;return oe=M.error?d(fn,{ctx:H,code:String(M.error)}):ae?d(`div`,{class:`page`,children:d(`div`,{class:`card`,children:[`Can't open the salary or cashbook data (`,String(ae.error),`).`]})}):ie?d(C===`day`?nt:C===`month`?ut:C===`loans`?gt:C===`links`?Ot:Kt,{ctx:H}):d(w,{}),d(`div`,{class:`shell`,children:[d(`div`,{class:`sb-shim`}),d(`div`,{class:`top`,children:[d(`div`,{class:`apptitle`,children:`Tashi Creation · P&L`}),d(`div`,{class:`top-sub`,children:[d(`span`,{children:b(k)}),d(`span`,{children:K.mode===`local`?`Trial`:E})]})]}),oe,d(`div`,{class:`tabs`,children:ln.map(e=>d(`button`,{class:C===e.id?`on`:``,onClick:()=>T(e.id),children:[d(`span`,{class:`ic`,children:e.icon}),e.label]},e.id))}),d(Ze,{tab:C}),R]})}function hn(){let[e,t]=l(void 0);return n(()=>q.onAuth(t),[]),e===void 0?d(w,{}):e===null?d(Ne,{}):d(mn,{user:e})}k(d(hn,{}),document.getElementById(`app`)),`serviceWorker`in navigator&&navigator.serviceWorker.register(`/cashbook/sw.js`).catch(()=>{});