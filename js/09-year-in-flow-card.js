/* ===== A1: YEAR IN FLOW ("Where are my bikes?") =====
 * Pure accounting on batches the engine already creates. Every batch (a "lot") carries the month it was made (t) and arrives in
 * month a, so the stock on the water at the end of month m is every lot with t <= m < a. Warehouse stock is replayed first-in,
 * first-out from the same lots and the month's sales. Months already played use the recorded history; later months follow the
 * current plan and assume demand equals the player's forecast (the same projection the planning table uses).
 * This module only READS the game. It never changes a result, a score or a saved game.
 * Identity shown to the player: average stock = flow x time (Little's Law), for the water and the warehouse, in bikes and in dollars.
 * Stock is counted at the end of each month. Dollars use each lot's own base unit cost (costOf, or the spot price for spot buys). */
/* ==== Real bike makers' inventory turns, beside the player's own (Package C, R32, chunk B1) ====
 * Cost of sales over average inventory, for each fiscal year 2021 to 2025, as S&P Global Market Intelligence reports them through stockanalysis.com (pages opened and checked; for Giant the 2025 figure was also
 * recomputed from its cost of revenue and the inventory on its balance sheet: 48,317 / ((26,483 + 20,282) / 2) = 2.07). Giant Manufacturing: 2.51, 1.96, 1.57, 1.88, 2.07. Merida Industry: 3.98, 3.41, 2.24, 2.40, 2.40.
 * They are a rough guide only: theirs count inventory of every kind (parts and work in progress included) in the cost of sales, the player's counts finished bikes sold over the average stock, at sea included.
 * Display only: nothing here changes a result. tests/test_benchmarks.py checks the figures, the days of stock and the three readings. */
const BENCH=[{n:"Giant Manufacturing",ref:"giant26",y:[2.51,1.96,1.57,1.88,2.07]},{n:"Merida Industry",ref:"merida26",y:[3.98,3.41,2.24,2.40,2.40]}];
/** The sentence block for the Year in flow card: what the two bike makers ran, and where this year's turns stand against them. planned = the year is a plan, not a result. */
function benchText(turns,planned){
  const f=x=>num(x,1),days=x=>Math.round(365/x),all=BENCH.flatMap(b=>b.y),lo=Math.min(...all),hi=Math.max(...all),yo=planned?"Yours is planned to be":"Yours was";
  const co=BENCH.map(b=>`${b.n}: ${f(b.y[4])} in 2025 (about ${days(b.y[4])} days of stock), ${f(Math.min(...b.y))} to ${f(Math.max(...b.y))} over 2021 to 2025${R(b.ref)}`).join("; ");
  const read=turns<lo-0.05?`${yo} ${f(turns)} (about ${days(turns)} days): slower than either maker in any of those five years, so more of your stock sat waiting.`
    :turns>hi+0.05?`${yo} ${f(turns)} (about ${days(turns)} days): faster than either maker in any of those years. A game year of finished bikes makes that easier than a real firm's mix of parts and work in progress.`
    :`${yo} ${f(turns)} (about ${days(turns)} days): inside the range they have run.`;
  return `Real bike makers turn their stock between about ${f(lo)} and ${f(hi)} times a year. ${co}. ${read} Their figures count inventory of every kind, so treat the comparison as a rough guide.`;}
