/* ===== year close and board ===== */
// Converts the year's ledger into a result record R, board stars, the yearly review and the hindsight yardsticks.
/**
 * Closes the year: converts the ledger into one result record R and stores it in G.results.
 * Computes profit (including clearance of leftovers), the three hindsight yardsticks (perfect potential, lost margin, overstock loss),
 * service and inventory ratios, forecast accuracy, the five board ratings with the profit cap, the yearly review (failed / warned / fired),
 * the market-study verdict data and the best fixed plan in hindsight.
 * Identity checked by the tests: profit = perfect - lostMargin - over - holding - premiums - setup - fees - research.
 * Side effects: empties G.inv, pushes onto G.results. @returns {object} the new result record R.
 */
function closeYear(){
  const a=G.acc,D=G.D,R={y:G.y,left:{},md:{},perfect:0,lostMargin:0,over:0,upl:0};
  // Start from the fixed charges, then add each bike's results. prof = revenue + clearance of leftovers - goods received - holding - fees.
  const cc=contractCosts(G.prod,G.act);let prof=-G.led.setup-(G.led.run||0)-G.led.fees-G.led.research-(G.led.promo||0)-(G.led.hedge||0)-(G.led.resv||0)-cc.forfeit-cc.short+cc.rebate,prem=0,hold=0,rev=0,cogs=0,sold=0,dem=0,left=0,rec=0;
  KEYS.forEach(k=>{
    // Leftovers are cleared at the clearance price (md).
    // perfect = margin on all demand that exists WITHOUT the player's own levers (dem0), at the cheapest supplier, so levers cannot move the yardstick.
    // upl = margin on the extra (or lost) demand the levers themselves created, at list price. perfect + upl - lostMargin - over - costs = profit.
    // lostMargin = margin on demand not served; over = cost minus clearance on leftovers.
    const rt=(G.act&&G.act.ret&&G.act.ret[k])||null,cq=G.inv[k]+((a.clos&&a.clos[k])?a.clos[k].sold:0)+(rt?rt.q:0);const carried=PROD[k].policy&&G.y<3;   // stock of a product the policy orders carries into next year, valued at cost
    R.left[k]=cq;R.md[k]=carried?cq*costOf(k,PROD[k].onlyAt):yearEndRev(k,R,a,D)+(rt?rt.rev:0);if(rt)(R.ret=R.ret||{})[k]=rt;   // bikes returned to a supplier at the stop count as leftovers and their payment as markdown revenue
    prof+=a.rev[k]+R.md[k]-a.cogs[k]-a.hold[k];prem+=a.prem[k];hold+=a.hold[k];rev+=a.rev[k]+R.md[k];cogs+=a.cogs[k];
    sold+=a.sold[k];dem+=a.dem[k];left+=carried?0:cq;rec+=a.rec[k];
    const dem0=a.dem0?a.dem0[k]:a.dem[k];R.perfect+=(D[k].P-G.cmin[k])*dem0;R.upl+=(D[k].P-G.cmin[k])*(a.dem[k]-dem0);R.lostMargin+=(D[k].P-G.cmin[k])*a.lost[k];R.overK=R.overK||{};R.overK[k]=carried?0:(cq!==G.inv[k]?G.cmin[k]*cq-R.md[k]:(G.act&&DR.REAL?G.cmin[k]*G.inv[k]-R.md[k]:(G.cmin[k]-D[k].M)*G.inv[k]));R.over+=R.overK[k];
    if(carried){(G.carry=G.carry||{})[k]=cq;(G.carryVal=G.carryVal||{})[k]=R.md[k];}
    G.inv[k]=0;
  });
  if(tbOn()){const mdx={};KEYS.forEach(k=>{mdx[k]=R.md[k]-((G.act.ret&&G.act.ret[k])?G.act.ret[k].rev:0);});const rd=rsDue(G.act,a.recS||{},a.rev,mdx);if(rd.total>0){prof-=rd.total;R.rs=rd;}}   // (not the money buyback suppliers paid for returned bikes)   // a revenue-share contract: the supplier's cut of the year's sales and leftover revenue, a contract cost
  // A freight shock is nobody's fault, so the benchmark prices it in: a perfect manager would pay the cheapest post-shock cost for bikes arriving from the shock month on.
  R.shockAdj=0;R.shockInfo=(G.act&&G.act.shock)?{t0:G.act.shock.t0,S:G.act.shock.S}:null;
  if(R.shockInfo){const shK={};const sh=G.act.shock;KEYS.forEach(k=>{let pre=Infinity,post=Infinity;SUPS.forEach((s,i)=>{if(s.blocked||(PROD[k].onlyAt!=null&&i!==PROD[k].onlyAt))return;const c0=costOf(k,i);pre=Math.min(pre,c0);post=Math.min(post,c0+(s.L>=2?sh.S:0));});
    let dem=0;if(a.d0m)for(let t=sh.t0;t<12;t++)dem+=(a.d0m[k][t]||0);shK[k]=Math.max(0,post-pre)*dem;R.shockAdj+=shK[k];});R.perfect-=R.shockAdj;if(polOn())R.shockK=shK;}   // each product's share of the allowance, kept only when a product the policy runs is in the game
  // Headline results: fill rate (demand served), leftover share of bikes received, gross margin, and ratio = profit as a share of perfect hindsight.
  Object.assign(R,{profit:prof,prem,hold,setup:G.led.setup+(G.led.run||0),fees:G.led.fees,rev,cogs,sold,dem,leftTot:left,recTot:rec,
    fill:dem>0?sold/dem:1,leftPct:rec>0?left/rec:0,gm:rev-cogs,ratio:R.perfect>0?prof/R.perfect:0});
  R.acc=JSON.parse(JSON.stringify(a));R.Lreal=perKey(k=>G.L[k]);R.fc=G.fc0||G.fc;R.fcLive=G.fc;R.opts=G.opts.slice();R.ev=W().ev;R.D=D;
  // Forecast accuracy: compare the locked forecast (fc0) and the analyst consensus with the average realised monthly demand over the 6 season months.
  // Forecasts are judged against demand before any lever of the player's own (dem0), so a sale or promotion cannot spoil forecast accuracy.
  const mean=KEYS.map(k=>(a.dem0?a.dem0[k]:a.dem[k])/(PROD[k].allYear?12:6));R.meanDem=Object.fromEntries(KEYS.map((k,i)=>[k,mean[i]]));
  // The average miss (or, signed, the average bias) of a forecast over the bikes, each relative to its own mean demand. The sum runs in KEYS order and starts from 0, so for two bikes it is (a + b) / 2 exactly as before.
  const avgMiss=(F,signed)=>KEYS.reduce((t,k,i)=>t+(signed?(F[k]-mean[i]):Math.abs(F[k]-mean[i]))/mean[i],0)/KEYS.length;
  R.consensus=G.cons;
  const FC=G.fc0||G.fc;
  R.fcErr=avgMiss(FC,false);
  R.fcBias=avgMiss(FC,true);
  R.consBias=avgMiss(G.cons,true);
  R.promo=G.led.promo||0;R.hedge=G.led.hedge||0;R.contr=(G.led.resv||0)+cc.forfeit+cc.short+(R.rs?R.rs.total:0);R.rebate=cc.rebate;R.decisions=boardDecisions(R);{const seen={};R.late={n:0,q:0};G.hist.forEach(x=>(x.late||[]).forEach(l=>{R.late.q+=l.q;if(!seen[x.m+"|"+l.i]){seen[x.m+"|"+l.i]=1;R.late.n++;}}));}R.conc=a.conc?KEYS.reduce((t,k)=>t+a.conc[k],0):0;R.actLog=(G.act?G.act.log.slice():[]).concat(Object.keys(R.closeout||{}).map(k=>({m:11,txt:`Closeout of the ${NAME[k]}: ${num(R.closeout[k].sold,1)}k of ${num(R.closeout[k].q,1)}k sold over October to December at ${Math.round(R.closeout[k].disc*100)}% off${R.closeout[k].rest>0.05?`, ${num(R.closeout[k].rest,1)}k dumped at year end`:""}.`})));
  R.costPct=rev>0?(Math.max(0,prem-(R.shockAdj||0))+G.led.setup+(G.led.run||0)+G.led.fees+G.led.research+R.promo+R.hedge+R.contr)/rev:0;   // the board does not count the part of a freight shock that no manager could avoid (the same allowance the hindsight potential makes)
  if(polOn())boardView(R);   // a product the policy runs is in the game: the board scores the others alone, so its decision is what it would be without it
  // Board scoring: star() turns a higher-is-better metric into 1-5 stars, low() does the same for lower-is-better metrics (thresholds in STAR_T).
  const star=(v,t)=>v>=t[0]?5:v>=t[1]?4:v>=t[2]?3:v>=t[3]?2:1;
  const low=(v,t)=>v<=t[0]?5:v<=t[1]?4:v<=t[2]?3:v<=t[3]?2:1;
  R.starsRaw=[star(R.ratio,STAR_T.ratio),star(R.fill,STAR_T.fill),low(R.leftPct,STAR_T.left),low(R.fcErr,STAR_T.fc),low(R.costPct,STAR_T.cost)];
  R.starCap=(R.profitB!=null?R.profitB:R.profit)<=0?1:R.ratio<LOW_RATIO?2:R.ratio<FAIL_RATIO?3:5;   // nobody rates a weak year highly
  R.stars=R.starsRaw.map(s=>Math.min(s,R.starCap));
  R.votes=R.stars.filter(s=>s>=3).length;
  // Snapshot of the year's inputs and outputs for the Board, Final and lessons screens.
  R.note=G.note[G.y]||"";R.help=(G.helpAt&&G.helpAt[G.y])||0;R.cmin=Object.assign({},G.cmin);R.theme=themeOf(G.y).n;
  R.research=G.led.research;R.admin=G.led.setup+(G.led.run||0)+G.led.fees+G.led.research+R.promo+R.hedge;if(batchOn())R.run=G.led.run||0;
  R.m={};KEYS.forEach(k=>{R.m[k]={rev:a.rev[k]+R.md[k],cost:a.cogs[k]+a.hold[k],cogs:a.cogs[k],hold:a.hold[k],sold:a.sold[k],lost:a.lost[k],dem:a.dem[k],rec:a.rec[k],left:R.left[k]};});
  R.retCost=KEYS.reduce((s,k)=>s+(D[k].ret||0)*a.sold[k],0);R.bySup=a.bySup.slice();R.an=perKey(k=>G.an[k].slice());
  R.lostMonth=perKey(k=>G.hist.map(h=>h.lost[k]));
  // Monthly demand, and bikes available to sell (stock left plus units sold = stock carried in plus arrivals), for the Board room supply chart.
  R.demM=perKey(k=>G.hist.map(h=>h.dem[k]));R.availYou=perKey(k=>G.hist.map(h=>h.inv[k]+h.sold[k]+((h.clos&&h.clos[k])?h.clos[k].sold:0)));
  R.supL=SUPS.map(s=>s.L);R.preApril=G.hist.slice(0,3).reduce((s,h)=>KEYS.reduce((t,k)=>t+h.rec[k],s),0);   // for the badges: lead times this year, bikes delivered before April
  R.revCount=G.revs.length;R.revFees=G.revs.reduce((s,r)=>s+r.fee,0);
  R.revDelta=(G.revs.length&&G.plan0)?R.profit-replayDetail(G.plan0,baseAct()).profit:0;
  R.consErr=avgMiss(G.cons,false);
  R.ins=G.ins?{tier:G.ins.tier,cost:G.ins.cost,est:G.ins.est,lo:G.ins.lo,hi:G.ins.hi,alert:G.ins.alert,adopted:G.insAdopted,err:avgMiss(G.ins.est,false)}:null;
  // Memory effects: what novelty fade cost (demand lost x margin) and what learning saved (unit cost), versus a design with no history.
  R.fadeLoss=0;R.learnGain=0;
  if(R.opts.some(i=>streakOf(i,G.y)>0)){const Dn=calcDesignNoMemory(R.opts,G.y);KEYS.forEach(k=>{R.fadeLoss+=Math.max(0,Dn[k].mu-D[k].mu)*6*(D[k].P-G.cmin[k]);R.learnGain+=Math.max(0,Dn[k].c-D[k].c)*a.sold[k];});}
  const thm=themeOf(G.y);R.align=R.opts.map(i=>({n:OPTS[i].n,mk:(thm.mult&&thm.mult[OPTS[i].tag])||1}));
  // Best single fixed schedule with perfect foresight; the yardstick for 'best fixed plan'.
  const hs=hindsightSearch();R.bestFixed=hs.profit;R.hs=hs;   // keep the whole plan so the Board room can chart and compare it without searching again
  // Yearly review: a year fails if it loses money or captures under FAIL_RATIO of the hindsight potential.
  // Two failures end the game (when firing is on); the first is a formal warning.
  R.failed=(R.ratio<FAIL_RATIO||(R.profitB!=null?R.profitB:R.profit)<0);   // the board's profit: the Crossover is not part of the review
  const prevS=G.results.filter(r=>r.failed).length;R.strikes=prevS+(R.failed?1:0);
  R.fired=G.cfg.fire!==false&&R.strikes>=2;R.warned=G.cfg.fire!==false&&R.failed&&R.strikes===1;
  // No badge is awarded in a year that fails the board review (R.failed), so weak or idle play never collects badges.
  {const rsNow=G.results.concat([R]);R.badges=BADGES.filter(b=>b.scope==="year"&&!R.failed&&b.test(R,rsNow)).map(b=>b.id);R.newBadges=careerAward(G.cfg.track||"analyst",R.badges,{world:G.cfg.seed,help:R.help,year:G.y+1,events:G.cfg.events!==false,fire:G.cfg.fire!==false},id=>BADGE_PROOF[id]&&BADGE_PROOF[id](R,rsNow));}
  if(polOn())R.cross=polYear(R);   // the Crossover's year for the board: recorded now, while the year's state is still in place
  G.results.push(R);return R;
}
/**
 * calcDesign as if no option had ever been used before (temporarily hides G.optHist). Lets closeYear measure what novelty fade cost
 * and what learning saved.
 */
