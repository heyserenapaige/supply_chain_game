#!/usr/bin/env python3
"""Checks for the revenue-share contract (Package C, R32, chunk C3b), under the same start-screen setting and slider as the buyback (js/10b-buyback.js).

(1) The offered terms are right, checked against an independent numerical model (tests/chain_model.py, no closed forms): at the offered price (much lower than today's) and the share of revenue the retailer keeps, the retailer's own
best order equals the chain's best order, and the supplier's expected profit equals its plain-price profit plus exactly its chosen share of the extra profit, for both suppliers, both bikes and shares of 50, 75 and 90 percent.
(2) The supplier's cut is booked exactly: the amount the game charges equals, recomputed here from the year's raw sales revenue, leftover revenue and what each supplier delivered, the sum of (1 - share kept) times the supplier's fraction of
that bike times (sales plus leftover revenue); and the year's profit equals the profit of the same game without the setting, plus the price cut, less that amount.
(3) The year reconciles: the profit identity holds, the replay equals the profit, the Worth card agrees with the Board room (with a closeout too, where the supplier also takes its cut of the extra revenue), and the Board's verdict on a single contract equals
the profit with it less the profit of the same game without the setting.   (4) With a buyback at one supplier and a revenue share at the other, the books still reconcile, and the revenue-share supplier takes no cut of the money the buyback supplier paid for returned bikes.
(5) The supplier's-side panel counts it: its effect is the price cut plus its cut of the revenue.   (6) The Contracts card offers it only with the setting on, signs the terms and says what they are.   (7) The module stores nothing.   (8) No page errors.
Run:  python3 tests/test_revshare.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,re,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from chain_model import esales,best_q
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAMEPATH,encoding='utf-8').read();hook="window.__vc={flowCalc,"
assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_revshare_test.html')
open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={worthCalc,doCloseout,tbMake,tbMakeRs,tbTermsRs,tbMax,doReturn,tbApplyReturns,tbOn,replayDetail,boardDecisions,supBoardCalc,clearUnit,costOf,SUPS,OFF,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
PLAN=[[0,0,4,46,24],[1,0,6,30,15]]
PLAY=r"""({tb,share,kinds,ret,disc,seed,plan})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed,track:'director',fire:false,tb,tbShare:share});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 plan.forEach(a=>vc.applySchedule(...a));if(tb&&kinds){kinds.forEach((kd,i)=>{if(kd==='r')G.act.contract[i]=vc.tbMakeRs(i);else if(kd==='b')G.act.contract[i]=vc.tbMake(i);});}
 const terms=(G.act&&G.act.contract)?JSON.parse(JSON.stringify(G.act.contract)):null;let n=0,done=0;const out={terms};
 while(vc.G().m<12&&n++<40){const g=vc.G();if(g.m===9&&!done){done=1;out.inv9={C:g.inv.C,T:g.inv.T};const lo=g.lo||(g.lo={C:null,T:null,ok:false});if(disc){vc.doCloseout('C',disc);vc.doCloseout('T',disc);}
    if(ret){vc.doReturn('C',ret[0]);vc.doReturn('T',ret[1]);vc.tbApplyReturns();}lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};}vc.stepMonth();}
 vc.closeYear();const R=vc.G().results[vc.G().y],rd=vc.replayDetail(vc.G().prod,vc.G().act),W=vc.worthCalc(R),a=vc.G().acc;
 out.profit=R.profit;out.replay=rd.profit;out.okAll=W.ok.all;out.rs=R.rs?JSON.parse(JSON.stringify(R.rs)):null;out.recS=JSON.parse(JSON.stringify(a.recS||{}));out.rev={C:a.rev.C,T:a.rev.T};out.md={C:R.md.C,T:R.md.T};out.ret=R.ret?JSON.parse(JSON.stringify(R.ret)):null;
 out.dec=G.act?vc.boardDecisions(R).filter(d=>d.kind==='contract').map(d=>({i:d.i,ctype:d.ctype,v:d.v})):[];
 out.ident=R.perfect-R.lostMargin-R.over-R.hold-R.prem-R.setup-R.fees-R.research-(R.promo||0)-(R.hedge||0)-(R.contr||0)+(R.upl||0);
 out.sup=(G.act&&tb)?vc.supBoardCalc(R).cons.map(x=>({i:x.d.i,ctype:x.d.ctype,you:x.you,sup:x.sup,chain:x.chain})):null;out.clr={C:vc.clearUnit('C',G.D),T:vc.clearUnit('T',G.D)};return JSON.parse(JSON.stringify(out))}"""
TERMS=r"""({share})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'rs-terms',track:'director',fire:false,tb:true,tbShare:share});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 const out=[];[0,1].forEach(i=>['C','T'].forEach(k=>{const D=G.D[k],t=vc.tbTermsRs(i,k,share/100);out.push({i,k,P:D.P,w:vc.costOf(k,i),s:vc.clearUnit(k,G.D),mu:D.mu*6,cv:D.cv,t:t&&{w:t.w,dw:t.dw,phi:t.phi,E:t.E}})}));return out}"""
def numeric_check(x,share):
    P,w,s,mu,cv=x['P'],x['w'],x['s'],x['mu'],x['cv'];cs=0.8*w;sg=cv*mu;t=x['t']
    sold=lambda q:(lambda S:(S,q-S))(esales(q,mu,sg))
    chain=lambda q:(lambda S,I:P*S+s*I-cs*q)(*sold(q));qc=best_q(chain,mu,sg)
    retw=lambda q:(lambda S,I:P*S+s*I-w*q)(*sold(q));qw=best_q(retw,mu,sg);you0=retw(qw);sup0=(w-cs)*qw;E=chain(qc)-you0-sup0
    phi,wr=t['phi'],t['w']
    retr=lambda q:(lambda S,I:phi*(P*S+s*I)-wr*q)(*sold(q));qr=best_q(retr,mu,sg);S,I=sold(qr);sup=(1-phi)*(P*S+s*I)+(wr-cs)*qr
    return {'coordinated':abs(qr-qc)<0.6,'split':abs(sup-(sup0+share/100*E))<=0.004*E+3,'E':abs(E-t['E'])<=0.01*E+2,'terms':0.05<phi<0.995 and t['dw']<0 and abs(wr-phi*cs)<0.01,'q':(round(qr,1),round(qc,1)),'sup':round(sup,1),'target':round(sup0+share/100*E,1)}
def cut(g,which=None):
    """The supplier's cut recomputed from raw figures: sum over revenue-share suppliers and bikes of (1 - phi) x (its fraction of the bike) x (sales revenue + leftover revenue, leaving out the returns' money)."""
    tot=0.0;by={}
    for k in 'CT':
        den=sum(g['recS'].get(f'{i}{k}',0) for i in range(4))
        if den<=1e-9:continue
        retrev=((g['ret'] or {}).get(k) or {}).get('rev',0)
        for i,c in enumerate(g['terms'] or []):
            if c and c['type']=='rs':
                a=(1-c['t'][k]['phi'])*g['recS'].get(f'{i}{k}',0)/den*(g['rev'][k]+g['md'][k]-retrev);tot+=a;by[i]=by.get(i,0)+a
    return tot,by
with sync_playwright() as p:
    b=p.chromium.launch()
    def newpage(w=1100,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(350);return c,pg
    c,pg=newpage()
    # ---- 1. terms
    bad=[];cases=0;supBy={}
    for share in (50,75,90):
        for x in pg.evaluate(TERMS,{'share':share}):
            cases+=1
            if not x['t']:bad.append((share,x['i'],x['k'],'no terms'));continue
            r=numeric_check(x,share)
            if not(r['coordinated'] and r['split'] and r['E'] and r['terms']):bad.append((share,x['i'],x['k'],r))
            supBy.setdefault((x['i'],x['k']),[]).append(x['t']['phi'])
    report('the terms the game offers are right at 50, 75 and 90 percent for both suppliers and both bikes: the retailer\'s own best order equals the chain\'s best, the supplier earns exactly its plain-price profit plus its chosen share of the extra, the price is far below today\'s and equals the share kept times the supplier\'s cost',not bad and cases==12,bad[:1] or f'{cases} cases')
    report('a higher share for the supplier means you keep a smaller share of the revenue, at every supplier and bike',all(v[0]>v[1]>v[2] for v in supBy.values()),{k:[round(x,3) for x in v] for k,v in list(supBy.items())[:2]})
    # ---- 2 and 3. the cut and the reconciliation
    base=dict(tb=False,share=50,kinds=None,ret=None,disc=None,seed='rs-1',plan=PLAN)
    off=pg.evaluate(PLAY,base);one=pg.evaluate(PLAY,dict(base,tb=True,kinds=['r',None]));both=pg.evaluate(PLAY,dict(base,tb=True,kinds=['r','r']));clo=pg.evaluate(PLAY,dict(base,tb=True,kinds=['r','r'],disc=0.4))
    ok_cut=True;det=[]
    for g in (one,both,clo):
        tot,by=cut(g);dwr=sum(g['terms'][i]['t'][k]['dw']*g['recS'].get(f'{i}{k}',0) for i,c in enumerate(g['terms']) if c and c['type']=='rs' for k in 'CT')
        if abs(tot-g['rs']['total'])>1e-6 or any(abs(by[i]-g['rs']['by'][str(i)])>1e-6 for i in by):ok_cut=False;det.append((round(tot,2),round(g['rs']['total'],2)))
    tot1,_=cut(one);dw1=sum(one['terms'][0]['t'][k]['dw']*one['recS'].get(f'0{k}',0) for k in 'CT')
    report('the supplier\'s cut the game charges equals the independent recomputation from the year\'s raw sales revenue, leftover revenue and deliveries (one contract, two, and with a closeout), and the profit equals the profit without the setting plus the price cut less that amount',
      ok_cut and abs(one['profit']-(off['profit']-dw1-tot1))<1e-6,det or {'cut':round(tot1,2),'price cut':round(dw1,2),'profit':round(one['profit'],2),'expected':round(off['profit']-dw1-tot1,2)})
    ok_ident=all(abs(g['profit']-g['ident'])<1e-6 for g in (one,both,clo));ok_worth=all(g['okAll'] for g in (one,both,clo));ok_replay=all(abs(g['profit']-g['replay'])<1e-6 for g in (one,both))
    ver=[d for d in one['dec'] if d['i']==0][0]['v']
    report('the year reconciles: the profit identity holds, the replay equals the profit, the Worth card agrees with the Board room (also with a closeout), and the Board\'s verdict on a single contract equals the profit with it less the profit of the same game without the setting',
      ok_ident and ok_worth and ok_replay and abs(ver-(one['profit']-off['profit']))<1e-6,{'ident':ok_ident,'worth':ok_worth,'replay':ok_replay,'verdict':round(ver,2),'difference':round(one['profit']-off['profit'],2)})
    # ---- 4. a buyback at one supplier and a revenue share at the other
    mix=pg.evaluate(PLAY,dict(base,tb=True,kinds=['b','r'],ret=[20,8]));mix_cl=pg.evaluate(PLAY,dict(base,tb=True,kinds=['b','r'],ret=[20,8],disc=0.3))
    tm,bym=cut(mix);ok_mix=abs(tm-mix['rs']['total'])<1e-6 and set(mix['rs']['by'])=={'1'} and mix['ret'] is not None and abs(mix['profit']-mix['ident'])<1e-6 and mix['okAll'] and abs(mix['profit']-mix['replay'])<1e-6 and abs(mix_cl['profit']-mix_cl['ident'])<1e-6 and mix_cl['okAll']
    naive=sum((1-mix['terms'][1]['t'][k]['phi'])*mix['recS'].get(f'1{k}',0)/sum(mix['recS'].get(f'{i}{k}',0) for i in range(4))*(mix['rev'][k]+mix['md'][k]) for k in 'CT')
    report('with a buyback at one supplier and a revenue share at the other the books still reconcile (also with a closeout), and the revenue-share supplier takes no cut of the money the buyback supplier paid for returned bikes',ok_mix and naive>tm+1,{'cut':round(tm,2),'if it had taken a cut of the returns too':round(naive,2),'returned':{k:round(v['rev'],1) for k,v in (mix['ret'] or {}).items()}})
    # ---- 5. supplier's side
    def supmoney(g,i):
        m=sum(g['terms'][i]['t'][k]['dw']*g['recS'].get(f'{i}{k}',0) for k in 'CT');return m+(g['rs']['by'].get(str(i),0) if g['rs'] else 0)
    s0=[x for x in one['sup'] if x['i']==0][0];s1=[x for x in both['sup'] if x['i']==1][0];sc=[x for x in clo['sup'] if x['i']==0][0]
    report('the supplier\'s-side panel counts it: its profit effect is the price cut it gives plus its cut of the revenue (exactly the loss to you when the plan is the same), also with a closeout',
      abs(s0['sup']-supmoney(one,0))<1e-6 and abs(s0['sup']+ver)<1e-6 and abs(s1['sup']-supmoney(both,1))<1e-6 and abs(sc['sup']-supmoney(clo,0))<1e-6,{'sup':round(s0['sup'],2),'expected':round(supmoney(one,0),2)})
    c.close()
    # ---- 6. the Contracts card
    def reach(pg,tbflag,share=50):
        pg.evaluate("""({tb,share})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'rs-ui',track:'director',fire:false,tb,tbShare:share});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();vc.render()}""",{'tb':tbflag,'share':share});pg.wait_for_timeout(400)
    c,pg=newpage();reach(pg,False);off_opts=pg.evaluate("()=>[...document.querySelectorAll('#ct0 option')].map(o=>o.value)")
    reach(pg,True,75);on_opts=pg.evaluate("()=>[...document.querySelectorAll('#ct0 option')].map(o=>o.value)")
    pg.select_option('#ct0','r');pg.wait_for_timeout(300)
    ln=pg.evaluate("()=>({sel:document.getElementById('ct0').value,text:(document.querySelector('#contracts').textContent||''),con:JSON.stringify(window.__vc.G().act.contract[0])})")
    t=pg.evaluate("()=>window.__vc.tbTermsRs(0,'C',0.75)")
    report('the Contracts card offers the revenue share only with the setting on; choosing it signs the terms the game worked out, and the card says what they are (the price, the share of revenue you keep, who keeps what) and that they are fixed',
      'r' not in off_opts and 'r' in on_opts and ln['sel']=='r' and '"type":"rs"' in ln['con'] and 'revenue share' in ln['text'] and 'tough' in ln['text'] and f"{t['phi']*100:.1f}% of what the bikes bring in" in ln['text'] and 'fixed for the season' in ln['text'],{'off':off_opts,'on':on_opts})
    c.close()
    b.close()
js=open(os.path.join(SRC,'js','10b-buyback.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
st_=re.findall(r'localStorage|sessionStorage|store\.set|saveGame',code)
report('the module never stores anything itself (the game saves its state as it always does)',not st_,st_[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
