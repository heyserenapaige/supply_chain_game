/* ===== A2: WHAT IT WAS WORTH ("Your order against every other order size") =====
 * A closed card in the Board room. For each bike it replays the year just played with that bike's scheduled volumes scaled up and down, everything else exactly as played
 * (levers, contracts, events, the other bike), using the same replay (replayDetail) the board uses to judge decisions. It shows the year's profit at every order size, your order and
 * the best order in hindsight, and the cost of being wrong on each side: sales lost (too few bikes) and leftover loss (too many). It never changes a result, a score or a saved game.
 * It must agree with the Board room: at "your order" the profit, lost margin, leftover loss, holding cost and premiums equal the board's own figures (the card checks and says so).
 * A closeout you chose counts the way the board counts it, and the change fees and research the replay does not include are taken off, so the numbers are the real ones. */
const WORTH={open:false,bike:KEYS[0],q:null,cache:null,rt:null,S0:0.30,S1:1.80,STEP:0.025,FINE:0.005};
const wM=v=>"$"+(v/1000).toFixed(2)+"M";                                   // engine money is in $ thousand
const wMn=v=>(Math.abs(v)<5?"":v<0?"\u2212":"")+"$"+Math.abs(v/1000).toFixed(2)+"M";
const wK=(v,d=1)=>v.toFixed(d)+"k";
/** Nice axis ticks between a and b, about n of them. */
function wTicks(a,b,n){const span=b-a,raw=span/n,pw=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/pw,step=(f<1.5?1:f<3?2:f<7?5:10)*pw,out=[];for(let v=Math.ceil(a/step)*step;v<=b+1e-9;v+=step)out.push(+v.toFixed(10));return out;}
/**
 * The whole calculation for the year just played (both bikes), cached until the year changes.
 * @returns {{bikes:{C:object,T:object},board:object,ok:{profit:boolean,lost:boolean,over:boolean,hold:boolean,prem:boolean,all:boolean}}}
 */
