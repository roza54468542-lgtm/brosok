// Игра на стороне ведущего: единственный источник правды
import * as K from './combat.js';import * as R from './rules.js';import * as DM from './dm.js';import * as ST from './story.js';
import {ITEMS,SKILLS,ABIL,SPELLS,CLASSES,RACES,XPL,MON} from './data.js';
export const CFG={len:'evening',tones:['Юмор и стёб','Эпик'],wish:'',lvl:'story',start:1,death:'soft',diff:'medium',swear:'some',taboo:'',cast:'new',seats:2};
export function fresh(code,host){return{v:1,code,host,phase:'lobby',cfg:{...CFG,tones:[...CFG.tones]},heroes:{},players:{},scene:{place:'',art:'tavern',mood:'calm',night:true,safe:true},log:[],lid:0,ev:[],eid:0,prompt:null,acts:{},combat:null,stash:{gold:0,items:[]},album:[],story:{bible:null,chron:[],turn:0},secrets:{},pause:null,vote:null,ai:''}}
export class Game{
 constructor(S,o){this.S=S;this.o=o;this.busy=0}// o: ask(sys,user,schema,big)|null, change(), image(prompt,kind), legacy[], onEnd(leg)
 get heroes(){return this.S.heroes}get combat(){return this.S.combat}set combat(v){this.S.combat=v}
 get cfg(){return{...this.S.cfg,diff:this.S.diff||this.S.cfg.diff}}
 auto(h){return!!(h.ai||h.gone)}
 emit(e){e.id=++this.S.eid;this.S.ev.push(e);if(this.S.ev.length>90)this.S.ev.splice(0,this.S.ev.length-90)}
 say(l){l.id=++this.S.lid;this.S.log.push(l);if(this.S.log.length>160)this.S.log.splice(0,this.S.log.length-160);this.emit({t:'log',l:l.id});return l}
 done(){this.o.change()}
 moment(title,text,who){this.S.album.push({title,text,who:who||null,place:this.S.scene.place,art:this.S.scene.art,img:this.S.scene.img||null,at:Date.now()});if(this.S.album.length>60)this.S.album.shift()}
 flair(k,s,t,label){const a=K.name(this,s),b=t?K.name(this,t):'';const l=this.say({k:'dm',text:ST.flair(k,a,b),flair:1});
  if(k!=='kill'){this.moment(k==='crit'?`Критический удар: ${a}`:`Единица: ${a}`,l.text,s.kind==='hero'?s.id:t?.id);
   if(this.o.ask&&s.kind==='hero'&&!this.fl){this.fl=1;const m=this.S.album[this.S.album.length-1];this.o.ask(DM.rules(this.S),`В бою «${this.S.combat?.title}» ${a} (${label}) ${k==='crit'?'выбросил 20 против':'выбросил 1 против'} «${b}». Опиши это одной-двумя смешными фразами до 35 слов. Без цифр.`,DM.FLAIR).then(r=>{if(r?.text){const nl=this.say({k:'dm',text:String(r.text).slice(0,400),flair:1});m.text=nl.text;this.done()}}).catch(()=>{}).finally(()=>setTimeout(()=>this.fl=0,20000))}}}
 live(){return Object.values(this.heroes).filter(h=>!h.dead&&!h.gone)}
 humans(){return this.live().filter(h=>!this.auto(h))}
 byName(n){n=(n||'').toLowerCase();return this.live().find(h=>h.name.toLowerCase()===n)||this.live().find(h=>n.includes(h.name.toLowerCase())||h.name.toLowerCase().includes(n)&&n)}
 // ---------- входящие действия ----------
 async do(uid,a){const S=this.S,host=uid===S.host,h=a.hero&&S.heroes[a.hero];const mine=h&&(h.owner===uid||(h.ai&&host));
  try{
  if(a.k==='join'){S.players[uid]={name:String(a.name||'Игрок').slice(0,24),on:true};return this.done()}
  if(a.k==='pausepick'&&S.pause)return this.pausePick(a.v);
  if(S.pause&&a.k!=='join')return;
  if(S.phase==='lobby'){
   if(a.k==='cfg'&&host)Object.assign(S.cfg,a.v);
   else if(a.k==='sethero'){const x=a.h;if(!x||!CLASSES[x.cls]||!RACES[x.race])return;for(const k in S.heroes)if(S.heroes[k].owner===uid&&!S.heroes[k].ai&&!a.extra)delete S.heroes[k];x.owner=uid;x.ai=false;x.gone=0;x.dead=0;x.name=String(x.name).slice(0,28);if(S.cfg.cast==='new'||!x.vet){const y=R.build(x.src||x);Object.assign(y,{owner:uid,id:x.id});for(let i=1;i<S.cfg.start;i++)R.levelUp(y);R.longRest(y);S.heroes[x.id]=y}else{R.longRest(x);S.heroes[x.id]=x}}
   else if(a.k==='addai'&&Object.keys(S.heroes).length<6){const used=Object.values(S.heroes).map(x=>x.cls);const c=a.cls||['cleric','fighter','rogue','wizard','ranger','paladin','bard'].find(x=>!used.includes(x))||'fighter';const nm=Object.values(S.heroes).map(x=>x.name);let y=R.build({cls:c,race:R.pick(Object.keys(RACES))});while(nm.includes(y.name))y=R.build({cls:c,race:y.race});for(let i=1;i<S.cfg.start;i++)R.levelUp(y);R.longRest(y);y.ai=1;y.owner=uid;y.lore=R.pick(['Должен денег половине королевства и очень этим гордится.','Молчит о прошлом так громко, что все уже догадались.','Уверен, что его преследует гусь.','Ищет сестру, которая совсем не хочет найтись.','Записывает всё в дневник, даже то, чего не было.']);S.heroes[y.id]=y}
   else if(a.k==='rmhero'&&h&&(mine||host))delete S.heroes[a.hero];
   else if(a.k==='start'&&host&&Object.keys(S.heroes).length)return this.begin();
   return this.done()}
  if(a.k==='retry'&&S.prompt?.k==='error'){const x=S.last;if(x)return this.call(x)}
  if(a.k==='offline'&&S.prompt?.k==='error'&&host){this.offOnce=1;const x=S.last;if(x)return this.call(x)}
  if(a.k==='tog'&&mine){h.tog={...h.tog,[a.id]:a.v};return this.done()}
  if(a.k==='level'&&mine&&!S.combat&&R.canLevel(h,S.cfg.lvl)){R.levelUp(h,a.ch||{});this.say({k:'sys',text:`${h.name} получает ${h.lvl} уровень.`});this.emit({t:'banner',text:`${h.name}: уровень ${h.lvl}`,sub:'',sfx:'win'});return this.done()}
  if(a.k==='item'&&mine)return this.item(h,a);
  if(a.k==='take'&&mine&&!S.combat){const i=S.stash.items.indexOf(a.it);if(i>=0){S.stash.items.splice(i,1);h.inv.push(a.it);this.say({k:'sys',text:`${h.name} забирает: ${ITEMS[a.it].n}.`})}return this.done()}
  if(a.k==='death'||a.k==='c'){if(!S.combat||!mine||this.busy)return;K.act(this,h,a.k==='death'?{k:'death'}:a.a);return this.done()}
  if(a.k==='improv'&&mine)return this.improv(h,String(a.text||'').slice(0,300));
  if(S.combat)return;
  if(a.k==='act'&&mine&&S.prompt?.k==='act'&&!h.dead){const t=String(a.text||'').trim().slice(0,600)||'—';S.acts[h.id]=t;if(t!=='—')this.say({k:'player',who:h.name,hid:h.id,text:t});if(this.humans().every(x=>S.acts[x.id])||a.force)return this.resolve();return this.done()}
  if(a.k==='force'&&S.prompt?.k==='act'&&Object.values(S.acts).some(x=>x!=='—'))return this.resolve();
  if(a.k==='roll'&&S.prompt?.k==='check'&&mine){this.check(S.prompt.list.find(c=>c.id===a.id&&c.hero===h.id));return this.afterChecks()}
  if(a.k==='vote'&&S.vote){S.vote.v[uid]=a.i;return this.tally()}
  if(a.k==='propose'&&S.prompt?.k==='act'&&!S.vote){const op=(a.options||[]).map(x=>String(x).trim().slice(0,80)).filter(Boolean).slice(0,4);if(op.length>1)this.vote(String(a.q||'Что делаем?').slice(0,120),op,'player');return this.done()}
  if(a.k==='rest'&&S.prompt?.k==='act'&&!S.vote){this.vote(a.long?'Разбить лагерь до утра?':'Сделать привал на час?',['Да','Нет'],a.long?'long':'short');return this.tally(1)}
  if(a.k==='heal'&&mine)return this.healOut(h,a);
  if(a.k==='spell'&&mine&&S.prompt?.k==='act'){const s=SPELLS[a.sp];if(!s||!R.spellsOf(h).includes(a.sp))return;if(s.l){const i=h.slots.findIndex((x,i)=>i>=s.l-1&&x>0);if(i<0)return;h.slots[i]--}if(a.sp==='magearmor')h.mageArmor=1;if(a.sp==='invis')h.invisible=1;this.say({k:'player',who:h.name,hid:h.id,text:`Колдует «${s.n}». ${a.text||''}`.trim()});S.acts[h.id]=`колдует «${s.n}» (${s.d}). ${a.text||''}`;this.emit({t:'cast',who:h.id,sp:a.sp,text:s.n});if(this.humans().every(x=>S.acts[x.id]))return this.resolve();return this.done()}
  if(a.k==='finish'&&host)return this.end();
  }catch(e){console.error(e);this.done()}}
 // ---------- начало ----------
 async begin(){const S=this.S;S.phase='play';S.diff=S.cfg.diff==='ai'?R.pick(['easy','medium','medium','hard']):S.cfg.diff;S.stash.gold=0;this.say({k:'sys',text:'Мастер раскладывает карты…'});return this.call({kind:'bible'})}
 async ask(sys,user,schema,big){return this.o.ask(sys,user,schema,big)}
 async call(inp){const S=this.S;S.last=inp;this.busy=1;S.prompt={k:'think',big:inp.kind==='bible'};this.done();const off=!this.o.ask||this.offOnce;
  try{if(inp.kind==='bible'){let b=off?ST.bible(S):await this.ask(DM.rules(S),DM.biblePrompt(S,this.o.legacy||[]),DM.BIBLE,true);S.story.bible=b;S.story.title=String(b.title||'Приключение').slice(0,80);S.secrets={};for(const s of b.secrets||[]){const h=this.byName(s.hero);if(h&&s.goal)S.secrets[h.id]={goal:String(s.goal),hint:String(s.hint||''),done:0}}
     this.emit({t:'banner',text:S.story.title,sub:'Приключение начинается',sfx:'battle'});this.busy=0;return this.call({kind:'start',text:'Начало истории. Представь мир и место, собери героев вместе и сразу дай крючок.'})}
   if(inp.kind==='legacy'){const r=off?{beats:[],summary:S.story.chron.slice(-3).join('. '),npcs:[],echoes:[],legends:this.live().map(h=>({hero:h.name,legend:h.lore||'герой этой истории'}))}:await this.ask(DM.rules(S),DM.turnPrompt(S,'Игра окончена. Напиши эпилог (beats, 2–4 реплики: что стало с миром и каждым героем). Затем summary истории в 3 фразах, npcs: кто может вернуться, echoes: последствия и внутренние шутки, legends: какой легендой станет каждый герой.'),DM.LEGACY,true);
     for(const b of(r.beats||[]).slice(0,5))this.beat(b);const leg={title:S.story.title,summary:r.summary||'',npcs:r.npcs||[],echoes:r.echoes||[],legends:r.legends||[],album:S.album.slice(-12),at:Date.now(),code:S.code};S.legacy=leg;S.phase='end';S.prompt=null;this.busy=0;this.o.onEnd?.(leg);return this.done()}
   let r=off?ST.turn(S,inp):await this.ask(DM.rules(S),DM.turnPrompt(S,inp.text),DM.TURN);this.offOnce=0;this.busy=0;S.story.turn++;this.apply(r)}
  catch(e){console.warn(e);this.busy=0;S.prompt={k:'error',text:e.message||'Что-то пошло не так.'};this.done()}}
 beat(b){const m=!b.who||/^мастер$/i.test(b.who);this.say({k:m?'dm':'npc',who:m?null:String(b.who).slice(0,40),voice:b.voice||'master',text:String(b.text||'').slice(0,900)})}
 apply(r){const S=this.S;if(r.scene){const o=S.scene;const nw=r.scene.place!==o.place;S.scene={place:String(r.scene.place||o.place).slice(0,60),art:DM.ARTS[r.scene.art]?r.scene.art:o.art,mood:r.scene.mood||'calm',night:!!r.scene.night,safe:!!r.scene.safe,img:nw?null:o.img,seed:nw?R.rnd(9999):o.seed||1};if(nw&&r.scene.picture)this.o.image?.(r.scene.picture,'scene').then(id=>{if(id&&S.scene.place===String(r.scene.place).slice(0,60)){S.scene.img=id;this.done()}}).catch(()=>{})}
  for(const b of(r.beats||[]).slice(0,8))if(b?.text)this.beat(b);
  if(r.note)S.story.chron.push(String(r.note).slice(0,240));if(r.moment?.title)this.moment(String(r.moment.title).slice(0,80),String(r.moment.text||''));
  for(const n of r.secretsDone||[]){const h=this.byName(n);const s=h&&S.secrets[h.id];if(s&&!s.done){s.done=1;this.xp(h,.2);this.moment(`Тайная цель: ${h.name}`,s.goal,h.id);this.say({k:'sys',text:`${h.name} загадочно улыбается: тайная цель выполнена.`})}}
  if(r.loot){const g=Math.max(0,Math.min(500*Math.max(...this.live().map(h=>h.lvl),1),r.loot.gold|0));const it=(r.loot.items||[]).filter(i=>ITEMS[i]).slice(0,6);if(g){S.stash.gold+=g;this.say({k:'loot',text:`Найдено золота: ${g}`})}if(it.length){S.stash.items.push(...it);this.say({k:'loot',text:`Добыча: ${it.map(i=>ITEMS[i].n).join(', ')}`})}}
  this.award(r.award);S.acts={};S.vote=null;
  if(r.ask==='check'){const l=[];for(const c of r.checks||[]){const h=this.byName(c.hero);const sk=SKILLS[c.skill]||ABIL[c.skill]?c.skill:ST.guess(c.why);if(h&&l.length<6)l.push({id:l.length+1,hero:h.id,skill:sk,dc:Math.max(5,Math.min(25,c.dc||12)),adv:Math.sign(c.adv||0),why:String(c.why||'').slice(0,140)})}
   if(l.length){S.prompt={k:'check',list:l};for(const c of l)if(this.auto(S.heroes[c.hero]))this.check(c);return this.afterChecks()}}
  if(r.ask==='combat'&&r.combat?.enemies?.length&&this.live().some(h=>h.hp>0)){S.prompt=null;const en=r.combat.enemies.slice(0,5).map(e=>({base:e.base,name:String(e.name||'').slice(0,32),count:e.count,look:String(e.look||'').slice(0,160)}));K.start(this,en,{title:String(r.combat.title||'Бой').slice(0,60),diff:S.diff});this.paint();return this.done()}
  if(r.ask==='vote'&&r.vote?.options?.length>1){S.prompt={k:'act'};this.vote(String(r.vote.q||'Что делаем?'),r.vote.options.slice(0,4).map(x=>String(x).slice(0,90)),'dm');return this.done()}
  if(r.ask==='end'){S.prompt={k:'finale'};this.done();return this.end()}
  S.prompt={k:'act'};this.done()}
 paint(){const seen={};for(const u of Object.values(this.combat.units))if(u.kind==='foe'&&u.look){const k=u.base+u.look;seen[k]??=this.o.image?.(u.look,'foe');seen[k]?.then?.(id=>{if(id&&this.combat){u.img=id;this.done()}}).catch(()=>{})}}
 xp(h,part){const L=h.lvl;if(L<5&&this.S.cfg.lvl==='xp')h.xp+=Math.round((XPL[L]-XPL[L-1])*part)}
 award(a){if(!a||a==='none')return;for(const h of this.live()){if(this.S.cfg.lvl==='xp')this.xp(h,{small:.08,big:.2,milestone:.35}[a]||0);else if(a==='milestone'&&h.lvl<5)h.pend=(h.pend||0)+1}this.autoLevel()}
 autoLevel(){for(const h of this.live())if(this.auto(h))while(R.canLevel(h,this.S.cfg.lvl))R.levelUp(h)}
 // ---------- ход вне боя ----------
 resolve(){const S=this.S;const acts=this.live().map(h=>({hero:h.name,text:S.acts[h.id]||(this.auto(h)?'(ведёт ИИ, реши сам)':'—')}));return this.call({kind:'acts',acts,text:'Действия героев:\n'+acts.map(a=>`${a.hero}: ${a.text==='—'?'ждёт и наблюдает':a.text}`).join('\n')})}
 check(c){if(!c||c.res)return;const h=this.S.heroes[c.hero];const d=K.d20(h,c.adv+(c.skill==='survival'&&R.has(h,'explorer')?1:0));let m=R.skillMod(h,c.skill),t=d.v+m;if(h.insp&&t<c.dc&&c.dc-t<=h.insp){const x=R.rnd(h.insp);m+=x;t+=x;h.insp=0}const nm=SKILLS[c.skill]?.[0]||ABIL[c.skill];c.res={v:d.v,t,ok:t>=c.dc};this.emit({t:'roll',who:h.id,label:nm,sub:c.why,rolls:d.r,pick:d.v,mod:m,total:t,dc:c.dc,ok:c.res.ok,crit:d.v===20?1:0,fumble:d.v===1?1:0});this.say({k:'roll',who:h.name,text:`${nm}: ${t} против ${c.dc}, ${c.res.ok?'успех':'провал'}${d.v===20?', выпало 20!':d.v===1?', выпала 1…':''}`,ok:c.res.ok})}
 afterChecks(){const l=this.S.prompt.list;if(!l.every(c=>c.res))return this.done();const rs=l.map(c=>({hero:this.S.heroes[c.hero].name,...c.res,skill:c.skill,why:c.why}));return this.call({kind:'checks',results:rs,text:'Результаты проверок: '+rs.map(r=>`${r.hero}, ${SKILLS[r.skill]?.[0]||ABIL[r.skill]} (${r.why}): ${r.v===20?'ТРИУМФ, выпало 20':r.v===1?'ПОЗОР, выпала 1, обыграй смешно':r.ok?'успех':'провал'}`).join('; ')})}
 vote(q,options,src){this.S.vote={q,options,v:{},src}}
 tally(quiet){const S=this.S,v=S.vote;const on=Object.keys(S.players).filter(p=>S.players[p].on&&this.humans().some(h=>h.owner===p));if(!on.every(p=>v.v[p]!=null))return this.done();const n=v.options.map((_,i)=>on.filter(p=>v.v[p]===i).length),mx=Math.max(...n),top=n.map((x,i)=>x===mx?i:-1).filter(i=>i>=0);let w=top[0];if(top.length>1){w=R.pick(top);this.say({k:'sys',text:'Голоса разделились. Решил жребий.'})}
  S.vote=null;const o=v.options[w];this.say({k:'sys',text:`Группа решила: ${o}.`});if(v.src==='short'||v.src==='long'){if(w)return this.done();return this.rest(v.src==='long')}
  return this.call({kind:'acts',acts:this.live().map(h=>({hero:h.name,text:o})),text:`Группа голосовала: «${v.q}». Выбрали: «${o}».`})}
 rest(long){const S=this.S;if(long&&!S.scene.safe){this.say({k:'sys',text:'Здесь слишком опасно, чтобы спать до утра.'});return this.done()}for(const h of this.live()){h.invisible=0;if(long)R.longRest(h);else{const x=R.shortRest(h,this.live().some(b=>R.has(b,'song')));if(x)this.emit({t:'heal',tgt:h.id,n:x,hp:h.hp})}}this.say({k:'sys',text:long?'Ночь проходит. Силы восстановлены.':'Час привала. Раны перевязаны.'});return this.call({kind:'rest',text:long?'Группа выспалась до утра и полностью отдохнула. Опиши ночь коротко, можно со странным сном или ночным разговором.':'Группа сделала привал на час. Опиши короткую сцену у костра.'})}
 healOut(h,a){const S=this.S,t=S.heroes[a.target];if(!t||t.dead||t.gone||h.dead||h.hp<=0&&a.how!=='x')return;const mx=R.maxHp(t);let n=0;if(a.how==='potion'){const i=h.inv.findIndex(x=>ITEMS[x]?.k==='p');if(i<0)return;n=R.roll(ITEMS[h.inv[i]].heal).t;h.inv.splice(i,1)}else if(a.how==='lay'){n=Math.min(h.res.lay||0,mx-t.hp);h.res.lay-=n}else{if(!R.spellsOf(h).includes('cure'))return;const i=h.slots.findIndex(x=>x>0);if(i<0)return;h.slots[i]--;n=R.roll(`${i+1}d8`).t+R.castMod(h)+(R.has(h,'life')?3+i:0)}t.hp=Math.min(mx,t.hp+n);this.emit({t:'heal',tgt:t.id,n,hp:t.hp});this.say({k:'sys',text:`${h.name} лечит: ${t.name}, +${n}.`});this.done()}
 item(h,a){const S=this.S,i=h.inv.indexOf(a.it),it=ITEMS[a.it];if(i<0||!it)return;if(a.do==='equip'&&!(S.combat&&it.k==='a')){if(it.k==='w'){if(h.eq.w===a.it)return;h.eq.w2=h.eq.w;h.eq.w=a.it}else if(it.k==='a'&&R.canWear(h,a.it))h.eq.a=h.eq.a===a.it?null:a.it;else if(it.k==='s'&&R.canWear(h,a.it))h.eq.s=h.eq.s===a.it?null:a.it;else if(it.k==='r')h.eq.r=h.eq.r===a.it?null:a.it}
  if(a.do==='give'&&S.heroes[a.to]&&a.to!==h.id&&!S.combat){h.inv.splice(i,1);S.heroes[a.to].inv.push(a.it);if(!h.inv.includes(a.it))for(const k in h.eq)if(h.eq[k]===a.it)h.eq[k]=null;this.say({k:'sys',text:`${h.name} отдаёт ${it.n}: ${S.heroes[a.to].name}.`})}
  if(a.do==='revive'&&it.spell==='revivify'){const d=Object.values(S.heroes).find(x=>x.dead&&!x.gone);if(d){h.inv.splice(i,1);d.dead=0;d.hp=1;this.say({k:'sys',text:`${d.name} возвращается к жизни!`})}}
  this.done()}
 async improv(h,text){const S=this.S,u=K.cur(this);if(!u||u.id!==h.id||!u.t.a||this.busy||!text)return;this.busy=1;S.thinking=1;this.say({k:'player',who:h.name,hid:h.id,text});this.done();const f=K.foes(this);let r;try{r=this.o.ask?await this.ask(DM.rules(S),`Бой «${S.combat.title}», место: ${S.scene.place}. Враги: ${f.map(x=>`${x.name} (${MON[x.base].n})`).join(', ')}. ${h.name} (${CLASSES[h.cls].n}) хочет: «${text}».
Рассуди честно и щедро к смешным идеям. Назначь одну проверку (skill, dc), цель target (точное имя врага), силу: damage small, medium или big (big только для огромных опасностей окружения). success и fail: по 1–2 живые смешные фразы, без цифр. Если действие невозможно, поставь dc 25.`,DM.RULING):ST.ruling(text,f)}catch{r=ST.ruling(text,f)}
  this.busy=0;S.thinking=0;if(S.combat&&!S.pause)K.improvise(this,h,text,r);this.done()}
 onCombatEnd(res,c){const S=this.S;const live=this.live();if(res==='win'){if(S.cfg.lvl==='xp'){const n=Math.floor(c.xp/Math.max(1,live.length));for(const h of live)if(h.lvl<5)h.xp+=n;this.say({k:'loot',text:`Опыт каждому: ${n}`})}}
  else for(const h of live){h.hp=1;h.ds=null}
  const fell=Object.values(S.heroes).filter(h=>h.dead&&!h.gone&&c.units[h.id]&&!h.buried);if(S.cfg.death==='soft'&&fell.length)for(const h of fell){h.dead=0;h.hp=1;const p=Math.floor((S.stash.gold+h.gold)/2);S.stash.gold=Math.max(0,S.stash.gold-p);this.say({k:'sys',text:`${h.name} вырван у смерти. Цена: ${p} золота и новый шрам.`})}else for(const h of fell)h.buried=1;
  this.autoLevel();const units=c.units;const sum=`Бой «${c.title}» окончен: ${res==='win'?'герои победили':'герои проиграли и потеряли сознание, но живы: плен, спасение или иной поворот'}. Раунды: ${c.round}. ${fell.length?'Пали: '+fell.map(h=>h.name+(S.cfg.death==='soft'?' (чудом возвращён к жизни)':'')).join(', ')+'.':''} Враги: ${Object.values(units).filter(u=>u.kind==='foe').map(u=>u.name).join(', ')}. Опиши последствия и продолжи историю.`;
  S.combat=null;S.prompt={k:'think'};if(!this.live().length){this.say({k:'dm',text:'Последний огонёк гаснет. Но истории живут дольше своих героев.'});this.done();return void setTimeout(()=>this.end(),0)}
  setTimeout(()=>this.call({kind:'combat',res,text:sum}),0)}
 end(){return this.call({kind:'legacy'})}
 // ---------- связь ----------
 presence(uid,on){const S=this.S,p=S.players[uid];if(!p||p.on===on)return;p.on=on;if(S.phase==='play'){const hs=Object.values(S.heroes).filter(h=>h.owner===uid&&!h.gone&&!h.dead);if(on){for(const h of hs)if(h.ai===2)h.ai=false;if(S.pause?.uid===uid)S.pause=null}else if(uid!==S.host&&hs.some(h=>!h.ai))S.pause={uid,name:p.name,heroes:hs.filter(h=>!h.ai).map(h=>h.name)}}this.done()}
 pausePick(v){const S=this.S,p=S.pause;if(v==='wait'){p.wait=1;return this.done()}for(const h of Object.values(S.heroes))if(h.owner===p.uid&&!h.ai){if(v==='leave'){h.gone=1;this.say({k:'sys',text:`${h.name} уходит своей дорогой.`})}else{h.ai=2;this.say({k:'sys',text:`${h.name} теперь под управлением ИИ.`})}}
  S.pause=null;const c=S.combat;if(c){if(c.phase==='init'){for(const h of Object.values(S.heroes)){const u=c.units[h.id];if(!u)continue;if(h.gone){delete c.units[h.id]}else if(this.auto(h))K.initRoll(this,h.id)}if(c.phase==='init'&&K.allies(this).length&&K.allies(this).every(x=>x.ini!=null)){const u=K.allies(this)[0],o=u.ini;u.ini=null;K.initRoll(this,u.id)}}else{const u=K.cur(this);if(u&&u.kind==='hero'&&this.auto(S.heroes[u.id])){const h=S.heroes[u.id];if(!h.gone&&h.hp>0)K.autoHero(this,h);if(S.combat===c&&c.phase==='fight')K.next(this)}}return this.done()}
  if(S.prompt?.k==='check'){for(const x of S.prompt.list)if(!x.res&&this.auto(S.heroes[x.hero]))this.check(x);return this.afterChecks()}
  if(S.vote)return this.tally();if(S.prompt?.k==='act'&&this.humans().length&&this.humans().every(x=>S.acts[x.id]))return this.resolve();return this.done()}
}
