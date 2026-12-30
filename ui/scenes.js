/* ---------- scenes: the themes, as the Wall, Home and (when asked) a session have them behind them (design/round100.html to round142.html) ----------
   Everything is drawn on a canvas from what is really going on: a session, a project and a profile each have a shape in
   the scenes that show your work. Only the Wall's can be played with; one scene is drawn at a time, wherever you are. This file knows nothing of the window: app.js hands it the sessions,
   projects and profiles (Scenes.set) and hears back through Scenes.host. The nebula and the star chart are in files of
   their own, nebula.js and chart.js, painted by painter.js, and are given what they need of the stage (STAGE below). */
window.Scenes=(()=>{
const $=i=>document.getElementById(i);
/* a session: {sid, id (a number of its own, for its looks), p project, t title, st wait|work|done|idle, h hue, pf its profile's place};
   a project: name -> [letter, hue, slot]; a profile: {n name, u of the 5 hours, d of the 7 days, h hue, r when it resets} */
let S=[],PF=[],PR={},root=null,cv=null,cx0=null,X=null,w=0,h=0,dark=false,kind='',sc=null,sound=false,ac=null,quiet=false,moving=true,day=false,play=false;
const host={env:()=>({}),rects:()=>[],tip(){},open(){},prof(){},say(){},ui(){},game(){},belt(){}},reduce=matchMedia('(prefers-reduced-motion: reduce)');
const names=true,R=Math.random,TAU=Math.PI*2,M={x:-999,y:-999,on:false,down:false,mv:0};
const field=n=>{let s=n;return ()=>(s=(s*1664525+1013904223)>>>0)/4294967296};   // the same scatter each time a scene is made
const say=t=>host.say(t),openS=id=>host.open(id),word={wait:'Needs you',work:'Working',done:'Finished',idle:'Quiet'},many=n=>n+(n===1?' session':' sessions');
const note=(f,g=.05,d=1.2)=>{if(!sound)return;ac||=new AudioContext();const t=ac.currentTime,o=ac.createOscillator(),a=ac.createGain();o.type='sine';o.frequency.value=f;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.015);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d)};
const PENTA=[262,294,330,392,440,523,587,659,784,880];
const hs=(H,s,l,a=1)=>`hsla(${H},${s}%,${l}%,${a})`,ink=a=>dark?`rgba(236,237,240,${a})`:`rgba(40,46,58,${a})`,AMB=()=>dark?'255,185,85':'176,112,0';
/* the opening (design/round142.html): the first time a theme shows on Home, and on the Wall, it comes to life. `age` is how long ago
   that began, 99 when there is none; comes and lands: how far, 0 to 1, what begins at `a` and takes `l` seconds has got */
let age=99;const far=(a,l)=>Math.max(0,Math.min(1,(age-a)/l)),comes=(a,l)=>{const v=far(a,l);return v*v*(3-2*v)},lands=(a,l)=>1-(1-far(a,l))**3;
/* the dark it comes out of: open around x, y as far as r */
const darkness=(x,W,H,a,b,r,c)=>{if(r>1){const g=x.createRadialGradient(a,b,r*.35,a,b,r);g.addColorStop(0,`rgba(${c},0)`);g.addColorStop(1,`rgba(${c},1)`);x.fillStyle=g}else x.fillStyle=`rgb(${c})`;x.fillRect(0,0,W,H)};
function glow(x,y,r,c0,c1){const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c0);g.addColorStop(1,c1);X.fillStyle=g;X.beginPath();X.arc(x,y,r,0,TAU);X.fill()}
/* ---- noise, shared ---- */
const hash=(x,y,s)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},sm=t=>t*t*(3-2*t);
const noise=(x,y,s)=>{const a=Math.floor(x),b=Math.floor(y),u=sm(x-a),q=sm(y-b),A=hash(a,b,s),B=hash(a+1,b,s),C=hash(a,b+1,s),D=hash(a+1,b+1,s);return A+(B-A)*u+(C-A)*q+(A-B-C+D)*u*q};
const fbm=(x,y,s,o=5)=>{let v=0,a=.5;for(let i=0;i<o;i++){v+=a*noise(x,y,s+i);x=x*2.03+7;y=y*2.03+3;a*=.5}return v};
const gas={},skin={};
const pct=u=>Math.round(u*100)+'%',pTip=p=>({tip:[p.n,`${pct(p.u)} of 5 hours · ${pct(p.d)} of 7 days · ${p.r}`],pf:p}),pHue=p=>p.u>=1?8:p.u>=.8?38:p.h;
const txt=(t,x,y,c,f='600 12px',al='center')=>{if(quiet)return;X.font=f+' Geist,sans-serif';{const W=X.measureText(t).width+14,z=parseInt(f.match(/(\d+)px/)[1]);if(day)c='#1c232c';X.fillStyle=day?'rgba(250,251,253,.88)':'rgba(17,21,26,.78)';X.beginPath();X.roundRect(x-(al==='center'?W/2:al==='right'?W-7:7),y-z*1.18,W,z*1.7,6);X.fill()}X.font=f+' Geist,sans-serif';X.textAlign=al;X.fillStyle=c;X.fillText(t,x,y);X.textAlign='left'};
/* ---- pond: each koi is a session. The game: you are a small fish; the shoals are your projects, the hunters are your
   profiles, as big as their 5 hours are used, and your koi help you ---- */
const GAME={best:+localStorage.getItem('ww.pond')||0,last:null};
/* and what you have done in it so far: the largest you grew, fish eaten, and the achievements, each once */
const DEEDS={big:0,ate:0,got:[]};try{Object.assign(DEEDS,JSON.parse(localStorage.getItem('ww.pondDeeds')))}catch{}
const deedsKeep=()=>{try{localStorage.setItem('ww.pondDeeds',JSON.stringify(DEEDS))}catch{}},deed=k=>{if(!DEEDS.got.includes(k)){DEEDS.got.push(k);deedsKeep()}};
const bed=()=>gas['bed'+day]||=(()=>{const W=720,H=440,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),I=x.createImageData(180,110),t=document.createElement('canvas');t.width=180;t.height=110;const A=day?[150,196,186]:[18,40,46],B=day?[196,222,204]:[30,62,64];
 for(let j=0;j<110;j++)for(let i=0;i<180;i++){const n=fbm(i*.03,j*.034,31,4),k=Math.max(0,Math.min(1,(n-.25)*2)),q=(j*180+i)*4;for(let m=0;m<3;m++)I.data[q+m]=A[m]+(B[m]-A[m])*k;I.data[q+3]=255}t.getContext('2d').putImageData(I,0,0);x.imageSmoothingQuality='high';x.drawImage(t,0,0,W,H);
 for(let i=0;i<620;i++){const a=hash(i,1,8)*W,b=hash(i,2,8)*H;if(fbm(a*.012,b*.012,55,3)<.47)continue;const q=2+hash(i,3,8)**2*9,l=hash(i,4,8);x.fillStyle=day?`hsla(${150+l*40},${14+l*12}%,${54+l*24}%,.5)`:`hsla(${175+l*30},22%,${12+l*14}%,.6)`;x.beginPath();x.ellipse(a,b,q,q*(.6+l*.3),l*3,0,TAU);x.fill()}return c})();
/* light through the surface: the edges between cells, on a tile that repeats */
const net=()=>gas['net'+day]||=(()=>{const Z=256,N=6,c=document.createElement('canvas');c.width=c.height=Z;const x=c.getContext('2d'),I=x.createImageData(Z,Z),P=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++)P.push([(i+hash(i,j,3))*Z/N,(j+hash(i,j,4))*Z/N]);
 for(let y=0;y<Z;y++)for(let q=0;q<Z;q++){let a=1e9,b=1e9;const W=TAU/Z,qx=(q+9*Math.sin(y*W*2)+5*Math.sin(y*W*5+q*W*2)+Z)%Z,qy=(y+9*Math.sin(q*W*2+1)+5*Math.sin(q*W*4-y*W*3)+Z)%Z;for(const p of P){let dx=Math.abs(p[0]-qx),dy=Math.abs(p[1]-qy);dx=Math.min(dx,Z-dx);dy=Math.min(dy,Z-dy);const d=Math.sqrt(dx*dx+dy*dy);if(d<a){b=a;a=d}else if(d<b)b=d}const v=Math.max(0,1-(b-a)/15)*(.55+.45*Math.sin(q*TAU/Z+Math.cos(y*TAU/Z)*2)),k=(y*Z+q)*4;I.data[k]=day?255:150;I.data[k+1]=day?255:225;I.data[k+2]=day?246:215;I.data[k+3]=255*v*v*v*(day?.62:.14)}x.putImageData(I,0,0);return c})();
