/* ===== design maths ===== */
// Turns a set of chosen options into per-bike economics (price, cost, demand, uncertainty) and supply effects.
/** The market theme object for year y in the current world. */
const themeOf=y=>THEMES[G.world.themes[y]];
/**
 * How many consecutive years immediately before year y the player has used option i (reads G.optHist).
 * Drives novelty fade and learning in calcDesign.
 * @param {number} i - option index into OPTS. @param {number} y - year index.
 */
function streakOf(i,y){let n=0;for(let j=y-1;j>=0&&G.optHist&&G.optHist[j]&&G.optHist[j].includes(i);j--)n++;return n;}
/**
 * Combines the supply-side effects of a set of options and the year's theme into one object.
 * lead = the largest extra lead time; maxLead = the tightest supplier-speed limit (Infinity if none);
 * fee = product of change-fee multipliers; salv = product of clearance multipliers; tariff = theme tariff.
 * @param {number[]} sel - chosen option indices. @param {number} y - year index.
 */
function yearEffects(sel,y){
  const th=themeOf(y);let lead=0,maxLead=Infinity,fee=1,salv=1;
  sel.forEach(i=>{const o=OPTS[i];lead=Math.max(lead,o.lead||0);if(o.maxLead!=null)maxLead=Math.min(maxLead,o.maxLead);fee*=o.fee||1;salv*=o.salv||1;});
  return {lead,maxLead,fee,salv,tariff:th.tariff||0};
}
/**
 * What each supplier would look like for a given option selection. PURE: it does not touch SUPS, so the design
 * room can preview any combination. Extra lead time and tariff apply only to overseas suppliers (base lead time 2+);
 * a supplier is blocked if its lead time exceeds an option's maxLead.
 * @returns {{e,arr,minPrem}} e = yearEffects; arr[i] = {L,prem,F,blocked,by}; minPrem = cheapest premium among unblocked suppliers.
 */
function supplyFor(sel,y){
  const e=yearEffects(sel,y);
  const arr=SUPS0.map(b=>({L:b.L+(b.L>=2?e.lead:0),prem:b.prem+(b.L>=2?e.tariff:0),F:Math.round(b.F*e.fee),blocked:b.L>e.maxLead,
    by:b.L>e.maxLead?sel.filter(i=>OPTS[i].maxLead!=null&&b.L>OPTS[i].maxLead).map(i=>OPTS[i].n).join(", "):""}));
  const av=arr.filter(s=>!s.blocked);
  return {e,arr,minPrem:av.length?Math.min(...av.map(s=>s.prem)):0};
}
/**
 * Restores SUPS to the base terms in SUPS0 (called at the start of each year before options are known).
 */
function resetSuppliers(){SUPS.forEach((s,i)=>Object.assign(s,SUPS0[i],{blocked:false,blockedBy:""}));}
/**
 * Locks in the year's supplier terms: copies supplyFor() into the live SUPS and computes G.cmin, the cheapest
 * available all-in unit cost per bike (design cost plus the lowest available premium). cmin is the reference
 * cost for margin, lost-margin and hindsight calculations.
 * Side effects: mutates SUPS and G.cmin. @returns the supplyFor result.
 */
function applyYearSuppliers(sel,y){
  const sp=supplyFor(sel,y);
  SUPS.forEach((s,i)=>{const a=sp.arr[i];s.L=a.L;s.prem=a.prem;s.F=a.F;s.blocked=a.blocked;s.blockedBy=a.by;});
  G.cmin={};KEYS.forEach(k=>{G.cmin[k]=G.D[k].c+(PROD[k].onlyAt!=null?sp.arr[PROD[k].onlyAt].prem:sp.minPrem);});return sp;   // a product built by one supplier only is costed at that supplier
}
/**
 * The economic model of a design: turns a set of chosen options into per-bike numbers for a given year.
 * For each option it applies novelty fade (demand lift shrinks with each consecutive year of reuse, never below
 * MEM.floor) and learning (unit cost falls, uncertainty damps), and multiplies the lift if the year's theme favours its tag.
 * Stacked options overlap: total lift is cut 10% for each extra option.
 * @param {number[]} sel - chosen option indices. @param {number} y - year index.
 * @returns {{C,T}} per bike: P net price after returns (use for revenue), Pl list price (display), ret returns cost per bike sold,
 * c unit cost, M clearance price, h holding cost per bike-month, hm holding multiplier, mu expected monthly demand (k),
 * cv demand uncertainty (relative sd), up total demand lift.
 */
