#!/usr/bin/env python3
"""Save and resume across builds (Package C, R46, chunk R2): the product registry rewrites the code that saves and loads a game, and a game saved by an earlier build must still resume.
(1) A game saved in the middle of a year by the CURRENT build, resumed in a new browser, finishes the year with exactly the same full result record as the same game played on without stopping (both tracks).
(2) A game saved in the middle of a year by the EARLIER Volt Cycles build (the baseline of 20 November, which has no registry) resumes in the current build and finishes the year with the same results as the earlier
build finishes it: profit, share of the hindsight profit, fill, leftovers, forecast error, the five star scores and every per-bike figure (both tracks, the Director game with a take-or-pay contract and a spot buy).
(3) A save made before the Director Track existed (without the concentration, the pre-lever demand and the monthly pre-lever demand) is completed by the loader for every bike, and the year then finishes with the same profit.
(4) A save of the wrong shape (a bike missing from the design) is refused, not half loaded.   (5) No page errors.
Needs the earlier build next to the Source folder (Volt_Cycles_Practice_Sim.html, or GF_BASELINE); that part is skipped if it is not found.
Run:  python3 tests/test_saves.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,json,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);sys.path.insert(0,HERE)
import golden_lib as g
CUR=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html');OLD=os.environ.get('GF_BASELINE') or os.path.join(os.path.dirname(SRC),'Volt_Cycles_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
START=r"""({track,seed,help,rich})=>{const vc=window.__vc;vc.newGame({events:true,help,seed,track,fire:false});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 [[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>vc.applySchedule(...a));if(rich&&track==='director')vc.G().act.contract[0]={type:'top',tier:1};
 let n=0;while(vc.G().m<5&&n++<20){if(vc.G().m===3&&rich&&track==='director')vc.doSpot(3,2);vc.stepMonth();}saveNow();return localStorage.getItem('vc_save')}"""
FINISH=r"""()=>{const vc=window.__vc;let n=0;while(vc.G().m<12&&n++<40){const g=vc.G();if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={C:null,T:null,ok:false});lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};}vc.stepMonth();}vc.closeYear();return JSON.parse(JSON.stringify(vc.G().results[0]))}"""
def run(b,path,raw=None,resume=False,**kw):
    """Plays (or resumes from `raw`) in a fresh context on the build at path and returns (save, finished year result)."""
    c=b.new_context();pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    if raw is not None:c.add_init_script("localStorage.setItem('vc_save',%s)"%json.dumps(raw))
    pg.goto('file://'+path);pg.wait_for_timeout(400);save=None
    if resume:pg.evaluate("()=>resumeGame()");pg.wait_for_timeout(300)
    else:save=pg.evaluate(START,kw)
    res=pg.evaluate(FINISH);c.close();return save,res
KEYS_=['profit','ratio','fill','leftPct','fcErr','starsRaw','rev','cogs','hold','prem','sold','dem','leftTot','recTot','m','perfect','lostMargin','over','failed']
def subset(R):return {k:R[k] for k in KEYS_}
with sync_playwright() as p:
    b=p.chromium.launch();cases=[('analyst','sv-1',1,False),('director','sv-2',0,True)]
    # (1) the current build against itself
    bad1=[];sav={}
    for track,seed,help,rich in cases:
        save,R_cont=run(b,CUR,track=track,seed=seed,help=help,rich=rich);sav[track]=save
        _,R_res=run(b,CUR,raw=save,resume=True)
        d=g.compare(R_cont,R_res)
        if d:bad1.append((track,d[:2]))
    report('a game saved mid-year by the current build and resumed in a new browser finishes the year with exactly the same full result record as the uninterrupted game, on both tracks',not bad1,bad1[:1] or 'analyst and director')
    # (2) the earlier build's save, resumed in the current build
    if os.path.exists(OLD):
        bad2=[]
        for track,seed,help,rich in cases:
            save,R_old=run(b,OLD,track=track,seed=seed,help=help,rich=rich)
            _,R_new=run(b,CUR,raw=save,resume=True)
            d=g.compare(subset(R_old),subset(R_new))
            if d:bad2.append((track,d[:2]))
        report('a game saved mid-year by the earlier Volt Cycles build resumes in the current build and finishes the year with the same results (profit, ratio, fill, leftovers, forecast error, stars and every per-bike figure), on both tracks, the Director game with a contract and a spot buy',not bad2,bad2[:1] or 'analyst and director')
    else:print('SKIPPED  the earlier build was not found at '+OLD)
    # (3) a save from before the Director Track
    s=json.loads(sav['analyst']);st=s['state']
    for k in ('conc','dem0','d0m'):st['acc'].pop(k,None)
    old_style=json.dumps(s)
    c=b.new_context();pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));c.add_init_script("localStorage.setItem('vc_save',%s)"%json.dumps(old_style));pg.goto('file://'+CUR);pg.wait_for_timeout(400)
    pg.evaluate("()=>resumeGame()");pg.wait_for_timeout(300)
    mig=pg.evaluate("()=>{const a=window.__vc.G().acc;return {conc:Object.keys(a.conc||{}),dem0:Object.keys(a.dem0||{}),d0m:Object.keys(a.d0m||{}),keys:KEYS}}");R3=pg.evaluate(FINISH);c.close()
    _,R_cont=run(b,CUR,track='analyst',seed='sv-1',help=1,rich=False)
    report('a save from before the Director Track is completed by the loader for every bike (concentration, pre-lever demand, monthly pre-lever demand) and the year then finishes with the same profit',mig['conc']==mig['keys']==mig['dem0']==mig['d0m'] and abs(R3['profit']-R_cont['profit'])<1e-6,{'migrated':mig,'profit':[R3['profit'],R_cont['profit']]})
    # (4) the wrong shape
    bad=json.loads(sav['analyst']);bad['state']['D'].pop(mig['keys'][-1]);c=b.new_context();pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));c.add_init_script("localStorage.setItem('vc_save',%s)"%json.dumps(json.dumps(bad)));pg.goto('file://'+CUR);pg.wait_for_timeout(400)
    rs=pg.evaluate("()=>readSave()");c.close()
    report('a save with a bike missing from its design is refused (readSave returns nothing) instead of being half loaded',rs is None,rs)
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
