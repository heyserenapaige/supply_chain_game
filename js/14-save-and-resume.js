/* ===== SAVE AND RESUME ===== */
// The game saves itself to this browser after every change, so a refresh or a closed tab loses nothing. The start screen offers Resume.
/** Local-storage key of the single save slot, and the save format version. Bump SAVE_VERSION whenever the shape of G changes. */
const SAVE_KEY="vc_save",SAVE_VERSION=1;
/** Top-level game-state keys that are never saved: the world and the true demand are rebuilt from the world code; the planner caches are cheap to regenerate (and hold typed arrays that cannot be stored as text). */
const SAVE_SKIP=["world","L","sugg","rank","hpRes","busy"];
/** False when the browser blocks local storage (private mode, some embedded views); saving is then skipped and the start screen says so. */
const canSave=(()=>{try{localStorage.setItem("vc_probe","1");localStorage.removeItem("vc_probe");return true;}catch(e){return false;}})();
let saveTimer=null,saveNotice="";
/**
 * Writes the save immediately: a compact JSON snapshot of G (without SAVE_SKIP keys) plus the version and time.
 * Does nothing on the start and final screens (there is nothing in progress to save) or when storage is blocked.
 */
function saveNow(){
  clearTimeout(saveTimer);saveTimer=null;
  if(!canSave||!G.world||G.phase==="start"||G.phase==="final"||G.busy)return;   // never save while the Planner is trying contracts out
  try{store.set(SAVE_KEY,{v:SAVE_VERSION,savedAt:Date.now(),state:JSON.parse(JSON.stringify(G,function(k,v){return(this===G&&SAVE_SKIP.includes(k))?undefined:v;}))});}catch(e){}
}
/** Schedules a save about a third of a second from now, so a burst of changes (such as dragging a slider) is written once. */
function saveGame(){clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,300);}
/**
 * Reads and validates the saved game. Returns null if there is none. A save from another version, or one that fails the sanity checks
 * (phase, year, result count, production plan, ledger), is deleted and explained on the start screen instead of being restored.
 * @returns {{v:number,savedAt:number,state:object}|null}
 */
function readSave(){
  let raw=null;try{raw=localStorage.getItem(SAVE_KEY);}catch(e){return null;}
  if(raw===null)return null;
  const bad=why=>{store.del(SAVE_KEY);saveNotice=why;return null;};
  let sv;try{sv=JSON.parse(raw);}catch(e){return bad("A saved game was damaged and could not be restored, so it was removed.");}   // read the raw text here: store.get would hide a parse failure
  try{
    if(!sv||typeof sv!=="object")return bad("A saved game was damaged and could not be restored, so it was removed.");
    if(sv.v!==SAVE_VERSION)return bad("A saved game from a different version of the game could not be restored and was removed.");
    const s=sv.state,rooms=["design","forecast","production","board"],live=s&&(s.phase==="production"||s.phase==="board");
    const ok=s&&typeof s==="object"&&rooms.includes(s.phase)&&Number.isInteger(s.y)&&s.y>=0&&s.y<=3&&s.cfg&&typeof s.cfg.seed==="string"&&s.cfg.seed.length>0
      &&Array.isArray(s.results)&&s.results.length===(s.phase==="board"?s.y+1:s.y)&&Array.isArray(s.menu)&&Array.isArray(s.opts)
      &&(s.phase==="design"||(s.D&&KEYS.every(k=>s.D[k])&&s.fc&&Array.isArray(s.prod)&&s.prod.length===4))
      &&(!live||(Number.isInteger(s.m)&&s.m>=0&&s.m<=12&&s.acc&&Array.isArray(s.hist)&&s.led))
      &&s.results.every(r=>r&&Number.isFinite(r.profit)&&Array.isArray(r.stars));
    return ok?sv:bad("A saved game was damaged and could not be restored, so it was removed.");
  }catch(e){return bad("A saved game was damaged and could not be restored, so it was removed.");}
}
/**
 * Restores the saved game: puts the saved state back, rebuilds the world from the world code and the derived parts of a locked year
 * (rebuildYearDerived), and shows the room the player was in. The restored game continues exactly as the uninterrupted one would have.
 */
function resumeGame(){
  const sv=readSave();if(!sv){render();return;}
  G=sv.state;G.cfg.track=G.cfg.track||"analyst";setActiveProducts(G.cfg);
  if(G.acc&&!G.acc.conc){G.acc.conc=perKey(()=>0);G.acc.dem0=perKey(k=>G.acc.dem[k]);}   // saves made before the Director Track existed
  if(G.led&&G.led.promo===undefined)G.led.promo=0;if(G.led&&G.led.hedge===undefined)G.led.hedge=0;if(G.act===undefined)G.act=null;if(G.acc&&!G.acc.d0m)G.acc.d0m=perKey(()=>[]);if(G.act&&!G.act.carrier)G.act.carrier=[0,0,0,0];
  G.world=genWorld(G.cfg.seed,G.cfg.events);resetSuppliers();
  if(G.phase!=="design")rebuildYearDerived();
  render();
}
/**
 * HTML for the "Resume your game" card on the start screen: world code, year, room (and month in the production room), profit so far,
 * help level and how long ago it was saved.
 * @param {object} sv - a validated save from readSave().
 */
function resumeCardHTML(sv){
  const s=sv.state,rooms={design:"Design room",forecast:"Forecasting room",production:"Production room",board:"Board room"};
  let where=rooms[s.phase];
  if(s.phase==="production")where+=s.m===0?", before the season starts":s.m>=12?", season finished":`, ${FULL[s.m]}`;
  const mins=Math.max(0,Math.round((Date.now()-sv.savedAt)/60000)),ago=mins<1?"just now":mins<60?`${mins} min ago`:mins<1440?`${Math.round(mins/60)} h ago`:new Date(sv.savedAt).toLocaleDateString();
  const profit=s.results.reduce((a,r)=>a+r.profit,0);
  return `<div class="card" id="resumeCard"><h3>Resume your game</h3>
    <p class="lead" style="margin-bottom:6px">World <b>${esc(s.cfg.seed)}</b> · ${TRACKS[s.cfg.track||"analyst"].name} · Year ${s.y+1} of 4 · ${where}</p>
    <p class="cap">Profit from completed years ${M$(profit)} · ${HELP_NAMES[s.cfg.help||0]} help · saved ${ago}. Starting a new game below replaces this saved game.</p>
    <div class="actions"><button class="btn go" id="resume" type="button">Resume</button><button class="btn alt" id="discard" type="button">Discard saved game</button></div></div>`;
}

