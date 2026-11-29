/* ==== The supplier's side (Package C, R25: supplier profit and chain profit under each contract) ====
 * A closed panel in the Director Track's Board room. Display only: the engine, the results, the codes and the saved games are untouched.
 * A buyback contract (10b-buyback.js) adds the price rise the supplier receives on every bike it sold you, and takes away what it pays for the bikes returned to it less the value it recovers on them (the bike's leftover value, clearUnit).
 * The game has no supplier costs, so this is a labelled MODEL, not data. For supplier i making q thousand bikes at the game's delivered cost per bike p (unit cost plus speed premium):
 *   income  = q x p + the sign-up fee + change fees + the money its contract moves (fee, deposit lost, shortfall payment, the flexibility premium, less any rebate and the financing of a deposit)
 *   costs   = variable cost SUPM.vc x q x p  +  capacity cost: F x (its monthly capacity x the months the buyer used it + any reserved capacity x the 6 reserved months)
 * with F chosen so that a supplier running at SUPM.util of its capacity earns a gross margin of SUPM.gm: F = p x (1 - vc - gm) x util, per bike of monthly capacity per month.
 * The 12% sits between a small contract maker (Ideal Bike, 4.6% gross margin in 2024) and the largest group (Giant, 19.0% in 2024 and 19.8% in 2025).
 * The game does not separate freight and tariffs from the supplier's price, so the supplier's income here is overstated by that amount.
 * Each contract is judged the way the Board judges it for the buyer: the year is compared with the same year without that contract (for a capacity reservation, with the bikes above the base capacity
 * not made). You + supplier = the two firms together; money paid from one to the other cancels in that column, so a contract that only moves money (take-or-pay, flexibility) is exactly zero for the pair. */
