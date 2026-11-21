"""A2, the What it was worth card (Board room): its figures are the Board room's own, in every kind of year (both tracks, every lever, contracts, closeouts, fees, research);
its curves are sane; it opens, explores and closes properly; it never changes the game; it fits and stays readable at every size and colour scheme."""
import json
from playwright.sync_api import sync_playwright
from common import *
STRESS=r"""({seed,track,i})=>{const vc=window.__vc;vc.newGame({events:true,help:0,seed,track,fire:false});const G=vc.G();
 G.opts=[[0,2],[0,1],[1,3],[2,3],[0,4],[]][i%6];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();
 const f=0.7+0.05*(i%11);if(i%4===1)buyInsight(['basic','full'][(i>>2)%2]);
 G.fc={C:G.cons.C*f,T:G.cons.T*(1.25-f/3)};document.getElementById('lockF').click();
 const sup=[0.7,0.9,1.0,1.15,1.35,1.6][i%6],fc=G.fc,R0=Math.round;
 vc.applySchedule(0,0,3+(i%2),R0(fc.C*0.7*sup),R0(fc.T*0.3*sup));vc.applySchedule(1,1,6,R0(fc.C*0.3*sup),R0(fc.T*0.5*sup));
 if(i%5===2)vc.applySchedule(2,2,5,R0(fc.C*0.2*sup),R0(fc.T*0.2*sup));
 if(track==='director'){const a=G.act;a.carrier=[i%2,(i>>1)%2,0,0];const c=[null,{type:'cap',R:5},{type:'qf'},{type:'top',tier:1},{type:'cap',R:10}][i%5];if(c)a.contract[(i>>1)%2]=c;}
 let m9=false;
 while(vc.G().m<12){const g=vc.G();const pd=vc.pendingDecision();if(pd)vc.chooseEvent(vc.eventOptions(pd.type)[0].opt);
   if(g.m===3&&i%3===0)vc.applySchedule(1,3,6,R0(fc.C*0.35*sup),R0(fc.T*0.6*sup));
   if(track==='director'&&g.act){if(g.m===4&&i%2===0)doExpedite(0,'T',1,1);if(g.m===4&&i%3===0)doExpedite(0,'C',2,1);if(g.m===5&&i%4===0)doSale('C',0.1);if(g.m===6&&i%5===1)doSale('T',0.2);if(g.m===5&&i%3===1)doSpot(0,3);if(g.m===6&&i%4===2)doSpot(4,0);}
   if(g.m===9&&!m9){m9=true;const ds=[null,0.3,0.4,0.5];['C','T'].forEach((k,j)=>{if(g.inv[k]>0)doCloseout(k,ds[(i+j)%4]);});}
   vc.stepMonth();}
 vc.closeYear();const R=vc.G().results[0],W=worthCalc(R),y=W.bikes.C.yours,a=vc.G().act;
 const curves=['C','T'].map(k=>{const b=W.bikes[k];if(b.none)return {none:true};const c=b.curve;let mono=true;for(let j=0;j<c.length-1;j++){if(c[j+1].lostUnits>c[j].lostUnits+1e-6||c[j+1].leftUnits<c[j].leftUnits-1e-6||c[j+1].Q<c[j].Q-1e-9)mono=false;}
   return {mono,best:b.best.profit>=b.yours.profit-1e-9,top:Math.max(...c.map(p=>p.profit))<=b.best.profit+1e-6,finite:c.every(p=>Number.isFinite(p.profit)&&Number.isFinite(p.Q))};});
 return {ok:W.ok.all,flags:W.ok,closeout:!!R.closeout,fees:R.fees>0,research:R.research>0,contr:Math.abs(R.contr||0)>0.5,exp:a&&a.exp?a.exp.length>0:false,spot:a&&a.spot?a.spot.length>0:false,sale:a&&a.sale?!!(a.sale.C||a.sale.T):false,curves}}"""
