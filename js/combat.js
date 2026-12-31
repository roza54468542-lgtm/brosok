import {MON,SPELLS,ITEMS,CLASSES,RACES,FEATS,CONDS,XPT,SKILLS,DTYPES,ABIL} from './data.js';
import * as R from './rules.js';
let noNext=0; // автопилот сам управляет очередью
const {rnd,roll,pb,hm,has,mod}=R;
const AB=['str','dex','con','int','wis','cha'];
const INC=['paralyzed','asleep','laughing','stunned','turned'];
export const C=(u,k)=>u.conds.some(c=>c.k===k);
export const incap=u=>INC.some(k=>C(u,k));
export const hero=(g,u)=>g.heroes[u.id];
export const alive=(g,u)=>u.kind==='foe'?u.hp>0:!!(hero(g,u)&&!hero(g,u).dead&&!hero(g,u).gone);
export const up=(g,u)=>u.kind==='foe'?u.hp>0:alive(g,u)&&hero(g,u).hp>0;
export const foes=g=>Object.values(g.combat.units).filter(u=>u.kind==='foe'&&u.hp>0);
export const allies=g=>Object.values(g.combat.units).filter(u=>u.kind==='hero'&&alive(g,u));
export function ac(g,u){let v=u.kind==='foe'?u.ac:(hero(g,u).form?13:R.armorClass(hero(g,u)));if(C(u,'shielded'))v+=2;if(C(u,'hasted'))v+=2;if(C(u,'mageshield'))v+=5;return v}
const say=(g,text,k='sys')=>g.say({k,text});
const rm=(u,...ks)=>u.conds=u.conds.filter(c=>!ks.includes(c.k));
function add(u,k,o={}){rm(u,k);u.conds.push({k,...o})}
// ---------- сбор боя ----------
export function balance(heroes,want,diff){ // подгоняет состав под уровень группы
  const L=heroes.length||1,di={easy:0,medium:1,hard:2}[diff]??1;const bud=heroes.reduce((s,h)=>s+XPT[h.lvl-1][di],0)*({easy:.75,medium:.72,hard:.95}[diff]||.72)*([.6,.8,1,1.1][L-1]||1.2);
  const mult=n=>{const t=[1,1.5,2,2,2,2,2.5,2.5,2.5,2.5,3][Math.min(n,11)-1];return L<3?t*1.25:t};
  const cost=a=>a.reduce((s,x)=>s+MON[x.base].xp,0)*mult(a.length);
  let list=[];for(const w of want){let base=MON[w.base]?w.base:'bandit';for(let i=0;i<Math.min(8,Math.max(1,w.count||1));i++)list.push({...w,base})}
  if(!list.length)list=[{base:'bandit'}];
  const order=Object.keys(MON).sort((a,b)=>MON[a].xp-MON[b].xp);
  // слишком сильно: сначала убираем лишних, потом берём цифры послабее, сохраняя облик
  let gd=0;while(cost(list)>bud*1.08&&gd++<200){const weak=list.reduce((m,x,i)=>MON[x.base].xp<=MON[list[m].base].xp?i:m,0),top=list.reduce((m,x,i)=>MON[x.base].xp>MON[list[m].base].xp?i:m,0);
    if(list.length>Math.max(2,L)){list.splice(weak,1);continue}const x=list[top],lower=order.filter(o=>MON[o].xp<MON[x.base].xp);
    if(lower.length){const mx=MON[lower[lower.length-1]].xp;list[top]={...x,skin:x.skin||MON[x.base].n,ab:x.ab||x.base,base:R.pick(lower.filter(o=>MON[o].xp===mx&&o!=='fanatic'))||lower[lower.length-1]}}else if(list.length>1)list.splice(weak,1);else break}
  // слишком слабо: добавляем
  let guard=0;while(guard++<8&&list.length<Math.max(3,L+2)){const x=list[list.length-1];const t=[...list,{...x,boss:0}];if(cost(t)<=bud*1.1)list=t;else break}
  return list}
// босс: самый сильный враг, посильный группе в одиночку; здоровье делится на фазы
export const TAC=['rage','guard','summon','magic','drain'];
function bossBase(hs,want,diff){const di={easy:0,medium:1,hard:2}[diff]??1,bud=hs.reduce((s,h)=>s+XPT[h.lvl-1][di],0)*(hs.length<3?.62:.8);const ok=Object.keys(MON).filter(k=>MON[k].xp<=bud&&!MON[k].at.every(a=>a.rec||a.lim));const mx=Math.max(...ok.map(k=>MON[k].xp));if(MON[want]&&MON[want].xp===mx)return want;return R.pick(ok.filter(k=>MON[k].xp===mx))||'bandit'}
function phase(g,u){const p=u.ph[++u.phi],c=g.combat;u.hp=u.max=u.phHp;u.conds=[];u.noregen=0;if(p.img)u.img=p.img;u.weak=DTYPES[p.weak]?p.weak:null;u.hitB=0;u.dmgB=0;u.ac=u.ac0;u.leech=0;u.boom=0;
  if(p.tactic==='rage'){u.hitB=1;u.dmgB=2}else if(p.tactic==='guard')u.ac=u.ac0+2;else if(p.tactic==='drain')u.leech=1;else if(p.tactic==='magic')u.boom=1;
  g.emit({t:'phase',who:u.id,n:u.phi,title:p.title,img:p.img||null,max:u.max,sub:u.weak?`Слабое место: ${DTYPES[u.weak]}`:''});if(p.speech)g.say({k:'npc',who:u.name,voice:u.voice||'monster',foe:u.base,text:p.speech,bt:1});
  if(p.tactic==='summon'){const n=Math.min(2,Math.max(1,allies(g).length-1)),b=R.pick(Object.keys(MON).filter(k=>MON[k].cr<=.125))||'rat';for(let i=0;i<n;i++){const id='s'+u.phi+i,m=MON[b];c.units[id]={id,kind:'foe',base:b,ab:b,name:`Подручный ${i+1}`,look:'',img:null,hp:m.hp,max:m.hp,ac:m.ac,conds:[],zone:'near',react:1,use:{},ini:u.ini-1,dex:1,seed:rnd(9999)};c.order.splice(c.order.indexOf(u.id)+1+i,0,id);if(c.order.indexOf(id)<=c.idx)c.idx++}say(g,`${u.name} зовёт подручных.`)}}
export function start(g,want,o={}){const hs=Object.values(g.heroes).filter(h=>!h.dead&&!h.gone&&(!o.only||o.only.includes(h.id)));const df=o.diff||g.cfg.diff;const bb=o.boss&&bossBase(hs,o.boss.base,df);if(bb){const di={easy:0,medium:1,hard:2}[df]??1;o.boss.room=(hs.reduce((s,h)=>s+XPT[h.lvl-1][di],0)*(hs.length<3?.62:.8)/MON[bb].xp)**.8*(hs.length>3?1.25:1)}const list=o.boss?[{base:bb,ab:MON[o.boss.base]?o.boss.base:undefined,name:o.boss.name,look:o.boss.look,boss:1}]:o.exact?want:balance(hs,want,df);
  const U={},cnt={};for(const h of hs){h.conds=[];U[h.id]={id:h.id,kind:'hero',conds:h.invisible?[{k:'invisible'}]:[],zone:R.weaponStats(h,h.eq.w).r||['wizard','sorcerer','warlock','bard','druid'].includes(h.cls)?'far':'near',react:1,ini:null}}
  const tot={};for(const x of list)tot[x.name||x.skin||MON[x.base].n]=(tot[x.name||x.skin||MON[x.base].n]||0)+1;
  list.forEach((x,i)=>{const m=MON[x.base],nm=x.name||x.skin||m.n;cnt[nm]=(cnt[nm]||0)+1;const id='f'+i;U[id]={id,kind:'foe',base:x.base,ab:x.ab||x.base,name:tot[nm]>1?`${nm} ${cnt[nm]}`:nm,look:x.look||'',img:x.img||null,hp:m.hp,max:m.hp,ac:m.ac,conds:[],zone:m.at[0].r?'far':'near',react:1,use:{},ini:null,seed:rnd(9999)};if(x.boss){const u=U[id],ph=o.boss.phases;u.boss=1;u.ph=ph;u.phi=0;u.ac0=u.ac;u.voice=o.boss.voice;u.phHp=Math.max(9,Math.round(m.hp*(ph.length>2?.62:.8)*Math.min(2.4,Math.max(1,o.boss.room||1))));u.hp=u.max=u.phHp;u.img=ph[0].img||null;u.weak=DTYPES[ph[0].weak]?ph[0].weak:null}});
  g.combat={round:0,idx:-1,order:[],units:U,phase:'init',title:o.title||'Бой',xp:list.reduce((s,x)=>s+MON[x.base].xp,0),sur:o.surprise||null,log:0,boss:o.boss?1:0};
  g.emit({t:'banner',text:o.title||'К бою!',sub:'Бросьте инициативу',sfx:'battle'});say(g,`Начинается бой. Враги: ${list.map(x=>x.name||x.skin||MON[x.base].n).join(', ')}.`);
  for(const h of hs)if(g.auto(h))initRoll(g,h.id)}
