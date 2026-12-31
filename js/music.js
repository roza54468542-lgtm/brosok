// Музыка и звуки места: всё играет сам браузер, без файлов
const M={dor:[0,2,3,5,7,9,10],aeo:[0,2,3,5,7,8,10],mix:[0,2,4,5,7,9,10],phr:[0,1,3,5,7,8,10],dom:[0,1,4,5,7,8,10],lyd:[0,2,4,6,7,9,11],har:[0,2,3,5,7,8,11]};
// bpm — восьмые в минуту делённые на два; bar — восьмых в такте; pr — ступени аккордов
export const TH={
 tavern:{bpm:104,bar:6,root:50,m:'dor',pr:[0,6,0,3,0,6,4,0],ins:['lute','flute','drum','drone'],den:.8},
 city:{bpm:92,bar:8,root:55,m:'mix',pr:[0,3,6,0,0,3,4,0],ins:['lute','flute','tamb'],den:.65},
 road:{bpm:84,bar:6,root:52,m:'dor',pr:[0,6,3,0,2,6,4,0],ins:['harp','flute','drone'],den:.5},
 forest:{bpm:60,bar:8,root:52,m:'aeo',pr:[0,5,2,6,0,5,3,4],ins:['harp','flute','pad'],den:.35},
 crypt:{bpm:44,bar:8,root:45,m:'phr',pr:[0,1,0,5,0,1,4,0],ins:['choir','bell','sub'],den:.12},
 cave:{bpm:46,bar:8,root:43,m:'phr',pr:[0,0,1,0,5,5,1,0],ins:['sub','harp','pad'],den:.16},
 castle:{bpm:66,bar:8,root:50,m:'har',pr:[0,5,3,4,0,2,3,4],ins:['organ','lute','pad'],den:.4},
 mountain:{bpm:56,bar:8,root:48,m:'mix',pr:[0,6,3,0,0,6,4,0],ins:['pad','horn','drone'],den:.25},
 swamp:{bpm:50,bar:6,root:46,m:'phr',pr:[0,1,0,3,0,1,5,0],ins:['drone','lute','sub'],den:.22},
 sea:{bpm:72,bar:6,root:50,m:'aeo',pr:[0,6,5,6,0,2,6,0],ins:['harp','pad','horn'],den:.42},
 desert:{bpm:88,bar:8,root:52,m:'dom',pr:[0,1,0,3,0,1,6,0],ins:['lute','drum','drone'],den:.6},
 temple:{bpm:48,bar:8,root:50,m:'aeo',pr:[0,3,5,4,0,3,6,0],ins:['choir','organ','bell'],den:.18},
 battle:{bpm:138,bar:8,root:45,m:'har',pr:[0,0,5,4,0,3,5,4],ins:['war','ost','horn','choir'],den:.4},
 boss:{bpm:148,bar:8,root:43,m:'phr',pr:[0,1,0,5,0,1,4,1],ins:['war','ost','horn','choir','bell'],den:.45},
 boss2:{bpm:164,bar:8,root:45,m:'har',pr:[0,5,3,4,0,1,3,4],ins:['war','ost','choir','horn','organ'],den:.55},
 boss3:{bpm:176,bar:6,root:48,m:'dom',pr:[0,1,0,6,0,1,4,0],ins:['war','ost','horn','choir','cluster'],den:.6},
 horror:{bpm:40,bar:8,root:42,m:'phr',pr:[0,1,0,1,0,5,1,0],ins:['sub','cluster','bell'],den:.1},
 win:{bpm:96,bar:8,root:50,m:'mix',pr:[0,3,4,0,5,3,4,0],ins:['horn','pad','lute','drum'],den:.6},
 home:{bpm:58,bar:6,root:50,m:'aeo',pr:[0,5,6,3,0,5,4,0],ins:['harp','pad','flute'],den:.4}};
const hz=m=>440*2**((m-69)/12);let C,buses,rev,NB;const ks=new Map();
export function init(ac,b){if(C)return;C=ac;buses=b;const n=C.sampleRate*2.6|0,i=C.createBuffer(2,n,C.sampleRate);for(let c=0;c<2;c++){const d=i.getChannelData(c);for(let k=0;k<n;k++)d[k]=(Math.random()*2-1)*Math.pow(1-k/n,2.7)}rev=C.createConvolver();rev.buffer=i;const g=C.createGain();g.gain.value=.55;rev.connect(g).connect(b.music);
 NB=C.createBuffer(1,C.sampleRate*3,C.sampleRate);const d=NB.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=Math.random()*2-1}