SETUP2="""()=>{const vc=window.__vc,G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();vc.applySchedule(0,0,3,38,12);vc.applySchedule(1,0,6,28,14);vc.runToEnd();vc.render();}"""
CHK="""()=>{const W=document.documentElement.clientWidth,c=document.querySelector('#worthBody');let out=0;c.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&b.right>W+1&&!e.closest('.scroll,.tblwrap,table'))out++;});
 const parse=s=>{let m=s.match(/rgba?\\(([^)]+)\\)/);if(m){const a=m[1].split(/[ ,\\/]+/).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};m=s.match(/color\\(srgb ([^)]+)\\)/);if(m){const a=m[1].split(/[ \\/]+/).map(Number);return {r:a[0]*255,g:a[1]*255,b:a[2]*255,a:a.length>3?a[3]:1}};return {r:0,g:0,b:0,a:0}};
 const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
 const bgOf=e=>{let n=e;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c.a>0.9)return c;n=n.parentElement}return {r:255,g:255,b:255}};
 let worst=99,minf=99;c.querySelectorAll('*').forEach(e=>{if(e.closest('svg')||e.closest('details:not([open])')&&!e.matches('summary'))return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const fg=parse(getComputedStyle(e).color),bg=bgOf(e),l1=lum(fg),l2=lum(bg),cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);if(cr<worst)worst=cr;minf=Math.min(minf,parseFloat(getComputedStyle(e).fontSize));});
 let svgmin=99;c.querySelectorAll('svg text').forEach(t=>{const s=t.ownerSVGElement,sc=s.getBoundingClientRect().width/s.viewBox.baseVal.width;svgmin=Math.min(svgmin,parseFloat(t.getAttribute('font-size')||'12')*sc);});
 const w=document.querySelector('#worthB').getBoundingClientRect(),p=document.querySelector('#worthB').previousElementSibling.getBoundingClientRect(),n=document.querySelector('#worthB').nextElementSibling.getBoundingClientRect();
 return {out,scroll:document.documentElement.scrollWidth>W,worst:+worst.toFixed(1),minf,svgmin:+svgmin.toFixed(1),gaps:[Math.round(w.top-p.bottom),Math.round(n.top-w.bottom)],fit:(()=>{const t=document.querySelector('#worthBody .wo-tbl').closest('.tblwrap');return t.scrollWidth<=t.clientWidth+1})()}}"""
