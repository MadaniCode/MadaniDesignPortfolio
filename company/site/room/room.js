(()=>{"use strict";
/* The room. Every piece is a strip of distance fields (see bake.py); the browser walks along the strip and prints the outline
   at screen size. Nothing is printed unless something changes. Only the bell, the clock and the menu do more than turn. */
const LIST='../home/#list', PUT='Put me on the list';
const SAY={door:['Leave your name and we will be in touch.',PUT],candle:['London, March 2027, one night.'],menu:['The menu for the night.'],
 chair_board:['We want to sit you next to someone you would never have met.'],loaf:['The word company comes from sharing bread.'],
 jug:['Pour for someone else first.'],rail:['Fifteen pegs, and a coat goes up each time someone says yes.']};
const NAME={door:'Door',rail:'Coats',clock:'Clock',plant:'Plant',bookshelf:'Bookshelf',sideboard:'Sideboard',bell:'Bell',vase:'Vase',rug:'Rug',chair_board:'Chair with a cut back',chair_ladder:'Ladder back chair',table:'Table',chair_spindle:'Spindle back chair',stool:'Stool',jug:'Jug',candle:'Candle',menu:'Menu',plate_a:'Plate',loaf:'Bread',glass_a:'Glass',lamp:'Lamp'};
const END='It takes more than two people to lay a table.', MENU={line:'The menu is still being written.',courses:['To start','The main course','Something sweet']};
const STOPS=[['left','The door'],['centre','The table'],['right','The shelves']];
const ENOUGH=.7, T_ON=2, T_OFF=1.65, NEARER=1.2, T_NEAR=.5, T_FAR=.7, CLOCK=2.6;
const $=s=>document.querySelector(s), root=document.documentElement, slide=$('#slide'), world=$('#world'), cv=$('#cv'), near=$('#near'), stage=$('#stage'), nt=$('#nt');
const RM=matchMedia('(prefers-reduced-motion:reduce)');let still=RM.matches;RM.addEventListener&&RM.addEventListener('change',()=>still=RM.matches);
const coarse=matchMedia('(pointer:coarse)').matches;
const store={get(){try{return JSON.parse(localStorage.getItem('company-room')||'[]')}catch(e){return[]}},set(v){try{localStorage.setItem('company-room',JSON.stringify(v))}catch(e){}}};
/* the bookshelf comes in two drawings: books that turn into spell books where they stand, or ?books=still, where they never change and only the case turns */
const BOOKS=/[?&]books=still\b/.test(location.search)?'still':'grimoire';ROOM.pieces.forEach(p=>{if(p.still&&BOOKS==='still'){p.f=p.still;p.pic=p.id+'_still'}});
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, io=x=>{x=clamp(x);return x*x*(3-2*x)}, io5=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)};
const ALL=ROOM.pieces.map((p,i)=>({...p,t:0,dir:0,h:0,ht:0,m:0,mt:0,seed:(i*37.7)%211})), P=ALL.filter(p=>!p.mute), by={};ALL.forEach(p=>by[p.id]=p);
const KEPT={};(window.KEPT||[]).forEach(e=>{if(by[e.id]){KEPT[e.id]=e.line;by[e.id].t=1}});if(by.clock&&by.clock.t)by.clock.m=by.clock.mt=1;
const line=p=>KEPT[p.id]?[KEPT[p.id]]:SAY[p.id]||[];
/* Time is even in ink. pace: how far a turn has got at time t, .5 being angular: moving from the first frame, slower for a moment as it
   passes angular, long and soft at the end. walk: where that is along one strip, whose f.even says where its ink changes (bake.py measures it) */
const pacer=(m,soft)=>{const n=240,q=[0];for(let i=0;i<n;i++){const t=(i+.5)/n;q.push(q[i]+(soft+(1-soft)*io(t/.16))*(.06+.94*io((1-t)/.34))*(1-.6*Math.exp(-(((t-m)/.075)**2))))}
 const a=q[Math.round(m*n)],k=q.map(v=>v<a?v/a*.5:.5+(v-a)/(q[n]-a)*.5);
 return{at:t=>{const x=clamp(t)*n,i=Math.min(n-1,x|0);return k[i]+(k[i+1]-k[i])*(x-i)},of:v=>{let i=0;while(i<n-1&&k[i+1]<v)i++;return clamp((i+(v-k[i])/(k[i+1]-k[i]))/n)}}};
const PACE=pacer(.36,.4), OWN={lamp:{on:2.7,off:2.3,near:1.35,lean:[.8,1],pace:pacer(.22,.5)}};      // the lamp has the most to do, so it takes its time
const own=p=>OWN[p.id]||{}, paceOf=p=>own(p).pace||PACE, secs=(p,on)=>(on?own(p).on||T_ON:own(p).off||T_OFF)*(show.p===p&&!show.own?own(p).near||NEARER:1);
const walk=(e,q)=>{if(!e||q<=0||q>=1)return clamp(q);const x=q*(e.length-1),i=x|0;return e[i]+(e[i+1]-e[i])*(x-i)};
const far=p=>Math.max(paceOf(p).at(p.t),io(p.h)*.5), K=(p,f)=>walk(f&&f.even,far(p));

