/* ===== FINAL ===== */
/** Final titles from lowest (index 0) to highest (index 4). computeTitle picks one. */
const TITLES=["Intern","Supply Chain Analyst","Supply Chain Manager","Director of Supply Chain","Chief Supply Chain Officer"];

/** Short tier names for the title ladders (same order as TITLES). */
const TITLE_SHORT=["Intern","Analyst","Manager","Director","Chief"];
/** One-sentence description of what each title means (same order as TITLES). Shown under the title and in the guide. */
const TITLE_BLURB=[
  "Everyone starts somewhere. The board has plenty of feedback for you, and a second run will go better.",
  "You understand the moving parts, but costly misses held back the results. Study the board's feedback and try again.",
  "Dependable and capable. You kept the business running well, with room to capture more of the upside.",
  "A strong operator the board would promote. A few misses stand between you and the top job.",
  "You ran the whole network like an executive: strong profit, good service and a board that trusts you."];
/**
 * Plain-language explanation of how a title was decided and what to do to reach the next one.
 * Names the rating that held the player back and quotes their own numbers against the next tier's requirements.
 * @param {object} TT - result of computeTitle().
 */
function titleVerdict(TT){
  const t=TT.tier;
  if(t===4)return "That is the highest title in the game. Both ratings reached Chief level.";
  const needS=titleStarsFor()[t],needC=TITLE_CAP[t],need=[];
  if(TT.avg<needS)need.push(`average at least ${needS.toFixed(1)} stars (you averaged ${TT.avg.toFixed(1)})`);
  if(TT.cap<needC)need.push(`capture at least ${Math.round(needC*100)}% of the available profit (you captured ${pc(TT.cap,0)})`);
  const lead=TT.st===TT.pt?`Both ratings landed at ${TITLE_SHORT[t]} level.`
    :TT.st>TT.pt?`Your board rating was strong enough for ${TITLES[TT.st]}, but your profit held you at ${TITLES[t]}.`
    :`Your profit was strong enough for ${TITLES[TT.pt]}, but the board's ratings held you at ${TITLES[t]}.`;
  return `${lead} To reach ${TITLES[t+1]}, ${need.join(" and ")}.`;
}
/**
 * The "How your title was decided" card: the two ratings as five-step ladders (Intern to Chief), the one that sets the title marked,
 * and the verdict sentence. Not used for a dismissed player (their title does not come from the ratings).
 * @param {object} TT - result of computeTitle().
 */
function titleCardHTML(TT){
  const row=(label,detail,lvl)=>`<div class="tl-row"><div class="tl-label"><b>${label}</b><span>${detail}</span>${lvl===TT.tier?'<em>Sets your title</em>':""}</div>
    <div class="tl-steps" role="img" aria-label="${label}: ${TITLES[lvl]} level">${TITLE_SHORT.map((s,i)=>`<span class="tl-step${i<=lvl?" on":""}${i===lvl?" cur":""}">${s}</span>`).join("")}</div></div>`;
  return `<div class="card"><h3>How your title was decided</h3><p class="cap">Two ratings count, and the lower one sets your title, so you need both.</p>
    <div class="tl">${row("Board rating",`${TT.avg.toFixed(1)} of 5 stars on average`,TT.st)}${row("Profit capture",`${pc(TT.cap,0)} of the profit perfect foresight would have earned`,TT.pt)}</div>
    <p class="tl-verdict">${titleVerdict(TT)}</p></div>`;
}
/**
 * Final title. The title is the LOWER of two tiers (each 0 to 4): the average board stars, and profit capture (total profit as a share of
 * total hindsight potential). A dismissed player gets "Dismissed". Returns the pieces so the screen can explain the title.
 * @returns {{avg,cap,st,pt,tier,fired,title}}
 */
