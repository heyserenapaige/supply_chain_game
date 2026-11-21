"""Layout and readability of the new cards (season-end card, Year in flow card, plan comparison) at five size/colour/text-size combinations."""
from playwright.sync_api import sync_playwright
from common import *
CHK="""(sel)=>{const W=document.documentElement.clientWidth,c=document.querySelector(sel);if(!c)return null;let out=0;c.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect();if(b.width>0&&b.right>W+1&&!e.closest('.scroll,table'))out++;});
 const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);const a=m[1].split(/[ ,\\/]+/).map(Number);return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};
 const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
 const bgOf=e=>{let n=e;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c.a>0.9)return c;n=n.parentElement}return {r:255,g:255,b:255}};
 let worst=99,minf=99;c.querySelectorAll('*').forEach(e=>{if(e.closest('svg')||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;const fg=parse(getComputedStyle(e).color),bg=bgOf(e),l1=lum(fg),l2=lum(bg),cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);if(cr<worst)worst=cr;minf=Math.min(minf,parseFloat(getComputedStyle(e).fontSize));});
 return {out,scroll:document.documentElement.scrollWidth>W,worst:+worst.toFixed(1),minf:+minf.toFixed(1)}}"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,scheme,size in ((1280,'dark','100'),(768,'light','100'),(390,'light','100'),(390,'dark','150'),(320,'dark','100')):
        for track in ('analyst','director'):
            ctx=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:100]))
            new_game(pg,track);pg.evaluate("s=>{document.documentElement.dataset.size=s}",size);pg.wait_for_timeout(250)   # the text size is set after the page loads, or the reload would reset it
            pg.click('#advAll');pg.wait_for_timeout(250);a=pg.evaluate(CHK,'#endCard')
            pg.select_option('#eoT','0.3');pg.click('#endOk');pg.wait_for_timeout(150);pg.click('#advAll');pg.wait_for_timeout(250);pg.click('#close');pg.wait_for_selector('#nxt');pg.wait_for_timeout(250)
            if not pg.evaluate("document.querySelector('#flowCardB').open"):pg.click('#flowCardB > summary')
            pg.wait_for_timeout(250);f=pg.evaluate(CHK,'#flowBodyB');d=pg.evaluate(CHK,'#flowBodyB .fl-cmp')
            ok=not(a['out'] or f['out'] or d['out'] or a['scroll'] or f['scroll']) and min(a['worst'],f['worst'],d['worst'])>=4.5 and min(a['minf'],f['minf'],d['minf'])>=12*(1.5 if size=='150' else 1.0)-0.01 and not errs
            report(f'{w}px {scheme} text {size}% {track}: nothing past the edge, contrast >= 4.5:1, text >= 12px',ok,f"worst {min(a['worst'],f['worst'],d['worst'])}:1, smallest {min(a['minf'],f['minf'],d['minf'])}px")
            ctx.close()
    b.close()
finish()
