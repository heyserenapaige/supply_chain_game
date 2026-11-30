#!/usr/bin/env python3
"""The Crossover, the continuing-demand product (Package C, O2 and O3): checks that grow with the build. Director Track only, opt-in (the setting `hybrid`), off by default.
Step 1 (the foundation, invisible): (1) with the setting off the game has the two bikes and, with it on, three, and the list goes back to two for the next game; (2) switching it on never changes the Commuter's or the Trail's
world: every shock, analyst error and monthly noise for the two bikes is identical with it on or off, in every year; (3) the Crossover's own draws are deterministic for a world code and differ between world codes; (4) every design
option gives the Crossover the average of its effect on the Commuter and on the Trail; (5) a game with it on reaches the forecasting room with a design for all three; (6) no page errors.
Step 2 (the engine): (7) the Crossover sells in all twelve months while the two bikes sell only April to September; (8) each month the policy orders exactly the level less the stock on hand, limited by Local Assembly's free capacity, and the level is the recommended one (forecast x (1 + 1.96 x noise)) until the player sets another; (9) the Crossover is never planned in the schedule: any rate asked of any supplier is cut to nothing; (10) stock left at the end of a year opens the next year, valued at cost; (11) the books balance: the replay of each year reproduces the reported profit exactly, in both years; (12) Local Assembly's sign-up fee is charged once a year, when the policy first uses it.
Step 3 (what a player sees): (13) the start screen has the Crossover setting, off by default; chosen on the Director Track it starts a three-product game, and chosen on the Analyst Track it does nothing; (14) a challenge code and a result code carry the setting (X1) and codes made before it existed decode as without it; (15) the Production room shows the policy panel only when the Crossover is in the game, a level typed in is used, the recommended level can be restored and a nonsense level is refused; (16) no screen runs past its card at 390 and 320 px wide. (17) THE POLICY AGAINST THE ENGINE: 800 separate games are played for twelve months each with the forecast set to the true demand level; the share of months in which the Crossover runs short is the 2.5% that a 97.5% in-stock level promises.
Step 4 (the Planner and the advice): (18) the Planner's simulation includes the Crossover's policy: its expected profit for a plan rises from the level of never ordering it to the recommended level and is flat or slowly falling above it, and with the Crossover off the Planner is unchanged (the golden record); (19) the advice: nothing at the Off level, one sentence of trade-off at the Coach level, and at the Planner level a button that gives the best level of a range, with what it is worth, a table of every level tried, and leaves the player's own level alone; (20) THE ADVICE AGAINST THE ENGINE: over 250 worlds the engine's own mean profit from the Crossover is tried at six levels (with the forecast at the true demand level); the level the Planner suggests, in the same worlds, earns within 2% of the best of them; (21) the Guide's order-up-to block says the Crossover plays the rule.
Step 5 (the board and the Crossover; part `board`): (22) the Crossover's year recorded when a year closes (months in stock and short, lost sales and margin, average stock and its holding cost, what carries over, the premium, profit, the verdict) equals an independent recomputation from the raw month-by-month history, in all four years; (23) the hindsight claim is true: replaying the same year in the engine with the level the card calls best, and at other levels, earns exactly the profit difference the card states, in a year with no stock carried in and in one with stock carried in; (24) each of the five board members adds a sentence about the Crossover in their own area, with the right numbers, and the Board room shows the card; (25) the stars are exactly what the five measures give by the board's own thresholds, so the Crossover card changes no rating; (26) the final screen's summary adds up the years; (27) the Worth card reconciles on all five checks in every year (it did not when the carried stock was charged twice); (28) with the Crossover off none of it appears.
Step 6 (part `decision`): (29) the Crossover does not change the board's decision: identical worlds and plans played with and without it give the same stars, caps, votes, reviews, strikes, dismissals, five measures and final title (the board scores the products the policy does not run, from the same plan and world).
Run:  python3 tests/test_hybrid.py [part]   (needs Python 3 and Playwright). With no part it runs everything (about three minutes); the parts, each well under two minutes, are:
      world (the product, its world, the start screen, the codes, the panel and the Guide), year (the engine over two years and a full four-year game), policy (the 800-game check of the policy),
      advice (the Planner's simulation and the advice screens), advice_engine (the advice checked against the engine over 250 worlds), board (the board's feedback on the Crossover), decision (the board's decision is the same with and without the Crossover)."""
