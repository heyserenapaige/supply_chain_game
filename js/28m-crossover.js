/* ==== The Crossover's order-up-to policy (Package C, O2 and O3, step 2): the engine part ====
 * The Crossover (key H in PRODUCTS) is the continuing-demand product: it sells in every month, only Local Assembly (stateside, no lead time) can build it, and it is NOT planned in the schedule. Each month the game
 * orders for it by an ORDER-UP-TO rule: order enough to bring the stock on hand up to the level S, as far as Local's free capacity allows. With no lead time the stock position is just the stock on hand.
 *   recommended level  S = forecast + z x noise x forecast, z = 1.96 (97.5% of months without a stockout), the textbook one-period case of the Guide's calculator;
 *   the player may set their own level; until they do the recommended level is used.
 * Stock left at the end of a year is carried into the next, valued at cost (so it is neither a profit nor a loss in the year it is carried), and cleared at the clearance price only in the last year.
 * Nothing here runs unless a product with policy:true is in the game, that is, unless the Director Track setting "hybrid" is on. */
const POL={z:1.96};
const polKeys=()=>KEYS.filter(k=>PROD[k].policy),polOn=()=>polKeys().length>0;
/** The state of the policy for a new year: one record per product it runs, with the level the player chose (null = use the recommended level) and a log of the orders placed. */
const polFresh=()=>Object.fromEntries(polKeys().map(k=>[k,{S:null,log:[]}]));
/** The recommended order-up-to level (thousand bikes) for product k: this month's forecast plus the safety stock for a 97.5% chance of not running out, one decimal. */
function polRec(k){const mu=(G.fc&&G.fc[k]!=null)?G.fc[k]:G.D[k].mu;return Math.round(mu*(1+POL.z*PROD[k].noise)*10)/10;}
/** The level in force: the player's if they set one, otherwise the recommended one. */
function polLevel(k){const p=G.pol&&G.pol[k];return (p&&p.S!=null)?p.S:polRec(k);}
/** Places month m's orders: for each product the policy runs, up to the level less the stock on hand, limited by what Local Assembly has free that month (the schedule and spot buys come first), in tenths of a thousand. */
function polOrders(m){
  polKeys().forEach(k=>{const i=PROD[k].onlyAt,S=polLevel(k),pos=G.inv[k];
    let q=0;if(!SUPS[i].blocked){q=Math.max(0,S-pos);q=Math.min(q,localFree(m));q=Math.floor(q*10+1e-9)/10;}
    G.prod[i][k][m]=q;
    if(q>0&&!G.used[i]){G.used[i]=true;G.led.setup+=SUPS[i].K;}   // Local Assembly's sign-up fee, the first time it is used
    if(G.pol&&G.pol[k])G.pol[k].log.push({m,pos,S,q});});
}

/** The Planner's advice on the level for product k: the Planner's own simulation of the rest of the year (evalFuture), run at a range of levels around the recommended one and at the level in force, with the plan as it stands.
 *  Returns every level tried with its expected profit, the best of them, and the expected profits at the level in force and at the recommended one. The player's own level is put back afterwards. */
