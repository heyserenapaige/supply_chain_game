#!/usr/bin/env python3
"""Composite portraits of the people in Gradient Foundry: the two founders, the five board members and the six analysts.
Each person is assembled from a small parts library (face, hair, brows, eyes, mouth, glasses, facial hair, clothing, headwear, a badge for their job) from the traits the story gives them.
The story never describes anyone's appearance, so every look here is invented; it is drawn in the brand's two-tone ink and steel (no skin tone is implied, and none is guessed from a name).
Run:  python3 make_portraits.py     writes portraits/*.svg, portraits/*.png and Gradient_Foundry_People_Composite.png"""
import os,re,glob
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'portraits')   # folders are only made when the script is run, never on import
INK='#1B2A2E';STEEL='#8A9799';MIST='#F3F6F6';SKIN='#E3E9EB';SHADE='#C9D3D6';SILVER='#B9C3C6';DARKSTEEL='#4B5C61'
# ---------------------------------------------------------------------------------------------------- the people
P=[
 dict(id='rosa',name='Rosa Lindqvist',role='Co-founder · robotics engineer',line='"If we can\'t measure it, we can\'t ship it."',accent='#12705A',cloth=('crew','#2F4A55'),face='oval',hair=('ponytail',INK),brows='straight',mouth='smile',glasses=None,facial=None,head='safety',lines=False,badge='notebook',tint=0.14),
 dict(id='kenny',name='Kenny "Dombo" Dombrowski',role='Co-founder · fabricator and racer',line='"We\'ll test it on Canton."',accent='#8F5A06',cloth=('apron',STEEL),face='square',hair=('crop',DARKSTEEL),brows='thick',mouth='grin',glasses=None,facial=('stubble',INK),head='cap',lines=True,badge='wheel',smudge=True,tint=0.14),
 dict(id='mia',name='Mia Okafor',role='Board chair · overall profit',line='"Show me what we made, and what we could have made."',accent='#2A6C9C',cloth=('blazer','#27475E'),face='oval',hair=('natural',INK),streak=True,brows='arched',mouth='neutral',glasses=None,facial=None,head=None,lines=True,badge='bars',earrings=True,tint=0.14),
 dict(id='dev',name='Dev Raman',role='Board · operations and service',line='"A rider who cannot buy today buys somewhere else tomorrow."',accent='#12705A',cloth=('lanyard','#3D6A63'),face='round',hair=('swept',INK),brows='straight',mouth='smile',glasses=None,facial=('beard',INK),head=None,lines=False,badge='box',tint=0.14),
 dict(id='lena',name='Lena Fischer',role='Board · finance and inventory',line='"Inventory is a loan we make to ourselves."',accent='#8F5A06',cloth=('collar','#6B5B3A'),face='long',hair=('bob',DARKSTEEL),brows='arched',mouth='neutral',glasses='rect',facial=None,head=None,lines=False,badge='coins',tint=0.14),
 dict(id='tomas',name='Tomas Brandt',role='Board · strategy and forecasting',line='"The number is not the point. Being right about it is."',accent='#5E5BA8',cloth=('crew','#4A4880'),face='square',hair=('balding',SILVER),brows='thick',mouth='smirk',glasses='round',facial=('goatee',SILVER),head=None,lines=True,badge='chart',tint=0.14),
 dict(id='aisha',name='Aisha Khan',role='Board · risk and cost control',line='"Cheap is fine until it is late."',accent='#B0432C',cloth=('blazer','#7A3A2E'),face='oval',hair=('long',INK),brows='arched',mouth='smile',glasses=None,facial=None,head=None,lines=False,badge='shield',pin=True,tint=0.14),
 dict(id='priya',name='Priya',role='Analyst',line='',accent=STEEL,cloth=('crew','#5A6C70'),face='oval',hair=('swept',INK),brows='straight',mouth='smile',glasses='rect',facial=None,head=None,lines=False,badge=None,tint=0.16),
 dict(id='marcus',name='Marcus',role='Analyst',line='',accent=STEEL,cloth=('collar','#4F6168'),face='square',hair=('bald',INK),brows='thick',mouth='smile',glasses=None,facial=('beard',INK),head=None,lines=False,badge=None,tint=0.16),
 dict(id='elena',name='Elena',role='Analyst',line='',accent=STEEL,cloth=('crew','#6C7F85'),face='round',hair=('bun',DARKSTEEL),brows='arched',mouth='smile',glasses=None,facial=None,head=None,lines=False,badge=None,tint=0.16),
 dict(id='kwame',name='Kwame',role='Analyst',line='',accent=STEEL,cloth=('collar','#3F5158'),face='oval',hair=('crop',INK),brows='straight',mouth='grin',glasses='round',facial=None,head=None,lines=False,badge=None,tint=0.16),
 dict(id='sofia',name='Sofia',role='Analyst',line='',accent=STEEL,cloth=('crew','#5E7077'),face='long',hair=('curly',INK),brows='arched',mouth='smirk',glasses=None,facial=None,head=None,lines=False,badge=None,tint=0.16),
 dict(id='jun',name='Jun',role='Analyst',line='',accent=STEEL,cloth=('crew','#4A5D63'),face='round',hair=('fringe',INK),brows='straight',mouth='neutral',glasses='round',facial=None,head=None,lines=False,badge=None,tint=0.16),
]
# ---------------------------------------------------------------------------------------------------- parts
def darker(h,f=0.78):
    h=h.lstrip('#');r,g,b=[int(h[i:i+2],16) for i in (0,2,4)];return '#%02X%02X%02X'%(int(r*f),int(g*f),int(b*f))