const FLOW={open:false,split:false};   // display state for this session only
const flowBase=l=>l.sp?G.D[l.k].c+DR.SPOT_PREM:costOf(l.k,l.i);
/** Every lot of this year as {k,q,t,a,b}: bike, thousands, month made, month it arrives (12 = after December), base unit cost. null if the year predates the record. */
function flowLots(pl){
  if(pl&&!G.plan0)return null;
  const P=pl?G.plan0:G.prod,gm=pl?0:G.m,dl=pl?[]:G.defLots,ac=pl?null:G.act,out=[],add=(l,a)=>out.push({k:l.k,q:l.q,t:l.t,a,b:flowBase(l)});
  for(let m=0;m<gm;m++){const h=G.hist[m];if(!h||!h.lots)return null;for(const l of h.lots){if(l.t==null)return null;add(l,m);}}
  for(let m=gm;m<12;m++)monthLots(m,P,null,dl,null,ac).forEach(l=>add(l,m));   // no further delays are assumed: the live draws stay hidden
  Object.keys(dl).forEach(ix=>{if(+ix>=12)dl[ix].forEach(l=>add(l,12));});       // batches already running late past December
  SUPS.forEach((s,i)=>{for(let t=0;t<12;t++)if(t+s.L>=12)KEYS.forEach(k=>{const q=P[i][k][t];if(q>1e-9)out.push({k,q,t,a:12,b:costOf(k,i)});});});   // made, but arriving after December
  return out;
}
const flowZ=()=>({ow:Array(12).fill(0),owd:Array(12).fill(0),wh:Array(12).fill(0),whd:Array(12).fill(0),made:Array(12).fill(0),madeD:Array(12).fill(0),rec:Array(12).fill(0),sold:Array(12).fill(0),soldD:Array(12).fill(0),qw:0,qwd:0,bmw:0,bmwd:0,bmh:0,bmhd:0,flow:0,flowd:0});
/** The whole year's flow for each bike and both together, or null when the year was played before this record existed. */
function flowCalc(pl){
  const lots=flowLots(pl),gm=pl?0:G.m;if(!lots)return null;
  const R=perKey(()=>flowZ());
  lots.forEach(l=>{const X=R[l.k],a=Math.min(l.a,12);
    X.made[l.t]+=l.q;X.madeD[l.t]+=l.q*l.b/1000;X.qw+=l.q;X.qwd+=l.q*l.b;X.bmw+=l.q*(a-l.t);X.bmwd+=l.q*l.b*(a-l.t);
    if(l.a<12)X.rec[l.a]+=l.q;
    for(let m=l.t;m<a;m++){X.ow[m]+=l.q;X.owd[m]+=l.q*l.b/1000;}});
  KEYS.forEach(k=>{const X=R[k],arr=lots.filter(l=>l.k===k&&l.a<12).sort((x,y)=>x.a-y.a),queue=[];let ai=0;
    for(let m=0;m<12;m++){
      while(ai<arr.length&&arr[ai].a===m){queue.push({q:arr[ai].q,b:arr[ai].b,a:m});ai++;}
      let sold;
      if(m<gm)sold=G.hist[m].sold[k]+((G.hist[m].clos&&G.hist[m].clos[k])?G.hist[m].clos[k].sold:0);
      else{const have=queue.reduce((s,x)=>s+x.q,0),dem=(inSeason(m)&&G.fc?G.fc[k]:0)*actFx(k,m,pl?null:undefined).dm;sold=Math.min(have,dem);}
      X.sold[m]=sold;let need=sold;
      while(need>1e-9&&queue.length){const f=queue[0],take=Math.min(f.q,need);
        X.bmh+=take*(m-f.a);X.bmhd+=take*f.b*(m-f.a);X.flow+=take;X.flowd+=take*f.b;X.soldD[m]+=take*f.b/1000;need-=take;
        if(take>=f.q-1e-9)queue.shift();else f.q-=take;}
      X.wh[m]=queue.reduce((s,x)=>s+x.q,0);X.whd[m]=queue.reduce((s,x)=>s+x.q*x.b,0)/1000;}
    queue.forEach(f=>{X.bmh+=f.q*(12-f.a);X.bmhd+=f.q*f.b*(12-f.a);X.flow+=f.q;X.flowd+=f.q*f.b;});   // leftovers are cleared at year end
  });
  const all=flowZ();Object.keys(all).forEach(key=>{all[key]=Array.isArray(all[key])?R[KEYS[0]][key].map((v,i)=>KEYS.reduce((s,k)=>s+R[k][key][i],0)):KEYS.reduce((s,k)=>s+R[k][key],0);});
  R.all=all;R.played=gm;R.plan=gm<12;R.opening=!!pl;return R;
}
/** The numbers the card shows for one set of series. avg = flow x time is worked out two ways and compared. */
function flowMetrics(X){
  const r={},sum=a=>a.reduce((s,v)=>s+v,0);
  r.made=sum(X.made);r.rate=r.made/12;
  r.owAvg=sum(X.ow)/12;r.owTime=X.qw>0?X.bmw/X.qw:0;r.owChk=r.rate*r.owTime;
  r.whAvg=sum(X.wh)/12;r.whRate=X.flow/12;r.whTime=X.flow>0?X.bmh/X.flow:0;r.whChk=r.whRate*r.whTime;
  r.owdAvg=sum(X.owd)/12;r.rated=X.qwd/1000/12;r.owdTime=X.qwd>0?X.bmwd/X.qwd:0;r.owdChk=r.rated*r.owdTime;
  r.whdAvg=sum(X.whd)/12;r.whdRate=X.flowd/1000/12;r.whdTime=X.flowd>0?X.bmhd/X.flowd:0;r.whdChk=r.whdRate*r.whdTime;
  r.peak=Math.max(0,...X.ow);r.peakM=X.ow.indexOf(r.peak);r.peakD=Math.max(0,...X.owd);r.peakDM=X.owd.indexOf(r.peakD);
  r.sold=sum(X.sold);const tot=r.owAvg+r.whAvg;r.share=tot>0?r.owAvg/tot:0;r.turns=tot>0?r.sold/tot:0;
  const ok=(a,b)=>Math.abs(a-b)<=1e-7*(1+Math.abs(a));
  r.balances=ok(r.owAvg,r.owChk)&&ok(r.whAvg,r.whChk)&&ok(r.owdAvg,r.owdChk)&&ok(r.whdAvg,r.whdChk);
  return r;
}
/** Planner level, before the clock starts: what moving 30% of the slowest supplier's bikes to a faster one would do, landing on the same dates.
 *  Takes the nearest faster supplier that has room for at least 80% of that volume; otherwise the one with most room. */