function polAdvice(k){
  const rec=polRec(k),cur=polLevel(k),saved=G.pol[k].S,N=400;
  const grid=[...new Set([0.4,0.55,0.7,0.85,1,1.15,1.3,1.5,1.7].map(f=>Math.round(rec*f*10)/10).concat([cur,rec]))].sort((a,b)=>a-b);
  const rows=grid.map(S=>{G.pol[k].S=S;return {S,mean:evalFuture(G.prod,N).mean};});
  G.pol[k].S=saved;
  const at=S=>rows.find(r=>Math.abs(r.S-S)<1e-9).mean,best=rows.reduce((b,r)=>r.mean>b.mean?r:b,rows[0]);
  return {k,rows,best,rec,cur,curMean:at(cur),recMean:at(rec),sig:G.y+"|"+G.m+"|"+cur};
}
let POLADV=null;
/** The Production-room panel for the products the policy runs: the level in force and the recommended one, what stock is on hand, what the policy would order if the month were advanced now, and the orders so far this year. */
function polRender(){
  const host=$("#polP");if(!host)return;
  if(!polOn()){host.innerHTML="";return;}
  const k=polKeys()[0],i=PROD[k].onlyAt,m=G.m,S=polLevel(k),rec=polRec(k),inv=G.inv[k],log=(G.pol&&G.pol[k]&&G.pol[k].log)||[],mine=G.pol&&G.pol[k]&&G.pol[k].S!=null;
  const blocked=SUPS[i].blocked,free=m<12?localFree(m):0,want=Math.max(0,S-inv),next=m<12&&!blocked?Math.min(want,free):0;
  const fc=G.fc&&G.fc[k]!=null?G.fc[k]:G.D[k].mu,pmax=Math.max(30,Math.ceil(rec*3/5)*5);   // the slider runs from nothing to at least three times the recommended level
  host.innerHTML=`<div class="card pol"><h3>${NAME[k]}: order up to a level</h3>
    <p class="cap">The ${NAME[k]} sells every month and only ${SUPS[i].n} builds it, so you do not plan it in the schedule. Each month the game orders enough to bring the stock on hand up to your level, as far as ${SUPS[i].n} has capacity free that month. A higher level means fewer months without bikes and more stock to hold. Stock left at the end of the year carries into the next.</p>
    <div class="pol-lvl"><div class="pol-lvl-top"><span id="polL">Order-up-to level (thousand bikes)</span><div class="pol-step"><button type="button" class="btn" id="polMinus" aria-label="Lower the level by half a thousand bikes">\u2212</button><output id="polOut" for="polS" aria-live="polite">${num(S,1)}k</output><button type="button" class="btn" id="polPlus" aria-label="Raise the level by half a thousand bikes">+</button></div></div>
      <div class="pol-track"><span class="pol-mark" style="left:calc(${(rec/pmax*100).toFixed(2)}% + ${(8-16*rec/pmax).toFixed(2)}px)" aria-hidden="true" title="Recommended level"></span><input type="range" id="polS" min="0" max="${pmax}" step="0.5" value="${Math.min(S,pmax)}" aria-labelledby="polL" aria-valuetext="${num(S,1)} thousand bikes"></div>
      <div class="pol-scale" aria-hidden="true"><span>0</span><span>${pmax}k</span></div>
      <button type="button" class="btn" id="polRecBtn"${mine?"":" disabled"}>Use the recommended level (${num(rec,1)}k)</button></div>
    <p class="tag2" id="polWhy" role="status">${mine?`Your level, ${num(S,1)}k. The recommended level is ${num(rec,1)}k.`:`The recommended level, ${num(rec,1)}k: your forecast of ${num(fc,1)}k a month plus enough safety stock, 1.96 \u00d7 ${pc(PROD[k].noise,0)} of it, for about 97.5% of months without a stockout.`}</p>
    <table class="tbl pol-t"><tbody>
      <tr><td class="l">Stock on hand now</td><td>${num(inv,1)}k</td></tr>
      <tr><td class="l">${m<12?"Next order, in "+MON[m]:"Season over"}</td><td>${blocked?"Not possible: "+SUPS[i].n+" cannot build this design":m<12?num(next,1)+"k"+(want>free+1e-9?" (limited by "+SUPS[i].n+"\u2019s free capacity, "+num(free,1)+"k)":""):"\u2013"}</td></tr>
    </tbody></table>
    ${polAdviceHTML(k,rec,mine)}
    ${log.length?`<details class="pol-log"><summary>Orders so far this year</summary><div class="scroll"><table class="tbl pol-t"><tr><th class="l">Month</th><th>Stock before</th><th>Level</th><th>Ordered</th></tr>${log.map(x=>`<tr><td class="l">${MON[x.m]}</td><td>${num(x.pos,1)}k</td><td>${num(x.S,1)}k</td><td>${num(x.q,1)}k</td></tr>`).join("")}</table></div></details>`:""}</div>`;
  const ask=$("#polAsk");if(ask)ask.addEventListener("click",()=>{POLADV=polAdvice(k);pRefresh();const e=$("#polAsk");if(e)e.focus();});
  // The slider commits when it is let go (or a key is pressed), not while it is dragged, because committing redraws the panel. The readout follows the thumb as it moves.
  const inp=$("#polS"),out=$("#polOut"),commit=v=>{if(!(G.pol&&G.pol[k]))return;G.pol[k].S=Math.round(cl(v,0,pmax)*10)/10;saveGame();pRefresh();return true;};
  inp.addEventListener("input",()=>{out.textContent=num(+inp.value,1)+"k";});
  inp.addEventListener("change",()=>{commit(+inp.value);const e=$("#polS");if(e)e.focus();});
  $("#polMinus").addEventListener("click",()=>{commit(S-0.5);const e=$("#polMinus");if(e)e.focus();});
  $("#polPlus").addEventListener("click",()=>{commit(S+0.5);const e=$("#polPlus");if(e)e.focus();});
  const rb=$("#polRecBtn");if(rb)rb.addEventListener("click",()=>{if(G.pol&&G.pol[k])G.pol[k].S=null;saveGame();pRefresh();const e=$("#polRecBtn")||$("#polS");if(e)e.focus();});
}

