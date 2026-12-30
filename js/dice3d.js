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
export function roll(cv,n,ms,col){return new Promise(res=>{const x=cv.getContext('2d'),S=cv.width,T=target(n),ax=N([Math.random()-.5,Math.random()+.3,Math.random()-.5]),sp=14+Math.random()*6;const t0=performance.now();const tick=t=>{const k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);draw(x,S,mm(rot(ax,(1-e)*sp),T),col,'#ffe7bd',k===1?(n===20?'#ffcf5a':n===1?'#ff2f2f':0):0);const b=Math.abs(Math.sin(e*9))*(1-e);cv.style.transform=`translate(${(1-e)*-90}px,${-b*110}px) scale(${.8+.2*e})`;k<1?requestAnimationFrame(tick):res()};requestAnimationFrame(tick)})}
export const still=(cv,n=20,a=0,col)=>draw(cv.getContext('2d'),cv.width,mm(rot(N([.3,1,.1]),a),target(n)),col);