const SUPM={vc:0.80,gm:0.12,util:0.75};
const supCapF=p=>p*(1-SUPM.vc-SUPM.gm)*SUPM.util;
const SUP_CONNAME={cap:"Capacity reservation",qf:"Quantity flexibility",top:"Take-or-pay"};
function supView(i,prod,c,extraFees){
  const pr=prod[i];let rev=0,units=0,used=0;
  KEYS.forEach(k=>{const p=costOf(k,i);pr[k].forEach(q=>{if(q>1e-9){rev+=q*p;units+=q;}});});
  for(let t=0;t<12;t++)if(planMonth(pr,t)>1e-9)used++;
  const pbar=units>0?rev/units:contractCbar(i),R0=(c&&c.type==="cap")?c.R:0;
  const vcost=rev*SUPM.vc,capCost=supCapF(pbar)*(SUPS[i].cap*used+R0*CON.cap.months);
  const cc=c?contractCosts(prod,{contract:SUPS.map((s,j)=>j===i?c:null)},null,i):{fee:0,fin:0,forfeit:0,short:0,rebate:0};
  const prem=(c&&c.type==="qf")?units*CON.qf.prem:0,signup=(units>0&&G.used[i])?SUPS[i].K:0;
  const chg=(G.revs||[]).filter(r=>r.i===i&&r.kind==="change").reduce((s,r)=>s+r.fee,0)+(extraFees||0);
  const money=cc.fee+cc.fin+cc.forfeit+cc.short-cc.rebate+prem+signup+chg+tbSupplierMoney(i,c);   // a buyback contract: the price rise it receives, less what it pays for the bikes returned net of what it recovers on them
  return {bikes:units,rev,vcost,capCost,money,income:rev+money,costs:vcost+capCost,profit:rev-vcost-capCost+money};
}
function supBoardCalc(R){
  if(!G.act||!R||R.y!==G.y||!G.prod)return null;
  const rows=[];SUPS.forEach((s,i)=>{const v=supView(i,G.prod,(G.act.contract&&G.act.contract[i])||null,0);if(v.bikes>0)rows.push({i,v});});
  const cons=boardDecisions(R).filter(d=>d.kind==="contract").map(d=>{
    const c=G.act.contract[d.i];let cp=G.prod;
    if(d.ctype==="cap"){cp=JSON.parse(JSON.stringify(G.prod));const cap=SUPS[d.i].cap;for(let t=0;t<12;t++){const tot=planMonth(cp[d.i],t);if(tot>cap){const f=cap/tot;KEYS.forEach(k=>{cp[d.i][k][t]*=f;});}}}
    const w=supView(d.i,G.prod,c,0),wo=supView(d.i,cp,null,(G.act.saved&&G.act.saved[d.i])||0),sup=w.profit-wo.profit;
    return {d,you:d.v,sup,chain:d.v+sup,w,wo};});
  return {rows,cons};
}
function supHTML(c){
  const t1=c.rows.map(({i,v})=>`<tr><td class="l">${SUPS[i].n}</td><td>${num(v.bikes,0)}k</td><td>${M$(v.income)}</td><td>${M$(v.costs)}</td><td><b>${M$(v.profit)}</b></td></tr>`).join("");
  const t2=c.cons.length?`<h4>What each contract did, against the same year without it</h4>
    <div class="scroll"><table class="tbl pq-tbl"><caption class="sronly">Effect of each contract on you, on the supplier and on the two together</caption><thead><tr><th scope="col" class="l">Contract</th><th scope="col" class="uc">You</th><th scope="col" class="uc">Supplier</th><th scope="col" class="uc">Both</th></tr></thead><tbody>${c.cons.map(x=>`<tr><td class="l">${SUP_CONNAME[x.d.ctype]||x.d.ctype}, ${SUPS[x.d.i].n}</td><td>${sgn$(x.you)}</td><td>${sgn$(x.sup)}</td><td><b>${sgn$(x.chain)}</b></td></tr>`).join("")}</tbody></table></div>
    <p class="pq-note good">Money you pay the supplier is money it receives, so it cancels in the last column. What is left is real: bikes made and sold that could not otherwise have been, and capacity paid for but not used. A contract that only moves money, such as take-or-pay or flexibility, is exactly zero for the two of you together. It shifts who carries the risk, not how much the pair earns.</p>`
    :`<p class="pq-note">You signed no supplier contract this year. With one, this panel shows what it did for you, for the supplier and for the two of you together.</p>`;
  return `<details class="pq" data-pq-id="sup"${PQ.open.sup?" open":""}><summary><b>The supplier\u2019s side of your year</b><span class="sub">What your orders were worth to each supplier, and what each contract did for the pair of you</span></summary><div class="pq-b">
    <div class="scroll"><table class="tbl pq-tbl sup-t1"><caption class="sronly">What your orders were worth to each supplier in the model</caption><thead><tr><th scope="col" class="l">Supplier</th><th scope="col" class="uc">Bikes</th><th scope="col" class="uc">Income</th><th scope="col" class="uc">Costs</th><th scope="col" class="uc">Profit</th></tr></thead><tbody>${t1}</tbody></table></div>
    ${t2}
    <p class="tag2">${pqPill("C")} The game does not model the supplier\u2019s costs, so this is an assumption: variable cost ${Math.round(SUPM.vc*100)}% of the price, and a capacity cost that gives a ${Math.round(SUPM.gm*100)}% gross margin at ${Math.round(SUPM.util*100)}% use. That sits between Ideal Bike (4.6% in 2024) and Giant (19.0% in 2024, 19.8% in 2025). The game\u2019s delivered cost per bike is treated as the supplier\u2019s price, so its income is slightly overstated.</p></div></details>`;
}
function supRender(R){const h=$("#supB");if(!h)return;h.innerHTML="";if(!G.act||!R||R.y!==G.y)return;const c=supBoardCalc(R);if(!c||!c.rows.length)return;h.innerHTML=supHTML(c);}

/* ---------- the Guide calculator: who gains from a contract? ----------
 * The same contract formulas (CON, as in contractCosts) and the same supplier model (SUPM) as the Board room panel, on one fixed illustrative case that works for every student, on either track:
 * a Qingdao-like supplier (capacity SUPS0[0].cap a month, 5 production months), a plan that is 70% Commuter and 30% Trail, and every bike made sells at list price.
 * The contract is compared with no contract at the same inputs (without a capacity reservation the supplier can make only its base capacity). Sign-up and change fees are left out: they are the same either way.
 * You = sales less what you pay the supplier less the contract's money; Supplier = its income less its costs (the model); Both = You + Supplier, in which money paid from one to the other cancels. */