function calcDesignNoMemory(sel,y){const sv=G.optHist;G.optHist=[];const D=calcDesign(sel,y);G.optHist=sv;return D;}
/**
 * What each mid-season decision was really worth. The season is replayed on the same world exactly as it happened, and again with that one decision taken out;
 * the difference is its value ($ thousand). Event responses are also replayed under every other option, so the board can say what would have been better in hindsight.
 * Each entry keeps x, the Planner's expected profit change when the decision was made, so the board can tell a sound call that was unlucky from a poor call that was lucky.
 */
function boardDecisions(R){
  const a=G.act;if(!a)return closeoutVerdicts(R);
  const clone=()=>JSON.parse(JSON.stringify(a)),P=act=>replayDetail(G.prod,act).profit,full=P(a),out=[];
  (a.dec||[]).forEach(d=>{
    const e={kind:d.kind,type:d.type,m:d.m,txt:d.txt,x:d.x,v:0,isDef:!!d.isDef};
    if(d.kind==="exp"){const b=clone();b.exp.splice(d.j,1);e.v=full-P(b);}
    else if(d.kind==="spot"){const b=clone();b.spot=b.spot.filter((z,ix)=>!d.idx.includes(ix));e.v=full-P(b);}
    else if(d.kind==="sale"){const b=clone();b.sale[d.k]=null;e.v=full-P(b);}
    else if(d.kind==="carrier"){const b=clone();b.carrier=[0,0,0,0];e.v=full-P(b);}
    else if(d.kind==="contract"){const b=clone();b.contract[d.i]=null;e.ctype=d.ctype;e.i=d.i;
      if(d.ctype==="cap"){const cp=JSON.parse(JSON.stringify(G.prod)),cap=SUPS[d.i].cap;   // without the reservation the bikes above the base capacity could not have been made here
        for(let t=0;t<12;t++){const tot=KEYS.reduce((s,k)=>s+cp[d.i][k][t],0);if(tot>cap){const f=cap/tot;KEYS.forEach(k=>{cp[d.i][k][t]*=f;});}}e.v=full-replayDetail(cp,b).profit;}
      else if(d.ctype==="bb"){const rr=b.ret;if(rr)Object.keys(rr).forEach(k=>{const y=rr[k].by&&rr[k].by[d.i];if(y){rr[k].q-=y.q;rr[k].rev-=y.rev;delete rr[k].by[d.i];}});e.v=full-P(b);}   // without the contract: no price rise, and nothing returned to this supplier
      else e.v=full-P(b)+((a.saved&&a.saved[d.i])||0);}
    else if(d.kind==="event"){
      const withOpt=al=>{const b=clone();b.spot=b.spot.filter(z=>!z.ev);b.choice={type:d.type,opt:al.opt,m:d.m};al.spots.forEach(z=>b.spot.push(JSON.parse(JSON.stringify(z))));return P(b);};
      const wait=withOpt(d.alts[0]);e.alts=d.alts.map(al=>({opt:al.opt,label:al.label,x:al.x,v:withOpt(al)-wait}));e.v=e.alts.find(al=>al.opt===d.opt).v;e.opt=d.opt;}
    out.push(e);});
    return out.concat(closeoutVerdicts(R));
}
/** The board's verdict on a closeout (both tracks): what it earned against dumping the same bikes, counting the holding cost that dumping would also have paid. */
function closeoutVerdicts(R){const out=[];Object.keys(R.closeout||{}).forEach(k=>{const c=R.closeout[k],v=c.rev-c.hold-(clearRev(k,c.q,G.D)-G.D[k].h*c.q*OFF.months);out.push({kind:"closeout",m:11,txt:`Closeout of the ${NAME[k]}: ${num(c.sold,1)}k of ${num(c.q,1)}k sold over October to December at ${Math.round(c.disc*100)}% off`,x:v,v,isDef:false});});return out;}
/** Keeps a figure such as −$1.2M on one line. */
const nb=s=>`<span class="nw">${s}</span>`;
const DEC_T=150;   // $ thousand: below this a decision "made little difference"
/** The board's lens on each kind of decision: [member index, a sentence of principle that is true whatever the result]. */
const DEC_LENS={
  exp:[1,"Flying bikes in early is an operations call: it only pays when the shelf would otherwise be empty."],
  spot:[2,"Spot lots are expensive inventory. They pay only when demand is truly short and the bikes sell through."],
  sale:[3,"A price cut lifts volume, but every bike sold pays the discount, not just the surplus."],
  strike:[4,"A port strike tests how much delay you can afford and what insurance against it costs."],
  viral:[3,"A demand surge is a pricing and capacity question: raise the price, add supply, or hold."],
  discount:[3,"When a rival cuts price you can match, promote or hold, and each protects share differently."],
  freight:[4,"A freight-rate spike is a cost-control question: pay to lock it, pass it on, or absorb it."],
  carrier:[4,"A reliable carrier is insurance: it costs every bike and pays only when ships run late."],
  ccap:[2,"Reserved capacity only pays when your plan needs more than the base capacity; a deposit you barely use is mostly lost."],
  ctop:[4,"A take-or-pay commitment trades flexibility for a rebate: it pays when you would buy the committed volume anyway, and costs full price on every bike you commit to but do not take."],
  cqf:[1,"Flexibility pays when you revise a supplier more than once, but the premium is paid on every bike and you commit to most of your opening volume."],
  closeout:[2,"Selling leftovers over several months can beat dumping them in one go, if you can bear the holding cost."]};
