/* ===== MARKET INSIGHTS (two tiers) ===== */
/**
 * Market-study tiers. cost ($ thousand), sd = estimate error as a share of true demand, half = half-width of the
 * quoted range, sdPlan = error the planner assumes, hit = chance the event watch catches a real event,
 * fa = chance of a false alarm in an event-free year.
 */
const INS_TIERS={
  basic:{name:"Basic study",tag:"Quick read",acc:3,wdots:3,wshort:"right 3 times in 5, false alarm 1 year in 5",cost:800,sd:0.07,half:0.09,sdPlan:0.075,hit:0.6,fa:0.2,err:"about 7%",watch:"right about three times in five and raises a false alarm about one year in five",
    blurb:"A quick read of the market. Cheaper, but the estimate is looser and the event watch is less reliable."},
  full:{name:"Full study",tag:"Thorough",acc:5,wdots:4,wshort:"right 4 times in 5, false alarm 1 year in 8",cost:2000,sd:0.035,half:0.045,sdPlan:0.04,hit:0.8,fa:0.12,err:"about 4%",watch:"right about four times in five and raises a false alarm about one year in eight",
    blurb:"A thorough read of the market. Tighter estimates and a more reliable event watch."}};
const INS_COST=INS_TIERS.full.cost;
/** Player-facing wording for each type of event warning from the market study. */
const ALERT={viral:"Our contacts expect a surge of interest in the Trail mid-season.",discount:"Competitor pricing moves are expected to soften Commuter demand mid-season.",strike:"Shipping disruption risk is elevated for overseas suppliers mid-season."};
/**
 * Generates the market study for the chosen tier. Estimates are the TRUE demand plus tier-sized noise, with a quoted range. The event watch flags a real event
 * with probability hit; in a year with no event it raises a false alarm of random type with probability fa. Seeded by world and year, so the same
 * study is returned however many times it is called.
 */
function makeInsight(tier){
  const T=INS_TIERS[tier],r=mulberry(hashStr(G.cfg.seed+"|insight|"+G.y)),gz=()=>normal(r),ev=W().ev,est={},lo={},hi={};
  KEYS.forEach(k=>{const e=Math.round(G.L[k]*(1+T.sd*gz())*10)/10;est[k]=e;lo[k]=Math.round(e*(1-T.half)*10)/10;hi[k]=Math.round(e*(1+T.half)*10)/10;});
  // Event watch: a real event is flagged with probability hit; with no event, a false alarm of random type is raised with probability fa.
  const a=r(),b=r(),c=r();let alert=null;
  if(ev){if(a<T.hit)alert=ev.type;}else if(b<T.fa)alert=["viral","discount","strike"][Math.floor(c*3)];
  return {tier,cost:T.cost,sdPlan:T.sdPlan,est,lo,hi,alert};
}
/**
 * Buys the study (once per year): generates it and books its price as a research cost in the ledger.
 */
function buyInsight(tier){if(G.ins)return;tier=tier||"full";G.ins=makeInsight(tier);G.led.research=INS_TIERS[tier].cost;}
/** True while a market study may still be bought: before the season starts and through March (three months played). */
const studyOpen=()=>G.m<=3;
/**
 * HTML body of the market-study card. Before purchase: the two tier cards with buy buttons. After purchase: estimates, ranges, event watch and a button to adopt the estimates as the forecast.
 * @param {string} ctx - "F" (forecasting room) or "P" (production room); controls the button ids.
 */
