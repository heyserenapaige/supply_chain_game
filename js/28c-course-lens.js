/* ===== COURSE LENS: the Board room seen through the course's eyes =====
 * READ-ONLY. This piece only reads the game's results and history and draws a card. It never changes a result, a score, a seed or a saved game.
 * The one thing it stores is what the player types into the reflection boxes (G.reflect, one entry per year).
 * Textbook names are used for the ideas only ("your textbook calls this"); everything on screen is written fresh.
 * The in-stock probability, expected lost sales and expected leftovers use a Normal curve around the player's own forecast: the standard textbook model.
 * The analysis sections appear from the Coach help level up, like the other cards that explain a year; the reflection boxes and downloads appear at every level.
 */
const LENS={};                                   // display state for this session only
const LENS_SEASON=6;                             // months of selling, April to September
const lensOn=()=>G.cfg.help>=1;
const LENS_EVENT={viral:"A viral review lifted Trail demand",discount:"A competitor discount cut Commuter demand",strike:"A port strike delayed overseas deliveries"};

/** Standard normal curve: cumulative probability (Abramowitz and Stegun 7.1.26, error under 1e-7) and the "loss" function behind expected lost sales. */
function lensPhi(z){const t=1/(1+0.2316419*Math.abs(z)),d=0.3989422804014327*Math.exp(-z*z/2),p=d*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return z>0?1-p:p;}
function lensLoss(z){return 0.3989422804014327*Math.exp(-z*z/2)-z*(1-lensPhi(z));}
/** The newsvendor numbers from five inputs: price, unit cost, clearance price, expected season demand (thousand), typical error as a fraction. Q (optional) is the order. */
function lensCalc(P,c,s,mu,cv,Q){
  const cu=P-c,co=c-s,cr=cu+co>0?cu/(cu+co):0.5,z=invN(cl(cr,0.01,0.99)),sd=mu*cv,o={cu,co,cr,z,sd,target:mu*(1+z*cv)};
  if(Q!=null&&sd>0){const zq=(Q-mu)/sd;o.zq=zq;o.csl=lensPhi(zq);o.eLost=sd*lensLoss(zq);o.eLeft=Q-mu+o.eLost;}
  return o;}
/** One bike's numbers for the year just closed. Uses the cheapest supplier open to you, as the "What it was worth" card does. */
function lensBike(R,k){const D=R.D[k],m=R.m[k],mu=R.fc[k]*LENS_SEASON,s=clearUnit(k,R.D),c=lensCalc(D.P,R.cmin[k],s,mu,D.cv,m.rec);
  return Object.assign(c,{k,P:D.P,cost:R.cmin[k],clr:s,mu,cv:D.cv,Q:m.rec,lost:m.lost,left:m.left,sold:m.sold,dem:m.dem,fill:m.dem>0?m.sold/m.dem:1});}
