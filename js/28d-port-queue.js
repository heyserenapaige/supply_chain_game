/* ===== B1, stage 1: the port is a waiting line. Display only; no result, score or saved game changes. =====
 * The game still delays a strike month's overseas deliveries by exactly one month. This piece explains why that is about right, using a simple waiting-line model:
 * ships keep arriving while the port is closed, a backlog builds, and when the port reopens only its spare capacity works the backlog down.
 * Three panels (a closed <details>, remembered while you play): inside the Shipping Watch card (Director Track), in the Production room from the strike month on (both tracks),
 * and in the Board room afterwards; plus a Guide card with two sliders. The panels show from the Coach level up; the Guide card is always there.
 * Every figure is one of: ENGINE (the game's own numbers), CALIBRATION (a labelled assumption: PQ.U and PQ.DAYS) or SOURCE (a numbered reference).
 * Arrivals are recomputed with monthLots (the engine's own call), once with the strike and once without; the "what the strike cost" figure is the difference between two replayDetail runs,
 * the second with the year's event removed for the length of the call and put back in a finally block. */
const PQ={U:STRIKEQ.U,DAYS:STRIKEQ.DAYS,D:STRIKEQ.D,open:{},gU:87,gD:3.9};   // calibration, shared with the engine rule (STRIKEQ): 87% of the port in use; closed just long enough that it is back to normal after DAYS days
const pqQ={peak:(u,d)=>u*d,clear:(u,d)=>u*d/(1-u),back:(u,d)=>d/(1-u),perDay:u=>u/(1-u),at:(t,u,d)=>t<=d?u*t:Math.max(0,u*d-(1-u)*(t-d))};
const pqOn=()=>G.cfg.help>=1,pqFar=l=>SUPS[l.i].L>=2,pqK=(v,d=1)=>num(v,d)+"k";
const pqEv=()=>{const e=W().ev;return e&&e.type==="strike"?e:null;};
const PQ_CAL="Chosen so the port is back to normal one month after the strike starts, which is how long the game\u2019s rule delays deliveries. The 87% is close to the roughly 13% spare capacity analysts reported for US East and Gulf ports in 2024.";
const pqPill=(k)=>`<span class="pq-pill ${k==="E"?"e":k==="C"?"c":"s"}">${k==="E"?"ENGINE":k==="C"?"CALIBRATION":"SOURCE"}</span>`;
const pqDet=(id,title,sub,body)=>`<details class="pq" data-pq-id="${id}"${PQ.open[id]?" open":""}><summary><b>${title}</b><span class="sub">${sub}</span></summary><div class="pq-b">${body}</div></details>`;
const pqAlt=(head,rows)=>`<details class="pq-alt"><summary>Show the chart as a table</summary><div class="scroll"><table class="tbl pq-tbl"><thead><tr>${head.map((h,i)=>`<th scope="col" class="${i?"uc":"l"}">${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i?"uc":"l"}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
const pqChart=(kind,attrs)=>`<div class="pq-chart" data-pq-chart="${kind}" ${attrs||""}></div>`;
function pqFacts(u,d){return `<div class="pq-facts"><div class="pq-f"><b>${pc(u,0)}</b><span>of the port\u2019s capacity in use, normally</span></div><div class="pq-f"><b>${num(d,1)} days</b><span>the port is closed by the strike</span></div><div class="pq-f"><b>${num(pqQ.peak(u,d),1)} days</b><span>of arrivals piled up when it reopens: the backlog</span></div><div class="pq-f"><b>${pc(1-u,0)}</b><span>spare capacity a day: all that works the backlog down</span></div><div class="pq-f hl"><b>Day ${Math.round(pqQ.back(u,d))}</b><span>back to normal, ${num(pqQ.clear(u,d),1)} days after it reopens</span></div></div>`;}
/** The batches due in the strike month from suppliers with a lead time of 2+ months: the same call the Shipping Watch makes. */
function pqBatches(t0,watchOnly){
  const ls=monthLots(t0,G.prod,null,G.defLots,null,G.act).filter(pqFar),by={};ls.forEach(l=>{const k=l.i+"|"+l.k;by[k]=by[k]||{i:l.i,k:l.k,q:0};by[k].q+=l.q;});
  const rows=Object.values(by).sort((a,b)=>a.i-b.i||(a.k<b.k?-1:1)),total=rows.reduce((s,r)=>s+r.q,0),nx=FULL[Math.min(11,t0+1)];
  const Q=!!G.cfg.queue,f=Q?strikeShare(0):1,late=total*f;
  const html=rows.length?`<div class="scroll"><table class="tbl pq-tbl"><caption class="vh">Your overseas batches due in ${FULL[t0]}</caption><thead><tr><th scope="col" class="l">Supplier</th><th scope="col" class="l">Bike</th><th scope="col" class="uc">Bikes</th><th scope="col" class="${Q?"uc":"l"}">${Q?(watchOnly?"Would be late":"Late"):(watchOnly?"Due \u2192 would arrive":"Due \u2192 arrives")}</th></tr></thead><tbody>${rows.map(r=>`<tr><td class="l">${SUPS[r.i].n}</td><td class="l">${NAME[r.k]}</td><td class="uc">${pqK(r.q)}</td>${Q?`<td class="uc">${pqK(r.q*f,2)}</td>`:`<td class="l">${FULL[t0].slice(0,3)} \u2192 ${nx.slice(0,3)}</td>`}</tr>`).join("")}<tr><td class="l" colspan="2"><b>All</b></td><td class="uc"><b>${pqK(total)}</b></td><td class="${Q?"uc":""}">${Q?`<b>${pqK(late,2)}</b>`:""}</td></tr></tbody></table></div>${Q?`<p class="cap">Late means arriving in ${nx} instead of ${FULL[t0]}: ${pc(f,1)} of each batch, by the port\u2019s queue. The rest arrives on time.</p>`:""}`:`<p class="cap">Nothing from suppliers with a lead time of 2+ months is due in ${FULL[t0]}, so this strike would not delay anything you ordered.</p>`;
  return {rows,total,html,nx,late,f,Q};}
