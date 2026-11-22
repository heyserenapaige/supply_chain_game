/* ===== People: the founders, the board and the analysts, drawn from a small parts library. Display only. =====
 * Nothing here reads or changes the game's state, numbers or random draws. This is a port of Gradient_Foundry_Portraits/make_portraits.py:
 * tests/test_people.py compares every drawing here with that generator, so the faces in the game and the standalone portrait files cannot drift apart.
 * The story never describes how anyone looks, so every look is invented, and it is drawn in two tones (ink and steel) so no skin tone is implied. */
const PEOPLE=[
 {"id": "rosa", "name": "Rosa Lindqvist", "role": "Co-founder · robotics engineer", "line": "\"If we can't measure it, we can't ship it.\"", "accent": "#12705A", "cloth": ["crew", "#2F4A55"], "face": "oval", "hair": ["ponytail", "#1B2A2E"], "brows": "straight", "mouth": "smile", "glasses": null, "facial": null, "head": "safety", "lines": false, "badge": "notebook", "tint": 0.14},
 {"id": "kenny", "name": "Kenny \"Dombo\" Dombrowski", "role": "Co-founder · fabricator and racer", "line": "\"We'll test it on Canton.\"", "accent": "#8F5A06", "cloth": ["apron", "#8A9799"], "face": "square", "hair": ["crop", "#4B5C61"], "brows": "thick", "mouth": "grin", "glasses": null, "facial": ["stubble", "#1B2A2E"], "head": "cap", "lines": true, "badge": "wheel", "smudge": true, "tint": 0.14},
 {"id": "mia", "name": "Mia Okafor", "role": "Board chair · overall profit", "line": "\"Show me what we made, and what we could have made.\"", "accent": "#2A6C9C", "cloth": ["blazer", "#27475E"], "face": "oval", "hair": ["natural", "#1B2A2E"], "streak": true, "brows": "arched", "mouth": "neutral", "glasses": null, "facial": null, "head": null, "lines": true, "badge": "bars", "earrings": true, "tint": 0.14},
 {"id": "dev", "name": "Dev Raman", "role": "Board · operations and service", "line": "\"A rider who cannot buy today buys somewhere else tomorrow.\"", "accent": "#12705A", "cloth": ["lanyard", "#3D6A63"], "face": "round", "hair": ["swept", "#1B2A2E"], "brows": "straight", "mouth": "smile", "glasses": null, "facial": ["beard", "#1B2A2E"], "head": null, "lines": false, "badge": "box", "tint": 0.14},
 {"id": "lena", "name": "Lena Fischer", "role": "Board · finance and inventory", "line": "\"Inventory is a loan we make to ourselves.\"", "accent": "#8F5A06", "cloth": ["collar", "#6B5B3A"], "face": "long", "hair": ["bob", "#4B5C61"], "brows": "arched", "mouth": "neutral", "glasses": "rect", "facial": null, "head": null, "lines": false, "badge": "coins", "tint": 0.14},
 {"id": "tomas", "name": "Tomas Brandt", "role": "Board · strategy and forecasting", "line": "\"The number is not the point. Being right about it is.\"", "accent": "#5E5BA8", "cloth": ["crew", "#4A4880"], "face": "square", "hair": ["balding", "#B9C3C6"], "brows": "thick", "mouth": "smirk", "glasses": "round", "facial": ["goatee", "#B9C3C6"], "head": null, "lines": true, "badge": "chart", "tint": 0.14},
 {"id": "aisha", "name": "Aisha Khan", "role": "Board · risk and cost control", "line": "\"Cheap is fine until it is late.\"", "accent": "#B0432C", "cloth": ["blazer", "#7A3A2E"], "face": "oval", "hair": ["long", "#1B2A2E"], "brows": "arched", "mouth": "smile", "glasses": null, "facial": null, "head": null, "lines": false, "badge": "shield", "pin": true, "tint": 0.14},
 {"id": "priya", "name": "Priya", "role": "Analyst", "line": "", "accent": "#8A9799", "cloth": ["crew", "#5A6C70"], "face": "oval", "hair": ["swept", "#1B2A2E"], "brows": "straight", "mouth": "smile", "glasses": "rect", "facial": null, "head": null, "lines": false, "badge": null, "tint": 0.16},
 {"id": "marcus", "name": "Marcus", "role": "Analyst", "line": "", "accent": "#8A9799", "cloth": ["collar", "#4F6168"], "face": "square", "hair": ["bald", "#1B2A2E"], "brows": "thick", "mouth": "smile", "glasses": null, "facial": ["beard", "#1B2A2E"], "head": null, "lines": false, "badge": null, "tint": 0.16},
 {"id": "elena", "name": "Elena", "role": "Analyst", "line": "", "accent": "#8A9799", "cloth": ["crew", "#6C7F85"], "face": "round", "hair": ["bun", "#4B5C61"], "brows": "arched", "mouth": "smile", "glasses": null, "facial": null, "head": null, "lines": false, "badge": null, "tint": 0.16},
 {"id": "kwame", "name": "Kwame", "role": "Analyst", "line": "", "accent": "#8A9799", "cloth": ["collar", "#3F5158"], "face": "oval", "hair": ["crop", "#1B2A2E"], "brows": "straight", "mouth": "grin", "glasses": "round", "facial": null, "head": null, "lines": false, "badge": null, "tint": 0.16},
 {"id": "sofia", "name": "Sofia", "role": "Analyst", "line": "", "accent": "#8A9799", "cloth": ["crew", "#5E7077"], "face": "long", "hair": ["curly", "#1B2A2E"], "brows": "arched", "mouth": "smirk", "glasses": null, "facial": null, "head": null, "lines": false, "badge": null, "tint": 0.16},
 {"id": "jun", "name": "Jun", "role": "Analyst", "line": "", "accent": "#8A9799", "cloth": ["crew", "#4A5D63"], "face": "round", "hair": ["fringe", "#1B2A2E"], "brows": "straight", "mouth": "neutral", "glasses": "round", "facial": null, "head": null, "lines": false, "badge": null, "tint": 0.16}
];
const PP_INK="#1B2A2E",PP_STEEL="#8A9799",PP_SKIN="#E3E9EB",PP_SHADE="#C9D3D6",PP_SILVER="#B9C3C6",PP_DARK="#4B5C61";
function ppDarker(h,f){f=f==null?0.78:f;h=h.replace("#","");return "#"+[0,2,4].map(i=>Math.floor(parseInt(h.slice(i,i+2),16)*f).toString(16).toUpperCase().padStart(2,"0")).join("");}
const PP_FACE={oval:'<ellipse cx="200" cy="190" rx="74" ry="92"/>',round:'<ellipse cx="200" cy="192" rx="82" ry="86"/>',long:'<ellipse cx="200" cy="192" rx="68" ry="100"/>',
 square:'<path d="M126 150 Q126 100 200 100 Q274 100 274 150 L274 226 Q274 296 200 298 Q126 296 126 226 Z"/>'};
