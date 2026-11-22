"""dev.html, the development page that loads every piece from its own file: it loads cleanly, loads every piece once and in order, shows the same screens and plays the same games as the built game,
shows an edited piece on a plain refresh with no rebuild, names the piece in error traces, and is flagged by build.py --check when it is out of date."""
import json,os,shutil,subprocess,sys,tempfile
from playwright.sync_api import sync_playwright
from common import *
DEV='file://'+os.path.join(SRC,'dev.html')
man=json.load(open(os.path.join(SRC,'manifest.json')))['pieces'];assets=[p for p in man if p.split('/')[0] in('css','js')]
PLAY="""({seed,track})=>{const vc=window.__vc;vc.newGame({events:true,help:0,seed,track,fire:false});const out=[];
 for(let y=0;y<2;y++){const G=vc.G();G.opts=[[0,2],[1,3]][y];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C*0.9,T:G.cons.T*0.9};document.getElementById('lockF').click();
  vc.applySchedule(0,0,3,40,16);vc.applySchedule(1,1,6,24,10);
  while(vc.G().m<12){const pd=vc.pendingDecision();if(pd)vc.chooseEvent(vc.eventOptions(pd.type)[0].opt);if(track==='director'&&vc.G().act&&vc.G().m===4)vc.doExpedite(0,'T',1,3);vc.stepMonth();}
  vc.closeYear();const R=vc.G().results[y];out.push([R.profit,R.perfect,R.lostMargin,R.over,R.hold,R.prem,R.fill,R.leftTot,R.stars.join(''),JSON.stringify(vc.G().hist.map(h=>[h.rec,h.sold,h.inv,h.dem,h.lost]))]);
  if(y<1){vc.G().phase='board';vc.G().y++;vc.startYear();vc.render();}}
 return JSON.stringify(out)}"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900});errs=[];bad=[]
    pg.on('pageerror',lambda e:errs.append(str(e)[:150]));pg.on('console',lambda m:errs.append(m.text[:150]) if m.type=='error' else None)
    pg.on('requestfailed',lambda r:bad.append(r.url[-60:]));pg.on('response',lambda r:bad.append(r.url[-60:]) if r.status>=400 else None)
    seen=[];pg.on('request',lambda r:seen.append(r.url) if r.url.startswith('file:') and r.url.split('/')[-2] in ('css','js') else None)
    pg.goto(DEV);pg.wait_for_timeout(900)
    report('dev.html loads with no errors and no missing files',not errs and not bad,str((errs+bad)[:2]))
    order=['/'.join(u.split('/')[-2:]) for u in seen]
    report(f'it loads all {len(assets)} style and script pieces from their own files, each once, in exactly the manifest\'s order',order==assets,f'{len(order)} loaded' if order==assets else str([x for x in assets if x not in order][:3]))
    tabs=pg.evaluate("[...document.querySelectorAll('[role=tab]')].map(t=>t.textContent.trim())")
    report('the page title says [dev], so it cannot be mistaken for the game, and the start screen has the same tabs',pg.title().startswith('[dev] ') and tabs[:3]==['Story','Guide','Play'],pg.title()[:40])
    # same screens as the built game
    q=b.new_page(viewport={'width':1280,'height':900});q.goto(PREVIEW);q.wait_for_timeout(800)
    same=[]
    for t in ('story','guide','play','changes','trophies','compare'):
        a=[];
        for page in (pg,q):
            page.click('#tab-'+t);page.wait_for_timeout(150);a.append(page.evaluate("document.querySelector('.tpanel:not([hidden])').innerHTML"))
        same.append((t,a[0]==a[1]))
    report('every start-screen tab (Story, Guide, Play, Updates, Trophies, Compare) is identical, character for character, to the built game',all(s for _,s in same),str(same))
    # same game results
    res=[]
    for seed,track in (('devA1','analyst'),('devA2','analyst'),('devD1','director')):
        for page in (pg,q):page.goto(DEV if page is pg else PREVIEW);page.wait_for_timeout(500)
        r1=pg.evaluate(PLAY,{'seed':seed,'track':track});r2=q.evaluate(PLAY,{'seed':seed,'track':track});res.append((seed,r1==r2))
    report('three two-year games (two Analyst, one Director with events and an expedite) give identical results and identical month-by-month history on dev.html and on the built game',all(r for _,r in res),str(res))
    pg.goto(DEV);pg.wait_for_timeout(500)
    # the editing workflow, in a scratch copy of the whole folder
    tmp=tempfile.mkdtemp();cp=os.path.join(tmp,'src')
    shutil.copytree(SRC,cp,ignore=shutil.ignore_patterns('__pycache__','tests','.git'))
    f=os.path.join(cp,'js','17-brand-layer.js');t=open(f,encoding='utf-8').read()
    assert t.count('>Start playing</button>')==0 or True
    t2=t.replace('"Start playing"','"Begin the game"');assert t2!=t;open(f,'w',encoding='utf-8').write(t2)
    f2=os.path.join(cp,'js','09b-pooling-card.js');open(f2,'a',encoding='utf-8').write('\nwindow.__devprobe=new Error("probe").stack;\n')
    e=b.new_page();e.goto('file://'+os.path.join(cp,'dev.html'));e.wait_for_timeout(700)
    btn=e.evaluate("[...document.querySelectorAll('#tp-story .storybar button')].map(b=>b.textContent.trim())")
    built=b.new_page();built.goto('file://'+os.path.join(cp,'Gradient_Foundry_Practice_Sim.html'));built.wait_for_timeout(700)
    btn_built=built.evaluate("[...document.querySelectorAll('#tp-story .storybar button')].map(b=>b.textContent.trim())")
    report('edit a piece and refresh dev.html: the change shows at once with no rebuild, while the built game still shows the old text until it is rebuilt',btn[0]=='Begin the game' and btn_built[0]=='Start playing',f'dev {btn}, built {btn_built}')
    stack=e.evaluate("window.__devprobe||''");stack_built=built.evaluate("window.__devprobe||''")
    report('an error raised in a piece names that piece and its own line in dev.html (09b-pooling-card.js), where the built game can only name the one big file',('09b-pooling-card.js' in stack) and ('09b-pooling-card.js' not in stack_built),stack.split('\n')[1].strip()[-70:] if stack else 'no stack')
    r1=subprocess.run([sys.executable,'build.py','--check'],cwd=cp,capture_output=True,text=True)
    report('after editing pieces, build.py --check says the game page is out of date (it must be rebuilt before it is shared), while dev.html stays current because it reads the pieces',r1.returncode==1 and 'DIFFERENT' in r1.stdout and 'dev.html matches the pieces' in r1.stdout,r1.stdout.strip().replace('\n',' | ')[:200])
    r2=subprocess.run([sys.executable,'build.py'],cwd=cp,capture_output=True,text=True);r3=subprocess.run([sys.executable,'build.py','--check'],cwd=cp,capture_output=True,text=True)
    report('after python3 build.py both pages are current again, and the rebuilt game now shows the edit',r3.returncode==0 and 'Begin the game' in open(os.path.join(cp,'Gradient_Foundry_Practice_Sim.html'),encoding='utf-8').read(),r3.stdout.strip().replace('\n',' | ')[:160])
    # dev.html must be flagged when stale
    open(os.path.join(cp,'dev.html'),'ab').write(b'<!-- stale -->');r4=subprocess.run([sys.executable,'build.py','--check'],cwd=cp,capture_output=True,text=True)
    report('a stale dev.html is flagged by build.py --check, with the command that fixes it',r4.returncode==1 and 'dev.html is out of date' in r4.stdout and 'build.py --dev' in r4.stdout,r4.stdout.strip().replace('\n',' | ')[:200])
    shutil.rmtree(tmp,ignore_errors=True);b.close()
finish()
