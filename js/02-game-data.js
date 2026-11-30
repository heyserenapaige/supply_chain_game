/* ===== game data (original to this practice sim) ===== */
/**
 * THE PRODUCT REGISTRY (Package C, R46, chunk R2). The one place that lists the game's bikes. Each product has a key (the short string every per-bike object is keyed by), a display name, its starting
 * economics (base) and the spread of the analysts' estimates of it (sdEst). KEYS, NAME, BASE and SD_EST are derived from this list, so the order of the keys and the shape of every table are exactly what they
 * were when they were written out by hand; code that loops over KEYS therefore works for any number of products, and a new product is a new entry here (and the data that goes with it: see
 * tools/audit_two_bikes.py for what still names two bikes). tests/test_golden.py must pass unchanged after every step of this work.
 * base: P = list price ($), c = unit cost at the cheapest supplier before speed premium ($),
 * M = clearance price for leftover bikes at year end ($), h = holding cost per bike per month ($),
 * mu = expected demand in season (thousand per month), cv = relative demand uncertainty (sd / mean).
 */
const PRODUCTS=[
  {key:"C",name:"Commuter",model:"Parkway",color:"var(--blue)",base:{P:400,c:270,M:190,h:5,mu:50,cv:0.15},sdEst:0.11,short:1,hsStart:[40,10,0,0]},
  {key:"T",name:"Trail",model:"Canton",color:"var(--brick)",base:{P:650,c:430,M:180,h:8,mu:22,cv:0.26},sdEst:0.18,short:0,hsStart:[15,5,0,0]},
  // The Crossover (key H), the continuing-demand product (Package C, O2/O3): a bespoke bike between the Commuter and the Trail, built only by Local Assembly (the one stateside supplier), selling every month of the year
  // under an order-up-to rule. optIn names the start-screen setting that brings it into a game (Director Track only, off by default); own: it draws its random demand from a stream of its own, so switching it on never
  // changes the Commuter's or the Trail's world; base is the average of the two bikes' prices and costs plus a bespoke margin (the unit cost here is before the supplier's premium).
  {key:"H",name:"Crossover",model:"Union",color:"var(--teal)",base:{P:525,c:365,M:185,h:6.5,mu:12,cv:0.20},sdEst:0.14,short:2,hsStart:[0,0,0,0],optIn:"hybrid",own:true,
   allYear:true,policy:true,noise:0.18,onlyAt:3}];   // allYear: it sells every month; policy: it is ordered by an order-up-to rule each month and not planned in the schedule; noise: month-to-month demand noise (6% for the two bikes); onlyAt: the one supplier that can build it (3 = Local Assembly, stateside)   // short: the order in which bikes are served when a supplier cannot make everything (lower first): the higher-margin Trail first. hsStart: the in-season rate the best-fixed-plan search starts from at each of the four suppliers (a starting guess, not a result)
/** The bikes. KEYS drives every per-bike loop; NAME gives the display names; BASE the starting economics per bike. */
/** The products in play in the current game, in registry order: the two bikes always, and a product with an optIn setting only when that setting is on. It is changed IN PLACE by setActiveProducts, so every loop over KEYS sees the game's own list. */
const KEYS=PRODUCTS.filter(p=>!p.optIn).map(p=>p.key), PROD=Object.fromEntries(PRODUCTS.map(p=>[p.key,p]));
function setActiveProducts(cfg){KEYS.length=0;PRODUCTS.forEach(p=>{if(!p.optIn||(cfg&&cfg[p.optIn]))KEYS.push(p.key);});if(typeof dirUIInit==="function")dirUIInit();}   // the Director screens keep per-product state of their own
const NAME=Object.fromEntries(PRODUCTS.map(p=>[p.key,p.name]));
const BASE=Object.fromEntries(PRODUCTS.map(p=>[p.key,p.base])), SHORT_RANK=Object.fromEntries(PRODUCTS.map(p=>[p.key,p.short])), MODEL=Object.fromEntries(PRODUCTS.map(p=>[p.key,p.model])), COLOR=Object.fromEntries(PRODUCTS.map(p=>[p.key,p.color]));   // COLOR: the line colour of a bike in charts that draw both   // MODEL: the model name shown under a bike's name (Parkway, Canton)
/** An object with one entry per bike, in KEYS order, each made by f(key): perKey(()=>0) is {C:0,T:0} today. Use it wherever a per-bike object used to be written out by hand. */
const perKey=f=>Object.fromEntries(KEYS.map(k=>[k,f(k)]));
/**
 * The four suppliers (fixed rules). prem = speed premium per bike ($), L = lead time (months between
 * making and receiving a bike), cap = capacity (thousand bikes per month, SHARED by both bikes),
 * K = sign-up fee when first used ($ thousand), F = fee to revise a schedule once the clock starts.
 */