/** Director Track only: what the air-freight response keeps on time, by the engine's own rule. */
function pqAir(ev){const o={},stub={choice:{type:"strike",opt:"expedite"}},arr=monthLots(ev.t0,G.prod,ev,G.defLots,o,stub),air=arr.filter(l=>pqFar(l)&&l.c>costOf(l.k,l.i)+1e-9),on=air.reduce((s,l)=>s+l.q,0),held=(o[ev.t0+1]||[]).reduce((s,l)=>s+l.q,0);
  return `<p class="pq-note good"><b>Director Track: air freight.</b> It puts up to ${pqK(DR.AIR_MAX_Q,0)} of the affected bikes at the front of the line, at +$${DR.AIR_FEE} a bike, Trail first. For this plan that is <b>${pqK(on)}</b> on time for about <b>${M$(on*DR.AIR_FEE)}</b> of fees; the other <b>${pqK(held)}</b> still wait.</p>`;}

/* ---------- the three panels ---------- */
/** In the Production room from the strike month on (both tracks). */
function pqMonthHTML(){const ev=pqEv();if(!pqOn()||!ev||G.m<ev.t0)return "";
  const bt=pqBatches(ev.t0),mo=FULL[ev.t0],u=PQ.U,d=PQ.D;
  const back=[0,d/2,d,d+(pqQ.back(u,d)-d)/3,d+2*(pqQ.back(u,d)-d)/3,pqQ.back(u,d)].map(t=>[num(t,1)+(t===0?" (strike starts)":t===d?" (reopens)":t===pqQ.back(u,d)?" (back to normal)":""),num(pqQ.at(t,u,d),1)]);
  return pqDet("month","Port queue: why one strike keeps deliveries late for about a month",`${mo}: port strike`,
   `<p>A strike closes the port for a few days, but ships keep arriving, so a backlog piles up. When the port reopens it can only work a little faster than ships arrive. That small spare capacity is all that works the backlog down, so it takes far longer to clear than the port was closed. ${pqPill("C")}</p>
   ${pqFacts(u,d)}<p class="cap">${PQ_CAL}</p>${pqChart("backlog")}<div class="pq-key"><span><i class="sw closed"></i>Port closed</span><span><i class="sw back"></i>Backlog at the port</span></div>${pqAlt(["Day","Backlog (days of arrivals)"],back)}
   <h4>Your batches in the line ${pqPill("E")}</h4><p class="cap">The batches due in ${mo} from suppliers with a lead time of 2+ months.</p>${bt.html}
   <p class="pq-note"><b>What the game does:</b> ${bt.Q?`each batch waits its own turn in the port\u2019s queue, so ${pc(bt.f,1)} of ${mo}\u2019s overseas deliveries (${pqK(bt.late,1)}) fall after the month end and arrive in ${bt.nx}, and the rest arrive on time. The port is back to normal on day ${Math.round(pqQ.back(u,d))}, so later months are not delayed. (This is the start-screen setting \u201cPort strikes follow a waiting line\u201d.)`:`${bt.total>0?`it moves all ${pqK(bt.total,0)} of ${mo}\u2019s overseas deliveries to ${bt.nx}`:`it moves ${mo}\u2019s overseas deliveries to ${bt.nx}`}, which is about how long the port takes to get back to normal. It does not follow each ship\u2019s own wait; the start-screen setting \u201cPort strikes follow a waiting line\u201d does.`}</p>
   ${G.act?pqAir(ev):`<p class="cap">On the Analyst Track there is nothing to decide: the strike simply happens.</p>`}`);}
