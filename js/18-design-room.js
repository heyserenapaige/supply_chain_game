/* ===== DESIGN ===== */
/**
 * Renders the Design room: market report, last-year lessons, option cards, the "what your choices do" table and callouts, the analyst committee,
 * coach/planner cards and a strategy note. Checkbox changes call updDesign. The Lock button fixes the year's hidden truth (see the comment
 * inside), then moves on to forecasting.
 */
function rDesign(){
  CT=[];
  const y=G.y;
  view.innerHTML=`<div class="room"><h2>Year ${y+1} · Design room</h2>
    <p class="lead">This year's menu has ${G.menu.length} options. Pick up to ${MAXOPT} for both bikes. Each lifts demand and price, adds cost and usually makes demand harder to predict. The cards show advertised lifts; the table on the right shows what to expect this year after market, novelty and overlap effects, and the analyst committee gives its own read beside it. Some options carry a trait (bulky, compact or quality risk), shown under the chips.</p>
    <div class="card" id="lessons" hidden></div>
    <div class="card" id="mkt"></div>
    <div class="split"><div class="opts" id="opts"></div>
      <div><div class="card"><h3>What your choices do</h3><p class="cap">Prices and costs are per bike; demand is thousands per month in season (April to September).</p>
        <table class="tbl" id="dsum"></table><div id="dchips" class="chips" style="margin-top:10px"></div><div class="callouts" id="deff"></div></div>
        <div class="card" style="margin-top:14px" id="comm"></div>
        <div class="card" style="margin-top:14px" id="coachD" hidden></div> <div id="implD"></div><div id="poolD"></div>
        <div class="card" style="margin-top:14px"><h3>Your strategy (optional)</h3><p class="cap">One line on why. You will see it again at the end.</p>
        <textarea id="note" aria-label="Your strategy note" maxlength="240" placeholder="e.g. Chase margin on the Trail, keep the Commuter simple."></textarea></div>
        <div class="actions"><button class="btn go" id="lockD" type="button">Lock design and go to forecasting</button></div></div></div><div id="helpD" class="room-help"></div></div>`;
  const host=$("#opts");$("#mkt").innerHTML=mktHTML(y);{const L=lessonsHTML(y);$("#lessons").hidden=!L;$("#lessons").innerHTML=L;}
  G.menu.forEach(i=>{
    const o=OPTS[i],lb=document.createElement("label");lb.className="opt";lb.id="op"+i;
    lb.innerHTML=`<input type="checkbox" id="oc${i}"><div><div class="n">${o.n}</div><div class="d">${o.d}</div><div class="chips">${optChips(o,i)}</div>${traitLine(o)}</div>`;
    host.appendChild(lb);
    $("#oc"+i).addEventListener("change",e=>{
      const s=new Set(G.opts);if(e.target.checked)s.add(i);else s.delete(i);G.opts=[...s];updDesign();});
  });
  $("#note").value=G.note[y]||"";$("#note").addEventListener("input",e=>{G.note[y]=e.target.value;saveGame();});
  $("#lockD").addEventListener("click",lockDesign);
  updDesign();
}
/**
 * Rebuilds the parts of a locked year that are derived rather than saved: this year's supplier terms and cheapest unit cost
 * (applyYearSuppliers) and the hidden true demand level G.L. Used when the design is locked and when a saved game is restored,
 * so the player's save never contains the true demand.
 */
function rebuildYearDerived(){applyYearSuppliers(G.opts,G.y);G.L=realized(G.D,W());}
/**
 * LOCK DESIGN. Fixes the year's design and hidden truth, then moves to the Forecasting room.
 *   G.L = true demand level; each analyst's estimate = truth x (1 + shared consensus bias + own habitual bias + 7% error common to all analysts + own noise);
 *   cons = their average; sig = dealer pre-order signal (truth with 6% noise); the starting forecast is the consensus.
 * Called by the Lock button in the Design room.
 */
function lockDesign(){
  const y=G.y;
  G.optHist[y]=G.opts.slice();G.D=calcDesign(G.opts,y);rebuildYearDerived();
  const an={C:[],T:[]};
  KEYS.forEach(k=>{for(let i=0;i<6;i++)an[k].push(Math.round(G.L[k]*(1+G.world.bias+G.world.traits[i].b+0.07*W().common[k]+SD_EST[k]*G.world.traits[i].nm*W().an[k][i])*10)/10);});
  G.an=an;G.cons={C:+(an.C.reduce((a,b)=>a+b,0)/6).toFixed(1),T:+(an.T.reduce((a,b)=>a+b,0)/6).toFixed(1)};
  G.sig={C:G.L.C*(1+0.06*W().sig.C),T:G.L.T*(1+0.06*W().sig.T)};
  G.fc={C:G.cons.C,T:G.cons.T};G.phase="forecast";render();
}
/**
 * Redraws everything that depends on the current option selection: card states (selected, disabled once MAXOPT are chosen), per-card
 * committee chips, the summary table compared with the no-options baseline, effect callouts, chips, the committee card and plots, and the help cards.
 * Runs on every checkbox change.
 */
