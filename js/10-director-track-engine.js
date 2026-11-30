/* ===== DIRECTOR TRACK: ACTIONS, LEVERS AND EVENT CHOICES ===== */
// In-season actions the Director Track adds to the core game. Every simulator reads them through the shared core (actFx, monthLots), so a lever
// behaves identically in the live game, the Monte Carlo forecast and the replay. For the Analyst Track G.act is null and every term below is exactly 1 or 0.
/**
 * Director Track rules. Money is $ per bike unless noted (thousands of bikes where marked).
 * EXP_FEE per bike per month saved, at most EXP_MAX_Q thousand bikes per expedite and EXP_MAX_N expedites a season.
 * SPOT_PREM: unit cost above the design cost for a spot lot from Local Assembly (arrives next month), at most SPOT_MAX_Q thousand and SPOT_MAX_N times.
 * SALE_FROM..SALE_TO: months a clearance sale can start (June to September). ELAST: price elasticity: demand scales with the price factor to the power -ELAST (2.2: a 20% cut lifts demand about 63%; a sale only pays when you would otherwise be left with stock).
 * AIR_FEE/AIR_MAX_Q: air-freighting the batches a port strike would delay. PROMO_*: dealer promotion ($ thousand cost, demand lift, months).
 * RAISE/MATCH: the price move in the viral-review and competitor-discount responses.
 */
const DR={REAL:true,ELAST_UP:3.2,EXP_FEE:190,EXP_FEE2:270,EXP_MAX_Q:8,EXP_MAX_N:3,SPOT_PREM:55,SPOT_MAX_Q:8,SPOT_MAX_N:3,SALE_FROM:5,SALE_TO:8,ELAST:2.2,AIR_FEE:190,AIR_MAX_Q:8,PROMO_COST:800,PROMO_UP:0.06,PROMO_LEN:3,RAISE:0.08,MATCH:0.08,SALE_STEPS:[0.1,0.2,0.3]};
/**
 * Shipping warning (Director Track). WARN.lead months before a port strike the player is warned of it. hit = chance a real strike is warned about; fa = chance of a
 * false alarm in a year from year 2 with no strike. p is the chance a warning is right, worked out from those and the strike's base rate (55% of years from year 2
 * have an event, one in three of them a strike).
 */
const WARN={hit:0.8,fa:0.15,lead:2};
WARN.p=(()=>{const s=0.55/3;return WARN.hit*s/(WARN.hit*s+WARN.fa*(1-s));})();
/**
 * Realism settings (Director Track only; DR.REAL = false switches them all off so a Director game with no levers equals an Analyst game, which the tests rely on).
 * Expedite and air freight are priced from 2026 market rates: air from China to North America about $6.4 (April 2026) to $7.4 (February 2026) per kg, with the fees set at the midpoint ($6.9), and a boxed e-bike about 29 to 34 kg, so flying one
 * costs roughly $190 to $250, about $190 more than the ocean freight it replaces (about $9 to $42 by ocean). They were raised from $150, $230 and $150 on 23 November 2026, when the January 2024 rate behind the old figure was found to be out of date. EXP_FEE is the air premium for arriving one month early; EXP_FEE2 adds $80 of factory rush for two months (an assumption).
 * EXP_MAX_Q and AIR_MAX_Q (thousand bikes) are what a few freighters can carry.
 * SHOCK: a freight-rate shock (ocean rates spike from May or June) in a share p of years from year 2 that have no other event: S per bike on bikes arriving from overseas
 * suppliers (lead time 2+ months); locking a rate costs lockFee ($ thousand) and leaves a share lock of S (it pays only above roughly lockFee / (S x (1 - lock)) thousand overseas bikes); passing it on raises prices by pass.
 * CLR: year-end clearance falls with the size of the leftover pile. A pile of 0 clears at top x price; a pile of span x a season's expected demand or more clears at bottom x price.
 */
const SHOCK={p:0.30,S:30,lock:0.6,lockFee:1500,pass:0.04};
const CLR={top:0.62,bottom:0.32,span:0.25};
/**
 * Off-season closeout channel (Director Track). Leftover bikes can be sold over OFF.months months (October to December) at one of OFF.discs off the price instead of being dumped at year end.
 * Off-peak demand is OFF.share of the in-season monthly rate at list price (an assumption: no seasonality data was found), and rises with the discount through the price elasticity.
 * Unsold bikes pay holding cost each month, and whatever is left after the last month is dumped on the volume-dependent clearance curve (a smaller pile clears better).
 */
const OFF={share:0.10,months:3,discs:[0.3,0.4,0.5]};
/**
 * Variable lead times (Director Track, DR.REAL). Overseas batches (supplier lead time 2+ months) can arrive a month late. Reliability is the share of ships arriving within a day of
 * schedule (Sea-Intelligence's definition): about 55% for a standard carrier (a pessimistic choice: global reliability was 63% to 65% in May and June 2026) and about 88% for a reliable one (the best alliances ran about 89% to 93%).
 * Late ships were about 6 days late on average in 2026, and a delay of d days carries a batch past a month end with probability about d/30, so a batch slips with probability
 * slipP = (1 - reliability) x 6/30: about 9% standard, 2.4% reliable. premGood is the extra cost per bike of a reliable carrier: an assumption (no market price exists yet; +10% of ocean freight is about $4).
 */
const LT={rel:{std:0.55,good:0.88},lateDays:6,premGood:4};
/**
 * Supplier contracts (Director Track, DR.REAL), for the two overseas suppliers, one per supplier per year, chosen before the season starts.
 * CAPACITY RESERVATION adds R thousand bikes a month of capacity at the supplier. It costs a non-refundable fee of cap.fee of the reserved value (R x cap.months x the average cost of a bike)
 * plus a deposit of cap.prepay of that value, which is credited back against bikes built above the base capacity and lost if not used; the deposit also carries a financing cost (cap.fin of itself).
 * Rates follow the Cirrus Logic and GlobalFoundries capacity reservation agreement in SEC filings: a non-refundable fee of about 3% to 4% of the commitment and a prepayment of about 11% to 12%.
 * QUANTITY FLEXIBILITY lets the buyer revise the supplier's plan within qf.band of the opening plan (each month) with no change fee, for a premium of qf.prem dollars a bike (an assumption), and commits
 * the buyer to at least (1 - qf.band) of the opening volume: any shortfall is charged at qf.rate of the bike's cost (an assumption; the structure is the textbook quantity flexibility contract).
 */