function Pond(){
 const rip=[],food=[],pads=[],fish=[],wild=[],pops=[];let ate=0,gold=false,g=null,sh=null,wc=null,wf=0;
 /* the bed and the light on it: soft, so half size and every third frame will do */
 function water(t){if(wc&&wf++%3)return;if(!wc){wc=document.createElement('canvas');wc.width=Math.ceil(w/2);wc.height=Math.ceil(h/2)}const x=wc.getContext('2d'),a=wc.width,b=wc.height;x.globalAlpha=1;x.drawImage(bed(),0,0,a,b);sh||=x.createPattern(net(),'repeat');for(const [z,vx,vy,o] of [[.75,3.5,2,1],[1.15,-2.5,3,.8]]){x.save();x.globalAlpha=o;const ox=(t*vx)%(256*z),oy=(t*vy)%(256*z);x.translate(ox,oy);x.scale(z,z);x.fillStyle=sh;x.fillRect(-ox/z,-oy/z,a/z,b/z);x.restore()}}
 const add=s=>fish.push({s,x:R()*w,y:h*.15+R()*h*.6,a:R()*TAU,L:s.g?66:s.st==='idle'?44:58,tr:[],p:R()*TAU,sp:30});const mine=()=>S.slice(0,16);mine().forEach(add);
 const sync=()=>{const L=mine();for(let i=fish.length;i--;)if(!fish[i].s.g&&!L.includes(fish[i].s))fish.splice(i,1);for(const s of L)if(!fish.some(f=>f.s===s)){add(s);const f=fish.at(-1);f.x=-30;f.a=0}};
 for(let i=0;i<8;i++){let x,y,r,n=0;do{x=(i%2?.05+R()*.24:.71+R()*.24)*w;y=h*.12+R()*(h*.62);r=26+R()*26}while(++n<40&&pads.some(p=>Math.hypot(p.x-x,p.y-y)<p.r+r+8));pads.push({x,y,r,a:R()*TAU,vx:0,vy:0,fl:i%4===0})}
 const drop=(x,y,m=70)=>rip.push({x,y,r:2,m}),near=(x,y)=>fish.find(f=>!f.s.g&&f.tr.slice(0,14).some(q=>Math.hypot(q[0]-x,q[1]-y)<15)),under=q=>pads.some(p=>Math.hypot(p.x-q.x,p.y-q.y)<p.r+4),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),floor=()=>h-128;
 const Bw=[.42,.72,.92,1.04,1.1,1.08,1.02,.94,.84,.73,.62,.51,.41,.32,.25,.2];
 /* a koi along its own track: one smooth body, patches laid inside it */
 function koi(f,t){const s=f.s,o1=comes(.9+fish.indexOf(f)*.13,1);if(!o1)return;const k=f.L/9.4*(.55+.45*o1),P=[],Q=[],n=16;for(let i=0;i<n;i++){const a=f.tr[Math.max(0,i-1)],b=f.tr[i+1],d=Math.atan2(a[1]-b[1],a[0]-b[0]),wob=Math.sin(t*(2.4+f.sp*.055)-i*.42+f.p)*i*i*.022*k/6,x=f.tr[i][0]-Math.sin(d)*wob,y=f.tr[i][1]+Math.cos(d)*wob;P.push([x-Math.sin(d)*Bw[i]*k,y+Math.cos(d)*Bw[i]*k]);Q.push([x+Math.sin(d)*Bw[i]*k,y-Math.cos(d)*Bw[i]*k]);if(!i)f.d=d;if(i===n-1)f.e=[x,y,d]}
  const nose=[f.tr[0][0]+Math.cos(f.d)*k*.62,f.tr[0][1]+Math.sin(f.d)*k*.62],path=(ox,oy)=>{const A=[nose,...P,...Q.reverse()];Q.reverse();X.beginPath();for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length],mx=(a[0]+b[0])/2+ox,my=(a[1]+b[1])/2+oy;i?X.quadraticCurveTo(a[0]+ox,a[1]+oy,mx,my):X.moveTo(mx,my)}X.closePath()};
  const tail=(ox,oy)=>{const [x,y,d]=f.e,l=k*3.1,sw=Math.sin(t*(2.4+f.sp*.055)-6.6+f.p)*.3;X.beginPath();X.moveTo(x+ox+Math.cos(d)*k*.3,y+oy+Math.sin(d)*k*.3);for(const [a,m] of [[.42,1],[0,.62],[-.42,1]])X.quadraticCurveTo(x+ox-Math.cos(d+a*.4)*l*.5,y+oy-Math.sin(d+a*.4)*l*.5,x+ox-Math.cos(d+a+sw)*l*m,y+oy-Math.sin(d+a+sw)*l*m);X.closePath()};
  const wt=s.st==='wait',base=s.g?hs(44,88,62):wt?`rgb(${day?'226,140,20':'255,178,72'})`:day?'#fdfaf3':'#ece7dc',pc=s.g?hs(38,90,48):wt?(day?'#fff0d2':'#ffe3ae'):hs(s.h,day?40:38,day?46:56),al=(g?.55:s.st==='idle'?.72:1)*o1;
  X.globalAlpha=al*(day?.2:.34);X.fillStyle='#06201f';path(8,13);X.fill();tail(8,13);X.fill();X.globalAlpha=al*.72;X.fillStyle=base;tail(0,0);X.fill();for(const q of [-1,1]){const i=4,[x,y]=q<0?P[i]:Q[i],a=f.d-q*(2.2+.22*Math.sin(t*3+f.p));X.save();X.translate(x,y);X.rotate(a);X.beginPath();X.ellipse(k*1,0,k*1.25,k*.5,0,0,TAU);X.fill();X.restore()}
  X.globalAlpha=al;path(0,0);X.fillStyle=base;X.fill();X.save();X.clip();X.fillStyle=pc;for(let i=0;i<4;i++){const j=Math.min(14,1+i*4+Math.floor(hash(i,s.id??7,5)*2)),c=f.tr[j],o=(hash(i,s.id??7,6)-.5)*k*1.1;X.beginPath();X.ellipse(c[0]-Math.sin(f.d)*o,c[1]+Math.cos(f.d)*o,k*(.8+hash(i,s.id??7,7)*.8),k*(.75+hash(i,s.id??7,8)*.4),f.d,0,TAU);X.fill()}
  X.strokeStyle=day?'rgba(40,50,40,.22)':'rgba(0,0,0,.35)';X.lineWidth=k*.55;path(0,0);X.stroke();X.strokeStyle='rgba(255,255,255,.34)';X.lineWidth=k*.24;X.beginPath();for(let i=1;i<13;i++)X.lineTo(...f.tr[i]);X.stroke();X.restore();
  X.fillStyle='#17201f';for(const q of [-1,1]){X.beginPath();X.arc(f.tr[0][0]-Math.sin(f.d)*q*k*.44+Math.cos(f.d)*k*.12,f.tr[0][1]+Math.cos(f.d)*q*k*.44+Math.sin(f.d)*k*.12,k*.13,0,TAU);X.fill()}X.globalAlpha=1}
 /* the game's fish: one shape, longer and darker for a hunter */
 function swim(q,t,c,fin,o={}){const L=q.L,wg=Math.sin(t*(5+q.v*.03)+q.p)*L*.07,b=o.slim?.15:.21,body=()=>{X.beginPath();X.moveTo(L*.5,0);X.bezierCurveTo(L*.34,-L*b*1.15,-L*.08,-L*b*1.1,-L*.34,wg*.5-L*.03);X.lineTo(-L*.34,wg*.5+L*.03);X.bezierCurveTo(-L*.08,L*b*1.1,L*.34,L*b*1.15,L*.5,0)},tail=()=>{X.beginPath();X.moveTo(-L*.3,wg*.4);X.quadraticCurveTo(-L*.42,wg*.7-L*.04,-L*.56,wg-L*.16);X.quadraticCurveTo(-L*.47,wg,-L*.56,wg+L*.16);X.quadraticCurveTo(-L*.42,wg*.7+L*.04,-L*.3,wg*.4)};
  X.save();X.translate(q.x,q.y);X.save();X.translate(L*.09+3,L*.14+5);X.rotate(q.a);X.globalAlpha=day?.17:.3;X.fillStyle='#06201f';body();X.fill();tail();X.fill();X.restore();X.rotate(q.a);X.fillStyle=fin;X.globalAlpha=.85;tail();X.fill();for(const z of [-1,1]){X.beginPath();X.ellipse(L*.08,z*L*b*.95,L*.12,L*.045,z*-.7,0,TAU);X.fill()}X.globalAlpha=1;X.fillStyle=c;body();X.fill();
  if(o.bar){X.save();body();X.clip();X.strokeStyle=o.bar;X.lineWidth=L*.045;for(let i=0;i<6;i++){X.beginPath();X.moveTo(L*(.24-i*.1),-L*.2);X.lineTo(L*(.2-i*.1),L*.2);X.stroke()}X.restore()}if(o.cap){X.fillStyle=o.cap;X.beginPath();X.ellipse(L*.3,0,L*.1,L*.09,0,0,TAU);X.fill()}
  X.fillStyle=o.eye||'#17201f';for(const z of [-1,1]){X.beginPath();X.arc(L*.37,z*L*b*.42,Math.max(1.1,L*.022),0,TAU);X.fill()}X.restore()}
 const pop=(t,x,y,c)=>pops.push({t,x,y,c,l:1});
 /* more of a shoal where more is going on */
 const shoal=()=>{const W=Object.keys(PR).map(p=>[p,S.filter(s=>s.p===p).reduce((n,s)=>n+(s.st==='work'?2:s.st==='idle'?.5:1),.4)]);let u=R()*W.reduce((n,q)=>n+q[1],0);for(const [p,n] of W)if((u-=n)<=0)return p;return W[0]?.[0]};
 const spawn=()=>{const u=R(),me=g.me.L,L=Math.max(11,Math.min(150,u<.7?me*(.42+R()*.44):u<.86?me*(.95+R()*.2):me*(1.3+R()*.55))),l=R()<.5,p=shoal(),ph1=PR[p]?.[1]??200,n=u<.4&&L<46?3:1,y=70+R()*(floor()-90),v=(34+R()*46)*(1+Math.min(.5,g.t/150));for(let i=0;i<n;i++)wild.push({p:R()*9,pr:p,h:ph1,L:L*(1-i*.06),x:l?-L-i*L*1.1:w+L+i*L*1.1,y:y+(i%2?1:-1)*i*L*.6,a:l?0:Math.PI,v,b:R()*TAU})};
 const huntL=p=>54+102*Math.min(1,p.u);
 function begin(){wild.length=pops.length=food.length=0;g={me:{x:w/2,y:h*.45,a:0,v:0,L:24,p:0,b:1},t:0,sc:0,row:0,col:null,fr:0,next:0,left:PF.length||1,n:0,grace:2,big:24};if(M.x<0){M.x=w/2;M.y=h*.45}
  /* the smallest hunter comes first, the others when you have had time to grow */
  [...PF].sort((a,b)=>a.u-b.u).forEach((p,i)=>wild.push({hunt:p,at:[7,20,36][i]??36+i*8,tir:0,L:huntL(p),x:R()<.5?-120:w+120,y:h*(.2+R()*.4),a:0,v:40,p:R()*9,b:R()*TAU,h:pHue(p)}));for(const f of fish)f.bub=f.s.st==='done';root.classList.add('playing');host.game(false)}
 function end(why){const b=GAME.best,sc0=g.sc;DEEDS.ate+=g.n;DEEDS.big=Math.max(DEEDS.big,Math.round(g.big/24*10)/10);if(why==='win'){deed('win');if(!g.lost)deed('whole')}deedsKeep();GAME.best=Math.max(b,sc0);GAME.last={why,sc:sc0,n:g.n,rec:sc0>b,big:Math.round(g.big/24*10)/10};g=null;wild.length=0;root.classList.remove('playing');try{localStorage.setItem('ww.pond',GAME.best)}catch{}host.game(true)}
 function step(t,dt){const m=g.me,on=M.on;if(!on){g.off=1;return}if(g.off){g.off=0;g.grace=Math.max(g.grace,1.2)}
  g.t+=dt;g.grace-=dt;if(g.fr>0)g.fr-=dt;const dx=M.x-m.x,dy=Math.min(floor(),M.y)-m.y,d=Math.hypot(dx,dy);if(g.dash>0)g.dash-=dt;const top=(g.dash>.9?620:300);m.v+=(Math.min(top,d*5)-m.v)*Math.min(1,dt*9);if(d>3){m.a+=wrap(Math.atan2(dy,dx)-m.a)*Math.min(1,dt*11);const s=Math.min(d,m.v*dt);m.x+=dx/d*s;m.y+=dy/d*s}
  g.next-=dt;if(g.next<0&&wild.length<44){spawn();g.next=.34}const hid=under(m),mx=m.x+Math.cos(m.a)*m.L*.3,my=m.y+Math.sin(m.a)*m.L*.3;
  const guard=fish.filter(f=>f.s.st==='work');
  for(const f of fish)if(f.bub&&Math.hypot(f.x-m.x,f.y-m.y)<m.L*.5+30){f.bub=false;if(m.b<3)m.b++;if(m.b===3)deed('breath');pop('Bubble',f.x,f.y-24);note(784,.05,.6)}
  for(let i=wild.length;i--;){const q=wild[i];if(q.hunt&&g.t<q.at)continue;if(q.hunt)q.L+=(huntL(q.hunt)-q.L)*dt;const ex=q.x-m.x,ey=q.y-m.y,D=Math.hypot(ex,ey)||1,eat=q.L<m.L*.93||g.fr>0&&!q.hunt,dang=q.L>m.L*1.1&&!eat;q.eat=eat;q.dang=dang;
   let want=q.hunt?46+30*q.hunt.u:q.v,ta=q.hunt?Math.atan2(h*.4-q.y+Math.sin(t*.3+q.b)*h*.35,w/2-q.x+Math.cos(t*.23+q.b)*w*.5):(Math.cos(q.a)>0?0:Math.PI)+Math.sin(t*.7+q.b)*.3,see=q.hunt?165+215*q.hunt.u:120;
   /* a hunter tires after a chase, and rests */
   if(q.rest>0)q.rest-=dt;else if(q.hunt&&q.tir>2+3.2*q.hunt.u){q.tir=0;q.rest=4.8-2.8*q.hunt.u}if(q.hunt&&dang&&!hid&&g.grace<=0&&D<see&&!(q.rest>0)){q.tir+=dt;ta=Math.atan2(-ey,-ex);want=102+112*q.hunt.u;q.see=1}else{q.see=0;if(eat&&D<90){ta=Math.atan2(ey,ex);want*=1.35}}
   if(q.hunt)for(const f of guard){const a=q.x-f.x,b=q.y-f.y,n=Math.hypot(a,b);if(n<120){ta=Math.atan2(b,a);want=130;q.see=0}}
   q.cv=(q.cv??want)+(want-(q.cv??want))*Math.min(1,dt*2.5);q.a+=wrap(ta-q.a)*Math.min(1,dt*(q.hunt?2.1:1.6));q.x+=Math.cos(q.a)*q.cv*dt;q.y+=Math.sin(q.a)*q.cv*dt;q.y=Math.max(58,Math.min(floor(),q.y));if(!q.hunt&&(q.x<-q.L*4-90||q.x>w+q.L*4+90)){wild.splice(i,1);continue}
   if(eat&&Math.hypot(q.x-mx,q.y-my)<m.L*.3+q.L*.3){wild.splice(i,1);g.n++;let pts;if(q.hunt){pts=500+Math.round(q.hunt.u*500);g.left--;deed('hunter');pop(q.hunt.n+' eaten  +'+pts,q.x,q.y,'gold');drop(q.x,q.y,150)}else{if(g.col===q.pr)g.row++;else{g.row=1;g.col=q.pr}const k=Math.min(5,1+Math.floor(g.row/3));if(k===5)deed('colour');pts=Math.round(q.L/2)*k;pop('+'+pts+(k>1?'  ×'+k:''),q.x,q.y,q.pr);drop(q.x,q.y,30)}g.sc+=pts;m.L=Math.min(190,Math.sqrt(m.L*m.L+q.L*q.L*.16));g.big=Math.max(g.big,m.L);if(g.big>=48)deed('twice');note(PENTA[Math.min(9,g.row)],.04,.4);if(!g.left)return end('win');continue}
   if(dang&&g.grace<=0&&!hid&&D<q.L*.32+m.L*.26){if(m.b){m.b--;g.lost=1;g.grace=1.8;q.a+=Math.PI;pop('Pop!',m.x,m.y-20);drop(m.x,m.y,90);note(196,.06,.6)}else{drop(m.x,m.y,120);return end(q.hunt?q.hunt.n:q.pr)}}}
  if(g.sc!==g.shown){g.shown=g.sc;const e=$('wlScore');if(e)e.textContent=g.sc.toLocaleString('en')}}
 return {playing:()=>!!g,score:()=>g?.sc||0,begin,stop:()=>end("stop"),tick:step,st:()=>({g,wild,fish,pads}),sync,
 at(x,y){if(g)return null;const f=near(x,y);return f?{s:f.s}:null},
 draw(t,dt){if(g)step(t,dt);water(t);X.drawImage(wc,0,0,w,h);
  if(!day){const mx=w*.8,my=h*.2;glow(mx,my,150,'rgba(214,230,220,.13)','rgba(214,230,220,0)');for(let i=-5;i<=5;i++){const l=Math.sqrt(1-i*i/36)*26;X.strokeStyle='rgba(232,240,226,.24)';X.lineWidth=2.4;X.lineCap='round';const o=Math.sin(t*1.1+i*1.3)*3.4;X.beginPath();X.moveTo(mx-l+o,my+i*4.8);X.lineTo(mx+l+o,my+i*4.8);X.stroke()}}
  /* one drop, and the light goes out over the water with its rings */
  if(age<4){const a=w*.5,b=h*.42,D=Math.hypot(w,h)*.6;darkness(X,w,h,a,b,D*3*lands(.4,2.6)**1.4,day?'74,122,120':'5,13,16');
   if(age<.4){const q=1-age/.4;X.fillStyle=`rgba(225,245,240,${1-q*.7})`;X.beginPath();X.arc(a,b,2+q*9,0,TAU);X.fill()}
   for(let i=0;i<5;i++){const u=lands(.4+i*.2,2.4);if(!u||u===1)continue;X.strokeStyle=day?`rgba(255,255,255,${(1-u)*.9})`:`rgba(200,240,236,${(1-u)*.6})`;X.lineWidth=2.4-i*.3;X.beginPath();X.arc(a,b,D*u*(1-i*.1),0,TAU);X.stroke()}}
  for(const f of food){f.t+=dt;X.fillStyle=day?'#8a5a20':'#e8c58a';X.beginPath();X.arc(f.x,f.y,2.6,0,TAU);X.fill()}
  for(const f of fish){let tx=null,ty,best=430;for(const q of food){const d=Math.hypot(q.x-f.x,q.y-f.y);if(d<best){best=d;tx=q.x;ty=q.y;if(d<13){q.eat=1;drop(q.x,q.y,26);note(PENTA[(R()*9)|0],.03,.5);if(++ate===12&&!gold)this.egg()}}}
   let want=f.s.st==='work'?74:f.s.st==='wait'?32:f.s.g?48:26;if(tx!==null)want=125;else if(f.s.st==='wait'){tx=w/2+Math.cos(t*.4+f.p)*150;ty=h*.5+Math.sin(t*.4+f.p)*70;if(age>2.6&&R()<dt*.9)drop(f.x,f.y,46)}
   f.sp+=(want-f.sp)*dt*2.4;let turn=Math.sin(t*.6+f.p)*.55;if(tx!==null)turn=wrap(Math.atan2(ty-f.y,tx-f.x)-f.a)*3.4;else if(f.x<60||f.x>w-60||f.y<70||f.y>h-160)turn=wrap(Math.atan2(h*.42-f.y,w/2-f.x)-f.a)*1.6;
   f.a+=turn*dt;f.x+=Math.cos(f.a)*f.sp*dt;f.y+=Math.sin(f.a)*f.sp*dt;const seg=f.L/15;f.tr[0]=[f.x,f.y];for(let i=1;i<18;i++){const a=f.tr[i-1],b=f.tr[i]||=[a[0]-Math.cos(f.a)*seg,a[1]-Math.sin(f.a)*seg],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;b[0]=a[0]+(b[0]-a[0])/d*seg;b[1]=a[1]+(b[1]-a[1])/d*seg}
   if(g&&f.s.st==='work'){X.strokeStyle=day?'rgba(255,255,255,.6)':'rgba(170,235,215,.3)';X.lineWidth=1.5;X.setLineDash([3,7]);X.beginPath();X.arc(f.x,f.y,92+Math.sin(t*2)*3,0,TAU);X.stroke();X.setLineDash([])}
   koi(f,t);if(g&&f.bub){X.strokeStyle='rgba(255,255,255,.9)';X.fillStyle='rgba(255,255,255,.22)';X.lineWidth=1.6;X.beginPath();X.arc(f.x,f.y-22+Math.sin(t*2+f.p)*3,11,0,TAU);X.fill();X.stroke();X.fillStyle='#fff';X.beginPath();X.arc(f.x-4,f.y-26+Math.sin(t*2+f.p)*3,2.4,0,TAU);X.fill()}}
  for(let i=food.length;i--;)if(food[i].eat||food[i].t>14)food.splice(i,1);
  if(g){const m=g.me;for(const q of [...wild].sort((a,b)=>a.L-b.L)){if(q.hunt)swim(q,t,q.dang?(day?'#2d4446':'#0a1517'):hs(q.h,45,day?62:58),q.dang?(day?'#1f3335':'#1b2e30'):hs(q.h,45,50),{slim:1,bar:hs(q.h,55,day?58:52,.75),eye:q.see?'#ff5a4d':'#f5e7b8'});else swim(q,t,q.dang?hs(q.h,30,day?30:26):hs(q.h,day?48:50,day?55:68),q.dang?hs(q.h,28,day?24:36):hs(q.h,60,day?70:80),{eye:q.dang?'#f5e7b8':'#17201f'});if(q.hunt)txt(q.hunt.n+' '+(q.hunt.u>=1?'full':pct(q.hunt.u)),q.x,q.y+q.L*.3+18,q.see?'#ff9d94':ink(.9),'600 11px')}
   if(g.fr>0)glow(m.x,m.y,m.L*1.5,'rgba(255,205,90,.6)','rgba(255,205,90,0)');X.globalAlpha=under(m)?.6:g.grace>0?.55+.45*Math.abs(Math.sin(t*9)):1;swim({...m,v:m.v},t,'#fffdf8','#fff',{cap:'#d8352a',eye:'#17201f'});X.globalAlpha=1;for(let i=0;i<m.b;i++){X.strokeStyle='rgba(255,255,255,.9)';X.lineWidth=1.5;X.beginPath();X.arc(m.x,m.y,m.L*.62+5+i*4,0,TAU);X.stroke()}}
  for(const [n,p] of pads.entries()){const o=1-lands(.7+n*.09,1.7),sd=p.x<w/2?-1:1,ox=o*sd*((sd<0?p.x:w-p.x)+p.r*2),mx=g?-999:M.x,d=Math.hypot(p.x-mx,p.y-M.y);if(M.on&&d<p.r+34){p.vx+=(p.x-mx)/d*46*dt;p.vy+=(p.y-M.y)/d*46*dt}p.vx*=.985;p.vy*=.985;p.x=Math.max(20,Math.min(w-20,p.x+p.vx*dt*3));p.y=Math.max(64,Math.min(h-150,p.y+p.vy*dt*3));p.a+=dt*.02+p.vx*.0004;
   const leaf=()=>{X.beginPath();X.moveTo(0,0);X.arc(0,0,p.r,.2,TAU-.2);X.closePath()};X.save();X.translate(p.x+7+ox,p.y+11);X.rotate(p.a+o*sd*1.8);X.fillStyle=day?'rgba(6,40,36,.2)':'rgba(0,0,0,.34)';leaf();X.fill();X.restore();X.save();X.translate(p.x+ox,p.y);X.rotate(p.a+o*sd*1.8);X.globalAlpha=g&&Math.hypot(p.x-g.me.x,p.y-g.me.y)<p.r+4?.62:1;const G=X.createRadialGradient(0,0,2,0,0,p.r);G.addColorStop(0,day?'#8cc48f':'#3d7354');G.addColorStop(1,day?'#4f9468':'#25513e');X.fillStyle=G;leaf();X.fill();X.strokeStyle=day?'rgba(255,255,255,.34)':'rgba(190,235,200,.13)';X.lineWidth=1;for(let i=1;i<9;i++){const a=.2+i*(TAU-.4)/9;X.beginPath();X.moveTo(0,0);X.lineTo(Math.cos(a)*p.r*.88,Math.sin(a)*p.r*.88);X.stroke()}
   if(p.fl)for(const [n,l,c] of [[9,.5,'#efa9c4'],[8,.36,'#f9d3e0'],[5,.2,'#fff1c9']])for(let i=0;i<n;i++){X.save();X.rotate(i*TAU/n+l);X.fillStyle=c;X.beginPath();X.ellipse(p.r*l*.62,0,p.r*l*.62,p.r*l*.25,0,0,TAU);X.fill();X.restore()}X.globalAlpha=1;X.restore()}
  for(const r of rip){r.r+=46*dt;const a=Math.max(0,1-r.r/r.m);for(const q of [1,.62]){X.strokeStyle=day?`rgba(255,255,255,${a*.8*q})`:`rgba(200,240,240,${a*.42*q})`;X.lineWidth=1.5;X.beginPath();X.arc(r.x,r.y,r.r*q,0,TAU);X.stroke()}}for(let i=rip.length;i--;)if(rip[i].r>rip[i].m)rip.splice(i,1);
  for(const p of pops){p.l-=dt*1.1;p.y-=26*dt;X.globalAlpha=Math.max(0,Math.min(1,p.l*2));txt(p.t,Math.max(70,Math.min(w-70,p.x)),p.y,'#fff','600 13px')}X.globalAlpha=1;for(let i=pops.length;i--;)if(pops[i].l<=0)pops.splice(i,1);
  if(g&&!M.on)txt('Paused · move back over the water',w/2,h*.42,ink(1),'600 15px');else if(g?.fr>0)txt('Frenzy! Everything but the hunters is food',w/2,84,ink(1),'600 13px')},
 click(x,y){if(g){if(!(g.dash>0)){g.dash=1.2;drop(g.me.x,g.me.y,46)}return}const f=near(x,y);if(f)return openS(f.s.sid);for(let i=0;i<3;i++)food.push({x:x+(R()-.5)*34,y:y+(R()-.5)*34,t:0});drop(x,y)},drag(){if(!g&&R()<.35)drop(M.x,M.y,42)},
 ev(s,ans){const f=fish.find(q=>q.s===s);if(!f)return;drop(f.x,f.y,110);drop(f.x,f.y,70);f.sp=170;if(g){if(ans)g.fr=8;if(s.st==='done')f.bub=true}},egg(){if(gold)return;gold=true;add({g:1,st:'gold',h:43});const f=fish.at(-1);f.x=-20;f.y=h*.4;f.a=0;say('A golden koi has moved in')}}}
