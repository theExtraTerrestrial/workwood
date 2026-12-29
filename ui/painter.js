/* ---------- the painter: what the star chart and the nebula are made of ----------
   Everything that is painted once and then only laid down is painted here, away from the window: this file runs in a worker of
   its own, which sends each piece as it is done. Where there is no such worker it paints in the window, a little at a time.
   Painter.run(what, o, each) paints; each(name, picture) is told of every piece; what comes back can be cancelled, and has `done`. */
const Painter=(()=>{
const WINDOW=typeof document!=='undefined',canvas=(w,h)=>{if(!WINDOW)return new OffscreenCanvas(Math.max(1,w),Math.max(1,h));const c=document.createElement('canvas');c.width=w;c.height=h;return c};
/* ---- what the chart is drawn with ---- */
const art=(()=>{
const TAU=Math.PI*2,PI=Math.PI,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>(v=clamp((v-a)/(b-a)),v*v*(3-2*v)),mix=(a,b,k)=>a+(b-a)*k;
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const hash=(x,y,s)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296},ns=(x,y,s)=>{const a=Math.floor(x),b=Math.floor(y),q=t=>t*t*(3-2*t),u=q(x-a),v=q(y-b),A=hash(a,b,s),B=hash(a+1,b,s),C=hash(a,b+1,s),D=hash(a+1,b+1,s);return A+(B-A)*u+(C-A)*v+(A-B-C+D)*u*v},fb=(x,y,s,o=5)=>{let v=0,a=.5;for(let i=0;i<o;i++){v+=a*ns(x,y,s+i);x=x*2.03+7;y=y*2.03+3;a*=.5}return v};
const FIG=[
 {a:[[-95,8],[-58,-31],[-8,-36],[40,-24],[78,-6],[108,-40],[122,8],[28,30],[-24,40]],o:[1,4,5,8,2,0,6,7,3],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[4,6],[4,7],[7,8],[8,0]],b:'M-95 8C-92-26-50-42-8-36 32-30 58-12 78-6 84-20 92-34 108-40 106-28 104-20 100-12 110-8 118-2 122 8 108 8 96 6 86 8 62 26 28 40-18 40-62 40-94 30-95 8Z',l:'M-95 8C-80 17-62 17-46 7M-22 22C-18 40-6 54 12 58 12 44 6 30 0 21M-80 24C-62 30-44 31-26 28M-70 32C-56 36-40 36-28 34M-54-3a3 3 0 1 0 6 0a3 3 0 1 0-6 0M-34-36C-38-50-48-56-58-54M-34-36C-32-50-24-57-14-55'},
 {a:[[0,-72],[48,20],[-58,20],[-72,31],[72,31],[0,58],[40,-26],[-26,-20]],o:[0,4,2,1,3,5,6,7],e:[[0,6],[6,1],[0,7],[7,2],[2,1],[3,4],[3,5],[5,4],[2,3],[1,4]],b:'M-72 31L72 31C64 52 44 59 0 59-44 59-60 51-72 31ZM6-63C44-46 55-8 48 20L6 20ZM-6-57C-20-26-40 4-58 20L-6 20Z',l:'M0 31L0-72M0-72L22-66 0-60M-60 40L60 40M6-36C22-32 36-26 44-20M6-8C24-6 40-4 51-2M-24-20L-6-20M-42 4L-6 4M-96 66C-84 60-76 72-64 66S-44 60-32 66-12 72 0 66 20 60 32 66 52 72 64 66 84 60 96 66'},
 {a:[[-108,-14],[-46,0],[40,-78],[28,0],[66,70],[62,18],[98,34],[-10,-30],[22,42]],o:[0,2,4,6,1,3,5,7,8],e:[[0,1],[1,7],[7,2],[1,3],[2,3],[1,8],[8,4],[4,3],[3,5],[5,6]],b:'M-108-14C-84-23-66-9-42-3-36-5-28-6-22-4-20-34 4-64 40-78 37-64 44-54 35-44 41-34 33-24 34-14 32-6 40 6 62 14L98 12 80 23 98 35 58 28C50 28 44 28 40 28 48 32 45 40 54 44 50 52 63 56 66 70 34 60 4 38-12 16-26 14-36 10-46 5-66 0-86-8-108-14Z',l:'M-16-8C-8-32 12-52 32-62M-4-4C2-22 16-36 32-44M10 0C14-12 22-20 32-26M0 18C14 36 34 50 54 58M14 20C24 32 36 40 48 44M-90-14a2 2 0 1 0 4 0a2 2 0 1 0-4 0M62 20L90 22'},
 {a:[[-48,-60],[48,-60],[-41,-36],[41,-36],[-58,6],[58,6],[-34,50],[34,50],[0,60]],o:[0,1,8,4,5,2,3,6,7],e:[[0,2],[1,3],[2,3],[2,4],[3,5],[4,6],[5,7],[6,8],[8,7]],b:'M-34 50C-70 22-64-18-42-37-32-47-35-61-48-60-60-59-58-46-50-46-54-34-80-10-70 22-62 44-46 58-34 60-14 72 14 72 34 60 46 58 62 44 70 22 80-10 54-34 50-46 58-46 60-59 48-60 35-61 32-47 42-37 64-18 70 22 34 50 20 40-20 40-34 50Z',l:'M-44-36L44-36M-44-32L44-32M-20-32L-14 44M-10-32L-7 43M0-32L0 43M10-32L7 43M20-32L14 44'},
 {a:[[-95,0],[-40,-35],[22,-37],[72,-9],[112,-42],[112,38],[72,11],[8,36],[-50,29]],o:[1,3,7,0,5,4,2,8,6],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,0],[3,6]],b:'M-95 0C-70-34-20-46 24-36 44-32 60-18 72-9L112-42C102-16 102 14 112 38L72 11C52 28 30 36 8 36-36 38-72 26-95 0Z',l:'M-60-24C-50-8-50 10-60 22M-80-5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M-30-14C-22-6-22 6-30 14M-6-18C4-8 4 8-6 18M20-16C30-6 30 8 20 16M44-12C52-4 52 6 44 10M-20-41C-10-60 20-60 34-34M-10 36C-4 50 12 52 20 35M78-6L106-30M80 1L103 0M78 8L106 28'},
 {a:[[-108,-6],[-62,4],[-32,-44],[14,-58],[62,-34],[88,12],[104,24],[56,50],[-40,50]],o:[0,3,5,8,2,4,7,1,6],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[5,7],[7,8],[8,1],[1,5]],b:'M-112-4C-112-18-92-22-80-10L-62 2C-52-34-20-58 14-58 52-58 82-30 88 12L104 24 86 26C84 30 76 32 70 32L74 52 46 52 42 34-22 34-26 52-54 52-52 32C-68 30-76 20-84 14-98 14-112 8-112-4Z',l:'M-62 2C-30 16 50 18 88 12M-28-42L-12-14 26-14 44-44M-12-14L-26 9M26-14L40 14M-98-8a2 2 0 1 0 4 0a2 2 0 1 0-4 0'}];FIG[1].o=[0,3,4,5,7,6,1];FIG[5].a[0]=[-120,-2];
/* two inks: iron gall, red and lapis on vellum; gold and silver on vellum dyed with indigo */
const INK={paper:{a:[231,217,184],b:[205,184,140],ink:'58,38,24',red:'156,47,28',blue:'40,72,132',green:'44,104,74',gold:'190,136,34',wash:['40,78,140','34,104,74','150,70,30','120,50,100','30,100,120','140,110,30'],wait:'186,82,12',work:'31,63,122',done:'34,112,78',idle:'58,38,24',lit:'247,239,214',core:'255,246,220',washA:.05},
 night:{a:[24,34,68],b:[13,18,40],ink:'222,190,120',red:'233,185,90',blue:'120,150,225',green:'110,180,150',gold:'240,205,120',wash:['110,140,220','90,180,140','220,150,90','200,130,190','100,180,210','210,190,100'],wait:'255,176,72',work:'255,246,222',done:'112,222,168',idle:'222,196,140',lit:'240,220,168',core:'255,255,255',washA:.045}};
const WORD={wait:'Waiting for you',work:'Working',done:'Finished',idle:'Quiet'},SIGNS=['ARIES','TAVRVS','GEMINI','CANCER','LEO','VIRGO','LIBRA','SCORPIVS','SAGITTARIVS','CAPRICORNVS','AQVARIVS','PISCES'],IN=['Ariete','Tauro','Geminis','Cancro','Leone','Virgine','Libra','Scorpione','Sagittario','Capricorno','Aquario','Piscibus'],EN=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
/* a pen: the line wavers a little, and is thicker where the hand presses */
/* a path as points along its length: what an SVG element would tell, but quick, and without a page */
const BENT=new Map();
function along(d){let o=BENT.get(d);if(o)return o;if(BENT.size>3000)BENT.clear();const P=[],T=d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g)||[];let i=0,c='',x=0,y=0,x0=0,y0=0;const n=()=>+T[i++],to=(a,b)=>{P.push([a,b]);x=a;y=b},curve=(f,L)=>{const m=Math.max(4,Math.min(64,Math.ceil(L/1.5)));for(let j=1;j<=m;j++)P.push(f(j/m));[x,y]=P.at(-1)},dist=(...q)=>{let l=0;for(let j=2;j<q.length;j+=2)l+=Math.hypot(q[j]-q[j-2],q[j+1]-q[j-1]);return l};
 while(i<T.length){if(/[a-zA-Z]/.test(T[i]))c=T[i++];const r=c>='a',C=c.toUpperCase(),X0=r?x:0,Y0=r?y:0;
  if(C==='M'){to(X0+n(),Y0+n());x0=x;y0=y;c=r?'l':'L'}else if(C==='L')to(X0+n(),Y0+n());else if(C==='H')to(X0+n(),y);else if(C==='V')to(x,Y0+n());else if(C==='Z')to(x0,y0);
  else if(C==='C'){const a=x,b=y,p=[n(),n(),n(),n(),n(),n()].map((v,j)=>v+(j%2?Y0:X0));curve(t=>{const u=1-t;return [u*u*u*a+3*u*u*t*p[0]+3*u*t*t*p[2]+t*t*t*p[4],u*u*u*b+3*u*u*t*p[1]+3*u*t*t*p[3]+t*t*t*p[5]]},dist(a,b,...p))}
  else if(C==='Q'){const a=x,b=y,p=[n(),n(),n(),n()].map((v,j)=>v+(j%2?Y0:X0));curve(t=>{const u=1-t;return [u*u*a+2*u*t*p[0]+t*t*p[2],u*u*b+2*u*t*p[1]+t*t*p[3]]},dist(a,b,...p))}
  else if(C==='A'){let rx=Math.abs(n()),ry=Math.abs(n());const f=n()*PI/180,la=n(),sw=n(),ex=X0+n(),ey=Y0+n(),cf=Math.cos(f),sf=Math.sin(f),dx=(x-ex)/2,dy=(y-ey)/2,u=cf*dx+sf*dy,v=-sf*dx+cf*dy,l=u*u/(rx*rx)+v*v/(ry*ry);if(l>1){rx*=Math.sqrt(l);ry*=Math.sqrt(l)}
   const q=(la===sw?-1:1)*Math.sqrt(Math.max(0,(rx*rx*ry*ry-rx*rx*v*v-ry*ry*u*u)/(rx*rx*v*v+ry*ry*u*u))),cu=q*rx*v/ry,cv=-q*ry*u/rx,cx=cf*cu-sf*cv+(x+ex)/2,cy=sf*cu+cf*cv+(y+ey)/2,a=Math.atan2((v-cv)/ry,(u-cu)/rx);let w=Math.atan2((-v-cv)/ry,(-u-cu)/rx)-a;if(sw&&w<0)w+=TAU;if(!sw&&w>0)w-=TAU;
   curve(t=>{const e=a+w*t,A=Math.cos(e)*rx,B=Math.sin(e)*ry;return [cx+cf*A-sf*B,cy+sf*A+cf*B]},Math.abs(w)*Math.max(rx,ry))}
  else throw Error('path '+c)}
 const S=new Float64Array(P.length);for(let j=1;j<P.length;j++)S[j]=S[j-1]+Math.hypot(P[j][0]-P[j-1][0],P[j][1]-P[j-1][1]);const len=S.at(-1)||0;
 o={len,at(u){if(u<=0)return P[0];if(u>=len)return P.at(-1);let a=0,b=S.length-1;while(b-a>1){const m=a+b>>1;S[m]<=u?a=m:b=m}const k=(u-S[a])/(S[b]-S[a]||1);return [P[a][0]+(P[b][0]-P[a][0])*k,P[a][1]+(P[b][1]-P[a][1])*k]}};BENT.set(d,o);return o}
