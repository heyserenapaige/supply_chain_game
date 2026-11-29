/* ==== Textbook supply contracts (Package C, R32, chunk C1): a Guide calculator, display only ====
 * One supplier, one retailer, one selling season. The retailer must order q bikes before demand D is known, and D is normal with mean TC.mu and spread cv x TC.mu (a bell curve; the small chance of a
 * negative demand is ignored). Every number is the game's own Commuter: list price p = BASE.C.P, the price a leftover bike clears at s = BASE.C.M, the wholesale price the game charges w = BASE.C.c,
 * and the supplier's cost per bike cs = SUPM.vc x BASE.C.c (the assumed supplier model of 28f). Nothing here changes the game, its results or its codes.
 *
 * With z = (q - mu) / sigma, the expected leftover is I = sigma x G(z) and the expected sales S = q - I, where G(z) = z x Phi(z) + phi(z) (Phi and phi are the standard normal's distribution and density).
 *   Best for the chain (one decision-maker): the order whose chance of covering demand is (p - cs) / (p - s). Profit = p S + s I - cs q.
 *   Wholesale price w: the retailer's cost of a bike too few is p - w and of a bike too many is w - s, so it orders to cover demand with chance (p - w) / (p - s), less than the chain's whenever w > cs.
 *     That gap is double marginalization: each firm counts only its own margin. Retailer: p S + s I - w q. Supplier: (w - cs) q.
 *   Buyback at b (the supplier takes back each leftover bike for b and sells it for s): the retailer covers demand with chance (p - w) / (p - b). The b that gives the chain's own chance is
 *     b = p - (p - w)(p - s) / (p - cs). Retailer: p S + b I - w q. Supplier: (w - cs) q - (b - s) I.
 *   Revenue sharing (the retailer keeps a share phi of what it takes in, leftovers included, and pays w_r per bike): it covers demand with chance (phi p - w_r) / (phi p - phi s), which equals the chain's
 *     when w_r = phi x cs. Retailer: phi (p S + s I) - w_r q. Supplier: (1 - phi)(p S + s I) + (w_r - cs) q.
 * In the last two, the retailer's own best order is the chain's best order, so the chain earns its best whatever w or phi is; w or phi only decides how the profit is shared. Money paid from one firm to
 * the other cancels in the chain's profit. The retailer is assumed to know the demand distribution, and a firm's profit is its expected profit. */
