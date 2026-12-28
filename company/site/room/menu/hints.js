/* Hints: what in the room can be touched, and what touching it does. Three ways, ?hints=a|b|c (c if nothing is said, ?hints=off for none).
   a  a tag by the thing under the pointer, naming what a click does. On a phone the tag shows the first time a thing is touched, then goes.
   b  one suggestion at the foot ("Try the bell"), only for things not yet touched, four at most. Touch the suggestion and the thing's ink goes heavy for a moment.
   c  on a first visit every thing's ink goes heavy in turn, once, left to right, about two seconds. After that, a's tags.
   Nothing here turns anything: a hint only names or marks. room.js gives room.hint(id,on) (heavier ink) and says 'room:touch' when a thing is touched. */
(()=>{"use strict";
const Q=location.search, M=(/[?&]hints=(a|b|c|off)\b/.exec(Q)||[])[1]||'c';if(M==='off')return;
/* every label, in one place */
const ACT={door:'Turn the door',rail:'Turn the coats',clock:'Set the clock',plant:'Turn the plant',bookshelf:'Turn the shelves',sideboard:'Turn the sideboard',bell:'Ring the bell',vase:'Turn the vase',rug:'Turn the rug',
 chair_board:'Turn the chair',chair_ladder:'Turn the chair',chair_spindle:'Turn the chair',table:'Turn the table',stool:'Turn the stool',jug:'Turn the jug',candle:'Turn the candle',menu:'Open the menu',plate_a:'Turn the plate',loaf:'Turn the bread',glass_a:'Turn the glass',lamp:'Turn the lamp'};
const BACK='Turn it back', TRY='Try ';
const THE={bell:'the bell',menu:'the menu',clock:'the clock',lamp:'the lamp',candle:'the candle',door:'the door',jug:'the jug',bookshelf:'the shelves',chair_board:'a chair',plant:'the plant',vase:'the vase',rail:'the coats',loaf:'the bread',rug:'the rug',
 sideboard:'the sideboard',table:'the table',stool:'the stool',glass_a:'the glass',plate_a:'the plate',chair_ladder:'a chair',chair_spindle:'a chair'};   /* in the order they are suggested */
const $=s=>document.querySelector(s), root=document.documentElement, RM=matchMedia('(prefers-reduced-motion:reduce)'), still=()=>RM.matches, main=$('#room'), world=$('#world');
const mem={get(k){try{return localStorage.getItem(k)}catch(_){return null}},set(k){try{localStorage.setItem(k,'1')}catch(_){}}};
const touched=new Set;let R=null,lastPointer='mouse';
addEventListener('pointerdown',e=>{lastPointer=e.pointerType||'mouse'},true);
const box=p=>p[R.fr], on=p=>p.dir?p.dir>0:p.t>=1, rect=p=>{const t=room.target(p),x=t[0]-room.slide.scrollLeft;return{l:x,t:t[1],r:x+t[2],b:t[1]+t[3]}};
const seen=p=>{const r=rect(p),c=(r.l+r.r)/2;return c>8&&c<R.W-8};
const over=(a,b)=>Math.max(0,Math.min(a.r,b.r)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t));

/* ---------------------------------------------------------------- a: the tag */
let tag=null,cur=null,wait=0,gone=0,hot=null,used=null;
const label=p=>p.id==='menu'||p.id==='bell'?ACT[p.id]:on(p)?BACK:ACT[p.id]||'Turn it';
function put(p){tag.textContent=label(p);const w=tag.offsetWidth,h=tag.offsetHeight,r=rect(p),m=R.W<=900?14:20,g=8,nav=$('#bar').getBoundingClientRect(),cap=$('#cap').getBoundingClientRect(),sug=$('#sug.on'),
  top=Math.max(m,nav.bottom+g),foot=R.H-(R.fr==='phone'?88:m),others=room.P.filter(q=>q!==p&&box(q)).map(rect);
 /* beside it first, at its head; then above or below. Never on the thing, the bar, or off the page's margins; as little as it can on anything else */
 const C=[[r.r+g,r.t],[r.l-g-w,r.t],[r.r+g,r.b-h],[r.l-g-w,r.b-h],[r.l,r.t-g-h],[r.r-w,r.t-g-h],[r.l,r.b+g],[r.r-w,r.b+g]];let best=null,bs=1e12;
 C.forEach(([x,y],i)=>{if(i<4)y=Math.min(Math.max(y,top),foot-h);else x=Math.min(Math.max(x,m),R.W-m-w);const b={l:x,t:y,r:x+w,b:y+h};if(b.l<m-.5||b.r>R.W-m+.5||b.t<top-.5||b.b>foot+.5||over(b,r)>0)return;
  const navr={l:nav.left-g,t:nav.top,r:nav.right+g,b:nav.bottom+g};if(over(b,navr)>0)return;
  let s=i*60+others.reduce((n,o)=>n+over(b,o),0)+over(b,{l:cap.left,t:cap.top,r:cap.right,b:cap.bottom})*4;if(sug){const q=sug.getBoundingClientRect();s+=over(b,{l:q.left,t:q.top,r:q.right,b:q.bottom})*8}
  if(s<bs){bs=s;best=b}});
 if(!best){const x=Math.min(Math.max(r.l,m),R.W-m-w),y=Math.min(Math.max(r.t-g-h,top),foot-h);best={l:x,t:y}}
 tag.style.transform=`translate(${Math.round(best.l)}px,${Math.round(best.t)}px)`}
function show(p,ms){clearTimeout(wait);clearTimeout(gone);if(!p||!box(p)){cur=null;tag.classList.remove('on');return}cur=p;put(p);tag.classList.add('on');if(ms)gone=setTimeout(()=>show(null),ms)}
function tags(){tag=document.createElement('div');tag.className='tg';tag.setAttribute('aria-hidden','true');main.append(tag);
 world.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const h=room.hit(e.clientX+room.slide.scrollLeft,e.clientY);if(h===hot)return;hot=h;used=null;clearTimeout(wait);if(!h){show(null);return}if(cur)show(h);else wait=setTimeout(()=>show(h),140)});
 world.addEventListener('pointerleave',()=>{hot=used=null;clearTimeout(wait);show(null)});
 /* once it is clicked the tag steps back with the mark, and both come back when the pointer returns */
 world.addEventListener('click',e=>{if(e.detail&&hot){used=hot;clearTimeout(wait);show(null)}});
 world.addEventListener('focusin',e=>{const p=e.target.p;if(p&&e.target.matches(':focus-visible'))show(p);});world.addEventListener('focusout',()=>{if(!hot||used)show(null)});
 room.slide.addEventListener('scroll',()=>{if(cur)show(null)},{passive:true});
 addEventListener('room:touch',e=>{const p=room.by[e.detail];if(!p||lastPointer==='mouse'||p.id==='menu'||!e.fresh)return;show(p,still()?2200:1700)})}