function pen(x,d,lw,s,seed){for(const [n,part] of d.split(/(?=M)/).entries()){const p=along(part),L=p.len,st=Math.max(.7,2.2/s),at=u=>{const q=p.at(u);return [q[0]+(ns(u*.05,n,seed)-.5)*1.7/s,q[1]+(ns(u*.05,n+40,seed)-.5)*1.7/s]};let a=at(0);for(let u=st;u<L+st;u+=st){const b=at(Math.min(L,u));x.lineWidth=lw/s*(.55+.9*ns(u*.03*s,n+80,seed));x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();a=b}}}
function starry(x,cx,cy,n,R,r,rot=0){x.beginPath();for(let i=0;i<n*2;i++){const a=rot-PI/2+i*PI/n,q=i%2?r:R;x[i?'lineTo':'moveTo'](cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.closePath()}
function ring(x,cx,cy,R,lw,seed){let a=null;const n=Math.max(40,R*1.2|0);for(let i=0;i<=n;i++){const t=i/n*TAU,q=R+(ns(Math.cos(t)*3+9,Math.sin(t)*3+9,seed)-.5)*1.1,b=[cx+Math.cos(t)*q,cy+Math.sin(t)*q];if(a){x.lineWidth=lw*(.6+.8*ns(i*.06,1,seed));x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()}a=b}}
const sheet=(W,H,k)=>{const c=canvas(Math.ceil(W*k),Math.ceil(H*k));const x=c.getContext('2d');x.scale(k,k);x.lineCap=x.lineJoin='round';return [c,x]};
/* where the seven planets stand, from short orbital elements: right to a degree or so, which is all a drawn chart can show */
const PLAN=['sun','moon','mercury','venus','mars','jupiter','saturn'],EL={mercury:[48.3313,3.24587e-5,7.0047,29.1241,1.01444e-5,.387098,.205635,168.6562,4.0923344368],venus:[76.6799,2.4659e-5,3.3946,54.891,1.38374e-5,.72333,.006773,48.0052,1.6021302244],mars:[49.5574,2.11081e-5,1.8497,286.5016,2.92961e-5,1.523688,.093405,18.6021,.5240207766],jupiter:[100.4542,2.76854e-5,1.303,273.8777,1.64505e-5,5.20256,.048498,19.895,.0830853001],saturn:[113.6634,2.3898e-5,2.4886,339.3939,2.97661e-5,9.55475,.055546,316.967,.0334442282],moon:[125.1228,-.0529538083,5.1454,318.0634,.1643573223,60.2666,.0549,115.3654,13.0649929509]};
const dayOf=t=>(t-Date.UTC(1999,11,31))/864e5,deg=a=>((a%360)+360)%360;
function planet(n,d){const S=x=>Math.sin(x*PI/180),K=x=>Math.cos(x*PI/180),A=(y,x)=>Math.atan2(y,x)*180/PI,orb=(N,i,W,a,e,M)=>{let E=M+e*180/PI*S(M)*(1+e*K(M));for(let n=0;n<6;n++)E-=(E-e*180/PI*S(E)-M)/(1-e*K(E));const x=a*(K(E)-e),y=a*Math.sqrt(1-e*e)*S(E),v=A(y,x),r=Math.hypot(x,y),l=v+W;return [r*(K(N)*K(l)-S(N)*S(l)*K(i)),r*(S(N)*K(l)+K(N)*S(l)*K(i)),r*S(l)*S(i)]},ws=282.9404+4.70935e-5*d,Ms=356.047+.9856002585*d,s=orb(0,0,ws,1,.016709,Ms);
 if(n==='sun')return [deg(A(s[1],s[0])),0];const q=EL[n],M=q[7]+q[8]*d,N=q[0]+q[1]*d,W=q[3]+q[4]*d;let [x,y,z]=orb(N,q[2],W,q[5],q[6],M);if(n!=='moon'){x+=s[0];y+=s[1]}let l=A(y,x),b=A(z,Math.hypot(x,y)),r=Math.hypot(x,y,z);
 if(n==='moon'){const L=N+W+M,D=L-ws-Ms,F=L-N;l+=-1.274*S(M-2*D)+.658*S(2*D)-.186*S(Ms)-.059*S(2*M-2*D)-.057*S(M-2*D+Ms)+.053*S(M+2*D)+.046*S(2*D-Ms)+.041*S(M-Ms)-.035*S(D)-.031*S(M+Ms);b-=.173*S(F-2*D)+.055*S(M-F-2*D)+.046*S(M+F-2*D)-.033*S(F+2*D)-.017*S(2*M+F);r-=.58*K(M-2*D)+.46*K(2*D)}return [deg(l),b,r]}
/* the signs the astronomers wrote instead of names */
const PG={sun:'M7 0A7 7 0 1 1 7-.01M1.3 0A1.3 1.3 0 1 1 1.3-.01',moon:'M3-8A8 8 0 0 0 3 8A10 10 0 0 1 3-8',mercury:'M4.2-1A4.2 4.2 0 1 1 4.2-1.01M-4.5-9.5A4.6 4.6 0 0 0 4.5-9.5M0 3.2L0 10M-3.4 6.6L3.4 6.6',venus:'M5-4A5 5 0 1 1 5-4.01M0 1L0 10M-4 5.5L4 5.5',mars:'M4 2A5.5 5.5 0 1 1 4 1.99M2.4-1.9L8-8M3-8L8-8L8-3',jupiter:'M-7-5C-6-10 1-10 1-4C1 0-3 3-7 4L7 4M4-9L4 9',saturn:'M-3-10L-3 4M-7-6L2-6M-3-1C0-5 6-4 5 1C4.5 4 2 5 3 8C4 10 6 9 7 8'},
ZG=['M0 9C0-2-2-9-6-9C-9-9-9-4-6-4M0 9C0-2 2-9 6-9C9-9 9-4 6-4','M5.2 3A5.2 5.2 0 1 1 5.2 2.99M-7-9C-5-3-3-2 0-2C3-2 5-3 7-9','M-7-9C-3-7 3-7 7-9M-7 9C-3 7 3 7 7 9M-3-7.6L-3 7.6M3-7.6L3 7.6','M-2.4-2A2.6 2.6 0 1 1-2.4-2.01M-7.6-3C-5-8 4-8 8-5M7.6 2A2.6 2.6 0 1 1 7.6 1.99M7.6 3C5 8-4 8-8 5','M-1 1A3 3 0 1 1-1 .99M-2-1.5C-6-9 5-11 4-4C3 1 1 4 2 7C3 10 6 9 7 7','M-9-7C-7-8-6-6-6-4L-6 6M-6-4C-5-8-2-8-2-4L-2 6M-2-4C-1-8 2-8 2-4L2 5C2 8 4 9 6 10M2-3C5-7 8-4 7 0C6 4 2 7-1 9','M-8 7L8 7M-8 2L-3 2C-7-2-4-8 0-8C4-8 7-2 3 2L8 2','M-9-7C-7-8-6-6-6-4L-6 6M-6-4C-5-8-2-8-2-4L-2 6M-2-4C-1-8 2-8 2-4L2 5C2 8 5 8 8 5M5.5 4.5L8.4 4.6L8.2 7.6','M-8 8L8-8M2-8L8-8L8-2M-5 0L1 6','M-8-7C-5-8-4-5-4-1L-4 4M-4-1C-3-7 1-8 1-3L1 5C1 9-2 10-4 9M1 3C2-1 7-1 7 3C7 7 2 7 1 3','M-8-2L-5-5L-2-2L1-5L4-2L8-5M-8 4L-5 1L-2 4L1 1L4 4L8 1','M-6-9C-2-4-2 4-6 9M6-9C2-4 2 4 6 9M-7 0L7 0'];
const glyph=(x,d,X0,Y0,s,g=0,lw=1.5)=>{x.save();x.translate(X0,Y0);x.rotate(g);x.scale(s,s);pen(x,d,lw,s,3);x.restore()};
const P0=-PI*.85;
/* what shows today on the ring: an index with the sun on it, as on the great clocks. Its foot is a small arc of scale that lies along the rim, a fine blade reaches the degree, and a crescent behind balances it */
function solIndex(x,k,night,on,R){const P=[],ink=a=>`rgba(${k.ink},${a})`,p=d=>P.push(new Path2D(d)),c=R+42,band=new Path2D,a=17/R;band.arc(c,0,R+13,PI-a*1.25,PI+a*1.25);band.arc(c,0,R+5,PI+a*1.25,PI-a*1.25,true);band.closePath();P.push(band);
 p('M10-3.4L27-2.200L27 2.200L10 3.400Z');p('M-32-1.600L-10-2.200L-10 2.200L-32 1.600Z');const sun=new Path2D;for(let i=0;i<24;i++){const t=i*TAU/24,q=i%2?10.300:i%4?15.500:21.500;sun[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}sun.closePath();P.push(sun);p('M-30-9A9.500 9.500 0 1 0-30 9A11 11 0 0 1-30-9Z');
 x.save();x.globalAlpha=mix(.8,1,on);metal(x,P,k,night,1,0);x.fillStyle=x.strokeStyle=ink(.85);x.beginPath();x.moveTo(29,-2);x.lineTo(46,0);x.lineTo(29,2);x.closePath();x.fill();x.lineWidth=.8;x.beginPath();for(let i=-5;i<=5;i++){const t=PI+i*a/5,q=R+(i%5?8:10.500);x.moveTo(c+Math.cos(t)*(R+5),Math.sin(t)*(R+5));x.lineTo(c+Math.cos(t)*q,Math.sin(t)*q)}x.stroke();x.lineWidth=1.1;x.beginPath();x.arc(0,0,8.500,0,TAU);x.stroke();if(on>.02){x.fillStyle=`rgba(${k.gold},${.55*on})`;x.fill()}x.fillStyle=ink(.85);x.beginPath();x.arc(0,0,1.900,0,TAU);x.fill();x.restore()}
const hoopP=(a,b,R,r)=>{const p=new Path2D;p.arc(a,b,R,0,TAU);p.moveTo(a+r,b);p.arc(a,b,r,0,TAU,true);p.closePath();return p};
/* cut metal: every piece is outlined first and filled after, so that where two meet they are one */
function metal(x,P,k,night,lw,sh){x.save();x.lineJoin='round';x.strokeStyle=`rgba(${k.ink},${night?.8:.72})`;x.lineWidth=lw*2;if(sh){x.shadowColor=night?'rgba(0,2,14,.8)':'rgba(70,40,10,.5)';x.shadowBlur=sh}for(const p of P)x.stroke(p);x.shadowColor='transparent';x.fillStyle=night?'rgb(50,48,68)':'rgb(229,207,158)';for(const p of P)x.fill(p);x.restore()}
/* the plate, true to the real one: the tropics and the equator, circles of equal height from the horizon up to the point overhead, and the compass directions, seen from 52 degrees north */
const EPS=23.44*PI/180,EQ=Math.tan(PI/4-EPS/2);
function plate(x,K,k,al){const ink=a=>`rgba(${k.ink},${a})`,f=52*PI/180,E=K*EQ,c=(a,b,r)=>{x.beginPath();x.arc(a,b,r,0,TAU);x.stroke()};x.save();x.beginPath();x.arc(0,0,K+1,0,TAU);x.clip();x.lineWidth=1;x.strokeStyle=ink(al*1.3);c(0,0,E);c(0,0,E*EQ);c(0,0,K);x.strokeStyle=ink(al);x.beginPath();x.moveTo(0,-K);x.lineTo(0,K);x.moveTo(-K,0);x.lineTo(K,0);x.stroke();
 const hz=[-E*Math.cos(f)/Math.sin(f),E/Math.sin(f)];x.save();x.beginPath();x.arc(0,hz[0],hz[1],0,TAU);x.clip();for(let a=6;a<90;a+=6){const q=a*PI/180,d=Math.sin(f)+Math.sin(q);x.strokeStyle=ink(al*(a%30?.75:1.3));c(0,-E*Math.cos(f)/d,E*Math.cos(q)/d)}x.strokeStyle=ink(al*.75);for(let a=-80;a<90;a+=10){const q=a*PI/180;c(E/Math.cos(f)*Math.tan(q),E*Math.tan(f),E/Math.cos(f)/Math.cos(q))}x.restore();x.strokeStyle=ink(al*1.9);x.lineWidth=1.4;c(0,hz[0],hz[1]);
 /* below the horizon, the lines of the twelve hours */
 x.save();x.beginPath();x.rect(-K*2,-K*2,K*4,K*4);x.arc(0,hz[0],hz[1],0,TAU);x.clip('evenodd');x.strokeStyle=ink(al);x.lineWidth=1;const cut=r=>{const d=-hz[0],y=(hz[1]**2-r*r-d*d)/(2*d);return Math.asin(clamp(y/r,-1,1))};for(let i=1;i<12;i++){x.beginPath();[E*EQ,E,K].forEach((r,n)=>{const a=cut(r),t=mix(a,PI-a,i/12);x[n?'lineTo':'moveTo'](Math.cos(t)*r,Math.sin(t)*r)});x.stroke()}x.restore();x.restore()}
/* the net of the stars: a cut-out disc that carries the constellations round over the plate. Its off-centre ring is the sun's road */
function rete(x,K,k,night,main){const P=[],o=(a)=>{const c=-.285*Math.sin(a);return c+Math.sqrt(c*c+.715**2-.285**2)},ink=a=>`rgba(${k.ink},${a})`,box=(a,b,c,d)=>{const p=new Path2D;p.rect(a*K,b*K,c*K,d*K);P.push(p)},put=(d,a,b,rot,s,fx=1)=>{const p=new Path2D;p.addPath(new Path2D(d),new DOMMatrix().translate(a*K,b*K).rotate(rot).scale(s*K*fx,s*K));P.push(p)};
 P.push(hoopP(0,0,K,K*.968),hoopP(0,-.285*K,K*.715,K*.655),hoopP(0,0,K*.262,K*.246),hoopP(0,0,K*.105,K*.08));for(let i=0;i<6;i++){const a=i*TAU/6+PI/6;P.push(hoopP(Math.cos(a)*K*.175,Math.sin(a)*K*.175,K*.074,K*.06))}
 box(-.012,.25,.024,.73);box(-.012,-.97,.024,.72);
 /* tongues of flame, each with a star at its tip */
 const FL='M-5 0C-2-5-8-11-6-19C-4.500-27 3-31 1-44C7.500-33 5.500-26 1.500-20C-1.500-15 1-10 3.500-13C6-16 9.500-13 7.500-9.500C5.500-6 4-4 5 0Z',LEAF='M-1.500 0C-5.500-5-5-12 1.500-21C4.500-14 4.500-6 1.500 0Z',tips=[],fl=(deg,r,dir,s,fx=1)=>{const a=deg*PI/180;put(FL,Math.cos(a)*r,Math.sin(a)*r,deg+(dir>0?90:-90),s,fx);tips.push([Math.cos(a)*(r+dir*s*48),Math.sin(a)*(r+dir*s*48)])};
 fl(150,o(150*PI/180)-.005,1,.0055);fl(33,o(33*PI/180)-.005,1,.0055,-1);fl(-30,o(-PI/6)-.055,-1,.0055);fl(-146,o(-146*PI/180)-.055,-1,.0055,-1);for(const d of [-1,1])fl(90+d*30,.972,-1,.0034,-d);
 for(const y of [.5,.66,.82])for(const d of [-1,1])put(LEAF,0,y,d*38,.0034,d);for(const y of [-.42,-.58,-.74])for(const d of [-1,1])put(LEAF,0,y,d*38,.0034,d);
 metal(x,P,k,night,main?1.15:.9,main?R7(K):0);x.strokeStyle=x.fillStyle=ink(night?.55:.6);
 /* degrees of the sun's road, as they fall when the sky is laid flat */
 x.lineWidth=.8;for(let l=0;l<360;l+=5){const L=l*PI/180,dc=Math.asin(Math.sin(EPS)*Math.sin(L)),ra=Math.atan2(Math.cos(EPS)*Math.sin(L),Math.cos(L)),r=K*EQ*Math.tan(PI/4-dc/2),a=Math.cos(ra)*r,b=Math.sin(ra)*r,cy=-.285*K,d=Math.hypot(a,b-cy),q=l%30?.68:.655;x.beginPath();x.moveTo(a/d*K*.712,cy+(b-cy)/d*K*.712);x.lineTo(a/d*K*q,cy+(b-cy)/d*K*q);x.stroke()}
 for(const [a,b] of tips){starry(x,a*K,b*K,6,K*.016,K*.006);x.fill()}
 /* it thins out where a constellation stands, so the sessions keep the eye */
 if(main){x.save();x.globalCompositeOperation='destination-out';for(let i=0;i<6;i++){const a=i*TAU/6;x.save();x.translate(Math.cos(a)*K*.639,Math.sin(a)*K*.655);x.scale(K*.33,K*.26);const g=x.createRadialGradient(0,0,.45,0,0,1);g.addColorStop(0,'rgba(0,0,0,.78)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,TAU);x.fill();x.restore()}x.restore()}}
const R7=K=>K*.022;
/* the works. Every wheel has teeth of one size (M is the module), so any two of them mesh; T0 is where a tooth stands in its step */
const T0=.3,gearP=(N,M,hole)=>{const p=new Path2D,rp=N*M,o=rp+1.15*M,i=rp-1.25*M,d=TAU/N;for(let n=0;n<N;n++)for(const [t,q] of [[0,i],[.17,o],[.43,o],[.6,i]])p[n||t?'lineTo':'moveTo'](Math.cos(n*d+d*t)*q,Math.sin(n*d+d*t)*q);p.closePath();if(hole){p.moveTo(hole,0);p.arc(0,0,hole,0,TAU,true);p.closePath()}return p};
/* the angle of a wheel driven by another that stands at a, with n teeth to N, in the direction dir */
const driven=(a,n,N,dir)=>dir+PI-TAU/N*(.5+2*T0-n*(dir-a)/TAU);
function gear(x,N,M,k,night,sp=5,lw=1){const o=N*M-1.25*M,rim=Math.max(o*.8,o-5*M),P=[gearP(N,M,rim),hoopP(0,0,o*.24,o*.09)];for(let i=0;i<sp;i++){const p=new Path2D,a=i*TAU/sp,w=o*.055;p.moveTo(o*.18,-w*1.5);p.quadraticCurveTo(o*.45,-w*.5,rim+M*.5,-w*1.9);p.lineTo(rim+M*.5,w*1.9);p.quadraticCurveTo(o*.45,w*.5,o*.18,w*1.5);p.closePath();const q=new Path2D;q.addPath(p,new DOMMatrix().rotate(a*180/PI));P.push(q)}metal(x,P,k,night,lw,0)}
function cog(x,H,k,night){const M=H*.975/96;metal(x,[gearP(96,M,H*.86)],k,night,1,0);x.strokeStyle=`rgba(${k.ink},.45)`;x.lineWidth=.8;for(const q of [.925,.89]){x.beginPath();x.arc(0,0,H*q,0,TAU);x.stroke()}for(let i=0;i<180;i++){const a=i*TAU/180,b=H*(i%5?.905:.925);x.beginPath();x.moveTo(Math.cos(a)*H*.89,Math.sin(a)*H*.89);x.lineTo(Math.cos(a)*b,Math.sin(a)*b);x.stroke()}}
/* the face of the second instrument: a window for the moon as it is tonight, and holes that show the wheels inside */
function dialFace(x,H,k,night,PHASE){const K=H*.86,ink=a=>`rgba(${k.ink},${a})`,mx=-K*.5,mr=K*.23,p=new Path2D;p.arc(0,0,K,0,TAU);for(const [a,b,q] of [[mx,0,mr],[-K*.2,-K*.62,K*.2],[-K*.2,K*.62,K*.2]]){p.moveTo(a+q,b);p.arc(a,b,q,0,TAU,true)}p.closePath();
 for(const d of [-1,1]){x.save();x.translate(-K*.2+d*K*.03,d*K*.6);gear(x,20,K*.0088,k,night,4,.8);x.restore()}
 x.save();x.translate(mx,0);x.beginPath();x.arc(0,0,mr,0,TAU);x.fillStyle=night?'rgb(9,13,34)':'rgb(74,78,112)';x.fill();for(let i=0;i<14;i++){const a=hash(i,2,9)*TAU,q=mr*(.72+.2*hash(i,3,9));starry(x,Math.cos(a)*q,Math.sin(a)*q,4,2.4,.8);x.fillStyle='rgba(255,240,200,.8)';x.fill()}
 const m=mr*.6,w=PHASE<180,c=Math.cos(PHASE*PI/180);x.beginPath();x.arc(0,0,m,0,TAU);x.fillStyle='rgba(255,240,200,.14)';x.fill();x.rotate(w?0:PI);x.beginPath();x.arc(0,0,m,-PI/2,PI/2);x.ellipse(0,0,m*Math.abs(c),m,0,PI/2,-PI/2,c>0);x.closePath();x.fillStyle='rgb(246,230,184)';x.fill();x.restore();
 metal(x,[p],k,night,1,0);x.strokeStyle=ink(.5);x.lineWidth=.9;for(const [a,b,q] of [[0,0,K*.955],[0,0,K*.94],[mx,0,mr*1.09],[mx,0,mr*1.32]]){x.beginPath();x.arc(a,b,q,0,TAU);x.stroke()}
 for(let i=0;i<30;i++){const a=i*TAU/30;x.beginPath();x.moveTo(mx+Math.cos(a)*mr*1.09,Math.sin(a)*mr*1.09);x.lineTo(mx+Math.cos(a)*mr*(i%5?1.2:1.32),Math.sin(a)*mr*(i%5?1.2:1.32));x.stroke()}for(let i=0;i<120;i++){const a=i*TAU/120;x.beginPath();x.moveTo(Math.cos(a)*K*.94,Math.sin(a)*K*.94);x.lineTo(Math.cos(a)*K*(i%5?.92:.89),Math.sin(a)*K*(i%5?.92:.89));x.stroke()}}
function goldLeaf(x,R,night){const [d,m,l]=night?['150,112,52','190,148,74','232,200,124']:['186,136,46','214,168,74','244,216,134'],g=x.createConicGradient(0,0,0);for(let i=0;i<=24;i++)g.addColorStop(i/24,`rgb(${i%24%4===1?l:i%4===3?d:m})`);x.fillStyle=g;x.fill(hoopP(0,0,R,R*.905));
 /* leaf by leaf: each laid a little over the last, with the odd worn spot */
 for(let i=0;i<60;i++){const a=i*TAU/60-PI/2,b=a+TAU/60;x.fillStyle=hash(i,3,41)<.5?`rgba(${l},${.28*hash(i,4,41)})`:`rgba(${d},${.3*hash(i,4,41)})`;x.beginPath();x.arc(0,0,R,a,b);x.arc(0,0,R*.905,b,a,true);x.closePath();x.fill();x.strokeStyle=`rgba(${l},.5)`;x.lineWidth=.8;x.beginPath();x.moveTo(Math.cos(a)*R*.905,Math.sin(a)*R*.905);x.lineTo(Math.cos(a)*R,Math.sin(a)*R);x.stroke()}
 for(let i=0;i<420;i++){const a=hash(i,5,41)*TAU,q=R*(.907+.09*hash(i,6,41));x.fillStyle=hash(i,7,41)<.5?`rgba(${d},.5)`:`rgba(${l},.6)`;x.beginPath();x.arc(Math.cos(a)*q,Math.sin(a)*q,.4+hash(i,8,41)*1.1,0,TAU);x.fill()}}
/* ---- the figures, engraved. Each is built from parts laid one over the other, like cut paper. A part is swelled into a body, lit from the upper left, and
   ruled with lines that bend over it and thicken in the shade; at night the gold lies where the light falls instead */
const catm=(P,n=8)=>{const o=[];for(let i=0;i<P.length-1;i++){const [a,b,c,d]=[P[i-1]||P[i],P[i],P[i+1],P[i+2]||P[i+1]];for(let j=0;j<n;j++){const t=j/n;o.push(b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)))}}o.push(P.at(-1));return o};
const pathOf=(P,z=1)=>P.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('')+(z?'Z':'');
/* a limb: a spine of [x, y, half width] */
const tube=P=>{const S=catm(P),L=[],R=[];S.forEach((p,i)=>{const a=S[Math.max(0,i-1)],b=S[Math.min(S.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/d*p[2],(b[0]-a[0])/d*p[2]];L.push([p[0]+n[0],p[1]+n[1]]);R.unshift([p[0]-n[0],p[1]-n[1]])});return pathOf([...L,...R])};
const bez=(P,t)=>[0,1].map(k=>(1-t)**3*P[0][k]+3*(1-t)**2*t*P[1][k]+3*(1-t)*t*t*P[2][k]+t**3*P[3][k]);
/* a feather from a to b, w wide, bent by c */
const feather=(a,b,w,c=0,q={})=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,u=[dx/L,dy/L],n=[-u[1],u[0]],at=(t,v)=>[a[0]+dx*t+n[0]*(v+c*4*t*(1-t)),a[1]+dy*t+n[1]*(v+c*4*t*(1-t))],A=[],B=[];for(let i=0;i<=12;i++){const t=i/12,v=w*.5*Math.min(1,.45+t*1.6)*Math.sqrt(1-Math.max(0,(t-.72)/.28)**2);A.push(at(t,v));B.unshift(at(t,-v))}
 const l=[pathOf([0,.25,.5,.75,.94].map(t=>at(t,0)),0)],m=Math.round(L/3.4);for(let i=2;i<m;i++){const t=i/m;if(t>.93)continue;l.push(pathOf([at(t-.03,0),at(t+.045,w*.4*Math.sqrt(1-t*t*.6))],0))}return {d:pathOf([...A,...B]),flat:1,l,lw:.45,w:.95,...q}};
const wing=(E,T,rows)=>rows.flatMap(([n,reach,w,c,from=0,to=1])=>[...Array(n)].map((_,i)=>{const u=from+(to-from)*i/(n-1),a=bez(E,u*.8),e=bez(T,u),b=[mix(a[0],e[0],reach),mix(a[1],e[1],reach)];return feather(a,b,w,c)}));
const ringP=(x,y,r,s=1)=>`M${x+r} ${y}A${r} ${r*s} 0 1 1 ${x+r} ${y-.02}`;
const FIGN=[
 /* the whale, as the map makers drew it */
 ()=>[{l:['M-34-36C-35-47-39-57-49-62C-57-65-64-61-63-55C-62-51-57-51-56-55','M-34-36C-35-50-41-66-53-72C-60-75-66-73-69-69','M-32-36C-31-47-27-58-17-62C-9-65-2-61-3-55C-4-51-9-51-10-55','M-32-36C-31-50-25-66-13-72C-6-75 0-73 3-69','M-33-37C-33-50-33-62-33-74'],lw:1.1},{l:['M-73-62L-75-58','M-68-50L-69-46','M-48-52L-48-48','M7-62L9-58','M2-49L3-45','M-19-52L-19-48','M-37-80L-38-84','M-29-80L-28-84'],lw:.9},
  {d:'M38-24C44-34 52-41 63-43C60-35 61-24 66-12Z',a:60,g:2.3,r:5,l:['M44-26C49-32 54-36 59-39','M52-22C54-28 57-33 60-37']},
  {d:'M74-10C79-22 90-37 110-43C110-29 107-17 98-6C93 0 87 4 82 5Z',a:-52,g:2.2,r:6,l:['M82-4C88-16 96-28 106-38','M88-2C95-11 101-22 107-34','M80-9C84-18 91-28 99-35']},
  {d:'M81-6C94-13 112-8 125 10C113 14 99 14 90 9C85 6 81 2 80-1Z',a:20,g:2.2,r:6,l:['M88-2C98-3 110 1 121 9','M88 2C97 4 107 7 116 11']},
  {d:'M-97 4C-98-12-82-26-58-32C-42-37-24-39-8-37C12-34 26-30 40-25C56-19 68-11 81-8C86-4 87 2 83 6C70 15 50 25 28 31C12 37-6 41-24 41C-50 42-74 37-87 27C-94 21-97 13-97 4Z',a:78,b:1.1,r:30,g:2.5,w:1.7,t:.13,
   l:['M-97 5C-88 9-78 11-68 11C-58 11-49 9-42 13C-39 15-37 18-37 21','M-95 11C-86 15-76 16-67 16C-58 16-50 15-44 19',...[0,1,2,3,4,5].map(i=>`M${-90+i*5} ${20+i*3.1}C${-66+i*5} ${29+i*2.3} ${-38+i*4} ${27+i*2.6} ${-12+i*7-i*i} ${17+i*3.3}`)],lw:1.05},
  {d:'M-61 0C-58-4-52-5-47-1C-51 3-57 3-61 0Z',flat:1,w:.9},{dot:[[-54,-.8,1.800]]},{l:['M-64 0C-59-7-51-8-44-1','M-65-4C-59-12-49-12-42-4','M-60 4C-55 6-50 5-47 3','M-62 8C-55 9-49 8-45 5'],lw:.95},
  {l:[...[0,1,2,3,4,5,6].map(i=>`M${50+i*4.4} ${-19+i*1.7}q1.500-3.500 4-1.600`),'M-84-10q2-3 5-4','M-78-15q2-2 5-3','M-86-3q1-2 2-4'],lw:.9},
  {d:'M-32 14C-28 30-12 51 14 61C20 55 14 36 2 22C-6 12-26 4-32 14Z',a:-38,b:.5,r:9,g:2.2,l:['M-22 18C-14 32-2 46 10 54','M-14 16C-6 28 4 40 12 48','M-26 22C-20 34-10 45 2 53'],lw:.7}],
 /* a carrack under full sail */
 ()=>{const wave=(x,y,s=1)=>`M${x} ${y}c${3*s}-${5*s} ${9*s}-${6*s} ${12*s}-${1*s}c${1*s} ${2.5*s}-${2*s} ${4*s}-${3.5*s} ${2.2*s}`,rope=[];for(const [a,b] of [[[0,-70],[-46,24]],[[0,-70],[-38,28]],[[0,-70],[34,26]],[[0,-70],[42,16]],[[0,-72],[-62,-38]],[[0,-72],[64,-42]],[[-62,-40],[-98,8]],[[-62,-38],[-78,18]],[[64,-44],[82,4]],[[64,-44],[50,6]]])rope.push(`M${a}L${b}`);
  return [{l:rope,lw:.6},{l:[-6,2,10,18].map(y=>`M${-22-y*.95-16} ${y+3}L${-15-y*.95-14} ${y+3}`),lw:.4},
  {d:'M-1.800-76L1.800-76L2.800 32L-2.800 32Z',a:0,g:2,r:2},{d:'M-63.300-42L-60.700-42L-59.800 24L-64.200 24Z',a:0,g:2,r:2},{d:'M62.700-46L65.300-46L66 10L62 10Z',a:0,g:2,r:2},{d:'M-74 20L-104 5L-103 2.500L-72 14Z',a:60,g:2,r:2},
  {d:'M0-83C9-88 14-79 24-83C31-86 36-83 41-85C37-81 38-78 42-75C34-75 30-73 24-73C15-72 10-78 0-74Z',a:80,g:2.4,r:4,b:.6,l:['M4-79C12-82 17-76 26-79']},{d:'M-62-48C-56-51-52-46-44-49C-46-46-45-44-42-42C-50-41-55-45-62-42Z',a:80,g:2.4,r:3},{d:'M64-52C70-55 74-50 82-53C80-50 81-48 84-46C76-45 71-49 64-46Z',a:80,g:2.4,r:3},
  {d:'M48-2C58-16 72-34 88-44C93-28 91-10 82 2C70 6 58 4 48-2Z',a:28,b:1,r:13,g:2.4,l:['M58-3C66-16 76-28 86-36','M69 2C76-9 83-19 90-26']},{d:tube([[45,3,1],[66,-21,1.5],[92,-50,1]]),a:40,g:2,r:2},
  {d:'M-81-24C-70-27-54-27-43-24C-37-12-37 0-43 10C-54 15-70 15-83 10C-75-1-75-13-81-24Z',a:8,b:1.5,r:15,g:2.4,l:['M-68-26C-63-14-63 0-69 13','M-56-26C-50-14-50 0-55 13']},{d:tube([[-86,-24,1],[-62,-27,1.6],[-38,-24,1]]),a:90,g:2,r:2},
  {d:'M-33-52C-14-57 14-57 36-52C44-34 45-8 38 14C18 23-14 23-38 14C-26-6-24-30-33-52Z',a:6,b:1.7,r:26,g:2.5,w:1.5,l:['M-16-54C-8-32-9-6-18 19','M19-54C28-32 28-6 20 19','M-36 10C-14 18 18 18 39 10']},
  {l:[ringP(5,-19,9),...[...Array(16)].map((_,i)=>{const a=i*PI/8,r=i%2?15:19;return `M${(5+Math.cos(a)*11).toFixed(1)} ${(-19+Math.sin(a)*11).toFixed(1)}L${(5+Math.cos(a)*r).toFixed(1)} ${(-19+Math.sin(a)*r).toFixed(1)}`}),'M1.500-21q1.200-1.200 2.400 0','M6.500-21q1.200-1.200 2.400 0','M5-20l-.8 3.400l1.400.2','M2-14.500q3 2.400 6 0'],lw:1.05},
  {d:tube([[-40,-52,1.1],[0,-57,2],[43,-52,1.1]]),a:90,g:2,r:2},{d:'M-7-66L7-66L5-58L-5-58Z',a:0,g:2,r:3,l:['M-7-63.500L7-63.500']},
  /* the hull, planked, with a castle at each end */
  {d:'M-88 13L-52 18L-51 25C-28 33 26 33 48 24L47 6L88-2C88 18 83 38 71 51C50 61-44 62-60 52C-74 44-82 30-88 13Z',a:84,b:.9,r:20,g:2.5,t:.1,w:1.7,l:['M-84 22C-50 40 50 40 86 16','M-80 30C-48 47 50 47 83 27','M-74 38C-46 53 48 53 79 38','M-66 46C-44 58 46 58 73 47','M-50 25L-52 34','M48 24L49 33',...[-38,-14,12,34].map((x,i)=>`M${x} ${37+(i%3===0?-1:1)}l.5 5`),...[-56,-26,2,26,56].map(x=>`M${x} ${x*x>2500?43:47}l.4 4.500`)],lw:.9},
  {d:'M-90 9L-51 13L-52 19L-88 14Z',a:0,g:2.6,r:3,l:[-82,-75,-68,-61,-55].map(x=>`M${x} ${9.500+(x+90)*.1}l.6 5`)},{d:'M46 1L90-8L89-1L47 8Z',a:0,g:2.6,r:3,l:[52,59,66,73,80,86].map(x=>`M${x} ${(1-(x-46)*.2).toFixed(1)}l.4 6`)},
  {l:[58,68,78].map(x=>`M${x} ${17-(x-58)*.14}v-5a2.600 2.600 0 0 1 5.200-.6v5z`),lw:1},
  {l:[...[-104,-84,-64].map(x=>wave(x,60)),...[-44,-24,-4,16,36].map(x=>wave(x,66)),...[58,78,94].map(x=>wave(x,59)),...[-94,-74,-56].map(x=>wave(x,70)),...[-22,4,30,54,76].map(x=>wave(x,75,.9)),'M-60 80q8-3 16 0','M-18 84q9-3 18 0','M26 83q8-3 16 0'],lw:1.1}]},
 /* the swan: rows of feathers, long ones first */
 ()=>{const U=[[-20,-4],[-18,-34],[4,-62],[40,-80]],UT=[[24,2],[52,-12],[60,-46],[42,-80]],Lw=[[-14,8],[0,30],[32,54],[67,72]],LT=[[40,16],[66,22],[78,46],[68,72]],row=(E,T,c)=>wing(E,T,[[15,1,9.500,c],[13,.6,9,c,0,.92],[12,.36,7.500,c,0,.9]]);
  return [...row(Lw,LT,-3).map(p=>({...p,dim:.12})),{d:tube([[-20,4,2],[-14,12,5.500],[-2,27,4.600],[20,43,3.300],[44,59,2.100],[67,72,.7]]),a:60,b:.6,r:5,g:2.2,sc:[4.500,40]},
  ...[[92,45],[99,36],[101,27],[96,19],[98,33]].map((b,i)=>feather([54,16],b,8,i%2?1:-1)),
  {d:'M-94-22C-89-26-81-24-76-18C-69-9-58-7-46-9C-28-14-6-16 16-11C36-6 52 4 66 14C68 19 67 23 63 26C44 25 24 22 6 18C-14 15-34 12-48 7C-64 5-77-1-85-10C-89-10-93-11-94-13Z',a:88,b:1,r:13,g:2.300,sc:[7,188,-38],w:1.400},
  ...row(U,UT,3),{d:tube([[-18,8,2],[-18,0,6.500],[-15,-22,5.200],[-2,-46,4],[18,-66,2.600],[40,-80,.8]]),a:-20,b:.6,r:6,g:2.2,sc:[4.500,-60]},
  {d:'M-93-22C-99-19-105-17-110-13C-105-11-98-11-92-12.500Z',a:0,g:1.500,r:3,t:.35,l:['M-108-13.500C-102-15-98-16-94-16']},{dot:[[-88,-19,1.500]]},{l:['M-91-21.500q3-2 6 .4','M-42-5C-50-3-58-4-65-9','M-40 2C-50 3-60 0-68-6'],lw:.8}]},
 /* the lyre, with horns for arms */
 ()=>{const S=[[-24,54,9],[-42,42,9],[-56,20,7.600],[-58,0,6.600],[-50,-20,5.600],[-42,-36,4.900],[-41,-50,4.400],[-48,-61,4],[-58,-60,3.500],[-61,-52,2.900],[-55,-48,2]],arm=m=>({d:tube(S.map(([x,y,r])=>[x*m,y,r])),a:m<0?-15:15,b:.8,r:8,g:2.100,w:1.400}),rib=m=>({l:S.slice(2,8).flatMap(([x,y,r],i)=>{const [X1,Y1]=S[i+3],d=Math.hypot(X1-x,Y1-y),n=[-(Y1-y)/d,(X1-x)/d];return [.2,.55,.9].map(t=>{const a=mix(x,X1,t),b=mix(y,Y1,t),q=mix(r,S[i+3][2],t)*.92;return `M${(a+n[0]*q)*m} ${b+n[1]*q}Q${(a+(X1-x)/d*2.500)*m} ${b+(Y1-y)/d*2.500} ${(a-n[0]*q)*m} ${b-n[1]*q}`})}),lw:.9}),leaf=m=>({d:[[-30,58],[-48,50],[-62,34],[-58,36],[-60,24],[-52,30],[-50,20],[-43,30],[-38,28],[-32,40]].map(([x,y],i)=>(i?'L':'M')+x*m+' '+y).join('')+'Z',a:m*40,b:.5,r:6,g:2.200,l:[`M${-34*m} 50Q${-48*m} 44 ${-58*m} 33`,`M${-40*m} 46Q${-48*m} 38 ${-52*m} 31`]});
  return [{l:[-21,-14,-7,0,7,14,21].flatMap(x=>[`M${x} -34L${x*.72-.5} 50`,`M${x+1} -34L${x*.72+.5} 50`]),lw:.75},{d:tube([[-50,-36,2.800],[0,-38,3.400],[50,-36,2.800]]),a:90,b:.4,r:3,g:1.900,w:1.300},arm(-1),arm(1),rib(-1),rib(1),...[-21,-14,-7,0,7,14,21].map(x=>({d:`M${x-1.700} -46h3.400l-.5 6v9h-2.400v-9z`,a:0,g:1.600,r:2})),
  {d:'M-42 45C-30 35-14 33 0 33C14 33 30 35 42 45C46 60 26 78 0 78C-26 78-46 60-42 45Z',a:84,b:1,r:19,g:2.400,w:1.600},leaf(-1),leaf(1),
  {d:'M-20 45L20 45L18 49.500L-18 49.500Z',a:0,g:2,r:2},{d:ringP(0,61,9.500)+'Z',a:30,g:2,r:5,t:.25},{l:[...[...Array(8)].map((_,i)=>{const a=i*PI/4;return `M0 61Q${Math.cos(a-.4)*6} ${61+Math.sin(a-.4)*6} ${Math.cos(a)*9} ${61+Math.sin(a)*9}Q${Math.cos(a+.4)*6} ${61+Math.sin(a+.4)*6} 0 61`}),ringP(0,61,12),'M-34 48C-30 62-18 71 0 72C18 71 30 62 34 48'],lw:.8},
  {l:['M-51-36C-66-32-60-20-72-16C-80-13-78-4-86-2','M-51-33C-62-28-58-17-69-12C-76-9-75 0-86-2','M51-36C66-32 60-20 72-16C80-13 78-4 86-2','M51-33C62-28 58-17 69-12C76-9 75 0 86-2'],lw:1}]},
 /* the fish, a carp in full scale */
 ()=>{const rays=(x,y,L)=>L.map(([a,b,c=0])=>`M${x} ${y}Q${(x+a)/2+c} ${(y+b)/2-c} ${a} ${b}`);
  return [{d:'M-36-35C-32-50-24-62-12-65L-8-61L0-65L5-59L14-61L18-54L27-54L31-46L39-44L46-28C20-42-10-42-36-35Z',a:70,b:.3,r:6,g:2.400,l:[[-30,-37,-12,-63],[-24,-38,-7,-61],[-17,-39,0,-63],[-9,-40,6,-59],[0,-40,14,-60],[9,-39,19,-54],[18,-37,27,-53],[27,-34,32,-46],[35,-32,39,-43]].map(q=>`M${q[0]} ${q[1]}Q${(q[0]+q[2])/2-3} ${(q[1]+q[3])/2} ${q[2]} ${q[3]}`),lw:.95},
  {d:'M-34 34C-32 46-22 56-10 58L-6 52L2 52C2 44-4 38-10 34Z',a:-60,b:.3,r:5,g:2.400,l:rays(-26,34,[[-12,56],[-6,52],[0,50]])},{d:'M34 27C36 38 42 46 52 48L55 42L62 41C62 32 58 24 54 18Z',a:-60,b:.3,r:5,g:2.400,l:rays(43,24,[[50,46],[55,42],[60,39]])},
  {d:'M70-10C84-17 98-34 115-46C113-34 108-28 109-20L103-14L106-6L101 1L106 9L103 17L109 23C108 31 113 34 115 42C98 32 84 19 70 11Z',a:88,b:.4,r:8,g:2.400,l:rays(70,0,[[111,-39,-3],[108,-29,-2],[106,-20,-1],[103,-12],[103,-4],[103,5],[104,14],[107,23,1],[110,31,2],[111,37,3]]),lw:.95,w:1.300},
  {d:'M-97 1C-90-9-72-26-40-36C-20-42 4-42 22-38C44-32 58-16 74-10C76-4 76 5 74 11C58 16 34 32 8 38C-14 41-34 37-50 31C-72 23-90 13-95 8L-91 4Z',a:84,b:1.100,r:27,g:2.700,w:1.700,sc:[8.500,180,-46]},
  {d:'M-97 1C-90-9-76-22-52-32C-42-20-39 6-50 31C-72 23-90 13-95 8L-91 4Z',a:70,b:1,r:20,g:2.300,w:1.200,l:['M-97 1C-92 4-88 5-84 4','M-95 8C-91 9-87 8-84 5','M-62-27C-52-14-51 8-60 26','M-66-22C-59-12-58 6-65 19','M-84 6C-82 12-83 17-88 21','M-80 7C-77 12-77 17-80 22','M-68 8C-64 9-60 9-56 7','M-67 13C-63 14-60 14-57 12'],lw:1},
  {d:ringP(-75,-6,4.800)+'Z',flat:1,w:1},{l:[ringP(-75,-6,3.300),'M-82-8C-79-14-71-14-68-8'],lw:.7},{dot:[[-75,-6,1.900],[-89,-2,.9]]},
  {d:'M-46 8C-34 8-22 14-14 25C-20 26-22 30-28 29C-30 32-36 31-40 27C-46 22-50 14-46 8Z',a:30,b:.3,r:5,g:2.300,l:rays(-45,11,[[-17,25],[-22,27],[-29,29],[-36,29]])}]},
 /* the tortoise: each plate of the shell with its rings of growth */
 ()=>{const plate=(P,t=0)=>{const c=[0,1].map(k=>P.reduce((s,p)=>s+p[k],0)/P.length),in_=(f,dx=0)=>P.map(p=>p.map((v,k)=>c[k]+(v-c[k])*f+(k?-dx:-dx*.6))),rd=Q=>{const n=Q.length,m=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];let s='';for(let i=0;i<n;i++){const a=m(Q[i],Q[(i+1)%n],.16),b=m(Q[i],Q[(i+1)%n],.84),q=Q[(i+1)%n],d=m(q,Q[(i+2)%n],.16);s+=(i?'':`M${a}`)+`L${b}Q${q} ${d}`}return s+'Z'};return {d:rd(in_(.95)),a:75,b:.5,r:7,g:2.200,t,w:1.150,l:[.76,.58,.4,.22].map((f,i)=>rd(in_(f,i*.7))),lw:.7}},claw=(x,y)=>({d:`M${x} ${y}C${x-3} ${y+1} ${x-5} ${y+4} ${x-5} ${y+7}C${x-1} ${y+7} ${x+3} ${y+5} ${x+3.500} ${y}Z`,a:0,g:1.800,r:2});
  return [{d:'M-22 22C-22 34-20 44-20 51L4 51C2 42 4 32 8 22Z',a:85,b:.5,r:8,g:2.100,t:.3},{d:'M22 24C20 34 18 42 16 51L38 51C40 42 40 34 42 24Z',a:85,b:.5,r:8,g:2.100,t:.3},
  {d:'M82 14C92 15 100 19 108 25C100 30 88 31 78 28Z',a:70,b:.4,r:5,g:2.100,l:['M88 17l-1 11','M94 19l-1 9','M100 22l-1 5']},
  {d:'M-120-2C-123-12-113-21-101-20C-92-19-86-13-79-10C-71-6-62-5-50-8L-48 30C-62 27-75 19-84 9C-92 9-102 8-109 6C-114 5-118 3-120-2Z',a:72,b:.9,r:13,g:2.200,w:1.400,l:['M-120-1C-113 2-105 2-98-1C-95-2-92-1-90 2','M-117-10q1.500-1 2.500.4','M-85-10C-89-4-88 3-83 8','M-79-8C-83-1-81 7-76 13','M-73-6C-77 2-75 11-70 18','M-67-5C-71 4-69 14-63 22','M-61-5C-65 5-63 17-57 25','M-100-18C-96-16-93-13-92-9','M-107-19C-107-17-105-16-102-16'],lw:.95},
  {d:'M-107-8C-104-12-99-12-95-8C-99-5-104-5-107-8Z',flat:1,w:.9},{dot:[[-101,-8.400,1.600]]},{l:['M-109-8C-105-15-97-15-93-8','M-106-3.500C-102-2-98-2.500-95-5'],lw:.95},
  ...[-55,-46,-37,-29].map(x=>claw(x,49)),{d:'M-60 12C-66 26-64 40-60 51C-50 55-34 55-25 51C-25 40-20 30-12 22Z',a:85,b:.8,r:13,g:2.300,sc:[6.500,90],w:1.400},...[44,53,62,70].map(x=>claw(x,49)),{d:'M30 22C34 34 38 44 40 51C48 55 66 55 74 51C74 40 80 30 82 18Z',a:85,b:.8,r:13,g:2.300,sc:[6.500,90],w:1.400},
  {d:'M-66 10C-64-22-36-50-10-57C14-64 44-54 64-36C82-20 91 0 92 14C60 25-34 27-66 10Z',a:80,b:.8,r:30,g:2.400,t:.35,w:1.700},
  plate([[-56,3],[-47,-19],[-25,-27],[-11,-13],[-13,11],[-36,11]],-.05),plate([[-13,11],[-11,-13],[4,-27],[26,-27],[38,-11],[35,13],[10,14]]),plate([[35,13],[38,-11],[53,-23],[69,-18],[80,0],[82,10],[58,13]],.1),plate([[-47,-19],[-33,-41],[-13,-53],[-6,-38],[-25,-27]],-.12),plate([[-25,-27],[-6,-38],[4,-27],[-11,-13]],-.05),plate([[-13,-53],[15,-58],[37,-51],[30,-38],[26,-27],[4,-27],[-6,-38]],-.08),plate([[26,-27],[30,-38],[37,-51],[59,-36],[69,-19],[53,-23],[38,-11]],.05),
  {d:'M-69 8C-38 24 60 25 95 10C97 15 96 19 93 22C58 35-38 35-67 19C-70 16-71 12-69 8Z',a:88,b:.5,r:7,g:2.200,w:1.400,l:[-56,-42,-27,-11,6,23,40,56,72,84].map(x=>`M${x} ${(20.500-((x-13)/80)**2*9.500).toFixed(1)}q${x<13?-2:2} 5 ${x<13?-1:1} 10`)},
  {l:['M-96 57C-70 60-40 59-10 60C30 61 70 59 104 57','M-84 62C-70 63-58 62-48 63','M4 64C22 65 40 64 54 64','M80 57C79 51 77 48 74 46','M83 57C83 50 84 46 87 42','M86 57C88 52 91 50 95 49','M-80 58C-81 53-83 51-86 49','M-77 58C-77 52-76 49-74 46'],lw:.95}]}];
const maskC=canvas(300,220);const MX=maskC.getContext('2d',{willReadFrequently:true});
function engrave(x,i,k,night,s){const ink=`rgb(${k.ink})`,lm=Math.max(.8,1.15/Math.max(1,s*.9)),L=[-.46,-.66,.6],W=300,H=220;
 const stroke=(d,lw,seed,shade)=>{for(const [n,part] of d.split(/(?=M)/).entries()){const p=along(part),T=p.len,m=Math.max(2,Math.ceil(T/(shade?1.6:1.3))),closed=/z/i.test(part)||shade;let a=p.at(0);for(let j=1;j<=m;j++){const b=p.at(T*j/m),u=j/m,ta=closed?1:Math.min(1,.3+1.9*Math.sqrt(u*(1-u)));x.lineWidth=Math.max(.22,lw*lm*ta*(.8+.4*ns(u*T*.09,n,seed))*(shade?shade((a[0]+b[0])/2,(a[1]+b[1])/2,b[0]-a[0],b[1]-a[1]):1));x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();a=b}}};
 x.lineCap=x.lineJoin='round';FIGN[i]().forEach((P,pi)=>{x.strokeStyle=x.fillStyle=ink;x.globalAlpha=1;
  if(P.dot)for(const [a,b,r] of P.dot){x.beginPath();x.arc(a,b,r,0,TAU);x.fill()}
  if(P.d){const B=new Path2D(P.d);x.globalCompositeOperation='destination-out';x.fill(B);x.globalCompositeOperation='source-over';x.fillStyle=night?'rgba(20,27,58,.72)':`rgba(${k.lit},.6)`;x.fill(B);
   if(P.flat){stroke(P.d,P.w,pi+3)}
   else{MX.clearRect(0,0,W,H);MX.save();MX.translate(150,110);MX.fill(B);MX.restore();const I=MX.getImageData(0,0,W,H).data,D=new Float32Array(W*H);for(let q=0;q<W*H;q++)D[q]=I[q*4+3]>127?1e3:0;
    for(let y=1;y<H-1;y++)for(let q=1;q<W-1;q++){const j=y*W+q;if(D[j])D[j]=Math.min(D[j],D[j-1]+1,D[j-W]+1,D[j-W-1]+1.41,D[j-W+1]+1.41)}for(let y=H-2;y>0;y--)for(let q=W-2;q>0;q--){const j=y*W+q;if(D[j])D[j]=Math.min(D[j],D[j+1]+1,D[j+W]+1,D[j+W+1]+1.41,D[j+W-1]+1.41)}
    let h=new Float32Array(W*H);const r=P.r;for(let j=0;j<W*H;j++){const v=1-Math.min(1,D[j]/r);h[j]=D[j]?r*Math.sqrt(1-v*v):0}for(let n=0;n<4;n++){const g=h.slice();for(let j=W+1;j<W*H-W-1;j++)if(D[j])g[j]=(h[j]*2+h[j-1]+h[j+1]+h[j-W]+h[j+W])/6;h=g}
    const at=(A,u,v)=>{const a=Math.floor(u+150),b=Math.floor(v+110);return a<1||b<1||a>W-2||b>H-2?0:A[b*W+a]},tone=(u,v)=>{const a=(at(h,u+1.500,v)-at(h,u-1.500,v))/3,b=(at(h,u,v+1.500)-at(h,u,v-1.500))/3,l=Math.hypot(a,b,1),c=(-a*L[0]-b*L[1]+L[2])/l;return clamp(.62-.72*c+(P.t||0)+(P.dim||0),0,1)};
    const rule=(ang,gap,f,al)=>{const c=Math.cos(ang*PI/180),q=Math.sin(ang*PI/180),bl=P.b||0;x.globalAlpha=al;for(let n=-150/gap;n<150/gap;n++){let a=null;for(let u=-165;u<165;u+=1.300){const v=n*gap,X0=u*c-v*q,Y0=u*q+v*c,z=at(h,X0,Y0)*bl*.32,px=X0+q*z,py=Y0-c*z,d=at(D,px,py);if(d<1.200){a=null;continue}const t=tone(px,py),lw=f(night?1-t:t)*Math.min(1,d/3);if(a&&lw>.1){x.lineWidth=lw*lm;x.beginPath();x.moveTo(...a);x.lineTo(px,py);x.stroke()}a=[px,py]}}};
    /* a scale is a small arc, open where the light falls */
    if(P.sc){const [z,dir,x0=-999]=P.sc,c=Math.cos(dir*PI/180),q=Math.sin(dir*PI/180);x.globalAlpha=.9;for(let n=-40;n<40;n++)for(let m=-40;m<40;m++){const u=n*z*.72,v=(m+(n&1)/2)*z,px=u*c-v*q,py=u*q+v*c;if(Math.abs(px)>140||Math.abs(py)>100||px<x0||at(D,px,py)<z*.42)continue;const t=tone(px,py);x.lineWidth=lm*(.45+.75*(night?1-t:t));x.beginPath();for(let j=0;j<=8;j++){const a=-PI/2+j/8*PI,e=Math.cos(a)*z*.62,o=Math.sin(a)*z*.52;x[j?'lineTo':'moveTo'](px-e*c-o*q,py-e*q+o*c)}x.stroke()}}
    if(night)rule(P.a||0,P.g*1.150,t=>{const v=t+(P.t||0)*1.2;return v<.52?0:.15+1.700*(v-.52)},P.sc?.4:.7);else rule(P.a||0,P.g,t=>t<.2?0:.22+1.15*(t-.2),.85);if(!night)rule((P.a||0)+(P.a>45?-52:52),P.g*1.100,t=>t<.6?0:.2+1.300*(t-.6),.75);x.globalAlpha=1;
    stroke(P.d,P.w||1.200,pi+3,(a,b,dx,dy)=>{const d=Math.hypot(dx,dy)||1,n=[-dy/d,dx/d],o=at(D,a+n[0]*2,b+n[1]*2)>at(D,a-n[0]*2,b-n[1]*2)?-1:1,v=(n[0]*o*.55+n[1]*o*.83);return night?1-.25*v:1+.45*v})}}
  if(P.l){x.globalAlpha=P.flat?.75:.95;x.strokeStyle=ink;for(const [n,d] of P.l.entries())stroke(d,P.lw||.8,pi*7+n)}});x.globalAlpha=1}
/* everything the figure covers, for the wash */
const silhouette=(y,i)=>{y.fillStyle='#000';for(const P of FIGN[i]())if(P.d)y.fill(new Path2D(P.d))};
return {TAU,PI,clamp,ss,mix,rnd,hash,ns,fb,FIG,INK,WORD,SIGNS,IN,EN,along,pen,starry,ring,sheet,PLAN,dayOf,deg,planet,PG,ZG,glyph,P0,solIndex,hoopP,metal,plate,rete,T0,gearP,driven,gear,cog,dialFace,goldLeaf,catm,pathOf,tube,bez,feather,wing,ringP,FIGN,engrave,silhouette}})();
/* ---- the chart, piece by piece, in the order it is put together. o: w and h of the window, Z its pixels, night, HOME, narrow, TOP and
   BOT the Wall's rows, r0 the wheel at rest, AT where the planets stand, SUN, PHASE. A bare yield is a place to stop for breath ---- */
function* chart(o){const {TAU,PI,clamp,ss,mix,rnd,hash,fb,ring,pen,sheet,glyph,deg,INK,SIGNS,PG,ZG,P0,hoopP,goldLeaf,gear,plate,cog,rete,dialFace}=art,{w,h:H0,Z,night,HOME,TOP,BOT,r0,AT,SUN,PHASE}=o,narrow=()=>o.narrow,k=INK[night?'night':'paper'],ink=a=>`rgba(${k.ink},${a})`,red=a=>`rgba(${k.red},${a})`,M=clamp(w*.04,24,64),z=Math.min(Z,1.5);let c,x;
function* vellum(w,h,k,m){const W=Math.round(w/2.5),H=Math.round(h/2.5),c=canvas(W,H),x=c.getContext('2d'),I=x.createImageData(W,H),o=I.data;for(let y=0;y<H;y++){if(y%30===29)yield;for(let q=0;q<W;q++){const u=q*2.5,v=y*2.5,n=fb(u*.0035,v*.0035,3,5),f=fb(u*.05+n*5,v*.012,21,3),ed=Math.min(u,v,w-u,h-v),e=(1-ss(0,190,ed+(fb(u*.012,v*.012,50,3)-.5)*150))*.75,sp=ss(.74,.86,fb(u*.028,v*.028,77,3))*.35,t=clamp((n-.32)*1.25+(f-.45)*.3+e+sp),j=(y*W+q)*4,g=(hash(q,y,5)-.5)*(m?5:7);for(let i=0;i<3;i++)o[j+i]=mix(k.a[i],k.b[i],t)+g;o[j+3]=255}}x.putImageData(I,0,0);return c}
 /* the leaf: ruled and pricked before anything was written, comets down its outer edge */
 const V=yield* vellum(w,H0,k,night);[c,x]=sheet(w,H0,Z);x.imageSmoothingQuality='high';x.drawImage(V,0,0,w,H0);
 if(!narrow()&&!HOME){x.strokeStyle=red(night?.16:.2);x.lineWidth=.8;for(const q of [M-14,M-9]){x.beginPath();x.moveTo(q,0);x.lineTo(q,H0);x.stroke()}for(const q of [TOP-1,H0-BOT+1]){x.beginPath();x.moveTo(0,q);x.lineTo(w,q);x.stroke()}x.fillStyle=ink(.4);for(let y=TOP+26;y<H0-BOT-8;y+=27){x.beginPath();x.arc(12+hash(y,1,3)*2,y,1.1,0,TAU);x.fill()}
  }

 /* the same leaf where the wheel lies on it, over the works behind */
 {const p=c,q=r0.R+1;let d=null;if(!narrow()&&!HOME){[d,x]=sheet(2*q,2*q,Z);x.beginPath();x.arc(q,q,r0.R,0,TAU);x.clip();x.drawImage(p,q-r0.x,q-r0.y-TOP,w,H0)}yield ['page',p];if(d)yield ['disc',d]}
 const R=r0.R*1.45,S=R*2.16,K=R*.9;
 /* the rim: the signs and their degrees, turned by the date; and, last of all, the same in gold */
 yield letters();
 const hoop=function*(au){let c,x;[c,x]=sheet(S,S,z);x.translate(S/2,S/2);if(au)goldLeaf(x,R,night);
 /* the rim is written with the same pen as the rest: it holds its colour and does not light up */
 const press=(f,a=1)=>{x.strokeStyle=x.fillStyle=au?`rgba(${night?'26,18,28':'50,28,12'},${Math.min(1,.86*a)})`:ink(Math.min(1,(night?.52:.74)*a));f()};
 const hoop=(q,l)=>{x.lineWidth=l;x.beginPath();x.arc(0,0,q,0,TAU);x.stroke()};press(()=>{hoop(R,1.7)},1.05);press(()=>{hoop(R*.965,.9);hoop(R*.905,1.2)});
 press(()=>{for(let i=0;i<360;i+=i%30?5:5){const a=i*TAU/360-PI/2,b=i%30?.978:.905;x.lineWidth=i%30?.9:1.3;x.beginPath();x.moveTo(Math.cos(a)*R*.995,Math.sin(a)*R*.995);x.lineTo(Math.cos(a)*R*b,Math.sin(a)*R*b);x.stroke()}});
 x.textAlign='center';x.textBaseline='middle';x.font=`400 ${R*.038}px Almendra,serif`;press(()=>SIGNS.forEach((s,i)=>{const L=[...s],W=L.map(q=>x.measureText(q).width+R*.008),T=W.reduce((a,b)=>a+b);let a=(i+.565)*TAU/12-PI/2-T/2/(R*.935);L.forEach((q,n)=>{a+=W[n]/2/(R*.935);x.save();x.rotate(a+PI/2);x.translate(0,-R*.935+(hash(i,n,4)-.5)*R*.003);x.rotate((hash(n,i,8)-.5)*.07);x.globalAlpha=.82+.18*hash(i,n,2);x.fillText(q,0,0);x.restore();a+=W[n]/2/(R*.935)})}),1.15);
 press(()=>{for(let i=0;i<12;i++){const a=(i*30+3.6)*PI/180-PI/2;glyph(x,ZG[i],Math.cos(a)*R*.935,Math.sin(a)*R*.935,R*.0013,a+PI/2,1.4)}},1.1)
 if(!au){const o=AT.map(p=>({...p,s:p.l,f:p.n==='sun'})).sort((a,b)=>a.l-b.l);for(let q=0;q<60;q++)o.forEach((a,i)=>{const b=o[(i+1)%7],gap=a.f||b.f?8:4.4,v=gap-deg(b.s-a.s);if(v>0&&v<gap+1){if(a.f)b.s+=v;else if(b.f)a.s-=v;else{a.s-=v/2;b.s+=v/2}}});
  (f=>{x.strokeStyle=x.fillStyle=ink(night?0:.41);f()})(()=>{for(const p of o){const t=p.l*PI/180-PI/2;x.lineWidth=.9;x.setLineDash([R*.012,R*.009]);x.beginPath();x.moveTo(Math.cos(t)*R*.12,Math.sin(t)*R*.12);x.lineTo(Math.cos(t)*R*.905,Math.sin(t)*R*.905);x.stroke();x.setLineDash([])}});
  for(const p of o){if(p.f)continue;const a=p.s*PI/180-PI/2,t=p.l*PI/180-PI/2;x.strokeStyle=ink(.5);x.lineWidth=1.4;x.beginPath();x.moveTo(Math.cos(t)*R*.99,Math.sin(t)*R*.99);x.lineTo(Math.cos(t)*R*1.012,Math.sin(t)*R*1.012);x.stroke();x.strokeStyle=ink(.8);glyph(x,PG[p.n],Math.cos(a)*R*1.05,Math.sin(a)*R*1.05,R*.0017,SUN*PI/180-PI/2-P0,1.4)}}
 yield [au?'rimAu':'rim',c]};yield* hoop(0);
 /* the sky, a disc of its own that turns inside the rim */
 [c,x]=sheet(S,S,z);x.translate(S/2,S/2);
 if(!night){const g=x.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,'rgba(250,240,212,.5)');g.addColorStop(.8,'rgba(246,232,198,.3)');g.addColorStop(1,'rgba(240,224,186,.06)');x.fillStyle=g;x.beginPath();x.arc(0,0,R,0,TAU);x.fill();
  /* ruled with a quill: the twelve houses, the circles, and the sun's road set off from the middle */
  x.strokeStyle=ink(.29);for(let i=0;i<12;i++){const a=i*TAU/12;pen(x,`M${Math.cos(a)*R*.1} ${Math.sin(a)*R*.1}L${Math.cos(a)*K} ${Math.sin(a)*K}`,1.25,1,i+2)}x.strokeStyle=ink(.5);ring(x,0,0,R*.3,1.5,6);ring(x,0,0,R*.6,1.5,7);x.strokeStyle=ink(.42);ring(x,R*.1,-R*.16,R*.7,1.5,8);ring(x,R*.1,-R*.16,R*.685,.9,12);
  x.strokeStyle=ink(.5);x.lineWidth=1;for(let i=0;i<72;i++){const a=i*TAU/72,b=i%6?.608:.618;x.beginPath();x.moveTo(Math.cos(a)*R*.6,Math.sin(a)*R*.6);x.lineTo(Math.cos(a)*R*b,Math.sin(a)*R*b);x.stroke()}
  const r=rnd(12);for(let i=0;i<50;i++){const a=r()*TAU,q=Math.sqrt(r())*R*.87,X0=Math.cos(a)*q,Y0=Math.sin(a)*q,m=r();if(q<R*.13)continue;x.fillStyle=ink(.24+.2*r());x.beginPath();x.arc(X0,Y0,.8+m*.8,0,TAU);x.fill();}}
 yield ['sky',c];
 if(night){/* at night the chart is an opening in the roof of the observatory: past it is the sky itself */
  const n=460,m=canvas(n,n);const y=m.getContext('2d'),I=y.createImageData(n,n),o=I.data,band=(u,v)=>{const d=u*.62+v*.785+(fb(u*2+4,v*2+4,61,3)-.5)*.34;return Math.exp(-(d*d)/.055)};
  for(let j=0;j<n;j++){if(j%46===45)yield;for(let i=0;i<n;i++){const u=i/n*2-1,v=j/n*2-1,q=Math.hypot(u,v);if(q>1.01)continue;const b=band(u,v),c1=fb(u*3.4+9,v*3.4+2,71,5),du=ss(.47,.68,fb(u*4.200+c1*1.5,v*4.200,83,5))*b,l=b*(.3+1.05*c1)*(1-.82*du),wm=ss(.45,.75,fb(u*1.700+3,v*1.700,91,3))*b,g=(hash(i,j,5)-.5)*3,p=(j*n+i)*4;o[p]=6+l*74+wm*34+g;o[p+1]=9+l*76+wm*12+g;o[p+2]=22+l*104+wm*14+(1-q)*9+g;o[p+3]=255}}
  y.putImageData(I,0,0);[c,x]=sheet(S,S,z);x.translate(S/2,S/2);x.save();x.beginPath();x.arc(0,0,R*.915,0,TAU);x.clip();x.imageSmoothingQuality='high';x.drawImage(m,-R*.93,-R*.93,R*1.86,R*1.86);
  const r=rnd(44);for(let i=0;i<5200;i++){const a=r()*TAU,q=Math.sqrt(r())*.92,u=Math.cos(a)*q,v=Math.sin(a)*q;if(r()>.24+.76*band(u,v))continue;const z=r()**7,h=r();x.fillStyle=`rgba(${h<.18?'255,214,170':h<.4?'255,240,220':h<.75?'232,238,255':'188,208,255'},${.22+.5*r()*(.4+z)+.25*z})`;x.beginPath();x.arc(u*R,v*R,.45+z*1.350,0,TAU);x.fill()}x.restore();
  yield ['cosmos',c];
  /* the opening: a bronze frame with depth. The light falls from the upper left, so the far edge below catches it */
  [c,x]=sheet(S,S,z);x.translate(S/2,S/2);let g=x.createRadialGradient(0,0,R*.72,0,0,R*.9);g.addColorStop(0,'rgba(2,4,12,0)');g.addColorStop(1,'rgba(2,4,12,.62)');x.fillStyle=g;x.fill(hoopP(0,0,R*.9,R*.6));
  const lit=(a,b,c0,c1)=>{const g=x.createLinearGradient(-R*.7,-R*.7,R*.7,R*.7);g.addColorStop(0,c0);g.addColorStop(1,c1);x.fillStyle=g;x.fill(hoopP(0,0,a*R,b*R))};lit(1.03,1,'rgb(86,76,72)','rgb(30,30,48)');lit(1,.905,'rgb(38,38,58)','rgb(26,28,50)');lit(.905,.884,'rgb(10,11,24)','rgb(112,92,66)');
  x.strokeStyle='rgba(236,204,132,.5)';x.lineWidth=1.2;for(const q of [1.03,.905,.884]){x.beginPath();x.arc(0,0,q*R,0,TAU);x.stroke()}x.strokeStyle='rgba(4,6,18,.55)';x.lineWidth=1;for(let i=0;i<72;i++){const a=i*TAU/72;x.beginPath();x.moveTo(Math.cos(a)*R*.886,Math.sin(a)*R*.886);x.lineTo(Math.cos(a)*R*.903,Math.sin(a)*R*.903);x.stroke()}
  for(let i=0;i<36;i++){const a=(i+.5)*TAU/36;x.beginPath();x.arc(Math.cos(a)*R*1.0145,Math.sin(a)*R*1.0145,R*.0042,0,TAU);x.fillStyle='rgb(150,128,92)';x.fill();x.strokeStyle='rgba(6,8,20,.7)';x.stroke()}
  yield ['body',c]}
 /* the works: every wheel once, however often it stands there */
 if(!narrow()&&!HOME){const H=r0.R*.575,M=H*.975/96,K=H*.86,mk=(q,f)=>{const [c,x]=sheet(q*2.1,q*2.1,z);x.translate(q*1.05,q*1.05);f(x);return c};
  yield ['28',mk(30*M,x=>gear(x,28,M,k,night,5))];yield ['44',mk(46*M,x=>gear(x,44,M,k,night,6))];
  yield ['plate',mk(H,x=>{x.fillStyle=night?'rgba(7,10,30,.5)':'rgba(253,247,228,.5)';x.beginPath();x.arc(0,0,K,0,TAU);x.fill();plate(x,K,k,.24)})];
  yield ['dial',mk(H,x=>dialFace(x,H,k,night,PHASE))];yield ['cog',mk(H,x=>cog(x,H,k,night))];yield ['rete',mk(H,x=>rete(x,K,k,night,0))]}
 yield* hoop(1)}
/* a figure, inked, and its wash: a layer of its own, laid on when you point at it */
function* figure({i,night,s,fz}){const {TAU,hash,sheet,INK,engrave,silhouette}=art,k=INK[night?'night':'paper'],mk=()=>{const [c,x]=sheet(300*s,220*s,fz);x.scale(s,s);x.translate(150,110);return [c,x]},[c,x]=mk();engrave(x,i,k,night,s*fz);yield ['ink',c];
 const [wc,y]=mk(),q=k.wash[i];for(let n=0;n<340;n++){const a=hash(n,1,i)*280-140,b=hash(n,2,i)*190-95,rr=14+hash(n,3,i)*26,g=y.createRadialGradient(a,b,0,a,b,rr);g.addColorStop(0,`rgba(${q},${k.washA})`);g.addColorStop(1,`rgba(${q},0)`);y.fillStyle=g;y.fillRect(a-rr,b-rr,rr*2,rr*2)}
 const [m,z]=mk();silhouette(z,i);y.globalCompositeOperation='destination-in';y.drawImage(m,-150,-110,300,220);yield ['wash',wc]}
/* ---- the nebula ---- */
const gas=(()=>{const {TAU,clamp,ss,mix,rnd}=art;
/* gradient noise, about -1 to 1 */
const perm=n=>{const r=rnd(n),p=Array.from({length:256},(_,i)=>i);for(let i=255;i;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}return Uint8Array.from({length:512},(_,i)=>p[i&255])};let PM=perm(11);const GX=new Float32Array(256),GY=new Float32Array(256);for(let i=0;i<256;i++){GX[i]=Math.cos(i/256*TAU);GY[i]=Math.sin(i/256*TAU)}
function ns(x,y){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,i=a&255,j=b&255,A=PM[i]+j,B=PM[i+1]+j,g=(h,p,q)=>GX[h]*p+GY[h]*q,U=u*u*u*(u*(u*6-15)+10),V=v*v*v*(v*(v*6-15)+10),p=g(PM[A],u,v),q=g(PM[B],u-1,v),r=g(PM[A+1],u,v-1),s=g(PM[B+1],u-1,v-1);return 1.45*(p+(q-p)*U+(r+(s-r)*U-p-(q-p)*U)*V)}
function fb(x,y,o){let a=.5,s=0;while(o--){s+=a*ns(x,y);x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s}
function rg(x,y,o){let a=.5,s=0;while(o--){const n=1-Math.abs(ns(x,y));s+=a*n*n;x=x*2.05+7.3;y=y*2.05+3.1;a*=.5}return s}
/* a project keeps its region: x and y of the window, its reach, and its lean within the sky's few tones */
const RG0=[[.43,.50,.25,226],[.64,.45,.21,262],[.79,.60,.19,304],[.57,.71,.17,240],[.88,.37,.15,276],[.24,.44,.17,214]];
/* each computer grows its own: one number, drawn once and kept, bends the gas, moves the regions a little and leans the tones.
   The tones stay between blue and rose, so amber and green are left to the sessions. Every number here has been looked at */
const SEEDS=[1,2,3,6,9,10,11,13,15,17,19,21,22,23,24,28,29,31,34,35,36,37,40,41,44,46,47];
function grow(n){PM=perm(n);const r=rnd(n*31+5),o=n===11?0:1,lean=o*[-22,-10,8][n%3];return RG0.map(([x,y,R,H])=>[x+o*(r()-.5)*.07,y+o*(r()-.5)*.07,R*(1+o*(r()-.5)*.24),H+lean])}
const bandY=x=>.235-.13*x+.035*Math.sin(x*4.4+.5),LINK=[[5,0],[0,1],[1,4],[1,2],[0,3],[3,2]];
/* what the gas is at a place: how much of it there is, and what of that belongs to which region. o: w, h, RG the regions, LOW how far down
   it hangs, under and past where the moons end */
function field(o){const asp=o.w/o.h,sc=Math.min(1,asp/1.45),{RG,LOW,under,past}=o;return (X0,v1)=>{const v=v1-LOW,u=X0*asp,q1=fb(u*1.7+2,v*1.7,4),q2=fb(u*1.7+9.2,v*1.7+5.3,4),uu=u+q1*.17,vv=v+q2*.17;let link=0,sum=0;const e=RG.map(r=>{const dx=(uu-r[0]*asp)/1.25,dy=vv-r[1],g=Math.exp(-(dx*dx+dy*dy)/(r[2]*r[2]*sc*sc));sum+=g;return g});
  for(const [a,b] of LINK){const ax=RG[a][0]*asp,ay=RG[a][1],bx=RG[b][0]*asp-ax,by=RG[b][1]-ay,t=clamp(((uu-ax)*bx+(vv-ay)*by)/(bx*bx+by*by)),d=Math.hypot(uu-ax-bx*t,vv-ay-by*t);link=Math.max(link,Math.exp(-d*d/(.013*sc)))}
  const env=clamp(Math.max(link*.7,sum*.85))*Math.max(ss(0,.1,v1-under+.03*q1),past>=0?ss(.03,.16,X0-past):1);if(env<.004)return null;
  const n=.5+.62*fb(u*2.3+q1*1.9,v*2.3+q2*1.9+3,6),fil=rg(u*2.7+q2*1.5+20,v*2.7+q1*1.5,5);return {u,v,q1,q2,e,link,sum,env,n,fil,d:clamp(.2+ss(.22,.84,n)*.62+ss(.5,.86,fil)*.4*ss(.3,.6,n))*Math.pow(env,1.15)}}}
const grid=(w,h)=>{const H=Math.round(Math.sqrt(250000/(w/h)));return [Math.round(H*w/h),H]};
/* how thick it is at a place, as the picture has it: enough to find a star its place without waiting for the picture */
const thick=o=>{const f=field(o),[W,H]=grid(o.w,o.h);return (x,y)=>f(clamp(x*W|0,0,W-1)/W,clamp(y*H|0,0,H-1)/H)?.d||0};
/* one nebula: the gas is a single field; what differs by region is only how much of it is lit */
function* paint(o){const {w,h,Z}=o;o.RG=grow(o.seed);const asp=w/h,[W,H]=grid(w,h);
 {const [c,x]=art.sheet(w,h,Z),r=rnd(5);x.fillStyle='#dfe5f2';const dot=(X0,y,r,a)=>{x.globalAlpha=a;x.fillRect(X0*w-r,y*h-r,r*2,r*2)};for(let i=0;i<340;i++)dot(r(),r(),.3+r()**3*.75,.16+r()*.42);for(let i=0;i<2600;i++){const X0=r(),g=(r()+r()+r()-1.5)*.105;dot(X0,bandY(X0)+g,.3+r()**4*.7,(.12+r()*.5)*.6)}yield ['grain',c]}
 const RG=o.RG,mk=()=>{const c=canvas(W,H),x=c.getContext('2d'),I=x.createImageData(W,H);return {c,x,I,o:I.data}},reg=RG.map(mk),base=mk(),dust=mk(),band=[0,1,2].map(mk),hx=(H0,s,l)=>{const f=n=>{const k=(n+H0/30)%12;return 255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))};return [f(0),f(8),f(4)]},
  tone=RG.map(r=>[hx(r[3],.62,.30),hx(r[3]+10,.58,.58),hx(r[3]+24,.7,.88)]),rose=hx(326,.5,.52),bt=[[26,36,66],[92,84,150]],f=field(o);
 for(let y=0;y<H;y++){if(y%12===11)yield;for(let x=0;x<W;x++){const X0=x/W,v1=y/H,k=(y*W+x)*4;
  /* the band far behind: haze with a dark lane along its middle */
  {const u=X0*asp,bd=(v1-bandY(X0)-.022*fb(u*2.6,3,3))/.062;if(Math.abs(bd)<2.6){const hz=Math.exp(-bd*bd*1.1),ln=ss(.42,.8,rg(u*2.3+4,v1*5.2,4))*Math.exp(-bd*bd*4.5),a=hz*(.5+1.25*fb(u*6+8,v1*9,5))*(1-.85*ln),pos=X0*3+.16*fb(u*3,v1*3+40,2);for(let i=0;i<3;i++){const s=(i?ss(i-.13,i+.13,pos):1)*(i<2?1-ss(i+.87,i+1.13,pos):1),o=band[i].o;o[k]=226;o[k+1]=214;o[k+2]=206;o[k+3]=255*clamp(a*s*.62)}}}
  const p=f(X0,v1);if(!p)continue;const {u,v,q1,q2,e,link,sum,env,n,fil,d}=p,edge=ss(.05,.3,d)*(1-ss(.3,.62,d));
  {const o=base.o,m=ss(.25,.75,n);for(let c=0;c<3;c++)o[k+c]=mix(bt[0][c],bt[1][c],m);o[k+3]=255*clamp(d*.55)}
  for(let i=0;i<6;i++){const g=e[i]*Math.min(1,env/Math.max(.001,Math.max(link*.7,sum*.85)));if(g<.004)continue;const o=reg[i].o,L=d*Math.sqrt(g),core=ss(.38,.95,L*(.72+.5*fil)),t=tone[i];for(let c=0;c<3;c++){let z=mix(t[0][c],t[1][c],ss(.08,.6,L));z=mix(z,rose[c],edge*.42);o[k+c]=mix(z,t[2][c],core*.6)}o[k+3]=255*clamp(L*1.25*Math.min(1,g*2.4))}
  const du=ss(.47,.76,rg(u*2.1+31+q1*1.2,v*2.1+q2*1.2,5))*ss(.1,.5,env);dust.o[k]=8;dust.o[k+1]=10;dust.o[k+2]=17;dust.o[k+3]=255*du*.6}}
 for(const [n,l] of [...band.map((l,i)=>['band'+i,l]),['base',base],...reg.map((l,i)=>['reg'+i,l]),['dust',dust]]){l.x.putImageData(l.I,0,0);yield [n,l.c]}}
/* the face of a moon: R its size, f what is left of it, i whose it is */
function* moon({seed,i,R,f}){grow(seed);
 const N=Math.round(R*3.4),c=canvas(N,N),x=c.getContext('2d'),I=x.createImageData(N,N),o=I.data,out=f<=0,low=ss(.24,.1,f),co=2*f-1,si=Math.sqrt(1-co*co),ca=Math.cos(-.42),sa=Math.sin(-.42),A=[104,126,214],B=[186,160,232],C=[236,232,250],W1=[255,176,150];
 for(let j=0;j<N;j++)for(let q=0;q<N;q++){const X0=(q+.5-N/2)/R,Y0=(j+.5-N/2)/R,X=X0*ca+Y0*sa,Y=-X0*sa+Y0*ca,d=Math.hypot(X,Y),k=(j*N+q)*4;if(d>1.68)continue;
  if(out){const a=Math.atan2(Y,X),side=.45+.55*Math.cos(a+.35),st=.75+.5*fb(X/d*2.2+9*i,Y/d*2.2,3),g=d>=1?Math.exp(-(d-1)*5.2)*st*(1-ss(1.3,1.68,d)):0,rim=Math.exp(-(((d-1.004)/.017)**2)),v=clamp(g*(.3+.5*side)+rim*(.5+.5*side)),hot=clamp(rim*side*1.1),in0=d<1?.62*ss(1,.96,d):0;o[k]=mix(mix(222,255,g),255,hot);o[k+1]=mix(mix(92,140,g),222,hot);o[k+2]=mix(mix(112,120,g),205,hot);if(v<in0){o[k]=10;o[k+1]=11;o[k+2]=20;o[k+3]=255*in0}else o[k+3]=255*v;continue}
  const z=Math.sqrt(Math.max(0,1-d*d)),dot=d<1?X*si+z*co:(X/d)*si,lit=ss(-.15,.17,dot);
  if(d>=1){const g=Math.exp(-(d-1)*7)*(1-ss(1.3,1.68,d))*clamp(dot+.12+f*.3)*.3;for(let m=0;m<3;m++)o[k+m]=mix(A[m],W1[m],low*.7);o[k+3]=255*g;continue}
  const lon=X/(1+z)*1.5,la=Y/(1+z)*1.5,wv=fb(lon*2+i*7,la*3+3,3),t=.5+.62*fb(lon*2.2+wv*1.6+i*11,la*6+wv*1.8,5),fr=Math.pow(1-z,2.4),edge=ss(1,.985,d),a=lit*(.34+.36*t+.42*fr)+.075+.2*fr;
  for(let m=0;m<3;m++)o[k+m]=mix(mix(mix(A[m],B[m],clamp(t*1.15)),C[m],lit*(.2+.45*ss(.45,.8,t)+.3*fr)),W1[m],low*.75);o[k+3]=255*clamp(a*edge)}
 x.putImageData(I,0,0);const soft=canvas(N,N),y=soft.getContext('2d');y.filter=`blur(${(R*(out?.022:.045)).toFixed(1)}px)`;y.drawImage(c,0,0);
 yield ['sharp',c];yield ['soft',soft]}
return {SEEDS,grow,thick,paint,moon}})();
/* ---- at work ---- */
const WAYS={chart,figure,gas:gas.paint,moon:gas.moon};
/* the rim's letters, in a worker or a window that may not have them yet */
let cut=null;const letters=()=>{if(WINDOW)return document.fonts.load('400 20px Almendra,serif','A').catch(()=>{});if(!cut){const f=new FontFace('Almendra','url(/fonts/almendra-400-latin.woff2)');cut=f.load().then(()=>self.fonts.add(f),()=>{cut=null})}return cut};
/* one thing at a time, and nothing anybody no longer waits for: between two steps a word from the window can come in */
const queue=[];let busy=false;
async function work(rest){if(busy)return;busy=true;while(queue.length){const j=queue.shift();if(j.off)continue;try{let t=performance.now(),v;for(const p of WAYS[j.what](j.o)){if(j.off)break;if(p?.then)await p;else if(p)j.each(...p);if(p||performance.now()-t>6){await rest();t=performance.now()}}if(!j.off)j.end()}catch(e){j.end(e)}}busy=false}
if(!WINDOW){const jobs=new Map(),ch=new MessageChannel();let go=null;ch.port1.onmessage=()=>go?.();const rest=()=>new Promise(r=>{go=r;ch.port2.postMessage(0)});
 onmessage=({data:{id,off,what,o}})=>{if(off){const j=jobs.get(id);if(j)j.off=true;jobs.delete(id);return}
  const j={what,o,each(n,c){const b=c.transferToImageBitmap();postMessage({id,n,b},[b])},end(e){jobs.delete(id);postMessage({id,end:1,err:e&&String(e.stack||e)})}};jobs.set(id,j);queue.push(j);work(rest)};return {}}
