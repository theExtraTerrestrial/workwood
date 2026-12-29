/* ---------- the star chart (design/round139.html) ----------
   A wheel with six figures on it: a project is a constellation, its sessions the stars in it. Pointing at one draws its figure, a
   click turns the wheel until its page stands beside it. Profiles are the ruled lines in the upper left, the two instruments
   beside the wheel keep the time, and the index on the rim shows where the sun stands today. Parchment by day; by night an opening
   onto the sky. The star in the middle is the way into a game: a constellation drawn in one stroke (ui/puzzles.js). What is
   found takes its place on the chart, quietly, and lays a fifth of a sign in gold on the rim.
   What it is made of is painted in ui/painter.js, off to the side; the first time, the chart puts itself together as the pieces come.
   E is the stage (STAGE in scenes.js); place says where this one is: wall, home, session, or thumb for a small picture. */
window.Chart=(()=>{
const {TAU,PI,clamp,ss,mix,hash,ns,FIG,INK,WORD,IN,EN,starry,PLAN,dayOf,deg,planet,P0,solIndex,T0,gearP,driven}=Painter.art;
const starDay=m=>{const d=(Math.floor(Date.now()/864e5)*864e5-Date.UTC(2000,0,1,12))/864e5;return (280.46+.98564736*d+m*.25068448-270)*PI/180};
const minute=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),roman=n=>['','x','xx','xxx'][n/10|0]+['','i','ii','iii','iv','v','vi','vii','viii','ix'][n%10];
const REALN=Stars.REAL.length,FS=.056;

/* what was painted before, so that coming back shows it at once; and where the clockwork stands */
const KEPT=Painter.shelf(6e7),CK={mins:null,turn:0},GLINTS=[...Array(34)].map((_,i)=>{const a=hash(i,1,77)*TAU,q=Math.sqrt(hash(i,2,77))*.86;return [Math.cos(a)*q,Math.sin(a)*q,hash(i,3,77),i%4?'226,234,255':'255,222,180',1-.62*clamp((q-.72)/.18)]});
return Object.assign(function(E,place){
const HOME=place==='home'||place==='session',WALL=place==='wall',TOP=WALL?46:0,BOT=WALL?110:0;
/* w and h are the part between the Wall's top row and its cards; the page itself is as large as the window */
let X=E.X,w=E.w,h=E.h-TOP-BOT,Z=X.getTransform().a;
let L=null,soon=null,cogs=[],cogK=1,stars=[],spot=null,lit=FIG.map(()=>0),mk=[],open=null,V=null,turn=0,ro=0,sunA=P0,sunK=1,pageK=0,held=null,rimK=0,rimOn=0;
let NOW,SUN,SIGN,AT,PHASE;
/* where the sun, the moon and the planets stand today */
function heavens(){NOW=new Date();const d=(NOW-Date.UTC(2000,0,1,12))/864e5,g=(357.529+.98560028*d)*PI/180,D0=dayOf(+NOW);SUN=deg(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g));SIGN=SUN/30|0;
 AT=PLAN.map(n=>{const p=planet(n,D0);return {n,l:n==='sun'?SUN:p[0]}});PHASE=deg(AT[1].l-AT[0].l)}
heavens();
const MODES=['paper','auto','night'],modeOf=()=>{const m=localStorage.getItem('ww.chart');return MODES.includes(m)?m:'auto'},lightNow=()=>document.documentElement.dataset.theme==='light';
let mode=WALL?modeOf():'auto',needle=MODES.indexOf(mode);const inkNow=()=>mode==='auto'?(lightNow()?'paper':'night'):mode;/* the ink on the page: it changes once the page for it is painted */let theme=inkNow();
const C=()=>INK[theme],narrow=()=>w<760,ez=k=>E.still?1:k,PF=()=>HOME?[]:E.PF,short=n=>n.length>18?n.slice(0,17)+'…':n;
/* games can be put away in Settings: then the star in the middle is only drawn, and nothing found shows */
const ON=()=>!HOME&&(E.host.games?.()??true);
/* ---- the wheel at rest, and turned to a project: larger, drawn aside, so that the page has room. On Home it rises behind the cards, as a horizon ---- */
const zoom=()=>1.45,rest=()=>{if(HOME)return {x:w/2,y:h*1.04,R:Math.min(w*.5,h*.8)};if(narrow())return {x:w/2,y:h*.4,R:w*.47};const R=Math.min(h*.475,w*.33),y=h*.5,cy=h-164-y;return {x:Math.max(w*.55,clamp(w*.04,24,64)+372+Math.sqrt(Math.max(0,R*R-cy*cy))),y,R}},aside=()=>{const r=rest();return narrow()?{x:w/2,y:h*.06,R:r.R*1.25}:{x:w*.5+r.R*zoom(),y:h*.5,R:r.R*zoom()}},face=()=>narrow()?PI/2:PI;
/* the figures ride on the wheel but stay upright */
const TILT=[-.1,.05,.1,-.06,.08,-.04],SLOT=[0,2,3,4,5,1],where=i=>{const a=SLOT[i]*TAU/6+turn;return [V.x+Math.cos(a)*V.R*.57,V.y+Math.sin(a)*V.R*.585]},size=()=>V.R/425,spotOf=(i,[x,y])=>{const [a,b]=where(i),s=size(),c=Math.cos(TILT[i]),q=Math.sin(TILT[i]);return [a+(x*c-y*q)*s,b+(x*q+y*c)*s]};
const near=(a,to)=>a+((to-a+PI)%TAU+TAU)%TAU-PI;
/* a line drawn with a quill, cheap enough for every frame: it swells and thins along the way */
function quillLine(a,b,c,d,lw,seed){const L=Math.hypot(c-a,d-b)||1,n=-(d-b)/L,m=(c-a)/L,N=7,o=[],u=[];for(let i=0;i<=N;i++){const t=i/N,q=(ns(t*3,seed,31)-.5)*1.500,v=lw*(.42+.26*ns(t*2.500+5,seed,33))*(i&&i<N?1:.75);o.push([mix(a,c,t)+n*(q+v),mix(b,d,t)+m*(q+v)]);u.unshift([mix(a,c,t)+n*(q-v),mix(b,d,t)+m*(q-v)])}X.beginPath();for(const [i,p] of [...o,...u].entries())X[i?'lineTo':'moveTo'](...p);X.closePath();X.fill()}
/* ---- what lies over the canvas, on the Wall only ---- */
const box=document.createElement('div');box.className='ch-box';
if(WALL){box.innerHTML=`<section class="ch-folio" aria-label="The project's sessions"></section>
<div class="ch-strip" role="slider" tabindex="0" aria-label="Parchment or night" aria-valuemin="0" aria-valuemax="2"></div><div class="ch-dialsay"></div>
<button class="ch-gilt" aria-label="Gold signs" hidden><svg viewBox="0 0 32 32" aria-hidden="true"><path class="g" d="M16 3A13 13 0 0 1 27.26 22.5L22.93 20A8 8 0 0 0 16 8Z"/><circle cx="16" cy="16" r="13"/><circle cx="16" cy="16" r="8"/><path d="M16 3V8M27.26 9.5L22.93 12M27.26 22.5L22.93 20M16 29V24M4.74 22.5L9.07 20M4.74 9.5L9.07 12"/></svg></button><div class="ch-giltsay"></div>
<section class="ch-play" aria-label="Connect the stars"><div aria-live="polite"></div><footer><button data-p="back">Take back</button><button data-p="over">Start over</button><button data-p="out"></button></footer></section>`;E.cv.after(box)}
const $=q=>box.querySelector(q),cap=WALL?E.caption('sky',own):null;if(cap){box.append(cap.el);cap.after=()=>{if(game!=null)tale()}}
/* ---- found: a real one has its place between the projects, small and quiet, an invented one only on the rim ---- */
const FIND=[...Stars.REAL,...Stars.SECRET].map(o=>({...o,a:0,show:0}));
/* pend: found, and still on its way to its place */
let pend=null,pendGold=0,gild=0,goldK=Stars.gold?1:0,fly=null,wholeK=0,heartK=0;
const total=()=>ON()?Stars.total()-(pend?pendGold:0):0,findAt=o=>{const c=Math.cos(turn),q=Math.sin(turn);return [V.x+(o.x*c-o.y*q)*V.R,V.y+(o.x*q+o.y*c)*V.R]};
gild=total();for(const o of FIND)o.a=ON()&&(Stars.own.includes(o.k)||Stars.all())?1:0;
/* the gold on the rim, as far as it reaches. While a leaf is being laid, light runs along its edge */
function goldNow(dt){const n=total();gild=Math.abs(n-gild)<.004?n:mix(gild,n,1-Math.exp(-dt*(n-gild>3?2.6:1.7)));goldK=go(goldK,Stars.gold?1:0,1-Math.exp(-dt*5))}
function gilded(S,al){const n=total();if(gild<.01||goldK*al<.01)return;const a=-PI/2,b=a+Math.min(60,gild)*TAU/60,R=V.R;X.save();X.globalAlpha=goldK*al;X.beginPath();if(gild>=60){X.arc(0,0,R,0,TAU);X.moveTo(R*.905,0);X.arc(0,0,R*.905,0,TAU,true)}else{X.arc(0,0,R,a,b);X.arc(0,0,R*.905,b,a,true);X.closePath()}X.save();X.clip();X.drawImage(L.got.rimAu,-S/2,-S/2,S,S);X.restore();X.strokeStyle=`rgba(${theme==='night'?'14,10,20':'60,34,12'},.75)`;X.lineWidth=1.2;X.stroke();
 const v=clamp(Math.abs(n-gild)*2);if(v>.02){const q=R*.952,x=Math.cos(b)*q,y=Math.sin(b)*q,g=X.createRadialGradient(x,y,0,x,y,R*.12);g.addColorStop(0,`rgba(255,244,200,${.95*v})`);g.addColorStop(.3,`rgba(255,214,120,${.5*v})`);g.addColorStop(1,'rgba(255,200,90,0)');X.fillStyle=g;X.beginPath();X.arc(x,y,R*.12,0,TAU);X.fill()}X.restore()}
function shape(P,E,x,y,s,lw,r){X.lineWidth=lw;X.beginPath();for(const [a,b] of E){X.moveTo(x+P[a][0]*s,y+P[a][1]*s);X.lineTo(x+P[b][0]*s,y+P[b][1]*s)}X.stroke();X.beginPath();for(const p of P){X.moveTo(x+p[0]*s+r,y+p[1]*s);X.arc(x+p[0]*s,y+p[1]*s,r,0,TAU)}X.fill()}
function finds(dt){const k=C(),night=theme==='night',e=v=>1-Math.exp(-dt*v),z=clamp(V.R/425,.55,1.3),all=ON()&&Stars.all()&&!fly,A=(1-gK)*(1-.5*pageK)*upTo('stars',.55,.8);if(A<.01)return;X.lineCap=X.lineJoin='round';const at=FIND.map(findAt),s=V.R*FS;
 /* every constellation's stars are part of the sky, and nothing tells the found from the rest */
 X.globalAlpha=A*(night?.62:.5);X.fillStyle=`rgb(${night?'200,214,246':k.ink})`;X.beginPath();FIND.forEach((o,i)=>o.p.forEach((p,n)=>{const x=at[i][0]+p[0]*s,y=at[i][1]+p[1]*s,r=(.95+hash(i,n,63)**2*1.1)*z;X.moveTo(x+r,y);X.arc(x,y,r,0,TAU)}));X.fill();
 /* the lines of those you have found, drawn from star to star */
 FIND.forEach((o,i)=>{const got=i<REALN?ON()&&Stars.own.includes(o.k)&&pend!==o.k:all;o.a=fly?.o===o?0:mix(o.a,got?1:0,e(3));o.show=mix(o.show||0,0,e(.55));const u=Math.min(1,Math.max(heartK,o.show))*o.a*(1-pageK);if(u<.02)return;const [x,y]=at[i];X.strokeStyle=`rgb(${i>=REALN?(night?k.gold:'150,100,20'):night?'176,196,236':k.ink})`;X.globalAlpha=A*Math.min(1,u*1.6)*.75;X.lineWidth=1.1*z;X.beginPath();for(const [a,b] of o.e){const p=o.p[a],q=o.p[b];X.moveTo(x+p[0]*s,y+p[1]*s);X.lineTo(x+mix(p[0],q[0],u)*s,y+mix(p[1],q[1],u)*s)}X.stroke()});
 X.globalAlpha=1}
/* on its way: it shrinks as it goes, and cools from gold to the colour of the others */
function flight(dt){if(!fly)return;const f=fly,k=C(),night=theme==='night';f.t+=dt;const u=ss(.15,1.75,f.t),z=clamp(V.R/425,.55,1.3);let to;if(f.o)to=findAt(f.o);else{const a=ro-PI/2+(Stars.total()-.5)*TAU/60;to=[V.x+Math.cos(a)*V.R*.952,V.y+Math.sin(a)*V.R*.952]}
 const lift=Math.sin(u*PI)*V.R*.08,x=mix(V.x,to[0],u),y=mix(V.y,to[1],u)-lift,s=mix(V.R*.7,V.R*(f.o?FS:.02),1-(1-u)**1.8),end=f.o?0:Stars.gold?ss(.85,1,u):ss(.1,.6,u),c=night?k.gold:k.red;X.strokeStyle=X.fillStyle=`rgb(${c})`;X.lineCap='round';if(night){X.globalAlpha=.18*(1-u);shape(f.P.map(p=>[p[0]/.7,p[1]/.7]),f.E,x,y,s,9*z,0)}X.globalAlpha=1-end;shape(f.P.map(p=>[p[0]/.7,p[1]/.7]),f.E,x,y,s,mix(3.4,1.4,u)*z,mix(6.5,2.2,u)*z);X.globalAlpha=1;
 if(u>=1){if(f.o){f.o.a=1;f.o.on=1;f.o.show=1.6}const more=f.more;fly=pend=null;giltUi();if(E.still)setTimeout(E.wake,30);const n=total();if(more&&Stars.gold&&n%5===0)E.host.say(n===60?'The whole zodiac is gold':EN[n/5-1]+' is gold')}}
/* ---- everything that does not move is painted once, by the painter, piece by piece ----
   L is the set of pieces on show, soon the one that is still being painted to take its place. The first set shows as it grows */
let base=null,baseOf='',last='',snap=null,xf=0,off=false;
const sheets=key=>({key,got:{},at:place==='thumb'?{all:-9}:{},figs:FIG.map(()=>({ink:null,wash:null})),full:false,used:true,r0:rest(),jobs:[],all(){return [...Object.values(this.got),...this.figs.flatMap(f=>[f.ink,f.wash])].filter(Boolean)}});
let ready;const isReady=new Promise(r=>ready=r);
const quit=q=>{if(q)for(const j of q.jobs)j.cancel()};
function paint(){const night=inkNow()==='night',key=[w,h,E.h,Z,night,HOME,NOW.toDateString()].join();if(L?.key===key){quit(soon);soon=null;return lay()}if(soon?.key===key)return;quit(soon);soon=null;
 const was=KEPT.get(key);if(was){show(was);return ready()}
 const q=sheets(key);if(L?.full)soon=q;else{quit(L);if(L)q.at=L.at;L=q;theme=night?'night':'paper';fit();lay()}
 const j=Painter.run('chart',{w,h:E.h,Z,night,HOME,narrow:narrow(),TOP,BOT,r0:q.r0,AT,SUN,PHASE},(n,c)=>{q.got[n]=c;if(q===L&&!E.still)E.wake()});q.jobs.push(j);
 j.done.then(()=>{if(j.off||off)return;q.full=true;if(place!=='thumb')KEPT.put(key,q);if(q===soon)show(q);else if(E.still&&place!=='thumb'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)E.cv.animate?.({opacity:[.2,1]},260);engraved(q);ready();E.wake()})}
/* a set that is ready takes the place of the one before, which fades over it if it is only the ink that changed */
function show(q){if(L&&L!==q){if(L.full&&!E.still&&V&&!HOME&&L.r0.R===q.r0.R){snap=document.createElement('canvas');snap.width=E.cv.width;snap.height=E.cv.height;snap.getContext('2d').drawImage(E.cv,0,0);xf=1}quit(L);L.used=false}
 soon=null;L=q;q.used=true;q.at={all:-9};theme=q.key.split(',')[4]==='true'?'night':'paper';fit();lay();engraved(q)}
/* the figures come after everything else: nobody sees one before pointing at it */
function engraved(q){if(HOME||place==='thumb')return;const s=q.r0.R/425,fz=Math.min(Z,1.5),night=theme==='night';q.figs.forEach((f,i)=>{if(!f.wash)q.jobs.push(Painter.run('figure',{i,night,s,fz},(n,c)=>{f[n]=c;if(lit[i]>.01)E.wake()}))})}
/* the wheels of the works, each where it stands: which picture, its middle, its size, how it is turned, and when it is put in */
function fit(){cogs=[];if(narrow()||HOME)return;const r0=L.r0,R=r0.R,H=R*.575,M=H*.975/96,A=[r0.x-R*1.49,r0.y+R*.073],B=[r0.x+R*1.58,r0.y-R*.107],main=()=>CK.mins*TAU/96-CK.turn*1.6,put=(c,[x,y],q,a,al,o)=>cogs.push({c,x,y,q,a,al,o,n:cogs.length});
 const chain=(al,at,ang,list)=>{let N0=96;for(const [N,dir] of list){const D=(N0+N)*M,to=[at[0]+Math.cos(dir)*D,at[1]+Math.sin(dir)*D],n0=N0,g0=ang;ang=()=>driven(g0(),n0,N,dir);put(''+N,to,(N+2)*M,ang,al,dir);at=to;N0=N}};
 chain('L',A,main,[[28,50*PI/180],[44,-8*PI/180]]);chain('E',B,()=>main()+1,[[28,130*PI/180],[44,188*PI/180]]);
 put('plate',A,H,()=>0,'L',PI);put('cog',A,H,main,'L',PI);put('rete',A,H,()=>starDay(CK.mins)-CK.turn*1.6,'L',PI);put('dial',B,H,()=>0,'E',0);put('cog',B,H,()=>main()+1,'E',0)}
/* how far a piece is in its place, 0 to 1: it waits for its turn, and for the painter */
const is=n=>!!L.got[n],came=(n,turn=0,long=.6)=>{if(L.at.all!=null)return 1;if(E.still)return L.full?1:0;const a=L.at[n]??=Math.max(turn,T0now);return ss(0,long,T0now-a)},piece=(n,turn,long,as=n)=>is(n)?came(as,turn,long):0,upTo=(n,turn,long)=>L.at.all!=null||E.still?1:ss(turn,turn+long,T0now);
let T0now=0;const DONE=3.2;
/* where the parts over the canvas stand */
function lay(){if(!WALL)return;box.style.cssText=`top:${TOP}px;height:${h}px`;box.dataset.ink=E.root.dataset.ink=theme;const st=box.style,[mx,my]=rowsEnd(),M=clamp(w*.04,24,64);st.setProperty('--mx',mx+26+'px');st.setProperty('--ft',(narrow()?h*.4:my+30)+'px');st.setProperty('--fw',(narrow()?w-32:w*.5-M-24)+'px');E.root.style.setProperty('--ckx',M+'px');E.root.style.setProperty('--cky',TOP+my+26+'px');
 const [dx,dy]=dialAt(),b=$('.ch-strip').style,gx=dx-SW/2-34;b.left=dx-SW/2+'px';b.top=dy-20+'px';b.width=SW+'px';const q=$('.ch-gilt').style,z=$('.ch-giltsay').style;q.left=gx-18+'px';q.top=dy-18+'px';z.left=gx-152+'px';z.top=dy+(narrow()?60:20)+'px';$('.ch-dialsay').style.cssText=`left:${Math.min(dx-85,w-176)}px;top:${dy+56}px`}
/* a toothed bar of brass that slides through two brackets: day, both, night. A small wheel under it turns as it moves, and the red mark says which one is on */
const SC=.62,SW=150*SC,GAP=66*SC,dialAt=()=>narrow()?[w-66,30]:[w-84,36];let pull=null,dialOn=0,dialK=0;
function dial(){const SW=150,GAP=66,k=C(),night=theme==='night',[x,y]=dialAt(),H=20,N=16,M=1.95,rp=N*M,pit=TAU*M,to=['paper','auto','night'].indexOf(mode);needle=pull!=null?pull:Math.abs(needle-to)<.002?to:mix(needle,to,ez(.16));const off=-needle*GAP,L=-GAP*1.5,W=GAP*5,ink=a=>`rgba(${k.ink},${a})`,line=ink(night?.8:.72),flat=night?'rgb(50,48,68)':'rgb(229,207,158)',brass=()=>flat;
 X.save();dialK=mix(dialK,dialOn||pull!=null||$('.ch-strip').matches(':focus-visible')||$('.ch-dialsay').classList.contains('on')?1:0,ez(.14));X.globalAlpha=(1-pageK)*mix(.5,1,dialK)*upTo('dial',1.2,.6);X.translate(x,y);X.scale(SC,SC);X.lineCap=X.lineJoin='round';
 const py=H+1.25*M+rp;X.save();X.translate(0,py);X.rotate(-PI/2+(L+pit*(T0+.5)+off)/rp-T0*TAU/N);X.strokeStyle=line;X.lineWidth=1;X.fillStyle=brass(-rp,rp);const G=gearP(N,M,rp*.6);X.fill(G);X.stroke(G);for(let i=0;i<4;i++){X.rotate(TAU/4);X.beginPath();X.rect(rp*.16,-1.6,rp*.48,3.2);X.fill();X.stroke()}X.beginPath();X.arc(0,0,rp*.22,0,TAU);X.fill();X.stroke();X.restore();
 X.save();X.beginPath();X.rect(-SW/2,-H-4,SW,H*2+12);X.clip();X.translate(off,0);X.beginPath();X.moveTo(L,-H);X.lineTo(L+W,-H);X.lineTo(L+W,H);for(let q=L+Math.floor(W/pit)*pit;q>=L-.1;q-=pit)for(const [t,d] of [[.6,0],[.43,2.4*M],[.17,2.4*M],[0,0]])X.lineTo(q+pit*t,H+d);X.closePath();X.fillStyle=brass(-H,H);X.fill();X.strokeStyle=line;X.lineWidth=1.1;X.stroke();X.lineWidth=.7;X.beginPath();for(const q of [-H+3.5,H-3.5]){X.moveTo(L,q);X.lineTo(L+W,q)}X.stroke();
 /* the three signs, cut into it in line */
 X.strokeStyle=X.fillStyle=line;X.lineWidth=1.5;const ray=(q,a,b)=>{for(let i=0;i<12;i++){const u=i*TAU/12+TAU/24;if(Math.cos(u)<a||Math.cos(u)>b)continue;X.beginPath();X.moveTo(q+Math.cos(u)*9,Math.sin(u)*9);X.lineTo(q+Math.cos(u)*13,Math.sin(u)*13);X.stroke()}};
 X.beginPath();X.arc(0,0,6,0,TAU);X.stroke();ray(0,-2,2);X.beginPath();X.arc(GAP,0,6,PI/2,PI*1.5);X.stroke();ray(GAP,-2,0);X.beginPath();X.arc(GAP,0,8,-PI/2,PI/2);X.closePath();X.fill();X.beginPath();X.arc(GAP*2,0,10,.42*PI,1.5*PI);X.bezierCurveTo(GAP*2-7,-5,GAP*2-6,6,GAP*2+Math.cos(.42*PI)*10,Math.sin(.42*PI)*10);X.fill();
 X.fillStyle=line;for(const q of [-.5,.5,1.5,2.5]){starry(X,q*GAP,0,4,5,1.4);X.fill()}X.restore();
 /* the brackets */
 for(const d of [-1,1]){const q=d*SW/2,g=X.createLinearGradient(q,0,q-d*13,0);g.addColorStop(0,'rgba(20,10,4,.22)');g.addColorStop(1,'rgba(20,10,4,0)');X.fillStyle=g;X.fillRect(Math.min(q,q-d*13),-H,13,H*2);X.beginPath();X.roundRect(q-5,-H-6,10,H*2+14,3);X.fillStyle=brass(-H-6,H+8);X.fill();X.strokeStyle=line;X.lineWidth=1.2;X.stroke();X.fillStyle=line;for(const v of [-H-1,H+3]){X.beginPath();X.arc(q,v,1.5,0,TAU);X.fill()}}
 X.fillStyle=line;X.beginPath();X.moveTo(-6,-H-9);X.lineTo(6,-H-9);X.lineTo(0,-H+1);X.fill();X.restore()}
/* ---- profiles ---- */
const FS0=()=>narrow()?15:17,moonR=()=>28,LEN=()=>narrow()?84:128,moonAt=i=>[narrow()?16:clamp(w*.04,24,64),(narrow()?24:36)+i*(narrow()?22:27)],nameW=()=>{X.font=`400 ${FS0()}px Almendra,serif`;return Math.max(0,...PF().map(p=>X.measureText(short(p.n)).width))+14},rowsEnd=()=>{const [x,y]=moonAt(PF().length-1);return [x+nameW()+LEN()+58,y]};
/* a profile: its name, a ruled line inked as far as what is left of it, and the number. Used up, the line is empty and red, with the time it comes back. The mark on it is a star while a session of it is working */
function row(i,v,t){const k=C(),p=PF()[i],f=E.left(p),out=f<=0,[x,y]=moonAt(i),a=x+nameW(),L=LEN(),q=y-5.500,ink=n=>`rgba(${out?theme==='night'?'255,146,120':k.red:k.ink},${n})`,c=X,busy=!out&&E.S.some(q=>q.st==='work'&&q.pf===i);c.save();c.font=`400 ${FS0()}px Almendra,serif`;c.fillStyle=ink(mix(.78,1,v));c.fillText(short(p.n),x,y);
 c.strokeStyle=ink(mix(.5,.8,v));c.lineWidth=1;c.beginPath();c.moveTo(a,q);c.lineTo(a+L,q);for(let n=0;n<=4;n++){c.moveTo(a+L*n/4,q);c.lineTo(a+L*n/4,q+(n%4?3.500:5.500))}c.stroke();
 if(!out){c.lineCap='round';c.strokeStyle=ink(mix(.82,1,v));c.lineWidth=2.6;c.beginPath();c.moveTo(a+1,q);c.lineTo(a+L*f,q);c.stroke()}
 const m=a+L*f;c.beginPath();if(busy){starry(c,m,q,8,6.800+.7*Math.sin(t*1.7+i),2.700)}else c.arc(m,q,3.300,0,TAU);c.fillStyle=out?(theme==='night'?'rgb(20,27,56)':'rgb(232,218,184)'):ink(1);c.fill();if(out){c.strokeStyle=ink(1);c.lineWidth=1.3;c.stroke()}
 c.fillStyle=ink(out?1:mix(.68,1,v));c.fillText(out?p.back||'0%':Math.round(f*100)+'%',a+L+12,y);c.restore()}
/* ---- sessions: each keeps its star while it is there ---- */
function put(){if(HOME){stars=[];return}const was=new Map(stars.map(q=>[q.sid,q])),L=[];
 E.groups().forEach(([p,l],i)=>{const here=l.map(o=>was.get(o.sid)).filter(q=>q?.i===i),used=new Set(here.map(q=>q.j));for(const o of l){const v={sid:o.sid,t:o.t,st:o.st,pf:o.pf,say:o.say||''};let q=was.get(o.sid);if(q?.i===i)Object.assign(q,v);else{let j=0;while(used.has(j))j++;if(FIG[i].o[j]==null)continue;used.add(j);q={...v,i,p,j,a:FIG[i].a[FIG[i].o[j]],x:0,y:0,ph:i*1.3+j*2.1,k:0}}L.push(q)}});stars=L}
const set=()=>{for(const q of stars){[q.x,q.y]=spotOf(q.i,q.a);if(gK>.001&&q.st==='wait'){const a=SLOT[q.i]*TAU/6+.3,d=V.R*(narrow()?.95:1.13);q.x=mix(q.x,V.x+Math.cos(a)*d,gK);q.y=mix(q.y,V.y+Math.sin(a)*d,gK)}}},handS=()=>narrow()?.5:clamp(V.R/425,.8,1.1),handAt=()=>{const d=V.R+42*handS();return [V.x+Math.cos(sunA)*d,V.y+Math.sin(sunA)*d]};
/* where on the rim today is told. Beside a project's page it would stand in the list when the window is tall: there the rim turns
   until the hand and its words are above the list */
const sunTo=()=>{if(open==null||narrow())return P0;const A=aside(),hs=clamp(A.R/425,.8,1.1),d=A.R+42*hs,top=rowsEnd()[1]+36,M=clamp(w*.04,24,64),edge=M-8+Math.min(590,w*.5-M-24);X.font='400 18px Almendra,serif';
 if(A.y+Math.sin(P0)*d<=top||A.x+Math.cos(P0)*d-50*hs-X.measureText('Sol in '+IN[SIGN]).width>edge+14)return P0;return -PI+Math.min(PI*.42,Math.asin(clamp((A.y-top)/d)))};
const go=(a,b,k,near=.0015)=>Math.abs(b-a)<near?b:mix(a,b,k);
/* the page, the works, the sky and the rim. The first time the leaf comes up, the circles are drawn from the pole outward, the sky and the rim
   settle on them, and the works are put together wheel by wheel: each slides in from outside and turns until its teeth meet */
function under(S){const {got}=L,k=C(),P=piece('page',0,.5),put=(n,a,al)=>{if(al<.004)return;X.save();X.translate(V.x,V.y);X.rotate(a);X.globalAlpha=al;X.drawImage(got[n],-S/2,-S/2,S,S);X.restore()},leaf=()=>{if(P<1){X.globalAlpha=1;X.fillStyle=`rgb(${k.a.map((v,i)=>(v+k.b[i])/2|0)})`;X.fillRect(0,-TOP,w,E.h)}if(P>0){X.globalAlpha=P;X.drawImage(got.page,0,-TOP,w,E.h)}X.globalAlpha=1};
 leaf();if(pageK<.99)for(const c of cogs){const u=piece(c.c,.5+c.n*.09,.75,'cog'+c.n);if(!u)continue;const v=1-u;X.save();X.globalAlpha=Math.min(1,u*1.6)*(1-pageK)*.66*(1-.35*gK)*(c.al==='L'?cogK:1);X.translate(c.x+Math.cos(c.o)*v*c.q*.55,c.y+Math.sin(c.o)*v*c.q*.55);X.rotate(c.a()+v*v*1.1*(c.n%2?-1:1));X.drawImage(got[c.c],-c.q*1.05,-c.q*1.05,c.q*2.1,c.q*2.1);X.restore()}
 if(cogs.length&&pageK<.99){const r=L.r0;if(is('disc')&&V.x===r.x&&V.y===r.y&&V.R===r.R)X.drawImage(got.disc,V.x-V.R-1,V.y-V.R-1,V.R*2+2,V.R*2+2);else{X.save();X.beginPath();X.arc(V.x,V.y,V.R,0,TAU);X.clip();leaf();X.restore()}}
 const night=theme==='night',sky=piece('sky',.35,.8),rim=piece('rim',.55,.8),deep=night?piece('cosmos',.3,1):0;if(night){put('cosmos',turn*.55,deep*(1-.4*gK));put('body',0,piece('body',.45,.8))}
 put('sky',turn,sky*(1-.62*gK));put('rim',ro,rim);
 /* the compass at work: gone once what it stands for has come */
 if(L.at.all==null)[.3,.6,.905,.965,1].forEach((q,i)=>{const u=upTo('hoop',.08+i*.11,.75),v=u*(1-(i<2?night?deep:sky:rim));if(v<.01)return;X.globalAlpha=v*(1-gK*.6);X.strokeStyle=`rgba(${k.ink},.6)`;X.lineWidth=1.2;X.beginPath();X.arc(V.x,V.y,V.R*q,-PI/2,-PI/2+TAU*u);X.stroke()});
 X.globalAlpha=1;if(is('rimAu')){X.save();X.translate(V.x,V.y);X.rotate(ro);gilded(S,piece('rimAu',.9,.6));X.restore()}}
function draw(t,dt){const k=C(),ink=a=>`rgba(${k.ink},${a})`,P=HOME?[]:E.groups(),e=v=>1-Math.exp(-dt*v),T=open!=null?aside():rest();
 /* the wheel goes to where it should be; a hand on it goes first */
 V||={...T};const g=e(4.2);V.x=go(V.x,T.x,g,.04);V.y=go(V.y,T.y,g,.04);V.R=go(V.R,T.R,g,.04);if(!held)turn=go(turn,near(turn,open!=null?face()-SLOT[open]*TAU/6:game!=null?PI/2+game*PI/6:0),e(3.6));gK=go(gK,game!=null?1:0,e(4));pageK=go(pageK,open!=null?1:0,e(5));{const to=sunTo(),was=sunA;sunA=go(sunA,to,e(4.2));ro=go(ro+sunA-was,sunA-(SUN*PI/180-PI/2),e(1.6));sunK=1-ss(.02,.12,Math.abs(to-sunA))}
 /* on Home the wheel rises the first time, turning until today stands at the hand */
 if(place==='home'){const u=L.at.all!=null||E.still?1:clamp((T0now-(L.at.rim??T0now))/2.6),v=(1-u)**3;V.y=T.y+T.R*.7*v;turn=-1.2*v;ro=P0-(SUN*PI/180-PI/2)+1.9*v}set();
 T0now+=E.still?0:dt;if(L.full&&L.at.all==null&&T0now>DONE&&Object.values(L.at).every(a=>T0now-a>(place==='home'?2.7:1.2)))L.at={all:-9};
 const s=size(),S=V.R*2.16;CK.turn=turn;cogK=go(cogK,cap?.shown?.35:1,e(4));rimK=mix(rimK,rimOn||held?1:0,e(5));
 {const to=minute();CK.mins??=to;const gap=to-CK.mins;CK.mins=Math.abs(gap)<.002||gap<-60?to:CK.mins+gap*(gap>1.5?1-Math.exp(-dt*1.5):1-Math.exp(-dt*9))}goldNow(dt);
 /* while the wheel stands still, everything up to the rim is one picture */
 const now=[V.x,V.y,V.R,turn,ro,gK,pageK,cogK,CK.mins,gild,goldK,total(),L.key].join(),done=L.at.all!=null;X.globalAlpha=1;/* what moves need not be drawn with the finest care */X.imageSmoothingQuality=E.still||place==='thumb'?'high':'low';
 if(done&&place!=='thumb'&&baseOf!==now&&last===now){const W=Math.round(w*Z),H=Math.round(E.h*Z);if(base?.width!==W||base.height!==H){base=document.createElement('canvas');base.width=W;base.height=H}const was=X;X=base.getContext('2d');X.setTransform(Z,0,0,Z,0,TOP*Z);X.imageSmoothingQuality='low';X.lineCap=X.lineJoin='round';under(S);X=was;baseOf=now}last=now;
 if(done&&baseOf===now)X.drawImage(base,0,-TOP,w,E.h);else under(S);
 if(theme==='night'&&is('cosmos')){const a=turn*.55,c=Math.cos(a),q=Math.sin(a),A=came('cosmos')*(1-.4*gK);X.globalAlpha=A;for(const [x,y,p,col,v] of GLINTS){const l=(.35+.65*(.5+.5*Math.sin(t*(.5+p)+p*40)));X.fillStyle=`rgba(${col},${.85*l*v})`;starry(X,V.x+(x*c-y*q)*V.R,V.y+(x*q+y*c)*V.R,4,(1.6+p*2.2)*(.7+.3*l),.7);X.fill()}X.globalAlpha=1}
 const kSun=upTo('sun',1.1,.6),kStars=upTo('stars',.55,.8);if(kSun>0&&!HOME&&(!narrow()||open==null)){X.globalAlpha=kSun;const [x,y]=handAt(),hs=handS();{X.save();X.translate(x,y);X.rotate(sunA+PI);X.scale(hs,hs);solIndex(X,k,theme==='night',rimK,V.R/hs);X.restore()}const E=rowsEnd();X.font='400 18px Almendra,serif';const free=y-50*hs>moonAt(PF().length-1)[1]+10||x-50*hs-X.measureText('Sol in '+IN[SIGN]).width>E[0]+14;if(!narrow()&&(free||rimK>.02)){X.globalAlpha=(free?1:rimK)*kSun*sunK;X.fillStyle=ink(.85);X.font='400 18px Almendra,serif';X.textAlign='right';X.fillText('Sol in '+IN[SIGN],x-50*hs,y-34*hs);X.fillStyle=ink(.7);X.font='400 15px Almendra,serif';{const now=roman((SUN%30|0)+1),was=roman((deg(SUN-.9856)%30|0)+1),x1=x-50*hs,y1=y-15*hs,a=X.measureText(now).width;X.fillText(now,x1,y1);let q=x1-a-6;if(was!==now){const b=X.measureText(was).width;X.globalAlpha=.7*kSun*sunK;X.fillText(was,q,y1);X.strokeStyle=ink(.6);X.lineWidth=1.2;X.beginPath();X.moveTo(q-b-3,y1-3);X.lineTo(q+3,y1-7);X.stroke();X.globalAlpha=(free?1:rimK)*kSun*sunK;q-=b+6}X.fillText('gradus',q,y1)}X.globalAlpha=1;X.textAlign='left'}}
 lit=lit.map((v,i)=>mix(v,spot?.i===i||open===i?1:0,e(6)));const any=Math.max(...lit,heartK*.7);X.lineCap='round';
 finds(dt);wholeK=mix(wholeK,total()>=60&&!fly&&Stars.gold?1:0,e(2));heartK=mix(heartK,spot?.game?1:0,e(8));if(gK<.99&&pageK<.99&&!HOME)heart(heartK,wholeK);const G=1-gK;if(G>.01)FIG.forEach((F,i)=>{const [x,y]=where(i),on=lit[i],has=!!P[i],back=1-.55*(any-on);X.save();X.translate(x,y);X.rotate(TILT[i]);const f=L.figs[i];if(f?.wash&&on>.004){X.globalAlpha=on;X.drawImage(f.wash,-150*s,-110*s,300*s,220*s);X.globalAlpha=has?mix(0,theme==='night'?.78:.96,on):0;X.drawImage(f.ink,-150*s,-110*s,300*s,220*s)}X.restore();
  if(!has)return;const kl=upTo('fig',.75+SLOT[i]*.1,.8);if(kl<.01)return;const A=F.a.map(a=>spotOf(i,a));X.globalAlpha=back*G*Math.min(1,kl*2);X.strokeStyle=X.fillStyle=`rgba(${k.red},${theme==='night'?.6+.35*on:.88+.12*on})`;X.lineWidth=1.1+on*.5;for(const [a,b] of F.e){const [x0,y0]=A[a],[x1,y1]=A[b],d=Math.hypot(x1-x0,y1-y0),q=Math.min(.35,9*Math.min(1,s+.2)/d);const l=[mix(x0,x1,q),mix(y0,y1,q),mix(x0,x1,q+(1-2*q)*kl),mix(y0,y1,q+(1-2*q)*kl)];if(theme!=='night'){quillLine(...l,2+on*.5,i*20+a*3+b);continue}X.beginPath();X.moveTo(l[0],l[1]);X.lineTo(l[2],l[3]);X.stroke()}
  A.forEach(([x,y],n)=>{if(stars.some(q=>q.i===i&&F.o[q.j]===n))return;X.fillStyle=ink(theme==='night'?.8:.95);X.beginPath();X.arc(x,y,theme==='night'?2.3:3,0,TAU);X.fill()})});
 const u0=clamp(s,.72,1.35);for(const q of stars){const kq=game!=null&&q.st==='wait'?1:upTo('star',.8+SLOT[q.i]*.1+q.j*.05,.5);if(kq<.01)continue;const on=spot?.star===q;q.k=mix(q.k,on?1:0,e(9));const c=k[q.st]||k.idle,id=q.st==='idle',pu=q.st==='work'?.5+.5*Math.sin(t*1.7+q.ph):.5,R=u0*(id?7:11+(q.st==='work'?(pu-.5)*2.4:0))*(1+q.k*.28+lit[q.i]*.08)*kq;X.globalAlpha=q.st==='wait'?1-.6*clamp(any-lit[q.i]):G*(1-.6*clamp(any-lit[q.i]));if(q.st!=='wait'&&G<.01)continue;
  if(q.st==='wait'){const u=(t*.3+q.ph)%1;X.strokeStyle=`rgba(${c},${.85*(1-u)**1.4})`;X.lineWidth=1.5;X.beginPath();X.arc(q.x,q.y,R*.9+u*15,0,TAU);X.stroke()}
  if(theme==='night'&&!id){const g=X.createRadialGradient(q.x,q.y,0,q.x,q.y,R*2.6);g.addColorStop(0,`rgba(${c},${.3+pu*.15})`);g.addColorStop(1,`rgba(${c},0)`);X.fillStyle=g;X.beginPath();X.arc(q.x,q.y,R*2.6,0,TAU);X.fill()}
  starry(X,q.x,q.y,id?6:8,R,R*(id?.45:.42),0);X.fillStyle=id?(theme==='night'?'rgb(24,32,62)':`rgb(${k.lit})`):`rgb(${c})`;X.fill();X.strokeStyle=id?ink(.9):theme==='night'?`rgba(${c},1)`:ink(.85);X.lineWidth=id?1.4:1;X.stroke();if(!id){X.fillStyle=`rgb(${k.core})`;X.beginPath();X.arc(q.x,q.y,R*.17,0,TAU);X.fill()}
  if(open===q.i&&pageK>.3){X.globalAlpha=pageK;X.font='700 21px Almendra,serif';X.textAlign='center';X.fillStyle=`rgb(${k.red})`;const [a,b]=where(q.i),d=Math.hypot(q.x-a,q.y-b)||1;X.fillText('abcdefghiklm'[q.j],q.x+(q.x-a)/d*27,q.y+(q.y-b)/d*25+6);X.textAlign='left'}
  if(q.k>.02){X.strokeStyle=ink(q.k);X.lineWidth=1.3;const z=17*u0+(1-q.k)*12;X.beginPath();X.arc(q.x,q.y,z,-PI/2,-PI/2+TAU*q.k);X.stroke();for(let n=0;n<4;n++){const a=n*TAU/4+TAU/8;X.beginPath();X.moveTo(q.x+Math.cos(a)*z,q.y+Math.sin(a)*z);X.lineTo(q.x+Math.cos(a)*(z+6*q.k),q.y+Math.sin(a)*(z+6*q.k));X.stroke()}}}
 if(gK>.01&&!fly)sketch(t,dt);flight(dt);X.globalAlpha=1;if(!narrow()||open==null)PF().forEach((p,i)=>{X.globalAlpha=upTo('row',.7+i*.1,.5);const v=mk[i]=mix(mk[i]||0,spot?.pf===i?1:0,e(7));row(i,v,t)});X.globalAlpha=1;if(pageK<.99&&place==='wall')dial();
 if(xf>0&&snap){xf=Math.max(0,xf-dt/.35);X.globalAlpha=xf;X.drawImage(snap,0,-TOP,w,E.h);X.globalAlpha=1;if(!xf)snap=null}}
/* ---- the game: draw every line once without lifting the pen; a star may be crossed again ---- */
let game=null,pz=null,gK=0,inK=0,hand=null,drag=false,over=-1,nope=0,nopeAt=-1,overAt=0,asked=-1;
const at=n=>{/* an invented one lies at an angle, and turns upright once it is found */const a=(pz.t||0)*PI/180*(1-ss(2,3.4,pz.won)),[x,y]=pz.P[n],c=Math.cos(a),q=Math.sin(a);return [V.x+(x*c-y*q)*V.R,V.y+(x*q+y*c)*V.R]},has=(a,b)=>pz.used.some(u=>u.a===a&&u.b===b||u.a===b&&u.b===a),lineOf=(a,b)=>pz.E.findIndex(q=>q[0]===a&&q[1]===b||q[0]===b&&q[1]===a),left=()=>pz.E.length-pz.used.length;
function starAt(x,y,m=26){let b=-1;pz.P.forEach((_,n)=>{const [a,c]=at(n),d=Math.hypot(a-x,c-y);if(d<m){m=d;b=n}});return b}
function load(o){const P=o.p,m=[0,1].map(i=>(Math.min(...P.map(p=>p[i]))+Math.max(...P.map(p=>p[i])))/2),far=Math.max(...P.map(p=>Math.hypot(p[0]-m[0],p[1]-m[1])));
 const path=Stars.half(o.k).filter(n=>P[n]);return {...o,P:P.map(p=>[(p[0]-m[0])/far*.7,(p[1]-m[1])/far*.7]),E:o.e,path,used:path.slice(1).map((b,i)=>({a:path[i],b,g:1})).slice(0,o.e.length),won:0,real:Stars.REAL.includes(Stars.of(o.k))}}
const fresh=()=>!!pend&&!fly;
/* what is told beside the puzzle: the riddle, and once it is found, what it is */
function tale(){if(!pz)return;const d=$('.ch-play>div'),h=pz.won?`<h2>${esc(pz.n)}</h2><p>${esc(pz.f||'An invented one. Nobody has found it in the real sky.')}</p>`:`<b>${esc(pz.q)}</b>`+(left()?'<p>Each mark around the sky is one line. Draw them without lifting the pen.</p>':'<p class="stuck">No lines left, and this is not it yet. Take some back.</p>')+`<span class="sr">${left()} lines left</span>`;if(d.innerHTML!==h)d.innerHTML=h;
 const b=q=>$(`[data-p=${q}]`);b('back').disabled=b('over').disabled=!pz.path.length;b('back').hidden=b('over').hidden=!!pz.won;b('out').textContent=pz.won&&fresh()?(pz.real?'Put it on your chart':pendGold&&Stars.gold?'Lay the gold':'Whole sky'):'Whole sky';b('out').classList.toggle('go',!!pz.won&&fresh());$('.ch-play').classList.toggle('on',game!=null&&!cap.shown)}
/* any two stars may be joined, and nothing tells a right line from a wrong one: there are only as many lines as the constellation has */
function visit(n,quick){if(pz.won)return;const c=pz.path.at(-1);if(c==null){pz.path=[n];return tale()}if(n===c)return;if(has(c,n)){if(pz.path.at(-2)===n)undo();else{nope=1;nopeAt=n}return}if(!left())return;
 pz.path.push(n);pz.used.push({a:c,b:n,g:quick?1:0});if(!left()&&pz.used.every(u=>lineOf(u.a,u.b)>=0)){pz.won=.001;drag=false;const was=Stars.total();if(Stars.found(pz.k)){pend=pz.k;pendGold=Stars.total()-was}}else Stars.keep(pz.k,pz.path);tale()}
function undo(){if(game==null||pz.won)return;pz.path.pop();pz.used.pop();Stars.keep(pz.k,pz.path);tale()}
function again(){pz.path=[];pz.used=[];pz.won=0;Stars.keep(pz.k,[]);tale()}
/* o: a puzzle, or null to leave it */
function play(o){if(!WALL)return;if(open!=null)folio(null);look(null,1);if(pend&&!fly)pend=null;hand=null;drag=false;over=-1;if(o){pz=load(o);if(pz.real)E.host.opened?.(o.k);fly=null;pend=null;inK=0;marks=[];game=(Stars.REAL.indexOf(o)+12)%12}else game=null;away();tale()}
const next=()=>Stars.tonight()||Stars.invented();
/* leaving a puzzle just found: it goes from the middle of the sky to its place, or, invented, to the rim */
function leave(){if(game==null)return;if(pz.won&&fresh()){const o=FIND.find(o=>o.k===pz.k)||null,k=pend,m=pendGold;pend=null;const f={o,P:pz.P,E:pz.E,t:0,more:m};play(null);if(o||m){pend=k;fly=f}}else play(null)}
if(WALL)$('.ch-play').onclick=e=>{const p=e.target.closest('button')?.dataset.p;if(p==='back')undo();if(p==='over')again();if(p==='out')leave();E.wake()};
function sketch(t,dt){const k=C(),night=theme==='night',ink=a=>`rgba(${k.ink},${a})`,e=v=>1-Math.exp(-dt*v),z=clamp(V.R/400,.62,1.25);inK=mix(inK,1,e(2.6));nope=mix(nope,0,e(5));if(pz.won)pz.won=Math.min(9,pz.won+dt);
 const A=gK*inK,cur=pz.path.at(-1),line=night?k.gold:k.red,won=pz.won?ss(0,1.8,pz.won):0,seg=(a,b,l,sd)=>{X.lineCap='round';if(!night)return quillLine(...a,...b,l*1.35,sd);X.lineWidth=l*3;X.globalAlpha=A*.16;X.beginPath();X.moveTo(...a);X.lineTo(...b);X.stroke();X.lineWidth=l*.75;X.globalAlpha=A;X.stroke()};
 /* in a drag the pen has to rest on a star for a moment, so that passing over one gives nothing away */
 if(drag&&over>=0&&over!==cur&&asked!==over&&performance.now()-overAt>110){asked=over;visit(over,1)}
 X.save();gauge(A,z,dt,won);
 /* what has been drawn */
 X.fillStyle=X.strokeStyle=`rgb(${line})`;X.globalAlpha=A;for(const u of pz.used){u.g=Math.min(1,u.g+dt/.2);const p=at(u.a),q=at(u.b);seg(p,[mix(p[0],q[0],u.g),mix(p[1],q[1],u.g)],(3.4+won*.8)*z,u.a*20+u.b)}
 if(cur!=null&&!pz.won&&hand&&left()){const p=at(cur),aim=over>=0&&over!==cur&&!has(cur,over),q=aim?at(over):hand;if(drag||aim){X.globalAlpha=A;if(night){X.lineWidth=2*z;X.globalAlpha=A*.7;X.beginPath();X.moveTo(...p);X.lineTo(...q);X.stroke()}else{X.globalAlpha=A*(drag?.85:.45);quillLine(...p,...q,3.6*z,4)}}}
 /* the pen's way is lit once from end to end */
 if(pz.won&&pz.won<2.4){const u=ss(0,2,pz.won)*pz.used.length,i=Math.min(pz.used.length-1,u|0),s=pz.used[i],f=Math.min(1,u-i),p=at(s.a),q=at(s.b),x=mix(p[0],q[0],f),y=mix(p[1],q[1],f),R=26*z,g=X.createRadialGradient(x,y,0,x,y,R);X.globalAlpha=A*(1-ss(1.9,2.4,pz.won));g.addColorStop(0,`rgba(${k.gold},.95)`);g.addColorStop(1,`rgba(${k.gold},0)`);X.fillStyle=g;X.beginPath();X.arc(x,y,R,0,TAU);X.fill()}
 pz.P.forEach((_,n)=>{let [x,y]=at(n);if(n===nopeAt)x+=Math.sin(nope*22)*5*nope;const ap=gK*ss(n*.035,n*.035+.45,inK),seen=pz.path.includes(n),R=(n===cur&&!pz.won?12.5:over===n?12:10+won*2.2)*z;X.globalAlpha=ap;
  if(night){const g=X.createRadialGradient(x,y,0,x,y,R*2.8);g.addColorStop(0,`rgba(${seen?k.gold:'214,226,255'},.4)`);g.addColorStop(1,`rgba(${seen?k.gold:'214,226,255'},0)`);X.fillStyle=g;X.beginPath();X.arc(x,y,R*2.8,0,TAU);X.fill()}
  starry(X,x,y,8,R,R*.44);X.fillStyle=seen?`rgb(${line})`:night?'rgb(236,240,255)':`rgb(${k.lit})`;X.fill();X.strokeStyle=night?'rgba(10,14,34,.8)':ink(.95);X.lineWidth=1.3*z;X.stroke();
  if(n===cur&&!pz.won){X.strokeStyle=`rgb(${line})`;X.lineWidth=1.6*z;X.globalAlpha=ap*(.6+.3*Math.sin(t*2.4));X.beginPath();X.arc(x,y,19*z,0,TAU);X.stroke()}else if(over===n&&!pz.won){X.strokeStyle=ink(.8);X.lineWidth=1.2;X.beginPath();X.arc(x,y,19*z,0,TAU);X.stroke()}
 });X.restore()}
/* the lines still to be drawn, as marks around the edge of the sky: each one drawn takes a mark away, clockwise from the top */
let marks=[];function gauge(A,z,dt,won){const N=pz.E.length,k=C(),night=theme==='night',r=V.R*.845,c=night?k.gold:k.red,gap=9*z/r,e=1-Math.exp(-dt*9),none=!left()&&!pz.won;X.lineCap='butt';
 for(let i=0;i<N;i++){const full=pz.won?won*N>i:i>=pz.used.length;marks[i]=mix(marks[i]??0,full?1:0,e);const m=marks[i],a=-PI/2+i*TAU/N+gap/2,b=a+TAU/N-gap;X.globalAlpha=A*(night?.5:.55);X.strokeStyle=`rgba(${none?k.wait:k.ink},1)`;X.lineWidth=1.1*z;X.beginPath();X.arc(V.x,V.y,r,a,b);X.stroke();
  for(const q of [a,b]){X.beginPath();X.moveTo(V.x+Math.cos(q)*(r-4*z),V.y+Math.sin(q)*(r-4*z));X.lineTo(V.x+Math.cos(q)*(r+4*z),V.y+Math.sin(q)*(r+4*z));X.stroke()}
  if(m>.01){/* it runs out from its beginning, the way it is used */const f=mix(b,a,m);X.strokeStyle=`rgb(${c})`;X.lineWidth=5*z;X.globalAlpha=A;X.beginPath();X.arc(V.x,V.y,r,f,b);X.stroke();if(night){X.globalAlpha=A*.16;X.lineWidth=13*z;X.stroke()}}}}
/* the way in, at the middle: the pole star, four slender points, half of each in shadow. It turns as you point at it, and stays turned once tonight's is found */
let joinK=0;
const pole=((R,on,j,line,acc,fill)=>{X.rotate(j*PI/4);for(const [L,W,o] of [[.62,.15,PI/4],[1.3,.2,0]])for(let i=0;i<4;i++){const a=i*PI/2+o,c=Math.cos(a),q=Math.sin(a);for(const d of [-1,1]){X.beginPath();X.moveTo(0,0);X.lineTo(c*L*R,q*L*R);X.lineTo((c-d*q)*W*R,(q+d*c)*W*R);X.closePath();X.fillStyle=d>0?(j>.5?acc:line):fill;X.fill();X.strokeStyle=line;X.lineWidth=.9;X.stroke()}}});
function heart(on,whole){const k=C(),night=theme==='night',R=Math.max(12,V.R*.043),au=night?k.gold:'166,112,20',line=`rgb(${whole>.5?au:k.ink})`,acc=`rgb(${night?k.gold:k.red})`,want=on>.3||ON()&&!Stars.tonight()?1:0;joinK=Math.abs(want-joinK)<.004?want:mix(joinK,want,ez(.11));X.save();X.globalAlpha=(1-gK)*(1-pageK);X.translate(V.x,V.y);{const u=upTo('pole',0,.55);X.globalAlpha*=u;X.rotate((1-u)*-1.2);X.scale(.4+.6*u,.4+.6*u)}X.lineCap='round';pole(R,on,joinK,line,acc,night?'rgb(16,22,48)':'rgb(247,238,212)');X.restore()}
/* ---- what the pointer is on ---- */
const onWheel=(x,y)=>Math.hypot(x-V.x,y-V.y)/V.R;
function find(x,y){let b=null,m=26;for(const q of stars){if(game!=null&&q.st!=='wait')continue;const d=Math.hypot(q.x-x,q.y-y);if(d<m){m=d;b=q}}if(b)return {k:'s'+b.sid,star:b,i:b.i};if(!WALL||E.quiet)return null;
 for(let i=0;i<PF().length;i++){if(narrow()&&open!=null)break;const [a,c]=moonAt(i);if(x>a-10&&x<rowsEnd()[0]&&y<c+8&&y>c-19)return {k:'f'+i,pf:i}}
 {const [a,c]=handAt();if(Math.hypot(a-x,c-y)<42)return {k:'sun',sun:1}}if(game!=null)return null;if(ON()&&open==null&&Math.hypot(x-V.x,y-V.y)<V.R*.075)return {k:'game',game:1};
 {const q=onWheel(x,y);if(Stars.gold&&open==null&&q>.905&&q<1){const z=Math.floor(deg((Math.atan2(y-V.y,x-V.x)-ro+PI/2)*180/PI)/30);if(z*5<total())return {k:'z'+z,z}}}
 const s=size(),G=E.groups();for(const i in G){const [a,b]=where(+i);if(Math.abs(x-a)<122*s&&Math.abs(y-b)<80*s)return {k:'p'+i,i:+i}}return null}
/* the title card's words for what only a chart has */
function own(s){
 if(s.game){const T=Stars.tonight(),n=Stars.own.length,all=Stars.all();return [all?`All ${REALN} are found`:T?'Tonight’s constellation':'Tonight’s is found',`<span>${all?'Play an invented one':T?'Connect the stars':'The next one comes tomorrow. Play an invented one'}</span>${n&&!all?`<span>${n} of ${REALN} found</span>`:''}`]}
 if(s.z!=null){const n=Math.min(5,total()-s.z*5);return [EN[s.z],n<5?`<span>${n} of 5 in gold. Each constellation you find adds one part.</span>`:'<span>All in gold, for five constellations you found</span>']}
 if(s.sun)return [EN[SIGN],`<span>The sun’s sign today, ${NOW.toLocaleDateString('en-GB',{day:'numeric',month:'long'})}</span>`];return null}
function look(s,now){if(open!=null&&s?.i!=null){spot=s;cap?.look(null,1)}else{if(s?.k===spot?.k&&!now)return;spot=s;cap?.look(s,now)}for(const b of box.querySelectorAll('.ch-folio li button'))b.classList.toggle('on',s?.star?.sid===b.dataset.sid)}
const mark=st=>{const n=st==='idle'?6:8,R=st==='idle'?7:11,r=R*.42,p=[...Array(n*2)].map((_,i)=>{const a=-PI/2+i*PI/n,q=i%2?r:R;return (12+Math.cos(a)*q).toFixed(1)+','+(12+Math.sin(a)*q).toFixed(1)}).join(' ');return `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="${p}" fill="${st==='idle'?'none':`var(--${st})`}" stroke="var(--${st==='idle'?'dim':'text'})"/></svg>`};
/* ---- a project's page: the wheel turns until it stands beside it ---- */
const onNow=()=>Object.keys(E.groups()).map(Number),round=d=>{const by=onNow().sort((a,b)=>SLOT[a]-SLOT[b]);return by[(by.indexOf(open)+d+by.length)%by.length]};
/* while a page or a puzzle is open, what stands at rest beside the wheel steps back (the clock too: .near) */
const away=()=>{for(const q of ['strip','dialsay','gilt','giltsay'])$('.ch-'+q).classList.toggle('away',open!=null);E.root.classList.toggle('near',open!=null||game!=null)};
function folioIn(){const F=$('.ch-folio'),G=E.groups(),L=stars.filter(q=>q.i===open).sort((a,b)=>a.j-b.j),p=G[open][0],a=round(-1),b=round(1),n=onNow().length,bt=(i,l)=>`<button data-go="${i}" aria-label="Turn to ${esc(G[i][0])}">${l?'‹ ':''}${esc(short(G[i][0]))}${l?'':' ›'}</button>`;
 const h=`<h2>${esc(p)}</h2><ol>${L.map(q=>`<li><button data-sid="${esc(q.sid)}">${mark(q.st)}<b><u>${'abcdefghiklm'[q.j]}</u>${esc(q.t)}</b><span><i class="${q.st}">${WORD[q.st]}${q.say?'.':''}</i> ${esc(q.say)}</span></button></li>`).join('')}</ol><footer><button data-go="">Whole sky</button>${n>1?bt(a,1)+(n>2?bt(b):''):''}</footer>`;
 if(F._h!==h){const f=box.contains(document.activeElement)&&document.activeElement.dataset;F._h=h;F.innerHTML=h;if(f?.sid)F.querySelector(`[data-sid="${CSS.escape(f.sid)}"]`)?.focus()}}
function folio(i){open=i;look(null,1);cap.el.classList.toggle('up',i!=null);if(i!=null)folioIn();$('.ch-folio').classList.toggle('on',i!=null);away();E.wake()}
if(WALL){const F=$('.ch-folio');F.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.go!=null)folio(b.dataset.go===''?null:+b.dataset.go);else E.host.open(b.dataset.sid)};
 for(const v of ['pointerover','focusin'])F.addEventListener(v,e=>{const b=e.target.closest('li button'),q=b&&stars.find(q=>q.sid===b.dataset.sid);look(q?{k:'s'+q.sid,star:q,i:q.i}:null);E.wake()});F.onpointerleave=()=>{look(null);E.wake()}}