const CCQ={type:"none",plan:60,make:60};
const CC_OPTS=[["none","No contract"],["cap5","Capacity reservation, +5k a month"],["cap10","Capacity reservation, +10k a month"],["top0","Take-or-pay, 70% of capacity"],["top1","Take-or-pay, 85% of capacity"],["top2","Take-or-pay, 100% of capacity"],["qf","Quantity flexibility"]];
const CC_MONTHS=5,CC_MIX={C:0.7,T:0.3};   // the worked example of a capacity reservation: a supplier that sells 70% Commuters and 30% Trails (an example, not a rule of the game)
const CC_SHORT={none:"No contract",cap5:"Reservation +5k",cap10:"Reservation +10k",top0:"Take-or-pay 70%",top1:"Take-or-pay 85%",top2:"Take-or-pay 100%",qf:"Flexibility"};   // short row names so the table fits a phone
const ccM=v=>"$"+(v/1000).toFixed(1)+"M";
function ccTop(tier){const s=SUPS0[0],T=CON.top.tiers[tier],W=(8-s.L)+1,acq=T.q*s.cap*W;return {acq,min:CON.top.minTake*acq,d:T.d};}
function ccModel(type,plan,make){
  const S=SUPS0[0],cap=S.cap,pc={C:BASE.C.c+S.prem,T:BASE.T.c+S.prem},cb=(BASE.C.c+BASE.T.c)/2+S.prem;
  const c=type==="none"?null:type.slice(0,3)==="cap"?{type:"cap",R:+type.slice(3)}:type.slice(0,3)==="top"?{type:"top",tier:+type.slice(3)}:{type:"qf"};
  const x=Math.min(make,cap+(c&&c.type==="cap"?c.R:0)),Pf=x*CC_MONTHS,P0=plan*CC_MONTHS;
  const pAvg=CC_MIX.C*pc.C+CC_MIX.T*pc.T,listAvg=CC_MIX.C*BASE.C.P+CC_MIX.T*BASE.T.P,rev=Pf*pAvg;
  let fee=0,fin=0,forf=0,short=0,reb=0,prem=0;
  if(c&&c.type==="cap"){const V=c.R*CON.cap.months*cb,pre=CON.cap.prepay*V,extra=Math.max(0,x-cap)*CC_MONTHS;fee=CON.cap.fee*V;fin=pre*CON.cap.fin;forf=pre-Math.min(pre,extra*cb);}
  else if(c&&c.type==="qf"){short=Math.max(0,(1-CON.qf.band)*P0-Pf)*cb*CON.qf.rate;prem=Pf*CON.qf.prem;}
  else if(c&&c.type==="top"){const tt=ccTop(c.tier);if(Pf>=tt.acq-1e-9)reb=tt.d*Pf*cb;short=Math.max(0,tt.min-Pf)*cb*(1-tt.d)*CON.top.rate;}
  const paid=fee+fin+forf+short-reb+prem,you=Pf*listAvg-rev-paid;
  const capCost=supCapF(Pf>0?pAvg:cb)*(cap*(Pf>0?CC_MONTHS:0)+(c&&c.type==="cap"?c.R*CON.cap.months:0)),sup=rev-rev*SUPM.vc-capCost+paid;
  return {c,x,Pf,P0,rev,paid,capCost,you,sup,both:you+sup,reb,short,extra:c&&c.type==="cap"?Math.max(0,x-cap)*CC_MONTHS:0};
}
function ccGuideCardHTML(){return `<div class="card guide" id="g-supcalc"><h2>Who gains from a contract?</h2>
  <p class="cap">A supply contract moves money between you and your supplier. Pick a contract, say how many bikes you planned and how many you really make, and see who gains, and whether the two of you together gain at all.</p>
  <div class="pq-sliders"><div class="slide"><label for="ccType">Contract</label><select class="sel" id="ccType">${CC_OPTS.map(([v,l])=>`<option value="${v}"${v===CCQ.type?" selected":""}>${l}</option>`).join("")}</select></div>
  <div class="slide"><label for="ccPlan">Bikes you planned each month</label><input type="range" id="ccPlan" min="20" max="90" step="2" value="${CCQ.plan}"><output id="ccPlanO" for="ccPlan"></output></div>
  <div class="slide"><label for="ccMake">Bikes you really make each month</label><input type="range" id="ccMake" min="20" max="90" step="2" value="${CCQ.make}"><output id="ccMakeO" for="ccMake"></output></div></div>
  <div id="ccG"></div>
  <div class="split"><div><h3>How to read it</h3><p>The example is a supplier like Qingdao Bulk (${SUPS0[0].cap} thousand bikes a month, five production months) and a plan of 70% Commuters and 30% Trails. Every bike you make is assumed to sell at list price, so what you see is the effect of the contract, not of demand. The contract terms are the game\u2019s own. The supplier\u2019s costs are the assumed model used in the Board room, which gives a ${Math.round(SUPM.gm*100)}% gross margin at ${Math.round(SUPM.util*100)}% use.</p></div>
  <div><h3>New words</h3><p>Supplier\u2019s profit, chain profit and transfer payment are explained in the Glossary below.</p></div></div></div>`;}
