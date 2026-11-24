/* ===== PLANNER TOOLS (extra help level 2) ===== */
/** Display names of the three help levels (index = G.cfg.help). */
const HELP_NAMES=["Off","Coach","Planner"];
/**
 * Records the highest help level used during this year in G.helpAt, so results show which help level each year was played at.
 */
function trackHelp(){
  if(!G.helpAt)G.helpAt=[];
  if(["design","forecast","production","board"].includes(G.phase))G.helpAt[G.y]=Math.max(G.helpAt[G.y]||0,G.cfg.help);
}
/** 120 evenly spaced standard-normal quantiles, used by the quick design benchmark (benchG / benchCurveG). */
const ZS=Array.from({length:120},(_,i)=>invN((i+0.5)/120));
/**
 * Profit ($ thousand) of supplying a steady rate r every season month against one fixed demand level d: sells what stock allows, carries leftovers (holding cost),
 * clears the rest. Building block of the design benchmark curves.
 */
function benchG(P,c,M,h,r,d){let I=0,sold=0,hold=0;for(let t=3;t<=8;t++){const x=sellMonth(I,r,d);sold+=x.sold;I=x.inv;hold+=h*I;}return P*sold+M*I-c*r*6-hold;}
/**
 * Profit-against-supply-rate curve for one bike: averages benchG over the standard-normal quantiles ZS. Returns [rate, $ million] points for the Planner's charts.
 */
function benchCurveG(P,c,M,h,mu,cv,rmax,np){
  const pts=[];
  for(let k=0;k<=np;k++){const r=rmax*k/np;let s=0;for(const z of ZS)s+=benchG(P,c,M,h,r,Math.max(DEMAND_FLOOR*mu,mu*(1+cv*z)));pts.push([r,s/ZS.length/1000]);}
  return pts;
}
/** The [rate, profit] point with the highest profit in a benchCurveG curve. */
const bestPt=pts=>pts.reduce((b,p)=>p[1]>b[1]?p:b,pts[0]);
/**
 * All combinations of at most k items chosen from n (as index arrays), including the empty set. Used to enumerate option sets.
 */
function combosUpTo(n,k){const r=[];(function f(s,c){if(c.length<=k)r.push(c.slice());if(c.length===k)return;for(let i=s;i<n;i++){c.push(i);f(i+1,c);c.pop();}})(0,[]);return r;}
/**
 * Ranks every legal option set on this year's menu (up to MAXOPT options, 42 sets for a 6-option menu) by the benchmark profit of both bikes combined.
 * @returns {{key,names,profit,eff}[]} best first; key identifies the set, eff is a short list of its supply effects.
 */
function rankCombos(y){
  const m=G.menu,rows=combosUpTo(m.length,MAXOPT).map(ix=>{
    const c=ix.map(j=>m[j]),D=calcDesign(c,y),b=benchD(D,c,y);
    return {key:c.slice().sort((x,z)=>x-z).join(","),names:c.map(i=>OPTS[i].n).join(" + ")||"No options",profit:b[0].profit+b[1].profit,eff:shortEffects(c,y)};});
  rows.sort((a,b)=>b.profit-a.profit);return rows;
}
/**
 * Design-room help cards. Coach: benchmark profit with and without the chosen options and the critical ratios. Planner: the top option sets, where the
 * current selection ranks, profit-by-rate curves and rules of thumb. Does nothing at help level Off.
 */
