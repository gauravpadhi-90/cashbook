import{$t as e,A as t,C as n,Ct as r,Dt as i,E as a,Et as o,M as s,N as c,Ot as l,S as u,T as d,Yt as f,Zt as p,_ as m,_t as h,b as g,bt as _,d as v,g as y,gt as b,i as x,in as S,j as C,kt as w,l as T,m as E,n as D,nn as O,pt as k,r as A,rn as j,s as M,st as N,tn as P,u as F,w as I,wt as L,xt as ee,y as R,yt as te}from"./OneTap-BQa702XP.js";import{Dt as z}from"./beams-D8G77Xd2.js";import{a as ne,c as re,d as ie,f as B,i as ae,l as oe,m as se,n as V,o as H,p as U,r as W,s as ce,t as G,u as le}from"./fmt-CyuZ8Zwb.js";import{A as ue,a as de,c as K,d as q,f as J,g as Y,j as fe,k as pe,m as me,n as he,o as ge,p as _e,r as ve,s as ye,t as be,u as xe}from"./useAccess-DIwlO364.js";import{$ as Se,B as Ce,F as we,G as Te,I as Ee,J as De,K as Oe,L as ke,M as Ae,P as je,Q as Me,R as Ne,U as Pe,W as Fe,Z as Ie,at as Le,ct as Re,it as ze,ot as Be,q as Ve,rt as He,st as Ue,t as We,ut as Ge,z as X}from"./invoices-BpAo-edE.js";import{i as Ke,n as qe,r as Je,t as Ye}from"./desk-RTkvVGoz.js";import{a as Xe,n as Z,r as Ze,t as Qe}from"./OwnLogin-zNG-BoVT.js";function $e({ctx:e}){return e.pd.loans.length?I(`div`,{class:`seg seg3 loanseg`,role:`group`,"aria-label":`Loans in the P&L`,children:Object.entries(Ne).map(([t,n])=>I(`button`,{class:e.loanView===t?`on md`:``,onClick:()=>e.setLoanView(t),children:n},t))}):null}var et=e=>({none:`without loans`,interest:`with loan interest`,all:`with loan interest and principal`})[e]||``;function tt({ctx:e}){let{input:t,today:n,start:r,date:i,setDate:a,pd:o,goTab:s}=e,[c,u]=P(``),[d,f]=P({}),[p,m]=P(null),h=e=>f(t=>({...t,[e]:!t[e]})),g=i>=r&&i<=n?Ve(t,i):null,y=g?(i===n?[{level:`info`,text:`Today isn’t over yet: the costs are for the whole day, the meters only as far as they’re typed in.`}]:[]).concat(g.warnings):[],x=!o.settings.listStart&&!o.expenses.length?`Start your expense list in Setup: rent, fixed salaries, EMIs and the rest.`:o.settings.listStart&&o.settings.listStart!==`empty`&&!o.settings.listChecked?`Check your expense list in Setup: it was started from your old Excel.`:``;return I(`div`,{class:`page`,children:[I(`div`,{class:`daybar`,children:[I(`button`,{class:`btn small backmonth`,onClick:()=>s(`month`),children:`‹ Back to P&L by month`}),I(`div`,{class:`menubar`,children:[I(`button`,{class:`menu-btn`,disabled:i<=r,onClick:()=>a(k(i,-1)),"aria-label":`Previous day`,children:`‹`}),I(`label`,{class:`menu-date datepick`,children:[i===n?`Today · `:``,b(i),` ▾`,I(`input`,{type:`date`,value:i,min:r,max:n,onChange:e=>_(e.target.value)&&a(e.target.value),"aria-label":`Choose a day`})]}),I(`button`,{class:`menu-btn`,disabled:i>=n,onClick:()=>a(k(i,1)),"aria-label":`Next day`,children:`›`}),I(F,{id:`more`,openId:c,setOpenId:u,icon:`⋯`,align:`right`,ariaLabel:`More`,children:[I(v,{onSelect:()=>a(n),children:`📅 Go to today`}),e.can(`pnl`,`add`)&&I(v,{onSelect:()=>m({type:`bank`}),children:`🏦 Add a payment made by bank`})]})]})]}),I($e,{ctx:e}),!g&&I(`div`,{class:`card`,children:[I(`p`,{style:`margin:0`,children:[`The P&L starts on `,I(`b`,{children:l(r)}),`. Earlier days aren't counted.`]}),I(`button`,{class:`linkbtn`,onClick:()=>s(`setup`),children:`Change the start date in Setup ›`})]}),g&&I(j,{children:[I(`div`,{class:`card plcard `+(g.result<0?`loss`:`profit`),children:[I(`div`,{class:`plk`,children:[G(g.result),` `,i===n?`today so far`:`on `+l(i)]}),I(`div`,{class:`plbig`,children:V(g.result)}),I(`div`,{class:`plsub`,children:[`Earning `,I(`b`,{children:V(g.earning)}),` · Costs `,I(`b`,{children:V(g.cost)})]}),I(`div`,{class:`small muted`,children:[g.meters?g.meters+` m woven`:`Nothing woven`,o.loans.length?` · `+et(e.loanView):``]})]}),x&&I(`button`,{class:`tip tipbtn`,onClick:()=>s(`setup`),children:[I(`span`,{children:x}),I(`b`,{children:`›`})]}),y.length>0&&I(`div`,{class:`card warns`,children:y.map((e,t)=>I(`div`,{class:`wline `+e.level,children:[I(`span`,{"aria-hidden":`true`,children:e.level===`warn`?`⚠️`:`ℹ️`}),I(`span`,{children:e.text})]},t))}),I(`div`,{class:`card`,children:[I(`button`,{class:`hrow`,onClick:()=>h(`earn`),"aria-expanded":!!d.earn,children:[I(`b`,{class:`grow`,children:`Earning`}),I(`b`,{class:`in`,children:V(g.earning)}),I(`i`,{class:`caret`,children:d.earn?`▴`:`▾`})]}),d.earn&&I(`div`,{class:`items`,children:[!g.earnLines.length&&I(`div`,{class:`small muted`,children:`Nothing woven.`}),g.earnLines.map(e=>I(`div`,{class:`pline`,children:[I(`span`,{class:`grow`,children:[e.name,e.design?` · `+e.design:``,I(`small`,{children:[e.meters,` m × `,e.price===null?`no price`:`₹`+e.price]})]}),I(`b`,{children:e.price===null?`—`:V(e.amount)})]},e.machineId))]})]}),I(`div`,{class:`card`,children:[I(`div`,{class:`hrow static`,children:[I(`b`,{class:`grow`,children:`Costs`}),I(`b`,{class:`out`,children:V(g.cost)})]}),g.groups.map(t=>I(`div`,{class:`grp`,children:[I(`button`,{class:`hrow`,onClick:()=>h(t.key),"aria-expanded":!!d[t.key],children:[I(`span`,{class:`grow`,children:t.label}),I(`span`,{class:`amt`,children:V(t.total)}),I(`i`,{class:`caret`,children:d[t.key]?`▴`:`▾`})]}),d[t.key]&&I(`div`,{class:`items`,children:[t.items.map((n,r)=>I(`div`,{class:`pline`,children:[I(`span`,{class:`grow`,children:[n.name,n.note&&I(`small`,{children:n.note})]}),I(`b`,{children:V(n.amount)}),t.key===`bank`&&n.id&&!String(n.id).startsWith(`pb-`)&&e.can(`pnl`,`delete`)&&I(`button`,{class:`x mini`,"aria-label":`Remove `+n.name,onClick:()=>m({type:`unbank`,id:n.id}),children:`×`})]},r)),t.key===`bank`&&e.can(`pnl`,`add`)&&I(`button`,{class:`linkbtn`,onClick:()=>m({type:`bank`}),children:`＋ Add a payment made by bank`})]})]},t.key))]}),I(`p`,{class:`small muted hint`,children:`Tap a heading to see what's in it. Bank payments come from the passbook (Cashbook › Bank) by their category; switch categories on or off in Setup › Bank categories.`})]}),p&&p.type===`bank`&&I(nt,{ctx:e,date:i<=n?i:n,onClose:()=>m(null)}),p&&p.type===`unbank`&&I(rt,{ctx:e,id:p.id,onClose:()=>m(null)})]})}function nt({ctx:e,date:t,onClose:n}){let{toast:r,name:i,today:a,start:o}=e,[s,c]=P(t),[l,u]=P(``),[d,f]=P(``),[p,h]=P(``),[g,v]=P(!1);async function b(){if(!l.trim())return r(`Write what it was for.`);if(!(Number(d)>0))return r(`Enter the amount.`);if(!_(s)||s>a)return r(`Choose a date up to today.`);v(!0);try{await U.addBank({date:s,name:l.trim(),amount:Number(d),note:p.trim()},i),r(`Added.`),n()}catch(e){r(m(e)),v(!1)}}return I(y,{title:`Payment made by bank`,onClose:n,children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`A cost of the jacquard unit paid by bank or UPI, so it isn't in the Cashbook. It counts on its date.`}),I(`label`,{class:`f`,children:[`What for`,I(`input`,{value:l,placeholder:`Loom repair`,onInput:e=>u(e.target.value),maxLength:60})]}),I(`label`,{class:`f`,children:[`Amount ₹`,I(`input`,{type:`number`,inputMode:`decimal`,value:d,onInput:e=>f(e.target.value)})]}),I(`label`,{class:`f`,children:[`Date`,I(`input`,{type:`date`,value:s,min:o,max:a,onInput:e=>c(e.target.value)})]}),I(`label`,{class:`f`,children:[`Note (optional)`,I(`input`,{value:p,placeholder:`UPI to Patel Engineering`,onInput:e=>h(e.target.value),maxLength:80})]}),I(`button`,{class:`btn`,disabled:g,onClick:b,children:g?`Saving…`:`Add`})]})}function rt({ctx:e,id:t,onClose:n}){let{pd:r,toast:i,name:a}=e,o=r.bank.find(e=>e.id===t);return o?I(y,{title:`Remove this payment?`,onClose:n,children:[I(`p`,{style:`margin-top:0`,children:[o.name,` · `,V(Math.round(Number(o.amount)*100)),` on `,l(o.date)]}),I(`button`,{class:`btn danger`,onClick:()=>{U.removeBank(o,a).then(()=>i(`Removed.`)).catch(e=>i(m(e))),n()},children:`Remove`})]}):null}function it({ctx:e,month:t}){let{input:n,today:i,start:a,goTab:o}=e,s=r(i),[c,u]=P(t===s?Number(i.slice(8))<=15?`1`:`2`:`m`),d=ee(t),f=c===`2`?t+`-16`:t+`-01`,p=c===`1`?t+`-15`:d,m=Te(n,f,p),h=m.rows.some(e=>e.noPrice||e.noRate),g=m.from>m.to;return I(j,{children:[I(`div`,{class:`seg`,children:[I(`button`,{class:c===`1`?`on md`:``,onClick:()=>u(`1`),children:`1–15`}),I(`button`,{class:c===`2`?`on md`:``,onClick:()=>u(`2`),children:[`16–`,Number(d.slice(8))]}),I(`button`,{class:c===`m`?`on md`:``,onClick:()=>u(`m`),children:`Month`})]}),g?I(`div`,{class:`card empty`,children:[`Nothing to show for these days. The P&L starts on `,l(a),`.`]}):I(`div`,{class:`card ledger-card`,children:[I(`table`,{class:`ptable mtable`,children:[I(`thead`,{children:I(`tr`,{children:[I(`th`,{children:`Loom`}),I(`th`,{children:`Meters`}),I(`th`,{children:`Earning`}),I(`th`,{children:`Wages`}),I(`th`,{children:`Left`})]})}),I(`tbody`,{children:[m.rows.map(e=>I(`tr`,{children:[I(`td`,{children:[e.name,(e.noPrice>0||e.noRate>0)&&I(`span`,{title:`Price or wage rate missing`,children:` ⚠️`})]}),I(`td`,{children:e.meters||`–`}),I(`td`,{children:V(e.earning)}),I(`td`,{children:V(e.wages)}),I(`td`,{class:e.left<0?`out`:e.left>0?`in`:``,children:V(e.left)})]},e.machineId)),I(`tr`,{class:`tot`,children:[I(`td`,{children:`Total`}),I(`td`,{children:m.totals.meters}),I(`td`,{children:V(m.totals.earning)}),I(`td`,{children:V(m.totals.wages)}),I(`td`,{class:m.totals.left<0?`out`:`in`,children:V(m.totals.left)})]})]})]}),I(`p`,{class:`small muted`,style:`margin:8px 4px 0`,children:[l(m.from),` to `,l(m.to),`. Left = earning minus the meter wages (incentive included) and Beam pessing on that loom, before salaries, rent, electricity, loans and other costs.`]}),h&&I(`button`,{class:`linkbtn`,onClick:()=>o(`setup`),children:`⚠️ Some meters have no price or no wage rate. Set the prices in Setup ›`})]})]})}var at=`#2a78d6`,ot=`#c62f3b`;function st(e){if(e<=0)return 1e3;let t=e/3,n=10**Math.floor(Math.log10(t)),r=t/n;return(r<=1?1:r<=2?2:r<=5?5:10)*n}function ct({rows:e,month:t,picked:n,onPick:i,today:a,wide:o,billed:s}){let c=o?900:340,u=o?130:170,d=c-46-6,f=u-18-22,p=e.map(e=>e.result/100),m=Math.max(0,...p),h=Math.min(0,...p),g=st(m-h),_=Math.max(g,Math.ceil(m/g)*g),v=Math.min(0,Math.floor(h/g)*g),y=e=>18+(_-e)/(_-v||1)*f,b=[];for(let e=v;e<=_+1e-9;e+=g)b.push(e);let x=Number(ee(t).slice(8))||31,S=d/x,C=Math.max(3,Math.min(24,S-2)),w=e=>Number(e.slice(8)),T=e=>46+(w(e)-1)*S,E=r(a)===t?w(a):0,D=[];for(let e of[1,E,x,...Array.from({length:Math.floor(x/5)},(e,t)=>(t+1)*5)])e&&!D.some(t=>Math.abs(t-e)<=1)&&D.push(e);D.sort((e,t)=>e-t);let O=e.reduce((e,t)=>t.result>0&&(!e||t.result>e.result)?t:e,null),k=e.reduce((e,t)=>t.result<0&&(!e||t.result<e.result)?t:e,null),A=e=>e===0?`0`:W(e*100).replace(`₹`,``),j=(e,t)=>{let n=y(0),r=y(t),i=Math.abs(r-n);if(i<.5)return``;let a=Math.min(4,i,C/2);return t>0?`M${e},${n}V${r+a}Q${e},${r} ${e+a},${r}H${e+C-a}Q${e+C},${r} ${e+C},${r+a}V${n}Z`:`M${e},${n}V${r-a}Q${e},${r} ${e+a},${r}H${e+C-a}Q${e+C},${r} ${e+C},${r-a}V${n}Z`},M=e=>{let t=T(e.date)+S/2,n=e.result/100,r=n>=0?y(n)-5:y(n)+13;return I(`text`,{x:Math.min(c-6-14,Math.max(60,t)),y:r,class:`pval`,"text-anchor":`middle`,children:W(e.result)})};return I(`svg`,{class:`pchart`,viewBox:`0 0 ${c} ${u}`,role:`img`,"aria-label":(s?`Challans of each day at the party prices`:`Profit or loss of each day`)+(O?`, best `+W(O.result)+` on day `+w(O.date):``)+(k?`, worst `+W(k.result)+` on day `+w(k.date):``),children:[b.map(e=>I(`g`,{children:[I(`line`,{x1:46,x2:c-6,y1:y(e),y2:y(e),class:e===0?`pzero`:`pgrid`}),I(`text`,{x:40,y:y(e)+4,class:`ptick`,"text-anchor":`end`,children:A(e)})]},e)),e.map(e=>{let t=j(T(e.date)+(S-C)/2,e.result/100);return t&&I(`path`,{d:t,fill:e.result<0?ot:at,opacity:n&&n!==e.date?.45:1},e.date)}),D.map(e=>I(`text`,{x:46+(e-.5)*S,y:u-6,class:`ptick`+(e===E?` ptoday`:``),"text-anchor":`middle`,children:e},`d`+e)),O&&M(O),k&&M(k),e.map(e=>I(`rect`,{class:`phit`,x:T(e.date),y:18,width:S,height:f+22,onClick:()=>i(e.date),children:I(`title`,{children:l(e.date)+`: `+(s?`challans`:G(e.result).toLowerCase())+` `+V(Math.abs(e.result))})},`hit`+e.date))]})}function lt({ctx:e}){let{input:t,today:n,start:a,pick:o,toast:s}=e,c=r(n),[u,d]=P(()=>{let t=e.date?r(e.date):c;return t>c?c:t}),[f,p]=P(``),[m,h]=P(``),[g,_]=P(`days`),[y,x]=P(re),S=y===`bills`,C=e=>{x(e),h(``);try{localStorage.setItem(ne,e)}catch{}},w=le(S),[T,E]=P(ce),D=e=>{E(e);try{localStorage.setItem(ae,e?`1`:`0`)}catch{}},O=e.pd.loans.length>0,k=De(t,u+`-01`,ee(u)),A=!S&&T,R=ie(A),z=A&&R.rate?Ie(k,R.rate):k,B=Oe(z.totals,z.order),oe=[];for(let e=0;e<12;e++){let t=i(c,-e);ee(t)>=a&&oe.push(t)}let se=r(a),H=z.days.find(e=>e.date===m)||null,U=S&&w.ready&&!w.error?We(w.invoices,w.challans,w.prices,z.from,z.to):null,W=U?T?U.totals.total:U.totals.base:0,de=U&&{billed:W,gst:T,result:W-z.totals.cost,results:Object.fromEntries([`none`,`interest`,`all`].map(e=>[e,W-(z.totals.earning-z.totals.results[e])]))},K=U?T?U.byDateGst:U.byDate:{},q=Object.keys(K).sort().filter(e=>K[e]>0).map(e=>({date:e,result:K[e]})),J=q.find(e=>e.date===m)||null,Y=e=>{d(e),h(``)};function fe(){try{let e=z.order.filter(e=>e!==`Loan interest`&&e!==`Loan principal`),t=[];for(let n=2;n<9+e.length;n++)t.push(n);let n=z.days.map(t=>{let n={};for(let e of t.groups)n[e.label]=e.total;let r=t.earning-t.results.none;return[te(t.date),t.meters||null,t.earning/100,...e.map(e=>n[e]?n[e]/100:null),r/100,t.loan.interest/100||null,t.loan.principal/100||null,t.results.none/100,t.results.interest/100,t.results.all/100]}),r=z.totals,i=e=>({v:e,bold:!0}),a=[{name:`Days`,widths:[12,9,12,...e.map(()=>14),13,12,13,14,14,16],money:t,rows:[[`Date`,`Meters`,`Earning`,...e,`Costs without loans`,`Loan interest`,`Loan principal`,`P&L without loans`,`P&L after interest`,`P&L after interest + principal`],...n,[i(`Total`),i(r.meters),i(r.earning/100),...e.map(e=>i((r.groups[e]||0)/100)),i((r.earning-r.results.none)/100),i(r.loan.interest/100),i(r.loan.principal/100),i(r.results.none/100),i(r.results.interest/100),i(r.results.all/100)]]},{name:`Costs`,widths:[30,14],money:[1],rows:[[`Heading`,`Amount`],...e.map(e=>[e,(r.groups[e]||0)/100]),[i(`Costs without loans`),i((r.earning-r.results.none)/100)],[`Loan interest`,r.loan.interest/100],[`Loan principal`,r.loan.principal/100],[],[`Earning`,r.earning/100],[i(`P&L without loans`),i(r.results.none/100)],[i(`P&L after interest`),i(r.results.interest/100)],[i(`P&L after interest + principal`),i(r.results.all/100)]]}];U&&a.push({name:`Bills`,widths:[12,12,26,9,14,12,14],money:[4,5,6],rows:[[`Date`,`Bill no.`,`Party`,`Sarees`,`Before GST`,`GST`,`Total`],...[...U.bills,...U.notBilled].map(e=>[e.date?te(e.date):``,e.billed?e.no:`Not billed`,e.party,e.sarees,e.base/100,e.gst/100,e.total/100]),[i(`Total`),``,``,i(U.totals.sarees),i(U.totals.base/100),i(U.totals.gst/100),i(U.totals.total/100)],[],[`Costs`,``,``,``,z.totals.cost/100],[`Challans of `+L(u)+`, billed or not, at the party prices`],[i(`P&L by bills`),``,``,``,i(de.result/100)]]}),M(ue(a),`P&L `+L(u)+(S?` by bills`:``)+(T?` with GST`:``)+`.xlsx`,pe)}catch{s(`Could not make the Excel file.`)}}return I(`div`,{class:`page monthpage dwide`,children:[I(`div`,{class:`menubar`,children:[I(`button`,{class:`menu-btn`,disabled:u<=se,onClick:()=>Y(i(u,-1)),"aria-label":`Previous month`,children:`‹`}),I(F,{id:`month`,openId:f,setOpenId:p,label:L(u),ariaLabel:`Month`,children:oe.map(e=>I(v,{checked:e===u,onSelect:()=>Y(e),children:[L(e),e===c?` (this month)`:``]},e))}),I(`button`,{class:`menu-btn`,disabled:u>=c,onClick:()=>Y(i(u,1)),"aria-label":`Next month`,children:`›`}),I(`div`,{class:`kindsw`,role:`group`,"aria-label":`Earning worked out from`,children:[I(`button`,{class:S?``:`on`,"aria-pressed":!S,onClick:()=>C(`woven`),children:`Woven`}),I(`button`,{class:S?`on`:``,"aria-pressed":S,onClick:()=>C(`bills`),children:`Bills`})]}),I(`label`,{class:`gsttick`+(T?` on`:``),children:[I(`input`,{type:`checkbox`,checked:T,onChange:e=>D(e.currentTarget.checked)}),`GST`]}),I(`span`,{class:`grow`}),I(F,{id:`more`,openId:f,setOpenId:p,icon:`⋯`,align:`right`,ariaLabel:`More`,children:I(v,{onSelect:fe,children:[`⬇️ Download Excel (`,L(u),`)`]})})]}),S&&I(ut,{ctx:e,month:u,r:z,billData:w,bl:U,bt:de,bars:q,picked:m,pickedBill:J,setPicked:h,hasLoans:O}),!S&&I(`div`,{class:`seg`,children:[I(`button`,{class:g===`days`?`on md`:``,onClick:()=>_(`days`),children:`Days`}),I(`button`,{class:g===`machines`?`on md`:``,onClick:()=>_(`machines`),children:`Machines`})]}),!S&&g===`machines`&&I(it,{ctx:e,month:u},u),!S&&g===`days`&&I($e,{ctx:e}),A&&R.ready&&!R.rate&&I(`div`,{class:`card warnbox`,children:R.error?`This login can't read the GST %, so this is shown without GST.`:`No GST % is set yet, so this is shown without GST. Set it in Salary › Challan › ⋯ › Party prices.`}),!S&&g===`days`&&!z.days.length&&I(`div`,{class:`card empty`,children:[`No days to show in `,L(u),`. The P&L starts on `,l(a),`.`]}),!S&&g===`days`&&z.days.length>0&&I(j,{children:I(`div`,{class:`mlayout`,children:[I(`div`,{class:`card plcard msum `+(z.totals.result<0?`loss`:`profit`),children:[I(`div`,{class:`plk`,children:[G(z.totals.result),` in `,L(u),u===c?` so far`:``]}),I(`div`,{class:`plbig`,children:V(z.totals.result)}),I(`div`,{class:`plsub`,children:[`Earning `,I(`b`,{children:V(z.totals.earning)}),` · Costs `,I(`b`,{children:V(z.totals.cost)})]}),I(`div`,{class:`small muted`,children:[l(z.from),` to `,l(z.to),` · `,z.totals.meters,` m woven`,z.totals.gst?` · with GST `+V(z.totals.gst):``,O?` · `+et(e.loanView):``]}),O&&I(`div`,{class:`three`,children:[[`none`,`Without loans`],[`interest`,`After interest`],[`all`,`After interest + principal`]].map(([t,n])=>I(`button`,{class:`tw`+(e.loanView===t?` on`:``),onClick:()=>e.setLoanView(t),children:[I(`span`,{children:n}),I(`b`,{class:z.totals.results[t]<0?`out`:`in`,children:V(z.totals.results[t])})]},t))})]}),I(`div`,{class:`card pchartcard mchart`,children:[I(`div`,{class:`phead`,children:H?I(j,{children:[I(`span`,{class:`grow`,children:[b(H.date),`: `,G(H.result).toLowerCase(),` `,I(`b`,{children:V(Math.abs(H.result))})]}),I(`button`,{class:`linkbtn`,onClick:()=>o(H.date),children:`Open day ›`})]}):I(`span`,{class:`grow muted`,children:`Each day's profit or loss. Tap a bar.`})}),I(ct,{rows:z.days,month:r(z.from),picked:m,onPick:e=>h(e===m?``:e),today:n,wide:Je}),I(`div`,{class:`pkey`,children:[I(`span`,{children:[I(`i`,{style:{background:at}}),`Profit`]}),I(`span`,{children:[I(`i`,{style:{background:ot}}),`Loss`]})]})]}),I(`div`,{class:`card mcosts`,children:[I(`h2`,{children:`Costs by heading`}),z.order.map(e=>I(`div`,{class:`pl`,children:[I(`span`,{children:e}),I(`b`,{children:V(z.totals.groups[e])})]},e)),I(`div`,{class:`pl ptotal`,children:[I(`span`,{children:`Total costs`}),I(`b`,{children:V(z.totals.cost)})]})]}),B&&I(`div`,{class:`card mpm`,children:[I(`h2`,{children:`Per meter woven`}),I(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The month's money ÷ `,B.meters,` m woven.`]}),I(`div`,{class:`pl`,children:[I(`span`,{children:`Earning a meter`}),I(`b`,{children:N(B.earning)})]}),B.headings.map(e=>I(`div`,{class:`pl small`,children:[I(`span`,{class:`muted`,children:[`· `,e.label]}),I(`span`,{children:N(e.amount)})]},e.label)),I(`div`,{class:`pl`,children:[I(`span`,{children:`Cost a meter`}),I(`b`,{children:N(B.cost)})]}),I(`div`,{class:`pl ptotal`,children:[I(`span`,{children:B.result<0?`Loss a meter`:`Profit a meter`}),I(`b`,{class:B.result<0?`out`:`in`,children:N(Math.abs(B.result))})]})]}),I(`div`,{class:`card ledger-card mdays`,children:[I(`table`,{class:`ptable`,children:[I(`thead`,{children:I(`tr`,{children:[I(`th`,{children:`Date`}),I(`th`,{children:`Earning`}),I(`th`,{children:`Costs`}),I(`th`,{children:`P&L`}),I(`th`,{children:`So far`})]})}),I(`tbody`,{children:z.days.slice().reverse().map(e=>I(`tr`,{class:e.date===n?`today`:``,onClick:()=>o(e.date),children:[I(`td`,{children:Number(e.date.slice(8))}),I(`td`,{children:V(e.earning)}),I(`td`,{children:V(e.cost)}),I(`td`,{class:e.result<0?`out`:`in`,children:V(e.result)}),I(`td`,{class:e.running<0?`out`:`in`,children:V(e.running)})]},e.date))})]}),I(`p`,{class:`small muted`,style:`margin:8px 4px 0`,children:`Newest first. Tap a day to see its details.`})]})]})})]})}function ut({ctx:e,month:t,r:n,billData:i,bl:a,bt:o,bars:s,picked:c,pickedBill:u,setPicked:d,hasLoans:f}){let{today:p}=e,m=r(p);if(!i.ready)return I(`div`,{class:`card empty`,children:`Reading the bills…`});if(i.error)return I(`div`,{class:`card warnbox`,children:[I(`b`,{children:`This login can't read the bills.`}),I(`p`,{class:`small`,style:`margin:6px 0 0`,children:`Open the P&L with the master login, or give this login the Invoices tick in Logins.`})]});if(!n.days.length)return I(`div`,{class:`card empty`,children:[`No days to show in `,L(t),`. The P&L starts on `,l(e.start),`.`]});let h=a.totals,g=e=>N(Math.round(e/h.sarees));return I(j,{children:[I($e,{ctx:e}),h.missing>0&&I(`div`,{class:`card warnbox`,children:I(`p`,{style:`margin:0`,children:[`⚠ `,h.missing===1?`1 challan`:h.missing+` challans`,` this month `,h.missing===1?`has`:`have`,` no quality or party price, so the sales are too low. Add the price in Salary › Challan › ⋯ › Party prices.`]})}),I(`div`,{class:`mlayout`,children:[I(`div`,{class:`card plcard msum `+(o.result<0?`loss`:`profit`),children:[I(`div`,{class:`plk`,children:[G(o.result),` in `,L(t),t===m?` so far`:``,` · by bills`]}),I(`div`,{class:`plbig`,children:V(o.result)}),I(`div`,{class:`plsub`,children:[`Sales `,I(`b`,{children:V(o.billed)}),` · Costs `,I(`b`,{children:V(n.totals.cost)})]}),I(`div`,{class:`small muted`,children:[h.challans===1?`1 challan`:h.challans+` challans`,` · `,h.sarees,` sarees · `,o.gst?`with GST`:`before GST`,f?` · `+et(e.loanView):``]}),f&&I(`div`,{class:`three`,children:[[`none`,`Without loans`],[`interest`,`After interest`],[`all`,`After interest + principal`]].map(([t,n])=>I(`button`,{class:`tw`+(e.loanView===t?` on`:``),onClick:()=>e.setLoanView(t),children:[I(`span`,{children:n}),I(`b`,{class:o.results[t]<0?`out`:`in`,children:V(o.results[t])})]},t))})]}),I(`div`,{class:`card pchartcard mchart`,children:[I(`div`,{class:`phead`,children:u?I(`span`,{class:`grow`,children:[b(u.date),`: challans `,I(`b`,{children:V(u.result)})]}):I(`span`,{class:`grow muted`,children:s.length?`Each day's challans at the party prices, `+(o.gst?`with GST`:`before GST`)+`. Tap a bar.`:`No challans in `+L(t)+(t===m?` yet.`:`.`)})}),I(ct,{rows:s,month:t,picked:c,onPick:e=>d(e===c?``:e),today:p,wide:Je,billed:!0}),I(`div`,{class:`pkey`,children:I(`span`,{children:[I(`i`,{style:{background:at}}),`Challans`]})})]}),I(`div`,{class:`card mcosts`,children:[I(`h2`,{children:`Costs by heading`}),n.order.map(e=>I(`div`,{class:`pl`,children:[I(`span`,{children:e}),I(`b`,{children:V(n.totals.groups[e])})]},e)),I(`div`,{class:`pl ptotal`,children:[I(`span`,{children:`Total costs`}),I(`b`,{children:V(n.totals.cost)})]})]}),h.sarees>0&&I(`div`,{class:`card mpm`,children:[I(`h2`,{children:`Per saree`}),I(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The month's money ÷ `,h.sarees,` sarees on challans.`]}),I(`div`,{class:`pl`,children:[I(`span`,{children:`Sales a saree`}),I(`b`,{children:g(o.billed)})]}),I(`div`,{class:`pl`,children:[I(`span`,{children:`Cost a saree`}),I(`b`,{children:g(n.totals.cost)})]}),I(`div`,{class:`pl ptotal`,children:[I(`span`,{children:o.result<0?`Loss a saree`:`Profit a saree`}),I(`b`,{class:o.result<0?`out`:`in`,children:g(Math.abs(o.result))})]})]}),I(`div`,{class:`card ledger-card mdays`,children:a.bills.length||a.notBilled.length?I(j,{children:[I(`table`,{class:`ptable btable`,children:[I(`thead`,{children:I(`tr`,{children:[I(`th`,{children:`Date`}),I(`th`,{children:`Bill no.`}),I(`th`,{children:`Party`}),I(`th`,{children:`Sarees`}),I(`th`,{children:`Amount`})]})}),I(`tbody`,{children:[...a.notBilled,...a.bills.slice().reverse()].map(e=>I(`tr`,{children:[I(`td`,{children:e.date?l(e.date):``}),I(`td`,{children:e.billed?e.no+(e.part?` *`:``):I(`span`,{class:`muted`,children:`Not billed`})}),I(`td`,{class:`bparty`,children:e.party}),I(`td`,{children:e.sarees}),I(`td`,{children:[e.missing?`⚠ `:``,V(o.gst?e.total:e.base)]})]},e.id))}),I(`tfoot`,{children:I(`tr`,{children:[I(`td`,{colSpan:3,children:`Total`}),I(`td`,{children:h.sarees}),I(`td`,{children:V(o.gst?h.total:h.base)})]})})]}),I(`p`,{class:`small muted`,style:`margin:8px 4px 0`,children:[`Every challan of `,L(t),`, billed or not, at the party prices, `,o.gst?`with GST`:`before GST`,` (GST `,V(h.gst),`). Bills newest first.`,a.bills.some(e=>e.part)?` * The bill also holds challans of another month; only this month's part is here.`:``]})]}):I(`p`,{class:`muted`,style:`margin:4px`,children:[`No challans in `,L(t),t===m?` yet`:``,`.`]})})]})]})}var dt=[`emi`,`card`,`cc`,`gold`,`hand`],Q=e=>Number(String(e??``).replace(/,/g,``).trim()),ft=e=>e===`month`?`% a month`:`% a year`,pt=(e,t)=>{let n=t&&t.rateNow;if(e.type===`card`){let t=n||{rate:Number(e.rate)||0,unit:e.rateUnit},r=Be(e);return t.rate+ft(t.unit)+` + `+r+`% GST = `+Ge(t.rate,t.unit,r)+`% a year`}return e.type===`emi`&&n?n.rate+`% a year`:Number(e.rate)?e.rateUnit===`month`?`₹`+e.rate+` per ₹100 a month`:e.rate+`% a year`:e.type===`hand`?`No interest`:``},mt={"Gold loan due":`due`,"Gold loan overdue":`overdue`},ht=e=>e.kind===`emi`||e.kind===`cc`?e.balance:e.toClear;function gt({ctx:e}){let{pd:t,today:n}=e,[r,i]=P(null),a=t.loans,o=a.map(e=>Re(e,n)),s=[],c=[];a.forEach((e,t)=>(Ue(e,o[t])?c:s).push(t));let u=s.reduce((e,t)=>e+ht(o[t]),0),d=ze(s.map(e=>a[e]),s.map(e=>o[e]),n,30),f=d.reduce((e,t)=>e+t.amount,0),p=t.expenses.some(e=>e.heading===`EMI`&&X(e.history,n)),m=s.filter(e=>o[e].tooSmall).map(e=>a[e].name),h=r&&r.type===`loan`?a.find(e=>e.id===r.id):null;return I(`div`,{class:`page`,children:[I(`div`,{class:`menubar`,children:[I(`span`,{class:`menu-title`,children:`🏦 Loans`}),I(`span`,{class:`grow`}),e.can(`pnl`,`add`)&&I(`button`,{class:`menu-btn add`,"aria-label":`Add a loan`,onClick:()=>i({type:`add`}),children:`＋`})]}),!a.length&&I(`div`,{class:`card`,children:[I(`h2`,{children:`No loans yet`}),I(`p`,{class:`small muted`,style:`margin-top:-4px`,children:`Add each loan of the jacquard unit once: EMI loans, CC or OD, gold loans and hand loans. The P&L then shows the month without loans, with their interest, or with interest and principal.`}),e.can(`pnl`,`add`)&&I(`button`,{class:`btn`,onClick:()=>i({type:`add`}),children:`＋ Add a loan`})]}),a.length>0&&I(`div`,{class:`card owecard`,children:[I(`div`,{class:`plk`,children:`You owe`}),I(`div`,{class:`plbig`,children:V(u)}),I(`div`,{class:`plsub`,children:[`Keep aside for the next 30 days: `,I(`b`,{children:V(f)})]}),d.slice(0,6).map((e,t)=>I(`div`,{class:`pl`,children:[I(`span`,{children:[l(e.date),` · `,e.loan.name,I(`small`,{class:e.what===`EMI`?`muted`:`out`,children:[` `,e.gst?`EMI + GST`:mt[e.what]||e.what]})]}),I(`b`,{children:V(e.amount)})]},t)),d.length>6&&I(`div`,{class:`small muted`,children:[`and `,d.length-6,` more`]})]}),(p||m.length>0)&&I(`div`,{class:`card warns`,children:[p&&I(`div`,{class:`wline warn`,children:[I(`span`,{children:`⚠️`}),I(`span`,{children:`The expense list still has EMIs. Delete them in Setup › Expense list, or they count twice.`})]}),m.map(e=>I(`div`,{class:`wline warn`,children:[I(`span`,{children:`⚠️`}),I(`span`,{children:[`The EMI of `,e,` is less than its monthly interest, so it never repays. Check the EMI and the rate.`]})]},e))]}),dt.map(e=>{let t=s.filter(t=>a[t].type===e);return t.length?I(`div`,{children:[I(`h3`,{class:`h3 lh`,children:He[e]}),t.map(e=>I(_t,{loan:a[e],f:o[e],onOpen:()=>i({type:`loan`,id:a[e].id})},a[e].id))]},e):null}),c.length>0&&I(`details`,{class:`closedlist`,children:[I(`summary`,{children:[`Closed loans (`,c.length,`)`]}),c.map(e=>I(_t,{loan:a[e],f:o[e],onOpen:()=>i({type:`loan`,id:a[e].id})},a[e].id))]}),a.length>0&&I(`p`,{class:`small muted hint`,children:`Tap a loan for every EMI or entry, and to add a payment, the bank's outstanding or a change.`}),r&&r.type===`add`&&I(bt,{ctx:e,onClose:()=>i(null)}),h&&I(St,{ctx:e,loan:h,onClose:()=>i(null)},h.id)]})}function _t({loan:e,f:t,onOpen:n}){let r=V(ht(t)),i=``;return t.kind===`emi`?i=t.next?`Next EMI `+V(t.next.amount)+(t.next.gst?` + GST `+V(t.next.gst):``)+` on `+l(t.next.date)+` · `+t.emisLeft+` left`:`No EMIs left`:t.kind===`cc`?(r=V(t.balance)+` used`,i=(t.limit?`of `+V(t.limit)+` limit · `:``)+(t.usedOn?`as of `+l(t.usedOn):`amount used not typed yet`)):i=t.kind===`gold`?`to release`+(e.due?` · due `+l(e.due):``)+(e.grams?` · `+e.grams+` g`:``):(t.interestDue?`with `+V(t.interestDue)+` interest · `:``)+`since `+l(e.date),I(`button`,{class:`loancard`,onClick:n,children:[I(`div`,{class:`lc-top`,children:[I(`b`,{class:`grow`,children:e.name}),I(`span`,{class:`small muted`,children:e.lender})]}),I(`div`,{class:`lc-main`,children:r}),I(`div`,{class:`small muted`,children:i}),I(`div`,{class:`lc-foot small`,children:[I(`span`,{class:`muted`,children:pt(e,t)}),t.kind===`emi`&&t.overdue.length>0&&I(`span`,{class:`chip bad`,children:`EMI not paid`}),e.closed&&I(`span`,{class:`chip`,children:[`Closed `,l(e.closed)]})]})]})}var vt={emi:[`name`,`lender`,`balance`,`asOf`,`rate`,`emi`,`next`,`left`],card:[`name`,`lender`,`balance`,`asOf`,`rate`,`rateUnit`,`emi`,`next`,`left`,`gst`],cc:[`name`,`lender`,`limit`,`rate`],gold:[`name`,`lender`,`amount`,`rate`,`date`,`due`,`grams`],hand:[`name`,`lender`,`amount`,`rate`,`rateUnit`,`date`]},yt=new Set([`balance`,`rate`,`emi`,`left`,`limit`,`amount`,`grams`,`gst`]);function bt({ctx:e,loan:t,onClose:n,onBack:r}){let{today:i,toast:a,name:o}=e,s=!t,[c,l]=P(t?t.type:`emi`),[u,d]=P(()=>{let e={name:``,lender:``,balance:``,asOf:i,rate:``,emi:``,next:``,left:``,limit:``,amount:``,date:i,due:``,grams:``,rateUnit:`month`,gst:`18`};if(t)for(let n of Object.keys(e))t[n]!=null&&(e[n]=String(t[n]));return e}),[f,p]=P(!1),h=e=>t=>d(n=>({...n,[e]:t.target.value})),g=(e,t,n={})=>I(`label`,{class:`f`,children:[t,I(`input`,{value:u[e],onInput:h(e),...n})]}),v={type:`number`,inputMode:`decimal`};function b(){if(!u.name.trim())return`Enter a name for the loan.`;if(c===`emi`||c===`card`){if(!(Q(u.balance)>0))return`Enter the balance now (for a new loan, the loan amount).`;if(!_(u.asOf))return`Choose the date of that balance.`;if(!(Q(u.rate)>=0)||u.rate===``)return`Enter the interest rate.`;if(!(Q(u.emi)>0))return`Enter the EMI.`;if(!_(u.next)||u.next<u.asOf)return`Choose the next EMI date (after the balance date).`;if(u.left!==``&&!(Q(u.left)>0))return`EMIs left must be a number, or leave it empty.`;if(c===`card`&&(u.gst===``||!(Q(u.gst)>=0)||Q(u.gst)>50))return`Check the GST % (18 on card loans).`}else if(c===`cc`){if(u.limit!==``&&!(Q(u.limit)>=0))return`Check the limit.`}else{if(!(Q(u.amount)>0))return`Enter the amount taken.`;if(u.rate!==``&&!(Q(u.rate)>=0))return`Check the interest.`;if(!_(u.date))return`Choose the date taken.`;if(c===`gold`&&u.due&&!_(u.due))return`Check the due date.`}return``}async function x(){let e=b();if(e)return a(e);let i={type:c};for(let e of vt[c])e===`rateUnit`?i.rateUnit=u.rateUnit:yt.has(e)?u[e]!==``&&(i[e]=Q(u[e])):u[e]&&(i[e]=String(u[e]).trim());(c===`gold`||c===`hand`)&&i.rate===void 0&&(i.rate=0),p(!0);try{s?await U.addLoan(i,o):await U.editLoan(t,i,o),a(s?`Loan added.`:`Saved.`),(r||n)()}catch(e){a(m(e)),p(!1)}}let S={emi:`HDFC loom loan`,card:`HDFC card loan`,cc:`TMB OD`,gold:`Gold loan`,hand:`Uncle`}[c],C=Q(u.rate)*(c===`card`&&u.rateUnit===`month`?12:1),w=c!==`card`||!(Q(u.rate)>0)?``:u.rateUnit===`year`&&Q(u.rate)<4?`That looks like a rate a month. If the statement says a month, tap % a month.`:u.rateUnit===`month`&&Q(u.rate)>4?`That looks like a rate a year. If the statement says a year, tap % a year.`:``;return I(y,{title:s?`Add a loan`:`Opening details · `+t.name,onClose:n,children:[s&&I(`div`,{class:`seg segwrap`,children:dt.map(e=>I(`button`,{class:c===e?`on md`:``,onClick:()=>l(e),children:He[e]},e))}),g(`name`,`Name`,{placeholder:S,maxLength:40}),g(`lender`,c===`hand`?`From whom`:c===`card`?`Card (bank)`:`Bank or company`,{maxLength:40}),(c===`emi`||c===`card`)&&I(j,{children:[I(`p`,{class:`small muted`,style:`margin:-4px 0 10px`,children:c===`card`?`From the card statement or the bank app: the loan's balance (without GST) and its date. For a new loan, the balance is the loan amount and its date the day you got it.`:`From the bank app or the loan statement. For a new loan, the balance is the loan amount and its date the day you got it.`}),g(`balance`,`Balance now ₹`,v),g(`asOf`,`Balance as of`,{type:`date`,max:i}),c===`card`&&I(`div`,{class:`seg`,children:[I(`button`,{class:u.rateUnit===`month`?`on md`:``,onClick:()=>d(e=>({...e,rateUnit:`month`})),children:`% a month`}),I(`button`,{class:u.rateUnit===`year`?`on md`:``,onClick:()=>d(e=>({...e,rateUnit:`year`})),children:`% a year`})]}),g(`rate`,c===`card`?`Interest `+ft(u.rateUnit):`Interest % a year`,v),w&&I(`p`,{class:`small out`,style:`margin:-6px 0 10px`,children:w}),g(`emi`,c===`card`?`EMI ₹ (without GST)`:`EMI ₹`,v),g(`next`,c===`card`?`Next EMI due date (on the card bill)`:`Next EMI date`,{type:`date`}),g(`left`,`EMIs left (optional)`,{type:`number`,inputMode:`numeric`}),!u.emi&&Q(u.balance)>0&&Q(u.left)>0&&u.rate!==``&&I(`button`,{class:`linkbtn`,onClick:()=>d(e=>({...e,emi:String(Le(Q(u.balance),C,Q(u.left)))})),children:`Work out the EMI from the balance, rate and EMIs left`}),c===`card`&&g(`gst`,`GST on the interest %`,v),I(`p`,{class:`small muted`,children:c===`card`?`The card bill adds this GST to each EMI’s interest. The app adds it too, keeps it aside with the EMI and counts it with the interest. Pay the full card bill each month: a part payment brings card interest the app doesn’t count.`:`The bank takes each EMI on its date, so the app counts it as paid by itself. If one bounces, mark it not paid.`})]}),c===`cc`&&I(j,{children:[g(`limit`,`Limit ₹`,v),g(`rate`,`Interest % a year (for reference)`,v),I(`p`,{class:`small muted`,children:`You type the amount used and each month's interest from the bank statement, in the loan's page.`})]}),(c===`gold`||c===`hand`)&&I(j,{children:[g(`amount`,`Amount taken ₹`,v),g(`date`,`Date taken`,{type:`date`,max:i}),c===`hand`&&I(`div`,{class:`seg`,children:[I(`button`,{class:u.rateUnit===`month`?`on md`:``,onClick:()=>d(e=>({...e,rateUnit:`month`})),children:`₹ per ₹100 a month`}),I(`button`,{class:u.rateUnit===`year`?`on md`:``,onClick:()=>d(e=>({...e,rateUnit:`year`})),children:`% a year`})]}),g(`rate`,c===`hand`?u.rateUnit===`month`?`Interest ₹ per ₹100 a month (0 if none)`:`Interest % a year (0 if none)`:`Interest % a year`,v),c===`gold`&&g(`due`,`Due date`,{type:`date`}),c===`gold`&&g(`grams`,`Gold (grams)`,v)]}),I(`button`,{class:`btn`,disabled:f,onClick:x,children:f?`Saving…`:s?`Add the loan`:`Save`}),r&&I(`button`,{class:`linkbtn`,style:`display:block`,onClick:r,children:`‹ Back`})]})}var xt={outstanding:`Bank outstanding`,part:`Part payment`,rate:`Rate change`,bounce:`EMI not paid`,late:`Paid late`,used:`Amount used`,interest:`Month's interest`,pay:`Payment`,more:`Took more`};function St({ctx:e,loan:t,onClose:n}){let{today:r,toast:i,name:a}=e,o=e.can(`pnl`,`add`),s=e.can(`pnl`,`edit`),c=e.can(`pnl`,`delete`),u=Re(t,r),[d,f]=P(null),[p,h]=P(``),[g,_]=P(!1);if(d===`edit`)return I(bt,{ctx:e,loan:t,onClose:n,onBack:()=>f(null)});if(d)return I(wt,{ctx:e,loan:t,f:u,kind:d,onClose:n,onBack:()=>f(null)});let v=Object.entries(t.events||{}).map(([e,t])=>({id:e,...t})),b=e.pd.loanLinked&&e.pd.loanLinked.has(t.id),x=n=>!b||n.kind!==`emi`||n.future||!e.pd.bankUpTo||n.date>e.pd.bankUpTo?null:Se((e.pd.loanPaid||{})[t.id],n.date,n.amount+(n.gst||0))?I(`small`,{class:`in`,children:`✓ seen in the bank`}):I(`small`,{class:`out`,children:`⚠️ not seen in the bank`}),S=(e,t)=>v.find(n=>n.type===e&&n.date===t),C=e=>{if(p!==e)return h(e);h(``),U.removeLoanEvent(t,e,a).then(()=>i(`Removed.`)).catch(e=>i(m(e)))},w=e=>e&&c?I(`button`,{class:`x mini`+(p===e?` sure`:``),"aria-label":`Remove this entry`,onClick:()=>C(e),children:p===e?`Remove?`:`×`}):null,T,E,D;if(u.kind===`emi`){let e=u.rows.filter(e=>e.kind===`rate`&&e.date<=r).slice(-1)[0];T=I(`div`,{class:`grid2 lnums`,children:[I(`div`,{children:[I(`div`,{class:`k`,children:`Balance today`}),I(`div`,{class:`v`,children:V(u.balance)})]}),I(`div`,{children:[I(`div`,{class:`k`,children:`Next EMI`}),I(`div`,{class:`v`,children:u.next?V(u.next.amount):`—`}),I(`div`,{class:`small muted`,children:u.next?(u.next.gst?`+ GST `+V(u.next.gst)+` · `:``)+l(u.next.date):``})]}),I(`div`,{children:[I(`div`,{class:`k`,children:`EMIs left`}),I(`div`,{class:`v`,children:u.emisLeft}),I(`div`,{class:`small muted`,children:u.end?`last `+l(u.end)+` `+u.end.slice(0,4):``})]}),I(`div`,{children:[I(`div`,{class:`k`,children:`Rate · EMI`}),I(`div`,{class:`v small2`,children:u.rateNow.rate+(u.rateNow.unit===`month`?`% a month`:`%`)+` · `+V(e?e.emi:Math.round(Q(t.emi)*100))})]})]}),E=o&&I(`div`,{class:`actgrid`,children:[I(`button`,{class:`btn small`,onClick:()=>f(`outstanding`),children:`Update outstanding`}),I(`button`,{class:`btn small alt`,onClick:()=>f(`part`),children:`Part payment`}),I(`button`,{class:`btn small alt`,onClick:()=>f(`rate`),children:`Rate change`}),I(`button`,{class:`btn small alt`,onClick:()=>f(`bounce`),children:`An EMI not paid`})]});let n=u.rows.filter(e=>!e.future).reverse(),i=u.rows.filter(e=>e.future),a=(e,t)=>{let n,r=null,i=null,a=null;if(e.kind===`emi`)n=(e.future?`EMI`:`EMI ✓`)+` · interest `+V(e.interest)+(e.gst?` + GST `+V(e.gst):``)+` · principal `+V(e.principal);else if(e.kind===`bounce`){n=`EMI not paid`;let t=S(`bounce`,e.date);i=t&&t.id,!e.paid&&o?a=I(`button`,{class:`linkbtn`,onClick:()=>f(`late:`+e.date),children:`Mark paid`}):n+=` · paid later`}else if(e.kind===`late`){n=`Paid late (EMI of `+l(e.for)+`) · interest `+V(e.interest)+(e.gst?` + GST `+V(e.gst):``);let t=v.find(t=>t.type===`late`&&t.date===e.date&&t.emi===e.for);i=t&&t.id}else if(e.kind===`part`)n=`Part payment`,i=e.id;else if(e.kind===`adjust`)n=`Bank outstanding`,r=(e.interest>=0?`+`:``)+V(e.interest)+` into `+L(e.month)+` interest`,i=e.id;else if(e.kind===`rate`){n=`Rate `+e.rate+(e.unit===`month`?`% a month`:`%`)+` · EMI `+V(e.emi);let t=S(`rate`,e.date);i=t&&t.id}let s=e.kind===`adjust`?V(e.balance):e.kind===`rate`?``:V(e.amount+(e.gst||0));return I(`div`,{class:`evrow`+(e.future?` fut`:``)+(e.kind===`bounce`&&!e.paid?` bad`:``),children:[I(`span`,{class:`evd`,children:l(e.date)}),I(`span`,{class:`grow`,children:[n,r?I(`small`,{children:r}):e.kind!==`rate`&&I(`small`,{children:[`left `,V(e.balance)]}),a,x(e)]}),I(`b`,{children:s}),w(i)]},t)};D=I(j,{children:[I(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Coming`}),I(`div`,{class:`card evcard`,children:[!i.length&&I(`div`,{class:`empty`,children:`No EMIs left.`}),(g?i:i.slice(0,6)).map(a),!g&&i.length>6&&I(`button`,{class:`linkbtn`,onClick:()=>_(!0),children:[`Show all `,i.length]})]}),I(`h3`,{class:`h3`,children:`Done`}),I(`div`,{class:`card evcard`,children:[!n.length&&I(`div`,{class:`empty`,children:[`Nothing yet. The first EMI is on `,l(t.next),`.`]}),n.map(a)]})]})}else if(u.kind===`cc`){let e=Object.keys(u.interest).sort().reverse().slice(0,3);T=I(`div`,{class:`grid2 lnums`,children:[I(`div`,{children:[I(`div`,{class:`k`,children:`Used`}),I(`div`,{class:`v`,children:V(u.balance)}),I(`div`,{class:`small muted`,children:u.usedOn?`as of `+l(u.usedOn):`not typed yet`})]}),I(`div`,{children:[I(`div`,{class:`k`,children:`Limit · free`}),I(`div`,{class:`v small2`,children:u.limit?V(u.limit)+` · `+V(Math.max(0,u.limit-u.balance)):`—`})]}),e.map(e=>I(`div`,{children:[I(`div`,{class:`k`,children:[`Interest `,L(e)]}),I(`div`,{class:`v small2`,children:V(u.interest[e])})]},e))]}),E=o&&I(`div`,{class:`actgrid`,children:[I(`button`,{class:`btn small`,onClick:()=>f(`used`),children:`Amount used`}),I(`button`,{class:`btn small alt`,onClick:()=>f(`interest`),children:`Month's interest`})]}),D=I(Ct,{events:v.filter(e=>e.type===`used`||e.type===`interest`),x:w})}else T=I(`div`,{class:`grid2 lnums`,children:[I(`div`,{children:[I(`div`,{class:`k`,children:`Still owed`}),I(`div`,{class:`v`,children:V(u.balance)})]}),I(`div`,{children:[I(`div`,{class:`k`,children:t.type===`gold`?`To release`:`To clear`}),I(`div`,{class:`v`,children:V(u.toClear)}),I(`div`,{class:`small muted`,children:t.type===`gold`&&t.due?`due `+l(t.due):``})]}),I(`div`,{children:[I(`div`,{class:`k`,children:`Interest so far`}),I(`div`,{class:`v small2`,children:V(u.accrued)}),I(`div`,{class:`small muted`,children:[`paid `,V(u.paidInterest)]})]}),I(`div`,{children:[I(`div`,{class:`k`,children:`Interest due`}),I(`div`,{class:`v small2`,children:V(u.interestDue)}),I(`div`,{class:`small muted`,children:pt(t)})]})]}),E=o&&I(`div`,{class:`actgrid`,children:[I(`button`,{class:`btn small`,onClick:()=>f(`pay`),children:`Payment`}),I(`button`,{class:`btn small alt`,onClick:()=>f(`more`),children:`Took more`})]}),D=I(Ct,{events:v.filter(e=>e.type===`pay`||e.type===`more`),x:w});return I(y,{title:t.name,onClose:n,children:[I(`p`,{class:`small muted`,style:`margin-top:-6px`,children:[He[t.type],t.lender?` · `+t.lender:``,pt(t,u)?` · `+pt(t,u):``]}),s&&I(`button`,{class:`btn small alt editdetails`,onClick:()=>f(`edit`),children:`✏️ Edit opening details`}),T,E,D,s&&I(`div`,{class:`actgrid`,style:`margin-top:12px`,children:t.closed?I(`button`,{class:`btn small alt`,onClick:()=>U.reopenLoan(t,a).then(()=>i(`Open again.`)).catch(e=>i(m(e))),children:`Open again`}):I(`button`,{class:`btn small alt`,onClick:()=>f(`close`),children:`Close the loan`})}),c?p===`loan`?I(`div`,{class:`checkcard`,style:`margin-top:10px`,children:[I(`p`,{style:`margin-top:0`,children:[`This takes `,t.name,` off the Loans tab and out of the P&L, also for past days. To end it from a date instead, use Close the loan.`]}),I(`button`,{class:`btn danger`,onClick:()=>{U.removeLoan(t,a).then(()=>i(`Removed.`)).catch(e=>i(m(e))),n()},children:[`Remove `,t.name]})]}):I(`button`,{class:`linkbtn out`,onClick:()=>h(`loan`),children:`Remove this loan`}):null]})}function Ct({events:e,x:t}){let n=e.slice().sort((e,t)=>(e.date||e.month)<(t.date||t.month)?1:-1);return I(j,{children:[I(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Entries`}),I(`div`,{class:`card evcard`,children:[!n.length&&I(`div`,{class:`empty`,children:`Nothing typed yet.`}),n.map(e=>I(`div`,{class:`evrow`,children:[I(`span`,{class:`evd`,children:e.month?L(e.month).slice(0,3):l(e.date)}),I(`span`,{class:`grow`,children:[xt[e.type],e.auto&&I(`small`,{children:`from the passbook (Cashbook › Bank)`}),e.type===`pay`&&I(`small`,{children:[`principal ₹`,Number(e.principal||0).toLocaleString(`en-IN`),` · interest ₹`,Number(e.interest||0).toLocaleString(`en-IN`)]})]}),I(`b`,{children:[`₹`,Number(e.type===`pay`?(Number(e.principal)||0)+(Number(e.interest)||0):e.amount).toLocaleString(`en-IN`,{maximumFractionDigits:2})]}),!e.auto&&t(e.id)]},e.id))]})]})}function wt({ctx:e,loan:t,f:n,kind:a,onClose:o,onBack:s}){let{today:c,toast:u,name:d}=e,f=a.startsWith(`late:`)?a.slice(5):null,p=f?`late`:a,h=n.rows?n.rows.filter(e=>e.kind===`emi`&&!e.future).slice(-6).reverse():[],g=i(r(c),-1),[v,b]=P({amount:``,date:c,into:`this`,rate:``,emi:``,principal:``,interest:``,month:g,which:h[0]?h[0].date:``}),[x,S]=P(!1),C=e=>t=>b(n=>({...n,[e]:t.target.value})),w={type:`number`,inputMode:`decimal`},T=(e,t,n={})=>I(`label`,{class:`f`,children:[t,I(`input`,{value:v[e],onInput:C(e),...n})]}),E=null;if(p===`outstanding`&&_(v.date)){let e=Math.round(Q(t.balance)*100);for(let t of n.rows)t.date<=v.date&&(e=t.balance);let a=Math.round(Q(v.amount)*100)-e,o=v.into===`last`?i(r(v.date),-1):r(v.date);E=v.amount===``?I(`p`,{class:`small muted`,children:[`The app has `,V(e),` on that date.`]}):I(`div`,{class:`tip`,children:I(`span`,{children:[`The app has `,V(e),` on that date. Difference `,a>=0?`+`:``,V(a),` goes into `,L(o),` interest.`,a<0?` If you made a part payment, add it as a part payment instead.`:``]})})}function D(){let e=v.date;if(p!==`interest`&&p!==`bounce`&&(!_(e)||e>c))return`Choose a date up to today.`;switch(p){case`outstanding`:return Q(v.amount)>=0&&v.amount!==``?{type:`outstanding`,date:e,amount:Q(v.amount),into:v.into}:`Enter the outstanding from the bank.`;case`part`:return Q(v.amount)>0?{type:`part`,date:e,amount:Q(v.amount)}:`Enter the amount paid.`;case`rate`:return!(Q(v.rate)>=0)||v.rate===``?`Enter the new rate.`:{type:`rate`,date:e,rate:Q(v.rate),...t.type===`card`&&t.rateUnit===`month`?{unit:`month`}:{},...v.emi===``?{}:{emi:Q(v.emi)}};case`bounce`:return v.which?{type:`bounce`,date:v.which}:`Choose the EMI.`;case`late`:return{type:`late`,date:e,emi:f};case`used`:return Q(v.amount)>=0&&v.amount!==``?{type:`used`,date:e,amount:Q(v.amount)}:`Enter the amount used.`;case`interest`:return Q(v.amount)>=0&&v.amount!==``?{type:`interest`,month:v.month,amount:Q(v.amount)}:`Enter the month's interest.`;case`pay`:return Q(v.principal||0)+Q(v.interest||0)>0?{type:`pay`,date:e,principal:Q(v.principal||0),interest:Q(v.interest||0)}:`Enter the principal or the interest paid.`;case`more`:return Q(v.amount)>0?{type:`more`,date:e,amount:Q(v.amount)}:`Enter the amount.`;default:return`Unknown entry.`}}async function O(){if(p===`close`){if(!_(v.date))return u(`Choose the date.`);S(!0);try{await U.closeLoan(t,v.date,d),u(`Closed.`),o()}catch(e){u(m(e)),S(!1)}return}let e=D();if(typeof e==`string`)return u(e);S(!0);try{await U.addLoanEvent(t,e,d),u(`Saved.`),s()}catch(e){u(m(e)),S(!1)}}let k=[];for(let e=0;e<12;e++)k.push(i(r(c),-e));let A=p===`close`?`Close `+t.name:(xt[p]||``)+` · `+t.name;return I(y,{title:A,onClose:o,children:[p===`outstanding`&&I(j,{children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`The balance on the bank's statement or app. The app carries on from it.`}),T(`amount`,`Outstanding from the bank ₹`,w),T(`date`,`As of`,{type:`date`,max:c}),I(`div`,{class:`small muted`,style:`margin-bottom:4px`,children:`The difference goes into`}),I(`div`,{class:`seg`,children:[I(`button`,{class:v.into===`this`?`on md`:``,onClick:()=>b(e=>({...e,into:`this`})),children:`This month's interest`}),I(`button`,{class:v.into===`last`?`on md`:``,onClick:()=>b(e=>({...e,into:`last`})),children:`Last month's interest`})]}),E]}),p===`part`&&I(j,{children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`Money paid on top of the EMIs. It cuts the balance; the EMIs stay the same and end sooner.`}),T(`amount`,`Amount ₹`,w),T(`date`,`Paid on`,{type:`date`,max:c})]}),p===`rate`&&I(j,{children:[T(`rate`,`New interest `+(t.type===`card`&&t.rateUnit===`month`?`% a month`:`% a year`),w),T(`date`,`From`,{type:`date`}),T(`emi`,`New EMI ₹ (leave empty if it stays the same)`,w)]}),p===`bounce`&&I(j,{children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`An EMI the bank couldn't take. It stays due until you mark it paid.`}),I(`label`,{class:`f`,children:[`Which EMI`,I(`select`,{value:v.which,onChange:C(`which`),children:h.map(e=>I(`option`,{value:e.date,children:[l(e.date),` · `,V(e.amount)]},e.date))})]}),!h.length&&I(`p`,{class:`small muted`,children:`No EMI has been due yet.`})]}),p===`late`&&I(j,{children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The EMI of `,l(f),`, paid later.`]}),T(`date`,`Paid on`,{type:`date`,max:c})]}),p===`used`&&I(j,{children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`The amount used from the bank statement or app.`}),T(`amount`,`Amount used ₹`,w),T(`date`,`As of`,{type:`date`,max:c})]}),p===`interest`&&I(j,{children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`The interest the bank charged for a month, from the statement.`}),I(`label`,{class:`f`,children:[`Month`,I(`select`,{value:v.month,onChange:C(`month`),children:k.map(e=>I(`option`,{value:e,children:L(e)},e))})]}),T(`amount`,`Interest ₹`,w)]}),p===`pay`&&I(j,{children:[T(`principal`,`Principal repaid ₹`,w),T(`interest`,`Interest paid ₹`,w),T(`date`,`Paid on`,{type:`date`,max:c})]}),p===`more`&&I(j,{children:[T(`amount`,`More taken ₹`,w),T(`date`,`On`,{type:`date`,max:c})]}),p===`close`&&I(j,{children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`A closed loan moves to Closed loans and stops counting in the P&L after this date.`}),T(`date`,`Closed on`,{type:`date`,max:c})]}),I(`button`,{class:`btn`,disabled:x,onClick:O,children:x?`Saving…`:`Save`}),I(`button`,{class:`linkbtn`,style:`display:block`,onClick:s,children:[`‹ Back to `,t.name]})]})}var Tt=[{icon:`✅`,name:`Build list`,url:`https://claude.ai/code/artifact/d2dddabd-38a0-42be-b511-d42fd9752e23`,note:`What we built, and what is still to build.`},{icon:`⚠️`,name:`Precaution list`,url:`https://claude.ai/code/artifact/fb71d71e-af2a-42c1-a267-f98b1e7e41cb`,note:`Risks to keep in mind, and ideas not built.`}],Et={icon:`🔥`,name:`Firebase`,url:`https://console.firebase.google.com/project/cashbook-8ca4d/firestore`,note:`The database behind the apps (project cashbook-8ca4d). The safety rules are under Rules.`};function Dt({l:e,toast:t,onRemove:n}){let[r,i]=P(!1);async function a(){try{navigator.share?await navigator.share({title:e.name,url:e.url}):o()}catch{}}function o(){Promise.resolve().then(()=>navigator.clipboard.writeText(e.url)).then(()=>t(`Link copied.`)).catch(()=>t(`Could not copy. Hold the address to copy it.`))}return I(`div`,{class:`linkcard`,children:[I(`div`,{class:`lk-top`,children:[I(`span`,{class:`lk-ic`,"aria-hidden":`true`,children:e.icon||`🔗`}),I(`div`,{class:`grow`,children:[I(`b`,{children:e.name}),e.note&&I(`div`,{class:`small muted`,children:e.note})]})]}),I(`div`,{class:`lk-url`,children:e.url}),I(`div`,{class:`lk-btns`,children:[I(`a`,{class:`btn small`,href:e.url,target:`_blank`,rel:`noopener`,children:`Open`}),e.share&&I(`button`,{class:`btn small alt`,onClick:a,children:`Share`}),I(`button`,{class:`btn small alt`,onClick:o,children:`Copy`}),n&&I(`button`,{class:`btn small `+(r?`danger`:`alt`),onClick:()=>r?n():i(!0),children:r?`Remove?`:`Remove`})]})]})}function Ot({ctx:e}){let{pd:t,toast:n,name:r}=e,[i,a]=P(!1),o=location.origin+`/cashbook/`,s=[{icon:`🖥️`,name:`Tashi Creation · Web`,url:o+`desk/`,note:`Everything in one place on a computer or big screen: Home, reports with Print and Excel, and every app.`,share:!0},{icon:`📒`,name:`Tashi Creation · Cashbook`,url:o,note:`Daily cash of both units. You and Dad.`},{icon:`💰`,name:`Salary`,url:o+`salary/`,note:`Sheet, Meter, Pay and Upad. Owner login.`},{icon:`🧵`,name:`Production`,url:o+`production/`,note:`The supervisor's app: meters, attendance, designs and the meter reading. Nothing about money.`,share:!0},{icon:`🪪`,name:`Job card`,url:o+`salary/card/`,note:`For the workers: each opens his own card with his PIN.`,share:!0},{icon:`📲`,name:`Ringing app (Android)`,url:`https://github.com/gauravpadhi-90/cashbook/releases/latest/download/tashi-jobcard.apk`,note:`Tashi Job Card for the master and helper: their phone rings for repairs. Tap Open on an Android phone to download it.`,share:!0},{icon:`📊`,name:`P&L`,url:o+`pnl/`,note:`This app. Owner login.`},{icon:`✅`,name:`My Tasks`,url:`https://cashbook-8ca4d.web.app`,note:`Your own task app, with the family logins.`,share:!0}];return I(`div`,{class:`page`,children:[I(`div`,{class:`menubar`,children:[I(`span`,{class:`menu-title`,children:`🔗 Links`}),I(`span`,{class:`grow`}),I(`button`,{class:`menu-btn add`,"aria-label":`Add a link`,onClick:()=>a(!0),children:`＋`})]}),I(`h3`,{class:`h3 lh`,children:`Jacquard apps`}),s.map(e=>I(Dt,{l:e,toast:n},e.name)),I(`h3`,{class:`h3 lh`,children:`Your lists`}),Tt.map(e=>I(Dt,{l:e,toast:n},e.name)),I(`h3`,{class:`h3 lh`,children:`Behind the apps`}),I(Dt,{l:Et,toast:n}),I(`h3`,{class:`h3 lh`,children:`Your own links`}),t.links.map(t=>I(Dt,{l:t,toast:n,onRemove:e.can(`pnl`,`delete`)?()=>U.removeLink(t,r).then(()=>n(`Removed.`)).catch(e=>n(m(e))):null},t.id)),!t.links.length&&I(`p`,{class:`small muted`,style:`margin:0 4px 10px`,children:`Add any other link, like the Zari Watch page on the factory PC.`}),e.can(`pnl`,`add`)&&I(`button`,{class:`btn alt`,onClick:()=>a(!0),children:`＋ Add a link`}),i&&I(kt,{ctx:e,onClose:()=>a(!1)})]})}function kt({ctx:e,onClose:t}){let{toast:n,name:r}=e,[i,a]=P(``),[o,s]=P(``),[c,l]=P(!1);async function u(){if(!i.trim())return n(`Write a name for the link.`);if(!o.trim()||/\s/.test(o.trim()))return n(`Type the address, like 192.168.1.5:8080.`);l(!0);try{await U.addLink({name:i.trim(),url:o.trim()},r),n(`Link added.`),t()}catch(e){n(m(e)),l(!1)}}return I(y,{title:`Add a link`,onClose:t,children:[I(`label`,{class:`f`,children:[`Name`,I(`input`,{value:i,placeholder:`Zari Watch`,maxLength:40,onInput:e=>a(e.target.value)})]}),I(`label`,{class:`f`,children:[`Address`,I(`input`,{value:o,placeholder:`192.168.1.5:8080`,autocapitalize:`off`,autocorrect:`off`,spellcheck:!1,inputMode:`url`,onInput:e=>s(e.target.value)}),I(`small`,{children:`A page on the factory PC opens only on the factory WiFi.`})]}),I(`button`,{class:`btn`,disabled:c,onClick:u,children:c?`Saving…`:`Add`})]})}function At(e){let t=e=>[`access`,String(e).trim().toLowerCase()],n=t=>({path:[`salary`,`jacquard`,`log`,e.newId()],mode:`set`,data:{...t,at:f}}),r=({email:e,name:t,areas:n},r,i={})=>({email:String(e).trim().toLowerCase(),name:String(t||``).trim().slice(0,40),areas:J(n),by:r,at:f,...i});return{watchOwn:(n,r)=>e.watchDoc(t(n||`-`),r),watchAll:t=>e.watchCol([`access`],t),async addLogin({email:i,password:a,name:o,areas:s},c){let l=String(i).trim().toLowerCase(),u=!1;try{await e.createLogin(l,a)}catch(e){if(!String(e&&e.code||``).includes(`email-already-in-use`))throw e;u=!0}return await e.commit([{path:t(l),mode:`set`,data:r({email:l,name:o,areas:s},c)},n({action:`login-add`,email:l,name:o,by:c})]),{existed:u}},saveLogin({email:i,name:a,areas:o},s){return e.commit([{path:t(i),mode:`set`,data:r({email:i,name:a,areas:o},s)},n({action:`login-rights`,email:String(i).toLowerCase(),name:a,by:s})])},removeLogin({email:i,name:a},o,s){let c=String(i).toLowerCase(),l=[{path:t(c),mode:`set`,data:r({email:c,name:a,areas:{}},s,{removed:!0})}];return(o||[]).includes(c)&&l.push({path:[`salary`,`jacquard`],mode:`merge`,data:{supervisors:o.filter(e=>e!==c)}}),l.push(n({action:`login-remove`,email:c,name:a,by:s})),e.commit(l)},recordLogins(t){let n={};for(let[e,r]of Object.entries(t))r&&(n[e]=String(r).trim().toLowerCase());return e.commit([{path:[`books`,`jacquard`],mode:`merge`,data:{logins:n}}])},async bringIn({shared:i,supervisors:a,have:o},s){let c=new Set((o||[]).map(e=>String(e).toLowerCase())),l=[],u=(e,n,i)=>{let a=String(e||``).trim().toLowerCase();a&&!c.has(a)&&(c.add(a),l.push({path:t(a),mode:`set`,data:r({email:a,name:n,areas:i},s,{from:`before`})}))};u(i,`Shared login`,ve);for(let e of a||[])u(e,`Supervisor`,K);return l.length?(l.push(n({action:`login-bring`,count:l.length,by:s})),await e.commit(l),l.length-1):0}}}var $=At(d),jt=(e,t)=>String(e.name||e.id).localeCompare(String(t.name||t.id));function Mt({ctx:t,onClose:n}){let{access:r,toast:i,name:a}=t,[o,s]=P({ready:!1,items:[]}),[c,l]=P(null),[u,d]=P(!1),[f,p]=P(``),h=e(``),g=r.logins||{};O(()=>$.watchAll(s),[]),O(()=>{r.master&&r.email&&r.email!==`trial`&&g.me!==r.email&&$.recordLogins({me:r.email}).catch(()=>{})},[r.master,r.email,g.me]);let _=[g.shared||``,...r.supervisors||[]].join(`,`);if(O(()=>{r.master&&o.ready&&!o.error&&h.current!==_&&(h.current=_,$.bringIn({shared:g.shared,supervisors:r.supervisors,have:o.items.map(e=>e.id)},a).then(e=>e&&i(e+(e===1?` login`:` logins`)+` from before came in with what they could do.`)).catch(e=>i(m(e))))},[o.ready,o.error,_]),!r.master)return I(y,{title:`Logins`,onClose:n,children:g.me?I(`div`,{class:`card`,children:[I(`p`,{style:`margin-top:0`,children:[`Logins open only with your own login, the master. This app is signed in as `,I(`b`,{children:r.email||`another login`}),`.`]}),I(`p`,{class:`small muted`,style:`margin-bottom:0`,children:`Tap Sign out at the bottom of Setup, then sign in here with your own email and password.`})]}):I(j,{children:[I(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Logins are managed by the master login: your own. Make it first:`}),I(Qe,{ctx:t})]})});async function v(){let e=f.trim().toLowerCase();if(!me(e))return i(`Type the email the shared login uses.`);if(e===r.email)return i(`That is your own login. Type the email Dad’s phone signs in with.`);try{await $.recordLogins({me:r.email,shared:e}),p(``),i(`Saved.`)}catch(e){i(m(e))}}let b=r.email,x=o.items.filter(e=>e.id!==b),S=x.filter(e=>!e.removed).sort(jt),C=x.filter(e=>e.removed).sort(jt),w=o.ready&&o.error;return I(y,{title:`Logins`,onClose:n,children:[I(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Each login sees and changes only what is ticked for it, in every app. Firebase checks the same ticks, so nothing else is reachable.`}),I(`div`,{class:`card lcard`,children:I(`div`,{class:`lrow`,children:I(`span`,{class:`grow`,children:[I(`b`,{children:`You · master`}),I(`small`,{children:b}),I(`small`,{children:`Everything, the logins, and the personal and trading accounts`})]})})}),!g.shared&&I(`div`,{class:`card`,children:[I(`h2`,{children:`The shared login`}),I(`p`,{class:`small muted`,style:`margin-top:-4px`,children:`Which email does Dad's phone sign in with? It brings that login in here, and goes into the safety rules.`}),I(`div`,{class:`row`,style:`gap:8px`,children:[I(`input`,{class:`grow plain`,type:`email`,autocapitalize:`off`,placeholder:`name@example.com`,value:f,onInput:e=>p(e.target.value)}),I(`button`,{class:`btn small`,onClick:v,children:`Save`})]})]}),w&&I(`div`,{class:`card`,children:[I(`h2`,{children:`One step in Firebase first`}),I(Z,{ctx:t,logins:g,why:`Logins need the new safety rules. Paste them once in Firebase, then open this page again: the shared login and the supervisors come in with what they can do today.`})]}),!w&&I(j,{children:[I(`div`,{class:`card lcard`,children:[!o.ready&&I(`div`,{class:`empty`,children:`Loading…`}),o.ready&&!S.length&&I(`div`,{class:`empty`,children:`No other logins yet.`}),S.map(e=>I(`button`,{class:`lrow`,onClick:()=>l(e),children:[I(`span`,{class:`grow`,children:[I(`b`,{children:e.name||e.id}),I(`small`,{children:e.id}),I(`small`,{children:xe(e.areas)})]}),I(`i`,{class:`caret`,children:`›`})]},e.id))]}),I(`button`,{class:`btn`,onClick:()=>l(`new`),children:`＋ New login`}),C.length>0&&I(`details`,{class:`removed`,children:[I(`summary`,{class:`small muted`,children:[`Removed logins (`,C.length,`)`]}),I(`div`,{class:`card lcard`,children:C.map(e=>I(`button`,{class:`lrow`,onClick:()=>l(e),children:[I(`span`,{class:`grow`,children:[I(`b`,{children:e.name||e.id}),I(`small`,{children:[e.id,` · opens nothing`]})]}),I(`i`,{class:`caret`,children:`›`})]},e.id))})]})]}),I(`p`,{class:`small muted`,children:`A login's password can't be changed here. To change it, remove the login and make a new one with another email.`}),I(`button`,{class:`linkbtn`,onClick:()=>d(!u),children:u?`Hide the safety rules`:`Safety rules in Firebase`}),u&&I(Z,{ctx:t,logins:g,why:`Paste these again only if a new version of the apps asks for it.`}),c&&I(Nt,{ctx:t,item:c===`new`?null:c,taken:x.map(e=>e.id).concat(b),onClose:()=>l(null)})]})}function Nt({ctx:e,item:t,taken:n,onClose:r}){let{access:i,toast:a,name:o}=e,s=!t,[c,l]=P(t&&t.name||``),[u,d]=P(``),[f,p]=P(``),[h,g]=P(()=>t&&!t.removed?J(t.areas):{}),[_,v]=P(!1),[b,x]=P(!1);async function S(){let e=c.trim();if(!e)return a(`Give the login a name, like Dad or Supervisor.`);v(!0);try{if(s){let t=u.trim().toLowerCase();if(!me(t))throw Object.assign(Error(`Type an email, like name@example.com. It is only the login name.`),{code:`form`});if(n.includes(t))throw Object.assign(Error(`That email already is a login: tap it in the list.`),{code:`form`});if(f.length<6)throw Object.assign(Error(`The password needs at least 6 letters or numbers.`),{code:`form`});let r=await $.addLogin({email:t,password:f,name:e,areas:h},o);a(r.existed?`This email already had a login: it keeps its own password, with these ticks.`:`Login made.`)}else await $.saveLogin({email:t.id,name:e,areas:h},o),a(t.removed?`Login back, with these ticks.`:`Saved.`);r()}catch(e){let t=String(e&&e.code||``);a(t===`form`?e.message:t.includes(`weak-password`)?`Choose a longer password.`:t.includes(`invalid-email`)?`That email is not valid.`:m(e)),v(!1)}}async function C(){if(!b)return x(!0);v(!0);try{await $.removeLogin({email:t.id,name:t.name},i.supervisors,o),a(`Removed: it opens nothing now.`),r()}catch(e){a(m(e)),v(!1)}}let w=s||c.trim()!==(t.name||``)||t.removed||!q(h,t.areas);return I(y,{title:s?`New login`:t.name||t.id,onClose:r,children:[I(`label`,{class:`f`,children:[`Name`,I(`input`,{value:c,maxLength:40,placeholder:`Dad, Supervisor, Accountant`,onInput:e=>l(e.target.value)})]}),s?I(j,{children:[I(`label`,{class:`f`,children:[`Email`,I(`input`,{type:`email`,value:u,autocapitalize:`off`,autocomplete:`off`,placeholder:`name@example.com`,onInput:e=>d(e.target.value)}),I(`small`,{children:`Any email works; it is only the login name.`})]}),I(`label`,{class:`f`,children:[`Password`,I(`input`,{type:`text`,value:f,autocomplete:`off`,onInput:e=>p(e.target.value)}),I(`small`,{children:`At least 6 letters or numbers. Write it down for him.`})]})]}):I(`p`,{class:`small muted`,style:`margin-top:-4px`,children:[t.id,t.removed?` · removed: it opens nothing until you save ticks again`:``]}),I(`div`,{class:`small muted`,style:`margin:6px 0 4px`,children:`Start from`}),I(`div`,{class:`chips presets`,children:de.map(e=>I(`button`,{class:q(h,e.areas)?`on`:``,onClick:()=>g(J(e.areas)),children:e.name},e.id))}),I(`div`,{class:`rgrid`,"aria-label":`What this login may do`,children:[I(`div`,{class:`rg-row rg-head`,"aria-hidden":`true`,children:[I(`span`,{}),ge.map(e=>I(`span`,{children:ye[e]},e))]}),he.map(e=>I(`div`,{class:`rg-row`,children:[I(`span`,{class:`rg-name`,children:[I(`b`,{children:e.name}),I(`small`,{children:e.what})]}),ge.map(t=>{let n=(h[e.id]||[]).includes(t);return I(`button`,{class:`tick`+(n?` on`:``),"aria-pressed":n,"aria-label":e.name+`: `+ye[t],onClick:()=>g(_e(h,e.id,t)),children:n?`✓`:``},t)})]},e.id))]}),I(`p`,{class:`small muted`,children:`Add, Edit or Delete also tick See. The personal and trading accounts and this Logins page stay yours only.`}),I(`button`,{class:`btn`,disabled:_||!w,onClick:S,children:_?`Saving…`:s?`Make the login`:t.removed?`Give it these ticks`:`Save`}),!s&&!t.removed&&I(`button`,{class:`btn `+(b?`danger`:`alt`),style:`margin-top:8px`,disabled:_,onClick:C,children:b?`Tap again: it will open nothing`:`Remove this login`})]})}var Pt=`// Tashi files: keeps the apps' files (beam card photos, challan photos, bank statements) in this Gmail's Google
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
var VERSION = 24;
var ROOT = 'Tashi files';
var MAX_BYTES = 10 * 1024 * 1024;
// A full saree design file (BMP or EP) can be bigger than a photo.
var DESIGN_BYTES = 25 * 1024 * 1024;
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
  breakdown: /^salary\\/jacquard\\/breakdowns\\/[A-Za-z0-9]{12,40}$/,
  breakdownAudio: /^salary\\/jacquard\\/breakdowns\\/[A-Za-z0-9]{12,40}$/,
  fault: /^salary\\/jacquard\\/faults\\/[A-Za-z0-9]{12,40}$/,
  faultAudio: /^salary\\/jacquard\\/faults\\/[A-Za-z0-9]{12,40}$/,
  designFile: /^salary\\/jacquard\\/designFiles\\/[A-Za-z0-9]{8,40}$/,
  designAudio: /^salary\\/jacquard\\/designFiles\\/[A-Za-z0-9]{8,40}$/,
  designPhoto: /^salary\\/jacquard\\/designLib\\/[A-Za-z0-9]{8,40}$/,
  designJob: /^salary\\/jacquard\\/designJobs\\/[A-Za-z0-9]{8,40}$/,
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
  me: me,
  phoneOn: phoneOn,
  phoneOff: phoneOff,
  bdReport: bdReport,
  bdRepaired: bdRepaired,
  bdConfirm: bdConfirm,
  bdStart: bdStart,
  bdPass: bdPass,
  repairReport: repairReport,
  fault: fault,
  faultComing: faultComing,
  faultReply: faultReply,
  supReports: supReports,
  shiftCheck: shiftCheck,
  media: media,
  designAssign: designAssign,
  designs: designs,
  designGet: designGet,
  designLoaded: designLoaded,
  designCheck: designCheck,
  designJobPhoto: designJobPhoto,
  designChecked: designChecked,
  taskPhoneOn: taskPhoneOn,
  taskPhoneOff: taskPhoneOff,
  taskAlertTest: taskAlertTest,
  staffList: staffList,
  staffSync: staffSync,
  staffChase: staffChase,
  staffTaskDone: staffTaskDone,
  staffTaskVoice: staffTaskVoice,
  sharedNotify: sharedNotify,
};

// These change the repair board or the tickets. Two phones at the same moment would each read the
// board, change it and save it, and the later save would wipe the earlier change (a Repaired lost,
// so the worker's approve box went away). They run one at a time.
var ONE_AT_A_TIME = { notify: 1, bdReport: 1, bdRepaired: 1, bdConfirm: 1, bdStart: 1, bdPass: 1, fault: 1, faultComing: 1, faultReply: 1, shiftCheck: 1 };

function withLock(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('busy');
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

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
    var out = (ONE_AT_A_TIME[req.action] ? withLock(function () { return fn(req); }) : fn(req)) || {};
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
  if (kind === 'breakdownAudio' || kind === 'faultAudio' || kind === 'designAudio') return (doc && doc.audio) || {};
  // A design version keeps its saree file in "file"; a design the woven saree's photo, a loom's
  // design job the photo of the loaded design, in "photo".
  if (kind === 'designFile') return (doc && doc.file) || {};
  if (kind === 'designPhoto' || kind === 'designJob') return (doc && doc.photo) || {};
  return (doc && (kind === 'beam' || kind === 'challan' || kind === 'report' || kind === 'breakdown' || kind === 'fault' ? doc.photo : doc.drive)) || {};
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
  // Check it works also makes sure the 15-minute repairs timer is there, and says when it last ran.
  var timer = { made: false, lastRun: 0, biramError: '' };
  try {
    var had = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === RING_FN; });
    ensureRingTimer();
    timer.made = !had;
    var props = PropertiesService.getScriptProperties();
    timer.lastRun = Number(props.getProperty('ringTick')) || 0;
    timer.biramError = props.getProperty('biramError') || '';
    timer.repairError = props.getProperty('repairError') || '';
  } catch (e) {
    timer.error = String((e && e.message) || e).slice(0, 200);
  }
  return { email: Session.getEffectiveUser().getEmail(), used: DriveApp.getStorageUsed(), limit: DriveApp.getStorageLimit(), canUpdate: true, timer: timer };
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
  if (!bytes.length || bytes.length > (req.kind === 'designFile' ? DESIGN_BYTES : MAX_BYTES)) throw new Error('bad-size');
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
  try {
    markBiram(rep, id);
  } catch (e) {
    // the board waits for the next report
  }
  if (rep.kind === 'pass') {
    return send(phones(), 'Beam pessing?', (rep.machineName || 'A machine') + ', sent by ' + (rep.worker || 'a worker') + ' with a photo. Tap to check.', 'beam-' + id);
  }
  var slots = (rep.slots || []).map(function (s) { return BEAM_NAMES[s] || 'Beam ' + s; }).join(' & ');
  var body = (rep.machineName || 'A machine') + (slots ? ' · ' + slots : '') + ', sent by ' + (rep.worker || 'a worker') + '. Tap to check.';
  return send(phones(), 'Beam beran?', body, 'beam-' + id);
}

// Beam beran puts the loom on the board in purple until its Beam pessing comes.
function markBiram(rep, id) {
  if (!rep.machineId) return;
  var b = readBoard();
  if (rep.kind === 'pass') {
    if (!b.biram[rep.machineId]) return;
    delete b.biram[rep.machineId];
  } else {
    b.biram[rep.machineId] = { report: id, at: rep.at || Date.now(), worker: cleanName(rep.worker || ''), slots: rep.slots || [] };
  }
  writeBoard(b, people());
}

// Every hour the board is checked against the beam reports of the last 7 days: a loom whose
// newest report is Beam beran (not marked wrong by the office) shows purple; Beam pessing clears it.
function rebuildBiram(b, now) {
  var since = now - 7 * 24 * HOUR;
  var latest = {};
  listDocs('salary/jacquard/beamReports').forEach(function (r) {
    if (!r.machineId || !(r.at > since) || r.state === 'no') return;
    if (!latest[r.machineId] || r.at > latest[r.machineId].at) latest[r.machineId] = r;
  });
  var out = {};
  for (var mid in latest) {
    var r = latest[mid];
    if (r.kind !== 'pass') out[mid] = { report: r.id, at: r.at, worker: cleanName(r.worker || ''), slots: r.slots || [] };
  }
  // A beam marked beran in the office (Beams tab), with no Beam pessing saved after it, is purple
  // too, unless a worker has since sent Beam pessing for that loom.
  var cur = {};
  listDocs('salary/jacquard/beams').forEach(function (x) {
    if (!x.machineId) return;
    var k = x.machineId + ':' + x.slot;
    var c = cur[k];
    if (!c || x.date > c.date || (x.date === c.date && (x.at || 0) > (c.at || 0))) cur[k] = x;
  });
  for (var key in cur) {
    var bm = cur[key];
    if (!bm.finished || !bm.finished.date || out[bm.machineId]) continue;
    var finAt = bm.finished.at || Date.parse(bm.finished.date + 'T00:00:00+05:30') || 0;
    var lr = latest[bm.machineId];
    if (lr && lr.kind === 'pass' && lr.at > finAt) continue;
    out[bm.machineId] = { report: '', at: finAt, worker: cleanName(bm.finished.sentBy || bm.finished.by || ''), slots: [bm.slot] };
  }
  b.biram = out;
  b.biramAt = now;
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
  // The API is off for the script's own Google Cloud project (not the Gmail's setting): keep
  // Google's words, so the app can show exactly what to turn on.
  if (/SERVICE_DISABLED|has not been used in project|it is disabled/i.test(text)) throw new Error(api + '-project-off ' + shortError(text));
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

// ---- Breakdowns, saree faults and shift checks (the job card's Android app) ----
//
// The job card has no login: a worker opens it with his 4-digit PIN, which gives his card's address
// (sha256 of 'cashbook-card:' + PIN). Every request below carries that address, and the script
// finds the worker it belongs to from the PINs, read as this Gmail (which owns the Firebase project).
// The script alone writes breakdowns, faults and shift checks; the apps only read them.
//
// A breakdown: a worker reports a loom with a photo and a voice message, for one kind of repair
// (set in the Salary app › More › Repairs). The repair people of that kind and the supervisors get
// a ringing call on the Android app, again every hour (urgent: the loom is stopped) or every 6 hours
// (can wait), until one marks it Repaired; then the worker who reported it confirms (No: it rings
// again). A saree fault: the supervisor sends a worker a photo and a voice message; the worker's
// phone rings every 15 minutes until he taps Coming.
//
// A kind of repair can have a back-up (the main master): its first people (the helper) get the
// call; the back-up gets a note. When the first person taps Need master, or nobody taps I'm on it
// in time (30 minutes when the loom is stopped, 3 hours when it can wait), the back-up's phone rings.
// The back-up and the supervisors see a report of how the first people work.
//
// The board (a public record at an address every job card works out) lists what is open now, so
// the job cards show it live; the 15-minute timer reads it to know what rings next.

var REPAIR_SETUP = 'salary/jacquard/repairs/setup';
var HOUR = 3600 * 1000;
var FAULT_EVERY = 15 * 60 * 1000;
var FAULT_FOR = 2 * HOUR;
var MEDIA_BYTES = 2 * 1024 * 1024;
var RING_FN = 'ringDue';
var CARD = /^[0-9a-f]{64}$/;
var RID = /^[A-Za-z0-9]{12,40}$/;
var PASS_URGENT = 30 * 60 * 1000;
var PASS_WAIT = 3 * HOUR;

function sha256hex(s) {
  return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s));
}

function boardPath() {
  return 'salary/jacquard/cards/' + sha256hex('cashbook-board');
}

// Read as this Gmail (no safety rules), or null when there is none.
function ownRead(path) {
  var r = UrlFetchApp.fetch(docUrl(path), { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  var code = r.getResponseCode();
  if (code === 404) return null;
  if (code !== 200) throw new Error('firebase-' + code);
  return decodeFields(JSON.parse(r.getContentText() || '{}').fields || {});
}

function encodeValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Math.round(v) === v ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Object.prototype.toString.call(v) === '[object Array]') return { arrayValue: { values: v.map(encodeValue) } };
  return { mapValue: { fields: encodeFields(v) } };
}

function encodeFields(o) {
  var f = {};
  for (var k in o) if (o[k] !== undefined) f[k] = encodeValue(o[k]);
  return f;
}

// Writes the whole record, as this Gmail.
function ownWrite(path, data) {
  var r = UrlFetchApp.fetch(docUrl(path), {
    method: 'patch',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ fields: encodeFields(data) }),
    muteHttpExceptions: true,
  });
  if (r.getResponseCode() !== 200) throw new Error('firebase-' + r.getResponseCode());
}

function newId() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 20);
}

function repairSetup() {
  var s = ownRead(REPAIR_SETUP) || {};
  return { types: s.types || [], supervisors: s.supervisors || [] };
}

// Every active worker with his card's address, and what he does in repairs.
function people() {
  var setup = repairSetup();
  var pays = {};
  listDocs('salary/jacquard/workerPay').forEach(function (p) {
    if (p.pin) pays[p.id] = p.pin;
  });
  var out = {};
  listDocs('salary/jacquard/workers').forEach(function (w) {
    if (w.active === false || !pays[w.id]) return;
    out[w.id] = { id: w.id, name: w.name || '', card: sha256hex('cashbook-card:' + pays[w.id]), types: [], backup: [], supervisor: setup.supervisors.indexOf(w.id) >= 0 };
  });
  setup.types.forEach(function (t) {
    (t.people || []).forEach(function (id) {
      if (out[id]) out[id].types.push(t.id);
    });
    (t.backup || []).forEach(function (id) {
      if (out[id] && out[id].types.indexOf(t.id) < 0) out[id].backup.push(t.id);
    });
  });
  return { byId: out, setup: setup };
}

// The worker a card belongs to.
function whoIs(card, ps) {
  if (!CARD.test(String(card || ''))) throw new Error('bad-card');
  for (var id in ps.byId) if (ps.byId[id].card === card) return ps.byId[id];
  throw new Error('no-card');
}

function typeOf(ps, id) {
  for (var i = 0; i < ps.setup.types.length; i++) if (ps.setup.types[i].id === id) return ps.setup.types[i];
  return null;
}

function me(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  return {
    worker: { id: w.id, name: w.name },
    types: ps.setup.types.map(function (t) { return { id: t.id, name: t.name, backup: (t.backup || []).length > 0 }; }),
    mine: w.types,
    backup: w.backup,
    supervisor: w.supervisor,
    // The supervisor picks the worker a saree fault goes to.
    workers: w.supervisor ? Object.keys(ps.byId).map(function (id) { return { id: id, name: ps.byId[id].name }; }).sort(byName) : [],
    // ... and the loom first: its workers come ready ticked.
    machineWorkers: w.supervisor ? lastLoomWorkers() : {},
  };
}

// The Android app's phone, for one worker. One phone per worker app; a new one replaces nothing.
function phoneOn(req) {
  var w = whoIs(req.card, people());
  var fcm = String(req.fcm || '');
  if (fcm.length < 20 || fcm.length > 500) throw new Error('bad-token');
  // The phone's language (picked on the job card), so a task from My Tasks rings in it.
  var lang = PHONE_LANGS.indexOf(String(req.lang || '')) >= 0 ? String(req.lang) : '';
  PropertiesService.getScriptProperties().setProperty('a:' + shortHash(fcm), JSON.stringify({ fcm: fcm, worker: w.id, lang: lang, at: Date.now() }));
  ensureRingTimer();
  return { registered: true };
}

var PHONE_LANGS = ['en', 'hi', 'or'];

function phoneOff(req) {
  whoIs(req.card, people());
  PropertiesService.getScriptProperties().deleteProperty('a:' + shortHash(String(req.fcm || '')));
  return { removed: true };
}

function appPhones(workerIds) {
  var want = {};
  workerIds.forEach(function (id) { want[id] = true; });
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = [];
  for (var k in all) {
    if (k.indexOf('a:') !== 0) continue;
    try {
      var v = JSON.parse(all[k]);
      v.key = k;
      if (want[v.worker]) out.push(v);
    } catch (x) {
      // skip a broken entry
    }
  }
  return out;
}

// To the Android app: kind 'ring' rings until it is opened; 'note' sounds once; 'stop' ends a ring.
// Phones ring only from 8:30 AM to 8:30 PM (India time). At other times a ring becomes a
// quiet notification, and reminders wait until 8:30 AM.
var RING_FROM = 8 * 60 + 30;
var RING_TO = 20 * 60 + 30;
var IST_OFF = 330 * 60 * 1000;

function quietNow(now) {
  var m = Math.floor(((now + IST_OFF) % (24 * HOUR)) / 60000);
  return m < RING_FROM || m >= RING_TO;
}

// The next 8:30 AM, India time.
function nextMorning(now) {
  var dayStart = now - ((now + IST_OFF) % (24 * HOUR));
  var at = dayStart + RING_FROM * 60000;
  return at > now ? at : at + 24 * HOUR;
}

// byLang (optional): { hi: { title, body }, or: {...}, en: {...} }, the words for a phone in that
// language; a phone with none of them gets title and body.
function ring(workerIds, kind, id, title, body, page, byLang) {
  var list = appPhones(workerIds);
  if (!list.length) return 0;
  var night = kind === 'ring' && quietNow(Date.now());
  if (night) kind = 'note';
  var auth = ScriptApp.getOAuthToken();
  var reqs = list.map(function (p) {
    var w = (byLang && byLang[p.lang]) || { title: title, body: body };
    var t = (night ? '🌙 ' : '') + (w.title || '');
    var b = w.body || '';
    return {
      url: 'https://fcm.googleapis.com/v1/projects/' + PROJECT + '/messages:send',
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + auth, 'x-goog-user-project': PROJECT },
      payload: JSON.stringify({ message: { token: p.fcm, data: { kind: kind, id: id, title: t, body: b, page: page || '' }, android: { priority: 'HIGH', ttl: kind === 'stop' ? '86400s' : '3600s' } } }),
    };
  });
  var res = UrlFetchApp.fetchAll(reqs);
  var props = PropertiesService.getScriptProperties();
  var sent = 0;
  res.forEach(function (r, i) {
    if (r.getResponseCode() === 200) return sent++;
    if (r.getResponseCode() === 404 || /UNREGISTERED/.test(r.getContentText())) props.deleteProperty(list[i].key);
  });
  return sent;
}

function ensureRingTimer() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === RING_FN; });
  if (!has) ScriptApp.newTrigger(RING_FN).timeBased().everyMinutes(15).create();
}