export function initRoll(g,id){const c=g.combat,u=c?.units[id];if(!u||c.phase!=='init'||u.ini!=null)return;const h=g.heroes[id];const d=d20(h,0);const m=hm(h,'dex')+(has(h,'jack')?1:0);u.ini=d.v+m;u.dex=h.ab.dex;
  g.emit({t:'roll',who:id,label:'Инициатива',rolls:d.r,pick:d.v,mod:m,total:u.ini});
  if(allies(g).every(x=>x.ini!=null)){const grp={};for(const f of foes(g)){const mm=mod(MON[f.base].s[1]);f.ini=grp[f.base]??=rnd(20)+mm;f.dex=MON[f.base].s[1]}
    c.order=Object.values(c.units).sort((a,b)=>b.ini-a.ini||b.dex-a.dex).map(x=>x.id);c.phase='fight';c.round=1;c.idx=-1;g.emit({t:'banner',text:'Раунд 1',sub:`Первым ходит ${name(g,c.units[c.order[0]])}`});next(g)}}
// герой прибегает на помощь посреди боя
export function reinforce(g,h){const c=g.combat;if(!c||c.units[h.id]||c.phase==='end'||h.hp<=0)return;h.conds=[];const u=c.units[h.id]={id:h.id,kind:'hero',conds:[],zone:R.weaponStats(h,h.eq.w).r?'far':'near',react:1,ini:null,dex:h.ab.dex};say(g,`${h.name} прибегает на помощь!`);if(c.phase==='init'){if(g.auto(h))initRoll(g,h.id);return}
  const d=d20(h,0),m=hm(h,'dex');u.ini=d.v+m;g.emit({t:'roll',who:h.id,label:'Инициатива',rolls:d.r,pick:d.v,mod:m,total:u.ini});let i=c.order.findIndex(x=>c.units[x]&&c.units[x].ini<u.ini);if(i<0)i=c.order.length;c.order.splice(i,0,h.id);if(i<=c.idx)c.idx++}
export const name=(g,u)=>u.kind==='foe'?u.name:hero(g,u).name;
export const cur=g=>g.combat&&g.combat.phase==='fight'?g.combat.units[g.combat.order[g.combat.idx]]:null;
function d20(h,adv,luck=1){const one=()=>{let v=rnd(20);if(v===1&&luck&&h&&RACES[h.race]?.lucky)v=rnd(20);return v};if(!adv){const v=one();return{r:[v],v}}const r=[one(),one()];return{r,v:adv>0?Math.max(...r):Math.min(...r)}}
export {d20};
// ---------- очередь ходов ----------
export function next(g){const c=g.combat;let guard=0;
  while(c&&g.combat===c&&c.phase==='fight'&&guard++<5000){
    if(checkEnd(g))return;
    c.idx++;if(c.idx>=c.order.length){c.idx=0;c.round++;g.emit({t:'round',n:c.round})}
    const u=c.units[c.order[c.idx]];if(!u||!alive(g,u))continue;
    beginTurn(g,u);
    if(!alive(g,u)){continue}
    if(u.kind==='foe'){if(u.hp>0)foeTurn(g,u);endTurn(g,u);continue}
    const h=hero(g,u);if(checkEnd(g))return;
    if(h.hp<=0){if(h.ds?.stable){endTurn(g,u);continue}if(g.auto(h)){deathSave(g,h);if(h.hp<=0){endTurn(g,u);continue}}else{g.emit({t:'turn',who:u.id});return}}
    if(incap(u)){say(g,`${h.name} пропускает ход.`);endTurn(g,u);continue}
    g.emit({t:'turn',who:u.id});
    if(g.auto(h)){autoHero(g,h);if(checkEnd(g))return;endTurn(g,u);continue}
    return}}
function beginTurn(g,u){u.react=1;u.conds=u.conds.filter(c=>!(c.till==='start'));for(const x of Object.values(g.combat.units))x.conds=x.conds.filter(c=>!(c.till==='src'&&c.src===u.id));
  if(u.kind==='foe'){const m=MON[u.base];if(m.regen&&u.hp<u.max&&!u.noregen&&!C(u,'chilled')){u.hp=Math.min(u.max,u.hp+m.regen);g.emit({t:'heal',tgt:u.id,n:m.regen,hp:u.hp})}u.noregen=0;
    for(const s of allies(g))if(C(s,'guardians')&&u.zone==='near'&&up(g,s)){const sv=save(g,u,'wis',R.spellDC(hero(g,s)),'Духовные стражи');dmg(g,u,Math.floor(roll('3d8').t/(sv?2:1)),'radiant',{src:s.id});if(u.hp<=0)return}
    return}
  const h=hero(g,u);u.t={a:1,b:1,m:1,atk:0,first:0};if(C(u,'heroic')){h.tmp=Math.max(h.tmp||0,Math.max(1,castOf(g,u,'heroic')))}
  if(C(u,'hasted'))u.t.haste=1}
const castOf=(g,u,k)=>{const c=u.conds.find(x=>x.k===k);const s=c&&g.heroes[c.src];return s?R.castMod(s):1};
function endTurn(g,u){for(const c of [...u.conds]){if(c.sv&&up(g,u)&&!c.act){if(save(g,u,c.sv,c.dc,CONDS[c.k]?.split(':')[0]||''))u.conds=u.conds.filter(x=>x!==c)}else if(c.till==='end')u.conds=u.conds.filter(x=>x!==c);else if(c.n){c.n--;if(!c.n)u.conds=u.conds.filter(x=>x!==c)}}
  if(u.kind==='hero'){const h=hero(g,u);if(C(u,'raging')&&!u.raged){rm(u,'raging');say(g,`Ярость ${h.name} угасает.`)}u.raged=0}}
export function checkEnd(g){const c=g.combat;if(!c||c.phase!=='fight')return true;if(!foes(g).length){finish(g,'win');return true}if(!allies(g).some(u=>hero(g,u).hp>0||(!hero(g,u).ds?.stable&&g.heroes[u.id].hp<=0&&0))){finish(g,'lose');return true}return false}
export function finish(g,res){const c=g.combat;if(!c)return;c.phase='end';for(const h of Object.values(g.heroes)){h.conc=null;h.form=null;if(!h.dead&&!h.gone&&h.hp<=0&&res!=='lose'){h.hp=1;h.ds=null}}
  g.emit({t:'banner',text:res==='win'?'Победа':res==='truce'?'Договорились':res==='flee'?'Бой окончен':'Поражение',sub:'',sfx:res==='win'||res==='truce'?'win':'lose'});g.onCombatEnd(res,c)}
// ---------- броски ----------
export function save(g,u,ab,dc,label,adv=0){let m,h=null,fail=0;if(u.kind==='foe')m=mod(MON[u.base].s[AB.indexOf(ab)]);else{h=hero(g,u);m=R.saveMod(h,ab);if(ab==='dex'&&has(h,'danger'))adv++;if(h.race==='gnome'&&['int','wis','cha'].includes(ab))adv++}
  if((ab==='str'||ab==='dex')&&(incap(u)&&!C(u,'laughing')&&!C(u,'turned')||(h&&h.hp<=0)))fail=1;if(ab==='dex'&&C(u,'restrained'))adv--;if(ab==='dex'&&C(u,'dodging'))adv++;if(ab==='dex'&&C(u,'hasted'))adv++;
  const d=d20(h,Math.sign(adv));let b=0;if(C(u,'blessed'))b+=rnd(4);if(C(u,'baned'))b-=rnd(4);let t=d.v+m+b;if(h&&h.insp&&t<dc&&dc-t<=h.insp){const x=rnd(h.insp);t+=x;b+=x;h.insp=0}const ok=!fail&&t>=dc;
  g.emit({t:'roll',who:u.id,label:`Спасбросок: ${ABIL[ab]}`,sub:label,rolls:d.r,pick:d.v,mod:m+b,total:t,dc,ok,small:u.kind==='foe'?1:0});return ok}
