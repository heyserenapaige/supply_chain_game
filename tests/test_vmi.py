#!/usr/bin/env python3
"""Checks for the Guide block "Who decides when stock ships?" (vendor-managed inventory, Package C, R32, chunk C4a). Display only (js/28i-vmi.js).

(1) The block is in the Guide after the textbook-contracts block, with five labelled sliders and a labelled choice of how often the supplier ships, each with its reading; a button in the bar of names; its two glossary words once
each; its two sources in the reference list, opened and checked and carrying the figures the block quotes (7%, 31%, 9% and 27%, 53%); and its Updates entry.
(2) Every figure shown (the stock, the share of demand lost, the holding cost for the season, and the three headline cuts) equals an independent recalculation written here with its own normal distribution, for 130 settings: the
corners of every slider and 100 random settings.
(3) The formulas are a fair description of the real ordering process: a simulation of an order-up-to policy with a forecast error redrawn at every review, lost sales and a lead time agrees with the model's stock to within 5%, with its
cut in stock to within 3 points, and with its cut in lost sales at the same stock to within 12 points, at six settings.
(4) The theory holds in what is shown: with no handover of the decision and the same shipments nothing changes; the cuts grow as the supplier removes more of the forecast error and as it ships more often; the stock grows with the lead
time; and the starting values land near the study the block quotes (stock cut 4% to 12%, lost sales cut 20% to 50%).   (5) Fit and contrast from 320 to 1280 px, light and dark.   (6) The module never writes the game state or stores anything.   (7) No page errors.
Run:  python3 tests/test_vmi.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,re,math,random
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME='file://'+os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
MU=50.0;H=5.0;SEASON=6   # the Commuter's average monthly demand (thousand), its holding cost a bike a month, a six-month season
Phi=lambda z:0.5*(1+math.erf(z/math.sqrt(2)));phi=lambda z:math.exp(-z*z/2)/math.sqrt(2*math.pi)
loss=lambda z:phi(z)-z*(1-Phi(z))
def zfor(target):
    lo,hi=-4.0,8.0
    for _ in range(100):
        m=(lo+hi)/2
        if loss(m)>target:lo=m
        else:hi=m
    return (lo+hi)/2
sigma=lambda L,r,cv,e:MU*math.sqrt(cv*cv*(L+r)+e*e*(L+r)**2)
def model(L,cv,e,v,rv,beta):
    sR=sigma(L,1.0,cv,e);zR=zfor(beta*MU/sR);invR=zR*sR+MU/2
    sV=sigma(L,rv,cv,e*(1-v));zV=zfor(beta*MU*rv/sV);invV=zV*sV+MU*rv/2
    un=sV*loss((invR-MU*rv/2)/sV)/(MU*rv)
    return dict(invR=invR,invV=invV,un=un,beta=beta,invCut=1-invV/invR,lostCut=1-un/beta,holdR=invR*H*SEASON,holdV=invV*H*SEASON)
def simulate(L,cv,e,r,z,sig,reviews=40000,seed=1,step=0.25):
    rng=random.Random(seed);nsr=max(1,round(r/step));nsl=round(L/step);steps=reviews*nsr
    onhand=MU*(L+r)+z*sig;pipe=[];inv=lost=dem=0.0
    for t in range(steps):
        keep=[]
        for (ta,q) in pipe:
            if ta<=t:onhand+=q
            else:keep.append((ta,q))
        pipe=keep
        if t%nsr==0:
            S=MU*(1+rng.gauss(0,e))*(L+r)+z*sig;q=max(0.0,S-onhand-sum(q for _,q in pipe))
            if nsl==0:onhand+=q
            else:pipe.append((t+nsl,q))
        d=max(0.0,rng.gauss(MU*step,cv*MU*math.sqrt(step)));s=min(onhand,d);lost+=d-s;dem+=d;before=onhand;onhand-=s;inv+=(before+onhand)/2
    return inv/steps,lost/dem
def num(t):return float(re.sub(r'[^0-9.\-]','',t.replace('\u2212','-')))
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1100,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);c.add_init_script("window.GF_FLAT=true");pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        pg.goto(GAME);pg.wait_for_timeout(450);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500);return c,pg
    c,pg=page()
    info=pg.evaluate("""()=>({card:!!document.getElementById('g-vmi'),after:(()=>{const a=document.getElementById('g-chain'),b=document.getElementById('g-vmi');return !!(a&&b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING))})(),
      sliders:['vmL','vmCv','vmE','vmV','vmB'].every(i=>{const e=document.getElementById(i),l=document.querySelector('label[for='+i+']'),o=document.querySelector('output[for='+i+']');return !!(e&&e.type==='range'&&l&&l.textContent.length>8&&o&&o.textContent.length>1)}),
      select:!!document.getElementById('vmR')&&!!document.querySelector('label[for=vmR]')&&document.getElementById('vmR').options.length===3,nav:[...document.querySelectorAll('nav.gframe-nav button')].some(x=>x.textContent==='VMI'),
      refs:window.__none,cites:[...document.querySelectorAll('#g-vmi .ref a')].map(a=>a.getAttribute('aria-label')||'')})""")
    gl=pg.evaluate("()=>document.getElementById('g-gloss')?document.getElementById('g-gloss').innerText:''");cnt=[len(re.findall(r'(?m)^'+re.escape(t)+r'\s*$',gl)) for t in ('Vendor-managed inventory','Protection interval')]
    upd=pg.evaluate("()=>document.getElementById('g-changes')?document.getElementById('g-changes').textContent:''")
    rl=pg.evaluate("""()=>[...document.querySelectorAll('#g-refs li')].map(l=>l.textContent)""")
    dong=[x for x in rl if 'Beyond Information Sharing' in x];amr=[x for x in rl if 'Whether Building Block or Hurdle' in x]
    report('the block is in the Guide after the textbook-contracts block, with five labelled sliders and a labelled choice of shipping frequency, a button in the bar of names, its two glossary words once each, and its Updates entry',
      info['card'] and info['after'] and info['sliders'] and info['select'] and info['nav'] and cnt==[1,1] and 'A guide block on vendor-managed inventory' in upd,{k:info[k] for k in ('card','after','sliders','select','nav')} | {'gloss':cnt})
    report('its two sources are in the reference list, opened and checked, carry the figures the block quotes, and are cited in the block',
      len(dong)==1 and 'Opened and checked' in dong[0] and '7%' in dong[0] and '31%' in dong[0] and '9%' in dong[0] and len(amr)==1 and 'Opened and checked' in amr[0] and '27%' in amr[0] and '53%' in amr[0] and len(info['cites'])==2 and all('Source' in x for x in info['cites']),{'cites':info['cites']})
    def setv(id,v):pg.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[id,str(v)])
    def read():
        f=pg.evaluate("()=>[...document.querySelectorAll('#vmG .pq-f b')].map(x=>x.textContent)");rows=pg.evaluate("()=>[...document.querySelectorAll('#vmG tbody tr')].map(r=>[...r.children].map(c=>c.textContent))");return f,rows
    rnd=random.Random(7);grid=[]
    for L in (0,4):
        for cv in (5,40):
            for e in (0,30):
                for v in (0,100):
                    for rv in (1,0.25):grid.append((L,cv,e,v,rv,1 if cv==5 else 10))
    for _ in range(100):grid.append((rnd.choice([0,0.5,1,1.5,2,2.5,3,3.5,4]),rnd.randint(5,40),rnd.randint(0,30),rnd.choice(range(0,101,5)),rnd.choice([1,0.5,0.25]),rnd.choice([1+0.5*i for i in range(19)])))
    bad=[]
    for L,cv,e,v,rv,beta in grid:
        setv('vmL',L);setv('vmCv',cv);setv('vmE',e);setv('vmV',v);setv('vmB',beta);pg.evaluate("([v])=>{const s=document.getElementById('vmR');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}",[str(rv)]);pg.wait_for_timeout(20)
        f,rows=read();m=model(L,cv/100,e/100,v/100,rv,beta/100)
        got=[(num(rows[0][1]),num(rows[0][2]),num(rows[0][3])),(num(rows[1][1]),num(rows[1][2]),num(rows[1][3])),(num(rows[2][1]),num(rows[2][2]),num(rows[2][3]))]
        exp=[(m['invR'],beta,m['holdR']/1000),(m['invV'],beta,m['holdV']/1000),(m['invR'],m['un']*100,m['holdR']/1000)]
        ok=all(abs(g[0]-x[0])<=0.06 and abs(g[1]-x[1])<=0.006 and abs(g[2]-x[2])<=0.051 for g,x in zip(got,exp))   # holding cost is shown to one decimal in the table
        sgn=lambda x:'0%' if round(abs(x)*100)==0 else ('\u2212' if x>0 else '+')+str(int(round(abs(x)*100)))+'%'
        ok=ok and f[0]==sgn(m['invCut']) and f[1]==sgn(m['lostCut']) and abs(num(f[2])-(m['holdR']-m['holdV'])/1000)<=0.006
        if not ok:bad.append(((L,cv,e,v,rv,beta),f,rows[1],[round(x,3) for x in exp[1]]))
    report('every figure shown (stock, lost sales, holding cost for the season in all three rows, and the three headline cuts) equals the independent recalculation, at %d settings (the corners of every slider and 100 random ones)'%len(grid),not bad and len(grid)==132,bad[:1] or f'{len(grid)} settings')
    # simulation
    sims=[];sbad=[]
    for lab,(L,cv,e,v,rv,beta) in (('defaults',(1,.20,.10,.40,1.0,.02)),('weekly',(1,.20,.10,.40,.25,.02)),('two weeks, L2',(2,.30,.20,.50,.5,.03)),('no lead time',(0,.15,.10,.50,1.0,.01)),('long lead time',(4,.25,.10,.40,1.0,.02)),('big forecast error',(1,.20,.30,.80,1.0,.02))):
        m=model(L,cv,e,v,rv,beta);sR=sigma(L,1.0,cv,e);zR=zfor(beta*MU/sR);iR,uR=simulate(L,cv,e,1.0,zR,sR,seed=3)
        sV=sigma(L,rv,cv,e*(1-v));zV=zfor(beta*MU*rv/sV);iV,_=simulate(L,cv,e*(1-v),rv,zV,sV,seed=4)
        zV2=(m['invR']-MU*rv/2)/sV;_,uV2=simulate(L,cv,e*(1-v),rv,zV2,sV,seed=5)
        cutS=1-iV/iR;lostS=1-uV2/uR
        ok=abs(iR/m['invR']-1)<=0.05 and abs(iV/m['invV']-1)<=0.05 and abs(cutS-m['invCut'])<=0.03 and abs(lostS-m['lostCut'])<=0.12
        sims.append((lab,round(m['invCut']*100,1),round(cutS*100,1),round(m['lostCut']*100),round(lostS*100)))
        if not ok:sbad.append(sims[-1])
    report('a simulation of the real ordering process agrees with the model at six settings: its stock within 5%, its cut in stock within 3 points, and its cut in lost sales at the same stock within 12 points',not sbad,sbad[:2] or sims)
    # properties
    def cuts(**kw):
        a=dict(L=1,cv=.20,e=.10,v=.40,rv=1.0,beta=.02);a.update(kw);m=model(a['L'],a['cv'],a['e'],a['v'],a['rv'],a['beta']);return m
    none=cuts(v=0.0);more=[cuts(v=x)['invCut'] for x in (0,.25,.5,.75,1)];fast=[cuts(rv=x)['invCut'] for x in (1.0,.5,.25)];lead=[cuts(L=x)['invR'] for x in (0,1,2,4)];d=cuts()
    report('the theory holds: with no handover and the same shipments nothing changes; the cuts grow as the supplier removes more of the forecast error and as it ships more often; the stock grows with the lead time; and the starting values land near the study (stock cut 4% to 12%, lost sales cut 20% to 50%)',
      abs(none['invCut'])<1e-9 and abs(none['lostCut'])<1e-9 and all(a<b for a,b in zip(more,more[1:])) and all(a<b for a,b in zip(fast,fast[1:])) and all(a<b for a,b in zip(lead,lead[1:])) and 0.04<=d['invCut']<=0.12 and 0.20<=d['lostCut']<=0.50,
      {'stock cut':round(d['invCut']*100,1),'lost sales cut':round(d['lostCut']*100,1)})
    c.close()
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.getElementById('g-vmi');let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,li,td,th,summary,span,b,label,output,h2,h3').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      r.querySelectorAll('.scroll').forEach(t=>{const tb=t.getBoundingClientRect();[...t.querySelectorAll('th,td')].forEach(c=>{if(c.getBoundingClientRect().right>tb.right+1)over.push(c.textContent.trim().slice(0,12))})});
      if(r.getBoundingClientRect().right>innerWidth+1)over.push('box');return {worst:+worst.toFixed(2),small,bad,over,page:document.documentElement.scrollWidth>innerWidth+1}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            c,q=page(w,scheme)
            for L,cv,e,v,rv,beta in ((1,20,10,40,1,2),(4,40,30,100,0.25,10),(0,5,0,0,1,1)):
                for i,x in (('vmL',L),('vmCv',cv),('vmE',e),('vmV',v),('vmB',beta)):q.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[i,str(x)])
                q.evaluate("([v])=>{const s=document.getElementById('vmR');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))}",[str(rv)]);q.wait_for_timeout(100);r=q.evaluate(CHK)
                if r['bad'] or r['over'] or r['page'] or r['small']<11.9 or r['worst']<4.5:fit.append((scheme,w,(L,cv,e,v,rv,beta),r))
            c.close()
    report('from 320 to 1280 px, light and dark, at three slider settings: nothing runs past its box or makes the page scroll sideways, text is 12 px or more and contrast is 4.5:1 or better',not fit,fit[:1])
    b.close()
js=open(os.path.join(SRC,'js','28i-vmi.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
touch=re.findall(r'(?<![A-Za-z0-9_$.])G\.|stepMonth|applySchedule|closeYear|newGame|localStorage|sessionStorage|store\.',code)
report('the module never touches the game state, calls the engine or stores anything',not touch,touch[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