function calcDesign(sel,y){
  const Y=YEARS[y],th=themeOf(y),e=yearEffects(sel,y),out={};
  KEYS.forEach((k,ki)=>{
    const b=BASE[k];let up=0,pr=0,co=0,cv=b.cv,bk=0,rt=0;
    // For each chosen option: s = consecutive years already used. fade shrinks its demand lift, learn cuts its unit cost, cvl damps its uncertainty;
    // a theme that favours its tag multiplies the lift; bulk, returns, price and cost are summed across options.
    sel.forEach(i=>{const o=OPTS[i],s=streakOf(i,y),fade=Math.max(MEM.floor,1-MEM.fade*s),learn=Math.min(MEM.learnMax,MEM.learn*s),cvl=Math.max(0.5,1-0.2*s);
      up+=o.dem[ki]*fade*((th.mult&&th.mult[o.tag])||1);pr+=o.price[ki];bk+=(o.bulk||0);rt+=(o.ret?o.ret[ki]:0);co+=Math.max(0,o.cost[ki]-learn);
      cv+=(o.cv>0?o.cv*cvl:o.cv)+((th.cv&&th.cv[o.tag])||0);});
    up*=1-0.10*Math.max(0,sel.length-1);   // features overlap: gains shrink as you stack options
    // Holding-cost multiplier from bulky (+) and compact (-) options, kept between x0.6 and x2.5.
    const hm=Math.min(2.5,Math.max(0.6,1+bk));
    // P = net price after returns (all revenue maths uses it); Pl = list price (display); mu = expected monthly demand after growth, theme and options;
    // cv = demand uncertainty (relative sd, never below 4%, scaled up in later years).
    out[k]={P:b.P+pr-rt,Pl:b.P+pr,ret:rt,hm,c:b.c+co,M:Math.round(b.M*e.salv),salv:e.salv,h:b.h*hm,mu:b.mu*Y.g*((th.base&&th.base[k])||1)*(1+up),cv:Math.max(0.04,cv)*Y.cvm,up};
  });
  return out;
}
/**
 * Chooses this year's menu of options (MENU_SIZE of them). Last year's picks are carried over so the player can reuse
 * them; the menu is then topped up so it always contains at least one risky, one trap and one safe option; the rest are
 * random. Seeded by world code and year, so the menu is repeatable.
 * @returns {number[]} option indices in shuffled order.
 */
function buildMenu(y){
  // Seeded by world and year so a menu is repeatable. Last year's picks start the menu (so they can be reused).
  const r=mulberry(hashStr(G.cfg.seed+"|menu|"+y)),menu=(y>0&&G.optHist[y-1])?G.optHist[y-1].slice():[];
  // pick(): a random option from arr that is not already on the menu (null if none left).
  const pick=arr=>{const c=arr.filter(i=>!menu.includes(i));return c.length?c[Math.floor(r()*c.length)]:null;};
  const idx=t=>OPTS.map((o,i)=>o.tier===t?i:-1).filter(i=>i>=0);
  // Guarantee at least one risky, one trap and one safe option on the menu (a carried-over pick of that tier already counts).
  ["risky","trap","safe"].forEach(t=>{if(!menu.some(i=>OPTS[i].tier===t)){const p=pick(idx(t));if(p!=null)menu.push(p);}});
  const all=OPTS.map((o,i)=>i);
  // Fill remaining slots with random options, then shuffle so tiers are not obvious from position.
  while(menu.length<MENU_SIZE){const p=pick(all);if(p==null)break;menu.push(p);}
  for(let i=menu.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[menu[i],menu[j]]=[menu[j],menu[i]];}
  return menu;
}
/**
 * Builds the coloured callouts under "What your choices do". Each item is {t,k,x}: t = severity
 * ("bad" blocks or hurts, "warn" costs or cautions, "good" helps), k = short label, x = explanation. Covers tariff, blocked
 * suppliers and capacity shortfall, longer lead time, lower clearance, returns cost, holding cost, change fees, and per-option
 * market headwinds/tailwinds, novelty fade and extra volatility. Sorted worst first.
 */
