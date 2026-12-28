/* The menu in the room. Touch the menu on the table and it comes up off the table and stands in front of you: one tall black sheet,
   the laid table at its head, five courses under it, the ornate table on the other side. Made for this page and nothing else:
   real type on a real element, turned with a transform. No frame, no other page, no WebGL, nothing to load but the two drawings.
   Turn it: drag or swipe it, touch it, the Turn over button, Enter, Space or an arrow. Put it back: Close, Esc, a touch on the room, the back button.
   room.js calls roomMenu.open(). */
(()=>{"use strict";
const COURSES=[['Bread','Warm sourdough, cultured butter, radishes and smoked cod\u2019s roe'],
 ['To start','Dressed Devon crab, blood orange, fennel and wild garlic oil'],
 ['The main','Slow roast shoulder of lamb, anchovy, purple sprouting broccoli, pink fir potatoes'],
 ['Something sweet','Forced Yorkshire rhubarb, custard tart, stem ginger cream'],
 ['Coffee','Filter coffee or fresh mint tea, salted chocolate truffles']];
const FOOT='Company dinner. London, March 2027. Madani and Thrtnmo.', BACK=['Company dinner','London, March 2027'];
const RATIO=297/140, MOST=528, UP=.56, DOWN=.4, FLIP=.62;          // the sheet is 140 by 297. Never wider than 528 on a screen. Seconds: up off the table, back down, one turn
const $=s=>document.querySelector(s), root=document.documentElement, RM=matchMedia('(prefers-reduced-motion:reduce)'), still=()=>RM.matches;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, io5=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)}, out=x=>1-Math.pow(1-clamp(x),4);
let d=null,mi,ms,fa,fb,mb,bt,bc, e=0,eto=0, a=0,fl=null, raf=0,last=0, G=null, drag=null, pushed=false, waiting=false, face=0;

/* the black of the sheet carries the same fine tooth as the room's paper, made here once */
function tooth(){const k=Math.min(2,Math.round(devicePixelRatio||1)),n=128*k,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);let s=11;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 for(let i=0;i<n*n;i++){const v=19+(r()+r()+r()-1.5)*9+(r()>.985?10:0);im.data[i*4]=v;im.data[i*4+1]=v-1;im.data[i*4+2]=v-1;im.data[i*4+3]=255}g.putImageData(im,0,0);
 try{return`url(${c.toDataURL('image/png')}) 0 0/128px 128px`}catch(_){return''}}