function worthCalc(R){
  const key=G.y+"|"+G.results.length+"|"+R.profit;
  if(WORTH.cache&&WORTH.cache.key===key)return WORTH.cache.v;
  const D=R.D||G.D,act=G.act||null,prod=G.prod,fees=(R.fees||0)+(R.research||0),months=[...Array(12).keys()].filter(inSeason).length;
  const caps=SUPS.map((s,i)=>s.blocked?0:capOf(i));
  // The same plan with one bike's volumes scaled by s. Going up, a supplier that would pass its shared capacity gives this bike only the room that is left (never less than it already had).
  const scaled=(k,s)=>{const oths=KEYS.filter(x=>x!==k);return prod.map((sup,i)=>{const o=perKey(x=>sup[x].slice());for(let t=0;t<12;t++){let v=sup[k][t]*s;if(s>1){const ot=oths.map(x=>sup[x][t]),room=Math.max(0,batchOn()?rateMaxFor(i,ot):caps[i]-ot.reduce((a,x)=>a+x,0));if(v>room)v=Math.max(sup[k][t],room);}o[k][t]=v;}return o;});};
  // Pack one replay into the figures the card shows, counting a chosen closeout the way the board counts it.
  const pack=(rd,k,s)=>{let adj=0,hold=rd.hold;const over={},lost={};
    KEYS.forEach(j=>{const q=rd.left[j],cm=R.cmin[j],rt=act&&act.ret&&act.ret[j],r=rt?Math.min(rt.q,q):0,rv=rt&&rt.q>1e-9?rt.rev*r/rt.q:0,q2=q-r;   // q2: what is left after bikes were returned to a supplier
      const carried=PROD[j].policy&&G.y<3;   // stock the policy carries into next year is worth its cost: no leftover loss
      let ov=carried?0:cm*q-rv-clearRev(j,q2,D);const disc=(R.closeout&&R.closeout[j])?R.closeout[j].disc:null;
      if(disc&&q2>1e-9){const pl=closeoutPlan(j,q2,disc,D);if(pl.sold>1e-9){const dumpH=D[j].h*q2*OFF.months;adj+=pl.total-(clearRev(j,q2,D)-dumpH);hold+=pl.hold-dumpH;ov=cm*q-rv-(pl.rev+pl.restRev);
        adj-=rsCoef(act,(R.acc&&R.acc.recS)||{},j)*((pl.rev+pl.restRev)-clearRev(j,q2,D));}}   // a revenue-share supplier also takes its cut of the extra the closeout brought in
      over[j]=ov;lost[j]=(D[j].P-R.cmin[j])*rd.lost[j];});
    return {s:+s.toFixed(3),Q:rd.rec[k],profit:rd.profit+adj-fees,lostUnits:rd.lost[k],leftUnits:rd.left[k],soldUnits:rd.sold[k],lostMargin:lost[k],over:over[k],hold,prem:rd.prem,dem:rd.dem[k],lostAll:lost,overAll:over};};
  const yoursAll=pack(replayDetail(prod,act),KEYS[0],1);   // the totals do not depend on which bike is the focus
  const sum=o=>KEYS.reduce((s,k)=>s+o[k],0),tol=1e-6;
  const ok={profit:Math.abs(yoursAll.profit-R.profit)<tol,lost:Math.abs(sum(yoursAll.lostAll)-R.lostMargin)<tol,over:Math.abs(sum(yoursAll.overAll)-R.over)<tol,hold:Math.abs(yoursAll.hold-R.hold)<tol,prem:Math.abs(yoursAll.prem-R.prem)<tol};
  ok.all=ok.profit&&ok.lost&&ok.over&&ok.hold&&ok.prem;
  const bikes={};
  KEYS.forEach(k=>{
    const cm=R.cmin[k],Cu=D[k].P-cm,unitOver=cm-clearRev(k,1,D),yours=pack(replayDetail(prod,act),k,1);
    const b={k,name:NAME[k],P:D[k].P,cmin:cm,Cu,unitOver,critical:Cu/Math.max(1e-9,Cu+unitOver),forecastTotal:((R.fc&&R.fc[k])||0)*months,
      demandTotal:(R.acc&&R.acc.dem0&&R.acc.dem0[k]!=null)?R.acc.dem0[k]:yours.dem,yourQ:yours.Q,yours,none:!(yours.Q>1e-9),closeout:!!(R.closeout&&R.closeout[k]&&R.closeout[k].sold>1e-9)};
    if(!b.none){
      const pt=s=>pack(replayDetail(s===1?prod:scaled(k,s),act),k,s);
      const coarse=[];for(let s=WORTH.S0;s<=WORTH.S1+1e-9;s+=WORTH.STEP)coarse.push(pt(+s.toFixed(3)));
      let bi=0;coarse.forEach((c,i)=>{if(c.profit>coarse[bi].profit)bi=i;});
      // the best order sits at a sharp corner of the curve, so sample finely around it
      const fine=[];for(let s=coarse[Math.max(0,bi-1)].s;s<=coarse[Math.min(coarse.length-1,bi+1)].s+1e-9;s+=WORTH.FINE)fine.push(pt(+s.toFixed(3)));
      let fb=fine[0];fine.forEach(f=>{if(f.profit>fb.profit)fb=f;});
      const seen=new Set();b.curve=coarse.concat(fine).filter(c=>!seen.has(c.s)&&seen.add(c.s)).sort((x,y)=>x.s-y.s);
      if(fb.profit<yours.profit)fb=yours;                       // your own order is always a candidate
      b.best=fb;b.bestQ=fb.Q;
    }
    bikes[k]=b;});
  const v={bikes,ok,board:{profit:R.profit,lostMargin:R.lostMargin,over:R.over,hold:R.hold,prem:R.prem},months};
  WORTH.cache={key,v};return v;
}
/** The curve read at an amount (linear between the points that were replayed). */
function worthAt(b,Q){const c=b.curve;if(Q<=c[0].Q)return c[0];if(Q>=c[c.length-1].Q)return c[c.length-1];let i=0;while(i<c.length-1&&c[i+1].Q<Q)i++;const a=c[i],z=c[i+1],t=(z.Q-a.Q)>1e-9?(Q-a.Q)/(z.Q-a.Q):0,o={};for(const f of ["profit","lostUnits","leftUnits","soldUnits","lostMargin","over","hold","prem"])o[f]=a[f]+(z[f]-a[f])*t;o.Q=Q;return o;}
/** Axes, grid and labels for one chart. */
function wFrame(w,h,xd,yd,xlab){const pl=58,pr=16,pt=36,pb=46,X=v=>pl+(v-xd[0])/(xd[1]-xd[0])*(w-pl-pr),Y=v=>h-pb-(v-yd[0])/(yd[1]-yd[0])*(h-pt-pb);let s="";
  for(const t of wTicks(yd[0],yd[1],5))s+=`<line x1="${pl}" x2="${w-pr}" y1="${Y(t)}" y2="${Y(t)}" style="stroke:var(--grid)"/><text x="${pl-8}" y="${Y(t)+4}" text-anchor="end" font-size="12" style="fill:var(--muted)">${t}</text>`;
  for(const t of wTicks(xd[0],xd[1],w<400?4:6))s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${h-pb}" y2="${h-pb+5}" style="stroke:var(--muted)"/><text x="${X(t)}" y="${h-pb+20}" text-anchor="middle" font-size="12" style="fill:var(--muted)">${t}</text>`;
  s+=`<line x1="${pl}" x2="${w-pr}" y1="${h-pb}" y2="${h-pb}" style="stroke:var(--muted)"/><text x="${(pl+w-pr)/2}" y="${h-6}" text-anchor="middle" font-size="12" style="fill:var(--muted)">${xlab}</text>`;
  return {X,Y,s,pl,pr,pt,pb};}
