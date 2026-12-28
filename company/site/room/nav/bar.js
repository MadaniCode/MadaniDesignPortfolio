/* The bar at the top of the room: the same one as on Home and About. Index opens the list of pages, the C goes home and turns ornate under a pointer,
   The list goes to the list. Read it as text is the last line of the Index, and the first thing a keyboard reaches. */
(()=>{"use strict";
const $=s=>document.querySelector(s),nav=$('#bar');if(!nav)return;
const RM=matchMedia('(prefers-reduced-motion:reduce)');
/* logo: plain C to ornate C, one whole frame at a time */
(()=>{const m=nav.querySelector('.mark'),c=nav.querySelector('.cm'),N=13;let f=0,to=0,raf=0,last=0;
 const draw=()=>{c.style.backgroundPosition=(-28*f)+'px 0'};
 const tick=t=>{const d=Math.min(40,t-last);last=t;let q=tick.q||0;q=to>q?Math.min(to,q+d*.0186):Math.max(to,q-d*.0186);tick.q=q;const u=q/13;f=Math.round(13*u*u*(3-2*u));draw();raf=q===to?0:requestAnimationFrame(tick)};
 const go=n=>{to=n;if(RM.matches){f=n;draw();return}if(!raf)raf=requestAnimationFrame(tick)};
 m.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')go(N)});m.addEventListener('pointerleave',()=>go(0));
 m.addEventListener('focus',()=>{if(m.matches(':focus-visible'))go(N)});m.addEventListener('blur',()=>go(0))})();
/* index */
const ib=$('#idxbtn'),ip=$('#idx');
function idx(o){ip.hidden=!o;ib.setAttribute('aria-expanded',o)}
ib.addEventListener('click',()=>idx(ip.hidden));
ip.addEventListener('click',e=>{const a=e.target.closest('a,button');if(!a)return;idx(false);if(a.matches('[aria-current]'))e.preventDefault();if(a.id==='astext')$('#more').click()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!ip.hidden){idx(false);ib.focus()}});
/* a touch outside the open list only shuts it. It does not turn what is under it */
document.addEventListener('click',e=>{if(!ip.hidden&&!e.target.closest('.nav')){idx(false);e.stopPropagation();e.preventDefault()}},true);
})();