function updDesign(){
  saveGame();helpDesign();
  const y=G.y,D=calcDesign(G.opts,y),B=calcDesign([],y);
  const th=themeOf(y),COM=committee(G.opts,y);
  G.menu.forEach(i=>{const o=OPTS[i],sel=G.opts.includes(i),dis=!sel&&G.opts.length>=MAXOPT;$("#op"+i).className="opt"+(sel?" sel":"")+(dis?" dis":"");$("#oc"+i).checked=sel;$("#oc"+i).disabled=dis;
    const st=streakOf(i,y),mk=(th.mult&&th.mult[o.tag])||1;let ex="";
    if(st>0)ex+=`<span class="chip a">Used ${st} year${st>1?"s":""} running: demand lift ×${Math.max(MEM.floor,1-MEM.fade*st).toFixed(2)}, cost −$${Math.min(MEM.learnMax,MEM.learn*st)}, less uncertainty</span>`;
    if(mk>1)ex+='<span class="chip g">Market tailwind</span>';else if(mk<1)ex+='<span class="chip r">Market headwind</span>';
    if(th.cv&&th.cv[o.tag])ex+='<span class="chip r">More volatile this year</span>';
    {const co=COM.opts.find(x=>x.i===i);const gap=co.per.map((p,ki)=>(p.l>0.02&&Math.abs(p.mean/p.l-1)>0.25)?`${NAME[KEYS[ki]]} ${p.mean>p.l?"above":"below"} advertised`:null).filter(Boolean).join(", ");
      ex+=`<span class="chip c">Committee read: Commuter ${pctS(co.per[0].mean)} · Trail ${pctS(co.per[1].mean)}</span><span class="chip ${co.level==="agree"?"g":co.level==="mixed"?"a":"r"}">Analysts ${co.level}</span>${gap?`<span class="chip a">${gap}</span>`:""}`;}
    $("#sx"+i).innerHTML=ex;});
  $("#comm").innerHTML=committeeHTML(COM,G.opts,y);drawCommittee(COM,G.opts,y);implRender();poolRender();
  const mp=supplyFor(G.opts,y).minPrem,mpB=supplyFor([],y).minPrem;
  const row=(l,f)=>`<tr><td class="l">${l}</td><td>${f("C")}</td><td>${f("T")}</td></tr>`;
  const w=(a,b,fm)=>fm(a)+(Math.abs(a-b)>1e-9?` <span class="tag2">(base ${fm(b)})</span>`:"");
  // Director Track: leftovers clear at a price that falls with the size of the pile (62% of list price for a small pile, 32% for a big one), less with a salvage option
  const clearTxt=k=>{const a=clearRange(k,D),b=clearRange(k,B),f=r=>"$"+num(r.hi)+" falling to $"+num(r.lo);return f(a)+((Math.abs(a.hi-b.hi)>1e-9||Math.abs(a.lo-b.lo)>1e-9)?` <span class="tag2">(base ${f(b)})</span>`:"");};
  $("#dsum").innerHTML=`<tr><th class="l"></th><th>Commuter<span class="model">Parkway</span></th><th>Trail<span class="model">Canton</span></th></tr>`+
   row("Price",k=>w(D[k].Pl,B[k].Pl,v=>"$"+num(v)))+row("Unit cost, cheapest available supplier",k=>w(D[k].c+mp,B[k].c+mpB,v=>"$"+num(v)))+
   row("Margin per bike"+(KEYS.some(k=>D[k].ret>0)?" (after returns)":""),k=>w(D[k].P-D[k].c-mp,B[k].P-B[k].c-mpB,v=>"$"+num(v)))+row(G.act?"Clearance price for leftovers (falls as the pile grows)":"Clearance price for leftovers",G.act?clearTxt:k=>w(D[k].M,B[k].M,v=>"$"+num(v)))+(KEYS.some(k=>D[k].ret>0)?row("Returns and warranty per bike sold",k=>w(D[k].ret,B[k].ret,v=>"$"+num(v))):"")+(Math.abs(D.C.hm-1)>0.001?row("Holding cost per bike per month",k=>w(D[k].h,B[k].h,v=>"$"+num(v,2))):"")+
   row("Expected demand (k/month)",k=>w(D[k].mu,B[k].mu,v=>num(v,1)))+row("Typical forecast error",k=>w(D[k].cv,B[k].cv,v=>"±"+pc(v,0)));
  $("#dchips").innerHTML=`<span class="chip">${G.opts.length} of ${MAXOPT} options</span><span class="chip">Season demand: ${num(D.C.mu*6)}k Commuter, ${num(D.T.mu*6)}k Trail</span>`;
  $("#deff").innerHTML=effectLines(G.opts,y).map(x=>`<div class="callout c-${x.t}"><b>${x.t==="bad"?"⚠ ":x.t==="warn"?"▲ ":"✓ "}${x.k}:</b> ${x.x}</div>`).join("");
  const cd=$("#coachD");cd.hidden=!(G.cfg.help>=1);
  if((G.cfg.help>=1)){
    const a=benchD(D,G.opts,y),b=benchD(B,[],y);
    const pa=a[0].profit+a[1].profit,pb=b[0].profit+b[1].profit,cr=k=>critRatio(k,D,mp);
    cd.innerHTML=`<div class="coach">${peopleCoach(`<b>Coach.</b> Rough benchmark profit if you could supply a steady rate at the cheapest cost: <b>${M$(pa)}</b> with these options vs <b>${M$(pb)}</b> with none (${pa>=pb?"+":"−"}${M$(Math.abs(pa-pb))}). Critical ratios: Commuter ${pc(cr("C"))}, Trail ${pc(cr("T"))}. Above 50% means supply a bit more than demand; below means a bit less.`)}</div>`;}
}