/**
 * The board's reaction to one decision record from boardDecisions: which member speaks, a verdict tag with its colour, and a sentence or two.
 * The verdict separates the quality of the decision (the Planner's expectation x when it was made) from the outcome (v, what it was worth in the end).
 * @returns {{who:number,tag:string,cls:string,line:string}}
 */
function decisionVoice(d){
  const T=DEC_T,m=v=>nb(sgn$(v)),mag=v=>nb(sgn$(Math.abs(v)).replace("+","")),lens=DEC_LENS[d.kind==="event"?d.type:d.kind==="contract"?"c"+d.ctype:d.kind]||[0,""];
  let tag,cls,line;
  if(d.kind==="contract"&&d.ctype!=="top"){
    if(d.v>=T){tag="Paid off";cls="g";line=`The contract paid for itself: it was worth ${mag(d.v)}.`;}
    else if(d.v<=-T){tag="Unused insurance";cls="a";line=`You paid ${mag(d.v)} for protection you did not need. That is what insurance costs; weigh it against the odds of needing it.`;}
    else{tag="Little difference";cls="";line=`The contract made little difference (${m(d.v)}).`;}
  }else if(d.kind==="event"&&d.isDef){
    const best=(d.alts||[]).filter(z=>z.opt!==d.opt).sort((p,q)=>q.v-p.v)[0];
    if(best&&best.v>=2*T){tag="Missed chance";cls="a";line=`You held steady. In hindsight "${best.label}" would have added ${mag(best.v)}.`;}
    else{tag="Held steady";cls="g";line="You held steady, and in hindsight nothing on the table would have done much better.";}
  }else{
    const q=d.x>=T?"G":d.x<=-T?"B":"N",o=d.v>=T?"W":d.v<=-T?"L":"Z";
    if(o==="Z"){tag="Little difference";cls="";line=`This made little difference to the year (${m(d.v)}).`;}
    else if(o==="W"&&q==="B"){tag="Lucky break";cls="a";line=`It worked out (${mag(d.v)}), but the numbers did not support it when you made it. Do not count on that luck.`;}
    else if(o==="W"&&q==="N"){tag="Paid off";cls="g";line=`A small bet that paid off (${mag(d.v)}).`;}
    else if(o==="W"){tag="Paid off";cls="g";line=`That paid off: it added ${mag(d.v)}, and the numbers supported it when you made it.`;}
    else if(q==="G"){tag="Sound but unlucky";cls="a";line=`A sound call that went against you: it cost ${mag(d.v)}, but on what you knew it was reasonable.`;}
    else if(q==="N"){tag="Close call lost";cls="a";line=`A close call that went the wrong way and cost ${mag(d.v)}.`;}
    else{tag="Costly mistake";cls="r";line=`The numbers warned against this, and it cost ${mag(d.v)}.`;}
    if(d.kind==="event"&&d.alts){const best=d.alts.slice().sort((p,q2)=>q2.v-p.v)[0];
      if(best.opt!==d.opt&&best.v-d.v>=2*T)line+=` In hindsight "${best.label}" would have been ${mag(best.v-d.v)} better.`;
      else if(best.opt===d.opt)line+=" Nothing else on the table would have done better.";}
  }
  return {who:lens[0],tag,cls,line:line+" "+lens[1]};
}
/** The chair's summary of all the mid-season decisions: how many paid off, how many cost money, what they were worth together, and how many were sound on what you knew. */
function decisionSummary(L){
  const T=DEC_T,act=L.filter(d=>!(d.kind==="event"&&d.isDef)),net=act.reduce((s,d)=>s+d.v,0);
  const good=act.filter(d=>d.v>=T).length,bad=act.filter(d=>d.v<=-T).length,sound=act.filter(d=>d.x>=-T||(d.kind==="contract"&&d.ctype!=="top")).length;   // a contract is insurance: its expected value is its cost, so it is not judged on that
  if(!act.length)return `You made ${L.length} decision${L.length>1?"s":""} this season and chose to hold steady each time. The board notes the restraint and has marked where it cost you.`;
  return `You made ${act.length} active decision${act.length>1?"s":""} this season: ${good} added value, ${bad} cost money, and the rest made little difference. Together they were worth about ${nb(sgn$(net))} (the effects overlap, so treat the total as a guide). On what you knew when you made them, ${sound} of ${act.length} were sound.`;
}
/** HTML for the board's section on mid-season decisions, or "" when there were none. */
function decisionsHTML(R){
  const L=R.decisions||[];if(!L.length)return "";
  return `<div class="card"><h3>The board on your decisions</h3><p class="cap">Each choice is judged two ways: what it was worth in the end (the season replayed without it) and whether it was sound on what the Planner's maths said when you made it.</p>
    <div class="dec"><div class="dwho">${peopleAvatar(peopleId(BOARD[0].who),"neutral",60)}<span class="pf-dn"><b>${BOARD[0].who}</b><span class="role">${BOARD[0].role}</span></span></div><div><p>${decisionSummary(L)}</p></div></div>
    ${L.map(d=>{const v=decisionVoice(d),b=BOARD[v.who];return `<div class="dec"><div class="dwho">${peopleAvatar(peopleId(b.who),v.cls==="g"?"smile":v.cls?"concern":"neutral",60)}<span class="pf-dn"><b>${b.who}</b><span class="role">${b.role}</span></span></div><div><div class="dhead"><b>${MON[Math.min(d.m,11)]}: ${esc(d.txt)}</b> <span class="chip ${v.cls}">${v.tag}</span></div><p>${v.line}</p><p class="tag2">${d.kind==="event"&&d.isDef?"":`Worth ${nb(sgn$(d.v))} against not doing it. `}${d.kind==="closeout"?"":`The Planner's expectation when you chose: ${nb(sgn$(d.x))}.`}</p></div></div>`;}).join("")}</div>`;
}
/**
 * One-sentence board-member comment for a result.
 * @param {number} i - member index (0 profit, 1 service, 2 inventory, 3 forecasting, 4 cost control). @param {object} R - the year's result.
 * The sentence matches the member's UNCAPPED star rating; if the profit cap lowered the rating, an explanation is appended.
 */
