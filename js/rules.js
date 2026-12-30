import {ABS,RACES,BACKS,CLASSES,FEATS,ITEMS,SPELLS,SKILLS,XPL,PROF_ARMOR,HNAMES} from './data.js';
export const rnd=n=>{const b=new Uint32Array(1);const m=Math.floor(4294967296/n)*n;do crypto.getRandomValues(b);while(b[0]>=m);return b[0]%n+1};
export const pick=a=>a[rnd(a.length)-1];
export const uid=()=>Array.from({length:8},()=>'abcdefghijkmnpqrstuvwxyz23456789'[rnd(32)-1]).join('');
export function roll(f,crit=0,extra=0){ // '2d6+3'
  const m=/^(\d+)d(\d+)([+-]\d+)?$/.exec(f);if(!m)return{t:+f||0,r:[],b:+f||0,f};
  const n=m[1]*(crit?2:1)+(crit?extra:0),r=[];for(let i=0;i<n;i++)r.push(rnd(+m[2]));const b=+(m[3]||0);
  return{t:Math.max(0,r.reduce((x,y)=>x+y,0)+b),r,b,f};}
export const mod=v=>Math.floor((v-10)/2);
export const pb=l=>l<5?2:3;
export const hm=(h,a)=>mod(h.ab[a]);
export const has=(h,f)=>(FEATS[h.cls]||[]).some(x=>x[1]===f&&x[0]<=h.lvl);
export const feats=h=>(FEATS[h.cls]||[]).filter(x=>x[0]<=h.lvl);
export const castMod=h=>CLASSES[h.cls].cast?hm(h,CLASSES[h.cls].cast):0;
export const spellDC=h=>8+pb(h.lvl)+castMod(h);
export function maxHp(h){const c=CLASSES[h.cls],k=hm(h,'con'),r=RACES[h.race];return Math.max(h.lvl,c.hd+k+(h.lvl-1)*(c.hd/2+1+k)+(r.hpl||0)*h.lvl+(h.cls==='sorcerer'?h.lvl:0))+(h.aid||0)}
export function armorClass(h){const d=hm(h,'dex'),e=h.eq||{};let ac;
  if(e.a){const i=ITEMS[e.a];ac=i.ac+Math.min(d,i.mx)}else{ac=10+d;if(h.cls==='barbarian')ac=10+d+hm(h,'con');if(h.cls==='monk'&&!e.s)ac=10+d+hm(h,'wis');if(h.cls==='sorcerer'||h.mageArmor)ac=Math.max(ac,13+d)}
  if(e.s&&!(ITEMS[e.w]?.p||'').includes('h'))ac+=ITEMS[e.s].ac;if(e.r)ac+=ITEMS[e.r].ac;return ac}
export const canWear=(h,i)=>{const p=PROF_ARMOR[h.cls];if(p==='*')return true;return p.includes(i.replace(/1$/,''))};
export function skillMod(h,s){const a=SKILLS[s]?SKILLS[s][1]:s;let m=hm(h,a);if(SKILLS[s]){if((h.exp||[]).includes(s))m+=pb(h.lvl)*2;else if(h.sk.includes(s))m+=pb(h.lvl);else if(has(h,'jack'))m+=1}else if(has(h,'jack'))m+=1;return m}
export function saveMod(h,a){return hm(h,a)+(CLASSES[h.cls].sv.includes(a)?pb(h.lvl):0)+(h.eq?.r?1:0)}
export function maxSlots(h){const c=CLASSES[h.cls];if(c.pact){const[n,l]=c.pact[h.lvl-1];const r=[0,0,0];r[l-1]=n;return r}const s=(c.slots||[])[h.lvl-1]||[];return[s[0]||0,s[1]||0,s[2]||0]}
export const maxSpellLvl=h=>{const s=maxSlots(h);return s[2]?3:s[1]?2:s[0]?1:0};
export const canCount=h=>(CLASSES[h.cls].can||[])[h.lvl-1]||0;
export const spellCount=h=>{const c=CLASSES[h.cls];if(!c.cast||!maxSpellLvl(h))return 0;return c.known?c.known[h.lvl-1]:Math.max(1,castMod(h)+(c.half?Math.floor(h.lvl/2):h.lvl))};
export const classSpells=(h,l)=>Object.keys(SPELLS).filter(k=>SPELLS[k].cl.includes(h.cls)&&(l===0?SPELLS[k].l===0:SPELLS[k].l>0&&SPELLS[k].l<=maxSpellLvl(h)));
export const spellsOf=h=>{const al=(CLASSES[h.cls].always||[]).filter(k=>SPELLS[k].l<=maxSpellLvl(h));return[...new Set([...(h.can||[]),...al,...(h.sp||[])])]};
// ресурсы, которые тратятся
export function resMax(h){const r={},L=h.lvl;const s=(k,n)=>{if(n>0)r[k]=n};
  if(h.cls==='barbarian')s('rage',L<3?2:3);if(h.cls==='bard')s('inspire',Math.max(1,hm(h,'cha')));if(has(h,'turn'))s('channel',1);if(has(h,'sacredw'))s('channel',1);
  if(has(h,'wild'))s('wild',2);if(has(h,'wind'))s('wind',1);if(has(h,'surge'))s('surge',1);if(has(h,'flurry'))s('ki',L);if(h.cls==='paladin')s('lay',5*L);if(has(h,'quick'))s('sorc',L);
  if(RACES[h.race].breath)s('breath',1);if(RACES[h.race].relent)s('relent',1);return r}