function effectLines(sel,y){
  const sp=supplyFor(sel,y),e=sp.e,th=themeOf(y),L=[],D=calcDesign(sel,y),B=calcDesign([],y);
  const add=(t,k,x)=>L.push({t,k,x});
  if(th.tariff)add("bad","Tariff","overseas suppliers (lead time 2+ months) cost $"+th.tariff+" more per bike.");
  sp.arr.forEach((a,i)=>{if(a.blocked)add("bad","Supplier unavailable",`${SUPS0[i].n} cannot build this design (${a.by}).`);});
  if(sp.arr.some(a=>a.blocked)){const cap=sp.arr.reduce((t,a,i)=>t+(a.blocked?0:SUPS0[i].cap),0),need=KEYS.reduce((t,k)=>t+D[k].mu,0);
    add(cap<need?"bad":"warn","Capacity",`remaining supplier capacity is ${cap}k per month against about ${num(need)}k of expected demand${cap<need?", so you cannot serve it all":""}.`);}
  if(e.lead)add("warn","Longer lead time",`overseas builds take ${e.lead} month longer (${sel.filter(i=>OPTS[i].lead).map(i=>OPTS[i].n).join(", ")}).`);
  if(e.salv<1)add("warn","Lower clearance value",`leftover bikes clear ${Math.round((1-e.salv)*100)}% lower.`);
  if(KEYS.some(k=>D[k].ret>0))add("warn","Returns and warranty",`about ${KEYS.map(k=>"$"+num(D[k].ret,D[k].ret%1?1:0)+" per "+NAME[k]).join(" and ")} sold comes off your margin.`);
  const hm0=D[KEYS[0]].hm;   // the holding multiplier comes from the options alone, so it is the same for every bike
  if(hm0>1.001)add("warn","Higher holding cost",`stock costs ×${hm0.toFixed(2)} to carry, so building ahead is pricier.`);
  if(hm0<0.999)add("good","Cheaper holding",`stock costs ×${hm0.toFixed(2)} to carry.`);
  if(e.fee<1)add("good","Lower change fees",`supplier change fees are ×${e.fee.toFixed(2)} (modular design).`);
  sel.forEach(i=>{const o=OPTS[i],mk=(th.mult&&th.mult[o.tag])||1,st=streakOf(i,y);
    if(mk<1)add("warn","Market headwind",`${o.n} loses demand lift this year.`);
    else if(mk>1)add("good","Market tailwind",`${o.n} gets extra demand lift this year.`);
    if(st>0)add("warn","Novelty fade",`${o.n} was used last year, so its demand lift is reduced.`);
    if(th.cv&&th.cv[o.tag])add("warn","More volatile",`${o.n} is harder to predict this year.`);});
  const rank={bad:0,warn:1,good:2};return L.sort((a,b)=>rank[a.t]-rank[b.t]);
}
/**
 * One-line summary of an option set's supply effects ("Qingdao blocked · holding ×1.60 · returns cost") for the
 * Planner's option-ranking table. Returns "none" when there are no effects.
 */