/* ---- the calm themes and the seasonal ones (design/round127.html, round129.html) ---- */
const {CALM,SEASON,kept}=(()=>{
const kept=new Map(),keep=(k,f)=>{if(!kept.has(k))kept.set(k,f());return kept.get(k)};
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,u)=>a+(b-a)*u,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const rnd=s=>()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c};
const PM=(()=>{const r=rnd(77),p=[...Array(256).keys()];for(let i=255;i;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}return Uint8Array.from([...p,...p])})();
const fd=t=>t*t*t*(t*(t*6-15)+10),gr=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:h===12||h===14?x:z;return (h&1?-u:u)+(h&2?-v:v)};
function n3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;const a=X&255,b=Y&255,c=Z&255,u=fd(x),v=fd(y),w=fd(z),A=PM[a]+b,B=PM[a+1]+b,AA=PM[A]+c,AB=PM[A+1]+c,BA=PM[B]+c,BB=PM[B+1]+c;
 return lerp(lerp(lerp(gr(PM[AA],x,y,z),gr(PM[BA],x-1,y,z),u),lerp(gr(PM[AB],x,y-1,z),gr(PM[BB],x-1,y-1,z),u),v),lerp(lerp(gr(PM[AA+1],x,y,z-1),gr(PM[BA+1],x-1,y,z-1),u),lerp(gr(PM[AB+1],x,y-1,z-1),gr(PM[BB+1],x-1,y-1,z-1),u),v),w)}
const GRAIN=(()=>{const c=cv(160,160),x=c.getContext('2d'),I=x.createImageData(160,160),r=rnd(5);for(let i=0;i<I.data.length;i+=4){const v=r()*255;I.data[i]=I.data[i+1]=I.data[i+2]=v;I.data[i+3]=12}x.putImageData(I,0,0);return c})();
const grain=(x,w,h)=>{x.fillStyle=x.createPattern(GRAIN,'repeat');x.fillRect(0,0,w,h)};
/* a small picture worked out point by point and shown large: soft by nature, and cheap */
function soft(w,h,W,fn){const H=Math.max(2,Math.round(W*h/w)),c=cv(W,H),x=c.getContext('2d'),I=x.createImageData(W,H),D=I.data;for(let i=3;i<D.length;i+=4)D[i]=255;
 return (X,t,o)=>{let k=0;for(let j=0;j<H;j++)for(let i=0;i<W;i++,k+=4)fn(D,k,i/W*w/h,j/H,t,o);x.putImageData(I,0,0);X.imageSmoothingEnabled=true;X.imageSmoothingQuality='high';X.drawImage(c,0,0,w,h);grain(X,w,h)}}
/* the pointer, followed late, so nothing ever jumps */
const ease=(w,h)=>{const e={x:w*.5,y:h*.5,k:0,go(m,dt){if(m){if(e.k<.02){e.x=m[0];e.y=m[1]}const f=1-Math.exp(-dt*3);e.x+=(m[0]-e.x)*f;e.y+=(m[1]-e.y)*f}e.k+=((m?1:0)-e.k)*(1-Math.exp(-dt*1.6))}};return e};

/* ---- calm ones: nothing to read in them, one slow answer to the pointer ---- */
const CALM={
 dawn(w,h,day){const e=ease(w,h),B=day?[[232,237,244],[205,220,240],[247,224,212],[222,214,240]]:[[15,19,26],[27,47,78],[92,54,62],[45,38,84]];
  const p=soft(w,h,96,(D,k,x,y,t,o)=>{const a=ss(-.45,.5,n3(x*.75+t*.012,y*.8,t*.02)+.55-y*.8),b=ss(.0,1,n3(x*.6-3,y*.7+4,t*.018)*.8+y*1.02-.32),c=ss(-.05,.6,n3(x*.7+9,y*.9,t*.016+5)),q=o.k*.5*Math.exp(-((x-o.x)**2+(y-o.y)**2)*5);
   for(let i=0;i<3;i++){let v=B[0][i];v=lerp(v,B[1][i],a*.85);v=lerp(v,B[3][i],c*.6);v=lerp(v,B[2][i],b*.9);D[k+i]=v+q*(day?14:[34,30,36][i])}});
  return {fps:20,draw(x,t,dt,m){e.go(m,dt);p(x,t,{x:e.x/h,y:e.y/h,k:e.k})}}},
 contour(w,h,day){const e=ease(w,h),G=9,nx=Math.ceil(w/G)+1,ny=Math.ceil(h/G)+1,F=new Float32Array(nx*ny);
  return {fps:20,draw(x,t,dt,m){e.go(m,dt);const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,day?'#eef1f4':'#161b21');g.addColorStop(1,day?'#e2e8ec':'#11161b');x.fillStyle=g;x.fillRect(0,0,w,h);
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=i*G,b=j*G,d=((a-e.x)**2+(b-e.y)**2)/24000;F[j*nx+i]=(n3(a*.0021,b*.0026,t*.012)+.32*n3(a*.0056+7,b*.0062,t*.016+3))*9+e.k*1.7*Math.exp(-d)}
   for(const main of [0,1]){x.beginPath();for(let l=-9;l<=9;l++){if((l%4===0)!=!!main)continue;const L=l*.72+.07;for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=F[j*nx+i]-L,b=F[j*nx+i+1]-L,c=F[(j+1)*nx+i+1]-L,d=F[(j+1)*nx+i]-L,s=(a>0?1:0)|(b>0?2:0)|(c>0?4:0)|(d>0?8:0);if(!s||s===15)continue;
     const X=i*G,Y=j*G,T=[X+G*a/(a-b),Y],Q=[X+G,Y+G*b/(b-c)],U=[X+G*d/(d-c),Y+G],V=[X,Y+G*a/(a-d)],S=(p,q)=>{x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1])};
     if(s===1||s===14)S(V,T);else if(s===2||s===13)S(T,Q);else if(s===4||s===11)S(Q,U);else if(s===8||s===7)S(U,V);else if(s===3||s===12)S(V,Q);else if(s===6||s===9)S(T,U);else if(s===5){S(V,T);S(Q,U)}else{S(T,Q);S(U,V)}}}
    x.strokeStyle=day?`rgba(58,92,104,${main?.34:.17})`:`rgba(150,196,204,${main?.36:.18})`;x.lineWidth=main?1.2:1;x.stroke()}}}},
 silk(w,h,day){const e=ease(w,h),A=day?[214,221,231]:[14,18,25],B=day?[250,251,253]:[62,76,100];
  const p=soft(w,h,210,(D,k,x,y,t,o)=>{const d=(x-o.x)**2+(y-o.y)**2,q=o.k*.28*Math.exp(-d*9),a=n3(x*.62+2,y*.5+1,t*.016)*1.25+q*.5,u=x*.62+y*1.1+a+.1*n3(x*1.5+a,y*1.1,t*.02+8),s=Math.sin(u*11),f=.5+.5*Math.cos(u*11+.85*s),v=.1+f*(.34+.62*ss(-.5,.55,n3(x*.75+4,y*.9+6,t*.014)));
   for(let i=0;i<3;i++)D[k+i]=lerp(A[i],B[i],clamp(v,0,1))});
  return {fps:18,draw(x,t,dt,m){e.go(m,dt);p(x,t,{x:e.x/h,y:e.y/h,k:e.k})}}},
 mist(w,h,day){const e=ease(w,h),N=6,top=day?[222,230,238]:[27,36,48],far=day?[200,212,223]:[36,48,62],near=day?[118,140,156]:[9,13,18],L=[];const M=60;
  for(let i=0;i<N;i++){const u=i/(N-1),W=w+M*2,c=cv(W,h),x=c.getContext('2d'),y0=h*lerp(.34,.8,u**.9),am=h*lerp(.13,.17,u),col=near.map((n,j)=>lerp(far[j],n,u**1.25)),g=x.createLinearGradient(0,y0-am,0,y0+h*.34);
   g.addColorStop(0,`rgb(${col})`);g.addColorStop(1,`rgb(${col.map((v,j)=>lerp(v,top[j],.62-.42*u))})`);x.fillStyle=g;x.beginPath();x.moveTo(0,h);
   let lo=h,hi=0;for(let a=0;a<=W;a+=2){let v=0,f=.0017+.0006*i,s=1;for(let o=0;o<6;o++){v+=s*(o<3?1-2*Math.abs(n3(a*f+i*31,i*7.3+o,.5)):n3(a*f+i*31,i*7.3+o,.5));f*=2.1;s*=.46}const y=y0-am*(v-.75);lo=Math.min(lo,y);hi=Math.max(hi,y);x.lineTo(a,y)}x.lineTo(W,h);x.fill();L.push({c,u,y0,lo:Math.max(0,Math.floor(lo)-1),hi:Math.min(h,Math.ceil(hi)+2)})}
  /* of each ridge only what the next one leaves in sight */
  L.forEach((l,i)=>{const H=(L[i+1]?.hi??h)-l.lo,c=cv(l.c.width,H);c.getContext('2d').drawImage(l.c,0,-l.lo);l.c=c});
  const fog=cv(512,128);{const x=fog.getContext('2d'),I=x.createImageData(512,128);for(let j=0;j<128;j++)for(let i=0;i<512;i++){const b=Math.min(1,Math.min(i,511-i)/110),v=clamp(.5+n3(i*.013,j*.03,2)+.5*n3(i*.03,j*.06,5),0,1)*Math.sin(Math.PI*j/127)**2*b,k=(j*512+i)*4,c=day?[240,244,248]:[92,110,130];I.data[k]=c[0];I.data[k+1]=c[1];I.data[k+2]=c[2];I.data[k+3]=v*255}x.putImageData(I,0,0)}
  return {fps:20,draw(x,t,dt,m){e.go(m,dt);const g=x.createLinearGradient(0,0,0,h*.7),px=(e.x/w-.5)*e.k;g.addColorStop(0,day?'#d3dde7':'#141b25');g.addColorStop(1,`rgb(${day?[238,238,236]:[50,62,76]})`);x.fillStyle=g;x.fillRect(0,0,w,h);
   L.forEach((l,i)=>{x.drawImage(l.c,Math.round(-M-px*44*l.u),l.lo);if(i<N-1){const W=w*1.5,s=((t*(3+i*1.4)+i*417)%(W+w))-W;x.globalAlpha=.42-.05*i;x.drawImage(fog,s,l.y0-h*.02,W,h*.24);x.drawImage(fog,s+(W+w)/2-(s>w/2-W/2?W+w:0),l.y0+h*.02,W,h*.2);x.globalAlpha=1}});grain(x,w,h)}}},
 /* dots that make room under the pointer: a click sends a ripple, holding gathers them. In the light theme a dot keeps its
    size and only its tone breathes. Dots at rest are drawn a tone at a time, so thousands cost little */
 grid(w,h,day){const G=17,RE=125,N=20,I=day?{a:'#d9e0e6',b:'#ccd5dd',dot:[44,68,86],r0:1.45,r1:0,a0:.17,a1:.21,hot:[84,73,196]}:{a:'#171c23',b:'#11151a',dot:[186,204,226],r0:1.05,r1:1.2,a0:.17,a1:.24,hot:[170,162,255]},nx=Math.ceil(w/G)+1,ny=Math.ceil(h/G)+1,n=nx*ny,DX=new Float32Array(n),DY=new Float32Array(n),SZ=new Float32Array(n),HT=new Float32Array(n),B=Array.from({length:N+1},()=>[]);
  let waves=[],hold=0,down=null,last=null,busy=0;const go=(A,k,to,up,dn)=>A[k]+=(to-A[k])*(Math.abs(to)>Math.abs(A[k])?up:dn);
  return {get fps(){return busy?60:20},down(x,y){down=[x,y];busy=1},up(){if(!down)return;down=null;const p=last;if(p)waves.push({x:p[0],y:p[1],t:0,k:.55+.6*hold})},
  draw(x,t,dt,m){if(m)last=m;const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,I.a);g.addColorStop(1,I.b);x.fillStyle=g;x.fillRect(0,0,w,h);
   hold+=((down?1:0)-hold)*Math.min(1,dt*(down?4.5:9));for(const v of waves){v.t+=dt;v.r=460*(1-Math.exp(-1.5*v.t));v.f=v.k*Math.min(1,v.t*7)*Math.max(0,1-v.t/1.7)**1.6}waves=waves.filter(v=>v.t<1.7);
   const was=busy,live=[],up=1-Math.exp(-dt*13),dn=1-Math.exp(-dt*3.4);busy=m||down||waves.length?1:0;for(const b of B)b.length=0;
   for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){const X=i*G,Y=j*G;let tx=0,ty=0,ts=0,th=0;
    if(m){const ax=X-m[0],ay=Y-m[1],d=Math.hypot(ax,ay)||.01;if(d<RE*1.8){const e=Math.exp(-((d/RE*1.9)**2)),ux=ax/d,uy=ay/d,p=11*e*Math.min(1,d/14);tx=ux*p;ty=uy*p;ts=.5*e;th=.55*e;if(hold>.01){const q=Math.exp(-((d/RE*1.35)**2))*hold,z=Math.min(d*.42,15)*q;tx=lerp(tx,-ux*z,hold);ty=lerp(ty,-uy*z,hold);th=Math.max(th,.9*q);ts+=.4*q}}}
    /* quick to answer, slow to settle, never past its place */
    if(was||busy){go(DX,k,tx,up,dn);go(DY,k,ty,up,dn);go(SZ,k,ts,up,dn);go(HT,k,th,up,dn)}
    let px=X+DX[k],py=Y+DY[k],sz=SZ[k],ht=HT[k];
    for(const v of waves){const ax=X-v.x,ay=Y-v.y,d=Math.hypot(ax,ay)||.01,e=(d-v.r)/30;if(e>-3&&e<3){const q=Math.exp(-e*e)*v.f;px+=ax/d*8*q;py+=ay/d*8*q;sz+=1.1*q;ht+=.75*q}}
    const b=.5+.5*Math.sin(TAU*(t*.075-(X*.62+Y)/760+.1*Math.sin(X/230+t*.17)+.07*Math.sin(Y/190-t*.11)));
    if(ht>.004||sz>.004||Math.abs(px-X)>.05||Math.abs(py-Y)>.05){busy=1;live.push(px,py,sz,Math.min(1,ht),b)}else B[Math.round(b*N)].push(X,Y)}
   B.forEach((L,i)=>{if(!L.length)return;const b=i/N,r=I.r0+I.r1*b*b;x.fillStyle=`rgba(${I.dot},${I.a0+I.a1*b})`;x.beginPath();for(let k=0;k<L.length;k+=2){x.moveTo(L[k]+r,L[k+1]);x.arc(L[k],L[k+1],r,0,TAU)}x.fill()});
   for(let i=0;i<live.length;i+=5){const [px,py,sz,k,b]=[live[i],live[i+1],live[i+2],live[i+3],live[i+4]];x.beginPath();x.arc(px,py,Math.max(.35,I.r0+I.r1*b*b+sz*(day?.85:1)),0,TAU);x.fillStyle=`rgba(${I.dot.map((q,c)=>Math.round(lerp(q,I.hot[c],k)))},${I.a0+I.a1*b+(day?.5:.55)*k})`;x.fill()}}}},
};
const plainBg=(x,w,h,day,a,b)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,a||(day?'#e6ebf1':'#12171d'));g.addColorStop(1,b||(day?'#dbe2ea':'#171d25'));x.fillStyle=g;x.fillRect(0,0,w,h)};
const spr=(r,g,b)=>{const c=cv(64,64),x=c.getContext('2d'),q=x.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,`rgba(${r},${g},${b},1)`);q.addColorStop(.4,`rgba(${r},${g},${b},.45)`);q.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=q;x.fillRect(0,0,64,64);return c};
/* ---- seasonal ones: plain, with one or two things that say what day it is ----
   env: at (home|wall), open (windows), rects() of what lies over the scene */