export const RESN={rage:'Ярость',inspire:'Вдохновение',channel:'Божественный канал',wild:'Дикий облик',wind:'Второе дыхание',surge:'Всплеск',ki:'Ци',lay:'Наложение рук',sorc:'Очки чародейства',breath:'Дыхание',relent:'Стойкость'};
const shortRes=['channel','wild','wind','surge','ki','breath'];
export function longRest(h){h.aid=0;h.mageArmor=0;h.hp=maxHp(h);h.tmp=0;h.slots=maxSlots(h);h.res=resMax(h);h.hd=Math.min(h.lvl,(h.hd??h.lvl)+Math.max(1,Math.floor(h.lvl/2)));h.arc=0;h.ds=null;h.form=null;h.conds=[]}
export function shortRest(h,song){let heal=0;const mx=maxHp(h);while(h.hd>0&&h.hp<mx-2){h.hd--;const x=Math.max(1,rnd(CLASSES[h.cls].hd)+hm(h,'con'));heal+=x;h.hp=Math.min(mx,h.hp+x)}
  if(heal&&song){const x=rnd(6);heal+=x;h.hp=Math.min(mx,h.hp+x)}const m=resMax(h);for(const k of shortRes)if(m[k])h.res[k]=m[k];if(h.cls==='bard'&&h.lvl>=5)h.res.inspire=m.inspire;
  if(h.cls==='warlock')h.slots=maxSlots(h);if((h.cls==='wizard'||has(h,'recover'))&&!h.arc){let p=Math.ceil(h.lvl/2);const s=maxSlots(h);for(let l=2;l>=0;l--)while(p>=l+1&&h.slots[l]<s[l]){h.slots[l]++;p-=l+1;h.arc=1}}
  h.form=null;return heal}
export const ARR=[15,14,13,12,10,8];
export function build(o){ // o: имя, раса, класс, предыстория, base, sk, exp, can, sp, lore, look
  const c=CLASSES[o.cls],r=RACES[o.race];const base=o.base||Object.fromEntries(c.arr.map((a,i)=>[a,ARR[i]]));const ab={};for(const a of ABS)ab[a]=base[a]+(r.b[a]||0);
  const h={id:o.id||uid(),name:o.name||pick(HNAMES),race:o.race,cls:o.cls,back:o.back||'soldier',lvl:1,xp:0,ab,lore:o.lore||'',look:o.look||{seed:rnd(9999)},gold:10,ai:false,ds:null,conds:[],kills:0};
  h.sk=[...new Set([...BACKS[h.back][1],...(r.sk||[]),...(o.sk||[])])];
  if(!o.sk){let left=c.sk[0];for(const s of c.sk[1])if(left&&!h.sk.includes(s)){h.sk.push(s);left--}}
  h.exp=o.cls==='rogue'?(o.exp||h.sk.slice(0,2)):[];
  h.inv=[...c.eq,'potion',o.cls==='rogue'?'thieves':'torch'];h.eq={w:c.eq[0],w2:c.eq.slice(1).find(i=>ITEMS[i].k==='w')||null,a:c.eq.find(i=>ITEMS[i].k==='a')||null,s:c.eq.find(i=>ITEMS[i].k==='s')||null,r:null};
  h.can=o.can||defCans(h);h.sp=o.sp||defSpells(h);h.hd=1;longRest(h);return h}
