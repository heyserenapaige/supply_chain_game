/* ==== The buyback and revenue-share contracts (Package C, R32, chunks C3a and C3b): an opt-in setting, Director Track only, off by default ====
 * With the start-screen setting on (G.cfg.tb), an overseas supplier can offer a buyback contract. The game sets the terms, once, when the contract is chosen; they are fixed for the season:
 *   - every bike bought from that supplier costs dw dollars more than it does today (a higher wholesale price), and
 *   - at the September stop the bikes that supplier sold you this year that are still unsold can be returned to it at b dollars each (as many as you choose, up to what it sold you).
 * The terms are the textbook ones (see 28h-chain-contracts.js): for a bike with list price P, price paid w, leftover value s, the supplier's cost cs = SUPM.vc x w, and a season's demand that is normal with
 * mean mu and spread cv x mu, a buyback price b = P - (P - w')(P - s) / (P - cs) makes the retailer order exactly what is best for the two firms together, whatever the wholesale price w'. The price w'
 * only decides how the extra profit is shared: the game solves for the w' at which the supplier keeps G.cfg.tbShare percent of it (50 = an even split; the start-screen slider runs to 90).
 * The inputs are the market figures for the bike (D.mu, D.cv, D.P and the leftover value clearUnit), not the player's forecast, so a good or bad forecast stays the player's to win or lose.
 * The leftover value s is what a typical leftover pile clears for in the Director Track (clearUnit), so a player who can closeout small piles above the buyback price does a little better than the textbook.
 * Returns are booked with the year-end markdown revenue (closeYear), so the profit identity holds; the replay (replayDetail) and the Worth card read them from G.act.ret.
 *
 * REVENUE SHARE (chunk C3b), under the same setting and slider: a supplier can instead offer to sell at a much lower price per bike (w_r = phi x cs, below today's price by dw, a negative number) in return for a
 * share of what the bikes it sold you bring in: you keep a fraction phi of the year's sales revenue and of the leftover revenue (clearance, closeout), and pay the rest at the year close. With these terms
 * the retailer's own best order is again the chain's best order (see 28h-chain-contracts.js), and phi is solved so that the supplier keeps G.cfg.tbShare percent of the extra profit: its profit (1 - phi)(rev - cs q) is set
 * to its plain-price profit plus that share of the extra. The supplier's cut is split between suppliers in proportion to what each sold you of that bike (a bike is a bike once it is in the warehouse), and is
 * booked with the contract costs (R.contr, R.rs), so the profit identity holds; the replay and the Planner count it. Nothing is returned under a revenue share: it has no stop-screen part. */
const TBM={min:50,max:90,bands:[[55,"even"],[65,"firm"],[80,"tough"],[90,"harsh"]]};
const tbOn=()=>!!(G&&G.cfg&&G.cfg.tb&&G.act&&DR.REAL);
const tbShare=()=>Math.min(TBM.max,Math.max(TBM.min,+((G.cfg&&G.cfg.tbShare)||50)))/100;
/** The name of a slider setting: even (50 to 55), firm (to 65), tough (to 80) or harsh (to 90). */
const tbBand=p=>(TBM.bands.find(b=>p<=b[0])||TBM.bands[TBM.bands.length-1])[1];
/** The words next to the start-screen slider. */
function tbShareText(){const sl=$("#cfgTbShare"),o=$("#cfgTbShareO");if(!sl||!o)return;const p=+sl.value;o.textContent=p+"% ("+(p===50?"an even split":tbBand(p))+")";}
/** The terms for one bike bought from supplier i, or null when a buyback could not help (no gain to share). { w: the new price, dw: the rise on today's price, b: the buyback price, E: the extra profit shared, share }. */
function tbTerms(i,k,share){
  const D=G.D[k],w=costOf(k,i),s=clearUnit(k,G.D),P=D.P,cs=SUPM.vc*w,mu=D.mu*6,sg=D.cv*mu;
  if(!(P>w&&w>cs&&cs>s&&sg>0))return null;
  const L=z=>z*normCdf(z)+normPdf(z),Z=c=>invN(Math.min(0.9999,Math.max(0.0001,c))),at=q=>{const I=sg*L((q-mu)/sg);return {S:q-I,I};};
  const qc=mu+sg*Z((P-cs)/(P-s)),ac=at(qc),best=P*ac.S+s*ac.I-cs*qc,qw=mu+sg*Z((P-w)/(P-s)),aw=at(qw);
  const you0=P*aw.S+s*aw.I-w*qw,sup0=(w-cs)*qw,E=best-you0-sup0;
  if(!(E>1))return null;
  const target=sup0+share*E;let lo=cs,hi=P-1e-6;
  for(let n=0;n<60;n++){const x=(lo+hi)/2,b=P-(P-x)*(P-s)/(P-cs),sup=(x-cs)*qc-(b-s)*ac.I;if(sup<target)lo=x;else hi=x;}
  const x=(lo+hi)/2,b=P-(P-x)*(P-s)/(P-cs);
  return {w:+x.toFixed(2),dw:+(x-w).toFixed(2),b:+b.toFixed(2),E,share,qc,qw,Ic:ac.I,rev:P*ac.S+s*ac.I,cs,target,wPlain:w};
}
/** The revenue-share terms for one bike bought from supplier i, or null when none could help: { w: the new price, dw: the change on today's price (negative), phi: the share of revenue you keep, E, share }.
 *  The supplier's profit under a revenue share is (1 - phi)(rev - cs q) at the chain's best order q, so phi = 1 - target / (rev - cs q). */
