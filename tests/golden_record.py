#!/usr/bin/env python3
"""Records the golden record from the current build: plays every scenario in golden_lib.SCENARIOS (four at a time) and writes tests/golden/golden_v1.json.gz.
    python3 tests/golden_record.py            record (replaces the file: do this only when a change is meant to alter what the game does)
    python3 tests/golden_record.py --verify    play everything twice and check the two runs agree exactly, without writing anything
Read golden_lib.py for why and when."""
import os,sys,json,gzip,time,hashlib
from concurrent.futures import ProcessPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import golden_lib as g
def play_all():
    with ProcessPoolExecutor(4) as ex:outs=list(ex.map(g.run_scenario,g.SCENARIOS))
    return {o['id']:o for o in outs}
if __name__=='__main__':
    t0=time.time();gh=hashlib.sha256(open(g.GAME,'rb').read()).hexdigest()
    if '--verify' in sys.argv:
        a=play_all();b=play_all();bad=0
        for k in a:
            d=g.compare(a[k],b[k],tol=0.0)
            print(f"{k:14s} {'identical' if not d else str(len(d))+' differences'}  {d[:3] if d else ''}");bad+=bool(d)
        print(f"{len(a)} scenarios twice in {time.time()-t0:.0f}s: "+('deterministic' if not bad else f'{bad} NOT deterministic'));sys.exit(1 if bad else 0)
    rec=play_all();errs={k:v['errors'] for k,v in rec.items() if v['errors']}
    if errs:print('page errors while recording:',errs);sys.exit(1)
    os.makedirs(os.path.dirname(g.GOLD),exist_ok=True)
    doc={'about':'The golden record of Gradient Foundry: see tests/golden_lib.py. Re-record only for a change that is meant to alter what the game does.','recorded_from_sha256':gh,'recorded_at':time.strftime('%Y-%m-%d %H:%M UTC',time.gmtime()),'scenarios':rec}
    with gzip.open(g.GOLD,'wt',encoding='utf-8',compresslevel=9) as f:json.dump(doc,f,separators=(',',':'))
    print(f"recorded {len(rec)} scenarios, {sum(len(v['years']) for v in rec.values())} game-years in {time.time()-t0:.0f}s; {os.path.getsize(g.GOLD)/1024:.0f} KB; built game sha256 {gh[:16]}")