// Saree faults are private: the full list is kept where only office logins can read it, and each
// worker (and the supervisor who sent it) gets his own copy in a record only his job card can find.
var FAULTS_PRIV = 'salary/jacquard/repairs/faults';

function faultsPath(card) {
  return 'salary/jacquard/cards/' + sha256hex('cashbook-faults:' + card);
}

function readBoard() {
  var b = ownRead(boardPath()) || {};
  var pf = ownRead(FAULTS_PRIV);
  return {
    open: b.open || [],
    faults: pf ? pf.faults || [] : b.faults || [],
    checks: b.checks || {},
    biram: b.biram || {},
    biramAt: b.biramAt || 0,
    handover: b.handover || {},
    faultSig: pf ? pf.sig || '' : '',
    faultPeople: pf ? pf.people || [] : [],
  };
}

function writeBoard(b, ps) {
  ownWrite(boardPath(), {
    board: true,
    at: Date.now(),
    ver: VERSION,
    types: ps.setup.types.map(function (t) { return { id: t.id, name: t.name }; }),
    open: b.open,
    faults: [],
    checks: b.checks,
    biram: b.biram || {},
    biramAt: b.biramAt || 0,
    handover: b.handover || {},
  });
  var sig = JSON.stringify(b.faults);
  if (sig === b.faultSig) return;
  var who = {};
  b.faults.forEach(function (f) {
    who[f.workerId] = true;
    who[f.byId] = true;
  });
  (b.faultPeople || []).forEach(function (id) { who[id] = true; });
  var people = [];
  Object.keys(who).forEach(function (id) {
    var p = ps.byId[id];
    if (!p) return;
    var mine = b.faults.filter(function (f) { return f.workerId === id; });
    var sent = b.faults.filter(function (f) { return f.byId === id; });
    ownWrite(faultsPath(p.card), { faultsDoc: true, at: Date.now(), mine: mine, sent: sent });
    if (mine.length || sent.length) people.push(id);
  });
  ownWrite(FAULTS_PRIV, { faults: b.faults, sig: sig, people: people, at: Date.now() });
  b.faultSig = sig;
  b.faultPeople = people;
}

