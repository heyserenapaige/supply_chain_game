/* ===== A3: POOLING LENS ("Two bikes are steadier than one") =====
 * A closed card in the Design room, worked out live from the player's current choices (calcDesign), so it changes as they pick options.
 * Four parts: (1) two uncertain bikes together are steadier than either alone, (2) shared suppliers pool capacity, (3) pooling across months,
 * (4) postponement: the Modular frame. It uses the standard risk-pooling formulas and never changes a result, a score or a saved game.
 * The tests check these formulas against thousands of simulated worlds from the game's own demand model. */
const POOL={open:false,rho:0,Z95:1.645,MONTH_NOISE:0.06};   // MONTH_NOISE is the 6% month-to-month wobble in demandAt (a test confirms they agree)
const poolMod=()=>OPTS.findIndex(o=>o.n==="Modular frame");
/** Combined relative spread of the two bikes' demand: sqrt((cvC*muC)^2 + (cvT*muT)^2 + 2*rho*...) / (muC+muT). rho = how related the two are (0 in the game). */
function poolComb(cvC,cvT,muC,muT,rho){const a=cvC*muC,b=cvT*muT;return Math.sqrt(Math.max(0,a*a+b*b+2*rho*a*b))/(muC+muT);}
/**
 * The p-quantile (for example 95%) of the two bikes' demand added together, each a normal draw floored at DEMAND_FLOOR (see flooredDemand). Dx = nominal design (mu, cv).
 * Solves F(t) = p by bisection, where F(t) averages the second bike's distribution function over 400 evenly spaced outcomes of the first.
 */
function sumQuantile(Dx,p){
  const a=DEMAND_FLOOR,N=400,xs=[];for(let i=0;i<N;i++)xs.push(Dx.C.mu*Math.max(a,1+Dx.C.cv*invN((i+0.5)/N)));
  const cdfT=x=>x<a*Dx.T.mu?0:normCdf((x/Dx.T.mu-1)/Dx.T.cv),F=t=>xs.reduce((s,x)=>s+cdfT(t-x),0)/N;
  let lo=0,hi=(Dx.C.mu+Dx.T.mu)*(1+8*Math.max(Dx.C.cv,Dx.T.cv));
  for(let k=0;k<50;k++){const mid=(lo+hi)/2;if(F(mid)<p)lo=mid;else hi=mid;}
  return (lo+hi)/2;
}
/** A design as the game really draws it: each bike's expected demand and relative spread worked out from the floored distribution (flooredDemand), keeping the nominal values beside them. */
function effD(Dx){const o={};KEYS.forEach(k=>{const f=flooredDemand(Dx[k].cv);o[k]=Object.assign({},Dx[k],{mu:Dx[k].mu*f.m,cv:f.s/f.m,muNom:Dx[k].mu,cvNom:Dx[k].cv,fm:f.m,fp:f.p});});return o;}
/** Everything the card shows, for the current design choices. */
function poolCalc(){
  const y=G.y,D=calcDesign(G.opts,y),B=calcDesign([],y);
  // everything the card needs from one design: spreads, the combined spread, and the 95% capacity with a fixed share for each bike and with one shared pool
  const part=Dx0=>{const Dx=effD(Dx0),mu={C:Dx.C.mu,T:Dx.T.mu},cv={C:Dx.C.cv,T:Dx.T.cv},sd={C:cv.C*mu.C,T:cv.T*mu.T};
    const z95=invN(0.95),each={};KEYS.forEach(k=>{each[k]=Dx0[k].mu*Math.max(DEMAND_FLOOR,1+z95*Dx0[k].cv);});   // exact 95% level of each bike on its own
    const sep=each.C+each.T,pool=sumQuantile(Dx0,0.95);   // fixed shares: the two levels added; one shared pool: the 95% level of the two bikes added together
    return {mu,cv,nom:{C:Dx0.C.cv,T:Dx0.T.cv},shift:Math.max(Dx.C.fm,Dx.T.fm)-1,together:poolComb(cv.C,cv.T,mu.C,mu.T,0),cap:{sep,pool,save:sep-pool,each}};};
  const cur=part(D),base=part(B),months=[...Array(12).keys()].filter(inSeason).length,season=POOL.MONTH_NOISE/Math.sqrt(months);
  const r=Object.assign({D,base,time:{month:POOL.MONTH_NOISE,season,months}},cur);
  // what each chosen option does: take it away and see what changes (exact, because each option adds its own amount to a bike's uncertainty)
  r.parts=G.opts.map(i=>{const w=part(calcDesign(G.opts.filter(x=>x!==i),y));return {i,name:OPTS[i].n,dC:cur.cv.C-w.cv.C,dT:cur.cv.T-w.cv.T,dTog:cur.together-w.together};});
  {const diff=KEYS.filter(k=>pc(cur.cv[k],0)!==pc(cur.nom[k],0));
   r.floorNote=(diff.length||cur.shift>=0.005)?`<p class="cap pl-floor">The game never lets a bike's demand fall below ${pc(DEMAND_FLOOR,0)} of what you expect, so for uncertain designs the spread it really draws is a little narrower than the Design room's Typical forecast error row${diff.length?` (${diff.map(k=>`${NAME[k]} ±${pc(cur.nom[k],0)} there, ±${pc(cur.cv[k],0)} here`).join("; ")})`:""}${cur.shift>=0.005?`, and average demand runs about ${pc(cur.shift,1)} above what you expect`:""}. The figures on this card describe the demand the game really draws.</p>`:"";}
  const mod=poolMod();
  if(mod>=0){const DbN=calcDesign([],y),DmN=calcDesign([mod],y),Db=effD(DbN),Dm=effD(DmN),bb=benchD(DbN,[],y),bm=benchD(DmN,[mod],y);
    r.mod={i:mod,name:OPTS[mod].n,fee:OPTS[mod].fee,onMenu:G.menu.includes(mod),chosen:G.opts.includes(mod),base:Db,m:Dm,
      together:{base:poolComb(Db.C.cv,Db.T.cv,Db.C.mu,Db.T.mu,0),mod:poolComb(Dm.C.cv,Dm.T.cv,Dm.C.mu,Dm.T.mu,0)},bench:{C:[bb[0].profit,bm[0].profit],T:[bb[1].profit,bm[1].profit]}};}
  return r;
}
/** One bar. The solid bar is the player's design; the dashed outline marks the base design (no options). 'dtxt' says how far the design has moved from it. */
const poolBar=(label,v,max,txt,col,base,btxt,dtxt,cls)=>{const w=x=>Math.max(0.5,Math.min(100,x/max*100)).toFixed(2);
  return `<div class="pl-bar"><span class="pl-lab">${label}</span><span class="pl-track" aria-hidden="true">${base!=null?`<s class="pl-ghost" style="width:${w(base)}%"></s>`:""}<i style="width:${w(v)}%;background:var(${col})"></i></span><b class="pl-val">${txt}${base!=null?`<small> base ${btxt} · <span class="${cls||""}">${dtxt}</span></small>`:""}</b></div>`;};
