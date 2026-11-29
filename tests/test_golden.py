#!/usr/bin/env python3
"""The golden record test (Package C, R46, chunk R1): plays every scenario in golden_lib.SCENARIOS on the build and compares everything with tests/golden/golden_v1.json.gz.
(1) Every scenario plays without a page error.   (2) The result record of every year of every scenario equals the recorded one: every number to a relative 1e-9, no field added or lost.   (3) The text of the Design, Forecast,
Production, Board and final screens equals the recorded text word for word.   (4) The Planner's plans and expected profits and the contract advice equal the recorded ones.
When a check fails it prints the first differences with their paths, so a refactor can see where it changed something.  Read golden_lib.py before re-recording.
Run:  python3 tests/test_golden.py            (needs Python 3 and Playwright; about one minute)
      python3 tests/test_golden.py --game path/to/another_build.html     compare another build, for example a work in progress"""
import os,sys,time
from concurrent.futures import ProcessPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import golden_lib as g
results=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
def play(spec,game=None):return g.run_scenario(spec,game or g.GAME)
def play_all(game):
    with ProcessPoolExecutor(4) as ex:
        return {o['id']:o for o in ex.map(play,g.SCENARIOS,[game]*len(g.SCENARIOS))}
def check(gold,got,only=None):
    """Returns (years, screens, planner and advice) as lists of differences, and the page errors."""
    yd=[];sd=[];pd=[];errs=[]
    for sid,exp in gold['scenarios'].items():
        if only and sid not in only:continue
        o=got.get(sid)
        if o is None:yd.append((sid,'<scenario>','played','missing'));continue
        errs+=[(sid,e) for e in o['errors']]
        yd+=[(sid+p,a,b) for p,a,b in g.compare(exp['years'],o['years'],'/years')]
        for k in sorted(set(exp['screens'])|set(o['screens'])):
            a,b=exp['screens'].get(k),o['screens'].get(k)
            if a!=b:sd.append((f'{sid}/screens/{k}',g.text_diff(a or '',b or ''),''))
        pd+=[(sid+p,a,b) for p,a,b in g.compare({'planner':exp['planner'],'advice':exp['advice'],'spot':exp.get('spotResult'),'closeout':exp.get('closeResult')},{'planner':o['planner'],'advice':o['advice'],'spot':o.get('spotResult'),'closeout':o.get('closeResult')})]
    return yd,sd,pd,errs
def show(d,n=6):return [f"{p}: {str(a)[:70]} -> {str(b)[:70]}" for p,a,b in d[:n]]
if __name__=='__main__':
    game=g.GAME
    if '--game' in sys.argv:game=os.path.abspath(sys.argv[sys.argv.index('--game')+1])
    gold=g.load_gold();t0=time.time();got=play_all(game)
    yd,sd,pd,errs=check(gold,got)
    print(f"{len(gold['scenarios'])} scenarios, {sum(len(v['years']) for v in gold['scenarios'].values())} game-years played in {time.time()-t0:.0f}s; recorded {gold['recorded_at']} from a build with sha256 {gold['recorded_from_sha256'][:12]}")
    report('every scenario plays without a page error, and every scenario in the record is played',not errs and set(got)==set(gold['scenarios']),errs[:2])
    report('the result record of every year of every scenario equals the recorded one: every number to a relative 1e-9, and no field added or lost',not yd,f'{len(yd)} differences: '+'; '.join(show(yd)) if yd else f"{sum(len(v['years']) for v in gold['scenarios'].values())} game-years")
    report('the text of the Design, Forecast, Production, Board and final screens equals the recorded text word for word',not sd,f'{len(sd)} differ: '+'; '.join(show(sd,3)) if sd else f"{sum(len(v['screens']) for v in gold['scenarios'].values())} screens")
    report('the Planner\'s plans and expected profits, the contract advice, the spot buys and the closeouts equal the recorded ones',not pd,f'{len(pd)} differences: '+'; '.join(show(pd)) if pd else 'planner, advice, spot buys, closeouts')
    print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