function insBody(ctx){
  if(!G.ins){
    if(ctx==="P"&&!studyOpen())return `<h3>Market insights</h3><p class="cap">The market-study window closed at the end of March. Studies cannot be bought once the season is under way.</p>`;
    const mt=n=>`<span class="mt" aria-label="${n} out of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=n?"on":""}"></i>`).join("")}</span>`;
    const tc=t=>{const T=INS_TIERS[t],half=+(T.half*100).toFixed(1);return `<div class="tier ${t}">
      <div class="th"><span class="tn">${T.name}</span><span class="ttag">${T.tag}</span></div>
      <div class="tp">${M$(T.cost)}<span>one study per year</span></div>
      <p class="tb">${T.blurb}</p>
      <div class="tm"><div class="mr"><span>Demand estimate</span>${mt(T.acc)}<em>within ${T.err}; range ±${half}%</em></div>
        <div class="mr"><span>Event watch</span>${mt(T.wdots)}<em>${T.wshort}</em></div></div>
      <div class="tbtn"><button class="btn go" id="buy${t==="full"?"Full":"Basic"}${ctx}" type="button">Buy the ${T.name.toLowerCase()} (${M$(T.cost)})</button></div></div>`;};
    return `<h3>Market insights</h3><p class="cap">Pick one study per year. It counts as an administrative cost, so it only pays if it changes what you do. Buy it here, or in the production room until the end of March.</p><div class="tiers">${tc("basic")}${tc("full")}</div>`;
  }
  const I=G.ins,T=INS_TIERS[I.tier],live=G.fc;
  const rows=KEYS.map(k=>`<tr><td class="l">${NAME[k]}</td><td><b>${num(I.est[k],1)}</b></td><td>${num(I.lo[k],1)} to ${num(I.hi[k],1)}</td><td>${num(G.cons[k],1)}</td><td>${num(G.D[k].mu,1)}</td><td>${num(live[k],1)}</td></tr>`).join("");
  return `<h3>Market insights <span class="pill ${I.tier==="basic"?"a":"g"}">${T.name} · ${M$(I.cost)}</span></h3>
    <p class="cap">A read on this year's demand (thousand per month).</p>
    <div class="scroll"><table class="tbl"><tr><th class="l">Bike</th><th>Study estimate</th><th>Likely range</th><th>Analyst consensus</th><th>Design expectation</th><th>${ctx==="F"?"Your forecast":"Planning forecast"}</th></tr>${rows}</table></div>
    <div class="news ${I.alert?"bad":"good"}" style="margin-top:10px"><b>Event watch:</b> ${I.alert?ALERT[I.alert]:"No unusual shocks expected this season."}</div>
    <div class="actions"><button class="btn" id="useIns${ctx}" type="button">${G.insAdopted?"Study estimates in use":"Use the study estimates as my "+(ctx==="F"?"forecast":"planning forecast")}</button></div>
    <p class="tag2" style="margin-top:6px">Typical study error is ${T.err}. The event watch is ${T.watch}. ${ctx==="P"?"Changing the planning forecast does not change the forecast the board grades.":""}</p>`;
}
/**
 * Draws the market-study card in the Forecasting room and wires its buttons (buy, use estimates).
 */
function renderInsF(){
  const host=$("#insF");if(!host)return;host.innerHTML=`<div class="card">${insBody("F")}</div>`;
  [["Basic","basic"],["Full","full"]].forEach(([n,t])=>{const b=$("#buy"+n+"F");if(b)b.addEventListener("click",()=>{buyInsight(t);renderInsF();buildHelpF();fcRefresh();});});
  const u=$("#useInsF");if(u)u.addEventListener("click",()=>{KEYS.forEach(k=>G.fc[k]=G.ins.est[k]);G.insAdopted=true;renderInsF();buildHelpF();fcRefresh();});
}
/**
 * Draws the market-study card in the Production room (buying here is allowed until the end of March) and wires its buttons.
 */
function renderInsP(){
  const host=$("#insP");if(!host)return;G.insShown=studyOpen();host.innerHTML=insBody("P");
  [["Basic","basic"],["Full","full"]].forEach(([n,t])=>{const b=$("#buy"+n+"P");if(b)b.addEventListener("click",()=>{buyInsight(t);renderInsP();pRefresh("Market insights purchased ("+M$(INS_TIERS[t].cost)+"). See the report below.");});});
  const u=$("#useInsP");if(u)u.addEventListener("click",()=>{KEYS.forEach(k=>G.fc[k]=G.ins.est[k]);G.insAdopted=true;renderInsP();pRefresh("Planning forecast set to the study estimates.");});
}