const lensSD=a=>{const m=a.reduce((s,v)=>s+v,0)/a.length;return Math.sqrt(a.reduce((s,v)=>s+(v-m)*(v-m),0)/a.length);};   // the six analysts are the whole panel, so the spread divides by 6
const lensAvg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const lensDown=(name,text,type)=>{const b=new Blob([text],{type:type+";charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},0);};
const lensDet=(id,title,sub,body,open)=>`<details class="lens-s" data-lens="${id}"${open||LENS[id]?" open":""}><summary><b>${title}</b><span class="sub">${sub}</span></summary><div class="lens-b">${body}</div></details>`;

/* ---------- 1. Concepts you used (works from the result alone, so the final screen can use it too) ---------- */
function lensConcepts(R,rich){
  const by=(R.acc&&R.acc.bySup)||[],tot=by.reduce((s,q)=>s+q,0),fast=by.reduce((s,q,i)=>s+((R.supL&&R.supL[i]<=1)?q:0),0),nsup=by.filter(q=>q>0.05).length,
    names=(R.opts||[]).map(i=>OPTS[i]&&OPTS[i].n),e=k=>Math.abs(R.fc[k]-R.meanDem[k])/R.meanDem[k],both=Math.abs(KEYS.reduce((t,k)=>t-R.meanDem[k],KEYS.reduce((t,k)=>t+R.fc[k],0)))/KEYS.reduce((t,k)=>t+R.meanDem[k],0),out=[];
  out.push({id:"nv",term:"Too few or too many",book:"the newsvendor problem",where:"Module 3 \u00b7 Ch 14",line:`Lost margin ${M$(R.lostMargin)} against leftover loss ${M$(R.over)}.`});
  if(tot>0&&fast/tot>=0.05)out.push({id:"qr",term:"Speed costs money",book:"quick response",where:"Module 3 \u00b7 levers",line:`${pc(fast/tot)} of your bikes came from suppliers a month or less away, and speed premiums cost ${M$(R.prem)}.`});
  if(nsup>=2)out.push({id:"ts",term:"Mix your suppliers",book:"tailored sourcing",where:"Module 3 \u00b7 levers",line:`You used ${nsup} of the four suppliers.`});
  if(names.includes("Modular frame"))out.push({id:"pp",term:"Delay the commitment",book:"postponement",where:"Module 1 and Module 3",line:"The Modular frame let you decide later which bike to build."});
  out.push({id:"rp",term:"Combine uncertain things",book:"risk pooling",where:"Module 4 \u00b7 Ch 17",line:`Your forecast missed by ${KEYS.map(k=>pc(e(k),1)+" on "+NAME[k]+"s").join(" and ")}, and by ${pc(both,1)} on the ${KEYS.length===2?"two":"bikes"} together.`});
  out.push({id:"fc",term:"Forecast as a group",book:"combining expert forecasts",where:"Module 2 \u00b7 bias and noise",line:`Your forecast missed actual demand by ${pc(R.fcErr,1)}; the analysts\u2019 average by ${pc(R.consErr,1)}.`});
  if((R.contr||0)>0||(R.rebate||0)>0||(R.conc||0)>0)out.push({id:"ct",term:"Contracts shift risk",book:"supply contracts",where:"Module 3 \u00b7 Ch 19",line:`Contract terms cost ${M$(R.contr||0)}${R.rebate>0?` and returned a rebate of ${M$(R.rebate)}`:""}.`});
  if(R.ev||(R.late&&R.late.n>0))out.push({id:"rk",term:"When things go wrong",book:"supply risk",where:"Module 4 \u00b7 risk",line:`${R.ev?LENS_EVENT[R.ev.type]+". ":""}${R.late&&R.late.n>0?`${R.late.n} late shipment${R.late.n>1?"s":""}.`:""}`.trim()});
  out.push({id:"ll",term:"Where the bikes are",book:"Little\u2019s Law",where:"Module 1 \u00b7 Ch 2",line:rich||"Stock you hold equals how fast bikes flow through, times how long they stay."});
  return out;}
function lensConceptsHTML(R){
  let rich=null;try{const X=flowCalc();if(X&&X.all){const r=flowMetrics(X.all);rich=`In the warehouse: ${num(r.whAvg,1)}k bikes on average = ${num(r.whRate,1)}k a month \u00d7 ${num(r.whTime,2)} months (about ${num(r.whTime*30,0)} days of supply). Inventory turns: ${num(r.turns,1)} a year.`;}}catch(e){}
  const rows=lensConcepts(R,rich);
  return `<div class="scroll"><table class="tbl"><caption class="vh">Course ideas that appeared in this year</caption><thead><tr><th scope="col" class="l">What happened</th><th scope="col" class="l">The idea</th><th scope="col" class="l">Your textbook calls it</th><th scope="col" class="l">In the course</th></tr></thead><tbody>${rows.map(c=>`<tr data-c="${c.id}"><td class="l">${c.line}</td><td class="l"><b>${c.term}</b></td><td class="l">${c.book}</td><td class="l">${c.where}</td></tr>`).join("")}</tbody></table></div>`;}

/* ---------- 2. Strategic fit and the efficient frontier ---------- */
function lensShares(R){if(R.y!==G.y||!G.hist||G.hist.length<12)return null;
  const o=perKey(()=>({tot:0,fast:0,by:[0,0,0,0]}));
  G.hist.forEach(h=>(h.lots||[]).forEach(l=>{const X=o[l.k];X.tot+=l.q;X.by[l.i]+=l.q;if(R.supL[l.i]<=1)X.fast+=l.q;}));return o;}
function lensFrontier(R){const open=SUPS.map((s,i)=>({i,L:R.supL[i],cost:costOf(KEYS[0],i)})).filter(p=>!SUPS[p.i].blocked),cheap=Math.min(...open.map(p=>p.cost));
  open.forEach(p=>{p.extra=p.cost-cheap;p.dom=open.some(q=>q!==p&&q.L<=p.L&&q.cost<=p.cost&&(q.L<p.L||q.cost<p.cost));});return open;}
function lensFrontierSVG(pts,used){const W=360,H=210,pl=46,pr=14,pt=14,pb=40,xs=pts.map(p=>p.L),xm=Math.max(4,...xs),ym=Math.max(10,...pts.map(p=>p.extra))*1.15,X=v=>pl+((xm+0.5)-v)/(xm+1)*(W-pl-pr),Y=v=>H-pb-((v+ym*0.1)/(ym*1.1))*(H-pt-pb);
  const fr=pts.filter(p=>!p.dom).sort((a,b)=>b.L-a.L);let s=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(`Cost against lead time for the suppliers open to you. ${pts.map(p=>`${SUPS[p.i].n}: lead time ${p.L} months, ${p.extra>0?"$"+p.extra+" more":"cheapest"}`).join("; ")}.`)}" class="lens-svg">`;
  for(let t=0;t<=xm;t++)s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${H-pb}" y2="${H-pb+4}" stroke="var(--muted)"/><text x="${X(t)}" y="${H-pb+17}" text-anchor="middle" font-size="12" fill="var(--muted)">${t}</text>`;
  s+=`<line x1="${pl}" x2="${W-pr}" y1="${H-pb}" y2="${H-pb}" stroke="var(--muted)"/><line x1="${pl}" x2="${pl}" y1="${pt}" y2="${H-pb}" stroke="var(--muted)"/>`;
  s+=`<text x="${(pl+W-pr)/2}" y="${H-6}" text-anchor="middle" font-size="12" fill="var(--muted)">Lead time, months (slow on the left, fast on the right)</text><text transform="translate(12 ${(pt+H-pb)/2}) rotate(-90)" text-anchor="middle" font-size="12" fill="var(--muted)">Extra cost per bike ($)</text>`;
  if(fr.length>1)s+=`<polyline points="${fr.map(p=>X(p.L)+","+Y(p.extra)).join(" ")}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-dasharray="6 4"/>`;
  pts.forEach(p=>{const u=used[p.i]>0.05;s+=`<circle cx="${X(p.L)}" cy="${Y(p.extra)}" r="${u?8:6}" fill="${u?"var(--blue)":"var(--surface,#fff)"}" stroke="var(--blue)" stroke-width="2"/><text x="${X(p.L)}" y="${Y(p.extra)-13}" text-anchor="${p.L>=xm-0.5?"start":p.L<=0.5?"end":"middle"}" font-size="12" font-weight="600" fill="var(--ink)" stroke="var(--surface,#fff)" stroke-width="3" paint-order="stroke">${esc(SUPS[p.i].n.split(" ")[0])}</text>`;});
  return s+"</svg>";}
function lensFitHTML(R){const S=lensShares(R);if(!S)return "";
  const ks=KEYS.slice().sort((a,b)=>R.D[a].cv-R.D[b].cv),lo=ks[0],hi=ks[ks.length-1],sh=k=>S[k].tot>0?S[k].fast/S[k].tot:0,avg=k=>S[k].tot>0?R.acc.cogs[k]/S[k].tot:0,pts=lensFrontier(R),used=SUPS.map((s,i)=>KEYS.reduce((t,k)=>t+S[k].by[i],0));
  const verdict=sh(hi)>sh(lo)+0.05?`<b>Matched.</b> The less predictable ${NAME[hi]} got the more responsive chain (${pc(sh(hi))} of its bikes from suppliers a month or less away, against ${pc(sh(lo))} for the ${NAME[lo]}).`
    :sh(hi)<sh(lo)-0.05?`<b>The opposite of the usual match.</b> The less predictable ${NAME[hi]} got the slower chain (${pc(sh(hi))} from suppliers a month or less away, against ${pc(sh(lo))} for the ${NAME[lo]}).`
    :`<b>Much the same chain for both.</b> About ${pc(sh(hi))} of the ${NAME[hi]} and ${pc(sh(lo))} of the ${NAME[lo]} came from suppliers a month or less away.`;
  const pp=(R.opts||[]).some(i=>OPTS[i]&&OPTS[i].n==="Modular frame")?`<p>You chose the <b>Modular frame</b>. That moves the point where you must commit to a bike later in the process, which your textbook calls <b>postponement</b>. The place where you stop building to a forecast and start responding to orders is the <b>push\u2013pull boundary</b>.</p>`:"";
  return `<p>Your two bikes differ in how predictable they are. The ${NAME[lo]} is the steadier one and the ${NAME[hi]} the less predictable. Module 1 calls the steady, thin-margin kind of product <b>functional</b> and the unpredictable, richer-margin kind <b>innovative</b>, and says an unpredictable product needs a more responsive supply chain. That match is <b>strategic fit</b>.</p>
  <div class="scroll"><table class="tbl"><caption class="vh">The two bikes against the supply chain they got</caption><thead><tr><th scope="col" class="l">Bike</th><th scope="col" class="uc">Typical forecast error</th><th scope="col" class="uc">Margin per bike</th><th scope="col" class="uc">From suppliers a month or less away</th><th scope="col" class="uc">Average cost per bike</th></tr></thead><tbody>
  ${[lo,hi].map(k=>`<tr data-k="${k}"><td class="l"><b>${NAME[k]}</b></td><td class="uc">\u00b1${pc(R.D[k].cv)}</td><td class="uc">$${num(R.D[k].P-R.cmin[k],0)}</td><td class="uc">${pc(sh(k))}</td><td class="uc">$${num(avg(k),0)}</td></tr>`).join("")}</tbody></table></div>
  <p class="sumbox">${verdict}</p>${pp}
  <h4 class="sub4">The cost of speed: the efficient frontier</h4><p class="cap">Each supplier open to you, by lead time and extra cost per bike. A supplier is on the frontier when no other supplier is both faster and no dearer. Filled dots are suppliers you used.</p>
  <div class="lens-plot scroll">${lensFrontierSVG(pts,used)}</div>
  <details class="about"><summary>Show the chart as a table</summary><div class="scroll"><table class="tbl"><caption class="vh">Lead time and extra cost for each open supplier</caption><thead><tr><th scope="col" class="l">Supplier</th><th scope="col" class="uc">Lead time</th><th scope="col" class="uc">Extra cost per bike</th><th scope="col" class="uc">Bikes you took</th><th scope="col" class="l">On the frontier</th></tr></thead><tbody>${pts.map(p=>`<tr><td class="l">${SUPS[p.i].n}</td><td class="uc">${p.L} month${p.L===1?"":"s"}</td><td class="uc">${p.extra>0?"$"+p.extra:"cheapest"}</td><td class="uc">${num(used[p.i],1)}k</td><td class="l">${p.dom?"No":"Yes"}</td></tr>`).join("")}</tbody></table></div></details>`;}

/* ---------- 3. Service levels, the hand calculation and a calculator ---------- */
function lensServiceHTML(R){
  const rows=KEYS.map(k=>lensBike(R,k)),f=(v,d=2)=>num(v,d);
  const th=KEYS.map(k=>`<th scope="col" class="uc">${NAME[k]}</th>`).join("");
  const line=(lab,fn)=>`<tr><td class="l">${lab}</td>${rows.map(b=>`<td class="uc">${fn(b)}</td>`).join("")}</tr>`;
  const calc=rows.map(b=>`<div class="lens-calc" data-k="${b.k}"><h4 class="sub4">${NAME[b.k]} calculator</h4>
    <div class="lens-fields">${[["P","Price ($)",b.P],["c","Unit cost ($)",b.cost],["s","Clearance price ($)",b.clr],["mu","Expected season demand (thousand)",b.mu],["cv","Typical error (%)",b.cv*100],["Q","Your order (thousand)",b.Q]].map(([id,lab,v])=>`<label>${lab}<input type="number" step="any" inputmode="decimal" data-f="${id}" value="${+(+v).toFixed(2)}"></label>`).join("")}</div>
    <p class="lens-out" aria-live="polite" data-out></p><p class="tag2">In Excel: <code>=B1/(B1+B2)</code> for the critical ratio, <code>=NORM.S.INV(B3)</code> for z, <code>=mu*(1+z*cv)</code> for the order quantity, <code>=NORM.S.DIST((Q-mu)/(mu*cv),TRUE)</code> for the in-stock probability, with B1 = price \u2212 cost and B2 = cost \u2212 clearance.</p></div>`).join("");
  return `<p>The newsvendor recipe, step by step, using your own forecast. <b>Margin</b> = price \u2212 unit cost. <b>Loss on a leftover</b> = unit cost \u2212 clearance price. <b>Critical ratio</b> = margin \u00f7 (margin + loss). The order that hits that ratio is <b>forecast \u00d7 (1 + z \u00d7 typical error)</b>, where z is the normal-curve value for the ratio (Excel: <code>NORM.S.INV</code>). The <b>in-stock probability</b> (your textbook calls it the cycle service level) is the chance demand does not exceed what you ordered.</p>
  <div class="scroll"><table class="tbl" id="lensSvc"><caption class="vh">The newsvendor numbers for each bike this year</caption><thead><tr><th scope="col" class="l">Step</th>${th}</tr></thead><tbody>
  ${line("Margin per bike sold",b=>"$"+f(b.cu,0))}${line("Loss per leftover bike",b=>"$"+f(b.co,0))}${line("Critical ratio",b=>pc(b.cr,1))}${line("z for that ratio",b=>f(b.z))}
  ${line("Your forecast for the season",b=>f(b.mu,1)+"k")}${line("Order that hits the ratio",b=>f(b.target,1)+"k")}${line("Bikes you received",b=>f(b.Q,1)+"k")}${line("In-stock probability of what you received",b=>pc(b.csl,1))}
  ${line("Expected lost sales (the model)",b=>f(b.eLost,1)+"k")}${line("Lost sales (what happened)",b=>f(b.lost,1)+"k")}${line("Expected leftover (the model)",b=>f(b.eLeft,1)+"k")}${line("Leftover (what happened)",b=>f(b.left,1)+"k")}${line("Fill rate (what happened)",b=>pc(b.fill,1))}</tbody></table></div>
  <p class="tag2">The model is a Normal curve around <i>your forecast</i>, so it shows what to expect on average. One year is one draw, and your forecast was itself off, so expected and actual will differ. That gap is variability.</p>${calc}`;}
function lensCalcWire(root){root.querySelectorAll(".lens-calc").forEach(box=>{const out=box.querySelector("[data-out]"),get=id=>parseFloat(box.querySelector(`[data-f="${id}"]`).value);
  const upd=()=>{const P=get("P"),c=get("c"),s=get("s"),mu=get("mu"),cv=get("cv")/100,Q=get("Q");if([P,c,s,mu,cv].some(v=>!isFinite(v))||mu<=0||cv<=0||P<=c||c<=s){out.innerHTML="Enter a price above the unit cost, and a unit cost above the clearance price.";return;}
    const r=lensCalc(P,c,s,mu,cv,isFinite(Q)?Q:null);out.innerHTML=`Critical ratio <b>${pc(r.cr,1)}</b> \u00b7 z <b>${num(r.z,2)}</b> \u00b7 order <b>${num(r.target,1)}k</b>${r.csl!=null?` \u00b7 at your order: in-stock probability <b>${pc(r.csl,1)}</b>, expected lost sales <b>${num(r.eLost,1)}k</b>, expected leftover <b>${num(r.eLeft,1)}k</b>`:""}.`;};
  box.addEventListener("input",upd);upd();});}

/* ---------- 4. Where the variability came from ---------- */
function lensVarHTML(R){
  const err=k=>(R.fc[k]-R.meanDem[k])/R.meanDem[k],sgn=v=>(v>=0?"+":"\u2212")+pc(Math.abs(v),1);
  const rows=KEYS.map(k=>{const a=R.an[k],mean=R.consensus[k],sd=lensSD(a),d=R.meanDem[k];return {k,bias:mean/d-1,noise:sd/d,lo:Math.min(...a),hi:Math.max(...a),mean,own:err(k),cons:(R.consensus[k]-d)/d,dev:(R.fc[k]-R.consensus[k])/R.consensus[k]};});
  const hint=r=>Math.abs(r.dev)<0.02?`You followed the group on the ${NAME[r.k]}. That is safe unless the group shares a blind spot.`
    :Math.abs(r.own)<Math.abs(r.cons)?`You overruled the group on the ${NAME[r.k]} and ended closer to demand than it did.`:`You overruled the group on the ${NAME[r.k]} and ended further from demand than it did.`;
  const supply=(R.ev?`${LENS_EVENT[R.ev.type]}. `:"")+(R.late&&R.late.n>0?`${R.late.n} shipment${R.late.n>1?"s":""} arrived late (${num(R.late.q,1)}k bikes). `:"")||"No supply surprises this year. ";
  return `<p>The course sorts variability by where it enters. Three entered this year.</p>
  <ul class="list"><li><b>Demand.</b> Real demand differed from your forecast by ${KEYS.map(k=>sgn(err(k))+" on the "+NAME[k]).join(" and ")}. The game warned of typical errors of ${KEYS.map(k=>"\u00b1"+pc(R.D[k].cv)).join(" and ")}.</li>
  <li><b>Supply.</b> ${supply}</li><li><b>Judgement.</b> Six analysts guessed at the same demand. Their <b>bias</b> is how far their average was from the truth; their <b>noise</b> is how much they disagreed with each other.</li></ul>
  <div class="scroll"><table class="tbl"><caption class="vh">The six analysts against actual demand</caption><thead><tr><th scope="col" class="l">Bike</th><th scope="col" class="uc">Actual demand</th><th scope="col" class="uc">Analysts\u2019 average</th><th scope="col" class="uc">Bias</th><th scope="col" class="uc">Noise (spread)</th><th scope="col" class="uc">Lowest to highest</th><th scope="col" class="uc">Your forecast</th></tr></thead><tbody>
  ${rows.map(r=>`<tr data-k="${r.k}"><td class="l"><b>${NAME[r.k]}</b></td><td class="uc">${num(R.meanDem[r.k],1)}k</td><td class="uc">${num(r.mean,1)}k</td><td class="uc">${sgn(r.bias)}</td><td class="uc">\u00b1${pc(r.noise,1)}</td><td class="uc">${num(r.lo,1)}k to ${num(r.hi,1)}k</td><td class="uc">${num(R.fc[r.k],1)}k (${sgn(r.own)})</td></tr>`).join("")}</tbody></table></div>
  <p class="sumbox">${rows.map(hint).join(" ")}</p>
  <p class="tag2">Group forecasts go wrong in familiar ways: a dominant voice pulls everyone, groupthink hides doubts, one outlier drags the average, and people stop thinking for themselves once there is a consensus to lean on.</p>`;}

/* ---------- 4b. Did your orders amplify demand? (the bullwhip meter, stage 1) ---------- */
/** One stage only: your orders to your suppliers against customer demand, month by month, from the year's own history. No new mechanics; display only.
 *  Orders are counted in the month they were placed (each delivered batch remembers it), demand in the month customers wanted the bike.
 *  Bunching is the coefficient of variation of the twelve monthly figures; the amplification ratio is bunching of orders over bunching of demand. */
function lensBull(R){
  if(R.y!==G.y||!G.hist||G.hist.length<12)return null;
  const cv=a=>{const m=a.reduce((s,v)=>s+v,0)/a.length;if(!(m>0))return null;return Math.sqrt(a.reduce((s,v)=>s+(v-m)*(v-m),0)/a.length)/m;};
  const per={},lag={q:0,w:0};
  KEYS.forEach(k=>{const d=Array(12).fill(0),o=Array(12).fill(0);
    G.hist.forEach((h,m)=>{d[m]=(h.dem&&h.dem[k])||0;(h.lots||[]).forEach(l=>{if(l.k!==k)return;const t0=Number.isFinite(l.t)?Math.max(0,Math.min(11,l.t)):m;o[t0]+=l.q;lag.q+=l.q;lag.w+=l.q*Math.max(0,m-t0);});});
    per[k]={d,o};});
  const both={d:per[KEYS[0]].d.map((v,i)=>KEYS.reduce((t,k)=>t+per[k].d[i],0)),o:per[KEYS[0]].o.map((v,i)=>KEYS.reduce((t,k)=>t+per[k].o[i],0))};
  const sum=a=>a.reduce((s,v)=>s+v,0),row=s=>{const cd=cv(s.d),co=cv(s.o);return {d:s.d,o:s.o,totD:sum(s.d),totO:sum(s.o),cvD:cd,cvO:co,ratio:cd&&co!=null?co/cd:null};};
  const rows=Object.assign(perKey(k=>row(per[k])),{B:row(both)});
  const months=both.o.filter(v=>v>0.05).length,peak=sum(both.o)>0?Math.max(...both.o)/sum(both.o):0;
  return {rows,months,peak,lag:lag.q>0?lag.w/lag.q:null};}
function lensBullHTML(R){const B=lensBull(R);if(!B)return "";
  const f=v=>v==null?"\u2013":num(v,2),x=v=>v==null?"\u2013":num(v,2)+"\u00d7",cell=v=>v>0.05?num(v,1):"\u2013";
  const r=B.rows.B.ratio,word=v=>v==null?"":v>=1.1?"more bunched than":v<=0.9?"more spread out than":"about as bunched as";
  const verdict=r==null?"There was not enough ordering or demand this year to compare.":r>=1.1?`Your orders were more bunched than customer demand (ratio ${num(r,2)}). Orders piling into a few months while demand is spread out is where the bullwhip effect starts, and batching and long lead times both push that way.`
    :r<=0.9?`Your orders were spread over more months than customer demand (ratio ${num(r,2)}), so they smoothed demand instead of amplifying it. Ordering ahead does that; the price is stock you carry before the season starts.`
    :`Your orders were about as bunched as customer demand (ratio ${num(r,2)}).`;
  const names=Object.assign({},NAME,{B:KEYS.length===2?"Both bikes":"All bikes"});
  const fee=R.revFees>0?` (fees ${M$(R.revFees)})`:"";
  return `<p>In a supply chain, orders tend to swing more than the demand behind them, and the swings grow as you move upstream. That is the <b>bullwhip effect</b>. This is a one-stage version: your orders to your suppliers against customer demand, month by month.</p>
  <div class="scroll"><table class="tbl bw-t"><caption>Bunching of your orders and of customer demand, and the ratio between them</caption><thead><tr><th scope="col" class="l">Bike</th><th scope="col" class="uc">Orders</th><th scope="col" class="uc">Demand</th><th scope="col" class="uc">Ratio</th></tr></thead><tbody>
  ${[...KEYS,"B"].map(k=>{const s=B.rows[k];return `<tr data-k="${k}"><td class="l"><b>${names[k]}</b></td><td class="uc">${f(s.cvO)}</td><td class="uc">${f(s.cvD)}</td><td class="uc"><b>${x(s.ratio)}</b></td></tr>`;}).join("")}</tbody></table></div>
  <p class="sumbox">${verdict}</p>
  <p>You ordered ${KEYS.map(k=>num(B.rows[k].totO,0)+"k "+NAME[k]).join(" and ")} bikes this year, for customer demand of ${KEYS.map(k=>num(B.rows[k].totD,0)+"k").join(" and ")}.</p>
  <details class="lens-m"><summary>Month by month</summary><div class="scroll"><table class="tbl bw-t"><caption class="vh">Customer demand and bikes ordered, thousands, by month</caption><thead><tr><th scope="col" rowspan="2" class="l">Month</th>${KEYS.map(k=>`<th scope="colgroup" colspan="2" class="uc">${NAME[k]}</th>`).join("")}</tr><tr>${KEYS.map(()=>`<th scope="col" class="uc">Demand</th><th scope="col" class="uc">Orders</th>`).join("")}</tr></thead><tbody>
  ${MON.map((m,i)=>`<tr data-m="${i}"><td class="l">${m}</td>${KEYS.map(k=>`<td class="uc">${cell(B.rows[k].d[i])}</td><td class="uc">${cell(B.rows[k].o[i])}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>
  <p><b>Where amplification comes from, and where you can see it in your year.</b></p>
  <ul class="list"><li><b>Lead times.</b> ${B.lag==null?"Nothing you ordered arrived this year.":`What you ordered took ${num(B.lag,1)} months on average from order to arrival. The longer the delay, the further ahead you must guess and the less you can react.`}</li>
  <li><b>Batching.</b> You placed orders in ${B.months} of 12 months, and your biggest month held ${pc(B.peak,0)} of everything you ordered.</li>
  <li><b>Forecast updating.</b> ${R.revCount>0?`You revised your plan ${R.revCount} time${R.revCount>1?"s":""}${fee}. Each revision reacts to the latest signal, which is how small changes in demand turn into larger changes in orders.`:"You did not revise your plan this year, so your orders did not chase the latest sales."}</li>
  <li><b>Shortage gaming and price swings.</b> Not in this game: suppliers never ration you, and your orders do not trigger price rushes, so these two causes cannot show up here.</li></ul>
  <p class="tag2">How to read this. Bunching is the spread of the twelve monthly figures divided by their average. A ratio above 1 means your orders were more bunched than demand; below 1, more spread out. Customer demand follows a season, so several months have none, and ordering ahead spreads your orders across more months, which usually gives a ratio below 1. This compares one company with its own customers. The classic bullwhip effect compounds across several stages, which this game does not model.</p>`;}

/* ---------- 5. Where capacity limited you, and what one more thousand bikes was worth ---------- */
function lensDual(R){
  if(R.y!==G.y||!G.prod||!R.lostMonth||typeof replayDetail!=="function")return null;
  const act=baseAct(),base=replayDetail(G.prod,act).profit,cells=[];
  SUPS.forEach((s,i)=>{if(s.blocked)return;const cap=capOf(i);
    for(let t=0;t<12;t++){const use=KEYS.reduce((a,k)=>a+(G.prod[i][k][t]||0),0);if(cap-use>0.05)continue;const m=t+s.L;if(m>11)continue;
      const lv=KEYS.map(k=>R.lostMonth[k][m]||0);if(lv.every(x=>x<0.5))continue;let bi=0;lv.forEach((x,j)=>{if(x>lv[bi])bi=j;});cells.push({i,t,m,k:KEYS[bi],lost:Math.max(...lv)});}});
  cells.sort((a,b)=>b.lost-a.lost);
  const rows=cells.slice(0,6).map(c=>{const p=JSON.parse(JSON.stringify(G.prod));p[c.i][c.k][c.t]+=1;return Object.assign(c,{gain:replayDetail(p,act).profit-base});}).filter(c=>c.gain>0.05).sort((a,b)=>b.gain-a.gain).slice(0,3);
  return {rows,full:cells.length};}
function lensDualHTML(R){const d=lensDual(R);if(!d)return "";
  if(!d.full)return `<p>No supplier was running at its full capacity in a month that later ran short, so capacity was not what limited you this year. When it does, the value of one more unit of the scarce thing is its <b>dual price</b>.</p>`;
  if(!d.rows.length)return `<p>Some supplier months were full, but adding a thousand bikes there would not have helped the year, because the bikes would have arrived in the wrong month or for the wrong bike.</p>`;
  return `<p>These are the places where a supplier was making all it could, in a month whose bikes arrived into a shortage. Adding one more thousand bikes there, in the bike that was short, and replaying the year gives the value of the extra capacity. Your textbook calls the value of one more unit of a scarce resource its <b>dual price</b> (or shadow price).</p>
  <div class="scroll"><table class="tbl" id="lensDual"><caption class="vh">The value of one more thousand bikes of capacity at the places that limited you</caption><thead><tr><th scope="col" class="l">Supplier</th><th scope="col" class="l">Made in</th><th scope="col" class="l">Arrived in</th><th scope="col" class="l">Bike that was short</th><th scope="col" class="uc">Lost sales that month</th><th scope="col" class="uc">One more thousand bikes would have earned</th></tr></thead><tbody>
  ${d.rows.map(c=>`<tr><td class="l">${SUPS[c.i].n}</td><td class="l">${FULL[c.t]}</td><td class="l">${FULL[c.m]}</td><td class="l">${NAME[c.k]}</td><td class="uc">${num(c.lost,1)}k</td><td class="uc"><b>${M$(c.gain)}</b></td></tr>`).join("")}</tbody></table></div>
  <p class="tag2">Each figure replays the whole year with one extra thousand bikes at that supplier in that month, so it includes everything that follows from it. Spot buys and expedites are not counted.${(()=>{const g=d.rows.map(c=>c.gain);return g.length>1&&(Math.max(...g)-Math.min(...g))/Math.max(...g)<0.05?" The figures match because in each of these months you were so far short that every extra bike would have sold at the same margin.":"";})()}</p>`;}

/* ---------- 6. How a different board would see the year ---------- */

/* ---------- 7. The same ideas in the real world ---------- */
/** Real companies and events for the ideas this year used. Only ideas the year actually contained are shown; each cites its sources by number.
 *  (Y is the year's results; the global R() makes the numbered source links.) Display only. */
function lensWorldHTML(Y){
  const ids=lensConcepts(Y,null).map(c=>c.id),out=[];
  if(ids.includes("qr"))out.push(["Zara: speed designed into the whole chain",`An investment analyst writing in 2013 called Inditex, Zara\u2019s parent, a textbook case of quick response: a new design can be on sale in about four weeks and a change to an existing one in about two, with stores restocked twice a week.${R("zara1")} A company history written around 2006 says Zara could get a design to the shop floor in as little as two weeks because it kept design, fabric production and dyeing in-house, and that it made small batches so a miss cost less.${R("zara2")}`,"In the game you buy speed one supplier at a time, through the premium on the faster suppliers. Zara bought it by owning more of the chain. The accounts differ on the exact days, so read \u201ctwo to four weeks\u201d as a range."]);
  if(ids.includes("pp"))out.push(["Benetton: knit now, dye later",`Benetton used to dye the wool first and knit afterwards. It changed to knitting undyed sweaters and dyeing them later: once a first shipment of dyed sweaters showed which colours were selling, it dyed the rest to match.${R("ben1")} A business-school account describes the same practice as putting off the dyeing as long as possible so that colour decisions can reflect market trends.${R("ben2")}`,"Your Modular frame works on the same logic: it let you decide later which bike to build, after you knew more."]);
  if(Y.ev&&Y.ev.type==="strike")out.push(["A dock strike: the stoppage and the tail",`In October 2024 dockworkers at US East and Gulf Coast ports went on strike for three days. The union and port employers then agreed a wage deal and extended their contract to 15 January 2025, and ports began reopening on 4 October. Even so, a supply-chain data firm expected the backlog to take more than a month to clear.${R("ila")}`,"The game\u2019s strike delays overseas deliveries. The real-world lesson is the tail: the ships and containers that piled up have to be cleared in turn, so the delay outlasts the stoppage."]);
  if(Y.theme==="Tariff year")out.push(["Tariffs: pulling cargo forward",`In 2025 new US tariffs led many importers to buy early. The National Retail Federation reported that July, at about 2.39 million containers\u2019 worth of cargo (TEU), was the busiest month of the year, and that the usual peak season was already over because retailers had brought goods in ahead of the tariffs. It expected monthly volume to fall below 2 million for the rest of the year, and its consultant warned that the full cost of the tariffs would show as those stockpiles ran down.${R("nrf")} A news report of the same data quoted him calling it a tariff-related pull forward of cargo.${R("komo")}`,"The game\u2019s tariff year adds $12 a bike on overseas suppliers. Real importers also chose when to buy: pulling cargo forward avoids the higher tariff but raises the stock you must still sell, which is the too-many side of the newsvendor trade-off."]);
  return out.length?out.map(([h,b,c])=>`<div class="lens-world"><p><b>${h}</b></p><p>${b}</p><p class="cap">${c}</p></div>`).join("")+`<p class="cap">The sources are listed, with how each was checked, in the Guide under References and data sources. A real company is an example of an idea, not a measurement of the game.</p>`:"";}

function lensBoardHTML(R){
  const bs=KEYS.map(k=>lensBike(R,k)),S=lensShares(R),sh=k=>S&&S[k].tot>0?S[k].fast/S[k].tot:null,sd0=k=>BASE[k].cv;
  const gm=R.rev>0?R.profit/R.rev:0,box=(t,sub,body)=>`<div class="lens-box"><h4 class="sub4">${t}</h4><p class="cap">${sub}</p>${body}</div>`;
  const fc=box("1. How you forecast","Did you improve on the group?",`<ul class="list"><li>Your forecast missed by <b>${pc(R.fcErr,1)}</b>.</li><li>The mean of the six analysts missed by <b>${pc(R.consErr,1)}</b>.</li><li>${R.fcErr<R.consErr-0.0005?"You beat the group.":R.fcErr>R.consErr+0.0005?"The group beat you.":"You and the group were level."}</li></ul>`);
  const op=box("2. Which options you took, and the risk they carry","Risk measured as a standard deviation.",`<ul class="list">${KEYS.map(k=>`<li>${NAME[k]}: typical error \u00b1${pc(R.D[k].cv)} (it would be \u00b1${pc(sd0(k))} with no options). Standard deviation of demand: about <b>${num(R.D[k].mu*R.D[k].cv,1)}k</b> a month.</li>`).join("")}</ul>`);
  const bl=box("3. How you balanced too few against too many","Costs on the income statement, and the ones that are not.",`<ul class="list"><li>Critical ratios: ${bs.map(b=>`${NAME[b.k]} <b>${pc(b.cr,0)}</b>`).join(", ")}. In-stock probability you bought: ${bs.map(b=>`${NAME[b.k]} <b>${pc(b.csl,0)}</b>`).join(", ")}.</li><li>Understocking cost (margin you never booked): <b>${M$(R.lostMargin)}</b>. Overstocking cost (leftover loss): <b>${M$(R.over)}</b>. Neither appears as a line on an income statement.</li></ul>`);
  const fx=box("4. How flexible your supply chain was","What flexibility cost, and what it was for.",`<ul class="list">${S?`<li>Bikes from suppliers a month or less away: ${KEYS.map(k=>`${NAME[k]} <b>${pc(sh(k))}</b>`).join(", ")}.</li>`:""}<li>Speed premiums <b>${M$(R.prem)}</b>, sign-up fees <b>${M$(R.setup||0)}</b>, change fees <b>${M$(R.fees||0)}</b>${G.revs&&R.y===G.y?`, plan revisions: <b>${G.revs.length}</b>`:""}.</li></ul>`);
  return `<p>Another supply chain simulation judges a year on four things: its forecasting method, the options and risk chosen, how over- and under-stocking were balanced, and how flexible the supply chain was. This is your year, in the same four lenses, using this game\u2019s own numbers. It is a way of seeing, not a score.</p>
  <div class="lens-grid">${fc}${op}${bl}${fx}</div><p class="sumbox">Profit this year was <b>${M$(R.profit)}</b> on revenue of <b>${M$(R.rev)}</b>, a margin of <b>${pc(gm,1)}</b>. That is profit after production, holding and fees, which is how a simulation that reports gross margin builds it.</p>`;}

/* ---------- 7. Reflection and downloads (available at every help level) ---------- */
function lensCSV(){
  const head=["Year","Bike","Forecast per month (k)","Analyst average per month (k)","Actual demand per month (k)","Bikes received (k)","Bikes sold (k)","Lost sales (k)","Leftover (k)","Fill rate","Price ($)","Unit cost, cheapest open supplier ($)","Clearance price ($)","Critical ratio","In-stock probability of your order","Profit, both bikes ($k)"];
  const q=v=>/[",\n]/.test(String(v))?`"${String(v).replace(/"/g,'""')}"`:String(v),rows=[head];
  G.results.forEach(R=>KEYS.forEach(k=>{const b=lensBike(R,k),cons=lensAvg(R.an[k]);
    rows.push([R.y+1,NAME[k],R.fc[k].toFixed(2),cons.toFixed(2),R.meanDem[k].toFixed(2),b.Q.toFixed(2),b.sold.toFixed(2),b.lost.toFixed(2),b.left.toFixed(2),b.fill.toFixed(4),b.P.toFixed(2),b.cost.toFixed(2),b.clr.toFixed(2),b.cr.toFixed(4),b.csl.toFixed(4),k===KEYS[0]?R.profit.toFixed(1):""]);}));
  return "\ufeff"+rows.map(r=>r.map(q).join(",")).join("\r\n")+"\r\n";}
function lensText(){
  const L=["GRADIENT FOUNDRY: MY DECISIONS AND NOTES","This file holds your own numbers and your own notes. It writes nothing for you: your reports and answers are yours to write.","World code: "+G.cfg.seed+"   Track: "+(G.cfg.track==="director"?"Director":"Analyst"),""];
  G.results.forEach(R=>{const nm=(R.opts||[]).map(i=>OPTS[i]&&OPTS[i].n).filter(Boolean).join(", ")||"none",rf=(G.reflect&&G.reflect[R.y])||{};
    L.push("YEAR "+(R.y+1),"Options: "+nm,"Forecast per month: "+KEYS.map(k=>NAME[k]+" "+R.fc[k].toFixed(1)+"k").join(", ")+" (analysts\u2019 average "+KEYS.map(k=>lensAvg(R.an[k]).toFixed(1)+"k").join(" and ")+"; actual "+KEYS.map(k=>R.meanDem[k].toFixed(1)+"k").join(" and ")+")",
      "Bikes by supplier (k): "+SUPS.map((s,i)=>s.n+" "+((R.acc.bySup||[])[i]||0).toFixed(1)).join(", "),"Profit "+M$(R.profit)+" ("+pc(R.ratio,0)+" of the hindsight potential), board votes "+R.votes+" of 5",
      "My plan: "+(R.note||"(none written)"),"What I would say about my strategy and why: "+(rf.why||"(not written)"),"What I learned: "+(rf.learned||"(not written)"),"What I would change: "+(rf.change||"(not written)"),"");});
  return L.join("\r\n");}
function lensReflectHTML(R){const rf=(G.reflect&&G.reflect[R.y])||{};
  const ta=(id,lab)=>`<label class="lens-ta">${lab}<textarea data-r="${id}" rows="3" maxlength="1500">${esc(rf[id]||"")}</textarea></label>`;
  return `<p>Writing it down is how a year becomes learning. These notes stay on this device and go into your download. They are for you; nothing here writes them for you.</p>
  ${ta("why","What was your strategy this year, and why?")}${ta("learned","What did you learn?")}${ta("change","What would you do differently?")}<p class="tag2" id="lensSaved" aria-live="polite"></p>
  <div class="actions lens-act"><button class="btn" type="button" id="lensCsv">Download every year so far (CSV for Excel)</button><button class="btn" type="button" id="lensTxt">Download my decisions and notes (text)</button></div>`;}

/* ---------- the card ---------- */
function lensRender(R){const host=$("#lensB");if(!host)return;host.innerHTML="";if(!R||R.y!==G.y||!R.D||!R.m||!R.an||!R.cmin)return;
  const full=lensOn();
  host.innerHTML=`<details class="card lens ux" id="lensCard"${LENS.card?" open":""}><summary><b>Through the course\u2019s eyes</b><span class="sub">${full?"Concepts, strategic fit, the hand calculation, variability and capacity":"Your notes and your numbers to download"}</span></summary><div class="lens-body">
    ${full?lensDet("concepts","The ideas this year used","Each one with the name your textbook gives it",lensConceptsHTML(R))
      +lensDet("fit","Strategic fit and the cost of speed","Is your supply chain as responsive as each bike needs?",lensFitHTML(R))
      +lensDet("svc","Service levels and the hand calculation","In-stock probability, expected against actual, and a calculator",lensServiceHTML(R))
      +lensDet("var","Where the variability came from","Demand, supply and judgement, with bias and noise",lensVarHTML(R))
      +(lensBullHTML(R)?lensDet("bw","Did your orders amplify demand?","A first look at the bullwhip effect, from your own orders",lensBullHTML(R)):"")
      +(lensDualHTML(R)?lensDet("dual","Where capacity limited you","What one more thousand bikes of capacity would have earned",lensDualHTML(R)):"")
      +(lensWorldHTML(R)?lensDet("real","The same ideas in the real world","A company or event that matches an idea your year used, with sources",lensWorldHTML(R)):"")
      +lensDet("board","How a different board would see this year","Forecasting, option risk, balance and flexibility",lensBoardHTML(R)):""}
    ${lensDet("notes","Your notes and your numbers","Reflection prompts, and downloads for Excel",lensReflectHTML(R),true)}</div></details>`;
  const card=host.firstChild;card.addEventListener("toggle",e=>{if(e.target===card)LENS.card=card.open;});
  card.querySelectorAll("details.lens-s").forEach(d=>d.addEventListener("toggle",()=>{LENS[d.dataset.lens]=d.open;}));
  lensCalcWire(card);
  card.querySelectorAll("[data-r]").forEach(t=>t.addEventListener("input",()=>{G.reflect=G.reflect||{};G.reflect[R.y]=Object.assign({},G.reflect[R.y],{[t.dataset.r]:t.value});saveGame();$("#lensSaved").textContent="Saved on this device.";}));
  $("#lensCsv").addEventListener("click",()=>lensDown("gradient-foundry-my-numbers.csv",lensCSV(),"text/csv"));
  $("#lensTxt").addEventListener("click",()=>lensDown("gradient-foundry-my-notes.txt",lensText(),"text/plain"));}
/** The final screen's summary: which ideas came up in which years. Works from the results alone. */
function lensFinalHTML(){if(!G.results||!G.results.length)return "";
  const by={},order=[];G.results.forEach(R=>lensConcepts(R).forEach(c=>{if(!by[c.id]){by[c.id]={c,years:[]};order.push(c.id);}by[c.id].years.push(R.y+1);}));
  return `<div class="card" id="lensFinal"><h3>The ideas your four years used</h3><p class="cap">Which course ideas showed up in your game, and in which years. The name in the last column is what your textbook calls it.</p><div class="scroll"><table class="tbl"><caption class="vh">Course ideas and the years they appeared</caption><thead><tr><th scope="col" class="l">The idea</th><th scope="col" class="l">Years</th><th scope="col" class="l">Your textbook calls it</th><th scope="col" class="l">In the course</th></tr></thead><tbody>${order.map(id=>{const x=by[id];return `<tr><td class="l"><b>${x.c.term}</b></td><td class="l">${x.years.join(", ")}</td><td class="l">${x.c.book}</td><td class="l">${x.c.where}</td></tr>`;}).join("")}</tbody></table></div></div>`;}