FACE={'oval':'<ellipse cx="200" cy="190" rx="74" ry="92"/>','round':'<ellipse cx="200" cy="192" rx="82" ry="86"/>','long':'<ellipse cx="200" cy="192" rx="68" ry="100"/>',
      'square':'<path d="M126 150 Q126 100 200 100 Q274 100 274 150 L274 226 Q274 296 200 298 Q126 296 126 226 Z"/>'}
CHIN={'oval':282,'round':278,'long':292,'square':298}
def hair(style,c):
    """returns (back, front) fragments"""
    f=lambda d:f'<path d="{d}" fill="{c}"/>';b=''; fr=''
    if style=='crop':fr=f('M128 168 C126 112 160 92 200 92 C240 92 274 112 272 168 C262 142 240 128 200 128 C160 128 138 142 128 168 Z')
    elif style=='swept':fr=f('M126 174 C118 108 160 84 208 88 C254 92 284 122 274 174 C268 152 252 136 224 130 C198 142 156 140 126 174 Z')
    elif style=='fringe':b=f('M120 190 C112 110 150 84 200 84 C250 84 288 110 280 190 Q284 226 262 232 L138 232 Q116 226 120 190 Z');fr=f('M124 156 C130 108 270 108 276 156 C262 144 236 134 200 138 C164 134 138 144 124 156 Z')
    elif style=='bob':b=f('M116 190 C108 108 150 82 200 82 C250 82 292 108 284 190 L290 276 Q250 288 244 252 L156 252 Q150 288 110 276 Z');fr=f('M128 154 C150 120 250 120 272 154 C250 142 222 136 200 138 C178 136 150 142 128 154 Z')
    elif style=='long':b=f('M112 190 C104 98 150 80 200 80 C250 80 296 98 288 190 L304 340 Q250 362 238 304 L162 304 Q150 362 96 340 Z');fr=f('M126 170 C130 112 170 98 212 100 C252 104 276 128 274 170 C248 142 208 134 170 142 C150 148 134 158 126 170 Z')
    elif style=='ponytail':b=f('M258 128 C328 112 350 196 326 276 C318 298 302 290 306 266 C312 214 296 170 262 156 Z');fr=f('M126 172 C120 110 160 88 204 90 C252 92 282 120 274 172 C262 148 240 132 204 130 C166 130 140 148 126 172 Z')
    elif style=='bun':b=f('M172 86 a28 28 0 1 1 56 0 a28 28 0 1 1 -56 0 Z');fr=f('M128 170 C126 112 160 92 200 92 C240 92 274 112 272 170 C262 142 240 128 200 128 C160 128 138 142 128 170 Z')
    elif style=='curly':fr=''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x,y,r in ((136,160,26),(152,122,30),(188,104,34),(226,108,32),(256,128,30),(268,166,26),(124,190,16),(276,190,16),(200,128,22)))
    elif style=='natural':b=f('M100 190 a100 100 0 1 1 200 0 Z').replace('M100 190','M100 176') ;b=f'<circle cx="200" cy="152" r="104" fill="{c}"/>';fr=f('M138 146 Q200 92 262 146 Q200 112 138 146 Z')
    elif style=='balding':b=f('M126 176 C120 150 124 130 136 118 L142 172 Z')+f('M274 176 C280 150 276 130 264 118 L258 172 Z')
    elif style=='bald':b=''
    return b,fr
