#!/usr/bin/env python3
"""Checks for production runs with a setup cost (batching, stage 2): an opt-in start-screen setting, off by default.

With the setting on, every production run (one supplier making one bike model in one month) costs 1000 ($ thousand) and uses 3 thousand bikes of that supplier's capacity that month.
(1) Off by default: the checkbox is there and unchecked, capacity limits are the old ones, nothing is charged, no result carries a run figure.   (2) On: the capacity limits equal an independent calculation
(a supplier making one model has capacity - 3 left, both models capacity - 6) for every supplier and many requested rates.   (3) The ledger: the whole plan is charged when the season starts (1000 x the runs, counted here
from the plan itself); a run added later costs 1000, a run removed saves 1000, a quantity-only change costs no setup; the preview (feeFor) says the same as what is then charged; the ledger always equals 200 x the runs in the plan.
(4) The year: the only difference from the same plan with the setting off is the setup cost (same sales, revenue, goods cost, lost margin, leftovers); the profit falls by exactly 1000 x the runs; R.setup is the sign-up fees plus the run costs;
the profit identity (perfect - lost margin - leftovers - holding - premiums - setup - fees - research) holds.   (5) The evaluators agree with the game: a replay of the plan equals the year's profit, the Planner's expected profit for a plan differs between on and off by exactly the run cost,
the hindsight search and the Planner's schedule builder only produce legal schedules, and the builder spaces runs out (every second or third month) when a setup is dear enough.   (6) Codes: a B1 ending in challenge and result codes, round trips, pasting a challenge code sets the checkbox; both settings together (Q1B1).
(7) Screens: the Production room's capacity line says each run uses 3k; the board's fees line is named for what it holds; a Director Track year runs without errors.   (8) No page errors.
Run:  python3 tests/test_batchrule.py   (needs Python 3, Playwright and the frozen game next to the source folder for the off-by-default comparison; about two minutes)"""
import os,sys,tempfile,re,json,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));GAME=os.path.join(os.path.dirname(HERE),'Gradient_Foundry_Practice_Sim.html')
html=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert html.count(hook)==1
scratch=os.path.join(tempfile.gettempdir(),'gf_batchrule_test.html')
open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={RUN,runsOf,runCost,legalRates,feeFor,replayDetail,replayProfit,evalFuture,optimizeSched,hindsightSearch,baseAct,challengeCode,decodeChallenge,resultCode,parseResultCode,REFS,hashStr,mulberry,calcDesign,flowCalc,"))
SCR='file://'+scratch;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
CAPS=[70,45,40,25];S_RUN=1000;C_RUN=3;K=[1000,1500,2000,1000]
def legal(i,rC,rT,on):
    cap=CAPS[i]
    if not on:rC=min(max(rC,0),cap);return rC,min(max(rT,0),cap-rC)
    rC=min(max(rC,0),max(0,cap-C_RUN));return rC,min(max(rT,0),max(0,cap-rC-C_RUN-(C_RUN if rC>0 else 0)))
# a year played from a fixed plan; the plan is a list of applySchedule calls (supplier, from month, through month, Commuter rate, Trail rate)
SETUP=r"""({seed,track,batch,plan})=>{const vc=window.__vc;vc.newGame({events:true,help:2,seed,track,fire:false,batch});const G=vc.G();
 G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 plan.forEach(a=>vc.applySchedule(...a));vc.render();return JSON.stringify({prod:G.prod,led:G.led})}"""
STEP="()=>{const vc=window.__vc;vc.stepMonth();const G=vc.G();return JSON.stringify({m:G.m,led:G.led,prod:G.prod})}"
FIN=r"""()=>{const vc=window.__vc;let n=0;while(vc.G().m<12&&n++<40){const pd=vc.pendingDecision&&vc.pendingDecision();if(pd)vc.chooseEvent(vc.eventOptions(pd.type)[0].opt);vc.stepMonth();}vc.closeYear();const G=vc.G(),R=G.results[G.y];vc.G().phase='board';vc.render();
 return JSON.stringify({R:{profit:R.profit,perfect:R.perfect,lostMargin:R.lostMargin,over:R.over,hold:R.hold,prem:R.prem,setup:R.setup,fees:R.fees,research:R.research,rev:R.rev,cogs:R.cogs,sold:R.sold,dem:R.dem,leftTot:R.leftTot,recTot:R.recTot,run:R.run===undefined?null:R.run},led:G.led,prod:G.prod,
  replay:vc.replayDetail(G.prod,G.act).profit})}"""
PLAN=[[0,0,4,27,12],[1,1,6,21,9]]
SEED='bt-7'
def runs_of(prod):return sum(1 for p in prod for k in ('C','T') for x in p[k] if x>1e-9)
with sync_playwright() as p:
    b=p.chromium.launch()
    def fresh(w=1100):
        c=b.new_context(viewport={'width':w,'height':900});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(SCR);pg.wait_for_timeout(400);return pg
    # ---- 1. off by default
    pg=fresh()
    d=pg.evaluate("()=>({box:!!document.getElementById('cfgBatch'),checked:document.getElementById('cfgBatch')&&document.getElementById('cfgBatch').checked,text:(document.getElementById('cfgBatch')||{closest:()=>null}).closest('.setrow')?document.getElementById('cfgBatch').closest('.setrow').textContent:''})")
    S0=json.loads(pg.evaluate(SETUP,{'seed':SEED,'track':'analyst','batch':False,'plan':PLAN}))
    off=pg.evaluate("()=>{const vc=window.__vc,G=vc.G();return {cfg:!!G.cfg.batch,l:vc.legalRates(0,70,70),l1:vc.legalRates(3,20,20),cost:vc.runCost(G.prod),runs:vc.runsOf(G.prod)}}")
    F0=json.loads(pg.evaluate(STEP));F0=json.loads(pg.evaluate(FIN))
    report('the start screen has the setting, unchecked and described as changing results; with it off, capacity limits are the old ones (70 and 0 at the biggest supplier), nothing is charged and no result carries a run figure',
      d['box'] and not d['checked'] and 'changes results' in d['text'] and not off['cfg'] and off['l']=={'rC':70,'rT':0} and off['l1']=={'rC':20,'rT':5} and off['cost']==0 and F0['R']['run'] is None and 'run' not in F0['led'],f"{d['checked']} {off} {F0['R']['run']}")
    pg.close()
    # ---- 2. capacity limits when on
    pg=fresh();pg.evaluate(SETUP,{'seed':SEED,'track':'analyst','batch':True,'plan':[]})
    asks=[(i,rc,rt) for i in range(4) for rc in (0,1,5,20,CAPS[i]-3,CAPS[i]-2,CAPS[i],CAPS[i]+9) for rt in (0,1,7,CAPS[i]-3,CAPS[i],CAPS[i]+5,-4)]
    got=pg.evaluate("(a)=>a.map(([i,c,t])=>{const L=window.__vc.legalRates(i,c,t);return [L.rC,L.rT]})",asks)
    bad=[(a,g,legal(a[0],a[1],a[2],True)) for a,g in zip(asks,got) if tuple(g)!=legal(a[0],a[1],a[2],True)]
    report('with the setting on, the most a supplier can make in a month is its capacity less 3 for one model and less 6 for both, at every supplier, for %d requested pairs of rates (checked against an independent formula)'%len(asks),not bad,bad[:2])
    pg.close()
    # ---- 3. the ledger
    pg=fresh();S1=json.loads(pg.evaluate(SETUP,{'seed':SEED,'track':'analyst','batch':True,'plan':PLAN}))
    r0=runs_of(S1['prod']);st=json.loads(pg.evaluate(STEP))
    ok1=abs(st['led']['run']-S_RUN*r0)<1e-9 and r0==22
    def act(args):
        return pg.evaluate("(a)=>{const vc=window.__vc,G=vc.G();const f=vc.feeFor(...a),before=G.led.run;const g=vc.applySchedule(...a);return JSON.stringify({prev:{runs:f.runs===undefined?null:f.runs,run:f.run===undefined?null:f.run},kind:g.kind,moved:G.led.run-before,led:G.led.run,runs:vc.runsOf(G.prod)})}",args)
    a1=json.loads(act([2,5,5,20,0]));a2=json.loads(act([0,3,3,20,12]));a3=json.loads(act([1,6,6,21,0]));a4=json.loads(act([1,4,4,0,0]))
    chk=lambda a,run:a['prev']['runs']==run//S_RUN and a['prev']['run']==run and abs(a['moved']-run)<1e-9 and abs(a['led']-S_RUN*a['runs'])<1e-9
    report('the whole plan is charged when the season starts (1000 x 22 runs counted from the plan), and after that a run added costs 1000, a quantity-only change costs no setup, and a run removed saves 1000 (both models removed at one supplier in a month, 2000); the preview says the same as is charged, and the ledger always equals 1000 x the runs in the plan',
      ok1 and chk(a1,S_RUN) and chk(a2,0) and chk(a3,-S_RUN) and chk(a4,-2*S_RUN) and a2['kind']=='change',f"start {st['led']['run']} for {r0} runs; add {a1['moved']}, requantity {a2['moved']}, remove {a3['moved']}, remove {a4['moved']}")
    pg.close()
    # ---- 4. the year, on against off
    ons=[];offs=[]
    for seed in ('bt-7','bt-11','bt-23'):
        for batch,store in ((True,ons),(False,offs)):
            pg=fresh();s=json.loads(pg.evaluate(SETUP,{'seed':seed,'track':'analyst','batch':batch,'plan':PLAN}));pg.evaluate(STEP);f=json.loads(pg.evaluate(FIN));f['runs']=runs_of(f['prod']);store.append(f);pg.close()
    ok=True;det=[]
    for o,f in zip(ons,offs):
        R,Q=o['R'],f['R'];same=all(abs(R[k]-Q[k])<1e-6 for k in ('rev','cogs','sold','dem','leftTot','recTot','lostMargin','over','hold','prem','perfect','fees','research'))
        diff=abs((Q['profit']-R['profit'])-S_RUN*o['runs'])<1e-6 and abs((R['setup']-Q['setup'])-S_RUN*o['runs'])<1e-6 and abs(R['run']-S_RUN*o['runs'])<1e-6
        ident=abs(R['profit']-(R['perfect']-R['lostMargin']-R['over']-R['hold']-R['prem']-R['setup']-R['fees']-R['research']))<1e-6
        ok=ok and same and diff and ident and o['runs']==22
        if not(same and diff and ident):det.append((R['profit'],Q['profit'],o['runs']))
    report('over three worlds the only difference from the same plan with the setting off is the setup cost (same sales, revenue, goods cost, lost margin, leftovers); profit falls by exactly 1000 x 22 runs; the year\'s setup figure is the sign-up fees plus the run costs; the profit identity holds',ok,det[:1] or f"profit {ons[0]['R']['profit']:.1f} vs {offs[0]['R']['profit']:.1f}")
    report('a replay of the plan equals the year\'s profit, with the setting on',all(abs(o['replay']-o['R']['profit'])<1e-6 for o in ons),[round(o['replay']-o['R']['profit'],6) for o in ons])
    # ---- 5. the evaluators and the builders
    pg=fresh();pg.evaluate(SETUP,{'seed':SEED,'track':'analyst','batch':True,'plan':PLAN})
    ev=pg.evaluate("()=>{const vc=window.__vc,G=vc.G();const on=vc.evalFuture(G.prod,300).mean;G.cfg.batch=false;const off=vc.evalFuture(G.prod,300).mean;G.cfg.batch=true;return {on,off,runs:vc.runsOf(G.prod)}}")
    report('the Planner\'s expected profit for a plan is lower with the setting on by exactly the run cost (1000 x 22 runs), on the same random draws',abs((ev['off']-ev['on'])-S_RUN*ev['runs'])<1e-6,f"{ev['off']-ev['on']:.6f} vs {S_RUN*ev['runs']}")
    sched=pg.evaluate("()=>{const vc=window.__vc;const o=vc.optimizeSched([0,1],150);return o.prod}")
    illegal=[(i,t) for i,pp in enumerate(sched) for t in range(12) if tuple(legal(i,pp['C'][t],pp['T'][t],True))!=(pp['C'][t],pp['T'][t])]
    report('the Planner\'s schedule builder gives only legal schedules with the setting on (each supplier-month within capacity less the setups)',not illegal and sum(1 for pp in sched for k in ('C','T') for x in pp[k] if x>0)>0,illegal[:2])
    sp=pg.evaluate("""()=>{const vc=window.__vc,G=vc.G(),S0=vc.RUN.S;vc.RUN.S=1000;const on=vc.optimizeSched([0,1],300);G.cfg.batch=false;const off=vc.optimizeSched([0,1],300);G.cfg.batch=true;
      const r={cyc:on.cyc,onRuns:vc.runsOf(on.prod),offRuns:vc.runsOf(off.prod),gain:vc.evalFuture(on.prod,600).mean-vc.evalFuture(off.prod,600).mean,prod:on.prod,offHasCyc:off.cyc!==undefined};vc.RUN.S=S0;return r}""")
    T0=[0,1,2,3];HI=[4,6,7,8];gaps=[]
    for i,c in enumerate(sp['cyc']):
        for t in range(12):
            if sp['prod'][i]['C'][t]+sp['prod'][i]['T'][t]>0:
                start=T0[i] if t>=T0[i] else 0
                if (t-start)%c!=0 or t>HI[i]:gaps.append((i,t,c))
    ill3=[(i,t) for i,pp in enumerate(sp['prod']) for t in range(12) if tuple(legal(i,pp['C'][t],pp['T'][t],True))!=(pp['C'][t],pp['T'][t])]
    report('at the default setup cost (1000) the Planner suggests producing every second or third month at some supplier: fewer runs than the schedule it would build without the spacing choice (the setting off) and a higher expected profit (by more than 1000, $1M), still legal, with runs only where the spacing says; with the setting off it has no spacing at all',
      any(c>1 for c in sp['cyc']) and sp['onRuns']<sp['offRuns'] and sp['gain']>1000 and not gaps and not ill3 and not sp['offHasCyc'],f"spacing {sp['cyc']}, runs {sp['onRuns']} against {sp['offRuns']}, gain {sp['gain']:.0f}")
    hs=pg.evaluate("()=>{const vc=window.__vc,h=vc.hindsightSearch();return {prod:h.prod,profit:h.profit,re:vc.replayProfit(h.prod,vc.baseAct())}}")
    ill2=[(i,t) for i,pp in enumerate(hs['prod']) for t in range(12) if tuple(legal(i,pp['C'][t],pp['T'][t],True))!=(pp['C'][t],pp['T'][t])]
    report('the hindsight search gives only legal schedules with the setting on, and its profit equals a replay of its schedule (so it already counts the run costs)',not ill2 and abs(hs['profit']-hs['re'])<1e-6,ill2[:2])
    pg.close()
    # ---- 6. codes
    pg=fresh()
    cd=pg.evaluate("""()=>{const vc=window.__vc,out={};const c=[['a',false,false],['b',false,true],['c',true,false],['d',true,true]].map(([n,q,bt])=>{const code=vc.challengeCode('analyst','world77',true,false,2,q,bt),d=vc.decodeChallenge(code);return [n,code,d.ok,!!d.queue,!!d.batch]});
      const s={track:'analyst',world:'world77',events:true,fire:false,help:2,queue:true,batch:true,years:2,profit:1234,capture:0.5,stars:3.5,tier:2},rc=vc.resultCode(s,'Ann'),pr=vc.parseResultCode(rc);return {c,rc,ok:pr.ok,chk:pr.checkOk,q:!!pr.queue,b:!!pr.batch}}""")
    ends={n:code.split('.')[2] for n,code,*_ in cd['c']}
    okc=ends=={'a':'E1F0H2','b':'E1F0H2B1','c':'E1F0H2Q1','d':'E1F0H2Q1B1'} and all(ok for _,_,ok,_,_ in cd['c']) and [(q,bt) for *_,q,bt in cd['c']]==[(False,False),(False,True),(True,False),(True,True)] and cd['ok'] and cd['chk'] and cd['q'] and cd['b']
    report('challenge and result codes carry the setting as a B1 ending (after Q1 when both are on), round trip, pass their checks, and codes without it are exactly what they were',okc,ends)
    code=pg.evaluate("()=>window.__vc.challengeCode('analyst','pasteme',true,false,2,false,true)")
    pg.evaluate("(c)=>{document.getElementById('chal').value=c;document.getElementById('chalGo').click()}",code);pg.wait_for_timeout(300)
    pa=pg.evaluate("()=>({b:document.getElementById('cfgBatch').checked,q:document.getElementById('cfgQueue').checked,seed:document.getElementById('cfgSeed').value})")
    report('pasting a challenge code with B1 on the start screen ticks the setting (and not the other one) and fills in the world',pa=={'b':True,'q':False,'seed':'pasteme'},pa)
    pg.close()
    # ---- 7. screens
    pg=fresh();pg.evaluate(SETUP,{'seed':SEED,'track':'analyst','batch':True,'plan':PLAN});pg.evaluate("()=>selectTab&&0");pg.wait_for_timeout(200)
    cap=pg.evaluate("()=>document.getElementById('pcap0')?document.getElementById('pcap0').textContent:''")
    pg.evaluate(STEP);F=json.loads(pg.evaluate(FIN));pg.wait_for_timeout(300)
    bl=pg.evaluate("()=>document.body.innerText")
    pg.close()
    pg=fresh();pg.evaluate(SETUP,{'seed':SEED,'track':'analyst','batch':False,'plan':PLAN});pg.evaluate(STEP);pg.evaluate(FIN);pg.wait_for_timeout(300)
    bl0=pg.evaluate("()=>document.body.innerText");cap0=pg.evaluate("()=>document.getElementById('pcap0')?document.getElementById('pcap0').textContent:''");pg.close()
    report('the Production room\'s capacity line says each run uses 3k for setup (only with the setting on), and the board\'s fees line is named Sign-up, change and setup costs (only with it on)',
      'each run uses 3k for setup' in cap and 'each run uses' not in cap0 and 'Sign-up, change and setup costs' in bl and 'Sign-up and change fees' in bl0 and 'setup fees' not in bl0,f'{cap!r} / {cap0!r}')
    pg=fresh();s=json.loads(pg.evaluate(SETUP,{'seed':'bt-31','track':'director','batch':True,'plan':PLAN}));pg.evaluate(STEP);dd=json.loads(pg.evaluate(FIN))
    report('a Director Track year with the setting on runs to the board with the run cost in the year\'s figures and a replay equal to the profit',dd['R']['run'] is not None and abs(dd['R']['run']-S_RUN*runs_of(dd['prod']))<1e-6 and abs(dd['replay']-dd['R']['profit'])<1e-6,f"run {dd['R']['run']}, replay gap {dd['replay']-dd['R']['profit']:.6f}")
    pg.close();b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