function ccGuideRender(){const g=$("#ccG");if(!g)return;g.dataset.r="1";
  const set=(id,t)=>{const e=$(id);if(e)e.textContent=t;};set("#ccPlanO",CCQ.plan+" thousand");set("#ccMakeO",CCQ.make+" thousand"+(CCQ.make>SUPS0[0].cap&&CCQ.type.slice(0,3)!=="cap"?" (capacity is "+SUPS0[0].cap+")":""));
  const a=ccModel("none",CCQ.plan,CCQ.make),b=ccModel(CCQ.type,CCQ.plan,CCQ.make),none=CCQ.type==="none",d={you:b.you-a.you,sup:b.sup-a.sup,both:b.both-a.both};
  const nm=(CC_OPTS.find(o=>o[0]===CCQ.type)||CC_OPTS[0])[1];
  let why;
  if(none)why=`With no contract the supplier can make at most ${SUPS0[0].cap} thousand a month, so you make ${num(a.x,0)} thousand a month and the two of you earn ${M$(a.both)} between you. Pick a contract to compare.`;
  else if(b.c.type==="cap")why=b.extra>0?`The reservation lets ${num(b.extra,0)} thousand more bikes be made than the supplier\u2019s base capacity allows. Those bikes are the real gain; the fee and the deposit you paid are the supplier\u2019s income, and cancel. The capacity set aside costs the supplier real money whether or not it is used.`:`No bike used the reserved capacity, so it only cost: the supplier set capacity aside (a real cost) and you paid the fee and lost the deposit (money that moved to the supplier). Together you are worse off by the cost of the capacity.`;
  else if(b.c.type==="top")why=b.reb>0?`You made enough to earn the ${M$(b.reb)} rebate. That is money the supplier gave you, so it cancels in the last column.`:b.short>0?`You made too little, so you paid the supplier ${M$(b.short)} for the shortfall. That money moved from you to the supplier; nothing was made or lost.`:`You made enough to avoid a shortfall but not enough for the rebate, so the contract changed nothing.`;
  else why=b.short>0?`You made less than 80% of your plan, so you paid ${M$(b.short)} for the shortfall, plus the $${CON.qf.prem} a bike premium. That money moved to the supplier; nothing was made or lost.`:`You paid the $${CON.qf.prem} a bike premium for the right to revise your plan. That money moved to the supplier; nothing was made or lost.`;
  const verdict=none?"":Math.abs(d.both)<50?`<p class="pq-note good"><b>Together: no difference.</b> The contract only moved money between you. It changed who carries the risk, not how much the pair earns.</p>`:`<p class="pq-note${d.both>0?" good":""}"><b>Together: ${sgn$(d.both)}.</b> ${d.both>0?"This contract created value for the pair, by making bikes that could not otherwise be made.":"This contract destroyed value for the pair: it cost real resources and made nothing extra."}</p>`;
  const row=(l,o)=>`<tr><td class="l">${l}</td><td>${ccM(o.you)}</td><td>${ccM(o.sup)}</td><td><b>${ccM(o.both)}</b></td></tr>`;
  g.innerHTML=`<div class="scroll"><table class="tbl pq-tbl"><caption class="sronly">Profit for you, for the supplier and for the two together, with and without the contract</caption><thead><tr><th scope="col" class="l">Case</th><th scope="col" class="uc">You</th><th scope="col" class="uc">Supplier</th><th scope="col" class="uc">Both</th></tr></thead><tbody>${row("No contract",a)}${none?"":row(CC_SHORT[CCQ.type],b)}${none?"":`<tr><td class="l">Difference</td><td>${sgn$(d.you)}</td><td>${sgn$(d.sup)}</td><td><b>${sgn$(d.both)}</b></td></tr>`}</tbody></table></div>
  <p>${why}</p>${verdict}<p class="tag2">${pqPill("C")} The supplier\u2019s costs are an assumed model, and the game\u2019s delivered cost per bike is treated as the supplier\u2019s price.</p>`;}
(function ccWire(){
  const on=e=>{const t=e.target;if(!t||!t.id)return;if(t.id==="ccType")CCQ.type=t.value;else if(t.id==="ccPlan")CCQ.plan=+t.value;else if(t.id==="ccMake")CCQ.make=+t.value;else return;ccGuideRender();};
  document.addEventListener("input",on);document.addEventListener("change",on);
  const scan=()=>{const g=$("#ccG");if(g&&!g.dataset.r)ccGuideRender();};
  const go=()=>{let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;scan();});}).observe(document.body,{childList:true,subtree:true});scan();};
  if(document.body)go();else document.addEventListener("DOMContentLoaded",go);})();
