/* ==== Yearly objectives, debriefs and challenge goals (Package C, R22, chunks Y1 and Y2): display only ====
 * Nothing here changes the game, its results, its board score or its codes. At the Coach and Planner help levels (Off, the real test, shows none of it) each year has one OBJECTIVE tied to a course topic,
 * shown in the Design room; the Board room says whether it was met and adds a DEBRIEF that explains the result with the year's own numbers; the final screen lists six CHALLENGE GOALS for the whole run.
 * Every objective is one of the five measures the board already scores, with a target taken from the board's own star thresholds (STAR_T), so a student can see the same number in the stars:
 *   year 1  Forecasting (Chapters 14 and 16)        forecast within 9% of what demand turned out to be            R.fcErr  <= 0.09   (the 4-star line)
 *   year 2  Service level and the critical ratio    serve at least 94% of demand (the 4-star line)                R.fill   >= 0.94
 *   year 3  The cost of leftover stock              leftovers at most 6% of the bikes received (4-star line)       R.leftPct<= 0.06
 *   year 4  Putting the trade-offs together         at least 72% of the profit perfect hindsight would have made   R.ratio  >= 0.72   (the 4-star line)
 * The debrief names what dominated the year (lost margin against leftover loss), says which way the forecast missed, and gives the critical ratio or the overage cost that the course teaches, all from lensBike
 * and the year's result R, so every sentence is true to the numbers. Challenge goals (any year unless stated): all four objectives met; fill of 97% or more; leftovers of 3% or less; a forecast within 5%;
 * 80% or more of the hindsight profit; and no year at a loss and no failed review. They are read from G.results, so nothing is stored.
 * tests/test_objectives.py checks each measure and goal against an independent evaluation of the same raw fields, every debrief sentence against the numbers, and the screens. */
const OBJS=[
  {id:"fc",topic:"Forecasting",chap:"Chapters 14 and 16",key:"fcErr",dir:"low",target:0.09,ask:"Forecast within 9% of what demand turns out to be",what:"forecast error",why:"An order is only as good as the forecast behind it: every point of error moves the order away from what demand needed."},
  {id:"fill",topic:"Service level and the critical ratio",chap:"Chapter 14",key:"fill",dir:"high",target:0.94,ask:"Serve at least 94% of demand",what:"demand served",why:"The critical ratio says how far above the average demand to order: the more a lost sale costs against a leftover bike, the higher the service level should be."},
  {id:"left",topic:"The cost of leftover stock",chap:"Chapters 2 and 14",key:"leftPct",dir:"low",target:0.06,ask:"Keep leftovers to 6% of the bikes received or less",what:"leftover share",why:"A leftover bike costs its price less what it clears for, plus the cost of holding it: ordering for a high service level means accepting some of them."},
  {id:"ratio",topic:"Putting the trade-offs together",chap:"the whole course",key:"ratio",dir:"high",target:0.72,ask:"Earn at least 72% of the profit perfect hindsight would have made",what:"share of the hindsight profit",why:"Profit leaks in four places: lost sales, leftovers, holding cost and the premiums paid for speed. The best year is the one that balances them."}];
const GOALS=[
  {id:"all",text:"Meet all four yearly objectives",test:rs=>rs.length>=4&&rs.slice(0,4).every((r,i)=>objMeasure(OBJS[i],r).met),when:"over the whole run"},
  {id:"svc",text:"Serve 97% of demand or more in a year",test:rs=>rs.some(r=>r.fill>=0.97-1e-9)},
  {id:"waste",text:"Keep leftovers to 3% of the bikes received or less in a year",test:rs=>rs.some(r=>r.leftPct<=0.03+1e-9)},
  {id:"fc5",text:"Forecast within 5% of demand in a year",test:rs=>rs.some(r=>r.fcErr<=0.05+1e-9)},
  {id:"cap",text:"Earn 80% of the hindsight profit or more in a year",test:rs=>rs.some(r=>r.ratio>=0.80-1e-9)},
  {id:"steady",text:"Never lose money and never fail a review",test:rs=>rs.length>0&&rs.every(r=>r.profit>0&&!r.failed),when:"in every year played"}];
