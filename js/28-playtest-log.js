/* ===== PLAYTEST LOG ===== */
// A private log of what the player decides and whether each game was finished. It lives in this browser only (nothing is sent anywhere) and can be downloaded from the Play tab.
// Decisions are recorded when they are committed: design, forecast, the season plan with its contracts and carriers, then every in-season action, every year result, and finishing or leaving.
// The logger never touches the game's numbers or random draws, and every step is wrapped so that a failure in it can never disturb play.
/** Key of the log in local storage. */
const LOG_KEY="vc_log";
/** Most games kept in the log, and most events kept for one game. */
const LOG_MAX_GAMES=30,LOG_MAX_EVENTS=1500;
let LOGMEM=null,LOGTIMER=null,LOGSEQ=0,LOGDEPTH=0,LOGERR=false;
/** The log, loaded once from storage (an empty one if there is none or it is damaged). */
function logMem(){
  if(!LOGMEM){let l=null;try{l=store.get(LOG_KEY);}catch(e){}
    LOGMEM=(l&&l.v===1&&Array.isArray(l.games))?l:{v:1,tester:"",device:null,games:[]};}
  if(!LOGMEM.device){try{LOGMEM.device={w:window.innerWidth,h:window.innerHeight,touch:"ontouchstart" in window,ua:String(navigator.userAgent||"").slice(0,140)};}catch(e){LOGMEM.device={};}}
  return LOGMEM;
}
/** Writes the log to storage soon (not on every event), and again whenever the page is hidden. */
function logDirty(){if(LOGTIMER)return;LOGTIMER=setTimeout(logFlush,500);}
function logFlush(){
  clearTimeout(LOGTIMER);LOGTIMER=null;if(!LOGMEM)return;
  try{if(!canSave){LOGERR=true;return;}
    while(LOGMEM.games.length>LOG_MAX_GAMES)LOGMEM.games.shift();
    let s=JSON.stringify(LOGMEM);while(s.length>2500000&&LOGMEM.games.length>1){LOGMEM.games.shift();s=JSON.stringify(LOGMEM);}
    store.set(LOG_KEY,LOGMEM);LOGERR=false;}catch(e){LOGERR=true;}
}
/** Starts the record for a new game and stamps the game with its id. */
function logBegin(){
  try{const L=logMem(),c=G.cfg;G.gid="g"+Date.now().toString(36)+(++LOGSEQ);
    L.games.push({gid:G.gid,t0:Date.now(),track:c.track||"analyst",events:c.events!==false,fire:c.fire!==false,queue:!!c.queue,batch:!!c.batch,tb:!!c.tb,tbShare:c.tbShare,hybrid:!!c.hybrid,help:c.help,world:c.seed,status:"playing",ev:[],last:null});
    logEv("start",{track:c.track||"analyst",events:c.events!==false,fire:c.fire!==false,queue:!!c.queue,batch:!!c.batch,tb:!!c.tb,tbShare:c.tbShare,hybrid:!!c.hybrid,help:c.help,world:c.seed});}catch(e){}
}
/** The record of the current game (one is made if an older save has none). */
function logRec(){
  const L=logMem();if(!G||G.phase==="start"||!G.cfg)return null;
  if(!G.gid)G.gid="g"+Date.now().toString(36)+(++LOGSEQ);
  let r=L.games.find(x=>x.gid===G.gid);
  if(!r){r={gid:G.gid,t0:Date.now(),track:G.cfg.track||"analyst",events:G.cfg.events!==false,fire:G.cfg.fire!==false,help:G.cfg.help,world:G.cfg.seed,status:"playing",ev:[],last:null,stub:true};L.games.push(r);}
  return r;
}
/** Records one event for the current game: its type k, the year, month and screen it happened on, the time since the game began, and any details. */
function logEv(k,d){
  try{const r=logRec();if(!r)return;
    const e=Object.assign({t:Date.now()-r.t0,y:(G.y||0)+1,m:G.m==null?null:G.m,p:G.phase,k},d||{});
    if(r.ev.length<LOG_MAX_EVENTS)r.ev.push(e);else r.trunc=true;
    r.last={y:e.y,m:e.m,p:e.p,t:e.t};
    if(k==="end")r.status="completed";else if(k==="leave"&&r.status==="playing")r.status="left";else if(r.status==="left")r.status="playing";
    logDirty();}catch(e){}
}
const logSum=a=>a.reduce((x,y)=>x+y,0);
/** The whole log as a plain object, ready to save as a file. */
function logExport(){const L=logMem();return {app:"Volt Cycles",kind:"playtest log",v:1,exported:new Date().toISOString(),tester:L.tester||"",device:L.device,games:L.games};}
/** Empties the log (not the game in progress, which gets a fresh record on its next decision). */
function logClear(){LOGMEM={v:1,tester:logMem().tester,device:logMem().device,games:[]};logFlush();}
/** Saves the log as a file on the player's device. */
function logDownload(){
  const o=logExport(),b=new Blob([JSON.stringify(o,null,1)],{type:"application/json"}),a=document.createElement("a");
  a.href=URL.createObjectURL(b);a.download="volt-cycles-log-"+(o.tester||"tester").replace(/[^\w-]/g,"")+"-"+o.exported.slice(0,10)+".json";
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);
}
/** The "Playtest log" panel on the Play tab. */
function logPanelHTML(){
  return `<details class="card" id="plog"><summary><b>Playtest log</b></summary>
    <p class="lead">This game keeps a private log of your choices on this device: what you design, forecast, plan and change, and whether each game was finished. When a year closes it also notes how your choices compared with the best options the game can work out, so the person running the test can see how good the choices were as well as what they were. Nothing is sent anywhere. If you are helping to test it, enter your tester code, then download the log and send the file to whoever asked.</p>
    <div class="setrow"><label>Tester code <input type="text" id="logTester" maxlength="12" autocomplete="off"></label></div>
    ${/^https?:/.test(location.protocol)?'<p><a href="playtest.html" target="_blank" rel="noopener">Open the playtest form</a> (opens in a new tab)</p>':""}
    <p class="tag2" id="logCount"></p>
    <div class="actions"><button class="btn" id="logDl" type="button">Download my log</button><button class="btn" id="logCp" type="button">Copy my log</button><button class="btn" id="logClr" type="button">Clear log</button></div>
    <p class="tag2" id="logMsg" role="status"></p></details>`;
}
/** Counts and wires the Playtest log panel after the start screen is drawn. */
function rLogWire(){
  const L=logMem(),n=L.games.length,done=L.games.filter(x=>x.status==="completed").length,msg=t=>{$("#logMsg").textContent=t;};
  $("#logTester").value=L.tester||"";
  $("#logCount").textContent=n?`${n} game${n===1?"":"s"} logged: ${done} finished, ${n-done} not finished (in progress or left).`:"No games logged yet.";
  if(!canSave)msg("This browser is blocking storage, so the log cannot be kept after you close the page.");
  $("#logTester").addEventListener("input",e=>{logMem().tester=cleanNick(e.target.value).slice(0,12);logDirty();});
  $("#logDl").addEventListener("click",()=>{logFlush();logDownload();msg("Log downloaded. Send the file to whoever is running the test.");});
  $("#logCp").addEventListener("click",async()=>{logFlush();msg((await copyText(JSON.stringify(logExport())))?"Log copied. Paste it into a message.":"Could not copy. Use Download my log instead.");});
  $("#logClr").addEventListener("click",()=>{if(!window.confirm("Clear the playtest log on this device? This cannot be undone."))return;logClear();rLogWire();msg("Log cleared.");});
}
/**
 * The Planner's ranking of this year's design choices, for the log: where the picked set stands among every legal set on the menu, and what the best sets are.
 * Called just before a design is locked, with the game in the same state the Design room saw. It only reads; $ thousand of benchmark profit.
 */
