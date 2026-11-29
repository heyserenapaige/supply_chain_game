#!/usr/bin/env python3
"""The golden record's scenarios, the runner that plays them, and the comparison (Package C, R46, chunk R1: the safety net for the product registry).

WHY.  The product registry (chunks R2 and R3) rewrites code that names the two bikes in hundreds of places, and the rule is that nothing a player can see may change. The Analyst and Director baseline tests compare
80 four-year games with the last Volt Cycles release, but only with every opt-in setting off and only the results, not the screens. The golden record widens that: scripted games on both tracks, with the waiting line, the setup
cost per run, the buyback and the revenue share switched on, with spot buys, closeouts, returns, contracts and the Planner, are played on the build and what comes out is saved. Whenever the code changes, `test_golden.py`
plays the same games again and reports every difference.
WHAT IS RECORDED for each scenario: the complete result record of every year (every number the game keeps, with its full precision), the text of the Design, Forecast, Production, Board and final screens (with every card
opened so that each card's text is built), the Planner's top plans and their expected profits, and the contract advice with its predicted gains.
HOW IT IS COMPARED: numbers must agree to a relative 1e-9 (a refactor that adds in a different order may change the last bits, and nothing else), words must agree exactly, and no field may appear or disappear.
WHEN TO RE-RECORD: only when a change is meant to alter what the game does, on purpose, with the reason written in the commit. A refactor must pass the record as it is; it never re-records.
Usage:  python3 tests/golden_record.py            records tests/golden/golden_v1.json.gz from the current build
        python3 tests/golden_record.py --verify    records twice and checks the two agree (the games are deterministic)
        python3 tests/test_golden.py              plays the scenarios again and compares"""
import os,sys,json,gzip,math,tempfile
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html');GOLD=os.path.join(HERE,'golden','golden_v1.json.gz')
EXTRA="tbMake,tbMakeRs,tbMax,doReturn,tbApplyReturns,optimizeSched,schedSets,evalFuture,loadSched,hashStr,mulberry,calcDesign,"
# ---- the scenarios: each plays its factors one per year (the order sizes are scaled by the factor), and the actions it lists
def S(id,track,seed,factors,**kw):
    d=dict(id=id,track=track,seed=seed,factors=factors,help=0,events=True,fire=False,queue=False,batch=False,tb=False,tbShare=50,spot=None,contract=None,closeout=None,returns=False,planner=False,air=False);d.update(kw);return d
SCENARIOS=[
 S('a-default','analyst','gd-a1',[1.0,0.8,1.2,0.9]),
 S('a-planner','analyst','gd-a2',[1.0,1.0,1.0],help=2,planner=True),
 S('a-fired','analyst','gd-a3',[0.25,0.25,0.25,0.25],help=1,fire=True),
 S('a-queue','analyst','b1-9',[1.0,1.0,1.0],queue=True,help=1),   # a world with a port strike in years 2 and 3, so the waiting line is really used
 S('a-closeout','analyst','gd-a5',[1.3,1.0],closeout=0.4),
 S('d-default','director','gd-d1',[1.0,0.9,1.1],spot=[3,2],contract={'0':{'type':'top','tier':1},'1':{'type':'cap','R':5}},help=1),
 S('d-batch','director','gd-d2',[1.0,0.9],batch=True,spot=[3,2],help=2,planner=True),
 S('d-buyback','director','gd-d3',[1.1,1.0],tb=True,contract={'0':'bb'},returns=True),
 S('d-revshare','director','gd-d4',[1.0,1.2],tb=True,contract={'0':'rs','1':'rs'},closeout=0.3),
 S('d-everything','director','b1-9',[1.0,0.9,1.0],queue=True,batch=True,tb=True,tbShare=75,contract={'0':'bb','1':'rs'},returns=True,spot=[2,1],help=2,planner=True,air=True)]
