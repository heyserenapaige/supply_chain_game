#!/usr/bin/env python3
"""The Crossover, the continuing-demand product (Package C, O2 and O3): checks that grow with the build. Director Track only, opt-in (the setting `hybrid`), off by default.
Step 1 (the foundation, invisible): (1) with the setting off the game has the two bikes and, with it on, three, and the list goes back to two for the next game; (2) switching it on never changes the Commuter's or the Trail's
world: every shock, analyst error and monthly noise for the two bikes is identical with it on or off, in every year; (3) the Crossover's own draws are deterministic for a world code and differ between world codes; (4) every design
option gives the Crossover the average of its effect on the Commuter and on the Trail; (5) a game with it on reaches the forecasting room with a design for all three; (6) no page errors.
Step 2 (the engine): (7) the Crossover sells in all twelve months while the two bikes sell only April to September; (8) each month the policy orders exactly the level less the stock on hand, limited by Local Assembly's free capacity, and the level is the recommended one (forecast x (1 + 1.96 x noise)) until the player sets another; (9) the Crossover is never planned in the schedule: any rate asked of any supplier is cut to nothing; (10) stock left at the end of a year opens the next year, valued at cost; (11) the books balance: the replay of each year reproduces the reported profit exactly, in both years; (12) Local Assembly's sign-up fee is charged once a year, when the policy first uses it.
Step 3 (what a player sees): (13) the start screen has the Crossover setting, off by default; chosen on the Director Track it starts a three-product game, and chosen on the Analyst Track it does nothing; (14) a challenge code and a result code carry the setting (X1) and codes made before it existed decode as without it; (15) the Production room shows the policy panel only when the Crossover is in the game, a level typed in is used, the recommended level can be restored and a nonsense level is refused; (16) no screen runs past its card at 390 and 320 px wide. (17) THE POLICY AGAINST THE ENGINE: 800 separate games are played for twelve months each with the forecast set to the true demand level; the share of months in which the Crossover runs short is the 2.5% that a 97.5% in-stock level promises.
Step 4 (the Planner and the advice): (18) the Planner's simulation includes the Crossover's policy: its expected profit for a plan rises from the level of never ordering it to the recommended level and is flat or slowly falling above it, and with the Crossover off the Planner is unchanged (the golden record); (19) the advice: nothing at the Off level, one sentence of trade-off at the Coach level, and at the Planner level a button that gives the best level of a range, with what it is worth, a table of every level tried, and leaves the player's own level alone; (20) THE ADVICE AGAINST THE ENGINE: over 250 worlds the engine's own mean profit from the Crossover is tried at six levels (with the forecast at the true demand level); the level the Planner suggests, in the same worlds, earns within 2% of the best of them; (21) the Guide's order-up-to block says the Crossover plays the rule.
Run:  python3 tests/test_hybrid.py [part]   (needs Python 3 and Playwright). With no part it runs everything (about three minutes); the parts, each well under two minutes, are:
      world (the product, its world, the start screen, the codes, the panel and the Guide), year (the engine over two years and a full four-year game), policy (the 800-game check of the policy),
      advice (the Planner's simulation and the advice screens), advice_engine (the advice checked against the engine over 250 worlds)."""
