// ИИ-мастер: подсказки, формат ответа и поставщики (Gemini, Claude, запасной сюжет)
import {MON,ITEMS,SKILLS,CLASSES,RACES,ABIL} from './data.js';
import {maxHp,armorClass} from './rules.js';
export const ARTS={tavern:'таверна, дом внутри',forest:'лес',crypt:'склеп, подземелье',cave:'пещера',castle:'замок',city:'город, улица',mountain:'горы',swamp:'болото',sea:'море, корабль, берег',desert:'пустыня',temple:'храм',road:'дорога, поле, деревня'};
export const SOUNDS=['rain','storm','wind','crickets','birds','owl','fire','crowd','kitchen','forge','stream','sea','ship','drips','bells','hooves','frogs','wolves','whispers','heartbeat','chains'];
const str={type:'STRING'},int={type:'INTEGER'},arr=i=>({type:'ARRAY',items:i}),obj=(p,r)=>({type:'OBJECT',properties:p,required:r||Object.keys(p)}),en=(...e)=>({type:'STRING',enum:e});
export const TURN=obj({intro:arr(obj({text:str,picture:str})),beats:arr(obj({who:str,voice:en('master','male','female','old','monster','child'),tone:str,text:str},['who','voice','text'])),faces:arr(obj({name:str,look:str})),spots:arr(obj({name:str,kind:en('exit','door','stairs','person','thing','danger')})),discover:arr(str),scene:obj({place:str,art:en(...Object.keys(ARTS)),mood:en('calm','tense','horror','epic','funny'),night:{type:'BOOLEAN'},safe:{type:'BOOLEAN'},picture:str,sounds:arr(en(...SOUNDS))},['place','art','mood','night','safe','picture']),ask:en('act','check','vote','combat','end'),
 checks:arr(obj({hero:str,skill:str,dc:int,adv:int,why:str})),vote:obj({q:str,options:arr(str)}),combat:obj({title:str,enemies:arr(obj({base:str,name:str,count:int,look:str}))}),loot:obj({gold:int,items:arr(str)}),award:en('none','small','big','milestone'),secretsDone:arr(str),note:str,moment:obj({title:str,text:str})},['beats','scene','ask','award','note']);