export function advOf(g,s,t,o={}){let a=0,d=0;const near=!o.r;
  if(['restrained','paralyzed','asleep','stunned','reckless','guided','faerie'].some(k=>C(t,k))||(t.kind==='hero'&&hero(g,t).hp<=0))a=1;
  if(C(t,'prone')||C(t,'laughing')){if(near)a=1;else d=1}
  if(['invisible','hidden','dodging','blurred'].some(k=>C(t,k)))d=1;
  if(['prone','restrained','poisoned','frightened','helpless'].some(k=>C(s,k)))d=1;
  if(['invisible','hidden','helped'].some(k=>C(s,k)))a=1;
  if(s.kind==='hero'&&near&&o.str&&C(s,'reckless'))a=1;
  if(o.r&&s.zone==='near'){const en=s.kind==='hero'?foes(g):allies(g).filter(u=>up(g,u));if(en.some(e=>e.zone==='near'&&!incap(e)))d=1}
  if(s.kind==='foe'&&MON[s.base].pack&&near&&foes(g).some(f=>f!==s&&f.zone==='near'&&!incap(f)))a=1;
  return a-d}
export const chance=(g,s,t,hit,o={})=>{const adv=advOf(g,s,t,o),h=s.kind==='hero'?hero(g,s):null;const need=ac(g,t)-hit-(C(s,'blessed')?2.5:0);const cm=h&&has(h,'champ')&&!o.spell?19:20;let p=Math.max((21-cm)/20,Math.min(.95,(21-need)/20));if(adv>0)p=1-(1-p)**2;if(adv<0)p=p*p;return Math.round(p*100)};
// одна атака; возвращает 0 промах, 1 попал, 2 крит
function strike(g,s,t,o){const h=s.kind==='hero'?hero(g,s):null;const adv=advOf(g,s,t,o);const d=d20(h,adv);const cm=h&&has(h,'champ')&&!o.spell?19:20;let b=0;if(C(s,'blessed'))b+=rnd(4);if(C(s,'baned'))b-=rnd(4);if(h&&C(s,'sacred')&&!o.spell)b+=Math.max(1,hm(h,'cha'));
  if(s.st?.hit){b+=s.st.hit}let tot=d.v+o.hit+b,A=ac(g,t);if(h&&h.insp&&d.v!==1&&tot<A&&A-tot<=h.insp){const x=rnd(h.insp);b+=x;tot+=x;h.insp=0;say(g,`Вдохновение барда добавляет ${x}.`)}
  rm(s,'hidden','helped','helpless');if(C(s,'invisible')){rm(s,'invisible')}rm(t,'guided');
  let ok=d.v>=cm||(d.v!==1&&tot>=A);
  if(ok&&d.v<cm&&t.kind==='hero'){const th=hero(g,t);if(R.spellsOf(th).includes('shieldsp')&&th.slots[0]>0&&t.react&&th.tog?.shield!==0&&!incap(t)&&th.hp>0&&tot<A+5){th.slots[0]--;t.react=0;add(t,'mageshield',{till:'start'});ok=false;A+=5;g.emit({t:'cast',who:t.id,sp:'shieldsp',text:'Щит!'})}}
  let crit=ok&&d.v>=cm;if(ok&&!o.r&&(C(t,'paralyzed')||C(t,'asleep')||(t.kind==='hero'&&hero(g,t).hp<=0)))crit=true;
  g.emit({t:'roll',who:s.id,tgt:t.id,label:o.label,rolls:d.r,pick:d.v,mod:o.hit+b,total:tot,dc:A,ok,crit:crit?1:0,fumble:d.v===1?1:0,small:s.kind==='foe'?1:0});
  if(!ok){g.emit({t:'miss',tgt:t.id,src:s.id});if(d.v===1)g.flair('fumble',s,t,o.label)}else if(crit)g.flair('crit',s,t,o.label);
  return ok?(crit?2:1):0}
export function dmg(g,u,n,ty,o={}){let msg='';if(o.src&&n>0&&g.combat){const k=g.combat.units[o.src];if(k?.st?.dmg&&k!==u&&u.kind==='foe'){n+=roll(k.st.dmg).t;k.st.dmg=null}}n=Math.max(0,Math.floor(n));const m=u.kind==='foe'?MON[u.base]:null,h=m?null:hero(g,u);
  const phys=['slashing','piercing','bludgeoning'].includes(ty);
  if(m){if(m.imm?.includes(ty)){n=0;msg='иммунитет'}else if(m.res?.includes(ty)&&!(phys&&o.magic)){n=Math.floor(n/2);msg='устойчивость'}else if(m.vul?.includes(ty)){n*=2;msg='уязвимость'}if(u.weak===ty&&n){n=Math.ceil(n*1.5);msg='слабое место'}if(ty==='fire'||ty==='acid'||ty==='radiant')u.noregen=1}
  else{if(RACES[h.race].res?.includes(ty)){n=Math.floor(n/2);msg='устойчивость'}if(phys&&C(u,'raging')){n=Math.floor(n/2);msg='ярость'}if(o.atk&&has(h,'uncanny')&&u.react&&h.hp>0&&n>5&&!incap(u)){u.react=0;n=Math.floor(n/2);msg='увернулся'}u.raged=1}
  if(n>0)rm(u,'asleep');
  let left=n;if(h){if(h.tmp){const x=Math.min(h.tmp,left);h.tmp-=x;left-=x}if(h.form&&left){const x=Math.min(h.form.hp,left);h.form.hp-=x;left-=x;if(h.form.hp<=0){h.form=null;say(g,`${h.name} возвращается в свой облик.`)}}}
  const was=h?h.hp:u.hp;let hp=was-left;
  if(m&&hp<=0&&m.fort&&ty!=='radiant'&&!o.crit&&rnd(20)+mod(m.s[2])>=5+n){hp=1;say(g,`${u.name} должен был упасть, но всё ещё стоит.`)}
  if(h&&hp<=0&&was>0&&h.res.relent){h.res.relent=0;hp=1;say(g,`${h.name} отказывается падать!`)}
  if(m&&hp<=0&&was>0&&u.ph&&u.phi<u.ph.length-1){g.emit({t:'hit',tgt:u.id,src:o.src,n,ty,crit:o.crit?1:0,hp:1,msg,small:o.small});phase(g,u);return n}
  const over=-hp;hp=Math.max(0,hp);if(h)h.hp=hp;else u.hp=hp;
  g.emit({t:'hit',tgt:u.id,src:o.src,n,ty,crit:o.crit?1:0,hp,msg,small:o.small});
  if(h){if(was<=0&&n>0){h.ds??={s:0,f:0};h.ds.stable=0;h.ds.f+=o.crit?2:1;if(h.ds.f>=3)die(g,u)}
    else if(hp<=0){drop(g,h);u.conds=u.conds.filter(c=>c.src&&!['raging'].includes(c.k));if(over>=R.maxHp(h))die(g,u);else{h.ds={s:0,f:0};g.emit({t:'down',tgt:u.id});say(g,`${h.name} падает без сознания.`)}}
    else if(h.conc&&n>0){const dc=Math.max(10,Math.floor(n/2));if(!save(g,u,'con',dc,'Концентрация'))drop(g,h)}}
  else if(hp<=0&&was>0){g.emit({t:'death',tgt:u.id,src:o.src});u.conds=[];const k=o.src&&g.combat.units[o.src];if(k?.kind==='hero'){const kh=hero(g,k);kh.kills=(kh.kills||0)+1;if(has(kh,'fiend'))kh.tmp=Math.max(kh.tmp||0,hm(kh,'cha')+kh.lvl)}if(!foes(g).length||MON[u.base].cr>=2)g.flair('kill',k,u);else say(g,`${u.name} повержен.`)}
  return n}