function flowWhatIf(){
  if(G.m!==0)return null;
  let best=-1,bm=0;SUPS.forEach((s,i)=>{if(s.L<2||s.blocked)return;let q=0;KEYS.forEach(k=>G.prod[i][k].forEach(v=>q+=v));if(q*s.L>bm){bm=q*s.L;best=i;}});
  if(best<0)return null;
  const si=SUPS[best];let all=0;KEYS.forEach(k=>G.prod[best][k].forEach(v=>all+=v));
  const tryMove=j=>{const sj=SUPS[j],d=si.L-sj.L;let moved=0,want=0,bikeMonths=0,dollars=0,prem=0;
    for(let t=0;t<12;t++){const t2=t+d;if(t2>11)continue;
      const room=Math.max(0,capPlan(j)-planMonth(G.prod[j],t2)),w={};let tot=0;
      KEYS.forEach(k=>{w[k]=Math.round(G.prod[best][k][t]*0.3);tot+=w[k];});if(tot<=0)continue;
      want+=tot;const f=tot>room?room/tot:1;
      KEYS.forEach(k=>{const q=w[k]*f;if(q<=0)return;moved+=q;bikeMonths+=q*d;dollars+=q*costOf(k,best)*d;prem+=q*(sj.prem-si.prem);});}
    return {j,d,moved,want,bikeMonths,dollars,prem};};
  const cands=SUPS.map((s,x)=>x).filter(x=>SUPS[x].L<si.L&&!SUPS[x].blocked).sort((x,y)=>SUPS[y].L-SUPS[x].L).map(tryMove).filter(c=>c.moved>=1);
  if(!cands.length)return null;
  const pick=cands.find(c=>c.moved>=0.8*c.want)||cands.reduce((x,y)=>y.moved>x.moved?y:x),sj=SUPS[pick.j];
  return {from:si.n,to:sj.n,d:pick.d,moved:pick.moved,pct:all>0?pick.moved/all:0,bikeMonths:pick.bikeMonths,cash:pick.dollars/1000/12,prem:pick.prem/1000,fee:G.used[pick.j]?0:sj.K/1000};
}
/* ----- drawing ----- */
const FLOW_L=["J","F","M","A","M","J","J","A","S","O","N","D"];
const flowNice=v=>{const s=[20,25,40,50,60,75,80,100,120,125,150,200,250,300,350,400,500,600,800,1000];return s.find(x=>x>=v)||Math.ceil(v/500)*500;};
const flowTicks=mx=>{const st=mx<=40?10:mx<=80?20:mx<=150?25:mx<=250?50:mx<=500?100:200,t=[];for(let v=0;v<=mx+1e-6;v+=st)t.push(v);return t;};
/** One stacked-column chart: hatched = on the water, solid = in the warehouse, shaded band = selling season, optional strips of monthly flows below. */
const flowShort=t=>t.replace(/^Bikes (made|sold) each month.*$/,(m,a)=>(a==="made"?"Made":"Sold")+" each month").replace(/^Cost of bikes (made|sold) each month.*$/,(m,a)=>(a==="made"?"Made":"Sold")+", $M");
const flowScale=()=>Math.max(1,(parseFloat(getComputedStyle(document.documentElement).fontSize)||16)/16);   // follows the text-size option
function flowChart(o){
  const S=flowScale(),F=12*S,w=o.w,h=o.h,fl=o.flows||[],stripH=58*S,pl=(o.small?36:44)*S,pr=8,pt=(o.small?14:24)*S,pb=(o.small?20:24)*S,gap=fl.length?8:0,H=h+gap+fl.length*stripH,ph=h-pt-pb,pw=w-pl-pr,cw=pw/12;
  const stack=o.ow.map((v,i)=>v+o.wh[i]),mx=flowNice(Math.max(1e-9,...stack,...(o.plan||[]))*1.06),y=v=>pt+ph-(v/mx)*ph,id=o.id;
  let s=`<svg viewBox="0 0 ${w} ${H}" width="100%" role="img" aria-label="${esc(o.aria+(o.plan?" The dashed line is the plan you started the season with.":""))}" style="display:block"><defs><pattern id="flh${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" style="fill:var(--blue)"/><rect width="2.6" height="7" fill="#fff" opacity=".55"/></pattern></defs>`;
  s+=`<rect x="${pl+3*cw}" y="${pt-6}" width="${6*cw}" height="${ph+6}" style="fill:var(--grid)"/>`;
  flowTicks(mx).forEach(t=>{s+=`<line x1="${pl}" x2="${w-pr}" y1="${y(t)}" y2="${y(t)}" style="stroke:var(--line)"/><text x="${pl-6}" y="${y(t)+4}" text-anchor="end" font-size="${F}" style="fill:var(--muted)">${o.unit==="$"?"$"+t:t}</text>`;});
  for(let i=0;i<12;i++){const x=pl+i*cw+cw*0.16,bw=cw*0.68,a=o.ow[i],b=o.wh[i];
    if(a>0)s+=`<rect x="${x}" y="${y(a)}" width="${bw}" height="${y(0)-y(a)}" fill="url(#flh${id})" style="stroke:var(--blue)"/>`;
    if(b>0)s+=`<rect x="${x}" y="${y(a+b)}" width="${bw}" height="${y(a)-y(a+b)}" style="fill:var(--teal)"/>`;
    s+=`<text x="${x+bw/2}" y="${h-6}" text-anchor="middle" font-size="${F}" style="fill:var(--muted)">${FLOW_L[i]}</text>`;}
  if(o.plan){const xs=i=>(pl+i*cw+cw/2).toFixed(1);s+=`<polyline points="${o.plan.map((v,i)=>xs(i)+","+y(v).toFixed(1)).join(" ")}" fill="none" stroke-width="2" stroke-dasharray="6 4" style="stroke:var(--ink)"/>`+o.plan.map((v,i)=>`<circle cx="${xs(i)}" cy="${y(v).toFixed(1)}" r="2.5" style="fill:var(--ink)"/>`).join("");}
  if(!o.small&&Math.max(...o.ow)>0){const pi=o.ow.indexOf(Math.max(...o.ow)),px=pl+pi*cw+cw/2;
    s+=`<line x1="${px}" x2="${px}" y1="${y(o.ow[pi])-1}" y2="${pt-2}" style="stroke:var(--ink)"/><text x="${px+6}" y="${pt+4}" font-size="${12.5*S}" font-weight="700" style="fill:var(--ink)">${esc(o.peakLabel)}</text>`;
    s+=`<text x="${pl+7.5*cw}" y="${y(mx*0.52)}" text-anchor="middle" font-size="${F}" font-weight="600" style="fill:var(--muted)">Selling</text><text x="${pl+7.5*cw}" y="${y(mx*0.52)+14*S}" text-anchor="middle" font-size="${F}" font-weight="600" style="fill:var(--muted)">season</text>`;}
  fl.forEach((f,j)=>{const fy0=h+gap+j*stripH,fh=30*S,fm=Math.max(...f.data,1e-9);
    s+=`<text x="${pl}" y="${fy0+10*S}" font-size="${F}" font-weight="600" style="fill:var(--muted)">${esc(w<300?flowShort(f.label):f.label)}</text>`;
    for(let i=0;i<12;i++){const x=pl+i*cw+cw*0.16,bw=cw*0.68,bh=(f.data[i]/fm)*fh;
      if(f.data[i]>0.05)s+=`<rect x="${x}" y="${fy0+24*S+fh-bh}" width="${bw}" height="${bh}" style="fill:${f.color||"var(--muted)"};opacity:${f.color?1:.55}"/>${cw>=24*S?`<text x="${x+bw/2}" y="${fy0+22*S+fh-bh}" text-anchor="middle" font-size="${F}" style="fill:var(--ink)">${f.data[i].toFixed(0)}</text>`:""}`;}
    s+=`<line x1="${pl}" x2="${w-pr}" y1="${fy0+24*S+fh}" y2="${fy0+24*S+fh}" style="stroke:var(--line)"/>`;});
  return s+"</svg>";
}
const fl1=v=>v.toFixed(1),fl2=v=>v.toFixed(2);
/** Pixel width for one chart: the panel's real width, so text is drawn at its true size and never shrunk on a phone. */
function flowWidth(where){const b=$("#flowBody"+where);if(!b||!b.clientWidth)return 440;   // measured, not estimated: draw two probe boxes and read the room inside one, so any padding, gap or text size is right
  b.innerHTML='<div class="fl-panels"><div class="fl-panel"><div class="fl-probe"></div></div><div class="fl-panel"><div class="fl-probe"></div></div></div>';
  return Math.max(100,Math.floor(b.querySelector(".fl-probe").clientWidth));}
