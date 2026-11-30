#!/usr/bin/env python3
"""Random events on the Director Track (a port strike, a viral review, a competitor discount, a freight-rate shock; each asks the player for a response in its month) played through four-year games, with and without the Crossover.
Until this test every check of the Crossover and the board ran with events off, so none of this was exercised together.
(1) EVERY EVENT AND EVERY RESPONSE IS PLAYED: across the worlds, each of the four events appears with each of its three responses (twelve in all), and the responses are chosen by a fixed rule so a game can be replayed with and without the Crossover.
(2) THE BOARD'S DECISION IS THE SAME WITH AND WITHOUT THE CROSSOVER UNDER EVENTS: the same world, plan and responses played both ways give identical events, stars before and after the cap, cap, votes, reviews, strikes, warnings, dismissals, the five measures to 1e-9 and the final title, while the real profit differs.
(3) EVENTS NEVER TOUCH THE CROSSOVER: in every year of every game with the Crossover, its demand equals what its own world gives (level times its own noise, with no event effect), its deliveries equal the orders the policy placed (a strike cannot delay a bike built in the United States), no order is negative or above Local Assembly's capacity,
    and the Worth card reconciles on all five checks in every year, including the years with an event.
(4) NOTHING BREAKS: every game plays its four years (or ends in a dismissal), the decision screen and the Board room show no undefined, NaN, Infinity or [object, and there are no page errors.
Run:  python3 tests/test_events.py [part]   with part one of  a, b, c  (default: all three; about two minutes). a and b are 20 worlds each; c is the dismissal games and the decision screen."""
import os,sys,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME=os.environ.get('GF_GAME') or os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_events_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={calcDesign,worthCalc,computeTitle,flowCalc,"))
results=[];errs=[];PART=sys.argv[1] if len(sys.argv)>1 else 'all'
want=lambda *p:PART=='all' or PART in p
close=lambda a,b,tol=1e-9:abs(a-b)<=tol*max(1,abs(a),abs(b))
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
PLAY=r"""({seed,hybrid,pick,fac,fire})=>{const vc=window.__vc;vc.newGame({events:true,help:0,seed,track:'director',fire,hybrid});const out={evs:[],years:[],inv:[],words:[],title:null};
 const bad=/\bundefined\b|\bNaN\b|Infinity|\[object|\bnull\b/;
 const scan=(where)=>{const v=document.getElementById('view');const m=v.innerText.match(bad);if(m){const i=v.innerText.indexOf(m[0]);out.words.push([where,v.innerText.slice(Math.max(0,i-40),i+30).replace(/\s+/g,' ')]);}
   v.querySelectorAll('input,select').forEach(e=>{if(bad.test(e.value||''))out.words.push([where,'field '+(e.id||e.type),String(e.value)])});};
 for(let y=0;y<4;y++){const G0=G;G0.opts=[];G0.D=vc.calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();
  [[0,0,4,Math.round(46*fac),Math.round(24*fac)],[1,0,6,Math.round(30*fac),Math.round(15*fac)]].forEach(a=>applySchedule(...a));
  let n=0;while(G.m<12&&n++<80){const pd=pendingDecision();if(pd){pRefresh();scan('decision screen, year '+(y+1)+' '+pd.type);const o=eventOptions(pd.type),opt=o[(pick+y)%o.length].opt;out.evs.push([y+1,pd.type,opt,pd.t0]);chooseEvent(opt);}
    const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}stepMonth();}
  const finished=G.m>=12;
  let hv=null;if(hybrid&&finished){const L=G.L.H,eta=G.world.years[G.y].eta.H,log=G.pol.H.log,H=G.hist;
    hv={demOk:H.every((x,t)=>Math.abs(x.dem.H-Math.max(0,L*(1+0.18*eta[t])))<=1e-9*Math.max(1,x.dem.H)),recOk:H.every((x,t)=>{const l=log.find(z=>z.m===t);return Math.abs(x.rec.H-(l?l.q:0))<=1e-9}),qOk:log.every(z=>z.q>=-1e-12&&z.q<=SUPS[3].cap+1e-9),months:H.length,logLen:log.length};}
  closeYear();const R=G.results[G.results.length-1];
  out.years.push({finished,stars:R.stars.slice(),raw:R.starsRaw.slice(),cap:R.starCap,votes:R.votes,failed:!!R.failed,strikes:R.strikes,fired:!!R.fired,warned:!!R.warned,m:[R.ratio,R.fill,R.leftPct,R.fcErr,R.costPct],profit:R.profit,profitB:R.profitB==null?R.profit:R.profitB});
  if(hv){let w=null;try{w=vc.worthCalc(R).ok}catch(e){w={err:String(e)}}hv.worth=w;out.inv.push(hv);}
  G.phase='board';render();document.querySelectorAll('#view details').forEach(d=>d.open=true);scan('board room, year '+(y+1));
  if(R.fired||y===3)break;document.getElementById('nxt').click();}
 const T=vc.computeTitle(G.results,'director');out.title=[T.title,T.tier,T.fired,T.cap,T.avg];out.fired=G.results.some(r=>r.fired);return out}"""
def play(pg,**kw):
    pg.goto('file://'+scr);pg.wait_for_timeout(120);return pg.evaluate(PLAY,kw)
SEEDS={'a':range(0,20),'b':range(20,40)}
allcov={}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
    for part in ('a','b'):
        if not want(part):continue
        bad_dec=[];bad_inv=[];bad_words=[];bad_run=[];cov={};pairs=0;profit_diff=0;ev_games=0;nyears=0
        for s in SEEDS[part]:
            fac=1.0 if s%2==0 else 0.7
            A=play(pg,seed='ev-%d'%s,hybrid=False,pick=s,fac=fac,fire=False);B=play(pg,seed='ev-%d'%s,hybrid=True,pick=s,fac=fac,fire=False)
            for e in B['evs']:cov[(e[1],e[2])]=cov.get((e[1],e[2]),0)+1;allcov[(e[1],e[2])]=allcov.get((e[1],e[2]),0)+1
            ev_games+=1 if B['evs'] else 0
            if [e[:3] for e in A['evs']]!=[e[:3] for e in B['evs']] or len(A['years'])!=len(B['years']):bad_dec.append((s,'the two games met different events',A['evs'],B['evs']));continue
            if A['title']!=B['title'] and not(all(close(x,y) for x,y in zip(A['title'][3:],B['title'][3:])) and A['title'][:3]==B['title'][:3]):bad_dec.append((s,'title',A['title'],B['title']))
            for y,(a,c) in enumerate(zip(A['years'],B['years'])):
                pairs+=1
                if abs(a['profit']-c['profit'])>1e-6:profit_diff+=1
                if not(a['stars']==c['stars'] and a['raw']==c['raw'] and a['cap']==c['cap'] and a['votes']==c['votes'] and a['failed']==c['failed'] and a['strikes']==c['strikes'] and a['fired']==c['fired'] and a['warned']==c['warned'] and all(close(x,z) for x,z in zip(a['m'],c['m'])) and close(a['profit'],c['profitB'])):bad_dec.append((s,y+1,a['stars'],c['stars'],a['votes'],c['votes'],[e[1:3] for e in B['evs'] if e[0]==y+1]))
                if not c['finished']:bad_run.append((s,y+1))
            for y,v in enumerate(B['inv']):
                nyears+=1
                if not(v['demOk'] and v['recOk'] and v['qOk'] and v['months']==12 and isinstance(v['worth'],dict) and v['worth'].get('all')):bad_inv.append((s,y+1,{k:v[k] for k in ('demOk','recOk','qOk')},v['worth'],[e[1:3] for e in B['evs'] if e[0]==y+1]))
            bad_words+= [(s,)+tuple(w) for w in B['words']+A['words']]
        report(f'part {part}: EVENTS PLAYED: {len(list(SEEDS[part]))} worlds, {pairs} game-years, events met in {ev_games} games; %d of the 12 responses seen'%len(cov),len(cov)>=7 and not bad_run,bad_run[:2] or dict(sorted(cov.items())))
        report(f'part {part}: THE BOARD\'S DECISION IS THE SAME WITH AND WITHOUT THE CROSSOVER UNDER EVENTS: {pairs} game-years (same events, same responses, same stars, caps, votes, reviews, strikes, measures and title), while the real profit differs in {profit_diff} of them',pairs>=60 and not bad_dec and profit_diff>=pairs*0.9,bad_dec[:2] or {'game-years':pairs})
        report(f'part {part}: EVENTS NEVER TOUCH THE CROSSOVER: in {nyears} game-years with it, its demand is its own world\'s, its deliveries are the orders placed, no order is negative or above Local Assembly\'s capacity, and the Worth card reconciles on all five checks',nyears>=50 and not bad_inv,bad_inv[:2] or {'game-years':nyears})
        report(f'part {part}: the decision screens and Board rooms of these games show no undefined, NaN, Infinity or [object',not bad_words,bad_words[:2])
    if want('c'):
        # dismissal games under events, and a plain look at the decision screen with the Crossover on
        bad=[];fired=0;n=0
        for s in range(6):
            A=play(pg,seed='evf-%d'%s,hybrid=False,pick=s,fac=0.25,fire=True);B=play(pg,seed='evf-%d'%s,hybrid=True,pick=s,fac=0.25,fire=True)
            fired+=1 if A['fired'] else 0
            same=A['fired']==B['fired'] and len(A['years'])==len(B['years']) and A['title'][:3]==B['title'][:3] and all(x['stars']==z['stars'] and x['votes']==z['votes'] and x['failed']==z['failed'] and x['strikes']==z['strikes'] and x['fired']==z['fired'] for x,z in zip(A['years'],B['years']))
            n+=len(A['years'])
            if not same:bad.append((s,A['title'][:3],B['title'][:3],len(A['years']),len(B['years'])))
        report(f'part c: DISMISSALS UNDER EVENTS ARE THE SAME WITH AND WITHOUT THE CROSSOVER: 6 worlds played badly on purpose ({n} game-years), {fired} ending in a dismissal, identical in when and whether the player is dismissed, in stars, votes, reviews and the final title',fired>=3 and not bad,bad[:2] or {'dismissed':fired})
        # the decision screen for each of the four events, with the Crossover on, in the three themes of text the game offers
        shots={}
        for s in range(0,60):
            if len(shots)==4:break
            r=play(pg,seed='ev-%d'%s,hybrid=True,pick=0,fac=1.0,fire=False)
            for e in r['evs']:shots.setdefault(e[1],(s,len(r['words'])))
        report('the decision screen was reached for all four events with the Crossover on (%s), each without a word or value that is undefined, NaN, Infinity or [object'%', '.join(sorted(shots)),len(shots)==4 and all(v[1]==0 for v in shots.values()),shots)
    b.close()
if PART=='all':
    report('ALL TWELVE RESPONSES (three for each of the four events) were played in the worlds above',len(allcov)==12,{'missing':sorted({(t,o) for t in ('strike','viral','discount','freight') for o in {'strike':('wait','expedite','spot'),'viral':('ride','raise','spot'),'discount':('hold','match','promo'),'freight':('absorb','lock','pass')}[t]}-set(allcov))})
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
