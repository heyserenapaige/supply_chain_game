/* ===== schedule editing and fees ===== */
// Editing the production plan and working out what a change costs.
/**
 * Copy of supplier i's production plan with months from..through set to the given Commuter and Trail rates. Used to preview a change
 * before applying it.
 */
/* ---------- production runs with a setup cost (R27, stage 2) ----------
 * An opt-in game setting (G.cfg.batch, off by default, so the November 20 results are unchanged). A run is one supplier making one bike model in one month: a cell of the
 * production plan with bikes in it. With the setting on, each run costs RUN.S ($ thousand) and uses RUN.CAP thousand bikes of that supplier's capacity that month.
 * Both numbers are illustrations (no published figure for an e-bike line was found); the Guide card on batch size starts from the same $1.0 million. The cost was raised from $200 thousand on 23 November 2026: at $200 thousand the cheapest order is about a month of output, so the schedule barely changed shape; at $1.0 million the Planner finds that fewer, bigger runs pay.
 * The cost is charged for the whole plan when the clock starts and then follows revisions: a run added later costs RUN.S, a run removed before it is made saves it.
 * It is booked in G.led.run and counted in the year's R.setup, so the profit identity and every total that sums the fees include it. Spot buys and expedites do not carry a setup cost.
 * Because setups use capacity, a supplier that makes both models in a month has capacity - 2 x RUN.CAP left for bikes, and one model capacity - RUN.CAP. */
const RUN={S:1000,CAP:3};
const batchOn=()=>!!(G&&G.cfg&&G.cfg.batch);
const runsOf=prod=>prod.reduce((n,p)=>n+KEYS.reduce((a,k)=>a+p[k].reduce((c,x)=>c+(x>1e-9?1:0),0),0),0);
const runCost=prod=>batchOn()?RUN.S*runsOf(prod):0;
const rateMaxFor=(i,other)=>{const cap=SUPS[i].blocked?0:capOf(i);return batchOn()?Math.max(0,cap-other-RUN.CAP-(other>1e-9?RUN.CAP:0)):Math.max(0,cap-other);};   // the most one model can make in a month when the other model makes `other`
const capPlan=i=>batchOn()?Math.max(0,capOf(i)-2*RUN.CAP):capOf(i);   // capacity the Planner assumes for bikes: room for both models' setups
const runNote=f=>` Production runs ${f.runs>0?"+":"\u2212"}${Math.abs(f.runs)}: ${f.run>=0?"":"saves "}${M$(Math.abs(f.run))} of setup${G.clock?"":", charged when the clock starts"}.`;
function paintedArrays(i,from,through,rC,rT){
  const o={C:G.prod[i].C.slice(),T:G.prod[i].T.slice()};
  for(let t=from;t<=through;t++){o.C[t]=rC;o.T[t]=rT;}return o;
}
/**
 * Forces a requested pair of production rates to legal values for supplier i: never negative, never above the supplier's capacity,
 * Commuter plus Trail never above capacity (shared), and zero if the supplier is blocked this year. Non-numbers become 0.
 * Used by feeFor and applySchedule so no caller can schedule an impossible plan.
 * @returns {{rC:number,rT:number}}
 */
function legalRates(i,rC,rT){
  const cap=SUPS[i].blocked?0:capOf(i);
  if(batchOn()){rC=cl(isFinite(+rC)?+rC:0,0,rateMaxFor(i,0));rT=cl(isFinite(+rT)?+rT:0,0,rateMaxFor(i,rC));return {rC,rT};}
  rC=cl(isFinite(+rC)?+rC:0,0,cap);rT=cl(isFinite(+rT)?+rT:0,0,cap-rC);
  return {rC,rT};
}
/**
 * What it would cost to apply a schedule change to supplier i, without applying it.
 * @returns {{fee,kind,changed}} kind = "none" (nothing changes), "free" or "deferred" (before the clock starts; deferred means a sign-up fee
 * will be charged when the clock starts), "setup" (first use after the clock started), "change" (revising a used supplier), "blocked".
 */
function feeForBase(i,from,through,rC,rT){
  if(SUPS[i].blocked)return {fee:0,kind:"blocked",changed:false};
  from=Math.max(from,G.m);through=Math.max(through,from);
  {const L=legalRates(i,rC,rT);rC=L.rC;rT=L.rT;}
  const nw=paintedArrays(i,from,through,rC,rT);
  const changed=KEYS.some(k=>nw[k].some((v,t)=>Math.abs(v-G.prod[i][k][t])>1e-9));
  const nowUsed=nw.C.some(x=>x>0)||nw.T.some(x=>x>0);
  if(!changed)return {fee:0,kind:"none",changed:false};
  // Before the clock starts every change is free; suppliers actually used are charged their sign-up fee when the clock starts.
  if(!G.clock)return {fee:0,kind:nowUsed?"deferred":"free",changed:true};
  // After the clock starts: first use of a supplier costs its sign-up fee; revising a supplier already in use costs its change fee.
  if(!G.used[i]&&nowUsed)return {fee:SUPS[i].K,kind:"setup",changed:true};
  if(qfOK(i,nw))return {fee:0,kind:"flex",saved:SUPS[i].F,changed:true};
  return {fee:SUPS[i].F,kind:"change",changed:true};
}
/** feeForBase plus, with the batching setting on, the change in the number of production runs (f.runs) and its cost in $ thousand (f.run, negative when runs are removed). */
function feeFor(i,from,through,rC,rT){
  const f=feeForBase(i,from,through,rC,rT);if(!batchOn()||!f.changed)return f;
  from=Math.max(from,G.m);through=Math.max(through,from);{const L=legalRates(i,rC,rT);rC=L.rC;rT=L.rT;}
  const nw=paintedArrays(i,from,through,rC,rT),d=runsOf([nw])-runsOf([{C:G.prod[i].C,T:G.prod[i].T}]);
  f.runs=d;f.run=RUN.S*d;return f;
}
/**
 * Applies a production-rate change for supplier i over from..through (never earlier than the current month) and books any fee into G.led.
 * In-season revisions are logged in G.revs for the Board room.
 * @returns the feeFor() result.
 */
function applySchedule(i,from,through,rC,rT){
  from=Math.max(from,G.m);through=Math.max(through,from);
  {const L=legalRates(i,rC,rT);rC=L.rC;rT=L.rT;}
  const f=feeFor(i,from,through,rC,rT);if(!f.changed)return f;
  const nw=paintedArrays(i,from,through,rC,rT);
  if(batchOn()&&G.clock)G.led.run=(G.led.run||0)+RUN.S*(runsOf([nw])-runsOf([{C:G.prod[i].C,T:G.prod[i].T}]));   // runs added or removed after the clock started
  G.prod[i].C=nw.C;G.prod[i].T=nw.T;
  if(f.kind==="setup"){G.led.setup+=f.fee;G.used[i]=true;}
  else if(f.kind==="change"){G.led.fees+=f.fee;}
  else if(f.kind==="flex"){if(!G.act.saved)G.act.saved=[0,0,0,0];G.act.saved[i]+=f.saved;logAct(`Revised ${SUPS[i].n} inside the flexibility band: the $${num(f.saved/1000,2)}M change fee was waived.`);}
  // Log in-season revisions for the Board room's revision log.
  if(G.clock&&(f.kind==="setup"||f.kind==="change"))G.revs.push({m:G.m,i,kind:f.kind,fee:f.fee});
  return f;
}

