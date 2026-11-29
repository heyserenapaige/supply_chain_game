/* ===== TRACKS, SHARING AND ACHIEVEMENTS ===== */
// Two tracks, the shareable result card (with challenge and result codes), the career record kept on this device, and the badge system.
/**
 * The two tracks. The Analyst Track is the full core game. The Director Track is playable (ready:true): in-season levers, event choices, late ships, supplier contracts and
 * board feedback on decisions; dealer channels and buybacks were researched and set aside. code is the single letter used inside challenge and result codes.
 */
const TRACKS={
  analyst:{name:"Analyst Track",code:"A",ready:true,short:"The core game: design, forecast, schedule suppliers and face the board.",blurb:"The core game: design two bikes, forecast demand, schedule suppliers, run the season and face the board."},
  director:{name:"Director Track",code:"D",ready:true,tag:"New",short:"Adds in-season levers and choices when events hit. Best after a game or two on the Analyst Track.",blurb:"Everything in the Analyst Track plus in-season levers (expedite a batch, spot-buy bikes, run a clearance sale), a decision to make when a strike, viral review or competitor discount hits, late ships with a carrier choice, supplier contracts and board feedback on your decisions. Dealer channels and supplier buybacks were researched and set aside (see the Updates tab). Open to everyone, but best after a game or two on the Analyst Track."}};
