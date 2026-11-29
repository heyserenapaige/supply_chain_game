#!/usr/bin/env python3
"""Audit of every place the game's code is tied to exactly two bikes (Package C, R46, chunk R1: the first part of the product registry).
Reads the source pieces named in manifest.json, finds each top-level function or data table, and counts, outside comments, the ways it names a bike:
  key string     the string literal 'C' or 'T' (a bike's key), as in  m["C"]  or  k==="T"
  dot access     .C or .T on an object, as in  R.fc.C
  object key     C: or T: as a key of an object literal, as in  {C:3,T:4}  (a data table or a result built by hand)
  destructure    {C,T} in a pattern or a shorthand object
  bike name      Commuter, Trail, Parkway or Canton inside a string (text a player reads, or a lookup by name)
  positional     a [0] or [1] index in a function that also loops over KEYS: a pair of bikes held as a two-element array
and counts the generic uses that already work for any number of bikes: KEYS (the list of bike keys) and NAME (the display names).
A function with any key string, dot access, object key or destructure is HARD-WIRED: it will need to change when the bikes become a list. Names in comments are counted apart, because they cost nothing but should read generically.
Writes ../../Gradient_Foundry_Product_Registry_Audit.xlsx (sheets: Read me, By file, Functions, Tables, Names, Tests, Plan) and prints a summary.
Run:  python3 tools/audit_two_bikes.py        (needs Python 3 and openpyxl)"""
import os,re,json,sys,glob,collections
HERE=os.path.dirname(os.path.abspath(__file__));SRC=os.path.dirname(HERE);OUT=os.path.dirname(SRC)
manifest=json.load(open(os.path.join(SRC,'manifest.json')))
KINDS=['key string','dot access','object key','destructure','bike name','positional']
RE={'key string':re.compile(r"""["']([CT])["']"""),'dot access':re.compile(r"(?<=[\w$\]\)])\.([CT])(?![\w$(])"),'object key':re.compile(r"[{,]\s*([CT])\s*:(?!:)"),'destructure':re.compile(r"\{\s*C\s*,\s*T\s*\}|\{\s*T\s*,\s*C\s*\}"),
    'bike name':re.compile(r"\b(Commuter|Trail|Parkway|Canton)\b")}
GEN=re.compile(r"\bKEYS\b|\bNAME\[")
DECL=re.compile(r"^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=")
def strip_comments(lines):
    """Returns (code, comment) per line: the part outside comments and the part inside. Block comments may span lines; // comments need a space or the line start before them (so URLs survive)."""
    out=[];inb=False
    for ln in lines:
        code='';com='';i=0;q=None
        while i<len(ln):
            ch=ln[i]
            if inb:
                j=ln.find('*/',i)
                if j<0:com+=ln[i:];i=len(ln)
                else:com+=ln[i:j];i=j+2;inb=False
                continue
            if q:
                code+=ch
                if ch=='\\' and i+1<len(ln):code+=ln[i+1];i+=2;continue
                if ch==q:q=None
                i+=1;continue
            if ch in '"\'`':q=ch;code+=ch;i+=1;continue
            if ln.startswith('/*',i):inb=True;i+=2;continue
            if ln.startswith('//',i) and (i==0 or ln[i-1] in ' \t;,)}{'):com+=ln[i:];i=len(ln);continue
            code+=ch;i+=1
        out.append((code,com))
    return out
def scan_file(path,rel):
    lines=open(path,encoding='utf-8').read().split('\n');cc=strip_comments(lines);decls=[];cur=None
    for n,(code,com) in enumerate(cc,1):
        m=DECL.match(lines[n-1]) if lines[n-1] and not lines[n-1][0].isspace() else None
        if m and not lines[n-1].startswith('/*'):
            name=m.group(1) or m.group(2);isfn=bool(m.group(1)) or bool(re.search(r"=>|=\s*(?:async\s*)?function",lines[n-1]));cur={'file':rel,'name':name,'line':n,'end':n,'fn':isfn,'hits':collections.Counter(),'gen':0,'comment_names':0,'text':[],'names':[]};decls.append(cur)
        if cur is None:continue
        cur['end']=n
        for k,rx in RE.items():
            for mm in rx.finditer(code):
                cur['hits'][k]+=1
                if k=='bike name':cur['names'].append((n,mm.group(1),code.strip()[:160]))
        cur['gen']+=len(GEN.findall(code))
        cur['comment_names']+=len(RE['bike name'].findall(com))+len(re.findall(r"\b[CT]\b(?=[ ,.)/]*(?:and|or|,)\s*[CT]\b)",com))
        cur['text'].append(code)
    for d in decls:
        body='\n'.join(d['text'])
        if d['fn'] and re.search(r"\bKEYS\b",body) and re.search(r"\[(?:0|1)\]",body):d['hits']['positional']+=len(re.findall(r"\[(?:0|1)\]",body))
        d['hard']=sum(d['hits'][k] for k in ('key string','dot access','object key','destructure'))>0
        d['total']=sum(d['hits'].values());d['lines']=d['end']-d['line']+1
    return decls,len(lines)