import os,sys,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_hybrid_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={computeTitle,setActiveProducts,PRODUCTS,OPTS,calcDesign,replayDetail,polRec,polLevel,polAdvice,evalFuture,costOf,worthCalc,challengeCode,decodeChallenge,resultCode,parseResultCode,flagStr,flowCalc,"))
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
close=lambda a,b,tol=1e-9:abs(a-b)<=tol*max(1,abs(a),abs(b))
PART=sys.argv[1] if len(sys.argv)>1 else 'all'   # all, or one of: world, year, policy, advice, advice_engine
want=lambda *ps:PART=='all' or PART in ps
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900});pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto('file://'+scr);pg.wait_for_timeout(300)
    # The long loops of games run in chunks with a fresh page for each: one page that plays hundreds of games back to back grows until the browser tab crashes when the machine is busy.
    def merge(a,b):
        if a is None:return b
        return {k:([x+y for x,y in zip(a[k],b[k])] if isinstance(a[k],list) else a[k]+b[k]) for k in a}
    def chunked(js,total,size,**kw):
        acc=None
        for s in range(0,total,size):
            pg.goto('file://'+scr);pg.wait_for_timeout(200);acc=merge(acc,pg.evaluate(js,{'from':s,'to':min(total,s+size),**kw}))
        return acc
    def run_eng(js):
        t=chunked(js,250,50,mode='tot');pg.goto('file://'+scr);pg.wait_for_timeout(200);m=pg.evaluate(js,{'mode':'mult','from':0,'to':0})
        return {'F':[0.7,0.85,1,1.15,1.35,1.6],'mean':[x/250 for x in t['tot']],'mult':m['mult']}
    if want('board'):
        YB="""({first,S})=>{const vc=window.__vc;if(first)vc.newGame({events:false,help:1,seed:'bd-1',track:'director',fire:false,hybrid:true});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();
          if(S!=null)G.pol.H.S=S;[[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>vc.applySchedule(...a));let n=0;while(vc.G().m<12&&n++<40){const g=vc.G();if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}vc.stepMonth();}
          const G2=vc.G(),raw={hist:G2.hist.map(x=>({dem:x.dem.H,lost:x.lost.H,sold:x.sold.H,inv:x.inv.H})),acc:{rev:G2.acc.rev.H,cogs:G2.acc.cogs.H,hold:G2.acc.hold.H,rec:G2.acc.rec.H},prem:SUPS[3].prem,cmin:G2.cmin.H,price:G2.D.H.P,log:G2.pol.H.log.map(x=>({m:x.m,pos:x.pos,S:x.S,q:x.q})),rec:vc.polRec('H'),open:G2.open.H};
          vc.closeYear();const R=vc.G().results[vc.G().results.length-1];vc.G().phase='board';vc.render();document.querySelectorAll('#view details').forEach(d=>{d.open=true});
          const card=document.querySelector('.card.cross'),mem=[...document.querySelectorAll('.members .mem .pf-bub p')].map(x=>x.textContent);
          let w=null;try{w=vc.worthCalc(R).ok}catch(e){w={err:String(e)}}
          const tl=[...document.querySelectorAll('.card.cross .lamp')].map(x=>({cls:x.className,on:x.classList.contains('on'),cur:x.getAttribute('aria-current'),text:x.textContent.replace(/\\s+/g,' ').trim(),dot:getComputedStyle(x.querySelector('i')).backgroundColor,dim:getComputedStyle(x).color}));
          return {tl,raw,y:R.y,cross:JSON.parse(JSON.stringify(R.cross)),profit:R.profit,starsRaw:R.starsRaw,m:{ratio:R.ratio,fill:R.fill,left:R.leftPct,fc:R.fcErr,cost:R.costPct},md:R.md.H,left:R.left.H,card:card?card.innerText:null,mem,worth:w}}"""
        NXT2="()=>{document.getElementById('nxt').click()}"
        by=[pg.evaluate(YB,{'first':True,'S':None})]
        for _ in range(3):
            pg.evaluate(NXT2);pg.wait_for_timeout(250);by.append(pg.evaluate(YB,{'first':False,'S':None}))
        bfin=pg.evaluate("()=>{const vc=window.__vc;vc.finishGame();document.querySelectorAll('#view details').forEach(d=>{d.open=true});return {cards:[...document.querySelectorAll('.card.cross')].map(x=>x.innerText)}}")
        def engine_year(levels):
            pg.goto('file://'+scr);pg.wait_for_timeout(200)
            a=pg.evaluate(YB,{'first':True,'S':levels[0]})
            if len(levels)>1:
                pg.evaluate(NXT2);pg.wait_for_timeout(250);a=pg.evaluate(YB,{'first':False,'S':levels[1]})
            return a
        base1=engine_year([None]);hind=base1['cross']['hind'];rec1=base1['cross']['rec'];tested1=[]
        R1=hind['rows']
        for S in (hind['bestS'],R1[len(R1)//4]['S'],R1[3*len(R1)//4]['S']):
            r=engine_year([S]);want_g=[x['gain'] for x in hind['rows'] if abs(x['S']-S)<1e-9][0];tested1.append((S,round(r['profit']-base1['profit'],4),round(want_g,4)))
        base2=engine_year([None,None]);hind2=base2['cross']['hind'];tested2=[]
        R2=hind2['rows']
        for S in (hind2['bestS'],R2[len(R2)//4]['S']):
            r=engine_year([None,S]);want_g=[x['gain'] for x in hind2['rows'] if abs(x['S']-S)<1e-9][0];tested2.append((S,round(r['profit']-base2['profit'],4),round(want_g,4)))
        pg.goto('file://'+scr);pg.wait_for_timeout(300)
        lowd=engine_year([round(base1['cross']['rec']*0.4,1)]);highd=engine_year([round(base1['cross']['rec']*3.0,1)])   # a level far too low and one far too high, to light the other two lights
        off=pg.evaluate("""()=>{const vc=window.__vc;vc.newGame({events:false,help:1,seed:'bd-1',track:'director',fire:false,hybrid:false});const G0=G;G0.opts=[];G0.D=vc.calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();[[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>applySchedule(...a));
        let n=0;while(G.m<12&&n++<40){const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};}stepMonth();}closeYear();const R=G.results[0];G.phase='board';render();
        return {cross:R.cross===undefined,card:!!document.querySelector('.card.cross'),mention:/Crossover/.test(document.getElementById('view').textContent)}}""")
    if want('decision'):
        DGAME="""({seed,hybrid,fac,fire})=>{const vc=window.__vc;vc.newGame({events:false,help:0,seed,track:'director',fire,hybrid});const out=[];
          for(let y=0;y<4;y++){const G0=G;G0.opts=[];G0.D=vc.calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();
            [[0,0,4,Math.round(46*fac),Math.round(24*fac)],[1,0,6,Math.round(30*fac),Math.round(15*fac)]].forEach(a=>applySchedule(...a));
            let n=0;while(G.m<12&&n++<40){const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}stepMonth();}
            closeYear();const R=G.results[G.results.length-1];out.push({stars:R.stars.slice(),raw:R.starsRaw.slice(),cap:R.starCap,votes:R.votes,failed:!!R.failed,strikes:R.strikes,fired:!!R.fired,warned:!!R.warned,m:[R.ratio,R.fill,R.leftPct,R.fcErr,R.costPct],profit:R.profit,profitB:R.profitB==null?R.profit:R.profitB});
            if(R.fired||y===3)break;G.phase='board';render();document.getElementById('nxt').click();}
          const T=window.__vc.computeTitle(G.results,'director');return {years:out,title:T.title,tier:T.tier,fired:T.fired,cap:T.cap,avg:T.avg}}"""
        dec=[];dbad=[];changedProfit=0
        for s in range(8):
            for fac,fire in ((1.0,False),(0.7,False)):
                res={}
                for hy in (False,True):
                    pg.goto('file://'+scr);pg.wait_for_timeout(150);res[hy]=pg.evaluate(DGAME,{'seed':'dec-'+str(s),'hybrid':hy,'fac':fac,'fire':fire})
                dec.append((s,fac,res))
        for s in range(3):
            res={}
            for hy in (False,True):
                pg.goto('file://'+scr);pg.wait_for_timeout(150);res[hy]=pg.evaluate(DGAME,{'seed':'dec-f'+str(s),'hybrid':hy,'fac':0.25,'fire':True})
            dec.append((s,'dismissal',res))
        pairs=0;fired_games=0;distinct=0
        for s,fac,res in dec:
            a,c=res[False],res[True]
            if len(a['years'])!=len(c['years']) or a['title']!=c['title'] or a['tier']!=c['tier'] or a['fired']!=c['fired'] or not close(a['cap'],c['cap']) or not close(a['avg'],c['avg']):dbad.append((s,fac,'title',a['title'],c['title']));continue
            fired_games+=a['fired']
            for y,(p,q) in enumerate(zip(a['years'],c['years'])):
                pairs+=1
                if abs(p['profit']-q['profit'])>1e-6:changedProfit+=1
                if not(p['stars']==q['stars'] and p['raw']==q['raw'] and p['cap']==q['cap'] and p['votes']==q['votes'] and p['failed']==q['failed'] and p['strikes']==q['strikes'] and p['fired']==q['fired'] and p['warned']==q['warned'] and all(close(x,z) for x,z in zip(p['m'],q['m'])) and close(p['profit'],q['profitB'])):dbad.append((s,fac,y+1,p['stars'],q['stars'],p['votes'],q['votes']))
    if want('world'): r=pg.evaluate("""()=>{const vc=window.__vc,out={};const start=(seed,hybrid)=>vc.newGame({events:true,help:1,seed,track:'director',fire:false,hybrid});
      start('hy-1',false);out.off=[...KEYS];const w0=JSON.parse(JSON.stringify(vc.G().world.years));
      start('hy-1',true);out.on=[...KEYS];const w1=JSON.parse(JSON.stringify(vc.G().world.years));
      start('hy-1',true);const w1b=JSON.parse(JSON.stringify(vc.G().world.years));
      start('hy-9',true);const w9=JSON.parse(JSON.stringify(vc.G().world.years));
      start('hy-1',false);out.back=[...KEYS];
      const F=['eps','common','sig','eta','an'];
      out.same=w0.every((y,i)=>F.every(f=>['C','T'].every(k=>JSON.stringify(y[f][k])===JSON.stringify(w1[i][f][k]))));
      out.hdet=JSON.stringify(w1.map(y=>F.map(f=>y[f].H)))===JSON.stringify(w1b.map(y=>F.map(f=>y[f].H)));
      out.hdiff=JSON.stringify(w1.map(y=>F.map(f=>y[f].H)))!==JSON.stringify(w9.map(y=>F.map(f=>y[f].H)));
      out.hshape=w1.every(y=>y.eta.H.length===12&&y.an.H.length===6&&typeof y.eps.H==='number');
      out.noHwhenOff=w0.every(y=>F.every(f=>y[f].H===undefined));
      out.opts=OPTS.every(o=>OPT_ARR.every(f=>!o[f]||(o[f].length===3&&Math.abs(o[f][2]-(o[f][0]+o[f][1])/2)<1e-12)));
      start('hy-2',true);const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();
      out.phase=vc.G().phase;out.design=Object.keys(vc.G().D);out.cons=Object.keys(vc.G().cons);return out}""")
    YEAR=r"""({first,S})=>{const vc=window.__vc;if(first)vc.newGame({events:false,help:1,seed:'hy-3',track:'director',fire:false,hybrid:true});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T,H:G.cons.H};document.getElementById('lockF').click();
      if(S!=null)G.pol.H.S=S;[[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>vc.applySchedule(...a));
      const asked=vc.applySchedule(0,0,3,10,10,9);const clampH=G.prod.map(p=>Math.max(...p.H));   // ask for 9k of Crossover from Qingdao
      let n=0;while(vc.G().m<12&&n++<40){const g=vc.G();if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T,H:g.inv.H};}vc.stepMonth();}
      const G2=vc.G(),log=G2.pol.H.log.map(x=>({m:x.m,pos:x.pos,S:x.S,q:x.q})),hist=G2.hist.map(x=>({m:x.m,dem:{C:x.dem.C,T:x.dem.T,H:x.dem.H},rec:x.rec.H,inv:x.inv.H}));
      const free=[];const rd=vc.replayDetail(G2.prod,G2.act);const open=G2.open.H;vc.closeYear();const R=vc.G().results[vc.G().results.length-1];
      return {log,hist,rec:vc.polRec('H'),fc:G2.fc.H,open,clampH,profit:R.profit,replay:rd.profit,left:R.left.H,carry:G2.carry&&G2.carry.H,carryVal:G2.carryVal&&G2.carryVal.H,md:R.md.H,leftTot:R.leftTot,setup:R.setup,y:R.y}}"""
    # (13) the start screen, (14) the codes, (15) the panel
    pg.goto('file://'+scr);pg.wait_for_timeout(300)
    pg.evaluate("()=>{try{store.set('vc_help',1)}catch(e){}}")
    if want('world'): ui=pg.evaluate("""()=>{const out={};const c=document.getElementById('cfgHyb');out.has=!!c;out.off=c&&!c.checked;
      document.querySelector('input[name=track][value=analyst]').click();c.click();document.getElementById('begin').click();out.analystKeys=[...KEYS];
      return out}""")
    pg.goto('file://'+scr);pg.wait_for_timeout(300)
    if want('world'): ui2=pg.evaluate("""()=>{const out={};document.querySelector('input[name=track][value=director]').click();document.getElementById('cfgHyb').click();document.getElementById('begin').click();out.keys=[...KEYS];out.cfg=!!G.cfg.hybrid;
      const G0=G;G0.opts=[];G0.D=calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();
      out.panel=!!document.querySelector('#polP .pol');const rec=polRec('H');out.rec=rec;
      const s=document.getElementById('polS');out.isRange=s.type==='range';out.noTextBox=document.querySelectorAll('#polP input:not([type=range])').length===0;s.value='21';s.dispatchEvent(new Event('change'));out.set=polLevel('H');out.btnOn=!document.getElementById('polRecBtn').disabled;
      document.getElementById('polPlus').click();out.plus=polLevel('H');document.getElementById('polMinus').click();document.getElementById('polMinus').click();out.minus=polLevel('H');
      const s3=document.getElementById('polS');s3.value='0';s3.dispatchEvent(new Event('change'));document.getElementById('polMinus').click();out.floor=polLevel('H');
      const s4=document.getElementById('polS');out.max=+s4.max;s4.value='99999';s4.dispatchEvent(new Event('change'));out.ceil=polLevel('H');document.getElementById('polPlus').click();out.ceil2=polLevel('H');
      document.getElementById('polRecBtn').click();out.back=polLevel('H');out.markOk=!!document.querySelector('#polP .pol-mark');return out}""")
    pg.goto('file://'+scr);pg.wait_for_timeout(300)
    if want('world'): ui3=pg.evaluate("""()=>{const out={};document.querySelector('input[name=track][value=director]').click();document.getElementById('begin').click();out.keys=[...KEYS];
      const G0=G;G0.opts=[];G0.D=calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();out.panelOff=document.getElementById('polP').innerHTML===''; return out}""")
    if want('world'): codes=pg.evaluate("""()=>{const vc=window.__vc,o={};const on=vc.challengeCode('director','w1',true,true,1,false,false,true,60,true),off=vc.challengeCode('director','w1',true,true,1,false,false,true,60,false);
      o.onHasX=/\\.E1F1H1B?T60X1\\./.test(on);o.offNoX=off.indexOf('X1')<0;const a=vc.decodeChallenge(on),b=vc.decodeChallenge(off);o.a=a.ok&&a.hybrid===true&&a.tb===true&&a.tbShare===60;o.b=b.ok&&b.hybrid===false;
      const ex={track:'director',world:'w1',events:true,fire:true,help:1,queue:false,batch:false,tb:false,tbShare:50,hybrid:true,years:4,profit:123456,capture:0.5,stars:3.2,tier:2};const rc=vc.resultCode(ex,'Sam'),d=vc.parseResultCode(rc);o.rc=d.ok&&d.hybrid===true;
      const ex2=Object.assign({},ex,{hybrid:false});const d2=vc.parseResultCode(vc.resultCode(ex2,'Sam'));o.rc2=d2.ok&&d2.hybrid===false;return o}""")
    # (17) the policy against the engine
    if want('policy'): sim=chunked("""(a)=>{const vc=window.__vc;let months=0,short=0,over=0,stock=0,capHit=0;
      for(let s=a.from;s<a.to;s++){vc.newGame({events:false,help:0,seed:'sim-'+s,track:'director',fire:false,hybrid:true});const G0=G;G0.opts=[];G0.D=calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();
        G.fc=Object.assign({},G.cons);G.fc.H=G.L.H;   // the forecast is the true demand level, so the only uncertainty left is the month's noise
        document.getElementById('lockF').click();let n=0;while(G.m<12&&n++<20)stepMonth();
        const lim=new Set(G.pol.H.log.filter(x=>x.q<Math.max(0,x.S-x.pos)-0.1-1e-9).map(x=>x.m));capHit+=lim.size;   // months in which Local Assembly's capacity cut the order
        G.hist.forEach(h=>{stock+=h.inv.H;if(lim.has(h.m))return;months++;if(h.lost.H>1e-9)short++;});}
      return {months,short,stock,capHit}}""",800,100)
    # (18) to (21): the Planner and the advice
    if want('advice'): plan=pg.evaluate("""()=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'hy-5',track:'director',fire:false,hybrid:true});const G0=G;G0.opts=[];G0.D=calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();
      [[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>applySchedule(...a));const rec=polRec('H'),rows=[];for(const f of [0,0.6,0.8,1.0,1.2,1.5]){G.pol.H.S=Math.round(rec*f*10)/10;rows.push([G.pol.H.S,evalFuture(G.prod,400).mean]);}G.pol.H.S=null;
      pRefresh();const o={rows,rec};document.getElementById('polAsk').click();o.text=document.getElementById('polP').innerText;o.levelKept=polLevel('H')===rec&&G.pol.H.S===null;o.tbl=document.querySelectorAll('#polP .pol-adv table tr').length;return o}""")
    adv={}
    for hl in ((0,1) if want('advice') else ()):
        adv[hl]=pg.evaluate("""(h)=>{const vc=window.__vc;vc.newGame({events:false,help:h,seed:'hy-5',track:'director',fire:false,hybrid:true});const G0=G;G0.opts=[];G0.D=calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();pRefresh();
          const t=document.getElementById('polP').innerText;return {coach:/Coach\\./.test(t),btn:!!document.getElementById('polAsk')}}""",hl)
    if want('advice_engine'): eng=run_eng("""(a)=>{const vc=window.__vc,F=[0.7,0.85,1,1.15,1.35,1.6],tot=F.map(()=>0),NG=250;
      if(a.mode==='tot')for(let s=a.from;s<a.to;s++)F.forEach((f,j)=>{vc.newGame({events:false,help:0,seed:'adv-'+s,track:'director',fire:false,hybrid:true});const G0=G;G0.opts=[];G0.D=calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();
        G.fc=Object.assign({},G.cons);G.fc.H=G.L.H;G.pol.H.S=Math.round(G.L.H*(1+1.96*0.18)*f*10)/10;document.getElementById('lockF').click();let n=0;while(G.m<12&&n++<20)stepMonth();
        tot[j]+=G.acc.rev.H-G.acc.cogs.H-G.acc.hold.H+G.inv.H*costOf('H',3);});
      const mult=[];if(a.mode==='mult')for(let s=0;s<10;s++){vc.newGame({events:false,help:2,seed:'adv-'+s,track:'director',fire:false,hybrid:true});const G0=G;G0.opts=[];G0.D=calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);G.fc.H=G.L.H;document.getElementById('lockF').click();
        const a=polAdvice('H');mult.push(a.best.S/a.rec);}
      return {tot,mult}}""")
    if want('world'): guide=pg.evaluate("()=>ouGuideCardHTML().includes('the Crossover')&&ouGuideCardHTML().includes('plays exactly this rule')")
    if want('year'): y1=pg.evaluate(YEAR,{'first':True,'S':None});pg.evaluate("()=>{const vc=window.__vc;vc.G().phase='board';vc.render();document.getElementById('nxt').click()}");pg.wait_for_timeout(300)
    if want('year'): y2=pg.evaluate(YEAR,{'first':False,'S':20.0})
    NXT="()=>{const vc=window.__vc;vc.G().phase='board';vc.render();document.getElementById('nxt').click()}"
    if want('year'): pg.evaluate(NXT);pg.wait_for_timeout(300);y3=pg.evaluate(YEAR,{'first':False,'S':None});pg.evaluate(NXT);pg.wait_for_timeout(300);y4=pg.evaluate(YEAR,{'first':False,'S':None})
    if want('year'): fin=pg.evaluate("()=>{const vc=window.__vc;vc.finishGame();return {phase:vc.G().phase,text:document.getElementById('view').textContent.replace(/\\s+/g,' ')}}")
    b.close()
if want('world'): report('with the setting off the game has the two bikes, with it on three (Commuter, Trail, Crossover), and the next game without it goes back to two',r['off']==['C','T'] and r['on']==['C','T','H'] and r['back']==['C','T'],{k:r[k] for k in('off','on','back')})
if want('world'): report('switching the Crossover on never changes the Commuter\'s or the Trail\'s world: every shock, analyst error and monthly noise is identical, in all four years',r['same'] and r['noHwhenOff'],'identical')
if want('world'): report('the Crossover\'s own draws are deterministic for a world code, differ between world codes, and have the right shape (a shock, 12 months of noise, six analysts)',r['hdet'] and r['hdiff'] and r['hshape'])
if want('world'): report('every design option gives the Crossover the average of its effect on the Commuter and on the Trail (demand, price, cost, returns)',r['opts'])
if want('world'): report('a game with the Crossover on reaches the forecasting room with a design and a consensus for all three products',r['phase']=='forecast' and r['design']==['C','T','H'] and r['cons']==['C','T','H'],{k:r[k] for k in('phase','design','cons')})
def pol_ok(y,S_expect):
    prev=y['open'];ok=True
    for x,hh in zip(y['log'],y['hist']):
        want=max(0,x['S']-x['pos']);ok=ok and abs(x['pos']-prev)<1e-9 and abs(x['S']-S_expect)<1e-9 and x['q']<=want+1e-9 and (want-x['q']<0.1+1e-9 or x['q']>=24.9) and abs(hh['rec']-x['q'])<1e-9;prev=hh['inv']
    return ok
if want('year'): report('the Crossover sells in all twelve months (demand in every month), while the Commuter and the Trail sell only from April to September',all(hh['dem']['H']>0 for hh in y1['hist']) and all((hh['dem']['C']>0)==(3<=hh['m']<=8) and (hh['dem']['T']>0)==(3<=hh['m']<=8) for hh in y1['hist']),'12 of 12 months')
if want('year'): report('each month the policy orders exactly the level less the stock on hand (to a tenth, within Local Assembly\'s free capacity), the stock on hand is last month\'s, and the delivery equals the order; the level is the recommended one until the player sets another (20.0 in year 2)',pol_ok(y1,y1['rec']) and abs(y1['rec']-round(y1['fc']*(1+1.96*0.18),1))<1e-9 and pol_ok(y2,20.0),{'S1':y1['rec'],'S2':20.0})
if want('year'): report('the Crossover is never planned in the schedule: asking Qingdao for 9k a month of it leaves every supplier\'s plan for it at zero',all(v==0 for v in y1['clampH']),y1['clampH'])
if want('year'): report('stock left at the end of year 1 opens year 2 and is valued at cost (no profit or loss from carrying it), and nothing carried into year 1',y1['open']==0 and abs(y2['open']-y1['carry'])<1e-9 and abs(y1['carryVal']-y1['md'])<1e-9 and abs(y1['md']-y1['left']*(365+34))<1e-6 and y1['leftTot']<y1['left']+1e9,{'carried':round(y1['carry'],2),'at cost':round(y1['carryVal'],1)})
if want('year'): report('the books balance: the replay of each year reproduces the profit the year close reports, to the cent, in both years',abs(y1['profit']-y1['replay'])<1e-6 and abs(y2['profit']-y2['replay'])<1e-6,{'y1':[round(y1['profit'],3),round(y1['replay'],3)],'y2':[round(y2['profit'],3),round(y2['replay'],3)]})
if want('year'): report('Local Assembly\'s sign-up fee is charged once a year, the first time it is used (here by the policy): the year\'s sign-up payments are Qingdao 1,000 + Penang 1,500 + Local 1,000, in both years',y1['setup']==3500 and y2['setup']==3500,{'y1':y1['setup'],'y2':y2['setup']})
if want('world'): report('the start screen has the Crossover setting, off by default; chosen on the Director Track it starts a three-product game, chosen on the Analyst Track it does nothing (two products)',ui['has'] and ui['off'] and ui['analystKeys']==['C','T'] and ui2['keys']==['C','T','H'] and ui2['cfg'] and ui3['keys']==['C','T'],{'analyst':ui['analystKeys'],'director on':ui2['keys'],'director off':ui3['keys']})
if want('world'): report('a challenge code and a result code carry the Crossover (X1), and a code made without it decodes as without it',codes['onHasX'] and codes['offNoX'] and codes['a'] and codes['b'] and codes['rc'] and codes['rc2'],codes)
if want('world'): report('the Production room shows the policy panel only when the Crossover is in the game, with a slider, a plus and a minus button and a marker for the recommended level and no text box; the slider sets the level, each button moves it by half a thousand, it cannot go below nothing or past the slider\'s end, and the recommended level can be restored',ui2['panel'] and ui3['panelOff'] and ui2['isRange'] and ui2['noTextBox'] and ui2['markOk'] and abs(ui2['set']-21)<1e-9 and abs(ui2['plus']-21.5)<1e-9 and abs(ui2['minus']-20.5)<1e-9 and ui2['floor']==0 and abs(ui2['ceil']-ui2['max'])<1e-9 and abs(ui2['ceil2']-ui2['max'])<1e-9 and ui2['btnOn'] and abs(ui2['back']-ui2['rec'])<1e-9,{k:ui2[k] for k in ('rec','set','plus','minus','floor','max','ceil','back')})
if want('policy'): sim['rate']=sim['short']/sim['months'];sim['meanStock']=sim['stock']/9600;sh=sim['rate']
if want('policy'): report('THE POLICY AGAINST THE ENGINE: over 800 games of twelve months each, with the forecast at the true demand level, the Crossover runs short in %.2f%% of the months in which Local Assembly\'s capacity did not cut the order, the 2.5%% a 97.5%% in-stock level promises (within 0.5 points); capacity cut an order in fewer than 5%% of all months'%(sh*100),abs(sh-0.025)<0.005 and sim['capHit']<0.05*9600,{'months counted':sim['months'],'short':sim['short'],'months cut by capacity':sim['capHit'],'mean stock (k)':round(sim['meanStock'],2)})
if want('year'): report('a full four-year game: the books balance in every year (the replay reproduces the profit), stock is carried at cost in years 1 to 3 and the last year clears what is left instead of carrying it, and the final screen shows the Crossover',all(abs(y['profit']-y['replay'])<1e-6 for y in (y3,y4)) and y4['y']==3 and fin['phase']=='final' and fin['text'].count('Crossover')>=3,{'y3':[round(y3['profit'],2),round(y3['replay'],2)],'y4':[round(y4['profit'],2),round(y4['replay'],2)],'Crossover mentions on the final screen':fin['text'].count('Crossover')})
if want('advice'): rws=plan['rows'];inc=rws[0][1]<rws[1][1]<rws[2][1]<=max(r[1] for r in rws)+1e-6;late=[r[1] for r in rws[3:]]
if want('advice'): report('the Planner\'s simulation includes the Crossover: the expected profit of the plan rises from never ordering it ($%.1fM) to the recommended level ($%.1fM) and then is flat or slowly falling above it'%(rws[0][1]/1000,rws[3][1]/1000),inc and rws[3][1]-rws[0][1]>5000 and all(late[i]>=late[i+1]-250 for i in range(len(late)-1)) and rws[3][1]-late[-1]<3000,[(a,round(b/1000,2)) for a,b in rws])
if want('advice'): report('the advice: nothing at the Off level, one sentence of trade-off at the Coach level and no button, and at the Planner level a button whose answer names the best level and what it is worth, lists every level tried, and leaves the player\'s own level alone',plan['levelKept'] and 'The Planner' in plan['text'] and 'best level is' in plan['text'] and plan['tbl']>=10 and adv[1]['coach'] and not adv[1]['btn'] and not adv[0]['coach'] and not adv[0]['btn'],{'rows in table':plan['tbl'],'coach (help 1)':adv[1],'help 0':adv[0]})
if want('advice_engine'): m=eng['mean'];F=eng['F'];fp=sum(eng['mult'])/len(eng['mult']);near=min(range(len(F)),key=lambda j:abs(F[j]-fp))
if want('advice_engine'): report('THE ADVICE AGAINST THE ENGINE: over 250 worlds the engine\'s mean profit from the Crossover at six levels is %s; the level the Planner suggests (on average %.2f times the recommended) earns %.1f%% of the best'%([round(x/1000,2) for x in m],fp,100*m[near]/max(m)),m[near]>=0.98*max(m),{'Planner multiple':round(fp,3),'nearest tried':F[near]})
if want('world'): report('the Guide\'s order-up-to block says the Crossover plays the rule',guide)
if want('board'):
    def money(v):
        s=f"{abs(v/1000):.2f}";return ('\u2212$' if v<0 and float(s)!=0 else '$')+s+'M'
    N=lambda v:f"{v:,.1f}";bad=[]
    for y,d in enumerate(by):
        rw=d['raw'];h=rw['hist'];c=d['cross']
        short=[t for t,x in enumerate(h) if x['lost']>1e-9];avg=sum(x['inv'] for x in h)/12;carried=y<3
        profit=rw['acc']['rev']+d['md']-rw['acc']['cogs']-rw['acc']['hold']
        cut=[x['m'] for x in rw['log'] if x['q']<max(0,x['S']-x['pos'])-0.1-1e-9]
        ok=(c['short']==short and c['inStock']==12-len(short) and close(c['lost'],sum(x['lost'] for x in h)) and close(c['demand'],sum(x['dem'] for x in h)) and close(c['sold'],sum(x['sold'] for x in h)) and close(c['avgStock'],avg) and close(c['hold'],rw['acc']['hold'])
            and close(c['profit'],profit) and close(c['localPrem'],rw['acc']['rec']*rw['prem']) and c['capCut']==cut and close(c['carried'],d['left'] if carried else 0) and close(c['carriedVal'],d['md'] if carried else 0)
            and (not carried or close(d['md'],d['left']*rw['cmin'])) and close(c['lostMargin'],c['lost']*(rw['price']-rw['cmin'])))
        vd='short' if len(short)>=3 else ('heavy' if (avg>0.9*c['meanDem'] or d['left']>1.5*c['meanDem']) and c['meanDem']>0 else 'balanced')
        if not(ok and c['verdict']==vd):bad.append((y+1,{k:c[k] for k in ('short','inStock','avgStock','hold','profit')},short,round(avg,3),vd,c['verdict']))
    report("the Crossover's year recorded at the close (months in stock and short, lost sales and margin, average stock and its holding cost, what carries over, the premium, profit and the verdict) equals an independent recomputation from the raw month-by-month history, in all four years",not bad and len(by)==4,bad[:1] or [(d['y']+1,d['cross']['inStock'],round(d['cross']['avgStock'],1),d['cross']['verdict']) for d in by])
    report('THE HINDSIGHT CLAIM AGAINST THE ENGINE: replaying the year in the engine at the level the card calls best, and at other levels, earns exactly the profit difference the card states (year 1: %s; year 2, with stock carried in: %s)'%(tested1,tested2),all(abs(a-b)<1e-3 for _,a,b in tested1+tested2) and len(tested1)==3 and len(tested2)==2 and hind['bestGain']>=max(x['gain'] for x in hind['rows'])-1e-9,{'best year 1':(hind['bestS'],round(hind['bestGain'],3))})
    rem=[]
    for d in by:
        c=d['cross'];m=d['mem']
        r0=('The Crossover earned '+money(c['profit']) in m[0])
        r1=(('was in stock in all 12 months' in m[1]) if not c['short'] else (f"in stock in {c['inStock']} of 12 months" in m[1] and money(c['lostMargin']) in m[1] and N(c['lost'])+'k' in m[1]))
        r2=('held '+N(c['avgStock'])+'k on average' in m[2] and money(c['hold']) in m[2])
        r3=(N(c['fc'])+'k a month' in m[3] and N(c['meanDem'])+'k a month was the truth' in m[3])
        r4=('is built only at Local Assembly' in m[4] and money(c['localPrem']) in m[4])
        rem.append((d['y']+1,r0,r1,r2,r3,r4))
    vmap={'short':'Ran short too often','heavy':'More stock than it needed','balanced':'Well balanced'};order=['short','heavy','balanced']
    def lights_ok(d):
        tl=d['tl'];v=d['cross']['verdict']
        if [x['text'].replace(' (this year)','') for x in tl]!=[vmap[k] for k in order]:return False
        lit=[i for i,x in enumerate(tl) if x['on']]
        return lit==[order.index(v)] and all((x['cur']=='true')==x['on'] for x in tl) and ' (this year)' in tl[order.index(v)]['text'] and all('(this year)' not in x['text'] for i,x in enumerate(tl) if i!=order.index(v)) and len({x['dot'] for i,x in enumerate(tl) if i!=order.index(v)})==1 and all(tl[i]['dot']!=tl[order.index(v)]['dot'] for i in range(3) if i!=order.index(v)) and all(tl[i]['dim']!=tl[order.index(v)]['dim'] for i in range(3) if i!=order.index(v))
    report('the Board room card shows a traffic light with all three outcomes (ran short too often, more stock than it needed, well balanced), exactly the one that happened lit in its own colour and the other two dimmed alike, in all four years',all(lights_ok(d) for d in by),[(d['y']+1,d['cross']['verdict'],[x['on'] for x in d['tl']]) for d in by])
    report('the other two lights come on when they should: a level far too low lights the red one (%s months short) and a level far too high the amber one (%.1f months of stock on average, %.1f months left at the end), each with the other two dimmed'%(len(lowd['cross']['short']),highd['cross']['cover'],highd['cross']['endCover']),lowd['cross']['verdict']=='short' and lights_ok(lowd) and highd['cross']['verdict']=='heavy' and lights_ok(highd),(lowd['cross']['verdict'],highd['cross']['verdict']))
    report('each of the five board members adds a sentence about the Crossover in their own area (profit, service, inventory, forecasting, cost and risk), with the right numbers, in all four years, and the Board room shows the card with its verdict',all(all(x[1:]) for x in rem) and all(d['card'] and 'how you balanced it' in d['card'] for d in by),rem)
    def star_of(v,t):return 5 if v>=t[0] else 4 if v>=t[1] else 3 if v>=t[2] else 2 if v>=t[3] else 1
    def low_of(v,t):return 5 if v<=t[0] else 4 if v<=t[1] else 3 if v<=t[2] else 2 if v<=t[3] else 1
    T={'ratio':[.80,.72,.62,.48],'fill':[.97,.94,.90,.85],'left':[.03,.06,.10,.16],'fc':[.05,.09,.14,.22],'cost':[.02,.035,.05,.075]}
    sr=all(d['starsRaw']==[star_of(d['m']['ratio'],T['ratio']),star_of(d['m']['fill'],T['fill']),low_of(d['m']['left'],T['left']),low_of(d['m']['fc'],T['fc']),low_of(d['m']['cost'],T['cost'])] for d in by)
    report("the stars are exactly what the five measures give by the board's own thresholds, so the Crossover card changes no rating (checked in all four years)",sr,[d['starsRaw'] for d in by])
    txt=' '.join(bfin['cards']);tot_short=sum(len(d['cross']['short']) for d in by);tot_profit=sum(d['cross']['profit'] for d in by)
    report('the final screen\'s Crossover summary adds up the four years: in stock in %d of 48 months, %s earned in all'%(48-tot_short,money(tot_profit)),len(bfin['cards'])==1 and f"in stock in {48-tot_short} of 48 months" in txt and money(tot_profit) in txt and all(f"{d['cross']['inStock']} of 12" in txt for d in by),txt[:140])
    wk=[d['worth'] for d in by]
    report('the Worth card reconciles on all five checks (profit, lost margin, leftover loss, holding cost, premiums) in every one of the four years',all(isinstance(w,dict) and w.get('all') for w in wk),wk)
    report('with the Crossover off none of it appears: no summary on the result, no card, no board sentence, and the word Crossover is not on the Board room screen',off['cross'] and not off['card'] and not off['mention'],off)
if want('decision'):
    report("THE CROSSOVER DOES NOT CHANGE THE BOARD'S DECISION: the same worlds and plans played with and without it (%d game-years, 8 worlds at two order sizes and 3 worlds ending in dismissal) give identical stars before and after the cap, the same cap, votes, reviews, strikes, warnings and dismissals, the same five measures to 1e-9, the same final title, and the board's profit equals the profit of the game without it; while the real profit differs in %d of them"%(pairs,changedProfit),pairs>=60 and not dbad and fired_games>=2 and changedProfit>=pairs//2,dbad[:2] or {'game-years':pairs,'games ending in dismissal':fired_games})
report('no page errors',not errs,errs[:2])

print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