const objOn=()=>G.cfg.help>=1;
const objPct=(v,d=1)=>num(v*100,d)+"%";
/** One objective's measure for a year's result: the value, and whether it was met. */
function objMeasure(o,R){const v=R[o.key];return {v,met:o.dir==="low"?v<=o.target+1e-9:v>=o.target-1e-9};}
function objDesignHTML(y){
  const o=OBJS[y];if(!o)return "";const prev=G.results[y-1],pm=prev&&OBJS[y-1]?objMeasure(OBJS[y-1],prev):null;
  return `<div class="card obj"><h3>Year ${y+1} objective: ${o.ask}</h3><p><b>Course topic:</b> ${o.topic} (${o.chap}). ${o.why}</p><p class="cap">This is a goal to practise on. It is not part of the board\u2019s score; the Board room says whether it was met and why.${pm?` Last year\u2019s objective (${OBJS[y-1].topic.toLowerCase()}) was ${pm.met?"met":"not met"}.`:""}</p></div>`;
}
/** The debrief for the year just closed: what happened, which way it leaned, and what the course says about it. All figures come from R and lensBike. */
function objDebrief(o,R){
  const fl=R.lostMargin,ov=R.over,big=fl>ov?"lost margin from stockouts":"the loss on leftover bikes",S=k=>lensBike(R,k),b=KEYS.map(S),bias=b.map(x=>({k:x.k,e:(R.fc[x.k]-R.meanDem[x.k])/R.meanDem[x.k]}));
  if(o.id==="fc"){
    const dir=bias.map(x=>`${NAME[x.k]} ${x.e>=0?"over":"under"} by ${num(Math.abs(x.e)*100,1)}%`).join(", ");
    return `The forecast missed by ${objPct(R.fcErr)} on average (${dir}). Too high a forecast leaves leftover bikes and too low loses sales; this year ${big} was the larger leak ($${num((fl>ov?fl:ov)/1000,2)}M against $${num((fl>ov?ov:fl)/1000,2)}M). In this game the analysts\u2019 consensus runs about 3.6% above true demand on average, so a forecast taken straight from it leans high.`;}
  if(o.id==="fill"){
    const c=b.map(x=>`${NAME[x.k]} ${num(x.cr,2)}`).join(" and ");
    return `${objPct(R.fill)} of demand was served. The critical ratio, Cu \u00f7 (Cu + Co), was ${c}: it is the chance of not running out that the best order aims for, so a ratio of ${num(Math.min(...b.map(x=>x.cr)),2)} or more means leaning above the average forecast. The larger leak this year was ${big}: $${num((fl>ov?fl:ov)/1000,2)}M against $${num((fl>ov?ov:fl)/1000,2)}M.`;}
  if(o.id==="left"){
    const c=b.map(x=>`${NAME[x.k]} $${num(x.co,0)}`).join(" and ");
    return `Leftovers were ${objPct(R.leftPct)} of the bikes received, and they cost $${num(ov/1000,2)}M against $${num(fl/1000,2)}M of margin lost to stockouts. The overage cost of one leftover bike, its cost less what it clears for, was ${c}. Holding that stock also cost $${num(R.hold/1000,2)}M this year. A lower leftover share is bought with a higher chance of running out, which is the trade the critical ratio makes.`;}
  const leaks=[["lost margin from stockouts",fl],["the loss on leftover bikes",ov],["holding cost",R.hold],["speed premiums and tariffs",R.prem]].sort((a,c)=>c[1]-a[1]);
  return `The year earned ${objPct(R.ratio)} of the profit perfect hindsight would have made. The leaks were $${num(fl/1000,2)}M of lost margin, $${num(ov/1000,2)}M on leftover bikes, $${num(R.hold/1000,2)}M of holding cost and $${num(R.prem/1000,2)}M of premiums; the biggest was ${leaks[0][0]}. Pulling the largest leak down without raising another is what the yearly objectives have been practising.`;
}
function objBoardHTML(R){
  const y=G.results.length-1,o=OBJS[y];if(!o)return "";const m=objMeasure(o,R);
  return `<div class="card obj"><h3>Year ${y+1} objective: ${m.met?"met":"not met"}</h3><p><b>${o.ask}.</b> Course topic: ${o.topic} (${o.chap}).</p><p>Your ${o.what}: <b>${objPct(m.v)}</b>; the target was ${o.dir==="low"?"at most ":"at least "}${objPct(o.target,0)}.</p><h4 class="sub4">Debrief</h4><p>${objDebrief(o,R)}</p><p class="cap">The objective is a goal to practise on and is not part of the board\u2019s score.</p></div>`;
}
function objFinalHTML(){
  const rs=G.results;if(!rs.length)return "";
  const done=GOALS.map(g=>({g,ok:g.test(rs)})),n=done.filter(x=>x.ok).length;
  const yrs=OBJS.slice(0,rs.length).map((o,i)=>({o,m:objMeasure(o,rs[i])}));
  return `<div class="card obj"><h3>Challenge goals: ${n} of ${GOALS.length} met</h3><p class="cap">Optional goals for the whole run. They are not part of the board\u2019s score or the title.</p><ul class="obj-goals">${done.map(x=>`<li class="${x.ok?"met":"open"}"><span aria-hidden="true">${x.ok?"\u2713":"\u25cb"}</span> <b>${x.ok?"Met":"Not met"}:</b> ${x.g.text}${x.g.when?` (${x.g.when})`:""}</li>`).join("")}</ul><h4 class="sub4">The yearly objectives</h4><ul class="obj-goals">${yrs.map((x,i)=>`<li class="${x.m.met?"met":"open"}"><span aria-hidden="true">${x.m.met?"\u2713":"\u25cb"}</span> <b>Year ${i+1}, ${x.o.topic.toLowerCase()}:</b> ${objPct(x.m.v)} against a target of ${x.o.dir==="low"?"at most ":"at least "}${objPct(x.o.target,0)}, ${x.m.met?"met":"not met"}.</li>`).join("")}</ul></div>`;
}