/** The profit and the hindsight potential the board judges a year by: with the Crossover in the game, those of the other products alone (see boardView); otherwise the year's own. */
const bP=r=>r.profitB!=null?r.profitB:r.profit,bF=r=>r.perfectB!=null?r.perfectB:r.perfect;
function computeTitle(rs,track){
  const avg=avgOf(rs.map(r=>r.stars.reduce((x,y)=>x+y,0)/5)),perfect=rs.reduce((a,r)=>a+bF(r),0),prof=rs.reduce((a,r)=>a+bP(r),0),cap=perfect>0?prof/perfect:0;
  // st = tier from average stars, pt = tier from profit capture (0 = Intern ... 4 = Chief Supply Chain Officer). The title uses the LOWER of the two.
  const TS=titleStarsFor(track),st=avg>=TS[3]?4:avg>=TS[2]?3:avg>=TS[1]?2:avg>=TS[0]?1:0,pt=cap>=TITLE_CAP[3]?4:cap>=TITLE_CAP[2]?3:cap>=TITLE_CAP[1]?2:cap>=TITLE_CAP[0]?1:0,fired=rs.some(r=>r.fired),tier=Math.min(st,pt);
  return {avg,cap,st,pt,tier,fired,title:fired?"Dismissed":TITLES[tier]};
}
/** Money formatter for values in $ thousands shown as whole dollars, e.g. 1.5 -> "$1,500". */
const D$=k=>{const n=Math.round(k*1000);return (k<0&&n!==0?"−$":"$")+num(Math.abs(n));};
/** Chart colour per supplier index. */
const SUPCOL=["var(--blue)","var(--teal)","var(--amber)","var(--brick)"];
/** Mean of an array (0 if empty). */
const avgOf=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
/**
 * Analyses one or more result records and returns the prioritised findings shown as "What to take away" (up to 8).
 * Each item has an impact (dollars, used for sorting), a tone, a title, a description and a tip. Covers strongest area, stockouts, hindsight gap,
 * novelty fade versus learning, sourcing cost, forecast bias, market-study value and similar. Also used for the single-year lessons card.
 * @param {object[]} rs - result records from G.results.
 */