function shortEffects(sel,y){
  const sp=supplyFor(sel,y),e=sp.e,t=[];
  sp.arr.forEach((a,i)=>{if(a.blocked)t.push(SUPS0[i].n.split(" ")[0]+" blocked");});
  if(e.lead)t.push("overseas +"+e.lead+" mo");if(e.fee<1)t.push("fees ×"+e.fee);if(e.salv<1)t.push("clearance −"+Math.round((1-e.salv)*100)+"%");
  const bk=sel.reduce((a,i)=>a+(OPTS[i].bulk||0),0);if(Math.abs(bk)>0.001)t.push("holding ×"+(1+bk).toFixed(2));if(sel.some(i=>OPTS[i].ret))t.push("returns cost");
  return t.join(" · ")||"none";
}
/**
 * Quick benchmark profit for a whole design: the best steady monthly rate at the cheapest available supplier, per bike.
 * @returns {{profit,rate}[]} one entry per bike (C then T). Ignores lead times, capacity and fees by design.
 */
/**
 * Profit ($ thousand) of a STEADY monthly supply rate r for one bike, averaged over the same 200 demand outcomes as benchBest. Same loop, one rate.
 */
function benchAt(P,c,M,h,mu,cv,r){
  let s=0;const n=200;
  for(let i=0;i<n;i++){const d=Math.max(DEMAND_FLOOR*mu,mu*(1+cv*invN((i+0.5)/n)));let I=0,sold=0,hold=0;
    for(let t=3;t<=8;t++){const a=I+r,x=Math.min(a,d);sold+=x;I=a-x;hold+=h*I;}
    s+=P*sold+M*I-c*r*6-hold;}
  return s/n;
}
/**
 * Design-coaching benchmark for both bikes: each bike's best steady supply at the cheapest open supplier (benchBest). The two bikes share the open suppliers' capacity,
 * so if the rates they ask for add up to more than those suppliers can make together, both are cut in proportion and re-priced at the cut rates. (Ignoring this made designs that
 * block the big slow suppliers, such as the Designer collab edition, look better than they play.) Lead times are still ignored: this compares designs, it does not predict a year.
 * In the Director Track leftovers are valued at the real clearance price for a typical pile (clearUnit), not the flat Analyst clearance price.
 * @returns {{profit,rate}[]} one entry per bike, in KEYS order.
 */
function benchD(D,sel,y){
  const sp=supplyFor(sel,y),mp=sp.minPrem;
  const B=KEYS.map(k=>benchBest(D[k].P,D[k].c+mp,clearUnit(k,D),D[k].h,D[k].mu,D[k].cv));
  const capTot=sp.arr.reduce((s,a,i)=>s+(a.blocked?0:SUPS0[i].cap),0),need=B.reduce((t,b)=>t+b.rate,0),f=(need>capTot&&need>0)?capTot/need:1;
  if(f>=1)return B;
  return KEYS.map((k,i)=>({profit:benchAt(D[k].P,D[k].c+mp,clearUnit(k,D),D[k].h,D[k].mu,D[k].cv,B[i].rate*f),rate:B[i].rate*f}));
}
/**
 * HTML for the Market report card (theme name, headline, direction chips). Chips are coloured by arrow direction.
 */
function mktHTML(y){
  const th=themeOf(y);
  return `<h3>Market report: ${th.n}</h3><p class="cap" style="margin-bottom:6px">${th.head}</p><div class="chips">${(th.chips||[]).map(c=>`<span class="chip ${c.includes("↓")?"r":c.includes("↑")?"g":"a"}">${c}</span>`).join("")||'<span class="chip">No special pressures</span>'}</div>`;
}
/**
 * HTML for the one-line "Trait:" note on an option card (bulky, compact or quality risk). Empty string if the option has no trait.
 */