const flowKey=(compact,plan)=>`<div class="fl-key"><span><i class="fl-sw h"></i>On the water</span><span><i class="fl-sw s"></i>In the warehouse</span>${compact?"":`<span><i class="fl-sw b"></i>Selling season, Apr to Sep</span>`}${plan?`<span><i class="fl-sw d"></i>Plan at the start</span>`:""}</div>`;
function flowEq(m,dol){
  const sw=c=>`<i class="fl-sw ${c}"></i>`,tick=`<span class="fl-ok" aria-label="balances">&#10003;</span>`;
  if(!dol)return `<div class="fl-eq">${sw("h")}<div><b>On the water</b>: average <b>${fl1(m.owAvg)}k</b> = ${fl1(m.rate)}k a month &times; ${fl2(m.owTime)} months ${tick}</div>${sw("s")}<div><b>In the warehouse</b>: average <b>${fl1(m.whAvg)}k</b> = ${fl1(m.whRate)}k a month &times; ${fl2(m.whTime)} months ${tick} <span class="fl-mut">(about ${Math.round(m.whTime*30)} days)</span></div></div>`;
  return `<div class="fl-eq">${sw("h")}<div><b>On the water</b>: average <b>$${fl1(m.owdAvg)}M</b> = $${fl1(m.rated)}M a month &times; ${fl2(m.owdTime)} months ${tick}</div>${sw("s")}<div><b>In the warehouse</b>: average <b>$${fl1(m.whdAvg)}M</b> = $${fl1(m.whdRate)}M a month &times; ${fl2(m.whdTime)} months ${tick}</div></div>`;
}
function flowPanels(C,where,PC){
  const M=flowMetrics(C.all),done=G.m>=12,pk=(a,pre,suf)=>{const m=Math.max(...a);return a.some(v=>v>0)?"Peak "+pre+Math.round(m)+suf+", "+MON[a.indexOf(m)]:"";};
  const own=G.act?"":" Bikes at sea belong to the supplier until they arrive.",W=flowWidth(where),SC=flowScale(),H1=Math.round((W<420?190:215)*SC),H2=Math.round((W<420?95:110)*SC);
  if(!FLOW.split){
    const fb=[{label:"Bikes made each month (thousands)",data:C.all.made}],fd=[{label:"Cost of bikes made each month ($M)",data:C.all.madeD}];
    if(done){fb.push({label:"Bikes sold each month (thousands)",data:C.all.sold,color:"var(--teal)"});fd.push({label:"Cost of bikes sold each month ($M)",data:C.all.soldD,color:"var(--teal)"});}
    return `<div class="fl-panel"><h4>Bikes</h4><div class="fl-unit">Thousands of bikes, at the end of each month</div>${flowKey(false,!!PC)}${flowChart({id:where+"b",w:W,h:H1,plan:PC?PC.all.ow.map((v,i)=>v+PC.all.wh[i]):null,ow:C.all.ow,wh:C.all.wh,flows:fb,unit:"k",peakLabel:pk(C.all.ow,"","k"),aria:"Bikes on the water and in the warehouse at the end of each month"})}${flowEq(M,false)}</div>
      <div class="fl-panel"><h4>Dollars</h4><div class="fl-unit">Valued at cost, $ millions.${own}</div>${flowKey(false,!!PC)}${flowChart({id:where+"d",w:W,h:H1,plan:PC?PC.all.owd.map((v,i)=>v+PC.all.whd[i]):null,ow:C.all.owd,wh:C.all.whd,flows:fd,unit:"$",peakLabel:pk(C.all.owd,"$","M"),aria:"Dollars at cost on the water and in the warehouse at the end of each month"})}${flowEq(M,true)}</div>`;
  }
  const one=(k,dol)=>`<div class="fl-one"><div class="fl-name">${NAME[k]}</div>${flowChart({id:where+k+(dol?"d":"b"),w:W,h:H2,small:true,plan:PC?(dol?PC[k].owd.map((v,i)=>v+PC[k].whd[i]):PC[k].ow.map((v,i)=>v+PC[k].wh[i])):null,ow:dol?C[k].owd:C[k].ow,wh:dol?C[k].whd:C[k].wh,unit:dol?"$":"k",peakLabel:"",aria:NAME[k]+": "+(dol?"dollars at cost":"bikes")+" on the water and in the warehouse"})}</div>`;
  const line=(k,dol)=>{const m=flowMetrics(C[k]);return dol?`<div class="fl-line"><b>${NAME[k]}</b>: on the water $${fl1(m.owdAvg)}M = $${fl1(m.rated)}M &times; ${fl2(m.owdTime)} months &#10003; &middot; warehouse $${fl1(m.whdAvg)}M = $${fl1(m.whdRate)}M &times; ${fl2(m.whdTime)} months &#10003;</div>`:`<div class="fl-line"><b>${NAME[k]}</b>: on the water ${fl1(m.owAvg)}k = ${fl1(m.rate)}k &times; ${fl2(m.owTime)} months &#10003; &middot; warehouse ${fl1(m.whAvg)}k = ${fl1(m.whRate)}k &times; ${fl2(m.whTime)} months &#10003;</div>`;};
  return `<div class="fl-panel"><h4>Bikes</h4><div class="fl-unit">Thousands of bikes, at the end of each month</div>${flowKey(true,!!PC)}${KEYS.map(k=>one(k,false)).join("")}${KEYS.map(k=>line(k,false)).join("")}</div>
    <div class="fl-panel"><h4>Dollars</h4><div class="fl-unit">Valued at cost, $ millions.${own}</div>${flowKey(true,!!PC)}${KEYS.map(k=>one(k,true)).join("")}${KEYS.map(k=>line(k,true)).join("")}</div>`;
}
/** "Plan against what happened" (Board room): the plan the season started with, set beside the year as played, with a reason for each gap.
 *  The plan is the opening schedule (G.plan0), with demand equal to the player's forecast and no in-season actions: the same picture the Production room drew before the first month. */