// струна по Карплусу и Стронгу
function pluck(m,soft){const k=m+(soft?'h':'l');if(ks.has(k))return ks.get(k);const sr=C.sampleRate,N=sr/hz(m),L=N|0,len=sr*(soft?3.2:2.1)|0,b=C.createBuffer(1,len,sr),d=b.getChannelData(0),r=new Float32Array(L);let p=0;for(let i=0;i<L;i++){const w=Math.random()*2-1;p=soft?p*.72+w*.28:p*.35+w*.65;r[i]=p}
 const f=soft?.9988:.9965;let i=0,pr=0;for(let t=0;t<len;t++){const a=r[i],z=r[(i+1)%L];const v=(a*.5+z*.5)*f;d[t]=a*(soft?1.5:1);r[i]=v;i=(i+1)%L}const e=sr*.05|0;for(let t=0;t<e;t++)d[len-1-t]*=t/e;ks.set(k,b);return b}
const env=(g,t,a,h,r,v)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,t+a+h);g.gain.exponentialRampToValueAtTime(.0001,t+a+h+r)};
const bq=(type,f,q=1)=>{const x=C.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;return x};
function osc(type,f,t,e,det=0){const o=C.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=det;o.start(t);o.stop(e);return o}
const I={
 lute(o,t,m,d,v){const s=C.createBufferSource();s.buffer=pluck(m);const g=C.createGain();g.gain.value=v*.5;s.connect(g).connect(o);s.start(t)},
 harp(o,t,m,d,v){const s=C.createBufferSource();s.buffer=pluck(m,1);const g=C.createGain();g.gain.value=v*.55;s.connect(g).connect(o);s.start(t)},
 flute(o,t,m,d,v){const e=t+d+.25,g=C.createGain();env(g,t,.07,Math.max(.02,d-.1),.22,v*.13);const a=osc('sine',hz(m),t,e),b=osc('triangle',hz(m),t,e,4),l=osc('sine',5.1,t,e),lg=C.createGain();lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(hz(m)*.007,t+Math.min(d,.5));l.connect(lg);lg.connect(a.frequency);lg.connect(b.frequency);const bg=C.createGain();bg.gain.value=.3;a.connect(g);b.connect(bg).connect(g);const n=C.createBufferSource();n.buffer=NB;n.loop=true;const ng=C.createGain();ng.gain.value=.12;n.connect(bq('bandpass',hz(m)*2,3)).connect(ng).connect(g);n.start(t);n.stop(e);g.connect(o)},
 horn(o,t,m,d,v){const e=t+d+.5,g=C.createGain(),f=bq('lowpass',300);env(g,t,.12,d,.4,v*.12);f.frequency.setValueAtTime(260,t);f.frequency.linearRampToValueAtTime(1100,t+.2);f.frequency.linearRampToValueAtTime(600,t+d+.3);for(const x of[-5,6])osc('sawtooth',hz(m),t,e,x).connect(f);f.connect(g).connect(o)},
 pad(o,t,m,d,v){const e=t+d+1.6,g=C.createGain(),f=bq('lowpass',850,.4);env(g,t,1,Math.max(.1,d-.8),1.4,v*.045);for(const x of[-9,0,8])osc('sawtooth',hz(m),t,e,x).connect(f);f.connect(g).connect(o)},
 choir(o,t,m,d,v){const e=t+d+1.6,g=C.createGain();env(g,t,.9,Math.max(.1,d-.7),1.4,v*.11);const s=C.createGain();for(const x of[-11,0,12])osc('sawtooth',hz(m),t,e,x).connect(s);for(const[fr,q,a]of[[430,7,1],[820,9,.55],[2500,11,.14]]){const b=bq('bandpass',fr,q),k=C.createGain();k.gain.value=a;s.connect(b).connect(k).connect(g)}g.connect(o)},
 organ(o,t,m,d,v){const e=t+d+.5,g=C.createGain();env(g,t,.1,d,.4,v*.05);[[1,1],[2,.55],[3,.22],[4,.2],[.5,.5]].forEach(([k,a])=>{const q=C.createGain();q.gain.value=a;osc('sine',hz(m)*k,t,e,k*2).connect(q).connect(g)});g.connect(o)},
 bell(o,t,m,d,v){[[1,1,4],[2.76,.5,2.6],[5.4,.22,1.4],[.5,.6,5]].forEach(([k,a,r])=>{const g=C.createGain();env(g,t,.005,.01,r,v*.1*a);osc('sine',hz(m)*k,t,t+r+.1).connect(g).connect(o)})},
 sub(o,t,m,d,v){const e=t+d+2,g=C.createGain();env(g,t,1.6,Math.max(.1,d-1),1.8,v*.17);osc('sine',hz(m-12),t,e).connect(g);const q=C.createGain();q.gain.value=.12;osc('sawtooth',hz(m-12),t,e,7).connect(bq('lowpass',190)).connect(q).connect(g);g.connect(o)},
 drone(o,t,m,d,v){const e=t+d+.8,g=C.createGain(),f=bq('lowpass',520,.6);env(g,t,.5,Math.max(.1,d-.4),.7,v*.035);osc('sawtooth',hz(m-12),t,e,-4).connect(f);osc('sawtooth',hz(m-5),t,e,3).connect(f);f.connect(g).connect(o)},
 cluster(o,t,m,d,v){const e=t+d+2,g=C.createGain(),f=bq('lowpass',900,.5);env(g,t,d*.7,.1,2,v*.028);for(const x of[24,25,30])osc('sawtooth',hz(m+x),t,e,Math.random()*20-10).connect(f);f.connect(g).connect(o)},
 drum(o,t,v,lo){const g=C.createGain();env(g,t,.004,.01,lo?.32:.13,v*(lo?.4:.18));const s=C.createOscillator();s.frequency.setValueAtTime(lo?135:240,t);s.frequency.exponentialRampToValueAtTime(lo?58:150,t+.15);s.connect(g);s.start(t);s.stop(t+.5);I.hiss(o,t,v*.1,lo?700:2200,.06);g.connect(o)},
 hiss(o,t,v,f,r){const s=C.createBufferSource(),g=C.createGain();s.buffer=NB;env(g,t,.003,.004,r,v);s.connect(bq('bandpass',f,.9)).connect(g).connect(o);s.start(t,Math.random()*2);s.stop(t+r+.1)}};
