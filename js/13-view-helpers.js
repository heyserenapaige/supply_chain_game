/* ===== view helpers ===== */
/**
 * Updates the header: highlights the four-step progress bar for the current phase, shows the running score tiles (year, profit so far,
 * board votes, board standing) and keeps the help-level selector in sync. Called by render().
 */
function setSteps(){
  const order=["design","forecast","production","board"],p=G.phase,on=order.indexOf(p);
  $("#steps").hidden=on<0;
  order.forEach((s,i)=>{const el=$("#s_"+s);el.className=i===on?"on":i<on?"done":"";});
  const sc=$("#score");sc.hidden=!G.results;
  if(G.results&&G.phase!=="start"){const t=totals();
    sc.hidden=false;sc.innerHTML=`<div>Year<b>${Math.min(G.y+1,4)} of 4</b></div><div>Profit so far<b>${M$(t.profit)}</b></div><div>Board votes<b>${t.stars}</b></div>${G.cfg.fire===false?"":`<div>Board standing<b>${G.results.some(r=>r.failed)?"On warning":"Good"}</b></div>`}<div>Seed<b>${esc(G.cfg.seed)}</b></div>`;}
  else sc.hidden=true;
  const hb=$("#helpbox");hb.hidden=!["design","forecast","production","board"].includes(G.phase);
  if(!hb.hidden)$("#helpSel").value=G.cfg.help;
}
/**
 * The screen router. Records the help level in use, refreshes the header, calls the renderer for G.phase
 * (start, design, forecast, production, board, final) and scrolls to the top. Every room redraws itself from G, so state changes
 * followed by render() is the standard pattern.
 */
function render(){trackHelp();setSteps();$("#toMenu").hidden=G.phase==="start";({start:rStart,design:rDesign,forecast:rForecast,production:rProduction,board:rBoard,final:rFinal})[G.phase]();saveGame();window.scrollTo({top:0});}
/**
 * Builds one labelled control (a number box plus a slider, kept in sync) inside host and registers a "sync" callback in CT.
 * @param {{label,min,max,minFn,maxFn,step,get,set,after}} c - get/set read and write the underlying state; minFn/maxFn give dynamic limits;
 * after runs after a change (usually a refresh).
 * @returns {function} the sync callback.
 */
function ctl(host,c){
  const id="v"+(uid++),row=document.createElement("div");row.className="row";
  row.innerHTML=`<label for="${id}">${c.label}</label><input class="num" id="${id}n" type="number" step="${c.step}" inputmode="decimal" aria-label="${esc(c.label)} value"><input id="${id}" type="range" step="${c.step}">`;
  host.appendChild(row);
  const rg=$("#"+id,row),nm=$("#"+id+"n",row),dec=(String(c.step).split(".")[1]||"").length;
  const sync=()=>{const hi=c.maxFn?c.maxFn():c.max,lo=c.minFn?c.minFn():c.min;rg.min=lo;rg.max=hi;nm.min=lo;nm.max=hi;rg.value=c.get();if(document.activeElement!==nm)nm.value=(+c.get()).toFixed(dec);};
  const set=v=>{c.set(v);if(c.after)c.after();};
  rg.addEventListener("input",()=>set(+rg.value));
  // Typed values are clamped to the same limits as the slider (typing bypasses the slider's own min/max), then the box shows the value actually in force.
  nm.addEventListener("change",()=>{
    const v=parseFloat(nm.value),hi=c.maxFn?c.maxFn():c.max,lo=c.minFn?c.minFn():c.min;
    if(isFinite(v))set(+cl(v,lo,hi).toFixed(dec));
    sync();nm.value=(+c.get()).toFixed(dec);
  });
  CT.push(sync);sync();return sync;
}
/** Refresh every registered slider/select from state. */
const syncAll=()=>CT.forEach(f=>f());
/**
 * HTML for an n-out-of-5 star rating (filled stars, then faded ones).
 */
function stars(n){return "★".repeat(n)+`<i>${"★".repeat(5-n)}</i>`;}