/* one snow crystal, never the same twice */
function crystal(seed,day){const r=rnd(seed*7919+3),R=94,c=cv(200,200),x=c.getContext('2d');x.translate(100,100);x.lineCap='round';x.lineJoin='round';x.strokeStyle=day?'#5d7f9f':'#e6f0fc';
 const br=[];for(let i=0,p=.2+r()*.08;p<.9&&i<6;i++,p+=.1+r()*.09)br.push([p,(1-p)*(.32+r()*.42)+.05,r()<.5]);const core=.1+r()*.09,tip=r(),pl=r()<.6;
 for(let k=0;k<6;k++){x.save();x.rotate(k*TAU/6);x.lineWidth=3;x.beginPath();x.moveTo(0,0);x.lineTo(0,-R*.96);x.stroke();x.lineWidth=2;
  for(const [p,l,tw] of br)for(const s of [-1,1]){const a=Math.PI/3*s,X=Math.sin(a)*l*R,Y=-p*R-Math.cos(a)*l*R;x.beginPath();x.moveTo(0,-p*R);x.lineTo(X,Y);if(tw&&l>.16){const u=.55;x.moveTo(X*u,-p*R+(Y+p*R)*u);x.lineTo(X*u,-p*R+(Y+p*R)*u-l*R*.34)}x.stroke()}
  if(tip>.5){x.beginPath();x.moveTo(0,-R*.99);x.lineTo(4,-R*.91);x.lineTo(0,-R*.83);x.lineTo(-4,-R*.91);x.closePath();x.stroke()}x.restore()}
 for(const q of pl?[core,core*2.1]:[core*1.5]){x.lineWidth=2;x.beginPath();for(let k=0;k<7;k++)x.lineTo(Math.sin(k*TAU/6)*q*R,-Math.cos(k*TAU/6)*q*R);x.stroke()}return c}
/* an oak leaf, pointing up, about 1 long */
function leaf(x,l,col,vein){x.beginPath();x.moveTo(0,0);const s=[[.1,.16],[.09,.26],[.2,.4],[.125,.5],[.25,.64],[.14,.73],[.17,.88]];let q=[0,.04];const side=k=>{let p=[0,0];for(let i=0;i<s.length;i++){const [a,b]=s[i],o=i%2===1;x.quadraticCurveTo(k*l*(o?p[0]*1.08:a*1.12),-l*(o?b-.03:p[1]+.03),k*l*a,-l*b);p=[a,b]}x.quadraticCurveTo(k*l*.12,-l*1.02,0,-l)};side(1);x.moveTo(0,0);side(-1);x.fillStyle=col;x.fill();x.strokeStyle=vein;x.lineWidth=Math.max(.6,l*.018);x.beginPath();x.moveTo(0,l*.12);x.lineTo(0,-l*.92);for(const [a,b] of [[.13,.36],[.17,.6],[.1,.82]])for(const k of [-1,1]){x.moveTo(0,-l*(b-.14));x.lineTo(k*l*a,-l*b)}x.stroke()}
function wreath(R,day){const c=cv(R*2.9,R*2.9),x=c.getContext('2d'),r=rnd(23),z=R*1.45;x.translate(z,z);const C=day?['#5f8146','#6f9350','#4d6e3c','#80a05a']:['#3f5c34','#4d6f3c','#334c2d','#5f8147'];
 for(let p=0;p<3;p++){const n=[30,26,20][p];for(let i=0;i<n;i++){const a=i/n*TAU+p*.07+r()*.08,o=R*(1+[-.07,.08,0][p]+(r()-.5)*.05);x.save();x.rotate(a);x.translate(0,-o);x.rotate(Math.PI/2+[.62,-.55,.05][p]+(r()-.5)*.4);x.shadowColor='rgba(0,0,0,.3)';x.shadowBlur=R*.03;x.shadowOffsetY=R*.012;leaf(x,R*(.38+r()*.09),C[(r()*4)|0],day?'rgba(238,246,214,.45)':'rgba(190,214,150,.28)');x.restore()}}
 for(const a of [.62,2.3,3.55,5.3]){x.save();x.rotate(a);x.translate(0,-R);for(const s of [-1,1]){x.save();x.translate(s*R*.045,0);x.rotate(s*.5+2.7);const g=x.createLinearGradient(-R*.04,0,R*.05,0);g.addColorStop(0,'#c99a55');g.addColorStop(1,'#7d5426');x.fillStyle=g;x.beginPath();x.ellipse(0,-R*.05,R*.036,R*.062,0,0,TAU);x.fill();x.fillStyle='#5d4626';x.beginPath();x.ellipse(0,-R*.012,R*.043,R*.026,0,0,TAU);x.fill();x.restore()}x.restore()}return c}
const SEASON={
 snow(w,h,day,env){const r=rnd(9),n=Math.round(w*h/4600),F=Array.from({length:n},()=>({x:r()*w,y:r()*h,z:r()**1.7,p:r()*TAU})),big=Array.from({length:6},(_,i)=>({s:i+Math.floor(r()*900),x:(i+.5)/6*w,y:r()*h*.8,p:r()*TAU,k:0})),cap=new Map(),fl=[];let seed=1000;for(const b of big)b.im=crystal(b.s,day);
  const lie=(q)=>{const n=Math.floor(q.w/4)+1;let c=cap.get(q.k);if(!c||c.n!==n){c={n,h:Float32Array.from({length:n},(_,i)=>2.6+1.2*n3(i*.09,q.id*3.1,1))};cap.set(q.k,c)}return c};
  return {fps:60,brush:true,draw(x,t,dt,m){plainBg(x,w,h,day,day?'#c6d3e1':'#111823',day?'#d9e3ed':'#1a2330');const wind=n3(t*.05,1,1)*16;
   for(const [i,f] of F.entries()){const up=age<4?h*1.1*(1-lands((i%53)/53*1.1,1.9)):0;f.y+=(12+f.z*34)*dt;f.x+=(wind*(.4+f.z)+Math.sin(t*.7+f.p)*7)*dt;if(f.y>h+4){f.y=-4;f.x=Math.random()*w}if(f.x>w+4)f.x=-4;if(f.x<-4)f.x=w+4;x.fillStyle=day?`rgba(255,255,255,${.65+.35*f.z})`:`rgba(222,234,250,${.16+.5*f.z})`;x.beginPath();x.arc(f.x,f.y-up,.7+f.z*1.9,0,TAU);x.fill()}
   /* the first to fall are large and open, and close to a glint */
   for(const [i,b] of big.entries()){const op=age<1.9+i*.12,up=age<4?(b.y+90)*(1-lands(i*37%6*.13,1.9)):0,d=m?Math.hypot(b.x-m[0],b.y-m[1]):999,on=op||d<110;b.k+=((on?1:0)-b.k)*(1-Math.exp(-dt*(on?5:1.4)));b.y+=(on?4:17)*dt;b.x+=(wind*.5+Math.sin(t*.4+b.p)*5)*dt*(1-b.k*.8);if(b.y>h+50){b.y=-50;b.x=Math.random()*w;b.s=seed++;b.im=crystal(b.s,day)}if(b.x>w+50)b.x=-50;if(b.x<-50)b.x=w+50;const R=7+b.k*37;x.save();x.translate(b.x,b.y-up);x.rotate(b.p+t*.12-up*.004);x.globalAlpha=(day?.6:.42)+.5*b.k*(day?.7:1);if(b.k>.22)x.drawImage(b.im,-R,-R,R*2,R*2);else{x.strokeStyle=day?'#5d7f9f':'#e6f0fc';x.lineWidth=1;x.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6,c=Math.cos(a),q=Math.sin(a),L=R*.85;x.moveTo(0,0);x.lineTo(c*L,q*L);for(const k of [-1,1]){x.moveTo(c*L*.55,q*L*.55);x.lineTo(c*L*.55+Math.cos(a+k)*L*.35,q*L*.55+Math.sin(a+k)*L*.35)}}x.stroke()}x.restore()}x.globalAlpha=1},
   top(x,t,dt,Q,m){for(const q of Q){const c=lie(q),H=c.h;for(let i=0;i<H.length;i++){const X=q.x+i*4;if(m&&Math.abs(m[0]-X)<15&&m[1]>q.y-16&&m[1]<q.y+7&&H[i]>1){if(H[i]>2&&Math.random()<.4)fl.push({x:X,y:q.y-H[i],vx:(X-m[0])*2+(Math.random()-.5)*30,vy:-20-Math.random()*30,l:0});H[i]*=.7}H[i]=Math.min(5.4+1.8*n3(i*.09,q.id*3.1,1),H[i]+dt*.09)}
     const e=u=>Math.sqrt(clamp(u,0,1)),R=q.r;x.beginPath();const dy=X=>{const d=Math.min(X,q.w-X);return d<R?R-Math.sqrt(Math.max(0,R*R-(R-d)**2)):0},hh=i=>{const X=clamp(i*4,0,q.w);return H[clamp(i,0,H.length-1)]*e(Math.min(X,q.w-X)/16)*(age<4?comes(1.5+.6*(1+n3(i*.17,q.id*2.3,6)),.9):1)};const n=H.length;
     x.moveTo(q.x+R*.3,q.y+dy(R*.3));for(let i=1;i<n;i++){const X=clamp(i*4,R*.3,q.w-R*.3),a=(hh(i-1)+hh(i)*2+hh(i+1))/4;x.lineTo(q.x+X,q.y+dy(X)-a)}for(let i=n-1;i>0;i--){const X=clamp(i*4,R*.3,q.w-R*.3);x.lineTo(q.x+X,q.y+dy(X)+Math.min(1.6,hh(i)*.35))}x.closePath();const g=x.createLinearGradient(0,q.y-7,0,q.y+3);g.addColorStop(0,day?'#ffffff':'#eef4fc');g.addColorStop(1,day?'#dde7f1':'#b4c5da');x.fillStyle=g;if(day){x.shadowColor='rgba(50,80,115,.45)';x.shadowBlur=3;x.shadowOffsetY=1}x.fill();x.shadowColor='transparent'}
    for(const f of fl){f.l+=dt;f.vy+=90*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;x.globalAlpha=Math.max(0,1-f.l);x.fillStyle=day?'#fff':'#e6eefa';x.beginPath();x.arc(f.x,f.y,1.3,0,TAU);x.fill()}x.globalAlpha=1;for(let i=fl.length;i--;)if(fl[i].l>1)fl.splice(i,1)}}},
};

/* ---- Halloween: a night sky in both themes, a moon with a grin in its shadows, and lanterns ---- */
function grinMoon(N){const c=cv(N,N),x=c.getContext('2d'),I=x.createImageData(N,N),D=I.data,ca=Math.cos(.2),sa=Math.sin(.2);
 const base=cv(N,N),bx=base.getContext('2d'),J=bx.createImageData(N,N),B=J.data,saw=u=>{u=((u%1)+1)%1;return 1-Math.abs(u*2-1)};
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4,X=(i+.5)/N*2-1,Y=(j+.5)/N*2-1,r=Math.hypot(X,Y);if(r>1)continue;
  const sp=1+.18*r*r,wx=.055*n3(X*4,Y*4,1)+.025*n3(X*10,Y*10,2),wy=.055*n3(X*4,Y*4,5)+.025*n3(X*10,Y*10,6);let u=(X*ca-Y*sa)*sp+wx,v=(X*sa+Y*ca)*sp+wy,m=0;
  /* the grin: a crescent, its upper edge torn into teeth */
  const a=Math.abs(u)/.86;if(a<1.04){const lo=.60-.80*u*u-.05*Math.max(0,a-.8)*8,T=.34*Math.pow(Math.max(0,1-a*a),.62)+.022,te=saw(u*4.3+.5+.25*Math.sin(u*5)),up=lo-T*(.36+.78*te*te),tl=saw(u*5.1+.2),l2=lo+.09*tl*tl*tl*(1-a);m=Math.max(m,ss(-.028,.022,Math.min(v-up,l2-v))*(1-ss(.98,1.04,a)))}
  /* eyes: torn holes, slanted inwards */
  for(const [ex,ey,rx,ry,tl,sd] of [[-.40,-.25,.27,.135,.34,1],[.42,-.29,.29,.15,-.40,4]]){const p=u-ex,q=v-ey,e=(p*Math.cos(tl)+q*Math.sin(tl))/rx,f=(-p*Math.sin(tl)+q*Math.cos(tl))/ry,an=Math.atan2(f,e),R=Math.hypot(e,f),sk=Math.pow(Math.abs(Math.sin(an*4.5+sd)),9)*.62*(.6+.6*n3(an*2,sd,3))+.16*n3(an*3,sd,8);m=Math.max(m,ss(1.16+sk,.84+sk,R)*(f<-.62?ss(-1.05,-.62,f):1))}
  const cr=ss(.034,.006,Math.abs(n3(X*2.6+4,Y*2.6,9)))*ss(.1,.4,n3(X*1.7,Y*1.7+8,3)+.18)*.5;
  const n=.5+.5*n3(X*2.3+1,Y*2.3,11)+.3*n3(X*5.5,Y*5.5,12)+.16*n3(X*13,Y*13,13),lim=ss(.72,1,r),lt=clamp(.42+n*.55+.25*lim*(1-lim)*4*.4-.16*lim,0,1),al=ss(1,.982,r);
  const L=[lerp(92,226,lt),lerp(112,224,lt),lerp(150,236,lt)],S=[14+18*n,30+28*n,56+38*n],g=(1-.3*ss(.25,1,-Y+.1));for(let q=0;q<3;q++){B[k+q]=L[q]*g;D[k+q]=S[q]}B[k+3]=al*255;D[k+3]=al*255*clamp(Math.max(m*(.9-.16*n),cr),0,1)}
 bx.putImageData(J,0,0);x.putImageData(I,0,0);return {base,face:c}}
const FACES=[
 {e:[[[-.56,-.40],[-.14,-.10],[-.48,-.05]],[[.56,-.40],[.14,-.10],[.48,-.05]],[[0,-.06],[.1,.12],[-.1,.12]]],m:[[-.70,.08],[-.48,.2],[-.38,.36],[-.24,.2],[-.11,.38],[.02,.21],[.14,.38],[.27,.2],[.39,.35],[.49,.19],[.70,.07],[.60,.40],[.46,.60],[.35,.48],[.23,.70],[.10,.53],[-.04,.72],[-.17,.53],[-.31,.68],[-.41,.48],[-.55,.46]]},
 {e:[[[-.54,-.32],[-.3,-.38],[-.14,-.06],[-.36,-.12]],[[.54,-.32],[.3,-.38],[.14,-.06],[.36,-.12]],[[-.05,.02],[.05,.02],[0,.13]]],m:[[-.62,.16],[-.36,.27],[-.29,.42],[-.19,.29],[.19,.29],[.29,.42],[.36,.27],[.62,.16],[.42,.54],[.17,.64],[.09,.50],[0,.65],[-.16,.64],[-.42,.54]]},
 {e:[[[-.5,-.12],[-.34,-.44],[-.14,-.1]],[[.5,-.12],[.34,-.44],[.14,-.1]]],m:[[-.64,.12],[-.5,.3],[-.38,.2],[-.27,.38],[-.14,.25],[0,.42],[.14,.25],[.27,.38],[.38,.2],[.5,.3],[.64,.12],[.5,.5],[.2,.66],[-.2,.66],[-.5,.5]]}];
