import {FOOD} from './seeds.js';
// Вселенная компании: один мир, сверхцели пирамидой, старые знакомые и память о делах
export const blank=()=>({rev:0,world:null,sessions:[],chars:[],facts:[],goals:[],regions:[]});
export const SPAN=l=>4*2**(l-1);// сколько партий держится цель уровня l
const lo=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[«»"']/g,'').trim();
export const same=(a,b)=>{a=lo(a);b=lo(b);return!!a&&!!b&&(a===b||a.length>3&&b.length>3&&(b.split(/\s+/).includes(a)||a.split(/\s+/).includes(b)||a.includes(b)||b.includes(a)))};
export const open=u=>(u.goals||[]).filter(g=>!g.done);
export const top=u=>Math.max(1,...(u.goals||[]).filter(g=>!g.done).map(g=>g.lvl));
// план на следующую партию: какие цели завести и какие завершить
export function plan(u){const n=u.sessions.length+1,T=top(u),need=[],fin=[];for(let l=1;l<=T;l++){if(!open(u).some(g=>g.lvl===l))need.push(l);if(n%SPAN(l)===0)fin.push(l)}return{n,need,fin,top:T,i:(n-1)%4+1}}
export const progress=(u,g)=>{const n=u.sessions.length;return Math.min(SPAN(g.lvl),Math.max(0,n-(g.from||0)+(g.base||0)))};
// если ни одна партия не доиграна, мир и сверхцели от брошенных попыток не наследуем; «съедобные» цели, к которым ещё не подступались, тоже
const fd=t=>(String(t||'').match(FOOD)||[]).length;
export function clean(u,wish){if((wish||'').match(FOOD))return;if(!u.sessions.length){u.world=null;u.goals=[];return}u.goals=u.goals.filter(g=>g.done||g.from<u.sessions.length||!fd(g.goal+' '+g.secret));if(fd(u.world)>1)u.world=null}
export function brief(u,surprise){const p=plan(u);const L=[];if(u.world)L.push(`ОБЩИЙ МИР всех историй: ${u.world}. Прошлые края: ${u.regions.slice(-12).join(', ')||'нет'}.`);else L.push('Это первая история большого общего мира. Придумай мир, который выдержит десятки историй в разных краях, и опиши его в universe.');
 if(u.sessions.length)L.push('ПРОШЛЫЕ ИСТОРИИ: '+u.sessions.slice(-7).map(s=>fd(s.title+s.summary)>1?`история в краю ${s.region||'где-то'} завершена`:`«${s.title}» (${s.region||'где-то'}): ${s.summary}`).join(' | '));
 if(u.facts.length)L.push('МИР ПОМНИТ: '+u.facts.filter(f=>!fd(f.text)).slice(-22).map(f=>f.text).join('; ')+'. Пусть это всплывает к месту: долг просят вернуть, шутку вспоминают, слава идёт впереди.');
 if(u.chars.length)L.push(surprise?`ЗНАКОМЫЕ: ${u.chars.filter(c=>c.status!=='dead').slice(-14).map(c=>`${c.name} (${c.role||''}; ${c.bond||''})`).join('; ')}. В этой истории верни одного или двух как сюрприз: впиши в returning точное имя и роль (ally, enemy или meet). Не объявляй их заранее.`:'Старых знакомых сейчас не возвращай, можно лишь упомянуть. returning оставь пустым.');
 const g=open(u);if(g.length)L.push('СВЕРХЦЕЛИ: '+g.map(x=>`уровень ${x.lvl}: ${x.goal} (тайна мастера: ${x.secret})`).join(' | '));
 if(p.need.length)L.push(`Придумай новые сверхцели в goals, уровни: ${p.need.join(', ')}. Уровень 1 тянется 4 партии, каждый следующий вдвое дольше, и цель повыше складывается из двух целей пониже. goal: конкретно, что нужно найти, остановить или доказать. secret: правда, которую герои узнают только в финале.${p.top>1&&p.need.includes(1)?' Новая цель уровня 1 должна быть другой половиной цели уровнем выше.':''}`);
 L.push(p.fin.length?`ЭТО ФИНАЛЬНАЯ ПАРТИЯ для сверхцелей уровня ${p.fin.join(', ')}: к концу истории они раскрываются и решаются, на это уходит вся последняя глава.`:`Сейчас партия ${p.i} из 4 текущей сверхцели. Сама история самостоятельная, а сверхцели посвящена ровно ОДНА важная сцена с новой зацепкой. Опиши её в key.`);return L.join('\n')}
export function begin(u,b){const p=plan(u);u.world??=String(b.universe||b.world||'').slice(0,600);for(const l of p.need){const g=(b.goals||[]).find(x=>+x.lvl===l)||(l===1&&(b.goals||[])[0]);if(g?.goal)u.goals.push({lvl:l,goal:String(g.goal).slice(0,240),secret:String(g.secret||'').slice(0,400),from:u.sessions.length})}return p}
export function finish(u,leg,p){const n=u.sessions.length+1;u.sessions.push({title:leg.title,region:leg.region,summary:leg.summary,recap:leg.recap,poster:leg.poster||null,titles:leg.titles||[],teaser:leg.teaser||'',at:Date.now()});if(leg.region&&!u.regions.includes(leg.region))u.regions.push(leg.region);
 let hi=0;for(const g of open(u))if(n%SPAN(g.lvl)===0){g.done=n;g.result=leg.goalDone||'';hi=Math.max(hi,g.lvl)}
 if(hi&&!open(u).length)u.goals.push({lvl:hi+1,goal:String(leg.bigger?.goal||'Найти тех, кто стоял за всем этим').slice(0,240),secret:String(leg.bigger?.secret||'').slice(0,400),from:n,base:n%SPAN(hi+1)});
 for(const f of leg.facts||[])if(f?.text)u.facts.push({k:f.kind,text:String(f.text).slice(0,200),n});u.facts=u.facts.slice(-60);
 for(const c of leg.chars||[]){if(!c?.name)continue;let o=u.chars.find(x=>same(x.name,c.name));if(!o){if(u.chars.length>39)u.chars.shift();o={id:'c'+n+'_'+u.chars.length,name:c.name,meets:[]};u.chars.push(o)}Object.assign(o,{look:c.look||o.look,voice:c.voice||o.voice,vo:c.vo||o.vo,img:c.img||o.img,full:c.full||o.full,role:String(c.role||o.role||'').slice(0,90),bond:String(c.bond||o.bond||'').slice(0,200),status:c.status||o.status||'alive'});o.meets.push({title:leg.title,text:String(c.bond||'').slice(0,200)});o.meets=o.meets.slice(-8)}
 u.rev++;return u}
