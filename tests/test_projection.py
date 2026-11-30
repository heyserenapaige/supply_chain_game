#!/usr/bin/env python3
"""The production projection graphs (Production room: one chart and one table per bike showing deliveries, demand and stock, month by month), and a scan of every graph in the game.
THE PROJECTION IS prodProj(k) in js/20-production-room.js: past months as played; future months run the plan forward (deliveries from the schedule, plus for a product the order-up-to policy runs the order the policy will place,
demand from the forecast in the months the product sells, stock from the two). A shortage shows as a negative number.
(1) EVERY POINT OF EVERY CHART, MONTH BY MONTH: in a full year played month by month, with the chart redrawn each month, every point of every line of every bike's chart (deliveries, past and forecast demand, past and projected stock)
equals an independent recomputation from the raw state (the plan, the suppliers' lead times, any expedite or spot buy and any lot that slipped and is now due later, the forecast, the history, the policy's level and Local Assembly's free capacity), and so does every cell of the table and both axes. Analyst Track with two bikes,
Director Track with the Crossover (three bikes, whose demand is every month and whose deliveries follow the policy), and the Crossover with its capacity squeezed by a schedule at Local Assembly.
(2) THE PROJECTION AGAINST THE ENGINE: for 120 worlds on each track, the projection made before the first month, given the demand that is going to happen, reproduces the engine's deliveries and stock for every month of the year to 1e-9
(the two bikes on the Analyst Track; the Crossover on the Director Track, with the default level, a level the player sets and a squeezed capacity).
(3) EVERY GRAPH IN THE GAME, however it is drawn: the charts drawn by the game's plot function, and every other picture drawn on a screen or in the Guide (the Year in flow card, the Worth card's curves, the course lens, the port and batching charts, the order-up-to chart): on every screen (Design, Forecasting, Production, Board, final), with every card open, on the Analyst Track, the Director Track and the Director Track with the Crossover, every chart has a place to be drawn in, finite numbers in every series and axis, axes in the right order and a drawn picture in its place; and every SVG picture, wherever it comes from, has no NaN, undefined or Infinity in any
attribute or label, takes up room on the screen when it is shown, and a chart has a description for a screen reader; and the words on every screen and the value of every input are free of undefined, NaN, Infinity, [object and null.   (4) No page errors.
Run:  python3 tests/test_projection.py [part]   with part one of  exact, engine, scan  (default: all; about two minutes)"""
import os,sys,math,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME=os.environ.get('GF_GAME') or os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')   # GF_GAME: another build to test, for example a deliberately broken copy
h=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_projection_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={prodProj,demandAt,polLevel,localFree,actDelta,calcDesign,flowCalc,"))
results=[];errs=[];PART=sys.argv[1] if len(sys.argv)>1 else 'all'
want=lambda *p:PART=='all' or PART in p
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
def num1(v):
    # the game's number format: one decimal with a thousands separator
    return f"{v:,.1f}"
def expected(st,k):
    """The projection of product k recomputed from the raw state, without using the game's own projection code."""
    m=st['m'];inv=st['inv'][k];rec=[];dem=[];stk=[];pol=st['pol'].get(k)
    for t in range(12):
        if t<m:
            hh=st['hist'][t];rec.append(hh['rec'][k]);dem.append(hh['dem'][k]);stk.append(hh['inv'][k])
        else:
            r=0.0
            for i in range(4):
                tau=t-st['L'][i]
                if tau>=0:r+=st['prod'][i][k][tau]
            r+=st['delta'][k][t]+st['held'][k][t]   # what an expedite or a spot buy adds, and the lots that slipped and are now due this month
            if pol is not None:
                free=max(0,st['cap3']-sum(st['prod'][3][kk][t] for kk in st['keys']))
                r+=math.floor(min(max(0,pol-inv),free)*10+1e-9)/10
            d=st['fc'][k] if st['sells'][k][t] else 0
            av=inv+r;sh=max(0,d-av);inv=max(0,av-d);rec.append(r);dem.append(d);stk.append(-sh if sh>0 else inv)
    return rec,dem,stk
def close(a,b,tol=1e-9):return abs(a-b)<=tol*max(1,abs(a),abs(b))
SETUP=r"""({track,hybrid,seed,squeeze})=>{window.__plots={};const _p=plot;plot=function(h,o){window.__plots[h.id||'?']=o;return _p(h,o)};
  const vc=window.__vc;vc.newGame({events:false,help:1,seed,track,fire:false,hybrid});const G0=G;G0.opts=[];G0.D=vc.calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();
  [[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>applySchedule(...a));if(squeeze)applySchedule(3,3,8,20,5);   // squeeze: Local Assembly makes 20k and 5k a month of the two bikes from April to September, so little is left for the Crossover
  const snaps=[];
  for(let m=0;m<12;m++){
    pRefresh();
    const st={m:G.m,inv:Object.assign({},G.inv),hist:G.hist.map(x=>({rec:Object.assign({},x.rec),dem:Object.assign({},x.dem),inv:Object.assign({},x.inv)})),prod:G.prod.map(p=>JSON.parse(JSON.stringify(p))),L:SUPS.map(s=>s.L),fc:Object.assign({},G.fc),keys:[...KEYS],cap3:SUPS[3].cap,
      delta:Object.fromEntries(KEYS.map(k=>[k,Array.from({length:12},(_,t)=>actDelta(k,t))])),held:Object.fromEntries(KEYS.map(k=>[k,Array.from({length:12},(_,t)=>(G.defLots[t]||[]).filter(l=>l.k===k).reduce((s,l)=>s+l.q,0))])),pol:Object.fromEntries(KEYS.filter(k=>PROD[k].policy).map(k=>[k,polLevel(k)])),sells:Object.fromEntries(KEYS.map(k=>[k,Array.from({length:12},(_,t)=>!!sellsIn(k,t))]))};
    const plots={};KEYS.forEach((k,i)=>{const o=window.__plots['gP'+(i+1)];plots[k]={series:o.series.map(s=>s.pts),y:o.y,y2:o.y2}});
    const rows=[...document.querySelectorAll('#ptab tr')].map(r=>[...r.children].map(c=>c.textContent.trim()));
    snaps.push({st,plots,rows});
    const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}
    stepMonth();}
  return snaps}"""
def check_snaps(snaps):
    bad=[];n=0
    for sn in snaps:
        st=sn['st'];m=st['m']
        for ki,k in enumerate(st['keys']):
            rec,dem,stk=expected(st,k);P=sn['plots'][k];S=P['series']
            exp={2:[[i,v] for i,v in enumerate(rec)],3:[[i,v] for i,v in enumerate(dem)][max(0,m-1):],4:[[i,v] for i,v in enumerate(dem[:m])],
                 0:[[i,max(0,v)] for i,v in enumerate(stk)][max(0,m-1):],1:[[i,max(0,v)] for i,v in enumerate(stk)][:m]}
            for si,pts in exp.items():
                got=S[si];n+=len(pts)
                if len(got)!=len(pts) or any(g[0]!=e[0] or not close(g[1],e[1]) for g,e in zip(got,pts)):bad.append((m,k,'series',si,got[:3],pts[:3]));break
            rmax=max(max(rec),max(dem),1)*1.2;imax=max(max(abs(v) for v in stk),1)*1.15
            if not(close(P['y'][1],rmax) and close(P['y2'][1],imax)):bad.append((m,k,'axes',P['y'],P['y2'],rmax,imax))
            # the table: three rows for this bike, each cell the number the game prints
            r0=[i for i,r in enumerate(sn['rows']) if r and r[0].startswith(st['names'][k] if 'names' in st else '')] if False else None
        # table rows: for each bike a header then Deliveries, Demand, Stock / shortage
        rows=sn['rows'];idx=0
        for k in st['keys']:
            rec,dem,stk=expected(st,k)
            while idx<len(rows) and not(len(rows[idx])==1 and 'thousand' in rows[idx][0]):idx+=1
            for j,(lab,arr) in enumerate((('Deliveries',rec),('Demand',dem),('Stock / shortage',stk))):
                row=rows[idx+1+j];n+=12
                if row[0]!=lab:bad.append((m,k,'row label',row[0],lab));continue
                for t in range(12):
                    v=arr[t];want_txt='·' if (lab=='Demand' and not st['sells'][k][t]) or abs(v)<0.05 else num1(v)
                    if row[1+t]!=want_txt:bad.append((m,k,lab,t,row[1+t],want_txt));break
            idx+=4
    return bad,n
with sync_playwright() as p:
    b=p.chromium.launch()
    def page():
        pg=b.new_page(viewport={'width':1280,'height':900});pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto('file://'+scr);pg.wait_for_timeout(300);return pg
    if want('exact'):
        for label,cfg in (('two bikes, Analyst Track',dict(track='analyst',hybrid=False,seed='pj-a',squeeze=False)),('three bikes with the Crossover, Director Track',dict(track='director',hybrid=True,seed='pj-d',squeeze=False)),('the Crossover with its capacity squeezed at Local Assembly',dict(track='director',hybrid=True,seed='pj-s',squeeze=True))):
            pg=page();snaps=pg.evaluate(SETUP,cfg);pg.close()
            bad,n=check_snaps(snaps)
            report(f'every point of every chart and table cell, month by month through a year: {label}',not bad and len(snaps)==12,bad[:2] or f'{n} points and cells, 12 months, {len(snaps[0]["st"]["keys"])} bikes')
    if want('engine'):
        ENG=r"""({track,hybrid,from:a,to:z,setS,squeeze})=>{const vc=window.__vc;let worst=0,games=0,short=0;const W=[];
          for(let s=a;s<z;s++){vc.newGame({events:false,help:0,seed:'eng-'+s,track,fire:false,hybrid});const G0=G;G0.opts=[];G0.D=vc.calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();
            [[0,0,4,46,24],[1,0,6,30,15]].forEach(x=>applySchedule(...x));if(squeeze)applySchedule(3,3,8,20,5);if(setS&&G.pol&&G.pol.H)G.pol.H.S=setS;
            const proj={};KEYS.forEach(k=>{proj[k]=vc.prodProj(k,t=>vc.demandAt(k,t));});   // the projection before month 1, given the demand that is going to happen
            let n=0;while(G.m<12&&n++<20){const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}stepMonth();}
            const keys=KEYS.filter(k=>(track==='analyst')||PROD[k].policy);
            keys.forEach(k=>{for(let t=0;t<12;t++){const h=G.hist[t];worst=Math.max(worst,Math.abs(h.rec[k]-proj[k].rec[t]),Math.abs(h.inv[k]-Math.max(0,proj[k].stk[t])));if(proj[k].stk[t]<0)short++;}});games++;}
          return {worst,games,short}}"""
        def chunks(cfg,total):
            tot={'worst':0,'games':0,'short':0}
            for s in range(0,total,40):
                pg=page();r=pg.evaluate(ENG,{**cfg,'from':s,'to':min(total,s+40)});pg.close();tot['worst']=max(tot['worst'],r['worst']);tot['games']+=r['games'];tot['short']+=r['short']
            return tot
        a=chunks(dict(track='analyst',hybrid=False,setS=0,squeeze=False),120)
        report('THE PROJECTION AGAINST THE ENGINE, two bikes (Analyst Track): over %d worlds the projection made before month 1, given the demand that will happen, reproduces the engine\'s deliveries and stock for every month, to 1e-9 (largest difference %.2g; %d shortage months seen)'%(a['games'],a['worst'],a['short']),a['games']==120 and a['worst']<1e-9 and a['short']>0,a)
        for label,cfg in (('the default level',dict(setS=0,squeeze=False)),('a level the player sets (22k)',dict(setS=22,squeeze=False)),('capacity squeezed at Local Assembly',dict(setS=0,squeeze=True))):
            d=chunks(dict(track='director',hybrid=True,**cfg),120)
            report('THE PROJECTION AGAINST THE ENGINE, the Crossover with %s: over %d worlds the projected deliveries and stock equal the engine\'s for every month, to 1e-9 (largest difference %.2g)'%(label,d['games'],d['worst']),d['games']==120 and d['worst']<1e-9,d)
    if want('scan'):
        SCAN=r"""({track,hybrid,help})=>{window.__plots=[];const _p=plot;plot=function(h,o){window.__plots.push({id:h&&h.id,o,hasHost:!!(h&&h.isConnected)});return _p(h,o)};
          const vc=window.__vc,out=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));
          const openAll=async()=>{document.querySelectorAll('#view details').forEach(d=>{d.open=true});await wait(350);document.querySelectorAll('#view details').forEach(d=>{d.open=true});await wait(150)};
          const wordBad=[];let wordScreens=0;const wordScan=(screen)=>{wordScreens++;const v=document.getElementById('view');const txt=v.innerText;const m=txt.match(/\bundefined\b|\bNaN\b|Infinity|\[object|\bnull\b/);if(m){const i=txt.indexOf(m[0]);wordBad.push([screen,'words',txt.slice(Math.max(0,i-40),i+30).replace(/\s+/g,' ')]);}
            v.querySelectorAll('input,select,textarea').forEach(e=>{if(/undefined|NaN|Infinity|\[object|null/.test(e.value||'')||/undefined|NaN|Infinity|\[object|null/.test(e.getAttribute('value')||''))wordBad.push([screen,'field '+(e.id||e.name||e.type),String(e.value).slice(0,30)]);});};
          const svgBad=[];let svgCount=0;const svgScan=(screen)=>{document.querySelectorAll('#view svg').forEach((s,i)=>{svgCount++;const where=screen+' #'+i+(s.getAttribute('aria-label')?' ('+s.getAttribute('aria-label').slice(0,30)+')':'');
            const attrs=[...s.querySelectorAll('*')].concat([s]).flatMap(e=>[...e.attributes].map(a=>a.name+'='+a.value));
            const badAttr=attrs.find(a=>/NaN|undefined|Infinity/.test(a));if(badAttr)svgBad.push([where,'bad attribute',badAttr.slice(0,60)]);
            const badTxt=[...s.querySelectorAll('text')].find(x=>/NaN|undefined|Infinity/.test(x.textContent));if(badTxt)svgBad.push([where,'bad label',badTxt.textContent.slice(0,40)]);
            const r=s.getBoundingClientRect();if(s.getAttribute('aria-hidden')!=='true'&&s.offsetParent&&(r.width<2||r.height<2))svgBad.push([where,'takes no room',Math.round(r.width)+'x'+Math.round(r.height)]);
            if(s.getAttribute('role')==='img'&&!(s.getAttribute('aria-label')||'').trim())svgBad.push([where,'chart without a description'])});};
          const grab=(screen)=>{const seen=window.__plots.splice(0);seen.forEach(x=>out.push({screen,id:x.id||'?',o:x.o,host:!!document.getElementById(x.id)&&!!document.getElementById(x.id).querySelector('svg')}))};
          return (async()=>{vc.newGame({events:true,help,seed:'scan-1',track,fire:false,hybrid});await openAll();grab('design');svgScan('design');wordScan('design');
            const G0=G;G0.opts=[];G0.D=vc.calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();await openAll();grab('forecast');svgScan('forecast');wordScan('forecast');
            G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();[[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>applySchedule(...a));pRefresh();await openAll();grab('production');svgScan('production');wordScan('production');
            let n=0;while(G.m<12&&n++<20){const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}stepMonth();}
            pRefresh();grab('production, year over');closeYear();G.phase='board';render();await openAll();grab('board');svgScan('board');wordScan('board');
            finishGame();await openAll();grab('final');svgScan('final');wordScan('final');selectTab('guide');await wait(300);await openAll();svgScan('guide');wordScan('guide');
            const finite=v=>typeof v==='number'&&isFinite(v);const problems=[];let graphs=0;
            out.forEach(g=>{graphs++;const o=g.o;
              if(!g.host)problems.push([g.screen,g.id,'no picture drawn in its place']);
              const rg=(r,n)=>{if(!Array.isArray(r)||r.length!==2||!finite(r[0])||!finite(r[1])||!(r[1]>r[0]))problems.push([g.screen,g.id,'bad range '+n,JSON.stringify(r)])};
              if(o.x)rg(o.x,'x');if(o.y)rg(o.y,'y');if(o.y2)rg(o.y2,'y2');
              (o.series||[]).forEach((s,si)=>{(s.pts||[]).forEach(p=>{if(!Array.isArray(p)||!finite(p[0])||!finite(p[1]))problems.push([g.screen,g.id,'bad point in series '+si,JSON.stringify(p)])});
                (s.bars||[]).forEach(p=>{if(!finite(p[0])&&!finite(p.x))problems.push([g.screen,g.id,'bad bar',JSON.stringify(p)])})})});
            return {graphs,screens:[...new Set(out.map(g=>g.screen))],ids:[...new Set(out.map(g=>g.id))],problems:problems.slice(0,8),svgCount,svgBad:svgBad.slice(0,8),wordBad:wordBad.slice(0,6),wordScreens}})()}"""
        for label,cfg in (('Analyst Track, two bikes',dict(track='analyst',hybrid=False,help=2)),('Director Track, two bikes',dict(track='director',hybrid=False,help=2)),('Director Track with the Crossover, three bikes',dict(track='director',hybrid=True,help=2))):
            pg=page();r=pg.evaluate(SCAN,cfg);pg.close()
            report(f'every graph on every screen is sound: {label}',r['graphs']>=15 and not r['problems'] and len(r['screens'])>=5 and r['svgCount']>=40 and not r['svgBad'] and not r['wordBad'] and r['wordScreens']>=6,(r['problems']+r['svgBad']+r['wordBad'])[:3] or f"{r['graphs']} charts drawn on {len(r['screens'])} screens ({len(r['ids'])} places) and {r['svgCount']} SVG pictures inspected (screens and the Guide): finite numbers, ordered axes, room on the screen, descriptions; and the words and every input value on {r['wordScreens']} screens are free of undefined, NaN, Infinity and [object")
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
