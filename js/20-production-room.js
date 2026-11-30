/* ===== PRODUCTION ===== */
/**
 * Renders the Production room: status tiles, news, the monthly planning table, four supplier cards (rate controls, from/through months, preview,
 * Apply button), market-study card, help cards and the Advance / Finish / Close-year buttons. The month selects remember the player's chosen
 * "through" month (u.wish) so moving "from" past it and back does not lose it.
 */
function rProduction(){
  CT=[];
  if(!G.ui)G.ui=SUPS.map((s,i)=>Object.assign(Object.fromEntries(KEYS.map(k=>["r"+k,0])),{from:Math.max(G.m,Math.max(0,3-s.L)),through:8-s.L,wish:8-s.L}));   // u["r"+key]: the rate typed for each bike (rC, rT)
  view.innerHTML=`<div class="room"><h2>Year ${G.y+1} · Production room</h2>
    <p class="lead" id="plead"></p>
    <div class="card"><div class="saleflag" id="saleflag" role="status" hidden></div><div class="status" id="pst"></div><div id="pnews" style="margin-top:10px"></div><div class="actions" id="pact"><button class="btn go" id="adv" type="button"></button><button class="btn alt" id="advAll" type="button">Run to season end</button><button class="btn go" id="close" type="button">Close the year and meet the board</button><span class="tag2" id="advHint" role="status"></span></div></div>
    <div id="evDecide"></div> <div id="endCard"></div>
    <div id="coachP" class="coach" hidden></div>
    <div class="card" id="insP" hidden></div>
    <div class="card"><h3>Yearly planning</h3><p class="cap">Plain figures are actual; <i>italic</i> are planned deliveries and your forecast. Red means a shortage that month.</p><div class="scroll" id="ptab"></div></div>
    <div class="two">${KEYS.map((k,i)=>`<div class="card"><h3>${NAME[k]}: deliveries, demand, stock</h3><div class="plot" id="gP${i+1}"></div></div>`).join("\n      ")}</div> <div id="flowP"></div>
    <div id="polP"></div><div id="conBox"></div><div id="topU"></div><div id="leverBox"></div><div id="helpP" class="room-help"></div><h3 style="margin-top:4px">Suppliers</h3><p class="cap" id="utSum" hidden></p><div class="sgrid" id="sg"></div></div>`;
  SUPS.forEach((s,i)=>{
    const u=G.ui[i],card=document.createElement("div");card.className="sup";card.id="ps"+i;
    card.innerHTML=`<div class="hd"><b>${s.n}</b><span class="tag2" id="pt${i}"></span></div>
      <div class="meta">Lead time ${s.L} mo${s.L!==SUPS0[i].L?` <span class="flag-warn">(normally ${SUPS0[i].L})</span>`:""} · <span id="pcap${i}">capacity ${capOf(i)}k/month${capOf(i)>s.cap?` (${s.cap} + ${capOf(i)-s.cap} reserved)`:""}</span> for both bikes · +$${s.prem}/bike${s.prem!==SUPS0[i].prem?` <span class="flag-bad">(includes $${s.prem-SUPS0[i].prem} tariff)</span>`:""} · ${s.note}${s.blocked?`<br><b style="color:var(--brick)">Unavailable this year: it cannot build ${esc(s.blockedBy)}.</b>`:""}<br>Sign-up fee $${(s.K/1000).toFixed(2)}M when first used · change fee $${(s.F/1000).toFixed(2)}M per revision once the season clock starts</div>
      <div class="ut" id="ut${i}" hidden></div>
      <div class="cg" id="cc${i}"></div><div class="tag2" id="cx${i}"></div>
      <table class="strip" id="stp${i}"></table>
      <div class="actions" style="margin-top:8px"><button class="btn" id="ap${i}" type="button">Apply to schedule</button><span class="tag2" id="pv${i}"></span></div>`;
    $("#sg").appendChild(card);
    const cc=$("#cc"+i);
    // One slider per bike. Each bike's most is what the supplier can make less what the bikes before it take; changing a bike's rate pulls the rates of the bikes after it down to what is left.
    KEYS.forEach((k,ki)=>{const before=()=>KEYS.slice(0,ki).map(x=>u["r"+x]);
      ctl(cc,{label:NAME[k]+" (k/month)",min:0,maxFn:()=>s.blocked?0:(batchOn()?rateMaxFor(i,before()):capOf(i)-before().reduce((a,x)=>a+x,0)),step:1,get:()=>u["r"+k],set:v=>{u["r"+k]=v;KEYS.slice(ki+1).forEach((x,j)=>{const e=KEYS.slice(0,ki+1+j).map(y=>u["r"+y]);u["r"+x]=Math.min(u["r"+x],batchOn()?rateMaxFor(i,e):capOf(i)-e.reduce((a,y)=>a+y,0));});},after:pRefresh});});
    const sel=(label,key)=>{const r=document.createElement("div");r.className="row";r.style.gridTemplateColumns="1fr auto";const id="v"+(uid++);
      r.innerHTML=`<label for="${id}">${label}</label><select class="sel" id="${id}"></select>`;cc.appendChild(r);const el=$("select",r);
      el.addEventListener("change",()=>{const v=+el.value;if(key==="through"){u.through=v;u.wish=v;}else{u.from=v;u.through=Math.max(u.wish==null?u.through:u.wish,u.from);}pRefresh();});
      CT.push(()=>{const lo=key==="from"?G.m:u.from;let o="";for(let t=Math.min(lo,11);t<12;t++)o+=`<option value="${t}">${MON[t]}</option>`;if(el.innerHTML!==o)el.innerHTML=o;
        u[key]=cl(u[key],Math.min(lo,11),11);el.value=u[key];});};
    sel("Produce from","from");sel("through","through");
    if(G.act&&G.act.slipU&&s.L>=2){   // carrier choice: a reliable carrier costs more per bike and arrives on time far more often (fixed once the season starts)
      if(!G.act.carrier)G.act.carrier=[0,0,0,0];
      const r=document.createElement("div");r.className="row";r.style.gridTemplateColumns="minmax(0,1fr) minmax(0,auto)";const id="v"+(uid++);r.innerHTML=`<label for="${id}">Carrier</label><select class="sel" id="${id}" style="min-width:0;max-width:100%"></select>`;cc.appendChild(r);const el=$("select",r);
      const syncC=()=>{el.innerHTML=`<option value="0">Standard (${Math.round(LT.rel.std*100)}% on time)</option><option value="1">Reliable (${Math.round(LT.rel.good*100)}%, +$${LT.premGood}/bike)</option>`;el.value=String(G.act.carrier[i]||0);el.disabled=!!G.clock;el.title=G.clock?"The carrier is fixed once the season starts.":"";};
      el.addEventListener("change",()=>{G.act.carrier[i]=+el.value;pRefresh();});CT.push(syncC);syncC();}
    $("#ap"+i).addEventListener("click",()=>{
      const f=applySchedule(i,u.from,u.through,...KEYS.map(k=>u["r"+k]));pRefresh(f.fee>0?`Applied. ${f.kind==="setup"?"Sign-up fee":"Change fee"} ${M$(f.fee)} charged.`:"Applied.");});
  });
  buildHelpP();renderInsP();
  $("#adv").addEventListener("click",()=>{if(endPending())return;stepMonth();pRefresh();});
  $("#advAll").addEventListener("click",()=>{while(G.m<12&&!endPending()){const b4=G.m;stepMonth();if(G.m===b4)break;}pRefresh();});
  $("#close").addEventListener("click",()=>{closeYear();G.phase="board";render();});
  pRefresh();
}
/**
 * HTML for the news strip: the market-study alert, the dealer pre-order signal (from March), and an announcement once an event has started.
 */