/* ---------------------------------------------------------------- printing: one of these per canvas */
const VS=`attribute vec2 a;uniform vec4 Ti,A;uniform vec2 S,E,O;uniform float u;varying vec2 q,px;void main(){q=a;vec2 m=Ti.xy+a*Ti.zw;px=O+u*(vec2(A.x*m.x+A.z*m.y,A.y*m.x+A.w*m.y)+E);vec2 z=px/S*2.-1.;gl_Position=vec4(z.x,-z.y,0,1);}`;
const FS=`precision highp float;varying vec2 q,px;uniform sampler2D F,N;uniform vec4 B;uniform vec2 S,sw,org;uniform vec4 G;uniform float k,zz,fs,K,gone,halo,mode,grow,seed,row,wear;
const vec3 PA=vec3(247.,247.,246.)/255.,IK=vec3(43.,38.,40.)/255.;
vec4 nn(vec2 p,float s){vec2 u=p/s,i=floor(u),f=u-i;f=f*f*(3.-2.*f);return (texture2D(N,(i+f+.5)/256.)-.5)*12.4;}
float ssm(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
float tile(float i,vec2 u){if(G.y<1.5)i=step(G.w+.5,i);return (texture2D(F,(vec2(mod(i,G.x),floor(i/G.x))+u)/G.xy).r*255.-127.5)*20./127.5;}
void main(){vec2 w=(px-org)/k;
 if(mode<.5){gl_FragColor=vec4(PA+nn(w,1.3).a*.0075,1.);return;}
 vec2 u=clamp(q,B.xy,1.-B.xy);if(row>0.)u.y=row;
 vec2 g=(q-.5)*sw;float pos=clamp(g.x+g.y+.5,0.,1.),a=ssm((min(K*2.,1.)*1.4-pos*.4)),p=K>.5||G.z>4.?K:a*.5;
 float x=p<.5?p*2.*G.z:G.z+(p-.5)*2.*(G.w-G.z),i=min(floor(x),G.w-1.),f=x-i,d0=tile(i,u),d1=tile(i+1.,u),d=mix(d0,d1,f)*fs-grow*k,body=tile(G.w+1.,u)*fs;
 if(d>9.*k&&body>2.*k&&halo<.5)discard;
 vec4 fine=nn(w,1.15);float ne=nn(w+seed,5.*zz/k).r,nm=nn(w+seed*1.7,18.*zz/k).g,nl=nn(w+seed*3.,170.*zz/k).b,ng=fine.a;
 float dd=d-1.4*k+1.3*zz*ne+.6*zz*nm,v=clamp(.5-dd/(4.5*zz),-1.,1.5),thin=1.-ssm(-dd/(14.*zz));
 v-=wear*1.15*clamp(nl-.2,0.,1.5)*(.45+thin)*step(dd,5.*zz)+.1*clamp(.6+.5*nl,0.,1.)*thin;v-=gone*(2.6+nm*.3);
 float o=.95+.02*ng,al=ssm((v+.15*ng-.5)/.95+.5)*o,cover=max(smoothstep(.7*k,-.7*k,body-(halo>.5?1.:-2.)*k),halo*smoothstep(4.*k,2.6*k,d))*(1.-gone);
 vec3 gr=PA+ng*.0075;float A=max(cover,al/o);if(A<.004)discard;gl_FragColor=vec4(mix(gr,IK,al/max(A,.001)),A);}`;
/* how a strip is laid out: across, down, which tile is angular, which is ornate. The one after it is the solid body */
const GRID=[4,5,4,18], ID=[1,0,0,1,0,0], NOISE=(()=>{let s=7;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296||.5},g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(6.28318*r()),n=new Uint8Array(262144);for(let i=0;i<n.length;i++)n[i]=clamp(127.5+g()*31.9,0,255);return n})();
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
   if(g2){const s=im._s||(im._s=stills(im,f.grid)),g=f.pad/f.sc,i=K<.25?0:K<.75?1:2;g2.save();g2.translate(x,y);g2.scale(u,u);g2.transform(...mat);if(cord){const b=f.box;g2.drawImage(s[i],0,f.pad+4,f.w,1,b[0]-g,b[1]-cord/u,f.w/f.sc,cord/u+4)}g2.drawImage(s[i],f.box[0]-g,f.box[1]-g,f.w/f.sc,f.h/f.sc);g2.restore();return}
   bind(im);const gd=f.grid||GRID;gl.uniform4f(U.G,im.few?2:gd[0],im.few?1:gd[1],gd[2],gd[3]);const fs=u/f.sc*D,th=f.thick*fs/k,a=p.sweep*Math.PI/180,n=Math.abs(Math.cos(a))+Math.abs(Math.sin(a)),g=f.pad/f.sc;
   gl.uniform1f(U.fs,fs);/* the shelf is one big solid full of small cuts: a finer edge, less spread, less wear, so the spines stay open */const cuts=!!p.still;gl.uniform1f(U.wear,cuts?.6:1);gl.uniform1f(U.zz,k*.76*(cuts?.42:clamp(th/46,.32,.66)));gl.uniform1f(U.grow,(cuts?-.9:clamp((16-th)*.09,0,1))+(p.w||0)*2);gl.uniform4f(U.B,1.5/f.w,1.5/f.h,0,0);gl.uniform2f(U.sw,Math.cos(a)/n,-Math.sin(a)/n);
   gl.uniform1f(U.K,K);gl.uniform1f(U.seed,p.seed||0);gl.uniform4f(U.A,mat[0],mat[1],mat[2],mat[3]);gl.uniform2f(U.E,mat[4],mat[5]);gl.uniform2f(U.O,x*D,y*D);gl.uniform1f(U.u,u*D);gl.uniform1f(U.halo,halo);
   if(cord){gl.uniform1f(U.row,(f.pad+5)/f.h);gl.uniform4f(U.Ti,f.box[0]-g,f.box[1]-cord/u,f.w/f.sc,cord/u+5/f.sc);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.uniform1f(U.row,0)}
   gl.uniform4f(U.Ti,f.box[0]-g,f.box[1]-g,f.w/f.sc,f.h/f.sc);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)},
  warm(ims){if(gl)ims.forEach(i=>i&&bind(i))},drop(im){const t=texs.get(im);if(t&&gl){gl.deleteTexture(t);texs.delete(im)}}};
 cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{init();if(show.p)show.dirty=true;redo()});
 return me}