/** Design options give each bike's effect as a list in registry order; a product past the first two takes the average of those two (the Crossover is a mix of the Commuter and the Trail). */
const OPT_ARR=["dem","price","cost","ret"];
function extendOptions(){OPTS.forEach(o=>OPT_ARR.forEach(f=>{if(o[f]&&o[f].length===2)o[f].push((o[f][0]+o[f][1])/2);}));}
const SUPS0=[
  {n:"Qingdao Bulk",  prem:0, L:4,cap:70,K:1000,F:500, note:"Cheapest and biggest, but slow."},
  {n:"Penang Flex",   prem:8, L:2,cap:45,K:1500,F:750, note:"A little pricier, much quicker."},
  {n:"Monterrey Near",prem:20,L:1,cap:40,K:2000,F:1000,note:"Nearshore: fast, mid-priced."},
  {n:"Local Assembly",prem:34,L:0,cap:25,K:1000,F:500, note:"Same-month delivery at a premium."}];
/** This year's effective supplier terms. Starts as a copy of SUPS0, then applyYearSuppliers() overwrites lead time, premium, change fee and blocked flag to reflect tariffs and chosen options. */
const SUPS=SUPS0.map(s=>Object.assign({},s,{blocked:false,blockedBy:""}));   // this year's effective terms
/**
 * The 14 design options. Fields:
 *   n name, d description, tag market-theme category (themes boost or cut options by tag),
 *   tier balance class used by buildMenu (safe / risky / trap / other),
 *   dem [C,T] fractional demand lift, price [C,T] and cost [C,T] in $ per bike,
 *   cv extra demand uncertainty it adds (a negative value reduces uncertainty).
 * Optional supply-side effects:
 *   lead +months on overseas builds, maxLead the slowest supplier able to build it (blocks the rest),
 *   fee multiplier on change fees, salv multiplier on clearance price.
 * Optional secondary traits (at most one per option):
 *   bulk  holding-cost modifier (+0.6 = x1.6, -0.2 = x0.8, bulky and compact respectively),
 *   ret   [C,T] returns and warranty cost per bike SOLD ($).
 */