def brows(kind,c):
    w={'straight':6,'arched':6,'thick':10,'concerned':7,'raised':6}[kind]
    if kind=='concerned':d='M146 174 L190 160 M210 160 L254 174'
    elif kind=='raised':d='M146 164 Q168 150 192 160 M208 160 Q232 150 254 164'
    elif kind=='arched':d='M146 172 Q168 154 192 166 M208 166 Q232 154 254 172'
    elif kind=='thick':d='M146 168 L192 164 M208 164 L254 168'
    else:d='M146 168 L192 165 M208 165 L254 168'
    return f'<path d="{d}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" fill="none"/>'
def mouth(kind,col=INK):
    if kind=='smile':return f'<path d="M176 246 Q200 268 224 246" stroke="{col}" stroke-width="5" stroke-linecap="round" fill="none"/>'
    if kind=='grin':return f'<path d="M168 242 Q200 284 232 242 Z" fill="{INK}"/><path d="M176 243 Q200 262 224 243 Z" fill="#fff"/>'
    if kind=='frown':return f'<path d="M176 258 Q200 240 224 258" stroke="{col}" stroke-width="5" stroke-linecap="round" fill="none"/>'
    if kind=='smirk':return f'<path d="M178 252 Q206 258 228 242" stroke="{col}" stroke-width="5" stroke-linecap="round" fill="none"/>'
    return f'<path d="M182 252 L218 252" stroke="{col}" stroke-width="5" stroke-linecap="round" fill="none"/>'
def facial(kind,c):
    if not kind:return '',INK
    if kind=='stubble':return f'<path d="M128 222 Q130 292 200 298 Q270 292 272 222 Q244 266 200 266 Q156 266 128 222 Z" fill="{c}" opacity=".24"/>',INK
    if kind=='beard':return f'<path d="M126 206 Q122 306 200 312 Q278 306 274 206 Q252 268 200 272 Q148 268 126 206 Z" fill="{c}"/><path d="M168 232 Q184 222 200 230 Q216 222 232 232 Q216 240 200 236 Q184 240 168 232 Z" fill="{c}"/>',INK
    if kind=='goatee':return f'<path d="M180 262 Q200 258 220 262 Q216 292 200 296 Q184 292 180 262 Z" fill="{c}"/><path d="M170 232 Q186 222 200 230 Q214 222 230 232 Q214 240 200 236 Q186 240 170 232 Z" fill="{c}"/>',INK
    return '',INK
def glasses(kind):
    if not kind:return ''
    if kind=='round':return f'<g fill="#fff" fill-opacity=".18" stroke="{INK}" stroke-width="5"><circle cx="168" cy="190" r="27"/><circle cx="232" cy="190" r="27"/></g><path d="M195 187 Q200 181 205 187 M141 188 L126 184 M259 188 L274 184" stroke="{INK}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    return f'<g fill="#fff" fill-opacity=".18" stroke="{INK}" stroke-width="5"><rect x="139" y="172" width="54" height="40" rx="11"/><rect x="207" y="172" width="54" height="40" rx="11"/></g><path d="M193 188 Q200 183 207 188 M139 186 L126 183 M261 186 L274 183" stroke="{INK}" stroke-width="5" fill="none" stroke-linecap="round"/>'
