"""How full are your suppliers? The four utilization views, and the rules that govern them.
(1) None of it is shown at the Off help level, on any screen or track; changing the header's help dropdown shows or hides it at once; and the game records the highest help level used in a year, as the Guide says.
(2) Production room: each supplier card's peak share, monthly strip, free capacity and the line for all suppliers together equal an independent calculation from the plan and the capacities, update when the plan changes, leave out suppliers a design blocks, and report reserved capacity.
(3) Design room: implied utilization equals expected demand over the capacity the options leave open, for all 14 options and combinations, with the blocked suppliers hatched.
(4) Board room: "Why you fell short" lists exactly the months with lost sales, the fast capacity left unordered, the verdicts and the premium arithmetic; it is absent with no lost sales and says capacity was the limit when it was.
(5) Director Track, Planner level: take-or-pay terms equal the engine's, the three states read correctly, and a chosen contract shows the engine's own settlement.
(6) Layout holds at five widths, light and dark, at normal and the largest text.   (7) Accessibility.   (8) Display only: results are identical at every help level.   (9) No page errors."""
import os,sys,tempfile,math,json
from playwright.sync_api import sync_playwright
from common import *
GAME=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
html=open(GAME,encoding='utf-8').read()
hook="window.__vc={flowCalc,";assert html.count(hook)==1
scratch=os.path.join(tempfile.gettempdir(),'gf_util_scratch.html')
open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={hashStr,mulberry,calcDesign,flowCalc,"))
SCR='file://'+scratch
rd=lambda x:int(math.floor(x+0.5))      # JavaScript's Math.round, not Python's
errs=[]
START=r"""({seed,track,opts,plan,help})=>{const vc=window.__vc;vc.newGame({events:false,help:help==null?2:help,seed,track,fire:false});const G=vc.G();
 G.opts=opts;G.D=vc.calcDesign(G.opts,0);document.getElementById('lockD').click();
 G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 const P={A:[[0,0,4,27,12],[1,0,0,28,12],[1,1,6,21,9]],fast:[[2,2,7,25,15],[3,3,8,17,8]],rich:[[0,0,4,46,24],[1,0,6,30,15]],
  q270:[[0,0,4,36,18]],q220:[[0,0,4,30,14]],q165:[[0,0,4,23,10]],none:[]}[plan||'A'];
 P.forEach(a=>vc.applySchedule(...a));vc.render();}"""
FINISH=r"""()=>{const vc=window.__vc;while(vc.G().m<12)vc.stepMonth();vc.closeYear();vc.G().phase='board';vc.render();}"""
DATA=r"""()=>{const G=window.__vc.G();return {prod:SUPS.map((s,i)=>({C:[...G.prod[i].C],T:[...G.prod[i].T]})),cap:SUPS.map((s,i)=>capOf(i)),base:SUPS.map(s=>s.cap),blocked:SUPS.map(s=>!!s.blocked),L:SUPS.map(s=>s.L),prem:SUPS.map(s=>s.prem),names:SUPS.map(s=>s.n),help:G.cfg.help,helpAt:G.helpAt?[...G.helpAt]:[]}}"""
def setHelp(pg,v):
    pg.evaluate("(v)=>{const s=document.querySelector('#helpSel');s.value=String(v);s.dispatchEvent(new Event('change'))}",v);pg.wait_for_timeout(350)
def fresh(b,w=1280,scheme='light',big=False):
    c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:140]));pg.goto(SCR);pg.wait_for_timeout(450)
    if big:pg.evaluate("()=>{document.documentElement.dataset.size='150';document.documentElement.dataset.space='wide'}")
    return pg
def begin(pg,**k):
    a={'seed':'ppl1','track':'analyst','opts':[0,2],'plan':'A','help':2};a.update(k);pg.evaluate(START,a);pg.wait_for_timeout(250)
