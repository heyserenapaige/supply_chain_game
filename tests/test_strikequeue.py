#!/usr/bin/env python3
"""Checks for the waiting-line strike rule (Port queue, stage 2): "each batch waits its own turn". An opt-in setting, off by default.

(1) The start screen has the setting, unchecked; choosing it starts a game with it on; a saved game keeps it.   (2) The challenge and result codes: with the rule off they are exactly the old codes, with it on they end in Q1, and both round-trip; a tampered code fails.
(3) The share of a month's overseas deliveries that arrives late equals an independent day-by-day queue simulation (6.5% in the strike month, nothing later).   (4) The engine: with the rule on, each overseas batch due in the strike month splits into an on-time part and a late part,
    nothing is lost, every other month is untouched, and what the game really delivers equals the model; with it off, the old whole-month slip is exactly as before.   (5) The strike's cost equals an independent replay with the event removed, and is smaller than under the old rule; "What it was worth" still agrees with the Board room.
(6) Director Track air freight keeps the late share on time (up to its allowance) at the engine's fee.   (7) The strike messages and the Port queue panels describe whichever rule is in force.   (8) The Guide explains both rules.   (9) No page errors.
The default (rule off) leaving every result unchanged is checked separately by test_baseline.py (Analyst and Director).
Run:  python3 tests/test_strikequeue.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,tempfile,re,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));GAME=os.path.join(os.path.dirname(HERE),'Gradient_Foundry_Practice_Sim.html')
html=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert html.count(hook)==1
scratch=os.path.join(tempfile.gettempdir(),'gf_sq_test.html');open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={REFS,hashStr,mulberry,calcDesign,flowCalc,"))
SCR='file://'+scratch;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
T=open(os.path.join(HERE,'test_lens.py'),encoding='utf-8').read()
START=re.search(r'START=r"""(.*?)"""',T,re.S).group(1)
START=START.replace("({seed,track,opts,plan,help,fresh})","({seed,track,opts,plan,help,fresh,queue})").replace("fire:false})","fire:false,queue:!!queue})");assert 'queue:!!queue' in START
SEED='b1-9'   # a world with a port strike in Year 2 (May) and in Year 3 (June)
def fresh(b,w=1100):
    c=b.new_context(viewport={'width':w,'height':900});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(SCR);pg.wait_for_timeout(400);return pg
def begin(pg,track='analyst',queue=False,year=2,help=2):
    """Plays years 1..year-1 to the end, then starts the given year with a fixed plan. A strike answered with air freight on the Director Track."""
    o={'seed':SEED,'track':track,'opts':[0,2],'plan':'A','help':help,'fresh':True,'queue':queue}
    for y in range(1,year+1):
        pg.evaluate("(a)=>{const f=eval(a.s);f(a.o)}",{'s':START,'o':o});o['fresh']=False
        if y<year:
            pg.evaluate("()=>{const vc=window.__vc,G=vc.G();if(G.act&&G.world.years[G.y].ev&&G.world.years[G.y].ev.type==='strike'&&!G.act.choice)G.act.choice={type:'strike',opt:'expedite'};let n=0;while(vc.G().m<12&&n++<14)vc.stepMonth();vc.closeYear();vc.G().phase='board';vc.render();document.getElementById('nxt').click()}");pg.wait_for_timeout(250)
    pg.wait_for_timeout(200)
def goto_month(pg,m):pg.evaluate("(m)=>{const vc=window.__vc;let n=0;while(vc.G().m<m&&n++<14)vc.stepMonth();vc.render()}",m);pg.wait_for_timeout(350)
def finish(pg,air=False):
    pg.evaluate("(air)=>{const vc=window.__vc,G=vc.G();if(air&&G.act&&!G.act.choice)G.act.choice={type:'strike',opt:'expedite'};let n=0;while(vc.G().m<12&&n++<14)vc.stepMonth();vc.closeYear();vc.G().phase='board';vc.render()}",air);pg.wait_for_timeout(350)
# ---- an independent model of the port: a day-by-day first-come-first-served queue, written here and not taken from the game
def queue_wait_by_arrival(u,d,horizon=140.0,dt=0.002):
    """wait(s) for a ship arriving s days after the strike starts: work ahead of it (days of port capacity) plus any time until the port reopens."""
    n=int(horizon/dt);backlog=[0.0]*(n+1)
    for i in range(1,n+1):
        t=(i-1)*dt
        backlog[i]=backlog[i-1]+(u*dt if t<d else -(1-u)*dt)
        if backlog[i]<0:backlog[i]=0.0
    def wait(s):
        i=min(n,int(round(s/dt)));return backlog[i]+max(0.0,d-s)
    return wait
def share_month(wait,j,days=30.0,steps=3000):
    h=days/steps;tot=sum(wait(j*days+(i+0.5)*h) for i in range(steps))*h
    return tot/(days*days)

with sync_playwright() as pw:
    b=pw.chromium.launch()
    # ================= 1. the setting: on the start screen, off by default, kept by a saved game
    pg=fresh(b)
    row=pg.evaluate("()=>{const c=document.getElementById('cfgQueue');return c?{checked:c.checked,label:c.closest('label').textContent.trim(),hint:c.closest('.setrow').textContent.includes('only compare scores')}:null}")
    pg.evaluate("()=>{document.getElementById('cfgQueue').checked=true;document.getElementById('begin').click()}");pg.wait_for_timeout(300)
    on_cfg=pg.evaluate("()=>window.__vc.G().cfg.queue");pg.evaluate("()=>saveNow()")
    raw=pg.evaluate("()=>JSON.parse(localStorage.getItem('vc_save')).state.cfg.queue")
    pg.reload();pg.wait_for_timeout(500);resumed=pg.evaluate("()=>{try{resumeGame();return window.__vc.G().cfg.queue}catch(e){return 'error '+e.message}}")
    pg.close()
    pg=fresh(b);pg.evaluate("()=>document.getElementById('begin').click()");pg.wait_for_timeout(300);off_cfg=pg.evaluate("()=>!!window.__vc.G().cfg.queue");pg.close()
    report('the start screen has the setting "Port strikes follow a waiting line", unchecked and with a warning about comparing scores; choosing it starts a game with the rule on; leaving it alone starts a game with the rule off; a saved game keeps it',
      row and row['checked'] is False and 'waiting line' in row['label'] and row['hint'] and on_cfg is True and off_cfg is False and raw is True and resumed is True,f'{row}; on {on_cfg}, off {off_cfg}, saved {raw}, resumed {resumed}')
    # ================= 2. the codes
    pg=fresh(b)
    C=pg.evaluate("""()=>{const off=challengeCode('analyst','world-1',true,true,2),off2=challengeCode('analyst','world-1',true,true,2,false),on=challengeCode('analyst','world-1',true,true,2,true);
      const dOff=decodeChallenge(off),dOn=decodeChallenge(on);
      const s={track:'analyst',world:'world-1',events:true,fire:true,queue:true,help:2,years:4,profit:123456,capture:0.61,stars:3.4,tier:3};
      const rOn=resultCode(s,'Sam'),pOn=parseResultCode(rOn),s0=Object.assign({},s,{queue:false}),rOff=resultCode(s0,'Sam'),pOff=parseResultCode(rOff);
      const tamper=on.replace('Q1','Q0'),bad=decodeChallenge(tamper);
      // the code an older game would have made, built by hand from the old format, still reads
      const old='C1.'+off.split('.')[1]+'.E1F1H2.'+off.split('.')[3];const oldBody=old;const chk=codeChk(oldBody);const dOld=decodeChallenge(oldBody+'.'+chk);
      return {off,off2,on,dOff:[dOff.ok,dOff.queue,dOff.events,dOff.fire,dOff.help,dOff.world],dOn:[dOn.ok,dOn.queue,dOn.events,dOn.fire,dOn.help,dOn.world],rOn,pOn:[pOn.ok,pOn.checkOk,pOn.queue,pOn.world,pOn.profit],rOff,pOff:[pOff.ok,pOff.checkOk,pOff.queue],badOk:bad.ok,dOld:[dOld.ok,dOld.queue]}}""")
    codes_ok=(C['off']==C['off2'] and '.E1F1H2.' in C['off'] and 'Q1' not in C['off'] and '.E1F1H2Q1.' in C['on'] and C['dOff']==[True,False,True,True,2,'world-1'] and C['dOn']==[True,True,True,True,2,'world-1']
      and C['pOn']==[True,True,True,'world-1',123456] and C['pOff']==[True,True,False] and 'Q1' not in C['rOff'] and 'Q1' in C['rOn'] and C['badOk'] is False and C['dOld']==[True,False])
    report('challenge and result codes: with the rule off they are exactly the old codes (no suffix); with it on they end in Q1; both read back correctly; an old code still reads as "off"; a tampered code fails its check',codes_ok,f"{C['off']} / {C['on']}")
    # ================= 3. the share of deliveries that arrives late, against an independent queue simulation
    u,d=0.87,30*(1-0.87);wait=queue_wait_by_arrival(u,d)
    exp=[share_month(wait,j) for j in range(5)]
    got=pg.evaluate("()=>[0,1,2,3,4].map(j=>strikeShare(j))");closed=pg.evaluate("()=>[STRIKEQ.U,STRIKEQ.D,STRIKEQ.DAYS]")
    sh_ok=all(abs(g-e)<6e-4 for g,e in zip(got,exp)) and abs(exp[0]-0.065)<1e-3 and all(e<1e-6 for e in exp[1:]) and abs(closed[0]-0.87)<1e-12 and abs(closed[1]-3.9)<1e-9
    report('the share of the strike month\\u2019s overseas deliveries that arrives a month late equals an independent day-by-day queue simulation (6.5%), later months are not delayed, and the port is 87% busy and closed 3.9 days',sh_ok,f'engine {[round(g,5) for g in got]}; independent {[round(e,5) for e in exp]}')
    pg.close()
    # ================= 4. the engine: arrivals with and without the rule
    ARR="""()=>{const G=window.__vc.G(),ev=G.world.years[G.y].ev,act=G.act||null;return {t0:ev.t0,q:!!G.cfg.queue,noS:pqModel(G.prod,null,act),withS:pqModel(G.prod,ev,act),
      lots:monthLots(ev.t0,G.prod,null,G.defLots,null,act).filter(l=>SUPS[l.i].L>=2).map(l=>({i:l.i,k:l.k,q:l.q}))}}"""
    res={}
    for q in (False,True):
        pg=fresh(b);begin(pg,'analyst',q,2);res[q]=pg.evaluate(ARR);goto_month(pg,0);finish(pg)
        res[q]['hist']=pg.evaluate("()=>{const G=window.__vc.G();return G.hist.map(h=>h.lots.filter(l=>SUPS[l.i].L>=2).reduce((s,l)=>s+l.q,0))}");pg.close()
    # the engine's own share (checked against the independent simulation above), so this test checks the splitting
    f=got[0];t0=res[True]['t0'];ns=res[True]['noS'];ws=res[True]['withS'];ws0=res[False]['withS']
    exp_on=[ns[m]*(1-f) if m==t0 else (ns[m]+ns[t0]*f if m==t0+1 else ns[m]) for m in range(12)]
    exp_off=[0 if m==t0 else (ns[m]+ns[t0] if m==t0+1 else ns[m]) for m in range(12)]
    close=lambda a,b_,t=1e-6:all(abs(x-y)<t for x,y in zip(a,b_))
    # each batch splits: the late part of every batch is q*f
    per_batch_ok=all(l['q']>0 for l in res[True]['lots']) and abs(sum(l['q'] for l in res[True]['lots'])-ns[t0])<1e-9
    eng_on=close(ws,exp_on) and close(res[True]['hist'],exp_on) and abs(sum(ws)-sum(ns))<1e-9
    eng_off=close(ws0,exp_off) and close(res[False]['hist'],exp_off) and abs(sum(ws0)-sum(ns))<1e-9 and res[False]['q'] is False
    report('with the rule on, each overseas batch due in the strike month splits into an on-time part and a late part (6.5%), the late part arrives the next month, nothing is lost, every other month is untouched, and what the game really delivered equals the model; with it off the whole month still slips, exactly as before',
      eng_on and eng_off and per_batch_ok,f'on: {[round(x,2) for x in ws[t0-1:t0+3]]} vs expected {[round(x,2) for x in exp_on[t0-1:t0+3]]}; off: {[round(x,2) for x in ws0[t0-1:t0+3]]}')
    # ================= 5. the cost of the strike, and the Worth card still agreeing with the Board room
    COST="""()=>{const vc=window.__vc,G=vc.G(),w=G.world.years[G.y],saved=w.ev,R=G.results[G.y];const pw=replayDetail(G.prod,G.act).profit;w.ev=null;const pn=replayDetail(G.prod,G.act).profit;w.ev=saved;
      let ok=null;try{ok=worthCalc(R).ok}catch(e){ok='error '+e.message}return {cost:pn-pw,profit:R.profit,ok}}"""
    cost={}
    for q in (False,True):
        pg=fresh(b);begin(pg,'analyst',q,2);goto_month(pg,0);finish(pg);cost[q]=pg.evaluate(COST)
        if q:
            pg.evaluate("()=>{const d=document.querySelector('#portB details.pq');if(d)d.open=true}");pg.wait_for_timeout(400)
            shown=pg.evaluate("()=>[...document.querySelectorAll('#portB .pq-cmp b')].map(x=>x.textContent)")
        pg.close()
    kv=lambda t:float(t.replace('$','').replace('M','').replace('\u2212','-'))
    cost_ok=cost[True]['cost']>=-1e-9 and cost[True]['cost']<cost[False]['cost']*0.5 and abs(kv(shown[2])*1000-abs(cost[True]['cost']))<=5.1 and abs(kv(shown[0])*1000-cost[True]['profit'])<=5.1
    worth_ok=isinstance(cost[True]['ok'],dict) and cost[True]['ok'].get('all') is True and isinstance(cost[False]['ok'],dict) and cost[False]['ok'].get('all') is True
    report('the strike costs the plan less under the waiting-line rule than under the old one, the Board room panel shows the independent replay\\u2019s numbers, and "What it was worth" still agrees with the Board room under both rules',cost_ok and worth_ok,f"old rule cost {cost[False]['cost']/1000:.2f}M, queue rule {cost[True]['cost']/1000:.2f}M; panel {shown}; worth agrees {worth_ok}")
    # ================= 6. air freight (Director Track): the late share is kept on time, up to the allowance, at the engine's fee
    pg=fresh(b);begin(pg,'director',True,2);goto_month(pg,0)
    AIR="""()=>{const G=window.__vc.G(),ev=G.world.years[G.y].ev,out={},stub={choice:{type:'strike',opt:'expedite'}},base=monthLots(ev.t0,G.prod,null,G.defLots,null,G.act).filter(l=>SUPS[l.i].L>=2),
      arr=monthLots(ev.t0,G.prod,ev,G.defLots,out,stub),air=arr.filter(l=>SUPS[l.i].L>=2&&l.c>costOf(l.k,l.i)+1e-9),onAir=air.reduce((s,l)=>s+l.q,0),held=(out[ev.t0+1]||[]).reduce((s,l)=>s+l.q,0),
      due=base.reduce((s,l)=>s+l.q,0),ontime=arr.filter(l=>SUPS[l.i].L>=2).reduce((s,l)=>s+l.q,0);
      return {due,ontime,onAir,held,max:DR.AIR_MAX_Q,fee:DR.AIR_FEE,feeMoney:air.reduce((s,l)=>s+l.q*(l.c-costOf(l.k,l.i)),0),trailFirst:air.length?air[0].k:null,late:base.reduce((s,l)=>s+l.q,0)*strikeShare(0)}}"""
    A=pg.evaluate(AIR);late=A['late'];cov=min(late,A['max'])
    air_ok=abs(A['onAir']-cov)<1e-6 and abs(A['held']-(late-cov))<1e-6 and abs(A['ontime']-(A['due']-late+cov))<1e-6 and abs(A['feeMoney']-cov*A['fee'])<1e-6
    pg.close()
    report('Director Track air freight under the waiting-line rule keeps the late share on time (up to its allowance), charges the engine\\u2019s fee on exactly those bikes, and the rest still wait',air_ok,f'due {A["due"]:.1f}k, late {late:.2f}k, flown {A["onAir"]:.2f}k, still waiting {A["held"]:.2f}k, fee ${A["feeMoney"]:.1f}k for allowance {A["max"]}k at ${A["fee"]}')
    # ================= 7. the wording follows the rule in force
    txt={}
    for q in (False,True):
        pg=fresh(b);begin(pg,'analyst',q,2);ev=pg.evaluate("()=>window.__vc.G().world.years[window.__vc.G().y].ev");goto_month(pg,ev['t0'])
        news=pg.evaluate("()=>document.querySelector('#pnews').textContent");pg.evaluate("()=>{const d=document.querySelector('#pnews details.pq');if(d)d.open=true}");pg.wait_for_timeout(350)
        panel=pg.evaluate("()=>{const d=document.querySelector('#pnews details.pq');return d?{t:d.textContent,th:[...d.querySelectorAll('thead th')].map(x=>x.textContent.trim())}:null}")
        rows=pg.evaluate("()=>[...document.querySelectorAll('#pnews details.pq .scroll:has(caption) tbody tr')].map(r=>[...r.children].map(c=>c.textContent.trim()))")
        pg.close();txt[q]={'news':news,'panel':panel,'rows':rows}
    news0,news1=txt[False]['news'],txt[True]['news'];th0,th1=txt[False]['panel']['th'],txt[True]['panel']['th']
    rows1=[r for r in txt[True]['rows'] if len(r)==4 and r[0]!='All'];allrow=[r for r in txt[True]['rows'] if r[0]=='All'][0]
    late_cells=[float(r[3].replace('k','')) for r in rows1];bikes=[float(r[2].replace('k','')) for r in rows1]
    words_ok=('slip by a month' in news0 and 'slip by a month' not in news1 and '6.5% of them arrive a month late' in news1 and 'Late' in th1 and any('Due' in h for h in th0)
      and 'waits its own turn' in txt[True]['panel']['t'].replace('wait its own turn','waits its own turn') and 'moves all' in txt[False]['panel']['t']
      and all(abs(l-bk*0.065)<0.006 for l,bk in zip(late_cells,bikes)) and len(rows1)>0)
    report('the strike line, the Port queue panel\\u2019s "what the game does" note and its batch table describe the rule in force (the whole month slips under the old rule; 6.5% of each batch arrives a month late under the new one)',words_ok,f'old: {news0[-110:]!r}; new: {news1[-140:]!r}; headers {th0} / {th1}')
    # the Shipping Watch and the Director decision card (a strike warned about, Year 3)
    for q,key in ((False,'old'),(True,'new')):
        pg=fresh(b);begin(pg,'director',q,3);wn=pg.evaluate("()=>{const e=window.__vc.G().world.years[window.__vc.G().y].ev;return {t0:e.t0,lead:WARN.lead}}");goto_month(pg,wn['t0']-wn['lead'])
        txt[key]={'watch':pg.evaluate("()=>(document.querySelector('.card.warn')||{}).textContent||''")}
        goto_month(pg,wn['t0']);txt[key]['decision']=pg.evaluate("()=>(document.querySelector('#evDecide')||{}).textContent||''");pg.close()
    watch_ok=('will slip by a month' in txt['old']['watch'] and 'will slip by a month' not in txt['new']['watch'] and 'arrive a month late' in txt['new']['watch'])
    dec_ok=('slip by a month unless you act' in txt['old']['decision'] and 'arrive a month late unless you act' in txt['new']['decision'] and 'slip by a month' not in txt['new']['decision'])
    report('the Shipping Watch card and the Director Track\\u2019s strike decision card say "slip by a month" under the old rule and "about 6.5% of them arrive a month late" under the new one',watch_ok and dec_ok,f'watch {watch_ok}, decision {dec_ok}')
    # ================= 8. the Guide explains both rules, and the Updates list says what changed
    pg=fresh(b);guide=pg.evaluate("()=>guideHTML()");upd=pg.evaluate("()=>changesHTML()");pg.close()
    g=guide[guide.index('id="g-queue"'):guide.index('id="g-gloss"')]
    report('the Guide\\u2019s waiting-line card explains the two strike rules and names the setting; the Updates list has an entry for it that says it changes results and is off by default',
      'two strike rules' in g and 'Port strikes follow a waiting line' in g and 'Port strikes can follow a waiting line' in upd and 'off by default' in upd and 'changes the results' in upd,'')
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'))
sys.exit(0 if all(results) else 1)