/* one lantern: body, carved face, the fire inside, moonlight on its shoulder. turn: which way it looks */
function lantern(R,fi,turn,day){const S=2,mk=lit=>{const c=cv(R*3*S,R*3*S),x=c.getContext('2d'),H=R*.83,r=rnd(fi*31+7);x.scale(S,S);x.translate(R*1.5,R*1.7);x.lineJoin='round';
  const body=()=>{x.beginPath();x.moveTo(0,-H*.86);x.bezierCurveTo(R*.5,-H*1.12,R*1.06,-H*.72,R*1.04,H*.05);x.bezierCurveTo(R*1.03,H*.72,R*.56,H*1.02,0,H*.98);x.bezierCurveTo(-R*.56,H*1.02,-R*1.03,H*.72,-R*1.04,H*.05);x.bezierCurveTo(-R*1.06,-H*.72,-R*.5,-H*1.12,0,-H*.86);x.closePath()};
  x.save();body();x.clip();let g=x.createLinearGradient(0,-H,0,H);g.addColorStop(0,lit?'#a4521d':'#6f3a1b');g.addColorStop(.45,lit?'#8a3f12':'#54290f');g.addColorStop(1,'#241007');x.fillStyle=g;x.fillRect(-R*1.2,-R*1.2,R*2.4,R*2.4);
  /* ribs run from the stem to the foot, closer together towards the sides */
  for(let i=-4;i<=4;i++){const a=(i+.5*(i<0?1:-1)*0)*.36+turn*.18,q=Math.sin(a);x.strokeStyle='rgba(24,8,2,.42)';x.lineWidth=R*.055*Math.cos(a*.9)+.6;x.beginPath();x.moveTo(q*R*.18,-H*.9);x.bezierCurveTo(q*R*1.25,-H*.7,q*R*1.3,H*.6,q*R*.3,H);x.stroke();x.strokeStyle=lit?'rgba(255,170,90,.10)':'rgba(255,180,120,.07)';x.lineWidth=R*.1;const b=a+.17,z=Math.sin(b);x.beginPath();x.moveTo(z*R*.18,-H*.86);x.bezierCurveTo(z*R*1.25,-H*.7,z*R*1.3,H*.6,z*R*.3,H);x.stroke()}
  g=x.createRadialGradient(0,-H*.1,R*.35,0,0,R*1.12);g.addColorStop(0,'rgba(10,4,2,0)');g.addColorStop(1,'rgba(8,4,6,.72)');x.fillStyle=g;x.fillRect(-R*1.2,-R*1.2,R*2.4,R*2.4);
  g=x.createRadialGradient(-R*.42,-H*.86,0,-R*.42,-H*.8,R*.62);g.addColorStop(0,'rgba(196,186,240,.62)');g.addColorStop(.35,'rgba(150,140,205,.2)');g.addColorStop(1,'rgba(150,140,205,0)');x.fillStyle=g;x.fillRect(-R*1.2,-R*1.2,R*2.4,R*1.4);
  const P=([a,b])=>{const t=a*1.12+turn*.55;return [Math.sin(clamp(t,-1.5,1.5))*R*.98,(b*1.06+.02)*H*(1-.06*t*t)]},F=FACES[fi%3],path=(o=0)=>{x.beginPath();for(const s of [...F.e,F.m]){s.forEach((p,i)=>{const [a,b]=P(p);i?x.lineTo(a+o,b+o*.6):x.moveTo(a+o,b+o*.6)});x.closePath()}};
  if(lit){x.shadowColor='#ff7a1e';x.shadowBlur=R*.55*S;path();x.fillStyle='#ff7a1e';x.fill();x.shadowBlur=0}
  path();x.fillStyle=lit?'#c2440c':'#1a0904';x.fill();x.save();path();x.clip();path(R*.035);
  if(lit){g=x.createRadialGradient(turn*R*.5,H*.42,0,turn*R*.5,H*.3,R*.95);g.addColorStop(0,'#fff1b0');g.addColorStop(.22,'#ffc24a');g.addColorStop(.55,'#ff8420');g.addColorStop(1,'#ea4c10');x.fillStyle=g;x.fill()}else{x.fillStyle='#0c0402';x.fill()}x.restore();x.restore();
  /* the stem */
  g=x.createLinearGradient(-R*.1,0,R*.16,0);g.addColorStop(0,'#59603a');g.addColorStop(1,'#23260f');x.fillStyle=g;x.beginPath();x.moveTo(-R*.15,-H*.84);x.quadraticCurveTo(-R*.06,-H*1.02,-R*.03,-H*1.3);x.lineTo(R*.15,-H*1.36);x.quadraticCurveTo(R*.1,-H*1.04,R*.17,-H*.84);x.quadraticCurveTo(0,-H*.77,-R*.15,-H*.84);x.fill();return c};return {R,on:mk(true),off:mk(false)}}
SEASON.hallow=(w,h,day,env)=>{const [mx,MY,mr]=env.moon||[w*.2,h*.27,Math.min(h*.33,w*.2)],MN=keep('moon'+Math.min(560,Math.round(mr*2*1.2)),()=>grinMoon(Math.min(560,Math.round(mr*2*1.2)))),O=spr(255,120,30),PK=(env.perch||[]).map((q,i)=>({...q,...keep(['lamp',q.R,q.f??i,q.t||0].join(),()=>lantern(q.R,q.f??i,q.t||0,day)),lit:1,k:1,p:i*9.3}));let my=MY;if(age<4)PK.forEach((p,i)=>{p.due=1.5+i*.32;p.lit=p.k=0});
 const W=176,H=Math.round(W*h/w),fc=cv(W,H),fx=fc.getContext('2d'),I=fx.createImageData(W,H),D=I.data,sc=h/H,bats=Array.from({length:6},(_,i)=>({x:mx+mr+i*30,y:my+30*(i%3),vx:0,vy:0,p:i*1.7,s:.75+(i%3)*.25}));let k0=0,fr=0,grin=.9;
 /* storm clouds: long torn banks, lit where the moon is behind them */
 const sky=t=>{let k=0;for(let j=0;j<H;j++)for(let i=0;i<W;i++,k+=4){const X=i*sc/h,Y=j*sc/h,q=X*.5+Y*.0,a=n3(X*1.5-t*.016,Y*3.1+X*.8,t*.012),b=n3(X*3.4-t*.026+a*.9,Y*6.2+X*1.7,t*.02+4),c=n3(X*8-t*.04+b,Y*13+X*4,t*.03+8),v=ss(-.42,.62,a+.52*b+.26*c+.1),dx=(i*sc-mx)/mr,dy=(j*sc-my)/mr,d=Math.hypot(dx,dy),L=Math.exp(-Math.max(0,d-.8)*1.15),e=clamp(b*.9+c*.7+.3,0,1),li=.22+.78*L;
   D[k]=lerp(10,74+58*L,v*li*(.35+.65*e));D[k+1]=lerp(16,92+62*L,v*li*(.35+.65*e));D[k+2]=lerp(31,136+62*L,v*li*(.4+.6*e));D[k+3]=255*(d<1.0?clamp((v-.3)*1.35,0,.74)*ss(.2,1,d*.8+.25):lerp(ss(1,1.03,d),1,0)*.0+clamp(.3+v*.7,0,1))}fx.putImageData(I,0,0)};
 return {fps:30,hit:(X,Y)=>PK.some(p=>Math.hypot(X-p.x,Y-p.y+p.R*.75)<p.R*1.1),click(X,Y){for(const p of [...PK].reverse())if(Math.hypot(X-p.x,Y-p.y+p.R*.75)<p.R*1.1){p.lit=p.lit?0:1;break}},
  draw(x,t,dt,m){/* the moon comes up behind the clouds, and grins; then the lanterns, one by one */
   my=MY+(h-MY+mr*1.1)*(1-lands(.1,2.1));for(const p of PK)if(p.due&&age>p.due){p.due=0;p.lit=1}if(fr++%2===0||age<2.4)sky(t);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0a1122');g.addColorStop(.6,'#111d36');g.addColorStop(1,'#0b111e');x.fillStyle=g;x.fillRect(0,0,w,h);
   const q=x.createRadialGradient(mx,my,mr*.9,mx,my,mr*2);q.addColorStop(0,'rgba(132,158,208,.42)');q.addColorStop(.35,'rgba(92,120,178,.17)');q.addColorStop(1,'rgba(60,90,150,0)');x.fillStyle=q;x.fillRect(0,0,w,h);
   const on=m&&Math.hypot(m[0]-mx,m[1]-my)<mr?1:0;grin+=((on?1:.9)-grin)*(1-Math.exp(-dt*2.2));x.drawImage(MN.base,mx-mr,my-mr,mr*2,mr*2);x.globalAlpha=grin*comes(1.5,.8);x.drawImage(MN.face,mx-mr,my-mr,mr*2,mr*2);x.globalAlpha=1;
   x.imageSmoothingQuality='high';x.drawImage(fc,0,0,w,h);
   for(const [i,b] of bats.entries()){const a=t*.24+i*.42,tx=mx+Math.cos(a)*mr*(1.25+.16*i)+mr*.5,ty=my+mr*.2+Math.sin(a*2)*mr*.4+i*8;let ax=(tx-b.x)*1.1,ay=(ty-b.y)*1.1;if(m){const d=Math.hypot(b.x-m[0],b.y-m[1])||1;if(d<120){ax+=(b.x-m[0])/d*900;ay+=(b.y-m[1])/d*900}}b.vx=(b.vx+ax*dt)*Math.exp(-dt*1.1);b.vy=(b.vy+ay*dt)*Math.exp(-dt*1.1);b.x+=b.vx*dt;b.y+=b.vy*dt;const f=Math.sin(t*11+b.p),s=b.s*7.5*lands(1.1+i*.1,.8);x.fillStyle='#050810';x.save();x.translate(b.x,b.y);x.rotate(clamp(b.vx*.003,-.4,.4));x.beginPath();x.moveTo(0,-s*.3);for(const k of [1,-1]){x.moveTo(0,-s*.3);x.quadraticCurveTo(k*s*.7,-s*(.5+f*.7),k*s*1.9,-s*f*.75);x.quadraticCurveTo(k*s*1.35,s*(.12-f*.4),k*s*1.05,s*(.34-f*.3));x.quadraticCurveTo(k*s*.7,s*.02,k*s*.4,s*.42);x.lineTo(0,s*.5)}x.fill();x.beginPath();x.ellipse(0,0,s*.22,s*.5,0,0,TAU);x.fill();x.restore()}
   if(!env.over)this.lamps(x,t,dt);grain(x,w,h)},
  lamps(x,t,dt){for(const p of PK){p.k+=(p.lit-p.k)*(1-Math.exp(-dt*7));const f=p.k*(.84+.2*n3(t*3.4,p.p,0)+.12*n3(t*10,p.p,3)),R=p.R,z=R*3,X=p.x-R*1.5,Y=p.y-R*.81-R*1.7;x.globalAlpha=.3*clamp(f,0,1);x.drawImage(O,p.x-R*2.6,p.y-R*2.9,R*5.2,R*4.4);x.globalAlpha=1;x.drawImage(p.off,X,Y,z,z);x.globalAlpha=clamp(f,0,1);x.drawImage(p.on,X,Y,z,z);x.globalAlpha=1}},
  top(x,t,dt){if(env.over)this.lamps(x,t,dt)}}};
/* ---- people by the fire: small figures against the light. Hands and feet are placed, elbows and knees follow ---- */
function bend(x,ax,ay,bx,by,l1,l2,side,w0,w1){const dx=bx-ax,dy=by-ay,d=clamp(Math.hypot(dx,dy),.01,(l1+l2)*.999),a=Math.atan2(dy,dx),k=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1))*side,kx=ax+Math.cos(a+k)*l1,ky=ay+Math.sin(a+k)*l1,ex=ax+Math.cos(a)*d,ey=ay+Math.sin(a)*d;x.lineWidth=w0;x.beginPath();x.moveTo(ax,ay);x.lineTo(kx,ky);x.stroke();x.lineWidth=w1;x.beginPath();x.moveTo(kx,ky);x.lineTo(ex,ey);x.stroke();return [ex,ey]}
/* p: x, y of the ground under them, H height, f facing (1 right), dress, run (stride phase or null), air 0-1, lean, hands [[x,y]|null,[x,y]|null] */
function figure(x,p,t){const {H,f}=p,L=H*.245,A=H*.165,run=p.run!=null,hipx=p.x,air=p.air||0,bob=run&&!air?Math.abs(Math.sin(p.run))*H*.035:Math.sin(t*1.1+p.s)*H*.004,hipy=p.y-H*(run?.475:.5)-bob-(p.lift||0),ln=(p.lean||0)*f,shx=hipx+Math.sin(ln)*H*.3+(run?0:Math.sin(t*.8+p.s)*H*.008),shy=hipy-Math.cos(ln)*H*.3,hx=shx+Math.sin(ln)*H*.1+f*H*.012,hy=shy-H*.115;
 x.lineCap='round';x.lineJoin='round';
 const foot=q=>{if(air){return q?[hipx+f*H*(.16+.12*air),hipy+H*(.4-.14*air)]:[hipx-f*H*(.2+.16*air),hipy+H*(.34-.1*air)]}if(run){const a=p.run+(q?0:Math.PI),r=Math.cos(a)*H*.27,u=Math.max(0,Math.sin(a))*H*.17;return [hipx-f*r*-1,p.y-u]}return [hipx+(q?1:-1)*H*.042,p.y]};
 const legs=()=>{for(const q of [0,1]){const [a,b]=foot(q),e=bend(x,hipx+(q?.018:-.018)*H,hipy,a,b-H*.015,L,L,-f,H*.075,H*.052);x.lineWidth=H*.045;x.beginPath();x.moveTo(e[0],e[1]);x.lineTo(e[0]+f*H*.05,e[1]+H*.008);x.stroke()}};legs();
 /* shirt or dress */
 x.beginPath();x.moveTo(shx-H*.075,shy+H*.01);x.quadraticCurveTo(shx,shy-H*.035,shx+H*.075,shy+H*.01);if(p.dress){const sw=(run?-f*H*.1*(1+air):Math.sin(t*1.3+p.s)*H*.014),hem=hipy+H*(air?.27:.36);x.lineTo(hipx+H*.052,hipy-H*.05);x.quadraticCurveTo(hipx+H*.11,hipy+H*.12,hipx+H*.15+sw*(f>0?.5:1.3),hem);x.quadraticCurveTo(hipx+sw,hem+H*.03,hipx-H*.15+sw*(f>0?1.3:.5),hem);x.quadraticCurveTo(hipx-H*.11,hipy+H*.12,hipx-H*.052,hipy-H*.05)}else{x.lineTo(hipx+H*.068,hipy+H*.06);x.lineTo(hipx-H*.068,hipy+H*.06)}x.closePath();x.fill();
 p.hands.forEach((h,i)=>{const k=i?1:-1,sx=shx+k*H*.066,sy=shy+H*.025,a=h||(run?[sx+f*Math.cos(p.run+(i?0:Math.PI))*H*.17,sy+H*.2]:[sx+k*H*.03,sy+H*.31]);bend(x,sx,sy,a[0],a[1],A,A*1.02,run&&!h?f:k*(h&&h[1]<sy?-1:1),H*.045,H*.034)});
 x.lineWidth=H*.045;x.beginPath();x.moveTo(shx,shy);x.lineTo(hx,hy+H*.05);x.stroke();x.beginPath();x.ellipse(hx,hy,H*.049,H*.062,ln*.6,0,TAU);x.fill();if(p.dress){x.beginPath();x.ellipse(hx-f*H*.022,hy+H*.03,H*.046,H*.075,f*.25+(run?f*.5:0),0,TAU);x.fill()}
 return {hx,hy,H,ln,shx,shy}}
