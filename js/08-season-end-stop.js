/* ===== SEASON-END STOP: what to do with the leftover bikes (both tracks) =====
 * When September has been played and bikes are left, the Advance buttons stop until the player confirms how to sell them. The engine itself never waits, so a game
 * played without the interface (tests, bots) simply dumps leftovers at year end, exactly as before. Dumping is not free: the pile sits in the warehouse until December. */
const endLeft=()=>KEYS.filter(k=>G.inv[k]>0);
const endPending=()=>G.m===9&&!(G.lo&&G.lo.ok)&&endLeft().length>0;
const dumpHold=(k,q)=>G.D[k].h*q*OFF.months;
const endValue=(k,q,x)=>closeoutPlan(k,q,x).total-(clearRev(k,q)-dumpHold(k,q));
function endRender(){
  const el=$("#endCard");if(!el)return;
  const lo=loOf();
  if(G.m<9){el.innerHTML="";return;}
  if(G.m===9&&!lo.ok){
    const left=endLeft();if(!left.length){el.innerHTML="";return;}
    const coach=G.cfg.help>=1,planner=G.cfg.help>=2,per=(k,x)=>G.D[k].mu*OFF.share*elast(1-x);
    const items=left.map(k=>{const q=G.inv[k],cur=lo[k]||0,cmp=OFF.discs.map(x=>`${Math.round(x*100)}% off ${sgn$(endValue(k,q,x))}`).join(" · ");
      return `<div class="saleitem"><b>${NAME[k]}: ${num(q,1)}k left over</b> <span class="tag2">about ${M$(G.D[k].c*q)} at cost</span>
        <label class="sronly" for="eo${k}">How to sell the leftover ${NAME[k]}</label><select class="sel" id="eo${k}"><option value="0" ${!cur?"selected":""}>Dump at year end</option>${OFF.discs.map(x=>`<option value="${x}" ${x===cur?"selected":""}>Closeout at ${Math.round(x*100)}% off (about ${num(per(k,x),1)}k a month)</option>`).join("")}</select>
        <p class="tag2">Dumping keeps them in the warehouse until December, costing ${M$(dumpHold(k,q))} in holding cost, then clears them for ${M$(clearRev(k,q))}.</p>
        ${returnHTML(k,lo)}
        ${planner?`<p class="tag2">Against dumping: ${cmp}</p>`:""}</div>`;}).join("");
    el.innerHTML=`<div class="card endcard"><h3>The selling season is over</h3><p class="cap">Nothing more sells at full price, and ${left.map(k=>`${num(G.inv[k],1)}k ${NAME[k]}`).join(" and ")} ${left.length>1?"are":"is"} left in your warehouse. Every month they stay costs holding cost, and bikes still unsold after December are cleared at a price far below cost. A closeout sells them over October to December at a discount, at the thin demand of the off-season. Choose for each pile, then confirm.</p><div class="salegrid">${items}</div>${coach?`<p class="note">${COACH_LEV.closeout}</p>`:""}<div class="actions"><button class="btn go" id="endOk" type="button">Confirm and continue</button><span class="tag2">You can change your choice until you confirm.</span></div></div>`;
    KEYS.forEach(k=>{const sl=$("#eo"+k);if(sl)sl.addEventListener("change",()=>{doCloseout(k,+sl.value||null);saveGame();endRender();});
      const er=$("#er"+k);if(er){er.addEventListener("input",()=>{doReturn(k,+er.value);const t=$("#erv"+k);if(t)t.textContent=returnText(k);});er.addEventListener("change",()=>{doReturn(k,+er.value);saveGame();endRender();const e2=$("#er"+k);if(e2)e2.focus();});}});
    $("#endOk").addEventListener("click",()=>{tbApplyReturns();lo.ok=true;lo.q0=perKey(k=>G.inv[k]);pRefresh();});
    return;}
  const rows=KEYS.filter(k=>lo.q0&&lo.q0[k]>0).map(k=>{const cs=(G.acc.clos&&G.acc.clos[k])||{sold:0,rev:0};
    return lo[k]!=null?`<li><b>${NAME[k]}</b>: closeout at ${Math.round(lo[k]*100)}% off. ${num(cs.sold,1)}k sold so far for ${M$(cs.rev)}; ${num(G.inv[k],1)}k still in the warehouse${G.m>=12&&G.inv[k]>0?", cleared at the year-end price":""}.</li>`
      :`<li><b>${NAME[k]}</b>: held until year end, then cleared at the clearance price.</li>`;}).join("");
  const rets=KEYS.filter(k=>G.act&&G.act.ret&&G.act.ret[k]).map(k=>{const x=G.act.ret[k];return `<li><b>${NAME[k]}</b>: ${num(x.q,1)}k returned to ${Object.keys(x.by).map(i=>SUPS[+i].n).join(" and ")} for ${M$(x.rev)}.</li>`;}).join("");
  el.innerHTML=(rows||rets)?`<div class="card endcard"><h3>Leftover bikes</h3><ul class="list">${rets}${rows}</ul></div>`:"";
}

/* ---- returns to a supplier under a buyback contract (10b-buyback.js): the control and what it is worth ---- */
/** The best buyback price on offer for bike k, among the suppliers that sold you some. */
const returnPrice=k=>Math.max(0,...tbSuppliers().filter(i=>(G.acc.recS&&G.acc.recS[i+k])>1e-9).map(i=>G.act.contract[i].t[k].b));
/** What returning the chosen number of bike k is worth against not returning any, with the rest sold the way the player chose (closeout or dump). */
function returnText(k){
  const lo=loOf(),want=(lo.want&&lo.want[k])||0,q=G.inv[k],disc=lo[k]||null;if(!(want>1e-9))return "Return none: the bikes follow your closeout or dump choice.";
  const x=tbReturn(k,want),gain=x.rev+tbOtherValue(k,q-x.q,disc)-tbOtherValue(k,q,disc);
  return `Returning ${num(x.q,1)}k brings ${M$(x.rev)}. With the other ${num(q-x.q,1)}k sold the way you chose, that is ${M$(Math.abs(gain))} ${gain>=0?"more":"less"} than returning none.`;
}
function returnHTML(k,lo){
  if(!tbOn())return "";const mx=tbMax(k);if(!(mx>1e-9))return "";const want=(lo.want&&lo.want[k])||0;
  return `<label for="er${k}">Return ${NAME[k]} to the supplier at $${num(returnPrice(k),2)} a bike (up to ${num(mx,1)}k, what it sold you)</label>
        <input class="inp" type="number" id="er${k}" min="0" max="${mx}" step="0.5" value="${want}"><p class="tag2" id="erv${k}">${returnText(k)}</p>`;
}
