/* ---------- the nebula (design/round138.html) ----------
   One sky. A project is a region of the gas, which it lights as far as something goes on there; its sessions are stars in it, and stand
   still. A profile is a pale moon far behind: what is lit of it is what is left, and used up it is an eclipse. The only
   words are in the title card, for what the pointer is on. Home and a session have the gas alone, lower in the window.
   The gas and the moons are painted in ui/painter.js, off to the side: the first time, the small stars are there before the gas glows up.
   E is the stage (STAGE in scenes.js); place says where this one is: wall, home, session, or thumb for a small picture. */
window.Nebula=(()=>{
const {TAU,clamp,ss,mix,rnd}=Painter.art,{SEEDS,grow,thick}=Painter.gas;
const seedOf=()=>{let n=+localStorage.getItem('ww.neb');if(!SEEDS.includes(n)&&!(n>=1e3)){n=SEEDS[Math.random()*SEEDS.length|0];try{localStorage.setItem('ww.neb',n)}catch{}}return n%1e3};
const rank={wait:3,work:3,done:2,idle:0},COL={wait:'255,184,84',work:'226,234,255',done:'104,220,168',idle:'190,202,228'};
/* what was painted before, so that coming back shows it at once, and the moons' faces */
const KEPT=Painter.shelf(4e7),ART=new Map(),FACE=[];
return Object.assign(function(E,place){
const seed=seedOf(),RG=grow(seed),HOME=place==='home'||place==='session',MOONS=place==='wall',PN=()=>MOONS?E.PF.length:0;
/* the nebula hangs a little low: the sky over it belongs to the moons, and on Home to the cards. The Wall's top row is above TOP */
const LOW=HOME?.2:.045,TOP=62;
let w=E.w,h=E.h,Z=E.X.getTransform().a,G=null,gasK=0,grainK=0,T=0,off=false,deep=null,one=null,oneOf=null,stars=[],spot=null,pres=RG.map(()=>0),lit=RG.map(()=>0),mk=[],ties=[];
/* the gas is painted by the painter; until it is there the sky has its small stars only, and then it glows up behind them */
let ready;const isReady=new Promise(r=>ready=r);
function paint(){const R=moonR(),o={w,h,Z,seed,LOW,under:MOONS&&PN()?(TOP+2*R+10)/h:-1,past:PN()?(moon(PN()-1)[0]+R)/w:-1},key=[w,h,Z,seed,HOME,PN()].join();if(G?.key===key)return;deep=thick({...o,RG});jobs=[];
 if(G){G.job?.cancel();G.used=false;G.pres=pres}const was=KEPT.get(key);if(was){G=was;G.used=true;gasK=grainK=1;if(G.pres)pres=G.pres;return ready()}
 const q=G={key,got:{},sky:null,used:true,full:false,all(){return [...Object.values(q.got),q.sky,q.back].filter(Boolean)}};gasK=grainK=0;if(!E.still)pres=want();
 const j=q.job=Painter.run('gas',o,(n,c)=>{q.got[n]=c;if(n==='grain')E.wake()});j.done.then(()=>{if(off||G!==q||!q.got.dust)return;q.full=true;if(place!=='thumb')KEPT.put(key,q);ready();E.wake()})}
/* sessions stand still, where the gas of their region is thickest but not at its palest, never closer than a fingertip. One that is there keeps its place */
function put(){
 if(HOME){stars=[];ties=[];return}
 const s=Math.min(w,h*1.6),was=new Map(stars.map(q=>[q.sid,q])),G=E.groups(),L=[];
 G.forEach(([p,l],i)=>l.forEach((o,j)=>{const q=was.get(o.sid);if(q&&q.i===i)L.push(Object.assign(q,{t:o.t,st:o.st,pf:o.pf}));else L.push({o,sid:o.sid,t:o.t,st:o.st,pf:o.pf,i,p,j,x:null})}));
 const there=L.filter(q=>q.x!=null);
 for(const q of L){if(q.x!=null)continue;const [cx,cy,R]=RG[q.i],r=rnd(q.i*97+q.j*7919+13);let best=null,b0=-1e9;
  for(let n=0;n<90;n++){const a=r()*TAU,d=Math.sqrt(r())*R*.62,x=clamp(cx*w+Math.cos(a)*d*s*.85,28,w-28),y=clamp((cy+LOW)*h+Math.sin(a)*d*s*.62,70,h-170),m=Math.min(999,...there.map(k=>Math.hypot(k.x-x,k.y-y))),g=deep(x/w,y/h),v=g-Math.max(0,g-.72)*2.4+Math.min(0,m-58)*.05+Math.min(m,110)*.002;if(v>b0){b0=v;best=[x,y,g]}}
  Object.assign(q,{x:best[0],y:best[1],bg:best[2],ph:q.i*1.3+q.j*2.1,k:0,a:0,due:T+(T<1?.45+q.i*.1+q.j*.05:0)});there.push(q)}
 stars=L;
 /* the shortest way to join them all */
 ties=G.map((_,i)=>{const A=stars.filter(q=>q.i===i),got=A.splice(0,1),L=[];while(A.length){let m=1e9,e;for(const a of got)for(const b of A){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<m){m=d;e=[a,b]}}L.push(e);got.push(e[1]);A.splice(A.indexOf(e[1]),1)}return L})}
const want=()=>{const P=E.groups();return RG.map((_,i)=>P[i]?.42+.58*Math.max(0,...P[i][1].map(s=>rank[s.st]||0))/3:.1)};
let jobs=[],round=-9;const S0=.6,sheet=()=>{const c=document.createElement('canvas');c.width=Math.round(w*S0);c.height=Math.round(h*S0);return c};
function layers(t){const g0=G,x=g0.back.getContext('2d'),W=g0.back.width,H=g0.back.height,m=12*S0,put=(n,a,sp,ph,op)=>()=>{x.globalCompositeOperation=op||'screen';x.globalAlpha=a;const dx=sp?Math.sin(t*sp+ph)*m*.8:0,dy=sp?Math.cos(t*sp*.8+ph)*m*.6:0;x.drawImage(g0.got[n],dx-m,dy-m,W+2*m,H+2*m)};
 return [()=>{x.globalAlpha=1;x.globalCompositeOperation='source-over';night(x,W,H);x.imageSmoothingQuality='high'},...[0,1,2].map(i=>put('band'+i,.5,0,0)),put('base',.7,.05,0),...RG.map((_,i)=>put('reg'+i,pres[i],.05,i*.5)),put('dust',.9,.035,2,'source-over'),()=>{[g0.sky,g0.back]=[g0.back,g0.sky||sheet()]}]}
const night=(x,W,H)=>{const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0c1018');g.addColorStop(1,'#090b11');x.fillStyle=g;x.fillRect(0,0,W,H)};
/* the gas moves so slowly that it is laid anew only now and then, one layer a frame; the first time, and while a region lights up, sooner */
function compose(t,all){if(!G.full)return;G.back||=sheet();if(!jobs.length){const to=want();if(G.sky&&!all&&T-round<1.6&&T>=round&&!pres.some((v,i)=>Math.abs(v-to[i])>.02))return;round=T;jobs=layers(t)}let n=all?99:G.sky?1:3;while(n--&&jobs.length)jobs.shift()()}
const glow=(x,y,r,c,a)=>{const X=E.X;const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(.35,`rgba(${c},${a*.28})`);g.addColorStop(1,`rgba(${c},0)`);X.fillStyle=g;X.beginPath();X.arc(x,y,r,0,TAU);X.fill()};
const spike=(x,y,l,v,c)=>{const X=E.X;X.fillStyle=c;for(const [a,b] of [[l,v],[v,l]]){X.beginPath();X.moveTo(x-a,y);X.quadraticCurveTo(x,y,x,y-b);X.quadraticCurveTo(x,y,x+a,y);X.quadraticCurveTo(x,y,x,y+b);X.quadraticCurveTo(x,y,x-a,y);X.fill()}};
/* a profile is a great pale moon far behind: what is lit of it is what is left; used up, it is an eclipse. Hazy until pointed at */
const moonR=()=>clamp(Math.min(h*.074,w*.085),30,84),moon=i=>{const R=moonR(),n=PN(),m=clamp(w*.04,24,64),gap=Math.min(R*2.35,(w-2*m-2*R)/Math.max(1,n-1));return [m+R+i*gap,TOP+R]};
function art(i){const R=Math.round(moonR()),f=Math.round(E.left(E.PF[i])*50)/50,key=[i,R,f].join();let v=ART.get(key);if(v)return v;if(ART.size>24)ART.clear();const was=FACE[i];v={N:Math.round(R*3.4),out:f<=0,soft:null,sharp:null,a:0,...was?.R===R&&was.sharp?{soft:was.soft,sharp:was.sharp,a:1}:{},R};FACE[i]=v;ART.set(key,v);Painter.run('moon',{seed,i,R,f},(n,c)=>{v[n]=c;if(n==='soft')E.wake()});return v}
function moons(t,dt){if(!MOONS)return;const X=E.X;E.PF.forEach((p,i)=>{const [x,y]=moon(i),m=art(i);if(!m.soft)return;m.a=E.still?1:Math.min(1,m.a+dt/.8);const k=mk[i]||0,b=m.a*(m.out?.92+.08*Math.sin(t*.9):1),q=m.N/2;X.globalCompositeOperation=m.out?'source-over':'screen';
  X.globalAlpha=(m.out?.82:.44)*(1-k)*b;if(k<.99)X.drawImage(m.soft,x-q,y-q);X.globalAlpha=(m.out?1:.95)*k*b;if(k>.01)X.drawImage(m.sharp,x-q,y-q)});X.globalCompositeOperation='source-over';X.globalAlpha=1}
/* what you point at is taken in a ring that closes on it */
function ring(x,y,r,k){if(k<.02)return;const X=E.X;X.strokeStyle=`rgba(238,241,247,${k*.85})`;X.lineWidth=1.25;const q=r+(1-k)*16;for(let i=0;i<4;i++){const a=i*TAU/4+.26+(1-k)*.7;X.beginPath();X.arc(x,y,q,a,a+TAU/4-.52);X.stroke()}}
function draw(t,dt){const X=E.X,e=1-Math.exp(-dt*1.4),to=want();pres=pres.map((v,i)=>mix(v,to[i],e));
 T+=dt;compose(t,E.still||place==='thumb');gasK=G.sky?E.still||place==='thumb'?1:Math.min(1,gasK+dt/1.5):0;grainK=G.got.grain?E.still||place==='thumb'?1:Math.min(1,grainK+dt/.5):0;
 X.globalAlpha=1;
 /* once all of it is there, the gas and the small stars are one picture, made anew when the gas was laid anew */
 const lay=(X,W,H,Q)=>{X.globalAlpha=1;if(gasK<1)night(X,W,H);if(G.sky){X.globalAlpha=ss(0,1,gasK);X.imageSmoothingQuality=Q;X.drawImage(G.sky,0,0,W,H)}if(grainK){X.globalAlpha=grainK;X.drawImage(G.got.grain,0,0,W,H)}X.globalAlpha=1};
 if(gasK===1&&grainK===1&&place!=='thumb'){const W=Math.round(w*Z),H=Math.round(h*Z);if(one?.width!==W||one.height!==H){one=document.createElement('canvas');one.width=W;one.height=H;oneOf=null}if(oneOf!==G.sky){oneOf=G.sky;lay(one.getContext('2d'),W,H,'medium')}X.drawImage(one,0,0,w,h)}else lay(X,w,h,'low');
 lit=lit.map((v,i)=>mix(v,spot?.i===i?1:0,1-Math.exp(-dt*6)));
 mk=E.PF.map((_,i)=>mix(mk[i]||0,spot?.pf===i?1:0,1-Math.exp(-dt*6)));moons(t,dt);const any=Math.max(...lit);
 /* the project's stars are joined, one after another from its first, and the others step back */
 X.lineCap='round';ties.forEach(L=>L.forEach(([a,b],n)=>{const k=lit[a.i];if(k<.02)return;const u=ss(n/(L.length+2),(n+3)/(L.length+2),k),d=Math.hypot(b.x-a.x,b.y-a.y),o=Math.min(.3,11/d),e=o+(1-2*o)*u;X.strokeStyle=`rgba(214,222,255,${.62*k*(spot?.star?.55:1)})`;X.lineWidth=1.1;X.beginPath();X.moveTo(mix(a.x,b.x,o),mix(a.y,b.y,o));X.lineTo(mix(a.x,b.x,e),mix(a.y,b.y,e));X.stroke()}));
 for(const q of stars){q.a=E.still||T0?1:T<q.due?0:Math.min(1,q.a+dt/.45);if(!q.a)continue;X.globalAlpha=(1-.68*clamp(any-lit[q.i]))*ss(0,1,q.a);const on=spot?.star===q;q.k=mix(q.k,on?1:0,1-Math.exp(-dt*9));const c=COL[q.st]||COL.idle,id=q.st==='idle',pulse=q.st==='work'?.5+.5*Math.sin(t*1.7+q.ph):.5,b=lit[q.i]*.6+q.k*.6,r=(id?1.9:3.1)*(1+lit[q.i]*.18+q.k*.45+(q.st==='work'?(pulse-.5)*.22:0));
  /* a little night behind it, so that it shows on the palest gas as well */
  if(q.bg>.35){const R=r*(id?9:15),g=X.createRadialGradient(q.x,q.y,0,q.x,q.y,R);g.addColorStop(0,`rgba(9,11,20,${.75*ss(.35,.8,q.bg)})`);g.addColorStop(1,'rgba(9,11,20,0)');X.fillStyle=g;X.beginPath();X.arc(q.x,q.y,R,0,TAU);X.fill()}
  if(q.st==='wait'){const u=(t*.32+q.ph)%1;X.strokeStyle=`rgba(${c},${.75*(1-u)**1.5})`;X.lineWidth=1.3;X.beginPath();X.arc(q.x,q.y,6+u*17,0,TAU);X.stroke()}
  glow(q.x,q.y,r*(id?5:8.5)*(1+b*.4),c,clamp((id?.3:.42+pulse*.24)+b*.4));if(!id||b>.05)spike(q.x,q.y,r*(id?3.6*b*2:4.6+q.k*2),r*.3,`rgba(${c},.8)`);X.fillStyle=id?`rgba(${c},${.72+b*.5})`:q.st==='work'?'#fff':`rgb(${c})`;X.beginPath();X.arc(q.x,q.y,r,0,TAU);X.fill();if(!id){X.fillStyle='rgba(255,255,255,.75)';X.beginPath();X.arc(q.x,q.y,r*.45,0,TAU);X.fill()}ring(q.x,q.y,15,q.k)}X.globalAlpha=1}
/* what the pointer is on: the nearest star, else a moon, else the region */
function find(x,y){let b=null,m=30;for(const q of stars){const d=Math.hypot(q.x-x,q.y-y);if(d<m){m=d;b=q}}if(b)return {k:'s'+b.sid,star:b,i:b.i};if(!MOONS||E.quiet)return null;
 let e=-1,n0=moonR();E.PF.forEach((_,i)=>{const [a,c]=moon(i),d=Math.hypot(a-x,c-y);if(d<n0){n0=d;e=i}});if(e>=0)return {k:'f'+e,pf:e};
 let j=-1,n=1;E.groups().forEach((_,i)=>{const r=RG[i],d=Math.hypot((x-r[0]*w)/(r[2]*Math.min(w,h*1.6)*.62),(y-(r[1]+LOW)*h)/(r[2]*h*.78));if(d<n){n=d;j=i}});return j>=0?{k:'p'+j,i:j}:null}
const cap=place==='wall'?E.caption('neb'):null;if(cap)E.cv.after(cap.el);
const look=s=>{if(s?.k===spot?.k)return;spot=s;cap?.look(s)};
paint();const T0=G.full||place==='thumb';put();if(place==='thumb')pres=want();
const scene={fps:30,at(x,y){const s=find(x,y);return s?.star?{s:{sid:s.star.sid},own:!E.quiet}:null},cursor:()=>spot?.star||spot?.pf!=null?'pt':'',
 hand(what,x,y){if(what==='leave'||what==='cancel')return look(null);const s=find(x,y);if(what==='move')return look(E.quiet?null:s);if(what==='down'){this.on=s;return}
  const on=this.on;this.on=null;if(on&&on.k===s?.k){if(s.star)E.host.open(s.star.sid);else if(s.pf!=null&&E.PF[s.pf])E.host.prof(E.PF[s.pf].n)}},
 draw(t,dt){draw(E.still&&place!=='thumb'?0:t,E.still?9:dt)},ev(){},click(){},
 ready:isReady,feed(all){if(all)paint();put();if(spot?.star&&!stars.includes(spot.star))look(null);cap?.fresh()},
 size(){w=E.w;h=E.h;paint();stars=[];put();look(null)},off(){off=true;if(G){G.job?.cancel();G.used=false;G.pres=pres}cap?.off()},stars:()=>stars,moon};
return scene},{forget:()=>KEPT.forget()})})();
