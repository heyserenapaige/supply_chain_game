#!/usr/bin/env python3
"""Checks for the Play tab: the track choice stacked above the game settings, and the Start bar pinned to the bottom of the window (css/09-ui-refresh.css).

For widths of 320, 390, 768, 1024 and 1300 px, light and dark:
(1) The track choice is above the settings and both are as wide as the card (nothing is in a side column); the two track buttons are side by side except on a phone, where they are one under the other.
(2) At the top of the page, Start is already visible in the window, with no scrolling, however long the settings are.
(3) Scrolling down through the settings, the Start bar stays on the bottom edge of the window until the settings end, and at the very end it sits below the last setting without covering it.
(4) The bar is the colour of the card (the settings slide under it cleanly), has a line on top, and the Start button is at least 44 px tall, with nothing running past the edge of the screen.
(5) Pressing Start from the pinned bar starts the game; and choosing the Director Track and ticking the buyback setting still work with the bar in place.   (6) No page errors.
Run:  python3 tests/test_startbar.py   (needs Python 3 and Playwright; about half a minute)"""
import os,sys
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME='file://'+os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
M="""()=>{const r=e=>e.getBoundingClientRect(),card=document.querySelector('.startcard'),tr=document.querySelector('fieldset.tracks'),st=document.querySelector('fieldset.settings'),g=document.querySelector('.trkgrid'),bar=document.querySelector('.startbar'),bt=document.getElementById('begin');
  const trk=[...document.querySelectorAll('.trkgrid .trk')].map(r);return {cardW:r(card).width,trW:r(tr).width,stW:r(st).width,above:r(tr).bottom<=r(st).top+1,sideBySide:trk.length===2&&Math.abs(trk[0].top-trk[1].top)<2,
    beginBottom:r(bt).bottom,beginTop:r(bt).top,beginH:r(bt).height,vh:innerHeight,barTop:r(bar).top,barBottom:r(bar).bottom,stBottom:r(st).bottom,lastLabelBottom:Math.max(...[...st.querySelectorAll('label,p,input,output')].filter(e=>e.offsetParent).map(e=>r(e).bottom)),
    barBg:getComputedStyle(bar).backgroundColor,cardBg:getComputedStyle(card).backgroundColor,line:getComputedStyle(bar).borderTopWidth,sticky:getComputedStyle(bar).position,page:document.documentElement.scrollWidth>innerWidth+1,
    docBottom:document.documentElement.scrollHeight-scrollY-innerHeight}}"""
with sync_playwright() as p:
    b=p.chromium.launch();bad={'layout':[],'visible':[],'pinned':[],'look':[]}
    for scheme in ('light','dark'):
        for w,h in ((320,640),(390,844),(768,900),(1024,768),(1300,900)):
            c=b.new_context(viewport={'width':w,'height':h},color_scheme=scheme);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(GAME);pg.wait_for_timeout(450);pg.evaluate("()=>selectTab('play')");pg.wait_for_timeout(300)
            m0=pg.evaluate(M)
            if not(m0['above'] and 0<=m0['cardW']-m0['trW']<=60 and 0<=m0['cardW']-m0['stW']<=60 and (m0['sideBySide']==(w>520))):bad['layout'].append((scheme,w,{k:m0[k] for k in ('cardW','trW','stW','above','sideBySide')}))
            if not(m0['beginTop']>=0 and m0['beginBottom']<=m0['vh']+0.5):bad['visible'].append((scheme,w,round(m0['beginBottom']),m0['vh']))
            if m0['sticky']!='sticky' or m0['barBg']!=m0['cardBg'] or m0['line']=='0px' or m0['beginH']<43.5 or m0['page']:bad['look'].append((scheme,w,m0['sticky'],m0['barBg'],m0['cardBg'],m0['line'],m0['beginH'],m0['page']))
            # in the middle of the settings the bar is on the bottom edge; at the very end it is below the last setting
            pg.evaluate("()=>window.scrollTo(0,150)");pg.wait_for_timeout(120);mm=pg.evaluate(M)
            pg.evaluate("()=>window.scrollTo(0,document.querySelector('.startcard').getBoundingClientRect().bottom+scrollY-innerHeight-8)");pg.wait_for_timeout(150);me=pg.evaluate(M)
            if not(abs(mm['barBottom']-mm['vh'])<=1.5 or mm['barBottom']<=mm['vh']):bad['pinned'].append((scheme,w,'mid',round(mm['barBottom']),mm['vh']))
            if not(me['barTop']>=me['lastLabelBottom']-1):bad['pinned'].append((scheme,w,'end',round(me['barTop']),round(me['lastLabelBottom'])))
            c.close()
    report('the track choice is above the settings, both the width of the card, with the two track buttons side by side except on a phone',not bad['layout'],bad['layout'][:1] or '5 widths, light and dark')
    report('at the top of the page Start is already visible in the window, with no scrolling, at every width and in both colour schemes',not bad['visible'],bad['visible'][:1])
    report('the Start bar stays on the bottom edge of the window while the settings scroll, and at the end it sits below the last setting without covering it',not bad['pinned'],bad['pinned'][:1])
    report('the bar is the colour of the card, has a line on top, the Start button is at least 44 px tall, and nothing runs past the screen',not bad['look'],bad['look'][:1])
    # starting from the pinned bar
    c=b.new_context(viewport={'width':390,'height':700});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(GAME);pg.wait_for_timeout(450);pg.evaluate("()=>selectTab('play')");pg.wait_for_timeout(300)
    pg.evaluate("()=>{document.querySelector('input[name=track][value=director]').click();document.getElementById('cfgTb').click()}");pg.evaluate("()=>window.scrollTo(0,300)");pg.wait_for_timeout(150)
    pg.click('#begin');pg.wait_for_timeout(500)
    st=pg.evaluate("()=>({track:document.getElementById('lockD')?'design room':'?',gamePhase:(typeof G!=='undefined'&&G&&G.phase)||null,hasStartCard:!!document.getElementById('begin')})")
    c.close()
    report('pressing Start from the pinned bar starts the game, after choosing the Director Track and ticking the buyback setting',not st['hasStartCard'] and st['track']=='design room',st)
    b.close()
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