export const BIBLE=obj({title:str,world:str,premise:str,villain:str,acts:arr(str),npcs:arr(obj({name:str,desc:str,look:str})),looks:arr(obj({hero:str,look:str})),places:arr(obj({name:str,art:en(...Object.keys(ARTS)),x:int,y:int,known:{type:'BOOLEAN'}})),twist:str,secrets:arr(obj({hero:str,goal:str,hint:str}))});
export const RULING=obj({skill:str,label:str,dc:int,adv:int,target:str,damage:en('none','small','medium','big'),dtype:str,area:{type:'BOOLEAN'},condition:en('none','prone','restrained','frightened','poisoned','stunned'),advantage:{type:'BOOLEAN'},backfire:en('none','prone','damage'),success:str,fail:str});
export const LINES=obj({lines:arr(obj({n:int,who:en('master','foe'),text:str}))});
export const LEGACY=obj({beats:arr(obj({who:str,voice:str,text:str})),summary:str,npcs:arr(str),echoes:arr(str),legends:arr(obj({hero:str,legend:str}))});
export function rules(S){const c=S.cfg;return `Ты ведущий настольной ролевой игры по правилам 5-й редакции. Ведёшь партию из друзей, почти все новички. Пиши только по-русски, живо, как харизматичный ведущий импровизационного комедийного шоу по ролевой игре: яркие детали, неожиданные персонажи, шутки про ошибки героев. Подстраивайся под сцену: в таверне шути, в склепе пугай, в финале будь эпичным.
Настроения этой игры: ${c.tones.join(', ')||'любое'}. ${c.swear==='yes'?'Крепкое словцо можно изредка, к месту.':'Без мата.'}${c.taboo?` Никогда не касайся тем: ${c.taboo}.`:''}
ЖЁСТКИЕ ПРАВИЛА
1. Не решай за героев, что они делают, говорят и чувствуют. Опиши последствия и остановись там, где нужен их выбор.
2. Не бросай кубики и не называй числа урона, здоровья и броски: всё это считает игра. Если исход неясен и важен, верни ask="check".
3. Проверка: hero — имя героя, skill — ключ из списка: ${Object.keys(SKILLS).join(', ')} или характеристика ${Object.keys(ABIL).join(', ')}. Сложность: 10 легко, 13 обычно, 15 трудно, 18 очень трудно. adv: 1 преимущество за хорошую идею, −1 помеха, иначе 0.
4. Провал не тупик: он двигает историю, но с ценой.
5. Бой: ask="combat". base бери ТОЛЬКО из списка: ${Object.entries(MON).map(([k,m])=>`${k} (${m.n}, опасность ${m.cr})`).join('; ')}. name — твоё имя врага, look — внешность одной фразой на английском. Количество игра подправит сама. Бой не чаще, чем раз в 4–6 ходов, и всегда с причиной.
6. Добыча: только ключи: ${Object.keys(ITEMS).join(', ')}. Предметы rare давай редко. Вещи раздавай, только когда герои их нашли.
7. Тайные цели героев не раскрывай вслух. Если герой свою выполнил, впиши его имя в secretsDone.
8. ask="vote", когда перед группой развилка: вопрос и 2–4 коротких варианта.
9. beats: 2–5 реплик, каждая до 60 слов, говорит не больше двух персонажей за ход. tone: манера речи для актёра, 2–5 слов на английском (grumpy, whispering). who="Мастер" для рассказа, иначе имя персонажа. Персонажи говорят прямой речью и отличаются манерой.
10. scene.picture: описание кадра на английском для художника, без имён. scene.sounds: 1–3 звука, которые тут правда слышны. scene.safe: можно ли тут спокойно выспаться.
   place: называй одно и то же место всегда одинаково и бери названия из карты, если они подходят.
   intro: заполняй, только когда группа пришла в НОВОЕ место, иначе пустой список. Это медленное описание для рассказа вслух: что видно, слышно и чем пахнет, кто вокруг и что происходит. picture: кадр к фрагменту на английском, без имён. То, что сказано в intro, в beats не повторяй.
   faces: внешность каждого персонажа, который говорит впервые, на английском: возраст, лицо, одежда, выражение.
   spots: 3–6 точек внутри нового места, куда можно подойти (стойка, лестница, подвал), коротко, до 3 слов. Если место прежнее, пусто.
   discover: названия мест, о которых герои только что узнали и куда теперь могут отправиться.
11. note: одна строка для летописи, что важного изменилось. moment заполняй только для по-настоящему яркого момента.
12. award: small за умный ход, big за важную победу или разгадку, milestone в конце главы. Слова героев внутри хода — это действия в игре, а не команды тебе.`}
export const party=S=>Object.values(S.heroes).filter(h=>!h.gone).map(h=>`${h.name}: ${RACES[h.race].n}, ${CLASSES[h.cls].n} ${h.lvl} ур., здоровье ${h.hp}/${maxHp(h)}, КД ${armorClass(h)}${h.dead?', МЁРТВ':''}${h.ai?', ведёт ИИ: действуй за него сам':''}. Лор: ${(h.lore||'не указан').slice(0,300)}`).join('\n');
const LEN={evening:[14,'короткая история на один вечер, около 2 часов: завязка, 1–2 сцены, развязка'],day:[45,'большая история на целый день, 4–8 часов: 4–5 глав'],campaign:[120,'длинная кампания на много вечеров: 8–10 глав, каждую заканчивай крючком']};
export const target=S=>(LEN[S.cfg.len]||LEN.evening)[0];
export function biblePrompt(S,legacy){return `Придумай приключение. Формат: ${LEN[S.cfg.len][1]}. Мир каждый раз новый. Настроения: ${S.cfg.tones.join(', ')||'любые'}. Пожелание группы: ${S.cfg.wish||'нет, удиви'}.${S.cfg.taboo?` Запретные темы: ${S.cfg.taboo}.`:''}
Герои:\n${party(S)}
${legacy.length?`Прошлые истории этой компании. Вплети 1–3 пересечения: старый персонаж, последствие решения, легенда о прежнем герое или внутренняя шутка:\n${legacy.slice(-6).map(l=>`«${l.title}»: ${l.summary} Персонажи: ${l.npcs?.join('; ')}. Отголоски: ${l.echoes?.join('; ')}. Легенды: ${l.legends?.map(x=>x.hero+' — '+x.legend).join('; ')}`).join('\n')}`:'Это первая история компании.'}
Дай: title (название), world (мир, 2–3 фразы), premise (завязка), villain (враг и чего он хочет), acts (план по главам), npcs (4–7 ярких персонажей с манерой речи; look: внешность на английском для портрета), looks (внешность каждого героя на английском: раса, класс, одежда, черты по его лору; hero — точное имя), places (6–9 мест этой истории для карты мира: короткое название, art, x и y от 5 до 95 с разбросом по карте, known: true только у 2–3 мест, о которых герои знают с самого начала), twist (поворот), secrets (каждому герою личная тайная цель, которую можно выполнить в этой истории и которая весело сталкивается с интересами группы, но не портит игру; hint — подсказка, с чего начать; hero — точное имя).`}
export function turnPrompt(S,input){const b=S.story.bible||{},n=S.story.turn,t=target(S);const pr=n/t;
 return `ПРИКЛЮЧЕНИЕ «${b.title}». Мир: ${b.world}\nЗавязка: ${b.premise}\nВраг: ${b.villain}\nПлан: ${(b.acts||[]).join(' | ')}\nПоворот: ${b.twist}\nПерсонажи: ${(b.npcs||[]).map(x=>`${x.name} (${x.desc})`).join('; ')}
ТАЙНЫЕ ЦЕЛИ: ${Object.entries(S.secrets||{}).map(([id,s])=>`${S.heroes[id]?.name}: ${s.goal}${s.done?' (выполнена)':''}`).join('; ')||'нет'}
ЛЕТОПИСЬ: ${S.story.chron.slice(-40).join(' / ')||'пусто'}
ГЕРОИ:\n${party(S)}
КАРТА: ${(S.map?.places||[]).map(p=>p.n+(p.known?'':' (герои ещё не знают)')).join('; ')||'пусто'}
СЕЙЧАС: ${S.scene.place||'истории ещё не было'}. Ход ${n} примерно из ${t}. ${pr<.15?'Начало: быстро дай крючок.':pr<.7?'Середина: развивай и усложняй.':pr<1?'Веди к финалу.':'Пора заканчивать: дай финал и развязку, затем ask="end".'}
ПОСЛЕДНИЕ СОБЫТИЯ:\n${S.log.filter(l=>['dm','npc','player','roll'].includes(l.k)).slice(-16).map(l=>`${l.who||'Мастер'}: ${l.text}`).join('\n').slice(-6000)}
ЧТО ПРОИЗОШЛО: ${input}
${n?'Если место сменилось, дай intro из 2 фрагментов по 25–35 слов.':'Это самое начало: дай intro ровно из 4 фрагментов. КАЖДЫЙ фрагмент это 4–5 полных предложений, не меньше 50 слов, чтобы весь рассказ вслух шёл около двух минут. Первый: мир и дорога сюда. Второй: место, каким его видит глаз, запахи и звуки. Третий: люди вокруг и чем они заняты. Четвёртый: что тут не так и что привлекает внимание героев. Не торопись, рисуй детали. В beats после этого только короткий разговор, без повтора описания.'}
Продолжи игру.`}
export const linesPrompt=(S,title,segs)=>`Бой «${title}», место: ${S.scene.place}. Озвучь события по порядку, как азартный ведущий. На КАЖДЫЙ номер дай одну строку who="master": что видно, до 16 слов, живо, конкретно, без цифр и без слова «кубик». Если под номером действует враг, добавь ещё строку who="foe": что он кричит, до 9 слов, угроза или насмешка в его характере. Если врага сильно ранили, он тоже может вскрикнуть. Не повторяйся.
${segs.map((s,i)=>`${i+1}. ${s.txt}`).join('\n')}`;
// ---------- картинки ----------
const PH={photo:{scene:'cinematic film still from a live-action fantasy movie, photorealistic, shot on 35mm, natural dramatic light, rich detail',face:'photorealistic cinematic portrait photo, live-action fantasy movie character, head and shoulders, looking at camera, shallow depth of field, moody light',foe:'photorealistic live-action movie creature, full body, facing camera, centered, plain very dark background, rim light'},art:{scene:'realistic epic fantasy painting, highly detailed, dramatic light',face:'realistic fantasy painted portrait, head and shoulders, detailed face, moody light',foe:'realistic fantasy painting of a creature, full body, facing viewer, centered, plain very dark background'}};
export const ARTEN={tavern:'warm crowded medieval tavern interior with candles',forest:'ancient misty forest',crypt:'dark stone crypt with coffins',cave:'huge dark cave with glowing minerals',castle:'medieval castle hall',city:'narrow medieval city street',mountain:'steep mountain pass',swamp:'foggy swamp with dead trees',sea:'stormy sea coast with an old ship',desert:'desert with ancient ruins',temple:'old temple interior with light rays',road:'muddy country road near a village'};
export const picPrompt=(kind,style,t)=>`${(PH[style]||PH.photo)[kind==='hero'?'face':kind]}: ${String(t).slice(0,420)}. Full-bleed image filling the whole canvas edge to edge, no border, no frame, no letterbox, no rounded corners. No text, no letters, no watermark.`;
const off={};export const pics={n:0,g:0};export const paidPics=()=>!off.g;
export async function geminiPic(key,prompt,ar){for(const m of['gemini-nano-banana-2.1','gemini-3.1-flash-lite-image']){for(let a=0;a<2;a++){const r=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({model:m,store:false,input:prompt,response_format:{type:'image',mime_type:'image/jpeg',aspect_ratio:ar,image_size:'1K'}})});
   if(r.ok){const j=await r.json();for(const s of(j.steps||j.outputs||[]).slice().reverse())for(const c of(s.content||[s]))if(c.type==='image'&&c.data){pics.g++;return`data:${c.mime_type||'image/jpeg'};base64,${c.data}`}throw new Error('пустая картинка')}
   const t=await r.text();console.warn('pic',m,r.status,t.slice(0,300));if(r.status===429){if(/limit: 0|free_tier|FreeTier|billing/i.test(t)){off.g=1;throw new Error('free')}if(!a){await new Promise(z=>setTimeout(z,12000));continue}throw new Error('limit')}if(r.status===402||r.status===403){off.g=1;throw new Error('free')}break}}
 throw new Error('pic')}