/** Text to and from URL-safe base64 (letters, digits, - and _ only), so world codes and nicknames can sit safely between the dots of a code. */
const b64u=s=>{const by=new TextEncoder().encode(String(s));let t="";by.forEach(x=>t+=String.fromCharCode(x));return btoa(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");};
const unb64u=t=>{try{const s=atob(String(t).replace(/-/g,"+").replace(/_/g,"/"));return new TextDecoder().decode(Uint8Array.from(s,c=>c.charCodeAt(0)));}catch(e){return null;}};
/** Four-character check value (FNV-1a hash, 16 bits). It catches typing mistakes and casual edits of a code; it cannot stop a determined cheat in a game that runs in the browser. */
const codeChk=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return (h&0xFFFF).toString(16).toUpperCase().padStart(4,"0");};
/** How far a year's forecast sat from the analysts' consensus, on average over the bikes (a fraction). */
const fcAway=R=>KEYS.reduce((s,k)=>s+Math.abs(R.fc[k]/R.consensus[k]-1),0)/KEYS.length;
const flagStr=(e,f,h,q,b,t,sh,x)=>`E${e?1:0}F${f?1:0}H${h}${q?"Q1":""}${b?"B1":""}${t?"T"+(sh||50):""}${x?"X1":""}`;   // X1: the Crossover is in the game   // T and the supplier's share in percent, when suppliers offer a buyback (Director Track)
/** Clips player-typed text to letters, digits, underscore, space and hyphen, at most 16 characters (used for nicknames). */
const cleanNick=s=>String(s||"").replace(/[^\w \-]/g,"").slice(0,16);

/* ---- career record (kept on this device, one record per track) ---- */
/** Key of the career record in local storage: earned badges, finished-game counts and best result per world, for each track, plus the optional nickname. */
const CAREER_KEY="vc_career";
/** Reads the career record, or an empty one if there is none (or it is damaged). */
function loadCareer(){const c=store.get(CAREER_KEY);return(c&&c.v===1&&c.tracks&&typeof c.tracks==="object")?c:{v:1,tracks:{},nick:""};}
/** The record for one track inside a career object, created on first use. */
function trackRec(c,t){return c.tracks[t]||(c.tracks[t]={earned:{},finished:0,helps:[],worldBest:{}});}
/**
 * Records badges as earned on a track (each badge is only ever recorded once) and returns the ones that were new.
 * @param {string} track - track key. @param {string[]} ids - badge ids earned. @param {object} meta - world, help level and year to remember with each.
 */
function careerAward(track,ids,meta,proofOf){
  const c=loadCareer(),tr=trackRec(c,track),fresh=[];
  ids.forEach(id=>{if(!tr.earned[id]){let how;try{how=proofOf?proofOf(id):undefined;}catch(e){how=undefined;}tr.earned[id]=Object.assign({when:Date.now()},meta,how?{how}:{});fresh.push(id);}});
  if(fresh.length)store.set(CAREER_KEY,c);
  return fresh;
}

/* ---- badges ---- */
/** Share of the year's bikes received from each supplier (same order as the suppliers). */
const supShares=R=>{const t=R.bySup.reduce((a,b)=>a+b,0)||1;return R.bySup.map(v=>v/t);};
/**
 * The badges. Each has an id, name, category, a one-line hint (shown while locked), a prestige number pr (3 is rarest; used to choose which
 * badges appear on a result card) and a scope that decides when it is checked and what test() receives:
 *   "year":   checked when a year closes;            test(R, rs)           R = that year's result, rs = all results so far
 *   "game":   checked when a game finishes (and the player was not dismissed);  test(rs, sum)    sum = resultSummary()
 *   "career": checked when a game finishes, even if the player was dismissed;  test(rs, sum, tr, priorBest)   tr = the track's career record
 * A year badge is never awarded in a year that fails the board's review, so doing nothing (or doing badly) cannot collect badges.
 * Most badges pair two conditions (for example high service AND low leftovers) so they cannot be earned by one-sided play.
 */
const BADGES=[
 {id:"bullseye",name:"Bullseye",cat:"Forecasting",scope:"year",pr:2,hint:"Finish a year with an average forecast miss of 3% or less.",test:R=>R.fcErr<=0.03},
 {id:"sharp_eye",name:"Sharp Eye",cat:"Forecasting",scope:"game",pr:3,hint:"Beat the analyst consensus in every year of a game of three years or more.",test:rs=>rs.length>=3&&rs.every(r=>r.fcErr<r.consErr)},
 {id:"contrarian",name:"Contrarian",cat:"Forecasting",scope:"year",pr:2,hint:"Set your forecast at least 5% away from the consensus and still be closer to the truth than it.",test:R=>fcAway(R)>=0.05&&R.fcErr<R.consErr},
 {id:"study_hall",name:"Study Hall",cat:"Forecasting",scope:"year",pr:2,hint:"Buy a market study, adopt its estimates before locking your forecast, and miss by half the consensus's error or less.",test:R=>!!(R.ins&&R.ins.adopted&&KEYS.every(k=>Math.abs(R.fc[k]-R.ins.est[k])<0.06))&&R.fcErr<=0.5*R.consErr},
 {id:"never_out",name:"Never Out",cat:"Operations",scope:"year",pr:2,hint:"Serve 99% of demand with no more than 3% of bikes left over.",test:R=>R.fill>=0.99&&R.leftPct<=0.03},
 {id:"clean_shelves",name:"Clean Shelves",cat:"Operations",scope:"year",pr:2,hint:"End a year with 1% or less left over while serving at least 95% of demand.",test:R=>R.leftPct<=0.01&&R.fill>=0.95},
 {id:"april_ready",name:"April Ready",cat:"Operations",scope:"year",pr:2,hint:"No lost sales in April or May, with at least 20k bikes delivered before April.",test:R=>KEYS.reduce((s,k)=>s+R.lostMonth[k][3]+R.lostMonth[k][4],0)<0.1&&R.preApril>=20},
 {id:"build_ahead",name:"Build Ahead",cat:"Operations",scope:"year",pr:2,hint:"Have 40k bikes delivered before April and still capture 70% of the potential.",test:R=>R.preApril>=40&&R.ratio>=0.7},
 {id:"lean_machine",name:"Lean Machine",cat:"Operations",scope:"year",pr:2,hint:"Holding cost of 0.5% of revenue or less with at least 95% of demand served.",test:R=>R.rev>0&&R.hold/R.rev<=0.005&&R.fill>=0.95},
 {id:"diversified",name:"Diversified",cat:"Strategy",scope:"year",pr:2,hint:"Source at least 15% of your bikes from three or more suppliers and capture 60% of the potential.",test:R=>supShares(R).filter(s=>s>=0.15).length>=3&&R.ratio>=0.6},
 {id:"patient_planner",name:"Patient Planner",cat:"Strategy",scope:"year",pr:2,hint:"Make no in-season revisions and capture 70% of the potential.",test:R=>R.revCount===0&&R.ratio>=0.7},
 {id:"agile",name:"Agile",cat:"Strategy",scope:"year",pr:3,hint:"Make in-season revisions that improve profit by $2M or more over your opening plan.",test:R=>R.revDelta>=2000},
 {id:"quick_response",name:"Quick Response",cat:"Strategy",scope:"year",pr:2,hint:"Use an overseas and a near-shore supplier (15% or more each) and capture 70% of the potential.",test:R=>{let far=0,near=0;supShares(R).forEach((s,i)=>{if(s>=0.15){if(R.supL[i]>=2)far++;else near++;}});return far>=1&&near>=1&&R.ratio>=0.7;}},
 {id:"trend_setter",name:"Trend Setter",cat:"Strategy",scope:"year",pr:2,hint:"Pick a risky option and still capture 70% of the potential.",test:R=>R.opts.some(i=>OPTS[i].tier==="risky")&&R.ratio>=0.7},
 {id:"storm_rider",name:"Storm Rider",cat:"Resilience",scope:"year",pr:2,hint:"Capture 70% of the potential in a year with a port strike.",test:R=>!!(R.ev&&R.ev.type==="strike")&&R.ratio>=0.7},
 {id:"wave_rider",name:"Wave Rider",cat:"Resilience",scope:"year",pr:2,hint:`Serve 95% of ${NAME[EVENT_KEY.viral]} demand in a year with a viral review.`,test:R=>!!(R.ev&&R.ev.type==="viral")&&R.m[EVENT_KEY.viral].dem>0&&R.m[EVENT_KEY.viral].sold/R.m[EVENT_KEY.viral].dem>=0.95},
 {id:"held_the_line",name:"Held the Line",cat:"Resilience",scope:"year",pr:2,hint:"Capture 70% of the potential in a year with a competitor discount.",test:R=>!!(R.ev&&R.ev.type==="discount")&&R.ratio>=0.7},
 {id:"hall_of_fame",name:"Hall of Fame",cat:"Results",scope:"year",pr:3,hint:"Capture 85% of the potential in a single year.",test:R=>R.ratio>=0.85},
 {id:"in_the_black",name:"In the Black",cat:"Results",scope:"game",pr:1,hint:"Make a profit in every year of a game of three years or more.",test:rs=>rs.length>=3&&rs.every(r=>r.profit>0)},
 {id:"perfect_four",name:"Perfect Four",cat:"Results",scope:"game",pr:3,hint:"Capture at least 70% of the potential in all four years.",test:rs=>rs.length===4&&rs.every(r=>r.ratio>=0.7)},
 {id:"comeback",name:"Comeback",cat:"Results",scope:"game",pr:3,hint:"After a failed review, capture 60% or more in each of at least two later years.",test:rs=>{const j=rs.findIndex(r=>r.failed);return j>=0&&rs.length-j-1>=2&&rs.slice(j+1).every(r=>r.ratio>=0.6);}},
 {id:"rank_manager",name:"Manager",cat:"Titles",scope:"game",pr:1,hint:"Finish a game with the title Supply Chain Manager or better.",test:(rs,s)=>s.tier>=2},
 {id:"rank_director",name:"Director",cat:"Titles",scope:"game",pr:2,hint:"Finish a game with the title Director of Supply Chain or better.",test:(rs,s)=>s.tier>=3},
 {id:"rank_chief",name:"Chief",cat:"Titles",scope:"game",pr:3,hint:"Finish a game as Chief Supply Chain Officer.",test:(rs,s)=>s.tier>=4},
 {id:"chief_unaided",name:"Chief Without Help",cat:"Titles",scope:"game",pr:3,hint:"Finish as Chief Supply Chain Officer without using any extra help.",test:(rs,s)=>s.tier>=4&&s.help===0},
 {id:"explorer",name:"Explorer",cat:"Journey",scope:"career",pr:1,hint:"Finish games at all three help levels.",test:(rs,s,tr)=>[0,1,2].every(h=>tr.helps.includes(h))},
 {id:"pink_slip",name:"Pink Slip",cat:"Journey",scope:"career",pr:1,hint:"Be dismissed by the board. Every manager learns something from a first firing.",test:(rs,s)=>!!s.fired},
 {id:"marathon",name:"Marathon",cat:"Journey",scope:"career",pr:1,hint:"Finish ten games on this track.",test:(rs,s,tr)=>tr.finished>=10},
 {id:"replay_value",name:"Replay Value",cat:"Journey",scope:"career",pr:2,hint:"Replay a world you finished before and capture at least 5 points more of the potential than your previous best.",test:(rs,s,tr,prior)=>prior!=null&&s.capture>=prior+0.05}];
/**
 * What you did to earn each badge, in numbers, written when the badge is awarded and kept with it in the career record. Same arguments as the badge's own test, plus the career record tr
 * and the previous best for this world: (R, rs, s, tr, prior). Year badges get the year's result R and all results so far rs; game and career badges get rs, the game summary s, tr and prior.
 */
const BADGE_PROOF={
 bullseye:R=>`Forecast miss of ${pc(R.fcErr,1)}.`,
 sharp_eye:(R,rs)=>`Beat the consensus in all ${rs.length} years (average miss ${pc(avgOf(rs.map(r=>r.fcErr)),1)} against ${pc(avgOf(rs.map(r=>r.consErr)),1)}).`,
 contrarian:R=>`Forecast ${pc(fcAway(R),1)} away from the consensus and closer to the truth (miss ${pc(R.fcErr,1)} against ${pc(R.consErr,1)}).`,
 study_hall:R=>`Adopted the market study and missed by ${pc(R.fcErr,1)} against the consensus's ${pc(R.consErr,1)}.`,
 never_out:R=>`Served ${pc(R.fill,1)} of demand with ${pc(R.leftPct,1)} of bikes left over.`,
 clean_shelves:R=>`Ended with ${pc(R.leftPct,1)} left over while serving ${pc(R.fill,1)} of demand.`,
 april_ready:R=>`No lost sales in April or May, with ${num(R.preApril,0)}k bikes delivered before April.`,
 build_ahead:R=>`${num(R.preApril,0)}k bikes delivered before April, and ${pc(R.ratio)} of the potential captured.`,
 lean_machine:R=>`Holding cost of ${pc(R.hold/R.rev,2)} of revenue with ${pc(R.fill,1)} of demand served.`,
 diversified:R=>`${supShares(R).filter(s=>s>=0.15).length} suppliers at 15% or more each, and ${pc(R.ratio)} of the potential captured.`,
 patient_planner:R=>`No in-season revisions, and ${pc(R.ratio)} of the potential captured.`,
 agile:R=>`In-season revisions improved profit by ${M$(R.revDelta)}.`,
 quick_response:R=>`Used an overseas and a near-shore supplier (15% or more each) and captured ${pc(R.ratio)}.`,
 trend_setter:R=>`Picked a risky option and still captured ${pc(R.ratio)}.`,
 storm_rider:R=>`Port strike year: captured ${pc(R.ratio)} of the potential.`,
 wave_rider:R=>`Viral review year: served ${pc(R.m[EVENT_KEY.viral].sold/R.m[EVENT_KEY.viral].dem,1)} of ${NAME[EVENT_KEY.viral]} demand.`,
 held_the_line:R=>`Competitor discount year: captured ${pc(R.ratio)} of the potential.`,
 hall_of_fame:R=>`Captured ${pc(R.ratio,1)} of the potential in one year.`,
 in_the_black:(R,rs)=>`Profit in all ${rs.length} years.`,
 perfect_four:(R,rs)=>`Captured ${pc(Math.min(...rs.map(r=>r.ratio)))} or more in every one of the four years.`,
 comeback:(R,rs)=>{const j=rs.findIndex(r=>r.failed);return `After the failed review in Year ${j+1}, captured ${pc(Math.min(...rs.slice(j+1).map(r=>r.ratio)))} or more in each of the ${rs.length-j-1} later years.`;},
 rank_manager:(R,rs,s)=>`Finished as ${s.title}.`,
 rank_director:(R,rs,s)=>`Finished as ${s.title}.`,
 rank_chief:(R,rs,s)=>`Finished as ${s.title}.`,
 chief_unaided:(R,rs,s)=>`Finished as ${s.title} with no extra help.`,
 explorer:(R,rs,s,tr)=>`Finished games at all three help levels (${tr.finished} games finished).`,
 pink_slip:(R,rs)=>`Dismissed by the board in Year ${rs.length}.`,
 marathon:(R,rs,s,tr)=>`Finished game number ${tr.finished} on this track.`,
 replay_value:(R,rs,s,tr,prior)=>`Captured ${pc(s.capture,1)} of the potential on a world where your previous best was ${pc(prior,1)}.`};
/** The words for a game's difficulty settings, from a saved badge record: help level, market events and dismissal (parts that were not recorded are left out). */
function diffText(e){const p=[];if(e.help!=null)p.push(HELP_NAMES[e.help]+" help");if(e.events!=null)p.push("market events "+(e.events?"on":"off"));if(e.fire!=null)p.push("dismissal "+(e.fire?"on":"off"));return p.join(", ");}
/** Names of the badges earned in the current game, best first (rarest, then in list order), at most n of them. */
function earnedBadges(n){
  const ids=new Set(G.results.flatMap(r=>r.badges||[]).concat(G.gameBadges||[]));
  return BADGES.filter(b=>ids.has(b.id)).sort((a,b)=>b.pr-a.pr).slice(0,n||99);
}
/** HTML strip announcing badges newly earned in the year just closed (empty if none). */
function badgeStrip(R){
  const nb=(R.newBadges||[]).map(id=>BADGES.find(b=>b.id===id)).filter(Boolean);
  return nb.length?`<div class="news good"><b>New badge${nb.length>1?"s":""} earned this year</b><ul class="badgeul">${nb.map(b=>`<li><b>${b.name}</b><br><span>${b.hint}</span></li>`).join("")}</ul></div>`:"";
}
/**
 * HTML for the "Badges earned this game" card on the final screen: every badge earned in the game, one per line, with the year it was earned
 * (or "Final result" for game and career badges), a New tag for badges that are new to the career, and its description. Empty if none.
 */
function finalBadgesHTML(){
  const rows=[];
  G.results.forEach(r=>(r.badges||[]).forEach(id=>rows.push({id,when:"Year "+(r.y+1),fresh:(r.newBadges||[]).includes(id)})));
  (G.gameBadges||[]).forEach(id=>rows.push({id,when:"Final result",fresh:(G.newGameBadges||[]).includes(id)}));
  const seen=new Set(),uniq=rows.filter(r=>BADGES.some(b=>b.id===r.id)&&!seen.has(r.id)&&seen.add(r.id));   // a badge earned in several years is listed once, at the first
  if(!uniq.length)return "";
  return `<div class="card" id="badgeCard"><h3>Badges earned this game</h3><ul class="badgeul final">${uniq.map(r=>{const b=BADGES.find(x=>x.id===r.id);
    return `<li><b>${b.name}</b>${r.fresh?' <span class="chip g">New</span>':""} <span class="tag2">${r.when}</span><br><span class="tag2">${b.hint}</span></li>`;}).join("")}</ul></div>`;
}
/** HTML for the Trophies tab: every badge for this track, earned ones with when and how, locked ones with their hint, plus the number of finished games. */
/** The track whose trophies the Trophies tab is showing. */
let trophyTrack="analyst";
/** HTML for the Trophies tab: a switch between the two tracks, then every badge for the chosen track (earned ones with when and how, locked ones with their hint) and its finished-game count. */
function trophyHTML(){
  const tk=trophyTrack,tr=trackRec(loadCareer(),tk),got=BADGES.filter(b=>tr.earned[b.id]).length;
  const cats=[...new Set(BADGES.map(b=>b.cat))];
  return `<div class="card" id="trophy"><h2>Trophy case</h2>
    <div class="seg" role="group" aria-label="Track">${Object.keys(TRACKS).filter(k=>TRACKS[k].ready).map(k=>`<button class="btn${k===tk?" on":""}" data-trk="${k}" aria-pressed="${k===tk}" type="button">${TRACKS[k].name}</button>`).join("")}</div>
    <p class="cap">${got} of ${BADGES.length} badges earned on the ${TRACKS[tk].name}, ${tr.finished} game${tr.finished===1?"":"s"} finished. Badges are kept on this device, separately for each track. Every badge keeps its description; an earned one also shows what you did, when, and at which difficulty.</p>
    ${cats.map(c=>`<h4 class="sub4">${c}</h4><div class="badges">${BADGES.filter(b=>b.cat===c).map(b=>{const e=tr.earned[b.id];
      return `<div class="badge ${e?"on":"off"}"><b>${b.name}</b><span>${b.hint}</span>${e?`${e.how?`<span class="bhow"><b>What you did:</b> ${esc(e.how)}</span>`:""}<span class="bwhen">Earned ${new Date(e.when).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}${e.year?(e.year==="final"?", final result":`, Year ${e.year}`):""}${e.world?`, world ${esc(e.world)}`:""}</span>${diffText(e)?`<span class="bdiff">Difficulty: ${diffText(e)}</span>`:""}`:""}</div>`;}).join("")}</div>`).join("")}</div>`;
}

/* ---- the result card ---- */
/** The facts a result card needs, drawn from the finished game. */
function resultSummary(){
  const rs=G.results,TT=computeTitle(rs),t=totals(),best=rs.reduce((b,r)=>r.ratio>b.ratio?r:b,rs[0]);
  return {track:G.cfg.track||"analyst",world:G.cfg.seed,events:G.cfg.events!==false,fire:G.cfg.fire!==false,queue:!!G.cfg.queue,batch:!!G.cfg.batch,tb:!!G.cfg.tb,tbShare:G.cfg.tbShare||50,hybrid:!!G.cfg.hybrid,help:Math.max(0,...rs.map(r=>r.help)),years:rs.length,
    profit:t.profit,capture:TT.cap,stars:TT.avg,title:TT.title,tier:TT.fired?5:TT.tier,fired:TT.fired,bestYear:best.y+1,bestRatio:best.ratio,
    fcMiss:avgOf(rs.map(r=>r.fcErr)),fill:avgOf(rs.map(r=>r.fill))};
}
/** Challenge code: lets someone else play the same world with the same settings. Format C1.track.flags.world.check (world is URL-safe base64). */
function challengeCode(track,world,events,fire,help,queue,batch,tb,tbShare,hybrid){const body=`C1.${TRACKS[track].code}.${flagStr(events,fire,help,queue,batch,tb,tbShare,hybrid)}.${b64u(world)}`;return body+"."+codeChk(body);}
/**
 * Reads a challenge code. Rejects codes that fail their check, are malformed, or are for a track that is not available.
 * @returns {{ok:true,track,events,fire,help,world}|{ok:false,why:string}}
 */
function decodeChallenge(str){
  const p=String(str||"").trim().split("."),why=m=>({ok:false,why:m});
  if(p.length!==5||p[0]!=="C1")return why("That does not look like a challenge code.");
  if(codeChk(p.slice(0,4).join("."))!==p[4].toUpperCase())return why("This code failed its check, so it may have been mistyped or edited.");
  const tk=Object.keys(TRACKS).find(k=>TRACKS[k].code===p[1]),m=/^E([01])F([01])H([012])(Q1)?(B1)?(?:T(\d\d))?(X1)?$/.exec(p[2]),world=unb64u(p[3]);
  if(!tk||!m||!world||world.length>400)return why("That challenge code is not valid.");
  if(!TRACKS[tk].ready)return why(`That challenge is for the ${TRACKS[tk].name}, which is not available yet.`);
  return {ok:true,track:tk,events:m[1]==="1",fire:m[2]==="1",help:+m[3],queue:!!m[4],batch:!!m[5],tb:!!m[6],tbShare:m[6]?+m[6]:50,hybrid:!!m[7],world};
}
/** Result code: the whole result in one line, for the compare tool. Format R1.track.flags.world.years.profit($k).capture(%).stars(x10).tier.nickname.check */
function resultCode(s,nick){
  const body=["R1",TRACKS[s.track].code,flagStr(s.events,s.fire,s.help,s.queue,s.batch,s.tb,s.tbShare,s.hybrid),b64u(s.world),s.years,Math.round(s.profit),Math.round(s.capture*100),Math.round(s.stars*10),s.tier,b64u(cleanNick(nick))].join(".");
  return body+"."+codeChk(body);
}
/** Reads a result code. checkOk is false when the check value does not match (edited or mistyped). */
function parseResultCode(str){
  const p=String(str||"").trim().split(".");
  if(p.length!==11||p[0]!=="R1")return {ok:false,why:"not a result code"};
  const tk=Object.keys(TRACKS).find(k=>TRACKS[k].code===p[1]),m=/^E([01])F([01])H([012])(Q1)?(B1)?(?:T(\d\d))?(X1)?$/.exec(p[2]),world=unb64u(p[3]),nick=unb64u(p[9]),nums=p.slice(4,9).map(Number);
  if(!tk||!m||world===null||nick===null||nums.some(x=>!Number.isFinite(x)))return {ok:false,why:"damaged"};
  return {ok:true,checkOk:codeChk(p.slice(0,10).join("."))===p[10].toUpperCase(),track:tk,events:m[1]==="1",fire:m[2]==="1",help:+m[3],queue:!!m[4],batch:!!m[5],tb:!!m[6],tbShare:m[6]?+m[6]:50,hybrid:!!m[7],world,
    years:nums[0],profit:nums[1],capture:nums[2]/100,stars:nums[3]/10,tier:nums[4],nick};
}
/** The plain-text result card, ready to paste into a message. */
function cardText(s,nick,badgeNames){
  const nk=cleanNick(nick).trim(),pct=v=>Math.round(v*100)+"%";
  const lines=[`GRADIENT FOUNDRY · ${s.title}`,
    `${M$(s.profit)} profit · ${pct(s.capture)} of potential · ${s.stars.toFixed(1)}★ · ${s.years} year${s.years>1?"s":""}`,
    `${TRACKS[s.track].name} · World ${s.world} · Events ${s.events?"on":"off"} · Firing ${s.fire?"on":"off"} · ${HELP_NAMES[s.help]} help`,
    `Best year: Y${s.bestYear} ${pct(s.bestRatio)} · Forecast miss ${(s.fcMiss*100).toFixed(1)}% · Fill ${pct(s.fill)}`];
  if(nk)lines.splice(1,0,`Player: ${nk}`);
  if(badgeNames.length)lines.push("Badges: "+badgeNames.join(", "));
  lines.push("Play this world: "+challengeCode(s.track,s.world,s.events,s.fire,s.help,s.queue,s.batch,s.tb,s.tbShare,s.hybrid));
  lines.push("Result: "+resultCode(s,nk));
  return lines.join("\n");
}
/** Draws the result card as a 1200 x 630 image (a canvas), in the player's light or dark scheme. */
function drawCardImage(s,nick,badgeNames){
  const c=document.createElement("canvas");c.width=1200;c.height=630;const x=c.getContext("2d");
  const dark=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches;
  const bg=dark?"#12191C":"#F6F8F8",ink=dark?"#E7EEF0":"#17272D",mut=dark?"#98AAB0":"#566B72",acc=dark?"#66B1E3":"#2A6C9C",grid=dark?"#2B383D":"#D5DDDF";
  const world=s.world.length>26?s.world.slice(0,25)+"…":s.world;
  x.fillStyle=bg;x.fillRect(0,0,1200,630);x.fillStyle=acc;x.fillRect(0,0,1200,14);
  gfDrawMark(x,60,40,58,ink);x.fillStyle=mut;x.font="600 26px Arial, sans-serif";x.fillText("GRADIENT FOUNDRY  ·  "+TRACKS[s.track].name.toUpperCase(),134,80);
  x.fillStyle=ink;x.font="700 64px Georgia, serif";x.fillText(s.title,60,170);
  x.font="700 120px Georgia, serif";x.fillText(M$(s.profit),60,310);
  x.fillStyle=mut;x.font="400 30px Arial, sans-serif";x.fillText(`${Math.round(s.capture*100)}% of the potential  ·  ${s.stars.toFixed(1)} stars  ·  ${s.years} year${s.years>1?"s":""}`,60,365);
  [["Best year","Y"+s.bestYear+" "+Math.round(s.bestRatio*100)+"%"],["Forecast miss",(s.fcMiss*100).toFixed(1)+"%"],["Service",Math.round(s.fill*100)+"%"],["Help",HELP_NAMES[s.help]]].forEach((p,i)=>{
    const X=60+i*280;x.strokeStyle=grid;x.lineWidth=2;x.strokeRect(X,400,260,96);x.fillStyle=mut;x.font="400 22px Arial, sans-serif";x.fillText(p[0],X+16,432);x.fillStyle=ink;x.font="700 34px Arial, sans-serif";x.fillText(p[1],X+16,478);});
  x.fillStyle=mut;x.font="400 24px Arial, sans-serif";x.fillText((cleanNick(nick).trim()?cleanNick(nick).trim()+"  ·  ":"")+"World "+world+"  ·  Events "+(s.events?"on":"off")+"  ·  Firing "+(s.fire?"on":"off"),60,545);
  if(badgeNames.length){x.fillStyle=acc;x.font="600 24px Arial, sans-serif";x.fillText("Badges: "+badgeNames.join("  ·  "),60,590);}
  return c;
}
/** Copies text to the clipboard: the modern API when the browser allows it, otherwise a temporary text box. Resolves to true if it worked. */
async function copyText(text){
  try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true;}}catch(e){}
  try{const ta=document.createElement("textarea");ta.value=text;ta.setAttribute("readonly","");ta.style.cssText="position:fixed;opacity:0;left:-9999px";document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();return ok;}catch(e){return false;}
}
/** HTML for the "Share your result" card on the final screen: a visual summary, the nickname box, the card text and the three share buttons. */
function shareCardHTML(){
  const s=resultSummary(),bd=earnedBadges(3);
  return `<div class="card" id="shareCard"><h3>Share your result</h3>
    <p class="cap">Send this card to a classmate, or give them the challenge code so they play the very same world. The short check code at the end of each code catches typing mistakes; it cannot stop a determined cheat.</p>
    <div class="sharecard"><div class="sc-top"><span class="sc-brand">${gfMark(18)}Gradient Foundry</span> · ${TRACKS[s.track].name} · World ${esc(s.world)}</div><div class="sc-title">${esc(s.title)}</div>
      <div class="sc-grid"><div><span>Profit</span><b>${M$(s.profit)}</b></div><div><span>Of the potential</span><b>${Math.round(s.capture*100)}%</b></div><div><span>Board stars</span><b>${s.stars.toFixed(1)}</b></div><div><span>Years</span><b>${s.years}</b></div></div>
      ${bd.length?`<div class="sc-badges">${bd.map(b=>`<span class="chip g">${b.name}</span>`).join("")}</div>`:""}</div>
    <label class="nickrow">Nickname for the card (optional) <input type="text" id="nick" maxlength="16" autocomplete="off"></label>
    <textarea id="cardTxt" readonly rows="8" aria-label="Result card text"></textarea>
    <div class="actions"><button class="btn go" id="cpText" type="button">Copy card text</button><button class="btn" id="cpImg" type="button">Download image</button><button class="btn" id="cpChal" type="button">Copy challenge code</button></div>
    <p class="tag2" id="cpMsg" role="status" aria-live="polite"></p></div>`;
}
/** Connects the share card's nickname box and buttons (copy text, download image, copy challenge code). */
function wireShare(){
  const s=resultSummary();let nick=loadCareer().nick||"";
  const names=()=>earnedBadges(3).map(b=>b.name),msg=t=>{$("#cpMsg").textContent=t;};
  const refresh=()=>{$("#cardTxt").value=cardText(s,nick,names());};
  $("#nick").value=nick;refresh();
  $("#nick").addEventListener("input",e=>{nick=cleanNick(e.target.value);if(e.target.value!==nick)e.target.value=nick;const c=loadCareer();c.nick=nick;store.set(CAREER_KEY,c);refresh();});
  $("#cpText").addEventListener("click",async()=>msg((await copyText($("#cardTxt").value))?"Card text copied.":"Copying was blocked by the browser. Select the text above and copy it yourself."));
  $("#cpChal").addEventListener("click",async()=>msg((await copyText(challengeCode(s.track,s.world,s.events,s.fire,s.help,s.queue,s.batch,s.tb,s.tbShare,s.hybrid)))?"Challenge code copied. Anyone can paste it on the start screen to play this world.":"Copying was blocked by the browser. Copy the 'Play this world' line from the text above."));
  $("#cpImg").addEventListener("click",()=>{drawCardImage(s,nick,names()).toBlob(b=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=`gradient-foundry-${s.world.replace(/[^\w\-]+/g,"_").slice(0,30)}.png`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);msg("Image downloaded.");});});
}
/**
 * The compare tool: finds every result code in some pasted text, checks each, groups them by track, world and rules, and ranks each group by share of the
 * potential captured (then profit). Codes that fail their check are listed separately and never ranked.
 * @returns {string} HTML for the results.
 */
