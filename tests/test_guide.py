"""The Guide, the Updates and the References tell the truth about the game as it plays now:
numbers in the text come from the rules, nothing stale is left, every citation points at the right source, and every tab stays readable."""
import os,re,tempfile
from playwright.sync_api import sync_playwright
from common import *
html=open(os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html'),encoding='utf-8').read()
hook="window.__vc={flowCalc,";assert html.count(hook)==1
scratch=os.path.join(tempfile.gettempdir(),'gf_guide_scratch.html')
open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={OFF,REFS,OPTS,flowCalc,"))
SCR='file://'+scratch
CHK="""()=>{const W=document.documentElement.clientWidth;let out=0;document.querySelectorAll('.tpanel:not([hidden]) *').forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&b.right>W+1&&!e.closest('.scroll,.tblwrap,table,nav.gframe-nav'))out++;});
 const parse=s=>{let m=s.match(/rgba?\\(([^)]+)\\)/);if(m){const a=m[1].split(/[ ,\\/]+/).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};m=s.match(/color\\(srgb ([^)]+)\\)/);if(m){const a=m[1].split(/[ \\/]+/).map(Number);return {r:a[0]*255,g:a[1]*255,b:a[2]*255,a:a.length>3?a[3]:1}};return {r:0,g:0,b:0,a:0}};
 const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
 const bgOf=e=>{let n=e;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c.a>0.9)return c;n=n.parentElement}return {r:255,g:255,b:255}};
 let worst=99,minf=99;document.querySelectorAll('.tpanel:not([hidden]) *').forEach(e=>{if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;if(e.closest('details:not([open])')&&!e.matches('summary')&&!e.closest('summary'))return;const fg=parse(getComputedStyle(e).color),bg=bgOf(e),l1=lum(fg),l2=lum(bg),cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);if(cr<worst)worst=cr;minf=Math.min(minf,parseFloat(getComputedStyle(e).fontSize));});
 return {out,scroll:document.documentElement.scrollWidth>W,worst:+worst.toFixed(1),minf:+minf.toFixed(1)}}"""
def pct(x):return f'{round(x*100)}%'
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':900});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:120]))
    pg.goto(SCR);pg.wait_for_timeout(600)
    OFF=pg.evaluate("window.__vc.OFF");refs=pg.evaluate("window.__vc.REFS.map(r=>({k:r.k,u:r.u,s:r.s,q:r.q,o:r.o,t:r.t}))")
    pg.click('#expAll') if False else None
    # ---------------- the Guide
    pg.click('#tab-guide');pg.wait_for_timeout(300);pg.click('#expAll');pg.wait_for_timeout(200)
    guide=pg.inner_text('#tp-guide');play=pg.inner_text('#tp-play');pg.click('#tab-story');pg.wait_for_timeout(150);story=pg.inner_text('#tp-story');pg.click('#tab-guide');pg.wait_for_timeout(150)
    disc=f"{pct(OFF['discs'][0])}, {pct(OFF['discs'][1])} or {pct(OFF['discs'][2])}"
    rule=f"over {OFF['months']} months, October to December, at {disc} off"
    gl=pg.evaluate("[...document.querySelectorAll('#g-gloss dt')].map(d=>[d.textContent.trim(),d.nextElementSibling.textContent.trim()])")
    clo=dict(gl).get('Closeout','')
    report('the closeout numbers in the Ground rules and the glossary are the rules\' own constants (months, the three discounts, the off-season share)',rule in guide and f"{OFF['months']} months, October to December, at {disc} off" in clo and f"about {pct(OFF['share'])} of an in-season month" in guide,f"{rule}; off-season share {pct(OFF['share'])}")
    stale=[x for x in ['Bikes left at year end are cleared at a heavy discount','Leftover stock is cleared at year end at a heavy discount','officially the steepest public street','a tenth of a mile','named for the steepest street in America',"n'at",'setup fee','Setup fee','setup and change fees'] if x in guide or x in play or x in story]
    need=['the game stops and asks what to do with them','compares your opening plan with what actually happened','Both tracks stop at the end of September','The same trade-off, one last time','Errors on the two bikes are separate','See it:','Pooling. Combining things also steadies them','See it on your own year','shows what your order was worth against every other order size','Then open What it was worth','The Pooling card in the Design room shows what it does','In the Analyst Track the one decision the board comments on is a closeout','explains the end-of-season choice about leftover bikes','what each closeout would earn against dumping','open the Pooling card to see how each option','read each choice before you dump them','open Plan against what happened']
    miss=[x for x in need if x.lower() not in guide.lower()]
    report('the Guide describes everything built since it was last written: the stop, the plan against what happened, the closeout in both tracks, the five ideas that gained a paragraph, Help levels and Tips',not miss,f'missing {miss}' if miss else f'{len(need)} statements found')
    report('the Guide no longer has the company card, and its jump bar leads back to the story',not pg.evaluate("!!document.querySelector('#tp-guide #g-company')") and 'The story' in pg.evaluate("[...document.querySelectorAll('#tp-guide .jump button')].map(b=>b.textContent.trim())") and 'The company' not in pg.evaluate("[...document.querySelectorAll('#tp-guide .jump button')].map(b=>b.textContent.trim())"))
    terms=['Closeout','Dump','Plan against what happened','Typical forecast error','Risk pooling','Postponement','Best order in hindsight','Lost margin','Leftover loss']
    names=[g[0] for g in gl]
    report('the glossary has the nine new terms exactly once each, and the two changed definitions say what they now mean',all(names.count(t)==1 for t in terms) and 'A closeout sells some at a discount first' in dict(gl)['Clearance price'] and 'closeout (both tracks)' in dict(gl)['Board verdicts'],f'{len(names)} terms')
    # the guide's description of the off-season demand agrees with what the game's own end card offers
    pg.goto(PREVIEW);pg.wait_for_timeout(450)
    pg.evaluate("()=>{window.__vc.newGame({events:false,help:2,seed:'overstock1',track:'analyst',fire:false});window.__vc.render();}");pg.wait_for_timeout(200);pg.evaluate(SETUP);pg.wait_for_timeout(200)
    pg.click('#advAll');pg.wait_for_timeout(300)
    opts=pg.evaluate("[...document.querySelectorAll('#eoT option')].map(o=>o.textContent)");mu=pg.evaluate("window.__vc.G().D.T.mu")
    rates=[float(re.search(r'about ([\d.]+)k a month',o).group(1)) for o in opts if 'Closeout' in o]
    report('the card the player sees offers exactly the three discounts the Guide states, and the off-season demand rises with the discount from about the stated share of a normal month',[round(float(re.search(r'at (\d+)% off',o).group(1))) for o in opts if 'Closeout' in o]==[round(x*100) for x in OFF['discs']] and rates==sorted(rates) and rates[0]>=mu*OFF['share']-0.06,f"options {opts[1:]}, normal month {mu:.1f}k x {pct(OFF['share'])} = {mu*OFF['share']:.1f}k")
    # ---------------- the Updates
    pg.goto(SCR);pg.wait_for_timeout(500);pg.click('#tab-changes');pg.wait_for_timeout(300)
    ent=pg.evaluate("[...document.querySelectorAll('#tp-changes details.about')].map(d=>({t:d.querySelector('summary').textContent.trim(),open:d.open,why:d.textContent.includes('Why.'),where:d.textContent.includes('Where.'),src:[...d.querySelectorAll('p.tag2 a')].map(a=>[a.textContent.trim().slice(0,40),a.href])}))")
    expected=['Plain-English notes, and your plan against what happened','A stop at the end of September, and the closeout in both tracks','The Pooling card','Even spacing on every screen','The story: a new start, in its own tab','What it was worth: your order against every other order size','The supplier fee is now the sign-up fee',"Corrections from a check of the game's arithmetic",'Chart tooltips stay inside the chart','The people have faces','Kenny coaches, Rosa plans','How full are your suppliers?','Through the course\u2019s eyes','Port strikes can follow a waiting line','A guide card on batch size and setup cost','Production runs can have a setup cost',"The supplier's side of your year",'A guide calculator for contracts','The Guide opens one block at a time','The Updates tab is grouped by sprint','A guide calculator for the textbook contracts','Your bikes under the textbook contracts','A buyback contract, with a difficulty slider','The Planner checked, and kept up with the added settings','A revenue-share contract, under the same setting','Loose ends tied up: contract advice, the Guide and the plan','The Play tab stacks the track choice above the settings, and Start stays in reach','A guide block on vendor-managed inventory',"Real bike makers' inventory turns, beside yours",'A guide block on the order-up-to model','Setup costs, finished: spot buys, the how-full views and the Planner','Practice problems from your own year','More practice problems, and a copy button','Yearly objectives, debriefs and challenge goals','A safety net for the product registry','The product registry','The Crossover: a third bike that sells all year','Fold the boxes of the Production room, and a clearer Crossover']
    report('the Updates list has 58 entries in order, the thirty-eight new ones last, each with a Why and a Where, and the newest three open',len(ent)==58 and all(f'Update {21+i}: {t}' in ent[20+i]['t'] for i,t in enumerate(expected)) and all(e['why'] and e['where'] for e in ent) and [e['open'] for e in ent[-3:]]==[True]*3 and not any(e['open'] for e in ent[:20]) and all(any(c in e['t'] for c in ('Both tracks','Analyst Track','Director Track')) for e in ent),f"{len(ent)} entries; last: {ent[-1]['t'][:60]}")
    # the closeout entry quotes the same numbers
    pg.click('#chgOpen');pg.wait_for_timeout(200);upd=pg.inner_text('#tp-changes')
    report('the closeout entry in the Updates quotes the rules\' own numbers and says that dumping leaves results unchanged',rule in upd and 'If you dump, results are exactly as before' in upd)
    story=ent[24]['src'];hrefs={r['k']:r['u'] for r in refs}
    want=[hrefs[k] for k in ['dd','canton','bud','aca','cx','hr','wesa13','acanow']]
    report('the story entry lists its eight sources, and each link goes to the right reference',[x[1] for x in story]==want,str([x[0] for x in story][:3]))
    # ---------------- the References
    rl=pg.evaluate("[...document.querySelectorAll('#g-refs li')].map((li,i)=>({id:li.id,href:li.querySelector('a').href,rel:li.querySelector('a').rel,tgt:li.querySelector('a').target,sup:li.querySelector('.tag2').textContent.includes('Supports:'),chips:[...li.querySelectorAll('.chip')].map(c=>c.textContent.trim())}))")
    new=rl[30:38];newer=rl[38:]
    okfmt=len(rl)==len(refs)==54 and all(r['id']==f'ref-{i+1}' and r['rel']=='noopener noreferrer' and r['tgt']=='_blank' and r['sup'] and r['href'].startswith('https://') for i,r in enumerate(rl))
    status=[r['chips'][-1] for r in new]
    status2=[r['chips'][-1] for r in newer]
    report('the reference list has 54 numbered sources; each opens in a new tab safely; the eight sources added for the story, the seven added for the real-world examples, the two added for the port queue and the one added for the e-bike weights and the one for the dealer margin were all opened and say "Opened and checked"',okfmt and status==['Opened and checked']*8 and status2==['Opened and checked']*16,str(status)+str(status2))
    s=lambda k:next(r for r in refs if r['k']==k)['s']
    facts=[('canton','213 feet'),('canton','21 feet'),('canton','37%'),('canton','steepest officially recorded'),('dd','50-mile'),('dd','13 of the steepest hills'),('dd','dismounting'),('bud','half-mile oval'),('aca','Tuesday and Wednesday'),('aca','April to September'),('acanow','Tuesday Night and Wednesday Night'),('acanow','April to July'),('cx','mud'),('cx','Riverview Park'),('hr','Healthy Ride'),('hr','400 cyclists'),('wesa13','continuous forward motion'),('wesa13','cobblestones'),('wesa13','front wheel'),('wesa13','one-tenth of a mile')]
    bad=[f for f in facts if f[1] not in s(f[0])]
    report('what each new source is cited for contains the figure the story uses (grade and lengths, 50 miles, 13 hills, the no-stopping rule, the track, race nights in 2013 and 2026, mud, Riverview Park, bike-share, cobblestones, the lifting front wheel, and the one source that gives a different length)',not bad,str(bad) if bad else f'{len(facts)} figures present')
    # every citation in the Guide and Play tab resolves to the right reference, and each new source is cited somewhere
    pg.click('#tab-play');pg.wait_for_timeout(200);c1=pg.evaluate("[...document.querySelectorAll('#tp-play sup.ref a')].map(a=>[a.textContent,a.href])");pg.click('#tab-story');pg.wait_for_timeout(200);c1+=pg.evaluate("[...document.querySelectorAll('#tp-story sup.ref a')].map(a=>[a.textContent,a.href])")
    pg.click('#tab-guide');pg.wait_for_timeout(200);c2=pg.evaluate("[...document.querySelectorAll('#tp-guide sup.ref a')].map(a=>[a.textContent,a.href])")
    cites=c1+c2;badc=[c for c in cites if not (re.fullmatch(r'\[(\d+)\]',c[0]) and 1<=int(c[0][1:-1])<=len(rl) and rl[int(c[0][1:-1])-1]['href']==c[1])]
    used={int(c[0][1:-1]) for c in cites}|{int(re.search(r'\[(\d+)\]',x[0]).group(1)) if re.search(r'\[(\d+)\]',x[0]) else 0 for e in ent for x in e['src']}
    unused=[n for n in range(31,39) if n not in used and n not in {rl.index(r)+1 for r in rl if r['href'] in [x[1] for x in story]}]
    report('every numbered citation in the Story, Play and Guide tabs points at the reference with that number, and each of the eight new sources is cited',not badc and not unused,f'{len(cites)} citations; bad {badc[:2]}; unused {unused}')
    # ---------------- readability of every tab at five combinations
    rows=[];allok=True
    for w,scheme,size in ((1280,'dark','100'),(768,'light','100'),(390,'light','100'),(390,'dark','150'),(320,'dark','100')):
        ctx=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);q=ctx.new_page();e2=[];q.on('pageerror',lambda e:e2.append(str(e)[:100]))
        q.goto(PREVIEW);q.wait_for_timeout(450);q.evaluate("s=>{document.documentElement.dataset.size=s}",size);q.wait_for_timeout(150)
        for tab,openbtn in (('story',None),('play',None),('guide','#expAll'),('changes','#chgOpen')):
            q.click('#tab-'+tab);q.wait_for_timeout(250)
            if openbtn:q.click(openbtn);q.wait_for_timeout(200)
            r=q.evaluate(CHK);k=1.5 if size=='150' else 1
            good=r['out']==0 and not r['scroll'] and r['worst']>=4.5 and r['minf']>=12*k-0.01 and not e2
            allok&=good
            if not good:rows.append(f"{w}px {scheme} {size}% {tab}: contrast {r['worst']}, smallest {r['minf']}px, past edge {r['out']}, scroll {r['scroll']}")
        ctx.close()
    report('readability: the Story, Play, Guide (all ideas open) and Updates (all entries open) tabs at five size, colour and text-size combinations have nothing past the edge, contrast of at least 4.5:1, text of at least 12px (18px at 150%) and no sideways scroll',allok,'; '.join(rows[:3]) or '20 views checked')
    # no stale wording anywhere a player reads, rooms included: the supplier fee is the sign-up fee everywhere
    new_game(pg,'analyst',url=SCR);prod=pg.inner_text('body')
    pg.evaluate("()=>{window.__vc.runToEnd();window.__vc.render();}");pg.wait_for_timeout(200);pg.click('#close');pg.wait_for_selector('#nxt',timeout=5000);board=pg.inner_text('body')
    rooms_bad=[w for t,w in ((prod,'Production room'),(board,'Board room')) if re.search(r'\bset-?up\b',t,re.I)]
    report('no stale wording is left in the Story, Play, Guide, Production room or Board room (the old leftover rule, the old Canton claims, a tenth of a mile, "n\'at", and "setup fee", now the sign-up fee everywhere)',not stale and not rooms_bad and 'Sign-up fee' in prod and 'Sign-up and change fees' in board,f"stale {stale}; setup left in {rooms_bad}; sign-up shown in production: {'Sign-up fee' in prod}, board: {'Sign-up and change fees' in board}")
    report('no page errors',not errs,str(errs[:2]))
    b.close()
finish()
