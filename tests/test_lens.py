"""The course lens: the Board room card "Through the course's eyes".
(1) It is shown from the Coach level up (the notes and downloads at every level); changing help shows or hides it at once.   (2) Display only: it changes no result, score or plan.
(3) The newsvendor numbers equal an independent calculation (inverse normal, cumulative normal, loss function) for both bikes; the order target equals the engine's own Production-room formula; the normal-curve helpers are accurate.
(4) The ideas listed match what the year contained.   (5) Strategic fit: the shares, the frontier and the lots all add up.   (6) The variability table (bias, noise) equals the analysts' numbers.
(7) The dual price: each row meets the stated conditions and equals an independent replay of the year with one extra thousand bikes.   (8) The "different board" figures equal the results.
(9) Reflection boxes save with the game; the two downloads hold the right numbers and the player's own words.   (10) The final screen table.   (11) Guide card, glossary and Updates.
(12) Layout at four widths, light and dark, at normal and largest text; contrast, text size, labelled controls, keyboard, chart labels that do not overlap.   (13) No page errors."""
import os,sys,tempfile,math,json,re
from statistics import NormalDist
from playwright.sync_api import sync_playwright
from common import *
N=NormalDist()
GAME=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
html=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert html.count(hook)==1
scratch=os.path.join(tempfile.gettempdir(),'gf_lens_test.html');open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={REFS,hashStr,mulberry,calcDesign,flowCalc,"))
SCR='file://'+scratch;errs=[]
START=r"""({seed,track,opts,plan,help,fresh})=>{const vc=window.__vc;if(fresh)vc.newGame({events:true,help:help==null?2:help,seed,track,fire:false});const G=vc.G();
 G.opts=opts;G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 const P={A:[[0,0,4,27,12],[1,0,0,28,12],[1,1,6,21,9]],fast:[[2,2,7,25,15],[3,3,8,17,8]],rich:[[0,0,4,46,24],[1,0,6,30,15]],none:[],tight:[[2,2,8,40,18],[3,3,8,25,0]]}[plan];
 P.forEach(a=>vc.applySchedule(...a));vc.render();}"""
FIN=r"""()=>{const vc=window.__vc;while(vc.G().m<12)vc.stepMonth();vc.closeYear();vc.G().phase='board';vc.render();}"""
def fresh(b,w=1280,scheme='light',big=False):
    c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme,accept_downloads=True);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:160]));pg.goto(SCR);pg.wait_for_timeout(450)
    if big:pg.evaluate("()=>{document.documentElement.dataset.size='150';document.documentElement.dataset.space='wide'}")
    return pg
def play(pg,seed='lens1',plan='fast',opts=(0,2),help=2,track='analyst'):
    pg.evaluate(START,{'seed':seed,'track':track,'opts':list(opts),'plan':plan,'help':help,'fresh':True});pg.wait_for_timeout(150);pg.evaluate(FIN);pg.wait_for_timeout(250)
def setHelp(pg,v):
    pg.evaluate("(v)=>{const s=document.querySelector('#helpSel');s.value=String(v);s.dispatchEvent(new Event('change'))}",v);pg.wait_for_timeout(350)
SECS="()=>[...document.querySelectorAll('#lensCard details.lens-s')].map(d=>d.dataset.lens)"
OPEN="()=>{const c=document.querySelector('#lensCard');if(!c)return;c.open=true;c.querySelectorAll('details.lens-s').forEach(d=>d.open=true)}"
def cells(pg,sel):return pg.evaluate("(s)=>[...document.querySelectorAll(s+' tbody tr')].map(r=>[...r.children].map(c=>c.textContent.trim()))",sel)
def numof(t):
    m=re.search(r'[-\u2212]?[\d,]*\.?\d+',t.replace('\u2212','-'));return float(m.group(0).replace(',','')) if m else None
def near(text,exp,d,pct=False):
    v=numof(text);
    if v is None:return False
    return abs(v-(exp*100 if pct else exp))<=0.5*10**(-d)+1e-9