let W=null,no=typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined',ids=0;const out=new Map();
function here(j){queue.push(j);work(()=>new Promise(r=>setTimeout(r)))}
function worker(){if(W||no)return W;try{W=new Worker('/painter.js')}catch{no=true;return null}
 W.onmessage=({data:{id,n,b,end,err}})=>{const j=out.get(id);if(!j)return b?.close();if(!end)return j.each(n,b);out.delete(id);if(err){console.warn('painter',err)}j.end(err)};
 /* a worker that cannot start: what it was asked is painted here */
 W.onerror=()=>{no=true;W=null;for(const j of out.values())here(j);out.clear()};return W}
function run(what,o,each){let end;const done=new Promise(r=>end=r),id=++ids,j={what,o,each:(n,p)=>{if(!j.off)each(n,p)},end,off:false},w=worker();if(w){out.set(id,j);w.postMessage({id,what,o})}else here(j);
 return {done,cancel(){if(j.off)return;j.off=true;if(out.delete(id))W?.postMessage({id,off:1})}}}
/* pictures kept for when you come back, the latest used last: as many as fit in so many pixels. `forget` lets go of them all */
function shelf(most){const m=new Map(),area=v=>{let n=0;for(const p of v.all())n+=p.width*p.height;return n},drop=(k,v)=>{m.delete(k);for(const p of v.all())p.close?.()};return {get(k){const v=m.get(k);if(v){m.delete(k);m.set(k,v)}return v},put(k,v){m.set(k,v);let n=0;const L=[...m];for(let i=L.length-1;i>=0;i--){n+=area(L[i][1]);if(n>most&&i<L.length-1&&!L[i][1].used)drop(...L[i])}},forget(){for(const [k,v] of [...m])if(!v.used)drop(k,v)}}}
/* a painter from the start: what was asked of the old one and has not come is asked again */
function anew(){W?.terminate();W=null;no=typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined';if(!out.size)return;const w=worker();for(const [id,j] of out)if(w)w.postMessage({id,what:j.what,o:j.o});else{out.delete(id);here(j)}}
return {run,shelf,anew,art,gas}})();