// The voice message or photo sent with a report, kept in Google Drive for that record.
function keepMedia(path, folders, name, data, mime) {
  if (!data) return null;
  var bytes = Utilities.base64Decode(String(data));
  if (!bytes.length || bytes.length > MEDIA_BYTES) throw new Error('bad-size');
  var file = folderFor(folders).createFile(Utilities.newBlob(bytes, cleanMime(mime), cleanName(name)));
  file.setDescription('tashi:' + path);
  return { id: file.getId(), size: bytes.length, mime: cleanMime(mime) };
}

// Who a breakdown rings now: its first people (stage 'first') or, once passed, its back-up people;
// the supervisors always. all: everyone who may act on it (to stop the ringing).
function repairers(ps, typeId, except, stage) {
  var out = [];
  for (var id in ps.byId) {
    var w = ps.byId[id];
    var first = w.types.indexOf(typeId) >= 0;
    var back = w.backup.indexOf(typeId) >= 0;
    var hit = stage === 'all' ? first || back : stage === 'master' ? back || (first && !hasBackup(ps, typeId)) : first;
    if (id !== except && (w.supervisor || hit)) out.push(id);
  }
  return out;
}

function hasBackup(ps, typeId) {
  var t = typeOf(ps, typeId);
  return !!(t && (t.backup || []).length);
}