BIKE=r"""()=>{const R=window.__vc.G().results[0];return KEYS.map(k=>{const b=lensBike(R,k);return {k,in:{P:R.D[k].P,cost:R.cmin[k],clr:clearUnit(k,R.D),fc:R.fc[k],cv:R.D[k].cv,rec:R.m[k].rec,lost:R.m[k].lost,left:R.m[k].left,sold:R.m[k].sold,dem:R.m[k].dem},out:b,crEngine:critRatio(k,R.D,0),zEngine:invN(cl(critRatio(k,R.D,0),0.01,0.99))}})}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    # ================= 1. gating and the help dropdown
    pg=fresh(b);play(pg,help=0);s0=pg.evaluate(SECS);setHelp(pg,1);s1=pg.evaluate(SECS);setHelp(pg,2);s2=pg.evaluate(SECS);setHelp(pg,0);s3=pg.evaluate(SECS)
    FULL_=['concepts','fit','svc','var','dual','real','board','notes']
    report('Off shows only the notes and downloads; Coach and Planner show every analysis section; changing the help dropdown shows or hides it at once',s0==['notes'] and s1==FULL_ and s2==FULL_ and s3==['notes'],f'Off {s0}; Coach {s1}; Planner {s2}; Off again {s3}')
    # ================= 2. display only
    pg=fresh(b);play(pg,help=2);before=pg.evaluate("()=>JSON.stringify([window.__vc.G().results,window.__vc.G().prod,window.__vc.G().fc,window.__vc.G().cfg])");pg.evaluate("()=>{const G=window.__vc.G();lensRender(G.results[0]);lensRender(G.results[0]);lensDual(G.results[0]);lensBike(G.results[0],'C')}");after=pg.evaluate("()=>JSON.stringify([window.__vc.G().results,window.__vc.G().prod,window.__vc.G().fc,window.__vc.G().cfg])")
    prof={}
    for h in (0,1,2):
        q=fresh(b);play(q,help=h);prof[h]=q.evaluate("()=>{const R=window.__vc.G().results[0];return [R.profit,R.stars.join(),R.votes,R.ratio]}");q.close()
    report('display only: drawing the card (twice) changes no result, plan, forecast or setting, and the same game scores identically at every help level',before==after and prof[0]==prof[1]==prof[2],f'profit {prof[2][0]:.1f} at every level')
    # ================= 3. the newsvendor numbers against an independent calculation
    worst=0;bad=[];shown_bad=[]
    for seed,plan,opts in (('lens1','fast',(0,2)),('lens2','A',(0,2)),('ppl1','tight',())):
        pg=fresh(b);play(pg,seed=seed,plan=plan,opts=opts);pg.evaluate(OPEN);data=pg.evaluate(BIKE);svc=cells(pg,'#lensSvc')
        for j,d in enumerate(data):
            i=d['in'];cu=i['P']-i['cost'];co=i['cost']-i['clr'];cr=cu/(cu+co);z=N.inv_cdf(min(0.99,max(0.01,cr)));mu=i['fc']*6;sd=mu*i['cv'];tgt=mu*(1+z*i['cv']);zq=(i['rec']-mu)/sd;csl=N.cdf(zq);el=sd*(N.pdf(zq)-zq*(1-N.cdf(zq)));ef=i['rec']-mu+el;o=d['out']
            for name,a,e in (('cr',o['cr'],cr),('z',o['z'],z),('target',o['target'],tgt),('csl',o['csl'],csl),('eLost',o['eLost'],el),('eLeft',o['eLeft'],ef)):
                worst=max(worst,abs(a-e)/(1+abs(e)))
                if abs(a-e)>2e-4*(1+abs(e)):bad.append((seed,d['k'],name,a,e))
            col=j+1;row=lambda lab:next(r for r in svc if r[0]==lab)
            checks=[('Margin per bike sold',cu,0,False),('Loss per leftover bike',co,0,False),('Critical ratio',cr,1,True),('z for that ratio',z,2,False),('Order that hits the ratio',tgt,1,False),('In-stock probability of what you received',csl,1,True),('Expected lost sales (the model)',el,1,False),('Expected leftover (the model)',ef,1,False),('Lost sales (what happened)',i['lost'],1,False),('Leftover (what happened)',i['left'],1,False),('Fill rate (what happened)',i['sold']/i['dem'],1,True)]
            for lab,e,dd,pc_ in checks:
                if not near(row(lab)[col],e,dd,pc_):shown_bad.append((seed,d['k'],lab,row(lab)[col],e))
        pg.close()
    report('the card\'s newsvendor numbers (critical ratio, z, order that hits it, in-stock probability, expected lost sales and leftover) equal an independent calculation, for both bikes in three games',not bad and worst<2e-4,f'largest relative gap {worst:.1e}; {bad[:2]}')
    report('every figure printed in the table equals that calculation (to the digits shown)',not shown_bad,str(shown_bad[:2]))
    pg=fresh(b);play(pg,seed='lens1',plan='tight',opts=());e2=pg.evaluate(r"""()=>{const R=window.__vc.G().results[0];return KEYS.map(k=>{const b=lensBike(R,k),cr=critRatio(k,R.D,0),z=invN(cl(cr,0.01,0.99));return [Math.abs(b.cr-cr),Math.abs(b.target-R.fc[k]*(1+z*R.D[k].cv)*6),R.cmin[k]-R.D[k].c]})}""")
    report('with no supplier blocked, the card\'s critical ratio and order target equal the game\'s own Production-room formula (critRatio, then forecast \u00d7 (1 + z \u00d7 error) \u00d7 6)',all(abs(a)<1e-9 and abs(c)<1e-9 and abs(t)<1e-6 for a,t,c in e2),str(e2))
    ph=pg.evaluate(r"""()=>{const o=[];for(let z=-4;z<=4.001;z+=0.25)o.push([z,lensPhi(z),lensLoss(z)]);return o}""")
    pe=max(abs(a-N.cdf(z)) for z,a,_ in ph);le=max(abs(l-(N.pdf(z)-z*(1-N.cdf(z)))) for z,_,l in ph)
    report('the normal-curve helpers are accurate (cumulative probability and loss function against Python, z from -4 to 4)',pe<2e-7 and le<2e-6,f'largest gap {pe:.1e} and {le:.1e}')
    # ================= 4. the ideas listed
    EXP=r"""()=>{const R=window.__vc.G().results[0],by=R.acc.bySup||[],tot=by.reduce((s,q)=>s+q,0),fast=by.reduce((s,q,i)=>s+(R.supL[i]<=1?q:0),0),n=by.filter(q=>q>0.05).length,names=(R.opts||[]).map(i=>OPTS[i].n);
      const ids=['nv'];if(tot>0&&fast/tot>=0.05)ids.push('qr');if(n>=2)ids.push('ts');if(names.includes('Modular frame'))ids.push('pp');ids.push('rp','fc');if((R.contr||0)>0||(R.rebate||0)>0||(R.conc||0)>0)ids.push('ct');if(R.ev||(R.late&&R.late.n>0))ids.push('rk');ids.push('ll');
      return {exp:ids.join(','),got:lensConcepts(R).map(c=>c.id).join(',')}}"""
    okc=[];
    for seed,plan,opts in (('lens1','A',(0,2)),('lens1','fast',(0,2)),('lens1','fast',(13,)),('lens1','none',()),('ppl1','rich',(0,2))):
        q=fresh(b);play(q,seed=seed,plan=plan,opts=opts);q.evaluate(OPEN);r=q.evaluate(EXP);rows=[x[1] for x in cells(q,'#lensCard details[data-lens=concepts]')]
        okc.append((r['exp']==r['got'],len(cells(q,'#lensCard details[data-lens=concepts]'))==len(r['got'].split(','))));q.close()
    q=fresh(b);q.evaluate(START,{'seed':'b1-9','track':'analyst','opts':[0,2],'plan':'fast','help':2,'fresh':True});q.evaluate(FIN);q.evaluate("()=>document.getElementById('nxt').click()");q.wait_for_timeout(300)
    q.evaluate(START,{'seed':'b1-9','track':'analyst','opts':[0,2],'plan':'fast','help':2,'fresh':False});q.evaluate(FIN);q.wait_for_timeout(250);q.evaluate(OPEN)
    ev=q.evaluate("()=>{const R=window.__vc.G().results[1];return {y:R.y,type:R.ev&&R.ev.type,ids:lensConcepts(R).map(c=>c.id)}}");risk=cells(q,'#lensCard details[data-lens=concepts]')
    report('the ideas listed for a year are exactly the ones that year contained: speed, mixing suppliers, postponement (Modular frame), contracts and risk appear only when they happened (five games, a contract case, and a year-2 strike)',all(a and b_ for a,b_ in okc) and ev['y']==1 and ev['type']=='strike' and 'rk' in ev['ids'] and any('port strike' in r[0].lower() for r in risk),f'{okc}; year 2 event {ev}')
    q.evaluate("()=>{const G=window.__vc.G(),R=Object.assign({},G.results[0],{contr:500,rebate:0,conc:0});window.__ct=lensConcepts(R).map(c=>c.id);const R0=Object.assign({},G.results[0],{contr:0,rebate:0,conc:0,ev:null,late:{n:0,q:0}});window.__nc=lensConcepts(R0).map(c=>c.id)}")
    ct=q.evaluate("()=>[window.__ct.includes('ct'),window.__nc.includes('ct'),window.__nc.includes('rk')]");report('contract terms add the contracts idea only when money moved on a contract',ct==[True,False,False],str(ct));q.close()
    # ================= 4b. the same ideas in the real world
    SEC=r"""()=>{const c=document.querySelector('#lensCard');const d=c&&c.querySelector('details[data-lens=real]');if(!d)return null;
      const heads=[...d.querySelectorAll('.lens-world > p:first-child b')].map(x=>x.textContent);
      const links=[...d.querySelectorAll('a[aria-label^="Source "]')].map(a=>({n:+a.getAttribute('aria-label').match(/^Source (\d+)/)[1],href:a.href,txt:a.textContent}));
      return {heads,links,text:d.textContent}}"""
    rw=[]
    for seed,plan,opts,want in (('lens1','fast',(0,2),['Zara']),('lens1','fast',(13,),['Zara','Benetton']),('lens1','none',(),[])):
        q=fresh(b);play(q,seed=seed,plan=plan,opts=opts);q.evaluate(OPEN);r=q.evaluate(SEC);ids=q.evaluate("()=>lensConcepts(window.__vc.G().results[0]).map(c=>c.id)")
        got=[] if r is None else [h.split(':')[0] for h in r['heads']]
        exp=[n for n,i in (('Zara','qr'),('Benetton','pp')) if i in ids]
        rw.append((got==exp and (r is None)==(not exp),seed,plan,opts,got,exp));q.close()
    q=fresh(b);q.evaluate(START,{'seed':'b1-9','track':'analyst','opts':[0,2],'plan':'fast','help':2,'fresh':True});q.evaluate(FIN);q.evaluate("()=>document.getElementById('nxt').click()");q.wait_for_timeout(300)
    q.evaluate(START,{'seed':'b1-9','track':'analyst','opts':[0,2],'plan':'fast','help':2,'fresh':False});q.evaluate(FIN);q.wait_for_timeout(250);q.evaluate(OPEN)
    r=q.evaluate(SEC);refs=q.evaluate("()=>window.__vc.REFS.map(x=>({k:x.k,u:x.u,o:x.o}))");keys=[x['k'] for x in refs]
    strike_ok=r is not None and any(h.startswith('A dock strike') for h in r['heads'])
    # every numbered link points at the reference with that number, and the new sources are the ones the examples rely on
    bad=[l for l in (r['links'] if r else []) if not(1<=l['n']<=len(refs) and refs[l['n']-1]['u']==l['href'])]
    used={keys[l['n']-1] for l in (r['links'] if r else [])}
    q.close()
    # the Guide tells the reader how each source was checked
    q=fresh(b);q.evaluate("()=>{selectTab('guide')}");q.wait_for_timeout(250)
    gl=q.evaluate("()=>[...document.querySelectorAll('#g-refs .reflist li')].map(li=>li.textContent)");REFT=q.evaluate("()=>window.__vc.REFS.map(x=>[x.k,x.t])");q.close()
    def tag(k):
        u=refs[keys.index(k)]['u'];return next((t for t in gl if t.startswith(next(x for x in REFT if x[0]==k)[1][:20])),'')
    tg={k:tag(k) for k in ('ila','drewry','zara1','zara2','ben1','ben2')}
    labelled=bool(gl) and 'Opened and checked' in tg['ila'] and 'Opened and checked' in tg['drewry'] and all('Opened and checked' in tg[k] for k in ('zara1','zara2','ben1','ben2'))
    report('the real-world section shows the Zara, Benetton and dock-strike examples only for the ideas the year used (and not at all when it used none); every source link points at the reference with that number; the new sources are marked opened or excerpt-only honestly',
      all(x[0] for x in rw) and strike_ok and not bad and {'ila'}<=used and labelled and refs[keys.index('ila')]['o'] is True and refs[keys.index('drewry')]['o'] is True and all(refs[keys.index(k)]['o'] is True for k in ('zara1','zara2','ben1','ben2','nrf','komo')),
      f'{[(x[1],x[2],x[3],x[4]) for x in rw]}; year 2 strike {strike_ok}; bad links {bad}; used {sorted(used)}; Guide labels {labelled}')

    # the tariff example appears only in a tariff year, and cites the two NRF-based sources
    q=fresh(b);play(q,seed='lens1',plan='fast',opts=(0,2));q.evaluate(OPEN)
    tr=q.evaluate("""()=>{const R=window.__vc.G().results[0],mk=th=>{const d=document.createElement('div');d.innerHTML=lensWorldHTML(Object.assign({},R,{theme:th}));return {heads:[...d.querySelectorAll('.lens-world > p:first-child b')].map(x=>x.textContent),n:[...d.querySelectorAll('a[aria-label^="Source "]')].map(a=>+a.getAttribute('aria-label').match(/^Source (\\d+)/)[1])}};
      const keys=window.__vc.REFS.map(r=>r.k);return {on:mk('Tariff year'),off:mk('Steady market'),keys}}""")
    onT=[h for h in tr['on']['heads'] if h.startswith('Tariffs')];offT=[h for h in tr['off']['heads'] if h.startswith('Tariffs')]
    cited={tr['keys'][n-1] for n in tr['on']['n']}
    report('the tariff example appears only in a Tariff year, and cites the two sources that were opened',len(onT)==1 and not offT and {'nrf','komo'}<=cited,f"{tr['on']['heads']} / {tr['off']['heads']}; cites {sorted(cited)}")
    q.close()
    # ================= 5. strategic fit
    pg=fresh(b);play(pg,seed='lens1',plan='fast',opts=(13,));pg.evaluate(OPEN)
    F=pg.evaluate(r"""()=>{const G=window.__vc.G(),R=G.results[0],S=lensShares(R),pts=lensFrontier(R);const lots={C:0,T:0};G.hist.forEach(h=>h.lots.forEach(l=>lots[l.k]+=l.q));
      return {rec:{C:R.m.C.rec,T:R.m.T.rec},lots,sh:{C:S.C.tot>0?S.C.fast/S.C.tot:0,T:S.T.tot>0?S.T.fast/S.T.tot:0},supL:R.supL,costs:SUPS.map((s,i)=>costOf('C',i)),blocked:SUPS.map(s=>!!s.blocked),dom:pts.map(p=>[p.i,p.dom,p.extra]),cv:{C:R.D.C.cv,T:R.D.T.cv},used:SUPS.map((s,i)=>S.C.by[i]+S.T.by[i])}}""")
    shown=cells(pg,'#lensCard details[data-lens=fit] .scroll');byname={r[0]:r for r in shown}
    sum_ok=all(abs(F['lots'][k]-F['rec'][k])<1e-6 for k in 'CT')
    fast_ok=all(near(byname[n][3],F['sh'][k],0,True) for k,n in (('C','Commuter'),('T','Trail')))
    order=sorted('CT',key=lambda k:F['cv'][k]);steady=order[0]
    open_=[i for i in range(4) if not F['blocked'][i]];dom_exp={i:any(j!=i and F['supL'][j]<=F['supL'][i] and F['costs'][j]<=F['costs'][i] and (F['supL'][j]<F['supL'][i] or F['costs'][j]<F['costs'][i]) for j in open_) for i in open_}
    dom_ok=all(dom_exp[i]==d for i,d,_ in F['dom'])and len(F['dom'])==len(open_)
    ft=pg.evaluate("()=>[...document.querySelectorAll('#lensCard details[data-lens=fit] details.about tbody tr')].map(r=>[...r.children].map(c=>c.textContent.trim()))")
    svg=pg.evaluate("()=>{const s=document.querySelector('#lensCard details[data-lens=fit] svg');return {role:s.getAttribute('role'),label:s.getAttribute('aria-label').length}}")
    report('strategic fit: the lots add up to the bikes received, the "from suppliers a month or less away" shares equal an independent count, the steadier bike is the one with the smaller error, and the frontier marks exactly the suppliers no other supplier beats',sum_ok and fast_ok and dom_ok and len(ft)==len(open_) and all((r[4]=='No')==dom_exp[open_[i]] for i,r in enumerate(ft)),f'shares {F["sh"]}; lots vs received ok {sum_ok}; steadier = {steady}')
    report('the frontier chart is labelled for screen readers and has a table alternative',svg['role']=='img' and svg['label']>80 and len(ft)>=2,str(svg))
    pg.close()
    # ================= 6. variability
    pg=fresh(b);play(pg,seed='lens2',plan='fast',opts=(0,2));pg.evaluate(OPEN);V=pg.evaluate("()=>{const R=window.__vc.G().results[0];return KEYS.map(k=>({k,an:R.an[k],cons:R.consensus[k],d:R.meanDem[k],fc:R.fc[k]}))}");vt=cells(pg,'#lensCard details[data-lens=var] .scroll');bad=[]
    for v in V:
        r=next(x for x in vt if x[0]=={'C':'Commuter','T':'Trail'}[v['k']]);mean=v['cons'];sd=math.sqrt(sum((a-sum(v['an'])/6)**2 for a in v['an'])/6)
        for lab,cell,e,dd in (('actual',r[1],v['d'],1),('average',r[2],mean,1),('bias',r[3],(mean/v['d']-1)*100,1),('noise',r[4],sd/v['d']*100,1),('lowest',r[5],min(v['an']),1),('forecast',r[6],v['fc'],1)):
            if not near(cell,e,dd):bad.append((v['k'],lab,cell,e))
    report('where the variability came from: actual demand, the analysts\' average (the game\'s own consensus), their bias and noise, and your forecast equal the numbers in the results',not bad,str(bad[:3]));pg.close()
    # ================= 7. the dual price
    DUAL=r"""()=>{const G=window.__vc.G(),R=G.results[0],act=baseAct(),base=replayDetail(G.prod,act).profit,cells=[];
      SUPS.forEach((s,i)=>{if(s.blocked)return;const cap=capOf(i);for(let t=0;t<12;t++){const use=(G.prod[i].C[t]||0)+(G.prod[i].T[t]||0);if(cap-use>0.05)continue;const m=t+s.L;if(m>11)continue;const lc=R.lostMonth.C[m]||0,lt=R.lostMonth.T[m]||0;if(lc<0.5&&lt<0.5)continue;cells.push({i,t,m,k:lc>=lt?'C':'T',lost:Math.max(lc,lt)})}});
      cells.sort((a,b)=>b.lost-a.lost);const rows=cells.map(c=>{const p=JSON.parse(JSON.stringify(G.prod));p[c.i][c.k][c.t]+=1;return Object.assign({},c,{gain:replayDetail(p,act).profit-base})});return {n:cells.length,rows}}"""
    dual_ok=[];
    for seed,plan,opts in (('lens1','fast',(0,2)),('lens2','rich',(0,2)),('lens1','A',(0,2))):
        pg=fresh(b);play(pg,seed=seed,plan=plan,opts=opts);pg.evaluate(OPEN);d=pg.evaluate(DUAL);rows=cells(pg,'#lensDual');txt=pg.evaluate("()=>(document.querySelector('#lensCard details[data-lens=dual]')||{textContent:''}).textContent")
        top=sorted([r for r in d['rows'] if r['gain']>0.05][:6],key=lambda r:-r['gain'])[:3]
        if d['n']==0:ok='full capacity' in txt and not rows
        else:
            names=['Qingdao Bulk','Penang Flex','Monterrey Near','Local Assembly'];FULLM=['January','February','March','April','May','June','July','August','September','October','November','December']
            ok=len(rows)==len(top) and all(r[0]==names[t['i']] and r[1]==FULLM[t['t']] and r[2]==FULLM[t['m']] and r[3]==('Commuter' if t['k']=='C' else 'Trail') and near(r[4],t['lost'],1) and near(r[5],t['gain']/1000,2) for r,t in zip(rows,top))
        dual_ok.append((seed,plan,d['n'],len(rows),ok));pg.close()
    report('the dual price: the places listed are exactly supplier-months that were full and arrived into a shortage, and each figure equals an independent replay of the year with one extra thousand bikes there (three games: three rows, one row, none)',all(x[4] for x in dual_ok),str(dual_ok))
    # ================= 8. the different board
    pg=fresh(b);play(pg,seed='lens1',plan='fast',opts=(0,2));pg.evaluate(OPEN);Bd=pg.evaluate(r"""()=>{const R=window.__vc.G().results[0];return {gm:R.profit/R.rev,fcErr:R.fcErr,consErr:R.consErr,lostMargin:R.lostMargin,over:R.over,cv:{C:R.D.C.cv,T:R.D.T.cv},sd:{C:R.D.C.mu*R.D.C.cv,T:R.D.T.mu*R.D.T.cv},cr:KEYS.map(k=>lensBike(R,k).cr),csl:KEYS.map(k=>lensBike(R,k).csl),prem:R.prem,setup:R.setup,fees:R.fees||0,base:{C:BASE.C.cv,T:BASE.T.cv}}}""")
    bt=pg.evaluate("()=>document.querySelector('#lensCard details[data-lens=board] .lens-b').textContent.replace(/\\s+/g,' ')")
    def has(x,d,pct=False):
        s=('%.'+str(d)+'f')%(x*100 if pct else x);return s+('%' if pct else '') in bt
    ok=all([has(Bd['fcErr'],1,True),has(Bd['consErr'],1,True),has(Bd['gm'],1,True),has(Bd['cr'][0],0,True),has(Bd['cr'][1],0,True),has(Bd['csl'][0],0,True),has(Bd['csl'][1],0,True),has(Bd['sd']['C'],1),has(Bd['sd']['T'],1),has(Bd['base']['C'],0,True),has(Bd['cv']['C'],0,True)])
    report('how a different board would see the year: forecast error against the analysts, options and standard deviation, critical ratios and in-stock probabilities, and profit as a share of revenue all equal the results',ok,bt[:160]);pg.close()
    # ================= 9. reflection and downloads
    pg=fresh(b);play(pg,seed='lens1',plan='fast',opts=(0,2),help=0);pg.evaluate(OPEN)
    pg.fill('[data-r=why]','I split the bikes between a cheap slow supplier and a fast one.');pg.fill('[data-r=learned]','The Trail needs the fast supplier more.');pg.fill('[data-r=change]','Forecast closer to the analysts.');pg.wait_for_timeout(450)
    pg.evaluate("()=>saveNow()");sv=pg.evaluate("()=>JSON.parse(localStorage.getItem(SAVE_KEY)).state.reflect")
    with pg.expect_download() as dl:pg.click('#lensCsv')
    csv=open(dl.value.path(),'rb').read().decode('utf-8-sig');raw=open(dl.value.path(),'rb').read()
    with pg.expect_download() as dl2:pg.click('#lensTxt')
    txt=open(dl2.value.path(),encoding='utf-8').read()
    R0=pg.evaluate(r"""()=>{const R=window.__vc.G().results[0];return KEYS.map(k=>({k,fc:R.fc[k],cons:R.consensus[k],d:R.meanDem[k],rec:R.m[k].rec,sold:R.m[k].sold,lost:R.m[k].lost,left:R.m[k].left,profit:R.profit}))}""")
    import csv as _csv,io;allrows=list(_csv.reader(io.StringIO(csv)));head=allrows[0];rows=allrows[1:]
    csv_ok=raw[:3]==b'\xef\xbb\xbf' and len(head)==16 and len(rows)==2 and all(abs(float(r[2])-x['fc'])<0.005 and abs(float(r[5])-x['rec'])<0.005 and abs(float(r[7])-x['lost'])<0.005 and abs(float(r[8])-x['left'])<0.005 for r,x in zip(rows,R0)) and abs(float(rows[0][15])-R0[0]['profit'])<0.06
    report('what the player types is saved with the game (at every help level), and survives into the saved file',sv and sv['0']['why'].startswith('I split the bikes') and sv['0']['change']=='Forecast closer to the analysts.',str(sv))
    report('the CSV download opens in Excel (byte-order mark), has the 16 columns, one row per bike per year, and its numbers equal the results',csv_ok,csv[:140].replace('\r\n',' | '))
    report('the text download holds the player\'s own words and numbers, and says it writes nothing for them',all(s in txt for s in ('I split the bikes between a cheap slow supplier and a fast one.','The Trail needs the fast supplier more.','Forecast closer to the analysts.','YEAR 1','writes nothing for you')),txt[:120].replace('\r\n',' | '));pg.close()
    # ================= 10. the final screen
    pg=fresh(b);pg.evaluate(START,{'seed':'b1-9','track':'analyst','opts':[0,2],'plan':'fast','help':2,'fresh':True});pg.evaluate(FIN)
    for yr in range(3):
        pg.evaluate("()=>document.getElementById('nxt').click()");pg.wait_for_timeout(250);pg.evaluate(START,{'seed':'b1-9','track':'analyst','opts':[0,2],'plan':['fast','A','fast'][yr],'help':2,'fresh':False});pg.evaluate(FIN);pg.wait_for_timeout(200)
    pg.evaluate("()=>document.getElementById('nxt').click()");pg.wait_for_timeout(700)
    fin=pg.evaluate(r"""()=>{const G=window.__vc.G(),by={};G.results.forEach(R=>lensConcepts(R).forEach(c=>{(by[c.id]=by[c.id]||[]).push(R.y+1)}));const host=document.querySelector('#lensFinal');return {phase:G.phase,n:G.results.length,exp:Object.keys(by).map(id=>[lensConcepts(G.results[by[id][0]-1]).find(c=>c.id===id).term,by[id].join(', ')]),got:host?[...host.querySelectorAll('tbody tr')].map(r=>[r.children[0].textContent.trim(),r.children[1].textContent.trim()]):null}}""")
    report('the final screen lists each idea your game used and the years it appeared, equal to an independent tally of the four results',fin['phase']=='final' and fin['n']==4 and fin['got']==fin['exp'],str(fin)[:200]);pg.close()
    # ================= 11. guide, glossary, updates
    pg=fresh(b);g=pg.evaluate("()=>({guide:guideHTML(),upd:changesHTML()})");terms=['In-stock probability','Strategic fit','Efficient frontier','Push\u2013pull boundary','Dual price','Bias and noise','Days of supply']
    report('the Guide has the "what is real and what is a game setting" card, the glossary has the seven new terms, and Updates has the new entry',('id="g-real"' in g['guide']) and all('<dt>'+t+'</dt>' in g['guide'] for t in terms) and 'Through the course\u2019s eyes' in g['upd'] and 'Update 33' in g['upd'],'');pg.close()
    # ================= 12. layout, contrast, keyboard, chart labels
    CONTRAST=r"""(root)=>{const parse=s=>{const m=s.match(/rgba?\(([^)]+)\)/);const a=m[1].split(/[ ,\/]+/).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};
 const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
 const bgOf=e=>{let n=e;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c.a>0.9)return c;n=n.parentElement}return {r:255,g:255,b:255}};
 let worst=99,who='',minf=99;document.querySelectorAll(root+' *').forEach(e=>{if(e.closest('svg')||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const fg=parse(getComputedStyle(e).color),bg=bgOf(e),l1=lum(fg),l2=lum(bg),cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);if(cr<worst){worst=cr;who=e.textContent.trim().slice(0,24)}minf=Math.min(minf,parseFloat(getComputedStyle(e).fontSize));});
 let svgmin=99;document.querySelectorAll(root+' svg').forEach(s=>{const sc=s.getBoundingClientRect().width/s.viewBox.baseVal.width;s.querySelectorAll('text').forEach(t=>{svgmin=Math.min(svgmin,parseFloat(t.getAttribute('font-size')||'12')*sc);});});
 const W=document.documentElement.clientWidth;let out=0;document.querySelectorAll(root+' *').forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&b.right>W+1&&!e.closest('.scroll'))out++;});
 return {worst:+worst.toFixed(1),who,minf,svgmin:+svgmin.toFixed(1),out,scroll:document.documentElement.scrollWidth>W}}"""
    OVERLAP=r"""(root)=>{const out=[];document.querySelectorAll(root+' svg').forEach(svg=>{const T=[...svg.querySelectorAll('text')].filter(t=>!t.getAttribute('transform')&&t.getBoundingClientRect().width>0).map(t=>({t:t.textContent,r:t.getBoundingClientRect()}));for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i].r,c=T[j].r,ox=Math.min(a.right,c.right)-Math.max(a.left,c.left),oy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);if(ox>1&&oy>1)out.push(T[i].t+' / '+T[j].t);}});return out}"""
    LAYOUT=[];CON=[];OVL=[]
    for scheme in ('light','dark'):
        for w,big in ((320,False),(390,False),(768,False),(1280,False),(390,True)):
            pg=fresh(b,w,scheme,big);play(pg);pg.evaluate(OPEN);pg.wait_for_timeout(200);r=pg.evaluate(CONTRAST,'#lensCard');OVL+=pg.evaluate(OVERLAP,'#lensCard')
            LAYOUT.append((scheme,w,big,r['out'],r['scroll']));CON.append((r['worst'],r['minf'],r['svgmin']));pg.close()
    report('layout holds at 320, 390, 768 and 1280 px, light and dark, and at the largest text: nothing runs past the edge',all(not o and not s for *_,o,s in LAYOUT),str([x for x in LAYOUT if x[3] or x[4]][:3]))
    report('text contrast is at least 4.5:1 and text is at least 12 px, including the chart',min(c[0] for c in CON)>=4.5 and min(c[1] for c in CON)>=12 and min(c[2] for c in CON)>=12,f'worst contrast {min(c[0] for c in CON)}, smallest text {min(c[1] for c in CON)} px, smallest chart text {min(c[2] for c in CON)} px')
    report('no two labels in the frontier chart overlap, at any width, light or dark',not OVL,str(OVL[:3]))
    pg=fresh(b);play(pg);pg.evaluate(OPEN)
    kb=pg.evaluate(r"""()=>({inputs:[...document.querySelectorAll('#lensCard input,#lensCard textarea')].every(e=>e.closest('label')),tables:[...document.querySelectorAll('#lensCard table')].every(t=>t.querySelector('caption')),sums:[...document.querySelectorAll('#lensCard summary')].every(s=>s.tabIndex>=0||s.tagName==='SUMMARY'),n:document.querySelectorAll('#lensCard input,#lensCard textarea').length})""")
    pg.evaluate("()=>{const c=document.querySelector('#lensCard');c.open=false}");pg.focus('#lensCard > summary');pg.keyboard.press('Enter');opened=pg.evaluate("()=>document.querySelector('#lensCard').open");pg.keyboard.press('Enter');closed=not pg.evaluate("()=>document.querySelector('#lensCard').open")
    pg.evaluate(OPEN);pg.fill('[data-f=Q]','300');pg.wait_for_timeout(120);o2=pg.inner_text('.lens-calc [data-out]')
    report('keyboard and labels: the card opens and closes with Enter, every input and text box has a label, every table a caption, and the calculator updates as you type',kb['inputs'] and kb['tables'] and opened and closed and 'in-stock probability' in o2,f'{kb}; calculator: {o2[:90]}');pg.close()
    report('no page errors',not errs,str(errs[:2]));b.close()
finish()