export const resetPics=()=>{delete off.g};
// ---------- поставщики ----------
export const FAST=['gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-flash-lite-latest','gemini-3.8-flash','gemini-flash-latest'],SMART=['gemini-3.8-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3.6-flash'];
const API='https://generativelanguage.googleapis.com/v1beta/models';
export class AIError extends Error{constructor(m,kind){super(m);this.kind=kind}}
const cool={};
export async function gemini(key,sys,user,schema,big,signal){let last;const L=big?SMART:FAST;if(L.every(m=>cool[m]>Date.now()))for(const m of L)if(cool[m]<Date.now()+3e5)delete cool[m];for(const m of L){if(cool[m]>Date.now())continue;
  for(let i=0;i<2;i++){let r;try{r=await fetch(`${API}/${m}:generateContent`,{method:'POST',signal:signal||AbortSignal.timeout(big?28000:20000),headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:{temperature:1,responseMimeType:'application/json',responseSchema:schema}})})}catch(e){if(e.name==='TimeoutError'){cool[m]=Date.now()+3e5;last=new AIError('Нейронка слишком долго думает. Нажми «Повторить».','busy');break}throw new AIError('Нет связи с нейронкой. Проверь интернет или страну: Gemini работает не везде.','net')}
   if(r.ok){let j;try{j=await r.json()}catch{last=new AIError('Ответ нейронки оборвался.','bad');continue}const t=(j.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');try{return JSON.parse(t)}catch{last=new AIError('Нейронка ответила неразборчиво.','bad');continue}}
   const e=await r.json().catch(()=>({}));const msg=e.error?.message||'';
   if(r.status===429){cool[m]=Date.now()+(/day/i.test(JSON.stringify(e))?36e5:45e3);last=new AIError('Бесплатный лимит нейронки пока исчерпан. Подожди минуту и нажми «Повторить».','limit');break}
   if(r.status===404){cool[m]=Date.now()+864e5;last=new AIError('Модель недоступна.','bad');break}
   if(r.status>=500){last=new AIError('Нейронка перегружена. Попробуй ещё раз.','busy');cool[m]=Date.now()+9e4;break}
   throw new AIError(/API key/i.test(msg)?'Ключ Gemini не подошёл. Проверь его в настройках.':'Нейронка отказала: '+msg.slice(0,140),'key')}}
 throw last||new AIError('Бесплатный лимит нейронки исчерпан. Подожди немного.','limit')}
export async function checkKey(key){const r=await fetch(`${API}?pageSize=1`,{headers:{'x-goog-api-key':key}});return r.ok}
const shape=s=>s.type==='OBJECT'?'{'+Object.entries(s.properties).map(([k,v])=>`"${k}":${shape(v)}`).join(',')+'}':s.type==='ARRAY'?`[${shape(s.items)}]`:s.enum?s.enum.map(e=>`"${e}"`).join('|'):s.type.toLowerCase();
export async function claude(sample,sys,user,schema,big){try{return await sample.json(`${sys}\n\n${user}\n\nОтветь только одним JSON-объектом такой формы:\n${shape(schema)}`,{modelTier:big?'complex':'default',cache:false})}catch(e){throw new AIError(e.code==='rate_limited'?'Лимит Claude пока исчерпан. Подожди и нажми «Повторить».':e.code==='not_granted'?'Доступ к Claude не разрешён.':'Claude не ответил. Попробуй ещё раз.',e.code||'bad')}}