function backupPeople(ps, typeId, except) {
  return Object.keys(ps.byId).filter(function (id) { return id !== except && ps.byId[id].backup.indexOf(typeId) >= 0; });
}

// Who may act on a breakdown: its first people, its back-up people, the supervisors.
function mayRepair(w, typeId) {
  return w.supervisor || w.types.indexOf(typeId) >= 0 || w.backup.indexOf(typeId) >= 0;
}

function supervisors(ps) {
  return Object.keys(ps.byId).filter(function (id) { return ps.byId[id].supervisor; });
}

function bdTitle(d) {
  return (d.urgent ? '🚨 ' : '🔧 ') + d.machineName + ' · ' + d.typeName;
}

function bdBody(d) {
  return 'Sent by ' + d.reporter + (d.note ? ': ' + d.note : '') + (d.urgent ? ' · Loom stopped' : ' · Can wait');
}

function summary(d) {
  return {
    id: d.id, machineId: d.machineId, machineName: d.machineName, type: d.type, typeName: d.typeName, urgent: d.urgent,
    state: d.state, reporterId: d.reporterId, reporter: d.reporter, note: d.note || '', at: d.at, nextRing: d.nextRing || 0,
    repairedAt: d.repairedAt || 0, repairedBy: d.repairedBy || '', photo: !!d.photo, audio: !!d.audio,
    stage: d.stage || 'first', startedAt: d.startedAt || 0, startedBy: d.startedBy || '', startedById: d.startedById || '',
    passedAt: d.passedAt || 0, passWhy: d.passWhy || '', no: d.no || 0,
  };
}