/** Inside the Shipping Watch card (Director Track): what a strike would do, before it happens. */
function pqWatchHTML(wn){if(!pqOn()||!wn)return "";const bt=pqBatches(wn.t0,true),u=PQ.U,d=PQ.D;
  return pqDet("watch","Port queue: if it goes ahead",`${FULL[wn.t0]}`,
   `<p>A strike would close the port for a few days, and the backlog would take about a month to clear. Anything due while that is going on would arrive after it. ${pqPill("C")}</p>
   <div class="pq-facts three"><div class="pq-f"><b>${num(d,1)} days</b><span>port closed</span></div><div class="pq-f"><b>${num(pqQ.peak(u,d),1)} days</b><span>backlog when it reopens</span></div><div class="pq-f hl"><b>Day ${Math.round(pqQ.back(u,d))}</b><span>back to normal</span></div></div>
   <p class="cap">${bt.total>0?(bt.Q?`If it goes ahead, ${pc(bt.f,1)} of these batches would arrive in ${bt.nx} instead of ${FULL[wn.t0]}, and the rest on time.`:`If it goes ahead, these batches would arrive in ${bt.nx} instead of ${FULL[wn.t0]}.`):""} ${pqPill("E")}</p>${bt.html}`);}
/** In the Board room, for a year with a port strike. Recomputes arrivals with and without the strike; cached until the year changes. */
function pqModel(prod,ev,act){const def=[],out=[];for(let m=0;m<12;m++){const ls=monthLots(m,prod,ev,def,def,act).filter(pqFar);out.push(ls.reduce((s,l)=>s+l.q,0));}return out;}
function pqBoardCalc(R){const ev=pqEv();if(!ev||R.y!==G.y||!G.prod||!G.prod.length)return null;
  const key=G.y+"|"+R.profit+"|"+ev.t0;if(PQ.cache&&PQ.cache.key===key)return PQ.cache.v;
  const act=G.act||null,withS=pqModel(G.prod,ev,act),noS=pqModel(G.prod,null,act),w=W(),saved=w.ev;let pw=0,pn=0;
  try{pw=replayDetail(G.prod,act).profit;w.ev=null;pn=replayDetail(G.prod,act).profit;}finally{w.ev=saved;}
  const v={ev,withS,noS,cost:pn-pw,t0:ev.t0};PQ.cache={key,v};return v;}