/** Hair as [behind the head, in front of it]. */
function ppHair(s,c){const f=d=>`<path d="${d}" fill="${c}"/>`;let b="",fr="";
 if(s==="crop")fr=f("M128 168 C126 112 160 92 200 92 C240 92 274 112 272 168 C262 142 240 128 200 128 C160 128 138 142 128 168 Z");
 else if(s==="swept")fr=f("M126 174 C118 108 160 84 208 88 C254 92 284 122 274 174 C268 152 252 136 224 130 C198 142 156 140 126 174 Z");
 else if(s==="fringe"){b=f("M120 190 C112 110 150 84 200 84 C250 84 288 110 280 190 Q284 226 262 232 L138 232 Q116 226 120 190 Z");fr=f("M124 156 C130 108 270 108 276 156 C262 144 236 134 200 138 C164 134 138 144 124 156 Z");}
 else if(s==="bob"){b=f("M116 190 C108 108 150 82 200 82 C250 82 292 108 284 190 L290 276 Q250 288 244 252 L156 252 Q150 288 110 276 Z");fr=f("M128 154 C150 120 250 120 272 154 C250 142 222 136 200 138 C178 136 150 142 128 154 Z");}
 else if(s==="long"){b=f("M112 190 C104 98 150 80 200 80 C250 80 296 98 288 190 L304 340 Q250 362 238 304 L162 304 Q150 362 96 340 Z");fr=f("M126 170 C130 112 170 98 212 100 C252 104 276 128 274 170 C248 142 208 134 170 142 C150 148 134 158 126 170 Z");}
 else if(s==="ponytail"){b=f("M258 128 C328 112 350 196 326 276 C318 298 302 290 306 266 C312 214 296 170 262 156 Z");fr=f("M126 172 C120 110 160 88 204 90 C252 92 282 120 274 172 C262 148 240 132 204 130 C166 130 140 148 126 172 Z");}
 else if(s==="bun"){b=f("M172 86 a28 28 0 1 1 56 0 a28 28 0 1 1 -56 0 Z");fr=f("M128 170 C126 112 160 92 200 92 C240 92 274 112 272 170 C262 142 240 128 200 128 C160 128 138 142 128 170 Z");}
 else if(s==="curly")fr=[[136,160,26],[152,122,30],[188,104,34],[226,108,32],[256,128,30],[268,166,26],[124,190,16],[276,190,16],[200,128,22]].map(a=>`<circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" fill="${c}"/>`).join("");
 else if(s==="natural"){b=`<circle cx="200" cy="152" r="104" fill="${c}"/>`;fr=f("M138 146 Q200 92 262 146 Q200 112 138 146 Z");}
 else if(s==="balding")b=f("M126 176 C120 150 124 130 136 118 L142 172 Z")+f("M274 176 C280 150 276 130 264 118 L258 172 Z");
 return [b,fr];}