/* ---------------------------------------------------------------- b: one suggestion at the foot */
function suggest(){const b=document.createElement('button');b.type='button';b.id='sug';b.className='bx';main.append(b);const said=new Set;let now=null,n=0,t=0,pt=0;
 const lift=()=>{b.style.bottom='';if(!now)return;const q=b.getBoundingClientRect();for(const x of[$('#say'),...$('#acts').children]){const r=x.getBoundingClientRect();if(r.width&&r.right>q.left-10&&r.bottom>q.top&&r.top<q.bottom){b.style.bottom=Math.round(R.H-$('#cap').getBoundingClientRect().top+8)+'px';break}}};
 const hide=()=>{b.classList.remove('on');b.tabIndex=-1;now=null};
 const next=()=>{clearTimeout(t);hide();if(n>=4)return;if(document.querySelector('dialog[open]')){t=setTimeout(next,3000);return}
  const id=Object.keys(THE).find(i=>room.by[i]&&box(room.by[i])&&!touched.has(i)&&!said.has(i)&&!on(room.by[i])&&seen(room.by[i]));if(!id)return;
  now=room.by[id];said.add(id);if(id.startsWith('chair'))['chair_board','chair_ladder','chair_spindle'].forEach(c=>said.add(c));n++;b.textContent=TRY+THE[id];b.tabIndex=0;b.classList.add('on');lift();t=setTimeout(next,11000)};
 b.onclick=()=>{if(!now)return;const id=now.id;clearTimeout(pt);room.hint(id,true);pt=setTimeout(()=>room.hint(id,false),still()?1400:900)};   /* it points. It does not do it for you */
 addEventListener('room:touch',e=>{requestAnimationFrame(lift);if(now&&(e.detail===now.id||e.detail.startsWith('chair')&&now.id.startsWith('chair'))){clearTimeout(t);clearTimeout(pt);room.hint(now.id,false);hide();t=setTimeout(next,5000)}});
 addEventListener('room:layout',()=>requestAnimationFrame(lift));room.slide.addEventListener('scroll',()=>{if(now&&!seen(now)){clearTimeout(t);n--;said.delete(now.id);t=setTimeout(next,1200);hide()}},{passive:true});
 t=setTimeout(next,3200)}

/* ---------------------------------------------------------------- c: once, on a first visit, the ink of each thing goes heavy in turn */
function sweep(){if(still()||touched.size||document.querySelector('dialog[open]'))return;const ps=room.P.filter(p=>box(p)&&seen(p)).sort((x,y)=>(rect(x).l+rect(x).r)-(rect(y).l+rect(y).r)),T=[],step=Math.min(130,1900/Math.max(1,ps.length));
 ps.forEach((p,i)=>{T.push(setTimeout(()=>room.hint(p.id,true),i*step),setTimeout(()=>room.hint(p.id,false),i*step+250))});mem.set('company-room-hint');
 addEventListener('room:touch',()=>{T.forEach(clearTimeout);ps.forEach(p=>room.hint(p.id,false))},{once:true})}

addEventListener('room:touch',e=>{e.fresh=!touched.has(e.detail);touched.add(e.detail)},true);
function start(){R=room.geo();addEventListener('room:layout',()=>{R=room.geo();if(tag)show(null)});
 if(M==='a'||M==='c')tags();if(M==='b')suggest();
 if(M==='c'&&(!mem.get('company-room-hint')||/[?&]sweep=1\b/.test(Q))&&!room.state().turned.length)setTimeout(sweep,1100)}
const go=()=>{if(root.dataset.ready)start();else setTimeout(go,120)};go();
window.roomHints={mode:M,labels:{ACT,BACK,TRY,THE},state:()=>({tag:tag&&tag.classList.contains('on')?tag.textContent:null,sug:($('#sug.on')||{}).textContent||null,touched:[...touched]})};
})();