const crown=(x,q,c1,c2)=>{const {hx,hy,H,ln}=q;x.save();x.translate(hx,hy-H*.036);x.rotate(ln*.6);for(let i=0;i<9;i++){const a=i/8*Math.PI,X=-Math.cos(a)*H*.064,Y=-Math.sin(a)*H*.008;x.fillStyle=i%2?c1:c2;x.beginPath();x.ellipse(X,Y,H*.021,H*.014,(i%2?.5:-.5),0,TAU);x.fill()}x.restore()};
SEASON.jani=(w,h,day,env)=>{const G=env.ground,fx=env.fire??w*.5,s=env.fs||1,P=[],E=[],A=spr(255,196,96),B=spr(255,126,34),C=spr(196,52,18),wr=env.wr&&keep(['wr',env.wr.r,day].join(),()=>wreath(env.wr.r*2,day)),H=84*s,D=x=>G+2+((x-fx)/w)**2*10;let boost=0,side=-1,go=null,wait=age<1?2.1:5,struck=age>1;
 const dark=day?'#4a4540':'#0b0d10',far=day?'#77736b':'#171513',rim=day?'#e08a3c':'#e8873a',lf=day?['#5f8146','#80a05a']:['#39532f','#587a40'];
 /* where they stand: two half rings, a gap in front for whoever jumps */
 const S=[[-128,1,1],[-101,.96,0],[-214,.98,0],[-240,1,1],[108,1,0],[135,.97,1],[222,1,1],[249,.98,0]].map(([x,z,dress],i)=>({x:fx+x*s,H:H*z,dress,s:i*2.1,f:x<0?1:-1})),BK=[[-60,1],[-36,0],[40,1],[64,0]].map(([x,dress],i)=>({x:fx+x*s,H:H*.8,dress,s:i*1.7+20,f:x<0?1:-1}));
 const both=(x,list,col,edge,t)=>{const out=[];for(const p of list){const k=p.x<fx?1:-1;x.fillStyle=x.strokeStyle=edge;x.globalAlpha=.75*fl;x.save();x.translate(k*1.3*s,-.5);figure(x,p,t);x.restore();x.globalAlpha=1;x.fillStyle=x.strokeStyle=col;out.push(figure(x,p,t))}out.forEach(q=>crown(x,q,...lf))};let fl=1;
 const pair=(a,b,up,t)=>{const mx=(a.x+b.x)/2,y=(p=>p.y-(p.lift||0)-p.H*(up?.72:.5))(a);const l=a.x<b.x?a:b,r=l===a?b:a;l.hands=[l.hands?.[0]||null,[mx,y]];r.hands=[[mx,y],r.hands?.[1]||null]};
 return {fps:60,warm:40,hit:(X,Y)=>Math.abs(X-fx)<130*s&&Y<G+14&&Y>G-120*s,click(X,Y){if(this.hit(X,Y)){wait=0;boost=Math.max(boost,.35)}},
  draw(x,t,dt,m){const g=x.createLinearGradient(0,0,0,G);(day?[[0,'#dbe5ee'],[.65,'#e9ebe9'],[1,'#f5e3cc']]:[[0,'#111824'],[.6,'#1b2736'],[.9,'#36424c'],[1,'#5a5248']]).forEach(q=>g.addColorStop(...q));x.fillStyle=g;x.fillRect(0,0,w,h);boost*=Math.exp(-dt*.9);
   const f0=comes(.25,1.2);fl=(.85+.15*n3(t*2.4,0,0)+boost*.35)*f0;const R=Math.min(w*.32,h*.62)*fl;x.fillStyle=day?'#8d9c86':'#10161a';x.beginPath();x.moveTo(0,h);for(let a=0;a<=w+8;a+=8)x.lineTo(a,D(a)-9*Math.abs(n3(a*.003,3,3))*Math.min(1,Math.abs(a-fx)/(300*s))-(3*n3(a*.011,8,2))*Math.min(1,Math.abs(a-fx)/(280*s)));x.lineTo(w,h);x.fill();
   x.globalAlpha=(day?.34:.4)*fl;x.drawImage(B,fx-R,G-R*.72,R*2,R*1.25);x.globalAlpha=1;
   /* the ring */
   for(const p of [...S,...BK]){p.y=D(p.x)+(BK.includes(p)?-3*s:3*s);p.hands=[null,null]}pair(BK[0],BK[1],0,t);pair(BK[2],BK[3],0,t);pair(S[0],S[1],0,t);pair(S[3],S[2],0,t);pair(S[4],S[5],0,t);pair(S[6],S[7],0,t);
   both(x,BK,far,day?'#c98d55':'#8a4c22',t);
   x.lineCap='round';for(const [a,b,c,d] of [[-26,4,15,-9],[26,4,-15,-9],[-18,6,20,2],[-6,5,-3,-18],[9,5,3,-18]]){x.strokeStyle=day?'#6b4a30':'#2a1b13';x.lineWidth=5.5*s;x.beginPath();x.moveTo(fx+a*s,G+b*s);x.lineTo(fx+c*s,G+d*s);x.stroke();x.strokeStyle=`rgba(255,140,60,${.5*fl})`;x.lineWidth=1.3*s;x.beginPath();x.moveTo(fx+a*s*.8,G+(b-2)*s);x.lineTo(fx+c*s,G+(d-2)*s);x.stroke()}
   both(x,S,dark,rim,t);
   /* a couple, hand in hand: they wait, run, leap, and stop on the other side */
   const X0=172*s,XT=46*s,pos=[],V=178*s;if(!go){wait-=dt;if(wait<=0)go={x:-X0,v:0,ph:0,air:0}}
   let cx=X0*side,run=null,lift=0,air=0,f=-side,lean=0;if(go){const q=go;if(q.x<-XT)q.v=Math.min(V,q.v+V*1.7*dt);else if(q.x>XT)q.v=Math.max(26*s,Math.min(q.v,(X0-q.x)*2.6+18*s));q.x+=q.v*dt;q.ph+=q.v*dt/(H*.2);run=q.ph;lean=.2*q.v/V;if(q.x>-XT&&q.x<XT){const u=(q.x+XT)/(2*XT);lift=4*u*(1-u)*58*s;air=Math.sin(Math.PI*u);lean=.26-.3*u;if(!q.lit&&u>.45){q.lit=1;boost=Math.max(boost,.7);for(let i=0;i<30;i++)E.push({x:fx+(Math.random()-.5)*40*s,y:G-16*s,vx:(Math.random()-.5)*80+V*.2*f,vy:-70-Math.random()*120,l:0,m:1.2+Math.random()*1.6,p:Math.random()*TAU})}}cx=q.x*-side*-1*(side<0?1:-1)*(1);cx=side<0?q.x:-q.x;if(q.x>=X0-1){side=-side;go=null;wait=16+Math.random()*10;cx=X0*side;run=null;lean=0;f=-side}}
   const W2=13*s,cp=[0,1].map(i=>({x:fx+cx+(i?W2:-W2),y:D(fx+cx)+5*s,H:H*(i?1:.95),dress:!i,s:i*3+40,f,run:run==null?null:run+i*.5,lift,air,lean,hands:[null,null]}));pair(cp[0],cp[1],lift>4,t);
   both(x,cp,dark,rim,t);
   /* a spark; the fire catches, and its light finds them */
   if(!struck&&age>.2){struck=true;for(let i=0;i<16;i++)E.push({x:fx+(Math.random()-.5)*10*s,y:G-10*s,vx:(Math.random()-.5)*110,vy:-40-Math.random()*90,l:0,m:.5+Math.random()*.9,p:Math.random()*TAU})}
   if(age<4)darkness(x,w,h,fx,G-34*s,Math.hypot(w,h)*3*comes(.25,2.7)**1.8,day?'150,160,166':'5,7,11');
   P.acc=(P.acc||0)+dt*(74+boost*70)*f0;while(P.acc>1){P.acc--;const u=Math.random()+Math.random()-1;P.push({x:u*24*s,x0:u,l:0,m:.6+Math.random()*.7*(1-Math.abs(u)*.55),r:(9+Math.random()*10)*s,p:Math.random()*TAU})}const wd=n3(t*.35,4,4)*18+(lift?f*lift*.35:0),dip=1-.35*air;x.globalCompositeOperation=day?'source-over':'lighter';
   for(const p of P){p.l+=dt;const u=p.l/p.m;if(u>=1)continue;const Z=(80+boost*46)*s*(.2+.8*f0)*(1-.35*Math.abs(p.x0))*dip,X=fx+p.x*(1-u*.62)+Math.sin(t*5+p.p+u*5)*4*u*s+wd*u*u*s,Y=G-5*s-Z*u,r=p.r*(1.05-u*.85)*(.3+.7*f0),a=Math.min(1,u*6)*(1-u);x.globalAlpha=a*(day?.7:.36);x.drawImage(u<.26?A:u<.62?B:C,X-r,Y-r*1.5,r*2,r*3)}x.globalCompositeOperation='source-over';
   for(let i=P.length;i--;)if(P[i].l>=P[i].m)P.splice(i,1);if(Math.random()<dt*6)E.push({x:fx+(Math.random()-.5)*24*s,y:G-36*s,vx:(Math.random()-.5)*20,vy:-34-Math.random()*44,l:0,m:2+Math.random()*2.2,p:Math.random()*TAU});
   for(const e of E){e.l+=dt;e.vy*=Math.exp(-dt*.35);e.x+=(e.vx+Math.sin(t*2+e.p)*14+wd*.5)*dt;e.y+=e.vy*dt;x.globalAlpha=Math.max(0,1-e.l/e.m);x.fillStyle=day?'#d8691c':'#ffc27a';x.beginPath();x.arc(e.x,e.y,1.15,0,TAU);x.fill()}for(let i=E.length;i--;)if(E[i].l>E[i].m)E.splice(i,1);x.globalAlpha=1;
   if(wr){const q=env.wr,z=wr.width/2;x.globalAlpha=comes(1.6,1);x.drawImage(wr,q.x-z/2,q.y-z/2,z,z);x.globalAlpha=1}grain(x,w,h)}}};
/* ---- the belt (design/round131.html): it tells its two seasons by the state it is in. In November, a state made for the
   first time, it starts as bare threads and is woven further every day. In May, independence restored, it is torn in two and
   the ends come closer. The sign in the middle comes in on the day itself, a holiday: before it there is an empty place, after
   it the sign is there. env.belt: s nov|may, d the day of the season from 0, y the year, k what is kept under, set chosen by hand ---- */
