/* ==== Batching and setup cost (Package C, R27, stage 1) ====
 * A Guide card that shows the order-size trade-off (the economic order quantity). Display only: the engine, the results, the codes and the saved games are untouched.
 * Cost of an order size Q over the season = S x D / Q (starting costs) + h x M x Q / 2 (holding costs), where S is what one order costs to start ($ thousand), D the bikes needed
 * (thousand), h the cost of holding a bike for a month ($; the game's own figures are $5 for the Commuter and $8 for the Trail) and M the selling months (6, months 3 to 8).
 * The cheapest Q is sqrt(2 D S / (h M)). Stock is taken to run down evenly, so the average held is half an order: the textbook assumption.
 * The starting cost is an illustration: no published figure for an e-bike line was found. Its default of $1.0 million (the same as the game's setting, RUN.S) makes the cheapest order (141 thousand bikes) about two
 * months of the biggest supplier's capacity (70 thousand a month). The game itself charges no cost per order, only the yearly sign-up fee, so nothing here changes a result. */
const BC0={S:1000,D:300,h:5},BC={S:BC0.S,D:BC0.D,h:BC0.h};   // the starting values: the same setup cost as RUN.S in the game
const BC_M=6;
const bcQ={eoq:(S,D,h)=>Math.sqrt(2*D*S/(h*BC_M)),ord:(Q,S,D)=>S*D/Q,hold:(Q,h)=>h*BC_M*Q/2};
bcQ.tot=(Q,S,D,h)=>bcQ.ord(Q,S,D)+bcQ.hold(Q,h);
const bcM=v=>"$"+num(v/1000,2)+"M";
const bcN=v=>num(v,v<10?1:0);
const bcP=v=>v<0.005?"<1%":"+"+num(v*100,v<0.1?1:0)+"%",bcMore=v=>v<0.005?"less than 1% more":num(v*100,v<0.1?1:0)+"% more";

/* ---------- the Guide card ---------- */
function bcGuideCardHTML(){return `<div class="card guide" id="g-batch"><h2>How big should an order be?</h2>
  <p class="cap">Every order costs something to start, whatever its size: a line is set up, a container is booked, paperwork is filed. Small orders start often but cost little to hold. Big orders start rarely but sit in stock. The cheapest size balances the two. Try the sliders.</p>
  <div class="pq-sliders"><div class="slide"><label for="bcS">Cost to start each order</label><input type="range" id="bcS" min="20" max="2000" step="20" value="${BC.S}"><output id="bcSo" for="bcS"></output></div><div class="slide"><label for="bcD">Bikes needed in the season</label><input type="range" id="bcD" min="50" max="400" step="10" value="${BC.D}"><output id="bcDo" for="bcD"></output></div><div class="slide"><label for="bch">Cost to hold a bike for a month</label><input type="range" id="bch" min="2" max="12" step="0.5" value="${BC.h}"><output id="bcHo" for="bch"></output></div></div>
  <div id="bcG"></div>
  <div class="split"><div><h3>What the game does today</h3><p>The game charges a sign-up fee the first time you use a supplier in a year (${bcM(Math.min(...SUPS0.map(s=>s.K)))} to ${bcM(Math.max(...SUPS0.map(s=>s.K)))}) and a fee to revise a schedule once the season has started. By default the game does not charge a cost for each order. The starting cost on this card is an illustration, because no published figure for an e-bike line was found. Its starting value, the same as the setting\u2019s, makes the cheapest order about ${num(bcQ.eoq(BC0.S,BC0.D,BC0.h)/SUPS0[0].cap,1)} months of the biggest supplier\u2019s output (${SUPS0[0].cap} thousand bikes a month). The Commuter costs $${BASE.C.h} a month to hold and the Trail $${BASE.T.h}.</p><p>The start-screen setting <b>Production runs have a setup cost</b> makes it real: each production run (one supplier making one bike model in one month) then costs ${bcM(RUN.S)} and uses ${RUN.CAP} thousand bikes of that supplier\u2019s capacity that month. It changes results, so only compare scores with players who chose the same.</p></div>
  <div><h3>New words</h3><p>Batch, setup cost, economic order quantity and cycle stock are explained in the Glossary below.</p></div></div></div>`;}
function bcGuideRender(){const g=$("#bcG");if(!g)return;g.dataset.r="1";const S=BC.S,D=BC.D,h=BC.h,Q=bcQ.eoq(S,D,h),n=D/Q,T=bcQ.tot(Q,S,D,h),mo=D/BC_M;
  const set=(id,t)=>{const e=$(id);if(e)e.textContent=t;};set("#bcSo","$"+S+" thousand");set("#bcDo",D+" thousand");set("#bcHo","$"+num(h,1)+" a month");
  const vs=q=>bcQ.tot(q,S,D,h)/T-1;
  const pick=[[Q*0.5,""],[Q*0.8,""],[Q,"best"],[Q*1.25,""],[Q*2,""],[mo,"monthly"],[D,"season"]].sort((a,b)=>a[0]-b[0]),rows=[];
  pick.forEach(([q,l])=>{const last=rows[rows.length-1];if(q>D+0.01)return;if(last&&Math.abs(last.q-q)<0.5){if(l&&!last.l.includes(l))last.l=(last.l?last.l+", ":"")+l;return;}rows.push({q,l});});
  const table=pqAlt(["Size","Orders","Starting","Holding","Total"],rows.map(r=>[bcN(r.q)+(r.l?" ("+r.l+")":""),num(D/r.q,1),bcM(bcQ.ord(r.q,S,D)),bcM(bcQ.hold(r.q,h)),bcM(bcQ.tot(r.q,S,D,h))+"<br>"+(Math.abs(r.q-Q)<0.5?"\u2014":bcP(vs(r.q)))]));
  g.innerHTML=`<div class="pq-key"><span><i class="sw bo"></i>Starting costs</span><span><i class="sw bh"></i>Holding costs</span><span><i class="sw bt"></i>Total</span></div><div class="bc-chart" data-s="${S}" data-d="${D}" data-h="${h}"></div>
  <div class="pq-facts three"><div class="pq-f hl"><b>${bcN(Q)} thousand</b><span>bikes per order is the cheapest size</span></div><div class="pq-f"><b>${num(n,1)}</b><span>orders in the season at that size</span></div><div class="pq-f"><b>${bcM(T)}</b><span>starting plus holding costs at that size</span></div></div>
  <p class="pq-note good">An order 20% too small or 25% too big costs only 2.5% more than the best size. Being roughly right matters more than being exact.</p>
  <p class="pq-note">The extremes cost more. Ordering once a month (${bcN(mo)} thousand bikes each time) costs ${bcMore(vs(mo))} than the cheapest size. One order for the whole season costs ${num(bcQ.tot(D,S,D,h)/T,1)} times as much.</p>${table.replace("</summary>","</summary><p class=\"cap\">Size is the order size in thousand bikes. Costs are for the whole season, and the percentage under each total is against the best size. Monthly means one order a month; season means one order for the whole season.</p>")}`;}

