/* ===== random world (fixed by seed, so a seed can be replayed) ===== */
// Everything unknown to the player in advance: demand shocks, analyst errors, events, themes, personalities.
/**
 * Mulberry32 seeded pseudo-random generator.
 * @param {number} a - 32-bit integer seed.
 * @returns {function(): number} Generator of uniform numbers in [0,1). The same seed always gives the same sequence,
 * which is what makes a world code replayable.
 */
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/**
 * Box-Muller transform: one standard-normal draw (mean 0, sd 1).
 * @param {function(): number} r - uniform [0,1) generator, e.g. from mulberry().
 */
function normal(r){const u=1-r(),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
/**
 * FNV-1a 32-bit hash of a string. Turns text such as the world code plus a label ("seed|themes") into an
 * integer seed, so every source of randomness gets its own independent stream.
 */
function hashStr(s){let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
/**
 * Builds the whole random world from the world code. Nothing here depends on player choices, so the same code
 * always yields the same demand shocks, analyst errors, events, market themes and analyst personalities.
 * @param {string} seed - world code.
 * @param {boolean} events - whether surprise events may occur (from year 2 on).
 * @returns {{seed,events,bias,years,themes,traits}} bias = how far the consensus runs high (2% to 7%);
 * years[y] = that year's random draws; themes[y] = index into THEMES; traits[j] = {b, nm} for analyst j.
 */
function genWorld(seed,events){
  const r=mulberry(hashStr(seed)),g=()=>normal(r),bias=0.02+0.05*r(),years=[];
  for(let y=0;y<4;y++){
    // One block of random draws per year: eps = the true demand shock (hidden), common = error shared by every analyst,
    // sig = dealer pre-order noise, eta = month-to-month demand noise, an = each analyst's own error.
    // One draw (or one empty list) per bike, in the order of KEYS. THE ORDER OF THE DRAWS IS PART OF THE WORLD: the same seed must give the same demand, so the draws go bike by bike for each shock, then month by month with
    // the bikes in KEYS order inside each month, then analyst by analyst the same way, exactly as they did when the two bikes were written out by hand.
    // The two bikes draw from the main stream exactly as before. A product with its own stream (the Crossover) draws from a stream of its own, per year, AFTER those draws are made, so that switching it on never changes the
    // Commuter's or the Trail's world.
    const mk=KEYS.filter(k=>!PROD[k].own),ok=KEYS.filter(k=>PROD[k].own),per=f=>Object.fromEntries(mk.map(k=>[k,f()]));
    const w={eps:per(()=>g()),common:per(()=>g()),sig:per(()=>g()),eta:per(()=>[]),an:per(()=>[]),ev:null};
    for(let t=0;t<12;t++)mk.forEach(k=>w.eta[k].push(g()));
    for(let i=0;i<6;i++)mk.forEach(k=>w.an[k].push(g()));
    ok.forEach(k=>{const r2=mulberry(hashStr(seed+"|"+k+"|"+y)),g2=()=>normal(r2);w.eps[k]=g2();w.common[k]=g2();w.sig[k]=g2();w.eta[k]=[];w.an[k]=[];for(let t=0;t<12;t++)w.eta[k].push(g2());for(let i=0;i<6;i++)w.an[k].push(g2());});
    // Events (year 2 onward, 55% chance): a decides whether one happens, b its type, c its start month (May or June).
    const a=r(),b=r(),c=r();
    if(events&&y>=1&&a<0.55)w.ev={type:["viral","discount","strike"][Math.floor(b*3)],t0:4+Math.floor(c*2)};
    years.push(w);
  }
  // Market themes: year 1 is always the steady market; years 2-4 get three different themes from the other seven (Fisher-Yates shuffle).
  const rt=mulberry(hashStr(seed+"|themes")),pool=[1,2,3,4,5,6,7];
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(rt()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  // Analyst personalities last all four years: b = habitual bias (up to ±12%, re-centred so the group averages zero), nm = noise multiplier (0.7 to 1.4).
  const ra=mulberry(hashStr(seed+"|analysts")),traits=[];let sb=0;
  for(let i=0;i<6;i++){const b=(ra()-0.5)*0.24,nm=0.7+0.7*ra();traits.push({b,nm});sb+=b;}
  traits.forEach(t=>{t.b-=sb/6;});
  return {seed,events,bias,years,themes:[0,pool[0],pool[1],pool[2]],traits};
}