function takeaways(rs){
  const S=f=>rs.reduce((a,r)=>a+f(r),0),out=[],n=rs.length;
  const perfect=S(r=>r.perfect),lost=S(r=>r.lostMargin),over=S(r=>r.over+r.hold),prem=S(r=>r.prem),fees=S(r=>r.setup+r.fees),research=S(r=>r.research);
  const lostU=perKey(k=>S(r=>r.acc.lost[k])),leftU=perKey(k=>S(r=>r.left[k]));
  const lm=[3,4,5,6,7,8].map(t=>S(r=>KEYS.reduce((s,k)=>s+(r.lostMonth[k][t]||0),0))),lt=lm.reduce((a,b)=>a+b,0)||1,early=(lm[0]+lm[1])/lt;
  const overBy=perKey(k=>S(r=>(r.overK?r.overK[k]:r.left[k]*(r.cmin[k]-r.D[k].M))+r.m[k].hold));
  const fb=avgOf(rs.map(r=>r.fcBias)),cb=avgOf(rs.map(r=>r.consBias)),fe=avgOf(rs.map(r=>r.fcErr)),ce=avgOf(rs.map(r=>r.consErr)),beat=rs.filter(r=>r.fcErr<r.consErr).length;
  if(lost>0.03*perfect)out.push({impact:lost,tone:"warn",title:`Stockouts cost you ${M$(lost)}`,
    what:`You lost sales of ${KEYS.map(k=>num(lostU[k])+"k "+NAME[k]+"s").join(" and ")}, and ${pc(early,0)} of that happened in April and May.`,
    tip:early>0.5?"Overseas orders cannot arrive before May at the earliest. Start Penang in January, add a near-shore supplier for April, or build some early stock with a fast supplier.":"Most stockouts came after the season was under way. Commit a little more up front on the higher-margin bike, or revise earlier: a fast supplier can close a gap within a month."});
  if(over>0.03*perfect){const worstK=KEYS.reduce((w,k)=>overBy[k]>=overBy[w]?k:w,KEYS[0]),lossPer=avgOf(rs.map(r=>(r.overK&&r.left[worstK]>0)?r.overK[worstK]/r.left[worstK]:r.cmin[worstK]-r.D[worstK].M));
    out.push({impact:over,tone:"warn",title:`Leftovers and holding cost took ${M$(over)}`,
    what:`The ${[...KEYS].reverse().map((k,i)=>NAME[k]+(i===0?" accounted for ":" ")+M$(overBy[k])).join(" and the ")}. Each unsold ${NAME[worstK]} loses about $${num(lossPer)} against its cost.`,
    tip:`Commit below the ${NAME[worstK]} forecast up front and cover upside with a fast supplier. A bike that loses more on a leftover than it earns on a sale should be supplied conservatively.`});}
  out.push({impact:Math.abs(fb)>0.04?0.5*(fb>0?over:lost):0.1*(lost+over),tone:(Math.abs(fb)<=0.04&&fe<=ce)?"good":"warn",
    title:Math.abs(fb)<=0.04?`Your forecasts were well centered (${(fb*100).toFixed(1)}% bias)`:`Your forecasts ran ${Math.abs(fb*100).toFixed(1)}% ${fb>0?"high":"low"}`,
    what:`Your average miss was ${pc(fe,1)}, against ${pc(ce,1)} for the analyst consensus (which ran ${Math.abs(cb*100).toFixed(1)}% ${cb>0?"high":"low"}). You beat the consensus in ${beat} of ${n} year${n>1?"s":""}.`,
    tip:(cb>0.02?"The analyst consensus runs high in this sim, so trim it a few percent or blend it with the design expectation (the Planner shows the weights). ":"")+(Math.abs(fb)>0.04?(fb>0?"High forecasts drive leftovers.":"Low forecasts drive stockouts."):"Keep checking your forecast against the design expectation.")});
  const spend=prem+fees;
  if(spend>0.01*perfect)out.push({impact:spend,tone:spend>lost?"warn":"good",title:`You paid ${M$(spend)} in speed premiums, tariffs and fees`,
    what:`That is ${pc(spend/Math.max(perfect,1),1)} of perfect-hindsight profit, against ${M$(lost)} lost to stockouts.`,
    tip:spend>lost?"You paid more for speed than stockouts cost you. When forecasts are reliable, slower and cheaper sourcing is enough.":"The speed was worth it: stockouts would have cost more. Use fast suppliers for the uncertain bike and slow, cheap ones for the predictable bike."});
  const rc=S(r=>r.revCount);
  if(rc>0){const net=S(r=>r.revDelta);out.push({impact:Math.abs(net),tone:net>=0?"good":"warn",title:`Your mid-season revisions ${net>=0?"added":"cost"} ${M$(Math.abs(net))} net`,
    what:`You revised your schedule ${rc} time${rc>1?"s":""} and paid ${M$(S(r=>r.revFees))} in sign-up and change fees for them.`,
    tip:net>=0?"Watching real demand and then topping up from a fast supplier is working. Do it early in the season.":"Small, early top-ups from one fast supplier cost less than big late swings. Each revision pays a fee, so batch your changes."});}
  const bought=rs.filter(r=>r.ins);
  if(bought.length){const ie=avgOf(bought.map(r=>r.ins.err)),ce2=avgOf(bought.map(r=>r.consErr)),fe2=avgOf(bought.map(r=>r.fcErr)),right=bought.filter(r=>{const a=r.ins.alert,e=r.ev;return (a&&e&&a===e.type)||(!a&&!e);}).length;
    out.push({impact:research,tone:ie<ce2?"good":"warn",title:`Market insights: ${M$(research)} spent in ${bought.length} year${bought.length>1?"s":""} (${bought.filter(r=>r.ins.tier==="full").length} full, ${bought.filter(r=>r.ins.tier==="basic").length} basic)`,
      what:`The study missed demand by ${pc(ie,1)} on average against ${pc(ce2,1)} for the consensus, and your own forecast missed by ${pc(fe2,1)} in those years. The event watch was right in ${right} of ${bought.length}.`,
      tip:"Act on it before April: adopt the estimate and move supplier volumes. The basic study is enough when your design is steady; the full study earns its price when the design is volatile or the analysts and the design room disagree."});}
  else{const bad=rs.filter(r=>r.fcErr>0.15);
    if(bad.length)out.push({impact:0.3*bad.reduce((a,r)=>a+r.lostMargin+r.over+r.hold,0),tone:"warn",title:"You never bought market insights",
      what:`Your forecast missed by more than 15% in year${bad.length>1?"s":""} ${bad.map(r=>r.y+1).join(", ")}. A study ($${INS_TIERS.basic.cost/1000}M basic, typically within about 7%, or $${INS_COST/1000}M full, about 4%) might have paid for itself there.`,
      tip:"Consider it in years when the design is volatile or your forecast and the consensus disagree."});}
  const al=rs.flatMap(r=>r.align.map(a=>({y:r.y+1,n:a.n,mk:a.mk}))),hw=al.filter(a=>a.mk<1),tw=al.filter(a=>a.mk>1);
  if(hw.length)out.push({impact:500,tone:"warn",title:`You picked ${hw.length} option${hw.length>1?"s":""} against the market`,what:hw.map(a=>`${a.n} (year ${a.y})`).join(", ")+" faced a headwind.",tip:"Read the market report before choosing. Options in a tailwind get a demand boost; options in a headwind lose lift."});
  else if(tw.length>=2)out.push({impact:400,tone:"good",title:`You rode ${tw.length} market tailwinds`,what:tw.map(a=>`${a.n} (year ${a.y})`).join(", ")+" matched the market.",tip:"Keep reading the market report; it decides which options are worth their uncertainty."});
  const fl=S(r=>r.fadeLoss),lg=S(r=>r.learnGain);
  if(fl>0||lg>0)out.push({impact:Math.max(fl,lg),tone:lg>=fl?"good":"warn",title:"Reusing options: fade versus learning",what:`Novelty fade cost about ${M$(fl)} of margin, while learning saved about ${M$(lg)} in unit cost.`,tip:lg>=fl?"Sticking with steady options paid off. Keep the cheap, predictable ones from year to year.":"Fade outweighed learning. Rotate in a fresh option once the lift drops well below its advertised value."});
  const gaps=rs.map(r=>r.bestFixed-r.profit),gap=gaps.reduce((a,b)=>a+b,0),wy=gaps.indexOf(Math.max(...gaps));
  out.push({impact:Math.max(gap,0)*0.8,kind:"gap",tone:gap>0?"warn":"good",title:gap>0?`A perfect-foresight fixed plan would have earned ${M$(gap)} more`:`You beat the best fixed plan by ${M$(-gap)}`,
    what:`The widest gap was in year ${wy+1} (${M$(gaps[wy])}). Part of any gap is unavoidable, because nobody knows demand in advance.`,
    tip:"Replay this world with the Planner on to see that year's schedule next to the best fixed plan, supplier by supplier."});
  const st=BOARD.map((b,i)=>avgOf(rs.map(r=>r.stars[i]))),bi=st.indexOf(Math.max(...st)),wi=st.indexOf(Math.min(...st)),by=rs.map(r=>r.ratio).indexOf(Math.max(...rs.map(r=>r.ratio)));
  const capAll=perfect>0?S(r=>r.profit)/perfect:0;
  if(capAll>=0.2)out.push({impact:1e12,kind:"strength",lab:"Where to focus",tone:capAll>=0.35?"good":"warn",title:`${capAll>=0.35?"Your strongest area":"Your highest-rated area"}: ${BOARD[bi].role.split(" · ")[1]}`,what:`${BOARD[bi].who} averaged ${st[bi].toFixed(1)} stars. Your best year was year ${by+1}, at ${pc(rs[by].ratio,0)} of the hindsight potential.${capAll<0.35?" That rating mostly reflects doing little: your profit capture over the whole game was only "+pc(capAll,0)+".":""}`,tip:`Your weakest area was ${BOARD[wi].role.split(" · ")[1]} (${st[wi].toFixed(1)} stars): start there next time.`});
  out.sort((a,b)=>b.impact-a.impact);return out.slice(0,8);
}
/**
 * HTML bar rows per year comparing your profit, the best fixed plan and perfect hindsight, scaled to the largest value.
 */
