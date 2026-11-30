/* ===== BOARD ===== */
/**
 * Renders the Board room for the year just closed: review banner (warning or dismissal), profit hero, the five member cards with stars and
 * comments, the profit waterfall, what really happened, the market-study verdict, the hindsight lab (Planner) and the next-year or final-results button.
 */
function rBoard(){
  const R=G.results[G.results.length-1],last=G.y===3||R.fired;
  const fmt=M$;
  const leaks=[["Margin lost to stockouts",R.lostMargin,"var(--brick)"],["Loss on leftover bikes",R.over,"var(--amber)"],["Holding cost",R.hold,"var(--amber)"],["Speed premiums and tariffs",R.prem,"var(--amber)"],[R.run!=null?"Sign-up, change and setup costs":"Sign-up and change fees",R.setup+R.fees,"var(--amber)"]];
  if(R.research>0)leaks.push(["Market research",R.research,"var(--amber)"]);
  if(R.promo>0)leaks.push(["Dealer promotion",R.promo,"var(--amber)"]);
  if(R.hedge>0)leaks.push(["Freight rate lock fee",R.hedge,"var(--amber)"]);
  if(R.contr>0.5)leaks.push(["Supplier contract costs (fees, lost deposits, shortfalls)",R.contr,"var(--amber)"]);
  if(R.rebate>0.5)leaks.push(["Take-or-pay volume rebate",-R.rebate,"var(--teal)"]);
  if(R.shockAdj>0.5)leaks.push(["Freight surcharge already priced into the benchmark",-R.shockAdj,"var(--teal)"]);
  if(Math.abs(R.upl||0)>0.5)leaks.unshift(R.upl>0?["Margin on demand your price cuts created",-R.upl,"var(--teal)"]:["Margin lost to demand your price rises removed",-R.upl,"var(--amber)"]);
  if(Math.abs(R.conc)>0.5)leaks.push([R.conc>0?"Price cuts (sales and price moves)":"Price gains (price rises)",R.conc,R.conc>0?"var(--amber)":"var(--teal)"]);
  const wf=[["Perfect hindsight profit",R.perfect,"var(--muted)",0]].concat(leaks.map(l=>[l[0],l[1],l[2],1])).concat([["Your profit",R.profit,"var(--blue)",2]]);
  const ev=R.ev?({viral:"A viral review lifted Trail demand",discount:"A competitor discount hurt Commuter demand",strike:"A port strike delayed overseas deliveries"})[R.ev.type]+` (from ${FULL[R.ev.t0]}).`:(R.shockInfo?`Ocean freight rates spiked from ${FULL[R.shockInfo.t0]}: bikes from overseas suppliers carried about $${R.shockInfo.S} each more.`:"No special events this year.");
  view.innerHTML=`<div class="room"><h2>Year ${R.y+1} · Board room</h2>
    ${reviewBanner(R)}
    ${badgeStrip(R)}
    <div class="card hero one"><div><div class="lbl">Profit this year</div><div class="big">${fmt(R.profit)}</div>
      <div class="delta">${R.cross?`The board scored the ${KEYS.filter(k=>!PROD[k].policy).map(k=>NAME[k]).join(" and the ")} alone: ${fmt(R.profitB)}, ${pc(R.ratio)} of the ${fmt(R.perfectB)} that perfect hindsight would have earned on them (the ${NAME[R.cross.k]}\u2019s ${fmt(R.cross.profit)} is in the profit above but not in the board\u2019s rating)`:`${pc(R.ratio)} of the ${fmt(R.perfect)} that perfect hindsight would have earned`} · gross margin ${pc(R.rev>0?R.profit/R.rev:0,1)} of revenue · <b>${R.votes} of 5</b> board votes of confidence${R.starCap<5?` · every rating capped at ${R.starCap} star${R.starCap>1?"s":""} by weak profit`:""}</div></div></div>
    <div class="members pf-conv">${BOARD.map((b,i)=>`<div class="mem">${peopleAvatar(peopleId(b.who),peopleMood(R.stars[i]))}<div class="pf-bub"><div class="pf-bh"><div class="who">${b.who}</div><div class="role">${b.role}</div><div class="stars" aria-label="${R.stars[i]} of 5 stars">${stars(R.stars[i])}</div></div><p>${memberComment(i,R)}</p></div></div>`).join("")}</div>
    ${R.cross?polBoardHTML(R):""}
    ${decisionsHTML(R)}
    <div class="split"><div class="card"><h3>Where the profit went</h3><p class="cap">Starts from what a manager who knew demand perfectly would have made, then subtracts each leak. Each bar starts where the last one ended.</p>
      ${waterfallHTML(wf,fmt,{value:R.bestFixed,label:"Best fixed plan"})}</div>
    <div class="card"><h3>What really happened</h3><table class="tbl"><tr><th class="l"></th>${KEYS.map(k=>`<th>${NAME[k]}<span class="model">${MODEL[k]}</span></th>`).join("")}</tr>
      <tr><td class="l">Your forecast (k/month)</td>${KEYS.map(k=>`<td>${num(R.fc[k],1)}</td>`).join("")}</tr>
      <tr><td class="l">Analyst consensus</td>${KEYS.map(k=>`<td>${num(R.consensus[k],1)}</td>`).join("")}</tr>
      <tr><td class="l">Design room expectation</td>${KEYS.map(k=>`<td>${num(R.D[k].mu,1)}</td>`).join("")}</tr>
      ${R.ins?`<tr><td class="l">Market study estimate</td>${KEYS.map(k=>`<td>${num(R.ins.est[k],1)}</td>`).join("")}</tr>`:""}
      <tr><td class="l"><b>Actual average demand</b></td>${KEYS.map(k=>`<td><b>${num(R.meanDem[k],1)}</b></td>`).join("")}</tr>
      <tr><td class="l">Leftover at year end (k)</td>${KEYS.map(k=>`<td>${num(R.left[k],1)}</td>`).join("")}</tr>
      <tr><td class="l">Lost sales (k)</td>${KEYS.map(k=>`<td>${num(R.acc.lost[k],1)}</td>`).join("")}</tr>${R.retCost>0?`<tr><td class="l">Returns and warranty (inside revenue)</td><td colspan="${KEYS.length}">${fmt(R.retCost)}</td></tr>`:""}</table>
      <p class="note" style="margin-top:10px">${ev} Market this year: <b>${R.theme}</b>.${R.ins?` ${insVerdict(R)}`:""}</p>${R.actLog&&R.actLog.length?`<h4 class="sub4">What you did this season</h4><ul class="list">${R.actLog.map(l=>`<li><b>${MON[Math.min(l.m,11)]}:</b> ${esc(l.txt)}</li>`).join("")}</ul>`:""}</div></div>
    ${objOn()?objBoardHTML(R):""}<div id="worthB"></div><div id="shortB"></div><div id="portB"></div><div id="supB"></div><div id="tcB"></div><div id="lensB"></div><div id="probB"></div>
    <div class="card"><h3>Supply against demand, month by month</h3><p class="cap">The thick line is demand, which is what perfect foresight would have supplied. Where your blue line falls below it you ran out of bikes and lost sales; where it sits well above it, bikes piled up and some were left over.${G.cfg.help>=2?" The dashed teal line is the best fixed schedule in hindsight.":""}</p>
      <div class="split">${KEYS.map(k=>`<div><div class="plot" id="sc${k}"></div><p class="tag2" id="sc${k}n"></p></div>`).join("")}</div><div class="legend" id="scLg"></div></div>
    <div class="card"><h3>Forecasts against reality</h3><p class="cap">Every estimate shown as a share of the demand that really happened. Dots to the right of the dashed line were too high; to the left, too low.</p><div class="plot" id="fcR"></div></div>
    <div id="flowB"></div> <div id="helpB" class="room-help"></div>
    <div class="actions"><button class="btn go" id="nxt" type="button">${last?"See final results":"Start year "+(R.y+2)}</button></div></div>`;
  buildHelpB(R);drawSupply(R);drawForecastReality(R);flowRender("B");worthRender(R);shortRender(R);portRender(R);supRender(R);tcBoardRender(R);lensRender(R);probRender(R);
  $("#nxt").addEventListener("click",()=>{if(last){finishGame();}else{G.y++;startYear();render();}});
}
/**
 * Floating waterfall chart in HTML/CSS: each leak is a bar that starts where the previous one ended, so the eye follows the profit
 * from the theoretical best down to what was earned.
 * @param {Array} items - [label, value, colour, kind]: kind 0 = starting total, 1 = a leak (subtracted, sign ignored), 2 = the result.
 * @param {function} fmt - money formatter for the value column.
 * @param {{value:number,label:string}} [marker] - optional dashed reference line (for example the best fixed plan).
 */
