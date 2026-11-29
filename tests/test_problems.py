#!/usr/bin/env python3
"""Checks for the Board room card "Practice problems from this year" (Package C, R45, chunk P1; js/28k-problems.js). Display only.

(1) The card is in the Board room on both tracks, closed until opened, with the three problem types for either bike, and every worked solution closed until the student opens it.
(2) Inputs: each problem's inputs are the year's own numbers (price, the cheapest open supplier's cost, the clearance value, the forecast over six months, the spread, the order, the lost sales and leftovers), read through the
Course lens helper and rounded here as the card says it rounds them, for both bikes in three worlds (two Analyst, one Director).
(3) Answers: each problem is solved again here with an independent normal distribution (math.erf and a bisection) from the PRINTED inputs and the rules the card states (z to two decimals, Phi and the loss function to four,
the printed table values used as printed): the critical ratio, z, the best order; the chance demand was at or below the order, the expected lost sales and leftovers; the pooled mean, spread and coefficient of variation.
(4) The words: every answer printed in a worked solution and in its Answer line equals the computed one, and the arithmetic written out in the steps (the underage and overage costs, the critical ratio) is true.
(5) Edge cases: a year in which a bike cost no less than it sold for, or no more than it cleared for, gets a plain explanation and no answer instead of a wrong one.
(6) The two bike buttons switch problems 1 and 2, say which is pressed, keep the keyboard focus, and the card remembers it is open.   (7) Fit and contrast from 320 to 1280 px, light and dark, with the solutions open and at 150% text size.
(8) The module touches no game state or storage; the Updates tab has the entry and the plan lists the next step.   (9) No page errors.
CHUNK P2 adds, in the same way: (10) the four later problem types (order-up-to, Little's Law on the water, inventory turns of a real bike maker, the order size) each solved again here from the printed inputs, the year's own supplier figures and the game's setup and holding costs, with their written-out arithmetic; (11) the copy buttons: each problem copies as plain text with and without its worked solution, through the browser's clipboard and, where that is not available, through the hidden text box, and say so when copying is refused.
Run:  python3 tests/test_problems.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,re,math,json,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAMEPATH,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_problems_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={probBest,probInputs,probOwn,probPool,lensBike,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
Phi=lambda z:0.5*(1+math.erf(z/math.sqrt(2)));phi=lambda z:math.exp(-z*z/2)/math.sqrt(2*math.pi);Lz=lambda z:phi(z)-z*(1-Phi(z))
def zinv(p):
    lo,hi=-8.0,8.0
    for _ in range(100):
        m=(lo+hi)/2
        if Phi(m)<p:lo=m
        else:hi=m
    return (lo+hi)/2
def r(x,d):
    f=10**d;return math.floor(x*f+0.5)/f   # round half up, as Math.round does
PLAY=r"""({seed,track})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed,track,fire:false});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 [[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>vc.applySchedule(...a));let n=0;while(vc.G().m<12&&n++<40){const g=vc.G();if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={C:null,T:null,ok:false});lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};}vc.stepMonth();}
 vc.closeYear();vc.G().phase='board';vc.render();return 1}"""
READ=r"""()=>{const out={};document.querySelectorAll('#probBody .pr').forEach(a=>{const id=a.dataset.pr;out[id]={in:a.dataset.in?JSON.parse(a.dataset.in):null,ans:a.dataset.ans?JSON.parse(a.dataset.ans):null,text:a.innerText,sol:[...a.querySelectorAll('.pr-steps li')].map(x=>x.innerText),final:(a.querySelector('.pr-ans')||{innerText:''}).innerText,solOpen:!!(a.querySelector('.pr-sol')&&a.querySelector('.pr-sol').open)}});return out}"""
def fmt(x,d):return f"{x:,.{d}f}"
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1000,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':1200},color_scheme=scheme);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(300);return c,pg
    worlds=[('pr-1','analyst'),('pr-2','analyst'),('pr-3','director')];bad={'in':[],'ans':[],'words':[],'ui':[]};seen=0;closed_ok=True;lens_ok=[]
    for seed,track in worlds:
        c,pg=page();pg.evaluate(PLAY,{'seed':seed,'track':track});pg.wait_for_timeout(400)
        st=pg.evaluate("()=>({has:!!document.getElementById('probCard'),open:document.getElementById('probCard').open,body:document.getElementById('probBody').children.length})")
        closed_ok=closed_ok and st['has'] and not st['open'] and st['body']==0
        pg.evaluate("()=>{document.getElementById('probCard').open=true}");pg.wait_for_timeout(300)
        for k in ('C','T'):
            pg.click(f'[data-pk="{k}"]');pg.wait_for_timeout(200);data0=pg.evaluate(READ)   # solutions closed, as the student first sees them
            pg.evaluate("()=>document.querySelectorAll('.pr-sol').forEach(d=>d.open=true)");pg.wait_for_timeout(150);data=pg.evaluate(READ);seen+=1
            L=pg.evaluate("(k)=>{const R=window.__vc.G().results[window.__vc.G().results.length-1];const b=window.__vc.lensBike(R,k);return {P:b.P,cost:b.cost,clr:b.clr,mu:b.mu,cv:b.cv,Q:b.Q,lost:b.lost,left:b.left,dem:b.dem}}",k)
            i=data['best']['in']
            exp={'P':round(L['P']),'c':round(L['cost']),'s':round(L['clr']),'mu':r(L['mu'],1),'cvp':round(L['cv']*100),'Q':r(L['Q'],1),'lost':r(L['lost'],1),'left':r(L['left'],1),'dem':r(L['dem'],1)}
            if any(abs(i[key]-v)>1e-9 for key,v in exp.items()) or data['own']['in']!=i:bad['in'].append((seed,k,i,exp))
            # problem 1, from the printed inputs
            sd=r(i['mu']*i['cvp']/100,2);cu=i['P']-i['c'];co=i['c']-i['s']
            if not data['best']['ans']:
                if cu>0 and co>0:bad['ans'].append((seed,k,'no answer for a valid case'))
            else:
                a=data['best']['ans'];cr=r(cu/(cu+co),4);zx=zinv(cr)
                ok=abs(a['cr']-cr)<1e-9 and abs(a['z']-zx)<=0.0051 and abs(a['Qs']-r(i['mu']+a['z']*sd,1))<1e-9 and abs(a['diff']-r(i['Q']-a['Qs'],1))<1e-9
                if not ok:bad['ans'].append((seed,k,'best',a,cr,round(zx,4)))
                t=' '.join(data['best']['sol']);fin=data['best']['final']
                w=(f"= ${cu:,}" in t and f"= ${co:,}" in t and fmt(a['cr'],4) in t and fmt(a['z'],2) in t and f"{fmt(a['Qs'],1)}k" in t and f"Order {fmt(a['Qs'],1)}k bikes" in fin and f"{fmt(a['cr']*100,1)}%" in fin and f"{fmt(i['Q'],1)}k" in fin)
                if not w:bad['words'].append((seed,k,'best'))
            # problem 2
            z=r((i['Q']-i['mu'])/sd,2);a=data['own']['ans'];ph=Phi(z);lz=Lz(z)
            ok2=abs(a['z']-z)<1e-9 and abs(a['Ph']-ph)<=0.00015 and abs(a['Lz']-lz)<=0.00015 and abs(a['eLost']-r(sd*a['Lz'],1))<1e-9 and abs(a['eLeft']-r(i['Q']-i['mu']+a['eLost'],1))<1e-9
            if not ok2:bad['ans'].append((seed,k,'own',a,round(z,2),round(ph,4),round(lz,4)))
            t=' '.join(data['own']['sol']);fin=data['own']['final']
            w2=(fmt(a['z'],2) in t and fmt(a['Ph'],4) in t and fmt(a['Lz'],4) in t and f"{fmt(a['eLost'],1)}k" in t and f"{fmt(a['eLeft'],1)}k" in t and f"{fmt(a['Ph']*100,1)}%" in fin and f"{fmt(i['lost'],1)}k of lost sales" in fin and f"{fmt(i['left'],1)}k of leftovers" in fin and f"demand of {fmt(i['dem'],1)}k" in fin)
            if not w2:bad['words'].append((seed,k,'own'))
            # problem 3 (both bikes, whichever is selected)
            pa,pb=data['pool']['in']['a'],data['pool']['in']['b'];sa=r(pa['mu']*pa['cvp']/100,2);sb=r(pb['mu']*pb['cvp']/100,2);mu=r(pa['mu']+pb['mu'],1);sdt=r(math.sqrt(sa*sa+sb*sb),2);cv=r(sdt/mu,4);less=r(max(pa['cvp'],pb['cvp'])/100-cv,4);a=data['pool']['ans']
            if k=='C':
                ok3=(abs(a['mu']-mu)<1e-9 and abs(a['sd']-sdt)<1e-9 and abs(a['cv']-cv)<1e-9 and abs(a['cvLess']-less)<1e-9 and cv<min(max(pa['cvp'],pb['cvp'])/100,1))
                t=' '.join(data['pool']['sol']);fin=data['pool']['final']
                w3=(f"{fmt(mu,1)}k" in t and f"{fmt(sdt,2)}k" in t and f"{fmt(cv*100,2)}%" in t and f"{fmt(less*100,2)}" in t and f"{fmt(cv*100,2)}%" in fin)
                if not ok3:bad['ans'].append((seed,'pool',a,mu,sdt,cv))
                if not w3:bad['words'].append((seed,'pool'))
            # problems 4 to 7
            Rg=pg.evaluate("(k)=>{const G=window.__vc.G(),R=G.results[G.results.length-1];return {by:R.acc.bySup,L:R.supL,fc:R.fc[k],h:R.D[k].h,names:SUPS.map(s=>s.n),runS:RUN.S}}",k)
            mi=max(range(len(Rg['by'])),key=lambda j:Rg['by'][j]);Ls=r(Rg['L'][mi],1);Li=int(math.floor(Ls+0.5));mu=r(Rg['fc'],1);o=data['out']
            sdm=r(mu*0.2,2);cover=r(mu*(Li+1),1);sP=r(sdm*math.sqrt(Li+1),2);ss=r(1.96*sP,1);S=r(cover+ss,1);pipe=r(mu*Li,1);a=o['ans']
            ok4=o['in']['muM']==mu and abs(a['cover']-cover)<1e-9 and abs(a['sP']-sP)<1e-9 and abs(a['ss']-ss)<1e-9 and abs(a['S']-S)<1e-9 and abs(a['pipe']-pipe)<1e-9
            t4=' '.join(o['sol'])+' '+o['final']+' '+o['text']
            w4=(f"{fmt(S,1)}k" in t4 and f"{fmt(ss,1)}k" in t4 and f"{fmt(cover,1)}k" in t4 and f"{fmt(sP,2)}k" in t4 and f"{fmt(pipe,1)}k" in t4 and Rg['names'][mi] in o['text'] and f"takes {Li} month" in o['text'] and f"\u221a{Li+1}" in t4 and f"\u00d7 {Li+1} =" in t4)
            if not ok4:bad['ans'].append((seed,k,'order-up-to',a,S,cover,ss))
            if not w4:bad['words'].append((seed,k,'order-up-to'))
            lt=data['little'];by=r(Rg['by'][mi],1);rate=r(by/12,2);inT=r(rate*Ls,1);a=lt['ans']
            ok5=abs(a['rate']-rate)<1e-9 and abs(a['inT']-inT)<1e-9 and lt['in']['name']==Rg['names'][mi] and abs(lt['in']['bikes']-by)<1e-9 and abs(lt['in']['L']-Ls)<1e-9
            t5=' '.join(lt['sol'])+' '+lt['final']
            w5=(f"{fmt(rate,2)}k" in t5 and f"{fmt(inT,1)}k" in t5 and f"{fmt(by,1)}k" in lt['text'])
            if not ok5:bad['ans'].append((seed,k,'little',a,rate,inT))
            if not w5:bad['words'].append((seed,k,'little'))
            tu=data['turns'];avg=(26483+20282)/2;tt=r(48317/avg,2);dd=int(math.floor(365/tt+0.5));avg2=r(avg*0.9,1);t2=r(48317/avg2,2);a=tu['ans']
            ok6=abs(a['avg']-r(avg,1))<1e-9 and abs(a['t']-tt)<1e-9 and a['d']==dd and abs(a['avg2']-avg2)<1e-9 and abs(a['t2']-t2)<1e-9 and tt==2.07 and dd==176
            t6=' '.join(tu['sol'])+' '+tu['final']
            w6=(f"{fmt(avg,1)}" in t6 and f"{fmt(tt,2)}" in t6 and f"{dd} days" in t6 and f"{fmt(t2,2)}" in t6 and '48,317' in tu['text'] and '26,483' in tu['text'] and '20,282' in tu['text'])
            if not ok6:bad['ans'].append((seed,'turns',a,avg,tt,dd))
            if not w6:bad['words'].append((seed,'turns'))
            e=data['eoq'];sold=e['in']['sold'];hy=r(r(Rg['h'],2)*12,2);D=sold*1000;Sc=Rg['runS']*1000;Qk=r(math.sqrt(2*D*Sc/hy)/1000,1);runs=r(sold/Qk,2);setup=r(runs*Sc/1e6,2);hold=r(Qk*1000/2*hy/1e6,2);a=e['ans']
            ok7=abs(e['in']['h']-r(Rg['h'],2))<1e-9 and abs(a['Qk']-Qk)<1e-9 and abs(a['runs']-runs)<1e-9 and abs(a['setup']-setup)<1e-9 and abs(a['hold']-hold)<1e-9 and abs(setup-hold)<=0.05*max(setup,hold)
            t7=' '.join(e['sol'])+' '+e['final']
            w7=(f"{fmt(Qk,1)}k" in t7 and f"{fmt(runs,2)}" in t7 and f"${fmt(setup,2)}M" in t7 and f"${fmt(hold,2)}M" in t7 and f"{fmt(D,0)}" in t7 and f"{fmt(Sc,0)}" in t7)
            if not ok7:bad['ans'].append((seed,k,'eoq',a,Qk,runs,setup,hold))
            if not w7:bad['words'].append((seed,k,'eoq'))
            if data0['best']['solOpen'] or data0['own']['solOpen'] or data0['pool']['solOpen'] or any(data0[x]['final'] for x in data0):closed_ok=False   # (also for problems 4 to 7)   # closed, and so with no visible text
        c.close()
    report('the card is in the Board room on both tracks, closed until opened, empty until then, and every worked solution is closed until the student opens it',closed_ok,f'{len(worlds)} worlds')
    report('the inputs of every problem are the year\'s own numbers, rounded as the card says, for both bikes in three worlds (both tracks)',not bad['in'] and seen==6,bad['in'][:1] or f'{seen} bike views')
    report('every answer of all seven problems equals an independent solution from the printed inputs: the critical ratio, z, the best order; the chance of demand at or below the order, the expected lost sales and leftovers; the pooled mean, spread and CV; the order-up-to level and safety stock; the bikes on the water; the inventory turns and days of stock of a real bike maker; the order size, the runs and the yearly costs',not bad['ans'],bad['ans'][:1] or 'critical ratio, z, order, \u03a6, loss, leftovers, pooling')
    report('every answer printed in a worked solution and in its Answer line equals the computed one, for all seven problems, and the written-out arithmetic is true',not bad['words'],bad['words'][:1])
    # edge cases
    c,pg=page()
    e1=pg.evaluate("()=>window.__vc.probBest({k:'C',P:300,c:310,s:200,mu:100,cvp:15,Q:100,lost:0,left:0,dem:100})");e2=pg.evaluate("()=>window.__vc.probBest({k:'C',P:400,c:150,s:200,mu:100,cvp:15,Q:100,lost:0,left:0,dem:100})");e3=pg.evaluate("()=>window.__vc.probBest({k:'C',P:400,c:270,s:190,mu:100,cvp:15,Q:100,lost:0,left:0,dem:100})")
    c.close()
    report('a bike that cost no less than it sold for, or no more than it cleared for, has no answer rather than a wrong one, and a normal case has one',e1['ans'] is None and e2['ans'] is None and e3['ans'] is not None and abs(e3['ans']['cr']-130/210)<1e-3,{'cu<=0':e1['ans'],'co<=0':e2['ans']})
    # the buttons
    c,pg=page();pg.evaluate(PLAY,{'seed':'pr-1','track':'analyst'});pg.wait_for_timeout(300);pg.click('#probCard summary');pg.wait_for_timeout(300)
    d1=pg.evaluate(READ);pr1=pg.evaluate("()=>[...document.querySelectorAll('#probBody [data-pk]')].map(x=>[x.dataset.pk,x.getAttribute('aria-pressed')])")
    pg.click('[data-pk="T"]');pg.wait_for_timeout(250);d2=pg.evaluate(READ);foc=pg.evaluate("()=>document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.pk");pr2=pg.evaluate("()=>[...document.querySelectorAll('#probBody [data-pk]')].map(x=>[x.dataset.pk,x.getAttribute('aria-pressed')])")
    pg.keyboard.press('Shift+Tab');pg.keyboard.press('Enter');pg.wait_for_timeout(250);d3=pg.evaluate(READ)
    pg.evaluate("()=>{window.__vc.render()}");pg.wait_for_timeout(300);still=pg.evaluate("()=>document.getElementById('probCard').open")
    ok_ui=(d1['best']['in']['k']=='C' and d2['best']['in']['k']=='T' and d1['best']['in']['P']!=d2['best']['in']['P'] and pr1==[['C','true'],['T','false']] and pr2==[['C','false'],['T','true']] and foc=='T' and d3['best']['in']['k']=='C' and d2['pool']['in']==d1['pool']['in'] and d1['out']['in']['k']=='C' and d2['out']['in']['k']=='T' and d1['eoq']['in']['k']=='C' and d2['eoq']['in']['k']=='T' and d2['little']['in']==d1['little']['in'] and d2['turns']['in']==d1['turns']['in'] and still)
    c.close()
    report('the two bike buttons switch problems 1 and 2 (problems 4 and 7 follow them; 3, 5 and 6 do not), say which is pressed, keep the keyboard focus, work from the keyboard, and the card stays open when the screen is redrawn',ok_ui,{'pr1':pr1,'pr2':pr2,'focus':foc,'still open':still})
    # copy
    c,pg=page();pg.evaluate(PLAY,{'seed':'pr-1','track':'analyst'});pg.wait_for_timeout(300);pg.click('#probCard summary');pg.wait_for_timeout(300)
    pg.evaluate("()=>{window.__clip=null;Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip=t;return Promise.resolve()}},configurable:true})}")
    n=pg.evaluate("()=>document.querySelectorAll('#probBody article.pr').length");nb=pg.evaluate("()=>document.querySelectorAll('#probBody [data-copy]').length")
    pg.click('article[data-pr="best"] [data-copy="s"]');pg.wait_for_timeout(200);full=pg.evaluate("()=>window.__clip");msg=pg.evaluate("()=>document.getElementById('prCopied').textContent")
    pg.click('article[data-pr="best"] [data-copy="q"]');pg.wait_for_timeout(200);short=pg.evaluate("()=>window.__clip");msg2=pg.evaluate("()=>document.getElementById('prCopied').textContent")
    pg.evaluate("()=>document.querySelectorAll('.pr-sol').forEach(d=>d.open=true)");pg.wait_for_timeout(100)
    expect=pg.evaluate("()=>{const a=document.querySelector('article[data-pr=best]');return {title:a.querySelector('h4').textContent,steps:[...a.querySelectorAll('.pr-steps li')].map(x=>x.textContent.replace(/\\s+/g,' ').trim()),ans:a.querySelector('.pr-ans').textContent.replace(/\\s+/g,' ').trim(),qs:[...a.querySelectorAll('.pr-q li')].map(x=>x.textContent.trim())}}")
    ok_full=(full.startswith(expect['title']) and '(a) '+expect['qs'][0] in full and '(c) '+expect['qs'][2] in full and 'Worked solution' in full and all(f"{j+1}. "+s in full for j,s in enumerate(expect['steps'])) and expect['ans'] in full)
    ok_short=(short.startswith(expect['title']) and 'Worked solution' not in short and '(a) ' in short and expect['ans'] not in short and all(s not in short for s in expect['steps']))
    # the fallback, when there is no clipboard, and a refusal
    pg.evaluate("()=>{Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true});window.__clip2=null;document.execCommand=c=>{const ta=document.querySelector('textarea[readonly]');window.__clip2=ta?ta.value:null;return true}}")
    pg.click('article[data-pr="pool"] [data-copy="s"]');pg.wait_for_timeout(200);fb=pg.evaluate("()=>({clip:window.__clip2,left:document.querySelectorAll('textarea[readonly]').length,msg:document.getElementById('prCopied').textContent})")
    pg.evaluate("()=>{document.execCommand=c=>false}");pg.click('article[data-pr="little"] [data-copy="q"]');pg.wait_for_timeout(200);refused=pg.evaluate("()=>document.getElementById('prCopied').textContent")
    ok_fb=(fb['clip'] and fb['clip'].startswith('Problem 3') and 'Worked solution' in fb['clip'] and fb['left']==0 and fb['msg'].startswith('Copied Problem 3 and its solution') and 'did not allow copying' in refused)
    c.close()
    report('every problem has a copy button for the problem and one for the problem with its worked solution (%d problems, %d buttons); the copy is plain text in the right order, the problem alone leaves the solution out, and the message says what was copied'%(n,nb),n==7 and nb==14 and ok_full and ok_short and msg=='Copied Problem 1 and its solution.' and msg2=='Copied Problem 1.',{'full':full[:90] if full else None,'msg':msg,'msg2':msg2})
    report('without the browser\'s clipboard the copy goes through a hidden text box that is removed afterwards, and a refusal is reported in words',ok_fb,{'fallback':(fb['clip'] or '')[:60],'left':fb['left'],'refused':refused})
    # fit
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.getElementById('probCard');let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,li,summary,span,b,h4,button').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      const cr=r.getBoundingClientRect();r.querySelectorAll('*').forEach(e=>{if(!e.offsetParent)return;const b=e.getBoundingClientRect();if(b.width&&b.right>cr.right+1)over.push(e.tagName+' '+e.textContent.trim().slice(0,12))});
      if(cr.right>innerWidth+1)over.push('card');const btn=[...r.querySelectorAll('[data-pk],[data-copy]')].map(x=>x.getBoundingClientRect().height);
      return {worst:+worst.toFixed(2),small,bad,over:over.slice(0,3),page:document.documentElement.scrollWidth>innerWidth+1,minBtn:Math.min(...btn)}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            for big in (False,True):
                c,pg=page(w,scheme);pg.evaluate(PLAY,{'seed':'pr-1','track':'analyst'});pg.wait_for_timeout(300)
                if big:pg.evaluate("()=>{document.documentElement.style.fontSize='24px'}")
                pg.click('#probCard summary');pg.wait_for_timeout(250);pg.evaluate("()=>document.querySelectorAll('.pr-sol').forEach(d=>d.open=true)");pg.wait_for_timeout(200);x=pg.evaluate(CHK)
                lim=17.9 if big else 11.9
                if x['bad'] or x['over'] or x['page'] or x['small']<lim or x['worst']<4.5 or x['minBtn']<43.5:fit.append((scheme,w,big,x))
                c.close()
    report('from 320 to 1280 px, light and dark, with every solution open and at 150% text size: nothing runs past the card or makes the page scroll sideways, text is 12 px or more (18 px at 150%), contrast is 4.5:1 or better, and the bike and copy buttons are 44 px tall',not fit,fit[:1])
    c,pg=page();pg.evaluate("()=>selectTab('changes')");pg.wait_for_timeout(300)
    cc=b.new_context(viewport={'width':1100,'height':900});cc.add_init_script("window.GF_FLAT=true");q=cc.new_page();q.on('pageerror',lambda e:errs.append(str(e)[:200]));q.goto(URL);q.wait_for_timeout(450);q.evaluate("()=>selectTab('changes')");q.wait_for_timeout(600)
    upd=q.evaluate("()=>document.getElementById('g-changes')?document.getElementById('g-changes').textContent:''");cc.close();c.close()
    report('the Updates tab has the entry, and the plan no longer lists the problem generator or its second part','Practice problems from your own year' in upd and 'More problem types, with copy and export' not in upd and 'A problem generator' not in upd,'')
    b.close()
js=open(os.path.join(SRC,'js','28k-problems.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
touch=re.findall(r'(?<![A-Za-z0-9_$.])G\.|stepMonth|applySchedule|closeYear|newGame|localStorage|sessionStorage|store\.|saveGame',code)
report('the module touches no game state, calls no engine function and stores nothing',not touch,touch[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