/* no WebGL: the same drawings, cut hard between the three states */
function stills(im,G=GRID){const X=im.few?2:G[0],w=im.width/X,h=im.few?im.height:im.height/G[1],a=document.createElement('canvas');a.width=im.width;a.height=im.height;const g=a.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
 return(im.few?[0,0,0]:[0,G[2],G[3]]).map(i=>{const s=g.getImageData(i%X*w,Math.floor(i/X)*h,w,h),b=g.getImageData(im.width-w,im.height-h,w,h);for(let n=0;n<s.data.length;n+=4){const v=clamp((127.5-s.data[n])/9+.5),A=Math.max(v,b.data[n]<127.5?1:0);for(let c=0;c<3;c++)s.data[n+c]=[247,247,246][c]+([43,38,40][c]-[247,247,246][c])*v/(A||1);s.data[n+3]=A*255}const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').putImageData(s,0,0);return o})}
const load=src=>new Promise(ok=>{const im=new Image;im.onload=()=>ok(im);im.onerror=()=>ok(null);im.src=src});
const script=src=>new Promise(ok=>{const s=document.createElement('script');s.src=src;s.onload=()=>{s.remove();ok(true)};s.onerror=()=>{s.remove();ok(false)};document.head.append(s)});

/* ---------------------------------------------------------------- loading: the room is drawn from first.js, two tiles a piece. The whole strips follow, two at a time, from the middle of the screen out. Whatever is touched jumps the queue */
const parts=p=>p.move?p.move.layers:[p], few=p=>!p.mute&&parts(p).some(o=>!o.im||o.im.few), asked={};let going=0;
window.__strip=(id,F)=>{const p=by[id];Promise.all(parts(p).map(o=>load(F[o.id]).then(i=>[o,i]))).then(L=>{if(L.some(l=>!l[1]))return;L.forEach(([o,i])=>{for(const q of[pr,np])if(q&&o.im)q.drop(o.im);o.im=i});pr.warm(L.map(l=>l[1]));if(p.t>0)mark(p);if(show.p===p)show.dirty=true;wake()})};
function need(p){if(asked[p.id]>5||asked[p.id]===-1||!few(p))return;const n=asked[p.id]||0;asked[p.id]=-1;going++;script('strips/'+(p.pic||p.id)+'.js').then(ok=>{going--;if(!ok){asked[p.id]=n+1;setTimeout(()=>{need(p);wake()},2500)}fill()})}
function fill(){const d=p=>{const r=inkRect(p);return Math.abs(r[0]+r[2]/2-slide.scrollLeft-W/2)};for(const p of Z.filter(p=>!asked[p.id]&&few(p)).sort((a,b)=>d(a)-d(b))){if(going>1)return;need(p)}}

/* ---------------------------------------------------------------- one piece, with the bell's lift and the clock's hands */
let clockAt=null;const hands=()=>{if(!clockAt){const d=new Date,h=((d.getHours()%12+d.getMinutes()/60-7)+12)%12;clockAt=[h*Math.PI/6,(d.getMinutes()/60+Math.min(2,Math.floor(h)))*2*Math.PI]}return clockAt};
function layerMat(p,l){
 if(p.id==='clock'){if(!/hand/.test(l.name))return ID;const{u,v}=p.move.dial,th=io5(p.m)*hands()[l.name[0]==='h'?0:1],c=Math.cos(th),s=Math.sin(th),D=u[0]*v[1]-v[0]*u[1],i=[v[1]/D,-u[1]/D,-v[0]/D,u[0]/D];
  /* [u v] * R * inverse[u v] */const m=[u[0]*c-v[0]*s,u[1]*c-v[1]*s,u[0]*s+v[0]*c,u[1]*s+v[1]*c],a=m[0]*i[0]+m[2]*i[1],b=m[1]*i[0]+m[3]*i[1],C=m[0]*i[2]+m[2]*i[3],d=m[1]*i[2]+m[3]*i[3],[X,Y]=l.pivot;return[a,b,C,d,X-a*X-C*Y,Y-b*X-d*Y]}
 if(!l.keys||p.m<=0||p.m>=1)return ID;const Q=l.keys,n=Q.length-1;let i=0;while(i<n-1&&Q[i+1][0]<p.m)i++;const f=(p.m-Q[i][0])/(Q[i+1][0]-Q[i][0]);return Q[i].slice(1).map((v,j)=>v+(Q[i+1][j+1]-v)*f)}
function piece(pr,p,x,y,u,big){const k=K(p,big?big.f:p.f);
 if(p.move)for(const l of p.move.layers)pr.part(p,l.f,l.im,x,y,u,k,l.halo,layerMat(p,l));
 else pr.part(p,big?big.f:p.f,big?big.im:p.im,x,y,u,k,p.id==='cord'?0:1,ID,p.id==='lamp'&&!by.cord&&!big?Math.max(0,y+p.f.box[1]*u+4):0)}

/* ---------------------------------------------------------------- where things are: three framings of one room */
let W,H,fr,cw,ch,sc,ox,oy,pad=0,Z=[],stops=[0,0,0],at=1,ready=false,pr,grain=1,capH=0,bt=0;
const box=p=>p[fr], org=p=>[ox+box(p).x*sc,oy+box(p).y*sc,sc*box(p).scale];
const inkRect=p=>{const[x,y,u]=org(p),b=p.f.box;return[x+b[0]*u,y+b[1]*u,(b[2]-b[0])*u,(b[3]-b[1])*u]};
function layout(){
 W=innerWidth;H=innerHeight;const a=W/H,was=fr;fr=a>1.5&&H<520?'landscape':a>=1.12?'desktop':W>=600||a>.8?'tablet':'phone';[cw,ch]=ROOM.canvas[fr];const top=0,bar=$('#bar .row'),cap=$('#cap');bt=bar?Math.ceil(bar.getBoundingClientRect().bottom)+1:0;   /* bt: the foot of the bar */
 const z=parseFloat(getComputedStyle(root).fontSize)/16,lg=z>1.25;root.classList.toggle('large',lg);const slid=fr==='phone';root.classList.toggle('sliding',slid);root.classList.toggle('flat',fr==='landscape');pad=0;cap.style.cssText='';$('#acts').style.cssText='';
 if(slid){capH=Math.max((134+(window.NAVUP||0))*(lg?z*1.25:1),H*.17);sc=Math.min(W/1080,(H-Math.max(44,bt+6)-capH)/1490);pad=Math.max(0,(W-1080*sc)/2);ox=pad;const free=H-capH-1490*sc;oy=Math.max(bt?bt+6:30,free*.4);stops=STOPS.map(x=>ROOM.view.phone.stops[x[0]]*sc)}
 else if(lg){capH=Math.min(H*.5,(H<520?85:115)*z);sc=Math.min(W/cw,(H-capH)/ch);ox=(W-cw*sc)/2;oy=0}
 else if(fr==='tablet'){sc=Math.min(W/cw,(H-top)/ch);ox=(W-cw*sc)/2;oy=Math.max(top*.5,(H-ch*sc)/3);cap.style.left=Math.max(20,ox+60*sc)+'px';cap.style.width=Math.min(W-40,1700*sc)+'px';cap.style.bottom=Math.max(20,H-oy-2700*sc)+'px'}
 else if(fr==='landscape'){sc=Math.min(W/cw,H/ch);ox=(W-cw*sc)/2;oy=(H-ch*sc)/2;cap.style.left=ox+150*sc+'px';cap.style.width=600*sc+'px';$('#acts').style.left=ox+1800*sc-(ox+150*sc)+'px'}
 else{sc=Math.min(W/cw,H/ch);const wide=W-cw*sc;ox=wide/2;oy=(H-ch*sc)/3;const l=20;cap.style.width=Math.max(180,ox+980*sc-l)+'px'}
 /* where the whole room is in view: nothing but the lamp's cord stands behind the bar. If something would, the room steps down, and gets smaller only if it has to */
 if(!slid&&bt){const b=$('#bar').getBoundingClientRect();let k=1e9;for(const p of ALL){if(!box(p)||p.id==='lamp'||p.id==='cord')continue;let r=inkRect(p);if(p.hit&&p.hit.length>2){const[X,Y,u]=org(p),xs=p.hit.map(q=>q[0]),ys=p.hit.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys);r=[X+x*u,Y+y*u,(Math.max(...xs)-x)*u,0]}if(r[0]<b.right+10&&r[0]+r[2]>b.left-10)k=Math.min(k,r[1])}const d=Math.ceil(bt+12-k);if(d>0){oy+=d;if(oy+ch*sc>H){const c=(k-(oy-d))/sc;sc=Math.min(sc,(H-bt-12)/(ch-c));oy=bt+12-c*sc;ox=(W-cw*sc)/2;if(fr==='landscape'&&!lg){cap.style.left=ox+150*sc+'px';cap.style.width=600*sc+'px';$('#acts').style.left=1650*sc+'px'}}}}
 const ww=slid?cw*sc+2*pad:W;world.style.width=ww+'px';[...world.querySelectorAll('i')].forEach((e,i)=>{e.style.display=slid?'':'none';e.style.left=stops[i]+'px';e.style.width=W+'px'});
 pr.size(ww,H,fr==='desktop'?6e6:4e6);grain=clamp(Math.min(W,H*1.6)/1500,.62,1.15);
 Z=ALL.filter(box).sort((a,b)=>box(a).depth-box(b).depth);
 for(const p of P){const b=p.btn;b.hidden=!box(p);if(b.hidden)continue;const t=target(p);b.style.cssText=`left:${t[0]}px;top:${t[1]}px;width:${t[2]}px;height:${t[3]}px;z-index:${box(p).depth}`}
 if(slid){if(was!=='phone')at=1;slide.style.scrollSnapType='none';slide.scrollLeft=stops[at];requestAnimationFrame(()=>{slide.scrollLeft=stops[at];slide.style.scrollSnapType=''})}else slide.scrollLeft=0;
 redo();requestAnimationFrame(()=>setTimeout(fill));dispatchEvent(new Event('room:layout'))}
const target=p=>{const t=(p.tt||{})[fr];let r=t?[ox+t[0]*sc,oy+t[1]*sc,(t[2]-t[0])*sc,(t[3]-t[1])*sc]:inkRect(p);const w=Math.max(44,r[2]),h=Math.max(44,r[3]);r=[r[0]-(w-r[2])/2,r[1]-(h-r[3])/2,w,h];if(r[1]<0){r[3]+=r[1];r[1]=0}return r};
function hit(x,y){let best=null,bd=1e9;for(const p of Z){if(p.mute||!p.with)continue;const r=target(p);if(x<r[0]||y<r[1]||x>r[0]+r[2]||y>r[1]+r[3])continue;const d=Math.hypot((x-r[0]-r[2]/2)/r[2],(y-r[1]-r[3]/2)/r[3]);if(d<bd){bd=d;best=p}}if(best)return best;
 for(let i=Z.length-1;i>=0;i--){const p=Z[i];if(p.mute||p.with)continue;const[X,Y,k]=org(p),u=(x-X)/k,v=(y-Y)/k,h=p.hit;let c=false;for(let a=0,z=h.length-1;a<h.length;z=a++){const[x1,y1]=h[a],[x2,y2]=h[z];if((y1>v)!==(y2>v)&&u<(x2-x1)*(v-y1)/(y2-y1)+x1)c=!c}if(c)return p}return null}

/* ---------------------------------------------------------------- the only loop. It stops when nothing is changing */
let raf=0,last=0,dirty=null,all=true,cost=[];
function redo(){all=true;wake()} function wake(){if(!raf&&ready){last=performance.now();raf=requestAnimationFrame(tick)}}
const mark=p=>{if(!box(p))return;const r=inkRect(p),g=p.id==='bell'&&p.m>0&&p.m<1?r[3]*.6:10;const q=[r[0]-g,r[1]-g,r[0]+r[2]+g,r[1]+r[3]+g];if(p.id==='lamp')q[1]=0;dirty=dirty?[Math.min(dirty[0],q[0]),Math.min(dirty[1],q[1]),Math.max(dirty[2],q[2]),Math.max(dirty[3],q[3])]:q};
function step(p,dt){let b=false;
 /* touched before its strip is here: the ink presses down a little and waits */
 const f=!!p.btn&&few(p),held=f&&p.dir&&p.t!==(p.dir>0?1:0),w=held?1:0;if(held)need(p);if((p.w||0)!==w){p.w=still?w:clamp((p.w||0)+(w?dt/.12:-dt/.45));b=true}
 if(p.dir&&!held){const g=p.dir/secs(p,p.dir>0);p.v=(p.v||0)*g<0?p.v+(g-p.v)*(1-Math.exp(-dt/.1)):g;p.t=still?(p.dir>0?1:0):clamp(p.t+p.v*dt);if(p.t===(p.dir>0?1:0)){p.dir=p.v=0;if(p!==show.p||!show.own)settled()}b=true}
 if(p.h!==p.ht&&!f){p.h=still?p.ht:clamp(p.h+Math.sign(p.ht-p.h)*dt/(own(p).lean||[T_NEAR,T_FAR])[+!p.ht]);if(Math.abs(p.h-p.ht)<.004)p.h=p.ht;b=true}
 if(p.id==='clock'&&p.m!==p.mt&&!held){p.m=still?p.mt:clamp(p.m+Math.sign(p.mt-p.m)*dt/CLOCK);if(Math.abs(p.m-p.mt)<.004)p.m=p.mt;b=true}
 if(p.id==='bell'&&p.m>0){p.m+=dt*1000/p.move.ms;if(p.m>=1)p.m=0;b=true}
 return b}
function tick(now){raf=0;const dt=clamp((now-last)/1000,.001,.05);last=now;let busy=false;
 for(const p of P){const wasBell=p.id==='bell'&&p.m>0;if(wasBell)mark(p);if(step(p,dt)){mark(p);busy=true}}
 const t0=performance.now();
 const hid=show.p&&show.to&&show.e===1;if(hid&&dirty)all=true; /* nobody can see it: print it once, on the way back */
 if(!hid&&(all||dirty)){let c=null;if(!all){const x=Math.max(0,Math.floor(dirty[0])),y=Math.max(0,Math.floor(dirty[1]));c=[x,y,Math.min(world.offsetWidth,dirty[2])-x,Math.min(H,dirty[3])-y]}
  if(!c||c[2]>0&&c[3]>0){pr.begin(c,grain,[ox,oy]);for(const p of Z){if(c){const r=inkRect(p);if(p.id!=='lamp'&&(r[0]>c[0]+c[2]+12||r[1]>c[1]+c[3]+12||r[0]+r[2]<c[0]-12||r[1]+r[3]<c[1]-12))continue}piece(pr,p,...org(p))}pr.end()}}
 if(!hid)all=false;dirty=null;if(closer(dt))busy=true;cost.push(performance.now()-t0);if(cost.length>600)cost.shift();
 if(busy)raf=requestAnimationFrame(tick)}

/* ---------------------------------------------------------------- turning things */
const on=p=>p.dir?p.dir>0:p.t>=1, turned=()=>P.filter(on), save=()=>store.set(turned().filter(p=>p.id!=='menu').map(p=>p.id));
function turn(p,to){p.t=paceOf(p).of(far(p));p.h=p.ht=0;p.dir=to?1:-1;if(p.id==='clock'){if(to)clockAt=null;p.mt=to?1:0}if(p.id==='bell'&&!still)p.m=p.m>0?p.m:.001;if(p.id!=='menu')p.btn.setAttribute('aria-pressed',to);wake()}
let first=true,said=null;
function touch(p){first=false;if(p.id==='menu')return openMenu();const to=!on(p);turn(p,to);save();said=p;words();clearTimeout(follow.t);if(to)follow.t=setTimeout(follow,2400)}
function follow(){const left=P.filter(p=>!on(p)&&p.id!=='menu'&&box(p));if(near.open||!left.length||turned().length<P.filter(box).length*ENOUGH)return;turn(left[0],true);save();follow.t=setTimeout(follow,420)}
const every=()=>P.every(p=>on(p)||p.id==='menu'||!box(p));let done=false;
function settled(){const e=every()&&P.every(p=>!p.dir);if(e&&!done){done=true;said='end';words()}else if(!every())done=false}
/* words: one place, one sentence, what you can do next */
const btn=(t,f)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=f;return b}, link=t=>{const a=document.createElement('a');a.className='b';a.href=LIST;a.textContent=t;return a};
const LINE=/[?&]closer=line\b/.test(location.search);
function words(){const s=$('#say'),a=$('#acts');a.textContent='';delete s.dataset.n;s.classList.remove('lk');s.onclick=null;
 if(said==='end'){s.textContent='The whole room has turned.';a.append(btn('See the table',openEnd));return}
 if(!said){s.textContent=first?(coarse?'Touch anything in the room.':'Click anything in the room.'):'';return}
 const l=line(said);s.textContent=l[0]||NAME[said.id]+'.';if(!l[0])s.dataset.n=1;if(l[1])a.append(link(l[1]));const p=said;const c=btn('Closer',()=>openNear(p));c.setAttribute('aria-label','Look closer, '+NAME[p.id]);c.addEventListener('pointerdown',()=>large(p.pic||p.id));a.append(c);if(LINE&&l[0]){s.classList.add('lk');s.onclick=()=>openNear(p);c.classList.add('quiet')}}

/* ---------------------------------------------------------------- the pointer: with a mouse, what is under it is only marked as live. A click turns it, as a tap does. Nothing turns because the pointer is near */
/* the mark. a: the thing prints a little heavier, the same press the ink makes while a strip is on its way. b: one thin ink line round the thing, its own outline standing a little off it, drawn on a sheet of its own above the print */
const MARK=(/[?&]mark=([ab])\b/.exec(location.search)||[])[1]||'a',HEAVY=1,FADE=.12;
const piece0=piece;piece=function(q,p,x,y,u,big){const v=MARK==='a'&&q===pr&&!big?io(p.lv||0):0;return piece0(q,v>0?Object.create(p,{w:{value:(p.w||0)+HEAVY*v}}):p,x,y,u,big)};
const oc=MARK==='b'?document.createElement('canvas'):null,og=oc&&oc.getContext('2d');if(oc){oc.setAttribute('aria-hidden','true');oc.style.cssText='position:absolute;left:0;top:0;pointer-events:none';cv.after(oc)}
function lines(){const w=world.offsetWidth,d=Math.min(devicePixelRatio||1,2);if(oc.width!==Math.round(w*d)||oc.height!==Math.round(H*d)){oc.width=Math.round(w*d);oc.height=Math.round(H*d);oc.style.width=w+'px';oc.style.height=H+'px'}
 og.setTransform(d,0,0,d,0,0);og.clearRect(0,0,w,H);og.strokeStyle='rgb(43,38,40)';og.lineWidth=1.25;og.lineJoin='round';for(const p of P){if(!(p.lv>0)||!box(p)||!p.hit||p.hit.length<3)continue;const[X,Y,k]=org(p);og.globalAlpha=io(p.lv);og.beginPath();p.hit.forEach(([x,y],i)=>og[i?'lineTo':'moveTo'](X+x*k,Y+y*k));og.closePath();og.stroke()}}
let hot=null,used=null,kb=null,lraf=0,ll=0;
function glow(now){lraf=0;const dt=clamp((now-ll)/1000,.001,.05);ll=now;let b=false;for(const p of P){const to=+((p===hot&&p!==used)||p===kb),v=p.lv||0;if(v===to)continue;p.lv=still?to:clamp(v+Math.sign(to-v)*dt/FADE);if(!oc)mark(p);if(p.lv!==to)b=true}if(oc)lines();else wake();if(b)lraf=requestAnimationFrame(glow)}
function light(){if(!ready)return;if(still)glow(ll=performance.now());else if(!lraf){ll=performance.now();lraf=requestAnimationFrame(glow)}}
world.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const h=hit(e.clientX+slide.scrollLeft,e.clientY);if(h===hot)return;hot=h;used=null;root.classList.toggle('hot',!!hot);light()});
world.addEventListener('pointerleave',()=>{hot=used=null;root.classList.remove('hot');light()});
/* once it is clicked the mark steps back, so the turn is seen clean; it returns when the pointer comes to it again. The keyboard's place carries the same mark */
world.addEventListener('click',e=>{if(e.detail&&hot){used=hot;light()}});
world.addEventListener('focusin',e=>{const p=e.target.p;kb=p&&e.target.matches(':focus-visible')?p:null;light()});world.addEventListener('focusout',()=>{kb=null;light()});
addEventListener('resize',()=>{hot=used=null;root.classList.remove('hot');for(const p of P)p.lv=0;if(oc)og.clearRect(0,0,oc.width,oc.height);setTimeout(light,200)});
world.addEventListener('click',e=>{const b=e.target.closest('#keys button');let p=null;if(b){const r=b.getBoundingClientRect(),mid=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<1.5;if(!e.detail||mid)p=b.p}if(!p)p=hit(e.clientX+slide.scrollLeft,e.clientY);if(p)touch(p);else if(said&&said!=='end'){said=null;words()}});

