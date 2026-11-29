/* ==== The order-up-to model (Package C, R32, chunk O1): a Guide calculator, display only ====
 * Nothing here changes the game, its results or its codes. It is the textbook's order-up-to model (the course's Chapter 16) for one product with normal demand, ordering once a month:
 *   - Each month you order enough to bring your inventory position (stock on the shelf, plus stock on order, less backorders) back up to a level S. An order placed now arrives in l months, so it has to cover the
 *     demand of l + 1 months: its mean is mu (l + 1) and its spread is sigma sqrt(l + 1), where sigma = cv x mu is the spread of one month.
 *   - S = mu (l + 1) + z sigma sqrt(l + 1) and the safety stock is z sigma sqrt(l + 1). The in-stock probability (the chance a month ends without a stockout) is Phi(z), so z = Phi^-1(target).
 *   - With sP = sigma sqrt(l + 1): the expected stock on the shelf at the end of a month is sP x I(z), where I(z) = z Phi(z) + phi(z) is the inventory function; the expected backorders are sP x L(z), where
 *     L(z) = phi(z) - z (1 - Phi(z)) is the loss function; the fill rate is 1 - sP L(z) / mu; the stock on order averages mu l; the months of stock are (shelf + on order) / mu, and the turns 12 / that.
 *   - Once the policy is running, the position before each order is S less what was ordered a month ago, so each month's order is last month's demand. The stock at the end of a month is S less the demand of the
 *     last l + 1 months, which the chart draws for 24 months of a seeded demand. A positive value is stock on the shelf, a negative one is backorders.
 * Because the order each month equals last month's demand, with a level that does not move the orders move exactly as much as demand does: they amplify it only when S follows a changing forecast (the bullwhip
 * meter in the Board room). The model assumes normal demand; the chart clips the rare negative month to zero. tests/test_orderupto.py checks every figure against an independent recalculation, the chart's
 * series against an independent copy of the seeded generator, and the formulas against a long simulation. */
