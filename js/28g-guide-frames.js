/* ==== The Guide in frames ====
 * The Guide is twelve blocks and about 15 screens long on a laptop (38 on a phone), so each block can sit under its own title and open on request, in its own iframe.
 * - A closed block costs nothing: its frame is created only when it is open and on screen (an IntersectionObserver), and the open blocks are remembered (vc_guideopen).
 * - The frame is a copy of this page, built at run time from the page's own source (srcdoc), so the file does not grow by a copy of the styles and scripts per block. It starts in "card mode":
 *   window.GF_CARD names the block, the game does not start, only that block is drawn, and the page's header and dialog are hidden. The calculators and sliders therefore run unchanged inside their frame.
 * - A frame must never write to the player's saved game or logs (it is a second copy of the game): storage writes do nothing in card mode (05-storage.js).
 * - The frame tells its parent how tall its block is (postMessage) and the parent sets the iframe to that height, so there is no scrolling box inside the page.
 * - "Show everything on one page" (vc_guideflat) restores the single long Guide: useful for find-in-page and printing, which do not reach into frames. Automated tests get the flat Guide
 *   unless they set window.GF_FRAMES, so the content tests keep reading the whole Guide; test_guideframes.py checks the framed version against it.
 * Settings from the accessibility dialog are read by each frame when it loads, so a change made while blocks are open shows in a block the next time it is opened. */
