#!/usr/bin/env python3
"""The final screen's "How your title was decided" card (titleCardHTML in js/23-final-screen.js, styles .tl, .tl-row, .tl-steps, .tl-step in css/01-base-game.css), and a check on the stylesheets behind it.
(1) THE CARD IS LAID OUT AS DESIGNED: the two ratings (Board rating, Profit capture) are stacked one above the other, never side by side; each shows its five steps (Intern to Chief) as five equal pills that all fit inside the card, with no word cut off;
    on a wide screen a rating's label sits beside its steps and below 700 px it sits above them; checked at 1280, 700, 390 and 320 px, in an Analyst game and a Director game with the Crossover.
(2) NO CLASS IS GIVEN TWO LAYOUTS: no plain class name (.name) has a rule that sets display in one stylesheet and a different display in another, the mistake that made this card collapse into a row when the Crossover's traffic light reused the name .tl.
(3) No page errors.
Run:  python3 tests/test_titlecard.py   (needs Python 3 and Playwright; about half a minute)"""
import os,re,sys,tempfile,glob
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME=os.environ.get('GF_GAME') or os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAME,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_titlecard_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={calcDesign,flowCalc,"))
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
GAME_JS="""({track,hybrid})=>{const vc=window.__vc;vc.newGame({events:false,help:1,seed:'tc-1',track,fire:false,hybrid,years:1});const G0=G;G0.opts=[];G0.D=vc.calcDesign(G0.opts,G0.y);document.getElementById('lockD').click();G.fc=Object.assign({},G.cons);document.getElementById('lockF').click();
  [[0,0,4,46,24],[1,0,6,30,15]].forEach(a=>applySchedule(...a));let n=0;while(G.m<12&&n++<40){const g=G;if(g.m===9&&!(g.lo&&g.lo.ok)){const lo=g.lo||(g.lo={});lo.ok=true;lo.q0=Object.fromEntries(KEYS.map(k=>[k,g.inv[k]]));}stepMonth();}
  closeYear();G.phase='board';render();finishGame();document.querySelectorAll('#view details').forEach(d=>d.open=true);return !!document.querySelector('.tl')}"""
MEASURE="""()=>{const card=document.querySelector('.tl').closest('.card'),cr=card.getBoundingClientRect(),tl=document.querySelector('.tl'),rows=[...tl.querySelectorAll('.tl-row')].map(r=>r.getBoundingClientRect());
  const ladders=[...tl.querySelectorAll('.tl-steps')].map(l=>[...l.querySelectorAll('.tl-step')].map(s=>{const r=s.getBoundingClientRect();return {w:r.width,l:r.left,r:r.right,clip:s.scrollWidth>s.clientWidth+1,text:s.textContent}}));
  const lab=[...tl.querySelectorAll('.tl-row')].map(r=>{const a=r.querySelector('.tl-label').getBoundingClientRect(),b=r.querySelector('.tl-steps').getBoundingClientRect();return {side:b.left>=a.right-1&&Math.abs(a.top-b.top)<80,above:b.top>=a.bottom-1}});
  return {display:getComputedStyle(tl).display,rows:rows.map(r=>({t:r.top,b:r.bottom})),ladders,lab,card:{l:cr.left,r:cr.right},page:document.documentElement.scrollWidth<=innerWidth+1}}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for label,cfg in (('an Analyst game',dict(track='analyst',hybrid=False)),('a Director game with the Crossover',dict(track='director',hybrid=True))):
        per={}
        for w in (1280,700,390,320):
            pg=b.new_page(viewport={'width':w,'height':900});pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto('file://'+scr);pg.wait_for_timeout(300)
            ok=pg.evaluate(GAME_JS,cfg);pg.wait_for_timeout(300)
            per[w]=pg.evaluate(MEASURE) if ok else None;pg.close()
        bad=[]
        for w,m in per.items():
            if not m:bad.append((w,'no card'));continue
            if m['display']!='grid':bad.append((w,'container is '+m['display']))
            if len(m['rows'])!=2 or m['rows'][1]['t']<m['rows'][0]['b']-1:bad.append((w,'ratings not stacked',m['rows']))
            for L in m['ladders']:
                ws=[s['w'] for s in L]
                if [s['text'] for s in L]!=['Intern','Analyst','Manager','Director','Chief'] or max(ws)-min(ws)>1.5 or any(s['clip'] for s in L) or any(s['l']<m['card']['l']-1 or s['r']>m['card']['r']+1 for s in L):bad.append((w,'steps clipped, unequal or outside the card',[round(x) for x in ws],[s['text'] for s in L if s['clip']]))
            for lb in m['lab']:
                if w>700 and not lb['side']:bad.append((w,'label not beside its steps on a wide screen'))
                if w<=390 and not lb['above']:bad.append((w,'label not above its steps on a phone'))
            if not m['page']:bad.append((w,'page wider than the screen'))
        report(f'the title card is laid out as designed in {label}: the two ratings are stacked, each shows five equal pills that fit inside the card with no word cut off, and the label sits beside the steps on a wide screen and above them on a phone (1280, 700, 390 and 320 px)',not bad,bad[:2] or {w:(m['display'],[round(L[0]['w']) for L in m['ladders']]) for w,m in per.items()})
    b.close()
# (2) no plain class name is given two different layouts by two stylesheets
decl={}
for f in sorted(glob.glob(os.path.join(SRC,'css','*.css'))):
    css=re.sub(r'/\*.*?\*/','',open(f,encoding='utf-8',errors='ignore').read(),flags=re.S)
    for m in re.finditer(r'(?:^|\})\s*\.([A-Za-z][\w-]*)\s*\{([^{}]*)\}',css):
        d=re.search(r'(?:^|;)\s*display\s*:\s*([^;!]+)',m.group(2))
        if d:decl.setdefault(m.group(1),[]).append((os.path.basename(f),d.group(1).strip()))
clash={k:v for k,v in decl.items() if len({f for f,_ in v})>1 and len({x for _,x in v})>1}
report('no plain class name is given two different layouts by two stylesheets (%d class names that set display were compared)'%len(decl),not clash,clash)
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
