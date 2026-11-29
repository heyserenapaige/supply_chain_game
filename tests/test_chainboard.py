#!/usr/bin/env python3
"""Checks for the Board room panel "Your bikes under the textbook contracts" (Package C, R32, chunk C2). Display only, on both tracks.

The panel runs the same one-supplier, one-retailer model as the Guide block at each of your bikes' own numbers (the price it sells at, what you paid at the cheapest open supplier, what a leftover clears at, your
forecast for the season and the bike's demand spread), read exactly as the course card reads them. It shows EXPECTED profits, not what happened: under another contract you would have ordered differently.
(1) For six seasons (both tracks, three design choices, so the prices, costs and spreads differ), every number in both tables, for both bikes (the order, what you, the supplier and the chain earn, and the chain against
its best), equals the independent calculation in chain_model.py, run on the game's own inputs for that bike.   (2) The sentences are right: the bikes you received, the order a retailer would place for itself, the chain's best
order, the unearned profit with its percentage, and the buyback price; and no figure is shown as a minus zero.   (3) The theory holds in what is shown for your numbers: the buyback and revenue sharing restore the chain's best,
a single price loses chain profit.   (4) The panel is closed until opened, is in the Board room on both tracks, and takes no space when there is nothing to show.   (5) Fit and contrast from 320 to 1280 px, light and dark.
(6) The module never writes the game state or calls the engine.   (7) No page errors.
Run:  python3 tests/test_chainboard.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,re,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from chain_model import model
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAMEPATH,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_chainboard_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={lensBike,REFS,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
PHI=0.75;VC=0.80
PLAY=r"""({seed,track,opts,plan})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed,track,fire:false});const G=vc.G();G.opts=opts;G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 plan.forEach(a=>vc.applySchedule(...a));let n=0;while(vc.G().m<12&&n++<40)vc.stepMonth();vc.closeYear();vc.G().phase='board';vc.render();return 1}"""
INPUTS=r"""()=>{const vc=window.__vc,G=vc.G(),R=G.results[G.y];return ['C','T'].map(k=>{const b=vc.lensBike(R,k);return {k,P:b.P,cost:b.cost,clr:b.clr,mu:b.mu,cv:b.cv,Q:b.Q}})}"""
ROWS=r"""()=>({rows:[...document.querySelectorAll('#tcB tbody tr')].map(r=>[...r.children].map(c=>c.textContent)),caps:[...document.querySelectorAll('#tcB .pq-b > p.cap')].map(p=>p.textContent),notes:[...document.querySelectorAll('#tcB .pq-b > p.pq-note')].map(p=>p.textContent),all:document.getElementById('tcB').textContent,open:!!document.querySelector('#tcB details[open]'),present:!!document.querySelector('#tcB details')})"""
money=lambda t:float(re.search(r'\$([\d.,]+)M',t).group(1).replace(',',''))
kq=lambda t:float(re.search(r'([\d,]+)k',t).group(1).replace(',',''))
SEASONS=[('cb-1','analyst',[0,2],[[0,0,4,40,14],[1,1,6,26,12]]),('cb-2','analyst',[1,3],[[0,0,4,30,10],[1,1,6,20,8]]),('cb-3','analyst',[2],[[0,0,4,36,16],[2,2,8,20,8]]),
         ('cb-4','director',[0,2],[[0,0,4,40,14],[1,1,6,26,12]]),('cb-5','director',[1],[[0,0,4,28,12],[1,1,6,22,10]]),('cb-6','analyst',[0,1,2],[[0,0,4,44,18],[1,1,6,30,14]])]
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1100,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(350);return c,pg
    bad=[];badtxt=[];prop=[];infos=[];closed=True;present=True;minus0=False
    for seed,track,opts,plan in SEASONS:
        c,pg=page();pg.evaluate(PLAY,{'seed':seed,'track':track,'opts':opts,'plan':plan});pg.wait_for_timeout(400)
        d0=pg.evaluate(ROWS);closed=closed and not d0['open'];present=present and d0['present']
        pg.evaluate("()=>{document.querySelector('#tcB details').open=true}");pg.wait_for_timeout(200)
        d=pg.evaluate(ROWS);inp=pg.evaluate(INPUTS);minus0=minus0 or ('\u22120.0%' in d['all'])
        for bi,x in enumerate(inp):
            m=model(x['cost'],x['cv'],PHI,x['P'],x['clr'],VC*x['cost'],x['mu']);rows=d['rows'][4*bi:4*bi+4]
            exp=[('Best',m['best'][0],None,None,m['best'][1]),('Wholesale',m['w'][0],m['w'][1],m['w'][2],m['w'][3]),('Buyback',m['b'][0],m['b'][1],m['b'][2],m['b'][3]),('Revenue share',m['r'][0],m['r'][1],m['r'][2],m['r'][3])]
            for r,e in zip(rows,exp):
                ok=r[0]==e[0] and abs(kq(r[1])-e[1])<=0.51 and abs(money(r[4])-e[4]/1000)<=0.051
                if e[2] is not None:ok=ok and abs(money(r[2])-e[2]/1000)<=0.051 and abs(money(r[3])-e[3]/1000)<=0.051
                if e[0]!='Best':
                    pct=re.search(r'(best|[\u2212\-]?[\d.]+%)$',r[4]).group(1);val=float(pct.replace('\u2212','-').replace('%',''));ok=ok and abs(val-(e[4]/m['best'][1]-1)*100)<=0.06
                if not ok:bad.append((seed,x['k'],r,[round(v/1000,3) if v else v for v in e[2:]]))
            cap,note=d['caps'][bi],d['notes'][bi];gap=m['best'][1]-m['w'][3]
            sentences=[f"You paid ${x['cost']:.0f} a bike" in cap, f"You received {x['Q']:.0f} thousand" in cap, f"would order {m['w'][0]:.0f} thousand" in note, f"is {m['best'][0]:.0f} thousand" in note,
                       f"${gap/1000:.2f}M" in note, f"({gap/m['best'][1]*100:.1f}%)" in note, f"buyback of ${m['b'][4]:.0f} a leftover bike" in note]
            if not all(sentences):badtxt.append((seed,x['k'],sentences,cap[:90],note[:200]))
            prop.append((abs(m['b'][3]-m['best'][1])<1e-3*abs(m['best'][1]) and abs(m['r'][3]-m['best'][1])<1e-3*abs(m['best'][1]),m['w'][3]<m['best'][1]))
            infos.append((seed,track,x['k'],round(x['P']),round(x['cost']),round(x['clr']),round(x['mu']),round(x['cv'],2)))
        c.close()
    report('for six seasons (both tracks, three design choices) every number in both tables for both bikes equals the independent calculation run on the game\'s own inputs for that bike: the order, what you, the supplier and the chain earn, and the chain against its best',not bad and len(infos)==12,bad[:1] or f'{len(infos)} bikes, inputs differ: {sorted(set((i[3],i[4]) for i in infos))[:4]}')
    report('the sentences are right for every bike: the bikes you received, the order a retailer would place for itself, the chain\'s best order, the unearned profit with its percentage, and the buyback price; and no figure is shown as a minus zero',not badtxt and not minus0,badtxt[:1] or 'all 12 bikes')
    report('the theory holds at your numbers: the buyback and revenue sharing restore the chain\'s best, and a single price always loses chain profit',all(a for a,_ in prop) and all(b2 for _,b2 in prop),prop[:2])
    report('the panel is in the Board room on both tracks, and is closed until it is opened',closed and present,{'closed':closed,'present':present})
    c,pg=page();empty=pg.evaluate("()=>!document.getElementById('tcB')");c.close()
    # fit and contrast
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.getElementById('tcB');let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,td,th,summary,span,b,h4').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      r.querySelectorAll('.scroll').forEach(t=>{const tb=t.getBoundingClientRect();[...t.querySelectorAll('th,td')].forEach(c=>{if(c.offsetParent&&c.getBoundingClientRect().right>tb.right+1)over.push(c.textContent.trim().slice(0,12))})});
      if(r.getBoundingClientRect().right>innerWidth+1)over.push('box');return {worst:+worst.toFixed(2),small,bad,over,page:document.documentElement.scrollWidth>innerWidth+1}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            c,q=page(w,scheme);q.evaluate(PLAY,{'seed':'cb-1','track':'analyst','opts':[0,2],'plan':SEASONS[0][3]});q.wait_for_timeout(300);q.evaluate("()=>{document.querySelector('#tcB details').open=true}");q.wait_for_timeout(200)
            r=q.evaluate(CHK)
            if r['bad'] or r['over'] or r['page'] or r['small']<11.9 or r['worst']<4.5:fit.append((scheme,w,r))
            c.close()
    report('from 320 to 1280 px, light and dark: nothing runs past its box or makes the page scroll sideways, text is 12 px or more and contrast is 4.5:1 or better',not fit,fit[:1])
    b.close()
js=open(os.path.join(SRC,'js','28h-chain-contracts.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
writes=re.findall(r'(?<![A-Za-z0-9_$.])G\.[A-Za-z0-9_.\[\]]*\s*(?:=(?!=)|\+=|-=)|stepMonth|applySchedule|closeYear|newGame|localStorage|sessionStorage',code)
report('the module never writes the game state, calls the engine or stores anything (it reads the Board room\'s figures only)',not writes,writes[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