const CON={cap:{steps:[5,10],months:6,fee:0.03,prepay:0.11,fin:0.11},qf:{band:0.2,prem:4,rate:0.5},top:{tiers:[{q:0.7,d:0.02},{q:0.85,d:0.035},{q:1,d:0.05}],minTake:0.85,rate:1}};
/**
 * TAKE-OR-PAY (CON.top). The buyer picks a tier: a contract quantity of q of the supplier's season capacity (monthly capacity x its production months, build-ahead months included). The volume rebate d on every bike made
 * there is earned only if the contract quantity is reached, as a volume rebate tier is. The minimum take is minTake of the contract quantity (real take-or-pay contracts set it at 80% to 90%); bikes made below the minimum are paid for in full at rate x their (rebated) cost, as in a real
 * take-or-pay clause. The tiers (3%, 5%, 8%) follow published examples of volume rebates; the rebate is credited at year end, as a volume rebate is. Make-up rights are not modelled.
 */
function topTerms(i,tier){const s=SUPS[i],t0=Math.max(0,3-s.L),hi=8-s.L,W=hi+1,T=CON.top.tiers[tier],acq=T.q*s.cap*W;return {acq,min:CON.top.minTake*acq,d:T.d};}
/**
 * Contract advice settings. minGain ($ thousand): the Planner recommends something only when its predicted gain is at least this. revs: how many times a rational manager revised each overseas supplier
 * in a season in simulation (1.27 revisions over the two suppliers in 119 played-out two-year worlds with events on), used to value flexibility.
 */
const REC={minGain:300,revs:0.64};
/** Monthly capacity of supplier i this season: its base capacity plus any reserved capacity. */
const capOf=i=>SUPS[i].cap+((G.act&&DR.REAL&&G.act.contract&&G.act.contract[i]&&G.act.contract[i].type==="cap")?G.act.contract[i].R:0);
/** Average cost of one bike (Commuter and Trail) from supplier i, used to value contracts. */
const contractCbar=(i,D)=>{D=D||G.D;return KEYS.reduce((s,k)=>s+D[k].c,0)/KEYS.length+SUPS[i].prem;};
/** All bikes in one month of one supplier's plan, and all bikes in all months. The sums run in KEYS order from 0, so for two bikes they are (C + T) exactly as when written out. */
/** The key that says which forecast the Planner's recommendation was made for (year, world code and each bike's forecast), so a recommendation is shown only while it still fits. */
const recKey=()=>G.y+"|"+G.cfg.seed+"|"+KEYS.map(k=>G.fc[k]).join("|");
const planMonth=(pr,t)=>KEYS.reduce((s,k)=>s+pr[k][t],0);
const planTotal=pr=>KEYS.reduce((s,k)=>s+pr[k].reduce((a,b)=>a+b,0),0);
/**
 * What the supplier contracts cost, in $ thousand, for a production plan: fee and fin are certain once the season starts; forfeit is the deposit not credited back (bikes above the base capacity
 * are credited at the average bike cost); short is the flexibility commitment shortfall against the opening plan. only restricts the sum to one supplier. Pure: reads act, prod and G.plan0.
 */
function contractCosts(prod,act,D,only){
  const o={fee:0,fin:0,forfeit:0,short:0,rebate:0};if(!act||!act.contract||!DR.REAL)return o;
  act.contract.forEach((c,i)=>{if(!c||(only!=null&&only!==i))return;const cb=contractCbar(i,D),pr=prod[i];
    if(c.type==="cap"){const V=c.R*CON.cap.months*cb,pre=CON.cap.prepay*V,extra=pr[KEYS[0]].reduce((s,x,t)=>s+Math.max(0,planMonth(pr,t)-SUPS[i].cap),0);o.fee+=CON.cap.fee*V;o.fin+=pre*CON.cap.fin;o.forfeit+=pre-Math.min(pre,extra*cb);}
    else if(c.type==="qf"){const p0=(G.clock&&G.plan0?G.plan0:prod)[i],P0=planTotal(p0),Pf=planTotal(pr);o.short+=Math.max(0,(1-CON.qf.band)*P0-Pf)*cb*CON.qf.rate;}
    else if(c.type==="top"){const tt=topTerms(i,c.tier),Pf=planTotal(pr);if(Pf>=tt.acq-1e-9)o.rebate+=tt.d*Pf*cb;o.short+=Math.max(0,tt.min-Pf)*cb*(1-tt.d)*CON.top.rate;}});
  return o;
}
/**
 * The Planner's contract advice for the two overseas suppliers, from the player's own forecast. Capacity: the best plan the optimizer finds with each reservation (+5k and +10k at each supplier)
 * against its best plan without one, costs included. Flexibility: the premium on the supplier's volume against the change fees it would save at the revision rate a rational manager showed in simulation.
 * Reliable carrier: the expected profit change of switching that supplier. State is restored before returning. Takes a couple of seconds.
 * @returns {{base,cap:Array,flex:Array,car:Array,rec:{cap:object|null,flex:boolean[],car:boolean[]}}}
 */