const OPTS=[
  {n:"Long-range battery",bulk:.6,tag:"energy",tier:"safe", dem:[.10,.14],price:[40,40],cost:[36,36],cv:.04,d:"Riders pay for range. Solid, steady appeal."},
  {n:"Smart display",ret:[3,3],     tag:"tech",  tier:"risky",dem:[.22,.30],price:[41,41],cost:[30,30],cv:.10,maxLead:2,d:"Huge demand pull, but tech tastes swing wildly. Needs electronics integration close to home."},
  {n:"Folding frame",ret:[3,1.5],     tag:"utility",tier:"safe",dem:[.06,.03],price:[20,18],cost:[15,15],cv:.01,d:"Helps commuters most. Cheap and predictable."},
  {n:"Premium paint",     tag:"style", tier:"other",dem:[.04,.12],price:[26,26],cost:[20,20],cv:.04,d:"A trail-bike favorite, but thin extra margin."},
  {n:"Utility pack",bulk:.6,      tag:"utility",tier:"trap",dem:[.09,.02],price:[15,15],cost:[18,18],cv:.05,d:"Racks and lights: broad appeal, but it costs more than it earns."},
  {n:"Mid-drive motor",bulk:.4,   tag:"energy",tier:"risky",dem:[.07,.20],price:[22,62],cost:[18,52],cv:.06,d:"Trail riders love the torque; commuters barely notice."},
  {n:"Fast charging",     tag:"energy",tier:"safe", dem:[.08,.06],price:[22,22],cost:[20,20],cv:.02,d:"A quiet, dependable upgrade."},
  {n:"GPS anti-theft",bulk:-.2,    tag:"security",tier:"trap",dem:[.08,.04],price:[19,19],cost:[19,19],cv:.03,d:"Peace of mind, but margins are razor thin unless theft is in the news."},
  {n:"App connectivity",ret:[2.5,2.5],  tag:"tech",  tier:"risky",dem:[.14,.16],price:[30,30],cost:[22,22],cv:.08,d:"Ride tracking and updates. Fans love it; everyone else shrugs."},
  {n:"Suspension seat",ret:[2,3],   tag:"comfort",tier:"safe",dem:[.04,.09],price:[22,26],cost:[16,21],cv:.02,d:"Comfort sells, especially on trails."},
  {n:"Custom colors",ret:[2,3],     tag:"style", tier:"other",dem:[.08,.14],price:[32,36],cost:[20,22],cv:.06,lead:1,salv:.85,d:"Made-to-order finishes. Overseas builds take a month longer and leftovers clear for less."},
  {n:"Designer collab edition",ret:[2.5,5],tag:"style",tier:"risky",dem:[.16,.36],price:[73,115],cost:[44,64],cv:.12,maxLead:1,salv:.80,d:"A limited run with a famous name. Huge upside, but only small-batch builders can make it and leftovers are hard to clear."},
  {n:"Recycled frame",bulk:-.2,    tag:"eco",   tier:"safe", dem:[.05,.07],price:[17,19],cost:[14,15],cv:.03,d:"Modest appeal that grows if sustainability is in fashion."},
  {n:"Modular frame",     tag:"flex",  tier:"other",dem:[0,0],price:[14,14],cost:[18,18],cv:-.05,fee:.5,d:"Finish bikes late. Demand is steadier and supplier change fees are halved, but customers will not pay for it."}];
extendOptions();   // the third product's effect of each option: the average of the first two bikes'
/** Most options a player may pick per year, and how many appear on each year's menu. */
/** True demand never falls below this share of its expectation (see realized). The same floor is used by the planner and the design benchmark, and flooredDemand() gives the exact mean and spread the game really draws. */
const DEMAND_FLOOR=0.35;
const MAXOPT=3, MENU_SIZE=6;
/**
 * Board star thresholds, best first (5, 4, 3, 2 stars; anything worse is 1).
 * ratio and fill: higher is better. left (leftover share), fc (forecast miss), cost (premiums, fees and
 * research as a share of revenue): lower is better. The first-page guide prints these same numbers.
 */
const STAR_T={ratio:[.80,.72,.62,.48],fill:[.97,.94,.90,.85],left:[.03,.06,.10,.16],fc:[.05,.09,.14,.22],cost:[.02,.035,.05,.075]};
/** Planner risk model: a forecast built from the analysts typically misses by FC_ERR (9.5%; measured 8.8% on average), and true demand comes in FC_BIAS (3.6%) below the raw consensus (true demand is 0.963 to 0.965 of it). Both measured on 4,000 simulated world-years on 21 Nov 2026; tests/test_corrections.py re-measures the bias so it cannot drift again. */
const FC_ERR=0.095,FC_BIAS=0.036;   // typical miss of an analyst-based forecast, and how far the consensus runs high; used by the planner risk model
/** Profit-based caps on every board rating: loss gives 1 star, under LOW_RATIO of potential gives at most 2. */
const LOW_RATIO=0.25;   // below this share of the hindsight potential, no board member can give more than 2 stars
/** Final title: tiers need these minimum average stars AND minimum profit capture; FAIL_RATIO is the failed-review bar. */
const TITLE_STARS=[2.0,2.8,3.6,4.3],TITLE_CAP=[0.35,0.52,0.68,0.78],FAIL_RATIO=0.40;
/**
 * The Director Track's title bars. Only the top one differs: Chief needs 4.1 average stars instead of 4.3. Late ships, contract costs and the realism of the Director world lower the service and cost-control
 * stars even for strong play, so with the Analyst bar a Planner-level Director player almost never reached Chief (1 game in 25) although every one of them cleared the 78% profit bar.
 * At 4.1 the chance is about one in four (6 of 25 simulated games), close to the Analyst Track's.
 */
