/* ===== DESIGN-ROOM COMMITTEE ===== */
/** A standard-normal draw that depends only on a text key, so the same key always returns the same number (used so committee estimates stay stable when options are toggled). */
const zHash=key=>normal(mulberry(hashStr(key)));
/** Signed whole-percent format, e.g. +12% or −3% (proper minus sign). */
const pctS=v=>(v>=0?"+":"−")+Math.abs(v*100).toFixed(0)+"%";
/** Two one-line analyst takes per theme [upbeat, cautious], in the same order as THEMES. */
const THEME_TAKES=[
 ["A quiet year is a good year to build on what works.","Quiet markets hide risk. Don't over-commit."],
 ["Riders will pay for range. Energy options should outperform.","Fuel prices can reverse fast. Don't bet the year on it."],
 ["Connected features are driving store traffic.","Tech tastes swing wildly. Expect big misses either way."],
 ["Commuters are trading down to practical bikes, so the base bike holds up.","Premium Trail buyers are postponing. Be careful with expensive options."],
 ["Eco features are winning customers. Recycled materials punch above their weight.","Green demand is real but small. Don't pay a premium for the label."],
 ["Near-shore suppliers look smart this year.","Overseas costs jump. Margins will be thinner than the design room suggests."],
 ["Security features are suddenly a selling point.","News cycles fade. A security feature may not last the season."],
 ["Looks are driving sales. Style options can really pop.","Fashion is fickle. Style options will swing demand both ways."]];
/**
 * The analyst committee's view in the Design room (pure: depends only on the selection and year). Each analyst's estimate of monthly demand =
 * model expectation x (1 + half their habitual bias + noise that grows with the design's uncertainty), so disagreement widens as options add volatility.
 * Also produces per-option lift estimates and an agree / mixed / split level based on how much the analysts differ relative to the expected lift.
 * @returns {{analysts,cons,opts}}
 */
function committee(sel,y){
  const D=calcDesign(sel,y),B=calcDesign([],y),tr=G.world.traits,th=themeOf(y),seed=G.cfg.seed;
  const av=a=>a.reduce((x,v)=>x+v,0)/a.length,sdv=a=>{const m=av(a);return Math.sqrt(av(a.map(v=>(v-m)*(v-m))));};
  // Each analyst: estimate = model expectation x (1 + half their habitual bias + 0.35 x noise multiplier x design cv x z).
  // z is a hash-seeded draw that depends on year, analyst and bike only, so estimates move smoothly when options are toggled.
  const analysts=ANALYSTS.map((name,j)=>{const t=tr[j],est={},base={};
    KEYS.forEach(k=>{const z=zHash(`${seed}|dc|${y}|${j}|${k}`);base[k]=B[k].mu*(1+0.5*t.b+0.35*t.nm*B[k].cv*z);est[k]=D[k].mu*(1+0.5*t.b+0.35*t.nm*D[k].cv*z);});
    return {name,est,base};});
  const cons={};KEYS.forEach(k=>{const e=analysts.map(a=>a.est[k]),b=analysts.map(a=>a.base[k]);cons[k]={est:av(e),base:av(b),sdEst:sdv(e),sdBase:sdv(b)};});
  // Option-by-option read: each analyst's estimate of this year's lift for every menu option. The disagreement level compares the analysts' spread with the
  // expected lift (agree under 0.30, mixed under 0.50, split above).
  const opts=G.menu.map(i=>{const o=OPTS[i],s=streakOf(i,y),fade=Math.max(MEM.floor,1-MEM.fade*s),mk=(th.mult&&th.mult[o.tag])||1;
    const per=KEYS.map((k,ki)=>{const l=o.dem[ki]*fade*mk,vals=tr.map((t,j)=>l*(1+2*t.b+t.nm*(0.15+4*o.cv)*zHash(`${seed}|do|${y}|${i}|${j}|${k}`)));
      const m=av(vals);return {k,l,mean:m,lo:Math.min(...vals),hi:Math.max(...vals),rel:sdv(vals)/Math.max(0.01,Math.abs(l))};});
    const rel=av(per.map(p=>p.rel)),level=rel<0.30?"agree":rel<0.50?"mixed":"split";
    return {i,per,rel,level,split:level==="split"};});
  return {analysts,cons,opts};
}
/**
 * Draws the two analyst dot plots in the committee card: top row = analysts without options, bottom row = with the current picks, on a fixed scale so
 * the shift and widening are visible. Also draws the model expectation lines and consensus ticks.
 */
