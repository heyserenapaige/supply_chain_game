/* ===== DIRECTOR TRACK SCREENS ===== */
/** What the player has typed or selected in the Director cards, kept so a redraw does not lose it. */
const dirUI={spot:{},sale:{},ev:null,rec:null};
/** The per-product parts of the Director screens' own state (what is typed in each spot-buy box, each bike's chosen discount), made for the products in play when a game starts: the list is not known when the page loads. */
function dirUIInit(){dirUI.spot=perKey(()=>"");dirUI.sale=perKey(()=>0.2);}
dirUIInit();   // spot: what is typed in each bike's spot-buy box; sale: each bike's chosen discount
/** Signed money for expected-profit changes, e.g. +$0.4M. */
const sgn$=v=>Math.abs(v)<50?"about $0":(v>=0?"+":"−")+"$"+(Math.abs(v)/1000).toFixed(1)+"M";   // one decimal: the estimate itself is only good to about $0.1M
/**
 * Expected change in profit ($ thousand) from taking an action, judged by the shared forecast on the SAME random draws with and without it.
 * @param {function} modify - receives a copy of the action record and adds the action to it. @param {object|null} evx - event to include (for event responses).
 * @param {number} N - draws. @param {number} extra - a cost that is booked outside the action record (the promotion). @param {number} [base] - the forecast mean without the action, if already known.
 */
function leverGain(modify,evx,N,extra,base){
  const saved=G.act;if(base==null)base=futureMean(N,evx);
  G.act=JSON.parse(JSON.stringify(saved));
  try{modify(G.act);return futureMean(N,evx)-extra-base;}finally{G.act=saved;}
}
/** Expected profit change of one response to the pending event, against doing nothing (see leverGain). */
function eventGain(pd,opt,base){
  return leverGain(a=>{a.choice={type:pd.type,opt,m:pd.t0};eventSpots(pd,opt).forEach(s=>a.spot.push(s));},pd,400,(pd.type==="discount"&&opt==="promo")?DR.PROMO_COST:(pd.type==="freight"&&opt==="lock")?SHOCK.lockFee:0,base);
}
/** HTML for an expected-profit figure (Planner level only). */
const gainHTML=v=>v==null?"":`<span class="gain ${v>=0?"pos":"neg"}" title="A simulation estimate, good to about $0.1M">Expected profit ${sgn$(v)}</span>`;
/** Short Coach-level guidance for each lever and event. */
const COACH_LEV={exp:"Expediting pays when a delivery would otherwise arrive after a shortage month and the bikes would sell at full margin. It costs money on every bike moved, so use it for the bike that loses more when it runs out.",
  spot:"A spot buy costs more per bike but arrives next month with no fee. It is the answer to a surprise shortage; it is wasted if you are already well stocked.",
  sale:"Stock you have already paid for is a sunk cost: what matters is the sale price against the clearance price you would otherwise get. A sale pays when the extra bikes it sells are worth more than the discount you give away on bikes that would have sold anyway. If supply is tight, there are no extra bikes to sell.",
  warn:"A warning gives you time to act cheaply. Moving a batch one month earlier costs less per bike than air freight later, but it is wasted if the strike does not happen. Batches due in the strike month are the ones at risk.",
  freight:"A rate lock pays when a lot of your supply comes from overseas and you cannot move it. If most of your bikes are near-shore, absorbing the surcharge costs little. Raising prices loses volume quickly (demand is more sensitive to rises than to cuts), so it only helps when you are short of bikes.",
  closeout:"A closeout turns a pile into cash over three months, but off-peak demand is thin and unsold bikes keep costing holding money. A deeper discount clears more of a big pile; for a small pile 30% is enough. Whatever is left after December is dumped at the year-end price, which is better for a smaller pile.",
  contractRules:"Rules of thumb from the research and the simulation. Take-or-pay: pick the tier whose contract quantity your plan already reaches, never one that forces you to over-order, and be wary of it when your forecast is low. Reserve capacity only at a supplier whose plan comes within about 5k a month of its base capacity: Qingdao rarely does, Penang sometimes does. Flexibility repays only if you revise that supplier more than (the premium on its volume divided by its change fee) times, which is about 1.5 to 1.7 times for these volumes, and a rational manager revised each supplier only about 0.6 times a season. A reliable carrier (88% of ships on time against 55%) is usually worth its $4 a bike.",
  contract:"A contract is insurance you buy before you know what the year holds. Capacity pays if you need more bikes than the base capacity; flexibility pays if you change your mind more than once. Both cost money whether or not you need them.",
  strike:"Air freight keeps the affected bikes on time at a fee. An emergency lot arrives a month later. Waiting costs nothing but loses sales if you have little stock.",
  viral:"Raising the price earns more per bike but cuts demand. It works when you cannot supply all the extra demand anyway. A spot buy works when you can sell every extra bike.",
  discount:"Matching the price recovers volume but cuts the price on every bike: best when you are overstocked. A promotion costs a fixed sum for a small lift. Holding is best when stock is tight."};