// у каждого места свой вариант темы: тональность, темп, ход аккордов, инструменты
const PR=[[0,5,3,4,0,3,6,0],[0,3,0,6,5,3,4,0],[0,6,5,6,0,2,3,4],[0,2,5,3,0,6,4,0],[0,4,5,3,0,4,6,0]];const SW={lute:['harp','lute'],harp:['lute','harp'],flute:['horn','flute','flute'],horn:['flute','horn','horn'],pad:['organ','pad','choir'],organ:['pad','organ'],drone:['sub','drone'],tamb:['drum','tamb']};
const hs=s=>[...String(s||'')].reduce((a,c)=>(a*33+c.charCodeAt(0))>>>0,5);
function vary(t,k,seed){let x=hs(seed+k)||1;const r=n=>{x=(x*1103515245+12345)&0x7fffffff;return(x>>8)%n};const o={...t,ins:[...t.ins]};o.root=t.root+r(7)-3;o.bpm=t.bpm*(.92+r(17)/100);if(r(3))o.pr=PR[r(PR.length)].map((c,i)=>i===0?0:c);if(!/^b(attle|oss)/.test(k)&&k!=='horror'&&k!=='win'){o.ins=o.ins.map(i=>SW[i]&&r(2)?SW[i][r(SW[i].length)]:i);if(r(3)===0&&!o.ins.includes('bell'))o.ins.push('bell');if(t.bar===8&&r(4)===0)o.bar=6;o.den=Math.max(.1,t.den*(.8+r(5)/10))}o.ins=[...new Set(o.ins)];return o}
class Player{constructor(k,seed){this.k=k;this.war=/^b(attle|oss)/.test(k);this.seed=seed||k;this.vn=0;this.t=vary(TH[k],k,this.seed);this.g=C.createGain();this.g.gain.setValueAtTime(.0001,C.currentTime);this.g.gain.linearRampToValueAtTime(1,C.currentTime+3);const w=C.createGain();w.gain.value=.5;this.g.connect(buses.music);this.g.connect(w).connect(rev);this.st=0;this.at=C.currentTime+.15;this.mo=[this.motif(),this.motif(),this.motif()];this.iv=setInterval(()=>this.run(),180);this.run()}
 motif(){const o=[],n=this.t.bar*2;let p=[4,7,2][Math.random()*3|0];for(let i=0;i<n;){const L=[1,1,2,2,3,4][Math.random()*6|0];const l=Math.min(L,n-i);if(i===0||Math.random()<this.t.den+.18)o.push([i,p,l]);p+=[-2,-1,-1,1,1,2][Math.random()*6|0];if(p>11)p-=3;if(p<0)p+=3;i+=l}return o}
 n(d,oc=0){const s=M[this.t.m];const o=Math.floor(d/7);return this.t.root+s[((d%7)+7)%7]+12*(o+oc)}
 run(){const T=this.t,e=30/T.bpm;while(this.at<C.currentTime+.7){this.step(this.at,this.st,e);this.st++;this.at+=e}}
 step(t,s,e){const T=this.t,B=T.bar,i=s%B,b=(s/B)|0,ch=T.pr[b%T.pr.length],G=this.g,has=k=>T.ins.includes(k),L=B*e;
  if(b%32===0&&i===0&&b){this.vn++;const bar=T.bar;this.t={...vary(TH[this.k],this.k,this.seed+this.vn),bar,bpm:T.bpm};this.mo=[this.mo[2],this.motif(),this.motif()]}
  if(i===0){for(const k of['pad','choir','organ'])if(has(k)&&(k!=='choir'||b%2===0||this.war))for(const x of[0,2,4])I[k](G,t,this.n(ch+x,k==='choir'?0:k==='organ'?0:0),L*(k==='choir'&&!this.war?1.9:1),k==='choir'&&this.war?.5:.9);
   if(has('drone'))I.drone(G,t,T.root,L,1);if(has('sub')&&b%2===0)I.sub(G,t,this.n(ch),L*2,.9);if(has('cluster')&&b%3===1)I.cluster(G,t,T.root,L*1.6,1);if(has('bell')&&b%4===(this.k==='horror'?2:0))I.bell(G,t+Math.random()*e*2,this.n(ch+4,1),0,.8)}
  // аккомпанемент
  if(has('harp')){const p=[0,2,4,7,4,2,4,2];if(Math.random()<.35+T.den)I.harp(G,t+Math.random()*.012,this.n(ch+p[i%8]),0,i?.42:.7)}
  if(has('lute')&&(this.k!=='swamp'||i%3===0)){if(i===0)I.lute(G,t,this.n(ch,-1),0,.8);else if(Math.random()<T.den)I.lute(G,t+Math.random()*.01,this.n(ch+[2,4,7,4][(i+b)%4]),0,.4+(i%(B===6?3:4)===0?.2:0))}
  // мелодия: форма AABA с паузами
  const lead=['flute','horn'].find(has);const sec=((b/8)|0)%4;const f=((b/2)|0)%4;if(lead&&(sec!==3||this.k==='win')&&(!this.war||b%8>3)){const m=this.mo[sec===2?2:f===2?1:0];for(const[p,d,l]of m)if(p===s%(B*2)){const last=f===3&&p>=B;I[lead](G,t,this.n(last?ch+(d%2?2:0)+(lead==='flute'?7:0):d+(ch%2?1:0),lead==='flute'?(T.root>54?0:1)-(last?0:0):0),l*e*.92,lead==='flute'?.9:.8)}}
  if(has('drum')){const k=B===6?[1,0,.35,.6,0,.4]:[1,0,.4,0,.6,.3,.4,0];if(k[i])I.drum(G,t,k[i]*.8,i===0||i===3&&B===6)}
  if(has('tamb')&&i%2===0)I.hiss(G,t,i%4===2?.07:.035,7200,.07);
  if(has('war')){const k=[1,0,.5,.7,1,.4,.7,.5];if(k[i])I.drum(G,t,k[i]*1.15,i%4===0||i===3);if(b%8===7&&i>4)I.drum(G,t+e/2,.8,1)}
  if(has('ost')){I.pluckBass?.();I.horn(G,t,this.n(ch+[0,0,4,0,2,0,4,3][i],0),e*.5,i%4===0?.55:.33)}}
 stop(){clearInterval(this.iv);const t=C.currentTime;this.g.gain.cancelScheduledValues(t);this.g.gain.setTargetAtTime(.0001,t,.9);setTimeout(()=>this.g.disconnect(),7000)}}
