(()=>{"use strict";
/* The room. Every piece is a strip of distance fields (see bake.py); the browser walks along the strip and prints the outline
   at screen size. Nothing is printed unless something changes. Only the bell, the clock, the books and the menu do more than turn. */
const LIST='../home/#list', PUT='Put me on the list';
const SAY={door:['Leave your name and we will be in touch.',PUT],candle:['London, March 2027, one night.'],menu:['The menu for the night.'],
 chair_spindle:['Fifteen people, and most of them have never met.'],chair_board:['We want to sit you next to someone you would never have met.'],loaf:['The word company comes from sharing bread.'],
 jug:['Pour for someone else first.'],rail:['Fifteen pegs, and a coat goes up each time someone says yes.']};
const NAME={door:'Door',rail:'Coats',clock:'Clock',plant:'Plant',bookshelf:'Bookshelf',sideboard:'Sideboard',bell:'Bell',vase:'Vase',rug:'Rug',chair_board:'Chair with a cut back',chair_ladder:'Ladder back chair',table:'Table',chair_spindle:'Spindle back chair',stool:'Stool',jug:'Jug',candle:'Candle',menu:'Menu',plate_a:'Plate',loaf:'Bread',glass_a:'Glass',lamp:'Lamp'};
const END='Good company is hard to find, so we are laying a table for fifteen.', MENU={line:'The menu is still being written.',courses:['To start','The main course','Something sweet']};
const STOPS=[['left','The door'],['centre','The table'],['right','The shelves']];
const ENOUGH=.7, T_ON=1.55, T_OFF=1.15, T_NEAR=.45, T_FAR=.7, CLOCK=2.6;
const $=s=>document.querySelector(s), root=document.documentElement, slide=$('#slide'), world=$('#world'), cv=$('#cv'), near=$('#near'), stage=$('#stage'), nt=$('#nt');
const RM=matchMedia('(prefers-reduced-motion:reduce)');let still=RM.matches;RM.addEventListener&&RM.addEventListener('change',()=>still=RM.matches);
const coarse=matchMedia('(pointer:coarse)').matches;
const store={get(){try{return JSON.parse(localStorage.getItem('company-room')||'[]')}catch(e){return[]}},set(v){try{localStorage.setItem('company-room',JSON.stringify(v))}catch(e){}}};
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, io=x=>{x=clamp(x);return x*x*(3-2*x)}, io5=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)};
const ALL=ROOM.pieces.map((p,i)=>({...p,t:0,dir:0,h:0,ht:0,m:0,mt:0,seed:(i*37.7)%211})), P=ALL.filter(p=>!p.mute), by={};ALL.forEach(p=>by[p.id]=p);
const KEPT={};(window.KEPT||[]).forEach(e=>{if(by[e.id]){KEPT[e.id]=e.line;by[e.id].t=1}});store.get().forEach(i=>{if(by[i]&&i!=='menu')by[i].t=1});if(by.clock&&by.clock.t)by.clock.m=1;
const line=p=>KEPT[p.id]?[KEPT[p.id]]:SAY[p.id]||[];
/* plain to angular, a breath, angular to ornate. One calm move, no stops */
const kOf=t=>t<=0?0:t>=1?1:t<.4?.5*io(t/.4):t<.46?.5:.5+.5*((t-.46)/.54*.55+io((t-.46)/.54)*.45);
const K=p=>Math.max(kOf(p.t),p.h*.5);

