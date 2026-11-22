/* ===== UTILIZATION: how full the suppliers are. Display only. =====
 * Four views, none of them shown at the Off help level (Off is a real test):
 *   1. Production room: on each supplier card, the share of its capacity the plan uses, month by month, and a line for all of them together.
 *   2. Design room: implied utilization, expected demand against the capacity the chosen options leave open.
 *   3. Board room: when sales were lost, what the fastest suppliers still had free, and what those bikes would have cost.
 *   4. Director Track, Planner level: where the plan stands against each take-or-pay tier, in the engine's own terms.
 * Nothing here writes game state or draws a random number. Every figure comes from the plan (G.prod), the capacities (capOf), the supplier terms (SUPS, supplyFor),
 * the expected demand (calcDesign), the season's history (G.hist and the results) and the engine's own contract rules (topTerms, contractCosts).
 * Changing the help level in the header redraws the screen, so a view appears or goes away at once. */
/** True at the Coach and Planner levels, false at Off. */
const utilOn=()=>G.cfg.help>=1;
const utilPct=v=>Math.round(100*v);
/** Thousand bikes ordered from supplier i in each of the twelve months, Commuter plus Trail. */
function utilUse(i){return Array.from({length:12},(_,t)=>(G.prod[i].C[t]||0)+(G.prod[i].T[t]||0));}
/** One row per supplier: its monthly use, capacity (with any reserved capacity), peak use, free capacity at the peak, and the bikes built above its base capacity. */
function utilRows(){return SUPS.map((s,i)=>{const use=utilUse(i),cap=capOf(i),peak=Math.max(...use);
  return {i,n:s.n,blocked:s.blocked,cap,base:s.cap,use,peak,pk:cap?peak/cap:0,free:cap-peak,above:use.reduce((a,v)=>a+Math.max(0,v-s.cap),0)};});}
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
  return `<div><b class="utp">${utilPct(r.pk)}%</b> of capacity at peak${r.peak?"":" (nothing ordered)"}</div><div class="ut9" role="img" aria-label="${esc(label)}">${bars}</div><div class="utm" aria-hidden="true">${MON.map(m=>`<span>${m[0]}</span>`).join("")}</div><div class="tag2">${r.peak?`${num(r.free,0)}k a month free at peak.`:`All ${num(r.cap,0)}k a month are free.`}</div>${resv}`;}
/** Fills (or empties) every utilization element of the Production room. Called each time the room refreshes. */
function utilRenderP(){const on=utilOn(),sum=$("#utSum");
  if(sum){sum.hidden=!on;sum.innerHTML=on?utilSummaryHTML():"";}
  utilRows().forEach(r=>{const el=$("#ut"+r.i);if(!el)return;const show=on&&!r.blocked;el.hidden=!show;el.innerHTML=show?utilCardHTML(r):"";});
  const top=$("#topU");if(top)top.innerHTML=(on&&G.cfg.help>=2&&G.act)?utilTopHTML():"";}
/** Implied utilization of a set of options: expected demand in an average season month over the base capacity of the suppliers the options leave open. */
function utilImpl(sel,y){const sp=supplyFor(sel,y),D=calcDesign(sel,y),dem=D.C.mu+D.T.mu,open=sp.arr.reduce((a,s,i)=>a+(s.blocked?0:SUPS0[i].cap),0);
  return {sp,dem,open,u:open?dem/open:Infinity};}
/** The Design room card "Can your suppliers make it?". */
function implRender(){const host=$("#implD");if(!host)return;if(!utilOn()){host.innerHTML="";return;}
  const y=G.y,x=utilImpl(G.opts,y),base=G.opts.length?utilImpl([],y):null,W=640,mx=Math.max(190,x.dem*1.15);let bar="",at=0;
  x.sp.arr.forEach((a,i)=>{const w=SUPS0[i].cap/mx*W;bar+=a.blocked?`<rect x="${at}" y="6" width="${w}" height="26" fill="url(#utilHatch)" stroke="var(--line)"/>`:`<rect x="${at}" y="6" width="${w}" height="26" class="su${i}"/>`;at+=w;});
  const dx=x.dem/mx*W,u=x.u,cls=u>1?"bad":u>0.85?"":"ok",verdict=u>1?"Some demand cannot be supplied, however you plan.":u>0.85?"Very little slack: one strong month and you will be short.":"Comfortable: capacity is not the constraint here; lead times and cost are.",
    blocked=x.sp.arr.map((a,i)=>a.blocked?SUPS0[i].n:null).filter(Boolean);
  host.innerHTML=`<div class="card ux" id="implCard" style="margin-top:14px"><h3>Can your suppliers make it?</h3><p class="cap">Expected demand in an average season month against the capacity of the suppliers your options leave open. <b>Implied utilization</b> is demand divided by open capacity: above 100% means some demand cannot be supplied however you plan.</p>
    <svg viewBox="0 0 ${W} 40" style="width:100%;height:auto" role="img" aria-label="Expected demand ${num(x.dem,0)}k a month against ${num(x.open,0)}k of open capacity"><defs><pattern id="utilHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--sunk)"/><line x1="0" y1="0" x2="0" y2="7" stroke="var(--muted)" stroke-width="2"/></pattern></defs>${bar}<line x1="${dx}" x2="${dx}" y1="0" y2="40" stroke="var(--ink)" stroke-width="3"/></svg>
    <p style="margin:8px 0 0"><b class="utp ${cls}">${utilPct(u)}%</b> implied utilization: ${num(x.dem,0)}k expected against ${num(x.open,0)}k open. ${verdict}${base?` <span class="tag2">(With no options: ${utilPct(base.u)}%.)</span>`:""}</p>
    ${blocked.length?`<p class="tag2">Hatched, because your options cannot be built there: ${blocked.join(", ")}.</p>`:""}
    <div class="utlg">${SUPS0.map((s,i)=>`<span><i class="su${i}"></i>${s.n} ${s.cap}k</span>`).join("")}<span><i class="mk"></i>expected demand</span></div></div>`;}
