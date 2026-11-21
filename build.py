#!/usr/bin/env python3
"""Joins the pieces listed in manifest.json, in order, into the single Gradient_Foundry_UI_Preview.html.

    python3 build.py              build the page into this folder (Gradient_Foundry_UI_Preview.html)
    python3 build.py --check      build in memory and say whether it matches the page that is already there (changes nothing)
    python3 build.py --out FILE   build to another file (for example to try a change without touching the real page)
    python3 build.py --also DIR   build the page here and also put a copy in DIR (for example a folder you share from)

The pieces are joined byte for byte with nothing added between them, so the page is exactly the pieces and nothing else.
"""
import sys,os,json,hashlib
HERE=os.path.dirname(os.path.abspath(__file__))
DEFAULT=os.path.join(HERE,'Gradient_Foundry_UI_Preview.html')
def build():
    m=json.load(open(os.path.join(HERE,'manifest.json')))
    parts=[]
    for p in m['pieces']:
        fp=os.path.join(HERE,p)
        if not os.path.exists(fp):sys.exit(f'Missing piece: {p} (it is listed in manifest.json)')
        parts.append(open(fp,'rb').read())
    return b''.join(parts),m['pieces']
def sha(b):return hashlib.sha256(b).hexdigest()
if __name__=='__main__':
    a=sys.argv[1:];data,pieces=build()
    if '--check' in a:
        target=DEFAULT
        if not os.path.exists(target):sys.exit('There is no built page to compare with yet. Run: python3 build.py')
        cur=open(target,'rb').read()
        if cur==data:print(f'OK: the {len(pieces)} pieces rebuild the page exactly ({len(data):,} bytes, sha256 {sha(data)[:16]}).')
        else:
            n=next((i for i,(x,y) in enumerate(zip(cur,data)) if x!=y),min(len(cur),len(data)))
            print(f'DIFFERENT: the pieces build {len(data):,} bytes but the page is {len(cur):,} bytes; they first differ at byte {n:,}.');sys.exit(1)
    else:
        out=DEFAULT
        if '--out' in a:out=a[a.index('--out')+1]
        open(out,'wb').write(data);print(f'Built {out}: {len(pieces)} pieces, {len(data):,} bytes, sha256 {sha(data)[:16]}.')
        if '--also' in a:
            d=a[a.index('--also')+1];os.makedirs(d,exist_ok=True);cp=os.path.join(d,os.path.basename(DEFAULT));open(cp,'wb').write(data);print(f'Copy written to {cp}.')
