/* Apply saved accessibility choices before the first paint so the page never flashes the wrong size or colours. Reads only. */
(function(){try{var s={};try{s=JSON.parse(localStorage.getItem("vc_a11y")||"{}")||{};}catch(e){}
var r=document.documentElement,mm=window.matchMedia?function(q){return window.matchMedia(q).matches;}:function(){return false;};
var th=s.theme||"auto",dark=th==="dark"||(th==="auto"&&mm("(prefers-color-scheme: dark)"));
r.dataset.scheme=dark?"dark":"light";r.dataset.size=s.size||"100";r.dataset.space=s.space||"std";r.dataset.font=s.font||"inter";
r.dataset.contrast=s.contrast||(mm("(prefers-contrast: more)")?"high":"std");r.dataset.motion=s.motion||"auto";r.dataset.target=s.target||"std";r.dataset.portraits=s.portraits||"on";
if(window.GF_A11Y){var g=window.GF_A11Y;for(var k in g)r.dataset[k]=g[k];}   /* a Guide frame may not be able to read the saved choices; the page that opened it hands them over */
}catch(e){}})();