// ---- Tickets: every machine problem has a number and keeps its history ----
//
// A public record (like the board) lists the tickets of the last 30 days and every one still open,
// each with its history: reported, started, passed to master, repaired, approved or sent back,
// with who and when. The machine board shows them under each loom.
var TICKET_DAYS = 30;
var TICKET_NO = 'salary/jacquard/repairs/ticketNo';

function ticketsPath() {
  return 'salary/jacquard/cards/' + sha256hex('cashbook-tickets');
}

function ticketOf(d) {
  var t = summary(d);
  t.closedAt = d.closedAt || 0;
  t.history = (d.history || []).slice(-30).map(function (h) {
    return { at: h.at || 0, what: String(h.what || ''), by: String(h.by || ''), note: String(h.note || '').slice(0, 120) };
  });
  return t;
}

function keepTicket(t, now) {
  return t.state !== 'closed' || (t.closedAt || t.at) > now - TICKET_DAYS * 24 * HOUR;
}

function writeTickets(list) {
  var now = Date.now();
  list = list.filter(function (t) { return keepTicket(t, now); }).sort(function (a, b) { return b.at - a.at; }).slice(0, 500);
  ownWrite(ticketsPath(), { tickets: true, at: now, ver: VERSION, list: list });
}

// One ticket changed: put its new copy in the list.
function saveTicket(d) {
  var cur = ownRead(ticketsPath());
  var list = ((cur && cur.list) || []).filter(function (t) { return t.id !== d.id; });
  list.push(ticketOf(d));
  writeTickets(list);
}

// Numbers every breakdown that has none yet (oldest first) and gives the next number. Run under
// the lock, so two tickets never share a number.
function numberTickets(all) {
  var c = ownRead(TICKET_NO);
  var next = (c && c.next) || 1;
  all.forEach(function (d) {
    if (d.no >= next) next = d.no + 1;
  });
  all
    .filter(function (d) { return !d.no; })
    .sort(function (a, b) { return (a.at || 0) - (b.at || 0); })
    .forEach(function (d) {
      d.no = next++;
      var id = d.id;
      delete d.id;
      ownWrite('salary/jacquard/breakdowns/' + id, d);
      d.id = id;
    });
  ownWrite(TICKET_NO, { next: next });
  return next;
}

function nextTicketNo() {
  var c = ownRead(TICKET_NO);
  if (!c || !c.next) {
    var next = numberTickets(listDocs('salary/jacquard/breakdowns'));
    c = { next: next };
  }
  ownWrite(TICKET_NO, { next: c.next + 1 });
  return c.next;
}

// The board and the tickets, made again from the breakdown records themselves, so a change that
// a save lost comes back. The 15-minute timer runs it.
function rebuildRepairs(b) {
  var all = listDocs('salary/jacquard/breakdowns');
  numberTickets(all);
  b.open = all.filter(function (d) { return d.state !== 'closed'; }).map(summary).sort(function (x, y) { return x.at - y.at; });
  writeTickets(all.map(ticketOf));
}

function bdReport(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var t = typeOf(ps, String(req.type || ''));
  if (!t) throw new Error('bad-type');
  var mid = String(req.machineId || '');
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(mid)) throw new Error('bad-machine');
  var m = ownRead('salary/jacquard/machines/' + mid);
  if (!m || m.active === false) throw new Error('bad-machine');
  var b = readBoard();
  for (var i = 0; i < b.open.length; i++) {
    if (b.open[i].machineId === mid && b.open[i].type === t.id && b.open[i].state === 'open') return { id: b.open[i].id, already: true };
  }
  var id = newId();
  var path = 'salary/jacquard/breakdowns/' + id;
  var now = Date.now();
  var urgent = !!req.urgent;
  var stamp = istDate(0) + ' ' + cleanName(m.name || 'Loom');
  var d = {
    machineId: mid, machineName: m.name || 'Loom', type: t.id, typeName: t.name, urgent: urgent, note: cleanName(req.note || ''),
    reporterId: w.id, reporter: w.name, state: 'open', at: now, nextRing: now + (urgent ? HOUR : 6 * HOUR), rings: 1, stage: 'first',
    photo: keepMedia(path, ['Breakdowns', m.name || 'Loom'], stamp + ' photo.jpg', req.photo, 'image/jpeg'),
    audio: keepMedia(path, ['Breakdowns', m.name || 'Loom'], stamp + ' voice', req.audio, req.audioMime || 'audio/webm'),
    history: [{ at: now, what: 'reported', by: w.name }],
    no: nextTicketNo(),
  };
  ownWrite(path, d);
  d.id = id;
  b.open.push(summary(d));
  writeBoard(b, ps);
  saveTicket(d);
  ensureRingTimer();
  var rang = ring(repairers(ps, t.id, w.id, 'first'), 'ring', id, bdTitle(d), bdBody(d), 'repairs');
  // The back-up (main master) hears of it once, without ringing.
  ring(backupPeople(ps, t.id, w.id), 'note', id, '👀 ' + bdTitle(d), bdBody(d), 'repairs');
  return { id: id, rang: rang };
}

// A breakdown this card may act on: the repair people of its kind and the supervisors fix it;
// the worker who reported it (or a supervisor) confirms it.
function loadBd(id) {
  if (!RID.test(String(id || ''))) throw new Error('bad-id');
  var path = 'salary/jacquard/breakdowns/' + id;
  var d = ownRead(path);
  if (!d) throw new Error('not-found');
  d.id = id;
  return { d: d, path: path };
}

function saveBd(x, b, ps) {
  var d = x.d;
  var id = d.id;
  delete d.id;
  ownWrite(x.path, d);
  d.id = id;
  b.open = b.open.filter(function (s) { return s.id !== id; });
  if (d.state !== 'closed') b.open.push(summary(d));
  writeBoard(b, ps);
  saveTicket(d);
}

function bdRepaired(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var x = loadBd(req.id);
  var d = x.d;
  if (!mayRepair(w, d.type)) throw new Error('not-allowed');
  if (d.state !== 'open') throw new Error('not-open');
  var now = Date.now();
  if (!d.startedAt) {
    d.startedAt = now;
    d.startedBy = w.name;
    d.startedById = w.id;
  }
  d.state = 'repaired';
  d.repairedAt = now;
  d.repairedBy = w.name;
  d.repairedById = w.id;
  d.history = (d.history || []).concat([{ at: now, what: 'repaired', by: w.name, note: cleanName(req.note || '') }]);
  saveBd(x, readBoard(), ps);
  ring(repairers(ps, d.type, '', 'all'), 'stop', d.id);
  ring([d.reporterId], 'note', d.id, '✅ ' + d.machineName + ' repaired', w.name + ' says it is repaired. Check it and confirm.', 'home');
  return { state: d.state };
}

function bdConfirm(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var x = loadBd(req.id);
  var d = x.d;
  if (!(w.id === d.reporterId || w.supervisor)) throw new Error('not-allowed');
  if (d.state !== 'repaired') throw new Error('not-repaired');
  var now = Date.now();
  if (req.ok) {
    d.state = 'closed';
    d.closedAt = now;
    d.history = (d.history || []).concat([{ at: now, what: 'confirmed', by: w.name }]);
    saveBd(x, readBoard(), ps);
    return { state: d.state };
  }
  d.state = 'open';
  d.reopened = (d.reopened || 0) + 1;
  d.rings = (d.rings || 0) + 1;
  d.nextRing = now + (d.urgent ? HOUR : 6 * HOUR);
  d.history = (d.history || []).concat([{ at: now, what: 'not repaired', by: w.name, note: cleanName(req.note || '') }]);
  saveBd(x, readBoard(), ps);
  ring(repairers(ps, d.type, w.id, d.stage || 'first'), 'ring', d.id, '↩️ ' + bdTitle(d), w.name + ' says it is still not repaired.', 'repairs');
  return { state: d.state };
}

// I'm on it: the repair person has started. The ringing stops; he gets the reminders from now on.
function bdStart(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var x = loadBd(req.id);
  var d = x.d;
  if (!mayRepair(w, d.type)) throw new Error('not-allowed');
  if (d.state !== 'open') throw new Error('not-open');
  var now = Date.now();
  d.startedAt = now;
  d.startedBy = w.name;
  d.startedById = w.id;
  if (w.backup.indexOf(d.type) >= 0 && (d.stage || 'first') === 'first') {
    d.stage = 'master';
    d.passedAt = d.passedAt || now;
    d.passWhy = d.passWhy || 'took';
  }
  d.nextRing = now + (d.urgent ? HOUR : 6 * HOUR);
  d.history = (d.history || []).concat([{ at: now, what: 'started', by: w.name }]);
  saveBd(x, readBoard(), ps);
  ring(repairers(ps, d.type, w.id, 'all'), 'stop', d.id);
  return { state: d.state, startedAt: now };
}

// Need master: the first person can't fix it; the back-up's phone rings.
function bdPass(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var x = loadBd(req.id);
  var d = x.d;
  if (!mayRepair(w, d.type)) throw new Error('not-allowed');
  if (d.state !== 'open') throw new Error('not-open');
  if (!hasBackup(ps, d.type)) throw new Error('no-backup');
  var now = Date.now();
  passBd(d, now, 'asked', w.name, cleanName(req.note || ''));
  saveBd(x, readBoard(), ps);
  ring([w.id], 'stop', d.id);
  ring(repairers(ps, d.type, w.id, 'master'), 'ring', d.id, '🙋 ' + bdTitle(d), w.name + ' needs you: could not repair it.' + (d.note ? ' ' + d.note : ''), 'repairs');
  return { state: d.state, stage: d.stage };
}

function passBd(d, now, why, by, note) {
  d.stage = 'master';
  d.passedAt = now;
  d.passWhy = why;
  d.startedAt = 0;
  d.startedBy = '';
  d.startedById = '';
  d.rings = (d.rings || 0) + 1;
  d.nextRing = now + (d.urgent ? HOUR : 6 * HOUR);
  d.history = (d.history || []).concat([{ at: now, what: why === 'late' ? 'passed: nobody started' : 'passed to master', by: by, note: note || '' }]);
}

// How the repair people worked in the last days (for the back-up people and the supervisors):
// per person, jobs repaired, minutes to start and to repair, jobs passed to the master (asked or
// late), jobs the worker said were still not repaired.
function repairReport(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  if (!(w.supervisor || w.backup.length)) throw new Error('not-allowed');
  var days = Math.min(31, Math.max(1, Number(req.days) || 7));
  var since = Date.now() - days * 24 * HOUR;
  var kinds = w.supervisor ? null : w.backup;
  var rows = {};
  var row = function (id, name) {
    if (!rows[id]) rows[id] = { id: id, name: name || (ps.byId[id] && ps.byId[id].name) || '?', done: 0, startMin: 0, starts: 0, fixMin: 0, fixes: 0, asked: 0, late: 0, reopened: 0, open: 0 };
    return rows[id];
  };
  listDocs('salary/jacquard/breakdowns').forEach(function (d) {
    if (!(d.at >= since)) return;
    if (kinds && kinds.indexOf(d.type) < 0) return;
    (d.history || []).forEach(function (h) {
      if (h.what === 'passed to master') {
        var who = Object.keys(ps.byId).filter(function (id) { return ps.byId[id].name === h.by; })[0];
        if (who) row(who, h.by).asked++;
      }
    });
    if (d.passWhy === 'late') {
      Object.keys(ps.byId).forEach(function (id) {
        if (ps.byId[id].types.indexOf(d.type) >= 0 && hasBackup(ps, d.type)) row(id).late++;
      });
    }
    if (d.repairedById) {
      var r = row(d.repairedById, d.repairedBy);
      r.done++;
      var from = d.stage === 'master' && d.passedAt ? d.passedAt : d.at;
      if (d.startedAt && d.startedById === d.repairedById) {
        r.startMin += Math.max(0, Math.round((d.startedAt - from) / 60000));
        r.starts++;
      }
      r.fixMin += Math.max(0, Math.round((d.repairedAt - from) / 60000));
      r.fixes++;
      if (d.reopened) r.reopened += d.reopened;
    } else if (d.state === 'open' && d.startedById) {
      row(d.startedById, d.startedBy).open++;
    }
  });
  var out = Object.keys(rows).map(function (id) {
    var r = rows[id];
    return {
      name: r.name, done: r.done, open: r.open, asked: r.asked, late: r.late, reopened: r.reopened,
      startMin: r.starts ? Math.round(r.startMin / r.starts) : null,
      fixMin: r.fixes ? Math.round(r.fixMin / r.fixes) : null,
      helper: ps.byId[id] ? ps.byId[id].types.some(function (t) { return hasBackup(ps, t); }) : false,
    };
  }).sort(function (a, b) { return (b.helper - a.helper) || byName(a, b); });
  return { days: days, people: out };
}

// A saree fault goes to the workers of one loom (the supervisor ticks them; old cards send one).
// kind 'tell': the worker only has to see it; 'work': he does the work and says it is done.
var FAULT_MAX = 4;
var FAULT_WORDS = {
  tell: { en: ['🧵 Saree fault · from ', 'Look at it.'], hi: ['🧵 साड़ी खराबी · ', 'देख लीजिए।'], or: ['🧵 ଶାଢ଼ି ତ୍ରୁଟି · ', 'ଦେଖନ୍ତୁ।'] },
  work: { en: ['🔧 Saree fault, work to do · from ', 'Do the work, then tap Work done.'], hi: ['🔧 साड़ी खराबी, काम करना है · ', 'काम करके "काम हो गया" दबाइए।'], or: ['🔧 ଶାଢ଼ି ତ୍ରୁଟି, କାମ କରିବାକୁ · ', 'କାମ କରି "କାମ ହୋଇଗଲା" ଦବାନ୍ତୁ।'] },
};

function faultRing(f, id) {
  var words = FAULT_WORDS[f.kind];
  var where = f.machineName ? f.machineName + ': ' : '';
  if (!words) return ring([f.workerId], 'ring', id, '🧵 Saree fault · come to ' + f.by, where + (f.note || 'Come and see it.'), 'home');
  var byLang = {};
  ['hi', 'or'].forEach(function (l) { byLang[l] = { title: words[l][0] + f.by, body: where + (f.note || words[l][1]) }; });
  return ring([f.workerId], 'ring', id, words.en[0] + f.by, where + (f.note || words.en[1]), 'home', byLang);
}

function fault(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  if (!w.supervisor) throw new Error('not-allowed');
  var asked = Object.prototype.toString.call(req.workerIds) === '[object Array]' ? req.workerIds : [req.workerId];
  var ids = [];
  asked.forEach(function (x) {
    var k = String(x || '');
    if (ids.indexOf(k) < 0) ids.push(k);
  });
  if (!ids.length || ids.length > FAULT_MAX) throw new Error('bad-worker');
  var tos = ids.map(function (k) {
    var p = ps.byId[k];
    if (!p) throw new Error('bad-worker');
    return p;
  });
  var kind = req.kind === 'work' ? 'work' : req.kind === 'tell' ? 'tell' : '';
  var now = Date.now();
  var b = readBoard();
  b.faults = b.faults.filter(function (x) { return x.at > now - 24 * HOUR; });
  var made = tos.map(function (to) {
    var id = newId();
    var path = 'salary/jacquard/faults/' + id;
    var stamp = istDate(0) + ' ' + cleanName(to.name);
    var f = {
      workerId: to.id, worker: to.name, byId: w.id, by: w.name, machineName: cleanName(req.machineName || ''), note: cleanName(req.note || ''),
      state: 'calling', at: now, nextRing: now + FAULT_EVERY,
      photo: keepMedia(path, ['Saree faults', to.name], stamp + ' photo.jpg', req.photo, 'image/jpeg'),
      audio: keepMedia(path, ['Saree faults', to.name], stamp + ' voice', req.audio, req.audioMime || 'audio/webm'),
    };
    if (kind) f.kind = kind;
    if (tos.length > 1) f.group = tos.map(function (p) { return p.name; }).join(', ');
    ownWrite(path, f);
    f.id = id;
    b.faults.push(faultSummary(f));
    return f;
  });
  writeBoard(b, ps);
  ensureRingTimer();
  var rang = 0;
  made.forEach(function (f) { rang += faultRing(f, f.id); });
  return { id: made[0].id, ids: made.map(function (f) { return f.id; }), rang: rang };
}

function faultSummary(f) {
  return {
    id: f.id, workerId: f.workerId, worker: f.worker, byId: f.byId, by: f.by, machineName: f.machineName, note: f.note, state: f.state, at: f.at,
    nextRing: f.nextRing || 0, comingAt: f.comingAt || 0, photo: !!f.photo, audio: !!f.audio,
    kind: f.kind || '', group: f.group || '', doneAt: f.doneAt || 0, donePhoto: !!f.donePhoto,
  };
}

function faultComing(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  if (!RID.test(String(req.id || ''))) throw new Error('bad-id');
  var path = 'salary/jacquard/faults/' + req.id;
  var f = ownRead(path);
  if (!f) throw new Error('not-found');
  if (f.workerId !== w.id) throw new Error('not-allowed');
  if (f.state === 'calling' || f.state === 'missed') {
    f.state = 'coming';
    f.comingAt = Date.now();
    ownWrite(path, f);
    f.id = req.id;
    var b = readBoard();
    b.faults = b.faults.filter(function (x) { return x.id !== req.id; }).concat([faultSummary(f)]);
    writeBoard(b, ps);
    ring([w.id], 'stop', req.id);
    ring([f.byId], 'note', req.id, w.name + ' is coming', 'About the saree fault' + (f.machineName ? ' on ' + f.machineName : '') + '.', 'home');
  }
  return { state: 'coming' };
}

// The worker's answer to a new saree fault: 'seen' (only to tell him), 'doing' (work started),
// 'done' (work done, a photo with it if he likes). The ringing stops; the supervisor is told.
var FAULT_STEPS = { seen: ['calling', 'missed'], doing: ['calling', 'missed'], done: ['calling', 'missed', 'doing'] };

function faultReply(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  if (!RID.test(String(req.id || ''))) throw new Error('bad-id');
  var step = String(req.step || '');
  if (!FAULT_STEPS[step]) throw new Error('bad-step');
  var path = 'salary/jacquard/faults/' + req.id;
  var f = ownRead(path);
  if (!f) throw new Error('not-found');
  if (f.workerId !== w.id) throw new Error('not-allowed');
  if ((step === 'seen') !== (f.kind !== 'work')) throw new Error('bad-step');
  if (FAULT_STEPS[step].indexOf(f.state) < 0) return { state: f.state };
  var now = Date.now();
  f.state = step;
  if (!f.comingAt) f.comingAt = now;
  if (step === 'done') {
    f.doneAt = now;
    var pic = keepMedia(path, ['Saree faults', w.name], istDate(0) + ' ' + cleanName(w.name) + ' done.jpg', req.photo, 'image/jpeg');
    if (pic) f.donePhoto = pic;
  }
  ownWrite(path, f);
  f.id = req.id;
  var b = readBoard();
  b.faults = b.faults.filter(function (x) { return x.id !== req.id; }).concat([faultSummary(f)]);
  writeBoard(b, ps);
  ring([w.id], 'stop', req.id);
  var on = f.machineName ? ' (' + f.machineName + ')' : '';
  var say = step === 'seen' ? ['👀 ' + w.name + ' saw the saree fault' + on, 'देख लिया।']
    : step === 'doing' ? ['🔧 ' + w.name + ' is doing the work' + on, 'काम कर रहा है।']
      : ['✅ ' + w.name + ': work done' + on, 'काम हो गया।'];
  ring([f.byId], 'note', req.id, say[0], say[1], 'home');
  return { state: f.state };
}

// The office's meter reports for a supervisor's job card: weekly production, worker scorecard and
// beams finishing soon. Meters, names, looms and beam meters only, never money: the card works the
// reports out itself with the web app's own code.
var REPORT_DAYS = 70;
var REPORT_MAX_DAYS = 150;

function supReports(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  if (!w.supervisor) throw new Error('not-allowed');
  var today = istDate(0);
  var machines = listDocs('salary/jacquard/machines').map(function (m) {
    return {
      id: m.id, name: String(m.name || ''), active: m.active !== false, beams: m.beams || [],
      designs: (m.designs || []).map(function (d) { return { from: d.from, designId: d.designId }; }),
    };
  });
  var beams = listDocs('salary/jacquard/beams').map(function (b) {
    return {
      id: b.id, machineId: b.machineId, slot: b.slot, date: b.date, at: b.at || 0, meters: Number(b.meters) || 0, beamNo: String(b.beamNo || ''),
      finished: b.finished && b.finished.date ? { date: b.finished.date } : null,
    };
  });
  // The days the reports need: the last 10 weeks, and back to the oldest running beam (5 months at most).
  var from = istDate(-REPORT_DAYS);
  var floor = istDate(-REPORT_MAX_DAYS);
  var latest = {};
  beams.forEach(function (b) {
    var k = b.machineId + '/' + b.slot;
    var c = latest[k];
    if (!c || c.date < b.date || (c.date === b.date && (c.at || 0) < (b.at || 0))) latest[k] = b;
  });
  for (var k in latest) {
    var b = latest[k];
    if (!b.finished && b.date && b.date < from) from = b.date < floor ? floor : b.date;
  }
  var days = {};
  listDocs('salary/jacquard/days').forEach(function (d) {
    if (d.id < from || d.id > today) return;
    days[d.id] = { meters: d.meters || {}, stops: d.stops || {} };
  });
  var workers = listDocs('salary/jacquard/workers').map(function (x) { return { id: x.id, name: String(x.name || ''), kind: x.kind || '', active: x.active !== false }; });
  var names = {};
  var cfg = ownRead('salary/jacquard') || {};
  var dn = cfg.designNames || {};
  for (var id in dn) names[id] = { name: String((dn[id] && dn[id].name) || '') };
  return { today: today, from: from, machines: machines, beams: beams, days: days, workers: workers, designNames: names };
}

// At the start and end of a shift the worker marks each of his looms OK or Problem.
function shiftCheck(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var shift = req.shift === 'end' ? 'end' : 'start';
  var items = {};
  var n = 0;
  for (var k in req.items || {}) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(k) || ++n > 40) continue;
    items[k] = req.items[k] === 'ok' ? 'ok' : 'problem';
  }
  if (!n) throw new Error('no-looms');
  var date = istDate(0);
  var now = Date.now();
  ownWrite('salary/jacquard/shiftChecks/' + date + '_' + w.id + '_' + shift, { date: date, workerId: w.id, worker: w.name, shift: shift, at: now, items: items });
  var b = readBoard();
  var c = b.checks[w.id] && b.checks[w.id].date === date ? b.checks[w.id] : { date: date, name: w.name };
  c[shift] = now;
  b.checks[w.id] = c;
  // A Shift end report is the next worker's shift start: the board keeps each loom's last one.
  if (shift === 'end') {
    b.handover = b.handover || {};
    for (var mid in items) b.handover[mid] = { at: now, workerId: w.id, worker: w.name, state: items[mid] };
  }
  for (var hid in b.handover || {}) if (!(b.handover[hid].at > now - 3 * 24 * HOUR)) delete b.handover[hid];
  for (var id in b.checks) if (b.checks[id].date < addDay(date, -1)) delete b.checks[id];
  writeBoard(b, ps);
  return { saved: true };
}

// The photo or voice message of a breakdown or a fault, for whoever it concerns.
// The Office screen of the job card (opened with the master PIN) sends its office record's address
// instead of a card: that record exists only for the right master PIN, so the office may open all.
function isOffice(id) {
  if (!CARD.test(String(id || ''))) return false;
  var o = ownRead('salary/jacquard/cards/' + id);
  return !!(o && o.office === true);
}