function waterfallHTML(items,fmt,marker){
  let level=items[0][1];const rows=items.map(it=>{
    if(it[3]===0)return {it,a:0,b:it[1]};
    if(it[3]===1){const leak=it[1],r={it,a:level,b:level-leak,leak};level-=leak;return r;}   // a negative leak (a price gain) moves the running level up
    return {it,a:0,b:it[1]};});
  const vals=rows.flatMap(r=>[r.a,r.b]).concat(marker?[marker.value]:[]),lo=Math.min(0,...vals),hi=Math.max(1,...vals),rng=(hi-lo)||1,pos=v=>(v-lo)/rng*100;
  return `<div class="wfx">${rows.map(r=>`<div class="wfx-row"><span class="wfx-name">${r.it[0]}</span><div class="wfx-track">${lo<0?`<i class="wfx-zero" style="left:${pos(0)}%"></i>`:""}<div class="wfx-bar" style="left:${pos(Math.min(r.a,r.b))}%;width:${Math.max(0.6,Math.abs(pos(r.b)-pos(r.a)))}%;background:${r.it[2]}"></div>${marker?`<i class="wfx-best" style="left:${pos(marker.value)}%"></i>`:""}</div><span class="wfx-val">${r.it[3]===1?(fmt(Math.abs(r.leak))==="$0.00M"?fmt(0):r.leak<0?"+"+fmt(-r.leak):"−"+fmt(r.leak)):fmt(r.it[1])}</span></div>`).join("")}</div>${marker?`<p class="wfx-note"><i></i>${marker.label}: <b>${fmt(marker.value)}</b>. The most a manager with perfect foresight but a fixed schedule could have earned.</p>`:""}`;
}
/**
 * Board-room chart (one per bike): demand against the bikes you had available each month. Demand is what perfect foresight would have supplied,
 * so a blue line below the thick demand line means lost sales (months marked in red) and a blue line well above it means stock piling up.
 * At Planner level the best fixed plan's availability is drawn as a dashed line, from a replay of that plan against the true demand.
 * @param {object} R - the closed year's result record (uses demM, availYou, lostMonth, hs, acc, left).
 */
