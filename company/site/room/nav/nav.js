/* The way round the room on a phone: three things on a rule. The room's own door, table and bookshelf, printed small along the foot.
   The one you are at is ornate, the one you are heading to turns on the way, every in-between a drawing (stamps.webp, made by w/stamps.py).
   Touch one to go there. Run a thumb along the rule and the room follows. It takes the place of the two corner words.
   room.js adds window.NAVUP to the room it leaves at the foot, and says 'room:layout' when it has laid itself out.
   ?nav=off   no rule, the room is only swiped */
(()=>{"use strict";
if(/[?&]nav=off\b/.test(location.search))return;
const root=document.documentElement,$=s=>document.querySelector(s),slide=$('#slide'),world=$('#world'),NAMES=['The door','The table','The shelves'];
const RM=matchMedia('(prefers-reduced-motion:reduce)'),still=()=>RM.matches,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,io5=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)};
root.classList.add('nx');window.NAVUP=33;                                              // the rule stands 20px taller than the corner words did
const el=(t,p)=>{const e=document.createElement(t);if(t==='button')e.type='button';p.append(e);return e};
let R=null;
const stops=()=>R.stops,phone=()=>R&&R.fr==='phone',open=()=>!!$('dialog[open]');
const pos=()=>{const s=stops();let x=slide.scrollLeft;for(const q of s)if(Math.abs(x-q)<1)x=q;/* Safari keeps whole pixels only */return clamp(x<=s[1]?(x-s[0])/(s[1]-s[0]||1):1+(x-s[1])/(s[2]-s[1]||1),0,2)};
const left=p=>{const s=stops();p=clamp(p,0,2);return p<=1?s[0]+(s[1]-s[0])*p:s[1]+(s[2]-s[1])*(p-1)};

/* ---- the slide: eased, about a second, a touch stops it where it is. The three resting places let go while it runs and take hold again after */
let run=0,loose=false,idle=0,touches=0;
const hold=()=>{slide.style.scrollSnapType='none'},put=x=>{slide.scrollLeft=x;const r=x-slide.scrollLeft;world.style.transform=Math.abs(r)<1?`translateX(${-r}px)`:''},/* the part of a pixel Safari drops, so the slow end of a slide does not step */
 rest=()=>{loose=false;world.style.transform='';clearInterval(idle);slide.style.scrollSnapType=''};
function pan(n,ms){cancelAnimationFrame(run);clearInterval(idle);if(still()){run=0;slide.scrollLeft=stops()[n];rest();return}
 hold();loose=true;const from=slide.scrollLeft,at0=[0,performance.now()];ms=ms||Math.max(420,Math.min(1250,560+Math.abs(stops()[n]-from)*1.35));
 const f=now=>{at0[0]+=clamp(now-at0[1],0,50);at0[1]=now;/* a phone that stumbles goes on from where it was, it never skips */const e=clamp(at0[0]/ms);hold();put(from+(stops()[n]-from)*io5(e));if(e<1)run=requestAnimationFrame(f);else{run=0;rest()}};run=requestAnimationFrame(f)}
const go=n=>{want=null;pan(clamp(Math.round(n),0,2));wake()};
/* stopped by a touch: when the finger has gone and the room has come to rest, it goes on to the nearest view */
function settle(){clearInterval(idle);let x=-1,k=0;idle=setInterval(()=>{if(touches||drag)return void(k=0);if(slide.scrollLeft!==x){x=slide.scrollLeft;k=0;return}if(++k>2){clearInterval(idle);if(loose&&!run)pan(Math.round(pos()))}},40)}
addEventListener('pointerdown',()=>{if(run){cancelAnimationFrame(run);run=0;world.style.transform='';settle()}},true);
for(const t of['touchstart','touchend','touchcancel'])addEventListener(t,e=>touches=e.touches.length,{capture:true,passive:true});
$('#keys').addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')&&loose){cancelAnimationFrame(run);run=0;rest()}});

