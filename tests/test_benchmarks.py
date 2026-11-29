#!/usr/bin/env python3
"""Checks for the real bike makers' inventory turns beside the player's own, in the Year in flow card (Package C, R32, chunk B1; js/09-year-in-flow-card.js). Display only.

(1) The figures are the ones on the pages that were opened: Giant Manufacturing 2.51, 1.96, 1.57, 1.88, 2.07 and Merida Industry 3.98, 3.41, 2.24, 2.40, 2.40 for 2021 to 2025 (cost of sales over average inventory, S&P Global Market Intelligence through
stockanalysis.com), and Giant's 2025 figure equals its cost of revenue over the average of its opening and closing inventory, recomputed here from the statements (48,317 / ((26,483 + 20,282) / 2) = 2.07).
(2) The two sources are in the reference list, opened and checked, carrying the figures, and are cited where the figures are used.
(3) The words: the range quoted is the lowest and highest of the ten figures; the days of stock are 365 divided by the turns (176 for Giant and 152 for Merida in 2025); and the reading is right for turns below, inside and above that range, with the wording for a plan and for a result.
(4) In the game the line is in the Year in flow card, next to Inventory turns, with the days of stock the player's own turns imply.   (5) The function takes numbers and touches no game state.   (6) Updates entry, and the item is gone from the plan.   (7) No page errors.
Run:  python3 tests/test_benchmarks.py   (needs Python 3 and Playwright; about half a minute)"""
import os,sys,re,tempfile
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);GAMEPATH=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
h=open(GAMEPATH,encoding='utf-8').read();hook="window.__vc={flowCalc,";assert h.count(hook)==1
scr=os.path.join(tempfile.gettempdir(),'gf_bench_test.html');open(scr,'w',encoding='utf-8').write(h.replace(hook,"window.__vc={benchText,BENCH,flowMetrics,hashStr,mulberry,calcDesign,flowCalc,"))
URL='file://'+scr;results=[];errs=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
GIANT=[2.51,1.96,1.57,1.88,2.07];MERIDA=[3.98,3.41,2.24,2.40,2.40]
strip=lambda t:re.sub(r'<[^>]+>','',t)
with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':1100,'height':900});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(450)
    data=pg.evaluate("()=>window.__vc.BENCH.map(x=>({n:x.n,ref:x.ref,y:x.y}))")
    recomputed=48317/((26483+20282)/2)
    report('the figures are the ones read from the opened pages, and Giant\'s 2025 figure equals its cost of revenue over the average of its opening and closing inventory',[d['y'] for d in data]==[GIANT,MERIDA] and abs(recomputed-2.07)<0.005,{'recomputed':round(recomputed,3),'data':[d['y'] for d in data]})
    pg.evaluate("()=>selectTab('guide')");pg.wait_for_timeout(500)
    rl=pg.evaluate("()=>[...document.querySelectorAll('#g-refs li')].map(l=>l.textContent)")
    gi=[x for x in rl if 'Giant Manufacturing (TPE:9921)' in x];me=[x for x in rl if 'Merida Industry (TPE:9914)' in x]
    ok_refs=len(gi)==1 and 'Opened and checked' in gi[0] and all(v in gi[0] for v in ('2.51','1.96','1.57','1.88','2.07')) and len(me)==1 and 'Opened and checked' in me[0] and all(v in me[0] for v in ('3.98','3.41','2.24','2.40'))
    t=strip(pg.evaluate("()=>window.__vc.benchText(2.5,false)"))
    report('the two sources are in the reference list, opened and checked, carrying the figures, and cited where the figures are used',ok_refs and pg.evaluate("()=>window.__vc.benchText(2.5,false)").count('<sup')>=2,{'giant':gi[:1] and gi[0][:70]})
    lo,hi=min(GIANT+MERIDA),max(GIANT+MERIDA)
    below=strip(pg.evaluate("()=>window.__vc.benchText(1.2,false)"));inside=strip(pg.evaluate("()=>window.__vc.benchText(2.5,false)"));above=strip(pg.evaluate("()=>window.__vc.benchText(5.2,false)"));plan=strip(pg.evaluate("()=>window.__vc.benchText(2.5,true)"))
    words=(f"between about {lo:.1f} and {hi:.1f} times a year" in inside and 'Giant Manufacturing: 2.1 in 2025 (about 176 days of stock), 1.6 to 2.5 over 2021 to 2025' in inside and 'Merida Industry: 2.4 in 2025 (about 152 days of stock), 2.2 to 4.0 over 2021 to 2025' in inside)
    reads=('slower than either maker' in below and '(about 304 days)' in below and 'inside the range they have run' in inside and '(about 146 days)' in inside and 'faster than either maker' in above and '(about 70 days)' in above and 'Yours was' in inside and 'Yours is planned to be' in plan and 'Yours was' not in plan)
    edge=all(('inside the range' in strip(pg.evaluate("([x])=>window.__vc.benchText(x,false)",[x]))) for x in (lo,hi,lo-0.04,hi+0.04))
    report('the range quoted is the lowest and highest of the ten figures, the days of stock are 365 over the turns, and the reading is right below, inside and above the range, for a plan and for a result (and at the edges)',words and reads and edge,{'inside':inside[:260]})
    # in the game
    c.close()
    c=b.new_context(viewport={'width':1100,'height':900});pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(450)
    pg.evaluate("""()=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed:'bench-1',track:'analyst',fire:false});const G=vc.G();G.opts=[];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();[[0,0,4,46,24],[1,0,6,30,15]].forEach(x=>vc.applySchedule(...x));vc.render()}""");pg.wait_for_timeout(500)
    pg.evaluate("()=>{const d=document.querySelector('details.card.flow');if(d)d.open=true}");pg.wait_for_timeout(600)
    got=pg.evaluate("""()=>{const body=document.body.cloneNode(true);body.querySelectorAll('script,style').forEach(e=>e.remove());const txt=body.textContent.replace(/\\s+/g,' ');const i=txt.indexOf('Against real bike makers');const turns=window.__vc.flowMetrics(window.__vc.flowCalc().all).turns;return {has:i>=0,snippet:i>=0?txt.slice(i,i+520):'',turns:turns,near:i>=0&&txt.slice(Math.max(0,i-900),i).includes('Inventory turns')}}""")
    days=round(365/got['turns']) if got['turns'] else 0
    report('in the game the line is in the Year in flow card, next to Inventory turns, and quotes the days of stock the player\'s own turns imply',got['has'] and got['near'] and got['turns']>0 and f"(about {days} days)" in got['snippet'] and 'Yours is planned to be' in got['snippet'],{'turns':round(got['turns'],2),'days':days,'snippet':got['snippet'][:200]})
    c.close()
    upd=None
    c=b.new_context(viewport={'width':1100,'height':900});c.add_init_script("window.GF_FLAT=true");pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)[:200]));pg.goto(URL);pg.wait_for_timeout(450);pg.evaluate("()=>selectTab('changes')");pg.wait_for_timeout(600)
    upd=pg.evaluate("()=>document.getElementById('g-changes')?document.getElementById('g-changes').textContent:''")
    report('the Updates tab has the entry, and "A benchmarks card" is no longer in the plan','Real bike makers\u2019 inventory turns, beside yours'.replace('\u2019',"'") in upd.replace('\u2019',"'") and 'A benchmarks card' not in upd,'')
    c.close();b.close()
js=open(os.path.join(SRC,'js','09-year-in-flow-card.js'),encoding='utf-8').read();i=js.index('function benchText');seg=js[i:js.index('const FLOW=',i)];seg=re.sub(r'/\*.*?\*/','',seg,flags=re.S);seg=re.sub(r'//[^\n]*','',seg)
touch=re.findall(r'(?<![A-Za-z0-9_$.])G\.|stepMonth|localStorage|sessionStorage|store\.',seg)
report('the function takes numbers and touches no game state or storage',not touch,touch[:3])
report('no page errors',not errs,errs[:2])
print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