const TCQ={w:BASE.C.c,cv:0.15,phi:0.75};
const TC={p:BASE.C.P,s:BASE.C.M,cs:SUPM.vc*BASE.C.c,mu:BASE.C.mu*6};
const tcG=z=>z*normCdf(z)+normPdf(z);
const tcZ=cr=>invN(Math.min(0.9999,Math.max(0.0001,cr)));
/** The four cases for a wholesale price w, a demand spread cv (share of the mean) and a revenue share phi, for the Commuter's numbers (TC) or, with par = {p, s, cs, mu}, for any bike's. Each: q (order, thousand), you, sup, chain ($ thousand); the best case has no split. */
function tcModel(w,cv,phi,par){
  const {p,s,cs,mu}=par||TC,sg=cv*mu,at=q=>{const I=sg*tcG((q-mu)/sg);return {I,S:q-I};};
  const rows={},qc=mu+sg*tcZ((p-cs)/(p-s)),ac=at(qc);
  rows.best={q:qc,chain:p*ac.S+s*ac.I-cs*qc};
  const qw=mu+sg*tcZ((p-w)/(p-s)),aw=at(qw);
  rows.w={q:qw,you:p*aw.S+s*aw.I-w*qw,sup:(w-cs)*qw};rows.w.chain=rows.w.you+rows.w.sup;
  const b=p-(p-w)*(p-s)/(p-cs),qb=mu+sg*tcZ((p-w)/(p-b)),ab=at(qb);
  rows.b={q:qb,b,you:p*ab.S+b*ab.I-w*qb,sup:(w-cs)*qb-(b-s)*ab.I};rows.b.chain=rows.b.you+rows.b.sup;
  const wr=phi*cs,qr=mu+sg*tcZ((phi*p-wr)/(phi*p-phi*s)),ar=at(qr),rev=p*ar.S+s*ar.I;
  rows.r={q:qr,wr,you:phi*rev-wr*qr,sup:(1-phi)*rev+(wr-cs)*qr};rows.r.chain=rows.r.you+rows.r.sup;
  return rows;
}
const tcPct=v=>(v>=-0.0005?"":"\u2212")+num(Math.abs(v)*100,1)+"%";   // a difference too small to show as 0.1% is shown as 0.0%, never as a minus zero
function tcGuideCardHTML(){return `<div class="card guide" id="g-chain"><h2>Why one price per bike leaves money on the table</h2>
  <p class="cap">A supplier sells to a retailer who must order before knowing demand. With a single price per bike, the retailer orders less than is best for the two firms together. Move the sliders, then see what a buyback or revenue sharing does.</p>
  <div class="pq-sliders"><div class="slide"><label for="tcW">Wholesale price per bike</label><input type="range" id="tcW" min="220" max="390" step="5" value="${TCQ.w}"><output id="tcWo" for="tcW"></output></div>
  <div class="slide"><label for="tcCv">How uncertain demand is</label><input type="range" id="tcCv" min="5" max="40" step="1" value="${Math.round(TCQ.cv*100)}"><output id="tcCvo" for="tcCv"></output></div>
  <div class="slide"><label for="tcPhi">Share of revenue the retailer keeps (revenue sharing)</label><input type="range" id="tcPhi" min="50" max="95" step="1" value="${Math.round(TCQ.phi*100)}"><output id="tcPhio" for="tcPhi"></output></div></div>
  <div id="tcG"></div>
  <div class="split"><div><h3>How to read it</h3><p>One bike, one selling season, demand that follows a bell curve around ${num(TC.mu,0)} thousand bikes. The list price is $${TC.p}, a leftover bike clears at $${TC.s}, and the supplier\u2019s cost per bike is ${Math.round(SUPM.vc*100)}% of the game\u2019s price of $${BASE.C.c}, which is $${num(TC.cs,0)}. The first row is what one firm that owned both would do. The other rows keep two firms with the terms shown, and the retailer always orders what is best for itself.</p></div>
  <div><h3>New words</h3><p>Double marginalization, buyback and revenue sharing are explained in the Glossary below.</p></div></div></div>`;}
/** The table of the four arrangements for a result of tcModel: order, what the retailer, the supplier and the chain earn, and the chain against its best. */
function tcTable(m){
  const best=m.best.chain,vs=r=>tcPct(r.chain/best-1),cell=(v,sub)=>`${ccM(v)}${sub!=null?`<br>${sub}`:""}`;
  const row=(l,r,noSplit)=>`<tr><td class="l">${l}</td><td>${num(r.q,0)}k</td><td>${noSplit?"\u2014":ccM(r.you)}</td><td>${noSplit?"\u2014":ccM(r.sup)}</td><td>${cell(r.chain,r===m.best?"best":vs(r))}</td></tr>`;
  return `<table class="tbl pq-tbl"><caption class="sronly">Order and profit for the retailer, the supplier and the two together under four arrangements</caption><thead><tr><th scope="col" class="l">Contract</th><th scope="col" class="uc">Order</th><th scope="col" class="uc">You</th><th scope="col" class="uc">Supplier</th><th scope="col" class="uc">Chain</th></tr></thead><tbody>${row("Best",m.best,true)}${row("Wholesale",m.w)}${row("Buyback",m.b)}${row("Revenue share",m.r)}</tbody></table>`;
}
function tcGuideRender(){const g=$("#tcG");if(!g)return;g.dataset.r="1";
  const set=(id,t)=>{const e=$(id);if(e)e.textContent=t;};set("#tcWo","$"+TCQ.w);set("#tcCvo",Math.round(TCQ.cv*100)+"%");set("#tcPhio",Math.round(TCQ.phi*100)+"%");
  const m=tcModel(TCQ.w,TCQ.cv,TCQ.phi),best=m.best.chain,gap=best-m.w.chain;
  g.innerHTML=`<div class="pq-facts three"><div class="pq-f hl"><b>${num(m.best.q,0)} thousand</b><span>bikes is the best order for the two firms together</span></div><div class="pq-f"><b>${num(m.w.q,0)} thousand</b><span>is what a wholesale price of $${TCQ.w} makes the retailer order</span></div><div class="pq-f"><b>${M$(gap)}</b><span>of chain profit (${tcPct(gap/best).replace("\u2212","")}) the single price leaves unearned</span></div></div>
  <div class="scroll">${tcTable(m)}</div>
  <p class="pq-note">Wholesale: you pay $${TCQ.w} a bike and bear the whole cost of a leftover one. Buyback: you pay the same, and the supplier takes back each leftover bike for $${num(m.b.b,0)}. Revenue sharing: you keep ${Math.round(TCQ.phi*100)}% of what you take in and pay only $${num(m.r.wr,0)} a bike.</p>
  <p class="pq-note good">With the buyback or revenue sharing the retailer\u2019s own best order is the chain\u2019s best order, so the chain earns its best whatever the price. The price only decides who gets how much of it: ${M$(m.b.you)} for you under the buyback against ${M$(m.w.you)} under the wholesale price.</p>
  <p class="tag2">${pqPill("C")} Demand is a bell curve and both firms know it. The retailer\u2019s numbers are the game\u2019s Commuter; the supplier\u2019s cost is the assumed model used in the Board room.</p>`;}
