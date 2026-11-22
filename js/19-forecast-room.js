/* ===== FORECAST ===== */
/**
 * Renders the Forecasting room: analyst dot plots per bike, the two forecast controls, the market-study card, the analyst track record and
 * the help cards. Its Lock button stores the graded forecast (G.fc0) and moves on to production.
 */
function rForecast(){
  CT=[];const D=G.D;
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(v=>(v-m)*(v-m))));};
  view.innerHTML=`<div class="room"><h2>Year ${G.y+1} · Forecasting room</h2>
    <p class="lead">Six analysts have estimated monthly demand for the season. Enter your own forecast for each bike. It does not change production, but the board grades it and you will lean on it in the next room.</p>
    <div class="split"><div><div class="card"><h3>Analyst estimates (thousand per month)</h3>
      <table class="tbl" id="an"></table>
      <p class="note" style="margin-top:10px">Design room expectation: Commuter <b>${num(D.C.mu,1)}k</b>, Trail <b>${num(D.T.mu,1)}k</b>, each with a typical error of about ±${pc(D.C.cv,0)} and ±${pc(D.T.cv,0)}. Analysts agree with each other more than they agree with reality.</p>
      <div id="coachF" class="coach" style="margin-top:10px" hidden></div></div><div id="track" style="margin-top:14px"></div></div>
      <div><div class="card"><h3>Your forecast</h3><div id="fcc"></div>
      <div class="plot" id="gF1" style="margin-top:6px"></div><div class="plot" id="gF2"></div></div>
      <div id="insF" style="margin-top:14px"></div><div class="actions"><button class="btn go" id="lockF" type="button">Lock forecast and go to production</button></div></div></div><div id="helpF" class="room-help"></div></div>`;
  let h=`<tr><th class="l">Analyst</th><th>Commuter<span class="model">Parkway</span></th><th>Trail<span class="model">Canton</span></th></tr>`;
  ANALYSTS.forEach((n,i)=>{h+=`<tr><td class="l"><span class="pf-nm">${peopleAvatar(peopleId(n),"neutral",34)}${n}</span></td><td>${num(G.an.C[i],1)}</td><td>${num(G.an.T[i],1)}</td></tr>`;});
  h+=`<tr><td class="l"><b>Consensus (average)</b></td><td><b>${num(G.cons.C,1)}</b></td><td><b>${num(G.cons.T,1)}</b></td></tr><tr><td class="l">Spread between analysts</td><td>${num(sd(G.an.C),1)}</td><td>${num(sd(G.an.T),1)}</td></tr>`;
  $("#an").innerHTML=h;
  KEYS.forEach(k=>ctl($("#fcc"),{label:`${NAME[k]} forecast (k/month)`,min:5,max:Math.round(D[k].mu*2),step:0.5,get:()=>G.fc[k],set:v=>G.fc[k]=v,after:fcRefresh}));
  // LOCK FORECAST. fc0 is the forecast the board grades. G.fc stays editable as the player's planning forecast.
  $("#lockF").addEventListener("click",()=>{logEv("forecast",{C:G.fc.C,T:G.fc.T,consC:G.cons.C,consT:G.cons.T});G.fc0={C:G.fc.C,T:G.fc.T};G.phase="production";render();});
  renderInsF();renderTrack();
  buildHelpF();
  fcRefresh();
}
/**
 * Redraws the two forecast dot plots (analysts, consensus, design expectation, your forecast) and the coach note after any change to the forecast.
 */
function fcRefresh(){
  saveGame();syncAll();const D=G.D;
  [["C","#gF1"],["T","#gF2"]].forEach(([k,id])=>{
    const lo=Math.min(...G.an[k],G.fc[k],D[k].mu)*0.8,hi=Math.max(...G.an[k],G.fc[k],D[k].mu)*1.2;
    plot($(id),{x:[lo,hi],y:[0,1],noY:true,h:120,xLabel:`${NAME[k]} demand (k/month)`,aria:`Analyst estimates for ${NAME[k]}`,
      series:[{type:"dot",pts:G.an[k].map(v=>[v,0.5]),color:"var(--muted)",r:6},
        {type:"vline",pts:[[G.cons[k],0.05],[G.cons[k],0.95]],color:"var(--teal)",w:2.5},
        {type:"vline",pts:[[D[k].mu,0.05],[D[k].mu,0.95]],color:"var(--blue)",dash:"5 4",w:2},
        {type:"vline",pts:[[G.fc[k],0],[G.fc[k],1]],color:"var(--amber)",w:3}],
      legend:[{color:"var(--muted)",text:"Analysts"},{color:"var(--teal)",text:"Consensus"},{color:"var(--blue)",dash:1,text:"Design expectation"},{color:"var(--amber)",text:"Your forecast"}]});});
  const cf=$("#coachF");cf.hidden=!(G.cfg.help>=1);
  if((G.cfg.help>=1))cf.innerHTML=peopleCoach(`<b>Coach.</b> The spread between analysts shows only their individual disagreement. They also share blind spots, so the true error is bigger. The consensus is usually much closer to reality than the design room expectation, though it tends to run a few percent high. A big gap between the two is worth a second look at the market report and the analysts\' track record.`);
}

