#!/usr/bin/env python3
"""Does the golden record notice? (Package C, R46, chunk R1.) A safety net that never fails proves nothing, so this test plays two scenarios on altered copies of the game and checks the record's verdict:
(1) a harmless change, a JavaScript comment added to the page: the record finds no difference.   (2) a change to a number the game's results depend on (the premium on a spot buy): the record reports a difference in the
result of the year.   (3) a change to a word on a screen (the Design room's heading): the record reports it, in the Design room's text only.   (4) a change of a rounding-sized kind (1e-12 on a result) passes the comparison
and one of 1e-6 does not (the tolerance is what the record promises).   (5) a field added to or removed from a result is reported.
Run:  python3 tests/test_golden_catches.py   (needs Python 3 and Playwright; about one minute)"""
import os,sys,tempfile,copy
from concurrent.futures import ProcessPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import golden_lib as g,test_golden as tg
results=[]
def report(name,ok,detail=''):
    results.append(bool(ok));print(('PASS  ' if ok else 'FAIL  ')+name+('  '+str(detail) if detail else ''))
ONLY=['a-default','d-default']
def mutate(name,fn):
    h=open(g.GAME,encoding='utf-8').read();m=fn(h);assert m!=h,name
    p=os.path.join(tempfile.gettempdir(),f'gf_mut_{name}.html');open(p,'w',encoding='utf-8').write(m);return p
def spot_prem(h):
    import re
    assert h.count('SPOT_PREM:55')==1,h.count('SPOT_PREM:55');return h.replace('SPOT_PREM:55','SPOT_PREM:56')
def heading(h):
    a='\\u00b7 Design room</h2>' if '\\u00b7 Design room</h2>' in h else '· Design room</h2>';assert h.count(a)==1,h.count(a);return h.replace(a,a.replace('Design room','Design studio'))
def comment(h):
    a='window.__vc={flowCalc,';assert h.count(a)==1;return h.replace(a,'/* a harmless comment */ '+a)
if __name__=='__main__':
    gold=g.load_gold();specs=[s for s in g.SCENARIOS if s['id'] in ONLY]
    def run(path):
        with ProcessPoolExecutor(2) as ex:return {o['id']:o for o in ex.map(tg.play,specs,[path]*len(specs))}
    out={}
    for name,fn in (('comment',comment),('spot',spot_prem),('heading',heading)):
        out[name]=tg.check(gold,run(mutate(name,fn)),only=ONLY)
    yd,sd,pd,er=out['comment']
    report('a harmless change (a comment added to the page) is not reported: no difference in any year, screen, plan or advice',not yd and not sd and not pd and not er,(yd+sd+pd)[:2])
    yd,sd,pd,er=out['spot']
    report('a change to a number the results depend on (the spot-buy premium) is reported in the years of the Director scenario that buys on the spot, and not in the Analyst scenario',any(p.startswith('d-default') for p,_,_ in yd) and not any(p.startswith('a-default') for p,_,_ in yd),f'{len(yd)} differences, first: '+(str(yd[0])[:140] if yd else 'none'))
    yd,sd,pd,er=out['heading']
    report('a change to a word on a screen (the Design room\'s heading) is reported as a difference in that screen\'s text in every scenario, and nowhere else',len(sd)==2 and all(p.endswith('/screens/design') for p,_,_ in sd) and not yd and not pd,[p for p,_,_ in sd])
    exp={'a':1.0,'b':[1.0,2.0],'c':{'d':5.0},'s':'x'}
    ok1=not g.compare(exp,{'a':1.0+1e-12,'b':[1.0,2.0],'c':{'d':5.0},'s':'x'});ok2=bool(g.compare(exp,{'a':1.0+1e-6,'b':[1.0,2.0],'c':{'d':5.0},'s':'x'}))
    ok3=any(p=='/e' for p,_,_ in g.compare(exp,dict(exp,e=1)))and any(p=='/c/d' for p,_,_ in g.compare(exp,{'a':1.0,'b':[1.0,2.0],'c':{},'s':'x'}))and bool(g.compare(exp,{'a':1.0,'b':[1.0],'c':{'d':5.0},'s':'x'}))and bool(g.compare(exp,dict(exp,s='y')))
    report('the comparison accepts a difference of 1e-12 and rejects one of 1e-6, and reports a field that appears, a field that disappears, a list of another length and another word',ok1 and ok2 and ok3,{'1e-12 passes':ok1,'1e-6 fails':ok2,'structure':ok3})
    print('\nSUMMARY: '+('all checks passed' if all(results) else f'{results.count(False)} FAILED'));sys.exit(0 if all(results) else 1)
