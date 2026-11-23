#!/usr/bin/env python3
"""Checks for the Port queue (B1, stage 1): the port as a waiting line. Display only.

(1) The panels show from the Coach level up and not at Off; the Guide card is always there.   (2) The Production-room panel appears from the strike month on, on both tracks, and never in a year without a strike.
(3) The Shipping Watch panel appears inside the warning card (Director Track) before a real strike, and its batch list equals the engine's own list.   (4) The queue arithmetic equals an independent day-by-day simulation.
(5) The Board room panel: arrivals with the strike equal the engine's real deliveries (the game's own history); the strike moves bikes to the next month and loses none; the cost equals an independent replay with the event removed; the year's event is put back.
(6) Display only: no result, score or saved game changes by drawing any panel.   (7) The Guide card: the sliders change the numbers, the real-life figures cite sources that were opened, the four glossary words are there.
(8) Charts have labels and table alternatives; no two labels in a chart overlap; text is 12 px or more; contrast is 4.5:1 or better; nothing runs past its box at 320 to 1280 px, light and dark.   (9) No page errors.
Run:  python3 tests/test_portqueue.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,tempfile,re,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));GAME=os.path.join(os.path.dirname(HERE),'Gradient_Foundry_Practice_Sim.html')
html=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert html.count(hook)==1
scratch=os.path.join(tempfile.gettempdir(),'gf_pq_test.html');open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={REFS,hashStr,mulberry,calcDesign,flowCalc,"))
SCR='file://'+scratch;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
T=open(os.path.join(HERE,'test_lens.py'),encoding='utf-8').read()
START=re.search(r'START=r"""(.*?)"""',T,re.S).group(1);FIN=re.search(r'FIN=r"""(.*?)"""',T,re.S).group(1)
SEED='b1-9'   # a world with a port strike in Year 2 (May) and in Year 3 (June); the Shipping Watch comes for the Year 3 one
def fresh(b,w=1100,scheme='light',track='analyst',help=2,big=False):
    c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(SCR);pg.wait_for_timeout(400)
    if big:pg.evaluate("()=>{document.documentElement.dataset.size='150';document.documentElement.dataset.space='wide'}")
    return pg
def begin(pg,track='analyst',help=2,year=1):
    """Plays years 1..year-1 to the end (answering a strike with air freight on the Director Track), then starts the given year with a fixed plan."""
    o={'seed':SEED,'track':track,'opts':[0,2],'plan':'A','help':help,'fresh':True}
    for y in range(1,year+1):
        pg.evaluate("(a)=>{const f=eval(a.s);f(a.o)}",{'s':START,'o':o});o['fresh']=False
        if y<year:
            pg.evaluate("()=>{const vc=window.__vc,G=vc.G();if(G.act&&G.world.years[G.y].ev&&G.world.years[G.y].ev.type==='strike'&&!G.act.choice)G.act.choice={type:'strike',opt:'expedite'};let n=0;while(vc.G().m<12&&n++<14)vc.stepMonth();vc.closeYear();vc.G().phase='board';vc.render();document.getElementById('nxt').click()}");pg.wait_for_timeout(250)
    pg.wait_for_timeout(200)
def goto_month(pg,m):pg.evaluate("(m)=>{const vc=window.__vc;let n=0;while(vc.G().m<m&&n++<14)vc.stepMonth();vc.render()}",m);pg.wait_for_timeout(350)
def finish(pg):
    pg.evaluate("()=>{const vc=window.__vc,G=vc.G();if(G.act&&G.world.years[G.y].ev&&G.world.years[G.y].ev.type==='strike'&&!G.act.choice)G.act.choice={type:'strike',opt:'expedite'};let n=0;while(vc.G().m<12&&n++<14)vc.stepMonth();vc.closeYear();vc.G().phase='board';vc.render()}");pg.wait_for_timeout(350)
EV="()=>{const G=window.__vc.G(),e=G.world.years[G.y].ev;return e?{type:e.type,t0:e.t0}:null}"
def is_open(pg,sel):pg.evaluate("(s)=>{const d=document.querySelector(s);if(d)d.open=true}",sel);pg.wait_for_timeout(350)
def cells(pg,sel):return pg.evaluate("(s)=>[...document.querySelectorAll(s+' tbody tr')].map(r=>[...r.children].map(c=>c.textContent.trim()))",sel)
def kv(t):return float(t.replace('k','').replace(',','').replace('$','').replace('M','').replace('\u2212','-'))

with sync_playwright() as pw:
    b=pw.chromium.launch()
    # ================= 1+2. gating, and the Production-room panel
    pg=fresh(b);begin(pg,'analyst',2,2);ev=pg.evaluate(EV);t0=ev['t0']
    goto_month(pg,t0-1);before=pg.evaluate("()=>!!document.querySelector('#pnews details.pq')")
    goto_month(pg,t0);at=pg.evaluate("()=>!!document.querySelector('#pnews details.pq')")
    pg.evaluate("()=>{const s=document.querySelector('#helpSel');s.value='0';s.dispatchEvent(new Event('change'))}");pg.wait_for_timeout(350);off=pg.evaluate("()=>!!document.querySelector('#pnews details.pq')")
    pg.evaluate("()=>{const s=document.querySelector('#helpSel');s.value='1';s.dispatchEvent(new Event('change'))}");pg.wait_for_timeout(350);coach=pg.evaluate("()=>!!document.querySelector('#pnews details.pq')")
    closed=pg.evaluate("()=>!document.querySelector('#pnews details.pq').open")
    pg.close()
    pg=fresh(b);o={'seed':'lens1','track':'analyst','opts':[0,2],'plan':'A','help':2,'fresh':True}   # a world whose first year has no strike
    pg.evaluate("(a)=>{const f=eval(a.s);f(a.o)}",{'s':START,'o':o});ev2=pg.evaluate(EV);goto_month(pg,6);none=pg.evaluate("()=>!!document.querySelector('#pnews details.pq')");pg.close()
    report('the Production-room panel appears from the strike month on, is closed to begin with, is hidden at the Off help level, shows at Coach, and never appears in a year without a strike',
      (not before) and at and (not off) and coach and closed and ev2 is None and not none,f'strike month {t0}: before {before}, at {at}, off {off}, coach {coach}, closed {closed}; no-strike year {ev2} -> {none}')
    # ================= 4. the queue arithmetic against an independent day-by-day simulation
    def sim(u,d,dt=0.001):
        t=0.0;q=0.0;peak=0.0;clear=None
        while t<400:
            if t<d:q+=u*dt                         # closed: arrivals pile up, nothing leaves
            else:q=max(0.0,q+(u-1.0)*dt)           # open: the port handles 1 per day while arrivals add u per day
            peak=max(peak,q)
            if t>=d and q<=1e-9:clear=t;break
            t+=dt
        return peak,clear
    u,d=0.87,30*(1-0.87);pk,cl=sim(u,d);back=cl
    pg=fresh(b);begin(pg,'analyst',2,2);goto_month(pg,t0);is_open(pg,'#pnews details.pq')
    facts=pg.evaluate("()=>[...document.querySelectorAll('#pnews .pq-facts .pq-f')].map(f=>[f.querySelector('b').textContent,f.querySelector('span').textContent])")
    arith_ok=(facts[0][0]=='87%' and facts[1][0]=='3.9 days' and facts[2][0]==f'{pk:.1f} days' and facts[3][0]=='13%' and facts[4][0]==f'Day {round(back)}' and f'{cl-d:.1f} days after it reopens' in facts[4][1])
    curve=[(p,(p/100)/(1-p/100)) for p in (50,87,95)];sims=[sim(p/100,1.0,0.0005) for p,_ in curve]
    curve_ok=all(abs(c[1]-s[1]+1.0)<0.05 for c,s in zip(curve,sims))   # days to clear per day closed = clear time after reopening / days closed
    report('the queue facts (87% in use, 3.9 days closed, the backlog, the 13% spare, back to normal on day 30) equal an independent day-by-day simulation, and the waiting-time curve agrees with it at 50%, 87% and 95%',arith_ok and curve_ok,f'{facts} | sim peak {pk:.2f} clear {cl-d:.2f} back {back:.1f}; curve {[(p,round(v,2)) for p,v in curve]} vs {[round(s[1]-1,2) for s in sims]}')
    # ================= 3b. the batches in the line equal the engine's own list (the Shipping Watch's call)
    LIST="""()=>{const G=window.__vc.G(),ev=G.world.years[G.y].ev,by={};monthLots(ev.t0,G.prod,null,G.defLots,null,G.act).filter(l=>SUPS[l.i].L>=2).forEach(l=>{const k=SUPS[l.i].n+'|'+NAME[l.k];by[k]=(by[k]||0)+l.q});return Object.entries(by).map(([k,q])=>[k,q])}"""
    eng=pg.evaluate(LIST);rows=cells(pg,'#pnews details.pq .scroll:has(caption)');rows=[r for r in rows if len(r)==4 and r[0]!='All']
    shown={(r[0]+'|'+r[1]):kv(r[2]) for r in rows};want={k:q for k,q in eng}
    batch_ok=set(shown)==set(want) and all(abs(shown[k]-want[k])<0.06 for k in want) and len(want)>0
    report('"Your batches in the line" lists exactly the batches the engine says are due in the strike month from suppliers with a lead time of 2+ months, by supplier and bike',batch_ok,f'{shown} vs {[(k,round(q,2)) for k,q in eng]}')
    pg.close()
    # ================= 3. the Shipping Watch panel (Director Track, a real strike that was warned about)
    pg=fresh(b);begin(pg,'director',2,3);ev3=pg.evaluate(EV)
    WARNM=pg.evaluate("()=>{const G=window.__vc.G(),e=G.world.years[G.y].ev;return {t0:e.t0,lead:WARN.lead}}")
    goto_month(pg,WARNM['t0']-WARNM['lead']);has_card=pg.evaluate("()=>!!document.querySelector('.card.warn')");inside=pg.evaluate("()=>!!document.querySelector('.card.warn details.pq')")
    is_open(pg,'.card.warn details.pq');wrows=[r for r in cells(pg,'.card.warn details.pq .scroll:has(caption)') if len(r)==4 and r[0]!='All']
    weng=pg.evaluate(LIST);wshown={(r[0]+'|'+r[1]):kv(r[2]) for r in wrows};wwant={k:q for k,q in weng}
    would=len(wrows)>0 and all(' \u2192 ' in r[3] and r[3].split(' \u2192 ')[0]!=r[3].split(' \u2192 ')[1] for r in wrows)
    report('the Shipping Watch card holds the closed Port queue panel, and its list of batches equals the engine\u2019s (it says they would arrive the month after they are due)',has_card and inside and set(wshown)==set(wwant) and all(abs(wshown[k]-wwant[k])<0.06 for k in wwant) and would,f'card {has_card}, inside {inside}; {wshown} vs {wwant}; {wrows[:1]}')
    pg.close()
    # ================= 5+6. the Board room panel, and display only
    pg=fresh(b);begin(pg,'analyst',2,2);BEFORE=pg.evaluate("()=>JSON.stringify([window.__vc.G().world,window.__vc.G().results])");goto_month(pg,0)
    finish(pg);pg.evaluate("()=>{const d=document.querySelector('#portB details.pq');if(d)d.open=true}");pg.wait_for_timeout(450)
    CALC="""()=>{const vc=window.__vc,G=vc.G(),R=G.results[G.y],ev=G.world.years[G.y].ev,far=l=>SUPS[l.i].L>=2;
      const hist=G.hist.map(h=>h.lots.filter(far).reduce((s,l)=>s+l.q,0));
      const snap=JSON.stringify(G.world),w=G.world.years[G.y],saved=w.ev;w.ev=null;const pn=replayDetail(G.prod,G.act).profit;w.ev=saved;const pw=replayDetail(G.prod,G.act).profit;
      return {hist,t0:ev.t0,cost:pn-pw,profit:R.profit,worldSame:JSON.stringify(G.world)===snap,evBack:JSON.stringify(G.world.years[G.y].ev)===JSON.stringify(ev)}}"""
    c=pg.evaluate(CALC);series=pg.evaluate("()=>JSON.parse(document.querySelector('#portB .pq-chart').dataset.series)")
    withS,noS=series['b'],series['a'];t0b=series['t0']
    eng_ok=all(abs(withS[m]-c['hist'][m])<1e-6 for m in range(12))                       # arrivals with the strike = what the game really delivered
    moved=abs(noS[t0b]-withS[t0b]-(withS[t0b+1]-noS[t0b+1]))<1e-6 and withS[t0b]<noS[t0b] and abs(sum(withS)-sum(noS))<1e-6   # held back from the strike month, arrives the month after, none lost
    cmp_=pg.evaluate("()=>[...document.querySelectorAll('#portB .pq-cmp b')].map(x=>x.textContent)")
    cost_shown=kv(cmp_[2])*1000;cost_ok=abs(cost_shown-abs(c['cost']))<=5.1 and abs(kv(cmp_[0])*1000-c['profit'])<=5.1 and abs(kv(cmp_[1])*1000-(c['profit']+c['cost']))<=5.1
    AFTER=pg.evaluate("()=>JSON.stringify([window.__vc.G().world,window.__vc.G().results])")
    report('the Board room panel: arrivals with the strike equal what the game really delivered, the strike moves the held-back bikes to the next month and loses none, and the profit figures equal an independent replay with the event removed',eng_ok and moved and cost_ok,f'engine {eng_ok}; moved {moved}; shown {cmp_}; independent cost {c["cost"]/1000:.2f}M, profit {c["profit"]/1000:.2f}M')
    pg.evaluate("()=>{const G=window.__vc.G();window.__w0=JSON.stringify([G.world,G.results,G.prod,G.y,G.m])}")
    pg.evaluate("()=>{const R=window.__vc.G().results[window.__vc.G().y];portRender(R);portRender(R)}");pg.wait_for_timeout(200)
    same=pg.evaluate("()=>{const G=window.__vc.G();return window.__w0===JSON.stringify([G.world,G.results,G.prod,G.y,G.m])}")
    report('drawing the Board room panel (twice) changes nothing: the world (including the year\u2019s event), the results, the plan and the clock are exactly as before, and the year\u2019s event is put back after the no-strike replay',same and c['worldSame'] and c['evBack'],f'same {same}, world {c["worldSame"]}, event {c["evBack"]}')
    pg.close()
    # ================= 7. the Guide card
    pg=fresh(b);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500)
    G1=pg.evaluate("()=>({card:!!document.querySelector('#g-queue'),svg:!!document.querySelector('#pqG .pq-chart svg'),first:[...document.querySelectorAll('#pqG .pq-f b')].map(b=>b.textContent),out:[document.querySelector('#pqUo').textContent,document.querySelector('#pqDo').textContent]})")
    pg.evaluate("()=>{const i=document.getElementById('pqU');i.value=95;i.dispatchEvent(new Event('input',{bubbles:true}));const d=document.getElementById('pqD');d.value=7;d.dispatchEvent(new Event('input',{bubbles:true}))}");pg.wait_for_timeout(350)
    G2=pg.evaluate("()=>({first:[...document.querySelectorAll('#pqG .pq-f b')].map(b=>b.textContent),out:[document.querySelector('#pqUo').textContent,document.querySelector('#pqDo').textContent],svg:!!document.querySelector('#pqG .pq-chart svg')})")
    exp95=(0.95/0.05,0.95*7,0.95*7/0.05)
    ok7=G1['card'] and G1['svg'] and G1['first'][0]=='6.7 days' and G2['svg'] and G2['first'][0]==f'{exp95[0]:.1f} days' and G2['first'][1]==f'{exp95[1]:.1f} days' and G2['first'][2]==f'{exp95[2]:.1f} days' and G2['out']==['95%','7.0 days']
    report('the Guide card is there, shows 6.7 days to clear per day closed at 87%, and the two sliders change the numbers to the arithmetic (19.0 days per day at 95%, a 6.7-day backlog and 133 days to clear after 7 days closed)',ok7,f'{G1} -> {G2}')
    gl=pg.evaluate("()=>glossaryHTML?glossaryHTML():''") if pg.evaluate("()=>typeof glossaryHTML")=='function' else ''
    guide=pg.evaluate("()=>guideHTML()");refs=pg.evaluate("()=>window.__vc.REFS.map((r,i)=>({k:r.k,n:i+1,o:r.o,u:r.u}))");byk={r['k']:r for r in refs}
    cited=[int(x) for x in re.findall(r'aria-label="Source (\d+):',guide[guide.index('id="g-queue"'):guide.index('id="g-gloss"')])]
    terms=['Backlog','Port utilization','Spare capacity','Queue']
    srcs_ok={byk['sea677']['n'],byk['marinelink']['n'],byk['ila']['n']}<=set(cited) and all(byk[k]['o'] is True for k in ('sea677','marinelink','ila'))
    report('the Guide card cites the three sources behind its real-life figures, all of them opened and checked, and the glossary has the four new words once each',srcs_ok and all(guide.count('<dt>'+t+'</dt>')==1 for t in terms),f'cites {sorted(set(cited))}; {[ (k,byk[k]["n"],byk[k]["o"]) for k in ("sea677","marinelink","ila")]}')
    pg.close()
    # ================= 8. charts, text, contrast, and fit at every width, light and dark
    CHK=r"""()=>{
      const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\(0, 0, 0, 0\)|transparent/.test(c)){return c}}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
      const roots=[...document.querySelectorAll('details.pq,#g-queue')];let worst=21,small=99,bad=[],over=[];
      roots.forEach(r=>{const rb=r.getBoundingClientRect();
        r.querySelectorAll('p,li,td,th,summary,span,b,dt,dd,label,output,h2,h3,h4').forEach(e=>{if(!e.offsetParent&&!e.closest('svg'))return;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;
          const cs=getComputedStyle(e);const r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
        r.querySelectorAll('svg text').forEach(t=>{const cs=getComputedStyle(t);small=Math.min(small,parseFloat(cs.fontSize));const fill=cs.fill;if(/rgb/.test(fill)){const r1=ratio(fill,bg(r.querySelector('svg')));worst=Math.min(worst,r1);if(r1<4.5)bad.push('svg '+t.textContent.slice(0,20)+' '+r1.toFixed(2))}});
        r.querySelectorAll('.scroll,.pq-tbl').forEach(t=>{const tb=(t.closest('.scroll')||t).getBoundingClientRect();[...t.querySelectorAll('th,td')].forEach(c=>{if(c.getBoundingClientRect().right>tb.right+1)over.push(c.textContent.trim().slice(0,12))})});
        if(r.getBoundingClientRect().right>innerWidth+1)over.push('box');});
      // labels in each chart must not overlap one another
      const ov=[];document.querySelectorAll('.pq-chart svg').forEach(s=>{const ts=[...s.querySelectorAll('text.pq-l')].map(t=>t.getBoundingClientRect());for(let i=0;i<ts.length;i++)for(let j=i+1;j<ts.length;j++){const a=ts[i],c=ts[j];if(a.left<c.right&&c.left<a.right&&a.top<c.bottom&&c.top<a.bottom)ov.push([i,j])}});
      const labelled=[...document.querySelectorAll('.pq-chart svg')].every(s=>s.getAttribute('role')==='img'&&(s.getAttribute('aria-label')||'').length>20),alts=[...document.querySelectorAll('.pq-chart')].every(c=>{const box=c.closest('details.pq,#g-queue');return !!box.querySelector('.pq-alt')});
      return {worst:+worst.toFixed(2),small,bad,over,ov,labelled,alts,pageW:document.documentElement.scrollWidth,vw:innerWidth,charts:document.querySelectorAll('.pq-chart svg').length}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            pg=fresh(b,w=w,scheme=scheme);begin(pg,'analyst',2,2);goto_month(pg,t0);is_open(pg,'#pnews details.pq');a=pg.evaluate(CHK)
            finish(pg);is_open(pg,'#portB details.pq');bb=pg.evaluate(CHK)
            pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500);gg=pg.evaluate(CHK)
            fit.append((scheme,w,[a,bb,gg]));pg.close()
    def good(x):return x['worst']>=4.5 and x['small']>=12 and not x['bad'] and not x['over'] and not x['ov'] and x['labelled'] and x['alts'] and x['pageW']<=x['vw']+1 and x['charts']>=1
    badfit=[(s,w,[i for i,x in enumerate(v) if not good(x)]) for s,w,v in fit if not all(good(x) for x in v)]
    report('at 320, 360, 390, 768 and 1280 px, light and dark, on the Production room, the Board room and the Guide: text is 12px or more, contrast is 4.5:1 or better, nothing runs past its box or the page, no two chart labels overlap, and every chart has a label and a table alternative',not badfit,
      f'{badfit}; worst contrast {min(x["worst"] for _,_,v in fit for x in v)}; smallest text {min(x["small"] for _,_,v in fit for x in v)}'+(f'; first problem {[x for _,_,v in fit for x in v if not good(x)][:1]}' if badfit else ''))
    # at the largest text setting the chart text grows with it (18px) and still nothing overlaps or runs past its box
    big=[]
    for w in (390,1280):
        pg=fresh(b,w=w,big=True);begin(pg,'analyst',2,2);goto_month(pg,t0);is_open(pg,'#pnews details.pq');a=pg.evaluate(CHK)
        finish(pg);is_open(pg,'#portB details.pq');bb=pg.evaluate(CHK);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500);gg=pg.evaluate(CHK);big.append((w,[a,bb,gg]));pg.close()
    def goodbig(x):return x['small']>=18 and x['worst']>=4.5 and not x['bad'] and not x['ov'] and x['pageW']<=x['vw']+1 and x['charts']>=1
    bigbad=[(w,[i for i,x in enumerate(v) if not goodbig(x)],[ (x['small'],x['ov'],x['over']) for x in v]) for w,v in big if not all(goodbig(x) for x in v)]
    report('at the largest text setting the chart text grows with it (18px or more), contrast holds, and no two chart labels overlap, on the Production room, the Board room and the Guide at 390 and 1280 px',not bigbad,str(bigbad)[:600])
    # keyboard: every panel opens and closes from the keyboard
    pg=fresh(b);begin(pg,'analyst',2,2);goto_month(pg,t0)
    pg.evaluate("()=>{const d=document.querySelector('#pnews details.pq');d.open=false;d.querySelector('summary').focus()}");pg.keyboard.press('Enter');pg.wait_for_timeout(250)
    opened=pg.evaluate("()=>document.querySelector('#pnews details.pq').open");pg.keyboard.press('Enter');pg.wait_for_timeout(250);closed2=pg.evaluate("()=>!document.querySelector('#pnews details.pq').open")
    # the open or closed state is remembered when the news redraws
    pg.keyboard.press('Enter');pg.wait_for_timeout(200);pg.evaluate("()=>{pRefresh()}");pg.wait_for_timeout(300);kept=pg.evaluate("()=>document.querySelector('#pnews details.pq').open")
    pg.close()
    report('each panel opens and closes from the keyboard, and stays open when the screen redraws',opened and closed2 and kept,f'{opened} {closed2} {kept}')
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'))
sys.exit(0 if all(results) else 1)