/** The advice block of the panel. At the Coach level one sentence on the trade-off; at the Planner level a button, and once asked the best level with what it is worth. */
function polAdviceHTML(k,rec,mine){
  if(G.cfg.help<1)return "";
  const D=G.D[k],cost=costOf(k,PROD[k].onlyAt),marg=D.P-cost;
  if(G.cfg.help<2)return `<p class="tag2"><b>Coach.</b> A missing bike costs its margin, $${num(marg,0)} here, while a spare one costs only $${num(D.h,2)} a month to hold, so being a little high tends to cost less than being a little low. The recommended level is built on that idea.</p>`;
  const A=(POLADV&&POLADV.k===k&&POLADV.sig===G.y+"|"+G.m+"|"+polLevel(k))?POLADV:null;
  let h=`<div class="pol-adv"><button type="button" class="btn" id="polAsk">${A?"Ask the Planner again":"Ask the Planner for a level"}</button>`;
  if(A){
    const b=A.best,vsCur=b.mean-A.curMean,vsRec=b.mean-A.recMean,same=Math.abs(b.S-A.rec)<0.05,where=b.S>A.rec*1.02?"above":b.S<A.rec*0.98?"below":"close to";
    h+=`<p class="note" role="status">The Planner\u2019s best level is <b>${num(b.S,1)}k</b>, ${same?"the recommended level":where+" the recommended "+num(A.rec,1)+"k"}. Its expected profit for the rest of the year is ${M$(b.mean)}: ${vsCur>1e-6?M$(vsCur)+" more than your level of "+num(A.cur,1)+"k":"your level is already the best of those tried"}${Math.abs(A.cur-A.rec)>1e-9?(vsRec>1e-6?" and "+M$(vsRec)+" more than the recommended level":""):""}. Figures are simulation estimates, good to about $0.1M. A missing bike costs its margin, $${num(marg,0)}; a spare one costs $${num(D.h,2)} a month to hold.</p>
      <details><summary>All the levels tried</summary><div class="scroll"><table class="tbl pol-t"><tr><th class="l">Level</th><th>Expected profit</th></tr>${A.rows.map(r=>`<tr><td class="l">${num(r.S,1)}k${Math.abs(r.S-A.rec)<1e-9?" (recommended)":""}${Math.abs(r.S-A.cur)<1e-9?" (yours)":""}${r===b?" (best)":""}</td><td>${M$(r.mean)}</td></tr>`).join("")}</table></div></details>`;}
  return h+"</div>";
}