function ppBrows(k,c){const w={straight:6,arched:6,thick:10,concerned:7,raised:6}[k];let d;
 if(k==="concerned")d="M146 174 L190 160 M210 160 L254 174";else if(k==="raised")d="M146 164 Q168 150 192 160 M208 160 Q232 150 254 164";
 else if(k==="arched")d="M146 172 Q168 154 192 166 M208 166 Q232 154 254 172";else if(k==="thick")d="M146 168 L192 164 M208 164 L254 168";else d="M146 168 L192 165 M208 165 L254 168";
 return `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;}
function ppMouth(k,col){col=col||PP_INK;
 if(k==="smile")return `<path d="M176 246 Q200 268 224 246" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
 if(k==="grin")return `<path d="M168 242 Q200 284 232 242 Z" fill="${PP_INK}"/><path d="M176 243 Q200 262 224 243 Z" fill="#fff"/>`;
 if(k==="frown")return `<path d="M176 258 Q200 240 224 258" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
 if(k==="smirk")return `<path d="M178 252 Q206 258 228 242" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
 return `<path d="M182 252 L218 252" stroke="${col}" stroke-width="5" stroke-linecap="round" fill="none"/>`;}
/** Facial hair as [drawing, the colour to draw the mouth in]. */
function ppFacial(k,c){
 if(k==="stubble")return [`<path d="M128 222 Q130 292 200 298 Q270 292 272 222 Q244 266 200 266 Q156 266 128 222 Z" fill="${c}" opacity=".24"/>`,PP_INK];
 if(k==="beard")return [`<path d="M126 206 Q122 306 200 312 Q278 306 274 206 Q252 268 200 272 Q148 268 126 206 Z" fill="${c}"/><path d="M168 232 Q184 222 200 230 Q216 222 232 232 Q216 240 200 236 Q184 240 168 232 Z" fill="${c}"/>`,PP_INK];
 if(k==="goatee")return [`<path d="M180 262 Q200 258 220 262 Q216 292 200 296 Q184 292 180 262 Z" fill="${c}"/><path d="M170 232 Q186 222 200 230 Q214 222 230 232 Q214 240 200 236 Q186 240 170 232 Z" fill="${c}"/>`,PP_INK];
 return ["",PP_INK];}