/** Draws the decision card (when an event needs a response) and the levers card. Rebuilt on every Production-room refresh; typed values come back from dirUI. */
function renderDirector(){
  const dec=$("#evDecide"),box=$("#leverBox");if(!dec||!box)return;
  if(!G.act){dec.innerHTML="";box.innerHTML="";return;}
  const help=G.cfg.help,planner=help>=2,coach=help>=1,m=G.m,a=G.act,D=G.D,pd=pendingDecision();
  const keep=document.activeElement&&document.activeElement.id,N=400;
  const baseMean=planner&&(pd||G.clock)?futureMean(N,pd||null):0,wn=warnActive();
  // --- warning card (no decision needed) ---
  if(wn&&!pd){
    const lots=monthLots(wn.t0,G.prod,null,G.defLots,null,G.act).filter(l=>SUPS[l.i].L>=2),ex=perKey(()=>0);lots.forEach(l=>{ex[l.k]+=l.q;});
    dec.innerHTML=`<div class="card warn" role="group" aria-labelledby="wnH"><h3 id="wnH" tabindex="-1">Shipping watch: possible port strike in ${FULL[wn.t0]}</h3>
      <p>Dockworkers are threatening a strike in ${FULL[wn.t0]}. If it goes ahead, deliveries due that month from suppliers with a lead time of 2+ months (Qingdao, Penang) will ${strikeSlipClause()}. Warnings like this have proved right about ${Math.round(WARN.p*100)}% of the time.</p>
      <p>${KEYS.reduce((s,k)=>s+ex[k],0)>0?`Due that month from those suppliers: ${KEYS.map(k=>`<b>${num(ex[k],1)}k ${NAME[k]}</b>`).join(" and ")}.`:"Nothing from those suppliers is due that month."} You have until then to move batches earlier with the expedite lever below (batches due in ${FULL[wn.t0]} are marked), spot-buy from Local Assembly, or simply take the risk.${planner?` The expected-profit figures below count the strike at ${Math.round(WARN.p*100)}%.`:""}</p>
      ${coach?`<p class="note">${COACH_LEV.warn}</p>`:""}${pqWatchHTML(wn)}</div>`;
  }else if(!pd)dec.innerHTML="";
  // --- decision card ---
  if(pd){
    const opts=eventOptions(pd.type),name={strike:"Port strike",viral:"Viral review",discount:"Competitor discount",freight:"Freight-rate shock"}[pd.type];
    const intro={strike:`${FULL[pd.t0]}: a port strike is under way. Deliveries due this month from suppliers with a lead time of 2+ months will ${strikeSlipClause()} unless you act.`,
      viral:`${FULL[pd.t0]}: a popular reviewer praises the Trail. Trail demand is up about 18% from this month.`,
      discount:`${FULL[pd.t0]}: a competitor launches a deep discount on commuter bikes. Commuter demand is down about 12% from this month.`,
      freight:`${FULL[pd.t0]}: ocean freight rates have spiked. Bikes arriving from overseas suppliers (lead time 2+ months) cost about $${SHOCK.S} more each from this month.`}[pd.type];
    if(!opts.some(o=>o.opt===dirUI.ev))dirUI.ev=opts[0].opt;
    dec.innerHTML=`<div class="card decide" role="group" aria-labelledby="decH"><h3 id="decH" tabindex="-1">Decision needed: ${name}</h3><p>${intro}</p>
      <p class="cap">Choose a response. The game cannot advance until you confirm.${planner?" Expected profit is measured against doing nothing.":""}</p>
      <fieldset class="decset"><legend class="sronly">Your response</legend>${opts.map((o,i)=>`<label class="decopt"><input type="radio" name="evopt" value="${o.opt}" ${o.opt===dirUI.ev?"checked":""}><span><b>${o.label}</b><br><span class="tag2">${o.desc}</span>${planner&&i>0?`<br>${gainHTML(eventGain(pd,o.opt,baseMean))}`:""}</span></label>`).join("")}</fieldset>
      ${coach?`<p class="note">${COACH_LEV[pd.type]}</p>`:""}<div class="actions"><button class="btn go" id="evConfirm" type="button">Confirm response</button></div></div>`;
    dec.querySelectorAll("input[name=evopt]").forEach(r=>r.addEventListener("change",()=>{dirUI.ev=r.value;}));
    $("#evConfirm").addEventListener("click",()=>{const r=chooseEvent(dirUI.ev);dirUI.ev=null;pRefresh(r.ok?"Response recorded.":r.why);const h=$("#leverBox h3");if(h)h.focus();});
  }
  // --- levers card ---
  const clock=G.clock,gain=mod=>planner&&clock?leverGain(mod,null,N,0,baseMean):null;
  let h=`<div class="card" id="levers"><h3 tabindex="-1">Director levers</h3><p class="cap">In-season actions you can take once the season is under way. Each has a cost, a limit and a deadline. Used so far: expedites ${a.exp.length} of ${DR.EXP_MAX_N}, spot buys ${a.spot.filter(e=>!e.ev).length} of ${DR.SPOT_MAX_N}.</p>`;
  if(!clock)h+=`<p class="note">The levers open when you press the first advance button. Until then, change the schedule directly: it is free.</p>`;
  // expedite
  h+=`<h4 class="sub4">Expedite a batch</h4><p class="tag2">Fly bikes in 1 month early (+$${DR.EXP_FEE} per bike) or 2 months early (+$${DR.EXP_FEE2}), by air, up to ${DR.EXP_MAX_Q}k bikes a time. Only overseas suppliers (lead time 2+ months).${coach?" "+COACH_LEV.exp:""}</p>`;
  const rows=[];if(clock&&a.exp.length<DR.EXP_MAX_N)SUPS.forEach((s,i)=>{if(s.blocked||s.L<2)return;KEYS.forEach(k=>{for(let tau=0;tau<12;tau++){const arr=tau+s.L;if(arr<m||arr>8)continue;if(!(expediteQty(i,k,tau)>1e-9))continue;if(expediteCheck(i,k,tau,1)&&expediteCheck(i,k,tau,2))continue;rows.push({i,k,tau,arr,q:expediteQty(i,k,tau)});}});});
  if(clock&&a.exp.length>=DR.EXP_MAX_N)h+=`<p class="note">You have used all ${DR.EXP_MAX_N} expedites this season.</p>`;
  else if(clock&&!rows.length)h+=`<p class="note">No batch is waiting that could arrive earlier.</p>`;
  else if(rows.length)h+=`<div class="scroll lev"><table class="tbl"><tr><th class="l">Batch</th><th>Due</th><th>Quantity</th><th>1 month earlier</th><th>2 months earlier</th></tr>${rows.map((r,n)=>`<tr><td class="l">${SUPS[r.i].n}, ${NAME[r.k]}</td><td>${MON[r.arr]}${wn&&r.arr===wn.t0?" <span class=\"chip a\">strike month</span>":""}</td><td>${num(r.q,1)}k</td>${[1,2].map(d=>{const why=expediteCheck(r.i,r.k,r.tau,d),g=why?null:gain(x=>x.exp.push({i:r.i,k:r.k,tau:r.tau,qty:r.q,d,m}));
      return why?`<td><span aria-label="Not possible: it would arrive before the month about to be played" title="Not possible: it would arrive before the month about to be played">·</span></td>`:`<td><button class="btn" data-exp="${r.i}|${r.k}|${r.tau}|${d}" type="button">Move to ${MON[r.arr-d]} (${M$(r.q*DR.EXP_FEE*d)})</button>${g==null?"":`<br>${gainHTML(g)}`}</td>`;}).join("")}</tr>`).join("")}</table></div>`;
  // spot buy
  const sq=KEYS.map(k=>Number(dirUI.spot[k]||0)||0),sWhy=spotCheck(...KEYS.map(k=>dirUI.spot[k])),sGain=(!sWhy)?gain(x=>{KEYS.forEach((k,i)=>{if(sq[i]>0)x.spot.push({m,k,qty:sq[i]});});}):null;
  h+=`<h4 class="sub4">Spot buy from Local Assembly</h4><p class="tag2">Up to ${DR.SPOT_MAX_Q}k bikes arriving ${m+1<=8?"in "+MON[m+1]:"next month"}, at design cost +$${DR.SPOT_PREM} per bike (${KEYS.map(k=>`${NAME[k]} $${num(D[k].c+DR.SPOT_PREM)}`).join(", ")}). No fixed fee.${batchOn()?` A model Local is not already making that month needs its own run: ${M$(RUN.S)} of setup and ${RUN.CAP}k of its capacity.`:""}${coach?" "+COACH_LEV.spot:""}</p>
    <div class="spotrow">${KEYS.map(k=>`<label for="sp${k}">${NAME[k]} (k)</label><input type="text" inputmode="decimal" id="sp${k}" value="${esc(dirUI.spot[k])}" size="4">`).join("")}<button class="btn" id="spGo" type="button" ${sWhy?"disabled":""}>Order</button></div>
    <p class="tag2" id="spWhy" role="status">${sWhy&&KEYS.some(k=>dirUI.spot[k])?esc(sWhy):""}${sGain!=null?gainHTML(sGain):""}</p>`;
  {const sf=$("#saleflag"),on=KEYS.filter(k=>a.sale[k]);   // persistent indicator: shown whenever a clearance sale is running
    if(sf){sf.hidden=!on.length;sf.innerHTML=on.map(k=>`<span><span class="onsale">ON SALE</span> ${NAME[k]} ${Math.round(a.sale[k].disc*100)}% off since ${MON[a.sale[k].m]}, until the end of September</span>`).join("");}}
  {const cb=$("#conBox");   // supplier contracts: chosen before the season, shown (locked) while it runs
    if(cb){const con=a.contract||(a.contract=[null,null,null,null]),any=con.some(c=>c);
      if(G.clock&&!any)cb.innerHTML="";
      else{const val=c=>!c?"0":c.type==="cap"?"c"+c.R:c.type==="top"?"t"+c.tier:c.type==="bb"?"b":c.type==="rs"?"r":"q",SI=[0,1];
        cb.innerHTML=`<div class="card" id="contracts"><h3>Supplier contracts</h3><p class="cap">${G.clock?"Your contracts for this season.":"One contract per overseas supplier, chosen before the season starts."} A <b>capacity</b> contract reserves extra bikes a month: a non-refundable fee of ${Math.round(CON.cap.fee*100)}% of the reserved value plus a deposit of ${Math.round(CON.cap.prepay*100)}% that is credited against bikes above the base capacity and lost if you do not use it (rates follow a real capacity reservation agreement${R('cirrus','cirrus26')}). A <b>flexibility</b> contract lets you revise a supplier's plan within ±${Math.round(CON.qf.band*100)}% of your opening plan with no change fee, for +$${CON.qf.prem} a bike, and commits you to at least ${Math.round((1-CON.qf.band)*100)}% of that volume. A <b>take-or-pay</b> contract gives a rebate on every bike you make if you reach its contract quantity, with a minimum take below which you pay full cost for the shortfall.${coach?" "+COACH_LEV.contract:""}</p>
          <div class="salegrid">${SI.map(i=>{const s=SUPS[i],c=con[i],one=c?contractCosts(G.prod,{contract:con.map((z,j)=>j===i?z:null)},G.D,i):null,cost=one?one.fee+one.fin+one.forfeit+one.short:0,peak=Math.max(0,...G.prod[i][KEYS[0]].map((x,t)=>planMonth(G.prod[i],t)));
            if(s.blocked){con[i]=null;return `<div class="saleitem"><b>${s.n}</b><p class="tag2">Unavailable this year, so no contract is possible.</p></div>`;}
            return `<div class="saleitem"><b>${s.n}</b><label class="sronly" for="ct${i}">Contract for ${s.n}</label><select class="sel" id="ct${i}" ${G.clock?"disabled":""}><option value="0" ${val(c)==="0"?"selected":""}>No contract</option>${CON.cap.steps.map(R=>`<option value="c${R}" ${val(c)==="c"+R?"selected":""}>Capacity +${R}k a month</option>`).join("")}${CON.top.tiers.map((T,k)=>`<option value="t${k}" ${val(c)==="t"+k?"selected":""}>Take-or-pay: ${+(T.d*100).toFixed(1)}% rebate for ${num(topTerms(i,k).acq,0)}k, take ${num(topTerms(i,k).min,0)}k</option>`).join("")}<option value="q" ${val(c)==="q"?"selected":""}>Flexibility ±${Math.round(CON.qf.band*100)}%</option>${tbOn()&&(tbMake(i)||val(c)==="b")?`<option value="b" ${val(c)==="b"?"selected":""}>Buyback (the game sets the terms)</option>`:""}${tbOn()&&(tbMakeRs(i)||val(c)==="r")?`<option value="r" ${val(c)==="r"?"selected":""}>Revenue share (the game sets the terms)</option>`:""}</select>
            ${conLine(i,c,cost,peak,planner)}
            ${G.clock&&c&&c.type==="qf"&&a.saved&&a.saved[i]>0?`<p class="tag2">Change fees waived so far: ${M$(a.saved[i])}.</p>`:""}</div>`;}).join("")}</div>${!G.clock&&planner?`<div class="actions"><button class="btn" id="recGo" type="button">Ask the Planner for a recommendation</button></div>${dirUI.rec&&dirUI.rec.key===recKey()?recHTML(dirUI.rec):""}`:""}${!G.clock&&coach&&!planner?`<p class="note">${COACH_LEV.contractRules}</p>`:""}</div>`;
        {const go=$("#recGo");if(go)go.addEventListener("click",()=>{logEv("advice_asked",{});go.disabled=true;view.inert=true;
          const bz=document.createElement("div");bz.id="recBusy";bz.className="busy";bz.setAttribute("role","status");bz.textContent="Working out the contracts…";document.body.appendChild(bz);
          recommendAsync((k,tot)=>{bz.textContent=`Working out the contracts… step ${k} of about ${tot}`;},r=>{dirUI.rec=r;bz.remove();view.inert=false;pRefresh();const o=$("#recOut");if(o){o.setAttribute("tabindex","-1");o.focus();}});});
          const ap=$("#recApply");if(ap)ap.addEventListener("click",()=>{const r=dirUI.rec;if(!r||G.clock)return;logEv("advice_applied",{});a.contract[0]=null;a.contract[1]=null;r.rec.pick.forEach((p,i)=>{if(p)a.contract[i]=p.type==="cap"?{type:"cap",R:p.R}:p.type==="bb"?tbMake(i):p.type==="rs"?tbMakeRs(i):{type:"top",tier:p.tier};});
            r.rec.flex.forEach((f,i)=>{if(f&&!a.contract[i])a.contract[i]={type:"qf"};});r.rec.car.forEach((c,i)=>{a.carrier[i]=c?1:0;});
            if(r.rec.o)loadSched(r.rec.o);else pRefresh("Recommendation applied.");});}
        SI.forEach(i=>{const el=$("#ct"+i);if(el&&!SUPS[i].blocked)el.addEventListener("change",()=>{if(G.clock||!DR.REAL)return;const v=el.value;con[i]=v==="0"?null:v==="b"?tbMake(i):v==="r"?tbMakeRs(i):v==="q"?{type:"qf"}:v[0]==="t"?{type:"top",tier:+v.slice(1)}:{type:"cap",R:+v.slice(1)};pRefresh();});});}}}
  // clearance sale
  h+=`<h4 class="sub4">Clearance sale</h4><p class="tag2">Cut a bike's price from this month to the end of September, once per bike, June to September. Demand rises with the discount (elasticity ${DR.ELAST}).${coach?" "+COACH_LEV.sale:""}</p><div class="salegrid">`;
  KEYS.forEach(k=>{const s=a.sale[k],disc=dirUI.sale[k],why=saleCheck(k,disc),g=(!why)?gain(x=>{x.sale[k]={m,disc};}):null;
    h+=`<div class="saleitem"><b>${NAME[k]}</b>${s?` <span class="onsale">ON SALE</span><p class="tag2">${Math.round(s.disc*100)}% off since ${MON[s.m]}, until the end of September.</p>`:`<label class="sronly" for="sl${k}">Discount for the ${NAME[k]}</label><select class="sel" id="sl${k}">${DR.SALE_STEPS.map(x=>`<option value="${x}" ${x===disc?"selected":""}>${Math.round(x*100)}% off (demand +${Math.round((elast(1-x)-1)*100)}%)</option>`).join("")}</select> <button class="btn" data-sale="${k}" type="button" ${why?`disabled title="${esc(why)}"`:""}>Start sale</button>${why&&m<DR.SALE_FROM?`<p class="tag2">${esc(why)}</p>`:""}${g==null?"":`<p class="tag2">${gainHTML(g)}</p>`}`}</div>`;});
  h+=`</div>`;
  
  if(a.log.length)h+=`<h4 class="sub4">What you have done this season</h4><ul class="list">${a.log.map(l=>`<li><b>${MON[Math.min(l.m,11)]}:</b> ${esc(l.txt)}</li>`).join("")}</ul>`;
  box.innerHTML=h+`</div>`;
  const redo=msg=>{pRefresh(msg);const hh=$("#levers h3");if(hh)hh.focus();};
  box.querySelectorAll("[data-exp]").forEach(b=>b.addEventListener("click",()=>{const [i,k,tau,d]=b.dataset.exp.split("|");const r=doExpedite(+i,k,+tau,+d);redo(r.ok?`Expedited ${num(r.qty,1)}k ${NAME[k]}: +${M$(r.cost)} in freight.`:r.why);}));
  box.querySelectorAll("[data-sale]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.sale,r=doSale(k,dirUI.sale[k]);redo(r.ok?`Clearance sale started on the ${NAME[k]}.`:r.why);}));
  
  KEYS.forEach(k=>{const s=$("#sl"+k);if(s)s.addEventListener("change",()=>{dirUI.sale[k]=+s.value;renderDirector();const e=$("#sl"+k);if(e)e.focus();});});
  const sp=()=>{KEYS.forEach(k=>{dirUI.spot[k]=$("#sp"+k).value;});};
  KEYS.map(k=>"sp"+k).forEach(id=>$("#"+id).addEventListener("input",()=>{sp();renderDirector();const e=$("#"+id);if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length);}}));
  $("#spGo").addEventListener("click",()=>{sp();const r=doSpot(...KEYS.map(k=>dirUI.spot[k]));if(r.ok){KEYS.forEach(k=>{dirUI.spot[k]="";});}redo(r.ok?"Spot buy ordered.":r.why);});
}