function media(req) {
  var office = req.office ? isOffice(req.office) : false;
  if (req.office && !office) throw new Error('not-allowed');
  var ps = office ? null : people();
  var w = office ? null : whoIs(req.card, ps);
  if (!RID.test(String(req.id || ''))) throw new Error('bad-id');
  var path = (req.of === 'fault' ? 'salary/jacquard/faults/' : 'salary/jacquard/breakdowns/') + req.id;
  var d = ownRead(path);
  if (!d) throw new Error('not-found');
  var ok = office || (req.of === 'fault' ? w.supervisor || d.workerId === w.id : d.reporterId === w.id || mayRepair(w, d.type));
  if (!ok) throw new Error('not-allowed');
  var ref = (req.what === 'audio' ? d.audio : req.what === 'donePhoto' && req.of === 'fault' ? d.donePhoto : d.photo) || {};
  if (!ref.id) throw new Error('not-found');
  var blob = ourFile(ref.id, path).getBlob();
  return { mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// ---- Designs: the office sends a saree design to looms; the loom's workers copy it to the
// pendrive from the job card, load it on the loom and send a photo ----

var DESIGN_JOBS = 'salary/jacquard/designJobs';

// The file a loom takes from the pendrive: the office picks EP or BMP; a 960 loom takes BMP until then.
function pendriveAs(m) {
  if (m.pendriveAs === 'bmp' || m.pendriveAs === 'ep') return m.pendriveAs;
  return Number(m.jacquard) === 960 ? 'bmp' : 'ep';
}

function activeLooms() {
  return listDocs('salary/jacquard/machines')
    .filter(function (m) { return m.active !== false && m.name; })
    .map(function (m) { return { id: m.id, name: String(m.name), as: pendriveAs(m) }; })
    .sort(byName);
}

// The looms of a worker: those he wove on in the last 10 days (his job card's days); a supervisor: all.
function hisLooms(w, card, all) {
  if (w.supervisor) return all;
  var c = ownRead('salary/jacquard/cards/' + card) || {};
  var since = istDate(-10);
  var names = {};
  for (var date in c.days || {}) {
    if (date < since) continue;
    ((c.days[date] && c.days[date].m) || []).forEach(function (x) {
      names[Object.prototype.toString.call(x) === '[object Array]' ? x[0] : x && x.n] = true;
    });
  }
  return all.filter(function (m) { return names[m.name]; });
}

// Who wove on each loom in the last 10 days: { machineId: [workerId] }.
function loomWorkers(machineIds) {
  var want = {};
  machineIds.forEach(function (id) { want[id] = true; });
  var who = {};
  for (var n = 0; n < 10; n++) {
    var meters = (ownRead('salary/jacquard/days/' + istDate(-n)) || {}).meters || {};
    for (var mid in meters) {
      if (!want[mid]) continue;
      for (var wid in meters[mid]) if (meterValue(meters[mid][wid]) > 0) (who[mid] = who[mid] || {})[wid] = true;
    }
  }
  var out = {};
  for (var k in who) out[k] = Object.keys(who[k]);
  return out;
}

// Who wove on each loom on the last day its meters were typed (within 10 days): { machineId: [workerId] }.
function lastLoomWorkers() {
  var out = {};
  for (var n = 0; n < 10; n++) {
    var meters = (ownRead('salary/jacquard/days/' + istDate(-n)) || {}).meters || {};
    for (var mid in meters) {
      if (out[mid]) continue;
      var who = Object.keys(meters[mid] || {}).filter(function (wid) { return meterValue(meters[mid][wid]) > 0; });
      if (who.length) out[mid] = who;
    }
  }
  return out;
}

// The office sent a design to looms (its login just made the jobs): the looms' workers and the
// supervisors are told, one notification per loom.
function designAssign(req) {
  var ids = (req.ids || []).slice(0, 60);
  if (!ids.length) throw new Error('bad-id');
  var jobs = [];
  ids.forEach(function (id) {
    if (!/^[A-Za-z0-9]{8,40}$/.test(String(id || ''))) throw new Error('bad-id');
    var j = readDoc(DESIGN_JOBS + '/' + id, req.token);
    if (!j) throw new Error('not-found');
    if (j.state !== 'sent' || String(j.email || '').toLowerCase() !== tokenEmail(req.token) || !(j.at > Date.now() - HOUR)) throw new Error('not-allowed');
    j.id = id;
    jobs.push(j);
  });
  var ps = people();
  var by = loomWorkers(jobs.map(function (j) { return j.machineId; }));
  var sups = supervisors(ps);
  var rang = 0;
  jobs.forEach(function (j) {
    var who = (by[j.machineId] || []).concat(sups).filter(function (id, i, a) { return ps.byId[id] && a.indexOf(id) === i; });
    rang += ring(who, 'ring', 'design-' + j.machineId, '🎨 New design for ' + j.machineName,
      'Design ' + j.designNo + ' (v' + j.n + '): copy it to the pendrive, load it on the loom, then send a photo.', 'designs');
  });
  return { rang: rang };
}

function versionInfo(id) {
  var v = id ? ownRead('salary/jacquard/designFiles/' + id) : null;
  if (!v) return null;
  return {
    id: id, n: v.n, kind: v.kind, name: v.name || '', picks: v.picks || 0, feeders: v.feeders || '', remarks: v.remarks || '',
    ready: !!(v.file && v.file.state === 'kept'), audio: !!(v.audio && v.audio.state === 'kept'),
  };
}

function jobInfo(j) {
  return {
    id: j.id, designId: j.designId, designNo: j.designNo, versionId: j.versionId, n: j.n, machineId: j.machineId, machineName: j.machineName,
    state: j.state, at: j.at || 0, by: j.by || '', loadedAt: j.loadedAt || 0, loadedBy: j.loadedBy || '',
    redoBy: j.redoBy || '', redoAt: j.redoAt || 0, photo: !!(j.photo && j.photo.id),
  };
}

// Waiting on the loom: sent (to load) or checking (loaded, the supervisor checks the photo).
function waitingJob(j) {
  return j.state === 'sent' || j.state === 'checking';
}

// For the job card: his looms with the design on each, the designs waiting to be loaded, and the
// test files kept on his looms.
function designs(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var mine = hisLooms(w, req.card, activeLooms());
  var ids = {};
  mine.forEach(function (m) { ids[m.id] = true; });
  var lib = {};
  listDocs('salary/jacquard/designLib').forEach(function (d) { lib[d.id] = d; });
  var now = {};
  listDocs(DESIGN_JOBS).forEach(function (j) {
    if (!ids[j.machineId]) return;
    var m = now[j.machineId] || (now[j.machineId] = { current: null, pending: null });
    if (j.state === 'loaded' && (!m.current || j.loadedAt > m.current.loadedAt)) m.current = j;
    if (waitingJob(j) && (!m.pending || j.at > m.pending.at)) m.pending = j;
  });
  var vcache = {};
  var ver = function (id) {
    if (!(id in vcache)) vcache[id] = versionInfo(id);
    return vcache[id];
  };
  var looms = mine.map(function (m) {
    var x = now[m.id] || {};
    var cur = x.current;
    var pend = x.pending && !(cur && cur.loadedAt > x.pending.at) ? x.pending : null;
    var out = { id: m.id, name: m.name, as: m.as, current: cur ? jobInfo(cur) : null, pending: pend ? jobInfo(pend) : null };
    if (out.current) {
      var d = lib[cur.designId];
      out.current.latestN = d && d.latest ? d.latest.n || 0 : 0;
    }
    if (out.pending) out.pending.version = ver(pend.versionId);
    return out;
  });
  var tests = [];
  for (var id in lib) {
    var d = lib[id];
    if (d.kind !== 'test' || !d.latest || !d.latest.id) continue;
    var on = (d.machines || []).filter(function (mid) { return ids[mid]; });
    if (!on.length) continue;
    tests.push({ id: id, no: d.no || '', name: d.name || '', machines: on, version: ver(d.latest.id) });
  }
  tests.sort(function (a, b) { return String(a.no).localeCompare(String(b.no), 'en', { numeric: true }); });
  return { looms: looms, tests: tests, supervisor: !!w.supervisor };
}

// May this card open that version? A supervisor: any. A worker: a design sent to (or running on)
// one of his looms, or a test file kept on one of them.
function mayOpenVersion(w, card, v, vid) {
  if (w.supervisor) return true;
  var mine = hisLooms(w, card, activeLooms());
  var ids = {};
  mine.forEach(function (m) { ids[m.id] = true; });
  var d = ownRead('salary/jacquard/designLib/' + v.designId);
  if (d && d.kind === 'test' && (d.machines || []).some(function (mid) { return ids[mid]; })) return true;
  return listDocs(DESIGN_JOBS).some(function (j) {
    return j.versionId === vid && ids[j.machineId] && (waitingJob(j) || j.state === 'loaded');
  });
}

function designGet(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var vid = String(req.versionId || '');
  if (!/^[A-Za-z0-9]{8,40}$/.test(vid)) throw new Error('bad-id');
  var path = 'salary/jacquard/designFiles/' + vid;
  var v = ownRead(path);
  if (!v) throw new Error('not-found');
  if (!mayOpenVersion(w, req.card, v, vid)) throw new Error('not-allowed');
  var ref = (req.what === 'audio' ? v.audio : v.file) || {};
  if (ref.state !== 'kept' || !ref.id) throw new Error('not-found');
  var file = ourFile(ref.id, path);
  var blob = file.getBlob();
  return { name: v.name || file.getName(), kind: v.kind || '', mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// The design is on the loom: the worker sends a photo of the loom's screen, and the supervisor checks
// it. The design box stays on the job card until the supervisor approves (a supervisor's own: done).
function designLoaded(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var id = String(req.id || '');
  if (!/^[A-Za-z0-9]{8,40}$/.test(id)) throw new Error('bad-id');
  var path = DESIGN_JOBS + '/' + id;
  var j = ownRead(path);
  if (!j) throw new Error('not-found');
  if (j.state === 'loaded' || j.state === 'checking') return { state: j.state, already: true };
  if (j.state !== 'sent') throw new Error('not-open');
  var mine = hisLooms(w, req.card, activeLooms());
  if (!mine.some(function (m) { return m.id === j.machineId; })) throw new Error('not-allowed');
  if (!req.photo) throw new Error('no-photo');
  var now = Date.now();
  j.photo = keepMedia(path, ['Designs', 'Loaded', j.machineName || 'Loom'], istDate(0) + ' ' + cleanName(j.machineName || 'Loom') + ' ' + cleanName(j.designNo || '') + '.jpg', req.photo, 'image/jpeg');
  j.loadedAt = now;
  j.loadedBy = w.name;
  j.loadedById = w.id;
  var sups = supervisors(ps).filter(function (x) { return x !== w.id; });
  var who = (loomWorkers([j.machineId])[j.machineId] || []).concat(supervisors(ps));
  ring(who.filter(function (x) { return x !== w.id; }), 'stop', 'design-' + j.machineId, '', '', 'designs');
  if (w.supervisor) {
    j.state = 'loaded';
    j.approvedAt = now;
    j.approvedBy = w.name;
    ownWrite(path, j);
    ring(sups, 'note', 'loaded-' + j.machineId, '✅ ' + j.machineName + ': design ' + j.designNo + ' loaded', 'By ' + w.name + '.', 'designs');
    return { state: 'loaded' };
  }
  j.state = 'checking';
  ownWrite(path, j);
  ring(sups, 'ring', 'check-' + j.machineId, '📷 Check design on ' + j.machineName, 'Design ' + j.designNo + ' loaded by ' + w.name + '. Look at the photo and approve it.', 'designs');
  return { state: 'checking' };
}

// The worker who loaded it hears the answer; the supervisors' ringing stops.
function afterCheck(j, ps, byId) {
  ring(supervisors(ps).filter(function (x) { return x !== byId; }), 'stop', 'check-' + j.machineId, '', '', 'designs');
  if (j.state === 'loaded') {
    if (j.loadedById && j.loadedById !== byId) ring([j.loadedById], 'note', 'loaded-' + j.machineId, '✅ ' + j.machineName + ': design ' + j.designNo + ' approved', 'By ' + j.approvedBy + '.', 'designs');
  } else {
    var who = (loomWorkers([j.machineId])[j.machineId] || []).concat(j.loadedById ? [j.loadedById] : []);
    ring(who.filter(function (x, i, a) { return x !== byId && ps.byId[x] && a.indexOf(x) === i; }), 'ring', 'design-' + j.machineId,
      '🎨 Load design ' + j.designNo + ' again on ' + j.machineName, 'Asked by ' + j.redoBy + '. Load it again and send a new photo.', 'designs');
  }
}

// The supervisor on his job card: approve the photo (the design box goes) or ask to load it again.
function designCheck(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  if (!w.supervisor) throw new Error('not-allowed');
  var id = String(req.id || '');
  if (!/^[A-Za-z0-9]{8,40}$/.test(id)) throw new Error('bad-id');
  var path = DESIGN_JOBS + '/' + id;
  var j = ownRead(path);
  if (!j) throw new Error('not-found');
  if (j.state !== 'checking') return { state: j.state, already: true };
  var now = Date.now();
  if (req.ok) {
    j.state = 'loaded';
    j.approvedAt = now;
    j.approvedBy = w.name;
  } else {
    j.state = 'sent';
    j.redoAt = now;
    j.redoBy = w.name;
  }
  ownWrite(path, j);
  afterCheck(j, ps, w.id);
  return { state: j.state };
}

// The supervisor sees the worker's photo of the loom's screen.
function designJobPhoto(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  if (!w.supervisor) throw new Error('not-allowed');
  var id = String(req.id || '');
  if (!/^[A-Za-z0-9]{8,40}$/.test(id)) throw new Error('bad-id');
  var path = DESIGN_JOBS + '/' + id;
  var j = ownRead(path);
  if (!j || !j.photo || !j.photo.id) throw new Error('not-found');
  var blob = ourFile(j.photo.id, path).getBlob();
  return { mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

// The office approved (or asked again) in the app just now: the same news to the phones.
function designChecked(req) {
  var id = String(req.id || '');
  if (!/^[A-Za-z0-9]{8,40}$/.test(id)) throw new Error('bad-id');
  var j = readDoc(DESIGN_JOBS + '/' + id, req.token);
  if (!j) throw new Error('not-found');
  var at = j.state === 'loaded' ? j.approvedAt : j.state === 'sent' ? j.redoAt : 0;
  if (String(j.checkEmail || '').toLowerCase() !== tokenEmail(req.token) || !(Number(at) > Date.now() - HOUR)) throw new Error('not-allowed');
  var ps = people();
  afterCheck(j, ps, '');
  return { ok: true };
}

// Every 15 minutes: rings again what is still open (each hour, or 6 hours when it can wait) and a
// saree fault nobody answered (each 15 minutes, for 2 hours).
function ringDue() {
  var now = Date.now();
  var props = PropertiesService.getScriptProperties();
  props.setProperty('ringTick', String(now));
  // My Tasks first, so a problem in the repairs check can't hold them up: new tasks from the
  // inbox folder, then the alerts.
  try {
    taskInbox(now);
    props.deleteProperty('inboxError');
  } catch (e) {
    props.setProperty('inboxError', String((e && e.message) || e).slice(0, 200));
  }
  try {
    taskAlerts(now, props);
    props.deleteProperty('taskError');
  } catch (e) {
    props.setProperty('taskError', String((e && e.message) || e).slice(0, 200));
  }
  try {
    withLock(function () { return syncStaff(now); });
    props.deleteProperty('staffError');
  } catch (e) {
    props.setProperty('staffError', String((e && e.message) || e).slice(0, 200));
  }
  // The beam check reads many records, so it runs before the lock; its result is saved with it.
  var biram = null;
  if (!(readBoard().biramAt > now - HOUR)) {
    try {
      biram = {};
      rebuildBiram(biram, now);
      props.deleteProperty('biramError');
    } catch (e) {
      biram = null;
      // try again next time; Check it works shows what went wrong
      props.setProperty('biramError', String((e && e.message) || e).slice(0, 200));
    }
  }
  return withLock(function () { return ringDueNow(now, biram, props); });
}

function ringDueNow(now, biram, props) {
  var b = readBoard();
  var was = JSON.stringify(b.open);
  if (biram) {
    b.biram = biram.biram;
    b.biramAt = biram.biramAt;
  }
  try {
    rebuildRepairs(b);
    props.deleteProperty('repairError');
  } catch (e) {
    props.setProperty('repairError', String((e && e.message) || e).slice(0, 200));
  }
  var biramChanged = !!biram || JSON.stringify(b.open) !== was;
  var due = b.open.filter(function (s) { return s.state === 'open' && s.nextRing <= now; });
  // Nobody started it in time: it goes to the back-up (main master).
  var late = b.open.filter(function (s) {
    return s.state === 'open' && (s.stage || 'first') === 'first' && !s.startedAt && now - s.at >= (s.urgent ? PASS_URGENT : PASS_WAIT);
  });
  var calls = b.faults.filter(function (f) { return f.state === 'calling' && f.nextRing <= now; });
  if (!due.length && !calls.length && !late.length) {
    if (biramChanged) writeBoard(b, people());
    return { rang: 0 };
  }
  var ps = people();
  var rang = 0;
  var passed = {};
  late.forEach(function (s) {
    if (!hasBackup(ps, s.type)) return;
    var x = loadBd(s.id);
    var d = x.d;
    if (d.state !== 'open' || (d.stage || 'first') !== 'first' || d.startedAt) return;
    passBd(d, now, 'late', 'timer', '');
    saveBd(x, b, ps);
    passed[d.id] = true;
    var mins = Math.round((now - d.at) / 60000);
    rang += ring(repairers(ps, d.type, d.reporterId, 'master'), 'ring', d.id, '⏱️ ' + bdTitle(d), 'Nobody started it in ' + mins + ' minutes. ' + bdBody(d), 'repairs');
  });
  var quiet = quietNow(now);
  due.forEach(function (s) {
    if (passed[s.id]) return;
    var x = loadBd(s.id);
    var d = x.d;
    if (d.state !== 'open') return;
    if (quiet) {
      // Night: no reminder now; it rings at 8:30 AM if still open.
      d.nextRing = nextMorning(now);
      saveBd(x, b, ps);
      return;
    }
    d.rings = (d.rings || 0) + 1;
    d.nextRing = now + (d.urgent ? HOUR : 6 * HOUR);
    var since = Math.max(1, Math.round((now - d.at) / HOUR));
    saveBd(x, b, ps);
    // Once someone started it, only he gets the reminder.
    var who = d.startedById ? [d.startedById] : repairers(ps, d.type, d.reporterId, d.stage || 'first');
    rang += ring(who, 'ring', d.id, '⏰ ' + bdTitle(d), 'Still not repaired after ' + since + ' hour' + (since > 1 ? 's' : '') + '. ' + bdBody(d), 'repairs');
  });
  calls.forEach(function (s) {
    var path = 'salary/jacquard/faults/' + s.id;
    var f = ownRead(path);
    if (!f || f.state !== 'calling') return;
    if (now - f.at > FAULT_FOR) f.state = 'missed';
    else if (quiet) f.nextRing = now + FAULT_EVERY;
    else {
      f.nextRing = now + FAULT_EVERY;
      rang += faultRing(f, s.id);
    }
    ownWrite(path, f);
    f.id = s.id;
    b.faults = b.faults.filter(function (x) { return x.id !== s.id; }).concat([faultSummary(f)]);
  });
  writeBoard(b, ps);
  return { rang: rang };
}

// ---- My Tasks (the master's personal task organiser) ----
// The app works out its alerts for the next two weeks and saves them at mytasks/me/plan/alerts.
// Every 15 minutes the alerts that are due go to the phones the master turned on in My Tasks.
// These phones are kept apart from the Production phones ('t:' instead of 'p:').

var TASK_PLAN = 'mytasks/me/plan/alerts';
var TASK_APP = /^https:\\/\\/[a-z0-9-]{1,63}\\.(web\\.app|firebaseapp\\.com)\\/$/;

// The family the master adds in My Tasks (Settings › Family) each have a My Tasks of their own, at
// mytasks/{their login's uid}; the master's is mytasks/me. A phone turned on in My Tasks gets the
// alerts of the login that turned it on.
var TEAM = 'mytasks/_people';
var SHARED_TASKS = 'mytasks/_shared/tasks';
var UID = /^[A-Za-z0-9]{10,64}$/;

// The uid inside the login token. Read only after Firebase has accepted the token.
function tokenUid(token) {
  var part = String(token || '').split('.')[1] || '';
  while (part.length % 4) part += '=';
  var j = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(part)).getDataAsString());
  return String(j.user_id || j.sub || '');
}

function team() {
  var t = ownRead(TEAM) || {};
  return { master: t.master || {}, people: t.people || [], uids: t.uids || [] };
}

// Whose My Tasks a login opens: 'me' for the master, else a family member's own uid (Firebase's
// rules let only that person read it, so its answer tells them apart).
function taskSpace(token) {
  try {
    checkMaster(token);
    return 'me';
  } catch (e) {
    if (String(e.message) === 'login-expired') throw e;
  }
  var uid = '';
  try {
    uid = tokenUid(token);
  } catch (x) {
    uid = '';
  }
  if (!UID.test(uid) || team().uids.indexOf(uid) < 0) throw new Error('not-family');
  readDoc('mytasks/' + uid, token); // throws when this login may not open it
  return uid;
}

function spaceOf(uid, tm) {
  return uid && uid === tm.master.uid ? 'me' : uid;
}

function nameIn(tm, uid) {
  if (uid && uid === tm.master.uid) return String(tm.master.name || '');
  for (var i = 0; i < tm.people.length; i++) if (tm.people[i].uid === uid) return String(tm.people[i].name || '');
  return '';
}

function taskPhoneOn(req) {
  var space = taskSpace(req.token);
  var fcm = String(req.fcm || '');
  if (fcm.length < 20 || fcm.length > 500) throw new Error('bad-token');
  PropertiesService.getScriptProperties().setProperty('t:' + shortHash(fcm), JSON.stringify({ fcm: fcm, space: space, at: Date.now() }));
  ensureRingTimer();
  return { registered: true };
}

function taskPhoneOff(req) {
  taskSpace(req.token);
  PropertiesService.getScriptProperties().deleteProperty('t:' + shortHash(String(req.fcm || '')));
  return { removed: true };
}

// The phones turned on in one My Tasks ('me' when not given; phones from before families had none).
function taskPhones(space) {
  var want = space || 'me';
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = [];
  for (var k in all) {
    if (k.indexOf('t:') !== 0) continue;
    try {
      var v = JSON.parse(all[k]);
      if (v && v.fcm && (v.space || 'me') === want) out.push({ key: k, fcm: v.fcm });
    } catch (x) {}
  }
  return out;
}

function taskAlertTest(req) {
  var list = taskPhones(taskSpace(req.token));
  if (!list.length) return { sent: 0 };
  return { sent: sendTask(list, 'My Tasks', 'Alerts work. Your top 3 will come like this at 8 AM.', 'mt-test', '') };
}

// Sends one alert to each phone; a phone that was removed is forgotten. Returns how many went.
function sendTask(list, title, body, tag, link) {
  var auth = ScriptApp.getOAuthToken();
  var data = { title: String(title).slice(0, 120), body: String(body).slice(0, 300), tag: String(tag).slice(0, 80) };
  if (link) data.link = link;
  var reqs = list.map(function (p) {
    return {
      url: 'https://fcm.googleapis.com/v1/projects/' + PROJECT + '/messages:send',
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + auth, 'x-goog-user-project': PROJECT },
      payload: JSON.stringify({ message: { token: p.fcm, data: data, webpush: { headers: { Urgency: 'high', TTL: '21600' } } } }),
    };
  });
  var res = UrlFetchApp.fetchAll(reqs);
  var props = PropertiesService.getScriptProperties();
  var sent = 0;
  res.forEach(function (r, i) {
    var code = r.getResponseCode();
    if (code === 200) return sent++;
    if (code === 404 || /UNREGISTERED/.test(r.getContentText())) props.deleteProperty(list[i].key);
  });
  return sent;
}

// Alerts whose time has come (up to 2 hours late, so a missed run still sends them), each once,
// for the master's My Tasks and each family member's.
function taskAlerts(now, props) {
  var spaces = ['me'];
  var tm = team();
  tm.uids.forEach(function (uid) {
    var sp = spaceOf(uid, tm);
    if (UID.test(sp) && spaces.indexOf(sp) < 0) spaces.push(sp);
  });
  var sentIds = {};
  try {
    sentIds = JSON.parse(props.getProperty('tSent') || '{}') || {};
  } catch (x) {
    sentIds = {};
  }
  var n = 0;
  var count = Object.keys(sentIds).length;
  var any = false;
  spaces.forEach(function (sp) {
    var list = taskPhones(sp);
    if (!list.length) return;
    var plan = ownRead(sp === 'me' ? TASK_PLAN : 'mytasks/' + sp + '/plan/alerts');
    if (!plan || !plan.list || !plan.list.length) return;
    var link = TASK_APP.test(String(plan.app || '')) ? plan.app : '';
    var key = function (a) { return (sp === 'me' ? '' : sp + ':') + String(a.id); };
    var due = plan.list.filter(function (a) {
      var at = Number(a && a.at) || 0;
      return a && a.id && at <= now && at > now - 2 * HOUR && !sentIds[key(a)];
    });
    due.slice(0, 10).forEach(function (a) {
      any = true;
      sentIds[key(a)] = now;
      if (sendTask(list, a.title || 'My Tasks', a.body || '', 'mt-' + String(a.id).slice(0, 60), link)) n++;
    });
  });
  var keep = {};
  for (var k in sentIds) if (sentIds[k] > now - 3 * 24 * HOUR) keep[k] = sentIds[k];
  if (any || Object.keys(keep).length !== count) props.setProperty('tSent', JSON.stringify(keep));
  return n;
}

// ---- My Tasks inbox ----
// Claude Duet adds a task by putting a small file in "Tashi files/My Tasks inbox" in this Gmail's
// Drive. Only files this Gmail owns are read. Each file only ever adds a new task: a task already
// added is never changed. The file then moves to "Added" (or "Not added" if it can't be read),
// so nothing is deleted. File: {"title": "...", "due": "2026-12-20", "area": "factory",
// "owner": "me", "note": "...", "bill": true, "amount": 4500}; only the title is needed.
var TASK_INBOX = ['My Tasks inbox'];
var TASK_LIST = 'mytasks/me/tasks';
var TASK_AREAS = { factory: 1, textile: 1, trading: 1, family: 1, self: 1 };
var TASK_OWNERS = { me: 1, supervisor: 1, master: 1, dad: 1, claude: 1 };
var TASK_FILE_BYTES = 8 * 1024;
var TASK_PER_RUN = 20;

function taskFromFile(raw, now) {
  if (!raw || typeof raw !== 'object' || Object.prototype.toString.call(raw) === '[object Array]') return null;
  var title = String(raw.title || '').replace(/\\s+/g, ' ').trim().slice(0, 200);
  if (!title) return null;
  var due = String(raw.due || '');
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(due) || isNaN(Date.parse(due + 'T00:00:00Z'))) due = '';
  var amount = Math.max(0, Math.min(100000000, Math.round(Number(raw.amount) || 0)));
  var bill = raw.bill === true || amount > 0;
  return {
    title: title,
    note: String(raw.note || '').trim().slice(0, 2000),
    area: TASK_AREAS.hasOwnProperty(raw.area) ? String(raw.area) : 'factory',
    owner: TASK_OWNERS.hasOwnProperty(raw.owner) ? String(raw.owner) : 'me',
    due: due,
    repeat: null,
    bill: bill,
    amount: bill ? amount : 0,
    steps: [],
    media: [],
    status: 'open',
    chases: [],
    log: {},
    timer: { start: 0, mins: 0 },
    firstTop: '',
    deletedAt: 0,
    from: 'claude',
    createdAt: now,
    createdYmd: new Date(now + IST_OFF).toISOString().slice(0, 10),
  };
}

// Adds the record only if there is none with that id yet (true), else leaves it alone (false).
function ownCreate(list, id, data) {
  var r = UrlFetchApp.fetch(docUrl(list) + '?documentId=' + encodeURIComponent(id), {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ fields: encodeFields(data) }),
    muteHttpExceptions: true,
  });
  var code = r.getResponseCode();
  if (code === 200) return true;
  if (code === 409) return false;
  throw new Error('firebase-' + code);
}

