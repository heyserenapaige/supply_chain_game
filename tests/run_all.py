"""Runs every check in turn. First it confirms the pieces still rebuild the page that is there.
    python3 run_all.py            everything (about 5 minutes)       python3 run_all.py --quick   skip the slow baseline comparison"""
import subprocess,sys,os,time
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE)
steps=[('build matches the page',[sys.executable,os.path.join(SRC,'build.py'),'--check']),('season-end stop and money',[sys.executable,'test_stop.py']),('spacing',[sys.executable,'test_spacing.py']),('pooling card (A3)',[sys.executable,'test_pooling.py']),('development page',[sys.executable,'test_dev.py']),('what it was worth card (A2)',[sys.executable,'test_worth.py']),('company story',[sys.executable,'test_story.py']),('guide, updates, references',[sys.executable,'test_guide.py']),('layout and readability',[sys.executable,'test_layout.py']),('corrections',[sys.executable,'test_corrections.py']),('people and their faces',[sys.executable,'test_people.py']),('utilization views',[sys.executable,'test_utilization.py']),('course lens (B)',[sys.executable,'test_lens.py']),('port queue (C, stage 1)',[sys.executable,'test_portqueue.py']),('waiting-line strike rule (C, stage 2)',[sys.executable,'test_strikequeue.py']),('air fees (Director Track)',[sys.executable,'test_fees.py']),('batching Guide card (C, R27, stage 1)',[sys.executable,'test_batching.py']),('production run setup cost (C, R27, stage 2)',[sys.executable,'test_batchrule.py']),('Planner risk figures',[sys.executable,'test_risk.py']),('supplier\'s side (C, R25)',[sys.executable,'test_supplier.py']),('Guide in frames',[sys.executable,'test_guideframes.py'])]
if '--quick' not in sys.argv:steps+= [('unchanged results: Analyst',[sys.executable,'test_baseline.py','A']),('unchanged results: Director',[sys.executable,'test_baseline.py','D'])]
bad=[]
for name,cmd in steps:
    t=time.time();r=subprocess.run(cmd,cwd=HERE,capture_output=True,text=True);last=(r.stdout.strip().splitlines() or [''])[-1]
    print(f'{"ok  " if r.returncode==0 else "FAIL"}  {name:34s} {time.time()-t:5.0f}s  {last[:90]}')
    if r.returncode:bad.append(name);print(r.stdout[-900:],r.stderr[-400:])
print('\nALL CHECKS PASSED' if not bad else '\nFAILED: '+', '.join(bad));sys.exit(1 if bad else 0)