function die(g,u){const h=hero(g,u);h.dead=1;h.hp=0;h.ds=null;drop(g,h);g.emit({t:'herodeath',tgt:u.id});say(g,`${h.name} погибает.`);g.moment(`Гибель героя: ${h.name}`,`${h.name} пал в бою «${g.combat.title}».`,u.id)}
export function heal(g,u,n){const h=u.kind==='hero'?hero(g,u):null;if(h){if(h.dead)return;const mx=R.maxHp(h);h.hp=Math.min(mx,h.hp+n);h.ds=null;g.emit({t:'heal',tgt:u.id,n,hp:h.hp})}else{u.hp=Math.min(u.max,u.hp+n);g.emit({t:'heal',tgt:u.id,n,hp:u.hp})}}
export function drop(g,h){if(!h.conc)return;const s=h.conc.sp;h.conc=null;if(g.combat)for(const u of Object.values(g.combat.units))u.conds=u.conds.filter(c=>!(c.src===h.id&&c.sp===s));say(g,`${h.name} теряет концентрацию: ${SPELLS[s].n}.`)}
export function deathSave(g,h){const u=g.combat.units[h.id];if(h.hp>0||h.dead||h.ds?.stable)return;h.ds??={s:0,f:0};const d=d20(h,0);g.emit({t:'roll',who:h.id,label:'Спасбросок от смерти',rolls:d.r,pick:d.v,mod:0,total:d.v,dc:10,ok:d.v>=10,crit:d.v===20?1:0});
  if(d.v===20){heal(g,u,1);say(g,`${h.name} приходит в себя!`);return}if(d.v===1)h.ds.f+=2;else if(d.v>=10)h.ds.s++;else h.ds.f++;if(h.ds.f>=3)die(g,u);else if(h.ds.s>=3){h.ds={s:0,f:0,stable:1};say(g,`${h.name} стабилен, но без сознания.`)}}
// ---------- враги ----------
function foeTurn(g,u){const m=MON[u.base];if(incap(u)){say(g,`${u.name} пропускает ход.`);if(C(u,'turned'))u.zone='far';return}if(C(u,'prone'))rm(u,'prone');
  const hs=()=>allies(g).filter(x=>hero(g,x).hp>0);let T=hs();if(!T.length)return;
  const c=u.conds.find(x=>x.act);if(c&&!T.some(x=>x.zone==='near')||c&&rnd(3)===1){if(save(g,u,c.act,c.dc,'Вырваться'))u.conds=u.conds.filter(x=>x!==c);return}
  if(u.boom&&rnd(3)>1){const lv=Math.max(...T.map(x=>hero(g,x).lvl)),dc=11+Math.ceil(lv/2);g.emit({t:'foeact',who:u.id,tgt:T[0].id,text:'Волна силы',ty:'force',r:1});for(const t of T){const ok=save(g,t,'dex',dc,'Волна силы');dmg(g,t,roll(`${1+Math.ceil(lv/2)}d6`).t/(ok?2:1),'force',{src:u.id})}return}
  // особые удары
  for(const[i,a]of m.at.entries()){if(a.rec||a.lim){const k='a'+i;const ok=a.lim?(u.use[k]||0)<a.lim:!u.use[k]||rnd(6)>=a.rec;if(!ok)continue;if(a.all&&T.length<2&&a.lim&&rnd(2)===1)continue;u.use[k]=(u.use[k]||0)+1;foeAct(g,u,a,T);if(a.sv||a.only||!m.mu)return}}
  const melee=m.at.filter(a=>!a.r&&!a.rec&&!a.lim),rng=m.at.filter(a=>a.r&&!a.rec&&!a.lim);
  for(let i=0;i<(m.mu||1);i++){T=hs();if(!T.length||u.hp<=0)return;const nearT=T.filter(x=>x.zone==='near');let at;
    if(!melee.length||(rng.length&&u.zone==='far'))at=rng[0];else if(C(u,'restrained')&&!nearT.length)at=rng[0]||null;else at=melee[i%melee.length];
    if(!at)return;foeAct(g,u,at,at.r?T:(nearT.length&&rnd(5)>1?nearT:T))}}
function foeAct(g,u,a,T){const wt=x=>{const h=hero(g,x);return(C(x,'invisible')||C(x,'hidden')?.2:1)*(h.hp<R.maxHp(h)/3?1.6:1)*(C(x,'dodging')?.6:1)};
  const pickT=()=>{let s=T.reduce((q,x)=>q+wt(x),0)*Math.random();for(const x of T){s-=wt(x);if(s<=0)return x}return T[0]};
  const ts=a.all?T:[pickT()];g.emit({t:'foeact',who:u.id,tgt:ts[0].id,text:a.n,ty:a.t,r:a.r?1:0});
  if(!a.r){u.zone='near';for(const t of ts)t.zone='near'}
  if(a.only){const base=a.d?roll(a.d).t:0;for(const t of ts){const ok=save(g,t,a.only[0],a.only[1],a.n);if(base&&(!ok||a.half))dmg(g,t,ok?base/2:base,a.t,{src:u.id});if(!ok&&a.cd)add(t,a.cd,{sv:a.only[0],dc:a.only[1],src:u.id})}return}
  const t=ts[0];const r=strike(g,u,t,{hit:a.h+(u.hitB||0),r:a.r,label:a.n});if(!r)return;let x=roll(a.d,r===2).t+(u.dmgB||0);if(MON[u.base].martial&&!u.mrt&&foes(g).some(f=>f!==u)){x+=roll('2d6').t;u.mrt=1}
  const n=dmg(g,t,x,a.t,{src:u.id,crit:r===2,atk:1});if((a.heal||u.leech)&&n)heal(g,u,a.heal?n:Math.ceil(n/2));
  const h=hero(g,t);if(h.hp>0&&a.sv){const[ab,dc,cd,dd,dt]=a.sv;const ok=save(g,t,ab,dc,a.n);if(dd)dmg(g,t,roll(dd).t/(ok?2:1),dt,{src:u.id});if(!ok&&cd)add(t,cd,cd==='paralyzed'?{sv:ab,dc,src:u.id}:cd==='restrained'?{act:'str',dc,src:u.id}:{src:u.id})}
  if(h.hp>0&&C(t,'raging'))t.raged=1;
  if(up(g,t)&&R.spellsOf(h).includes('rebuke')&&t.react&&!incap(t)&&h.tog?.rebuke!==0){const l=h.slots.findIndex(x=>x>0);if(l>=0){h.slots[l]--;t.react=0;g.emit({t:'cast',who:t.id,sp:'rebuke',text:'Адское возмездие!'});const ok=save(g,u,'dex',R.spellDC(h),'Адское возмездие');dmg(g,u,roll(`${2+l}d10`).t/(ok?2:1),'fire',{src:t.id})}}}