/** A labelled vertical marker; the label flips to the left of its line near the right edge. */
function wVline(f,x,h,w,col,dash,label,row,anchor){if(anchor!=="end"&&f.X(x)>w-130)anchor="end";return `<line x1="${f.X(x)}" x2="${f.X(x)}" y1="${f.pt-4}" y2="${h-f.pb}" stroke-width="1.5" ${dash?'stroke-dasharray="5 4"':""} style="stroke:var(${col})"/>${label?`<text x="${f.X(x)+(anchor==="end"?-5:5)}" y="${f.pt-8-row*14}" text-anchor="${anchor||"start"}" font-size="12" font-weight="600" style="fill:var(${col})">${label}</text>`:""}`;}
const wCursor=(f,Q,w,h)=>`<line x1="${f.X(Q)}" x2="${f.X(Q)}" y1="${f.pt}" y2="${h-f.pb}" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round" style="stroke:var(--teal)"/><text x="${f.X(Q)+(f.X(Q)>w-90?-8:8)}" y="${h-f.pb-8}" text-anchor="${f.X(Q)>w-90?"end":"start"}" font-size="12" font-weight="700" style="fill:var(--teal)">Your try</text>`;
/** Chart 1: the year's profit at every order size, with your order, the best order, your forecast and where demand ended up. */
function worthProfitChart(b,w,Q){
  const h=330,c=b.curve,xs=c.map(p=>p.Q),xd=[Math.min(...xs),Math.max(...xs)],ys=c.map(p=>p.profit/1000),ymax=Math.max(...ys,b.best.profit/1000),ymin=Math.min(...ys),pad=(ymax-ymin)*0.06||1;
  const f=wFrame(w,h,xd,[ymin-pad,ymax+pad],"Bikes delivered (thousands)"),X=f.X,Y=f.Y;
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${b.name}: the year's profit at every delivery size. Your ${wK(b.yourQ,0)} earned ${wM(b.yours.profit)}; the best, ${wK(b.bestQ,0)}, would have earned ${wM(b.best.profit)}." style="display:block">`+f.s;
  const lo=Math.min(b.yourQ,b.bestQ),hi=Math.max(b.yourQ,b.bestQ);
  s+=`<rect x="${X(lo)}" y="${f.pt}" width="${Math.max(2,X(hi)-X(lo))}" height="${h-f.pb-f.pt}" style="fill:var(--amber);opacity:.14"/>`;
  s+=`<polyline points="${c.map(p=>X(p.Q).toFixed(1)+","+Y(p.profit/1000).toFixed(1)).join(" ")}" fill="none" stroke-width="3" stroke-linejoin="round" style="stroke:var(--blue)"/>`;
  s+=wVline(f,b.forecastTotal,h,w,"--muted",true,"Your forecast",0,b.forecastTotal>b.demandTotal?"start":"end")+wVline(f,b.demandTotal,h,w,"--ink",true,"Demand turned out",1,b.forecastTotal>b.demandTotal?"end":"start");
  if(Q!=null){const r=worthAt(b,Q);s+=wCursor(f,Q,w,h)+`<circle cx="${X(Q)}" cy="${Y(r.profit/1000)}" r="6" style="fill:var(--surface);stroke:var(--teal);stroke-width:3"/>`;}
  s+=`<circle cx="${X(b.yourQ)}" cy="${Y(b.yours.profit/1000)}" r="7" style="fill:var(--ink)"/><path transform="translate(${X(b.bestQ)},${Y(b.best.profit/1000)})" d="M0,-10 L3,-3.5 L10,-3 L4.8,1.8 L6.2,9 L0,5.4 L-6.2,9 L-4.8,1.8 L-10,-3 L-3,-3.5Z" style="fill:var(--teal);stroke:var(--surface);stroke-width:1.5"/>`;
  return s+`</svg>`;
}
/** Chart 2: what being wrong costs: sales lost (too few bikes) and leftover loss (too many), stacked, at every order size. */
function worthCostChart(b,w,Q){
  const h=330,c=b.curve,xs=c.map(p=>p.Q),xd=[Math.min(...xs),Math.max(...xs)],ymax=Math.max(...c.map(p=>(p.lostMargin+p.over)/1000))*1.06||1;
  const f=wFrame(w,h,xd,[0,ymax],"Bikes delivered (thousands)"),X=f.X,Y=f.Y;
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${b.name}: the cost of too few bikes (sales lost) and too many (leftover loss) at every delivery size." style="display:block">`+f.s;
  const area=(top,bot,col,op)=>`<polygon points="${c.map(p=>X(p.Q).toFixed(1)+","+Y(top(p)).toFixed(1)).join(" ")} ${c.slice().reverse().map(p=>X(p.Q).toFixed(1)+","+Y(bot(p)).toFixed(1)).join(" ")}" style="fill:var(${col});opacity:${op}"/>`;
  s+=area(p=>p.lostMargin/1000,()=>0,"--amber",.85)+area(p=>(p.lostMargin+p.over)/1000,p=>p.lostMargin/1000,"--brick",.8);
  s+=`<polyline points="${c.map(p=>X(p.Q).toFixed(1)+","+Y((p.lostMargin+p.over)/1000).toFixed(1)).join(" ")}" fill="none" stroke-width="2" style="stroke:var(--ink)"/>`;
  s+=wVline(f,b.yourQ,h,w,"--ink",false,"Your order",0,b.yourQ<b.bestQ?"end":"start")+wVline(f,b.bestQ,h,w,"--teal",false,"Best order",0,b.yourQ<b.bestQ?"start":"end");
  if(Q!=null)s+=wCursor(f,Q,w,h);
  return s+`</svg>`;
}
/** The plain-English verdict for one bike (facts only: what you took delivery of, what was best, why, and what the gap was made of). */
function worthVerdict(b){
  const y=b.yours,short=b.yourQ<b.bestQ,dQ=Math.abs(b.bestQ-b.yourQ),gap=b.best.profit-y.profit,close=dQ/b.bestQ<0.03&&gap<250,fcPct=b.forecastTotal>0?(b.demandTotal/b.forecastTotal-1):0;
  const sg=v=>(v>=0?"+":"\u2212")+Math.abs(v*100).toFixed(0)+"%";
  let h=`<p><b>${b.name}: ${close?"your order was close to the best.":short?`you took delivery of ${wK(dQ,0)} bikes too few.`:`you took delivery of ${wK(dQ,0)} bikes too many.`}</b> ${wK(b.yourQ,0)} arrived. In hindsight ${wK(b.bestQ,0)} was best, because demand turned out to be ${wK(b.demandTotal,0)}${b.forecastTotal>0?` against your forecast of ${wK(b.forecastTotal,0)} (${sg(fcPct)})`:""}.</p>`;
  const lostTxt=`${wK(y.lostUnits)} bikes you could not supply, worth ${wM(y.lostMargin)} of margin`,leftTxt=`${wK(y.leftUnits)} bikes left over, costing ${wM(y.over)} ${b.closeout?"after the closeout":"after clearance"}`;
  h+=close?`<p>The gap to the best order was only <b>${wMn(gap)}</b>.</p>`:short
    ?`<p>The gap cost you <b>${wMn(gap)}</b>. It was mostly <b>lost sales</b>: ${lostTxt}${y.leftUnits>0.05?`, with ${leftTxt}`:", and nothing left over"}.</p>`
    :`<p>The gap cost you <b>${wMn(gap)}</b>. It was mostly <b>leftovers</b>: ${leftTxt}${y.lostUnits>0.05?`, with ${lostTxt}`:", and no sales lost"}.</p>`;
  return h;
}
/** Coach and Planner only: why, in terms of the two costs, and how much of the gap was a choice and how much luck. */
function worthWhy(b){
  const y=b.yours,short=b.yourQ<b.bestQ,gapQ=Math.abs(b.bestQ-b.yourQ),fc=b.forecastTotal,fcPct=fc>0?Math.abs((b.demandTotal/fc-1)*100).toFixed(0):"0",ratio=b.critical,c=b.curve;
  const aim=Math.abs(ratio-0.5)<0.03?"at the middle of your forecast":ratio>0.5?"a little above the middle of your forecast":"a little below the middle of your forecast";
  let h=`<p>Each ${b.name} bike you cannot supply costs you <b>$${num(b.Cu,0)}</b> of margin. Each one left over costs you <b>$${num(b.unitOver,0)}</b> after a small pile is cleared. The share of the total, <b>${num(b.Cu,0)} &divide; (${num(b.Cu,0)} + ${num(b.unitOver,0)}) = ${ratio.toFixed(2)}</b>, is the <i>critical ratio</i>.</p>
  <p>In hindsight the best order is simply what demand turned out to be. Before the season nobody knows that, so the aim is to be right on average. With a ratio of ${ratio.toFixed(2)}, running short is ${Math.abs(ratio-0.5)<0.03?"about as costly as":ratio>0.5?"worse than":"cheaper than"} having bikes left over, so the best plan aims ${aim}.</p>`;
  if(gapQ/Math.max(1,b.bestQ)>=0.03){
    if(short){const choice=Math.min(gapQ,Math.max(0,fc-b.yourQ)),luck=gapQ-choice;h+=`<p>Of the ${wK(gapQ,0)} gap to the best order, about <b>${wK(choice,0)}</b> came from taking delivery of less than your own forecast of ${wK(fc,0)} (a choice), and about <b>${wK(luck,0)}</b> from demand beating that forecast by ${fcPct}% (luck).</p>`;}
    else h+=fc>b.yourQ?`<p>You took delivery of ${wK(fc-b.yourQ,0)} less than your own forecast of ${wK(fc,0)}, which limited the damage, but demand landed ${fcPct}% below the forecast, so ${wK(y.leftUnits)} were left over.</p>`:`<p>You took delivery of ${wK(b.yourQ-fc,0)} more than your own forecast of ${wK(fc,0)}, and demand landed ${fcPct}% below it, so ${wK(y.leftUnits)} were left over.</p>`;
    const end=c[c.length-1],first=c[0],left=(b.best.profit-y.profit)/Math.max(1,gapQ);
    h+=short?`<p>Read off the curve: below the best order, each extra bike would have added about <b>$${num(left,0)}</b> of profit; above it, each extra bike costs about <b>$${num((b.best.profit-end.profit)/Math.max(1,end.Q-b.bestQ),0)}</b>.</p>`
      :`<p>Read off the curve: above the best order, each bike too many costs about <b>$${num(left,0)}</b> of profit; below it, each bike too few costs about <b>$${num((b.best.profit-first.profit)/Math.max(1,b.bestQ-first.Q),0)}</b>.</p>`;}
  return h;
}
const wRow=d=>({Q:d.Q,sold:d.soldUnits!=null?d.soldUnits:d.Q-d.leftUnits,lostUnits:d.lostUnits,leftUnits:d.leftUnits,lostMargin:d.lostMargin,over:d.over,other:d.hold+d.prem,profit:d.profit});
/** The part of the card that does not depend on the slider position. */
function worthBody(R){
  const W=worthCalc(R),b=W.bikes[WORTH.bike],ok=W.ok;
  let h=`<p class="cap">The year you just played, replayed with one bike's deliveries made bigger or smaller and everything else exactly as you played it: your levers, contracts and events and the other bike. It uses the same replay the board uses to judge your decisions.</p>
    <div class="wo-seg" role="group" aria-label="Bike">${KEYS.map(k=>`<button type="button" data-wk="${k}" aria-pressed="${k===WORTH.bike}">${NAME[k]}</button>`).join("")}</div>`;
  if(b.none)return h+`<div class="wo-verdict"><p><b>${b.name}: no bikes arrived this year,</b> so there is no order to scale up or down.</p></div>${worthMatch(W)}`;
  h+=`<div class="wo-verdict" id="woVerdict" aria-live="polite">${worthVerdict(b)}</div>
    <div class="wo-grid"><div class="wo-cb"><h4>If you had taken delivery of a different amount</h4><p class="cap">The year's profit at every delivery size.</p>
      <div class="wo-key"><span><svg width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="6" style="fill:var(--ink)"/></svg>Your order</span><span><svg width="16" height="16" viewBox="-11 -11 22 22" aria-hidden="true"><path d="M0,-10 L3,-3.5 L10,-3 L4.8,1.8 L6.2,9 L0,5.4 L-6.2,9 L-4.8,1.8 L-10,-3 L-3,-3.5Z" style="fill:var(--teal)"/></svg>Best order in hindsight</span><span><i class="wo-dash" style="color:var(--muted)"></i>Your forecast</span><span><i class="wo-dash" style="color:var(--ink)"></i>Where demand ended up</span><span><i class="wo-sw" style="background:var(--amber);opacity:.3"></i>The gap</span></div><div id="woC1"></div></div>
     <div class="wo-cb"><h4>What being wrong costs</h4><p class="cap">Too few bikes loses sales; too many leaves bikes to clear. The best order balances the two.</p>
      <div class="wo-key"><span><i class="wo-sw" style="background:var(--amber)"></i>Too few: sales lost</span><span><i class="wo-sw" style="background:var(--brick)"></i>Too many: leftover loss</span></div><div id="woC2"></div></div></div>
    <h4>Try an amount</h4>
    <div class="wo-slide"><label for="woQ" id="woQlab">Bikes delivered</label><input type="range" id="woQ" aria-describedby="woOut"><button class="btn" type="button" id="woYours">Your order</button><button class="btn" type="button" id="woBest">Best order</button></div>
    <div class="scroll"><table class="tbl wo-tbl"><caption class="sronly">All figures for the ${b.name}; everything else in the year as you played it.</caption><thead><tr><th class="l" scope="col">Measure</th><th scope="col">Your order</th><th scope="col">Best order</th><th scope="col">Your try</th></tr></thead><tbody id="woTb"></tbody></table></div>
    <p class="cap" id="woOut"></p>
    ${worthMatch(W)}
    ${G.cfg.help>=1?`<div class="wo-why"><h4>Why these numbers matter</h4>${worthWhy(b)}</div>`:""}
    <details class="wo-all"><summary>View every point on the curves as a table</summary><div class="scroll"><table class="tbl"><caption class="cap" style="text-align:left;padding:8px 0">${b.name}: every delivery size tried. This bike's scheduled volumes are scaled up and down; where a supplier would pass its shared capacity, this bike gets the room that is left.</caption><thead><tr><th class="l" scope="col">Delivered</th><th scope="col">Sales lost</th><th scope="col">Left over</th><th scope="col">Cost of too few</th><th scope="col">Cost of too many</th><th scope="col">Year's profit</th></tr></thead><tbody>${b.curve.map(p=>`<tr><td class="l">${wK(p.Q)}</td><td>${wK(p.lostUnits)}</td><td>${wK(p.leftUnits)}</td><td>${wM(p.lostMargin)}</td><td>${wM(p.over)}</td><td>${wM(p.profit)}</td></tr>`).join("")}</tbody></table></div></details>`;
  return h;
}
/** The check against the Board room, in words: it says so honestly if anything does not agree. */
function worthMatch(W){
  const o=W.ok,bd=W.board,y=W.bikes[KEYS[0]].yours,lost=KEYS.reduce((s,k)=>s+y.lostAll[k],0),over=KEYS.reduce((s,k)=>s+y.overAll[k],0);
  return `<div class="wo-match" role="status"><span class="${o.all?"ok":"bad"}" aria-hidden="true">${o.all?"&#10003;":"&#10007;"}</span><div><b>${o.all?"Matches the Board room.":"Does not match the Board room."}</b> The dot at your order is the year's profit the board reported (${wM(bd.profit)}). Adding both bikes, the sales lost (${wM(lost)}), the leftover loss (${wM(over)}), the holding cost (${wM(y.hold)}) and the speed premiums (${wM(y.prem)}) are the figures in "Where the profit went". It is the same replay, so they cannot drift apart.</div></div>`;
}
/** Everything that follows the slider: the two charts, the table and the sentence under it. */
function worthUpdate(R){
  const W=worthCalc(R),b=W.bikes[WORTH.bike];if(b.none)return;
  const xs=b.curve.map(p=>p.Q),qmin=Math.ceil(Math.min(...xs)),qmax=Math.floor(Math.max(...xs)),rg=$("#woQ");if(!rg)return;
  if(WORTH.q==null)WORTH.q=b.yourQ;
  rg.min=qmin;rg.max=qmax;rg.step=0.1;WORTH.q=Math.min(qmax,Math.max(qmin,WORTH.q));rg.value=WORTH.q;
  const w=Math.max(200,Math.floor($("#woC1").clientWidth||600)),Q=WORTH.q;   // charts are drawn at their real width, so their text is never scaled down
  $("#woC1").innerHTML=worthProfitChart(b,w,Q);$("#woC2").innerHTML=worthCostChart(b,Math.max(200,Math.floor($("#woC2").clientWidth||600)),Q);
  const t=wRow(worthAt(b,Q)),Y=wRow(b.yours),B=wRow(b.best);
  const rows=[["Bikes delivered",r=>wK(r.Q)],["Bikes sold",r=>wK(r.sold)],["Sales lost (too few)",r=>wK(r.lostUnits)],["Bikes left over (too many)",r=>wK(r.leftUnits)],["Cost of too few: lost margin",r=>wM(r.lostMargin)],["Cost of too many: leftover loss",r=>wM(r.over)],["Holding and speed premiums, both bikes",r=>wM(r.other)],["The year's profit",r=>wM(r.profit),1],["Change from your order",r=>wMn(r.profit-Y.profit),1]];
  $("#woTb").innerHTML=rows.map(([n,f,hl])=>`<tr><td class="l${hl?" hl":""}">${n}</td><td${hl?' class="hl"':""}>${f(Y)}</td><td${hl?' class="hl"':""}>${f(B)}</td><td${hl?' class="hl"':""}>${f(t)}</td></tr>`).join("");
  const dd=t.profit-Y.profit;$("#woOut").textContent=`At ${wK(Q,0)} bikes delivered, the year's profit would have been ${wM(t.profit)}: ${Math.abs(dd)<5?"the same as you earned.":`${wM(Math.abs(dd))} ${dd>0?"more":"less"} than you earned.`}`;
  $("#woQlab").textContent=`Bikes delivered: ${wK(Q,0)}`;
}
/** Builds the closed card once (it stays open while the player explores) and fills it when opened. */
function worthRender(R){
  const host=$("#worthB");if(!host)return;
  if(!host.firstChild){
    host.innerHTML=`<details class="card worth" id="worthCard"${WORTH.open?" open":""}><summary><b>What it was worth</b><span class="sub">Your order against every other order size</span></summary><div class="wo-body" id="worthBody"></div></details>`;
    const d=host.firstChild;d.addEventListener("toggle",()=>{WORTH.open=d.open;if(d.open)worthRender(R);});
    host.addEventListener("click",e=>{const t=e.target.closest("[data-wk]");if(t){WORTH.bike=t.dataset.wk;WORTH.q=null;WORTH.focusBike=true;worthRender(R);return;}
      if(e.target.id==="woYours"){const b=worthCalc(R).bikes[WORTH.bike];WORTH.q=b.yourQ;worthUpdate(R);}
      if(e.target.id==="woBest"){const b=worthCalc(R).bikes[WORTH.bike];WORTH.q=b.bestQ;worthUpdate(R);}});
    host.addEventListener("input",e=>{if(e.target.id==="woQ"){WORTH.q=+e.target.value;worthUpdate(R);}});
  }
  if(!host.firstChild.open)return;
  $("#worthBody").innerHTML=worthBody(R);worthUpdate(R);
  if(WORTH.focusBike){const s=document.querySelector(`#worthBody [data-wk="${WORTH.bike}"]`);if(s)s.focus();WORTH.focusBike=false;}
}
window.addEventListener("resize",()=>{clearTimeout(WORTH.rt);WORTH.rt=setTimeout(()=>{const h=$("#worthB");if(h&&h.firstChild&&h.firstChild.open&&G.results&&G.results.length)worthUpdate(G.results[G.results.length-1]);},150);});