/* ---------------------------------------------------------------- printing: one of these per canvas */
const VS=`attribute vec2 a;uniform vec4 Ti,A;uniform vec2 S,E,O;uniform float u;varying vec2 q,px;void main(){q=a;vec2 m=Ti.xy+a*Ti.zw;px=O+u*(vec2(A.x*m.x+A.z*m.y,A.y*m.x+A.w*m.y)+E);vec2 z=px/S*2.-1.;gl_Position=vec4(z.x,-z.y,0,1);}`;
const FS=`precision highp float;varying vec2 q,px;uniform sampler2D F,N;uniform vec4 B;uniform vec2 S,sw,org;uniform float k,zz,fs,K,gone,halo,mode,grow,seed,row;
const vec3 PA=vec3(247.,247.,246.)/255.,IK=vec3(43.,38.,40.)/255.;
vec4 nn(vec2 p,float s){vec2 u=p/s,i=floor(u),f=u-i;f=f*f*(3.-2.*f);return (texture2D(N,(i+f+.5)/256.)-.5)*12.4;}
float ssm(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
float tile(float i,vec2 u){return (texture2D(F,(vec2(mod(i,4.),floor(i/4.))+u)/vec2(4.,5.)).r*255.-127.5)*20./127.5;}
void main(){vec2 w=(px-org)/k;
 if(mode<.5){gl_FragColor=vec4(PA+nn(w,1.3).a*.0075,1.);return;}
 vec2 u=clamp(q,B.xy,1.-B.xy);if(row>0.)u.y=row;
 vec2 g=(q-.5)*sw;float pos=clamp(g.x+g.y+.5,0.,1.),a=ssm((min(K*2.,1.)*1.4-pos*.4)),p=K>.5?K:a*.5;
 float x=p<.5?p*8.:4.+(p-.5)*28.,i=min(floor(x),17.),f=x-i,d0=tile(i,u),d1=tile(i+1.,u),d=mix(d0,d1,f)*fs-grow*k,body=tile(19.,u)*fs;
 if(d>9.*k&&body>2.*k&&halo<.5)discard;
 vec4 fine=nn(w,1.15);float ne=nn(w+seed,5.*zz/k).r,nm=nn(w+seed*1.7,18.*zz/k).g,nl=nn(w+seed*3.,170.*zz/k).b,ng=fine.a;
 float dd=d-1.4*k+1.3*zz*ne+.6*zz*nm,v=clamp(.5-dd/(4.5*zz),-1.,1.5),thin=1.-ssm(-dd/(14.*zz));
 v-=1.15*clamp(nl-.2,0.,1.5)*(.45+thin)*step(dd,5.*zz)+.1*clamp(.6+.5*nl,0.,1.)*thin;v-=gone*(2.6+nm*.3);
 float al=ssm((v+.15*ng-.5)/.95+.5)*(.95+.02*ng),cover=max(smoothstep(.7*k,-.7*k,body-1.*k),halo*smoothstep(4.*k,2.6*k,d))*(1.-gone);
 vec3 gr=PA+ng*.0075;float A=max(cover,al);if(A<.004)discard;gl_FragColor=vec4(mix(gr,IK,al/max(A,.001)),A);}`;
const ID=[1,0,0,1,0,0], NOISE=(()=>{let s=7;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296||.5},g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(6.28318*r()),n=new Uint8Array(262144);for(let i=0;i<n.length;i++)n[i]=clamp(127.5+g()*31.9,0,255);return n})();
function Printer(cv){
 let gl=null,U={},texs=new Map,noise,W=0,H=0,D=1,g2=null,k=1,O=[0,0];
 function init(){gl=/[?&]nogl\b/.test(location.search)?null:cv.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});if(!gl){g2=cv.getContext('2d');return}
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);gl.useProgram(pr);U={};
  for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(pr,i).name;U[a]=gl.getUniformLocation(pr,a)}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);texs=new Map;
  gl.activeTexture(gl.TEXTURE1);noise=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,NOISE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(U.F,0);gl.uniform1i(U.N,1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 function tex(){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t}
 const bind=im=>{let t=texs.get(im);if(t)gl.bindTexture(gl.TEXTURE_2D,t);else{texs.set(im,t=tex());gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,im)}};
 try{init()}catch(e){console.warn(e.message);gl=null}
 if(!gl&&!g2){const n=cv.cloneNode();cv.replaceWith(n);cv=n;g2=cv.getContext('2d')}
 const me={get flat(){return !!g2},frames:0,
  size(w,h,cap){W=w;H=h;D=Math.min(devicePixelRatio||1,2,Math.sqrt(cap/(w*h)));cv.width=Math.round(w*D);cv.height=Math.round(h*D);cv.style.width=w+'px';cv.style.height=h+'px'},
  /* start a frame: only the rect that changed is printed again */
  begin(c,grain,org){k=D*grain;O=org;me.frames++;if(g2){g2.setTransform(D,0,0,D,0,0);g2.save();if(c){g2.beginPath();g2.rect(...c);g2.clip()}g2.fillStyle='#f7f7f6';g2.fillRect(0,0,W,H);return}
   gl.viewport(0,0,cv.width,cv.height);if(c){gl.enable(gl.SCISSOR_TEST);const x=Math.floor(c[0]*D),y=Math.floor((H-c[1]-c[3])*D);gl.scissor(x,y,Math.ceil(c[2]*D)+1,Math.ceil(c[3]*D)+1)}else gl.disable(gl.SCISSOR_TEST);
   gl.uniform2f(U.S,cv.width,cv.height);gl.uniform1f(U.k,k);gl.uniform2f(U.org,Math.round(org[0]*D),Math.round(org[1]*D));gl.uniform1f(U.row,0);gl.uniform1f(U.gone,0);
   gl.uniform4f(U.Ti,0,0,cv.width,cv.height);gl.uniform4f(U.A,1,0,0,1);gl.uniform2f(U.E,0,0);gl.uniform2f(U.O,0,0);gl.uniform1f(U.u,1);gl.uniform1f(U.mode,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.uniform1f(U.mode,1)},
  end(){if(g2)g2.restore()},
  /* one field f with image im: (x,y) is where mask px 0,0 lands, u css px per mask px */
  part(p,f,im,x,y,u,K,halo=1,mat=ID,cord=0){if(!im)return;
   if(g2){const s=im._s||(im._s=stills(im)),g=f.pad/f.sc,i=K<.25?0:K<.75?1:2;g2.save();g2.translate(x,y);g2.scale(u,u);g2.transform(...mat);if(cord){const b=f.box;g2.drawImage(s[i],0,f.pad+4,f.w,1,b[0]-g,b[1]-cord/u,f.w/f.sc,cord/u+4)}g2.drawImage(s[i],f.box[0]-g,f.box[1]-g,f.w/f.sc,f.h/f.sc);g2.restore();return}
   bind(im);const fs=u/f.sc*D,th=f.thick*fs/k,a=p.sweep*Math.PI/180,n=Math.abs(Math.cos(a))+Math.abs(Math.sin(a)),g=f.pad/f.sc;
   gl.uniform1f(U.fs,fs);gl.uniform1f(U.zz,k*.76*clamp(th/46,.32,.66));gl.uniform1f(U.grow,clamp((16-th)*.09,0,1));gl.uniform4f(U.B,1.5/f.w,1.5/f.h,0,0);gl.uniform2f(U.sw,Math.cos(a)/n,-Math.sin(a)/n);
   gl.uniform1f(U.K,K);gl.uniform1f(U.seed,p.seed||0);gl.uniform4f(U.A,mat[0],mat[1],mat[2],mat[3]);gl.uniform2f(U.E,mat[4],mat[5]);gl.uniform2f(U.O,x*D,y*D);gl.uniform1f(U.u,u*D);gl.uniform1f(U.halo,halo);
   if(cord){gl.uniform1f(U.row,(f.pad+5)/f.h);gl.uniform4f(U.Ti,f.box[0]-g,f.box[1]-cord/u,f.w/f.sc,cord/u+5/f.sc);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.uniform1f(U.row,0)}
   gl.uniform4f(U.Ti,f.box[0]-g,f.box[1]-g,f.w/f.sc,f.h/f.sc);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)},
  warm(ims){if(gl)ims.forEach(i=>i&&bind(i))},drop(im){const t=texs.get(im);if(t&&gl){gl.deleteTexture(t);texs.delete(im)}}};
 cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{init();redo()});
 return me}
