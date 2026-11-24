#!/usr/bin/env python3
"""Checks for the supplier's side (Package C, R25): the Board room panel "The supplier's side of your year" on the Director Track. Display only.

(1) The model: a supplier running at 75% of its capacity earns exactly a 12% gross margin (the assumption the panel states), and the supplier's profit equals an independent calculation written here from the plan and the contract terms
(income = bikes x price + sign-up fee + change fees + contract money; costs = 80% variable + capacity cost), for four seasons that exercise a take-or-pay rebate, a take-or-pay shortfall, a capacity reservation that is used and one that is not,
and flexibility with change fees waived and charged.   (2) Each contract's effect on you (the Board's own verdict), on the supplier and on the two together equals the independent figures; the pair's effect of take-or-pay and flexibility is exactly zero
(money only moves); the pair's effect of a capacity reservation is not zero (it is what the extra bikes earn the pair, less the capacity paid for).   (3) What is shown equals what is computed (rounded as displayed), and drawing it changes nothing in the game.
(4) The panel is there on the Director Track only, with a plain note when no contract was signed.   (5) Nothing runs past its box, text is 12 px or more, contrast is 4.5:1 or better, all four columns of the contract table show at 320 px, light and dark.
(6) The glossary words, the Updates entry and the opened reference for the margin figures.   (7) The module never changes the game state.   (8) No page errors.
(9) The Guide calculator "Who gains from a contract?": its table equals an independent calculation for 105 settings (every contract, three plans, five outputs); take-or-pay and flexibility are exactly zero for the pair at every setting; its supplier profit and contract money equal the game's own supView and contractCosts; fit and contrast from 320 to 1280 px, light and dark.
Run:  python3 tests/test_supplier.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,re,json,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_supplier_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={SUPS,CON,topTerms,boardDecisions,supBoardCalc,supView,SUPM,ccModel,BASE,SUPS0,contractCosts,REFS,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
PLAY=r"""({seed,track,c0,c1,plan,revs,events})=>{const vc=window.__vc;vc.newGame({events:!!events,help:2,seed,track,fire:false});const G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 if(G.act){G.act.contract[0]=c0;G.act.contract[1]=c1;}plan.forEach(a=>vc.applySchedule(...a));
 let n=0;const rv=(revs||[]).slice().sort((a,b)=>a[0]-b[0]);
 while(vc.G().m<12&&n++<60){const g=vc.G();while(rv.length&&rv[0][0]===g.m&&g.clock){const r=rv.shift();vc.applySchedule(...r.slice(1));}vc.stepMonth();}
 vc.closeYear();vc.G().phase='board';vc.render();return 1}"""
DUMP=r"""()=>{const vc=window.__vc,G=vc.G(),R=G.results[G.y];
 const dec=G.act?vc.boardDecisions(R).filter(d=>d.kind==='contract').map(d=>({i:d.i,ctype:d.ctype,v:d.v})):[];const sc=G.act?vc.supBoardCalc(R):null;
 return JSON.stringify({prod:G.prod,plan0:G.plan0,used:G.used,revs:G.revs,saved:(G.act&&G.act.saved)||[0,0,0,0],contract:G.act?G.act.contract:null,D:{C:{c:G.D.C.c},T:{c:G.D.T.c}},
  sups:vc.SUPS.map(s=>({prem:s.prem,L:s.L,cap:s.cap,K:s.K,F:s.F})),CON:vc.CON,dec,rows:sc?sc.rows.map(r=>Object.assign({i:r.i},r.v)):null,cons:sc?sc.cons.map(x=>({i:x.d.i,ctype:x.d.ctype,you:x.you,sup:x.sup,chain:x.chain})):null,
  dom:[...document.querySelectorAll('#supB tbody tr')].map(r=>[...r.children].map(c=>c.textContent)),present:!!document.querySelector('#supB details'),note:(document.getElementById('supB')||{}).textContent||''})}"""
def top_terms(d,i,tier):
    s=d['sups'][i];t0=max(0,3-s['L']);hi=8-s['L'];W=hi+1;T=d['CON']['top']['tiers'][tier];acq=T['q']*s['cap']*W
    return acq,d['CON']['top']['minTake']*acq,T['d']
def cbar(d,i):return (d['D']['C']['c']+d['D']['T']['c'])/2+d['sups'][i]['prem']
def sup_py(d,i,prod,c,extra):
    S=d['sups'][i];pr=prod[i];rev=units=0.0;used=0
    for k in 'CT':
        p=d['D'][k]['c']+S['prem']
        for q in pr[k]:
            if q>1e-9:rev+=q*p;units+=q
    for t in range(12):
        if pr['C'][t]+pr['T'][t]>1e-9:used+=1
    cb=cbar(d,i);pbar=rev/units if units>0 else cb;R0=c['R'] if c and c['type']=='cap' else 0
    capcost=pbar*(1-0.80-0.12)*0.75*(S['cap']*used+R0*d['CON']['cap']['months'])
    fee=fin=forf=short=reb=prem=0.0
    if c:
        CON=d['CON'];P=lambda p:sum(p['C'])+sum(p['T'])
        if c['type']=='cap':
            V=c['R']*CON['cap']['months']*cb;pre=CON['cap']['prepay']*V;extra_b=sum(max(0,pr['C'][t]+pr['T'][t]-S['cap']) for t in range(12))
            fee=CON['cap']['fee']*V;fin=pre*CON['cap']['fin'];forf=pre-min(pre,extra_b*cb)
        elif c['type']=='qf':
            P0=P(d['plan0'][i]);Pf=P(pr);short=max(0,(1-CON['qf']['band'])*P0-Pf)*cb*CON['qf']['rate'];prem=units*CON['qf']['prem']
        elif c['type']=='top':
            acq,mn,dd=top_terms(d,i,c['tier']);Pf=P(pr)
            if Pf>=acq-1e-9:reb=dd*Pf*cb
            short=max(0,mn-Pf)*cb*(1-dd)*CON['top']['rate']
    signup=S['K'] if (units>0 and d['used'][i]) else 0
    chg=sum(r['fee'] for r in d['revs'] if r['i']==i and r['kind']=='change')+extra
    money=fee+fin+forf+short-reb+prem+signup+chg
    return {'bikes':units,'income':rev+money,'costs':rev*0.80+capcost,'profit':rev-rev*0.80-capcost+money}
def expect(d):
    out=[]
    for e in d['dec']:
        i=e['i'];c=d['contract'][i];cp=d['prod']
        if e['ctype']=='cap':
            import copy;cp=copy.deepcopy(d['prod']);cap=d['sups'][i]['cap']
            for t in range(12):
                tot=cp[i]['C'][t]+cp[i]['T'][t]
                if tot>cap:
                    f=cap/tot;cp[i]['C'][t]*=f;cp[i]['T'][t]*=f
        w=sup_py(d,i,d['prod'],c,0);wo=sup_py(d,i,cp,None,d['saved'][i]);out.append({'i':i,'ctype':e['ctype'],'you':e['v'],'sup':w['profit']-wo['profit'],'chain':e['v']+w['profit']-wo['profit']})
    return out
def dom_num(s):
    s=s.replace('\u2212','-').replace('+','');
    if 'about' in s:return 0.0
    return float(re.sub(r'[^0-9.\-]','',s))
SCEN={
 'A rebate + used reservation':dict(seed='su-1',c0={'type':'top','tier':0},c1={'type':'cap','R':5},plan=[[0,0,4,40,14],[1,1,6,30,18]],revs=[]),
 'B no rebate or shortfall + unused reservation':dict(seed='su-2',c0={'type':'top','tier':1},c1={'type':'cap','R':10},plan=[[0,0,4,40,14],[1,1,6,20,10]],revs=[]),
 'C shortfall + flexibility with one fee waived and one charged':dict(seed='su-3',c0={'type':'top','tier':2},c1={'type':'qf'},plan=[[0,0,4,40,14],[1,1,6,26,12]],revs=[[2,1,4,4,27,13],[3,1,5,5,12,4]]),
 'D flexibility at Qingdao + reservation at Penang':dict(seed='su-4',c0={'type':'qf'},c1={'type':'cap','R':5},plan=[[0,0,4,40,14],[1,1,6,32,16]],revs=[[2,0,3,3,41,15],[3,0,4,4,20,8]]),
}
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1100,scheme='light'):
        pg=b.new_page(viewport={'width':w,'height':900},color_scheme=scheme);pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(350);return pg
    # ---- 1. the model's own property
    pg=page();pg.evaluate(PLAY,{'seed':'su-0','track':'director','c0':None,'c1':None,'plan':[],'revs':[],'events':False})
    prop=pg.evaluate("""()=>{const vc=window.__vc,G=vc.G(),out=[];G.used=[false,false,false,false];G.revs=[];
      for(const i of [0,1,2,3]){const cap=vc.SUPS[i].cap,pr=vc.SUPS.map(()=>({C:new Array(12).fill(0),T:new Array(12).fill(0)}));for(let t=1;t<=5;t++){pr[i].C[t]=cap*0.75*0.7;pr[i].T[t]=cap*0.75*0.3;}
        const v=vc.supView(i,pr,null,0);out.push(v.profit/v.rev);}return out}""");pg.close()
    report('a supplier running at 75% of its capacity earns exactly a 12% gross margin on its bikes (the assumption the panel states), at all four suppliers',all(abs(x-0.12)<1e-9 for x in prop),prop)
    # ---- 2 and 3. four seasons against the independent calculation
    ok_s=True;ok_c=True;ok_dom=True;ok_zero=True;ok_same=True;det=[];detc=[];seen={}
    for name,sc in SCEN.items():
        pg=page();pg.evaluate(PLAY,dict(sc,track='director',events=False));pg.evaluate("()=>{const d=document.querySelector('#supB details');if(d)d.open=true}")
        before=pg.evaluate("()=>JSON.stringify(window.__vc.G().results)+JSON.stringify(window.__vc.G().prod)+JSON.stringify(window.__vc.G().led)")
        d=json.loads(pg.evaluate(DUMP))
        pg.evaluate("()=>{const vc=window.__vc;vc.supBoardCalc(vc.G().results[vc.G().y]);supRender&&supRender(vc.G().results[vc.G().y]);}")
        after=pg.evaluate("()=>JSON.stringify(window.__vc.G().results)+JSON.stringify(window.__vc.G().prod)+JSON.stringify(window.__vc.G().led)");ok_same=ok_same and before==after
        for r in d['rows']:
            e=sup_py(d,r['i'],d['prod'],d['contract'][r['i']],0)
            for k in ('bikes','income','costs','profit'):
                if abs(r[k]-e[k])>1e-6*max(1,abs(e[k])):ok_s=False;det.append((name,r['i'],k,r[k],e[k]))
        ex=expect(d)
        for x,e in zip(d['cons'],ex):
            for k in ('you','sup','chain'):
                if abs(x[k]-e[k])>1e-6*max(1,abs(e[k])):ok_c=False;detc.append((name,e['ctype'],k,x[k],e[k]))
            seen.setdefault(e['ctype'],[]).append((name,round(e['chain'],3)))
            if e['ctype'] in('top','qf') and abs(e['chain'])>1e-6:ok_zero=False
        # what is shown equals what is computed, as rounded
        rows_dom=d['dom'];n1=len(d['rows'])
        for r,cells in zip(d['rows'],rows_dom[:n1]):
            for v,txt in zip((r['bikes'],r['income']/1000,r['costs']/1000,r['profit']/1000),cells[1:]):
                if abs(dom_num(txt)-v)>(0.6 if txt.endswith('k') else 0.006):ok_dom=False
        for x,cells in zip(d['cons'],rows_dom[n1:]):
            for v,txt in zip((x['you'],x['sup'],x['chain']),cells[1:]):
                if abs(dom_num(txt)-v/1000)>0.06:ok_dom=False
        pg.close()
    report('the supplier\'s bikes, income, costs and profit equal an independent calculation from the plan and the contract terms, for four seasons (a rebate earned, a shortfall paid, a reservation used and unused, flexibility with a fee waived and charged), at both overseas suppliers',ok_s,det[:2] or '4 seasons, 8 supplier-years')
    report('each contract\'s effect on you (the Board\'s verdict), on the supplier and on the two together equals the independent figures',ok_c,detc[:2] or {k:len(v) for k,v in seen.items()})
    report('take-or-pay and flexibility are exactly zero for the two firms together in every season (money only moves), while a capacity reservation is not (it adds the margin on the extra bikes and wastes the capacity that was not used)',ok_zero and all(abs(c)>1 for _,c in seen.get('cap',[])) and len(seen.get('top',[]))==3 and len(seen.get('qf',[]))==2,seen)
    report('what the panel shows equals what is computed, as rounded for display, and drawing it (twice) changes nothing in the results, the plan or the ledger',ok_dom and ok_same,'')
    # ---- 4. who sees it
    pg=page();pg.evaluate(PLAY,{'seed':'su-5','track':'director','c0':None,'c1':None,'plan':[[0,0,4,40,14],[1,1,6,30,18]],'revs':[],'events':False});dn=json.loads(pg.evaluate(DUMP));pg.close()
    pg=page();pg.evaluate(PLAY,{'seed':'su-5','track':'analyst','c0':None,'c1':None,'plan':[[0,0,4,40,14],[1,1,6,30,18]],'revs':[],'events':False});an=json.loads(pg.evaluate(DUMP));pg.close()
    report('the panel is on the Director Track only; with no contract it still shows the suppliers and says plainly that no contract was signed',dn['present'] and 'signed no supplier contract' in dn['note'] and not an['present'] and an['note']=='',f"director {dn['present']}, analyst {an['present']}")
    # ---- 5. fit, size, contrast
    CHK=r"""()=>{const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\(0, 0, 0, 0\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.getElementById('supB');let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,li,td,th,summary,span,b,h4').forEach(e=>{if(!e.offsetParent)return;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      r.querySelectorAll('.scroll').forEach(t=>{const tb=t.getBoundingClientRect();[...t.querySelectorAll('th,td')].forEach(c=>{if(c.offsetParent&&c.getBoundingClientRect().right>tb.right+1)over.push(c.textContent.trim().slice(0,12))})});
      if(r.getBoundingClientRect().right>innerWidth+1)over.push('box');
      const t2=[...r.querySelectorAll('table')][1],heads=t2?[...t2.querySelectorAll('th')].filter(x=>x.offsetParent).map(x=>x.textContent):[];
      return {worst:+worst.toFixed(2),small,bad,over,heads,pageW:document.documentElement.scrollWidth,vw:innerWidth}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            q=page(w,scheme);q.evaluate(PLAY,dict(SCEN['A rebate + used reservation'],track='director',events=False));q.evaluate("()=>{const d=document.querySelector('#supB details');if(d)d.open=true}");q.wait_for_timeout(200)
            r=q.evaluate(CHK)
            if r['bad'] or r['over'] or r['small']<11.9 or r['worst']<4.5 or r['pageW']>r['vw']+1 or r['heads']!=['Contract','You','Supplier','Both']:fit.append((scheme,w,r))
            q.close()
    report('from 320 to 1280 px, light and dark: nothing runs past its box, text is 12 px or more, contrast is 4.5:1 or better, and all four columns of the contract table show',not fit,fit[:1])
    # ---- 6. words, entry, reference
    pg=page();pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500)
    txt=pg.evaluate("()=>document.getElementById('g-gloss')?document.getElementById('g-gloss').innerText:''");upd=pg.evaluate("()=>document.getElementById('g-changes')?document.getElementById('g-changes').textContent:''")
    refs=pg.evaluate("()=>window.__vc.REFS.filter(r=>r.k==='brainmfg').map(r=>({o:r.o,s:r.s}))");pg.close()
    cnt=[len(re.findall(r'(?m)^'+re.escape(t)+r'\s*$',txt)) for t in ("Supplier's profit","Chain profit","Transfer payment")]
    report('the three glossary words are there once each, the Updates entry describes the panel and says it is an assumed model, and the reference for the margins (Giant 19.8% and 19.0%, Ideal Bike 4.56%) was opened',
      cnt==[1,1,1] and "The supplier's side of your year" in upd and 'assumed model' in upd and refs and refs[0]['o'] and '19.8%' in refs[0]['s'] and '4.56%' in refs[0]['s'],f'{cnt} {refs}')
    # ---- 9. the Guide calculator
    CCQ_PY=lambda s:s
    S0=None
    def cc_py(CON,BASE,S,typ,plan,make):
        cap=S['cap'];cb=(BASE['C']['c']+BASE['T']['c'])/2+S['prem'];pc={'C':BASE['C']['c']+S['prem'],'T':BASE['T']['c']+S['prem']}
        R=int(typ[3:]) if typ.startswith('cap') else 0;x=min(make,cap+R);Pf=x*5;P0=plan*5
        pAvg=0.7*pc['C']+0.3*pc['T'];listAvg=0.7*BASE['C']['P']+0.3*BASE['T']['P'];rev=Pf*pAvg
        fee=fin=forf=short=reb=prem=0.0
        if typ.startswith('cap'):
            V=R*CON['cap']['months']*cb;pre=CON['cap']['prepay']*V;extra=max(0,x-cap)*5;fee=CON['cap']['fee']*V;fin=pre*CON['cap']['fin'];forf=pre-min(pre,extra*cb)
        elif typ=='qf':short=max(0,(1-CON['qf']['band'])*P0-Pf)*cb*CON['qf']['rate'];prem=Pf*CON['qf']['prem']
        elif typ.startswith('top'):
            T=CON['top']['tiers'][int(typ[3:])];W=(8-S['L'])+1;acq=T['q']*cap*W;mn=CON['top']['minTake']*acq
            if Pf>=acq-1e-9:reb=T['d']*Pf*cb
            short=max(0,mn-Pf)*cb*(1-T['d'])*CON['top']['rate']
        paid=fee+fin+forf+short-reb+prem;you=Pf*listAvg-rev-paid
        capcost=(pAvg if Pf>0 else cb)*(1-0.80-0.12)*0.75*(cap*(5 if Pf>0 else 0)+R*CON['cap']['months']);sup=rev-0.80*rev-capcost+paid
        return {'you':you,'sup':sup,'both':you+sup,'paid':paid,'cap':capcost}
    pg=page();pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500)
    info=json.loads(pg.evaluate("()=>JSON.stringify({CON:window.__vc.CON,BASE:window.__vc.BASE,S:{cap:window.__vc.SUPS0[0].cap,prem:window.__vc.SUPS0[0].prem,L:window.__vc.SUPS0[0].L},card:!!document.getElementById('g-supcalc'),sel:!!document.getElementById('ccType'),lab:['ccType','ccPlan','ccMake'].every(i=>!!document.querySelector('label[for='+i+']'))})"))
    report('the Guide has the calculator, with a labelled contract choice and two labelled sliders',info['card'] and info['sel'] and info['lab'],info['card'])
    TYPES=['none','cap5','cap10','top0','top1','top2','qf'];bad=[];zero_ok=True;verd_ok=True;n=0
    for typ in TYPES:
        for plan in (40,60,90):
            for make in (30,60,70,80,90):
                pg.evaluate("([t,p,m])=>{const s=document.getElementById('ccType');s.value=t;s.dispatchEvent(new Event('change',{bubbles:true}));for(const [id,v] of [['ccPlan',p],['ccMake',m]]){const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}}",[typ,plan,make])
                rows=pg.evaluate("()=>[...document.querySelectorAll('#ccG tbody tr')].map(r=>[...r.children].map(c=>c.textContent))");note=pg.evaluate("()=>(document.querySelector('#ccG .pq-note')||{textContent:''}).textContent")
                a=cc_py(info['CON'],info['BASE'],info['S'],'none',plan,make);b2=cc_py(info['CON'],info['BASE'],info['S'],typ,plan,make);n+=1
                exp=[[a['you'],a['sup'],a['both']]]+([[b2['you'],b2['sup'],b2['both']]] if typ!='none' else [])
                for r,e in zip(rows,exp):
                    for txt,v in zip(r[1:],e):
                        if abs(dom_num(txt)-v/1000)>0.051:bad.append((typ,plan,make,txt,round(v/1000,3)))
                if typ!='none':
                    d=[b2['you']-a['you'],b2['sup']-a['sup'],b2['both']-a['both']]
                    for txt,v in zip(rows[2][1:],d):
                        if abs(dom_num(txt)-v/1000)>0.06:bad.append((typ,plan,make,'diff',txt,round(v/1000,3)))
                    if typ[:3] in('top','qf') or typ=='qf':
                        if abs(d[2])>1e-6:zero_ok=False
                        if 'no difference' not in note:verd_ok=False
                    else:
                        if abs(d[2])<50 and 'no difference' not in note:verd_ok=False
                        if d[2]>=50 and 'created value' not in note:verd_ok=False
                        if d[2]<=-50 and 'destroyed value' not in note:verd_ok=False
    report('the calculator\'s table (no contract, with the contract, and the difference, for you, the supplier and both) equals an independent calculation at all %d settings (7 contracts, 3 plans, 5 outputs)'%n,not bad and n==105,bad[:2])
    report('take-or-pay and flexibility are exactly zero for the two together at every setting (and the card says "no difference"); for a capacity reservation the verdict says created or destroyed value to match the sign',zero_ok and verd_ok,'')
    # the card against the game's own functions (a game is started for the engine's state)
    pg.close();pg=page();pg.evaluate(PLAY,{'seed':'su-6','track':'director','c0':None,'c1':None,'plan':[],'revs':[],'events':False})
    eng=pg.evaluate("""()=>{const vc=window.__vc,G=vc.G(),out=[];const sameTerms=vc.SUPS[0].prem===vc.SUPS0[0].prem&&vc.SUPS[0].L===vc.SUPS0[0].L&&vc.SUPS[0].cap===vc.SUPS0[0].cap;
      G.D.C.c=vc.BASE.C.c;G.D.T.c=vc.BASE.T.c;G.used=[false,false,false,false];G.revs=[];G.clock=true;
      const mk=x=>vc.SUPS.map((s,i)=>({C:new Array(12).fill(0).map((z,t)=>i===0&&t<=4?x*0.7:0),T:new Array(12).fill(0).map((z,t)=>i===0&&t<=4?x*0.3:0)}));
      for(const [typ,plan,make] of [['cap5',60,74],['cap10',60,80],['cap5',60,60],['top0',60,60],['top1',60,50],['top2',60,70],['top1',60,70],['qf',60,60],['qf',60,40],['qf',80,60]]){
        const c=typ==='qf'?{type:'qf'}:typ.slice(0,3)==='cap'?{type:'cap',R:+typ.slice(3)}:{type:'top',tier:+typ.slice(3)};
        G.plan0=mk(plan);const prod=mk(Math.min(make,70+(c.type==='cap'?c.R:0)));G.act.contract=[c,null,null,null];
        const v=vc.supView(0,prod,c,0),m=vc.ccModel(typ,plan,make);out.push({typ,plan,make,supGame:v.profit,supCard:m.sup,capGame:v.capCost,capCard:m.capCost,paidGame:v.money,paidCard:m.paid})}
      return {sameTerms,out}}""")
    gap=[(o['typ'],o['plan'],o['make']) for o in eng['out'] if abs(o['supGame']-o['supCard'])>1e-6 or abs(o['capGame']-o['capCard'])>1e-6 or abs(o['paidGame']-o['paidCard'])>1e-6]
    report('the calculator agrees with the game\'s own supView and contractCosts (supplier profit, capacity cost and contract money) for ten plans and contracts, so the card cannot drift from the rules',eng['sameTerms'] and not gap and len(eng['out'])==10,gap[:2] or 'ten cases agree')
    pg.close()
    CHK2=CHK.replace("document.getElementById('supB')","document.getElementById('g-supcalc')").replace("const t2=[...r.querySelectorAll('table')][1],heads=t2?[...t2.querySelectorAll('th')].filter(x=>x.offsetParent).map(x=>x.textContent):[];","const t2=r.querySelector('table'),heads=t2?[...t2.querySelectorAll('th')].filter(x=>x.offsetParent).map(x=>x.textContent):[];")
    fit2=[]
    for scheme in ('light','dark'):
        for w in (320,360,390,768,1280):
            q=page(w,scheme);q.evaluate("()=>selectTab('guide')");q.wait_for_timeout(450)
            for typ,plan,make in (('cap10',60,80),('top2',60,50),('none',60,60),('qf',90,30)):
                q.evaluate("([t,p,m])=>{const s=document.getElementById('ccType');s.value=t;s.dispatchEvent(new Event('change',{bubbles:true}));for(const [id,v] of [['ccPlan',p],['ccMake',m]]){const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}}",[typ,plan,make])
                r=q.evaluate(CHK2)
                if r['bad'] or r['over'] or r['small']<11.9 or r['worst']<4.5 or r['pageW']>r['vw']+1 or r['heads']!=['Case','You','Supplier','Both']:fit2.append((scheme,w,typ,r))
            q.close()
    report('the calculator, from 320 to 1280 px, light and dark, for four contracts: nothing runs past its box, text is 12 px or more, contrast is 4.5:1 or better, and all four columns show',not fit2,fit2[:1])
    b.close()
# ---- 7. display only (static)
js=open(os.path.join(SRC,'js','28f-supplier-side.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
writes=re.findall(r'(?<![A-Za-z0-9_$.])G\.[A-Za-z0-9_.\[\]]*\s*(?:=(?!=)|\+=|-=)|stepMonth|applySchedule|closeYear|newGame|localStorage|sessionStorage',code)
report('the module never writes the game state, calls the engine or stores anything (it reads the plan, the ledger and the Board\'s verdicts only)',not writes,writes[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