function ppGlasses(k){if(!k)return "";
 if(k==="round")return `<g fill="#fff" fill-opacity=".18" stroke="${PP_INK}" stroke-width="5"><circle cx="168" cy="190" r="27"/><circle cx="232" cy="190" r="27"/></g><path d="M195 187 Q200 181 205 187 M141 188 L126 184 M259 188 L274 184" stroke="${PP_INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
 return `<g fill="#fff" fill-opacity=".18" stroke="${PP_INK}" stroke-width="5"><rect x="139" y="172" width="54" height="40" rx="11"/><rect x="207" y="172" width="54" height="40" rx="11"/></g><path d="M193 188 Q200 183 207 188 M139 186 L126 183 M261 186 L274 183" stroke="${PP_INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`;}
function ppClothing(k,c,accent,pin){const c2=ppDarker(c),torso=`<path d="M24 500 C24 410 80 352 156 334 Q200 352 244 334 C320 352 376 410 376 500 Z" fill="${c}"/>`;let n="";
 if(k==="crew")n=`<path d="M166 334 Q200 366 234 334 Q200 346 166 334 Z" fill="${PP_SHADE}"/><path d="M166 334 Q200 368 234 334" stroke="${c2}" stroke-width="7" fill="none"/>`;
 else if(k==="collar")n=`<path d="M168 334 L200 392 L232 334 Z" fill="${PP_SHADE}"/><path d="M162 330 L198 350 L176 384 Z M238 330 L202 350 L224 384 Z" fill="#F2F5F6" stroke="${c2}" stroke-width="3"/>`;
 else if(k==="blazer")n=`<path d="M170 334 L200 410 L230 334 Z" fill="#F2F5F6"/><path d="M168 334 L200 410 L156 440 L128 372 Z" fill="${c2}"/><path d="M232 334 L200 410 L244 440 L272 372 Z" fill="${c2}"/><path d="M168 334 L200 392 L232 334 Z" fill="${PP_SHADE}" opacity=".0"/>`+(pin?`<g transform="translate(250 392)"><path d="M0 -12 L11 -8 L11 4 Q0 14 -11 4 L-11 -8 Z" fill="${accent}" stroke="#fff" stroke-width="2"/></g>`:"");
 else if(k==="apron")n=`<path d="M166 334 Q200 368 234 334 Q200 346 166 334 Z" fill="${PP_SHADE}"/><path d="M158 336 L146 500 L254 500 L242 336 Q200 358 158 336 Z" fill="${PP_INK}"/><path d="M158 336 L112 372 M242 336 L288 372" stroke="${PP_INK}" stroke-width="12" stroke-linecap="round"/><rect x="176" y="430" width="48" height="30" rx="4" fill="none" stroke="${PP_STEEL}" stroke-width="4"/>`;
 else if(k==="lanyard")n=`<path d="M168 334 L200 392 L232 334 Z" fill="${PP_SHADE}"/><path d="M162 330 L198 350 L176 384 Z M238 330 L202 350 L224 384 Z" fill="#F2F5F6" stroke="${c2}" stroke-width="3"/><path d="M178 336 L196 440 M222 336 L204 440" stroke="${PP_INK}" stroke-width="6"/><rect x="178" y="436" width="44" height="58" rx="7" fill="#fff" stroke="${PP_INK}" stroke-width="4"/><rect x="188" y="446" width="24" height="24" rx="4" fill="${accent}"/><path d="M186 482 L214 482" stroke="${PP_STEEL}" stroke-width="5"/>`;
 return torso+n;}
function ppHeadwear(k){
 if(k==="cap")return `<path d="M122 160 C122 96 278 96 278 160 Z" fill="${PP_INK}"/><path d="M116 164 Q200 142 284 164 Q296 174 282 180 Q200 158 118 180 Q104 174 116 164 Z" fill="${ppDarker(PP_INK,0.9)}" stroke="${PP_STEEL}" stroke-width="3"/><path d="M122 158 Q200 140 278 158" stroke="${PP_STEEL}" stroke-width="6" fill="none"/><circle cx="200" cy="98" r="7" fill="${PP_STEEL}"/>`;
 if(k==="safety")return `<path d="M130 132 C150 112 250 112 270 132" stroke="${PP_INK}" stroke-width="9" fill="none" stroke-linecap="round"/><g fill="#CFE3EA" stroke="${PP_INK}" stroke-width="5"><rect x="146" y="104" width="52" height="32" rx="12"/><rect x="202" y="104" width="52" height="32" rx="12"/></g>`;
 return "";}
/** The round badge that says what the person's job is: a white drawing on their colour. */
function ppBadge(k,accent){if(!k)return "";
 const ic={notebook:'<rect x="-24" y="-28" width="48" height="56" rx="6"/><path d="M-14 14 Q-8 -14 2 2 T18 -14"/><path d="M-14 22 L14 22" opacity=".6"/>',
  wheel:'<circle r="26"/><circle r="5" fill="#fff"/><path d="M0 -26 V26 M-26 0 H26 M-18 -18 L18 18 M-18 18 L18 -18" stroke-width="3"/>',
  bars:'<rect x="-26" y="-4" width="18" height="30" fill="#fff"/><rect x="2" y="-28" width="22" height="54" stroke-dasharray="7 6"/><path d="M-30 30 H30"/>',
  box:'<path d="M0 -28 L26 -14 V14 L0 28 L-26 14 V-14 Z"/><path d="M-26 -14 L0 0 L26 -14 M0 0 V28"/>',
  coins:'<ellipse cx="0" cy="-14" rx="24" ry="9"/><path d="M-24 -14 V0 Q0 14 24 0 V-14"/><path d="M-24 0 V14 Q0 28 24 14 V0"/>',
  chart:'<path d="M-28 22 L-10 -2 L4 10 L26 -22"/><circle cx="26" cy="-22" r="4" fill="#fff"/><path d="M-28 28 H28" opacity=".6"/>',
  shield:'<path d="M0 -28 L24 -18 V4 Q24 22 0 30 Q-24 22 -24 4 V-18 Z"/><path d="M0 -12 V6" stroke-width="6"/><circle cy="16" r="2.5" fill="#fff"/>'}[k];
 return `<g transform="translate(330 438)"><circle r="50" fill="${accent}" stroke="#fff" stroke-width="5"/><g stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">`+ic+"</g></g>";}
/** Everything inside the portrait's svg element. mood is "smile", "neutral" or "concern" (or nothing for the person's own look); crop gives head and shoulders without the job badge. */
function ppBody(p0,mood,crop){const p=Object.assign({},p0);
 if(mood==="smile")p.mouth="smile";else if(mood==="neutral")p.mouth="neutral";else if(mood==="concern"){p.mouth="frown";p.brows="concerned";}
 const ac=p.accent,hc=p.hair[1],hh=ppHair(p.hair[0],hc),hb=hh[0],hf=hh[1],ff=p.facial?ppFacial(p.facial[0],p.facial[1]):["",PP_INK],fb=ff[0],mcol=ff[1],cl=p.cloth;
 let s=`<rect width="400" height="500" rx="26" fill="${ac}" fill-opacity="${p.tint}"/><circle cx="200" cy="215" r="150" fill="${ac}" fill-opacity=".14"/>`;
 s+=hb+ppClothing(cl[0],cl[1],ac,!!p.pin);
 s+=`<path d="M172 262 L172 336 Q200 358 228 336 L228 262 Z" fill="${PP_SHADE}"/><path d="M172 286 Q200 312 228 286 L228 308 Q200 330 172 308 Z" fill="#B7C3C7" opacity=".7"/>`;
 s+=`<ellipse cx="124" cy="202" rx="12" ry="19" fill="${PP_SKIN}" stroke="${PP_INK}" stroke-width="3"/><ellipse cx="276" cy="202" rx="12" ry="19" fill="${PP_SKIN}" stroke="${PP_INK}" stroke-width="3"/>`;
 if(p.earrings)s+=`<circle cx="122" cy="226" r="6" fill="${ac}"/><circle cx="278" cy="226" r="6" fill="${ac}"/>`;
 s+=`<g fill="${PP_SKIN}" stroke="${PP_INK}" stroke-width="4">${PP_FACE[p.face]}</g>`;
 if(p.smudge)s+=`<path d="M232 226 L252 218 L254 228 L234 236 Z" fill="${PP_DARK}" opacity=".5"/>`;
 s+=fb;
 s+=`<g fill="${PP_INK}"><ellipse cx="168" cy="190" rx="6.5" ry="8"/><ellipse cx="232" cy="190" rx="6.5" ry="8"/></g>`;
 s+=`<g transform="translate(0 ${p.glasses==="round"?-12:p.glasses?-7:0})">`+ppBrows(p.brows,hc===PP_SILVER?PP_DARK:hc)+"</g>";
 s+=`<path d="M200 196 L195 226 Q201 232 210 227" stroke="${PP_INK}" stroke-opacity=".5" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
 if(p.facial&&p.facial[0]==="beard")s+=`<ellipse cx="200" cy="254" rx="31" ry="16" fill="${PP_SKIN}"/>`;
 s+=ppMouth(p.mouth,mcol);
 if(p.lines)s+=`<path d="M150 228 Q146 246 156 262 M250 228 Q254 246 244 262 M172 138 L228 138" stroke="${PP_INK}" stroke-opacity=".28" stroke-width="3" fill="none" stroke-linecap="round"/>`;
 s+=ppGlasses(p.glasses)+hf;
 if(p.streak)s+=`<path d="M150 112 Q200 84 252 112 Q214 100 150 112 Z" fill="${PP_SILVER}" opacity=".9"/><path d="M128 150 Q132 132 146 122" stroke="${PP_SILVER}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
 s+=ppHeadwear(p.head);
 if(!crop)s+=ppBadge(p.badge,ac);
 return s;}
const PP_CACHE={};
/** A portrait as an inline svg: decorative (hidden from screen readers), because the name and role are always written beside it. */
function portrait(id,o){o=o||{};const k=id+"|"+(o.mood||"")+"|"+(o.crop?1:0);if(PP_CACHE[k])return PP_CACHE[k];
 const p=PEOPLE.find(x=>x.id===id);if(!p)return "";
 return PP_CACHE[k]=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.crop?"50 40 300 300":"0 0 400 500"}" aria-hidden="true" focusable="false">`+ppBody(p,o.mood,o.crop)+"</svg>";}
const PEOPLE_BOARD=["mia","dev","lena","tomas","aisha"];
/** The id of the person with this name ("Mia Okafor" gives "mia"), or "". */
function peopleId(name){const n=String(name).trim().toLowerCase().split(/\s+/)[0];const p=PEOPLE.find(x=>x.id===n);return p?p.id:"";}
/** A face for a rating out of 5 stars: pleased at 4 or 5, neutral at 3, concerned at 1 or 2. */
function peopleMood(stars){const n=Math.round(stars);return n>=4?"smile":n===3?"neutral":"concern";}
/** A round face at px pixels (or, with no size given, at the size its stylesheet rule sets). Hidden by CSS when the "Show portraits" option is off. */
function peopleAvatar(id,mood,px){const g=portrait(id,{mood:mood,crop:true});return g?`<i class="pf"${px?` style="--pf:${px}px"`:""} aria-hidden="true">${g}</i>`:"";}
/** Kenny, the Coach: his face with his name under it, in front of a Coach box's words. Both are hidden by CSS when the "Show portraits" option is off. */
function peopleCoach(inner){return `<span class="pf-cf" aria-hidden="true">${peopleAvatar("kenny","smile")}<span class="pf-capt">Kenny</span></span><div class="pf-cb">${inner}</div>`;}
/** The name and short role under a face in the closing row of the Story tab. */
function peopleCaption(id){return {rosa:["Rosa Lindqvist","Co-founder, engineer; your Planner"],kenny:["Kenny Dombrowski","Co-founder, frame builder; your Coach"],mia:["Mia Okafor","Board chair"],dev:["Dev Raman","Operations"],lena:["Lena Fischer","Finance"],tomas:["Tomas Brandt","Strategy"],aisha:["Aisha Khan","Risk"]}[id]||["",""];}
/** The full portrait with its job badge, for the closing row of the Story tab. */
function peopleTile(id,mood){return `<span class="pf-tile" aria-hidden="true">${portrait(id,{mood:mood})}</span>`;}
