// d20 на чистом canvas
const g=(1+Math.sqrt(5))/2,N=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const V=[[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(N);
const F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
const NUM=[20,8,14,2,12,18,6,10,16,4,1,13,7,19,9,3,15,11,5,17];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mul=(M,v)=>M.map(r=>dot(r,v)),mm=(A,B)=>A.map(r=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));
const rot=(a,t)=>{const[x,y,z]=a,c=Math.cos(t),s=Math.sin(t),k=1-c;return[[c+x*x*k,x*y*k-z*s,x*z*k+y*s],[y*x*k+z*s,c+y*y*k,y*z*k-x*s],[z*x*k-y*s,z*y*k+x*s,c+z*z*k]]};
const basis=f=>{const c=N(F[f].reduce((s,i)=>s.map((x,j)=>x+V[i][j]),[0,0,0]));const u=N(V[F[f][0]].map((x,i)=>x-c[i]*dot(V[F[f][0]],c)));return[cr(u,c).map(x=>x),u,c]};
const target=n=>{const[r,u,c]=basis(NUM.indexOf(n));return[r,u,c]};
export function draw(x,S,M,col='#7e2320',ink='#ffe7bd',glow=0){const R=S*.42,o=S/2;x.clearRect(0,0,S,S);const P=V.map(v=>mul(M,v));const L=N([-.45,.75,.7]);
 if(glow){x.save();x.shadowColor=glow;x.shadowBlur=S*.12;x.fillStyle=glow;x.beginPath();x.arc(o,o,R*.86,0,7);x.fill();x.restore()}
 const fs=F.map((f,i)=>{const p=f.map(j=>P[j]);return{i,p,n:N(p[0].map((_,k)=>p[0][k]+p[1][k]+p[2][k]))}}).filter(f=>f.n[2]>.02).sort((a,b)=>a.n[2]-b.n[2]);
 const h=parseInt(col.slice(1),16),c0=[h>>16,h>>8&255,h&255];
 for(const f of fs){const l=.28+.85*Math.max(0,dot(f.n,L)),sp=Math.pow(Math.max(0,dot(f.n,N([-.3,.5,1]))),18)*70;x.fillStyle=`rgb(${c0.map(v=>Math.min(255,v*l*1.35+sp)|0)})`;x.strokeStyle='rgba(255,214,150,.55)';x.lineWidth=S*.007;x.lineJoin='round';x.beginPath();f.p.forEach((v,k)=>x[k?'lineTo':'moveTo'](o+v[0]*R,o-v[1]*R));x.closePath();x.fill();x.stroke();
  const[rx,ux]=basis(f.i),a=mul(M,rx),b=mul(M,ux);x.save();x.transform(a[0],-a[1],-b[0],b[1],o+f.n[0]*R*.8,o-f.n[1]*R*.8);x.globalAlpha=Math.min(1,f.n[2]*1.4);x.fillStyle=ink;x.font=`700 ${R*.36}px Forum,Georgia,serif`;x.textAlign='center';x.textBaseline='middle';const n=NUM[f.i];x.fillText(n===6||n===9?n+'.':n,0,R*.04);x.restore()}}
let run=0,quick=0;export const hurry=()=>{quick=1};
// тряска в руке: кубик дрожит и крутится, пока держат кнопку или пока мастер считает
export function shake(cv,col){const id=++run,x=cv.getContext('2d'),S=cv.width;let M=target(1+Math.random()*20|0);const tick=t=>{if(id!==run)return;const k=.16+.1*Math.sin(t/90);M=mm(rot(N([Math.sin(t/310),Math.cos(t/230),Math.sin(t/170)]),k),M);draw(x,S,M,col);cv.style.transform=`translate(${Math.sin(t/37)*9}px,${Math.cos(t/29)*8}px) scale(.94)`;requestAnimationFrame(tick)};requestAnimationFrame(tick);return()=>{if(id===run)run++}}
export const idle=()=>{run++};
export function roll(cv,n,ms,col){const id=++run;quick=0;return new Promise(res=>{const x=cv.getContext('2d'),S=cv.width,T=target(n),ax=N([Math.random()-.5,Math.random()+.3,Math.random()-.5]),sp=22+Math.random()*7;let t0=performance.now(),k=0,last=t0;const tick=t=>{if(id!==run)return res();k=Math.min(1,k+(t-last)/ms*(quick?6:1));last=t;const e=1-Math.pow(1-k,2.6);draw(x,S,mm(rot(ax,(1-e)*sp),T),col,'#ffe7bd',k===1?(n===20?'#ffcf5a':n===1?'#ff2f2f':0):0);const b=Math.abs(Math.sin(e*11))*(1-e);cv.style.transform=`translate(${(1-e)*-150*Math.cos(e*7)}px,${-b*130}px) scale(${.78+.22*e})`;k<1?requestAnimationFrame(tick):res()};requestAnimationFrame(tick)})}
export const still=(cv,n=20,a=0,col)=>draw(cv.getContext('2d'),cv.width,mm(rot(N([.3,1,.1]),a),target(n)),col);