const GF_KEY="vc_guideflat",GF_OPEN="vc_guideopen";
const gfFlat=()=>!!(window.GF_FLAT||store.get(GF_KEY)||(navigator.webdriver&&!window.GF_FRAMES));
let GF_DOC=null;
function gfSource(){if(GF_DOC)return GF_DOC;const c=document.documentElement.cloneNode(true),v=c.querySelector("#view");if(v)v.innerHTML="";c.querySelectorAll("iframe").forEach(f=>f.remove());GF_DOC="<!doctype html>\n"+c.outerHTML;return GF_DOC;}
const gfDocFor=id=>gfSource().replace(/<head[^>]*>/,m=>m+"<script>window.GF_CARD="+JSON.stringify(id)+";<\/script>");
const GF_SHORT={"g-play":"How to play","g-theory":"Ideas","g-dir":"Director Track","g-score":"Scoring","g-help":"Help levels","g-tips":"First-game tips","g-real":"Real or game","g-batch":"Order size","g-supcalc":"Contracts","g-queue":"Port queue","g-gloss":"Glossary"};
function gfGuide(){
  const html=guideHTML(),flat=gfFlat(),d=document.createElement("div");d.innerHTML=html;
  const ids=[...d.querySelectorAll(".card.guide")].map(c=>c.id);
  const nav=`<nav class="jump gframe-nav" aria-label="Guide blocks"><button class="btn" data-go="story" type="button">The story</button>${ids.map(id=>`<button class="btn" data-to="${id}" type="button">${GF_SHORT[id]||id}</button>`).join("")}<span class="gf-sep"></span><button class="btn" id="gfMode" type="button">${flat?"One block at a time":"Everything on one page"}</button></nav>`;
  if(flat)return nav+html;
  const open=new Set(store.get(GF_OPEN)||["g-play"]);
  d.querySelectorAll(".card.guide").forEach(c=>{const h=c.querySelector("h2"),t=h?h.textContent:c.id,det=document.createElement("details");
    det.className="card gframe";det.id=c.id;det.dataset.card=c.id;if(open.has(c.id))det.open=true;det.innerHTML=`<summary><span class="gframe-t">${esc(t)}</span></summary><div class="gframe-host"></div>`;c.replaceWith(det);});
  return nav+d.innerHTML;
}
/** Keeps the sticky bars and the scroll offset for jumps in step: the tab bar is sticky on wide screens only, the block navigation always. */
function gfStick(){
  const r=document.documentElement,tabs=document.querySelector(".room>.tabs"),nav=document.querySelector("#tp-guide:not([hidden]) nav.gframe-nav");
  const th=tabs&&getComputedStyle(tabs).position==="sticky"?tabs.offsetHeight:0,nh=nav?nav.offsetHeight:0;
  r.style.setProperty("--gf-tabs",th+"px");r.style.setProperty("--gf-stick",(th+nh)+"px");
}
function gfLoad(det){
  if(!det||!det.open||det.querySelector("iframe"))return;
  const f=document.createElement("iframe");f.className="gframe-f";f.dataset.card=det.dataset.card;f.title=det.querySelector(".gframe-t").textContent;f.setAttribute("scrolling","no");f.style.height="160px";
  f.srcdoc=gfDocFor(det.dataset.card);det.querySelector(".gframe-host").appendChild(f);
}
const gfIO=typeof IntersectionObserver==="function"?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)gfLoad(e.target.closest("details.gframe"));}),{rootMargin:"300px"}):null;
function gfScan(){document.querySelectorAll("details.gframe:not([data-gf])").forEach(d=>{d.dataset.gf="1";const h=d.querySelector(".gframe-host");if(gfIO)gfIO.observe(h);else gfLoad(d);});}
/** Inside a frame: draw only the named block, wire its buttons, and report its height. */
function gfCardBoot(){
  const id=window.GF_CARD,d=document.createElement("div");d.innerHTML=guideHTML();const c=d.querySelector("#"+id);
  document.documentElement.classList.add("gf-card");
  const v=document.getElementById("view");v.innerHTML=`<div class="room gf-room">${c?c.outerHTML:""}</div>`;
  const on=(s,f)=>{const e=v.querySelector(s);if(e)e.addEventListener("click",f);},all=(s,o)=>v.querySelectorAll(s).forEach(x=>{x.open=o;});
  on("#expAll",()=>all("#g-theory details",true));on("#colAll",()=>all("#g-theory details",false));on("#chgOpen",()=>all("#g-changes details",true));on("#chgClose",()=>all("#g-changes details",false));
  const send=()=>{try{parent.postMessage({gfh:document.body.getBoundingClientRect().height,card:id},"*");}catch(e){}};
  if(typeof ResizeObserver==="function")new ResizeObserver(send).observe(document.body);window.addEventListener("load",send);send();
}
(function gfWire(){
  window.addEventListener("message",e=>{const m=e.data;if(!m||typeof m.gfh!=="number"||window.GF_CARD)return;document.querySelectorAll("iframe.gframe-f").forEach(f=>{if(f.contentWindow!==e.source)return;f.style.height=Math.max(40,Math.ceil(m.gfh))+"px";
    const p=window.GF_PEND;if(p&&Date.now()-p.t<3000){const d=document.getElementById(p.id);if(d)d.scrollIntoView({block:"start"});}});});   // a jump button scrolled to a block before the frames above it (and the block's own) had reached their height: keep it pinned for a moment as they report, until the reader scrolls or types
  ["wheel","touchstart","keydown","mousedown"].forEach(ev=>window.addEventListener(ev,()=>{window.GF_PEND=null;},{passive:true}));
  document.addEventListener("toggle",e=>{const d=e.target;if(window.GF_CARD||!d||!d.classList||!d.classList.contains("gframe"))return;const s=new Set(store.get(GF_OPEN)||["g-play"]);if(d.open)s.add(d.id);else s.delete(d.id);store.set(GF_OPEN,[...s]);if(d.open)gfLoad(d);},true);
  document.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest("#gfMode");if(!b||window.GF_CARD)return;store.set(GF_KEY,gfFlat()?0:1);rStart();selectTab("guide");});
  window.addEventListener("resize",()=>{if(!window.GF_CARD)gfStick();});
  const go=()=>{if(window.GF_CARD)return;let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;gfScan();gfStick();});}).observe(document.body,{childList:true,subtree:true});gfScan();gfStick();};
  if(document.body)go();else document.addEventListener("DOMContentLoaded",go);
})();