/* no WebGL: the same drawings, cut hard between the three states */
function stills(im){const w=im.width/4,h=im.height/5,a=document.createElement('canvas');a.width=im.width;a.height=im.height;const g=a.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
 return[0,4,18].map(i=>{const s=g.getImageData(i%4*w,Math.floor(i/4)*h,w,h),b=g.getImageData(3*w,4*h,w,h);for(let n=0;n<s.data.length;n+=4){const v=clamp((127.5-s.data[n])/9+.5),A=Math.max(v,b.data[n]<127.5?1:0);for(let c=0;c<3;c++)s.data[n+c]=[247,247,246][c]+([43,38,40][c]-[247,247,246][c])*v/(A||1);s.data[n+3]=A*255}const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').putImageData(s,0,0);return o})}
const load=src=>new Promise(ok=>{const im=new Image;im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=src});

/* ---------------------------------------------------------------- one piece, with the bell's lift and the clock's hands */
let clockAt=null;const hands=()=>{if(!clockAt){const d=new Date,h=((d.getHours()%12+d.getMinutes()/60-7)+12)%12;clockAt=[h*Math.PI/6,(d.getMinutes()/60+Math.min(2,Math.floor(h)))*2*Math.PI]}return clockAt};
function layerMat(p,l){
 if(p.id==='clock'){if(!/hand/.test(l.name))return ID;const{u,v}=p.move.dial,th=io5(p.m)*hands()[l.name[0]==='h'?0:1],c=Math.cos(th),s=Math.sin(th),D=u[0]*v[1]-v[0]*u[1],i=[v[1]/D,-u[1]/D,-v[0]/D,u[0]/D];
  /* [u v] * R * inverse[u v] */const m=[u[0]*c-v[0]*s,u[1]*c-v[1]*s,u[0]*s+v[0]*c,u[1]*s+v[1]*c],a=m[0]*i[0]+m[2]*i[1],b=m[1]*i[0]+m[3]*i[1],C=m[0]*i[2]+m[2]*i[3],d=m[1]*i[2]+m[3]*i[3],[X,Y]=l.pivot;return[a,b,C,d,X-a*X-C*Y,Y-b*X-d*Y]}
 if(!l.keys||p.m<=0||p.m>=1)return ID;const Q=l.keys,n=Q.length-1;let i=0;while(i<n-1&&Q[i+1][0]<p.m)i++;const f=(p.m-Q[i][0])/(Q[i+1][0]-Q[i][0]);return Q[i].slice(1).map((v,j)=>v+(Q[i+1][j+1]-v)*f)}
function piece(pr,p,x,y,u,big){const k=K(p);
 if(p.move&&p.m>0&&(p.id==='clock'||p.m<1))for(const l of p.move.layers)pr.part(p,l.f,l.im,x,y,u,k,l.halo,layerMat(p,l));
 else pr.part(p,big?big.f:p.f,big?big.im:p.im,x,y,u,k,p.id==='cord'?0:1,ID,p.id==='lamp'&&!by.cord&&!big?Math.max(0,y+p.f.box[1]*u+4):0)}

/* ---------------------------------------------------------------- where things are: three framings of one room */
let W,H,fr,cw,ch,sc,ox,oy,pad=0,Z=[],stops=[0,0,0],at=1,ready=false,pr,grain=1,capH=0;
const box=p=>p[fr], org=p=>[ox+box(p).x*sc,oy+box(p).y*sc,sc*box(p).scale];
const inkRect=p=>{const[x,y,u]=org(p),b=p.f.box;return[x+b[0]*u,y+b[1]*u,(b[2]-b[0])*u,(b[3]-b[1])*u]};
function layout(){
 W=innerWidth;H=innerHeight;const a=W/H,was=fr;fr=a>1.5&&H<520?'landscape':a>=1.12?'desktop':W>=600||a>.8?'tablet':'phone';[cw,ch]=ROOM.canvas[fr];const s=getComputedStyle($('header')),top=$('header').offsetTop,cap=$('#cap');
 const z=parseFloat(getComputedStyle(root).fontSize)/16,lg=z>1.25;root.classList.toggle('large',lg);const slid=fr==='phone';root.classList.toggle('sliding',slid);root.classList.toggle('flat',fr==='landscape');pad=0;cap.style.cssText='';$('#acts').style.cssText='';
 if(slid){capH=Math.max(134*(lg?z*1.25:1),H*.17);sc=Math.min(W/1080,(H-top-44-capH)/1490);pad=Math.max(0,(W-1080*sc)/2);ox=pad;const free=H-capH-1490*sc;oy=Math.max(top+30,free*.4);stops=STOPS.map(x=>ROOM.view.phone.stops[x[0]]*sc)}
 else if(lg){capH=Math.min(H*.5,(H<520?85:115)*z);sc=Math.min(W/cw,(H-capH)/ch);ox=(W-cw*sc)/2;oy=0}
 else if(fr==='tablet'){sc=Math.min(W/cw,(H-top)/ch);ox=(W-cw*sc)/2;oy=Math.max(top*.5,(H-ch*sc)/3);cap.style.left=Math.max(20,ox+60*sc)+'px';cap.style.width=Math.min(W-40,1700*sc)+'px';cap.style.bottom=Math.max(20,H-oy-2700*sc)+'px'}
 else if(fr==='landscape'){sc=Math.min(W/cw,H/ch);ox=(W-cw*sc)/2;oy=(H-ch*sc)/2;cap.style.left=ox+150*sc+'px';cap.style.width=600*sc+'px';$('#acts').style.left=ox+1800*sc-(ox+150*sc)+'px'}
 else{sc=Math.min(W/cw,H/ch);const wide=W-cw*sc;ox=wide/2;oy=(H-ch*sc)/3;const l=20;cap.style.width=Math.max(180,ox+980*sc-l)+'px'}
 const ww=slid?cw*sc+2*pad:W;world.style.width=ww+'px';[...world.querySelectorAll('i')].forEach((e,i)=>{e.style.display=slid?'':'none';e.style.left=stops[i]+'px';e.style.width=W+'px'});
 pr.size(ww,H,fr==='desktop'?6e6:4e6);grain=clamp(Math.min(W,H*1.6)/1500,.62,1.15);
 Z=ALL.filter(box).sort((a,b)=>box(a).depth-box(b).depth);
 for(const p of P){const b=p.btn;b.hidden=!box(p);if(b.hidden)continue;const t=target(p);b.style.cssText=`left:${t[0]}px;top:${t[1]}px;width:${t[2]}px;height:${t[3]}px;z-index:${box(p).depth}`}
 if(slid){if(was!=='phone')at=1;slide.style.scrollSnapType='none';slide.scrollLeft=stops[at];requestAnimationFrame(()=>{slide.scrollLeft=stops[at];slide.style.scrollSnapType=''})}else slide.scrollLeft=0;
 navText();redo()}
const target=p=>{const t=(p.tt||{})[fr];let r=t?[ox+t[0]*sc,oy+t[1]*sc,(t[2]-t[0])*sc,(t[3]-t[1])*sc]:inkRect(p);const w=Math.max(44,r[2]),h=Math.max(44,r[3]);r=[r[0]-(w-r[2])/2,r[1]-(h-r[3])/2,w,h];if(r[1]<0){r[3]+=r[1];r[1]=0}return r};
function hit(x,y){let best=null,bd=1e9;for(const p of Z){if(p.mute||!p.with)continue;const r=target(p);if(x<r[0]||y<r[1]||x>r[0]+r[2]||y>r[1]+r[3])continue;const d=Math.hypot((x-r[0]-r[2]/2)/r[2],(y-r[1]-r[3]/2)/r[3]);if(d<bd){bd=d;best=p}}if(best)return best;
 for(let i=Z.length-1;i>=0;i--){const p=Z[i];if(p.mute||p.with)continue;const[X,Y,k]=org(p),u=(x-X)/k,v=(y-Y)/k,h=p.hit;let c=false;for(let a=0,z=h.length-1;a<h.length;z=a++){const[x1,y1]=h[a],[x2,y2]=h[z];if((y1>v)!==(y2>v)&&u<(x2-x1)*(v-y1)/(y2-y1)+x1)c=!c}if(c)return p}return null}

/* ---------------------------------------------------------------- the only loop. It stops when nothing is changing */
let raf=0,last=0,dirty=null,all=true,cost=[];
function redo(){all=true;wake()} function wake(){if(!raf&&ready){last=performance.now();raf=requestAnimationFrame(tick)}}
const mark=p=>{if(!box(p))return;const r=inkRect(p),g=p.id==='bell'&&p.m>0&&p.m<1?r[3]*.6:10;const q=[r[0]-g,r[1]-g,r[0]+r[2]+g,r[1]+r[3]+g];if(p.id==='lamp')q[1]=0;dirty=dirty?[Math.min(dirty[0],q[0]),Math.min(dirty[1],q[1]),Math.max(dirty[2],q[2]),Math.max(dirty[3],q[3])]:q};
function step(p,dt){let b=false;
 if(p.dir){const T=p.dir>0?T_ON:T_OFF;p.t=still?(p.dir>0?1:0):clamp(p.t+p.dir*dt/T);if(p.t===(p.dir>0?1:0)){p.dir=0;if(p!==show.p||!show.own)settled()}b=true}
 if(p.h!==p.ht){p.h=still?p.ht:clamp(p.h+Math.sign(p.ht-p.h)*dt/(p.ht?T_NEAR:T_FAR));if(Math.abs(p.h-p.ht)<.004)p.h=p.ht;b=true}
 if(p.id==='clock'&&p.m!==p.mt){p.m=still?p.mt:clamp(p.m+Math.sign(p.mt-p.m)*dt/CLOCK);if(Math.abs(p.m-p.mt)<.004)p.m=p.mt;b=true}
 if(p.id==='bell'&&p.m>0){p.m+=dt*1000/p.move.ms;if(p.m>=1)p.m=0;b=true}
 return b}
function tick(now){raf=0;const dt=clamp((now-last)/1000,.001,.05);last=now;let busy=false;
 for(const p of P){const wasBell=p.id==='bell'&&p.m>0;if(wasBell)mark(p);if(step(p,dt)){mark(p);busy=true}}
 const t0=performance.now();
 if(all||dirty){let c=null;if(!all){const x=Math.max(0,Math.floor(dirty[0])),y=Math.max(0,Math.floor(dirty[1]));c=[x,y,Math.min(world.offsetWidth,dirty[2])-x,Math.min(H,dirty[3])-y]}
  if(!c||c[2]>0&&c[3]>0){pr.begin(c,grain,[ox,oy]);for(const p of Z){if(c){const r=inkRect(p);if(p.id!=='lamp'&&(r[0]>c[0]+c[2]+12||r[1]>c[1]+c[3]+12||r[0]+r[2]<c[0]-12||r[1]+r[3]<c[1]-12))continue}piece(pr,p,...org(p))}pr.end()}}
 all=false;dirty=null;if(closer(dt))busy=true;cost.push(performance.now()-t0);if(cost.length>600)cost.shift();
 if(busy)raf=requestAnimationFrame(tick)}

/* ---------------------------------------------------------------- turning things */
const on=p=>p.dir?p.dir>0:p.t>=1, turned=()=>P.filter(on), save=()=>store.set(turned().filter(p=>p.id!=='menu').map(p=>p.id));
function turn(p,to){if(to&&p.h>.9)p.t=Math.max(p.t,.44);p.dir=to?1:-1;if(p.id==='clock'){if(to)clockAt=null;p.mt=to?1:0}if(p.id==='bell'&&!still)p.m=p.m>0?p.m:.001;if(p.id!=='menu')p.btn.setAttribute('aria-pressed',to);if(!to)p.ht=p.h=0;wake()}
let first=true,said=null;
function touch(p){first=false;if(p.id==='menu')return openMenu();const to=!on(p);turn(p,to);save();said=to?p:null;words();clearTimeout(follow.t);if(to)follow.t=setTimeout(follow,2400)}
function follow(){const left=P.filter(p=>!on(p)&&p.id!=='menu'&&box(p));if(near.open||!left.length||turned().length<P.filter(box).length*ENOUGH)return;turn(left[0],true);save();follow.t=setTimeout(follow,420)}
const every=()=>P.every(p=>on(p)||p.id==='menu'||!box(p));let done=false;
function settled(){const e=every()&&P.every(p=>!p.dir);if(e&&!done){done=true;said='end';words()}else if(!every())done=false}
/* words: one place, one sentence, what you can do next */
const btn=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=f;return b}, link=t=>{const a=document.createElement('a');a.className='b';a.href=LIST;a.textContent=t;return a};
function words(){const s=$('#say'),a=$('#acts');a.textContent='';
 if(said==='end'){s.textContent='The whole room has turned.';a.append(btn('See the table',openEnd));return}
 if(!said){s.textContent=first?(coarse?'Touch anything in the room.':'Click anything in the room.'):'';return}
 const l=line(said);s.textContent=l[0]||NAME[said.id]+'.';if(l[1])a.append(link(l[1]));const p=said;a.append(btn('Look closer',()=>openNear(p)))}

/* ---------------------------------------------------------------- the pointer: what is near it turns angular, whole, and relaxes again */
let px=-1,py=-1;function lean(){for(const p of P){if(!box(p))continue;let n=false;if(px>=0&&!on(p)){if(p.id==='rug'||p.id==='table')n=hot===p;else{const r=inkRect(p),d=Math.hypot(Math.max(r[0]-px,0,px-r[0]-r[2]),Math.max(r[1]-py,0,py-r[1]-r[3]));n=hot===p||d<Math.min(60,W*.035)}}if(p.ht!==+n&&!(p.t>0)){p.ht=+n;wake()}}}
let hot=null;world.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||still)return;px=e.clientX+slide.scrollLeft;py=e.clientY;hot=hit(px,py);root.classList.toggle('hot',!!hot);lean()});
world.addEventListener('pointerleave',()=>{px=-1;hot=null;lean()});
world.addEventListener('click',e=>{const b=e.target.closest('#keys button');let p=null;if(b){const r=b.getBoundingClientRect(),mid=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<1.5;if(!e.detail||mid)p=b.p}if(!p)p=hit(e.clientX+slide.scrollLeft,e.clientY);if(p)touch(p);else if(said&&said!=='end'){said=null;words()}});