function logRank(){
 const rows=rankCombos(G.y),key=(G.opts||[]).slice().sort((a,b)=>a-b).join(","),pos=rows.findIndex(r=>r.key===key),r0=Math.round,none=rows.find(r=>r.key==="");
 return {menu:(G.menu||[]).map(i=>OPTS[i]&&OPTS[i].n),rank:pos+1,of:rows.length,mine:pos>=0?r0(rows[pos].profit):null,none:none?r0(none.profit):null,top:rows.slice(0,3).map(r=>[r.names,r0(r.profit)])};
}
/** The year's profit gap in the Board room's own terms ($ thousand, zeros left out): perfect - profit = lost + over + hold + prem + setup + fees + research + promo + hedge + contr - rebate - shock - upl + conc. */
function logGap(R){
 const g={lost:R.lostMargin,over:R.over,hold:R.hold,prem:R.prem,setup:R.setup,fees:R.fees,research:R.research,promo:R.promo,hedge:R.hedge,contr:R.contr,rebate:R.rebate,shock:R.shockAdj,upl:R.upl,conc:R.conc},o={};
 Object.keys(g).forEach(k=>{const v=Math.round(g[k]||0);if(v)o[k]=v;});return o;
}
/**
 * What the game worked out when the year closed, for the log: the result against the best alternatives it already computes for the Board room.
 * $ thousand and thousands of bikes. profit + gap parts = perfect (hindsight potential). me and bp are the player's final schedule and the best fixed plan,
 * indexed [supplier][Commuter or Trail][month]. Each decision carries what the Planner expected (x), what it was worth in the end (v) and the board's verdict.
 */
