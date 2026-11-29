/* ==== Practice problems from the player's own year (Package C, R45, chunk P1): a Board room card, display only ====
 * Nothing here changes the game, its results or its codes. After a year closes, the card turns the year's own numbers into textbook problems, each with a worked solution, so a student can practise the same
 * calculation by hand that the game has just done. P1 has three problem types (more are chunk P2):
 *   1. The best order (one bike, chosen with two buttons): underage cost Cu = price - cost, overage cost Co = cost - leftover value, critical ratio Cu / (Cu + Co), the z that has that probability below it, and the
 *      order Q* = mean + z x standard deviation. The numbers are the ones the Course lens uses (lensBike): the cheapest open supplier's cost, the clearance value, the analysts' consensus forecast over six selling months.
 *   2. How the player's own order did: with z = (Q - mean) / sd, the chance demand was at or below the order Phi(z), the expected lost sales sd x L(z) (L is the loss function) and the expected leftovers
 *      Q - mean + expected lost sales, set beside what actually happened in the year (one draw from that demand).
 *   3. Pooling: two independent demands with their own means and spreads combine to a spread of sqrt(sd1^2 + sd2^2), so the combined coefficient of variation is smaller than either bike's.
 * ROUNDING, so that a student's hand calculation from the printed numbers gives the printed answers: the inputs are rounded as they are shown (dollars to whole dollars, thousands of bikes to one decimal, spreads
 * to whole percents) BEFORE anything is worked out, z is rounded to two decimals as a table lookup would be, and Phi and the loss function are printed to four decimals and used as printed.
 * Each problem carries its inputs and answers as data attributes (data-in, data-ans) for tests/test_problems.py, which solves every problem again with its own normal distribution and compares.
 * CHUNK P2 adds four more types and a copy button on every problem:
 *   4. Order-up-to (one bike): the monthly forecast and an ASSUMED month-to-month spread of 20% (the game has no monthly spread of its own to borrow), the lead time of the supplier that delivered most, and an in-stock
 *      probability of 97.5% (z = 1.96): demand over lead time + 1 months, the level S = that + z x sd x sqrt(L + 1), the safety stock, and the stock on order mu L. The same model as the Guide calculator.
 *   5. Little's Law on the water: the supplier that delivered most delivered X thousand bikes over the year, evenly; at a lead time of L months the average number of bikes on the water is (X / 12) x L.
 *   6. Inventory turns of a real bike maker: Giant Manufacturing's 2025 cost of revenue and opening and closing inventory (NT$ million, S&P Global through stockanalysis.com; the same page the benchmark in the Year in flow card
 *      cites): average inventory, turns = cost of sales / average inventory, days of stock = 365 / turns, and the turns if average inventory were 10% lower.
 *   7. The order size (EOQ, one bike): the year's sales as annual demand, the game's setup cost per production run (RUN.S) and the bike's holding cost a bike a month times twelve: EOQ = sqrt(2 D S / h), the runs a year, and the
 *      yearly setup and holding costs, which are nearly equal at the EOQ.
 *   COPY: each problem has two buttons, one that copies the problem and one that also copies its worked solution, as plain text. It uses the browser's clipboard where it is allowed and a hidden text box where it is not.
 * The problems use textbook formulas and the game's own numbers: no class handout material, and they are practice, not graded work (the card says so). */
