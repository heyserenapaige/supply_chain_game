"""The season-end stop: it stops in both tracks, a closeout is played, the money works out exactly, and nothing else moves."""
from playwright.sync_api import sync_playwright
from common import *
FINISH=r"""({cC,cT})=>{const vc=window.__vc;while(vc.G().m<9)vc.stepMonth();const G=vc.G(),OFF=vc.OFF,q={C:G.inv.C,T:G.inv.T},ch={C:cC,T:cT};let promised=0;
 ['C','T'].forEach(k=>{if(q[k]>0&&ch[k]){const pl=vc.closeoutPlan(k,q[k],ch[k],G.D);promised+=pl.total-(vc.clearRev(k,q[k],G.D)-G.D[k].h*q[k]*OFF.months);}});
 ['C','T'].forEach(k=>{if(ch[k])vc.doCloseout(k,ch[k]);});while(vc.G().m<12)vc.stepMonth();vc.closeYear();const g=vc.G(),R=g.results[g.results.length-1];
 const ident=R.perfect+(R.shockAdj||0)+R.upl-R.lostMargin-R.over-R.hold-R.prem-R.setup-R.fees-(g.led.research||0)-R.promo-(R.hedge||0)-(R.contr||0)+(R.rebate||0)-R.conc-R.profit;
 return {profit:R.profit,promised,ident,left:R.leftTot,fill:R.fill,dec:(R.decisions||[]).filter(d=>d.kind==='closeout').length}}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for track in ('analyst','director'):
        pg=b.new_page(viewport={'width':1280,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
        new_game(pg,track);pg.click('#advAll');pg.wait_for_timeout(300)
        s=pg.evaluate("()=>({m:window.__vc.G().m,adv:document.querySelector('#adv').disabled,all:document.querySelector('#advAll').disabled,card:!!document.querySelector('#endOk')})")
        report(f'{track}: Run to season end stops at the end of September with the buttons locked',s['m']==9 and s['adv'] and s['all'] and s['card'],str(s))
        pg.select_option('#eoT','0.3');pg.click('#endOk');pg.wait_for_timeout(200);pg.click('#advAll');pg.wait_for_timeout(300)
        d=pg.evaluate("()=>({m:window.__vc.G().m,sold:window.__vc.G().acc.clos.T.sold})")
        report(f'{track}: after choosing 30% off the closeout months are played',d['m']==12 and d['sold']>1,f"month {d['m']}, {d['sold']:.1f}k sold")
        pg.close()
        # the money: the same year with and without a closeout
        res=[]
        for ch in ({'cC':None,'cT':None},{'cC':0.3,'cT':0.4}):
            pg=b.new_page();new_game(pg,track);res.append(pg.evaluate(FINISH,ch));pg.close()
        gain=res[1]['profit']-res[0]['profit']
        report(f'{track}: a closeout is worth exactly what the card promised (holding cost charged once)',abs(gain-res[1]['promised'])<1e-6,f"gain {gain/1000:.4f}M vs promised {res[1]['promised']/1000:.4f}M")
        report(f'{track}: the profit identity still balances, season figures do not move, the board gives a verdict',abs(res[1]['ident'])<1e-6 and abs(res[0]['left']-res[1]['left'])<1e-9 and abs(res[0]['fill']-res[1]['fill'])<1e-12 and res[1]['dec']==2,f"identity gap {res[1]['ident']:.2e}")
        report(f'{track}: no page errors',not errs,str(errs[:2]))
    b.close()
finish()