function flowCompare(C,P,M,R){
  const PM=flowMetrics(P.all),tol=0.03,A=C.all,PA=P.all,pl=(n,w)=>n+" "+w+(n===1?"":(/ch$/.test(w)?"es":"s"));
  const lateN=G.hist.reduce((n,h)=>n+(h.late?h.late.length:0),0),expN=G.act&&G.act.exp?G.act.exp.length:0,spotN=G.act&&G.act.spot?G.act.spot.length:0;
  const revised=JSON.stringify(G.plan0)!==JSON.stringify(G.prod),nrev=G.revs?G.revs.length:0;
  const planDem=KEYS.reduce((s,k)=>s+(G.fc?G.fc[k]:0)*[0,1,2,3,4,5,6,7,8,9,10,11].filter(inSeason).length,0);
  const demGap=R&&planDem>0?R.dem/planDem-1:0,fill=R&&R.fill!=null?R.fill:1,pc=v=>Math.round(Math.abs(v)*100)+"%";
  const rel=(p,a)=>Math.abs(p)>1e-9?(a-p)/p:(Math.abs(a)<1e-9?0:Infinity);
  const near=(p,a)=>{const r=rel(p,a);return Math.abs(a-p)<1e-9||(isFinite(r)&&Math.abs(r)<=tol);};
  const closSold=G.hist.reduce((n,h)=>n+(h.clos?KEYS.reduce((t,k)=>t+(h.clos[k]?h.clos[k].sold:0),0):0),0);
  const accD=G.acc&&G.acc.dem?G.acc.dem:null,sm=[0,1,2,3,4,5,6,7,8,9,10,11].filter(inSeason).length;
  const dk=k=>(accD&&G.fc&&G.fc[k]>0)?accD[k]/(G.fc[k]*sm)-1:0;
  const dwords=k=>Math.abs(dk(k))<0.005?"on your forecast":pc(dk(k))+(dk(k)<0?" below":" above")+" your forecast";
  const dtxt=KEYS.map(k=>`${NAME[k]} demand was ${dwords(k)}`).join("; ");
  const arrSame=near(PM.owAvg,M.owAvg)&&!lateN&&!revised&&!expN&&!spotN;
  const gap=(p,a,f)=>{const r=rel(p,a);if(Math.abs(a-p)<1e-9||(isFinite(r)&&Math.abs(r)<=0.005))return "same";return (a>p?"+":"\u2212")+(isFinite(r)?pc(r):f(Math.abs(a-p)));};
  const k1=v=>fl1(v)+"k",mo=v=>fl2(v)+" months",d1=v=>"$"+fl1(v)+"M",t1=v=>fl1(v);
  const why={
   ow:(p,a)=>near(p,a)?"About the same: bikes arrived on the dates you planned.":a>p?"More bikes were on the water than planned"+(lateN?`: ${pl(lateN,"batch")} arrived late, so bikes spent longer on the way.`:revised?": you added production during the season.":"."):"Fewer bikes were on the water than planned"+(expN?`: you paid to expedite ${pl(expN,"batch")}, so they arrived sooner.`:revised?": you cut production during the season.":"."),
   time:(p,a)=>near(p,a)?"Each bike spent about the time you planned on the way.":a>p?(lateN?"Delays added time on the way: bikes spent longer at sea than the supplier lead times promised.":"Bikes spent longer on the way than planned, because the mix of suppliers shifted toward slower ones."):(expN?"Expedited batches and quicker suppliers cut the time on the way.":"Bikes spent less time on the way than planned, because the mix shifted toward nearer suppliers."),
   wh:(p,a)=>{if(near(p,a))return "About the same: bikes sold at about the pace your forecast expected.";const more=a>p,byD=more?demGap<-0.02:demGap>0.02,lead=more?"More stock sat on the shelf than planned. ":"Less stock sat on the shelf than planned. ";
     const cause=byD?(more?"Demand fell short of your forecast, so bikes waited longer to sell.":"Demand ran ahead of your forecast, so bikes sold faster than the plan assumed."):(arrSame?"Bikes arrived on schedule, so the gap comes from when demand fell during the year and from the mix of the two bikes.":"Bikes reached the shelf at different times than planned"+(lateN?" (some batches were late)":"")+(expN||spotN||revised?", and your own changes moved them too":"")+".");
     return lead+cause+" By bike: "+dtxt+"."+(!more&&fill<0.97?` ${Math.round((1-fill)*100)}% of demand went unserved.`:"");},
   sold:(p,a)=>near(p,a)?"About what the plan expected.":a<p?`You sold ${k1(p-a)} fewer bikes than the plan expected: ${demGap<-0.02?"demand was below your forecast":"supply did not match demand at the right times"}${fill<0.97?` (you served ${Math.round(fill*100)}% of demand)`:""}.`:`You sold ${k1(a-p)} more bikes than the plan expected: demand was above your forecast.`,
   left:(p,a)=>Math.abs(a-p)<0.05?(a<0.05?"None left over, as planned.":"About as many left over as planned."):a>p?"More bikes were left over than planned. Leftovers are cleared well below cost: that is the Loss on leftover bikes line in Where the profit went.":"Fewer bikes were left over than planned: demand absorbed the stock.",
   turns:(p,a)=>near(p,a)?"Stock worked about as hard as planned.":a<p?"Stock moved more slowly than planned: bikes spent longer between being made and being sold"+(M.owTime>PM.owTime+0.02?", most of it on the way.":(M.whTime>PM.whTime+0.02?", most of it on the shelf.":".")):"Stock moved faster than planned: less time between being made and being sold.",
   owd:(p,a)=>near(p,a)?"The same story in dollars: about as much value on the water as planned.":a>p?"The same story in dollars: more value was on the water than planned.":"The same story in dollars: less value was on the water than planned.",
   whd:(p,a)=>near(p,a)?"The same story in dollars: about as much value on the shelf as planned.":a>p?"The same story in dollars: more value sat on the shelf than planned, and that is what holding cost is charged on.":"The same story in dollars: less value sat on the shelf than planned."};
  const rows=[{u:"k",n:"Average stock on the water",p:PM.owAvg,a:M.owAvg,f:k1,x:why.ow},{u:"t",n:"Average time at sea",p:PM.owTime,a:M.owTime,f:mo,x:why.time},{u:"k",n:"Average stock in the warehouse",p:PM.whAvg,a:M.whAvg,f:k1,x:why.wh},
   {u:"k",n:"Bikes sold",p:PM.sold,a:M.sold-closSold,f:k1,x:why.sold},{u:"k",n:"Bikes left over at year end",p:PA.wh[11],a:A.wh[11],f:k1,x:why.left},{u:"t",n:"Inventory turns",p:PM.turns,a:M.turns,f:t1,x:why.turns},
   {n:"Average value on the water, at cost",p:PM.owdAvg,a:M.owdAvg,f:d1,x:why.owd},{n:"Average value in the warehouse, at cost",p:PM.whdAvg,a:M.whdAvg,f:d1,x:why.whd}];
  const sz=r=>r.u==="k"?Math.abs(r.a-r.p)/Math.max(M.made,1):Math.abs(r.a-r.p)/Math.max(Math.abs(r.p),1e-9),mat=r=>r.u==="k"?Math.abs(r.a-r.p)>=0.01*M.made:Math.abs(r.a-r.p)>=0.1;
  const cands=rows.slice(0,5).filter(r=>mat(r)&&!near(r.p,r.a)).sort((x,y)=>sz(y)-sz(x)),big=cands[0];
  const head=!big?"The year followed the plan closely: every figure below that matters is within 3% of what was planned.":`The biggest difference is in ${big.n.toLowerCase()}: ${big.f(big.p)} planned, ${big.f(big.a)} actual.`;
  // pooling in the player's own year: two misses that point opposite ways partly cancel in the total
  const poolYear=(()=>{if(!(R&&planDem>0&&G.fc))return "";const e=KEYS.map(k=>dk(k)),t=demGap;if(Math.max(...e.map(Math.abs))<0.03)return "";
    const sg=v=>(v>=0?"+":"\u2212")+pc(Math.abs(v),0),opp=e.some(x=>x>0)&&e.some(x=>x<0);
    return opp&&Math.abs(t)<Math.max(...e.map(Math.abs))?` That is pooling at work: ${KEYS.map((k,i)=>"the "+NAME[k]+(i===0?" missed by ":" by ")+sg(e[i])).join(" and ")}, but ${KEYS.length===2?"the two":"all "+KEYS.length} together by only ${sg(t)}, because the misses pointed in opposite directions and partly cancelled.`
      :!opp?` ${KEYS.length===2?"Both bikes":"All the bikes"} missed in the same direction (${e.map(sg).join(" and ")}), so there was little for pooling to cancel.`:"";})();
  const dem=R&&planDem>0?`Demand check: your forecast implied ${k1(planDem)} bikes of demand over the season. The year brought ${k1(R.dem)}, which is ${Math.abs(demGap)<0.005?"the same":pc(demGap)+(demGap<0?" lower":" higher")}. By bike: ${KEYS.map(k=>NAME[k]+" "+dwords(k).replace(" your forecast","")).join(", ")}.${poolYear}${revised?` You also revised the schedule${nrev?" ("+pl(nrev,"time")+")":""} during the season.`:""}${lateN?` ${pl(lateN,"batch")} arrived late.`:""}${closSold>0.05?` You also sold ${k1(closSold)} bikes in the October to December closeout.`:""}${expN?` You expedited ${pl(expN,"batch")}.`:""}${spotN?` You made ${pl(spotN,"spot buy")}.`:""}`:"";
  return `<div class="fl-cmp"><h4>Plan against what happened</h4>
    <p class="cap">The plan is your opening schedule, with demand matching your forecast. Where a figure moves away from it, that is where the year taught you something: either demand differed from your forecast, or something on the way differed from the plan, such as delays or changes you made.</p>
    <p class="fl-hl"><b>${head}</b></p>
    <div class="fl-cr head" aria-hidden="true"><span>Measure</span><span>Plan at the start</span><span>Actual</span><span>Gap</span></div>
    ${rows.map(r=>`<div class="fl-cr"><div class="fl-cn">${r.n}</div><div class="fl-cv" data-l="Plan">${r.f(r.p)}</div><div class="fl-cv" data-l="Actual"><b>${r.f(r.a)}</b></div><div class="fl-cv" data-l="Gap">${gap(r.p,r.a,r.f)}</div><p class="fl-cx">${r.x(r.p,r.a)}</p></div>`).join("")}
    ${dem?`<p class="fl-dem">${dem}</p>`:""}</div>`;
}
function flowTable(C){
  const A=C.all,row=(lab,a,f)=>`<tr><th class="l" scope="row">${lab}</th>${a.map(v=>`<td>${f(v)}</td>`).join("")}</tr>`;
  return `<details class="fl-tab"><summary>View as a table</summary><div class="scroll"><table class="tbl"><caption class="fl-mut">Both bikes together, end of each month. Thousands of bikes and $ millions at cost.</caption><tr><th class="l"></th>${MON.map(x=>`<th scope="col">${x}</th>`).join("")}</tr>
    ${row("Made",A.made,v=>fl1(v))}${row("Arrived",A.rec,v=>fl1(v))}${row("Sold",A.sold,v=>fl1(v))}${row("On the water (bikes)",A.ow,v=>fl1(v))}${row("In the warehouse (bikes)",A.wh,v=>fl1(v))}${row("On the water ($M)",A.owd,v=>fl1(v))}${row("In the warehouse ($M)",A.whd,v=>fl1(v))}</table></div></details>`;
}
/** The whole card body for the current game state. */
function flowBody(where){
  const C=flowCalc();
  if(!C)return `<p class="cap">This year was started before the game kept the record this card needs, so it cannot be drawn. It works from the next year.</p>`;
  const A=C.all;
  if(A.made.every(v=>v<=0))return `<p class="cap">Nothing is scheduled yet. Set a schedule for at least one supplier and the card will draw where the bikes are.</p>`;
  const M=flowMetrics(A),done=G.m>=12,PC=(G.m>=12&&G.plan0)?flowCalc(true):null;
  const sub=done?"What actually happened to your bikes this year."+(PC?" The dashed line is the plan you started the season with.":""):G.m===0?"Every bike's journey: made, on the water, in the warehouse, sold. Drawn from your plan; warehouse stock assumes demand matches your forecast.":"Months already played are actual. Later months follow your plan and assume demand matches your forecast.";
  const pct=Math.round(M.share*100),was=done?"was":"is planned to be";
  let h=`<div class="fl-head"><p class="cap" style="margin:0">${sub}</p><div class="fl-seg" role="group" aria-label="Bike lines"><button type="button" class="fl-b" data-split="0" aria-pressed="${!FLOW.split}">Both lines together</button><button type="button" class="fl-b" data-split="1" aria-pressed="${FLOW.split}">Split by bike</button></div></div>`;
  h+=`<div class="fl-panels">${flowPanels(C,where,PC)}</div>`;
  const R=done&&G.results&&G.results.length?G.results[G.results.length-1]:null,mix=pct>=70?"sea":pct<=40?"wh":"both";
  const whOnly=M.whAvg>0?M.sold/M.whAvg:0,m2s=M.turns>0?12/M.turns:0,T=(a,b)=>done?a:b;
  const stockMsg=mix==="sea"?`Most of your stock ${T("was","is planned to be")} in transit, so your result mostly reflects your supplier choices: how far away they are, and what you pay for speed.`
    :mix==="wh"?`Most of your stock ${T("was","is planned to be")} in your own warehouse, so look at how much you order and when: warehouse stock is what pays holding cost and ends up as leftover bikes.`
    :`Your stock ${T("was","is planned to be")} split between the trip and the warehouse, so both choices matter: which suppliers you use, and how much you order.`;
  const costs=R?` This year: holding cost ${M$(R.hold)}, loss on leftover bikes ${M$(R.over)}, speed premiums ${M$(R.prem)}.`:"";
  if(PC)h+=flowCompare(C,PC,M,R);
  const part=(lab,txt)=>`<p class="fl-p"><span class="fl-lab">${lab}</span>${txt}</p>`;
  h+=`<div class="fl-why"><h4>What these numbers tell you</h4><div class="fl-check">
    <div><b>${M.balances?"&#10003; The stock adds up":"The stock does not add up here"}</b>
      ${part("What it means","Average stock = how fast bikes move through &times; how long each one stays. It is arithmetic, not an estimate, so it always balances.")}
      ${part("Why it matters","Your sales set how fast bikes move through. So the only way to hold less stock is to shorten the time each bike spends on the way, which is what a nearer supplier does.")}</div>
    <div><b>${pct}% of the average stock ${was} on the water</b>
      ${part("What it means",`${T("Those bikes were made but had not arrived, so they could not be sold.","Those bikes are made but have not arrived, so they cannot be sold.")} On average each bike ${T("spent","is planned to spend")} ${fl1(M.owTime)} months at sea.`)}
      ${part("Why it matters","You decide how many to make at least that far ahead of selling them, before you can see demand. The split shows where a stock problem would come from: the trip (your suppliers) or the warehouse (how much you order).")}
      ${part("In your game",stockMsg+costs)}</div>
    <div><b>Inventory turns: ${M.turns.toFixed(1)}</b>
      ${part("What it means",`${T("Each bike took","Each bike is planned to take")} about ${fl1(m2s)} months from being made to being sold. ${whOnly>1.5*M.turns?`Counting only the warehouse would read ${whOnly.toFixed(0)}, as if each bike took only about ${fl1(12/whOnly)} months instead of ${fl1(m2s)}. The rest of the time ${T("was","is planned to be")} at sea.`:"Here most of the time is spent in the warehouse, so counting only the warehouse gives a similar answer."}`)}
      ${part("Why it matters","Turns show how hard your stock works. Fewer months from made to sold means less stock waiting around, which in real business means less cash and risk tied up.")}
      ${part("Against real bike makers",benchText(M.turns,!done))}</div>
  </div></div>`;
  if(G.cfg.help>=1){const say=mix==="sea"?`Most of the stock ${T("was","is planned to be")} at sea, so the lever is the supplier. A nearer one shortens the trip but costs more per bike${done?`: the Speed premiums line in Where the profit went shows what that speed cost`:`: the supplier cards show what each one costs`}.`
      :mix==="wh"?`Most of the stock ${T("was","is planned to be")} in your own warehouse, so the lever is how much you order and when. Ordering earlier or more builds stock that pays holding cost and can end up left over.`
      :`Your stock ${T("was","is planned to be")} split between the trip and the warehouse. A nearer supplier shortens the trip but costs more per bike, and ordering less or later cuts what sits in the warehouse.`;
    h+=`<div class="fl-say"><span class="fl-tag g">Coach</span><div>${say}</div></div>`;}
  if(G.cfg.help>=2){const w=flowWhatIf();if(w){const after=M.owAvg-w.bikeMonths/12;
    h+=`<div class="fl-say p"><span class="fl-tag b">Planner</span><div><b>What if</b> ${Math.round(w.pct*100)}% of the bikes from ${esc(w.from)} (${fl1(w.moved)} thousand in all) came from ${esc(w.to)} instead, made ${w.d} month${w.d>1?"s":""} later so they land on the same dates? The average on the water falls <b>${Math.round((1-after/M.owAvg)*100)}%</b> (${fl1(M.owAvg)}k to ${fl1(after)}k), freeing about <b>$${fl1(w.cash)}M</b> of cash on average. It costs <b>$${w.prem.toFixed(2)}M</b> more in speed premium${w.fee>0?` plus a <b>$${w.fee.toFixed(2)}M</b> sign-up fee`:""}. <span class="fl-mut">The score does not charge for stock at sea, so this only shows in the cash view.</span></div></div>`;}}
  h+=`<p class="fl-note">Month-end counts. Dollars use each bike's own batch cost, oldest stock sold first, so their times differ slightly from the bike times. Nothing here changes how the game plays or scores.</p>`+flowTable(C);
  return h;
}
/** Draws the card into #flowP (Production room) or #flowB (Board room). The details element is built once, so it stays open while the player changes the plan. */
function flowRender(where){
  const host=$("#flow"+where);if(!host)return;
  if(!host.firstChild){
    host.innerHTML=`<details class="card flow" id="flowCard${where}"${FLOW.open?" open":""}><summary><b>Year in flow</b><span class="sub">Where your bikes are, month by month</span></summary><div class="fl-body" id="flowBody${where}"></div></details>`;
    const d=host.firstChild;
    d.addEventListener("toggle",()=>{FLOW.open=d.open;if(d.open)flowRender(where);});
    host.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".fl-b");if(!b)return;FLOW.split=b.dataset.split==="1";flowRender(where);const nb=host.querySelector('.fl-b[data-split="'+b.dataset.split+'"]');if(nb)nb.focus();});
  }
  if(!host.firstChild.open)return;
  $("#flowBody"+where).innerHTML=flowBody(where);
}