function* recGen(){
  const a=G.act,save={c:a.contract.map(x=>x&&Object.assign({},x)),car:a.carrier.slice()},out={opts:[],flex:[],car:[]};
  G.busy=true;   // nothing may be saved while contracts and carriers are temporarily changed
  try{
    const run=(c0,c1)=>{a.contract[0]=c0;a.contract[1]=c1;const o=optimizeSched([0,1],200);return {o,ev:evalFuture(o.prod,1000).mean};};
    a.carrier=[0,0,0,0];
    const mkCon=cd=>cd.type==="cap"?{type:"cap",R:cd.R}:cd.type==="top"?{type:"top",tier:cd.tier}:cd.type==="bb"?tbMake(cd.i):tbMakeRs(cd.i);   // a buyback or revenue share is made fresh with the game's own terms
    const cands=[];[0,1].filter(i=>!SUPS[i].blocked).forEach(i=>{CON.cap.steps.forEach(R=>cands.push({i,type:"cap",R}));CON.top.tiers.forEach((T,k)=>cands.push({i,type:"top",tier:k}));
      if(tbOn()){if(tbMake(i))cands.push({i,type:"bb"});if(tbMakeRs(i))cands.push({i,type:"rs"});}});   // with the setting on, the buyback and the revenue share are advised on like the others
    const total=cands.length+2;   // base plan, each option, and the pair if two options qualify
    const base=run(null,null);out.base={ev:base.ev,o:base.o};yield total;
    for(const cd of cands){const c=[null,null];c[cd.i]=mkCon(cd);const r=run(c[0],c[1]);
      out.opts.push(Object.assign({},cd,{gain:r.ev-base.ev,peak:Math.max(0,...r.o.prod[cd.i][KEYS[0]].map((x,t)=>planMonth(r.o.prod[cd.i],t))),o:r.o}));yield total;}
    const pick=[0,1].map(i=>out.opts.filter(x=>x.i===i).reduce((b2,x)=>!b2||x.gain>b2.gain?x:b2,null)).map(x=>(x&&x.gain>=REC.minGain)?x:null);
    out.rec={pick,gain:0,o:null};
    if(pick[0]&&pick[1]){const mk=mkCon,r=run(mk(pick[0]),mk(pick[1])),both=r.ev-base.ev,b1=pick[0].gain>=pick[1].gain?0:1;
      if(both>=pick[b1].gain){out.rec.gain=both;out.rec.o=r.o;}   // the pair beats the better single contract
      else{out.rec.pick=[b1===0?pick[0]:null,b1===1?pick[1]:null];out.rec.gain=pick[b1].gain;out.rec.o=pick[b1].o;out.rec.dropped=true;}}   // together they over-commit the plan: keep the better one
    else if(pick[0]||pick[1]){const p=pick[0]||pick[1];out.rec.gain=p.gain;out.rec.o=p.o;}
    a.contract[0]=null;a.contract[1]=null;
    [0,1].forEach(i=>{const pr=base.o.prod[i],vol=planTotal(pr),prem=vol*CON.qf.prem;out.flex.push({i,vol,prem,be:prem/SUPS[i].F,val:REC.revs*SUPS[i].F-prem});});
    [0,1].forEach(i=>{const c=a.carrier.slice();a.carrier[i]=1;const ev1=evalFuture(base.o.prod,1000).mean;a.carrier=c;out.car.push({i,gain:ev1-base.ev});});
  }finally{a.contract=save.c;a.carrier=save.car;G.busy=false;}
  out.rec.flex=out.flex.map((f,i)=>!SUPS[i].blocked&&f.val>=REC.minGain);out.rec.car=out.car.map((c,i)=>!SUPS[i].blocked&&c.gain>=REC.minGain);
  out.key=recKey();
  return out;
}
/**
 * The Planner's contract advice (see recGen), computed in one go. Used by tests and anywhere a plain answer is wanted; the screen uses recommendAsync so a phone is never frozen.
 * @returns {object} the advice: see recGen.
 */
function recommendContracts(){const it=recGen();let s=it.next();while(!s.done)s=it.next();return s.value;}
/**
 * The same advice, one optimizer run at a time with a pause between runs so the screen stays alive. onStep(k,total) is called after each step; done(advice) at the end.
 * While it runs G.busy is true, which stops anything being saved.
 */
function recommendAsync(onStep,done){
  const it=recGen();let k=0;
  const step=()=>{let s;try{s=it.next();}catch(e){G.busy=false;throw e;}
    if(s.done){done(s.value);return;}
    onStep(++k,s.value);setTimeout(step,0);};
  setTimeout(step,30);
}
/** HTML of the Planner's contract advice (see recommendContracts), with an Apply button. */
function recHTML(r){
  const name=p=>p.type==="bb"?`a buyback (${tbLine(p.i,tbMake(p.i))}; ${tbMake(p.i).share}% of the extra profit to the supplier)`:p.type==="rs"?`a revenue share (${tbLine(p.i,tbMakeRs(p.i))}; ${tbMakeRs(p.i).share}% of the extra profit to the supplier)`:p.type==="cap"?`capacity +${p.R}k a month`:`take-or-pay at ${+(CON.top.tiers[p.tier].d*100).toFixed(1)}% rebate (make ${num(topTerms(p.i,p.tier).acq,0)}k, never under ${num(topTerms(p.i,p.tier).min,0)}k)`;
  const lines=[0,1].map(i=>{
    if(SUPS[i].blocked)return `<div class="saleitem"><b>${SUPS[i].n}</b><p class="tag2">Unavailable this year, so no contract or carrier choice is possible.</p></div>`;
    const alone=r.opts.filter(x=>x.i===i),bc=alone.reduce((b2,x)=>!b2||x.gain>b2.gain?x:b2,null),fx=r.flex[i],cr=r.car[i],pk=r.rec.pick[i];
    const conL=pk?`<b>Contract: recommended, ${name(pk)}.</b> Predicted ${sgn$(pk.gain)} against your best plan without it (alone), ${pk.type==="bb"?"after the price rise and with leftovers returned at the stop":pk.type==="rs"?"after the supplier's cut of your revenue":"after fees, deposits and shortfall risk"}.`
      :(bc.gain>=REC.minGain)?`Contract: not recommended together with the other supplier's. Alone, ${name(bc)} is predicted at ${sgn$(bc.gain)}, but signing both over-commits your plan.`:`Contract: none worth signing. The best option, ${name(bc)}, is predicted at ${sgn$(bc.gain)}; your best plan peaks at ${num(Math.max(...alone.filter(x=>x.type==="cap").map(x=>x.peak)),0)}k a month against a base of ${SUPS[i].cap}k.`;
    const flexL=r.rec.flex[i]?`<b>Flexibility: worth considering.</b> The +$${CON.qf.prem} premium on your ${num(fx.vol,0)}k bikes costs ${M$(fx.prem)}, less than the change fees it should save.`
      :`Flexibility: not recommended. The +$${CON.qf.prem} premium on your ${num(fx.vol,0)}k bikes costs ${M$(fx.prem)} and repays only after about ${fx.be.toFixed(1)} revisions; a rational manager revised each overseas supplier about ${REC.revs} times a season in simulation.`;
    const carL=r.rec.car[i]?`<b>Reliable carrier: recommended.</b> Predicted ${sgn$(cr.gain)} (${Math.round(LT.rel.good*100)}% of ships on time against ${Math.round(LT.rel.std*100)}%, for +$${LT.premGood} a bike).`:`Reliable carrier: not worth it at your plan (predicted ${sgn$(cr.gain)}).`;
    return `<div class="saleitem"><b>${SUPS[i].n}</b><p class="tag2">${conL}</p><p class="tag2">${flexL}</p><p class="tag2">${carL}</p></div>`;}).join("");
  return `<div id="recOut"><h4 class="sub4 pf-h pf-h2">${peopleAvatar("rosa","smile")}The Planner's recommendation</h4><p class="tag2">Assuming you plan with Qingdao and Penang using your forecast of ${KEYS.map(k=>num(G.fc[k],1)+"k "+NAME[k]+"s").join(" and ")} a month. Figures are simulation estimates, good to about $0.1M.${r.rec.o&&r.rec.pick[0]&&r.rec.pick[1]?` Both contracts together: predicted ${sgn$(r.rec.gain)}.`:""} Ask again if you change your forecast.</p><div class="salegrid">${lines}</div>
    <div class="actions"><button class="btn go" id="recApply" type="button">Apply this recommendation${r.rec.o?" (also loads the Planner's best plan)":""}</button></div></div>`;
}
/** The line under a supplier's contract choice: the terms of a take-or-pay contract at every help level, and at Planner level what the contract costs or earns at the current plan. */
function conLine(i,c,cost,peak,planner){
  if(!c)return "";const s=SUPS[i],pr=G.prod[i],vol=planTotal(pr);
  if(c.type==="top"){const tt=topTerms(i,c.tier),one=contractCosts(G.prod,{contract:G.act.contract.map((z,j)=>j===i?z:null)},G.D,i);
    return `<p class="tag2">Contract quantity ${num(tt.acq,0)}k bikes; you must make at least ${num(tt.min,0)}k (${Math.round(CON.top.minTake*100)}%) or pay full cost for the shortfall. The ${+(tt.d*100).toFixed(1)}% rebate on every bike made is earned only if you make the full ${num(tt.acq,0)}k.${planner?` At your current plan you make ${num(vol,0)}k: rebate ${M$(one.rebate)}, shortfall ${M$(one.short)}.`:""}</p>`;}
  if(c.type==="bb"||c.type==="rs")return `<p class="tag2">The supplier keeps ${c.share}% of the extra profit this ${c.type==="bb"?"buyback":"revenue share"} creates (${/^[aeiou]/.test(tbBand(c.share))?"an":"a"} ${tbBand(c.share)} bargain). ${tbLine(i,c)}. ${c.type==="bb"?"You can return only what this supplier sold you, at the season-end stop; ":"The rest of what its bikes bring in, sales and leftovers, goes to the supplier when the year closes, in proportion to what each supplier sold you of that bike; "}the terms are fixed for the season.</p>`;
  if(!planner)return "";
  if(c.type==="cap")return `<p class="tag2">At your current plan: costs about ${M$(cost)} (your plan peaks at ${num(peak,0)}k a month against a base of ${s.cap}k; the deposit is lost unless you build above the base). </p>`;
  const prem=vol*CON.qf.prem,n=Math.max(1,Math.ceil(prem/s.F));
  return `<p class="tag2">At your current plan: the premium costs about ${M$(prem)}; each revision of this supplier normally costs ${M$(s.F)}, so it pays back after about ${n} revision${n>1?"s":""}. </p>`;
}
/** True when moving supplier i to the plan nw stays inside the flexibility band of the opening plan in every month still open (so the change fee is waived). */
function qfOK(i,nw){
  const c=G.act&&DR.REAL&&G.act.contract&&G.act.contract[i];if(!c||c.type!=="qf"||!G.plan0)return false;
  for(let t=G.m;t<12;t++){const p=planMonth(G.plan0[i],t),n=planMonth(nw,t);if(n>p*(1+CON.qf.band)+1e-9||n<p*(1-CON.qf.band)-1e-9)return false;}
  return true;
}
/** Chance an overseas batch slips a month: carrier = 1 for the reliable carrier, 0 (or undefined) for standard. */
const slipP=c=>(1-(c?LT.rel.good:LT.rel.std))*Math.min(1,LT.lateDays/30);
/** Fee per bike for expediting d months early (d = 1 or 2). */
const expFee=d=>d===1?DR.EXP_FEE:DR.EXP_FEE2;
/** True when the current game is on the Director Track. */
const isDirector=()=>(G.cfg&&G.cfg.track)==="director";
/** A fresh action record: expedites, spot buys, clearance sales per bike, the event choice (if any) and a log of what the player did. */
const newActions=()=>({exp:[],spot:[],sale:perKey(()=>null),choice:null,log:[],shock:null,closeout:perKey(()=>null),carrier:[0,0,0,0],slipU:null,dec:[],contract:[null,null,null,null],saved:[0,0,0,0]});
/**
 * Demand multiplier for a price factor f (f = 0.8 means 20% off): f to the power -ELAST for a cut and -ELAST_UP for a rise (a kinked demand curve: buyers react more to a
 * rise than they gain from a cut). The list price is then the profit-maximising price when supply is flexible, because ELAST_UP is about list price / list margin
 * (3.1 to 3.4 for these bikes), so raising prices only pays when supply is short and cutting prices only pays to clear stock you already own.
 */