function memberComment(i,R){
  const s=(R.starsRaw||R.stars)[i],f=x=>pc(x,0);
  const T=[
    [`Profit of ${M$(R.profit)} is only ${f(R.ratio)} of what perfect hindsight would have earned. We left a lot on the table.`,`${f(R.ratio)} of the hindsight potential is below what I expected.`,`We captured ${f(R.ratio)} of the potential. Acceptable, with room to improve.`,`Good result: ${f(R.ratio)} of the hindsight potential.`,`Excellent. ${f(R.ratio)} of everything this market offered.`],
    [`Customers went unserved: only ${f(R.fill)} of demand was filled.`,`${art(f(R.fill),1)} ${f(R.fill)} fill rate means too many empty shelves.`,`${f(R.fill)} of demand filled. Fair, but dealers noticed gaps.`,`Dealers are happy with ${art(f(R.fill))} ${f(R.fill)} fill rate.`,`Superb service: ${f(R.fill)} of demand filled.`],
    [`${f(R.leftPct)} of what we received was left over. That is a lot of cash in clearance stock.`,`Leftover stock at ${f(R.leftPct)} hurts margins.`,`Leftover stock was ${f(R.leftPct)}. Tolerable.`,`Lean inventory: only ${f(R.leftPct)} left over.`,`Almost nothing left over (${f(R.leftPct)}). Very tidy.`],
    [`Your forecast missed actual demand by ${f(R.fcErr)} on average. That drives every other problem.`,`${art(f(R.fcErr),1)} ${f(R.fcErr)} forecast miss is too large.`,`Forecast missed by ${f(R.fcErr)}. Middling.`,`Forecast within ${f(R.fcErr)}. Strong.`,`Forecast within ${f(R.fcErr)}. Impressive judgment.`],
    [`Speed premiums, fees and research ate ${f(R.costPct)} of revenue. Too much.`,`${f(R.costPct)} of revenue went to premiums, fees and research. Look for savings.`,`Premiums, fees and research were ${f(R.costPct)} of revenue. Reasonable.`,`Premiums, fees and research held to ${f(R.costPct)} of revenue. Disciplined.`,`Premiums, fees and research only ${f(R.costPct)} of revenue. Very efficient.`]];
  let base=T[i][s-1];
  if(R.recTot<=0){if(i===1)base="No bikes arrived, so none of your customers were served.";if(i===2)base="You never received a single bike, so there was no inventory to manage.";if(i===4)base="There was no revenue to measure cost control against.";}
  if(R.cross)base+=" "+polRemark(i,R);   // each board member also weighs in on the Crossover, in their own area
  if(R.starsRaw&&R.starsRaw[i]>R.stars[i])base+=(R.profitB!=null?R.profitB:R.profit)<=0?" But with no profit to show for it, the board cannot give you credit.":` But with profit at only ${f(R.ratio)} of the potential, the board cannot rate this year above ${R.starCap} star${R.starCap>1?"s":""}.`;
  return base;
}