/* ==== The Crossover and the board (what the board says about the year-round bike) ====
 * When a year closes with the Crossover in the game, polYear records a summary on the year's result (R.cross): how many months it was in stock and short, what the shortages and the stock cost, what carries into next year, the
 * level used against the recommended one and the level that would have been best in hindsight. The Board room shows it as a card, each of the five board members adds a sentence in their own area, and the final screen
 * sums the run. NOTHING here changes the stars or any result: the five measures the board scores already include the Crossover's sales, stock and profit. */
const fmtMon=ms=>ms.map(t=>MON[t]).join(", ");
/** What the year's profit from product k would have been at order-up-to level S, minus what it was, given the demand that really happened (the year replayed with the order sizes the policy would have placed, within Local Assembly's free capacity). */
function polGain(k,S){
  const i=PROD[k].onlyAt,H=G.hist,base=polGain.base||(polGain.base=replayDetail(G.prod,G.act).profit);
  const pr=G.prod.map(p=>perKey(x=>p[x].slice()));let inv=(G.open&&G.open[k])||0;
  for(let t=0;t<12;t++){
    const mine=G.prod[i][k][t];pr[i][k][t]=0;
    const oth=plannedRec(k,t)-mine+(G.defLots[t]||[]).filter(l=>l.k===k).reduce((s,l)=>s+l.q,0);
    const q=SUPS[i].blocked?0:Math.floor(Math.min(Math.max(0,S-inv),localFreeFor(pr,t))*10+1e-9)/10;
    pr[i][k][t]=q;inv=Math.max(0,inv+q+oth-H[t].dem[k]);}
  return replayDetail(pr,G.act).profit-base;
}
/** The best level in hindsight for product k this year, over a range of levels, and what each was worth against the level actually used. Not worked out with the setup-cost setting on (each run then takes capacity). */
function polHindsight(k){
  if(batchOn())return null;
  polGain.base=null;const rec=polRec(k),rows=[];
  for(let f=0.4;f<=2.0001;f+=0.05){const S=Math.round(rec*f*10)/10;if(!rows.some(r=>Math.abs(r.S-S)<1e-9))rows.push({S,gain:polGain(k,S)});}
  polGain.base=null;const best=rows.reduce((b,r)=>r.gain>b.gain?r:b,rows[0]);
  return {rows,bestS:best.S,bestGain:best.gain,recGain:(rows.find(r=>Math.abs(r.S-rec)<1e-9)||{gain:0}).gain};
}
/** The Crossover's year, recorded on the year's result when it closes. */
function polYear(R){
  if(G.hist.length<12)return null;   // a year closed before all twelve months were played has no full record to summarise
  const k=polKeys()[0],i=PROD[k].onlyAt,a=G.acc,D=G.D,H=G.hist,log=(G.pol&&G.pol[k]&&G.pol[k].log)||[];
  const dem=H.map(h=>h.dem[k]),lost=H.map(h=>h.lost[k]),sold=H.map(h=>h.sold[k]),stk=H.map(h=>h.inv[k]),sum=x=>x.reduce((s,v)=>s+v,0);
  const short=lost.map((x,t)=>x>1e-9?t:-1).filter(t=>t>=0),capCut=log.filter(x=>x.q<Math.max(0,x.S-x.pos)-0.1-1e-9).map(x=>x.m);
  const carried=G.y<3,profit=a.rev[k]+R.md[k]-a.cogs[k]-a.hold[k],levels=log.map(x=>x.S);
  const meanDem=R.meanDem[k],fcErr=meanDem>0?Math.abs(R.fc[k]-meanDem)/meanDem:0,avgStock=stk.length?sum(stk)/stk.length:0;
  const hind=polHindsight(k);
  return {k,short,inStock:12-short.length,demand:sum(dem),sold:sum(sold),lost:sum(lost),lostMargin:(D[k].P-G.cmin[k])*a.lost[k],avgStock,cover:meanDem>0?avgStock/meanDem:0,hold:a.hold[k],prem:a.prem[k],localPrem:a.rec[k]*SUPS[i].prem,rev:a.rev[k],profit,
    carried:carried?R.left[k]:0,carriedVal:carried?R.md[k]:0,cleared:carried?0:R.left[k],capCut,avgLevel:levels.length?sum(levels)/levels.length:0,rec:polRec(k),fc:R.fc[k],meanDem,fcErr,hind,
    endCover:meanDem>0?R.left[k]/meanDem:0,
    verdict:short.length>=3?"short":((avgStock>0.9*meanDem||R.left[k]>1.5*meanDem)&&meanDem>0)?"heavy":"balanced"};   // too much stock is either a high average through the year or more than a month and a half left at the end
}
const polVerdict={short:["Ran short too often","bad"],heavy:["More stock than it needed","warn"],balanced:["Well balanced","good"]};
/** The traffic light for how the Crossover was balanced: all three outcomes are shown and the one that happened is lit; the others are dimmed. */
const polLights=v=>`<div class="tlights" role="group" aria-label="How the ${NAME[polKeys()[0]]} was balanced this year">${[["short","red"],["heavy","amber"],["balanced","green"]].map(([id,col])=>`<span class="lamp ${col}${v===id?" on":""}" aria-current="${v===id}"><i aria-hidden="true"></i>${polVerdict[id][0]}${v===id?'<span class="vh"> (this year)</span>':""}</span>`).join("")}</div>`;
/** One board member's sentence about the Crossover, in the member's own area (Mia profit, Dev service, Lena inventory, Tomas forecasting, Aisha cost and risk). */
function polRemark(i,R){
  const c=R.cross,nm=NAME[c.k],f=x=>pc(x,0);
  if(i===0)return `The ${nm} earned ${M$(c.profit)}${R.profit>0?`, ${f(c.profit/R.profit)} of the year\u2019s profit`:""}.`;
  if(i===1)return c.short.length?`The ${nm} was in stock in ${c.inStock} of 12 months and ran short in ${fmtMon(c.short)}, losing ${num(c.lost,1)}k sales and ${M$(c.lostMargin)} of margin.`:`The ${nm} was in stock in all 12 months. That is what a year-round bike is for.`;
  if(i===2)return `The ${nm} held ${num(c.avgStock,1)}k on average, which cost ${M$(c.hold)} to hold; ${c.carried>0?`${num(c.carried,1)}k (${M$(c.carriedVal)}) carries into next year.`:c.cleared>0?`${num(c.cleared,1)}k was left at the end and cleared.`:"nothing is left at the end."}`;
  if(i===3)return `You expected ${num(c.fc,1)}k a month of the ${nm}; ${num(c.meanDem,1)}k a month was the truth, ${f(c.fcErr)} off.${c.hind&&c.hind.bestGain>1?` The best level in hindsight was ${num(c.hind.bestS,1)}k against your ${num(c.avgLevel,1)}k.`:""}`;
  return `As our year-round line the ${nm} is built only at ${SUPS[PROD[c.k].onlyAt].n}, whose $${num(SUPS[PROD[c.k].onlyAt].prem,0)} a bike over design cost came to ${M$(c.localPrem)} this year${c.capCut.length?`, and its capacity cut your order in ${fmtMon(c.capCut)}`:""}.`;
}
/** The Board room card: how the Crossover was balanced this year. */
function polBoardHTML(R){
  const c=R.cross,nm=NAME[c.k],h=c.hind,H=G.hist;
  const hindLine=h?(h.bestGain>1?`In hindsight the best level was <b>${num(h.bestS,1)}k</b>, worth ${M$(h.bestGain)} more than the level you used (${num(c.avgLevel,1)}k on average). ${Math.abs(c.avgLevel-c.rec)>0.05?` The recommended level of ${num(c.rec,1)}k would have made ${h.recGain>=0?M$(h.recGain)+" more":M$(-h.recGain)+" less"} than yours.`:" That was the recommended level."}`:`Your level was within ${M$(Math.max(0,h.bestGain))} of the best level in hindsight.`):"";
  return `<div class="card cross"><h3>The ${nm}: how you balanced it</h3>${polLights(c.verdict)}
    <p class="cap">The ${nm} sells in every month, so the board looks at it month by month: how often it ran short, how much stock it carried to avoid that, and what each cost. The board scores each year on the ${KEYS.filter(k=>!PROD[k].policy).map(k=>NAME[k]).join(" and the ")} alone, so the ${nm} does not change the stars, the votes or the review: this card and the comments above are the board\u2019s view of it.</p>
    <table class="tbl cross-sum"><tbody>
      <tr><td class="l">Months in stock</td><td><b>${c.inStock} of 12</b>${c.short.length?` (short in ${fmtMon(c.short)})`:""}</td></tr>
      <tr><td class="l">Sales lost to shortages</td><td>${num(c.lost,1)}k of ${num(c.demand,1)}k demanded, ${M$(c.lostMargin)} of margin</td></tr>
      <tr><td class="l">Average stock held</td><td>${num(c.avgStock,1)}k, about ${num(c.cover,1)} months of demand, costing ${M$(c.hold)} to hold</td></tr>
      <tr><td class="l">At the end of the year</td><td>${c.carried>0?`${num(c.carried,1)}k carries into next year, valued at its cost of ${M$(c.carriedVal)}`:c.cleared>0?`${num(c.cleared,1)}k left and cleared at the year-end price`:"nothing left over"}</td></tr>
      <tr><td class="l">Level used / recommended</td><td>${num(c.avgLevel,1)}k / ${num(c.rec,1)}k${c.capCut.length?`; ${SUPS[PROD[c.k].onlyAt].n}\u2019s capacity cut your order in ${fmtMon(c.capCut)}`:""}</td></tr>
      <tr><td class="l">Profit from the ${nm}</td><td><b>${M$(c.profit)}</b>${R.profit>0?`, ${pc(c.profit/R.profit,0)} of the year\u2019s profit`:""}</td></tr>
    </tbody></table>
    ${hindLine?`<p class="note">${hindLine}</p>`:""}
    <details><summary>Month by month</summary><div class="scroll"><table class="tbl cross-t"><tr><th class="l">Month</th><th>Demand</th><th>Delivered</th><th>Sold</th><th>Short</th><th>Stock at month end</th></tr>${H.map((x,t)=>`<tr${x.lost[c.k]>1e-9?' class="short"':""}><td class="l">${MON[t]}</td><td>${num(x.dem[c.k],1)}</td><td>${num(x.rec[c.k],1)}</td><td>${num(x.sold[c.k],1)}</td><td>${x.lost[c.k]>1e-9?num(x.lost[c.k],1):"\u00b7"}</td><td>${num(x.inv[c.k],1)}</td></tr>`).join("")}</table></div></details></div>`;
}
/** The final screen: the Crossover over the years played. */
function polFinalHTML(rs){
  const cs=rs.filter(r=>r.cross);if(!cs.length)return "";const nm=NAME[cs[0].cross.k],n=cs.length,sum=f=>cs.reduce((s,r)=>s+f(r.cross),0);
  const months=12*n,short=sum(c=>c.short.length),tot=sum(c=>c.profit),worst=cs.reduce((w,r)=>r.cross.short.length>w.cross.short.length?r:w,cs[0]);
  return `<div class="card cross"><h3>The ${nm} over ${n} year${n>1?"s":""}</h3>
    <p>It was in stock in ${months-short} of ${months} months${short?` and ran short in ${short}${worst.cross.short.length>0?`, most in year ${worst.y+1} (${worst.cross.short.length})`:""}`:""}. It earned ${M$(tot)} in all, carrying ${num(sum(c=>c.avgStock)/n,1)}k on average, which cost ${M$(sum(c=>c.hold))} to hold${short?` against ${M$(sum(c=>c.lostMargin))} of margin lost to shortages`:""}.</p>
    <div class="scroll"><table class="tbl cross-t"><tr><th class="l"></th>${cs.map(r=>`<th>Year ${r.y+1}</th>`).join("")}</tr>
      <tr><td class="l">Months in stock</td>${cs.map(r=>`<td>${r.cross.inStock} of 12</td>`).join("")}</tr>
      <tr><td class="l">Average stock</td>${cs.map(r=>`<td>${num(r.cross.avgStock,1)}k</td>`).join("")}</tr>
      <tr><td class="l">Profit</td>${cs.map(r=>`<td>${M$(r.cross.profit)}</td>`).join("")}</tr>
      <tr><td class="l">Left on the table vs the best level</td>${cs.map(r=>`<td>${r.cross.hind?M$(Math.max(0,r.cross.hind.bestGain)):"\u2013"}</td>`).join("")}</tr>
      <tr><td class="l">Verdict</td>${cs.map(r=>`<td>${polVerdict[r.cross.verdict][0]}</td>`).join("")}</tr></table></div></div>`;
}