let cur=null;export function play(k,seed){if(!C||cur?.k===k&&(cur?.seed===(seed||k)||k==='battle'))return;if(!k&&!cur)return;cur?.stop();cur=k&&TH[k]?new Player(k,seed):null}export const now=()=>cur?.k;
// ---------- звуки места ----------
function loop(o,type,f,q,v,lfo){const s=C.createBufferSource();s.buffer=NB;s.loop=true;s.playbackRate.value=.8+Math.random()*.3;const b=bq(type,f,q),g=C.createGain();g.gain.value=v;s.connect(b).connect(g).connect(o);s.start(0,Math.random()*2);const x=[s];if(lfo){const l=C.createOscillator(),lg=C.createGain();l.frequency.value=lfo[0];lg.gain.value=v*lfo[1];l.connect(lg).connect(g.gain);l.start();x.push(l);if(lfo[2]){const h=C.createGain();h.gain.value=lfo[2];l.connect(h).connect(b.frequency)}}return()=>x.forEach(y=>y.stop())}
function rnd(o,a,b,fn){let live=1,h;const go=()=>{if(!live)return;try{fn(o,C.currentTime+.05)}catch{}h=setTimeout(go,(a+Math.random()*(b-a))*1000)};h=setTimeout(go,Math.random()*a*1000+100);return()=>{live=0;clearTimeout(h)}}
const chirp=(o,t,f,n,gap,v,d=.03)=>{for(let i=0;i<n;i++){const g=C.createGain();env(g,t+i*gap,.005,d*.4,d,v);osc('sine',f+Math.random()*60,t+i*gap,t+i*gap+d*3).connect(g).connect(o)}};
const sweep=(o,t,f0,f1,d,v,type='sine')=>{const g=C.createGain();env(g,t,d*.25,d*.3,d*.45,v);const s=C.createOscillator();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(f1,t+d);s.connect(g).connect(o);s.start(t);s.stop(t+d+.2)};
const metal=(o,t,f,v)=>{for(const[k,a]of[[1,1],[2.41,.6],[3.87,.35],[5.2,.2]]){const g=C.createGain();env(g,t,.002,.004,.22+Math.random()*.25,v*a);osc('sine',f*k,t,t+.7).connect(g).connect(o)}I.hiss(o,t,v*1.5,f*2,.03)};
const murmur=(o,t,v)=>{const n=2+Math.random()*5|0,f=95+Math.random()*130;let x=t;for(let i=0;i<n;i++){const d=.09+Math.random()*.13,g=C.createGain();env(g,x,.025,d*.5,.06,v*(.6+Math.random()*.5));const s=osc('sawtooth',f*(1+Math.random()*.16),x,x+d+.2);const b=bq('bandpass',420+Math.random()*700,4);s.connect(b).connect(g);const k=bq('lowpass',1300);g.connect(k).connect(o);x+=d+.03}};
export const SND={
 rain:o=>[loop(o,'highpass',1900,.3,.1,[.11,.25]),loop(o,'bandpass',520,.5,.09)],
 storm:o=>[...SND.rain(o),loop(o,'bandpass',330,.8,.16,[.09,.6,140]),rnd(o,9,24,(o,t)=>{I.hiss(o,t,.5,180,2.6);I.hiss(o,t+.25,.35,90,3)})],
 wind:o=>[loop(o,'bandpass',380,1.6,.17,[.08,.7,190]),loop(o,'bandpass',820,4,.035,[.13,.9,260])],
 crickets:o=>[rnd(o,.7,1.6,(o,t)=>chirp(o,t,4300,4+Math.random()*3|0,.062,.028)),rnd(o,1.1,2.6,(o,t)=>chirp(o,t,3750,3,.075,.018)),loop(o,'bandpass',5200,9,.012)],
 birds:o=>[rnd(o,1.4,4.5,(o,t)=>{const f=2200+Math.random()*1900;for(let i=0;i<2+Math.random()*4;i++)sweep(o,t+i*.15,f,f*(.75+Math.random()*.6),.1,.035)})],
 owl:o=>[rnd(o,9,20,(o,t)=>{sweep(o,t,390,360,.32,.07);sweep(o,t+.55,395,340,.75,.08)})],
 fire:o=>[loop(o,'lowpass',240,.4,.13,[.6,.3]),rnd(o,.08,.5,(o,t)=>I.hiss(o,t,.05+Math.random()*.16,1500+Math.random()*3500,.018))],
 crowd:o=>[loop(o,'bandpass',480,.7,.045,[.2,.4]),rnd(o,.14,.5,(o,t)=>murmur(o,t,.06)),rnd(o,.3,.9,(o,t)=>murmur(o,t,.04)),rnd(o,4,11,(o,t)=>metal(o,t,1500+Math.random()*900,.022))],
 kitchen:o=>[loop(o,'highpass',3600,.4,.022,[.4,.5]),rnd(o,.5,2.2,(o,t)=>metal(o,t,700+Math.random()*1500,.05)),rnd(o,1.6,5,(o,t)=>{for(let i=0;i<5;i++)I.hiss(o,t+i*.16,.22,900,.035)})],
 forge:o=>[...SND.fire(o),rnd(o,1.6,3.4,(o,t)=>{for(let i=0;i<3;i++)metal(o,t+i*.48,1080,.1)})],
 stream:o=>[loop(o,'bandpass',1100,.8,.06,[.7,.3,200]),rnd(o,.06,.26,(o,t)=>sweep(o,t,500+Math.random()*700,900+Math.random()*900,.05,.022))],
 sea:o=>[loop(o,'lowpass',640,.3,.24,[.1,.8,260]),loop(o,'highpass',2600,.3,.03,[.1,.9])],
 ship:o=>[...SND.sea(o),rnd(o,3,8,(o,t)=>sweep(o,t,120,85+Math.random()*50,.9,.05,'sawtooth'))],
 drips:o=>[loop(o,'lowpass',150,.4,.11),rnd(o,.8,3.4,(o,t)=>{const f=900+Math.random()*900;sweep(o,t,f,f*1.7,.06,.07);sweep(o,t+.19,f,f*1.7,.05,.025);sweep(o,t+.38,f,f*1.7,.05,.012)})],
 bells:o=>[rnd(o,11,22,(o,t)=>{for(let i=0;i<2;i++)I.bell(o,t+i*2.1,57,0,.6)})],
 hooves:o=>[rnd(o,6,14,(o,t)=>{for(let i=0;i<10;i++)I.hiss(o,t+i*.19+(i%2)*.05,.2*Math.sin((i+1)/11*3.1),1150,.03)}),loop(o,'bandpass',420,.7,.022)],
 frogs:o=>[rnd(o,.6,2.2,(o,t)=>{const f=170+Math.random()*90;for(let i=0;i<3;i++)sweep(o,t+i*.17,f,f*1.25,.12,.045,'sawtooth')}),loop(o,'bandpass',5000,9,.009)],
 wolves:o=>[rnd(o,12,26,(o,t)=>{sweep(o,t,300,590,1.1,.05);sweep(o,t+1.05,590,420,1.7,.055)})],
 whispers:o=>[rnd(o,1.6,4.6,(o,t)=>{for(let i=0;i<7;i++)I.hiss(o,t+i*.13,.05+Math.random()*.06,1700+Math.random()*2600,.085)}),loop(o,'lowpass',110,.5,.15,[.07,.6])],
 heartbeat:o=>[rnd(o,1.05,1.1,(o,t)=>{sweep(o,t,72,40,.14,.42);sweep(o,t+.27,64,38,.13,.27)})],
 chains:o=>[rnd(o,5,13,(o,t)=>{for(let i=0;i<6;i++)metal(o,t+i*.09+Math.random()*.04,1900+Math.random()*1500,.022)}),loop(o,'lowpass',130,.4,.12)]};