/* ---------------------------------------------------------------- phone: slide the room, three resting places */
function navText(){const[l,r]=$('#nav').children;l.hidden=at===0;r.hidden=at===2;l.textContent=at>0?'\u2190 '+STOPS[at-1][1]:'';r.textContent=at<2?STOPS[at+1][1]+' \u2192':''}
slide.addEventListener('scroll',()=>{if(fr!=='phone')return;const n=stops.reduce((b,s,i)=>Math.abs(s-slide.scrollLeft)<Math.abs(stops[b]-slide.scrollLeft)?i:b,0);if(n!==at){at=n;navText()}},{passive:true});
$('#nav').onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=clamp(at+ +b.dataset.d,0,2);slide.scrollTo({left:stops[n],behavior:still?'auto':'smooth'});setTimeout(()=>{if(b.hidden)$(`#nav [data-d="${-b.dataset.d}"]`).focus()},700)};

/* ---------------------------------------------------------------- close to one thing: a dialog with its own small canvas */
const show={p:null,e:0,to:0,own:false};let np=null,from=null,goal=null,pushed=false;const got={};
window.__close=(id,f,src)=>load(src).then(im=>got[id].ok(im&&{f,im}));
const large=id=>(got[id]=got[id]||(()=>{let ok;const w=new Promise(r=>ok=r);const s=document.createElement('script');s.src='close/'+id+'.js';s.onerror=()=>ok(null);document.head.append(s);return{w,ok}})()).w;
function open(cls){near.className=cls;near.showModal();root.classList.add('over');if(!np)np=Printer($('#nc'));np.size(innerWidth,innerHeight,innerWidth<700?3e6:6e6);try{if(!pushed){history.pushState({near:1},'');pushed=true}}catch(e){}}
function fitStage(f,most){const r=stage.getBoundingClientRect(),b=f.box,w=b[2]-b[0],h=b[3]-b[1],u=Math.min(r.width/w,r.height/h,most||9);return[r.left+r.width/2-(b[0]+b[2])/2*u,r.top+r.height/2-(b[1]+b[3])/2*u,u]}
function openNear(p){show.p=p;show.own=false;show.big=null;show.e=0;show.to=1;nearText();open('one');const o=org(p);from=[o[0]-slide.scrollLeft,o[1],o[2]];goal=fitStage(p.f,3.2);np.warm([p.im]);large(p.id).then(g=>{if(g&&show.p===p){show.big=g;show.dirty=true;wake()}});show.dirty=true;$('#nx').focus();wake()}
function nearText(){const p=show.p,l=line(p);nt.style.cssText='';nt.innerHTML='<p id="nh"></p><div></div>';nt.firstChild.textContent=l[0]||NAME[p.id]+'.';const d=nt.lastChild;if(l[1])d.append(link(l[1]));const b=btn('',()=>{turn(p,!on(p));save();label()}),label=()=>b.textContent=on(p)?'Turn it back':'Turn it';label();d.append(b)}
/* the menu opens as a sheet, and the sheet turns too */
function openMenu(){const p=by.menu;turn(p,true);said=p;words();$('#acts').textContent='';$('#acts').append(btn('Open the menu',openMenu));
 const s={id:'sheet',sweep:0,seed:5,t:0,dir:1,h:0,ht:0};show.p=s;show.own=true;show.big=null;show.e=0;show.to=1;show.dirty=true;
 nt.innerHTML=`<div style="display:block"><h2 id="nh">Company</h2><p class="d">March 2027, London</p></div><ul>${MENU.courses.map(c=>`<li>${c}</li>`).join('')}</ul><p>${MENU.line}</p>`;open('sheet');placeSheet();large('sheet').then(g=>{if(g&&show.p===s){show.big=g;show.dirty=true;wake()}});$('#nx').focus();wake()}