function traitLine(o){
  let t="";
  if(o.bulk>0)t=`<b>Trait: bulky.</b> Holding cost ×${(1+o.bulk).toFixed(2)} on both bikes, so building ahead costs more.`;
  else if(o.bulk<0)t=`<b>Trait: compact.</b> Holding cost ×${(1+o.bulk).toFixed(2)} on both bikes, so stock is cheaper to carry.`;
  else if(o.ret)t=`<b>Trait: quality risk.</b> About ${o.ret.every(x=>x===o.ret[0])?"$"+o.ret[0]:KEYS.map((k,i)=>"$"+o.ret[i]+" ("+NAME[k]+")").join(" and ")} of returns and warranty on every bike sold.`;
  return t?`<div class="trait">${t}</div>`:"";
}
/**
 * HTML for the chips on an option card: tag, advertised demand lift, price, cost, uncertainty and any supply effects.
 * The committee chips are added later by updDesign (they depend on the year and selection).
 */
function optChips(o,i){
  const pct=v=>Math.round(v*100),two=a=>a.every(x=>x===a[0])?"+$"+a[0]:KEYS.map((k,i)=>"+$"+a[i]+" "+NAME[k]).join(" / ");
  let h=`<span class="chip">${o.tag}</span><span class="chip g">Advertised demand: ${KEYS.map((k,i)=>NAME[k]+" +"+pct(o.dem[i])+"%").join(" · ")}</span>`;
  h+=`<span class="chip a">${two(o.price)} price</span><span class="chip r">${two(o.cost)} cost</span>`;
  h+=o.cv>0?`<span class="chip r">+${pct(o.cv)} pts uncertainty</span>`:`<span class="chip g">${pct(o.cv)} pts uncertainty</span>`;
  if(o.lead)h+=`<span class="chip r">+${o.lead} month lead time, overseas builds</span>`;
  if(o.maxLead!=null)h+=`<span class="chip r">Needs a supplier within ${o.maxLead} month${o.maxLead===1?"":"s"}</span>`;
  if(o.fee)h+=`<span class="chip g">Change fees ×${o.fee}</span>`;
  if(o.salv)h+=`<span class="chip r">Leftovers clear ${pct(1-o.salv)}% lower</span>`;
  return h+`<span id="sx${i}" class="chips" style="margin:0"></span>`;
}
/**
 * The hidden TRUE demand level for the year (thousand per month) for each bike: expected demand scaled by the year's random shock,
 * floored at 35% of expectation so a bad draw cannot go to zero. Called once, when the design is locked, and stored in G.L.
 * @param {object} D - calcDesign result. @param {object} w - this year's world draws (uses w.eps).
 */
function realized(D,w){  // hidden true yearly demand level (k/month)
  const o={};KEYS.forEach(k=>{o[k]=Math.max(DEMAND_FLOOR*D[k].mu,D[k].mu*(1+D[k].cv*w.eps[k]));});return o;
}
/**
 * Actual demand for bike k in month t. Zero outside the season. Otherwise the true level G.L[k] with 6% month-to-month noise,
 * and from the event's start month a viral review lifts Trail demand 18% or a competitor discount cuts Commuter demand 12%.
 * (A port strike acts on deliveries, not demand: see stepMonth.)
 */
/** Demand multiplier an event has on bike k in month t (1 when it does not apply): viral review +18% Trail, competitor discount -12% Commuter, from the event month on. */
/** The bikes an event touches and by how much: viral reviews lift the Trail's demand, a competitor's discount takes some of the Commuter's. A bike not named is not affected. */
const EVENT_KEY={viral:"T",discount:"C"},EVENT_DM={viral:1.18,discount:0.88};   // the bike each event touches, and by how much
function eventDm(ev,k,t){if(!ev||t<ev.t0)return 1;return (EVENT_KEY[ev.type]===k&&EVENT_DM[ev.type])||1;}
/**
 * True demand for bike k in month t of the current year: the hidden demand level times the month's noise, times any event effect (eventDm). Zero outside the season.
 * Does not include a player's own levers (see actFx).
 */