function taskInbox(now) {
  var inbox = folderFor(TASK_INBOX);
  var me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  if (!me) return 0;
  // Collected first, so moving files doesn't upset the list being read.
  var mine = [];
  var files = inbox.getFiles();
  while (files.hasNext() && mine.length < TASK_PER_RUN) {
    var f = files.next();
    var owner = '';
    try {
      owner = String(f.getOwner().getEmail() || '').toLowerCase();
    } catch (x) {
      owner = '';
    }
    if (owner === me) mine.push(f); // someone else's file is never read
  }
  var done = null;
  var bad = null;
  var n = 0;
  mine.forEach(function (f) {
    var task = null;
    if (f.getSize() <= TASK_FILE_BYTES) {
      try {
        task = taskFromFile(JSON.parse(f.getBlob().getDataAsString()), now);
      } catch (x) {
        task = null;
      }
    }
    if (!task) {
      f.moveTo(bad || (bad = folderFor(TASK_INBOX.concat(['Not added']))));
      return;
    }
    if (ownCreate(TASK_LIST, 'cd' + sha256hex('inbox:' + f.getId()).slice(0, 18), task)) n++;
    f.moveTo(done || (done = folderFor(TASK_INBOX.concat(['Added']))));
  });
  return n;
}

// ---- My Tasks: tasks given to factory staff and to family ----
// A task in My Tasks whose owner is 'w:{worker id}' goes to that worker's Job Card app: the text is
// put into Hindi and Odia by Google Translate, the phone sounds once (only a notification at night,
// as for every ring), and the worker taps Done there. Each worker's tasks are kept in a private
// record at salary/jacquard/cards/{sha256('cashbook-tasks:' + card)}, which only his card can
// find, as with his saree faults.

var STAFF_LANGS = ['hi', 'or'];
var STAFF_TEXT = 700;
var STAFF_DONE_FOR = 24 * HOUR;
var STAFF_PHOTO_CHARS = 800000;
var NEW_TASK = { en: '📋 New task', hi: '📋 नया काम', or: '📋 ନୂଆ କାମ' };
var CHASE_TASK = { en: '⏰ Reminder', hi: '⏰ काम याद दिलाया', or: '⏰ କାମ ମନେ ପକାଇଲେ' };

function staffPath(card) {
  return 'salary/jacquard/cards/' + sha256hex('cashbook-tasks:' + card);
}

// Changes only the fields given (the rest of the record stays), and only if the record is there.
function ownPatch(path, data) {
  var mask = Object.keys(data).map(function (k) { return 'updateMask.fieldPaths=' + encodeURIComponent(k); }).join('&');
  var r = UrlFetchApp.fetch(docUrl(path) + '?' + mask + '&currentDocument.exists=true', {
    method: 'patch',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ fields: encodeFields(data) }),
    muteHttpExceptions: true,
  });
  if (r.getResponseCode() !== 200) throw new Error('firebase-' + r.getResponseCode());
}

function translate(text, lang) {
  try {
    return String(LanguageApp.translate(text, '', lang) || '') || text;
  } catch (e) {
    return text; // the English stays, so the task still goes
  }
}

function staffText(t) {
  var note = String(t.note || '').trim();
  return (String(t.title || '').trim() + (note ? '\\n' + note : '')).slice(0, STAFF_TEXT);
}

function staffWorker(t) {
  var o = String(t.owner || '');
  return o.indexOf('w:') === 0 ? o.slice(2) : '';
}

function hasVoice(t) {
  return (t.media || []).some(function (m) { return m && m.kind === 'voice'; });
}

function taskWords(head, s) {
  var out = {};
  out.en = { title: head.en, body: s.en };
  STAFF_LANGS.forEach(function (l) { out[l] = { title: head[l], body: s[l] || s.en }; });
  return out;
}

// The workers My Tasks can give a task to (master only), with whether his Job Card app rings.
function staffList(req) {
  checkMaster(req.token);
  var ps = people();
  var rings = {};
  appPhones(Object.keys(ps.byId)).forEach(function (p) { rings[p.worker] = true; });
  return {
    staff: Object.keys(ps.byId)
      .map(function (id) { var w = ps.byId[id]; return { id: id, name: w.name, supervisor: w.supervisor, phone: !!rings[id] }; })
      .sort(byName),
  };
}

// Puts every staff task where its worker sees it: new and changed text translated, a new task
// sounded on his phone, each worker's private list rewritten when it changed.
function syncStaff(now) {
  var props = PropertiesService.getScriptProperties();
  var sigs = {};
  try {
    sigs = JSON.parse(props.getProperty('stw') || '{}') || {};
  } catch (x) {
    sigs = {};
  }
  var tasks = listDocs(TASK_LIST).filter(function (t) { return staffWorker(t); });
  if (!tasks.length && !Object.keys(sigs).length) return 0;
  var ps = people();
  var lists = {};
  var sent = 0;
  tasks.forEach(function (t) {
    var wid = staffWorker(t);
    var w = ps.byId[wid];
    if (!w || t.repeat || t.deletedAt || t.status === 'dropped') return;
    var s = t.staff || {};
    var open = t.status !== 'done';
    if (!open && !(Number(t.doneAt) > now - STAFF_DONE_FOR)) return;
    var change = {};
    var en = staffText(t);
    if (open && s.en !== en) {
      change.en = en;
      STAFF_LANGS.forEach(function (l) { change[l] = translate(en, l); });
    }
    if (open && (!s.sentAt || s.worker !== wid)) {
      var words = {};
      for (var k in s) words[k] = s[k];
      for (var c in change) words[c] = change[c];
      if (ring([wid], 'note', 'mt' + t.id, NEW_TASK.en, en, 'home', taskWords(NEW_TASK, words))) sent++;
      change.sentAt = now;
      change.worker = wid;
    }
    if (Object.keys(change).length) {
      var next = {};
      for (var a in s) next[a] = s[a];
      for (var b in change) next[b] = change[b];
      ownPatch(TASK_LIST + '/' + t.id, { staff: next });
      s = next;
    }
    (lists[wid] = lists[wid] || []).push({
      id: t.id,
      en: s.en || en,
      hi: s.hi || '',
      or: s.or || '',
      due: String(t.due || ''),
      at: Number(t.createdAt) || 0,
      voice: hasVoice(t),
      state: open ? 'open' : 'done',
      doneAt: open ? 0 : Number(t.doneAt) || 0,
    });
  });
  var ids = {};
  Object.keys(sigs).concat(Object.keys(lists)).forEach(function (id) { ids[id] = true; });
  var keep = {};
  Object.keys(ids).forEach(function (wid) {
    var w = ps.byId[wid];
    if (!w) return;
    var list = (lists[wid] || []).sort(function (x, y) { return x.at - y.at; });
    var sig = shortHash(w.card + JSON.stringify(list));
    if (sigs[wid] !== sig) ownWrite(staffPath(w.card), { tasksDoc: true, at: now, tasks: list });
    if (list.length) keep[wid] = sig;
  });
  props.setProperty('stw', JSON.stringify(keep));
  return sent;
}

function staffSync(req) {
  checkMaster(req.token);
  return { sent: withLock(function () { return syncStaff(Date.now()); }) };
}

function staffTask(id) {
  if (!RID.test(String(id || ''))) throw new Error('bad-id');
  var t = ownRead(TASK_LIST + '/' + id);
  if (!t) throw new Error('no-task');
  t.id = id;
  return t;
}

// The master's Chase: the worker's phone sounds again.
function staffChase(req) {
  checkMaster(req.token);
  var t = staffTask(req.id);
  var wid = staffWorker(t);
  if (!wid || t.status === 'done') throw new Error('not-staff');
  var s = t.staff || {};
  var en = s.en || staffText(t);
  return { sent: ring([wid], 'note', 'mt' + t.id, CHASE_TASK.en, en, 'home', taskWords(CHASE_TASK, s.en ? s : { en: en })) };
}

// The worker taps Done (a photo with it if he likes): the task closes in My Tasks too.
function staffTaskDone(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var t = staffTask(req.id);
  if (staffWorker(t) !== w.id) throw new Error('not-yours');
  if (t.status === 'done') return { done: true };
  var now = Date.now();
  var media = (t.media || []).slice();
  var photo = String(req.photo || '');
  if (photo) {
    if (photo.length > STAFF_PHOTO_CHARS || !/^[A-Za-z0-9+/=]+$/.test(photo)) throw new Error('bad-photo');
    var mid = newId();
    ownWrite('mytasks/me/media/' + mid, { kind: 'photo', data: 'data:image/jpeg;base64,' + photo, at: now });
    media.push({ id: mid, kind: 'photo' });
  }
  var s = t.staff || {};
  var next = {};
  for (var k in s) next[k] = s[k];
  next.doneAt = now;
  next.doneBy = w.id;
  var timer = t.timer || {};
  ownPatch(TASK_LIST + '/' + t.id, { status: 'done', doneAt: now, doneMins: Math.round(Number(timer.mins) || 0), timer: { start: 0, mins: 0 }, media: media, staff: next });
  try {
    withLock(function () { return syncStaff(now); });
  } catch (e) {
    // his list catches up at the next 15-minute run
  }
  var list = taskPhones('me');
  if (list.length) sendTask(list, '✅ ' + w.name + ' did it' + (photo ? ' 📷' : ''), String(t.title || ''), 'mt-done-' + t.id, taskLink());
  return { done: true };
}

function taskLink() {
  var plan = null;
  try {
    plan = ownRead(TASK_PLAN);
  } catch (e) {
    plan = null;
  }
  var app = plan && String(plan.app || '');
  return TASK_APP.test(app) ? app : '';
}

// The voice note the master recorded on a staff task, for the worker's phone to play.
function staffTaskVoice(req) {
  var w = whoIs(req.card, people());
  var t = staffTask(req.id);
  if (staffWorker(t) !== w.id) throw new Error('not-yours');
  var m = (t.media || []).filter(function (x) { return x && x.kind === 'voice'; })[0];
  if (!m || !RID.test(String(m.id || ''))) throw new Error('no-voice');
  var d = ownRead('mytasks/me/media/' + m.id);
  var data = String((d && d.data) || '');
  var hit = /^data:([a-z0-9.+\\/-]{3,40})(;[^,]*)?;base64,/i.exec(data);
  if (!hit) throw new Error('no-voice');
  return { mime: hit[1], data: data.slice(hit[0].length) };
}

// A task one family member gave another: the other's phones hear of it (new, done or a chase).
var SHARED_WHAT = { new: '📋 {n} gave you a task', done: '✅ {n} did it', chase: '⏰ {n} reminds you' };

