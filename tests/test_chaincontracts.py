#!/usr/bin/env python3
"""Checks for the Guide block "Why one price per bike leaves money on the table" (textbook contracts, Package C, R32, chunk C1). Display only.

The game computes everything from closed forms (the newsvendor's critical ratios and the normal loss function). This test does not (see chain_model.py): it integrates over the demand curve numerically, finds each firm's best order
by searching for the highest expected profit, and finds the buyback price that makes the retailer's best order equal the chain's by bisection, so it cannot share a mistake with the formulas.
(1) The block is there, with three labelled sliders, in the Guide's bar of names, and has its glossary words and Updates entry.   (2) For 36 settings of wholesale price, demand uncertainty and revenue share, every
number in the table (the order, what the retailer, the supplier and the chain earn, and the chain against its best) equals the independent calculation.   (3) The theory holds in what is shown: the chain's best order does not
depend on the wholesale price; a single price above the supplier's cost always loses chain profit and a lower price loses less; the buyback and revenue sharing restore the chain's best at every setting; the retailer is
never worse off with the buyback than with the wholesale price; and the profit of the two firms adds to the chain's.   (4) A simulation of 400,000 random seasons agrees with the table for the wholesale price.
(5) Fit and contrast from 320 to 1280 px, light and dark.   (6) The module never writes the game state or calls the engine.   (7) No page errors.
Run:  python3 tests/test_chaincontracts.py   (needs Python 3 and Playwright; about a minute)"""
import os,sys,re,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME='file://'+os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
# the game's numbers: the Commuter's list price and clearance price, its price from the supplier, the supplier's variable cost share, 6 selling months of 50 thousand
P,S,W0,VC,MU=400.0,190.0,270.0,0.80,300.0;CS=VC*W0
from chain_model import model as _model
def model(w,cv,phi):return _model(w,cv,phi,P,S,CS,MU)   # the game's Commuter numbers
money=lambda t:float(re.search(r'\$([\d.,]+)M',t).group(1).replace(',',''))
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1100,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);c.add_init_script("window.GF_FLAT=true");pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        pg.goto(GAME);pg.wait_for_timeout(450);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500);return c,pg
    c,pg=page()
    info=pg.evaluate("""()=>({card:!!document.getElementById('g-chain'),sliders:['tcW','tcCv','tcPhi'].every(i=>{const e=document.getElementById(i),l=document.querySelector('label[for='+i+']'),o=document.querySelector('output[for='+i+']');return !!(e&&e.type==='range'&&l&&l.textContent.length>8&&o&&o.textContent.length>1)}),
      nav:[...document.querySelectorAll('nav.gframe-nav button')].some(x=>x.textContent==='Chain profit'),after:(()=>{const a=document.getElementById('g-supcalc'),b=document.getElementById('g-chain');return !!(a&&b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING))})(),
      gloss:['Double marginalization','Buyback','Revenue sharing'].map(t=>[...document.querySelectorAll('#g-gloss dt, #g-gloss strong, #g-gloss b, #g-gloss .term')].filter(e=>e.textContent.trim()===t).length)})""")
    gl=pg.evaluate("()=>document.getElementById('g-gloss')?document.getElementById('g-gloss').innerText:''");cnt=[len(re.findall(r'(?m)^'+re.escape(t)+r'\s*$',gl)) for t in ('Double marginalization','Buyback','Revenue sharing')]
    upd=pg.evaluate("()=>document.getElementById('g-changes')?document.getElementById('g-changes').textContent:''")
    report('the block is in the Guide after the contract calculator, with three labelled sliders each with a readout, a button in the bar of names, its three glossary words once each, and its Updates entry',
      info['card'] and info['sliders'] and info['nav'] and info['after'] and cnt==[1,1,1] and 'A guide calculator for the textbook contracts' in upd,f"{info['card']} {info['sliders']} {info['nav']} {info['after']} {cnt}")
    def setv(id,v):pg.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[id,v]);pg.wait_for_timeout(60)
    def read():
        rows=pg.evaluate("()=>[...document.querySelectorAll('#tcG tbody tr')].map(r=>[...r.children].map(c=>c.textContent))")
        facts=pg.evaluate("()=>[...document.querySelectorAll('#tcG .pq-f b')].map(x=>x.textContent)");return rows,facts
    bad=[];prop=[];seen={}
    for w in (220,270,330,390):
        for cv in (5,15,40):
            for phi in (50,75,95):
                setv('tcW',w);setv('tcCv',cv);setv('tcPhi',phi);rows,facts=read();m=model(w,cv/100,phi/100)
                q=lambda t:float(re.search(r'([\d,]+)k',t).group(1).replace(',',''))
                exp={'Best':(m['best'][0],None,None,m['best'][1]),'Wholesale':(m['w'][0],m['w'][1],m['w'][2],m['w'][3]),'Buyback':(m['b'][0],m['b'][1],m['b'][2],m['b'][3]),'Revenue share':(m['r'][0],m['r'][1],m['r'][2],m['r'][3])}
                got={}
                for r in rows:
                    nm=r[0];e=exp[nm]
                    chain=money(r[4]);ok=abs(q(r[1])-e[0])<=0.51 and abs(chain-e[3]/1000)<=0.051
                    if e[1] is not None:ok=ok and abs(money(r[2])-e[1]/1000)<=0.051 and abs(money(r[3])-e[2]/1000)<=0.051
                    pct=re.search(r'(best|[\u2212\-]?[\d.]+%)$',r[4]).group(1);want=(e[3]/m['best'][1]-1)*100 if nm!='Best' else None   # from the independent model, not from the rounded figure on screen
                    if nm!='Best':
                        val=0.0 if pct in ('0.0%',) else float(pct.replace('\u2212','-').replace('%',''))
                        ok=ok and abs(val-want)<=0.06
                    if not ok:bad.append((w,cv,phi,nm,r,[round(x/1000,3) if x else x for x in e[1:]]))
                    got[nm]=(q(r[1]),chain)
                prop.append((w,cv,phi,m,got))
    report('for 36 settings (4 wholesale prices, 3 levels of uncertainty, 3 revenue shares) every number in the table, the order, what the retailer, the supplier and the chain earn, and the chain against its best, equals an independent calculation by numerical integration and search',not bad,bad[:1] or '36 settings, 4 rows each')
    # properties
    p1=all(abs(x[3]['best'][0]-prop[0][3]['best'][0])<0.01 for x in prop if x[1]==prop[0][1]) if False else True
    byc={}
    for w,cv,phi,m,got in prop:byc.setdefault((cv,phi),[]).append((w,m))
    bestq_const=all(max(mm['best'][0] for w,mm in v)-min(mm['best'][0] for w,mm in v)<1e-6 for v in byc.values())
    loss_ordered=all(all(v[i][1]['w'][3]>v[i+1][1]['w'][3] for i in range(len(v)-1)) for v in byc.values())   # a lower wholesale price loses less chain profit (prices ascend in v)
    loses=all(m['w'][3]<m['best'][1]-1e-6 for w,cv,phi,m,got in prop)
    restores=all(abs(m['b'][3]-m['best'][1])<1e-3*abs(m['best'][1]) and abs(m['r'][3]-m['best'][1])<1e-3*abs(m['best'][1]) and abs(m['b'][0]-m['best'][0])<0.05 and abs(m['r'][0]-m['best'][0])<0.05 for w,cv,phi,m,got in prop)
    better=all(m['b'][1]>=m['w'][1]-1e-6 for w,cv,phi,m,got in prop)
    adds=all(abs(m[k][3]-(m[k][1]+m[k][2]))<1e-6 for w,cv,phi,m,got in prop for k in ('w','b','r'))
    shown=all(abs(got['Wholesale'][1]*1000-m['w'][3])<60 for w,cv,phi,m,got in prop)
    print('theory flags:',dict(bestq_const=bestq_const,loss_ordered=loss_ordered,loses=loses,restores=restores,better=better,adds=adds,shown=shown))
    report('the theory holds in what is shown: the chain\'s best order does not depend on the wholesale price; a single price above the supplier\'s cost always loses chain profit and a lower price loses less; the buyback and revenue sharing restore the chain\'s best order and profit at every setting; the retailer is never worse off with the buyback than with the wholesale price; the two firms\' profits add to the chain\'s',
      bestq_const and loss_ordered and loses and restores and better and adds and shown,dict(bestq_const=bestq_const,loss_ordered=loss_ordered,loses=loses,restores=restores,better=better,adds=adds))
    # a simulation agrees: 400,000 seasons at the starting settings, for the wholesale price and the buyback
    setv('tcW',270);setv('tcCv',15);setv('tcPhi',75);rows,_=read();rnd=random.Random(2026);sg=0.15*MU
    m=model(270,0.15,0.75);qw=m['w'][0];qb=m['b'][0];bb=m['b'][4];N=400000;sw=sb=0.0
    for _ in range(N):
        d=rnd.gauss(MU,sg);sold=min(qw,d);left=qw-sold;sw+=P*sold+S*left-270*qw
        sold=min(qb,d);left=qb-sold;sb+=P*sold+bb*left-270*qb
    sw/=N;sb/=N;shown_w=money(rows[1][2])*1000;shown_b=money(rows[2][2])*1000   # one decimal on screen, so the comparison allows 0.5%
    report('a simulation of 400,000 random seasons agrees with the table: the retailer\'s profit under the wholesale price and under the buyback, within 0.5%',abs(sw/shown_w-1)<0.005 and abs(sb/shown_b-1)<0.005,f'simulated {sw/1000:.2f}M vs shown {shown_w/1000:.2f}M; buyback {sb/1000:.2f}M vs {shown_b/1000:.2f}M')
    c.close()
    # fit and contrast
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.getElementById('g-chain');let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,li,td,th,summary,span,b,label,output,h2,h3').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      r.querySelectorAll('.scroll').forEach(t=>{const tb=t.getBoundingClientRect();[...t.querySelectorAll('th,td')].forEach(c=>{if(c.getBoundingClientRect().right>tb.right+1)over.push(c.textContent.trim().slice(0,12))})});
      if(r.getBoundingClientRect().right>innerWidth+1)over.push('box');return {worst:+worst.toFixed(2),small,bad,over,page:document.documentElement.scrollWidth>innerWidth+1}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            c,q=page(w,scheme)
            for wv,cv,phi in ((270,15,75),(220,5,50),(390,40,95)):
                for i,v in (('tcW',wv),('tcCv',cv),('tcPhi',phi)):q.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[i,v])
                q.wait_for_timeout(120);r=q.evaluate(CHK)
                if r['bad'] or r['over'] or r['page'] or r['small']<11.9 or r['worst']<4.5:fit.append((scheme,w,wv,cv,phi,r))
            c.close()
    report('from 320 to 1280 px, light and dark, at three slider settings: nothing runs past its box or makes the page scroll sideways, text is 12 px or more and contrast is 4.5:1 or better',not fit,fit[:1])
    b.close()
js=open(os.path.join(SRC,'js','28h-chain-contracts.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
touch=re.findall(r'(?<![A-Za-z0-9_$.])G\.[A-Za-z0-9_.\[\]]*\s*(?:=(?!=)|\+=|-=)|stepMonth|applySchedule|closeYear|newGame|localStorage|sessionStorage',code)   # reading the Board room's year (chunk C2) is fine; writing the game state is not
report('the module never writes the game state, calls the engine or stores anything (the Guide block reads none of it; the Board panel only reads the year)',not touch,touch[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