/* ---- parchment, as the theme, or night: a bar that is dragged, clicked, wheeled or stepped with the arrow keys ---- */
const SAY={paper:'Parchment',auto:'As the theme',night:'Night'};let sy=0,swt=0,held0=null;
const saysNow=()=>{const s=$('.ch-strip');s.setAttribute('aria-valuenow',MODES.indexOf(mode));s.setAttribute('aria-valuetext',SAY[mode])},setMode=m=>{if(m!==mode){mode=m;try{localStorage.setItem('ww.chart',m)}catch{}paint();saysNow();E.host.ui()}const d=$('.ch-dialsay');d.textContent=SAY[mode];d.classList.add('on');clearTimeout(sy);sy=setTimeout(()=>d.classList.remove('on'),1400);E.wake()},step=d=>setMode(MODES[clamp(MODES.indexOf(mode)+d,0,2)]);
if(WALL){const St=$('.ch-strip'),onCog=e=>e.clientY-box.getBoundingClientRect().top>dialAt()[1]+17,turnCog=d=>{const m=mode;step(d);if(m===mode&&!E.still)needle+=.2*d};saysNow();St.oncontextmenu=St.onauxclick=e=>e.preventDefault();
 St.onpointerdown=e=>{if(onCog(e)){if(e.button===0||e.button===2)turnCog(e.button?-1:1);return}if(e.button)return;held0={x:e.clientX,at:needle,mv:0};St.setPointerCapture(e.pointerId)};
 St.onpointermove=e=>{St.style.cursor=!held0&&onCog(e)?'pointer':'';if(!held0)return;const d=e.clientX-held0.x;held0.mv=Math.max(held0.mv,Math.abs(d));if(held0.mv>4)pull=clamp(held0.at-d/GAP,-.25,2.25);E.wake()};
 St.onpointerup=e=>{if(!held0)return;held0=null;if(pull!=null){const p=clamp(Math.round(pull),0,2);needle=pull;pull=null;return setMode(MODES[p])}const q=(e.clientX-box.getBoundingClientRect().left-dialAt()[0])/GAP;if(Math.abs(q)>.4)step(Math.sign(q))};St.onpointercancel=()=>held0=pull=null;
 St.addEventListener('wheel',e=>{e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(performance.now()-swt<260||Math.abs(d)<4)return;swt=performance.now();step(Math.sign(d))},{passive:false});
 St.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();step(d)}};St.onpointerleave=()=>{dialOn=0;E.wake()};St.onpointerenter=()=>{dialOn=1;$('.ch-dialsay').textContent=SAY[mode];E.wake()}}