function pNews(){
  const ev=W().ev,m=G.m,n=[];
  if(G.ins)n.push([G.ins.alert?"bad":"good","Market insights: "+(G.ins.alert?ALERT[G.ins.alert]:"no unusual shocks expected this season.")]);
  if(m>=2)n.push(["","Dealer pre-orders in: they point to about "+KEYS.map(k=>num(G.sig[k],1)+"k "+NAME[k]+"s").join(" and ")+" per month. Pre-orders are a hint, not a promise."]);
  if(ev&&m>=ev.t0){
    const dr=!!G.act;   // the Director Track is told the size of the effect, because it must decide how to respond
    if(ev.type==="viral")n.push(["good",`${FULL[ev.t0]}: a popular reviewer praises the Trail. ${dr?"Trail demand is up about 18%.":"Dealers expect stronger Trail demand."}`]);
    if(ev.type==="discount")n.push(["bad",`${FULL[ev.t0]}: a competitor launches a deep discount on commuter bikes. ${dr?"Commuter demand is down about 12%.":"Expect weaker Commuter demand."}`]);
    if(ev.type==="strike")n.push(["bad",`${FULL[ev.t0]}: port strike. Deliveries due that month from suppliers with a lead time of 2+ months ${strikeSlipClause()}.`]);
    if(G.act&&G.act.choice)n.push(["good",`Your response: ${eventOptions(G.act.choice.type).find(o=>o.opt===G.act.choice.opt).label}.`]);}
  if(G.act&&G.act.shock&&m>=G.act.shock.t0){n.push(["bad",`${FULL[G.act.shock.t0]}: ocean freight rates have spiked. Overseas bikes arriving now cost about $${SHOCK.S} more each${G.act.choice&&G.act.choice.type==="freight"?`. Your response: ${eventOptions("freight").find(o=>o.opt===G.act.choice.opt).label}.`:"."}`]);}
  {const w=shippingWarning();if(w){if(warnActive())n.push(["bad",`Shipping watch: dockworkers are threatening a strike in ${FULL[w.t0]}. See the warning below.`]);else if(!w.real&&G.m>w.t0)n.push(["good",`The strike threatened for ${FULL[w.t0]} was called off. No deliveries slipped.`]);}}
  {const hl=G.hist[m-1];if(G.act&&hl&&hl.late&&hl.late.length){const by={};hl.late.forEach(l=>{by[l.i]=by[l.i]||perKey(()=>0);by[l.i][l.k]+=l.q;});
    Object.keys(by).forEach(i=>n.push(["bad",`Late shipment: ${KEYS.map(k=>num(by[i][k],1)+"k "+NAME[k]).join(" and ")} due from ${SUPS[i].n} in ${FULL[m-1]} did not arrive. They are expected next month.`]));}}
  return n.map(x=>`<div class="news ${x[0]}">${x[1]}</div>`).join("");
}
/**
 * Recomputes and redraws every live production-room output after any change: the lead sentence, status tiles, the planning table (actual versus
 * planned deliveries, demand, stock or shortage), each supplier's strip, preview text and fee, the coach text and the Planner plan check.
 * @param {string} [msg] - optional one-off status line (for example after Apply).
 */