function tbTermsRs(i,k,share){
  const t=tbTerms(i,k,share);if(!t)return null;
  const phi=1-t.target/(t.rev-t.cs*t.qc);if(!(phi>0.05&&phi<0.995))return null;
  const wr=phi*t.cs;return {w:+wr.toFixed(2),dw:+(wr-t.wPlain).toFixed(2),phi:+phi.toFixed(5),E:t.E,share,qc:t.qc};
}
/** The revenue-share contract the game offers supplier i, or null when no bike would gain: { type: "rs", share, t: { C: {dw, phi}, T: {dw, phi} } }. The terms are fixed from here on. */
function tbMakeRs(i){
  const share=tbShare(),t={};
  for(const k of KEYS){const x=tbTermsRs(i,k,share);if(!x)return null;t[k]={dw:x.dw,phi:x.phi};}
  return {type:"rs",share:Math.round(share*100),t};
}
/** The contract the game offers supplier i, or null when no bike would gain: { type: "bb", share, t: { C: {dw, b}, T: {dw, b} } }. The terms are fixed from here on. */
function tbMake(i){
  const share=tbShare(),t={};
  for(const k of KEYS){const x=tbTerms(i,k,share);if(!x)return null;t[k]={dw:x.dw,b:x.b};}
  return {type:"bb",share:Math.round(share*100),t};
}
/** The change in price per bike for bike k bought from supplier i under a buyback (a rise) or a revenue share (a fall), 0 when there is neither. Added to the cost of every lot in monthLots. */
const tbDw=(act,i,k)=>(act&&DR.REAL&&act.contract&&act.contract[i]&&(act.contract[i].type==="bb"||act.contract[i].type==="rs")&&act.contract[i].t&&act.contract[i].t[k])?act.contract[i].t[k].dw:0;
/** What the year's revenue share costs, in $ thousand: for each contract with a revenue share, the share you do not keep of the sales and leftover revenue of the bikes it sold you.
 *  rcv = bikes received per supplier and bike (keyed i + k), rev and md = the year's sales revenue and leftover revenue per bike. Returns { total, by: {supplier: amount} }. */
function rsDue(act,rcv,rev,md){
  const out={total:0,by:{}};if(!act||!DR.REAL||!act.contract)return out;
  KEYS.forEach(k=>{let tot=0;SUPS.forEach((s,i)=>{tot+=rcv[i+k]||0;});if(!(tot>1e-9))return;
    act.contract.forEach((c,i)=>{if(c&&c.type==="rs"&&c.t&&c.t[k]){const amt=(1-c.t[k].phi)*((rcv[i+k]||0)/tot)*((rev[k]||0)+(md[k]||0));if(amt){out.total+=amt;out.by[i]=(out.by[i]||0)+amt;}}});});
  return out;
}
/** The share of bike k's revenue (sales and leftovers sold by the player) that goes to revenue-share suppliers: the sum, over those suppliers, of (1 - phi) times the fraction of the bike they sold you. md passed to rsDue must
 *  leave out what a buyback supplier paid for returned bikes: that is not revenue from selling bikes, so a revenue-share supplier takes no cut of it. */