/* ---------- the chart ---------- */
function bcSVG(w,S,D,h){const H=270,Q=bcQ.eoq(S,D,h),xmax=Math.min(D,Math.max(2.6*Q,D/BC_M*1.3)),x0=xmax/90,T=bcQ.tot(Q,S,D,h),ymax=T*2.2,mo=D/BC_M,
  f=pqFrame(w,H,[0,xmax],[0,ymax/1000],"Order size (thousand bikes)","Cost over the season ($M)"),X=f.X,Y=f.Y;
  const ln=fn=>{let p="";for(let i=0;i<=120;i++){const q=x0+(xmax-x0)*i/120,v=fn(q);if(v<=ymax)p+=X(q).toFixed(1)+","+Y(v/1000).toFixed(1)+" ";}return p;};
  let o=`<svg viewBox="0 0 ${w} ${H}" width="100%" role="img" aria-label="Cost over the season against order size. Starting costs fall and holding costs rise as orders get bigger. The total is lowest at about ${bcN(Q)} thousand bikes, where it is ${bcM(T)}." class="pq-svg">`+f.s;
  o+=`<polyline points="${ln(q=>bcQ.ord(q,S,D))}" class="bc-o" fill="none"/><polyline points="${ln(q=>bcQ.hold(q,h))}" class="bc-h" fill="none"/><polyline points="${ln(q=>bcQ.tot(q,S,D,h))}" class="pq-line" fill="none"/>`;
  o+=`<line x1="${X(Q)}" x2="${X(Q)}" y1="${f.pt}" y2="${H-f.pb}" class="pq-dash am"/><circle cx="${X(Q)}" cy="${Y(T/1000)}" r="6" class="pq-dot am"/>`;
  const nar=w<520;   // on a phone the key above the chart names the curves, so only the cheapest size is labelled in the chart
  o+=nar?pqLab(X(Q)+8,f.pt+12,"Cheapest: "+bcN(Q)+"k","a","start",w):pqLab(X(Q)+10,Y(T/1000)-12,"Cheapest: "+bcN(Q)+" thousand","a","start",w);
  if(!nar&&mo<=xmax&&Math.abs(mo-Q)>xmax*0.1)o+=`<line x1="${X(mo)}" x2="${X(mo)}" y1="${f.pt}" y2="${H-f.pb}" class="pq-dash"/>`+pqLab(X(mo)+6,f.pt+12,"One a month","m","start",w);
  const at=(fn,k)=>{const q=xmax*k,v=fn(q);return v<=ymax?[X(q),Y(v/1000)]:null;},a=at(q=>bcQ.ord(q,S,D),0.2),b=at(q=>bcQ.hold(q,h),0.9),c=at(q=>bcQ.tot(q,S,D,h),0.8);
  if(!nar&&a)o+=pqLab(a[0]+8,a[1]+18,"Starting","g","start",w);if(!nar&&b)o+=pqLab(b[0],b[1]+16,"Holding","a","end",w);if(!nar&&c)o+=pqLab(c[0],c[1]-10,"Total","b","start",w);
  return o+"</svg>";}
function bcDraw(el){const w=Math.floor(el.clientWidth||0);if(w<200||el.dataset.w==String(w))return;el.dataset.w=String(w);el.innerHTML=bcSVG(w,+el.dataset.s,+el.dataset.d,+el.dataset.h);}
const bcRO=typeof ResizeObserver==="function"?new ResizeObserver(es=>es.forEach(e=>bcDraw(e.target))):null;
function bcScan(){const g=$("#bcG");if(g&&!g.dataset.r)bcGuideRender();document.querySelectorAll(".bc-chart:not([data-bc])").forEach(el=>{el.dataset.bc="1";if(bcRO)bcRO.observe(el);bcDraw(el);});}
(function bcWire(){
  document.addEventListener("input",e=>{const t=e.target;if(!t||!t.id)return;if(t.id==="bcS")BC.S=+t.value;else if(t.id==="bcD")BC.D=+t.value;else if(t.id==="bch")BC.h=+t.value;else return;bcGuideRender();bcScan();});
  const go=()=>{let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;bcScan();});}).observe(document.body,{childList:true,subtree:true});bcScan();};
  if(document.body)go();else document.addEventListener("DOMContentLoaded",go);})();
