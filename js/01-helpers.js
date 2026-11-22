/* ===== helpers ===== */
/** querySelector shortcut, optionally scoped to a root element. */
const $=(s,r)=>(r||document).querySelector(s);
/** Clamp v into the range [a, b]. */
const cl=(v,a,b)=>Math.min(b,Math.max(a,v));
/** Escape text before putting it into innerHTML (&, <, double quote). Use for ANY player-typed text: world code, strategy note, saved history. */
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
/** Number with thousands separators and d fixed decimals, e.g. num(1234.5,1) -> "1,234.5". */
/** Number with thousands separators and d decimals. A value that rounds to zero never prints "-0" or "-0.0". */
const num=(v,d=0)=>{const s=v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});return /^-0(\.0*)?$/.test(s)?s.slice(1):s;};
/** Fraction -> percent text with d decimals. Uses a real minus sign and never prints "-0%". */
const pc=(v,d=0)=>{let s=(v*100).toFixed(d);s=parseFloat(s)===0?s.replace("-",""):s.replace("-","−");return s+"%";};
/** "a" or "an" for a percentage written as text: 8, 11 and 18 (eight, eleven, eighteen) take "an". Pass cap=true for a capital letter. */
const art=(s,cap)=>{const an=/^(8|11|18)/.test(String(s));return cap?(an?"An":"A"):(an?"an":"a");};
/** Format a Monte Carlo probability. N = number of draws; a zero count prints "<0.1%" (N=1000) or "<0.2%" (N=600) rather than a false 0%. Under 10% keeps one decimal. */
const riskPct=(v,N)=>v<=0?"<"+(Math.ceil(1000/N)/10)+"%":v<0.1?(v*100).toFixed(1)+"%":Math.round(v*100)+"%";
/** Format $ THOUSANDS as millions, e.g. 1500 -> "$1.50M"; negatives get a proper minus sign. */
const M$=k=>{const s=Math.abs(k/1000).toFixed(2);return (k<0&&parseFloat(s)!==0?"−$":"$")+s+"M";};        // input in $ thousands; an amount that rounds to $0.00M carries no minus sign
/** Same style for values already in $ MILLIONS (chart axes). */
const axM=(v,d=0)=>{const s=Math.abs(v).toFixed(d);return (v<0&&parseFloat(s)!==0?"−$":"$")+s+"M";};      // input in $ millions; same rule
/** Month names, index 0 = January. FULL has the long names. */
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const FULL=["January","February","March","April","May","June","July","August","September","October","November","December"];
/* ---------- tiny SVG chart engine ---------- */
/**
 * Picks "nice" axis tick values (1, 2, 5 times a power of ten) between lo and hi.
 * @param {number} lo,hi - axis range. @param {number} n - rough number of ticks wanted.
 * @returns {number[]} tick values.
 */
function niceTicks(lo,hi,n){
  const span=hi-lo; if(!(span>0)) return [lo];
  const raw=span/(n||5), mag=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/mag;
  const step=(f<1.5?1:f<3?2:f<7?5:10)*mag, t=[];
  for(let v=Math.ceil(lo/step-1e-9)*step; v<=hi+step*1e-6; v+=step) t.push(+v.toPrecision(12));
  return t;
}
/**
 * Draws an SVG chart into host (no external library). Supports line, area, vertical-line and dot series, a second y axis,
 * text labels, a legend and an optional hover tooltip.
 * @param {HTMLElement} host - container; its width sets the chart width.
 * @param {object} o - options: x [min,max], y [min,max], y2 [min,max] (optional right axis), h (height), noY (hide y axis),
 *   xLabel/yLabel/y2Label, xFmt/yFmt/y2Fmt (tick formatters), xTicks, series[], labels[], legend[], tip(x) (hover text), aria.
 *   Series: {type:"line"|"vline"|"area"|"dot", pts:[[x,y],...], color, w, dash, op, r, ax:"y2"}.
 * Chart text is escaped with esc(). NOTE: every chart reuses the element ids "xh" and "ov"; lookups are scoped to the chart's own svg, so it works,
 * but the ids are duplicated in the document.
 */
