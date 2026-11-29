/* ===== UTILIZATION: how full the suppliers are. Display only. =====
 * Three views, none of them shown at the Off help level (Off is a real test):
 *   1. Production room: on each supplier card, the share of its capacity the plan uses, month by month, and a line for all of them together.
 *   2. Board room: when sales were lost, what the fastest suppliers still had free, and what those bikes would have cost.
 *   3. Director Track, Planner level: where the plan stands against each take-or-pay tier, in the engine's own terms.
 * Nothing here writes game state or draws a random number. Every figure comes from the plan (G.prod), the capacities (capOf), the supplier terms (SUPS, supplyFor),
 * the season's history (G.hist and the results) and the engine's own contract rules (topTerms, contractCosts).
 * Changing the help level in the header redraws the screen, so a view appears or goes away at once. */
/** True at the Coach and Planner levels, false at Off. */
const utilOn=()=>G.cfg.help>=1;
const utilPct=v=>Math.round(100*v);
/** Thousand bikes ordered from supplier i in each of the twelve months, Commuter plus Trail. */
function utilBikes(i){return Array.from({length:12},(_,t)=>KEYS.reduce((s,k)=>s+(G.prod[i][k][t]||0),0));}
/** Thousand bikes of capacity used at supplier i in each month: the bikes plus, with the production-run setting on, RUN.CAP for the setup of each run (each model with bikes in it that month). The take-or-pay and
 *  reserved-capacity views use utilBikes instead, because those contract terms are written in bikes. */
function utilUse(i){return Array.from({length:12},(_,t)=>{const v=KEYS.map(k=>G.prod[i][k][t]||0);return v.reduce((s,x)=>s+x,0)+(batchOn()?RUN.CAP*v.filter(x=>x>1e-9).length:0);});}
/** Capacity free at supplier i in month t for more bikes: its capacity less what the plan uses, and with the run setting on less one more setup, since a new run would need it. */
function utilFree(i,t){const u=utilUse(i)[t];return Math.max(0,capOf(i)-u-(batchOn()?RUN.CAP:0));}
/** One row per supplier: its monthly use, capacity (with any reserved capacity), peak use, free capacity at the peak, and the bikes built above its base capacity. */
function utilRows(){return SUPS.map((s,i)=>{const use=utilUse(i),bikes=utilBikes(i),cap=capOf(i),peak=Math.max(...use);
  return {i,n:s.n,blocked:s.blocked,cap,base:s.cap,use,peak,pk:cap?peak/cap:0,free:cap-peak,above:bikes.reduce((a,v)=>a+Math.max(0,v-s.cap),0)};});}   // above counts bikes only: it is the contract's own measure
/** The line above the supplier cards: all the open suppliers together. */
function utilSummaryHTML(){const rows=utilRows().filter(r=>!r.blocked);if(!rows.length)return "";
  const tot=rows.reduce((a,r)=>a+r.cap,0);let pk=0,pm=0;
  for(let t=0;t<12;t++){const v=rows.reduce((a,r)=>a+r.use[t],0);if(v>pk){pk=v;pm=t;}}
  const lead=pk?`Together your plan uses at most <b>${utilPct(pk/tot)}%</b> of the open suppliers' combined ${num(tot,0)}k a month (in ${FULL[pm]}).`:`Nothing is ordered yet. The open suppliers can make ${num(tot,0)}k a month together.`;
  return lead+" Utilization is a way to read your plan, not a target: profit is the score.";}
