/* ===== simulation of one month ===== */
// The live game loop: bikes arrive, demand is realised, sales and costs are booked into the ledger G.acc.
/** All-in unit cost ($) of a bike k from supplier i this year: design unit cost plus that supplier's speed premium and any tariff. */
const costOf=(k,i)=>G.D[k].c+SUPS[i].prem;
/**
 * Bikes of type k that the CURRENT production plan will have delivered in month t (production made in month t minus each supplier's lead time).
 */
function plannedRec(k,t){let q=0;SUPS.forEach((s,i)=>{const tau=t-s.L;if(tau>=0)q+=G.prod[i][k][tau];});return q+actDelta(k,t);}
/**
 * Starts the season clock the first time the player advances. Snapshots the opening plan (G.plan0, for the hindsight lab), marks each supplier
 * with planned production as used and charges its sign-up fee. After this, plan changes cost fees.
 */
function startClock(){
  if(G.clock)return;G.clock=true;G.plan0=G.prod.map(p=>({C:p.C.slice(),T:p.T.slice()}));
  SUPS.forEach((s,i)=>{if(G.prod[i].C.some(x=>x>0)||G.prod[i].T.some(x=>x>0)){G.used[i]=true;G.led.setup+=s.K;}});
  if(G.act&&G.act.contract)G.act.contract.forEach((c,i)=>{if(c&&SUPS[i].blocked)G.act.contract[i]=null;});   // no contract with a supplier that is unavailable this year
  if(G.act&&G.act.contract&&DR.REAL&&G.act.contract.some(c=>c)){const cc=contractCosts(G.prod,G.act);G.led.resv=(G.led.resv||0)+cc.fee+cc.fin;
    G.act.contract.forEach((c,i)=>{if(!c)return;const one=contractCosts(G.prod,G.act,null,i);
      noteDec({kind:"contract",ctype:c.type,i,x:-(one.fee+one.fin+one.forfeit+one.short)+one.rebate,txt:c.type==="top"?`Take-or-pay contract with ${SUPS[i].n}: ${+(topTerms(i,c.tier).d*100).toFixed(1)}% rebate for making ${num(topTerms(i,c.tier).acq,0)}k bikes (never under ${num(topTerms(i,c.tier).min,0)}k)`:c.type==="cap"?`Capacity contract with ${SUPS[i].n}: +${c.R}k a month`:`Flexibility contract with ${SUPS[i].n}: within ${Math.round(CON.qf.band*100)}% of the opening plan`});});}
  if(G.act&&G.act.carrier&&G.act.carrier.some(c=>c)){const which=G.act.carrier.map((c,i)=>c?i:-1).filter(i=>i>=0);
    noteDec({kind:"carrier",x:-leverGain(z=>{z.carrier=[0,0,0,0];},null,500,0),which,txt:`Reliable carrier chosen for ${which.map(i=>SUPS[i].n).join(" and ")}`});}
}
/**
 * SHARED SALES CORE. Every simulator (the live game, the Monte Carlo forecast, the hindsight replay and the design benchmark) uses these three
 * functions, so the rules for arrivals and sales exist in exactly one place.
 *
 * monthLots: every batch of bikes arriving in month m. Batches delayed earlier (defIn) come first, then production made lead-time months ago.
 * A port strike (ev) pushes the batches of 2+ month suppliers that are due in the strike month into the next month (recorded in defOut).
 * @param {number} m - month 0-11. @param {object[]} prod - production plan prod[i][k][t]. @param {object|null} ev - the year's event (null to ignore events).
 * @param {object} defIn - deferred batches by month. @param {object|null} defOut - where newly deferred batches are recorded (null when ev is null).
 * @param {object|null} [act] - Director Track actions: expedited batches move to an earlier month, spot lots arrive, and a strike air-freight response keeps affected batches on time.
 * @returns {{k,q,c,cmin,i}[]} lots: bike, quantity (thousand), all-in unit cost, cheapest possible unit cost, supplier index.
 */