function helpDesign(){
  const host=$("#helpD");if(!host)return;
  if(G.cfg.help<2){host.innerHTML="";return;}
  const y=G.y;if(!G.rank||G.rank.y!==y)G.rank={y,rows:rankCombos(y)};
  const rows=G.rank.rows,key=G.opts.slice().sort((a,b)=>a-b).join(","),pos=rows.findIndex(r=>r.key===key),none=rows.find(r=>r.key==="");
  const show=rows.slice(0,5).map((r,i)=>({r,i}));
  if(pos>=5)show.push({r:rows[pos],i:pos});
  if(!show.some(s=>s.r.key===""))show.push({r:none,i:rows.indexOf(none)});
  const D=calcDesign(G.opts,y),B=calcDesign([],y),mp=supplyFor(G.opts,y).minPrem,mpB=supplyFor([],y).minPrem;
  host.innerHTML=`<div class="card"><h3 class="pf-h">${peopleAvatar("rosa","smile")}Planner: how good is this design?</h3>
    <p class="cap">Benchmark profit if you could supply a steady monthly rate from the cheapest supplier. It ignores lead times, capacity limits, sign-up fees and top-ups (it does price in the cheapest supplier still available, plus your picks' holding and returns costs), so use it to compare designs, not to predict your year. Only this year's menu is ranked.</p>
    <table class="tbl"><tr><th class="l">Rank</th><th class="l">Options</th><th>Benchmark profit</th><th>vs no options</th><th class="l">Supply effects</th></tr>
    ${show.map(s=>`<tr class="${s.r.key===key?"best":""}"><td class="l">#${s.i+1}</td><td class="l">${s.r.names}${s.r.key===key?" <span class='pill g'>your pick</span>":""}</td><td>${M$(s.r.profit)}</td><td>${s.r.profit>=none.profit?"+":"−"}${M$(Math.abs(s.r.profit-none.profit))}</td><td class="l tag2">${s.r.eff}</td></tr>`).join("")}</table>
    <p class="note" style="margin-top:8px">${pos>=0?`Your selection ranks #${pos+1} of ${rows.length}. `:""}Gaps of a few hundred thousand dollars are within the noise of a real year.</p></div>
    <div class="two"><div class="card"><h3>Commuter: profit by monthly supply rate</h3><div class="plot" id="hdC"></div></div>
    <div class="card"><h3>Trail: profit by monthly supply rate</h3><div class="plot" id="hdT"></div></div></div>
    <div class="card"><h3 class="pf-h pf-h2">${peopleAvatar("rosa","smile")}Planner: rules of thumb</h3><p class="cap">The textbook rate ignores holding cost, so the simulated best rate is usually a bit lower.</p><table class="tbl" id="hdR"></table></div>`;
  let t='<tr><th class="l">Bike</th><th>Profit per bike sold</th><th>Loss per leftover bike</th><th>Critical ratio</th><th>Textbook rate</th><th>Best steady rate</th><th>Expected demand</th></tr>';
  KEYS.forEach(k=>{
    const rmax=D[k].mu*(1+2.5*D[k].cv),cur=benchCurveG(D[k].P,D[k].c+mp,clearUnit(k,D),D[k].h,D[k].mu,D[k].cv,rmax,50),bas=benchCurveG(B[k].P,B[k].c+mpB,clearUnit(k,B),B[k].h,B[k].mu,B[k].cv,Math.max(rmax,B[k].mu*(1+2.5*B[k].cv)),50);
    const all=cur.concat(bas).map(p=>p[1]),lo=Math.min(...all),hi=Math.max(...all),pad=(hi-lo)*0.08||0.5,bc=bestPt(cur),bb=bestPt(bas);
    plot($(k==="C"?"#hdC":"#hdT"),{x:[0,Math.max(rmax,bas[bas.length-1][0])],y:[Math.min(lo-pad,0),hi+pad],h:260,xLabel:"Monthly supply rate (thousand bikes)",yLabel:"Expected profit ($ million)",yFmt:v=>axM(v,0),yFmtW:60,aria:"Benchmark profit by supply rate, "+NAME[k],
      series:[{type:"line",pts:bas,color:"var(--muted)",dash:"6 4",w:2},{type:"line",pts:cur,color:"var(--blue)"},
        {type:"vline",pts:[[D[k].mu,Math.min(lo-pad,0)],[D[k].mu,hi+pad]],color:"var(--amber)",dash:"4 4",w:1.5},
        {type:"dot",pts:[[bc[0],bc[1]]],color:"var(--teal)",r:7},{type:"dot",pts:[[bb[0],bb[1]]],color:"var(--muted)",r:5}],
      legend:[{color:"var(--blue)",text:"Your options"},{color:"var(--muted)",dash:1,text:"No options"},{color:"var(--amber)",dash:1,text:"Expected demand"}],
      tip:x=>{let s=0;for(const z of ZS)s+=benchG(D[k].P,D[k].c+mp,clearUnit(k,D),D[k].h,x,Math.max(DEMAND_FLOOR*D[k].mu,D[k].mu*(1+D[k].cv*z)));return `Rate <b>${num(x,1)}k</b>/month<br>Profit ${M$(s/ZS.length)}`;}});
    const cu=D[k].P-D[k].c-mp,co=D[k].c+mp-clearUnit(k,D),cr=cu/(cu+co),zt=invN(cl(cr,0.01,0.99));
    t+=`<tr><td class="l">${NAME[k]}</td><td>$${num(cu)}</td><td>$${num(co)}</td><td>${pc(cr)}</td><td>${num(D[k].mu*(1+zt*D[k].cv),1)}k</td><td>${num(bc[0],1)}k</td><td>${num(D[k].mu,1)}k</td></tr>`;
  });
  $("#hdR").innerHTML=t;
}
/**
 * Forecasting-room help. Coach: notes on the analysts and consensus. Planner: the precision-weighted forecast blend (design expectation, consensus,
 * market study) with the formula and weights shown, plus a button to adopt the suggestion. Stores the suggestion in G.sug.
 */
function buildHelpF(){
  const host=$("#helpF");if(!host)return;
  if(G.cfg.help<2){host.innerHTML="";return;}
  const D=G.D,I=G.ins,TR=trackRecord(),adj=(TR&&TR.adj)?TR.adj:null;let rows="",work="";G.sug={};
  KEYS.forEach(k=>{
    const mu=D[k].mu,cv=D[k].cv,consRaw=G.cons[k],cons=adj?adj[k]:consRaw,sd=0.8*cv*mu,sa=FC_ERR*cons,ss=I?I.sdPlan*I.est[k]:null;
    const wd=1/(sd*sd),wa=1/(sa*sa),ws=I?1/(ss*ss):0,tot=wd+wa+ws,pd=wd/tot,pa=wa/tot,ps=ws/tot;
    const sug=+(pd*mu+pa*cons+(I?ps*I.est[k]:0)).toFixed(1);G.sug[k]=sug;
    rows+=`<tr><td class="l">${NAME[k]}</td><td>${num(mu,1)}</td><td>${num(consRaw,1)}${adj?` <span class="tag2">(adjusted ${num(cons,1)})</span>`:""}</td>${I?`<td>${num(I.est[k],1)}</td>`:""}<td>${pc(pd)} / ${pc(pa)}${I?" / "+pc(ps):""}</td><td><b>${num(sug,1)}</b></td></tr>`;
    work+=`<div class="fw"><b>${NAME[k]}</b><br>σ<sub>d</sub> = 0.80 × ${pc(cv)} × ${num(mu,1)} = ${num(sd,2)}<br>σ<sub>a</sub> = ${+FC_ERR.toFixed(3)} × ${num(cons,1)} = ${num(sa,2)}<br>`+(I?`σ<sub>s</sub> = ${+(I.sdPlan).toFixed(3)} × ${num(I.est[k],1)} = ${num(ss,2)}<br>`:"")+
      `Weights: design ${pd.toFixed(3)}, analysts ${pa.toFixed(3)}`+(I?`, study ${ps.toFixed(3)}`:"")+`<br>Forecast = ${pd.toFixed(3)} × ${num(mu,1)} + ${pa.toFixed(3)} × ${num(cons,1)}`+(I?` + ${ps.toFixed(3)} × ${num(I.est[k],1)}`:"")+` = <b>${num(sug,1)}</b></div>`;});
  host.innerHTML=`<div class="card"><h3 class="pf-h">${peopleAvatar("rosa","smile")}Planner: blend the ${I?"three":"two"} signals</h3>
    <p class="cap">${I?"The design room expectation, the analyst consensus and the market study are":"The design room expectation and the analyst consensus are"} noisy views of the same number. Weighting each by how reliable it is gives a steadier forecast.</p>
    <div class="scroll"><table class="tbl"><tr><th class="l">Bike</th><th>Design expectation</th><th>Analyst consensus</th>${I?"<th>Study estimate</th>":""}<th>Weights (design / analysts${I?" / study":""})</th><th>Suggested forecast</th></tr>${rows}</table></div>
    <details class="formula" open><summary>How the suggestion is calculated</summary>
      <p class="fm"><b>Forecast = w<sub>d</sub> × Design expectation + w<sub>a</sub> × Consensus${I?" + w<sub>s</sub> × Study estimate":""}</b></p>
      <p class="fm"><b>w<sub>i</sub> = (1 ÷ σ<sub>i</sub>²) ÷ Σ<sub>j</sub> (1 ÷ σ<sub>j</sub>²)</b></p>
      <ul class="list">
        <li><b>Consensus</b> is the average of the six analyst estimates.${adj?" From year 2 on it is bias-adjusted: each analyst's estimate is divided by one plus that analyst's average bias so far.":""} <b>Design expectation</b> is the demand shown in the design room for your options.${I?" <b>Study estimate</b> comes from the market insights you bought.":""}</li>
        <li><b>σ<sub>d</sub></b> (how far off the design expectation typically is) = 80% × the design room's typical forecast error × Design expectation. <b>σ<sub>a</sub></b> (analysts) = ${+(FC_ERR*100).toFixed(1)}% × Consensus.${I? ` <b>σ<sub>s</sub></b> (study) = ${+(I.sdPlan*100).toFixed(1)}% × Study estimate.`:""}</li>
        <li>This is inverse-variance weighting: the more reliable signal (smaller σ) gets the bigger weight, and the weights add up to 100%.</li>
        <li>The ${I?`80%, ${+(FC_ERR*100).toFixed(1)}% and ${+(I.sdPlan*100).toFixed(1)}%`:`80% and ${+(FC_ERR*100).toFixed(1)}%`} are my assumptions, not facts from the simulation. If you think a source is better or worse than that, move your forecast away from the suggestion.</li></ul>
      <div class="fws">${work}</div></details>
    <div class="actions"><button class="btn" id="useSug" type="button">Use the suggestion</button></div>
    <p class="note" style="margin-top:8px">Tip: after year 1, compare the consensus with actual demand. In this sim it tends to run a few percent high, so you may want to trim it.</p></div>`;
  $("#useSug").addEventListener("click",()=>{KEYS.forEach(k=>G.fc[k]=G.sug[k]);fcRefresh();});
}
/* --- forward Monte Carlo from the current moment --- */
/**
 * Standardise an array in place to mean 0 and standard deviation 1.
 */
function stdz(z){let m=0;for(let i=0;i<z.length;i++)m+=z[i];m/=z.length;let s=0;for(let i=0;i<z.length;i++)s+=(z[i]-m)*(z[i]-m);s=Math.sqrt(s/z.length);for(let i=0;i<z.length;i++)z[i]=(z[i]-m)/s;}
/** Cache for zmc(): the shared Monte Carlo random draws for the most recent sample size. */
let ZMC=null;
/**
 * Shared random draws for the Monte Carlo forecast: demand-level draws per bike (antithetic pairs a and -a, then standardised so the sample is exactly
 * mean 0, sd 1) and monthly-noise draws. A fixed seed (4242) and a cache keyed by sample size mean every plan is judged on the SAME draws
 * (common random numbers), so comparisons between plans are not blurred by sampling luck.
 */
function zmc(N){
  if(ZMC&&ZMC.N===N)return ZMC;
  // Fixed seed 4242 makes results repeatable. Antithetic pairs (a and -a) are then re-standardised to mean 0, sd 1.
  const r=mulberry(4242),half=N/2,zl={C:new Float64Array(N),T:new Float64Array(N)},ze={C:new Float64Array(N*12),T:new Float64Array(N*12)};
  KEYS.forEach(k=>{for(let i=0;i<half;i++){const a=normal(r);zl[k][i]=a;zl[k][i+half]=-a;}stdz(zl[k]);for(let j=0;j<N*12;j++)ze[k][j]=normal(r);});
  const su=new Float64Array(N*64);for(let j=0;j<su.length;j++)su[j]=r();   // late-batch draws, one per batch per simulated year
  return ZMC={N,zl,ze,su};
}
/**
 * The planner's belief about each bike's true demand level right now, as {mean, sd}.
 * Prior: your forecast, trimmed by FC_BIAS because consensus-based forecasts run high (no trim if you adopted a market study), with sd FC_ERR x forecast
 * (tighter if a study was adopted). In season, each observed month is a noisy reading of the true level and is combined with the prior by precision weighting.
 */
function posterior(){
  const out={};
  KEYS.forEach(k=>{
    // Prior sd s0 = FC_ERR x forecast (study-based forecasts are tighter). F0 trims the forecast by FC_BIAS unless a study was adopted.
    const D=G.D[k],F=G.fc[k];let s0=FC_ERR*F;if(G.insAdopted&&G.ins)s0=Math.min(s0,1.15*G.ins.sdPlan*F);
    const obs=G.hist.filter(h=>inSeason(h.m)).map(h=>h.dem[k]);const F0=F*(1-((G.insAdopted&&G.ins)?0:FC_BIAS));let mean=F0,sd=s0;
    // Update with observed in-season months: each month is a noisy reading (6% / sqrt(n)) of the true level; combine by precision (1/variance).
    if(obs.length){const yb=obs.reduce((a,b)=>a+b,0)/obs.length,so=Math.max(0.01*yb,0.06*yb/Math.sqrt(obs.length)),w0=1/(s0*s0),w1=1/(so*so);mean=(F0*w0+yb*w1)/(w0+w1);sd=Math.sqrt(1/(w0+w1));}
    out[k]={mean,sd};});
  return out;
}
/**
 * Monte Carlo forecast of the rest of the year for a given production plan. For each of N simulated years: draw a demand level from posterior(),
 * run the remaining months with 6% monthly noise (stock, sales, holding, clearance), and add the already-booked profit and any sign-up fees still to come.
 * Also tracks each draw's own hindsight potential so the failed-review chance uses the board's exact rule.
 * @param {object[]} prod - plan, prod[i][k][t]. @param {number} N - number of simulated years.
 * @param {object|null} [evx] - an event to include in the forecast (used only to judge the response to an event that is just starting: its demand effect and strike delays). Normally omitted: no new surprise events.
 * @returns {{mean,sd,pLoss,pFail,p10,p90,profits,left,lost}} pLoss = share below zero; pFail = share failing the board review; p10/p90 = 10th/90th percentile profit.
 */
function evalFuture(prod,N,evx){
  // Common random numbers: every plan is judged on the same draws Z, so differences between plans are real, not sampling luck.
  const Z=zmc(N),D=G.D,m0=G.m,post=posterior(),cmn=G.cmin||{C:G.D.C.c,T:G.D.T.c};
  const rec={C:new Float64Array(12),T:new Float64Array(12)},cg={C:new Float64Array(12),T:new Float64Array(12)};
  const defIn=evx?G.defLots.map(a=>a?a.slice():a):G.defLots;   // with an event, strike delays are written to a private copy
  const av=actView(evx),sb=[],sidx={};
  for(let t=m0;t<12;t++){const lots=monthLots(t,prod,evx||null,defIn,evx?defIn:null,av),norm=[];
    lots.forEach(l=>{if(l.sl>0&&t+1<=11){const key=l.i+"|"+t;if(!(key in sidx))sidx[key]=Object.keys(sidx).length;sb.push({k:l.k,t,q:l.q,c:l.c,c1:l.c0+((av&&av.shock&&t+1>=av.shock.t0)?shockSurch(av):0),p:l.sl,u:sidx[key]});}else norm.push(l);});   // one draw per shipment: both bikes of a shipment slip together
    KEYS.forEach(k=>{const x=lotTotals(norm,k);rec[k][t]=x.q;cg[k][t]=x.c;});}
  const rN={C:new Float64Array(12),T:new Float64Array(12)},cN={C:new Float64Array(12),T:new Float64Array(12)};   // arrivals in one simulated year once late batches are drawn
  const clr={C:clearFn("C"),T:clearFn("T")},fx={C:[],T:[]};KEYS.forEach(k=>{for(let t=0;t<12;t++){fx[k][t]=actFx(k,t);if(evx)fx[k][t].dm*=eventDm(evx,k,t);}});   // committed sales and price moves (plus the event, when asked)
  // If the clock has not started, sign-up fees for suppliers that will be used are still to come.
  let setupNew=0;
  if(!G.clock)SUPS.forEach((s,i)=>{if(prod[i].C.some(x=>x>0)||prod[i].T.some(x=>x>0))setupNew+=s.K;});
  const runNew=batchOn()?runCost(prod)-(G.led.run||0):0;   // setup cost of the runs in this plan that is not in the ledger yet
  const cc0=contractCosts(prod,G.act),base=profitToDate()-setupNew-runNew-(G.clock?0:cc0.fee+cc0.fin)-cc0.forfeit-cc0.short+cc0.rebate,prof=new Float64Array(N),left=[0,0],lost=[0,0];let s1=0,s2=0,loss=0,fail=0;
  for(let n=0;n<N;n++){
    let p=base,perf=0,R=rec,Cg=cg;
    if(sb.length){R=rN;Cg=cN;KEYS.forEach(k=>{rN[k].set(rec[k]);cN[k].set(cg[k]);});for(let b=0;b<sb.length;b++){const x=sb[b],late=Z.su[n*64+x.u]<x.p,tt=late?x.t+1:x.t;rN[x.k][tt]+=x.q;cN[x.k][tt]+=x.q*(late?x.c1:x.c);}}
    KEYS.forEach((k,ki)=>{
      // One simulated year per n: draw the demand level L from the posterior (floored at 35% of expectation), then run the remaining months with 6% monthly noise.
      const L=Math.max(DEMAND_FLOOR*D[k].mu,post[k].mean+post[k].sd*Z.zl[k][n]),q=D[k];let inv=G.inv[k],dsum=G.acc.dem0?G.acc.dem0[k]:G.acc.dem[k];
      for(let t=m0;t<12;t++){
        const d0=inSeason(t)?Math.max(0,L*(1+0.06*Z.ze[k][n*12+t])):0,d=d0*fx[k][t].dm,sm=sellMonth(inv,R[k][t],d),s=sm.sold;
        p+=q.P*fx[k][t].pm*s-Cg[k][t];inv=sm.inv;p-=q.h*inv;lost[ki]+=sm.lost;dsum+=d0;}
      // Year-end clearance of leftovers. perf accumulates THIS draw's hindsight potential: margin on all demand at the cheapest cost.
      p+=clr[k](inv);left[ki]+=inv;perf+=(q.P-cmn[k])*dsum;});
    // pFail uses the board's own test: a loss, or profit under FAIL_RATIO of this draw's hindsight potential.
    prof[n]=p;s1+=p;s2+=p*p;if(p<0)loss++;if(p<0||p<FAIL_RATIO*perf)fail++;
  }
  const mean=s1/N,sorted=Float64Array.from(prof).sort();
  return {mean,sd:Math.sqrt(Math.max(0,s2/N-mean*mean)),pLoss:loss/N,pFail:fail/N,p10:sorted[Math.floor(N*0.1)],p90:sorted[Math.floor(N*0.9)],profits:prof,left:[left[0]/N,left[1]/N],lost:[lost[0]/N,lost[1]/N]};
}
/**
 * Every combination of two or more available (unblocked) suppliers that the schedule search will try (all suppliers if fewer than two are available).
 */
function schedSets(){
  const av=SUPS.map((s,i)=>i).filter(i=>!SUPS[i].blocked),out=[];
  for(let mask=1;mask<(1<<av.length);mask++){const set=av.filter((_,b)=>mask&(1<<b));if(set.length>=2||av.length<2)out.push(set);}
  return out;
}
/** Readable name of a supplier combination, e.g. "Penang Flex + Monterrey Near". */
const setName=s=>s.map(i=>SUPS[i].n).join(" + ");
/**
 * Finds good monthly production rates for one supplier combination by coordinate descent on expected profit (evalFuture).
 * Each supplier has an in-season window (first month whose output lands by April, to the last that lands by September) with one rate per bike, plus a
 * BUILD-AHEAD rate per bike for the earlier months back to January so stock is waiting when the season opens.
 * Starts from rates proportional to capacity, then repeatedly tries every value of one variable at a time (build-ahead in steps of 2), up to three passes.
 * @param {number[]} set - supplier indices. @param {number} N - simulated years per evaluation.
 * @returns {{set,t0,rate,prod,win}} the plan as rates, a full production grid, and each supplier's window.
 */
function optimizeSched(set,N){
  const t0=SUPS.map(s=>Math.max(0,3-s.L)),hiM=SUPS.map(s=>8-s.L),win=SUPS.map((s,i)=>[t0[i],hiM[i]]);
  const prod=SUPS.map(()=>({C:new Array(12).fill(0),T:new Array(12).fill(0)})),rate=SUPS.map(()=>({C:0,T:0,pC:0,pT:0}));
  const cyc=SUPS.map(()=>1);   // months between runs at each supplier (1 = every month). Only searched when runs have a setup cost: a longer gap means fewer, bigger runs
  const paint=()=>SUPS.forEach((s,i)=>{for(let t=0;t<12;t++){let c=0,tt=0;
    if(set.includes(i)){if(t>=t0[i]&&t<=hiM[i]){if((t-t0[i])%cyc[i]===0){c=rate[i].C;tt=rate[i].T;}}else if(t<t0[i]){if(t%cyc[i]===0){c=rate[i].pC;tt=rate[i].pT;}}}
    prod[i].C[t]=c;prod[i].T[t]=tt;}});
  // Starting point: forecast demand spread across the chosen suppliers in proportion to capacity.
  const capSum=set.reduce((a,i)=>a+capPlan(i),0),sc=Math.min(1,capSum/(G.fc.C+G.fc.T+1e-9));
  set.forEach(i=>{const w=capPlan(i)/capSum;rate[i].C=Math.round(G.fc.C*sc*w);rate[i].T=Math.round(G.fc.T*sc*w);});
  const f=()=>{paint();return evalFuture(prod,N).mean;};
  let best=f();
  // Decision variables: [supplier, bike being changed, the other bike]. Build-ahead variables exist only for suppliers with months before their window.
  // The capacity limit is shared, so each rate is capped at capacity minus the other bike's rate.
  const vars=[];set.forEach(i=>{vars.push([i,"C","T"],[i,"T","C"]);if(t0[i]>0)vars.push([i,"pC","pT"],[i,"pT","pC"]);});
  for(let pass=0;pass<3;pass++){
    let imp=false;
    if(batchOn())for(const i of set)for(const v of [1,2,3]){   // try producing every month, every second or every third month, scaling each run so the same bikes are made
      if(v===cyc[i])continue;const was=cyc[i],old=Object.assign({},rate[i]),sc=v/was;
      cyc[i]=v;rate[i].C=Math.min(rateMaxFor(i,0),Math.round(old.C*sc));rate[i].T=Math.min(rateMaxFor(i,rate[i].C),Math.round(old.T*sc));rate[i].pC=Math.min(rateMaxFor(i,0),Math.round(old.pC*sc));rate[i].pT=Math.min(rateMaxFor(i,rate[i].pC),Math.round(old.pT*sc));
      const p=f();if(p>best+1e-6){best=p;imp=true;}else{cyc[i]=was;Object.assign(rate[i],old);}
    }
    for(const [i,k,o] of vars){
      const hi=Math.max(0,Math.floor(batchOn()?rateMaxFor(i,rate[i][o]):capOf(i)-rate[i][o])),step=k[0]==="p"?2:1;let bv=rate[i][k],bp=best;
      for(let v=0;v<=hi;v+=step){rate[i][k]=v;const p=f();if(p>bp+1e-6){bp=p;bv=v;}}
      rate[i][k]=bv;if(bp>best+1e-6){best=bp;imp=true;}
    }
    if(!imp)break;
  }
  paint();return Object.assign({set,t0,rate:rate.map(r=>({C:r.C,T:r.T,pC:r.pC,pT:r.pT})),prod:prod.map(p=>({C:p.C.slice(),T:p.T.slice()})),win},batchOn()?{cyc:cyc.slice()}:{});
}
/**
 * Total bikes (both types) that the plan will have delivered in January to March, i.e. stock waiting when the season opens.
 */
function readyBeforeApril(prod){let q=0;KEYS.forEach(k=>{for(let t=0;t<3;t++)SUPS.forEach((s,i)=>{const tau=t-s.L;if(tau>=0)q+=prod[i][k][tau];});});return q;}
/**
 * Production-room Planner cards: the plan check (stats and profit histogram), the schedule search with its results table, and the "How the search works" explainer.
 */
function buildHelpP(){
  const host=$("#helpP");if(!host)return;
  if(G.cfg.help<2){host.innerHTML="";return;}
  host.innerHTML=`<div class="card"><h3 class="pf-h">${peopleAvatar("rosa","smile")}Planner: check this plan</h3><p class="cap" id="hpCap"></p><div class="status" id="hpStats"></div><div class="plot" id="hpHist" style="margin-top:8px"></div></div>
    <div class="card" id="hpSearch"><h3 class="pf-h pf-h2">${peopleAvatar("rosa","smile")}Planner: suggest a schedule</h3>
      <p class="cap">Tries every supplier combination available this year and tunes the monthly rates for both bikes to maximize expected profit given your forecast, including stock built ahead of the season. It builds a fixed schedule; you can do better by revising in season, at a fee.</p>
      <details class="formula"><summary>How the search works</summary>
        <ul class="list">
          <li><b>Goal:</b> maximize expected profit for the year: sales (net of any returns and warranty cost) plus year-end clearance, minus production cost, holding cost and sign-up fees.</li>
          <li><b>What it chooses:</b> for each supplier in the combination, a monthly rate for each bike over the main window, which runs from the first month a delivery can land in April (May for the slowest supplier) to the last month whose output still arrives by September. It also chooses a <b>build-ahead rate</b> for the earlier months back to January, so stock is waiting when the season opens. The slowest supplier cannot build ahead, because even January output lands in May.</li>
          <li><b>How it scores a plan:</b> it simulates 300 possible years (1,000 for the final table). Each draws a demand level around your forecast, assuming it typically misses by about ${+(FC_ERR*100).toFixed(1)}% and runs ${+(FC_BIAS*100).toFixed(1)}% high (tighter and unbiased if you adopted a study), adds about ±6% month-to-month noise, then runs month by month: stock, lost sales, holding cost, clearance.</li>
          <li><b>How it searches:</b> it starts with rates in proportion to supplier capacity, then tries every rate for one supplier and bike at a time, keeping the best, for up to three passes. Build-ahead rates are tried in steps of 2.</li>
          <li><b>What it ignores:</b> in-season top-ups, events, and anything you learn after the clock starts. Those are yours to handle, at a fee.</li></ul></details>
      <div class="actions"><button class="btn go" id="hpRun" type="button">Search for schedules</button><span class="tag2" id="hpStat"></span></div><div id="hpRes"></div></div>`;
  $("#hpRun").addEventListener("click",runSched);
  if(G.sugg)renderSugg();
}
/**
 * Redraws the plan-check card from an evalFuture result: expected profit, chance of loss, chance of a failed review, typical range, leftover and lost sales,
 * and the histogram of simulated profits.
 */
function helpPRefresh(r){
  if(!$("#hpStats"))return;
  $("#hpCap").textContent=G.m>=12?"The season is over; this is your final result.":`If you make no further changes from here. Uses your forecast and everything observed so far. It assumes your forecast typically misses by about ${+(FC_ERR*100).toFixed(1)}% and that the analyst consensus runs about ${+(FC_BIAS*100).toFixed(1)}% high, plus about ±6% month-to-month noise and no new surprise events. Chance of a loss is the share of 600 simulated years that end below zero. Chance of a failed review is the share that end below zero or under ${Math.round(FAIL_RATIO*100)}% of what perfect hindsight would have earned in that same simulated year, the board\'s own test.`;
  $("#hpStats").innerHTML=[["Expected profit",M$(r.mean)],["Chance of a loss",riskPct(r.pLoss,600)],["Chance of a failed review",riskPct(r.pFail,600)],["Typical range",M$(r.p10)+" to "+M$(r.p90)],["Leftover C / T",num(r.left[0],1)+"k / "+num(r.left[1],1)+"k"],["Lost sales C / T",num(r.lost[0],1)+"k / "+num(r.lost[1],1)+"k"]]
    .map(x=>`<div class="stat"><div class="k">${x[0]}</div><div class="v">${x[1]}</div></div>`).join("");
  const pr=Array.from(r.profits,v=>v/1000),lo=Math.min(...pr),hi=Math.max(...pr),nb=26,wd=(hi-lo)/nb||1,cnt=new Array(nb).fill(0);
  pr.forEach(v=>{cnt[Math.min(nb-1,Math.floor((v-lo)/wd))]++;});
  const poly=[];cnt.forEach((c,i)=>{const a=lo+i*wd,b=a+wd,y=c/pr.length;poly.push([a,0],[a,y],[b,y],[b,0]);});
  const ymax=Math.max(...cnt)/pr.length*1.15;
  plot($("#hpHist"),{x:[lo-wd,hi+wd],y:[0,ymax],noY:true,h:200,xLabel:"Profit for the year ($ million)",xFmt:v=>axM(v,0),aria:"Distribution of expected profit",
    series:[{type:"area",pts:poly,color:"var(--blue)",op:.3},{type:"vline",pts:[[r.mean/1000,0],[r.mean/1000,ymax]],color:"var(--amber)",w:2.5},
      ...(lo<0&&hi>0?[{type:"vline",pts:[[0,0],[0,ymax]],color:"var(--brick)",dash:"4 4",w:1.5}]:[])],
    labels:[{x:r.mean/1000,y:ymax,text:"average "+M$(r.mean),dy:-2,color:"var(--amber)"}],legend:[{sw:1,color:"var(--blue)",text:"How often"},{color:"var(--amber)",text:"Average"}]});
  $("#hpSearch").hidden=G.clock;
}
/**
 * Runs the schedule search one supplier combination at a time (setTimeout between combinations so the page stays responsive), collects the results sorted by
 * expected profit and draws them. Stops quietly if the player leaves the room mid-search.
 */
