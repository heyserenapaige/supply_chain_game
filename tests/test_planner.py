#!/usr/bin/env python3
"""The Planner should be a good coach and not an oracle (js/27-planner-tools.js: the schedule search, evalFuture, hindsightSearch).

It plans from the player's forecast (here the analysts' consensus), with a local search and one fixed schedule for the year, so it can never reach the hindsight best; and it should still clearly beat a plan made
without it. This test plays whole seasons in four settings (Analyst, Director, Director with a setup cost per production run, Director with a buyback contract), each in three worlds, taking the Planner's top suggestion
and comparing what really happened with a simple plan (the forecast split across the suppliers by capacity) and with the game's own yardstick, the best fixed plan in hindsight (R.bestFixed).
(1) GOOD: in every setting and every world the Planner beats the simple plan, and on average captures at least 80% of the hindsight best.   (2) NOT PERFECT: on average it captures at most 98% of it, so there is always room for a
player to do better (by reading the demand in season, for one), and in no world does it beat the yardstick by more than 6%: the yardstick is not weaker than what the Planner finds (it used to be, with a setup cost, where it
could not skip months).   (3) CALIBRATED: its predicted profit is within $3M of what really happens, on average, in every setting, including with a buyback (it used to ignore returns and undervalue the contract by about $2M).
(4) (settings part) With a buyback contract the same plan is worth more to the Planner when leftovers are expected (returns are counted) and exactly the same when none are expected.   (5) No page errors.
Run:  python3 tests/test_planner.py base, python3 tests/test_planner.py settings and python3 tests/test_planner.py shares   (needs Python 3 and Playwright; about three to four minutes each; run_all.py runs both)
Six worlds are used because with fewer, one world where the analysts' forecast misses badly (and every plan suffers) swings the averages."""
import os,sys,tempfile,statistics as st
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAMEPATH,encoding='utf-8').read();hook="window.__vc={flowCalc,"
assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_planner_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={schedSets,optimizeSched,evalFuture,loadSched,tbMake,tbMakeRs,tbMax,doReturn,tbApplyReturns,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
CONFIGS={'Analyst':dict(track='analyst'),'Director':dict(track='director'),'Director, setup cost per run':dict(track='director',batch=True),'Director, buyback':dict(track='director',tb=True,tbShare=50),'Director, revenue share':dict(track='director',tb=True,tbShare=50,kind='r')}
SEEDS=['bn-1','bn-2','bn-3','bn-4','bn-5','bn-6']   # six worlds: with fewer, one world where the analysts' forecast misses badly swings every average
PART=sys.argv[1] if len(sys.argv)>1 else 'base'   # 'base': Analyst and Director; 'settings': the setup cost per run and the buyback; 'shares': the revenue share (each part takes a few minutes)
PARTS={'base':('Analyst','Director'),'settings':('Director, setup cost per run','Director, buyback'),'shares':('Director, revenue share',)}
CONFIGS={k:v for k,v in CONFIGS.items() if k in PARTS[PART]}
RUN=r"""({cfg,seed,mode})=>{const vc=window.__vc;vc.newGame(Object.assign({events:false,help:2,seed,fire:false},cfg));const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 if(cfg.tb&&G.act){[0,1].forEach(i=>{const c=cfg.kind==='r'?vc.tbMakeRs(i):vc.tbMake(i);if(c)G.act.contract[i]=c;});}   // a player signs the contract first, then asks the Planner
 let pred=null;
 if(mode==='planner'||mode==='planner_old'){const keep=G.cfg.tb;if(mode==='planner_old')G.cfg.tb=false;const rows=[];for(const set of vc.schedSets()){const o=vc.optimizeSched(set,300);o.R=vc.evalFuture(o.prod,1000);rows.push(o);}rows.sort((a,b)=>b.R.mean-a.R.mean);pred=rows[0].R.mean;G.cfg.tb=keep;vc.loadSched(rows[0]);}
 else{const fc=G.fc,capS=70+45,sc=Math.min(1,capS/(fc.C+fc.T));[[0,0,4,70],[1,1,6,45]].forEach(([i,a,b,cap])=>vc.applySchedule(i,a,b,Math.round(fc.C*sc*cap/capS),Math.round(fc.T*sc*cap/capS)));}
 let n=0;while(vc.G().m<12&&n++<60){const g=vc.G();if(g.m===9&&!(g.lo&&g.lo.ok)&&(g.inv.C>0||g.inv.T>0)){const lo=g.lo||(g.lo={C:null,T:null,ok:false});
   if(cfg.tb&&g.act&&cfg.kind!=='r'){['C','T'].forEach(k=>vc.doReturn(k,vc.tbMax(k)));vc.tbApplyReturns();}lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};}
  const before=vc.G().m;vc.stepMonth();if(vc.G().m===before)break;}
 vc.closeYear();const R=vc.G().results[vc.G().y];return {pred,profit:R.profit,best:R.bestFixed}}"""
EVAL=r"""({lean})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'pq-ev',track:'director',fire:false,tb:true,tbShare:50});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 [0,1].forEach(i=>{G.act.contract[i]=vc.tbMake(i);});const plan=lean?[[0,0,4,24,8],[1,1,6,14,6]]:[[0,0,4,46,24],[1,1,6,30,15]];plan.forEach(a=>vc.applySchedule(...a));
 const on=vc.evalFuture(G.prod,600),keep=G.cfg.tb;G.cfg.tb=false;const off=vc.evalFuture(G.prod,600);G.cfg.tb=keep;return {on:on.mean,off:off.mean,leftOn:on.left[0]+on.left[1]}}"""
with sync_playwright() as p:
    b=p.chromium.launch();data={}
    def play(cfgname,seed,mode):
        pg=b.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(250)
        r=pg.evaluate(RUN,{'cfg':CONFIGS[cfgname],'seed':seed,'mode':mode});pg.close();return r
    for name in CONFIGS:
        for seed in SEEDS:
            data[(name,seed,'planner')]=play(name,seed,'planner');data[(name,seed,'naive')]=play(name,seed,'naive')
    ev={}
    if PART=='shares':
        for seed in SEEDS:data[('Director, revenue share',seed,'planner_old')]=play('Director, revenue share',seed,'planner_old')
    if PART=='settings':
        for seed in SEEDS:data[('Director, buyback',seed,'planner_old')]=play('Director, buyback',seed,'planner_old')
        for lean in (False,True):
            pg=b.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(250);ev[lean]=pg.evaluate(EVAL,{'lean':lean});pg.close()
    b.close()
rows=[];good=True;notperfect=True;calibrated=True;wide=True
for name in CONFIGS:
    pl=[data[(name,s,'planner')] for s in SEEDS];nv=[data[(name,s,'naive')] for s in SEEDS]
    cap=[x['profit']/x['best'] for x in pl];capN=[x['profit']/x['best'] for x in nv];cal=[x['pred']-x['profit'] for x in pl]
    beats=all(a['profit']>c['profit'] for a,c in zip(pl,nv))
    ok_good=beats and st.mean(cap)>=0.80;ok_np=st.mean(cap)<=0.98;ok_w=max(cap)<=1.06;ok_cal=abs(st.mean(cal))<=3000
    good&=ok_good;notperfect&=ok_np;wide&=ok_w;calibrated&=ok_cal
    rows.append(f"{name}: planner {st.mean(cap)*100:.1f}% (worlds {', '.join(str(round(c*100)) for c in cap)}), simple plan {st.mean(capN)*100:.1f}%, predicted minus realized ${st.mean(cal)/1000:+.1f}M")
for r in rows:print('   '+r)
report('GOOD: in every setting and every world the Planner beats a simple plan made without it, and on average captures at least 80% of the hindsight best',good,'')
report('NOT PERFECT: on average it captures at most 98% of the hindsight best in every setting, so a player can still do better',notperfect,'')
report('the yardstick is never weaker than the Planner: in no world, in any setting, does the Planner beat the hindsight best by more than 6% (with a setup cost per run the yardstick can skip months, as the Planner can)',wide,'')
report('CALIBRATED: its predicted profit is within $3M of what happens, on average, in every setting, including with a buyback',calibrated,'')
if PART=='shares':
    old=[data[('Director, revenue share',s,'planner_old')] for s in SEEDS];new=[data[('Director, revenue share',s,'planner')] for s in SEEDS]
    oldbias=st.mean(x['pred']-x['profit'] for x in old);newbias=st.mean(x['pred']-x['profit'] for x in new)
    report('with a revenue-share contract the Planner counts the supplier\'s cut of the year\'s revenue: its prediction is no longer far too high (it was, when the cut was ignored), and the plans it finds earn at least as much on average',abs(newbias)<abs(oldbias)-2000 and abs(newbias)<=3000 and st.mean(x['profit'] for x in new)>=st.mean(x['profit'] for x in old)-500,f'old bias {oldbias/1000:+.2f}M, new {newbias/1000:+.2f}M, profit old {st.mean(x["profit"] for x in old)/1000:.1f}M new {st.mean(x["profit"] for x in new)/1000:.1f}M')
if PART=='settings':
    old=[data[('Director, buyback',s,'planner_old')] for s in SEEDS];new=[data[('Director, buyback',s,'planner')] for s in SEEDS]
    oldbias=st.mean(x['pred']-x['profit'] for x in old);newbias=st.mean(x['pred']-x['profit'] for x in new)
    report('with a buyback contract the Planner counts the returns: its prediction is no longer an undervalue (it was about $2M low when returns were ignored), and the plans it finds earn at least as much on average',oldbias<-1000 and newbias>oldbias+2000 and st.mean(x['profit'] for x in new)>=st.mean(x['profit'] for x in old)-500,f'old bias {oldbias/1000:+.2f}M, new {newbias/1000:+.2f}M, profit old {st.mean(x["profit"] for x in old)/1000:.1f}M new {st.mean(x["profit"] for x in new)/1000:.1f}M')
    report('the same plan is worth more to the Planner with returns counted when leftovers are expected (a heavy plan) and the same when almost none are (a lean one)',ev[False]['on']>ev[False]['off']+1000 and abs(ev[True]['on']-ev[True]['off'])<=0.02*abs(ev[True]['off'])+500 and ev[True]['on']>=ev[True]['off']-1e-6,f"heavy: {ev[False]['off']/1000:.1f}M -> {ev[False]['on']/1000:.1f}M (leftovers {ev[False]['leftOn']:.0f}k); lean: {ev[True]['off']/1000:.1f}M -> {ev[True]['on']/1000:.1f}M (leftovers {ev[True]['leftOn']:.0f}k)")
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