function pqBoardHTML(R){if(!pqOn())return "";const c=pqBoardCalc(R);if(!c)return "";
  const mo=FULL[c.t0],nx=FULL[Math.min(11,c.t0+1)],held=c.noS[c.t0]-c.withS[c.t0],sw=c.withS.reduce((s,v)=>s+v,0),sn=c.noS.reduce((s,v)=>s+v,0),sgn=c.cost>=0;
  const series=JSON.stringify({a:c.noS.map(v=>Math.round(v*1000)/1000),b:c.withS.map(v=>Math.round(v*1000)/1000),t0:c.t0});
  return pqDet("board","Port queue: what the strike did",`${mo}: port strike`,
   `<p>${mo}\u2019s port strike delayed overseas deliveries (the line above), now with the numbers. ${pqPill("E")}</p>
   <div class="pq-facts three"><div class="pq-f"><b>${pqK(held)}</b><span>bikes held back from ${mo}</span></div><div class="pq-f"><b>${pqK(c.withS[Math.min(11,c.t0+1)],0)}</b><span>arrived in ${nx}, against ${pqK(c.noS[Math.min(11,c.t0+1)],0)} with no strike</span></div><div class="pq-f hl"><b>${pqK(sw,0)} of ${pqK(sn,0)}</b><span>overseas bikes still arrived within the year</span></div></div>
   ${pqChart("arrivals",`data-series='${series}'`)}<div class="pq-key"><span><i class="sw none"></i>With no strike</span><span><i class="sw yr"></i>Your year, with the strike</span></div>
   <p class="cap">${c.withS[c.t0]<0.05?`In ${mo} nothing from these suppliers arrives`:held>0.05?`In ${mo} ${pqK(c.withS[c.t0],0)} of the ${pqK(c.noS[c.t0],0)} due arrives on time and ${pqK(held,1)} waits`:`Almost nothing was due from these suppliers in ${mo}`}; ${nx} receives ${pqK(c.withS[Math.min(11,c.t0+1)],0)}.</p>
   ${pqAlt(["Month","No strike","With the strike"],MON.map((m,i)=>[m,pqK(c.noS[i],0),pqK(c.withS[i],0)]))}
   <div class="pq-cmp"><div><span>Your year\u2019s profit</span><b>${M$(R.profit)}</b></div><div><span>Same plan, no strike</span><b>${M$(R.profit+c.cost)}</b></div><div><span>${sgn?"What the strike cost this plan":"What the strike saved this plan"}</span><b class="${sgn?"bad":"good"}">${M$(Math.abs(c.cost))}</b></div></div>
   <p class="pq-note">The no-strike figure is the game\u2019s own replay of the same plan with the event removed, and the cost is the difference between the two replays. This panel only adds the picture and the numbers: the year\u2019s results are exactly what the game already computes.</p>`);}
function portRender(R){const h=$("#portB");if(h)h.innerHTML=R&&R.y===G.y?pqBoardHTML(R):"";}