const elast=f=>Math.pow(f,f>=1?-DR.ELAST_UP:-DR.ELAST);
/**
 * Price and demand multipliers in force for bike k in month t, from a clearance sale and from the event choice (price move or promotion).
 * @param {object|null} [act] - action record (defaults to the game's own). Returns {pm:1, dm:1} when there is none.
 * @returns {{pm:number,dm:number}} pm = price multiplier, dm = demand multiplier.
 */
function actFx(k,t,act){
  act=act===undefined?G.act:act;let pm=1,dm=1;
  if(!act)return {pm,dm};
  const s=act.sale&&act.sale[k];if(s&&t>=s.m&&inSeason(t)){pm*=1-s.disc;dm*=elast(1-s.disc);}
  const c=act.choice;
  if(c&&t>=c.m){
    if(c.type==="viral"&&c.opt==="raise"&&k===EVENT_KEY.viral){pm*=1+DR.RAISE;dm*=elast(1+DR.RAISE);}
    if(c.type==="discount"&&c.opt==="match"&&k===EVENT_KEY.discount){pm*=1-DR.MATCH;dm*=elast(1-DR.MATCH);}
    if(c.type==="discount"&&c.opt==="promo"&&k===EVENT_KEY.discount&&t<c.m+DR.PROMO_LEN)dm*=1+DR.PROMO_UP;
    if(c.type==="freight"&&c.opt==="pass"&&PROD[k].onlyAt==null){pm*=1+SHOCK.pass;dm*=elast(1+SHOCK.pass);}   // the bikes freight can reach: a bike only one stateside supplier builds is neither hit by the surcharge nor repriced
  }
  return {pm,dm};
}
/** Change in planned deliveries of bike k in month t caused by actions: expedited batches leave their original month and arrive earlier; spot lots arrive the month after they are ordered. */
function actDelta(k,t){   // an entry's lag is the months between ordering and arrival (default 1; the strike emergency lot uses 0)
  const a=G.act;if(!a)return 0;let q=0;
  a.exp.forEach(e=>{if(e.k!==k)return;const L=SUPS[e.i].L;if(t===e.tau+L)q-=e.qty;if(t===e.tau+L-e.d)q+=e.qty;});
  a.spot.forEach(e=>{if(e.k===k&&e.m+(e.lag==null?1:e.lag)===t)q+=e.qty;});
  return q;
}
/**
 * The shipping warning for this year, or null: {t0, real}. Decided by its own seeded draw (world code + year), so it never disturbs the world's random numbers
 * and is identical on every replay. A real strike is warned about with probability WARN.hit; a year with no strike gets a false alarm (strike month May or June)
 * with probability WARN.fa from year 2 on. Always null when events are off or the game is not on the Director Track.
 */
