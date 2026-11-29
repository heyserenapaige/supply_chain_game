/* ==== Vendor-managed inventory (Package C, R32, chunk C4a): a Guide calculator, display only ====
 * Nothing here changes the game, its results or its codes. It is the textbook periodic-review, order-up-to model with normal demand, for one bike (the Commuter's mean demand and holding cost):
 *   - A buyer who reorders every r months with lead time L must cover the demand of a protection interval T = L + r. Demand has a spread of cv x mu per square-root month, and the buyer's forecast of the
 *     average level is also wrong by a fraction e of mu, which counts over the whole interval, so the spread to protect against is  sigma = mu x sqrt(cv^2 T + e^2 T^2).
 *   - Ordering up to  S = mu T + z sigma  leaves, on average, z sigma + mu r / 2 on the shelf (safety stock plus half a cycle), and loses a fraction  sigma x loss(z) / (mu r)  of demand,
 *     where loss(z) = phi(z) - z (1 - Phi(z)) is the expected shortage per unit of spread. Given the share of demand the buyer will accept losing (beta), z solves loss(z) = beta mu r / sigma.
 *   - Vendor-managed inventory moves the decision to the supplier, who sees sales as they happen. Two things can then improve: the supplier removes a share v of the forecast error (e becomes e (1 - v)),
 *     and it may replenish more often (a shorter r, set by the player). Compared at the same lost sales it needs less stock; compared at the same stock it loses fewer sales.
 * The defaults (a one-month lead time, a 20% demand spread, a 10% forecast error, 40% of it removed, the same monthly shipments, 2% of demand accepted as lost) give 7% less stock and 35% fewer lost sales at the
 * same stock, the size of what one empirical study found for the decision-transfer part of VMI (Dong, Dresner and Yao, 2014: 7% less inventory, 31% fewer stockouts). They are chosen to be near it, and say so.
 * Shipping weekly instead of monthly changes far more than the decision does, which the card lets a student see. These are approximations (lost sales are treated as in the textbook's backorder formulas);
 * tests/test_vmi.py checks them against a simulation of the actual ordering process. The supplier's own costs and the burden VMI can put back on it are not modelled, and the card says so. */
const VMQ={L:1,cv:20,e:10,v:40,rv:1,beta:2};
const VM={mu:BASE.C.mu,h:BASE.C.h,months:6,rR:1};
const vmLoss=z=>normPdf(z)-z*(1-normCdf(z));
function vmZ(target){let lo=-4,hi=8;for(let n=0;n<100;n++){const m=(lo+hi)/2;if(vmLoss(m)>target)lo=m;else hi=m;}return (lo+hi)/2;}
const vmSig=(L,r,cv,e)=>{const T=L+r;return VM.mu*Math.sqrt(cv*cv*T+e*e*T*T);};
/** The three cases for a lead time L (months), a demand spread cv, a forecast error e, the share v of it the supplier removes, the supplier's shipping interval rv (months) and the share beta of demand accepted as lost
 *  (cv, e, v, beta as fractions). Inventory in thousand bikes, lost sales as a fraction of demand, holding cost for a season in $ thousand. */
function vmModel(L,cv,e,v,rv,beta){
  const {mu,h,months,rR}=VM,sR=vmSig(L,rR,cv,e),zR=vmZ(beta*mu*rR/sR),invR=zR*sR+mu*rR/2;
  const sV=vmSig(L,rv,cv,e*(1-v)),zV=vmZ(beta*mu*rv/sV),invV=zV*sV+mu*rv/2;
  const zV2=(invR-mu*rv/2)/sV,unV2=sV*vmLoss(zV2)/(mu*rv),hold=x=>x*h*months;
  return {R:{inv:invR,lost:beta,hold:hold(invR),z:zR,sig:sR},V:{inv:invV,lost:beta,hold:hold(invV),z:zV,sig:sV},V2:{inv:invR,lost:unV2,hold:hold(invR),z:zV2,sig:sV},
    invCut:1-invV/invR,lostCut:1-unV2/beta,holdSaved:hold(invR)-hold(invV)};
}
/** A cut as a signed percentage: a fall is shown with a minus, a rise with a plus, and no difference as plain 0% (never a minus or plus zero). */
const vmCut=x=>{const p=Math.round(Math.abs(x)*100);return p===0?"0%":(x>0?"\u2212":"+")+p+"%";};
function vmGuideCardHTML(){return `<div class="card guide" id="g-vmi"><h2>Who decides when stock ships?</h2>
  <p class="cap">In vendor-managed inventory (VMI) the supplier, not the buyer, decides when and how much to ship, working from the buyer\u2019s sales as they happen. Change the sliders and see what that does to the stock a buyer has to hold and the sales it loses.</p>
  <div class="pq-sliders"><div class="slide"><label for="vmL">Lead time, in months</label><input type="range" id="vmL" min="0" max="4" step="0.5" value="${VMQ.L}"><output id="vmLo" for="vmL"></output></div>
  <div class="slide"><label for="vmCv">How unpredictable monthly demand is</label><input type="range" id="vmCv" min="5" max="40" step="1" value="${VMQ.cv}"><output id="vmCvo" for="vmCv"></output></div>
  <div class="slide"><label for="vmE">How far off your forecast of average demand is</label><input type="range" id="vmE" min="0" max="30" step="1" value="${VMQ.e}"><output id="vmEo" for="vmE"></output></div>
  <div class="slide"><label for="vmV">Share of that error the supplier removes by seeing your sales</label><input type="range" id="vmV" min="0" max="100" step="5" value="${VMQ.v}"><output id="vmVo" for="vmV"></output></div>
  <div class="slide"><label for="vmB">Share of demand you will accept losing</label><input type="range" id="vmB" min="1" max="10" step="0.5" value="${VMQ.beta}"><output id="vmBo" for="vmB"></output></div>
  <div class="slide"><label for="vmR">How often the supplier ships</label><select class="sel" id="vmR"><option value="1"${VMQ.rv===1?" selected":""}>Monthly, as you order</option><option value="0.5"${VMQ.rv===0.5?" selected":""}>Every two weeks</option><option value="0.25"${VMQ.rv===0.25?" selected":""}>Every week</option></select></div></div>
  <div id="vmG"></div>
  <div class="split"><div><h3>How to read it</h3><p>One bike with the Commuter\u2019s average demand (${num(VM.mu,0)} thousand a month) and holding cost ($${VM.h} a bike a month), over a ${VM.months}-month season. You order every month. The supplier sees what you sell and can remove part of your forecast error, and can ship more often if you let it. The first row is you managing it; the second asks how much less stock the supplier needs for the same lost sales; the third asks how many fewer sales it loses with the same stock.</p></div>
  <div><h3>New words</h3><p>Vendor-managed inventory and protection interval are explained in the Glossary below.</p></div></div></div>`;}