function build(){
 d=document.createElement('dialog');d.id='mn';d.setAttribute('aria-label','The menu');d.tabIndex=-1;
 d.innerHTML=`<div class="mi"><div class="ms"><div class="mf mfa"><img src="menu/plain.webp" alt="A round table laid with a candle, a jug, a glass, bread and a plate." draggable="false"><ol>${COURSES.map(c=>`<li><h3>${c[0]}</h3><p>${c[1]}</p></li>`).join('')}</ol><p class="ft">${FOOT}</p></div><div class="mf mfb" hidden><img src="menu/ornate.webp" alt="The same table, ornate." draggable="false"><p>${BACK.join('<br>')}</p></div></div><div class="mb"><button type="button" class="bx" aria-label="Turn the menu over">Turn over</button><button type="button" class="bx" aria-label="Close the menu">Close</button></div></div>`;
 document.body.append(d);mi=d.firstChild;ms=mi.firstChild;[fa,fb]=ms.children;mb=mi.lastChild;[bt,bc]=mb.children;const t=tooth();if(t)ms.style.background='#131212 '+t;
 bt.onclick=()=>turn(1);bc.onclick=shut;
 d.addEventListener('cancel',ev=>{ev.preventDefault();shut()});
 d.addEventListener('close',()=>{if(e||eto){e=eto=0;done(true)}});
 d.addEventListener('click',ev=>{if(ev.target===d||ev.target===mi)shut()});
 d.addEventListener('keydown',ev=>{if(ev.altKey||ev.metaKey||ev.ctrlKey)return;const k=ev.key;
  if(k==='ArrowRight'||k==='ArrowLeft'){ev.preventDefault();turn(k==='ArrowRight'?1:-1)}
  else if((k==='Enter'||k===' ')&&!ev.target.closest('button')){ev.preventDefault();turn(1)}
  else if(k==='Tab'){const f=[bt,bc],i=f.indexOf(document.activeElement);ev.preventDefault();f[(i+(ev.shiftKey?-1:1)+2)%2].focus()}});   /* two things to reach, and the way round them stays inside */
 /* in the hand: a drag turns it as far as the finger goes, and it settles on the nearer side. A touch that does not travel turns it over */
 ms.addEventListener('pointerdown',ev=>{if(ev.button||drag||e<1)return;drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,a:a,go:false,t:performance.now(),v:0,lx:ev.clientX,lt:performance.now()};try{ms.setPointerCapture(ev.pointerId)}catch(_){}});
 ms.addEventListener('pointermove',ev=>{if(!drag||ev.pointerId!==drag.id)return;const dx=ev.clientX-drag.x;if(!drag.go){if(Math.abs(dx)<7||Math.abs(ev.clientY-drag.y)>Math.abs(dx)*1.4&&d.classList.contains('long'))return;drag.go=true;fl=null;ms.classList.add('mv')}
  const now=performance.now();if(now>drag.lt){drag.v=(ev.clientX-drag.lx)/(now-drag.lt);drag.lx=ev.clientX;drag.lt=now}a=drag.a+dx/G.w*170;paint()});
 const up=ev=>{if(!drag||ev.pointerId!==drag.id)return;const g=drag;drag=null;if(ev.type==='pointercancel'){flipTo(Math.round(g.a/180)*180);return}
  if(!g.go){turn(1);return}const lean=clamp(g.v*.35,-.35,.35);flipTo(Math.round(a/180+lean)*180)};
 ms.addEventListener('pointerup',up);ms.addEventListener('pointercancel',up);ms.addEventListener('dragstart',ev=>ev.preventDefault());
 addEventListener('resize',()=>{if(d.open){place();paint()}});
 addEventListener('popstate',()=>{if(waiting){waiting=false;if(d.open&&eto)push();return}if(pushed){pushed=false;if(d.open)shut()}})}
const push=()=>{try{history.pushState({menu:1},'');pushed=true}catch(_){}};

/* where the sheet stands: as tall as the screen allows with the page's margins and the two buttons under it. On a phone it takes the whole width of the grid */
function place(){
 const W=innerWidth,H=innerHeight;d.classList.remove('long');ms.classList.remove('tight');const r=mi.getBoundingClientRect(),aw=r.width,ah=r.height-56;let w,h,long=false;
 if(ah<430){w=Math.min(aw,400);h=w*RATIO;long=true}                       /* a phone on its side: the sheet keeps a size you can read and the page behind it scrolls */
 else if(W<=600){w=aw;h=Math.min(ah,w*RATIO)}
 else{h=Math.min(ah,aw*RATIO,MOST*RATIO);w=h/RATIO}
 const x=Math.round((aw-w)/2),y=long?0:Math.round((ah-h)/2);d.classList.toggle('long',long);
 ms.style.left=x+'px';ms.style.top=y+'px';ms.style.width=w+'px';ms.style.height=h+'px';ms.style.setProperty('--u',w/100+'px');
 if(long){mb.style.cssText=`position:fixed;right:calc(var(--bm) + var(--sr));bottom:calc(var(--bm) + var(--sb));flex-direction:column;align-items:flex-end`}else mb.style.cssText=`left:${x}px;top:${y+h+12}px`;
 const im=fa.firstChild;if(im.getBoundingClientRect().height/(w/100)<30||fa.scrollHeight>fa.clientHeight+1)ms.classList.add('tight');
 /* the menu on the table, where it comes from and goes back to */
 let fx=0,fy=0,fs=.08;try{const t=room.target(room.by.menu),cx=t[0]-room.slide.scrollLeft+t[2]/2,cy=t[1]+t[3]/2;fx=cx-(r.left+x+w/2);fy=cy-(r.top+y+h/2-mi.scrollTop);fs=clamp(t[3]/h,.04,.3)}catch(_){}
 G={w,h,fx,fy,fs}}