function shippingWarning(){
  if(!G.act||G.cfg.events===false||!G.world)return null;
  const w=G.world.years[G.y].ev,r=mulberry(hashStr(G.cfg.seed+"|warn|"+G.y)),a=r(),b=r(),c=r();
  if(w&&w.type==="strike")return a<WARN.hit?{t0:w.t0,real:true}:null;
  if(G.y>=1&&b<WARN.fa)return {t0:4+Math.floor(c*2),real:false};
  return null;
}
/** The warning while it is "live": from WARN.lead months before the strike month until that month starts. Null otherwise. */
function warnActive(){const w=shippingWarning();return(w&&G.m>=w.t0-WARN.lead&&G.m<w.t0)?w:null;}
/**
 * Mean of the forecast profit for the current plan. During a live warning the forecast counts the strike as happening with probability WARN.p (it blends a forecast
 * that includes the strike with one that does not). With an event passed in (a response being judged) that event is included as certain.
 */
function futureMean(N,evx){
  if(evx)return evalFuture(G.prod,N,evx).mean;
  const w=warnActive();if(!w)return evalFuture(G.prod,N).mean;
  return WARN.p*evalFuture(G.prod,N,{type:"strike",t0:w.t0}).mean+(1-WARN.p)*evalFuture(G.prod,N).mean;
}
/**
 * This year's random numbers for late shipments, or null: slipU[i][tau] is the draw deciding whether the batch made by supplier i in production month tau slips a month (it slips if the draw is
 * below slipP). Seeded by world code and year, so replays and the hindsight comparison face the same delays and the world's own random numbers are never touched.
 */
function yearSlips(){
  if(!G.act||!DR.REAL)return null;
  const r=mulberry(hashStr(G.cfg.seed+"|slip|"+G.y));return SUPS.map(()=>Array.from({length:12},()=>r()));
}
/**
 * This year's freight-rate shock, or null: {t0, S}. Decided by its own seeded draw (world code + year), so the world's random numbers never change. Only in a Director game with
 * events on, from year 2, in a year that has no other event (so there is at most one decision at a time).
 */
function yearShock(){
  if(!G.act||!DR.REAL||G.cfg.events===false||!G.world||G.y<1||G.world.years[G.y].ev)return null;
  const r=mulberry(hashStr(G.cfg.seed+"|shock|"+G.y)),a=r(),c=r();
  return a<SHOCK.p?{t0:4+Math.floor(c*2),S:SHOCK.S}:null;
}
/** The surcharge per overseas bike in force once the shock has started: S, or S x lock if the player locked a rate. */
function shockSurch(act){const s=act&&act.shock;if(!s)return 0;const c=act.choice;return s.S*((c&&c.type==="freight"&&c.opt==="lock")?SHOCK.lock:1);}
/**
 * The action record a FORECAST may see. A shock the player has not yet been told about is hidden (forecasts must not know the future); once it is announced, or when a response to it
 * is being judged (evx is the shock), it is visible.
 */
function actView(evx){
  const a=G.act;if(!a)return a;
  const hide=a.shock&&!(G.m>=a.shock.t0||(evx&&evx.type==="freight"));
  return Object.assign({},a,{shock:hide?null:a.shock,leadMode:"split",m0:G.m});   // forecasts simulate late batches per simulated year; they never see this year's actual draws
}
/** An action record holding only this year's shock (no levers, no choice): what a fixed-plan replay should face, since the shock is not the player's doing. Null when there is none. */
function baseAct(){const A=G.act;if(!A||(!A.shock&&!A.slipU))return null;return {exp:[],spot:[],sale:perKey(()=>null),choice:null,log:[],shock:A.shock,slipU:A.slipU,carrier:A.carrier};}
/**
 * Revenue ($ thousand) from clearing q thousand leftover bikes of bike k at year end. Analyst Track: a flat clearance price. Director Track (DR.REAL): the price falls with the size of
 * the pile, from CLR.top x price for a tiny pile to CLR.bottom x price at CLR.span of a season's expected demand or more, because a big pile depresses the price.
 */
function clearRev(k,q,D){
  D=D||G.D;
  if(!G.act||!DR.REAL||!(q>0))return D[k].M*q;
  const s=Math.min(1,q/(D[k].mu*6*CLR.span));return q*D[k].P*(CLR.top-(CLR.top-CLR.bottom)*s)*(D[k].salv||1);
}
/** A function q -> clearance revenue for bike k, with the constants worked out once (used inside the Monte Carlo loop). */
function clearFn(k,D){
  D=D||G.D;const Dk=D[k];
  if(!G.act||!DR.REAL)return q=>Dk.M*q;
  const ref=Dk.mu*6*CLR.span,P=Dk.P,d=CLR.top-CLR.bottom;return q=>q>0?q*P*(CLR.top-d*Math.min(1,q/ref))*(Dk.salv||1):0;
}
/** The pile used to value leftovers in advice and displays: this share of a season's expected demand. */
const CLEAR_TYPICAL=0.10;
/**
 * Clearance revenue per leftover bike ($) used to value leftovers in the coach and the design benchmark. Analyst Track: the flat clearance price M.
 * Director Track: the real price for a typical pile, because the price falls as the pile grows. Options with a salvage penalty (Custom colors, Designer collab) lower it.
 */
function clearUnit(k,D){D=D||G.D;if(!G.act||!DR.REAL)return D[k].M;const q=D[k].mu*6*CLEAR_TYPICAL;return clearRev(k,q,D)/q;}
/** Director Track clearance range per bike ($): hi for a tiny pile, lo for a pile of CLR.span of a season's demand or more. */
const clearRange=(k,D)=>({hi:CLR.top*D[k].P*(D[k].salv||1),lo:CLR.bottom*D[k].P*(D[k].salv||1)});
/** Critical ratio for bike k (underage cost over underage plus overage cost), with leftovers valued by clearUnit. mp = cheapest supplier premium. */
function critRatio(k,D,mp){mp=mp||0;const cu=D[k].P-D[k].c-mp,co=D[k].c+mp-clearUnit(k,D);return cu/(cu+co);}
/**
 * Outcome of closing out q thousand leftover bikes of bike k at a discount: bikes sold in the channel (sold) and their revenue (rev), holding cost paid on bikes still unsold at each month end (hold),
 * the bikes left after the last month (rest) and what dumping them brings (restRev). total = rev + restRev - hold. Deterministic: after the season there is no demand noise left.
 */