function runSched(){
  const btn=$("#hpRun"),st=$("#hpStat"),SETS=schedSets();btn.disabled=true;const rows=[];let k=0;
  const y0=G.y,alive=()=>G.y===y0&&G.phase==="production"&&G.fc&&$("#hpRun");
  const step=()=>{
    if(!alive())return;
    if(k>=SETS.length){rows.sort((a,b)=>b.R.mean-a.R.mean);G.sugg={rows};btn.disabled=false;st.textContent="Done.";renderSugg();return;}
    st.textContent=`Searching… ${k+1} of ${SETS.length}`;
    setTimeout(()=>{if(!alive())return;const set=SETS[k],o=optimizeSched(set,300);o.R=evalFuture(o.prod,1000);rows.push(o);k++;step();},20);
  };
  step();
}
/**
 * Draws the schedule-suggestion table (suppliers, rates and build-ahead stock, expected profit, chance of loss, chance of failed review, bad-year profit) with a Load button per row.
 */
function renderSugg(){
  const host=$("#hpRes");if(!host||!G.sugg)return;
  const rs=G.sugg.rows;
  host.innerHTML=`<table class="tbl" style="margin-top:10px"><tr><th class="l">Suppliers</th><th>Expected profit</th><th>Chance of loss</th><th>Chance of failed review</th><th>Bad year (10th pct)</th><th></th></tr>`+
    rs.map((o,i)=>{const sm=o.set.filter(j=>o.rate[j].C+o.rate[j].T+o.rate[j].pC+o.rate[j].pT>0).map(j=>`${SUPS[j].n}: C ${o.rate[j].C}k, T ${o.rate[j].T}k`+(o.cyc&&o.cyc[j]>1?` every ${o.cyc[j]===2?"second":"third"} month`:"")+((o.rate[j].pC+o.rate[j].pT)>0?` + build-ahead C ${o.rate[j].pC}k, T ${o.rate[j].pT}k in ${MON[0]}${o.t0[j]>1?" to "+MON[o.t0[j]-1]:""}`:"")).join(" · ")+` · stock ready before April: ${num(readyBeforeApril(o.prod))}k`;
      return `<tr class="${i===0?"best":""}"><td class="l">${setName(o.set)}<div class="tag2">${sm}</div></td><td>${M$(o.R.mean)}</td><td>${riskPct(o.R.pLoss,1000)}</td><td>${riskPct(o.R.pFail,1000)}</td><td>${M$(o.R.p10)}</td><td><button class="btn" data-ls="${i}" type="button">Load schedule</button></td></tr>`;}).join("")+"</table>";
  host.querySelectorAll("[data-ls]").forEach(b=>b.addEventListener("click",()=>loadSched(rs[+b.dataset.ls])));
}
/**
 * Copies a suggested schedule into the live production plan and the supplier controls. Only reachable before the clock starts (the search card is hidden afterwards),
 * so it never rewrites played months.
 */
