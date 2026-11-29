#!/usr/bin/env python3
"""Checks for the Guide in frames (each block under its own title, in its own iframe).

The other tests read the whole Guide, so automated browsers get the flat Guide unless a page sets window.GF_FRAMES (see js/28g-guide-frames.js); this test sets it.
(1) The framed Guide has the same blocks, in the same order and with the same titles, as the flat Guide; only "How to play" is open, only its frame exists, and a closed block has no frame at all.
(2) Content: for every block, the text in its frame equals the text of the same block in the flat Guide (nothing lost or changed by framing).   (3) Size: each frame is exactly as tall as its content, at phone and desktop width,
and stays so when something inside it grows (expand all, a slider that redraws a chart).   (4) The calculators and sliders work inside their frames (order size, who gains from a contract, the port queue).
(5) Safety: a frame is a second copy of the game and never writes to the player's saved game, playtest log or any other storage, even when the page is hidden or closed.   (6) The jump buttons open and scroll to the right block.
(7) "Show everything on one page" gives the flat Guide with no frames, the choice is remembered across a reload, and so are the blocks left open.   (8) Access: every frame has a title, the block titles are real buttons that work from the keyboard
with a 44 px target, each frame has its heading for screen readers; from 320 to 1280 px, light and dark, nothing scrolls sideways, text is 12 px or more and contrast is 4.5:1 or better inside every frame.
(9) The feature's own script and stylesheet are under 16 KB (no copy of the styles per block).   (10) No page errors, in the page or in any frame.
(11) Legibility, measured on real pixels, including the case of a page set to dark by its settings while the system is light and the frames cannot read storage (the page hands each frame its settings, and re-sends them when they change): in light and dark, the background inside a frame is the colour of the card around it (no box of another shade); contrast inside frames is judged against that card colour.
(12) Navigation: the block bar stays on screen after scrolling a long way, in the framed and the flat Guide; on a wide screen the tab bar stays too and the block bar sits just under it; on a phone only the block bar stays; a jump from the bar while scrolled far down lands below the bars, not under them.
Run:  python3 tests/test_guideframes.py   (needs Python 3 and Playwright; about two minutes)"""
import os,sys,re,json
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAME='file://'+os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
norm=lambda s:re.sub(r'\s+',' ',s or '').strip()
TEXT="""(sel)=>{const c=document.querySelector(sel);if(!c)return null;const k=c.cloneNode(true);k.querySelectorAll('svg,script,style').forEach(e=>e.remove());return k.textContent}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    def ctxpage(init,w=1100,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);c.add_init_script(init)
        pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.on('console',lambda m:errs.append(m.text[:160]) if m.type=='error' else None)
        pg.goto(GAME);pg.wait_for_timeout(450);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(400);return c,pg
    def frame_of(pg,cid):
        h=pg.query_selector(f'iframe[data-card="{cid}"]');return h.content_frame() if h else None
    def open_card(pg,cid):
        pg.evaluate("(i)=>{document.getElementById(i).open=true}",cid)
        pg.wait_for_function("(i)=>{const f=document.querySelector('iframe[data-card=\"'+i+'\"]');return f&&f.style.height&&f.style.height!=='160px'}",arg=cid,timeout=15000);pg.wait_for_timeout(250)
    # ---- the flat Guide, for comparison
    c0,flat=ctxpage("window.GF_FLAT=true")
    flat_cards=flat.evaluate("()=>[...document.querySelectorAll('#tp-guide .card.guide')].map(c=>[c.id,c.querySelector('h2').textContent])")
    flat_text={i:norm(flat.evaluate(TEXT,'#'+i)) for i,_ in flat_cards};flat_size=len(open(os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html'),encoding='utf-8').read())
    flat_h=flat.evaluate("()=>document.documentElement.scrollHeight");c0.close()
    # ---- 1. the framed Guide
    c1,pg=ctxpage("window.GF_FRAMES=true")
    st=pg.evaluate("""()=>({blocks:[...document.querySelectorAll('#tp-guide details.gframe')].map(d=>[d.id,d.querySelector('.gframe-t').textContent]),open:[...document.querySelectorAll('#tp-guide details.gframe[open]')].map(d=>d.id),
      frames:[...document.querySelectorAll('#tp-guide iframe')].map(f=>f.dataset.card),flat:document.querySelectorAll('#tp-guide .card.guide').length,pageH:document.documentElement.scrollHeight})""")
    pg.wait_for_timeout(600)
    report('the framed Guide has the same %d blocks, in the same order and with the same titles, as the flat Guide; only How to play is open, only its frame exists, and the closed blocks have none'%len(flat_cards),
      st['blocks']==[list(x) for x in flat_cards] and st['open']==['g-play'] and st['frames']==['g-play'] and st['flat']==0,f"{len(st['blocks'])} blocks, open {st['open']}, frames {st['frames']}")
    # ---- 2 and 3. every block: text and size
    bad_text=[];bad_size=[]
    for cid,_ in flat_cards:
        open_card(pg,cid);fr=frame_of(pg,cid);t=norm(fr.evaluate(TEXT,'.card.guide'))
        if t!=flat_text[cid]:
            n=next((k for k,(a,c) in enumerate(zip(t,flat_text[cid])) if a!=c),min(len(t),len(flat_text[cid])));bad_text.append((cid,len(t),len(flat_text[cid]),t[max(0,n-30):n+30],flat_text[cid][max(0,n-30):n+30]))
        hh=pg.evaluate("(i)=>document.querySelector('iframe[data-card=\"'+i+'\"]').getBoundingClientRect().height",cid);ch=fr.evaluate("()=>document.body.getBoundingClientRect().height")
        if abs(hh-ch)>2:bad_size.append((cid,hh,ch))
    report('for every block, the text in its frame equals the text of the same block in the flat Guide (nothing lost or changed by framing)',not bad_text,bad_text[:1])
    report('every frame is exactly as tall as its content at desktop width (within 2 px)',not bad_size,bad_size[:2])
    page_h_all=pg.evaluate("()=>document.documentElement.scrollHeight")
    # growth inside a frame
    f=frame_of(pg,'g-theory');h0=pg.evaluate("()=>document.querySelector('iframe[data-card=\"g-theory\"]').getBoundingClientRect().height");f.evaluate("()=>document.getElementById('expAll').click()");pg.wait_for_timeout(500)
    h1=pg.evaluate("()=>document.querySelector('iframe[data-card=\"g-theory\"]').getBoundingClientRect().height");c1h=f.evaluate("()=>document.body.getBoundingClientRect().height")
    f.evaluate("()=>document.getElementById('colAll').click()");pg.wait_for_timeout(500);h2=pg.evaluate("()=>document.querySelector('iframe[data-card=\"g-theory\"]').getBoundingClientRect().height")
    c2h=f.evaluate("()=>document.body.getBoundingClientRect().height")
    report('when something inside a frame grows or shrinks (expand all, then collapse all) the frame follows it exactly, each time',h1>h0+100 and h2<h1-100 and abs(h1-c1h)<=2 and abs(h2-c2h)<=2,f'{h0:.0f} -> {h1:.0f} -> {h2:.0f}')
    # ---- 4. calculators in frames
    fb=frame_of(pg,'g-batch');d0=fb.evaluate("()=>[...document.querySelectorAll('#bcG .pq-f b')].map(x=>x.textContent)")
    fb.evaluate("()=>{const e=document.getElementById('bcS');e.value=200;e.dispatchEvent(new Event('input',{bubbles:true}))}");pg.wait_for_timeout(400)
    d1=fb.evaluate("()=>[...document.querySelectorAll('#bcG .pq-f b')].map(x=>x.textContent)");sv=fb.evaluate("()=>document.querySelectorAll('#bcG svg').length")
    fc=frame_of(pg,'g-supcalc');fc.evaluate("()=>{const t=document.getElementById('ccType');t.value='cap10';t.dispatchEvent(new Event('change',{bubbles:true}));const m=document.getElementById('ccMake');m.value=80;m.dispatchEvent(new Event('input',{bubbles:true}))}");pg.wait_for_timeout(400)
    diff=fc.evaluate("()=>[...document.querySelectorAll('#ccG tbody tr')].map(r=>[...r.children].map(c=>c.textContent).join(' | '))")
    fq=frame_of(pg,'g-queue');fq.evaluate("()=>{const e=document.getElementById('pqU');if(e){e.value=Math.min(+e.max,+e.value+3);e.dispatchEvent(new Event('input',{bubbles:true}))}}");pg.wait_for_timeout(500)
    qs=fq.evaluate("()=>document.querySelectorAll('.pq-chart svg, #pqG svg').length")
    hb=pg.evaluate("()=>document.querySelector('iframe[data-card=\"g-batch\"]').getBoundingClientRect().height");cb=fb.evaluate("()=>document.body.getBoundingClientRect().height")
    report('the calculators work inside their frames: the order-size sliders change the cheapest size (141 thousand at $1.0M, 63 thousand at $200k) and redraw the chart; the contract calculator shows +$9.9M for a +10k reservation at 80k a month; the port queue sliders redraw its chart; the frame still fits',
      d0[0]=='141 thousand' and d1[0]=='63 thousand' and sv==1 and any('+$9.9M' in r for r in diff) and qs>=1 and abs(hb-cb)<=2,f'{d0} -> {d1}; {diff[-1] if diff else None}; chart svgs {sv}/{qs}')
    # ---- 5. a frame never writes to storage
    SAFETY="""()=>{localStorage.setItem(SAVE_KEY,'{"sentinel":"save"}');localStorage.setItem('vc_playlog','{"sentinel":"log"}');localStorage.setItem('vc_help','2');return Object.keys(localStorage).sort().map(k=>k+'='+localStorage.getItem(k))}"""
    before=pg.evaluate(SAFETY)
    for cid,_ in flat_cards:
        fr=frame_of(pg,cid)
        if fr:fr.evaluate("()=>{store.set('vc_framewrite','1');store.del('vc_help');store.set(SAVE_KEY,{x:1});window.dispatchEvent(new Event('pagehide'));document.dispatchEvent(new Event('visibilitychange'));try{logFlush()}catch(e){};try{saveNow()}catch(e){}}")
    pg.wait_for_timeout(300);after=pg.evaluate("()=>Object.keys(localStorage).sort().map(k=>k+'='+localStorage.getItem(k))")
    keys_added=[k for k in after if k not in before]
    # the parent's own writes (the open blocks) are expected; compare everything else
    strip=lambda L:[x for x in L if not x.startswith('vc_guideopen=')]
    report('a frame never writes to the saved game, the playtest log or any other storage: after every frame tried to save, log, set and delete keys and was sent page-hide, nothing had changed',strip(before)==strip(after) and not [k for k in keys_added if 'framewrite' in k],[x for x in after if x not in before][:2])
    # ---- 6. jump buttons
    pg.evaluate("()=>{for(const id of ['g-gloss','g-dir'])document.getElementById(id).open=false;window.scrollTo(0,0)}");pg.wait_for_timeout(300)
    jumped={}
    for label,cid in (('Glossary','g-gloss'),('Director Track','g-dir')):
        pg.evaluate("()=>window.scrollTo(0,0)");pg.wait_for_timeout(200);pg.click(f"#tp-guide .jump button:has-text('{label}')");pg.wait_for_timeout(300)
        prev=-1;same=0
        for _ in range(40):   # wait for the smooth scroll to settle
            y=pg.evaluate('()=>Math.round(scrollY)');same=same+1 if y==prev else 0;prev=y
            if same>=3:break
            pg.wait_for_timeout(150)
        jumped[cid]=pg.evaluate("(i)=>{const d=document.getElementById(i),r=d.getBoundingClientRect(),s=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gf-stick'))||0;return {open:d.open,frame:!!d.querySelector('iframe'),top:Math.round(r.top),stick:s,vh:innerHeight}}",cid)
    report('the jump buttons open the right block, load its frame and scroll to it, just below the bars that stay on screen',all(v['open'] and v['frame'] and v['stick']-3<=v['top']<=v['stick']+40 for v in jumped.values()),jumped)
    # a block that has never been opened: the frame is created by the jump, grows after the scroll, and the page scrolls again so the block still ends up at the top
    cj,pj=ctxpage("window.GF_FRAMES=true");pj.click("#tp-guide .jump button:has-text('Glossary')")
    pj.wait_for_function("()=>{const f=document.querySelector('iframe[data-card=\"g-gloss\"]');return f&&f.style.height&&f.style.height!=='160px'}",timeout=15000)
    prev=-1;same=0
    for _ in range(40):
        y=pj.evaluate('()=>Math.round(scrollY)');same=same+1 if y==prev else 0;prev=y
        if same>=4:break
        pj.wait_for_timeout(150)
    cold=pj.evaluate("()=>{const r=document.getElementById('g-gloss').getBoundingClientRect(),s=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gf-stick'))||0;return {top:Math.round(r.top-s),frames:document.querySelectorAll('#tp-guide iframe').length}}");cj.close()
    report('jumping to a block that has never been opened loads only that block\'s frame and still lands with the block just below the bars',-3<=cold['top']<=40 and cold['frames']==2,cold)
    c1.close()
    # ---- 7. one page toggle and remembered blocks
    c2,pg=ctxpage("window.GF_FRAMES=true");pg.wait_for_timeout(400)
    pg.click('#gfMode');pg.wait_for_timeout(800);pg.evaluate("()=>selectTab('guide')")
    s=pg.evaluate("()=>({cards:document.querySelectorAll('#tp-guide .card.guide').length,frames:document.querySelectorAll('#tp-guide iframe').length,btn:document.getElementById('gfMode').textContent})")
    pg.reload();pg.wait_for_timeout(500);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(400)
    s2=pg.evaluate("()=>({cards:document.querySelectorAll('#tp-guide .card.guide').length,frames:document.querySelectorAll('#tp-guide iframe').length})")
    pg.click('#gfMode');pg.wait_for_timeout(800);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(300)
    s3=pg.evaluate("()=>({blocks:document.querySelectorAll('#tp-guide details.gframe').length,flat:document.querySelectorAll('#tp-guide .card.guide').length})")
    pg.evaluate("()=>{document.getElementById('g-score').open=true}");pg.wait_for_timeout(500)
    pg.reload();pg.wait_for_timeout(500);pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(1500)
    s4=pg.evaluate("()=>({open:[...document.querySelectorAll('#tp-guide details.gframe[open]')].map(d=>d.id).sort(),frames:[...document.querySelectorAll('#tp-guide iframe')].map(f=>f.dataset.card).sort()})")
    report('"Show everything on one page" gives the flat Guide with no frames and is remembered across a reload; switching back restores the blocks; the blocks left open (How to play and How you are scored) are remembered across a reload and their frames load',
      s['cards']==len(flat_cards) and s['frames']==0 and 'one block' in s['btn'].lower() and s2['cards']==len(flat_cards) and s2['frames']==0 and s3['blocks']==len(flat_cards) and s3['flat']==0 and s4['open']==['g-play','g-score'] and s4['frames']==['g-play','g-score'],f'{s} {s2} {s3} {s4}')
    c2.close()
    # ---- 8. access, fit, contrast
    CHK="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return null};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};let worst=21,small=99;const bad=[];
      document.querySelectorAll('.card.guide p,.card.guide li,.card.guide td,.card.guide th,.card.guide summary,.card.guide label,.card.guide output,.card.guide h3,.card.guide dt,.card.guide dd,.card.guide b').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const cs=getComputedStyle(e);small=Math.min(small,parseFloat(cs.fontSize));
        const bgc=bg(e)||(matchMedia('(prefers-color-scheme: dark)').matches?'rgb(24,33,37)':'rgb(255,255,255)');const r=ratio(cs.color,bgc);worst=Math.min(worst,r);if(r<4.5)bad.push(e.textContent.trim().slice(0,24)+' '+r.toFixed(2))});
      return {worst:+worst.toFixed(2),small,bad:bad.slice(0,3),over:document.documentElement.scrollWidth>innerWidth+1}}"""
    fit=[]
    for scheme in ('light','dark'):
        for w in (320,390,768,1280):
            c,q=ctxpage("window.GF_FRAMES=true",w,scheme)
            for cid,_ in flat_cards:open_card(q,cid)
            q.wait_for_timeout(500)
            if q.evaluate("()=>document.documentElement.scrollWidth>innerWidth+1"):fit.append((scheme,w,'page scrolls sideways'))
            for cid,_ in flat_cards:
                fr=frame_of(q,cid);r=fr.evaluate(CHK);hh=q.evaluate("(i)=>document.querySelector('iframe[data-card=\"'+i+'\"]').getBoundingClientRect().height",cid);ch=fr.evaluate("()=>document.body.getBoundingClientRect().height")
                if r['over'] or r['bad'] or r['small']<11.9 or r['worst']<4.5 or abs(hh-ch)>2:fit.append((scheme,w,cid,r,round(hh),round(ch)))
            c.close()
    report('from 320 to 1280 px, light and dark, with every block open: the page and every frame stay within their width, text is 12 px or more, contrast is 4.5:1 or better inside every frame, and every frame is as tall as its content',not fit,fit[:1])
    c3,pg=ctxpage("window.GF_FRAMES=true")
    a11y=pg.evaluate("""()=>{const ds=[...document.querySelectorAll('#tp-guide details.gframe')];return {sums:ds.every(d=>d.querySelector('summary')&&d.querySelector('summary').getBoundingClientRect().height>=43.5),titles:[...document.querySelectorAll('#tp-guide iframe')].every(f=>f.title&&f.title.length>3)}}""")
    pg.focus('#g-help > summary');pg.keyboard.press('Enter');pg.wait_for_timeout(1200)
    kb=pg.evaluate("()=>({open:document.getElementById('g-help').open,frame:!!document.querySelector('#g-help iframe')})")
    fr=frame_of(pg,'g-help');h2=fr.evaluate("()=>{const h=document.querySelector('.card.guide>h2');return h?h.textContent:null}")
    report('every block title is a button at least 44 px tall that opens the block from the keyboard (Enter), every frame has a title, and the heading stays in the frame for screen readers',a11y['sums'] and a11y['titles'] and kb['open'] and kb['frame'] and h2 and len(h2)>3,f'{a11y} {kb} {h2!r}')
    c3.close()
    # ---- 13. the Guide's secondary text is darker (about 8:1 light, 9:1 dark), without weakening high contrast
    MUTED="""()=>{const lum=c=>{const m=c.match(/[\\d.]+/g).map(Number);const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(m[0])+0.7152*f(m[1])+0.0722*f(m[2])};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};const probe=document.createElement('span');probe.style.color='var(--muted)';(document.querySelector('.card.guide')||document.body).appendChild(probe);const mu=getComputedStyle(probe).color;probe.remove();
      const bg=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c&&!/rgba?\\(0, 0, 0, 0\\)|transparent/.test(c))return c}return matchMedia('(prefers-color-scheme: dark)').matches?'rgb(24,33,37)':'rgb(255,255,255)'};
      let n=0,worst=99;document.querySelectorAll('.card.guide *').forEach(e=>{if(!e.offsetParent)return;if(![...e.childNodes].some(x=>x.nodeType===3&&x.textContent.trim()))return;if(getComputedStyle(e).color!==mu)return;const r=ratio(mu,bg(e));n++;worst=Math.min(worst,r)});
      return {mu,n,worst:+worst.toFixed(2)}}"""
    leg={}
    for scheme in ('light','dark'):
        for mode,init in (('flat','window.GF_FLAT=true'),('framed','window.GF_FRAMES=true')):
            c,q=ctxpage(init,1100,scheme);q.wait_for_timeout(600)
            if mode=='flat':leg[(scheme,mode)]=q.evaluate(MUTED)
            else:
                for cid in ('g-play','g-score','g-batch','g-real'):open_card(q,cid)
                rs=[frame_of(q,cid).evaluate(MUTED) for cid in ('g-play','g-score','g-batch','g-real')];leg[(scheme,mode)]={'mu':rs[0]['mu'],'n':sum(r['n'] for r in rs),'worst':min(r['worst'] for r in rs)}
            c.close()
    report('the Guide\'s secondary text is at least 7:1 against its background in light and dark, in the flat and the framed Guide (the rest of the game is about 5.6:1)',all(v['n']>20 and v['worst']>=7 for v in leg.values()),{f'{k[0]} {k[1]}':(v['mu'],v['n'],v['worst']) for k,v in leg.items()})
    c,q=ctxpage("window.GF_FLAT=true",1100,'light')
    hc=q.evaluate("""()=>{const out={};for(const s of ['light','dark']){document.documentElement.dataset.contrast='high';document.documentElement.dataset.scheme=s;const p=document.createElement('span');p.style.color='var(--muted)';document.querySelector('.card.guide').appendChild(p);const g=getComputedStyle(p).color;p.remove();
      const q=document.createElement('span');q.style.color='var(--muted)';document.body.appendChild(q);const o=getComputedStyle(q).color;q.remove();out[s]=[g,o]}return out}""");c.close()
    report('in the high-contrast setting the Guide keeps the game\'s own (darker still) text colour, light and dark: the Guide change does not weaken it',all(v[0]==v[1] for v in hc.values()),hc)
    # ---- 11. legibility on real pixels: a frame is the colour of the card around it
    from PIL import Image
    import io
    pix=[]
    for scheme in ('light','dark'):
        c,q=ctxpage("window.GF_FRAMES=true",1100,scheme);q.wait_for_timeout(1000)
        q.evaluate("()=>{const f=document.querySelector('iframe[data-card=\"g-play\"]'),s=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gf-stick'))||0;window.scrollTo(0,f.getBoundingClientRect().top+scrollY-s-40)}");q.wait_for_timeout(500)   # clear of the sticky bars, so the samples are the frame and the card, not the bars
        r=q.evaluate("()=>{const b=document.querySelector('iframe[data-card=\"g-play\"]').getBoundingClientRect();return {x:b.right,y:b.top+14}}")
        im=Image.open(io.BytesIO(q.screenshot())).convert('RGB');ins=im.getpixel((int(r['x']-16),int(r['y'])));out=im.getpixel((int(r['x']+10),int(r['y'])))
        pix.append((scheme,ins,out,max(abs(a-b2) for a,b2 in zip(ins,out))));c.close()
    report('in light and dark, the background inside a frame is the colour of the card around it (compared on real pixels, within 6 of 255 per channel), so there is no box of another shade',all(d<=6 for *_,d in pix),pix)
    # the page set to dark in its settings, the system light, and the frames unable to read storage (how a sandboxed viewer behaves): the frames must still match the page
    HAND="window.GF_FRAMES=true;if(window!==window.top){Object.defineProperty(window,'localStorage',{get(){throw new DOMException('denied','SecurityError')}});}else{try{localStorage.setItem('vc_a11y',JSON.stringify({theme:'dark',size:'125'}))}catch(e){}}"
    c,q=ctxpage(HAND,1100,'light');q.wait_for_timeout(600);open_card(q,'g-theory');fr=frame_of(q,'g-theory')
    hand=fr.evaluate("()=>({scheme:document.documentElement.dataset.scheme,size:document.documentElement.dataset.size,blocked:(()=>{try{localStorage.getItem('x');return false}catch(e){return true}})(),title:(()=>{const h=document.querySelector('.card.guide h2');return h?Math.round(h.getBoundingClientRect().width):-1})()})")
    parent_=q.evaluate("()=>({scheme:document.documentElement.dataset.scheme,size:document.documentElement.dataset.size})")
    q.evaluate("()=>{const f=document.querySelector('iframe[data-card=\"g-theory\"]'),s=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gf-stick'))||0;window.scrollTo(0,f.getBoundingClientRect().top+scrollY-s-40)}");q.wait_for_timeout(500)
    rr=q.evaluate("()=>{const b=document.querySelector('iframe[data-card=\"g-theory\"]').getBoundingClientRect();return {x:b.right,y:b.top+10}}")
    im=Image.open(io.BytesIO(q.screenshot())).convert('RGB');ins=im.getpixel((int(rr['x']-16),int(rr['y'])));out=im.getpixel((int(rr['x']+8),int(rr['y'])))
    q.evaluate("()=>{document.documentElement.dataset.scheme='light';document.documentElement.dataset.size='100'}");q.wait_for_timeout(700)
    live=fr.evaluate("()=>({scheme:document.documentElement.dataset.scheme,size:document.documentElement.dataset.size})");c.close()
    report('a page set to dark (and larger text) in its settings, on a light system, with frames that cannot read storage: the frame still takes the page\'s settings, matches the card behind it pixel for pixel, and follows a change made while it is open',
      hand['scheme']=='dark' and hand['size']=='125' and hand['blocked'] and parent_['scheme']=='dark' and max(abs(a-b2) for a,b2 in zip(ins,out))<=6 and live['scheme']=='light' and live['size']=='100',{'frame':hand,'parent':parent_,'pixels':(ins,out),'after change':live})
    report('a block\'s title appears once: the row in the page; the frame keeps its own heading for screen readers only (clipped to 1 px)',hand['title']<=1,hand['title'])
    # the list is one card with a row per block: a line saying what is in it, a chevron, a hairline between rows, no box inside a box for the row itself
    c,q=ctxpage("window.GF_FRAMES=true",1100);q.wait_for_timeout(600)
    ls=q.evaluate("""()=>{const l=document.querySelectorAll('#tp-guide .gframe-list'),rows=[...document.querySelectorAll('#tp-guide .gframe-list > details.gframe')];
      return {lists:l.length,rows:rows.length,hints:rows.map(r=>(r.querySelector('.gframe-h')||{textContent:''}).textContent.length),chev:rows.every(r=>getComputedStyle(r.querySelector('summary'),'::after').content!=='none'),
        borders:rows.map(r=>[getComputedStyle(r).borderTopWidth,getComputedStyle(r).borderLeftWidth,getComputedStyle(r).borderRadius]),title:rows[0].querySelector('.gframe-t').textContent}}""");c.close()
    report('the framed Guide is one card with a row per block; each row has a line saying what is in the block (not empty, under 60 characters), a chevron, and only a hairline above it (no box around a row, no corner radius)',
      ls['lists']==1 and ls['rows']==len(flat_cards) and all(0<h<=60 for h in ls['hints']) and ls['chev'] and ls['borders'][0][0]=='0px' and all(b2[0]=='1px' for b2 in ls['borders'][1:]) and all(b2[1]=='0px' and b2[2]=='0px' for b2 in ls['borders']),ls)
    # no button or field is cut off at the edge of its frame (the check above allows 1 px; this one allows none)
    clip=[]
    for w in (320,390,768,1280):
        c,q=ctxpage("window.GF_FRAMES=true",w);q.wait_for_timeout(500)
        for cid,_ in flat_cards:open_card(q,cid)
        for cid,_ in flat_cards:
            n=frame_of(q,cid).evaluate("()=>{const W=document.documentElement.clientWidth;return [...document.querySelectorAll('button,input,select,summary,details.about')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>W+0.01||e.getBoundingClientRect().left<-0.01)).map(e=>(e.id||e.tagName)+':'+Math.round(e.getBoundingClientRect().right)+'/'+W)}")
            if n:clip.append((w,cid,n[:2]))
        c.close()
    report('no button, field or box is cut off at the edge of its frame, in any block, from 320 to 1280 px',not clip,clip[:2])
    # ---- 12. the bars stay on screen
    STICK="""()=>{const n=document.querySelector('nav.gframe-nav'),t=document.querySelector('.room>.tabs'),nr=n.getBoundingClientRect(),tr=t.getBoundingClientRect();return {navTop:Math.round(nr.top),navBottom:Math.round(nr.bottom),tabsTop:Math.round(tr.top),tabsBottom:Math.round(tr.bottom),tabsSticky:getComputedStyle(t).position==='sticky',stick:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gf-stick'))||0,vh:innerHeight}}"""
    sticky={}
    for mode,init in (('framed','window.GF_FRAMES=true'),('flat','window.GF_FLAT=true')):
        for w in (1100,390):
            c,q=ctxpage(init,w);q.wait_for_timeout(800)
            if mode=='framed':
                for cid in ('g-play','g-theory','g-dir'):open_card(q,cid)
            q.evaluate("()=>window.scrollTo(0,document.documentElement.scrollHeight*0.4)");q.wait_for_timeout(400);r=q.evaluate(STICK)
            q.evaluate("()=>window.scrollTo(0,0)");q.wait_for_timeout(200)
            q.evaluate("()=>window.scrollTo(0,document.documentElement.scrollHeight*0.45)");q.wait_for_timeout(300)
            q.click("nav.gframe-nav button:has-text('Glossary')");q.wait_for_timeout(300)
            prev=-1;same=0
            for _ in range(40):
                y=q.evaluate('()=>Math.round(scrollY)');same=same+1 if y==prev else 0;prev=y
                if same>=4:break
                q.wait_for_timeout(150)
            r['glossTop']=q.evaluate("()=>Math.round(document.getElementById('g-gloss').getBoundingClientRect().top)");sticky[(mode,w)]=r;c.close()
    # the bar scrolls sideways on a phone, and every button, the last one included, can be brought on screen and used
    c,q=ctxpage("window.GF_FRAMES=true",360);q.wait_for_timeout(600)
    reach=q.evaluate("""()=>{const n=document.querySelector('nav.gframe-nav'),bs=[...n.querySelectorAll('button')];n.scrollLeft=0;const sc=getComputedStyle(n).overflowX;const out={scrolls:(sc==='auto'||sc==='scroll')&&n.scrollWidth>n.clientWidth,n:bs.length};
      bs.forEach(b=>b.scrollIntoView({block:'nearest',inline:'nearest'}));const last=bs[bs.length-1].getBoundingClientRect(),nr=n.getBoundingClientRect();out.lastVisible=last.left>=nr.left-1&&last.right<=nr.right+1;out.h=Math.round(nr.height);return out}""")
    c.close()
    report('on a phone the block bar is one row that scrolls sideways (not several rows taking the screen), it holds the story button, every block and the one-page switch, and its last button can be brought on screen',reach['scrolls'] and reach['n']==len(flat_cards)+2 and reach['lastVisible'] and reach['h']<=64,reach)
    ok=True;det={}
    for (mode,w),r in sticky.items():
        wide=w>520
        good=(r['navBottom']<=r['vh'] and r['navTop']>=-1 and (r['tabsSticky']==wide) and ((r['tabsTop']==0 and abs(r['navTop']-r['tabsBottom'])<=2) if wide else r['navTop']==0) and r['stick']>=r['navBottom']-1 and r['stick']-3<=r['glossTop']<=r['stick']+60)
        ok=ok and good;det[f'{mode} {w}']=(r['navTop'],r['tabsSticky'],r['stick'],r['glossTop'])
    report('after scrolling a long way the block bar is still on screen, in the framed and the flat Guide; on a wide screen the tab bar stays too with the block bar just under it, on a phone only the block bar stays; and a jump from the bar lands below the bars, not under them',ok,det)
    b.close()
# ---- 9. weight
feature=os.path.getsize(os.path.join(SRC,'js','28g-guide-frames.js'))+os.path.getsize(os.path.join(SRC,'css','19-guide-frames.css'))
report('the Guide-in-frames feature is under 16 KB of source in all (its script and stylesheet: frames, sticky bar, descriptions, settings handoff, darker text); the frames are built from the page itself, not stored once per block',feature<16*1024,f'{feature:,} bytes')
report('no page errors, in the page or in any frame',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
