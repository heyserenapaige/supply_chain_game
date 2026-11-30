/* ==== Collapsible boxes in the Production room ====
 * Every box in the Production room that has a heading (the market insights, the yearly planning, each bike's chart, the Crossover's panel, the supplier contracts, the Director levers, the Planner's boxes) gets a button on its
 * heading that folds it down to just the heading, and clicking the heading does the same. Boxes start open. Which are folded is remembered by heading, across rooms, years and visits (the browser's own storage, as the other
 * preferences are). A box that is already a <details> (Year in flow) is left alone. The buttons carry no text of their own (the arrow is drawn by the stylesheet and the words are in aria-label), so the text of a room is
 * the same as it was. Boxes are drawn again whenever the room is refreshed, so a watcher on the page puts the button back on whatever is new. Other rooms are not touched. */
const PFOLD={saved:null,queued:0};
function pfoldSaved(){if(!PFOLD.saved){try{PFOLD.saved=store.get("vc_pfold")||{};}catch(e){PFOLD.saved={};}}return PFOLD.saved;}
function pfoldApply(){
  if(!G||G.phase!=="production")return;
  document.querySelectorAll("#view .card").forEach(c=>{
    if(c.tagName==="DETAILS"||c.dataset.fold)return;const h=c.querySelector(":scope > h3");if(!h)return;
    const key=h.textContent.trim(),S=pfoldSaved(),b=document.createElement("button");c.dataset.fold="1";b.type="button";b.className="fold";h.classList.add("foldh");
    const set=f=>{c.classList.toggle("folded",f);b.setAttribute("aria-expanded",String(!f));b.setAttribute("aria-label",(f?"Show the box: ":"Hide the box: ")+key);};
    const toggle=()=>{const f=!c.classList.contains("folded");set(f);const s=pfoldSaved();if(f)s[key]=1;else delete s[key];try{store.set("vc_pfold",s);}catch(e){}};
    set(!!S[key]);
    b.addEventListener("click",e=>{e.stopPropagation();toggle();});
    h.addEventListener("click",e=>{if(e.target.closest("button,a,input,select,label"))return;toggle();});
    h.appendChild(b);
  });
}
new MutationObserver(()=>{if(PFOLD.queued)return;PFOLD.queued=requestAnimationFrame(()=>{PFOLD.queued=0;pfoldApply();});}).observe(document.getElementById("view"),{childList:true,subtree:true});