/* ---------------------------------------------------------------- phone: slide the room, three resting places */
slide.addEventListener('scroll',()=>{if(fr!=='phone')return;const n=stops.reduce((b,s,i)=>Math.abs(s-slide.scrollLeft)<Math.abs(stops[b]-slide.scrollLeft)?i:b,0);if(n!==at)at=n},{passive:true});

/* ---------------------------------------------------------------- close to one thing: a dialog with its own small canvas */
const show={p:null,e:0,to:0,own:false};let np=null,from=null,goal=null,pushed=false;const got={};
window.__close=(id,f,src)=>load(src).then(im=>got[id]&&got[id].ok(im&&{f,im}));
/* what has moving parts is drawn from them here too */
const large=id=>by[id]&&by[id].move?Promise.resolve(null):(got[id]=got[id]||(()=>{let ok;const w=new Promise(r=>ok=r);const s=document.createElement('script');s.src='close/'+id+'.js';s.onload=()=>s.remove();s.onerror=()=>{s.remove();ok(null)};document.head.append(s);return{w,ok}})()).w;
function open(cls){near.className=cls;near.showModal();if(!root.classList.contains('tabbing')){near.tabIndex=-1;near.focus({preventScroll:true})}root.classList.add('over');if(!np)np=Printer($('#nc'));np.size(innerWidth,innerHeight,innerWidth<700?3e6:6e6);try{if(!pushed){history.pushState({near:1},'');pushed=true}}catch(e){}}
function fitStage(f,most){const r=stage.getBoundingClientRect(),b=f.box,w=b[2]-b[0],h=b[3]-b[1],u=Math.min(r.width/w,r.height/h,most||9);return[r.left+r.width/2-(b[0]+b[2])/2*u,r.top+r.height/2-(b[1]+b[3])/2*u,u]}
/* the bell needs room for its whole swing */
const fitNear=p=>fitStage(p.id==='bell'?{box:[-28,-76,214,298]}:p.f,3.2);
function openNear(p){show.p=p;show.own=false;show.big=null;show.e=0;show.to=1;nearText();open('one');const o=org(p);from=[o[0]-slide.scrollLeft,o[1],o[2]];goal=fitNear(p);np.warm(parts(p).map(o=>o.im));large(p.pic||p.id).then(g=>{if(g&&show.p===p){show.big=g;show.dirty=true;wake()}});show.dirty=true;$('#nx').focus();wake()}
function nearText(){const p=show.p,l=line(p);nt.style.cssText='';nt.innerHTML='<p id="nh"></p><div></div>';nt.firstChild.textContent=l[0]||NAME[p.id]+'.';nt.firstChild.classList.toggle('nm',!l[0]);const d=nt.lastChild;if(l[1])d.append(link(l[1]));const b=btn('',()=>{turn(p,!on(p));save();label()}),label=()=>b.textContent=on(p)?'Turn it back':'Turn it';label();b.classList.add('quiet');d.append(b)}   /* touching the drawing turns it, so the words for that are for a keyboard and a screen reader */
/* the menu opens as a sheet, and the sheet turns too */
function openMenu(){const p=by.menu;turn(p,true);said=p;words();$('#acts').textContent='';$('#acts').append(btn('Open the menu',openMenu));
 /* 28 Dec: for now the menu on the table opens his favourite card, the laid table on one sheet, to handle in 3D. The drawn sheet below is kept for later */
 if(!/[?&]sheet=1\b/.test(location.search)){let d=$('#paper');if(d)return;d=document.createElement('div');d.id='paper';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','The menu');
  d.style.cssText='position:fixed;inset:0;z-index:2000;background:#f7f7f6';d.innerHTML='<iframe title="The menu, to pick up and turn over" src="../menus/r3.html?card=trad&lay=4&room=1" style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe><p style="position:absolute;left:0;right:0;bottom:calc(20px + env(safe-area-inset-bottom,0px));margin:0;display:flex;justify-content:center;gap:28px"><button type="button" style="font:400 20px/1.3 \'Times New Roman\',Times,serif;color:#2b2628;background:none;border:0;padding:0;min-height:44px;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px;cursor:pointer">Turn over</button><button type="button" style="font:400 20px/1.3 \'Times New Roman\',Times,serif;color:#2b2628;background:none;border:0;padding:0;min-height:44px;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px;cursor:pointer">Close</button></p>';
  const fr=d.querySelector('iframe'),[bt,bc]=d.querySelectorAll('button'),shut=()=>{removeEventListener('keydown',key,true);d.remove();const k=$('#acts button');if(k)k.focus()},key=e=>{if(e.key==='Escape'){e.stopPropagation();shut()}};
  bt.onclick=()=>{try{fr.contentDocument.querySelector('#a-turn').click()}catch(_){}};bc.onclick=shut;addEventListener('keydown',key,true);document.body.append(d);bc.focus();return}
 const s={id:'sheet',sweep:0,seed:5,t:0,dir:1,h:0,ht:0};show.p=s;show.own=true;show.big=null;show.e=0;show.to=1;show.dirty=true;
 nt.innerHTML=`<div style="display:block"><h2 id="nh">Company</h2><p class="d">London, March 2027</p></div><ul>${MENU.courses.map(c=>`<li>${c}</li>`).join('')}</ul><p>${MENU.line}</p>`;open('sheet');placeSheet();large('sheet').then(g=>{if(g&&show.p===s){show.big=g;show.dirty=true;wake()}});$('#nx').focus();wake()}
