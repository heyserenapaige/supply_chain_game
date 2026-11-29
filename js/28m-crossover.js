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
  const fc=G.fc&&G.fc[k]!=null?G.fc[k]:G.D[k].mu;
  host.innerHTML=`<div class="card pol"><h3>${NAME[k]}: order up to a level</h3>
    <p class="cap">The ${NAME[k]} sells every month and only ${SUPS[i].n} builds it, so you do not plan it in the schedule. Each month the game orders enough to bring the stock on hand up to your level, as far as ${SUPS[i].n} has capacity free that month. A higher level means fewer months without bikes and more stock to hold. Stock left at the end of the year carries into the next.</p>
    <div class="pol-row"><label for="polS">Order-up-to level (thousand bikes)</label><input type="number" id="polS" min="0" max="100" step="0.5" inputmode="decimal" value="${S}"><button type="button" class="btn" id="polRecBtn"${mine?"":" disabled"}>Use the recommended level</button></div>
    <p class="tag2" id="polWhy" role="status">${mine?`Your level, ${num(S,1)}k. The recommended level is ${num(rec,1)}k.`:`The recommended level, ${num(rec,1)}k: your forecast of ${num(fc,1)}k a month plus enough safety stock, 1.96 \u00d7 ${pc(PROD[k].noise,0)} of it, for about 97.5% of months without a stockout.`}</p>
    <table class="tbl pol-t"><tbody>
      <tr><td class="l">Stock on hand now</td><td>${num(inv,1)}k</td></tr>
      <tr><td class="l">${m<12?"Next order, in "+MON[m]:"Season over"}</td><td>${blocked?"Not possible: "+SUPS[i].n+" cannot build this design":m<12?num(next,1)+"k"+(want>free+1e-9?" (limited by "+SUPS[i].n+"\u2019s free capacity, "+num(free,1)+"k)":""):"\u2013"}</td></tr>
    </tbody></table>
    ${polAdviceHTML(k,rec,mine)}
    ${log.length?`<details class="pol-log"><summary>Orders so far this year</summary><div class="scroll"><table class="tbl pol-t"><tr><th class="l">Month</th><th>Stock before</th><th>Level</th><th>Ordered</th></tr>${log.map(x=>`<tr><td class="l">${MON[x.m]}</td><td>${num(x.pos,1)}k</td><td>${num(x.S,1)}k</td><td>${num(x.q,1)}k</td></tr>`).join("")}</table></div></details>`:""}</div>`;
  const ask=$("#polAsk");if(ask)ask.addEventListener("click",()=>{POLADV=polAdvice(k);pRefresh();const e=$("#polAsk");if(e)e.focus();});
  const inp=$("#polS");
  inp.addEventListener("change",()=>{const v=+inp.value;if(isFinite(v)&&v>=0&&v<=100&&G.pol&&G.pol[k]){G.pol[k].S=Math.round(v*10)/10;saveGame();pRefresh();const e=$("#polS");if(e)e.focus();}else{$("#polWhy").textContent="Enter a level between 0 and 100.";}});
  const rb=$("#polRecBtn");if(rb)rb.addEventListener("click",()=>{if(G.pol&&G.pol[k])G.pol[k].S=null;saveGame();pRefresh();const e=$("#polS");if(e)e.focus();});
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