// ---------- доступные действия героя (для кнопок) ----------
export function actions(g,h){const c=g.combat,u=c.units[h.id],t=u.t||{},L=[];const mine=cur(g)===u&&h.hp>0;const sl=h.slots||[0,0,0];
  const A=(o)=>{const need=o.c==='A'?!t.a:o.c==='B'?!t.b:false;o.off=!mine?'не твой ход':need?(o.c==='A'?'действие потрачено':'бонусное действие потрачено'):o.off||null;L.push(o)};
  const T=o=>o.targets||[];
  if(h.form){A({k:'attack',w:'form',ic:'claw',n:h.form.n+': укус',c:t.atk>0?'':'A',tg:'foe',hit:4,r:0,dm:h.form.d,dt:'piercing',how:'Бросаешься на врага и рвёшь клыками',ds:'Атака в облике зверя'});A({k:'feat',id:'unform',ic:'wild',n:'Вернуть облик',c:'B',how:'Снова становишься собой',ds:'Выйти из облика зверя'});}
  else{const ws=[h.eq.w,h.eq.w2].filter(Boolean);if(h.cls==='monk'||!ws.length)ws.push(null);
  for(const id of ws){const w=R.weaponStats(h,id);let d=w.d+(w.dmg?(w.dmg>0?'+':'')+w.dmg:'');A({k:'attack',w:id||'fist',ic:w.r?'bow':id?(w.t==='bludgeoning'?'mace':w.h?'axe':'sword'):'fist',n:w.n,c:t.atk>0?'':'A',tg:'foe',hit:w.hit,r:w.r?1:0,str:w.useStr?1:0,dm:d,dt:w.t,left:t.atk>0?`ещё ${t.atk}`:null,how:w.r?'Целишься и стреляешь издалека. Вблизи врага стрелять неудобно, будет помеха':w.thr&&u.zone==='far'?'Подбегаешь к врагу и бьёшь':'Сближаешься и бьёшь врага',ds:(has(h,'extra')?'Две атаки за действие. ':'')+(has(h,'sneak')&&w.fin?`Скрытая атака добавит ${Math.ceil(h.lvl/2)}d6. `:'')+(ITEMS[id]?.x?`Плюс ${ITEMS[id].x[0]} огнём. `:'')+'Бросаешь d20 против КД врага'})}}
  // особенности
  const F=(id,n,cst,ic,ds,how,o={})=>A({k:'feat',id,n,c:cst,ic,ds,how,...o});const res=(k,n=1)=>(h.res[k]||0)>=n?null:'закончилось до отдыха';
  if(h.cls==='barbarian'&&!C(u,'raging'))F('rage','Ярость','B','rage','+2 к урону, вдвое меньше физического урона, преимущество на Силу','Кровь закипает, ты рычишь и перестаёшь чувствовать боль',{left:h.res.rage,off:res('rage')});
  if(has(h,'reckless')&&!t.first&&!C(u,'reckless'))F('reckless','Безрассудная атака','','reck','Преимущество на твои атаки, но и по тебе бьют с преимуществом','Забываешь о защите и бьёшь изо всех сил');
  if(has(h,'frenzy')&&C(u,'raging'))F('frenzy','Бешенство','B','axe','Ещё один удар бонусным действием','Не останавливаешься и бьёшь снова',{tg:'foe',hit:R.weaponStats(h,h.eq.w).hit,str:1});
  if(h.cls==='bard')F('inspire','Вдохновение','B','note',`Союзник получит d${h.lvl<5?6:8} к неудачному броску`,'Поёшь строчку прямо в разгаре боя',{tg:'ally',left:h.res.inspire,off:res('inspire'),notself:1});
  if(has(h,'turn')){F('turn','Изгнание нежити','A','holy','Нежить делает спасбросок Мудрости или бежит','Поднимаешь символ, и он вспыхивает',{left:h.res.channel,off:res('channel')||(foes(g).some(f=>MON[f.base].und)?null:'нет нежити')});F('preserve','Сохранение жизни','A','heart',`Вылечить группе ${5*h.lvl} здоровья, но не выше половины`,'Волна тёплого света проходит по раненым',{left:h.res.channel,off:res('channel')})}
  if(has(h,'wild')&&!h.form)F('wild','Дикий облик','A','wild',h.lvl<4?'Волк: 11 здоровья, укус 2d4+2':'Медведь: 19 здоровья, когти 2d6+4','Кости трещат, и вместо тебя стоит зверь',{left:h.res.wild,off:res('wild')});
  if(has(h,'wind'))F('wind','Второе дыхание','B','heart',`Вылечить себе 1d10+${h.lvl}`,'Глубоко вдыхаешь и встаёшь ровнее',{left:h.res.wind,off:res('wind')});
  if(has(h,'surge')&&!t.a)F('surge','Всплеск действий','','bolt','Ещё одно действие в этот ход','Выжимаешь из себя больше, чем возможно',{left:h.res.surge,off:res('surge')});
  if(h.cls==='monk'&&t.first)F('bonusfist','Удар рукой','B','fist','Удар без оружия бонусным действием','Разворачиваешься и добавляешь кулаком',{tg:'foe',hit:R.weaponStats(h,null).hit});
  if(has(h,'flurry')){if(t.first)F('flurry','Шквал ударов','B','fist','1 ци: два удара руками'+(has(h,'openhand')?', могут сбить с ног':''),'Кулаки сливаются в сплошной вихрь',{tg:'foe',hit:R.weaponStats(h,null).hit,left:h.res.ki,off:res('ki')});F('patient','Терпеливая оборона','B','shield','1 ци: по тебе бьют с помехой','Плавно уходишь от каждого удара',{left:h.res.ki,off:res('ki')})}
  if(h.cls==='paladin')F('lay','Наложение рук','A','heart','Лечит из запаса: сколько нужно цели','Кладёшь ладонь на рану, и она закрывается',{tg:'ally',left:h.res.lay,off:res('lay')});
  if(has(h,'sacredw')&&!C(u,'sacred'))F('sacredw','Священное оружие','A','holy','Харизма к броскам атаки на бой','Клинок загорается белым светом',{left:h.res.channel,off:res('channel')});
  if(has(h,'cunning')&&!C(u,'hidden'))F('bhide','Хитрое: спрятаться','B','hide','Скрытность против внимания врагов. Успех даёт преимущество','Ныряешь в тень и исчезаешь из виду');
  if(RACES[h.race].breath)F('breath','Огненное дыхание','A','fire','2d6 огнём врагам вблизи, спасбросок вдвое снижает','Набираешь воздух и выдыхаешь пламя',{left:h.res.breath,off:res('breath')});
  if(u.spirit)F('spirit','Духовное оружие','B','sword',`Удар: ${u.spirit.d}+${R.castMod(h)} силовым`,'Парящий клинок сам бросается на врага',{tg:'foe',hit:R.castMod(h)+pb(h.lvl)});
  if(has(h,'quick'))F('sorcslot','Ячейка из очков','B','magic','2 очка чародейства: вернуть ячейку 1 уровня','Сжигаешь собственную силу',{left:h.res.sorc,off:res('sorc',2)||(sl[0]>=R.maxSlots(h)[0]?'ячейки полны':null)});
  // заклинания
  if(!h.form)for(const k of R.spellsOf(h)){const s=SPELLS[k];if(s.t==='react')continue;const lv=s.l?sl.findIndex((x,i)=>i>=s.l-1&&x>0):-1;const nm=s.t==='util';if(nm)continue;let off=s.l&&lv<0?'нет ячеек':null;if(t.lvl&&s.c==='A'&&s.l)off='в этот ход уже было заклинание бонусным действием';if(s.t==='revive'&&!Object.values(g.heroes).some(x=>x.dead&&!x.gone))off='некого возвращать';if(k==='magearmor'&&(h.eq.a||h.mageArmor))off='уже защищён';
    let dm=s.dm;if(s.l===0&&dm){const m=/^(\d)d(\d+)$/.exec(dm);if(h.lvl>=5&&m&&!s.beams)dm=`2d${m[2]}`}if(s.t==='heal')dm+=`+${R.castMod(h)+(has(h,'life')?2+s.l:0)}`;
    A({k:'cast',sp:k,ic:s.dt&&['fire','cold','lightning','necrotic','radiant','poison','acid','thunder','psychic'].includes(s.dt)?s.dt:s.t==='heal'?'heart':s.cd?'magic':'magic',n:s.n,c:s.c,lv:s.l,slot:lv+1,tg:s.g==='foes'?(s.mt===0?'all':'foes'):s.g,max:s.mt||1,hit:s.t==='atk'||s.t==='spirit'?R.castMod(h)+pb(h.lvl):null,r:s.near?0:1,spell:1,dc:s.sv?R.spellDC(h):null,sv:s.sv,dm,dt:s.dt,conc:s.con,left:s.l?`${sl.slice(s.l-1).reduce((a,b)=>a+b,0)} яч.`:'без лимита',how:s.d,ds:(s.con?'Нужна концентрация. ':'')+(s.half?'При спасброске половина урона. ':'')+(s.cd&&CONDS[s.cd]?CONDS[s.cd]:''),off,quick:has(h,'quick')&&s.c==='A'&&(h.res.sorc||0)>=2&&t.b,twin:has(h,'quick')&&s.g==='foe'&&!s.rays&&!s.beams&&!s.darts&&(h.res.sorc||0)>=Math.max(1,s.l)})}
  // общие
  const pot=h.inv.filter(i=>ITEMS[i]?.k==='p');if(pot.length)A({k:'potion',it:pot[0],ic:'potion',n:ITEMS[pot[0]].n,c:'A',tg:'ally',left:pot.length,dm:ITEMS[pot[0]].heal,how:'Откупориваешь и выпиваешь, или вливаешь товарищу',ds:'Лечит себя или союзника'});
  A({k:'move',ic:'move',n:u.zone==='near'?'Отойти на дистанцию':'Сблизиться',c:'',off:t.m?(C(u,'restrained')?'ты опутан':null):'уже ходил',how:u.zone==='near'?'Отступаешь. Враги рядом могут ударить вслед':'Подбегаешь вплотную',ds:'Перемещение, действие не тратит'});
  A({k:'dodge',ic:'shield',n:'Уклонение',c:'A',how:'Уходишь в глухую защиту',ds:'По тебе бьют с помехой до твоего хода'});
  A({k:'disengage',ic:'move',n:'Отход',c:has(h,'cunning')?'B':'A',how:'Отступаешь лицом к врагу',ds:'Уйти на дистанцию без ударов вслед',off:u.zone==='far'?'ты уже далеко':null});
  A({k:'help',ic:'help',n:'Помощь',c:'A',tg:'ally',notself:1,how:'Отвлекаешь врага или поднимаешь товарища',ds:'Следующая атака союзника с преимуществом. Если он при смерти, проверка Медицины стабилизирует его'});
  if(u.conds.some(c=>c.act))A({k:'break',ic:'fist',n:'Вырваться',c:'A',how:'Рвёшь путы изо всех сил',ds:'Проверка Силы'});
  A({k:'improv',ic:'idea',n:'Своя идея',c:'A',how:'Опиши словами что угодно: урони люстру, опрокинь стол, соври врагу',ds:'Мастер назначит проверку и последствия'});
  if(allies(g).some(x=>x!==u&&up(g,x)))A({k:'combo',ic:'help',n:'Вместе',c:'A',how:'Придумайте один приём на двоих: ты подбрасываешь, друг бьёт',ds:'Раз за раунд. Мастер оценит идею, а урон будет больше обычного',off:c.combo===c.round?'уже было в этом раунде':null});
  if(foes(g).some(f=>f.boss))A({k:'talk',ic:'note',n:'Договориться',c:'A',how:'Предложи боссу сделку, пригрози, уговори или соври',ds:'Проверка с сопротивлением. Удачные слова могут закончить бой'});
  return L}
