"""The people have faces, and the faces stay in their place.
(1) The in-game drawing of every person, in every mood and both crops, equals the standalone portrait generator exactly (tools/make_portraits.py).
(2) In the Board room each member's face follows their stars (pleased at 4 or 5, neutral at 3, concerned at 1 or 2) and shows beside their name and comment, in both tracks.
(3) The board's voice on each decision has a face that matches the verdict.
(4) The Story tab: each of the five quotes carries the speaker's face, and the closing row introduces seven people.
(5) The Forecast room, the design committee and the final screen show the right faces, Kenny is the Coach and Rosa is the Planner wherever those help levels appear, and the analysts' faces stay neutral where they would otherwise hint at a hidden trait.
(6) Accessibility: every face is hidden from screen readers and sits beside the person's name as text.
(7) The "Show portraits" option hides every face, restores the plain layouts, is saved on the device, and Reset brings the faces back.
(8) Layout: nothing past the edge at five widths, light and dark, at normal and at the largest text with extra spacing; the avatar size and the closing row's columns follow the width.
(9) The page stays within its weight budget (no more than 450 KB over the original 753,016 bytes; the faces took about 30 KB, the utilization views about 17 KB, the course lens about 38 KB and, with the real-world examples and the bullwhip meter, about 60 KB).   (10) No page errors."""
import os,sys,tempfile,json
from playwright.sync_api import sync_playwright
from common import *
sys.path.insert(0,os.path.join(SRC,'tools'))
import make_portraits as M
GAME=os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html')
html=open(GAME,encoding='utf-8').read()
hook="window.__vc={flowCalc,";assert html.count(hook)==1
EXTRA="hashStr,mulberry,calcDesign,"
scratch=os.path.join(tempfile.gettempdir(),'gf_people_scratch.html')
open(scratch,'w',encoding='utf-8').write(html.replace(hook,"window.__vc={"+EXTRA+"flowCalc,"))
SCR='file://'+scratch
BASE_BYTES=753016            # the game before the faces were added
PLAY=r"""({seed,stage,track})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed,track:track||'analyst',fire:false});let G=vc.G();
 const lockD=()=>{G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();};
 const lockF=(f)=>{G=vc.G();const k=f||1;G.fc={C:G.cons.C*k,T:G.cons.T*k};document.getElementById('lockF').click();};
 const plan=(sc)=>{G=vc.G();vc.applySchedule(1,0,6,Math.round(G.fc.C*0.6*sc),Math.round(G.fc.T*0.6*sc));vc.applySchedule(2,2,7,Math.round(G.fc.C*0.4*sc),Math.round(G.fc.T*0.4*sc));};
 const rr=vc.mulberry(vc.hashStr('p'+seed)),rnd=()=>rr();const f=0.85+0.3*rnd(),sc=0.5+0.9*rnd();
 if(stage==='design'){vc.render();return;}
 lockD();if(stage==='forecast')return;lockF(f);if(stage==='production')return;plan(sc);
 const fin=()=>{while(vc.G().m<12)vc.stepMonth();vc.closeYear();};
 if(stage==='board'){fin();vc.G().phase='board';vc.render();return;}
 if(stage==='final'){fin();for(let y=1;y<4;y++){vc.G().phase='board';vc.G().y++;vc.startYear();vc.render();lockD();lockF(f);plan(sc);fin();}vc.finishGame&&vc.finishGame();vc.render();}}"""
DIR=r"""({seed})=>{const vc=window.__vc;vc.newGame({events:false,help:2,seed,track:'director',fire:false});let G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,0);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();
 vc.applySchedule(1,0,6,24,8);vc.applySchedule(0,0,3,40,12);let g=0;while(vc.G().m<12&&g++<30){const m0=vc.G().m;if(vc.G().clock&&m0===3)vc.doExpedite(1,'C',2,1);if(vc.G().clock&&m0===6)vc.doSale('C',0.2);vc.stepMonth();if(vc.G().m===m0)break;}
 vc.closeYear();vc.G().phase='board';vc.render();}"""