function loadSched(o){
  SUPS.forEach((s,i)=>{G.prod[i].C=o.prod[i].C.slice();G.prod[i].T=o.prod[i].T.slice();
    const on=o.set.includes(i);Object.assign(G.ui[i],{rC:on?o.rate[i].C:0,rT:on?o.rate[i].T:0,from:o.win[i][0],through:o.win[i][1],wish:o.win[i][1]});});
  pRefresh("Schedule loaded. Changes are free until you advance.");
}
/* --- hindsight lab (board room) --- */
/**
 * Deterministic replay of a FIXED production plan against the TRUE demand of the year (same stock and sales rules as stepMonth, including strike delays),
 * without touching game state. Returns the full breakdown: revenue, clearance, goods cost, holding, premiums, setup, units sold/lost/demanded/received and leftovers.
 * Used for the hindsight search, the revision-impact estimate and identity checks. Includes sign-up fees for suppliers used; excludes change fees and research (not part of a fixed plan).
 */
function replayDetail(prod,act){
  const D=G.D,ev=W().ev,def=[],inv={C:0,T:0};act=act||null;
  const o={avail:{C:[],T:[]},rev:0,md:0,cogs:0,hold:0,prem:0,setup:0,conc:0,promo:(act&&act.choice&&act.choice.type==="discount"&&act.choice.opt==="promo")?DR.PROMO_COST:0,hedge:(act&&act.choice&&act.choice.type==="freight"&&act.choice.opt==="lock")?SHOCK.lockFee:0,sold:{C:0,T:0},lost:{C:0,T:0},dem:{C:0,T:0},rec:{C:0,T:0},left:{C:0,T:0}};
  SUPS.forEach((s,i)=>{if(prod[i].C.some(x=>x>0)||prod[i].T.some(x=>x>0))o.setup+=s.K;});
  o.setup+=runCost(prod);
  for(let m=0;m<12;m++){
    const lots=monthLots(m,prod,ev,def,def,act);
    KEYS.forEach(k=>{const t=lotTotals(lots,k),rq=t.q,rc=t.c,pr=t.pr;
      const fx=actFx(k,m,act),d=demandAt(k,m)*fx.dm,sm=sellMonth(inv[k],rq,d),s=sm.sold;inv[k]=sm.inv;o.avail[k][m]=sm.avail;
      o.rev+=D[k].P*fx.pm*s;o.conc+=D[k].P*(1-fx.pm)*s;o.cogs+=rc;o.prem+=pr;o.hold+=D[k].h*inv[k];o.sold[k]+=s;o.lost[k]+=d-s;o.dem[k]+=d;o.rec[k]+=rq;});
  }
  KEYS.forEach(k=>{o.md+=clearRev(k,inv[k],D);o.left[k]=inv[k];});
  {const cc=contractCosts(prod,act);o.contr=cc.fee+cc.fin+cc.forfeit+cc.short;o.rebate=cc.rebate;}
  o.profit=o.rev+o.md-o.cogs-o.hold-o.setup-o.promo-o.hedge-o.contr+o.rebate;return o;
}
/**
 * Profit of a fixed plan against true demand (see replayDetail).
 */
