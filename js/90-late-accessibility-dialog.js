/* ===== Accessibility options: display only. Nothing here reads or changes the game's state, numbers or random draws. ===== */
(function(){
"use strict";
var KEY="vc_a11y",root=document.documentElement,dlg=document.getElementById("a11y"),btn=document.getElementById("a11yBtn");
if(!dlg||!btn)return;
var mm=function(q){try{return window.matchMedia(q).matches;}catch(e){return false;}};
var DEF={size:"100",space:"std",font:"inter",contrast:"std",theme:"auto",motion:"auto",target:"std",portraits:"on"};
var S=Object.assign({},DEF),sv={};try{sv=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(e){}
Object.keys(DEF).forEach(function(k){if(sv&&typeof sv[k]==="string")S[k]=sv[k];});
if(!sv.contrast&&mm("(prefers-contrast: more)"))S.contrast="high";
function scheme(){return S.theme==="dark"||(S.theme==="auto"&&mm("(prefers-color-scheme: dark)"))?"dark":"light";}
function apply(){root.dataset.size=S.size;root.dataset.space=S.space;root.dataset.font=S.font;root.dataset.contrast=S.contrast;root.dataset.motion=S.motion;root.dataset.target=S.target;root.dataset.portraits=S.portraits;root.dataset.scheme=scheme();}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
var msg=document.getElementById("a11yMsg");
function sync(){["size","space","font","contrast","theme","motion","target","portraits"].forEach(function(k){var r=dlg.querySelector("input[name=a_"+k+"][value='"+S[k]+"']");if(r)r.checked=true;});}
function say(t){msg.textContent=t;}
dlg.addEventListener("change",function(e){var n=e.target.name||"";if(n.indexOf("a_")!==0)return;S[n.slice(2)]=e.target.value;apply();save();say("Saved on this device only.");});
document.getElementById("a11yReset").addEventListener("click",function(){S=Object.assign({},DEF);apply();save();sync();say("Back to standard. Saved on this device only.");});
function close(){if(dlg.open)dlg.close();}
document.getElementById("a11yDone").addEventListener("click",close);document.getElementById("a11yX").addEventListener("click",close);
dlg.addEventListener("click",function(e){if(e.target===dlg)close();});
dlg.addEventListener("keydown",function(e){if(e.key!=="Tab")return;var f=[].slice.call(dlg.querySelectorAll("button,input,[tabindex]")).filter(function(x){return !x.disabled&&x.getAttribute("tabindex")!=="-1"&&x.getClientRects().length;});if(!f.length)return;var first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
dlg.addEventListener("close",function(){btn.setAttribute("aria-expanded","false");btn.focus();});
btn.addEventListener("click",function(){sync();document.getElementById("a11yMo").textContent=mm("(prefers-reduced-motion: reduce)")?"Your device asks for reduced motion, so \"Match my device\" reduces it.":"";if(typeof dlg.showModal==="function")dlg.showModal();else dlg.setAttribute("open","");btn.setAttribute("aria-expanded","true");});
try{window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){if(S.theme==="auto")apply();});}catch(e){}
/* smooth scrolling is a motion the game asks for in code, so honour the choice there too */
var sv0=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(o){if(o&&typeof o==="object"&&(root.dataset.motion==="reduce"||(root.dataset.motion==="auto"&&mm("(prefers-reduced-motion: reduce)"))))o=Object.assign({},o,{behavior:"auto"});return sv0.call(this,o);};
apply();
})();
/* Wide tables scroll inside their own box instead of widening the page. Layout only: the tables themselves are not changed. */
(function(){var v=document.getElementById("view");if(!v||!window.MutationObserver)return;var busy=false;
function fit(w){var s=w.scrollWidth>w.clientWidth+1;if(s){w.tabIndex=0;w.setAttribute("role","region");w.setAttribute("aria-label",(w.classList.contains("plot")?"Chart":"Table")+": scrolls sideways");}else{w.removeAttribute("tabindex");w.removeAttribute("role");w.removeAttribute("aria-label");}}
function pass(){if(busy)return;busy=true;try{[].slice.call(v.querySelectorAll("table")).forEach(function(t){var p=t.parentElement;if(!p||!p.classList.contains("tblwrap")){var w=document.createElement("div");w.className="tblwrap";t.parentNode.insertBefore(w,t);w.appendChild(t);}});[].slice.call(v.querySelectorAll(".tblwrap,.plot")).forEach(fit);}finally{busy=false;}}
new MutationObserver(function(){pass();}).observe(v,{childList:true,subtree:true});window.addEventListener("resize",function(){[].slice.call(v.querySelectorAll(".tblwrap,.plot")).forEach(fit);});pass();
})();
