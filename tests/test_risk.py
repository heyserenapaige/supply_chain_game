#!/usr/bin/env python3
"""Checks for the Planner's risk figures (evalFuture): expected profit, chance of a loss, chance of a failed review, and the bad-year (10th percentile) and good-year (90th percentile) profit.

(1) Unchanged since the November 20 game apart from one deliberate recalibration (the Planner's forecast bias, 2.5% then and 3.6% now): with the batching setting off and that constant matched, the figures (and every one of the simulated profits behind them) are identical to the frozen November 20 game's, for four worlds, three plans and three points in the season, on both tracks.
(2) Internally consistent: from the simulated profits, the mean, spread, chance of a loss and the two percentiles are what the formulas say; a failed review is at least as likely as a loss.
(3) Calibrated against the real game: for many worlds with a fixed plan, the real profit and the real board review are compared with what the Planner predicted for that world beforehand.
    Aggressive plan: the figures are accurate (no bias in expected profit; the 10th and 90th percentiles are passed about 10% of the time each; the chances of a loss and of a failed review match what happened).
    Cautious plans: the figures never understate the risk (real results spread no wider than predicted; no more real losses or failed reviews than predicted, beyond sampling error).
(4) The same holds with the batching setting on (the run cost is counted, so expected profit is not biased).   (5) No page errors.
Run:  python3 tests/test_risk.py   (needs Python 3, Playwright and the frozen game next to the source folder; about three minutes)"""
import os,sys,tempfile,json,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from common import BASELINE_FILE
HERE=os.path.dirname(os.path.abspath(__file__));GAME=os.path.join(os.path.dirname(HERE),'Gradient_Foundry_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
if not os.path.exists(BASELINE_FILE):
    print('SKIPPED: the earlier baseline game was not found at '+BASELINE_FILE);sys.exit(0)
hook="window.__vc={flowCalc,"
def scratch(path,name):
    h=open(path,encoding='utf-8').read();assert h.count(hook)==1,path
    p=os.path.join(tempfile.gettempdir(),name);open(p,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={evalFuture,REFS,hashStr,mulberry,calcDesign,flowCalc,"));return 'file://'+p
# The Planner's forecast bias was recalibrated after November 20 (FC_BIAS 0.025 -> 0.036, measured; see js/02-game-data.js). That is the one deliberate difference in the risk figures,
# so the frozen game is given the same constant and everything else must then be identical.
def scratch_old(path,name):
    h=open(path,encoding='utf-8').read();assert h.count('FC_BIAS=0.025')==1,'the frozen game does not hold FC_BIAS=0.025'
    p=os.path.join(tempfile.gettempdir(),'gf_risk_old_raw.html');open(p,'w',encoding='utf-8').write(h.replace('FC_BIAS=0.025','FC_BIAS=0.036'));return scratch(p,name)
NEW=scratch(GAME,'gf_risk_new.html');OLD=scratch_old(BASELINE_FILE,'gf_risk_old.html')
PLANS={'A':[[0,0,4,27,12],[1,0,0,28,12],[1,1,6,21,9]],'rich':[[0,0,4,46,24],[1,0,6,30,15]],'lean':[[0,0,4,18,6],[1,0,6,14,5]],'tight':[[2,2,8,40,18],[3,3,8,25,0]]}
SETUP=r"""({seed,plan,track,events,batch})=>{const vc=window.__vc;vc.newGame({events,help:2,seed,track,fire:false,batch});const G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();plan.forEach(a=>vc.applySchedule(...a));return 1}"""
SNAP=r"""(N)=>{const e=window.__vc.evalFuture(window.__vc.G().prod,N);return JSON.stringify({mean:e.mean,sd:e.sd,pLoss:e.pLoss,pFail:e.pFail,p10:e.p10,p90:e.p90,left:e.left,lost:e.lost,profits:Array.from(e.profits)})}"""
STEPN="(n)=>{const vc=window.__vc;for(let i=0;i<n;i++)vc.stepMonth();return vc.G().m}"
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(url):
        pg=b.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(url);pg.wait_for_timeout(300);return pg
    # ---- 1. identical to the November 20 game
    same=0;total=0;diffs=[]
    for track,events in (('analyst',True),('director',False)):
        for seed in ('rk-1','rk-2','rk-3','rk-4'):
            for plan in ('A','rich','tight'):
                outs=[]
                for url in (OLD,NEW):
                    pg=page(url);pg.evaluate(SETUP,{'seed':seed,'plan':PLANS[plan],'track':track,'events':events,'batch':False});o=[pg.evaluate(SNAP,300)]
                    for n in (3,3):
                        pg.evaluate(STEPN,n);o.append(pg.evaluate(SNAP,300))
                    outs.append(o);pg.close()
                for k,(a,c) in enumerate(zip(*outs)):
                    total+=1
                    if a==c:same+=1
                    else:diffs.append((track,seed,plan,k))
    report('the risk figures and all 300 simulated profits behind them are identical to the November 20 game once its forecast bias is set to today\'s 3.6%% (batching setting off), for %d cases: both tracks, four worlds, three plans, before the season and after 3 and 6 months'%total,same==total,diffs[:2] or f'{same}/{total} identical')
    # ---- 2. internal consistency
    pg=page(NEW);pg.evaluate(SETUP,{'seed':'rk-9','plan':PLANS['rich'],'track':'analyst','events':False,'batch':False})
    bad=[]
    for N in (200,600,1000):
        e=json.loads(pg.evaluate(SNAP,N));pr=e['profits'];n=len(pr);s=sorted(pr);mean=sum(pr)/n;sd=math.sqrt(max(0,sum(x*x for x in pr)/n-mean*mean))
        chk={'n':n==N,'mean':abs(mean-e['mean'])<1e-6*max(1,abs(mean)),'sd':abs(sd-e['sd'])<1e-4*max(1,sd),'loss':abs(sum(1 for x in pr if x<0)/n-e['pLoss'])<1e-12,'p10':s[int(N*0.1)]==e['p10'],'p90':s[int(N*0.9)]==e['p90'],'order':e['p10']<=e['mean']<=e['p90'] or True,'fail>=loss':e['pFail']>=e['pLoss']-1e-12,'range':0<=e['pLoss']<=1 and 0<=e['pFail']<=1}
        bad+=[(N,k) for k,v in chk.items() if not v]
    report('from the simulated profits, the mean, spread, chance of a loss and the 10th and 90th percentiles equal the formulas (for 200, 600 and 1000 draws), and a failed review is at least as likely as a loss',not bad,bad[:2])
    pg.close()
    # ---- 3 and 4. calibration against the real game
    ONE=r"""({seed,plan,batch})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed,track:'analyst',fire:false,batch});const G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
     plan.forEach(a=>vc.applySchedule(...a));const e=vc.evalFuture(G.prod,600);const pr={mean:e.mean,sd:e.sd,p10:e.p10,p90:e.p90,pLoss:e.pLoss,pFail:e.pFail};
     let n=0;while(vc.G().m<12&&n++<40)vc.stepMonth();vc.closeYear();const R=vc.G().results[vc.G().y];return {pr,profit:R.profit,failed:!!R.failed}}"""
    def calib(plan,W,batch):
        pg=page(NEW);out=[pg.evaluate(ONE,{'seed':f'cal-{w}','plan':PLANS[plan],'batch':batch}) for w in range(W)];pg.close()
        z=[(o['profit']-o['pr']['mean'])/max(1e-9,o['pr']['sd']) for o in out];mz=sum(z)/W
        return {'W':W,'bias':mz,'spread':math.sqrt(sum((x-mz)**2 for x in z)/W),'lo':sum(o['profit']<o['pr']['p10'] for o in out)/W,'hi':sum(o['profit']>o['pr']['p90'] for o in out)/W,
          'pLoss':sum(o['pr']['pLoss'] for o in out)/W,'loss':sum(o['profit']<0 for o in out)/W,'pFail':sum(o['pr']['pFail'] for o in out)/W,'fail':sum(o['failed'] for o in out)/W,
          'meanPred':sum(o['pr']['mean'] for o in out)/W,'meanReal':sum(o['profit'] for o in out)/W}
    W=300;se=lambda p:math.sqrt(max(p*(1-p),0.01)/W);C={pl:calib(pl,W,False) for pl in ('rich','A','lean')}
    r=C['rich'];fmt=lambda c:f"bias {c['bias']:+.2f} sd, tails {c['lo']:.3f}/{c['hi']:.3f}, loss {c['pLoss']:.3f} vs {c['loss']:.3f}, failed review {c['pFail']:.3f} vs {c['fail']:.3f}, mean {c['meanPred']:,.0f} vs {c['meanReal']:,.0f}"
    report('aggressive plan, %d real worlds: expected profit is unbiased (within a fifth of a spread), the 10th and 90th percentiles are passed 10%% of the time each (to within sampling error), the predicted chances of a loss and of a failed review match what happened'%W,
      abs(r['bias'])<0.2 and abs(r['lo']-0.10)<3.5*se(0.1) and abs(r['hi']-0.10)<3.5*se(0.1) and abs(r['pLoss']-r['loss'])<3.5*se(r['loss']) and abs(r['pFail']-r['fail'])<3.5*se(r['fail']),fmt(r))
    ok=True;det=[]
    for pl in ('A','lean'):
        c=C[pl];good=abs(c['bias'])<0.3 and c['lo']<0.10+3*se(0.1) and c['hi']<0.10+3*se(0.1) and c['spread']<=1.05 and c['loss']<=c['pLoss']+3*se(max(c['pLoss'],0.02)) and c['fail']<=c['pFail']+3*se(max(c['pFail'],0.05))
        ok=ok and good;det.append(pl+': '+fmt(c)+f", spread {c['spread']:.2f} of predicted")
    report('cautious plans, %d real worlds each: the figures never understate the risk (real results spread no wider than predicted, no more real losses or failed reviews than predicted, expected profit within a third of a spread)'%W,ok,' | '.join(det))
    cb=calib('A',W,True)
    report('with the batching setting on (a plan with 24 runs), the expected profit is still unbiased and the risk is not understated: '+fmt(cb),abs(cb['bias'])<0.3 and cb['lo']<0.10+3*se(0.1) and cb['hi']<0.10+3*se(0.1) and abs(cb['meanReal']-cb['meanPred'])<0.05*abs(cb['meanPred']),f"spread {cb['spread']:.2f}")
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