// ---------- действия героя ----------
const spend=(u,c)=>{if(c==='A')u.t.a=0;else if(c==='B')u.t.b=0};
function opp(g,u){for(const f of foes(g))if(f.zone==='near'&&f.react&&!incap(f)&&!C(f,'noreact')){const a=MON[f.base].at.find(x=>!x.r);if(a){f.react=0;say(g,`${f.name} бьёт вслед.`);foeAct(g,f,a,[u]);return}}}
function weaponHit(g,h,u,t,w,o={}){const near=!w.r;if(near&&!o.stay){u.zone='near';t.zone='near'}
  const adv=advOf(g,u,t,{r:w.r,str:w.useStr});const r=strike(g,u,t,{hit:w.hit,r:w.r,str:w.useStr,label:w.n});u.raged=1;if(!r)return 0;const crit=r===2;
  let x=roll(w.d,crit,RACES[h.race].savage&&near?1:0).t+w.dmg;if(C(u,'raging')&&near&&w.useStr)x+=2;
  if(has(h,'sneak')&&w.fin&&!u.t.sneak&&(adv>0||adv===0&&allies(g).some(a=>a!==u&&up(g,a)&&a.zone==='near'&&t.zone==='near'))){u.t.sneak=1;const s=roll(`${Math.ceil(h.lvl/2)}d6`,crit).t;x+=s;say(g,`Скрытая атака: +${s}.`)}
  if(has(h,'colossus')&&!u.t.col&&t.hp<t.max){u.t.col=1;x+=roll('1d8',crit).t}
  dmg(g,t,x,w.t,{src:u.id,crit,magic:!!ITEMS[w.id]?.m||!!w.x||C(u,'sacred')});
  const ex=(f,ty)=>{if(t.hp>0)dmg(g,t,roll(f,crit).t,ty,{src:u.id})};
  if(w.x)ex(...w.x);if(C(u,'favor'))ex('1d4','radiant');if(t.conds.some(c=>c.k==='marked'&&c.src===h.id)&&t.hp>0)ex('1d6',w.t);
  if(has(h,'smite')&&near&&h.tog?.smite&&t.hp>0){const l=h.slots.findIndex(s=>s>0);if(l>=0){h.slots[l]--;g.emit({t:'cast',who:u.id,sp:'smite',text:'Божественная кара!'});dmg(g,t,roll(`${2+l+(MON[t.base].und?1:0)}d8`,crit).t,'radiant',{src:u.id,crit})}}
  if(has(h,'stun')&&near&&h.tog?.stun&&h.res.ki>0&&t.hp>0){h.res.ki--;if(!save(g,t,'con',8+pb(h.lvl)+hm(h,'wis'),'Ошеломляющий удар'))add(t,'stunned',{till:'src',src:u.id})}
  return r}
export function deathDone(g,h){const u=cur(g);if(u?.id===h.id&&(h.hp<=0||h.dead)){endTurn(g,u);next(g)}}
export function act(g,h,a){const c=g.combat;if(!c)return;if(a.k==='init')return initRoll(g,h.id);const u=cur(g);if(!u||u.id!==h.id)return;
  if(a.k==='death'){deathSave(g,h);if(!a.hold)deathDone(g,h);return}
  if(a.k==='end'){endTurn(g,u);next(g);return}
  if(h.hp<=0)return;const tg=(a.targets||[]).map(i=>c.units[i]).filter(Boolean),t=tg[0];
  const list=actions(g,h),def=list.find(x=>x.k===a.k&&(a.k!=='cast'||x.sp===a.sp)&&(a.k!=='feat'||x.id===a.id)&&(a.k!=='attack'||x.w===a.w));if(!def)return;
  const quick=a.quick&&def.quick;if(def.off&&!quick)return;if(['foe','ally'].includes(def.tg)&&!t)return;if(def.tg==='foe'&&(t.kind!=='foe'||t.hp<=0))return;if(def.tg==='ally'&&t.kind!=='hero')return;
  if(def.c==='A'&&C(u,'prone'))rm(u,'prone');
  switch(a.k){
   case'attack':{if(t0(u)){spend(u,'A');u.t.atk=(has(h,'extra')&&!h.form?2:1)+(u.t.haste?1:0);if(u.t.haste)u.t.haste=0}u.t.atk--;u.t.first=1;if(h.form){u.zone='near';t.zone='near';const r=strike(g,u,t,{hit:4,label:h.form.n});if(r)dmg(g,t,roll(h.form.d,r===2).t,'piercing',{src:u.id,crit:r===2})}else weaponHit(g,h,u,t,R.weaponStats(h,a.w==='fist'?null:a.w));break}
   case'cast':cast(g,h,u,def,a,tg,quick);break;
   case'feat':feat(g,h,u,def,t);break;
   case'potion':{spend(u,'A');h.inv.splice(h.inv.indexOf(def.it),1);g.emit({t:'cast',who:u.id,sp:'potion',text:def.n});heal(g,t,roll(ITEMS[def.it].heal).t);break}
   case'move':u.t.m=0;if(u.zone==='near'){opp(g,u);if(h.hp>0)u.zone='far'}else u.zone='near';break;
   case'dodge':spend(u,'A');add(u,'dodging',{till:'start'});say(g,`${h.name} уходит в защиту.`);break;
   case'disengage':spend(u,def.c);u.zone='far';u.t.m=0;say(g,`${h.name} отходит без потерь.`);break;
   case'help':{spend(u,'A');const x=hero(g,t);if(x.hp<=0){const d=d20(h,0),m=R.skillMod(h,'medicine'),ok=d.v+m>=10;g.emit({t:'roll',who:u.id,label:'Медицина',rolls:d.r,pick:d.v,mod:m,total:d.v+m,dc:10,ok});if(ok){x.ds={s:0,f:0,stable:1};say(g,`${x.name} стабилизирован.`)}}else{add(t,'helped');say(g,`${h.name} помогает: ${x.name} атакует с преимуществом.`)}break}
   case'break':{spend(u,'A');const cc=u.conds.find(x=>x.act);const d=d20(h,C(u,'raging')?1:0),m=hm(h,'str'),ok=d.v+m>=cc.dc;g.emit({t:'roll',who:u.id,label:'Вырваться',rolls:d.r,pick:d.v,mod:m,total:d.v+m,dc:cc.dc,ok});if(ok)u.conds=u.conds.filter(x=>x!==cc);break}
  }
  if(checkEnd(g)||noNext)return;if(h.hp<=0||h.dead){endTurn(g,u);next(g)}}
