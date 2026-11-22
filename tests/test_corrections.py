"""The corrections from the arithmetic check of 21 November 2026 stay corrected:
(5) an amount that rounds to zero never prints with a minus sign; (2) the Planner's bias constant matches the measured bias of the analysts' consensus;
(4) the design benchmark respects supplier capacity; (1) the Director Track clearance carries the salvage penalty of Custom colors and Designer collab;
(1b) the Director Track's clearance is shown and coached the way it really works; (3) the Pooling card and the benchmark use the demand the game really draws (the floored demand)."""
import math,os,re,tempfile
from playwright.sync_api import sync_playwright
from common import *
html=open(os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html'),encoding='utf-8').read()
hook="window.__vc={flowCalc,";assert html.count(hook)==1
EXTRA="hashStr,poolCalc,benchD,benchBest,benchAt,flooredDemand,critRatio,clearUnit,clearRev,clearRange,FC_BIAS,DEMAND_FLOOR,SUPS0,supplyFor,M$,num,axM,D$,calcDesign,realized,OFF,CLR,genWorld,SD_EST,KEYS,invN,mulberry,normal,"
scratch=os.path.join(tempfile.gettempdir(),'gf_corr_scratch.html')
open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={"+EXTRA+"flowCalc,"))
SCR='file://'+scratch
def start(pg,track,seed,opts=None,lock=False,help=2):
    pg.goto(SCR);pg.wait_for_timeout(450)
    pg.evaluate("({t,s,h})=>{window.__vc.newGame({events:false,help:h,seed:s,track:t,fire:false});window.__vc.render();}",{'t':track,'s':seed,'h':help});pg.wait_for_timeout(250)
    if opts is not None:
        pg.evaluate("o=>{const vc=window.__vc,G=vc.G();G.opts=o;G.D=vc.calcDesign(o,G.y);vc.render();}",opts);pg.wait_for_timeout(200)
    if lock:pg.evaluate("()=>document.getElementById('lockD').click()");pg.wait_for_timeout(150)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
    # ---------------------------------------------------------------- 5. the minus sign
    pg.goto(SCR);pg.wait_for_timeout(400)
    fm=pg.evaluate("()=>{const v=window.__vc;return {a:[0,-0.4,-4.9,-5,5,-14440,1234,1e6,-1e6].map(x=>v.M$(x)),b:[[-0.04,1],[-0.0004,2],[0,1],[-1.5,1],[1234.5,1],[-0.4,0]].map(a=>v.num(a[0],a[1])),c:[-0.004,-0.5,0.4,-0.04].map(x=>v.axM(x,2)),d:[-0.0004,-0.0006,0,-2].map(x=>v.D$(x))}}")
    unit_ok=fm['a']==['$0.00M','$0.00M','$0.00M','−$0.01M','$0.01M','−$14.44M','$1.23M','$1000.00M','−$1000.00M'] and fm['b']==['0.0','0.00','0.0','-1.5','1,234.5','0'] and fm['c']==['$0.00M','−$0.50M','$0.40M','−$0.04M'] and fm['d']==['$0','−$1','$0','−$2,000']
    SCAN="""({n,track})=>{const vc=window.__vc,bad=[],pats=[/[−-]\\$0\\.00M/,/(^|[^\\d.])-0(\\.0+)?(?![\\d.])/,/[−-]0(\\.0+)?%/];let boards=0,zeroRows=0;
     for(let i=0;i<n;i++){const seed='cr'+i,rr=vc.mulberry(vc.hashStr('x'+seed)),rnd=()=>rr();vc.newGame({events:true,help:i%3,seed,track,fire:false});
      for(let y=0;y<4;y++){const G=vc.G(),k0=Math.floor(rnd()*3),sel=[];while(sel.length<k0){const j=Math.floor(rnd()*14);if(!sel.includes(j))sel.push(j);}G.opts=sel;G.D=vc.calcDesign(sel,y);document.getElementById('lockD').click();
       const f=0.85+0.3*rnd();G.fc={C:G.cons.C*f,T:G.cons.T*f};document.getElementById('lockF').click();
       for(let s=0;s<2;s++){const i2=[0,1,2][Math.floor(rnd()*3)];vc.applySchedule(i2,Math.floor(rnd()*3),Math.min(8,3+Math.floor(rnd()*5)),Math.round(G.fc.C*0.55*rnd()*1.3),Math.round(G.fc.T*0.55*rnd()*1.3));}
       let g=0;while(vc.G().m<12&&g++<30){const m0=vc.G().m,pd=vc.pendingDecision();if(pd){const o=vc.eventOptions(pd.type);vc.chooseEvent(o[0].opt);}vc.stepMonth();if(vc.G().m===m0&&!vc.pendingDecision())break;}
       vc.closeYear();vc.G().phase='board';vc.render();boards++;const t=document.body.innerText;if(/Loss on leftover bikes\\s+\\$0\\.00M/.test(t))zeroRows++;for(const re of pats){const m=t.match(re);if(m)bad.push(seed+' y'+y+': …'+t.slice(Math.max(0,m.index-30),m.index+30).replace(/\\s+/g,' '));}
       if(y<3){vc.G().y++;vc.startYear();vc.render();}}
      vc.finishGame&&vc.finishGame();vc.render();const t2=document.body.innerText;for(const re of pats){const m=t2.match(re);if(m)bad.push(seed+' final: …'+t2.slice(Math.max(0,m.index-30),m.index+30).replace(/\\s+/g,' '));}}
     return {bad,boards,zeroRows};}"""
    sa=pg.evaluate(SCAN,{'n':14,'track':'analyst'});sd=pg.evaluate(SCAN,{'n':14,'track':'director'})
    report('an amount that rounds to zero never prints with a minus sign (M$, axM, D$, num), real losses keep theirs, and no Board or final screen of 28 four-year games shows "−$0.00M", "-0.0" or "−0%"; a zero leak reads "$0.00M"',unit_ok and not sa['bad'] and not sd['bad'] and sa['zeroRows']+sd['zeroRows']>0,f"units {fm}; boards {sa['boards']+sd['boards']}; zero-leak rows seen {sa['zeroRows']+sd['zeroRows']}; artefacts {(sa['bad']+sd['bad'])[:2] or 'none'}")
    # ---------------------------------------------------------------- 2. the planner's bias constant
    bias=pg.evaluate("""()=>{const v=window.__vc;let s=0,n=0;for(let w=0;w<2500;w++){const W=v.genWorld('pb'+w,false);for(let y=0;y<4;y++){const yy=W.years[y];for(const k of v.KEYS){let a=0;for(let i=0;i<6;i++)a+=Math.round(100*(1+W.bias+W.traits[i].b+0.07*yy.common[k]+v.SD_EST[k]*W.traits[i].nm*yy.an[k][i]))/100;s+=6/a;n++;}}}return {meanTruthOverConsensus:s/n,FC_BIAS:v.FC_BIAS,n}}""")
    gap=abs((1-bias['meanTruthOverConsensus'])-bias['FC_BIAS'])
    report("the Planner's bias constant matches the measured bias of the analysts' consensus (true demand over consensus, 10,000 bike-years) to within half a point, so the Planner is not a little too hopeful",gap<0.005,f"measured trim {100*(1-bias['meanTruthOverConsensus']):.2f}% vs FC_BIAS {100*bias['FC_BIAS']:.1f}% (n={bias['n']})")
    # ---------------------------------------------------------------- 4. the design benchmark respects capacity
    bm=pg.evaluate("""()=>{const v=window.__vc,vc=v;vc.newGame&&0;const G=window.__vc.G?window.__vc.G():null;return null}""")
    start(pg,'analyst','bm1')
    bm=pg.evaluate("""()=>{const v=window.__vc,G=v.G();G.y=0;G.optHist=[];const caps=v.SUPS0.map(s=>s.cap),out={};
      for(const [name,sel] of [['ordinary [0,2]',[0,2]],['Designer collab [11]',[11]],['Smart display + Designer collab',[1,11]],['none',[]]]){const D=v.calcDesign(sel,0),sp=v.supplyFor(sel,0),mp=sp.minPrem,open=sp.arr.reduce((s,a,i)=>s+(a.blocked?0:caps[i]),0);
        const raw=v.KEYS.map(k=>v.benchBest(D[k].P,D[k].c+mp,v.clearUnit(k,D),D[k].h,D[k].mu,D[k].cv)),got=v.benchD(D,sel,0);
        out[name]={open,asked:raw[0].rate+raw[1].rate,used:got[0].rate+got[1].rate,same:raw.every((r,i)=>Math.abs(r.profit-got[i].profit)<1e-9),
          at:v.KEYS.map((k,i)=>Math.abs(v.benchAt(D[k].P,D[k].c+mp,v.clearUnit(k,D),D[k].h,D[k].mu,D[k].cv,raw[i].rate)-raw[i].profit))};}
      return out;}""")
    ok4=all(x['used']<=x['open']+1e-9 for x in bm.values()) and bm['ordinary [0,2]']['same'] and bm['none']['same'] and not bm['Designer collab [11]']['same'] and bm['Designer collab [11]']['asked']>bm['Designer collab [11]']['open'] and all(max(x['at'])<1e-9 for x in bm.values())
    report('the design benchmark never asks for more than the open suppliers can make together (Designer collab leaves 65k a month and the benchmark wanted 81k), leaves ordinary designs exactly as they were, and its single-rate profit equals its best-rate profit at the best rate',ok4,str({k:(round(x['asked']),x['open'],round(x['used'])) for k,x in bm.items()}))
    # ---------------------------------------------------------------- 1. the Director clearance carries the salvage penalty
    start(pg,'director','sv1')
    sv=pg.evaluate("""()=>{const v=window.__vc,G=v.G();G.y=0;G.optHist=[];const out={};
      for(const [name,sel] of [['none',[]],['Custom colors',[10]],['Designer collab',[11]],['both',[10,11]]]){const D=v.calcDesign(sel,0);out[name]={salv:D.C.salv,share:v.KEYS.map(k=>{const q=0.03*D[k].mu*6;return v.clearRev(k,q,D)/(q*D[k].P);}),big:v.KEYS.map(k=>{const q=0.5*D[k].mu*6;return v.clearRev(k,q,D)/(q*D[k].P);}),M:v.KEYS.map(k=>D[k].M),range:v.KEYS.map(k=>v.clearRange(k,D))};}return out;}""")
    base=sv['none'];okd=True;why=[]
    for name,x in sv.items():
        for i in (0,1):
            for key in ('share','big'):
                if abs(x[key][i]-base[key][i]*x['salv'])>1e-9:okd=False;why.append((name,key,i))
    okd=okd and abs(sv['Custom colors']['salv']-0.85)<1e-9 and abs(sv['Designer collab']['salv']-0.80)<1e-9 and abs(sv['both']['salv']-0.68)<1e-9 and base['share'][0]>0.5
    # a real Director game with both options and leftovers: the year-end clearance the board books is the salvage-adjusted one, and the profit identity holds
    start(pg,'director','sv2',opts=[10],lock=True)
    gm=pg.evaluate("""()=>{const vc=window.__vc,G=vc.G();G.fc={C:G.cons.C*1.3,T:G.cons.T*1.3};document.getElementById('lockF').click();vc.applySchedule(0,0,3,60,15);vc.applySchedule(1,0,6,40,15);vc.applySchedule(2,2,7,35,12);while(vc.G().m<12)vc.stepMonth();
      const left={C:G.inv.C,T:G.inv.T},D=JSON.parse(JSON.stringify(G.D));vc.closeYear();const R=G.results[0];
      const exp=vc.KEYS.reduce((s,k)=>s+vc.clearRev(k,left[k],D),0),md=R.md.C+R.md.T;
      const rhs=(R.perfect+(R.shockAdj||0))+R.upl-R.lostMargin-R.conc-R.over-R.hold-R.prem-R.setup-R.fees-(R.research||0)-R.promo-R.hedge-R.contr+(R.rebate||0);
      return {left,md,exp,idErr:Math.abs(R.profit-rhs),salv:D.T.salv,perBike:left.T>0?R.md.T/left.T/D.T.P:null};}""")
    ok_game=gm['left']['C']+gm['left']['T']>5 and abs(gm['md']-gm['exp'])<1e-6 and gm['idErr']<1e-6
    report('Director Track: Custom colors and Designer collab lower the clearance price by exactly their salvage multipliers (0.85, 0.80, both 0.68), for a small pile and a big one; a real game with Custom colors and leftovers books the adjusted clearance and its profit identity still holds',okd and ok_game,f"why {why[:2]}; game: left {gm['left']}, booked {gm['md']:.1f} vs expected {gm['exp']:.1f}, identity error {gm['idErr']:.2g}")
    # ---------------------------------------------------------------- 1b. the Director Track's clearance is shown and coached the way it works
    start(pg,'director','dr1');dsum_d=pg.evaluate("()=>document.getElementById('dsum').innerText.replace(/\\s+/g,' ')")
    start(pg,'analyst','dr1');dsum_a=pg.evaluate("()=>document.getElementById('dsum').innerText.replace(/\\s+/g,' ')")
    cr=pg.evaluate("()=>{const v=window.__vc,G=v.G();G.y=0;G.optHist=[];const D=v.calcDesign([],0);return {a:v.critRatio('T',D,0),aC:v.critRatio('C',D,0),M:D.T.M}}")
    start(pg,'director','dr1');cr2=pg.evaluate("()=>{const v=window.__vc,G=v.G();G.y=0;G.optHist=[];const D=v.calcDesign([],0);const q=D.T.mu*6*0.10;return {d:v.critRatio('T',D,0),dC:v.critRatio('C',D,0),unit:v.clearUnit('T',D),want:v.clearRev('T',q,D)/q}}")
    start(pg,'director','dr1',lock=True);pg.evaluate("()=>{const vc=window.__vc,G=vc.G();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();}");pg.wait_for_timeout(250)
    coach_d=pg.evaluate("()=>{const t=document.body.innerText.replace(/\\s+/g,' ');const m=t.match(/Trail: planned in-season deliveries.*?Critical ratio (\\d+)%/);return m?+m[1]:null}")
    start(pg,'analyst','dr1',lock=True);pg.evaluate("()=>{const vc=window.__vc,G=vc.G();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();}");pg.wait_for_timeout(250)
    coach_a=pg.evaluate("()=>{const t=document.body.innerText.replace(/\\s+/g,' ');const m=t.match(/Trail: planned in-season deliveries.*?Critical ratio (\\d+)%/);return m?+m[1]:null}")
    ok1b=('falling to' in dsum_d and '$190' not in dsum_d and 'falling to' not in dsum_a and '$190' in dsum_a and '$180' in dsum_a and abs(cr['a']-0.4681)<0.001 and abs(cr2['d']-0.677)<0.02 and abs(cr2['unit']-cr2['want'])<1e-9
          and coach_a==round(100*cr['a']) and coach_d==round(100*cr2['d']))
    report("Director Track: the Design room shows the clearance price as a range that falls with the pile (the Analyst Track still shows the flat price), and the critical ratios in the coaches value leftovers at the real clearance (Trail 47% in the Analyst Track, 68% in the Director Track)",ok1b,f"design table director {'range' if 'falling to' in dsum_d else 'flat'}, analyst {'flat' if 'falling to' not in dsum_a else 'range'}; Trail critical ratio analyst {cr['a']:.3f}, director {cr2['d']:.3f}; production coach says {coach_a}% and {coach_d}%")
    # ---------------------------------------------------------------- 3. the demand the game really draws
    fd=pg.evaluate("""()=>{const v=window.__vc,r=v.mulberry(2026),N=400000,out=[];for(const cv of [0.26,0.45,0.60,0.73]){let s=0,s2=0,hit=0;for(let i=0;i<N;i++){const z=v.normal(r),x=Math.max(v.DEMAND_FLOOR,1+cv*z);s+=x;s2+=x*x;if(1+cv*z<v.DEMAND_FLOOR)hit++;}const m=s/N,sd=Math.sqrt(s2/N-m*m),f=v.flooredDemand(cv);out.push({cv,sim:{m,sd,p:hit/N},exact:f});}return out;}""")
    okf=all(abs(x['sim']['m']-x['exact']['m'])<0.004 and abs(x['sim']['sd']-x['exact']['s'])<0.004 and abs(x['sim']['p']-x['exact']['p'])<0.004 for x in fd)
    # the Pooling card for a very uncertain design: its combined spread and its note, against 40,000 simulated worlds
    start(pg,'analyst','pl1');pg.evaluate("()=>{const vc=window.__vc,G=vc.G();G.y=3;G.optHist=[];G.opts=[1,11,8];vc.render();}");pg.wait_for_timeout(200)
    card=pg.evaluate("""()=>{const v=window.__vc,G=v.G(),c=v.poolCalc(),D=v.calcDesign(G.opts,3),W=[];let s=0,s2=0,sc=0,st=0,nL=[],tot=[];
      for(let i=0;i<40000;i++){const e=v.genWorld('pl'+i,false).years[3].eps;const LC=v.realized(D,{eps:e}).C,LT=v.realized(D,{eps:e}).T;tot.push(LC+LT);}
      const m=tot.reduce((a,b)=>a+b,0)/tot.length,sd=Math.sqrt(tot.reduce((a,b)=>a+(b-m)**2,0)/tot.length);const q=(a,p)=>{const x=[...a].sort((u,w)=>u-w);return x[Math.floor(p*x.length)]};
      return {card:c.together,sim:sd/m,nominal:Math.sqrt((D.C.cv*D.C.mu)**2+(D.T.cv*D.T.mu)**2)/(D.C.mu+D.T.mu),pool:c.cap.pool,simPool:q(tot,0.95),note:c.floorNote.length>0}}""")
    start(pg,'analyst','pl1');pg.evaluate("()=>{const vc=window.__vc,G=vc.G();G.y=0;G.optHist=[];G.opts=[];vc.render();}");note0=pg.evaluate("()=>window.__vc.poolCalc().floorNote.length>0")
    okp=abs(card['card']-card['sim'])<0.006 and abs(card['nominal']-card['sim'])>0.03 and card['note'] and not note0 and abs(card['pool']-card['simPool'])/card['simPool']<0.01
    report(f"the demand the game really draws (floored at 35% of expectation): the exact mean, spread and floor chance match 400,000 simulated draws at four uncertainty levels, and for a very uncertain design the Pooling card now says what simulation says (card ±{100*card['card']:.1f}% vs simulated ±{100*card['sim']:.1f}%; the old figure was ±{100*card['nominal']:.1f}%), with a note explaining the difference that appears only when it matters",okf and okp,f"moments {[(x['cv'],round(x['sim']['m'],3),round(x['exact']['m'],3)) for x in fd]}; pooled 95% capacity card {card['pool']:.1f} vs simulated {card['simPool']:.1f}; note shown {card['note']}, absent with no options {not note0}")
    # ---------------------------------------------------------------- every chart tooltip stays inside its own chart
    STAGE="""({stage})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'tp1',track:'analyst',fire:false});let G=vc.G();
      const lockD=()=>{G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();};
      const lockF=()=>{G=vc.G();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();vc.applySchedule(1,0,6,Math.round(G.fc.C*0.6),Math.round(G.fc.T*0.6));vc.applySchedule(2,2,7,Math.round(G.fc.C*0.4),Math.round(G.fc.T*0.4));};
      const fin=()=>{while(vc.G().m<12)vc.stepMonth();vc.closeYear();};
      if(stage==='design'){vc.render();return;}
      lockD();if(stage==='forecast')return;lockF();if(stage==='production')return;fin();
      if(stage==='board'){vc.G().phase='board';vc.render();return;}
      for(let y=1;y<4;y++){vc.G().phase='board';vc.G().y++;vc.startYear();vc.render();lockD();lockF();fin();}
      vc.finishGame&&vc.finishGame();vc.render();}"""
    TIP="""(i)=>{const svg=document.querySelectorAll('.plot svg')[i],host=svg.parentElement,tt=host.querySelector('.tt');if(!tt||tt.style.display==='none'||tt.getBoundingClientRect().width===0)return null;
      const a=svg.getBoundingClientRect(),b=tt.getBoundingClientRect(),h=host.getBoundingClientRect();return {tt:[b.left,b.top,b.right,b.bottom],svg:[a.left,a.top,a.right,a.bottom],host:[h.left,h.top,h.right,h.bottom]}}"""
    tipbad=[];tipseen=0;charts=0
    for width,stages in ((1280,('design','forecast','production','board','final')),(390,('board','final'))):
        q=b.new_page(viewport={'width':width,'height':900});q.goto(SCR);q.wait_for_timeout(450)
        for stg in stages:
            q.evaluate(STAGE,{'stage':stg});q.wait_for_timeout(250);q.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)");q.wait_for_timeout(250)
            n=q.locator('.plot svg').count()
            for i in range(n):
                svg=q.locator('.plot svg').nth(i)
                if not svg.is_visible():continue
                svg.evaluate("e=>e.scrollIntoView({block:'center'})");q.wait_for_timeout(60);ov=svg.locator('#ov').bounding_box();charts+=1
                for f in (0.04,0.25,0.5,0.75,0.97):
                    q.mouse.move(ov['x']+ov['width']*f,ov['y']+ov['height']*0.55);q.wait_for_timeout(35)
                    r=q.evaluate(TIP,i)
                    if r is None:continue          # some charts have no tooltip at all
                    tipseen+=1;t,sv,h=r['tt'],r['svg'],r['host']
                    if t[1]<sv[1]-1 or t[3]>sv[3]+1 or t[0]<h[0]-1 or t[2]>h[2]+1:tipbad.append((width,stg,i,f,[round(x) for x in t],[round(x) for x in sv]))
        q.close()
    report('every chart tooltip stays inside its own chart (not above it, not past either side): all charts on the Design, Forecast, Production, Board and final screens, hovered at five positions, at desktop and phone width',tipseen>=60 and not tipbad,f"{charts} charts, {tipseen} tooltips shown; outside their chart: {len(tipbad)}; e.g. {tipbad[:2]}")
    report('no page errors',not errs,str(errs[:2]))
    b.close()
finish()