function drawSupply(R){
  const det=(G.cfg.help>=2&&R.hs)?replayDetail(R.hs.prod,baseAct()):null,season=[3,4,5,6,7,8];
  KEYS.map(k=>[k,"#sc"+k]).forEach(([k,id],n)=>{
    const host=$(id);if(!host)return;
    const dem=R.demM[k],you=R.availYou[k],lost=R.lostMonth[k],best=det?det.avail[k]:null;
    const top=Math.max(1,...dem,...you,...(best||[0]))*1.12;
    const series=[{type:"line",pts:you.map((v,t)=>[t,v]),color:"var(--blue)",w:2.5}];
    if(best)series.push({type:"line",pts:best.map((v,t)=>[t,v]),color:"var(--teal)",w:2,dash:"6 4"});
    series.push({type:"line",pts:season.map(t=>[t,dem[t]]),color:"var(--ink)",w:3});
    series.push({type:"dot",pts:season.filter(t=>lost[t]>0.05).map(t=>[t,dem[t]]),color:"var(--brick)",r:6});
    const legend=[{color:"var(--ink)",text:"Demand (what perfect foresight would supply)"},{color:"var(--blue)",text:"Bikes you had available"}];
    if(best)legend.push({color:"var(--teal)",dash:1,text:"Best fixed plan"});
    legend.push({color:"var(--brick)",text:"Month with lost sales"});
    plot(host,{x:[0,11],y:[0,top],h:250,xTicks:[0,1,2,3,4,5,6,7,8,9,10,11],xFmt:v=>MON[Math.round(v)]||"",xLabel:NAME[k]+": thousand bikes by month",
      aria:`${NAME[k]}: demand against bikes available each month`,series,legend:[],
      tip:x=>{const t=cl(Math.round(x),0,11);return `<b>${MON[t]}</b><br>Demand: ${num(dem[t],1)}k<br>You had: ${num(you[t],1)}k${best?`<br>Best plan had: ${num(best[t],1)}k`:""}${lost[t]>0.05?`<br>Lost sales: ${num(lost[t],1)}k`:""}`;}});
    $("#scLg").innerHTML=legend.map(it=>`<span><i style="border-color:${it.color};${it.dash?"border-top-style:dashed;":""}"></i>${esc(it.text)}</span>`).join("");
    $(id+"n").textContent=`${NAME[k]}: lost sales ${num(R.acc.lost[k],1)}k, leftover at year end ${num(R.left[k],1)}k.`;
  });
}
/**
 * Board-room chart: every estimate of demand as a share of what really happened (100% = the actual average). Two rows, Commuter and Trail:
 * the six analysts (grey dots on a band), the consensus (teal tick), your graded forecast (amber tick) and the design room expectation (blue dot).
 * Anything right of the dashed 100% line was too high; left was too low.
 * @param {object} R - the closed year's result record (uses an, consensus, fc, D, meanDem).
 */