/* ---------- the Guide card: waiting time against how busy the port is ---------- */
function pqGuideCardHTML(){return `<div class="card guide" id="g-queue"><h2>Why a short strike leaves a long delay</h2>
  <p class="cap">A port is a waiting line. While it is closed ships keep arriving, and when it reopens it can only work a little faster than they arrive. Try the two sliders: the busier the port normally is, the longer a backlog takes to clear.</p>
  <div class="pq-sliders"><div class="slide"><label for="pqU">Share of the port normally in use</label><input type="range" id="pqU" min="50" max="98" step="1" value="${PQ.gU}"><output id="pqUo" for="pqU"></output></div><div class="slide"><label for="pqD">Days closed</label><input type="range" id="pqD" min="1" max="14" step="0.1" value="${PQ.gD}"><output id="pqDo" for="pqD"></output></div></div>
  <div id="pqG"></div>
  <div class="split"><div><h3>The same shape, from real life</h3><p>Before the October 2024 dock strike on the US East and Gulf coasts, the analysts at Sea-Intelligence estimated that the ports had only about 13% spare capacity, so it would take about six days to clear the backlog from each day of strike (four to five with a little more spare capacity). They said a one-week strike would not be cleared until mid-November.${R("sea677")} Maersk said a one-week shutdown could need up to six weeks of recovery.${R("marinelink")} The strike itself lasted three days, and a supply-chain data firm still expected the backlog to take more than a month to clear.${R("ila")}</p><p>The curve gives 6.7 days per day at 87% in use: the same story. The game\u2019s 87% is a calibration chosen so a strike month is back to normal after a month; it is close to the analysts\u2019 figure, not an exact match.</p><p>The game has two strike rules. By default a strike delays all of a month\u2019s overseas deliveries by a month, which is about fifteen times harsher than this queue says. The start-screen setting \u201cPort strikes follow a waiting line\u201d makes each batch wait its own turn, so an ordinary closure of a few days delays only about ${pc(strikeShare(0),1)} of that month\u2019s deliveries by a month.</p></div>
  <div><h3>New words</h3><p>Backlog, port utilization, spare capacity and queue are explained in the Glossary below.</p></div></div></div>`;}
function pqGuideRender(){const g=$("#pqG");if(!g)return;const u=PQ.gU/100,d=PQ.gD;g.dataset.r="1";
  const uo=$("#pqUo"),dO=$("#pqDo");if(uo)uo.textContent=PQ.gU+"%";if(dO)dO.textContent=num(d,1)+" days";
  const refs=[50,70,80,87,90,95].map(p=>[p+"%"+(p===87?" (the game)":""),num(pqQ.perDay(p/100),1),num(pqQ.back(p/100,d),1)]);
  g.innerHTML=`${pqChart("curve",`data-u="${PQ.gU}" data-d="${d}"`)}<div class="pq-facts three"><div class="pq-f"><b>${num(pqQ.perDay(u),1)} days</b><span>to clear, for every day closed</span></div><div class="pq-f"><b>${num(pqQ.peak(u,d),1)} days</b><span>backlog after ${num(d,1)} days closed</span></div><div class="pq-f hl"><b>${num(pqQ.clear(u,d),1)} days</b><span>after it reopens until back to normal (day ${Math.round(pqQ.back(u,d))})</span></div></div>${pqAlt(["In use","Days to clear per day closed","Back to normal after "+num(d,1)+" days closed (day)"],refs)}`;}

/* ---------- the charts (drawn at the width the page gives them; redrawn when that changes) ---------- */
function pqTicks(a,b,n){const r=(b-a)/n,p=Math.pow(10,Math.floor(Math.log10(r))),f=r/p,s=(f<1.5?1:f<3?2:f<7?5:10)*p,o=[];for(let v=Math.ceil(a/s-1e-9)*s;v<=b+1e-9;v+=s)o.push(+v.toFixed(6));return o;}
function pqFrame(w,h,xd,yd,xl,yl,pl,noX){pl=pl||54;const pr=14,pt=14,pb=46,X=v=>pl+(v-xd[0])/(xd[1]-xd[0])*(w-pl-pr),Y=v=>h-pb-(v-yd[0])/(yd[1]-yd[0])*(h-pt-pb);let s="";
  for(const t of pqTicks(yd[0],yd[1],5))s+=`<line x1="${pl}" x2="${w-pr}" y1="${Y(t)}" y2="${Y(t)}" class="pq-g"/><text x="${pl-8}" y="${Y(t)+4}" text-anchor="end" class="pq-t">${t}</text>`;
  if(!noX)for(const t of pqTicks(xd[0],xd[1],6))s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${h-pb}" y2="${h-pb+5}" class="pq-a"/><text x="${X(t)}" y="${h-pb+20}" text-anchor="middle" class="pq-t">${t}</text>`;
  s+=`<line x1="${pl}" x2="${w-pr}" y1="${h-pb}" y2="${h-pb}" class="pq-a"/><text x="${(pl+w-pr)/2}" y="${h-8}" text-anchor="middle" class="pq-t">${xl}</text>`;
  if(yl)s+=`<text transform="translate(14 ${(pt+h-pb)/2}) rotate(-90)" text-anchor="middle" class="pq-t">${yl}</text>`;
  return {X,Y,s,pt,pb};}