# Code that is DELIBERATELY about particular bikes, and why. Anything hard-wired and not listed here still has to be converted. A function here keeps working when a third product is added,
# because the bikes it names still exist; what it does not do is include the new product.
DELIBERATE={
 'PRODUCTS':'the registry: the one place the bikes are named',
 'THEMES':'market-theme data: demand multipliers and chip text per bike, keyed by bike (a bike with no entry is unaffected)',
 'EVENT_KEY':'game rule: the bike each event touches (viral reviews lift the Trail, a discount hits the Commuter)',
 'sumQuantile':'the Pooling card pools a PAIR: the sum of two demands needs another method for three (a new feature, not a refactor)',
 'poolCalc':'the Pooling card pools a pair (see sumQuantile)','poolBody':'the Pooling card pools a pair (see sumQuantile)',
 'flagStr':"'T' is the take-or-pay flag letter in a challenge code, not a bike",
 'pqPill':"'C' is the calibration label on a pill, not a bike",'pqMonthHTML':"calls pqPill('C'): a pill label",'pqWatchHTML':"calls pqPill('C'): a pill label",'supHTML':"calls pqPill('C'): a pill label",'ccGuideRender':"calls pqPill('C'): a pill label",
 'guideHTML':'Guide prose that describes the two bikes by name','meetCardHTML':'company introduction that names the two bikes','GF_BIKES':'brand artwork for the two bikes',
 'ccModel':"the Guide's worked example of a capacity reservation, built on the Commuter and Trail",'CC_MONTHS':'the same worked example',
 'TC':"the Guide's worked example of the textbook contracts, built on the Commuter",'TCQ':'the same worked example','tcGuideCardHTML':'the same worked example','tcGuideRender':'the same worked example','tcBoardHTML':'the same worked example',
 'VM':"the Guide's worked example of vendor-managed inventory, built on the Commuter",'vmGuideRender':'the same worked example','bcGuideCardHTML':"the Guide's worked example of the order size"}
all_decls=[];files=[]
for p in manifest['pieces']:
    if not p.startswith('js/'):continue
    ds,nl=scan_file(os.path.join(SRC,p),p);all_decls+=ds;files.append((p,nl,ds))
# tests: counts only
tests=[]
for t in sorted(glob.glob(os.path.join(SRC,'tests','*.py'))):
    s=open(t,encoding='utf-8').read();tests.append((os.path.basename(t),len(re.findall(r"""["']([CT])["']""",s)),len(re.findall(r"\b(Commuter|Trail)\b",s)),len(re.findall(r"\.(?:C|T)\b",s))))