window.addEventListener("resize",()=>{clearTimeout(FLOW.rt);FLOW.rt=setTimeout(()=>{["P","B"].forEach(w=>{const h=$("#flow"+w);if(h&&h.firstChild&&h.firstChild.open)flowRender(w);});},150);});

{const read=()=>parseFloat(getComputedStyle(document.documentElement).fontSize)||16;FLOW.px=read();   // a change to the text-size option redraws open cards
 new MutationObserver(()=>{const p=read();if(p===FLOW.px)return;FLOW.px=p;["P","B"].forEach(w=>{const h=$("#flow"+w);if(h&&h.firstChild&&h.firstChild.open)flowRender(w);});}).observe(document.documentElement,{attributes:true,attributeFilter:["style","class","data-size","data-a11y"]});}

/**
 * Plays ONE month of the live game. In order: start the clock if needed; collect the batches arriving this month (production made lead-time
 * months ago, plus any batch delayed by a port strike); realise demand; sell what stock allows; carry leftovers and charge holding cost;
 * book everything into the ledger G.acc; record the month in G.hist; advance G.m.
 * Side effects: mutates G.inv, G.acc, G.hist, G.defLots, G.m.
 */
function stepMonth(){
  if(G.m>=12||pendingDecision())return;startClock();   // a pending event decision must be made first (Director Track)
  const m=G.m,ev=W().ev,a=G.acc,h={m,rec:{},dem:{},sold:{},lost:{},inv:{}};
  if(polOn())polOrders(m);   // the order-up-to policy places this month's orders for the products it runs (the Crossover)
  // 'lots' = every batch arriving this month (see monthLots).
  const lots=monthLots(m,G.prod,ev,G.defLots,G.defLots,G.act);h.lots=lots.map(l=>({k:l.k,q:l.q,c:l.c,i:l.i,t:l.t,sp:l.sp?1:0}));   // record for the Year in flow card
  h.late=(G.defLots[m+1]||[]).filter(l=>l.slip===m).map(l=>({i:l.i,k:l.k,q:l.q}));   // batches that did not arrive this month
  KEYS.forEach(k=>{
    const t=lotTotals(lots,k),rq=t.q,rc=t.c,pr=t.pr;lots.forEach(l=>{if(l.k===k){a.bySup[l.i]+=l.q;if(tbOn()){a.recS=a.recS||{};a.recS[l.i+k]=(a.recS[l.i+k]||0)+l.q;}}});   // recS: what each supplier sold you, per bike (the most a buyback can take back)
    // Sales = min(stock on hand + arrivals, demand). Unmet demand is lost (no backorders). Leftover stock carries over and pays holding cost.
    const cdisc=(m>=9&&G.lo&&G.lo[k]!=null)?G.lo[k]:null;
    if(cdisc!==null){   // Off-season closeout month (Oct to Dec): the bikes the player chose to close out sell at the discount, at off-peak demand. Kept out of the season's demand, sales and lost-sales figures.
      const per=G.D[k].mu*OFF.share*elast(1-cdisc),sm2=sellMonth(G.inv[k],rq,per),sold2=sm2.sold;G.inv[k]=sm2.inv;const hold2=G.D[k].h*G.inv[k];
      if(!a.clos)a.clos=perKey(()=>({rev:0,sold:0,hold:0}));const cs=a.clos[k];cs.rev+=G.D[k].P*(1-cdisc)*sold2;cs.sold+=sold2;cs.hold+=hold2;
      a.cogs[k]+=rc;a.hold[k]+=hold2;a.prem[k]+=pr;a.rec[k]+=rq;
      h.rec[k]=rq;h.dem[k]=0;h.sold[k]=0;h.lost[k]=0;h.inv[k]=G.inv[k];(h.clos=h.clos||{})[k]={sold:sold2,rev:G.D[k].P*(1-cdisc)*sold2};return;}
    const fx=actFx(k,m),d0=demandAt(k,m),d=d0*fx.dm,sm=sellMonth(G.inv[k],rq,d),sold=sm.sold;   // d0 = demand before levers, d = demand after clearance sale / price move / promotion
    G.inv[k]=sm.inv;const hold=G.D[k].h*G.inv[k];
    // Ledger: revenue at the net price, goods received, holding cost, speed premium paid above the cheapest option, and unit counts.
    a.rev[k]+=G.D[k].P*fx.pm*sold;a.conc[k]+=G.D[k].P*(1-fx.pm)*sold;a.dem0[k]+=d0;if(a.d0m)a.d0m[k][m]=d0;a.cogs[k]+=rc;a.hold[k]+=hold;a.prem[k]+=pr;a.sold[k]+=sold;a.lost[k]+=d-sold;a.dem[k]+=d;a.rec[k]+=rq;
    h.rec[k]=rq;h.dem[k]=d;h.sold[k]=sold;h.lost[k]=d-sold;h.inv[k]=G.inv[k];
  });
  G.hist.push(h);G.m++;
}
/**
 * Plays all remaining months of the year.
 */
function runToEnd(){while(G.m<12){const before=G.m;stepMonth();if(G.m===before)break;}}   // stops at a pending event decision
/**
 * Profit booked so far: revenue minus goods received, holding cost, sign-up fees, change fees and research. Excludes year-end clearance of
 * leftovers (added in closeYear). Used as the starting point for the Monte Carlo forecast.
 */
function profitToDate(){const a=G.acc;let p=-G.led.setup-G.led.fees-G.led.research-(G.led.promo||0)-(G.led.hedge||0)-(G.led.resv||0)-(G.led.run||0);KEYS.forEach(k=>{p+=a.rev[k]-a.cogs[k]-a.hold[k];});return p;}