/** The utilization strip inside one supplier card (Production room). */
function utilCardHTML(r){
  const bars=r.use.map(v=>`<span class="${v?"":"z"}" style="height:${v?Math.max(8,100*v/r.cap):7}%"></span>`).join(""),
    label=`Share of ${r.n}'s capacity ordered each month: `+r.use.map((v,t)=>`${MON[t]} ${utilPct(v/r.cap)}%`).join(", ");
  let resv="";
  if(r.cap>r.base){const c=G.act&&G.act.contract&&G.act.contract[r.i],one=c?contractCosts(G.prod,G.act,null,r.i):null;
    resv=`<div class="tag2">Reserved +${num(r.cap-r.base,0)}k: ${r.above>0?`your plan builds ${num(r.above,0)}k bikes above the base capacity`:`<b class="flag-warn">nothing above the base capacity yet, so the deposit would be lost</b>`}${one&&one.forfeit>0.5?` (${M$(one.forfeit)} forfeited at this plan)`:""}.</div>`;}
  return `<div><b class="utp">${utilPct(r.pk)}%</b> of capacity at peak${r.peak?"":" (nothing ordered)"}</div><div class="ut9" role="img" aria-label="${esc(label)}">${bars}</div><div class="utm" aria-hidden="true">${MON.map(m=>`<span>${m[0]}</span>`).join("")}</div><div class="tag2">${r.peak?`${num(r.free,0)}k a month free at peak.`:`All ${num(r.cap,0)}k a month are free.`}${batchOn()&&r.peak?` Counts ${RUN.CAP}k a month for each run\u2019s setup.`:""}</div>${resv}`;}
/** Fills (or empties) every utilization element of the Production room. Called each time the room refreshes. */
function utilRenderP(){const on=utilOn(),sum=$("#utSum");
  if(sum){sum.hidden=!on;sum.innerHTML=on?utilSummaryHTML():"";}
  utilRows().forEach(r=>{const el=$("#ut"+r.i);if(!el)return;const show=on&&!r.blocked;el.hidden=!show;el.innerHTML=show?utilCardHTML(r):"";});
  const top=$("#topU");if(top)top.innerHTML=(on&&G.cfg.help>=2&&G.act)?utilTopHTML():"";}
