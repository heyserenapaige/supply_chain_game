#!/usr/bin/env python3
"""Checks for the Guide block "How much to order every month" (the textbook's order-up-to model, Chapter 16; Package C, R32, chunk O1). Display only (js/28j-order-up-to.js).

(1) The block is in the Guide after the vendor-managed inventory block, with four labelled sliders each with its reading, a button in the bar of names, its three glossary words once each, and its Updates entry.
(2) Every figure shown (the three headline numbers and the eleven rows of the step-by-step table) equals an independent recalculation written here with its own normal distribution, at 130 settings: the corners of
every slider and 100 random settings.
(3) The 24 months of the chart (demand and the stock at each month end) equal an independent copy of the seeded generator written here (mulberry32 with Box-Muller normals), the table behind the chart carries the same
figures, the chart has 24 bars and one red dot for each month that ran short, and the sentence under it counts them.
(4) The formulas are a fair description of the policy itself: a simulation of 200,000 months that actually places orders, waits out the lead time and carries backorders agrees with the model on the in-stock probability
(within half a point), the average stock on the shelf (3%), the average on order (1%), the average backorders (8%) and the fill rate (0.3 points); and each month's order equals the previous month's demand.
(5) The theory holds in what is shown: the level, the safety stock and the months of stock rise with the lead time, the unpredictability and the in-stock probability; safety stock scales with the square root of lead time + 1.
(6) Fit and contrast from 320 to 1280 px, light and dark; the chart stays inside its card.   (7) The module never touches the game state or storage.   (8) No page errors.
Run:  python3 tests/test_orderupto.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,re,math,random
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME='file://'+os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
Phi=lambda z:0.5*(1+math.erf(z/math.sqrt(2)));phi=lambda z:math.exp(-z*z/2)/math.sqrt(2*math.pi)
G=lambda z:z*Phi(z)+phi(z);Lz=lambda z:phi(z)-z*(1-Phi(z))
def zof(p):
    lo,hi=-6.0,6.0
    for _ in range(100):
        m=(lo+hi)/2
        if Phi(m)<p:lo=m
        else:hi=m
    return (lo+hi)/2
def model(mu,cv,l,p):
    sig=cv*mu;sP=sig*math.sqrt(l+1);z=zof(p);cover=mu*(l+1);ss=z*sP;S=cover+ss;shelf=sP*G(z);back=sP*Lz(z);pipe=mu*l;fill=1-back/mu;months=(shelf+pipe)/mu
    return dict(cover=cover,sP=sP,z=z,S=S,ss=ss,shelf=shelf,pipe=pipe,back=back,fill=fill*100,months=months,turns=12/months)
M32=0xFFFFFFFF
def imul(a,b):return (a*b)&M32
def mulberry(seed):
    st=[seed&M32]
    def rnd():
        st[0]=(st[0]+0x6D2B79F5)&M32;a=st[0];t=imul(a^(a>>15),1|a);t=((t+imul(t^(t>>7),61|t))&M32)^t
        return ((t^(t>>14))&M32)/4294967296
    return rnd
def series(mu,cv,l,S):
    rnd=mulberry(20262711)
    def nrm():
        u=max(rnd(),1e-12);v=rnd();return math.sqrt(-2*math.log(u))*math.cos(2*math.pi*v)
    D=[max(0.0,mu*(1+cv*nrm())) for _ in range(24+l)];dem=[];net=[]
    for m in range(24):
        j=m+l;dem.append(D[j]);net.append(S-sum(D[j-l:j+1]))
    return dem,net
def policy_sim(mu,cv,l,p,months=200000,seed=11):
    """A simulation that does what the policy does: order up to S each month, wait l months for it to arrive, carry backorders."""
    m=model(mu,cv,l,p);S=m['S'];rng=random.Random(seed);net=S-mu*l;pipe=[mu]*l;orders=[];dems=[]
    inst=shelf=back=onord=0.0;n=0;prev=mu
    for t in range(months+30):
        ip=net+sum(pipe);q=max(0.0,S-ip) if t>=30 else mu;pipe.append(q)    # the order placed this month
        arrive=pipe.pop(0);net+=arrive;d=max(0.0,rng.gauss(mu,cv*mu));net-=d
        if t>=30:
            n+=1;inst+=1 if net>=0 else 0;shelf+=max(net,0);back+=max(-net,0);onord+=sum(pipe);orders.append(q);dems.append(d)
    return dict(inst=inst/n,shelf=shelf/n,back=back/n,onord=onord/n,orders=orders,dems=dems,fill=1-(back/n)/mu)
def num(t):return float(re.sub(r'[^0-9.\-]','',t.replace('\u2212','-')))
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1100,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);c.add_init_script("window.GF_FLAT=true");pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        pg.goto(GAME);pg.wait_for_timeout(450);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500);return c,pg
    c,pg=page()
    info=pg.evaluate("""()=>({card:!!document.getElementById('g-oup'),after:(()=>{const a=document.getElementById('g-vmi'),b=document.getElementById('g-oup');return !!(a&&b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING))})(),
      sliders:['ouMu','ouCv','ouL','ouP'].every(i=>{const e=document.getElementById(i),l=document.querySelector('label[for='+i+']'),o=document.querySelector('output[for='+i+']');return !!(e&&e.type==='range'&&l&&l.textContent.length>8&&o&&o.textContent.length>1)}),nav:[...document.querySelectorAll('nav.gframe-nav button')].some(x=>x.textContent==='Order-up-to')})""")
    gl=pg.evaluate("()=>document.getElementById('g-gloss')?document.getElementById('g-gloss').innerText:''");cnt=[len(re.findall(r'(?m)^'+re.escape(t)+r'\s*$',gl)) for t in ('Order-up-to level','Safety stock','Inventory position')]
    upd=pg.evaluate("()=>document.getElementById('g-changes')?document.getElementById('g-changes').textContent:''")
    report('the block is in the Guide after the vendor-managed inventory block, with four labelled sliders, a button in the bar of names, its three glossary words once each, and its Updates entry',
      info['card'] and info['after'] and info['sliders'] and info['nav'] and cnt==[1,1,1] and 'A guide block on the order-up-to model' in upd,{**{k:info[k] for k in ('card','after','sliders','nav')},'gloss':cnt})
    def setv(id,v):pg.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[id,str(v)])
    def facts():return pg.evaluate("()=>[...document.querySelectorAll('#ouG .pq-f b')].map(x=>x.textContent)"),pg.evaluate("()=>[...document.querySelectorAll('#ouG .ou-tbl tbody tr')].map(r=>r.children[2].textContent)")
    rnd=random.Random(5);grid=[]
    for mu in (20,100):
        for cv in (5,40):
            for l in (0,6):
                for pp in (80,99.5):grid.append((mu,cv,l,pp))
    for _ in range(114):grid.append((rnd.choice(range(20,101,5)),rnd.randint(5,40),rnd.randint(0,6),rnd.choice([80+0.5*i for i in range(40)])))
    bad=[]
    for mu,cv,l,pp in grid:
        setv('ouMu',mu);setv('ouCv',cv);setv('ouL',l);setv('ouP',pp);pg.wait_for_timeout(15)
        f,rows=facts();m=model(mu,cv/100,l,pp/100);v=[num(r) for r in rows]
        exp=[m['cover'],m['sP'],m['z'],m['S'],m['ss'],m['shelf'],m['pipe'],m['back'],m['fill'],m['months'],m['turns']];tol=[0.06,0.06,0.006,0.06,0.06,0.06,0.06,0.06,0.06,0.06,0.06]
        ok=len(v)==11 and all(abs(a-e)<=t for a,e,t in zip(v,exp,tol)) and abs(num(f[0])-m['S'])<=0.06 and abs(num(f[1])-m['ss'])<=0.06 and abs(num(f[2])-m['fill'])<=0.06
        if not ok:bad.append(((mu,cv,l,pp),f,v,[round(x,3) for x in exp]))
    report('every figure shown (the three headline numbers and the eleven rows of the step-by-step table) equals the independent recalculation, at %d settings (the corners of every slider and 114 random ones)'%len(grid),not bad and len(grid)==130,bad[:1] or f'{len(grid)} settings')
    # the chart
    cbad=[]
    for mu,cv,l,pp in ((50,20,2,95),(100,40,6,80),(20,5,0,99.5),(75,30,3,90),(35,15,1,85)):
        setv('ouMu',mu);setv('ouCv',cv);setv('ouL',l);setv('ouP',pp);pg.wait_for_timeout(30)
        m=model(mu,cv/100,l,pp/100);dem,net=series(mu,cv/100,l,m['S'])
        got=pg.evaluate("""()=>{const rows=[...document.querySelectorAll('#ouG details.pq-alt tbody tr')].map(r=>[...r.children].map(c=>c.textContent));const svg=document.querySelector('#ouG .ou-svg');return {rows,rects:svg.querySelectorAll('rect').length,dots:svg.querySelectorAll('circle').length,red:[...svg.querySelectorAll('circle')].filter(c=>c.getAttribute('r')==='4.6').length,cap:document.querySelector('#ouG .ou-chart .cap').textContent,aria:svg.getAttribute('aria-label')}}""")
        short=sum(1 for x in net if x<0)
        okrows=len(got['rows'])==24 and all(abs(num(r[1])-d)<=0.06 and abs(num(r[2])-x)<=0.06 for r,d,x in zip(got['rows'],dem,net))
        okcap=((f"In {short} of these 24 months stock ran short" in got['cap']) if short else ('No month ran short' in got['cap'])) and f"ran short in {short} of the 24" in got['aria']
        if not(okrows and got['rects']==24 and got['dots']==24 and got['red']==short and okcap):cbad.append(((mu,cv,l,pp),okrows,got['rects'],got['dots'],got['red'],short,okcap))
    report('the 24 months of the chart equal an independent copy of the seeded generator, the table behind it carries the same figures, there are 24 bars and one red dot per month that ran short, and the sentence counts them',not cbad,cbad[:1] or '5 settings, 24 months each')
    # the policy
    sbad=[];sims=[]
    for mu,cv,l,pp in ((50,.20,2,.95),(50,.30,0,.90),(80,.25,4,.98),(30,.15,6,.85)):
        m=model(mu,cv,l,pp);s=policy_sim(mu,cv,l,pp)
        orders_eq=max(abs(s['orders'][i]-s['dems'][i-1]) for i in range(1,len(s['orders'])))<1e-6
        ok=abs(s['inst']-pp)<=0.005 and abs(s['shelf']/m['shelf']-1)<=0.03 and abs(s['onord']/m['pipe']-1)<=0.01 if l>0 else abs(s['inst']-pp)<=0.005 and abs(s['shelf']/m['shelf']-1)<=0.03
        ok=ok and abs(s['back']/m['back']-1)<=0.08 and abs(s['fill']-m['fill']/100)<=0.003 and orders_eq
        sims.append((mu,cv,l,pp,round(s['inst'],4),round(s['shelf']/m['shelf'],3),round(s['back']/m['back'],3),orders_eq))
        if not ok:sbad.append(sims[-1])
    report('a simulation of the policy itself (orders placed, a lead time waited out, backorders carried; 200,000 months) agrees with the formulas on the in-stock probability, the stock on the shelf, the stock on order, the backorders and the fill rate, and each order equals the previous month\'s demand',not sbad,sbad[:2] or sims)
    # properties
    base=dict(mu=50,cv=.20,l=2,p=.95)
    def mm(**k):a=dict(base);a.update(k);return model(a['mu'],a['cv'],a['l'],a['p'])
    up=lambda key,vals,field:all(mm(**{key:x})[field]<mm(**{key:y})[field] for x,y in zip(vals,vals[1:]))
    ratio=mm(l=3)['ss']/mm(l=0)['ss']
    report('the theory holds: the level, the safety stock and the months of stock rise with the lead time, the unpredictability and the in-stock probability, and safety stock scales with the square root of lead time + 1',
      all(up(k,v,f) for k,v in (('l',[0,2,4,6]),('cv',[.1,.2,.3,.4]),('p',[.8,.9,.95,.99])) for f in ('S','ss','months')) and abs(ratio-2.0)<1e-9,{'ratio':round(ratio,6)})
    c.close()
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.getElementById('g-oup');let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,li,td,th,summary,span,b,label,output,h2,h3').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      r.querySelectorAll('.scroll').forEach(t=>{const tb=t.getBoundingClientRect();[...t.querySelectorAll('th,td')].forEach(c=>{if(c.getBoundingClientRect().right>tb.right+1)over.push(c.textContent.trim().slice(0,12))})});
      const sv=r.querySelector('.ou-svg').getBoundingClientRect(),cd=r.getBoundingClientRect();if(sv.right>cd.right+1||sv.width<200)over.push('chart');if(cd.right>innerWidth+1)over.push('box');
      return {worst:+worst.toFixed(2),small,bad,over,page:document.documentElement.scrollWidth>innerWidth+1}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            c,q=page(w,scheme)
            for mu,cv,l,pp in ((50,20,2,95),(100,40,6,80),(20,5,0,99.5)):
                for i,x in (('ouMu',mu),('ouCv',cv),('ouL',l),('ouP',pp)):q.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[i,str(x)])
                q.wait_for_timeout(100);r=q.evaluate(CHK)
                if r['bad'] or r['over'] or r['page'] or r['small']<11.9 or r['worst']<4.5:fit.append((scheme,w,(mu,cv,l,pp),r))
            c.close()
    report('from 320 to 1280 px, light and dark, at three slider settings: the chart stays inside its card, nothing runs past its box or makes the page scroll sideways, text is 12 px or more and contrast is 4.5:1 or better',not fit,fit[:1])
    # the chart's labels are readable on a phone and follow the text-size setting
    lab=[]
    for w in (320,390,768):
        c,q=page(w,'light')
        r=q.evaluate("""()=>{const svg=document.querySelector('#ouG .ou-svg'),vb=svg.viewBox.baseVal.width,bw=svg.getBoundingClientRect().width,fs=[...svg.querySelectorAll('text')].map(t=>parseFloat(t.getAttribute('font-size')));return {scale:bw/vb,fs:Math.min(...fs)}}""")
        q.evaluate("()=>{document.documentElement.style.fontSize='24px'}");q.wait_for_timeout(300)
        r2=q.evaluate("""()=>{const svg=document.querySelector('#ouG .ou-svg'),fs=[...svg.querySelectorAll('text')].map(t=>parseFloat(t.getAttribute('font-size')));return {fs:Math.min(...fs),scale:svg.getBoundingClientRect().width/svg.viewBox.baseVal.width}}""")
        if not(0.97<=r['scale']<=1.03 and r['fs']>=11.9 and r2['fs']>=17.9 and 0.97<=r2['scale']<=1.03):lab.append((w,r,r2))
        c.close()
    report('the chart is drawn at the width it has (one unit is one pixel, so its labels are 12 px on a phone) and its labels grow to 18 px or more when the text size is set to 150%',not lab,lab[:1] or 'widths 320, 390, 768')
    b.close()
js=open(os.path.join(SRC,'js','28j-order-up-to.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
touch=re.findall(r'(?<![A-Za-z0-9_$.])G\.|stepMonth|applySchedule|closeYear|newGame|localStorage|sessionStorage|store\.',code)
report('the module never touches the game state, calls the engine or stores anything',not touch,touch[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
