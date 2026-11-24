#!/usr/bin/env python3
"""The air fees (Director Track): EXP_FEE (arrive one month early), EXP_FEE2 (two months early) and AIR_FEE (the strike air-freight response).

They were raised on 23 November 2026, from 150 / 230 / 150 to 190 / 270 / 190 dollars a bike, because the freight rates behind them were out of date
(the old figure rested on a January 2024 air rate). test_baseline.py cannot show that the new fees are charged: its scripted Director games never fly a bike in (its expedite call
asks for three months saved, which is not allowed). This test plays one Director game that really does, on three versions of the game:
  A  the frozen November 20 game, unchanged;   B  the frozen game with only the three fee constants updated;   C  the game being tested.
It checks that (1) the constants are 190, 270 and 190; (2) C equals B exactly (profit, premiums and every other figure), so the fee change is the only thing that differs;
(3) A and C differ by exactly (new fee - old fee) x the bikes flown in, worked out here from the quantities the game reports (expedited bikes by one month, plus the air-freight allowance of 8 thousand);
(4) an expedite costs quantity x 190 per month saved in C and x 150 in A;   (5) the premium paid moves by the same amount as the profit.
Run:  python3 tests/test_fees.py   (needs Python 3, Playwright and the frozen game next to the source folder; about a minute)"""
import json,sys,os,tempfile
from playwright.sync_api import sync_playwright
from common import *
OLD={'EXP_FEE':150,'EXP_FEE2':230,'AIR_FEE':150};NEW={'EXP_FEE':190,'EXP_FEE2':270,'AIR_FEE':190}
results=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
if not os.path.exists(BASELINE_FILE):
    print('SKIPPED: the earlier baseline game was not found at '+BASELINE_FILE);sys.exit(0)
def frozen_with_new_fees():
    text=open(BASELINE_FILE,encoding='utf-8').read()
    for old,new in (('EXP_FEE:150,EXP_FEE2:230,','EXP_FEE:190,EXP_FEE2:270,'),('AIR_FEE:150,','AIR_FEE:190,')):
        assert text.count(old)==1,old;text=text.replace(old,new)
    path=os.path.join(tempfile.gettempdir(),'gf_fees_frozen_new.html');open(path,'w',encoding='utf-8').write(text);return 'file://'+path
# A world with a port strike in Year 2 (May). Year 1 is played plainly; in Year 2 the strike is answered with air freight and one batch is expedited a month early.
PLAY=r"""({seed})=>{const vc=window.__vc;vc.newGame({events:true,help:2,seed,track:'director',fire:false});let out=null;
 for(let y=0;y<2;y++){const G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
  vc.applySchedule(0,0,4,38,12);vc.applySchedule(1,0,6,28,14);let exp=null,strike=null,n=0;
  while(vc.G().m<12&&n++<40){const g=vc.G(),pd=vc.pendingDecision();
   if(pd){strike=pd.type==='strike';vc.chooseEvent(pd.type==='strike'?'expedite':vc.eventOptions(pd.type)[0].opt);}
   if(y===1&&g.clock&&g.m===4&&!exp)exp=vc.doExpedite(0,'C',3,1);
   vc.stepMonth();}
  const R0=vc.closeYear&&null;vc.closeYear();const R=vc.G().results[y];
  if(y===1)out={profit:R.profit,prem:R.prem,fees:R.fees,rev:R.rev,cogs:R.cogs,sold:R.sold,left:R.leftTot,exp:exp?{ok:exp.ok,qty:exp.qty,cost:exp.cost,why:exp.why||null}:null,strike,
    fees:{EXP_FEE:DRfees().EXP_FEE,EXP_FEE2:DRfees().EXP_FEE2,AIR_FEE:DRfees().AIR_FEE},all:[R.profit,R.perfect,R.upl,R.lostMargin,R.over,R.hold,R.prem,R.setup,R.fees,R.rev,R.cogs,R.sold,R.dem,R.leftTot,R.recTot,R.fill,R.ratio,R.votes]};
  if(y<1){vc.G().phase='board';vc.G().y++;vc.startYear();vc.render();}}
 return JSON.stringify(out);
 function DRfees(){try{return {EXP_FEE:DR.EXP_FEE,EXP_FEE2:DR.EXP_FEE2,AIR_FEE:DR.AIR_FEE}}catch(e){return {}}}}"""
def play(url):
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:150]));pg.goto(url);pg.wait_for_timeout(500)
        r=json.loads(pg.evaluate(PLAY,{'seed':'b1-9'}));b.close();return r,errs
A,ea=play(BASELINE);B,eb=play(frozen_with_new_fees());C,ec=play(PREVIEW)
report('the three fee constants in the game are 190, 270 and 190 dollars a bike',C['fees']==NEW,f"{C['fees']} (before: {A['fees']})")
report('the test game really flies bikes: the strike is met with air freight and a batch is expedited a month early, on all three versions',
  bool(A['strike'] and B['strike'] and C['strike'] and all(x['exp'] and x['exp']['ok'] and x['exp']['qty']>0 for x in (A,B,C))),f"expedite {A['exp']} / {C['exp']}")
report('the game being tested equals the frozen game with only the fee constants updated, in profit, premiums, revenue, goods cost, sales, leftovers and every other figure of the year',C['all']==B['all'],f"profit {C['profit']:.3f} vs {B['profit']:.3f}")
q=C['exp']['qty'];air=8.0   # thousand bikes: one expedite by one month, and the air-freight allowance (92 thousand bikes were due in the strike month, more than the allowance)
want=(NEW['AIR_FEE']-OLD['AIR_FEE'])*air+(NEW['EXP_FEE']-OLD['EXP_FEE'])*q    # dollars a bike x thousand bikes = $ thousand
got=A['profit']-C['profit'];gotp=C['prem']-A['prem']
report('the profit falls by exactly the fee increase times the bikes flown in (40 dollars a bike on the expedited batch and on the 8 thousand air-freighted), and the premium paid rises by the same amount',abs(got-want)<1e-6 and abs(gotp-want)<1e-6,f"expedited {q}k, air {air}k: expected {want:.3f}, profit moved {got:.3f}, premiums moved {gotp:.3f} ($ thousand)")
report('an expedite of one month costs quantity x 190 in the game being tested and quantity x 150 in the frozen game',abs(C['exp']['cost']-q*190)<1e-9 and abs(A['exp']['cost']-A['exp']['qty']*150)<1e-9 and A['exp']['qty']==C['exp']['qty'],f"{C['exp']['cost']} vs {A['exp']['cost']} for {q}k")
report('no page errors',not (ea or eb or ec),(ea+eb+ec)[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'))
sys.exit(0 if all(results) else 1)