function vmGuideRender(){const g=$("#vmG");if(!g)return;g.dataset.r="1";
  const set=(id,t)=>{const e=$(id);if(e)e.textContent=t;};
  set("#vmLo",VMQ.L===0?"none":num(VMQ.L,1)+" months");set("#vmCvo",VMQ.cv+"%");set("#vmEo",VMQ.e+"%");set("#vmVo",VMQ.v+"%");set("#vmBo",num(VMQ.beta,1)+"%");
  const m=vmModel(VMQ.L,VMQ.cv/100,VMQ.e/100,VMQ.v/100,VMQ.rv,VMQ.beta/100);
  const row=(l,x,sub)=>`<tr><td class="l">${l}</td><td>${num(x.inv,1)}k</td><td>${num(x.lost*100,2)}%</td><td>${ccM(x.hold)}</td></tr>`;
  g.innerHTML=`<div class="pq-facts three"><div class="pq-f hl"><b>${vmCut(m.invCut)}</b><span>stock for the same lost sales (${num(m.R.inv,1)} thousand bikes down to ${num(m.V.inv,1)})</span></div><div class="pq-f"><b>${vmCut(m.lostCut)}</b><span>lost sales at the same stock (${num(VMQ.beta,1)}% down to ${num(m.V2.lost*100,2)}%)</span></div><div class="pq-f"><b>${M$(m.holdSaved)}</b><span>less to hold over the season, at the same lost sales</span></div></div>
  <div class="scroll"><table class="tbl pq-tbl"><caption class="sronly">Average stock, share of demand lost and holding cost for a season, when you manage the inventory and when the supplier does</caption><thead><tr><th scope="col" class="l">Who decides</th><th scope="col" class="uc">Stock</th><th scope="col" class="uc">Lost</th><th scope="col" class="uc">Holding</th></tr></thead><tbody>${row("You",m.R)}${row("Supplier, same lost sales",m.V)}${row("Supplier, same stock",m.V2)}</tbody></table></div>
  <p class="pq-note">One empirical study of the decision-transfer part of VMI, with item-level data from distributors, found on average 7% less inventory, 31% fewer stockouts and 9% less inventory variability${R("dong14")}. A survey of vendors reported far larger inventory cuts (27% to 100%, about 53% on average), but those are self-reported and the same article warns that VMI can simply push inventory back onto suppliers${R("amr04")}. The starting values here are chosen to land near the study.</p>
  <p class="pq-note good">${VMQ.rv<1?`Shipping ${VMQ.rv===0.5?"every two weeks":"every week"} instead of monthly does most of the work: the stock has less to protect against between shipments. Set the supplier back to monthly shipments to see what handing over the decision alone is worth.`:`With shipments as often as you order, only the information changes: the supplier removes ${VMQ.v}% of your forecast error. Let the supplier ship every two weeks or every week to see how much more frequent shipments add.`}</p>
  <p class="tag2">${pqPill("C")} A textbook approximation (an order-up-to policy with normal demand); a simulation of the real ordering process agrees on the cuts to within a few points. It does not model the supplier\u2019s own costs or what VMI can shift on to it.</p>`;}
(function vmWire(){
  const on=e=>{const t=e.target;if(!t||!t.id)return;const v=+t.value;if(t.id==="vmL")VMQ.L=v;else if(t.id==="vmCv")VMQ.cv=v;else if(t.id==="vmE")VMQ.e=v;else if(t.id==="vmV")VMQ.v=v;else if(t.id==="vmB")VMQ.beta=v;else if(t.id==="vmR")VMQ.rv=v;else return;vmGuideRender();};
  document.addEventListener("input",on);document.addEventListener("change",on);
  const scan=()=>{const g=$("#vmG");if(g&&!g.dataset.r)vmGuideRender();};
  const go=()=>{let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;scan();});}).observe(document.body,{childList:true,subtree:true});scan();};
  if(document.body)go();else document.addEventListener("DOMContentLoaded",go);})();