def clothing(kind,c,accent,pin=False):
    c2=darker(c);torso=f'<path d="M24 500 C24 410 80 352 156 334 Q200 352 244 334 C320 352 376 410 376 500 Z" fill="{c}"/>'
    neckline=''
    if kind=='crew':neckline=f'<path d="M166 334 Q200 366 234 334 Q200 346 166 334 Z" fill="{SHADE}"/><path d="M166 334 Q200 368 234 334" stroke="{c2}" stroke-width="7" fill="none"/>'
    elif kind=='collar':neckline=f'<path d="M168 334 L200 392 L232 334 Z" fill="{SHADE}"/><path d="M162 330 L198 350 L176 384 Z M238 330 L202 350 L224 384 Z" fill="#F2F5F6" stroke="{c2}" stroke-width="3"/>'
    elif kind=='blazer':neckline=f'<path d="M170 334 L200 410 L230 334 Z" fill="#F2F5F6"/><path d="M168 334 L200 410 L156 440 L128 372 Z" fill="{c2}"/><path d="M232 334 L200 410 L244 440 L272 372 Z" fill="{c2}"/><path d="M168 334 L200 392 L232 334 Z" fill="{SHADE}" opacity=".0"/>'+(f'<g transform="translate(250 392)"><path d="M0 -12 L11 -8 L11 4 Q0 14 -11 4 L-11 -8 Z" fill="{accent}" stroke="#fff" stroke-width="2"/></g>' if pin else '')
    elif kind=='apron':neckline=f'<path d="M166 334 Q200 368 234 334 Q200 346 166 334 Z" fill="{SHADE}"/><path d="M158 336 L146 500 L254 500 L242 336 Q200 358 158 336 Z" fill="{INK}"/><path d="M158 336 L112 372 M242 336 L288 372" stroke="{INK}" stroke-width="12" stroke-linecap="round"/><rect x="176" y="430" width="48" height="30" rx="4" fill="none" stroke="{STEEL}" stroke-width="4"/>'
    elif kind=='lanyard':neckline=f'<path d="M168 334 L200 392 L232 334 Z" fill="{SHADE}"/><path d="M162 330 L198 350 L176 384 Z M238 330 L202 350 L224 384 Z" fill="#F2F5F6" stroke="{c2}" stroke-width="3"/><path d="M178 336 L196 440 M222 336 L204 440" stroke="{INK}" stroke-width="6"/><rect x="178" y="436" width="44" height="58" rx="7" fill="#fff" stroke="{INK}" stroke-width="4"/><rect x="188" y="446" width="24" height="24" rx="4" fill="{accent}"/><path d="M186 482 L214 482" stroke="{STEEL}" stroke-width="5"/>'
    return torso+neckline
def headwear(kind,accent):
    if kind=='cap':return f'<path d="M122 160 C122 96 278 96 278 160 Z" fill="{INK}"/><path d="M116 164 Q200 142 284 164 Q296 174 282 180 Q200 158 118 180 Q104 174 116 164 Z" fill="{darker(INK,.9)}" stroke="{STEEL}" stroke-width="3"/><path d="M122 158 Q200 140 278 158" stroke="{STEEL}" stroke-width="6" fill="none"/><circle cx="200" cy="98" r="7" fill="{STEEL}"/>'
    if kind=='safety':return f'<path d="M130 132 C150 112 250 112 270 132" stroke="{INK}" stroke-width="9" fill="none" stroke-linecap="round"/><g fill="#CFE3EA" stroke="{INK}" stroke-width="5"><rect x="146" y="104" width="52" height="32" rx="12"/><rect x="202" y="104" width="52" height="32" rx="12"/></g>'
    return ''
# the badge that says what their job is, a white drawing on the accent colour
def badge(kind,accent):
    if not kind:return ''
    g=f'<g transform="translate(330 438)"><circle r="50" fill="{accent}" stroke="#fff" stroke-width="5"/><g stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">'
    ic={'notebook':'<rect x="-24" y="-28" width="48" height="56" rx="6"/><path d="M-14 14 Q-8 -14 2 2 T18 -14"/><path d="M-14 22 L14 22" opacity=".6"/>',
        'wheel':'<circle r="26"/><circle r="5" fill="#fff"/><path d="M0 -26 V26 M-26 0 H26 M-18 -18 L18 18 M-18 18 L18 -18" stroke-width="3"/>',
        'bars':'<rect x="-26" y="-4" width="18" height="30" fill="#fff"/><rect x="2" y="-28" width="22" height="54" stroke-dasharray="7 6"/><path d="M-30 30 H30"/>',
        'box':'<path d="M0 -28 L26 -14 V14 L0 28 L-26 14 V-14 Z"/><path d="M-26 -14 L0 0 L26 -14 M0 0 V28"/>',
        'coins':'<ellipse cx="0" cy="-14" rx="24" ry="9"/><path d="M-24 -14 V0 Q0 14 24 0 V-14"/><path d="M-24 0 V14 Q0 28 24 14 V0"/>',
        'chart':'<path d="M-28 22 L-10 -2 L4 10 L26 -22"/><circle cx="26" cy="-22" r="4" fill="#fff"/><path d="M-28 28 H28" opacity=".6"/>',
        'shield':'<path d="M0 -28 L24 -18 V4 Q24 22 0 30 Q-24 22 -24 4 V-18 Z"/><path d="M0 -12 V6" stroke-width="6"/><circle cy="16" r="2.5" fill="#fff"/>'}[kind]
    return g+ic+'</g></g>'
