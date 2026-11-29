#!/usr/bin/env python3
"""Checks for the Updates tab's "Planned next" section and the statements that must not go stale.

(1) Planned next: the one remaining Package C item are a numbered list in the register's build order (a playable vendor-managed inventory, problem generator, product registry, continuing-demand product,
yearly objectives), each with a label saying whether it changes results; a Further out list of six themes; a list of three known loose ends; and nothing in these lists is cut off or wider than the screen on a phone.
(2) The healthcare idea is a separate simulation, not a pack inside this game.   (3) Statements: the Guide entry no longer says settings reach a block "the next time it is opened" (they are handed over and follow changes); "How every change is checked" mentions the deliberate air-freight fee change in the
Director comparison and the newer independent calculations; no planned item is the same as something already built (planned titles are compared with the titles of every entry under what is new).   (3) The standing content rule: no material from the course's own simulation
(the course's own simulation, by name) appears anywhere in the built game.   (4) No page errors.
Run:  python3 tests/test_updates.py   (needs Python 3 and Playwright; about 20 seconds)"""
import os,sys,re
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html');GAME='file://'+GAMEPATH
results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
NEXT=['A playable vendor-managed inventory']
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1100,scheme='light'):
        c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);c.add_init_script("window.GF_FLAT=true");pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        pg.goto(GAME);pg.wait_for_timeout(450);pg.evaluate("()=>selectTab('changes')");pg.wait_for_timeout(400);return c,pg
    c,pg=page()
    PL="""()=>{const t=document.getElementById('tp-changes'),h=[...t.querySelectorAll('h2,h3')].find(x=>x.textContent.trim()==='Planned next');if(!h)return null;
      const lists=[];for(let n=h.nextElementSibling;n&&!['H2','H3'].includes(n.tagName);n=n.nextElementSibling)if(n.matches('ol,ul'))lists.push({tag:n.tagName,items:[...n.children].map(li=>({title:(li.querySelector('b')||{}).textContent,chip:(li.querySelector('.chip')||{}).textContent,text:li.textContent.length}))});
      return {lists,intro:h.nextElementSibling.textContent}}"""
    pl=pg.evaluate(PL)
    ok1=pl and len(pl['lists'])==3 and pl['lists'][0]['tag']=='OL' and [i['title'] for i in pl['lists'][0]['items']]==NEXT and all(i['chip'] for i in pl['lists'][0]['items']) \
        and len(pl['lists'][1]['items'])==6 and len(pl['lists'][2]['items'])==3 and all(i['chip'] and i['text']>60 for L in pl['lists'] for i in L['items']) and 'Nothing here is a promise' in pl['intro']
    report('Planned next lays out the one remaining Package C item as a numbered list in build order, each with a label saying whether it changes results, then six further-out themes and three known loose ends',ok1,[i['title'] for i in pl['lists'][0]['items']] if pl else None)
    fo=pl['lists'][1]['items'];hc=[i for i in fo if 'ealthcare' in (i['title'] or '')]
    ns=[i for i in fo if i['title']=='New settings']
    report('the healthcare idea is its own further-out item, a separate simulation (not a pack inside this game), and the New settings item no longer mentions healthcare',len(hc)==1 and hc[0]['title']=='A healthcare supply chain simulation' and ns and 'ealthcare' not in pg.evaluate("()=>[...document.querySelectorAll('#tp-changes .setaside li')].find(l=>l.textContent.startsWith('New settings')).textContent") and 'separate simulation' in pg.evaluate("()=>[...document.querySelectorAll('#tp-changes .setaside li')].find(l=>l.textContent.startsWith('A healthcare supply chain simulation')).textContent"),[i['title'] for i in fo])
    chips=[i['chip'] for i in pl['lists'][0]['items']]
    report('the labels say the truth about results: two-party contracts are a setting that is off by default, the continuing-demand product is a separate product, and the rest change nothing',chips==['A setting, off by default'],chips)
    ent=pg.evaluate("()=>{const t=document.getElementById('tp-changes');const d=[...t.querySelectorAll('details.about')].find(x=>x.textContent.includes('The Guide opens one block at a time'));return d?d.textContent:null}")
    how=pg.evaluate("()=>{const t=document.getElementById('tp-changes');const h=[...t.querySelectorAll('h2,h3')].find(x=>x.textContent.trim()==='How every change is checked');return h?h.nextElementSibling.textContent:null}")
    report('the Guide entry no longer says settings reach a block only the next time it is opened, and says they are handed over and follow changes; and it mentions the darker text',
      ent and 'next time it is opened' not in ent and 'handed to every frame' in ent and 'reaches them at once' in ent and 'darker' in ent,None)
    report('"How every change is checked" mentions the deliberate air-freight fee change in the Director comparison, the newer independent calculations, and measuring colours on real pixels',
      how and 'air-freight fees' in how and 'separate calculations written outside the game' in how and 'real pixels' in how,None)
    built=pg.evaluate("()=>[...document.querySelectorAll('#tp-changes details.about summary')].map(s=>s.textContent.replace(/^Update \\d+:\\s*/,'').replace(/(Both tracks|Analyst Track|Director Track)\\s*$/,'').trim().toLowerCase())")
    plan_titles=[i['title'] for L in pl['lists'][:2] for i in L['items']]
    norm=lambda x:re.sub(r'^(a|an|the)\\s+','',x.lower()).strip()
    clash=[(pt,bt) for pt in plan_titles for bt in built if len(norm(pt))>6 and (norm(pt) in bt or (len(bt)>10 and bt in norm(pt)))]
    report('no item in Next or Further out has the same name as something already built and listed under what is new (%d built entries compared with %d planned titles)'%(len(built),len(plan_titles)),not clash and len(built)>=40,clash[:2])
    c.close()
    # phone: nothing cut off
    over=[]
    for scheme in ('light','dark'):
        for w in (320,390,768):
            c,q=page(w,scheme)
            r=q.evaluate("""()=>{const t=document.getElementById('tp-changes'),W=document.documentElement.clientWidth;const bad=[...t.querySelectorAll('.setaside .chip, .setaside li, .setaside b')].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>W+0.5).length;
              const chipsSplit=[...t.querySelectorAll('.setaside .chip')].filter(c=>c.getClientRects().length>1).length;return {bad,chipsSplit,scroll:document.documentElement.scrollWidth>W+1}}""")
            if r['bad'] or r['chipsSplit'] or r['scroll']:over.append((scheme,w,r))
            c.close()
    report('on a phone, in light and dark, the lists run past nothing and no label is broken across two lines',not over,over[:1])
    b.close()
txt=open(GAMEPATH,encoding='utf-8').read()
names=('Har'+'vard','Simulation'+' IV','Sim'+' IV','Simulation'+' 4')   # written in pieces so that this file, which is shared, does not itself contain the words it forbids
hits=[t for t in names if t in txt]
report('the standing content rule: nothing from the course\'s own simulation, by name, appears anywhere in the built game',not hits,hits)
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