function placeSheet(){const S=ROOM.sheet,r=stage.getBoundingClientRect(),u=Math.min(r.width/S.size[0],r.height/S.size[1]),x=r.left+(r.width-S.size[0]*u)/2,y=r.top+(r.height-S.size[1]*u)/2,t=S.text,rem=parseFloat(getComputedStyle(root).fontSize)/16;goal=from=[x,y,u];near.classList.remove('flat');
 const f=clamp(t.w*u/14.5,0,26)*Math.max(1,rem);nt.style.cssText=`left:${x+t.x*u}px;top:${y+t.y*u}px;width:${t.w*u}px;height:${t.h*u}px;font-size:${f}px`;if(f<15.5||nt.scrollHeight>nt.clientHeight+2||nt.scrollWidth>nt.clientWidth+2){near.classList.add('flat');nt.style.cssText=''}}
function openEnd(){const s={id:'scene',sweep:0,seed:3,t:0,dir:0,h:0,ht:0};show.p=s;show.own=true;show.big=null;show.e=0;show.to=1;nt.style.cssText='';nt.innerHTML='<p id="nh"></p><div></div>';nt.firstChild.textContent=END;nt.lastChild.append(link(PUT),btn('Turn the room back',()=>{shut();P.forEach((p,i)=>{if(on(p))setTimeout(()=>{turn(p,false);save()},still?0:i*60)});said=null;done=false;first=true;words()}));open('one');
 large('scene').then(g=>{if(g&&show.p===s){show.big=g;goal=from=fitStage(g.f);show.dirty=true;s.dir=1;wake()}});$('#nx').focus();wake()}