/* ---- the three things. v runs 0 plain, .5 angular, 1 ornate, and follows the room */
const N=28,COLS=7,PX=3,CW=72,CH=80,FOOT=-3.1,RULE=79;                                    // how stamps.webp is laid out (w/stamps.py), and where the rule is
const nav=el('nav',$('#room'));nav.id='round';nav.setAttribute('aria-label','Round the room');
const cv=el('canvas',nav),cx=cv.getContext('2d');cv.setAttribute('aria-hidden','true');
const B=NAMES.map((t,i)=>{const b=el('button',nav);b.setAttribute('aria-label',t);b.style.left=i*33.333+'%';return b}),sheet=new Image;   // named for a screen reader, no words on the page
let W=0,D=1,v=null,press=-1,want=null,drag=false,raf=0,last=0;
sheet.onload=()=>wake();sheet.src='nav/stamps.webp';
const X=()=>[W/6+4,W/2,W*5/6-4];
function wake(){if(!raf&&phone()){last=0;raf=requestAnimationFrame(tick)}}
function tick(t){raf=0;if(!phone())return;const dt=last?Math.min(50,t-last)/1000:.016;last=t;let busy=false;
 if(want!=null){const x=slide.scrollLeft,g=left(want),n=still()||Math.abs(g-x)<.6?g:x+(g-x)*(1-Math.exp(-dt/.07));put(n);if(n!==g)busy=true}
 const p=pos(),n=Math.round(p),aim=i=>{let g=still()?+(i===n):clamp(1-Math.abs(p-i));return press===i&&!still()?Math.max(g,.5):g};
 if(!v)v=[0,1,2].map(aim);else for(let i=0;i<3;i++){const g=aim(i);if(v[i]!==g){v[i]=still()?g:g>v[i]?Math.min(g,v[i]+dt/1.05):Math.max(g,v[i]-dt/1.05);if(v[i]!==g)busy=true}}
 B.forEach((b,i)=>{if((b.getAttribute('aria-current')==='true')!==(i===n))i===n?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current')});
 const x=X(),m=x[0]+(x[2]-x[0])*p/2;cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,CH+4);cx.fillStyle='#2b2628';cx.fillRect(14,RULE,W-28,1);cx.fillRect(m-32,RULE-1,64,3);   // the rule, and the heavier length of it under where you are
 if(sheet.naturalWidth)for(let i=0;i<3;i++){const f=Math.round(v[i]*(N-1));cx.drawImage(sheet,f%COLS*CW*PX,(i*N/COLS+(f/COLS|0))*CH*PX,CW*PX,CH*PX,x[i]-CW/2,RULE-CH+FOOT-.6,CW,CH)}
 if(busy)raf=requestAnimationFrame(tick)}
let id=null,x0=0,eat=0;
nav.addEventListener('pointerdown',e=>{if(e.button||id!==null)return;id=e.pointerId;x0=e.clientX;drag=false;const b=e.target.closest('button');press=b?B.indexOf(b):-1;wake()});
nav.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;if(!drag&&Math.abs(e.clientX-x0)>8){drag=true;press=-1;loose=true;hold();clearInterval(idle);try{nav.setPointerCapture(id)}catch(_){}}
 if(drag){const q=X();want=clamp((e.clientX-q[0])/(q[2]-q[0])*2,0,2);wake()}});
const up=e=>{if(e.pointerId!==id)return;id=null;press=-1;if(drag){drag=false;eat=performance.now();go(want==null?pos():want)}wake()};
nav.addEventListener('pointerup',up);nav.addEventListener('pointercancel',up);
nav.addEventListener('click',e=>{if(e.detail&&performance.now()-eat<120)return;const b=e.target.closest('button');if(b)go(B.indexOf(b))});
nav.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d||!phone()||e.altKey||e.metaKey||e.ctrlKey)return;e.preventDefault();const n=clamp(Math.round(pos())+d,0,2);go(n);B[n].focus({preventScroll:true})});

addEventListener('room:layout',()=>{R=room.geo();if(!phone())return;W=R.W;D=Math.min(3,devicePixelRatio||1);cv.width=Math.round(W*D);cv.height=(CH+4)*D;cv.style.width=W+'px';cv.style.height=(CH+4)+'px';if(!run)v=null;wake()});
slide.addEventListener('scroll',wake,{passive:true});
window.roomnav={go,pos,pending:()=>!!(raf||run),state:()=>({pos:R&&phone()?pos():null,v:v&&v.slice(),moving:!!run,loose,want})};
})();