const t0=u=>!(u.t.atk>0);
function conc(g,h,sp){drop(g,h);h.conc={sp}}
function cast(g,h,u,def,a,tg,quick){const s=SPELLS[a.sp],dc=R.spellDC(h),cm=R.castMod(h),hit=cm+pb(h.lvl);const foe=foes(g);let T=s.g==='foes'?(s.mt===0?foe:tg.filter(x=>x.kind==='foe'&&x.hp>0)):tg;if(s.g==='self')T=[u];
  if(s.g==='foes'&&!T.length)T=foe;if(s.mt)T=T.slice(0,s.mt);if(!T.length)return;if(s.near&&s.mt===0){const nr=foe.filter(x=>x.zone==='near');T=nr.length?nr:[foe[0]]}
  let L=s.l;if(s.l){const w=a.lv&&h.slots[a.lv-1]>0&&a.lv>=s.l?a.lv:def.slot;if(!w||!(h.slots[w-1]>0))return;h.slots[w-1]--;L=w}
  if(quick){h.res.sorc-=2;u.t.b=0;u.t.lvl=s.l?1:0}else spend(u,s.c);if(s.c==='B'&&s.l)u.t.lvl=1;
  if(a.twin&&def.twin&&T.length===1){const o=foe.find(x=>x!==T[0]);if(o&&h.res.sorc>=Math.max(1,s.l)){h.res.sorc-=Math.max(1,s.l);T=[T[0],o]}}
  if(s.near){u.zone='near';for(const x of T)if(x.kind==='foe')x.zone='near'}
  g.emit({t:'cast',who:u.id,sp:a.sp,dt:s.dt,text:s.n,tgts:T.map(x=>x.id)});if(s.con)conc(g,h,a.sp);
  const k=L-s.l,ups=s.up&&k>0?Array(k).fill(s.up):[];const scale=f=>{const m=/^(\d)d(\d+)(.*)$/.exec(f);return s.l===0&&h.lvl>=5&&!s.beams?`2d${m[2]}`:f};
  const src={src:h.id,sp:a.sp};const cond=(x,c)=>add(x,c,['paralyzed','laughing'].includes(c)?{sv:s.sv,dc,...src}:c==='restrained'?{act:'str',dc,...src}:c==='guided'?{till:'src2',...src}:['slowed','noreact','chilled'].includes(c)?{till:'src',...src}:c==='helpless'?{till:'end',...src}:src);
  switch(s.t){
   case'atk':{const n=s.beams?(h.lvl>=5?2:1):s.rays?s.rays+k:1;for(let i=0;i<n;i++)for(const t0 of T){const t=t0.hp>0?t0:foes(g)[0];if(!t)break;const r=strike(g,u,t,{hit,r:!s.near,spell:1,label:s.n});if(!r)continue;let x=roll(scale(s.dm),r===2).t;for(const f of ups)if(!s.rays)x+=roll(f,r===2).t;if(s.beams&&has(h,'agon'))x+=cm;const d=dmg(g,t,x,s.dt,{src:u.id,crit:r===2});if(s.beams&&t.hp>0&&t.conds.some(c=>c.k==='marked'&&c.src===h.id))dmg(g,t,roll('1d6').t,'force',{src:u.id});if(s.drain)heal(g,u,Math.floor(d/2));if(s.cd&&t.hp>0)cond(t,s.cd)}break}
   case'save':{let base=s.dm?roll(scale(s.dm)).t+ups.reduce((q,f)=>q+roll(f).t,0):0;for(const t of T){if(s.hum&&!MON[t.base]?.hum){say(g,`${t.name} не гуманоид, чары не держатся.`);continue}if(['asleep'].includes(s.cd)&&MON[t.base]?.con)continue;const ok=save(g,t,s.sv,dc,s.n);if(base&&(!ok||s.half))dmg(g,t,ok?base/2:base,s.dt,{src:u.id});if(!ok&&s.cd&&t.hp>0)cond(t,s.cd)}break}
   case'auto':{const n=s.darts+k;for(let i=0;i<n;i++){const t=(T[0].hp>0?T[0]:foes(g)[0]);if(t)dmg(g,t,roll(s.dm).t,s.dt,{src:u.id,small:1})}break}
   case'heal':{for(const t of T){const x=roll(s.dm).t+ups.reduce((q,f)=>q+roll(f).t,0)+cm+(has(h,'life')?2+L:0);heal(g,t,Math.max(1,x))}break}
   case'sleep':{let pool=roll(s.dm).t+ups.reduce((q,f)=>q+roll(f).t,0);say(g,`Усыпление: ${pool} здоровья.`);for(const t of[...foe].sort((x,y)=>x.hp-y.hp)){if(MON[t.base].und||MON[t.base].con||C(t,'asleep'))continue;if(t.hp>pool)break;pool-=t.hp;add(t,'asleep',{n:10,...src});g.emit({t:'cond',tgt:t.id,text:'спит'})}break}
   case'buff':if(a.sp==='magearmor')h.mageArmor=1;else if(a.sp==='misty')u.zone='far';else for(const t of T)add(t,s.cd,src);break;
   case'spirit':{u.spirit={d:'1d8'};const r=strike(g,u,T[0],{hit,spell:1,label:s.n});if(r)dmg(g,T[0],roll('1d8',r===2).t+cm,'force',{src:u.id,crit:r===2});break}
   case'cure':for(const t of T)rm(t,'poisoned','paralyzed');break;
   case'aid':for(const t of T){const x=hero(g,t);x.aid=5*(1+k);heal(g,t,5*(1+k))}break;
   case'revive':{const x=Object.values(g.heroes).find(x=>x.dead&&!x.gone);if(x){x.dead=0;x.hp=1;x.ds=null;c_units(g,x);g.emit({t:'heal',tgt:x.id,n:1,hp:1});say(g,`${x.name} снова дышит!`)}break}}}
function c_units(g,x){const c=g.combat;if(c&&c.units[x.id])c.units[x.id].conds=[]}
function feat(g,h,u,def,t){const id=def.id;spend(u,def.c);const say1=x=>say(g,x);const cs=x=>g.emit({t:'cast',who:u.id,sp:id,text:x});
  if(id==='rage'){h.res.rage--;add(u,'raging');u.raged=1;drop(g,h);cs('Ярость!')}
  else if(id==='reckless')add(u,'reckless',{till:'start'});
  else if(id==='frenzy')weaponHit(g,h,u,t,R.weaponStats(h,h.eq.w));
  else if(id==='inspire'){h.res.inspire--;hero(g,t).insp=h.lvl<5?6:8;cs('Вдохновение');say1(`${hero(g,t).name} воодушевлён.`)}
  else if(id==='turn'){h.res.channel--;cs('Изгнание нежити');for(const f of foes(g))if(MON[f.base].und&&!save(g,f,'wis',R.spellDC(h),'Изгнание')){if(has(h,'destroy')&&MON[f.base].cr<=.5)dmg(g,f,999,'radiant',{src:u.id});else add(f,'turned',{n:10,src:h.id})}}
  else if(id==='preserve'){h.res.channel--;cs('Сохранение жизни');let p=5*h.lvl;for(const x of allies(g).sort((a,b)=>hero(g,a).hp-hero(g,b).hp)){const q=hero(g,x),n=Math.min(p,Math.max(0,Math.floor(R.maxHp(q)/2)-q.hp));if(n){heal(g,x,n);p-=n}}}
  else if(id==='wild'){h.res.wild--;h.form=h.lvl<4?{n:'Волк',hp:11,max:11,d:'2d4+2'}:{n:'Медведь',hp:19,max:19,d:'2d6+4'};cs('Дикий облик')}
  else if(id==='unform')h.form=null;
  else if(id==='wind'){h.res.wind--;heal(g,u,rnd(10)+h.lvl)}
  else if(id==='surge'){h.res.surge--;u.t.a=1;cs('Всплеск действий')}
  else if(id==='bonusfist')weaponHit(g,h,u,t,R.weaponStats(h,null));
  else if(id==='flurry'){h.res.ki--;for(let i=0;i<2;i++){const x=t.hp>0?t:foes(g)[0];if(!x)break;const r=weaponHit(g,h,u,x,R.weaponStats(h,null));if(r&&x.hp>0&&has(h,'openhand')&&!C(x,'prone')&&!save(g,x,'dex',8+pb(h.lvl)+hm(h,'wis'),'Открытая ладонь'))add(x,'prone')}}
  else if(id==='patient'){h.res.ki--;add(u,'dodging',{till:'start'})}
  else if(id==='lay'){const x=hero(g,t),n=Math.min(h.res.lay,R.maxHp(x)-x.hp);h.res.lay-=n;cs('Наложение рук');heal(g,t,n)}
  else if(id==='sacredw'){h.res.channel--;add(u,'sacred');cs('Священное оружие')}
  else if(id==='bhide'){const d=d20(h,0),m=R.skillMod(h,'stealth'),dc=10+Math.max(...foes(g).map(f=>mod(MON[f.base].s[4])));const ok=d.v+m>=dc;g.emit({t:'roll',who:u.id,label:'Скрытность',rolls:d.r,pick:d.v,mod:m,total:d.v+m,dc,ok});if(ok)add(u,'hidden')}
  else if(id==='breath'){h.res.breath=0;cs('Огненное дыхание');g.emit({t:'fx',dt:'fire'});const b=roll('2d6').t;const nr=foes(g).filter(f=>f.zone==='near');for(const f of nr.length?nr:foes(g).slice(0,2)){const ok=save(g,f,'dex',8+pb(h.lvl)+hm(h,'con'),'Дыхание');dmg(g,f,ok?b/2:b,'fire',{src:u.id})}}
  else if(id==='spirit'){const r=strike(g,u,t,{hit:R.castMod(h)+pb(h.lvl),spell:1,label:'Духовное оружие'});if(r)dmg(g,t,roll('1d8',r===2).t+R.castMod(h),'force',{src:u.id,crit:r===2})}
  else if(id==='sorcslot'){h.res.sorc-=2;h.slots[0]++}}
