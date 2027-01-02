import{C as e,Ci as t,Di as n,Ei as r,Fi as i,Ft as a,Gt as o,Hn as s,Ht as c,It as l,Jn as u,Jt as d,Kt as f,Li as p,Lt as m,Nt as h,Pt as g,Rt as _,S as v,Sr as y,T as b,Ti as x,Un as S,Ut as C,Wt as w,Xt as T,_ as E,_i as D,b as O,bi as k,br as A,d as j,dr as M,fr as N,g as P,gi as F,gr as I,i as L,l as R,lr as z,m as B,mi as ee,mr as V,n as te,pi as ne,pr as re,r as H,ri as ie,s as ae,u as oe,ui as se,ur as ce,vi as le,w as ue,wi as U,wt as de,xi as W,xr as fe,y as pe,yr as G,zt as me}from"./OneTap-C6crOgYe.js";import{a as K,c as he,o as q,r as ge,s as J,t as Y}from"./preact-CbtKqETD.js";/* empty css               */import{a as _e,c as ve,d as ye,f as be,h as xe,i as Se,l as Ce,m as X,n as we,o as Te,p as Ee,r as Z,s as De,t as Oe,u as ke}from"./snapshot-p6ZFDq2g.js";import{_ as Ae,c as je,d as Me,f as Ne,g as Pe,h as Fe,l as Ie,m as Le,n as Re,o as ze,p as Be,r as Ve,s as He,t as Ue,v as We}from"./useAccess-BOEggy7e.js";import{i as Ge,n as Ke,r as qe,t as Je}from"./desk-B2fnloFJ.js";import{t as Ye}from"./invoices-ByQjydEG.js";import{a as Xe,n as Ze,r as Qe,t as $e}from"./OwnLogin-DO46z4d0.js";import{n as et}from"./salaryActions-D9EV61XJ.js";import{t as tt}from"./AppSwitch-C7QmehAh.js";function nt({ctx:e}){return e.pd.loans.length?Y(`div`,{class:`seg seg3 loanseg`,role:`group`,"aria-label":`Loans in the P&L`,children:Object.entries(m).map(([t,n])=>Y(`button`,{class:e.loanView===t?`on md`:``,onClick:()=>e.setLoanView(t),children:n},t))}):null}var rt=e=>({none:`without loans`,interest:`with loan interest`,all:`with loan interest and principal`})[e]||``;function it({ctx:e}){let{input:t,today:n,start:r,date:i,setDate:a,pd:s,goTab:c}=e,[l,u]=K(``),[d,f]=K({}),[p,m]=K(null),h=e=>f(t=>({...t,[e]:!t[e]})),g=i>=r&&i<=n?o(t,i):null,_=g?(i===n?[{level:`info`,text:`Today isn’t over yet: the costs are for the whole day, the meters only as far as they’re typed in.`}]:[]).concat(g.warnings):[],v=!s.settings.listStart&&!s.expenses.length?`Start your expense list in Setup: rent, fixed salaries, EMIs and the rest.`:s.settings.listStart&&s.settings.listStart!==`empty`&&!s.settings.listChecked?`Check your expense list in Setup: it was started from your old Excel.`:``;return Y(`div`,{class:`page`,children:[Y(`div`,{class:`daybar`,children:[Y(`button`,{class:`btn small backmonth`,onClick:()=>c(`month`),children:`‹ Back to P&L by month`}),Y(`div`,{class:`menubar`,children:[Y(`button`,{class:`menu-btn`,disabled:i<=r,onClick:()=>a(se(i,-1)),"aria-label":`Previous day`,children:`‹`}),Y(`label`,{class:`menu-date datepick`,children:[i===n?`Today · `:``,ne(i),` ▾`,Y(`input`,{type:`date`,value:i,min:r,max:n,onChange:e=>D(e.target.value)&&a(e.target.value),"aria-label":`Choose a day`})]}),Y(`button`,{class:`menu-btn`,disabled:i>=n,onClick:()=>a(se(i,1)),"aria-label":`Next day`,children:`›`}),Y(oe,{id:`more`,openId:l,setOpenId:u,icon:`⋯`,align:`right`,ariaLabel:`More`,children:[Y(j,{onSelect:()=>a(n),children:`📅 Go to today`}),e.can(`pnl`,`add`)&&Y(j,{onSelect:()=>m({type:`bank`}),children:`🏦 Add a payment made by bank`})]})]})]}),Y(nt,{ctx:e}),!g&&Y(`div`,{class:`card`,children:[Y(`p`,{style:`margin:0`,children:[`The P&L starts on `,Y(`b`,{children:x(r)}),`. Earlier days aren't counted.`]}),Y(`button`,{class:`linkbtn`,onClick:()=>c(`setup`),children:`Change the start date in Setup ›`})]}),g&&Y(J,{children:[Y(`div`,{class:`card plcard `+(g.result<0?`loss`:`profit`),children:[Y(`div`,{class:`plk`,children:[we(g.result),` `,i===n?`today so far`:`on `+x(i)]}),Y(`div`,{class:`plbig`,children:Z(g.result)}),Y(`div`,{class:`plsub`,children:[`Earning `,Y(`b`,{children:Z(g.earning)}),` · Costs `,Y(`b`,{children:Z(g.cost)})]}),Y(`div`,{class:`small muted`,children:[g.meters?g.meters+` m woven`:`Nothing woven`,s.loans.length?` · `+rt(e.loanView):``]})]}),v&&Y(`button`,{class:`tip tipbtn`,onClick:()=>c(`setup`),children:[Y(`span`,{children:v}),Y(`b`,{children:`›`})]}),_.length>0&&Y(`div`,{class:`card warns`,children:_.map((e,t)=>Y(`div`,{class:`wline `+e.level,children:[Y(`span`,{"aria-hidden":`true`,children:e.level===`warn`?`⚠️`:`ℹ️`}),Y(`span`,{children:e.text})]},t))}),Y(`div`,{class:`card`,children:[Y(`button`,{class:`hrow`,onClick:()=>h(`earn`),"aria-expanded":!!d.earn,children:[Y(`b`,{class:`grow`,children:`Earning`}),Y(`b`,{class:`in`,children:Z(g.earning)}),Y(`i`,{class:`caret`,children:d.earn?`▴`:`▾`})]}),d.earn&&Y(`div`,{class:`items`,children:[!g.earnLines.length&&Y(`div`,{class:`small muted`,children:`Nothing woven.`}),g.earnLines.map(e=>Y(`div`,{class:`pline`,children:[Y(`span`,{class:`grow`,children:[e.name,e.design?` · `+e.design:``,Y(`small`,{children:[e.meters,` m × `,e.price===null?`no price`:`₹`+e.price]})]}),Y(`b`,{children:e.price===null?`—`:Z(e.amount)})]},e.machineId))]})]}),Y(`div`,{class:`card`,children:[Y(`div`,{class:`hrow static`,children:[Y(`b`,{class:`grow`,children:`Costs`}),Y(`b`,{class:`out`,children:Z(g.cost)})]}),g.groups.map(t=>Y(`div`,{class:`grp`,children:[Y(`button`,{class:`hrow`,onClick:()=>h(t.key),"aria-expanded":!!d[t.key],children:[Y(`span`,{class:`grow`,children:t.label}),Y(`span`,{class:`amt`,children:Z(t.total)}),Y(`i`,{class:`caret`,children:d[t.key]?`▴`:`▾`})]}),d[t.key]&&Y(`div`,{class:`items`,children:[t.items.map((n,r)=>Y(`div`,{class:`pline`,children:[Y(`span`,{class:`grow`,children:[n.name,n.note&&Y(`small`,{children:n.note})]}),Y(`b`,{children:Z(n.amount)}),t.key===`bank`&&n.id&&!String(n.id).startsWith(`pb-`)&&e.can(`pnl`,`delete`)&&Y(`button`,{class:`x mini`,"aria-label":`Remove `+n.name,onClick:()=>m({type:`unbank`,id:n.id}),children:`×`})]},r)),t.key===`bank`&&e.can(`pnl`,`add`)&&Y(`button`,{class:`linkbtn`,onClick:()=>m({type:`bank`}),children:`＋ Add a payment made by bank`})]})]},t.key))]}),Y(`p`,{class:`small muted hint`,children:`Tap a heading to see what's in it. Bank payments come from the passbook (Cashbook › Bank) by their category; switch categories on or off in Setup › Bank categories.`})]}),p&&p.type===`bank`&&Y(at,{ctx:e,date:i<=n?i:n,onClose:()=>m(null)}),p&&p.type===`unbank`&&Y(ot,{ctx:e,id:p.id,onClose:()=>m(null)})]})}function at({ctx:e,date:t,onClose:n}){let{toast:r,name:i,today:a,start:o}=e,[s,c]=K(t),[l,u]=K(``),[d,f]=K(``),[p,m]=K(``),[h,g]=K(!1);async function _(){if(!l.trim())return r(`Write what it was for.`);if(!(Number(d)>0))return r(`Enter the amount.`);if(!D(s)||s>a)return r(`Choose a date up to today.`);g(!0);try{await X.addBank({date:s,name:l.trim(),amount:Number(d),note:p.trim()},i),r(`Added.`),n()}catch(e){r(E(e)),g(!1)}}return Y(P,{title:`Payment made by bank`,onClose:n,children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`A cost of the jacquard unit paid by bank or UPI, so it isn't in the Cashbook. It counts on its date.`}),Y(`label`,{class:`f`,children:[`What for`,Y(`input`,{value:l,placeholder:`Loom repair`,onInput:e=>u(e.target.value),maxLength:60})]}),Y(`label`,{class:`f`,children:[`Amount ₹`,Y(`input`,{type:`number`,inputMode:`decimal`,value:d,onInput:e=>f(e.target.value)})]}),Y(`label`,{class:`f`,children:[`Date`,Y(`input`,{type:`date`,value:s,min:o,max:a,onInput:e=>c(e.target.value)})]}),Y(`label`,{class:`f`,children:[`Note (optional)`,Y(`input`,{value:p,placeholder:`UPI to Patel Engineering`,onInput:e=>m(e.target.value),maxLength:80})]}),Y(`button`,{class:`btn`,disabled:h,onClick:_,children:h?`Saving…`:`Add`})]})}function ot({ctx:e,id:t,onClose:n}){let{pd:r,toast:i,name:a}=e,o=r.bank.find(e=>e.id===t);return o?Y(P,{title:`Remove this payment?`,onClose:n,children:[Y(`p`,{style:`margin-top:0`,children:[o.name,` · `,Z(Math.round(Number(o.amount)*100)),` on `,x(o.date)]}),Y(`button`,{class:`btn danger`,onClick:()=>{X.removeBank(o,a).then(()=>i(`Removed.`)).catch(e=>i(E(e))),n()},children:`Remove`})]}):null}var st=e=>Math.round(Number(e)||0).toLocaleString(`en-IN`),ct=e=>(e<0?`−₹`:`₹`)+(Math.abs(e)/100).toFixed(2);function lt({ctx:e,month:t}){let{input:n,start:r,goTab:i}=e,[a,o]=K(`m`),[s,c]=K(`machine`),l=le(t),u=a===`2`?t+`-16`:t+`-01`,f=a===`1`?t+`-15`:l,p=d(n,u,f,s),m=p.rows.some(e=>e.noPrice||e.noRate),h=p.from>p.to||!p.rows.length,g=p.breakEven;return Y(J,{children:[Y(`div`,{class:`seg`,children:[Y(`button`,{class:a===`1`?`on md`:``,onClick:()=>o(`1`),children:`1–15`}),Y(`button`,{class:a===`2`?`on md`:``,onClick:()=>o(`2`),children:[`16–`,Number(l.slice(8))]}),Y(`button`,{class:a===`m`?`on md`:``,onClick:()=>o(`m`),children:`Month`})]}),Y(`div`,{class:`seg`,children:[Y(`button`,{class:s===`machine`?`on md`:``,onClick:()=>c(`machine`),children:`Looms`}),Y(`button`,{class:s===`design`?`on md`:``,onClick:()=>c(`design`),children:`Designs`})]}),h?Y(`div`,{class:`card empty`,children:[`Nothing woven to show for these days`,p.from>p.to?`. The P&L starts on `+x(r):``,`.`]}):Y(J,{children:[g&&Y(`div`,{class:`card breakeven `+(g.need!=null&&g.perDay>=g.need?`ok`:`low`),children:g.need==null?Y(`div`,{class:`be-big`,children:`After wages and electricity nothing is left a meter, so no pace covers the costs.`}):Y(J,{children:[Y(`div`,{class:`be-big`,children:[`Break-even `,Y(`b`,{children:[st(g.need),` m a day`]}),` · woven `,Y(`b`,{children:[st(g.perDay),` m a day`]})]}),Y(`p`,{class:`small`,style:`margin:4px 0 0`,children:[g.perDay>=g.need?`Above it: the unit makes money at this pace.`:`Below it: the unit loses money at this pace.`,` After wages and electricity each meter leaves `,ct(g.margin),`; the other costs come to `,Z(g.fixedPerDay),` a day.`]})]})}),Y(`div`,{class:`card ledger-card`,children:[Y(`table`,{class:`ptable mtable`,children:[Y(`thead`,{children:Y(`tr`,{children:[Y(`th`,{children:s===`design`?`Design`:`Loom`}),Y(`th`,{children:`Meters`}),Y(`th`,{children:`Earning`}),Y(`th`,{children:`Wages`}),Y(`th`,{children:`Profit`}),Y(`th`,{children:`a meter`})]})}),Y(`tbody`,{children:[p.rows.map(e=>Y(`tr`,{children:[Y(`td`,{children:[e.name,(e.noPrice>0||e.noRate>0)&&Y(`span`,{title:`Price or wage rate missing`,children:` ⚠️`})]}),Y(`td`,{children:st(e.meters)}),Y(`td`,{children:Z(e.earning)}),Y(`td`,{children:Z(e.wages)}),Y(`td`,{class:e.profit<0?`out`:e.profit>0?`in`:``,children:Z(e.profit)}),Y(`td`,{class:e.perMeter<0?`out`:e.perMeter>0?`in`:``,children:ct(e.perMeter)})]},e.key)),Y(`tr`,{class:`tot`,children:[Y(`td`,{children:`Total`}),Y(`td`,{children:st(p.totals.meters)}),Y(`td`,{children:Z(p.totals.earning)}),Y(`td`,{children:Z(p.totals.wages)}),Y(`td`,{class:p.totals.profit<0?`out`:`in`,children:Z(p.totals.profit)}),Y(`td`,{children:p.totals.meters?ct(p.totals.profit/p.totals.meters):``})]})]})]}),Y(`p`,{class:`small muted`,style:`margin:8px 4px 0`,children:[x(p.from),` to `,x(p.to),`, best a meter first. Wages: meter wages with incentive`,s===`machine`?`, and Beam pessing on that loom`:``,`. Profit: earning minus wages and a share of every other cost by meters (`,Z(p.totals.other),` in all: salaries, rent, electricity, cash, bank`,n.loanView===`none`?``:`, loans`,`).`]}),m&&Y(`button`,{class:`linkbtn`,onClick:()=>i(`setup`),children:`⚠️ Some meters have no price or no wage rate. Set the prices in Setup ›`})]})]})]})}var ut=`#2a78d6`,dt=`#c62f3b`;function ft(e){if(e<=0)return 1e3;let t=e/3,n=10**Math.floor(Math.log10(t)),r=t/n;return(r<=1?1:r<=2?2:r<=5?5:10)*n}function pt({rows:e,month:t,picked:n,onPick:r,today:i,wide:a,billed:o}){let s=a?900:340,c=a?130:170,l=s-46-6,u=c-18-22,d=e.map(e=>e.result/100),f=Math.max(0,...d),p=Math.min(0,...d),m=ft(f-p),h=Math.max(m,Math.ceil(f/m)*m),g=Math.min(0,Math.floor(p/m)*m),_=e=>18+(h-e)/(h-g||1)*u,v=[];for(let e=g;e<=h+1e-9;e+=m)v.push(e);let y=Number(le(t).slice(8))||31,b=l/y,S=Math.max(3,Math.min(24,b-2)),C=e=>Number(e.slice(8)),w=e=>46+(C(e)-1)*b,T=k(i)===t?C(i):0,E=[];for(let e of[1,T,y,...Array.from({length:Math.floor(y/5)},(e,t)=>(t+1)*5)])e&&!E.some(t=>Math.abs(t-e)<=1)&&E.push(e);E.sort((e,t)=>e-t);let D=e.reduce((e,t)=>t.result>0&&(!e||t.result>e.result)?t:e,null),O=e.reduce((e,t)=>t.result<0&&(!e||t.result<e.result)?t:e,null),A=e=>e===0?`0`:Se(e*100).replace(`₹`,``),j=(e,t)=>{let n=_(0),r=_(t),i=Math.abs(r-n);if(i<.5)return``;let a=Math.min(4,i,S/2);return t>0?`M${e},${n}V${r+a}Q${e},${r} ${e+a},${r}H${e+S-a}Q${e+S},${r} ${e+S},${r+a}V${n}Z`:`M${e},${n}V${r-a}Q${e},${r} ${e+a},${r}H${e+S-a}Q${e+S},${r} ${e+S},${r-a}V${n}Z`},M=e=>{let t=w(e.date)+b/2,n=e.result/100,r=n>=0?_(n)-5:_(n)+13;return Y(`text`,{x:Math.min(s-6-14,Math.max(60,t)),y:r,class:`pval`,"text-anchor":`middle`,children:Se(e.result)})};return Y(`svg`,{class:`pchart`,viewBox:`0 0 ${s} ${c}`,role:`img`,"aria-label":(o?`Challans of each day at the party prices`:`Profit or loss of each day`)+(D?`, best `+Se(D.result)+` on day `+C(D.date):``)+(O?`, worst `+Se(O.result)+` on day `+C(O.date):``),children:[v.map(e=>Y(`g`,{children:[Y(`line`,{x1:46,x2:s-6,y1:_(e),y2:_(e),class:e===0?`pzero`:`pgrid`}),Y(`text`,{x:40,y:_(e)+4,class:`ptick`,"text-anchor":`end`,children:A(e)})]},e)),e.map(e=>{let t=j(w(e.date)+(b-S)/2,e.result/100);return t&&Y(`path`,{d:t,fill:e.result<0?dt:ut,opacity:n&&n!==e.date?.45:1},e.date)}),E.map(e=>Y(`text`,{x:46+(e-.5)*b,y:c-6,class:`ptick`+(e===T?` ptoday`:``),"text-anchor":`middle`,children:e},`d`+e)),D&&M(D),O&&M(O),e.map(e=>Y(`rect`,{class:`phit`,x:w(e.date),y:18,width:b,height:u+22,onClick:()=>r(e.date),children:Y(`title`,{children:x(e.date)+`: `+(o?`challans`:we(e.result).toLowerCase())+` `+Z(Math.abs(e.result))})},`hit`+e.date))]})}function mt({ctx:e}){let{input:t,today:n,start:r,pick:i,toast:a}=e,o=k(n),[s,c]=K(()=>{let t=e.date?k(e.date):o;return t>o?o:t}),[l,u]=K(``),[d,p]=K(``),[m,h]=K(`days`),[g,_]=K(Ce),v=g===`bills`,y=e=>{_(e),p(``);try{localStorage.setItem(Te,e)}catch{}},b=ye(v),[S,C]=K(ve),E=e=>{C(e);try{localStorage.setItem(_e,e?`1`:`0`)}catch{}},D=e.pd.loans.length>0,O=f(t,s+`-01`,le(s));Oe(s===o&&!!(e.canChange&&e.canChange(`pnl`)),s,O,e.name);let A=!v&&S,M=be(A),N=A&&M.rate?T(O,M.rate):O,P=w(N.totals,N.order),I=[];for(let e=0;e<12;e++){let t=U(o,-e);le(t)>=r&&I.push(t)}let L=k(r),R=N.days.find(e=>e.date===d)||null,z=v&&b.ready&&!b.error?Ye(b.invoices,b.challans,b.prices,N.from,N.to):null,B=z?S?z.totals.total:z.totals.base:0,ee=z&&{billed:B,gst:S,result:B-N.totals.cost,results:Object.fromEntries([`none`,`interest`,`all`].map(e=>[e,B-(N.totals.earning-N.totals.results[e])]))},V=z?S?z.byDateGst:z.byDate:{},te=Object.keys(V).sort().filter(e=>V[e]>0).map(e=>({date:e,result:V[e]})),re=te.find(e=>e.date===d)||null,H=e=>{c(e),p(``)};function se(){try{let e=N.order.filter(e=>e!==`Loan interest`&&e!==`Loan principal`),t=[];for(let n=2;n<9+e.length;n++)t.push(n);let n=N.days.map(t=>{let n={};for(let e of t.groups)n[e.label]=e.total;let r=t.earning-t.results.none;return[F(t.date),t.meters||null,t.earning/100,...e.map(e=>n[e]?n[e]/100:null),r/100,t.loan.interest/100||null,t.loan.principal/100||null,t.results.none/100,t.results.interest/100,t.results.all/100]}),r=N.totals,i=e=>({v:e,bold:!0}),a=[{name:`Days`,widths:[12,9,12,...e.map(()=>14),13,12,13,14,14,16],money:t,rows:[[`Date`,`Meters`,`Earning`,...e,`Costs without loans`,`Loan interest`,`Loan principal`,`P&L without loans`,`P&L after interest`,`P&L after interest + principal`],...n,[i(`Total`),i(r.meters),i(r.earning/100),...e.map(e=>i((r.groups[e]||0)/100)),i((r.earning-r.results.none)/100),i(r.loan.interest/100),i(r.loan.principal/100),i(r.results.none/100),i(r.results.interest/100),i(r.results.all/100)]]},{name:`Costs`,widths:[30,14],money:[1],rows:[[`Heading`,`Amount`],...e.map(e=>[e,(r.groups[e]||0)/100]),[i(`Costs without loans`),i((r.earning-r.results.none)/100)],[`Loan interest`,r.loan.interest/100],[`Loan principal`,r.loan.principal/100],[],[`Earning`,r.earning/100],[i(`P&L without loans`),i(r.results.none/100)],[i(`P&L after interest`),i(r.results.interest/100)],[i(`P&L after interest + principal`),i(r.results.all/100)]]}];z&&a.push({name:`Bills`,widths:[12,12,26,9,14,12,14],money:[4,5,6],rows:[[`Date`,`Bill no.`,`Party`,`Sarees`,`Before GST`,`GST`,`Total`],...[...z.bills,...z.notBilled].map(e=>[e.date?F(e.date):``,e.billed?e.no:`Not billed`,e.party,e.sarees,e.base/100,e.gst/100,e.total/100]),[i(`Total`),``,``,i(z.totals.sarees),i(z.totals.base/100),i(z.totals.gst/100),i(z.totals.total/100)],[],[`Costs`,``,``,``,N.totals.cost/100],[`Challans of `+W(s)+`, billed or not, at the party prices`],[i(`P&L by bills`),``,``,``,i(ee.result/100)]]}),ae(Ae(a),`P&L `+W(s)+(v?` by bills`:``)+(S?` with GST`:``)+`.xlsx`,Pe)}catch{a(`Could not make the Excel file.`)}}return Y(`div`,{class:`page monthpage dwide`,children:[Y(`div`,{class:`menubar`,children:[Y(`button`,{class:`menu-btn`,disabled:s<=L,onClick:()=>H(U(s,-1)),"aria-label":`Previous month`,children:`‹`}),Y(oe,{id:`month`,openId:l,setOpenId:u,label:W(s),ariaLabel:`Month`,children:I.map(e=>Y(j,{checked:e===s,onSelect:()=>H(e),children:[W(e),e===o?` (this month)`:``]},e))}),Y(`button`,{class:`menu-btn`,disabled:s>=o,onClick:()=>H(U(s,1)),"aria-label":`Next month`,children:`›`}),Y(`div`,{class:`kindsw`,role:`group`,"aria-label":`Earning worked out from`,children:[Y(`button`,{class:v?``:`on`,"aria-pressed":!v,onClick:()=>y(`woven`),children:`Woven`}),Y(`button`,{class:v?`on`:``,"aria-pressed":v,onClick:()=>y(`bills`),children:`Bills`})]}),Y(`label`,{class:`gsttick`+(S?` on`:``),children:[Y(`input`,{type:`checkbox`,checked:S,onChange:e=>E(e.currentTarget.checked)}),`GST`]}),Y(`span`,{class:`grow`}),Y(oe,{id:`more`,openId:l,setOpenId:u,icon:`⋯`,align:`right`,ariaLabel:`More`,children:Y(j,{onSelect:se,children:[`⬇️ Download Excel (`,W(s),`)`]})})]}),v&&Y(ht,{ctx:e,month:s,r:N,billData:b,bl:z,bt:ee,bars:te,picked:d,pickedBill:re,setPicked:p,hasLoans:D}),!v&&Y(`div`,{class:`seg`,children:[Y(`button`,{class:m===`days`?`on md`:``,onClick:()=>h(`days`),children:`Days`}),Y(`button`,{class:m===`machines`?`on md`:``,onClick:()=>h(`machines`),children:`Machines`})]}),!v&&m===`machines`&&Y(lt,{ctx:e,month:s},s),!v&&m===`days`&&Y(nt,{ctx:e}),A&&M.ready&&!M.rate&&Y(`div`,{class:`card warnbox`,children:M.error?`This login can't read the GST %, so this is shown without GST.`:`No GST % is set yet, so this is shown without GST. Set it in Salary › Challan › ⋯ › Party prices.`}),!v&&m===`days`&&!N.days.length&&Y(`div`,{class:`card empty`,children:O.waiting&&O.waiting.cost>0?`No day of `+W(s)+` has all its meters typed yet (they come 3 days later). Its costs so far, `+Z(O.waiting.cost)+`, wait for them.`:`No days to show in `+W(s)+`. The P&L starts on `+x(r)+`.`}),!v&&m===`days`&&N.days.length>0&&Y(J,{children:Y(`div`,{class:`mlayout`,children:[Y(`div`,{class:`card plcard msum `+(N.totals.result<0?`loss`:`profit`),children:[Y(`div`,{class:`plk`,children:[we(N.totals.result),` in `,W(s),s===o?` so far`:``]}),Y(`div`,{class:`plbig`,children:Z(N.totals.result)}),Y(`div`,{class:`plsub`,children:[`Earning `,Y(`b`,{children:Z(N.totals.earning)}),` · Costs `,Y(`b`,{children:Z(N.totals.cost)})]}),Y(`div`,{class:`small muted`,children:[x(N.from),` to `,x(N.to),` · `,N.totals.meters,` m woven`,N.totals.gst?` · with GST `+Z(N.totals.gst):``,D?` · `+rt(e.loanView):``]}),O.waiting&&O.waiting.cost>0&&Y(`div`,{class:`small muted`,children:[`⏳ Meters are typed up to `,x(N.to),`. The costs of `,x(O.waiting.from),O.waiting.to===O.waiting.from?``:` to `+x(O.waiting.to),`, `,Z(O.waiting.cost),`, wait for their meters (they come 3 days later).`]}),(O.gaps||[]).length>0&&Y(`div`,{class:`small warnbox`,style:`margin-top:6px`,children:[`⚠️ No meters and no stop reason: `,O.gaps.map(e=>e.name+` on `+e.dates.slice(0,5).map(x).join(`, `)+(e.dates.length>5?` and `+(e.dates.length-5)+` more`:``)).join(`; `),`. Their earning is left out until the meters or a stop reason are typed in the sheet.`]}),D&&Y(`div`,{class:`three`,children:[[`none`,`Without loans`],[`interest`,`After interest`],[`all`,`After interest + principal`]].map(([t,n])=>Y(`button`,{class:`tw`+(e.loanView===t?` on`:``),onClick:()=>e.setLoanView(t),children:[Y(`span`,{children:n}),Y(`b`,{class:N.totals.results[t]<0?`out`:`in`,children:Z(N.totals.results[t])})]},t))})]}),Y(`div`,{class:`card pchartcard mchart`,children:[Y(`div`,{class:`phead`,children:R?Y(J,{children:[Y(`span`,{class:`grow`,children:[ne(R.date),`: `,we(R.result).toLowerCase(),` `,Y(`b`,{children:Z(Math.abs(R.result))})]}),Y(`button`,{class:`linkbtn`,onClick:()=>i(R.date),children:`Open day ›`})]}):Y(`span`,{class:`grow muted`,children:`Each day's profit or loss. Tap a bar.`})}),Y(pt,{rows:N.days,month:k(N.from),picked:d,onPick:e=>p(e===d?``:e),today:n,wide:qe}),Y(`div`,{class:`pkey`,children:[Y(`span`,{children:[Y(`i`,{style:{background:ut}}),`Profit`]}),Y(`span`,{children:[Y(`i`,{style:{background:dt}}),`Loss`]})]})]}),Y(`div`,{class:`card mcosts`,children:[Y(`h2`,{children:`Costs by heading`}),N.order.map(e=>Y(`div`,{class:`pl`,children:[Y(`span`,{children:e}),Y(`b`,{children:Z(N.totals.groups[e])})]},e)),Y(`div`,{class:`pl ptotal`,children:[Y(`span`,{children:`Total costs`}),Y(`b`,{children:Z(N.totals.cost)})]})]}),P&&Y(`div`,{class:`card mpm`,children:[Y(`h2`,{children:`Per meter woven`}),Y(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The month's money ÷ `,P.meters,` m woven.`]}),Y(`div`,{class:`pl`,children:[Y(`span`,{children:`Earning a meter`}),Y(`b`,{children:ie(P.earning)})]}),P.headings.map(e=>Y(`div`,{class:`pl small`,children:[Y(`span`,{class:`muted`,children:[`· `,e.label]}),Y(`span`,{children:ie(e.amount)})]},e.label)),Y(`div`,{class:`pl`,children:[Y(`span`,{children:`Cost a meter`}),Y(`b`,{children:ie(P.cost)})]}),Y(`div`,{class:`pl ptotal`,children:[Y(`span`,{children:P.result<0?`Loss a meter`:`Profit a meter`}),Y(`b`,{class:P.result<0?`out`:`in`,children:ie(Math.abs(P.result))})]})]}),Y(`div`,{class:`card ledger-card mdays`,children:[Y(`table`,{class:`ptable`,children:[Y(`thead`,{children:Y(`tr`,{children:[Y(`th`,{children:`Date`}),Y(`th`,{children:`Earning`}),Y(`th`,{children:`Costs`}),Y(`th`,{children:`P&L`}),Y(`th`,{children:`So far`})]})}),Y(`tbody`,{children:N.days.slice().reverse().map(e=>Y(`tr`,{class:e.date===n?`today`:``,onClick:()=>i(e.date),children:[Y(`td`,{children:Number(e.date.slice(8))}),Y(`td`,{children:Z(e.earning)}),Y(`td`,{children:Z(e.cost)}),Y(`td`,{class:e.result<0?`out`:`in`,children:Z(e.result)}),Y(`td`,{class:e.running<0?`out`:`in`,children:Z(e.running)})]},e.date))})]}),Y(`p`,{class:`small muted`,style:`margin:8px 4px 0`,children:`Newest first. Tap a day to see its details.`})]})]})})]})}function ht({ctx:e,month:t,r:n,billData:r,bl:i,bt:a,bars:o,picked:s,pickedBill:c,setPicked:l,hasLoans:u}){let{today:d}=e,f=k(d);if(!r.ready)return Y(`div`,{class:`card empty`,children:`Reading the bills…`});if(r.error)return Y(`div`,{class:`card warnbox`,children:[Y(`b`,{children:`This login can't read the bills.`}),Y(`p`,{class:`small`,style:`margin:6px 0 0`,children:`Open the P&L with the master login, or give this login the Invoices tick in Logins.`})]});if(!n.days.length)return Y(`div`,{class:`card empty`,children:[`No days to show in `,W(t),`. The P&L starts on `,x(e.start),`.`]});let p=i.totals,m=e=>ie(Math.round(e/p.sarees));return Y(J,{children:[Y(nt,{ctx:e}),p.missing>0&&Y(`div`,{class:`card warnbox`,children:Y(`p`,{style:`margin:0`,children:[`⚠ `,p.missing===1?`1 challan`:p.missing+` challans`,` this month `,p.missing===1?`has`:`have`,` no quality or party price, so the sales are too low. Add the price in Salary › Challan › ⋯ › Party prices.`]})}),Y(`div`,{class:`mlayout`,children:[Y(`div`,{class:`card plcard msum `+(a.result<0?`loss`:`profit`),children:[Y(`div`,{class:`plk`,children:[we(a.result),` in `,W(t),t===f?` so far`:``,` · by bills`]}),Y(`div`,{class:`plbig`,children:Z(a.result)}),Y(`div`,{class:`plsub`,children:[`Sales `,Y(`b`,{children:Z(a.billed)}),` · Costs `,Y(`b`,{children:Z(n.totals.cost)})]}),Y(`div`,{class:`small muted`,children:[p.challans===1?`1 challan`:p.challans+` challans`,` · `,p.sarees,` sarees · `,a.gst?`with GST`:`before GST`,u?` · `+rt(e.loanView):``]}),u&&Y(`div`,{class:`three`,children:[[`none`,`Without loans`],[`interest`,`After interest`],[`all`,`After interest + principal`]].map(([t,n])=>Y(`button`,{class:`tw`+(e.loanView===t?` on`:``),onClick:()=>e.setLoanView(t),children:[Y(`span`,{children:n}),Y(`b`,{class:a.results[t]<0?`out`:`in`,children:Z(a.results[t])})]},t))})]}),Y(`div`,{class:`card pchartcard mchart`,children:[Y(`div`,{class:`phead`,children:c?Y(`span`,{class:`grow`,children:[ne(c.date),`: challans `,Y(`b`,{children:Z(c.result)})]}):Y(`span`,{class:`grow muted`,children:o.length?`Each day's challans at the party prices, `+(a.gst?`with GST`:`before GST`)+`. Tap a bar.`:`No challans in `+W(t)+(t===f?` yet.`:`.`)})}),Y(pt,{rows:o,month:t,picked:s,onPick:e=>l(e===s?``:e),today:d,wide:qe,billed:!0}),Y(`div`,{class:`pkey`,children:Y(`span`,{children:[Y(`i`,{style:{background:ut}}),`Challans`]})})]}),Y(`div`,{class:`card mcosts`,children:[Y(`h2`,{children:`Costs by heading`}),n.order.map(e=>Y(`div`,{class:`pl`,children:[Y(`span`,{children:e}),Y(`b`,{children:Z(n.totals.groups[e])})]},e)),Y(`div`,{class:`pl ptotal`,children:[Y(`span`,{children:`Total costs`}),Y(`b`,{children:Z(n.totals.cost)})]})]}),p.sarees>0&&Y(`div`,{class:`card mpm`,children:[Y(`h2`,{children:`Per saree`}),Y(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The month's money ÷ `,p.sarees,` sarees on challans.`]}),Y(`div`,{class:`pl`,children:[Y(`span`,{children:`Sales a saree`}),Y(`b`,{children:m(a.billed)})]}),Y(`div`,{class:`pl`,children:[Y(`span`,{children:`Cost a saree`}),Y(`b`,{children:m(n.totals.cost)})]}),Y(`div`,{class:`pl ptotal`,children:[Y(`span`,{children:a.result<0?`Loss a saree`:`Profit a saree`}),Y(`b`,{class:a.result<0?`out`:`in`,children:m(Math.abs(a.result))})]})]}),Y(`div`,{class:`card ledger-card mdays`,children:i.bills.length||i.notBilled.length?Y(J,{children:[Y(`table`,{class:`ptable btable`,children:[Y(`thead`,{children:Y(`tr`,{children:[Y(`th`,{children:`Date`}),Y(`th`,{children:`Bill no.`}),Y(`th`,{children:`Party`}),Y(`th`,{children:`Sarees`}),Y(`th`,{children:`Amount`})]})}),Y(`tbody`,{children:[...i.notBilled,...i.bills.slice().reverse()].map(e=>Y(`tr`,{children:[Y(`td`,{children:e.date?x(e.date):``}),Y(`td`,{children:e.billed?e.no+(e.part?` *`:``):Y(`span`,{class:`muted`,children:`Not billed`})}),Y(`td`,{class:`bparty`,children:e.party}),Y(`td`,{children:e.sarees}),Y(`td`,{children:[e.missing?`⚠ `:``,Z(a.gst?e.total:e.base)]})]},e.id))}),Y(`tfoot`,{children:Y(`tr`,{children:[Y(`td`,{colSpan:3,children:`Total`}),Y(`td`,{children:p.sarees}),Y(`td`,{children:Z(a.gst?p.total:p.base)})]})})]}),Y(`p`,{class:`small muted`,style:`margin:8px 4px 0`,children:[`Every challan of `,W(t),`, billed or not, at the party prices, `,a.gst?`with GST`:`before GST`,` (GST `,Z(p.gst),`). Bills newest first.`,i.bills.some(e=>e.part)?` * The bill also holds challans of another month; only this month's part is here.`:``]})]}):Y(`p`,{class:`muted`,style:`margin:4px`,children:[`No challans in `,W(t),t===f?` yet`:``,`.`]})})]})]})}var gt=[`emi`,`card`,`cc`,`gold`,`hand`],Q=e=>Number(String(e??``).replace(/,/g,``).trim()),_t=e=>e===`month`?`% a month`:`% a year`,vt=(e,t)=>{let n=t&&t.rateNow;if(e.type===`card`){let t=n||{rate:Number(e.rate)||0,unit:e.rateUnit},r=N(e);return t.rate+_t(t.unit)+` + `+r+`% GST = `+I(t.rate,t.unit,r)+`% a year`}return e.type===`emi`&&n?n.rate+`% a year`:Number(e.rate)?e.rateUnit===`month`?`₹`+e.rate+` per ₹100 a month`:e.rate+`% a year`:e.type===`hand`?`No interest`:``},yt={"Gold loan due":`due`,"Gold loan overdue":`overdue`},bt=e=>e.kind===`emi`||e.kind===`cc`?e.balance:e.toClear;function xt({ctx:e}){let{pd:t,today:n}=e,[r,i]=K(null),a=t.loans,o=a.map(e=>V(e,n)),s=[],c=[];a.forEach((e,t)=>(re(e,o[t])?c:s).push(t));let l=s.reduce((e,t)=>e+bt(o[t]),0),u=ce(s.map(e=>a[e]),s.map(e=>o[e]),n,30),d=u.reduce((e,t)=>e+t.amount,0),f=t.expenses.some(e=>e.heading===`EMI`&&_(e.history,n)),p=s.filter(e=>o[e].tooSmall).map(e=>a[e].name),m=r&&r.type===`loan`?a.find(e=>e.id===r.id):null;return Y(`div`,{class:`page`,children:[Y(`div`,{class:`menubar`,children:[Y(`span`,{class:`menu-title`,children:`🏦 Loans`}),Y(`span`,{class:`grow`}),e.can(`pnl`,`add`)&&Y(`button`,{class:`menu-btn add`,"aria-label":`Add a loan`,onClick:()=>i({type:`add`}),children:`＋`})]}),!a.length&&Y(`div`,{class:`card`,children:[Y(`h2`,{children:`No loans yet`}),Y(`p`,{class:`small muted`,style:`margin-top:-4px`,children:`Add each loan of the jacquard unit once: EMI loans, CC or OD, gold loans and hand loans. The P&L then shows the month without loans, with their interest, or with interest and principal.`}),e.can(`pnl`,`add`)&&Y(`button`,{class:`btn`,onClick:()=>i({type:`add`}),children:`＋ Add a loan`})]}),a.length>0&&Y(`div`,{class:`card owecard`,children:[Y(`div`,{class:`plk`,children:`You owe`}),Y(`div`,{class:`plbig`,children:Z(l)}),Y(`div`,{class:`plsub`,children:[`Keep aside for the next 30 days: `,Y(`b`,{children:Z(d)})]}),u.slice(0,6).map((e,t)=>Y(`div`,{class:`pl`,children:[Y(`span`,{children:[x(e.date),` · `,e.loan.name,Y(`small`,{class:e.what===`EMI`?`muted`:`out`,children:[` `,e.gst?`EMI + GST`:yt[e.what]||e.what]})]}),Y(`b`,{children:Z(e.amount)})]},t)),u.length>6&&Y(`div`,{class:`small muted`,children:[`and `,u.length-6,` more`]})]}),(f||p.length>0)&&Y(`div`,{class:`card warns`,children:[f&&Y(`div`,{class:`wline warn`,children:[Y(`span`,{children:`⚠️`}),Y(`span`,{children:`The expense list still has EMIs. Delete them in Setup › Expense list, or they count twice.`})]}),p.map(e=>Y(`div`,{class:`wline warn`,children:[Y(`span`,{children:`⚠️`}),Y(`span`,{children:[`The EMI of `,e,` is less than its monthly interest, so it never repays. Check the EMI and the rate.`]})]},e))]}),gt.map(e=>{let t=s.filter(t=>a[t].type===e);return t.length?Y(`div`,{children:[Y(`h3`,{class:`h3 lh`,children:z[e]}),t.map(e=>Y(St,{loan:a[e],f:o[e],onOpen:()=>i({type:`loan`,id:a[e].id})},a[e].id))]},e):null}),c.length>0&&Y(`details`,{class:`closedlist`,children:[Y(`summary`,{children:[`Closed loans (`,c.length,`)`]}),c.map(e=>Y(St,{loan:a[e],f:o[e],onOpen:()=>i({type:`loan`,id:a[e].id})},a[e].id))]}),a.length>0&&Y(`p`,{class:`small muted hint`,children:`Tap a loan for every EMI or entry, and to add a payment, the bank's outstanding or a change.`}),r&&r.type===`add`&&Y(Tt,{ctx:e,onClose:()=>i(null)}),m&&Y(Dt,{ctx:e,loan:m,onClose:()=>i(null)},m.id)]})}function St({loan:e,f:t,onOpen:n}){let r=Z(bt(t)),i=``;return t.kind===`emi`?i=t.next?`Next EMI `+Z(t.next.amount)+(t.next.gst?` + GST `+Z(t.next.gst):``)+` on `+x(t.next.date)+` · `+t.emisLeft+` left`:`No EMIs left`:t.kind===`cc`?(r=Z(t.balance)+` used`,i=(t.limit?`of `+Z(t.limit)+` limit · `:``)+(t.usedOn?`as of `+x(t.usedOn):`amount used not typed yet`)):i=t.kind===`gold`?`to release`+(e.due?` · due `+x(e.due):``)+(e.grams?` · `+e.grams+` g`:``):(t.interestDue?`with `+Z(t.interestDue)+` interest · `:``)+`since `+x(e.date),Y(`button`,{class:`loancard`,onClick:n,children:[Y(`div`,{class:`lc-top`,children:[Y(`b`,{class:`grow`,children:e.name}),Y(`span`,{class:`small muted`,children:e.lender})]}),Y(`div`,{class:`lc-main`,children:r}),Y(`div`,{class:`small muted`,children:i}),Y(`div`,{class:`lc-foot small`,children:[Y(`span`,{class:`muted`,children:vt(e,t)}),t.kind===`emi`&&t.overdue.length>0&&Y(`span`,{class:`chip bad`,children:`EMI not paid`}),e.closed&&Y(`span`,{class:`chip`,children:[`Closed `,x(e.closed)]})]})]})}var Ct={emi:[`name`,`lender`,`balance`,`asOf`,`rate`,`emi`,`next`,`left`],card:[`name`,`lender`,`balance`,`asOf`,`rate`,`rateUnit`,`emi`,`next`,`left`,`gst`],cc:[`name`,`lender`,`limit`,`rate`],gold:[`name`,`lender`,`amount`,`rate`,`date`,`due`,`grams`],hand:[`name`,`lender`,`amount`,`rate`,`rateUnit`,`date`]},wt=new Set([`balance`,`rate`,`emi`,`left`,`limit`,`amount`,`grams`,`gst`]);function Tt({ctx:e,loan:t,onClose:n,onBack:r}){let{today:i,toast:a,name:o}=e,s=!t,[c,l]=K(t?t.type:`emi`),[u,d]=K(()=>{let e={name:``,lender:``,balance:``,asOf:i,rate:``,emi:``,next:``,left:``,limit:``,amount:``,date:i,due:``,grams:``,rateUnit:`month`,gst:`18`};if(t)for(let n of Object.keys(e))t[n]!=null&&(e[n]=String(t[n]));return e}),[f,p]=K(!1),m=e=>t=>d(n=>({...n,[e]:t.target.value})),h=(e,t,n={})=>Y(`label`,{class:`f`,children:[t,Y(`input`,{value:u[e],onInput:m(e),...n})]}),g={type:`number`,inputMode:`decimal`};function _(){if(!u.name.trim())return`Enter a name for the loan.`;if(c===`emi`||c===`card`){if(!(Q(u.balance)>0))return`Enter the balance now (for a new loan, the loan amount).`;if(!D(u.asOf))return`Choose the date of that balance.`;if(!(Q(u.rate)>=0)||u.rate===``)return`Enter the interest rate.`;if(!(Q(u.emi)>0))return`Enter the EMI.`;if(!D(u.next)||u.next<u.asOf)return`Choose the next EMI date (after the balance date).`;if(u.left!==``&&!(Q(u.left)>0))return`EMIs left must be a number, or leave it empty.`;if(c===`card`&&(u.gst===``||!(Q(u.gst)>=0)||Q(u.gst)>50))return`Check the GST % (18 on card loans).`}else if(c===`cc`){if(u.limit!==``&&!(Q(u.limit)>=0))return`Check the limit.`}else{if(!(Q(u.amount)>0))return`Enter the amount taken.`;if(u.rate!==``&&!(Q(u.rate)>=0))return`Check the interest.`;if(!D(u.date))return`Choose the date taken.`;if(c===`gold`&&u.due&&!D(u.due))return`Check the due date.`}return``}async function v(){let e=_();if(e)return a(e);let i={type:c};for(let e of Ct[c])e===`rateUnit`?i.rateUnit=u.rateUnit:wt.has(e)?u[e]!==``&&(i[e]=Q(u[e])):u[e]&&(i[e]=String(u[e]).trim());(c===`gold`||c===`hand`)&&i.rate===void 0&&(i.rate=0),p(!0);try{s?await X.addLoan(i,o):await X.editLoan(t,i,o),a(s?`Loan added.`:`Saved.`),(r||n)()}catch(e){a(E(e)),p(!1)}}let y={emi:`HDFC loom loan`,card:`HDFC card loan`,cc:`TMB OD`,gold:`Gold loan`,hand:`Uncle`}[c],b=Q(u.rate)*(c===`card`&&u.rateUnit===`month`?12:1),x=c!==`card`||!(Q(u.rate)>0)?``:u.rateUnit===`year`&&Q(u.rate)<4?`That looks like a rate a month. If the statement says a month, tap % a month.`:u.rateUnit===`month`&&Q(u.rate)>4?`That looks like a rate a year. If the statement says a year, tap % a year.`:``;return Y(P,{title:s?`Add a loan`:`Opening details · `+t.name,onClose:n,children:[s&&Y(`div`,{class:`seg segwrap`,children:gt.map(e=>Y(`button`,{class:c===e?`on md`:``,onClick:()=>l(e),children:z[e]},e))}),h(`name`,`Name`,{placeholder:y,maxLength:40}),h(`lender`,c===`hand`?`From whom`:c===`card`?`Card (bank)`:`Bank or company`,{maxLength:40}),(c===`emi`||c===`card`)&&Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin:-4px 0 10px`,children:c===`card`?`From the card statement or the bank app: the loan's balance (without GST) and its date. For a new loan, the balance is the loan amount and its date the day you got it.`:`From the bank app or the loan statement. For a new loan, the balance is the loan amount and its date the day you got it.`}),h(`balance`,`Balance now ₹`,g),h(`asOf`,`Balance as of`,{type:`date`,max:i}),c===`card`&&Y(`div`,{class:`seg`,children:[Y(`button`,{class:u.rateUnit===`month`?`on md`:``,onClick:()=>d(e=>({...e,rateUnit:`month`})),children:`% a month`}),Y(`button`,{class:u.rateUnit===`year`?`on md`:``,onClick:()=>d(e=>({...e,rateUnit:`year`})),children:`% a year`})]}),h(`rate`,c===`card`?`Interest `+_t(u.rateUnit):`Interest % a year`,g),x&&Y(`p`,{class:`small out`,style:`margin:-6px 0 10px`,children:x}),h(`emi`,c===`card`?`EMI ₹ (without GST)`:`EMI ₹`,g),h(`next`,c===`card`?`Next EMI due date (on the card bill)`:`Next EMI date`,{type:`date`}),h(`left`,`EMIs left (optional)`,{type:`number`,inputMode:`numeric`}),!u.emi&&Q(u.balance)>0&&Q(u.left)>0&&u.rate!==``&&Y(`button`,{class:`linkbtn`,onClick:()=>d(e=>({...e,emi:String(M(Q(u.balance),b,Q(u.left)))})),children:`Work out the EMI from the balance, rate and EMIs left`}),c===`card`&&h(`gst`,`GST on the interest %`,g),Y(`p`,{class:`small muted`,children:c===`card`?`The card bill adds this GST to each EMI’s interest. The app adds it too, keeps it aside with the EMI and counts it with the interest. Pay the full card bill each month: a part payment brings card interest the app doesn’t count.`:`The bank takes each EMI on its date, so the app counts it as paid by itself. If one bounces, mark it not paid.`})]}),c===`cc`&&Y(J,{children:[h(`limit`,`Limit ₹`,g),h(`rate`,`Interest % a year (for reference)`,g),Y(`p`,{class:`small muted`,children:`You type the amount used and each month's interest from the bank statement, in the loan's page.`})]}),(c===`gold`||c===`hand`)&&Y(J,{children:[h(`amount`,`Amount taken ₹`,g),h(`date`,`Date taken`,{type:`date`,max:i}),c===`hand`&&Y(`div`,{class:`seg`,children:[Y(`button`,{class:u.rateUnit===`month`?`on md`:``,onClick:()=>d(e=>({...e,rateUnit:`month`})),children:`₹ per ₹100 a month`}),Y(`button`,{class:u.rateUnit===`year`?`on md`:``,onClick:()=>d(e=>({...e,rateUnit:`year`})),children:`% a year`})]}),h(`rate`,c===`hand`?u.rateUnit===`month`?`Interest ₹ per ₹100 a month (0 if none)`:`Interest % a year (0 if none)`:`Interest % a year`,g),c===`gold`&&h(`due`,`Due date`,{type:`date`}),c===`gold`&&h(`grams`,`Gold (grams)`,g)]}),Y(`button`,{class:`btn`,disabled:f,onClick:v,children:f?`Saving…`:s?`Add the loan`:`Save`}),r&&Y(`button`,{class:`linkbtn`,style:`display:block`,onClick:r,children:`‹ Back`})]})}var Et={outstanding:`Bank outstanding`,part:`Part payment`,rate:`Rate change`,bounce:`EMI not paid`,late:`Paid late`,used:`Amount used`,interest:`Month's interest`,pay:`Payment`,more:`Took more`};function Dt({ctx:e,loan:t,onClose:n}){let{today:r,toast:i,name:a}=e,o=e.can(`pnl`,`add`),s=e.can(`pnl`,`edit`),c=e.can(`pnl`,`delete`),l=V(t,r),[u,d]=K(null),[f,p]=K(``),[m,h]=K(!1);if(u===`edit`)return Y(Tt,{ctx:e,loan:t,onClose:n,onBack:()=>d(null)});if(u)return Y(kt,{ctx:e,loan:t,f:l,kind:u,onClose:n,onBack:()=>d(null)});let g=Object.entries(t.events||{}).map(([e,t])=>({id:e,...t})),_=e.pd.loanLinked&&e.pd.loanLinked.has(t.id),v=n=>!_||n.kind!==`emi`||n.future||!e.pd.bankUpTo||n.date>e.pd.bankUpTo?null:S((e.pd.loanPaid||{})[t.id],n.date,n.amount+(n.gst||0))?Y(`small`,{class:`in`,children:`✓ seen in the bank`}):Y(`small`,{class:`out`,children:`⚠️ not seen in the bank`}),y=(e,t)=>g.find(n=>n.type===e&&n.date===t),b=e=>{if(f!==e)return p(e);p(``),X.removeLoanEvent(t,e,a).then(()=>i(`Removed.`)).catch(e=>i(E(e)))},C=e=>e&&c?Y(`button`,{class:`x mini`+(f===e?` sure`:``),"aria-label":`Remove this entry`,onClick:()=>b(e),children:f===e?`Remove?`:`×`}):null,w,T,D;if(l.kind===`emi`){let e=l.rows.filter(e=>e.kind===`rate`&&e.date<=r).slice(-1)[0];w=Y(`div`,{class:`grid2 lnums`,children:[Y(`div`,{children:[Y(`div`,{class:`k`,children:`Balance today`}),Y(`div`,{class:`v`,children:Z(l.balance)})]}),Y(`div`,{children:[Y(`div`,{class:`k`,children:`Next EMI`}),Y(`div`,{class:`v`,children:l.next?Z(l.next.amount):`—`}),Y(`div`,{class:`small muted`,children:l.next?(l.next.gst?`+ GST `+Z(l.next.gst)+` · `:``)+x(l.next.date):``})]}),Y(`div`,{children:[Y(`div`,{class:`k`,children:`EMIs left`}),Y(`div`,{class:`v`,children:l.emisLeft}),Y(`div`,{class:`small muted`,children:l.end?`last `+x(l.end)+` `+l.end.slice(0,4):``})]}),Y(`div`,{children:[Y(`div`,{class:`k`,children:`Rate · EMI`}),Y(`div`,{class:`v small2`,children:l.rateNow.rate+(l.rateNow.unit===`month`?`% a month`:`%`)+` · `+Z(e?e.emi:Math.round(Q(t.emi)*100))})]})]}),T=o&&Y(`div`,{class:`actgrid`,children:[Y(`button`,{class:`btn small`,onClick:()=>d(`outstanding`),children:`Update outstanding`}),Y(`button`,{class:`btn small alt`,onClick:()=>d(`part`),children:`Part payment`}),Y(`button`,{class:`btn small alt`,onClick:()=>d(`rate`),children:`Rate change`}),Y(`button`,{class:`btn small alt`,onClick:()=>d(`bounce`),children:`An EMI not paid`})]});let n=l.rows.filter(e=>!e.future).reverse(),i=l.rows.filter(e=>e.future),a=(e,t)=>{let n,r=null,i=null,a=null;if(e.kind===`emi`)n=(e.future?`EMI`:`EMI ✓`)+` · interest `+Z(e.interest)+(e.gst?` + GST `+Z(e.gst):``)+` · principal `+Z(e.principal);else if(e.kind===`bounce`){n=`EMI not paid`;let t=y(`bounce`,e.date);i=t&&t.id,!e.paid&&o?a=Y(`button`,{class:`linkbtn`,onClick:()=>d(`late:`+e.date),children:`Mark paid`}):n+=` · paid later`}else if(e.kind===`late`){n=`Paid late (EMI of `+x(e.for)+`) · interest `+Z(e.interest)+(e.gst?` + GST `+Z(e.gst):``);let t=g.find(t=>t.type===`late`&&t.date===e.date&&t.emi===e.for);i=t&&t.id}else if(e.kind===`part`)n=`Part payment`,i=e.id;else if(e.kind===`adjust`)n=`Bank outstanding`,r=(e.interest>=0?`+`:``)+Z(e.interest)+` into `+W(e.month)+` interest`,i=e.id;else if(e.kind===`rate`){n=`Rate `+e.rate+(e.unit===`month`?`% a month`:`%`)+` · EMI `+Z(e.emi);let t=y(`rate`,e.date);i=t&&t.id}let s=e.kind===`adjust`?Z(e.balance):e.kind===`rate`?``:Z(e.amount+(e.gst||0));return Y(`div`,{class:`evrow`+(e.future?` fut`:``)+(e.kind===`bounce`&&!e.paid?` bad`:``),children:[Y(`span`,{class:`evd`,children:x(e.date)}),Y(`span`,{class:`grow`,children:[n,r?Y(`small`,{children:r}):e.kind!==`rate`&&Y(`small`,{children:[`left `,Z(e.balance)]}),a,v(e)]}),Y(`b`,{children:s}),C(i)]},t)};D=Y(J,{children:[Y(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Coming`}),Y(`div`,{class:`card evcard`,children:[!i.length&&Y(`div`,{class:`empty`,children:`No EMIs left.`}),(m?i:i.slice(0,6)).map(a),!m&&i.length>6&&Y(`button`,{class:`linkbtn`,onClick:()=>h(!0),children:[`Show all `,i.length]})]}),Y(`h3`,{class:`h3`,children:`Done`}),Y(`div`,{class:`card evcard`,children:[!n.length&&Y(`div`,{class:`empty`,children:[`Nothing yet. The first EMI is on `,x(t.next),`.`]}),n.map(a)]})]})}else if(l.kind===`cc`){let e=Object.keys(l.interest).sort().reverse().slice(0,3);w=Y(`div`,{class:`grid2 lnums`,children:[Y(`div`,{children:[Y(`div`,{class:`k`,children:`Used`}),Y(`div`,{class:`v`,children:Z(l.balance)}),Y(`div`,{class:`small muted`,children:l.usedOn?`as of `+x(l.usedOn):`not typed yet`})]}),Y(`div`,{children:[Y(`div`,{class:`k`,children:`Limit · free`}),Y(`div`,{class:`v small2`,children:l.limit?Z(l.limit)+` · `+Z(Math.max(0,l.limit-l.balance)):`—`})]}),e.map(e=>Y(`div`,{children:[Y(`div`,{class:`k`,children:[`Interest `,W(e)]}),Y(`div`,{class:`v small2`,children:Z(l.interest[e])})]},e))]}),T=o&&Y(`div`,{class:`actgrid`,children:[Y(`button`,{class:`btn small`,onClick:()=>d(`used`),children:`Amount used`}),Y(`button`,{class:`btn small alt`,onClick:()=>d(`interest`),children:`Month's interest`})]}),D=Y(Ot,{events:g.filter(e=>e.type===`used`||e.type===`interest`),x:C})}else w=Y(`div`,{class:`grid2 lnums`,children:[Y(`div`,{children:[Y(`div`,{class:`k`,children:`Still owed`}),Y(`div`,{class:`v`,children:Z(l.balance)})]}),Y(`div`,{children:[Y(`div`,{class:`k`,children:t.type===`gold`?`To release`:`To clear`}),Y(`div`,{class:`v`,children:Z(l.toClear)}),Y(`div`,{class:`small muted`,children:t.type===`gold`&&t.due?`due `+x(t.due):``})]}),Y(`div`,{children:[Y(`div`,{class:`k`,children:`Interest so far`}),Y(`div`,{class:`v small2`,children:Z(l.accrued)}),Y(`div`,{class:`small muted`,children:[`paid `,Z(l.paidInterest)]})]}),Y(`div`,{children:[Y(`div`,{class:`k`,children:`Interest due`}),Y(`div`,{class:`v small2`,children:Z(l.interestDue)}),Y(`div`,{class:`small muted`,children:vt(t)})]})]}),T=o&&Y(`div`,{class:`actgrid`,children:[Y(`button`,{class:`btn small`,onClick:()=>d(`pay`),children:`Payment`}),Y(`button`,{class:`btn small alt`,onClick:()=>d(`more`),children:`Took more`})]}),D=Y(Ot,{events:g.filter(e=>e.type===`pay`||e.type===`more`),x:C});return Y(P,{title:t.name,onClose:n,children:[Y(`p`,{class:`small muted`,style:`margin-top:-6px`,children:[z[t.type],t.lender?` · `+t.lender:``,vt(t,l)?` · `+vt(t,l):``]}),s&&Y(`button`,{class:`btn small alt editdetails`,onClick:()=>d(`edit`),children:`✏️ Edit opening details`}),w,T,D,s&&Y(`div`,{class:`actgrid`,style:`margin-top:12px`,children:t.closed?Y(`button`,{class:`btn small alt`,onClick:()=>X.reopenLoan(t,a).then(()=>i(`Open again.`)).catch(e=>i(E(e))),children:`Open again`}):Y(`button`,{class:`btn small alt`,onClick:()=>d(`close`),children:`Close the loan`})}),c?f===`loan`?Y(`div`,{class:`checkcard`,style:`margin-top:10px`,children:[Y(`p`,{style:`margin-top:0`,children:[`This takes `,t.name,` off the Loans tab and out of the P&L, also for past days. To end it from a date instead, use Close the loan.`]}),Y(`button`,{class:`btn danger`,onClick:()=>{X.removeLoan(t,a).then(()=>i(`Removed.`)).catch(e=>i(E(e))),n()},children:[`Remove `,t.name]})]}):Y(`button`,{class:`linkbtn out`,onClick:()=>p(`loan`),children:`Remove this loan`}):null]})}function Ot({events:e,x:t}){let n=e.slice().sort((e,t)=>(e.date||e.month)<(t.date||t.month)?1:-1);return Y(J,{children:[Y(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Entries`}),Y(`div`,{class:`card evcard`,children:[!n.length&&Y(`div`,{class:`empty`,children:`Nothing typed yet.`}),n.map(e=>Y(`div`,{class:`evrow`,children:[Y(`span`,{class:`evd`,children:e.month?W(e.month).slice(0,3):x(e.date)}),Y(`span`,{class:`grow`,children:[Et[e.type],e.auto&&Y(`small`,{children:`from the passbook (Cashbook › Bank)`}),e.type===`pay`&&Y(`small`,{children:[`principal ₹`,Number(e.principal||0).toLocaleString(`en-IN`),` · interest ₹`,Number(e.interest||0).toLocaleString(`en-IN`)]})]}),Y(`b`,{children:[`₹`,Number(e.type===`pay`?(Number(e.principal)||0)+(Number(e.interest)||0):e.amount).toLocaleString(`en-IN`,{maximumFractionDigits:2})]}),!e.auto&&t(e.id)]},e.id))]})]})}function kt({ctx:e,loan:t,f:n,kind:r,onClose:i,onBack:a}){let{today:o,toast:s,name:c}=e,l=r.startsWith(`late:`)?r.slice(5):null,u=l?`late`:r,d=n.rows?n.rows.filter(e=>e.kind===`emi`&&!e.future).slice(-6).reverse():[],f=U(k(o),-1),[p,m]=K({amount:``,date:o,into:`this`,rate:``,emi:``,principal:``,interest:``,month:f,which:d[0]?d[0].date:``}),[h,g]=K(!1),_=e=>t=>m(n=>({...n,[e]:t.target.value})),v={type:`number`,inputMode:`decimal`},y=(e,t,n={})=>Y(`label`,{class:`f`,children:[t,Y(`input`,{value:p[e],onInput:_(e),...n})]}),b=null;if(u===`outstanding`&&D(p.date)){let e=Math.round(Q(t.balance)*100);for(let t of n.rows)t.date<=p.date&&(e=t.balance);let r=Math.round(Q(p.amount)*100)-e,i=p.into===`last`?U(k(p.date),-1):k(p.date);b=p.amount===``?Y(`p`,{class:`small muted`,children:[`The app has `,Z(e),` on that date.`]}):Y(`div`,{class:`tip`,children:Y(`span`,{children:[`The app has `,Z(e),` on that date. Difference `,r>=0?`+`:``,Z(r),` goes into `,W(i),` interest.`,r<0?` If you made a part payment, add it as a part payment instead.`:``]})})}function S(){let e=p.date;if(u!==`interest`&&u!==`bounce`&&(!D(e)||e>o))return`Choose a date up to today.`;switch(u){case`outstanding`:return Q(p.amount)>=0&&p.amount!==``?{type:`outstanding`,date:e,amount:Q(p.amount),into:p.into}:`Enter the outstanding from the bank.`;case`part`:return Q(p.amount)>0?{type:`part`,date:e,amount:Q(p.amount)}:`Enter the amount paid.`;case`rate`:return!(Q(p.rate)>=0)||p.rate===``?`Enter the new rate.`:{type:`rate`,date:e,rate:Q(p.rate),...t.type===`card`&&t.rateUnit===`month`?{unit:`month`}:{},...p.emi===``?{}:{emi:Q(p.emi)}};case`bounce`:return p.which?{type:`bounce`,date:p.which}:`Choose the EMI.`;case`late`:return{type:`late`,date:e,emi:l};case`used`:return Q(p.amount)>=0&&p.amount!==``?{type:`used`,date:e,amount:Q(p.amount)}:`Enter the amount used.`;case`interest`:return Q(p.amount)>=0&&p.amount!==``?{type:`interest`,month:p.month,amount:Q(p.amount)}:`Enter the month's interest.`;case`pay`:return Q(p.principal||0)+Q(p.interest||0)>0?{type:`pay`,date:e,principal:Q(p.principal||0),interest:Q(p.interest||0)}:`Enter the principal or the interest paid.`;case`more`:return Q(p.amount)>0?{type:`more`,date:e,amount:Q(p.amount)}:`Enter the amount.`;default:return`Unknown entry.`}}async function C(){if(u===`close`){if(!D(p.date))return s(`Choose the date.`);g(!0);try{await X.closeLoan(t,p.date,c),s(`Closed.`),i()}catch(e){s(E(e)),g(!1)}return}let e=S();if(typeof e==`string`)return s(e);g(!0);try{await X.addLoanEvent(t,e,c),s(`Saved.`),a()}catch(e){s(E(e)),g(!1)}}let w=[];for(let e=0;e<12;e++)w.push(U(k(o),-e));let T=u===`close`?`Close `+t.name:(Et[u]||``)+` · `+t.name;return Y(P,{title:T,onClose:i,children:[u===`outstanding`&&Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`The balance on the bank's statement or app. The app carries on from it.`}),y(`amount`,`Outstanding from the bank ₹`,v),y(`date`,`As of`,{type:`date`,max:o}),Y(`div`,{class:`small muted`,style:`margin-bottom:4px`,children:`The difference goes into`}),Y(`div`,{class:`seg`,children:[Y(`button`,{class:p.into===`this`?`on md`:``,onClick:()=>m(e=>({...e,into:`this`})),children:`This month's interest`}),Y(`button`,{class:p.into===`last`?`on md`:``,onClick:()=>m(e=>({...e,into:`last`})),children:`Last month's interest`})]}),b]}),u===`part`&&Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`Money paid on top of the EMIs. It cuts the balance; the EMIs stay the same and end sooner.`}),y(`amount`,`Amount ₹`,v),y(`date`,`Paid on`,{type:`date`,max:o})]}),u===`rate`&&Y(J,{children:[y(`rate`,`New interest `+(t.type===`card`&&t.rateUnit===`month`?`% a month`:`% a year`),v),y(`date`,`From`,{type:`date`}),y(`emi`,`New EMI ₹ (leave empty if it stays the same)`,v)]}),u===`bounce`&&Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`An EMI the bank couldn't take. It stays due until you mark it paid.`}),Y(`label`,{class:`f`,children:[`Which EMI`,Y(`select`,{value:p.which,onChange:_(`which`),children:d.map(e=>Y(`option`,{value:e.date,children:[x(e.date),` · `,Z(e.amount)]},e.date))})]}),!d.length&&Y(`p`,{class:`small muted`,children:`No EMI has been due yet.`})]}),u===`late`&&Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The EMI of `,x(l),`, paid later.`]}),y(`date`,`Paid on`,{type:`date`,max:o})]}),u===`used`&&Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`The amount used from the bank statement or app.`}),y(`amount`,`Amount used ₹`,v),y(`date`,`As of`,{type:`date`,max:o})]}),u===`interest`&&Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`The interest the bank charged for a month, from the statement.`}),Y(`label`,{class:`f`,children:[`Month`,Y(`select`,{value:p.month,onChange:_(`month`),children:w.map(e=>Y(`option`,{value:e,children:W(e)},e))})]}),y(`amount`,`Interest ₹`,v)]}),u===`pay`&&Y(J,{children:[y(`principal`,`Principal repaid ₹`,v),y(`interest`,`Interest paid ₹`,v),y(`date`,`Paid on`,{type:`date`,max:o})]}),u===`more`&&Y(J,{children:[y(`amount`,`More taken ₹`,v),y(`date`,`On`,{type:`date`,max:o})]}),u===`close`&&Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`A closed loan moves to Closed loans and stops counting in the P&L after this date.`}),y(`date`,`Closed on`,{type:`date`,max:o})]}),Y(`button`,{class:`btn`,disabled:h,onClick:C,children:h?`Saving…`:`Save`}),Y(`button`,{class:`linkbtn`,style:`display:block`,onClick:a,children:[`‹ Back to `,t.name]})]})}var At=[{icon:`✅`,name:`Build list`,url:`https://claude.ai/code/artifact/d2dddabd-38a0-42be-b511-d42fd9752e23`,note:`What we built, and what is still to build.`},{icon:`⚠️`,name:`Precaution list`,url:`https://claude.ai/code/artifact/fb71d71e-af2a-42c1-a267-f98b1e7e41cb`,note:`Risks to keep in mind, and ideas not built.`}],jt={icon:`🔥`,name:`Firebase`,url:`https://console.firebase.google.com/project/cashbook-8ca4d/firestore`,note:`The database behind the apps (project cashbook-8ca4d). The safety rules are under Rules.`};function Mt({l:e,toast:t,onRemove:n}){let[r,i]=K(!1);async function a(){try{navigator.share?await navigator.share({title:e.name,url:e.url}):o()}catch{}}function o(){Promise.resolve().then(()=>navigator.clipboard.writeText(e.url)).then(()=>t(`Link copied.`)).catch(()=>t(`Could not copy. Hold the address to copy it.`))}return Y(`div`,{class:`linkcard`,children:[Y(`div`,{class:`lk-top`,children:[Y(`span`,{class:`lk-ic`,"aria-hidden":`true`,children:e.icon||`🔗`}),Y(`div`,{class:`grow`,children:[Y(`b`,{children:e.name}),e.note&&Y(`div`,{class:`small muted`,children:e.note})]})]}),Y(`div`,{class:`lk-url`,children:e.url}),Y(`div`,{class:`lk-btns`,children:[Y(`a`,{class:`btn small`,href:e.url,target:`_blank`,rel:`noopener`,children:`Open`}),e.share&&Y(`button`,{class:`btn small alt`,onClick:a,children:`Share`}),Y(`button`,{class:`btn small alt`,onClick:o,children:`Copy`}),n&&Y(`button`,{class:`btn small `+(r?`danger`:`alt`),onClick:()=>r?n():i(!0),children:r?`Remove?`:`Remove`})]})]})}function Nt({ctx:e}){let{pd:t,toast:n,name:r}=e,[i,a]=K(!1),o=location.origin+`/cashbook/`,s=[{icon:`🖥️`,name:`Tashi Creation · Web`,url:o+`desk/`,note:`Everything in one place on a computer or big screen: Home, reports with Print and Excel, and every app.`,share:!0},{icon:`📒`,name:`Tashi Creation · Cashbook`,url:o,note:`Daily cash of both units. You and Dad.`},{icon:`💰`,name:`Salary`,url:o+`salary/`,note:`Sheet, Meter, Pay and Advance. Owner login.`},{icon:`🧵`,name:`Production`,url:o+`production/`,note:`The supervisor's app: meters, attendance, designs and the meter reading. Nothing about money.`,share:!0},{icon:`🪪`,name:`Job card`,url:o+`salary/card/`,note:`For the workers: each opens his own card with his PIN.`,share:!0},{icon:`📲`,name:`Ringing app (Android)`,url:`https://github.com/gauravpadhi-90/cashbook/releases/latest/download/tashi-jobcard.apk`,note:`Tashi Job Card for the master and helper: their phone rings for repairs. Tap Open on an Android phone to download it.`,share:!0},{icon:`📊`,name:`P&L`,url:o+`pnl/`,note:`This app. Owner login.`},{icon:`✅`,name:`My Tasks`,url:`https://cashbook-8ca4d.web.app`,note:`Your own task app, with the family logins.`,share:!0}];return Y(`div`,{class:`page`,children:[Y(`div`,{class:`menubar`,children:[Y(`span`,{class:`menu-title`,children:`🔗 Links`}),Y(`span`,{class:`grow`}),Y(`button`,{class:`menu-btn add`,"aria-label":`Add a link`,onClick:()=>a(!0),children:`＋`})]}),Y(`h3`,{class:`h3 lh`,children:`Jacquard apps`}),s.map(e=>Y(Mt,{l:e,toast:n},e.name)),Y(`h3`,{class:`h3 lh`,children:`Your lists`}),At.map(e=>Y(Mt,{l:e,toast:n},e.name)),Y(`h3`,{class:`h3 lh`,children:`Behind the apps`}),Y(Mt,{l:jt,toast:n}),Y(`h3`,{class:`h3 lh`,children:`Your own links`}),t.links.map(t=>Y(Mt,{l:t,toast:n,onRemove:e.can(`pnl`,`delete`)?()=>X.removeLink(t,r).then(()=>n(`Removed.`)).catch(e=>n(E(e))):null},t.id)),!t.links.length&&Y(`p`,{class:`small muted`,style:`margin:0 4px 10px`,children:`Add any other link, like the Zari Watch page on the factory PC.`}),e.can(`pnl`,`add`)&&Y(`button`,{class:`btn alt`,onClick:()=>a(!0),children:`＋ Add a link`}),i&&Y(Pt,{ctx:e,onClose:()=>a(!1)})]})}function Pt({ctx:e,onClose:t}){let{toast:n,name:r}=e,[i,a]=K(``),[o,s]=K(``),[c,l]=K(!1);async function u(){if(!i.trim())return n(`Write a name for the link.`);if(!o.trim()||/\s/.test(o.trim()))return n(`Type the address, like 192.168.1.5:8080.`);l(!0);try{await X.addLink({name:i.trim(),url:o.trim()},r),n(`Link added.`),t()}catch(e){n(E(e)),l(!1)}}return Y(P,{title:`Add a link`,onClose:t,children:[Y(`label`,{class:`f`,children:[`Name`,Y(`input`,{value:i,placeholder:`Zari Watch`,maxLength:40,onInput:e=>a(e.target.value)})]}),Y(`label`,{class:`f`,children:[`Address`,Y(`input`,{value:o,placeholder:`192.168.1.5:8080`,autocapitalize:`off`,autocorrect:`off`,spellcheck:!1,inputMode:`url`,onInput:e=>s(e.target.value)}),Y(`small`,{children:`A page on the factory PC opens only on the factory WiFi.`})]}),Y(`button`,{class:`btn`,disabled:c,onClick:u,children:c?`Saving…`:`Add`})]})}function Ft(e){let t=e=>[`access`,String(e).trim().toLowerCase()],n=t=>({path:[`salary`,`jacquard`,`log`,e.newId()],mode:`set`,data:{...t,at:i}}),r=({email:e,name:t,areas:n},r,a={})=>({email:String(e).trim().toLowerCase(),name:String(t||``).trim().slice(0,40),areas:Be(n),by:r,at:i,...a});return{watchOwn:(n,r)=>e.watchDoc(t(n||`-`),r),watchAll:t=>e.watchCol([`access`],t),async addLogin({email:i,password:a,name:o,areas:s},c){let l=String(i).trim().toLowerCase(),u=!1;try{await e.createLogin(l,a)}catch(e){if(!String(e&&e.code||``).includes(`email-already-in-use`))throw e;u=!0}return await e.commit([{path:t(l),mode:`set`,data:r({email:l,name:o,areas:s},c)},n({action:`login-add`,email:l,name:o,by:c})]),{existed:u}},saveLogin({email:i,name:a,areas:o},s){return e.commit([{path:t(i),mode:`set`,data:r({email:i,name:a,areas:o},s)},n({action:`login-rights`,email:String(i).toLowerCase(),name:a,by:s})])},removeLogin({email:i,name:a},o,s){let c=String(i).toLowerCase(),l=[{path:t(c),mode:`set`,data:r({email:c,name:a,areas:{}},s,{removed:!0})}];return(o||[]).includes(c)&&l.push({path:[`salary`,`jacquard`],mode:`merge`,data:{supervisors:o.filter(e=>e!==c)}}),l.push(n({action:`login-remove`,email:c,name:a,by:s})),e.commit(l)},setMasterName(t){let n=String(t||``).trim().slice(0,40);return e.commit([{path:[`books`,`jacquard`],mode:`merge`,data:{logins:{meName:n}}}])},recordLogins(t){let n={};for(let[e,r]of Object.entries(t))r&&(n[e]=String(r).trim().toLowerCase());return e.commit([{path:[`books`,`jacquard`],mode:`merge`,data:{logins:n}}])},async bringIn({shared:i,supervisors:a,have:o},s){let c=new Set((o||[]).map(e=>String(e).toLowerCase())),l=[],u=(e,n,i)=>{let a=String(e||``).trim().toLowerCase();a&&!c.has(a)&&(c.add(a),l.push({path:t(a),mode:`set`,data:r({email:a,name:n,areas:i},s,{from:`before`})}))};u(i,`Shared login`,Ve);for(let e of a||[])u(e,`Supervisor`,Ie);return l.length?(l.push(n({action:`login-bring`,count:l.length,by:s})),await e.commit(l),l.length-1):0}}}var $=Ft(ue),It=(e,t)=>String(e.name||e.id).localeCompare(String(t.name||t.id));function Lt({ctx:e,onClose:t}){let{access:n,toast:r,name:i}=e,[a,o]=K({ready:!1,items:[]}),[s,c]=K(null),[l,u]=K(!1),[d,f]=K(``),[p,m]=K(null),h=ge(``),g=n.logins||{};q(()=>$.watchAll(o),[]),q(()=>{n.master&&n.email&&n.email!==`trial`&&g.me!==n.email&&$.recordLogins({me:n.email}).catch(()=>{})},[n.master,n.email,g.me]);let _=[g.shared||``,...n.supervisors||[]].join(`,`);if(q(()=>{n.master&&a.ready&&!a.error&&h.current!==_&&(h.current=_,$.bringIn({shared:g.shared,supervisors:n.supervisors,have:a.items.map(e=>e.id)},i).then(e=>e&&r(e+(e===1?` login`:` logins`)+` from before came in with what they could do.`)).catch(e=>r(E(e))))},[a.ready,a.error,_]),!n.master)return Y(P,{title:`Logins`,onClose:t,children:g.me?Y(`div`,{class:`card`,children:[Y(`p`,{style:`margin-top:0`,children:[`Logins open only with your own login, the master. This app is signed in as `,Y(`b`,{children:n.email||`another login`}),`.`]}),Y(`p`,{class:`small muted`,style:`margin-bottom:0`,children:`Tap Sign out at the bottom of Setup, then sign in here with your own email and password.`})]}):Y(J,{children:[Y(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Logins are managed by the master login: your own. Make it first:`}),Y($e,{ctx:e})]})});async function v(){let e=String(p||``).trim();if(!e)return r(`Type your name, as it should show on your entries.`);try{await $.setMasterName(e),m(null),r(`Saved. Your entries are marked `+e+`.`)}catch(e){r(E(e))}}async function y(){let e=d.trim().toLowerCase();if(!Fe(e))return r(`Type the email the shared login uses.`);if(e===n.email)return r(`That is your own login. Type the email Dad’s phone signs in with.`);try{await $.recordLogins({me:n.email,shared:e}),f(``),r(`Saved.`)}catch(e){r(E(e))}}let b=n.email,x=a.items.filter(e=>e.id!==b),S=x.filter(e=>!e.removed).sort(It),C=x.filter(e=>e.removed).sort(It),w=a.ready&&a.error;return Y(P,{title:`Logins`,onClose:t,children:[Y(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Each login sees and changes only what is ticked for it, in every app. Firebase checks the same ticks, so nothing else is reachable.`}),Y(`div`,{class:`card lcard`,children:[Y(`div`,{class:`lrow`,children:[Y(`span`,{class:`grow`,children:[Y(`b`,{children:`You · master`}),Y(`small`,{children:b}),Y(`small`,{children:`Everything, the logins, and the personal and trading accounts`}),Y(`small`,{children:[`Your entries are marked `,Y(`b`,{children:g.meName||`Gaurav`})]})]}),p===null&&Y(`button`,{class:`btn small alt`,onClick:()=>m(g.meName||`Gaurav`),children:`Change name`})]}),p!==null&&Y(`div`,{class:`row`,style:`gap:8px;padding:0 0 12px`,children:[Y(`input`,{class:`grow plain`,maxLength:40,value:p,onInput:e=>m(e.target.value),"aria-label":`Your name`,autofocus:!0}),Y(`button`,{class:`btn small`,onClick:v,children:`Save`}),Y(`button`,{class:`btn small alt`,onClick:()=>m(null),children:`Cancel`})]})]}),!g.shared&&Y(`div`,{class:`card`,children:[Y(`h2`,{children:`The shared login`}),Y(`p`,{class:`small muted`,style:`margin-top:-4px`,children:`Which email does Dad's phone sign in with? It brings that login in here, and goes into the safety rules.`}),Y(`div`,{class:`row`,style:`gap:8px`,children:[Y(`input`,{class:`grow plain`,type:`email`,autocapitalize:`off`,placeholder:`name@example.com`,value:d,onInput:e=>f(e.target.value)}),Y(`button`,{class:`btn small`,onClick:y,children:`Save`})]})]}),w&&Y(`div`,{class:`card`,children:[Y(`h2`,{children:`One step in Firebase first`}),Y(Ze,{ctx:e,logins:g,why:`Logins need the new safety rules. Paste them once in Firebase, then open this page again: the shared login and the supervisors come in with what they can do today.`})]}),!w&&Y(J,{children:[Y(`div`,{class:`card lcard`,children:[!a.ready&&Y(`div`,{class:`empty`,children:`Loading…`}),a.ready&&!S.length&&Y(`div`,{class:`empty`,children:`No other logins yet.`}),S.map(e=>Y(`button`,{class:`lrow`,onClick:()=>c(e),children:[Y(`span`,{class:`grow`,children:[Y(`b`,{children:e.name||e.id}),Y(`small`,{children:e.id}),Y(`small`,{children:Me(e.areas)})]}),Y(`i`,{class:`caret`,children:`›`})]},e.id))]}),Y(`button`,{class:`btn`,onClick:()=>c(`new`),children:`＋ New login`}),C.length>0&&Y(`details`,{class:`removed`,children:[Y(`summary`,{class:`small muted`,children:[`Removed logins (`,C.length,`)`]}),Y(`div`,{class:`card lcard`,children:C.map(e=>Y(`button`,{class:`lrow`,onClick:()=>c(e),children:[Y(`span`,{class:`grow`,children:[Y(`b`,{children:e.name||e.id}),Y(`small`,{children:[e.id,` · opens nothing`]})]}),Y(`i`,{class:`caret`,children:`›`})]},e.id))})]})]}),Y(`p`,{class:`small muted`,children:`A login's password can't be changed here. To change it, remove the login and make a new one with another email.`}),Y(`button`,{class:`linkbtn`,onClick:()=>u(!l),children:l?`Hide the safety rules`:`Safety rules in Firebase`}),l&&Y(Ze,{ctx:e,logins:g,why:`Paste these again only if a new version of the apps asks for it.`}),s&&Y(Rt,{ctx:e,item:s===`new`?null:s,taken:x.map(e=>e.id).concat(b),onClose:()=>c(null)})]})}function Rt({ctx:e,item:t,taken:n,onClose:r}){let{access:i,toast:a,name:o}=e,s=!t,[c,l]=K(t&&t.name||``),[u,d]=K(``),[f,p]=K(``),[m,h]=K(()=>t&&!t.removed?Be(t.areas):{}),[g,_]=K(!1),[v,y]=K(!1);async function b(){let e=c.trim();if(!e)return a(`Give the login a name, like Dad or Supervisor.`);_(!0);try{if(s){let t=u.trim().toLowerCase();if(!Fe(t))throw Object.assign(Error(`Type an email, like name@example.com. It is only the login name.`),{code:`form`});if(n.includes(t))throw Object.assign(Error(`That email already is a login: tap it in the list.`),{code:`form`});if(f.length<6)throw Object.assign(Error(`The password needs at least 6 letters or numbers.`),{code:`form`});let r=await $.addLogin({email:t,password:f,name:e,areas:m},o);a(r.existed?`This email already had a login: it keeps its own password, with these ticks.`:`Login made.`)}else await $.saveLogin({email:t.id,name:e,areas:m},o),a(t.removed?`Login back, with these ticks.`:`Saved.`);r()}catch(e){let t=String(e&&e.code||``);a(t===`form`?e.message:t.includes(`weak-password`)?`Choose a longer password.`:t.includes(`invalid-email`)?`That email is not valid.`:E(e)),_(!1)}}async function x(){if(!v)return y(!0);_(!0);try{await $.removeLogin({email:t.id,name:t.name},i.supervisors,o),a(`Removed: it opens nothing now.`),r()}catch(e){a(E(e)),_(!1)}}let S=s||c.trim()!==(t.name||``)||t.removed||!Ne(m,t.areas);return Y(P,{title:s?`New login`:t.name||t.id,onClose:r,children:[Y(`label`,{class:`f`,children:[`Name`,Y(`input`,{value:c,maxLength:40,placeholder:`Dad, Supervisor, Accountant`,onInput:e=>l(e.target.value)})]}),s?Y(J,{children:[Y(`label`,{class:`f`,children:[`Email`,Y(`input`,{type:`email`,value:u,autocapitalize:`off`,autocomplete:`off`,placeholder:`name@example.com`,onInput:e=>d(e.target.value)}),Y(`small`,{children:`Any email works; it is only the login name.`})]}),Y(`label`,{class:`f`,children:[`Password`,Y(`input`,{type:`text`,value:f,autocomplete:`off`,onInput:e=>p(e.target.value)}),Y(`small`,{children:`At least 6 letters or numbers. Write it down for him.`})]})]}):Y(`p`,{class:`small muted`,style:`margin-top:-4px`,children:[t.id,t.removed?` · removed: it opens nothing until you save ticks again`:``]}),Y(`div`,{class:`small muted`,style:`margin:6px 0 4px`,children:`Start from`}),Y(`div`,{class:`chips presets`,children:ze.map(e=>Y(`button`,{class:Ne(m,e.areas)?`on`:``,onClick:()=>h(Be(e.areas)),children:e.name},e.id))}),Y(`div`,{class:`rgrid`,"aria-label":`What this login may do`,children:[Y(`div`,{class:`rg-row rg-head`,"aria-hidden":`true`,children:[Y(`span`,{}),He.map(e=>Y(`span`,{children:je[e]},e))]}),Re.map(e=>Y(`div`,{class:`rg-row`,children:[Y(`span`,{class:`rg-name`,children:[Y(`b`,{children:e.name}),Y(`small`,{children:e.what})]}),He.map(t=>{let n=(m[e.id]||[]).includes(t);return Y(`button`,{class:`tick`+(n?` on`:``),"aria-pressed":n,"aria-label":e.name+`: `+je[t],onClick:()=>h(Le(m,e.id,t)),children:n?`✓`:``},t)})]},e.id))]}),Y(`p`,{class:`small muted`,children:`Add, Edit or Delete also tick See. The personal and trading accounts and this Logins page stay yours only.`}),Y(`button`,{class:`btn`,disabled:g||!S,onClick:b,children:g?`Saving…`:s?`Make the login`:t.removed?`Give it these ticks`:`Save`}),!s&&!t.removed&&Y(`button`,{class:`btn `+(v?`danger`:`alt`),style:`margin-top:8px`,disabled:g,onClick:x,children:v?`Tap again: it will open nothing`:`Remove this login`})]})}var zt=`// Tashi files: keeps the apps' files (beam card photos, challan photos, bank statements) in this Gmail's Google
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
var VERSION = 56;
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
  breakdownVideo: /^salary\\/jacquard\\/breakdowns\\/[A-Za-z0-9]{12,40}$/,
  fault: /^salary\\/jacquard\\/faults\\/[A-Za-z0-9]{12,40}$/,
  faultAudio: /^salary\\/jacquard\\/faults\\/[A-Za-z0-9]{12,40}$/,
  designFile: /^salary\\/jacquard\\/designFiles\\/[A-Za-z0-9]{8,40}$/,
  designAudio: /^salary\\/jacquard\\/designFiles\\/[A-Za-z0-9]{8,40}$/,
  designPhoto: /^salary\\/jacquard\\/designLib\\/[A-Za-z0-9]{8,40}$/,
  designJob: /^salary\\/jacquard\\/designJobs\\/[A-Za-z0-9]{8,40}$/,
  // Soft copies of bills (version 56): of cash expenses, and of bank payments.
  bill: /^books\\/(jacquard|viscose)\\/bills\\/[A-Za-z0-9]{8,40}$/,
  bankBill: /^bank\\/(jacquard|viscose)\\/bills\\/[A-Za-z0-9]{8,40}$/,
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
  weekTest: weekTest,
  backupStatus: backupStatus,
  backupSetup: backupSetup,
  backupNow: backupNow,
  cardOpen: cardOpen,
  me: me,
  phoneOn: phoneOn,
  phoneOff: phoneOff,
  bdReport: bdReport,
  bdRepaired: bdRepaired,
  bdWorking: bdWorking,
  bdNotWorking: bdNotWorking,
  bdConfirm: bdConfirm,
  bdStart: bdStart,
  bdPass: bdPass,
  bdWait: bdWait,
  bdResume: bdResume,
  repairReport: repairReport,
  fault: fault,
  faultComing: faultComing,
  faultReply: faultReply,
  supReports: supReports,
  shiftCheck: shiftCheck,
  boardFix: boardFix,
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
  finPhoneOn: finPhoneOn,
  finPhoneOff: finPhoneOff,
  finAlertTest: finAlertTest,
  staffList: staffList,
  staffSync: staffSync,
  staffChase: staffChase,
  supTasks: supTasks,
  supTaskDone: supTaskDone,
  staffTaskDone: staffTaskDone,
  staffTaskVoice: staffTaskVoice,
  staffTaskMedia: staffTaskMedia,
  supTaskMedia: supTaskMedia,
  taskVideoPut: taskVideoPut,
  taskVideoGet: taskVideoGet,
  taskVideoBin: taskVideoBin,
  sharedNotify: sharedNotify,
  waStatus: waStatus,
  waSetup: waSetup,
  waApprove: waApprove,
  waPeopleSave: waPeopleSave,
  waTemplates: waTemplates,
  waTest: waTest,
  waHello: waHello,
  waRegister: waRegister,
  partAsk: partAsk,
  partMark: partMark,
  officeParts: officeParts,
  officePartMark: officePartMark,
  officePartMedia: officePartMedia,
};

// These change the repair board or the tickets. Two phones at the same moment would each read the
// board, change it and save it, and the later save would wipe the earlier change (a Repaired lost,
// so the worker's approve box went away). They run one at a time.
var ONE_AT_A_TIME = { notify: 1, bdReport: 1, bdRepaired: 1, bdConfirm: 1, bdStart: 1, bdPass: 1, bdWait: 1, bdResume: 1, fault: 1, faultComing: 1, faultReply: 1, shiftCheck: 1, boardFix: 1, supTaskDone: 1, partAsk: 1, partMark: 1, officePartMark: 1 };

function withLock(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('busy');
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  // Meta checks the WhatsApp webhook address once with a GET that carries our secret (version 32).
  if (e && e.parameter && e.parameter.wa) return waVerify(e) || reply({ ok: true, version: VERSION });
  return reply({ ok: true, version: VERSION });
}

function doPost(e) {
  LOOM_NOW = null;
  if (e && e.parameter && e.parameter.wa) return waHook(e);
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
  if (kind === 'breakdownVideo') return (doc && doc.video) || {};
  // A design version keeps its saree file in "file"; a design the woven saree's photo, a loom's
  // design job the photo of the loaded design, in "photo".
  if (kind === 'designFile' || kind === 'bill' || kind === 'bankBill') return (doc && doc.file) || {};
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
    if (props.getProperty('timersError')) timer.error = props.getProperty('timersError');
    timer.biramError = props.getProperty('biramError') || '';
    timer.repairError = props.getProperty('repairError') || '';
    timer.oldCopyAt = Number(props.getProperty('oldCopyAt')) || 0;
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
  try {
    waBeran(rep, id);
  } catch (e) {
    // WhatsApp is extra: the phone notification still goes
  }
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

// The master taps Send the Saturday summary now: this week's summary, whatever the day.
function weekTest(req) {
  var email = checkMaster(req.token);
  var date = istDate(0);
  var mine = phones().filter(function (p) { return p.email === email; });
  if (!mine.length) throw new Error('no-phone');
  var lines = weekLines(date, factoryNow());
  var r = send(mine, 'Tashi Creation: your week', lines.join('\\n'), 'week-' + date, 'today');
  return { lines: lines, sent: r.sent };
}

// Run by the daily trigger. On Saturdays the week's summary comes too, even when all is fine.
function eveningCheck() {
  var a = alertSettings();
  if (!a.on || !a.email) return;
  var date = istDate(0);
  var f = factoryNow();
  var problems = dayProblems(date, f);
  var sent = 0;
  var mine = phones().filter(function (p) { return p.email === a.email; });
  if (weekday(date) === 6) {
    try {
      sent += send(mine, 'Tashi Creation: your week', weekLines(date, f).join('\\n'), 'week-' + date, 'today').sent;
    } catch (e) {
      // the summary failed: the problems still go
    }
  }
  if (problems.length) sent += send(mine, alertTitle(problems), problems.join('\\n'), 'evening-' + date, 'today').sent;
  PropertiesService.getScriptProperties().setProperty('alert:last', JSON.stringify({ date: date, problems: problems.length, sent: sent, at: Date.now() }));
}

// 0 Sunday … 6 Saturday, for a "2026-12-19" date.
function weekday(ymd) {
  return new Date(ymd + 'T00:00:00Z').getUTCDay();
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
// Meters come days late (the owner chose 3 days on 20 Dec 2026, as the apps do): the evening message
// looks at the day sheet that is due today, SHEET_LAG days back, for meters, stops and attendance,
// and at today for the morning's meter reading and the beam reports. A loom that didn't run in the
// 14 days before that day (a new one, or one standing) isn't expected to have meters.
var SHEET_LAG = 3;

// The day sheets (all of them, in one list), the machines and the workers, read once a check.
function factoryNow() {
  var days = {};
  listDocs('salary/jacquard/days').forEach(function (d) {
    days[d.id] = d;
  });
  return { days: days, machines: listDocs('salary/jacquard/machines'), workers: listDocs('salary/jacquard/workers') };
}

function dayProblems(date, f) {
  f = f || factoryNow();
  var days = {};
  for (var i = 0; i <= LOOK_BACK + SHEET_LAG; i++) {
    var ymd = addDay(date, -i);
    days[ymd] = f.days[ymd] || {};
  }
  var machines = f.machines.filter(function (m) { return m.active !== false; }).sort(byName);
  var reports = listDocs('salary/jacquard/beamReports');
  var open = [];
  try {
    open = readBoard().open;
  } catch (e) {
    // the repairs board can't be read: the rest still goes
  }
  var out = problemLines(date, days, machines, f.workers, reports, addDay(date, -SHEET_LAG), open);
  // The reminders: each is left out on its own if it can't be read.
  try {
    var cash = cashNotCounted(cashBooks(false), date);
    if (cash) out.push(cash);
  } catch (e) {
    // the cash books can't be read
  }
  try {
    var beams = beamsLine(beamsDue(date, f.days, machines));
    if (beams) out.push(beams);
  } catch (e) {
    // the beams can't be read
  }
  if (weekday(date) === 1) {
    try {
      var bank = staleBanks(date);
      if (bank.length) out.push('Bank statements over a week old: ' + bank.map(function (a) { return a.name + ' to ' + dayWords(a.date); }).join(', '));
    } catch (e) {
      // the bank can't be read
    }
  }
  return out;
}

// "17 Dec", for the message.
function dayWords(ymd) {
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Number(ymd.slice(8)) + ' ' + months[Number(ymd.slice(5, 7)) - 1];
}

function problemLines(date, days, machines, workers, reports, sheetDate, repairs) {
  sheetDate = sheetDate || date;
  var day = days[sheetDate] || {};
  var on = sheetDate === date ? '' : ' on ' + dayWords(sheetDate);
  var stops = day.stops || {};
  var out = [];
  var silent = [];
  var stopped = [];
  var low = [];
  machines.forEach(function (m) {
    var meters = loomMeters(day, m.id);
    var runs = [];
    for (var i = 1; i <= LOOK_BACK; i++) {
      var x = loomMeters(days[addDay(sheetDate, -i)], m.id);
      if (x > 0) runs.push(x);
    }
    if (meters > 0) {
      if (runs.length >= 3) {
        var usual = Math.round(runs.reduce(function (a, b) { return a + b; }, 0) / runs.length);
        if (meters < usual / 2) low.push(m.name + ' ' + meters + ' of usual ' + usual);
      }
    } else if (stops[m.id]) stopped.push(m.name + ' (' + (STOP_WORDS[stops[m.id]] || stops[m.id]) + ')');
    else if (runs.length) silent.push(m.name);
  });
  if (silent.length) out.push('No meters and no reason' + on + ': ' + silent.join(', '));
  if (stopped.length) out.push('Not running' + on + ': ' + stopped.join(', '));
  if (low.length) out.push('Low meters' + on + ': ' + low.join(', '));
  if (typeof (days[date] || {}).reading !== 'number') out.push('No DGVCL meter reading');
  var att = day.attendance || {};
  var missing = workers
    .filter(function (w) { return w.active !== false && (w.kind === 'monthly' || w.kind === 'daily') && !att[w.id]; })
    .sort(byName)
    .map(function (w) { return w.name; });
  if (missing.length) out.push('No attendance' + on + ': ' + missing.join(', '));
  var waiting = reports.filter(function (r) { return r.state === 'new'; }).length;
  if (waiting) out.push(waiting + ' beam report' + (waiting > 1 ? 's' : '') + ' not checked');
  // Repairs open for over 2 hours (waiting for a part, or with the calls stopped, they ring nobody).
  var now = Date.now();
  var stuck = (repairs || []).filter(function (s) { return s.state === 'open' && now - (s.at || now) > 2 * HOUR; });
  if (stuck.length) {
    out.push('Repairs open: ' + stuck.map(function (s) {
      var since = new Date((s.at || now) + IST_OFF).toISOString().slice(0, 10);
      return s.machineName + ' ' + s.typeName + ' (since ' + dayWords(since) + (s.waitingAt ? ', waiting for a part' : s.ownerAt ? ', calls stopped' : '') + ')';
    }).join(', '));
  }
  return out;
}

// ---- The reminders in the evening message, and the Saturday summary ----
//
// Cash not counted: a day's count can only be done that day, so the evening message says when a
// cash book in use (a count in the last 14 days) has no count yet today. Beams near beran: the beam
// on each slot of a running loom, its meters less the meters woven since it was put on, over the
// loom's usual day, as the web app's Home shows them (src/lib/forecast.js); it runs a few days
// behind, like the meters. On Mondays: the business bank accounts whose last statement is over a
// week old. On Saturdays a second message sums up the week: meters, the month's profit or loss (as
// the P&L last worked it out: the app saves it in salary/jacquard/pnl/snapshot), cash in hand and
// the pay still to give for the last finished half (the Pay tab's own sums, src/lib/salary.js).

var UNIT_NAMES = { jacquard: 'Jacquard', viscose: 'Viscose' };
var BEAM_SLOTS = ['Gada beam', 'Pattern beam'];

// The cash books in use: saved settings, with each counted date (and the entries when asked).
function cashBooks(withEntries) {
  var out = [];
  ['jacquard', 'viscose'].forEach(function (u) {
    var book = ownRead('books/' + u);
    if (!book || !book.settings) return;
    var counted = {};
    listDocs('books/' + u + '/days').forEach(function (d) {
      if (d.countedAt) counted[d.id] = true;
    });
    out.push({ unit: u, name: UNIT_NAMES[u], settings: book.settings, counted: counted, entries: withEntries ? listDocs('books/' + u + '/entries') : null });
  });
  return out;
}

function cashNotCounted(books, date) {
  var late = books.filter(function (b) {
    if (b.counted[date]) return false;
    for (var i = 1; i <= LOOK_BACK; i++) if (b.counted[addDay(date, -i)]) return true;
    return false;
  });
  return late.length ? 'Cash not counted yet today: ' + late.map(function (b) { return b.name; }).join(', ') : '';
}

// Cash the book says is in hand at the end of a date (src/lib/ledger.js closingOn), in paise.
function cashInHand(book, date) {
  var start = book.settings.startDate || '0000-00-00';
  var total = Math.round((Number(book.settings.openingBalance) || 0) * 100);
  (book.entries || []).forEach(function (e) {
    if (e.deleted || !e.date || e.date < start || e.date > date) return;
    total += (e.type === 'in' ? 1 : -1) * Math.round((Number(e.amount) || 0) * 100);
  });
  return total;
}

// A loom's usual day: its average over the days it ran in the two weeks before a date (3 at least).
function usualDay(days, machineId, date) {
  var runs = [];
  for (var i = 1; i <= 14; i++) {
    var m = loomMeters(days[addDay(date, -i)], machineId);
    if (m > 0) runs.push(m);
  }
  if (runs.length < 3) return 0;
  return Math.round(runs.reduce(function (a, b) { return a + b; }, 0) / runs.length);
}

function typedAnyDay(day) {
  var by = (day && day.meters) || {};
  for (var mid in by) if (loomMeters(day, mid) > 0) return true;
  return false;
}

// How many days after \`from\` and before \`today\` this loom's meters aren't typed yet (src/lib/forecast.js
// untypedDays): no meters and no stop reason, on a day typed for other looms or after the last typed day.
function untypedDays(days, machineId, from, today) {
  var last = '';
  var d = addDay(today, -1);
  for (var k = 0; k < 62 && !last; k++, d = addDay(d, -1)) if (typedAnyDay(days[d])) last = d;
  var n = 0;
  d = addDay(from, 1);
  for (var i = 0; i < 200 && d < today; i++, d = addDay(d, 1)) {
    var day = days[d];
    if (loomMeters(day, machineId) > 0) continue;
    if (day && day.stops && day.stops[machineId]) continue;
    if (typedAnyDay(day) || !last || d > last) n += 1;
  }
  return n;
}

// What is left on a beam (src/lib/forecast.js beamLeft): level due, soon (3 days or less), week, ok.
function beamLeft(beam, days, today) {
  var woven = 0;
  var sum = 0;
  var ran = 0;
  for (var d in days) {
    if (d < beam.date || d > today) continue;
    var m = loomMeters(days[d], beam.machineId);
    woven += m;
    if (m > 0) {
      sum += m;
      ran += 1;
    }
  }
  // A beam change marked on the Sheet's keypad: these workers' meters that day were on the old beam.
  if (beam.cut && beam.cut.workers && beam.cut.workers.length) {
    var cutCells = ((days[beam.date] || {}).meters || {})[beam.machineId] || {};
    beam.cut.workers.forEach(function (w) { woven -= meterValue(cutCells[w]); });
    woven = Math.max(0, woven);
  }
  woven = Math.round(woven * 100) / 100;
  var total = Math.round(Number(beam.meters) || 0);
  var perDay = usualDay(days, beam.machineId, addDay(today, 1)) || (ran ? Math.round(sum / ran) : 0);
  if (!total) return { level: 'unknown', left: null, daysLeft: null };
  var guessed = perDay && beam.date ? untypedDays(days, beam.machineId, beam.date, today) * perDay : 0;
  var left = Math.max(0, Math.round(total * 0.85 - woven - guessed)); // 15% shortage on every beam
  if (left === 0) return { level: 'due', left: 0, daysLeft: 0 };
  if (!perDay) return { level: 'unknown', left: left, daysLeft: null };
  var daysLeft = Math.ceil(left / perDay);
  return { level: daysLeft <= 3 ? 'soon' : daysLeft <= 7 ? 'week' : 'ok', left: left, daysLeft: daysLeft };
}

// The beams due off within 3 days on the running looms (machines: active, by name), soonest first.
function beamsDue(date, days, machines) {
  var cur = {};
  listDocs('salary/jacquard/beams').forEach(function (b) {
    if (!b.machineId) return;
    var k = b.machineId + ':' + b.slot;
    var c = cur[k];
    if (!c || b.date > c.date || (b.date === c.date && (b.at || 0) > (c.at || 0))) cur[k] = b;
  });
  var out = [];
  machines.forEach(function (m, order) {
    (m.beams || []).forEach(function (q, i) {
      if (!q) return;
      var b = cur[m.id + ':' + (i + 1)];
      if (!b || (b.finished && b.finished.date)) return;
      var f = beamLeft(b, days, date);
      if (f.level === 'due' || f.level === 'soon') out.push({ name: m.name + ' ' + (BEAM_SLOTS[i] || 'Beam ' + (i + 1)), daysLeft: f.daysLeft, order: order });
    });
  });
  return out.sort(function (a, b) { return a.daysLeft - b.daysLeft || a.order - b.order; });
}

function beamsLine(list) {
  if (!list.length) return '';
  return 'Beams beran within 3 days: ' + list.map(function (b) { return b.name + (b.daysLeft ? ' (' + b.daysLeft + (b.daysLeft === 1 ? ' day)' : ' days)') : ' (now)'); }).join(', ');
}

// The business bank accounts (cards left out) whose last statement is over a week old, oldest first.
function staleBanks(date) {
  var out = [];
  ['jacquard', 'viscose'].forEach(function (g) {
    var doc = ownRead('bank/' + g);
    var accounts = (doc && doc.accounts) || {};
    Object.keys(accounts).forEach(function (id) {
      var a = accounts[id] || {};
      if (a.kind === 'card' || !a.last || !a.last.date || a.last.bal == null) return;
      if (daysApart(a.last.date, date) > 7) out.push({ name: String(a.name || id), date: a.last.date });
    });
  });
  return out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
}

// "10–16 Dec", or "28 Nov–4 Dec" across two months.
function rangeWords(from, to) {
  return from.slice(0, 7) === to.slice(0, 7) ? Number(from.slice(8)) + '–' + dayWords(to) : dayWords(from) + '–' + dayWords(to);
}

function daysApart(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

// "₹1,23,456" (whole rupees, Indian grouping), from paise.
function rupeeText(paise) {
  var neg = paise < 0;
  var s = String(Math.round(Math.abs(paise) / 100));
  if (s.length > 3) s = s.slice(0, -3).replace(/\\B(?=(\\d{2})+(?!\\d))/g, ',') + ',' + s.slice(-3);
  return (neg ? '-' : '') + '₹' + s;
}

function meterText(m) {
  var s = String(Math.round(m));
  if (s.length > 3) s = s.slice(0, -3).replace(/\\B(?=(\\d{2})+(?!\\d))/g, ',') + ',' + s.slice(-3);
  return s + ' m';
}

var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// The Saturday summary, line by line. Each part is left out on its own if it can't be read.
function weekLines(date, f) {
  var out = [];
  // Meters: the 7 days to the sheet due today (meters come SHEET_LAG days late), and the 7 before.
  var to = addDay(date, -SHEET_LAG);
  var week = 0;
  var before = 0;
  for (var i = 0; i < 14; i++) {
    var day = f.days[addDay(to, -i)];
    var m = 0;
    for (var mid in (day && day.meters) || {}) m += loomMeters(day, mid);
    if (i < 7) week += m;
    else before += m;
  }
  var change = before > 0 ? Math.round(((week - before) * 100) / before) : null;
  out.push('Meters ' + rangeWords(addDay(to, -6), to) + ': ' + meterText(week) + (before > 0 ? ' (week before ' + meterText(before) + (change ? ', ' + (change > 0 ? '▲' : '▼') + Math.abs(change) + '%' : ', the same') + ')' : ''));
  try {
    var s = ownRead('salary/jacquard/pnl/snapshot');
    if (s && s.month && s.to) {
      var name = MONTH_NAMES[Number(s.month.slice(5, 7)) - 1];
      out.push((s.result < 0 ? 'Loss' : 'Profit') + ' for ' + name + ' to ' + dayWords(s.to) + ': ' + rupeeText(Math.abs(s.result || 0)) + ' (earning ' + rupeeText(s.earning || 0) + ', costs ' + rupeeText(s.cost || 0) + ')');
    } else out.push('Profit or loss: open the P&L once and it comes here');
  } catch (e) {
    // no P&L line
  }
  try {
    var books = cashBooks(true);
    if (books.length) out.push('Cash in hand: ' + books.map(function (b) { return b.name + ' ' + rupeeText(cashInHand(b, date)); }).join(', '));
  } catch (e) {
    // no cash line
  }
  try {
    var due = payDue(date, f);
    if (due) out.push(due);
  } catch (e) {
    // no pay line
  }
  return out;
}

// ---- Pay still to give (the Salary app's Pay tab, src/lib/salary.js workerPay) ----

// "2026-12-1": 1–15 Dec, "2026-12-2": 16 Dec to the month's end.
function halfOf(ymd) {
  return ymd.slice(0, 7) + (Number(ymd.slice(8, 10)) <= 15 ? '-1' : '-2');
}

function halfBefore(key) {
  if (key.slice(8) === '2') return key.slice(0, 7) + '-1';
  var y = Number(key.slice(0, 4));
  var m = Number(key.slice(5, 7)) - 1;
  if (m < 1) {
    m = 12;
    y -= 1;
  }
  return y + '-' + (m < 10 ? '0' : '') + m + '-2';
}

function halfDates(key) {
  var month = key.slice(0, 7);
  if (key.slice(8) === '1') return { from: month + '-01', to: month + '-15' };
  var end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).toISOString().slice(0, 10);
  return { from: month + '-16', to: end };
}

// The design on a machine on a date: its latest change on or before it.
function designOnDate(machine, date) {
  var found = null;
  ((machine && machine.designs) || []).forEach(function (d) {
    if (d && d.from <= date && (!found || d.from >= found.from)) found = d;
  });
  return found ? found.designId : null;
}

function rateOnDate(machines, designs, machineId, date) {
  var id = designOnDate(machines[machineId], date);
  var d = id && designs[id];
  return d && typeof d.rate === 'number' ? d.rate : null;
}

// One worker's gross pay for a half, in paise: meters × the design rate (meter workers), days
// present × the day's wage (daily), half the salary less absent days (monthly), or, with the
// month's second half, his beams at their charges (a passing worker). missing: meters with no
// design rate, or a beam with no charge (the Pay tab leaves him out until it is set).
function grossPay(w, amount, days, machines, designs, key, beams, rates) {
  var r = halfDates(key);
  var gross = 0;
  var missing = false;
  var present = 0;
  var half = 0;
  var absent = 0;
  for (var date = r.from; date <= r.to; date = addDay(date, 1)) {
    var day = days[date];
    if (!day) continue;
    if (w.kind === 'meter') {
      var meters = day.meters || {};
      for (var mid in meters) {
        var m = meterValue((meters[mid] || {})[w.id]);
        if (!m) continue;
        var rate = rateOnDate(machines, designs, mid, date);
        if (rate === null) missing = true;
        else gross += Math.round(m * rate * 100);
      }
      var inc = (day.incentive || {})[w.id];
      var im = inc ? meterValue(inc.meters) : 0;
      if (im) {
        var irate = rateOnDate(machines, designs, inc.machineId, date);
        if (irate === null) missing = true;
        else gross += Math.round(im * irate * 100);
      }
    } else {
      var a = (day.attendance || {})[w.id];
      if (a === 'P') present += 1;
      else if (a === 'H') half += 1;
      else if (a === 'A') absent += 1;
    }
  }
  var pay = Math.round((Number(amount) || 0) * 100);
  if (w.kind === 'beam') return key.slice(8) === '2' ? passingTotal(beams, rates, w.id, key.slice(0, 7)) : { gross: 0, missing: false };
  if (w.kind === 'meter') return { gross: gross, missing: missing };
  if (w.kind === 'daily') return { gross: Math.round(pay * (present + half / 2)), missing: false };
  var base = Math.round(pay / 2);
  return { gross: base - Math.min(base, Math.round((pay / 30) * (absent + half / 2))), missing: false };
}

// A passing worker's month: each Beam pessing he did at its charge for its ends (src/lib/beams.js).
function passingTotal(beams, rates, workerId, month) {
  var total = 0;
  var missing = false;
  (beams || []).forEach(function (b) {
    if (b.how === 'pasrami' || b.passerId !== workerId || String(b.date || '').slice(0, 7) !== month) return;
    var best = null;
    (rates || []).forEach(function (x) {
      if (!x || x.kind === 'pasrami' || Math.round(Number(x.ends)) !== Math.round(Number(b.ends)) || !x.from || x.from > b.date) return;
      if (!best || x.from > best.from) best = x;
    });
    if (best) total += Math.round(Number(best.amount) * 100);
    else missing = true;
  });
  return { gross: total, missing: missing };
}

function dayRan(day) {
  for (var mid in (day && day.meters) || {}) if (loomMeters(day, mid) > 0) return true;
  return false;
}

// Days of the half when the looms ran and someone else was marked but this staff member wasn't
// (every day the looms ran, when he has no mark at all in the half): src/lib/payday.js unmarkedDays.
function unmarkedCount(days, workerId, r, today) {
  var to = r.to < today ? r.to : today;
  var dates = [];
  for (var d = r.from; d <= to; d = addDay(d, 1)) dates.push(d);
  var att = function (x) { return (days[x] || {}).attendance || {}; };
  var hasAny = dates.some(function (x) { return att(x)[workerId]; });
  return dates.filter(function (x) {
    var a = att(x);
    if (!dayRan(days[x]) || a[workerId]) return false;
    if (!hasAny) return true;
    for (var k in a) if (k !== workerId && a[k]) return true;
    return false;
  }).length;
}

// The pay still to give for the last finished half, as the Pay tab's pay-day card has it: each
// unpaid worker's gross less the upad cut it starts with (his usual cut, never more than his upad
// left or his pay); a worker with something to check first (meters with no rate, a beam with no
// charge, days with no attendance, nothing to pay) is named instead.
function payDue(date, f) {
  var key = halfBefore(halfOf(date));
  var r = halfDates(key);
  var label = rangeWords(r.from, r.to);
  var machines = {};
  f.machines.forEach(function (m) {
    machines[m.id] = m;
  });
  var designs = {};
  listDocs('salary/jacquard/designs').forEach(function (d) {
    designs[d.id] = d;
  });
  var info = {};
  listDocs('salary/jacquard/workerPay').forEach(function (x) {
    info[x.id] = x;
  });
  var pays = listDocs('salary/jacquard/pays');
  var advances = listDocs('salary/jacquard/advances');
  var beams = key.slice(8) === '2' ? listDocs('salary/jacquard/beams') : [];
  var rates = (info._beamRates && info._beamRates.rates) || [];
  var total = 0;
  var ready = 0;
  var check = [];
  f.workers.slice().sort(byName).forEach(function (w) {
    var paid = pays.some(function (p) { return p.period === key && p.workerId === w.id; });
    if (paid) return;
    var wi = info[w.id] || {};
    var calc = grossPay(w, wi.amount || 0, f.days, machines, designs, key, beams, rates);
    if (calc.gross <= 0) return;
    var given = 0;
    var cut = 0;
    advances.forEach(function (a) {
      if (a.workerId === w.id && !a.deleted) given += Math.round((Number(a.amount) || 0) * 100);
    });
    pays.forEach(function (p) {
      if (p.workerId === w.id) cut += Number(p.advanceCut) || 0;
    });
    var max = Math.max(0, Math.min(calc.gross, given - cut));
    var usual = Math.round((Number(wi.upadCut) || 0) * 100);
    var net = Math.max(0, calc.gross - (usual > 0 ? Math.min(max, usual) : max));
    var staff = w.kind === 'monthly' || w.kind === 'daily';
    if (calc.missing || (staff && unmarkedCount(f.days, w.id, r, date) > 0) || net <= 0) check.push(String(w.name || ''));
    else {
      total += net;
      ready += 1;
    }
  });
  if (!ready && !check.length) return 'Pay for ' + label + ': all given';
  var late = r.to > addDay(date, -SHEET_LAG) ? ' (meters of its last days still to come)' : '';
  var line = 'Pay for ' + label + ': ';
  if (ready) line += rupeeText(total) + ' to give, ' + ready + (ready === 1 ? ' worker' : ' workers');
  if (check.length) line += (ready ? '; ' : '') + 'check ' + check.length + ' in Pay first: ' + check.join(', ');
  return line + late;
}

// ---- The weekly backup: every record of every app, as one file in Google Drive ----
//
// Firebase keeps the only copy of the apps' data; this keeps a copy in this Gmail's Drive too, in
// Tashi files › Backups: every Sunday at 2 am (India) when the master turns it on (P&L › Setup ›
// Weekly backup), or when the master taps Back up now. The file is the records as Firebase keeps
// them (their fields with every type, so they can be put back exactly), gzipped. The newest 8 stay;
// older ones go to Drive's bin. A backup that fails tells the master's phones.

var BACKUP_FN = 'weeklyBackup';
var BACKUP_KEEP = 8;
var BACKUP_TAG = 'tashi:backup';
// Lists inside lists inside lists: only My Tasks keeps them (the rules' mytasks/{uid}/{rest=**}).
var BACKUP_DEEP = { mytasks: true };

function backupLast() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty('backup:last') || 'null');
  } catch (x) {
    return null;
  }
}

function backupOn() {
  return ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === BACKUP_FN; });
}

function backupStatus(req) {
  checkMaster(req.token);
  return { on: backupOn(), last: backupLast() };
}

function backupSetup(req) {
  checkMaster(req.token);
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === BACKUP_FN) ScriptApp.deleteTrigger(t);
  });
  if (req.on) ScriptApp.newTrigger(BACKUP_FN).timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).inTimezone('Asia/Kolkata').create();
  return { on: !!req.on, last: backupLast() };
}

function backupNow(req) {
  checkMaster(req.token);
  return { on: backupOn(), last: makeBackup() };
}

// Run by the weekly trigger.
function weeklyBackup() {
  try {
    makeBackup();
  } catch (e) {
    var msg = String((e && e.message) || e).slice(0, 200);
    PropertiesService.getScriptProperties().setProperty('backup:last', JSON.stringify({ date: istDate(0), at: Date.now(), error: msg }));
    try {
      tellOwner('Tashi Creation: the weekly backup failed', msg + '. Tap Back up now in P&L › Setup › Weekly backup.', 'backup');
    } catch (x) {
      // no phone to tell
    }
  }
}

function fsCall(url, method, body) {
  var opts = { method: method || 'get', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  if (body) {
    opts.contentType = 'application/json';
    opts.payload = JSON.stringify(body);
  }
  var r = UrlFetchApp.fetch(url, opts);
  if (r.getResponseCode() !== 200) throw new Error('firebase-' + r.getResponseCode());
  return JSON.parse(r.getContentText() || '{}');
}

// The lists under a record ('' = the top of the database).
function collectionIds(parent) {
  var url = parent ? docUrl(parent) + ':listCollectionIds' : docUrl('').replace(/\\/$/, '') + ':listCollectionIds';
  var ids = [];
  var token = '';
  for (var guard = 0; guard < 20; guard++) {
    var j = fsCall(url, 'post', token ? { pageSize: 300, pageToken: token } : { pageSize: 300 });
    (j.collectionIds || []).forEach(function (c) {
      ids.push(c);
    });
    token = j.nextPageToken || '';
    if (!token) break;
  }
  return ids;
}

// One list's records as Firebase keeps them, and the records that only hold lists (no fields).
function rawList(path) {
  var out = [];
  var next = '';
  for (var guard = 0; guard < 400; guard++) {
    var j = fsCall(docUrl(path) + '?pageSize=300&showMissing=true' + (next ? '&pageToken=' + encodeURIComponent(next) : ''));
    (j.documents || []).forEach(function (d) {
      var name = String(d.name);
      out.push({ path: name.slice(name.indexOf('/documents/') + 11), fields: d.createTime ? d.fields || {} : null });
    });
    next = j.nextPageToken || '';
    if (!next) break;
  }
  return out;
}

function backupWalk() {
  var docs = {};
  var count = 0;
  var walk = function (parent, depth) {
    collectionIds(parent).forEach(function (c) {
      rawList(parent ? parent + '/' + c : c).forEach(function (d) {
        if (d.fields) {
          docs[d.path] = d.fields;
          count += 1;
        }
        if (depth === 0 || (BACKUP_DEEP[d.path.split('/')[0]] && depth < 6)) walk(d.path, depth + 1);
      });
    });
  };
  walk('', 0);
  return { docs: docs, count: count };
}

function makeBackup() {
  var started = Date.now();
  var w = backupWalk();
  var stamp = new Date(Date.now() + IST_OFF).toISOString().slice(0, 16).replace('T', ' ').replace(':', '');
  var name = 'Backup ' + stamp + '.json';
  var text = JSON.stringify({ app: 'Tashi Creation', project: PROJECT, at: new Date().toISOString(), version: VERSION, count: w.count, docs: w.docs });
  var blob = Utilities.gzip(Utilities.newBlob(text, 'application/json', name), name + '.gz');
  var folder = folderFor(['Backups']);
  var file = folder.createFile(blob);
  file.setDescription(BACKUP_TAG);
  // The newest BACKUP_KEEP of the backups this script made stay (the names sort by date and time).
  var mine = [];
  var it = folder.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (f.getDescription() === BACKUP_TAG) mine.push(f);
  }
  mine.sort(function (a, b) { return a.getName() < b.getName() ? 1 : a.getName() > b.getName() ? -1 : 0; });
  mine.slice(BACKUP_KEEP).forEach(function (f) {
    f.setTrashed(true);
  });
  var last = { date: istDate(0), at: Date.now(), count: w.count, size: blob.getBytes().length, kept: Math.min(mine.length, BACKUP_KEEP), secs: Math.round((Date.now() - started) / 1000), name: name + '.gz' };
  PropertiesService.getScriptProperties().setProperty('backup:last', JSON.stringify(last));
  return last;
}

// ---- Breakdowns, saree faults and shift checks (the job card's Android app) ----
//
// The job card has no login: a worker opens it with his 4-digit PIN, which gives his card's address
// (sha256 of 'cashbook-card:' + PIN; once the job cards are made safe, of 'cashbook-card:' + the
// secret + ':' + PIN, which only cardOpen below hands out). Every request below carries that
// address, and the script finds the worker it belongs to from the PINs, read as this Gmail (which
// owns the Firebase project).
// The script alone writes breakdowns, faults and shift checks; the apps only read them.
//
// A breakdown: a worker reports a loom with a photo and a voice message, for one kind of repair
// (set in the Salary app › More › Repairs). The repair people of that kind and the supervisors get
// a ringing call on the Android app, again every hour (urgent: the loom is stopped) or every 3 hours
// (can wait), until one marks it Repaired; then the worker who reported it confirms (No: it rings
// again). Waiting for a part stops the calls until Part came. After 6 calls with no answer (nobody
// tapped I'm on it, Need master or Part came since), the calls stop and the owner's phones get a
// notification instead; the evening message lists the repairs still open. A saree fault: the supervisor sends a worker a photo and a voice message; the worker's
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
// A breakdown video (version 49): the phone records at most 20 seconds at low quality.
var VIDEO_BYTES = 12 * 1024 * 1024;
var RING_FN = 'ringDue';
var CARD = /^[0-9a-f]{64}$/;
var RID = /^[A-Za-z0-9]{12,40}$/;
var PASS_URGENT = 30 * 60 * 1000;
var PASS_WAIT = 3 * HOUR;
var MAX_CALLS = 6;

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
  var list = listDocs('salary/jacquard/workerPay');
  var secret = pinSecret(list);
  list.forEach(function (p) {
    if (p.pin && p.id.charAt(0) !== '_') pays[p.id] = p.pin;
  });
  var out = {};
  listDocs('salary/jacquard/workers').forEach(function (w) {
    if (w.active === false || !pays[w.id]) return;
    out[w.id] = { id: w.id, name: w.name || '', card: pinIds(pays[w.id], secret).cardId, types: [], backup: [], supervisor: setup.supervisors.indexOf(w.id) >= 0 };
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

// ---- Opening a job card from its PIN (version 31) ----
//
// A worker's PIN has only 4 digits. Once the office taps Make job cards safe (Salary › More ›
// Workers), the addresses also use a secret kept with the PINs (salary/jacquard/workerPay/_secret),
// so nobody can work them out from a PIN: the job card sends the PIN here once and keeps the
// addresses it gets back. Wrong PINs are counted for all the job cards together: after 10 in an hour,
// PINs are not checked until that hour is over, and the owner's phones are told once. Phones that
// remember their PIN keep opening (they don't ask again).

var PIN_TRIES = 10;
var PIN_KEY = 'pin:wrong';

function pinSecret(list) {
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === '_secret' && /^[0-9a-f]{64}$/.test(String(list[i].key || ''))) return list[i].key;
  }
  return '';
}

function pinIds(pin, secret) {
  var s = secret ? secret + ':' : '';
  return { cardId: sha256hex('cashbook-card:' + s + pin), payId: sha256hex('cashbook-pay:' + s + pin), viewerId: sha256hex('cashbook-viewer:' + s + pin) };
}

function cardOpen(req) {
  var master = req.master !== undefined && req.master !== null && req.master !== '';
  var pin = String(master ? req.master : req.pin || '');
  if (!(master ? /^\\d{6}$/ : /^\\d{4}$/).test(pin)) throw new Error('bad-pin');
  var list = listDocs('salary/jacquard/workerPay');
  var secret = pinSecret(list);
  var found = null;
  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    if (master ? p.id === '_master' : p.id.charAt(0) !== '_') {
      if (String(p.pin || '') === pin) found = p;
    }
  }
  // The count, the check and the answer together, so tries sent at the same time are counted too.
  var tell = 0;
  var out = withLock(function () {
    var props = PropertiesService.getScriptProperties();
    var now = Date.now();
    var st = null;
    try {
      st = JSON.parse(props.getProperty(PIN_KEY) || 'null');
    } catch (x) {
      st = null;
    }
    if (!st || !(now < st.since + HOUR)) st = { since: now, n: 0 };
    if (st.n >= PIN_TRIES) return { wait: st.since + HOUR };
    if (found) return master ? { officeId: sha256hex('cashbook-master:' + (secret ? secret + ':' : '') + pin), safe: !!secret } : merge(pinIds(pin, secret), { safe: !!secret });
    st.n += 1;
    if (st.n === PIN_TRIES) tell = st.since + HOUR;
    props.setProperty(PIN_KEY, JSON.stringify(st));
    return { wrong: true };
  });
  if (tell) {
    tellOwner('Tashi Creation: wrong job card PINs', PIN_TRIES + ' wrong PINs were typed on the job cards within an hour. New PINs are not checked until ' + clockText(tell) + '. Phones that remember their PIN still open.', 'pins');
  }
  if (out.wait) throw new Error('pin-wait-' + out.wait);
  if (out.wrong) throw new Error('wrong-pin');
  return out;
}

// '4:35 pm', India time.
function clockText(ms) {
  var d = new Date(ms + 330 * 60000);
  var h = d.getUTCHours();
  var m = d.getUTCMinutes();
  return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h >= 12 ? ' pm' : ' am');
}

function merge(a, b) {
  var o = {};
  for (var k in a) o[k] = a[k];
  for (var j in b) o[j] = b[j];
  return o;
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
    // Version 45: the parts asked for on his looms (all of them for a supervisor).
    parts: partsForSafe(w),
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
// Repairs ring on the clock hour (2:00, 3:00, ...), every open machine together: a new breakdown
// rings once at once, then joins the next hour's round. Can-wait ones keep 3 hours between calls,
// on the hour too. The 15-minute timer rings a round up to EARLY before the hour, so the run
// nearest the hour rings it.
var EARLY = 7.5 * 60 * 1000;
function nextRound(from, urgent) {
  var local = from + (urgent ? 0 : 3 * HOUR) + IST_OFF;
  return Math.floor(local / HOUR) * HOUR + HOUR - IST_OFF;
}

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

// Google runs a timer with the version of the script that made it, also after an update (2 Jan 2027:
// version 54 was in place, and the timer still ran 49). So the first request a new version gets makes
// every timer again, with the same times. A new one is made before its old one goes, so a problem part
// way never leaves the factory without it. The user's lock, as some callers already hold the script's.
function freshTimers() {
  var props = PropertiesService.getScriptProperties();
  var done = function () { return props.getProperty('timersVer') === String(VERSION); };
  if (done()) return false;
  var lock = LockService.getUserLock();
  if (!lock.tryLock(10000)) return false; // another request is making them
  try {
    if (done()) return false;
    var make = {};
    make[RING_FN] = function (t) { return t.everyMinutes(15); };
    make[ALERT_FN] = function (t) { return t.everyDays(1).atHour(Number(alertSettings().hour) || 19).inTimezone('Asia/Kolkata'); };
    make[BACKUP_FN] = function (t) { return t.onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).inTimezone('Asia/Kolkata'); };
    make[WA_DAILY_FN] = function (t) { return t.everyDays(1).atHour(20).inTimezone('Asia/Kolkata'); };
    var old = {};
    ScriptApp.getProjectTriggers().forEach(function (t) {
      var fn = t.getHandlerFunction();
      if (make[fn]) (old[fn] = old[fn] || []).push(t);
    });
    Object.keys(old).forEach(function (fn) {
      make[fn](ScriptApp.newTrigger(fn).timeBased()).create();
      old[fn].forEach(function (t) { ScriptApp.deleteTrigger(t); });
    });
    props.setProperty('timersVer', String(VERSION));
    return true;
  } finally {
    lock.releaseLock();
  }
}

function ensureRingTimer() {
  var props = PropertiesService.getScriptProperties();
  try {
    freshTimers();
    props.deleteProperty('timersError');
  } catch (e) {
    props.setProperty('timersError', String((e && e.message) || e).slice(0, 200)); // tried again at the next request; Check it works shows it
  }
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === RING_FN; });
  if (!has) ScriptApp.newTrigger(RING_FN).timeBased().everyMinutes(15).create();
}

// Saree faults are private: the full list is kept where only office logins can read it, and each
// worker (and the supervisor who sent it) gets his own copy in a record only his job card can find.
var FAULTS_PRIV = 'salary/jacquard/repairs/faults';

function faultsPath(card) {
  return 'salary/jacquard/cards/' + sha256hex('cashbook-faults:' + card);
}

// Version 39: a copy of the last Shift ends and checks, so a board written by an old copy of this
// script (no version on it: it drops them) is put right from here (the owner's yes, 22 Dec 2026).
var BOARD_KEEP = 'salary/jacquard/repairs/boardKeep';

function readBoard() {
  var b = ownRead(boardPath()) || {};
  var pf = ownRead(FAULTS_PRIV);
  var out = {
    open: b.open || [],
    faults: pf ? pf.faults || [] : b.faults || [],
    checks: b.checks || {},
    biram: b.biram || {},
    biramAt: b.biramAt || 0,
    handover: b.handover || {},
    faultSig: pf ? pf.sig || '' : '',
    faultPeople: pf ? pf.people || [] : [],
  };
  if (b.board && !b.ver) {
    out.oldCopy = true;
    var keep = ownRead(BOARD_KEEP) || {};
    var hk = keep.handover || {};
    for (var mid in hk) if (!out.handover[mid] || (hk[mid].at || 0) > (out.handover[mid].at || 0)) out.handover[mid] = hk[mid];
    var ck = keep.checks || {};
    for (var wid in ck) {
      var c = out.checks[wid];
      if (!c || (ck[wid].date || '') > (c.date || '')) out.checks[wid] = ck[wid];
      else if (ck[wid].date === c.date) out.checks[wid] = { date: c.date, name: c.name || ck[wid].name, start: Math.max(c.start || 0, ck[wid].start || 0) || undefined, end: Math.max(c.end || 0, ck[wid].end || 0) || undefined };
      if (out.checks[wid] && out.checks[wid].start === undefined) delete out.checks[wid].start;
      if (out.checks[wid] && out.checks[wid].end === undefined) delete out.checks[wid].end;
    }
    out.biramAt = 0; // the purple looms are worked out again
    try {
      PropertiesService.getScriptProperties().setProperty('oldCopyAt', String(b.at || Date.now()));
    } catch (e) {
      /* only for Check it works */
    }
  }
  return out;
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
  ownWrite(BOARD_KEEP, { at: Date.now(), handover: b.handover || {}, checks: b.checks || {} });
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
function keepMedia(path, folders, name, data, mime, max) {
  if (!data) return null;
  var bytes = Utilities.base64Decode(String(data));
  if (!bytes.length || bytes.length > (max || MEDIA_BYTES)) throw new Error(max ? 'video-too-big' : 'bad-size');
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
    repairedAt: d.repairedAt || 0, repairedBy: d.repairedBy || '', photo: !!d.photo, audio: !!d.audio, video: !!d.video,
    stage: d.stage || 'first', startedAt: d.startedAt || 0, startedBy: d.startedBy || '', startedById: d.startedById || '',
    passedAt: d.passedAt || 0, passWhy: d.passWhy || '', no: d.no || 0,
    waitingAt: d.waitingAt || 0, waitingBy: d.waitingBy || '', waitingNote: d.waitingNote || '', ownerAt: d.ownerAt || 0,
    partPhoto: !!d.partPhoto, nudgedAt: d.nudgedAt || 0, partnerIds: d.partnerIds || [],
    // Version 41: the files' sizes, for the download bar.
    sizes: { photo: (d.photo && d.photo.size) || 0, audio: (d.audio && d.audio.size) || 0, partPhoto: (d.partPhoto && d.partPhoto.size) || 0, video: (d.video && d.video.size) || 0 },
    loomIds: loomWorkersOf(d.machineId),
  };
}

// The workers on a loom now (meters on its last typed day, within 10 days), read once a run: both
// partners see its breakdowns and confirm its repair (the owner's choice, 21-22 Dec 2026).
var LOOM_NOW = null;
function loomWorkersOf(mid) {
  try {
    if (!LOOM_NOW) LOOM_NOW = lastLoomWorkers();
    return (LOOM_NOW[mid] || []).slice(0, 4);
  } catch (e) {
    return [];
  }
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
    var e = { at: h.at || 0, what: String(h.what || ''), by: String(h.by || ''), note: String(h.note || '').slice(0, 120) };
    // Version 38: a Shift end answer (why it is still not solved) and its voice note's number.
    if (SHIFT_WHY[h.kind]) e.kind = h.kind;
    if (typeof h.voice === 'number') e.voice = h.voice;
    return e;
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
    reporterId: w.id, reporter: w.name, state: 'open', at: now, nextRing: nextRound(now, urgent), rings: 1, calls: 1, stage: 'first',
    photo: keepMedia(path, ['Breakdowns', m.name || 'Loom'], stamp + ' photo.jpg', req.photo, 'image/jpeg'),
    audio: keepMedia(path, ['Breakdowns', m.name || 'Loom'], stamp + ' voice', req.audio, req.audioMime || 'audio/webm'),
    video: keepMedia(path, ['Breakdowns', m.name || 'Loom'], stamp + ' video', req.video, /^video\\//.test(String(req.videoMime || '')) ? req.videoMime : 'video/mp4', VIDEO_BYTES),
    history: [{ at: now, what: 'reported', by: w.name }],
    no: nextTicketNo(),
    // His partner on this loom (the other worker on its last meters day) may also say Working now.
    partnerIds: loomPartner(mid, w.id),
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

function loomPartner(mid, me) {
  try {
    return ((lastLoomWorkers()[mid] || []).filter(function (id) { return id !== me; })).slice(0, 1);
  } catch (e) {
    return [];
  }
}

function mayConfirm(w, d) {
  return w.id === d.reporterId || (d.partnerIds || []).indexOf(w.id) >= 0 || loomWorkersOf(d.machineId).indexOf(w.id) >= 0 || w.supervisor;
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
  return bdRepairedBy(whoIs(req.card, ps), req.id, req.note, ps);
}

// Repaired, by a job card or by a master's tap on WhatsApp (version 34).
function bdRepairedBy(w, id, note, ps) {
  var req = { note: note };
  var x = loadBd(id);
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
  d.waitingAt = 0;
  d.history = (d.history || []).concat([{ at: now, what: 'repaired', by: w.name, note: cleanName(req.note || '') }]);
  saveBd(x, readBoard(), ps);
  ring(repairers(ps, d.type, '', 'all'), 'stop', d.id);
  var tell = [d.reporterId].concat(d.partnerIds || [], loomWorkersOf(d.machineId)).filter(function (id, i, a) { return id && id !== w.id && a.indexOf(id) === i; });
  ring(tell, 'note', d.id, '✅ ' + d.machineName + ' repaired', w.name + ' says it is repaired. Check it and confirm.', 'home');
  return { state: d.state };
}

function bdConfirm(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var x = loadBd(req.id);
  var d = x.d;
  if (!mayConfirm(w, d)) throw new Error('not-allowed');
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
  d.calls = 1;
  d.ownerAt = 0;
  d.nextRing = nextRound(now, d.urgent);
  d.history = (d.history || []).concat([{ at: now, what: 'not repaired', by: w.name, note: cleanName(req.note || '') }]);
  saveBd(x, readBoard(), ps);
  ring(repairers(ps, d.type, w.id, d.stage || 'first'), 'ring', d.id, '↩️ ' + bdTitle(d), w.name + ' says it is still not repaired.', 'repairs');
  return { state: d.state };
}

// The worker who reported it (or a supervisor) says the loom works now, though nobody tapped
// Repaired: the breakdown closes, the ringing stops and the supervisors hear of it (version 34).
function bdWorking(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var x = loadBd(req.id);
  var d = x.d;
  if (!mayConfirm(w, d)) throw new Error('not-allowed');
  if (d.state === 'repaired') return bdConfirm({ card: req.card, id: req.id, ok: true });
  if (d.state !== 'open') throw new Error('not-open');
  var now = Date.now();
  d.state = 'closed';
  d.closedAt = now;
  d.waitingAt = 0;
  d.history = (d.history || []).concat([{ at: now, what: 'working: the worker says so, nobody tapped Repaired', by: w.name }]);
  saveBd(x, readBoard(), ps);
  ring(repairers(ps, d.type, '', 'all'), 'stop', d.id);
  ring(supervisors(ps).filter(function (id) { return id !== w.id; }), 'note', d.id, '✅ ' + d.machineName + ' working', w.name + ' says it works now. Nobody tapped Repaired.', 'home');
  return { state: d.state };
}

// Still not working: the repair people hear again now, at most once in 30 minutes (version 34).
function bdNotWorking(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var x = loadBd(req.id);
  var d = x.d;
  if (!mayConfirm(w, d)) throw new Error('not-allowed');
  if (d.state !== 'open') throw new Error('not-open');
  var now = Date.now();
  if (d.nudgedAt && now - d.nudgedAt < BD_NUDGE) return { state: d.state, nudgedAt: d.nudgedAt, same: true };
  d.nudgedAt = now;
  d.history = (d.history || []).concat([{ at: now, what: 'still not working', by: w.name }]);
  saveBd(x, readBoard(), ps);
  if (!d.waitingAt) {
    var who = d.startedById ? [d.startedById] : repairers(ps, d.type, w.id, d.stage || 'first');
    ring(who.filter(function (id) { return id !== w.id; }), 'ring', d.id, '⚠️ ' + bdTitle(d), w.name + ' says it is still not working.', 'repairs');
  }
  return { state: d.state, nudgedAt: now };
}

var BD_NUDGE = 30 * 60 * 1000;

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
  d.calls = 0;
  d.ownerAt = 0;
  if (w.backup.indexOf(d.type) >= 0 && (d.stage || 'first') === 'first') {
    d.stage = 'master';
    d.passedAt = d.passedAt || now;
    d.passWhy = d.passWhy || 'took';
  }
  d.nextRing = nextRound(now, d.urgent);
  d.history = (d.history || []).concat([{ at: now, what: 'started', by: w.name }]);
  saveBd(x, readBoard(), ps);
  ring(repairers(ps, d.type, w.id, 'all'), 'stop', d.id);
  return { state: d.state, startedAt: now };
}

// Need master: the first person can't fix it; the back-up's phone rings.
function bdPass(req) {
  var ps = people();
  return bdPassBy(whoIs(req.card, ps), req.id, req.note, ps);
}

function bdPassBy(w, id, note, ps) {
  var req = { note: note };
  var x = loadBd(id);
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
  d.calls = 1;
  d.ownerAt = 0;
  d.nextRing = nextRound(now, d.urgent);
  d.history = (d.history || []).concat([{ at: now, what: why === 'late' ? 'passed: nobody started' : 'passed to master', by: by, note: note || '' }]);
}

// Waiting for a part: the repair person (or a supervisor) can't repair it until a part comes, so
// nobody's phone rings for it until Part came (or Repaired).
function bdWait(req) {
  var ps = people();
  return bdWaitBy(whoIs(req.card, ps), req.id, req.note, ps, null);
}

// partPhoto: the photo of the part a master sent on WhatsApp (version 34).
function bdWaitBy(w, id, note, ps, partPhoto) {
  var req = { note: note };
  var x = loadBd(id);
  var d = x.d;
  if (!mayRepair(w, d.type)) throw new Error('not-allowed');
  if (d.state !== 'open') throw new Error('not-open');
  if (partPhoto) d.partPhoto = partPhoto;
  if (d.waitingAt) {
    if (partPhoto) saveBd(x, readBoard(), ps);
    return { state: d.state, waitingAt: d.waitingAt };
  }
  var now = Date.now();
  d.waitingAt = now;
  d.waitingBy = w.name;
  d.waitingById = w.id;
  d.waitingNote = cleanName(req.note || '');
  d.history = (d.history || []).concat([{ at: now, what: 'waiting for a part', by: w.name, note: d.waitingNote }]);
  saveBd(x, readBoard(), ps);
  ring(repairers(ps, d.type, '', 'all'), 'stop', d.id);
  return { state: d.state, waitingAt: now };
}

// Part came: the calls start again, from a fresh count; the one who is on it hears first.
function bdResume(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var x = loadBd(req.id);
  var d = x.d;
  if (!mayRepair(w, d.type)) throw new Error('not-allowed');
  if (d.state !== 'open') throw new Error('not-open');
  if (!d.waitingAt) return { state: d.state };
  var now = Date.now();
  d.waitingAt = 0;
  d.calls = 0;
  d.ownerAt = 0;
  d.nextRing = nextRound(now, d.urgent);
  d.history = (d.history || []).concat([{ at: now, what: 'part came', by: w.name }]);
  saveBd(x, readBoard(), ps);
  var who = d.startedById ? [d.startedById] : repairers(ps, d.type, '', d.stage || 'first');
  ring(who.filter(function (id) { return id !== w.id; }), 'note', d.id, '🔩 ' + bdTitle(d), 'The part came (' + w.name + '). Repair it now.', 'repairs');
  return { state: d.state };
}

// The owner's email: the one the evening message goes to, else the master login of the cashbook.
function masterEmail() {
  var a = alertSettings();
  if (a.email) return String(a.email).toLowerCase();
  var book = ownRead('books/jacquard') || {};
  return String((book.logins && book.logins.me) || '').toLowerCase();
}

// A notification to the owner's phones (the ones turned on for notifications with the master login).
function tellOwner(title, body, tag) {
  var email = masterEmail();
  if (!email) return 0;
  var mine = phones().filter(function (p) { return String(p.email || '').toLowerCase() === email; });
  if (!mine.length) return 0;
  try {
    return send(mine, title, body, tag, 'today').sent;
  } catch (e) {
    return 0;
  }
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
  var log = ownRead(SHIFT_LOG) || {};
  return { today: today, from: from, machines: machines, beams: beams, days: days, workers: workers, designNames: names, shiftLog: log.list || [] };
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
    // Version 34: Working or Not working, and Beam beran / Machine problem on a loom that has one
    // open. 'ok' (older job cards) is Working.
    var v = String(req.items[k]);
    items[k] = v === 'ok' || v === 'running' ? 'running' : v === 'beran' || v === 'problem' ? v : 'stopped';
  }
  if (!n) throw new Error('no-looms');
  var date = istDate(0);
  var now = Date.now();
  // Version 38: for a loom that is not OK or has a problem open, why it is still not solved today.
  var why = {};
  for (var q in req.why || {}) {
    if (!(q in items) || !req.why[q] || !SHIFT_WHY[req.why[q].kind]) continue;
    why[q] = req.why[q];
  }
  var whyKinds = {};
  for (var q2 in why) whyKinds[q2] = why[q2].kind;
  ownWrite('salary/jacquard/shiftChecks/' + date + '_' + w.id + '_' + shift, { date: date, workerId: w.id, worker: w.name, shift: shift, at: now, items: items, why: whyKinds });
  var b = readBoard();
  shiftWhyToTickets(b, w, why, now);
  if (shift === 'end') keepShiftEnd(w, now, items);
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

// A job card that sees the board without a version (written by an old copy of this script) asks
// for it to be put right at once, at most once a minute.
function boardFix(req) {
  var ps = people();
  whoIs(req.card, ps);
  var b = readBoard();
  if (!b.oldCopy) return { same: true };
  var props = PropertiesService.getScriptProperties();
  var last = Number(props.getProperty('boardFixAt')) || 0;
  var now = Date.now();
  if (now - last < 60000) return { later: true };
  props.setProperty('boardFixAt', String(now));
  try {
    rebuildRepairs(b);
  } catch (e) {
    props.setProperty('repairError', String((e && e.message) || e).slice(0, 200));
  }
  writeBoard(b, ps);
  return { fixed: true };
}

// Version 43: the Shift end report. Every Shift end goes into a log of the last 12 days (for the
// supervisor's report on his job card), and into the worker's own list of 70 days (My Shift end),
// a record his job card finds by its address.
var SHIFT_LOG = 'salary/jacquard/repairs/shiftLog';

function keepShiftEnd(w, now, items) {
  try {
    var from = istDate(-12);
    var log = ownRead(SHIFT_LOG) || {};
    var list = (log.list || []).filter(function (e) { return e && e.at >= Date.parse(from + 'T00:00:00+05:30'); });
    list.push({ workerId: w.id, worker: w.name, at: now, items: items });
    ownWrite(SHIFT_LOG, { at: now, list: list.slice(-1500) });
    var mine = 'salary/jacquard/cards/' + sha256hex('cashbook-shifts:' + w.card);
    var cur = ownRead(mine) || {};
    var keep = now - 70 * 24 * HOUR;
    var sends = (cur.sends || []).filter(function (x) { return x && x.at >= keep; });
    sends.push({ at: now, mids: Object.keys(items).slice(0, 20) });
    ownWrite(mine, { shifts: true, at: now, sends: sends.slice(-200) });
  } catch (e) {
    // the Shift end itself is saved; the report catches up at the next one
  }
}

var SHIFT_WHY = { same: 'Same problem', master: "Master didn't come", part: 'Part not here', spare: 'Spare part required', new: 'New problem' };

// Each Shift end answer goes into the history of every problem still open on that loom, with its
// voice note (kept once per loom) if he spoke one.
function shiftWhyToTickets(b, w, why, now) {
  var touched = [];
  for (var mid in why) {
    var open = b.open.filter(function (s) { return s.machineId === mid && s.state === 'open'; });
    for (var i = 0; i < open.length; i++) {
      var x;
      try { x = loadBd(open[i].id); } catch (e) { continue; }
      var d = x.d;
      if (d.state !== 'open') continue;
      var h = { at: now, what: 'shift end', by: w.name, kind: why[mid].kind, note: SHIFT_WHY[why[mid].kind] };
      if (why[mid].audio && (d.voices || []).length < 60) {
        var ref = null;
        try {
          ref = keepMedia(x.path, ['Breakdowns', d.machineName || 'Loom'], istDate(0) + ' ' + cleanName(d.machineName || 'Loom') + ' shift end ' + cleanName(w.name) + ' voice', why[mid].audio, why[mid].audioMime || 'audio/webm');
        } catch (e) {
          ref = null;
        }
        if (ref) {
          d.voices = (d.voices || []).concat([ref]);
          h.voice = d.voices.length - 1;
        }
      }
      d.history = (d.history || []).concat([h]);
      var id = d.id;
      delete d.id;
      ownWrite(x.path, d);
      d.id = id;
      b.open = b.open.filter(function (s) { return s.id !== id; });
      b.open.push(summary(d));
      touched.push(d);
    }
  }
  if (!touched.length) return;
  b.open.sort(function (p, q) { return p.at - q.at; });
  var cur = ownRead(ticketsPath());
  var ids = touched.map(function (d) { return d.id; });
  var list = ((cur && cur.list) || []).filter(function (t) { return ids.indexOf(t.id) < 0; });
  writeTickets(list.concat(touched.map(ticketOf)));
}

// The photo or voice message of a breakdown or a fault, for whoever it concerns.
// The Office screen of the job card (opened with the master PIN) sends its office record's address
// instead of a card: that record exists only for the right master PIN, so the office may open all.
function isOffice(id) {
  if (!CARD.test(String(id || ''))) return false;
  var o = ownRead('salary/jacquard/cards/' + id);
  return !!(o && o.office === true);
}

// ---- Part required (version 45, the owner's ask on 23 Dec 2026) ----
//
// A worker whose loom still runs but needs a part he can change himself asks for it from the job
// card: the loom, a photo of the part and a voice note if he wants. The supervisors are told (a
// notification, no ringing) and mark it Ordered, then Received; it stays listed on the job cards
// of that loom's workers and the supervisors until 3 days after it was received.
var PARTS = 'salary/jacquard/repairs/parts';
var PART_STATES = ['asked', 'ordered', 'received'];

function partsAll() {
  var d = ownRead(PARTS) || {};
  return d.list || [];
}

function partsSave(list) {
  var now = Date.now();
  list = list.filter(function (p) { return p.state !== 'received' || (p.doneAt || p.at) > now - 30 * 24 * HOUR; }).slice(-300);
  ownWrite(PARTS, { at: now, list: list });
}

function partView(p) {
  return {
    id: p.id, machineId: p.machineId, machineName: p.machineName, workerId: p.workerId, worker: p.worker, at: p.at, note: p.note || '',
    state: p.state, doneAt: p.doneAt || 0, photo: !!p.photo, audio: !!p.audio,
    sizes: { photo: (p.photo && p.photo.size) || 0, audio: (p.audio && p.audio.size) || 0 },
    history: (p.history || []).slice(-10),
  };
}

function maySeePart(w, p) {
  return w.supervisor || p.workerId === w.id || loomWorkersOf(p.machineId).indexOf(w.id) >= 0;
}

function partsFor(w) {
  var now = Date.now();
  return partsAll()
    .filter(function (p) { return maySeePart(w, p) && (p.state !== 'received' || (p.doneAt || p.at) > now - 3 * 24 * HOUR); })
    .sort(function (a, b) { return b.at - a.at; })
    .slice(0, 40)
    .map(partView);
}

function partsForSafe(w) {
  try {
    return partsFor(w);
  } catch (e) {
    return [];
  }
}

function partAsk(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  var mid = String(req.machineId || '');
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(mid)) throw new Error('bad-machine');
  var m = ownRead('salary/jacquard/machines/' + mid);
  if (!m || m.active === false) throw new Error('bad-machine');
  var id = newId();
  var path = 'salary/jacquard/parts/' + id;
  var now = Date.now();
  var stamp = istDate(0) + ' ' + cleanName(m.name || 'Loom');
  var p = {
    id: id, machineId: mid, machineName: m.name || 'Loom', workerId: w.id, worker: w.name, at: now, note: cleanName(req.note || ''), state: 'asked',
    photo: keepMedia(path, ['Parts', m.name || 'Loom'], stamp + ' part.jpg', req.photo, 'image/jpeg'),
    audio: keepMedia(path, ['Parts', m.name || 'Loom'], stamp + ' voice', req.audio, req.audioMime || 'audio/webm'),
    history: [{ at: now, what: 'asked', by: w.name }],
  };
  if (!p.photo && !p.audio && !p.note) throw new Error('bad-part');
  var list = partsAll();
  list.push(p);
  partsSave(list);
  var sups = supervisors(ps).filter(function (x) { return x !== w.id; });
  try {
    ring(sups, 'note', 'part' + id, '🔩 ' + p.machineName + ' · Part required', w.name + (p.note ? ': ' + p.note : ''), 'repairs');
  } catch (e) {
    // the part is saved; the supervisor sees it on his job card
  }
  return { id: id, parts: partsFor(w) };
}

function partMark(req) {
  var ps = people();
  var w = whoIs(req.card, ps);
  if (!w.supervisor) throw new Error('not-allowed');
  var state = String(req.state || '');
  if (state !== 'ordered' && state !== 'received') throw new Error('bad-state');
  var list = partsAll();
  var p = list.filter(function (x) { return x.id === req.id; })[0];
  if (!p) throw new Error('not-found');
  if (PART_STATES.indexOf(p.state) > PART_STATES.indexOf(state)) return { parts: partsFor(w) };
  var now = Date.now();
  p.state = state;
  if (state === 'received') p.doneAt = now;
  p.history = (p.history || []).concat([{ at: now, what: state, by: w.name }]);
  partsSave(list);
  try {
    if (p.workerId !== w.id) ring([p.workerId], 'note', 'part' + p.id, '🔩 ' + p.machineName + ' · ' + (state === 'received' ? 'Part received' : 'Part ordered'), w.name, 'repairs');
  } catch (e) {
    // saved; he sees it on his job card
  }
  return { parts: partsFor(w) };
}

// Version 50: the parts in the web app's Machine repairs, for a login that may see the day sheets
// (owner, 31 Dec 2026): every part of the last 30 days, marked Ordered or Received from there too.
function officeParts(req) {
  supLogin(req.token);
  return { parts: partsAll().sort(function (a, b) { return b.at - a.at; }).slice(0, 200).map(partView) };
}

function officePartMark(req) {
  supLogin(req.token);
  var state = String(req.state || '');
  if (state !== 'ordered' && state !== 'received') throw new Error('bad-state');
  var list = partsAll();
  var p = list.filter(function (x) { return x.id === req.id; })[0];
  if (!p) throw new Error('not-found');
  if (PART_STATES.indexOf(p.state) < PART_STATES.indexOf(state)) {
    var now = Date.now();
    p.state = state;
    if (state === 'received') p.doneAt = now;
    p.history = (p.history || []).concat([{ at: now, what: state, by: 'Office' }]);
    partsSave(list);
    try {
      ring([p.workerId], 'note', 'part' + p.id, '🔩 ' + p.machineName + ' · ' + (state === 'received' ? 'Part received' : 'Part ordered'), 'Office', 'repairs');
    } catch (e) {
      // saved; he sees it on his job card
    }
  }
  return officeParts(req);
}

function officePartMedia(req) {
  supLogin(req.token);
  if (!RID.test(String(req.id || ''))) throw new Error('bad-id');
  return partMedia(req, true, null);
}

// The photo or voice note of a part asked for.
function partMedia(req, office, w) {
  var p = partsAll().filter(function (x) { return x.id === req.id; })[0];
  if (!p) throw new Error('not-found');
  if (!office && !maySeePart(w, p)) throw new Error('not-allowed');
  var ref = (req.what === 'audio' ? p.audio : p.photo) || {};
  if (!ref.id) throw new Error('not-found');
  var blob = ourFile(ref.id, 'salary/jacquard/parts/' + p.id).getBlob();
  return { mime: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) };
}

function media(req) {
  var office = req.office ? isOffice(req.office) : false;
  if (req.office && !office) throw new Error('not-allowed');
  var ps = office ? null : people();
  var w = office ? null : whoIs(req.card, ps);
  if (!RID.test(String(req.id || ''))) throw new Error('bad-id');
  if (req.of === 'part') return partMedia(req, office, w);
  var path = (req.of === 'fault' ? 'salary/jacquard/faults/' : 'salary/jacquard/breakdowns/') + req.id;
  var d = ownRead(path);
  if (!d) throw new Error('not-found');
  // Version 38: the workers on the loom (both partners) open a breakdown's photo and voice too.
  var ok = office || (req.of === 'fault' ? w.supervisor || d.workerId === w.id : mayConfirm(w, d) || mayRepair(w, d.type));
  if (!ok) throw new Error('not-allowed');
  var ref = (req.what === 'shiftVoice' && req.of !== 'fault' ? (d.voices || [])[Number(req.n)] : req.what === 'audio' ? d.audio : req.what === 'video' && req.of !== 'fault' ? d.video : req.what === 'donePhoto' && req.of === 'fault' ? d.donePhoto : req.what === 'partPhoto' && req.of !== 'fault' ? d.partPhoto : d.photo) || {};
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

// Every 15 minutes: rings again what is still open (each clock hour, or 3 hours when it can wait) and a
// saree fault nobody answered (each 15 minutes, for 2 hours).
function ringDue() {
  LOOM_NOW = null;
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
  // The Financial assistant: Claude's saves, the copy Claude reads, and the date alerts.
  try {
    finTick(now, props);
    props.deleteProperty('finError');
  } catch (e) {
    props.setProperty('finError', String((e && e.message) || e).slice(0, 200));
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
  var cur = readBoard();
  if (!(cur.biramAt > now - HOUR)) {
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
  var biramChanged = !!biram || JSON.stringify(b.open) !== was || !!b.oldCopy;
  try {
    waBreakdowns(now, b, people);
    props.deleteProperty('waError');
  } catch (e) {
    props.setProperty('waError', String((e && e.message) || e).slice(0, 200));
  }
  // Waiting for a part, or already sent to the owner: no calls.
  var calling = function (s) { return s.state === 'open' && !s.waitingAt && !s.ownerAt; };
  var due = b.open.filter(function (s) { return calling(s) && s.nextRing <= now + EARLY; });
  // Nobody started it in time: it goes to the back-up (main master).
  var late = b.open.filter(function (s) {
    return calling(s) && (s.stage || 'first') === 'first' && !s.startedAt && now - s.at >= (s.urgent ? PASS_URGENT : PASS_WAIT);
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
    if (d.state !== 'open' || d.waitingAt || d.ownerAt) return;
    if (quiet) {
      // Night: no reminder now; it rings at 8:30 AM if still open.
      d.nextRing = nextMorning(now);
      saveBd(x, b, ps);
      return;
    }
    var since = Math.max(1, Math.round((now - d.at) / HOUR));
    if ((d.calls || 0) >= MAX_CALLS) {
      // 6 calls and nobody answered: the calls stop, the owner hears instead.
      d.ownerAt = now;
      d.history = (d.history || []).concat([{ at: now, what: 'owner told: ' + d.calls + ' calls, no answer', by: 'timer' }]);
      saveBd(x, b, ps);
      ring(repairers(ps, d.type, '', 'all'), 'stop', d.id);
      tellOwner('📞 ' + bdTitle(d), d.calls + ' calls in ' + since + ' hour' + (since > 1 ? 's' : '') + ' and nobody answered' + (d.startedBy ? ' (' + d.startedBy + ' was on it)' : '') + '. The calls have stopped: call the repair people yourself. ' + bdBody(d), 'repair-' + d.id);
      return;
    }
    d.rings = (d.rings || 0) + 1;
    d.calls = (d.calls || 0) + 1;
    d.nextRing = nextRound(Math.max(now, d.nextRing || 0), d.urgent);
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

// ---- Financial assistant (version 54) ----
// The master's own app for tax dates and money (its own repo and address). Its list lives under
// finance/me in this Firebase project; the safety rules let only the master login open it.
//
// Claude Duet saves there by putting a small file in "Tashi files/Financial assistant inbox" in this
// Gmail's Drive, as in the My Tasks inbox: only files this Gmail owns are read, each is saved whole
// or not at all, and it then moves to "Added" (or "Not added"). File: {"ops": [{"op": "merge",
// "path": "due/abc", "data": {...}}]}. op is add (only if it is not there yet), merge (changes only
// the fields given), set (the whole record) or delete. In a merge a field given as
// {"__delete__": true} is taken out. Paths outside the app's own lists are refused.
//
// After a change, by Claude or in the app, the whole list is kept as one file in "Tashi files/
// Financial assistant", so Claude can read what was ticked. From 10 AM the phones turned on in the
// app are told once a day about open dates of today and tomorrow.

var FIN_ROOT = 'finance/me';
var FIN_LISTS = { asks: 1, due: 1, goals: 1, rules: 1, work: 1, checks: 1, mistakes: 1, firms: 1, limits: 1, days: 1 };
var FIN_INBOX = ['Financial assistant inbox'];
var FIN_FOLDER = ['Financial assistant'];
var FIN_COPY = 'Financial assistant copy.json';
var FIN_ID = /^[A-Za-z0-9_-]{1,60}$/;
var FIN_FILE_BYTES = 500 * 1024;
var FIN_FILE_OPS = 300;
var FIN_PER_RUN = 10;
var FIN_TRIES = 8;
var FIN_PHONE = 'fin:p:';

function isMap(v) {
  return Object.prototype.toString.call(v) === '[object Object]';
}

function isDrop(v) {
  return isMap(v) && v.__delete__ === true && Object.keys(v).length === 1;
}

// The changes a file asks for, checked. Throws the reason it can't be read.
function finOps(raw) {
  var ops = raw && raw.ops;
  if (Object.prototype.toString.call(ops) !== '[object Array]' || !ops.length) throw new Error('no ops');
  if (ops.length > FIN_FILE_OPS) throw new Error('too many ops');
  return ops.map(function (o) {
    var at = String((o && o.path) || '').split('/');
    if (at.length !== 2 || !FIN_LISTS.hasOwnProperty(at[0]) || !FIN_ID.test(at[1])) throw new Error('bad path: ' + String((o && o.path) || '').slice(0, 60));
    var op = String(o.op || '');
    if (op !== 'delete' && op !== 'add' && op !== 'merge' && op !== 'set') throw new Error('bad op: ' + op.slice(0, 20));
    if (op !== 'delete' && !isMap(o.data)) throw new Error('no data: ' + at.join('/'));
    return { op: op, path: at.join('/'), data: o.data };
  });
}

// b's fields over a's, map by map; a field given as {"__delete__": true} goes.
function finMerge(a, b) {
  var out = {};
  var k;
  for (k in a) out[k] = a[k];
  for (k in b) {
    if (isDrop(b[k])) delete out[k];
    else if (isMap(b[k])) out[k] = finMerge(isMap(out[k]) ? out[k] : {}, b[k]);
    else out[k] = b[k];
  }
  return out;
}

// Saves one file's changes in one go: all or none. Records changed on the phone since they were
// read make Firebase refuse it ('firebase-409' or 'firebase-400'), and the next run tries again.
function finApply(ops, now) {
  var base = docUrl('').replace(/\\/$/, '');
  var root = base.slice(base.indexOf('projects/')) + '/' + FIN_ROOT;
  var paths = [];
  ops.forEach(function (o) {
    if (paths.indexOf(o.path) < 0) paths.push(o.path);
  });
  var got = {};
  fsCall(base + ':batchGet', 'post', { documents: paths.map(function (p) { return root + '/' + p; }) }).forEach(function (x) {
    if (x.found) got[x.found.name.slice(root.length + 1)] = { data: decodeFields(x.found.fields || {}), time: x.found.updateTime };
  });
  var next = {};
  paths.forEach(function (p) {
    next[p] = got[p] ? got[p].data : null;
  });
  ops.forEach(function (o) {
    if (o.op === 'delete') next[o.path] = null;
    else if (o.op === 'set') next[o.path] = finMerge({}, o.data);
    else if (o.op === 'merge') next[o.path] = finMerge(next[o.path] || {}, o.data);
    else if (!next[o.path]) next[o.path] = finMerge({}, o.data);
  });
  var writes = [];
  paths.forEach(function (p) {
    var same = got[p] ? { updateTime: got[p].time } : { exists: false };
    if (next[p]) writes.push({ update: { name: root + '/' + p, fields: encodeFields(next[p]) }, currentDocument: same });
    else if (got[p]) writes.push({ delete: root + '/' + p, currentDocument: same });
  });
  writes.push({ update: { name: root, fields: encodeFields({ changedAt: now }) }, updateMask: { fieldPaths: ['changedAt'] } });
  fsCall(base + ':commit', 'post', { writes: writes });
}

// The last files that could not be added, with why.
function finBad(props) {
  try {
    return JSON.parse(props.getProperty('finBad') || '[]') || [];
  } catch (x) {
    return [];
  }
}

function finInbox(now, props) {
  var me = String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
  if (!me) return 0;
  var mine = [];
  var files = folderFor(FIN_INBOX).getFiles();
  while (files.hasNext() && mine.length < FIN_PER_RUN) {
    var f = files.next();
    var owner = '';
    try {
      owner = String(f.getOwner().getEmail() || '').toLowerCase();
    } catch (x) {
      owner = '';
    }
    if (owner === me) mine.push(f); // someone else's file is never read
  }
  // In the order of their names, so a name that starts with the time keeps its turn.
  mine.sort(function (a, b) { return a.getName() < b.getName() ? -1 : a.getName() > b.getName() ? 1 : 0; });
  var n = 0;
  mine.forEach(function (f) {
    var ops = null;
    var why = '';
    try {
      if (f.getSize() > FIN_FILE_BYTES) throw new Error('too big');
      ops = finOps(JSON.parse(f.getBlob().getDataAsString()));
    } catch (x) {
      why = String((x && x.message) || x).slice(0, 120);
    }
    if (ops) {
      // A save Firebase refuses stays for the next run; after FIN_TRIES it is put aside.
      var key = 'fin:try:' + f.getId();
      try {
        finApply(ops, now);
        props.deleteProperty(key);
      } catch (x) {
        var tries = (Number(props.getProperty(key)) || 0) + 1;
        if (tries < FIN_TRIES) {
          props.setProperty(key, String(tries));
          throw x;
        }
        props.deleteProperty(key);
        ops = null;
        why = String((x && x.message) || x).slice(0, 120);
      }
    }
    if (!ops) {
      var bad = finBad(props);
      bad.push({ name: String(f.getName()).slice(0, 80), why: why, at: now });
      props.setProperty('finBad', JSON.stringify(bad.slice(-5)));
      props.deleteProperty('finCopied'); // the copy says what was not added
      f.moveTo(folderFor(FIN_INBOX.concat(['Not added'])));
      return;
    }
    f.moveTo(folderFor(FIN_INBOX.concat(['Added'])));
    n += 1;
  });
  return n;
}

// The whole list as one file, made again only when something changed.
function finCopy(now, props) {
  var root = ownRead(FIN_ROOT);
  if (!root || !root.changedAt) return false;
  if (props.getProperty('finCopied') === String(root.changedAt)) return false;
  var docs = {};
  var count = 0;
  Object.keys(FIN_LISTS).forEach(function (list) {
    rawList(FIN_ROOT + '/' + list).forEach(function (d) {
      if (!d.fields) return;
      docs[d.path.slice(FIN_ROOT.length + 1)] = decodeFields(d.fields);
      count += 1;
    });
  });
  var text = JSON.stringify({ app: 'Financial assistant', at: new Date(now).toISOString(), changedAt: root.changedAt, count: count, notAdded: finBad(props), docs: docs });
  var file = null;
  try {
    file = DriveApp.getFileById(props.getProperty('finCopyId') || '');
    if (file.isTrashed()) file = null;
  } catch (x) {
    file = null;
  }
  if (file) file.setContent(text);
  else {
    file = folderFor(FIN_FOLDER).createFile(Utilities.newBlob(text, 'application/json', FIN_COPY));
    props.setProperty('finCopyId', file.getId());
  }
  props.setProperty('finCopied', String(root.changedAt));
  return true;
}

// Only the master's login, and only for its own phone.
function finPhoneOn(req) {
  checkMaster(req.token);
  var fcm = String(req.fcm || '');
  if (fcm.length < 20 || fcm.length > 500) throw new Error('bad-token');
  PropertiesService.getScriptProperties().setProperty(FIN_PHONE + shortHash(fcm), JSON.stringify({ fcm: fcm, at: Date.now() }));
  ensureRingTimer();
  return { registered: true };
}

function finPhoneOff(req) {
  checkMaster(req.token);
  PropertiesService.getScriptProperties().deleteProperty(FIN_PHONE + shortHash(String(req.fcm || '')));
  return { removed: true };
}

function finPhones() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = [];
  for (var k in all) {
    if (k.indexOf(FIN_PHONE) !== 0) continue;
    try {
      var v = JSON.parse(all[k]);
      if (v && v.fcm) out.push({ key: k, fcm: v.fcm });
    } catch (x) {}
  }
  return out;
}

function finAlertTest(req) {
  checkMaster(req.token);
  var list = finPhones();
  return { sent: list.length ? sendTask(list, 'Financial assistant', 'Alerts work. Your tax dates will come like this at 10 AM.', 'fin-test', '') : 0 };
}

// Open dates and open fixes that fall today or tomorrow, told once a day from 10 AM (India). A date
// kept with bell: false stays quiet: another app already rings for it.
function finAlerts(now, props) {
  var ist = new Date(now + IST_OFF);
  var today = ist.toISOString().slice(0, 10);
  if (ist.getUTCHours() < 10 || ist.getUTCHours() >= 20 || props.getProperty('finDay') === today) return 0;
  var list = finPhones();
  if (!list.length) return 0;
  var tomorrow = new Date(now + IST_OFF + 24 * HOUR).toISOString().slice(0, 10);
  var on = {};
  on[today] = [];
  on[tomorrow] = [];
  rawList(FIN_ROOT + '/due').forEach(function (r) {
    var d = decodeFields(r.fields || {});
    var st = d.st || {};
    var left = Object.keys(st).some(function (k) { return st[k] === 'open'; });
    if (left && d.bell !== false && on[d.date]) on[d.date].push(String(d.title || ''));
  });
  rawList(FIN_ROOT + '/mistakes').forEach(function (r) {
    var d = decodeFields(r.fields || {});
    if (d.kind === 'fix' && !d.done && d.bell !== false && on[d.by]) on[d.by].push('Fix in Vyapar: ' + String(d.title || ''));
  });
  var n = 0;
  [['Today', today], ['Tomorrow', tomorrow]].forEach(function (x) {
    var items = on[x[1]].filter(function (t) { return t; });
    if (!items.length) return;
    var title = items.length === 1 ? x[0] + ': ' + items[0] : x[0] + ': ' + items.length + ' things due';
    n += sendTask(list, title, items.length === 1 ? 'Open the app to see it and tick it.' : items.join(', '), 'fin-' + x[0].toLowerCase() + '-' + x[1], '');
  });
  props.setProperty('finDay', today);
  return n;
}

function finTick(now, props) {
  var err = null;
  [finInbox, finCopy, finAlerts].forEach(function (fn) {
    try {
      fn(now, props);
    } catch (e) {
      err = err || e; // one part's problem never stops the others
    }
  });
  if (err) throw err;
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
      media: taskKinds(t),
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

// Version 40: the supervisors' My Tasks also show in the Production app's Today, for a login that
// may see the day sheets (the owner's ask, 22 Dec 2026). Done there is done on the job card too.
function supLogin(token) {
  readDoc('salary/jacquard/days/' + istDate(0), token); // not allowed: throws
}

function supTasks(req) {
  supLogin(req.token);
  var ps = people();
  var sups = supervisors(ps);
  var now = Date.now();
  var out = [];
  listDocs(TASK_LIST).forEach(function (t) {
    var wid = staffWorker(t);
    if (!wid || sups.indexOf(wid) < 0 || t.repeat || t.deletedAt || t.status === 'dropped') return;
    var open = t.status !== 'done';
    if (!open && !(Number(t.doneAt) > now - STAFF_DONE_FOR)) return;
    var st = t.staff || {};
    out.push({
      id: t.id, worker: ps.byId[wid].name, en: st.en || staffText(t), hi: st.hi || '', or: st.or || '',
      due: String(t.due || ''), at: Number(t.createdAt) || 0, state: open ? 'open' : 'done', doneAt: open ? 0 : Number(t.doneAt) || 0,
      media: taskKinds(t),
    });
  });
  out.sort(function (a, b) { return a.state === b.state ? a.at - b.at : a.state === 'open' ? -1 : 1; });
  return { tasks: out.slice(0, 40), supervisors: sups.length };
}

function supTaskDone(req) {
  supLogin(req.token);
  var ps = people();
  var t = staffTask(req.id);
  var wid = staffWorker(t);
  if (!wid || supervisors(ps).indexOf(wid) < 0) throw new Error('not-yours');
  if (t.status === 'done') return { done: true };
  var now = Date.now();
  var st = t.staff || {};
  var next = {};
  for (var k in st) next[k] = st[k];
  next.doneAt = now;
  next.doneBy = wid;
  next.doneIn = 'production';
  var timer = t.timer || {};
  ownPatch(TASK_LIST + '/' + t.id, { status: 'done', doneAt: now, doneMins: Math.round(Number(timer.mins) || 0), timer: { start: 0, mins: 0 }, staff: next });
  try {
    syncStaff(now);
  } catch (e) {
    // his job card catches up at the next 15-minute run
  }
  return { done: true };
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

// ---- Photos, videos and voice notes on My Tasks tasks (version 42) ----
//
// Photos and voice notes are small and kept in Firebase (mytasks/{list}/media/{id}). A video is too
// big for that: the app sends it here and it is kept in this Gmail's Drive (Tashi files › My Tasks ›
// Videos); its Firebase media record keeps the file's id. A video is opened only for a login that
// Firebase lets read that record, so the safety rules decide who sees it, as for the photos.
// Factory staff never log in: a worker opens the photos, videos and voice notes of a task given to
// him (his job card), a supervisor's Production app those of the tasks given to the supervisors.

var VIDEO_BYTES = 20 * 1024 * 1024;
var TASK_KINDS = { photo: 1, video: 1, voice: 1 };

// The kinds of a task's photos, videos and voice notes, in their order (what the apps show).
function taskShown(t) {
  return (t.media || []).filter(function (m) { return m && TASK_KINDS[m.kind] && RID.test(String(m.id || '')); });
}
function taskKinds(t) {
  return taskShown(t).map(function (m) { return m.kind; }).slice(0, 12);
}

function taskVideoPut(req) {
  var sp = taskSpace(req.token);
  var mime = String(req.mime || '').toLowerCase().split(';')[0];
  if (!/^video\\/[a-z0-9.+-]{2,30}$/.test(mime)) throw new Error('bad-type');
  var bytes = Utilities.base64Decode(String(req.data || ''));
  if (!bytes.length || bytes.length > VIDEO_BYTES) throw new Error('bad-size');
  var ext = mime.indexOf('mp4') >= 0 ? '.mp4' : mime.indexOf('quicktime') >= 0 ? '.mov' : mime.indexOf('webm') >= 0 ? '.webm' : '';
  var file = folderFor(['My Tasks', 'Videos']).createFile(Utilities.newBlob(bytes, mime, cleanName(istDate(0) + ' video ' + newId().slice(0, 6)) + ext));
  file.setDescription('tashi:mytasks/' + sp);
  return { id: file.getId(), size: bytes.length };
}

function taskVideoFile(id) {
  var file;
  try {
    file = DriveApp.getFileById(String(id || ''));
  } catch (x) {
    throw new Error('not-found');
  }
  if (String(file.getDescription() || '').indexOf('tashi:mytasks/') !== 0 || file.isTrashed && file.isTrashed()) throw new Error('not-found');
  return file;
}

// A video for a family login: its media record (its own list's or a shared task's) must be one
// Firebase lets this login read, and must point to this file.
function taskVideoGet(req) {
  var sp = taskSpace(req.token);
  var mid = String(req.mid || '');
  if (!RID.test(mid)) throw new Error('bad-id');
  var d = readDoc((req.shared ? 'mytasks/_shared/media/' : 'mytasks/' + sp + '/media/') + mid, req.token);
  if (!d || d.kind !== 'video' || !d.drive || d.drive !== req.id) throw new Error('not-found');
  var blob = taskVideoFile(d.drive).getBlob();
  return { mime: blob.getContentType() || String(d.mime || 'video/mp4'), data: Utilities.base64Encode(blob.getBytes()) };
}

// To the bin: only this login's own video, once no media record (its own or a shared copy) keeps it.
function taskVideoBin(req) {
  var sp = taskSpace(req.token);
  var mid = String(req.mid || '');
  if (!RID.test(mid)) throw new Error('bad-id');
  var mine = ownRead('mytasks/' + sp + '/media/' + mid);
  var shared = ownRead('mytasks/_shared/media/' + mid);
  if ((mine && mine.drive === req.id) || (shared && shared.drive === req.id)) throw new Error('in-use');
  var file = taskVideoFile(req.id);
  if (file.getDescription() !== 'tashi:mytasks/' + sp) throw new Error('not-ours');
  file.setTrashed(true);
  return { binned: true };
}

// The n-th photo, video or voice note of one of the master's tasks.
function taskMediaOut(t, n) {
  var m = taskShown(t)[Number(n)];
  if (!m) throw new Error('not-found');
  var d = ownRead('mytasks/me/media/' + m.id);
  if (!d || d.kind !== m.kind) throw new Error('not-found');
  if (d.kind === 'video') {
    var f = taskVideoFile(d.drive);
    if (f.getDescription() !== 'tashi:mytasks/me') throw new Error('not-found');
    var b = f.getBlob();
    return { kind: 'video', mime: b.getContentType() || String(d.mime || 'video/mp4'), data: Utilities.base64Encode(b.getBytes()) };
  }
  var data = String(d.data || '');
  var hit = /^data:([a-z0-9.+\\/-]{3,40})(;[^,]*)?;base64,/i.exec(data);
  if (!hit) throw new Error('not-found');
  return { kind: d.kind, mime: hit[1], data: data.slice(hit[0].length) };
}

// A worker's job card: only the tasks given to him.
function staffTaskMedia(req) {
  var w = whoIs(req.card, people());
  var t = staffTask(req.id);
  if (staffWorker(t) !== w.id) throw new Error('not-yours');
  return taskMediaOut(t, req.n);
}

// The Production app's Today: only the tasks given to a supervisor, for a login that sees the day sheets.
function supTaskMedia(req) {
  supLogin(req.token);
  var t = staffTask(req.id);
  var wid = staffWorker(t);
  if (!wid || supervisors(people()).indexOf(wid) < 0) throw new Error('not-yours');
  return taskMediaOut(t, req.n);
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

// ---- WhatsApp (version 32) ----
//
// The factory's own WhatsApp number, on Meta's WhatsApp Cloud API. Nothing is sent until the master
// (P&L › Setup › WhatsApp) has: connected the number, turned sending on, and ticked "I approve" on
// that one feature. Each person gets messages only after they send "Hi" to the number once (their
// yes); STOP takes them off. Meta's key (the access token) is kept only here, in this script's
// settings, never in the apps or in Firebase.
//
// Inside 24 hours of a person's last message the script sends plain text (free up to 1,000 a month);
// outside it, only a template that Meta has approved goes. Meta has no Odia templates, so Odia
// readers get the Hindi template outside the 24 hours, and Odia text inside them.

var WA_API = 'https://graph.facebook.com/v24.0/';
var WA_WINDOW = 23.5 * HOUR;
var WA_CAP = 200; // messages a day at most, so a mistake can't send hundreds
var WA_LOG = 60;
var WA_DAILY_FN = 'waDaily';
var WA_ROLES = { owner: 1, supervisor: 1, repair: 1, office: 1, warper: 1 };
var WA_LANGS = { en: 1, hi: 1, or: 1 };
var WA_PEOPLE_MAX = 40;
var WA_BD_FIRST = 10 * 60 * 1000; // a breakdown nobody started in 10 minutes: WhatsApp to the repair people
var WA_BD_SUP = 30 * 60 * 1000; // in 30 minutes: to the supervisors too

// Each feature, its words (en/hi templates for Meta; or for plain text), and who gets it.
// {{1}}… are filled in when it is sent.
var WA_FEATURES = [
  {
    id: 'breakdown', name: 'Breakdown backup', who: 'Repair people, then supervisors',
    what: 'A breakdown nobody has started in 10 minutes goes to the repair people on WhatsApp; after 30 minutes to the supervisors too. The Job card app keeps ringing as now.',
    // Version 48 (owner, 23 Dec 2026): the message ends with the facts, no line on what to do; a
    // version with the worker's photo on top too. The first ones go until Meta approves these.
    template: 'tashi_breakdown_v2', oldTemplate: 'tashi_breakdown', photoTemplate: 'tashi_breakdown_photo', videoTemplate: 'tashi_breakdown_video', example: ['M5', 'Jacquard', 'Ramesh', '10:40 AM'],
    words: {
      en: 'Loom {{1}}: {{2}} breakdown. {{3}} reported it at {{4}} on the Job card app.',
      hi: 'लूम {{1}}: {{2}} ब्रेकडाउन। {{3}} ने {{4}} बजे जॉब कार्ड ऐप पर बताया।',
      or: 'ଲୁମ୍ {{1}}: {{2}} ବ୍ରେକଡାଉନ୍। {{3}} {{4}}ରେ ଜବ କାର୍ଡ ଆପରେ ଜଣାଇଲେ।',
    },
  },
  {
    id: 'repairs', name: 'Masters answer on WhatsApp', who: 'Repair masters',
    what: 'The breakdown message to the masters comes with three buttons. Repaired: one tap, no photo; the worker checks it as today. Need a part: the master must send a photo of the part, which goes to the supervisors, and the breakdown waits for the part. Not mine: it goes to the back-up master and the supervisors. Masters ticked "No Job card app" get it at once, the others after 10 minutes.',
    template: 'tashi_breakdown_btn_v2', oldTemplate: 'tashi_breakdown_btn', photoTemplate: 'tashi_breakdown_btn_photo', videoTemplate: 'tashi_breakdown_btn_video', buttons: true, example: ['M5', 'Jacquard', 'Ramesh', '10:40 AM'],
    words: {
      en: 'Loom {{1}}: {{2}} breakdown. {{3}} reported it at {{4}} on the Job card app.',
      hi: 'लूम {{1}}: {{2}} ब्रेकडाउन। {{3}} ने {{4}} बजे जॉब कार्ड ऐप पर बताया।',
      or: 'ଲୁମ୍ {{1}}: {{2}} ବ୍ରେକଡାଉନ୍। {{3}} {{4}}ରେ ଜବ କାର୍ଡ ଆପରେ ଜଣାଇଲେ।',
    },
  },
  {
    id: 'part', name: 'Part photo to supervisors', who: 'Supervisors',
    what: 'When a master taps Need a part and sends the photo, the supervisors get it on WhatsApp (the photo itself if they wrote to the number in the last day, else this message), and the photo is in the Job card app.',
    template: 'tashi_part', example: ['M5', 'Jacquard', 'Ramesh'],
    words: {
      en: 'Loom {{1}}: {{2}} is waiting for a part, from {{3}}. The photo of the part is in the Job card app.',
      hi: 'लूम {{1}}: {{2}} पार्ट के इंतज़ार में है, {{3}} ने बताया। पार्ट की फोटो Job card ऐप में है।',
      or: 'ଲୁମ୍ {{1}}: {{2}} ପାର୍ଟ ପାଇଁ ଅପେକ୍ଷା କରୁଛି, {{3}} ଜଣାଇଲେ। ପାର୍ଟର ଫଟୋ Job card ଆପରେ ଅଛି।',
    },
  },
  {
    id: 'beran', name: 'Beam beran alert', who: 'Office and supervisors',
    what: 'When a worker sends Beam beran, the office and the supervisors get a WhatsApp too, as well as the phone notification.',
    template: 'tashi_beam_beran', example: ['M5', 'Gada beam', 'Ramesh'],
    words: {
      en: 'Beam beran on loom {{1}} ({{2}}), sent by {{3}}. Please check it in the Production app.',
      hi: 'लूम {{1}} पर बीम बेरन ({{2}}), {{3}} ने भेजा। कृपया प्रोडक्शन ऐप में जाँच करें।',
      or: 'ଲୁମ୍ {{1}} ରେ ବିମ୍ ବେରନ୍ ({{2}}), {{3}} ପଠାଇଲେ। ଦୟାକରି ପ୍ରଡକ୍ସନ ଆପରେ ଯାଞ୍ଚ କରନ୍ତୁ।',
    },
  },
  {
    id: 'daily', name: 'Your 8 PM summary', who: 'Owner',
    what: 'At 8 PM: breakdowns still open, beams beran waiting, and what else needs a look today. If you messaged the number in the last day, the full list comes; otherwise the short version, and "status" brings the rest.',
    // Version 44: new names and plain report words, so Meta files them as Utility (it kept the
    // first ones, with "Reply to this message…", as Marketing).
    template: 'tashi_daily_report', example: ['21 Dec', '2', '1', '3'],
    words: {
      en: 'Factory report for {{1}}: {{2}} breakdowns open, {{3}} beams beran waiting, {{4}} other items open.',
      hi: 'फैक्ट्री रिपोर्ट, {{1}}: {{2}} खराबी खुली, {{3}} बीम बेरन बाकी, {{4}} और काम बाकी।',
      or: 'ଫ୍ୟାକ୍ଟ୍ରି ରିପୋର୍ଟ, {{1}}: {{2}} ଖରାପ ଖୋଲା, {{3}} ବିମ୍ ବେରନ୍ ବାକି, {{4}} ଅନ୍ୟ କାମ ବାକି।',
    },
  },
  {
    id: 'weekly', name: 'Saturday meters report', who: 'Supervisors',
    what: 'On Saturday at 8 PM the supervisors get the week\\'s meters against the week before. No money in it.',
    template: 'tashi_weekly_report', example: ['12 to 18 Dec', '4,250 m'],
    words: {
      en: 'Production report for week {{1}}: {{2}} woven.',
      hi: 'सप्ताह {{1}} की प्रोडक्शन रिपोर्ट: {{2}} बुनाई हुई।',
      or: 'ସପ୍ତାହ {{1}} ର ପ୍ରଡକ୍ସନ ରିପୋର୍ଟ: {{2}} ବୁଣା ହେଲା।',
    },
  },
  {
    // Version 52 (owner, 31 Dec 2026): the warper (an outside unit, no app) is told which beams are
    // needed soon, from the beran forecast, once a day at 8 PM: only beams newly under the days limit
    // he set (P&L › Setup › WhatsApp, 5 to start), grouped by beam quality.
    id: 'warper', name: 'Beams needed, to the warper', who: 'Warper',
    what: 'At 8 PM, when a beam has fewer days left than your limit, the warper gets one WhatsApp with the beams needed, by beam quality. Each beam is told once. Add him in People with the role Warper; he sends Hi to the factory number once.',
    template: 'tashi_beams_needed', example: ['Kota zari: 2 beams in 4 days; Banarasi: 1 beam in 5 days'],
    words: {
      en: 'Hello, Tashi Creation needs these beams soon: {{1}}. Please plan the warping and reply OK once started.',
      hi: 'नमस्ते, ताशी क्रिएशन को ये बीम जल्दी चाहिए: {{1}}। कृपया वार्पिंग की योजना बनाएँ और शुरू होने पर OK लिखें।',
      or: 'ନମସ୍କାର, ତାଶୀ କ୍ରିଏସନ୍‌କୁ ଏହି ବିମ୍ ଶୀଘ୍ର ଦରକାର: {{1}}। ଦୟାକରି ୱାର୍ପିଂ ଯୋଜନା କରନ୍ତୁ ଓ ଆରମ୍ଭ ହେଲେ OK ଲେଖନ୍ତୁ।',
    },
  },
  {
    id: 'ask', name: 'Ask by WhatsApp', who: 'Owner, supervisors, office',
    what: 'Send "status" for open breakdowns and beams beran, "m5" for loom M5, "help" for the list. Answers come at once, free, as plain text.',
    template: '', example: [],
    words: { en: 'Send status, m5 or help.', hi: 'status, m5 या help भेजें।', or: 'status, m5 କିମ୍ବା help ପଠାନ୍ତୁ।' },
  },
];

var WA_WELCOME = {
  en: 'Thank you. Tashi Creation will send you work alerts here. Send STOP to stop them.',
  hi: 'धन्यवाद। ताशी क्रिएशन आपको काम की सूचनाएँ यहाँ भेजेगा। बंद करने के लिए STOP भेजें।',
  or: 'ଧନ୍ୟବାଦ। ତାଶୀ କ୍ରିଏସନ୍ ଆପଣଙ୍କୁ କାମ ସୂଚନା ଏଠାରେ ପଠାଇବ। ବନ୍ଦ କରିବାକୁ STOP ପଠାନ୍ତୁ।',
};
var WA_BYE = {
  en: 'Stopped. Tashi Creation will not send you messages here. Send Hi to start again.',
  hi: 'बंद कर दिया। ताशी क्रिएशन अब यहाँ संदेश नहीं भेजेगा। फिर से शुरू करने के लिए Hi भेजें।',
  or: 'ବନ୍ଦ ହେଲା। ତାଶୀ କ୍ରିଏସନ୍ ଆଉ ଏଠାରେ ମେସେଜ ପଠାଇବ ନାହିଁ। ପୁଣି ଆରମ୍ଭ କରିବାକୁ Hi ପଠାନ୍ତୁ।',
};
// The masters' three buttons (version 34): what each says, by language; the tap comes back as bd:<id>:<act>.
var WA_BD_ACTS = ['done', 'part', 'pass'];
var WA_BD_BUTTONS = {
  en: ['Repaired', 'Need a part', 'Not mine'],
  hi: ['ठीक हो गया', 'पार्ट चाहिए', 'मेरा नहीं'],
  or: ['ଠିକ୍ ହେଲା', 'ପାର୍ଟ ଦରକାର', 'ମୋର ନୁହେଁ'],
};
var WA_BD_SAY = {
  en: { done: '✅ {{1}} is marked repaired. The worker will check it.', part: 'Send a photo of the part needed for {{1}}.', partOk: 'Thank you. {{1}} now waits for the part, and the supervisor has the photo.', pass: 'Sent to the master and the supervisor.', passSup: 'Sent to the supervisor.', closed: '{{1}} is no longer open.', notYours: 'You can\\'t act on this breakdown.', noWorker: 'This number is not linked to a worker in the app.', photoFirst: 'Tap Need a part on the breakdown message first.', photoOf: 'Photo of the breakdown on {{1}}.', videoOf: 'Video of the breakdown on {{1}}.' },
  hi: { done: '✅ {{1}} ठीक हुआ मान लिया गया। वर्कर इसे जाँचेगा।', part: '{{1}} के लिए जो पार्ट चाहिए, उसकी फोटो भेजें।', partOk: 'धन्यवाद। {{1}} अब पार्ट के इंतज़ार में है, सुपरवाइज़र को फोटो मिल गई।', pass: 'मास्टर और सुपरवाइज़र को भेज दिया।', passSup: 'सुपरवाइज़र को भेज दिया।', closed: '{{1}} अब खुला नहीं है।', notYours: 'आप इस ब्रेकडाउन पर काम नहीं कर सकते।', noWorker: 'यह नंबर ऐप में किसी वर्कर से जुड़ा नहीं है।', photoFirst: 'पहले ब्रेकडाउन मैसेज पर "पार्ट चाहिए" दबाएँ।', photoOf: '{{1}} के ब्रेकडाउन की फोटो।', videoOf: '{{1}} के ब्रेकडाउन का वीडियो।' },
  or: { done: '✅ {{1}} ଠିକ୍ ହେଲା ବୋଲି ଲେଖାଗଲା। କର୍ମଚାରୀ ଏହାକୁ ଯାଞ୍ଚ କରିବେ।', part: '{{1}} ପାଇଁ ଦରକାରୀ ପାର୍ଟର ଫଟୋ ପଠାନ୍ତୁ।', partOk: 'ଧନ୍ୟବାଦ। {{1}} ଏବେ ପାର୍ଟ ପାଇଁ ଅପେକ୍ଷା କରୁଛି, ସୁପରଭାଇଜରଙ୍କୁ ଫଟୋ ମିଳିଗଲା।', pass: 'ମାଷ୍ଟର ଓ ସୁପରଭାଇଜରଙ୍କୁ ପଠାଗଲା।', passSup: 'ସୁପରଭାଇଜରଙ୍କୁ ପଠାଗଲା।', closed: '{{1}} ଆଉ ଖୋଲା ନାହିଁ।', notYours: 'ଆପଣ ଏହି ବ୍ରେକଡାଉନରେ କାମ କରିପାରିବେ ନାହିଁ।', noWorker: 'ଏହି ନମ୍ବର ଆପରେ କୌଣସି କର୍ମଚାରୀ ସହ ଯୋଡ଼ା ନାହିଁ।', photoFirst: 'ପ୍ରଥମେ ବ୍ରେକଡାଉନ ମେସେଜରେ "ପାର୍ଟ ଦରକାର" ଦବାନ୍ତୁ।', photoOf: '{{1}} ବ୍ରେକଡାଉନର ଫଟୋ।', videoOf: '{{1}} ବ୍ରେକଡାଉନର ଭିଡିଓ।' },
};
var WA_PART_WAIT = 2 * 3600 * 1000; // a part photo counts for 2 hours after the tap

var WA_YES = /^(hi|hii|hello|hey|start|yes|ok|okay|haan|ha|han|हाँ|हां|हा|नमस्ते|ହଁ|ନମସ୍କାର)[\\s.!]*$/i;
var WA_STOP = /^(stop|बंद|ବନ୍ଦ|unsubscribe)[\\s.!]*$/i;

function waFeature(id) {
  for (var i = 0; i < WA_FEATURES.length; i++) if (WA_FEATURES[i].id === id) return WA_FEATURES[i];
  return null;
}

function waGet(key, empty) {
  try {
    var v = PropertiesService.getScriptProperties().getProperty(key);
    return v ? JSON.parse(v) : empty;
  } catch (e) {
    return empty;
  }
}

function waPut(key, v) {
  PropertiesService.getScriptProperties().setProperty(key, JSON.stringify(v));
}

function waCfg() {
  var c = waGet('wa:cfg', {});
  if (!c.hook) {
    c.hook = sha256hex('wa-hook:' + newId() + Date.now()).slice(0, 32);
    c.verify = sha256hex('wa-verify:' + newId() + Date.now()).slice(0, 24);
    waPut('wa:cfg', c);
  }
  c.approved = c.approved || {};
  return c;
}

function waToken() {
  return PropertiesService.getScriptProperties().getProperty('wa:token') || '';
}

function waPeople() {
  return waGet('wa:people', []);
}

// 10 digits: an Indian mobile, so 91 goes in front. Otherwise the full number with its country code.
function waPhone(s) {
  var d = String(s || '').replace(/[^0-9]/g, '');
  if (d.length === 10) d = '91' + d;
  if (d.length === 12 && d.indexOf('0') === 0) d = d.slice(1);
  return /^[1-9][0-9]{9,14}$/.test(d) ? d : '';
}

function waFill(text, params) {
  return String(text).replace(/\\{\\{(\\d)\\}\\}/g, function (m, n) { return params[Number(n) - 1] === undefined ? m : String(params[Number(n) - 1]); });
}

function waClean(s) {
  // Meta refuses a template value with line breaks, tabs or more than 4 spaces in a row.
  return String(s === undefined || s === null ? '' : s).replace(/[\\r\\n\\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 120) || '-';
}

function waCall(method, path, body) {
  var token = waToken();
  if (!token) throw new Error('wa-not-connected');
  var opts = { method: method, headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true };
  if (body) {
    opts.contentType = 'application/json';
    opts.payload = JSON.stringify(body);
  }
  var r = UrlFetchApp.fetch(WA_API + path, opts);
  var j = {};
  try {
    j = JSON.parse(r.getContentText() || '{}');
  } catch (e) {
    j = {};
  }
  return { code: r.getResponseCode(), json: j };
}

function waToday() {
  return istDate(0);
}

function waCountToday() {
  var c = waGet('wa:count', {});
  return c.date === waToday() ? c.n || 0 : 0;
}

function waCountAdd() {
  var d = waToday();
  var c = waGet('wa:count', {});
  waPut('wa:count', { date: d, n: (c.date === d ? c.n || 0 : 0) + 1 });
}

function waLogAdd(e) {
  var list = waGet('wa:log', []);
  list.unshift(e);
  waPut('wa:log', list.slice(0, WA_LOG));
}

function waLogStatus(msgId, status, err) {
  var list = waGet('wa:log', []);
  var hit = false;
  list.forEach(function (e) {
    if (e.msg === msgId) {
      e.status = status;
      if (err) e.err = err;
      hit = true;
    }
  });
  if (hit) waPut('wa:log', list);
}

function waOpen(p, now) {
  return !!(p.lastIn && (now || Date.now()) - p.lastIn < WA_WINDOW);
}

// Sends one feature's message to one person, when everything allows it. Returns what happened.
function waDeliver(p, featureId, params, fullText, opts) {
  opts = opts || {};
  var c = waCfg();
  var f = waFeature(featureId);
  var now = Date.now();
  var why = '';
  // A reply to Hi or STOP goes whenever the number is connected; everything else waits for the
  // master's switch and that feature's approval (a test only needs the connection).
  var free = opts.test || opts.consent;
  if (!f) why = 'bad-feature';
  else if (!waToken() || !c.phoneId) why = 'not-connected';
  else if (!free && !c.on) why = 'sending-off';
  else if (!free && !c.approved[featureId]) why = 'not-approved';
  else if (!opts.reply && p.consent !== 'yes') why = 'no-yes-from-them';
  else if (waCountToday() >= WA_CAP) why = 'daily-limit';
  if (why) return { sent: false, why: why };
  var lang = WA_LANGS[p.lang] ? p.lang : 'en';
  var to = waPhone(p.phone);
  var body;
  var payloads = f.buttons && opts.payloads ? opts.payloads : null;
  if (opts.audioId && !opts.reply && !waOpen(p, now)) return { sent: false, why: 'needs-their-message-first' };
  if (opts.reply || waOpen(p, now)) {
    var text = String(fullText || waFill(f.words[lang] || f.words.en, params)).slice(0, 4000);
    if (opts.audioId) {
      // Version 46: a voice note goes as its own message, only inside the 24 hours.
      body = { messaging_product: 'whatsapp', to: to, type: 'audio', audio: { id: opts.audioId } };
    } else if (payloads) {
      body = {
        messaging_product: 'whatsapp', to: to, type: 'interactive',
        interactive: { type: 'button', body: { text: text.slice(0, 1024) }, action: { buttons: payloads.map(function (id, i) { return { type: 'reply', reply: { id: id, title: (WA_BD_BUTTONS[lang] || WA_BD_BUTTONS.en)[i].slice(0, 20) } }; }) } },
      };
      // Version 44: the worker's breakdown photo on top of the buttons; version 49: or his video.
      if (opts.videoId) body.interactive.header = { type: 'video', video: { id: opts.videoId } };
      else if (opts.imageId) body.interactive.header = { type: 'image', image: { id: opts.imageId } };
    } else if (opts.videoId) {
      body = { messaging_product: 'whatsapp', to: to, type: 'video', video: { id: opts.videoId, caption: text.slice(0, 1024) } };
    } else if (opts.imageId) {
      body = { messaging_product: 'whatsapp', to: to, type: 'image', image: { id: opts.imageId, caption: text.slice(0, 1024) } };
    } else body = { messaging_product: 'whatsapp', to: to, type: 'text', text: { body: text } };
  } else if (f.template) {
    var tl = lang === 'en' ? 'en' : 'hi';
    var tname = f.template;
    var comps = [{ type: 'body', parameters: params.map(function (v) { return { type: 'text', text: waClean(v) }; }) }];
    // Version 48: the photo version once Meta approves it; the first version until the new one is.
    // Version 49: the video version first, when there is a video.
    if (opts.videoId && f.videoTemplate && waTplOk(f.videoTemplate, tl)) {
      tname = f.videoTemplate;
      comps.unshift({ type: 'header', parameters: [{ type: 'video', video: { id: opts.videoId } }] });
    } else if (opts.imageId && f.photoTemplate && waTplOk(f.photoTemplate, tl)) {
      tname = f.photoTemplate;
      comps.unshift({ type: 'header', parameters: [{ type: 'image', image: { id: opts.imageId } }] });
    } else if (f.oldTemplate && !waTplOk(f.template, tl)) tname = f.oldTemplate;
    if (payloads) payloads.forEach(function (id, i) { comps.push({ type: 'button', sub_type: 'quick_reply', index: String(i), parameters: [{ type: 'payload', payload: id }] }); });
    body = {
      messaging_product: 'whatsapp', to: to, type: 'template',
      template: { name: tname, language: { code: tl }, components: comps },
    };
  } else return { sent: false, why: 'needs-their-message-first' };
  var r = waCall('post', c.phoneId + '/messages', body);
  var msg = r.json.messages && r.json.messages[0] ? r.json.messages[0].id : '';
  var err = r.code === 200 ? '' : String((r.json.error && (r.json.error.error_user_msg || r.json.error.message)) || 'error ' + r.code).slice(0, 160);
  waCountAdd();
  waLogAdd({ at: now, feature: featureId, to: p.name || '', kind: body.type, status: r.code === 200 ? 'sent' : 'failed', msg: msg, err: err, test: !!opts.test });
  // What went on top of the message (version 49), so the rest follows as its own messages.
  var top = '';
  var hdr = body.type === 'interactive' ? body.interactive.header : body.type === 'template' ? (body.template.components[0].type === 'header' ? body.template.components[0].parameters[0] : null) : null;
  if (body.type === 'video' || (hdr && hdr.type === 'video')) top = 'video';
  else if (body.type === 'image' || (hdr && hdr.type === 'image')) top = 'image';
  return { sent: r.code === 200, why: err, top: top };
}

function waSendTo(list, featureId, params, fullText, opts) {
  var n = 0;
  list.forEach(function (p) {
    try {
      if (waDeliver(p, featureId, params, typeof fullText === 'function' ? fullText(p) : fullText, opts).sent) n++;
    } catch (e) {
      // one failed person doesn't stop the rest
    }
  });
  return n;
}

function waByRole(roles) {
  return waPeople().filter(function (p) { return roles.indexOf(p.role) >= 0; });
}

function waByWorker(ids) {
  return waPeople().filter(function (p) { return p.workerId && ids.indexOf(p.workerId) >= 0; });
}

function waReady(featureId) {
  var c = waGet('wa:cfg', {});
  return !!(c.on && c.phoneId && (c.approved || {})[featureId] && waToken());
}

// ---- The features ----

// Called by the 15-minute timer with the board: breakdowns nobody started.
function waBreakdowns(now, b, getPeople) {
  var plain = waReady('breakdown');
  var btns = waReady('repairs');
  if (!plain && !btns) return 0;
  var ps = null;
  var done = waGet('wa:bd', {});
  var openIds = {};
  var n = 0;
  b.open.forEach(function (s) {
    openIds[s.id] = 1;
    if (s.state !== 'open' || s.startedAt || s.waitingAt) return;
    var age = now - s.at;
    var mark = done[s.id] || {};
    var when = clockText(s.at);
    var params = [s.machineName || 'Loom', s.typeName || '', s.reporter || '', when];
    if (btns) {
      // Masters answer with buttons (version 34): those with no Job card app hear at once.
      mark.to = mark.to || {};
      var masters = waPeople().filter(function (p) { return p.role === 'repair' && p.workerId && !mark.to[p.id] && (p.noApp || age >= WA_BD_FIRST); });
      if (masters.length) {
        ps = ps || getPeople();
        var mine = repairers(ps, s.type, s.reporterId, 'first').concat(backupPeople(ps, s.type, s.reporterId));
        masters.filter(function (p) { return mine.indexOf(p.workerId) >= 0; }).forEach(function (p) {
          mark.to[p.id] = now;
          if (waBdSend(p, 'repairs', params, s, mark, now, { payloads: waBdPayloads(s.id) })) n++;
        });
      }
      mark.first = mark.first || (age >= WA_BD_FIRST ? now : 0);
    } else if (age >= WA_BD_FIRST && !mark.first) {
      ps = ps || getPeople();
      var ids = repairers(ps, s.type, s.reporterId, 'first').concat(backupPeople(ps, s.type, s.reporterId));
      var reps = waByWorker(ids).filter(function (p) { return p.role === 'repair'; });
      reps.forEach(function (p) { if (waBdSend(p, 'breakdown', params, s, mark, now, {})) n++; });
      mark.first = now;
    }
    if (plain && age >= WA_BD_SUP && !mark.sup) {
      var sups = waByRole(['supervisor']);
      sups.forEach(function (p) { if (waBdSend(p, 'breakdown', params, s, mark, now, {})) n++; });
      mark.sup = now;
    }
    done[s.id] = mark;
  });
  for (var id in done) if (!openIds[id]) delete done[id];
  waPut('wa:bd', done);
  return n;
}

// Which messages Meta has approved, read again every 3 hours (version 48).
function waTplOk(name, lang) {
  var t = waGet('wa:tpl', {});
  if (!t.at || Date.now() - t.at > 3 * 3600 * 1000) {
    try {
      var c = waCfg();
      if (c.wabaId && waToken()) {
        var r = waCall('get', c.wabaId + '/message_templates?fields=name,status,language&limit=100');
        if (r.code === 200) t = waTplStore(r.json.data || []);
      }
    } catch (e) {
      // keep what we had
    }
  }
  return !!(t.ok || {})[name + ':' + lang];
}

function waTplStore(list) {
  var t = { at: Date.now(), ok: {} };
  list.forEach(function (x) {
    if (x.status === 'APPROVED') t.ok[x.name + ':' + x.language] = 1;
  });
  waPut('wa:tpl', t);
  return t;
}

// Whether a person's breakdown message can carry the photo: inside the 24 hours, or with the
// approved photo version (version 48).
function waBdWants(p, featureId, now, which) {
  if (waOpen(p, now)) return true;
  var f = waFeature(featureId);
  var name = f && (which === 'video' ? f.videoTemplate : f.photoTemplate);
  return !!(name && waTplOk(name, p.lang === 'en' ? 'en' : 'hi'));
}

// One breakdown message to one person (version 49): the video on top if there is one and it can
// go, else the photo; inside the 24 hours the rest follows as its own messages.
function waBdSend(p, featureId, params, s, mark, now, extra) {
  var opts = {};
  for (var k in extra) opts[k] = extra[k];
  if (s.video && waBdWants(p, featureId, now, 'video')) opts.videoId = waBdVideo(s, mark);
  if (!opts.videoId && s.photo && waBdWants(p, featureId, now, 'photo')) opts.imageId = waBdImage(s, mark);
  var r = waDeliver(p, featureId, params, null, opts);
  if (!r.sent) return false;
  mark.top = mark.top || {};
  mark.top[p.id] = r.top || '';
  if (waOpen(p, now)) waBdMediaDone(p, s, mark, featureId, false);
  return true;
}

// The worker's breakdown video, sent to Meta once per breakdown (version 49). WhatsApp takes MP4
// up to 16 MB; the phone's camera records MP4.
function waBdVideo(s, mark) {
  if (!s.video) return '';
  if (typeof mark.vid === 'string') return mark.vid;
  var id = '';
  try {
    var path = 'salary/jacquard/breakdowns/' + s.id;
    var d = ownRead(path);
    if (d && d.video && d.video.id) {
      var blob = ourFile(d.video.id, path).getBlob();
      var mime = String(blob.getContentType() || d.video.mime || '').split(';')[0];
      if (/^video\\/(mp4|3gpp)$/.test(mime) && blob.getBytes().length <= 16 * 1024 * 1024) id = waUpload(blob.setContentType(mime));
    }
  } catch (e) {
    id = '';
  }
  mark.vid = id;
  return id;
}

// The worker's breakdown photo, sent to Meta once per breakdown (version 44). It goes only inside
// the 24 hours after a person last wrote: outside them the approved text-only template goes, until
// the owner asks for photo templates to be sent to Meta.
function waBdImage(s, mark) {
  if (!s.photo) return '';
  if (typeof mark.img === 'string') return mark.img;
  var img = '';
  try {
    var path = 'salary/jacquard/breakdowns/' + s.id;
    var d = ownRead(path);
    if (d && d.photo && d.photo.id) img = waUpload(ourFile(d.photo.id, path).getBlob());
  } catch (e) {
    img = '';
  }
  mark.img = img;
  return img;
}

// The worker's voice note, made into a file WhatsApp plays (the app records WebM; WhatsApp takes
// Ogg Opus), sent to Meta once per breakdown (version 46).
function waBdAudio(s, mark) {
  if (!s.audio) return '';
  if (typeof mark.aud === 'string') return mark.aud;
  var id = '';
  try {
    var path = 'salary/jacquard/breakdowns/' + s.id;
    var d = ownRead(path);
    if (d && d.audio && d.audio.id) {
      var blob = ourFile(d.audio.id, path).getBlob();
      var mime = String(blob.getContentType() || d.audio.mime || '').split(';')[0];
      if (/webm/.test(mime)) {
        var u = blob.getBytes().map(function (b) { return b & 255; });
        var o = webmToOgg(u).map(function (b) { return b > 127 ? b - 256 : b; });
        blob = Utilities.newBlob(o, 'audio/ogg', 'voice.ogg');
      }
      if (/^audio\\/(ogg|mp4|mpeg|aac|amr)$/.test(String(blob.getContentType() || ''))) id = waUpload(blob);
    }
  } catch (e) {
    id = '';
  }
  mark.aud = id;
  return id;
}

// After the message, inside the 24 hours: what didn't go on top of it (the photo, the video) and
// the voice note, each as its own message, once per person (a master who answers later gets what
// he missed). catchUp: he just wrote to the number.
function waBdMediaDone(p, s, mark, featureId, catchUp) {
  mark.media = mark.media || {};
  if (mark.media[p.id]) return;
  mark.media[p.id] = Date.now();
  var top = (mark.top || {})[p.id] || '';
  var loom = (s.machineName || 'Loom') + ' ' + (s.typeName || '');
  if (s.video && top !== 'video') {
    var vid = waBdVideo(s, mark);
    if (vid) waDeliver(p, featureId, [], waBdSay(p, 'videoOf', loom), { videoId: vid, reply: true });
  }
  if (s.photo && top !== 'image') {
    var img = waBdImage(s, mark);
    if (img) waDeliver(p, featureId, [], waBdSay(p, 'photoOf', loom), { imageId: img, reply: true });
  }
  var aud = waBdAudio(s, mark);
  if (aud) waDeliver(p, featureId, [], '', { audioId: aud, reply: !!catchUp });
}

// A master writes to the number: the photo and voice note of breakdowns he got outside the
// 24 hours (text only) follow now that the 24 hours are open (version 46).
function waBdCatchUp(p) {
  if (!waReady('repairs')) return;
  var done = waGet('wa:bd', {});
  var b = readBoard();
  var changed = false;
  (b.open || []).forEach(function (s) {
    var mark = done[s.id];
    if (!mark || !mark.to || !mark.to[p.id] || (mark.media || {})[p.id] || s.state !== 'open') return;
    if (!s.photo && !s.audio && !s.video) return;
    waBdMediaDone(p, s, mark, 'repairs', true);
    changed = true;
  });
  if (changed) waPut('wa:bd', done);
}

// ---- WebM (Opus) to Ogg (Opus): the voice notes the app records, made playable on WhatsApp.
// Bytes as numbers 0..255 in and out (version 46). ----
function webmToOgg(u) {
  var pos = 0;
  var packets = [];
  var head = null;
  var channels = 1;
  function vint(keep) {
    var b = u[pos];
    var len = 1;
    var mask = 0x80;
    while (len <= 8 && !(b & mask)) {
      len++;
      mask >>= 1;
    }
    if (len > 8) throw new Error('bad-webm');
    var v = keep ? b : b & (mask - 1);
    var allOnes = (b & (mask - 1)) === mask - 1;
    for (var i = 1; i < len; i++) {
      v = v * 256 + u[pos + i];
      if (u[pos + i] !== 255) allOnes = false;
    }
    pos += len;
    return { v: v, unknown: !keep && allOnes };
  }
  var MASTER = { 408125543: 1, 524531317: 1, 374648427: 1, 174: 1, 160: 1, 225: 1 };
  function walk(end) {
    while (pos < end && pos < u.length) {
      var id = vint(true).v;
      var sz = vint(false);
      var start = pos;
      var stop = sz.unknown ? end : Math.min(end, start + sz.v);
      if (MASTER[id]) {
        walk(stop);
        pos = stop;
        continue;
      }
      if (id === 0xA3 || id === 0xA1) {
        vint(false);
        if (u[pos + 2] & 0x06) throw new Error('laced-webm');
        packets.push(u.slice(pos + 3, stop));
      } else if (id === 0x63A2) head = u.slice(start, stop);
      else if (id === 0x9F) {
        var ch = 0;
        for (var k = start; k < stop; k++) ch = ch * 256 + u[k];
        channels = ch || 1;
      }
      pos = stop;
    }
  }
  walk(u.length);
  if (!packets.length) throw new Error('no-audio');
  if (!head || head.length < 19) head = [0x4F, 0x70, 0x75, 0x73, 0x48, 0x65, 0x61, 0x64, 1, channels, 0x38, 0x01, 0x80, 0xBB, 0, 0, 0, 0, 0];
  var tags = [0x4F, 0x70, 0x75, 0x73, 0x54, 0x61, 0x67, 0x73, 5, 0, 0, 0, 0x54, 0x61, 0x73, 0x68, 0x69, 0, 0, 0, 0];
  var serial = 0x7461736B;
  var seq = 0;
  var out = [];
  var gran = 0;
  function page(data, type, g) {
    var segs = [];
    var n = data.length;
    while (n >= 255) {
      segs.push(255);
      n -= 255;
    }
    segs.push(n);
    var h = [0x4F, 0x67, 0x67, 0x53, 0, type];
    var lo = g % 4294967296;
    var hi = Math.floor(g / 4294967296);
    var i;
    for (i = 0; i < 4; i++) h.push((lo >>> (8 * i)) & 255);
    for (i = 0; i < 4; i++) h.push((hi >>> (8 * i)) & 255);
    for (i = 0; i < 4; i++) h.push((serial >>> (8 * i)) & 255);
    for (i = 0; i < 4; i++) h.push((seq >>> (8 * i)) & 255);
    seq++;
    h.push(0, 0, 0, 0, segs.length);
    var pg = h.concat(segs);
    for (i = 0; i < data.length; i++) pg.push(data[i]);
    var crc = oggCrc(pg);
    for (i = 0; i < 4; i++) pg[22 + i] = (crc >>> (8 * i)) & 255;
    for (i = 0; i < pg.length; i++) out.push(pg[i]);
  }
  page(head, 2, 0);
  page(tags, 0, 0);
  packets.forEach(function (pk, i) {
    gran += opusSamples(pk);
    page(pk, i === packets.length - 1 ? 4 : 0, gran);
  });
  return out;
}

function opusSamples(pk) {
  if (!pk.length) return 0;
  var toc = pk[0];
  var cfg = toc >> 3;
  var ms = cfg < 12 ? [10, 20, 40, 60][cfg % 4] : cfg < 16 ? [10, 20][cfg % 2] : [2.5, 5, 10, 20][cfg % 4];
  var code = toc & 3;
  var frames = code === 0 ? 1 : code < 3 ? 2 : (pk[1] || 0) & 0x3F;
  return Math.round(frames * ms * 48);
}

var OGG_CRC = null;
function oggCrc(b) {
  if (!OGG_CRC) {
    OGG_CRC = [];
    for (var i = 0; i < 256; i++) {
      var r = i << 24;
      for (var j = 0; j < 8; j++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
      OGG_CRC.push(r >>> 0);
    }
  }
  var c = 0;
  for (var k = 0; k < b.length; k++) c = ((c << 8) ^ OGG_CRC[((c >>> 24) ^ b[k]) & 255]) >>> 0;
  return c;
}

function waBdPayloads(id) {
  return WA_BD_ACTS.map(function (a) { return 'bd:' + id + ':' + a; });
}

function waBdSay(p, key, loom) {
  var lang = WA_LANGS[p.lang] ? p.lang : 'en';
  return waFill((WA_BD_SAY[lang] || WA_BD_SAY.en)[key], [loom || '']);
}

// A master tapped a button on a breakdown message: act as his job card would (version 34).
function waBdTap(p, id, act) {
  if (!waReady('repairs') || !RID.test(id) || WA_BD_ACTS.indexOf(act) < 0) return '';
  var ps = people();
  var w = p.workerId ? ps.byId[p.workerId] : null;
  if (!w) return waBdSay(p, 'noWorker');
  var d;
  try {
    d = loadBd(id).d;
  } catch (e) {
    return waBdSay(p, 'closed', 'This breakdown');
  }
  var loom = (d.machineName || 'Loom') + ' ' + (d.typeName || '');
  if (!mayRepair(w, d.type)) return waBdSay(p, 'notYours');
  if (d.state !== 'open') return waBdSay(p, 'closed', loom);
  try {
    if (act === 'done') {
      bdRepairedBy(w, id, 'on WhatsApp', ps);
      return waBdSay(p, 'done', loom);
    }
    if (act === 'part') {
      var pend = waGet('wa:pend', {});
      pend[p.id] = { bd: id, at: Date.now() };
      waPut('wa:pend', pend);
      return waBdSay(p, 'part', loom);
    }
    var params = [d.machineName || 'Loom', d.typeName || '', w.name, clockText(d.at)];
    var sups = waByRole(['supervisor']);
    if (hasBackup(ps, d.type)) {
      bdPassBy(w, id, 'Not mine (WhatsApp)', ps);
      var backs = waByWorker(backupPeople(ps, d.type, w.id)).filter(function (x) { return x.role === 'repair'; });
      backs.forEach(function (x) { waDeliver(x, 'repairs', params, null, { payloads: waBdPayloads(id) }); });
      waSendTo(sups, 'breakdown', params, function (x) { return waFill('{{1}} says loom {{2}} ({{3}}) is not his. It went to the back-up master.', [w.name, d.machineName || 'Loom', d.typeName || '']); });
      return waBdSay(p, 'pass', loom);
    }
    var hist = loadBd(id);
    hist.d.history = (hist.d.history || []).concat([{ at: Date.now(), what: 'not mine (WhatsApp)', by: w.name }]);
    saveBd(hist, readBoard(), ps);
    waSendTo(sups, 'breakdown', params, function (x) { return waFill('{{1}} says loom {{2}} ({{3}}) is not his. Please send someone.', [w.name, d.machineName || 'Loom', d.typeName || '']); });
    return waBdSay(p, 'passSup', loom);
  } catch (e) {
    var code = String((e && e.message) || e);
    return code === 'not-allowed' ? waBdSay(p, 'notYours') : code === 'not-open' ? waBdSay(p, 'closed', loom) : '';
  }
}

// The photo of the part after Need a part: kept with the breakdown, the breakdown waits for the
// part, and the supervisors get the photo (version 34).
function waPartPhoto(p, mediaId) {
  if (!waReady('repairs')) return '';
  var pend = waGet('wa:pend', {});
  var x = pend[p.id];
  if (!x || Date.now() - x.at > WA_PART_WAIT) return waBdSay(p, 'photoFirst');
  var ps = people();
  var w = p.workerId ? ps.byId[p.workerId] : null;
  if (!w) return waBdSay(p, 'noWorker');
  var meta = waCall('get', encodeURIComponent(String(mediaId)));
  if (meta.code !== 200 || !meta.json.url) return '';
  var got = UrlFetchApp.fetch(meta.json.url, { headers: { Authorization: 'Bearer ' + waToken() }, muteHttpExceptions: true });
  if (got.getResponseCode() !== 200) return '';
  var bytes = got.getContent();
  if (!bytes.length || bytes.length > MEDIA_BYTES) return '';
  var mime = cleanMime(meta.json.mime_type || 'image/jpeg');
  var bd = loadBd(x.bd).d;
  var path = 'salary/jacquard/breakdowns/' + x.bd;
  var file = folderFor(['Breakdowns', bd.machineName || 'Loom']).createFile(Utilities.newBlob(bytes, mime, cleanName(istDate(0) + ' ' + (bd.machineName || 'Loom') + ' part.jpg')));
  file.setDescription('tashi:' + path);
  var loom = (bd.machineName || 'Loom') + ' ' + (bd.typeName || '');
  try {
    bdWaitBy(w, x.bd, 'Part photo on WhatsApp', ps, { id: file.getId(), size: bytes.length, mime: mime });
  } catch (e) {
    return String((e && e.message) || e) === 'not-open' ? waBdSay(p, 'closed', loom) : '';
  }
  delete pend[p.id];
  waPut('wa:pend', pend);
  if (waReady('part')) {
    var up = waUpload(Utilities.newBlob(bytes, mime, 'part.jpg'));
    waSendTo(waByRole(['supervisor']), 'part', [bd.machineName || 'Loom', bd.typeName || '', w.name], null, { imageId: up });
  }
  return waBdSay(p, 'partOk', loom);
}

// A file sent to Meta once, so the same photo can go to several people.
function waUpload(blob) {
  var c = waCfg();
  var r = UrlFetchApp.fetch(WA_API + c.phoneId + '/media', {
    method: 'post', headers: { Authorization: 'Bearer ' + waToken() }, muteHttpExceptions: true,
    payload: { messaging_product: 'whatsapp', type: blob.getContentType(), file: blob },
  });
  try {
    return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()).id || '' : '';
  } catch (e) {
    return '';
  }
}

function waBeran(rep, id) {
  if (!waReady('beran')) return 0;
  var slots = (rep.slots || []).map(function (s) { return BEAM_NAMES[s] || 'Beam ' + s; }).join(' & ') || 'Beam';
  return waSendTo(waByRole(['office', 'supervisor']), 'beran', [rep.machineName || 'Loom', slots, rep.worker || '']);
}

function waMachines() {
  var out = {};
  listDocs('salary/jacquard/machines').forEach(function (m) { out[m.id] = m; });
  return out;
}

function waStatusLines(b, machines) {
  var lines = [];
  var open = b.open.filter(function (s) { return s.state === 'open'; });
  lines.push('Breakdowns open: ' + open.length);
  open.forEach(function (s) {
    lines.push('• ' + (s.machineName || 'Loom') + ' ' + (s.typeName || '') + ', ' + (s.urgent ? 'loom stopped' : 'can wait') + ', since ' + clockText(s.at) + (s.startedBy ? ', ' + s.startedBy + ' on it' : '') + (s.waitingAt ? ', waiting for a part' : ''));
  });
  var bir = Object.keys(b.biram || {});
  lines.push('Beams beran waiting: ' + bir.length);
  bir.forEach(function (mid) {
    var m = machines[mid] || {};
    var x = b.biram[mid];
    lines.push('• ' + (m.name || mid) + ' since ' + clockText(x.at));
  });
  return lines;
}

// Run by the daily trigger at 8 PM: the owner's summary; on Saturdays the supervisors' meters.
function waDaily() {
  var date = istDate(0);
  var out = { daily: 0, weekly: 0 };
  if (waReady('daily')) {
    var b = readBoard();
    var f = factoryNow();
    var problems = [];
    try {
      problems = dayProblems(date, f);
    } catch (e) {
      problems = [];
    }
    var machines = {};
    f.machines.forEach(function (m) { machines[m.id] = m; });
    var lines = waStatusLines(b, machines);
    var open = b.open.filter(function (s) { return s.state === 'open'; }).length;
    var full = 'Tashi Creation, ' + dayWords(date) + '\\n' + lines.join('\\n') + (problems.length ? '\\nAlso:\\n• ' + problems.join('\\n• ') : '\\nNothing else needs a look.');
    if (weekday(date) === 6) {
      try {
        full += '\\n\\nThis week:\\n' + weekLines(date, f).join('\\n');
      } catch (e) {
        // no week lines
      }
    }
    out.daily = waSendTo(waByRole(['owner']), 'daily', [dayWords(date), open, Object.keys(b.biram || {}).length, problems.length], full);
  }
  if (weekday(date) === 6 && waReady('weekly')) {
    var w = waWeekMeters(date, factoryNow());
    out.weekly = waSendTo(waByRole(['supervisor']), 'weekly', [w.range, w.meters], w.text);
  }
  out.warper = 0;
  if (waReady('warper')) {
    try {
      out.warper = waWarper(date);
    } catch (e) {
      // the beams can't be read: try again tomorrow
    }
  }
  waPut('wa:dailyLast', { date: date, at: Date.now(), daily: out.daily, weekly: out.weekly, warper: out.warper });
  return out;
}

var WA_WARPER_DAYS = 5;

// The running beams on the active looms with fewer than \`limit\` days left (or due now), from the
// beran forecast: [{ id, quality, daysLeft }], soonest first.
function beamsNeeded(date, days, machines, limit) {
  var cur = {};
  listDocs('salary/jacquard/beams').forEach(function (b) {
    if (!b.machineId) return;
    var k = b.machineId + ':' + b.slot;
    var c = cur[k];
    if (!c || b.date > c.date || (b.date === c.date && (b.at || 0) > (c.at || 0))) cur[k] = b;
  });
  var out = [];
  machines.forEach(function (m) {
    if (m.active === false) return;
    (m.beams || []).forEach(function (q, i) {
      if (!q) return;
      var b = cur[m.id + ':' + (i + 1)];
      if (!b || (b.finished && b.finished.date)) return;
      var f = beamLeft(b, days, date);
      if (f.daysLeft === null || f.daysLeft === undefined || f.daysLeft >= limit) return;
      out.push({ id: b.id, quality: String(b.qualityName || 'Beam').trim(), daysLeft: f.daysLeft });
    });
  });
  return out.sort(function (a, b) { return a.daysLeft - b.daysLeft; });
}

// "Kota zari: 2 beams in 4 days; Banarasi: 1 beam in 5 days" (by quality, the soonest day of each).
function warperWords(list) {
  var by = {};
  var order = [];
  list.forEach(function (b) {
    if (!by[b.quality]) {
      by[b.quality] = { n: 0, days: b.daysLeft };
      order.push(b.quality);
    }
    by[b.quality].n += 1;
    by[b.quality].days = Math.min(by[b.quality].days, b.daysLeft);
  });
  return order.map(function (q) {
    var g = by[q];
    return q + ': ' + g.n + (g.n === 1 ? ' beam' : ' beams') + (g.days <= 0 ? ' now' : ' in ' + g.days + (g.days === 1 ? ' day' : ' days'));
  });
}

// Once a day: the beams newly under the limit go to the warper (each beam once; a beam that is taken
// off and a new one put on is a new beam).
function waWarper(date) {
  var c = waCfg();
  var limit = c.warperDays || WA_WARPER_DAYS;
  var f = factoryNow();
  var list = beamsNeeded(date, f.days, f.machines, limit);
  var told = waGet('wa:warperTold', {});
  var fresh = list.filter(function (b) { return !told[b.id]; });
  if (!fresh.length) return 0;
  var lines = warperWords(fresh);
  var n = waSendTo(waByRole(['warper']), 'warper', [lines.join('; ')], 'Hello, Tashi Creation needs these beams soon:\\n• ' + lines.join('\\n• ') + '\\nPlease plan the warping and reply OK once started.');
  if (n) {
    var keep = {};
    var old = addDay(date, -90);
    for (var id in told) if (told[id] >= old) keep[id] = told[id];
    fresh.forEach(function (b) { keep[b.id] = date; });
    waPut('wa:warperTold', keep);
  }
  return n;
}

function waWeekMeters(date, f) {
  var to = addDay(date, -SHEET_LAG);
  var week = 0;
  var before = 0;
  for (var i = 0; i < 14; i++) {
    var day = f.days[addDay(to, -i)];
    var m = 0;
    for (var mid in (day && day.meters) || {}) m += loomMeters(day, mid);
    if (i < 7) week += m;
    else before += m;
  }
  var range = rangeWords(addDay(to, -6), to);
  var text = 'Tashi Creation week ' + range + ': ' + meterText(week) + ' woven' + (before > 0 ? ' (week before ' + meterText(before) + ')' : '') + '.';
  return { range: range, meters: meterText(week), text: text };
}

function waEnsureDaily(on) {
  var has = false;
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() !== WA_DAILY_FN) return;
    if (on && !has) has = true;
    else ScriptApp.deleteTrigger(t);
  });
  if (on && !has) ScriptApp.newTrigger(WA_DAILY_FN).timeBased().everyDays(1).atHour(20).inTimezone('Asia/Kolkata').create();
}

// ---- Messages coming in (Meta's webhook) ----

function waVerify(e) {
  var q = (e && e.parameter) || {};
  var c = waGet('wa:cfg', {});
  if (!c.hook || q.wa !== c.hook) return null;
  if (q['hub.mode'] === 'subscribe' && q['hub.verify_token'] === c.verify) return ContentService.createTextOutput(String(q['hub.challenge'] || ''));
  return ContentService.createTextOutput('no');
}

function waHook(e) {
  var q = (e && e.parameter) || {};
  var c = waGet('wa:cfg', {});
  // The secret in the address Meta was given: anyone else posting here is ignored.
  if (!c.hook || q.wa !== c.hook) return ContentService.createTextOutput('no');
  var body = {};
  try {
    body = JSON.parse((e.postData && e.postData.contents) || '{}');
  } catch (x) {
    return ContentService.createTextOutput('ok');
  }
  try {
    withLock(function () { waHandle(body); });
  } catch (x) {
    PropertiesService.getScriptProperties().setProperty('wa:hookError', String((x && x.message) || x).slice(0, 200));
  }
  return ContentService.createTextOutput('ok');
}

function waHandle(body) {
  var c = waGet('wa:cfg', {});
  (body.entry || []).forEach(function (en) {
    (en.changes || []).forEach(function (ch) {
      var v = ch.value || {};
      if (c.phoneId && v.metadata && v.metadata.phone_number_id && v.metadata.phone_number_id !== c.phoneId) return;
      (v.statuses || []).forEach(function (s) {
        var err = s.errors && s.errors[0] ? String(s.errors[0].title || s.errors[0].message || '').slice(0, 160) : '';
        waLogStatus(s.id, s.status, err);
      });
      (v.messages || []).forEach(function (m) { waIncoming(m); });
    });
  });
}

function waSeen(id) {
  var seen = waGet('wa:seen', []);
  if (seen.indexOf(id) >= 0) return true;
  seen.unshift(id);
  waPut('wa:seen', seen.slice(0, 60));
  return false;
}

function waIncoming(m) {
  if (!m || !m.id || waSeen(m.id)) return;
  var from = waPhone(m.from);
  var people = waPeople();
  var p = null;
  for (var i = 0; i < people.length; i++) if (waPhone(people[i].phone) === from) p = people[i];
  var text = m.type === 'text' && m.text ? String(m.text.body || '') : m.type === 'button' && m.button ? String(m.button.text || '') : m.type === 'interactive' && m.interactive && m.interactive.button_reply ? String(m.interactive.button_reply.title || '') : '';
  text = text.trim();
  var tap = m.type === 'button' && m.button ? String(m.button.payload || '') : m.type === 'interactive' && m.interactive && m.interactive.button_reply ? String(m.interactive.button_reply.id || '') : '';
  var bdTap = tap.match(/^bd:([A-Za-z0-9_-]{1,40}):([a-z]+)$/);
  var now = Date.now();
  if (!p) {
    // Unknown numbers get one line a day at most, and nothing about the factory.
    var unk = waGet('wa:unknown', {});
    var today = waToday();
    if (unk[from] !== today) {
      unk[from] = today;
      var keys = Object.keys(unk);
      if (keys.length > 50) delete unk[keys[0]];
      waPut('wa:unknown', unk);
      waRaw(from, 'This is Tashi Creation\\'s work number. It answers only people of the factory.');
    }
    waLogAdd({ at: now, feature: 'in', to: 'unknown number', kind: m.type, status: 'received' });
    return;
  }
  p.lastIn = now;
  var lang = WA_LANGS[p.lang] ? p.lang : 'en';
  var reply = '';
  var consent = false;
  if (WA_STOP.test(text)) {
    consent = true;
    p.consent = 'stop';
    p.consentHow = 'sent STOP';
    p.consentAt = now;
    reply = WA_BYE[lang];
  } else if (p.consent !== 'yes' && WA_YES.test(text)) {
    consent = true;
    p.consent = 'yes';
    p.consentHow = 'said Hi';
    p.consentAt = now;
    reply = WA_WELCOME[lang];
  } else if (p.consent === 'yes' && bdTap) {
    waPut('wa:people', people);
    reply = waBdTap(p, bdTap[1], bdTap[2]);
    people = waPeople();
    for (var j = 0; j < people.length; j++) if (people[j].id === p.id) people[j].lastIn = now;
  } else if (p.consent === 'yes' && m.type === 'image' && m.image && m.image.id) {
    waPut('wa:people', people);
    reply = waPartPhoto(p, m.image.id);
    people = waPeople();
    for (var k = 0; k < people.length; k++) if (people[k].id === p.id) people[k].lastIn = now;
  } else if (p.consent === 'yes' && text) {
    reply = waAnswer(p, text);
  }
  waPut('wa:people', people);
  if (p.consent === 'yes' && !bdTap && m.type !== 'image') {
    try {
      waBdCatchUp(p);
    } catch (e) {
      // the answer still goes
    }
  }
  waLogAdd({ at: now, feature: 'in', to: p.name || '', kind: m.type, status: 'received' });
  if (reply) waDeliver(p, bdTap || m.type === 'image' ? 'repairs' : 'ask', [], reply, { reply: true, consent: consent });
}

// A plain message to a number, inside the 24 hours (only used for the one line to unknown numbers).
function waRaw(to, text) {
  var c = waGet('wa:cfg', {});
  if (!c.on || !c.phoneId || !waToken() || waCountToday() >= WA_CAP) return;
  try {
    waCall('post', c.phoneId + '/messages', { messaging_product: 'whatsapp', to: to, type: 'text', text: { body: text } });
    waCountAdd();
  } catch (e) {
    // nothing more
  }
}

// What the owner, the supervisors and the office can ask. Others only get a thank-you.
function waAnswer(p, text) {
  var t = text.toLowerCase().replace(/\\s+/g, ' ').trim();
  var asker = p.role === 'owner' || p.role === 'supervisor' || p.role === 'office';
  if (!asker || !waReady('ask')) return '';
  if (t === 'help' || t === '?') return 'Send:\\n• status: open breakdowns and beams beran\\n• m5 (or any loom): that loom\\n• stop: no more messages';
  var b = readBoard();
  var machines = waMachines();
  if (t === 'status' || t === 'स्थिति') return waStatusLines(b, machines).join('\\n');
  var lm = t.match(/^m?\\s*(\\d{1,3})$/);
  if (lm) {
    var want = 'm' + lm[1];
    var hit = null;
    for (var id in machines) {
      var nm = String(machines[id].name || '').toLowerCase().replace(/[\\s-]+/g, '');
      if (nm === want || nm === lm[1] || nm === 'loom' + lm[1]) hit = machines[id];
    }
    if (!hit) return 'No loom ' + lm[1].toUpperCase() + '. Send status or help.';
    var lines = [hit.name + ':'];
    var bd = b.open.filter(function (s) { return s.machineId === hit.id && s.state === 'open'; });
    lines.push(bd.length ? bd.map(function (s) { return 'Breakdown: ' + s.typeName + ' since ' + clockText(s.at) + (s.startedBy ? ', ' + s.startedBy + ' on it' : ', not started'); }).join('\\n') : 'No open breakdown.');
    lines.push(b.biram && b.biram[hit.id] ? 'Beam beran since ' + clockText(b.biram[hit.id].at) + '.' : 'No beam beran.');
    if (hit.active === false) lines.push('Switched off in the app.');
    return lines.join('\\n');
  }
  return 'Send status, m5 or help.';
}

// ---- The master's WhatsApp page (P&L › Setup › WhatsApp) ----

function waView(c, extra) {
  var out = {
    connected: !!(waToken() && c.phoneId),
    hasToken: !!waToken(),
    phoneId: c.phoneId || '',
    wabaId: c.wabaId || '',
    on: !!c.on,
    approved: c.approved || {},
    hook: c.hook,
    verify: c.verify,
    features: WA_FEATURES.map(function (f) { return { id: f.id, name: f.name, who: f.who, what: f.what, template: f.template, example: f.example, words: f.words }; }),
    people: waPeople().map(function (p) { return { id: p.id, name: p.name, phone: p.phone, lang: p.lang, role: p.role, workerId: p.workerId || '', consent: p.consent || 'waiting', consentHow: p.consentHow || '', consentAt: p.consentAt || 0, lastIn: p.lastIn || 0, noApp: !!p.noApp }; }),
    registered: c.registered || 0,
    log: waGet('wa:log', []),
    today: waCountToday(),
    cap: WA_CAP,
    dailyLast: waGet('wa:dailyLast', null),
    warperDays: c.warperDays || WA_WARPER_DAYS,
    hookError: PropertiesService.getScriptProperties().getProperty('wa:hookError') || '',
  };
  for (var k in extra || {}) out[k] = extra[k];
  return out;
}

function waStatus(req) {
  checkMaster(req.token);
  return waView(waCfg());
}

// Connect the number (Meta's phone number ID, WhatsApp account ID and access token), or turn
// sending on or off. The token is never sent back to the app.
function waSetup(req) {
  checkMaster(req.token);
  var c = waCfg();
  if (req.phoneId !== undefined) {
    var pid = String(req.phoneId || '').trim();
    if (pid && !/^[0-9]{6,25}$/.test(pid)) throw new Error('bad-phone-id');
    c.phoneId = pid;
  }
  if (req.wabaId !== undefined) {
    var wid = String(req.wabaId || '').trim();
    if (wid && !/^[0-9]{6,25}$/.test(wid)) throw new Error('bad-account-id');
    c.wabaId = wid;
  }
  if (req.accessToken) {
    var tok = String(req.accessToken).trim();
    if (!/^[A-Za-z0-9_\\-|.]{40,600}$/.test(tok)) throw new Error('bad-token');
    PropertiesService.getScriptProperties().setProperty('wa:token', tok);
  }
  if (req.forget) PropertiesService.getScriptProperties().deleteProperty('wa:token');
  if (req.warperDays !== undefined) {
    var wd = Math.round(Number(req.warperDays));
    if (!(wd >= 1 && wd <= 30)) throw new Error('bad-days');
    c.warperDays = wd;
  }
  if (req.on !== undefined) {
    if (req.on && !(waToken() && c.phoneId)) throw new Error('wa-not-connected');
    c.on = !!req.on;
  }
  waPut('wa:cfg', c);
  waEnsureDaily(!!(c.on && (c.approved.daily || c.approved.weekly || c.approved.warper)));
  var check = '';
  if (req.accessToken || req.phoneId) {
    try {
      var r = waCall('get', c.phoneId + '?fields=display_phone_number,verified_name,quality_rating');
      check = r.code === 200 ? (r.json.verified_name || '') + ' ' + (r.json.display_phone_number || '') : 'Meta said: ' + String((r.json.error && r.json.error.message) || r.code).slice(0, 160);
    } catch (e) {
      check = String(e.message || e);
    }
  }
  return waView(c, { check: check });
}

// The master ticks "I approve" on a feature (or takes it back).
function waApprove(req) {
  var email = checkMaster(req.token);
  var f = waFeature(String(req.feature || ''));
  if (!f) throw new Error('bad-feature');
  var c = waCfg();
  if (req.on) c.approved[f.id] = { at: Date.now(), by: email };
  else delete c.approved[f.id];
  waPut('wa:cfg', c);
  waEnsureDaily(!!(c.on && (c.approved.daily || c.approved.weekly || c.approved.warper)));
  return waView(c);
}

// The people the number may write to. Their yes (Hi) and STOP are kept when the list changes.
function waPeopleSave(req) {
  checkMaster(req.token);
  var old = {};
  waPeople().forEach(function (p) { old[waPhone(p.phone)] = p; });
  var list = (req.people || []).slice(0, WA_PEOPLE_MAX).map(function (x) {
    var phone = waPhone(x.phone);
    if (!phone) throw new Error('bad-phone');
    if (!WA_ROLES[x.role]) throw new Error('bad-role');
    var was = old[phone] || {};
    return {
      id: was.id || newId(),
      name: cleanName(x.name || '').slice(0, 40) || phone,
      phone: phone,
      lang: WA_LANGS[x.lang] ? x.lang : 'en',
      role: x.role,
      workerId: /^[A-Za-z0-9_-]{1,40}$/.test(String(x.workerId || '')) ? String(x.workerId) : '',
      noApp: x.role === 'repair' && !!x.noApp,
      // A yes given in person (Meta allows it) counts too; a STOP is only undone by their own Hi.
      consent: was.consent === 'stop' ? 'stop' : x.inPerson ? 'yes' : was.consentHow === 'in person' ? 'waiting' : was.consent || 'waiting',
      consentHow: was.consent === 'stop' ? was.consentHow || '' : x.inPerson ? 'in person' : was.consentHow === 'in person' ? '' : was.consentHow || '',
      consentAt: x.inPerson && was.consentHow !== 'in person' && was.consent !== 'stop' ? Date.now() : was.consentAt || 0,
      lastIn: was.lastIn || 0,
    };
  });
  var seen = {};
  list.forEach(function (p) {
    if (seen[p.phone]) throw new Error('same-phone-twice');
    seen[p.phone] = 1;
  });
  waPut('wa:people', list);
  return waView(waCfg());
}

// Templates at Meta: their state (approved, pending, rejected), and sending ours for approval.
function waTemplates(req) {
  checkMaster(req.token);
  var c = waCfg();
  if (!c.wabaId) throw new Error('wa-no-account-id');
  var made = [];
  if (req.submit) {
    // Version 44: only the messages Meta doesn't have yet (sending one again is refused).
    var had = {};
    var cur = waCall('get', c.wabaId + '/message_templates?fields=name,language&limit=100');
    (cur.json.data || []).forEach(function (t) { had[t.name + ':' + t.language] = 1; });
    var jobs = [];
    WA_FEATURES.forEach(function (f) {
      if (!f.template) return;
      ['en', 'hi'].forEach(function (lang) {
        jobs.push({ f: f, name: f.template, lang: lang, photo: false });
        if (f.photoTemplate) jobs.push({ f: f, name: f.photoTemplate, lang: lang, photo: true });
        if (f.videoTemplate) jobs.push({ f: f, name: f.videoTemplate, lang: lang, video: true });
      });
    });
    var exImg = '';
    var exVid = '';
    jobs.forEach(function (j) {
      var f = j.f;
      var lang = j.lang;
      if (had[j.name + ':' + lang]) return;
      if (j.photo && !exImg) exImg = waExampleImage();
      if (j.photo && !exImg) {
        made.push({ name: j.name, lang: lang, ok: false, err: 'no example photo for Meta' });
        return;
      }
      if (j.video && !exVid) exVid = waExampleFile('wa-sample.mp4', 'video/mp4', 'wa:exVid');
      if (j.video && !exVid) {
        made.push({ name: j.name, lang: lang, ok: false, err: 'no example video for Meta' });
        return;
      }
      var comps = [{ type: 'BODY', text: f.words[lang], example: { body_text: [f.example] } }];
      if (j.photo) comps.unshift({ type: 'HEADER', format: 'IMAGE', example: { header_handle: [exImg] } });
      if (j.video) comps.unshift({ type: 'HEADER', format: 'VIDEO', example: { header_handle: [exVid] } });
      if (f.buttons) comps.push({ type: 'BUTTONS', buttons: WA_BD_BUTTONS[lang].map(function (t) { return { type: 'QUICK_REPLY', text: t }; }) });
      var r = waCall('post', c.wabaId + '/message_templates', { name: j.name, language: lang, category: 'UTILITY', components: comps });
      made.push({ name: j.name, lang: lang, ok: r.code === 200, err: r.code === 200 ? '' : String((r.json.error && (r.json.error.error_user_msg || r.json.error.message)) || r.code).slice(0, 160) });
    });
  }
  var r = waCall('get', c.wabaId + '/message_templates?fields=name,status,language,category,rejected_reason&limit=100');
  if (r.code === 200) waTplStore(r.json.data || []);
  var list = (r.json.data || []).map(function (t) { return { name: t.name, lang: t.language, status: t.status, category: t.category, why: t.rejected_reason || '' }; });
  return { templates: list, made: made, error: r.code === 200 ? '' : String((r.json.error && r.json.error.message) || r.code).slice(0, 160) };
}

// The sample photo Meta needs with a photo message: the app's icon, sent with Meta's upload for
// the app this token belongs to (version 48). Kept, so it goes once.
function waExampleImage() {
  return waExampleFile('icon-512.png', 'image/png', 'wa:exImg');
}

// A sample file from the app's website, sent with Meta's upload for the app this token belongs
// to; Meta's handle is kept, so it goes once (version 49: also the sample video).
function waExampleFile(file, type, key) {
  var kept = waGet(key, '');
  if (kept) return kept;
  try {
    var app = waCall('get', 'app');
    var appId = app.json && app.json.id;
    if (!appId) return '';
    var img = UrlFetchApp.fetch(APP + file, { muteHttpExceptions: true });
    if (img.getResponseCode() !== 200) return '';
    var bytes = img.getContent();
    var token = waToken();
    var s = UrlFetchApp.fetch(WA_API + appId + '/uploads?file_name=' + file + '&file_length=' + bytes.length + '&file_type=' + type, {
      method: 'post', headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true,
    });
    var sid = JSON.parse(s.getContentText() || '{}').id;
    if (!sid) return '';
    var u = UrlFetchApp.fetch(WA_API + sid, {
      method: 'post', headers: { Authorization: 'OAuth ' + token, file_offset: '0' }, contentType: 'application/octet-stream', payload: bytes, muteHttpExceptions: true,
    });
    var h = JSON.parse(u.getContentText() || '{}').h || '';
    if (h) waPut(key, h);
    return h;
  } catch (e) {
    return '';
  }
}

// A test of one feature to the master's own WhatsApp (the person with role owner), before approving it.
function waTest(req) {
  checkMaster(req.token);
  var f = waFeature(String(req.feature || ''));
  if (!f) throw new Error('bad-feature');
  // Version 47: the owner picks who gets the test (anyone on the list who said Hi).
  var to = req.person ? waPeople().filter(function (x) { return x.id === String(req.person); })[0] : waByRole(['owner'])[0];
  if (!to) throw new Error('wa-no-owner');
  if (to.consent !== 'yes') return { sent: false, why: 'no-yes-from-them', to: to.name || '' };
  var params = f.example;
  var opts = { test: true };
  var bd = null;
  if (f.id === 'breakdown' || f.id === 'repairs') {
    // A real past breakdown (the newest, one with a photo if there is), so the test looks like the
    // real thing. Its buttons are test ones: a tap changes nothing.
    var all = listDocs('salary/jacquard/breakdowns').filter(function (d) { return d.at; });
    all.sort(function (a, b) { return (b.video ? 2 : b.photo ? 1 : 0) - (a.video ? 2 : a.photo ? 1 : 0) || b.at - a.at; });
    var d = all[0];
    if (d) {
      bd = { id: d.id, photo: !!d.photo, audio: !!d.audio, video: !!d.video, machineName: d.machineName, typeName: d.typeName };
      params = [d.machineName || 'Loom', d.typeName || '', d.reporter || '', clockText(d.at)];
    }
    if (f.id === 'repairs') opts.payloads = waBdPayloads('TEST');
  }
  var open = waOpen(to);
  var mark = {};
  if (bd && bd.video && waBdWants(to, f.id, Date.now(), 'video')) opts.videoId = waBdVideo(bd, mark);
  if (bd && !opts.videoId && bd.photo && waBdWants(to, f.id, Date.now(), 'photo')) opts.imageId = waBdImage(bd, mark);
  var r = waDeliver(to, f.id, params, open ? '[Test] ' + waFill(f.words[to.lang] || f.words.en, params) : '', opts);
  if (r.sent && open && bd) {
    var loom = (bd.machineName || 'Loom') + ' ' + (bd.typeName || '');
    if (bd.photo && r.top !== 'image') {
      var img = waBdImage(bd, mark);
      if (img) waDeliver(to, f.id, [], waBdSay(to, 'photoOf', loom), { imageId: img, test: true });
    }
    var aud = waBdAudio(bd, mark);
    if (aud) waDeliver(to, f.id, [], '', { audioId: aud, test: true });
  }
  return { sent: r.sent, why: waMetaWhy(r.why), window: open, to: to.name || '', lang: WA_LANGS[to.lang] ? to.lang : 'en' };
}

// Meta's own words when our message isn't approved yet, made plain for the app.
function waMetaWhy(why) {
  why = String(why || '');
  return /132001|does not exist in the translation|template name does not exist/i.test(why) ? 'waiting-meta' : why;
}

// A plain test text to one person on the list, to check the number sends before our own messages
// are approved. Meta lets plain text go only to someone who wrote to the number in the last 24 hours
// (its hello_world template works only from Meta's test numbers, not a real one).
function waHello(req) {
  checkMaster(req.token);
  var c = waCfg();
  if (!waToken() || !c.phoneId) throw new Error('wa-not-connected');
  var list = waPeople();
  var p = list.filter(function (x) { return x.id && x.id === String(req.person || ''); })[0] || waByRole(['owner'])[0];
  if (!p) throw new Error('wa-no-owner');
  if (p.consent !== 'yes') return { sent: false, why: 'no-yes-from-them', to: p.name || '' };
  if (waCountToday() >= WA_CAP) return { sent: false, why: 'daily-limit', to: p.name || '' };
  var r = waCall('post', c.phoneId + '/messages', {
    messaging_product: 'whatsapp', to: waPhone(p.phone), type: 'text',
    text: { body: 'Test from Tashi Creation: WhatsApp from the app works.' },
  });
  var msg = r.json.messages && r.json.messages[0] ? r.json.messages[0].id : '';
  var err = r.code === 200 ? '' : String((r.json.error && (r.json.error.error_user_msg || r.json.error.message)) || 'error ' + r.code).slice(0, 160);
  waCountAdd();
  waLogAdd({ at: Date.now(), feature: 'hello', to: p.name || '', kind: 'text', status: r.code === 200 ? 'sent' : 'failed', msg: msg, err: err, test: true });
  return { sent: r.code === 200, why: /131047|re-engagement|24 hours/i.test(err) ? 'needs-hi-24h' : err, to: p.name || '' };
}

// Once the number is added in Meta's WhatsApp Manager it must be registered for the API with a
// 6-digit two-step PIN (the master picks it and keeps it safe), and this app subscribed to the
// WhatsApp account so Meta passes messages to the webhook.
function waRegister(req) {
  checkMaster(req.token);
  var c = waCfg();
  if (!waToken() || !c.phoneId) throw new Error('wa-not-connected');
  if (!/^[0-9]{6}$/.test(String(req.pin || ''))) throw new Error('wa-bad-pin');
  var r = waCall('post', c.phoneId + '/register', { messaging_product: 'whatsapp', pin: String(req.pin) });
  var reg = r.code === 200 ? '' : String((r.json.error && (r.json.error.error_user_msg || r.json.error.message)) || r.code).slice(0, 200);
  var sub = '';
  if (c.wabaId) {
    var s = waCall('post', c.wabaId + '/subscribed_apps', null);
    sub = s.code === 200 ? '' : String((s.json.error && s.json.error.message) || s.code).slice(0, 200);
  } else sub = 'no account ID';
  if (!reg) c.registered = Date.now();
  waPut('wa:cfg', c);
  return waView(c, { regError: reg, subError: sub });
}
`,Bt=`{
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
`,Vt=`https://script.google.com/home/usersettings`;function Ht({ctx:e,onClose:t}){let{toast:n,name:r}=e,[i,a]=K({ready:!1,data:null});q(()=>b.watchSettings(a),[]);let o=i.data&&i.data.url||``,[s,c]=K(``);q(()=>{i.ready&&c(e=>e||o)},[i.ready,o]);let[l,u]=K(null),[d,f]=K(!1),[m,h]=K(!1);q(()=>{i.ready&&o&&!l&&!d&&x(o)},[i.ready,o]);let g=location.origin+`/cashbook/`,_=p&&p.projectId||`trial`;async function v(e,t){try{await navigator.clipboard.writeText(e),n(t+` copied. Paste it in the script editor.`)}catch{n(`Could not copy here. Try on a computer.`)}}async function x(e){f(!0);try{u(await b.ping(e))}catch(e){u({error:G(e)})}f(!1)}async function S(){let e=s.trim();if(!y(e))return n(`Paste the Web app link: it starts with https://script.google.com/macros/s/ and ends with /exec.`);f(!0);try{await b.saveUrl(e,r),n(`Saved.`)}catch(e){return f(!1),n(E(e))}await x(e)}async function C(){h(!0);try{let e=await b.update(o);n(e.same?`The script is already up to date.`:`Script updated.`),te();for(let e=0;e<6;e++){await new Promise(e=>setTimeout(e,5e3)),await x(o);let e=0;try{e=(await b.ping(o)).version||0}catch{e=0}if(e>=56)break}}catch(e){u({...l,updateError:G(e)})}h(!1)}let w=l&&!l.error&&(l.version||0)<56,T=Y(`div`,{class:`row`,style:`gap:8px;margin:6px 0`,children:[Y(`button`,{class:`btn small alt`,onClick:()=>v(A(zt,{project:_,app:g}),`The script`),children:`Copy script`}),Y(`button`,{class:`btn small alt`,onClick:()=>v(Bt,`The settings`),children:`Copy settings`})]});return Y(P,{title:`Google Drive`,onClose:t,children:[Y(`p`,{class:`small`,style:`margin-top:-6px`,children:[`Beam card photos and bank statement files are kept in your other Gmail's Google Drive, in a folder called `,Y(`b`,{children:`Tashi files`}),`, through a small Google script in that Gmail. It also sends the Production app's Beam finished notifications.`]}),Y(`div`,{class:`card`,children:[Y(`h3`,{class:`h3`,children:`Now`}),!o&&Y(`p`,{class:`small out`,children:`Not set up yet.`}),o&&Y(J,{children:[Y(`p`,{class:`small`,style:`word-break:break-all;margin:0 0 8px`,children:[`Linked: `,o]}),Y(`button`,{class:`btn small alt`,disabled:d,onClick:()=>x(o),children:d?`Checking…`:`Check it works`})]}),l&&l.error&&Y(`div`,{class:`warn`,style:`margin:10px 0 0`,children:l.error}),l&&!l.error&&Y(`p`,{class:`small`,style:`margin:10px 0 0`,children:[`✓ Working. It keeps files in `,Y(`b`,{children:l.email}),`'s Drive: `,fe(l.used),` of `,fe(l.limit),` used (shared with that Gmail's mail and Photos).`]}),l&&!l.error&&l.timer&&Y(Ut,{timer:l.timer}),w&&l.canUpdate&&Y(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`A newer script is ready.`,Y(`button`,{class:`btn`,style:`margin-top:8px`,disabled:m||d,onClick:C,children:m?`Updating…`:`Update script`}),l.updateError&&Y(`p`,{class:`small`,style:`margin:8px 0 0`,children:l.updateError})]}),w&&!l.canUpdate&&Y(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`The script in Google is older than the app. Update it once by hand, on a computer; after that, updates take one tap here.`,Y(`ol`,{class:`small steps`,style:`margin-top:8px`,children:[Y(`li`,{children:[`In the other Gmail, open `,Y(`a`,{href:Vt,target:`_blank`,rel:`noopener`,children:`script.google.com/home/usersettings`}),` and turn on `,Y(`b`,{children:`Google Apps Script API`}),`.`]}),Y(`li`,{children:[`Open your script. Paste the script over `,Y(`b`,{children:`Code.gs`}),` and the settings over `,Y(`b`,{children:`appsscript.json`}),`, then Save (💾).`,T]}),Y(`li`,{children:[`Deploy › Manage deployments › ✏️ › Version: `,Y(`b`,{children:`New version`}),` › Deploy, and allow the new permissions. If Google doesn't ask, tap Run ▶ once and allow.`]})]})]})]}),Y(`div`,{class:`card`,children:[Y(`h3`,{class:`h3`,children:`Set it up once (easiest on a computer)`}),Y(`ol`,{class:`small steps`,children:[Y(`li`,{children:[`Sign in to the other Gmail and open `,Y(`b`,{children:`script.google.com`}),` › New project.`]}),Y(`li`,{children:[`Open `,Y(`a`,{href:Vt,target:`_blank`,rel:`noopener`,children:`script.google.com/home/usersettings`}),` and turn on `,Y(`b`,{children:`Google Apps Script API`}),`, so the script can update itself later.`]}),Y(`li`,{children:[`In `,Y(`b`,{children:`Code.gs`}),`, select everything and paste the script over it.`,Y(`button`,{class:`btn small alt`,style:`display:block;margin-top:6px`,onClick:()=>v(A(zt,{project:_,app:g}),`The script`),children:`Copy script`})]}),Y(`li`,{children:[`⚙️ Project Settings › tick `,Y(`b`,{children:`Show "appsscript.json" manifest file in editor`}),`. Back in the editor, open `,Y(`b`,{children:`appsscript.json`}),`, select everything and paste the settings over it.`,Y(`button`,{class:`btn small alt`,style:`display:block;margin-top:6px`,onClick:()=>v(Bt,`The settings`),children:`Copy settings`})]}),Y(`li`,{children:[`Save (💾). Then `,Y(`b`,{children:`Deploy › New deployment`}),` › ⚙️ Select type › `,Y(`b`,{children:`Web app`}),`. Execute as: `,Y(`b`,{children:`Me`}),`. Who has access: `,Y(`b`,{children:`Anyone`}),`. Deploy.`]}),Y(`li`,{children:[`Google asks to allow access: choose the other Gmail. It warns because the script is your own and not checked by Google: tap `,Y(`b`,{children:`Advanced › Go to … (unsafe) › Allow`}),`.`]}),Y(`li`,{children:[`Copy the `,Y(`b`,{children:`Web app`}),` link it shows and paste it below, then Save.`]}),Y(`li`,{children:[`For phone notifications: in the Firebase console › ⚙️ Project settings › `,Y(`b`,{children:`Users and permissions`}),` › Add member: the other Gmail as `,Y(`b`,{children:`Owner`}),`. Accept the invite in that Gmail.`]})]}),Y(`label`,{class:`f`,children:[`Web app link`,Y(`input`,{value:s,onInput:e=>c(e.target.value),placeholder:`https://script.google.com/macros/s/…/exec`})]}),Y(`button`,{class:`btn`,disabled:d,onClick:S,children:`Save and check`}),Y(`p`,{class:`small muted`,style:`margin-bottom:0`,children:[`Later updates: tap `,Y(`b`,{children:`Update script`}),` when it shows here. Only when an update needs a new Google permission, the app says so: then paste the script and settings again and deploy a new version (Deploy › Manage deployments › ✏️ › Version: New version › Deploy). The link stays the same.`]})]})]})}function Ut({timer:e}){if(e.error)return Y(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`The repairs timer could not be checked: `,e.error]});let t=e.lastRun?Math.round((Date.now()-e.lastRun)/6e4):-1;if(e.made||t<0)return Y(`div`,{class:`warn`,style:`margin:10px 0 0`,children:`The repairs timer was off. It is on now: tap Check it works again in 20 minutes.`});if(t>30)return Y(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`The repairs timer last ran `,t,` minutes ago. It should run every 15 minutes.`]});let n=e.oldCopyAt>Date.now()-6048e5;return Y(J,{children:[n&&Y(`div`,{class:`warn`,style:`margin:10px 0 0`,children:[`⚠️ An old copy of this Google script wrote the machine board on `,new Date(e.oldCopyAt).toLocaleString(`en-IN`,{timeZone:`Asia/Kolkata`,day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}),`. This script put it right. To stop it for good: on a computer, open script.google.com › My Projects, open the older copy, tap Triggers (the clock) and delete its triggers.`]}),Y(`p`,{class:`small`,style:`margin:6px 0 0`,children:[`✓ Repairs timer ran `,t<1?`just now`:t+` min ago`,`.`,e.biramError?` Purple board problem: `+e.biramError:``,e.repairError?` Tickets problem: `+e.repairError:``]})]})}function Wt({ctx:e,onClose:t}){let{logins:n}=Qe();return Y(P,{title:`Safety rules`,onClose:t,children:[Y(`p`,{class:`small`,style:`margin-top:-6px`,children:`Firebase checks every read and change against these rules: who may see or change what. Your personal and trading accounts open only with your own login.`}),Y(`div`,{class:`card`,children:Y(Ze,{ctx:e,logins:n})})]})}var Gt=[17,18,19,20,21,22],Kt=e=>(e>12?e-12:e)+` pm`;function qt({ctx:e,onClose:t}){let{toast:n}=e,r=H(),[i,a]=K(null),[o,s]=K(``),[c,l]=K(19),[u,d]=K(``),f=!!(r||b.trial);q(()=>{f&&b.alertStatus(r).then(e=>{a(e),l(e.hour||19)}).catch(e=>s(G(e)))},[f,r]);async function p(e){d(e?`on`:`off`);try{let t=await b.alertSetup(r,{on:e,hour:c});a(t),n(e?`Evening check is on, every day around `+Kt(c)+`.`:`Evening check is off.`)}catch(e){n(G(e))}d(``)}async function m(){d(`week`);try{let e=await b.weekTest(r);n(e.sent?`Sent the week’s summary to your phone.`:`The summary: `+(e.lines||[]).join(` · `))}catch(e){n(G(e))}d(``)}async function h(){d(`test`);try{let e=await b.alertTest(r);n(e.problems&&e.problems.length?`Sent: `+e.problems.length+` things for today.`:`Sent: nothing needs you today.`)}catch(e){n(G(e))}d(``)}return Y(P,{title:`🌙 Evening check`,onClose:t,children:[Y(`p`,{class:`muted`,style:`margin-top:0`,children:`Every evening your phone gets one message with what went wrong in the day: looms with no meters and no reason, looms not running and why, low meters, no meter reading, missing attendance, beam reports not checked, cash not counted yet, beams beran within 3 days, and on Mondays bank statements over a week old. On a normal day nothing comes.`}),Y(`p`,{class:`muted`,children:`On Saturdays a second message sums up the week: meters against the week before, the month's profit or loss (as the P&L last worked it out), cash in hand and the pay still to give.`}),!f&&Y(`div`,{class:`warn`,children:`Set up Google Drive first (Setup › Google Drive).`}),f&&o&&Y(`div`,{class:`warn`,children:o}),f&&!o&&!i&&Y(`p`,{class:`small muted`,children:`Asking the Google script…`}),i&&Y(J,{children:[Y(`div`,{class:`card`,children:[Y(`div`,{class:`row`,children:Y(`b`,{class:`grow`,children:i.on?`✅ On, around `+Kt(i.hour):`⏸️ Off`})}),i.last&&Y(`p`,{class:`small muted`,style:`margin-bottom:0`,children:[`Last check `,x(i.last.date),`: `,i.last.problems?i.last.problems+` problems, sent to `+i.last.sent+` phone`+(i.last.sent===1?``:`s`):`all fine, nothing sent`,`.`]})]}),Y(`h2`,{children:`When`}),Y(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Pick a time after the supervisor finishes the day's entries.`}),Y(`div`,{class:`chips`,children:Gt.map(e=>Y(`button`,{class:c===e?`on`:``,onClick:()=>l(e),children:Kt(e)},e))}),Y(`button`,{class:`btn`,disabled:!!u,onClick:()=>p(!0),children:i.on?`Save the time`:`Turn on`}),Y(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!u,onClick:h,children:`Check today now`}),Y(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!u,onClick:m,children:`Send the Saturday summary now`}),i.on&&Y(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!u,onClick:()=>p(!1),children:`Turn off`}),Y(`p`,{class:`small muted`,children:`It comes to the phones where you turned on notifications with your own login (Production › Beams › ⋯ › 🔔 Notifications on this phone).`})]})]})}var Jt=e=>e>=1048576?(e/1024/1024).toFixed(1)+` MB`:Math.max(1,Math.round(e/1024))+` KB`;function Yt({ctx:e,onClose:t}){let{toast:r}=e,i=H(),[a,o]=K(null),[s,c]=K(``),[l,u]=K(``),d=!!(i||b.trial);q(()=>{d&&b.backupStatus(i).then(o).catch(e=>c(G(e)))},[d,i]);async function f(e){u(e?`on`:`off`);try{o(await b.backupSetup(i,{on:e})),r(e?`Weekly backup is on: every Sunday at 2 am.`:`Weekly backup is off.`)}catch(e){r(G(e))}u(``)}async function p(){u(`now`);try{let e=await b.backupNow(i);o(e),r(e.last&&!e.last.error?`Backed up: `+e.last.count+` records.`:`The backup did not finish.`)}catch(e){r(G(e))}u(``)}let m=a&&a.last;return Y(P,{title:`💾 Weekly backup`,onClose:l===`now`?null:t,children:[Y(`p`,{class:`muted`,style:`margin-top:0`,children:`Firebase keeps the only copy of your apps' data. Every Sunday at 2 am the Google script saves a copy of all of it (cashbooks, bank, salary and production, P&L, My Tasks) as one file in Google Drive › Tashi files › Backups. The newest 8 stay; older ones go to Drive's bin.`}),!d&&Y(`div`,{class:`warn`,children:`Set up Google Drive first (Setup › Google Drive).`}),d&&s&&Y(`div`,{class:`warn`,children:s}),d&&!s&&!a&&Y(`p`,{class:`small muted`,children:`Asking the Google script…`}),a&&Y(J,{children:[Y(`div`,{class:`card`,children:[Y(`b`,{children:a.on?`✅ On, every Sunday at 2 am`:`⏸️ Off`}),m&&!m.error&&Y(`p`,{class:`small muted`,style:`margin-bottom:0`,children:[`Last backup `,x(m.date),`, `,n(m.at),`: `,m.count,` records, `,Jt(m.size),m.kept?`, `+m.kept+` kept in Drive`:``,`.`]}),m&&m.error&&Y(`p`,{class:`small out`,style:`margin-bottom:0`,children:[`The last backup (`,x(m.date),`) failed: `,m.error]}),!m&&Y(`p`,{class:`small muted`,style:`margin-bottom:0`,children:`No backup yet.`})]}),!a.on&&Y(`button`,{class:`btn`,disabled:!!l,onClick:()=>f(!0),children:`Turn on`}),Y(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!l,onClick:p,children:l===`now`?`Backing up… (up to a minute)`:`Back up now`}),a.on&&Y(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!l,onClick:()=>f(!1),children:`Turn off`}),Y(`p`,{class:`small muted`,children:`The file is the records exactly as Firebase keeps them, so they can be put back if ever needed.`})]})]})}var Xt=[[`owner`,`Owner`],[`supervisor`,`Supervisor`],[`repair`,`Repair person`],[`office`,`Office`],[`warper`,`Warper (outside)`]],Zt=[[`en`,`English`],[`hi`,`हिंदी`],[`or`,`ଓଡ଼ିଆ`]],Qt=e=>(Xt.find(t=>t[0]===e)||[e,e])[1],$t=e=>(Zt.find(t=>t[0]===e)||[e,e])[1],en=(e,t)=>String(e||``).replace(/\{\{(\d)\}\}/g,(e,n)=>t&&t[n-1]!==void 0?t[n-1]:e),tn=e=>e?new Date(e).toLocaleString(`en-IN`,{day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}):``,nn={"sending-off":`Sending is off`,"not-approved":`Not approved yet`,"not-connected":`Number not connected`,"no-yes-from-them":`They haven’t sent Hi yet`,"daily-limit":`200 messages today already`,"needs-their-message-first":`This one answers only after they write`,"waiting-meta":`Meta hasn’t approved this message yet. Try again once step 3 shows ✅`,"needs-hi-24h":`Meta lets this test go only if that phone sent a WhatsApp to the factory number in the last 24 hours. Send Hi from it, then try again`};function rn({ctx:e,onClose:t}){let{toast:n,data:r}=e,i=H(),[a,o]=K(null),[s,c]=K(``),[l,u]=K(``),[d,f]=K(null),[p,m]=K(``),h=!!(i||b.trial),g=async(e,t,r)=>{u(r||e);try{let n=await b.wa(i,e,t);return n.features&&o(n),u(``),n}catch(e){return n(G(e)),u(``),null}};q(()=>{h&&b.wa(i,`waStatus`).then(o).catch(e=>c(G(e)))},[h,i]);async function _(e){let t=await g(`waTemplates`,{submit:!!e},e?`submit`:`tpl`);if(t){if(f(t),e){let e=(t.made||[]).filter(e=>!e.ok);n(e.length?e.length+` not sent: `+e[0].err:`Sent to Meta. Approval usually takes minutes to a day.`)}else t.error&&n(`Meta said: `+t.error)}}if(!h)return Y(P,{title:`💬 WhatsApp`,onClose:t,children:Y(`div`,{class:`warn`,children:`Set up Google Drive first (Setup › Google Drive).`})});if(s||!a)return Y(P,{title:`💬 WhatsApp`,onClose:t,children:s?Y(`div`,{class:`warn`,children:s}):Y(`p`,{class:`small muted`,children:`Asking the Google script…`})});let v=a.people||[],y=v.filter(e=>e.consent===`yes`).length,x=a.features||[],S=x.filter(e=>a.approved&&a.approved[e.id]).length,C=d&&d.templates||[],w=x.filter(e=>e.template).length*2,T=C.filter(e=>e.status===`APPROVED`&&x.some(t=>t.template===e.name)).length,E=(a.log||[]).some(e=>e.feature===`in`),D=[[a.connected,`1. Number connected to the app`,a.connected?`Done`:`Step 1 below`],[E,`2. Meta sends replies here (webhook)`,E?`A message came in`:`Paste the link in Meta, then send Hi`],[v.length>0&&y===v.length,`3. People added and said Hi`,v.length?y+` of `+v.length+` said Hi`:`Step 2 below`],[d?T>=w:!1,`4. Messages approved by Meta`,d?T+` of `+w:`Step 3 below`],[S===x.length,`5. You approve each feature`,S+` of `+x.length],[a.on,`6. Sending turned on`,a.on?`On`:`Off`]];return Y(P,{title:`💬 WhatsApp`,onClose:t,children:[Y(`div`,{class:`card`,children:[Y(`div`,{class:`row`,children:[Y(`b`,{class:`grow`,children:a.on?`✅ Sending is on`:`⏸️ Sending is off`}),Y(`span`,{class:`small muted`,children:[a.today,` of `,a.cap,` today`]})]}),Y(`p`,{class:`small muted`,children:`Nothing goes out until a feature below is ticked “I approve” and sending is on. Each person gets messages only after they send Hi.`}),a.on?Y(`button`,{class:`btn alt`,disabled:!!l,onClick:()=>g(`waSetup`,{on:!1},`onoff`).then(e=>e&&n(`WhatsApp sending is off.`)),children:`Turn sending off`}):Y(`button`,{class:`btn`,disabled:!!l||!a.connected,onClick:()=>g(`waSetup`,{on:!0},`onoff`).then(e=>e&&n(`WhatsApp sending is on, for the features you approved.`)),children:`Turn sending on`})]}),Y(`h2`,{children:`Before WhatsApp works`}),Y(`div`,{class:`card`,children:D.map(([e,t,n])=>Y(`div`,{class:`row`,style:`padding:4px 0`,children:[Y(`span`,{style:`width:28px`,children:e?`✅`:`⬜`}),Y(`span`,{class:`grow`,children:t}),Y(`span`,{class:`small muted`,children:n})]},t))}),Y(on,{n:`1`,title:`Connect the number`,open:p===`connect`||!a.connected,onToggle:()=>m(p===`connect`?``:`connect`),done:a.connected,children:Y(cn,{st:a,url:i,busy:l,ask:g,toast:n})}),Y(on,{n:`2`,title:`People (`+y+` of `+v.length+` said Hi)`,open:p===`people`,onToggle:()=>m(p===`people`?``:`people`),done:v.length>0&&y===v.length,children:Y(un,{st:a,busy:l,ask:g,workers:de((r.workerList||[]).filter(e=>e.active!==!1))})}),Y(on,{n:`3`,title:`Messages approved by Meta`,open:p===`tpl`,onToggle:()=>{m(p===`tpl`?``:`tpl`),!d&&a.wabaId&&a.connected&&_(!1)},done:d?T>=w:!1,children:[Y(`p`,{class:`small muted`,children:`Meta checks each message before it can go to someone who hasn't written in the last 24 hours. Send them once; Meta answers in minutes to a day. Odia isn't offered by Meta, so Odia readers get the Hindi one then (and Odia inside the 24 hours).`}),Y(`button`,{class:`btn`,disabled:!!l||!a.connected||!a.wabaId,onClick:()=>_(!0),children:l===`submit`?`Sending…`:`Send the messages to Meta for approval`}),Y(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:!!l||!a.connected||!a.wabaId,onClick:()=>_(!1),children:l===`tpl`?`Asking Meta…`:`Check with Meta now`}),C.length>0&&Y(`table`,{class:`small`,style:`margin-top:8px;width:100%`,children:[Y(`thead`,{children:Y(`tr`,{children:[Y(`th`,{align:`left`,children:`Message`}),Y(`th`,{align:`left`,children:`Language`}),Y(`th`,{align:`left`,children:`Meta`})]})}),Y(`tbody`,{children:C.map(e=>Y(`tr`,{children:[Y(`td`,{children:(x.find(t=>t.template===e.name)||{}).name||e.name}),Y(`td`,{children:e.lang===`hi`?`Hindi`:e.lang===`en`?`English`:e.lang}),Y(`td`,{children:[e.status===`APPROVED`?`✅ Approved`:e.status===`REJECTED`?`❌ Refused `+(e.why||``):`⏳ `+String(e.status||``).toLowerCase(),e.category?Y(`span`,{class:`muted`,style:`font-size:10px`,children:[` `,e.category.toLowerCase()]}):``]})]},e.name+e.lang))})]})]}),Y(an,{people:v,busy:l,ask:g,toast:n,connected:a.connected}),Y(`h2`,{children:`Your checklist: approve each feature`}),Y(`p`,{class:`small muted`,style:`margin-top:-6px`,children:`Read the message, send yourself a test, then tick. Untick any time to stop that one.`}),x.map(e=>Y(dn,{f:e,st:a,busy:l,ask:g,toast:n,tplList:C},e.id)),Y(`h2`,{children:`Last messages`}),Y(`div`,{class:`card`,children:[(a.log||[]).length===0&&Y(`p`,{class:`small muted`,children:`None yet.`}),(a.log||[]).slice(0,20).map((e,t)=>Y(`div`,{class:`row small`,style:`padding:3px 0`,children:[Y(`span`,{class:`grow`,children:[e.feature===`in`?`⬅️ From `+e.to:`➡️ `+(e.feature===`hello`?`Test`:(x.find(t=>t.id===e.feature)||{}).name||e.feature)+` to `+e.to,e.test?` (test)`:``]}),Y(`span`,{class:`muted`,children:[e.status,e.err?`: `+e.err:``,` · `,tn(e.at)]})]},t)),a.hookError&&Y(`p`,{class:`small warn`,children:[`Last problem with a message coming in: `,a.hookError]})]})]})}function an({people:e,busy:t,ask:n,toast:r,connected:i}){let a=e.filter(e=>e.consent===`yes`&&e.id),[o,s]=K(``),c=o||(a.find(e=>e.role===`owner`)||a[0]||{}).id||``;async function l(){let e=await n(`waHello`,{person:c},`hello`);e&&r(e.sent?`Test sent to `+e.to+`.`:`Not sent: `+(nn[e.why]||e.why))}return Y(`div`,{class:`card`,children:[Y(`b`,{children:`Test the number`}),Y(`p`,{class:`small muted`,style:`margin:4px 0 6px`,children:`Sends “Test from Tashi Creation”. It works before Meta approves your messages, but only to a phone that sent a WhatsApp to the factory number in the last 24 hours: send Hi from it first.`}),a.length===0?Y(`p`,{class:`small muted`,children:`Nobody on the list has sent Hi yet.`}):Y(J,{children:[Y(`select`,{value:c,onChange:e=>s(e.target.value),disabled:!!t,children:a.map(e=>Y(`option`,{value:e.id,children:[e.name,` · `,e.phone]},e.id))}),Y(`button`,{class:`btn small alt`,style:`margin-top:8px`,disabled:!!t||!i||!c,onClick:l,children:t===`hello`?`Sending…`:`Send a test`})]})]})}function on({n:e,title:t,open:n,onToggle:r,done:i,children:a}){return Y(`div`,{class:`card`,children:[Y(`button`,{class:`linkrow`,onClick:r,children:[i?`✅`:e+`.`,` `,t,` `,Y(`span`,{children:n?`▲`:`▼`})]}),n&&Y(`div`,{style:`margin-top:8px`,children:a})]})}function sn({label:e,text:t,toast:n}){return Y(`div`,{style:`margin:6px 0`,children:[Y(`div`,{class:`small muted`,children:e}),Y(`div`,{class:`row`,children:[Y(`code`,{class:`grow small`,style:`word-break:break-all`,children:t}),Y(`button`,{class:`btn small alt`,onClick:()=>{try{navigator.clipboard.writeText(t),n(`Copied.`)}catch{n(`Copy it by hand.`)}},children:`Copy`})]})]})}function cn({st:e,url:t,busy:n,ask:r,toast:i}){let[a,o]=K(e.phoneId||``),[s,c]=K(e.wabaId||``),[l,u]=K(``);async function d(){let e=await r(`waSetup`,{phoneId:a.trim(),wabaId:s.trim(),...l.trim()?{accessToken:l.trim()}:{}},`connect`);e&&(u(``),i(e.check&&!/^Meta said/.test(e.check)?`Connected: `+e.check:e.check||`Saved.`))}return Y(J,{children:[Y(`p`,{class:`small muted`,children:`From Meta's WhatsApp Manager (API Setup page): the Phone number ID, the WhatsApp Business Account ID, and the System User's access token.`}),Y(`label`,{class:`small`,children:`Phone number ID`}),Y(`input`,{inputMode:`numeric`,value:a,onInput:e=>o(e.target.value),placeholder:`e.g. 1234567890123`}),Y(`label`,{class:`small`,children:`WhatsApp Business Account ID`}),Y(`input`,{inputMode:`numeric`,value:s,onInput:e=>c(e.target.value),placeholder:`e.g. 9876543210987`}),Y(`label`,{class:`small`,children:[`Access token `,e.hasToken?`(saved; type only to change it)`:``]}),Y(`input`,{type:`password`,autoComplete:`off`,value:l,onInput:e=>u(e.target.value),placeholder:e.hasToken?`••••••••`:`Paste the token here`}),Y(`button`,{class:`btn`,disabled:!!n||!a.trim()||!e.hasToken&&!l.trim(),onClick:d,children:n===`connect`?`Checking with Meta…`:`Save and check`}),e.connected&&Y(ln,{st:e,busy:n,ask:r,toast:i}),Y(`p`,{class:`small muted`,style:`margin-top:10px`,children:[`Then in Meta › WhatsApp › Configuration › Webhook, paste these two and subscribe to `,Y(`b`,{children:`messages`}),`:`]}),Y(sn,{label:`Callback URL`,text:(t||`https://script.google.com/…/exec`)+`?wa=`+e.hook,toast:i}),Y(sn,{label:`Verify token`,text:e.verify,toast:i}),Y(`p`,{class:`small muted`,children:`Keep the callback URL private: it is the key that lets Meta pass messages to the app.`})]})}function ln({st:e,busy:t,ask:n,toast:r}){let[i,a]=K(``);async function o(){let e=await n(`waRegister`,{pin:i},`register`);e&&(a(``),e.regError?r(`Meta said: `+e.regError):r(e.subError?`Registered. Linking messages: `+e.subError:`Registered: the number is ready, and messages will come to the app.`))}return Y(`div`,{style:`margin-top:10px`,children:[Y(`b`,{class:`small`,children:e.registered?`✅ Number registered for the app`:`Register the number for the app`}),Y(`p`,{class:`small muted`,style:`margin:4px 0`,children:[`Pick a 6-digit PIN and write it down somewhere safe: Meta asks for it to move or delete the number. `,e.registered?`Register again only if Meta says the number is not registered.`:``]}),Y(`div`,{class:`row`,children:[Y(`input`,{class:`grow`,inputMode:`numeric`,maxLength:6,value:i,onInput:e=>a(e.target.value.replace(/\D/g,``).slice(0,6)),placeholder:`6-digit PIN`}),Y(`button`,{class:`btn small`,disabled:!!t||i.length!==6,onClick:o,children:t===`register`?`Registering…`:`Register`})]})]})}function un({st:e,busy:t,ask:n,workers:r}){let[i,a]=K(()=>(e.people||[]).map(e=>({...e}))),[o,s]=K(-1),c=(e,t)=>a(i.map((n,r)=>r===e?{...n,...t}:n)),[l,u]=K({name:``,phone:``,role:`repair`,lang:`en`,workerId:``,inPerson:!1,noApp:!1}),d=JSON.stringify(i.map(f))!==JSON.stringify((e.people||[]).map(f));function f(e){return{name:e.name,phone:e.phone,role:e.role,lang:e.lang,workerId:e.workerId||``,inPerson:e.inPerson===void 0?e.consentHow===`in person`:!!e.inPerson,noApp:e.role===`repair`&&!!e.noApp}}async function p(){let e=await n(`waPeopleSave`,{people:i.map(f)},`people`);e&&(s(-1),a(e.people.map(e=>({...e}))))}let m=e=>e.consent===`stop`?`⛔ sent STOP`:e.inPerson||e.inPerson===void 0&&e.consentHow===`in person`?`✅ said yes in person`:e.consent===`yes`?`✅ said Hi`:`⏳ waiting for Hi`;return Y(J,{children:[Y(`p`,{class:`small muted`,children:`Each person sends “Hi” from their own WhatsApp to the factory number once. That is their yes; until then nothing goes to them. STOP takes them off. If someone told you yes in person (Meta allows that), tick “yes in person” instead.`}),i.map((e,n)=>Y(`div`,{class:`row small`,style:`padding:4px 0;border-bottom:1px solid #eee;flex-wrap:wrap`,children:[Y(`span`,{class:`grow`,children:[Y(`b`,{children:e.name}),` · `,Qt(e.role),` · `,$t(e.lang),Y(`br`,{}),Y(`span`,{class:`muted`,children:[`+`,e.phone,` · `,e.consent?m(e):`new`]}),e.role===`repair`&&Y(`label`,{class:`small`,style:`display:block`,children:[Y(`input`,{type:`checkbox`,checked:!!e.noApp,onChange:e=>a(i.map((t,r)=>r===n?{...t,noApp:e.target.checked}:t))}),` No Job card app: breakdowns reach him at once`]})]}),e.consent!==`yes`||e.consentHow===`in person`||e.inPerson?Y(`label`,{class:`small`,style:`white-space:nowrap`,children:[Y(`input`,{type:`checkbox`,checked:e.inPerson===void 0?e.consentHow===`in person`:!!e.inPerson,disabled:e.consent===`stop`,onChange:e=>a(i.map((t,r)=>r===n?{...t,inPerson:e.target.checked}:t))}),` yes in person`]}):null,Y(`button`,{class:`btn small alt`,disabled:!!t,onClick:()=>o===n?d?p():s(-1):s(n),children:o===n?d?t===`people`?`Saving…`:`Save`:`Done`:`Edit`}),Y(`button`,{class:`btn small alt`,onClick:()=>{s(-1),a(i.filter((e,t)=>t!==n))},children:`Remove`}),o===n&&Y(`div`,{style:`flex-basis:100%;padding:6px 0`,children:[Y(`input`,{value:e.name,onInput:e=>c(n,{name:e.target.value}),placeholder:`Name`}),Y(`input`,{inputMode:`tel`,value:e.phone,onInput:e=>c(n,{phone:e.target.value}),placeholder:`WhatsApp mobile, 10 digits`}),Y(`div`,{class:`chips`,children:Zt.map(([t,r])=>Y(`button`,{class:e.lang===t?`on`:``,onClick:()=>c(n,{lang:t}),children:r},t))}),Y(`p`,{class:`small muted`,style:`margin:4px 0 0`,children:`A new number has to send Hi once again. A new name or language keeps their Hi. Tap Save to keep the change.`})]})]},e.id||n)),Y(`h3`,{style:`margin-bottom:4px`,children:`Add a person`}),Y(`input`,{value:l.name,onInput:e=>u({...l,name:e.target.value}),placeholder:`Name`}),Y(`input`,{inputMode:`tel`,value:l.phone,onInput:e=>u({...l,phone:e.target.value}),placeholder:`WhatsApp mobile, 10 digits`}),Y(`div`,{class:`chips`,style:`flex-wrap:wrap`,children:Xt.map(([e,t])=>Y(`button`,{class:l.role===e?`on`:``,onClick:()=>u({...l,role:e}),children:t},e))}),Y(`div`,{class:`chips`,children:Zt.map(([e,t])=>Y(`button`,{class:l.lang===e?`on`:``,onClick:()=>u({...l,lang:e}),children:t},e))}),(l.role===`repair`||l.role===`supervisor`)&&Y(`select`,{value:l.workerId,onChange:e=>u({...l,workerId:e.target.value,name:l.name||(r.find(t=>t.id===e.target.value)||{}).name||``}),children:[Y(`option`,{value:``,children:`Which worker is this? (for breakdowns)`}),r.map(e=>Y(`option`,{value:e.id,children:e.name},e.id))]}),Y(`label`,{class:`row small`,style:`gap:8px;margin:6px 0`,children:[Y(`input`,{type:`checkbox`,checked:l.inPerson,onChange:e=>u({...l,inPerson:e.target.checked})}),` They told me yes in person`]}),l.role===`repair`&&Y(`label`,{class:`row small`,style:`gap:8px;margin:6px 0`,children:[Y(`input`,{type:`checkbox`,checked:l.noApp,onChange:e=>u({...l,noApp:e.target.checked})}),` No Job card app: breakdowns reach him on WhatsApp at once`]}),Y(`button`,{class:`btn alt`,disabled:!l.name.trim()||l.phone.replace(/\D/g,``).length<10||l.role===`repair`&&!l.workerId,onClick:()=>{a(i.concat([{...l,name:l.name.trim()}])),u({name:``,phone:``,role:l.role,lang:l.lang,workerId:``,inPerson:!1,noApp:!1})},children:`Add to the list`}),l.role===`repair`&&!l.workerId&&Y(`p`,{class:`small muted`,children:`Pick which worker this is, so breakdowns of his kind reach him.`}),Y(`button`,{class:`btn`,style:`margin-top:8px`,disabled:!!t||!d,onClick:p,children:t===`people`?`Saving…`:d?`Save the list`:`List saved`})]})}function dn({f:e,st:t,busy:n,ask:r,toast:i,tplList:a}){let[o,s]=K(`en`),c=!!(t.approved&&t.approved[e.id]),l=e.template?a.filter(t=>t.name===e.template):[],u=(t.people||[]).filter(e=>e.consent===`yes`&&e.id),[d,f]=K(``),p=d||(u.find(e=>e.role===`owner`)||u[0]||{}).id||``;async function m(){let t=await r(`waTest`,{feature:e.id,person:p},`test-`+e.id);t&&i(t.sent?`Test sent to `+(t.to||`WhatsApp`)+(t.lang?` in `+$t(t.lang):``)+`.`:`Not sent: `+(nn[t.why]||t.why))}return Y(`div`,{class:`card`,children:[Y(`div`,{class:`row`,children:[Y(`b`,{class:`grow`,children:e.name}),Y(`span`,{class:`small muted`,children:e.who})]}),Y(`p`,{class:`small`,style:`margin:6px 0`,children:e.what}),Y(`div`,{class:`chips`,children:Zt.map(([e,t])=>Y(`button`,{class:o===e?`on`:``,onClick:()=>s(e),children:t},e))}),Y(`div`,{class:`small`,style:`background:#e7f7e2;border-radius:8px;padding:8px;margin:6px 0;white-space:pre-wrap`,children:en((e.words||{})[o]||(e.words||{}).en,e.example)}),Y(`p`,{class:`small muted`,style:`margin:4px 0`,children:e.template?l.length?`Meta: `+l.map(e=>(e.lang===`hi`?`Hindi `:`English `)+(e.status===`APPROVED`?`✅`:e.status===`REJECTED`?`❌`:`⏳`)).join(`, `)+(l[0].category?` · `+l[0].category.toLowerCase():``):`Needs Meta’s approval (step 3) for people who haven’t written in 24 hours.`:`Free: it only answers, so no Meta approval needed.`}),Y(`div`,{class:`row`,style:`gap:6px`,children:[Y(`button`,{class:`btn small alt`,disabled:!!n||!t.connected||!p,onClick:m,children:n===`test-`+e.id?`Sending…`:`Send a test to`}),Y(`select`,{class:`small`,value:p,disabled:!!n||!u.length,onChange:e=>f(e.target.value),style:`max-width:50%`,children:[u.length===0&&Y(`option`,{value:``,children:`Nobody has sent Hi yet`}),u.map(e=>Y(`option`,{value:e.id,children:[e.name,` · `,$t(e.lang)]},e.id))]})]}),e.id===`warper`&&Y(fn,{st:t,busy:n,ask:r,toast:i}),Y(`label`,{class:`row`,style:`margin-top:8px;gap:8px`,children:[Y(`input`,{type:`checkbox`,checked:c,disabled:!!n,onChange:t=>r(`waApprove`,{feature:e.id,on:t.target.checked},`ok-`+e.id).then(n=>n&&i(t.target.checked?e.name+` approved.`:e.name+` stopped.`))}),Y(`b`,{children:c?`Approved: this one may send`:`I approve this feature`})]}),c&&t.approved[e.id].at&&Y(`p`,{class:`small muted`,style:`margin:2px 0 0`,children:[`Approved `,new Date(t.approved[e.id].at).toLocaleDateString(`en-IN`),`.`]})]})}function fn({st:e,busy:t,ask:n,toast:r}){let[i,a]=K(String(e.warperDays||5));return Y(`div`,{class:`row`,style:`gap:8px;margin-top:8px;align-items:center`,children:[Y(`span`,{class:`small`,children:`Tell him when a beam has fewer than`}),Y(`input`,{type:`number`,inputMode:`numeric`,min:`1`,max:`30`,value:i,style:`width:64px`,onInput:e=>a(e.target.value)}),Y(`span`,{class:`small`,children:`days left`}),Y(`button`,{class:`btn small alt`,disabled:!!t,onClick:()=>{let e=Math.round(Number(i));if(!(e>=1&&e<=30))return r(`Type a number of days from 1 to 30.`);n(`waSetup`,{warperDays:e},`warper-days`).then(t=>t&&r(`The warper is told when a beam has fewer than `+e+` days left.`))},children:t===`warper-days`?`Saving…`:`Save`})]})}var pn=e=>`₹`+Number(e||0).toLocaleString(`en-IN`),mn=e=>!e||e<=`2000-01-01`?`from the start`:`from `+x(e),hn=e=>!!e.listStart&&e.listStart!==`empty`,gn=(e,t)=>e.map(e=>e.amount===0?`stopped `+mn(e.from):pn(e.amount)+(t?` `+t:``)+` `+mn(e.from)).join(` · `);function _n({ctx:e}){let{pd:t,data:n,start:r,today:i,name:a,setName:o,access:s}=e,[c,l]=K(e.startSheet||``);q(()=>{e.startSheet&&typeof history<`u`&&history.replaceState(null,``,location.pathname+location.search)},[]);let[u,d]=K(!1),f=n.designList.filter(e=>e.active!==!1),p=f.filter(e=>_(t.prices[e.id],i)!==null).length,m=t.settings,h=!m.listStart&&!t.expenses.length?`Start it`:hn(m)&&!m.listChecked?`Check it`:t.expenses.length+` items`,g=_(m.power,i),v=()=>l(``);return Y(`div`,{class:`page`,children:[Y(`div`,{class:`card`,children:[Y(`button`,{class:`linkrow`,onClick:()=>l(`prices`),children:[`🏷️ Prices per meter `,Y(`span`,{class:p<f.length?`needs`:``,children:[p,`/`,f.length,` set ›`]})]}),Y(`button`,{class:`linkrow`,onClick:()=>l(`expenses`),children:[`🧾 Expense list `,Y(`span`,{class:/Start|Check/.test(h)?`needs`:``,children:[h,` ›`]})]}),Y(`button`,{class:`linkrow`,onClick:()=>l(`power`),children:[`⚡ Electricity `,Y(`span`,{children:[`reading × ₹`,g===null?200:g,` ›`]})]}),Y(`button`,{class:`linkrow`,onClick:()=>l(`cats`),children:[`📒 Cashbook categories `,Y(`span`,{children:`›`})]}),Y(`button`,{class:`linkrow`,onClick:()=>l(`bankcats`),children:[`🏦 Bank categories `,Y(`span`,{children:`›`})]}),Y(`button`,{class:`linkrow`,onClick:()=>l(`start`),children:[`📅 P&L starts on `,Y(`span`,{children:[x(r),` ›`]})]}),Y(`button`,{class:`linkrow`,onClick:()=>l(`history`),children:[`🕘 Change history `,Y(`span`,{children:`›`})]})]}),(s.master||s.legacy)&&Y(`div`,{class:`card`,children:[Y(`button`,{class:`linkrow`,onClick:()=>l(`logins`),children:[`🔐 Logins `,Y(`span`,{children:`who may see, add, edit or delete ›`})]}),s.master&&Y(Dn,{ctx:e,open:l,again:c})]}),s.person?Y(`div`,{class:`card`,children:[Y(`h2`,{children:`Your name`}),Y(`p`,{class:`muted`,style:`margin-top:-4px`,children:[`What you save is marked `,Y(`b`,{children:a}),`, the name of your login. `,s.master?`You can change it in P&L › Setup › Logins.`:`The owner can change it in P&L › Setup › Logins.`]})]}):Y(`div`,{class:`card`,children:[Y(`h2`,{children:`This phone`}),Y(`p`,{class:`muted`,style:`margin-top:-4px`,children:[`Changes from this phone are marked `,Y(`b`,{children:a}),`.`]}),u?Y(B,{current:a,onPick:e=>(o(e),d(!1))}):Y(`button`,{class:`btn small alt`,onClick:()=>d(!0),children:`Change name`})]}),s.sees(`sal_`)&&Y(`a`,{class:`btn alt linkbtnblock`,href:`../salary/`,children:`Open the Salary app`}),(s.sees(`cash_`)||s.sees(`bank_`))&&Y(`a`,{class:`btn alt linkbtnblock`,href:`../`,children:`Open the Cashbook`}),X.mode===`firebase`&&Y(`button`,{class:`btn alt`,onClick:()=>X.signOut(),children:`Sign out`}),X.mode===`local`&&Y(`p`,{class:`small muted`,children:`Trial mode: data stays in this browser only.`}),c===`prices`&&Y(vn,{ctx:e,onClose:v}),c===`expenses`&&Y(bn,{ctx:e,onClose:v}),c===`power`&&Y(Sn,{ctx:e,onClose:v}),c===`cats`&&Y(wn,{ctx:e,onClose:v}),c===`bankcats`&&Y(Cn,{ctx:e,onClose:v}),c===`start`&&Y(Tn,{ctx:e,onClose:v}),c===`history`&&Y(En,{onClose:v}),c===`logins`&&Y(Lt,{ctx:e,onClose:v}),c===`drive`&&Y(Ht,{ctx:e,onClose:v}),c===`rules`&&Y(Wt,{ctx:e,onClose:v}),c===`alert`&&Y(qt,{ctx:e,onClose:v}),c===`backup`&&Y(Yt,{ctx:e,onClose:v}),c===`whatsapp`&&Y(rn,{ctx:e,onClose:v})]})}function vn({ctx:e,onClose:t}){let{data:n,pd:r,today:i}=e,[a,o]=K(null);if(a)return Y(yn,{ctx:e,design:a,onBack:()=>o(null),onClose:t});let s=de(n.designList.filter(e=>e.active!==!1)),c=de(n.designList.filter(e=>e.active===!1)),l=e=>{let t=_(r.prices[e.id],i);return Y(`button`,{onClick:()=>o(e),children:[Y(`span`,{class:`grow`,children:[e.name,Y(`br`,{}),Y(`small`,{children:[`wage ₹`,e.rate,`/m`]})]}),t===null?Y(`b`,{class:`out`,children:`Set price`}):Y(`b`,{children:[`₹`,t,`/m`]})]},e.id)};return Y(P,{title:`Prices per meter`,onClose:t,children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`What you earn for each meter woven of a design. Earning = meters × price.`}),Y(`div`,{class:`dlist`,children:s.map(l)}),!s.length&&Y(`div`,{class:`empty`,children:`No designs yet. Add them in the Salary app › More › Designs and rates.`}),c.length>0&&Y(J,{children:[Y(`h3`,{class:`h3`,style:`margin-top:14px`,children:`Switched-off designs`}),Y(`div`,{class:`dlist`,children:c.map(l)})]})]})}function yn({ctx:e,design:t,onBack:n,onClose:r}){let{pd:i,today:a,toast:o,name:s}=e,c=i.prices[t.id]||[],l=_(c,a),[u,d]=K(l===null?``:String(l)),[f,p]=K(c.length?a:h),[m,g]=K(!1),v=c.length?e.can(`pnl`,`edit`):e.can(`pnl`,`add`)||e.can(`pnl`,`edit`);async function y(){if(!(Number(u)>0))return o(`Enter the price.`);if(c.length&&!D(f))return o(`Choose the date it starts.`);g(!0);try{await X.setPrice({designId:t.id,designName:t.name,history:c,from:c.length?f:h,amount:Number(u)},s),o(`Price saved.`),n()}catch(e){o(E(e)),g(!1)}}return Y(P,{title:`Price · `+t.name,onClose:r,children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:[`The workers' wage for this design is ₹`,t.rate,` a meter (Salary app).`]}),Y(`label`,{class:`f`,children:[`Price ₹ per meter`,Y(`input`,{type:`number`,inputMode:`decimal`,value:u,onInput:e=>d(e.target.value)})]}),c.length?Y(`label`,{class:`f`,children:[`From`,Y(`input`,{type:`date`,value:f,onInput:e=>p(e.target.value)}),Y(`small`,{children:`Days before keep the old price.`})]}):Y(`p`,{class:`small muted`,children:`The first price counts for every day.`}),c.length>0&&Y(`p`,{class:`small muted`,children:[`So far: `,gn(c,`/m`)]}),v?Y(`button`,{class:`btn`,disabled:m,onClick:y,children:m?`Saving…`:`Save`}):Y(`p`,{class:`small muted`,children:`This login can see the prices but not change them.`}),Y(`button`,{class:`linkbtn`,onClick:n,children:`‹ Back to the prices`})]})}function bn({ctx:e,onClose:t}){let{pd:n,data:r,today:i,toast:a,name:o}=e,[s,c]=K(null),[u,d]=K(!1);if(s)return Y(xn,{ctx:e,item:s===`new`?null:s,onBack:()=>c(null),onClose:t});let f=n.settings,p=n.expenses,m=!!f.listStart||p.length>0,h=e=>Number((r.workerPay[e.id]||{}).amount)||0,v=de(r.workerList.filter(e=>e.active!==!1&&(e.kind===`monthly`||e.kind===`daily`)&&h(e)>0)),y=(e,t)=>{d(!0),Promise.resolve(e).then(()=>a(t)).catch(e=>a(E(e))).then(()=>d(!1))};return m?Y(P,{title:`Expense list`,onClose:t,children:[hn(f)&&!f.listChecked&&Y(`div`,{class:`checkcard`,children:[Y(`b`,{children:`Check this list`}),Y(`p`,{children:`It was started from your old Excel. Check each amount, remove anyone who is also in the Salary app (they're counted from there), and add your EMIs. Then tap List checked.`}),e.can(`pnl`,`edit`)&&Y(`button`,{class:`btn small`,disabled:u,onClick:()=>y(X.markListChecked(o),`Marked as checked.`),children:`List checked`})]}),C(p).map(e=>{let t=v.filter(t=>e===`Fixed salary`&&t.kind===`monthly`||e===`Daily salary`&&t.kind===`daily`),n=p.filter(t=>(t.heading||`Fixed expenses`)===e);return!t.length&&!n.length?null:Y(`div`,{class:`card hcard`,children:[Y(`h3`,{class:`h3`,children:e}),t.map(e=>Y(`div`,{class:`xrow`,children:[Y(`span`,{class:`grow`,children:[e.name,Y(`small`,{children:`Salary app · counted from there`})]}),Y(`b`,{children:[pn(h(e)),` `,e.kind===`monthly`?`a month`:`a day`]})]},e.id)),n.map(e=>{let t=_(e.history,i),n=t===0;return Y(`button`,{class:`xrow`+(n?` stopped`:``),onClick:()=>c(e),children:[Y(`span`,{class:`grow`,children:[e.name,Y(`small`,{children:[g[e.how]||`Monthly`,n?` · stopped`:``]})]}),Y(`b`,{children:t===null?mn((e.history[0]||{}).from):n?`—`:pn(t)+` `+l[e.how]}),Y(`i`,{class:`caret`,children:`›`})]},e.id)})]},e)}),!p.length&&!v.length&&Y(`div`,{class:`empty`,children:`Nothing on the list yet.`}),e.can(`pnl`,`add`)&&Y(`button`,{class:`btn`,onClick:()=>c(`new`),children:`＋ Add an expense`}),Y(`p`,{class:`small muted`,children:`Monthly amounts are divided by the days in the month, daily ones count on the days the looms run, per-meter ones are × the meters woven, and yearly ones are divided by the days in the year. EMIs count in full, as money going out.`})]}):Y(P,{title:`Expense list`,onClose:t,children:[Y(`p`,{style:`margin-top:0`,children:`Your regular costs: fixed salaries, daily salaries, rent, EMIs and the rest. Each one counts on every day, worked out from how often it's paid.`}),e.can(`pnl`,`add`)?Y(`button`,{class:`btn`,disabled:u,onClick:()=>y(X.startList(o),`List started.`),children:`Start the list`}):Y(`p`,{class:`small muted`,children:`Not started yet.`})]})}function xn({ctx:e,item:t,onBack:n,onClose:r}){let{pd:i,today:o,start:s,toast:c,name:u}=e,d=!t,f=C(i.expenses),p=t?_(t.history,o):null,[m,h]=K(t?t.name:``),[v,y]=K(t&&t.heading||`Fixed expenses`),[b,S]=K(``),[w,T]=K(t&&t.how||`month`),[O,k]=K(t&&p?String(p):``),[A,j]=K(d?s:o),[M,N]=K(!1),[F,I]=K(!1),L=v===`__new`?b.trim():v,R=d?e.can(`pnl`,`add`):e.can(`pnl`,`edit`);async function z(e,t){I(!0);try{await e(),c(t),n()}catch(e){c(E(e)),I(!1)}}function B(){let e=Number(O);if(!m.trim())return c(`Enter the name.`);if(!L)return c(`Enter the heading.`);if(!D(A))return c(`Choose the date it counts from.`);if(d)return e>0?z(()=>X.addExpense({name:m.trim(),heading:L,how:w,amount:e,from:A},u),`Added.`):c(`Enter the amount.`);let r=m.trim()!==t.name||L!==(t.heading||`Fixed expenses`)||w!==(t.how||`month`),i=O!==``&&e!==p;return i&&!(e>0)?c(`Enter the amount, or use Stop.`):!r&&!i?n():z(async()=>{r&&await X.editExpense(t,{name:m.trim(),heading:L,how:w},u),i&&await X.changeAmount(t,{from:A,amount:e},u)},`Saved.`)}return Y(P,{title:d?`New expense`:t.name,onClose:r,children:[Y(`fieldset`,{class:`plainset`,disabled:!R,children:[Y(`label`,{class:`f`,children:[`Name`,Y(`input`,{value:m,placeholder:`Loom loan EMI`,onInput:e=>h(e.target.value),maxLength:50})]}),Y(`label`,{class:`f`,children:[`Heading`,Y(`select`,{value:v,onChange:e=>y(e.target.value),children:[f.map(e=>Y(`option`,{value:e,children:e},e)),Y(`option`,{value:`__new`,children:`New heading…`})]})]}),v===`__new`&&Y(`label`,{class:`f`,children:[`New heading`,Y(`input`,{value:b,placeholder:`Repairs`,onInput:e=>S(e.target.value),maxLength:30})]}),Y(`div`,{class:`small muted`,style:`margin-bottom:4px`,children:`How often it's paid`}),Y(`div`,{class:`seg seg4`,children:Object.entries(g).map(([e,t])=>Y(`button`,{class:w===e?`on md`:``,onClick:()=>T(e),children:t},e))}),Y(`p`,{class:`small muted`,style:`margin:-4px 0 10px`,children:[`Counts `,a[w],`.`]}),Y(`label`,{class:`f`,children:[`Amount ₹ `,l[w],Y(`input`,{type:`number`,inputMode:`decimal`,value:O,onInput:e=>k(e.target.value)})]}),Y(`label`,{class:`f`,children:[d?`Counts from`:`New amount from`,Y(`input`,{type:`date`,value:A,onInput:e=>j(e.target.value)}),!d&&Y(`small`,{children:`Days before keep the old amount.`})]}),!d&&t.history.length>0&&Y(`p`,{class:`small muted`,children:[`So far: `,gn(t.history,l[t.how])]})]}),R?Y(`button`,{class:`btn`,disabled:F,onClick:B,children:F?`Saving…`:d?`Add`:`Save`}):Y(`p`,{class:`small muted`,children:`This login can see the list but not change it.`}),R&&!d&&p!==0&&Y(`button`,{class:`btn alt`,style:`margin-top:8px`,disabled:F||!D(A),onClick:()=>z(()=>X.changeAmount(t,{from:A,amount:0},u),`Stopped from `+x(A)+`.`),children:[`Stop from `,D(A)?x(A):`a date`]}),!d&&!M&&e.can(`pnl`,`delete`)&&Y(`button`,{class:`linkbtn out`,onClick:()=>N(!0),children:`Delete from every day, also the past`}),!d&&M&&Y(`div`,{class:`checkcard`,style:`margin-top:10px`,children:[Y(`p`,{style:`margin-top:0`,children:[`This takes `,t.name,` off every day, also the days already counted. To end it from a date instead, use Stop.`]}),Y(`button`,{class:`btn danger`,disabled:F,onClick:()=>z(()=>X.removeExpense(t,u),`Deleted.`),children:[`Delete `,t.name]})]}),Y(`button`,{class:`linkbtn`,style:`display:block`,onClick:n,children:`‹ Back to the list`})]})}function Sn({ctx:e,onClose:t}){let{pd:n,data:r,today:i,toast:a,name:o}=e,s=n.settings.power||[],c=_(s,i),[l,u]=K(String(c===null?200:c)),[d,f]=K(i),[p,m]=K(!1),g=Object.keys(r.days).filter(e=>typeof r.days[e].reading==`number`).sort(),v=g.map((e,t)=>({date:e,r:r.days[e].reading,used:t+1<g.length?Math.round((r.days[g[t+1]].reading-r.days[e].reading)*100)/100:null,next:g[t+1]})).reverse().slice(0,10);async function y(){if(!(Number(l)>0))return a(`Enter the amount.`);m(!0);try{await X.setPowerRate(s,s.length?d:h,Number(l),o),a(`Saved.`),t()}catch(e){a(E(e)),m(!1)}}return Y(P,{title:`Electricity`,onClose:t,children:[Y(`fieldset`,{class:`plainset`,disabled:!(s.length?e.can(`pnl`,`edit`):e.canChange(`pnl`)),children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:[`Each day: (next morning's DGVCL reading − this morning's) × ₹`,c===null?200:c,`, like your old Excel. The supervisor types the reading every morning in the Meter tab of his Production app (the Salary app has the same tab).`]}),Y(`label`,{class:`f`,children:[`₹ for each 1 the reading goes up`,Y(`input`,{type:`number`,inputMode:`decimal`,value:l,onInput:e=>u(e.target.value)})]}),s.length>0&&Y(`label`,{class:`f`,children:[`From`,Y(`input`,{type:`date`,value:d,onInput:e=>f(e.target.value)}),Y(`small`,{children:[`Days before keep the old amount. So far: `,gn(s)]})]}),Y(`button`,{class:`btn`,disabled:p,onClick:y,children:p?`Saving…`:`Save`})]}),Y(`h3`,{class:`h3`,style:`margin-top:16px`,children:`Latest readings`}),Y(`div`,{class:`card`,children:[!v.length&&Y(`div`,{class:`empty`,children:`No readings yet.`}),v.map(e=>Y(`div`,{class:`pl`,children:[Y(`span`,{children:[x(e.date),` · `,e.r]}),Y(`b`,{class:e.used!==null&&e.used<0?`out`:``,children:e.used===null?`waiting for the next`:e.used<0?`went down: check it`:e.used+` used`+(e.next&&e.next!==se(e.date,1)?` (over `+ee(e.date,e.next)+` days)`:``)})]},e.date))]})]})}function Cn({ctx:e,onClose:t}){let{pd:n,toast:r,name:i}=e,a=n.passbook&&n.passbook.g||{},o=u(a.cats).out,c=n.settings.bankCats||{};return Y(P,{title:`Bank categories`,onClose:t,children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`The jacquard bank accounts' and cards' payments (Cashbook › Bank) that count as a P&L cost, by their category. Salary, wages, electricity, rent and loans are off because the Salary app, the meter reading, the expense list and the Loans tab count them; purchases, tax and personal are off too. Money in and moves (cash, own accounts, trading, card payments) never count.`}),Y(`div`,{class:`card`,children:o.map(t=>{let n=s(t,c,a.cats);return Y(`div`,{class:`catline`,children:[Y(`span`,{class:`grow`+(n?``:` off`),children:t}),Y(`button`,{class:`toggle`+(n?` on`:``),disabled:!e.can(`pnl`,`edit`),"aria-label":(n?`Stop counting `:`Count `)+t,onClick:()=>X.setBankCat(t,!n,i).catch(e=>r(E(e))),children:Y(`i`,{})})]},t)})})]})}function wn({ctx:e,onClose:t}){let{book:n,pd:r,toast:i,name:a}=e,o=n.entries||[],s=new Set(Xe(n.categories,o).out.map(e=>e.name));for(let e of o)e.type===`out`&&!e.transferId&&e.category&&s.add(e.category);for(let e of n.supSpends||[])!e.deleted&&e.category&&s.add(e.category);for(let e of[...s])e.trim().toLowerCase()===`given to supervisor`&&s.delete(e);let c=[...s].sort((e,t)=>e.localeCompare(t)),l=r.settings.categories||{};return Y(P,{title:`Cashbook categories`,onClose:t,children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`The jacquard unit's cash-outs that count as a P&L expense. Wages, Salary and Advance are off because the Salary app counts them; electricity, rent and EMIs are off because the meter reading and the expense list count them. Transfers to Viscose and cash given to the supervisor never count; what the supervisor spent (his cash book) counts by its category.`}),Y(`div`,{class:`card`,children:c.map(t=>{let n=me(l,t);return Y(`div`,{class:`catline`,children:[Y(`span`,{class:`grow`+(n?``:` off`),children:t}),Y(`button`,{class:`toggle`+(n?` on`:``),disabled:!e.can(`pnl`,`edit`),"aria-label":(n?`Stop counting `:`Count `)+t,onClick:()=>X.setCategory(t,!n,a).catch(e=>i(E(e))),children:Y(`i`,{})})]},t)})})]})}function Tn({ctx:e,onClose:t}){let{start:n,data:r,today:i,toast:a,name:o}=e,[s,l]=K(n),u=c(r.days);return Y(P,{title:`P&L starts on`,onClose:t,children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:[`Days before this aren't counted.`,u?` The Salary app has entries from `+x(u)+`.`:``]}),Y(`fieldset`,{class:`plainset`,disabled:!e.can(`pnl`,`edit`),children:[Y(`label`,{class:`f`,children:[`Start date`,Y(`input`,{type:`date`,value:s,max:i,onInput:e=>l(e.target.value)})]}),Y(`button`,{class:`btn`,onClick:()=>{if(!D(s)||s>i)return a(`Choose a date up to today.`);X.setStartDate(s,o).then(()=>a(`Saved.`)).catch(e=>a(E(e))),t()},children:`Save`})]})]})}function En({onClose:e}){let[t,n]=K({ready:!1,items:[]});q(()=>xe.watchCol([`log`],n),[]);let i=t.items.filter(e=>/^(pnl|login)-/.test(String(e.action||``))||e.action===`day`&&(e.changes||[]).some(e=>e.startsWith(`DGVCL reading`))).sort((e,t)=>(t.at||0)-(e.at||0)).slice(0,150);return Y(P,{title:`P&L change history`,onClose:e,children:[Y(`p`,{class:`small muted`,style:`margin-top:0`,children:`Prices, the expense list, bank payments, loans, settings, logins and meter readings. The Salary app's More › Change history has these too.`}),Y(`div`,{class:`card`,children:[!t.ready&&Y(`div`,{class:`empty`,children:`Loading…`}),t.ready&&!i.length&&Y(`div`,{class:`empty`,children:`No changes yet.`}),i.map(e=>Y(`div`,{class:`hist`,children:[Y(`div`,{class:`small muted`,children:e.at?r(e.at):``}),Y(`div`,{children:et(e)})]},e.id))]})]})}function Dn({ctx:e,open:t,again:n}){let{logins:r}=Qe(),i=L(e,r,n),a=i.st,o=!!a&&a.version>0&&a.version<56,s=!i.on||!a?`›`:a.rules===`same`?`up to date ›`:a.rules===`old`?`Update ›`:`›`;return Y(J,{children:[Y(`button`,{class:`linkrow`,onClick:()=>t(`rules`),children:[`🛡️ Safety rules `,Y(`span`,{class:a&&a.rules===`old`?`needs`:``,children:s})]}),Y(`button`,{class:`linkrow`,onClick:()=>t(`drive`),children:[`☁️ Google Drive `,Y(`span`,{class:o?`needs`:``,children:o?`Update the script ›`:`photos, statement files, notifications ›`})]}),Y(`button`,{class:`linkrow`,onClick:()=>t(`alert`),children:[`🌙 Evening check `,Y(`span`,{children:`problems only, to your phone ›`})]}),Y(`button`,{class:`linkrow`,onClick:()=>t(`backup`),children:[`💾 Weekly backup `,Y(`span`,{children:`a copy of everything in Google Drive ›`})]}),Y(`button`,{class:`linkrow`,onClick:()=>t(`whatsapp`),children:[`💬 WhatsApp `,Y(`span`,{children:`the factory number, each feature off until you approve it ›`})]})]})}var On=[{id:`month`,icon:`📊`,label:`Month`},{id:`loans`,icon:`🏦`,label:`Loans`},{id:`links`,icon:`🔗`,label:`Links`},{id:`setup`,icon:`🛠️`,label:`Setup`}];function kn({ctx:e,code:t}){return Y(`div`,{class:`page`,children:Y(`div`,{class:`card`,children:[Y(`h2`,{children:`One step in Firebase first`}),Y(`p`,{class:`small muted`,style:`margin-top:-4px`,children:[`Firebase refused the P&L's data (`,t,`).`]}),e.access.master||e.access.legacy?Y(Ze,{ctx:e,logins:e.access.logins,why:`Paste the new safety rules once in Firebase, then reopen this app.`}):Y(`p`,{class:`small muted`,children:`Ask the master login to check the safety rules in Firebase.`})]})})}var An=()=>typeof location<`u`&&[`#logins`,`#drive`].includes(location.hash)?location.hash.slice(1):``;function jn({user:n}){let r=Ue(n),i=r.ready&&r.can(`pnl`),a=e=>[`logins`,`drive`].includes(e)?`setup`:e===`day`||On.some(t=>t.id===e)?e:``,[o,s]=K(()=>a(Ke())||`month`);Ge(e=>a(e)&&s(a(e)));let[c,l]=K(O()),u=r.person||c,d=e(),[f,p]=K(ke),{data:m,pd:h,book:g,input:_,start:y,ready:b,err:x}=Ee(i,d,f),[S,C]=K(d),w=e=>{p(e);try{localStorage.setItem(De,e)}catch{}},[T,E]=v();if(q(()=>{document.documentElement.dataset.unit=`jacquard`},[]),!r.ready)return Y(R,{});if(!i)return Y(`div`,{class:`center`,children:[Y(`h2`,{style:`text-align:center`,children:`No access`}),Y(`p`,{class:`muted`,style:`text-align:center`,children:`This login can't open the P&L. The master login ticks what each login may do here, in Setup › Logins.`}),Y(`button`,{class:`btn alt`,onClick:()=>xe.signOut(),children:`Sign out`})]});if(!u)return Y(`div`,{class:`center`,children:[Y(`h2`,{style:`text-align:center`,children:`Who is using this phone?`}),Y(`p`,{class:`muted`,style:`text-align:center;margin-top:0`,children:`Every change from this phone will show this name.`}),Y(B,{current:``,onPick:e=>(pe(e),l(e))})]});let D={data:m,pd:h,book:g,input:_,today:d,start:y,toast:E,name:u,setName:e=>(pe(e),l(e)),date:S,setDate:C,pick:e=>{C(e),s(`day`),window.scrollTo(0,0)},goTab:s,loanView:f,setLoanView:w,access:r,can:r.can,canChange:r.canChange,user:n,startSheet:r.master?An():``},k;return k=h.error?Y(kn,{ctx:D,code:String(h.error)}):x?Y(`div`,{class:`page`,children:Y(`div`,{class:`card`,children:[`Can't open the salary or cashbook data (`,String(x.error),`).`]})}):b?Y(o===`day`?it:o===`month`?mt:o===`loans`?xt:o===`links`?Nt:_n,{ctx:D}):Y(R,{}),Y(`div`,{class:`shell`,children:[Y(`div`,{class:`sb-shim`}),Y(`div`,{class:`top`,children:[Y(`div`,{class:`apptitle`,children:`Tashi Creation · P&L`}),Y(`div`,{class:`top-sub`,children:[Y(`span`,{children:t(d)}),Y(tt,{access:r,here:`pnl`,local:X.mode===`local`}),Y(`span`,{children:X.mode===`local`?`Trial`:u})]})]}),k,Y(`div`,{class:`tabs`,children:On.map(e=>Y(`button`,{class:o===e.id||o===`day`&&e.id===`month`?`on`:``,onClick:()=>s(e.id),children:[Y(`span`,{class:`ic`,children:e.icon}),e.label]},e.id))}),Y(Je,{tab:o}),T]})}function Mn(){let[e,t]=K(void 0);return q(()=>xe.onAuth(t),[]),e===void 0?Y(R,{}):e===null?Y(We,{}):Y(jn,{user:e})}he(Y(Mn,{}),document.getElementById(`app`)),`serviceWorker`in navigator&&navigator.serviceWorker.register(`/cashbook/sw.js`).catch(()=>{});