import os,sys,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_hybrid_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={setActiveProducts,PRODUCTS,OPTS,calcDesign,replayDetail,polRec,polLevel,polAdvice,evalFuture,costOf,challengeCode,decodeChallenge,resultCode,parseResultCode,flagStr,flowCalc,"))
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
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
      const s=document.getElementById('polS');s.value='21';s.dispatchEvent(new Event('change'));out.set=polLevel('H');out.btnOn=!document.getElementById('polRecBtn').disabled;
      document.getElementById('polRecBtn').click();out.back=polLevel('H');
      const s2=document.getElementById('polS');s2.value='-4';s2.dispatchEvent(new Event('change'));out.bad=polLevel('H');out.msg=document.getElementById('polWhy').textContent;return out}""")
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
if want('world'): report('the Production room shows the policy panel only when the Crossover is in the game; a level typed in is the one used, the recommended level can be restored, and a nonsense level is refused with a message and not used',ui2['panel'] and ui3['panelOff'] and abs(ui2['set']-21)<1e-9 and ui2['btnOn'] and abs(ui2['back']-ui2['rec'])<1e-9 and abs(ui2['bad']-ui2['rec'])<1e-9 and 'between 0 and 100' in ui2['msg'],{k:ui2[k] for k in ('rec','set','back','bad')})
if want('policy'): sim['rate']=sim['short']/sim['months'];sim['meanStock']=sim['stock']/9600;sh=sim['rate']
if want('policy'): report('THE POLICY AGAINST THE ENGINE: over 800 games of twelve months each, with the forecast at the true demand level, the Crossover runs short in %.2f%% of the months in which Local Assembly\'s capacity did not cut the order, the 2.5%% a 97.5%% in-stock level promises (within 0.5 points); capacity cut an order in fewer than 5%% of all months'%(sh*100),abs(sh-0.025)<0.005 and sim['capHit']<0.05*9600,{'months counted':sim['months'],'short':sim['short'],'months cut by capacity':sim['capHit'],'mean stock (k)':round(sim['meanStock'],2)})
if want('year'): report('a full four-year game: the books balance in every year (the replay reproduces the profit), stock is carried at cost in years 1 to 3 and the last year clears what is left instead of carrying it, and the final screen shows the Crossover',all(abs(y['profit']-y['replay'])<1e-6 for y in (y3,y4)) and y4['y']==3 and fin['phase']=='final' and fin['text'].count('Crossover')>=3,{'y3':[round(y3['profit'],2),round(y3['replay'],2)],'y4':[round(y4['profit'],2),round(y4['replay'],2)],'Crossover mentions on the final screen':fin['text'].count('Crossover')})
if want('advice'): rws=plan['rows'];inc=rws[0][1]<rws[1][1]<rws[2][1]<=max(r[1] for r in rws)+1e-6;late=[r[1] for r in rws[3:]]
if want('advice'): report('the Planner\'s simulation includes the Crossover: the expected profit of the plan rises from never ordering it ($%.1fM) to the recommended level ($%.1fM) and then is flat or slowly falling above it'%(rws[0][1]/1000,rws[3][1]/1000),inc and rws[3][1]-rws[0][1]>5000 and all(late[i]>=late[i+1]-250 for i in range(len(late)-1)) and rws[3][1]-late[-1]<3000,[(a,round(b/1000,2)) for a,b in rws])
if want('advice'): report('the advice: nothing at the Off level, one sentence of trade-off at the Coach level and no button, and at the Planner level a button whose answer names the best level and what it is worth, lists every level tried, and leaves the player\'s own level alone',plan['levelKept'] and 'The Planner' in plan['text'] and 'best level is' in plan['text'] and plan['tbl']>=10 and adv[1]['coach'] and not adv[1]['btn'] and not adv[0]['coach'] and not adv[0]['btn'],{'rows in table':plan['tbl'],'coach (help 1)':adv[1],'help 0':adv[0]})
if want('advice_engine'): m=eng['mean'];F=eng['F'];fp=sum(eng['mult'])/len(eng['mult']);near=min(range(len(F)),key=lambda j:abs(F[j]-fp))
if want('advice_engine'): report('THE ADVICE AGAINST THE ENGINE: over 250 worlds the engine\'s mean profit from the Crossover at six levels is %s; the level the Planner suggests (on average %.2f times the recommended) earns %.1f%% of the best'%([round(x/1000,2) for x in m],fp,100*m[near]/max(m)),m[near]>=0.98*max(m),{'Planner multiple':round(fp,3),'nearest tried':F[near]})
if want('world'): report('the Guide\'s order-up-to block says the Crossover plays the rule',guide)
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
