#!/usr/bin/env python3
"""Checks for batching and setup cost (Package C, R27, stage 1): the Guide card "How big should an order be?". Display only.

(1) The card is in the Guide, before the port queue card, with three labelled sliders and their readouts.   (2) At the starting values the cheapest order, the number of orders and the cost equal an
independent calculation (141 thousand bikes, 2.1 orders, $4.24M), and they follow the formula for other settings of all three sliders.   (3) The table: every row's orders, starting costs, holding costs and total
equal the formula; the cheapest row has the lowest total; the rows 20% under and 25% over the best size both show +2.5%, which is the card's claim, and that claim holds for any settings.
(4) The chart is labelled, has the three curves, and the lowest point of the total curve is at the marker.   (5) Four glossary words, each once; the Updates entry says the game charges no cost per order.
(6) Nothing runs past its box, text is 12 px or more and contrast is 4.5:1 or better, labels in the chart do not overlap, from 320 to 1280 px, light and dark.
(7) Display only: the module never reads or writes the game's state or calls the engine.   (8) No page errors.
Run:  python3 tests/test_batching.py   (needs Python 3 and Playwright; about a minute)"""
import os,sys,re,math
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE)
GAME='file://'+os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
M=6
def eoq(S,D,h):return math.sqrt(2*D*S/(h*M))
def tot(Q,S,D,h):return S*D/Q+h*M*Q/2
def money(x):return float(re.sub(r'[^0-9.]','',x))   # "$1.90M" -> 1.9
def setv(pg,id,v):pg.evaluate("([i,v])=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}",[id,v]);pg.wait_for_timeout(250)
FACTS="()=>[...document.querySelectorAll('#bcG .pq-f b')].map(b=>b.textContent)"
ROWS="()=>[...document.querySelectorAll('#bcG .pq-tbl tbody tr')].map(r=>[...r.children].map(c=>c.textContent))"
with sync_playwright() as p:
    b=p.chromium.launch()
    def fresh(w=1100,scheme='light'):
        pg=b.new_page(viewport={'width':w,'height':900},color_scheme=scheme);pg.on('pageerror',lambda e:errs.append(str(e)[:160]));pg.on('console',lambda m:errs.append(m.text[:160]) if m.type=='error' else None)
        pg.goto(GAME);pg.wait_for_timeout(400);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(600);return pg
    pg=fresh()
    # ---- 1. the card
    c=pg.evaluate("""()=>{const g=document.getElementById('g-batch'),q=document.getElementById('g-queue');return {card:!!g,before:!!(g&&q&&(g.compareDocumentPosition(q)&Node.DOCUMENT_POSITION_FOLLOWING)),
      sliders:['bcS','bcD','bch'].map(i=>{const e=document.getElementById(i),l=document.querySelector('label[for='+i+']'),o=document.querySelector('output[for='+i+']');return !!(e&&e.type==='range'&&l&&l.textContent.length>8&&o&&o.textContent.length>2)}),
      illus:g?/illustration/.test(g.textContent):false,nocost:g?/does not charge a cost for each order/.test(g.textContent):false}}""")
    report('the Guide has the card, ahead of the port queue card, with three labelled sliders each with a readout, and it says the starting cost is an illustration and that the game charges no cost per order',c['card'] and c['before'] and all(c['sliders']) and c['illus'] and c['nocost'],c)
    # ---- 2. the arithmetic
    f=pg.evaluate(FACTS);Q=eoq(1000,300,5)
    report('at the starting values (a $1.0 million setup, the game\'s setting): 141 thousand bikes per order, 2.1 orders, $4.24M',f==['141 thousand','2.1','$4.24M'] and abs(Q-141.4)<0.05,f)
    ok=True;det=[]
    for S,D,h in ((20,50,2),(500,400,12),(1000,100,3.5),(60,250,8),(200,300,5),(340,170,6.5),(1800,400,2),(2000,50,12)):
        setv(pg,'bcS',S);setv(pg,'bcD',D);setv(pg,'bch',h);f=pg.evaluate(FACTS);Q=eoq(S,D,h);T=tot(Q,S,D,h)
        want=[f"{Q:,.1f} thousand" if Q<10 else f"{Q:,.0f} thousand",f"{D/Q:,.1f}",f"${T/1000:,.2f}M"]
        good=f==want;ok=ok and good
        if not good:det.append((S,D,h,f,want))
    report('the cheapest order, the number of orders and the cost follow the formula (the square root of 2DS/hM) for six settings of all three sliders, including the extremes',ok,det[:2])
    # ---- 3. the table
    setv(pg,'bcS',1000);setv(pg,'bcD',300);setv(pg,'bch',5)
    pg.evaluate("()=>{const d=document.querySelector('#bcG .pq-alt');d.open=true}");pg.wait_for_timeout(150)
    rows=pg.evaluate(ROWS);S,D,h=1000,300,5;Q=eoq(S,D,h);mo=D/M
    want=sorted([Q*0.5,Q*0.8,Q,Q*1.25,Q*2,mo,D]);pct=lambda c:re.search(r'(\+\d+(?:\.\d)?%|\u2014|<1%)$',c).group(1)
    bad=[];tots=[]
    for r,q in zip(rows,want):
        n=float(r[1]);st=money(r[2]);ho=money(r[3]);to=money(re.match(r'\$[\d.,]+M',r[4]).group(0));tots.append(to)
        if abs(n-D/q)>0.06 or abs(st-S*D/q/1000)>0.006 or abs(ho-h*M*q/2/1000)>0.006 or abs(to-tot(q,S,D,h)/1000)>0.006:bad.append((r,q))
    cheap=[r for r in rows if '(best)' in r[0]]
    report('every table row (orders, starting costs, holding costs, total) equals the formula for the seven order sizes (half, 0.8, 1, 1.25 and 2 times the best, one a month, one for the season), and the cheapest row has the lowest total and no difference',len(rows)==7 and not bad and len(cheap)==1 and abs(money(re.match(r'\$[\d.,]+M',cheap[0][4]).group(0))-min(tots))<0.006 and pct(cheap[0][4])=='\u2014',f'{len(rows)} rows, bad {bad[:1]}')
    def at(k):
        m=[r for r in rows if abs(float(r[1])-D/(k*Q))<0.06];return pct(m[0][4]) if len(m)==1 else None
    pc=[at(0.8),at(1.25)];claim=all(abs((k+1/k)/2-1.025)<1e-9 for k in (0.8,1.25))
    ratios=[(tot(0.8*eoq(S,D,h),S,D,h)/tot(eoq(S,D,h),S,D,h),tot(1.25*eoq(S,D,h),S,D,h)/tot(eoq(S,D,h),S,D,h)) for S,D,h in ((20,50,2),(1000,400,12),(77,333,9.5))]
    report('the rows 20% under and 25% over the best size both show +2.5%, and that is 2.5% for any settings (the card\'s claim)',claim and pc==['+2.5%','+2.5%'] and all(abs(a-1.025)<1e-9 and abs(c2-1.025)<1e-9 for a,c2 in ratios),pc)
    # ---- 4. the chart
    ch=pg.evaluate("""()=>{const s=document.querySelector('#bcG .bc-chart svg');if(!s)return null;const pl=[...s.querySelectorAll('polyline')],pts=e=>e.getAttribute('points').trim().split(/\\s+/).map(x=>x.split(',').map(Number));
      const tp=pts(pl.find(e=>e.getAttribute('class')==='pq-line')),my=Math.max(...tp.map(p=>p[1])),flat=tp.filter(p=>p[1]>=my-0.6).map(p=>p[0]),dot=s.querySelector('circle');
      return {role:s.getAttribute('role'),label:(s.getAttribute('aria-label')||'').length,curves:pl.length,lo:Math.min(...flat),hi:Math.max(...flat),dotX:+dot.getAttribute('cx'),step:(tp[tp.length-1][0]-tp[0][0])/(tp.length-1),alt:!!document.querySelector('#bcG .pq-alt')}}""")
    report('the chart is labelled, has a table alternative and three curves, and the lowest point of the total curve is at the marker',ch and ch['role']=='img' and ch['label']>40 and ch['curves']==3 and ch['alt'] and ch['lo']-ch['step']<=ch['dotX']<=ch['hi']+ch['step'],ch)   # the bottom of the curve is flat: the marker must sit within the stretch of drawn points that are as low as the lowest, give or take one drawing step   # the curve is drawn from 121 points, so its lowest drawn point is within one step of the true minimum
    # ---- 5. glossary, Updates
    gl=pg.evaluate("()=>glossaryHTML?0:0") if False else None
    txt=pg.evaluate("()=>document.getElementById('g-gloss')?document.getElementById('g-gloss').innerText:''")
    terms=['Batch','Setup cost','Economic order quantity','Cycle stock']
    cnt=[len(re.findall(r'(?m)^'+re.escape(t)+r'\s*$',txt)) for t in terms]
    upd=pg.evaluate("()=>document.getElementById('g-changes')?document.getElementById('g-changes').textContent:''")
    report('the glossary has the four new words once each, and the Updates list has the entry saying the game charges no cost for each order',cnt==[1,1,1,1] and 'A guide card on batch size and setup cost' in upd and 'no cost for each order' in upd,f'{cnt}')
    pg.close()
    # ---- 6. fit, text size, contrast, label overlap
    CHK=r"""()=>{const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\(0, 0, 0, 0\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.getElementById('g-batch');let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,li,td,th,summary,span,b,label,output,h2,h3').forEach(e=>{if(!e.offsetParent)return;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      r.querySelectorAll('svg text').forEach(t=>{const cs=getComputedStyle(t);small=Math.min(small,parseFloat(cs.fontSize));if(/rgb/.test(cs.fill)){const r1=ratio(cs.fill,bg(r.querySelector('svg')));worst=Math.min(worst,r1);if(r1<4.5)bad.push('svg '+t.textContent.slice(0,20)+' '+r1.toFixed(2))}});
      r.querySelectorAll('.scroll,.pq-tbl').forEach(t=>{const tb=(t.closest('.scroll')||t).getBoundingClientRect();[...t.querySelectorAll('th,td')].forEach(c=>{if(c.getBoundingClientRect().right>tb.right+1)over.push(c.textContent.trim().slice(0,12))})});
      if(r.getBoundingClientRect().right>innerWidth+1)over.push('box');
      const ov=[],ts=[...r.querySelectorAll('svg text.pq-l')].map(t=>t.getBoundingClientRect());for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){const a=ts[i],c=ts[j];if(a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom)ov.push([i,j])}
      const sb=r.querySelector('svg').getBoundingClientRect(),outside=[...r.querySelectorAll('svg text')].filter(t=>{const q=t.getBoundingClientRect();return q.left<sb.left-1||q.right>sb.right+1}).length;
      return {worst:+worst.toFixed(2),small,bad,over,ov,outside,pageW:document.documentElement.scrollWidth,vw:innerWidth}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            q=fresh(w,scheme);q.evaluate("()=>{const d=document.querySelector('#bcG .pq-alt');if(d)d.open=true}");q.wait_for_timeout(200)
            for S,D,h in ((1000,300,5),(200,300,5),(20,50,2),(1000,400,12)):
                setv(q,'bcS',S);setv(q,'bcD',D);setv(q,'bch',h);r=q.evaluate(CHK)
                if r['bad'] or r['over'] or r['ov'] or r['outside'] or r['small']<11.9 or r['worst']<4.5 or r['pageW']>r['vw']+1:fit.append((scheme,w,S,D,h,r))
            q.close()
    report('from 320 to 1280 px, light and dark, at three slider settings: text is 12 px or more, contrast is 4.5:1 or better, chart labels do not overlap or leave the chart, and nothing runs past its box or makes the page scroll sideways',not fit,fit[:1])
    b.close()
# ---- 7. display only (static)
js=open(os.path.join(SRC,'js','28e-batching.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
touch=re.findall(r'(?<![A-Za-z0-9_$.])G\.|monthLots|stepMonth|applySchedule|closeYear|newGame|localStorage|sessionStorage',code)
report('the module never reads or writes the game state or calls the engine, and stores nothing',not touch,touch[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