function paint(){if(!G)return;const k=out(e),s=G.fs+(1-G.fs)*k,q=1-k;let g=((a%360)+360)%360;const back=g>90&&g<=270,ry=back?g-180:g>270?g-360:g,f=back?1:0;
 if(f!==face){face=f;fa.hidden=!!f;fb.hidden=!f}
 const flat=e>=1&&Math.abs(ry)<.01,P=G.h*3.4,near=(P-Math.abs(Math.sin(ry*Math.PI/180))*G.w/2)/P;   /* as it turns, the edge that swings toward you would grow past the sheet's own height: it stands back by just that much */
 ms.style.transform=flat?'none':`translate3d(${(G.fx*q).toFixed(2)}px,${(G.fy*q).toFixed(2)}px,0) perspective(${Math.round(P)}px) rotateX(${(q*54).toFixed(2)}deg) rotateZ(${(q*-7).toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(s*near).toFixed(4)})`;
 ms.style.opacity=clamp(e*5).toFixed(3);mb.style.opacity=clamp((e-.55)/.45).toFixed(3)}
function tick(now){raf=0;const dt=clamp((now-last)/1000,.001,.05);last=now;let busy=false;
 if(e!==eto){e=still()?eto:clamp(e+Math.sign(eto-e)*dt/(eto?UP:DOWN));if(e!==eto)busy=true;else if(!eto){paint();done();return}}
 if(fl&&!drag){fl.t=still()?1:clamp(fl.t+dt/fl.s);a=fl.from+(fl.to-fl.from)*io5(fl.t);if(fl.t>=1){a=((fl.to%360)+360)%360;fl=null}else busy=true}
 paint();if(busy||drag)raf=requestAnimationFrame(tick);else ms.classList.remove('mv')}
const wake=()=>{if(!raf){last=performance.now();ms.classList.add('mv');raf=requestAnimationFrame(tick)}};
function flipTo(to){const far=Math.abs(to-a);if(far<.01){a=to;paint();wake();return}fl={from:a,to,t:0,s:Math.max(.22,FLIP*Math.min(1,far/180))};wake()}
function turn(dir){if(!d||!d.open||!eto)return;const base=fl?fl.to:Math.round(a/180)*180;flipTo(base+180*dir)}

function open(){if(!d)build();if(d.open&&eto)return;const was=d.open;
 if(!was){a=0;fl=null;face=-1;drag=null;d.showModal();mi.scrollTop=0;if(root.classList.contains('tabbing'))bt.focus({preventScroll:true});else d.focus({preventScroll:true});if(!pushed&&!waiting)push()}
 root.classList.add('mopen');place();eto=1;if(still())e=1;paint();wake()}
function shut(){if(!d||!d.open||!eto)return;eto=0;drag=null;root.classList.remove('mopen');try{place()}catch(_){}wake()}   /* it goes down the way it came up, whichever side is showing */
function done(quiet){e=0;eto=0;fl=null;drag=null;root.classList.remove('mopen');ms.classList.remove('mv');if(d.open&&!quiet)d.close();
 if(pushed){pushed=false;waiting=true;try{history.back()}catch(_){waiting=false}setTimeout(()=>{waiting=false},400)}
 try{room.by.menu.btn.focus({preventScroll:true})}catch(_){}}   /* back to the menu on the table */
window.roomMenu={open,shut,turn,pose(E,A){cancelAnimationFrame(raf);raf=0;fl=null;e=E;a=A;paint()},state:()=>({open:!!(d&&d.open),e,to:eto,a,face,busy:!!raf,geo:G,tight:!!(ms&&ms.classList.contains('tight')),long:!!(d&&d.classList.contains('long'))})};
})();