const OUQ={mu:50,cv:20,l:2,p:95};
const ouG=z=>z*normCdf(z)+normPdf(z);
const ouL=z=>normPdf(z)-z*(1-normCdf(z));
function ouZ(p){let lo=-6,hi=6;for(let n=0;n<100;n++){const m=(lo+hi)/2;if(normCdf(m)<p)lo=m;else hi=m;}return (lo+hi)/2;}
/** The model for an average monthly demand mu (thousand bikes), a monthly spread cv (a fraction of mu), a lead time l (months) and an in-stock probability p (a fraction). */
function ouModel(mu,cv,l,p){
  const sig=cv*mu,sP=sig*Math.sqrt(l+1),z=ouZ(p),cover=mu*(l+1),ss=z*sP,S=cover+ss,shelf=sP*ouG(z),back=sP*ouL(z),pipe=mu*l,fill=1-back/mu,months=(shelf+pipe)/mu;
  return {sig,sP,z,cover,ss,S,shelf,back,pipe,fill,months,turns:months>0?12/months:0};
}
/** 24 months of a seeded demand and the stock at the end of each month under the policy: S less the demand of the last l + 1 months. The generator is mulberry32 with Box-Muller normals. */
function ouSeries(mu,cv,l,S){
  let a=20262711|0;const rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  const nrm=()=>{const u=Math.max(rnd(),1e-12),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
  const D=[];for(let i=0;i<24+l;i++)D.push(Math.max(0,mu*(1+cv*nrm())));
  const dem=[],net=[];for(let m=0;m<24;m++){const j=m+l;let s=0;for(let i=j-l;i<=j;i++)s+=D[i];dem.push(D[j]);net.push(S-s);}
  return {dem,net,short:net.filter(x=>x<0).length};
}
/** The chart is drawn at the width it will have (so one unit is one pixel and the labels stay readable on a phone), with labels that follow the player's text-size setting. */
function ouChart(se,S,W){
  const sc=typeof flowScale==="function"?flowScale():1,fs=Math.round(12*sc*10)/10,H=Math.round(250*Math.min(1.5,Math.max(0.9,sc))),L=Math.round(46*sc),R=10,T=14,B=Math.round(30*sc),n=se.dem.length,hi0=Math.max(...se.dem,...se.net),lo0=Math.min(0,...se.net),step=[5,10,20,25,50,100,200,250,500].find(s=>(hi0-lo0)/s<=6)||500,hi=Math.ceil(hi0/step)*step,lo=Math.floor(lo0/step)*step;
  const x=i=>L+(i+0.5)*(W-L-R)/n,y=v=>T+(hi-v)*(H-T-B)/(hi-lo),bw=(W-L-R)/n*0.62;let g="";
  for(let v=lo;v<=hi+1e-9;v+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="${v===0?"var(--muted)":"var(--grid)"}" stroke-width="${v===0?1.4:1}"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end" font-size="${fs}" fill="var(--muted)">${v}</text>`;
  for(let i=0;i<n;i+=4)g+=`<text x="${x(i)}" y="${H-Math.round(10*sc)}" text-anchor="middle" font-size="${fs}" fill="var(--muted)">${i+1}</text>`;
  g+=se.dem.map((d,i)=>`<rect x="${x(i)-bw/2}" y="${y(d)}" width="${bw}" height="${y(0)-y(d)}" fill="var(--blue)" opacity=".28"/>`).join("");
  g+=`<polyline fill="none" stroke="var(--teal)" stroke-width="2.4" points="${se.net.map((v,i)=>x(i)+","+y(v)).join(" ")}"/>`;
  g+=se.net.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="${v<0?4.6:3}" fill="${v<0?"var(--brick)":"var(--teal)"}"/>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" class="ou-svg" role="img" aria-label="Demand each month as bars and the stock at the end of each month as a line, for 24 months. The stock ran short in ${se.short} of the 24 months.">${g}</svg>`;
}
function ouGuideCardHTML(){return `<div class="card guide" id="g-oup"><h2>How much to order every month</h2>
  <p class="cap">When you can order again every month, you do not guess one season\u2019s quantity: you decide a level to order up to. Each month you order whatever brings your stock, plus what is on its way, back up to that level. Change the sliders to see the level, the safety stock it holds, and what that does to stock and stockouts.</p>
  <p class="tag2">In the game: the Crossover, a third bike you can switch on from the start screen on the Director Track, plays exactly this rule. It sells every month, only Local Assembly in the United States builds it (a lead time of 0), and each month the game orders up to the level you set. The recommended level is this calculator\u2019s answer for a lead time of 0 and a 97.5% in-stock probability.</p>
  <div class="pq-sliders"><div class="slide"><label for="ouMu">Average demand a month (thousand bikes)</label><input type="range" id="ouMu" min="20" max="100" step="5" value="${OUQ.mu}"><output id="ouMuo" for="ouMu"></output></div>
  <div class="slide"><label for="ouCv">How unpredictable a month is</label><input type="range" id="ouCv" min="5" max="40" step="1" value="${OUQ.cv}"><output id="ouCvo" for="ouCv"></output></div>
  <div class="slide"><label for="ouL">Lead time, in months</label><input type="range" id="ouL" min="0" max="6" step="1" value="${OUQ.l}"><output id="ouLo" for="ouL"></output></div>
  <div class="slide"><label for="ouP">Chance a month ends without a stockout (in-stock probability)</label><input type="range" id="ouP" min="80" max="99.5" step="0.5" value="${OUQ.p}"><output id="ouPo" for="ouP"></output></div></div>
  <div id="ouG"></div>
  <div class="split"><div><h3>How to read it</h3><p>One product ordered once a month, with normal demand. An order placed now arrives after the lead time, so it has to cover the demand of the lead time plus one more month. The level S is that demand plus a safety stock sized for the in-stock probability you want. The chart shows 24 months of one possible demand and the stock at each month end: above the line is stock on the shelf, below it is backorders.</p></div>
  <div><h3>New words</h3><p>Order-up-to level, safety stock and inventory position are explained in the Glossary below.</p></div></div></div>`;}
function ouGuideRender(){const g=$("#ouG");if(!g)return;g.dataset.r="1";g.dataset.sc=String(typeof flowScale==="function"?flowScale():1);g.dataset.w=String(Math.round(g.clientWidth));
  if(!g._ro&&window.ResizeObserver){g._ro=new ResizeObserver(()=>{const w=Math.round(g.clientWidth);if(w&&String(w)!==g.dataset.w)ouGuideRender();});g._ro.observe(g);}   // redraw when the block is shown, or its width changes
  const set=(id,t)=>{const e=$(id);if(e)e.textContent=t;};
  set("#ouMuo",num(OUQ.mu,0)+"k");set("#ouCvo",OUQ.cv+"%");set("#ouLo",OUQ.l+(OUQ.l===1?" month":" months"));set("#ouPo",num(OUQ.p,1)+"%");
  const m=ouModel(OUQ.mu,OUQ.cv/100,OUQ.l,OUQ.p/100),se=ouSeries(OUQ.mu,OUQ.cv/100,OUQ.l,m.S),k=x=>num(x,1)+"k";
  const rows=[["Demand one order must cover","mean demand \u00d7 (lead time + 1)",k(m.cover)],["Spread of that demand","monthly spread \u00d7 \u221a(lead time + 1)",k(m.sP)],["Safety factor z","the z that gives the in-stock probability",num(m.z,2)],
    ["Order-up-to level S","demand to cover + z \u00d7 spread",k(m.S)],["Safety stock","z \u00d7 spread",k(m.ss)],["Stock on the shelf at month end, on average","spread \u00d7 inventory function of z",k(m.shelf)],
    ["Stock on order, on average","mean demand \u00d7 lead time",k(m.pipe)],["Backorders at month end, on average","spread \u00d7 loss function of z",k(m.back)],["Fill rate","1 \u2212 backorders \u00f7 mean demand",num(m.fill*100,1)+"%"],["Months of stock held","(shelf + on order) \u00f7 mean demand",num(m.months,1)],["Inventory turns a year","12 \u00f7 months of stock",num(m.turns,1)]];
  g.innerHTML=`<div class="pq-facts three"><div class="pq-f hl"><b>${k(m.S)}</b><span>order up to this level every month</span></div><div class="pq-f"><b>${k(m.ss)}</b><span>of it is safety stock (z = ${num(m.z,2)})</span></div><div class="pq-f"><b>${num(m.fill*100,1)}%</b><span>of demand filled from stock, while ${num(OUQ.p,1)}% of months end without a stockout</span></div></div>
  <div class="scroll"><table class="tbl pq-tbl ou-tbl"><caption class="sronly">The order-up-to calculation, step by step</caption><thead><tr><th scope="col" class="l">Step</th><th scope="col" class="l">How it is worked out</th><th scope="col" class="uc">Value</th></tr></thead><tbody>${rows.map(r=>`<tr><td class="l">${r[0]}</td><td class="l">${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div>
  <div class="ou-chart">${ouChart(se,m.S,Math.max(160,Math.round(g.clientWidth||640)))}<p class="cap">Bars: demand each month. Line: stock at the end of the month; a red dot is a month that ran short. ${se.short===0?"No month ran short":"In "+se.short+" of these 24 months stock ran short"}; the target allows about ${num(24*(1-OUQ.p/100),1)}.</p></div>
  ${pqAlt(["Month","Demand","Stock at month end"],se.dem.map((d,i)=>[i+1,k(d),(se.net[i]<0?"\u2212":"")+k(Math.abs(se.net[i]))]))}
  <p class="pq-note">Each month you order exactly what you sold the month before, because that is how far your position has fallen below S. So with a level that does not move, your orders move exactly as much as demand does. They swing more than demand only when S follows a forecast that changes, which is what the bullwhip meter in the Board room shows.</p>
  <p class="pq-note good">${OUQ.l===0?"With no lead time an order covers one month, so the safety stock is only for one month of surprises.":`Each extra month of lead time adds a month to what an order must cover: the spread grows by \u221a(lead time + 1), so the same in-stock probability needs more safety stock. Cut the lead time and watch the safety stock shrink.`}</p>
  <p class="tag2">${pqPill("S")} The textbook\u2019s order-up-to model (Chapter 16) with normal demand and backorders, so the figures are exact for that model. Real demand is not exactly normal, and a lost sale is not a backorder.</p>`;}
(function ouWire(){
  const on=e=>{const t=e.target;if(!t||!t.id)return;const v=+t.value;if(t.id==="ouMu")OUQ.mu=v;else if(t.id==="ouCv")OUQ.cv=v;else if(t.id==="ouL")OUQ.l=v;else if(t.id==="ouP")OUQ.p=v;else return;ouGuideRender();};
  document.addEventListener("input",on);document.addEventListener("change",on);
  const scan=()=>{const g=$("#ouG");if(!g)return;const sc=String(typeof flowScale==="function"?flowScale():1);if(!g.dataset.r||g.dataset.sc!==sc)ouGuideRender();};   // also when the text-size setting changes
  const go=()=>{let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;scan();});}).observe(document.body,{childList:true,subtree:true});scan();};
  const watch=()=>new MutationObserver(scan).observe(document.documentElement,{attributes:true,attributeFilter:["style","class"]});   // the text-size setting changes the page's root
  if(document.body){go();watch();}else document.addEventListener("DOMContentLoaded",()=>{go();watch();});})();