function placeSheet(){const S=ROOM.sheet,r=stage.getBoundingClientRect(),u=Math.min(r.width/S.size[0],r.height/S.size[1]),x=r.left+(r.width-S.size[0]*u)/2,y=r.top+(r.height-S.size[1]*u)/2,t=S.text,rem=parseFloat(getComputedStyle(root).fontSize)/16;goal=from=[x,y,u];near.classList.remove('flat');
 const f=clamp(t.w*u/14.5,0,26)*Math.max(1,rem);nt.style.cssText=`left:${x+t.x*u}px;top:${y+t.y*u}px;width:${t.w*u}px;height:${t.h*u}px;font-size:${f}px`;if(f<15.5||nt.scrollHeight>nt.clientHeight+2||nt.scrollWidth>nt.clientWidth+2){near.classList.add('flat');nt.style.cssText=''}}
function openEnd(){const s={id:'scene',sweep:0,seed:3,t:0,dir:0,h:0,ht:0};show.p=s;show.own=true;show.big=null;show.e=0;show.to=1;nt.style.cssText='';nt.innerHTML='<p id="nh"></p><div></div>';nt.firstChild.textContent=END;nt.lastChild.append(link(PUT),btn('Turn the room back',()=>{shut();P.forEach((p,i)=>{if(on(p))setTimeout(()=>{turn(p,false);save()},still?0:i*60)});said=null;done=false;first=true;words()}));open('one');
 large('scene').then(g=>{if(g&&show.p===s){show.big=g;goal=from=fitStage(g.f);show.dirty=true;s.dir=1;wake()}});$('#nx').focus();wake()}