export const defaults=s=>({tavern:['crowd','fire'],forest:s.night?['crickets','owl']:['birds','wind'],crypt:['drips','whispers'],cave:['drips'],castle:s.night?['fire','wind']:['fire'],city:s.night?['crickets','hooves']:['crowd','hooves'],mountain:['wind'],swamp:['frogs','crickets'],sea:['sea'],desert:['wind'],temple:['bells','wind'],road:s.night?['crickets','wind']:['birds','wind']}[s.art]||['wind']);
const LOUD={crickets:4.5,crowd:4,kitchen:2.6,fire:2,birds:3,owl:2.4,stream:2,drips:2,bells:2,hooves:2.6,frogs:3,wolves:2.6,whispers:2.2,chains:2.4,forge:1.6};let amb=null;export function ambience(key,list){if(!C||amb?.key===key)return;if(amb){const a=amb;a.g.gain.cancelScheduledValues(C.currentTime);a.g.gain.setTargetAtTime(.0001,C.currentTime,.7);setTimeout(()=>{a.off.forEach(f=>{try{f()}catch{}});a.g.disconnect()},4500)}amb=null;if(!key)return;
 const g=C.createGain(),t=C.currentTime;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(1,t+1.6);g.gain.setValueAtTime(1,t+9);g.gain.linearRampToValueAtTime(.36,t+17);g.connect(buses.amb);amb={key,g,off:list.filter(k=>SND[k]).slice(0,3).flatMap(k=>{const v=C.createGain();v.gain.value=LOUD[k]||1;v.connect(g);return SND[k](v)})}}