function rsCoef(act,rcv,k){
  if(!act||!DR.REAL||!act.contract)return 0;let tot=0,c0=0;SUPS.forEach((s,i)=>{tot+=rcv[i+k]||0;});if(!(tot>1e-9))return 0;
  act.contract.forEach((c,i)=>{if(c&&c.type==="rs"&&c.t&&c.t[k])c0+=(1-c.t[k].phi)*((rcv[i+k]||0)/tot);});return c0;
}
const tbSuppliers=()=>G.act&&G.act.contract?SUPS.map((s,i)=>i).filter(i=>G.act.contract[i]&&G.act.contract[i].type==="bb"):[];
/** Bikes of kind k that suppliers with a buyback contract sold you this season (what can be returned, at most). */
function tbCap(k){let q=0;tbSuppliers().forEach(i=>{q+=(G.acc.recS&&G.acc.recS[i+k])||0;});return q;}
/** Returning r bikes of kind k: they go to the supplier paying most first, each up to what it sold you. @returns {{q,rev,by}} the bikes taken back, what they bring, and the split by supplier. */
function tbReturn(k,r){
  const list=tbSuppliers().map(i=>({i,cap:(G.acc.recS&&G.acc.recS[i+k])||0,b:G.act.contract[i].t[k].b})).sort((x,y)=>y.b-x.b);
  let left=Math.max(0,r),q=0,rev=0;const by={};
  list.forEach(o=>{const t=Math.min(left,o.cap);if(t>1e-9){left-=t;q+=t;rev+=t*o.b;by[o.i]={q:t,rev:t*o.b};}});
  return {q,rev,by};
}
/** The most bike k the player can return now: what the contract suppliers sold them, and what is left over. */
const tbMax=k=>Math.max(0,Math.min(tbCap(k),G.inv[k]));
/** Sets how many bike k to return at the season-end stop (not yet done: the bikes go back when the player confirms). */
function doReturn(k,qty){
  if(!tbOn())return {ok:false,why:"No buyback contract is in force."};
  if(G.m!==9)return {ok:false,why:"Returns are made at the season-end stop, after September."};
  const lo=loOf();if(lo.ok||lo.applied)return {ok:false,why:"The leftover choices have been confirmed."};
  const r=Math.max(0,Math.min(+qty||0,tbMax(k)));(lo.want=lo.want||perKey(()=>0))[k]=r;return {ok:true,q:r};
}
/** At the stop's confirmation: the bikes the player chose to return go back to the suppliers, and what they bring is kept in G.act.ret for the year close, the replay and the Board room. */
function tbApplyReturns(){
  const lo=loOf();if(!tbOn()||lo.applied)return;lo.applied=true;   // once only: the bikes leave the warehouse here
  if(!lo.want)return;
  KEYS.forEach(k=>{const r=Math.min(lo.want[k]||0,tbMax(k));if(!(r>1e-9))return;const x=tbReturn(k,r);if(!(x.q>1e-9))return;
    (G.act.ret=G.act.ret||{})[k]=x;G.inv[k]-=x.q;logAct(`Returned ${num(x.q,1)}k ${NAME[k]} to ${Object.keys(x.by).map(i=>SUPS[+i].n).join(" and ")} for ${M$(x.rev)}.`);});
  lo.want=null;
}
/** What leftover bikes of kind k are worth if sold the way the player chose (a closeout discount, or dumped), for q bikes at the stop. Used to say what a return is worth against it. */
const tbOtherValue=(k,q,disc)=>q<=1e-9?0:(disc?closeoutPlan(k,q,disc).total:clearRev(k,q)-dumpHold(k,q));
/** The words that describe a contract's terms (the Contracts card and the board). */
function tbLine(i,c){return KEYS.map(k=>c.type==="rs"?`${NAME[k]}: pay $${num(costOf(k,i)+c.t[k].dw,2)} a bike (today $${num(costOf(k,i),2)}) and keep ${num(c.t[k].phi*100,1)}% of what the bikes bring in`:`${NAME[k]}: pay $${num(costOf(k,i)+c.t[k].dw,2)} a bike (today $${num(costOf(k,i),2)}), unsold bikes taken back at $${num(c.t[k].b,2)}`).join("; ");}
/** What a buyback or revenue-share contract moves to supplier i, in $ thousand. Buyback: the price rise on every bike it sold you, less what it paid for the bikes returned to it net of the leftover value it recovers on them. Revenue share: the price cut (negative) plus its share of the year's revenue. 0 without either. */
function tbSupplierMoney(i,c){
  if(c&&c.type==="rs"&&c.t){let m=0;KEYS.forEach(k=>{m+=c.t[k].dw*((G.acc.recS&&G.acc.recS[i+k])||0);});const R=G.results&&G.results[G.y];return m+(R&&R.rs&&R.rs.by&&R.rs.by[i]||0);}   // a revenue share: the lower price it gets, plus its cut of the year's revenue
  if(!c||c.type!=="bb"||!c.t)return 0;let m=0;
  KEYS.forEach(k=>{m+=c.t[k].dw*((G.acc.recS&&G.acc.recS[i+k])||0);const y=G.act&&G.act.ret&&G.act.ret[k]&&G.act.ret[k].by&&G.act.ret[k].by[i];if(y)m-=y.rev-y.q*clearUnit(k,G.D);});
  return m;
}