function closer(dt){if(!show.p)return false;const s=show;let b=false;if(s.own&&step(s.p,dt)){b=true;s.dirty=true}if(!s.own&&(s.p.dir||s.p.m!==s.lm)){s.lm=s.p.m;s.dirty=true}
 if(s.e!==s.to){s.e=still?s.to:clamp(s.e+Math.sign(s.to-s.e)*dt/(s.to?.75:.5));b=true;s.dirty=true;if(!s.e&&!s.to){finishShut();return false}}
 if(s.dirty&&goal&&!near.classList.contains('flat')){const e=io5(s.e),[x0,y0,u0]=from,[x1,y1,u1]=goal,u=Math.exp(Math.log(u0)+(Math.log(u1)-Math.log(u0))*e),q=u0===u1?e:(u-u0)/(u1-u0);np.begin(null,clamp(Math.min(innerWidth,innerHeight*1.6)/1500,.62,1.15)*(1+.4*e),[0,0]);if(s.own?s.big:true)piece(np,s.p,x0+(x1-x0)*q,y0+(y1-y0)*q,u,s.big||{f:s.p.f,im:s.p.im});np.end();s.dirty=false}
 return b}
function shut(){if(!show.p||!show.to)return;show.to=0;root.classList.remove('over');if(show.own){finishShut();return}const o=org(show.p);from=[o[0]-slide.scrollLeft,o[1],o[2]];wake()}
function finishShut(){const p=show.p;show.p=null;show.to=0;if(p&&p.id==='sheet'){turn(by.menu,false)}if(np&&show.big)np.drop(show.big.im);if(near.open)near.close();root.classList.remove('over');if(pushed){pushed=false;try{history.back()}catch(e){}}
 if(p&&p.btn){const b=$('#acts button');if(document.activeElement===document.body)(b||p.btn).focus({preventScroll:true})}}