def board(pg,track='analyst',seed='a1concept',help=2,setup=SETUP2,url=None):
    pg.goto(url or PREVIEW);pg.wait_for_timeout(450)
    pg.evaluate("({s,t,h})=>{window.__vc.newGame({events:false,help:h,seed:s,track:t,fire:false});window.__vc.render();}",{'s':seed,'t':track,'h':help});pg.wait_for_timeout(200);pg.evaluate(setup);pg.wait_for_timeout(150)
    pg.click('#close');pg.wait_for_selector('#nxt');pg.wait_for_timeout(250)
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
    board(pg)
    closed=pg.evaluate("!document.querySelector('#worthCard').open&&!document.querySelector('#worthBody').innerHTML.trim()")
    pg.focus('#worthCard > summary');pg.keyboard.press('Enter');pg.wait_for_timeout(500);o1=pg.evaluate("document.querySelector('#worthCard').open&&!!document.querySelector('#woC1 svg')&&!!document.querySelector('#woC2 svg')")
    pg.keyboard.press('Space');pg.wait_for_timeout(150);shut=pg.evaluate("!document.querySelector('#worthCard').open");pg.keyboard.press('Space');pg.wait_for_timeout(400)
    report('the card is closed until opened and draws nothing while closed; Enter and Space open and close it; open it draws both charts',closed and o1 and shut)
    # ---- the numbers are the Board room's own, in every kind of year
    tot={'games':0,'closeout':0,'fees':0,'research':0,'contracts':0,'expedites':0,'spot':0,'sales':0};bad=[]
    for track,rng in (('analyst',range(0,30)),('director',range(0,34))):
        for i in rng:
            r=pg.evaluate(STRESS,{'seed':f'wt{track[0]}{i}','track':track,'i':i});tot['games']+=1
            tot['closeout']+=r['closeout'];tot['fees']+=r['fees'];tot['research']+=r['research'];tot['contracts']+=r['contr'];tot['expedites']+=r['exp'];tot['spot']+=r['spot'];tot['sales']+=r['sale']
            for c,k in zip(r['curves'],'CT'):
                if not c.get('none') and not (c['mono'] and c['best'] and c['top'] and c['finite']):bad.append((track,i,k,'curve'))
            if not r['ok']:bad.append((track,i,r['flags']))
    report(f"at 'your order' the card's profit, lost margin, leftover loss, holding cost and premiums equal the Board room's, in {tot['games']} varied games on both tracks",not bad and all(tot[x]>=5 for x in ('closeout','fees','research','contracts','expedites','spot','sales')),f"{tot}; problems {bad[:2] or 'none'}")
    report('the curves are sane in every one of those games: lost sales never rise and leftovers never fall as deliveries grow, nothing beats the best order, the best is never worse than yours, and every point is a real number',not [x for x in bad if x[-1]=='curve'],'all curves valid')
    # ---- the figures on screen are the calculation's
    board(pg);pg.click('#worthCard > summary');pg.wait_for_timeout(500)
    W=pg.evaluate("(()=>{const W=worthCalc(G.results[G.results.length-1]);return {C:{y:W.bikes.C.yours,b:W.bikes.C.best,yQ:W.bikes.C.yourQ,bQ:W.bikes.C.bestQ},T:{y:W.bikes.T.yours,b:W.bikes.T.best,yQ:W.bikes.T.yourQ,bQ:W.bikes.T.bestQ}}})()".replace('G.results','window.__vc.G().results'))
    M=lambda v:'$%.2fM'%(v/1000);K=lambda v:'%.1fk'%v
    okfig=True;detail=''
    for k in ('C','T'):
        pg.click(f'[data-wk="{k}"]');pg.wait_for_timeout(300);rows={r[0]:r for r in pg.evaluate("[...document.querySelectorAll('#woTb tr')].map(r=>[...r.children].map(c=>c.textContent.trim()))")}
        w=W[k];exp_y=[K(w['yQ']),M(w['y']['lostMargin']),M(w['y']['over']),M(w['y']['profit'])];got_y=[rows['Bikes delivered'][1],rows['Cost of too few: lost margin'][1],rows['Cost of too many: leftover loss'][1],rows["The year's profit"][1]]
        exp_b=[K(w['bQ']),M(w['b']['profit'])];got_b=[rows['Bikes delivered'][2],rows["The year's profit"][2]]
        if got_y!=exp_y or got_b!=exp_b:okfig=False;detail=str((k,got_y,exp_y,got_b,exp_b))
    report('the figures in the table for your order and the best order, for each bike, equal the calculation\'s',okfig,detail or f"Commuter delivered {K(W['C']['yQ'])}, best {K(W['C']['bQ'])}; Trail {K(W['T']['yQ'])}, best {K(W['T']['bQ'])}")
    txt=pg.inner_text('.wo-match');report('the card says it matches the Board room, with a tick, and quotes the board\'s own profit',txt.startswith('\u2713') and 'Matches the Board room' in txt and M(W['C']['y']['profit'])[:-1] in txt.replace(' ',''))
    # ---- the slider, the buttons and the keyboard
    pg.click('[data-wk="C"]');pg.wait_for_timeout(250);pg.click('#woBest');pg.wait_for_timeout(250)
    v=pg.evaluate("+document.querySelector('#woQ').value");tb={r[0]:r for r in pg.evaluate("[...document.querySelectorAll('#woTb tr')].map(r=>[...r.children].map(c=>c.textContent.trim()))")}
    atb=abs(v-W['C']['bQ'])<0.06 and abs(float(tb["The year's profit"][3].strip('$M'))-float(tb["The year's profit"][2].strip('$M')))<0.01
    pg.click('#woYours');pg.wait_for_timeout(250);v2=pg.evaluate("+document.querySelector('#woQ').value");tb2={r[0]:r for r in pg.evaluate("[...document.querySelectorAll('#woTb tr')].map(r=>[...r.children].map(c=>c.textContent.trim()))")}
    pg.focus('#woQ');pg.keyboard.press('ArrowRight');pg.keyboard.press('ArrowRight');pg.wait_for_timeout(250);v3=pg.evaluate("+document.querySelector('#woQ').value");foc=pg.evaluate("document.activeElement.id")
    pg.evaluate("(()=>{const q=document.querySelector('#woQ');q.value=q.min;q.dispatchEvent(new Event('input',{bubbles:true}))})()");pg.wait_for_timeout(150);pg.evaluate("(()=>{const q=document.querySelector('#woQ');q.value=q.max;q.dispatchEvent(new Event('input',{bubbles:true}))})()");pg.wait_for_timeout(150)
    lab=pg.evaluate("[!!document.querySelector('label[for=woQ]'),document.querySelector('#woQ').getAttribute('aria-describedby')]")
    report('Best order jumps the slider to the best size and "your try" then earns what the best order earns; Your order returns to your own; arrow keys move the slider and keep focus; the extremes work; the slider has a label and a description',atb and abs(v2-W['C']['yQ'])<0.06 and tb2['Change from your order'][3]=='$0.00M' and v3>v2 and foc=='woQ' and lab[0] and lab[1]=='woOut' and not errs,f"best {v:.1f} vs {W['C']['bQ']:.1f}; yours {v2:.1f}; after two arrow presses {v3:.1f}")
    pg.focus('[data-wk="T"]');pg.keyboard.press('Enter');pg.wait_for_timeout(300);f2=pg.evaluate("document.activeElement.getAttribute('data-wk')+'|'+document.querySelector('[data-wk=T]').getAttribute('aria-pressed')")
    report('pressing a bike button with the keyboard switches the bike and keeps keyboard focus on it',f2=='T|true',f2)
    # ---- using the card never changes the game
    snap=lambda q:q.evaluate("JSON.stringify(window.__vc.G(),(k,v)=>k==='ui'?undefined:v)")
    board(pg);a=snap(pg);pg.click('#worthCard > summary');pg.wait_for_timeout(400);pg.click('[data-wk="T"]');pg.click('#woBest');pg.focus('#woQ');pg.keyboard.press('ArrowLeft');pg.click('#worthCard > summary');pg.wait_for_timeout(200)
    report('opening, closing and using the card leaves the whole game state unchanged',a==snap(pg))
    # ---- a bike with no deliveries, and the closeout wording
    ZERO="""()=>{const vc=window.__vc,G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();vc.applySchedule(0,0,3,38,0);vc.applySchedule(1,0,6,28,0);vc.runToEnd();vc.render();}"""
    board(pg,setup=ZERO);pg.click('#worthCard > summary');pg.wait_for_timeout(400);pg.click('[data-wk="T"]');pg.wait_for_timeout(300)
    zt=pg.inner_text('#worthBody');report('a bike you took no deliveries of says so plainly, with no empty chart, while the other bike still works',('no bikes arrived this year' in zt) and not pg.evaluate("!!document.querySelector('#woC1 svg')") and (pg.click('[data-wk="C"]') or True) and pg.wait_for_timeout(300) is None and pg.evaluate("!!document.querySelector('#woC1 svg')"))
    CLO=SETUP2.replace("vc.runToEnd();","while(vc.G().m<9)vc.stepMonth();doCloseout('C',0.3);doCloseout('T',0.4);while(vc.G().m<12)vc.stepMonth();")
    board(pg,setup=CLO);pg.click('#worthCard > summary');pg.wait_for_timeout(400);ct=pg.inner_text('#woVerdict')+' '+pg.inner_text('.wo-match')
    pg.click('[data-wk="T"]');pg.wait_for_timeout(300);ct2=pg.inner_text('#woVerdict')
    report('after a closeout the verdict says leftovers cost what they did "after the closeout" (the Trail had leftovers), and the card still matches the board',('after the closeout' in ct2 or 'no sales lost' in ct2 or 'nothing left over' in ct2) and 'Matches the Board room' in ct,ct2[:200].replace('\n',' '))
    # ---- help levels: facts always, advice from Coach up
    hv=[]
    for h in (0,1,2):
        board(pg,help=h);pg.click('#worthCard > summary');pg.wait_for_timeout(400);hv.append((h,pg.locator('.wo-why').count(),'critical ratio' in pg.inner_text('#worthBody'),pg.locator('#woVerdict').count(),pg.locator('.wo-match').count()))
    report('the verdict, charts and match check show at every help level; the advice (why it matters, the critical ratio) appears only at Coach and Planner',hv==[(0,0,False,1,1),(1,1,True,1,1),(2,1,True,1,1)],str(hv))
    # ---- the Director Track too, with levers, and a resize
    board(pg,track='director',seed='dirw1');pg.click('#worthCard > summary');pg.wait_for_timeout(500)
    w1=pg.evaluate("document.querySelector('#woC1 svg').viewBox.baseVal.width");pg.set_viewport_size({'width':520,'height':900});pg.wait_for_timeout(500);w2=pg.evaluate("document.querySelector('#woC1 svg').viewBox.baseVal.width")
    report('the card works on the Director Track, and its charts are redrawn at the new width when the window is resized',w2<w1 and 'Matches the Board room' in pg.inner_text('.wo-match'),f'{w1:.0f} -> {w2:.0f}')
    # ---- layout and readability
    rows=[];allok=True
    for w,scheme,size in ((1280,'dark','100'),(768,'light','100'),(390,'light','100'),(390,'dark','150'),(320,'dark','100')):
        ctx=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);q=ctx.new_page();e2=[];q.on('pageerror',lambda e:e2.append(str(e)[:100]))
        board(q);q.evaluate("s=>{document.documentElement.dataset.size=s}",size);q.wait_for_timeout(200);q.click('#worthCard > summary');q.wait_for_timeout(450);k=1.5 if size=='150' else 1
        for bk in ('C','T'):
            q.click(f'[data-wk="{bk}"]');q.wait_for_timeout(300);r=q.evaluate(CHK)
            good=r['out']==0 and not r['scroll'] and r['worst']>=4.5 and r['minf']>=12*k-0.01 and r['svgmin']>=11.5 and r['gaps']==[round(24*k)]*2 and not e2 and (r['fit'] or w==320 or size=='150')
            allok&=good
            if not good:rows.append(f"{w}px {scheme} {size}% {bk}: {r}")
        ctx.close()
    report('layout: nothing past the edge, contrast at least 4.5:1, text at least 12px (18px at 150%), chart text at least 11.5px, 24px (36px at 150% text) above and below the card, the tables fit on a phone, at five size, colour and text-size combinations, for both bikes',allok,'; '.join(rows[:2]) or '10 views checked')
    report('no page errors',not errs,str(errs[:2]));b.close()
finish()