function replayProfit(prod,act){return replayDetail(prod,act).profit;}
/**
 * The 'best fixed plan in hindsight': a seeded stochastic hill-climb over a fixed schedule, scored by replayDetail on the true demand.
 * 16 parameters: for each supplier, in-season rate for each bike and build-ahead rate for each bike. Deterministic for a given world code and year.
 * @returns {{p,profit,win,prod}} parameters, the profit it achieves, windows and the production grid.
 */
function hindsightSearch(){
  const t0=SUPS.map(s=>Math.max(0,3-s.L)),hiM=SUPS.map(s=>8-s.L),win=SUPS.map((s,i)=>[t0[i],hiM[i]]),caps=SUPS.map((s,i)=>s.blocked?0:capOf(i)),r=mulberry(hashStr(G.cfg.seed+"h"+G.y));
  // p = 16 numbers: for each supplier [in-season Commuter rate, in-season Trail rate, build-ahead Commuter, build-ahead Trail]. mk() paints them into a production grid.
  const mk=p=>SUPS.map((s,i)=>{const o={C:new Array(12).fill(0),T:new Array(12).fill(0)};
    for(let t=t0[i];t<=hiM[i];t++){o.C[t]=p[4*i];o.T[t]=p[4*i+1];}
    for(let t=0;t<t0[i];t++){o.C[t]=p[4*i+2];o.T[t]=p[4*i+3];}return o;});
  const clampP=p=>{for(let i=0;i<4;i++){for(const b of [0,2]){p[4*i+b]=Math.max(0,Math.min(caps[i],Math.round(p[4*i+b])));p[4*i+b+1]=Math.max(0,Math.min(caps[i]-p[4*i+b],Math.round(p[4*i+b+1])));if(batchOn()){const L=legalRates(i,p[4*i+b],p[4*i+b+1]);p[4*i+b]=L.rC;p[4*i+b+1]=L.rT;}}
    if(t0[i]===0){p[4*i+2]=0;p[4*i+3]=0;}}return p;};
  let best=clampP([40,15,0,0, 10,5,0,0, 0,0,0,0, 0,0,0,0]),bv=replayProfit(mk(best),baseAct());
  // Seeded hill-climb: nudge 1-3 parameters at a time and keep the change if the replay profit (true demand) improves.
  for(let it=0;it<3600;it++){
    const p=best.slice(),n=1+Math.floor(r()*3);
    for(let j=0;j<n;j++)p[Math.floor(r()*16)]+=Math.round((r()-0.5)*14);
    clampP(p);const v=replayProfit(mk(p),baseAct());if(v>bv){best=p;bv=v;}
  }
  return {p:best,profit:bv,win,prod:mk(best)};
}
/**
 * HTML table comparing, month by month, the player's production plan with the best hindsight plan for one supplier, marking months the player revised in season.
 */