with sync_playwright() as p:
    b=p.chromium.launch()
    # ---------------------------------------------------------------- 1. Off sees none of it; the dropdown works at once; the highest help level is recorded
    seen={};bad=[]
    for track in ('analyst','director'):
        pg=fresh(b);begin(pg,track=track)
        for lvl in (0,1,2,1,0):
            setHelp(pg,lvl)
            r=pg.evaluate("""()=>({strips:[...document.querySelectorAll('.ut')].filter(e=>e.getClientRects().length).length,sum:!document.querySelector('#utSum').hidden,top:!!document.querySelector('#topCard')})""")
            want_strips=0 if lvl==0 else 4;want_top=(lvl==2 and track=='director')
            if r['strips']!=want_strips or r['sum']!=(lvl>0) or r['top']!=want_top:bad.append((track,'production',lvl,r))
        pg.close()
    for lvl in (0,1,2):
        pg=fresh(b);pg.evaluate("""({lvl})=>{const vc=window.__vc;vc.newGame({events:false,help:lvl,seed:'ppl1',track:'analyst',fire:false});vc.G().opts=[11];vc.render();updDesign&&updDesign()}""",{'lvl':lvl});pg.wait_for_timeout(300)
        has=pg.evaluate("()=>!!document.querySelector('#implCard')")
        if has!=(lvl>0):bad.append(('analyst','design',lvl,has))
        pg.close()
    for lvl in (0,1,2):
        pg=fresh(b);begin(pg,help=lvl);pg.evaluate(FINISH);pg.wait_for_timeout(300)
        has=pg.evaluate("()=>!!document.querySelector('#shortCard')")
        if has!=(lvl>0):bad.append(('analyst','board',lvl,has))
        pg.close()
    # the help level is recorded as the highest used in the year, and a later change cannot lower the year's record
    pg=fresh(b);begin(pg,help=0);setHelp(pg,0);d0=pg.evaluate(DATA);setHelp(pg,2);d1=pg.evaluate(DATA);setHelp(pg,1);d2=pg.evaluate(DATA)
    pg.evaluate(FINISH);pg.wait_for_timeout(200);rh=pg.evaluate("()=>window.__vc.G().results[0].help");setHelp(pg,0);rh2=pg.evaluate("()=>window.__vc.G().results[0].help");pg.close()
    rec_ok=d0['helpAt'][0]==0 and d1['helpAt'][0]==2 and d2['helpAt'][0]==2 and rh==2 and rh2==2
    report('Off sees none of it: no capacity strip, no line of totals, no Design room card, no Board room card and no take-or-pay card, in both tracks; switching the header dropdown shows or hides each view at once (Coach shows the first three, Planner adds take-or-pay on the Director Track only); and the game records the highest help level used in the year, which a later change cannot lower',not bad and rec_ok,f"problems {bad[:3]}; recorded levels after Off, Planner, Coach: {[d['helpAt'][:1] for d in (d0,d1,d2)]}; the year's result says {rh}, then {rh2} after switching to Off")
    # ---------------------------------------------------------------- 2. Production room
    def expect_prod(d,rows):
        out={}
        open_=[i for i in range(4) if not d['blocked'][i]]
        for i in range(4):
            use=[d['prod'][i]['C'][t]+d['prod'][i]['T'][t] for t in range(12)];cap=d['cap'][i];pk=max(use)
            out[i]={'pk':rd(100*pk/cap) if cap else 0,'strip':[rd(100*v/cap) for v in use],'free':cap-pk,'peak':pk}
        tot=sum(d['cap'][i] for i in open_);mt=max(sum(d['prod'][i]['C'][t]+d['prod'][i]['T'][t] for i in open_) for t in range(12))
        return out,rd(100*mt/tot),tot
    pg=fresh(b);begin(pg,plan='A');setHelp(pg,2)
    d=pg.evaluate(DATA);ex,sumpct,tot=expect_prod(d,None)
    got=pg.evaluate("""()=>[0,1,2,3].map(i=>{const e=document.querySelector('#ut'+i);return {txt:e.textContent,label:(e.querySelector('.ut9')||{getAttribute:()=>''}).getAttribute('aria-label'),pk:(e.querySelector('.utp')||{}).textContent,hidden:e.hidden}}).concat([{sum:document.querySelector('#utSum').textContent}])""")
    ok2=True;why=[]
    for i in range(4):
        e=ex[i];g=got[i]
        strip_ok=all(f"{m} {e['strip'][t]}%" in g['label'] for t,m in enumerate(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']))
        free_txt=(f"{rd(e['free'])}k a month free at peak" if e['peak'] else f"All {d['cap'][i]}k a month are free")
        if g['pk']!=f"{e['pk']}%" or not strip_ok or free_txt not in g['txt']:ok2=False;why.append((i,g['pk'],e['pk'],free_txt))
    ok_sum=f"{sumpct}%" in got[4]['sum'] and f"combined {tot}k" in got[4]['sum'] and 'profit is the score' in got[4]['sum']
    # it follows the plan: add a Monterrey order and the card, the strip and the total move
    pg.evaluate("()=>{window.__vc.applySchedule(2,0,3,20,0);window.__vc.render()}");pg.wait_for_timeout(250)
    d2=pg.evaluate(DATA);ex2,sumpct2,_=expect_prod(d2,None);g2=pg.evaluate("()=>[document.querySelector('#ut2 .utp').textContent,document.querySelector('#utSum').textContent]")
    live_ok=g2[0]==f"{ex2[2]['pk']}%" and f"{sumpct2}%" in g2[1] and ex2[2]['pk']==50 and ex[2]['pk']==0
    pg.close()
    # a design that blocks suppliers: their cards stay empty and the line counts only the open ones
    pg=fresh(b);begin(pg,opts=[11],plan='fast');setHelp(pg,2);d3=pg.evaluate(DATA);ex3,sp3,tot3=expect_prod(d3,None)
    g3=pg.evaluate("()=>[0,1,2,3].map(i=>({hidden:document.querySelector('#ut'+i).hidden,pk:(document.querySelector('#ut'+i+' .utp')||{}).textContent})).concat([document.querySelector('#utSum').textContent])")
    blk_ok=d3['blocked']==[True,True,False,False] and g3[0]['hidden'] and g3[1]['hidden'] and not g3[2]['hidden'] and f"combined {tot3}k" in g3[4] and tot3==65 and g3[2]['pk']==f"{ex3[2]['pk']}%"
    pg.close()
    # reserved capacity on the Director Track: the card counts the reserved bikes in the capacity and says whether they are used
    pg=fresh(b);begin(pg,track='director',plan='none');pg.evaluate("""()=>{const vc=window.__vc,G=vc.G();G.act.contract[0]={type:'cap',R:10};vc.applySchedule(0,0,4,50,25);window.__vc.render()}""");pg.wait_for_timeout(300);setHelp(pg,2)
    r1=pg.evaluate("()=>({txt:document.querySelector('#ut0').textContent,cap:capOf(0)})")
    pg.evaluate("()=>{window.__vc.applySchedule(0,0,4,30,20);window.__vc.render()}");pg.wait_for_timeout(250)
    r2=pg.evaluate("()=>document.querySelector('#ut0').textContent");pg.close()
    resv_ok=r1['cap']==80 and 'Reserved +10k' in r1['txt'] and 'builds 25k bikes above the base capacity' in r1['txt'] and '94%' in r1['txt'] and 'nothing above the base capacity yet, so the deposit would be lost' in r2
    report('Production room: each supplier card shows its peak share of capacity, the month-by-month strip and the free capacity, and the line above the cards gives the total, all equal to an independent calculation from the plan and capacities; they follow the plan as it changes, leave out suppliers a design blocks, and on the Director Track count reserved capacity and say whether it is being used',ok2 and ok_sum and live_ok and blk_ok and resv_ok,f"cards {ok2} {why[:2]}; total line {ok_sum} ({sumpct}% of {tot}k); live {live_ok}; blocked {blk_ok}; reserved {resv_ok} {r1['txt'][-90:]!r}")
    # ---------------------------------------------------------------- 3. Design room: implied utilization
    pg=fresh(b);pg.evaluate("""()=>{const vc=window.__vc;vc.newGame({events:false,help:1,seed:'ppl1',track:'analyst',fire:false});vc.render()}""");pg.wait_for_timeout(300)
    sets=[[],[1],[11]]+[[k] for k in range(14) if k not in (1,11)]+[[0,2],[1,3],[11,5],[2,4,6]]
    R3=pg.evaluate("""(sets)=>sets.map(sel=>{const G=window.__vc.G();G.opts=sel;updDesign();const c=document.querySelector('#implCard'),D=calcDesign(sel,G.y),ml=Math.min(99,...sel.map(k=>OPTS[k].maxLead==null?99:OPTS[k].maxLead));
      const open=SUPS0.reduce((a,s)=>a+(s.L>ml?0:s.cap),0),dem=D.C.mu+D.T.mu;return {sel,shown:c.querySelector('b.utp').textContent,want:Math.round(100*dem/open)+'%',hatched:c.querySelectorAll('rect[fill="url(#utilHatch)"]').length,wantHatched:SUPS0.filter(s=>s.L>ml).length,open,txt:c.textContent}})""",sets)
    bad3=[r for r in R3 if r['shown']!=r['want'] or r['hatched']!=r['wantHatched'] or f"against {r['open']}k open" not in r['txt'] and f"{r['open']}k open" not in r['txt']]
    ex_ok={tuple(r['sel']):(r['open'],r['shown']) for r in R3};facts=ex_ok[()][0]==180 and ex_ok[(1,)][0]==110 and ex_ok[(11,)][0]==65 and int(ex_ok[(11,)][1][:-1])>100
    tag_ok=all((('With no options' in r['txt'])==bool(r['sel'])) for r in R3)
    pg.close()
    report('Design room: "Can your suppliers make it?" shows implied utilization equal to expected demand over the capacity the options leave open, with the blocked suppliers hatched, for all 14 options and several combinations (no options 180k open, Smart display 110k, Designer collab 65k and over 100%), and compares with the no-options figure only when options are chosen',not bad3 and facts and tag_ok,f"{len(R3)} option sets; wrong: {[(r['sel'],r['shown'],r['want']) for r in bad3][:3]}; designer collab {ex_ok[(11,)]}")
    # ---------------------------------------------------------------- 4. Board room: why you fell short
    BO=r"""()=>{const G=window.__vc.G(),R=G.results[0];return {lost:R.lostMonth,dem:R.demM,rec:G.hist.map(h=>h.rec.C+h.rec.T),margin:M$(R.lostMargin),prod:SUPS.map((s,i)=>({C:[...G.prod[i].C],T:[...G.prod[i].T]})),cap:SUPS.map((s,i)=>capOf(i)),L:SUPS.map(s=>s.L),prem:SUPS.map(s=>s.prem),blocked:SUPS.map(s=>!!s.blocked),names:SUPS.map(s=>s.n),
      fmt:[M$(0),M$(1000)],rows:[...document.querySelectorAll('#shortCard tbody tr')].map(tr=>[...tr.cells].map(c=>c.textContent.trim())),sum:(document.querySelector('#shortCard .sumbox')||{}).textContent||'',card:!!document.querySelector('#shortCard')}}"""
    FMT=lambda v,pg_:pg_.evaluate("(v)=>M$(v)",v)
    def check_board(plan,expect):
        pg=fresh(b);begin(pg,plan=plan);pg.evaluate(FINISH);pg.wait_for_timeout(350);o=pg.evaluate(BO)
        lost=[o['lost']['C'][m]+o['lost']['T'][m] for m in range(12)];months=[m for m in range(12) if lost[m]>=0.5]
        fast=[i for i in range(4) if not o['blocked'][i] and o['L'][i]<=1];exp_rows=[];covered=0;idle=set()
        for m in months:
            free=0
            for i in fast:
                t=m-o['L'][i]
                if t<0:continue
                f=max(0,o['cap'][i]-(o['prod'][i]['C'][t]+o['prod'][i]['T'][t]));free+=f
                if f>0.05:idle.add(i)
            covered+=min(lost[m],free);exp_rows.append((m,lost[m],free))
        res={'card':o['card'],'months':months,'rows':o['rows'],'sum':o['sum'],'exp':exp_rows,'covered':covered,'idle':sorted(idle),'o':o,'lost':lost}
        if o['card']:
            res['lo']=pg.evaluate("(v)=>M$(v)",covered*min([o['prem'][i] for i in idle])) if idle else None
            res['hi']=pg.evaluate("(v)=>M$(v)",covered*max([o['prem'][i] for i in idle])) if idle else None
        pg.close();return res
    A=check_board('A',None);FF=check_board('fast',None);RI=check_board('rich',None)
    monthsA=[r[0] for r in A['exp']]
    rowsA_ok=A['card'] and len(A['rows'])==len(A['months'])==6 and all(abs(float(A['rows'][k][3][:-1])-A['exp'][k][1])<0.06 and A['rows'][k][4]==f"{rd(A['exp'][k][2])}k" for k in range(len(A['rows'])))
    verdict_ok=all('Fast capacity was free' in r[5] for r in A['rows'])
    totlost=sum(A['lost']);sum_ok=f"{totlost:.1f}k bikes lost, {A['o']['margin']}" in A['sum'] and f"{A['covered']:.1f}k of them" in A['sum'] and f"{A['lo']} to {A['hi']}" in A['sum'] and 'Monterrey Near and Local Assembly' in A['sum'] and 'judgement call' in A['sum'] and A['idle']==[2,3]
    cap_ok=FF['card'] and 'capacity, not ordering, was the limit' in FF['sum'] and all('No fast capacity left' in r[5] for r in FF['rows']) and sum(FF['lost'])>1
    none_ok=(not RI['card']) and max(RI['lost'])<0.5
    report('Board room: "Why you fell short" lists exactly the months with lost sales, the demand, what arrived and the fast capacity left unordered (all equal to an independent calculation), says the fast capacity was free and what those bikes would have cost in premiums, says capacity was the limit when the fast suppliers were full, and does not appear in a year without lost sales',rowsA_ok and verdict_ok and sum_ok and cap_ok and none_ok,f"free-capacity year: card {A['card']}, rows {len(A['rows'])}, rows ok {rowsA_ok}, verdicts {verdict_ok}, summary {sum_ok} ({A['sum'][:90]!r}); full-fast-suppliers year: {cap_ok}; no-shortage year: {none_ok}")
    # ---------------------------------------------------------------- 5. Director Track: take-or-pay
    def top_state(plan,contract=None):
        pg=fresh(b);begin(pg,track='director',plan=plan)
        if contract is not None:pg.evaluate("(c)=>{const G=window.__vc.G();G.act.contract[0]=c;window.__vc.render()}",contract);pg.wait_for_timeout(250)
        o=pg.evaluate("""()=>{const G=window.__vc.G(),out={};[0,1].forEach(i=>{out[i]=CON.top.tiers.map((T,k)=>{const t=topTerms(i,k);return {acq:t.acq,min:t.min}})});
          const made=[0,1].map(i=>{let s=0;for(let t=0;t<12;t++)s+=(G.prod[i].C[t]||0)+(G.prod[i].T[t]||0);return s});
          const rows=[...document.querySelectorAll('#topCard .tprow')].map(r=>({txt:r.textContent.replace(/\\s+/g,' ').trim(),mine:r.classList.contains('mine'),bar:(r.querySelector('.tpbar')||{getAttribute:()=>''}).getAttribute('aria-label')}));
          const heads=[...document.querySelectorAll('#topCard h4')].map(h=>h.textContent),paras=[...document.querySelectorAll('#topCard p.tag2')].map(p=>p.textContent),one=G.act.contract[0]?contractCosts(G.prod,G.act,null,0):null;
          return {t:out,made,rows,heads,paras,one,m:[M$(one?one.rebate:0),M$(one?one.short:0)],card:!!document.querySelector('#topCard')}}""")
        pg.close();return o
    Tq=top_state('q165');Tm=top_state('q220');Tr=top_state('q270')
    def status(o,i,k):
        r=o['rows'][i*3+k]['txt'];t=o['t'][str(i)][k];made=o['made'][i]
        if made>=t['acq']-1e-9:return 'reached' if ('Rebate earned' in r or 'Would earn the rebate' in r) else 'WRONG:'+r
        if made>=t['min']-1e-9:return 'between' if 'short of the' in r and 'Above the minimum take' in r else 'WRONG:'+r
        return 'under' if 'under the minimum take' in r and 'pay for them anyway' in r else 'WRONG:'+r
    st={'q165':[status(Tq,0,k) for k in range(3)],'q220':[status(Tm,0,k) for k in range(3)],'q270':[status(Tr,0,k) for k in range(3)]}
    want={'q165':['under','under','under'],'q220':['between','under','under'],'q270':['reached','between','under']}
    nums_ok=all(f"{round(Tq['t']['0'][k]['min'])}k" in Tq['rows'][k]['txt'] or f"{int(Tq['t']['0'][k]['min']+0.5)}k" in Tq['rows'][k]['txt'] for k in range(3)) and Tq['card'] and len(Tq['rows'])==6 and Tq['heads'][0].startswith('Qingdao Bulk: 70k a month for 5 months = 350k season capacity')
    Tc=top_state('q165',{'type':'top','tier':0});Tz=top_state('q270',{'type':'top','tier':0})
    set_ok=Tc['rows'][0]['mine'] and not Tc['rows'][1]['mine'] and f"costs a shortfall charge of {Tc['m'][1]}" in ' '.join(Tc['paras']) and Tc['one']['short']>0 and f"earns a rebate of {Tz['m'][0]}" in ' '.join(Tz['paras']) and Tz['one']['rebate']>0
    # Planner level and Director only
    pg=fresh(b);begin(pg,track='analyst',plan='q165');an=pg.evaluate("()=>!!document.querySelector('#topCard')");pg.close()
    word_ok=('if you signed this tier' in Tq['rows'][0]['txt'] and 'if you signed this tier' not in Tc['rows'][0]['txt'] and 'you pay for them anyway.' in Tc['rows'][0]['txt'] and 'Would earn the rebate' in Tr['rows'][0]['txt'] and 'Rebate earned' in Tz['rows'][0]['txt'])
    report('Director Track, Planner level: the take-or-pay card shows each tier\'s contract quantity and minimum take as the engine computes them, reads correctly in all three states (under the minimum take, above it but short of the rebate, rebate earned), speaks of a chosen contract as fact and of the other tiers as "if you signed", highlights a chosen contract with the engine\'s own rebate or shortfall charge, and never appears on the Analyst Track',st==want and nums_ok and set_ok and word_ok and not an,f"states {st}; numbers {nums_ok}; chosen contract {set_ok}; analyst track card {an}")
    # ---------------------------------------------------------------- 6. layout
    lay=[]
    LAYJS=r"""()=>{const de=document.documentElement,vw=de.clientWidth,res={over:de.scrollWidth-vw,bad:[]};
      document.querySelectorAll('.ut,#utSum,#implCard,#shortCard,#topCard,.tprow,.tpbar').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>vw+1||r.left<-1||(e.scrollWidth>e.clientWidth+1&&!e.closest('.scroll'))))res.bad.push((e.id||e.className)+' '+Math.round(r.left)+'-'+Math.round(r.right)+' of '+vw)});return res}"""
    for scheme in ('light','dark'):
        for big in (False,True):
            for w in (1280,900,560,390,320):
                q=fresh(b,w,scheme,big);begin(q,track='director',plan='q220');q.evaluate("()=>{const G=window.__vc.G();G.act.contract[0]={type:'top',tier:1};window.__vc.render()}");q.wait_for_timeout(200);r1=q.evaluate(LAYJS)
                q.close()
                q=fresh(b,w,scheme,big);q.evaluate("""()=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'ppl1',track:'analyst',fire:false});vc.G().opts=[11];vc.render();updDesign()}""");q.wait_for_timeout(250);r2=q.evaluate(LAYJS);q.close()
                q=fresh(b,w,scheme,big);begin(q);q.evaluate(FINISH);q.wait_for_timeout(300);r3=q.evaluate(LAYJS);q.close()
                for nm,r in (('production+director',r1),('design',r2),('board',r3)):
                    if r['over']>1 or r['bad']:lay.append((f"{scheme}{' big' if big else ''} {w}px",nm,r['over'],r['bad'][:2]))
    report('layout: the supplier cards with their strips, the Design room card, the Board room card and the take-or-pay card have nothing past the edge at 1280, 900, 560, 390 and 320 px wide, in light and dark, at normal text and at the largest text with extra spacing',not lay,f"20 combinations by 3 screens; problems ({len(lay)}): {lay[:4]}")
    # ---------------------------------------------------------------- 7. accessibility
    pg=fresh(b);begin(pg,track='director',plan='q220');pg.evaluate("()=>{window.__vc.render()}");a1=pg.evaluate("""()=>({strips:[...document.querySelectorAll('.ut9')].map(e=>({role:e.getAttribute('role'),n:(e.getAttribute('aria-label').match(/\\d+%/g)||[]).length,hidden:e.closest('.ut').hidden})),bars:[...document.querySelectorAll('#topCard .tpbar')].every(e=>e.getAttribute('role')==='img'&&/season capacity/.test(e.getAttribute('aria-label')))})""");pg.close()
    pg=fresh(b);begin(pg);pg.evaluate(FINISH);pg.wait_for_timeout(300);a2=pg.evaluate("""()=>{const t=document.querySelector('#shortCard table');return {cap:!!t.querySelector('caption'),th:[...t.querySelectorAll('thead th')].every(h=>h.getAttribute('scope')==='col')}}""")
    pg.close();pg=fresh(b);pg.evaluate("""()=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'ppl1',track:'analyst',fire:false});vc.G().opts=[11];vc.render();updDesign()}""");pg.wait_for_timeout(250)
    a3=pg.evaluate("()=>{const s=document.querySelector('#implCard svg');return s.getAttribute('role')==='img'&&/open capacity/.test(s.getAttribute('aria-label'))}");pg.close()
    report('accessibility: every capacity strip is an image with a text alternative that names all twelve months, the take-or-pay bars and the Design room bar have text alternatives, the Board room table has a caption and scoped column headings, and every view states its numbers in words, so nothing depends on colour',all(s['role']=='img' and s['n']==12 for s in a1['strips'] if not s['hidden']) and a1['bars'] and a2['cap'] and a2['th'] and a3,f"strips {[ (s['role'],s['n']) for s in a1['strips']]}; bars {a1['bars']}; table {a2}; design bar {a3}")
    # ---------------------------------------------------------------- 8. display only: the same plan gives the same year at every help level
    outs=[]
    for lvl in (0,1,2):
        pg=fresh(b);begin(pg,help=lvl);pg.evaluate(FINISH);pg.wait_for_timeout(200)
        outs.append(pg.evaluate("()=>{const R=window.__vc.G().results[0];return JSON.stringify({profit:R.profit,fill:R.fill,sold:R.sold,dem:R.dem,left:R.left,lost:R.lostMonth,stars:R.stars,perfect:R.perfect,hold:R.hold,prem:R.prem})}"));pg.close()
    pg=fresh(b);begin(pg);before=pg.evaluate("()=>JSON.stringify(window.__vc.G().prod)+JSON.stringify(window.__vc.G().inv)+window.__vc.G().m");pg.evaluate("()=>{utilRenderP();implRender();}");after=pg.evaluate("()=>JSON.stringify(window.__vc.G().prod)+JSON.stringify(window.__vc.G().inv)+window.__vc.G().m");pg.close()
    report('display only: the same plan produces exactly the same year at the Off, Coach and Planner levels (profit, fill rate, sales, leftovers, lost sales by month, ratings), and drawing the views changes nothing in the game\'s state',outs[0]==outs[1]==outs[2] and before==after,f"profits {[json.loads(o)['profit'] for o in outs]}; state unchanged by drawing: {before==after}")
    report('no page errors',not errs,str(errs[:2]))
    b.close()
finish()