/** The Board room card "Why you fell short", for a year with lost sales. */
function shortRender(R){const host=$("#shortB");if(!host)return;host.innerHTML="";
  if(!utilOn()||R.y!==G.y||!G.hist||!G.hist.length||!R.lostMonth)return;
  const lost=m=>KEYS.reduce((s,k)=>s+(R.lostMonth[k][m]||0),0),all=[...Array(12).keys()].reduce((a,m)=>a+lost(m),0),months=[...Array(12).keys()].filter(m=>lost(m)>=0.5);
  if(!months.length)return;
  const fast=SUPS.map((s,i)=>i).filter(i=>!SUPS[i].blocked&&SUPS[i].L<=1),has={};
  const rows=months.map(m=>{let free=0;
    fast.forEach(i=>{const t=m-SUPS[i].L;if(t<0)return;const f=utilFree(i,t);free+=f;if(f>0.05)has[i]=1;});
    const h=G.hist[m];return {m,dem:KEYS.reduce((s,k)=>s+R.demM[k][m],0),rec:h?KEYS.reduce((s,k)=>s+h.rec[k],0):0,lost:lost(m),free};});
  const covered=rows.reduce((a,r)=>a+Math.min(r.lost,r.free),0),idle=Object.keys(has).map(Number),prems=idle.map(i=>SUPS[i].prem),lo=covered*Math.min(...prems,Infinity),hi=covered*Math.max(...prems,0);
  const verdict=r=>r.free>=r.lost-1e-9?`<span class="bad">Fast capacity was free</span> and not ordered`:r.free>0.05?`<span class="bad">Fast capacity could cover part</span> (${num(r.free,0)}k free)`:`<span>No fast capacity left</span>`;
  const sum=covered>0.05?`Your fastest suppliers (${idle.map(i=>SUPS[i].n).join(" and ")}) had room for ${num(covered,1)}k of them at +$${Math.min(...prems)}${prems.length>1&&Math.max(...prems)!==Math.min(...prems)?` to +$${Math.max(...prems)}`:""} a bike, about <b>${M$(lo)}${hi>lo+0.5?` to ${M$(hi)}`:""}</b> in premiums. Whether to buy bikes at a premium, on the forecast you had, was the judgement call; this shows what it cost not to.`
    :`Your fastest suppliers were full or unavailable in those months, so capacity, not ordering, was the limit.`;
  host.innerHTML=`<div class="card ux" id="shortCard"><h3>Why you fell short</h3><p class="cap">The months when demand was higher than what arrived, set against what your fastest suppliers (lead time of a month or less) could still have made that month.</p>
    <div class="scroll"><table class="tbl"><caption class="vh">Months with lost sales and the fast capacity left unordered</caption><thead><tr><th scope="col" class="l">Month</th><th scope="col" class="uc">Demand</th><th scope="col" class="uc">Arrived</th><th scope="col" class="uc">Lost sales</th><th scope="col" class="uc">Fast capacity not ordered</th><th scope="col" class="l">What held you back</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td class="l">${FULL[r.m]}</td><td class="uc">${num(r.dem,1)}k</td><td class="uc">${num(r.rec,1)}k</td><td class="uc bad">${num(r.lost,1)}k</td><td class="uc">${num(r.free,0)}k</td><td class="l">${verdict(r)}</td></tr>`).join("")}</tbody></table></div>
    <div class="sumbox"><b>${num(all,1)}k bikes lost, ${M$(R.lostMargin)} of margin.</b> ${sum}${G.act?` <span class="tag2">Spot buys and expedites are not counted.</span>`:""}</div></div>`;}
/** The Director Track card "Take-or-pay: where you stand", for each overseas supplier, using the engine's own terms. */
function utilTopHTML(){const out=[];
  [0,1].forEach(i=>{const s=SUPS[i];if(s.blocked)return;
    const made=utilBikes(i).reduce((a,b)=>a+b,0),W=(8-s.L)+1,sc=s.cap*W,share=sc?made/sc:0,c=G.act&&G.act.contract&&G.act.contract[i];
    const rows=CON.top.tiers.map((T,k)=>{const tt=topTerms(i,k),ms=tt.min/sc,qs=tt.acq/sc,reached=made>=tt.acq-1e-9,above=made>=tt.min-1e-9,mine=c&&c.type==="top"&&c.tier===k;
      const msg=reached?`<span class="ok">${mine?"Rebate earned":"Would earn the rebate"}</span> (${num(made,0)}k made, ${num(tt.acq,0)}k needed).`:above?`Above the minimum take of ${num(tt.min,0)}k, but ${num(tt.acq-made,0)}k short of the ${num(tt.acq,0)}k that earns the rebate.`:`<span class="bad">${num(tt.min-made,0)}k bikes under the minimum take of ${num(tt.min,0)}k:</span> ${mine?"you pay for them anyway.":"you would pay for them anyway if you signed this tier."}`;
      return `<div class="tprow${mine?" mine":""}"><div><b>${Math.round(T.q*100)}% tier</b><div class="tag2">${+(T.d*100).toFixed(1)}% rebate if reached</div>${mine?'<span class="chip g tpmine">your contract</span>':""}</div>
        <div><div class="tpbar${qs>=0.99?" edge":""}" role="img" aria-label="${esc(`${s.n}, ${Math.round(T.q*100)}% tier: your plan uses ${utilPct(share)}% of season capacity; the minimum take is ${utilPct(ms)}% and the contract quantity ${utilPct(qs)}%`)}" style="--plan:${Math.min(100,share*100)}%;--min:${ms*100}%;--q:${qs*100}%"><i class="pl"></i><i class="mn"></i><i class="cq"></i></div><div class="tplg"><span class="lmn">minimum take ${utilPct(ms)}%</span><span class="lcq">contract ${utilPct(qs)}%</span></div></div>
        <div class="tag2">${msg}</div></div>`;}).join("");
    const one=c&&c.type==="top"?contractCosts(G.prod,G.act,null,i):null;
    out.push(`<h4 class="sub4">${s.n}: ${num(s.cap,0)}k a month for ${W} months = ${num(sc,0)}k season capacity. Your plan uses <b>${utilPct(share)}%</b> (${num(made,0)}k).</h4>${rows}${one?`<p class="tag2">At this plan your ${s.n} contract ${one.rebate>0.5?`earns a rebate of ${M$(one.rebate)}`:one.short>0.5?`costs a shortfall charge of ${M$(one.short)}`:"earns no rebate and costs no shortfall charge"}.</p>`:""}`);});
  return out.length?`<div class="card ux" id="topCard"><h3>Take-or-pay: where you stand</h3><p class="cap">A take-or-pay contract is a promise about utilization: it is written as a share of the supplier's season capacity. The blue bar is the share your plan uses; the red mark is the minimum take; the black mark is the contract quantity.</p>${out.join("")}</div>`:"";}