function drawForecastReality(R){
  const host=$("#fcR");if(!host)return;
  const series=[],labels=[],all=[1],rows=KEYS.map((k,i)=>[k,KEYS.length>1?0.74-i*0.48/(KEYS.length-1):0.5]);   // the bikes' rows from the top down: 0.74 and 0.26 for two
  rows.forEach(([k,y])=>{const act=R.meanDem[k];if(!(act>0))return;
    const an=R.an[k].map(v=>v/act),cons=R.consensus[k]/act,mine=R.fc[k]/act,des=R.D[k].mu/act;all.push(...an,cons,mine,des);
    series.push({type:"line",pts:[[Math.min(...an),y],[Math.max(...an),y]],color:"var(--grid)",w:12});
    series.push({type:"dot",pts:an.map(v=>[v,y]),color:"var(--muted)",r:6});
    series.push({type:"vline",pts:[[cons,y-0.17],[cons,y+0.17]],color:"var(--teal)",w:7});
    series.push({type:"vline",pts:[[mine,y-0.11],[mine,y+0.11]],color:"var(--amber)",w:3});
    series.push({type:"dot",pts:[[des,y]],color:"var(--blue)",r:5});});
  const lo=Math.max(0.3,Math.min(0.8,Math.min(...all)-0.06)),hi=Math.max(1.25,Math.max(...all)+0.06);
  rows.forEach(([k,y])=>labels.push({x:lo,y,text:NAME[k],anchor:"start",dx:2,dy:-22,color:"var(--muted)"}));
  series.push({type:"vline",pts:[[1,0.02],[1,0.98]],color:"var(--ink)",w:2,dash:"5 4"});
  plot(host,{x:[lo,hi],y:[0,1],noY:true,h:200,xFmt:v=>Math.round(v*100)+"%",xLabel:"Estimate as a share of the actual average demand",
    aria:"Analyst, consensus, design and your forecast against actual demand",series,labels,
    legend:[{color:"var(--muted)",text:"Analysts"},{color:"var(--teal)",text:"Consensus"},{color:"var(--amber)",text:"Your forecast"},{color:"var(--blue)",text:"Design room expectation"},{color:"var(--ink)",dash:1,text:"What really happened (100%)"}]});
}
/**
 * HTML banner for the yearly review result: formal warning after a first failure, loss of confidence after the second, or a reminder that one failure is on record.
 * Empty if firing is off or the year passed cleanly.
 */