function monthLots(m,prod,ev,defIn,defOut,act){
  const lots=[],exps=(act&&act.exp)||[],aff=[],sh=act&&act.shock;
  ((defIn&&defIn[m])||[]).forEach(l=>lots.push(l));
  // Air freight offered in the strike response: AIR_MAX_Q thousand affected bikes arrive on time at AIR_FEE extra per bike, Trail batches first (higher margin).
  let air=(act&&act.choice&&act.choice.type==="strike"&&act.choice.opt==="expedite"&&ev&&m===ev.t0)?DR.AIR_MAX_Q:0;
  const lt=act&&act.slipU&&DR.REAL,expect=lt&&act.leadMode==="split";   // late batches: actual draws in the live game and replays, expected shares in forecasts
  SUPS.forEach((s,i)=>{const tau=m-s.L;if(tau<0)return;
    const far=s.L>=2,pS=(lt&&far)?slipP(act.carrier&&act.carrier[i]):0,prem=((act&&act.carrier&&act.carrier[i]&&far)?LT.premGood:0)+((act&&DR.REAL&&act.contract&&act.contract[i]&&act.contract[i].type==="qf")?CON.qf.prem:0),sur=(sh&&m>=sh.t0&&far)?shockSurch(act):0;
    KEYS.forEach(k=>{let q=prod[i][k][tau];
      if(exps.length)exps.forEach(e=>{if(e.i===i&&e.k===k&&e.tau===tau)q-=e.qty;});   // batches already expedited have left this month
      if(exps.length?!(q>1e-9):!(q>0))return;
      const lot={k,q,c:costOf(k,i)+sur+prem,cmin:G.cmin[k],i,t:tau};   // a freight shock adds a surcharge to overseas bikes arriving from its start month; a reliable carrier costs a little more
      if(ev&&ev.type==="strike"&&m===ev.t0&&far){
        if(air>0)aff.push(lot);else(defOut[m+1]=defOut[m+1]||[]).push(lot);}
      else if(expect&&pS>0){lot.sl=pS;lot.c0=costOf(k,i)+prem;lots.push(lot);}   // forecast: keep the batch whole and flag it; each simulated year decides whether it slips
      else if(lt&&pS>0&&defOut&&act.slipU[i][tau]<pS){lot.slip=m;lot.c=costOf(k,i)+((sh&&m+1>=sh.t0&&far)?shockSurch(act):0)+prem;(defOut[m+1]=defOut[m+1]||[]).push(lot);}
      else lots.push(lot);});
  });
  if(aff.length){aff.sort((x,y)=>(x.k===y.k)?0:(x.k==="T"?-1:1));   // stable: Trail first, otherwise supplier order
    aff.forEach(lot=>{const take=Math.min(lot.q,air);air-=take;
      if(take>0)lots.push({k:lot.k,q:take,c:lot.c+DR.AIR_FEE,cmin:lot.cmin,i:lot.i,t:lot.t});
      if(lot.q-take>1e-9)(defOut[m+1]=defOut[m+1]||[]).push(take>0?{k:lot.k,q:lot.q-take,c:lot.c,cmin:lot.cmin,i:lot.i,t:lot.t}:lot);});}
  exps.forEach(e=>{const s=SUPS[e.i];if(m===e.tau+s.L-e.d)lots.push({k:e.k,q:e.qty,c:costOf(e.k,e.i)+expFee(e.d),cmin:G.cmin[e.k],i:e.i,t:e.tau});});
  if(act&&act.spot){const arr=act.spot.filter(e=>e.m+(e.lag==null?1:e.lag)===m),tot=arr.reduce((x,e)=>x+e.qty,0),free=Math.max(0,SUPS[3].cap-(prod[3].C[m]+prod[3].T[m])),f=tot>free?free/tot:1;   // scheduled output has priority over spot lots
    arr.forEach(e=>{if(e.qty*f>1e-9)lots.push({k:e.k,q:e.qty*f,c:G.D[e.k].c+DR.SPOT_PREM,cmin:G.cmin[e.k],i:3,t:e.m,sp:1});});}
  return lots;
}
/** Totals for one bike across a month's lots: q quantity received, c goods cost, pr speed premium paid above the cheapest option. */
function lotTotals(lots,k){let q=0,c=0,pr=0;lots.forEach(l=>{if(l.k===k){q+=l.q;c+=l.q*l.c;pr+=l.q*(l.c-l.cmin);}});return {q,c,pr};}
/**
 * One bike, one month of sales: sells what stock on hand plus arrivals allows, up to demand. Unmet demand is lost (no backorders);
 * what is left carries over (and pays holding cost elsewhere).
 * @returns {{avail,sold,inv,lost}} available to sell, units sold, stock carried forward, lost sales.
 */
function sellMonth(inv,rec,d){const avail=inv+rec,sold=Math.min(avail,d);return {avail,sold,inv:avail-sold,lost:d-sold};}