/* a belt from Lielvārde, plate 430a of "Latvju raksti", read from the chart thread by thread: 33 across, 987 long */
const BELT=(b=>{const o=new Uint8Array(32571);for(let i=0;i<o.length;i++)o[i]=b.charCodeAt(i>>3)>>(7-(i&7))&1;return o})(atob('x8RdHHHHHEcdwcQR38RxHH3HHF0ccdwcRBx8RBEfHHEc3dwcXXx8RxxcHHHEBR8dwRHdx8RZ/HHHHdwdwcXHH8Rx8d3HHFx8cdwHHBx8UR8fHHwd3dwfHHx8RR8cHHAdxx8dHHHdx8cR/HHRwdwd3HHHH80R8d3EQdx8cBHHHB0ccR8fXRwd3ZxHHHxEER8cERwdxxxdHHHfHEcR/cQRwdxxHHHHHF0R8ZwcQdxcRBHHHHEccRwcXRwcRxxHHHHEER0dwRwcx8RdHHHHHEcdwcQR38RxHH3HHF0ccdwcRBx8RBEfHHEc3dwcXXx8RxxcHHHEBx8dwRHdx8RZ/HHHHdwdwcXHH8Rx8d3HHFx8cdwHHBx8UR8fHHwd3dwfHHx8RR8cHHAdxx8dHHHdx8cR/HHRwdwd3HHHH80R8d3EQdx8cBHHHB0ccR8fXRwd3ZxHHHxEER8cERwdxxxdHHHfHEcR/cQRwdxxHHHHHF0R8ZwcQdxcRBHHHHEccRwcXRwcRxxHHHHEER0dwRwcx8RdHHHHHEcdwcQR38RxHH3HHF0ccdwcRBx8RBEfHHEc3dwcXXx8RxxcHHHEBx8dwRHdx8RZ/HHHHdwdwcXHH8Rx8d3HHFx8cdwHHBx8UR8fHHwd3dwfHHx8RR8cHHAdxx8dHHHdx8cR/HHxwdwd3HHHH8cR8d3Bwdx8cHHHHBxwcR8fcRwd3fHHHHxwcR8cERwdxxHHHHHcdwcR/x8Rwd3HHHHHdwcR8Z8RwdxHHHHHB8dwcRdx8RwfHHHHH8dwcR1x8RwcHHHHHER8dwcwdx8R3HHHHHR8dwcYdx8RxHHHHHEcR8dwxwdx8XHHHHHcR8dwZwdx8RHHHHHBwcR8dcRwdx/HHHHHwcR8d0Rwdx8HHHHHEdwcR8x8Rwd3HHHHHdwcR8Z8RwdxHHHHHB8dwcRdx8RwfHHHHH8dwcR1x8RwcHHHHHER8dwcwdx8R3HHHHHR8dwcYdx8RxHHHHHEcR8dwxwdx8XHHHHHcR8dwZwdx8RHHHHHBwcR8dcRwdx/HHHHHwcR8d0Rwdx8HHHHHEdwcR8x8Rwd3HHHHHdwcR8Z8RwdxHHHHHB8dwcRdx8RwfHHHHH8dwcR1x8RwcHHHHHER8dwcwdx8R3HHHHHR8dwcYdx8RxHHHHHEcR8dwxwdx8XHHHHHcR8dwZwdx8RHHHHHBwcR8dcRwdx/HHHHHwcR8d0Rwdx8HHHHHEdwcR8x8Rwd3HHHHHdwcR8Z8RwdxHHHHHB8dwcRdx8RwfHHHHHwdwcR0R8RwcHHHHHFx8dwc8dx8R3HHHHHcQdwcZwR8RxHHHHHEdx8dwx8dx8XHHHHHccQdwZxwR8RHHHHHBwdx8dcR8dx/HHHHHwccQd0RxwR8HHHHHEdwdx8x8R8d3HHHHHdwccQd8RxwR3HHHHHcdwdxdx8R8fXHHHHxdwccUF8RxwEXHHHEHcdwdR9x8R9d3HHH3Hdwcfd18Rxd8XHHB3BcdwHRFx8R9B3HHd0fdwfHXd8Rwdx3HER3dcdEffFx5HdwXHRx0Rd0cHQd8HEdH3ERH13cQR3cdxEcd3XFHB3xcRxHcFxER9EXEEd0HcRHHR5xRwddcUcR3HEREfdxBBHd8RERx3EcUcHZHxHEdR3ERH0ccQR3R3FEcZHxFHBEcQRxERERERxBHEEfER8RHcUdxRxxHHEccUdxR3ER8RHxBHEEcREREREcQRxBHxFHBR3FEccccQR3R3ERHxHxHEdEcUcHcRERx3xBBHd/EREfdcUcR3BxRwddcRHHR/EEd0HxER9EURxHcFFHB3xZEcd3XQR3cd0RH13cHEdH3EcHQd8Rx0RdxHdwXHEffFwcR3dcRwdx3xHHXd3Ed0fccR9B3BxHRFxHB3BfERd8XcQXd1xxE3HcHFFd3EcRR98REcHdxBHEXHER0FwcUcxcRxR3XxERHd3EEEfccRER3BxRxFxHEfEfERHcXcQRxxxxFHcUHFEfEEcQRxERERERxBHEEfER8RHcUdxRxxHHEccUdxR3ER8RHxBHEEcREREREcQRxEHFEfExxFHcXcQRxxfERHcVxHEfE3BxRxHccRERd3EEEfXxERHxcRxR0FwcUcEXHER0HdxBHR98REdd3EcR3HcHFHd1xxEd8XcQR3BfERHRFxHEdB3Bxx0fccXHXd3Ecdx3xHHXdcRx0fFwcdBwXHHRERdx3BQd8d8VH3Hd113cVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV6+Kj6+7goO7voiIvrug4Lu46Pi4+DruuDiO47iODruuD46Pi47ug4LuvoiIvu7goO76+Kj67u667u7jvuO+u7u7ro+474qDuDuCiLiOiOC4j6D4uI7o7riOOuO4jg7juI4ju74iI++7iCO7uOIjjrg4o4O4jiOI+I+IiPiO4gjojjiI4I4OKOCOI4jiIiPiIggjuIIiI44iOKODij4jiOI+KIjijiII4iIgiOIIIijiIiOI4jiD4iKOA7iCI4OOIgjrg4oiP4jiOI/iIo4OuIIjjg4iCO4DiiI+KOI4jiIiOKIggjiIIiI4giOKOIij4jiOI+KODijiI44iIgjuIIIiPiIiOI4jiDijg4g4iOOIuII7iPiIj4j4jiOI7g4o4OuOIjju7iCO774iI+7uI4juO4OI7jrjiOu4u4jo+C+I6DiLiOiKDuDuCo+474uu7u7r7jvuO7u667u6+Kj6+7goO7voiIvrug4Lu46Pi4+DruuDiO47gODruuD46Pi47ug4LuvoiIvu7goO76+Kj67u667u7jvuO+u7u7ro+474qDuDuCiLiOiOC+D6D4u47o7rjuOuO4Pg7juI4ju74iI++7iCO7uOIjjrg4o4O4jiOI/iIoiPuIIgjo4iCI4DiiKOCOI4jiIiPiIggjuIIiI44iOKOPij4jjuI+I444jiPiDiIjuCOII4444iPiDvijuCPuI44444iPuOPiDvjjuo44444iPviDCDvuCKI44444iPiDqKDuCPCI4444giPuOoiDvjiOI444IiiPuIgiDvjiII44+KIiPj4jiDuOCIo44iIIiPg4iCDuuCiI4/iI4iP44iKDruCCI4PiIgiI44oiDjuCOI+PiIij444giOPuCIIjviKIg444jiOPuCIrjviII4444iHiDuCiuCPiI44444iiDvuCGCPviI44444ruOPuCPjjviI44444jviDuKPuCPiI4444gjiDuIiOCPiOI444j4juOI+KPjijiI44iIgjuIIIiPiIiOI4jiDiiKOA4iCI4uIIgjviIoiP4jiOI7g4o4uuOIjju7iCO774iI+7uI4juO4Pg7jrjuOu4u47o+C+D6DiLiOiKDuDuCo+474uu7u7r7jvuO7u667uO+Kj7g7goO4LoiIuiOg4Lij6Pi+I7ruu4Oe47jh7ruu4n6Pi+KOg4LiLoiIug7goO4P+Kj7ju667u7jvuO+u7u7ro+474qDuDuCiLiOiOC+D6D4u47o7rjuOuO4Pg7juI4ju74iI++7iCO7uOIjjrg4o4u4jiOI/iIoiPuIIgjo4iCI4DiiKOCOI4jiIiPiIggjuIIiI44iOKOPij4jjuI+I444jiOCDiIjiCOII4444iPuDvijviPuI44444iPuCDiDviCOI44444iPuDvKDviPqI4444giPuCIiDviDOI4444iiPuDgiDviKII444KIiPuIjiDvjiIo44+IIiPu4iCDvmCiI44iI4iPg4iKDuuCCI4/iIgiP44oiDruCOI4PiIiiI44giDPuCII7viKIj444jiKPuCIoDviIIg444iCiPuCiODviI44444iOCPuCCiDviIg4444ouCPuCHiDviI44444jviPuCPuDviI44444jiCPuKOCDviI4444gjviOIiPuDiOI444j4jiOI+KODijiI44iIgjuIIIiPiIiOI4jiDiiKOA4iCI4uIIgjviIoiP4jiOI7g4o4OuOIjju7iCO774iI+7uI4juO4Pg7jrjuOu4u47o+C+D6DiLiOiKDuDuCo+474uu7u7r7jvuO7u667uO+Kj7g7goO4LoiIuiOg4Lij6Pi+I7ruu4OO47jg7ruu4j6Pi+KOg4LiLoiIug7goO4O+Kj7ju667u7jvuO+u7u7ro+474qDuDuCiLiOiOC+D6D4u47o7rjuOuO4Pg7juI4ju74iI++7iCO7uOIjjrg4o4O4jiOI/iIoiPuIIgjo4iCI4DiiKOCOI4jiIiPiIggjuIIiI64iOKO7ij4jvuI+I7u4jiO47iIjuDuII7iO4iPuDriju47uI47u+4iPvu7iDu7juI464O4iPuI7CDu4OqI47ju4iPu76CDu+7CI47uI4iPrgiCDu4iCI47gI4iPuIiCDu7iCI47+I4iPu4iCDuuCCI47iI4iPo4iCDuuCCI4/iI4iP44iCDruCCI4viI4iO44iCDruCCI7viI4j+44iCO7uCCIjviI4gO44iCI7uCCIOviI4ju44iG77uCC+7viI7uO44irg7uCG4jviI7g644juO7uCO7vviI77u44ju47uKOuDviI7iO4gjuDuIiO47iOI7u4j4jvuI+KO7ijiI64iIgjuIIIiPiIiOI4jiDiiKOA4iCI4uIIgjviIoiP4jiOI7g4o4OuOIjju7iCO774iI+7uI4DuO4Pg7jrjuOu4u47o+C+D6DiLiOiKDuDuCo+474uu7u7r7jvuO7u667uO+Kj7g7goO4LoiIuiOg4Lij6Pi+I7ruu4OO47jg7ruu4j6Pi+KOg4LiLoiIug7goO4O+Kj7ju667u7jvuO+u7u7ro+474qDuDuCiLiOiOC446D4uPjo7r44+uO7iO7juODju7g44O++DuD7u4Pg7rjg4OO4OCDg7g4A4OODgODg4ODg4jg44OOODuDj4/3f4+ODuDjjg44OI4ODg4ODgODjg4A4O4OCDg/jg4OP+4Pg7++DuD7/g/4P7uO7juI7iO4gL6C+giOIjiKj4o+KI/iO4ij4o+KiOIjiIL6C+gI7iO4juO7ju/g/4P++DuD7+4Pg7/jg4OP4OCDg7g4A4OODgODg4ODg4jg44OOODuDj4/3f4+ODuDjjg44OI4ODg4ODgODjg4A4O4OCDg/jg4OP+4Pg7++DuD7/g/4P7uO7juI7iO4gL6C+giOIjiKj4o+KI7iO4ij4o+KiOIjiIL6C+gI7iO4juO7ju/g/4P++DuD7+4Pg7/jg4OP4OCDg7g4A4OODgODg4ODg4jg44OOODuDj4/3f4+ODuDjjg44OI4ODg4ODgODjg4A4O8OCDg7jg4OOu4Pg7q+DuD6rg44OuuODjr67iO67r44+uuuPjrrq446u6riOq+uuDrrr646+qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqoA=='));let weaveDay=1;
/* n days, `on` the holiday, sg the rows of the belt where a sign is centred: one a year */
const BELTS={nov:{n:15,on:7,sg:[746,944,514,724,506,841]},may:{n:14,on:10,sg:[928,307,612,770,625,651]}},BS={k:'',s:'',u:0,pos:0,pick:null,x:0,y:0,rad:0};
SEASON.belt=(w,h,day,env)=>{
 const NR=BELT.length/33,c=env.cell||3,q=c/3,HH=37*c,{s,d,y:yr,k:key,set}=env.belt||{s:'nov',d:14,y:2026},D=BELTS[s],year=D.sg[((yr-(s==='nov'?2026:2027))%6+6)%6],y=env.band??h*.56,cx=w/2,cy=y+HH/2,LW=NR*c,small=!env.belt;
 const st=small?{u:d,pos:200,pick:null,rad:0}:BS;
 if(!small&&BS.k!==key){const same=set&&BS.s===s,was=set?null:host.belt(key);BS.k=key;BS.s=s;if(!same){BS.u=was?.u??(set?d:0);BS.pick=was?.pick??null;BS.rad=1e4;BS.pos=((yr-2026)*61+(s==='nov'?200:767))%NR}if(!was&&!set)host.belt(key,{u:0,pick:null})}
 const keepIt=()=>{if(!small&&!set)host.belt(key,{u:BS.u,pick:BS.pick})};
 /* the red of the flag; its white is softer in the dark */
 const red=day?[157,34,53]:[164,38,58],white=day?[247,244,238]:[208,204,197],[A,B]=s==='nov'?[red,white]:[white,red],rgb=a=>`rgb(${a})`,at=(j,i)=>BELT[((j%NR+NR)%NR)*33+i],HOLE=[],mix=(a,b,k)=>lerp(a,b,clamp(k,0,1)),nz=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)};
 /* cells to a picture, each a small stitch; get(i,j) is a colour, null, or HOLE where the belt behind is cut away */
 const weave=(W,H,z,get)=>{const o=cv(W*z*2,H*z*2),x=o.getContext('2d'),r=rnd(4);o.cut=[];x.scale(2,2);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const a=get(i,j);if(!a)continue;if(a===HOLE){o.cut.push([i*z,j*z,z]);continue}const n=(r()-.5)*9;x.fillStyle=rgb(a.map(k=>clamp(k+n|0,0,255)));x.fillRect(i*z,j*z,z+.3,z+.3);x.fillStyle=day?'rgba(70,40,20,.1)':'rgba(0,0,0,.16)';x.fillRect(i*z+z*.74,j*z,z*.26,z)}return o};
 const im=keep(['belt',s,c,day].join(),()=>weave(NR,37,c,(j,i)=>i===0||i===36?A:i===1||i===35?B:at(j,i-2)?B:A));
 const sign=row=>keep(['sign',row,s,c,day].join(),()=>weave(39,39,2*c,(i,j)=>{const x=i-19,y=j-19,k=Math.abs(x)+Math.abs(y);return k>18?null:k===18?HOLE:k>15?A:k===15?B:at(row+x,16+y)?B:A}));
 /* a sign over the whole background, tone on tone */
 const tile=row=>keep(['tile',row,day].join(),()=>{const z=5,o=cv(24*z,32*z),x=o.getContext('2d');x.fillStyle=day?'rgba(157,34,53,.085)':'rgba(208,212,226,.05)';for(let k=0;k<24;k++)for(let i=0;i<32;i++)if(at(row+(k<=12?k:24-k),16+Math.abs(i-16)))x.fillRect(k*z,i*z,z,z);return o});
 /* the middle of the sign nearest to a row: where the belt mirrors itself best */
 const mid=j=>keep('mid'+(j%NR+NR)%NR,()=>{let b=j,m=-1;for(let k=-13;k<=13;k++){let n=-Math.abs(k)*1.5;for(let a=1;a<=11;a++)for(let i=0;i<33;i++)n+=at(j+k-a,i)===at(j+k+a,i);if(n>m){m=n;b=j+k}}return (b%NR+NR)%NR});
 /* where it is on day u. November: woven up to F. May: its ends are G from the middle. J: how much of the sign is in */
 const stands=()=>{const o=D.on,u=st.u;return s==='nov'?{F:u<=o-1?mix(w*.09,cx-150*q,u/(o-1)):u<=o?mix(cx-150*q,cx+160*q,u-o+1):mix(cx+160*q,w+80*q,(u-o)/(D.n-1-o)),G:0,J:mix(0,1,(u-o+.45)/.45)}:{F:null,G:u<=o-1?mix(w*.3,58*q,u/(o-1)):mix(58*q,0,(u-o+1)/.6),J:mix(0,1,(u-o+.4)/.4)}};
 /* its opening: the threads are drawn across, and it is woven up to today; in May its two halves come in from the sides */
 const stage=()=>{const o=stands();if(small||age>=4)return o;const k=o.F!=null?comes(.5,2.1):lands(.2,2.2);if(o.F!=null)o.F=lerp(-30,o.F,k);else o.G=lerp(w*.5+60*q,o.G,k);o.J*=comes(2.3,.5);return o};
 const hit=(X,Y)=>{if(Y<=y||Y>=y+HH)return false;const {F,G}=stands();return F!=null?X<F:Math.abs(X-cx)>=G},off=X=>{const {G}=stands();return X<cx?G:-G},row=X=>mid(Math.round(st.pos+(X+off(X))/c)),thr=i=>rgb(i%2?red:white);
 const line=(x,X,Y,...p)=>{x.beginPath();x.moveTo(X,Y);x.bezierCurveTo(...p);x.stroke()};
 function threads(x,F){x.lineWidth=1.3*q;for(let i=0;i<37;i++){const Y=y+(i+.5)*c,X=F-(nz(i)*20+6)*q,b=(nz(i+50)-.5)*5*q,W=w-X;x.strokeStyle=thr(i);x.globalAlpha=.55+.4*nz(i+9);if(!small&&age<4)x.setLineDash([(w+80)*comes(nz(i+3)*.35,.8),1e5]);line(x,X,Y,X+W*.3,Y+b,X+W*.7,Y-b,w+10,Y+b*.4)}x.setLineDash([]);x.globalAlpha=1}
 /* loose threads of the torn ends: the nearer the other end, the straighter they reach for it */
 function fray(x,G){const near=1-clamp((G-58*q)/(w*.3-58*q),0,1),k=Math.min(1,G/(50*q))*q;x.lineWidth=1.5*q;for(const e of [-1,1])for(let i=0;i<37;i++){const n=i+(e>0?60:0),Y=y+(i+.5)*c,X=cx+e*(G+(nz(n)*16+4)*q),L=(46+nz(n+7)*46)*k,dr=(14+nz(n+21)*44)*(1-near*.82)*k,b=(nz(n+33)-.5)*22*k;x.strokeStyle=thr(i);line(x,X,Y,X-e*L*.45,Y+b*.3,X-e*L*.8,Y+dr*.35+b,X-e*L,Y+dr+b*.5)}}
 let all=null,lay=null,sig='',v=0,held=false,wait=.6;
 function paint(x,z,hov){const {F,G,J}=stage(),pos=st.pos*c,over=30*q;plainBg(x,w,h,day,day?'#eceef1':'#12161f',day?'#e3e6ea':'#171d29');grain(x,w,h);
  if(st.pick!=null){x.save();x.beginPath();x.arc(st.x*w,st.y*h,st.rad,0,TAU);x.clip();x.translate(cx%120,cy%160);x.fillStyle=x.createPattern(tile(st.pick),'repeat');x.fillRect(-160,-200,w+320,h+400);x.restore()}
  const im2=J>0?sign(st.pick??year):null,X0=cx-19.5*2*c,Y0=cy-19.5*2*c;
  /* the belt is a layer of its own, so that its uneven ends and the sign's outline can be cut out of it */
  lay||=cv(w*z,(HH+2*over)*z);const l=lay.getContext('2d');l.setTransform(z,0,0,z,0,(over-y)*z);l.clearRect(0,y-over,w,HH+2*over);
  const part=(a,b,o)=>{if(b<=a)return;l.save();l.shadowColor=day?'rgba(40,40,60,.25)':'rgba(0,0,0,.5)';l.shadowBlur=14*z*q;l.shadowOffsetY=4*z*q;l.fillStyle=rgb(A);l.fillRect(a,y,b-a,HH);l.shadowColor='transparent';l.beginPath();l.rect(a,y,b-a,HH);l.clip();for(let X=-(((pos-o)%LW+LW)%LW);X<b;X+=LW)l.drawImage(im,X,y,LW,HH);l.restore()};
  if(F!=null)part(-20,Math.min(w+20,F),0);else if(G<=0)part(-20,w+20,0);else{part(-20,cx-G,-G);part(cx+G,w+20,G)}
  l.globalCompositeOperation='destination-out';for(let i=0;i<37;i++){const Y=y+i*c;if(F!=null)l.fillRect(F-Math.floor(nz(i)*7)*c-1,Y,40*q,c+.2);else if(G>0){l.fillRect(cx-G-Math.floor(nz(i)*6)*c,Y,40*q,c+.2);l.fillRect(cx+G+Math.floor(nz(i+60)*6)*c-40*q,Y,40*q,c+.2)}}
  if(im2&&J>=1)for(const [i,j,e] of im2.cut)l.fillRect(X0+i,Y0+j,e+.3,e+.3);l.globalCompositeOperation='source-over';
  if(F!=null&&F<w+30*q)threads(x,F);if(G>0)fray(x,G);x.drawImage(lay,0,y-over,w,HH+2*over);
  if(hov!=null){x.fillStyle=day?'#1c232c':'#fff';for(const Y of [y-5,y+HH+3])x.fillRect(hov-12*c,Y,25*c,2)}
  if(im2){const e=J*42*c;x.save();x.beginPath();x.moveTo(cx,cy-e);x.lineTo(cx+e,cy);x.lineTo(cx,cy+e);x.lineTo(cx-e,cy);x.closePath();x.clip();x.drawImage(im2,X0,Y0,78*c,78*c);x.restore()}}
 return {fps:60,brush:true,grab:true,hit,drag(dx){st.pos-=dx/c;v=-dx*60},hold(b){held=b;if(b)v=0},wheel(d){v+=d*2.2},
  click(X,Y){if(!hit(X,Y))return;const j=row(X);v=0;if(st.pick===j)st.pick=null;else{st.pick=j;st.x=X/w;st.y=Y/h;st.rad=1}keepIt()},
  draw(x,t,dt,m){const goes=moving&&!reduce.matches,to=place==='session'&&!set?st.u:d;
   if(!held&&v){st.pos+=v*dt/c;v*=Math.exp(-dt*2.6);if(Math.abs(v)<2)v=0}st.pos=(st.pos%NR+NR)%NR;
   if(st.pick!=null&&st.rad<w+h)st.rad=goes?st.rad+dt*(500+st.rad*2.2):1e4;
   /* what changed since you last looked happens before your eyes, a day a second, faster the longer you were away */
   if(st.u!==to&&(age>2.8||!goes)){if(!goes)st.u=to;else if(set||(wait-=dt)<=0){const k=to-st.u,e=dt*Math.max(1.15,Math.abs(k)*1.6);st.u=Math.abs(k)<=e?to:st.u+Math.sign(k)*e}if(st.u===to)keepIt()}
   let hov=null;if(age>2.8&&m&&!M.down&&hit(...m)){const j=row(m[0]),a=(j-st.pos)*c-off(m[0]);hov=Math.round(a+Math.round((m[0]-a)/LW)*LW)}
   const z=x.getTransform().a,now=[small?4:Math.min(4,age),st.u,st.pos,st.pick,st.pick!=null&&Math.min(st.rad,w+h),hov].join();
   if(sig!==now){sig=now;all||=cv(w*z,h*z);const a=all.getContext('2d');a.setTransform(z,0,0,z,0,0);paint(a,z,hov)}x.drawImage(all,0,0,w,h)}}};
return {CALM,SEASON,kept}})();
/* ---- the stage: one scene at a time, on the Wall, on Home or behind a session ---- */
/* what the nebula and the chart are given: the canvas as it is now, the work to show, and the title card */
const STAGE={get X(){return X},get w(){return w},get h(){return h},get day(){return day},get quiet(){return quiet},get still(){return !moving||reduce.matches},get root(){return root},get cv(){return cv},get S(){return S},get PR(){return PR},get PF(){return PF},host,
 wake:()=>still(),
 /* sessions by project, each project at the place it keeps; the places without one stay empty */
 groups(){const o=[];for(const [n,[,,i]] of Object.entries(PR))o[i]=[n,S.filter(s=>s.p===n)];return o},
 left:p=>p.u>=1||p.d>=1?0:Math.min(1-p.u,1-p.d),caption};
/* The title card in the lower left: what the pointer is on, in the scene's own hand. Nothing in it moves: the name has its
   line, what belongs to it stands below, and text only fades. s: k a key, and star a session, pf a profile's place, or i a project's */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),SAY={wait:'Waiting for you',work:'Working',done:'Finished',idle:'Quiet'};