function closer(dt){if(!show.p)return false;const s=show;let b=false;if(s.own&&step(s.p,dt)){b=true;s.dirty=true}if(!s.own&&(s.p.dir||s.p.m!==s.lm||s.p.t!==s.lt)){s.lm=s.p.m;s.lt=s.p.t;s.dirty=true}
 if(s.e!==s.to){s.e=still?s.to:clamp(s.e+Math.sign(s.to-s.e)*dt/(s.to?.75:.5));b=true;s.dirty=true;if(!s.e&&!s.to){finishShut();return false}}
 if(s.dirty&&goal&&!near.classList.contains('flat')){const e=io5(s.e),[x0,y0,u0]=from,[x1,y1,u1]=goal,u=Math.exp(Math.log(u0)+(Math.log(u1)-Math.log(u0))*e),q=u0===u1?e:(u-u0)/(u1-u0);np.begin(null,clamp(Math.min(innerWidth,innerHeight*1.6)/1500,.62,1.15)*(1+(s.p.still?0:.4)*e),[0,0]);if(s.own?s.big:true)piece(np,s.p,x0+(x1-x0)*q,y0+(y1-y0)*q,u,s.big||{f:s.p.f,im:s.p.im});np.end();s.dirty=false}
 return b}
function shut(){if(!show.p||!show.to)return;show.to=0;root.classList.remove('over');if(show.own){finishShut();return}const o=org(show.p);from=[o[0]-slide.scrollLeft,o[1],o[2]];wake()}
function finishShut(){const p=show.p;show.p=null;show.to=0;if(p&&p.id==='sheet'){turn(by.menu,false)}if(np){if(show.big)np.drop(show.big.im);if(p&&!show.own)parts(p).forEach(o=>o.im&&np.drop(o.im))}show.big=null;for(const i in got)delete got[i];if(all)wake();if(near.open)near.close();root.classList.remove('over');if(pushed){pushed=false;try{history.back()}catch(e){}}
 if(p&&p.btn){const b=$('#acts button');if(document.activeElement===document.body)(b||p.btn).focus({preventScroll:true})}}