function gbarsHTML(rs){
  const mx=Math.max(...rs.flatMap(r=>[bF(r),r.bestFixed,Math.abs(bP(r))]),1);
  return `<div class="gb">${rs.map(r=>`<div><div class="gl">Year ${r.y+1}</div>${[["You",bP(r),"var(--blue)"],["Best fixed plan",r.bestFixed,"var(--teal)"],["Perfect hindsight",bF(r),"var(--muted)"]].map(x=>`<div class="gr"><span>${x[0]}</span><div class="tr"><div class="f" style="width:${Math.max(0,x[1])/mx*100}%;background:${x[2]}"></div></div><b>${M$(x[1])}</b></div>`).join("")}</div>`).join("")}</div>`;
}
/**
 * Renders the final results: profit and title hero, dismissal explanation, takeaways, the standard financial summary (cumulative and by year),
 * profit-against-potential and leak charts, forecast accuracy, service and leftovers, sourcing, lost sales by month, board ratings by year, market-study review,
 * the year-by-year table, and the new-game / replay / back buttons. Adapts to games shorter than four years.
 */
function rFinal(){
  const rs=G.results,t=totals(),n=rs.length,S=f=>rs.reduce((a,r)=>a+f(r),0);
  const TT=computeTitle(rs),avg=TT.avg,title=TT.title;
    const tagline=TT.fired?`The board lost confidence after two failed reviews and replaced you after year ${n}.`:TITLE_BLURB[TT.tier];
  const failedYrs=rs.filter(r=>r.failed);
  const firedCard=TT.fired?`<div class="card"><h3>Why the board let you go</h3><p class="cap">The board replaces a manager after two failed reviews. A review fails when profit is under 40% of what perfect hindsight would have earned, or when the year loses money.</p><ul class="list">${failedYrs.map(r=>`<li><b>Year ${r.y+1}:</b> ${r.profit<0?`a loss of ${M$(-r.profit)}`:`profit of ${M$(r.profit)}, only ${pc(r.ratio,0)} of the ${M$(r.perfect)} potential`}.</li>`).join("")}</ul></div>`:"";
  const rev=S(r=>r.rev),cost=S(r=>KEYS.reduce((s,k)=>s+r.m[k].cost,0)),admin=S(r=>r.admin),gm=t.profit,research=S(r=>r.research);
  const cum=perKey(k=>({rev:S(r=>r.m[k].rev),cost:S(r=>r.m[k].cost)}));
  const tk=takeaways(rs);
  const yc=f=>rs.map(f).map(v=>`<td>${v}</td>`).join("");
  const perfect=S(r=>r.perfect),best=S(r=>r.bestFixed);
  const byYear=`<div class="scroll"><table class="tbl"><tr><th class="l"></th>${rs.map(r=>`<th>Year ${r.y+1}</th>`).join("")}<th>Total</th></tr>
    ${KEYS.map(k=>`<tr><td class="l">Revenue: ${NAME[k]}</td>${yc(r=>D$(r.m[k].rev))}<td>${D$(cum[k].rev)}</td></tr>`).join("\n")}
    
    ${KEYS.map(k=>`<tr><td class="l">Costs: ${NAME[k]}</td>${yc(r=>D$(r.m[k].cost))}<td>${D$(cum[k].cost)}</td></tr>`).join("\n")}
    
    <tr><td class="l">Administrative costs</td>${yc(r=>D$(r.admin))}<td>${D$(admin)}</td></tr>
    <tr class="gmrow"><td class="l">Gross margin</td>${yc(r=>D$(r.profit))}<td>${D$(gm)}</td></tr>
    <tr class="gmrow"><td class="l">Gross margin %</td>${yc(r=>(r.rev>0?r.profit/r.rev*100:0).toFixed(2))}<td>${(rev>0?gm/rev*100:0).toFixed(2)}</td></tr>
    <tr><td class="l">Perfect-hindsight potential</td>${yc(r=>D$(r.perfect))}<td>${D$(perfect)}</td></tr>
    <tr><td class="l">Share of potential captured</td>${yc(r=>pc(r.ratio,0))}<td>${pc(perfect>0?gm/perfect:0,0)}</td></tr>
    <tr><td class="l">Best fixed plan in hindsight</td>${yc(r=>D$(r.bestFixed))}<td>${D$(best)}</td></tr>
    <tr><td class="l">Gap to best fixed plan</td>${yc(r=>D$(r.bestFixed-r.profit))}<td>${D$(best-gm)}</td></tr></table></div>`;
  const leaks=[["Perfect hindsight profit",perfect,"var(--muted)",0],["Margin lost to stockouts",S(r=>r.lostMargin),"var(--brick)",1],["Loss on leftover bikes",S(r=>r.over),"var(--amber)",1],["Holding cost",S(r=>r.hold),"var(--amber)",1],["Speed premiums and tariffs",S(r=>r.prem),"var(--amber)",1],[G.cfg.batch?"Sign-up, change and setup costs":"Sign-up and change fees",S(r=>r.setup+r.fees),"var(--amber)",1]];
  if(research>0)leaks.push(["Market research",research,"var(--amber)",1]);
  if(S(r=>r.promo||0)>0)leaks.push(["Dealer promotion",S(r=>r.promo),"var(--amber)",1]);
  if(S(r=>r.hedge||0)>0)leaks.push(["Freight rate lock fee",S(r=>r.hedge),"var(--amber)",1]);
  if(S(r=>r.shockAdj||0)>0.5)leaks.push(["Freight surcharge already priced into the benchmark",-S(r=>r.shockAdj),"var(--teal)",1]);
  if(Math.abs(S(r=>r.upl||0))>0.5)leaks.splice(1,0,S(r=>r.upl)>0?["Margin on demand your price cuts created",-S(r=>r.upl),"var(--teal)",1]:["Margin lost to demand your price rises removed",-S(r=>r.upl),"var(--amber)",1]);
  if(Math.abs(S(r=>r.conc||0))>0.5)leaks.push([S(r=>r.conc)>0?"Price cuts (sales and price moves)":"Price gains (price rises)",S(r=>r.conc),S(r=>r.conc)>0?"var(--amber)":"var(--teal)",1]);
  leaks.push(["Your profit",gm,"var(--blue)",2]);
  const supTot=rs.reduce((a,r)=>a+r.recTot,0)||1;
  const sourcing=rs.map(r=>{const tot=r.bySup.reduce((a,b)=>a+b,0)||1;return `<div class="sr"><span>Year ${r.y+1}</span><div class="stack">${r.bySup.map((v,i)=>v>0?`<div style="width:${v/tot*100}%;background:${SUPCOL[i]}" title="${SUPS0[i].n}: ${pc(v/tot,0)}"></div>`:"").join("")}</div><b>$${num(r.cogs/(r.recTot||1))}/bike</b></div>`;}).join("")+
    `<div class="legend" style="margin-top:8px">${SUPS0.map((s,i)=>`<span><i class="sw" style="background:${SUPCOL[i]}"></i>${s.n}</span>`).join("")}</div>`;
  const heat=`<div class="scroll"><table class="tbl"><tr><th class="l">Board member</th>${rs.map(r=>`<th>Year ${r.y+1}</th>`).join("")}<th>Average</th></tr>${BOARD.map((b,i)=>`<tr><td class="l"><div class="pf-nm2">${peopleAvatar(peopleId(b.who),peopleMood(avgOf(rs.map(r=>r.stars[i]))),34)}<div>${b.who}<div class="tag2">${b.role.split(" · ")[1]}</div></div></div></td>${rs.map(r=>`<td><span class="stars" style="font-size:0.9375rem;letter-spacing:1px">${stars(r.stars[i])}</span></td>`).join("")}<td><b>${avgOf(rs.map(r=>r.stars[i])).toFixed(1)}</b></td></tr>`).join("")}</table></div>`;
  let insRev="";
  if(rs.some(r=>r.ins)){
    insRev=`<div class="card"><h3>Market insights review</h3><p class="cap">What each study told you, against what actually happened (thousand bikes per month).</p><div class="scroll"><table class="tbl"><tr><th class="l">Year</th><th class="l">Study</th><th>Study estimate (C / T)</th><th>Actual demand (C / T)</th><th>Study miss</th><th>Consensus miss</th><th>Your forecast miss</th><th class="l">Event watch</th></tr>
      ${rs.map(r=>r.ins?`<tr><td class="l">${r.y+1}</td><td class="l">${INS_TIERS[r.ins.tier].name} (${M$(r.ins.cost)})</td><td>${KEYS.map(k=>num(r.ins.est[k],1)).join(" / ")}</td><td>${KEYS.map(k=>num(r.meanDem[k],1)).join(" / ")}</td><td>${pc(r.ins.err,1)}</td><td>${pc(r.consErr,1)}</td><td>${pc(r.fcErr,1)}</td><td class="l">${(()=>{const a=r.ins.alert,e=r.ev;return a&&e&&a===e.type?"Correct warning":a&&e?"Wrong event type":a?"False alarm":e?"Missed the event":"Correctly quiet";})()}</td></tr>`:`<tr><td class="l">${r.y+1}</td><td colspan="4" class="l tag2">No study bought</td><td>${pc(r.consErr,1)}</td><td>${pc(r.fcErr,1)}</td><td class="l">n/a</td></tr>`).join("")}</table></div></div>`;
  }
  const perfF=rs.map(r=>r.fill),lo=Math.max(0,Math.min(...perfF)-0.05),lMax=Math.max(0.05,...rs.map(r=>r.leftPct))*1.3,eMax=Math.max(0.1,...rs.map(r=>Math.max(r.fcErr,r.consErr,r.ins?r.ins.err:0)))*1.2;
  const lm=[3,4,5,6,7,8].map(t=>[t,...KEYS.map(k=>S(r=>r.lostMonth[k][t]||0))]),lMaxM=Math.max(1,...lm.map(x=>Math.max(...x.slice(1))))*1.2;
  view.innerHTML=`<div class="room"><h2>Final results</h2>
    <div class="card hero"><div><div class="lbl">Gross margin (profit) over ${n} year${n>1?"s":""}</div><div class="big">${M$(t.profit)}</div><div class="delta">${pc(rev>0?gm/rev:0,1)} of ${M$(rev)} revenue · ${t.stars} board votes of confidence · average ${avg.toFixed(1)} of 5 stars · highest help level used: <b>${HELP_NAMES[Math.max(...rs.map(r=>r.help))]}</b></div></div>
      <div><div class="lbl">Your title</div><div class="big" style="font-size:2.125rem">${title}</div><div class="delta" style="margin-top:6px;color:var(--muted)">${tagline}</div></div></div>
    ${TT.fired?"":titleCardHTML(TT)}
    ${firedCard}
    ${finalBadgesHTML()}
    ${shareCardHTML()}
    <div class="card"><h3>What to take away</h3><p class="cap">Built from your own results, biggest dollar impact first.</p>
      <div class="tks">${tk.map(x=>`<div class="tk t-${x.tone}"><b>${x.title}</b><p>${x.what}</p><p class="try"><b>${x.lab||"Try next time"}:</b> ${x.tip}</p></div>`).join("")}</div></div>
    ${lensOn()?lensFinalHTML():""}
    ${objOn()?objFinalHTML():""}
    ${rs.some(r=>r.cross)?polFinalHTML(rs):""}
    <div class="card"><h3>Financial summary</h3><p class="cap">Costs are production and holding. Administrative costs are sign-up fees, change fees and market research. Gross margin is revenue minus costs and administrative costs.${S(r=>r.retCost||0)>0?` Revenue is net of ${M$(S(r=>r.retCost||0))} of returns and warranty costs.`:""}</p>
      <h4 class="sub4">Cumulative totals</h4>
      <div class="scroll"><table class="tbl"><tr><th class="l"></th>${KEYS.map(k=>`<th>${NAME[k]}<span class="model">${MODEL[k]}</span></th>`).join("")}<th>Total</th></tr>
        <tr><td class="l">Revenue</td>${KEYS.map(k=>`<td>${D$(cum[k].rev)}</td>`).join("")}<td>${D$(rev)}</td></tr>
        <tr><td class="l">Costs</td>${KEYS.map(k=>`<td>${D$(cum[k].cost)}</td>`).join("")}<td>${D$(cost)}</td></tr>
        <tr><td class="l">Administrative costs</td>${KEYS.map(()=>"<td></td>").join("")}<td>${D$(admin)}</td></tr>
        <tr class="gmrow"><td class="l">Gross margin</td>${KEYS.map(()=>"<td></td>").join("")}<td>${D$(gm)}</td></tr>
        <tr class="gmrow"><td class="l">Gross margin %</td>${KEYS.map(()=>"<td></td>").join("")}<td>${(rev>0?gm/rev*100:0).toFixed(2)}</td></tr></table></div>
      <h4 class="sub4">Summary by year</h4>${byYear}</div>
    <div class="vgrid">
      <div class="card"><h3>Profit against what was possible</h3><p class="cap">Perfect hindsight knows demand exactly. The best fixed plan is the best schedule you could have set before the season with that knowledge.</p>${gbarsHTML(rs)}</div>
      <div class="card"><h3>Where your profit leaked</h3><p class="cap">From perfect hindsight down to what you earned.</p>${waterfallHTML(leaks,M$,{value:S(r=>r.bestFixed),label:"Best fixed plan"})}</div>
      <div class="card"><h3>Forecast accuracy by year</h3><p class="cap">Average miss across both bikes. Lower is better.</p><div class="plot" id="fgC"></div></div>
      <div class="card"><h3>Service and leftovers by year</h3><p class="cap">Fill rate (left axis) against leftover share of bikes received (right axis).</p><div class="plot" id="fgD"></div></div>
      <div class="card"><h3>Where your bikes came from</h3><p class="cap">Share of bikes received by supplier, with the average cost per bike.</p><div class="src">${sourcing}</div></div>
      <div class="card"><h3>When you ran out of bikes</h3><p class="cap">Lost sales by month, all years played (thousand bikes). A tall April bar means the season opened before your supply did.</p><div class="plot" id="fgE"></div></div>
    </div>
    <div class="card"><h3>Board votes by year</h3>${heat}</div>
    ${insRev}
    <div class="card"><h3>Year by year</h3><div class="scroll"><table class="tbl"><tr><th class="l">Year</th><th class="l">Market</th><th class="l">Options</th><th>Profit</th><th>% of hindsight</th><th>Fill rate</th><th>Leftover</th><th>Forecast miss</th><th>Help</th><th>Votes</th><th>Review</th></tr>
      ${rs.map(r=>`<tr><td class="l">${r.y+1}</td><td class="l">${r.theme}</td><td class="l">${r.opts.length?r.opts.map(i=>OPTS[i].n).join(", "):"none"}</td><td>${M$(r.profit)}</td><td>${pc(r.ratio)}</td><td>${pc(r.fill)}</td><td>${pc(r.leftPct)}</td><td>${pc(r.fcErr)}</td><td>${HELP_NAMES[r.help]}</td><td>${r.votes}</td><td>${r.fired?"Fired":r.failed?"Failed":"Passed"}</td></tr>${r.note?`<tr><td class="l" colspan="11"><span class="tag2">Your plan: ${esc(r.note)}</span></td></tr>`:""}`).join("")}</table></div></div>
    <div class="actions"><button class="btn go" id="again" type="button">Play a new world</button><button class="btn alt" id="replay" type="button">Replay this exact world (${esc(G.cfg.seed)})</button><button class="btn alt" id="home" type="button">Back to start</button></div></div>`;
  const yt=[1,2,3,4].slice(0,n);
  plot($("#fgC"),{x:[0.7,n+0.3],y:[0,eMax],h:230,xTicks:yt,xFmt:v=>"Year "+v,yFmt:v=>pc(v,0),yFmtW:50,aria:"Forecast accuracy by year",
    series:[{type:"line",pts:rs.map(r=>[r.y+1,r.fcErr]),color:"var(--blue)"},{type:"line",pts:rs.map(r=>[r.y+1,r.consErr]),color:"var(--muted)",dash:"6 4",w:2},
      {type:"dot",pts:rs.filter(r=>r.ins).map(r=>[r.y+1,r.ins.err]),color:"var(--teal)",r:7}],
    legend:[{color:"var(--blue)",text:"Your forecast"},{color:"var(--muted)",dash:1,text:"Analyst consensus"},...(rs.some(r=>r.ins)?[{color:"var(--teal)",text:"Market study"}]:[])],
    tip:x=>{const r=rs[cl(Math.round(x)-1,0,n-1)];return `<b>Year ${r.y+1}</b><br>You ${pc(r.fcErr,1)} · consensus ${pc(r.consErr,1)}${r.ins?" · study "+pc(r.ins.err,1):""}`;}});
  plot($("#fgD"),{x:[0.7,n+0.3],y:[lo,1],y2:[0,lMax],h:230,xTicks:yt,xFmt:v=>"Year "+v,yFmt:v=>pc(v,0),y2Fmt:v=>pc(v,0),yFmtW:50,aria:"Fill rate and leftover share by year",
    series:[{type:"line",pts:rs.map(r=>[r.y+1,r.fill]),color:"var(--blue)"},{type:"line",pts:rs.map(r=>[r.y+1,r.leftPct]),color:"var(--amber)",dash:"6 4",w:2.5,ax:"y2"}],
    legend:[{color:"var(--blue)",text:"Fill rate (left axis)"},{color:"var(--amber)",dash:1,text:"Leftover share (right axis)"}],
    tip:x=>{const r=rs[cl(Math.round(x)-1,0,n-1)];return `<b>Year ${r.y+1}</b><br>Fill ${pc(r.fill,1)} · leftover ${pc(r.leftPct,1)}`;}});
  plot($("#fgE"),{x:[2.7,8.3],y:[0,lMaxM],h:230,xTicks:[3,4,5,6,7,8],xFmt:v=>MON[Math.round(v)],yFmtW:50,aria:"Lost sales by month",
    series:KEYS.map((k,i)=>({type:"line",pts:lm.map(x=>[x[0],x[i+1]]),color:COLOR[k]})),
    legend:KEYS.map(k=>({color:COLOR[k],text:NAME[k]})),
    tip:x=>{const q=lm[cl(Math.round(x)-3,0,5)];return `<b>${MON[q[0]]}</b><br>${KEYS.map((k,i)=>NAME[k]+" "+num(q[i+1],1)+"k").join(" · ")} lost`;}});
  wireShare();
  $("#again").addEventListener("click",()=>newGame({events:G.cfg.events,fire:G.cfg.fire,queue:G.cfg.queue,batch:G.cfg.batch,tb:G.cfg.tb,tbShare:G.cfg.tbShare,hybrid:G.cfg.hybrid,help:G.cfg.help,track:G.cfg.track,seed:""}));
  $("#replay").addEventListener("click",()=>newGame({events:G.cfg.events,fire:G.cfg.fire,queue:G.cfg.queue,batch:G.cfg.batch,tb:G.cfg.tb,tbShare:G.cfg.tbShare,hybrid:G.cfg.hybrid,help:G.cfg.help,track:G.cfg.track,seed:G.cfg.seed}));
  $("#home").addEventListener("click",()=>{G={phase:"start",cfg:{events:G.cfg.events,fire:G.cfg.fire,queue:G.cfg.queue,batch:G.cfg.batch,tb:G.cfg.tb,tbShare:G.cfg.tbShare,hybrid:G.cfg.hybrid,help:G.cfg.help,track:G.cfg.track,seed:""}};render();});
}