function closeoutPlan(k,q,disc,D){
  D=D||G.D;const per=D[k].mu*OFF.share*elast(1-disc);let stock=q,sold=0,rev=0,hold=0;
  for(let i=0;i<OFF.months;i++){const s=Math.min(stock,per);stock-=s;sold+=s;rev+=s*D[k].P*(1-disc);hold+=D[k].h*stock;}
  const restRev=clearRev(k,stock,D);return {sold,rev,hold,rest:stock,restRev,total:rev+restRev-hold};
}
/** Why the closeout choice for bike k is not allowed right now, or "". disc = null means dump at year end. */
function closeoutCheck(k,disc){
  if(!DR.REAL)return "The closeout choice is switched off.";
  if(G.m<9)return "The closeout choice opens when the selling season ends, after September.";
  if(G.m>9)return "October has been played, so the closeout is under way and can no longer be changed.";
  if(!(G.inv[k]>0))return `No ${NAME[k]} is left over.`;
  if(disc!==null&&!OFF.discs.includes(disc))return "Choose 30%, 40% or 50% off, or dump at year end.";
  return "";
}
/** The leftover-bike choice for this year, kept on G so it is saved with the game (null = dump at year end). */
const loOf=()=>G.lo||(G.lo=Object.assign(perKey(()=>null),{ok:false}));
/** Sets how the leftover bikes of bike k are sold (a closeout discount, or null to dump at year end). Can be changed until the year is closed. @returns {{ok:boolean,why?:string}} */
function doCloseout(k,disc){const why=closeoutCheck(k,disc);if(why)return {ok:false,why};loOf()[k]=disc;return {ok:true};}
/** Year-end revenue for bike k's leftover stock: the closeout plan the player chose (holding cost is added to the year's holding), otherwise the plain year-end clearance. */
function yearEndRev(k,R,a,D){
  const q=G.inv[k],cs=a.clos&&a.clos[k];
  if(!(cs&&cs.sold>0))return clearRev(k,q,D);
  const rest=clearRev(k,q,D);(R.closeout=R.closeout||{})[k]={disc:loOf()[k],q:q+cs.sold,sold:cs.sold,rest:q,hold:cs.hold,rev:cs.rev+rest};
  return cs.rev+rest;   // the closeout months were played, so their holding cost is already in the ledger
}
/** Adds a line to the action log (shown on the Board screen and in the Production room). */
function logAct(txt){if(G.act)G.act.log.push({m:G.m,txt});}
/**
 * Records a mid-season decision for the board: its kind, the month, a short description and x, the Planner's expected profit change at the moment it was made
 * (a simulation estimate). At the year's end the board replays the season without the decision to find what it was really worth (see boardDecisions).
 */
function noteDec(d){if(!G.act)return;if(!G.act.dec)G.act.dec=[];G.act.dec.push(Object.assign({m:G.m},d));}
/**
 * EXPEDITE: fly part of a batch that is still in production or transit so it arrives d months earlier (d = 1 or 2). Moves up to EXP_MAX_Q thousand bikes of
 * the batch made by supplier i for bike k in production month tau, at EXP_FEE per bike per month saved. Only suppliers with a lead time of 2+ months.
 * @returns {{ok:boolean,why?:string,qty?:number,cost?:number}}
 */
/** Quantity (thousand) of a batch that can still be expedited: what is left of it after earlier expedites, capped at EXP_MAX_Q. Director Track only. */
function expediteQty(i,k,tau){return Math.min((G.prod[i][k][tau]||0)-G.act.exp.filter(e=>e.i===i&&e.k===k&&e.tau===tau).reduce((x,e)=>x+e.qty,0),DR.EXP_MAX_Q);}
/** Why an expedite is not allowed right now, or "" if it is. Used by doExpedite and by the levers card (to disable buttons with a reason). */
function expediteCheck(i,k,tau,d){
  const a=G.act,s=SUPS[i];
  if(!a)return "Expediting is part of the Director Track.";
  if(!G.clock)return "Start the season first. Before that, change the schedule directly.";
  if(a.exp.length>=DR.EXP_MAX_N)return `You have used all ${DR.EXP_MAX_N} expedites this season.`;
  if(!s||s.blocked||s.L<2)return "Only suppliers with a lead time of 2 months or more can be expedited.";
  if(d!==1&&d!==2)return "Choose 1 or 2 months earlier.";
  const arr=tau+s.L;
  if(!(arr>=G.m))return "That batch has already arrived.";
  if(!(arr-d>=G.m))return "It cannot arrive before the next month to be played.";
  if(arr-d<tau+1)return "Bikes cannot arrive before they have been made and shipped.";
  if(!(expediteQty(i,k,tau)>1e-9))return "Nothing is left in that batch to expedite.";
  return "";
}
/**
 * EXPEDITE: fly part of a batch that is still in production or transit so it arrives d months earlier (d = 1 or 2). Moves up to EXP_MAX_Q thousand bikes of
 * the batch made by supplier i for bike k in production month tau, at EXP_FEE per bike per month saved. Only suppliers with a lead time of 2+ months.
 * @returns {{ok:boolean,why?:string,qty?:number,cost?:number}}
 */
function doExpedite(i,k,tau,d){
  const why=expediteCheck(i,k,tau,d);if(why)return {ok:false,why};
  const a=G.act,s=SUPS[i],qty=expediteQty(i,k,tau);
  const x=leverGain(z=>{z.exp.push({i,k,tau,qty,d,m:G.m});},null,300,0);
  a.exp.push({i,k,tau,qty,d,m:G.m});noteDec({kind:"exp",x,j:a.exp.length-1,txt:`Expedited ${num(qty,1)}k ${NAME[k]} from ${s.n} by ${d} month${d>1?"s":""}`});logAct(`Expedited ${num(qty,1)}k ${NAME[k]} from ${s.n} by ${d} month${d>1?"s":""} (+$${expFee(d)} per bike).`);
  return {ok:true,qty,cost:qty*expFee(d)};
}
/**
 * SPOT BUY: order up to SPOT_MAX_Q thousand bikes in total from Local Assembly, arriving next month at SPOT_PREM above the design cost, with no fixed fee.
 * Only possible while the delivery can still be sold in the season. Limited to SPOT_MAX_N spot buys a season.
 * @returns {{ok:boolean,why?:string}}
 */