addEventListener('popstate',()=>{if(pushed){pushed=false;if($('#words').open)$('#words').close();else shut()}});
near.addEventListener('cancel',e=>{e.preventDefault();shut()});$('#nx').onclick=shut;
near.addEventListener('click',e=>{if(!e.target.isConnected||e.target.closest('a,button'))return;if(show.own){if(show.p.id==='sheet'){const r=near.classList.contains('flat')?nt.getBoundingClientRect():(()=>{const[x,y,u]=goal,s=ROOM.sheet.size;return{left:x,top:y,right:x+s[0]*u,bottom:y+s[1]*u}})();if(e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom)return}shut();return}
 const p=show.p,[x,y,u]=goal,b=p.f.box;if(e.clientX>x+b[0]*u&&e.clientX<x+b[2]*u&&e.clientY>y+b[1]*u&&e.clientY<y+b[3]*u){turn(p,!on(p));save();nearText()}else if(!nt.contains(e.target))shut()});

/* ---------------------------------------------------------------- the room as text */
const dl=$('#words dl'),row=(n,t,a)=>{const x=document.createElement('dt'),y=document.createElement('dd');x.textContent=n;y.textContent=t;if(a){y.append(document.createElement('br'),link(a))}dl.append(x,y)};
row('Company','A dinner in London, March 2027, for fifteen people at one table.');for(const[i,l]of Object.entries(SAY))if(by[i]&&i!=='menu')row(NAME[i],l[0],l[1]);row('Menu',MENU.line);
$('#more').onclick=()=>{$('#words').showModal();try{history.pushState({near:1},'');pushed=true}catch(e){}};const wc=()=>$('#words').close();$('#words button').onclick=wc;$('#words').onclick=e=>{if(e.target===e.currentTarget)wc()};$('#words').addEventListener('close',()=>{if(pushed){pushed=false;try{history.back()}catch(e){}}});

