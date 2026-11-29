#!/usr/bin/env python3
"""Checks for the yearly objectives, the debriefs and the challenge goals (Package C, R22, chunks Y1 and Y2; js/28l-objectives.js). Display only.

(1) Who sees it: at the Coach and Planner levels the Design room shows the year's objective, the Board room its result and debrief, and the final screen the challenge goals; at Off (the real test) none of the three cards
appears. On both tracks.
(2) The schedule: year 1 forecasting (error at most 9%), year 2 service (fill at least 94%), year 3 leftovers (at most 6% of the bikes received), year 4 the share of the hindsight profit (at least 72%), each target equal to the
board's own four-star line (STAR_T), and the Design room states the right one in each year.
(3) The measures: for four-year games with different order sizes (so some objectives are met and some missed), and a game in which the player is dismissed early, each year's value and its met or not met are recomputed here from
the raw fields of the result (the forecast against the mean demand, demand served, leftovers over bikes received, profit over the perfect profit), with the board's own definitions.
(4) The debriefs: every figure in every debrief (the error and which way each bike's forecast missed, the larger leak and both amounts, the critical ratio of each bike, the overage cost of a leftover bike, the four leaks and the biggest)
is recomputed here from the result and the game's cost and clearance figures, and the sentences agree with them.
(5) The challenge goals: each of the six, and the count, recomputed here from the years played, including the dismissed run (where "all four objectives" cannot be met).
(6) Display only: the same world played with the objectives off and on gives the same profit, ratio and stars in every year.   (7) The cards fit from 320 to 1280 px, light and dark, with contrast of 4.5:1 and text of 12 px or more.
(8) The module touches no game state and stores nothing; the Updates tab has the entry and the plan no longer lists the item.   (9) No page errors.
Run:  python3 tests/test_objectives.py   (needs Python 3 and Playwright; about three minutes)"""
import os,sys,re,math,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAMEPATH,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_objectives_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={OBJS,GOALS,STAR_T,clearUnit,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
def rnd(x,d):
    f=10**d;return math.floor(x*f+0.5)/f
TABLE=[('fcErr','low',0.09,'fc'),('fill','high',0.94,'fill'),('leftPct','low',0.06,'left'),('ratio','high',0.72,'ratio')]
NAME={'C':'Commuter','T':'Trail'}
START=r"""({track,help,seed})=>{window.__vc.newGame({events:false,help,seed,track,fire:true});window.__vc.render();return 1}"""
PLAYYEAR=r"""({f})=>{const vc=window.__vc,G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 [[0,0,4,Math.max(1,Math.round(46*f)),Math.max(1,Math.round(24*f))],[1,0,6,Math.max(1,Math.round(30*f)),Math.max(1,Math.round(15*f))]].forEach(a=>vc.applySchedule(...a));
 let n=0;while(vc.G().m<12&&n++<40){const g=vc.G();if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={C:null,T:null,ok:false});lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};}vc.stepMonth();}
 vc.closeYear();vc.G().phase='board';vc.render();return 1}"""
RAW=r"""()=>{const G=window.__vc.G(),R=G.results[G.results.length-1];const D=R.D;return {y:G.results.length,fc:R.fc,meanDem:R.meanDem,sold:R.sold,dem:R.dem,leftTot:R.leftTot,recTot:R.recTot,profit:R.profit,perfect:R.perfect,failed:!!R.failed,fcErr:R.fcErr,fill:R.fill,leftPct:R.leftPct,ratio:R.ratio,stars:R.starsRaw,
  lostMargin:R.lostMargin,over:R.over,hold:R.hold,prem:R.prem,P:{C:D.C.P,T:D.T.P},cmin:{C:R.cmin.C,T:R.cmin.T},clr:{C:window.__vc.clearUnit('C',D),T:window.__vc.clearUnit('T',D)}}}"""
CARD=r"""()=>{const c=document.querySelector('.card.obj');return c?c.innerText:null}"""
def cr(raw,k):
    cu=raw['P'][k]-raw['cmin'][k];co=raw['cmin'][k]-raw['clr'][k];return min(0.99,max(0.01,cu/(cu+co))),co
def play_run(pg,factors,help=1,track='analyst',seed='ob-1'):
    pg.evaluate(START,{'track':track,'help':help,'seed':seed});pg.wait_for_timeout(250);years=[]
    for y,f in enumerate(factors):
        design=pg.evaluate(CARD)
        pg.evaluate(PLAYYEAR,{'f':f});pg.wait_for_timeout(200)
        raw=pg.evaluate(RAW);board=pg.evaluate(CARD);years.append({'design':design,'raw':raw,'board':board})
        if pg.evaluate("()=>{const G=window.__vc.G();const R=G.results[G.results.length-1];return !!(G.y===3||R.fired)}"):
            pg.click('#nxt');pg.wait_for_timeout(300);break
        pg.click('#nxt');pg.wait_for_timeout(250)
    final=pg.evaluate(CARD);return years,final
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1000,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':1400},color_scheme=scheme);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(300);return c,pg
    # schedules: factors scale the order each year
    runs=[('ob-1','analyst',[1.0,0.7,1.3,0.9]),('ob-2','director',[0.8,1.1,0.6,1.0]),('ob-3','analyst',[0.25,0.25,0.25,0.25])]
    data=[]
    for seed,track,fs in runs:
        c,pg=page();yrs,final=play_run(pg,fs,1,track,seed);data.append((seed,track,yrs,final));c.close()
    # ---- 2. the schedule
    c,pg=page();star=pg.evaluate("()=>window.__vc.STAR_T");objs=pg.evaluate("()=>window.__vc.OBJS.map(o=>({key:o.key,dir:o.dir,target:o.target,topic:o.topic}))");c.close()
    sch_ok=len(objs)==4 and all(o['key']==t[0] and o['dir']==t[1] and abs(o['target']-t[2])<1e-12 and abs(star[t[3]][1]-t[2])<1e-12 for o,t in zip(objs,TABLE))
    topics=['Forecasting','Service level','cost of leftover','trade-offs']
    d_ok=True
    for seed,track,yrs,final in data[:2]:
        for y,v in enumerate(yrs):
            if not v['design'] or f"Year {y+1} objective" not in v['design'] or topics[y] not in v['design']:d_ok=False
    report('the schedule is forecasting, service, leftovers and the share of the hindsight profit, each target equal to the board\'s four-star line, and the Design room states the right objective in each year',sch_ok and d_ok,objs[:1] if not sch_ok else 'both tracks')
    # ---- 3. measures
    bad=[];n=0
    for seed,track,yrs,final in data:
        for y,v in enumerate(yrs):
            r=v['raw'];n+=1
            fcErr=(abs(r['fc']['C']-r['meanDem']['C'])/r['meanDem']['C']+abs(r['fc']['T']-r['meanDem']['T'])/r['meanDem']['T'])/2
            vals={'fcErr':fcErr,'fill':r['sold']/r['dem'],'leftPct':r['leftTot']/r['recTot'] if r['recTot']>0 else 0,'ratio':r['profit']/r['perfect'] if r['perfect']>0 else 0}
            key,dr,tg,_=TABLE[y];val=vals[key];met=(val<=tg+1e-9) if dr=='low' else (val>=tg-1e-9)
            for kk in vals:
                if abs(vals[kk]-r[kk])>1e-9:bad.append((seed,y,'measure',kk,vals[kk],r[kk]))
            txt=v['board'] or ''
            shown=re.search(r"Your [a-z ]+: ([\d.,]+)%",txt)
            if not(f"Year {y+1} objective: {'met' if met else 'not met'}" in txt and shown and abs(float(shown.group(1).replace(',',''))-rnd(val*100,1))<1e-9):bad.append((seed,y,'card',met,shown.group(1) if shown else None,rnd(val*100,1)))
    mets=[(re.search(r"objective: (met|not met)",(v['board'] or ''))or [None,None])[1] for _,_,yrs,_ in data for v in yrs]
    report('every year\'s value and its met or not met equal an independent evaluation from the result\'s raw fields, in %d game-years across both tracks and a dismissed run, with both outcomes occurring'%n,not bad and 'met' in mets and 'not met' in mets,bad[:2] or f"{mets.count('met')} met, {mets.count('not met')} not met")
    # ---- 4. the debriefs
    dbad=[]
    for seed,track,yrs,final in data:
        for y,v in enumerate(yrs):
            r=v['raw'];t=re.sub(r'\s+',' ',v['board'] or '');dm=t.split('Debrief')[-1]
            big_is_lost=r['lostMargin']>r['over'];fm=lambda x:f"${x/1000:,.2f}M"
            if y==0:
                bias={k:(r['fc'][k]-r['meanDem'][k])/r['meanDem'][k] for k in 'CT'}
                ok=(f"missed by {rnd(r['fcErr']*100,1):.1f}% on average" in dm and all(f"{NAME[k]} {'over' if bias[k]>=0 else 'under'} by {rnd(abs(bias[k])*100,1):.1f}%" in dm for k in 'CT')
                    and ("lost margin from stockouts" if big_is_lost else "the loss on leftover bikes") in dm and f"{fm(max(r['lostMargin'],r['over']))} against {fm(min(r['lostMargin'],r['over']))}" in dm and "3.6%" in dm)
            elif y==1:
                crs={k:cr(r,k)[0] for k in 'CT'}
                ok=(f"{rnd(r['fill']*100,1):.1f}% of demand was served" in dm and f"Commuter {crs['C']:.2f} and Trail {crs['T']:.2f}" in dm and f"{min(crs.values()):.2f} or more" in dm
                    and ("lost margin from stockouts" if big_is_lost else "the loss on leftover bikes") in dm and f"{fm(max(r['lostMargin'],r['over']))} against {fm(min(r['lostMargin'],r['over']))}" in dm)
            elif y==2:
                ok=(f"Leftovers were {rnd(r['leftTot']/r['recTot']*100,1):.1f}% of the bikes received" in dm and f"cost {fm(r['over'])} against {fm(r['lostMargin'])} of margin lost" in dm
                    and all(re.search(NAME[k]+r" \$([\d,]+)",dm) and abs(float(re.search(NAME[k]+r" \$([\d,]+)",dm).group(1).replace(',',''))-cr(r,k)[1])<=0.51 for k in 'CT') and f"{fm(r['hold'])} this year" in dm)
            else:
                leaks=sorted([('lost margin from stockouts',r['lostMargin']),('the loss on leftover bikes',r['over']),('holding cost',r['hold']),('speed premiums and tariffs',r['prem'])],key=lambda x:-x[1])
                ok=(f"earned {rnd(r['profit']/r['perfect']*100,1):.1f}% of the profit" in dm and all(fm(x) in dm for x in (r['lostMargin'],r['over'],r['hold'],r['prem'])) and f"the biggest was {leaks[0][0]}" in dm)
            if not ok:dbad.append((seed,y,dm[:200]))
    report('every figure and every judgement in every debrief (which way each forecast missed, the larger leak and both amounts, the critical ratios, the overage costs, the four leaks and the biggest) agrees with an independent recomputation',not dbad,dbad[:1])
    # ---- 5. challenge goals
    gbad=[]
    for seed,track,yrs,final in data:
        rs=[v['raw'] for v in yrs];ydone=len(rs)
        def objmet(i):
            r=rs[i];key,dr,tg,_=TABLE[i];val={'fcErr':(abs(r['fc']['C']-r['meanDem']['C'])/r['meanDem']['C']+abs(r['fc']['T']-r['meanDem']['T'])/r['meanDem']['T'])/2,'fill':r['sold']/r['dem'],'leftPct':r['leftTot']/r['recTot'],'ratio':r['profit']/r['perfect']}[key]
            return (val<=tg+1e-9) if dr=='low' else (val>=tg-1e-9)
        goals=[('Meet all four yearly objectives',ydone>=4 and all(objmet(i) for i in range(4))),('Serve 97% of demand or more in a year',any(r['sold']/r['dem']>=0.97-1e-9 for r in rs)),('Keep leftovers to 3% of the bikes received or less in a year',any(r['leftTot']/r['recTot']<=0.03+1e-9 for r in rs)),
            ('Forecast within 5% of demand in a year',any((abs(r['fc']['C']-r['meanDem']['C'])/r['meanDem']['C']+abs(r['fc']['T']-r['meanDem']['T'])/r['meanDem']['T'])/2<=0.05+1e-9 for r in rs)),('Earn 80% of the hindsight profit or more in a year',any(r['profit']/r['perfect']>=0.80-1e-9 for r in rs)),('Never lose money and never fail a review',all(r['profit']>0 and not r['failed'] for r in rs))]
        t=final or '';ok=f"Challenge goals: {sum(1 for _,v in goals if v)} of 6 met" in t
        for text,v in goals:
            m=re.search(r"(Met|Not met): "+re.escape(text),t)
            if not(m and (m.group(1)=='Met')==v):ok=False
        yo=[re.search(rf"Year {i+1}, [^:]+: ([\d.]+)% against a target of (at most|at least) (\d+)%, (met|not met)",t) for i in range(ydone)]
        for i,mm in enumerate(yo):
            if not(mm and mm.group(4)==('met' if objmet(i) else 'not met')):ok=False
        if not ok:gbad.append((seed,ydone,t[:140]))
    dism=data[2];report('the six challenge goals, their count and the yearly objectives listed on the final screen equal an independent evaluation of the years played, in three runs including one where the player is dismissed after %d years (so "all four" cannot be met)'%len(dism[2]),not gbad and len(dism[2])<4,gbad[:1] or f"runs of {[len(x[2]) for x in data]} years")
    # ---- 1 and 6. who sees it, and nothing changes
    seen={}
    for help in (0,1,2):
        for track in ('analyst','director'):
            c,pg=page();pg.evaluate(START,{'track':track,'help':help,'seed':'ob-1'});pg.wait_for_timeout(250);d=pg.evaluate(CARD);pg.evaluate(PLAYYEAR,{'f':1.0});pg.wait_for_timeout(200);bd=pg.evaluate(CARD);raw=pg.evaluate(RAW)
            fin=pg.evaluate("()=>{const vc=window.__vc;const G=vc.G();G.phase='final';vc.render();return document.querySelector('.card.obj')?document.querySelector('.card.obj').innerText:null}")
            seen[(help,track)]=(bool(d),bool(bd),bool(fin),raw['profit'],raw['ratio'],tuple(raw['stars']));c.close()
    vis_ok=all(seen[(0,t)][:3]==(False,False,False) and seen[(h,t)][:3]==(True,True,True) for t in ('analyst','director') for h in (1,2))
    same_ok=all(seen[(0,t)][3:]==seen[(h,t)][3:] for t in ('analyst','director') for h in (1,2))
    report('at the Coach and Planner levels the Design room, the Board room and the final screen each show a card, at Off none of them does, on both tracks',vis_ok,{k:v[:3] for k,v in seen.items()})
    report('the same world played with the objectives off and on gives the same profit, the same share of the hindsight profit and the same stars: they are display only',same_ok,{k:v[3:5] for k,v in list(seen.items())[:3]})
    # ---- 7. fit
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.querySelector('.card.obj');if(!r)return {missing:true};let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,li,span,b,h3,h4').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      const cr=r.getBoundingClientRect();r.querySelectorAll('*').forEach(e=>{if(!e.offsetParent)return;const b=e.getBoundingClientRect();if(b.width&&b.right>cr.right+1)over.push(e.tagName)});if(cr.right>innerWidth+1)over.push('card');
      return {worst:+worst.toFixed(2),small,bad,over:over.slice(0,3),page:document.documentElement.scrollWidth>innerWidth+1}}"""
    fit=[]
    for scheme in ('light','dark'):
        c,pg=page(1000,scheme);pg.evaluate(START,{'track':'analyst','help':1,'seed':'ob-3'});pg.wait_for_timeout(250)
        for f in (0.25,0.25):
            pg.evaluate(PLAYYEAR,{'f':f});pg.wait_for_timeout(200)
            if pg.evaluate("()=>window.__vc.G().results[window.__vc.G().results.length-1].fired"):break
            pg.click('#nxt');pg.wait_for_timeout(250)
        for w in (320,360,390,768,1280):
            pg.set_viewport_size({'width':w,'height':1400});pg.wait_for_timeout(150)
            for ph in ('board','final','design'):
                pg.evaluate("(ph)=>{const vc=window.__vc;vc.G().phase=ph;vc.render()}",ph);pg.wait_for_timeout(250);x=pg.evaluate(CHK)
                if x.get('missing') or x['bad'] or x['over'] or x['page'] or x['small']<11.9 or x['worst']<4.5:fit.append((scheme,w,ph,x))
        c.close()
    report('the objective, debrief and goals cards fit from 320 to 1280 px in light and dark on the Design, Board and final screens: nothing runs past the card, text is 12 px or more and contrast is 4.5:1 or better',not fit,fit[:1])
    # ---- 8. static and Updates
    js=open(os.path.join(SRC,'js','28l-objectives.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
    touch=re.findall(r'(?<![A-Za-z0-9_$.])G\.(?!results|cfg)|stepMonth|applySchedule|closeYear|newGame|localStorage|sessionStorage|store\.|saveGame',code)
    cc=b.new_context(viewport={'width':1100,'height':900});cc.add_init_script("window.GF_FLAT=true");q=cc.new_page();q.on('pageerror',lambda e:errs.append(str(e)[:200]));q.goto(URL);q.wait_for_timeout(450);q.evaluate("()=>selectTab('changes')");q.wait_for_timeout(600)
    upd=q.evaluate("()=>document.getElementById('g-changes')?document.getElementById('g-changes').textContent:''");cc.close()
    report('the module reads only the results and the help level and stores nothing; the Updates tab has the entry and the plan no longer lists yearly objectives','Yearly objectives, debriefs and challenge goals' in upd and 'Yearly objectives and challenge goals' not in upd and not touch,touch[:3])
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