const PREF=['cure','healword','bless','missile','sleep','thunderwave','shieldsp','guidingbolt','magearmor','mark','burning','entangle','faeriefire','rebuke','inflict','charm','detect','laughter','heroism','favor','shieldfaith','scorching','spiritweapon','holdperson','misty','shatter','web','moonbeam','fireball','guardians','lbolt','calllight','haste','masshealword','hypnotic','vampiric','revivify'];
const ord=a=>[...a].sort((x,y)=>(PREF.indexOf(x)+1||99)-(PREF.indexOf(y)+1||99));
export const defCans=h=>classSpells(h,0).sort((a,b)=>(SPELLS[a].t==='util')-(SPELLS[b].t==='util')).slice(0,canCount(h));
export const defSpells=h=>{const al=CLASSES[h.cls].always||[];return ord(classSpells(h,1).filter(k=>!al.includes(k))).slice(0,spellCount(h))};
export const canLevel=(h,mode)=>h.lvl<5&&(mode==='xp'?h.xp>=XPL[h.lvl]:h.pend);
export function levelUp(h,ch={}){const o=maxHp(h);h.lvl++;h.pend=Math.max(0,(h.pend||0)-1);if(h.xp<XPL[h.lvl-1])h.xp=XPL[h.lvl-1];
  if(h.lvl===4){const a=ch.asi?.length?ch.asi:[CLASSES[h.cls].arr[0],CLASSES[h.cls].arr[0]];for(const k of a.slice(0,2))h.ab[k]=Math.min(20,h.ab[k]+1)}
  if(h.lvl===3&&h.cls==='bard'&&!h.exp.length)h.exp=h.sk.slice(0,2);
  const s=maxSlots(h),os=h.slots||[0,0,0];if(CLASSES[h.cls].pact)h.slots=s;else h.slots=s.map((x,i)=>Math.max(os[i]||0,x));h.res={...h.res,...Object.fromEntries(Object.entries(resMax(h)).map(([k,v])=>[k,Math.max(h.res[k]||0,v)]))};h.hd++;
  const fill=(cur,all,n)=>{cur=(cur||[]).filter(k=>all.includes(k));for(const k of ord(all))if(cur.length<n&&!cur.includes(k))cur.push(k);return cur.slice(0,n)};
  const al=CLASSES[h.cls].always||[];h.can=fill(ch.can||h.can,classSpells(h,0),canCount(h));
  // новые заклинания: сначала самые старшие
  const top=ord(classSpells(h,1).filter(k=>!al.includes(k)&&SPELLS[k].l===maxSpellLvl(h)));let cur=ch.sp||h.sp||[];if(!ch.sp)for(const k of top)if(cur.length<spellCount(h)&&!cur.includes(k))cur=[...cur,k];
  h.sp=fill(cur,classSpells(h,1).filter(k=>!al.includes(k)),spellCount(h));h.hp=Math.min(maxHp(h),h.hp+maxHp(h)-o);return h}
export function weaponStats(h,id){const w=ITEMS[id]||{n:'Кулак',d:h.cls==='monk'?(h.lvl<5?'1d4':'1d6'):'1',t:'bludgeoning',p:h.cls==='monk'?'f':''};const r=w.p.includes('r')&&!w.p.includes('t');const s=hm(h,'str'),d=hm(h,'dex');
  const monk=h.cls==='monk'&&['shortsword','dagger','dagger1','quarterstaff','staff1',null,undefined].includes(id);
  const ab=r&&!w.p.includes('f')?d:(w.p.includes('f')||monk)?Math.max(s,d):s;const useStr=ab===s&&!r;const m=w.m||0;
  let hit=ab+pb(h.lvl)+m,dmg=ab+m;if(r&&has(h,'archery'))hit+=2;if(!r&&has(h,'style')&&!w.p.includes('h'))dmg+=2;
  return{id,n:w.n,d:w.d,t:w.t,r,thr:w.p.includes('t'),hit,dmg,useStr,x:w.x,fin:w.p.includes('f')||r,h:w.p.includes('h')}}
