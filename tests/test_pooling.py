"""A3, the pooling card: it is closed until opened; its numbers are the standard formulas applied to the live design; they agree with thousands of simulated
worlds from the game's own demand model; it updates as options change; the Board room sentence tells the truth about the player's own year;
it never changes the game; it fits and stays readable at every size and colour scheme."""
import json,math,os,tempfile
from playwright.sync_api import sync_playwright
from common import *
html=open(os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html'),encoding='utf-8').read()
hook="window.__vc={flowCalc,";assert html.count(hook)==1
scratch=os.path.join(tempfile.gettempdir(),'gf_pool_scratch.html')
open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={poolCalc,POOL,benchD,realized,demandAt,OPTS,SUPS0,calcDesign:calcDesign,flowCalc,"))
SCR='file://'+scratch
def comb(cvC,cvT,muC,muT,rho=0):a=cvC*muC;b=cvT*muT;return math.sqrt(a*a+b*b+2*rho*a*b)/(muC+muT)
def pct(v,d=1):return f'{v*100:.{d}f}%'
CHK="""(sel)=>{const W=document.documentElement.clientWidth,c=document.querySelector(sel);if(!c)return null;let out=0;c.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&b.right>W+1&&!e.closest('.scroll,table'))out++;});
 const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);const a=m[1].split(/[ ,\\/]+/).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};
 const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
 const bgOf=e=>{let n=e;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c.a>0.9)return c;n=n.parentElement}return {r:255,g:255,b:255}};
 let worst=99,minf=99;c.querySelectorAll('*').forEach(e=>{if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const fg=parse(getComputedStyle(e).color),bg=bgOf(e),l1=lum(fg),l2=lum(bg),cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);if(cr<worst)worst=cr;minf=Math.min(minf,parseFloat(getComputedStyle(e).fontSize));});
 return {out,scroll:document.documentElement.scrollWidth>W,worst:+worst.toFixed(1),minf:+minf.toFixed(1)}}"""
def design_page(pg,url,seed='a3build',opts=None,help=2):
    pg.goto(url);pg.wait_for_timeout(450)
    pg.evaluate("({s,h})=>{window.__vc.newGame({events:false,help:h,seed:s,track:'analyst',fire:false});window.__vc.render();}",{'s':seed,'h':help});pg.wait_for_timeout(250)
    if opts is not None:pg.evaluate("o=>{const G=window.__vc.G();G.opts=o;window.__vc.render();}",opts);pg.wait_for_timeout(250)
with sync_playwright() as p:
    b=p.chromium.launch()
    # ---- the card: closed by default, opens by mouse and by keyboard, builds only when opened
    pg=b.new_page(viewport={'width':1280,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
    design_page(pg,PREVIEW)
    closed=pg.evaluate("!document.querySelector('#poolCard').open&&!document.querySelector('#poolBody').innerHTML.trim()")
    pg.focus('#poolCard > summary');pg.keyboard.press('Enter');pg.wait_for_timeout(250);o1=pg.evaluate("document.querySelector('#poolCard').open&&document.querySelectorAll('#poolBody .pl-sec').length")
    pg.keyboard.press('Space');pg.wait_for_timeout(150);shut=pg.evaluate("!document.querySelector('#poolCard').open");pg.keyboard.press('Space');pg.wait_for_timeout(250)
    report('the card is closed until opened and draws nothing while closed; Enter and Space open and close it; open it shows four parts',closed and o1==4 and shut,f'sections {o1}')
    # ---- every figure is the standard formula applied to the live design
    pg2=b.new_page(viewport={'width':1280,'height':900});design_page(pg2,SCR);pg2.click('#poolCard > summary');pg2.wait_for_timeout(300)
    c=pg2.evaluate("(()=>{const r=window.__vc.poolCalc();return {mu:r.mu,cv:r.cv,together:r.together,cap:r.cap,time:r.time,mod:{together:r.mod.together,bench:r.mod.bench,fee:r.mod.fee}}})()")
    f=comb(c['cv']['C'],c['cv']['T'],c['mu']['C'],c['mu']['T']);z=1.645;sdC=c['cv']['C']*c['mu']['C'];sdT=c['cv']['T']*c['mu']['T']
    sep=c['mu']['C']+z*sdC+c['mu']['T']+z*sdT;pool=c['mu']['C']+c['mu']['T']+z*math.sqrt(sdC**2+sdT**2)
    report('the card\'s figures are the textbook formulas (combined spread, 95% capacity separate and pooled, season noise) applied to the design in front of the player',abs(c['together']-f)<1e-12 and abs(c['cap']['sep']-sep)/sep<0.005 and abs(c['cap']['pool']-pool)/pool<0.005 and abs(c['time']['season']-0.06/math.sqrt(6))<1e-12,f"together {pct(f)}, capacity {sep:.1f}k vs {pool:.1f}k, season {pct(0.06/math.sqrt(6),2)}")
    txt=pg2.inner_text('#poolBody')
    shown=[pct(c['cv']['C'],0),pct(c['cv']['T'],0),pct(f,1),f"{c['cap']['sep']:.1f}k",f"{c['cap']['pool']:.1f}k",pct(c['cap']['save']/c['cap']['sep'],1),'6.0%',pct(0.06/math.sqrt(6),1)]
    miss=[s for s in shown if s not in txt]
    report('every one of those figures is on screen, to the precision shown',not miss,f'missing {miss}' if miss else f'{len(shown)} figures found')
    # ---- the formulas against the engine's own worlds
    sim=pg2.evaluate("""(N)=>{const vc=window.__vc,D0=vc.calcDesign([],0),L=[],ev=[],err={C:[],T:[]};let ratio=null,rmax=0;
      for(let i=0;i<N;i++){vc.newGame({events:false,help:0,seed:'poolt'+i,track:'analyst',fire:false});const g=vc.G(),w=g.world.years[0];const l=vc.realized(D0,w);L.push([l.C,l.T]);ev.push([w.eps.C,w.eps.T]);
        ['C','T'].forEach(k=>{let tot=0;for(let t=3;t<=8;t++)tot+=(1+0.06*w.eta[k][t]);err[k].push(tot/6-1);});
        if(i<40){g.opts=[];g.D=D0;g.L=l;for(const k of ['C','T'])for(let t=3;t<=8;t++){const e=w.eta[k][t];if(Math.abs(e)>0.2){const r=(vc.demandAt(k,t)/g.L[k]-1)/e;rmax=Math.max(rmax,Math.abs(r-0.06));}}}}
      const mean=a=>a.reduce((s,v)=>s+v,0)/a.length,sd=a=>{const m=mean(a);return Math.sqrt(a.reduce((s,v)=>s+(v-m)*(v-m),0)/(a.length-1))};
      const q=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor(p*a.length)];const nC=L.map(l=>l[0]),nT=L.map(l=>l[1]),nB=L.map(l=>l[0]+l[1]);
      return {C:sd(L.map(l=>l[0]/D0.C.mu-1)),T:sd(L.map(l=>l[1]/D0.T.mu-1)),B:sd(L.map(l=>(l[0]+l[1])/(D0.C.mu+D0.T.mu)-1)),sep:q(nC,0.95)+q(nT,0.95),pool:q(nB,0.95),season:sd(err.C),monthRatioErr:rmax}}""",2000)
    pg2.evaluate("window.__vc.newGame({events:false,help:2,seed:'a3build',track:'analyst',fire:false});window.__vc.render()")
    base=pg2.evaluate("(()=>{const D=window.__vc.calcDesign([],0);return {cvC:D.C.cv,cvT:D.T.cv,muC:D.C.mu,muT:D.T.mu}})()");fb=comb(base['cvC'],base['cvT'],base['muC'],base['muT']);sdc=base['cvC']*base['muC'];sdt=base['cvT']*base['muT'];fsep=base['muC']+base['muT']+z*(sdc+sdt);fpool=base['muC']+base['muT']+z*math.sqrt(sdc**2+sdt**2)
    report('formula against 2,000 simulated worlds: the two bikes together (within 0.4 points)',abs(sim['B']-fb)<0.004,f"formula {pct(fb,2)} vs simulation {pct(sim['B'],2)}; alone {pct(sim['C'])} and {pct(sim['T'])}")
    report('formula against the simulation: 95% capacity, separate and pooled (within 1.5k), and pooling saves capacity in the simulation too',abs(sim['sep']-fsep)<1.5 and abs(sim['pool']-fpool)<1.5 and sim['pool']<sim['sep'],f"separate {sim['sep']:.1f}k vs {fsep:.1f}k formula; pooled {sim['pool']:.1f}k vs {fpool:.1f}k")
    th=0.06/math.sqrt(6)
    report('the six-month season noise matches the simulation (within 4%), and the 6% the card quotes is the number the engine uses',abs(sim['season']-th)/th<0.04 and sim['monthRatioErr']<1e-9,f"simulated {pct(sim['season'],2)} vs theory {pct(th,2)}; engine noise differs from 6% by {sim['monthRatioErr']:.1e}")
    # ---- it updates as the player's choices change, with the card still open
    mod=pg2.evaluate("window.__vc.OPTS.findIndex(o=>o.n==='Modular frame')");seed=None
    for s in ['a3build']+[f'mm{i}' for i in range(30)]:
        pg2.evaluate("s=>{window.__vc.newGame({events:false,help:2,seed:s,track:'analyst',fire:false});window.__vc.render()}",s)
        if pg2.evaluate("m=>window.__vc.G().menu.includes(m)",mod):seed=s;break
    pg2.click('#poolCard > summary') if not pg2.evaluate("document.querySelector('#poolCard').open") else None;pg2.wait_for_timeout(250)
    before=pg2.inner_text('#poolBody');pg2.click(f'#oc{mod}');pg2.wait_for_timeout(300)
    d=pg2.evaluate("(()=>{const D=window.__vc.calcDesign(window.__vc.G().opts,window.__vc.G().y);return {C:D.C.cv,T:D.T.cv,mC:D.C.mu,mT:D.T.mu,open:document.querySelector('#poolCard').open}})()");after=pg2.inner_text('#poolBody')
    row=pg2.evaluate("[...document.querySelectorAll('#dsum tr')].find(r=>r.textContent.includes('Typical forecast error')).textContent")
    exp=pct(comb(d['C'],d['T'],d['mC'],d['mT']),1)
    report('choosing the Modular frame updates the open card at once: the combined spread follows the design, and it agrees with the design table beside it',d['open'] and before!=after and exp in after and pct(d['C'],0) in row and pct(d['T'],0) in row and 'You have chosen it' in after,f"seed {seed}: together now {exp}")
    # ---- the slider
    res=[]
    pg2.focus('#plRho')
    for rho in (-1,0,1):
        pg2.evaluate("r=>{const e=document.querySelector('#plRho');e.value=r;e.dispatchEvent(new Event('input',{bubbles:true}))}",rho);pg2.wait_for_timeout(150)
        dd=pg2.evaluate("(()=>{const D=window.__vc.calcDesign(window.__vc.G().opts,window.__vc.G().y);return [D.C.cv,D.T.cv,D.C.mu,D.T.mu]})()");e=pct(comb(dd[0],dd[1],dd[2],dd[3],rho),1)
        res.append((rho,e in pg2.inner_text('#poolBody'),e,pg2.evaluate("document.activeElement.id")))
    pg2.evaluate("r=>{const e=document.querySelector('#plRho');e.value=r;e.dispatchEvent(new Event('input',{bubbles:true}))}",0);pg2.focus('#plRho');v0=pg2.evaluate("+document.querySelector('#plRho').value")
    for _ in range(4):pg2.keyboard.press('ArrowRight')
    pg2.wait_for_timeout(200);v1=pg2.evaluate("+document.querySelector('#plRho').value");f1=pg2.evaluate("document.activeElement.id")
    report('the relationship slider moves the "together" bar to the formula value at -1, 0 and +1, keeps focus while it is used, and the arrow keys move it',all(r[1] for r in res) and all(r[3]=='plRho' for r in res) and v1>v0 and f1=='plRho',str(res)+f' arrows: {v0} -> {v1}, focus on {f1}')
    # ---- the base outlines, the changes, and what each option does: every figure recomputed independently from the engine
    def pts(d):return 'same' if abs(d*100)<0.05 else ('+' if d>0 else '\u2212')+f'{abs(d*100):.1f} pts'
    EXPECT="""(()=>{const vc=window.__vc,G=vc.G(),y=G.y,eff=D=>{const o={};for(const k of ['C','T']){let m=0,m2=0,W=0;const a=0.35,cv=D[k].cv;for(let z=-9;z<=9;z+=0.0005){const w=Math.exp(-0.5*z*z),x=Math.max(a,1+cv*z);W+=w;m+=w*x;m2+=w*x*x;}m/=W;m2/=W;const s=Math.sqrt(m2-m*m);o[k]={mu:D[k].mu*m,cv:s/m};}return o;},   /* what the game really draws: a normal draw floored at 35% of expectation, integrated numerically */
      cd=o=>eff(vc.calcDesign(o,y)),cb=(D)=>{const a=D.C.cv*D.C.mu,b=D.T.cv*D.T.mu;return Math.sqrt(a*a+b*b)/(D.C.mu+D.T.mu)};
      const cur=cd(G.opts),base=cd([]);const opts=G.opts.map(i=>{const w=cd(G.opts.filter(x=>x!==i));return {n:vc.OPTS[i].n,dC:cur.C.cv-w.C.cv,dT:cur.T.cv-w.T.cv,dG:cb(cur)-cb(w)}});
      return {cur:{C:cur.C.cv,T:cur.T.cv,G:cb(cur)},base:{C:base.C.cv,T:base.T.cv,G:cb(base)},opts,n:G.opts.length}})()"""
    READ="""(()=>{const bars=[...document.querySelectorAll('#poolBody .pl-bars')];const g1=[...bars[0].querySelectorAll('.pl-bar')];
      const info=g1.map(b=>({small:b.querySelector('.pl-val small').textContent.trim(),ghost:parseFloat(b.querySelector('.pl-ghost').style.width),fill:parseFloat(b.querySelector('.pl-track i').style.width)}));
      const widths=bars.map(bb=>[...bb.querySelectorAll('.pl-track')].map(t=>Math.round(t.getBoundingClientRect().width*10)/10));
      const rows=[...document.querySelectorAll('#poolBody .pl-opts tr')].slice(1).map(r=>[...r.children].map(c=>c.textContent.trim()));const none=!!document.querySelector('#poolBody .pl-none');
      return {info,widths,rows,none}})()"""
    def verify(q,label):
        e=q.evaluate(EXPECT);r=q.evaluate(READ);bad=[]
        for k,(nm,key) in enumerate((('Commuter','C'),('Trail','T'),('Together','G'))):
            want=f"base \u00b1{e['base'][key]*100:.{0 if key!='G' else 1}f}% \u00b7 {pts(e['cur'][key]-e['base'][key])}"
            if r['info'][k]['small']!=want:bad.append((label,nm,r['info'][k]['small'],want))
            ratio=r['info'][k]['ghost']/r['info'][k]['fill'];exp=e['base'][key]/e['cur'][key]
            if abs(ratio-exp)/exp>0.01:bad.append((label,nm,'outline length',round(ratio,3),round(exp,3)))
        if any(len(set(w))!=1 for w in r['widths']):bad.append((label,'bars are not on one scale',r['widths']))
        if e['n']==0:
            if not r['none']:bad.append((label,'no message when no options'))
        else:
            body=r['rows'][:-1];tot=r['rows'][-1]
            if len(body)!=e['n']:bad.append((label,'rows',len(body),e['n']))
            for row,o in zip(body,e['opts']):
                if row!=[o['n'],pts(o['dC']),pts(o['dT']),pts(o['dG'])]:bad.append((label,row,[o['n'],pts(o['dC']),pts(o['dT']),pts(o['dG'])]))
            wt=['All your options',pts(e['cur']['C']-e['base']['C']),pts(e['cur']['T']-e['base']['T']),pts(e['cur']['G']-e['base']['G'])]
            if tot!=wt:bad.append((label,tot,wt))
        return bad
    design_page(pg2,SCR,seed='a3build');pg2.click('#poolCard > summary');pg2.wait_for_timeout(250)
    menu=pg2.evaluate("window.__vc.G().menu");allbad=[];steps=[]
    allbad+=verify(pg2,'no options');steps.append('none')
    for i in menu[:3]:                       # now choose options one at a time by clicking them, as a player does, and check after every click
        pg2.click(f'#oc{i}');pg2.wait_for_timeout(250);allbad+=verify(pg2,f'after choosing option {i}');steps.append(f'+{i}')
    pg2.click(f'#oc{menu[0]}');pg2.wait_for_timeout(250);allbad+=verify(pg2,'after removing the first');steps.append(f'-{menu[0]}')
    report('base outlines and changes: after every click on an option, each bar\'s base value, its change in points, the length of the dashed outline, the per-option table and the total row all equal an independent recalculation from the engine; the bars share one scale',not allbad,f"steps {steps}; problems {allbad[:2] or 'none'}")
    mod=pg2.evaluate("window.__vc.OPTS.findIndex(o=>o.n==='Modular frame')")
    for sd in ['a3build']+[f'mm{i}' for i in range(30)]:
        design_page(pg2,SCR,seed=sd)
        if pg2.evaluate("m=>window.__vc.G().menu.includes(m)",mod):break
    pg2.click('#poolCard > summary');pg2.wait_for_timeout(250);pg2.click(f'#oc{mod}');pg2.wait_for_timeout(250);vm=verify(pg2,'Modular frame only');r=pg2.evaluate(READ)
    report('choosing only the Modular frame: both bikes and the total move below their base outlines (green, with a minus sign)',not vm and r['info'][0]['small'].endswith('\u22125.0 pts') and r['info'][2]['small'].endswith('pts') and '\u2212' in r['info'][2]['small'],f"{r['info'][0]['small']} | {r['info'][2]['small']}")
    cap=pg2.evaluate("(()=>{const bars=[...document.querySelectorAll('#poolBody .pl-bars')][1];return [...bars.querySelectorAll('.pl-bar')].map(b=>b.querySelector('.pl-val').textContent.trim())})()");pc_=pg2.evaluate("(()=>{const r=window.__vc.poolCalc();return [r.cap.sep,r.cap.pool,r.base.cap.sep,r.base.cap.pool]})()")
    okc=all(f"base {pc_[2+i]:.1f}k" in cap[i] and f"{pc_[i]:.1f}k a month" in cap[i] for i in (0,1))
    report('the capacity bars show the current figure and the base figure with the change, from the engine',okc,str(cap))
    # ---- it never changes the game
    snap=lambda q:q.evaluate("JSON.stringify(window.__vc.G(),(k,v)=>k==='ui'?undefined:v)")
    design_page(pg2,SCR);a=snap(pg2);pg2.click('#poolCard > summary');pg2.wait_for_timeout(200)
    for rho in (0.5,-0.5,0):pg2.evaluate("r=>{const e=document.querySelector('#plRho');e.value=r;e.dispatchEvent(new Event('input',{bubbles:true}))}",rho)
    pg2.click('#poolCard > summary');pg2.wait_for_timeout(150);bb=snap(pg2)
    report('opening, closing and using the slider leaves the whole game state unchanged',a==bb)
    pg2.close()
    # ---- the Board room sentence tells the truth about the player's own year
    PLAN="""()=>{const vc=window.__vc,G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();vc.applySchedule(0,0,3,38,12);vc.applySchedule(1,0,6,28,14);vc.runToEnd();vc.render();}"""
    kinds={'opposite':None,'same':None,'small':None};texts={}
    for i in range(60):
        pg3=b.new_page(viewport={'width':1280,'height':900});design_page(pg3,SCR,seed=f'yr{i}');pg3.evaluate(PLAN);pg3.wait_for_timeout(150);pg3.click('#close');pg3.wait_for_selector('#nxt');pg3.wait_for_timeout(200)
        if not pg3.evaluate("document.querySelector('#flowCardB').open"):pg3.click('#flowCardB > summary')
        pg3.wait_for_timeout(150);t=pg3.inner_text('#flowBodyB .fl-dem') if pg3.locator('#flowBodyB .fl-dem').count() else ''
        e=pg3.evaluate("(()=>{const G=window.__vc.G(),m=6;const k=['C','T'];const miss=k.map(x=>G.acc.dem[x]/(G.fc[x]*m)-1);const tot=(G.acc.dem.C+G.acc.dem.T)/((G.fc.C+G.fc.T)*m)-1;return {miss,tot}})()")
        kind='small' if max(abs(e['miss'][0]),abs(e['miss'][1]))<0.03 else 'opposite' if e['miss'][0]*e['miss'][1]<0 else 'same'
        if kinds[kind] is None:kinds[kind]=(i,e);texts[kind]=t
        pg3.close()
        if all(kinds.values()):break
    sg=lambda v:('+' if v>=0 else '\u2212')+f'{abs(v)*100:.0f}%'
    ok_opp=False
    if kinds['opposite']:
        e=kinds['opposite'][1];t=texts['opposite'];cancel=abs(e['tot'])<max(abs(e['miss'][0]),abs(e['miss'][1]))
        ok_opp=('pooling at work' in t and sg(e['miss'][0]) in t and sg(e['miss'][1]) in t and sg(e['tot']) in t) if cancel else ('pooling at work' not in t)
    ok_same=bool(kinds['same']) and 'same direction' in texts['same'] and 'pooling at work' not in texts['same']
    ok_small=bool(kinds['small']) and 'pooling' not in texts['small']
    report("Board room sentence: when the bikes missed in opposite directions it names both misses and the total (numbers recomputed independently); when both missed the same way it says there was little to cancel; when both misses were small it says nothing",ok_opp and ok_same and ok_small,f"opposite year {kinds['opposite'][0] if kinds['opposite'] else None}, same-direction year {kinds['same'][0] if kinds['same'] else None}, small-miss year {kinds['small'][0] if kinds['small'] else None}")
    # ---- layout, readability, spacing
    rows=[];allok=True
    for w,scheme,size in ((1280,'dark','100'),(768,'light','100'),(390,'light','100'),(390,'dark','150'),(320,'dark','100')):
        ctx=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);q=ctx.new_page();e2=[];q.on('pageerror',lambda e:e2.append(str(e)[:100]))
        design_page(q,PREVIEW);q.evaluate("s=>{document.documentElement.dataset.size=s}",size);q.wait_for_timeout(200)
        q.evaluate("o=>{window.__vc.G().opts=o;window.__vc.render();}",[0,2]);q.wait_for_timeout(250);q.click('#poolCard > summary');q.wait_for_timeout(300);r=q.evaluate(CHK,'#poolBody');fit=q.evaluate("(()=>{const t=document.querySelector('#poolBody .pl-opts').closest('.tblwrap');return t.scrollWidth<=t.clientWidth+1})()");gap=q.evaluate("(()=>{const h=document.querySelector('#poolD').getBoundingClientRect(),all=[...document.querySelectorAll('.room>.split *')].filter(e=>{const r=e.getBoundingClientRect();return r.height>20&&r.width>150&&(e.matches('.card,.opts,.actions')||e.id==='comm')&&!e.closest('#poolD')&&e.id!=='poolD'});const above=all.filter(e=>e.getBoundingClientRect().bottom<=h.top+1).map(e=>e.getBoundingClientRect().bottom),below=all.filter(e=>e.getBoundingClientRect().top>=h.bottom-1).map(e=>e.getBoundingClientRect().top);return [Math.round(h.top-Math.max(...above)),Math.round(Math.min(...below)-h.bottom)]})()")
        good=r['out']==0 and not r['scroll'] and r['worst']>=4.5 and r['minf']>=12*(1.5 if size=='150' else 1)-0.01 and not e2 and gap==[24*(1.5 if size=='150' else 1)]*2 and (fit or (w==320 or size=='150'))
        allok&=good;rows.append(f"{w}px {scheme} text {size}%: contrast {r['worst']}:1, smallest text {r['minf']}px, past edge {r['out']}, sideways scroll {r['scroll']}, gaps above and below {gap}, errors {e2} -> {'ok' if good else 'PROBLEM'}");ctx.close()
    report('layout: nothing past the edge, contrast at least 4.5:1, text at least 12px (18px at 150%), 24px (36px at 150% text, because spacing scales with the text) above and below the card, at five size/colour/text-size combinations',allok,' | '.join(rows))
    acc=pg.evaluate("""()=>({label:!!document.querySelector('label[for=plRho]'),described:document.querySelector('#plRho').getAttribute('aria-describedby')==='plRhoOut',cap:!!document.querySelector('#poolBody table caption'),th:document.querySelectorAll('#poolBody table th[scope=col]').length>=3,summary:document.querySelector('#poolCard>summary').tagName})""")
    report('accessibility: a native summary, a labelled and described slider, a captioned table with scoped headers, no colour-only information (every bar carries its value as text)',acc['label'] and acc['described'] and acc['cap'] and acc['th'] and acc['summary']=='SUMMARY' and not errs,str(acc))
    b.close()
finish()