function told(s){
 if(s.star){const p=PF[s.star.pf];return [s.star.p,`<b>${esc(s.star.t)}</b><span><i class="${s.star.st}">${SAY[s.star.st]}</i>${p?' on '+esc(p.n):''}</span>`]}
 if(s.pf!=null){const p=PF[s.pf],l=STAGE.left(p),a=1-p.u,b=1-p.d,five=a<=b;return [p.n,`<b>${l>0?pct(l)+' left':`<i class="out">Used up</i>${p.back?', back '+esc(p.back):''}`}</b><span>${l<=0?(p.back?'':'Its limit is reached'):five?`5-hour limit${p.r5?', resets '+esc(p.r5):''} · ${pct(b)} of 7 days left`:`7-day limit · ${pct(a)} of 5 hours left${p.r5?', resets '+esc(p.r5):''}`}</span>`]}
 const g=STAGE.groups()[s.i];if(!g)return ['',''];const L=g[1],c=k=>L.filter(q=>q.st===k).length,x=[many(L.length)];
 for(const [k,t] of [['wait','waiting for you'],['work','working'],['done','finished']])if(c(k))x.push(`<i class="${k}">${c(k)} ${t}</i>`);return [g[0],`<span>${x.join(' · ')}</span>`]}
function caption(cls,own=()=>null){
 const el=document.createElement('div');el.className='skc '+cls;el.setAttribute('aria-live','polite');el.innerHTML='<h2></h2><h2></h2><div></div><div></div>';
 const [H0,H1,F0,F1]=el.children,H=[H0,H1],F=[F0,F1];let hd=0,fc=0,shown=null,due=0,was='';
 const show=s=>{shown=s;const [n,t]=s?own(s)||told(s):['',''],key=s?(s.pf!=null?'f':'p')+n:'';
  if(!s||F[fc].innerHTML!==t||!F[fc].className){F[fc].className='';if(s){fc^=1;F[fc].innerHTML=t;F[fc].className='on'}}
  if(was!==key||!s){H[hd].className='';if(s){hd^=1;H[hd].textContent=n}was=key}if(s)H[hd].className='on';c.after?.(s)};
 /* the sky answers at once; the card waits until the pointer rests, so passing over things does not make it flicker */
 const c={el,get shown(){return shown},look(s,now){clearTimeout(due);if(now)show(s);else due=setTimeout(show,s?110:380,s)},fresh(){if(shown)show(shown)},off(){clearTimeout(due);el.remove()}};return c}
const LIVE={neb:()=>window.Nebula(STAGE,where()),sky:()=>window.Chart(STAGE,where()),pond:Pond},where=()=>root.isConnected?place:'thumb',NOTHING=()=>({at:()=>null,click(){},ev(){},draw(){}}),known=k=>k==='none'||LIVE[k]||CALM[k]||SEASON[k];
/* a painted scene, as the stage knows them: it knows nothing of the sessions, only where the pointer is */
function painted(k,env){const o=(CALM[k]||SEASON[k])(w,h,day,env),m=()=>M.on&&(play||o.brush)?[M.x,M.y]:null;let held=false;const s={at:()=>null,ev(){},hit:(x,y)=>!!o.hit?.(x,y),get fps(){return o.fps},brush:o.brush,grab:o.grab,draw(t,dt){o.draw(X,t,dt,m())},
  click(x,y){o.click?.(x,y)},down(x,y){o.down?.(x,y);if(o.hold&&o.hit(x,y)){held=true;o.hold(true)}},drag(dx){if(held)o.drag(dx)},up(){o.up?.();if(held){held=false;o.hold(false)}}};
 if(o.wheel)s.wheel=d=>o.wheel(d);if(o.top)s.top=(t,dt,x,R)=>o.top(x,t,dt,R,m());for(let i=0;i<(age<1?0:o.warm||0);i++)o.draw(X,i*.03,.03,null);return s}
const make=(k,env={})=>LIVE[k]?LIVE[k]():CALM[k]||SEASON[k]?painted(k,env):NOTHING();
const fill=()=>{X.fillStyle=kind==='none'&&day?'#dfe5ec':day?'#e4e9f0':'#11151a';X.fillRect(0,0,w,h)};
const dpr=()=>Math.min(1.5,devicePixelRatio||1),lit=()=>document.documentElement.dataset.theme==='light';
let place='wall',top=null,on=false,envWas='';
function size(){const r=cv.getBoundingClientRect(),d=dpr();w=Math.max(1,Math.round(r.width));h=Math.max(1,Math.round(r.height));cv.width=w*d;cv.height=h*d;X=cx0;X.setTransform(d,0,0,d,0,0)}
/* what is drawn over the window, such as snow on the cards, has a canvas of its own, only while a scene needs it */
function sizeTop(){if(!top)return;const d=sc.top?dpr():0;top.hidden=!d;top.width=w*d;top.height=h*d;if(d)top.getContext('2d').setTransform(d,0,0,d,0,0)}
/* a night sky is the same in the light theme as in the dark one */
const night=k=>k==='neb'||k==='hallow';
/* the star chart is parchment by day and an opening onto the sky by night. On the Wall a dial on it says which, or that it goes with the theme */
const inkOf=()=>{const m=localStorage.getItem('ww.chart');return m==='paper'||m==='night'?m:'auto'},light=(k,p)=>k==='sky'&&p==='wall'&&inkOf()!=='auto'?inkOf()==='paper':lit()&&!night(k);
const envNow=k=>SEASON[k]&&k!=='snow'?host.env(place,w,h):{};
/* what the nebula and the chart keep for your return is let go once you have been with another theme for a while */
let letgo=0;const forget=()=>{clearTimeout(letgo);letgo=setTimeout(()=>{if(kind!=='neb'||!on)window.Nebula?.forget();if(kind!=='sky'||!on)window.Chart?.forget()},120000)};
const OPENED=new Set();let ageOf='';const goes=()=>moving&&!reduce.matches;
function go(k){if(!known(k))k='neb';{const q=place+k;if(!goes()||place==='session')age=99;else if(!OPENED.has(q)){OPENED.add(q);ageOf=q;age=0}else if(ageOf!==q)age=99}forget();sc?.off?.();sc=null;root.classList.remove('playing','near');day=light(k,place);kind=k;dark=!day;play=place==='wall';root.dataset.scn=k;if(!SEASON[k])kept.clear();size();const env=envNow(k);envWas=JSON.stringify(env);sc=make(k,env);sizeTop();frame(.016);wake()}
/* everything painted again from nothing, for when something looks old or out of place */
function redraw(){sc?.off?.();sc=null;window.Nebula?.forget();window.Chart?.forget();for(const k in thumbs)delete thumbs[k];window.Painter?.anew();OPENED.delete(place+kind);if(on)go(kind)}
/* a seasonal scene stands on what the window shows: when that moved, it is set up anew */
const fit=()=>{if(on&&sc&&SEASON[kind]&&JSON.stringify(envNow(kind))!==envWas)go(kind)};
let lt=0,raf=0;const cost=[];
let ahead=0;function frame(dt){const t0=performance.now();age=goes()?age+dt:99;X.clearRect(0,0,w,h);fill();sc.draw((lt+ahead)/1000,dt);if(age<1&&CALM[kind]){X.globalAlpha=1-comes(0,1);fill();X.globalAlpha=1}if(sc.top&&top){const x=top.getContext('2d');x.clearRect(0,0,w,h);sc.top((lt+ahead)/1000,dt,x,host.rects(place))}cost.push(performance.now()-t0);if(cost.length>240)cost.shift()}
/* on the Wall as fast as a scene asks; half of that while sessions are open and on Home, twelve a second behind a session. The
   loop ends while hidden, and when Motion is off or the system asks for less of it, unless you are playing */
const moves=()=>on&&sc&&!document.hidden&&kind!=='none'&&(moving&&!reduce.matches||!!sc.playing?.());
const rate=()=>place==='session'?12:age<4?60:Math.min(sc.fps||60,place==='home'||quiet&&!M.on?30:60);
/* the next `s` seconds at once, frame by frame as they would have been: the tests do not sit through what moves */
function pass(s){if(sc&&moves())for(let i=0;i<s*20;i++){ahead+=50;frame(.05)}}
function loop(t){raf=0;if(!moves())return;raf=requestAnimationFrame(loop);if(t-lt<1000/rate()-3)return;const dt=Math.min(.05,Math.max(.001,(t-lt)/1000));lt=t;frame(dt)}
const wake=()=>{if(!raf&&moves())raf=requestAnimationFrame(loop)};document.addEventListener('visibilitychange',wake);
const still=()=>{if(moves())return wake();if(on&&sc&&!document.hidden)frame(.016)};
/* a small picture of a theme, given to `then` once it is painted */
const thumbs={};function thumb(k,then){const key=k+lit();if(thumbs[key])return then(thumbs[key]);
 if(k==='neb'||k==='sky'){const c=document.createElement('canvas'),z=.3,x=c.getContext('2d');c.width=300;c.height=164;x.setTransform(z,0,0,z,0,0);const E=Object.create(STAGE,Object.fromEntries(Object.entries({X:x,w:300/z,h:Math.round(164/z),cv:c,root:document.createElement('div'),quiet:true,wake(){}}).map(([n,value])=>[n,{value}]))),s=(k==='neb'?window.Nebula:window.Chart)(E,'thumb');
  return s.ready.then(()=>{for(let i=0;i<2;i++)s.draw(5+i/30,.033);s.off();thumbs[key]=c;then(c)})}
 const c=document.createElement('canvas'),o=[X,w,h,M.on,quiet,dark,day,root,play,kind,age],z=LIVE[k]?.3:.6;c.width=300;c.height=164;day=light(k);dark=!day;X=c.getContext('2d');w=300/z;h=Math.round(164/z);M.on=play=false;quiet=true;kind=k;age=99;root=document.createElement('div');X.setTransform(z,0,0,z,0,0);
 try{fill();const s=make(k,{ground:h-40,fs:.75,band:h*.4,cell:2,wr:{x:w/2,y:h*.3,r:44},moon:[w*.26,h*.4,h*.32],perch:[{x:w*.86,y:h-16,R:22,f:2,t:-.5},{x:w*.7,y:h-12,R:34,f:0,t:-.1}]});for(let i=0;i<2;i++)s.draw(5+i/30,.033);thumbs[key]=c}finally{[X,w,h,M.on,quiet,dark,day,root,play,kind,age]=o}then(c)}
const at0=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
function tipFor(x,y){const p=M.down||!sc?null:sc.at(x,y);return !p||p.own?null:p.tip?{b:p.tip[0],s:p.tip[1]}:{id:p.s.sid}}
function mount(el,canvas){
 canvas.oncontextmenu=e=>{if(sc?.menu?.(e)){e.preventDefault();still()}};
 canvas.onpointerdown=e=>{if(e.button||!sc)return;if(sc.hand){host.tip(null);[M.x,M.y]=at0(e);M.on=true;try{canvas.setPointerCapture(e.pointerId)}catch{}sc.hand('down',M.x,M.y);return still()}host.tip(null);[M.x,M.y]=at0(e);M.on=M.down=true;M.mv=0;try{canvas.setPointerCapture(e.pointerId)}catch{}sc.down?.(M.x,M.y)};
 canvas.onpointermove=e=>{if(!sc)return;if(sc.hand){[M.x,M.y]=at0(e);M.on=true;sc.hand('move',M.x,M.y);const t=tipFor(M.x,M.y);host.tip(t,M.x,M.y);canvas.className=t?'pt':sc.cursor?.()||'';return still()}const [a,b]=at0(e),dx=a-M.x,dy=b-M.y;M.x=a;M.y=b;M.on=true;if(M.down){M.mv+=Math.hypot(dx,dy);if(M.mv>5)sc.drag?.(dx,dy)}const t=tipFor(a,b);canvas.classList.toggle('pt',!!t||!!sc.hit?.(a,b));host.tip(t,a,b);still()};
 canvas.onpointerup=e=>{if(e.button)return;if(sc?.hand){sc.hand('up',...at0(e));return still()}if(!M.down)return;M.down=false;sc.up?.();if(M.mv<=5)sc.click(M.x,M.y);still()};
 canvas.onpointercancel=()=>{M.down=false;if(sc?.hand)return sc.hand('cancel');sc?.up?.()};canvas.onpointerleave=()=>{if(sc?.hand){M.on=false;host.tip(null);sc.hand('leave');return still()}if(!M.down){M.on=false;host.tip(null)}};
 canvas.addEventListener('wheel',e=>{if(!sc?.wheel)return;e.preventDefault();sc.wheel(e.deltaY,...at0(e));still()},{passive:false})}
/* ---- what the window tells ---- */
const SLOTN=6;
function set(d){
 const old=new Map(S.map(s=>[s.sid,s])),k0=JSON.stringify(PR)+PF.map(p=>p.n),i0=S.map(s=>s.sid).join(),ch=[],pr={};
 /* a project keeps its place while it has sessions */
 const taken=new Set(d.projects.filter(p=>PR[p.n]).map(p=>PR[p.n][2]));
 for(const p of d.projects.slice(0,SLOTN)){let i=PR[p.n]?.[2];if(i==null)for(i=0;taken.has(i)&&i<SLOTN;)i++;if(i>=SLOTN)continue;taken.add(i);pr[p.n]=[p.l,p.h,i]}
 PR=Object.fromEntries(Object.entries(pr).sort((a,b)=>a[1][2]-b[1][2]));PF=d.profiles.slice(0,5);
 const nw=d.sessions.filter(s=>PR[s.p]),seen=new Set(nw.map(s=>s.sid)),got=new Map(nw.map(s=>[s.sid,s]));
 S=S.filter(s=>seen.has(s.sid)&&got.get(s.sid).p===s.p);for(const s of nw){const o=S.includes(old.get(s.sid))?old.get(s.sid):null;if(!o)S.push(s);else{if(o.st!==s.st)ch.push(o);Object.assign(o,s)}}
 if(!sc||!on||!LIVE[kind])return;
 if(sc.feed){sc.feed(k0!==JSON.stringify(PR)+PF.map(p=>p.n));return still()}
 if(k0!==JSON.stringify(PR)+PF.map(p=>p.n)&&kind!=='pond')go(kind);else if(i0!==S.map(s=>s.sid).join())sc.sync?.();
 for(const s of ch)if(s.st!=='idle')sc.ev(s,s.st==='work');still()}
/* p: place, el what the scene is in, canvas, top the canvas over the window or null, kind */
/* light or dark was changed: the chart keeps the page or the puzzle that is open */
function theme(){if(!on)return;if(!sc?.tint)return go(kind);day=light(kind,place);dark=!day;sc.tint();sc.size();still()}
function start(p){if(cv&&cv!==p.canvas)rest();else if(top!==p.top)restTop();({place}=p);root=p.el;cv=p.canvas;cx0=cv.getContext('2d');top=p.top||null;M.on=M.down=false;on=true;go(p.kind)}
/* what no longer shows keeps no picture; Home and a session share a canvas, but only Home has one over its cards */
function restTop(){if(top){top.width=top.height=0;top.hidden=true}}
function rest(){if(cv)cv.width=cv.height=0;restTop()}
function stop(){forget();if(sc?.playing?.())sc.stop();sc?.off?.();cancelAnimationFrame(raf);raf=0;on=false;sc=null;M.on=M.down=false;kept.clear();rest()}
return {host,mount,set,theme,start,stop,go,redraw,pass,get age(){return age},thumb,fit,GAME,DEEDS,inkOf,season:k=>!!SEASON[k],
 get on(){return on},get place(){return place},get sc(){return sc},get kind(){return kind},get sessions(){return S},get projects(){return PR},get profiles(){return PF},cost:()=>[...cost],
 /* Home's cards lie over its scene, so the window says where the pointer is; only snow asks */
 brush(x,y){if(!on||place!=='home'||!sc?.brush)return;M.on=x!=null;if(M.on){M.x=x;M.y=y}},
 /* On Home a scene lies under the page, so what it lets you take hold of is told by the window too: true when it was meant for the scene */
 home(what,x,y,d){if(!on||place!=='home'||!sc?.grab)return false;const dx=x-M.x,dy=y-M.y,there=sc.hit(x,y);if(what==='down'&&!there||what==='wheel'&&!there||what==='up'&&!M.down)return false;M.x=x;M.y=y;M.on=true;
  if(what==='down'){M.down=true;M.mv=0;sc.down(x,y)}else if(what==='wheel')sc.wheel(d);else if(M.down){if(what==='move'){M.mv+=Math.hypot(dx,dy);if(M.mv>5)sc.drag(dx,dy)}else{M.down=false;sc.up();if(what==='up'&&M.mv<=5)sc.click(x,y)}}still();return there||M.down},
 opt(o){const was=[quiet,moving].join();if('quiet' in o)quiet=o.quiet;if('moving' in o)moving=o.moving;if('sound' in o)sound=o.sound;fit();if(was!==[quiet,moving].join())still()},resize(){if(!sc||!on)return;if(sc.size){size();sc.size();frame(.016)}else if(sc.playing?.()){size();frame(.016)}else go(kind)}};
})();
