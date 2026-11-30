/* ===== game state ===== */
/**
 * THE GAME STATE. Replaced wholesale by newGame(); most keys are reset each year by startYear().
 * Long-lived:  phase, cfg {events,fire,help,seed}, world, y (year index), results[], note{}, helpAt[], optHist[]
 * Per year:    opts (chosen option indices), menu, D (design economics), L (TRUE demand level, hidden),
 *              an/cons (analyst estimates and their mean), sig (dealer pre-order signal), fc/fc0 (live and
 *              locked forecast), ins/insAdopted (market study), prod[i][k][t] (production plan), m (months
 *              played), clock (has the season started), inv (stock), hist (monthly results), acc (ledger),
 *              led {setup,fees,research}, used[] (suppliers used), cmin (cheapest unit cost), ui (production
 *              room control values), defLots (batches delayed by a strike), revs (in-season revisions).
 */
let G={phase:"start",cfg:{events:true,fire:true,help:(store.get("vc_help")||0),seed:""}};
const view=$("#view");
/** CT: list of "sync" callbacks that refresh slider/select values from state; uid: counter for unique element ids. */
let CT=[],uid=0;
/**
 * Starts a new game: picks a random world code if none was given, builds the world, resets all state, begins year 1 and renders.
 * @param {{events,fire,help,seed}} cfg - settings from the start screen.
 */
function newGame(cfg){
  setActiveProducts(cfg);   // the products in play: the two bikes, and the Crossover when the setting is on
  const seed=cfg.seed||String(Math.floor(Math.random()*900000+100000));
  G={phase:"design",cfg:Object.assign({},cfg,{seed,track:cfg.track||"analyst"}),world:genWorld(seed,cfg.events),y:0,results:[],note:{},helpAt:[],optHist:[]};
  logBegin();
  startYear();render();
}
/**
 * Resets everything that is per-year (production plan, stock, ledger, forecasts, market study, UI values) and generates this year's menu.
 * Called by newGame and at the start of each following year. Does not touch long-lived state (world, results, notes, option history).
 */
function startYear(){
  Object.assign(G,{phase:"design",opts:[],D:null,L:null,fc:null,m:0,clock:false,built:false,
    prod:SUPS.map(()=>perKey(()=>new Array(12).fill(0))),inv:perKey(k=>(PROD[k].policy&&G.carry&&G.carry[k])||0),open:perKey(k=>(PROD[k].policy&&G.carry&&G.carry[k])||0),openVal:perKey(k=>(PROD[k].policy&&G.carryVal&&G.carryVal[k])||0),pol:polFresh(),lo:Object.assign(perKey(()=>null),{ok:false}),used:SUPS.map(()=>false),
    led:{setup:0,fees:0,research:0,promo:0,hedge:0},ins:null,insAdopted:false,fc0:null,hist:[],defLots:[],ui:null,act:isDirector()?newActions():null,
    acc:{rev:perKey(()=>0),cogs:perKey(k=>(PROD[k].policy&&G.carryVal&&G.carryVal[k])||0),hold:perKey(()=>0),prem:perKey(()=>0),sold:perKey(()=>0),lost:perKey(()=>0),dem:perKey(()=>0),rec:perKey(()=>0),bySup:[0,0,0,0],conc:perKey(()=>0),dem0:perKey(()=>0),d0m:perKey(()=>[]),clos:perKey(()=>({rev:0,sold:0,hold:0}))}});
  G.menu=buildMenu(G.y);resetSuppliers();G.cmin=null;G.sugg=null;G.hpRes=null;G.revs=[];G.plan0=null;if(G.act){G.act.shock=yearShock();G.act.slipU=yearSlips();}
}
/** Y(): this year's growth/uncertainty factors. W(): this year's random draws from the world. */
const Y=()=>YEARS[G.y], W=()=>G.world.years[G.y];
/** Running totals across closed years: profit and board votes of confidence. */
const totals=()=>({profit:G.results.reduce((a,r)=>a+r.profit,0),stars:G.results.reduce((a,r)=>a+r.votes,0)});

