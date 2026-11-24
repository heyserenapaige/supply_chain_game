"""Unchanged results: the same varied four-year games are played on the page being tested and on an earlier baseline game. Every result and every month of history must match.
    python3 test_baseline.py A   (60 Analyst games)      python3 test_baseline.py D   (20 Director games, events and every lever)"""
import json,sys,os
from playwright.sync_api import sync_playwright
from common import *
PLAY=r"""({seed,track,i})=>{const vc=window.__vc;vc.newGame({events:true,help:i%3,seed,track,fire:false});const out=[];
 for(let y=0;y<4;y++){const G=vc.G();G.opts=[[0,2],[0,1],[1,3],[2,3],[0,4]][(i+y)%5];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();
  const f=0.8+0.05*((i+y)%9);G.fc={C:G.cons.C*f,T:G.cons.T*f};document.getElementById('lockF').click();
  const sup=[0.7,0.9,1.0,1.15,1.35,1.6,0.8,1.25][(i+y)%8];
  vc.applySchedule(0,0,3+((i+y)%2),Math.round(G.fc.C*0.7*sup),Math.round(G.fc.T*0.3*sup));vc.applySchedule(1,1,6,Math.round(G.fc.C*0.3*sup),Math.round(G.fc.T*0.5*sup));
  while(vc.G().m<12){const pd=vc.pendingDecision();if(pd)vc.chooseEvent(vc.eventOptions(pd.type)[0].opt);
   if(track==='director'&&vc.G().act){const g=vc.G();if(g.clock&&g.m===3&&y===0)vc.applySchedule(1,4,6,22,9);if(g.clock&&g.m===4)vc.doExpedite(0,'T',1,3);if(g.clock&&g.m===5){vc.doSale('C',0.1);vc.doSpot(2,0);}}
   vc.stepMonth();}
  const left=[+vc.G().inv.C.toFixed(6),+vc.G().inv.T.toFixed(6)];vc.closeYear();const R=vc.G().results[y];
  out.push([R.profit,R.perfect,R.upl,R.lostMargin,R.over,R.hold,R.prem,R.setup,R.fees,R.rev,R.cogs,R.sold,R.dem,R.leftTot,R.recTot,R.fill,R.ratio,R.stars.join(''),R.votes,R.bestFixed&&R.bestFixed.profit,left,JSON.stringify(vc.G().hist.map(h=>[h.rec,h.sold,h.inv,h.dem,h.lost]))]);
  if(y<3){vc.G().phase='board';vc.G().y++;vc.startYear();vc.render();}}
 return JSON.stringify(out);}"""
def run(url,games):
    res={}
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_page();pg.goto(url);pg.wait_for_timeout(500)
        for i,(seed,track) in enumerate(games):res[seed]=pg.evaluate(PLAY,{'seed':seed,'track':track,'i':i})
        b.close()
    return res
if not os.path.exists(BASELINE_FILE):
    print('SKIPPED: the earlier baseline game was not found at '+BASELINE_FILE+'. Put Volt_Cycles_Practice_Sim.html next to this folder, or set GF_BASELINE to its path.');sys.exit(0)
part=(sys.argv[1] if len(sys.argv)>1 else 'A').upper()
games=[(f'ab{i}','analyst') for i in range(60)] if part=='A' else [(f'ad{i}','director') for i in range(20)]
# On 23 November 2026 the three air fees were raised (EXP_FEE 150 to 190, EXP_FEE2 230 to 270, AIR_FEE 150 to 190) on purpose, because the freight rates behind them were out of date.
# Director games that fly bikes in would differ for that reason alone, so the frozen game is compared with exactly those three constants updated and nothing else.
FEE_CHANGES={'EXP_FEE:150,EXP_FEE2:230,':'EXP_FEE:190,EXP_FEE2:270,','AIR_FEE:150,':'AIR_FEE:190,'}
def baseline_with_new_fees():
    import tempfile
    text=open(BASELINE_FILE,encoding='utf-8').read()
    for old,new in FEE_CHANGES.items():
        assert text.count(old)==1,'the frozen game does not hold the expected fee constant: '+old
        text=text.replace(old,new)
    path=os.path.join(tempfile.gettempdir(),'gf_baseline_new_fees.html');open(path,'w',encoding='utf-8').write(text);return 'file://'+path
a=run(baseline_with_new_fees(),games);b=run(PREVIEW,games)
same=sum(1 for k in a if a[k]==b[k]);leftover=sum(1 for k in a if any(sum(r[20])>0.05 for r in json.loads(a[k])))
report(f'{len(games)} four-year {"Analyst" if part=="A" else "Director (events, every lever)"} games match the baseline in every result and month',same==len(games),f'identical {same}/{len(games)}; {leftover} of them ended a year with bikes left over (the default dump path)')
finish()