addEventListener('popstate',()=>{if(pushed){pushed=false;if($('#words').open)$('#words').close();else shut()}});
near.addEventListener('cancel',e=>{e.preventDefault();shut()});$('#nx').onclick=shut;
near.addEventListener('click',e=>{if(e.target.closest('a,button'))return;if(show.own){if(show.p.id==='sheet'){const r=near.classList.contains('flat')?nt.getBoundingClientRect():(()=>{const[x,y,u]=goal,s=ROOM.sheet.size;return{left:x,top:y,right:x+s[0]*u,bottom:y+s[1]*u}})();if(e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom)return}shut();return}
 const p=show.p,[x,y,u]=goal,b=p.f.box;if(e.clientX>x+b[0]*u&&e.clientX<x+b[2]*u&&e.clientY>y+b[1]*u&&e.clientY<y+b[3]*u){turn(p,!on(p));save();nearText()}else if(!nt.contains(e.target))shut()});

/* ---------------------------------------------------------------- the room as text */
const dl=$('#words dl'),row=(n,t,a)=>{const x=document.createElement('dt'),y=document.createElement('dd');x.textContent=n;y.textContent=t;if(a){y.append(document.createElement('br'),link(a))}dl.append(x,y)};
row('Company','A dinner in London, March 2027, for fifteen people at one table.');for(const[i,l]of Object.entries(SAY))if(by[i]&&i!=='menu')row(NAME[i],l[0],l[1]);row('Menu',MENU.line);
$('#more').onclick=()=>{$('#words').showModal();try{history.pushState({near:1},'');pushed=true}catch(e){}};const wc=()=>$('#words').close();$('#words button').onclick=wc;$('#words').onclick=e=>{if(e.target===e.currentTarget)wc()};$('#words').addEventListener('close',()=>{if(pushed){pushed=false;try{history.back()}catch(e){}}});