tot=collections.Counter()
for d in all_decls:tot.update(d['hits'])
for d in all_decls:d['reason']=DELIBERATE.get(d['name'],'') if d['hard'] else ''
hard=[d for d in all_decls if d['hard']];fns=[d for d in all_decls if d['fn']];tabs=[d for d in all_decls if not d['fn'] and d['hard']]
summary={'files':len(files),'js_lines':sum(n for _,n,_ in files),'declarations':len(all_decls),'functions':len(fns),'hard_wired_functions':sum(1 for d in fns if d['hard']),'of_which_deliberate':sum(1 for d in all_decls if d['hard'] and d['reason']),'still_to_convert':sum(1 for d in all_decls if d['hard'] and not d['reason']),'generic_functions_using_KEYS_or_NAME':sum(1 for d in fns if d['gen'] and not d['hard']),'hard_wired_tables':len(tabs),**{k:tot[k] for k in KINDS},'generic_uses':sum(d['gen'] for d in all_decls),'names_in_comments':sum(d['comment_names'] for d in all_decls)}
if __name__=='__main__':
    import openpyxl
    from openpyxl.styles import Font,Alignment,PatternFill
    wb=openpyxl.Workbook();H=Font(bold=True,color='FFFFFF');F=PatternFill('solid',fgColor='1B4F5C')
    def sheet(name,head,rows,widths):
        ws=wb.create_sheet(name);ws.append(head)
        for c in ws[1]:c.font=H;c.fill=F;c.alignment=Alignment(wrap_text=True,vertical='top')
        for r in rows:ws.append(r)
        for i,w in enumerate(widths):ws.column_dimensions[chr(65+i)].width=w
        for row in ws.iter_rows(min_row=2):
            for c in row:c.alignment=Alignment(wrap_text=True,vertical='top')
        ws.freeze_panes='A2';ws.auto_filter.ref=ws.dimensions;return ws
    ws=wb.active;ws.title='Read me'
    for r in [['Gradient Foundry: where the code is tied to exactly two bikes'],[''],['Made by Gradient_Foundry_Source/tools/audit_two_bikes.py from the source pieces in manifest.json. Chunk R1 of the product registry (R46).'],
              ['A function or table is HARD-WIRED if, outside comments, it contains a key string (\'C\' or \'T\'), a dot access (.C or .T), an object key (C: or T:) or a destructure ({C,T}). It will need to change when the bikes become a list.'],
              ['Bike names (Commuter, Trail, Parkway, Canton) in strings are text a player reads or a lookup by name: they are listed apart. A [0] or [1] index in a function that also loops over KEYS marks a pair of bikes held as a two-element array.'],
              ['Generic uses (KEYS, NAME[...]) already work for any number of bikes.'],[''],['Summary']]+[[k.replace('_',' '),v] for k,v in summary.items()]:ws.append(r)
    ws['A1'].font=Font(bold=True,size=14);ws.column_dimensions['A'].width=110;ws.column_dimensions['B'].width=14
    for r in range(1,5):ws.cell(r,1).alignment=Alignment(wrap_text=True,vertical='top')
    rows=[]
    for p,nl,ds in files:
        fh=[d for d in ds if d['fn'] and d['hard']];h=collections.Counter();[h.update(d['hits']) for d in ds]
        rows.append([p,nl,len([d for d in ds if d['fn']]),len(fh),len([d for d in ds if not d['fn'] and d['hard']]),*(h[k] for k in KINDS),sum(d['gen'] for d in ds),sum(d['comment_names'] for d in ds)])
    rows.sort(key=lambda r:-(r[5]+r[6]+r[7]+r[8]))
    sheet('By file',['File','Lines','Functions','Hard-wired functions','Hard-wired tables',*[k.title() for k in KINDS],'Generic uses (KEYS, NAME)','Bike names in comments'],rows,[40,8,10,12,10,10,10,10,10,10,10,12,12])
    sheet('Functions',['Function','File','Line','Lines long','Hard-wired','Key strings','Dot accesses','Object keys','Destructures','Bike names','Positional','Generic uses','Total hits','Deliberately about particular bikes: why'],
          [[d['name'],d['file'],d['line'],d['lines'],'yes' if d['hard'] else 'no',*(d['hits'][k] for k in KINDS),d['gen'],d['total'],d['reason']] for d in sorted(fns,key=lambda d:-d['total']) if d['total'] or d['gen']],[34,34,7,8,9,9,9,9,9,9,9,9,9,70])
    sheet('Tables',['Table or constant','File','Line','Lines long','Key strings','Dot accesses','Object keys','Destructures','Bike names','Deliberately about particular bikes: why'],
          [[d['name'],d['file'],d['line'],d['lines'],*(d['hits'][k] for k in KINDS[:5]),d['reason']] for d in sorted([d for d in all_decls if not d['fn'] and d['total']],key=lambda d:-d['total'])],[34,34,7,8,9,9,9,9,9,70])
    nm=[[d['file'],n,w,c,d['name']] for d in all_decls for (n,w,c) in d['names']]
    sheet('Names',['File','Line','Name','Code line','In'],nm,[34,7,11,100,30])
    sheet('Tests',['Test file','Key strings','Bike names','Dot accesses'],[list(t) for t in sorted(tests,key=lambda t:-(t[1]+t[2]+t[3])) if t[1]+t[2]+t[3]],[34,12,12,12])
    # ---- the Plan sheet: the order of work the counts suggest
    R2=('02','03','04','05','06','07','08','10','10b','11','12','14','15','25','27');pre=lambda p:os.path.basename(p).split('-')[0]
    def part(p):return 'R2: data, engine, saves and the Planner' if pre(p) in R2 else 'R3: screens, cards and text'
    prow=[]
    for p,nl,ds in files:
        fh=[d for d in ds if d['fn'] and d['hard']];h=collections.Counter();[h.update(d['hits']) for d in ds]
        if not (len(fh) or h['bike name'] or h['positional'] or any(d['hard'] and not d['fn'] for d in ds)):continue
        prow.append([part(p),p,len(fh),h['key string']+h['dot access']+h['object key']+h['destructure'],h['positional'],h['bike name']])
    prow.sort(key=lambda r:(r[0],r[1]))
    notes=[['Design','Keep each bike\u2019s data in objects keyed by a short string (the key), as now, and make KEYS, NAME, BASE and the other tables the one place that lists the bikes. A third bike is then an extra key, and code that says .C or .T becomes a loop over KEYS or a lookup by key. No new data shape, so the change is mostly mechanical.'],
           ['Order','R2 first, in file order: the data tables and the random world (02, 03, 04), the state, the monthly engine, the season-end stop and the year close (06, 07, 08, 12), the Director engine, contracts and fees (10, 10b, 11), saves and the career record (14, 15, 25), then the Planner (27). R3 last: the cards and screens (09 to 09c, 13, 16 to 24, 26, 28 and its pieces).'],
           ['Saved games and codes','A saved game, a result code and a challenge code name the bikes (C and T). Keep their format and keys for the two existing bikes, so that old saves and codes still load, and test that a save made before the change loads after it.'],
           ['Safety net','tests/golden_v1.json.gz (tests/test_golden.py) replays ten scripted games on both tracks with every opt-in setting, the Planner and the contract advice, and must pass unchanged after every step of R2 and R3: the results to a relative 1e-9 and every screen word for word. A refactor never re-records it. tests/test_golden_catches.py shows the record notices a changed number and a changed word.'],
           ['Pairs as arrays','The Functions sheet\u2019s Positional column marks functions that loop over KEYS and also index [0] or [1]: a pair of bikes held as a two-element array (a mean, a forecast, a plot series). They are the likeliest places to break quietly, so each needs a test of its own before it changes.'],
           ['Tests','The tests name the bikes too (see the Tests sheet). They change with the code, not before it: the golden record does not, and must keep passing.'],
           ['What it is not','Nothing here adds a third bike. R1 is the audit and the safety net; R2 makes the data and engine loop over the registry with the two bikes unchanged; R3 makes the screens loop; only then (chunks O2 and O3) can a new product be added.']]
    ws=wb.create_sheet('Plan',1);ws.append(['Topic','What the audit suggests'])
    for c in ws[1]:c.font=H;c.fill=F
    for r in notes:ws.append(r)
    ws.append([]);ws.append(['Part','File','Hard-wired functions','Key strings, dot accesses and object keys','Positional pairs','Bike names'])
    for c in ws[ws.max_row]:c.font=H;c.fill=F
    for r in prow:ws.append(r)
    ws.column_dimensions['A'].width=40;ws.column_dimensions['B'].width=110
    for c in 'CDEF':ws.column_dimensions[c].width=16
    for row in ws.iter_rows():
        for c in row:c.alignment=Alignment(wrap_text=True,vertical='top')
    json.dump({'summary':summary,'functions':[{k:(dict(v) if isinstance(v,collections.Counter) else v) for k,v in d.items() if k not in('text','names')} for d in all_decls]},open(os.path.join(HERE,'audit_two_bikes.json'),'w'),indent=1)
    wb.save(os.path.join(OUT,'Gradient_Foundry_Product_Registry_Audit.xlsx'))
    for k,v in summary.items():print(f"{k.replace('_',' '):42s}{v}")
