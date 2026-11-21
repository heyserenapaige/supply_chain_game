/* ===== CARRY-OVER: lessons and analyst track record ===== */
/**
 * HTML for the "Lessons from year N" card at the top of the Design room from year 2: one-line recap, the formal-warning banner if relevant,
 * up to three findings (advice only at Coach or Planner level) and last year's strategy note. Empty in year 1.
 */
function lessonsHTML(y){
  const Rp=G.results[y-1];if(!Rp)return "";
  const items=takeaways([Rp]).filter(x=>!x.kind).slice(0,3),adv=G.cfg.help>=1;
  return `<h3>Lessons from year ${y}</h3><p class="cap">Year ${y} ended at ${M$(Rp.profit)}: ${pc(Rp.ratio,0)} of the hindsight potential and ${Rp.votes} of 5 board votes. Here is what your numbers say.</p>
    ${(G.cfg.fire!==false&&G.results.some(r=>r.failed))?`<div class="news bad" style="margin-bottom:8px"><b>Board standing: formal warning.</b> One more failed review ends your tenure. A review fails when profit is under 40% of the hindsight potential, or you lose money.</div>`:""}
    <div class="tks">${items.map(x=>`<div class="tk t-${x.tone}"><b>${x.title}</b><p>${x.what}</p>${adv?`<p class="try"><b>${x.lab||"Try next time"}:</b> ${x.tip}</p>`:""}</div>`).join("")}</div>
    ${G.note[y-1]?`<p class="tag2" style="margin-top:8px">Your plan last year: ${esc(G.note[y-1])}</p>`:""}`;
}
/**
 * How each information source has done against actual average demand in the closed years: the six analysts, the consensus, the design expectation,
 * the player's own forecast and the market study. bias = average of (estimate / actual - 1); miss = average absolute gap. From year 2 also builds
 * the bias-adjusted consensus (each analyst's current estimate divided by one plus their own bias so far).
 * @returns {object|null} null in year 1.
 */
function trackRecord(){
  const rs=G.results;if(!rs.length||!rs[0].an)return null;
  const acc=f=>{let s=0,sa=0,n=0;rs.forEach(r=>KEYS.forEach(k=>{const a=r.meanDem[k];if(!(a>0))return;const e=f(r,k);if(e==null)return;const d=e/a-1;s+=d;sa+=Math.abs(d);n++;}));return n?{bias:s/n,miss:sa/n,n}:null;};
  // Per source: bias = mean of (estimate / actual - 1), miss = mean absolute gap, n = number of bike-years.
  const analysts=ANALYSTS.map((nm,i)=>Object.assign({name:nm},acc((r,k)=>r.an[k][i])));
  const T={years:rs.length,analysts,consensus:acc((r,k)=>r.consensus[k]),design:acc((r,k)=>r.D[k].mu),you:acc((r,k)=>r.fc[k]),study:acc((r,k)=>r.ins?r.ins.est[k]:null),adj:null};
  if(G.an&&analysts.every(a=>a.n))T.adj={C:+(G.an.C.reduce((s,v,i)=>s+v/(1+analysts[i].bias),0)/6).toFixed(1),T:+(G.an.T.reduce((s,v,i)=>s+v/(1+analysts[i].bias),0)/6).toFixed(1)};
  return T;
}
/**
 * Renders the track-record table in the Forecasting room. Coach adds notes; Planner adds the bias-adjusted consensus and a button to use it.
 */
function renderTrack(){
  const host=$("#track");if(!host)return;const T=trackRecord();
  if(!T){host.innerHTML="";return;}
  const f=v=>v?pc(v.miss,1):"n/a",b=v=>v?((v.bias>=0?"+":"−")+Math.abs(v.bias*100).toFixed(1)+"%"):"n/a",adv=G.cfg.help>=1;
  const best=T.analysts.reduce((a,x)=>x.miss<a.miss?x:a,T.analysts[0]),opt=T.analysts.reduce((a,x)=>x.bias>a.bias?x:a,T.analysts[0]),pes=T.analysts.reduce((a,x)=>x.bias<a.bias?x:a,T.analysts[0]);
  const tag=a=>adv?(a===best?' <span class="pill g">closest so far</span>':"")+(a===opt&&a.bias>0.02?' <span class="pill a">most optimistic</span>':"")+(a===pes&&a.bias<-0.02?' <span class="pill a">most cautious</span>':""):"";
  const row=(l,v,x)=>`<tr><td class="l">${l}${x||""}</td><td>${f(v)}</td><td>${b(v)}</td></tr>`;
  let note="";
  if(adv){const c=T.consensus;note=`Over ${T.years} year${T.years>1?"s":""}, the consensus has run ${Math.abs(c.bias*100).toFixed(1)}% ${c.bias>=0?"high":"low"}, and your own forecasts ${Math.abs(T.you.bias*100).toFixed(1)}% ${T.you.bias>=0?"high":"low"}. Individual habits show up faster than luck: an analyst who is high year after year is telling you something. With only ${T.years} year${T.years>1?"s":""} of data, treat small gaps as noise.`;}
  if(G.cfg.help>=2&&T.adj)note+=` <b>Bias-adjusted consensus for this year:</b> Commuter ${num(T.adj.C,1)}k, Trail ${num(T.adj.T,1)}k (plain consensus ${num(G.cons.C,1)}k and ${num(G.cons.T,1)}k). Each analyst's estimate is divided by one plus their average bias so far.`;
  host.innerHTML=`<div class="card"><h3>Track record so far</h3><p class="cap">How each source has done against actual average demand in your earlier years. Miss is the average gap; bias shows whether the source runs high (+) or low (−).</p>
    <table class="tbl"><tr><th class="l">Source</th><th>Average miss</th><th>Bias</th></tr>
    ${row("Design room expectation",T.design)}${T.analysts.map(a=>row(a.name,a,tag(a))).join("")}${row("<b>Analyst consensus</b>",T.consensus)}${row("<b>Your forecast</b>",T.you)}${T.study?row("Market study",T.study):""}</table>
    ${note?`<p class="note" style="margin-top:10px">${note}</p>`:""}
    ${G.cfg.help>=2&&T.adj?`<div class="actions"><button class="btn" id="useAdj" type="button">Use the bias-adjusted consensus as my forecast</button></div>`:""}</div>`;
  const u=$("#useAdj");if(u)u.addEventListener("click",()=>{KEYS.forEach(k=>G.fc[k]=T.adj[k]);fcRefresh();});
}