function plot(host,o){
  const W=Math.max(220,Math.floor(host.clientWidth||600)), H=o.h||300;
  const m={l:o.noY?14:(o.yFmtW||66), r:o.y2?60:18, t:14, b:o.xLabel?48:30};
  const iw=W-m.l-m.r, ih=H-m.t-m.b;
  const [x0,x1]=o.x,[y0,y1]=o.y,[z0,z1]=o.y2||[0,1];
  const X=v=>m.l+(v-x0)/(x1-x0)*iw, Y=v=>m.t+ih-(v-y0)/(y1-y0)*ih, Z=v=>m.t+ih-(v-z0)/(z1-z0)*ih;
  let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.aria||"chart")}">`;
  const yt=niceTicks(y0,y1,5), xt=o.xTicks||niceTicks(x0,x1,Math.max(3,Math.round(iw/110)));
  if(!o.noY) yt.forEach(v=>{ s+=`<line x1="${m.l}" x2="${m.l+iw}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--grid)"/><text x="${m.l-8}" y="${Y(v)+4}" text-anchor="end">${o.yFmt?o.yFmt(v):num(v)}</text>`; });
  xt.forEach(v=>{ s+=`<line x1="${X(v)}" x2="${X(v)}" y1="${m.t+ih}" y2="${m.t+ih+4}" style="stroke:var(--muted)"/><text x="${X(v)}" y="${m.t+ih+18}" text-anchor="middle">${o.xFmt?o.xFmt(v):num(v)}</text>`; });
  if(o.y2) niceTicks(z0,z1,5).forEach(v=>{ s+=`<text x="${m.l+iw+8}" y="${Z(v)+4}">${o.y2Fmt?o.y2Fmt(v):num(v)}</text>`; });
  s+=`<line x1="${m.l}" x2="${m.l+iw}" y1="${m.t+ih}" y2="${m.t+ih}" style="stroke:var(--muted)"/>`;
  if(y0<0&&y1>0) s+=`<line x1="${m.l}" x2="${m.l+iw}" y1="${Y(0)}" y2="${Y(0)}" style="stroke:var(--muted);stroke-dasharray:2 3"/>`;
  if(o.xLabel) s+=`<text x="${m.l+iw/2}" y="${H-6}" text-anchor="middle">${esc(o.xLabel)}</text>`;
  if(o.yLabel) s+=`<text transform="translate(14 ${m.t+ih/2}) rotate(-90)" text-anchor="middle">${esc(o.yLabel)}</text>`;
  if(o.y2Label) s+=`<text transform="translate(${W-8} ${m.t+ih/2}) rotate(90)" text-anchor="middle">${esc(o.y2Label)}</text>`;
  const clipId="clip"+Math.random().toString(36).slice(2,8);
  s+=`<defs><clipPath id="${clipId}"><rect x="${m.l}" y="${m.t-2}" width="${iw}" height="${ih+4}"/></clipPath></defs><g clip-path="url(#${clipId})">`;
  (o.series||[]).forEach(se=>{
    const fy=se.ax==="y2"?Z:Y, pts=se.pts.filter(p=>isFinite(p[0])&&isFinite(p[1]));
    if(!pts.length) return;
    const d=pts.map((p,i)=>(i?"L":"M")+X(p[0]).toFixed(1)+" "+fy(p[1]).toFixed(1)).join("");
    if(se.type==="area"){
      s+=`<path d="${d}L${X(pts[pts.length-1][0]).toFixed(1)} ${Y(y0)}L${X(pts[0][0]).toFixed(1)} ${Y(y0)}Z" style="fill:${se.color};fill-opacity:${se.op||.25};stroke:none"/>`;
      s+=`<path d="${d}" style="fill:none;stroke:${se.color};stroke-width:1.5"/>`;
    } else if(se.type==="line"||se.type==="vline"){
      s+=`<path d="${d}" style="fill:none;stroke:${se.color};stroke-width:${se.w||2.5};${se.dash?`stroke-dasharray:${se.dash};`:""}stroke-linejoin:round"/>`;
    } else if(se.type==="dot"){
      pts.forEach(p=>{ s+=`<circle cx="${X(p[0]).toFixed(1)}" cy="${fy(p[1]).toFixed(1)}" r="${se.r||6}" style="fill:${se.color};stroke:var(--surface);stroke-width:2"/>`; });
    }
  });
  s+="</g>";
  (o.labels||[]).forEach(l=>{ s+=`<text x="${X(l.x)+(l.dx||0)}" y="${Y(l.y)+(l.dy||0)}" text-anchor="${l.anchor||"middle"}" style="fill:${l.color||"var(--ink)"};font-weight:600">${esc(l.text)}</text>`; });
  s+=`<line id="xh" y1="${m.t}" y2="${m.t+ih}" style="stroke:var(--muted);stroke-dasharray:3 3;display:none"/>`;
  s+=`<rect id="ov" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="transparent"/></svg>`;
  let lg="";
  (o.legend||[]).forEach(it=>{ lg+= it.sw?`<span><i class="sw" style="background:${it.color};opacity:.55"></i>${esc(it.text)}</span>`
    :`<span><i style="border-color:${it.color};${it.dash?"border-top-style:dashed;":""}"></i>${esc(it.text)}</span>`; });
  host.innerHTML=s+(lg?`<div class="legend">${lg}</div>`:"")+`<div class="tt"></div>`;
  if(o.tip){
    const svg=$("svg",host), ov=$("#ov",svg), xh=$("#xh",svg), tt=$(".tt",host);
    const move=e=>{
      const r=svg.getBoundingClientRect(), px=(e.clientX-r.left)*(W/r.width);
      const dx=cl(x0+(px-m.l)/iw*(x1-x0),x0,x1), t=o.tip(dx);
      xh.setAttribute("x1",X(dx)); xh.setAttribute("x2",X(dx)); xh.style.display="block";
      tt.innerHTML=t; tt.style.display="block";
      // The tooltip sits INSIDE the chart: just below the top of the plot, beside the pointer line (to its right if it fits, otherwise to its left), never past the chart's edges.
      const sx=X(dx)*r.width/W, tw=tt.offsetWidth, th=tt.offsetHeight;
      tt.style.left=Math.max(4,(sx+10+tw<=r.width-4)?sx+10:sx-10-tw)+"px";
      tt.style.top=Math.max(4,Math.min(m.t*r.height/H+6,r.height-th-4))+"px";
    };
    ov.addEventListener("pointermove",move); ov.addEventListener("pointerdown",move);
    ov.addEventListener("pointerleave",()=>{xh.style.display="none";tt.style.display="none";});
  }
}