/** Free capacity (thousand bikes) at Local Assembly in month a: its monthly capacity less what is scheduled that month and less spot lots already arriving then. */
/** The free capacity (thousand bikes) at Local Assembly in month a under the plan `prod`: its capacity less what the schedule makes there, the spot lots due and, with the setup setting on, the setups of the runs it already has. */
function localFreeFor(prod,a){
  if(a<0||a>11)return 0;let used=planMonth(prod[3],a);
  if(G.act)G.act.spot.forEach(e=>{if(e.m+(e.lag==null?1:e.lag)===a)used+=e.qty;});
  if(batchOn()){used+=RUN.CAP*KEYS.reduce((n,k)=>n+((prod[3][k][a]||0)>1e-9||(G.act&&G.act.spot.some(e=>!e.ev&&e.k===k&&e.m+(e.lag==null?1:e.lag)===a))?1:0),0);}   // the setups of the runs Local already has that month
  return Math.max(0,SUPS[3].cap-used);
}
/** The same for the plan in force. */
function localFree(a){return localFreeFor(G.prod,a);}
/** With the run setting on: the models in a spot buy that would start a new run at Local in month a (no planned run and no earlier spot lot of that model then). */
function spotNewRuns(q,a){return KEYS.map((k,i)=>[k,q[i]]).filter(([k,q])=>q>0&&!((G.prod[3][k][a]||0)>1e-9)&&!(G.act&&G.act.spot.some(e=>!e.ev&&e.k===k&&e.m+(e.lag==null?1:e.lag)===a))).length;}
/** Why a spot buy of qC thousand Commuters and qT thousand Trails is not allowed right now, or "". */
function spotCheck(...q){
  const a=G.act,num1=v=>(v===""||v==null)?0:Number(v);
  q=KEYS.map((k,i)=>num1(q[i]));const tot=q.reduce((s,x)=>s+x,0);   // the quantities, one per bike in KEYS order
  if(!a)return "Spot buys are part of the Director Track.";
  if(!q.every(Number.isFinite))return "Enter numbers only.";
  if(!G.clock)return "Start the season first. Before that, change the schedule directly.";
  if(a.spot.filter(e=>!e.ev).length>=DR.SPOT_MAX_N)return `You have used all ${DR.SPOT_MAX_N} spot buys this season.`;
  if(q.some(x=>x<0)||tot<=0)return "Enter how many bikes you want.";
  if(tot>DR.SPOT_MAX_Q+1e-9)return `A spot buy is limited to ${DR.SPOT_MAX_Q}k bikes.`;
  if(SUPS[3].blocked)return "Local Assembly cannot build this design.";
  if(G.m+1>8)return "Too late: the bikes would arrive after the selling season.";
  const nr=batchOn()?spotNewRuns(q,G.m+1):0,setupK=nr*RUN.CAP;
  if(tot+setupK>localFree(G.m+1)+1e-9)return nr?`Local Assembly has only ${num(localFree(G.m+1),1)}k of capacity free in ${MON[G.m+1]}, and ${nr===1?"a new run":nr+" new runs"} would take ${num(setupK,0)}k of it for setup: its scheduled production comes first.`:`Local Assembly has only ${num(localFree(G.m+1),1)}k of capacity free in ${MON[G.m+1]}: its scheduled production comes first.`;
  return "";
}
/**
 * SPOT BUY: order up to SPOT_MAX_Q thousand bikes in total from Local Assembly, arriving next month at SPOT_PREM above the design cost, with no fixed fee.
 * Only possible while the delivery can still be sold in the season. Limited to SPOT_MAX_N spot buys a season.
 * @returns {{ok:boolean,why?:string}}
 */
function doSpot(...q){
  const why=spotCheck(...q);if(why)return {ok:false,why};
  const a=G.act;q=KEYS.map((k,i)=>Number(q[i]||0));const pairs=KEYS.map((k,i)=>[k,q[i]]),what=KEYS.map((k,i)=>num(q[i],1)+"k "+NAME[k]).join(" and ");
  const x=leverGain(z=>{pairs.forEach(([k,v])=>{if(v>0)z.spot.push({m:G.m,k,qty:v});});},null,300,0),j0=a.spot.length,runs0=spotRuns(a,G.prod);
  pairs.forEach(([k,v])=>{if(v>0)a.spot.push({m:G.m,k,qty:v});});
  const add=spotRuns(a,G.prod)-runs0;if(add>0)G.led.run=(G.led.run||0)+RUN.S*add;   // each new run at Local costs its setup, booked now
  const su=add>0?` and ${add===1?"a new run":add+" new runs"} (${M$(RUN.S*add)} of setup)`:"";
  noteDec({kind:"spot",x,idx:a.spot.map((e,ix)=>ix).filter(ix=>ix>=j0),txt:`Spot buy of ${what}${su}`});
  logAct(`Spot buy: ${what} from Local Assembly, arriving next month (+$${DR.SPOT_PREM} over design cost)${su}.`);
  return {ok:true};
}
/**
 * CLEARANCE SALE: cut the price of one bike by 10%, 20% or 30% from this month to the end of the season; demand rises with the price elasticity.
 * Possible from June (DR.SALE_FROM) to September, once per bike.
 * @returns {{ok:boolean,why?:string}}
 */
/** Why a clearance sale on bike k at this discount is not allowed right now, or "". */
function saleCheck(k,disc){
  const a=G.act;
  if(!a)return "Clearance sales are part of the Director Track.";
  if(G.m<DR.SALE_FROM||G.m>DR.SALE_TO)return "A clearance sale can start from June to September.";
  if(a.sale[k])return `The ${NAME[k]} already has a sale running.`;
  if(!DR.SALE_STEPS.includes(disc))return "Choose 10%, 20% or 30% off.";
  return "";
}
/**
 * CLEARANCE SALE: cut the price of one bike by 10%, 20% or 30% from this month to the end of the season; demand rises with the price elasticity.
 * Possible from June (DR.SALE_FROM) to September, once per bike.
 * @returns {{ok:boolean,why?:string}}
 */
