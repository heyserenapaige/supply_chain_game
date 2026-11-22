/* ===== schedule editing and fees ===== */
// Editing the production plan and working out what a change costs.
/**
 * Copy of supplier i's production plan with months from..through set to the given Commuter and Trail rates. Used to preview a change
 * before applying it.
 */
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
  rC=cl(isFinite(+rC)?+rC:0,0,cap);rT=cl(isFinite(+rT)?+rT:0,0,cap-rC);
  return {rC,rT};
}
/**
 * What it would cost to apply a schedule change to supplier i, without applying it.
 * @returns {{fee,kind,changed}} kind = "none" (nothing changes), "free" or "deferred" (before the clock starts; deferred means a sign-up fee
 * will be charged when the clock starts), "setup" (first use after the clock started), "change" (revising a used supplier), "blocked".
 */
function feeFor(i,from,through,rC,rT){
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
/**
 * Applies a production-rate change for supplier i over from..through (never earlier than the current month) and books any fee into G.led.
 * In-season revisions are logged in G.revs for the Board room.
 * @returns the feeFor() result.
 */
function applySchedule(i,from,through,rC,rT){
  from=Math.max(from,G.m);through=Math.max(through,from);
  {const L=legalRates(i,rC,rT);rC=L.rC;rT=L.rT;}
  const f=feeFor(i,from,through,rC,rT);if(!f.changed)return f;
  const nw=paintedArrays(i,from,through,rC,rT);G.prod[i].C=nw.C;G.prod[i].T=nw.T;
  if(f.kind==="setup"){G.led.setup+=f.fee;G.used[i]=true;}
  else if(f.kind==="change"){G.led.fees+=f.fee;}
  else if(f.kind==="flex"){if(!G.act.saved)G.act.saved=[0,0,0,0];G.act.saved[i]+=f.saved;logAct(`Revised ${SUPS[i].n} inside the flexibility band: the $${num(f.saved/1000,2)}M change fee was waived.`);}
  // Log in-season revisions for the Board room's revision log.
  if(G.clock&&(f.kind==="setup"||f.kind==="change"))G.revs.push({m:G.m,i,kind:f.kind,fee:f.fee});
  return f;
}