/* ---------------------------------------------------------------- start */
P.forEach(p=>{p.tt=ROOM.pieces.find(q=>q.id===p.id).t;const b=p.btn=document.createElement('button');b.type='button';b.p=p;b.textContent=NAME[p.id]||p.name;if(p.id==='menu')b.setAttribute('aria-haspopup','dialog');else b.setAttribute('aria-pressed',p.t>0);
 b.addEventListener('focus',()=>{if(b.matches(':focus-visible')&&fr==='phone'){const t=target(p),m=t[0]+t[2]/2,n=stops.reduce((k,s,i)=>Math.abs(s+W/2-m)<Math.abs(stops[k]+W/2-m)?i:k,0);slide.scrollTo({left:stops[n]})}})});
$('#keys').append(...P.slice().sort((a,b)=>(a.desktop.x+a.f.box[0])-(b.desktop.x+b.f.box[0])).map(p=>p.btn));
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth===W&&innerHeight===H)return;if(show.p){const p=show.p;layout();np.size(innerWidth,innerHeight,innerWidth<700?3e6:6e6);if(p.id==='sheet')placeSheet();else if(p.id==='scene')goal=from=fitStage(show.big?show.big.f:p.f);else goal=fitStage(p.f,3.2);show.dirty=true;wake()}else layout()},90)});
if(every())done=true;
(async()=>{pr=Printer(cv);const F=window.FIELDS;await Promise.all(ALL.flatMap(p=>[p,...(p.move?p.move.layers:[])]).map(o=>load(F[o.id]).then(i=>o.im=i)));window.FIELDS=null;
 ready=true;words();layout();root.dataset.ready=1;
 /* said once, quietly: the bell lifts by itself, if it is in view and nobody has touched anything yet */
 setTimeout(()=>{if(first&&!still&&!near.open&&by.bell&&fr!=='phone'){by.bell.m=.001;wake()}},1400)})();
window.room={P,by,touch,turn,hit,openNear,openMenu,openEnd,shut,target,slide,state:()=>({fr,sc,at,busy:!!raf,frames:pr.frames,flat:pr.flat,turned:turned().map(p=>p.id),open:near.open}),cost:()=>{const c=cost.slice().sort((a,b)=>a-b);cost=[];return{n:c.length,mid:c[c.length>>1],worst:c[c.length-1]}},freeze:q=>{P.forEach(p=>{p.t=q;p.dir=0;p.h=p.ht=0;if(p.id==='clock')p.m=p.mt=q});redo()}};
})();