/** The projection the Production room draws for product k: month by month, deliveries, demand and stock. Past months are what happened. Future months run the plan forward: deliveries are what the schedule delivers (plus lots held back
 *  and any expedite or spot buy), plus, for a product the order-up-to policy runs, the order the policy will place that month (up to its level less the stock, within what Local Assembly has free); demand is the forecast in the months
 *  the product sells (the season for the two bikes, every month for the Crossover) times any event's effect; stock follows from them and a shortage shows as a negative number. demOf(t), if given, replaces the forecast demand: the tests
 *  use it to feed in the demand that really happened and check that the projection reproduces the engine. */
function prodProj(k,demOf){
  const m=G.m;let inv=G.inv[k];const rec=[],dem=[],stk=[];
  for(let t=0;t<12;t++){
    if(t<m){const h=G.hist[t];rec.push(h.rec[k]);dem.push(h.dem[k]);stk.push(h.inv[k]);}
    else{
      let r=plannedRec(k,t)+((G.defLots[t]||[]).filter(l=>l.k===k).reduce((s,l)=>s+l.q,0));
      if(PROD[k].policy&&!SUPS[PROD[k].onlyAt].blocked)r+=Math.floor(Math.min(Math.max(0,polLevel(k)-inv),localFree(t))*10+1e-9)/10;   // the policy's order that month
      const d=demOf?demOf(t):(sellsIn(k,t)?G.fc[k]:0)*actFx(k,t).dm,av=inv+r,sh=Math.max(0,d-av);inv=Math.max(0,av-d);rec.push(r);dem.push(d);stk.push(sh>0?-sh:inv);}}
  return {rec,dem,stk};
}
function pRefresh(msg){
  polRender();   // the Crossover's order-up-to panel (empty unless the Crossover is in the game)
  saveGame();syncAll();utilRenderP();flowRender("P");endRender();const m=G.m,a=G.acc,D=G.D;
  if(!G.ins&&G.insShown!==studyOpen())renderInsP();   // swap the buy buttons for the "window closed" note when April arrives
  $("#plead").textContent=endPending()?"The selling season is over. Decide what to do with the leftover bikes below before October is played.":m===0?"Plan your schedule before the clock starts: changes are free until you press the first advance button. Production in a month arrives after the supplier's lead time, and nothing sells before April.":
    m<12?`It is ${FULL[m]}. You see results up to ${FULL[m-1]}. Revise future production if needed (each revision costs a change fee), then advance.${G.act?" Director Track: the levers below let you expedite a batch, spot-buy bikes or run a clearance sale.":""}`:"The season is over. Close the year to face the board."+((KEYS.some(k=>G.inv[k]>0))?" Bikes still in the warehouse are cleared at the year-end price.":"");
  const rev=KEYS.reduce((s,k)=>s+a.rev[k],0),cost=KEYS.reduce((s,k)=>s+a.hold[k],KEYS.reduce((s,k)=>s+a.cogs[k],0))+G.led.setup+(G.led.run||0)+G.led.fees+G.led.research+(G.led.promo||0);
  const stats=[["Month",m<12?FULL[m]:"Year end"],...KEYS.map(k=>["Stock: "+NAME[k],num(G.inv[k],1)+"k"]),["Sales so far",M$(rev)],["Costs so far",M$(cost)],["Profit so far",M$(profitToDate())]];
  let hp=null;if(G.cfg.help>=2){hp=evalFuture(G.prod,600);stats.push(["If unchanged: expected profit",M$(hp.mean)],["Chance of a failed review",riskPct(hp.pFail,600)]);}
  $("#pst").innerHTML=stats
    .map(x=>`<div class="stat"><div class="k">${x[0]}</div><div class="v">${x[1]}</div></div>`).join("");
  $("#pnews").innerHTML=pNews()+(msg?`<div class="news good">${msg}</div>`:"")+pqMonthHTML();
  $("#insP").hidden=!(G.ins||m<=3);
  $("#adv").hidden=m>=12;$("#advAll").hidden=m>=12;$("#close").hidden=m<12;
  if(m<12)$("#adv").textContent="Advance: simulate "+FULL[m];
  {const pd=pendingDecision();const ep=endPending();$("#adv").disabled=!!pd||ep;$("#advAll").disabled=!!pd||ep;$("#advHint").textContent=pd?"Choose your response to the event below before you advance.":ep?"Decide what to do with the leftover bikes below, then confirm, before October is played.":"";}
  // planning table + charts
  const proj={};
  KEYS.forEach(k=>{proj[k]=prodProj(k);});
  let t="<table class='plan'><tr><th></th>"+MON.map((x,i)=>`<th>${x}</th>`).join("")+"</tr>";
  KEYS.forEach(k=>{
    t+=`<tr class="mh"><td colspan="13">${NAME[k]} (thousand)</td></tr>`;
    [["Deliveries","rec"],["Demand","dem"],["Stock / shortage","stk"]].forEach(([l,f])=>{
      t+=`<tr><td>${l}</td>`+proj[k][f].map((v,i)=>{const fut=i>=m;let cls=fut?"fut":"";if(f==="stk"&&v<0)cls+=" short";
        const txt=(f==="dem"&&!sellsIn(k,i))?"·":(Math.abs(v)<0.05?"·":num(v,1));return `<td class="${cls}">${txt}</td>`;}).join("")+"</tr>";});});
  $("#ptab").innerHTML=t+"</table>";
  KEYS.map((k,i)=>[k,"#gP"+(i+1)]).forEach(([k,id])=>{
    const P=proj[k],pts=a=>a.map((v,i)=>[i,v]),past=m,rec=P.rec,dem=P.dem;
    const demAct=pts(dem.slice(0,past)),demFc=pts(dem).slice(Math.max(0,past-1));
    const stkAct=pts(P.stk.map(v=>Math.max(0,v))).slice(0,past),stkFc=pts(P.stk.map(v=>Math.max(0,v))).slice(Math.max(0,past-1));
    const rmax=Math.max(...rec,...dem,1)*1.2,imax=Math.max(...P.stk.map(v=>Math.abs(v)),1)*1.15;
    plot($(id),{x:[0,11],y:[0,rmax],y2:[0,imax],h:250,xTicks:[0,1,2,3,4,5,6,7,8,9,10,11],xFmt:v=>MON[Math.round(v)],yFmtW:50,yLabel:"k per month",y2Label:"Stock (k)",aria:`${NAME[k]} deliveries, demand and stock`,
      series:[{type:"line",pts:stkFc,color:"var(--teal)",dash:"4 4",w:1.5,ax:"y2"},{type:"line",pts:stkAct,color:"var(--teal)",w:2,ax:"y2"},
        {type:"line",pts:pts(rec),color:"var(--blue)",w:3},{type:"line",pts:demFc,color:"var(--amber)",dash:"6 4",w:2},{type:"line",pts:demAct,color:"var(--amber)",w:2.5}],
      legend:[{color:"var(--blue)",text:"Deliveries"},{color:"var(--amber)",text:"Demand (dashed = your forecast)"},{color:"var(--teal)",text:"Stock (right axis)"}],
      tip:x=>{const i=cl(Math.round(x),0,11);return `<b>${MON[i]}</b><br>Deliveries ${num(rec[i],1)}k<br>Demand ${num(dem[i],1)}k${i>=m?" (forecast)":""}<br>Stock ${num(P.stk[i],1)}k`;}});});
  // supplier cards
  SUPS.forEach((s,i)=>{
    const u=G.ui[i],used=KEYS.some(k=>G.prod[i][k].some(x=>x>0));
    $("#pt"+i).innerHTML=used?'<span class="pill g">scheduled</span>':"";
    let st="<tr><th></th>"+MON.map(x=>`<th>${x}</th>`).join("")+"</tr>";
    KEYS.forEach(k=>{st+=`<tr><td class="l">${NAME[k]}</td>`+G.prod[i][k].map((v,tt)=>`<td class="${tt<m?"past":""} ${v>0?"on":""}">${v>0?num(v,v%1?1:0):"·"}</td>`).join("")+"</tr>";});
    $("#stp"+i).innerHTML=st;
    const f=feeFor(i,u.from,u.through,...KEYS.map(k=>u["r"+k]));
    const first=u.from+s.L;
    let txt="Production by month shown above (the month it is made; "+(s.L===0?"it arrives the same month":"it arrives "+s.L+" month"+(s.L===1?"":"s")+" later")+").";
    if(KEYS.reduce((a,k)=>a+u["r"+k],0)>0||f.changed){
      txt=`Writes ${KEYS.map(k=>num(u["r"+k])+"k "+NAME[k]).join(" and ")} for ${u.from===u.through?MON[Math.min(u.from,11)]:MON[Math.min(u.from,11)]+" to "+MON[Math.min(u.through,11)]}. First delivery ${first>11?"after December":MON[first]}. `+
        (f.kind==="setup"?`Sign-up fee ${M$(f.fee)}.`:f.kind==="change"?`Change fee ${M$(f.fee)}.`:f.kind==="flex"?`Inside your flexibility band: the change fee is waived (saves ${M$(f.saved)}).`:f.kind==="deferred"?`Sign-up fee ${M$(s.K)} is charged when the clock starts.`:f.kind==="none"?"No change from the current schedule.":"Free for now.")+(batchOn()&&f.runs?runNote(f):"");}
    if(s.blocked)txt="Unavailable this year: it cannot build "+s.blockedBy+".";
    $("#pv"+i).textContent=txt;
    $("#ap"+i).disabled=m>=12||s.blocked;
    {const pcp=$("#pcap"+i);if(pcp)pcp.textContent=`capacity ${capOf(i)}k/month${capOf(i)>s.cap?` (${s.cap} + ${capOf(i)-s.cap} reserved)`:""}${batchOn()?` \u00b7 each run uses ${RUN.CAP}k for setup`:""}`;}
    {const cx=$("#cx"+i);if(cx){if(G.act&&G.act.slipU&&s.L>=2&&!G.clock&&G.cfg.help>=2&&used){const gn=leverGain(a=>{a.carrier[i]=a.carrier[i]?0:1;},null,300,0);cx.textContent=`Expected profit if you switch to the ${G.act.carrier[i]?"standard":"reliable"} carrier: ${sgn$(gn)}`;}else cx.textContent="";}}
  });
  if(hp)helpPRefresh(hp);
  renderDirector();
  const cp=$("#coachP");cp.hidden=!(G.cfg.help>=1);
  if((G.cfg.help>=1)){
    const lines=KEYS.map(k=>{
      let sup=0;for(let t=3;t<=8;t++)sup+=proj[k].rec[t];
      const mp=G.cmin?Math.max(0,G.cmin[k]-D[k].c):0,cr=critRatio(k,D,mp),z=invN(cl(cr,0.01,0.99)),target=G.fc[k]*(1+z*D[k].cv)*6;   // mp: the premium on the cheapest supplier open to you (0 when the free one is open), the same cost the Worth card and the course card use
      return `${NAME[k]}: planned in-season deliveries ${num(sup)}k vs forecast demand ${num(G.fc[k]*6)}k. Critical ratio ${pc(cr)}${mp>0.005?" (counting the cheapest supplier open to you)":""}, so a sensible total is about ${num(target)}k (before any top-up).`;});
    cp.innerHTML=peopleCoach(`<b>Coach.</b> ${lines.join("<br>")}<br>Fast suppliers let you add supply after you see real demand, but they cost more per bike and charge fees to change.${G.act?" On the Director Track, spot buys are a limited fast top-up (at most "+DR.SPOT_MAX_Q+"k, at a premium), so you can commit a little less up front than the critical ratio suggests, but they cannot rescue a plan that is badly short.":""}`);}
}