// Своя идея: мастер (или запасные правила) выдаёт ruling
export function improvise(g,h,text,rl,o={}){const c=g.combat,u=cur(g);if(!u||u.id!==h.id||!u.t.a||h.hp<=0)return;u.t.a=0;if(o.duo){c.combo=c.round;const v=c.units[o.duo];if(v)v.react=0}const f=foes(g);const low=(rl.target||'').toLowerCase().trim();const fr=!o.duo&&low&&allies(g).find(x=>x!==u&&(hero(g,x).name.toLowerCase()===low||low.length>3&&hero(g,x).name.toLowerCase().includes(low)));const t=fr||f.find(x=>x.name.toLowerCase()===(rl.target||'').toLowerCase())||f.find(x=>(rl.target||'').toLowerCase().includes(x.name.toLowerCase().split(' ')[0]))||f[0];
  let ok=true;const dc=Math.max(5,Math.min(25,rl.dc||12));if(rl.skill&&!SKILLS[rl.skill]&&!ABIL[rl.skill])rl.skill=AB.find(k=>String(rl.skill).toLowerCase().startsWith(k))||'athletics';if(rl.skill){const d=d20(h,o.duo?1:Math.sign(rl.adv||0)||(C(u,'poisoned')||C(u,'frightened')?-1:0)),m=o.duo?Math.max(R.skillMod(h,rl.skill),R.skillMod(g.heroes[o.duo],rl.skill)):R.skillMod(h,rl.skill);ok=d.v===20||d.v!==1&&d.v+m>=dc;g.emit({t:'roll',who:u.id,label:rl.label||'Проверка',rolls:d.r,pick:d.v,mod:m,total:d.v+m,dc,ok,crit:d.v===20?1:0,fumble:d.v===1?1:0});
    if(d.v===20||d.v===1)g.moment(d.v===20?'Гениальная импровизация':'План был надёжный',`${h.name}: «${text}». ${ok?rl.success:rl.fail}`,u.id)}
  g.say({k:'dm',text:ok?rl.success||'Получилось.':rl.fail||'Не вышло.'});
  if(ok&&t){const dice=fr?{small:'1d4',medium:'1d6',big:'2d6'}[rl.damage]:o.duo?{small:'2d8',medium:'3d8',big:'4d10'}[rl.damage]||'2d8':{small:'1d10',medium:'2d10',big:'4d10'}[rl.damage];const T=rl.area&&!fr?f.slice(0,3):[t];if(dice)for(const x of T)dmg(g,x,roll(dice).t,DTYPES[rl.dtype]?rl.dtype:'bludgeoning',{src:u.id});const cd=['prone','restrained','frightened','poisoned','stunned'].includes(rl.condition)?rl.condition:null;if(cd)for(const x of T)if(x.hp>0)add(x,cd,cd==='stunned'?{till:'src',src:u.id}:cd==='restrained'?{act:'str',dc:12}:cd==='prone'?{}:{n:2})
    if(rl.advantage)add(u,'helped')}
  else if(!ok&&rl.backfire==='prone')add(u,'prone');else if(!ok&&rl.backfire==='damage')dmg(g,u,rnd(6),'bludgeoning',{});
  if(checkEnd(g))return;if(h.hp<=0){endTurn(g,u);next(g)}}
// ---------- автопилот ----------
export function autoHero(g,h){const u=g.combat.units[h.id];const go=a=>act2(g,h,a);let n=0;
  while(n++<8&&g.combat&&g.combat.phase==='fight'&&foes(g).length&&h.hp>0){const L=actions(g,h).filter(a=>!a.off);const f=foes(g).filter(x=>!C(x,'asleep')).concat(foes(g).filter(x=>C(x,'asleep'))).sort((a,b)=>C(a,'asleep')-C(b,'asleep')||a.hp-b.hp);const low=allies(g).filter(x=>hero(g,x).hp<=0&&!hero(g,x).dead)[0]||allies(g).find(x=>hero(g,x).hp<R.maxHp(hero(g,x))*.3);
    const S=k=>L.find(a=>a.sp===k),F=k=>L.find(a=>a.id===k);let a=null;
    if(low){const x=S('healword')||S('cure')||F('lay')||L.find(a=>a.k==='potion');if(x)a={...x,targets:[low.id]}}
    if(!a&&h.hp<R.maxHp(h)*.5&&F('wind'))a=F('wind');if(!a&&F('rage'))a=F('rage');
    if(!a&&!h.conc&&S('bless')&&g.combat.round===1)a={...S('bless'),targets:allies(g).map(x=>x.id).slice(0,3)};if(!a&&S('spiritweapon')&&!u.spirit)a={...S('spiritweapon'),targets:[f[0].id]};if(!a&&F('spirit'))a={...F('spirit'),targets:[f[0].id]};
    if(!a&&!h.conc&&S('mark'))a={...S('mark'),targets:[f[0].id]};
    if(!a&&f.length>=3){const x=S('fireball')||S('lbolt')||S('shatter')||S('sleep')||S('burning');if(x)a={...x,targets:f.map(y=>y.id)}}
    if(!a&&u.t.a&&f[0]&&(MON[f[0].base].cr>=1||f.length>2)){const x=S('scorching')||S('guidingbolt')||S('missile');if(x)a={...x,targets:[f[0].id]}}
    if(!a){const sc=x=>{if(x.k!=='attack'&&!(x.k==='cast'&&x.lv===0&&x.dm))return-1;const m=/(\d+)d(\d+)([+-]\d+)?/.exec(x.dm||'')||[0,1,1,0];const avg=m[1]*(+m[2]+1)/2+(+m[3]||0);return avg*(x.hit!=null?chance(g,u,f[0],x.hit,{r:x.r,str:x.str}):60)*(x.k==='attack'&&has(h,'extra')?1.9:1)};const b=[...L].sort((x,y)=>sc(y)-sc(x))[0];if(b&&sc(b)>0)a={...b,targets:[f[0].id]}}
    if(!a)for(const k of['flurry','bonusfist','frenzy','surge'])if(F(k)){a={...F(k),targets:[f[0].id]};break}
    if(!a)break;if(a.targets)a.targets=a.targets.slice(0,a.max||1);go(a)}}
function act2(g,h,a){const n=noNext;noNext=1;try{act(g,h,{k:a.k,w:a.w,sp:a.sp,id:a.id,targets:a.targets})}finally{noNext=n}}

// обычное действие с наградой за описание
export function stunt(g,h,a,b){const u=cur(g);if(!u||u.id!==h.id)return;if(b.adv>0)add(u,'helped');else if(b.adv<0)add(u,'helpless',{till:'end'});u.st={hit:b.hit||0,dmg:b.dmg||null};act(g,h,a);u.st=null;if(b.adv>0)rm(u,'helped')}
// переговоры с боссом
export function parley(g,h,rl){const c=g.combat,u=cur(g);if(!u||u.id!==h.id||!u.t.a||h.hp<=0)return;u.t.a=0;const b=foes(g).find(f=>f.boss);if(!b)return;const sk=['persuasion','deception','intimidation','performance','insight'].includes(rl.skill)?rl.skill:'persuasion',dc=Math.max(10,Math.min(25,(rl.dc||16)-(b.phi?1:0)-(b.hp<b.max/2?1:0)));const d=d20(h,Math.sign(rl.adv||0)),m=R.skillMod(h,sk),ok=d.v===20||d.v!==1&&d.v+m>=dc;
  g.emit({t:'roll',who:u.id,label:'Переговоры',rolls:d.r,pick:d.v,mod:m,total:d.v+m,dc,ok,crit:d.v===20?1:0,fumble:d.v===1?1:0});if(rl.reply||rl.refuse)g.say({k:'npc',who:b.name,voice:b.voice||'monster',foe:b.base,text:ok?rl.reply||rl.refuse:rl.refuse||rl.reply,bt:1});
  if(ok&&(rl.outcome==='truce'||d.v===20)){c.deal=String(rl.terms||rl.reply||'').slice(0,300);return finish(g,'truce')}
  if(ok&&rl.outcome!=='refuse'){add(b,'frightened',{n:2});say(g,`${b.name} колеблется.`)}else say(g,`${b.name} не согласен.`)}