function drawCommittee(C,sel,y){
  const Bm=calcDesign([],y),Dm=calcDesign(sel,y);
  [["C","#dcC"],["T","#dcT"]].forEach(([k,id],n)=>{
    const host=$(id);if(!host)return;
    const base=C.analysts.map(a=>a.base[k]),now=C.analysts.map(a=>a.est[k]),B=Bm[k].mu,D=Dm[k].mu;
    const lo=0.6*B,hi=Math.max(1.9*B,Math.max(...now)*1.06),yb=0.74,yn=0.30;
    plot(host,{x:[lo,hi],y:[0,1],noY:true,h:n===0?170:210,xLabel:`${NAME[k]} demand (k/month)`,aria:`Analyst estimates for ${NAME[k]}, without options and with your picks`,
      series:[
        {type:"line",pts:[[Math.min(...base),yb],[Math.max(...base),yb]],color:"var(--grid)",w:12},
        {type:"line",pts:[[Math.min(...now),yn],[Math.max(...now),yn]],color:"var(--grid)",w:12},
        {type:"vline",pts:[[B,0.05],[B,0.95]],color:"var(--muted)",dash:"5 4",w:1.5},
        {type:"vline",pts:[[D,0.05],[D,0.95]],color:"var(--blue)",dash:"5 4",w:2},
        {type:"vline",pts:[[C.cons[k].base,yb-0.12],[C.cons[k].base,yb+0.12]],color:"var(--teal)",w:3},
        {type:"vline",pts:[[C.cons[k].est,yn-0.12],[C.cons[k].est,yn+0.12]],color:"var(--teal)",w:3},
        {type:"dot",pts:base.map(v=>[v,yb]),color:"var(--muted)",r:6},
        {type:"dot",pts:now.map(v=>[v,yn]),color:sel.length?"var(--blue)":"var(--muted)",r:6}],
      labels:[{x:lo,y:yb,text:"Without options",anchor:"start",dx:2,dy:-18,color:"var(--muted)"},{x:lo,y:yn,text:"With your picks",anchor:"start",dx:2,dy:-18,color:sel.length?"var(--blue)":"var(--muted)"}],
      legend:n===1?[{color:"var(--muted)",text:"Analysts, no options"},{color:"var(--blue)",text:"Analysts, your picks"},{color:"var(--teal)",text:"Consensus"},{color:"var(--muted)",dash:1,text:"Design model, no options"},{color:"var(--blue)",dash:1,text:"Design model, your picks"}]:[]});
  });
}
/**
 * HTML for the committee card: upbeat and cautious analyst quotes, the plot containers and summary, the analyst-by-analyst estimate table
 * and the option-by-option read.
 */
function committeeHTML(C,sel,y){
  const tr=G.world.traits,tk=THEME_TAKES[G.world.themes[y]];let bu=0,be=0;
  tr.forEach((t,j)=>{if(t.b>tr[bu].b)bu=j;if(t.b<tr[be].b)be=j;});
  const f=v=>num(v,1);
  const rows=C.analysts.map(a=>`<tr><td class="l">${a.name}</td><td>${f(a.base.C)}</td><td>${f(a.est.C)}</td><td>${f(a.base.T)}</td><td>${f(a.est.T)}</td></tr>`).join("");
  const orows=C.opts.map(o=>`<tr><td class="l">${OPTS[o.i].n}${sel.includes(o.i)?' <span class="pill g">picked</span>':""}</td><td>${pctS(o.per[0].mean)} <span class="tag2">${pctS(o.per[0].lo)} to ${pctS(o.per[0].hi)}</span></td><td>${pctS(o.per[1].mean)} <span class="tag2">${pctS(o.per[1].lo)} to ${pctS(o.per[1].hi)}</span></td><td class="l"><span class="pill ${o.level==="agree"?"g":o.level==="mixed"?"a":"r"}">${o.level}</span></td></tr>`).join("");
  return `<h3>Analyst committee</h3><p class="cap">The same six analysts you will meet in the forecasting room, giving their read before you commit. Their habits carry over: an upbeat analyst here is upbeat there. Where they disagree, the market is harder to read.</p>
    <div class="quotes"><p class="pf-qp">${peopleAvatar(peopleId(ANALYSTS[bu]),"smile",60)}<span class="pf-qt"><b>${ANALYSTS[bu]}</b> <span class="tag2">most upbeat</span><br>“${tk[0]}”</span></p><p class="pf-qp">${peopleAvatar(peopleId(ANALYSTS[be]),"concern",60)}<span class="pf-qt"><b>${ANALYSTS[be]}</b> <span class="tag2">most cautious</span><br>“${tk[1]}”</span></p></div>
    <div class="cgrid"><section class="csec"><h4 class="sub4">Where the analysts put demand</h4>
    <p class="tag2">Each dot is one analyst. The top row is the market without options; the bottom row is with your picks, on the same scale. As you add options, watch the dots shift right (more demand) and spread out (more uncertainty).</p>
    <div class="plot" id="dcC"></div><div class="plot" id="dcT"></div>
    <p class="note" id="dcNote" style="margin-top:6px">${KEYS.map(k=>{const cs=C.cons[k],dm=cs.base>0?cs.est/cs.base-1:0;return `<b>${NAME[k]}:</b> consensus ${f(cs.est)}k with your picks against ${f(cs.base)}k without (${pctS(dm)}); spread ${f(cs.sdEst)}k against ${f(cs.sdBase)}k.`;}).join("<br>")}</p></section><section class="csec">
    <h4 class="sub4">Estimated monthly demand (thousand)</h4><p class="tag2">Without options, and with your current picks.</p>
    <div class="scroll"><table class="tbl"><tr><th class="l">Analyst</th><th>Commuter: base</th><th>Commuter: now</th><th>Trail: base</th><th>Trail: now</th></tr>${rows}
      <tr class="gmrow"><td class="l">Consensus</td><td>${f(C.cons.C.base)}</td><td>${f(C.cons.C.est)}</td><td>${f(C.cons.T.base)}</td><td>${f(C.cons.T.est)}</td></tr>
      <tr><td class="l">Spread (std. dev.)</td><td>${f(C.cons.C.sdBase)}</td><td>${f(C.cons.C.sdEst)}</td><td>${f(C.cons.T.sdBase)}</td><td>${f(C.cons.T.sdEst)}</td></tr></table></div></section><section class="csec">
    <h4 class="sub4">Their read on each option this year</h4><p class="tag2">The demand lift each option would add. The range runs from the lowest to the highest analyst.</p>
    <div class="scroll"><table class="tbl"><tr><th class="l">Option</th><th>Commuter<span class="model">Parkway</span></th><th>Trail<span class="model">Canton</span></th><th>Analysts</th></tr>${orows}</table></div></section></div>`;
}

