"""Spacing: every gap between neighbouring boxes is 24px, in both tracks, at six stages of play, at desktop and phone width."""
from playwright.sync_api import sync_playwright
from common import *
BOXES="""()=>{const room=document.querySelector('.room'),sel='.card,.news,.split,.two,.actions,.coach,.sgrid,.members,.hero,.vgrid,details.card,#supB>details.pq,#tcB>details.pq,h3';
 const all=[...room.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect();return r.height>4&&r.width>40&&getComputedStyle(e).visibility!=='hidden'});
 const top=all.filter(e=>!all.some(o=>o!==e&&o.contains(e)));top.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top||a.getBoundingClientRect().left-b.getBoundingClientRect().left);
 const nm=e=>e.tagName==='H3'?'heading':(e.className&&typeof e.className==='string'?e.className.trim().split(/\\s+/).slice(0,2).join('.'):e.tagName.toLowerCase());
 const out=[];for(let i=0;i<top.length-1;i++){const a=top[i].getBoundingClientRect(),b=top[i+1].getBoundingClientRect();if(b.top>=a.bottom-1&&(Math.abs(b.left-a.left)<30||b.left<a.right))out.push([nm(top[i]),nm(top[i+1]),Math.round(b.top-a.bottom)]);}
 return {gaps:out,scroll:document.documentElement.scrollWidth>document.documentElement.clientWidth}}"""
def drive(pg,track,stage):
    new_game(pg,track)
    if stage=='plan':pg.click('#flowCardP > summary');pg.wait_for_timeout(250);return
    pg.click('#advAll');pg.wait_for_timeout(250)
    if stage=='stop':return
    pg.select_option('#eoT','0.3');pg.click('#endOk');pg.wait_for_timeout(200)
    if stage=='confirmed':return
    pg.click('#adv');pg.wait_for_timeout(200)
    if stage=='closeout':return
    pg.click('#advAll');pg.wait_for_timeout(250)
    if stage=='yearend':return
    pg.click('#close');pg.wait_for_selector('#nxt');pg.wait_for_timeout(250)
    if not pg.evaluate("document.querySelector('#flowCardB').open"):pg.click('#flowCardB > summary')
    pg.wait_for_timeout(250)
with sync_playwright() as p:
    b=p.chromium.launch();total=0;bad=[]
    for w in (1280,390):
        for track in ('analyst','director'):
            for stage in ('plan','stop','confirmed','closeout','yearend','board'):
                pg=b.new_page(viewport={'width':w,'height':900});drive(pg,track,stage);r=pg.evaluate(BOXES);total+=len(r['gaps'])
                bad+=[(w,track,stage,a,c,v) for a,c,v in r['gaps'] if v!=24 and a!='heading' and c!='heading']
                if r['scroll']:bad.append((w,track,stage,'page scrolls sideways'))
                pg.close()
    report(f'{total} gaps between boxes are all 24px (headings excluded) and nothing scrolls sideways',not bad,str(bad[:3]))
    b.close()
finish()