def fresh(b,w=1280,scheme='light'):
    c=b.new_context(viewport={'width':w,'height':900},color_scheme=scheme);pg=c.new_page();pg.add_init_script("window.pz=(id,o)=>{const d=document.createElement('div');d.innerHTML=portrait(id,o);return d.firstElementChild?d.firstElementChild.outerHTML:''}");pg.on('pageerror',lambda e:errs.append(str(e)[:120]));pg.goto(SCR);pg.wait_for_timeout(450);return pg
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch();pg=fresh(b)
    # ---------------------------------------------------------------- 1. the drawing is the generator's drawing
    js=pg.evaluate("()=>{const r={};for(const p of PEOPLE)for(const m of ['','smile','neutral','concern'])for(const c of [0,1])r[p.id+'|'+m+'|'+c]=portrait(p.id,{mood:m||undefined,crop:!!c});return r}")
    bad=[];n=0
    for q in M.P:
        for m in ('','smile','neutral','concern'):
            for c in (0,1):
                py=M.svg(q,mood=m or None,crop=bool(c));g=js[f"{q['id']}|{m}|{c}"];n+=1
                if py[py.index('>')+1:-6]!=g[g.index('>')+1:-6] or py.split('viewBox="')[1].split('"')[0]!=g.split('viewBox="')[1].split('"')[0]:bad.append((q['id'],m,c))
    twin=os.path.join(os.path.dirname(SRC),'Gradient_Foundry_Portraits','make_portraits.py')
    same=(not os.path.exists(twin)) or open(twin,'rb').read()==open(os.path.join(SRC,'tools','make_portraits.py'),'rb').read()
    ids=pg.evaluate("()=>PEOPLE.map(p=>p.id)")
    report('every person is drawn in the game exactly as the standalone generator draws them: 13 people, every mood, both crops (and the repository copy of the generator matches the portrait folder\'s)',not bad and same and ids==[q['id'] for q in M.P],f"{n} drawings compared; differ: {bad[:3]}; people {len(ids)}; generator copies identical: {same}")
    # ---------------------------------------------------------------- 2. the Board room: faces follow the stars
    CARDS=r"""()=>[...document.querySelectorAll('.members .mem')].map(m=>({who:m.querySelector('.who').textContent,stars:+m.querySelector('.stars').getAttribute('aria-label')[0],svg:(m.querySelector('.pf svg')||{outerHTML:''}).outerHTML,
      want:(n=>pz(peopleId(m.querySelector('.who').textContent),{mood:peopleMood(n),crop:true}))(+m.querySelector('.stars').getAttribute('aria-label')[0]),comment:m.querySelector('p').textContent.length,bub:!!m.querySelector('.pf-bub .pf-bh .stars'),av:m.querySelector('.pf')?m.querySelector('.pf').getBoundingClientRect().width:0}))"""
    seen=set();wrong=[];cards=0;nobub=[];sizes=set()
    for track in ('analyst','director'):
        for i in range(40):
            if track=='director' and i>=6:break
            if track=='analyst' and seen>={1,2,3,4,5}:break
            pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(PLAY,{'seed':f'ppl{i}','stage':'board','track':track});pg.wait_for_timeout(120)
            for c in pg.evaluate(CARDS):
                cards+=1;seen.add(c['stars'])
                if not c['svg'] or c['svg']!=c['want'] or c['comment']<5:wrong.append((track,i,c['who'],c['stars']))
                if not c['bub']:nobub.append(c['who'])
                sizes.add(round(c['av']))
    report('Board room: each member speaks from a bubble beside their face, and the face follows the stars (pleased at 4 or 5, neutral at 3, concerned at 1 or 2) across every rating from 1 to 5, in both tracks',seen>={1,2,3,4,5} and not wrong and not nobub and sizes=={84},f"{cards} cards; ratings seen {sorted(seen)}; wrong {wrong[:3]}; avatar widths {sorted(sizes)}")
    # ---------------------------------------------------------------- 3. the board's voice on decisions
    pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(DIR,{'seed':'ppl1'});pg.wait_for_timeout(250)
    rows=pg.evaluate(r"""()=>[...document.querySelectorAll('.dec')].map(d=>{const chip=d.querySelector('.chip'),cls=chip?(['g','a','r'].find(k=>chip.classList.contains(k))||''):null,who=d.querySelector('.dwho b').textContent,id=peopleId(who);
      const mood=cls===null?'neutral':cls==='g'?'smile':cls?'concern':'neutral';return {who,cls,ok:!!d.querySelector('.dwho .pf svg')&&d.querySelector('.dwho .pf svg').outerHTML===pz(id,{mood,crop:true}),named:!!d.querySelector('.dwho .role')}})""")
    report('Board room, Director Track: the member who judges each decision (and the summary) has a face that matches the verdict, beside their name and role',len(rows)>=3 and all(r['ok'] and r['named'] for r in rows),f"{len(rows)} rows: {[(r['who'].split()[0],r['cls']) for r in rows]}")
    # ---------------------------------------------------------------- 4. the Story tab
    pg.goto(SCR);pg.wait_for_timeout(300)
    st=pg.evaluate(r"""()=>{const q=[...document.querySelectorAll('#g-company .gfquote')];
      return {quotes:q.map(x=>{const who=x.querySelector('span').textContent.split(',')[0],id=peopleId(who);return {who,ok:!!x.querySelector('.pf svg')&&x.querySelector('.pf svg').outerHTML===pz(id,{mood:'smile',crop:true}),cls:x.classList.contains('pf-q')}}),
       cast:[...document.querySelectorAll('#g-company .pf-castgrid figure')].map(f=>({name:f.querySelector('b').textContent,ok:f.querySelector('.pf-tile svg').outerHTML===pz(peopleId(f.querySelector('b').textContent))})),
       head:(document.querySelector('#g-company h3.pf-cast')||{}).textContent}}""")
    report('Story tab: all five quotes carry the speaker\'s face, and a closing row, The people you will meet, introduces the two founders and the five board members in that order',len(st['quotes'])==5 and all(x['ok'] and x['cls'] for x in st['quotes']) and [c['name'] for c in st['cast']]==['Rosa Lindqvist','Kenny Dombrowski','Mia Okafor','Dev Raman','Lena Fischer','Tomas Brandt','Aisha Khan'] and all(c['ok'] for c in st['cast']) and st['head']=='The people you will meet',f"quotes {[(x['who'].split()[0],x['ok']) for x in st['quotes']]}; cast {[c['name'].split()[0] for c in st['cast']]}; heading {st['head']!r}")
    # ---------------------------------------------------------------- 5. the supporting screens
    pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(PLAY,{'seed':'ppl1','stage':'forecast','track':'analyst'});pg.wait_for_timeout(200)
    fa=pg.evaluate(r"""()=>[...document.querySelectorAll('td.l .pf-nm')].map(s=>({n:s.textContent.trim(),ok:!!s.querySelector('.pf svg')&&s.querySelector('.pf svg').outerHTML===pz(peopleId(s.textContent),{mood:'neutral',crop:true})}))""")
    pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(PLAY,{'seed':'ppl1','stage':'design','track':'analyst'});pg.wait_for_timeout(250)
    cm=pg.evaluate(r"""()=>{document.querySelectorAll('details').forEach(d=>d.open=true);return [...document.querySelectorAll('.quotes p')].map((p,i)=>({n:p.querySelector('b').textContent,tag:p.querySelector('.tag2').textContent,ok:!!p.querySelector('.pf svg')&&p.querySelector('.pf svg').outerHTML===pz(peopleId(p.querySelector('b').textContent),{mood:i===0?'smile':'concern',crop:true})}))}""")
    pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(PLAY,{'seed':'ppl1','stage':'final','track':'analyst'});pg.wait_for_timeout(300)
    fi=pg.evaluate(r"""()=>{const t=[...document.querySelectorAll('table')].find(t=>t.textContent.includes('Mia Okafor')&&t.textContent.includes('Average'));return [...t.querySelectorAll('tr')].slice(1).map(tr=>{const av=+tr.lastElementChild.textContent,who=tr.querySelector('.pf-nm2 div').firstChild.textContent;
      return {who,avg:av,ok:tr.querySelector('.pf svg').outerHTML===pz(peopleId(who),{mood:peopleMood(av),crop:true})}})}""")
    report('Forecast room, committee and final screen: six analysts with neutral faces (so their hidden optimism is not given away), "most upbeat" smiling and "most cautious" concerned, and the five board members in the final table with the face of their average rating',len(fa)==6 and all(x['ok'] for x in fa) and len(cm)==2 and all(x['ok'] for x in cm) and cm[0]['tag']=='most upbeat' and cm[1]['tag']=='most cautious' and len(fi)==5 and all(x['ok'] for x in fi),f"analysts {len(fa)} ok {all(x['ok'] for x in fa)}; committee {[(x['n'],x['tag'],x['ok']) for x in cm]}; final {[(x['who'].split()[0],x['avg'],x['ok']) for x in fi]}")
    # ---------------------------------------------------------------- 5b. the Guide's table of who judges what
    pg.goto(SCR);pg.wait_for_timeout(300);pg.click('#tab-guide');pg.wait_for_timeout(200);pg.click('#expAll');pg.wait_for_timeout(250)
    gd=pg.evaluate(r"""()=>[...document.querySelector('#g-score table.tbl').querySelectorAll('tr')].slice(1).map(tr=>{const s=tr.querySelector('.pf-nm'),who=s.textContent.trim();return {who,ok:!!s.querySelector('.pf svg')&&s.querySelector('.pf svg').outerHTML===pz(peopleId(who),{mood:'neutral',crop:true}),w:Math.round(s.querySelector('.pf').getBoundingClientRect().width)}})""")
    q=fresh(b,390);q.click('#tab-guide');q.wait_for_timeout(200);q.click('#expAll');q.wait_for_timeout(250)
    gp=q.evaluate("()=>[...document.querySelector('#g-score table.tbl').querySelectorAll('.pf')].map(f=>Math.round(f.getBoundingClientRect().width))");q.close()
    report('Guide: the table of which board member judges what shows each member\'s face beside their name, in board order and in a neutral mood (the Guide explains the rules; nobody is pleased or worried), 44 px wide and 32 px on a phone',[g['who'].split()[0] for g in gd]==['Mia','Dev','Lena','Tomas','Aisha'] and all(g['ok'] and g['w']==44 for g in gd) and gp==[32]*5,f"{[(g['who'].split()[0],g['ok'],g['w']) for g in gd]}; on a 390 px phone the faces are {sorted(set(gp))} px")
    # ---------------------------------------------------------------- 5c. the Coach is Kenny and the Planner is Rosa
    COACH=r"""()=>[...document.querySelectorAll('.coach:not([hidden])')].map(c=>({box:c.id||'design',kenny:!!c.querySelector(':scope>.pf-cf .pf svg')&&c.querySelector(':scope>.pf-cf .pf svg').outerHTML===pz('kenny',{mood:'smile',crop:true}),cap:(c.querySelector('.pf-capt')||{}).textContent,words:/^Coach\./.test((c.querySelector('.pf-cb')||{}).textContent||'')}))"""
    PLAN=r"""()=>[...document.querySelectorAll('h3')].filter(h=>h.textContent.startsWith('Planner:')).map(h=>({t:h.textContent.trim(),cls:h.classList.contains('pf-h'),rosa:!!h.querySelector('.pf svg')&&h.querySelector('.pf svg').outerHTML===pz('rosa',{mood:'smile',crop:true}),w:Math.round(h.querySelector('.pf').getBoundingClientRect().width)}))"""
    coaches=[];planners=[]
    for stg in ('design','forecast','production','board'):
        pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(PLAY,{'seed':'ppl1','stage':stg,'track':'analyst'});pg.wait_for_timeout(300)
        coaches+=pg.evaluate(COACH);planners+=pg.evaluate(PLAN)
    pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(PLAY,{'seed':'ppl1','stage':'production','track':'director'});pg.wait_for_timeout(300)
    pg.click('#recGo');pg.wait_for_selector('#recOut',timeout=60000);pg.wait_for_timeout(300)
    rec=pg.evaluate(r"""()=>{const h=document.querySelector('#recOut h4');return {t:h.textContent.trim(),rosa:!!h.querySelector('.pf svg')&&h.querySelector('.pf svg').outerHTML===pz('rosa',{mood:'smile',crop:true}),w:Math.round(h.querySelector('.pf').getBoundingClientRect().width)}}""")
    heads=[x['t'] for x in planners]
    five=['how good is this design?','rules of thumb','blend the','check this plan','suggest a schedule','hindsight lab']
    pg.goto(SCR);pg.wait_for_timeout(300);pg.click('#tab-play');pg.wait_for_timeout(200)
    pick=pg.evaluate(r"""()=>[...document.querySelectorAll('input[name=help]')].map(r=>{const l=r.closest('label'),f=l.querySelector('.pf svg');return {v:r.value,face:f?f.outerHTML:'',text:l.textContent.trim()}})""")
    kn=pg.evaluate("()=>pz('kenny',{mood:'smile',crop:true})");ro=pg.evaluate("()=>pz('rosa',{mood:'smile',crop:true})")
    pg.goto(SCR);pg.wait_for_timeout(300);pg.click('#tab-guide');pg.wait_for_timeout(200);pg.click('#expAll');pg.wait_for_timeout(250)
    gh=pg.evaluate(r"""()=>{const c=document.querySelector('#g-help'),li=[...c.querySelectorAll('li')];return {cap:c.querySelector('.cap').textContent,faces:li.map(x=>{const f=x.querySelector('.pf svg');return f?f.outerHTML:''}),n:li.length}}""")
    pg.goto(SCR);pg.wait_for_timeout(300)
    cp=pg.evaluate(r"""()=>[...document.querySelectorAll('.pf-castgrid figure')].map(f=>f.querySelector('figcaption').textContent)""")
    ok_c=len(coaches)==4 and all(c['kenny'] and c['cap']=='Kenny' and c['words'] for c in coaches) and sorted(c['box'] for c in coaches)==['coachF','coachP','design','design'] or (len(coaches)>=3 and all(c['kenny'] and c['cap']=='Kenny' and c['words'] for c in coaches) and {c['box'] for c in coaches}>={'design','coachF','coachP'})
    ok_p=rec['rosa'] and rec['w']==28 and all(x['cls'] and x['rosa'] for x in planners) and all(any(f in h for h in heads) for f in five) and sorted(x['w'] for x in planners if 'rules of thumb' in x['t'] or 'suggest a schedule' in x['t'])==[28,28] and all(x['w']==40 for x in planners if not ('rules of thumb' in x['t'] or 'suggest a schedule' in x['t']))
    ok_pick=len(pick)==3 and pick[0]['face']=='' and pick[1]['face']==kn and pick[2]['face']==ro and 'Coach' in pick[1]['text'] and 'Planner' in pick[2]['text']
    ok_g=gh['n']==3 and gh['faces'][0]=='' and gh['faces'][1]==kn and gh['faces'][2]==ro and 'Kenny' in gh['cap'] and 'your Coach' in gh['cap'] and 'Rosa' in gh['cap'] and 'your Planner' in gh['cap']
    ok_cast=any(c.startswith('Rosa') and 'your Planner' in c for c in cp) and any(c.startswith('Kenny') and 'your Coach' in c for c in cp)
    report('Kenny is the Coach and Rosa is the Planner: Kenny (with his name) on every Coach box in the Design, Forecast and Production rooms; Rosa on all six Planner cards (full size on the first in each room, smaller on the second in the Design and Production rooms) and on the Director Track recommendation; both beside their level where you choose the help level and in the Guide, which also says who is who, and the closing row of the Story tab says so too',ok_c and ok_p and ok_pick and ok_g and ok_cast,f"coach boxes {[c['box'] for c in coaches]}; planner cards {[(x['t'][9:26],x['w']) for x in planners]}; choice faces {[bool(x['face']) for x in pick]}; guide faces {[bool(f) for f in gh['faces']]}; captions {[c[-28:] for c in cp[:2]]}")
    # text only returns the Coach boxes and the Planner headings to their plain form
    pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(PLAY,{'seed':'ppl1','stage':'design','track':'analyst'});pg.wait_for_timeout(300)
    pg.evaluate("()=>{document.documentElement.dataset.portraits='off'}");pg.wait_for_timeout(150)
    plain=pg.evaluate(r"""()=>{const c=document.querySelector('.coach'),h=document.querySelector('h3.pf-h');return {coach:getComputedStyle(c).display,cf:getComputedStyle(c.querySelector('.pf-cf')).display,head:getComputedStyle(h).display,faces:[...document.querySelectorAll('.pf')].filter(f=>f.getBoundingClientRect().width>0).length}}""")
    report('"Show portraits" set to Text only: the Coach box and the Planner heading go back to plain blocks with no face and no name caption',plain['coach']=='block' and plain['cf']=='none' and plain['head']=='block' and plain['faces']==0,str(plain))
    # ---------------------------------------------------------------- 6. accessibility of the faces
    pg.goto(SCR);pg.wait_for_timeout(300);pg.evaluate(PLAY,{'seed':'ppl1','stage':'board','track':'analyst'});pg.wait_for_timeout(200)
    ax=pg.evaluate(r"""()=>{const out={faces:0,hidden:0,mem:0,named:0};for(const f of document.querySelectorAll('.pf')){out.faces++;const s=f.querySelector('svg');if(f.getAttribute('aria-hidden')==='true'&&s&&s.getAttribute('aria-hidden')==='true'&&!s.querySelector('title')&&!s.getAttribute('role')&&!s.getAttribute('aria-label'))out.hidden++;
      const card=f.closest('.mem');if(card){out.mem++;const first=(card.querySelector('.who').textContent.split(' ')[0]).toLowerCase();if(card.textContent.toLowerCase().includes(first))out.named++;}}return out}""")
    report('every face is decorative (hidden from screen readers, no label of its own), and each board member\'s name is always written beside their face, so the stars and the words carry the rating, never the face alone',ax['faces']>=5 and ax['hidden']==ax['faces'] and ax['mem']==5 and ax['named']==5,str(ax))
    # ---------------------------------------------------------------- 7. the Show portraits option
    def visible_faces(q):return q.evaluate("()=>[...document.querySelectorAll('.pf')].filter(f=>getComputedStyle(f).display!=='none'&&f.getBoundingClientRect().width>0).length")
    on_text=pg.evaluate("()=>document.querySelector('.members').innerText.replace(/\\s+/g,' ')");on_faces=visible_faces(pg)
    pg.click('#a11yBtn');pg.wait_for_timeout(200);pg.locator('label:has(input[name=a_portraits][value=off])').click();pg.wait_for_timeout(150);pg.click('#a11yDone');pg.wait_for_timeout(200)
    off=pg.evaluate(r"""()=>{const m=document.querySelector('.members'),c=document.querySelector('.mem');return {attr:document.documentElement.dataset.portraits,saved:JSON.parse(localStorage.getItem('vc_a11y')||'{}').portraits,display:getComputedStyle(m).display,border:getComputedStyle(c).borderTopWidth,bg:getComputedStyle(c).backgroundColor!=='rgba(0, 0, 0, 0)',pad:getComputedStyle(c).paddingTop,text:m.innerText.replace(/\s+/g,' '),bubBorder:getComputedStyle(document.querySelector('.pf-bub')).borderTopWidth}}""")
    off_faces=visible_faces(pg)
    pg.reload();pg.wait_for_timeout(500)
    after_reload=pg.evaluate("()=>document.documentElement.dataset.portraits");story_off=pg.evaluate("()=>{const c=document.querySelector('#g-company .pf-cast');return c?getComputedStyle(c).display:'missing'}")
    pg.evaluate(PLAY,{'seed':'ppl1','stage':'board','track':'analyst'});pg.wait_for_timeout(200)
    pg.click('#a11yBtn');pg.wait_for_timeout(200);pg.click('#a11yReset');pg.wait_for_timeout(150);pg.click('#a11yDone');pg.wait_for_timeout(200)
    back=pg.evaluate("()=>({attr:document.documentElement.dataset.portraits,saved:JSON.parse(localStorage.getItem('vc_a11y')||'{}').portraits})");back_faces=visible_faces(pg)
    ok7=on_faces>=5 and off['attr']=='off' and off['saved']=='off' and off_faces==0 and off['display']=='grid' and off['border']=='1px' and off['bg'] and off['pad']=='12px' and off['bubBorder']=='0px' and off['text']==on_text and after_reload=='off' and story_off=='none' and back['attr']=='on' and back_faces>=5
    report('"Show portraits": choosing Text only hides every face, returns the Board room to its plain cards with the same words, hides the closing row, is saved on the device (and survives a reload), and Reset to standard brings the faces back',ok7,f"faces on {on_faces}, off {off_faces}, reset {back_faces}; off look {({k:off[k] for k in ('display','border','pad','bubBorder')})}; same words {off['text']==on_text}; after reload {after_reload}; closing row {story_off}; after reset {back}")
    pg.close()
    # ---------------------------------------------------------------- 8. layout at five widths, light and dark, normal and largest text with extra spacing
    LAY=r"""({stage})=>{const de=document.documentElement,vw=de.clientWidth,res={over:de.scrollWidth-vw,bad:[]};
      const chk=(sel,name)=>document.querySelectorAll(sel).forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&(r.right>vw+1||r.left<-1||e.scrollWidth>e.clientWidth+1))res.bad.push(name+' '+Math.round(r.left)+'-'+Math.round(r.right)+' of '+vw)});
      if(stage==='board'){chk('.members .mem','mem');chk('.pf-bub','bubble');chk('.pf-bh','header');res.av=[...new Set([...document.querySelectorAll('.members .pf')].map(f=>Math.round(f.getBoundingClientRect().width)))]}
      if(stage==='story'){chk('#g-company .gfquote','quote');chk('.pf-castgrid figure','figure');res.cols=getComputedStyle(document.querySelector('.pf-castgrid')).gridTemplateColumns.split(' ').length;res.av=[...new Set([...document.querySelectorAll('#g-company .gfquote .pf')].map(f=>Math.round(f.getBoundingClientRect().width)))]}
      return res}"""
    lay=[];expect_av={1280:84,900:84,560:56,390:56,320:56};expect_qav={1280:72,900:72,560:56,390:56,320:56};expect_cols={1280:7,900:4,560:2,390:2,320:2};expect_cols_big={1280:4,900:4,560:2,390:2,320:2}
    for scheme in ('light','dark'):
        for big in (False,True):
            for w in (1280,900,560,390,320):
                q=fresh(b,w,scheme)
                if big:q.evaluate("()=>{document.documentElement.dataset.size='150';document.documentElement.dataset.space='wide'}")
                q.wait_for_timeout(100);r2=q.evaluate(LAY,{'stage':'story'})
                q.evaluate(PLAY,{'seed':'ppl1','stage':'board','track':'analyst'});q.wait_for_timeout(150);r1=q.evaluate(LAY,{'stage':'board'})
                tag=f'{scheme}{" big" if big else ""} {w}px'
                if r1['over']>1 or r1['bad'] or r1['av']!=[expect_av[w]]:lay.append((tag,'board',r1['over'],r1['bad'][:2],r1['av']))
                if r2['over']>1 or r2['bad'] or r2['av']!=[expect_qav[w]] or r2['cols']!=(expect_cols_big if big else expect_cols)[w]:lay.append((tag,'story',r2['over'],r2['bad'][:2],r2['av'],r2['cols']))
                q.close()
    report('layout: the Board room and the Story tab have nothing past the edge at 1280, 900, 560, 390 and 320 px wide, in light and dark, at normal text and at the largest text with extra spacing; the Board avatar is 84 px wide and 56 px on a phone, the quote faces 72 px (56 px on a phone), and the closing row has 7, 4 or 2 columns (4 or 2 at larger text)',not lay,f"20 combinations by 2 screens; problems ({len(lay)}): {lay[:6]}")
    # ---------------------------------------------------------------- 9. page weight, 10. errors
    size=os.path.getsize(GAME)
    report('the page stays within its weight budget of 450 KB over the original (the people\'s parts library is shared, not repeated for each of the 13 people; the budget was raised from 30 KB when the utilization views were added, from 50 KB when the course lens was added, from 100 KB when Package C began, since it adds new teaching content, and from 130 KB when the waiting-line strike rule was added, with batching and more still to come; raised to 200 KB on 23 November 2026 when batching was started, as the later Package C items need room; raised to 260 KB on 25 November 2026 because the code is shared on GitHub with its comments, which must never be stripped, so the remaining Package C items (about 65 KB) need the room; raised to 320 KB in late November 2026 because the buyback contract and the later chunks cost more than estimated (C3a alone was about 15 KB), and still without removing any comment; raised to 450 KB in late November 2026 because the vendor-managed inventory, benchmarks and order-up-to chunks cost 15 KB each or so and the registry, the continuing-demand product, the problem generator and the yearly objectives are still to come)',size-BASE_BYTES<=450000,f"{size:,} bytes, {size-BASE_BYTES:+,} on {BASE_BYTES:,} ({(size-BASE_BYTES)/BASE_BYTES:+.1%})")
    report('no page errors',not errs,str(errs[:2]))
    b.close()
finish()