/** THE BOARD'S VIEW OF A YEAR WITH THE CROSSOVER IN IT. The board's decision (the five measures, the stars, the votes, the caps, the reviews, a dismissal) must not depend on the Crossover: a year played with it is scored exactly as the same
 *  year without it. So the five measures are worked out here on the products the policy does not run, from the same plan and the same world, and written over the ones closeYear has just worked out for every product; the all-product
 *  figures are kept in R.all. Profit and the money itself still include the Crossover. The Crossover's own contribution is found by replaying the year with and without it (the replay reproduces the year's profit, which the tests check), so the
 *  costs it brings with it, such as Local Assembly's sign-up fee, go with it. R.profitB and R.perfectB are the profit and hindsight potential the board's ratio is made from. */
function boardView(R){
  const SK=KEYS.filter(k=>!PROD[k].policy),a=G.acc,D=G.D,sum=(f)=>SK.reduce((s,k)=>s+f(k),0);
  const prodS=G.prod.map(p=>perKey(k=>PROD[k].policy?new Array(12).fill(0):p[k])),full=replayDetail(G.prod,G.act),seas=replayDetail(prodS,G.act,SK);
  const profitB=R.profit-(full.profit-seas.profit),setupB=R.setup-(full.setup-seas.setup);
  const perfectB=sum(k=>(D[k].P-G.cmin[k])*(a.dem0?a.dem0[k]:a.dem[k]))-sum(k=>(R.shockK&&R.shockK[k])||0);
  const sold=sum(k=>a.sold[k]),dem=sum(k=>a.dem[k]),rec=sum(k=>a.rec[k]),left=sum(k=>R.left[k]),rev=sum(k=>a.rev[k]+R.md[k]),prem=sum(k=>a.prem[k]);   // revenue as closeYear counts it: sales plus what the leftovers cleared for
  const shockB=sum(k=>(R.shockK&&R.shockK[k])||0);
  const miss=SK.reduce((t,k)=>{const i=KEYS.indexOf(k),m=R.meanDem[k],F=R.fc[k];return t+Math.abs(F-m)/m;},0)/SK.length;
  R.all={ratio:R.ratio,fill:R.fill,leftPct:R.leftPct,fcErr:R.fcErr,costPct:R.costPct};
  R.profitB=profitB;R.perfectB=perfectB;
  R.ratio=perfectB>0?profitB/perfectB:0;R.fill=dem>0?sold/dem:1;R.leftPct=rec>0?left/rec:0;R.fcErr=miss;
  R.costPct=rev>0?(Math.max(0,prem-shockB)+setupB+R.fees+G.led.research+R.promo+R.hedge+R.contr)/rev:0;
}