/** The Board room card "Why you fell short", for a year with lost sales. */
function shortRender(R){const host=$("#shortB");if(!host)return;host.innerHTML="";
  if(!utilOn()||R.y!==G.y||!G.hist||!G.hist.length||!R.lostMonth)return;
  const lost=m=>(R.lostMonth.C[m]||0)+(R.lostMonth.T[m]||0),all=[...Array(12).keys()].reduce((a,m)=>a+lost(m),0),months=[...Array(12).keys()].filter(m=>lost(m)>=0.5);
  if(!months.length)return;
  const fast=SUPS.map((s,i)=>i).filter(i=>!SUPS[i].blocked&&SUPS[i].L<=1),has={};
  const rows=months.map(m=>{let free=0;
    fast.forEach(i=>{const t=m-SUPS[i].L;if(t<0)return;const f=Math.max(0,capOf(i)-((G.prod[i].C[t]||0)+(G.prod[i].T[t]||0)));free+=f;if(f>0.05)has[i]=1;});
    const h=G.hist[m];return {m,dem:R.demM.C[m]+R.demM.T[m],rec:h?h.rec.C+h.rec.T:0,lost:lost(m),free};});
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
    const made=utilUse(i).reduce((a,b)=>a+b,0),W=(8-s.L)+1,sc=s.cap*W,share=sc?made/sc:0,c=G.act&&G.act.contract&&G.act.contract[i];
    const rows=CON.top.tiers.map((T,k)=>{const tt=topTerms(i,k),ms=tt.min/sc,qs=tt.acq/sc,reached=made>=tt.acq-1e-9,above=made>=tt.min-1e-9,mine=c&&c.type==="top"&&c.tier===k;
      const msg=reached?`<span class="ok">${mine?"Rebate earned":"Would earn the rebate"}</span> (${num(made,0)}k made, ${num(tt.acq,0)}k needed).`:above?`Above the minimum take of ${num(tt.min,0)}k, but ${num(tt.acq-made,0)}k short of the ${num(tt.acq,0)}k that earns the rebate.`:`<span class="bad">${num(tt.min-made,0)}k bikes under the minimum take of ${num(tt.min,0)}k:</span> ${mine?"you pay for them anyway.":"you would pay for them anyway if you signed this tier."}`;
      return `<div class="tprow${mine?" mine":""}"><div><b>${Math.round(T.q*100)}% tier</b><div class="tag2">${+(T.d*100).toFixed(1)}% rebate if reached</div>${mine?'<span class="chip g tpmine">your contract</span>':""}</div>
        <div><div class="tpbar${qs>=0.99?" edge":""}" role="img" aria-label="${esc(`${s.n}, ${Math.round(T.q*100)}% tier: your plan uses ${utilPct(share)}% of season capacity; the minimum take is ${utilPct(ms)}% and the contract quantity ${utilPct(qs)}%`)}" style="--plan:${Math.min(100,share*100)}%;--min:${ms*100}%;--q:${qs*100}%"><i class="pl"></i><i class="mn"></i><i class="cq"></i></div><div class="tplg"><span class="lmn">minimum take ${utilPct(ms)}%</span><span class="lcq">contract ${utilPct(qs)}%</span></div></div>
        <div class="tag2">${msg}</div></div>`;}).join("");
    const one=c&&c.type==="top"?contractCosts(G.prod,G.act,null,i):null;
    out.push(`<h4 class="sub4">${s.n}: ${num(s.cap,0)}k a month for ${W} months = ${num(sc,0)}k season capacity. Your plan uses <b>${utilPct(share)}%</b> (${num(made,0)}k).</h4>${rows}${one?`<p class="tag2">At this plan your ${s.n} contract ${one.rebate>0.5?`earns a rebate of ${M$(one.rebate)}`:one.short>0.5?`costs a shortfall charge of ${M$(one.short)}`:"earns no rebate and costs no shortfall charge"}.</p>`:""}`);});
  return out.length?`<div class="card ux" id="topCard"><h3>Take-or-pay: where you stand</h3><p class="cap">A take-or-pay contract is a promise about utilization: it is written as a share of the supplier's season capacity. The blue bar is the share your plan uses; the red mark is the minimum take; the black mark is the contract quantity.</p>${out.join("")}</div>`:"";}