const PROB={open:false,bike:KEYS[0],R:null};
const prR=(x,d)=>{const f=Math.pow(10,d);return Math.round(x*f)/f;};
const prD=x=>"$"+num(x,0),prK=x=>num(x,1)+"k",prP=(x,d=1)=>num(x*100,d)+"%";
const prN=(x,d)=>Number(x).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});   // with thousands separators, so a big figure reads the same everywhere
const GIANT25={cogs:48317,inv0:26483,inv1:20282};   // NT$ million, FY2025: cost of revenue, inventory at the start and at the end of the year
/** One bike's inputs for the year just closed, rounded as they are shown. */
function probInputs(R,k){
  const b=lensBike(R,k);
  return {k,P:Math.round(b.P),c:Math.round(b.cost),s:Math.round(b.clr),mu:prR(b.mu,1),cvp:Math.round(b.cv*100),Q:prR(b.Q,1),lost:prR(b.lost,1),left:prR(b.left,1),dem:prR(b.dem,1),muM:prR(R.fc[k],1),sold:prR(b.sold,1),h:prR(R.D[k].h,2)};
}
/** Problem 1 for one bike: the critical ratio and the best order. Returns { inp, ans } with the numbers the worked solution prints. */
function probBest(inp){
  const cu=inp.P-inp.c,co=inp.c-inp.s,sd=prR(inp.mu*inp.cvp/100,2);
  if(!(cu>0&&co>0))return {inp,ans:null,cu,co,sd};
  const cr=prR(cu/(cu+co),4),z=prR(invN(cl(cr,0.001,0.999)),2),Qs=prR(inp.mu+z*sd,1);
  return {inp,cu,co,sd,ans:{cr,z,Qs,diff:prR(inp.Q-Qs,1)}};
}
/** Problem 2 for one bike: how the player's own order did against the same demand. */
function probOwn(inp){
  const sd=prR(inp.mu*inp.cvp/100,2),z=prR((inp.Q-inp.mu)/sd,2),Ph=prR(lensPhi(z),4),Lz=prR(lensLoss(z),4),eLost=prR(sd*Lz,1),eLeft=prR(inp.Q-inp.mu+eLost,1);
  return {inp,sd,ans:{z,Ph,Lz,eLost,eLeft}};
}
/** Problem 3: pooling the two bikes. */
function probPool(a,b){
  const sa=prR(a.mu*a.cvp/100,2),sb=prR(b.mu*b.cvp/100,2),mu=prR(a.mu+b.mu,1),sd=prR(Math.sqrt(sa*sa+sb*sb),2),cv=prR(sd/mu,4);
  return {a,b,sa,sb,mu,sd,ans:{mu,sd,cv,cvLess:prR(Math.max(a.cvp,b.cvp)/100-cv,4)}};
}
const prSol=(steps,final)=>`<details class="pr-sol"><summary>Show the worked solution</summary><ol class="pr-steps">${steps.map(t=>`<li>${t}</li>`).join("")}</ol><p class="pr-ans"><b>Answer.</b> ${final}</p></details>`;
function probHTML1(p){
  const i=p.inp,nm=NAME[i.k];
  const st=`<p>A ${nm} sells for ${prD(i.P)} a bike. The cheapest open supplier delivers it for ${prD(i.c)}, and a bike left over at the end of the season clears for ${prD(i.s)}. Season demand is uncertain and roughly normal, with a mean of ${prK(i.mu)} bikes and a standard deviation of ${num(p.sd,2)}k (${i.cvp}% of the mean).</p><ol type="a" class="pr-q"><li>What does one lost sale cost, and what does one leftover bike cost?</li><li>What is the critical ratio?</li><li>What order size maximizes expected profit?</li></ol>`;
  if(!p.ans)return `<article class="pr" data-pr="best" data-in='${JSON.stringify(i)}'><h4>Problem 1: the best order for the ${nm}</h4>${st}<p class="tag2">This year a bike cost no less than it sold for, or no more than it cleared for, so no order size has a critical ratio between 0 and 1. Try the other bike.</p></article>`;
  const a=p.ans,steps=[`Underage cost (a lost sale) Cu = price \u2212 cost = ${prD(i.P)} \u2212 ${prD(i.c)} = <b>${prD(p.cu)}</b>. Overage cost (a leftover bike) Co = cost \u2212 leftover value = ${prD(i.c)} \u2212 ${prD(i.s)} = <b>${prD(p.co)}</b>.`,
    `Critical ratio = Cu \u00f7 (Cu + Co) = ${prD(p.cu)} \u00f7 ${prD(p.cu+p.co)} = <b>${num(a.cr,4)}</b> (${prP(a.cr)}).`,
    `Find z, the standard normal value with probability ${num(a.cr,4)} below it (a normal table, or NORM.S.INV in a spreadsheet): z = <b>${num(a.z,2)}</b>.`,
    `Best order Q* = mean + z \u00d7 sd = ${prK(i.mu)} + ${num(a.z,2)} \u00d7 ${num(p.sd,2)}k = <b>${prK(a.Qs)}</b>.`];
  const fin=`Order ${prK(a.Qs)} bikes. The critical ratio is ${prP(a.cr)}, so there is a ${prP(a.cr)} chance that demand is at or below that order. In the year the order was ${prK(i.Q)}, ${Math.abs(a.diff)<0.05?"the same as the best order":(a.diff>0?"above":"below")+" the best order"+(Math.abs(a.diff)<0.05?"":" by "+prK(Math.abs(a.diff)))}.`;
  return `<article class="pr" data-pr="best" data-in='${JSON.stringify(i)}' data-ans='${JSON.stringify(a)}'><h4>Problem 1: the best order for the ${nm}</h4>${st}${prSol(steps,fin)}</article>`;
}
function probHTML2(p){
  const i=p.inp,nm=NAME[i.k],a=p.ans;
  const st=`<p>Use the same demand for the ${nm}: mean ${prK(i.mu)}, standard deviation ${num(p.sd,2)}k, roughly normal. The order that season was ${prK(i.Q)} bikes.</p><ol type="a" class="pr-q"><li>What was the chance that demand was at or below the order?</li><li>How many sales were expected to be lost?</li><li>How many bikes were expected to be left over?</li></ol>`;
  const steps=[`z = (order \u2212 mean) \u00f7 sd = (${prK(i.Q)} \u2212 ${prK(i.mu)}) \u00f7 ${num(p.sd,2)}k = <b>${num(a.z,2)}</b>.`,
    `The chance demand is at or below the order is \u03a6(z) = \u03a6(${num(a.z,2)}) = <b>${num(a.Ph,4)}</b> (${prP(a.Ph)}), from a normal table.`,
    `Expected lost sales = sd \u00d7 L(z), where L is the standard normal loss function: L(${num(a.z,2)}) = ${num(a.Lz,4)}, so ${num(p.sd,2)}k \u00d7 ${num(a.Lz,4)} = <b>${prK(a.eLost)}</b>.`,
    `Expected leftovers = order \u2212 mean + expected lost sales = ${prK(i.Q)} \u2212 ${prK(i.mu)} + ${prK(a.eLost)} = <b>${prK(a.eLeft)}</b>.`];
  const fin=`A ${prP(a.Ph)} chance that demand did not exceed the order; ${prK(a.eLost)} of lost sales and ${prK(a.eLeft)} of leftovers expected. In the year itself (one draw from that demand) the game recorded ${prK(i.lost)} of lost sales and ${prK(i.left)} of leftovers, from demand of ${prK(i.dem)}.`;
  return `<article class="pr" data-pr="own" data-in='${JSON.stringify(i)}' data-ans='${JSON.stringify(a)}'><h4>Problem 2: how the ${nm} order did</h4>${st}${prSol(steps,fin)}</article>`;
}
function probHTML3(p){
  const a=p.a,b=p.b,r=p.ans,na=NAME[a.k],nb=NAME[b.k];
  const st=`<p>The ${na} and the ${nb} are ordered separately, and their demands are independent. ${na}: mean ${prK(a.mu)}, standard deviation ${num(p.sa,2)}k (${a.cvp}%). ${nb}: mean ${prK(b.mu)}, standard deviation ${num(p.sb,2)}k (${b.cvp}%).</p><ol type="a" class="pr-q"><li>What are the mean and standard deviation of their combined demand?</li><li>What is the combined coefficient of variation (standard deviation \u00f7 mean)?</li><li>By how many percentage points is it below the more uncertain bike\u2019s?</li></ol>`;
  const steps=[`Means add: ${prK(a.mu)} + ${prK(b.mu)} = <b>${prK(r.mu)}</b>.`,`Variances add when demands are independent, so sd = \u221a(${num(p.sa,2)}\u00b2 + ${num(p.sb,2)}\u00b2) = <b>${num(r.sd,2)}k</b>.`,
    `Combined CV = sd \u00f7 mean = ${num(r.sd,2)}k \u00f7 ${prK(r.mu)} = <b>${prP(r.cv,2)}</b>.`,`The more uncertain bike has a CV of ${Math.max(a.cvp,b.cvp)}%, so the combined figure is <b>${num(r.cvLess*100,2)}</b> percentage points lower.`];
  const fin=`Combined demand has a mean of ${prK(r.mu)} and a standard deviation of ${num(r.sd,2)}k, a CV of ${prP(r.cv,2)}, which is ${num(r.cvLess*100,2)} points below the more uncertain bike\u2019s ${Math.max(a.cvp,b.cvp)}%: pooling makes demand steadier.`;
  return `<article class="pr" data-pr="pool" data-in='${JSON.stringify({a,b})}' data-ans='${JSON.stringify(r)}'><h4>Problem 3: two bikes together</h4>${st}${prSol(steps,fin)}</article>`;
}
/** The supplier that delivered most bikes in the year, with its lead time in months, or null if the year did not record them. */
function probMainSupplier(R){
  const by=(R.acc&&R.acc.bySup)||[];if(!by.length||!R.supL)return null;let bi=0;by.forEach((q,i)=>{if(q>by[bi])bi=i;});
  if(!(by[bi]>0)||R.supL[bi]==null)return null;
  return {i:bi,name:SUPS[bi].n,L:prR(R.supL[bi],1),bikes:prR(by[bi],1)};
}
const PR_Z975=1.96;   // the standard normal value with 97.5% below it
/** Problem 4: the order-up-to level for one bike. The spread of 20% a month is an assumption the problem states. */
function probOUT(R,inp){
  const sup=probMainSupplier(R);if(!sup)return {inp,ans:null};
  const L=Math.max(0,Math.round(sup.L)),mu=inp.muM,sd=prR(mu*0.2,2),cover=prR(mu*(L+1),1),sP=prR(sd*Math.sqrt(L+1),2),ss=prR(PR_Z975*sP,1),S=prR(cover+ss,1),pipe=prR(mu*L,1);
  return {inp,sup,L,mu,sd,ans:{cover,sP,ss,S,pipe}};
}
/** Problem 5: Little's Law for the bikes on the water from the supplier that delivered most. */
function probLittle(R){
  const sup=probMainSupplier(R);if(!sup)return {ans:null};
  const rate=prR(sup.bikes/12,2),inT=prR(rate*sup.L,1);return {sup,ans:{rate,inT}};
}
/** Problem 6: inventory turns of a real bike maker (Giant Manufacturing, 2025). */
function probTurns(){
  const g=GIANT25,avg=prR((g.inv0+g.inv1)/2,1),t=prR(g.cogs/avg,2),d=Math.round(365/t),avg2=prR(avg*0.9,1),t2=prR(g.cogs/avg2,2);
  return {g,ans:{avg,t,d,avg2,t2}};
}
/** Problem 7: the economic order quantity for one bike, with the year's sales as annual demand. */
function probEOQ(inp){
  const D=inp.sold*1000,S=RUN.S*1000,h=prR(inp.h*12,2);if(!(D>0&&h>0))return {inp,ans:null};
  const Qk=prR(Math.sqrt(2*D*S/h)/1000,1),runs=prR(inp.sold/Qk,2),setup=prR(runs*S/1e6,2),hold=prR(Qk*1000/2*h/1e6,2);
  return {inp,D,S,h,ans:{Qk,runs,setup,hold}};
}
function probHTML4(p){
  const i=p.inp,nm=NAME[i.k];
  if(!p.ans)return `<article class="pr" data-pr="out" data-in='${JSON.stringify(i)}'><h4>Problem 4: the order-up-to level for the ${nm}</h4><p class="tag2">This year\u2019s results do not record which supplier delivered most, so this problem cannot be built.</p></article>`;
  const a=p.ans,st=`<p>The ${nm} is ordered once a month and sells about ${prK(p.mu)} bikes a month. Suppose demand in a month has a standard deviation of 20% of that, ${num(p.sd,2)}k (an assumption, not a figure from the game), and is roughly normal. The supplier that delivered most this year, ${p.sup.name}, takes ${p.L} month${p.L===1?"":"s"} to deliver. The aim is an in-stock probability of 97.5% (z = ${num(PR_Z975,2)}).</p><ol type="a" class="pr-q"><li>How much demand must one order cover?</li><li>What is the order-up-to level?</li><li>How much of it is safety stock, and how many bikes are on order on average?</li></ol>`;
  const steps=[`An order placed now arrives after ${p.L} month${p.L===1?"":"s"}, so it must cover the demand of lead time + 1 = ${p.L+1} months: ${prK(p.mu)} \u00d7 ${p.L+1} = <b>${prK(a.cover)}</b>.`,
    `The spread of that demand is sd \u00d7 \u221a(lead time + 1) = ${num(p.sd,2)}k \u00d7 \u221a${p.L+1} = <b>${num(a.sP,2)}k</b>.`,
    `Safety stock = z \u00d7 that spread = ${num(PR_Z975,2)} \u00d7 ${num(a.sP,2)}k = <b>${prK(a.ss)}</b>.`,
    `Order-up-to level S = demand to cover + safety stock = ${prK(a.cover)} + ${prK(a.ss)} = <b>${prK(a.S)}</b>.`,
    `Stock on order averages monthly demand \u00d7 lead time = ${prK(p.mu)} \u00d7 ${p.L} = <b>${prK(a.pipe)}</b>.`];
  const fin=`Order up to ${prK(a.S)} each month: ${prK(a.cover)} to cover the lead time plus a month, plus ${prK(a.ss)} of safety stock. About ${prK(a.pipe)} is on order at any time. The Guide\u2019s calculator How much to order every month does the same sums with sliders.`;
  return `<article class="pr" data-pr="out" data-in='${JSON.stringify(i)}' data-ans='${JSON.stringify(a)}'><h4>Problem 4: the order-up-to level for the ${nm}</h4>${st}${prSol(steps,fin)}</article>`;
}
function probHTML5(p){
  if(!p.ans)return `<article class="pr" data-pr="little"><h4>Problem 5: bikes on the water</h4><p class="tag2">This year\u2019s results do not record which supplier delivered most, so this problem cannot be built.</p></article>`;
  const a=p.ans,s=p.sup,st=`<p>${s.name} delivered ${prK(s.bikes)} bikes over the year, both models together, at a steady pace, and takes ${s.L} month${s.L===1?"":"s"} to deliver.</p><ol type="a" class="pr-q"><li>How many thousand bikes a month is that?</li><li>On average, how many bikes were on the water from that supplier?</li></ol>`;
  const steps=[`Flow rate R = ${prK(s.bikes)} \u00f7 12 months = <b>${num(a.rate,2)}k a month</b>.`,`Little\u2019s Law: average inventory I = R \u00d7 T, the flow rate times the time in the system. Here T is the lead time: I = ${num(a.rate,2)}k \u00d7 ${s.L} months = <b>${prK(a.inT)}</b>.`];
  const fin=`${num(a.rate,2)}k bikes a month, and on average ${prK(a.inT)} bikes on the water from ${s.name}. The Year in flow card shows the same idea for every bike in the game.`;
  return `<article class="pr" data-pr="little" data-in='${JSON.stringify({name:s.name,bikes:s.bikes,L:s.L})}' data-ans='${JSON.stringify(a)}'><h4>Problem 5: bikes on the water</h4>${st}${prSol(steps,fin)}</article>`;
}
function probHTML6(p){
  const g=p.g,a=p.ans,st=`<p>Giant Manufacturing, the world\u2019s largest bicycle maker, reported a cost of revenue of NT$${prN(g.cogs,0)} million for 2025. Its inventory was NT$${prN(g.inv0,0)} million at the start of the year and NT$${prN(g.inv1,0)} million at the end.${R("giant26")}</p><ol type="a" class="pr-q"><li>What was its average inventory?</li><li>What were its inventory turns, and how many days of stock is that?</li><li>What would the turns have been if average inventory had been 10% lower?</li></ol>`;
  const steps=[`Average inventory = (opening + closing) \u00f7 2 = (${prN(g.inv0,0)} + ${prN(g.inv1,0)}) \u00f7 2 = <b>${prN(a.avg,1)}</b> million.`,`Inventory turns = cost of sales \u00f7 average inventory = ${prN(g.cogs,0)} \u00f7 ${prN(a.avg,1)} = <b>${num(a.t,2)}</b> a year.`,`Days of stock = 365 \u00f7 turns = 365 \u00f7 ${num(a.t,2)} = <b>${a.d} days</b>.`,`With average inventory 10% lower, ${prN(a.avg,1)} \u00d7 0.9 = ${prN(a.avg2,1)} million, and the turns are ${prN(g.cogs,0)} \u00f7 ${prN(a.avg2,1)} = <b>${num(a.t2,2)}</b>.`];
  const fin=`Average inventory NT$${prN(a.avg,1)} million; ${num(a.t,2)} turns a year, about ${a.d} days of stock; ${num(a.t2,2)} turns with 10% less inventory. The Year in flow card sets the player\u2019s own turns beside this figure.`;
  return `<article class="pr" data-pr="turns" data-in='${JSON.stringify(g)}' data-ans='${JSON.stringify(a)}'><h4>Problem 6: inventory turns of a real bike maker</h4>${st}${prSol(steps,fin)}</article>`;
}
function probHTML7(p){
  const i=p.inp,nm=NAME[i.k];
  if(!p.ans)return `<article class="pr" data-pr="eoq" data-in='${JSON.stringify(i)}'><h4>Problem 7: the order size for the ${nm}</h4><p class="tag2">No ${nm} was sold this year, so there is no annual demand to size an order from.</p></article>`;
  const a=p.ans,st=`<p>Take the ${nm}\u2019s sales this year, ${prK(i.sold)} bikes, as annual demand D. Each production run costs ${M$(RUN.S)} to set up (S), and holding one bike costs $${num(i.h,2)} a month, $${num(p.h,2)} a year (h).</p><ol type="a" class="pr-q"><li>What is the economic order quantity?</li><li>How many runs a year is that?</li><li>What are the yearly setup cost and the yearly holding cost at that order size?</li></ol>`;
  const steps=[`EOQ = \u221a(2 \u00d7 D \u00d7 S \u00f7 h) = \u221a(2 \u00d7 ${prN(p.D,0)} \u00d7 ${prN(p.S,0)} \u00f7 ${num(p.h,2)}) = <b>${prK(a.Qk)}</b> bikes a run.`,`Runs a year = D \u00f7 EOQ = ${prK(i.sold)} \u00f7 ${prK(a.Qk)} = <b>${num(a.runs,2)}</b>.`,`Yearly setup cost = runs \u00d7 S = ${num(a.runs,2)} \u00d7 ${M$(RUN.S)} = <b>$${num(a.setup,2)}M</b>.`,`Yearly holding cost = EOQ \u00f7 2 \u00d7 h = ${prK(a.Qk)} \u00f7 2 \u00d7 $${num(p.h,2)} = <b>$${num(a.hold,2)}M</b>.`];
  const fin=`Order ${prK(a.Qk)} bikes a run, ${num(a.runs,2)} runs a year, with $${num(a.setup,2)}M of setup cost and $${num(a.hold,2)}M of holding cost: nearly equal, as they are at the best order size. The Guide\u2019s order size card shows how the cost curve is flat near the best size.`;
  return `<article class="pr" data-pr="eoq" data-in='${JSON.stringify(i)}' data-ans='${JSON.stringify(a)}'><h4>Problem 7: the order size for the ${nm}</h4>${st}${prSol(steps,fin)}</article>`;
}
function probBody(R){
  const k=PROB.bike,i=probInputs(R,k);
  const tabs=`<div class="pr-tabs" role="group" aria-label="Which bike problems 1, 2, 4 and 7 use">${KEYS.map(x=>`<button type="button" class="btn mini${x===k?" on":""}" data-pk="${x}" aria-pressed="${x===k}">${NAME[x]}</button>`).join("")}</div>`;
  const A=probInputs(R,KEYS[0]),B=probInputs(R,KEYS[1]);   // problem 3 pools a pair: the first two bikes
  return `<p class="cap">Textbook problems built from the year you have just played, with the same numbers the game used, rounded as printed so that a calculation by hand gives the printed answers. In these problems k means thousand bikes. Try each one before opening its solution. This is practice, not graded work: the formulas are the textbook\u2019s and no class handout is used.</p>${tabs}${probHTML1(probBest(i))}${probHTML2(probOwn(i))}${probHTML3(probPool(A,B))}${probHTML4(probOUT(R,i))}${probHTML5(probLittle(R))}${probHTML6(probTurns())}${probHTML7(probEOQ(i))}<p class="pr-copied" id="prCopied" role="status" aria-live="polite"></p>`;
}
/** The plain text of one problem, with or without its worked solution. */
function probCopyText(art,withSol){
  const t=x=>x.textContent.replace(/\s+/g," ").trim(),out=[t(art.querySelector("h4"))];
  art.querySelectorAll(":scope > p").forEach(p=>out.push(t(p)));
  const q=art.querySelectorAll(".pr-q li");q.forEach((li,j)=>out.push("("+String.fromCharCode(97+j)+") "+t(li)));
  if(withSol){out.push("","Worked solution");art.querySelectorAll(".pr-steps li").forEach((li,j)=>out.push((j+1)+". "+t(li)));const a=art.querySelector(".pr-ans");if(a)out.push(t(a));}
  return out.join("\n");
}
function probCopyButtons(body){
  body.querySelectorAll("article.pr").forEach(a=>{if(a.querySelector(".pr-copy")||!a.querySelector(".pr-sol"))return;
    const d=document.createElement("div");d.className="pr-copy";d.innerHTML='<button type="button" class="btn mini" data-copy="q">Copy the problem</button><button type="button" class="btn mini" data-copy="s">Copy the problem and its solution</button>';a.appendChild(d);});
}
/** Puts text on the clipboard: the browser's clipboard where it is allowed, a hidden text box where it is not. Calls done(true or false). */
function probCopy(text,done){
  const fallback=()=>{const ta=document.createElement("textarea");ta.value=text;ta.setAttribute("readonly","");ta.style.cssText="position:fixed;left:-9999px;top:0";document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand("copy");}catch(e){}ta.remove();done(ok);};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(()=>done(true),fallback);}else fallback();
}
function probRender(R){
  PROB.R=R;const host=$("#probB");if(!host)return;
  if(!host.firstChild){
    host.innerHTML=`<details class="card probs" id="probCard"${PROB.open?" open":""}><summary><b>Practice problems from this year</b><span class="sub">Textbook problems with your own numbers, and worked solutions</span></summary><div class="pr-body" id="probBody"></div></details>`;
    const d=host.firstChild;d.addEventListener("toggle",()=>{PROB.open=d.open;if(d.open)probRender(PROB.R);});
    host.addEventListener("click",e=>{const cp=e.target.closest("[data-copy]");if(cp){const a=cp.closest("article.pr"),sol=cp.dataset.copy==="s",name=a.querySelector("h4").textContent.split(":")[0];probCopy(probCopyText(a,sol),ok=>{const m=$("#prCopied");if(m)m.textContent=ok?"Copied "+name+(sol?" and its solution":"")+".":"The browser did not allow copying. Select the text and copy it by hand.";});return;}const t=e.target.closest("[data-pk]");if(t){PROB.bike=t.dataset.pk;probRender(PROB.R);const nb=$('#probB [data-pk="'+PROB.bike+'"]');if(nb)nb.focus();}});}
  const body=$("#probBody");if(body&&host.firstChild.open){body.innerHTML=probBody(R);probCopyButtons(body);}
}