function reviewBanner(R){
  if(G.cfg.fire===false)return "";
  const why=R.profit<0?"you lost money":`profit was only ${pc(R.ratio,0)} of the hindsight potential, below the 40% bar`;
  if(R.fired)return `<div class="news bad"><b>The board has lost confidence in you.</b> This is your second failed review (${why} this year). Your tenure ends here.</div>`;
  if(R.warned)return `<div class="news bad"><b>Formal warning.</b> This year failed the board's review: ${why}. One more failed review and you will be replaced.</div>`;
  if(R.strikes===1)return `<div class="news">Board standing: you still have one failed review on record. A second ends your tenure.</div>`;
  return "";
}
/**
 * Plain-language verdict on the market study once the year is over: its average miss against the consensus, whether the event watch was right.
 */
function insVerdict(R){
  const I=R.ins,ev=R.ev;let a;
  if(I.alert&&ev&&I.alert===ev.type)a="The study's event warning was correct.";
  else if(I.alert&&ev)a="The study flagged the wrong kind of event.";
  else if(I.alert&&!ev)a="The study raised a false alarm.";
  else if(!I.alert&&ev)a="The study missed this year's event.";
  else a="The study correctly saw no event coming.";
  return `The ${M$(I.cost)} ${INS_TIERS[I.tier].name.toLowerCase()} estimated demand with an average miss of ${pc(I.err,1)} (analyst consensus: ${pc(R.consErr,1)}). ${a}`;
}
/**
 * Ends the game: appends a summary row (seed, years, profit, votes, help level, title, dismissed flag) to the saved history (last 30 kept),
 * switches to the final screen and renders.
 */
function finishGame(){
  const t=totals(),hist=store.get("vc_history")||[];
  hist.push({seed:G.cfg.seed,years:G.results.length,profit:t.profit,votes:t.stars,events:G.cfg.events,help:Math.max(0,...G.results.map(r=>r.help)),title:computeTitle(G.results).title,fired:G.results.some(r=>r.fired),track:G.cfg.track||"analyst"});store.set("vc_history",hist.slice(-30));
  {const sum=resultSummary(),car=loadCareer(),tr=trackRec(car,sum.track),wk="w:"+sum.world,prior=Object.prototype.hasOwnProperty.call(tr.worldBest,wk)?tr.worldBest[wk]:null;
   tr.finished++;if(!tr.helps.includes(sum.help))tr.helps.push(sum.help);tr.worldBest[wk]=prior==null?sum.capture:Math.max(prior,sum.capture);store.set(CAREER_KEY,car);
   const ids=BADGES.filter(b=>b.scope==="career"?b.test(G.results,sum,tr,prior):(b.scope==="game"&&!sum.fired&&b.test(G.results,sum))).map(b=>b.id);
   G.gameBadges=ids;G.newGameBadges=careerAward(sum.track,ids,{world:sum.world,help:sum.help,year:"final",events:sum.events,fire:sum.fire},id=>BADGE_PROOF[id]&&BADGE_PROOF[id](null,G.results,sum,tr,prior));}
  store.del(SAVE_KEY);clearTimeout(saveTimer);   // a finished game is no longer "in progress"
  G.phase="final";render();
}