const TITLE_STARS_DIR=[2.0,2.8,3.6,4.1];
/** The star bars for a track (the current game's track when none is given). */
const titleStarsFor=track=>(track||(typeof G!=="undefined"&&G&&G.cfg&&G.cfg.track))==="director"?TITLE_STARS_DIR:TITLE_STARS;
/** Option memory across years: each consecutive year of reuse cuts the demand lift by 'fade' (never below 'floor'), but saves 'learn' $ of unit cost (up to 'learnMax'). */
const MEM={fade:0.30,floor:0.35,learn:2,learnMax:4};   // novelty fade per year of reuse, and learning savings
/**
 * Yearly market themes. head and chips are shown to the player (direction only, not magnitude).
 * mult = demand-lift multiplier by option tag, base = multiplier on base demand by bike,
 * cv = extra uncertainty by option tag, tariff = extra $ per bike on overseas suppliers (lead time 2+).
 */
const THEMES=[
  {n:"Steady market",head:"No big shifts this year. Customers want about what they wanted last year.",chips:[]},
  {n:"Fuel price spike",head:"Fuel prices are climbing and riders are asking about range and power.",chips:["Energy options ↑","Overall demand ↑"],mult:{energy:1.5},base:{C:1.06,T:1.03}},
  {n:"Tech craze",head:"Everyone wants connected everything. Tech options are hot, but tastes are fickle.",chips:["Tech options ↑","Tech options more volatile"],mult:{tech:1.5},cv:{tech:.04}},
  {n:"Slowdown",head:"Household budgets are tight. Premium purchases are being postponed.",chips:["Trail demand ↓","Commuter demand ↑","Style options ↓"],base:{C:1.05,T:0.88},mult:{style:.7}},
  {n:"Green wave",head:"Sustainability is a purchase driver. Eco features are winning customers.",chips:["Eco options ↑↑","Utility options ↑"],mult:{eco:2.2,utility:1.2}},
  {n:"Tariff year",head:"New tariffs raise the cost of building overseas.",chips:["Overseas suppliers cost +$12 per bike"],tariff:12},
  {n:"Theft surge",head:"Bike theft is in the news. Security features are suddenly desirable.",chips:["Security options ↑↑"],mult:{security:3}},
  {n:"Style season",head:"Social feeds are full of custom bikes. Looks are driving sales.",chips:["Style options ↑","Style options more volatile"],mult:{style:1.5},cv:{style:.03}}];
/** Per-year market growth g (applied to base demand) and uncertainty multiplier cvm (demand gets harder to predict later). */
const YEARS=[{g:1.00,cvm:1.00},{g:1.08,cvm:1.00},{g:1.14,cvm:1.15},{g:1.20,cvm:1.30}];
// NOTE: currently unused; inSeason() below is what the code actually calls. Safe to delete.
/** True for April to September (months 3-8), the only months with demand. */
const inSeason=t=>t>=3&&t<=8;
/** Whether product k sells in month t: the two bikes in the April to September season, a product marked allYear in every month. */
const sellsIn=(k,t)=>PROD[k].allYear||inSeason(t);
/** The six analysts. Their personalities (traits) come from genWorld and persist across all four years. */
const ANALYSTS=["Priya","Marcus","Elena","Kwame","Sofia","Jun"];
/** Size of each analyst's own estimation noise, as a share of demand, per bike. The Trail is harder to estimate. */
const SD_EST=Object.fromEntries(PRODUCTS.map(p=>[p.key,p.sdEst]));   // from the registry: the spread of the analysts' estimates, per bike
/** The five board members, in the same order as the star arrays (R.stars): profit, service, inventory, forecasting, cost control. */
const BOARD=[
  {who:"Mia Okafor",role:"Chair · overall profit"},{who:"Dev Raman",role:"Operations · service"},
  {who:"Lena Fischer",role:"Finance · inventory"},{who:"Tomas Brandt",role:"Strategy · forecasting"},
  {who:"Aisha Khan",role:"Risk · cost control"}];