/* the gold can be put away; what is found still counts */
function giltUi(){if(!WALL)return;const b=$('.ch-gilt');b.hidden=total()<1;b.setAttribute('aria-pressed',Stars.gold);$('.ch-giltsay').textContent='Gold signs: '+(Stars.gold?'shown':'hidden')}
if(WALL){giltUi();$('.ch-gilt').onclick=()=>{Stars.gold=!Stars.gold;look(null,1);giltUi();E.wake()}}
/* ---- the wheel can be taken by its rim, or anywhere between the figures, and turned ---- */
let downAt=null,wt=0,T=0;const angle=(x,y)=>Math.atan2(y-V.y,x-V.x);
const scene={get fps(){return open!=null||game!=null||fly||held||pull!=null||V&&Math.abs(V.R-rest().R)>.5||gK>.01||pageK>.01?60:30},
 at(x,y){const s=V&&find(x,y-TOP);return s?.star?{s:{sid:s.star.sid},own:!E.quiet}:null},
 cursor(){if(held)return 'cheld';if(game!=null)return over>=0&&!pz.won||spot?.star?'pt':'';return spot&&!spot.sun&&spot.z==null?'pt':scene.bare?'cgrab':''},
 menu(e){if(game==null)return false;if(e.pointerType!=='touch')undo();return true},
 hand(what,x,y0){if(!V)return;const y=y0-TOP;
  if(E.quiet){look(null);if(what==='down')downAt={s:find(x,y)};if(what==='up'){const s=downAt?.s;downAt=null;if(s?.star&&find(x,y)?.k===s.k)E.host.open(s.star.sid)}return}
  if(what==='cancel'){drag=false;downAt=held=null;return}
  if(what==='leave'){if(!drag)hand=null;over=-1;rimOn=0;scene.bare=false;if(!downAt)look(null);return}
  if(game!=null){hand=[x,y];
   if(what==='down'){const n=find(x,y),i=starAt(x,y,32);if(n?.star)return E.host.open(n.star.sid);over=starAt(x,y);if(i>=0){asked=i;visit(i);drag=!pz.won&&pz.path.at(-1)===i}return}
   const o=starAt(x,y);if(o!==over){over=o;overAt=performance.now();asked=-1}
   if(what==='move'){if(!drag)look(over<0?find(x,y):null);return}
   if(drag&&over>=0&&over!==pz.path.at(-1)&&asked!==over)visit(over,1);drag=false;return}
  if(what==='down'){downAt={x,y,s:find(x,y),a:angle(x,y),turn,mv:0,on:onWheel(x,y)<1.02};return}
  if(what==='move'){if(downAt){downAt.mv=Math.max(downAt.mv,Math.hypot(x-downAt.x,y-downAt.y));if(downAt.on&&downAt.mv>5){held=true;look(null);turn=downAt.turn+near(0,angle(x,y)-downAt.a)}return}
   const s=find(x,y),on=onWheel(x,y),bare=!s||s.z!=null;rimOn=bare&&on>.9&&on<1.08||!!s?.sun;scene.bare=bare&&on<1.02;return look(s)}
  const d=downAt;downAt=null;if(!d)return;
  if(held){held=null;/* let go on a page: the project nearest to it is the one you turned to */if(open!=null){let b=open,m=9;for(const i of onNow()){const q=Math.abs(near(0,SLOT[i]*TAU/6+turn-face()));if(q<m){m=q;b=i}}if(b!==open)folio(b)}return}
  if(d.s?.game)return play(next());if(d.s?.star)return E.host.open(d.s.star.sid);if(d.s?.pf!=null)return PF()[d.s.pf]&&E.host.prof(PF()[d.s.pf].n);if(d.s?.i!=null)return folio(d.s.i);if(open!=null)folio(null)},
 wheel(d){if(open==null||onNow().length<2||performance.now()-wt<420||Math.abs(d)<8)return;wt=performance.now();folio(round(d>0?1:-1))},
 key(e){if(game!=null){if(e.key==='Escape')leave();else if(e.key==='Backspace'||e.key.toLowerCase()==='z'&&(e.ctrlKey||e.metaKey))undo();else return false;E.wake();return true}if(e.key==='Escape'&&open!=null){folio(null);return true}return false},
 draw(_,dt){X=E.X;if(E.still&&place!=='thumb')dt=9;else T+=dt;X.save();X.translate(0,TOP);draw(T,dt);X.restore()},
 ev(){},click(){},
 feed(){if(new Date().toDateString()!==NOW.toDateString()){heavens();paint()}put();if(spot?.star&&!stars.includes(spot.star))look(null);cap?.fresh();if(open!=null){if(E.groups()[open])folioIn();else folio(null)}if(WALL)lay()},
 size(){w=E.w;h=E.h-TOP-BOT;V=null;paint();V={...(open!=null?aside():rest())};put()},
 /* the theme changed; the page or the puzzle that is open stays so */
 tint(){if(mode==='auto')paint()},
 play(what){play(what==='invented'?Stars.invented():next());E.wake()},begun:()=>game!=null,playing:()=>game!=null||!!fly||V!=null&&pageK>.01&&E.still===false&&false,stop(){leave()},games(){if(!ON()&&game!=null)play(null);giltUi();E.wake()},
 ready:isReady,off(){off=true;quit(soon);quit(L);if(L)L.used=false;clearTimeout(sy);cap?.off();box.remove();if(WALL){delete E.root.dataset.ink;E.root.classList.remove('near')}},
 /* for the tests: where a star of the puzzle is on the canvas, and what is open */
 star:n=>{const [x,y]=at(n);return [x,y+TOP]},where:sid=>{const q=stars.find(q=>q.sid===sid);return q&&[q.x,q.y+TOP]},middle:()=>[V.x,V.y+TOP],get puzzle(){return game!=null?pz:null},get page(){return open},get today(){const [x,y]=handAt();return [x,y+TOP]}};
V={...rest()};if(!E.still)ro=P0-(SUN*PI/180-PI/2);paint();put();
/* the letters may still be on their way: with Motion off nothing else would show them once they are here */
if(E.still&&place!=='thumb')Promise.all(['400','700'].map(f=>document.fonts.load(f+' 20px Almendra,serif','Aā'))).then(()=>{if(!off)E.wake()},()=>{});
return scene},{forget:()=>KEPT.forget()})})();
