#!/usr/bin/env python3
"""Checks for the Updates tab arranged like the Guide: grouped into sprints, each sprint and section a row that opens on its own in its own frame (js/28g-guide-frames.js, js/16-start-screen.js).

Automated browsers get the flat tab unless a page sets window.GF_FRAMES, so the other tests keep reading the whole tab; this test sets it.
(1) The sprints: nine, numbered in order, each picking up exactly where the one before ended, so that every update appears once, in order, with its number unchanged; each block says which updates it holds and that matches what is inside.
(2) The framed tab: thirteen rows (nine sprints, set aside, planned next, how changes are checked, references) with a line saying what is in each; only the newest sprint is open and loaded, with its last three updates open.
(3) Content: the text in each frame equals the text of the same block in the flat tab (entries for a sprint, the whole block for the sections and references), so nothing is lost by framing; all 57 updates reach the screen.
(4) Size: each frame is as tall as its content, also after Open all and Close all inside a sprint.   (5) The bar of names stays on screen after a long scroll, the tab bar too on a wide screen; a jump (including to a block never opened and to the references) lands below the bars.
(6) "Everything on one page" gives the flat tab, keeps you on the Updates tab, and is remembered across a reload, and it is one switch for the Guide and the Updates tab.   (7) Safety: a frame never writes to the saved game, the log or any storage.
(8) A page set to dark with frames that cannot read storage: the Updates frames still match the card pixel for pixel.   (9) Fit and contrast: from 320 to 1280 px, light and dark, nothing runs past its box, text is 12 px or more, contrast is 4.5:1 or better, every frame is as tall as its content.   (10) No page errors.
Run:  python3 tests/test_updateframes.py   (needs Python 3, Pillow and Playwright; about three minutes)"""
import os,sys,re,io
from playwright.sync_api import sync_playwright
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME='file://'+os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
norm=lambda s:re.sub(r'\s+',' ',s or '').strip()
TEXT="""(sel)=>{const c=document.querySelector(sel);if(!c)return null;const k=c.cloneNode(true);k.querySelectorAll('svg,script,style,button').forEach(e=>e.remove());return k.textContent}"""
ENTRIES="""(sel)=>{const c=document.querySelector(sel);if(!c)return null;return [...c.querySelectorAll('details.about')].map(d=>d.textContent).join(' ')}"""
ROWS=['u-s1','u-s2','u-s3','u-s4','u-s5','u-s6','u-s7','u-s8','u-s9','u-set','u-plan','u-check','u-refs']
with sync_playwright() as p:
    b=p.chromium.launch()
    def ctxpage(init,w=1100,scheme='light',tab='changes'):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);c.add_init_script(init)
        pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.on('console',lambda m:errs.append(m.text[:160]) if m.type=='error' else None)
        pg.goto(GAME);pg.wait_for_timeout(450);pg.evaluate("(t)=>selectTab(t)",tab);pg.wait_for_timeout(400);return c,pg
    def frame_of(pg,cid):
        h=pg.query_selector(f'iframe[data-card="{cid}"]');return h.content_frame() if h else None
    def open_card(pg,cid):
        pg.evaluate("(i)=>{document.getElementById(i).open=true}",cid)
        pg.wait_for_function("(i)=>{const f=document.querySelector('iframe[data-card=\"'+i+'\"]');return f&&f.style.height&&f.style.height!=='160px'}",arg=cid,timeout=15000);pg.wait_for_timeout(250)
    def settle(pg):
        prev=-1;same=0
        for _ in range(40):
            y=pg.evaluate('()=>Math.round(scrollY)');same=same+1 if y==prev else 0;prev=y
            if same>=4:break
            pg.wait_for_timeout(150)
    # ---- 1. the sprints, read from the flat tab
    c0,flat=ctxpage("window.GF_FLAT=true")
    g=flat.evaluate("""()=>{const out=[];document.querySelectorAll('#g-changes .card.guide').forEach(c=>{const h=c.querySelector('h2').textContent,cap=(c.querySelector('.cap')||{textContent:''}).textContent,nums=[...c.querySelectorAll('details.about summary')].map(s=>+(s.textContent.match(/Update (\\d+):/)||[0,0])[1]);out.push({id:c.id,h,cap,nums})});return out}""")
    sp=[x for x in g if re.match(r'u-s\d+$',x['id'])];allnums=[n for x in sp for n in x['nums']];total=flat.evaluate("()=>document.querySelectorAll('#tp-changes details.about').length")
    ok=len(sp)==9 and allnums==list(range(1,total+1)) and total==57 and all(re.match(r'Sprint %d: '%(i+1),x['h']) for i,x in enumerate(sp)) and len({x['h'] for x in sp})==9
    ok=ok and all(x['nums'] and ('Updates %d to %d.'%(x['nums'][0],x['nums'][-1])) in x['cap'] and x['nums']==list(range(x['nums'][0],x['nums'][-1]+1)) for x in sp)
    flat_ids=[x['id'] for x in g]
    report('there are nine sprints, numbered in order and with their own titles; every one of the 57 updates appears exactly once, in order, with its number unchanged; each block says which updates it holds and that matches what is inside',ok,[(x['id'],x['nums'][0],x['nums'][-1]) for x in sp])
    flat_text={}
    for cid in ROWS:
        sel='#'+cid if cid!='u-refs' else '#g-refs'
        flat_text[cid]=norm(flat.evaluate(ENTRIES if cid.startswith('u-s') else TEXT,sel))
    c0.close()
    # ---- 2. the framed tab
    c1,pg=ctxpage("window.GF_FRAMES=true")
    st=pg.evaluate("""()=>({rows:[...document.querySelectorAll('#tp-changes details.gframe')].map(d=>[d.id,d.querySelector('.gframe-t').textContent,d.querySelector('.gframe-h').textContent]),
      open:[...document.querySelectorAll('#tp-changes details.gframe[open]')].map(d=>d.id),frames:[...document.querySelectorAll('#tp-changes iframe')].map(f=>f.dataset.card),flat:document.querySelectorAll('#tp-changes .card.guide').length-1,
      intro:!!document.getElementById('u-intro'),btns:document.querySelectorAll('#chgOpen').length})""")
    pg.wait_for_timeout(700)
    report('the framed Updates tab has thirteen rows (nine sprints, set aside, planned next, how changes are checked, references), each with a line saying what is in it; only the newest sprint is open and loaded',
      [r[0] for r in st['rows']]==ROWS and all(r[2] for r in st['rows']) and st['open']==['u-s9'] and st['frames']==['u-s9'] and st['intro'],{'open':st['open'],'frames':st['frames']})
    fr=frame_of(pg,'u-s9');o=fr.evaluate("()=>[...document.querySelectorAll('details.about')].map(d=>[+(d.querySelector('summary').textContent.match(/Update (\\d+):/)||[0,0])[1],d.open])")
    report('in the newest sprint the last three updates are open and the rest are closed',[n for n,op in o if op]==[55,56,57] and len(o)==17,o)
    # ---- 3 and 4. every block
    bad_text=[];bad_size=[];entries=0
    for cid in ROWS:
        open_card(pg,cid);fr=frame_of(pg,cid)
        t=norm(fr.evaluate(ENTRIES if cid.startswith('u-s') else TEXT,'.card.guide'))
        if cid.startswith('u-s'):entries+=fr.evaluate("()=>document.querySelectorAll('details.about').length")
        if t!=flat_text[cid]:
            n=next((k for k,(a,c2) in enumerate(zip(t,flat_text[cid])) if a!=c2),min(len(t),len(flat_text[cid])));bad_text.append((cid,len(t),len(flat_text[cid]),t[max(0,n-30):n+30],flat_text[cid][max(0,n-30):n+30]))
        hh=pg.evaluate("(i)=>document.querySelector('iframe[data-card=\"'+i+'\"]').getBoundingClientRect().height",cid);ch=fr.evaluate("()=>document.body.getBoundingClientRect().height")
        if abs(hh-ch)>2:bad_size.append((cid,hh,ch))
    report('for every block, the text in its frame equals the text of the same block in the flat tab (the entries for a sprint, the whole block for the sections and references), and the nine sprints hold all 57 updates between them',not bad_text and entries==57,bad_text[:1] or entries)
    report('every frame is exactly as tall as its content',not bad_size,bad_size[:2])
    fr=frame_of(pg,'u-s3');h0=pg.evaluate("()=>document.querySelector('iframe[data-card=\"u-s3\"]').getBoundingClientRect().height")
    fr.evaluate("()=>document.querySelector('[data-chg=open]').click()");pg.wait_for_timeout(500);op=fr.evaluate("()=>[document.querySelectorAll('details.about[open]').length,document.querySelectorAll('details.about').length]")
    h1=pg.evaluate("()=>document.querySelector('iframe[data-card=\"u-s3\"]').getBoundingClientRect().height");c1h=fr.evaluate("()=>document.body.getBoundingClientRect().height")
    fr.evaluate("()=>document.querySelector('[data-chg=close]').click()");pg.wait_for_timeout(500);cl=fr.evaluate("()=>document.querySelectorAll('details.about[open]').length");h2=pg.evaluate("()=>document.querySelector('iframe[data-card=\"u-s3\"]').getBoundingClientRect().height");c2h=fr.evaluate("()=>document.body.getBoundingClientRect().height")
    report('Open all and Close all inside a sprint open and close exactly its updates, and the frame follows each time',op[0]==op[1]==7 and cl==0 and h1>h0+200 and h2<h1-200 and abs(h1-c1h)<=2 and abs(h2-c2h)<=2,f'{op} {cl}; {h0:.0f} -> {h1:.0f} -> {h2:.0f}')
    # ---- 7. safety (before the bars test so the frames exist)
    SAFE="""()=>{localStorage.setItem(SAVE_KEY,'{"sentinel":"save"}');localStorage.setItem('vc_playlog','{"sentinel":"log"}');return Object.keys(localStorage).sort().map(k=>k+'='+localStorage.getItem(k))}"""
    before=pg.evaluate(SAFE)
    for cid in ROWS:
        f=frame_of(pg,cid)
        if f:f.evaluate("()=>{store.set('vc_framewrite','1');store.set(SAVE_KEY,{x:1});window.dispatchEvent(new Event('pagehide'));document.dispatchEvent(new Event('visibilitychange'));try{logFlush()}catch(e){};try{saveNow()}catch(e){}}")
    pg.wait_for_timeout(300);after=pg.evaluate("()=>Object.keys(localStorage).sort().map(k=>k+'='+localStorage.getItem(k))")
    strip=lambda L:[x for x in L if not x.startswith('vc_guideopen=')]
    report('a frame never writes to the saved game, the playtest log or any other storage, whatever it tries and whenever the page is hidden or closed',strip(before)==strip(after),[x for x in after if x not in before][:2])
    c1.close()
    # ---- 5. the bars and the jumps
    res={}
    for w in (1100,390):
        c,q=ctxpage("window.GF_FRAMES=true",w);q.wait_for_timeout(800)
        for cid in ('u-s9','u-s2','u-plan'):open_card(q,cid)
        q.evaluate("()=>window.scrollTo(0,document.documentElement.scrollHeight*0.45)");q.wait_for_timeout(400)
        r=q.evaluate("""()=>{const n=document.querySelector('.tpanel:not([hidden]) nav.gframe-nav'),t=document.querySelector('.room>.tabs'),nr=n.getBoundingClientRect(),tr=t.getBoundingClientRect();return {navTop:Math.round(nr.top),navBottom:Math.round(nr.bottom),tabsTop:Math.round(tr.top),tabsBottom:Math.round(tr.bottom),tabsSticky:getComputedStyle(t).position==='sticky',stick:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gf-stick'))||0,vh:innerHeight,labels:[...n.querySelectorAll('button')].map(x=>x.textContent)}}""")
        tops={}
        for label,cid in (('Sprint 3','u-s3'),('References','u-refs')):
            q.evaluate("()=>window.scrollTo(0,0)");q.wait_for_timeout(200)
            q.click(f"nav.gframe-nav button:has-text('{label}')");q.wait_for_timeout(300);settle(q);q.wait_for_timeout(300);settle(q)
            tops[cid]=q.evaluate("(i)=>Math.round(document.getElementById(i).getBoundingClientRect().top)",cid)
        r['tops']=tops;res[w]=r;c.close()
    ok=True
    for w,r in res.items():
        wide=w>520
        ok=ok and r['navTop']>=-1 and r['navBottom']<=r['vh'] and r['tabsSticky']==wide and ((r['tabsTop']==0 and abs(r['navTop']-r['tabsBottom'])<=2) if wide else r['navTop']==0) and all(r['stick']-3<=t<=r['stick']+60 for t in r['tops'].values())
    report('after a long scroll the bar of sprint and section names is still on screen (with the tab bar above it on a wide screen), and a jump to a sprint or to the references lands just below the bars',ok and res[1100]['labels'][:3]==['Sprint 1','Sprint 2','Sprint 3'] and res[1100]['labels'][-1]=='Everything on one page',{w:(r['navTop'],r['tabsSticky'],r['stick'],r['tops']) for w,r in res.items()})
    # ---- 6. the one-page switch
    c2,pg=ctxpage("window.GF_FRAMES=true");pg.wait_for_timeout(500)
    pg.click('#tp-changes #gfMode');pg.wait_for_timeout(1000)
    s1=pg.evaluate("()=>({tab:[...document.querySelectorAll('.tpanel')].find(p=>!p.hidden).id,cards:document.querySelectorAll('#tp-changes .card.guide').length,frames:document.querySelectorAll('#tp-changes iframe').length,entries:document.querySelectorAll('#tp-changes details.about').length,btn:document.querySelector('#tp-changes #gfMode').textContent})")
    pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(400)
    s2=pg.evaluate("()=>({guideFlat:document.querySelectorAll('#tp-guide .card.guide').length,guideFrames:document.querySelectorAll('#tp-guide iframe').length})")
    pg.reload();pg.wait_for_timeout(600);pg.evaluate("()=>selectTab('changes')");pg.wait_for_timeout(400)
    s3=pg.evaluate("()=>({cards:document.querySelectorAll('#tp-changes .card.guide').length,frames:document.querySelectorAll('#tp-changes iframe').length})")
    pg.click('#tp-changes #gfMode');pg.wait_for_timeout(1000)
    s4=pg.evaluate("()=>({tab:[...document.querySelectorAll('.tpanel')].find(p=>!p.hidden).id,rows:document.querySelectorAll('#tp-changes details.gframe').length})")
    report('"Everything on one page" on the Updates tab gives the flat tab with all 57 entries and no frames, keeps you on the Updates tab, covers the Guide too (one switch), is remembered across a reload, and switching back restores the rows',
      s1['tab']=='tp-changes' and s1['cards']==13 and s1['frames']==0 and s1['entries']==57 and 'one block' in s1['btn'].lower() and s2['guideFlat']==14 and s2['guideFrames']==0 and s3['cards']==13 and s3['frames']==0 and s4['tab']=='tp-changes' and s4['rows']==13,f'{s1} {s2} {s3} {s4}')
    c2.close()
    # ---- 8. a dark page, frames that cannot read storage
    HAND="window.GF_FRAMES=true;if(window!==window.top){Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}});}else{try{localStorage.setItem('vc_a11y',JSON.stringify({theme:'dark',size:'125'}))}catch(e){}}"
    c,q=ctxpage(HAND,1100,'light');q.wait_for_timeout(700);open_card(q,'u-s9');fr=frame_of(q,'u-s9')
    sc=fr.evaluate("()=>document.documentElement.dataset.scheme+'/'+document.documentElement.dataset.size")
    q.evaluate("()=>{const f=document.querySelector('iframe[data-card=\"u-s9\"]'),s=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gf-stick'))||0;window.scrollTo(0,f.getBoundingClientRect().top+scrollY-s-40)}");q.wait_for_timeout(500)
    rr=q.evaluate("()=>{const b=document.querySelector('iframe[data-card=\"u-s9\"]').getBoundingClientRect();return {x:b.right,y:b.top+4}}")
    im=Image.open(io.BytesIO(q.screenshot())).convert('RGB');ins=im.getpixel((int(rr['x']-6),int(rr['y'])));out=im.getpixel((int(rr['x']+8),int(rr['y'])));c.close()
    report('a page set to dark on a light system, with frames that cannot read storage: the Updates frames take the page\'s settings and match the card behind them pixel for pixel',sc=='dark/125' and max(abs(a-b2) for a,b2 in zip(ins,out))<=6,{'frame':sc,'pixels':(ins,out)})
    # ---- 9. fit and contrast
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return null};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};let worst=21,small=99;const bad=[];
      document.querySelectorAll('.card.guide p,.card.guide li,.card.guide td,.card.guide th,.card.guide summary,.card.guide h3,.card.guide h4,.card.guide b,.card.guide .chip').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e),cl=cs.color;small=Math.min(small,parseFloat(cs.fontSize));
        const bgc=bg(e)||(matchMedia('(prefers-color-scheme: dark)').matches?'rgb(24,33,37)':'rgb(255,255,255)');const r=ratio(cl,bgc);worst=Math.min(worst,r);if(r<4.5)bad.push(e.textContent.trim().slice(0,24)+' '+r.toFixed(2))});
      const W=document.documentElement.clientWidth;const clip=[...document.querySelectorAll('button,summary,details.about,.chip')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>W+0.01||e.getBoundingClientRect().left<-0.01)).length;
      return {worst:+worst.toFixed(2),small,bad:bad.slice(0,3),over:document.documentElement.scrollWidth>innerWidth+1,clip}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,768,1280):
            c,q=ctxpage("window.GF_FRAMES=true",w,scheme);q.wait_for_timeout(500)
            for cid in ROWS:open_card(q,cid)
            q.wait_for_timeout(400)
            if q.evaluate("()=>document.documentElement.scrollWidth>innerWidth+1"):fit.append((scheme,w,'page scrolls sideways'))
            for cid in ROWS:
                f=frame_of(q,cid);r=f.evaluate(CHK);hh=q.evaluate("(i)=>document.querySelector('iframe[data-card=\"'+i+'\"]').getBoundingClientRect().height",cid);ch=f.evaluate("()=>document.body.getBoundingClientRect().height")
                if r['over'] or r['bad'] or r['clip'] or r['small']<11.9 or r['worst']<4.5 or abs(hh-ch)>2:fit.append((scheme,w,cid,r,round(hh),round(ch)))
            c.close()
    report('from 320 to 1280 px, light and dark, with every block open: nothing runs past its box or is cut off at a frame edge, text is 12 px or more, contrast is 4.5:1 or better, and every frame is as tall as its content',not fit,fit[:1])
    b.close()
report('no page errors, in the page or in any frame',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
