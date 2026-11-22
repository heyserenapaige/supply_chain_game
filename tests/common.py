"""Shared set-up for the checks. They play the built page in a hidden browser (Playwright) and measure it.
Paths: GF_URL overrides the page being tested; GF_BASELINE is the earlier game used for the unchanged-results comparison."""
import os,sys,time
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE)
PREVIEW=os.environ.get('GF_URL','file://'+os.path.join(SRC,'Gradient_Foundry_Practice_Sim.html'))
# the earlier released game, used only by test_baseline: put it next to this folder or point GF_BASELINE at it
_b=os.environ.get('GF_BASELINE') or os.path.join(os.path.dirname(SRC),'Volt_Cycles_Practice_Sim.html')
BASELINE=_b if _b.startswith('file://') else 'file://'+_b
BASELINE_FILE=BASELINE[len('file://'):]
# a plan that deliberately makes far too many bikes, so there are leftovers at the end of September
SETUP="""()=>{const vc=window.__vc,G=vc.G();G.opts=[0,2];G.D=vc.calcDesign(G.opts,G.y);document.getElementById('lockD').click();G.fc={C:G.cons.C,T:G.cons.T};document.getElementById('lockF').click();vc.applySchedule(0,0,3,42,18);vc.applySchedule(1,0,6,26,12);vc.render();}"""
FAILS=[]
def new_game(pg,track,seed='overstock1',help=2,url=None):
    pg.goto(url or PREVIEW);pg.wait_for_timeout(450)
    pg.evaluate("({t,s,h})=>{window.__vc.newGame({events:false,help:h,seed:s,track:t,fire:false});window.__vc.render();}",{'t':track,'s':seed,'h':help});pg.wait_for_timeout(200)
    pg.evaluate(SETUP);pg.wait_for_timeout(200)
def report(name,ok,detail=''):
    print(('PASS  ' if ok else 'FAIL  ')+name+('  '+detail if detail else ''))
    if not ok:FAILS.append(name)
def finish():
    print('\nSUMMARY:',('all checks passed' if not FAILS else f'{len(FAILS)} FAILED: '+'; '.join(FAILS)));sys.exit(1 if FAILS else 0)