function compareResults(text){
  const toks=[...new Set((String(text||"").match(/R1\.[A-Za-z0-9_.\-]+/g)||[]).map(t=>t.replace(/\.+$/,"")))];
  if(!toks.length)return `<p class="note">No result codes found. Paste each player's card (or just its "Result:" line), one per line.</p>`;
  const parsed=toks.map(parseResultCode),unreadable=parsed.filter(p=>!p.ok).length,edited=parsed.filter(p=>p.ok&&!p.checkOk),good=parsed.filter(p=>p.ok&&p.checkOk),groups={};
  good.forEach(p=>{const k=[p.track,p.world,p.events,p.fire].join("|");(groups[k]=groups[k]||[]).push(p);});
  const tierName=t=>t===5?"Dismissed":TITLES[t]||"?";
  let html=Object.values(groups).map(gp=>{
    gp.sort((a,b)=>b.capture-a.capture||b.profit-a.profit);const h=gp[0];
    return `<h4 class="sub4">${TRACKS[h.track].name} · World ${esc(h.world)} · Events ${h.events?"on":"off"} · Firing ${h.fire?"on":"off"}</h4>
      <div class="scroll"><table class="tbl cmpT"><tr><th>#</th><th class="l">Player</th><th class="l">Title</th><th>Profit</th><th>Profit captured</th><th>Stars</th><th>Years</th><th>Help</th></tr>${gp.map((p,i)=>
      `<tr><td>${i+1}</td><td class="l">${esc(p.nick||"Player "+(i+1))}</td><td class="l">${tierName(p.tier)}</td><td>${M$(p.profit)}</td><td>${Math.round(p.capture*100)}%</td><td>${p.stars.toFixed(1)}</td><td>${p.years}</td><td>${HELP_NAMES[p.help]}</td></tr>`).join("")}</table></div>`;}).join("");
  if(Object.keys(groups).length>1)html=`<p class="note">These results come from different tracks, worlds or rules, so they are ranked separately: only results from the same world and rules are directly comparable.</p>`+html;
  if(edited.length)html+=`<p class="note"><b>${edited.length} result${edited.length>1?"s":""} failed the check</b> (mistyped or edited) and were left out of the ranking.</p>`;
  if(unreadable)html+=`<p class="note">${unreadable} code${unreadable>1?"s":""} could not be read and were ignored.</p>`;
  return html||`<p class="note">No valid results to compare.</p>`;
}
/** HTML for the Compare tab: the paste box and button for ranking pasted result cards. */
function compareHTML(){
  return `<div class="card" id="cmpBox"><h2>Compare results</h2>
    <p class="cap">Paste result cards from classmates who played the same world, and everyone is ranked by the share of the potential they captured. Each card ends with a "Result:" line; that line is all the tool needs.</p>
    <textarea id="cmpIn" rows="7" aria-label="Pasted result cards"></textarea>
    <div class="actions"><button class="btn go" id="cmpGo" type="button">Compare</button></div><div id="cmpOut" role="status" aria-live="polite"></div></div>`;
}
/** Connects the start-screen extras: loading a challenge code into the settings, and the compare tool. */
function wireStartExtras(){
  const go=$("#chalGo");
  if(go)go.addEventListener("click",()=>{
    const r=decodeChallenge($("#chal").value),m=$("#chalMsg");
    if(!r.ok){m.textContent=r.why;m.classList.add("bad");return;}
    m.classList.remove("bad");$("#cfgSeed").value=r.world;$("#cfgEv").checked=r.events;$("#cfgFire").checked=r.fire;$("#cfgQueue").checked=!!r.queue;$("#cfgBatch").checked=!!r.batch;$("#cfgTb").checked=!!r.tb;$("#cfgHyb").checked=!!r.hybrid;if(r.tb){$("#cfgTbShare").value=r.tbShare;tbShareText();}
    const rd=document.querySelector(`input[name=help][value="${r.help}"]`);if(rd)rd.checked=true;
    const tr=document.querySelector(`input[name=track][value="${r.track}"]`);if(tr&&!tr.disabled)tr.checked=true;
    m.textContent=`Loaded world "${r.world}" with the settings from the code. Press Start to play it.`;
  });
  const cg=$("#cmpGo");if(cg)cg.addEventListener("click",()=>{$("#cmpOut").innerHTML=compareResults($("#cmpIn").value);});
}
/** HTML for the track chooser on the start screen. Tracks that are not ready are shown but cannot be selected. */
function trackFieldsetHTML(){
  const cur=G.cfg.track||"analyst";
  return `<fieldset class="tracks"><legend>Choose your track</legend><div class="trkgrid">${Object.keys(TRACKS).map(k=>{const t=TRACKS[k];
    return `<label class="trk${t.ready?"":" off"}" title="${esc(t.blurb)}"><input type="radio" name="track" value="${k}" ${k===cur&&t.ready?"checked":""} ${t.ready?"":"disabled"}><b>${t.name}</b>${t.ready?(t.tag?`<em class="new">${t.tag}</em>`:""):"<em>Coming soon</em>"}<span>${t.short}</span></label>`;}).join("")}</div></fieldset>`;
}