(function tcWire(){
  const on=e=>{const t=e.target;if(!t||!t.id)return;if(t.id==="tcW")TCQ.w=+t.value;else if(t.id==="tcCv")TCQ.cv=+t.value/100;else if(t.id==="tcPhi")TCQ.phi=+t.value/100;else return;tcGuideRender();};
  document.addEventListener("input",on);
  const scan=()=>{const g=$("#tcG");if(g&&!g.dataset.r)tcGuideRender();};
  const go=()=>{let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;scan();});}).observe(document.body,{childList:true,subtree:true});scan();};
  if(document.body)go();else document.addEventListener("DOMContentLoaded",go);})();

/* ---------- the Board room panel: your own bikes under the textbook contracts (chunk C2) ----------
 * The same model at each bike's own numbers, read exactly as the course card reads them (lensBike): the price it sells at, what you paid at the cheapest open supplier, what a leftover clears at, your
 * forecast for the season and the bike's demand spread. The supplier's cost is the assumed model (SUPM). These are EXPECTED profits from the textbook model, not what happened this year: the year cannot be
 * replayed under another contract, because with another contract you would have ordered differently. What did happen (the bikes you received) is shown beside them. The revenue share is fixed at TC_PHI. */
const TC_PHI=0.75;
function tcBoardCalc(R){
  if(!R||R.y!==G.y||!R.D||!R.m||!R.cmin||!R.fc)return null;
  return KEYS.map(k=>{const b=lensBike(R,k),par={p:b.P,s:b.clr,cs:SUPM.vc*b.cost,mu:b.mu};return {k,b,par,m:tcModel(b.cost,b.cv,TC_PHI,par)};});
}
function tcBoardHTML(rows){
  const per=rows.map(({k,b,par,m})=>`<h4>${NAME[k]}</h4><p class="cap">You paid $${num(b.cost,0)} a bike, it sells at $${num(b.P,0)} and a leftover clears at $${num(b.clr,0)}. Forecast ${num(b.mu,0)} thousand for the season, give or take ${Math.round(b.cv*100)}%. You received ${num(b.Q,0)} thousand.</p>
    <div class="scroll">${tcTable(m)}</div><p class="pq-note">A retailer ordering for itself at your price would order ${num(m.w.q,0)} thousand; the best order for the chain is ${num(m.best.q,0)} thousand. A single price leaves ${M$(m.best.chain-m.w.chain)} (${tcPct((m.best.chain-m.w.chain)/m.best.chain).replace("\u2212","")}) of the chain\u2019s expected profit unearned; a buyback of $${num(m.b.b,0)} a leftover bike would bring it back.</p>`).join("");
  return `<details class="pq" data-pq-id="tc"${PQ.open.tc?" open":""}><summary><b>Your bikes under the textbook contracts</b><span class="sub">What a buyback or revenue sharing would do at your own prices and forecast</span></summary><div class="pq-b">${per}
    <p class="tag2">${pqPill("C")} These are expected profits from the textbook model at your own numbers, not what happened this year: under another contract you would have ordered differently, so the year cannot be replayed. The supplier\u2019s cost is the assumed model used in the supplier panel, and revenue sharing is shown with you keeping ${Math.round(TC_PHI*100)}%.</p></div></details>`;
}
function tcBoardRender(R){const h=$("#tcB");if(!h)return;h.innerHTML="";const rows=tcBoardCalc(R);if(!rows)return;h.innerHTML=tcBoardHTML(rows);}
