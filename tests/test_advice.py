#!/usr/bin/env python3
"""Checks for the Planner's contract advice ("Ask the Planner" in the Production room: recGen, recHTML and the Apply button in js/10-director-track-engine.js and js/21-director-track-screens.js),
which now also advises on the buyback and the revenue share when the start-screen setting is on.

checks (about a minute): (1) with the setting off the advice is as it always was: ten options (capacity and take-or-pay at each supplier), no buyback or revenue share anywhere, and it says nothing about them.
(2) With it on there are fourteen: a buyback and a revenue share for each supplier too.   (3) Asking changes nothing: your contracts and carriers are as they were afterwards and the game is not left busy.
(4) The predicted gain of a buyback and of a revenue share option is exactly what the Planner computes for the best plan with the contract against the best plan without it.   (5) The words: a recommended buyback is named with its fixed terms
(the price, the price paid today, the buyback price, the supplier's share of the extra profit) and what the prediction is net of; the same for a revenue share (the share of revenue kept, the supplier's cut).
(6) Clicking Ask and then Apply in the real screen signs exactly the contracts recommended, with the game's own terms, and loads the Planner's plan.   (7) The advice stores nothing; no page errors.
quality (about four minutes): (8) Following the advice pays off: over six worlds, playing a season with the contracts it recommends (and the Planner's best plan, returning every leftover under a buyback) earns more than playing without them in most worlds and on
average, and the advice's prediction is a little optimistic and not wildly so, as for the rest of the Planner (it is a good coach and not an oracle).
Run:  python3 tests/test_advice.py   and   python3 tests/test_advice.py quality   (needs Python 3 and Playwright)"""
import os,sys,re,tempfile,statistics as st
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
PART=sys.argv[1] if len(sys.argv)>1 else 'checks'
h=open(GAMEPATH,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_advice_test.html')
open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={recommendContracts,recHTML,schedSets,optimizeSched,evalFuture,loadSched,tbMake,tbMakeRs,tbMax,doReturn,tbApplyReturns,tbLine,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
SETUP=r"""({tb,share,seed})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed,track:'director',fire:false,tb,tbShare:share});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();return 1}"""
ADVICE=r"""({tb,share,seed})=>{const vc=window.__vc;const G0=0;(%s)({tb,share,seed});const G=vc.G(),before=JSON.stringify([G.act.contract,G.act.carrier]);const r=vc.recommendContracts();const after=JSON.stringify([G.act.contract,G.act.carrier]);const html=vc.recHTML(r);
 return {n:r.opts.length,types:[...new Set(r.opts.map(o=>o.type))].sort(),bySup:[0,1].map(i=>r.opts.filter(o=>o.i===i).length),restored:before===after,busy:G.busy,finite:r.opts.every(o=>isFinite(o.gain)),pick:r.rec.pick.map(x=>x?x.type:null),
   text:html.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' '),mention:/buyback|revenue share/i.test(html),opts:r.opts.map(o=>({i:o.i,type:o.type,gain:o.gain}))}}""" % SETUP
DIRECT=r"""({i,type})=>{const vc=window.__vc;(%s)({tb:true,share:50,seed:'ad-1'});const G=vc.G(),a=G.act;a.carrier=[0,0,0,0];
 const run=(c0,c1)=>{a.contract[0]=c0;a.contract[1]=c1;const o=vc.optimizeSched([0,1],200);return vc.evalFuture(o.prod,1000).mean};const base=run(null,null);const c=[null,null];c[i]=type==='bb'?vc.tbMake(i):vc.tbMakeRs(i);const ev=run(c[0],c[1]);
 a.contract[0]=null;a.contract[1]=null;const r=vc.recommendContracts();const o=r.opts.find(x=>x.i===i&&x.type===type);return {direct:ev-base,advice:o.gain}}""" % SETUP
FAKE=r"""({type})=>{const vc=window.__vc;(%s)({tb:true,share:50,seed:'ad-1'});const r=vc.recommendContracts();const o=r.opts.find(x=>x.i===0&&x.type===type);r.rec.pick=[o,null];const html=vc.recHTML(r).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');
 const c=type==='bb'?vc.tbMake(0):vc.tbMakeRs(0);return {html,line:vc.tbLine(0,c),share:c.share}}""" % SETUP
with sync_playwright() as p:
    b=p.chromium.launch()
    def page():
        pg=b.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(300);return pg
    if PART=='checks':
        pg=page();off=pg.evaluate(ADVICE,{'tb':False,'share':50,'seed':'ad-1'});on=pg.evaluate(ADVICE,{'tb':True,'share':50,'seed':'ad-1'})
        report('with the setting off the advice is as it always was: ten options (capacity and take-or-pay at each supplier), no buyback or revenue share anywhere, and it says nothing about them',off['n']==10 and off['types']==['cap','top'] and off['bySup']==[5,5] and not off['mention'] and set(off['pick'])<= {None,'cap','top'},{k:off[k] for k in ('n','types','bySup','pick')})
        report('with the setting on there are fourteen options: a buyback and a revenue share for each supplier as well',on['n']==14 and on['types']==['bb','cap','rs','top'] and on['bySup']==[7,7] and on['finite'],{k:on[k] for k in ('n','types','bySup')})
        report('asking changes nothing: contracts and carriers are as they were afterwards, and the game is not left busy (with the setting off or on)',off['restored'] and on['restored'] and not off['busy'] and not on['busy'],{'off':off['restored'],'on':on['restored']})
        d1=pg.evaluate(DIRECT,{'i':0,'type':'bb'});d2=pg.evaluate(DIRECT,{'i':1,'type':'rs'})
        report('the predicted gain of a buyback and of a revenue share option is exactly what the Planner computes for its best plan with the contract against its best plan without it',abs(d1['direct']-d1['advice'])<1e-6 and abs(d2['direct']-d2['advice'])<1e-6,{'bb':(round(d1['direct'],1),round(d1['advice'],1)),'rs':(round(d2['direct'],1),round(d2['advice'],1))})
        fb=pg.evaluate(FAKE,{'type':'bb'});fr=pg.evaluate(FAKE,{'type':'rs'})
        report('a recommended buyback is named with its fixed terms and what the prediction is net of, and so is a revenue share',
          'a buyback (' in fb['html'] and fb['line'] in fb['html'] and f"{fb['share']}% of the extra profit to the supplier" in fb['html'] and 'after the price rise and with leftovers returned at the stop' in fb['html']
          and 'a revenue share (' in fr['html'] and fr['line'] in fr['html'] and "after the supplier's cut of your revenue" in fr['html'] and 'of what the bikes bring in' in fr['html'],{'buyback':fb['html'][fb['html'].find('Contract: recommended'):][:260]})
        pg.close()
        # the real screen
        pg=page();pg.evaluate(SETUP,{'tb':True,'share':50,'seed':'ad-1'});pg.evaluate("()=>{window.__vc.render()}");pg.wait_for_timeout(500)
        pg.click('#recGo');pg.wait_for_selector('#recApply',timeout=30000);pg.wait_for_timeout(300)
        shown=pg.evaluate("()=>document.getElementById('recOut').textContent")
        pg.click('#recApply');pg.wait_for_timeout(600)
        res=pg.evaluate("""()=>{const G=window.__vc.G(),vc=window.__vc;return {contract:G.act.contract.map(c=>c?c.type:null),terms0:G.act.contract[0]&&G.act.contract[0].type==='bb'?JSON.stringify(G.act.contract[0])===JSON.stringify(vc.tbMake(0)):null,
          terms1:G.act.contract[1]&&G.act.contract[1].type==='bb'?JSON.stringify(G.act.contract[1])===JSON.stringify(vc.tbMake(1)):null,planned:G.prod[0].C.some(x=>x>0)||G.prod[1].C.some(x=>x>0)}}""")
        pk=pg.evaluate("()=>window.__vc.recommendContracts().rec.pick.map(x=>x?x.type:null)")
        report('clicking Ask and then Apply in the real screen signs exactly the contracts recommended, a buyback with the game\'s own fixed terms, and loads the Planner\'s plan',
          res['contract'][:2]==pk and not any(res['contract'][2:]) and 'bb' in pk and (res['terms0'] in (True,None)) and (res['terms1'] in (True,None)) and res['planned'] and 'buyback' in shown,{'signed':res['contract'],'recommended':pk})
        pg.close()
        js=open(os.path.join(SRC,'js','10-director-track-engine.js'),encoding='utf-8').read()
        seg=js[js.index('function* recGen'):js.index('function recHTML')];seg=re.sub(r'/\*.*?\*/','',seg,flags=re.S);seg=re.sub(r'//[^\n]*','',seg)
        report('the advice stores nothing',not re.findall(r'localStorage|sessionStorage|store\.set|saveGame',seg),'')
    else:
        BENCH=r"""({seed,follow})=>{const vc=window.__vc;(%s)({tb:true,share:50,seed});const G=vc.G();let picked=[null,null],pred=0;
 if(follow){const r=vc.recommendContracts();picked=r.rec.pick.map(x=>x?x.type:null);pred=r.rec.gain;r.rec.pick.forEach((pk,i)=>{if(pk)G.act.contract[i]=pk.type==='cap'?{type:'cap',R:pk.R}:pk.type==='bb'?vc.tbMake(i):pk.type==='rs'?vc.tbMakeRs(i):{type:'top',tier:pk.tier};});}
 const rows=[];for(const set of vc.schedSets()){const o=vc.optimizeSched(set,300);o.R=vc.evalFuture(o.prod,1000);rows.push(o);}rows.sort((a,b)=>b.R.mean-a.R.mean);vc.loadSched(rows[0]);
 let n=0;while(vc.G().m<12&&n++<60){const g=vc.G();if(g.m===9&&!(g.lo&&g.lo.ok)&&(g.inv.C>0||g.inv.T>0)){const lo=g.lo||(g.lo={C:null,T:null,ok:false});if(g.act.contract.some(c=>c&&c.type==='bb')){['C','T'].forEach(k=>vc.doReturn(k,vc.tbMax(k)));vc.tbApplyReturns();}lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};}
  const before=vc.G().m;vc.stepMonth();if(vc.G().m===before)break;}
 vc.closeYear();return {profit:vc.G().results[vc.G().y].profit,picked,pred}}""" % SETUP
        rows=[]
        for seed in ['bn-1','bn-2','bn-3','bn-4','bn-5','bn-6']:
            out={}
            for follow in (False,True):
                pg=page();out[follow]=pg.evaluate(BENCH,{'seed':seed,'follow':follow});pg.close()
            rows.append((seed,out[True]['profit']-out[False]['profit'],out[True]['pred'],out[True]['picked']))
        diffs=[r[1] for r in rows];gap=[r[2]-r[1] for r in rows]
        for r in rows:print(f'   {r[0]}: realized {r[1]/1000:+.1f}M, advice predicted {r[2]/1000:+.1f}M, signed {r[3]}')
        report('following the advice pays off: over six worlds, playing with the contracts it recommends earns more than without them in at least four worlds and by at least $2M on average',sum(d>0 for d in diffs)>=4 and st.mean(diffs)>=2000,f'{sum(d>0 for d in diffs)} of 6, mean {st.mean(diffs)/1000:+.1f}M')
        report('its prediction is a little optimistic and not wildly so (predicted minus realized between -$2M and +$5M on average), as for the rest of the Planner: a good coach and not an oracle',-2000<=st.mean(gap)<=5000 and min(diffs)<st.mean(diffs),f'{st.mean(gap)/1000:+.1f}M, worst world {min(diffs)/1000:+.1f}M')
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
