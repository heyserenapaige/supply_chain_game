#!/usr/bin/env python3
"""The collapsible boxes of the Production room (js/28n-fold.js): every box with a heading folds down to just its heading, with a button on the heading (and a click on the heading itself), and the choice is remembered.
(1) EVERY BOX HAS ITS BUTTON: in the Production room of an Analyst game and of a Director game with the Crossover, every box that has a heading (and is not already a <details>) has one fold button, all boxes start open, the buttons carry no text of their own
    (the arrow is drawn by the stylesheet), and each is at least 44 by 44 pixels.
(2) FOLDING: folding a box hides everything but its heading and the box becomes much shorter; opening it again gives back exactly its height; the button says so (aria-expanded and its label); clicking the heading does the same as the button;
    the keyboard (Enter, Space) works; other boxes are not affected.
(3) REMEMBERED: a folded box stays folded when the room is redrawn, when the next month is played, in the next year, and when the page is reloaded and a new game started; in a fresh browser nothing is folded.
(4) THE OTHER ROOMS ARE NOT TOUCHED: the Design, Forecasting and Board rooms have no fold buttons.   (5) PHONES: with every box folded and with every box open, the page stays within the screen at 390 and 320 px.   (6) No page errors.
Run:  python3 tests/test_fold.py   (needs Python 3 and Playwright; about a minute)"""
import os,sys,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME=os.environ.get('GF_GAME') or os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_fold_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={calcDesign,flowCalc,"))
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
SETUP="""({track,hybrid,room})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'fold-1',track,fire:false,hybrid});const G0=G;G0.opts=[];G0.D=vc.calcDesign(G0.opts,G0.y);
  if(room==='design'){return 1}
  document.getElementById('lockD').click();if(room==='forecast'){return 1}
  G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();[[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>applySchedule(...a));pRefresh();return 1}"""
BOXES="""()=>[...document.querySelectorAll('#view .card')].filter(c=>c.tagName!=='DETAILS'&&c.querySelector(':scope > h3')).map(c=>{const h=c.querySelector(':scope > h3'),b=h.querySelector('button.fold'),r=c.getBoundingClientRect();
  return {key:h.textContent.trim(),hasBtn:!!b,exp:b?b.getAttribute('aria-expanded'):null,label:b?b.getAttribute('aria-label'):null,btnText:b?b.textContent:null,bw:b?b.getBoundingClientRect().width:0,bh:b?b.getBoundingClientRect().height:0,folded:c.classList.contains('folded'),height:r.height,kidsHidden:[...c.children].filter(x=>x!==h).every(x=>getComputedStyle(x).display==='none')}})"""
with sync_playwright() as p:
    b=p.chromium.launch()
    def ctx(w=1280):
        c=b.new_context(viewport={'width':w,'height':900});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto('file://'+scr);pg.wait_for_timeout(300);return c,pg
    # (1) every box has its button
    counts={}
    for label,cfg in (('an Analyst game',dict(track='analyst',hybrid=False)),('a Director game with the Crossover',dict(track='director',hybrid=True))):
        c,pg=ctx();pg.evaluate(SETUP,{**cfg,'room':'production'});pg.wait_for_timeout(300);bx=pg.evaluate(BOXES);c.close();counts[label]=len(bx)
        report(f'in {label} every box with a heading has one fold button, starts open, the button has no text of its own and is at least 44 by 44 pixels ({len(bx)} boxes)',len(bx)>=6 and all(x['hasBtn'] and x['exp']=='true' and not x['folded'] and x['btnText']=='' and x['bw']>=44 and x['bh']>=44 for x in bx),[x['key'] for x in bx if not x['hasBtn']] or [x['key'][:28] for x in bx][:6])
    # (2) folding
    c,pg=ctx();pg.evaluate(SETUP,dict(track='director',hybrid=True,room='production'));pg.wait_for_timeout(300)
    before=pg.evaluate(BOXES);key=before[3]['key'];key2=before[4]['key']
    pg.locator(f"#view .card:has(> h3:text-is({key!r})) button.fold").click();pg.wait_for_timeout(150)
    after=pg.evaluate(BOXES);a=[x for x in after if x['key']==key][0];o=[x for x in after if x['key']==key2][0];bf=[x for x in before if x['key']==key][0];bo=[x for x in before if x['key']==key2][0]
    pg.locator(f"#view .card:has(> h3:text-is({key!r})) button.fold").click();pg.wait_for_timeout(150)
    again=[x for x in pg.evaluate(BOXES) if x['key']==key][0]
    report('folding a box hides everything but its heading and makes it much shorter, the button says so, opening it gives back exactly its height, and the box beside it is not affected (%s: %.0f px, folded %.0f px)'%(key[:30],bf['height'],a['height']),a['folded'] and a['kidsHidden'] and a['exp']=='false' and a['label'].startswith('Show the box') and a['height']<70 and a['height']<bf['height']/2 and (not again['folded']) and abs(again['height']-bf['height'])<1 and again['exp']=='true' and again['label'].startswith('Hide the box') and (not o['folded']) and abs(o['height']-bo['height'])<1)
    pg.locator(f"#view .card:has(> h3:text-is({key!r})) h3").click(position={'x':8,'y':8});pg.wait_for_timeout(150)
    viaHeading=[x for x in pg.evaluate(BOXES) if x['key']==key][0]['folded']
    btn=pg.locator(f"#view .card:has(> h3:text-is({key!r})) button.fold");btn.focus();btn.press('Enter');pg.wait_for_timeout(100);k1=[x for x in pg.evaluate(BOXES) if x['key']==key][0]['folded'];btn.focus();btn.press('Space');pg.wait_for_timeout(100);k2=[x for x in pg.evaluate(BOXES) if x['key']==key][0]['folded']
    btn.focus();btn.press('Enter');pg.wait_for_timeout(100);k3=[x for x in pg.evaluate(BOXES) if x['key']==key][0]['folded']   # leave it open again for the next check
    report('clicking the heading folds the box as the button does, and the keyboard works: Enter opens the folded box, Space folds it again and Enter opens it',viaHeading and (not k1) and k2 and not k3,(viaHeading,k1,k2,k3))
    # (3) remembered: fold two boxes, redraw the room, play a month, next year, reload
    keys=[x['key'] for x in before]
    pg.evaluate("""(ks)=>{document.querySelectorAll('#view .card').forEach(c=>{const h=c.querySelector(':scope > h3');if(h&&ks.includes(h.textContent.trim())&&!c.classList.contains('folded'))h.querySelector('button.fold').click()})}""",[keys[1],keys[4]]);pg.wait_for_timeout(150)
    def folded_now():return sorted(x['key'] for x in pg.evaluate(BOXES) if x['folded'])
    f0=folded_now()
    pg.evaluate("()=>{pRefresh()}");pg.wait_for_timeout(300);f1=folded_now()
    pg.evaluate("()=>{stepMonth();render()}");pg.wait_for_timeout(300);f2=folded_now() if pg.evaluate("()=>G.phase==='production'") else None
    pg.evaluate("""()=>{let n=0;while(G.m<12&&n++<40){const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}stepMonth();}closeYear();G.phase='board';render();document.getElementById('nxt').click()}""");pg.wait_for_timeout(300)
    pg.evaluate("""()=>{const G0=G;G0.opts=[];G0.D=window.__vc.calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();[[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>applySchedule(...a));pRefresh()}""");pg.wait_for_timeout(300)
    f3=folded_now()
    pg.goto('file://'+scr);pg.wait_for_timeout(300);pg.evaluate(SETUP,dict(track='director',hybrid=True,room='production'));pg.wait_for_timeout(300);f4=folded_now()
    c.close()
    c2,pg2=ctx();pg2.evaluate(SETUP,dict(track='director',hybrid=True,room='production'));pg2.wait_for_timeout(300);fresh=[x['key'] for x in pg2.evaluate(BOXES) if x['folded']];c2.close()
    want=sorted([keys[1],keys[4]])
    report('a folded box stays folded when the room is redrawn, when the next month is played, in the next year and after the page is reloaded and a new game started; in a fresh browser nothing is folded',f0==want and f1==want and f2==want and f3==want and f4==want and fresh==[],{'folded':want,'redraw':f1==want,'month':f2==want,'next year':f3==want,'reload':f4==want,'fresh browser':fresh})
    # (4) the other rooms
    other={}
    for room in ('design','forecast'):
        c,pg=ctx();pg.evaluate(SETUP,dict(track='director',hybrid=True,room=room));pg.wait_for_timeout(300);other[room]=pg.evaluate("()=>document.querySelectorAll('#view button.fold').length");c.close()
    c,pg=ctx();pg.evaluate(SETUP,dict(track='director',hybrid=True,room='production'));pg.evaluate("""()=>{let n=0;while(G.m<12&&n++<40){const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}stepMonth();}closeYear();G.phase='board';render()}""");pg.wait_for_timeout(400);other['board']=pg.evaluate("()=>document.querySelectorAll('#view button.fold').length");c.close()
    report('the Design, Forecasting and Board rooms have no fold buttons',all(v==0 for v in other.values()),other)
    # (5) phones
    ph={}
    for w in (390,320):
        c,pg=ctx(w);pg.evaluate(SETUP,dict(track='director',hybrid=True,room='production'));pg.wait_for_timeout(300)
        ph[(w,'open')]=pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")
        pg.evaluate("()=>document.querySelectorAll('#view .card:not(.folded) > h3 > button.fold').forEach(b=>b.click())");pg.wait_for_timeout(200)
        ph[(w,'folded')]=pg.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1");c.close()
    report('with every box open and with every box folded the page stays within the screen at 390 and 320 px',all(ph.values()),{f'{k[0]}px {k[1]}':v for k,v in ph.items()})
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