function stripCmp(mine,best,plan0){
  const cell=(v,cls)=>`<td class="${cls}">${v>0?num(v,v%1?1:0):"·"}</td>`;
  let h=`<div class="scroll"><table class="strip cmp"><tr><th></th>${MON.map(x=>`<th>${x}</th>`).join("")}</tr>`;
  KEYS.forEach(k=>{h+=`<tr><td class="l">You: ${NAME[k]}</td>`+mine[k].map((v,t)=>cell(v,(v>0?"on ":"")+((plan0&&Math.abs(v-plan0[k][t])>1e-9)?"chg":""))).join("")+"</tr>";});
  KEYS.forEach(k=>{h+=`<tr class="bst"><td class="l">Best: ${NAME[k]}</td>`+best[k].map(v=>cell(v,v>0?"on":"")).join("")+"</tr>";});
  return h+"</table></div>";
}
/**
 * Board-room Planner card (the hindsight lab). On click: runs hindsightSearch, compares it with what the player did (profit, service, leftover, suppliers used),
 * and shows a month-by-month strip comparison per supplier plus the revision log.
 */
function buildHelpB(R){
  const host=$("#helpB");if(!host)return;
  if(G.cfg.help<2){host.innerHTML="";return;}
  host.innerHTML=`<div class="card"><h3 class="pf-h">${peopleAvatar("rosa","smile")}Planner: hindsight lab</h3>
    <p class="cap">Now that the year is over, find the best fixed schedule a manager with perfect foresight could have chosen, and compare it with what you did, line by line. It ignores in-season revisions, so it is a yardstick, not a target.</p>
    <div class="actions"><button class="btn go" id="hlRun" type="button">Find the best schedule in hindsight</button></div><div id="hlRes"></div></div>`;
  $("#hlRun").addEventListener("click",()=>{
    const h=R.hs||hindsightSearch(),det=replayDetail(h.prod,baseAct()),d=h.profit-R.profit,bestFill=(det.sold.C+det.sold.T)/Math.max(1e-9,det.dem.C+det.dem.T);
    const usedYou=G.used.filter(Boolean).length,usedBest=h.prod.filter(p=>p.C.some(x=>x>0)||p.T.some(x=>x>0)).length;
    const row=(label,a,b,kind,dir)=>{
      let ya,yb,df,cls="";
      if(kind==="m"){ya=M$(a);yb=M$(b);const x=a-b;df=(x>=0?"+":"−")+M$(Math.abs(x));if(dir&&Math.abs(x)>=5)cls=dir*x>0?"good":"bad";}
      else if(kind==="p"){ya=pc(a,1);yb=pc(b,1);const x=a-b;df=(x>=0?"+":"−")+Math.abs(x*100).toFixed(1)+" pts";if(dir&&Math.abs(x)>=0.002)cls=dir*x>0?"good":"bad";}
      else if(kind==="pair"){ya=num(a[0],1)+" / "+num(a[1],1);yb=num(b[0],1)+" / "+num(b[1],1);const x=[a[0]-b[0],a[1]-b[1]];df=x.map(v=>(v>=0?"+":"−")+num(Math.abs(v),1)).join(" / ");const sm=x[0]+x[1];if(dir&&Math.abs(sm)>=0.5)cls=dir*sm>0?"good":"bad";}
      else{ya=a;yb=b;const x=a-b;df=(x>=0?"+":"−")+Math.abs(x);}
      return `<tr><td class="l">${label}</td><td>${ya}</td><td>${yb}</td><td class="${cls}">${df}</td></tr>`;};
    const rows=[row("Profit",R.profit,det.profit,"m",1),row("Revenue (sales + clearance)",R.rev,det.rev+det.md,"m",1),row("Production cost",R.cogs,det.cogs,"m",-1),
      row("&nbsp;&nbsp;of which speed premiums and tariffs",R.prem,det.prem,"m",-1),row("Holding cost",R.hold,det.hold,"m",-1),row("Sign-up payments",R.setup,det.setup,"m",-1),row("Change fees",R.fees,0,"m",-1),row("Market research",R.research,0,"m",-1),row("Dealer promotion",R.promo||0,0,"m",-1),row("Freight rate lock fee",R.hedge||0,0,"m",-1),
      row("Fill rate",R.fill,bestFill,"p",1),row("Lost sales, Commuter / Trail (k)",[R.acc.lost.C,R.acc.lost.T],[det.lost.C,det.lost.T],"pair",-1),
      row("Leftover, Commuter / Trail (k)",[R.left.C,R.left.T],[det.left.C,det.left.T],"pair",-1),row("Bikes received, Commuter / Trail (k)",[R.acc.rec.C,R.acc.rec.T],[det.rec.C,det.rec.T],"pair",0),
      row("Suppliers used",usedYou,usedBest,"n",0)].join("");
    let sup="";
    SUPS.forEach((s,i)=>{
      const mine=G.prod[i],best=h.prod[i],mu=mine.C.some(x=>x>0)||mine.T.some(x=>x>0),bu=best.C.some(x=>x>0)||best.T.some(x=>x>0);
      if(!mu&&!bu)return;
      sup+=`<div style="margin-top:12px"><b>${s.n}</b> <span class="tag2">${mu?"you used it":"you did not use it"} · ${bu?"best plan uses it":"best plan skips it"}</span>${stripCmp(mine,best,G.plan0?G.plan0[i]:null)}</div>`;});
    let rv;
    if(G.revs.length){
      const base=replayDetail(G.plan0,baseAct()),delta=R.profit-base.profit,fees=G.revs.reduce((s,r)=>s+r.fee,0);
      rv=`<p class="note" style="margin-top:10px">You revised your schedule <b>${G.revs.length}</b> time${G.revs.length>1?"s":""}: ${G.revs.map(r=>`${FULL[r.m]}, ${SUPS[r.i].n} (${r.kind==="setup"?"sign-up fee":"change fee"} ${M$(r.fee)})`).join("; ")}. Your opening plan, left untouched, would have earned <b>${M$(base.profit)}</b>. Your in-season changes ${delta>=0?"added":"cost"} <b>${M$(Math.abs(delta))}</b> after ${M$(fees)} of sign-up and change fees paid for those changes.</p>`;
    }else rv=`<p class="note" style="margin-top:10px">You made no mid-season revisions, so your plan above is exactly your opening schedule.</p>`;
    $("#hlRes").innerHTML=`<p style="margin-top:10px">Best fixed schedule in hindsight: <b>${M$(h.profit)}</b> (${pc(h.profit/R.perfect)} of perfect hindsight). You earned <b>${M$(R.profit)}</b>, so the gap is <b>${M$(d)}</b>.</p>
      <h4 style="margin:14px 0 4px;font-size:0.9375rem">Results, one for one</h4>
      <div class="scroll"><table class="tbl"><tr><th class="l"></th><th>Your plan</th><th>Best fixed plan</th><th>Difference (you − best)</th></tr>${rows}</table></div>
      <h4 style="margin:16px 0 0;font-size:0.9375rem">Production schedules by supplier (thousand bikes made per month)</h4>
      <p class="tag2" style="margin-top:2px">Months shown are when bikes are made; they arrive after the supplier's lead time. <span class="chip a" style="padding:0 6px">Amber outline</span> marks a month you changed after the season started. Suppliers neither plan used are hidden.</p>${sup}${rv}
      <p class="note" style="margin-top:6px">${d<0?"You beat the best fixed schedule, which means your in-season revisions paid off.":"Look at the biggest differences above: supplier mix, the Trail rate, how much you relied on fast suppliers, and whether you built stock ahead of April."}</p>`;});
}