const pqLab=(x,y,t,cls,anchor,w)=>{const tw=t.length*6.6;if(anchor==="start"&&x+tw>w-6)anchor="end";if(anchor==="end"&&x-tw<6)anchor="start";return `<text x="${x}" y="${y}" text-anchor="${anchor}" class="pq-l ${cls}">${t}</text>`;};
function pqBacklogSVG(w){const u=PQ.U,d=PQ.D,h=260,back=pqQ.back(u,d),xmax=Math.max(40,Math.ceil((back+8)/5)*5),ymax=Math.max(1,Math.ceil(pqQ.peak(u,d)*1.25*2)/2),f=pqFrame(w,h,[0,xmax],[0,ymax],"Days after the strike starts","Backlog (days of arrivals)"),X=f.X,Y=f.Y,narrow=w<520;
  const line=[[0,0],[d,pqQ.peak(u,d)],[back,0]].map(p=>X(p[0]).toFixed(1)+","+Y(p[1]).toFixed(1)).join(" ");
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Backlog at the port after a strike. It builds for ${num(d,1)} days to ${num(pqQ.peak(u,d),1)} days of arrivals, then clears by day ${Math.round(back)}." class="pq-svg">`+f.s;
  s+=`<rect x="${X(0)}" y="${f.pt}" width="${Math.max(2,X(d)-X(0))}" height="${h-f.pb-f.pt}" class="pq-closed"/><polygon points="${X(0)},${Y(0)} ${line} ${X(back)},${Y(0)}" class="pq-fill"/><polyline points="${line}" class="pq-line" fill="none"/><circle cx="${X(d)}" cy="${Y(pqQ.peak(u,d))}" r="5" class="pq-dot"/>`;
  s+=pqLab(X(d)+8,Y(pqQ.peak(u,d))-(narrow?4:8),narrow?`Backlog ${num(pqQ.peak(u,d),1)} d`:`Reopens: backlog ${num(pqQ.peak(u,d),1)} days`,"b","start",w);
  s+=`<line x1="${X(PQ.DAYS)}" x2="${X(PQ.DAYS)}" y1="${f.pt}" y2="${h-f.pb}" class="pq-dash"/>`+pqLab(X(PQ.DAYS)+5,f.pt+12,narrow?"Month end":"End of the month","m","start",w);
  s+=pqLab(X(back)+(narrow?-12:8),Y(0)-10,(narrow?"Normal: day ":"Back to normal: day ")+Math.round(back),"g",narrow?"end":"start",w);
  if(!narrow)s+=pqLab(X(0)+4,f.pt+12,"Port closed","r","start",w);
  return s+"</svg>";}
function pqArrivalsSVG(w,S){const h=280,ymax=Math.ceil(Math.max(...S.a,...S.b,1)/50)*50||50,f=pqFrame(w,h,[0,12],[0,ymax],"Month","Overseas bikes arriving (thousands)",54,true),X=f.X,Y=f.Y,bw=(X(1)-X(0))*0.38;
  let o=`<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Overseas bikes arriving each month, with and without the strike. In ${FULL[S.t0]} ${S.b[S.t0]<0.05?"nothing arrives":"less arrives"}; ${FULL[Math.min(11,S.t0+1)]} receives ${num(S.b[Math.min(11,S.t0+1)],0)}k." class="pq-svg">`+f.s;
  for(let m=0;m<12;m++){const cx=(X(m)+X(m+1))/2,a=S.a[m],b=S.b[m];
    o+=`<text x="${cx}" y="${h-26}" text-anchor="middle" class="pq-t">${(X(1)-X(0))<32?MON[m][0]:MON[m]}</text>`;
    if(a>0.05)o+=`<rect x="${cx-bw-1}" y="${Y(a)}" width="${bw}" height="${Y(0)-Y(a)}" fill="none" class="pq-bar0"/>`;
    if(b>0.05)o+=`<rect x="${cx+1}" y="${Y(b)}" width="${bw}" height="${Y(0)-Y(b)}" class="pq-bar1"/>`;}
  return o+"</svg>";}