/** "+5.0 pts" / "−5.0 pts" / "same": a change in a spread, with the sign written out (not colour alone). */
const poolPts=d=>Math.abs(d*100)<0.05?"same":(d>0?"+":"−")+Math.abs(d*100).toFixed(1)+" pts";
const poolCls=d=>Math.abs(d*100)<0.05?"":d>0?"pl-up":"pl-down";
const poolK=d=>Math.abs(d)<0.05?"same":(d>0?"+":"−")+Math.abs(d).toFixed(1)+"k";
function poolBody(){
  const c=poolCalc(),rho=POOL.rho,tg=poolComb(c.cv.C,c.cv.T,c.mu.C,c.mu.T,rho),sgn=rho>0?"+":rho<0?"−":"";
  const cap=c.cap,time=c.time,m=c.mod;
  let h=`<p class="cap">Worked out from your choices above, so it changes as you pick options. Nothing here changes how the game plays or scores.</p>`;
  // 1. two bikes together
  const bs=c.base,tgB=poolComb(bs.cv.C,bs.cv.T,bs.mu.C,bs.mu.T,rho),mx1=Math.max(30,Math.ceil(Math.max(c.cv.C,c.cv.T,bs.cv.C,bs.cv.T,tg,tgB)*100/5)*5);
  const optRows=c.parts.map(p=>`<tr><td class="l">${p.name}</td><td class="${poolCls(p.dC)}">${poolPts(p.dC)}</td><td class="${poolCls(p.dT)}">${poolPts(p.dT)}</td><td class="${poolCls(p.dTog)}">${poolPts(p.dTog)}</td></tr>`).join("");
  const dC=c.cv.C-bs.cv.C,dT=c.cv.T-bs.cv.T,dG=c.together-bs.together;
  h+=`<section class="pl-sec"><h4>Two bikes together are steadier than either alone</h4>
    <p class="cap">Each bike's real demand can land away from what you expect: ${pc(c.cv.C,0)} for the Commuter and ${pc(c.cv.T,0)} for the Trail (the "Typical forecast error" row). The game draws the two bikes' demand separately, so the misses are unrelated, and a miss on one bike often offsets a miss on the other.</p>
    <p class="cap pl-key"><s class="pl-ghostkey" aria-hidden="true"></s> Dashed outline: the base design, with no options. Solid bar: your choices.</p>
    <div class="pl-bars">${poolBar("Commuter",c.cv.C*100,mx1,"±"+pc(c.cv.C,0),"--blue",bs.cv.C*100,"±"+pc(bs.cv.C,0),poolPts(dC),poolCls(dC))}${poolBar("Trail",c.cv.T*100,mx1,"±"+pc(c.cv.T,0),"--amber",bs.cv.T*100,"±"+pc(bs.cv.T,0),poolPts(dT),poolCls(dT))}${poolBar("Together",tg*100,mx1,"±"+pc(tg,1),"--teal",tgB*100,"±"+pc(tgB,1),poolPts(tg-tgB),poolCls(tg-tgB))}</div>
    ${c.floorNote}<p class="cap pl-formula">√((${pc(c.cv.C,0)} × ${num(c.mu.C,0)}k)² + (${pc(c.cv.T,0)} × ${num(c.mu.T,0)}k)²${rho?` + 2 × ${sgn}${Math.abs(rho).toFixed(2)} × …`:""}) ÷ ${num(c.mu.C+c.mu.T,0)}k = ${pc(tg,1)}</p>
    ${c.parts.length?`<div class="scroll"><table class="tbl pl-opts"><caption class="pl-cap">What is moving it: the change in the spread if you took each option away (last row: all of them, against the base)</caption><tr><th class="l" scope="col">Option</th><th scope="col">Commuter</th><th scope="col">Trail</th><th scope="col">Together</th></tr>${optRows}<tr class="pl-tot"><td class="l"><b>All your options</b></td><td class="${poolCls(dC)}"><b>${poolPts(dC)}</b></td><td class="${poolCls(dT)}"><b>${poolPts(dT)}</b></td><td class="${poolCls(dG)}"><b>${poolPts(dG)}</b></td></tr></table></div>`:`<p class="cap pl-none">You have chosen no options, so these are the base values. Pick an option above to see what it does to the spread.</p>`}
    <div class="pl-slide"><label for="plRho">If the bikes' demand were related</label><input type="range" id="plRho" min="-1" max="1" step="0.05" value="${rho}" aria-describedby="plRhoOut"><span class="tag2" id="plRhoOut">relationship ${sgn}${Math.abs(rho).toFixed(2)}</span></div>
    <p class="cap">${rho===0?"This is the game as it is. Move the slider to see what would happen if the bikes tended to rise and fall together: the pooling benefit shrinks. (Teaching only: the game never relates them.)":rho>0?`If the bikes tended to rise and fall together, there would be much less offsetting: ${pc(tg,1)} instead of ${pc(c.together,1)}.`:`If one bike's strong year tended to come with the other's weak year, they would offset even more: ${pc(tg,1)}.`}</p>
    <p class="pl-why"><b>Why it matters:</b> a forecast for both bikes together is more reliable than a forecast for each. Plans that serve both bikes at once (one supplier schedule, shared capacity) carry less risk than two separate plans.${c.parts.length?" Options that add uncertainty make that risk bigger; the table shows which ones do.":""}</p></section>`;
  // 2. shared capacity
  const bc=c.base.cap,mx2=Math.max(cap.sep,bc.sep)*1.04,dSep=cap.sep-bc.sep,dPool=cap.pool-bc.pool;
  h+=`<section class="pl-sec"><h4>Shared suppliers pool capacity</h4>
    <p class="cap">Every supplier's capacity is one pool that both bikes draw on. How much capacity covers demand in 95% of years? Options that lift demand or add uncertainty raise it.</p>
    <p class="cap pl-key"><s class="pl-ghostkey" aria-hidden="true"></s> Dashed outline: the base design, with no options.</p>
    <div class="pl-bars">${poolBar("Fixed share for each bike",cap.sep,mx2,num(cap.sep,1)+"k a month","--amber",bc.sep,num(bc.sep,1)+"k",poolK(dSep),dSep>0.05?"pl-up":dSep<-0.05?"pl-down":"")}${poolBar("One shared pool",cap.pool,mx2,num(cap.pool,1)+"k a month","--teal",bc.pool,num(bc.pool,1)+"k",poolK(dPool),dPool>0.05?"pl-up":dPool<-0.05?"pl-down":"")}</div>
    <p><b>${pc(cap.save/cap.sep,1)} less capacity</b> is needed with one shared pool (about ${num(cap.save,1)}k bikes a month${bc.save?`, against ${num(bc.save,1)}k in the base design`:""}). With fixed shares each bike needs its own cushion (Commuter ${num(cap.each.C,1)}k plus Trail ${num(cap.each.T,1)}k); one cushion can serve both, because it is unusual for both bikes to run high in the same year.</p>
    <div class="chips">${SUPS0.map(s=>`<span class="chip"><b>${s.n}</b> ${s.cap}k</span>`).join("")}<span class="chip"><b>Total pool</b> ${SUPS0.reduce((a,s)=>a+s.cap,0)}k</span></div>
    <p class="pl-why"><b>Why it matters:</b> because suppliers serve both bikes, you do not have to guess how a supplier's capacity splits between them. Spread orders across suppliers and let the mix follow demand.</p></section>`;
  // 3. across months
  h+=`<section class="pl-sec"><h4>Pooling across months</h4>
    <p class="cap">The same idea works over time. Each month's demand wobbles by about ${pc(time.month,0)} around the year's level.</p>
    <div class="pl-bars">${poolBar("One month",time.month*100,8,"±"+pc(time.month,1),"--amber")}${poolBar(`The ${time.months}-month season`,time.season*100,8,"±"+pc(time.season,1),"--teal")}</div>
    <p class="cap pl-formula">${pc(time.month,0)} ÷ √${time.months} = ${pc(time.season,2)}. Your options do not change this: it comes from how demand moves from month to month.</p>
    <p class="pl-why"><b>Why it matters:</b> the season total is much steadier than any one month. One slow month is no reason to change the whole plan: the wobbles partly cancel by the end of the season.</p></section>`;
  // 4. postponement
  if(m){const d2=v=>(Math.abs(v)<5?"":v<0?"−":"+")+"$"+Math.abs(v/1000).toFixed(2)+"M",dB=k=>m.bench[k][1]-m.bench[k][0],mc=(k)=>(m.m[k].P-m.base[k].P)-(m.m[k].c-m.base[k].c);
    h+=`<section class="pl-sec"><h4>Postponement: the ${m.name}</h4>
    <p class="cap">${OPTS[m.i].d} This is postponement: delaying a commitment until you know more. ${m.chosen?"You have chosen it.":m.onMenu?"It is on this year's menu.":"It is not on this year's menu, so this shows what it does when it is."}</p>
    <div class="scroll"><table class="tbl"><caption class="sronly">The ${m.name} on its own, against no options</caption><tr><th class="l" scope="col">On its own</th><th scope="col">Without</th><th scope="col">With the ${m.name}</th></tr>
     <tr><td class="l">Commuter forecast error</td><td>±${pc(m.base.C.cv,0)}</td><td>±${pc(m.m.C.cv,0)}</td></tr>
     <tr><td class="l">Trail forecast error</td><td>±${pc(m.base.T.cv,0)}</td><td>±${pc(m.m.T.cv,0)}</td></tr>
     <tr><td class="l"><b>Both together</b></td><td><b>±${pc(m.together.base,1)}</b></td><td><b>±${pc(m.together.mod,1)}</b></td></tr>
     <tr><td class="l">Benchmark profit, Commuter</td><td>${M$(m.bench.C[0])}</td><td>${M$(m.bench.C[1])} <span class="tag2">${d2(dB("C"))}</span></td></tr>
     <tr><td class="l">Benchmark profit, Trail</td><td>${M$(m.bench.T[0])}</td><td>${M$(m.bench.T[1])} <span class="tag2">${d2(dB("T"))}</span></td></tr></table></div>
    <p class="cap">Steadier demand is worth most where demand is least certain: ${d2(dB("T"))} for the Trail against ${d2(dB("C"))} for the Commuter. Customers pay $${num(m.m.C.P-m.base.C.P,0)} more but each bike costs $${num(m.m.C.c-m.base.C.c,0)} more, a net ${mc("C")<0?"loss":"gain"} of $${num(Math.abs(mc("C")),0)} a bike, which the benchmark already counts. The option also multiplies supplier change fees by ${m.fee}, which it does not. The benchmark is the game's design coach: average profit at the best steady rate over many demand outcomes.</p>
    <p class="pl-why"><b>Why it matters:</b> if you can delay a decision until demand is clearer, you carry less risk. Look for choices that keep your options open, and weigh what they cost.</p></section>`;}
  return h;
}
/** Draws the card into #poolD. The details element is built once so it stays open while the player changes options. */
function poolRender(){
  const host=$("#poolD");if(!host)return;
  if(!host.firstChild){
    host.innerHTML=`<details class="card pool" id="poolCard"${POOL.open?" open":""}><summary><b>Pooling</b><span class="sub">Why two bikes are steadier than one</span></summary><div class="pl-body" id="poolBody"></div></details>`;
    const d=host.firstChild;d.addEventListener("toggle",()=>{POOL.open=d.open;if(d.open)poolRender();});
    host.addEventListener("input",e=>{if(e.target&&e.target.id==="plRho"){POOL.rho=+e.target.value;const f=document.activeElement&&document.activeElement.id==="plRho";poolRender();if(f){const r=$("#plRho");if(r)r.focus();}}});
  }
  if(!host.firstChild.open)return;
  $("#poolBody").innerHTML=poolBody();
}