function demandAt(k,t){
  if(!sellsIn(k,t))return 0;
  const w=G.world.years[G.y],L=G.L[k];let d=L*(1+(PROD[k].noise||0.06)*w.eta[k][t]);
  // Events change demand from the event's start month on: viral review +18% Trail, competitor discount -12% Commuter.
  d*=eventDm(w.ev,k,t);
  return Math.max(0,d);
}
/**
 * Design-coaching benchmark: finds the best STEADY monthly supply rate at the cheapest supplier for one bike.
 * Tries 41 rates from 60% to 150% of expected demand and averages profit over 200 evenly spaced demand outcomes; ignores
 * lead times, capacity, sign-up fees and top-ups. Used to compare designs, not to predict a year.
 * @returns {{profit,rate}} best average profit ($ thousand) and the rate that achieves it.
 */
function benchBest(P,c,M,h,mu,cv){
  const zs=[];for(let i=0;i<200;i++)zs.push(invN((i+0.5)/200));
  let best=-1e18,br=0;
  for(let q=0;q<=40;q++){
    // Candidate steady rates: 60% to 150% of expected demand in 41 steps.
    const r=mu*(0.6+q*0.0225*1.0);let s=0;
    // For each of 200 evenly spaced demand outcomes z: simulate the six season months with that fixed demand level.
    for(const z of zs){const d=Math.max(DEMAND_FLOOR*mu,mu*(1+cv*z));let I=0,sold=0,hold=0;
      for(let t=3;t<=8;t++){const a=I+r,x=Math.min(a,d);sold+=x;I=a-x;hold+=h*I;}
      s+=P*sold+M*I-c*r*6-hold;}
    s/=zs.length;if(s>best){best=s;br=r;}
  }
  return {profit:best,rate:br};
}
/**
 * Inverse of the standard normal distribution function (Acklam's rational approximation): the z-value with probability p below it.
 * Used to build evenly spaced demand quantiles for the benchmarks.
 */
function invN(p){
  const A=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239];
  const B=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572];
  const q=p-0.5,r=q*q;
  if(Math.abs(q)<=0.47575)return (((((A[0]*r+A[1])*r+A[2])*r+A[3])*r+A[4])*r+A[5])*q/(((((B[0]*r+B[1])*r+B[2])*r+B[3])*r+B[4])*r+1);
  const C=[-0.007784894002430293,-0.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783];
  const D=[0.007784695709041462,0.3224671290700398,2.445134137142996,3.754408661907416];
  const t=Math.sqrt(-2*Math.log(p<0.5?p:1-p)),x=(((((C[0]*t+C[1])*t+C[2])*t+C[3])*t+C[4])*t+C[5])/((((D[0]*t+D[1])*t+D[2])*t+D[3])*t+1);
  return p<0.5?x:-x;
}
/** Standard normal distribution function (Abramowitz and Stegun 7.1.26 for the error function; accurate to about 1e-7). */
function normCdf(x){const s=x<0?-1:1,u=Math.abs(x)/Math.SQRT2,t=1/(1+0.3275911*u),y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-u*u);return 0.5*(1+s*y);}
const normPdf=x=>Math.exp(-0.5*x*x)/Math.sqrt(2*Math.PI);
/**
 * Exact mean and spread, as shares of the expected demand, of the demand the game really draws for a bike with relative uncertainty cv: a normal draw floored at DEMAND_FLOOR
 * (see realized). m = mean, s = standard deviation, p = chance the floor applies. For a small cv the floor never applies, so m is 1 and s is cv.
 */
function flooredDemand(cv){
  const a=DEMAND_FLOOR,z0=(a-1)/cv,P0=normCdf(z0),ph=normPdf(z0);
  const m=a*P0+(1-P0)+cv*ph,m2=a*a*P0+(1-P0)+2*cv*ph+cv*cv*((1-P0)+z0*ph);
  return {m,s:Math.sqrt(Math.max(0,m2-m*m)),p:P0};
}