function doSale(k,disc){
  const why=saleCheck(k,disc);if(why)return {ok:false,why};
  const x=leverGain(z=>{z.sale[k]={m:G.m,disc};},null,300,0);
  G.act.sale[k]={m:G.m,disc};noteDec({kind:"sale",k,x,txt:`Clearance sale on the ${NAME[k]}: ${Math.round(disc*100)}% off`});logAct(`Clearance sale on the ${NAME[k]}: ${Math.round(disc*100)}% off until the end of the season (expected demand +${Math.round((elast(1-disc)-1)*100)}%).`);
  return {ok:true};
}
/** The event that needs a decision right now (the game is at the event's start month and no choice has been made), or null. Always null on the Analyst Track. */
function pendingDecision(){const a=G.act;if(!a||a.choice||G.results[G.y])return null;const ev=G.world&&G.world.years[G.y].ev;if(ev&&G.m===ev.t0)return ev;const sh=a.shock;return(sh&&G.m===sh.t0)?{type:"freight",t0:sh.t0}:null;}
/** The response options for an event type: [{opt, label, desc}]. The first is always "do nothing" and behaves exactly like the Analyst Track. */
function eventOptions(type){
  if(type==="strike")return [{opt:"wait",label:"Wait it out",desc:"Deliveries from suppliers with a lead time of 2+ months due this month slip by one month. No cost."},
    {opt:"expedite",label:"Air-freight the batches",desc:`Fly up to ${DR.AIR_MAX_Q}k of the affected bikes in on time at +$${DR.AIR_FEE} per bike.`},
    {opt:"spot",label:"Emergency lot from Local Assembly",desc:`${DR.SPOT_MAX_Q}k bikes arriving this month, straight away, at +$${DR.SPOT_PREM} per bike over design cost, split by what would slip.`}];
  if(type==="viral")return [{opt:"ride",label:"Ride the wave",desc:"Demand for the Trail is up 18% from this month. Change nothing."},
    {opt:"raise",label:`Raise the Trail price ${Math.round(DR.RAISE*100)}%`,desc:`Earns ${Math.round(DR.RAISE*100)}% more on every Trail sold but cuts demand about ${Math.round((1-elast(1+DR.RAISE))*100)}%, which cancels most of the viral lift. Best when you could not supply the extra demand anyway.`},
    {opt:"spot",label:"Spot-buy Trails",desc:`${DR.SPOT_MAX_Q}k Trails arriving next month at +$${DR.SPOT_PREM} per bike over design cost, to serve the extra demand.`}];
  if(type==="freight")return [{opt:"absorb",label:"Absorb the surcharge",desc:`Bikes arriving from overseas suppliers (lead time 2+ months) cost about $${SHOCK.S} more each from this month. Nothing else changes.`},
    {opt:"lock",label:"Lock a freight rate",desc:`Pay $${(SHOCK.lockFee/1000).toFixed(1)}M now to cut the surcharge to $${Math.round(SHOCK.S*SHOCK.lock)} per bike for the rest of the year. It pays when much of your supply comes from overseas.`},
    {opt:"pass",label:`Raise both prices ${Math.round(SHOCK.pass*100)}%`,desc:`Recovers about $${Math.round(400*SHOCK.pass)} to $${Math.round(650*SHOCK.pass)} a bike but cuts demand about ${Math.round((1-elast(1+SHOCK.pass))*100)}%. It pays only when supply is short.`}];
  return [{opt:"hold",label:"Hold your price",desc:"Commuter demand is down 12% from this month. Change nothing."},
    {opt:"match",label:`Match: cut the Commuter price ${Math.round(DR.MATCH*100)}%`,desc:`Brings Commuter demand back to about ${Math.round(0.88*elast(1-DR.MATCH)*100)}% of normal (it would be 88%), at a lower price on every bike. Best when you are overstocked.`},
    {opt:"promo",label:"Dealer promotion",desc:`Spend $${(DR.PROMO_COST/1000).toFixed(1)}M for +${Math.round(DR.PROMO_UP*100)}% Commuter demand for ${DR.PROMO_LEN} months.`}];
}
/**
 * Records the player's response to the pending event. Spot responses add a spot lot; the promotion books its cost now. Price moves take effect through actFx
 * from the event month on. @param {string} opt - one of eventOptions(type).
 * @returns {{ok:boolean,why?:string}}
 */
/** The spot lots an event response adds: strike "spot" splits SPOT_MAX_Q between the bikes in proportion to what would slip; viral "spot" is all Trail. */
function eventSpots(ev,opt){
  if(ev.type==="strike"&&opt==="spot"){
    const tmp=[];monthLots(G.m,G.prod,ev,G.defLots,tmp);const dq=perKey(()=>0);(tmp[G.m+1]||[]).forEach(l=>{dq[l.k]+=l.q;});
    const cap=Math.floor(Math.min(DR.SPOT_MAX_Q,localFree(G.m))*2)/2,SK=KEYS.filter(k=>!PROD[k].policy),tot=SK.reduce((s,k)=>s+dq[k],0),out=[];let left=cap;SK.forEach((k,i)=>{const q=i===SK.length-1?left:(tot>0?Math.floor(cap*dq[k]/tot*2)/2:0);left-=q;if(q>0)out.push({m:G.m,k,qty:q,ev:true,lag:0});});return out;}   // each bike but the last gets its share of the strike lot, rounded down; the last takes the rest. Only the bikes that would slip share it: the product the policy runs is built where there is no strike and takes none of it to half a thousand; the last gets the rest   // the strike lot arrives straight away (lag 0): it covers the gap while the port is shut
  if(ev.type==="viral"&&opt==="spot"){const q=Math.floor(Math.min(DR.SPOT_MAX_Q,localFree(G.m+1))*2)/2;return q>0?[{m:G.m,k:EVENT_KEY.viral,qty:q,ev:true}]:[];}
  return [];
}
/**
 * Records the player's response to the pending event. Spot responses add a spot lot; the promotion books its cost now. Price moves take effect through actFx
 * from the event month on. @param {string} opt - one of eventOptions(type).
 * @returns {{ok:boolean,why?:string}}
 */
function chooseEvent(opt){
  const ev=pendingDecision();if(!ev)return {ok:false,why:"There is no decision to make."};
  if(!eventOptions(ev.type).some(o=>o.opt===opt))return {ok:false,why:"That is not one of the options."};
  const a=G.act,spots=eventSpots(ev,opt);
  const opts0=eventOptions(ev.type),base0=futureMean(400,ev),alts=opts0.map(o=>({opt:o.opt,label:o.label,x:o.opt===opts0[0].opt?0:eventGain(ev,o.opt,base0),spots:eventSpots(ev,o.opt)}));   // what the Planner said about every option at this moment
  a.choice={type:ev.type,opt,m:ev.t0};
  // A late batch that slipped into this month was priced when it slipped, before this decision, at the full surcharge; a locked rate applies to every overseas batch arriving from now on, so re-price those.
  if(ev.type==="freight"&&opt==="lock"&&a.shock){const d=a.shock.S-shockSurch(a);(G.defLots[G.m]||[]).forEach(l=>{if(l.slip!=null&&SUPS[l.i].L>=2)l.c-=d;});}
  const name={strike:"Port strike",viral:"Viral review",discount:"Competitor discount",freight:"Freight-rate shock"}[ev.type],lab=eventOptions(ev.type).find(o=>o.opt===opt).label;
  spots.forEach(s=>a.spot.push(s));
  if(ev.type==="discount"&&opt==="promo")G.led.promo=(G.led.promo||0)+DR.PROMO_COST;
  if(ev.type==="freight"&&opt==="lock")G.led.hedge=(G.led.hedge||0)+SHOCK.lockFee;
  noteDec({kind:"event",type:ev.type,opt,m:ev.t0,isDef:opt===opts0[0].opt,x:alts.find(z=>z.opt===opt).x,alts,txt:`${name}: ${lab}`});
  logAct(`${name}: ${lab}.`);
  return {ok:true};
}