function sharedNotify(req) {
  var id = String(req.id || '');
  if (!/^sh[A-Za-z0-9]{10,40}$/.test(id)) throw new Error('bad-id');
  var what = SHARED_WHAT.hasOwnProperty(req.what) ? String(req.what) : '';
  if (!what) throw new Error('bad-request');
  var t = readDoc(SHARED_TASKS + '/' + id, req.token); // Firebase lets only the two of them read it
  if (!t) throw new Error('no-task');
  var uid = tokenUid(req.token);
  var other = t.giver === uid ? t.taker : t.taker === uid ? t.giver : '';
  if (!other || other === uid) throw new Error('not-allowed');
  var props = PropertiesService.getScriptProperties();
  var key = 'shn:' + shortHash(id + what);
  var last = Number(props.getProperty(key) || 0);
  var now = Date.now();
  if (last > now - 60000) return { sent: 0 };
  props.setProperty(key, String(now));
  var tm = team();
  var name = nameIn(tm, uid) || 'Family';
  var list = taskPhones(spaceOf(other, tm));
  if (!list.length) return { sent: 0 };
  return { sent: sendTask(list, SHARED_WHAT[what].replace('{n}', name), String(t.title || ''), 'mt-sh-' + id.slice(0, 40), taskLink()) };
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
`,It=`https://script.google.com/home/usersettings`;function Lt({ctx:e,onClose:n}){let{toast:r,name:i}=e,[o,l]=P({ready:!1,data:null});O(()=>a.watchSettings(l),[]);let u=o.data&&o.data.url||``,[d,f]=P(``);O(()=>{o.ready&&f(e=>e||u)},[o.ready,u]);let[h,g]=P(null),[_,v]=P(!1),[b,x]=P(!1);O(()=>{o.ready&&u&&!h&&!_&&E(u)},[o.ready,u]);let S=location.origin+`/cashbook/`,w=p&&p.projectId||`trial`;async function T(e,t){try{await navigator.clipboard.writeText(e),r(t+` copied. Paste it in the script editor.`)}catch{r(`Could not copy here. Try on a computer.`)}}async function E(e){v(!0);try{g(await a.ping(e))}catch(e){g({error:t(e)})}v(!1)}async function k(){let e=d.trim();if(!c(e))return r(`Paste the Web app link: it starts with https://script.google.com/macros/s/ and ends with /exec.`);v(!0);try{await a.saveUrl(e,i),r(`Saved.`)}catch(e){return v(!1),r(m(e))}await E(e)}async function A(){x(!0);try{let e=await a.update(u);r(e.same?`The script is already up to date.`:`Script updated.`),D(),await new Promise(e=>setTimeout(e,2e3)),await E(u)}catch(e){g({...h,updateError:t(e)})}x(!1)}let M=h&&!h.error&&(h.version||0)<24,N=I(`div`,{class:`row`,style:`gap:8px;margin:6px 0`,children:[I(`button`,{class:`btn small alt`,onClick:()=>T(C(Pt,{project:w,app:S}),`The script`),children:`Copy script`}),I(`button`,{class:`btn small alt`,onClick:()=>T(Ft,`The settings`),children:`Copy settings`})]});return I(y,{title:`Google Drive`,onClose:n,children:[I(`p`,{class:`small`,style:`margin-top:-6px`,children:[`Beam card photos and bank statement files are kept in your other Gmail's Google Drive, in a folder called `,I(`b`,{children:`Tashi files`}),`, through a small Google script in that Gmail. It also sends the Production app's Beam finished notifications.`]}),I(`div`,{class:`card`,children:[I(`h3`,{class:`h3`,children:`Now`}),!u&&I(`p`,{class:`small out`,children:`Not set up yet.`}),u&&I(j,{children:[I(`p`,{class:`small`,style:`word-break:break-all;margin:0 0 8px`,children:[`Linked: `,u]}),I(`button`,{class:`btn small alt`,disabled:_,onClick:()=>E(u),children:_?`Checking…`:`Check it works`})]}),h&&h.error&&I(`div`,{class:`warn`,style:`margin:10px 0 0`,children:h.error}),h&&!h.error&&I(`p`,{class:`small`,style:`margin:10px 0 0`,children:[`✓ Working. It keeps files in `,I(`b`,{children:h.email}),`'s Drive: `,s(h.used),` of `,s(h.limit),` used (shared with that Gmail's mail and Photos).`]}),h&&!h.error&&h.timer&&I(Rt,{timer:h.timer}),M&&h.canUpdate&&I(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`A newer script is ready.`,I(`button`,{class:`btn`,style:`margin-top:8px`,disabled:b||_,onClick:A,children:b?`Updating…`:`Update script`}),h.updateError&&I(`p`,{class:`small`,style:`margin:8px 0 0`,children:h.updateError})]}),M&&!h.canUpdate&&I(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`The script in Google is older than the app. Update it once by hand, on a computer; after that, updates take one tap here.`,I(`ol`,{class:`small steps`,style:`margin-top:8px`,children:[I(`li`,{children:[`In the other Gmail, open `,I(`a`,{href:It,target:`_blank`,rel:`noopener`,children:`script.google.com/home/usersettings`}),` and turn on `,I(`b`,{children:`Google Apps Script API`}),`.`]}),I(`li`,{children:[`Open your script. Paste the script over `,I(`b`,{children:`Code.gs`}),` and the settings over `,I(`b`,{children:`appsscript.json`}),`, then Save (💾).`,N]}),I(`li`,{children:[`Deploy › Manage deployments › ✏️ › Version: `,I(`b`,{children:`New version`}),` › Deploy, and allow the new permissions. If Google doesn't ask, tap Run ▶ once and allow.`]})]})]})]}),I(`div`,{class:`card`,children:[I(`h3`,{class:`h3`,children:`Set it up once (easiest on a computer)`}),I(`ol`,{class:`small steps`,children:[I(`li`,{children:[`Sign in to the other Gmail and open `,I(`b`,{children:`script.google.com`}),` › New project.`]}),I(`li`,{children:[`Open `,I(`a`,{href:It,target:`_blank`,rel:`noopener`,children:`script.google.com/home/usersettings`}),` and turn on `,I(`b`,{children:`Google Apps Script API`}),`, so the script can update itself later.`]}),I(`li`,{children:[`In `,I(`b`,{children:`Code.gs`}),`, select everything and paste the script over it.`,I(`button`,{class:`btn small alt`,style:`display:block;margin-top:6px`,onClick:()=>T(C(Pt,{project:w,app:S}),`The script`),children:`Copy script`})]}),I(`li`,{children:[`⚙️ Project Settings › tick `,I(`b`,{children:`Show "appsscript.json" manifest file in editor`}),`. Back in the editor, open `,I(`b`,{children:`appsscript.json`}),`, select everything and paste the settings over it.`,I(`button`,{class:`btn small alt`,style:`display:block;margin-top:6px`,onClick:()=>T(Ft,`The settings`),children:`Copy settings`})]}),I(`li`,{children:[`Save (💾). Then `,I(`b`,{children:`Deploy › New deployment`}),` › ⚙️ Select type › `,I(`b`,{children:`Web app`}),`. Execute as: `,I(`b`,{children:`Me`}),`. Who has access: `,I(`b`,{children:`Anyone`}),`. Deploy.`]}),I(`li`,{children:[`Google asks to allow access: choose the other Gmail. It warns because the script is your own and not checked by Google: tap `,I(`b`,{children:`Advanced › Go to … (unsafe) › Allow`}),`.`]}),I(`li`,{children:[`Copy the `,I(`b`,{children:`Web app`}),` link it shows and paste it below, then Save.`]}),I(`li`,{children:[`For phone notifications: in the Firebase console › ⚙️ Project settings › `,I(`b`,{children:`Users and permissions`}),` › Add member: the other Gmail as `,I(`b`,{children:`Owner`}),`. Accept the invite in that Gmail.`]})]}),I(`label`,{class:`f`,children:[`Web app link`,I(`input`,{value:d,onInput:e=>f(e.target.value),placeholder:`https://script.google.com/macros/s/…/exec`})]}),I(`button`,{class:`btn`,disabled:_,onClick:k,children:`Save and check`}),I(`p`,{class:`small muted`,style:`margin-bottom:0`,children:[`Later updates: tap `,I(`b`,{children:`Update script`}),` when it shows here. Only when an update needs a new Google permission, the app says so: then paste the script and settings again and deploy a new version (Deploy › Manage deployments › ✏️ › Version: New version › Deploy). The link stays the same.`]})]})]})}function Rt({timer:e}){if(e.error)return I(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`The repairs timer could not be checked: `,e.error]});let t=e.lastRun?Math.round((Date.now()-e.lastRun)/6e4):-1;return e.made||t<0?I(`div`,{class:`warn`,style:`margin:10px 0 0`,children:`The repairs timer was off. It is on now: tap Check it works again in 20 minutes.`}):t>30?I(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`The repairs timer last ran `,t,` minutes ago. It should run every 15 minutes.`]}):I(`p`,{class:`small`,style:`margin:6px 0 0`,children:[`✓ Repairs timer ran `,t<1?`just now`:t+` min ago`,`.`,e.biramError?` Purple board problem: `+e.biramError:``,e.repairError?` Tickets problem: `+e.repairError:``]})}function zt({ctx:e,onClose:t}){let{logins:n}=Ze();return I(y,{title:`Safety rules`,onClose:t,children:[I(`p`,{class:`small`,style:`margin-top:-6px`,children:`Firebase checks every read and change against these rules: who may see or change what. Your personal and trading accounts open only with your own login.`}),I(`div`,{class:`card`,children:I(Z,{ctx:e,logins:n})})]})}var Bt=[17,18,19,20,21,22],Vt=e=>(e>12?e-12:e)+` pm`;function Ht({ctx:e,onClose:n}){let{toast:r}=e,i=A(),[o,s]=P(null),[c,u]=P(``),[d,f]=P(19),[p,m]=P(``),h=!!(i||a.trial);O(()=>{h&&a.alertStatus(i).then(e=>{s(e),f(e.hour||19)}).catch(e=>u(t(e)))},[h,i]);async function g(e){m(e?`on`:`off`);try{let t=await a.alertSetup(i,{on:e,hour:d});s(t),r(e?`Evening check is on, every day around `+Vt(d)+`.`:`Evening check is off.`)}catch(e){r(t(e))}m(``)}async function _(){m(`test`);try{let e=await a.alertTest(i);r(e.problems&&e.problems.length?`Sent: `+e.problems.length+` things for today.`:`Sent: nothing needs you today.`)}catch(e){r(t(e))}m(``)}return I(y,{title:`🌙 Evening check`,onClose:n,children:[I(`p`,{class:`muted`,style:`margin-top:0`,children:`Every evening your phone gets one message with what went wrong in the day: looms with no meters and no reason, looms not running and why, low meters, no meter reading, missing attendance, beam reports not checked. On a normal day nothing comes.`}),!h&&I(`div`,{class:`warn`,children:`Set up Google Drive first (Setup › Google Drive).`}),h&&c&&I(`div`,{class:`warn`,children:c}),h&&!c&&!o&&I(`p`,{class:`small muted`,children:`Asking the Google script…`}),o&&I(j,{children:[I(`div`,{class:`card`,children:[I(`div`,{class:`row`,children:I(`b`,{class:`grow`,children:o.on?`✅ On, around `+Vt(o.hour):`⏸️ Off`})}),o.last&&I(`p`,{class:`small muted`,style:`margin-bottom:0`,children:[`Last check `,l(o.last.date),`: `,o.last.problems?o.last.problems+` problems, sent to `+o.last.sent+` phone`+(o.last.sent===1?``:`s`):`all fine, nothing sent`,`.`]})]}),I(`h2`,{children:`When`}),I(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Pick a time after the supervisor finishes the day's entries.`}),I(`div`,{class:`chips`,children:Bt.map(e=>I(`button`,{class:d===e?`on`:``,onClick:()=>f(e),children:Vt(e)},e))}),I(`button`,{class:`btn`,disabled:!!p,onClick:()=>g(!0),children:o.on?`Save the time`:`Turn on`}),I(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!p,onClick:_,children:`Check today now`}),o.on&&I(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!p,onClick:()=>g(!1),children:`Turn off`}),I(`p`,{class:`small muted`,children:`It comes to the phones where you turned on notifications with your own login (Production › Beams › ⋯ › 🔔 Notifications on this phone).`})]})]})}var Ut=e=>`₹`+Number(e||0).toLocaleString(`en-IN`),Wt=e=>!e||e<=`2000-01-01`?`from the start`:`from `+l(e),Gt=e=>!!e.listStart&&e.listStart!==`empty`,Kt=(e,t)=>e.map(e=>e.amount===0?`stopped `+Wt(e.from):Ut(e.amount)+(t?` `+t:``)+` `+Wt(e.from)).join(` · `);function qt({ctx:e}){let{pd:t,data:n,start:r,today:i,name:a,setName:o,access:s}=e,[c,u]=P(e.startSheet||``);O(()=>{e.startSheet&&typeof history<`u`&&history.replaceState(null,``,location.pathname+location.search)},[]);let[d,f]=P(!1),p=n.designList.filter(e=>e.active!==!1),m=p.filter(e=>X(t.prices[e.id],i)!==null).length,h=t.settings,g=!h.listStart&&!t.expenses.length?`Start it`:Gt(h)&&!h.listChecked?`Check it`:t.expenses.length+` items`,_=X(h.power,i),v=()=>u(``);return I(`div`,{class:`page`,children:[I(`div`,{class:`card`,children:[I(`button`,{class:`linkrow`,onClick:()=>u(`prices`),children:[`🏷️ Prices per meter `,I(`span`,{class:m<p.length?`needs`:``,children:[m,`/`,p.length,` set ›`]})]}),I(`button`,{class:`linkrow`,onClick:()=>u(`expenses`),children:[`🧾 Expense list `,I(`span`,{class:/Start|Check/.test(g)?`needs`:``,children:[g,` ›`]})]}),I(`button`,{class:`linkrow`,onClick:()=>u(`power`),children:[`⚡ Electricity `,I(`span`,{children:[`reading × ₹`,_===null?200:_,` ›`]})]}),I(`button`,{class:`linkrow`,onClick:()=>u(`cats`),children:[`📒 Cashbook categories `,I(`span`,{children:`›`})]}),I(`button`,{class:`linkrow`,onClick:()=>u(`bankcats`),children:[`🏦 Bank categories `,I(`span`,{children:`›`})]}),I(`button`,{class:`linkrow`,onClick:()=>u(`start`),children:[`📅 P&L starts on `,I(`span`,{children:[l(r),` ›`]})]}),I(`button`,{class:`linkrow`,onClick:()=>u(`history`),children:[`🕘 Change history `,I(`span`,{children:`›`})]})]}),(s.master||s.legacy)&&I(`div`,{class:`card`,children:[I(`button`,{class:`linkrow`,onClick:()=>u(`logins`),children:[`🔐 Logins `,I(`span`,{children:`who may see, add, edit or delete ›`})]}),s.master&&I(rn,{ctx:e,open:u,again:c})]}),I(`div`,{class:`card`,children:[I(`h2`,{children:`This phone`}),I(`p`,{class:`muted`,style:`margin-top:-4px`,children:[`Changes from this phone are marked `,I(`b`,{children:a}),`.`]}),d?I(E,{current:a,onPick:e=>(o(e),f(!1))}):I(`button`,{class:`btn small alt`,onClick:()=>f(!0),children:`Change name`})]}),s.sees(`sal_`)&&I(`a`,{class:`btn alt linkbtnblock`,href:`../salary/`,children:`Open the Salary app`}),(s.sees(`cash_`)||s.sees(`bank_`))&&I(`a`,{class:`btn alt linkbtnblock`,href:`../`,children:`Open the Cashbook`}),U.mode===`firebase`&&I(`button`,{class:`btn alt`,onClick:()=>U.signOut(),children:`Sign out`}),U.mode===`local`&&I(`p`,{class:`small muted`,children:`Trial mode: data stays in this browser only.`}),c===`prices`&&I(Jt,{ctx:e,onClose:v}),c===`expenses`&&I(Xt,{ctx:e,onClose:v}),c===`power`&&I(Qt,{ctx:e,onClose:v}),c===`cats`&&I(en,{ctx:e,onClose:v}),c===`bankcats`&&I($t,{ctx:e,onClose:v}),c===`start`&&I(tn,{ctx:e,onClose:v}),c===`history`&&I(nn,{onClose:v}),c===`logins`&&I(Mt,{ctx:e,onClose:v}),c===`drive`&&I(Lt,{ctx:e,onClose:v}),c===`rules`&&I(zt,{ctx:e,onClose:v}),c===`alert`&&I(Ht,{ctx:e,onClose:v})]})}function Jt({ctx:e,onClose:t}){let{data:n,pd:r,today:i}=e,[a,o]=P(null);if(a)return I(Yt,{ctx:e,design:a,onBack:()=>o(null),onClose:t});let s=z(n.designList.filter(e=>e.active!==!1)),c=z(n.designList.filter(e=>e.active===!1)),l=e=>{let t=X(r.prices[e.id],i);return I(`button`,{onClick:()=>o(e),children:[I(`span`,{class:`grow`,children:[e.name,I(`br`,{}),I(`small`,{children:[`wage ₹`,e.rate,`/m`]})]}),t===null?I(`b`,{class:`out`,children:`Set price`}):I(`b`,{children:[`₹`,t,`/m`]})]},e.id)};return I(y,{title:`Prices per meter`,onClose:t,children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`What you earn for each meter woven of a design. Earning = meters × price.`}),I(`div`,{class:`dlist`,children:s.map(l)}),!s.length&&I(`div`,{class:`empty`,children:`No designs yet. Add them in the Salary app › More › Designs and rates.`}),c.length>0&&I(j,{children:[I(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Switched-off designs`}),I(`div`,{class:`dlist`,children:c.map(l)})]})]})}function Yt({ctx:e,design:t,onBack:n,onClose:r}){let{pd:i,today:a,toast:o,name:s}=e,c=i.prices[t.id]||[],l=X(c,a),[u,d]=P(l===null?``:String(l)),[f,p]=P(c.length?a:je),[h,g]=P(!1),v=c.length?e.can(`pnl`,`edit`):e.can(`pnl`,`add`)||e.can(`pnl`,`edit`);async function b(){if(!(Number(u)>0))return o(`Enter the price.`);if(c.length&&!_(f))return o(`Choose the date it starts.`);g(!0);try{await U.setPrice({designId:t.id,designName:t.name,history:c,from:c.length?f:je,amount:Number(u)},s),o(`Price saved.`),n()}catch(e){o(m(e)),g(!1)}}return I(y,{title:`Price · `+t.name,onClose:r,children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The workers' wage for this design is ₹`,t.rate,` a meter (Salary app).`]}),I(`label`,{class:`f`,children:[`Price ₹ per meter`,I(`input`,{type:`number`,inputMode:`decimal`,value:u,onInput:e=>d(e.target.value)})]}),c.length?I(`label`,{class:`f`,children:[`From`,I(`input`,{type:`date`,value:f,onInput:e=>p(e.target.value)}),I(`small`,{children:`Days before keep the old price.`})]}):I(`p`,{class:`small muted`,children:`The first price counts for every day.`}),c.length>0&&I(`p`,{class:`small muted`,children:[`So far: `,Kt(c,`/m`)]}),v?I(`button`,{class:`btn`,disabled:h,onClick:b,children:h?`Saving…`:`Save`}):I(`p`,{class:`small muted`,children:`This login can see the prices but not change them.`}),I(`button`,{class:`linkbtn`,onClick:n,children:`‹ Back to the prices`})]})}function Xt({ctx:e,onClose:t}){let{pd:n,data:r,today:i,toast:a,name:o}=e,[s,c]=P(null),[l,u]=P(!1);if(s)return I(Zt,{ctx:e,item:s===`new`?null:s,onBack:()=>c(null),onClose:t});let d=n.settings,f=n.expenses,p=!!d.listStart||f.length>0,h=e=>Number((r.workerPay[e.id]||{}).amount)||0,g=z(r.workerList.filter(e=>e.active!==!1&&(e.kind===`monthly`||e.kind===`daily`)&&h(e)>0)),_=(e,t)=>{u(!0),Promise.resolve(e).then(()=>a(t)).catch(e=>a(m(e))).then(()=>u(!1))};return p?I(y,{title:`Expense list`,onClose:t,children:[Gt(d)&&!d.listChecked&&I(`div`,{class:`checkcard`,children:[I(`b`,{children:`Check this list`}),I(`p`,{children:`It was started from your old Excel. Check each amount, remove anyone who is also in the Salary app (they're counted from there), and add your EMIs. Then tap List checked.`}),e.can(`pnl`,`edit`)&&I(`button`,{class:`btn small`,disabled:l,onClick:()=>_(U.markListChecked(o),`Marked as checked.`),children:`List checked`})]}),Fe(f).map(e=>{let t=g.filter(t=>e===`Fixed salary`&&t.kind===`monthly`||e===`Daily salary`&&t.kind===`daily`),n=f.filter(t=>(t.heading||`Fixed expenses`)===e);return!t.length&&!n.length?null:I(`div`,{class:`card hcard`,children:[I(`h3`,{class:`h3`,children:e}),t.map(e=>I(`div`,{class:`xrow`,children:[I(`span`,{class:`grow`,children:[e.name,I(`small`,{children:`Salary app · counted from there`})]}),I(`b`,{children:[Ut(h(e)),` `,e.kind===`monthly`?`a month`:`a day`]})]},e.id)),n.map(e=>{let t=X(e.history,i),n=t===0;return I(`button`,{class:`xrow`+(n?` stopped`:``),onClick:()=>c(e),children:[I(`span`,{class:`grow`,children:[e.name,I(`small`,{children:[we[e.how]||`Monthly`,n?` · stopped`:``]})]}),I(`b`,{children:t===null?Wt((e.history[0]||{}).from):n?`—`:Ut(t)+` `+ke[e.how]}),I(`i`,{class:`caret`,children:`›`})]},e.id)})]},e)}),!f.length&&!g.length&&I(`div`,{class:`empty`,children:`Nothing on the list yet.`}),e.can(`pnl`,`add`)&&I(`button`,{class:`btn`,onClick:()=>c(`new`),children:`＋ Add an expense`}),I(`p`,{class:`small muted`,children:`Monthly amounts are divided by the days in the month, daily ones count on the days the looms run, per-meter ones are × the meters woven, and yearly ones are divided by the days in the year. EMIs count in full, as money going out.`})]}):I(y,{title:`Expense list`,onClose:t,children:[I(`p`,{style:`margin-top:0`,children:`Your regular costs: fixed salaries, daily salaries, rent, EMIs and the rest. Each one counts on every day, worked out from how often it's paid.`}),e.can(`pnl`,`add`)?I(`button`,{class:`btn`,disabled:l,onClick:()=>_(U.startList(o),`List started.`),children:`Start the list`}):I(`p`,{class:`small muted`,children:`Not started yet.`})]})}function Zt({ctx:e,item:t,onBack:n,onClose:r}){let{pd:i,today:a,start:o,toast:s,name:c}=e,u=!t,d=Fe(i.expenses),f=t?X(t.history,a):null,[p,h]=P(t?t.name:``),[g,v]=P(t&&t.heading||`Fixed expenses`),[b,x]=P(``),[S,C]=P(t&&t.how||`month`),[w,T]=P(t&&f?String(f):``),[E,D]=P(u?o:a),[O,k]=P(!1),[A,j]=P(!1),M=g===`__new`?b.trim():g,N=u?e.can(`pnl`,`add`):e.can(`pnl`,`edit`);async function F(e,t){j(!0);try{await e(),s(t),n()}catch(e){s(m(e)),j(!1)}}function L(){let e=Number(w);if(!p.trim())return s(`Enter the name.`);if(!M)return s(`Enter the heading.`);if(!_(E))return s(`Choose the date it counts from.`);if(u)return e>0?F(()=>U.addExpense({name:p.trim(),heading:M,how:S,amount:e,from:E},c),`Added.`):s(`Enter the amount.`);let r=p.trim()!==t.name||M!==(t.heading||`Fixed expenses`)||S!==(t.how||`month`),i=w!==``&&e!==f;return i&&!(e>0)?s(`Enter the amount, or use Stop.`):!r&&!i?n():F(async()=>{r&&await U.editExpense(t,{name:p.trim(),heading:M,how:S},c),i&&await U.changeAmount(t,{from:E,amount:e},c)},`Saved.`)}return I(y,{title:u?`New expense`:t.name,onClose:r,children:[I(`fieldset`,{class:`plainset`,disabled:!N,children:[I(`label`,{class:`f`,children:[`Name`,I(`input`,{value:p,placeholder:`Loom loan EMI`,onInput:e=>h(e.target.value),maxLength:50})]}),I(`label`,{class:`f`,children:[`Heading`,I(`select`,{value:g,onChange:e=>v(e.target.value),children:[d.map(e=>I(`option`,{value:e,children:e},e)),I(`option`,{value:`__new`,children:`New heading…`})]})]}),g===`__new`&&I(`label`,{class:`f`,children:[`New heading`,I(`input`,{value:b,placeholder:`Repairs`,onInput:e=>x(e.target.value),maxLength:30})]}),I(`div`,{class:`small muted`,style:`margin-bottom:4px`,children:`How often it's paid`}),I(`div`,{class:`seg seg4`,children:Object.entries(we).map(([e,t])=>I(`button`,{class:S===e?`on md`:``,onClick:()=>C(e),children:t},e))}),I(`p`,{class:`small muted`,style:`margin:-4px 0 10px`,children:[`Counts `,Ee[S],`.`]}),I(`label`,{class:`f`,children:[`Amount ₹ `,ke[S],I(`input`,{type:`number`,inputMode:`decimal`,value:w,onInput:e=>T(e.target.value)})]}),I(`label`,{class:`f`,children:[u?`Counts from`:`New amount from`,I(`input`,{type:`date`,value:E,onInput:e=>D(e.target.value)}),!u&&I(`small`,{children:`Days before keep the old amount.`})]}),!u&&t.history.length>0&&I(`p`,{class:`small muted`,children:[`So far: `,Kt(t.history,ke[t.how])]})]}),N?I(`button`,{class:`btn`,disabled:A,onClick:L,children:A?`Saving…`:u?`Add`:`Save`}):I(`p`,{class:`small muted`,children:`This login can see the list but not change it.`}),N&&!u&&f!==0&&I(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:A||!_(E),onClick:()=>F(()=>U.changeAmount(t,{from:E,amount:0},c),`Stopped from `+l(E)+`.`),children:[`Stop from `,_(E)?l(E):`a date`]}),!u&&!O&&e.can(`pnl`,`delete`)&&I(`button`,{class:`linkbtn out`,onClick:()=>k(!0),children:`Delete from every day, also the past`}),!u&&O&&I(`div`,{class:`checkcard`,style:`margin-top:10px`,children:[I(`p`,{style:`margin-top:0`,children:[`This takes `,t.name,` off every day, also the days already counted. To end it from a date instead, use Stop.`]}),I(`button`,{class:`btn danger`,disabled:A,onClick:()=>F(()=>U.removeExpense(t,c),`Deleted.`),children:[`Delete `,t.name]})]}),I(`button`,{class:`linkbtn`,style:`display:block`,onClick:n,children:`‹ Back to the list`})]})}function Qt({ctx:e,onClose:t}){let{pd:n,data:r,today:i,toast:a,name:o}=e,s=n.settings.power||[],c=X(s,i),[u,d]=P(String(c===null?200:c)),[f,p]=P(i),[g,_]=P(!1),v=Object.keys(r.days).filter(e=>typeof r.days[e].reading==`number`).sort(),b=v.map((e,t)=>({date:e,r:r.days[e].reading,used:t+1<v.length?Math.round((r.days[v[t+1]].reading-r.days[e].reading)*100)/100:null,next:v[t+1]})).reverse().slice(0,10);async function x(){if(!(Number(u)>0))return a(`Enter the amount.`);_(!0);try{await U.setPowerRate(s,s.length?f:je,Number(u),o),a(`Saved.`),t()}catch(e){a(m(e)),_(!1)}}return I(y,{title:`Electricity`,onClose:t,children:[I(`fieldset`,{class:`plainset`,disabled:!(s.length?e.can(`pnl`,`edit`):e.canChange(`pnl`)),children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:[`Each day: (next morning's DGVCL reading − this morning's) × ₹`,c===null?200:c,`, like your old Excel. The supervisor types the reading every morning in the Meter tab of his Production app (the Salary app has the same tab).`]}),I(`label`,{class:`f`,children:[`₹ for each 1 the reading goes up`,I(`input`,{type:`number`,inputMode:`decimal`,value:u,onInput:e=>d(e.target.value)})]}),s.length>0&&I(`label`,{class:`f`,children:[`From`,I(`input`,{type:`date`,value:f,onInput:e=>p(e.target.value)}),I(`small`,{children:[`Days before keep the old amount. So far: `,Kt(s)]})]}),I(`button`,{class:`btn`,disabled:g,onClick:x,children:g?`Saving…`:`Save`})]}),I(`h3`,{class:`h3`,style:`margin-top:16px`,children:`Latest readings`}),I(`div`,{class:`card`,children:[!b.length&&I(`div`,{class:`empty`,children:`No readings yet.`}),b.map(e=>I(`div`,{class:`pl`,children:[I(`span`,{children:[l(e.date),` · `,e.r]}),I(`b`,{class:e.used!==null&&e.used<0?`out`:``,children:e.used===null?`waiting for the next`:e.used<0?`went down: check it`:e.used+` used`+(e.next&&e.next!==k(e.date,1)?` (over `+h(e.date,e.next)+` days)`:``)})]},e.date))]})]})}function $t({ctx:e,onClose:t}){let{pd:n,toast:r,name:i}=e,a=n.passbook&&n.passbook.g||{},o=Y(a.cats).out,s=n.settings.bankCats||{};return I(y,{title:`Bank categories`,onClose:t,children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`The jacquard bank accounts' and cards' payments (Cashbook › Bank) that count as a P&L cost, by their category. Salary, wages, electricity, rent and loans are off because the Salary app, the meter reading, the expense list and the Loans tab count them; purchases, tax and personal are off too. Money in and moves (cash, own accounts, trading, card payments) never count.`}),I(`div`,{class:`card`,children:o.map(t=>{let n=Me(t,s,a.cats);return I(`div`,{class:`catline`,children:[I(`span`,{class:`grow`+(n?``:` off`),children:t}),I(`button`,{class:`toggle`+(n?` on`:``),disabled:!e.can(`pnl`,`edit`),"aria-label":(n?`Stop counting `:`Count `)+t,onClick:()=>U.setBankCat(t,!n,i).catch(e=>r(m(e))),children:I(`i`,{})})]},t)})})]})}function en({ctx:e,onClose:t}){let{book:n,pd:r,toast:i,name:a}=e,o=n.entries||[],s=new Set(Xe(n.categories,o).out.map(e=>e.name));for(let e of o)e.type===`out`&&!e.transferId&&e.category&&s.add(e.category);let c=[...s].sort((e,t)=>e.localeCompare(t)),l=r.settings.categories||{};return I(y,{title:`Cashbook categories`,onClose:t,children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`The jacquard unit's cash-outs that count as a P&L expense. Wages, Salary and Upad are off because the Salary app counts them; electricity, rent and EMIs are off because the meter reading and the expense list count them. Transfers to Viscose never count.`}),I(`div`,{class:`card`,children:c.map(t=>{let n=Ce(l,t);return I(`div`,{class:`catline`,children:[I(`span`,{class:`grow`+(n?``:` off`),children:t}),I(`button`,{class:`toggle`+(n?` on`:``),disabled:!e.can(`pnl`,`edit`),"aria-label":(n?`Stop counting `:`Count `)+t,onClick:()=>U.setCategory(t,!n,a).catch(e=>i(m(e))),children:I(`i`,{})})]},t)})})]})}function tn({ctx:e,onClose:t}){let{start:n,data:r,today:i,toast:a,name:o}=e,[s,c]=P(n),u=Pe(r.days);return I(y,{title:`P&L starts on`,onClose:t,children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:[`Days before this aren't counted.`,u?` The Salary app has entries from `+l(u)+`.`:``]}),I(`fieldset`,{class:`plainset`,disabled:!e.can(`pnl`,`edit`),children:[I(`label`,{class:`f`,children:[`Start date`,I(`input`,{type:`date`,value:s,max:i,onInput:e=>c(e.target.value)})]}),I(`button`,{class:`btn`,onClick:()=>{if(!_(s)||s>i)return a(`Choose a date up to today.`);U.setStartDate(s,o).then(()=>a(`Saved.`)).catch(e=>a(m(e))),t()},children:`Save`})]})]})}function nn({onClose:e}){let[t,n]=P({ready:!1,items:[]});O(()=>se.watchCol([`log`],n),[]);let r=t.items.filter(e=>/^(pnl|login)-/.test(String(e.action||``))||e.action===`day`&&(e.changes||[]).some(e=>e.startsWith(`DGVCL reading`))).sort((e,t)=>(t.at||0)-(e.at||0)).slice(0,150);return I(y,{title:`P&L change history`,onClose:e,children:[I(`p`,{class:`small muted`,style:`margin-top:0`,children:`Prices, the expense list, bank payments, loans, settings, logins and meter readings. The Salary app's More › Change history has these too.`}),I(`div`,{class:`card`,children:[!t.ready&&I(`div`,{class:`empty`,children:`Loading…`}),t.ready&&!r.length&&I(`div`,{class:`empty`,children:`No changes yet.`}),r.map(e=>I(`div`,{class:`hist`,children:[I(`div`,{class:`small muted`,children:e.at?w(e.at):``}),I(`div`,{children:Ae(e)})]},e.id))]})]})}function rn({ctx:e,open:t,again:n}){let{logins:r}=Ze(),i=x(e,r,n),a=i.st,o=!!a&&a.version>0&&a.version<24,s=!i.on||!a?`›`:a.rules===`same`?`up to date ›`:a.rules===`old`?`Update ›`:`›`;return I(j,{children:[I(`button`,{class:`linkrow`,onClick:()=>t(`rules`),children:[`🛡️ Safety rules `,I(`span`,{class:a&&a.rules===`old`?`needs`:``,children:s})]}),I(`button`,{class:`linkrow`,onClick:()=>t(`drive`),children:[`☁️ Google Drive `,I(`span`,{class:o?`needs`:``,children:o?`Update the script ›`:`photos, statement files, notifications ›`})]}),I(`button`,{class:`linkrow`,onClick:()=>t(`alert`),children:[`🌙 Evening check `,I(`span`,{children:`problems only, to your phone ›`})]})]})}var an=[{id:`month`,icon:`📊`,label:`Month`},{id:`loans`,icon:`🏦`,label:`Loans`},{id:`links`,icon:`🔗`,label:`Links`},{id:`setup`,icon:`🛠️`,label:`Setup`}];function on({ctx:e,code:t}){return I(`div`,{class:`page`,children:I(`div`,{class:`card`,children:[I(`h2`,{children:`One step in Firebase first`}),I(`p`,{class:`small muted`,style:`margin-top:-4px`,children:[`Firebase refused the P&L's data (`,t,`).`]}),e.access.master||e.access.legacy?I(Z,{ctx:e,logins:e.access.logins,why:`Paste the new safety rules once in Firebase, then reopen this app.`}):I(`p`,{class:`small muted`,children:`Ask the master login to check the safety rules in Firebase.`})]})})}var sn=()=>typeof location<`u`&&[`#logins`,`#drive`].includes(location.hash)?location.hash.slice(1):``;function cn({user:e}){let t=be(e),r=t.ready&&t.can(`pnl`),i=e=>[`logins`,`drive`].includes(e)?`setup`:e===`day`||an.some(t=>t.id===e)?e:``,[a,s]=P(()=>i(qe())||`month`);Ke(e=>i(e)&&s(i(e)));let[c,l]=P(g()),d=n(),[f,p]=P(oe),{data:m,pd:h,book:_,input:v,start:y,ready:b,err:x}=B(r,d,f),[S,C]=P(d),w=e=>{p(e);try{localStorage.setItem(H,e)}catch{}},[D,k]=u();if(O(()=>{document.documentElement.dataset.unit=`jacquard`},[]),!t.ready)return I(T,{});if(!r)return I(`div`,{class:`center`,children:[I(`h2`,{style:`text-align:center`,children:`No access`}),I(`p`,{class:`muted`,style:`text-align:center`,children:`This login can't open the P&L. The master login ticks what each login may do here, in Setup › Logins.`}),I(`button`,{class:`btn alt`,onClick:()=>se.signOut(),children:`Sign out`})]});if(!c)return I(`div`,{class:`center`,children:[I(`h2`,{style:`text-align:center`,children:`Who is using this phone?`}),I(`p`,{class:`muted`,style:`text-align:center;margin-top:0`,children:`Every change from this phone will show this name.`}),I(E,{current:``,onPick:e=>(R(e),l(e))})]});let A={data:m,pd:h,book:_,input:v,today:d,start:y,toast:k,name:c,setName:e=>(R(e),l(e)),date:S,setDate:C,pick:e=>{C(e),s(`day`),window.scrollTo(0,0)},goTab:s,loanView:f,setLoanView:w,access:t,can:t.can,canChange:t.canChange,user:e,startSheet:t.master?sn():``},j;return j=h.error?I(on,{ctx:A,code:String(h.error)}):x?I(`div`,{class:`page`,children:I(`div`,{class:`card`,children:[`Can't open the salary or cashbook data (`,String(x.error),`).`]})}):b?I(a===`day`?tt:a===`month`?lt:a===`loans`?gt:a===`links`?Ot:qt,{ctx:A}):I(T,{}),I(`div`,{class:`shell`,children:[I(`div`,{class:`sb-shim`}),I(`div`,{class:`top`,children:[I(`div`,{class:`apptitle`,children:`Tashi Creation · P&L`}),I(`div`,{class:`top-sub`,children:[I(`span`,{children:o(d)}),I(`span`,{children:U.mode===`local`?`Trial`:c})]})]}),j,I(`div`,{class:`tabs`,children:an.map(e=>I(`button`,{class:a===e.id||a===`day`&&e.id===`month`?`on`:``,onClick:()=>s(e.id),children:[I(`span`,{class:`ic`,children:e.icon}),e.label]},e.id))}),I(Ye,{tab:a}),D]})}function ln(){let[e,t]=P(void 0);return O(()=>se.onAuth(t),[]),e===void 0?I(T,{}):e===null?I(fe,{}):I(cn,{user:e})}S(I(ln,{}),document.getElementById(`app`)),`serviceWorker`in navigator&&navigator.serviceWorker.register(`/cashbook/sw.js`).catch(()=>{});