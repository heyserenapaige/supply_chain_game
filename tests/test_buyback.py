#!/usr/bin/env python3
"""Checks for the buyback contract (Package C, R32, chunk C3a): an opt-in start-screen setting with a difficulty slider, Director Track only, off by default (js/10b-buyback.js).

(1) The terms the game offers are right, checked against an independent numerical model (tests/chain_model.py, no closed forms): at the offered price and buyback price the retailer's own best order equals the chain's
best order, and the supplier's expected profit equals what it earns on a plain price plus exactly its chosen share of the extra profit, for both suppliers, both bikes and shares of 50, 75 and 90 percent.
(2) The setting changes only what it should: with it off, or on the Analyst Track, the game is unchanged; with it on and nothing returned the year's profit falls by exactly the price rise times what each supplier sold you.
(3) Returns: capped by what the contract suppliers sold you and by what is left; paid best price first; refused before the stop, after it is confirmed, and without a buyback; the profit gain equals the independent
calculation (returns revenue, plus the dump revenue of the bikes that no longer need dumping, plus the holding cost they no longer carry).   (4) The year reconciles: the replay equals the profit, the profit identity holds,
the Worth card agrees with the Board room with returns, with a closeout, and with both; the Board's verdict on a single contract equals the profit with it less the profit of the same game without the setting.
(5) The supplier's-side panel counts the buyback's money exactly.   (6) Codes: the setting and its share survive challenge and result codes, and older codes still read.
(7) The screens: the start-screen setting and slider with their words; the Contracts card offers the buyback only with the setting on and shows the terms; the stop screen has a return control with a plain statement of what a return is worth,
which fits from 320 to 1280 px in light and dark.   (8) The module never stores anything.   (9) No page errors.
Run:  python3 tests/test_buyback.py   (needs Python 3 and Playwright; about four minutes)"""
import os,sys,re,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
from chain_model import esales,best_q
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAMEPATH,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_buyback_test.html')
open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={worthCalc,doCloseout,tbMake,tbTerms,tbCap,tbMax,tbReturn,doReturn,tbApplyReturns,tbOn,tbBand,replayDetail,boardDecisions,supBoardCalc,clearUnit,clearRev,costOf,challengeCode,decodeChallenge,resultCode,parseResultCode,flagStr,SUPS,OFF,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
PLAN=[[0,0,4,46,24],[1,0,6,30,15]]
PLAY=r"""({tb,share,ret,only0,disc,track,seed,plan,stopAt})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed,track,fire:false,tb,tbShare:share});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 plan.forEach(a=>vc.applySchedule(...a));const out={refusedEarly:null};
 if(tb&&G.act){G.act.contract[0]=vc.tbMake(0);if(!only0)G.act.contract[1]=vc.tbMake(1);out.contract=JSON.parse(JSON.stringify(G.act.contract));}
 let n=0;out.refusedEarly=(tb&&G.act)?vc.doReturn('C',5).ok:null;
 while(vc.G().m<12&&n++<40){const g=vc.G();if(g.m===9&&!out.done){out.done=1;out.inv9={C:g.inv.C,T:g.inv.T};out.cap={C:tb&&G.act?vc.tbCap('C'):0,T:tb&&G.act?vc.tbCap('T'):0};out.recS=JSON.parse(JSON.stringify(g.acc.recS||{}));
    const lo=g.lo||(g.lo={C:null,T:null,ok:false});if(disc){vc.doCloseout('C',disc);vc.doCloseout('T',disc);}
    if(tb&&G.act&&ret){out.want=[vc.doReturn('C',ret[0]),vc.doReturn('T',ret[1])];vc.tbApplyReturns();out.afterApply=vc.doReturn('C',1).ok;vc.tbApplyReturns();}
    lo.ok=true;lo.q0={C:g.inv.C,T:g.inv.T};if(tb&&G.act)out.lateRefused=!vc.doReturn('C',1).ok;}
  vc.stepMonth();}
 vc.closeYear();const R=vc.G().results[vc.G().y],rd=vc.replayDetail(vc.G().prod,vc.G().act),W=vc.worthCalc(R);
 out.profit=R.profit;out.replay=rd.profit;out.okAll=W.ok.all;out.left=R.left;out.ret=R.ret?JSON.parse(JSON.stringify(R.ret)):null;out.closeout=R.closeout?JSON.parse(JSON.stringify(R.closeout)):null;
 out.dec=G.act?vc.boardDecisions(R).filter(d=>d.kind==='contract').map(d=>({i:d.i,ctype:d.ctype,v:d.v})):[];
 out.ident=R.perfect-R.lostMargin-R.over-R.hold-R.prem-R.setup-R.fees-R.research-(R.promo||0)-(R.hedge||0)-(R.contr||0)+(R.upl||0);
 out.sup=(G.act&&tb)?vc.supBoardCalc(R).cons.map(x=>({i:x.d.i,ctype:x.d.ctype,you:x.you,sup:x.sup,chain:x.chain})):null;
 out.clr={C:vc.clearUnit('C',G.D),T:vc.clearUnit('T',G.D)};out.hold={C:G.D.C.h,T:G.D.T.h};out.months=vc.OFF.months;
 out.clearRev=(k,q)=>0;return JSON.parse(JSON.stringify(out))}"""
TERMS=r"""({share})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'bb-terms',track:'director',fire:false,tb:true,tbShare:share});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 const out=[];[0,1].forEach(i=>['C','T'].forEach(k=>{const D=G.D[k],t=vc.tbTerms(i,k,share/100);out.push({i,k,P:D.P,w:vc.costOf(k,i),s:vc.clearUnit(k,G.D),mu:D.mu*6,cv:D.cv,t:t&&{w:t.w,dw:t.dw,b:t.b,E:t.E}})}));return out}"""
def sold(q,mu,sg):
    S=esales(q,mu,sg);return S,q-S
def numeric_check(x,share):
    P,w,s,mu,cv=x['P'],x['w'],x['s'],x['mu'],x['cv'];cs=0.8*w;sg=cv*mu;t=x['t']
    chain=lambda q:(lambda S,I:P*S+s*I-cs*q)(*sold(q,mu,sg));qc=best_q(chain,mu,sg)
    retw=lambda q:(lambda S,I:P*S+s*I-w*q)(*sold(q,mu,sg));qw=best_q(retw,mu,sg);S,I=sold(qw,mu,sg);you0=retw(qw);sup0=(w-cs)*qw;E=chain(qc)-you0-sup0
    retb=lambda q:(lambda S,I:P*S+t['b']*I-t['w']*q)(*sold(q,mu,sg));qb=best_q(retb,mu,sg);Sb,Ib=sold(qb,mu,sg);sup=(t['w']-cs)*qb-(t['b']-s)*Ib
    return {'coordinated':abs(qb-qc)<0.6,'split':abs(sup-(sup0+share/100*E))<=0.004*E+3,'E':abs(E-t['E'])<=0.01*E+2,'rise':t['dw']>0 and s<t['b']<t['w'],'q':(round(qb,1),round(qc,1)),'sup':round(sup,1),'target':round(sup0+share/100*E,1)}
with sync_playwright() as p:
    b=p.chromium.launch()
    def newpage(w=1100,scheme='light',init=None):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme)
        if init:c.add_init_script(init)
        pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(350);return c,pg
    c,pg=newpage()
    # ---- 1. the terms against an independent numerical model
    bad=[];cases=0;monotone=True;supByShare={}
    for share in (50,75,90):
        for x in pg.evaluate(TERMS,{'share':share}):
            cases+=1
            if not x['t']:bad.append((share,x['i'],x['k'],'no terms'));continue
            r=numeric_check(x,share)
            if not(r['coordinated'] and r['split'] and r['E'] and r['rise']):bad.append((share,x['i'],x['k'],r))
            supByShare.setdefault((x['i'],x['k']),[]).append(r['sup'])
    monotone=all(v[0]<v[1]<v[2] for v in supByShare.values())
    report('the terms the game offers are right at 50, 75 and 90 percent for both suppliers and both bikes: the retailer\'s own best order equals the chain\'s best, the supplier earns exactly its plain-price profit plus its chosen share of the extra, the extra profit it reports is right, and the buyback price lies between the leftover value and the new price',not bad and cases==12,bad[:1] or f'{cases} cases')
    report('a higher share leaves the supplier more profit, at every supplier and bike',monotone,{k:v for k,v in list(supByShare.items())[:2]})
    # ---- 2. unchanged unless the setting is on; analyst unaffected; the price rise
    base=dict(tb=False,share=50,ret=None,only0=False,disc=None,track='director',seed='bb-1',plan=PLAN)
    off=pg.evaluate(PLAY,base);on0=pg.evaluate(PLAY,dict(base,tb=True))
    an_off=pg.evaluate(PLAY,dict(base,track='analyst'));an_on=pg.evaluate(PLAY,dict(base,track='analyst',tb=True,share=75))
    rise=sum(on0['contract'][i]['t'][k]['dw']*on0['recS'].get(f'{i}{k}',0) for i in (0,1) for k in 'CT')
    report('with the setting off, or asked for on the Analyst Track, the year is unchanged; with it on and nothing returned the profit falls by exactly the price rise times what each supplier sold you',
      off['refusedEarly'] is None and abs(an_on['profit']-an_off['profit'])<1e-9 and abs((off['profit']-on0['profit'])-rise)<1e-6 and rise>1000,{'rise':round(rise,2),'diff':round(off['profit']-on0['profit'],2)})
    # ---- 3. returns
    ret=pg.evaluate(PLAY,dict(base,tb=True,ret=[20,8]));big=pg.evaluate(PLAY,dict(base,tb=True,ret=[9999,9999]));one=pg.evaluate(PLAY,dict(base,tb=True,ret=[20,8],only0=True))
    t=ret['contract']
    def alloc(k,r,rs,contract,sups):
        L=sorted([(contract[i]['t'][k]['b'],rs.get(f'{i}{k}',0),i) for i in sups],reverse=True);q=rev=0.0;left=r
        for bb,cap,i in L:
            tk=min(left,cap)
            if tk>1e-9:left-=tk;q+=tk;rev+=tk*bb
        return q,rev
    exp={k:alloc(k,r,ret['recS'],ret['contract'],(0,1)) for k,r in (('C',20),('T',8))}
    got={k:(ret['ret'][k]['q'],ret['ret'][k]['rev']) for k in ('C','T')}
    allx={k:alloc(k,ret['inv9'][k],big['recS'],big['contract'],(0,1)) for k in 'CT'}
    capok=all(abs(big['ret'][k]['q']-min(big['inv9'][k],big['cap'][k]))<1e-9 for k in 'CT') and ret['refusedEarly'] is False and ret['afterApply'] is False and ret['lateRefused'] is True
    report('returns go to the supplier paying most first, capped by what the contract suppliers sold you and by what is left, and are paid at the contract price; they are refused before the stop, after it is confirmed, and when asked twice',
      all(abs(got[k][0]-exp[k][0])<1e-9 and abs(got[k][1]-exp[k][1])<1e-6 for k in 'CT') and all(abs(big['ret'][k]['rev']-allx[k][1])<1e-6 for k in 'CT') and capok,{'got':got,'expected':exp,'cap':big['cap'],'inv':big['inv9']})
    # the gain from returning, independent: revenue + dump revenue of the bikes no longer dumped + the holding they no longer carry
    clr=lambda k,q: None
    gain=ret['profit']-on0['profit'];GAIN=r"""({k,X,r})=>window.__vc.clearRev(k,X)-window.__vc.clearRev(k,X-r)"""
    dump=sum(pg.evaluate("([k,X,r])=>{const vc=window.__vc,G=vc.G();return vc.clearRev(k,X,G.D)-vc.clearRev(k,X-r,G.D)}",[k,ret['inv9'][k],got[k][0]]) for k in 'CT')
    hold=sum(on0['hold'][k]*got[k][0]*on0['months'] for k in 'CT')
    report('the profit gain from returning equals the independent calculation: what the returned bikes bring, less what dumping them would have brought, plus the holding cost they no longer carry',abs(gain-(got['C'][1]+got['T'][1]-dump+hold))<1e-6,{'gain':round(gain,2),'expected':round(got['C'][1]+got['T'][1]-dump+hold,2)})
    # ---- 4. reconciliation
    cl=pg.evaluate(PLAY,dict(base,tb=True,ret=[20,8],disc=0.3));cl2=pg.evaluate(PLAY,dict(base,tb=True,ret=[60,30],disc=0.4));cl3=pg.evaluate(PLAY,dict(base,tb=True,disc=0.5))
    allgames=[on0,ret,big,one,cl,cl2,cl3]
    ok_ident=all(abs(g['profit']-g['ident'])<1e-6 for g in allgames);ok_worth=all(g['okAll'] for g in allgames);ok_replay=all(abs(g['profit']-g['replay'])<1e-6 for g in (on0,ret,big,one))
    clq=all(abs((g['closeout'][k]['q'])-(g['inv9'][k]-(g['ret'][k]['q'] if g['ret'] and k in g['ret'] else 0)))<1e-6 for g in (cl,cl2) for k in 'CT' if g['closeout'] and k in g['closeout'])
    report('the year reconciles in every case (the buyback alone, partial and full returns, one contract, and returns together with a closeout): the profit identity holds, the replay equals the profit, the Worth card agrees with the Board room, and a closeout applies to the bikes left after the returns',ok_ident and ok_worth and ok_replay and clq,{'ident':ok_ident,'worth':ok_worth,'replay':ok_replay,'closeout':clq})
    ver=[d for d in one['dec'] if d['i']==0][0]['v']
    report('the Board\'s verdict on a single buyback contract equals the profit with it less the profit of the same game without the setting',abs(ver-(one['profit']-off['profit']))<1e-6,{'verdict':round(ver,2),'difference':round(one['profit']-off['profit'],2)})
    # ---- 5. the supplier's side
    def supmoney(g,i):
        m=0.0
        for k in 'CT':
            m+=g['contract'][i]['t'][k]['dw']*g['recS'].get(f'{i}{k}',0)
            y=((g['ret'] or {}).get(k) or {}).get('by',{}).get(str(i))
            if y:m-=y['rev']-y['q']*g['clr'][k]
        return m
    sp=[x for x in one['sup'] if x['i']==0][0]
    report('the supplier\'s-side panel counts the buyback exactly: its profit effect is the price rise it receives less what it pays for the bikes returned, net of the value it recovers on them; and the chain effect is your verdict plus the supplier\'s',abs(sp['sup']-supmoney(one,0))<1e-6 and abs(sp['chain']-(sp['you']+sp['sup']))<1e-9 and abs(sp['you']-ver)<1e-9,{'sup':round(sp['sup'],2),'expected':round(supmoney(one,0),2)})
    # ---- 6. codes
    cod=pg.evaluate("""()=>{const vc=window.__vc,a=vc.challengeCode('director','bbw',true,true,2,false,false,true,75),o=vc.challengeCode('director','bbw',true,true,2,true,true),d=vc.decodeChallenge(a),d0=vc.decodeChallenge(o);
      const s={track:'director',world:'bbw',events:true,fire:true,help:2,queue:false,batch:false,tb:true,tbShare:90,years:4,profit:123456,capture:0.61,stars:3.4,tier:2};let rc=null,pr=null;try{rc=vc.resultCode(s,'Sam');pr=vc.parseResultCode(rc);}catch(e){rc='ERR '+e.message}
      return {a,o,d,d0,flag:vc.flagStr(true,true,2,true,true,true,90),flag0:vc.flagStr(true,true,2,false,false,false,50),rc,pr:pr&&{ok:pr.ok,tb:pr.tb,tbShare:pr.tbShare,checkOk:pr.checkOk,queue:pr.queue,batch:pr.batch}}}""")
    report('the setting and its share survive challenge and result codes (T and the share after the other flags), older codes without it still read as off, and the result code\'s check still passes',
      cod['d']['ok'] and cod['d']['tb'] is True and cod['d']['tbShare']==75 and cod['d0']['ok'] and not cod['d0']['tb'] and cod['d0']['queue'] and cod['d0']['batch'] and cod['flag']=='E1F1H2Q1B1T90' and cod['flag0']=='E1F1H2' and cod['pr'] and cod['pr']['ok'] and cod['pr']['tb'] and cod['pr']['tbShare']==90 and cod['pr']['checkOk'],cod)
    c.close()
    # ---- 7. the screens
    c,pg=newpage();pg.evaluate("()=>selectTab('play')");pg.wait_for_timeout(300)
    st=pg.evaluate("""()=>{const cb=document.getElementById('cfgTb'),sl=document.getElementById('cfgTbShare'),o=document.getElementById('cfgTbShareO');const read=v=>{sl.value=v;sl.dispatchEvent(new Event('input',{bubbles:true}));return o.textContent};
      return {box:!!cb&&!cb.checked,range:[sl.min,sl.max,sl.step,sl.value],labelFor:!!document.querySelector('label[for=cfgTbShare]'),words:[50,55,60,75,90].map(read)}}""")
    report('the start screen has the setting (off by default) and a slider from 50 to 90 in steps of 5, labelled, with words that follow it: an even split at 50, even to 55, firm to 65, tough to 80, harsh to 90',
      st['box'] and st['range']==['50','90','5','50'] and st['labelFor'] and st['words']==['50% (an even split)','55% (even)','60% (firm)','75% (tough)','90% (harsh)'],st)
    pg.evaluate("()=>{document.querySelector('input[name=track][value=director]').click();document.getElementById('cfgTb').click();const sl=document.getElementById('cfgTbShare');sl.value=75;sl.dispatchEvent(new Event('input',{bubbles:true}))}")
    pg.click('#begin');pg.wait_for_timeout(500)
    cfg=pg.evaluate("()=>({tb:window.__vc.G().cfg.tb,share:window.__vc.G().cfg.tbShare,track:window.__vc.G().cfg.track})")
    c.close()
    c,pg=newpage();pg.evaluate("()=>selectTab('play')");pg.evaluate("()=>{document.querySelector('input[name=track][value=analyst]').click();document.getElementById('cfgTb').click()}");pg.click('#begin');pg.wait_for_timeout(400)
    cfg2=pg.evaluate("()=>({tb:window.__vc.G().cfg.tb,track:window.__vc.G().cfg.track})");c.close()
    report('beginning a Director game with the setting on keeps it and the slider\'s value; asking for it on the Analyst Track is ignored',cfg['tb'] is True and cfg['share']==75 and cfg['track']=='director' and not cfg2['tb'],{'director':cfg,'analyst':cfg2})
    # the Contracts card and the stop screen
    def reach(pg,tbflag,share=50):
        pg.evaluate("""({tb,share})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'bb-ui',track:'director',fire:false,tb,tbShare:share});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();vc.render()}""",{'tb':tbflag,'share':share});pg.wait_for_timeout(400)
    c,pg=newpage();reach(pg,False);opts_off=pg.evaluate("()=>[...document.querySelectorAll('#ct0 option')].map(o=>o.value)")
    reach(pg,True,75);opts_on=pg.evaluate("()=>[...document.querySelectorAll('#ct0 option')].map(o=>o.value)")
    pg.select_option('#ct0','b');pg.wait_for_timeout(300)
    line=pg.evaluate("()=>({sel:document.getElementById('ct0').value,text:(document.querySelector('#contracts').textContent||''),con:JSON.stringify(window.__vc.G().act.contract[0])})")
    terms=pg.evaluate("()=>window.__vc.tbTerms(0,'C',0.75)")
    report('the Contracts card offers the buyback only with the setting on; choosing it signs the terms the game worked out, and the card says what they are, who keeps what and that they are fixed',
      'b' not in opts_off and 'b' in opts_on and line['sel']=='b' and '"type":"bb"' in line['con'] and 'tough' in line['text'] and 'unsold bikes taken back at' in line['text'] and f"{terms['b']:.2f}" in line['text'].replace(',','') and 'fixed for the season' in line['text'],{'off':opts_off,'on':opts_on})
    # stop screen: play to the stop, then render
    pg.evaluate("""()=>{const vc=window.__vc,G=vc.G();[[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>vc.applySchedule(...a));G.act.contract[0]=vc.tbMake(0);G.act.contract[1]=vc.tbMake(1);let n=0;while(vc.G().m<9&&n++<40)vc.stepMonth();vc.render()}""");pg.wait_for_timeout(500)
    sc=pg.evaluate("""()=>({card:!!document.querySelector('#endCard .endcard'),ctl:['C','T'].map(k=>{const e=document.getElementById('er'+k);return e?[e.max,e.value,(document.getElementById('erv'+k)||{}).textContent]:null}),cap:['C','T'].map(k=>window.__vc.tbMax(k))})""")
    pg.evaluate("()=>{const e=document.getElementById('erC');e.value=30;e.dispatchEvent(new Event('input',{bubbles:true}))}");pg.wait_for_timeout(200)
    txt=pg.evaluate("()=>document.getElementById('ervC').textContent");want=pg.evaluate("()=>window.__vc.G().lo.want")
    pg.click('#endOk');pg.wait_for_timeout(400)
    after=pg.evaluate("()=>({ret:window.__vc.G().act.ret&&window.__vc.G().act.ret.C&&window.__vc.G().act.ret.C.q,card:(document.getElementById('endCard')||{}).textContent})")
    report('the stop screen has a return control for each bike with its limit (what the contract suppliers sold you), says in words what returning is worth against not returning, takes the amount, and confirming sends the bikes back and lists them',
      sc['card'] and all(x for x in sc['ctl']) and all(abs(float(sc['ctl'][j][0])-sc['cap'][j])<1e-6 for j in (0,1)) and 'Returning 30.0k brings' in txt and 'than returning none' in txt and abs(want['C']-30)<1e-9 and abs((after['ret'] or 0)-30)<1e-6 and 'returned to' in after['card'],{'ctl':sc['ctl'],'text':txt[:120],'ret':after['ret']})
    c.close()
    # fit and contrast of the stop screen with the control
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return 'rgb(255,255,255)'};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const r=document.getElementById('endCard');let worst=21,small=99,bad=[],over=[];
      r.querySelectorAll('p,label,b,h3,span,option,input').forEach(e=>{if(!e.offsetParent)return;if(e.tagName!=='INPUT'&&![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e),r1=ratio(cs.color,bg(e));worst=Math.min(worst,r1);small=Math.min(small,parseFloat(cs.fontSize));if(r1<4.5)bad.push(e.textContent.trim().slice(0,30)+' '+r1.toFixed(2))});
      if(r.getBoundingClientRect().right>innerWidth+1||[...r.querySelectorAll('input,select,p,label')].some(e=>e.getBoundingClientRect().right>innerWidth+1))over.push('past the screen');
      return {worst:+worst.toFixed(2),small,bad,over,page:document.documentElement.scrollWidth>innerWidth+1,has:!!document.getElementById('erC')}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,390,768,1280):
            c,q=newpage(w,scheme);reach(q,True,50)
            q.evaluate("""()=>{const vc=window.__vc,G=vc.G();[[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>vc.applySchedule(...a));G.act.contract[0]=vc.tbMake(0);G.act.contract[1]=vc.tbMake(1);let n=0;while(vc.G().m<9&&n++<40)vc.stepMonth();vc.render()}""");q.wait_for_timeout(300)
            q.evaluate("()=>{const e=document.getElementById('erC');e.value=30;e.dispatchEvent(new Event('input',{bubbles:true}))}");r=q.evaluate(CHK)
            if not r['has'] or r['bad'] or r['over'] or r['page'] or r['small']<11.9 or r['worst']<4.5:fit.append((scheme,w,r))
            c.close()
    report('the stop screen with the return control fits from 320 to 1280 px, light and dark: nothing runs past its box, text is 12 px or more and contrast is 4.5:1 or better',not fit,fit[:1])
    b.close()
js=open(os.path.join(SRC,'js','10b-buyback.js'),encoding='utf-8').read();code=re.sub(r'/\*.*?\*/','',js,flags=re.S);code=re.sub(r'//[^\n]*','',code)
st_=re.findall(r'localStorage|sessionStorage|store\.set|saveGame',code)
report('the module never stores anything itself (the game saves its state as it always does)',not st_,st_[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