function pqCurveSVG(w,u100,d){const h=270,cap=30,f=pqFrame(w,h,[50,98],[0,cap],"Share of the port normally in use (%)","Days to clear, per day closed"),X=f.X,Y=f.Y;let pts="";
  for(let p=50;p<=98;p+=0.5){const v=pqQ.perDay(p/100);if(v<=cap)pts+=X(p).toFixed(1)+","+Y(v).toFixed(1)+" ";}
  const v=pqQ.perDay(u100/100),inside=v<=cap;
  let o=`<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Days the port needs to clear the backlog for each day it was closed, against the share of capacity in use. It is 1 day at 50%, 6.7 days at 87% and 19 days at 95%, and climbs steeply after that." class="pq-svg">`+f.s;
  o+=`<polyline points="${pts}" class="pq-line" fill="none"/><line x1="${X(u100)}" x2="${X(u100)}" y1="${f.pt}" y2="${h-f.pb}" class="pq-dash am"/><circle cx="${X(u100)}" cy="${inside?Y(v):Y(cap)}" r="6" class="pq-dot am"/>`;
  o+=pqLab(X(u100)+(u100>80?-10:10),(inside?Y(v):Y(cap))+(inside?-10:16),(inside?num(v,1):"more than "+cap)+" days","a",u100>80?"end":"start",w);
  o+=`<circle cx="${X(87)}" cy="${Y(pqQ.perDay(.87))}" r="4" class="pq-ring"/>`+(u100>=80&&u100<=94?"":pqLab(X(87)-8,f.pt+12,"Game: 87%","i","end",w));
  return o+"</svg>";}
function pqDraw(el){const w=Math.floor(el.clientWidth||0);if(w<200||el.dataset.w==String(w))return;el.dataset.w=String(w);
  const k=el.dataset.pqChart;if(k==="backlog")el.innerHTML=pqBacklogSVG(w);
  else if(k==="arrivals"){try{el.innerHTML=pqArrivalsSVG(w,JSON.parse(el.dataset.series));}catch(e){el.innerHTML="";}}
  else if(k==="curve")el.innerHTML=pqCurveSVG(w,+el.dataset.u,+el.dataset.d);}
const pqRO=typeof ResizeObserver==="function"?new ResizeObserver(es=>es.forEach(e=>pqDraw(e.target))):null;
function pqScan(){const g=$("#pqG");if(g&&!g.dataset.r)pqGuideRender();document.querySelectorAll(".pq-chart:not([data-pq])").forEach(el=>{el.dataset.pq="1";if(pqRO)pqRO.observe(el);pqDraw(el);});}
(function pqWire(){
  document.addEventListener("toggle",e=>{const d=e.target;if(d&&d.classList&&d.classList.contains("pq")&&d.dataset.pqId)PQ.open[d.dataset.pqId]=d.open;},true);
  document.addEventListener("input",e=>{const t=e.target;if(!t||(t.id!=="pqU"&&t.id!=="pqD"))return;if(t.id==="pqU")PQ.gU=+t.value;else PQ.gD=+t.value;pqGuideRender();pqScan();});
  const go=()=>{let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;pqScan();});}).observe(document.body,{childList:true,subtree:true});pqScan();};
  if(document.body)go();else document.addEventListener("DOMContentLoaded",go);})();
