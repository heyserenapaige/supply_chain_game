"""The company story (Guide tab): Kenny's quote and backstory read correctly, state only facts that were checked against sources, and stay readable at every size and colour scheme."""
from playwright.sync_api import sync_playwright
from common import *
CHK="""(sel)=>{const W=document.documentElement.clientWidth,c=document.querySelector(sel);let out=0;c.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&b.right>W+1)out++;});
 const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);const a=m[1].split(/[ ,\\/]+/).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};
 const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
 const bgOf=e=>{let n=e;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c.a>0.9)return c;n=n.parentElement}return {r:255,g:255,b:255}};
 let worst=99,minf=99;c.querySelectorAll('*').forEach(e=>{if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const fg=parse(getComputedStyle(e).color),bg=bgOf(e),l1=lum(fg),l2=lum(bg),cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);if(cr<worst)worst=cr;minf=Math.min(minf,parseFloat(getComputedStyle(e).fontSize));});
 const k=[...c.children].filter(e=>e.getBoundingClientRect().height>0),g=[];for(let i=1;i<k.length;i++)g.push([k[i-1].tagName,k[i].tagName,Math.round(k[i].getBoundingClientRect().top-k[i-1].getBoundingClientRect().bottom)]);
 return {out,scroll:document.documentElement.scrollWidth>W,worst:+worst.toFixed(1),minf:+minf.toFixed(1),gaps:g,quotes:[...c.querySelectorAll('.gfquote')].map(q=>({t:[...q.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim(),a:(q.querySelector('span')||{}).textContent||''}))}}"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
    pg.goto(PREVIEW);pg.wait_for_timeout(500);page=pg.content()
    txt=pg.inner_text('#g-company')
    report('Kenny\'s quote is "Yinz want a bike that climbs Canton? I live at the bottom of Canton. We\'ll test it on Canton." and "n\'at" appears nowhere in the game',
           "Yinz want a bike that climbs Canton? I live at the bottom of Canton. We'll test it on Canton." in txt and "n'at" not in page and "n\u2019at" not in page and "n&#39;at" not in page and "n&rsquo;at" not in page)
    facts=['37 percent grade','only a few hundred feet','13 of the steepest hills','about 50 miles','without stopping or stepping off the bike','Bud Harris Cycling Track','Highland Park','cyclocross','Dirty Dozen','steepest officially recorded street in America']
    miss=[f for f in facts if f not in txt]
    report('the backstory states only checked facts: Canton Avenue\'s steepest stretch (not its whole length) at 37 percent and its length, the Dirty Dozen (13 hills, about 50 miles, a finish means no stopping or stepping off), the Bud Harris track in Highland Park, cyclocross, and "officially recorded" for the steepest street',not miss,f'missing {miss}' if miss else f'{len(facts)} facts present')
    report('Kenny races and looks for an edge: his own advantages are described, and the story ties them to lead time (the late cranks) and to the design menu',all(w in txt for w in ['went looking for edges','lowered his gearing','arrived two days after the race','design menu','Thinking up the edges is his job']))
    report('the story is fiction about a real place and event, and says so: the card still ends by calling the company fictional, and Kenny is the only invented racer',txt.strip().endswith('A fictional company, made for this practice sim.') and 'Danny Chew' not in txt and 'Chew' not in txt)
    # ---- the story is the first tab, the game opens on it, and its buttons lead to Play and the Guide
    tabs=pg.evaluate("[...document.querySelectorAll('[role=tab]')].map(t=>[t.id,t.getAttribute('aria-selected')])")
    report('the menu runs Story, Guide, Play, Updates, Trophies, Compare, and the game opens on Story; the company story is in it and no longer in the Guide',[x[0] for x in tabs]==['tab-story','tab-guide','tab-play','tab-changes','tab-trophies','tab-compare'] and tabs[0]==['tab-story','true'] and all(x[1]=='false' for x in tabs[1:]) and pg.evaluate("!document.querySelector('#tp-story').hidden&&!!document.querySelector('#tp-story #g-company')&&!document.querySelector('#tp-guide #g-company')") and 'The company' not in pg.inner_text('#tp-guide').split('Ground rules')[0],str([t[0] for t in tabs]))
    bar=pg.evaluate("[...document.querySelectorAll('#tp-story .storybar')].map(b=>[...b.querySelectorAll('button')].map(x=>x.textContent.trim()))")
    gaps=pg.evaluate("(()=>{const p=document.querySelector('#tp-story'),k=[...p.children].map(e=>e.getBoundingClientRect());return [Math.round(k[1].top-k[0].bottom),Math.round(k[2].top-k[1].bottom)]})()")
    report('the story has a row of buttons above and below it (Start playing, Read the Guide), 24px from the story card, and no Resume button when nothing is saved',bar==[['Start playing','Read the Guide']]*2 and gaps==[24,24],f'{bar}; gaps {gaps}')
    outs=[]
    for lab,expect in (('Start playing','tab-play'),('Read the Guide','tab-guide')):
        pg.click('#tab-story');pg.wait_for_timeout(100);pg.click(f"#tp-story .storybar button:has-text('{lab}') >> nth=0");pg.wait_for_timeout(150)
        outs.append((lab,pg.evaluate("document.querySelector('[role=tab][aria-selected=true]').id")==expect and pg.evaluate("window.scrollY")==0))
    pg.click('#tab-story');pg.wait_for_timeout(100);pg.evaluate("window.scrollTo(0,document.body.scrollHeight)");pg.click("#tp-story .storybar >> nth=1 >> button:has-text('Read the Guide')");pg.wait_for_timeout(150)
    outs.append(('the lower Read the Guide button',pg.evaluate("document.querySelector('[role=tab][aria-selected=true]').id")=='tab-guide'))
    pg.click('#tab-play');pg.wait_for_timeout(100);pg.click('#toCompany');pg.wait_for_timeout(150)
    outs.append(('Read the company story (Play tab)',pg.evaluate("document.querySelector('[role=tab][aria-selected=true]').id")=='tab-story'))
    pg.click('#tab-guide');pg.wait_for_timeout(100);pg.click("#tp-guide .jump button:has-text('The story')");pg.wait_for_timeout(150)
    outs.append(('The story (Guide tab)',pg.evaluate("document.querySelector('[role=tab][aria-selected=true]').id")=='tab-story'))
    report('every button leads where it says, and the page is back at the top: Start playing goes to Play, Read the Guide to the Guide (top and bottom rows), and the Play and Guide tabs link back to the story',all(o[1] for o in outs),str(outs))
    pg.click('#tab-play');pg.focus('#tab-play');pg.keyboard.press('ArrowLeft');pg.wait_for_timeout(100);k1=pg.evaluate("document.activeElement.id");pg.keyboard.press('ArrowLeft');pg.wait_for_timeout(100);k2=pg.evaluate("document.activeElement.id");pg.keyboard.press('End');pg.wait_for_timeout(100);k3=pg.evaluate("document.activeElement.id");pg.keyboard.press('Home');pg.wait_for_timeout(100);k4=pg.evaluate("document.activeElement.id")
    report('keyboard: Left from Play moves to Guide, then Story; End goes to Compare and Home back to Story',[k1,k2,k3,k4]==['tab-guide','tab-story','tab-compare','tab-story'],str([k1,k2,k3,k4]))
    # a saved game puts a Resume button first, and it really resumes
    pg.evaluate("()=>{window.__vc.newGame({events:false,help:1,seed:'resume1',track:'analyst',fire:false});window.__vc.render();}");pg.wait_for_timeout(300);pg.reload();pg.wait_for_timeout(600)
    opened=pg.evaluate("document.querySelector('[role=tab][aria-selected=true]').id");rc=pg.locator('#tp-play #resume').count();pg.click('#tab-story');pg.wait_for_timeout(150)
    bar2=pg.evaluate("[...document.querySelectorAll('#tp-story .storybar')].map(b=>[...b.querySelectorAll('button')].map(x=>x.textContent.trim()))")
    pg.click("#tp-story .storybar >> nth=0 >> button:has-text('Resume your saved game')");pg.wait_for_timeout(400)
    st=pg.evaluate("({phase:window.__vc.G().phase,h:(document.querySelector('.room h2')||{}).textContent,seed:window.__vc.G().cfg.seed})")
    report('with a saved game the game opens on Play, with its Resume card at the top; the Story still offers Resume first (Resume your saved game, Go to Play, Read the Guide) and Resume carries straight on into that game',opened=='tab-play' and rc==1 and bar2==[['Resume your saved game','Go to Play','Read the Guide']]*2 and st['phase']!='start' and 'Design room' in (st['h'] or ''),f"opened on {opened}; {bar2[0]} -> {st}")
    pg.evaluate("()=>{try{localStorage.clear()}catch(e){}}")
    pg.goto(PREVIEW);pg.wait_for_timeout(500)   # back to the start screen, with nothing saved
    heads=pg.evaluate("[...document.querySelectorAll('#g-company h3')].map(h=>h.textContent.trim())")
    origin=txt.split('Kenny Dombrowski, frame builder and racer')[0].split('How it started')[1]
    report('the story starts in the classroom: the sections run How it started, then Kenny, then Six years on, then The people you will meet, and the group project is described once, not twice',heads==['How it started','Kenny Dombrowski, frame builder and racer','Six years on','The people you will meet'] and txt.count('invent a company and defend it to the class')==1,str(heads))
    need=['robotics engineer','blue-collar','part you can hold','how things work','make it better','a thousand','a bike to build','a system to model','on time and at a price']
    miss2=[w for w in need if w not in origin]
    report('the origin shows what each admires in the other and what they share: Rosa the robotics engineer, Kenny the blue-collar fabricator; both loving how things work and how to make them better; one making it better by hand, one asking how to make a thousand; and the scaling problem',not miss2 and 'Rosa admired that' in origin and 'tickled them both' in origin,f'missing {miss2}' if miss2 else 'all present')
    qs=pg.evaluate("[...document.querySelectorAll('#g-company .gfquote')].map(q=>[[...q.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim(),q.querySelector('span').textContent.trim()])")
    report('each founder speaks about the other in the origin: Rosa on Kenny, Kenny on Rosa',any('Kenny can feel' in q[0] and q[1].startswith('Rosa') for q in qs) and any('Rosa asks' in q[0] and q[1].startswith('Kenny') for q in qs),str([q[1] for q in qs]))
    rows=[];allok=True
    for w,scheme,size in ((1280,'dark','100'),(768,'light','100'),(390,'light','100'),(390,'dark','150'),(320,'dark','100')):
        ctx=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);q=ctx.new_page();e2=[];q.on('pageerror',lambda e:e2.append(str(e)[:100]))
        q.goto(PREVIEW);q.wait_for_timeout(450);q.evaluate("s=>{document.documentElement.dataset.size=s}",size);q.wait_for_timeout(200);q.click('#tab-story');q.wait_for_timeout(350)
        r=q.evaluate(CHK,'#g-company');k=1.5 if size=='150' else 1
        # rhythm: 8px heading to its text; 16px between paragraphs and quotes; 24px before the character section (all scale with text size)
        rhythm=all(g[2]==round((24 if g[1]=='H3' else 8 if g[0] in('H3','H2') else 16)*k) for g in r['gaps'])
        good=r['out']==0 and not r['scroll'] and r['worst']>=4.5 and r['minf']>=12*k-0.01 and not e2 and rhythm and all(x['a'].strip() for x in r['quotes']) and len(r['quotes'])==5
        allok&=good;rows.append(f"{w}px {scheme} text {size}%: contrast {r['worst']}:1, smallest text {r['minf']}px, past edge {r['out']}, rhythm {sorted(set(g[2] for g in r['gaps']))} -> {'ok' if good else 'PROBLEM'}");ctx.close()
    report('layout and readability: nothing past the edge, contrast at least 4.5:1, text at least 12px (18px at 150%), an even rhythm (24px before each section, 8px under a heading, 16px between everything else), and all five quotes have an attribution',allok,' | '.join(rows))
    report('no page errors',not errs,str(errs[:2]))
    b.close()
finish()