def svg(p,uid=None,mood=None,crop=False):
    p=dict(p)
    if mood=='smile':p['mouth']='smile'
    elif mood=='neutral':p['mouth']='neutral'
    elif mood=='concern':p['mouth']='frown';p['brows']='concerned'
    uid=uid or p['id'];ac=p['accent'];hc=p['hair'][1];ink=INK
    hb,hf=hair(p['hair'][0],hc);fb,mcol=facial(p['facial'][0],p['facial'][1]) if p['facial'] else ('',INK)
    kind,cc=p['cloth']
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{"50 40 300 300" if crop else "0 0 400 500"}" role="img" aria-label="Illustrated portrait of {re.sub(chr(34),"",p["name"])}">'
    s+=f'<rect width="400" height="500" rx="26" fill="{ac}" fill-opacity="{p["tint"]}"/><circle cx="200" cy="215" r="150" fill="{ac}" fill-opacity=".14"/>'
    if p['hair'][0]=='natural' or True:s+=hb
    s+=clothing(kind,cc,ac,p.get('pin',False))
    s+=f'<path d="M172 262 L172 336 Q200 358 228 336 L228 262 Z" fill="{SHADE}"/><path d="M172 286 Q200 312 228 286 L228 308 Q200 330 172 308 Z" fill="#B7C3C7" opacity=".7"/>'
    s+=f'<ellipse cx="124" cy="202" rx="12" ry="19" fill="{SKIN}" stroke="{ink}" stroke-width="3"/><ellipse cx="276" cy="202" rx="12" ry="19" fill="{SKIN}" stroke="{ink}" stroke-width="3"/>'
    if p.get('earrings'):s+=f'<circle cx="122" cy="226" r="6" fill="{ac}"/><circle cx="278" cy="226" r="6" fill="{ac}"/>'
    s+=f'<g fill="{SKIN}" stroke="{ink}" stroke-width="4">{FACE[p["face"]]}</g>'
    if p.get('smudge'):s+=f'<path d="M232 226 L252 218 L254 228 L234 236 Z" fill="{DARKSTEEL}" opacity=".5"/>'
    s+=fb
    s+=f'<g fill="{ink}"><ellipse cx="168" cy="190" rx="6.5" ry="8"/><ellipse cx="232" cy="190" rx="6.5" ry="8"/></g>'
    s+=f'<g transform="translate(0 {-12 if p["glasses"]=="round" else -7 if p["glasses"] else 0})">'+brows(p['brows'],hc if hc not in (SILVER,) else DARKSTEEL)+'</g>'
    s+=f'<path d="M200 196 L195 226 Q201 232 210 227" stroke="{ink}" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    if p['facial'] and p['facial'][0]=='beard':s+=f'<ellipse cx="200" cy="254" rx="31" ry="16" fill="{SKIN}"/>'   # a bare patch, so the mouth shows through a beard
    s+=mouth(p['mouth'],mcol)
    if p.get('lines'):s+=f'<path d="M150 228 Q146 246 156 262 M250 228 Q254 246 244 262 M172 138 L228 138" stroke="{ink}" stroke-opacity=".28" stroke-width="3" fill="none" stroke-linecap="round"/>'
    s+=glasses(p['glasses'])
    s+=hf
    if p.get('streak'):s+=f'<path d="M150 112 Q200 84 252 112 Q214 100 150 112 Z" fill="{SILVER}" opacity=".9"/><path d="M128 150 Q132 132 146 122" stroke="{SILVER}" stroke-width="7" fill="none" stroke-linecap="round"/>'
    s+=headwear(p['head'],ac)
    if not crop:s+=badge(p['badge'],ac)
    return s+'</svg>'