function logReview(R){
 const r0=Math.round,r1=x=>Math.round(x*10)/10,sch=p=>p.map(s=>KEYS.map(k=>s[k].map(r1)));
 return {profit:r0(R.profit),perfect:r0(R.perfect),best:r0(R.bestFixed),
  gap:logGap(R),
  dem:perKey(k=>r1(R.meanDem[k])),fc:perKey(k=>r1(R.fc[k])),cons:perKey(k=>r1(R.consensus[k])),fcErr:r1(R.fcErr*100),consErr:r1(R.consErr*100),theme:R.theme||null,
  me:sch(G.prod),bp:(R.hs&&R.hs.prod)?sch(R.hs.prod):null,
  decisions:(R.decisions||[]).map(d=>{let tag="";try{tag=decisionVoice(d).tag;}catch(e){}
   const o={k:d.kind,ty:d.type||null,m:d.m,txt:d.txt,x:r0(d.x||0),v:r0(d.v||0),tag};
   if(d.alts)o.alts=d.alts.map(a=>({o:a.opt,l:a.label,x:r0(a.x||0),v:r0(a.v||0)}));if(d.opt)o.opt=d.opt;return o;})};
}
/** Wraps the decision functions so each one records itself. The originals do the real work and their results are returned unchanged. */
function logInstall(){
  const o={stepMonth,startClock,applySchedule,doExpedite,doSpot,doSale,chooseEvent,closeYear,finishGame,resumeGame,buyInsight,lockDesign};
  stepMonth=function(){const top=LOGDEPTH===0,m0=G&&G.m;LOGDEPTH++;let r;try{r=o.stepMonth.apply(this,arguments);}finally{LOGDEPTH--;}if(top&&G&&G.phase!=="start")logEv("advance",{m:m0});return r;};   // logged after the month runs, so the season plan (committed inside the first month) comes before it
  startClock=function(){const was=G.clock,r=o.startClock.apply(this,arguments);
    if(!was&&G.clock)try{const act=G.act,sp=SUPS.map((s,i)=>{const q=perKey(k=>Math.round(logSum(G.prod[i][k])*10)/10),mo=G.prod[i][KEYS[0]].map((c,t)=>planMonth(G.prod[i],t)).map((v,t)=>v>0?t:-1).filter(t=>t>=0);return Object.assign({i,n:s.n||s.name},q,{from:mo.length?mo[0]:null,to:mo.length?mo[mo.length-1]:null});}).filter(s=>KEYS.some(k=>s[k]>0));
      logEv("plan",{sup:sp,contracts:act&&act.contract?act.contract.map(c=>c?(c.type+(c.R?"+"+c.R:"")+(c.tier!=null?"/"+c.tier:"")):null):null,carriers:act&&act.carrier?act.carrier.slice():null});}catch(e){}
    return r;};
  applySchedule=function(){const r=o.applySchedule.apply(this,arguments);if(G&&G.clock)logEv("revise",Object.assign({i:arguments[0],from:arguments[1],to:arguments[2]},Object.fromEntries(KEYS.map((k,j)=>["r"+k,arguments[3+j]])),{fee:r&&r.fee,kind:r&&r.kind}));return r;};
  doExpedite=function(){const r=o.doExpedite.apply(this,arguments);logEv("expedite",{i:arguments[0],bike:arguments[1],months:arguments[2],bikes:arguments[3],ok:!(r&&r.ok===false)});return r;};
  doSpot=function(){const r=o.doSpot.apply(this,arguments);logEv("spot",Object.assign(Object.fromEntries(KEYS.map((k,j)=>[k,arguments[j]])),{ok:!(r&&r.ok===false)}));return r;};
  doSale=function(){const r=o.doSale.apply(this,arguments);logEv("sale",{bike:arguments[0],disc:arguments[1],ok:!(r&&r.ok===false)});return r;};
  chooseEvent=function(opt){let t=null;try{const pd=pendingDecision();t=pd&&pd.type;}catch(e){}const r=o.chooseEvent.apply(this,arguments);logEv("event",{type:t,opt});return r;};
  closeYear=function(){const r=o.closeYear.apply(this,arguments);
    try{const R=G.results[G.results.length-1];if(R)logEv("year_end",{profit:Math.round(R.profit),pct:Math.round(R.ratio*1000)/10,stars:Math.round(R.stars.reduce((x,y)=>x+y,0)/R.stars.length*10)/10,failed:!!R.failed,fired:!!R.fired,fill:Math.round(R.fill*1000)/10,left:Math.round(R.leftPct*1000)/10,help:R.help});}catch(e){}
    try{const R=G.results[G.results.length-1];if(R)logEv("review",logReview(R));}catch(e){}
    return r;};
  finishGame=function(){const r=o.finishGame.apply(this,arguments);
    try{const t=computeTitle(G.results),pr=G.results.reduce((a,x)=>a+x.profit,0);logEv("end",{completed:true,title:t.title,fired:!!t.fired,years:G.results.length,profit:Math.round(pr),capture:Math.round(t.cap*1000)/10,avgStars:Math.round(t.avg*10)/10});}catch(e){}
    logFlush();return r;};
  resumeGame=function(){const r=o.resumeGame.apply(this,arguments);if(G&&G.phase!=="start")logEv("resume",{});return r;};
  buyInsight=function(){const had=!!G.ins,r=o.buyInsight.apply(this,arguments);if(!had&&G.ins)logEv("study",{tier:arguments[0]||"full"});return r;};
  lockDesign=function(){const ph=G.phase;let rk=null;try{rk=logRank();}catch(e){}const r=o.lockDesign.apply(this,arguments);if(G.phase!==ph)logEv("design",Object.assign({opts:(G.opts||[]).slice(),names:(G.opts||[]).map(i=>OPTS[i]&&OPTS[i].n)},rk||{}));return r;};
}
logInstall();
window.addEventListener("pagehide",logFlush);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")logFlush();});
// "Main menu" link in the header: flush the autosave, then show the start screen. The game stays on the Resume card until the player discards it or starts another.
$("#toMenu").addEventListener("click",()=>{logEv("leave",{});logFlush();saveNow();G={phase:"start",cfg:{events:G.cfg.events,fire:G.cfg.fire,queue:G.cfg.queue,batch:G.cfg.batch,tb:G.cfg.tb,tbShare:G.cfg.tbShare,hybrid:G.cfg.hybrid,help:G.cfg.help,track:G.cfg.track,seed:""}};startTab="play";render();});
$("#helpSel").addEventListener("change",e=>{G.cfg.help=+e.target.value;logEv("help",{help:G.cfg.help});store.set("vc_help",G.cfg.help);render();});
window.__vc={flowCalc,flowMetrics,flowWhatIf,flowLots,FLOW,logEv,logMem,logExport,logClear,logFlush,logRec,LOG_MAX_EVENTS,TITLE_STARS,TITLE_STARS_DIR,titleStarsFor,BADGES,BADGE_PROOF,careerAward,loadCareer,trophyHTML,diffText,finishGame,recommendAsync,REFS,refsHTML,R,topTerms,conLine,REC,recommendContracts,recHTML,CON,capOf,contractCosts,contractCbar,qfOK,boardDecisions,decisionVoice,decisionSummary,DEC_T,noteDec,LT,slipP,yearSlips,OFF,closeoutPlan,closeoutCheck,doCloseout,yearEndRev,clearRev,clearFn,SHOCK,CLR,yearShock,shockSurch,actView,baseAct,expFee,localFree,WARN,shippingWarning,warnActive,futureMean,leverGain,eventGain,expediteCheck,spotCheck,saleCheck,expediteQty,eventSpots,eventDm,DR,actFx,newActions,doExpedite,doSpot,doSale,pendingDecision,eventOptions,chooseEvent,monthLots,lotTotals,sellMonth,BADGES,TRACKS,resultSummary,cardText,challengeCode,decodeChallenge,resultCode,parseResultCode,compareResults,loadCareer,careerAward,earnedBadges,LOW_RATIO,STAR_T,TITLE_STARS,TITLE_CAP,FAIL_RATIO,computeTitle,readyBeforeApril,committee,makeInsight,buyInsight,takeaways,INS_COST,INS_TIERS,replayDetail,THEMES,supplyFor,effectLines,buildMenu,benchD,themeOf,streakOf,evalFuture,optimizeSched,replayProfit,hindsightSearch,rankCombos,posterior,schedSets,G:()=>G,newGame,calcDesign,realized,stepMonth,runToEnd,applySchedule,feeFor,closeYear,startYear,SUPS,OPTS,render,genWorld,plannedRec,benchBest};
// Flush any pending save when the page is hidden or closed, so the very last change is never lost.
window.addEventListener("pagehide",saveNow);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveNow();});
if(window.GF_CARD)gfCardBoot();else render();   // a Guide frame draws only its block (28g-guide-frames.js)