/* ---------------------------------------------------------------- start */
P.forEach(p=>{p.tt=ROOM.pieces.find(q=>q.id===p.id).t;const b=p.btn=document.createElement('button');b.type='button';b.p=p;b.textContent=NAME[p.id]||p.name;if(p.id==='menu')b.setAttribute('aria-haspopup','dialog');else b.setAttribute('aria-pressed',p.t>0);
 b.addEventListener('focus',()=>{if(b.matches(':focus-visible')&&fr==='phone'){const t=target(p),m=t[0]+t[2]/2,n=stops.reduce((k,s,i)=>Math.abs(s+W/2-m)<Math.abs(stops[k]+W/2-m)?i:k,0);slide.scrollTo({left:stops[n]})}})});
$('#keys').append(...P.slice().sort((a,b)=>(a.desktop.x+a.f.box[0])-(b.desktop.x+b.f.box[0])).map(p=>p.btn));
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth===W&&innerHeight===H)return;if(show.p){const p=show.p;layout();np.size(innerWidth,innerHeight,innerWidth<700?3e6:6e6);if(p.id==='sheet')placeSheet();else if(p.id==='scene')goal=from=fitStage(show.big?show.big.f:p.f);else goal=fitNear(p);show.dirty=true;wake()}else layout()},90)});
if(every())done=true;
(async()=>{pr=Printer(cv);if(P.some(p=>p.t>0))await script('ornate.js');
 await Promise.all(ALL.flatMap(p=>parts(p).map(o=>load(p.t>0&&window.ORNATE?ORNATE[p.pic||o.id]:FIRST[o.id]).then(i=>{if(i)i.few=true;o.im=i}))));window.FIRST=window.ORNATE=null;
 ready=true;words();layout();root.dataset.ready=1;
 /* said once, quietly: the bell lifts by itself, if it is in view and nobody has touched anything yet */
 setTimeout(()=>{if(first&&!still&&!near.open&&by.bell&&fr!=='phone'){by.bell.m=.001;wake()}},1400)})();
window.room={P,by,touch,turn,hit,openNear,openMenu,openEnd,shut,target,slide,geo:()=>({W,H,sc,ox,oy,pad,stops,at,fr,capH,bt}),state:()=>({fr,sc,at,busy:!!raf,frames:pr.frames,flat:pr.flat,turned:turned().map(p=>p.id),waiting:Z.filter(few).map(p=>p.id),open:near.open}),cost:()=>{const c=cost.slice().sort((a,b)=>a-b);cost=[];return{n:c.length,mid:c[c.length>>1],worst:c[c.length-1]}},freeze:q=>{P.forEach(p=>{p.t=q;p.dir=0;p.h=p.ht=0;if(p.id==='clock')p.m=p.mt=q});redo()}};
})();

/* a ring round what has focus is for the keyboard only */
addEventListener('keydown',e=>{if(e.key==='Tab'||e.key.startsWith('Arrow'))document.documentElement.classList.add('tabbing')},true);addEventListener('pointerdown',()=>document.documentElement.classList.remove('tabbing'),true);