# ---------------------------------------------------------------------------------------------------- the composite sheet
def sheet():
    def fig(p,big=False):
        cap=f'<div class="n">{p["name"]}</div><div class="r">{p["role"]}</div>'+(f'<div class="q">{p["line"]}</div>' if p['line'] else '')
        return f'<figure class="{"big" if big else ""}">{svg(p,"s_"+p["id"])}<figcaption>{cap}</figcaption></figure>'
    f=[p for p in P if p['id'] in ('rosa','kenny')];b=[p for p in P if p['id'] in ('mia','dev','lena','tomas','aisha')];a=[p for p in P if p['role']=='Analyst']
    css='''*{box-sizing:border-box}body{margin:0;background:#EFF2F1;font-family:Inter,Arial,sans-serif;color:#17272D;padding:46px 56px 40px;width:2000px}
h1{font-size:44px;margin:0 0 6px;letter-spacing:-.02em}.sub{font-size:19px;color:#566B72;margin:0 0 30px;max-width:1500px;line-height:1.45}
h2{font-size:15px;letter-spacing:.2em;text-transform:uppercase;color:#566B72;margin:30px 0 14px}
.row{display:grid;gap:22px}.r2{grid-template-columns:repeat(2,300px)}.r5{grid-template-columns:repeat(5,1fr)}.r6{grid-template-columns:repeat(6,1fr)}
figure{margin:0}figure svg{width:100%;display:block;border-radius:26px;box-shadow:0 1px 0 #D2DADC}figcaption{padding:10px 4px 0}
.n{font-weight:700;font-size:20px}.r{font-size:15px;color:#566B72;margin-top:2px}.q{font-size:15px;font-style:italic;color:#17272D;margin-top:8px;line-height:1.4}
.big .n{font-size:24px}.big svg{width:360px}.foot{margin-top:34px;font-size:14px;color:#566B72;border-top:1px solid #D2DADC;padding-top:14px;max-width:1700px;line-height:1.5}'''
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>{css}</style></head><body><h1>Gradient Foundry: the people</h1>
<p class="sub">Composite portraits, each assembled from what the story says about the person: their job, their manner and the props that go with it. The story never describes what anyone looks like, so the faces are invented, and they are drawn in the brand's ink and steel so that no skin tone or background is guessed from a name.</p>
<h2>The founders</h2><div class="row r2" style="grid-template-columns:repeat(2,380px)">{"".join(fig(p,True) for p in f)}</div>
<h2>The board, who review you every year</h2><div class="row r5">{"".join(fig(p) for p in b)}</div>
<h2>The six analysts</h2><div class="row r6">{"".join(fig(p) for p in a)}</div>
<div class="foot">The analysts have no fixed personalities: each world draws how optimistic and how noisy each one is, so they carry no job props. Portraits are illustrations for the story and the Guide, not photographs of anyone.</div></body></html>'''
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    for p in P:open(os.path.join(OUT,f"{P.index(p)+1:02d}_{p['id']}.svg"),'w',encoding='utf-8').write(svg(p))
    html=os.path.join(HERE,'_sheet.html');open(html,'w',encoding='utf-8').write(sheet())
    with sync_playwright() as pw:
        b=pw.chromium.launch();pg=b.new_page(viewport={'width':2000,'height':1200});pg.goto('file://'+html);pg.wait_for_timeout(400)
        pg.screenshot(path=os.path.join(HERE,'Gradient_Foundry_People_Composite.png'),full_page=True)
        for p in P:
            q=b.new_page(viewport={'width':400,'height':500},device_scale_factor=2);q.set_content(f'<body style="margin:0">{svg(p)}</body>');q.wait_for_timeout(80)
            q.locator('svg').screenshot(path=os.path.join(OUT,f"{P.index(p)+1:02d}_{p['id']}.png"));q.close()
        b.close()
    os.remove(html);print('portraits',len(P),'written to',OUT)