RUN=r"""async (spec)=>{
 const vc=window.__vc,wait=ms=>new Promise(r=>setTimeout(r,ms)),out={id:spec.id,years:[],screens:{},planner:null,advice:null};
 const sj=o=>{const seen=new Set();return JSON.parse(JSON.stringify(o,(k,v)=>{if(typeof v==='function')return undefined;if(v&&typeof v==='object'){if(seen.has(v))return '[circular]';seen.add(v);if(!Array.isArray(v))return Object.keys(v).sort().reduce((a,x)=>{a[x]=v[x];return a;},{});}return v}))};
 const view=()=>document.getElementById('view'),txt=()=>view().textContent.replace(/\s+/g,' ').trim();
 const openAll=async()=>{view().querySelectorAll('details').forEach(d=>{d.open=true});await wait(350);view().querySelectorAll('details').forEach(d=>{d.open=true});await wait(150);};
 vc.newGame({events:spec.events,help:spec.help,seed:spec.seed,track:spec.track,fire:spec.fire,queue:spec.queue,batch:spec.batch,tb:spec.tb,tbShare:spec.tbShare});
 for(let y=0;y<spec.factors.length;y++){
  const G=()=>vc.G(),f=spec.factors[y];
  if(y===0){await openAll();out.screens.design=txt();}
  G().opts=[];G().D=vc.calcDesign(G().opts,G().y);document.getElementById('lockD').click();
  if(y===0){await openAll();out.screens.forecast=txt();}
  G().fc={C:G().cons.C,T:G().cons.T};document.getElementById('lockF').click();
  const sch=[[0,0,4,Math.max(1,Math.round(46*f)),Math.max(1,Math.round(24*f))],[1,0,6,Math.max(1,Math.round(30*f)),Math.max(1,Math.round(15*f))]];
  sch.forEach(a=>vc.applySchedule(...a));
  if(spec.contract&&spec.track==='director'&&y===0){for(const [i,c] of Object.entries(spec.contract)){G().act.contract[+i]=c==='bb'?vc.tbMake(+i):c==='rs'?vc.tbMakeRs(+i):JSON.parse(JSON.stringify(c));}}
  if(spec.planner&&y===0){
    const rows=[];const sets=vc.schedSets().slice(0,3);for(const set of sets){const o=vc.optimizeSched(set,200);const e=vc.evalFuture(o.prod,500);rows.push({set:set.join('+'),mean:e.mean,sd:e.sd,prod:o.prod,rate:o.rate});}
    out.planner=sj(rows);rows.sort((a,b)=>b.mean-a.mean);const top=sets.map(s=>s.join('+')).indexOf(rows[0].set);vc.loadSched(vc.optimizeSched(sets[top],200));
    if(spec.track==='director'){const r=vc.recommendContracts();out.advice=sj({opts:r.opts.map(o=>({i:o.i,type:o.type,gain:o.gain})),pick:r.rec.pick.map(x=>x?{i:x.i,type:x.type,gain:x.gain}:null),gain:r.rec.gain});}
  }
  if(y===0){await openAll();out.screens.production=txt();}
  if(spec.air&&G().act&&G().world.years[G().y].ev&&G().world.years[G().y].ev.type==='strike'&&!G().act.choice)G().act.choice={type:'strike',opt:'expedite'};   // a strike is answered with air freight on the Director Track
  let n=0;while(vc.G().m<12&&n++<40){const g=vc.G();
    if(g.m===1&&spec.spot&&spec.track==='director'&&y===0){out.spotResult=sj(vc.doSpot(spec.spot[0],spec.spot[1]));}
    if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={C:null,T:null,ok:false});
      if(spec.closeout&&y===0){out.closeResult=sj([vc.doCloseout('C',spec.closeout),vc.doCloseout('T',spec.closeout)]);}
      if(spec.returns&&spec.tb&&g.act&&g.act.contract.some(c=>c&&c.type==='bb')){['C','T'].forEach(k=>vc.doReturn(k,vc.tbMax(k)));vc.tbApplyReturns();}
      lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};}
    vc.stepMonth();}
  vc.closeYear();vc.G().phase='board';vc.render();
  if(y===0){await openAll();out.screens.board=txt();}
  out.years.push(sj(vc.G().results[vc.G().results.length-1]));
  const R=vc.G().results[vc.G().results.length-1];
  if(y===spec.factors.length-1||R.fired||vc.G().y===3){vc.finishGame();await wait(300);await openAll();out.screens.final=txt();out.finalPhase=vc.G().phase;break;}   // every scenario ends on the real final screen, even one that stops early
  document.getElementById('nxt').click();await wait(250);
 }
 return out}"""
def run_scenario(spec,game=GAME):
    """Plays one scenario in a fresh browser and returns what it recorded."""
    from playwright.sync_api import sync_playwright
    h=open(game,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
    path=os.path.join(tempfile.gettempdir(),'gf_golden_%s_%d.html'%(spec['id'],os.getpid()));open(path,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={"+EXTRA+"flowCalc,"))
    with sync_playwright() as p:
        b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto('file://'+path);pg.wait_for_timeout(300)
        out=pg.evaluate(RUN,spec);b.close()
    os.remove(path);out['errors']=errs;return out
def load_gold():
    return json.load(gzip.open(GOLD,'rt',encoding='utf-8'))
def compare(exp,got,path='',diffs=None,tol=1e-9):
    """Appends (path, expected, got) for every difference: numbers beyond the tolerance, different words, missing or extra fields, lists of different lengths."""
    if diffs is None:diffs=[]
    if isinstance(exp,bool) or isinstance(got,bool) or exp is None or got is None:
        if exp!=got:diffs.append((path,exp,got))
    elif isinstance(exp,(int,float)) and isinstance(got,(int,float)):
        if abs(exp-got)>tol*max(1.0,abs(exp),abs(got)):diffs.append((path,exp,got))
    elif isinstance(exp,dict) and isinstance(got,dict):
        for k in sorted(set(exp)|set(got)):
            if k not in exp:diffs.append((path+'/'+k,'<absent>',got[k] if not isinstance(got[k],(dict,list)) else '<present>'))
            elif k not in got:diffs.append((path+'/'+k,exp[k] if not isinstance(exp[k],(dict,list)) else '<present>','<absent>'))
            else:compare(exp[k],got[k],path+'/'+k,diffs,tol)
    elif isinstance(exp,list) and isinstance(got,list):
        if len(exp)!=len(got):diffs.append((path+'[len]',len(exp),len(got)))
        for i,(a,b) in enumerate(zip(exp,got)):compare(a,b,f'{path}[{i}]',diffs,tol)
    elif type(exp)!=type(got) or exp!=got:diffs.append((path,exp,got))
    return diffs
def text_diff(a,b):
    """For two long strings: where they first differ, with a little context."""
    i=0
    while i<min(len(a),len(b)) and a[i]==b[i]:i+=1
    return f"first difference at character {i}: expected ...{a[max(0,i-40):i+60]!r} got ...{b[max(0,i-40):i+60]!r}"
